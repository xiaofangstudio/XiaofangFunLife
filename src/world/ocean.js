/* 小方趣生活 · Ultra-Water 海面（R40）
 * ported from IanCadle/Ultra-Water (MIT)：3 级联 FFT 位移/白沫 + 拍岸碎浪带 + 水下焦散 + 太阳闪点 + 次表面散射。
 * r128 兼容方案：ultra_water.js 用 CPU 64² Tessendorf FFT 产出 6 张 RGBA8 可平铺纹理；本文件是相机跟随极坐标海网格 + 着色器。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};

  var O = { mesh: null, mat: null, renderer: null, _uw: null, _flat: null };

  O.buildCoastTex = function () {
    var Tn = XF.world.terrain; if (!Tn || !Tn.sd) return null;
    var N = 1024, X0 = -1600, Z0 = -1500, W = 3500, H = 3500;
    var data = new Uint8Array(N * N * 4);
    for (var j = 0; j < N; j++) {
      var z = Z0 + (j + 0.5) / N * H;
      for (var i = 0; i < N; i++) {
        var x = X0 + (i + 0.5) / N * W;
        var d = Tn.sd(x, z);
        var v = Math.round(((d / 120 + 1) * 0.5) * 255);
        v = v < 0 ? 0 : (v > 255 ? 255 : v);
        var o = (j * N + i) * 4;
        data[o] = v; data[o + 1] = v; data[o + 2] = v; data[o + 3] = 255;
      }
    }
    var tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    O.coastOrigin = new THREE.Vector2(X0, Z0); O.coastSize = new THREE.Vector2(W, H);
    return tex;
  };

  function flatTex() {
    var data = new Uint8Array(64 * 64 * 4);
    for (var i = 0; i < 64 * 64; i++) { data[i * 4] = 128; data[i * 4 + 1] = 128; data[i * 4 + 2] = 128; data[i * 4 + 3] = 0; }
    var t = new THREE.DataTexture(data, 64, 64, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
    return t;
  }

  // 极坐标相机中心网格：近处 0.32m 密度，按 1.09 倍几何外扩到 7.2km 海平线
  function polarGeo(seg, rings, r0, rMax) {
    var pos = [], idx = [];
    pos.push(0, 0, 0);
    for (var i = 0; i < rings; i++) {
      var r = i === 0 ? r0 : r0 * Math.pow(rMax / r0, i / (rings - 1));
      for (var j = 0; j <= seg; j++) {
        var a = j / seg * Math.PI * 2;
        pos.push(Math.cos(a) * r, 0, Math.sin(a) * r);
      }
    }
    var ringStart = function (i) { return 1 + i * (seg + 1); };
    for (var j2 = 0; j2 < seg; j2++) idx.push(0, ringStart(0) + j2 + 1, ringStart(0) + j2);
    for (var i2 = 0; i2 < rings - 1; i2++) {
      var a0 = ringStart(i2), b0 = ringStart(i2 + 1);
      for (var j3 = 0; j3 < seg; j3++) {
        var v00 = a0 + j3, v01 = a0 + j3 + 1, v10 = b0 + j3, v11 = b0 + j3 + 1;
        idx.push(v00, v11, v10, v00, v01, v11); // +Y 朝上
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }

  O.init = function (scene) {
    var prof = XF.engine && XF.engine.profile;
    var low = prof && (prof.software || prof.mobile);
    var geo = low ? polarGeo(88, 84, 0.4, 6800) : polarGeo(128, 122, 0.32, 7200);
    var coastTex = O.buildCoastTex();
    O._flat = flatTex();
    O.renderer = (XF.engine && XF.engine.renderer) || null;
    var uw = XF.world.ultraWater;
    if (uw && !uw.ready && O.renderer) { try { uw.init(O.renderer); } catch (e) { } }
    O._uw = uw && uw.ready ? uw : null;
    var dT = function (i) { return (O._uw && O._uw.disp[i]) || O._flat; };
    var sT = function (i) { return (O._uw && O._uw.slope[i]) || O._flat; };
    var TH = [0.55, 0.18, 0.045];
    var mat = new THREE.ShaderMaterial({
      polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 16, side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(0.5, 0.6, 0.2) },
        uSunColor: { value: new THREE.Color(0xfff2d0) },
        uSkyTop: { value: new THREE.Color(0x2c6fbb) },
        uSkyHorizon: { value: new THREE.Color(0xa9d7f0) },
        uDeep: { value: new THREE.Color(0x17a6b8) },
        uShallow: { value: new THREE.Color(0x7ff0dc) },
        uMid: { value: new THREE.Color(0x37cfd0) },
        uDeepF: { value: new THREE.Color(0x083a66) },
        uShallowF: { value: new THREE.Color(0x4bdccb) },
        uMidF: { value: new THREE.Color(0x1491b8) },
        uFogColor: { value: new THREE.Color(0xbfe0f0) },
        uFogDensity: { value: 0.00022 },
        uRain: { value: 0 },
        uSunI: { value: 1.0 },
        uCoast: { value: coastTex },
        uCoastOrigin: { value: O.coastOrigin || new THREE.Vector2(-1600, -1500) },
        uCoastSize: { value: O.coastSize || new THREE.Vector2(3500, 3500) },
        uDisp0: { value: dT(0) }, uDisp1: { value: dT(1) }, uDisp2: { value: dT(2) },
        uSlope0: { value: sT(0) },
        uLen: { value: new THREE.Vector3(600, 85, 12) },
        uHMax: { value: new THREE.Vector3(TH[0] * 5, TH[1] * 5, TH[2] * 5) },
        uDMax: { value: new THREE.Vector3(TH[0] * 6, TH[1] * 6, TH[2] * 6) },
        uDetail: { value: low ? 0.55 : 1.0 }, uHiWater: { value: 1.0 }
      },
      vertexShader: [
        'uniform float uTime; uniform sampler2D uCoast; uniform vec2 uCoastOrigin; uniform vec2 uCoastSize;',
        'uniform sampler2D uDisp0; uniform sampler2D uDisp1; uniform sampler2D uDisp2;',
        'uniform vec3 uLen; uniform vec3 uHMax; uniform vec3 uDMax; uniform float uHiWater;',
        'varying vec3 vWorld; varying vec2 vBase; varying float vSD; varying float vCalm;',
        'vec3 fftD(sampler2D t, vec2 uv, float hm, float dm){ vec4 d = texture2D(t, uv); return vec3((d.r*2.0-1.0)*hm, (d.g*2.0-1.0)*dm, (d.b*2.0-1.0)*dm); }',
        'void main(){',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vec2 p = wp.xz;',
        '  vec2 cuv = (p - uCoastOrigin) / uCoastSize;',
        '  float inb = step(0.0, cuv.x) * step(cuv.x, 1.0) * step(0.0, cuv.y) * step(cuv.y, 1.0);',
        '  float sd = mix(120.0, texture2D(uCoast, clamp(cuv, 0.001, 0.999)).r * 240.0 - 120.0, inb);',
        '  float calm = smoothstep(12.0, 148.0, sd);',
        '  float dcam = length(cameraPosition - wp.xyz);',
        '  float w1 = 1.0 - smoothstep(130.0, 430.0, dcam);',
        '  float w2 = 1.0 - smoothstep(38.0, 140.0, dcam);',
        '  vec3 a0 = fftD(uDisp0, p / uLen.x, uHMax.x, uDMax.x);',
        '  vec3 a1 = fftD(uDisp1, p / uLen.y, uHMax.y, uDMax.y) * w1;',
        '  vec3 a2 = fftD(uDisp2, p / uLen.z, uHMax.z, uDMax.z) * w2;',
        '  float ampK = 1.0 + 0.15 * smoothstep(-6800.0, -5200.0, p.x);',
        '  float shoreK = 0.06 + 0.94 * calm;',
        '  // R46：波高/水平搅动在岸线（sd ≤ 0）硬钳到 0，码头/海堤/浅滩不会再有海水涌上岸溢出',
        '  float shoreMask = smoothstep(-1.5, 26.0, sd) * step(0.0, sd);',
        '  float farW = (1.0 - smoothstep(140.0, 520.0, dcam)) * uHiWater * shoreMask;',
        '  float h = (a0.x + a1.x + a2.x) * shoreK * ampK * farW;',
        '  vec2 chop = (a0.yz + a1.yz * mix(0.25, 1.0, calm) + a2.yz * mix(0.1, 1.0, calm)) * (0.2 + 0.8 * calm) * ampK * farW;',
        '  float waveY = h * 0.92 * shoreMask * uHiWater;',
        '  wp.y += waveY;',
        '  wp.xz += chop * 0.55 * shoreMask;',
        '  vBase = p; vSD = sd; vCalm = calm; vWorld = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uSkyTop; uniform vec3 uSkyHorizon;',
        'uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uMid; uniform vec3 uFogColor; uniform float uFogDensity; uniform float uRain; uniform float uSunI;',
        'uniform vec3 uDeepF; uniform vec3 uShallowF; uniform vec3 uMidF;',
        'uniform sampler2D uCoast; uniform vec2 uCoastOrigin; uniform vec2 uCoastSize;',
        'uniform sampler2D uDisp0; uniform sampler2D uDisp1; uniform sampler2D uDisp2;',
        'uniform vec3 uLen; uniform float uDetail;',
        'varying vec3 vWorld; varying vec2 vBase; varying float vSD; varying float vCalm;',
        'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
        '  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }',
        'float fbm3(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<3;i++){ s += a*noise(p); p = p*2.03 + vec2(11.3, 7.7); a *= 0.5; } return s; }',
        'vec2 fbmGrad(vec2 p){ float e = 0.14; float n0 = fbm3(p); return vec2(n0 - fbm3(p+vec2(e,0.0)), n0 - fbm3(p+vec2(0.0,e))) / e; }',
        'void main(){',
        '  vec2 p = vBase; float sd = vSD; float calm = vCalm; float t = uTime;',
        '  float dist = length(cameraPosition - vWorld);',
        '  float w1 = 1.0 - smoothstep(130.0, 430.0, dist);',
        '  float w2 = 1.0 - smoothstep(38.0, 140.0, dist);',
        '  float detailFade = 1.0 - smoothstep(45.0, 420.0, dist) * 0.90;',
        '  // ---- 连续解析波法线（多组方向波 + 分形细波，彻底消除纹理平铺格子）----',
        '  vec2 sl0 = vec2(0.0);',
        '  sl0 += vec2( 0.72,  0.34) * cos(dot(p, vec2( 0.205,  0.115)) + t * 1.05) * 0.36;',
        '  sl0 += vec2(-0.42,  0.80) * cos(dot(p, vec2(-0.170,  0.270)) + t * 1.45 + 1.3) * 0.28;',
        '  sl0 += vec2( 0.88, -0.52) * cos(dot(p, vec2( 0.520, -0.310)) + t * 2.25 + 2.1) * 0.17;',
        '  sl0 += vec2(-0.62, -0.86) * cos(dot(p, vec2(-0.830, -0.660)) + t * 2.90 + 0.7) * 0.11;',
        '  sl0 += vec2( 0.30,  0.98) * cos(dot(p, vec2( 0.390,  1.280)) + t * 3.70 + 3.3) * 0.07;',
        '  vec2 sl = sl0;',
        '  sl += fbmGrad(p * 0.42 + vec2(t * 0.22, -t * 0.16)) * 0.24 * detailFade;',
        '  sl += fbmGrad(p * 1.65 + vec2(-t * 0.42, t * 0.33)) * 0.035 * detailFade;',
        '  sl += vec2(sin(p.y * 2.9 + t * 7.5), cos(p.x * 3.1 - t * 6.8)) * uRain * 0.18;',
        '  // R82：雨滴涟漪——每个格子里一圈向外扩散的圆环扰动法线，雨越大越密',
        '  if (uRain > 0.02) {',
        '    vec2 rp = p * 1.25; vec2 ri = floor(rp), rf = fract(rp);',
        '    float rh = hash(ri + 3.7);',
        '    vec2 rc = vec2(hash(ri + 11.3), hash(ri + 23.9));',
        '    float rt = fract(t * (0.7 + rh * 0.5) + rh * 9.0);',
        '    float rd = length(rf - rc);',
        '    float rr2 = rt * 0.72;',
        '    float ring2 = sin((rd - rr2) * 44.0) * smoothstep(0.10, 0.0, abs(rd - rr2)) * (1.0 - rt) * (1.0 - rt);',
        '    sl += (rf - rc) / max(rd, 0.05) * ring2 * 0.34 * uRain;',
        '  }',
        '  float waveK = (0.30 + 0.70 * calm) * (0.64 + 0.36 * uDetail);',
        '  vec3 Ns = normalize(vec3(sl0.x * waveK, 1.0, sl0.y * waveK));',
        '  vec3 N = normalize(vec3(sl.x * waveK, 1.0, sl.y * waveK));',
        '  vec3 V = normalize(cameraPosition - vWorld);',
        '  float NdotV = max(dot(N, V), 0.001);',
        '  vec3 sdv = normalize(uSunDir);',
        '  vec3 sunCol = uSunColor * uSunI;',
        '  float sunUp = clamp(sdv.y, 0.0, 1.0);',
        '  float F = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);',
        '  vec3 R = reflect(-V, N); R.y = abs(R.y) * 0.96 + 0.02; R = normalize(R);',
        '  vec3 Rs = reflect(-V, Ns); Rs.y = abs(Rs.y) * 0.96 + 0.02; Rs = normalize(Rs);',
        '  float sunR = max(dot(Rs, sdv), 0.0);',
        '  // ---- 天空反射：保留黄昏/晴天原色，只轻微染海蓝 ------',
        '  vec3 skyRef = mix(uSkyHorizon, uSkyTop, smoothstep(0.0, 0.55, R.y));',
        '  skyRef = mix(skyRef, skyRef * vec3(0.62, 0.84, 1.0), 0.32);',
        '  skyRef += sunCol * (pow(sunR, 420.0) * 4.5 + pow(sunR, 40.0) * 0.85 + pow(sunR, 10.0) * 0.14);',
        '  // ---- 海体颜色：方岛深钴蓝外海 / 康岛果冻海，近岸薄荷浅滩 + 水下沙底焦散 ----',
        '  float jk = 1.0 - smoothstep(-6800.0, -5200.0, p.x);',
        '  vec3 deepC = mix(uDeepF, uDeep, jk), midC = mix(uMidF, uMid, jk), shalC = mix(uShallowF, uShallow, jk);',
        '  float shallow = 1.0 - smoothstep(18.0, 125.0, sd);',
        '  float midT = 1.0 - smoothstep(55.0, 390.0, sd);',
        '  vec3 body = mix(deepC, midC, midT * 0.94);',
        '  body = mix(body, shalC, shallow * 0.88);',
        '  body += sunCol * vec3(0.045, 0.13, 0.15) * (0.35 + 0.65 * sunUp) * (0.35 + 0.65 * midT);',
        '  float sb = 1.0 - smoothstep(1.0, 40.0, sd);',
        '  vec2 cp = p * 0.11 + vec2(t * 0.13, -t * 0.09);',
        '  float ca = fbm3(cp + vec2(fbm3(cp * 1.7 + t * 0.08), fbm3(cp * 1.3 - t * 0.07)));',
        '  float caust = pow(clamp(ca * 1.75 - 0.35, 0.0, 1.0), 4.0);',
        '  vec3 sandC = mix(vec3(0.86, 0.79, 0.60), vec3(0.58, 0.86, 0.80), 0.35) + vec3(0.42, 0.38, 0.22) * caust * (0.25 + 0.75 * sunUp);',
        '  body = mix(body, sandC, sb * 0.46);',
        '  body *= (0.80 + 0.20 * clamp(NdotV * 1.4, 0.0, 1.0));',
        '  // 光影逻辑：太阳越低，海水越深越暗并染上暖色天光，不再出现"黄昏紫天配亮青海"',
        '  float dayF = smoothstep(-0.03, 0.30, sdv.y);',
        '  float dusk = 1.0 - dayF;',
        '  body = mix(body * vec3(0.30, 0.34, 0.46), body, dayF);',
        '  body += mix(uFogColor, sunCol, 0.55) * dusk * 0.10;',
        '  // 浪峰次表面散射（迎光浪尖泛翡翠绿）',
        '  float hc = texture2D(uDisp0, p / uLen.x).r * 2.0 - 1.0;',
        '  float crest = smoothstep(-0.15, 0.78, hc);',
        '  float nearF = 1.0 - smoothstep(110.0, 520.0, dist);',
        '  float cr = crest * nearF;',
        '  float sss = pow(clamp(dot(N, sdv) * 0.5 + 0.5, 0.0, 1.0), 2.0) * (0.25 + 0.75 * cr) * calm;',
        '  body += vec3(0.08, 0.50, 0.38) * sunCol * sss * 0.58;',
        '  float backLit = pow(max(dot(V, -sdv), 0.0), 3.0) * max(0.0, hc) * nearF * 0.36;',
        '  body += vec3(0.22, 0.66, 0.50) * sunCol * backLit;',
        '  float Fw = clamp(F, 0.0, 0.86) * 0.34;',
        '  vec3 col = mix(body, skyRef, Fw);',
        '  // ---- 太阳高光带 + 太阳路径上的碎钻闪点 -------------------',
        '  vec3 H = normalize(sdv + V);',
        '  float NdotH = max(dot(Ns, H), 0.0), NdotL = max(dot(N, sdv), 0.0);',
        '  float spec = (pow(NdotH, 260.0) * 1.9 + pow(NdotH, 42.0) * 0.28 + pow(NdotH, 12.0) * 0.03) * (0.45 + 0.55 * sunUp);',
        '  col += sunCol * spec * (0.35 + 0.65 * F);',
        '  // 太阳路径上的柔光碎钻（平滑函数，不引入 hash 噪点）',
        '  col += sunCol * pow(sunR, 140.0) * 0.65 * uDetail * (0.4 + 0.6 * sunUp);',
        '  // ---- 白沫：FFT 挤压白浪 + 浪尖白帽 + 拍岸碎浪带 + 水线白边 ----',
        '  float f0 = texture2D(uDisp0, p / uLen.x).a;',
        '  float f1 = texture2D(uDisp1, p / uLen.y).a * 0.9 * w1;',
        '  float f2 = texture2D(uDisp2, p / uLen.z).a * 0.6 * w2;',
        '  float lace = fbm3(p * 0.20 + vec2(t * 0.16, -t * 0.11));',
        '  float patchN = fbm3(p * 0.030 + vec2(t * 0.018, 4.7));',
        '  float cap = smoothstep(0.34, 0.80, hc) * (0.30 + 0.70 * smoothstep(0.46, 0.72, lace)) * 0.42 * calm * nearF;',
        '  float whitecap = clamp(smoothstep(0.55, 1.05, (f0 + f1 + f2) * 1.25 + cap) * nearF + cap * 0.35, 0.0, 1.0);',
        '  float sn = fbm3(p * 0.055 + vec2(t * 0.03, 0.0));',
        '  float sn2 = fbm3(p * 0.23 + vec2(t * 0.07, 1.3));',
        '  float ph1 = sd * 0.36 + t * 1.55 + sn * 5.2 + (sn2 - 0.5) * 2.4;',
        '  float ph2 = sd * 0.21 + t * 1.08 + sn * 4.1 + 1.7 + (sn2 - 0.5) * 2.0;',
        '  float band1 = (1.0 - smoothstep(8.0, 46.0, sd)) * smoothstep(0.8, 4.0, sd);',
        '  float band2 = (1.0 - smoothstep(18.0, 82.0, sd)) * smoothstep(5.0, 18.0, sd) * 0.80;',
        '  float patchK = 0.62 + 0.38 * smoothstep(0.24, 0.58, patchN);',
        '  float b1 = smoothstep(0.45, 0.88, sin(ph1) * 0.5 + 0.5 + (lace - 0.5) * 0.85) * band1 * patchK;',
        '  float b2 = smoothstep(0.55, 0.93, sin(ph2) * 0.5 + 0.5 + (lace - 0.5) * 0.75) * band2 * patchK;',
        '  float swash = (1.0 - smoothstep(0.0, 13.0, sd)) * smoothstep(-3.0, 2.5, sd) * (0.45 + 0.55 * smoothstep(0.25, 0.7, 0.5 + 0.5 * sin(sd * 1.15 + t * 1.9 + sn * 5.0)));',
        '  float edge = (1.0 - smoothstep(1.2, 8.0, sd)) * (0.60 + 0.40 * sin(sd * 1.35 + t * 2.2 + sn * 6.0));',
        '  edge = smoothstep(0.25, 0.75, edge * (0.55 + 0.75 * lace));',
        '  float foam = clamp(whitecap * 0.66 + (b1 + b2) * (0.72 + 0.5 * lace) + swash * 0.75 + edge * 0.95, 0.0, 1.0);',
        '  vec3 foamCol = mix(vec3(0.86, 0.93, 1.0), sunCol * 0.42 + vec3(0.52), 0.35);',
        '  foamCol += sunCol * 0.14 * pow(max(dot(N, sdv), 0.0), 2.0);',
        '  col = mix(col, foamCol, foam * 0.90);',
        '  col += vec3(0.22, 0.52, 0.48) * (1.0 - smoothstep(0.0, 22.0, sd)) * 0.06;',
        '  // ---- 海雾 / 海平线雾化 ----------------------------------',
        '  float fogF = 1.0 - exp(-dist * uFogDensity * 0.30);',
        '  float haze = smoothstep(2600.0, 6800.0, dist) * 0.86;',
        '  col = mix(col, mix(uFogColor, uSkyHorizon, 0.45), clamp(fogF + haze, 0.0, 0.95));',
        '  // ---- R82：水下仰视海面 —— Snell 窗（抬头见明亮天光）+ 全内反射（平视/侧视见深水倒影）----',
        '  if (!gl_FrontFacing) {',
        '    vec3 Vup = normalize(-V);',
        '    float upC = clamp(Vup.y, 0.0, 1.0);',
        // R89：Snell 窗收窄更清晰（抬头才见天光圆窗，平视/侧视是深水全内反射），天空色偏青蓝不再惨白
        '    float win = smoothstep(0.60, 0.84, upC + sl.x * 0.05 + sl.y * 0.05);',
        '    vec3 skyU = mix(uSkyHorizon, uSkyTop, 0.55) * (0.52 + 0.42 * uSunI) * vec3(0.70, 0.90, 0.97);',
        '    vec3 sunU = normalize(uSunDir);',
        '    skyU += sunCol * pow(max(dot(Vup, sunU), 0.0), 22.0) * 0.9;',
        '    vec3 tirC = mix(uDeepF, uMidF, 0.55) * 0.30 + vec3(0.010, 0.060, 0.082);',
        '    float tirK = clamp(0.32 + 0.68 * pow(1.0 - upC, 2.2) + (1.0 - win) * 0.32, 0.0, 1.0);',
        '    col = mix(skyU, tirC, tirK);',
        '    col += vec3(0.36, 0.66, 0.74) * pow(1.0 - upC, 5.0) * 0.12;',
        '  }',
        '  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);',
        '}'
      ].join('\n')
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, XF.world.terrain.SEA_Y, 0);
    mesh.name = 'ocean';
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    scene.add(mesh);
    O.mesh = mesh; O.mat = mat;
    return mesh;
  };

  O.update = function (dt, skyState) {
    if (!O.mat) return;
    var u = O.mat.uniforms;
    u.uTime.value += dt;
    var uw = XF.world.ultraWater;
    var hiW = !(XF.engine && XF.engine.settings && XF.engine.settings.hiWater === false);
    u.uHiWater.value = hiW ? 1.0 : 0.0;
    u.uDetail.value = hiW ? ((XF.engine && XF.engine.profile && XF.engine.profile.software) ? 0.55 : 1.0) : 0.25;
    if (hiW && uw) {
      if (!uw.ready && O.renderer) { try { uw.init(O.renderer); } catch (e) { } }
      if (uw.ready) {
        // R82：室内看不见海面（被墙体/天花板挡住）时跳过 FFT 更新，把 ~11ms/帧 CPU 让出来
        var indoorSea = false;
        try { indoorSea = !!(XF.world.interiors && XF.world.interiors.current); } catch (eI) { }
        if (!indoorSea) uw.update(dt);
        u.uDisp0.value = uw.disp[0]; u.uDisp1.value = uw.disp[1]; u.uDisp2.value = uw.disp[2];
      }
    }
    var cam = (XF.engine && XF.engine.camera) || XF.camera;
    if (O.mesh && cam) {
      O.mesh.position.x = cam.position.x;
      O.mesh.position.z = cam.position.z;
      O.mesh.position.y = XF.world.terrain.SEA_Y;
    }
    if (skyState) {
      u.uSunDir.value.copy(skyState.sunDir);
      u.uSunColor.value.copy(skyState.sunColor);
      u.uSkyTop.value.copy(skyState.topColor);
      u.uSkyHorizon.value.copy(skyState.horizonColor);
      u.uFogColor.value.copy(skyState.fogColor);
      u.uFogDensity.value = skyState.fogDensity;
      u.uSunI.value = skyState.sunIntensity;
    }
    u.uRain.value = XF.clock ? XF.clock.rain : 0;
  };
  XF.world.ocean = O;
})();