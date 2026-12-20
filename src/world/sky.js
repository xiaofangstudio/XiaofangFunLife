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
    dayTop: new THREE.Color(0xa8d7f8), dayMid: new THREE.Color(0xd2ecfd), dayHor: new THREE.Color(0xf5fbff), daySun: new THREE.Color(0xfff6e2), dayFog: new THREE.Color(0xebf6fd),
    duskTop: new THREE.Color(0x8f98d2), duskMid: new THREE.Color(0xc79fd4), duskHor: new THREE.Color(0xffd4ac), duskSun: new THREE.Color(0xffd0a2), duskFog: new THREE.Color(0xffc7a6),
    nightTop: new THREE.Color(0x0a1122), nightMid: new THREE.Color(0x122036), nightHor: new THREE.Color(0x1d3048), nightSun: new THREE.Color(0xa9bce4), nightFog: new THREE.Color(0x101c2c),
    greyTop: new THREE.Color(0xb4c0c9), greyMid: new THREE.Color(0xccd5db), greyHor: new THREE.Color(0xe6ebef), greyFog: new THREE.Color(0xe2e9ee),
    stormTop: new THREE.Color(0x8791a0), stormMid: new THREE.Color(0xa2abb6), stormHor: new THREE.Color(0xbfc7cf), stormFog: new THREE.Color(0xb9c2ca),
    top: new THREE.Color(), mid: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), fog: new THREE.Color(),
    ground: new THREE.Color(0x5b6168)
  };
  var CLOUD_SCALE = 1.35;  // 云层投影倍率（JS 与 GLSL 必须一致）；调小 = 云团更大更连贯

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
    // 与 GLSL cloudBase 同式：单倍频域扭曲 + 3 层 fBm（和 GPU 端保持同一套开销档）
    var wx = vnoise(x * 0.55, y * 0.55) - 0.5;
    var wy = vnoise(x * 0.55 + 7.1, y * 0.55 + 3.3) - 0.5;
    var qx = x + wx * 0.75, qy = y + wy * 0.75;
    var f = fbm3(qx * 1.1, qy * 1.1);
    var d = fbm2(qx * 3.4 + 5.0, qy * 3.4 + 2.0);
    var b = fbm2(qx * 0.31 + 5.0, qy * 0.31 + 9.0);
    return f * 0.78 + d * 0.22 + (b - 0.5) * 0.16;
  }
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
        uSunVis: { value: 1 }, uDiff: { value: 1 }, uCloudSun: { value: 0 }
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; }',
      fragmentShader: [
        'uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uSunColor; uniform vec3 uSunDir; uniform vec3 uMoonDir;',
        'uniform float uTime; uniform float uCloud; uniform float uOvercast; uniform float uNight; uniform float uDusk; uniform float uSunVis; uniform float uDiff; uniform float uCloudSun;',
        'varying vec3 vDir;',
        // sin-free hash（与 sky.js 里 CPU 端 hash2 完全同式，用于实时算「太阳方向云量」）
        'float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
        'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
        '  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y); }',
        'float fbm4(vec2 p){ float s = 0.0, a = 0.52; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + vec2(3.1,1.7); a *= 0.5; } return s; }',
        'float fbm3(vec2 p){ float s = 0.0, a = 0.52; for(int i=0;i<3;i++){ s += a*noise(p); p = p*2.03 + vec2(3.1,1.7); a *= 0.5; } return s; }',
        'float fbm2(vec2 p){ float s = 0.0, a = 0.6; for(int i=0;i<2;i++){ s += a*noise(p); p = p*2.11 + vec2(1.3,7.7); a *= 0.5; } return s; }',
        // 域扭曲后的云密度场：R29 性能档——单倍频扭曲 + fbm3 上限，每像素噪声采样次数砍半以上
        'float cloudBase(vec2 p){',
        '  vec2 w = vec2(noise(p * 0.55), noise(p * 0.55 + vec2(7.1, 3.3))) - 0.5;',
        '  vec2 q = p + w * 0.75;',
        '  float f = (uDiff > 0.25) ? fbm3(q * 1.1) : fbm2(q * 1.1);',
        '  float d = (uDiff > 0.25) ? fbm2(q * 3.4 + vec2(5.0, 2.0)) : 0.5;',
        '  float b = fbm2(q * 0.31 + vec2(5.0, 9.0));',
        '  return f * 0.78 + d * 0.22 + (b - 0.5) * 0.16;',
        '}',
        'float hexSDF(vec2 p, float s){ p = abs(p); return max(dot(p, vec2(0.8660254, 0.5)), p.y) - s; }',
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
        '  if (dn > 0.42) {',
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
        '  if (hf > 0.002) {',
        '    vec2 wind = vec2(uTime * 0.0042, uTime * 0.0016);',
        // 两层不同高度的云用不同投影倍率，产生真实视差，不再是贴在天穹上的单层平面
        '    vec2 p1 = dir.xz / (yy + 0.16) * 1.35 + wind;',
        '    vec2 p2 = dir.xz / (yy + 0.34) * 0.86 + wind * 0.6 + vec2(4.3, -2.7);',
        '    float v1 = cloudBase(p1);',
        '    float v2 = fbm2(p2 * 1.05);',
        '    float covAmt = clamp(uCloud * 1.08 + 0.04, 0.0, 1.0);',
        '    float thr = 0.70 - covAmt * 0.44;',
        // 宽过渡取代旧 0.13 的窄阈值，消掉剪纸一样的硬边
        '    float m1 = smoothstep(thr - 0.12, thr + 0.22, v1);',
        '    float m2 = smoothstep(thr + 0.02, thr + 0.26, v2) * 0.42;',
        '    float cm = clamp(m1 * 0.84 + m2 * 0.42, 0.0, 1.0) * hf;',
        // 朝太阳方向采一次廉价密度近似做自阴影：厚云背光面灰蓝、受光边缘发亮（不再整份 cloudBase，省 10 次/像素）
        '    float shade = 0.72;',
        '    if (uDiff > 0.75) {',
        '      float vs = fbm2((p1 + su.xz * 0.42) * 1.1) * 1.05;',
        '      shade = clamp(0.62 + (v1 - vs) * 2.4, 0.18, 1.0);',
        '    }',
        '    float dens = clamp((v1 - thr) / max(0.12, 1.0 - thr), 0.0, 1.0);',
        '    vec3 cl = mix(vec3(0.52, 0.61, 0.74), vec3(1.0, 0.985, 0.955), shade * (0.62 + 0.38 * (1.0 - dens)));',
        '    cl = mix(cl, vec3(0.60, 0.66, 0.75), uOvercast * 0.55);',
        '    cl = mix(cl, uSunColor, 0.16 * sunCut);',
        '    float rim = (1.0 - smoothstep(thr + 0.02, thr + 0.22, v1)) * smoothstep(thr - 0.06, thr + 0.06, v1) * pow(sd, 4.0);',
        '    cl += uSunColor * rim * 0.65 * uSunVis * (1.0 - clamp(uCloudSun, 0.0, 1.0) * 0.5);',
        '    cl = mix(cl, vec3(1.0, 0.86, 0.74), uDusk * 0.42);',
        '    cl *= mix(0.42, 1.0, clamp(uSunVis + 0.28, 0.0, 1.0));',
        '    col = mix(col, cl, cm * (0.84 + 0.16 * uOvercast));',
        // 高层卷云改成低对比薄纱，和积云层连续过渡，不再是一条条贴上去的白带
        '    if (yy > 0.03) {',
        '      vec2 pc = mat2(0.82, -0.57, 0.57, 0.82) * (p1 * 0.72) + vec2(uTime * 0.0021, 0.0);',
        '      float ci = smoothstep(0.42, 0.88, fbm2(pc * 1.35 + vec2(0.0, pc.x * 0.22)));',
        '      vec3 ciCol = mix(vec3(1.0, 0.995, 0.98), uSunColor, 0.25 * uSunVis) * mix(0.55, 1.0, clamp(uSunVis + 0.28, 0.0, 1.0));',
        '      col = mix(col, ciCol, ci * 0.13 * smoothstep(0.03, 0.30, yy) * (1.0 - uOvercast * 0.3) * (1.0 - cm * 0.7));',
        '    }',
        '  }',
        // 星空
        '  if (uNight > 0.02 && dir.y > 0.0) {',
        '    vec3 q2 = dir * 190.0;',
        '    vec3 cell = floor(q2);',
        '    float rnd = hash(cell.xy + cell.z * 13.7);',
        '    if (rnd > 0.9945) {',
        '      float tw = 0.65 + 0.35 * sin(uTime * (1.5 + rnd * 4.0) + rnd * 40.0);',
        '      float star = smoothstep(0.55, 0.0, length(fract(q2) - 0.5));',
        '      col += vec3(0.85, 0.92, 1.0) * star * tw * uNight * smoothstep(0.0, 0.15, dir.y) * 1.5;',
        '    }',
        '  }',
        '  float md = max(dot(dir, normalize(uMoonDir)), 0.0);',
        '  col += vec3(0.82, 0.90, 1.0) * (smoothstep(0.9993, 0.99965, md) * 1.8 + pow(md, 160.0) * 0.22) * uNight;',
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

    // 闪电用的瞬时方向光
    var fl = new THREE.DirectionalLight(0xd6e6ff, 0); fl.position.set(80, 300, -120); scene.add(fl); S.flashLight = fl;

    // ---------- 雨 ----------
    var N = 2200;
    var rg = new THREE.BufferGeometry();
    var arr = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) { arr[i * 3] = (Math.random() - 0.5) * 46; arr[i * 3 + 1] = Math.random() * 26; arr[i * 3 + 2] = (Math.random() - 0.5) * 46; }
    rg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    var rm = new THREE.PointsMaterial({ color: 0xbcd8f0, size: 0.085, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true });
    var rain = new THREE.Points(rg, rm);
    rain.frustumCulled = false; rain.visible = false;
    scene.add(rain);
    S.rain = rain; S.rainPos = arr;

    // ---------- 云海（开场专用，悬在天空中转站所在高度）----------
    S.buildCloudSea(scene);
  };

  S.buildCloudSea = function (scene) {
    // R18：云海铺满整片天空王国脚下（原 7000×7000 只够盖住新城西边，往东 300m 就露边）
    var geo = new THREE.PlaneGeometry(14000, 14000, 110, 110);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uHor: { value: new THREE.Color(0xffd9b8) } },
      transparent: false,
      vertexShader: [
        'uniform float uTime; varying vec3 vW;',
        'void main(){ vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  wp.y += sin(wp.x * 0.01 + uTime * 0.25) * 0.6 + sin(wp.z * 0.013 - uTime * 0.2) * 0.5;',
        '  vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime; uniform vec3 uHor; varying vec3 vW;',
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
        '  vec3 col = mix(deep, topc, smoothstep(0.24, 0.76, d));',
        '  col = mix(col, uHor, 0.55 * (1.0 - body));',
        '  float dist = length(cameraPosition - vW);',
        '  col = mix(col, uHor, smoothstep(900.0, 3200.0, dist));',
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

  S.applyQuality = function (q) {
    if (!S.sun) return;
    var sz = q === 'high' ? 2048 : (q === 'medium' ? 1024 : 512);
    S.sun.shadow.mapSize.set(sz, sz);
    if (S.sun.shadow.map) { S.sun.shadow.map.dispose(); S.sun.shadow.map = null; }
    S.sun.castShadow = q !== 'low';
    // 写实光影包：高画质扩大阴影覆盖范围（±58m → ±74m）；uDiff 同时作为云层/衍射的质量档（high 1 / medium 0.5 / low 0）
    var ext = q === 'high' ? 74 : 58;
    var sc = S.sun.shadow.camera;
    if (sc) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix(); }
    if (S.domeMat && S.domeMat.uniforms && S.domeMat.uniforms.uDiff) S.domeMat.uniforms.uDiff.value = q === 'high' ? 1 : (q === 'medium' ? 0.5 : 0);
    if (S.domeMat && S.domeMat.uniforms && S.domeMat.uniforms.uDiff && q === 'low') S.domeMat.uniforms.uDiff.value = 0;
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
    var dusk = Math.max(0, 1 - Math.abs(sunY) / 0.34) * Math.pow(day, 0.45);
    var night = 1 - day;
    var overcast = U.clamp(c.cloud * 1.1, 0, 1);
    var storm = U.clamp(c.storm, 0, 1);

    // 颜色：夜 → 昼 → 黄昏
    C.top.copy(C.nightTop).lerp(C.dayTop, day);
    C.mid.copy(C.nightMid).lerp(C.dayMid, day);
    C.hor.copy(C.nightHor).lerp(C.dayHor, day);
    C.sun.copy(C.nightSun).lerp(C.daySun, day);
    C.fog.copy(C.nightFog).lerp(C.dayFog, day);
    C.top.lerp(C.duskTop, dusk * 0.8); C.mid.lerp(C.duskMid, dusk * 0.8); C.hor.lerp(C.duskHor, dusk * 0.85); C.sun.lerp(C.duskSun, dusk * 0.85); C.fog.lerp(C.duskFog, dusk * 0.7);
    // 阴天/雨天
    var grey = U.clamp(overcast * 0.78 + c.rain * 0.25, 0, 0.92) * (0.25 + 0.75 * day);
    C.top.lerp(C.greyTop, grey * 0.85); C.mid.lerp(C.greyMid, grey * 0.85); C.hor.lerp(C.greyHor, grey * 0.85); C.fog.lerp(C.greyFog, grey * 0.85);
    C.top.lerp(C.stormTop, storm * 0.6); C.mid.lerp(C.stormMid, storm * 0.6); C.hor.lerp(C.stormHor, storm * 0.6); C.fog.lerp(C.stormFog, storm * 0.6);

    st.topColor.copy(C.top); st.midColor.copy(C.mid); st.horizonColor.copy(C.hor); st.sunColor.copy(C.sun); st.fogColor.copy(C.fog);
    st.day = day; st.night = night; st.dusk = dusk;
    // 镜头光斑 / 丁达尔可见度：白天 × 天气（阴云/雨/雾会压掉太阳） × 太阳高度
    st.sunVis = day * U.clamp(1 - overcast * 0.85 - c.rain * 0.55 - storm * 0.5 - c.fog * 0.35, 0, 1) * U.smooth((sunY - 0.015) / 0.09);

    // 雾 + 视距：近处只覆薄薄一层，超过「视距」设置后基本糊成天色，再远直接被相机远裁面剔除不渲染
    var vd = U.clamp((XF.engine && XF.engine.settings && XF.engine.settings.viewDist) || 720, 220, 1600);
    var fogD = 1.5 / vd + c.fog * 0.00075 + c.rain * 0.00028 + c.cloud * 0.00007 + night * 0.00012;
    // 天空王国在云海之上，方岛那套海雾套过来会像蒙了一层白纱
    var P0 = XF.player;
    S.inSkyCity = !!(P0 && P0.x > 5000 && P0.y > 200);
    if (S.inSkyCity) fogD *= 0.42;
    st.fogDensity = fogD;
    if (!XF.engine.scene.fog) XF.engine.scene.fog = new THREE.FogExp2(C.fog.getHex(), fogD);
    var scFog = XF.engine.scene.fog;
    scFog.color.copy(C.fog); scFog.density = fogD;
    if (S._vd !== vd) {
      S._vd = vd;
      if (camera) { camera.far = vd + 140; camera.updateProjectionMatrix(); }
      if (S.dome) S.dome.scale.setScalar(Math.min(1, (vd + 90) / 4200));
    }

    // 天穹 uniforms
    var u = S.domeMat.uniforms;
    u.uTop.value.copy(C.top); u.uMid.value.copy(C.mid); u.uHor.value.copy(C.hor); u.uSunColor.value.copy(C.sun);
    u.uSunDir.value.copy(st.sunDir);
    u.uMoonDir.value.set(-st.sunDir.x * 0.6, Math.abs(st.sunDir.y) * 0.8 + 0.15, -st.sunDir.z * 0.6).normalize();
    u.uTime.value += dt;
    var cloudAmt = U.clamp(c.cloud + c.rain * 0.3, 0, 1.2);
    u.uCloud.value = cloudAmt;
    u.uOvercast.value = U.clamp(overcast + storm * 0.4, 0, 1);
    u.uNight.value = night * (1 - U.clamp(dusk * 1.2, 0, 1));
    u.uDusk.value = dusk;
    u.uSunVis.value = U.clamp(0.25 + day * 0.95, 0, 1.2) * (1 - overcast * 0.55);
    // ---- 实时「太阳方向云量」：用和天穹同一套 cloudVal 在 CPU 端算（每帧一次，开销可忽略） ----
    // 云飘过太阳 → 太阳本体/光晕/云隙光/镜头光斑/丁达尔光柱一起被遮住；云移开立刻恢复
    var cloudSun = 0;
    if (st.sunDir.y > -0.02) {
      var sy = Math.max(st.sunDir.y, 0) + 0.16;
      var sux = st.sunDir.x / sy * CLOUD_SCALE + u.uTime.value * 0.0042;
      var suy = st.sunDir.z / sy * CLOUD_SCALE + u.uTime.value * 0.0016;
      var covAmt = U.clamp(cloudAmt * 1.08 + 0.04, 0, 1);
      var thr = 0.70 - covAmt * 0.44;
      cloudSun = smoothstepF(thr, thr + 0.22, cloudVal(sux, suy)) * smoothstepF(0, 0.06, st.sunDir.y + 0.02);
    }
    st.cloudSun = cloudSun;
    u.uCloudSun.value = cloudSun;
    S.dome.position.copy(camera.position);
    // 云海跟着相机水平走（无近景参照物，观感不变），避免视距裁剪把它剔掉
    if (S.cloudSea && S.cloudSea.visible) { S.cloudSea.position.x = camera.position.x; S.cloudSea.position.z = camera.position.z; }
    if (S.cloudSeaMat) { S.cloudSeaMat.uniforms.uTime.value += dt; S.cloudSeaMat.uniforms.uHor.value.copy(C.hor); }

    // 光照（太阳被云遮住时直射光同步减弱，云移开恢复）
    var sunI = (0.12 + 1.04 * day) * (1 - overcast * 0.55 - storm * 0.25 - cloudSun * 0.42) * (1 - c.fog * 0.35);
    st.sunIntensity = Math.max(0.08, sunI);
    var px = playerPos ? playerPos.x : 0, pz = playerPos ? playerPos.z : 0, py = playerPos ? playerPos.y : 0;
    // 阴影相机跟随玩家高度（云上中转站在 y≈320，固定在 y=0 会导致高处完全没有阴影）
    S.sun.position.set(px + st.sunDir.x * 150, py + Math.max(28, st.sunDir.y * 150 + 12), pz + st.sunDir.z * 150);
    S.sun.target.position.set(px, py, pz);
    S.sun.target.updateMatrixWorld();
    S.sun.color.copy(C.sun);
    S.sun.intensity = st.sunIntensity;
    S.sun.visible = st.sunIntensity > 0.05;
    S.moon.position.set(px - st.sunDir.x * 150, py + Math.abs(st.sunDir.y) * 160 + 60, pz - st.sunDir.z * 120);
    S.moon.target.position.set(px, py, pz);
    S.moon.target.updateMatrixWorld();
    S.moon.intensity = night * 0.36 * (1 - overcast * 0.5);
    S.hemi.color.copy(C.top).lerp(C.hor, 0.5);
    S.hemi.groundColor.copy(C.ground).lerp(C.fog, 0.35 * night);
    S.hemi.intensity = 0.22 + day * 0.36 + overcast * 0.12 + dusk * 0.05 + night * 0.10 * (1 - overcast * 0.4);
    S.hemi.color.r += night * 0.05; S.hemi.color.g += night * 0.06; S.hemi.color.b += night * 0.10;
    XF.engine.renderer.toneMappingExposure = (S.inSkyCity ? 0.76 : 0.88) + dusk * 0.06 + night * 0.05;

    // 雨
    var rainOn = c.rain > 0.06;
    if (S.rain) {
      S.rain.visible = rainOn;
      if (rainOn) {
        var arr = S.rainPos, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
        var speed = 24 + c.storm * 8;
        S.rain.material.opacity = 0.28 + c.rain * 0.35;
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