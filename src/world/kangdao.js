/* kangdao.js —— 《小方趣生活2》第 51–65 章 · 康岛度假群岛 · 核心（R24）
 * 独立远景海域（中心 K.x/K.z，海面 y=K.SEA）。原创设定按原著：
 *   · 康岛没有任何居民区，只有度假酒店 / 别墅 / 游乐与旅游设施；
 *   · 全岛最大、最高的建筑是「康岛国际大酒店」（23 层，约 87m），其余建筑都不超过约 25m；
 *   · 群岛：康岛主岛（国际大酒店 / 中央花园泳池 / 酒店后街 / 私家沙滩码头 / 金沙海滩 / 游乐园 / 主岛缆车站）、
 *           中转枢纽、莲叶岛、温泉岛、极光穹顶（冰雪岛）、绿冠火山岛、绿坪、风味岛、欢乐岛、探险岛。
 * 本文件：材质、群岛地形/高度场/果冻海、通用建造与植被工具、地面查询（玩家 baseGround / HUD 用）。
 * 分工：kangdao_main.js 主岛建筑；kangdao_isl.js 其余各岛建筑；kangdao_int.js 室内；kangdao_play.js 玩法（src/game）。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  var N2 = U.noise2, FB = U.fbm;
  var PI = Math.PI, TAU = Math.PI * 2;

  var K = (XF.world.kangdao = {
    x: -8600, z: 2600, SEA: -0.55,
    isl: {}, order: [], readyFns: [], postFns: [], inited: false,
    bounds: { x0: -1420, x1: 920, z0: -840, z1: 800 },
    safe: null, _safeT: 0, _area: '', _visT: 0, _vis: null
  });

  // ============================================================
  // 材质（共享，便于 mergeStatic 合批）
  // ============================================================
  function std(col, o) {
    var p = { color: col, roughness: 0.86, metalness: 0.02 };
    if (o) for (var k in o) p[k] = o[k];
    return new THREE.MeshStandardMaterial(p);
  }
  var M = {
    white: std(0xf7f4ec), cream: std(0xefe6d2), sand: std(0xe7d3a8), stone: std(0xcfc8b8), stoneDark: std(0x8f8b82),
    stoneWarm: std(0xd8c4a2), wood: std(0xb88a58, { roughness: 0.8 }), woodDark: std(0x7b5636, { roughness: 0.8 }),
    teak: std(0xcf9e69, { roughness: 0.75 }), plank: std(0xd9b380, { roughness: 0.8 }),
    metal: std(0xc4ccd4, { metalness: 0.5, roughness: 0.45 }), steel: std(0x8b97a3, { metalness: 0.5, roughness: 0.5 }),
    steelDark: std(0x5a6570, { metalness: 0.45, roughness: 0.55 }),
    gold: std(0xd9b25f, { metalness: 0.7, roughness: 0.32 }), chrome: std(0xe3e8ec, { metalness: 0.8, roughness: 0.2 }),
    blue: std(0x3d8bd6), skyBlue: std(0x8fd0ee), iceBlue: std(0xbfdff2), teal: std(0x3fb8ad), roofBlue: std(0x5b9bd0),
    mint: std(0xa9e2d8), aqua: std(0x58c8cf), lagoon: std(0x3fc3d2),
    red: std(0xe0584c), redDark: std(0xb94a40), yellow: std(0xf3c34e), orange: std(0xf08a3c), pink: std(0xf08fb0),
    purple: std(0x9b7fd4), violet: std(0x6f5bb8),
    green: std(0x4f9a4a), greenDark: std(0x36773c), leaf: std(0x4c9f4e, { side: THREE.DoubleSide }),
    leaf2: std(0x67b357, { side: THREE.DoubleSide }), leafDark: std(0x2f7540, { side: THREE.DoubleSide }),
    trunk: std(0x9a7852), palmTrunk: std(0xa88a63), palmLeaf: std(0x3d9a56, { side: THREE.DoubleSide }),
    palmLeaf2: std(0x55b062, { side: THREE.DoubleSide }),
    rock: std(0x9d988c, { flatShading: true }), rockDark: std(0x6e6c66, { flatShading: true }),
    rockWarm: std(0xc2a57a, { flatShading: true }), rockVol: std(0x6d6259, { flatShading: true }),
    pathWhite: std(0xf2ede0), pathSlate: std(0x5f6773, { roughness: 0.9 }), carpet: std(0xb8564c),
    snow: std(0xf2f8ff, { roughness: 0.6 }), snowIce: std(0xcfeaff, { roughness: 0.25, metalness: 0.08 }),
    membrane: std(0xe9f1f6, { roughness: 0.35, metalness: 0.15 }),
    water: std(0x3fc7d8, { roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.84 }),
    waterMilky: std(0xd8f4f2, { roughness: 0.22, transparent: true, opacity: 0.9 }),
    waterCool: std(0x6fd8e8, { roughness: 0.15, transparent: true, opacity: 0.8 }),
    waterFlower: std(0xf4c7d8, { roughness: 0.2, transparent: true, opacity: 0.86 }),
    glass: XF.world.glass.mat('pane'),
    glassDark: XF.world.glass.mat('pane'),
    glassWarm: XF.world.glass.mat('tint'),
    neonCyan: new THREE.MeshBasicMaterial({ color: 0x6fe8ff }), neonPink: new THREE.MeshBasicMaterial({ color: 0xff6fb5 }),
    neonWarm: new THREE.MeshBasicMaterial({ color: 0xffd98a }), neonGreen: new THREE.MeshBasicMaterial({ color: 0x8bffa8 }),
    neonBlue: new THREE.MeshBasicMaterial({ color: 0x4592ff }), lamp: new THREE.MeshBasicMaterial({ color: 0xfff2c4 }),
    lampWarm: new THREE.MeshBasicMaterial({ color: 0xffc477 }), dark: std(0x2b3440), black: std(0x1d2228),
    steam: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false })
  };
  K.M = M;

  // ============================================================
  // 基础几何工具（y = 底面高程，最常用约定）
  // ============================================================
  function mk(parent, geo, mat, x, y, z, ry) {
    var m = new THREE.Mesh(geo, mat);
    if (x !== undefined) m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }
  function box(parent, w, h, d, x, y, z, mat, ry) { return mk(parent, new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, ry); }
  function cyl(parent, rt, rb, h, x, y, z, mat, seg) { return mk(parent, new THREE.CylinderGeometry(rt, rb, h, seg || 14), mat, x, y + h / 2, z); }
  function cone(parent, r, h, x, y, z, mat, seg) { return mk(parent, new THREE.ConeGeometry(r, h, seg || 10), mat, x, y + h / 2, z); }
  function sph(parent, r, x, y, z, mat, ws, hs) { return mk(parent, new THREE.SphereGeometry(r, ws || 14, hs || 10), mat, x, y, z); }
  function dome(parent, rx, h, rz, x, y, z, mat, seg) {
    var m = mk(parent, new THREE.SphereGeometry(1, seg || 36, 14, 0, TAU, 0, PI / 2), mat, x, y, z);
    m.scale.set(rx, h, rz); return m;
  }
  function dodec(parent, r, x, y, z, mat, ry) { return mk(parent, new THREE.DodecahedronGeometry(r, 0), mat, x, y + r * 0.55, z, ry); }
  function torusY(parent, r, tube, x, y, z, mat, seg) { var m = mk(parent, new THREE.TorusGeometry(r, tube, 8, seg || 28), mat, x, y, z); m.rotation.x = PI / 2; return m; }
  K.mk = mk; K.box = box; K.cyl = cyl; K.cone = cone; K.sph = sph; K.dome = dome; K.dodec = dodec; K.torusY = torusY;

  // 招牌 / 文字牌（不参与合批）
  K.sign = function (parent, text, x, y, z, ry, w, h, o) {
    o = o || {};
    var tex = XF.world.mats.textTexture(text, {
      w: o.tw || 512, h: o.th || 128, bg: o.bg || '#123a4a', fg: o.fg || '#ffffff', size: o.size || 64,
      border: o.border !== false, borderColor: o.borderColor || 'rgba(255,255,255,0.75)', bgGrad: o.bgGrad, glow: o.glow
    });
    // R94：默认仍双面；o.two=true 时改成正/背两块单面牌（两面都是正字，背面不再镜像反字）
    var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.alpha, side: o.two ? THREE.FrontSide : THREE.DoubleSide, toneMapped: false });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.userData.noMerge = true;
    parent.add(m);
    if (o.two) {
      var mat2 = new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.alpha, side: THREE.FrontSide, toneMapped: false });
      var m2 = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat2);
      var a = ry || 0, off = o.backOff === undefined ? 0.04 : o.backOff;
      m2.position.set(x - Math.sin(a) * off, y, z - Math.cos(a) * off); m2.rotation.y = a + Math.PI; m2.userData.noMerge = true;
      parent.add(m2);
    }
    return m;
  };
  function noMerge(o) { o.traverse(function (c) { c.userData.noMerge = true; }); return o; }
  K.noMerge = noMerge;

  // 贴地飘带（步道/车道）：pts = [[lx, lz], ...] 局部坐标；自动贴合地形高度
  // R89：顺带把飘带中心线登记到 K._paved（世界坐标圆），草叶系统据此避开所有步道。
  K._paved = [];
  K._pavedBox = [];
  K.pavedBox = function (lx, lz, w, d) {
    if (K._pavedBox.length < 400) K._pavedBox.push({ x0: K.x + lx - w / 2 - 0.4, x1: K.x + lx + w / 2 + 0.4, z0: K.z + lz - d / 2 - 0.4, z1: K.z + lz + d / 2 + 0.4 });
  };
  K.ribbon = function (parent, pts, width, mat, yOff, opts) {
    opts = opts || {};
    var curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); }));
    var n = opts.segs || Math.max(16, Math.round(curve.getLength() / 4));
    var pos = [], idx = [], uv = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, p = curve.getPoint(t), tg = curve.getTangent(t);
      var nx = -tg.z, nz = tg.x, l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      var w = typeof width === 'function' ? width(t) : width;
      if ((i % 2 === 0) && K._paved.length < 12000) K._paved.push({ x: K.x + p.x, z: K.z + p.z, r: w / 2 + 0.55 });
      var ax = p.x + nx * w / 2, az = p.z + nz * w / 2, bx = p.x - nx * w / 2, bz = p.z - nz * w / 2;
      var ay = K.groundLocal(ax, az), by = K.groundLocal(bx, bz);
      if (ay === null || ay < 0) ay = opts.flat !== undefined ? opts.flat : 0;
      if (by === null || by < 0) by = opts.flat !== undefined ? opts.flat : 0;
      pos.push(ax, ay + yOff, az, bx, by + yOff, bz);
      uv.push(0, i * 0.5, 1, i * 0.5);
      if (i < n) { var a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    var m2 = mat.clone(); m2.side = THREE.DoubleSide;
    var m = new THREE.Mesh(g, m2); m.receiveShadow = true; m.userData.noMerge = true; parent.add(m); return m;
  };

  // 便捷：局部坐标 -> 世界坐标
  K.wx = function (lx) { return K.x + lx; };
  K.wz = function (lz) { return K.z + lz; };
  K.collBox = function (lx, lz, w, d, y0, y1, tag) { if (XF.world.addBox) XF.world.addBox(K.x + lx, K.z + lz, w, d, y0, y1, tag || 'kd'); };
  K.collCircle = function (lx, lz, r, y0, y1, tag) { if (XF.world.addCircle) XF.world.addCircle(K.x + lx, K.z + lz, r, y0, y1, tag || 'kd'); };
  K.collObb = function (lx, lz, w, d, rot, y0, y1, tag) { if (XF.world.addObb) XF.world.addObb(K.x + lx, K.z + lz, w, d, rot, y0, y1, tag || 'kd'); };

  // ============================================================
  // 群岛定义 & 高度场
  // ============================================================
  var C = new THREE.Color(), C2 = new THREE.Color();
  function colGrass(a, b, edge) {
    return function (isl, lx, lz, h, rn, c) {
      var n = N2(lx * 0.03 + 11.3, lz * 0.03 + 4.7);
      c.setHex(a).lerp(C2.setHex(b), n);
      var e = U.smooth((rn - 0.9) / 0.1);
      if (edge && e > 0) c.lerp(C2.setHex(edge), e * 0.85);
    };
  }
  function edgeOf(isl, a) {
    return 1 + (isl.e1 || 0) * Math.sin(a * (isl.n1 || 3) + (isl.q1 || 0)) + (isl.e2 || 0) * Math.sin(a * (isl.n2 || 5) + (isl.q2 || 0)) + (isl.e3 || 0) * Math.sin(a * (isl.n3 || 8) + (isl.q3 || 0));
  }
  K.edgeOf = edgeOf;
  function normR(isl, lx, lz) {
    var a = Math.atan2(lz, lx);
    return Math.sqrt((lx / isl.rx) * (lx / isl.rx) + (lz / isl.rz) * (lz / isl.rz)) / edgeOf(isl, a);
  }
  K.normR = normR;

  function defIsl(id, cx, cz, rx, rz, o) {
    var isl = {
      id: id, cx: cx, cz: cz, rx: rx, rz: rz, e1: 0.04, n1: 3, q1: 0.6, e2: 0.03, n2: 5, q2: 1.3, e3: 0.015, n3: 8, q3: 2.1,
      h: function () { return 0.4; }, color: colGrass(0x5da54b, 0x4a9443, 0xe6d3a6), flats: []
    };
    if (o) for (var k in o) isl[k] = o[k];
    K.isl[id] = isl; K.order.push(id); return isl;
  }

  // ---- 康岛主岛（r 460×330，略不规则）----
  defIsl('main', 0, 0, 460, 330, {
    e1: 0.05, n1: 3, q1: 0.55, e2: 0.035, n2: 5, q2: 1.75, e3: 0.02, n3: 8, q3: 0.4, segA: 112, segR: 24,
    h: function (isl, lx, lz, rn) {
      var d = Math.hypot(lx + 40, lz + 125);
      var hill = 1 - U.smooth((d - 66) / 38);                    // 酒店缓坡台地：d≤66 → 2.6m，d≥104 → 0
      var base = 0.35 + (FB(N2, lx * 0.011 + 3.1, lz * 0.011 + 7.7, 3) - 0.45) * 1.4 * (1 - hill);
      return Math.max(0, base * (1 - hill * 0.75)) + hill * 2.6;
    },
    flats: [
      [-30, -15, 50, 78, 1.0],     // 中央花园·泳池平台
      [290, 42, 150, 192, 0.3],    // 游乐园铺地
      [46, -22, 20, 36, 0.7],      // 主岛缆车站
      [175, 262, 108, 150, 0.32],  // 金沙海滩
      [-150, 286, 15, 28, 0.35]    // 私家迷你码头
    ],
    color: function (isl, lx, lz, h, rn, c) {
      // 三尺度噪声叠加：单一低频噪声在稀疏网格上会呈规则棋盘格，像瓷砖不像草
      var n = N2(lx * 0.028 + 11.3, lz * 0.028 + 4.7) * 0.55
            + N2(lx * 0.11 + 3.7, lz * 0.11 + 9.1) * 0.30
            + N2(lx * 0.37 + 7.2, lz * 0.37 + 1.9) * 0.15;
      c.setHex(0x5da54b).lerp(C2.setHex(0x4a9443), n);
      if (h > 2.3) c.lerp(C2.setHex(0x6cb55a), 0.45);
      var sandT = U.smooth((lz - 222) / 40);
      if (lx < -60 && lz > 240) sandT = Math.max(sandT, U.smooth((lz - 240) / 20) * 0.95);
      sandT = Math.max(sandT, U.smooth((rn - 0.925) / 0.05) * 0.9);
      c.lerp(C2.setHex(0xebd8aa), U.clamp(sandT, 0, 1));
    }
  });

  // 核心 4 岛 + 外岛整体拉近（与主岛之间只留 25～50m 的果冻海海峡）
  // ---- 中转枢纽（巨型海上平台城市：圆角矩形，甲板 1.8m）----
  defIsl('hub', -1000, 140, 150, 110, {
    noMesh: true, h: function () { return 1.8; }, flats: [],
    color: function (isl, lx, lz, h, rn, c) { c.setHex(0x8e9aa6); }
  });
  K.HUB = { x: -1000, z: 140, hw: 150, hd: 110, deck: 1.8 };

  // ---- 莲叶岛（缆车换乘站）----
  defIsl('lotus', -505, 165, 58, 56, {
    e1: 0.08, n1: 2, q1: 2.5, e2: 0.05, n2: 4, q2: 0.7, e3: 0.03, n3: 6, q3: 0.1, segA: 56, segR: 12,
    h: function () { return 0.5; }, flats: [[0, 0, 50, 62, 0.5]],
    color: colGrass(0x6cb457, 0x59a54d, 0xe6d3a6)
  });

  // ---- 温泉岛（植被茂密低地 + 绿荫温泉区 + 水上乐园）----
  defIsl('hotspring', -290, -460, 165, 140, {
    e1: 0.05, n1: 3, q1: 1.2, e2: 0.035, n2: 5, q2: 0.3, e3: 0.02, n3: 8, q3: 1.9, segA: 80, segR: 18,
    h: function (isl, lx, lz, rn) {
      var n = FB(N2, lx * 0.018 + 1.3, lz * 0.018 + 5.9, 3);
      return 1.4 + n * 3.6 + Math.sin(lx * 0.045 + 0.6) * 0.7;
    },
    flats: [
      [0, 96, 16, 32, 1.0], [0, 66, 13, 25, 2.2], [26, 64, 11, 21, 2.2],
      [-45, 0, 12, 22, 2.6], [-15, -15, 11, 20, 3.0], [15, -5, 11, 20, 2.6], [42, 8, 11, 20, 2.8],
      [5, 25, 17, 28, 2.4], [-30, 30, 12, 22, 2.2], [-95, 40, 46, 66, 1.2]
    ],
    color: function (isl, lx, lz, h, rn, c) {
      var n = FB(N2, lx * 0.04 + 3.3, lz * 0.04 + 8.1, 2);
      c.setHex(0x3f8f47).lerp(C2.setHex(0x57a251), n);
      if (h > 3.4) c.lerp(C2.setHex(0x6fb05e), 0.4);
      c.lerp(C2.setHex(0xd9cfae), U.smooth((rn - 0.9) / 0.1) * 0.85);
    }
  });

  // ---- 极光穹顶 / 冰雪岛（整岛室内滑雪场 + 商场基座）----
  defIsl('aurora', 50, -480, 160, 115, {
    e1: 0.04, n1: 3, q1: 2.1, e2: 0.025, n2: 4, q2: 0.4, e3: 0.015, n3: 7, q3: 1.2, segA: 72, segR: 16,
    h: function (isl, lx, lz) { return 0.5 + (N2(lx * 0.02 + 4, lz * 0.02 + 9) - 0.5) * 0.5; },
    flats: [[120, 70, 8, 18, 0.6], [0, 0, 150, 175, 0.5]],
    color: function (isl, lx, lz, h, rn, c) {
      var n = FB(N2, lx * 0.03 + 6.1, lz * 0.03 + 2.7, 2);
      c.setHex(0xe6eff6).lerp(C2.setHex(0xbcd9e8), n);
      if (rn > 0.86) c.lerp(C2.setHex(0x8fa9b6), U.smooth((rn - 0.86) / 0.08) * 0.7);
    }
  });

  // ---- 绿冠火山岛（独立圆润绿色休眠火山，唯一允许游客靠近火山口的岛）----
  defIsl('volcano', 480, -440, 235, 215, {
    e1: 0.035, n1: 3, q1: 0.5, e2: 0.02, n2: 5, q2: 2.3, e3: 0.012, n3: 8, q3: 0.8, segA: 96, segR: 26,
    h: function (isl, lx, lz, rn) {
      var rim = 0.235, top = 64, h;
      if (rn < rim) { var u = rn / rim; h = top - 13 * Math.pow(1 - u, 1.5); }
      else { var t = (rn - rim) / (1 - rim); h = top * Math.pow(1 - t, 1.32); }
      var nz = (FB(N2, lx * 0.016 + 8.2, lz * 0.016 + 3.4, 3) - 0.48) * 5.0 * (rn > rim ? 1 : 0.12);
      return Math.max(0, h + nz);
    },
    flats: [
      [-95, 85, 28, 48, 30],     // 火山观测站兼游客中心台地
      [10, 50, 6.5, 13, 63.2],   // 火山口南缘观景台
      [75, 65, 18, 32, 41.5],    // 天然温泉区
      [92, 70, 7, 16, 39.5]      // 温泉源头
    ],
    color: function (isl, lx, lz, h, rn, c) {
      var n = N2(lx * 0.05 + 2.1, lz * 0.05 + 9.4);
      if (h < 22) c.setHex(0x4a9a4c).lerp(C2.setHex(0x3c8146), n);
      else if (h < 46) c.setHex(0x6a9a55).lerp(C2.setHex(0x8a9a5e), (h - 22) / 24 * 0.8);
      else c.setHex(0x8a8478).lerp(C2.setHex(0x6f675d), n);
      if (rn < 0.25) c.lerp(C2.setHex(0xa8977f), 0.5 * (1 - rn / 0.25) + 0.2);
      if (h > 52 && rn < 0.32) c.lerp(C2.setHex(0xd9a15a), Math.max(0, n - 0.6) * 1.6);
    }
  });

  // ---- 绿坪（平缓小草岛：及膝深青草 + 白黄小野花）----
  defIsl('green', -420, 310, 88, 78, {
    e1: 0.05, n1: 3, q1: 1.4, e2: 0.03, n2: 5, q2: 0.6, e3: 0.02, n3: 9, q3: 2.2, segA: 52, segR: 12,
    h: function (isl, lx, lz) { return 0.45 + (FB(N2, lx * 0.03 + 2.2, lz * 0.03 + 6.1, 2) - 0.45) * 0.8; },
    flats: [[0, 50, 9, 18, 0.6]],
    color: function (isl, lx, lz, h, rn, c) {
      var n = N2(lx * 0.045 + 1.1, lz * 0.045 + 7.3);
      c.setHex(0x66b44e).lerp(C2.setHex(0x7cc05a), n);
      if (n > 0.86) c.setHex(0xf3f1d6); else if (n < 0.09) c.setHex(0xf1d76a);
      c.lerp(C2.setHex(0xcfc7a0), U.smooth((rn - 0.92) / 0.08) * 0.8);
    }
  });

  // ---- 风味岛（美食岛：深色石板步行街 + 摊档 + 观景平台 + 夜市）----
  defIsl('food', 40, 440, 120, 78, {
    e1: 0.06, n1: 2, q1: 0.5, e2: 0.04, n2: 4, q2: 1.9, e3: 0.02, n3: 7, q3: 0.3, segA: 60, segR: 12,
    h: function () { return 0.45; }, flats: [[-5, -10, 40, 74, 0.45]],
    color: function (isl, lx, lz, h, rn, c) {
      var n = N2(lx * 0.04 + 3.4, lz * 0.04 + 2.2);
      c.setHex(0x62ab50).lerp(C2.setHex(0x7ab55e), n);
      c.lerp(C2.setHex(0xead7a9), U.smooth((rn - 0.82) / 0.14) * 0.9);
    }
  });

  // ---- 欢乐岛（方琪叫它"滑滑梯岛"：彩色水上乐园）----
  defIsl('happy', 470, 310, 125, 110, {
    e1: 0.05, n1: 3, q1: 0.2, e2: 0.03, n2: 4, q2: 1.1, e3: 0.015, n3: 7, q3: 2.0, segA: 64, segR: 14,
    h: function (isl, lx, lz) { return 0.5 + (N2(lx * 0.025 + 7, lz * 0.025 + 1) - 0.5) * 0.3; },
    flats: [[0, 6, 56, 82, 0.5], [-100, -62, 12, 24, 0.55], [58, 38, 24, 42, 0.55], [-38, -28, 20, 30, 0.55]],
    color: function (isl, lx, lz, h, rn, c) {
      var n = N2(lx * 0.035 + 5.5, lz * 0.035 + 1.1);
      c.setHex(0x6ab656).lerp(C2.setHex(0x83c063), n);
      var pool = U.smooth((Math.hypot(lx, lz - 6) - 52) / 26);
      c.lerp(C2.setHex(0xefe2bd), pool * 0.85);
      c.lerp(C2.setHex(0xeedcb0), U.smooth((rn - 0.88) / 0.1) * 0.85);
    }
  });

  // ---- 探险岛（茂密植被、高空索道、树屋）----
  defIsl('explore', 610, -115, 135, 115, {
    e1: 0.07, n1: 3, q1: 1.0, e2: 0.045, n2: 5, q2: 0.2, e3: 0.025, n3: 8, q3: 1.7, segA: 68, segR: 16,
    h: function (isl, lx, lz, rn) {
      var n = FB(N2, lx * 0.02 + 5.2, lz * 0.02 + 8.8, 3);
      return 1.0 + n * 7.5 * (1 - U.smooth((rn - 0.8) / 0.2));
    },
    flats: [[-100, 10, 12, 24, 1.0], [-45, -30, 11, 21, 4.0], [50, 35, 11, 21, 3.5]],
    color: function (isl, lx, lz, h, rn, c) {
      var n = N2(lx * 0.04 + 8.8, lz * 0.04 + 2.6);
      c.setHex(0x357a3e).lerp(C2.setHex(0x4b8f47), n);
      c.lerp(C2.setHex(0xcbbd92), U.smooth((rn - 0.88) / 0.1) * 0.8);
    }
  });

  // ---- 高度场 ----
  function terrainH(isl, lx, lz, rn) {
    var h = isl.h(isl, lx, lz, rn), i, f;
    if (isl.flats) {
      for (i = 0; i < isl.flats.length; i++) {
        f = isl.flats[i];
        var dx = lx - f[0], dz = lz - f[1], d = Math.sqrt(dx * dx + dz * dz);
        if (d < f[3]) {
          var k = f[2] >= f[3] ? (d <= f[2] ? 1 : 0) : (1 - U.smooth((d - f[2]) / (f[3] - f[2])));
          h = h * (1 - k) + f[4] * k;
        }
      }
    }
    if (rn > 0.93) h *= U.clamp((1 - rn) / 0.07, 0, 1);
    return Math.max(h, 0);
  }
  K.terrainH = terrainH;

  // 可行走的栈桥/平台（海面上的木板桥、缆车站台）
  K.walkDecks = [
    { x0: -153.2, x1: -146.8, z0: 289, z1: 343, y: 0.55 },   // 酒店私家码头栈桥
    { x0: 19.2, x1: 24.8, z0: 313, z1: 367, y: 0.55 },       // 观光游轮栈桥
    { x0: 26.6, x1: 33.4, z0: 333, z1: 370, y: 0.55 }        // 风味岛木码头（岛已拉近主岛南岸）
  ];
  // 室外地面高度（K 局部坐标）；海面上返回 null
  K.groundLocal = function (lx, lz) {
    var WD = K.walkDecks;
    if (WD) for (var wi = 0; wi < WD.length; wi++) { var wd = WD[wi]; if (lx > wd.x0 && lx < wd.x1 && lz > wd.z0 && lz < wd.z1) return wd.y; }
    var H = K.HUB;
    if (Math.abs(lx - H.x) < H.hw && Math.abs(lz - H.z) < H.hd) return H.deck;
    for (var i = 0; i < K.order.length; i++) {
      var isl = K.isl[K.order[i]];
      if (isl.id === 'hub') continue;
      // 粗筛
      if (Math.abs(lx - isl.cx) > isl.rx * 1.25 || Math.abs(lz - isl.cz) > isl.rz * 1.25) continue;
      var rn = normR(isl, lx - isl.cx, lz - isl.cz);
      if (rn <= 1) return terrainH(isl, lx - isl.cx, lz - isl.cz, rn);
    }
    return null;
  };
  // 室外地面高度（局部坐标，海上按 0 兜底 —— 给建造/植被用）
  K.gy = function (lx, lz) { var h = K.groundLocal(lx, lz); return h === null ? 0 : h; };
  K.islAt = function (lx, lz) {
    var H = K.HUB;
    if (Math.abs(lx - H.x) < H.hw && Math.abs(lz - H.z) < H.hd) return K.isl.hub;
    for (var i = 0; i < K.order.length; i++) {
      var isl = K.isl[K.order[i]]; if (isl.id === 'hub') continue;
      if (Math.abs(lx - isl.cx) > isl.rx * 1.25 || Math.abs(lz - isl.cz) > isl.rz * 1.25) continue;
      if (normR(isl, lx - isl.cx, lz - isl.cz) <= 1) return isl;
    }
    return null;
  };
  K.onLand = function (lx, lz, margin) {
    var isl = K.islAt(lx, lz); if (!isl) return false;
    if (isl.id === 'hub') return true;
    return normR(isl, lx - isl.cx, lz - isl.cz) <= (margin || 0.95);
  };

  // 玩家 baseGround 入口：世界坐标 → 高度 / null（不在康岛包围盒）
  K.floorAt = function (wx, wz) {
    var lx = wx - K.x, lz = wz - K.z, b = K.bounds;
    if (lx < b.x0 || lx > b.x1 || lz < b.z0 || lz > b.z1) return null;
    var h = K.groundLocal(lx, lz);
    return h === null ? -99 : h;
  };
  K.contains = function (wx, wz) {
    var lx = wx - K.x, lz = wz - K.z, b = K.bounds;
    return lx >= b.x0 && lx <= b.x1 && lz >= b.z0 && lz <= b.z1;
  };

  // ============================================================
  // 区域名 & 介绍
  // ============================================================
  var AREA = {
    hotel: ['康岛 · 康岛国际大酒店', '全岛最大最高的白色酒店，香槟金电梯、大理石挑高大堂，23 层云端客房'],
    pool: ['康岛 · 中央花园泳池', '酒店前的中央花园：花园泳池、儿童浅水池与无边泳池'],
    back: ['康岛 · 酒店后街', '酒店后头的一条小街，本地大排档「老陈记猪脚饭」就在这里'],
    dock: ['康岛 · 私家码头', '酒店专用迷你码头：天蓝色、白顶棚的接驳船开往风味岛'],
    beach: ['康岛 · 金沙海滩', '金色沙滩、果冻海、珊瑚礁浮潜、沙滩车和观光游轮'],
    park: ['康岛 · 康岛大马戏团', '酒店后花园穿过去约 800 米的游乐园：摩天轮、过山车、旋转木马……'],
    station: ['康岛 · 主岛缆车站', '「环岛观光线」缆车的终点，从莲叶岛沿主岛海岸线一路过来'],
    main: ['康岛主岛', '高端静谧的康复度假岛：大片绿地花园与淡蓝色低层建筑群，没有居民区'],
    hub: ['康岛 · 中转枢纽 · 康岛站', '真空管道列车「信天翁号」（信天翁航道 30km）从方岛直达的跨海枢纽：高架站台、候车大厅、停车场与员工通道都在这里'],
    lotus: ['康岛 · 莲叶岛', '莲叶国际换乘港：西兰公国式海上大平台，悉尼歌剧院式贝壳屋顶，机场型换乘大厅与联外缆车塔台'],
    hotspring: ['康岛 · 温泉岛', '绿荫温泉区：清心池 42℃、活络池 40℃、美肌池 38℃、花香池 37℃、清凉池 30℃'],
    aurora: ['康岛 · 极光穹顶', '整座岛是巨大的室内滑雪场：三公里雪道、80 米落差，从酒店 3F 坐缆车约 15 分钟'],
    volcano: ['康岛 · 绿冠火山岛', '唯一允许游客靠近火山口的岛：火山博物馆、观测步道、天然温泉区与温泉源头'],
    green: ['康岛 · 绿坪', '及膝深的茂密青草与白黄小野花，可以铺野餐垫、搭帐篷露营'],
    food: ['康岛 · 风味岛', '木码头与深色石板步行街：火焰豪斯烤鱿鱼、糖罐子椰奶冻、浪花冰室彩虹冰沙……'],
    happy: ['康岛 · 欢乐岛', '方琪叫它"滑滑梯岛"：彩色滑梯与充气戏水设施的水上乐园'],
    explore: ['康岛 · 探险岛', '茂密植被、高空索道与树屋']
  };
  K.AREA = AREA;

  K.areaKey = function (lx, lz) {
    var H = K.HUB;
    if (Math.abs(lx - H.x) < H.hw && Math.abs(lz - H.z) < H.hd) return 'hub';
    var isl = K.islAt(lx, lz);
    if (!isl) return 'sea';
    if (isl.id === 'main') {
      if (lx > 132 && lx < 452 && lz > -128 && lz < 215) return 'park';
      if (lx > 14 && lx < 80 && lz > -52 && lz < 8) return 'station';
      if (lz > 226 && lx > -30 && lx < 280) return 'beach';
      if (lx <= -30 && lz > 266) return 'dock';
      if (lx > -104 && lx < 34 && lz > -168 && lz < -142) return 'back';
      if (lx > -116 && lx < 46 && lz > -142 && lz < 44) return 'pool';
      if (lx > -96 && lx < 16 && lz > -148 && lz < -82) return 'hotel';
      return 'main';
    }
    return isl.id;
  };
  K.areaName = function (wx, wy, wz) {
    var k = K.areaKey(wx - K.x, wz - K.z);
    return (AREA[k] || AREA.main)[0];
  };
  K.areaIntro = function (wx, wz) {
    var k = K.areaKey(wx - K.x, wz - K.z);
    return AREA[k] || null;
  };

  // ============================================================
  // 地形网格（顶点色，每岛 1 个 mesh）
  // ============================================================
  K.buildIslandMesh = function (parent, isl) {
    var NA = isl.segA || 88, NR = isl.segR || 22;
    var pos = [], col = [], uv = [], idx = [];
    for (var i = 0; i <= NR; i++) {
      var f = i / NR;
      var rr = f <= 0.9 ? f / 0.9 : 1 + (f - 0.9) * 3.2;   // 0.9 处到岸线 rn=1，之后是没入海底的裙边
      for (var j = 0; j <= NA; j++) {
        var a = j / NA * TAU;
        var e = edgeOf(isl, a);
        var lx = Math.cos(a) * isl.rx * e * rr, lz = Math.sin(a) * isl.rz * e * rr;
        var h;
        if (rr <= 1) h = terrainH(isl, lx, lz, rr);
        else h = -0.5 - (rr - 1) * 9.0;
        pos.push(lx + isl.cx, h, lz + isl.cz);
        if (rr <= 1) isl.color(isl, lx, lz, h, rr, C);
        else C.setHex(0xcfc79a).lerp(C2.setHex(0x53cfc4), Math.min(1, (rr - 1) * 2.4));
        col.push(C.r, C.g, C.b);
        uv.push(lx * 0.05, lz * 0.05);
      }
    }
    for (var i2 = 0; i2 < NR; i2++) for (var j2 = 0; j2 < NA; j2++) {
      var A = i2 * (NA + 1) + j2, B = A + 1, Cc = A + (NA + 1), D2 = Cc + 1;
      idx.push(A, B, Cc, B, D2, Cc);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    var mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0.0 });
    var m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; m.castShadow = false;
    m.name = 'kd_terrain_' + isl.id;
    parent.add(m); return m;
  };

  // ============================================================
  // 果冻海（专用海面 shader：浅滩青绿 → 深蓝，岸边浪花带）
  // ============================================================
  K.buildSea = function (root) {
    var islVec = [];
    K.order.forEach(function (id) {
      var isl = K.isl[id];
      if (id === 'hub') islVec.push(new THREE.Vector4(isl.cx, isl.cz, 150, 110));
      else islVec.push(new THREE.Vector4(isl.cx, isl.cz, isl.rx * 1.03, isl.rz * 1.03));
    });
    while (islVec.length < 14) islVec.push(new THREE.Vector4(0, 0, 0, 0));
    var geo = new THREE.PlaneGeometry(4400, 3900, 1, 1);
    geo.rotateX(-PI / 2);
    geo.translate(-260, 0, -20);
    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIsl: { value: islVec },
        // 果冻海配色（对齐小说封面）：浅青碧透明、能看见浅滩的蒂芙尼蓝 → 远处的薄荷色海天
        uDeep: { value: new THREE.Vector3(0.055, 0.62, 0.72) },
        uLagoon: { value: new THREE.Vector3(0.13, 0.80, 0.80) },
        uShallow: { value: new THREE.Vector3(0.56, 0.94, 0.86) },
        uFoam: { value: new THREE.Vector3(0.93, 0.99, 0.98) },
        uHorizon: { value: new THREE.Vector3(0.78, 0.94, 0.94) }
      },
      vertexShader: 'varying vec2 vP;\nvoid main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform float uTime; uniform vec4 uIsl[14]; uniform vec3 uDeep; uniform vec3 uLagoon; uniform vec3 uShallow; uniform vec3 uFoam; uniform vec3 uHorizon;',
        'varying vec2 vP;',
        'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'void main(){',
        '  vec2 p = vP;',
        '  float dmin = 9.0;',
        '  for (int i = 0; i < 14; i++) {',
        '    vec4 q = uIsl[i];',
        '    if (q.z > 0.0) { float dx = (p.x - q.x) / q.z; float dz = (p.y - q.y) / q.w; float d = sqrt(dx * dx + dz * dz); dmin = min(dmin, d); }',
        '  }',
        '  float w1 = sin(p.x * 0.11 + uTime * 0.9 + sin(p.y * 0.07) * 1.6);',
        '  float w2 = sin(p.y * 0.13 - uTime * 0.7 + p.x * 0.03);',
        '  float w3 = sin((p.x + p.y) * 0.21 + uTime * 1.3);',
        '  float wav = (w1 + w2 * 0.6 + w3 * 0.35) / 1.95;',
        '  float sh = smoothstep(1.36, 1.0, dmin);',
        '  float sh2 = smoothstep(1.06, 0.985, dmin);',
        '  vec3 col = mix(uDeep, uLagoon, sh * 0.92);',
        '  col = mix(col, uShallow, sh2);',
        '  col += vec3(0.09, 0.11, 0.10) * smoothstep(0.45, 0.95, wav) * (0.5 + sh);',
        '  col += vec3(0.16, 0.20, 0.16) * smoothstep(0.72, 1.0, wav) * sh * 0.55;',
        '  float spark = step(0.988, h21(floor(p * 0.9) + floor(uTime * 3.0)));',
        '  col += spark * 0.26 * smoothstep(0.3, 0.9, wav);',
        '  float fb = smoothstep(0.042, 0.0, abs(dmin - 1.02 - 0.012 * sin(uTime * 1.6 + p.x * 0.05)));',
        '  col = mix(col, uFoam, fb * 0.85);',
        '  float fb2 = smoothstep(0.02, 0.0, abs(dmin - 1.075 + 0.02 * sin(uTime * 1.1 + p.y * 0.08))) * 0.38;',
        '  col = mix(col, uFoam, fb2);',
        '  float far = smoothstep(1150.0, 1950.0, length(p - vec2(-280.0, 0.0)));',
        '  col = mix(col, uHorizon, far * 0.78);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    var m = new THREE.Mesh(geo, mat);
    m.position.set(0, K.SEA, 0);
    m.name = 'kd_sea';
    m.userData.noMerge = true;
    m.renderOrder = -2;
    m.visible = false; // R40：康岛外海交给全局 Ultra-Water 极坐标海面渲染，旧平面海隐藏
    root.add(m);
    K.sea = m;
  };

  // ============================================================
  // 植被 & 小道具
  // ============================================================
  var _leafGeo = null;
  K.palm = function (parent, lx, lz, s, seed) {
    s = s || 1;
    var r = U.rng(seed || 7);
    var y = K.gy(lx, lz);
    var g = new THREE.Group(); g.position.set(lx, y, lz); parent.add(g);
    var hT = (4.0 + r() * 1.6) * s;
    var lean = (r() - 0.5) * 1.6 * s, ang = r() * TAU;
    var dx = Math.cos(ang), dz = Math.sin(ang);
    for (var i = 0; i < 5; i++) {
      var t = i / 5;
      var seg = mk(g, new THREE.CylinderGeometry(0.17 * s * (1 - t * 0.32), 0.2 * s * (1 - t * 0.28), hT / 5 + 0.1, 7), M.palmTrunk, 0, 0, 0);
      seg.position.set(dx * lean * t * t, hT * (t + 0.1), dz * lean * t * t);
      seg.rotation.z = -dz * 0.05 * i; seg.rotation.x = dx * 0.05 * i;
    }
    var tx = dx * lean, tz = dz * lean, cy = hT + 0.12;
    for (var l = 0; l < 8; l++) {
      var la = l / 8 * TAU + r() * 0.3;
      var lg = new THREE.PlaneGeometry(2.9 * s, 0.66 * s);
      lg.translate(1.45 * s, 0, 0);
      var holder = new THREE.Group(); holder.position.set(tx, cy, tz); holder.rotation.y = -la;
      var leaf = new THREE.Mesh(lg, l % 2 ? M.palmLeaf : M.palmLeaf2);
      leaf.rotation.z = -0.38 - r() * 0.25; leaf.castShadow = true;
      holder.add(leaf); g.add(holder);
    }
    for (var k = 0; k < 3; k++) mk(g, new THREE.SphereGeometry(0.2 * s, 6, 5), M.trunk, tx + Math.cos(k * 2.1) * 0.32 * s, cy - 0.15, tz + Math.sin(k * 2.1) * 0.32 * s);
    return g;
  };
  K.tree = function (parent, lx, lz, s, seed) {
    s = s || 1;
    var r = U.rng(seed || 3);
    var y = K.gy(lx, lz);
    var g = new THREE.Group(); g.position.set(lx, y, lz); parent.add(g);
    var th = (1.5 + r() * 0.9) * s;
    mk(g, new THREE.CylinderGeometry(0.16 * s, 0.26 * s, th, 6), M.trunk, 0, th / 2, 0);
    var mats = [M.leaf, M.leaf2, M.leafDark];
    var m1 = mats[Math.floor(r() * 3)];
    mk(g, new THREE.SphereGeometry((1.35 + r() * 0.5) * s, 9, 7), m1, 0, th + 0.9 * s, 0).scale.y = 0.82;
    mk(g, new THREE.SphereGeometry(0.95 * s, 8, 6), mats[Math.floor(r() * 3)], (r() - 0.5) * 1.3 * s, th + 1.6 * s, (r() - 0.5) * 1.3 * s);
    if (r() > 0.4) mk(g, new THREE.SphereGeometry(0.8 * s, 8, 6), M.leaf2, (r() - 0.5) * 1.5 * s, th + 0.55 * s, (r() - 0.5) * 1.5 * s);
    return g;
  };
  K.pine = function (parent, lx, lz, s, seed) {   // 针叶树（极光岛/火山高处的布景）
    s = s || 1;
    var y = K.gy(lx, lz);
    var g = new THREE.Group(); g.position.set(lx, y, lz); parent.add(g);
    mk(g, new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 1.1 * s, 6), M.woodDark, 0, 0.55 * s, 0);
    cone(g, 1.15 * s, 1.8 * s, 0, 1.0 * s, 0, M.leafDark, 8);
    cone(g, 0.9 * s, 1.6 * s, 0, 2.1 * s, 0, M.greenDark, 8);
    cone(g, 0.62 * s, 1.3 * s, 0, 3.1 * s, 0, M.leafDark, 8);
    return g;
  };
  K.bush = function (parent, lx, lz, s, seed) {
    s = s || 1;
    var r = U.rng(seed || 5);
    var y = K.gy(lx, lz);
    var m = mk(parent, new THREE.SphereGeometry((0.7 + r() * 0.4) * s, 8, 6), r() > 0.5 ? M.leaf2 : M.leaf, lx, y + 0.45 * s, lz);
    m.scale.y = 0.72; return m;
  };
  K.rock = function (parent, lx, lz, s, seed) {
    s = s || 1;
    var r = U.rng(seed || 9);
    var y = K.gy(lx, lz);
    var m = dodec(parent, s * (0.6 + r() * 0.5), lx, y - 0.1, lz, r() > 0.5 ? M.rock : M.rockDark, r() * 3);
    m.scale.set(1 + r() * 0.5, 0.75 + r() * 0.4, 1 + r() * 0.4);
    return m;
  };
  K.flowerPatch = function (parent, lx, lz, n, r, seed, col) {
    var rr = U.rng(seed || 11);
    var y = K.gy(lx, lz);
    for (var i = 0; i < n; i++) {
      var a = rr() * TAU, d = Math.sqrt(rr()) * r;
      var fx = lx + Math.cos(a) * d, fz = lz + Math.sin(a) * d;
      box(parent, 0.16, 0.26, 0.16, fx, y, fz, col || (rr() > 0.5 ? M.yellow : M.white));
    }
  };
  K.lamp = function (parent, lx, lz, h, mat) {
    var y = K.gy(lx, lz);
    h = h || 3.2;
    mk(parent, new THREE.CylinderGeometry(0.07, 0.1, h, 6), M.steelDark, lx, y + h / 2, lz);
    mk(parent, new THREE.SphereGeometry(0.26, 8, 6), mat || M.lamp, lx, y + h + 0.1, lz);
  };
  K.umbrella = function (parent, lx, lz, mat, mat2) {
    var y = K.gy(lx, lz);
    mk(parent, new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), M.white, lx, y + 1.25, lz);
    cone(parent, 1.5, 0.75, lx, y + 2.25, lz, mat, 10);
    var t = cone(parent, 0.5, 0.38, lx, y + 2.82, lz, mat2 || M.white, 10);
    return t;
  };
  K.lounger = function (parent, lx, lz, ry, mat) {
    var y = K.gy(lx, lz);
    var g = new THREE.Group(); g.position.set(lx, y, lz); g.rotation.y = ry || 0; parent.add(g);
    box(g, 0.75, 0.12, 1.9, 0, 0.28, 0, mat || M.skyBlue);
    box(g, 0.75, 0.12, 0.8, 0, 0.42, -1.05, mat || M.skyBlue).rotation.x = -0.6;
    box(g, 0.08, 0.28, 0.08, -0.3, 0, 0.8, M.white); box(g, 0.08, 0.28, 0.08, 0.3, 0, 0.8, M.white);
    box(g, 0.08, 0.28, 0.08, -0.3, 0, -0.8, M.white); box(g, 0.08, 0.28, 0.08, 0.3, 0, -0.8, M.white);
  };
  K.fence = function (parent, x1, z1, x2, z2, h, mat, step) {
    h = h || 1.05; step = step || 2.2;
    var dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / step));
    var ry = Math.atan2(dx, dz);
    for (var i = 0; i <= n; i++) {
      var t = i / n, x = x1 + dx * t, z = z1 + dz * t, y = K.gy(x, z);
      box(parent, 0.12, h, 0.12, x, y, z, mat || M.woodDark);
    }
    var mx = (x1 + x2) / 2, mz = (z1 + z2) / 2, my = (K.gy(x1, z1) + K.gy(x2, z2)) / 2;
    box(parent, 0.09, 0.09, len, mx, my + h - 0.12, mz, mat || M.woodDark, ry);
    box(parent, 0.07, 0.07, len, mx, my + h * 0.5, mz, mat || M.woodDark, ry);
  };
  // 圆形水池：水盘 + 石圈 + 可选蒸汽光晕
  K.pool = function (parent, lx, lz, r, mat, ringMat, opt) {
    opt = opt || {};
    var y = K.gy(lx, lz);
    var m = mk(parent, new THREE.CylinderGeometry(r, r, 0.5, 26), mat || M.water, lx, y + 0.16, lz);
    m.receiveShadow = true;
    var tr = mk(parent, new THREE.TorusGeometry(r + 0.35, 0.42, 7, 30), ringMat || M.stone, lx, y + 0.3, lz);
    tr.rotation.x = PI / 2; tr.scale.z = 1; tr.scale.y = 1; // TorusGeometry 平躺后 tube 在 y 向占 0.42
    if (opt.steam) {
      for (var i = 0; i < 4; i++) {
        var sm = mk(parent, new THREE.SphereGeometry(r * (0.45 + i * 0.1), 10, 7), M.steam, lx + (i - 1.5) * r * 0.2, y + 0.9 + i * 0.45, lz + (i % 2 ? 0.6 : -0.5));
        sm.castShadow = false; sm.userData.noMerge = true;
        if (K.animated) K.animated.push({ m: sm, kind: 'steam', t: i * 1.1, y0: y + 0.9, x: lx, z: lz });
      }
    }
    return m;
  };
  // 折线屋顶饰条（用于低层淡蓝建筑）
  K.flatRoof = function (parent, w, d, x, y, z, mat, lip) {
    box(parent, w + (lip || 0.6), 0.42, d + (lip || 0.6), x, y, z, mat || M.white);
    return y + 0.42;
  };

  // ============================================================
  // 初始化 & 每帧
  // ============================================================
  // R49：康岛环岛椰林 + 酒店/海湾周边绿化带（在主岛与各附属岛内缘成带种椰子树，合批后开销低）
  K.buildGreens = function (root) {
    var seed = 91031;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    K.order.forEach(function (id) {
      var isl = K.isl[id]; if (!isl || id === 'hub' || isl.noMesh || !isl.rx) return;
      var np = id === 'main' ? 34 : (isl.rx > 40 ? 12 : 7);
      for (var i = 0; i < np; i++) {
        var a = i / np * Math.PI * 2 + rnd() * 0.22;
        var rf = 0.85 + rnd() * 0.085;
        var e = edgeOf ? edgeOf(isl, a) : 1;
        var lx = isl.cx + Math.cos(a) * isl.rx * e * rf;
        var lz = isl.cz + Math.sin(a) * isl.rz * e * rf;
        if (!K.onLand(lx, lz, 0.97)) continue;
        var h = K.groundLocal(lx, lz);
        if (h === null || h < 0.55) continue;
        // 避让建筑：与已有碰撞体保持 2.2m 距离
        var cls = (XF.world && XF.world.colliders) || [], hit = false;
        for (var ci = 0; ci < cls.length; ci++) {
          var c = cls[ci]; if (c.r) { if (Math.hypot(lx - c.x, lz - c.z) < c.r + 2.0) { hit = true; break; } }
          else if (lx > c.x - c.hw - 2 && lx < c.x + c.hw + 2 && lz > c.z - c.hd - 2 && lz < c.z + c.hd + 2) { hit = true; break; }
        }
        if (hit) continue;
        var sc = 0.82 + rnd() * 0.5;
        if (i % 5 === 4) K.tree(root, lx, lz, sc * 0.8, (i + 3) * 17 + id.length * 7);
        else K.palm(root, lx, lz, sc, (i + 1) * 13 + id.length * 11);
      }
    });
  };

  K.init = function (scene) {
    if (K.inited) return;
    K.inited = true;
    var root = new THREE.Group(); root.name = 'kangdao'; root.position.set(K.x, 0, K.z); scene.add(root); K.root = root;
    K.animated = [];
    K.buildSea(root);
    K.order.forEach(function (id) {
      var isl = K.isl[id]; if (isl.noMesh) return;
      var g = new THREE.Group(); g.name = 'kd_' + id; root.add(g); isl.g = g;
      K.buildIslandMesh(g, isl);
    });
    if (K.buildMain) K.buildMain(root);
    if (K.buildIsl) K.buildIsl(root);
    if (K.buildGreens) K.buildGreens(root);
    K.readyFns.forEach(function (fn) { try { fn(root); } catch (e) { console.error('[KD] readyFn', e); } });
    // 静态合批（动画件/发光招牌/海面/地形已跳过）
    try {
      var mr = U.mergeStatic(root, { cell: 70 });
      K.mergeInfo = { kept: mr.meshes.length, removed: mr.removed };
    } catch (e) { console.warn('[KD] mergeStatic failed', e); }
    try { if (U.fixColorSpace) U.fixColorSpace(root); } catch (e0) { console.warn('[KD] fixColorSpace', e0); }
    K.postFns.forEach(function (fn) { try { fn(root); } catch (e) { console.error('[KD] postFn', e); } });
    root.updateMatrixWorld(true);
    var P = XF.player;
    root.visible = !!(P && K.contains(P.x, P.z));
    K._vis = root.visible;
  };

  // 掉海救援：拉回最近一次站过的安全落脚点
  K.fallRescue = function (P) {
    var s = K.safe || { lx: -40, lz: -86 };
    var y = K.groundLocal(s.lx, s.lz);
    if (y === null || y < 0) { s = { lx: -40, lz: -86 }; y = K.groundLocal(s.lx, s.lz); }
    P.x = K.x + s.lx; P.z = K.z + s.lz; P.y = (y || 2.6) + 0.3; P.vx = P.vz = P.vy = 0;
    if (XF.ui && XF.ui.hud) XF.ui.hud.toast('一脚踩进康岛的海里了，被浪推回了岸上');
  };

  K.update = function (dt, t) {
    if (!K.inited) {
      var c = XF.world && XF.world.city;
      if (!(c && c.ready)) return;
      K.init(XF.engine.scene || XF.world.scene);
    }
    if (K.sea) K.sea.material.uniforms.uTime.value = t || 0;
    // 动画件（蒸汽、缆车轿厢、摩天轮等都由各自的 tick 处理；这里处理蒸汽）
    if (K.animated) {
      for (var i = 0; i < K.animated.length; i++) {
        var a = K.animated[i];
        if (a.kind === 'steam') {
          a.t += dt * 0.5;
          var ph = a.t % 1;
          a.m.position.y = a.y0 + ph * 3.2;
          a.m.scale.setScalar(0.75 + ph * 0.9);
          a.m.material.opacity = 0.28;
        } else if (a.tick) a.tick(dt, t || 0);
      }
    }
    var P = XF.player; if (!P) return;
    var inK = K.contains(P.x, P.z);
    // 可见性切换（玩家在方岛/天空王国/室内都不渲染康岛）
    var inter = XF.world.interiors && XF.world.interiors.current;
    var wantVis = !!(K._forceVis || (inK && !inter));
    if (wantVis !== K._vis) { K._vis = wantVis; if (K.root) K.root.visible = wantVis; }
    // 记录安全落脚点 & 区域横幅
    if (inK && !inter) {
      K._safeT -= dt;
      if (K._safeT <= 0 && P.onGround && P.y > -0.3) {
        K._safeT = 0.4;
        var lx = P.x - K.x, lz = P.z - K.z;
        if (K.groundLocal(lx, lz) !== null) K.safe = { lx: lx, lz: lz };
      }
      var key = K.areaKey(P.x - K.x, P.z - K.z);
      if (key !== K._area) {
        K._area = key;
        var info = AREA[key];
        if (info && XF.ui && XF.ui.hud && XF.ui.hud.banner) XF.ui.hud.banner(info[0], info[1]);
      }
    } else if (!inK) {
      K._area = '';
    }
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function (dt, t) { K.update(dt || 0.016, t || 0); });
})();