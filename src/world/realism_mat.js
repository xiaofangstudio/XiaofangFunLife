/* 小方趣生活 · 写实材质包（三）：场景材质统一升级器
 * 思路：不改动任何建造文件的几何与 draw call —— 在世界建好后遍历场景，把「纯色扁平」的
 * MeshStandardMaterial 按 名字提示 + 色相/金属度/粗糙度 分类成砖、石、瓦、木、抹灰、混凝土、
 * 铺装、金属、草地、树叶、沙、岩石、布料、沥青 等表面，再用 onBeforeCompile 注入：
 *    · 世界空间三平面采样（不依赖网格自带 UV，合并批处理后的整块几何也能均匀铺贴）；
 *    · 细节贴图（realism_tex.js 的 14 张 512/256 无缝贴图）调制底色 + 粗糙度起伏 + 屏幕空间导数凹凸；
 *    · 玻璃/水面/金属/抛光材质挂 PMREM 环境反射（realism_fx.js），只有这些材质付 envMap 采样成本。
 * 画质分级：high = 三平面 3 次采样；medium = 主轴单次采样；low = 细节贴图完全关闭（只保留原材质）。
 * 所有升级过的材质共用同一份着色器源码 → 程序只编译一次，不增加 draw call。
 * 入口：包装 XF.util.fixColorSpace（boot 收尾与各模块自建子树都会调用它），不修改 boot.js。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var U = XF.util, RL = (XF.realism = XF.realism || {});
  // R90：积水专用噪声贴图（128² 无缝 fbm）——R=大块低洼（决定水洼形状）G=中尺度 B=细碎涟漪。
  // 旧版借用地面细节贴图（均值 0.46、极值 0.59），smoothstep 根本挖不出水洼，雨天地面几乎不积水。
  function _buildWetNoiseTex() {
    var N = 128, data = new Uint8Array(N * N * 4);
    function h2(x, y, seed) {
      var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 3607);
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    }
    function pNoise(u, v, freq, seed) {
      var x = u * freq, y = v * freq;
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      var ux = xf * xf * (3 - 2 * xf), uy = yf * yf * (3 - 2 * yf);
      var x0 = ((xi % freq) + freq) % freq, x1 = (x0 + 1) % freq;
      var y0 = ((yi % freq) + freq) % freq, y1 = (y0 + 1) % freq;
      var a = h2(x0, y0, seed), b = h2(x1, y0, seed), c = h2(x0, y1, seed), d = h2(x1, y1, seed);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }
    function fbm(u, v, f0, oct, seed) {
      var s = 0, amp = 1, norm = 0, f = f0;
      for (var i = 0; i < oct; i++) { s += amp * pNoise(u, v, f, seed + i * 17); norm += amp; amp *= 0.5; f *= 2; }
      return s / norm;
    }
    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        var u = x / N, v = y / N, k = (y * N + x) * 4;
        var r = (fbm(u, v, 3, 4, 11) - 0.5) * 2.3 + 0.5;
        var g = (fbm(u, v, 7, 3, 53) - 0.5) * 2.1 + 0.5;
        var b = (fbm(u, v, 15, 2, 97) - 0.5) * 1.9 + 0.5;
        data[k] = Math.max(0, Math.min(255, Math.round(r * 255)));
        data[k + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
        data[k + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
        data[k + 3] = 255;
      }
    }
    var t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  }
  var _wnTex = _buildWetNoiseTex();
  RL.U = {
    uRLQ: { value: 2 }, uWet: { value: 0 }, uWetTime: { value: 0 },
    uWetNoise: { value: _wnTex },
    uWetSky: { value: new THREE.Color(0.13, 0.16, 0.20) },
    uWetSunDir: { value: new THREE.Vector3(0.35, 0.8, 0.3) },
    uWetSunCol: { value: new THREE.Color(0.9, 0.86, 0.78) },
    // R93[E] 材质写实增强：高频微观细节 / 掠射菲涅尔 / 植被次表面透射 / 建筑底部接地脏污
    uRPR: { value: 0 }, uRPSunDir: { value: new THREE.Vector3(0.35, 0.8, 0.3) },
    uRPSunCol: { value: new THREE.Color(0.9, 0.86, 0.78) }, uRPSky: { value: new THREE.Color(0.18, 0.24, 0.32) }
  };
  RL.stats = { upgraded: {}, skipped: 0, env: 0, scanned: 0 };
  RL._known = null; RL._inited = false;

  // 每种表面的：scale=每米平铺次数, str=细节强度, bump=凹凸强度, rough=粗糙度扰动
  // R67：凹凸整体加强一档——用户明确要求「开了材质包完全不准有光滑的东西」，
  // 砖墙、石材、铺地、沥青都要能在斜光下看出明显起伏。
  var SURF = RL.SURF = {
    brick: { scale: 0.52, str: 1.00, bump: 0.125, rough: 0.20 },
    stone: { scale: 0.42, str: 0.95, bump: 0.130, rough: 0.18 },
    rooftile: { scale: 0.62, str: 1.00, bump: 0.135, rough: 0.18 },
    wood: { scale: 0.62, str: 0.95, bump: 0.100, rough: 0.16 },
    plaster: { scale: 0.58, str: 1.00, bump: 0.058, rough: 0.14 },
    concrete: { scale: 0.50, str: 0.95, bump: 0.062, rough: 0.14 },
    paving: { scale: 0.42, str: 0.95, bump: 0.105, rough: 0.14 },
    metal: { scale: 0.62, str: 0.62, bump: 0.016, rough: 0.10 },
    grass: { scale: 0.34, str: 0.88, bump: 0.075, rough: 0.14 },
    foliage: { scale: 0.46, str: 1.00, bump: 0.080, rough: 0.12 },
    sand: { scale: 0.30, str: 0.72, bump: 0.052, rough: 0.10 },
    rock: { scale: 0.28, str: 1.00, bump: 0.150, rough: 0.16 },
    fabric: { scale: 1.60, str: 0.48, bump: 0.016, rough: 0.00 },
    asphalt: { scale: 0.26, str: 0.75, bump: 0.060, rough: 0.10 },
    // 幕墙玻璃：真正的镜面反射，但板面有一点点波纹起伏，不是一块纯色塑料
    glazing: { scale: 0.75, str: 0.10, bump: 0.030, rough: 0.05 }
  };
  // 不透明表面统一粗糙度下限：杜绝「开材质包还是抛光塑料」的观感（玻璃/金属另有分支）
  var ROUGH_FLOOR = { glazing: 0.34, metal: 0.40, fabric: 0.85, sand: 0.8 };
  var ROUGH_DEFAULT = 0.66;
  // R88：雨天湿润系数（0=不湿，1=最易湿）。uWet 由 clock.wet 驱动：下雨快速变湿、雨停缓慢变干
  var WET_K = {
    asphalt: 1.0, paving: 0.95, concrete: 0.85, stone: 0.80, rooftile: 0.90, brick: 0.70,
    rock: 0.60, metal: 0.50, wood: 0.60, plaster: 0.55, glazing: 0.45, sand: 0.45, grass: 0.40, foliage: 0.45, fabric: 0.35
  };

  // 只给这些材质挂环境反射（强度）；R69：整体降档，除玻璃/金属/水面外一律不反光（修「抹油」）
  var ENV_I = { glass: 1.0, glassLite: 0.5, water: 1.1, metal: 0.8, chrome: 0.95 };

  // ---------- 工具 ----------
  function hexToHSL(hex) {
    var r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) {
      var d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (mx === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return { h: h, s: s, l: l };
  }
  function origHex(c) {
    if (!c) return 0;
    if (c.__lin) { var t = c.clone().convertLinearToSRGB(); return t.getHex(); }
    return c.getHex();
  }
  function nameChain(o) {
    var s = '', p = o, n = 0;
    while (p && n < 5) { if (p.name) s += ' ' + p.name; p = p.parent; n++; }
    return s;
  }

  // 合并批处理后的方岛材质网格名（city_<key>）直接给出表面类型
  var CITYKEY = {
    roof: 'rooftile', roofB: 'rooftile', roofC: 'rooftile', roofOld0: 'rooftile', roofOld1: 'rooftile', roofOld2: 'rooftile', roofRed: 'rooftile', stRoof: 'rooftile',
    roofStuff: 'metal', acUnit: 'metal', railMetal: 'metal', stationRib: 'metal', cable: 'metal', metal: 'metal', tunnelFrame: 'metal', fence: 'metal', parkCars: null,
    trim0: 'plaster', trim1: 'plaster', balcony: 'plaster', gateWhite: 'plaster', door: null,
    stStone: 'stone', stoneWall: 'stone', bridgeDeck: 'concrete', bridgePillar: 'concrete', curb: 'concrete', shedRoof: 'wood',
    wood: 'wood', boardwalk: 'wood',
    hedge: 'foliage', leafA: 'foliage', leafB: 'foliage', rock: 'rock', parkGrass: 'grass', medianGreen: 'grass', roadGrass: 'grass',
    alley: 'asphalt', asphaltLight: 'asphalt', parkPath: 'paving', promPave: 'paving', courtPave: 'paving', plazaStone: 'paving',
    shellRoof: 'plaster', stStone2: 'stone', tunnelGlass: null, stationDome: null, holo: null, lampGlow: null, ledCyan: null,
    lineWhite: null, lineYellow: null, rope: null, clothA: null, clothB: null, clothC: null, clothD: null,
    flowerR: null, flowerY: null, flowerP: null, flowerW: null, picnicCloth: 'fabric', picnicCloth2: 'fabric',
    boat0: 'wood', boat1: 'wood', distant: null, pond: 'water', safeMat: null, signs: null
  };

  // 名字关键词 → 表面
  var NAME_RULES = [
    [/boardwalk|deck|plank|timber/, 'wood'],
    [/brick/, 'brick'],
    [/roof/, function (h) { return (h.l > 0.8 && h.s < 0.22) ? 'plaster' : 'rooftile'; }],
    [/asphalt|alley/, 'asphalt'],
    [/sidewalk|pav|plaza|prom|walkway|court/, 'paving'],
    [/glass|window/, 'glass'],
    [/pool|water|pond|lake/, 'water'],
    [/grass|lawn|meadow|field/, 'grass'],
    [/hedge|leaf|tree|palm|bush|foliage|plant|shrub/, 'foliage'],
    [/sand|beach/, 'sand'],
    [/rock|cliff|boulder/, 'rock'],
    [/wood|trunk|bark/, 'wood'],
    [/stone|marble/, 'stone'],
    [/metal|steel|iron|brass|chrome|rail|pipe|cable/, 'metal']
  ];

  // 纯色材质的颜色分类
  function colorClass(hsl, m, flat) {
    var h = hsl.h, s = hsl.s, l = hsl.l;
    var metal = m.metalness || 0, rough = (m.roughness === undefined ? 0.8 : m.roughness);
    // 角色（亮青蓝方族身体，粗糙度 0.44）与深蓝头发：不贴建筑材质
    if (h > 0.49 && h < 0.545 && s > 0.55 && l > 0.44 && l < 0.66 && rough < 0.52) return null;
    if (h > 0.50 && h < 0.60 && s > 0.35 && l < 0.38 && rough > 0.55 && l > 0.2) return null;
    // 明显金属
    if (metal > 0.42 && s < 0.42) return 'metal';
    // 无彩色 / 近无彩色
    if (s < 0.14) {
      if (l > 0.74) return flat ? 'rock' : 'plaster';
      if (l > 0.42) return flat ? 'rock' : 'concrete';
      if (l > 0.24) return 'concrete';
      return 'asphalt';
    }
    // 暖白 / 米白 / 浅奶油色 → 抹灰墙
    if (l > 0.80 && s < 0.42) return 'plaster';
    // 绿色 → 植被
    if (h > 0.19 && h < 0.45) {
      if (s < 0.22) return 'plaster';
      if (l < 0.36) return 'foliage';
      return flat ? 'foliage' : (rough > 0.86 ? 'foliage' : 'grass');
    }
    // 青 / 蓝
    if (h >= 0.45 && h <= 0.72) {
      if (rough < 0.22) return 'glass';
      if (l > 0.62 && s < 0.55) return 'plaster';
      // 蓝灰/青灰的中深色立面：按幕墙玻璃处理（镜面反射 + 板面细波纹），
      // 不再是「贴上去的纯色色块」
      if (s > 0.18 && l > 0.18 && l < 0.64) return 'glazing';
      return 'plaster';
    }
    // 紫 / 粉
    if (h > 0.72 && h < 0.96) return 'plaster';
    // 红 / 橙红（砖红、赤陶）
    if (h < 0.04 || h >= 0.96) {
      if (l < 0.62 && s > 0.30) return 'brick';
      return 'plaster';
    }
    // 橙 / 棕 / 黄
    if (h >= 0.04 && h < 0.19) {
      if (l > 0.78 && s < 0.5) return 'sand';
      if (l < 0.60 && s > 0.25) return (l < 0.45 ? 'wood' : (s > 0.5 ? 'brick' : 'wood'));
      return 'plaster';
    }
    return 'plaster';
  }

  function classify(m, o, hint) {
    var hsl = hexToHSL(origHex(m.color));
    var flat = !!m.flatShading;
    var nm = (o.name || '') + ' ' + hint;
    // 1) city_<key> 精确映射
    var cm = /city_([A-Za-z0-9]+)/.exec(hint);
    if (cm && CITYKEY.hasOwnProperty(cm[1])) return CITYKEY[cm[1]];
    // 2) 名字关键词
    var low = nm.toLowerCase();
    for (var i = 0; i < NAME_RULES.length; i++) {
      if (NAME_RULES[i][0].test(low)) {
        var r = NAME_RULES[i][1];
        var res = typeof r === 'function' ? r(hsl) : r;
        if (res === 'glass' || res === 'water') return res;
        // 名字说是金属，但材质明显是涂漆/白墙时以颜色为准
        if (res === 'metal' && hsl.s > 0.3 && hsl.l > 0.55) return 'plaster';
        return res;
      }
    }
    // 3) 颜色
    return colorClass(hsl, m, flat);
  }

  // ---------- 着色器注入（全场景共用同一份源码 → 只编译一次） ----------
  var FRAG_MAP = [
    '#include <map_fragment>',
    '  float rlH = 0.5;',
    '  float rlWet = 0.0; float rlPud = 0.0;',
    '  if (uRLQ > 0.5) {',
    '    vec3 rlP = vRLPos * uRLScale;',
    '    vec3 rlD;',
    '    if (uRLQ > 1.5) {',
    '      vec3 rlW = pow(abs(normalize(vRLN)), vec3(4.0));',
    '      rlW /= (rlW.x + rlW.y + rlW.z + 1e-4);',
    // 只采权重够大的轴：墙面/地面大多只采 1 次，只有转角才补采第 2 个轴（省掉大半纹理采样）
    '      rlD = vec3(0.0); float rlWS = 0.0;',
    '      if (rlW.y > 0.06) { rlD += texture2D(uRLMap, rlP.xz).rgb * rlW.y; rlWS += rlW.y; }',
    '      if (rlW.x > 0.12) { rlD += texture2D(uRLMap, rlP.zy).rgb * rlW.x; rlWS += rlW.x; }',
    '      if (rlW.z > 0.12) { rlD += texture2D(uRLMap, rlP.xy).rgb * rlW.z; rlWS += rlW.z; }',
    '      rlD /= max(rlWS, 1e-3);',
    '    } else {',
    '      vec3 rlA = abs(vRLN);',
    '      if (rlA.y >= rlA.x && rlA.y >= rlA.z) rlD = texture2D(uRLMap, rlP.xz).rgb;',
    '      else if (rlA.x >= rlA.z) rlD = texture2D(uRLMap, rlP.zy).rgb;',
    '      else rlD = texture2D(uRLMap, rlP.xy).rgb;',
    '    }',
    '    rlH = dot(rlD, vec3(0.33333));',
    '    vec3 rlCol = clamp(rlD / 0.5, vec3(0.42), vec3(1.68));',
    '    diffuseColor.rgb *= mix(vec3(1.0), rlCol, uRLStr);',
    // 超高画质材质增强：细节对比 + 一点点微暖色调统一，表面更立体锐利
    '    if (uRLQ > 2.5) { diffuseColor.rgb *= 1.07; rlH = clamp((rlH - 0.5) * 1.22 + 0.5, 0.0, 1.0); }',
    '  }',
    // R90：雨天湿润——地面/屋面最湿，立面次之；朝上的面用积水噪声积出不规则水洼（rlPud）
    '  if (uWet > 0.001) {',
    '    float rlUp = smoothstep(0.55, 0.88, normalize(vRLN).y);',
    '    float rlBig = texture2D(uWetNoise, vRLPos.xz * 0.026 + vec2(0.13, 0.41)).r;',
    '    float rlMed = texture2D(uWetNoise, vRLPos.xz * 0.085 + vec2(0.57, 0.19)).g;',
    '    float rlSub = smoothstep(0.18, 0.55, uWet);',
    '    rlPud = smoothstep(0.552, 0.596, rlBig * 0.66 + rlMed * 0.34) * rlUp * uWet * uRLWetK * rlSub;',
    '    rlWet = uWet * uRLWetK * (0.42 + 0.58 * rlUp);',
    '    diffuseColor.rgb *= mix(1.0, mix(0.52, 0.38, rlPud), clamp(rlWet * 0.95, 0.0, 0.90));',
    '  }',
    // R93[E] 微观细节层：4.2× 高频同图采样并入 rlH（只改法线/粗糙，不再叠乘底色），
    // 近看砖缝/石粒/木纹不再平；建筑临地面 3.2m 内做柔和接地脏污渐变。
    '  if (uRPR > 0.001 && uRLQ > 1.5) {',
    '    vec3 rlMP = vRLPos * uRLScale * 4.2;',
    '    vec3 rlMN = abs(normalize(vRLN));',
    '    float rlMicro;',
    '    if (rlMN.y >= rlMN.x && rlMN.y >= rlMN.z) rlMicro = dot(texture2D(uRLMap, rlMP.xz).rgb, vec3(0.3333));',
    '    else if (rlMN.x >= rlMN.z) rlMicro = dot(texture2D(uRLMap, rlMP.zy).rgb, vec3(0.3333));',
    '    else rlMicro = dot(texture2D(uRLMap, rlMP.xy).rgb, vec3(0.3333));',
    '    rlH = mix(rlH, (rlH + rlMicro) * 0.5, 0.55 * uRPR);',
    '    float rlFoot = smoothstep(3.2, 0.0, vRLPos.y) * (1.0 - smoothstep(0.35, 0.75, abs(normalize(vRLN).y)));',
    '    diffuseColor.rgb *= 1.0 - rlFoot * 0.10 * uRPR;',
    '  }'
  ].join('\n');
  var FRAG_ROUGH = [
    '#include <roughnessmap_fragment>',
    '  if (uRLQ > 0.5) roughnessFactor = clamp(roughnessFactor + (0.5 - rlH) * uRLRough, 0.05, 1.0);',
    '  if (uWet > 0.001) roughnessFactor = mix(roughnessFactor, 0.04, clamp(rlWet * 0.50 + rlPud * 0.55, 0.0, 0.92));'
  ].join('\n');
  var FRAG_NORMAL = [
    '#include <normal_fragment_begin>',
    '  if (uRLQ > 1.5 && uRLBump > 0.0005) {',
    '    vec3 rlGrad = dFdx(vRLPos) * dFdx(rlH) + dFdy(vRLPos) * dFdy(rlH);',
    '    rlGrad -= vRLN * dot(rlGrad, vRLN) * 0.65;',
    '    normal = normalize(normal - (mat3(viewMatrix) * rlGrad) * uRLBump * (uRLQ > 2.5 ? 1.4 : 1.0));',
    '  }'
  ].join('\n');
  // R90：PBR 材质的积水反光——与 Lambert 地面同一套公式（天空反射 + 菲涅尔 + 雨滴涟漪 + 高光）
  var PBR_WET_FRAG = [
    '  if (uWet > 0.001) {',
    '    vec3 pN = normalize(vRLN);',
    '    vec2 pW = vRLPos.xz;',
    '    float pT = uWetTime;',
    '    float pR1 = texture2D(uWetNoise, pW * 0.85 + vec2(pT * 0.16, pT * 0.11)).b - 0.5;',
    '    float pR2 = texture2D(uWetNoise, pW * 1.35 - vec2(pT * 0.13, pT * 0.19)).b - 0.5;',
    '    float pRain = clamp(uWet * 1.4 - 0.2, 0.0, 1.0);',
    '    vec3 pNp = normalize(pN + vec3(pR1, 0.0, pR2) * (0.22 * pRain * rlPud + 0.05 * rlWet));',
    '    vec3 pV = normalize(cameraPosition - vRLPos);',
    '    float pNdV = clamp(dot(pV, pNp), 0.0, 1.0);',
    '    float pF = pow(1.0 - pNdV, 5.0);',
    '    float pRefl = clamp(rlWet * 0.14 + rlPud * 0.62, 0.0, 1.0) * (0.10 + 0.90 * pF);',
    '    vec3 pSky = uWetSky * (0.85 + 0.35 * rlPud + 0.22 * pF);',
    '    gl_FragColor.rgb = mix(gl_FragColor.rgb, pSky, clamp(pRefl, 0.0, 0.58));',
    '    vec3 pH = normalize(pV + uWetSunDir);',
    '    float pSpec = pow(clamp(dot(pNp, pH), 0.0, 1.0), 90.0) * (rlWet * 0.35 + rlPud * 0.95);',
    '    gl_FragColor.rgb += uWetSunCol * pSpec * 0.85;',
    '  }'
  ].join('\n');
  // R93[E] 材质写实后处理：植被逆光透射（次表面散射近似）+ 干地面掠射菲涅尔天空反光
  var R93_FX_FRAG = [
    '  if (uRPR > 0.001) {',
    '    vec3 rpN = normalize(vRLN);',
    '    vec3 rpV = normalize(cameraPosition - vRLPos);',
    '    if (uRPSSS > 0.001) {',
    '      float rpBack = pow(clamp(dot(-rpV, normalize(uRPSunDir)), 0.0, 1.0), 2.2);',
    '      float rpUp = smoothstep(-0.25, 0.65, rpN.y);',
    '      gl_FragColor.rgb += diffuseColor.rgb * vec3(0.58, 0.78, 0.30) * rpBack * rpUp * 0.30 * uRPR * clamp(uRPSunCol.r + uRPSunCol.g, 0.0, 1.4);',
    '    }',
    '    if (uRPFres > 0.001) {',
    '      float rpF = pow(1.0 - clamp(dot(rpV, rpN), 0.0, 1.0), 5.0);',
    '      gl_FragColor.rgb += uRPSky * rpF * uRPFres * 0.45 * uRPR;',
    '    }',
    '  }'
  ].join('\n');
  var L_RP_FRAG = [
    '  if (uRPR > 0.001 && uWet < 0.5) {',
    '    vec3 rpN = normalize(vWetN);',
    '    vec3 rpV = normalize(vWetV);',
    '    float rpF = pow(1.0 - clamp(dot(rpV, rpN), 0.0, 1.0), 5.0);',
    '    gl_FragColor.rgb += uRPSky * rpF * 0.10 * uRPR;',
    '  }'
  ].join('\n');

  function upgradeMaterial(m, type, opts) {
    opts = opts || {};
    var s = SURF[type];
    var tex = XF.realismTex && XF.realismTex.tex ? XF.realismTex.tex[type] : null;
    if (!tex && type === 'glazing') tex = XF.realismTex && XF.realismTex.tex ? XF.realismTex.tex.plaster : null;
    if (!s || !tex || m.userData.rl) return false;
    m.userData.rl = type;
    // 粗糙度下限：材质包开启后不允许出现抛光塑料面
    if (!opts.bumpOnly) {
      var rf = ROUGH_FLOOR[type] === undefined ? ROUGH_DEFAULT : ROUGH_FLOOR[type];
      if (m.roughness === undefined || m.roughness < rf) m.roughness = rf;
    }
    // R45 墙体修复：顶点色墙体（realbld matWall / 合并楼体）改用低对比细颗粒抹灰，
    // 避免原来 1.0 强度 + 0.58 世界尺度的程序噪声在整面墙上形成「一块深一块浅、像没贴完」的脏斑。
    var vc = !!m.vertexColors;
    var uScale = (vc ? 0.33 : s.scale) * (opts.bumpOnly ? 0.8 : 1.0);
    // bumpOnly：已经有真实立面贴图的材质只注入凹凸/粗糙起伏，绝不再乘一层底色噪声
    var uStr = opts.bumpOnly ? 0.0 : (vc ? 0.38 : s.str);
    var uBump = (opts.bumpOnly ? s.bump * 0.85 : s.bump) * (vc && !opts.bumpOnly ? 0.34 : 1.0);
    var uRough = (vc ? 0.07 : s.rough) * (opts.bumpOnly ? 0.75 : 1.0);
    m.onBeforeCompile = function (shader) {
      shader.uniforms.uRLMap = { value: tex };
      shader.uniforms.uRLScale = { value: uScale };
      shader.uniforms.uRLStr = { value: uStr };
      shader.uniforms.uRLBump = { value: uBump };
      shader.uniforms.uRLRough = { value: uRough };
      shader.uniforms.uRLQ = RL.U.uRLQ;
      shader.uniforms.uWet = RL.U.uWet;
      shader.uniforms.uWetNoise = RL.U.uWetNoise;
      shader.uniforms.uWetTime = RL.U.uWetTime;
      shader.uniforms.uWetSky = RL.U.uWetSky;
      shader.uniforms.uWetSunDir = RL.U.uWetSunDir;
      shader.uniforms.uWetSunCol = RL.U.uWetSunCol;
      shader.uniforms.uRLWetK = { value: WET_K[type] === undefined ? 0.6 : WET_K[type] };
      shader.uniforms.uRPR = RL.U.uRPR;
      shader.uniforms.uRPSunDir = RL.U.uRPSunDir;
      shader.uniforms.uRPSunCol = RL.U.uRPSunCol;
      shader.uniforms.uRPSky = RL.U.uRPSky;
      var _veg = (type === 'foliage' || type === 'grass');
      shader.uniforms.uRPSSS = { value: _veg ? 1.0 : 0.0 };
      shader.uniforms.uRPFres = { value: _veg ? 0.0 : (type === 'metal' || type === 'glazing' ? 0.0 :
        (/asphalt|paving|stone|concrete|brick/.test(type) ? 0.28 : 0.12)) };
      shader.vertexShader = 'varying vec3 vRLPos;\nvarying vec3 vRLN;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n  vRLPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vRLN = normalize(mat3(modelMatrix) * objectNormal);'
      );
      shader.fragmentShader = 'varying vec3 vRLPos;\nvarying vec3 vRLN;\nuniform sampler2D uRLMap;\nuniform float uRLScale;\nuniform float uRLStr;\nuniform float uRLBump;\nuniform float uRLRough;\nuniform float uRLQ;\nuniform float uWet;\nuniform float uRLWetK;\nuniform sampler2D uWetNoise;\nuniform float uWetTime;\nuniform vec3 uWetSky;\nuniform vec3 uWetSunDir;\nuniform vec3 uWetSunCol;\nuniform float uRPR;\nuniform float uRPSSS;\nuniform float uRPFres;\nuniform vec3 uRPSunDir;\nuniform vec3 uRPSunCol;\nuniform vec3 uRPSky;\n' +
        shader.fragmentShader
          .replace('#include <map_fragment>', FRAG_MAP)
          .replace('#include <roughnessmap_fragment>', FRAG_ROUGH)
          .replace('#include <normal_fragment_begin>', FRAG_NORMAL)
          .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
            'gl_FragColor = vec4( outgoingLight, diffuseColor.a );\n' + PBR_WET_FRAG + '\n' + R93_FX_FRAG);
    };
    m.needsUpdate = true;
    RL.stats.upgraded[type] = (RL.stats.upgraded[type] || 0) + 1;
    return true;
  }

  // ---------- R88：Lambert 合并地面（道路 / 人行道 / 广场）雨天湿润 ----------
  // 城市道路等大块合并网格用的是 MeshLambertMaterial（不走 PBR 注入），这里单独给它们注入
  // 「变深 + 水洼 + 天空/太阳反光」轻量湿润项；干天 uWet=0 时整段跳过，不增加常态开销。
  var LAMBERT_TYPES = { asphalt: 1, paving: 1, concrete: 1, stone: 1, brick: 1, rooftile: 1, plaster: 1, wood: 1, metal: 1, sand: 1, rock: 1 };
  // R90：积水重做——旧版借细节贴图当水洼噪声（动态范围不足，水洼几乎挖不出来），
  // 且只有极弱掠射反光，雨天路面看起来还是干灰一片。现在改用专用积水 fbm 噪声：
  // 湿沥青整体压暗 → 朝上的低洼处积出成片水洼 → 水洼内暗而净、镜面反天空（菲涅尔）→
  // 雨滴涟漪实时扰动法线 → 太阳/月亮高光；雨停后随 uWet 回落水洼先干。
  var L_WET_FRAG = [
    '  if (uWet > 0.001) {',
    '    vec3 wN = normalize(vWetN);',
    '    float wUp = smoothstep(0.55, 0.88, wN.y);',
    '    vec2 wP = vWetPos.xz;',
    '    float wBig = texture2D(uWetNoise, wP * 0.026 + vec2(0.13, 0.41)).r;',
    '    float wMed = texture2D(uWetNoise, wP * 0.085 + vec2(0.57, 0.19)).g;',
    '    float wSub = smoothstep(0.18, 0.55, uWet);',
    '    float wPud = smoothstep(0.552, 0.596, wBig * 0.66 + wMed * 0.34) * wUp * uWet * uWetK * wSub;',
    '    float wWet = uWet * uWetK * (0.42 + 0.58 * wUp);',
    '    gl_FragColor.rgb *= mix(1.0, mix(0.52, 0.38, wPud), clamp(wWet * 0.95, 0.0, 0.90));',
    '    float wT = uWetTime;',
    '    float wR1 = texture2D(uWetNoise, wP * 0.85 + vec2(wT * 0.16, wT * 0.11)).b - 0.5;',
    '    float wR2 = texture2D(uWetNoise, wP * 1.35 - vec2(wT * 0.13, wT * 0.19)).b - 0.5;',
    '    float wRain = clamp(uWet * 1.4 - 0.2, 0.0, 1.0);',
    '    vec3 wNp = normalize(wN + vec3(wR1, 0.0, wR2) * (0.22 * wRain * wPud + 0.05 * wWet));',
    '    vec3 wV = normalize(vWetV);',
    '    float wNdV = clamp(dot(wV, wNp), 0.0, 1.0);',
    '    float wF = pow(1.0 - wNdV, 5.0);',
    '    float wRefl = clamp(wWet * 0.14 + wPud * 0.62, 0.0, 1.0) * (0.10 + 0.90 * wF);',
    '    vec3 wSky = uWetSky * (0.85 + 0.35 * wPud + 0.22 * wF);',
    '    gl_FragColor.rgb = mix(gl_FragColor.rgb, wSky, clamp(wRefl, 0.0, 0.58));',
    '    vec3 wH = normalize(wV + uWetSunDir);',
    '    float wSpec = pow(clamp(dot(wNp, wH), 0.0, 1.0), 90.0) * (wWet * 0.35 + wPud * 0.95);',
    '    gl_FragColor.rgb += uWetSunCol * wSpec * 0.85;',
    '  }'
  ].join('\n');
  RL.upgradeLambert = function (root) {
    if (!root || !root.traverse) return 0;
    var actorRoots = actorRootSet(), count = 0;
    root.traverse(function (o) {
      if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
      var m = o.material;
      if (!m.isMeshLambertMaterial || m.userData.rlL) return;
      if (inSkip(o, actorRoots)) return;
      var hint = nameChain(o);
      var type = classify(m, o, hint);
      if (!type || !LAMBERT_TYPES[type]) return;
      m.userData.rlL = type;
      m.onBeforeCompile = function (shader) {
        shader.uniforms.uWet = RL.U.uWet;
        shader.uniforms.uWetK = { value: WET_K[type] === undefined ? 0.6 : WET_K[type] };
        shader.uniforms.uWetSky = RL.U.uWetSky;
        shader.uniforms.uWetSunDir = RL.U.uWetSunDir;
        shader.uniforms.uWetSunCol = RL.U.uWetSunCol;
        shader.uniforms.uWetNoise = RL.U.uWetNoise;
        shader.uniforms.uWetTime = RL.U.uWetTime;
        shader.uniforms.uRPR = RL.U.uRPR;
        shader.uniforms.uRPSky = RL.U.uRPSky;
        shader.vertexShader = 'varying vec3 vWetPos;\nvarying vec3 vWetN;\nvarying vec3 vWetV;\n' + shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n  vWetPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vWetN = normalize(mat3(modelMatrix) * objectNormal);\n  vWetV = cameraPosition - vWetPos;'
        );
        shader.fragmentShader = 'varying vec3 vWetPos;\nvarying vec3 vWetN;\nvarying vec3 vWetV;\nuniform float uWet;\nuniform float uWetK;\nuniform sampler2D uWetNoise;\nuniform float uWetTime;\nuniform vec3 uWetSky;\nuniform vec3 uWetSunDir;\nuniform vec3 uWetSunCol;\nuniform float uRPR;\nuniform vec3 uRPSky;\n' +
          shader.fragmentShader.replace(
            'gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
            'gl_FragColor = vec4( outgoingLight, diffuseColor.a );\n' + L_WET_FRAG + '\n' + L_RP_FRAG
          );
      };
      m.needsUpdate = true;
      count++;
    });
    return count;
  };

  function addEnv(m, type) {
    var FX = XF.realismFX;
    if (!FX || !FX.registerEnv || m.userData.rlEnv) return;
    m.userData.rlEnv = type;
    if (type === 'glass' || type === 'water') {
      m.roughness = Math.min(Math.max(m.roughness === undefined ? 0.08 : m.roughness, 0.04), 0.12);
      if (type === 'water') m.roughness = Math.max(0.03, Math.min(m.roughness, 0.06));
    } else if (type === 'glassLite') {
      // 带贴图的幕墙：只保留轻微环境光，粗糙度不低于 0.3，避免整面楼像抹了油
      m.roughness = Math.max(m.roughness === undefined ? 0.4 : m.roughness, 0.3);
    }
    FX.registerEnv(m, ENV_I[type] || 1.0);
    RL.stats.env++;
  }

  // ---------- 跳过规则 ----------
  var SKIP_SUB = /^(interiors|home_lot|ocean|cloudsea|skydome|rl_clouds|streetLife|navPath|terrain|traffic)/i;
  var SKIP_NAME = /(^|[\s_])(car|bus|taxi|suv|van|truck|train|carriage|ship|flyer|boat|robot|npc|fang|cat|player|wheel|tire)([\s_]|$)/i;
  function inSkip(o, actorRoots) {
    var p = o, n = 0;
    while (p && n < 6) {
      if (p.name && SKIP_SUB.test(p.name)) return true;
      if (actorRoots && actorRoots.has(p)) return true;
      p = p.parent; n++;
    }
    var nm = (o.name || '') + (o.parent && o.parent.name ? ' ' + o.parent.name : '');
    if (SKIP_NAME.test(nm)) return true;
    return false;
  }
  function actorRootSet() {
    var set = new Set();
    try { if (XF.player && XF.player.actor && XF.player.actor.group) set.add(XF.player.actor.group); } catch (e) { }
    try {
      var all = XF.actors && XF.actors.npc && XF.actors.npc.all;
      if (all) for (var i = 0; i < all.length; i++) if (all[i] && all[i].group) set.add(all[i].group);
    } catch (e2) { }
    return set;
  }

  // ---------- 遍历升级 ----------
  var _wp0 = new THREE.Vector3(), _toneMap = new WeakMap();
  RL.upgrade = function (root) {
    if (!root || !root.traverse) return 0;
    RL.ensureInit();
    var actorRoots = actorRootSet();
    var count = 0, bs = null;
    root.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.material || Array.isArray(o.material)) return;
      var m = o.material;
      if (!m.isMeshStandardMaterial) return;
      var _tm = _toneMap.get(m);
      if (_tm) { o.material = _tm; return; }
      if (m.userData && m.userData.rlSeen) return;
      if (inSkip(o, actorRoots)) { RL.stats.skipped++; return; }
      // 发光体 / 半透明特效不贴纹理
      var em = m.emissive;
      if (em && (em.r + em.g + em.b) > 0.25 && (m.emissiveIntensity === undefined || m.emissiveIntensity > 0.45)) { RL.stats.skipped++; return; }
      var hadMap = !!m.map;
      var hint = nameChain(o);
      // R67：带贴图的立面（窗格/砖墙/铺装/招牌底）以前被整体跳过，结果墙砖完全平的。
      // 现在给它们注入「只改法线 + 粗糙起伏」的凹凸档：底色贴图分毫不动，但斜光下能看出砖缝起伏。
      if (hadMap) {
        var ht = classify(m, o, hint);
        m.userData.rlSeen = true;
        if (ht === 'glass' || ht === 'glazing') {
          // R69 去油：只有本来就是真镜面（原始 roughness<0.35）的贴图幕墙才给强反射；
          // 蓝灰贴图立面（砖/石/涂料）只给玻璃轻反射 + 法线起伏，不再整面变成油光镜面
          if ((m.roughness === undefined ? 0.8 : m.roughness) < 0.35 && (m.metalness || 0) < 0.5) addEnv(m, 'glass');
          else {
            addEnv(m, 'glassLite');
            if (m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) upgradeMaterial(m, 'glazing', { bumpOnly: true });
          }
        } else if (ht && ht !== 'water' && ht !== 'metal' &&
          m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) {
          upgradeMaterial(m, ht, { bumpOnly: true });
        }
        RL.stats.skipped++;
        return;
      }
      // 尺寸过小的零件不做纹理（按网格判断，不污染共享材质）
      try {
        var g = o.geometry;
        if (g) {
          if (!g.boundingSphere) g.computeBoundingSphere();
          bs = g.boundingSphere;
          if (bs && bs.radius < 0.45) return;
        }
      } catch (e0) { }
      m.userData.rlSeen = true;
      RL.stats.scanned++;
      // 天空王国（x≈6200 汉白玉城）：反照率接近纯白，直射 + ACES 下整体过曝发白、纹理被吃掉
      // → 仅对明亮材质克隆副本并压低反照率（不改共享原材质，不影响方岛/康岛其他白色材质）
      try {
        o.getWorldPosition(_wp0);
        if (_wp0.x > 4800 && _wp0.x < 7600 && !m.userData.rlTone) {
          var lum = m.color.r * 0.30 + m.color.g * 0.59 + m.color.b * 0.11;
          if (lum > 0.42) {
            var m2 = m.clone();
            m2.userData = Object.assign({}, m.userData);
            m2.color.multiplyScalar(0.66);
            m.userData.rlTone = true;
            _toneMap.set(m, m2);
            o.material = m2; m = m2;
            RL.stats.toned = (RL.stats.toned || 0) + 1;
          } else { m.userData.rlTone = true; }
        }
      } catch (eT) { }
      // 半透明：玻璃 / 水面 → 只加环境反射
      if (m.transparent && m.opacity < 0.93) {
        // 半透明只认真正的玻璃/水面：粗糙（>0.3）或非蓝青色的一律不挂环境反射
        var cH = m.color ? hexToHSL(origHex(m.color)) : null;
        var r0 = m.roughness === undefined ? 0.08 : m.roughness;
        if (cH && r0 <= 0.3 && cH.h > 0.42 && cH.h < 0.68) addEnv(m, (cH.s > 0.25 && cH.h > 0.45) ? 'water' : 'glass');
        return;
      }
      var type = classify(m, o, hint);
      if (hadMap && !type) type = 'plaster';
      if (!type) { RL.stats.skipped++; return; }
      if (type === 'glass') {
        // 不透明却被分类成玻璃：只有真正镜面（粗糙度极低）的才给反射；其余按哑光抹灰处理
        if ((m.roughness === undefined ? 0.8 : m.roughness) < 0.3) { addEnv(m, 'glass'); return; }
        type = 'plaster';
      } else if (type === 'water') {
        type = 'plaster';
      }
      if (upgradeMaterial(m, type)) {
        count++;
        if (type === 'glazing') addEnv(m, 'glassLite');
        else if (type === 'metal' && (m.roughness === undefined || m.roughness < 0.55)) addEnv(m, 'metal');
        // R69：删除 paving/stone/plaster 的低粗糙度 chrome 反射分支 —— 「抹油」观感的主要来源
      }
    });
    return count;
  };

  // 低频补扫：首帧之后才懒加载的模块（R23 科幻层、康岛玩法层等）新建的顶层对象
  RL.sweepNew = function () {
    var E = XF.engine, sc = E && E.scene;
    if (!sc || !RL._known) return;
    for (var i = 0; i < sc.children.length; i++) {
      var c = sc.children[i];
      if (!RL._known.has(c)) {
        RL._known.add(c);
        try { RL.upgrade(c); } catch (e) { }
        try { RL.upgradeLambert(c); } catch (e) { }
      }
    }
  };

  RL.tick = function (dt, elapsed) {
    var FX = XF.realismFX;
    if (FX && FX.update) FX.update(dt, elapsed);
    // R88：地面湿度跟随天气（clock.wet 下雨快升、雨停慢降）→ 湿面变深 + 粗糙度骤降 + 水洼镜面
    var cw = XF.clock && XF.clock.wet;
    RL.U.uWet.value = (cw > 0 ? cw : 0);
    RL.U.uWetTime.value += dt;
    // R93[E] 材质写实增强强度与实时太阳/天空色（干天也更新，供植被透射与掠射菲涅尔使用）
    var _rk = (XF.engine && XF.engine.settings && XF.engine.settings.realism) || 0;
    RL.U.uRPR.value = (_rk >= 2 ? 1.0 : (_rk === 1 ? 0.62 : 0)) *
      (XF.engine && XF.engine.settings && XF.engine.settings.realismMat === false ? 0 : 1);
    var _ssk = XF.sky && XF.sky.state;
    if (_ssk) {
      if (_ssk.sunDir) RL.U.uRPSunDir.value.copy(_ssk.sunDir);
      if (_ssk.sunColor) RL.U.uRPSunCol.value.copy(_ssk.sunColor).multiplyScalar(Math.min(1.2, Math.max(0.08, _ssk.sunIntensity === undefined ? 1 : _ssk.sunIntensity)));
      if (_ssk.fogColor) {
        var _xf = _ssk.fogColor, _xh = _ssk.horizonColor || _xf;
        RL.U.uRPSky.value.setRGB(
          (Math.pow(_xf.r, 2.2) * 0.55 + Math.pow(_xh.r, 2.2) * 0.45) * 0.42,
          (Math.pow(_xf.g, 2.2) * 0.55 + Math.pow(_xh.g, 2.2) * 0.45) * 0.46,
          (Math.pow(_xf.b, 2.2) * 0.55 + Math.pow(_xh.b, 2.2) * 0.45) * 0.52
        );
      }
    }
    if (RL.U.uWet.value > 0.001) {
      var sk = XF.sky && XF.sky.state;
      if (sk) {
        // R90：积水反射的天空色 = 地平线+天顶+雾色的合成（雨天偏亮银灰、夜里沉蓝、黄昏带暖），
        // 让水洼真的映出当天天色，而不是一坨死灰
        if (sk.fogColor) {
          // 注意：sky.state 的颜色是 sRGB 数值，而注入点 gl_FragColor 还是线性光（之后才 ACES + 编码），
          // 必须转到线性再乘反射率，否则水洼会反成一片纯白（R90 首测的「白斑像积雪」）
          var fc = sk.fogColor, hc = sk.horizonColor || fc, tc = sk.topColor || fc;
          var fr = Math.pow(fc.r, 2.2), fg = Math.pow(fc.g, 2.2), fb = Math.pow(fc.b, 2.2);
          var hr = Math.pow(hc.r, 2.2), hg = Math.pow(hc.g, 2.2), hb = Math.pow(hc.b, 2.2);
          var tr = Math.pow(tc.r, 2.2), tg = Math.pow(tc.g, 2.2), tb = Math.pow(tc.b, 2.2);
          RL.U.uWetSky.value.setRGB(
            (fr * 0.50 + hr * 0.36 + tr * 0.14) * 0.30,
            (fg * 0.50 + hg * 0.36 + tg * 0.14) * 0.35,
            (fb * 0.50 + hb * 0.36 + tb * 0.14) * 0.46
          );
        }
        var nightV = sk.night === undefined ? 0 : sk.night;
        if (nightV > 0.5 && XF.sky.domeMat) {
          // 夜里高光改由月光给出
          var mdir = XF.sky.domeMat.uniforms.uMoonDir.value;
          RL.U.uWetSunDir.value.copy(mdir);
          RL.U.uWetSunCol.value.setRGB(0.34, 0.40, 0.52).multiplyScalar(nightV * 0.85);
        } else {
          if (sk.sunDir) RL.U.uWetSunDir.value.copy(sk.sunDir);
          if (sk.sunColor) {
            var si = sk.sunIntensity === undefined ? 1 : sk.sunIntensity;
            RL.U.uWetSunCol.value.copy(sk.sunColor).multiplyScalar(Math.min(1.2, Math.max(0, si)) * 0.9);
          }
        }
      }
    }
    RL._n = (RL._n || 0) + 1;
    if (RL._n % 90 === 0) RL.sweepNew();
  };

  RL.applyQuality = function (q) {
    // R36：超高=3（三平面全开 + 材质增强档），高=2，中=1，低=0
    RL.U.uRLQ.value = q === 'ultra' ? 3 : (q === 'high' ? 2 : (q === 'medium' ? 1 : 0));
    var FX = XF.realismFX;
    if (FX && FX.clouds) FX.clouds.visible = q !== 'low';
  };
  RL.quality = function () { return XF.engine && XF.engine.quality; };

  RL.ensureInit = function () {
    if (RL._inited) return;
    var E = XF.engine;
    if (!E || !E.renderer || !E.scene) return;
    RL._inited = true;
    RL._known = new Set();
    for (var i = 0; i < E.scene.children.length; i++) RL._known.add(E.scene.children[i]);
    var aniso = 4; try { aniso = E.renderer.capabilities.getMaxAnisotropy(); } catch (e) { }
    try { if (XF.realismTex && XF.realismTex.build) XF.realismTex.build(aniso); } catch (e1) { console.warn('[realism] tex build failed', e1); }
    try { if (XF.realismFX && XF.realismFX.buildClouds) XF.realismFX.buildClouds(E.scene); } catch (e2) { console.warn('[realism] cloud build failed', e2); }
    RL.applyQuality(E.quality || 'high');
    E.register(function (dt, elapsed) { RL.tick(dt, elapsed); });
  };

  // ---------- 立面贴图升级：把 256px 低像素假窗立面重绘成 512px 写实窗格 ----------
  // 只替换 XF.world.mats.facade 的贴图绘制（保持相同 key/tone/seed 与平铺语义，墙体几何/UV 不动）。
  (function () {
    var WM = XF.world && XF.world.mats;
    if (!WM || !WM.facade || !U || !U.canvas) return;
    var PAL = {
      // 住宅（小说 65 章碧波苑「米色的外墙」）：米白/米黄为主，夹暖砖与浅青点缀
      residential: [[218, 208, 190], [204, 186, 160], [192, 150, 128], [186, 196, 198], [228, 216, 190], [160, 162, 152]],
      office: [[122, 150, 170], [96, 116, 132], [150, 166, 176], [108, 134, 128], [166, 160, 150], [80, 98, 116]],
      shop: [[196, 190, 180], [176, 122, 106], [140, 160, 150], [206, 196, 170], [120, 130, 140], [168, 150, 130]],
      old: [[180, 168, 148], [152, 142, 128], [162, 124, 106], [134, 138, 132], [192, 180, 152], [124, 114, 102]],
      school: [[226, 214, 190], [212, 198, 170], [236, 224, 204], [220, 206, 182]],
      hospital: [[232, 236, 238], [220, 228, 232], [238, 238, 234]],
      industrial: [[176, 180, 184], [150, 160, 166], [190, 178, 160], [140, 150, 158], [172, 140, 120], [160, 164, 158]],
      // blank（无风格填充楼）：近白冷灰 → 暖白米灰（52 章俯瞰「色彩斑斓的积木模型」的底色底蕴）
      blank: [[236, 232, 222], [228, 222, 210], [240, 234, 220], [224, 218, 206], [208, 204, 194], [232, 220, 200]]
    };
    var cache = {};
    function paintFacade(ctx, W, H, key, base, r) {
      var i, x, y, ww;
      ctx.fillStyle = 'rgb(' + base[0] + ',' + base[1] + ',' + base[2] + ')'; ctx.fillRect(0, 0, W, H);
      // 灰泥斑驳（低对比明暗块）
      for (i = 0; i < 26; i++) {
        x = r() * W; y = r() * H; var rw = 30 + r() * 90, rh = 20 + r() * 70;
        ctx.fillStyle = r() > 0.5 ? 'rgba(30,30,30,' + (0.02 + r() * 0.035) + ')' : 'rgba(255,255,255,' + (0.025 + r() * 0.04) + ')';
        ctx.fillRect(x - rw, y - rh, rw * 2, rh * 2);
      }
      // 竖向雨水流痕
      for (i = 0; i < 22; i++) {
        x = r() * W; ww = 2 + r() * 7;
        var g = ctx.createLinearGradient(0, 0, 0, H * (0.35 + r() * 0.45));
        g.addColorStop(0, 'rgba(35,35,35,' + (0.05 + r() * 0.06) + ')'); g.addColorStop(1, 'rgba(35,35,35,0)');
        ctx.fillStyle = g; ctx.fillRect(x, 0, ww, H);
      }
      // 细颗粒
      for (i = 0; i < 600; i++) { ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)'; ctx.fillRect(r() * W, r() * H, 1 + (r() > 0.7 ? 1 : 0), 1); }
      if (key === 'blank') {
        ctx.fillStyle = 'rgba(40,40,40,0.20)'; ctx.fillRect(0, H - 8, W, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(0, H - 10, W, 2);
        return;
      }
      if (key === 'office') {
        for (var gx = 0; gx < 3; gx++) for (var gy = 0; gy < 3; gy++) {
          var x0 = 16 + gx * 164, y0 = 20 + gy * 164, sz = 140;
          var l = 0.72 + r() * 0.38;
          var gr = ctx.createLinearGradient(x0, y0, x0 + sz, y0 + sz);
          gr.addColorStop(0, 'rgba(' + Math.floor(150 * l) + ',' + Math.floor(196 * l) + ',' + Math.floor(226 * l) + ',1)');
          gr.addColorStop(0.5, 'rgba(' + Math.floor(66 * l) + ',' + Math.floor(108 * l) + ',' + Math.floor(142 * l) + ',1)');
          gr.addColorStop(1, 'rgba(' + Math.floor(30 * l) + ',' + Math.floor(54 * l) + ',' + Math.floor(78 * l) + ',1)');
          ctx.fillStyle = gr; ctx.fillRect(x0, y0, sz, sz);
          ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, sz, sz); ctx.clip();
          ctx.fillStyle = 'rgba(240,250,255,0.20)';
          ctx.beginPath(); ctx.moveTo(x0 + sz * 0.15, y0); ctx.lineTo(x0 + sz * 0.42, y0); ctx.lineTo(x0 + sz * 0.05, y0 + sz); ctx.lineTo(x0 - sz * 0.2, y0 + sz); ctx.closePath(); ctx.fill();
          ctx.restore();
          ctx.strokeStyle = 'rgba(22,30,38,0.92)'; ctx.lineWidth = 8; ctx.strokeRect(x0, y0, sz, sz);
          ctx.strokeStyle = 'rgba(225,235,242,0.55)'; ctx.lineWidth = 2; ctx.strokeRect(x0 + 5, y0 + 5, sz - 10, sz - 10);
          ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x0 + 12, y0 + 12, 18, sz - 24);
        }
        ctx.fillStyle = 'rgba(40,40,40,0.25)'; ctx.fillRect(0, H - 10, W, 10);
        return;
      }
      // 单窗立面（每层一格）
      var margin = 60, winW = 184, winH = 216, wy = 104;
      var wx = margin + Math.floor(r() * 12);
      ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(wx - 14, wy - 18, winW + 28, 8);
      var fr = ctx.createLinearGradient(wx - 12, wy - 12, wx + winW + 12, wy + winH + 12);
      fr.addColorStop(0, '#f4f5f6'); fr.addColorStop(0.5, '#d5d8da'); fr.addColorStop(1, '#aeb3b7');
      ctx.fillStyle = fr; ctx.fillRect(wx - 12, wy - 12, winW + 24, winH + 24);
      ctx.strokeStyle = 'rgba(30,34,38,0.55)'; ctx.lineWidth = 2; ctx.strokeRect(wx - 12, wy - 12, winW + 24, winH + 24);
      ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, winW, winH); ctx.clip();
      var g2 = ctx.createLinearGradient(wx, wy, wx + winW * 0.7, wy + winH);
      var l2 = 0.82 + r() * 0.25;
      g2.addColorStop(0, 'rgb(' + Math.round(156 * l2) + ',' + Math.round(196 * l2) + ',' + Math.round(222 * l2) + ')');
      g2.addColorStop(0.45, 'rgb(' + Math.round(82 * l2) + ',' + Math.round(124 * l2) + ',' + Math.round(156 * l2) + ')');
      g2.addColorStop(1, 'rgb(' + Math.round(38 * l2) + ',' + Math.round(62 * l2) + ',' + Math.round(86 * l2) + ')');
      ctx.fillStyle = g2; ctx.fillRect(wx, wy, winW, winH);
      // 天空斜向反光条
      ctx.fillStyle = 'rgba(235,246,255,0.20)';
      ctx.beginPath(); ctx.moveTo(wx + winW * 0.10, wy); ctx.lineTo(wx + winW * 0.34, wy); ctx.lineTo(wx + winW * 0.08, wy + winH); ctx.lineTo(wx - winW * 0.10, wy + winH); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(235,246,255,0.12)';
      ctx.beginPath(); ctx.moveTo(wx + winW * 0.50, wy); ctx.lineTo(wx + winW * 0.60, wy); ctx.lineTo(wx + winW * 0.34, wy + winH); ctx.lineTo(wx + winW * 0.24, wy + winH); ctx.closePath(); ctx.fill();
      // 室内：窗帘 / 百叶 / 暖光
      var mood = r();
      if (mood < 0.55) {
        var cw = winW * (0.18 + r() * 0.16), cc = 215 + Math.floor(r() * 30);
        ctx.fillStyle = 'rgba(' + cc + ',' + (cc - 8) + ',' + (cc - 26) + ',0.88)';
        ctx.fillRect(wx, wy, cw, winH); ctx.fillRect(wx + winW - cw * 0.85, wy, cw * 0.85, winH);
        ctx.strokeStyle = 'rgba(80,70,55,0.25)'; ctx.lineWidth = 3;
        for (var fx2 = 10; fx2 < cw; fx2 += 14) { ctx.beginPath(); ctx.moveTo(wx + fx2, wy); ctx.lineTo(wx + fx2, wy + winH); ctx.stroke(); }
        for (var fx3 = 10; fx3 < cw * 0.85; fx3 += 14) { ctx.beginPath(); ctx.moveTo(wx + winW - fx3, wy); ctx.lineTo(wx + winW - fx3, wy + winH); ctx.stroke(); }
      } else if (mood < 0.78) {
        var bh = winH * (0.35 + r() * 0.4);
        ctx.fillStyle = 'rgba(238,236,228,0.78)'; ctx.fillRect(wx, wy, winW, bh);
        ctx.strokeStyle = 'rgba(70,70,70,0.30)'; ctx.lineWidth = 3;
        for (var by = wy + 12; by < wy + bh - 6; by += 14) { ctx.beginPath(); ctx.moveTo(wx, by); ctx.lineTo(wx + winW, by); ctx.stroke(); }
      } else if (mood < 0.9) {
        var wg = ctx.createRadialGradient(wx + winW * 0.5, wy + winH * 0.65, 4, wx + winW * 0.5, wy + winH * 0.65, winW * 0.6);
        wg.addColorStop(0, 'rgba(255,226,160,0.55)'); wg.addColorStop(1, 'rgba(255,220,150,0)');
        ctx.fillStyle = wg; ctx.fillRect(wx, wy, winW, winH);
      }
      // 玻璃内侧暗角
      var vg = ctx.createLinearGradient(0, wy, 0, wy + winH);
      vg.addColorStop(0, 'rgba(0,0,0,0.28)'); vg.addColorStop(0.14, 'rgba(0,0,0,0)'); vg.addColorStop(0.86, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = vg; ctx.fillRect(wx, wy, winW, winH);
      ctx.restore();
      // 中梃 + 横档（带投影）
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(wx + winW / 2 - 1, wy, 8, winH); ctx.fillRect(wx, wy + winH * 0.42 - 1, winW, 8);
      ctx.fillStyle = '#eef0f1'; ctx.fillRect(wx + winW / 2 - 4, wy, 8, winH); ctx.fillRect(wx, wy + winH * 0.42 - 4, winW, 8);
      // 窗台
      ctx.fillStyle = '#d9dcdd'; ctx.fillRect(wx - 18, wy + winH + 12, winW + 36, 10);
      ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(wx - 18, wy + winH + 22, winW + 36, 6);
      if (key === 'school') { ctx.fillStyle = 'rgba(200,80,70,.85)'; ctx.fillRect(0, 0, W, 24); }
      if (key === 'hospital') { ctx.fillStyle = 'rgba(70,170,140,.85)'; ctx.fillRect(0, 0, W, 24); }
      if (key === 'industrial') {
        for (var l3 = 0; l3 < 12; l3++) {
          ctx.fillStyle = 'rgba(40,46,52,0.22)'; ctx.fillRect(0, l3 * 44, W, 3);
          ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(0, l3 * 44 + 3, W, 3);
        }
      }
      ctx.fillStyle = 'rgba(40,40,40,0.22)'; ctx.fillRect(0, H - 8, W, 8);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, H - 10, W, 2);
    }
    WM.facade = function (key, tone, seed) {
      var cacheKey = key + '_' + tone + '_' + (seed || 0);
      if (cache[cacheKey]) return cache[cacheKey];
      var r = U.rng(700 + (seed || 0) + U.hash(cacheKey) % 9000);
      var pal = PAL[key] || [[200, 200, 200]];
      var base = pal[((tone || 0) % pal.length + pal.length) % pal.length];
      var c = U.canvas(512, 512, function (ctx) { paintFacade(ctx, 512, 512, key, base, r); });
      var tex = U.tex(c);
      try { tex.anisotropy = Math.min(8, (XF.engine && XF.engine.renderer && XF.engine.renderer.capabilities.getMaxAnisotropy()) || 4); } catch (e) { }
      cache[cacheKey] = tex;
      return tex;
    };
  })();

  // ---------- 入口：包装 fixColorSpace ----------
  if (U && U.fixColorSpace) {
    var origFix = U.fixColorSpace;
    U.fixColorSpace = function (root) {
      var r = origFix.apply(this, arguments);
      try { RL.upgrade(root || (XF.engine && XF.engine.scene)); } catch (e) { console.warn('[realism] upgrade failed', e); }
      try { RL.upgradeLambert(root || (XF.engine && XF.engine.scene)); } catch (e2) { }
      return r;
    };
  }
  // 扩展天空画质切换：引擎 setQuality → sky.applyQuality → 这里
  if (XF.sky && XF.sky.applyQuality) {
    var origAQ = XF.sky.applyQuality;
    XF.sky.applyQuality = function (q) {
      origAQ.apply(this, arguments);
      try { RL.applyQuality(q); } catch (e) { }
    };
  }
})();