/* city_deco.js —— R23 批次 C02：市中心公共空间室外美化打磨
 * 范围：站前广场 / 方岛之眼广场 / 数码港门前 / 书城前广场 / 医疗中心前广场 / 车站南广场。
 * 内容：合批城市家具（树池花箱 / 隔离桩 / 花箱灌木 / 自行车架）、贴地铺装嵌线与导视彩绘、
 *       暖色低位灯带。只做「家具 · 绿化 · 铺装 · 照明」，不做霓虹 / 全息 / 飞行器（那是 W03）。
 * 约束：新增物在车行道带外 ≥1.5m，不堵既有地标门 / 交互点 3m 内；不碰商场片区（W02）与天空王国（C01）。
 * 本模块在 city.ready 后首帧自动构建一次；也可由 boot 直接调用 XF.world.cityDeco.init(scene)。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;

  var D = { built: false, placements: [], colliders: 0, meshes: 0, error: null, areas: [] };
  XF.world.cityDeco = D;

  // ---------------- 材质（懒构造，合批按材质分桶） ----------------
  var MAT = null;
  function initMats() {
    if (MAT) return MAT;
    function std(c, r, m, e, ei) {
      return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.85 : r, metalness: m || 0, emissive: e || 0x000000, emissiveIntensity: ei === undefined ? 1 : ei });
    }
    MAT = {
      stone: std(0x9a9da0, 0.9),
      stoneLight: std(0xc9c4b6, 0.88),
      soil: std(0x5e4630, 0.96),
      leaf: std(0x3f7a46, 0.9, 0),
      leaf2: std(0x569a58, 0.9, 0),
      hedge: std(0x3e6b3d, 0.95),
      metal: std(0x6b747c, 0.45, 0.55),
      dark: std(0x333a40, 0.55, 0.3),
      // 贴地嵌线 / 导视：中性石材色，基础材质不投阴影
      inlay: new THREE.MeshBasicMaterial({ color: 0xd8d2c4, transparent: true, opacity: 0.85 }),
      // 暖色低位灯带（非霓虹）
      strip: std(0xffe6b0, 0.5, 0, 0xffd9a0, 0.7)
    };
    // R42 写实 PBR：花坛土 / 石材
    MAT.soil.userData.pbrRole = 'dirt'; MAT.soil.userData.pbrTint = 0xa89070; MAT.soil.userData.pbrRepeat = [2, 2];
    MAT.stone.userData.pbrRole = 'rock'; MAT.stone.userData.pbrTint = 0xcfcfcf; MAT.stone.userData.pbrRepeat = [2, 2];
    MAT.stoneLight.userData.pbrRole = 'paving'; MAT.stoneLight.userData.pbrTint = 0xe8e2d6; MAT.stoneLight.userData.pbrRepeat = [2, 2];
    return MAT;
  }

  // ---------------- 几何合批器 ----------------
  function Deco() { this.entries = []; }
  Deco.prototype._e = function (mat) {
    for (var i = 0; i < this.entries.length; i++) if (this.entries[i].mat === mat) return this.entries[i];
    var en = { mat: mat, geoms: [] }; this.entries.push(en); return en;
  };
  Deco.prototype.add = function (mat, g) { this._e(mat).geoms.push(g); return this; };
  Deco.prototype.box = function (mat, w, h, d, x, y, z, ry) {
    var g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x || 0, y || 0, z || 0);
    return this.add(mat, g);
  };
  Deco.prototype.cyl = function (mat, rt, rb, h, seg, x, y, z) {
    var g = new THREE.CylinderGeometry(rt, rb, h, seg || 10); g.translate(x, y, z); return this.add(mat, g);
  };
  Deco.prototype.ico = function (mat, r, x, y, z, sx, sy, sz) {
    var g = new THREE.IcosahedronGeometry(r, 0);
    if (sx) g.scale(sx, sy || sx, sz || sx);
    g.translate(x, y, z); return this.add(mat, g);
  };
  Deco.prototype.ring = function (mat, inner, outer, y, cx, cz) {
    var g = new THREE.RingGeometry(inner, outer, 44); g.rotateX(-Math.PI / 2); g.translate(cx, y, cz); return this.add(mat, g);
  };
  Deco.prototype.strip = function (mat, w, d, x, z, y, ry) {
    var g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z); return this.add(mat, g);
  };
  Deco.prototype.flush = function (parent) {
    var made = 0;
    for (var i = 0; i < this.entries.length; i++) {
      var en = this.entries[i]; if (!en.geoms.length) continue;
      var merged = U.mergeGeoms(en.geoms);
      var m = new THREE.Mesh(merged, en.mat);
      m.castShadow = !(en.mat.isMeshBasicMaterial); m.receiveShadow = true;
      m.name = 'cityDeco_' + i;
      parent.add(m); made++;
    }
    this.entries = [];
    return made;
  };

  // ---------------- 安全判定 ----------------
  var ROAD_MARGIN = 1.5, DOOR_MARGIN = 3.0;
  function roadHit(x, z, margin) {
    var roads = XF.data && XF.data.roads; if (!roads) return false;
    for (var i = 0; i < roads.length; i++) {
      var r = roads[i];
      if (r.dir === 'ew') {
        if (x >= r.from && x <= r.to && Math.abs(z - r.pos) <= r.hw + margin) return true;
      } else {
        if (z >= r.from && z <= r.to && Math.abs(x - r.pos) <= r.hw + margin) return true;
      }
    }
    return false;
  }
  function mallHit(x, z) { return x >= -256 && x <= -118 && z >= 152 && z <= 246; } // W02 商场片区
  function exclHit(x, z, w, d, C) {
    if (!C || !C.excl) return false;
    var x0 = x - w / 2 - 1.5, x1 = x + w / 2 + 1.5, z0 = z - d / 2 - 1.5, z1 = z + d / 2 + 1.5;
    for (var i = 0; i < C.excl.length; i++) {
      var e = C.excl[i];
      if (x1 > e.x0 && x0 < e.x1 && z1 > e.z0 && z0 < e.z1) return true;
    }
    return false;
  }
  function doorHit(x, z, doors, margin) {
    for (var i = 0; i < doors.length; i++) {
      var dd = doors[i];
      if (U.dist2(x, z, dd.x, dd.z) <= margin * margin) return true;
    }
    return false;
  }
  function allowed(x, z, w, d, C, doors) {
    if (roadHit(x, z, ROAD_MARGIN)) return 'road';
    if (mallHit(x, z)) return 'mall';
    if (exclHit(x, z, w, d, C)) return 'excl';
    if (doorHit(x, z, doors, DOOR_MARGIN)) return 'door';
    return 'ok';
  }

  // ---------------- 构件 ----------------
  var deco = new Deco();
  function addPlanter(x, z, w, d, rot, kind) {
    var baseY = 0.16;
    deco.box(MAT.stone, w, 0.42, d, x, baseY + 0.21, z, rot);
    deco.box(MAT.stoneLight, w - 0.3, 0.08, d - 0.3, x, baseY + 0.45, z, rot);
    deco.box(MAT.soil, w - 0.45, 0.1, d - 0.45, x, baseY + 0.46, z, rot);
    if (kind === 'hedge') {
      deco.box(MAT.hedge, w - 0.5, 0.42, d - 0.5, x, baseY + 0.72, z, rot);
    } else {
      var n = Math.max(2, Math.round(w * d * 1.1));
      for (var i = 0; i < n; i++) {
        var ox = (U.rng(11 + i)() - 0.5) * (w - 0.8), oz = (U.rng(31 + i)() - 0.5) * (d - 0.8);
        deco.ico(i % 2 ? MAT.leaf : MAT.leaf2, 0.42, x + ox, baseY + 0.78, z + oz, 1, 0.86, 1);
      }
    }
    if (XF.world.addBox) XF.world.addBox(x, z, w, d, -1, 0.9, 'deco_planter');
    D.colliders++;
  }
  function addBollard(x, z) {
    deco.cyl(MAT.metal, 0.11, 0.14, 0.85, 8, x, 0.16 + 0.425, z);
    deco.cyl(MAT.dark, 0.13, 0.13, 0.1, 8, x, 1.04, z);
    deco.cyl(MAT.strip, 0.09, 0.09, 0.06, 8, x, 1.1, z);
    if (XF.world.addCircle) XF.world.addCircle(x, z, 0.18, -1, 1.1, 'deco_bollard');
    D.colliders++;
  }
  function addBikeRack(x, z, rot) {
    // 三 U 形金属架：立杆 + 顶横杆（合批为盒 / 柱）
    for (var i = 0; i < 3; i++) {
      var ox = (i - 1) * 0.55;
      var rx = x + Math.cos(rot) * ox, rz = z - Math.sin(rot) * ox;
      deco.cyl(MAT.metal, 0.05, 0.05, 0.85, 6, rx - 0.18, 0.16 + 0.425, rz);
      deco.cyl(MAT.metal, 0.05, 0.05, 0.85, 6, rx + 0.18, 0.16 + 0.425, rz);
      deco.box(MAT.metal, 0.46, 0.06, 0.06, rx, 1.0, rz, rot);
    }
    if (XF.world.addBox) XF.world.addBox(x, z, 1.7, 0.5, -1, 0.9, 'deco_bike');
    D.colliders++;
  }
  function addInlayRing(cx, cz, inner, outer, y) { deco.ring(MAT.inlay, inner, outer, y, cx, cz); }
  function addInlayStrip(cx, cz, w, d, y, rot) { deco.strip(MAT.inlay, w, d, cx, cz, y, rot); }
  function addGlowRing(cx, cz, r, y) { deco.ring(MAT.strip, r - 0.18, r + 0.18, y, cx, cz); }

  // ---------------- 点位布置 ----------------
  function build(scene) {
    var C = XF.world.city;
    var doors = [];
    if (C && C.landmarks) {
      for (var id in C.landmarks) {
        var lm = C.landmarks[id];
        if (lm && lm.door) doors.push({ x: lm.door[0], z: lm.door[1] });
      }
    }
    function mark(area, x, z, w, d, fn) {
      var ok = allowed(x, z, w, d, C, doors);
      if (ok !== 'ok') { D.placements.push({ area: area, x: Math.round(x), z: Math.round(z), skip: ok }); return; }
      fn();
      D.placements.push({ area: area, x: Math.round(x), z: Math.round(z), w: w, d: d });
    }

    // A · 站前广场（0,-52）：广场四角花箱 + 南北缘隔离桩 + 喷泉外圈嵌线与暖光灯带
    mark('plaza', -66, -108, 2.4, 1.8, function () { addPlanter(-66, -108, 2.4, 1.8, 0, 'shrub'); });
    mark('plaza', 66, -108, 2.4, 1.8, function () { addPlanter(66, -108, 2.4, 1.8, 0, 'shrub'); });
    mark('plaza', -66, -222, 2.4, 1.8, function () { addPlanter(-66, -222, 2.4, 1.8, 0, 'shrub'); });
    mark('plaza', 66, -222, 2.4, 1.8, function () { addPlanter(66, -222, 2.4, 1.8, 0, 'shrub'); });
    [-96, -228].forEach(function (zz) {
      for (var x = -70; x <= 70; x += 12) {
        (function (xx) { mark('plaza', xx, zz, 0.4, 0.4, function () { addBollard(xx, zz); }); })(x);
      }
    });
    addInlayRing(0, -52, 17.4, 17.9, 0.075);
    addGlowRing(0, -52, 16.6, 0.07);

    // B · 方岛之眼广场（150,262）：四角花箱 + 外圈隔离桩环 + 铺装嵌线环
    mark('eye', 116, 234, 2.2, 1.8, function () { addPlanter(116, 234, 2.2, 1.8, 0, 'shrub'); });
    mark('eye', 184, 234, 2.2, 1.8, function () { addPlanter(184, 234, 2.2, 1.8, 0, 'shrub'); });
    mark('eye', 116, 292, 2.2, 1.8, function () { addPlanter(116, 292, 2.2, 1.8, 0, 'shrub'); });
    mark('eye', 184, 292, 2.2, 1.8, function () { addPlanter(184, 292, 2.2, 1.8, 0, 'shrub'); });
    for (var a = 0; a < 12; a++) {
      var ang = (a / 12) * Math.PI * 2, bx = 150 + Math.cos(ang) * 34, bz = 262 + Math.sin(ang) * 34;
      (function (px, pz) { mark('eye', px, pz, 0.4, 0.4, function () { addBollard(px, pz); }); })(bx, bz);
    }
    addInlayRing(150, 262, 32.3, 32.8, 0.072);

    // C · 数码港门前人行道：两棵树之间的 Slim 花箱 + 自行车架
    mark('digital', 213, -118.8, 2.2, 0.9, function () { addPlanter(213, -118.8, 2.2, 0.9, 0, 'shrub'); });
    mark('digital', 267, -118.8, 2.2, 0.9, function () { addPlanter(267, -118.8, 2.2, 0.9, 0, 'shrub'); });
    mark('digital', 272, -116, 1.7, 0.5, function () { addBikeRack(272, -116, Math.PI / 2); });

    // D · 书城前广场：两侧花箱 +  approach 嵌线步道（门在 -250,-169.8）
    mark('bookstore', -272, -156, 2.0, 1.6, function () { addPlanter(-272, -156, 2.0, 1.6, 0, 'shrub'); });
    mark('bookstore', -228, -156, 2.0, 1.6, function () { addPlanter(-228, -156, 2.0, 1.6, 0, 'shrub'); });
    mark('bookstore', -258, -156, 0.4, 0.4, function () { addBollard(-258, -156); });
    mark('bookstore', -242, -156, 0.4, 0.4, function () { addBollard(-242, -156); });
    addInlayStrip(-250, -159, 3.0, 14, 0.072, 0);

    // E · 医疗中心前广场：两翼绿篱花箱 +  approach 隔离桩 + 嵌线步道（门在 1060,219.8）
    mark('hospital', 1046, 228, 4.0, 1.6, function () { addPlanter(1046, 228, 4.0, 1.6, 0, 'hedge'); });
    mark('hospital', 1074, 228, 4.0, 1.6, function () { addPlanter(1074, 228, 4.0, 1.6, 0, 'hedge'); });
    mark('hospital', 1054, 226, 0.4, 0.4, function () { addBollard(1054, 226); });
    mark('hospital', 1066, 226, 0.4, 0.4, function () { addBollard(1066, 226); });
    addInlayStrip(1060, 228.5, 8.0, 11, 0.072, 0);

    // F · 中央车站南广场：门前两翼花箱 + 缘边隔离桩
    mark('station', -30, -140, 2.4, 1.8, function () { addPlanter(-30, -140, 2.4, 1.8, 0, 'shrub'); });
    mark('station', 30, -140, 2.4, 1.8, function () { addPlanter(30, -140, 2.4, 1.8, 0, 'shrub'); });
    [[-20, -136], [20, -136], [-20, -150], [20, -150]].forEach(function (q) {
      (function (px, pz) { mark('station', px, pz, 0.4, 0.4, function () { addBollard(px, pz); }); })(q[0], q[1]);
    });

    // R24 补缺：自行车架 / 花箱 / 低位嵌线（仅家具绿化铺装照明，不做霓虹/全息/飞行器；新增件不登记 collider）
    function rackNC(x, z, rot) {
      for (var i = 0; i < 3; i++) {
        var ox = (i - 1) * 0.55;
        var rx = x + Math.cos(rot) * ox, rz = z - Math.sin(rot) * ox;
        deco.cyl(MAT.metal, 0.05, 0.05, 0.85, 6, rx - 0.18, 0.16 + 0.425, rz);
        deco.cyl(MAT.metal, 0.05, 0.05, 0.85, 6, rx + 0.18, 0.16 + 0.425, rz);
        deco.box(MAT.metal, 0.46, 0.06, 0.06, rx, 1.0, rz, rot);
      }
    }
    function planterNC(x, z, w, d) {
      deco.box(MAT.stone, w, 0.42, d, x, 0.16 + 0.21, z, 0);
      deco.box(MAT.soil, w - 0.45, 0.1, d - 0.45, x, 0.16 + 0.46, z, 0);
      deco.ico(MAT.leaf, 0.42, x - 0.4, 0.16 + 0.78, z, 1, 0.86, 1);
      deco.ico(MAT.leaf2, 0.42, x + 0.4, 0.16 + 0.78, z, 1, 0.86, 1);
    }
    mark('station', -44, -146, 1.7, 0.5, function () { rackNC(-44, -146, 0); });
    mark('station', 44, -146, 1.7, 0.5, function () { rackNC(44, -146, 0); });
    mark('hospital', 1036, 228, 2.0, 1.4, function () { planterNC(1036, 228, 2.0, 1.4); });
    mark('hospital', 1084, 226, 1.7, 0.5, function () { rackNC(1084, 226, Math.PI / 2); });
    mark('bookstore', -286, -158, 1.7, 0.5, function () { rackNC(-286, -158, 0); });
    mark('bookstore', -214, -158, 1.7, 0.5, function () { rackNC(-214, -158, 0); });
    mark('plaza', -48, -100, 1.7, 0.5, function () { rackNC(-48, -100, Math.PI / 2); });
    mark('plaza', 48, -100, 1.7, 0.5, function () { rackNC(48, -100, Math.PI / 2); });
    addInlayStrip(-48, -100, 3.0, 6, 0.072, 0);
    addInlayStrip(48, -100, 3.0, 6, 0.072, 0);

    D.meshes = deco.flush(scene);
    D.areas = ['plaza', 'eye', 'digital', 'bookstore', 'hospital', 'station'];
    D.built = true;
  }

  D.init = function (scene) {
    if (D.built) return;
    initMats();
    build(scene || (XF.engine && XF.engine.scene));
  };

  // 首帧自检：city.ready 且进入可操作模式、非过场/对话时构建一次
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function () {
      if (D.built) return;
      var C = XF.world && XF.world.city;
      if (!C || !C.ready) return;
      var g = XF.game;
      if (g && g.mode && g.mode !== 'play' && g.mode !== 'opening') return;
      if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return;
      if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return;
      if (!XF.engine || !XF.engine.scene) return;
      try { D.init(XF.engine.scene); }
      catch (e) { D.error = String(e && e.stack || e); console.error('cityDeco build failed', e); }
    });
  }
})();
