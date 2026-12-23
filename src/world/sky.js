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
    dayTop: new THREE.Color(0x2f7fd6), dayMid: new THREE.Color(0x74b9ec), dayHor: new THREE.Color(0xcbe6f8), daySun: new THREE.Color(0xfff2d8), dayFog: new THREE.Color(0xcfe4f5),
    duskTop: new THREE.Color(0x5b6ab0), duskMid: new THREE.Color(0x9d7ac0), duskHor: new THREE.Color(0xffc48f), duskSun: new THREE.Color(0xffcb96), duskFog: new THREE.Color(0xe8b696),
    nightTop: new THREE.Color(0x0a1122), nightMid: new THREE.Color(0x122036), nightHor: new THREE.Color(0x1d3048), nightSun: new THREE.Color(0xa9bce4), nightFog: new THREE.Color(0x101c2c),
    greyTop: new THREE.Color(0x9aa8b4), greyMid: new THREE.Color(0xb6c2cb), greyHor: new THREE.Color(0xd2dbe2), greyFog: new THREE.Color(0xc9d4dc),
    stormTop: new THREE.Color(0x6f7a8a), stormMid: new THREE.Color(0x8b95a2), stormHor: new THREE.Color(0xa8b2bc), stormFog: new THREE.Color(0x9ea8b3),
    top: new THREE.Color(), mid: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), fog: new THREE.Color(),
    ground: new THREE.Color(0x5b6168)
  };
  var CLOUD_SCALE = 0.92;  // 云层投影倍率（JS 与 GLSL 必须一致）；调小 = 云团更大更连贯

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
        uSunVis: { value: 1 }, uDiff: { value: 1 }, uCloudSun: { value: 0 }, uUltra: { value: 0 }, uLite: { value: 0 }
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; }',
      fragmentShader: [
        'uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uSunColor; uniform vec3 uSunDir; uniform vec3 uMoonDir;',
        'uniform float uTime; uniform float uCloud; uniform float uOvercast; uniform float uNight; uniform float uDusk; uniform float uSunVis; uniform float uDiff; uniform float uCloudSun; uniform float uUltra; uniform float uLite;',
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
        '  if (uLite > 0.5) return noise(p * 1.35) * 0.82 + noise(p * 3.9 + vec2(2.3, 5.1)) * 0.20 + 0.04;',
        '  vec2 w = vec2(noise(p * 0.55), noise(p * 0.55 + vec2(7.1, 3.3))) - 0.5;',
        '  vec2 q = p + w * 0.75;',
        '  float f = (uDiff > 0.25) ? (uUltra > 0.5 ? fbm4(q * 1.1) : fbm3(q * 1.1)) : fbm2(q * 1.1);',
        '  float d = (uUltra > 0.5) ? (fbm3(q * 3.4 + vec2(5.0, 2.0)) * 0.6 + fbm2(q * 7.1 + vec2(1.7, 4.2)) * 0.4) : ((uDiff > 0.25) ? fbm2(q * 3.4 + vec2(5.0, 2.0)) : 0.5);',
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
        '  if (hf > 0.002) {',
        '    vec2 wind = vec2(uTime * 0.0042, uTime * 0.0016);',
        // 两层不同高度的云用不同投影倍率，产生真实视差，不再是贴在天穹上的单层平面
        '    vec2 p1 = dir.xz / (yy + 0.16) * 0.92 + wind;',
        '    vec2 p2 = dir.xz / (yy + 0.34) * 0.62 + wind * 0.6 + vec2(4.3, -2.7);',
        '    float v1 = cloudBase(p1);',
        '    float v2 = (uLite > 0.5) ? 0.0 : fbm2(p2 * 1.05);',
        // R36 超高：第三层超厚积云（更低的投影高度 + 更低频的团块），云体又厚又大、有层次
        '    float m3 = 0.0;',
        '    if (uUltra > 0.5) {',
        '      vec2 p3 = dir.xz / (yy + 0.095) * 0.42 + wind * 0.45 + vec2(-6.2, 3.4);',
        '      float v3 = fbm3(p3 * 0.62);',
        '      m3 = smoothstep(0.545 - uCloud * 0.26, 0.665 - uCloud * 0.15, v3) * 0.58;',
        '    }',
        // R68：云要「大块、厚、边缘立」——覆盖率抬高，阈值过渡收窄，靠自阴影而不是靠灰雾堆体积
        '    float covAmt = clamp(uCloud * 1.02 + 0.26, 0.0, 1.0);',
        '    float thr = 0.60 - covAmt * 0.34 - uUltra * 0.05;',
        '    float m1 = smoothstep(thr - 0.055, thr + 0.125, v1);',
        '    float m2 = smoothstep(thr + 0.01, thr + 0.19, v2) * 0.34;',
        '    float cm = clamp(m1 * 0.88 + m2 * 0.34 + m3, 0.0, 1.0) * hf;',
        // 朝太阳方向采一次廉价密度近似做自阴影：厚云背光面灰蓝、受光边缘发亮（不再整份 cloudBase，省 10 次/像素）
        '    float shade = 0.72;',
        '    if (uDiff > 0.75) {',
        '      float vs = fbm2((p1 + su.xz * 0.42) * 1.1) * 1.05;',
        '      if (uUltra > 0.5) vs = fbm3((p1 + su.xz * 0.62) * 0.84) * 1.06;',
        '      shade = clamp(0.74 + (v1 - vs) * 3.1, 0.28, 1.0);',
        '      if (uUltra > 0.5) shade = clamp(0.72 + (v1 - vs) * 3.6, 0.24, 1.02);',
        '    }',
        '    float dens = clamp((v1 - thr) / max(0.12, 1.0 - thr), 0.0, 1.0);',
        // R68：云体白亮但要压出体积——厚云底偏冷灰蓝，受光顶纯白，中间带一点米黄反光
        '    vec3 cl = mix(vec3(0.58, 0.66, 0.80), vec3(1.0, 0.995, 0.98), clamp(0.10 + shade * 0.95 + dens * 0.10, 0.0, 1.0));',
        '    cl = mix(cl, vec3(0.80, 0.85, 0.92), uOvercast * 0.35);',
        '    cl = mix(cl, uSunColor, 0.10 * sunCut);',
        '    float rim = (1.0 - smoothstep(thr + 0.02, thr + 0.22, v1)) * smoothstep(thr - 0.06, thr + 0.06, v1) * pow(sd, 4.0);',
        '    cl += uSunColor * rim * 0.65 * uSunVis * (1.0 - clamp(uCloudSun, 0.0, 1.0) * 0.5);',
        '    cl = mix(cl, vec3(1.0, 0.86, 0.74), uDusk * 0.42);',
        '    cl *= mix(0.66, 1.0, clamp(uSunVis + 0.28, 0.0, 1.0));',
        '    col = mix(col, cl, cm * (0.84 + 0.16 * uOvercast));',
        // 高层卷云改成低对比薄纱，和积云层连续过渡，不再是一条条贴上去的白带
        '    if (yy > 0.03 && uLite < 0.5) {',
        '      vec2 pc = mat2(0.82, -0.57, 0.57, 0.82) * (p1 * 0.72) + vec2(uTime * 0.0021, 0.0);',
        '      float ci = smoothstep(0.42, 0.88, fbm2(pc * 1.35 + vec2(0.0, pc.x * 0.22)));',
        '      vec3 ciCol = mix(vec3(1.0, 0.995, 0.98), uSunColor, 0.25 * uSunVis) * mix(0.55, 1.0, clamp(uSunVis + 0.28, 0.0, 1.0));',
        '      col = mix(col, ciCol, ci * 0.07 * smoothstep(0.03, 0.30, yy) * (1.0 - uOvercast * 0.3) * (1.0 - cm * 0.7));',
        '    }',
        '  }',
        // 星空
        '  if (uNight > 0.02 && dir.y > 0.0 && uLite < 0.5) {',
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

    // R36 天空补光：反方向冷色弱方向光，让背光面不死黑（高/超高画质启用）
    var fill = new THREE.DirectionalLight(0xbcd8ff, 0.0);
    scene.add(fill); scene.add(fill.target);
    S.fill = fill;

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
    S.sun.castShadow = q !== 'low' && !(pr.software || pr.mobile);
    // 写实光影包：超高阴影覆盖 ±88m（4096 贴图 → 约 4.3cm/纹素，人物脚下阴影清晰），高 ±74m；uDiff 作为云层/衍射质量档，uUltra=1 开第三层超厚积云
    var ext = ultra ? 88 : (q === 'high' ? 74 : 58);
    S._shadowExt = ext;
    var sc = S.sun.shadow.camera;
    if (sc) { sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix(); }
    var u = S.domeMat && S.domeMat.uniforms;
    // 天空任何档位都保持清晰好看：低档也保留基础 fbm 云层与太阳光晕（uDiff 0.5），只有超厚第三层积云/云影/22°日晕按档位开关
    if (u && u.uDiff) u.uDiff.value = ultra ? 1.5 : (q === 'high' ? 1 : (q === 'medium' ? 0.75 : 0.5));
    if (u && u.uUltra) u.uUltra.value = ultra ? 1 : 0;
    // R43：纯 CPU / 手机 / 低画质 → 天空走轻量 shader（2 次噪声云 + 跳过日晕/卷云/星空），帧率优先但仍保留清晰蓝天白云
    if (u && u.uLite) u.uLite.value = (q === 'low' || pr.software || pr.mobile) ? 1 : 0;
    if (S.fill) S.fill.intensity = ultra ? 0.30 : (q === 'high' ? 0.18 : 0);
    S._shadowQ = ultra ? 0.52 : (q === 'high' ? 0.34 : 0); // 云影最大强度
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
    var vd = U.clamp((XF.engine && XF.engine.settings && XF.engine.settings.viewDist) || 720, 220, 2400);
    var fogD = 1.22 / vd + c.fog * 0.00075 + c.rain * 0.00028 + c.cloud * 0.00006 + night * 0.00012;
    // 清晨 5:00–9:30 薄雾加厚（雾片 + 雾密度），晨曦下呈现层层光雾
    var mornWin = U.smooth((c.minutes - 295) / 70) * (1 - U.smooth((c.minutes - 470) / 105));
    var mornAmt = mornWin * (0.55 + 0.45 * day) * (1 - overcast * 0.45);
    // 天空王国在云海之上，方岛那套海雾套过来会像蒙了一层白纱
    var P0 = XF.player;
    S.inSkyCity = !!(P0 && P0.x > 5000 && P0.y > 200);
    // R59：1–5 号附属岛同属城市近海，不该被海雾糊成白纱
    S.inSatIsles = !!(P0 && P0.x > 1500 && P0.x < 2900 && P0.z > -900 && P0.z < 1300 && P0.y < 200);
    if (S.inSkyCity) fogD *= 0.36;
    else if (S.inSatIsles) fogD *= 0.5;
    else fogD *= 1 + mornAmt * 0.26 * (S._mistQ || 0);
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
      var covAmt = U.clamp(cloudAmt * 1.02 + 0.26, 0, 1);
      var thr = 0.60 - covAmt * 0.34 - (XF.engine && XF.engine.quality === 'ultra' ? 0.05 : 0);
      cloudSun = smoothstepF(thr - 0.055, thr + 0.125, cloudVal(sux, suy)) * smoothstepF(0, 0.06, st.sunDir.y + 0.02);
    }
    st.cloudSun = cloudSun;
    u.uCloudSun.value = cloudSun;
    S.dome.position.copy(camera.position);
    // 云海跟着相机水平走（无近景参照物，观感不变），避免视距裁剪把它剔掉
    if (S.cloudSea && S.cloudSea.visible) { S.cloudSea.position.x = camera.position.x; S.cloudSea.position.z = camera.position.z; }
    if (S.cloudSeaMat) { S.cloudSeaMat.uniforms.uTime.value += dt; S.cloudSeaMat.uniforms.uHor.value.copy(C.hor); }

    // 光照（太阳被云遮住时直射光同步减弱，云移开恢复）
    var sunI = (0.05 + 1.21 * day) * (1 - overcast * 0.52 - storm * 0.25 - cloudSun * 0.40) * (1 - c.fog * 0.35);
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
    S.moon.position.set(px - st.sunDir.x * 150, py + Math.abs(st.sunDir.y) * 160 + 60, pz - st.sunDir.z * 120);
    S.moon.target.position.set(px, py, pz);
    S.moon.target.updateMatrixWorld();
    S.moon.intensity = night * 0.19 * (1 - overcast * 0.5);
    S.hemi.color.copy(C.top).lerp(C.hor, 0.5);
    S.hemi.groundColor.copy(C.ground).lerp(C.fog, 0.35 * night);
    S.hemi.intensity = 0.12 + day * 0.39 + overcast * 0.12 + dusk * 0.05 + night * 0.05 * (1 - overcast * 0.4);
    S.hemi.color.r += night * 0.05; S.hemi.color.g += night * 0.06; S.hemi.color.b += night * 0.10;
    // R36 天空补光（反方向冷光，只在高/超高画质有强度）
    if (S.fill) {
      S.fill.position.set(px - st.sunDir.x * 120, py + Math.max(35, 90), pz - st.sunDir.z * 120);
      S.fill.target.position.set(px, py, pz); S.fill.target.updateMatrixWorld();
      S.fill.color.copy(C.top).lerp(C.hor, 0.35); S.fill.intensity = (S.fill.intensity || 0) * 1; // 强度由 applyQuality 定
    }
    // R36 积云地面投影：贴地大平面随玩家移动、随风漂移，云多/白天时最明显
    if (S.cloudShadow) {
      var cs2 = S.cloudShadow, smear = (S._shadowQ || 0) * U.clamp(0.35 + c.cloud * 0.9 + c.rain * 0.25, 0, 1) * day * (1 - overcast * 0.25);
      cs2.visible = smear > 0.015 && !S.inSkyCity;
      if (cs2.visible) {
        cs2.position.set(camera.position.x + st.sunDir.x * 90, camera.position.y - 1.46, camera.position.z + st.sunDir.z * 90);
        S.cloudShadowMat.opacity = smear;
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
    XF.engine.renderer.toneMappingExposure = (S.inSkyCity ? 0.70 : 0.72) + dusk * 0.10 + night * 0.14;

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