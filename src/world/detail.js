/* 小方趣生活 · R15 画面完整度与室内精装（detail.js）
 * 1) 栖霞海岸绿道：野花海 / 圆形花坛 / 白色风车（旋转）/ 风之旅人式白石拱门装置 / 木凉亭 / 秋千 / 海滨彩旗 / 沙堡贝壳
 * 2) 全岛街道：人行道花箱（自动避开路口、建筑、已有街道家具）
 * 3) 室内全部房间：墙裙腰线 + 天花木梁 + 吸顶筒灯 + 挂钟 + 空调 + 绿植盆栽 + 彩色吊旗
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  var D = { spinners: [], orbs: [], planterSamples: [] };
  XF.world.detail = D;

  function std(c, r, m, e, ei) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.85 : r, metalness: m || 0, emissive: e || 0x000000, emissiveIntensity: ei === undefined ? 1 : ei }); }
  var MAT = {};
  function initMats() {
    MAT.wood = std(0x9c6a44, 0.8);
    MAT.woodDark = std(0x6b4a30, 0.82);
    MAT.white = std(0xf4f2ec, 0.72);
    MAT.stone = std(0xd6d1c3, 0.93, 0, 0x000000);
    MAT.stoneLight = std(0xefeade, 0.86);
    MAT.soil = std(0x6b4f36, 0.96);
    MAT.leaf = std(0x3f8f56, 0.86);
    MAT.leaf2 = std(0x58a868, 0.86);
    MAT.leaf3 = std(0x2f7a4c, 0.86);
    MAT.pot = std(0xb8673f, 0.8);
    MAT.red = std(0xd8402f, 0.72);
    MAT.metal = std(0x7c858d, 0.45, 0.5);
    MAT.sand = std(0xdec38e, 0.95);
    MAT.sandDark = std(0xc2a36c, 0.95);
    MAT.dark = std(0x333a41, 0.55, 0.3);
    MAT.glow = new THREE.MeshBasicMaterial({ color: 0xfff1cf });
    MAT.glowWarm = new THREE.MeshBasicMaterial({ color: 0xffe3a0 });
    MAT.orb = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
    MAT.cream = std(0xf6ecd9, 0.8);
    MAT.floorMat = 0;
    var pal = [0xff7fae, 0xffd23f, 0xfff6e8, 0xb48cff, 0xff9a4a, 0x6fd6ff];
    D.FLOWER_PAL = pal;
    for (var i = 0; i < pal.length; i++) MAT['fl' + i] = std(pal[i], 0.62, 0, pal[i], 0.16);
    // R42 写实 PBR：花坛土 / 石材
    MAT.soil.userData.pbrRole = 'dirt'; MAT.soil.userData.pbrTint = 0xb09676; MAT.soil.userData.pbrRepeat = [2, 2];
    MAT.stone.userData.pbrRole = 'rock'; MAT.stone.userData.pbrTint = 0xdad6cc; MAT.stone.userData.pbrRepeat = [2, 2];
    MAT.stoneLight.userData.pbrRole = 'paving'; MAT.stoneLight.userData.pbrTint = 0xefeade; MAT.stoneLight.userData.pbrRepeat = [2, 2];
  }

  // ---------- 小工具：按材质分桶合并 ----------
  function Deco() { this.entries = []; }
  Deco.prototype._e = function (mat) { for (var i = 0; i < this.entries.length; i++) if (this.entries[i].mat === mat) return this.entries[i]; var en = { mat: mat, geoms: [] }; this.entries.push(en); return en; };
  Deco.prototype.add = function (mat, geo) { this._e(mat).geoms.push(geo); return this; };
  Deco.prototype.box = function (mat, w, h, d, x, y, z) { var g = new THREE.BoxGeometry(w, h, d); g.translate(x || 0, y || 0, z || 0); return this.add(mat, g); };
  Deco.prototype.cyl = function (mat, rt, rb, h, seg, x, y, z) { var g = new THREE.CylinderGeometry(rt, rb, h, seg || 10); g.translate(x || 0, y || 0, z || 0); return this.add(mat, g); };
  Deco.prototype.sphere = function (mat, r, x, y, z, sx, sy, sz) { var g = new THREE.SphereGeometry(r, 9, 7); g.scale(sx || 1, sy || 1, sz || 1); g.translate(x || 0, y || 0, z || 0); return this.add(mat, g); };
  Deco.prototype.ico = function (mat, r, x, y, z, sx, sy, sz, rx, ry) { var g = new THREE.IcosahedronGeometry(r, 0); if (sx) g.scale(sx, sy || sx, sz || sx); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x || 0, y || 0, z || 0); return this.add(mat, g); };
  Deco.prototype.flush = function (parent, cast, receive, prefix) {
    for (var i = 0; i < this.entries.length; i++) {
      var en = this.entries[i]; if (!en.geoms.length) continue;
      var merged = U.mergeGeoms(en.geoms);
      var m = new THREE.Mesh(merged, en.mat);
      m.castShadow = cast !== false && !en.mat.isMeshBasicMaterial; m.receiveShadow = receive !== false;
      if (prefix) m.name = prefix + '_' + i;
      parent.add(m);
    }
    this.entries = [];
  };
  function triGeo(w, h) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, -h, 0], 3));
    g.computeVertexNormals();
    return g;
  }
  function flagMat(col) { return new THREE.MeshStandardMaterial({ color: col, roughness: 0.75, side: THREE.DoubleSide }); }
  var FLAG_COLS = [0xe8574a, 0xf6b73c, 0x3fa7d8, 0x5fc47a, 0xd48ee0, 0xff8a5c];

  // ================= 一、栖霞海岸绿道 =================
  function dressWestCoast(scene) {
    var T = XF.world.terrain; if (!T || !T.sd) return;
    var group = new THREE.Group(); group.name = 'westCoastDetail'; scene.add(group);
    var r = U.rng(9107), rnd = function (a, b) { return a + r() * (b - a); };
    var walkXs = [-968, -882, -796, -710, -624, -538, -452, -366, -290];
    var _shCache = {};
    function shoreAt(x) { var k = Math.round(x / 4) * 4; if (_shCache[k] === undefined) { var z = 1150; while (z < 1430 && !(T.sd(k, z) > 0)) z += 1; _shCache[k] = z; } return _shCache[k]; }
    function waterAt(x) { var z = shoreAt(x); while (z < 1460 && T.heightAt(x, z) > -1.36) z += 1; return z + 2.5; }
    var deco = new Deco();
    var flowers = []; // {x,y,z,s,c,rot}
    function scatter(x, z, baseY, n, rad, s0) {
      for (var i = 0; i < n; i++) {
        var a = r() * 6.283, rr = Math.sqrt(r()) * rad;
        flowers.push({ x: x + Math.cos(a) * rr, y: baseY, z: z + Math.sin(a) * rr, s: s0 * (0.75 + r() * 0.7), c: Math.floor(r() * 6), rot: r() * 6.28 });
      }
    }
    function blocked(x, z, pad) {
      pad = pad || 0;
      for (var i = 0; i < walkXs.length; i++) { if (z > 1094 && Math.abs(x - walkXs[i]) < 2.9 + pad) return true; }
      if (z > 1088 && x > -434 - pad && x < -370 + pad) return true; // 海底隧道观景廊
      if (Math.hypot(x + 570, z - 1118) < 9 + pad) return true; // 渔具屋
      return false;
    }
    // 风车 / 装置 / 凉亭 / 秋千 位置表（后面野花避让用）
    var spots = [];
    function inSpots(x, z, pad) { for (var i = 0; i < spots.length; i++) if (Math.hypot(x - spots[i][0], z - spots[i][1]) < spots[i][2] + (pad || 0)) return true; return false; }

    // ---- 1) 白色风车 ×4 ----
    var windmills = [[-930, 1108], [-760, 1100], [-648, 1112], [-332, 1102]];
    windmills.forEach(function (wm) {
      var x = wm[0], z = wm[1], gy = 0.07; spots.push([x, z, 2.6]);
      deco.cyl(MAT.white, 0.34, 0.88, 10.4, 12, x, gy + 5.2, z);
      deco.cyl(MAT.stoneLight, 1.08, 1.22, 0.42, 12, x, gy + 0.21, z);
      deco.cyl(MAT.stoneLight, 0.62, 0.72, 0.5, 12, x, gy + 10.5, z);
      deco.box(MAT.stoneLight, 0.5, 0.5, 0.95, x, gy + 10.55, z + 0.38); // 机舱鼻锥
      deco.box(MAT.woodDark, 0.06, 0.5, 0.06, x, gy + 11.2, z - 0.35); // 尾舵小杆
      // 旋转叶片（4 片，独立 Mesh 以便旋转）
      var bladeGeos = [];
      for (var k = 0; k < 4; k++) {
        var bg = new THREE.BoxGeometry(0.34, 5.2, 0.1); bg.translate(0, 2.95, 0);
        var sg = new THREE.BoxGeometry(0.62, 3.4, 0.06); sg.translate(0.36, 3.25, 0.01);
        var one = U.mergeGeoms([bg, sg]); one.rotateZ(k * Math.PI / 2 + 0.35);
        bladeGeos.push(one);
      }
      var bm = new THREE.Mesh(U.mergeGeoms(bladeGeos), MAT.white); bm.castShadow = true;
      bm.position.set(x, gy + 10.55, z + 0.7); group.add(bm);
      D.spinners.push({ mesh: bm, sp: rnd(0.35, 0.6) });
      var hub = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), MAT.stoneLight); hub.position.set(x, gy + 10.55, z + 0.76); group.add(hub);
      XF.world.addCircle(x, z, 0.95, 0, 6, 'windmill');
    });

    // ---- 2) 风之旅人式白石拱门装置 ×2 ----
    function monument(x, z) {
      spots.push([x, z, 6.2]);
      deco.cyl(MAT.stoneLight, 6.0, 6.3, 0.12, 28, x, 0.11, z);
      deco.cyl(MAT.stone, 4.7, 4.9, 0.2, 28, x, 0.17, z);
      var angs = [0.5, 2.05, 3.55, 5.05], hs = [5.4, 4.4, 5.8, 4.8];
      for (var i = 0; i < angs.length; i++) {
        var a = angs[i], px = x + Math.cos(a) * 3.5, pz = z + Math.sin(a) * 3.5, ph = hs[i];
        var til = (i % 2 ? 1 : -1) * 0.035;
        var pg = new THREE.BoxGeometry(0.95, ph, 0.62); pg.translate(0, ph / 2, 0); pg.rotateZ(til); pg.rotateY(-a + Math.PI / 2); pg.translate(px, 0.12, pz);
        deco.add(MAT.stoneLight, pg);
        var cap = new THREE.BoxGeometry(1.12, 0.26, 0.78); cap.translate(0, ph + 0.1, 0); cap.rotateZ(til); cap.rotateY(-a + Math.PI / 2); cap.translate(px, 0.12, pz);
        deco.add(MAT.white, cap);
        XF.world.addCircle(px, pz, 0.62, 0, 6, 'monument');
        // 红布幡挂在柱顶之间
        var a2 = angs[(i + 1) % angs.length], qx = x + Math.cos(a2) * 3.5, qz = z + Math.sin(a2) * 3.5;
        var mx = (px + qx) / 2, mz = (pz + qz) / 2, dx = qx - px, dz = qz - pz, len = Math.hypot(dx, dz);
        var cloth = new THREE.PlaneGeometry(len * 0.62, 1.5, 2, 1);
        var cp = cloth.attributes.position;
        for (var v = 0; v < cp.count; v++) { cp.setZ(v, Math.sin(cp.getX(v) * 1.7 + i) * 0.16); }
        cloth.computeVertexNormals();
        cloth.rotateY(Math.atan2(dz, dx) + Math.PI / 2); // 让布面顺着两柱连线
        cloth.translate(mx, Math.min(ph, hs[(i + 1) % angs.length]) - 0.55, mz);
        deco.add(MAT.red, cloth);
      }
      var orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), MAT.orb);
      orb.position.set(x, 2.9, z); group.add(orb);
      var orb2 = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.28, depthWrite: false }));
      orb2.position.set(x, 2.9, z); group.add(orb2);
      D.orbs.push({ m: orb, halo: orb2, baseY: 2.9, ph: x * 0.13 });
    }
    monument(-856, 1166); monument(-592, 1148);

    // ---- 3) 木凉亭 ×3 ----
    function gazebo(x, z) {
      spots.push([x, z, 3.6]);
      deco.cyl(MAT.wood, 2.7, 2.7, 0.12, 8, x, 0.13, z);
      for (var k = 0; k < 4; k++) {
        var a = Math.PI / 4 + k * Math.PI / 2, px = x + Math.cos(a) * 2.05, pz = z + Math.sin(a) * 2.05;
        deco.box(MAT.wood, 0.24, 3.1, 0.24, px, 1.67, pz);
        XF.world.addCircle(px, pz, 0.2, 0, 3.2, 'gazebo');
      }
      deco.box(MAT.woodDark, 4.6, 0.18, 0.18, x, 3.22, z - 2.05); deco.box(MAT.woodDark, 4.6, 0.18, 0.18, x, 3.22, z + 2.05);
      deco.box(MAT.woodDark, 0.18, 0.18, 4.6, x - 2.05, 3.22, z); deco.box(MAT.woodDark, 0.18, 0.18, 4.6, x + 2.05, 3.22, z);
      deco.add(MAT.woodDark, new THREE.ConeGeometry(3.65, 1.75, 4).rotateY(Math.PI / 4).translate(x, 4.15, z));
      deco.sphere(MAT.cream, 0.2, x, 5.12, z);
      // 亭内长椅
      deco.box(MAT.wood, 2.2, 0.09, 0.55, x, 0.62, z - 1.25); deco.box(MAT.wood, 2.2, 0.5, 0.09, x, 0.92, z - 1.5);
      // 亭边花丛
      scatter(x + 2.4, z + 1.6, 0.07, 8, 1.1, 1.1); scatter(x - 2.3, z - 1.4, 0.07, 6, 0.9, 1.05);
    }
    gazebo(-912, 1180); gazebo(-668, 1172); gazebo(-340, 1158);

    // ---- 4) 秋千 ×2 ----
    function swing(x, z) {
      spots.push([x, z, 2.6]); spots.push([x, z, 2.6]);
      [-1.7, 1.7].forEach(function (ox) {
        var lg = new THREE.BoxGeometry(0.14, 2.75, 0.14); lg.translate(0, 1.38, 0); lg.rotateZ(ox > 0 ? -0.28 : 0.28); lg.translate(x + ox, 0, z);
        deco.add(MAT.wood, lg);
        var lg2 = new THREE.BoxGeometry(0.14, 2.75, 0.14); lg2.translate(0, 1.38, 0); lg2.rotateZ(ox > 0 ? 0.28 : -0.28); lg2.translate(x + ox, 0, z);
        deco.add(MAT.wood, lg2);
        XF.world.addCircle(x + ox, z, 0.34, 0, 2.4, 'swing');
      });
      deco.box(MAT.woodDark, 3.9, 0.16, 0.16, x, 2.62, z);
      deco.box(MAT.metal, 0.05, 1.95, 0.05, x - 0.45, 1.6, z); deco.box(MAT.metal, 0.05, 1.95, 0.05, x + 0.45, 1.6, z);
      deco.box(MAT.red, 1.2, 0.09, 0.46, x, 0.62, z);
    }
    swing(-836, 1196); swing(-500, 1178);

    // ---- 5) 圆形花坛 ×7 ----
    var beds = [[-950, 1150], [-868, 1176], [-786, 1148], [-700, 1188], [-602, 1160], [-486, 1188], [-352, 1146]];
    beds.forEach(function (bd) {
      var x = bd[0], z = bd[1]; spots.push([x, z, 2.5]);
      deco.cyl(MAT.stoneLight, 2.05, 2.15, 0.44, 18, x, 0.29, z);
      deco.cyl(MAT.stone, 2.16, 2.2, 0.12, 18, x, 0.13, z);
      deco.cyl(MAT.soil, 1.86, 1.86, 0.08, 18, x, 0.52, z);
      scatter(x, z, 0.55, 14, 1.55, 1.25);
      XF.world.addCircle(x, z, 2.15, 0, 0.55, 'flowerbed');
    });

    // ---- 6) 海滨彩旗（沿步道内侧一排旗杆 + 三角彩旗）----
    var flagM = FLAG_COLS.map(flagMat);
    var tg = triGeo(0.42, 0.5);
    var poleXs = [];
    for (var px0 = -952; px0 <= -300; px0 += 44) poleXs.push(px0);
    var poleZ = [];
    poleXs.forEach(function (px) {
      var pz = shoreAt(px) - 9.2; poleZ.push(pz);
      deco.cyl(MAT.woodDark, 0.07, 0.1, 3.5, 6, px, 1.82, pz);
      deco.sphere(MAT.cream, 0.13, px, 3.66, pz);
    });
    for (var si = 0; si < poleXs.length - 1; si++) {
      var xa = poleXs[si], za = poleZ[si], xb = poleXs[si + 1], zb = poleZ[si + 1];
      var topY = 3.42, NF = 8;
      for (var fi = 0; fi < NF; fi++) {
        var t = (fi + 0.5) / NF, fx = xa + (xb - xa) * t, fz = za + (zb - za) * t;
        var sag = Math.sin(t * Math.PI) * 0.42;
        var fm = new THREE.Mesh(tg, flagM[(si * 3 + fi) % flagM.length]);
        fm.position.set(fx, topY - sag, fz); fm.rotation.y = Math.atan2(xb - xa, zb - za) + Math.PI / 2; fm.castShadow = false;
        group.add(fm);
      }
    }

    // ---- 7) 沙带上的沙堡 + 贝壳 ----
    var castleXs = [-940, -860, -745, -640, -520, -430, -320];
    castleXs.forEach(function (cx, ci) {
      var sz0 = shoreAt(cx), wz0 = waterAt(cx), cz = sz0 + (wz0 - sz0) * 0.52;
      var cy = Math.max(T.heightAt(cx, cz), -0.5);
      deco.cyl(MAT.sandDark, 0.72, 0.86, 0.24, 10, cx, cy + 0.1, cz);
      deco.cyl(MAT.sand, 0.42, 0.5, 0.46, 10, cx - 0.32, cy + 0.42, cz + 0.1);
      deco.cyl(MAT.sand, 0.36, 0.44, 0.66, 10, cx + 0.12, cy + 0.48, cz - 0.08);
      deco.cyl(MAT.sand, 0.3, 0.38, 0.36, 10, cx + 0.48, cy + 0.35, cz + 0.18);
      deco.add(MAT.sand, new THREE.ConeGeometry(0.36, 0.34, 10).translate(cx + 0.12, cy + 0.98, cz - 0.08));
      deco.add(MAT.sandDark, new THREE.ConeGeometry(0.3, 0.26, 10).translate(cx - 0.32, cy + 0.78, cz + 0.1));
      deco.box(MAT.woodDark, 0.035, 0.62, 0.035, cx + 0.12, cy + 1.42, cz - 0.08);
      deco.add(MAT.red, new THREE.PlaneGeometry(0.34, 0.2).translate(0.17, 0, 0).translate(cx + 0.12, cy + 1.62, cz - 0.08));
    });
    // 贝壳（小螺旋/扇贝）
    for (var sh = 0; sh < 26; sh++) {
      var sx = rnd(-965, -295), sz = shoreAt(sx); sz = sz + (waterAt(sx) - sz) * rnd(0.25, 0.8);
      var sy = T.heightAt(sx, sz) + 0.06;
      var mt = MAT['fl' + (sh % 6)];
      deco.sphere(mt, 0.11, sx, sy, sz, 1.2, 0.55, 1.0);
    }

    // ---- 8) 野花海（草坪上 520 簇，避让栈道/装置/花坛/建筑）----
    var placed = 0, tries = 0;
    while (placed < 2400 && tries < 24000) {
      tries++;
      var fx = rnd(-990, -268), fzMax = shoreAt(fx) - 8.2;
      var fz = rnd(1070, Math.max(1076, fzMax));
      if (blocked(fx, fz, 0.3) || inSpots(fx, fz, 0.2)) continue;
      // 用小块聚集分布更自然
      var cn = 2 + Math.floor(r() * 4);
      for (var q = 0; q < cn; q++) {
        var ax = fx + rnd(-0.85, 0.85), az = fz + rnd(-0.85, 0.85);
        if (blocked(ax, az, 0.2) || inSpots(ax, az, 0) || az > shoreAt(ax) - 7.6) continue;
        flowers.push({ x: ax, y: 0.07, z: az, s: rnd(0.75, 1.45), c: Math.floor(r() * 6), rot: r() * 6.28 });
      }
      placed++;
    }

    deco.flush(group, true, true, 'coast');
    buildFlowerInstances(group, flowers, 1.4);
  }

  // 野花实例化：茎 + 彩色八面体花头
  function buildFlowerInstances(parent, list, sizeK) {
    if (!list || !list.length) return;
    var stemGeo = new THREE.CylinderGeometry(0.014, 0.024, 0.32, 4); stemGeo.translate(0, 0.16, 0);
    var stemMat = std(0x3c854a, 0.9);
    var stems = new THREE.InstancedMesh(stemGeo, stemMat, list.length);
    var byCol = [[], [], [], [], [], []];
    for (var i = 0; i < list.length; i++) byCol[list[i].c % 6].push(list[i]);
    var headGeo = new THREE.OctahedronGeometry(0.088 * (sizeK || 1.3), 0);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), e = new THREE.Euler();
    for (var k = 0; k < list.length; k++) {
      var f = list[k];
      e.set(0, f.rot, 0); q.setFromEuler(e);
      m4.compose(p3.set(f.x, f.y, f.z), q, s3.set(f.s, f.s, f.s));
      stems.setMatrixAt(k, m4);
    }
    stems.instanceMatrix.needsUpdate = true; stems.castShadow = false; stems.receiveShadow = false; parent.add(stems);
    for (var c = 0; c < 6; c++) {
      var arr = byCol[c]; if (!arr.length) continue;
      var hm = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ color: D.FLOWER_PAL[c], roughness: 0.62, emissive: D.FLOWER_PAL[c], emissiveIntensity: 0.14 }), arr.length);
      for (var j = 0; j < arr.length; j++) {
        var ff = arr[j];
        e.set(0.2, ff.rot, 0.15); q.setFromEuler(e);
        m4.compose(p3.set(ff.x, ff.y + 0.33 * ff.s, ff.z), q, s3.set(ff.s * 1.18, ff.s * 0.82, ff.s * 1.18));
        hm.setMatrixAt(j, m4);
      }
      hm.instanceMatrix.needsUpdate = true; hm.castShadow = false; parent.add(hm);
    }
  }

  // ================= 二、全岛街道花箱 =================
  function dressStreet(scene) {
    var roads = XF.data.roads || []; if (!roads.length) return;
    var foot = (XF.world.city && XF.world.city.foot) || [];
    var cols = XF.world.colliders || [];
    var group = new THREE.Group(); group.name = 'streetPlanters'; scene.add(group);
    var deco = new Deco();
    var potMat = std(0xd9d2c4, 0.85, 0, 0x000000), potMat2 = std(0xb9794c, 0.82);
    var r = U.rng(5151), count = 0;
    function nearFoot(px, pz, pad) { for (var i = 0; i < foot.length; i++) { var f = foot[i]; if (Math.abs(px - f.x) < f.w / 2 + pad && Math.abs(pz - f.z) < f.d / 2 + pad) return true; } return false; }
    function nearCollider(px, pz, rad) {
      for (var i = 0; i < cols.length; i++) {
        var c = cols[i];
        if (c.type === 'circle') { if (Math.hypot(px - c.x, pz - c.z) < c.r + rad) return true; }
        else if (c.type === 'box' || c.type === 'obb') {
          var hw = (c.w || (c.maxX - c.minX)) / 2, hd = (c.d || (c.maxZ - c.minZ)) / 2;
          var cx0 = c.x !== undefined ? c.x : (c.minX + c.maxX) / 2, cz0 = c.z !== undefined ? c.z : (c.minZ + c.maxZ) / 2;
          if (Math.abs(px - cx0) < hw + rad && Math.abs(pz - cz0) < hd + rad) return true;
        }
      }
      return false;
    }
    function placePlanter(px, pz, isEW, style) {
      if (nearFoot(px, pz, 2.0) || nearCollider(px, pz, 1.5)) return false;
      var baseMat = style ? potMat : potMat2;
      var L = 2.7, W = 0.86;
      function geoBox(w, h, d, y, mat, gy) {
        var g = new THREE.BoxGeometry(isEW ? w : d, h, isEW ? d : w);
        g.translate(px, (gy || 0.1) + y, pz); deco.add(mat, g);
      }
      geoBox(L, 0.58, W, 0.29, baseMat, 0.1);
      geoBox(L + 0.08, 0.08, W + 0.08, 0.6, style ? potMat : potMat2, 0.1);
      geoBox(L - 0.24, 0.05, W - 0.2, 0.64, MAT.soil, 0.1);
      geoBox(L - 0.3, 0.24, W - 0.26, 0.77, (count % 2) ? MAT.leaf : MAT.leaf2, 0.1);
      geoBox(L - 0.36, 0.11, W - 0.34, 0.935, MAT.leaf3, 0.1);
      // 花朵（比绿篱略高，远看也能看到一排彩色花球）
      for (var fi = 0; fi < 8; fi++) {
        var off = -L * 0.40 + fi * (L * 0.80 / 7);
        var fx = isEW ? px + off : px + (r() - 0.5) * 0.34, fz = isEW ? pz + (r() - 0.5) * 0.34 : pz + off;
        var hg = new THREE.OctahedronGeometry(0.135, 0); hg.translate(fx, 1.05 + r() * 0.08, fz);
        deco.add(MAT['fl' + ((count * 3 + fi) % 6)], hg);
      }
      XF.world.addBox(px, pz, isEW ? L : W, isEW ? W : L, 0, 1.2, 'planter');
      D.planterSamples.push([px, pz, isEW ? 1 : 0, isEW ? 1 : 0]);
      count++; return true;
    }
    roads.forEach(function (rd) {
      var lenA = rd.from, lenB = rd.to, step = 43, idx = 0;
      // 路口避让表
      var crosses = [];
      roads.forEach(function (o) { if (o === rd || o.dir === rd.dir) return; if (o.pos > lenA && o.pos < lenB && rd.pos > o.from && rd.pos < o.to) crosses.push({ p: o.pos, hw: o.hw }); });
      for (var p = lenA + 22; p < lenB - 22; p += step, idx++) {
        var side = (idx % 2 === 0) ? 1 : -1;
        var ifMain = rd.hw >= 12; // 主干道两侧都放
        for (var rep = 0; rep < (ifMain ? 2 : 1); rep++) {
          var sd2 = rep === 0 ? side : -side;
          var along = p + (rep ? step * 0.5 : 0);
          if (along > lenB - 20) continue;
          var nearX = false;
          for (var ci = 0; ci < crosses.length; ci++) if (Math.abs(along - crosses[ci].p) < crosses[ci].hw + 11) { nearX = true; break; }
          if (nearX) continue;
          var px = rd.dir === 'ew' ? along : rd.pos + sd2 * (rd.hw + 3.2);
          var pz = rd.dir === 'ew' ? rd.pos + sd2 * (rd.hw + 3.2) : along;
          if (pz > 1032) continue; // 海滨路及以西绿道单独处理
          if (px > -720 && px < -400 && pz > 930 && pz < 1045) continue; // 小方家与方方家门前留净
          // 注意：terrain.sd(x,z) > 0 表示在海里/岛外，负值越大越靠岛心
          if (XF.world.terrain && XF.world.terrain.sd && XF.world.terrain.sd(px, pz) > -8) continue;
          placePlanter(px, pz, rd.dir === 'ew', (idx + rep) % 3 === 0);
        }
      }
    });
    deco.flush(group, true, true, 'planter');
    D.planterCount = count;
  }

  // ================= 三、室内全部房间精装 =================
  var H_MAP = { base: 2.7, convenience: 4.2, biduofan: 4.2, classroom: 4.6, digital: 4.6, observation: 4.8, mall_1f: 7.6, canteen: 5.0, generic_shop: 4.6 };
  var PAL = {
    base: { panel: 0xb99f7a, rail: 0xe0d0b2, beam: 0x7a5f3f, pot: 0xa85c38 },
    convenience: { panel: 0xdde6ea, rail: 0xf6fafc, beam: 0xcfd8de, pot: 0xb8673f },
    biduofan: { panel: 0xe6d0a8, rail: 0xf7eedc, beam: 0x8a5f3a, pot: 0xa85c38 },
    classroom: { panel: 0xd6e3d0, rail: 0xf3f8f1, beam: 0xdcd4be, pot: 0xb87a4f },
    digital: { panel: 0x2f3d4b, rail: 0x49a4d6, beam: 0x232d38, pot: 0x8a96a2 },
    mall_1f: { panel: 0xe2d8c6, rail: 0xf7f3ea, beam: 0xcabda3, pot: 0xc9beb0 },
    canteen: { panel: 0xe2d1b2, rail: 0xf7f0e2, beam: 0x9a6e46, pot: 0xa85c38 },
    generic_shop: { panel: 0xeadfc9, rail: 0xfbf5e9, beam: 0x9c7448, pot: 0xb8673f },
    shop_: { panel: 0xeadfc9, rail: 0xfbf5e9, beam: 0x9c7448, pot: 0xb8673f }
  };
  function palFor(id) { if (PAL[id]) return PAL[id]; if (id.indexOf('shop_') === 0) return PAL.shop_; return PAL.generic_shop; }
  function hFor(def) { if (H_MAP[def.id] !== undefined) return H_MAP[def.id]; if (def.id.indexOf('shop_') === 0) return 4.6; return (def.h || 3) + 1.0; }

  function dressInteriors() {
    var I = XF.world.interiors; if (!I || !I.defs) return;
    I.defs.forEach(function (def) {
      var g = def.group, w = def.w, d = def.d, h = hFor(def), id = def.id;
      if (!g) return;
      // R66：康岛酒店等自建内景没有声明 w/d（尺寸写在 build 内部），
      // 通用装修会拿 undefined 当尺寸生成 NaN 顶点（每帧刷 computeBoundingSphere 报错）。
      if (!(w > 0) || !(d > 0)) return;
      if (id === 'observation') { dressObservation(def, g, w, d, h); return; }
      if (id === 'mall_1f') return; // R17 新五层方岛中心商场自带完整装修，跳过旧的通用装修
      var pal = palFor(id);
      var grp = new THREE.Group(); grp.name = 'dress_' + id; g.add(grp);
      var deco = new Deco();
      var mPanel = std(pal.panel, 0.86), mRail = std(pal.rail, 0.72), mBeam = std(pal.beam, 0.82), mPot = std(pal.pot, 0.8);
      var mGlow = MAT.glow, mDark = std(0x2a2f35, 0.5, 0.3), mClock = new THREE.MeshBasicMaterial({ color: 0xfdfdf8 }), mClockArc = std(0x3b4c58, 0.5);
      var mAC = std(0xf7f8f9, 0.65), mVent = std(0xcfd6db, 0.7), mLeaf = MAT.leaf, mLeaf2 = MAT.leaf2, mLeaf3 = MAT.leaf3, mSoil = MAT.soil;
      var isMall = id === 'mall_1f';
      var isBase = id === 'base';
      // ---- 1) 墙裙腰线（下半墙护墙板 + 压条）；南墙居中留出大门开口 ----
      if (!isBase) {
        var dh2 = 0.92, dy2 = 0.14 + dh2 / 2, tt = 0.028;
        deco.box(mPanel, w - 0.06, dh2, tt, 0, dy2, -d / 2 + tt / 2 + 0.004); // 北墙
        var doorHalf = 1.35, sideW = (w / 2 - doorHalf);
        deco.box(mPanel, sideW, dh2, tt, -(doorHalf + sideW / 2), dy2, d / 2 - tt / 2 - 0.004); // 南墙左段
        deco.box(mPanel, sideW, dh2, tt, (doorHalf + sideW / 2), dy2, d / 2 - tt / 2 - 0.004);  // 南墙右段
        deco.box(mPanel, tt, dh2, d - 0.1, -w / 2 + tt / 2 + 0.004, dy2, 0); // 西墙
        deco.box(mPanel, tt, dh2, d - 0.1, w / 2 - tt / 2 - 0.004, dy2, 0);  // 东墙
        // 压条（腰线）
        var ry0 = 0.14 + dh2 + 0.03, rt = 0.05;
        deco.box(mRail, w - 0.04, rt, 0.05, 0, ry0, -d / 2 + 0.03);
        deco.box(mRail, sideW, rt, 0.05, -(doorHalf + sideW / 2), ry0, d / 2 - 0.03);
        deco.box(mRail, sideW, rt, 0.05, (doorHalf + sideW / 2), ry0, d / 2 - 0.03);
        deco.box(mRail, 0.05, rt, d - 0.08, -w / 2 + 0.03, ry0, 0);
        deco.box(mRail, 0.05, rt, d - 0.08, w / 2 - 0.03, ry0, 0);
      }
      // ---- 2) 天花木梁（净高大房间两条）----
      if (h >= 4.0 && !isMall) {
        deco.box(mBeam, w - 0.12, 0.17, 0.28, 0, h - 0.115, -d * 0.235);
        deco.box(mBeam, w - 0.12, 0.17, 0.28, 0, h - 0.115, d * 0.175);
      } else if (isMall) {
        for (var mb = -2; mb <= 2; mb++) deco.box(mBeam, 0.34, 0.3, d - 0.3, mb * 3.6, h - 0.16, 0);
      }
      // ---- 3) 吸顶筒灯（发光圆盘 2×3）----
      if (!isBase) {
        var lampX = [-w * 0.24, w * 0.24], lampZ = [-d * 0.3, 0, d * 0.3];
        for (var lx = 0; lx < 2; lx++) for (var lz = 0; lz < 3; lz++) {
          if (isMall && lz === 1) continue;
          var lg = new THREE.CylinderGeometry(0.24, 0.24, 0.05, 12); lg.translate(lampX[lx], h - 0.045, lampZ[lz]);
          deco.add(mGlow, lg);
          var ring = new THREE.TorusGeometry(0.25, 0.03, 5, 14); ring.rotateX(Math.PI / 2); ring.translate(lampX[lx], h - 0.058, lampZ[lz]);
          deco.add(mRail, ring);
        }
      }
      // ---- 4) 挂钟（东墙）----
      if (!isBase && id !== 'digital') {
        var ckZ = d * 0.20, ckY = Math.max(2.6, h - 1.55), ckX = w / 2 - 0.075;
        var cg = new THREE.CircleGeometry(0.34, 20); cg.rotateY(-Math.PI / 2); cg.translate(ckX, ckY, ckZ); deco.add(mClock, cg);
        var rg = new THREE.TorusGeometry(0.36, 0.035, 6, 22); rg.rotateY(Math.PI / 2); rg.translate(ckX - 0.01, ckY, ckZ); deco.add(mDark, rg);
        deco.box(mDark, 0.02, 0.2, 0.035, ckX - 0.02, ckY + 0.08, ckZ); // 分针
        deco.box(mDark, 0.02, 0.26, 0.04, ckX - 0.025, ckY + 0.02, ckZ + 0.12); // 时针（横）
        var cg3 = new THREE.CircleGeometry(0.045, 10); cg3.rotateY(-Math.PI / 2); cg3.translate(ckX - 0.03, ckY, ckZ); deco.add(mDark, cg3);
      }
      // ---- 5) 壁挂空调（西墙高处）----
      if (!isBase && w >= 9) {
        var acY = Math.min(h - 0.62, 4.0), acZ = d * 0.22, acX = -w / 2 + 0.16;
        deco.box(mAC, 0.28, 0.36, 1.15, acX, acY, acZ);
        deco.box(mVent, 0.02, 0.06, 0.92, acX + 0.15, acY - 0.1, acZ);
        deco.box(mVent, 0.02, 0.03, 0.6, acX + 0.15, acY - 0.04, acZ);
      }
      // ---- 6) 前角绿植盆栽（陶盆 + 三团叶子 + 小花）----
      if (!isBase) {
        var potR = id === 'classroom' ? 0.30 : 0.36;
        [[-(w / 2 - 0.8), d / 2 - 0.95], [w / 2 - 0.8, d / 2 - 0.95]].forEach(function (pc, pi) {
          var px = pc[0], pz = pc[1];
          deco.cyl(mPot, potR * 0.8, potR * 0.62, 0.52, 12, px, 0.26, pz);
          deco.cyl(mSoil, potR * 0.76, potR * 0.76, 0.05, 12, px, 0.53, pz);
          deco.ico(mLeaf, 0.44, px, 0.95, pz, 1.05, 0.95, 1.05, 0, pi * 1.3);
          deco.ico(mLeaf2, 0.34, px + 0.16, 1.25, pz - 0.08, 1, 1.05, 1, 0.4, pi * 2.1);
          deco.ico(mLeaf3, 0.30, px - 0.18, 1.18, pz + 0.1, 1, 1, 1, 0.2, pi + 0.7);
          deco.ico(mLeaf, 0.28, px + 0.02, 1.52, pz + 0.02, 1, 1.1, 1, 0.6, pi + 1.6);
          deco.add(MAT['fl' + ((pi + 2) % 6)], new THREE.OctahedronGeometry(0.085, 0).translate(px + 0.2, 1.48, pz + 0.08));
          deco.add(MAT['fl' + ((pi + 4) % 6)], new THREE.OctahedronGeometry(0.075, 0).translate(px - 0.14, 1.38, pz - 0.14));
          XF.world.addCircle(def.origin.x + px, def.origin.z + pz, potR + 0.1, 0, 1.5, 'int_plant');
        });
      }
      // ---- 7) 彩色吊旗（店铺/食堂/便利店/比多饭：两排三角旗 + 细绳）----
      var wantFlags = (id === 'generic_shop' || id.indexOf('shop_') === 0 || id === 'convenience' || id === 'biduofan' || id === 'canteen' || id === 'classroom');
      if (wantFlags) {
        var fmats = FLAG_COLS.map(flagMat), tgeo = triGeo(0.36, 0.42);
        var rowsZ = [d * 0.24, -d * 0.24];
        rowsZ.forEach(function (rz, ri) {
          var y0 = h - 0.5, x0 = -w / 2 + 0.45, x1 = w / 2 - 0.45, NF = 15;
          // 细绳
          deco.box(mDark, x1 - x0, 0.025, 0.025, 0, y0, rz);
          for (var fi = 0; fi < NF; fi++) {
            var t = (fi + 0.5) / NF, fx = x0 + (x1 - x0) * t, fy = y0 - Math.sin(t * Math.PI) * 0.26;
            var fm = new THREE.Mesh(tgeo, fmats[(ri * 4 + fi) % fmats.length]);
            fm.position.set(fx, fy, rz); fm.castShadow = false;
            grp.add(fm);
          }
        });
      }
      if (isBase) {
        // 秘密基地：只加暖色小串灯 + 一只小盆栽
        var bx0 = -2.1, bz0 = 1.35;
        deco.cyl(mPot, 0.2, 0.16, 0.3, 10, bx0, 0.15, bz0);
        deco.ico(mLeaf2, 0.26, bx0, 0.46, bz0, 1, 1, 1);
        deco.ico(mLeaf, 0.2, bx0 + 0.08, 0.68, bz0, 1, 1.1, 1);
      }
      deco.flush(grp, true, true, 'int');
    });
  }
  // 观景层：环形玻璃舱，只在天花板加一圈暖色小灯珠（不碰玻璃）
  function dressObservation(def, g, w, d, h) {
    var grp = new THREE.Group(); grp.name = 'dress_observation'; g.add(grp);
    var geo = new THREE.SphereGeometry(0.11, 8, 6), mat = new THREE.MeshBasicMaterial({ color: 0xffe9b8 });
    for (var i = 0; i < 16; i++) {
      var a = i / 16 * Math.PI * 2, m = new THREE.Mesh(geo, mat);
      m.position.set(Math.cos(a) * 5.9, 4.52, Math.sin(a) * 5.9); grp.add(m);
    }
  }

  // ================= 入口 & 动效 =================
  D.init = function (scene) {
    initMats();
    D.spinners = []; D.orbs = []; D.planterSamples = [];
    try { dressWestCoast(scene); } catch (e) { if (window.console) console.warn('coast detail:', e.message); }
    try { dressStreet(scene); } catch (e) { if (window.console) console.warn('street detail:', e.message); }
    try { dressInteriors(); } catch (e) { if (window.console) console.warn('interior detail:', e.message); }
  };
  D.update = function (dt) {
    var i, t = performance.now() * 0.001;
    for (i = 0; i < D.spinners.length; i++) D.spinners[i].mesh.rotation.z -= D.spinners[i].sp * dt;
    for (i = 0; i < D.orbs.length; i++) {
      var o = D.orbs[i], yy = o.baseY + Math.sin(t * 1.4 + o.ph) * 0.22;
      o.m.position.y = yy; o.halo.position.y = yy; o.halo.scale.setScalar(1 + Math.sin(t * 2.2 + o.ph) * 0.08);
    }
  };
})();