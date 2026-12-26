/* 小方趣生活 · R40 Ultra-Water 内核移植（CPU FFT Tessendorf 海面）
 * 移植自 IanCadle/Ultra-Water（MIT）的 OceanSim 思路，改为 r128 可直接用的 CPU 64² FFT + RGBA8 纹理：
 *   3 个级联 600m / 85m / 12m，JONSWAP 风浪 + 涌浪、方向扩散、choppiness 位移、Jacobian 挤压白沫；
 *   每级联输出 2 张可平铺纹理：disp(R高度 G位移X B位移Z A白沫) / slope(R斜率X G斜率Z B白沫 A波峰)。
 *   由 ocean.js 的新 Ultra-Water 着色器采样：FFT 顶点位移 + 像素法线 + GGX 太阳高光 + 闪点 + 岸浪白沫。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var N = 64, LOG = 6, NN = N * N;
  var LEN = [600, 85, 12];
  var TARGET_H = [0.55, 0.18, 0.045];
  var CUT = [0.443, 3.14]; // k cut between cascades (rad/m)，与 Ultra-Water 的 6 个基频衔接
  var G = 9.81, SIGMA = 7.4e-5, PI = Math.PI;
  var WIND = { speed: 9, dir: 20 * PI / 180, fetch: 120000, alpha: 0, wp: 0 };
  var SWELL = { speed: 7, dir: -15 * PI / 180, fetch: 900000, alpha: 0, wp: 0 };
  (function () {
    function js(speed, fetch) {
      return {
        alpha: 0.076 * Math.pow((G * fetch) / (speed * speed), -0.22),
        wp: 22 * Math.pow((speed * fetch) / (G * G), -0.33)
      };
    }
    var w = js(WIND.speed, WIND.fetch), s = js(SWELL.speed, SWELL.fetch);
    WIND.alpha = w.alpha; WIND.wp = w.wp; SWELL.alpha = s.alpha; SWELL.wp = s.wp;
  })();

  function omega(k) { return Math.sqrt(G * k + SIGMA * k * k * k); }
  function normalisation(s) {
    var s2 = s * s, s3 = s2 * s, s4 = s3 * s;
    if (s < 5) return -0.000564 * s4 + 0.00776 * s3 - 0.044 * s2 + 0.192 * s + 0.163;
    return -4.80e-8 * s4 + 1.07e-5 * s3 - 9.53e-4 * s2 + 5.90e-2 * s + 0.393;
  }
  function jonswap(w, sp) {
    var wp = sp.wp, sigma = w <= wp ? 0.07 : 0.09;
    var r = Math.exp(-(w - wp) * (w - wp) / (2 * sigma * sigma * wp * wp));
    var iw = 1 / w, q = wp * iw;
    return sp.alpha * G * G * Math.pow(iw, 5) * Math.exp(-1.25 * q * q * q * q) * Math.pow(3.3, r);
  }
  function directional(theta, w, sp, spreadBlend, swell) {
    var x = w / sp.wp;
    var s = x > 1 ? 9.77 * Math.pow(x, -2.5) : 6.97 * Math.pow(x, 5);
    s += 16 * Math.tanh(Math.min(x, 20)) * swell * swell;
    var t = theta - sp.dir;
    var c2s = normalisation(s) * Math.pow(Math.abs(Math.cos(0.5 * t)), 2 * s);
    return (1 - spreadBlend) * (2 / PI * Math.cos(t) * Math.cos(t)) + spreadBlend * c2s;
  }
  function pcg(v) {
    v = (Math.imul(v, 1664525) + 1013904223) >>> 0;
    v ^= v >>> 16; v = Math.imul(v, 1664525) >>> 0; v ^= v >>> 16;
    return v >>> 0;
  }
  function gauss(ix, iy, c) {
    var h1 = pcg(((ix * 374761393) ^ (iy * 668265263) ^ (c * 7919 * 104729) ^ 1337) >>> 0);
    var h2 = pcg((h1 ^ 0x9e3779b9) >>> 0);
    var u1 = (h1 + 1) / 4294967296, u2 = h2 / 4294967296;
    var r = Math.sqrt(-2 * Math.log(u1)), a = 2 * PI * u2;
    return [r * Math.cos(a), r * Math.sin(a)];
  }

  // 预计算各级联初始频谱 h0(k)
  var H0 = [];
  for (var c = 0; c < LEN.length; c++) {
    var re = new Float32Array(NN), im = new Float32Array(NN);
    var L = LEN[c], dk = 2 * PI / L, lo = c === 0 ? 1e-4 : CUT[c - 1], hi = c === LEN.length - 1 ? 9.0 : CUT[c];
    for (var iy = 0; iy < N; iy++) for (var ix = 0; ix < N; ix++) {
      var kx = (ix - N / 2) * dk, kz = (iy - N / 2) * dk, kl = Math.sqrt(kx * kx + kz * kz);
      if (kl < lo || kl > hi) continue;
      var w = omega(kl), dwdk = (G + 3 * SIGMA * kl * kl) / (2 * w), theta = Math.atan2(kz, kx);
      var S = 0;
      var f1 = 0.04;
      S += jonswap(w, WIND) * directional(theta, w, WIND, 0.85, 0.25) * Math.exp(-f1 * f1 * kl * kl);
      S += jonswap(w, SWELL) * directional(theta, w, SWELL, 1.0, 1.0) * Math.exp(-f1 * f1 * kl * kl) * 0.7;
      var amp = Math.sqrt(Math.max(0, 2 * S * dwdk / kl * dk * dk));
      var gs = gauss(ix, iy, c), id = iy * N + ix;
      re[id] = amp * gs[0]; im[id] = amp * gs[1];
    }
    H0.push({ re: re, im: im });
  }

  function fft1d(re, im, off, stride, sre, sim) {
    var i, j, k, bit, tr, ti;
    for (i = 0; i < N; i++) { sre[i] = re[off + i * stride]; sim[i] = im[off + i * stride]; }
    for (i = 1, j = 0; i < N; i++) {
      bit = N >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { tr = sre[i]; sre[i] = sre[j]; sre[j] = tr; ti = sim[i]; sim[i] = sim[j]; sim[j] = ti; }
    }
    for (var len = 2; len <= N; len <<= 1) {
      var ang = 2 * PI / len, wlr = Math.cos(ang), wli = Math.sin(ang), half = len >> 1;
      for (i = 0; i < N; i += len) {
        var wr = 1, wi = 0;
        for (k = 0; k < half; k++) {
          var a = i + k, b = a + half;
          var vr = sre[b] * wr - sim[b] * wi, vi = sre[b] * wi + sim[b] * wr;
          sre[b] = sre[a] - vr; sim[b] = sim[a] - vi;
          sre[a] += vr; sim[a] += vi;
          var nwr = wr * wlr - wi * wli; wi = wr * wli + wi * wlr; wr = nwr;
        }
      }
    }
    for (i = 0; i < N; i++) { re[off + i * stride] = sre[i]; im[off + i * stride] = sim[i]; }
  }
  var sr = new Float32Array(N), si = new Float32Array(N);
  function ifft2(re, im) {
    var i, x, y;
    for (y = 0; y < N; y++) fft1d(re, im, y * N, 1, sr, si);
    for (x = 0; x < N; x++) fft1d(re, im, x, N, sr, si);
    var inv = 1 / NN;
    for (i = 0; i < NN; i++) { re[i] *= inv; im[i] *= inv; }
  }

  var UW = { ready: false, time: 0, interval: 0.05, _acc: 1, textures: [], disp: [], slope: [], LEN: LEN, TARGET_H: TARGET_H };
  XF.world.ultraWater = UW;

  function makeTex() {
    var data = new Uint8Array(NN * 4);
    for (var i = 0; i < NN; i++) { data[i * 4] = 128; data[i * 4 + 1] = 128; data[i * 4 + 2] = 128; data[i * 4 + 3] = 0; }
    var t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = false; t.needsUpdate = true;
    t.userData = { data: data };
    return t;
  }
  UW.init = function (renderer) {
    var maxAniso = 1;
    try { maxAniso = renderer.capabilities.getMaxAnisotropy(); } catch (e) { }
    for (var c = 0; c < LEN.length; c++) {
      var td = makeTex(), ts = makeTex();
      td.anisotropy = ts.anisotropy = maxAniso;
      UW.disp.push(td); UW.slope.push(ts); UW.textures.push(td, ts);
      UW._g = UW._g || []; UW._g[c] = 0;
      UW._coef = UW._coef || []; UW._coef[c] = 1;
    }
    UW.ready = true;
    UW.interval = (XF.engine && XF.engine.profile && (XF.engine.profile.software || XF.engine.profile.mobile)) ? 0.16 : 0.05;
    UW.update(0, true);
    return UW;
  };

  var hRe = new Float32Array(NN), hIm = new Float32Array(NN), qRe = new Float32Array(NN), qIm = new Float32Array(NN);
  UW.update = function (dt, force) {
    if (!UW.ready) return;
    // R82：FFT 是单点最贵的 CPU 更新（3 级联 ~11ms/帧）。按画质调间隔与级联数：
    // 超高/高保持 0.05s 全 3 级联；中 0.10s / 2 级联；低/极简 0.16s / 2 级联；弱机再慢一档
    var prof = XF.engine && XF.engine.profile;
    // R83b：核显（weak）也降 FFT 更新频率与级联数——实测单点 CPU 1.3~9.9ms/帧，核显 CPU/GPU 都紧，浪形 2 级联肉眼几乎无差
    var low = prof && (prof.software || prof.mobile || prof.weak);
    var q = (XF.engine && XF.engine.quality) || 'high';
    if (!force) {
      var iv = (q === 'ultra' || q === 'high') ? 0.05 : (q === 'medium' ? 0.10 : 0.16);
      if (low) iv = Math.max(iv, (prof.software || prof.mobile) ? 0.16 : 0.10);
      UW.interval = iv;
    }
    UW._acc += dt || 0;
    if (!force && UW._acc < UW.interval) return;
    UW._acc = 0;
    UW.time = (UW.time + (force ? 1.6 : UW.interval)) % 300;
    var t = UW.time;
    var cascN = (low || q === 'low' || q === 'potato' || q === 'medium') ? 2 : LEN.length;
    for (var c = 0; c < cascN; c++) {
      var L = LEN[c], dk = 2 * PI / L, h0 = H0[c], h0r = h0.re, h0i = h0.im, g = UW._g[c];
      for (var iy = 0; iy < N; iy++) {
        var mY = (N - iy) % N;
        for (var ix = 0; ix < N; ix++) {
          var id = iy * N + ix, kx = (ix - N / 2) * dk, kz = (iy - N / 2) * dk, kl = Math.sqrt(kx * kx + kz * kz);
          if (kl < 1e-6) { hRe[id] = 0; hIm[id] = 0; qRe[id] = 0; qIm[id] = 0; continue; }
          var mX = (N - ix) % N, mid = mY * N + mX;
          var ph = omega(kl) * t, cph = Math.cos(ph), sph = Math.sin(ph);
          var ar = h0r[id], ai = h0i[id], br = h0r[mid], bi = -h0i[mid]; // conj(h0(-k))
          // h = h0(k)*e^{iωt} + conj(h0(-k))*e^{-iωt}
          var hr = (ar * cph - ai * sph) + (br * cph + bi * sph);
          var hi = (ar * sph + ai * cph) + (bi * cph - br * sph);
          hRe[id] = hr; hIm[id] = hi;
          // q = i*h*(kx/k + i*kz/k) = h*(-kz/k + i*kx/k)  -> IFFT 实部=dx 虚部=dz
          var kxn = kx / kl, kzn = kz / kl;
          qRe[id] = hr * (-kzn) - hi * kxn;
          qIm[id] = hr * kxn + hi * (-kzn);
        }
      }
      ifft2(hRe, hIm); ifft2(qRe, qIm);
      // 首次自动定标：让该级联高度均方根达到 TARGET_H[c]
      if (!g) {
        var sum = 0;
        for (var q = 0; q < NN; q++) sum += hRe[q] * hRe[q];
        g = Math.sqrt(sum / NN);
        UW._g[c] = g > 1e-9 ? TARGET_H[c] / g : 1;
      }
      var gain = UW._g[c], disp = UW.disp[c].userData.data, slope = UW.slope[c].userData.data;
      var hMax = TARGET_H[c] * 5, dMax = TARGET_H[c] * 6, sMax = 1.35;
      var cell = L / N;
      // 先落高度 & 位移，再算有限差分斜率 / 散度泡沫
      var hGrid = UW._h || (UW._h = []); hGrid[c] = hGrid[c] || new Float32Array(NN);
      var dxG = UW._dx || (UW._dx = []); dxG[c] = dxG[c] || new Float32Array(NN);
      var dzG = UW._dz || (UW._dz = []); dzG[c] = dzG[c] || new Float32Array(NN);
      var hg = hGrid[c], dgx = dxG[c], dgz = dzG[c];
      for (var i = 0; i < NN; i++) {
        var hh = hRe[i] * gain;
        hg[i] = hh;
        dgx[i] = qRe[i] * gain * 1.35;
        dgz[i] = qIm[i] * gain * 1.35;
      }
      var idx = 0;
      for (var y = 0; y < N; y++) {
        var yu = (y + N - 2) % N, yd = (y + 2) % N;
        for (var x = 0; x < N; x++) {
          var xl = (x + N - 2) % N, xr = (x + 2) % N;
          var ii = y * N + x, h0v = hg[ii];
          // 2 格中心差分低通求斜率（去掉 64² 频谱在 Nyquist 附近的棋盘格毛刺）
          var sx = -(hg[y * N + xr] - hg[y * N + xl]) / (4 * cell);
          var sz = -(hg[yd * N + x] - hg[yu * N + x]) / (4 * cell);
          var div = (dgx[y * N + xr] - dgx[y * N + xl] + dgz[yd * N + x] - dgz[yu * N + x]) / (4 * cell);
          var foam = Math.max(0, Math.min(1, (-div - 0.035) * 1.7));
          var crest = Math.max(0, Math.min(1, (h0v / hMax) * 1.6 + 0.35));
          var o4 = idx * 4;
          disp[o4] = 128 + (h0v / hMax) * 127;
          disp[o4 + 1] = 128 + (dgx[ii] / dMax) * 127;
          disp[o4 + 2] = 128 + (dgz[ii] / dMax) * 127;
          disp[o4 + 3] = Math.max(0, Math.min(255, foam * 255));
          slope[o4] = 128 + (sx / sMax) * 127;
          slope[o4 + 1] = 128 + (sz / sMax) * 127;
          slope[o4 + 2] = Math.max(0, Math.min(255, foam * 255));
          slope[o4 + 3] = Math.max(0, Math.min(255, crest * 255));
          idx++;
        }
      }
      UW.disp[c].needsUpdate = true; UW.slope[c].needsUpdate = true;
    }
  };
})();