/* 小方趣生活 · 天空与光照：大气渐变、太阳/月亮、程序化云层、星空、雨、闪电、雾
 * 时间由 XF.clock 驱动；输出 XF.sky.state 供海面等共享。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;

  var S = {
    sun: null, moon: null, hemi: null, dome: null, domeMat: null, rain: null, rainPos: null,
    flash: 0, flashTimer: 20, flashLight: null,
    state: {
      sunDir: new THREE.Vector3(0.4, 0.7, 0.3), sunColor: new THREE.Color(0xfff2d6),
      topColor: new THREE.Color(0x2a6cc0), horizonColor: new THREE.Color(0xa9d7f4),
      midColor: new THREE.Color(0xd2ecfd), cloudSun: 0,
      fogColor: new THREE.Color(0xc6e2f4), fogDensity: 0.00018, sunIntensity: 1.1,
      day: 1, night: 0, dusk: 0, sunVis: 1
    }
  };
  window.XF.sky = S;

  // 晴空色板
  // 注意：天穹 shader 末尾有 pow(col, 2.2)（手写线性化），uniform 里要给「显示值^(1/2.2)」的预提亮色，
  // 否则会被压暗发深蓝。下面数值已按最终显示效果（浅天蓝→乳白天际）反推好，不要再按普通 hex 调深。
  var C = {
    // R72：透亮晴空——天顶更深更纯的蓝，天际保持乳白，蓝天与白云之间拉开对比，不再一片灰白雾纱
    dayTop: new THREE.Color(0x84c4f4), dayMid: new THREE.Color(0xc2e5fb), dayHor: new THREE.Color(0xf4fbff), daySun: new THREE.Color(0xfff0d4), dayFog: new THREE.Color(0xe8f4fc),
    duskTop: new THREE.Color(0x8f98d2), duskMid: new THREE.Color(0xc79fd4), duskHor: new THREE.Color(0xffd4ac), duskSun: new THREE.Color(0xffd0a2), duskFog: new THREE.Color(0xffc7a6),
    // R69：四季白昼色板（春薄云偏青 / 夏积云厚高对比 / 秋暖金高层云 / 冬低角度冷光）
    springTop: new THREE.Color(0x87c9eb), springMid: new THREE.Color(0xcbeaf7), springHor: new THREE.Color(0xf2fbf2), springFog: new THREE.Color(0xe5f3f0),
    summerTop: new THREE.Color(0x6bb5f2), summerMid: new THREE.Color(0xbfe3fc), summerHor: new THREE.Color(0xf0faff), summerFog: new THREE.Color(0xe0f1fb),
    autumnTop: new THREE.Color(0x91bce3), autumnMid: new THREE.Color(0xd3e3f0), autumnHor: new THREE.Color(0xfbf0dc), autumnFog: new THREE.Color(0xf2e6d3),
    winterTop: new THREE.Color(0xa3c6e6), winterMid: new THREE.Color(0xd5e5f2), winterHor: new THREE.Color(0xf4f8fc), winterFog: new THREE.Color(0xe6eef5),
    // 日出 / 晚霞双色板（晚霞：粉紫天顶 + 橙红天际；日出：冷蓝 + 粉金）
    riseTop: new THREE.Color(0x7e9fd6), riseMid: new THREE.Color(0xefc3c4), riseHor: new THREE.Color(0xffd9ae), riseSun: new THREE.Color(0xffe0b4), riseFog: new THREE.Color(0xffe2c4),
    setTop: new THREE.Color(0x5f6fb4), setMid: new THREE.Color(0xd190b8), setHor: new THREE.Color(0xffa96e), setSun: new THREE.Color(0xffb77e), setFog: new THREE.Color(0xf4b78c),
    nightTop: new THREE.Color(0x0a1122), nightMid: new THREE.Color(0x122036), nightHor: new THREE.Color(0x1d3048), nightSun: new THREE.Color(0xa9bce4), nightFog: new THREE.Color(0x101c2c),
    // R89：阴雨色板压暗压蓝（旧版偏亮偏白，雨天整幅画面像蒙了白纱）
    greyTop: new THREE.Color(0x76858f), greyMid: new THREE.Color(0x8f9ca6), greyHor: new THREE.Color(0xb0bcc5), greyFog: new THREE.Color(0x9fabb5),
    stormTop: new THREE.Color(0x39434f), stormMid: new THREE.Color(0x485260), stormHor: new THREE.Color(0x5e6a76), stormFog: new THREE.Color(0x58636f),
    top: new THREE.Color(), mid: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), fog: new THREE.Color(),
    cloudDusk: new THREE.Color(0xff9a5a),
    ground: new THREE.Color(0x5b6168)
  };
  // R70：日出 / 日落多套色板——按日期种子轮换，不再是每天同一张晚霞
  var RISE_PRESETS = [
    { top: 0x7e9fd6, mid: 0xefc3c4, hor: 0xffd9ae, sun: 0xffe0b4, fog: 0xffe2c4, cloud: 0xffc890 }, // 粉金晨光
    { top: 0x5c6fa8, mid: 0xd89a78, hor: 0xff9a4a, sun: 0xff9440, fog: 0xf5b07a, cloud: 0xff7a30 }, // 赤金朝阳
    { top: 0x8a8ec8, mid: 0xe0b0c8, hor: 0xffc0c8, sun: 0xffd0c0, fog: 0xffd2c4, cloud: 0xff9aa0 }, // 粉紫朝霞
    { top: 0x86a8cc, mid: 0xd8e0e2, hor: 0xf6ead2, sun: 0xfff0d4, fog: 0xecf0f0, cloud: 0xffd0a0 }  // 清冷晨光
  ];
  var SET_PRESETS = [
    { top: 0x5f6fb4, mid: 0xd190b8, hor: 0xffa96e, sun: 0xffb77e, fog: 0xf4b78c, cloud: 0xff9a5a }, // 金橙晚霞
    { top: 0x4a3f7a, mid: 0xc05a66, hor: 0xff7a3c, sun: 0xff9a4a, fog: 0xf0a070, cloud: 0xff5a22 }, // 火烧云
    { top: 0x5a4f9a, mid: 0x9a6ec0, hor: 0xf0a8c8, sun: 0xffc0d0, fog: 0xe8b0c8, cloud: 0xff8fb0 }, // 紫霞
    { top: 0x6f7fb0, mid: 0xb8a0c8, hor: 0xffc890, sun: 0xffd09a, fog: 0xf2c6a0, cloud: 0xffa25a }  // 金粉余晖
  ];
  (function () {
    function conv(list) {
      list.forEach(function (p) { for (var k in p) p[k] = new THREE.Color(p[k]); });
    }
    conv(RISE_PRESETS); conv(SET_PRESETS);
  })();
  var CLOUD_SCALE = 0.95;  // 云层投影倍率（JS 与 GLSL 必须一致）；调小 = 云团更大更连贯

  // ---------- 程序化云（与天穹 GLSL 完全同式，CPU 端算「太阳方向云量」） ----------
  function fract(x) { return x - Math.floor(x); }
  function hash2(x, y) {
    var px = fract(x * 0.1031), py = fract(y * 0.1031), pz = px;
    var d = px * (py + 33.33) + py * (pz + 33.33) + pz * (px + 33.33);
    px += d; py += d; pz += d;
    return fract((px + py) * pz);
  }
  function vnoise(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    var a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function fbm4(x, y) { var s = 0, a = 0.52; for (var i = 0; i < 4; i++) { s += a * vnoise(x, y); x = x * 2.03 + 3.1; y = y * 2.03 + 1.7; a *= 0.5; } return s; }
  function fbm3(x, y) { var s = 0, a = 0.52; for (var i = 0; i < 3; i++) { s += a * vnoise(x, y); x = x * 2.03 + 3.1; y = y * 2.03 + 1.7; a *= 0.5; } return s; }
  function fbm2(x, y) { var s = 0, a = 0.6; for (var i = 0; i < 2; i++) { s += a * vnoise(x, y); x = x * 2.11 + 1.3; y = y * 2.11 + 7.7; a *= 0.5; } return s; }
  function cloudVal(x, y) {
    // 与 GLSL cloudBase 同式：单倍频域扭曲 + 基础形 + 细节层 + 大尺度偏置（和 GPU 端保持同一套开销档）
    var wx = vnoise(x * 0.5, y * 0.5) - 0.5;
    var wy = vnoise(x * 0.5 + 7.1, y * 0.5 + 3.3) - 0.5;
    var qx = x + wx * 0.8, qy = y + wy * 0.8;
    var f = fbm3(qx * 1.05, qy * 1.05);
    var d = fbm2(qx * 3.1 + 5.0, qy * 3.1 + 2.0);
    var b = fbm2(qx * 0.33 + 5.0, qy * 0.33 + 9.0);
    return f * 0.74 + d * 0.26 + (b - 0.5) * 0.14;
  }
  // R73：太阳周围 16 方位云隙开度（1=缝/晴空，0=被云挡死），CPU 每帧按视角基向量算一圈，供后处理丁达尔光柱用
  S.gapMask = new Float32Array(16); for (var _gi = 0; _gi < 16; _gi++) S.gapMask[_gi] = 1;
  function smoothstepF(a, b, x) { var t = U.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  S.init = function (scene) {
    // ---------- 天穹 ----------
    var geo = new THREE.SphereGeometry(4200, 64, 32);
    var mat = new THREE.ShaderMaterial({
      // 天穹放在不透明队列最后画 + 开深度测试：被建筑/地形挡住的像素直接丢弃，省掉整片天空的填充开销
      side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(0xa8d7f8) }, uMid: { value: new THREE.Color(0xd2ecfd) }, uHor: { value: new THREE.Color(0xf5fbff) },
        uSunColor: { value: new THREE.Color(0xfff6e2) }, uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3) },
        uMoonDir: { value: new THREE.Vector3(-0.4, -0.7, -0.3) },
        uTime: { value: 0 }, uCloud: { value: 0.2 }, uOvercast: { value: 0 }, uNight: { value: 0 }, uDusk: { value: 0 },
        uSunVis: { value: 1 }, uDiff: { value: 1 }, uCloudSun: { value: 0 }, uUltra: { value: 0 }, uLite: { value: 0 },
        uRain: { value: 0 }, uStorm: { value: 0 }, uSnow: { value: 0 }, uRainbow: { value: 0 },
        uDuskCol: { value: new THREE.Color(0xff9a5a) }, uAurora: { value: 0 }
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; }',
      fragmentShader: [
        'uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uSunColor; uniform vec3 uSunDir; uniform vec3 uMoonDir;',
        'uniform float uTime; uniform float uCloud; uniform float uOvercast; uniform float uNight; uniform float uDusk; uniform float uSunVis; uniform float uDiff; uniform float uCloudSun; uniform float uUltra; uniform float uLite;',
        'uniform float uRain; uniform float uStorm; uniform float uSnow; uniform float uRainbow; uniform vec3 uDuskCol; uniform float uAurora;',
        'varying vec3 vDir;',
        // sin-free hash（与 sky.js 里 CPU 端 hash2 完全同式，用于实时算「太阳方向云量」）
        'float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
        'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
        '  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y); }',
        'float fbm4(vec2 p){ float s = 0.0, a = 0.52; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + vec2(3.1,1.7); a *= 0.5; } return s; }',
        'float fbm3(vec2 p){ float s = 0.0, a = 0.52; for(int i=0;i<3;i++){ s += a*noise(p); p = p*2.03 + vec2(3.1,1.7); a *= 0.5; } return s; }',
        'float fbm2(vec2 p){ float s = 0.0, a = 0.6; for(int i=0;i<2;i++){ s += a*noise(p); p = p*2.11 + vec2(1.3,7.7); a *= 0.5; } return s; }',
        // 域扭曲后的云密度场：基础形 fbm + 高频细节层 fbm（细节权重加大到 0.26 → 云体有絮状结构，不是光滑团块）
        'float cloudBase(vec2 p){',
        '  if (uLite > 0.5) return (noise(p * 1.35) * 0.82 + noise(p * 3.9 + vec2(2.3, 5.1)) * 0.20) * 0.9 + 0.02;',
        '  vec2 w = vec2(noise(p * 0.5), noise(p * 0.5 + vec2(7.1, 3.3))) - 0.5;',
        '  vec2 q = p + w * 0.8;',
        '  float f = (uDiff > 0.25) ? (uUltra > 0.5 ? fbm4(q * 1.05) : fbm3(q * 1.05)) : fbm2(q * 1.05);',
        '  float d = (uUltra > 0.5) ? (fbm3(q * 3.1 + vec2(5.0, 2.0)) * 0.55 + fbm2(q * 6.5 + vec2(1.7, 4.2)) * 0.45) : ((uDiff > 0.25) ? fbm2(q * 3.1 + vec2(5.0, 2.0)) : 0.5);',
        '  float b = fbm2(q * 0.33 + vec2(5.0, 9.0));',
        '  return f * 0.74 + d * 0.26 + (b - 0.5) * 0.14;',
        '}',
        // R90：夜空星点（sin-free hash + 每格随机偏移，摆脱旧版规则网格感；band 让银河带里星更密）
        'float sHash(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }',
        'float starField(vec3 d, float scale, float thr, float rad, float seed, float t, float band){',
        '  vec3 p = d * scale + seed * 17.3;',
        '  vec3 c = floor(p);',
        '  float rn = sHash(c + seed);',
        '  if (rn < thr - band * 0.030) return 0.0;',
        '  vec3 f = fract(p) - 0.5;',
        '  vec3 off = vec3(sHash(c + 1.7), sHash(c + 5.3), sHash(c + 9.1)) - 0.5;',
        '  float dist = length(f - off * 0.64);',
        '  float core = smoothstep(rad, rad * 0.12, dist);',
        '  float halo = max(0.0, 1.0 - dist / (rad * 5.2));',
        '  halo = halo * halo * halo * 0.30;',
        '  float tw = 0.66 + 0.34 * sin(t * (1.25 + rn * 3.8) + rn * 80.0);',
        '  return (core + halo) * tw;',
        '}',
        'float hexSDF(vec2 p, float s){ p = abs(p); return max(dot(p, vec2(0.8660254, 0.5)), p.y) - s; }',
        // 光谱色：h 从 0.78(紫) → 0.0(红)
        'vec3 rbhue(float h){ vec3 p = abs(fract(vec3(h) + vec3(0.0, 0.6667, 0.3333)) * 6.0 - 3.0); return clamp(p - 1.0, 0.0, 1.0); }',
        'void main(){',
        '  vec3 dir = normalize(vDir);',
        '  float yy = dir.y;',
        '  vec3 su = normalize(uSunDir);',
        '  float dn = dot(dir, su);',
        '  float sd = max(dn, 0.0);',
        // ---- 晴空底色：乳白天际 → 浅天蓝 → 清透顶蓝（比旧版轻、亮、不发闷） ----
        '  float yc = clamp(yy, 0.0, 1.0);',
        '  vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.16, yc));',
        '  col = mix(col, uTop, smoothstep(0.12, 0.82, yc));',
        '  col = mix(col, uHor * 0.94, smoothstep(0.0, -0.10, yy));',
        // ---- 太阳本体：被实时云量 uCloudSun 遮挡 ----
        '  float sunCut = 1.0 - clamp(uCloudSun, 0.0, 1.0) * 0.92;',
        '  float disk = smoothstep(0.99962, 0.99988, dn);',
        '  float halo = pow(sd, 190.0) * 0.80 + pow(sd, 36.0) * 0.22 + pow(sd, 6.0) * 0.09;',
        '  col += uSunColor * (disk * 5.0 * sunCut + halo * (0.28 + 0.72 * sunCut)) * uSunVis;',
        '  float sunVis2 = uSunVis * (0.25 + 0.75 * sunCut);',
        '  if (dn > 0.42 && uLite < 0.5) {',
        '    vec3 rgt = normalize(cross(su, vec3(0.0, 1.0, 0.0)) + vec3(0.0001));',
        '    vec3 upv = cross(rgt, su);',
        '    vec2 q = vec2(dot(dir, rgt), dot(dir, upv)) / dn;',
        '    float ql = length(q);',
        // 六边形太阳光晕（随云遮挡变暗）
        '    float hd1 = hexSDF(q, 0.105);',
        '    float hd2 = hexSDF(q, 0.185);',
        '    float ring1 = exp(-abs(hd1) * 52.0);',
        '    float ring2 = exp(-abs(hd2) * 78.0);',
        '    float fill1 = smoothstep(0.02, -0.09, hd1) * 0.10;',
        '    float spikes6 = pow(abs(cos(atan(q.y, q.x) * 3.0)), 30.0) * exp(-ql * 4.6) * 0.6;',
        '    float hexHalo = (ring1 * 0.9 + ring2 * 0.5 + fill1) * smoothstep(0.72, 0.10, ql) + spikes6;',
        '    col += uSunColor * hexHalo * sunVis2 * 0.40;',
        // 云隙光（实时程序化光柱：太阳穿过云层缝隙射出的光束，云越多越明显）
        '    if (uSunVis > 0.01 && ql < 3.2) {',
        '      float ang = atan(q.y, q.x);',
        '      float beam = noise(vec2(ang * 6.5 + uTime * 0.02, uTime * 0.05)) * 0.62 + noise(vec2(ang * 15.0 - uTime * 0.03, 4.7 + uTime * 0.03)) * 0.38;',
        '      beam = pow(beam, 2.2);',
        '      float reach = exp(-ql * 1.45) * (1.0 - exp(-ql * 12.0));',
        '      col += uSunColor * beam * reach * (0.10 + 0.55 * clamp(uCloudSun, 0.0, 1.0)) * sunVis2 * 0.42;',
        '    }',
        // 22° 日晕 + 光谱彩环（仅 high 画质）
        '    if (dn > 0.76 && uDiff > 0.75) {',
        '      float ang2 = acos(clamp(dn, -1.0, 1.0));',
        '      float e1 = (ang2 - 0.115) * 44.0, e2 = (ang2 - 0.162) * 58.0, e3 = (ang2 - 0.385) * 15.0;',
        '      float ringA = exp(-e1 * e1), ringB = exp(-e2 * e2) * 0.55, halo22 = exp(-e3 * e3) * 0.14;',
        '      vec3 spec = 0.5 + 0.5 * cos(vec3(0.0, 1.9, 3.85) + ang2 * 58.0);',
        '      col += (uSunColor * halo22 + mix(uSunColor, spec, 0.78) * (ringA * 0.40 + ringB)) * sunVis2 * smoothstep(0.76, 0.86, dn);',
        '    }',
        '  }',
        // ---- 程序化体积云：两层视差 + 域扭曲 + 朝太阳自阴影，纯 fBm 实时计算，无贴图无硬边 ----
        '  float hf = smoothstep(0.0, 0.16, yy);',
        '  float cloudA = 0.0;',
        '  if (hf > 0.002) {',
        '    vec2 wind = vec2(uTime * 0.0042, uTime * 0.0016);',
        // R73：自然积云——基础形 + 高频细节层 + 云缘微侵蚀出絮状毛边 + 朝太阳自阴影；云芯厚实、边缘毛茸，不再是模糊白团
        '    vec2 p1 = dir.xz / (yy + 0.16) * 0.95 + wind;',
        '    vec2 p2 = dir.xz / (yy + 0.34) * 1.45 + wind * 0.6 + vec2(4.3, -2.7);',
        '    float covAmt = clamp(uCloud * 1.05 + 0.02, 0.0, 1.0);',
        '    float thr = 0.66 - covAmt * 0.36 - uUltra * 0.02;',
        '    float v1 = (cloudBase(p1) - 0.46) * 2.3 + 0.5;',
        // 边缘微侵蚀：高频噪声只在云边过渡带生效，把边缘咬成絮状毛边（云芯不受影响）
        '    float micro = noise(p1 * 14.0 + vec2(3.7, 1.1)) * 0.6 + noise(p1 * 29.0 + vec2(9.1, 5.3)) * 0.4;',
        '    float edgeBand = smoothstep(thr - 0.07, thr + 0.10, v1) * (1.0 - smoothstep(thr + 0.10, thr + 0.32, v1));',
        '    float dv = v1 + (micro - 0.5) * 0.17 * edgeBand;',
        '    float dens = smoothstep(thr - 0.012, thr + 0.075, dv);',
        '    float wisp = smoothstep(thr - 0.10, thr + 0.02, dv) * (1.0 - dens);',
        '    float thick = clamp((dv - thr) / 0.42, 0.0, 1.0);',
        // 第二层：中低空碎积云，给天空加纵深
        '    float v2 = (uLite > 0.5) ? 0.0 : ((fbm2(p2 * 1.25) - 0.46) * 2.1 + 0.5);',
        '    float m2 = smoothstep(thr + 0.06, thr + 0.30, v2) * 0.34;',
        // 超高：第三层超厚积云核（只加厚云芯，不铺满整片天）
        '    float m3 = 0.0;',
        '    if (uUltra > 0.5) {',
        '      vec2 p3 = dir.xz / (yy + 0.095) * 0.42 + wind * 0.45 + vec2(-6.2, 3.4);',
        '      float v3 = (fbm3(p3 * 0.62) - 0.46) * 2.3 + 0.5;',
        '      m3 = smoothstep(thr + 0.14, thr + 0.34, v3) * 0.42 * thick;',
        '    }',
        '    float alpha = clamp(dens + wisp * 0.30 + m2 * 0.42 + m3, 0.0, 1.0) * hf;',
        // 朝太阳方向自阴影：受光面暖白、背光面/厚云底冷灰蓝，云体有体积
        '    float shade = 0.66;',
        '    if (uDiff > 0.25) {',
        '      float vs = (fbm2((p1 + su.xz * 0.34) * 1.05) - 0.46) * 2.6 + 0.5;',
        '      if (uUltra > 0.5) vs = (cloudBase((p1 + su.xz * 0.34) * 1.02) - 0.46) * 2.3 + 0.5;',
        '      shade = clamp(0.62 + (v1 - vs) * 1.35 + (1.0 - thick) * 0.14, 0.34, 1.0);',
        '    }',
        '    vec3 clShd = mix(vec3(0.50, 0.59, 0.75), vec3(0.64, 0.72, 0.84), uOvercast);',
        '    float litF = clamp(0.14 + shade * 0.90 + (1.0 - thick) * 0.06, 0.0, 1.0);',
        '    vec3 cl = mix(clShd, vec3(1.0, 0.985, 0.962), litF);',
        '    cl = mix(cl, uSunColor, 0.12 * sunCut * pow(sd, 2.0));',
        '    cl = mix(cl, vec3(0.78, 0.83, 0.90) * (0.85 + 0.25 * litF), uOvercast * 0.40);',
        // R70：按天气换云相——雨云/雷雨云压暗压沉（云底深灰蓝、云顶仍亮），雪云发白低反差
        '    float wetCloud = clamp(uRain * 0.95 + uStorm * 0.72, 0.0, 1.0);',
        '    cl = mix(cl, vec3(0.20, 0.24, 0.32) + vec3(0.10, 0.12, 0.16) * litF, wetCloud * (0.62 + 0.30 * thick));',
        '    cl = mix(cl, vec3(0.88, 0.91, 0.95), clamp(uSnow * 0.55, 0.0, 1.0) * (1.0 - wetCloud * 0.5));',
        // 逆光银边：云缘被太阳从背后打亮
        '    float rim = wisp * 1.15 * pow(sd, 3.0);',
        '    cl += uSunColor * rim * 0.42 * uSunVis * (1.0 - clamp(uCloudSun, 0.0, 1.0) * 0.4);',
        // R70：逆光火烧云——太阳被云挡在背后时，太阳附近那片云从背后被打透：边缘橙黄发亮、厚云芯深红
        '    float nearSun = exp(-(1.0 - dn) * 4.5);',
        '    float fireAmt = clamp(uCloudSun * 1.35, 0.0, 1.0) * nearSun;',
        '    float fireDusk = clamp(uDusk * 1.7 + 0.30, 0.0, 1.0);',
        '    float fEdge = clamp(pow(1.0 - thick, 1.3) * 0.85 + pow(sd, 8.0) * 0.35, 0.0, 1.0);',
        '    vec3 fireCol = mix(vec3(0.72, 0.13, 0.03), vec3(1.0, 0.62, 0.24), fEdge);',
        '    cl = mix(cl, fireCol, clamp(fireAmt * fireDusk * (0.78 + 0.18 * fEdge), 0.0, 0.95));',
        // 日出/日落：低角度太阳把整片云自后向前染色（按当天色板轮换），保留明暗层次不抹平
        '    cl = mix(cl, uDuskCol * (0.60 + 0.45 * litF), uDusk * (0.30 + 0.38 * pow(sd, 1.5)));',
        '    cl *= mix(0.66, 1.0, clamp(uSunVis + 0.28, 0.0, 1.0));',
        // R90：夜云重做——月光勾亮的银蓝云（云顶受光泛银、云底沉深蓝、近月亮方向的云缘最亮），不再是几乎全黑的一团
        '    float mdot = max(dot(dir, normalize(uMoonDir)), 0.0);',
        '    vec3 ncl = mix(vec3(0.085, 0.105, 0.165), vec3(0.21, 0.25, 0.35), litF);',
        '    ncl += vec3(0.15, 0.18, 0.26) * rim * 1.5;',
        '    ncl += vec3(0.58, 0.66, 0.90) * pow(mdot, 14.0) * (0.22 + 0.46 * (1.0 - thick));',
        '    ncl += vec3(0.30, 0.35, 0.48) * pow(mdot, 3.0) * 0.09;',
        '    ncl = mix(ncl, mix(vec3(0.060, 0.074, 0.115), vec3(0.15, 0.18, 0.25), litF), uOvercast * 0.55);',
        '    cl = mix(cl, ncl, uNight);',
        '    cloudA = clamp(alpha * (0.86 + 0.14 * uOvercast), 0.0, 1.0);',
        '    col = mix(col, cl, cloudA);',
        // 高层卷云改成低对比薄纱，和积云层连续过渡，不再是一条条贴上去的白带
        '    if (yy > 0.03 && uLite < 0.5) {',
        '      vec2 pc = mat2(0.82, -0.57, 0.57, 0.82) * (p1 * 0.72) + vec2(uTime * 0.0021, 0.0);',
        '      float ci = smoothstep(0.42, 0.88, fbm2(pc * 1.35 + vec2(0.0, pc.x * 0.22)));',
        '      vec3 ciCol = mix(vec3(1.0, 0.995, 0.98), uSunColor, 0.25 * uSunVis) * mix(0.55, 1.0, clamp(uSunVis + 0.28, 0.0, 1.0));',
        '      ciCol = mix(ciCol, vec3(0.34, 0.40, 0.54), uNight);',
        '      col = mix(col, ciCol, ci * 0.075 * smoothstep(0.03, 0.30, yy) * (1.0 - uOvercast * 0.3) * (1.0 - alpha * 0.7));',
        '    }',
        '  }',
        // R70：雨后彩虹——以反日点为中心的 42° 主虹（内紫→外红）+ 51° 副虹（外紫→内红，更淡），由 uRainbow 控制淡入淡出
        '  if (uRainbow > 0.004) {',
        '    float ad = dot(dir, -su);',
        '    float rang = acos(clamp(ad, -1.0, 1.0));',
        '    float hfade = smoothstep(0.012, 0.15, yy);',
        '    float d1 = (rang - 0.733) / 0.036;',
        '    float b1 = exp(-d1 * d1 * 1.9);',
        '    float p1 = clamp(d1 * 0.62 + 0.5, 0.0, 1.0);',
        '    vec3 rb1 = rbhue(mix(0.78, 0.0, p1));',
        '    float d2 = (rang - 0.890) / 0.042;',
        '    float b2 = exp(-d2 * d2 * 1.9) * 0.32;',
        '    float p2 = clamp(d2 * 0.62 + 0.5, 0.0, 1.0);',
        '    vec3 rb2 = rbhue(mix(0.0, 0.78, p2));',
        '    float rbm = uRainbow * hfade * (0.62 + 0.38 * clamp(uSunVis, 0.0, 1.0));',
        // 直接加色在明亮天空上会被冲淡成粉白；用替换混合保住外红内紫的光谱饱和
        '    col = mix(col, rb1 * 0.92, clamp(b1 * rbm, 0.0, 1.0) * 0.80);',
        '    col = mix(col, rb2 * 0.92, clamp(b2 * rbm, 0.0, 1.0) * 0.66);',
        '  }',
        // R90：夜空重做——三层非网格随机星空（摆脱旧版规则点阵）+ 银河带（含暗尘带）+ 极光 + 满月（月海/月晕），云会遮星遮月
        '  if (dir.y > 0.004) {',
        '    float nightVis = clamp(uNight, 0.0, 1.0) * (1.0 - cloudA * 0.92) * smoothstep(0.0, 0.10, dir.y);',
        '    vec3 mn = normalize(uMoonDir);',
        '    float mdn = max(dot(dir, mn), 0.0);',
        '    if (nightVis > 0.001) {',
        '      float az = atan(dir.x, dir.z);',
        '      vec3 mwN = normalize(vec3(0.40, 0.36, 0.84));',
        '      float mwX = dot(dir, mwN);',
        '      float band = exp(-mwX * mwX * 22.0);',
        '      float mwn = fbm3(vec2(cos(az), sin(az)) * 3.2 + vec2(dir.y * 2.6, 4.0)) * (0.55 + 0.45 * fbm2(dir.xz * 9.0 + dir.y * 5.0));',
        '      float dust = smoothstep(0.46, 0.66, noise(vec2(cos(az), sin(az)) * 22.0 + vec2(dir.y * 26.0, 3.0)));',
        '      vec3 mwCol = mix(vec3(0.30, 0.37, 0.58), vec3(0.55, 0.50, 0.46), smoothstep(0.25, 0.85, mwn));',
        '      col += mwCol * band * (0.22 + 0.78 * smoothstep(0.28, 0.72, mwn)) * (1.0 - dust * 0.55) * nightVis * 0.62;',
        '      float sf1 = starField(dir, 118.0, 0.952, 0.115, 1.0, uTime, band);',
        '      float sf2 = starField(dir, 186.0, 0.986, 0.150, 2.0, uTime, band);',
        '      float sf3 = starField(dir, 82.0, 0.991, 0.120, 3.0, uTime, band);',
        '      vec3 sc1 = vec3(0.80, 0.87, 1.00);',
        '      vec3 sc2 = mix(vec3(0.84, 0.91, 1.00), vec3(1.00, 0.93, 0.80), fract(sf2 * 7.0));',
        '      vec3 sc3 = mix(vec3(0.86, 0.93, 1.00), vec3(1.00, 0.86, 0.66), fract(sf3 * 5.0));',
        '      col += (sc1 * sf1 * 0.85 + sc2 * sf2 * 1.25 + sc3 * sf3 * 2.3) * nightVis * (0.70 + band * 0.85);',
        // 极光：方岛/天空王国夜空彩带（绿→青→紫的竖直光幕，随流时摆动；阴雨/云厚自动压掉）
        '      if (uAurora > 0.004) {',
        '        float y = dir.y;',
        '        float t = uTime;',
        '        float wav = sin(az * 5.0 + t * 0.16) * 0.5 + sin(az * 11.0 - t * 0.10) * 0.25;',
        '        float cur1 = 0.5 + 0.5 * sin(az * 3.0 + wav * 1.8 + t * 0.20);',
        '        float cur2 = 0.5 + 0.5 * sin(az * 2.0 - wav * 1.2 + 1.6 + t * 0.13);',
        '        float rays = 0.5 + 0.5 * sin(az * 37.0 + wav * 4.0 + sin(az * 15.0 + t * 0.21) * 1.8);',
        '        rays = (0.42 + 0.58 * rays * rays) * (0.76 + 0.24 * sin(az * 79.0 - t * 0.37));',
        '        float vf1 = smoothstep(0.015, 0.15, y) * exp(-max(y - 0.15, 0.0) * 2.7);',
        '        float vf2 = smoothstep(0.08, 0.30, y) * exp(-max(y - 0.30, 0.0) * 1.9);',
        '        float a1 = pow(cur1, 2.6) * rays * vf1;',
        '        float a2 = pow(cur2, 2.8) * rays * vf2 * 0.42;',
        '        vec3 ac = mix(vec3(0.16, 1.00, 0.54), vec3(0.20, 0.88, 0.86), smoothstep(0.08, 0.30, y));',
        '        ac = mix(ac, vec3(0.46, 0.34, 0.96), smoothstep(0.30, 0.72, y) * 0.75);',
        '        float pulse = 0.80 + 0.20 * sin(t * 0.09 + 1.3);',
        '        col += ac * (a1 + a2) * uAurora * uNight * (1.0 - cloudA * 0.85) * pulse * 1.12;',
        '      }',
        '    }',
        // 月亮：圆盘 + 月海纹理 + 月晕（被云遮）
        '    if (uNight > 0.02) {',
        '      float moonVis = uNight * (1.0 - cloudA * 0.86);',
        '      if (moonVis > 0.001) {',
        '        vec3 mr = normalize(cross(mn, vec3(0.0, 1.0, 0.0)) + vec3(1e-4));',
        '        vec3 mu = cross(mr, mn);',
        '        vec2 mq = vec2(dot(dir, mr), dot(dir, mu)) / max(mdn, 0.02);',
        '        float mr2 = length(mq);',
        '        float disc = smoothstep(0.0330, 0.0294, mr2);',
        '        float mare = noise(mq * 120.0 + 3.0) * 0.62 + noise(mq * 260.0 + 7.0) * 0.38;',
        '        float mareSh = 0.68 + 0.32 * smoothstep(0.34, 0.74, mare);',
        '        float limb = 1.0 - smoothstep(0.012, 0.034, mr2) * 0.28;',
        '        col += vec3(0.94, 0.96, 1.00) * disc * mareSh * limb * 1.42 * moonVis;',
        '        col += vec3(0.72, 0.82, 1.00) * (pow(mdn, 1100.0) * 0.60 + pow(mdn, 70.0) * 0.24 + pow(mdn, 9.0) * 0.075) * moonVis;',
        '      }',
        '    }',
        '  }',
        '  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), 1.0);',
        '}'
      ].join('\n')
    });
    var dome = new THREE.Mesh(geo, mat);
    dome.frustumCulled = false;
    dome.renderOrder = 999;
    dome.name = 'skydome';
    scene.add(dome);
    S.dome = dome; S.domeMat = mat;

    // ---------- 光照 ----------
    var sun = new THREE.DirectionalLight(0xfff2d6, 1.15);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 420;
    sun.shadow.camera.left = -58; sun.shadow.camera.right = 58; sun.shadow.camera.top = 58; sun.shadow.camera.bottom = -58;
    sun.shadow.bias = -0.0016; sun.shadow.normalBias = 0.12;
    scene.add(sun); scene.add(sun.target);
    S.sun = sun;

    var moon = new THREE.DirectionalLight(0x8fa8ff, 0.0);
    scene.add(moon); scene.add(moon.target);
    S.moon = moon;

    var hemi = new THREE.HemisphereLight(0xcfe4ff, 0x4a5560, 0.42);
    scene.add(hemi);
    S.hemi = hemi;

    // R36 天空补光：反方向冷色弱方向光，让背光面不死黑（高/超高画质启用）
    var fill = new THREE.DirectionalLight(0xbcd8ff, 0.0);
    scene.add(fill); scene.add(fill.target);
    S.fill = fill;

    // R93[A] 地面反弹光（假 GI 第三点）：用「天顶黑 + 地面暖」的第二半球光提供纯漫射反弹，
    // 专照檐下 / 墙脚 / 人物暗面；相比再加一盏方向光省掉全场景逐片元 specular BRDF 开销。
    var bounce = new THREE.HemisphereLight(0x000000, 0xffdcb0, 0.0);
    scene.add(bounce);
    S.bounce = bounce;

    // 闪电用的瞬时方向光
    var fl = new THREE.DirectionalLight(0xd6e6ff, 0); fl.position.set(80, 300, -120); scene.add(fl); S.flashLight = fl;

    // ---------- 雨 ----------
    var N = 2200;
    var rg = new THREE.BufferGeometry();
    var arr = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) { arr[i * 3] = (Math.random() - 0.5) * 46; arr[i * 3 + 1] = Math.random() * 26; arr[i * 3 + 2] = (Math.random() - 0.5) * 46; }
    rg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    // R89：雨滴改为竖向细长雨丝贴图（旧版是圆点，看起来像飘雪/灰尘）
    var rcv = document.createElement('canvas'); rcv.width = 16; rcv.height = 64;
    var rcx = rcv.getContext('2d');
    var rgd = rcx.createLinearGradient(0, 0, 0, 64);
    rgd.addColorStop(0, 'rgba(255,255,255,0)'); rgd.addColorStop(0.25, 'rgba(255,255,255,0.85)'); rgd.addColorStop(0.8, 'rgba(255,255,255,0.55)'); rgd.addColorStop(1, 'rgba(255,255,255,0)');
    rcx.fillStyle = rgd; rcx.fillRect(6.5, 0, 3, 64);
    var rtex = new THREE.CanvasTexture(rcv); rtex.magFilter = THREE.LinearFilter; rtex.minFilter = THREE.LinearFilter;
    var rm = new THREE.PointsMaterial({ color: 0xcfe2f4, map: rtex, size: 0.52, transparent: true, opacity: 0.42, depthWrite: false, sizeAttenuation: true });
    var rain = new THREE.Points(rg, rm);
    rain.frustumCulled = false; rain.visible = false;
    scene.add(rain);
    S.rain = rain; S.rainPos = arr;

    // ---------- 云海（开场专用，悬在天空中转站所在高度）----------
    S.buildCloudSea(scene);
    S.buildCloudShadow(scene);
    S.buildMist(scene);
    S.applyQuality((XF.engine && XF.engine.quality) || 'high');
  };

  // R37：清晨贴地薄雾（体积感雾片环 + 晨间加厚海雾），只在清晨 5:00–9:30 且户外非天空城时出现；
  // 一圈朝向相机的柔和雾团围在玩家周围随风缓慢漂移、明灭，和丁达尔光柱一起做出清晨仙气。
  S.buildMist = function (scene) {
    try {
      var S2 = 128, cv = document.createElement('canvas'); cv.width = cv.height = S2;
      var c = cv.getContext('2d');
      var g = c.createRadialGradient(S2 / 2, S2 * 0.58, 4, S2 / 2, S2 * 0.58, S2 * 0.52);
      g.addColorStop(0, 'rgba(255,255,255,0.72)'); g.addColorStop(0.42, 'rgba(255,255,255,0.42)'); g.addColorStop(0.78, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, S2, S2);
      // 叠几团不规则云絮，避免完美圆
      var seed = 7719;
      function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
      for (var i = 0; i < 16; i++) {
        var rx = S2 * (0.18 + rnd() * 0.34), ry = rx * (0.45 + rnd() * 0.3), x = S2 * (0.2 + rnd() * 0.6), y = S2 * (0.42 + rnd() * 0.32);
        var gg = c.createRadialGradient(x, y, 1, x, y, rx);
        gg.addColorStop(0, 'rgba(255,255,255,0.16)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
        c.save(); c.translate(x, y); c.scale(1, ry / rx); c.translate(-x, -y); c.fillStyle = gg; c.beginPath(); c.arc(x, y, rx, 0, Math.PI * 2); c.fill(); c.restore();
      }
      var tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
      var geo = new THREE.PlaneGeometry(1, 1);
      var grp = new THREE.Group(); grp.name = 'morningMist'; grp.visible = false; scene.add(grp);
      var cards = [];
      for (var k = 0; k < 22; k++) {
        var near = k < 6;
        var w = near ? 18 + rnd() * 10 : 30 + rnd() * 26;
        var h = near ? 4.2 + rnd() * 2.4 : 8 + rnd() * 7;
        var ang = near ? rnd() * 6.283 : (k - 6) * (6.283 / 16) + (rnd() - 0.5) * 0.35;
        var dist = near ? 13 + rnd() * 10 : 30 + rnd() * 34;
        var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, color: 0xffffff });
        var m = new THREE.Mesh(geo, mat);
        m.scale.set(w, h, 1); m.renderOrder = 4;
        m.userData = { ox: Math.cos(ang) * dist, oz: Math.sin(ang) * dist, oy: (near ? 1.7 : 3.4) + rnd() * 2.6, ph: rnd() * 6.283, sp: 0.55 + rnd() * 0.9, wob: 2.5 + rnd() * 4, near: near };
        grp.add(m); cards.push(m);
      }
      S.mist = { group: grp, cards: cards };
    } catch (e) { S.mist = null; }
  };

  S.buildCloudSea = function (scene) {
    // R18：云海铺满整片天空王国脚下（原 7000×7000 只够盖住新城西边，往东 300m 就露边）
    var geo = new THREE.PlaneGeometry(14000, 14000, 110, 110);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uHor: { value: new THREE.Color(0xffd9b8) },
        uNight: { value: 0 }, uMoonDir: { value: new THREE.Vector3(0.3, 0.6, 0.2) }
      },
      transparent: false,
      vertexShader: [
        'uniform float uTime; varying vec3 vW;',
        'void main(){ vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  wp.y += sin(wp.x * 0.01 + uTime * 0.25) * 0.6 + sin(wp.z * 0.013 - uTime * 0.2) * 0.5;',
        '  vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime; uniform vec3 uHor; uniform float uNight; uniform vec3 uMoonDir; varying vec3 vW;',
        'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
        '  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }',
        'float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<3;i++){ s += a*noise(p); p = p*2.02 + vec2(1.7,9.2); a *= 0.5; } return s; }',
        'void main(){',
        '  vec2 p = vW.xz * 0.0042 + vec2(uTime * 0.006, uTime * 0.0035);',
        '  float f = fbm(p * 2.2);',
        '  float f2 = fbm(p * 5.5 + 3.0 + f * 1.4);',
        '  float d = f * 0.68 + f2 * 0.32;',
        '  float body = smoothstep(0.22, 0.72, d);',
        // 压平明暗反差：云海要像连成一片的雾层，而不是一颗颗白色鼓包
        '  vec3 deep = vec3(0.86, 0.90, 0.94);',
        '  vec3 topc = vec3(0.985, 0.985, 0.975);',
        '  vec3 colD = mix(deep, topc, smoothstep(0.24, 0.76, d));',
        '  colD = mix(colD, uHor, 0.55 * (1.0 - body));',
        '  float dist = length(cameraPosition - vW);',
        '  colD = mix(colD, uHor, smoothstep(900.0, 3200.0, dist));',
        // R90：夜里的云海——月光下的银蓝云原（云峰被月光勾亮、云谷沉深蓝、朝月亮方向的云面泛银光）
        '  vec3 nDeep = vec3(0.085, 0.105, 0.175);',
        '  vec3 nTop = vec3(0.46, 0.53, 0.68);',
        '  vec3 colN = mix(nDeep, nTop, smoothstep(0.24, 0.76, d));',
        '  colN += vec3(0.32, 0.38, 0.52) * smoothstep(0.58, 0.92, d) * 0.55;',
        '  vec3 vd = normalize(vW - cameraPosition);',
        '  float mg = pow(max(dot(vd, normalize(uMoonDir)), 0.0), 2.5);',
        '  colN += vec3(0.62, 0.70, 0.90) * mg * (0.30 + 0.25 * d);',
        '  colN = mix(colN, uHor, 0.40 * (1.0 - body));',
        '  colN = mix(colN, uHor, smoothstep(900.0, 3200.0, dist));',
        '  vec3 col = mix(colD, colN, uNight);',
        '  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), 1.0);',
        '}'
      ].join('\n')
    });
    var m = new THREE.Mesh(geo, mat);
    m.position.set(3000, 302, 3000);
    m.name = 'cloudsea';
    m.visible = false;
    scene.add(m);
    S.cloudSea = m; S.cloudSeaMat = mat;
  };

  // R36 积云地面投影：一张跟随玩家的 1800m 云影贴图（fbm 生成，带 XF.cache 持久缓存），
// 乘在地面上随风缓缓移动 → 云真的"照到地上"；高画质淡一点、超高画质更明显、低画质关闭。
  S.buildCloudShadow = function (scene) {
    try {
      var S2 = 512, cv = null;
      var KEY = 'sky_cloudshadow_v2';
      if (XF.cache && XF.cache.restore) cv = XF.cache.restore(KEY);
      if (!cv) {
        cv = document.createElement('canvas'); cv.width = cv.height = S2;
        var ctx = cv.getContext('2d'), img = ctx.createImageData(S2, S2), d = img.data, k = 0;
        function h2(x, y) { var n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
        function vn(x, y) {
          var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, ux = xf * xf * (3 - 2 * xf), uy = yf * yf * (3 - 2 * yf);
          var g = function (a, b) { a = ((a % 16) + 16) % 16; b = ((b % 16) + 16) % 16; return h2(a, b); };
          var a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), e = g(xi + 1, yi + 1);
          return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy;
        }
        function fb(x, y) { var s = 0, a = 0.55, f = 1; for (var i = 0; i < 4; i++) { s += a * vn(x * f, y * f); a *= 0.5; f *= 2.03; } return s; }
        for (var j = 0; j < S2; j++) {
          for (var i = 0; i < S2; i++) {
            // 环面采样保证四边无缝平铺
            var u = i / S2, v = j / S2;
            var n1 = fb((u * 4) % 4, (v * 4) % 4) * 0.72 + fb((u * 9 + 3) % 9, (v * 9 + 5) % 9) * 0.28;
            var inside = Math.min(1, Math.min(u, 1 - u, v, 1 - v) / 0.2); inside = inside * inside * (3 - 2 * inside);
            var a2 = Math.max(0, Math.min(1, (n1 - 0.50) * 2.1)) * inside * 0.62;
            d[k++] = 22; d[k++] = 30; d[k++] = 44; d[k++] = Math.round(a2 * 255);
          }
        }
        ctx.putImageData(img, 0, 0);
        if (XF.cache && XF.cache.put) { try { XF.cache.put(KEY, cv); } catch (eC) { } }
      }
      var tex = new THREE.CanvasTexture(cv);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1.0, 1.0);
      tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
      var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      var geo = new THREE.PlaneGeometry(1900, 1900, 1, 1);
      geo.rotateX(-Math.PI / 2);
      var m = new THREE.Mesh(geo, mat);
      m.name = 'cloudShadow'; m.renderOrder = 2; m.frustumCulled = false; m.visible = false;
      scene.add(m);
      S.cloudShadow = m; S.cloudShadowMat = mat; S.cloudShadowTex = tex;
    } catch (e) { S.cloudShadow = null; }
  };

  S.applyQuality = function (q) {
    if (!S.sun) return;
    var ultra = q === 'ultra';
    var E = XF.engine, pr = (E && E.profile) || {};
    var weak = !!(pr.software || pr.mobile || pr.weak);
    var sz = ultra ? (weak ? 1024 : 4096) : (q === 'high' ? (weak ? 1024 : 2048) : (q === 'medium' ? 1024 : 512));
    S.sun.shadow.mapSize.set(sz, sz);
    if (S.sun.shadow.map) { S.sun.shadow.map.dispose(); S.sun.shadow.map = null; }
    S.sun.castShadow = q !== 'low' && q !== 'potato' && !(pr.software || pr.mobile);
    // 写实光影包：超高阴影覆盖 ±88m（4096 贴图 → 约 4.3cm/纹素，人物脚下阴影清晰），高 ±74m；uDiff 作为云层/衍射质量档，uUltra=1 开第三层超厚积云
    var ext = ultra ? 88 : (q === 'high' ? 74 : 58);
    S._shadowExt = ext;
    var sc = S.sun.shadow.camera;
    if (sc) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix(); }
    // R93[B] 软阴影/接触感：收紧法线偏置消除「影子悬空」，按档加大 PCF 滤波半径柔化边缘
    S.sun.shadow.bias = ultra ? -0.0007 : (q === 'high' ? -0.0009 : -0.0014);
    S.sun.shadow.normalBias = ultra ? 0.075 : (q === 'high' ? 0.085 : 0.11);
    S.sun.shadow.radius = ultra ? 2.2 : (q === 'high' ? 1.7 : 1.2);
    // R93[A] 地面反弹光基准强度（update 里再乘昼夜/天气与写实增强档）
    S._bounceBase = ultra ? 0.30 : (q === 'high' ? 0.24 : (q === 'medium' ? 0.10 : 0));
    var u = S.domeMat && S.domeMat.uniforms;
    // 天空任何档位都保持清晰好看：低档也保留基础 fbm 云层与太阳光晕（uDiff 0.5），只有超厚第三层积云/云影/22°日晕按档位开关
    if (u && u.uDiff) u.uDiff.value = ultra ? 1.5 : (q === 'high' ? 1 : (q === 'medium' ? 0.75 : 0.5));
    if (u && u.uUltra) u.uUltra.value = ultra ? 1 : 0;
    // R43：纯 CPU / 手机 / 低画质 → 天空走轻量 shader（2 次噪声云 + 跳过日晕/卷云/星空），帧率优先但仍保留清晰蓝天白云
    if (u && u.uLite) u.uLite.value = (q === 'low' || q === 'potato' || pr.software || pr.mobile) ? 1 : 0;
    if (S.fill) { S.fill.intensity = ultra ? 0.30 : (q === 'high' ? 0.18 : 0); S._fillBase = S.fill.intensity; }
    // R98：云影调淡（用户：「海边老是有这一大块阴影，看着就很压抑」）——
    // 原 0.52/0.34 在大面积地面（尤其海边沙滩）压出一整块深灰影；改为 0.22/0.14 并加半径外衰减。
    S._shadowQ = ultra ? 0.22 : (q === 'high' ? 0.14 : 0); // 云影最大强度
    S._q = q; S._mistQ = ultra ? 1.0 : (q === 'high' ? 0.72 : (q === 'medium' ? 0.3 : 0));
  };

  var _v = new THREE.Vector3(), _t = new THREE.Color();
  S.update = function (dt, camera, playerPos, forceDay) {
    var c = XF.clock, st = S.state;
    // 太阳方向
    var t = ((c.minutes - 360) / 720) * Math.PI;
    var y = Math.sin(t), x = Math.cos(t);
    _v.set(x, y, 0.36 * Math.max(0.15, y) + 0.1).normalize();
    st.sunDir.copy(_v);
    var sunY = _v.y;
    var day = U.smooth((sunY + 0.06) / 0.30);
    // R89：黄金时刻窗口加宽到 |sunY|<0.46 且不再被 day^0.45 过早压扁（旧版 17:46 几乎看不出晚霞）
    var dusk = Math.max(0, 1 - Math.abs(sunY) / 0.46) * Math.pow(day, 0.32);
    var night = 1 - day;
    var overcast = U.clamp(c.cloud * 1.1, 0, 1);
    var storm = U.clamp(c.storm, 0, 1);

    // R69：四季白昼色板 + 日出/晚霞双色板 + 每日随机（日期为种子：同一天稳定、换天不同）
    var morning = c.minutes < 720;
    var season = 'summer';
    try { season = c.season ? c.season() : 'summer'; } catch (eS) { }
    var dseed = (c.year || 2026) * 372 + (c.month || 1) * 31 + (c.day || 1);
    if (S._daySeed !== dseed) {
      S._daySeed = dseed;
      var dh1 = Math.sin(dseed * 12.9898) * 43758.5453; dh1 -= Math.floor(dh1);
      var dh2 = Math.sin(dseed * 78.233) * 12345.678; dh2 -= Math.floor(dh2);
      var dh3 = Math.sin(dseed * 39.346) * 54321.123; dh3 -= Math.floor(dh3);
      S._dayVar = {
        hue: dh1, cloudBias: dh2, warm: dh3,
        riseIdx: Math.floor(dh2 * 997) % RISE_PRESETS.length,
        setIdx: Math.floor(dh3 * 997) % SET_PRESETS.length
      };
    }
    var dv = S._dayVar;
    // 颜色：夜 → 昼（当季色板）→ 日出/晚霞
    C.top.copy(C.nightTop).lerp(C[season + 'Top'] || C.dayTop, day);
    C.mid.copy(C.nightMid).lerp(C[season + 'Mid'] || C.dayMid, day);
    C.hor.copy(C.nightHor).lerp(C[season + 'Hor'] || C.dayHor, day);
    C.sun.copy(C.nightSun).lerp(C.daySun, day);
    C.fog.copy(C.nightFog).lerp(C[season + 'Fog'] || C.dayFog, day);
    // 每日随机色偏（轻微，不破坏「透亮」）
    C.top.offsetHSL((dv.hue - 0.5) * 0.020, 0, 0);
    C.mid.offsetHSL((dv.hue - 0.5) * 0.015, 0, (dv.warm - 0.5) * 0.012);
    C.hor.r = Math.min(1, C.hor.r + (dv.warm - 0.5) * 0.035);
    // R89：晚霞权重用 smooth 提升到 ~0.93，天空/太阳/雾真正染成金橙（旧版只混 40%，看起来还是白天）
    var duskAmt = U.smooth(U.clamp(dusk * 1.5, 0, 1)) * (0.90 + (dv.warm - 0.5) * 0.10);
    // R70：按日期轮换的日出/日落色板（金橙 / 火烧云 / 紫霞 / 金粉 / 粉金 / 赤金 / 清冷…）
    if (morning) {
      var rp = RISE_PRESETS[dv.riseIdx % RISE_PRESETS.length];
      C.top.lerp(rp.top, duskAmt * 0.80); C.mid.lerp(rp.mid, duskAmt * 0.88); C.hor.lerp(rp.hor, duskAmt * 0.94);
      C.sun.lerp(rp.sun, duskAmt * 0.95); C.fog.lerp(rp.fog, duskAmt * 0.86); C.cloudDusk.copy(rp.cloud);
    } else {
      var sp = SET_PRESETS[dv.setIdx % SET_PRESETS.length];
      C.top.lerp(sp.top, duskAmt * 0.80); C.mid.lerp(sp.mid, duskAmt * 0.88); C.hor.lerp(sp.hor, duskAmt * 0.94);
      C.sun.lerp(sp.sun, duskAmt * 0.95); C.fog.lerp(sp.fog, duskAmt * 0.86); C.cloudDusk.copy(sp.cloud);
    }
    // 阴天/雨天
    var grey = U.clamp(overcast * 0.78 + c.rain * 0.25, 0, 0.92) * (0.25 + 0.75 * day);
    C.top.lerp(C.greyTop, grey * 0.85); C.mid.lerp(C.greyMid, grey * 0.85); C.hor.lerp(C.greyHor, grey * 0.85); C.fog.lerp(C.greyFog, grey * 0.85);
    C.top.lerp(C.stormTop, storm * 0.6); C.mid.lerp(C.stormMid, storm * 0.6); C.hor.lerp(C.stormHor, storm * 0.6); C.fog.lerp(C.stormFog, storm * 0.6);

    st.topColor.copy(C.top); st.midColor.copy(C.mid); st.horizonColor.copy(C.hor); st.sunColor.copy(C.sun); st.fogColor.copy(C.fog);
    st.day = day; st.night = night; st.dusk = dusk;
    // 镜头光斑 / 丁达尔可见度：白天 × 天气（阴云/雨/雾会压掉太阳） × 太阳高度
    st.sunVis = day * U.clamp(1 - overcast * 0.85 - c.rain * 0.55 - storm * 0.5 - c.fog * 0.35, 0, 1) * U.smooth((sunY + 0.035) / 0.13);

    // 雾 + 视距：近处只覆薄薄一层，超过「视距」设置后基本糊成天色，再远直接被相机远裁面剔除不渲染
    var vd = U.clamp((XF.engine && XF.engine.settings && XF.engine.settings.viewDist) || 720, 220, 2400);
    var fogD = 1.5 / vd + c.fog * 0.00075 + c.rain * 0.00028 + c.cloud * 0.00007 + night * 0.00012;
    // 清晨 5:00–9:30 薄雾加厚（雾片 + 雾密度），晨曦下呈现层层光雾
    var mornWin = U.smooth((c.minutes - 295) / 70) * (1 - U.smooth((c.minutes - 470) / 105));
    var mornAmt = mornWin * (0.55 + 0.45 * day) * (1 - overcast * 0.45);
    // 天空王国在云海之上，方岛那套海雾套过来会像蒙了一层白纱
    var P0 = XF.player;
    S.inSkyCity = !!(P0 && P0.x > 5000 && P0.y > 200);
    // R59：1–5 号附属岛同属城市近海，不该被海雾糊成白纱
    S.inSatIsles = !!(P0 && ((P0.x > 1500 && P0.x < 2900 && P0.z > -900 && P0.z < 1300 && P0.y < 200) || (P0.x > 2100 && P0.x < 5600 && P0.z > 700 && P0.z < 2450 && P0.y < 200)));
    if (S.inSkyCity) fogD *= 0.36;
    else if (S.inSatIsles) fogD *= 0.5;
    else fogD *= 1 + mornAmt * 0.26 * (S._mistQ || 0);
    st.fogDensity = fogD;
    if (!XF.engine.scene.fog) XF.engine.scene.fog = new THREE.FogExp2(C.fog.getHex(), fogD);
    var scFog = XF.engine.scene.fog;
    scFog.color.copy(C.fog); scFog.density = fogD;
    // R77：地平线层画到 hzFar（默认 3.2km），主相机 far 与穹顶半径必须同步放远：
    // 否则超过 vd+260 的主场景地标（方岛之眼真 3D 塔体）会被 far 面裁掉，或被穹顶盖住，
    // 远处只剩代理/看不见；同时共享深度时主相机与地平线相机 far 一致，不会深度冲突闪烁。
    var stSky = XF.engine.settings || {};
    var hzOn = stSky.horizon !== false;
    var hzFar = hzOn ? Math.max(1600, stSky.horizonDist || Math.min(4600, Math.max(2600, vd * 4.8))) : 0;
    var camFar = Math.max(vd + 260, hzFar + 140);
    var farKey = vd + '|' + camFar;
    if (S._vd !== farKey) {
      S._vd = farKey;
      // R72：far 余量从 +140 加宽到 +260、穹顶半径从 vd+90 提到 vd+160——
      // 旧参数余量只有 50m，传送/高速移动时穹顶滞后一帧就会被 far 面裁出
      // 一个圆形黑洞（远景天空正中一个纯黑圆盘，且随相机角度移动）
      if (camera) { camera.far = camFar; camera.updateProjectionMatrix(); }
      // R91：此前 scale 有 Math.min(1, ...) 上限 → 穹顶半径最大 4200。
      // 但开启地平线时 camFar = hzFar+140（超高/高画质 hzFar 可到 3200~4600 → camFar 3596~4740）> 4200，
      // 穹顶整片被远裁剪面切掉 → 远景天空正中又出现纯黑大圆盘（用户截图「大黑球」）。
      // 放开上限：让穹顶半径始终 ≥ camFar - 60（仍小于 camFar 不会被裁）。
      if (S.dome) S.dome.scale.setScalar(Math.max(0.5, (camFar - 60) / 4200));
    }

    // 天穹 uniforms
    var u = S.domeMat.uniforms;
    u.uTop.value.copy(C.top); u.uMid.value.copy(C.mid); u.uHor.value.copy(C.hor); u.uSunColor.value.copy(C.sun);
    u.uSunDir.value.copy(st.sunDir);
    // R90：月亮轨道压低到 30°~55°（旧版 22:30 月亮几乎顶在正上方，第一人称平视根本看不到），
    // 并偏东南 ~40°，与月光照明方向一致
    // R90b：月亮高度压到 ~22°（原 40° 太高，第一人称抬头上限只有 18°+半视场，实机很难看到月亮）
    u.uMoonDir.value.set(-st.sunDir.x * 0.9 + 0.25, Math.max(0.36, Math.abs(st.sunDir.y) * 0.42), -st.sunDir.z * 0.9 + 0.20).normalize();
    u.uTime.value += dt;
    var cloudAmt = U.clamp(c.cloud + c.rain * 0.3 + (dv.cloudBias - 0.5) * 0.16, 0, 1.2);
    u.uCloud.value = cloudAmt;
    u.uOvercast.value = U.clamp(overcast + storm * 0.4, 0, 1);
    var uNightV = night * (1 - U.clamp(dusk * 1.2, 0, 1));
    u.uNight.value = uNightV;
    // 夜里把云量收一点，给星空/极光让位（云仍可见、被月光勾边）
    u.uCloud.value = cloudAmt * (1 - 0.22 * uNightV);
    // R90：极光强度——晴夜全开、云厚/雨雪/雷暴自动压掉，进入深夜才亮起
    var aurBlock = U.clamp(overcast * 1.2 + (c.rain || 0) * 1.5 + storm * 1.2 + (c.snow || 0) * 0.6 + cloudAmt * 0.75, 0, 1);
    u.uAurora.value = U.clamp((uNightV - 0.35) / 0.45, 0, 1) * (1 - aurBlock);
    u.uDusk.value = dusk;
    u.uSunVis.value = U.clamp(0.25 + day * 0.95, 0, 1.2) * (1 - overcast * 0.55);
    // R70：天气云相（雨云/雷雨压暗、雪云发白）+ 当日晚霞云色
    u.uRain.value = U.clamp(c.rain || 0, 0, 1);
    u.uStorm.value = U.clamp(c.storm || 0, 0, 1);
    u.uSnow.value = U.clamp(c.snow || 0, 0, 1);
    u.uDuskCol.value.copy(C.cloudDusk).lerp(C.sun, 0.25);
    // ---- 实时「太阳方向云量」：用和天穹同一套 cloudVal 在 CPU 端算（每帧一次，开销可忽略） ----
    // 云飘过太阳 → 太阳本体/光晕/云隙光/镜头光斑/丁达尔光柱一起被遮住；云移开立刻恢复
    var cloudSun = 0;
    if (st.sunDir.y > -0.02) {
      var sy = Math.max(st.sunDir.y, 0) + 0.16;
      var sux = st.sunDir.x / sy * CLOUD_SCALE + u.uTime.value * 0.0042;
      var suy = st.sunDir.z / sy * CLOUD_SCALE + u.uTime.value * 0.0016;
      var covAmt = U.clamp(cloudAmt * 1.05 + 0.02, 0, 1);
      var thr = 0.66 - covAmt * 0.36 - (S._q === 'ultra' ? 0.02 : 0);
      var cs = (cloudVal(sux, suy) - 0.46) * 2.3 + 0.5;
      cloudSun = smoothstepF(thr - 0.012, thr + 0.075, cs) * smoothstepF(0, 0.06, st.sunDir.y + 0.02);
    }
    st.cloudSun = cloudSun;
    u.uCloudSun.value = cloudSun;
    // R73：太阳周围 16 方位云隙开度（相机 right/up 平面绕太阳一圈）——后处理丁达尔光柱按这个缝出束
    (function () {
      var C0 = U.clamp(cloudAmt * 1.05 + 0.02, 0, 1);
      var thrG = 0.66 - C0 * 0.36 - (S._q === 'ultra' ? 0.02 : 0);
      var sdv = st.sunDir, tw = u.uTime.value;
      var e = camera && camera.matrixWorld ? camera.matrixWorld.elements : null;
      var rX = e ? e[0] : 1, rY = e ? e[1] : 0, rZ = e ? e[2] : 0;
      var uX = e ? e[4] : 0, uY = e ? e[5] : 1, uZ = e ? e[6] : 0;
      var cR = Math.cos(0.075), sR = Math.sin(0.075);
      for (var k = 0; k < 16; k++) {
        var th = k / 16 * Math.PI * 2, ct = Math.cos(th), stn = Math.sin(th);
        var ox = rX * ct + uX * stn, oy = rY * ct + uY * stn, oz = rZ * ct + uZ * stn;
        var dx = sdv.x * cR + ox * sR, dy = sdv.y * cR + oy * sR, dz = sdv.z * cR + oz * sR;
        var sy2 = Math.max(dy, 0.02) + 0.16;
        var gv = (cloudVal(dx / sy2 * CLOUD_SCALE + tw * 0.0042, dz / sy2 * CLOUD_SCALE + tw * 0.0016) - 0.46) * 2.3 + 0.5;
        var gdens = smoothstepF(thrG - 0.012, thrG + 0.075, gv);
        S.gapMask[k] = (1 - gdens) * smoothstepF(-0.04, 0.04, dy);
      }
    })();
    // R70：雨后彩虹——雨停后地面还湿着（c.wet 缓慢回落）、太阳露头且不太高时，天穹出现 42° 主虹 + 51° 副虹
    var wet = U.clamp(c.wet || 0, 0, 1);
    var rbAmt = U.smooth((wet - 0.10) / 0.5) * U.clamp(1 - (c.rain || 0) * 1.3, 0, 1) * U.clamp(1 - storm * 0.8, 0, 1)
      * U.clamp(day * 1.2, 0, 1) * (1 - U.smooth((sunY - 0.48) / 0.24));
    st.rainbow = rbAmt;
    u.uRainbow.value = rbAmt;
    S.dome.position.copy(camera.position);
    // 云海跟着相机水平走（无近景参照物，观感不变），避免视距裁剪把它剔掉
    if (S.cloudSea && S.cloudSea.visible) { S.cloudSea.position.x = camera.position.x; S.cloudSea.position.z = camera.position.z; }
    if (S.cloudSeaMat) {
      var csu = S.cloudSeaMat.uniforms;
      csu.uTime.value += dt; csu.uHor.value.copy(C.hor);
      csu.uNight.value = u.uNight.value; csu.uMoonDir.value.copy(u.uMoonDir.value);
    }

    // 光照（太阳被云遮住时直射光同步减弱，云移开恢复）
    // R89：黄昏保留一档暖直射光（低角度金色长影），不再随 day 一起掉光
    var sunI = (0.05 + 1.21 * day + dusk * 0.22) * (1 - overcast * 0.52 - storm * 0.25 - cloudSun * 0.40) * (1 - c.fog * 0.35);
    st.sunIntensity = Math.max(0.05, sunI);
    var px = playerPos ? playerPos.x : 0, pz = playerPos ? playerPos.z : 0, py = playerPos ? playerPos.y : 0;
    // 阴影相机跟随玩家高度（云上中转站在 y≈320，固定在 y=0 会导致高处完全没有阴影）
    // R42：光锥锚点按阴影贴图纹素大小对齐（约 0.2m 一格），玩家走动时阴影不抖、不漂移；
    // 同时每次更新都在同一个对齐点重投影，避免"阴影跟不上人"的脱节感。
    var _ext = S._shadowExt || 96;
    var _smap = S.sun.shadow.mapSize.x || 4096;
    var _snap = Math.max(0.125, (2 * _ext / _smap) * 4);
    var _tx = Math.round(px / _snap) * _snap, _tz = Math.round(pz / _snap) * _snap, _ty = Math.round(py / _snap) * _snap;
    S.sun.position.set(_tx + st.sunDir.x * 150, _ty + Math.max(28, st.sunDir.y * 150 + 12), _tz + st.sunDir.z * 150);
    S.sun.target.position.set(_tx, _ty, _tz);
    S.sun.target.updateMatrixWorld();
    S.sun.color.copy(C.sun);
    S.sun.intensity = st.sunIntensity;
    S.sun.visible = st.sunIntensity > 0.05;
    var mo = u.uMoonDir.value;
    S.moon.position.set(px + mo.x * 150, py + Math.max(34, mo.y * 150), pz + mo.z * 150);
    S.moon.target.position.set(px, py, pz);
    S.moon.target.updateMatrixWorld();
    // R89：夜间环境光压暗（月光偏冷蓝、半球光夜里只留很低的底光，建筑/路面沉入夜色，窗灯与路灯才跳出来）
    S.moon.intensity = night * 0.30 * (1 - overcast * 0.5);
    // 黄昏半球光偏暖（朝晚霞色偏 0.74），阴面不再是冷蓝灰
    S.hemi.color.copy(C.top).lerp(C.hor, 0.5 + dusk * 0.24);
    S.hemi.groundColor.copy(C.ground).lerp(C.fog, 0.35 * night + 0.42 * dusk);
    S.hemi.intensity = 0.16 + day * 0.455 + overcast * 0.11 + dusk * 0.05;
    S.hemi.color.r += night * 0.05; S.hemi.color.g += night * 0.06; S.hemi.color.b += night * 0.10;
    // R93[A] 写实光照：拉开「冷天顶 / 暖地面」色温对比，让暗面有温度而不发灰
    var _rk = (XF.engine && XF.engine.settings && XF.engine.settings.realism) || 0;
    var _rkf = (_rk >= 2 ? 1.0 : (_rk === 1 ? 0.62 : 0)) * (XF.engine && XF.engine.settings && XF.engine.settings.realismLight === false ? 0 : 1);
    if (_rkf > 0) {
      S.hemi.color.lerp(C.top, 0.24 * _rkf);
      _t.setHex(0x8d795e).lerp(C.ground, night * 0.82);
      S.hemi.groundColor.lerp(_t, 0.46 * _rkf);
      S.hemi.intensity *= (1 + 0.07 * _rkf);
    }
    // R36 天空补光（反方向冷光，只在高/超高画质有强度）
    if (S.fill) {
      S.fill.position.set(px - st.sunDir.x * 120, py + Math.max(35, 90), pz - st.sunDir.z * 120);
      S.fill.target.position.set(px, py, pz); S.fill.target.updateMatrixWorld();
      // R88：夜间补光压暗（原来夜里仍按白天强度补冷光，夜景发白像白天）
      S.fill.color.copy(C.top).lerp(C.hor, 0.35);
      S.fill.intensity = (S._fillBase === undefined ? (S.fill.intensity || 0) : S._fillBase) * (1 - night * 0.84);
    }
    // R93[A] 地面反弹光：纯漫射暖地面半球光，照亮檐下、阳台底、墙脚与人物暗面（假 GI）
    if (S.bounce) {
      S.bounce.color.setRGB(0, 0, 0);
      S.bounce.groundColor.copy(C.hor).lerp(_t.setHex(0xffd9ad), 0.55 + dusk * 0.28);
      S.bounce.groundColor.lerp(_t.setHex(0x62779b), night * 0.85);
      S.bounce.intensity = (S._bounceBase || 0) * _rkf * (0.42 * day + 0.56 * dusk + 0.18 * overcast) * (1 - night * 0.88);
      S.bounce.visible = S.bounce.intensity > 0.004;
    }
    // R36 积云地面投影：贴地大平面随玩家移动、随风漂移，云多/白天时最明显
    if (S.cloudShadow) {
      var cs2 = S.cloudShadow, smear = (S._shadowQ || 0) * U.clamp(0.35 + c.cloud * 0.9 + c.rain * 0.25, 0, 1) * day * (1 - overcast * 0.25);
      cs2.visible = smear > 0.015 && !S.inSkyCity;
      if (cs2.visible) {
        cs2.position.set(camera.position.x + st.sunDir.x * 90, camera.position.y - 1.46, camera.position.z + st.sunDir.z * 90);
        // R98：离相机越远越淡——云影边缘在远处不再压死在沙滩/海面上（原来整片 1900m 均匀压暗）
        var camD = Math.hypot(cs2.position.x - camera.position.x, cs2.position.z - camera.position.z);
        var edgeFade = U.clamp(1 - camD / 520, 0, 1);
        S.cloudShadowMat.opacity = smear * (0.35 + 0.65 * edgeFade);
        if (S.cloudShadowTex) { S.cloudShadowTex.offset.x += dt * 0.0042 * (c.wind || 0.5); S.cloudShadowTex.offset.y += dt * 0.0016; }
      }
    }
    // R37 清晨薄雾雾片：围玩家一圈的柔和雾团，随风缓慢漂移明灭 + 朝阳染色
    if (S.mist) {
      var mq = S._mistQ || 0;
      var mst = mornAmt * mq * (1 - c.rain * 0.5) * (1 - storm * 0.4);
      var showM = mst > 0.015 && !S.inSkyCity && py < 120 && camera.position.y < 160;
      S.mist.group.visible = showM;
      if (showM) {
        var cg = S.mist, tm = u.uTime.value;
        for (var mi = 0; mi < cg.cards.length; mi++) {
          var card = cg.cards[mi], md = card.userData;
          var dx = md.ox + Math.sin(tm * 0.045 * md.sp + md.ph) * md.wob;
          var dz = md.oz + Math.cos(tm * 0.037 * md.sp + md.ph * 1.3) * md.wob * 0.8;
          card.position.set(px + dx, py + md.oy + Math.sin(tm * 0.2 + md.ph) * 0.35, pz + dz);
          card.rotation.y = Math.atan2(camera.position.x - card.position.x, camera.position.z - card.position.z);
          var fade = 0.55 + 0.45 * Math.sin(tm * 0.16 * md.sp + md.ph * 1.7);
          card.material.opacity = mst * (md.near ? 0.12 : 0.165) * fade;
          card.material.color.copy(C.fog).lerp(C.sun, 0.22 + dusk * 0.12);
        }
      }
    }
    // R42：曝光与后处理共用（engine 合成 shader 读取它走完整 ACES）；全 ACES 比旧 25% 混合压暗一档，基础曝光提到 1.0
    // R88：夜间曝光不再反超白天（旧版 +0.14 让 21 点比 10 点还亮）→ 夜里压到 ~0.68，窗灯/路灯才出得来
    // R89：白天曝光略收（白色广场不再过曝死白）、黄昏略抬保留暖光、夜间压到 ~0.65、雨天略压
    XF.engine.renderer.toneMappingExposure = (S.inSkyCity ? 0.77 : 0.79) + dusk * 0.08 - night * 0.085 - (c.rain || 0) * 0.06;

    // 雨
    var rainOn = c.rain > 0.06;
    if (S.rain) {
      S.rain.visible = rainOn;
      if (rainOn) {
        var arr = S.rainPos, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
        var speed = 30 + c.storm * 9;
        S.rain.material.opacity = 0.30 + c.rain * 0.34;
        for (var i = 0; i < arr.length; i += 3) {
          arr[i + 1] -= speed * dt;
          arr[i] -= 2.6 * dt * c.wind;
          if (arr[i + 1] < -3) {
            arr[i] = cx + (Math.random() - 0.5) * 46; arr[i + 1] = cy + 12 + Math.random() * 14; arr[i + 2] = cz + (Math.random() - 0.5) * 46;
          }
        }
        S.rain.geometry.attributes.position.needsUpdate = true;
      }
    }
    // 雷雨闪电
    if (c.storm > 0.4) {
      S.flashTimer -= dt;
      if (S.flashTimer <= 0) {
        S.flashTimer = 5 + Math.random() * 10;
        S.flash = 1;
        if (XF.audio && XF.audio.ready) XF.audio.sfx('thunder');
      }
    }
    if (S.flash > 0) { S.flash = Math.max(0, S.flash - dt * 2.8); }
    S.flashLight.intensity = S.flash * S.flash * 4.5;
  };
})();