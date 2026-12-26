/* 小方趣生活 · 街道生活（life.js）
 * 1) 人行道：加密行道树/树池/花箱、长椅、垃圾桶、护柱、报刊箱、自行车架
 * 2) 公交：沿主干道设置实体公交站台（雨棚 + 站牌 + 线路表 + 长椅 + 垃圾桶）
 * 3) 店铺门口：小黑板、盆栽、货箱、外摆长凳、串灯（让门面不再是一堵墙）
 * 4) 站前广场：中心花园广场的交换市集摊位（彩条棚 + 长桌 + 货品）
 * 5) 栖霞海岸绿道：木栈道、遮阳伞、野餐桌、排球场、儿童游乐场、沙丘草、看海长椅
 * 所有静态道具按材质合并，避免 draw call 爆炸。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  var L = { stops: [], stalls: [], ready: false };
  XF.world.life = L;

  function std(c, r, m, e, ei) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.85 : r, metalness: m || 0, emissive: e || 0x000000, emissiveIntensity: ei === undefined ? 1 : ei }); }
  var MAT = {};
  function mats() {
    if (MAT.wood) return;
    MAT.wood = std(0x9a6c46, 0.82);
    MAT.woodDark = std(0x6a4a30, 0.85);
    MAT.deck = std(0xb08a5e, 0.8);
    MAT.metal = std(0x7e8890, 0.42, 0.55);
    MAT.dark = std(0x333a41, 0.55, 0.3);
    MAT.white = std(0xf2efe6, 0.72);
    MAT.stone = std(0xd2ccbe, 0.92);
    MAT.leaf = std(0x3f8f56, 0.88);
    MAT.leaf2 = std(0x58a868, 0.88);
    MAT.leaf3 = std(0x2f7a4c, 0.88);
    MAT.grassD = std(0x7d9a56, 0.95);
    MAT.sand = std(0xdcc08a, 0.96);
    MAT.red = std(0xc8503c, 0.75);
    MAT.yellow = std(0xd8b03c, 0.75);
    MAT.shellPink = std(0xf0b6c8, 0.7);
    MAT.teal = std(0x2f7d7a, 0.7);
    MAT.blue = std(0x3f6f9a, 0.72);
    MAT.glow = new THREE.MeshBasicMaterial({ color: 0xfff1cf });
    MAT.glowWarm = new THREE.MeshBasicMaterial({ color: 0xffdc9e });
    MAT.glass = new THREE.MeshStandardMaterial({ color: 0xcfe6ef, transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
    L.flagCols = [0xe8574a, 0xf6b73c, 0x3fa7d8, 0x5fc47a, 0xd48ee0, 0xff8a5c];
    MAT.flags = L.flagCols.map(function (c) { return std(c, 0.8); });
  }

  // ---------- 合并容器 ----------
  function Deco() { this.entries = []; }
  Deco.prototype._e = function (mat) { for (var i = 0; i < this.entries.length; i++) if (this.entries[i].mat === mat) return this.entries[i]; var en = { mat: mat, geoms: [] }; this.entries.push(en); return en; };
  Deco.prototype.add = function (mat, geo) { this._e(mat).geoms.push(geo); return this; };
  Deco.prototype.box = function (mat, w, h, d, x, y, z, ry) {
    var g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x || 0, y || 0, z || 0); return this.add(mat, g);
  };
  Deco.prototype.cyl = function (mat, rt, rb, h, seg, x, y, z) { var g = new THREE.CylinderGeometry(rt, rb, h, seg || 8); g.translate(x || 0, y || 0, z || 0); return this.add(mat, g); };
  Deco.prototype.sphere = function (mat, r, x, y, z, sx, sy, sz) { var g = new THREE.SphereGeometry(r, 8, 6); g.scale(sx || 1, sy || 1, sz || 1); g.translate(x || 0, y || 0, z || 0); return this.add(mat, g); };
  Deco.prototype.ico = function (mat, r, x, y, z, sx, sy, sz) { var g = new THREE.IcosahedronGeometry(r, 0); g.scale(sx || 1, sy || 1, sz || 1); g.translate(x || 0, y || 0, z || 0); return this.add(mat, g); };
  Deco.prototype.cone = function (mat, r, h, seg, x, y, z) { var g = new THREE.ConeGeometry(r, h, seg || 6); g.translate(x || 0, y || 0, z || 0); return this.add(mat, g); };
  Deco.prototype.flush = function (parent, prefix) {
    var n = 0;
    for (var i = 0; i < this.entries.length; i++) {
      var en = this.entries[i]; if (!en.geoms.length) continue;
      var m = new THREE.Mesh(U.mergeGeoms(en.geoms), en.mat);
      m.castShadow = false; m.receiveShadow = true;
      m.name = (prefix || 'life') + '_' + (n++);
      parent.add(m);
    }
    this.entries = [];
  };

  // ---------- 空间检查 ----------
  function nearRoad(x, z, pad) {
    var rs = XF.data.roads || [];
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i], h = r.hw + (pad || 0.4);
      if (r.dir === 'ew') { if (x > r.from - 1 && x < r.to + 1 && Math.abs(z - r.pos) < h) return true; }
      else if (z > r.from - 1 && z < r.to + 1 && Math.abs(x - r.pos) < h) return true;
    }
    return false;
  }
  function nearFoot(x, z, pad) {
    var f = XF.world.city && XF.world.city.foot;
    if (!f) return false;
    var p = pad || 0.4;
    for (var i = 0; i < f.length; i++) {
      var b = f[i];
      if (Math.abs(x - b.x) < b.w / 2 + p && Math.abs(z - b.z) < b.d / 2 + p) return true;
    }
    return false;
  }
  // 是否靠近“别的路”（路口），self 为当前道路，避免把自身也算成路口
  function nearCrossRoad(x, z, pad, self) {
    var rs = XF.data.roads || [];
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i];
      if (r === self) continue;
      if (r.dir === 'ew') { if (Math.abs(z - r.pos) < r.hw + (pad || 12) && x > r.from - 2 && x < r.to + 2) return true; }
      else if (Math.abs(x - r.pos) < r.hw + (pad || 12) && z > r.from - 2 && z < r.to + 2) return true;
    }
    return false;
  }
  function freeSpot(x, z, pad) { return !nearRoad(x, z, 0.6) && !nearFoot(x, z, pad || 0.8); }
  function addBox(x, z, w, d, h, tag) { if (XF.world.addBox) XF.world.addBox(x, z, w, d, 0, h || 1, tag || 'life'); }
  function addCyl(x, z, r, h, tag) { if (XF.world.addCircle) XF.world.addCircle(x, z, r, 0, h || 1, tag || 'life'); }

  // ---------- 一、人行道街道家具 ----------
  L.prepare = function () {
    mats();
    var P = XF.world.props; if (!P) return;
    var roads = XF.data.roads || [];
    var rng = U.rng(4711);
    roads.forEach(function (road) {
      var isEW = road.dir === 'ew', hw = road.hw, len = road.to - road.from;
      var swW = 4.2, side = 1, step = 19;
      for (var p = road.from + 16; p < road.to - 14; p += step) {
        // 避开路口
        if (nearCrossRoad(isEW ? p : road.pos, isEW ? road.pos : p, 9, road)) { side = -side; continue; }
        var off = side * (hw + 1.5);
        var tx = isEW ? p : road.pos + off, tz = isEW ? road.pos + off : p;
        var idx = Math.round((p - road.from) / step);
        if (!nearFoot(tx, tz, 0.6) && freeSpot(tx, tz, 0.5)) {
          if (idx % 2 === 0) {
            P.addTree(tx, tz, 0.86 + (U.hash(road.id + p) % 7) * 0.045);
          } else {
            var rot = isEW ? (side > 0 ? Math.PI : 0) : (side > 0 ? Math.PI / 2 : -Math.PI / 2);
            P.addLamp(isEW ? p : road.pos + side * (hw + 1.5), isEW ? road.pos + side * (hw + 1.5) : p, rot);
          }
        }
        // 长椅/垃圾桶（外侧靠建筑一侧）
        if (idx % 3 === 1) {
          var bx1 = isEW ? p + 4 : road.pos + side * (hw + 3.3);
          var bz1 = isEW ? road.pos + side * (hw + 3.3) : p + 4;
          if (freeSpot(bx1, bz1, 0.7)) {
            var br = isEW ? (side > 0 ? Math.PI : 0) : (side > 0 ? Math.PI / 2 : -Math.PI / 2);
            P.addBench(bx1, bz1, br);
          }
        }
        if (idx % 5 === 2) {
          var nx = isEW ? p - 3 : road.pos + side * (hw + 3.4);
          var nz = isEW ? road.pos + side * (hw + 3.4) : p - 3;
          if (freeSpot(nx, nz, 0.5)) P.addBin(nx, nz);
        }
        side = -side;
      }
    });

    // 十字路口四角：护柱 + 花箱
    L.corners = [];
    roads.forEach(function (ra) {
      roads.forEach(function (rb) {
        if (ra === rb || ra.dir === rb.dir) return;
        var cx = ra.dir === 'ew' ? rb.pos : ra.pos;
        var cz = ra.dir === 'ew' ? ra.pos : rb.pos;
        var inA = ra.dir === 'ew' ? (cx > ra.from && cx < ra.to) : (cz > ra.from && cz < ra.to);
        var inB = rb.dir === 'ew' ? (cx > rb.from && cx < rb.to) : (cz > rb.from && cz < rb.to);
        if (!inA || !inB) return;
        L.corners.push({ x: cx, z: cz, hwA: ra.hw, hwB: rb.hw });
      });
    });

    // R90c：方岛中心广场南沿补一排广场路灯（原先广场本体一根灯杆都没有，夜里只剩商场灯箱）
    [[-241, 244.2], [-224, 244.2], [-208.5, 244.2], [-176.5, 244.2], [-160.5, 244.2]].forEach(function (q) { P.addLamp(q[0], q[1], Math.PI); });
  };

  // ---------- 二、公交站台 ----------
  function buildStops(deco) {
    var roads = (XF.data.roads || []).filter(function (r) { return r.lanes >= 4; });
    var P = XF.world.props;
    var stops = [];
    roads.forEach(function (road) {
      var isEW = road.dir === 'ew', hw = road.hw;
      var step = road.main ? 250 : 330;
      var side = 1;
      for (var p = road.from + 70; p < road.to - 70; p += step) {
        if (nearCrossRoad(isEW ? p : road.pos, isEW ? road.pos : p, 14, road)) { side = -side; continue; }
        var x = isEW ? p : road.pos + side * (hw + 2.55);
        var z = isEW ? road.pos + side * (hw + 2.55) : p;
        if (!freeSpot(x, z, 1.6) || nearFoot(x, z, 1.4)) { side = -side; continue; }
        var ry = isEW ? (side > 0 ? Math.PI : 0) : (side > 0 ? -Math.PI / 2 : Math.PI / 2);
        var name = road.name + ' · ' + (isEW ? (p > 0 ? '东段' : '西段') : (p > 300 ? '南段' : '北段')) + '站';
        stops.push({ x: x, z: z, ry: ry, name: name, road: road });
        // 站台雨棚
        var cos = Math.cos(Math.PI), c = Math.cos(ry), s = Math.sin(ry);
        function lx(a, b) { return x + a * c + b * s; }
        function lz(a, b) { return z - a * s + b * c; }
        // 顶棚
        deco.box(MAT.metal, 4.6, 0.12, 1.7, lx(0, 0), 2.72, lz(0, 0), ry);
        deco.box(MAT.white, 4.3, 0.06, 1.5, lx(0, 0), 2.78, lz(0, 0), ry);
        // 立柱
        [-2.1, 2.1].forEach(function (a) {
          deco.cyl(MAT.dark, 0.06, 0.07, 2.7, 6, lx(a, 0.7), 1.35, lz(a, 0.7));
          deco.cyl(MAT.dark, 0.06, 0.07, 2.7, 6, lx(a, -0.7), 1.35, lz(a, -0.7));
        });
        // 背板玻璃
        var bg = new THREE.BoxGeometry(4.2, 1.75, 0.08); bg.rotateY(ry); bg.translate(lx(0, -0.72), 1.5, lz(0, -0.72));
        deco.add(MAT.glass, bg);
        deco.box(MAT.metal, 4.2, 0.08, 0.1, lx(0, -0.72), 2.34, lz(0, -0.72), ry);
        // 站台长椅
        deco.box(MAT.wood, 3.0, 0.08, 0.42, lx(0, -0.35), 0.46, lz(0, -0.35), ry);
        deco.box(MAT.wood, 3.0, 0.4, 0.07, lx(0, -0.6), 0.7, lz(0, -0.6), ry);
        [-1.3, 1.3].forEach(function (a) { deco.box(MAT.dark, 0.07, 0.44, 0.4, lx(a, -0.35), 0.22, lz(a, -0.35), ry); });
        // 站牌杆 + 垃圾桶
        deco.cyl(MAT.metal, 0.05, 0.06, 2.4, 6, lx(2.9, 0.5), 1.2, lz(2.9, 0.5));
        deco.cyl(MAT.teal, 0.26, 0.22, 0.78, 8, lx(-2.9, 0.4), 0.39, lz(-2.9, 0.4));
        addBox(lx(0, -0.45), lz(0, -0.45), 3.2, 1.4, 2.8, 'bus_shelter');
        addCyl(lx(2.9, 0.5), lz(2.9, 0.5), 0.12, 2.4, 'bus_pole');
        // 站名牌（文字面片）
        var tex = XF.world.mats.textTexture(name, { w: 512, h: 128, bg: '#1f4a6a', fg: '#fff6e0', size: 40 });
        var pl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        pl.position.set(lx(2.9, 0.5), 2.34, lz(2.9, 0.5)); pl.rotation.y = ry + Math.PI; L._scene.add(pl);
        // 线路表
        var tex2 = XF.world.mats.textTexture('B1 环岛 · B2 方岛大道 · B5 学城', { w: 512, h: 96, bg: '#ffffff', fg: '#2a4a5a', size: 30 });
        var pl2 = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.38), new THREE.MeshBasicMaterial({ map: tex2, toneMapped: false }));
        pl2.position.set(lx(-1.0, -0.66), 2.0, lz(-1.0, -0.66)); pl2.rotation.y = ry; L._scene.add(pl2);
        side = -side;
      }
    });
    L.stops = stops;
  }

  // ---------- 三、店铺门口陈设 ----------
  function buildShopFronts(deco) {
    var doors = (XF.world.city && XF.world.city.shopDoors) || [];
    var rng = U.rng(9317);
    doors.forEach(function (d, i) {
      if (i % 3) return;
      var c = Math.cos(d.ry), s = Math.sin(d.ry);
      function px(a, b) { return d.doorX + a * c + b * s; }
      function pz(a, b) { return d.doorZ - a * s + b * c; }
      // 户外小黑板（A 字牌）
      var b1 = px(-1.55, 0.15), b2 = pz(-1.55, 0.15);
      if (freeSpot(b1, b2, 0.4)) {
        deco.box(MAT.woodDark, 0.62, 0.86, 0.06, b1, 0.45, b2, d.ry - 0.16);
        deco.box(MAT.dark, 0.5, 0.62, 0.02, b1, 0.5, b2 + 0.03, d.ry - 0.16);
        addCyl(b1, b2, 0.3, 0.9, 'board');
      }
      // 门口盆栽 2 个
      [-0.95, 0.95].forEach(function (a) {
        var qx = px(a, 0.35), qz = pz(a, 0.35);
        if (!freeSpot(qx, qz, 0.3)) return;
        deco.cyl(MAT.red, 0.24, 0.19, 0.4, 10, qx, 0.2, qz);
        deco.ico(MAT.leaf2, 0.34, qx, 0.62, qz, 1, 1.15, 1);
        deco.ico(MAT.leaf, 0.24, qx + 0.16, 0.86, qz - 0.1, 1, 1, 1);
        addCyl(qx, qz, 0.26, 0.9, 'pot');
      });
      // 外摆长凳 + 串灯
      if (i % 3 === 0) {
        var sx1 = px(2.2, 0.55), sz1 = pz(2.2, 0.55);
        if (freeSpot(sx1, sz1, 0.5)) {
          deco.box(MAT.wood, 1.3, 0.08, 0.38, sx1, 0.44, sz1, d.ry);
          deco.box(MAT.wood, 1.3, 0.36, 0.06, sx1, 0.66, sz1 - 0.18, d.ry);
          [-0.5, 0.5].forEach(function (a) { deco.box(MAT.dark, 0.06, 0.42, 0.34, sx1 + a * c, 0.21, sz1 - a * s, d.ry); });
          addCyl(sx1, sz1, 0.55, 0.9, 'bench');
        }
        // 货箱/篮子
        if (i % 6 === 0) {
          var kx = px(-2.4, 0.5), kz = pz(-2.4, 0.5);
          if (freeSpot(kx, kz, 0.4)) {
            for (var kb = 0; kb < 3; kb++) {
              deco.box(MAT.woodDark, 0.56, 0.26, 0.42, kx, 0.13 + kb * 0.27, kz, d.ry + (kb - 1) * 0.08);
              for (var g = 0; g < 3; g++) deco.sphere(MAT.flagCols ? MAT.leaf2 : MAT.leaf, 0.1, kx - 0.16 + g * 0.16, 0.3 + kb * 0.27, kz + 0.02, 1, 0.9, 1);
            }
            addCyl(kx, kz, 0.4, 0.9, 'crate');
          }
        }
      }
    });
  }

  // ---------- 四、站前广场 · 中心花园集市 ----------
  function buildMarket(deco, scene) {
    // 在站前广场里自动挑空地摆摊（避开站房、喷泉、道路、花坛）
    var seeds = [
      { n: '旧书摊', k: 0 }, { n: '多肉绿植', k: 1 }, { n: '手作饰品', k: 2 },
      { n: '方岛糖水', k: 3 }, { n: '烤肠与鱼丸', k: 4 }, { n: '旧玩具交换', k: 5 },
      { n: '鲜花小摊', k: 1 }, { n: '拍立得照相', k: 2 }, { n: '方岛邮票', k: 0 }, { n: '糖画摊', k: 4 }
    ];
    var spots = [];
    for (var gz = -224; gz <= -104; gz += 8) {
      for (var gx = -66; gx <= 66; gx += 8) {
        if (Math.abs(gx) < 20 && gz > -150) continue;         // 中央通道与站房
        if ((gx * gx + (gz + 52) * (gz + 52)) < 19 * 19) continue; // 喷泉
        if (!freeSpot(gx, gz, 2.6)) continue;
        if (nearFoot(gx, gz, 3.4)) continue;
        if (Math.abs(gx) < 12) continue;
        spots.push({ x: gx, z: gz });
      }
    }
    // 挑选彼此分散的 10 个点位
    var chosen = [];
    for (var i = 0; i < spots.length && chosen.length < seeds.length; i += 3) {
      var sp = spots[i], ok = true;
      for (var j = 0; j < chosen.length; j++) {
        if (Math.abs(chosen[j].x - sp.x) < 12 && Math.abs(chosen[j].z - sp.z) < 10) { ok = false; break; }
      }
      if (ok) chosen.push(sp);
    }
    var stalls = chosen.map(function (sp, si) {
      var sd = seeds[si % seeds.length];
      return { x: sp.x, z: sp.z, n: sd.n, k: sd.k };
    });
    stalls.forEach(function (st, si) {
      var c = MAT.flags[si % MAT.flags.length];
      // 长桌
      deco.box(MAT.wood, 3.2, 0.1, 1.25, st.x, 0.86, st.z);
      deco.box(MAT.white, 3.3, 0.04, 1.32, st.x, 0.945, st.z);
      [[-1.4, -0.5], [1.4, -0.5], [-1.4, 0.5], [1.4, 0.5]].forEach(function (o) { deco.cyl(MAT.dark, 0.04, 0.04, 0.82, 6, st.x + o[0], 0.41, st.z + o[1]); });
      // 遮阳棚（四柱 + 条纹棚顶）
      [[-1.7, -0.8], [1.7, -0.8], [-1.7, 0.8], [1.7, 0.8]].forEach(function (o) { deco.cyl(MAT.metal, 0.035, 0.035, 2.4, 6, st.x + o[0], 1.2, st.z + o[1]); });
      for (var sf = 0; sf < 6; sf++) deco.box(sf % 2 ? MAT.white : c, 0.58, 0.05, 2.0, st.x - 1.74 + sf * 0.58, 2.46, st.z);
      deco.box(c, 3.5, 0.16, 0.06, st.x, 2.36, st.z + 1.0);
      // 桌面货品
      for (var gi = 0; gi < 8; gi++) {
        var gx = st.x - 1.25 + (gi % 4) * 0.82, gz = st.z - 0.2 + Math.floor(gi / 4) * 0.45;
        if (st.k === 1) { deco.cyl(MAT.red, 0.13, 0.1, 0.18, 8, gx, 1.02, gz); deco.ico(MAT.leaf2, 0.16, gx, 1.14, gz, 1, 1.1, 1); }
        else if (st.k === 3 || st.k === 4) { deco.cyl(MAT.white, 0.12, 0.09, 0.14, 8, gx, 1.0, gz); deco.sphere(MAT.yellow, 0.09, gx, 1.1, gz, 1, 0.8, 1); }
        else { deco.box(MAT.flags[(gi + si) % 6], 0.3, 0.12 + (gi % 3) * 0.06, 0.3, gx, 1.0, gz); }
      }
      // 摊位招牌
      var tex = XF.world.mats.textTexture(st.n, { w: 384, h: 96, bg: '#2f4a3a', fg: '#fff4d8', size: 36 });
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.46), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      pl.position.set(st.x, 2.05, st.z + 1.02); scene.add(pl);
      addBox(st.x, st.z, 3.4, 1.6, 1.1, 'stall');
      L.stalls.push(st);
    });
    // 考据：小方趣生活1 第27章 交换集市分区牌 + 桌面小物（望远镜 / 机械青蛙 / 矿石盒）
    var zones = ['书摊', '童趣角', '家居区', '绿植角落', '自然科学角'];
    zones.forEach(function (zn, zi) {
      var zx = -56 + zi * 28, zz = -102;
      deco.cyl(MAT.woodDark, 0.05, 0.05, 1.4, 6, zx, 0.7, zz);
      var ztex = XF.world.mats.textTexture(zn, { w: 256, h: 96, bg: '#2f4a3a', fg: '#fff4d8', size: 36 });
      var zpl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshBasicMaterial({ map: ztex, toneMapped: false, side: THREE.DoubleSide }));
      zpl.position.set(zx, 1.35, zz); scene.add(zpl);
    });
    stalls.forEach(function (st, si) {
      if (si % 3 === 0) { // 望远镜模型
        deco.cyl(MAT.metal, 0.09, 0.11, 0.3, 10, st.x - 0.9, 1.05, st.z);
        deco.cyl(MAT.dark, 0.11, 0.11, 0.06, 10, st.x - 0.9, 1.22, st.z);
      } else if (si % 3 === 1) { // 机械青蛙
        deco.ico(MAT.leaf2, 0.14, st.x - 0.9, 1.02, st.z, 1.3, 0.7, 1);
        deco.sphere(MAT.dark, 0.035, st.x - 1.0, 1.12, st.z - 0.08, 1, 1, 1);
        deco.sphere(MAT.dark, 0.035, st.x - 0.8, 1.12, st.z - 0.08, 1, 1, 1);
      } else { // 矿石盒
        deco.box(MAT.woodDark, 0.4, 0.16, 0.3, st.x - 0.9, 1.0, st.z);
        deco.ico(MAT.stone, 0.08, st.x - 1.0, 1.12, st.z - 0.05, 1, 1.3, 1);
        deco.ico(MAT.stone, 0.07, st.x - 0.82, 1.1, st.z + 0.06, 1, 1.2, 1);
      }
    });
    // 广场：长桌 + 彩旗 + 鸽子
    var rng = U.rng(3388);
    for (var f = 0; f < 5; f++) {
      var fx0 = -60 + f * 30;
      for (var t2 = 0; t2 < 14; t2++) {
        var fxx = fx0 + t2 * 2.1;
        deco.box(MAT.flags[(f + t2) % 6], 0.26, 0.3, 0.02, fxx, 4.4 - Math.sin(t2 / 13 * Math.PI) * 0.7, -50 + f * 9);
      }
    }
    for (var pg = 0; pg < 60; pg++) {
      var gx2 = -70 + rng() * 140, gz2 = -225 + rng() * 130;
      if (Math.abs(gx2) < 16 && Math.abs(gz2 + 52) < 16) continue;
      deco.sphere(MAT.white, 0.09, gx2, 0.22, gz2, 1, 0.85, 1.3);
      deco.sphere(MAT.dark, 0.035, gx2 + 0.04, 0.33, gz2 + 0.08, 1, 1, 1);
    }
  }

  // ---------- 五、栖霞海岸绿道 ----------
  function buildWestGreenway(deco, scene) {
    var T = XF.world.terrain; if (!T) return;
    var P = XF.world.props;
    // 木栈道：沿海一线 + 通往沙滩的支路
    var deckY = 0.38;
    for (var dx = -1000; dx < -300; dx += 12) {
      deco.box(MAT.deck, 12.0, 0.12, 3.2, dx + 6, deckY, 1096);
    }
    deco.box(MAT.woodDark, 700, 0.16, 0.2, -650, deckY + 0.1, 1094.4);
    deco.box(MAT.woodDark, 700, 0.16, 0.2, -650, deckY + 0.1, 1097.6);
    var conns = [-980, -880, -780, -680, -580, -480, -380];
    conns.forEach(function (cx) {
      for (var cz = 1062; cz < 1096; cz += 6.4) deco.box(MAT.deck, 2.8, 0.1, 6.4, cx, deckY, cz);
    });
    // 木栈道护柱 + 看海长椅
    for (var bx0 = -990; bx0 < -320; bx0 += 42) {
      P.addBench(bx0, 1100.5, Math.PI);
      deco.box(MAT.woodDark, 1.8, 1.0, 0.12, bx0 + 8, 0.5, 1101.6);
    }
    // 遮阳伞 + 沙滩巾（沙带边缘）
    var rng = U.rng(7712);
    for (var ui = 0; ui < 14; ui++) {
      var ux = -950 + ui * 46 + rng() * 10, uz = 1196 + rng() * 26;
      var sd = T.sd(ux, uz);
      if (sd < -6) { uz += 40; }
      var fc = MAT.flags[ui % 6];
      deco.cyl(MAT.metal, 0.045, 0.05, 2.2, 6, ux, 1.1, uz);
      for (var pf = 0; pf < 6; pf++) {
        var a0 = pf / 6 * Math.PI * 2;
        deco.box(pf % 2 ? MAT.white : fc, 0.86, 0.04, 1.5, ux + Math.cos(a0) * 0.62, 2.18 + Math.sin(a0) * 0.1, uz + Math.sin(a0) * 0.62, a0);
      }
      deco.box(ui % 2 ? MAT.teal : MAT.red, 1.5, 0.03, 0.9, ux + 1.6, 0.28, uz + 0.8);
      addCyl(ux, uz, 0.3, 2.2, 'umbrella');
    }
    // 考据：小方趣生活1 第4/41章 沙滩玩具：小桶 + 小铲（沙带边缘，不入水）
    for (var toy = 0; toy < 6; toy++) {
      var tox = -920 + toy * 95 + rng() * 12, toz = 1210 + rng() * 26;
      if (T.sd(tox, toz) > -3) continue;
      deco.cyl(MAT.flags[toy % 6], 0.14, 0.11, 0.2, 8, tox, 0.1, toz);
      deco.box(MAT.woodDark, 0.05, 0.3, 0.1, tox + 0.2, 0.2, toz + 0.1, 0.4); // 小铲柄
      deco.box(MAT.flags[(toy + 2) % 6], 0.12, 0.05, 0.14, tox + 0.2, 0.36, toz + 0.1, 0.4); // 铲头
    }
    // 野餐桌
    [[-916, 1128], [-836, 1136], [-732, 1124], [-636, 1138], [-520, 1126], [-416, 1134]].forEach(function (pt, pi) {
      deco.box(MAT.wood, 1.9, 0.1, 0.9, pt[0], 0.78, pt[1]);
      [[-1.0, 0], [1.0, 0]].forEach(function (o) {
        deco.box(MAT.wood, 0.36, 0.08, 1.9, pt[0] + o[0], 0.46, pt[1]);
        deco.box(MAT.wood, 0.1, 0.72, 1.9, pt[0] + o[0] * 0.86, 0.4, pt[1]);
      });
      deco.box(MAT.woodDark, 0.12, 0.7, 0.12, pt[0], 0.36, pt[1]);
      addBox(pt[0], pt[1], 2.4, 2.0, 0.9, 'picnic');
    });
    // 排球场
    var vx = -770, vz = 1150;
    deco.box(MAT.sand, 13, 0.12, 8, vx, 0.1, vz);
    deco.cyl(MAT.metal, 0.06, 0.06, 2.4, 6, vx - 6, 1.2, vz);
    deco.cyl(MAT.metal, 0.06, 0.06, 2.4, 6, vx + 6, 1.2, vz);
    deco.box(MAT.white, 12, 0.02, 1.0, vx, 2.2, vz);
    addBox(vx, vz, 13.4, 8.4, 0.4, 'court');
    // 儿童游乐场
    var px2 = -560, pz2 = 1132;
    deco.box(MAT.sand, 12, 0.12, 9, px2, 0.1, pz2);
    deco.box(MAT.wood, 1.2, 0.1, 1.2, px2 - 3.2, 1.5, pz2);
    [[-3.7, -0.5], [-2.7, -0.5], [-3.7, 0.5], [-2.7, 0.5]].forEach(function (o) { deco.cyl(MAT.wood, 0.06, 0.06, 1.5, 6, px2 + o[0], 0.75, pz2 + o[1]); });
    deco.box(MAT.red, 1.5, 0.1, 0.7, px2 - 1.6, 0.72, pz2 + 0.3, 0.32);
    deco.box(MAT.yellow, 0.5, 0.5, 0.5, px2 - 0.4, 0.35, pz2 + 0.6);
    deco.cyl(MAT.blue, 0.06, 0.06, 2.4, 6, px2 + 1.4, 1.2, pz2 + 0.6);
    deco.cyl(MAT.blue, 0.06, 0.06, 2.4, 6, px2 + 3.4, 1.2, pz2 + 0.6);
    deco.box(MAT.blue, 2.1, 0.1, 0.1, px2 + 2.4, 2.3, pz2 + 0.6);
    [-0.7, 0.7].forEach(function (o) { deco.box(MAT.dark, 0.05, 1.4, 0.05, px2 + 2.4 + o, 1.55, pz2 + 0.6); deco.box(MAT.wood, 0.42, 0.08, 0.24, px2 + 2.4 + o, 0.86, pz2 + 0.6); });
    addBox(px2, pz2, 12.4, 9.4, 2.4, 'playground');
    // 考据：小方趣生活1 第16章 / 小方趣生活3 第122章 社区游乐场：彩虹贝壳滑梯 / 弹跳床 / 蘑菇座椅 / 遮阳棚 / 大榕树气根
    // 彩虹贝壳滑梯（塔 + 彩条滑道 + 贝壳顶）
    deco.box(MAT.wood, 1.1, 1.5, 1.1, px2 - 2.4, 0.85, pz2 - 1.6);
    [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].forEach(function (o) { deco.cyl(MAT.woodDark, 0.05, 0.05, 1.6, 6, px2 - 2.4 + o[0], 0.8, pz2 - 1.6 + o[1]); });
    for (var sl = 0; sl < 5; sl++) {
      var sm = MAT.flags[sl % 6];
      var seg = new THREE.BoxGeometry(1.5, 0.08, 0.5); seg.rotateZ(-0.5);
      seg.translate(px2 - 1.4 + sl * 0.18, 1.35 - sl * 0.22, pz2 - 1.2); deco.add(sm, seg);
    }
    deco.ico(MAT.shellPink, 0.6, px2 - 2.4, 1.75, pz2 - 1.6, 1, 0.7, 1); // 贝壳顶
    // 月球重力弹跳床（圆环护栏 + 弹面）
    var tpX = px2 + 3.8, tpZ = pz2 - 2.0;
    deco.cyl(MAT.dark, 1.25, 1.25, 0.12, 16, tpX, 0.2, tpZ);
    var ring = new THREE.TorusGeometry(1.25, 0.07, 6, 18); ring.rotateX(Math.PI / 2); ring.translate(tpX, 0.55, tpZ); deco.add(MAT.teal, ring);
    for (var tr = 0; tr < 6; tr++) { var ta = tr / 6 * 6.28; deco.cyl(MAT.metal, 0.03, 0.03, 0.5, 5, tpX + Math.cos(ta) * 1.25, 0.35, tpZ + Math.sin(ta) * 1.25); }
    // 蘑菇座椅 ×3
    [[px2 - 3.6, pz2 + 2.2], [px2 + 0.4, pz2 + 2.6], [px2 + 3.6, pz2 + 1.6]].forEach(function (mp, mi) {
      deco.cyl(MAT.white, 0.14, 0.18, 0.42, 8, mp[0], 0.21, mp[1]);
      deco.cone(MAT.flags[(mi + 2) % 6], 0.5, 0.3, 8, mp[0], 0.55, mp[1]);
    });
    // 彩色遮阳棚（四柱 + 条纹棚顶）
    [[px2 - 4.6, pz2 - 3.6], [px2 + 4.6, pz2 - 3.6], [px2 - 4.6, pz2 + 0.4], [px2 + 4.6, pz2 + 0.4]].forEach(function (o) { deco.cyl(MAT.metal, 0.05, 0.05, 2.6, 6, o[0], 1.3, o[1]); });
    for (var sh2 = 0; sh2 < 6; sh2++) deco.box(sh2 % 2 ? MAT.white : MAT.flags[sh2 % 6], 1.6, 0.05, 4.2, px2 - 3.9 + sh2 * 1.56, 2.66, pz2 - 1.6);
    // 大榕树（气根垂落）
    var trX = px2 - 5.2, trZ = pz2 + 3.4;
    deco.cyl(MAT.woodDark, 0.22, 0.34, 2.6, 7, trX, 1.3, trZ);
    deco.ico(MAT.leaf, 1.7, trX, 3.0, trZ, 1.15, 0.9, 1.15);
    deco.ico(MAT.leaf2, 1.2, trX + 0.9, 2.7, trZ - 0.5, 1, 0.85, 1);
    for (var rr = 0; rr < 5; rr++) { var ra = rr / 5 * 6.28; deco.cyl(MAT.woodDark, 0.025, 0.015, 1.1, 5, trX + Math.cos(ra) * 1.2, 2.2, trZ + Math.sin(ra) * 1.2); }
    // 夜光鼠尾草小丛 + 废弃小攀爬架 + 窗台机械盆栽
    for (var sg2 = 0; sg2 < 8; sg2++) { deco.cone(MAT.leaf3, 0.12, 0.5 + rng() * 0.3, 4, px2 - 5.6 + rng() * 2, 0.25, pz2 + 2.2 + rng() * 1.6); }
    deco.box(MAT.woodDark, 1.6, 0.1, 0.1, px2 + 5.0, 1.2, pz2 + 3.2, 0.2);
    deco.box(MAT.woodDark, 0.1, 1.4, 0.1, px2 + 4.3, 0.7, pz2 + 3.2, 0.2);
    deco.box(MAT.woodDark, 0.1, 1.4, 0.1, px2 + 5.7, 0.7, pz2 + 3.2, 0.2);
    var mpX = px2 - 4.6, mpZ = pz2 + 0.4;
    deco.cyl(MAT.red, 0.16, 0.13, 0.26, 10, mpX, 0.13, mpZ);
    deco.cyl(MAT.metal, 0.02, 0.02, 0.5, 5, mpX, 0.5, mpZ);
    deco.cone(MAT.leaf2, 0.12, 0.18, 6, mpX + 0.12, 0.72, mpZ);
    // 沙丘草（大量小草丛）
    for (var dg = 0; dg < 320; dg++) {
      var gx3 = -1000 + rng() * 700, gz3 = 1082 + rng() * 208;
      var sdd = T.sd(gx3, gz3);
      if (sdd > -3) continue;
      if (Math.abs(gz3 - 1096) < 3.5) continue;
      var hgt = 0.45 + rng() * 0.5;
      deco.cone(MAT.grassD, 0.16 + rng() * 0.1, hgt, 4, gx3, hgt / 2, gz3);
      if (dg % 3 === 0) deco.cone(MAT.leaf2, 0.14, hgt * 0.8, 4, gx3 + 0.3, hgt * 0.4, gz3 + 0.2);
    }
    // 海岸林带：把空旷草坪切成一块块林间空地（近处是树，不是一整片草）
    var connX = [-980, -880, -780, -680, -580, -480, -380];
    for (var ct = 0; ct < 140; ct++) {
      var tx3 = -1005 + rng() * 715, tz3 = 1102 + rng() * 76;
      var sdc = T.sd(tx3, tz3);
      if (sdc > -12) continue;
      if (Math.abs(tz3 - 1096) < 4.5) continue;
      var nearConn = false;
      for (var ci2 = 0; ci2 < connX.length; ci2++) if (Math.abs(tx3 - connX[ci2]) < 3.6) nearConn = true;
      if (nearConn) continue;
      if (nearFoot(tx3, tz3, 2.2) || nearRoad(tx3, tz3, 2.2)) continue;
      P.addTree(tx3, tz3, 1.15 + rng() * 0.85);
    }
    // 沙滩伞 & 躺椅（沿水线内侧成组）
    for (var bu = 0; bu < 16; bu++) {
      var bux = -980 + bu * 42 + rng() * 8, buz = 1230 + rng() * 34;
      if (T.sd(bux, buz) > -2) buz -= 12;
      var bc = MAT.flags[bu % 6];
      deco.cyl(MAT.metal, 0.05, 0.055, 2.3, 6, bux, 1.15, buz);
      for (var bp = 0; bp < 6; bp++) {
        var ba = bp / 6 * Math.PI * 2;
        deco.box(bp % 2 ? MAT.white : bc, 0.95, 0.04, 1.6, bux + Math.cos(ba) * 0.68, 2.28 + Math.sin(ba) * 0.1, buz + Math.sin(ba) * 0.68, ba);
      }
      deco.box(MAT.teal, 0.7, 0.06, 1.7, bux + 1.5, 0.22, buz + 0.5, 0.12);
      deco.box(MAT.white, 0.7, 0.06, 1.7, bux + 1.5, 0.22, buz + 1.9, 0.12);
      addCyl(bux, buz, 0.3, 2.3, 'beachumbrella');
    }
    // 绿道灌木丛
    for (var sb = 0; sb < 90; sb++) {
      var sx2 = -1000 + rng() * 660, sz2 = 1106 + rng() * 60;
      if (nearFoot(sx2, sz2, 2) || nearRoad(sx2, sz2, 2)) continue;
      var sc = 0.7 + rng() * 0.8;
      deco.ico(sb % 2 ? MAT.leaf : MAT.leaf2, sc, sx2, 0.42 * sc, sz2, 1.2, 0.85, 1.1);
      deco.ico(MAT.leaf3, sc * 0.7, sx2 + 0.4, 0.3 * sc, sz2 - 0.3, 1, 0.8, 1);
    }
    // 观海平台 + 救生圈 + 淋浴柱
    deco.box(MAT.deck, 12, 0.14, 8, -640, 0.28, 1206);
    [[-645, 1202], [-635, 1202], [-645, 1210], [-635, 1210]].forEach(function (o) { deco.cyl(MAT.woodDark, 0.08, 0.08, 1.1, 6, o[0], 0.83, o[1]); });
    deco.box(MAT.white, 12, 0.1, 0.1, -640, 1.42, 1202);
    deco.box(MAT.white, 12, 0.1, 0.1, -640, 1.42, 1210);
    addBox(-640, 1206, 12.4, 8.4, 1.5, 'pierdeck');
    [[-900, 1104], [-700, 1104], [-460, 1104]].forEach(function (sh) {
      deco.cyl(MAT.metal, 0.1, 0.1, 2.4, 8, sh[0], 1.2, sh[1]);
      deco.cyl(MAT.metal, 0.28, 0.28, 0.08, 10, sh[0], 2.42, sh[1]);
      deco.cyl(MAT.teal, 0.24, 0.24, 0.05, 10, sh[0], 0.26, sh[1]);
      addCyl(sh[0], sh[1], 0.3, 2.4, 'shower');
    });
    // 救生圈桩
    [[-960, 1116], [-760, 1116], [-500, 1116], [-360, 1116]].forEach(function (lp) {
      deco.cyl(MAT.red, 0.07, 0.07, 1.3, 6, lp[0], 0.65, lp[1]);
      var rg = new THREE.TorusGeometry(0.28, 0.08, 6, 14); rg.translate(lp[0], 1.28, lp[1]);
      deco.add(MAT.yellow, rg);
      addCyl(lp[0], lp[1], 0.2, 1.3, 'lifering');
    });
    // 考据：小方趣生活1 第41章 救生杆（长杆 + 钩）靠在救生圈桩旁
    [[-960, 1113.6], [-500, 1113.6]].forEach(function (rp) {
      deco.cyl(MAT.woodDark, 0.04, 0.045, 2.3, 6, rp[0], 1.15, rp[1]);
      var hook = new THREE.TorusGeometry(0.09, 0.025, 5, 10, Math.PI * 1.4); hook.rotateZ(Math.PI / 2); hook.translate(rp[0], 2.32, rp[1]);
      deco.add(MAT.metal, hook);
    });
    // 放风筝的人 + 风筝（远处）
    deco.cyl(MAT.dark, 0.14, 0.16, 1.2, 6, -700, 0.6, 1150);
    deco.sphere(MAT.red, 0.2, -700, 1.35, 1150, 1, 1.1, 1);
    deco.box(MAT.blue, 1.6, 0.06, 0.06, -700, 1.8, 1150, 0.6);
  }

  // ---------- 六、街角：护柱 / 花箱 / 自行车 ----------
  function buildCorners(deco) {
    var rng = U.rng(6621);
    (L.corners || []).forEach(function (c, ci) {
      var hwA = c.hwA + 1.0, hwB = c.hwB + 1.0;
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (sg, si) {
        var bx1 = c.x + sg[0] * (c.hwA + 1.5), bz1 = c.z + sg[1] * (c.hwB + 1.5);
        // 护柱两根
        deco.cyl(MAT.metal, 0.09, 0.11, 0.9, 8, bx1, 0.45, bz1);
        deco.cyl(MAT.metal, 0.09, 0.11, 0.9, 8, bx1 + sg[0] * 1.4, 0.45, bz1);
        addCyl(bx1, bz1, 0.16, 0.9, 'bollard');
        // 花箱
        if ((ci + si) % 2 === 0) {
          var fx = c.x + sg[0] * (c.hwA + 2.6), fz = c.z + sg[1] * (c.hwB + 2.6);
          if (freeSpot(fx, fz, 0.8)) {
            deco.box(MAT.woodDark, 2.0, 0.55, 0.8, fx, 0.28, fz);
            for (var fl = 0; fl < 5; fl++) {
              deco.ico(MAT.flags[(fl + ci) % 6], 0.16, fx - 0.72 + fl * 0.36, 0.62, fz, 1, 0.9, 1);
              deco.ico(MAT.leaf2, 0.14, fx - 0.72 + fl * 0.36 + 0.1, 0.54, fz + 0.12, 1, 0.9, 1);
            }
            addBox(fx, fz, 2.1, 0.9, 0.9, 'planter');
          }
        }
      });
    });
    // 自行车架（人行道上零星）
    var roads = XF.data.roads || [];
    roads.forEach(function (road, ri) {
      if (!road.main) return;
      var isEW = road.dir === 'ew';
      for (var p = road.from + 90; p < road.to - 90; p += 260) {
        var side = (Math.round(p / 260) % 2) ? 1 : -1;
        var x = isEW ? p : road.pos + side * (road.hw + 3.5);
        var z = isEW ? road.pos + side * (road.hw + 3.5) : p;
        if (!freeSpot(x, z, 1.0)) continue;
        deco.box(MAT.metal, 2.2, 0.06, 0.06, x, 0.5, z, isEW ? 0 : Math.PI / 2);
        for (var bk = 0; bk < 3; bk++) {
          var ox = isEW ? (bk - 1) * 0.7 : 0, oz = isEW ? 0 : (bk - 1) * 0.7;
          deco.cyl(MAT.dark, 0.32, 0.32, 0.05, 10, x + ox, 0.34, z + oz);
          deco.box(MAT.flags[(bk + ri) % 6], 0.9, 0.3, 0.08, x + ox, 0.62, z + oz, isEW ? 0 : Math.PI / 2);
        }
        addBox(x, z, isEW ? 2.4 : 0.8, isEW ? 0.8 : 2.4, 0.9, 'bikes');
      }
    });
  }

  // ---------- 七、荒岛海岸带：礁石 / 荒草 / 浮木 / 歪脖子树 ----------
  function buildWildCoast(deco) {
    var T = XF.world.terrain, P = XF.world.props;
    if (!T || !T.sd) return;
    var rng = U.rng(5150);
    for (var i = 0; i < 900; i++) {
      var x = -1020 + rng() * 2040, z = -540 + rng() * 1760;
      var d = T.sd(x, z);
      if (d > -4 || d < -86) continue;
      if (nearRoad(x, z, 2.5) || nearFoot(x, z, 2)) continue;
      var r2 = rng();
      if (r2 < 0.42) {
        var sc = 0.5 + rng() * 1.6;
        deco.ico(MAT.stone, sc, x, sc * 0.45, z, 1.2, 0.8, 1.05);
        deco.ico(MAT.stone, sc * 0.6, x + 0.5 * sc, sc * 0.28, z + 0.3 * sc, 1, 0.85, 1);
      } else if (r2 < 0.86) {
        var h3 = 0.5 + rng() * 0.9;
        deco.cone(MAT.grassD, 0.22 + rng() * 0.16, h3, 4, x, h3 / 2, z);
        if (rng() < 0.4) deco.cone(MAT.leaf3, 0.16, h3 * 0.7, 4, x + 0.25, h3 * 0.35, z - 0.2);
      } else {
        deco.box(MAT.woodDark, 1.6 + rng() * 1.4, 0.18, 0.26, x, 0.12, z, rng() * 3.14);
      }
    }
    // 荒岛沿线的歪脖子树（不密，贴着海岸）
    for (var t2 = 0; t2 < 130; t2++) {
      var tx = -1000 + rng() * 2000, tz = -530 + rng() * 1740;
      var dd = T.sd(tx, tz);
      if (dd > -10 || dd < -72) continue;
      if (nearRoad(tx, tz, 3) || nearFoot(tx, tz, 2)) continue;
      P.addTree(tx, tz, 0.8 + rng() * 0.7);
    }
  }

  // ---------- 入口 ----------
  L.build = function (scene) {
    if (L.ready) return;
    mats(); L._scene = scene;
    L.prepare();
    var root = new THREE.Group(); root.name = 'streetLife'; scene.add(root);
    var deco = new Deco();
    buildStops(deco);
    buildShopFronts(deco);
    buildMarket(deco, scene);
    buildWestGreenway(deco, scene);
    buildWildCoast(deco);
    buildCorners(deco);
    deco.flush(root, 'life');
    L.root = root;
    L.ready = true;
  };
})();
