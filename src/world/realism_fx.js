/* 小方趣生活 · 写实光影包（二）：体积云 / 环境反射(IBL) / 画质分级
 *  - 体积云：1 个 InstancedMesh（一次 draw call）在方岛、康岛、天空王国上空各布一圈巨型积云团，
 *    程序化云团贴图（顶部亮、底部灰蓝、四边淡出）+ 朝向岛心的公告板 + 缓慢漂移，跟随昼夜/阴雨变色；
 *  - 环境反射：用程序化天空全景图生成 PMREM，只挂到玻璃 / 金属 / 水面 / 抛光石材上（不拖累全体材质），
 *    昼夜变化时低频重建（≤ 每 22 秒一次，画质 low 时不重建）；
 *  - 画质分级由 realism_mat.js 统一接管（纹理细节 high=三平面 / medium=单轴 / low=关闭）。
 * 丁达尔光柱、六边形镜头光斑、天穹六边形光晕由 engine.js/sky.js 原有管线提供；天穹太阳衍射环在 sky.js 里扩展。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var FX = { clouds: null, cloudMat: null, envTex: null, envRT: null, envUsers: [], ready: false, lastEnvT: -999, envKey: '' };
  XF.realismFX = FX;

  // ---------- 云团贴图（RGBA，256） ----------
  function ih(x, y, px, py, seed) {
    x = ((x % px) + px) % px; y = ((y % py) + py) % py;
    var n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177); n = n ^ (n >>> 16);
    return (n >>> 0) / 4294967296;
  }
  function pn(x, y, px, py, seed) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = ih(xi, yi, px, py, seed), b = ih(xi + 1, yi, px, py, seed);
    var c = ih(xi, yi + 1, px, py, seed), d = ih(xi + 1, yi + 1, px, py, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function pfbm(x, y, px, py, seed, oct) {
    var s = 0, a = 0.5, n = 0, f = 1;
    for (var i = 0; i < (oct || 4); i++) { s += a * pn(x * f, y * f, px * f, py * f, seed + i * 31); n += a; a *= 0.5; f *= 2; }
    return s / n;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function cloudTexture() {
    var S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
    var ctx = cv.getContext('2d'), img = ctx.createImageData(S, S), d = img.data, k = 0;
    for (var j = 0; j < S; j++) {
      var v = (j + 0.5) / S;                      // v=0 顶（canvas 第一行 = 贴图顶部）
      for (var i = 0; i < S; i++) {
        var u = (i + 0.5) / S;
        var x = (u - 0.5) * 2.0, y = (v - 0.5) * 2.0;
        // 下沿压平、上沿蓬松（模拟积云平底）
        var yy = y > 0.02 ? (y - 0.02) * 1.45 : y;
        var d0 = Math.sqrt(x * x * 0.80 + yy * yy * 1.05);
        var lump = pfbm(u * 5, v * 5, 5, 5, 733, 4);
        var lump2 = pfbm(u * 12, v * 12, 12, 12, 751, 3);
        var shape = 0.92 - d0 * 1.18 + (lump - 0.5) * 0.80 + (lump2 - 0.5) * 0.28;
        var a = Math.max(0, Math.min(1, shape * 2.2));
        a = a * a * (3 - 2 * a);
        // 四条边强制淡出到 0，避免公告板出现方形硬边
        var ex = Math.min(u, 1 - u) * 2.0, ey = Math.min(v, 1 - v) * 2.0;
        var edge = Math.min(1, Math.min(ex, ey) / 0.22);
        a *= edge * edge * (3 - 2 * edge);
        // 体积感着色：顶部受光暖白，底部背光灰蓝，叠加团块明暗
        var lit = Math.max(0, Math.min(1, 0.62 + (0.5 - v) * 1.05 + (lump2 - 0.5) * 0.55 + (lump - 0.5) * 0.35));
        var cr = Math.round(lerp(142, 255, lit)), cg = Math.round(lerp(160, 250, lit)), cb = Math.round(lerp(192, 242, lit));
        d[k++] = cr; d[k++] = cg; d[k++] = cb; d[k++] = Math.round(a * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    var t = new THREE.CanvasTexture(cv);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true;
    t.encoding = THREE.sRGBEncoding;
    t.needsUpdate = true;
    return t;
  }

  // ---------- 体积云：已并入 sky.js 天穹的程序化云层 ----------
// 旧版用 70 个公告板实例铺同一张 256px 云团贴图 → 天空能看出重复的云块，且半透明叠加吃填充率。
// 现在云、卷云丝、太阳穿云/云隙光全部在天穹 shader 里实时 fBm 生成（无贴图、不重复、1 个 draw call）。
  FX.buildClouds = function (scene) { FX.clouds = null; FX.cloudMat = null; };

  // ---------- 环境反射（PMREM） ----------
  FX.buildEnv = function () {
    var E = XF.engine, S = XF.sky;
    if (!E || !E.renderer || !S || !S.state || !THREE.PMREMGenerator) return;
    var st = S.state, r = E.renderer;
    var W = 128, H = 64, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var top = '#' + st.topColor.getHexString();
    var mid = st.midColor ? ('#' + st.midColor.getHexString()) : null;
    var hor = '#' + st.horizonColor.getHexString();
    var fog = '#' + st.fogColor.getHexString();
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0.0, top); g.addColorStop(mid ? 0.22 : 0.42, mid || hor); g.addColorStop(0.42, hor); g.addColorStop(0.52, fog);
    g.addColorStop(0.60, '#7f95a2'); g.addColorStop(1.0, '#3d4a52');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 云带（增强玻璃/金属反射的层次）
    var rnd = XF.util.rng(4242);
    for (var i = 0; i < 10; i++) {
      var cx = rnd() * W, cy = H * (0.26 + rnd() * 0.16), rw = 10 + rnd() * 18, rh = 3 + rnd() * 4;
      var cg = ctx.createRadialGradient(cx, cy, 1, cx, cy, rw);
      cg.addColorStop(0, 'rgba(255,252,248,0.62)'); cg.addColorStop(1, 'rgba(255,252,248,0)');
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, rh / rw); ctx.translate(-cx, -cy);
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, rw, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // 太阳：equirect 映射（u = atan2(z,x)/2π+0.5，v = asin(y)/π+0.5，画布上方为天顶）
    var sd = st.sunDir, vis = st.sunVis || 0;
    if (vis > 0.02 && sd.y > -0.05) {
      var su = Math.atan2(sd.z, sd.x) / (Math.PI * 2) + 0.5, sv = 0.5 - Math.asin(Math.max(-1, Math.min(1, sd.y))) / Math.PI;
      var sx = ((su % 1) + 1) % 1 * W, sy = sv * H;
      for (var dx2 = -W; dx2 <= W; dx2 += W) {
        var sg = ctx.createRadialGradient(sx + dx2, sy, 1, sx + dx2, sy, 34);
        var sc = st.sunColor;
        var sr = 255, sgc = Math.round(200 + 55 * Math.min(1, sc.g * 1.2)), sb = Math.round(150 + 90 * Math.min(1, sc.b * 1.2));
        sg.addColorStop(0, 'rgba(255,250,235,' + (0.95 * Math.min(1, vis)) + ')');
        sg.addColorStop(0.25, 'rgba(' + sr + ',' + sgc + ',' + sb + ',' + (0.55 * Math.min(1, vis)) + ')');
        sg.addColorStop(1, 'rgba(' + sr + ',' + sgc + ',' + sb + ',0)');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx + dx2, sy, 34, 0, Math.PI * 2); ctx.fill();
      }
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    var pm = FX._pmrem || (FX._pmrem = new THREE.PMREMGenerator(r));
    var rt = null;
    try { rt = pm.fromEquirectangular(tex); } catch (e) { console.warn('[realism] env build failed', e); }
    tex.dispose();
    if (!rt) return;
    var old = FX.envRT;
    FX.envRT = rt; FX.envTex = rt.texture;
    // 首次挂 envMap 时才 needsUpdate（触发一次重编译）；之后只换纹理对象，不再让 283 个材质重新编译着色器
    for (var j = 0; j < FX.envUsers.length; j++) {
      var m = FX.envUsers[j];
      if (m) { var first = !m.envMap; m.envMap = rt.texture; if (first) m.needsUpdate = true; }
    }
    if (old && old.dispose) { try { old.dispose(); } catch (e2) { } }
    FX.lastEnvT = XF.engine.elapsed || 0;
  };

  FX.registerEnv = function (m, intensity) {
    m.envMapIntensity = intensity;
    if (FX.envTex) { var first = !m.envMap; m.envMap = FX.envTex; if (first) m.needsUpdate = true; }
    if (FX.envUsers.indexOf(m) < 0) FX.envUsers.push(m);
  };

  // R73：金属材质自动扫挂——全场景凡 metalness>0.35 且无 envMap 的 MeshStandardMaterial 自动补环境反射。
  // 背景：transit.js 轨道大梁 beamMat（metalness 0.8）等从未手动注册过 envMap，金属材质没有环境反射
  // 时漫反射为零、只剩灯的高光，整根梁渲染成纯黑（用户截图里"顶上那坨黑黑的"）。逐个手动注册永远漏，
  // 改为低频自动扫（4s 一次，traverse 只读 material 引用，毫秒级），新建 chunk 里的新材质下一轮自动补上。
  FX.sweepEnv = function (scene) {
    if (!FX.envTex || !scene) return 0;
    var E = XF.engine;
    if (E && E.quality === 'low') return 0;
    var seen = FX._sweepSeen || (FX._sweepSeen = new Set());
    var found = [];
    scene.traverse(function (o) {
      if (!o.material) return;
      var ms = Array.isArray(o.material) ? o.material : [o.material];
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (!m || !m.isMeshStandardMaterial || m.envMap || m.metalness <= 0.35 || seen.has(m)) continue;
        seen.add(m);
        found.push(m);
      }
    });
    for (var j = 0; j < found.length; j++) FX.registerEnv(found[j], 0.85);
    return found.length;
  };

  // ---------- 每帧更新 ----------
  var _c1 = new THREE.Color();
  FX.update = function (dt, elapsed) {
    var S = XF.sky, E = XF.engine;
    if (!S || !S.state) return;
    var st = S.state, c = XF.clock || {};
    var day = st.day || 0, dusk = st.dusk || 0, night = st.night || 0;
    var over = Math.min(1, ((c.cloud || 0) * 0.8 + (c.rain || 0) * 0.5));
    // 云色（sRGB 直出）：白天暖白 → 黄昏橙粉 → 夜晚冷蓝
    if (FX.cloudMat) {
      _c1.setRGB(1.0, 0.98, 0.95); _c1.lerp(_c2n.setRGB(0.30, 0.37, 0.55), night * 0.90);
      _c1.lerp(_c2d.setRGB(1.0, 0.72, 0.58), dusk * 0.55);
      _c1.multiplyScalar(1.0 - over * 0.30);
      _c1.convertSRGBToLinear();                       // 材质 color 走线性空间，输出时再编码回 sRGB
      FX.cloudMat.color.copy(_c1);
      FX.cloudMat.opacity = 0.95 - over * 0.22 - night * 0.12;
    }
    // 环境反射低频重建（只在天色档位真正变化时重建，且至少间隔 18s；画质 low 不重建）
    var q = E.quality;
    if (q !== 'low' && FX.envUsers.length) {
      var bucket = Math.round(day * 6) + '|' + Math.round(dusk * 4) + '|' + Math.round(over * 3);
      if (bucket !== FX.envKey && (elapsed - FX.lastEnvT) > 18) {
        FX.envKey = bucket;
        FX.buildEnv();
      }
    }
    // R73：金属材质自动扫挂（4s 一次）
    FX._sweepT = (FX._sweepT === undefined ? 2.0 : FX._sweepT) - (dt || 0.016);
    if (FX._sweepT <= 0) {
      FX._sweepT = 4;
      if (FX.envTex && q !== 'low') { try { FX.sweepEnv(E.scene); } catch (eS) { } }
    }
  };
  var _c2n = new THREE.Color(), _c2d = new THREE.Color();
})();