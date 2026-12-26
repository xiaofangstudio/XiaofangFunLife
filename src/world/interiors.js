/* 小方趣生活 · 室内场景系统
 * 所有室内搭建在城市之外（x≈6000 的独立空间），进入时瞬移；每个室内自带地面/墙体/家具碰撞、灯光与交互点。
 * 场景：小方家（1F 客厅/餐厅/厨房/楼梯/储物间 + 楼梯下秘密基地；2F 四间房）、便利店、比多饭、方岛学院教室、
 *       数码港手机店、方岛中心商场 1F、方岛之眼观景层、秘密基地。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var I = { list: {}, current: null, curOrigin: { x: 0, z: 0 }, exitPos: { x: -560, z: 991.8, y: 0.05, ry: 0 }, defs: [] };
  XF.world.interiors = I;
  var std = function (c, r, m, e) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.8 : r, metalness: m || 0, emissive: e || 0x000000 }); };
  function bx(g, w, h, d, x, y, z, mat, cast) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (cast) m.castShadow = true; g.add(m); return m; }
  function cyl(g, rt, rb, h, x, y, z, mat, seg) { var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat); m.position.set(x, y, z); g.add(m); return m; }
  function collBox(lx, lz, w, d, y0, y1, tag) { XF.world.addBox(I.curOrigin.x + lx, I.curOrigin.z + lz, w, d, y0, y1, tag || 'interior'); }
  function spot(def, id, lx, lz, r, label, action, opts) {
    opts = opts || {};
    def.spots.push({ id: id, x: I.curOrigin.x + lx, z: I.curOrigin.z + lz, y: opts.y, r: r, label: label, action: action, enter: opts.enter, lx: lx, lz: lz });
  }
  function shell(g, w, d, h, opt) {
    opt = opt || {};
    var floorMat = opt.floorMat || std(opt.floor || 0xc9a878, 0.7);
    var wallMat = opt.wallMat || std(opt.wall || 0xf3efe6, 0.9);
    var ceilMat = opt.ceilMat || std(0xf7f7f5, 0.95);
    // 地板
    var fl = bx(g, w, 0.12, d, 0, -0.06, 0, floorMat, false); fl.receiveShadow = true;
    // 天花板
    bx(g, w, 0.16, d, 0, h + 0.08, 0, ceilMat, false);
    // 墙（四面，厚 0.3）—— R61：南墙（入口墙）按照门洞真实切开，不再是一整面实墙+横板封门
    var doorW = opt.doorW === undefined ? 2.1 : opt.doorW, doorX = opt.doorX || 0, doorH = 2.22;
    var hasDoor = doorW > 0.2 && doorW < w - 0.2;
    bx(g, w + 0.6, h, 0.3, 0, h / 2, -d / 2 - 0.15, wallMat, false);
    bx(g, 0.3, h, d, -w / 2 - 0.15, h / 2, 0, wallMat, false);
    bx(g, 0.3, h, d, w / 2 + 0.15, h / 2, 0, wallMat, false);
    if (hasDoor) {
      var slX0 = -w / 2 - 0.3, slX1 = doorX - doorW / 2, srX0 = doorX + doorW / 2, srX1 = w / 2 + 0.3;
      if (slX1 - slX0 > 0.05) bx(g, slX1 - slX0, h, 0.3, (slX0 + slX1) / 2, h / 2, d / 2 + 0.15, wallMat, false);
      if (srX1 - srX0 > 0.05) bx(g, srX1 - srX0, h, 0.3, (srX0 + srX1) / 2, h / 2, d / 2 + 0.15, wallMat, false);
      if (h > doorH) bx(g, doorW, h - doorH, 0.3, doorX, doorH + (h - doorH) / 2, d / 2 + 0.15, wallMat, false);
    } else bx(g, w + 0.6, h, 0.3, 0, h / 2, d / 2 + 0.15, wallMat, false);
    // 踢脚线：R61 南墙（入口所在墙）在门洞处必须截断，不能一条横板横穿所有门口
    var skirt = std(opt.skirt || 0xe4ded2, 0.7);
    bx(g, w, 0.14, 0.06, 0, 0.07, -d / 2 + 0.03, skirt);
    if (hasDoor) {
      var lLen = (doorX - doorW / 2) - (-w / 2), rLen = (w / 2) - (doorX + doorW / 2);
      if (lLen > 0.08) bx(g, lLen, 0.14, 0.06, -w / 2 + lLen / 2, 0.07, d / 2 - 0.03, skirt);
      if (rLen > 0.08) bx(g, rLen, 0.14, 0.06, w / 2 - rLen / 2, 0.07, d / 2 - 0.03, skirt);
    } else bx(g, w, 0.14, 0.06, 0, 0.07, d / 2 - 0.03, skirt);
    bx(g, 0.06, 0.14, d, -w / 2 + 0.03, 0.07, 0, skirt); bx(g, 0.06, 0.14, d, w / 2 - 0.03, 0.07, 0, skirt);
    // 碰撞：地板 + 四面墙（南墙按门洞拆成左右两段，门洞留给真实门扇碰撞）
    collBox(0, 0, w + 2, d + 2, -1.0, 0.02, 'int_floor');
    collBox(0, -d / 2 - 0.3, w + 1, 0.6, 0, h + 1, 'int_wall');
    collBox(-w / 2 - 0.3, 0, 0.6, d + 1, 0, h + 1, 'int_wall');
    collBox(w / 2 + 0.3, 0, 0.6, d + 1, 0, h + 1, 'int_wall');
    if (hasDoor) {
      var clw = (doorX - doorW / 2) - (-w / 2 - 0.5), crw = (w / 2 + 0.5) - (doorX + doorW / 2);
      if (clw > 0.05) collBox((-w / 2 - 0.5 + (doorX - doorW / 2)) / 2, d / 2 + 0.3, clw, 0.6, 0, h + 1, 'int_wall');
      if (crw > 0.05) collBox((doorX + doorW / 2 + w / 2 + 0.5) / 2, d / 2 + 0.3, crw, 0.6, 0, h + 1, 'int_wall');
    } else collBox(0, d / 2 + 0.3, w + 1, 0.6, 0, h + 1, 'int_wall');
    // R61：真实可开关门扇（E 开/关 + 摆门动画 + 关闭时挡人），门框只留两侧立框与门楣，不再横板封住门洞
    if (hasDoor) {
      var frameM = std(opt.doorFrame || 0x7a5a3e, 0.55), leafM = std(opt.door || 0xb58356, 0.58);
      bx(g, 0.13, doorH + 0.12, 0.42, doorX - doorW / 2 - 0.065, (doorH + 0.12) / 2, d / 2 + 0.04, frameM);
      bx(g, 0.13, doorH + 0.12, 0.42, doorX + doorW / 2 + 0.065, (doorH + 0.12) / 2, d / 2 + 0.04, frameM);
      bx(g, doorW + 0.26, 0.13, 0.42, doorX, doorH + 0.065, d / 2 + 0.04, frameM);
      var dW2 = doorW - 0.08, dH2 = doorH - 0.06;
      var pivot = new THREE.Group(); pivot.position.set(doorX - doorW / 2 + 0.03, 0.03, d / 2 + 0.02); pivot.userData.keepHier = true; g.add(pivot);
      bx(pivot, dW2, dH2, 0.07, dW2 / 2, dH2 / 2, 0, leafM, true);
      var panelM = std(opt.doorPanel || 0x9c6d45, 0.62);
      bx(pivot, dW2 * 0.66, dH2 * 0.3, 0.09, dW2 / 2, dH2 * 0.3, 0, panelM, false);
      bx(pivot, dW2 * 0.66, dH2 * 0.3, 0.09, dW2 / 2, dH2 * 0.7, 0, panelM, false);
      if (opt.doorGlass) bx(pivot, dW2 * 0.5, dH2 * 0.24, 0.095, dW2 / 2, dH2 * 0.7, 0, XF.world.glass.mat('thick'), false);
      var hdM = std(0xe0c37a, 0.3, 0.72);
      bx(pivot, 0.06, 0.2, 0.11, dW2 - 0.13, dH2 * 0.46, 0.05, hdM, true);
      bx(pivot, 0.06, 0.2, 0.11, dW2 - 0.13, dH2 * 0.46, -0.05, hdM, true);
      var dc = { type: 'box', minX: I.curOrigin.x + doorX - doorW / 2 + 0.04, maxX: I.curOrigin.x + doorX + doorW / 2 - 0.04, minZ: I.curOrigin.z + d / 2 - 0.02, maxZ: I.curOrigin.z + d / 2 + 0.14, minY: 0, maxY: doorH, tag: 'int_door' };
      XF.world.colliders.push(dc);
      var cdef = I._buildDef;
      if (cdef) cdef._door = { pivot: pivot, open: false, k: 0, target: 0, col: dc, tag: 'int_door' };
    }
    // 吊顶灯带（发光面）
    var stripMat = new THREE.MeshBasicMaterial({ color: opt.lampColor || 0xfff3d8 });
    var n = Math.max(1, Math.round(w / 6));
    for (var i = 0; i < n; i++) {
      var lx = -w / 2 + (i + 0.5) * (w / n);
      bx(g, Math.min(1.6, w / n * 0.5), 0.05, 0.5, lx, h - 0.03, 0, stripMat, false);
    }
  }
  function addLight(g, x, y, z, color, intensity, dist) {
    var l = new THREE.PointLight(color || 0xfff0d8, intensity || 0.9, dist || 16, 1.6);
    l.position.set(x, y, z); g.add(l); return l;
  }
  // 墙上窗户（带窗框 + 夜晚发光/白天亮面的磨砂玻璃）
  function windowPane(g, x, y, z, w, h, rotY, opts) {
    opts = opts || {};
    var fr = std(0xffffff, 0.6), gl = opts.glass || XF.world.glass.mat('frost');
    var grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = rotY || 0; g.add(grp);
    bx(grp, w + 0.2, h + 0.2, 0.08, 0, 0, 0, fr);
    bx(grp, w, h, 0.1, 0, 0, 0, gl);
    bx(grp, 0.06, h, 0.14, 0, 0, 0, fr); bx(grp, w, 0.06, 0.14, 0, 0, 0, fr);
    if (opts.curtain) {
      var cm = std(opts.curtain, 0.9);
      bx(grp, w * 0.3, h + 0.3, 0.12, -w / 2 - w * 0.14, 0, 0.05, cm); bx(grp, w * 0.3, h + 0.3, 0.12, w / 2 + w * 0.14, 0, 0.05, cm);
    }
    return grp;
  }
  function signPlane(g, text, x, y, z, rotY, w, h, opt) {
    opt = opt || {};
    var tex = XF.world.mats.textTexture(text, { w: opt.tw || 512, h: opt.th || 96, bg: opt.bg || '#1d3346', fg: opt.fg || '#eaf6ff', size: opt.size || 48 });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = rotY || 0; g.add(m); return m;
  }
  function picture(g, title, sub, x, y, z, rotY, w, h, bg) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 192; var ctx = c.getContext('2d');
    ctx.fillStyle = bg || '#3d6a8a'; ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, 96, 256, 96);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(title, 128, 92);
    if (sub) { ctx.font = '20px sans-serif'; ctx.fillText(sub, 128, 130); }
    var t = new THREE.CanvasTexture(c);
    var fr = bx(g, w + 0.14, h + 0.14, 0.06, x, y, z, std(0x6b4a2f, 0.6)); fr.rotation.y = rotY || 0;
    var p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
    p.position.set(x, y, z); p.rotation.y = rotY || 0; p.translateZ(0.035); g.add(p);
  }

  // ================= R23：室内美化小摆件（一律贴墙/靠边，低件不堵门走道与交互点） =================
  // 盆栽：陶罐 + 两簇绿叶，y 为地面高度
  function decoPlant(g, x, y, z, s) {
    s = s || 1;
    cyl(g, 0.16 * s, 0.13 * s, 0.22 * s, x, y + 0.11 * s, z, std(0xb0694a, 0.7), 10);
    bx(g, 0.2 * s, 0.26 * s, 0.2 * s, x, y + 0.35 * s, z, std(0x4b7a3e, 0.8), false);
    bx(g, 0.12 * s, 0.2 * s, 0.12 * s, x + 0.09 * s, y + 0.52 * s, z, std(0x5d9a50, 0.8), false);
  }
  // 地毯：贴地薄片，不建碰撞
  function decoRug(g, x, z, w, d, col) { bx(g, w, 0.025, d, x, 0.03, z, std(col, 0.95), false); }
  // 发光灯条：贴墙/贴顶的细长发光面
  function decoStrip(g, x, y, z, w, col, ry) {
    var m = bx(g, w, 0.05, 0.05, x, y, z, new THREE.MeshBasicMaterial({ color: col }), false);
    if (ry) m.rotation.y = ry;
  }
  // 墙面层板：靠墙小搁板，摆几本立着的书/盒子（装饰陈列）
  function decoShelf(g, x, y, z, w, col, ry) {
    var m = bx(g, w, 0.06, 0.22, x, y, z, std(0x8a6a44, 0.8), false);
    if (ry) m.rotation.y = ry;
    for (var bi = 0; bi < Math.min(4, Math.round(w / 0.3)); bi++) {
      var bh = 0.22 + (bi % 3) * 0.05;
      bx(g, 0.1, bh, 0.18, x - w / 2 + 0.22 + bi * 0.24, y + 0.03 + bh / 2, z, std([0x4a88c0, 0xd85a4a, 0xe8b646, 0x5aa86a][bi % 4], 0.8), false);
    }
  }

  // ================= R16：商品小模型 / 价签 / 实体店员 =================
  function gBottle(g, x, y, z, col, s) { s = s || 1; var mt = std(col, 0.4, 0.05);
    var b = cyl(g, 0.075 * s, 0.085 * s, 0.26 * s, x, y + 0.13 * s, z, mt, 10);
    cyl(g, 0.04 * s, 0.075 * s, 0.06 * s, x, y + 0.29 * s, z, mt, 10);
    cyl(g, 0.036 * s, 0.036 * s, 0.05 * s, x, y + 0.345 * s, z, std(0xe8eef2, 0.4, 0.3), 8);
    cyl(g, 0.079 * s, 0.079 * s, 0.085 * s, x, y + 0.13 * s, z, std(0xfbf7ee, 0.6), 10); }
  function gCan(g, x, y, z, col, s) { s = s || 1;
    cyl(g, 0.072 * s, 0.072 * s, 0.19 * s, x, y + 0.095 * s, z, std(col, 0.35, 0.45), 12);
    cyl(g, 0.06 * s, 0.06 * s, 0.02 * s, x, y + 0.198 * s, z, std(0xd6dde2, 0.3, 0.8), 12);
    cyl(g, 0.074 * s, 0.074 * s, 0.07 * s, x, y + 0.1 * s, z, std(0xf8f4ea, 0.5), 12); }
  function gBag(g, x, y, z, col, s) { s = s || 1;
    bx(g, 0.27 * s, 0.34 * s, 0.11 * s, x, y + 0.17 * s, z, std(col, 0.55), false);
    bx(g, 0.272 * s, 0.09 * s, 0.115 * s, x, y + 0.26 * s, z, std(0xfff4da, 0.6), false);
    bx(g, 0.16 * s, 0.09 * s, 0.118 * s, x, y + 0.1 * s, z, std(0xffffff, 0.5), false); }
  function gBox(g, x, y, z, col, s) { s = s || 1;
    bx(g, 0.3 * s, 0.3 * s, 0.22 * s, x, y + 0.15 * s, z, std(col, 0.65), false);
    bx(g, 0.31 * s, 0.07 * s, 0.23 * s, x, y + 0.2 * s, z, std(0xfff1d6, 0.55), false);
    bx(g, 0.1 * s, 0.31 * s, 0.235 * s, x - 0.08 * s, y + 0.15 * s, z, std(0xffffff, 0.5), false); }
  function gJar(g, x, y, z, col, s) { s = s || 1;
    cyl(g, 0.075 * s, 0.075 * s, 0.15 * s, x, y + 0.075 * s, z, std(col, 0.4), 10);
    cyl(g, 0.08 * s, 0.08 * s, 0.035 * s, x, y + 0.17 * s, z, std(0xc9a24a, 0.4, 0.4), 10);
    cyl(g, 0.077 * s, 0.077 * s, 0.06 * s, x, y + 0.075 * s, z, std(0xfbf5e8, 0.6), 10); }
  function gBread(g, x, y, z, col, s) { s = s || 1;
    var b = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 10, 8), std(col, 0.7)); b.scale.set(1.25, 0.72, 0.9); b.position.set(x, y + 0.09 * s, z); g.add(b);
    bx(g, 0.18 * s, 0.02 * s, 0.03 * s, x, y + 0.178 * s, z, std(0xf7e2b6, 0.7), false); }
  function gFruit(g, x, y, z, col, leaf) {
    var f = new THREE.Mesh(new THREE.SphereGeometry(0.105, 9, 7), std(col, 0.6)); f.position.set(x, y + 0.105, z); g.add(f);
    if (leaf) { var lf = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 4), std(0x4f9a52, 0.8)); lf.position.set(x + 0.03, y + 0.225, z); lf.rotation.z = -0.5; g.add(lf); } }
  function gBowl(g, x, y, z, col) {
    cyl(g, 0.14, 0.09, 0.09, x, y + 0.045, z, std(0xf8f4ec, 0.4), 12);
    cyl(g, 0.125, 0.125, 0.02, x, y + 0.088, z, std(col, 0.5), 12); }
  // 把 THREE.Group 包成和 MBatch 一样的 box/cyl/sph 接口（面碗等小模型能在两种容器里复用）
  function GrpBatch(g) { this.g = g; this.m = {}; }
  GrpBatch.prototype._mat = function (c, r) { var k = c + '_' + (r || 0.6); if (!this.m[k]) this.m[k] = std(c, r || 0.6); return this.m[k]; };
  GrpBatch.prototype.box = function (w, h, d, x, y, z, c, rx, ry) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this._mat(c)); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry;
    m.position.set(x, y, z); this.g.add(m); return m;
  };
  GrpBatch.prototype.cyl = function (rt, rb, h, x, y, z, c, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), this._mat(c)); m.position.set(x, y, z); this.g.add(m); return m;
  };
  GrpBatch.prototype.sph = function (r, x, y, z, c, sy, sx, sz) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), this._mat(c)); m.scale.set(sx || 1, sy || 1, sz || 1); m.position.set(x, y, z); this.g.add(m); return m;
  };
  // 一碗端上来的面：碗 + 汤 + 面条 + 卤肉片 + 香菜 + 葱花 + 筷子（B 需支持 box/cyl/sph，y 是碗底高度）
  function noodleBowl(B, x, y, z, s) {
    s = s || 1;
    var R0 = 0.17 * s, HH = 0.1 * s, top = y + HH;
    B.cyl(R0, R0 * 0.58, HH, x, y + HH / 2, z, 0xf7f3ea, 16);                          // 碗身
    B.cyl(R0 * 1.05, R0 * 1.05, 0.013 * s, x, top + 0.006 * s, z, 0xe2ecf2, 16);        // 碗沿
    B.cyl(R0 * 0.84, R0 * 0.84, 0.022 * s, x, top - 0.008 * s, z, 0xd39a4e, 16);        // 汤
    for (var i = 0; i < 6; i++) {                                                       // 面条
      B.box(R0 * 1.42, 0.013 * s, 0.032 * s, x, top + 0.004 * s, z, i % 2 ? 0xf2e0a6 : 0xecd694, 0, i / 6 * Math.PI + 0.25);
    }
    var meat = [[-0.055, 0.035, 0.5], [0.05, -0.04, -0.45], [0.0, 0.062, 1.2]];
    for (var mi = 0; mi < 3; mi++) {                                                    // 卤肉片
      B.cyl(0.056 * s, 0.052 * s, 0.012 * s, x + meat[mi][0] * s, top + 0.018 * s + mi * 0.002 * s, z + meat[mi][1] * s, 0xa9623f, 10);
      B.cyl(0.062 * s, 0.062 * s, 0.004 * s, x + meat[mi][0] * s, top + 0.012 * s, z + meat[mi][1] * s, 0xe0b492, 10);
    }
    for (var ci = 0; ci < 4; ci++) {                                                    // 香菜
      B.sph(0.03 * s, x + (ci - 1.5) * 0.045 * s, top + 0.026 * s, z + (ci % 2 ? 0.05 : -0.042) * s, 0x4f9a52, 0.32, 1.5, 1.05);
    }
    for (var gi = 0; gi < 5; gi++) {                                                    // 葱花
      B.box(0.014 * s, 0.012 * s, 0.014 * s, x + (gi % 3 - 1) * 0.05 * s, top + 0.03 * s, z + (gi % 2 ? -0.06 : 0.07) * s, 0x74b95e);
    }
    for (var pi2 = 0; pi2 < 2; pi2++) {                                                 // 筷子
      B.box(0.019 * s, 0.019 * s, 0.37 * s, x + (pi2 ? 0.055 : -0.045) * s, top + 0.055 * s + pi2 * 0.013 * s, z + 0.03 * s, 0x8a5a33, 0, 0.42 + pi2 * 0.05);
    }
  }
  var G_TYPES = ['bottle', 'bag', 'box', 'can', 'jar'];
  function gStock(g, cols, x, y, z, idx, s) {
    var t = G_TYPES[idx % G_TYPES.length], c = cols[idx % cols.length]; s = s || 1;
    if (t === 'bottle') gBottle(g, x, y, z, c, s); else if (t === 'bag') gBag(g, x, y, z, c, s);
    else if (t === 'box') gBox(g, x, y, z, c, s); else if (t === 'can') gCan(g, x, y, z, c, s); else gJar(g, x, y, z, c, s); }
  function gPriceTag(g, x, y, z, w) { w = w || 0.2;
    bx(g, w, 0.09, 0.025, x, y, z, std(0xfff6cc, 0.5), false);
    bx(g, w * 0.5, 0.03, 0.03, x, y + 0.005, z + 0.002, std(0xd8503a, 0.6), false); }
  function gBasket(g, x, y, z, col) {
    bx(g, 0.52, 0.03, 0.36, x, y + 0.015, z, std(col, 0.6), false);
    bx(g, 0.52, 0.24, 0.03, x, y + 0.13, z - 0.17, std(col, 0.6), false); bx(g, 0.52, 0.24, 0.03, x, y + 0.13, z + 0.17, std(col, 0.6), false);
    bx(g, 0.03, 0.24, 0.34, x - 0.25, y + 0.13, z, std(col, 0.6), false); bx(g, 0.03, 0.24, 0.34, x + 0.25, y + 0.13, z, std(col, 0.6), false);
    bx(g, 0.4, 0.035, 0.03, x, y + 0.27, z, std(0x4c4c4c, 0.5), false); }
  var CLERK_OPT = {
    retail: { color: 0x58b6e6, hair: 'ponytail', hairColor: 0x1a5273, acc: 'hairpin_yellow', accColor: 0xffd23f, name: '店员姐姐', scale: 1.05 },
    noodle: { color: 0x3f92cc, hair: 'short', hairColor: 0x164563, acc: 'cap', accColor: 0xe8e2d2, name: '面馆师傅', scale: 1.1 },
    cafe: { color: 0x58b6e6, hair: 'bun', hairColor: 0x1a5273, glasses: true, name: '咖啡师', scale: 1.06 },
    market: { color: 0x3f92cc, hair: 'short', hairColor: 0x164563, name: '果铺老板', scale: 1.08 },
    salon: { color: 0x58b6e6, hair: 'curly', hairColor: 0x1a5273, acc: 'hairpin_yellow', accColor: 0xff8fb0, name: '造型师', scale: 1.07 },
    workshop: { color: 0x3f92cc, hair: 'sidepart', hairColor: 0x164563, glasses: true, name: '修理师傅', scale: 1.1 },
    care: { color: 0x58b6e6, hair: 'ponytail', hairColor: 0x1a5273, acc: 'hairpin_yellow', accColor: 0x8fd6ff, name: '宠物医生', scale: 1.05 },
    study: { color: 0x3f92cc, hair: 'bun', hairColor: 0x164563, glasses: true, name: '图书管理员', scale: 1.06 },
    flower: { color: 0x58b6e6, hair: 'twintails', hairColor: 0x1a5273, acc: 'bow', accColor: 0xff8fb0, name: '花店姐姐', scale: 1.04 },
    generic: { color: 0x58b6e6, hair: 'ponytail', hairColor: 0x1a5273, name: '店员', scale: 1.05 }
  };
  var CLERK_POS = {
    retail: [3.55, 1.92, -2.2], noodle: [2.4, -2.85, 0.15], cafe: [-1.75, -3.3, 0], market: [-3.75, 1.55, Math.PI / 2],
    salon: [2.4, 0.5, -0.75], workshop: [4.15, -2.95, -0.5], care: [3.55, -1.9, -1.0], study: [5.5, 0.3, -1.15],
    flower: [5.45, -0.55, -1.15], generic: [3.55, 1.92, -2.2]
  };
  var CLERK_LINE = {
    retail: '欢迎光临{name}！货架上的都能买，需要什么喊我一声。',
    noodle: '欢迎光临{name}！海鲜汤面刚出锅，来一碗？',
    cafe: '欢迎光临{name}！拿铁、可颂都是现做的，今天想喝点什么？',
    market: '{name}的水果都是今早刚到的，先尝后买啊！',
    salon: '欢迎来到{name}！手作发夹、护手霜这儿都有，也能约理发。',
    workshop: '{name}开门做生意，螺丝刀、胶带、电池都有，拿来我瞧瞧。',
    care: '欢迎光临{name}！创可贴、驱虫滴剂都有，家里有猫有狗尽管来。',
    study: '欢迎光临{name}！新书和文具都在架上，慢慢看。',
    flower: '欢迎光临{name}！向日葵和粉玫瑰今早刚到的。',
    generic: '欢迎光临{name}！随便看看，需要什么喊我一声。'
  };
  function addClerk(g, def, opt, x, z, ry, ryTotal, label, parent, atX, atZ) {
    if (!XF.actors || !XF.actors.FangActor) return null;
    // 兼容旧签名 (g, def, opt, x, z, ry, label)
    if (typeof ryTotal === 'string' || ryTotal === undefined) { label = ryTotal || label; ryTotal = ry; parent = null; atX = x; atZ = z; }
    opt = opt || {};
    var a = new XF.actors.FangActor(opt);
    var baseY = opt.y !== undefined ? opt.y : 0.07;
    a.group.position.set(x, baseY, z);
    a.group.rotation.y = ryTotal;
    (parent || g).add(a.group);
    if (XF.actors.npc && XF.actors.npc.labelSprite) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: XF.actors.npc.labelSprite(label || opt.name || '店员'), transparent: true, depthWrite: false }));
      var sy = (a.root && a.root.scale ? a.root.scale.y : 1);
      sp.scale.set(1.9, 0.475, 1); sp.position.set(x, baseY + sy * 0.96 + 0.34, z);
      g.add(sp);
    }
    if (!def.clerkList) def.clerkList = [];
    def.clerkList.push({ a: a, x: x, z: z, ry: ryTotal, y: baseY });
    if (!def.clerkActor) { def.clerkActor = a; def.clerkAt = { x: x, z: z, ry: ryTotal }; }
    return a;
  }
  function shopOpen(kind, fallbackTitle, fallbackLine) {
    if (!XF.ui || !XF.ui.shop) return;
    var title = (I.current && I.current.name) || fallbackTitle || '商铺';
    var line = (I.current && I.current._clerkLine) || fallbackLine || '';
    line = line.replace(/\{name\}/g, title);
    var sid = 'shop_' + kind; if (!XF.data.shops || !XF.data.shops[sid]) sid = 'shop_retail';
    XF.ui.shop.openShop(sid, null, { title: title, clerkLine: line, clerkName: '店员' });
  }

// ================= R17：方岛中心商场（真实 5 层商场） =================
  var MALL = {
    MW: 64, MD: 36, FH: 4.6, NF: 5, HW: 8, HD: 6, ROOF: 23.0, CR: 4,
    floors: [
      { name: '1F 潮流生活', sub: '数码 · 咖啡 · 花艺 · 水果 · 服务台 · 母婴室', color: '#f3e6cf' },
      { name: '2F 服饰天地', sub: '服饰 · 鞋履 · 箱包 · 运动 · 童装 · 美妆 · 书咖', color: '#f7e3ec' },
      { name: '3F 美食天地', sub: '海中捞火锅 · 面馆 · 烘焙 · 甜品 · 茶饮 · 用餐大厅', color: '#fbeed4' },
      { name: '4F 河马先生', sub: '河马先生会员店 · 仓储卖场 · 生鲜 · 零食 · 药房 · 宠物', color: '#e4f2df' },
      { name: '5F 千达影城 · 娱乐', sub: '千达影城 · 电玩城 · 抓娃娃 · 桌游吧', color: '#f3e6d2' }
    ]
  };
  function mallSurf(n) { return (n - 1) * MALL.FH + 0.02; }
  I.mallFloorAt = function (wy) {
    var f = Math.floor((wy + 1.15) / MALL.FH);
    if (f < 0) f = 0; if (f > MALL.NF - 1) f = MALL.NF - 1;
    return f;
  };
  function makeMallDef() {
    return {
      id: 'mall_1f', name: '方岛中心商场', isMall: true,
      w: MALL.MW, d: MALL.MD, h: MALL.ROOF,
      entry: { x: 0, z: 16.2, y: 0.06, ry: 0 },
      exitPos: { x: -200, z: 225.8, y: 0.2, ry: Math.PI },
      _mallFloors: MALL.floors,
      spots: [],
      build: function (g, def) { buildMall(g, def); }
    };
  }

  // ---- 顶点色合批器：整座商场几千个盒子/圆柱/球压成每层 2~3 个 draw call，保证丝滑不卡顿 ----
  function MBatch(basic) {
    this.pos = []; this.nor = []; this.col = []; this.idx = []; this.n = 0; this.basic = !!basic;
    this._c = new THREE.Color();
  }
  MBatch.prototype.xf = function (ox, oz, ry) {
    this.ox = ox || 0; this.oz = oz || 0; this.ry = ry || 0;
    if (this.ox !== this.ox || this.oz !== this.oz || this.ry !== this.ry) { try { console.error('MBatch.xf NaN', ox, oz, ry, new Error().stack.split('\n').slice(1, 4).join(' | ')); } catch (e) { } }
    this.cr = Math.cos(this.ry); this.sr = Math.sin(this.ry);
  };
  MBatch.prototype._v = function (x, y, z, nx, ny, nz, col) {
    if ((x !== x || y !== y || z !== z) && !this._nanWarn) { this._nanWarn = true; try { console.error('MBatch NaN param', x, y, z, new Error().stack.split('\n').slice(1, 5).join(' | ')); } catch (e) { } }
    if (this.ry) {
      var xr = x * this.cr + z * this.sr + (this.ox || 0), zr = -x * this.sr + z * this.cr + (this.oz || 0);
      var nxr = nx * this.cr + nz * this.sr, nzr = -nx * this.sr + nz * this.cr;
      x = xr; z = zr; nx = nxr; nz = nzr;
    } else if (this.ox) { x += this.ox; z += (this.oz || 0); }
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz);
    this._c.set(col); this.col.push(this._c.r, this._c.g, this._c.b);
    return this.n++;
  };
  MBatch.prototype.box = function (w, h, d, x, y, z, col, rx, ry) {
    var _bad = function (v) { return typeof v !== 'number' || v !== v; };
    if ((_bad(w) || _bad(h) || _bad(d) || _bad(x) || _bad(y) || _bad(z) || _bad(col)) && !this._nanWarnB) { this._nanWarnB = true; try { console.error('MBatch.box bad args ' + [w, h, d, x, y, z, col].join(',') + ' ' + new Error().stack.split('\n').slice(1, 6).join(' | ')); } catch (e) { } }
    var hx = w / 2, hy = h / 2, hz = d / 2;
    var crx = rx ? Math.cos(rx) : 1, srx = rx ? Math.sin(rx) : 0, cry = ry ? Math.cos(ry) : 1, sry = ry ? Math.sin(ry) : 0;
    function rot(px, py, pz) {
      if (rx) { var y1 = py * crx - pz * srx, z1 = py * srx + pz * crx; py = y1; pz = z1; }
      if (ry) { var x2 = px * cry + pz * sry, z2 = -px * sry + pz * cry; px = x2; pz = z2; }
      return [px, py, pz];
    }
    var self = this;
    function face(nx, ny, nz, pts) {
      var ids = [], nq = rot(nx, ny, nz);
      for (var i = 0; i < 4; i++) {
        var q = rot(pts[i][0], pts[i][1], pts[i][2]);
        ids.push(self._v(q[0] + x, q[1] + y, q[2] + z, nq[0], nq[1], nq[2], col));
      }
      self.idx.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
    }
    face(0, 0, 1, [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]]);
    face(0, 0, -1, [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]);
    face(1, 0, 0, [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]]);
    face(-1, 0, 0, [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]]);
    face(0, 1, 0, [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]]);
    face(0, -1, 0, [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]]);
  };
  MBatch.prototype.cyl = function (rt, rb, h, x, y, z, col, seg) {
    seg = seg || 10;
    if (typeof x !== 'number' || x !== x || typeof z !== 'number' || z !== z || typeof y !== 'number' || y !== y || typeof rt !== 'number' || rt !== rt || typeof rb !== 'number' || rb !== rb || typeof h !== 'number' || h !== h) { try { console.error('MBatch.cyl bad args ' + [rt, rb, h, x, y, z, col].join(',') + ' ' + new Error().stack.split('\n').slice(1, 5).join(' | ')); } catch (e) { } }
    var top = [], bot = [], i, a, c, s;
    for (i = 0; i < seg; i++) {
      a = i / seg * Math.PI * 2; c = Math.cos(a); s = Math.sin(a);
      top.push([rt * c, h / 2, rt * s, c, 0, s]); bot.push([rb * c, -h / 2, rb * s, c, 0, s]);
    }
    var self = this;
    function v(q, ox, oy, oz) { return self._v(ox + q[0], oy + q[1], oz + q[2], q[3], q[4], q[5], col); }
    for (i = 0; i < seg; i++) {
      var j = (i + 1) % seg;
      var t0 = v(top[i], x, y, z), t1 = v(top[j], x, y, z), b0 = v(bot[i], x, y, z), b1 = v(bot[j], x, y, z);
      this.idx.push(t0, t1, b1, t0, b1, b0);
    }
    var ct = this._v(x, y + h / 2, z, 0, 1, 0, col), cb = this._v(x, y - h / 2, z, 0, -1, 0, col);
    var tv = [], bv = [];
    for (i = 0; i < seg; i++) {
      a = i / seg * Math.PI * 2;
      tv.push(this._v(x + rt * Math.cos(a), y + h / 2, z + rt * Math.sin(a), 0, 1, 0, col));
      bv.push(this._v(x + rb * Math.cos(a), y - h / 2, z + rb * Math.sin(a), 0, -1, 0, col));
    }
    for (i = 0; i < seg; i++) { var jj = (i + 1) % seg; this.idx.push(ct, tv[jj], tv[i]); this.idx.push(cb, bv[i], bv[jj]); }
  };
  MBatch.prototype.sph = function (r, x, y, z, col, sy, sx, sz) {
    if (typeof r !== 'number' || r !== r || typeof x !== 'number' || x !== x || typeof y !== 'number' || y !== y || typeof z !== 'number' || z !== z) { try { console.error('MBatch.sph bad args ' + [r, x, y, z, col].join(',') + ' ' + new Error().stack.split('\n').slice(1, 5).join(' | ')); } catch (e) { } }
    var lon = 8, lat = 5, sy0 = sy || 1, sx0 = sx || 1, sz0 = sz || 1, self = this, grid = [];
    for (var i = 0; i <= lat; i++) {
      var th = i / lat * Math.PI, row = [];
      for (var j = 0; j <= lon; j++) {
        var ph = j / lon * Math.PI * 2;
        var nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph);
        row.push(self._v(x + nx * r * sx0, y + ny * r * sy0, z + nz * r * sz0, nx, ny, nz, col));
      }
      grid.push(row);
    }
    for (i = 0; i < lat; i++) for (j = 0; j < lon; j++) {
      var A = grid[i][j], B = grid[i][j + 1], C = grid[i + 1][j], D = grid[i + 1][j + 1];
      this.idx.push(A, B, C, B, D, C);
    }
  };
  MBatch.prototype.mesh = function (mat) {
    if (!this.n) return null;
    for (var i2 = 0; i2 < this.pos.length; i2++) { if (this.pos[i2] !== this.pos[i2]) { try { console.error('MBatch.mesh NaN detected ox=' + this.ox + ' oz=' + this.oz + ' ry=' + this.ry + ' cr=' + this.cr + ' sr=' + this.sr + ' n=' + this.n + ' at=' + i2 + ' near=' + this.pos.slice(Math.max(0, i2 - 9 - i2 % 9), i2 - i2 % 9 + 9).join(',') + ' tail=' + this.pos.slice(this.pos.length - 9).join(',')); } catch (e) { } break; } }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setIndex(this.idx);
    geo.computeBoundingSphere();
    if (!mat) mat = this.basic ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0.03 });
    var m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.matrixAutoUpdate = false;
    return m;
  };

  // 合批版商品小模型（与 R16 商品模型同款外形）
  function bgBottle(B, x, y, z, col, s) { s = s || 1; B.cyl(0.075 * s, 0.085 * s, 0.26 * s, x, y + 0.13 * s, z, col, 8); B.cyl(0.035 * s, 0.07 * s, 0.07 * s, x, y + 0.29 * s, z, col, 8); B.cyl(0.077 * s, 0.077 * s, 0.09 * s, x, y + 0.13 * s, z, 0xfbf7ee, 8); B.cyl(0.03 * s, 0.03 * s, 0.05 * s, x, y + 0.345 * s, z, 0xe8eef2, 6); }
  function bgCan(B, x, y, z, col, s) { s = s || 1; B.cyl(0.072 * s, 0.072 * s, 0.19 * s, x, y + 0.095 * s, z, col, 8); B.cyl(0.06 * s, 0.06 * s, 0.02 * s, x, y + 0.195 * s, z, 0xd6dde2, 8); B.cyl(0.074 * s, 0.074 * s, 0.08 * s, x, y + 0.095 * s, z, 0xf8f4ea, 8); }
  function bgBag(B, x, y, z, col, s) { s = s || 1; B.box(0.26 * s, 0.34 * s, 0.11 * s, x, y + 0.17 * s, z, col); B.box(0.265 * s, 0.09 * s, 0.114 * s, x, y + 0.26 * s, z, 0xfff4da); B.box(0.16 * s, 0.09 * s, 0.118 * s, x, y + 0.1 * s, z, 0xffffff); }
  function bgBox(B, x, y, z, col, s) { s = s || 1; B.box(0.28 * s, 0.3 * s, 0.2 * s, x, y + 0.15 * s, z, col); B.box(0.285 * s, 0.07 * s, 0.205 * s, x, y + 0.2 * s, z, 0xfff1d6); B.box(0.09 * s, 0.31 * s, 0.21 * s, x - 0.07 * s, y + 0.15 * s, z, 0xffffff); }
  function bgJar(B, x, y, z, col, s) { s = s || 1; B.cyl(0.075 * s, 0.075 * s, 0.15 * s, x, y + 0.075 * s, z, col, 8); B.cyl(0.08 * s, 0.08 * s, 0.04 * s, x, y + 0.17 * s, z, 0xc9a24a, 8); B.cyl(0.077 * s, 0.077 * s, 0.07 * s, x, y + 0.075 * s, z, 0xfbf5e8, 8); }
  function bgBread(B, x, y, z, col, s) { s = s || 1; B.sph(0.12 * s, x, y + 0.09 * s, z, col, 0.72, 1.25, 0.92); B.box(0.16 * s, 0.02 * s, 0.03 * s, x, y + 0.18 * s, z, 0xf7e2b6); }
  function bgFruit(B, x, y, z, col, leaf) { B.sph(0.105, x, y + 0.105, z, col, 1, 1, 1); if (leaf) { B.box(0.04, 0.07, 0.04, x + 0.03, y + 0.22, z, 0x4f9a52); } }
  function bgStock(B, cols, x, y, z, idx, s) {
    var t = G_TYPES[idx % G_TYPES.length], c = cols[idx % cols.length];
    if (t === 'bottle') bgBottle(B, x, y, z, c, s);
    else if (t === 'bag') bgBag(B, x, y, z, c, s);
    else if (t === 'box') bgBox(B, x, y, z, c, s);
    else if (t === 'can') bgCan(B, x, y, z, c, s);
    else bgJar(B, x, y, z, c, s);
  }

  function buildMall(g, def) {
    var MW = MALL.MW, MD = MALL.MD, FH = MALL.FH, NF = MALL.NF, HW = MALL.HW, HD = MALL.HD, ROOF = MALL.ROOF;
    var S = mallSurf;
    var WALL_H = FH - 0.36;
    var zStart = 7.0, nSt = 12, run = 1.0;
    var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
    var CR = MALL.CR, CX = HW + CR, CZ = HD + CR, X0 = -MW / 2, X1 = MW / 2, Z0 = -MD / 2, Z1 = MD / 2;

    // ---------- 合批容器 ----------
    var cB = new MBatch(), cG = new MBatch(), cGlass = new MBatch(), cGlow = new MBatch();
    var glassMat = XF.world.glass.mat('pane');
    var floorGroups = [];
    def._floorGroups = floorGroups;
    def._curFloor = 0;

    // ================= A. 外壳 / 楼板 / 屋顶 / 天窗 =================
    // 北、西、东外墙
    cB.box(MW + 0.8, ROOF + 1.0, 0.5, 0, ROOF / 2 - 0.4, -MD / 2 - 0.25, 0xe6ddca);
    cB.box(0.5, ROOF + 1.0, MD, -MW / 2 - 0.25, ROOF / 2 - 0.4, 0, 0xe6ddca);
    cB.box(0.5, ROOF + 1.0, MD, MW / 2 + 0.25, ROOF / 2 - 0.4, 0, 0xe6ddca);
    collBox(0, -MD / 2 - 0.3, MW + 1.4, 0.7, -2, ROOF + 2, 'mall_wall');
    collBox(-MW / 2 - 0.3, 0, 0.7, MD + 1.4, -2, ROOF + 2, 'mall_wall');
    collBox(MW / 2 + 0.3, 0, 0.7, MD + 1.4, -2, ROOF + 2, 'mall_wall');
    // 南外墙：1F 中间留 3.4m 入口（x ±1.7）
    var sideW = MW / 2 + 0.4 - 1.7, sideX = 1.7 + sideW / 2;
    cB.box(sideW, ROOF + 1.0, 0.5, -sideX, ROOF / 2 - 0.4, MD / 2 + 0.25, 0xe6ddca);
    cB.box(sideW, ROOF + 1.0, 0.5, sideX, ROOF / 2 - 0.4, MD / 2 + 0.25, 0xe6ddca);
    cB.box(3.4, ROOF + 1.0 - 3.15, 0.5, 0, 3.15 + (ROOF + 1.0 - 3.15) / 2 - 0.4, MD / 2 + 0.25, 0xe6ddca);
    collBox(-sideX, MD / 2 + 0.3, sideW, 0.7, -2, ROOF + 2, 'mall_wall');
    collBox(sideX, MD / 2 + 0.3, sideW, 0.7, -2, ROOF + 2, 'mall_wall');
    // 入口玻璃自动门（两扇对开，中间留缝）+ 隐形挡板，靠交互点离开商场
    cGlass.box(1.42, 2.86, 0.08, -0.82, 1.58, Z1 + 0.02, 0xcfeaf6);
    cGlass.box(1.42, 2.86, 0.08, 0.82, 1.58, Z1 + 0.02, 0xcfeaf6);
    cB.box(0.08, 3.0, 0.14, -1.66, 1.5, Z1 + 0.02, 0x9fb4c0); cB.box(0.08, 3.0, 0.14, 1.66, 1.5, Z1 + 0.02, 0x9fb4c0);
    cB.box(3.44, 0.12, 0.16, 0, 3.02, Z1 + 0.02, 0x9fb4c0);
    collBox(0, Z1 + 0.1, 3.5, 0.24, -0.2, 3.1, 'mall_wall');
    // 入口外立面招牌（朝南）
    signPlane(g, '方岛中心商场 · CENTRAL MALL', 0, 5.6, MD / 2 + 0.53, 0, 12.5, 1.5, { bg: '#123c54', fg: '#ffe9b8', size: 74, tw: 1024, th: 128 });

    // 1F 整板地面
    cB.box(MW, 0.34, MD, 0, S(1) - 0.17, 0, 0xdcd0bb);
    cB.box(MW - 1.2, 0.012, MD - 1.2, 0, S(1) + 0.006, 0, 0xefe6d4);
    collBox(0, 0, MW, MD, -1.2, S(1), 'mall_slab');
    // 1F 中庭地面拼花：圆环 + 放射装饰
    cB.cyl(5.4, 5.4, 0.02, 0, S(1) + 0.02, 0, 0xd6c5a5, 28);
    cB.cyl(4.6, 4.6, 0.024, 0, S(1) + 0.024, 0, 0xe9dcc2, 28);
    cB.cyl(2.6, 2.6, 0.028, 0, S(1) + 0.028, 0, 0xbfa886, 24);
    cB.cyl(1.2, 1.2, 0.034, 0, S(1) + 0.034, 0, 0x2f7d9c, 20);
    cB.cyl(0.7, 0.7, 0.05, 0, S(1) + 0.05, 0, 0xffe08a, 16);
    // 2F~5F 环形楼板
    var rings = [[0, (Z0 - HD) / 2, MW, -HD - Z0], [0, (HD + Z1) / 2, MW, Z1 - HD], [(X0 - HW) / 2, 0, -HW - X0, HD * 2], [(HW + X1) / 2, 0, X1 - HW, HD * 2]];
    for (var n = 2; n <= NF; n++) {
      for (var ri = 0; ri < 4; ri++) {
        var rg = rings[ri];
        cB.box(rg[2], 0.3, rg[3], rg[0], S(n) - 0.15, rg[1], 0xd8cdb9);
        collBox(rg[0], rg[1], rg[2], rg[3], S(n) - 0.45, S(n), 'mall_slab');
      }
    }
    // 屋顶环板 + 中庭天窗
    for (var rj = 0; rj < 4; rj++) {
      var rr = rings[rj];
      cB.box(rr[2], 0.34, rr[3], rr[0], ROOF - 0.17, rr[1], 0xd8cdb9);
    }
    cGlass.box(HW * 2 + 0.6, 0.08, HD * 2 + 0.6, 0, ROOF - 0.06, 0, 0xbfe6f7);
    for (var gx = -HW; gx <= HW; gx += 4) cB.box(0.18, 0.24, HD * 2 + 0.6, gx, ROOF - 0.22, 0, 0x9fb4c0);
    for (var gz = -HD; gz <= HD; gz += 3) cB.box(HW * 2 + 0.6, 0.24, 0.18, 0, ROOF - 0.22, gz, 0x9fb4c0);
    cB.box(HW * 2 + 0.8, 0.3, 0.3, 0, 22.5, -HD, 0xcfc0a6); cB.box(HW * 2 + 0.8, 0.3, 0.3, 0, 22.5, HD, 0xcfc0a6);
    cB.box(0.3, 0.3, HD * 2 + 0.6, -HW, 22.5, 0, 0xcfc0a6); cB.box(0.3, 0.3, HD * 2 + 0.6, HW, 22.5, 0, 0xcfc0a6);

    // 走廊地面砖 + 天花灯带（每层）
    for (var cf = 1; cf <= NF; cf++) {
      var cfy = S(cf);
      var strips = [[0, -(HD + CZ) / 2, CX * 2, CR], [0, (HD + CZ) / 2, CX * 2, CR], [-((HW + CX) / 2), 0, CR, HD * 2], [(HW + CX) / 2, 0, CR, HD * 2]];
      for (var si = 0; si < 4; si++) {
        var stp = strips[si];
        cB.box(stp[2], 0.012, stp[3], stp[0], cfy + 0.008, stp[1], 0xe7decc);
      }
      var ceilY = cfy + WALL_H;
      cGlow.box(CX * 2 - 3, 0.06, 0.22, 0, ceilY - 0.03, -(HD + CZ) / 2, 0xfff1d0);
      cGlow.box(CX * 2 - 3, 0.06, 0.22, 0, ceilY - 0.03, (HD + CZ) / 2, 0xfff1d0);
      cGlow.box(0.22, 0.06, HD * 2 - 2, -((HW + CX) / 2), ceilY - 0.03, 0, 0xfff1d0);
      cGlow.box(0.22, 0.06, HD * 2 - 2, (HW + CX) / 2, ceilY - 0.03, 0, 0xfff1d0);
      addLight(g, 0, cfy + 2.9, -7.0, 0xffe9c8, 0.55, 26);
      addLight(g, 0, cfy + 2.9, 7.0, 0xffe9c8, 0.55, 26);
    }

    // ================= B. 中庭玻璃围栏（2F~5F） =================
    function railX(x0, x1, z, fy) {
      var w = x1 - x0, cx = (x0 + x1) / 2;
      cGlass.box(w, 0.98, 0.06, cx, fy + 0.54, z, 0xcfeefb);
      cB.box(w + 0.04, 0.08, 0.12, cx, fy + 1.07, z, 0xb9c6ce);
      cB.box(w, 0.1, 0.14, cx, fy + 0.04, z, 0x8f9da6);
      var np = Math.max(2, Math.round(w / 1.8));
      for (var i = 0; i <= np; i++) cB.box(0.09, 1.02, 0.1, x0 + w * i / np, fy + 0.53, z, 0x9fb0ba);
      collBox(cx, z, w + 0.16, 0.2, fy, fy + 1.14, 'mall_rail');
    }
    function railZ(x, z0, z1, fy) {
      var w = z1 - z0, cz = (z0 + z1) / 2;
      cGlass.box(0.06, 0.98, w, x, fy + 0.54, cz, 0xcfeefb);
      cB.box(0.12, 0.08, w + 0.04, x, fy + 1.07, cz, 0xb9c6ce);
      cB.box(0.14, 0.1, w, x, fy + 0.04, cz, 0x8f9da6);
      var np = Math.max(2, Math.round(w / 1.8));
      for (var i = 0; i <= np; i++) cB.box(0.1, 1.02, 0.09, x, fy + 0.53, z0 + w * i / np, 0x9fb0ba);
      collBox(x, cz, 0.2, w + 0.16, fy, fy + 1.14, 'mall_rail');
    }
    for (var rf = 2; rf <= NF; rf++) {
      var rfy = S(rf);
      railZ(HW, -HD, HD, rfy);
      railZ(-HW, -HD, HD, rfy);
      railX(-4.2, HW, -HD, rfy);
      railX(-4.2, HW, HD, rfy);
    }

    // ================= C. 中庭双车道电动扶梯（R20：踏板真运转 + 镂空桁架，不挡楼下通道） =================
    var escAngle = Math.atan2(FH, 12.0), escLen = Math.sqrt(144 + FH * FH);
    var escAnim = [], escDummy = new THREE.Object3D();
    var escGroup = new THREE.Group(); escGroup.name = 'mall_escalators'; g.add(escGroup);
    var escTex = (function () {
      var cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
      var c2 = cv.getContext('2d');
      c2.fillStyle = '#9da9b1'; c2.fillRect(0, 0, 128, 128);
      c2.fillStyle = '#7f8c95'; for (var gi = 12; gi < 118; gi += 10) c2.fillRect(0, gi, 128, 4);
      c2.fillStyle = '#ffc93d'; c2.fillRect(0, 0, 128, 12); c2.fillRect(0, 116, 128, 12);
      c2.fillStyle = '#66737c'; c2.fillRect(0, 12, 128, 3); c2.fillRect(0, 113, 128, 3);
      var t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
    })();
    var escStepGeo = new THREE.BoxGeometry(1.48, 0.22, 0.985);
    var escStepMat = new THREE.MeshStandardMaterial({ map: escTex, roughness: 0.55, metalness: 0.22 });
    for (var ef = 0; ef < NF - 1; ef++) {
      var f0 = S(ef + 1), f1 = S(ef + 2), rise = (f1 - f0) / nSt;
      // 动态踏板：两条车道 × 12 级，InstancedMesh 一次绘制，每帧沿斜坡循环上行
      var inst = new THREE.InstancedMesh(escStepGeo, escStepMat, 24);
      inst.frustumCulled = false; escGroup.add(inst);
      escAnim.push({ mesh: inst, f0: f0, f1: f1, rise: rise, fl: ef });
      for (var lane = 0; lane < 2; lane++) {
        var xc = lane === 0 ? -7.1 : -5.3;
        for (var st = 0; st < nSt; st++) {
          var top = f0 + (st + 1) * rise, zc = zStart - st * run;
          // 只保留踏板本身 0.26m 厚的碰撞体：踏板下方是空的，人可以从扶梯桁架下面正常走过
          collBox(xc, zc, 1.5, 0.985, top - 0.26, top, 'esc');
        }
        // 底部梳齿板 + 顶部平台
        cB.box(1.52, 0.1, 0.9, xc, f0 + 0.04, 7.86, 0x4a545c);
        cB.box(1.3, 0.03, 0.16, xc, f0 + 0.1, 7.44, 0xffcf4d);
        collBox(xc, 7.86, 1.52, 0.9, f0 - 0.12, f0 + 0.09, 'esc');
      }
      cB.box(3.66, 0.22, 1.5, -6.2, f1 - 0.11, -5.25, 0xb4bec4);
      cB.box(3.5, 0.04, 1.3, -6.2, f1 + 0.02, -5.25, 0x4a545c);
      cB.box(1.3, 0.03, 0.14, -7.1, f1 + 0.045, -4.6, 0xffcf4d); cB.box(1.3, 0.03, 0.14, -5.3, f1 + 0.045, -4.6, 0xffcf4d);
      collBox(-6.2, -5.25, 3.66, 1.5, f1 - 0.45, f1, 'esc');
      // 两侧扶手玻璃 + 橡胶扶手带 + 底座
      var bxBal = -7.92, bxMid = -6.2, bxBal2 = -4.48;
      var balXs = [bxBal, bxMid, bxBal2];
      for (var bi = 0; bi < 3; bi++) {
        var bx0 = balXs[bi], cy0 = (f0 + f1) / 2;
        cGlass.box(0.08, 0.62, escLen, bx0, cy0 + 0.52, 1.4, 0xbfe9fa, escAngle);
        cB.box(0.17, 0.11, escLen, bx0, cy0 + 0.9, 1.4, 0x2e353b, escAngle);
        cB.box(0.15, 0.26, escLen, bx0, cy0 - 0.12, 1.4, 0x8d99a1, escAngle);
        cB.box(0.2, 0.95, 0.3, bx0, f0 + 0.5, 8.18, 0x8d99a1);
        cB.box(0.2, 0.95, 0.3, bx0, f1 + 0.5, -5.95, 0x8d99a1);
        cGlow.box(0.12, 0.12, 0.12, bx0, f0 + 1.02, 8.18, 0x5fe6ff);
      }
      // R20 镂空桁架：踏板的斜托梁 + 两侧边梁，下面完全通透（不再是实心三角）
      cB.box(3.3, 0.2, escLen, -6.2, (f0 + f1) / 2 - 0.33, 1.4, 0x5d6870, escAngle);
      cB.box(0.14, 0.46, escLen, -7.94, (f0 + f1) / 2 - 0.05, 1.4, 0x9aa6ae, escAngle);
      cB.box(0.14, 0.46, escLen, -4.46, (f0 + f1) / 2 - 0.05, 1.4, 0x9aa6ae, escAngle);
      // 支撑立柱：起步端落地两根（撑住桁架，下面依旧可以走人）
      cB.box(0.22, 1.5, 0.22, -7.94, f0 + 0.75, 3.4, 0x8d99a1); cB.box(0.22, 1.5, 0.22, -4.46, f0 + 0.75, 3.4, 0x8d99a1);
      // 扶梯口吊牌
      cB.box(2.8, 0.62, 0.1, -6.2, f0 + 3.2, 8.0, 0x123c54);
      cB.box(0.04, 0.9, 0.04, -7.4, f0 + 3.9, 8.0, 0x9fb0ba); cB.box(0.04, 0.9, 0.04, -5.0, f0 + 3.9, 8.0, 0x9fb0ba);
      signPlane(g, '↑ 电动扶梯 · 通往 ' + MALL.floors[ef + 1].name.split(' · ')[0], -6.2, f0 + 3.22, 8.07, 0, 2.66, 0.5, { bg: '#0f3d52', fg: '#8fe6ff', size: 36, tw: 512, th: 80 });
    }

    // ================= D. 每层观光电梯（扶梯右侧，楼层选择交互点） =================
    var liftSpots = [];
    function buildLift(n, fy) {
      var LZ = -CZ;
      // 电梯井背墙（北走廊东端 x 8.4~11.5）
      cB.box(3.12, WALL_H, 0.24, 9.95, fy + WALL_H / 2, LZ - 0.12, 0xd5c8af);
      collBox(9.95, LZ - 0.12, 3.12, 0.3, fy, fy + WALL_H, 'mall_wall');
      // 不锈钢门套 + 双门
      cB.box(2.24, 2.76, 0.14, 10.0, fy + 1.38, LZ + 0.03, 0x9aa6ae);
      cB.box(0.92, 2.56, 0.06, 9.54, fy + 1.28, LZ + 0.11, 0xc7d1d7);
      cB.box(0.92, 2.56, 0.06, 10.46, fy + 1.28, LZ + 0.11, 0xc7d1d7);
      cB.box(0.05, 2.56, 0.075, 10.0, fy + 1.28, LZ + 0.12, 0x3d4850);
      cB.box(1.5, 0.42, 0.1, 10.0, fy + 3.02, LZ + 0.05, 0x2a333a);
      cGlow.box(0.62, 0.28, 0.04, 10.0, fy + 3.02, LZ + 0.11, 0x1a2a36);
      // 呼梯按钮
      cB.box(0.18, 0.36, 0.06, 8.95, fy + 1.16, LZ + 0.03, 0x3d4850);
      cGlow.box(0.09, 0.09, 0.04, 8.95, fy + 1.24, LZ + 0.07, 0xffc040);
      cGlow.box(0.09, 0.09, 0.04, 8.95, fy + 1.08, LZ + 0.07, 0xd0d9de);
      // 楼层数字牌 + 观光电梯铭牌
      signPlane(g, n + 'F', 10.0, fy + 3.03, LZ + 0.18, 0, 0.62, 0.3, { bg: '#12222e', fg: '#ffd66b', size: 58, tw: 128, th: 64 });
      signPlane(g, '观光电梯 · ' + MALL.floors[n - 1].name, 10.05, fy + 3.62, LZ + 0.04, 0, 2.7, 0.34, { bg: '#123c54', fg: '#eaf8ff', size: 34, tw: 512, th: 72 });
      spot(def, 'lift_' + n, 9.9, LZ + 1.6, 2.5, '电梯 · 选择楼层', 'mall_lift', { y: fy + 0.9 });
      liftSpots.push({ x: 9.9, z: LZ + 1.65, y: fy + 0.06, ry: Math.PI });
    }
    for (var lf = 1; lf <= NF; lf++) buildLift(lf, S(lf));
    def._mallLift = liftSpots;

    // ================= E. 中庭吊旗 / 全息光影巨龙 / 电子祈福签 =================
    cB.box(0.05, 5.4, 0.05, -6.8, 19.9, 4.4, 0x9fb0ba); cB.box(0.05, 5.4, 0.05, 6.8, 19.9, 4.4, 0x9fb0ba);
    (function () {
      var tex = XF.world.mats.textTexture('方岛中心商场 · CENTRAL MALL   |   1F 潮流 · 2F 服饰 · 3F 美食 · 4F 河马先生 · 5F 千达影城', { w: 1280, h: 128, bg: '#123c54', fg: '#ffe9b8', size: 46 });
      var bm = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 1.44), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }));
      bm.position.set(0, 17.2, 4.4); g.add(bm);
    })();
    // 全息龙
    var dragon = new THREE.Group(); dragon.position.set(0, 13.2, 0); g.add(dragon);
    var dMatA = new THREE.MeshBasicMaterial({ color: 0x59e6ff, transparent: true, opacity: 0.9, toneMapped: false });
    var dMatB = new THREE.MeshBasicMaterial({ color: 0xb08bff, transparent: true, opacity: 0.85, toneMapped: false });
    var dMatC = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.96, toneMapped: false });
    var dsegs = [];
    for (var di = 0; di < 26; di++) {
      var dr = di === 0 ? 0.56 : Math.max(0.12, 0.44 - di * 0.013);
      var dm = new THREE.Mesh(new THREE.SphereGeometry(dr, 8, 6), di === 0 ? dMatC : (di % 2 ? dMatA : dMatB));
      dragon.add(dm); dsegs.push(dm);
    }
    var dh1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.52, 5), dMatC); dh1.position.set(0.26, 0.44, 0.06); dh1.rotation.z = -0.38; dsegs[0].add(dh1);
    var dh2 = dh1.clone(); dh2.position.x = -0.26; dh2.rotation.z = 0.38; dsegs[0].add(dh2);
    var de1 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff })); de1.position.set(0.2, 0.14, 0.44); dsegs[0].add(de1);
    var de2 = de1.clone(); de2.position.x = -0.2; dsegs[0].add(de2);
    var dw1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.7), dMatC); dw1.position.set(0.16, -0.12, 0.62); dsegs[0].add(dw1);
    var dw2 = dw1.clone(); dw2.position.x = -0.16; dsegs[0].add(dw2);
    // 电子祈福签（金色流星雨向上升入龙身）
    var signs = [];
    var signMat = new THREE.MeshBasicMaterial({ color: 0xffd66b, transparent: true, opacity: 0.9, toneMapped: false });
    for (var qi = 0; qi < 34; qi++) {
      var qm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.03), signMat);
      dragon.add(qm);
      signs.push({ m: qm, a: qi * 2.399, r: 1.2 + (qi % 7) * 0.62, sp: 1.1 + (qi % 5) * 0.26, off: qi * 1.7, h0: -12.6 });
    }
    addLight(g, 0, 15.5, 0, 0x8fe6ff, 0.85, 36);

    // ================= F. 单层房间墙体生成（合批进该层壳组） =================
    function buildRoomShell(r, fy, sB, sG, sg) {
      var noGlass = !!r.noGlass || r.theme === 'lobby';
      var bulk = r.acc || 0x2b4356, wall = r.wall || 0xf2ecdf;
      var style = noGlass ? 'solid' : 'glass';
      function segX(x0, x1, z, kind) {
        var w = x1 - x0; if (w < 0.06) return; var cx = (x0 + x1) / 2;
        if (kind === 'glass') {
          sB.box(w, 0.16, 0.22, cx, fy + 0.08, z, 0xd8c7a6);
          sG.box(w - 0.06, 2.56, 0.08, cx, fy + 1.44, z, 0xcfeaf6);
          var nm = Math.max(1, Math.round(w / 2.1));
          for (var i = 0; i <= nm; i++) sB.box(0.08, 2.64, 0.16, x0 + 0.05 + (w - 0.1) * i / nm, fy + 1.47, z, 0xcfb993);
          sB.box(w, 0.12, 0.22, cx, fy + 2.82, z, 0xcfb993);
          sB.box(w, WALL_H - 2.88, 0.22, cx, fy + 2.88 + (WALL_H - 2.88) / 2, z, bulk);
        } else sB.box(w, WALL_H, 0.24, cx, fy + WALL_H / 2, z, wall);
        collBox(cx, z, w, 0.26, fy, fy + WALL_H, 'mall_wall');
      }
      function segZ(z0, z1, x, kind) {
        var w = z1 - z0; if (w < 0.06) return; var cz = (z0 + z1) / 2;
        if (kind === 'glass') {
          sB.box(0.22, 0.16, w, x, fy + 0.08, cz, 0xd8c7a6);
          sG.box(0.08, 2.56, w - 0.06, x, fy + 1.44, cz, 0xcfeaf6);
          var nm = Math.max(1, Math.round(w / 2.1));
          for (var i = 0; i <= nm; i++) sB.box(0.16, 2.64, 0.08, x, fy + 1.47, z0 + 0.05 + (w - 0.1) * i / nm, 0xcfb993);
          sB.box(0.22, 0.12, w, x, fy + 2.82, cz, 0xcfb993);
          sB.box(0.22, WALL_H - 2.88, w, x, fy + 2.88 + (WALL_H - 2.88) / 2, cz, bulk);
        } else sB.box(0.24, WALL_H, w, x, fy + WALL_H / 2, cz, wall);
        collBox(x, cz, 0.26, w, fy, fy + WALL_H, 'mall_wall');
      }
      function headX(gapC, z) {
        var b = style === 'glass' ? bulk : wall;
        sB.box(1.9, WALL_H - 2.72, 0.22, gapC, fy + 2.72 + (WALL_H - 2.72) / 2, z, b);
        sB.box(0.1, 2.74, 0.3, gapC - 0.95, fy + 1.37, z, 0xcfb993); sB.box(0.1, 2.74, 0.3, gapC + 0.95, fy + 1.37, z, 0xcfb993);
      }
      function headZ(gapC, x) {
        var b = style === 'glass' ? bulk : wall;
        sB.box(0.22, WALL_H - 2.72, 1.9, x, fy + 2.72 + (WALL_H - 2.72) / 2, gapC, b);
        sB.box(0.3, 2.74, 0.1, x, fy + 1.37, gapC - 0.95, 0xcfb993); sB.box(0.3, 2.74, 0.1, x, fy + 1.37, gapC + 0.95, 0xcfb993);
      }
      var span = (r.face === 'S' || r.face === 'N') ? (r.x1 - r.x0) : (r.z1 - r.z0);
      var sw = Math.min(span * 0.58, 6.0), sh = clamp(sw * 0.17, 0.42, 0.85);
      var sopt = { bg: r.bg || '#183b50', fg: r.fg || '#fff7e0', size: r.name.length > 8 ? 38 : r.name.length > 5 ? 44 : 54, tw: 640, th: 96 };
      if (r.face === 'S') {
        segX(r.x0, r.doorC - 0.95, r.z1, style); segX(r.doorC + 0.95, r.x1, r.z1, style); headX(r.doorC, r.z1);
        segZ(r.z0, r.z1, r.x0, 'solid'); segZ(r.z0, r.z1, r.x1, 'solid');
        sg.add(signPlane(g, r.name, (r.x0 + r.x1) / 2, fy + 3.5, r.z1 + 0.13, 0, sw, sh, sopt));
      } else if (r.face === 'N') {
        segX(r.x0, r.doorC - 0.95, r.z0, style); segX(r.doorC + 0.95, r.x1, r.z0, style); headX(r.doorC, r.z0);
        segZ(r.z0, r.z1, r.x0, 'solid'); segZ(r.z0, r.z1, r.x1, 'solid');
        sg.add(signPlane(g, r.name, (r.x0 + r.x1) / 2, fy + 3.5, r.z0 - 0.13, Math.PI, sw, sh, sopt));
      } else if (r.face === 'E') {
        segZ(r.z0, r.doorC - 0.95, r.x1, style); segZ(r.doorC + 0.95, r.z1, r.x1, style); headZ(r.doorC, r.x1);
        segX(r.x0, r.x1, r.z0, 'solid'); segX(r.x0, r.x1, r.z1, 'solid');
        sg.add(signPlane(g, r.name, r.x1 + 0.13, fy + 3.5, (r.z0 + r.z1) / 2, Math.PI / 2, sw, sh, sopt));
      } else { // face W
        segZ(r.z0, r.doorC - 0.95, r.x0, style); segZ(r.doorC + 0.95, r.z1, r.x0, style); headZ(r.doorC, r.x0);
        segX(r.x0, r.x1, r.z0, 'solid'); segX(r.x0, r.x1, r.z1, 'solid');
        sg.add(signPlane(g, r.name, r.x0 - 0.13, fy + 3.5, (r.z0 + r.z1) / 2, -Math.PI / 2, sw, sh, sopt));
      }
    }

    // ================= G. Rig（正门在 +z 的规范坐标系，自动旋到各房间朝向） =================
    var defClr = 0;
    function makeRig(r, fy, dB, dG, dGlass, dgrp, sg) {
      var cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
      var ry = r.face === 'S' ? 0 : r.face === 'N' ? Math.PI : r.face === 'E' ? Math.PI / 2 : -Math.PI / 2;
      var cw = (r.face === 'S' || r.face === 'N') ? (r.x1 - r.x0) : (r.z1 - r.z0);
      var cd = (r.face === 'S' || r.face === 'N') ? (r.z1 - r.z0) : (r.x1 - r.x0);
      var c = Math.cos(ry), s = Math.sin(ry);
      var doorX;
      if (r.face === 'S') doorX = r.doorC - cx;
      else if (r.face === 'N') doorX = -(r.doorC - cx);
      else if (r.face === 'E') doorX = -(r.doorC - cz);
      else doorX = r.doorC - cz;
      function tx(lx, lz) { return [cx + lx * c + lz * s, cz - lx * s + lz * c]; }
      var swap = Math.abs(Math.abs(ry) - Math.PI / 2) < 0.1;
      dB.xf(cx, cz, ry); dG.xf(cx, cz, ry); dGlass.xf(cx, cz, ry);
      var zb = -cd / 2, zf = cd / 2;
      var R = { w: cw, d: cd, zb: zb, zf: zf, fy: fy, doorX: doorX, ry: ry, cx: cx, cz: cz, r: r, key: r.key, dB: dB, dG: dG, dGlass: dGlass, sg: sg, dgrp: dgrp, tx: tx, def: def, _counters: [] };
      R.bar = function (lx, lz, w, d, h, tag) {
        var p = tx(lx, lz), sw2 = swap ? d : w, sd2 = swap ? w : d;
        collBox(p[0], p[1], sw2, sd2, fy, fy + h, tag || 'mall_prop');
      };
      R.box = function (lx, lz, w, h, d, col, tag) {
        dB.box(w, h, d, lx, fy + h / 2, lz, col);
        if (tag !== false) R.bar(lx, lz, w, d, h, tag || 'mall_prop');
      };
      R.spot = function (id, lx, lz, rad, label, action) { var p = tx(lx, lz); spot(def, id, p[0], p[1], rad, label, action, { y: fy + 0.9 }); };
      R.clerk = function (opt, lx, lz, ry2, label) {
        var p = tx(lx, lz); var o = Object.assign({}, opt, { y: fy + 0.06 });
        // R17：站在柜台后的店员自动踩上员工踏板并略放大，避免被柜台完全挡住（从店中心到店员的视线被柜台遮挡）
        var behind = false, cs = R._counters || [];
        for (var k = 0; k < cs.length; k++) {
          var rc = cs[k], dx = lx, dz = lz, t0 = 0, t1 = 1, ok = true;
          var pp = [-dx, dx, -dz, dz], qq = [-rc.x0, rc.x1, -rc.z0, rc.z1];
          for (var q = 0; q < 4; q++) {
            if (Math.abs(pp[q]) < 1e-9) { if (qq[q] < 0) { ok = false; break; } }
            else { var tt = qq[q] / pp[q]; if (pp[q] < 0) { if (tt > t1) { ok = false; break; } if (tt > t0) t0 = tt; } else { if (tt < t0) { ok = false; break; } if (tt < t1) t1 = tt; } }
          }
          if (ok && t1 > t0 + 0.02) { behind = true; break; }
        }
        if (behind) {
          var rise = 0.44;
          o.y = fy + 0.06 + rise;
          if (!o.scale || o.scale < 1.18) o.scale = 1.18;
          dB.box(0.98, rise, 0.98, lx, fy + rise / 2, lz, 0xa88a66);
          dB.box(1.03, 0.05, 1.03, lx, fy + rise, lz, 0xc9ad86);
          def._clerkRaised = (def._clerkRaised || 0) + 1;
        }
        addClerk(g, def, o, p[0], p[1], ry + ry2, ry + ry2, label, dgrp, p[0], p[1]);
      };
      R.sign = function (text, lx, ly, lz, lrot, w, h, opt) {
        var p = tx(lx, lz); var m = signPlane(g, text, p[0], fy + ly, p[1], ry + lrot, w, h, opt); sg.add(m); return m;
      };
      R.shop = function (shopId, lx, lz, label, line, clerkName, onBuy) {
        var p = tx(lx, lz), title = r.name;
        spot(def, 'mt_' + r.key + '_shop', p[0], p[1], 2.4, label || ('选购 · ' + title), function () {
          XF.ui.shop.openShop(shopId, null, { title: title, clerkLine: line || '欢迎光临', clerkName: clerkName || '店员', onBuy: onBuy });
        }, { y: fy + 0.9 });
      };
      R.talk = function (id, lx, lz, label, msg) {
        var p = tx(lx, lz);
        spot(def, 'mt_' + r.key + '_' + id, p[0], p[1], 2.3, label, function () { if (XF.ui.hud) XF.ui.hud.toast(msg, true); }, { y: fy + 0.9 });
      };
      R.counterX = function (x0, x1, z, h, body, top, dep) {
        h = h || 1.02; dep = dep || 0.56; var w = x1 - x0, cx2 = (x0 + x1) / 2;
        dB.box(w, h - 0.07, dep, cx2, fy + (h - 0.07) / 2, z, body || 0xe9dcc6);
        dB.box(w + 0.1, 0.07, dep + 0.12, cx2, fy + h - 0.035, z, top || 0xf8f3e8);
        dB.box(w - 0.14, 0.12, 0.03, cx2, fy + 0.24, z + dep / 2 + 0.008, 0x8a6a45);
        R.bar(cx2, z, w + 0.06, dep + 0.14, h, 'mall_counter');
        if (h >= 0.72) R._counters.push({ x0: Math.min(x0, x1) - 0.03, x1: Math.max(x0, x1) + 0.03, z0: z - dep / 2 - 0.03, z1: z + dep / 2 + 0.03 });
      };
      R.counterZ = function (z0, z1, x, h, body, top, dep) {
        h = h || 1.02; dep = dep || 0.56; var w = z1 - z0, cz2 = (z0 + z1) / 2;
        dB.box(dep, h - 0.07, w, x, fy + (h - 0.07) / 2, cz2, body || 0xe9dcc6);
        dB.box(dep + 0.12, 0.07, w + 0.1, x, fy + h - 0.035, cz2, top || 0xf8f3e8);
        R.bar(x, cz2, dep + 0.14, w + 0.06, h, 'mall_counter');
        if (h >= 0.72) R._counters.push({ x0: x - dep / 2 - 0.03, x1: x + dep / 2 + 0.03, z0: Math.min(z0, z1) - 0.03, z1: Math.max(z0, z1) + 0.03 });
      };
      R.shelfX = function (x0, x1, z, h, cols, face, levels) {
        h = h || 2.1; levels = levels || 4; face = face || 1;
        var w = x1 - x0, cx2 = (x0 + x1) / 2;
        dB.box(w, h, 0.1, cx2, fy + h / 2, z - face * 0.12, 0xece2d0);
        dB.box(w, h, 0.3, cx2, fy + h / 2, z - face * 0.07, 0xe2d4bc);
        dB.box(w, 0.06, 0.46, cx2, fy + h - 0.03, z + face * 0.04, 0xcfbfa2);
        var step = levels > 1 ? (h - 0.55) / (levels - 1) : 0;
        for (var l = 0; l < levels; l++) {
          var sy = fy + 0.28 + l * step;
          dB.box(w - 0.06, 0.05, 0.46, cx2, sy, z + face * 0.04, 0xf8f2e6);
          var n = Math.max(1, Math.floor((w - 0.3) / 0.38));
          for (var i = 0; i < n; i++) bgStock(dB, cols, x0 + 0.26 + i * ((w - 0.52) / Math.max(1, n - 1)), sy + 0.03, z + face * 0.1, i + l * 3, 0.82);
        }
        dB.box(w, 0.1, 0.03, cx2, fy + 1.08, z + face * 0.3, 0xfff6cc);
        dB.box(w * 0.22, 0.045, 0.036, x0 + w * 0.32, fy + 1.08, z + face * 0.305, 0xd8503a);
        dB.box(w * 0.16, 0.045, 0.036, x0 + w * 0.7, fy + 1.08, z + face * 0.305, 0x3d9a5a);
        R.bar(cx2, z, w, 0.48, h, 'mall_shelf');
      };
      R.shelfZ = function (z0, z1, x, h, cols, face, levels) {
        h = h || 2.1; levels = levels || 4; face = face || 1;
        var w = z1 - z0, cz2 = (z0 + z1) / 2;
        dB.box(0.1, h, w, x - face * 0.12, fy + h / 2, cz2, 0xece2d0);
        dB.box(0.3, h, w, x - face * 0.07, fy + h / 2, cz2, 0xe2d4bc);
        dB.box(0.46, 0.06, w, x + face * 0.04, fy + h - 0.03, cz2, 0xcfbfa2);
        var step = levels > 1 ? (h - 0.55) / (levels - 1) : 0;
        for (var l = 0; l < levels; l++) {
          var sy = fy + 0.28 + l * step;
          dB.box(0.46, 0.05, w - 0.06, x + face * 0.04, sy, cz2, 0xf8f2e6);
          var n = Math.max(1, Math.floor((w - 0.3) / 0.38));
          for (var i = 0; i < n; i++) bgStock(dB, cols, x + face * 0.1, sy + 0.03, z0 + 0.26 + i * ((w - 0.52) / Math.max(1, n - 1)), i + l * 3, 0.82);
        }
        dB.box(0.03, 0.1, w, x + face * 0.3, fy + 1.08, cz2, 0xfff6cc);
        R.bar(x, cz2, 0.48, w, h, 'mall_shelf');
      };
      R.rackX = function (x0, x1, z, cols, face) {
        face = face || 1; var w = x1 - x0, cx2 = (x0 + x1) / 2;
        dB.box(w, 0.08, 0.56, cx2, fy + 0.04, z, 0xd9c7a6);
        dB.cyl(0.035, 0.035, 1.64, x0 + 0.12, fy + 0.82, z, 0xb9c2c8, 6);
        dB.cyl(0.035, 0.035, 1.64, x1 - 0.12, fy + 0.82, z, 0xb9c2c8, 6);
        dB.box(w - 0.2, 0.05, 0.05, cx2, fy + 1.63, z, 0xb9c2c8);
        var n = Math.max(2, Math.floor((w - 0.5) / 0.42));
        for (var i = 0; i < n; i++) {
          var xx = x0 + 0.34 + i * ((w - 0.68) / Math.max(1, n - 1)), col = cols[i % cols.length];
          dB.box(0.3, 0.62, 0.1, xx, fy + 1.28, z + face * 0.02, col);
          dB.box(0.22, 0.1, 0.11, xx, fy + 1.6, z, 0xfffdf7);
          dB.box(0.3, 0.06, 0.105, xx, fy + 0.96, z + face * 0.02, 0xe8e2d8);
        }
        R.bar(cx2, z, w, 0.56, 1.66, 'mall_rack');
      };
      R.rackZ = function (z0, z1, x, cols, face) {
        face = face || 1; var w = z1 - z0, cz2 = (z0 + z1) / 2;
        dB.box(0.56, 0.08, w, x, fy + 0.04, cz2, 0xd9c7a6);
        dB.cyl(0.035, 0.035, 1.64, x, fy + 0.82, z0 + 0.12, 0xb9c2c8, 6);
        dB.cyl(0.035, 0.035, 1.64, x, fy + 0.82, z1 - 0.12, 0xb9c2c8, 6);
        dB.box(0.05, 0.05, w - 0.2, x, fy + 1.63, cz2, 0xb9c2c8);
        var n = Math.max(2, Math.floor((w - 0.5) / 0.42));
        for (var i = 0; i < n; i++) {
          var zz = z0 + 0.34 + i * ((w - 0.68) / Math.max(1, n - 1)), col = cols[i % cols.length];
          dB.box(0.1, 0.62, 0.3, x + face * 0.02, fy + 1.28, zz, col);
          dB.box(0.11, 0.1, 0.22, x, fy + 1.6, zz, 0xfffdf7);
          dB.box(0.105, 0.06, 0.3, x + face * 0.02, fy + 0.96, zz, 0xe8e2d8);
        }
        R.bar(x, cz2, 0.56, w, 1.66, 'mall_rack');
      };
      R.table = function (lx, lz, w, d, topH, topCol, legCol, chairs) {
        topH = topH || 0.74;
        dB.box(w, 0.07, d, lx, fy + topH - 0.035, lz, topCol || 0xf3e8d6);
        dB.cyl(0.06, 0.1, topH - 0.07, lx, fy + (topH - 0.07) / 2, lz, legCol || 0x8a8f96, 8);
        dB.box(w * 0.45, 0.04, 0.08, lx, fy + 0.035, lz, 0x6f757c);
        R.bar(lx, lz, w, d, topH, 'mall_table');
        if (chairs) {
          for (var side = -1; side <= 1; side += 2) {
            var chx = lx + side * (w / 2 + 0.36);
            dB.box(0.42, 0.06, d * 0.82, chx, fy + 0.46, lz, 0xcf9f6a);
            dB.cyl(0.045, 0.07, 0.44, chx, fy + 0.22, lz, 0x7d838a, 6);
            dB.box(0.06, 0.5, d * 0.82, chx + side * 0.2, fy + 0.72, lz, 0xbf8f5a);
            R.bar(chx, lz, 0.42, d * 0.82, 0.48, 'mall_chair');
          }
        }
      };
      R.plant = function (lx, lz, s) {
        s = s || 1;
        dB.cyl(0.24 * s, 0.18 * s, 0.42 * s, lx, fy + 0.21 * s, lz, 0xb98b62, 10);
        dB.cyl(0.045 * s, 0.05 * s, 0.7 * s, lx, fy + 0.7 * s, lz, 0x6b5236, 6);
        dB.sph(0.36 * s, lx, fy + 1.28 * s, lz, 0x4f9a52, 1.05);
        dB.sph(0.26 * s, lx + 0.24 * s, fy + 1.05 * s, lz + 0.08 * s, 0x62b062, 1);
        dB.sph(0.24 * s, lx - 0.22 * s, fy + 1.1 * s, lz - 0.06 * s, 0x3f8a48, 1);
        R.bar(lx, lz, 0.5 * s, 0.5 * s, 0.9 * s, 'mall_prop');
      };
      R.sofa = function (lx, lz, w, face, col) {
        face = face || 1; col = col || 0x6fa8c8;
        dB.box(w, 0.42, 0.78, lx, fy + 0.21, lz, col);
        dB.box(w, 0.18, 0.16, lx, fy + 0.58, lz + face * 0.32, col);
        dB.box(w + 0.2, 0.56, 0.16, lx, fy + 0.36, lz - face * 0.36, col);
        dB.box(0.16, 0.52, 0.82, lx - w / 2 - 0.02, fy + 0.36, lz, col);
        dB.box(0.16, 0.52, 0.82, lx + w / 2 + 0.02, fy + 0.36, lz, col);
        dB.box(w - 0.3, 0.1, 0.6, lx, fy + 0.46, lz, 0xffffff);
        R.bar(lx, lz, w + 0.24, 0.9, 0.72, 'mall_sofa');
      };
      R.lamp = function (lx, lz) {
        dB.cyl(0.16, 0.2, 0.04, lx, fy + 0.02, lz, 0x6f7a82, 10);
        dB.cyl(0.025, 0.025, 1.5, lx, fy + 0.77, lz, 0x8a949c, 6);
        dG.cyl(0.22, 0.3, 0.34, lx, fy + 1.62, lz, 0xfff0c8, 12);
        R.bar(lx, lz, 0.4, 0.4, 1.7, 'mall_prop');
      };
      return R;
    }

    // ================= H. 逐层逐间建房 =================
    var cfg = MALL_ROOMS; // 5 层 × 10 间
    var crowdW = [], crowdStatic = [], crowdUpd = [];
    for (var fi = 0; fi < NF; fi++) {
      var fy = S(fi + 1);
      var sg = new THREE.Group(); sg.name = 'mall_shell_' + (fi + 1); g.add(sg);
      var dg = new THREE.Group(); dg.name = 'mall_detail_' + (fi + 1); g.add(dg);
      var sB = new MBatch(), sG = new MBatch(), dB = new MBatch(), dG = new MBatch(), dGlass = new MBatch();
      var mapRooms = [];
      var rooms = cfg[fi];
      for (var rci = 0; rci < rooms.length; rci++) {
        var r = rooms[rci];
        r.f = fi; r.key = 'f' + (fi + 1) + '_' + r.id;
        if (r.customShell) {
          // 1F 入口门厅：南北通透
          var hx0 = r.x0, hx1 = r.x1, hz0 = r.z0, hz1 = r.z1;
          sB.box(0.24, WALL_H, hz1 - hz0, hx0, fy + WALL_H / 2, (hz0 + hz1) / 2, 0xf2ecdf);
          sB.box(0.24, WALL_H, hz1 - hz0, hx1, fy + WALL_H / 2, (hz0 + hz1) / 2, 0xf2ecdf);
          collBox(hx0, (hz0 + hz1) / 2, 0.26, hz1 - hz0, fy, fy + WALL_H, 'mall_wall');
          collBox(hx1, (hz0 + hz1) / 2, 0.26, hz1 - hz0, fy, fy + WALL_H, 'mall_wall');
          // 北侧：对走廊敞开，中间 4m 门洞 + 两侧玻璃
          sB.box(hx1 - hx0, WALL_H - 2.86, 0.22, (hx0 + hx1) / 2, fy + 2.86 + (WALL_H - 2.86) / 2, hz0, 0x123c54);
          sG.box(1.7, 2.56, 0.08, hx0 + 1.05, fy + 1.44, hz0, 0xcfeaf6);
          sG.box(1.7, 2.56, 0.08, hx1 - 1.05, fy + 1.44, hz0, 0xcfeaf6);
          collBox(hx0 + 1.02, hz0, 1.76, 0.26, fy, fy + WALL_H, 'mall_wall');
          collBox(hx1 - 1.02, hz0, 1.76, 0.26, fy, fy + WALL_H, 'mall_wall');
          sB.box(0.14, WALL_H, 0.3, hx0 + 1.95, fy + WALL_H / 2, hz0, 0xcfb993);
          sB.box(0.14, WALL_H, 0.3, hx1 - 1.95, fy + WALL_H / 2, hz0, 0xcfb993);
          // 中间上方玻璃气窗
          sG.box(3.7, 1.1, 0.08, (hx0 + hx1) / 2, fy + 2.3, hz0, 0xcfeaf6);
        } else {
          buildRoomShell(r, fy, sB, sG, sg);
        }
        var dgrp = new THREE.Group(); dgrp.name = 'rooms_' + r.key; dg.add(dgrp);
        var R = makeRig(r, fy, dB, dG, dGlass, dgrp, sg);
        var fn = MALL_THEMES[r.theme];
        if (fn) fn(R, fy, r);
        dB.xf(0, 0, 0); dG.xf(0, 0, 0); dGlass.xf(0, 0, 0);
        // 公共：房间顶灯条（发光）+ 轻点光
        dG.box(R.w * 0.5, 0.05, 0.3, (r.x0 + r.x1) / 2, fy + WALL_H - 0.05, (r.z0 + r.z1) / 2 + (r.face === 'S' ? -0.4 : r.face === 'N' ? 0.4 : 0), 0xfff1d4);
        mapRooms.push({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, name: r.name, kind: r.kind || (r.shop ? 'shop' : 'amenity') });
      }
      // 合批落地
      var m1 = sB.mesh(), m2 = sG.mesh(glassMat), m3 = dB.mesh(), m4 = dG.mesh(), m5 = dGlass.mesh(glassMat);
      if (m1) sg.add(m1); if (m2) sg.add(m2);
      if (m3) dg.add(m3); if (m4) dg.add(m4); if (m5) dg.add(m5);
      floorGroups.push({ shell: sg, detail: dg, f: fi, mapRooms: mapRooms });
    }
    // 核心合批
    var cmA = cB.mesh(), cmB = cG.mesh(glassMat), cmC = cGlass.mesh(glassMat), cmD = cGlow.mesh();
    if (cmA) g.add(cmA); if (cmB) g.add(cmB); if (cmC) g.add(cmC); if (cmD) g.add(cmD);

    // ================= I. 商场人流 NPC（每层 8 走动 + 最多 6 驻足） =================
    function mkShopper(fg2, fy2, x, z, ry, rnd) {
      if (!XF.actors || !XF.actors.FangActor) return null;
      var HAIRS = ['short', 'ponytail', 'bun', 'curly', 'sidepart', 'twintails'];
      var HCOLS = [0x2c2830, 0x4a3423, 0x6b4a2a, 0x3a2e40, 0x8a6a3a, 0xb85a34];
      // R20 硬规矩：所有方族人身体都是小方同款浅蓝，只有深浅微差（制服/衣服才带颜色；路人保持纯蓝不穿衣服）
      var COLS = [0x3cdbf5, 0x58b6e6, 0x6cc6ea, 0x45a8dc, 0x5cb8e4, 0x4a9ed2, 0x7ad0ef, 0x3f92cc];
      var ACCS = [null, null, null, 'hairpin_yellow', 'cap', 'bow'];
      var opt = { color: COLS[Math.floor(rnd() * COLS.length)], hair: HAIRS[Math.floor(rnd() * HAIRS.length)], hairColor: HCOLS[Math.floor(rnd() * HCOLS.length)], scale: 0.92 + rnd() * 0.15 };
      var acc = ACCS[Math.floor(rnd() * ACCS.length)];
      if (acc) { opt.acc = acc; opt.accColor = [0xffd23f, 0xff8fb0, 0x7fe4ff, 0xffffff][Math.floor(rnd() * 4)]; }
      if (rnd() < 0.2) opt.glasses = true;
      var a = new XF.actors.FangActor(opt);
      a.group.position.set(x, fy2 + 0.05, z); a.group.rotation.y = ry;
      fg2.add(a.group); return a;
    }
    for (var cfi = 0; cfi < NF; cfi++) {
      var cfg2 = S(cfi + 1), seed = 9871 + cfi * 1337;
      var rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      var fg2 = floorGroups[cfi].detail;
      var statics = [[-9.5, -7.7, Math.PI * 0.5], [9.6, -7.4, -Math.PI * 0.5], [9.3, 7.3, -Math.PI * 0.5], [-9.4, 7.4, Math.PI * 0.5], [-6.8, 8.5, Math.PI], [5.8, -8.5, 0]];
      for (var si2 = 0; si2 < statics.length; si2++) {
        if (rnd() < 0.22) continue;
        var q = statics[si2];
        var sa = mkShopper(fg2, cfg2, q[0] + (rnd() - 0.5) * 0.7, q[1] + (rnd() - 0.5) * 0.5, q[2] + (rnd() - 0.5) * 0.5, rnd);
        if (sa) crowdUpd.push({ a: sa, f: cfi, type: 'stand', baseRy: sa.group.rotation.y, ph: rnd() * 6 });
      }
      for (var wi = 0; wi < 8; wi++) {
        var lane = (rnd() - 0.5) * 0.9;
        var wa = mkShopper(fg2, cfg2, 0, 0, 0, rnd);
        if (!wa) continue;
        crowdUpd.push({ a: wa, f: cfi, type: 'walk', s: rnd() * 70, dir: rnd() < 0.5 ? 1 : -1, sp: 0.72 + rnd() * 0.5, hx: 9.55 + lane * 0.45, hz: 7.55 + lane * 0.4, y0: cfg2 + 0.05 });
      }
    }
    // R47：按楼层记录排队序号，并给逛商场的客人加“停下来进店挑东西”的节拍
    var floorCrowd = [];
    for (var fci2 = 0; fci2 < NF; fci2++) floorCrowd.push([]);
    crowdUpd.forEach(function (w) {
      w.ord = floorCrowd[w.f].length; floorCrowd[w.f].push(w);
      w.mode = w.type === 'walk' ? 'walk' : 'browse';
      w.pauseT = 6 + (w.ord * 1.7) % 11;
      w.pauseDur = 0; w.browseDir = (w.ord % 2) ? 1 : -1;
      w.ph = w.ph || (w.ord * 0.9);
    });
    function loopPos(s, hx, hz) {
      var P = 4 * (hx + hz); s = ((s % P) + P) % P;
      if (s < 2 * hx) return [-hx + s, -hz, 1, 0];
      s -= 2 * hx;
      if (s < 2 * hz) return [hx, -hz + s, 0, 1];
      s -= 2 * hz;
      if (s < 2 * hx) return [hx - s, hz, -1, 0];
      s -= 2 * hx;
      return [-hx, hz - s, 0, -1];
    }

    // ================= J. 每帧更新：显隐分层 / 龙 / 祈福签 / 人流 =================
    var mallT = 0, mallCrowdT = 999, mallFloorN = [0, 0, 0, 0, 0];
    function mallSmooth(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
    def._mallTick = function (dt) {
      mallT += dt;
      var P = XF.player;
      var fi2 = P ? I.mallFloorAt(P.y) : 0;
      def._curFloor = fi2;
      // R47：商场人流按营业时间与楼层业态变化（早上/深夜少，午晚高峰美食层最挤，超市下午热闹）
      mallCrowdT += dt;
      if (mallCrowdT > 1.1) {
        mallCrowdT = 0;
        var hC = XF.clock ? XF.clock.minutes / 60 : 15, wdC = XF.clock ? XF.clock.weekdayIdx() : 6;
        var weC = wdC === 0 || wdC === 6;
        var openC = mallSmooth((hC - 9.4) / 0.9) * (1 - mallSmooth((hC - 21.4) / 0.9));
        var lunchC = Math.abs(hC - 12.4) < 1.5 ? 1 - Math.abs(hC - 12.4) / 1.5 : 0;
        var dinC = Math.abs(hC - 18.6) < 1.8 ? 1 - Math.abs(hC - 18.6) / 1.8 : 0;
        var afterC = (hC > 13 && hC < 18) ? 1 : 0;
        var fw = [0.86 + (weC ? 0.1 : 0), 0.78 + 0.16 * afterC + (weC ? 0.12 : 0), 0.74 + 0.18 * afterC + (weC ? 0.1 : 0), 0.78 + 0.5 * lunchC + 0.55 * dinC, 0.8 + 0.22 * afterC + 0.15 * lunchC + 0.15 * dinC];
        for (var fwI = 0; fwI < NF; fwI++) {
          var totalC = floorCrowd[fwI] ? floorCrowd[fwI].length : 0;
          mallFloorN[fwI] = Math.round(totalC * Math.max(0, Math.min(1, fw[fwI] || 0.8)) * openC);
        }
      }
      for (var i = 0; i < floorGroups.length; i++) {
        var fg3 = floorGroups[i];
        fg3.shell.visible = Math.abs(i - fi2) <= 1;
        fg3.detail.visible = (i === fi2);
      }
      // 自动扶梯：踏板循环上行（底部梳齿板钻出 → 沿斜坡运行 → 顶部并入平台），每段随楼层显隐
      var escPh = (mallT * 0.62) % 12;
      for (var ea = 0; ea < escAnim.length; ea++) {
        var E0 = escAnim[ea];
        E0.mesh.visible = Math.abs(E0.fl - fi2) <= 1;
        if (!E0.mesh.visible) continue;
        for (var la = 0; la < 2; la++) {
          var xca = la === 0 ? -7.1 : -5.3;
          for (var kk = 0; kk < 12; kk++) {
            var pn = (kk + escPh) % 12;
            if (pn > 11.55) { escDummy.position.set(xca, E0.f1 - 0.11, -20); escDummy.scale.set(0.001, 0.001, 0.001); }
            else {
              var topY = Math.min(E0.f0 + (pn + 1) * E0.rise, E0.f1);
              var grow = pn < 0.35 ? (0.35 + pn / 0.35 * 0.65) : 1;
              escDummy.position.set(xca, topY - 0.11, 7.0 - pn);
              escDummy.scale.set(1, grow, 1);
            }
            escDummy.updateMatrix();
            E0.mesh.setMatrixAt(la * 12 + kk, escDummy.matrix);
          }
        }
        E0.mesh.instanceMatrix.needsUpdate = true;
      }
      // 龙：沿中庭椭圆游动，26 节身体依次跟随 + 上下起伏
      var ha = mallT * 0.42;
      for (var d = 0; d < dsegs.length; d++) {
        var ang = ha - d * 0.16, rr2 = 5.7 - d * 0.035;
        dsegs[d].position.set(Math.cos(ang) * rr2, Math.sin(ang * 2 + d * 0.18) * 0.95 + Math.sin(mallT * 0.9 + d) * 0.2, Math.sin(ang) * 4.0 * (1 - d * 0.012));
        var sc = 0.85 + 0.18 * Math.sin(mallT * 2.4 - d * 0.5);
        dsegs[d].scale.setScalar(sc);
      }
      dsegs[0].rotation.y = Math.atan2(-Math.sin(ha) * 5.7, Math.cos(ha) * 4.0);
      // 祈福签：从 1F 升起，旋绕向上汇入龙身
      for (var q = 0; q < signs.length; q++) {
        var sg2 = signs[q]; var pr = ((mallT * sg2.sp * 0.09 + sg2.off * 0.07) % 1 + 1) % 1;
        var yy = sg2.h0 + pr * 15.6;
        var rad = sg2.r * (0.6 + 0.6 * Math.sin(pr * Math.PI));
        sg2.m.position.set(Math.cos(sg2.a + pr * 4) * rad, yy, Math.sin(sg2.a + pr * 4) * rad * 0.7);
        sg2.m.rotation.y = sg2.a + pr * 4;
      }
      // 人流：只更新当前楼层，按时段名额显隐；走动的人会停下来进店挑东西
      var activeN = mallFloorN[fi2] || 0;
      for (var c = 0; c < crowdUpd.length; c++) {
        var w = crowdUpd[c]; if (w.f !== fi2) continue;
        var show = w.ord < activeN;
        if (w.a.group.visible !== show) w.a.group.visible = show;
        if (!show) continue;
        var g3 = w.a.group;
        if (w.type === 'walk') {
          if (w.browseLeft > 0) {
            w.browseLeft -= dt;
            var wantRy = w.browseDir * Math.PI * 0.5, dfb = wantRy - g3.rotation.y;
            while (dfb > Math.PI) dfb -= Math.PI * 2; while (dfb < -Math.PI) dfb += Math.PI * 2;
            g3.rotation.y += dfb * Math.min(1, dt * 4);
            if (w.a.update) w.a.update(dt, { speed: 0 });
            if (w.browseLeft <= 0) w.pauseT = 8 + ((w.ord * 2.3 + mallT) % 9);
            continue;
          }
          w.pauseT -= dt;
          if (w.pauseT <= 0 && w.a.group.position.x > -9.2 && w.a.group.position.x < 9.2) {
            w.browseLeft = 3.2 + (w.ord % 4) * 0.7; w.browseDir = (w.ord % 2) ? 1 : -1;
            if (w.a.update) w.a.update(dt, { speed: 0 });
            continue;
          }
          w.s += w.dir * w.sp * dt;
          var lp = loopPos(w.s, w.hx, w.hz);
          g3.position.x = lp[0]; g3.position.z = lp[1]; g3.position.y = w.y0;
          var want = Math.atan2(lp[2] * w.dir, lp[3] * w.dir), cur = g3.rotation.y, df = want - cur;
          while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
          g3.rotation.y = cur + df * Math.min(1, dt * 6);
          if (w.a.update) w.a.update(dt, { speed: w.sp });
        } else {
          g3.rotation.y = w.baseRy + Math.sin(mallT * 0.7 + w.ph) * 0.2;
          if (w.a.update) w.a.update(dt, { speed: 0 });
        }
      }
    };

    // ================= K. 室内小地图（逐层平面图） =================
    def._mallMap = { floors: floorGroups.map(function (fg4) { return fg4.mapRooms; }) };
def.drawMap = function (ctx, v) {
      var W = v.W, Hh = v.H, cx = v.cx, cy = v.cy, P = v.P;
      var MW = MALL.MW, MD = MALL.MD, HW = MALL.HW, HD = MALL.HD, CR = MALL.CR, CX = HW + CR, CZ = HD + CR;
      var topPad = 62, botPad = 8;
      var sc = Math.min((W - 20) / MW, (Hh - topPad - botPad) / MD);
      var ox = cx, oy = topPad + (Hh - topPad - botPad - MD * sc) / 2 + MD * sc / 2;
      function mx(x) { return ox + x * sc; }
      function my(z) { return oy + z * sc; }
      var fi3 = I.mallFloorAt(P.y);
      ctx.fillStyle = '#eef3f5'; ctx.fillRect(0, 0, W, Hh);
      // 楼层底板 + 环形走廊
      ctx.fillStyle = '#dfe9ef'; ctx.fillRect(mx(-MW / 2), my(-MD / 2), MW * sc, MD * sc);
      ctx.fillStyle = '#eaf2f5';
      ctx.fillRect(mx(-CX), my(-CZ), CX * 2 * sc, CR * sc); ctx.fillRect(mx(-CX), my(HD), CX * 2 * sc, CR * sc);
      ctx.fillRect(mx(-CX), my(-HD), CR * sc, HD * 2 * sc); ctx.fillRect(mx(HW), my(-HD), CR * sc, HD * 2 * sc);
      // 本层房间
      var KC = { shop: '#fbe7c6', amenity: '#e3f1f8', toilet: '#cfe8f8', staff: '#dde1e4', lobby: '#ffe9b0', service: '#d6eef8', cinema: '#8d93c4', dark: '#8d93c4' };
      var rooms = def._mallMap.floors[fi3] || [];
      for (var i = 0; i < rooms.length; i++) {
        var r = rooms[i], rx = mx(r.x0), ry = my(r.z0), rw = (r.x1 - r.x0) * sc, rh = (r.z1 - r.z0) * sc;
        ctx.fillStyle = KC[r.kind] || '#f5e6cc';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 1.5; ctx.strokeRect(rx + 0.75, ry + 0.75, rw - 1.5, rh - 1.5);
        if (r.kind === 'shop' || r.kind === 'cinema') {
          ctx.fillStyle = r.kind === 'cinema' ? '#ffffff' : '#8a5a1e';
          ctx.fillRect(rx + 2, ry + 2, 5, 5);
        }
        if (Math.min(rw, rh) > 16 && r.kind !== 'dark') {
          var nm = r.name.split(' · ').pop();
          ctx.fillStyle = r.kind === 'cinema' ? '#ffffff' : '#35505f';
          var fs = rw > 140 ? 11 : rw > 86 ? 10 : rw > 52 ? 8 : 7;
          ctx.font = '700 ' + fs + 'px system-ui,sans-serif'; ctx.textAlign = 'center';
          var maxCh = Math.max(2, Math.floor((rw - 5) / fs));
          ctx.fillText(nm.length > maxCh ? nm.slice(0, maxCh - 1) + '…' : nm, rx + rw / 2, ry + rh / 2 + 3);
        }
      }
      // 中庭挑空
      ctx.fillStyle = '#bfe4f4'; ctx.fillRect(mx(-HW), my(-HD), HW * 2 * sc, HD * 2 * sc);
      ctx.strokeStyle = '#7fc3dd'; ctx.lineWidth = 2; ctx.strokeRect(mx(-HW), my(-HD), HW * 2 * sc, HD * 2 * sc);
      ctx.fillStyle = '#3b7f99'; ctx.font = '700 11px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('中庭', ox, oy - 5);
      ctx.font = '600 8px system-ui,sans-serif'; ctx.fillStyle = '#6aa6bd';
      ctx.fillText('挑空 · 当前 ' + (fi3 + 1) + 'F', ox, oy + 8);
      // 扶梯（中庭西侧）
      ctx.fillStyle = '#ffd45e'; ctx.fillRect(mx(-8), my(-HD), 3.6 * sc, HD * 2 * sc);
      ctx.strokeStyle = '#e0a800'; ctx.lineWidth = 1.2; ctx.strokeRect(mx(-8), my(-HD), 3.6 * sc, HD * 2 * sc);
      if (fi3 < MALL.NF - 1) {
        ctx.fillStyle = '#7a5a00'; ctx.font = '700 9px system-ui,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('↑' + (fi3 + 2) + 'F', mx(-6.2), my(0) + 3);
      }
      // 电梯（北走廊东端）
      ctx.fillStyle = '#1c9fd0'; ctx.fillRect(mx(8.5), my(-CZ - 0.1), 3.1 * sc, 1.5 * sc);
      ctx.fillStyle = '#fff'; ctx.font = '700 9px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('电梯', mx(10.05), my(-CZ + 0.95));
      // 玩家
      var pxx = mx(P.x - def.origin.x), pyy = my(P.z - def.origin.z), yaw = P.yaw || 0;
      ctx.save(); ctx.translate(pxx, pyy); ctx.rotate(-yaw);
      var gr = ctx.createRadialGradient(0, 0, 1, 0, 0, 26);
      gr.addColorStop(0, 'rgba(20,196,238,.55)'); gr.addColorStop(1, 'rgba(20,196,238,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 26, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#14c4ee'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(pxx, pyy, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // 顶部楼层牌
      ctx.fillStyle = '#123c54'; ctx.font = '800 14px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(MALL.floors[fi3].name, cx, 26);
      ctx.fillStyle = '#5f7f90'; ctx.font = '600 9px system-ui,sans-serif';
      ctx.fillText('方岛中心商场 · 室内平面图', cx, 40);
    };
  }

  // 电梯切层（boot.js 电梯面板调用）
  I.mallGoFloor = function (fi) {
    var def = I.list.mall_1f; if (!def || !def._mallLift) return;
    fi = Math.max(0, Math.min(MALL.NF - 1, fi | 0));
    var loc = def._mallLift[fi];
    if (XF.player) XF.player.teleport(def.origin.x + loc.x, loc.y + 0.02, def.origin.z + loc.z, loc.ry, true);
    def._curFloor = fi;
    if (def._mallTick) def._mallTick(0.001);
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
    if (XF.ui && XF.ui.hud) XF.ui.hud.toast('电梯到达 · ' + MALL.floors[fi].name);
  };

// ================= R17：商场 5 层 × 10 间房间配置与主题装修 =================
  var PAL_CLOTH = [0xe9d8c0, 0x6f9fc8, 0xc8687a, 0x8fae6a, 0x3f4a5a, 0xe8b04a, 0xa77fc0, 0xf2f0ea];
  var PAL_BOOK = [0xc85a4a, 0x3d6a8a, 0x4f9a6a, 0xd9a441, 0x7a5a8a, 0x2f7a7a, 0xe8b87a, 0x50607a, 0xb85a8a, 0x5a8ac8];
  var PAL_SNACK = [0xf4a340, 0xe2574c, 0x4aa3df, 0x8ac75a, 0xf5d15c, 0xb57edc, 0x66c2a8, 0xff8f6b];
  var PAL_DRINK = [0xe85d5d, 0x4aa3df, 0xf2c14e, 0x66bb6a, 0xf08bb8, 0xffa04d, 0x8fd6ff];
  var PAL_CARE = [0xf7f4ee, 0x9fd8ef, 0xf7c6d9, 0xb8e6c9, 0xffe08a, 0xd8c8f0];
  var PAL_FRUIT = [0xe2574c, 0xf4a340, 0x8ac75a, 0xf5d15c, 0xb57edc, 0xff8f6b, 0x7fc97a, 0xffd66b];

// R19：商场扩容为 64×36，西翼合并大店（海中捞火锅 / 河马先生 / 千达影城候影大厅）
  var MALL_ROOMS = [
    // ---------------- 1F 潮流生活 ----------------
    [
      { id: 'n1', x0: -12, x1: -4.1, z0: -18, z1: -10, face: 'S', doorC: -8.05, name: '方芯数码旗舰店', theme: 'digital', shop: 'mall_digital', kind: 'shop', acc: 0x0f3348, bg: '#0e2534', fg: '#7fe4ff' },
      { id: 'n2', x0: -3.9, x1: 3.9, z0: -18, z1: -10, face: 'S', doorC: 0, name: '方岛咖啡', theme: 'cafe', shop: 'mall_cafe', kind: 'shop', acc: 0x3a2a1c, bg: '#2d2118', fg: '#ffe6b8' },
      { id: 'n3', x0: 4.1, x1: 8.4, z0: -18, z1: -10, face: 'S', doorC: 6.25, name: '洗手间', theme: 'toilet', kind: 'toilet', noGlass: true, wall: 0xe9f1f5 },
      { id: 's1', x0: -12, x1: -4.1, z0: 10, z1: 18, face: 'N', doorC: -8.05, name: '鲜果时光', theme: 'fruit', shop: 'shop_market', kind: 'shop', acc: 0x234d1e, bg: '#234d1e', fg: '#f2ffd9' },
      { id: 's2', x0: -4, x1: 4, z0: 10, z1: 18, face: 'N', doorC: 0, name: '方岛中心商场', theme: 'lobby', customShell: true, kind: 'lobby', bg: '#123c54', fg: '#ffe9b8' },
      { id: 's3', x0: 4.1, x1: 12, z0: 10, z1: 18, face: 'N', doorC: 8.05, name: '邻里杂货铺', theme: 'grocery', shop: 'mall_grocery', kind: 'shop', acc: 0x5a4a2a, bg: '#4a3a1e', fg: '#fff2d6' },
      { id: 'w1', x0: -26.8, x1: -12, z0: -18, z1: -0.2, face: 'E', doorC: -3.2, name: '花艺生活馆', theme: 'flower', shop: 'mall_flower', kind: 'shop', acc: 0x24563a, bg: '#1c4430', fg: '#e8ffe8' },
      { id: 'w2', x0: -26.8, x1: -12, z0: 0.2, z1: 18, face: 'E', doorC: 3.2, name: '顾客服务中心', theme: 'service', shop: 'mall_gift', kind: 'service', acc: 0x1f5f7a, bg: '#164c64', fg: '#eaf8ff' },
      { id: 'e1', x0: 12, x1: 26.8, z0: -18, z1: -0.2, face: 'W', doorC: -3.2, name: '母婴室 · 儿童休息区', theme: 'nursery', kind: 'amenity', acc: 0x8a5a70, bg: '#5a3a4a', fg: '#ffe9f2' },
      { id: 'e2', x0: 12, x1: 26.8, z0: 0.2, z1: 18, face: 'W', doorC: 3.2, name: '员工通道 · 后勤区', theme: 'staff', sub: 'logistics', kind: 'staff', noGlass: true, acc: 0x3a4a58, bg: '#2c3a44', fg: '#dfeaf0' }
    ],
    // ---------------- 2F 服饰天地 ----------------
    [
      { id: 'n1', x0: -12, x1: -4.1, z0: -18, z1: -10, face: 'S', doorC: -8.05, name: '潮流衣橱', theme: 'clothes', shop: 'mall_clothes', kind: 'shop', acc: 0x6f9fc8, bg: '#243a52', fg: '#e8f2ff' },
      { id: 'n2', x0: -3.9, x1: 3.9, z0: -18, z1: -10, face: 'S', doorC: 0, name: '鞋履馆', theme: 'shoes', shop: 'mall_shoes', kind: 'shop', acc: 0x8a5a3a, bg: '#3a2a20', fg: '#ffe9d0' },
      { id: 'n3', x0: 4.1, x1: 8.4, z0: -18, z1: -10, face: 'S', doorC: 6.25, name: '洗手间', theme: 'toilet', kind: 'toilet', noGlass: true, wall: 0xe9f1f5 },
      { id: 's1', x0: -12, x1: -4.1, z0: 10, z1: 18, face: 'N', doorC: -8.05, name: '箱包配饰', theme: 'bags', shop: 'mall_bags', kind: 'shop', acc: 0x3a6a7a, bg: '#26424f', fg: '#eef7fb' },
      { id: 's2', x0: -3.9, x1: 3.9, z0: 10, z1: 18, face: 'N', doorC: 0, name: '运动装备', theme: 'sports', shop: 'mall_sports', kind: 'shop', acc: 0xc85a3a, bg: '#3a221a', fg: '#ffe6d6' },
      { id: 's3', x0: 4.1, x1: 12, z0: 10, z1: 18, face: 'N', doorC: 8.05, name: '童装玩具屋', theme: 'kids', shop: 'mall_kids', kind: 'shop', acc: 0xd89a6a, bg: '#7a4a3a', fg: '#fff0e4' },
      { id: 'w1', x0: -26.8, x1: -12, z0: -18, z1: -0.2, face: 'E', doorC: -3.2, name: '花漾美妆 · 个护', theme: 'beauty', shop: 'mall_beauty', kind: 'shop', acc: 0xc98a7a, bg: '#8a4a52', fg: '#fff0ec' },
      { id: 'w2', x0: -26.8, x1: -12, z0: 0.2, z1: 18, face: 'E', doorC: 3.2, name: '改衣坊 · 裁缝铺', theme: 'tailor', shop: 'mall_tailor', kind: 'shop', acc: 0x8a6a4a, bg: '#3a2c1e', fg: '#ffe9c8' },
      { id: 'e1', x0: 12, x1: 26.8, z0: -18, z1: -0.2, face: 'W', doorC: -3.2, name: '顾客休息区 · 书咖角', theme: 'lounge', kind: 'amenity', acc: 0x3a6a7a, bg: '#22424e', fg: '#e8f8ff' },
      { id: 'e2', x0: 12, x1: 26.8, z0: 0.2, z1: 18, face: 'W', doorC: 3.2, name: '员工通道 · 补货区', theme: 'staff', sub: 'restock', kind: 'staff', noGlass: true, acc: 0x3a4a58, bg: '#2c3a44', fg: '#dfeaf0' }
    ],
    // ---------------- 3F 美食天地 ----------------
    [
      { id: 'n1', x0: -12, x1: -4.1, z0: -18, z1: -10, face: 'S', doorC: -8.05, name: '老王面馆', theme: 'noodle', shop: 'shop_noodle', kind: 'shop', acc: 0x8a4a2a, bg: '#3a2014', fg: '#ffe6c8' },
      { id: 'n2', x0: -3.9, x1: 3.9, z0: -18, z1: -10, face: 'S', doorC: 0, name: '咖喱工坊', theme: 'curry', shop: 'biduofan', kind: 'shop', acc: 0xc8902a, bg: '#4a3410', fg: '#fff2c8' },
      { id: 'n3', x0: 4.1, x1: 8.4, z0: -18, z1: -10, face: 'S', doorC: 6.25, name: '洗手间', theme: 'toilet', kind: 'toilet', noGlass: true, wall: 0xe9f1f5 },
      { id: 's1', x0: -12, x1: -4.1, z0: 10, z1: 18, face: 'N', doorC: -8.05, name: '麦香烘焙坊', theme: 'bakery', shop: 'shop_cafe', kind: 'shop', acc: 0xc8924a, bg: '#4a341e', fg: '#fff2d6' },
      { id: 's2', x0: -3.9, x1: 3.9, z0: 10, z1: 18, face: 'N', doorC: 0, name: '港式甜品屋', theme: 'dessert', shop: 'shop_cafe', kind: 'shop', acc: 0xd8708a, bg: '#4a2632', fg: '#ffe6ee' },
      { id: 's3', x0: 4.1, x1: 12, z0: 10, z1: 18, face: 'N', doorC: 8.05, name: '鲜果茶饮', theme: 'tea', shop: 'mall_tea', kind: 'shop', acc: 0x3a8a6a, bg: '#1e4436', fg: '#e6fff4' },
      { id: 'wAll', x0: -32, x1: -12, z0: -18, z1: 18, face: 'E', doorC: 0, name: '海中捞火锅', theme: 'hotpot', shop: 'mall_hotpot', kind: 'shop', acc: 0xb03a2a, bg: '#7a1a14', fg: '#ffe6c8' },
      { id: 'e1', x0: 12, x1: 26.8, z0: -18, z1: -0.2, face: 'W', doorC: -3.2, name: '后厨 · 员工通道', theme: 'staff', sub: 'kitchen', kind: 'staff', noGlass: true, acc: 0x3a4a58, bg: '#2c3a44', fg: '#dfeaf0' },
      { id: 'e2', x0: 12, x1: 26.8, z0: 0.2, z1: 18, face: 'W', doorC: 3.2, name: '美食广场 · 用餐大厅', theme: 'foodcourt', kind: 'amenity', acc: 0xc8853a, bg: '#4a3018', fg: '#fff2d6' }
    ],
    // ---------------- 4F 河马先生会员店 ----------------
    [
      { id: 'wAll', x0: -32, x1: -12, z0: -18, z1: 18, face: 'E', doorC: 0, name: '河马先生 · 仓储主卖场', theme: 'samclub', shop: 'mall_samclub', kind: 'shop', acc: 0x0d4a6a, bg: '#0d4a66', fg: '#ffe66b' },
      { id: 'n1', x0: -12, x1: -4.1, z0: -18, z1: -10, face: 'S', doorC: -8.05, name: '宠物生活馆', theme: 'pet', shop: 'mall_pet', kind: 'shop', acc: 0x4a7a5a, bg: '#223a2c', fg: '#e8fff0' },
      { id: 'n2', x0: -3.9, x1: 3.9, z0: -18, z1: -10, face: 'S', doorC: 0, name: '方岛药房', theme: 'pharmacy', shop: 'mall_pharmacy', kind: 'shop', acc: 0x2f8a6a, bg: '#163e30', fg: '#e6fff4' },
      { id: 'n3', x0: 4.1, x1: 8.4, z0: -18, z1: -10, face: 'S', doorC: 6.25, name: '洗手间', theme: 'toilet', kind: 'toilet', noGlass: true, wall: 0xe9f1f5 },
      { id: 's1', x0: -12, x1: -4.1, z0: 10, z1: 18, face: 'N', doorC: -8.05, name: '家居生活馆', theme: 'home', shop: 'mall_home', kind: 'shop', acc: 0x7a6a4a, bg: '#3a3222', fg: '#fff2dc' },
      { id: 's2', x0: -3.9, x1: 3.9, z0: 10, z1: 18, face: 'N', doorC: 0, name: '书咖 · 文创', theme: 'books', shop: 'mall_books', kind: 'shop', acc: 0x5a4a8a, bg: '#2a223e', fg: '#eee6ff' },
      { id: 's3', x0: 4.1, x1: 12, z0: 10, z1: 18, face: 'N', doorC: 8.05, name: '钟表礼品', theme: 'gift', shop: 'mall_gift', kind: 'shop', acc: 0x9a7a3a, bg: '#3e3018', fg: '#fff2d0' },
      { id: 'e1', x0: 12, x1: 26.8, z0: -18, z1: -0.2, face: 'W', doorC: -3.2, name: '河马先生 · 生鲜果蔬馆', theme: 'superfresh', shop: 'mall_samclub', kind: 'shop', acc: 0x0d4a6a, bg: '#0d4a66', fg: '#eaffe6' },
      { id: 'e2', x0: 12, x1: 26.8, z0: 0.2, z1: 18, face: 'W', doorC: 3.2, name: '河马先生 · 零食百货馆', theme: 'supergoods', shop: 'mall_samclub', kind: 'shop', acc: 0x0d4a6a, bg: '#0d4a66', fg: '#eaffe6' }
    ],
    // ---------------- 5F 千达影城 · 娱乐 ----------------
    [
      { id: 'n1', x0: -12, x1: -4.1, z0: -18, z1: -10, face: 'S', doorC: -8.05, name: '星光电玩城', theme: 'arcade', shop: 'mall_arcade', kind: 'shop', acc: 0x3a2a6a, bg: '#1f1640', fg: '#ffd9f2' },
      { id: 'n2', x0: -3.9, x1: 3.9, z0: -18, z1: -10, face: 'S', doorC: 0, name: '桌游吧 · 卡牌屋', theme: 'boardgame', shop: 'mall_play', kind: 'shop', acc: 0x2a5a4a, bg: '#16342c', fg: '#e6fff4' },
      { id: 'n3', x0: 4.1, x1: 8.4, z0: -18, z1: -10, face: 'S', doorC: 6.25, name: '洗手间', theme: 'toilet', kind: 'toilet', noGlass: true, wall: 0xe9f1f5 },
      { id: 's1', x0: -12, x1: -4.1, z0: 10, z1: 18, face: 'N', doorC: -8.05, name: '抓娃娃机乐园', theme: 'claw', shop: 'mall_arcade', kind: 'shop', acc: 0xd85a8a, bg: '#4a1f34', fg: '#ffe6f2' },
      { id: 's2', x0: -3.9, x1: 3.9, z0: 10, z1: 18, face: 'N', doorC: 0, name: '千达影城 · 卖品部', theme: 'popcorn', shop: 'mall_cinema', kind: 'shop', acc: 0x7a2a2a, bg: '#5e1f1f', fg: '#ffe9d9' },
      { id: 's3', x0: 4.1, x1: 12, z0: 10, z1: 18, face: 'N', doorC: 8.05, name: '千达影城 · 售票处', theme: 'ticket', shop: 'mall_cinema', kind: 'shop', acc: 0x2a2a5a, bg: '#1f1f46', fg: '#eaeaff' },
      { id: 'wAll', x0: -32, x1: -12, z0: -18, z1: 18, face: 'E', doorC: 0, name: '千达影城 · 候影大厅', theme: 'cinemalounge', shop: 'mall_cinema', kind: 'amenity', acc: 0x3a2a6a, bg: '#1c1a44', fg: '#ffe9b8' },
      { id: 'e1', x0: 12, x1: 26.8, z0: -18, z1: -0.2, face: 'W', doorC: -3.2, name: '千达影城 · 1 号厅', theme: 'cinemaHall', kind: 'cinema', noGlass: true, wall: 0x2b2f4a, acc: 0x1a1a2e, bg: '#12121f', fg: '#ffe9b8' },
      { id: 'e2', x0: 12, x1: 26.8, z0: 0.2, z1: 18, face: 'W', doorC: 3.2, name: '千达影城 · 2 号厅', theme: 'cinemaHall', kind: 'cinema', noGlass: true, wall: 0x2b2f4a, acc: 0x1a1a2e, bg: '#12121f', fg: '#ffe9b8' }
    ]
  ];

  var MALL_THEMES = {
    // ---------- 数码旗舰店 ----------
    digital: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0x2b3742);
      for (var gl = -2; gl <= 2; gl++) R.dB.box(w - 0.6, 0.012, 0.02, 0, fy + 0.024, gl * 0.9, 0x3a4a58);
      R.dB.box(4.4, 1.3, 0.1, 0, fy + 2.86, zb + 0.23, 0x0e202d);
      R.dG.box(0.16, 1.9, 0.05, -2.15, fy + 1.6, zb + 0.24, 0x35c8ff); R.dG.box(0.16, 1.9, 0.05, 2.15, fy + 1.6, zb + 0.24, 0x8f7fff);
      R.sign('方芯数码 · FANGXIN', 0, 2.98, zb + 0.3, 0, 3.6, 0.58, { bg: '#0e2534', fg: '#7fe4ff', size: 52 });
      R.sign('旗舰新品 · 正品行货 · 以旧换新', 0, 2.42, zb + 0.3, 0, 3.4, 0.32, { bg: '#123a50', fg: '#cfeeff', size: 32 });
      R.counterX(-3.3, -0.9, -1.5, 0.86, 0xe8edf1, 0xf7fafc, 0.56);
      R.counterX(0.9, 3.3, -1.5, 0.86, 0xe8edf1, 0xf7fafc, 0.56);
      var SC = [0x35c8ff, 0x6fe0ff, 0xffd66b, 0xff8f6b];
      for (var i = 0; i < 4; i++) {
        var xx = -3.05 + i * 0.62;
        R.dB.box(0.34, 0.24, 0.05, xx, fy + 1.02, -1.5, 0x1f2d38);
        R.dG.box(0.3, 0.2, 0.02, xx, fy + 1.02, -1.47, SC[i]);
        R.dB.box(0.12, 0.05, 0.1, xx, fy + 0.9, -1.5, 0x9aa6ae);
      }
      for (var i2 = 0; i2 < 4; i2++) {
        var xx2 = 1.15 + i2 * 0.62;
        R.dB.box(0.34, 0.24, 0.05, xx2, fy + 1.02, -1.5, 0x1f2d38);
        R.dG.box(0.3, 0.2, 0.02, xx2, fy + 1.02, -1.47, SC[3 - i2]);
        R.dB.box(0.12, 0.05, 0.1, xx2, fy + 0.9, -1.5, 0x9aa6ae);
      }
      R.shelfZ(-2.1, -0.4, w / 2 - 0.52, 2.2, [0xdfe8ee, 0x3b4a58, 0x58b6e6, 0xf0f4f7, 0xffd66b], -1, 4);
      R.shelfZ(-2.1, 0.4, -w / 2 + 0.52, 2.2, [0xe8eef2, 0x4a5a68, 0x58b6e6, 0xffe08a], 1, 4);
      R.counterX(1.3, 3.0, 0.95, 1.02, 0xdfe7ec, 0xf8fbfd, 0.56);
      R.dB.box(0.36, 0.28, 0.06, 2.55, fy + 1.16, 0.82, 0x1c2b36); R.dG.box(0.3, 0.2, 0.02, 2.55, fy + 1.16, 0.86, 0x35c8ff);
      R.clerk({ color: 0x3f92cc, hair: 'short', hairColor: 0x14293a, acc: 'cap', accColor: 0x2b6f9c, name: '数码顾问', scale: 1.06 }, 2.2, 1.72, Math.PI, '数码顾问');
      R.shop('mall_digital', -1.9, -0.4, '挑选数码产品', '欢迎光临方芯数码！手机、相机、配件都能上手试。', '数码顾问');
    },
    // ---------- 方岛咖啡 ----------
    cafe: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xd9b98c);
      for (var i = -2; i <= 2; i++) R.dB.box(w - 0.5, 0.012, 0.025, 0, fy + 0.024, i * 0.9, 0xc4a172);
      R.sign('方岛咖啡 · COFFEE & BAKERY', 0, 3.08, zb + 0.25, 0, 3.9, 0.56, { bg: '#2d2118', fg: '#ffe6b8', size: 46 });
      R.sign('拿铁 18 · 美式 15 · 可颂 12 · 松饼 10', 0, 2.55, zb + 0.26, 0, 3.4, 0.4, { bg: '#24301f', fg: '#f2f7e8', size: 34 });
      R.dB.box(3.8, 0.05, 0.3, 0.2, fy + 1.92, zb + 0.4, 0xc9a878);
      for (var c = 0; c < 7; c++) R.dB.cyl(0.07, 0.06, 0.16, -1.35 + c * 0.52, fy + 2.02, zb + 0.4, c % 2 ? 0xfbf7ee : 0x9fd0e8, 8);
      R.counterX(-2.2, 2.6, -1.45, 1.05, 0x8d6845, 0xe9d8bb, 0.62);
      R.dB.box(0.95, 0.55, 0.5, -0.7, fy + 1.39, -1.45, 0x9aa4ab);
      R.dB.box(0.75, 0.09, 0.55, -0.7, fy + 1.72, -1.45, 0x5a636b);
      R.dG.box(0.12, 0.05, 0.03, -0.7, fy + 1.56, -1.19, 0x4fe0ff);
      R.dB.cyl(0.06, 0.06, 0.12, -1.0, fy + 1.14, -1.28, 0xd8dee2, 8); R.dB.cyl(0.06, 0.06, 0.12, -0.4, fy + 1.14, -1.28, 0xd8dee2, 8);
      R.dB.box(0.5, 0.55, 0.42, 1.35, fy + 1.36, -1.5, 0x6b7480);
      R.dGlass.box(1.35, 0.62, 0.56, 1.85, fy + 1.39, -1.45, 0xe2f4fb);
      R.dB.box(1.45, 0.06, 0.62, 1.85, fy + 1.72, -1.45, 0x6b4f3a);
      R.dB.box(1.4, 0.05, 0.5, 1.85, fy + 1.1, -1.45, 0xf8f3e8);
      var bc = [0xd9a05a, 0xc98a4a, 0xe8c07a, 0xb8783a];
      for (var b = 0; b < 5; b++) bgBread(R.dB, 1.32 + b * 0.26, fy + 1.13, -1.45, bc[b % 4], 1.05);
      for (var b2 = 0; b2 < 3; b2++) bgBread(R.dB, 1.5 + b2 * 0.34, fy + 1.44, -1.58, 0xe0aa62, 0.95);
      R.clerk({ color: 0x58b6e6, hair: 'bun', hairColor: 0x1a5273, glasses: true, name: '咖啡师', scale: 1.05 }, 0.1, -2.02, 0, '咖啡师');
      R.table(-2.35, 0.85, 0.9, 0.7, 0.74, 0xf3e6d0, 0x6b5040, true);
      R.table(2.35, 0.95, 0.9, 0.7, 0.74, 0xf3e6d0, 0x6b5040, true);
      R.dB.cyl(0.07, 0.05, 0.14, -2.35, fy + 0.81, 0.85, 0xffffff, 8); R.dB.cyl(0.05, 0.05, 0.08, -2.35, fy + 0.77, 0.85, 0x6b4630, 8);
      R.dB.cyl(0.07, 0.05, 0.14, 2.35, fy + 0.81, 0.95, 0xfff0d8, 8);
      R.plant(-3.2, -1.9, 0.8);
      R.sign('今日推荐 · 焦糖玛奇朵', -3.15, 1.9, 0.9, Math.PI / 2, 1.5, 0.4, { bg: '#3b2a1c', fg: '#ffe0a8', size: 34 });
      R.shop('mall_cafe', 2.9, 0.1, '点单 · 买咖啡和面包', '欢迎光临方岛咖啡！拿铁、美式、可颂都是现烤现做的。', '咖啡师');
    },
    // ---------- 鲜果时光 ----------
    fruit: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xd9c6a4);
      R.sign('鲜果时光 · 当日鲜果', 0, 3.05, zb + 0.24, 0, 3.8, 0.5, { bg: '#234d1e', fg: '#f2ffd9', size: 46 });
      for (var row = 0; row < 2; row++) for (var i = 0; i < 4; i++) {
        var xx = -2.7 + i * 1.5, zz = zb + 0.62 + row * 0.66, hh = row === 0 ? 0.62 : 0.5;
        R.dB.box(1.3, hh, 0.56, xx, fy + hh / 2, zz, 0xc99a62); R.bar(xx, zz, 1.3, 0.56, hh, 'mall_crate');
        for (var k = 0; k < 5; k++) bgFruit(R.dB, xx - 0.44 + k * 0.22, fy + hh + 0.01, zz + (k % 2 ? 0.12 : -0.1), PAL_FRUIT[(i + row + k) % PAL_FRUIT.length], k % 2 === 0);
        R.dB.box(0.32, 0.12, 0.02, xx, fy + hh * 0.55, zz + 0.29, 0xfff6cc);
      }
      R.shelfZ(-2.0, 0.5, w / 2 - 0.52, 2.0, [0x8ac75a, 0xf5d15c, 0xe2574c, 0xffd66b], -1, 4);
      R.shelfZ(-2.0, 0.5, -w / 2 + 0.52, 2.0, [0xffd66b, 0x8ac75a, 0xff8f6b, 0xb57edc], 1, 4);
      R.counterX(-1.2, 1.2, 0.35, 0.78, 0xb9885a, 0xf3e2c4, 0.8);
      for (var wm = 0; wm < 4; wm++) R.dB.sph(0.2, -0.75 + wm * 0.5, fy + 0.99, 0.35, wm % 2 ? 0x3f8a45 : 0x5ca85a, 1, 1, 1);
      R.counterX(1.4, 3.2, 1.25, 1.02, 0xd9c4a2, 0xfaf3e4, 0.56);
      R.dB.box(0.34, 0.12, 0.3, 2.8, fy + 1.14, 1.25, 0xe8eef2); R.dB.box(0.26, 0.05, 0.2, 2.8, fy + 1.22, 1.25, 0x55606a);
      R.clerk({ color: 0x7fc97a, hair: 'sidepart', hairColor: 0x2c3a22, acc: 'cap', accColor: 0xe8d2a0, name: '果铺老板', scale: 1.06 }, 2.3, 1.95, Math.PI, '果铺老板');
      R.shop('shop_market', 0.2, 1.35, '挑点当季水果', '鲜果时光的水果都是今早刚到的，先尝后买啊！', '果铺老板');
      R.dB.box(0.6, 0.3, 0.4, -3.0, fy + 0.15, 1.9, 0xd9a45a); R.dB.sph(0.14, -3.1, fy + 0.42, 1.9, 0xe2574c); R.dB.sph(0.14, -2.9, fy + 0.42, 1.9, 0xf4a340);
    },
    // ---------- 邻里杂货铺 ----------
    grocery: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xe3d8c4);
      R.sign('邻里杂货铺 · 日用百货', 0, 3.05, zb + 0.24, 0, 3.9, 0.5, { bg: '#5a3517', fg: '#ffeccc', size: 44 });
      R.shelfX(-3.35, -0.55, zb + 0.42, 2.25, PAL_SNACK, 1, 5);
      R.shelfX(0.55, 3.35, zb + 0.42, 2.25, PAL_SNACK.slice().reverse(), 1, 5);
      R.shelfZ(-1.9, 1.5, -w / 2 + 0.5, 2.1, PAL_SNACK, 1, 4);
      R.shelfZ(-1.9, 0.9, w / 2 - 0.5, 2.1, PAL_DRINK, -1, 4);
      R.box(-1.9, 0.4, 1.3, 0.72, 0.8, 0xe9dcc6, 'mall_table'); R.dB.box(1.36, 0.06, 0.86, -1.9, fy + 0.75, 0.4, 0xfaf3e4);
      for (var i = 0; i < 6; i++) bgStock(R.dB, PAL_SNACK, -2.35 + (i % 3) * 0.42, fy + 0.78, 0.3 + Math.floor(i / 3) * 0.3, i, 0.9);
      R.dB.box(0.34, 0.2, 0.02, -1.9, fy + 0.95, 0.86, 0xffe680);
      R.counterX(1.5, 3.2, 1.15, 1.02, 0xc9a878, 0xf8f0df, 0.56);
      R.dB.box(0.34, 0.3, 0.08, 2.75, fy + 1.18, 1.05, 0x3a4650); R.dG.box(0.26, 0.18, 0.02, 2.75, fy + 1.2, 1.1, 0x6fe0ff);
      R.clerk({ color: 0x58b6e6, hair: 'ponytail', hairColor: 0x1a5273, acc: 'hairpin_yellow', accColor: 0xffd23f, name: '店员姐姐', scale: 1.05 }, 2.3, 1.85, Math.PI, '店员姐姐');
      R.shop('mall_grocery', -1.9, 1.45, '逛货架 · 买日用品零食', '欢迎光临邻里杂货铺！柴米油盐、小零食都在这儿。', '店员姐姐');
      for (var b = 0; b < 3; b++) R.dB.box(0.5, 0.1, 0.36, -3.1, fy + 0.06 + b * 0.12, 1.9, 0x3a8ebc);
    },
    // ---------- 1F 入口门厅 ----------
    lobby: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      for (var ix = 0; ix < 8; ix++) for (var iz = 0; iz < 5; iz++) {
        var c = (ix + iz) % 2 ? 0xe9dcc2 : 0xf6eedb;
        R.dB.box(w / 8 - 0.02, 0.02, d / 5 - 0.02, -w / 2 + w / 16 + ix * w / 8, fy + 0.014, -d / 2 + d / 10 + iz * d / 5, c);
      }
      R.dB.cyl(1.45, 1.45, 0.02, 0, fy + 0.034, -0.4, 0x1f6f8f, 24);
      R.dB.cyl(1.1, 1.1, 0.024, 0, fy + 0.038, -0.4, 0x2f8fae, 24);
      R.sign('方岛中心商场 · CENTRAL MALL', 0, 3.65, zb + 0.2, 0, 5.4, 0.95, { bg: '#123c54', fg: '#ffe9b8', size: 58 });
      R.sign('欢迎光临 · 祝您购物愉快', 0, 2.95, zb + 0.2, 0, 4.4, 0.5, { bg: '#1f6f8f', fg: '#eaf8ff', size: 42 });
      // 左侧五层导览板
      R.dB.box(0.12, 2.6, 2.76, -w / 2 + 0.34, fy + 1.4, 0.9, 0x0f3247);
      R.bar(-w / 2 + 0.34, 0.9, 0.18, 2.8, 2.7, 'mall_prop');
      var dirs = ['1F 潮流生活 · 数码 咖啡 花艺 服务台', '2F 服饰天地 · 服饰 鞋履 箱包 美妆', '3F 美食天地 · 面馆 烘焙 甜品 茶饮 海中捞火锅', '4F 河马先生 · 生鲜 百货 家居 书咖', '5F 千达影城 · 电玩 娃娃机 桌游 影城'];
      for (var di = 0; di < 5; di++) R.sign(dirs[di], -w / 2 + 0.41, 2.28 - di * 0.46, 0.9, Math.PI / 2, 2.5, 0.4, { bg: '#123c54', fg: '#eaf8ff', size: 34 });
      R.plant(-2.95, -2.0, 1.25); R.plant(2.95, -2.0, 1.25);
      // 考据：小方趣生活1 第25章 商场中庭年货贺岁：红金电子春联一对 + 航天贺岁灯箱（贴背墙/侧墙，不堵导览板与走道）
      R.sign('岁岁平安 · 年货满筐', -2.7, 2.35, zb + 0.24, 0, 2.2, 0.7, { bg: '#8a1f1f', fg: '#ffe9b8', size: 34 });
      R.sign('方岛迎春 · 万象更新', 2.7, 2.35, zb + 0.24, 0, 2.2, 0.7, { bg: '#8a1f1f', fg: '#ffe9b8', size: 34 });
      R.dB.box(0.12, 1.5, 1.5, -w / 2 + 0.34, fy + 1.4, -1.6, 0x123c54);
      R.sign('航天贺岁 · 方岛出发', -w / 2 + 0.42, 2.35, -1.6, Math.PI / 2, 1.4, 0.5, { bg: '#0f3d52', fg: '#8fe6ff', size: 30 });
      R.dB.sph(0.18, -w / 2 + 0.42, fy + 1.5, -1.6, 0xffd66b, 1.2, 0.8, 1);
      R.dB.cyl(0.05, 0.12, 0.3, -w / 2 + 0.42, fy + 1.85, -1.6, 0xffffff, 8);
      // 迎宾立牌（右侧）
      R.dB.box(0.1, 1.2, 0.9, w / 2 - 0.55, fy + 0.6, 0.9, 0x1f6f8f);
      R.sign('欢迎光临', w / 2 - 0.62, 1.05, 0.9, -Math.PI / 2, 1.5, 0.36, { bg: '#1f6f8f', fg: '#ffffff', size: 44 });
      R.sign('扶梯 ↑ 2F', w / 2 - 0.62, 0.65, 0.9, -Math.PI / 2, 1.5, 0.3, { bg: '#123c54', fg: '#8fe6ff', size: 36 });
      R.bar(w / 2 - 0.55, 0.9, 0.2, 0.9, 1.2, 'mall_prop');
      R.talk('info', 0.7, 1.6, '看商场楼层导览', '方岛中心商场共 5 层：1F 潮流生活 / 2F 服饰天地 / 3F 美食天地 / 4F 河马先生 / 5F 千达影城 · 娱乐。电动扶梯在中庭西侧，观光电梯在北侧走廊东头。');
      R.spot('exit', 0, -2.1, 2.2, '走出商场 · 回到方岛', function () { I.exit(); });
    },
    // ---------- 员工通道 / 后勤区（大房间，按 sub 加料） ----------
    staff: function (R, fy, r) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xd7dce0);
      for (var gl = -2; gl <= 2; gl++) R.dB.box(w - 0.6, 0.012, 0.03, 0, fy + 0.024, gl * 2.0, 0xc4ccd2);
      // 后墙储物柜 10 门
      var LK = [0x7a9bb8, 0x8fb0c8, 0x6a8aa8];
      for (var i = 0; i < 10; i++) {
        var xx = -5.4 + i * 0.62;
        R.dB.box(0.58, 2.05, 0.5, xx, fy + 1.04, zb + 0.52, LK[i % 3]);
        R.dB.box(0.04, 0.22, 0.03, xx + 0.2, fy + 1.14, zb + 0.78, 0xdfe6ea);
        for (var v = 0; v < 3; v++) R.dB.box(0.34, 0.035, 0.02, xx, fy + 1.78 - v * 0.09, zb + 0.785, 0x4a5a68);
      }
      R.bar(-2.6, zb + 0.52, 6.4, 0.54, 2.06, 'mall_prop');
      R.sign('员工通道 · STAFF ONLY', 0, 3.12, zb + 0.26, 0, 4.6, 0.6, { bg: '#2c3a44', fg: '#dfeaf0', size: 46 });
      R.sign('本月排班表 · 上下班请打卡', 4.5, 1.8, zb + 0.27, 0, 2.2, 0.95, { bg: '#fff8e8', fg: '#3a4a58', size: 40 });
      // 员工休息长桌 + 圆凳
      R.box(-2.0, 2.0, 2.4, 0.76, 0.9, 0xe6dccb, 'mall_table');
      R.dB.box(2.5, 0.08, 1.0, -2.0, fy + 0.8, 2.0, 0xf8f2e6);
      var stz = [1.2, 2.8];
      for (var s = 0; s < 2; s++) for (var s2 = 0; s2 < 2; s2++) {
        var sx = -2.9 + s * 1.8, sz = stz[s2];
        R.dB.cyl(0.19, 0.17, 0.46, sx, fy + 0.23, sz, 0x5a86a8, 10);
        R.bar(sx, sz, 0.4, 0.4, 0.46, 'mall_chair');
      }
      R.dB.cyl(0.07, 0.05, 0.14, -2.5, fy + 0.86, 2.0, 0xffffff, 8);
      R.dB.box(0.35, 0.1, 0.24, -1.4, fy + 0.86, 2.05, 0xd8a45a);
      // 拖把桶 / 扫把 / 清洁车
      R.dB.box(0.6, 0.7, 0.5, -5.8, fy + 0.35, 3.2, 0xe8c93f); R.bar(-5.8, 3.2, 0.6, 0.5, 0.7, 'mall_prop');
      R.dB.cyl(0.03, 0.03, 1.35, -5.95, fy + 0.92, 3.2, 0x9a7a54, 6);
      R.dB.box(1.1, 0.85, 0.6, -5.4, fy + 0.45, 5.0, 0x6fb8d8); R.bar(-5.4, 5.0, 1.1, 0.6, 0.9, 'mall_prop');
      R.dB.box(0.3, 0.3, 0.3, -5.7, fy + 1.02, 5.0, 0xf0f4f6);
      // 饮水机
      R.dB.box(0.45, 1.1, 0.45, 6.0, fy + 0.55, 4.8, 0xeef2f4); R.dB.cyl(0.16, 0.16, 0.42, 6.0, fy + 1.34, 4.8, 0x8fd4f0, 10); R.bar(6.0, 4.8, 0.5, 0.5, 1.1, 'mall_prop');
      // 靠墙纸箱堆
      for (var b = 0; b < 8; b++) {
        var bx0 = 4.0 + (b % 4) * 0.78, bz0 = zb + 1.3 + Math.floor(b / 4) * 0.8, bb = b % 2 ? 0.74 : 0.58;
        R.dB.box(0.72, bb, 0.7, bx0, fy + bb / 2, bz0, b % 3 === 0 ? 0xc9a878 : 0xb98e5f);
        R.dB.box(0.74, 0.07, 0.72, bx0, fy + 0.2, bz0, 0x8a6a45);
      }
      R.bar(5.2, zb + 1.7, 3.0, 1.6, 1.2, 'mall_prop');
      if (r.sub === 'kitchen') {
        // 不锈钢备餐台 + 灶台 + 汤锅
        R.dB.box(4.6, 0.92, 1.0, 2.2, fy + 0.46, 1.2, 0xbfc9cf); R.dB.box(4.66, 0.06, 1.06, 2.2, fy + 0.95, 1.2, 0xd9e2e7); R.bar(2.2, 1.2, 4.7, 1.1, 0.96, 'mall_counter');
        for (var p = 0; p < 3; p++) { var px = 1.0 + p * 1.2; R.dB.cyl(0.26, 0.22, 0.34, px, fy + 1.14, 1.2, 0x8a949c, 12); R.dB.cyl(0.28, 0.28, 0.05, px, fy + 1.32, 1.2, 0x6a747c, 12); R.dG.box(0.3, 0.05, 0.02, px, fy + 1.0, 1.72, 0xff7a3a); }
        R.dB.box(1.6, 2.1, 1.1, 4.6, fy + 1.05, -1.6, 0xb4bfc6); R.dB.box(1.64, 0.08, 1.14, 4.6, fy + 1.4, -1.6, 0x8a959c); R.bar(4.6, -1.6, 1.7, 1.2, 2.1, 'mall_prop');
        R.clerk({ color: 0xf2f2ee, hair: 'short', hairColor: 0x2a2a2a, acc: 'cap', accColor: 0xffffff, name: '大厨', scale: 1.1 }, 2.2, 2.15, 0, '大厨');
      } else if (r.sub === 'projection') {
        // 放映机房：放映机 + 胶片盘 + 配电柜
        R.dB.box(1.0, 0.8, 1.2, 2.0, fy + 0.4, 2.8, 0x5a646c); R.dB.box(0.76, 0.56, 0.9, 2.0, fy + 1.08, 2.8, 0x333c44);
        R.dG.box(0.26, 0.26, 0.05, 2.0, fy + 1.1, 3.27, 0xfff2c8); R.bar(2.0, 2.8, 1.1, 1.3, 1.4, 'mall_prop');
        for (var rl = 0; rl < 4; rl++) { R.dB.cyl(0.42, 0.42, 0.12, -3.6 + rl * 1.0, fy + 1.5, 3.6, 0x5a646c, 14); R.dB.cyl(0.2, 0.2, 0.14, -3.6 + rl * 1.0, fy + 1.5, 3.6, 0x2f363c, 10); }
        R.box(-2.1, 3.6, 3.6, 0.9, 0.7, 0xd9c4a2, 'mall_shelf');
        R.dB.box(1.0, 1.9, 0.5, 6.4, fy + 0.95, 1.4, 0x4a5560); R.bar(6.4, 1.4, 1.1, 0.6, 1.9, 'mall_prop');
        for (var lz = 0; lz < 3; lz++) R.dG.box(0.06, 0.06, 0.06, 6.05, fy + 1.5 - lz * 0.3, 1.55, [0x5fe06a, 0xffd45e, 0xff5e5e][lz]);
        R.clerk({ color: 0x6f8aa8, hair: 'sidepart', hairColor: 0x303a44, name: '放映员', scale: 1.05 }, 3.2, 1.4, -0.7, '放映员');
      } else {
        var tnames = { logistics: '保洁阿姨', restock: '理货小哥', store: '库管大叔' };
        var topt = { logistics: { color: 0x6fa8c8, hair: 'bun', hairColor: 0x555a66, name: '保洁阿姨', scale: 0.98 }, restock: { color: 0x7fc97a, hair: 'short', hairColor: 0x2c3324, name: '理货小哥', scale: 1.04 }, store: { color: 0x8a9ab8, hair: 'sidepart', hairColor: 0x3a3a3a, glasses: true, name: '库管大叔', scale: 1.08 } }[r.sub || 'logistics'];
        R.clerk(topt, -4.6, 3.9, 0.5, tnames[r.sub || 'logistics'] || '员工');
      }
      R.talk('staff', -2.0, 3.0, '在员工休息区歇口气', '员工休息区：辛苦了！桌上还留着半盒饼干。');
    },
    // ---------- 顾客服务中心 ----------
service: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      var B = R.dB, G = R.dG, GL = R.dGlass;
      // 地面：米白地砖 + 导视线
      B.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xe8e2d6);
      for (var ix = -5; ix <= 5; ix++) B.box(0.03, 0.012, d - 0.7, ix * 1.7, fy + 0.024, 0, 0xcfc4b2);
      for (var iz = -4; iz <= 4; iz++) B.box(w - 0.7, 0.012, 0.03, 0, fy + 0.024, iz * 1.7, 0xcfc4b2);
      B.box(w - 0.8, 0.05, 0.35, 0, fy + 0.035, 5.6, 0x2f7d9c);
      // 背景墙 + 招牌
      B.box(13.0, 3.72, 0.16, -0.4, fy + 1.95, zb + 0.24, 0x1f5f7a);
      B.box(13.0, 0.09, 0.2, -0.4, fy + 3.76, zb + 0.26, 0xd9b56a);
      R.sign('顾客服务中心 · SERVICE CENTER', -0.4, 3.12, zb + 0.35, 0, 8.4, 0.82, { bg: '#164c64', fg: '#eaf8ff', size: 60 });
      R.sign('咨询 · 寄存 · 租借 · 失物招领 · 投诉建议 · 会员积分 · 礼品包装', -0.4, 2.42, zb + 0.35, 0, 7.8, 0.42, { bg: '#1f6f8f', fg: '#d9f2ff', size: 36 });
      R.bar(-0.4, zb + 0.24, 13.0, 0.2, 3.7, 'mall_wall');
      // 服务台：长台 + 3 个窗口（吊灯 + 显示屏 + 立牌 + 电话）
      R.counterX(-6.2, 3.6, zb + 2.45, 1.06, 0x2f7d9c, 0xf4fafc, 0.76);
      R.sign('① 咨询 / 会员积分', -4.3, 2.02, zb + 1.96, 0, 2.2, 0.36, { bg: '#164c64', fg: '#eaf8ff', size: 36 });
      R.sign('② 寄存 / 租借 / 礼品包装', -0.9, 2.02, zb + 1.96, 0, 2.6, 0.36, { bg: '#164c64', fg: '#eaf8ff', size: 36 });
      R.sign('③ 失物招领 / 投诉建议', 2.5, 2.02, zb + 1.96, 0, 2.4, 0.36, { bg: '#164c64', fg: '#eaf8ff', size: 36 });
      for (var wn = 0; wn < 3; wn++) {
        var wnx = -4.3 + wn * 3.4;
        B.cyl(0.02, 0.02, 0.75, wnx, fy + 3.0, zb + 2.45, 0x8a949c, 5);
        G.cyl(0.24, 0.32, 0.26, wnx, fy + 2.6, zb + 2.45, 0xfff0c8, 12);
      }
      B.box(0.44, 0.32, 0.08, -4.8, fy + 1.26, zb + 2.3, 0x1c2b36); G.box(0.36, 0.22, 0.02, -4.8, fy + 1.28, zb + 2.35, 0x7fe4ff);
      B.box(0.44, 0.32, 0.08, -1.4, fy + 1.26, zb + 2.3, 0x1c2b36); G.box(0.36, 0.22, 0.02, -1.4, fy + 1.28, zb + 2.35, 0x7fe4ff);
      B.box(0.44, 0.32, 0.08, 2.0, fy + 1.26, zb + 2.3, 0x1c2b36); G.box(0.36, 0.22, 0.02, 2.0, fy + 1.28, zb + 2.35, 0x7fe4ff);
      B.box(0.34, 0.26, 0.24, 2.9, fy + 1.2, zb + 2.42, 0xf2f6f8);
      B.box(0.5, 0.4, 0.04, -2.9, fy + 1.3, zb + 2.48, 0xfff6cc);
      B.box(0.14, 0.2, 0.1, -5.5, fy + 1.16, zb + 2.1, 0xff8fb8); B.cyl(0.07, 0.07, 0.24, -5.5, fy + 1.34, zb + 2.1, 0xffe08a, 8);
      for (var st = 0; st < 3; st++) { B.cyl(0.035, 0.04, 0.36, -5.6 + st * 0.9, fy + 1.22, zb + 2.72, 0xc9a878, 6); B.box(0.44, 0.3, 0.02, -5.6 + st * 0.9, fy + 1.46, zb + 2.74, [0x9fd8ef, 0xffe08a, 0xf7c6d9][st]); }
      GL.box(3.0, 0.5, 0.04, -1.4, fy + 1.34, zb + 2.88, 0xe0f4fb); B.box(3.1, 0.05, 0.08, -1.4, fy + 1.62, zb + 2.88, 0xbfc9cf);
      R.clerk({ color: 0x58b6e6, hair: 'ponytail', hairColor: 0x1a5273, acc: 'hairpin_yellow', accColor: 0xffd23f, name: '服务台姐姐', scale: 1.06 }, -1.4, zb + 1.5, 0, '服务台姐姐');
      // 左侧墙：自助寄存柜（12 格，蓝白相间）+ 使用说明
      for (var i = 0; i < 12; i++) {
        var zz = zb + 1.4 + i * 0.62;
        B.box(0.5, 1.96, 0.58, -w / 2 + 0.5, fy + 1.0, zz, i % 2 ? 0x4a9bb8 : 0x3f8aa8);
        B.box(0.03, 0.2, 0.1, -w / 2 + 0.77, fy + 1.05, zz, 0xdfe6ea);
        B.box(0.02, 0.12, 0.18, -w / 2 + 0.77, fy + 1.62, zz, 0xffe08a);
        B.box(0.02, 0.06, 0.06, -w / 2 + 0.78, fy + 1.4, zz - 0.2, 0x5fe6ff);
        B.box(0.02, 0.08, 0.3, -w / 2 + 0.78, fy + 0.62, zz, 0x2f6a85);
      }
      R.bar(-w / 2 + 0.5, zb + 4.8, 0.54, 7.7, 2.0, 'mall_prop');
      R.sign('自助寄存柜 · 免费使用', -w / 2 + 0.8, 2.42, zb + 4.8, Math.PI / 2, 3.4, 0.42, { bg: '#164c64', fg: '#eaf8ff', size: 38 });
      // 轮椅 ×2（左前）
      for (var wc = 0; wc < 2; wc++) {
        var wx = -w / 2 + 1.1 + wc * 0.95, wz = 4.6;
        B.box(0.56, 0.06, 0.5, wx, fy + 0.52, wz, 0x3f8ac0);
        B.box(0.06, 0.56, 0.5, wx - 0.26, fy + 0.82, wz, 0x3f8ac0);
        B.box(0.56, 0.1, 0.06, wx, fy + 1.1, wz - 0.26, 0x2f6a9a);
        B.cyl(0.3, 0.3, 0.05, wx, fy + 0.32, wz - 0.08, 0x2f3338, 14); B.cyl(0.08, 0.08, 0.06, wx, fy + 0.32, wz - 0.08, 0xc9d2d8, 10);
        B.cyl(0.11, 0.11, 0.05, wx - 0.2, fy + 0.12, wz + 0.24, 0x2f3338, 10); B.cyl(0.11, 0.11, 0.05, wx + 0.2, fy + 0.12, wz + 0.24, 0x2f3338, 10);
        B.box(0.5, 0.05, 0.34, wx, fy + 0.06, wz + 0.3, 0x9aa4ab); R.bar(wx, wz, 0.62, 0.7, 1.0, 'mall_prop');
      }
      R.sign('轮椅 · 婴儿车 免费租借', -w / 2 + 1.9, 2.15, 4.2, 0, 2.8, 0.4, { bg: '#245a75', fg: '#e8f8ff', size: 36 });
      // 婴儿车 ×3
      for (var st2 = 0; st2 < 3; st2++) {
        var stx = 2.6 + st2 * 0.95, stz2 = 5.4;
        B.box(0.56, 0.3, 0.82, stx, fy + 0.56, stz2, st2 ? 0xf2a6b8 : 0x7fc4e8);
        B.box(0.5, 0.5, 0.3, stx, fy + 0.85, stz2 + 0.24, 0x646e78);
        B.box(0.05, 0.6, 0.05, stx, fy + 0.9, stz2 - 0.28, 0x8a949c);
        for (var wl = 0; wl < 4; wl++) B.cyl(0.11, 0.11, 0.06, stx + (wl % 2 ? 0.28 : -0.28), fy + 0.13, stz2 + (wl < 2 ? 0.3 : -0.3), 0x3a4048, 10);
        R.bar(stx, stz2, 0.62, 0.9, 0.95, 'mall_prop');
      }
      // 右后：楼层导览灯箱
      B.box(4.8, 2.6, 0.2, 5.4, fy + 1.95, zb + 0.36, 0x123c54);
      G.box(4.5, 2.2, 0.04, 5.4, fy + 1.98, zb + 0.48, 0x2a6f8f);
      R.sign('商场楼层导览 DIRECTORY', 5.4, 3.08, zb + 0.5, 0, 3.8, 0.44, { bg: '#123c54', fg: '#ffe9b8', size: 44 });
      R.sign('1F 潮流生活 · 数码 咖啡 花艺 服务台', 5.4, 2.62, zb + 0.52, 0, 3.9, 0.3, { bg: '#1f5f7a', fg: '#eaf8ff', size: 34 });
      R.sign('2F 服饰天地 · 服饰 鞋履 箱包 美妆 书咖', 5.4, 2.24, zb + 0.52, 0, 3.9, 0.3, { bg: '#1f5f7a', fg: '#eaf8ff', size: 34 });
      R.sign('3F 美食天地 · 海中捞火锅 面馆 烘焙 茶饮', 5.4, 1.86, zb + 0.52, 0, 3.9, 0.3, { bg: '#1f5f7a', fg: '#eaf8ff', size: 34 });
      R.sign('4F 河马先生 · 仓储卖场 生鲜 零食 药房 宠物', 5.4, 1.48, zb + 0.52, 0, 3.9, 0.3, { bg: '#1f5f7a', fg: '#eaf8ff', size: 34 });
      R.sign('5F 千达影城 · 影城 电玩城 抓娃娃 桌游吧', 5.4, 1.1, zb + 0.52, 0, 3.9, 0.3, { bg: '#1f5f7a', fg: '#eaf8ff', size: 34 });
      R.bar(5.4, zb + 0.36, 4.9, 0.26, 3.25, 'mall_wall');
      // 失物招领玻璃展示柜（右中）
      B.box(2.4, 0.9, 0.72, 5.6, fy + 0.45, -1.6, 0xb98e5f); GL.box(2.3, 1.0, 0.64, 5.6, fy + 1.42, -1.6, 0xdff3fb);
      B.box(2.46, 0.08, 0.78, 5.6, fy + 1.95, -1.6, 0x8a6a4a);
      B.box(0.5, 0.06, 0.14, 4.9, fy + 1.02, -1.6, 0x3f8ac0); B.box(0.3, 0.1, 0.2, 4.88, fy + 1.14, -1.6, 0x2f5f8f);
      B.box(0.42, 0.22, 0.3, 5.6, fy + 0.95, -1.64, 0xf2b84b); B.box(0.1, 0.12, 0.06, 5.6, fy + 1.12, -1.64, 0x2a2a2a);
      B.sph(0.15, 6.3, fy + 1.1, -1.6, 0xff8fb8, 1); B.sph(0.1, 6.3, fy + 1.32, -1.6, 0xfff2ee, 1);
      B.box(0.3, 0.2, 0.06, 5.0, fy + 1.0, -1.5, 0x2a2a2a); B.box(0.26, 0.17, 0.02, 5.0, fy + 1.0, -1.46, 0x7fe4ff);
      R.bar(5.6, -1.6, 2.5, 0.8, 1.9, 'mall_prop');
      R.sign('失物招领 · LOST & FOUND', 5.6, 2.42, -1.6, 0, 2.8, 0.44, { bg: '#164c64', fg: '#eaf8ff', size: 38 });
      // 等候沙发区（右前）：两排对坐 + 茶几 + 纸杯
      R.sofa(5.8, 3.2, 2.6, 1, 0x6fa8c8); R.sofa(5.8, 1.4, 2.6, -1, 0x6fa8c8);
      R.box(5.8, 2.3, 1.3, 0.42, 0.95, 0xe9dcc6, 'mall_table'); B.box(1.36, 0.05, 1.0, 5.8, fy + 0.44, 2.3, 0xfaf4ea);
      B.box(0.22, 0.05, 0.16, 5.5, fy + 0.49, 2.2, 0x4a7a9a); B.box(0.2, 0.04, 0.15, 6.0, fy + 0.48, 2.4, 0xd85a5a); B.cyl(0.07, 0.05, 0.1, 5.7, fy + 0.52, 2.5, 0xfff2d6, 8);
      // 排队叫号机 + 导览资料架 + 饮水机
      B.box(0.62, 1.5, 0.5, 1.2, fy + 0.75, 5.4, 0x3f8ac0); G.box(0.44, 0.3, 0.04, 1.2, fy + 1.26, 5.67, 0x8ff0ff);
      B.box(0.46, 0.08, 0.06, 1.2, fy + 0.98, 5.68, 0x1c2b36); R.bar(1.2, 5.4, 0.66, 0.54, 1.5, 'mall_prop');
      R.sign('取号排队', 1.2, 1.72, 5.5, 0, 1.1, 0.26, { bg: '#245a75', fg: '#e8f8ff', size: 38 });
      B.box(1.1, 1.3, 0.36, -3.6, fy + 0.65, 5.6, 0xc9a878); R.bar(-3.6, 5.6, 1.1, 0.42, 1.3, 'mall_prop');
      for (var pm = 0; pm < 4; pm++) B.box(0.22, 0.32, 0.04, -4.05 + pm * 0.24, fy + 1.04, 5.78, [0xffe08a, 0x9fd8ef, 0xf7c6d9, 0xb8e6c9][pm]);
      B.box(2.0, 0.05, 0.3, -3.6, fy + 1.0, 5.72, 0xe8f8ff); R.sign('商场地图 · 活动手册 免费取阅', -3.6, 1.84, 5.62, 0, 2.2, 0.26, { bg: '#245a75', fg: '#e8f8ff', size: 34 });
      B.box(0.45, 1.05, 0.45, -6.6, fy + 0.52, 6.2, 0xeef2f4); B.cyl(0.16, 0.16, 0.42, -6.6, fy + 1.28, 6.2, 0x8fd4f0, 10); R.bar(-6.6, 6.2, 0.5, 0.5, 1.05, 'mall_prop');
      B.box(0.3, 0.28, 0.06, -6.6, fy + 1.36, 6.42, 0x3f8ac0); G.box(0.08, 0.06, 0.02, -6.6, fy + 1.38, 6.46, 0xff5e5e);
      R.plant(-7.9, zb + 1.4, 1.4); R.plant(7.9, zb + 1.4, 1.3); R.plant(-7.8, 6.6, 1.2); R.plant(7.9, 5.4, 1.2);
      // 礼品包装台（左侧柜台上方标识）
      R.shop('mall_gift', -1.2, 0.9, '用积分兑换小礼品', '顾客服务中心：消费积分可以兑换小礼品，今天有云朵棉花糖和方岛明信片～', '服务台姐姐');
      var p0 = R.tx(-1.4, zb + 3.7);
      spot(R.def, 'mt_' + R.key + '_svc', p0[0], p0[1], 2.4, '咨询服务台姐姐', function () {
        if (XF.ui.dialogue && XF.ui.dialogue.start) {
          try { XF.ui.dialogue.start({ speaker: '服务台姐姐', lines: ['您好！方岛中心商场共 5 层：1F 数码咖啡花艺、2F 服饰美妆书咖、3F 美食天地和海中捞火锅、4F 河马先生会员店、5F 千达影城和星光电玩城。', '电动扶梯在中庭西侧，直达每一层；观光电梯在北侧走廊东头，按 E 选楼层。', '寄存柜、轮椅、婴儿车、失物招领都在一楼服务台，有需要随时来找我！'] }); return; } catch (e) { }
        }
        if (XF.ui.hud) XF.ui.hud.toast('服务台姐姐：扶梯在中庭西侧，电梯在北侧东头～', true);
      }, { y: fy + 0.9 });
      R.talk('lockers', -w / 2 + 1.3, zb + 4.6, '使用自助寄存柜', '把背包塞进 07 号柜，柜门“咔哒”一声锁好了。');
    },
    // ---------- 母婴室 · 儿童休息区 ----------
    nursery: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xf6e4e6);
      R.dB.box(w - 0.6, 0.02, 5.2, 0, fy + 0.022, zb + 3.0, 0xbfe3d9); // 软垫区
      for (var i = 0; i < 8; i++) R.dB.box(1.1, 0.012, 1.1, -5.4 + (i % 4) * 1.3, fy + 0.034, zb + 2.2 + Math.floor(i / 4) * 1.4, i % 2 ? 0xaedcef : 0xf7d7e2);
      R.sign('母婴室 · 儿童休息区', 0, 3.15, zb + 0.25, 0, 5.6, 0.66, { bg: '#7a4660', fg: '#ffeef6', size: 52 });
      R.sign('请保持安静 · 用后请清洁 · 谢谢配合', 0, 2.5, zb + 0.25, 0, 4.6, 0.38, { bg: '#9a5f7a', fg: '#fff0f6', size: 34 });
      // 尿布台 ×3（后墙左）
      for (var c = 0; c < 3; c++) {
        var cx2 = -5.2 + c * 1.5, cz2 = zb + 1.15;
        R.counterX(cx2 - 0.66, cx2 + 0.66, cz2, 0.95, 0xf2d8e0, 0xffffff, 0.68);
        R.dB.box(1.05, 0.1, 0.56, cx2, fy + 1.03, cz2, 0xbfe6f2);
        R.dB.box(1.12, 0.06, 0.06, cx2, fy + 1.1, cz2 - 0.3, 0xd9a6b8); R.dB.box(1.12, 0.06, 0.06, cx2, fy + 1.1, cz2 + 0.3, 0xd9a6b8);
        R.dB.cyl(0.14, 0.11, 0.24, cx2 + 0.4, fy + 1.18, cz2, 0xfefefe, 8);
        R.sign('尿布台', cx2, 2.25, zb + 0.25, 0, 1.0, 0.3, { bg: '#9a5f7a', fg: '#ffeef6', size: 40 });
      }
      // 洗手台 + 镜子
      R.counterZ(-0.6, 1.0, -w / 2 + 0.68, 0.82, 0xf2f6f8, 0xffffff, 0.62);
      R.dB.cyl(0.2, 0.16, 0.12, -w / 2 + 0.68, fy + 0.89, 0.2, 0xffffff, 10); R.dB.box(0.05, 0.18, 0.05, -w / 2 + 0.42, fy + 0.99, 0.2, 0xb9c4cc);
      R.dGlass.box(0.04, 0.8, 1.2, -w / 2 + 0.35, fy + 1.72, 0.2, 0xe6f5fb);
      // 哺乳区屏风 + 沙发
      R.dB.box(0.1, 2.0, 3.2, 3.2, fy + 1.0, zb + 2.5, 0xb9a6d8); R.bar(3.2, zb + 2.5, 0.16, 3.2, 2.0, 'mall_prop');
      R.sofa(5.0, zb + 2.0, 1.9, 1, 0xf0a6b8);
      R.sofa(5.0, zb + 3.8, 1.9, -1, 0xf0a6b8);
      R.dB.box(1.0, 0.5, 0.5, 5.0, fy + 0.3, zb + 2.9, 0xc9a878);
      R.sign('哺乳区 · 请勿打扰', 3.28, 1.65, zb + 2.5, Math.PI / 2, 1.8, 0.4, { bg: '#8a4a6a', fg: '#fff0f6', size: 38 });
      // 婴儿床
      R.dB.box(1.3, 0.1, 0.72, 1.2, fy + 0.42, zb + 1.3, 0xf2f2ee);
      R.dB.box(1.3, 0.06, 0.06, 1.2, fy + 0.95, zb + 1.62, 0xf2f2ee); R.dB.box(1.3, 0.06, 0.06, 1.2, fy + 0.95, zb + 0.98, 0xf2f2ee);
      for (var cb = 0; cb < 6; cb++) R.dB.box(0.04, 0.5, 0.04, 0.6 + cb * 0.24, fy + 0.7, zb + 1.62, 0xf2f2ee);
      R.dB.box(1.1, 0.12, 0.54, 1.2, fy + 0.52, zb + 1.3, 0xf7d7e2);
      R.bar(1.2, zb + 1.3, 1.34, 0.76, 0.98, 'mall_prop');
      // 玩具角 + 球池
      R.box(-1.2, -2.3, 2.0, 0.28, 1.6, 0xbfe3d9, 'mall_prop');
      var TC = [0xffd66b, 0xff8f8f, 0x8fd6ff, 0x9fe08a, 0xc9a0e8];
      for (var tb = 0; tb < 10; tb++) R.dB.sph(0.16, -1.95 + (tb % 5) * 0.38, fy + 0.4 + Math.floor(tb / 5) * 0.1, -2.6 + (tb % 2) * 0.44, TC[tb % 5]);
      // 玩具箱 / 小书架 / 滑梯
      R.box(1.6, -2.4, 1.2, 0.62, 0.7, 0xf2b84b, 'mall_prop'); R.dB.box(1.0, 0.5, 0.1, 1.6, fy + 1.0, -2.74, 0xff8f8f);
      R.box(-5.9, -2.2, 0.5, 1.1, 1.8, 0xe9d8c0, 'mall_shelf');
      for (var bk = 0; bk < 3; bk++) for (var bj = 0; bj < 5; bj++) R.dB.box(0.07, 0.3, 0.16, -w / 2 + 1.0 + bk * 0.12, fy + 0.5 + Math.floor(bj / 3) * 0.36, zb + 3.7 + (bj % 3) * 0.22, PAL_BOOK[(bk * 3 + bj) % PAL_BOOK.length]);
      R.dB.box(1.4, 0.5, 0.8, 4.8, fy + 0.25, 4.2, 0xffd66b); R.dB.box(1.2, 0.5, 0.7, 4.8, fy + 0.72, 4.2, 0x8fd6ff);
      R.dB.box(1.4, 0.5, 0.8, 4.8, fy + 1.18, 4.2, 0xff9fb8);
      R.bar(4.8, 4.2, 1.5, 0.9, 1.45, 'mall_prop');
      R.plant(-5.8, 5.0, 1.0); R.plant(6.4, 5.1, 1.1);
      R.talk('diaper', -3.7, -3.2, '看看尿布台', '尿布台擦得很干净，旁边备着湿巾和纸尿裤。');
      R.talk('play', -1.2, -1.0, '在玩具角玩一会儿', '软垫软软的，球池里的小球捏起来咔嚓响。');
      R.talk('nurse', 4.6, 0.0, '看看哺乳区提示', '“哺乳区使用中，请勿打扰。” 屏风后亮着一盏暖黄小灯。');
    },
    // ---------- 潮流衣橱 ----------
    clothes: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xe9d8c8);
      R.sign('潮流衣橱 · FASHION', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#56304c', fg: '#ffe6f4', size: 48 });
      R.rackZ(-1.9, 1.0, -w / 2 + 0.62, PAL_CLOTH, 1);
      R.rackZ(-1.9, 1.0, w / 2 - 0.62, PAL_CLOTH.slice().reverse(), -1);
      R.shelfX(-2.0, 2.0, zb + 0.42, 2.2, PAL_CLOTH, 1, 4);
      R.counterX(-1.2, 1.2, 0.35, 0.78, 0xe6d6c2, 0xf8f2e8, 0.8);
      for (var i = 0; i < 6; i++) {
        var fc = PAL_CLOTH[(i + 2) % PAL_CLOTH.length];
        R.dB.box(0.3, 0.08, 0.42, -0.9 + (i % 3) * 0.42, fy + 0.86 + Math.floor(i / 3) * 0.1, 0.35 + (i % 2 ? 0.1 : -0.1), fc);
      }
      R.dGlass.box(0.5, 1.9, 0.05, 2.75, fy + 1.25, zb + 0.34, 0xe2f4fb); R.dB.box(0.64, 2.06, 0.06, 2.75, fy + 1.25, zb + 0.3, 0xc9a878);
      R.counterX(1.4, 3.2, 1.15, 1.02, 0x6a4a7a, 0xf6eff8, 0.56);
      R.dB.box(0.34, 0.28, 0.06, 2.8, fy + 1.16, 1.05, 0x2f243a); R.dG.box(0.26, 0.18, 0.02, 2.8, fy + 1.18, 1.09, 0xffb6e0);
      R.clerk({ color: 0xe78fb8, hair: 'ponytail', hairColor: 0x3a2333, acc: 'hairpin_yellow', accColor: 0xffd23f, name: '服装导购', scale: 1.05 }, 2.25, 1.85, Math.PI, '服装导购');
      R.shop('mall_clothes', -1.95, 1.35, '挑衣服 · 试穿选购', '欢迎光临潮流衣橱！新款 T 恤和牛仔裤都在架上。', '服装导购');
    },
    // ---------- 鞋履馆 ----------
    shoes: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xdde3e8);
      R.sign('鞋履馆 · SNEAKER LAB', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#2f3f58', fg: '#eaf2ff', size: 48 });
      R.shelfZ(-2.1, 0.9, -w / 2 + 0.5, 2.25, [0xf2f2ee, 0x4aa3df, 0xe2574c, 0x3a4650, 0xf5d15c, 0x8ac75a], 1, 5);
      R.shelfZ(-2.1, 0.9, w / 2 - 0.5, 2.25, [0x3a4650, 0xf2f2ee, 0xe2574c, 0x4aa3df, 0xf5d15c], -1, 5);
      R.shelfX(-1.8, 1.8, zb + 0.42, 2.2, [0xf2f2ee, 0x4aa3df, 0xe2574c, 0xf5d15c, 0x3a4650], 1, 4);
      // 中岛展台 + 限量球鞋
      R.counterX(-1.1, 1.1, 0.35, 0.78, 0xe8edf1, 0xfafcfe, 0.7);
      for (var s = 0; s < 2; s++) {
        R.dB.box(0.34, 0.1, 0.6, -0.45 + s * 0.9, fy + 0.88, 0.35, s ? 0xe2574c : 0x4aa3df);
        R.dB.box(0.36, 0.06, 0.62, -0.45 + s * 0.9, fy + 0.84, 0.35, 0xffffff);
        R.dB.box(0.1, 0.42, 0.3, -0.45 + s * 0.9, fy + 1.15, 0.35, 0xf2f2ee);
      }
      // 试鞋长凳 ×2
      R.box(-2.3, 1.55, 1.4, 0.42, 0.5, 0x8a6a4a, 'mall_chair'); R.dB.box(1.44, 0.08, 0.54, -2.3, fy + 0.46, 1.55, 0xc9a878);
      R.box(2.3, 1.55, 1.4, 0.42, 0.5, 0x8a6a4a, 'mall_chair'); R.dB.box(1.44, 0.08, 0.54, 2.3, fy + 0.46, 1.55, 0xc9a878);
      R.dGlass.box(0.5, 1.9, 0.05, 2.75, fy + 1.25, zb + 0.34, 0xe2f4fb); R.dB.box(0.64, 2.06, 0.06, 2.75, fy + 1.25, zb + 0.3, 0xc9a878);
      R.counterX(1.4, 3.2, 1.15, 1.02, 0x3d4f6a, 0xeef3fa, 0.56);
      R.clerk({ color: 0x6fa8d8, hair: 'short', hairColor: 0x1c2a3a, acc: 'cap', accColor: 0xe2574c, name: '鞋履导购', scale: 1.05 }, 2.25, 1.85, Math.PI, '鞋履导购');
      R.shop('mall_shoes', -1.2, 1.3, '试穿跑鞋 · 选购', '欢迎光临鞋履馆！新款跑鞋和帆布鞋都可以试穿。', '鞋履导购');
    },
    // ---------- 箱包配饰 ----------
    bags: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xe6dcc8);
      R.sign('箱包配饰 · BAGS & MORE', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#5e441f', fg: '#fff0d2', size: 46 });
      R.shelfZ(-2.1, 0.9, -w / 2 + 0.55, 2.2, PAL_CLOTH, 1, 4);
      R.shelfZ(-2.1, 0.9, w / 2 - 0.55, 2.2, PAL_CLOTH.slice(3), -1, 4);
      // 后墙挂包墙：包体 + 提手
      var BG = [0xc8687a, 0xe8b04a, 0x6f9fc8, 0x8fae6a, 0x3f4a5a, 0xa77fc0];
      for (var row = 0; row < 3; row++) for (var i = 0; i < 5; i++) {
        var bx2 = -2.2 + i * 1.1, by2 = fy + 0.8 + row * 0.62, bz2 = zb + 0.34;
        R.dB.box(0.62, 0.44, 0.2, bx2, by2, bz2, BG[(i + row * 2) % BG.length]);
        R.dB.box(0.32, 0.05, 0.06, bx2, by2 + 0.29, bz2 + 0.04, 0x8a6a45);
        R.dB.box(0.44, 0.06, 0.22, bx2, by2 + 0.16, bz2 + 0.02, 0xfaf3e4);
      }
      R.dB.box(5.6, 0.06, 0.05, 0, fy + 2.1, zb + 0.34, 0x8a6a45); R.dB.box(5.6, 0.06, 0.05, 0, fy + 1.48, zb + 0.34, 0x8a6a45);
      R.bar(0, zb + 0.35, 5.8, 0.3, 2.2, 'mall_prop');
      // 中岛箱包台
      R.counterX(-1.1, 1.1, 0.35, 0.78, 0xb98a5a, 0xf3e2c4, 0.7);
      R.dB.box(0.66, 0.46, 0.46, -0.45, fy + 1.0, 0.35, 0xc8687a); R.dB.box(0.42, 0.06, 0.08, -0.45, fy + 1.26, 0.35, 0x6b4630);
      R.dB.box(0.5, 0.5, 0.5, 0.5, fy + 1.04, 0.35, 0x3f4a5a); R.dB.box(0.34, 0.06, 0.08, 0.5, fy + 1.32, 0.35, 0xf5d15c);
      R.counterX(1.4, 3.2, 1.15, 1.02, 0x7a5a3a, 0xfaf2e4, 0.56);
      R.dB.box(0.34, 0.28, 0.06, 2.8, fy + 1.16, 1.05, 0x2a2a2a); R.dG.box(0.26, 0.18, 0.02, 2.8, fy + 1.18, 1.09, 0xffd66b);
      R.clerk({ color: 0xe8b04a, hair: 'bun', hairColor: 0x3a2a1a, acc: 'bow', accColor: 0xc8687a, name: '配饰店员', scale: 1.04 }, 2.25, 1.85, Math.PI, '配饰店员');
      R.shop('mall_bags', -1.1, 1.35, '挑箱包 · 买配饰', '欢迎光临箱包配饰！双肩包、棒球帽和围巾都在架上。', '配饰店员');
    },
    // ---------- 运动装备 ----------
    sports: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xd2ddd8);
      R.sign('运动装备 · SPORTS', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#185656', fg: '#e2fffb', size: 50 });
      R.shelfX(-3.35, -0.5, zb + 0.42, 2.2, [0x4aa3df, 0xf5d15c, 0xe2574c, 0x8ac75a, 0xf2f2ee], 1, 4);
      R.shelfX(0.5, 3.35, zb + 0.42, 2.2, [0x8ac75a, 0xe2574c, 0x4aa3df, 0x3a4650], 1, 4);
      R.shelfZ(-1.9, 0.7, -w / 2 + 0.5, 2.1, [0x4aa3df, 0xf2f2ee, 0xf5d15c, 0xe2574c], 1, 4);
      R.shelfZ(-1.9, 0.7, w / 2 - 0.5, 2.1, [0xe2574c, 0x8ac75a, 0xf2f2ee], -1, 4);
      // 球架：足球/篮球/排球/网球筐
      var BC = [0xf2f2ee, 0xd97a3a, 0xf5d15c, 0x4aa3df, 0x8ac75a];
      for (var b = 0; b < 3; b++) {
        R.dB.box(1.1, 0.6, 0.6, -2.0 + b * 1.25, fy + 0.3, 0.4, 0x6b747c); R.bar(-2.0 + b * 1.25, 0.4, 1.1, 0.6, 0.6, 'mall_prop');
        R.dB.sph(0.2, -2.25 + b * 1.25, fy + 0.82, 0.4, BC[b], 1); R.dB.sph(0.18, -1.82 + b * 1.25, fy + 0.8, 0.48, BC[(b + 2) % 5], 1);
        R.dB.box(0.36, 0.16, 0.02, -2.0 + b * 1.25, fy + 0.45, 0.71, 0xfff6cc);
      }
      // 帐篷/运动包
      R.dB.box(0.9, 1.2, 0.7, 2.5, fy + 0.6, zb + 1.0, 0x3f8aa0, 0.2, 0.3); R.bar(2.5, zb + 1.0, 1.2, 1.0, 1.3, 'mall_prop');
      R.counterX(1.4, 3.2, 1.15, 1.02, 0x2f7a7a, 0xeaf8f6, 0.56);
      R.clerk({ color: 0x4aa3c8, hair: 'short', hairColor: 0x1f2e2e, acc: 'cap', accColor: 0xf5d15c, name: '运动导购', scale: 1.08 }, 2.25, 1.85, Math.PI, '运动导购');
      R.shop('mall_sports', -1.6, 1.35, '挑运动装备', '欢迎光临运动装备！风筝、护目镜、跑鞋和水都备齐了。', '运动导购');
    },
    // ---------- 童装玩具屋 ----------
    kids: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xfbe9d8);
      R.sign('童装玩具屋 · KIDS', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#7a3546', fg: '#fff0f3', size: 48 });
      var KC = [0xff9fb8, 0x8fd6ff, 0xffe08a, 0xa8e6b0, 0xc9a0e8, 0xffb07a];
      R.rackX(-3.1, -0.7, zb + 0.75, KC, 1);
      R.rackX(0.7, 3.1, zb + 0.75, KC.slice().reverse(), 1);
      R.shelfZ(-1.9, 0.6, -w / 2 + 0.5, 1.75, KC, 1, 4);
      R.shelfZ(-1.9, 0.6, w / 2 - 0.5, 1.75, KC, -1, 4);
      // 玩具岛台：玩偶 + 积木
      R.counterX(-1.2, 1.2, 0.3, 0.7, 0xffe6c8, 0xfff8ee, 0.8);
      for (var t = 0; t < 4; t++) {
        R.dB.sph(0.17, -0.78 + t * 0.5, fy + 0.9, 0.3, [0xf2b07a, 0x6b4a3a, 0xffffff, 0xf7a0b8][t], 1);
        R.dB.sph(0.1, -0.78 + t * 0.5, fy + 1.13, 0.3, [0xf2b07a, 0x6b4a3a, 0xffffff, 0xf7a0b8][t], 1);
        R.dB.cyl(0.04, 0.06, 0.06, -0.87 + t * 0.5, fy + 1.2, 0.3, [0xf2b07a, 0x6b4a3a, 0xffffff, 0xf7a0b8][t], 6);
        R.dB.cyl(0.04, 0.06, 0.06, -0.69 + t * 0.5, fy + 1.2, 0.3, [0xf2b07a, 0x6b4a3a, 0xffffff, 0xf7a0b8][t], 6);
      }
      R.dB.box(0.3, 0.3, 0.3, 0.0, fy + 0.88, 0.2, 0xff8f8f);
      R.counterX(1.4, 3.2, 1.15, 0.95, 0xffc0a0, 0xfff4e8, 0.56);
      R.clerk({ color: 0xf7a0b8, hair: 'twintails', hairColor: 0x5a3a2a, acc: 'bow', accColor: 0xffe08a, name: '玩具店姐姐', scale: 1.0 }, 2.25, 1.82, Math.PI, '玩具店姐姐');
      R.shop('mall_kids', -1.4, 1.4, '挑玩具 · 买童装', '欢迎光临童装玩具屋！方岛熊、廿七猫玩偶都在这儿。', '玩具店姐姐');
      // 考据：小方趣生活1 第25章 童装玩具屋：魔方陈列墙（三阶/二阶/异形/SQ-1 压扁款，低面数合批复用；贴后墙上部，不堵货架与岛台）
      var MQ = [0xe83a3a, 0x3a7ae8, 0xf2c14e, 0x4aa85a, 0x8a5ad8, 0xffffff];
      for (var mq = 0; mq < 12; mq++) {
        var mqx = -1.8 + (mq % 3) * 1.8, mqz = zb + 0.45, mqy = fy + 2.35 + Math.floor(mq / 3) * 0.55;
        var mqFlat = mq === 11; // SQ-1 压扁款
        R.dB.box(mqFlat ? 0.34 : 0.3, mqFlat ? 0.18 : 0.3, 0.24, mqx, mqy, mqz, MQ[mq % 6]);
      }
    },
    // ---------- 花漾美妆（大） ----------
    beauty: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xf7e8ec);
      for (var ix = -4; ix <= 4; ix++) R.dB.box(0.03, 0.012, d - 0.7, ix * 1.5, fy + 0.024, 0, 0xefd3da);
      R.sign('花漾美妆 · BEAUTY & CARE', 0, 3.08, zb + 0.25, 0, 6.4, 0.8, { bg: '#8a4160', fg: '#fff0f6', size: 52 });
      // 后墙：整面化妆品展示柜（白柜 + 发光层板 + 小瓶）
      R.dB.box(9.6, 2.5, 0.42, 0, fy + 1.28, zb + 0.5, 0xfaf4f6);
      R.bar(0, zb + 0.5, 9.6, 0.46, 2.5, 'mall_shelf');
      var MC = [0xf08bb8, 0xffe08a, 0x9fd8ef, 0xf7c6d9, 0xb8e6c9, 0xc9a0e8, 0xff9f7a];
      for (var lv = 0; lv < 4; lv++) {
        var ly = fy + 0.5 + lv * 0.54;
        R.dG.box(9.4, 0.04, 0.06, 0, ly + 0.02, zb + 0.74, 0xffe6f0);
        for (var bi = 0; bi < 22; bi++) bgStock(R.dB, MC, -4.5 + bi * 0.43, ly + 0.04, zb + 0.66, bi + lv * 3, 0.78);
      }
      // 两侧彩妆专柜
      R.shelfZ(-3.6, 1.2, -w / 2 + 0.55, 2.1, MC, 1, 4);
      R.shelfZ(-3.6, 1.2, w / 2 - 0.55, 2.1, MC.slice(2), -1, 4);
      // 中岛 4 个体验台（留出中央通道 x±1.4）
      var ix2 = [-4.4, -2.6, 2.6, 4.4], iz2 = [-2.8, 0.4];
      for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) {
        var ttx = ix2[b * 2 + (a === 0 ? 0 : 1)], ttz = iz2[a];
        R.counterX(ttx - 0.65, ttx + 0.65, ttz, 0.82, 0xffffff, 0xfff4f8, 0.62);
        for (var p = 0; p < 3; p++) { bgBottle(R.dB, ttx - 0.4 + p * 0.4, fy + 0.86, ttz, MC[(p + a + b) % MC.length], 0.85); }
        R.dGlass.box(0.34, 0.3, 0.04, ttx, fy + 1.25, ttz - 0.2, 0xeaf6fc); R.dB.box(0.38, 0.34, 0.03, ttx, fy + 1.25, ttz - 0.23, 0xd9a6b8);
      }
      // 试用装试妆台（右前）+ 圆镜
      R.counterX(3.6, 6.0, 3.9, 1.0, 0xf2d8e2, 0xffffff, 0.62);
      R.dB.cyl(0.04, 0.04, 0.4, 4.8, fy + 1.2, 3.95, 0xd9a6b8, 6); R.dB.cyl(0.3, 0.3, 0.06, 4.8, fy + 1.62, 3.95, 0xf7d7e2, 14);
      for (var s = 0; s < 2; s++) { R.dB.cyl(0.19, 0.16, 0.48, 4.1 + s * 1.3, fy + 0.72 - 0.24, 4.75, 0xf2b6c8, 10); R.bar(4.1 + s * 1.3, 4.75, 0.4, 0.4, 0.48, 'mall_chair'); }
      R.clerk({ color: 0xf08bb8, hair: 'ponytail', hairColor: 0x3a2333, acc: 'bow', accColor: 0xffd23f, name: '美妆顾问', scale: 1.05 }, 4.8, 4.75, Math.PI, '美妆顾问');
      R.shop('mall_beauty', 1.8, 3.2, '挑选美妆个护', '欢迎来到花漾美妆！润唇膏、护手霜、淡香水都能试闻。', '美妆顾问');
      R.plant(-6.4, 5.0, 1.3); R.plant(6.4, -5.0, 1.2);
    },
    // ---------- 改衣坊 · 裁缝铺（大） ----------
    tailor: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xd9c2a2);
      for (var iz = -5; iz <= 5; iz++) R.dB.box(w - 0.6, 0.012, 0.03, 0, fy + 0.024, iz * 1.1, 0xc4a680);
      R.sign('改衣坊 · 裁缝铺', 0, 3.08, zb + 0.25, 0, 5.4, 0.72, { bg: '#454a66', fg: '#eef0ff', size: 54 });
      R.sign('改裤脚 · 换拉链 · 手工布艺 · 量体裁衣', 0, 2.4, zb + 0.25, 0, 4.6, 0.38, { bg: '#5a5f7a', fg: '#e8ebff', size: 34 });
      // 后墙布匹格子柜（卷布圆筒）
      R.dB.box(7.6, 2.3, 0.56, 0, fy + 1.17, zb + 0.58, 0xb98e5f);
      R.bar(0, zb + 0.58, 7.6, 0.6, 2.3, 'mall_shelf');
      var CC = PAL_CLOTH.concat([0xd9a0a0, 0x7ab0a0, 0xe8d8b8]);
      for (var row = 0; row < 3; row++) {
        R.dB.box(7.5, 0.06, 0.66, 0, fy + 0.78 + row * 0.0, zb + 0.58, 0x8a6a45);
        for (var c = 0; c < 13; c++) R.dB.box(0.3, 0.56, 0.36, -3.3 + c * 0.55, fy + 0.5 + row * 0.64, zb + 0.62, CC[(c + row * 4) % CC.length]);
        R.dB.box(7.6, 0.06, 0.62, 0, fy + 0.24 + row * 0.64, zb + 0.6, 0x8a6a45);
        R.dB.box(7.6, 0.06, 0.62, 0, fy + 0.82 + row * 0.64, zb + 0.6, 0x8a6a45);
      }
      // 裁剪大桌
      R.box(-2.6, 0.6, 3.4, 0.9, 1.6, 0x9a7a54, 'mall_table');
      R.dB.box(3.5, 0.07, 1.7, -2.6, fy + 0.94, 0.6, 0xe8dcc2);
      R.dB.box(1.2, 0.015, 1.1, -3.2, fy + 0.985, 0.6, 0xfffaf0); // 纸样
      R.dB.box(0.5, 0.02, 0.1, -2.0, fy + 0.99, 0.3, 0x8a949c); // 剪刀
      R.dB.box(0.5, 0.02, 0.1, -2.0, fy + 0.99, 0.3, 0xd9b03a, 0, 0.5);
      R.dB.box(0.06, 0.3, 0.06, -2.9, fy + 1.08, 0.2, 0xe2574c); // 线轴
      R.dB.box(0.06, 0.3, 0.06, -2.7, fy + 1.08, 0.2, 0x4aa3df);
      // 缝纫机（左前小桌）
      R.box(3.9, 1.2, 1.4, 0.78, 0.7, 0x8a6a4a, 'mall_table'); R.dB.box(1.46, 0.06, 0.76, 3.9, fy + 0.8, 1.2, 0xd9c2a2);
      R.dB.box(0.5, 0.34, 0.22, 3.9, fy + 1.0, 1.2, 0x2f3338); R.dB.box(0.12, 0.42, 0.1, 3.62, fy + 1.12, 1.2, 0x2f3338);
      R.dB.cyl(0.14, 0.14, 0.06, 4.2, fy + 1.22, 1.2, 0x7a848c, 10); R.dB.cyl(0.06, 0.06, 0.02, 4.2, fy + 1.28, 1.2, 0xe2574c, 8);
      R.dB.box(0.16, 0.06, 0.3, 3.9, fy + 1.0, 1.42, 0xffe08a);
      // 人台模特 ×3（穿衣展示）
      var MH = [[-4.6, -2.0, 0xd9a0a0], [4.6, -2.0, 0x6f9fc8], [4.8, -4.6, 0xe8b04a]];
      for (var m = 0; m < 3; m++) {
        var mx2 = MH[m][0], mz2 = MH[m][1], mc = MH[m][2];
        R.dB.cyl(0.22, 0.3, 0.05, mx2, fy + 0.03, mz2, 0x5a4a3a, 10); R.dB.cyl(0.035, 0.035, 1.0, mx2, fy + 0.55, mz2, 0x8a949c, 6);
        R.dB.cyl(0.18, 0.26, 0.72, mx2, fy + 1.42, mz2, mc, 10); R.dB.cyl(0.1, 0.18, 0.24, mx2, fy + 1.9, mz2, mc, 10);
        R.dB.sph(0.12, mx2, fy + 2.14, mz2, 0xf2e2d2, 1.1, 0.9, 0.9);
        R.bar(mx2, mz2, 0.46, 0.46, 1.8, 'mall_prop');
      }
      // 线轴架 / 纽扣柜
      R.dB.box(0.6, 2.0, 2.2, -w / 2 + 0.62, fy + 1.02, -3.2, 0xc9a878); R.bar(-w / 2 + 0.62, -3.2, 0.64, 2.2, 2.0, 'mall_shelf');
      for (var sp = 0; sp < 12; sp++) R.dB.cyl(0.09, 0.09, 0.18, -w / 2 + 0.78, fy + 0.5 + Math.floor(sp / 6) * 0.7, -4.1 + (sp % 6) * 0.32, PAL_CLOTH[sp % PAL_CLOTH.length], 8);
      // 收银台（右前）
      R.counterX(3.6, 6.0, 4.4, 1.02, 0x7a5f4a, 0xf3e8d6, 0.58);
      R.dB.box(0.34, 0.26, 0.06, 5.4, fy + 1.15, 4.32, 0x2a2a30); R.dG.box(0.26, 0.18, 0.02, 5.4, fy + 1.17, 4.36, 0xffd66b);
      R.clerk({ color: 0xb98ac8, hair: 'bun', hairColor: 0x555a66, glasses: true, name: '裁缝阿姨', scale: 1.02 }, 4.8, 5.2, Math.PI, '裁缝阿姨');
      R.shop('mall_tailor', 1.9, 3.4, '买布艺手作 · 约改衣', '欢迎来到改衣坊！裤脚可以改，发夹、围巾这些手作也在卖。', '裁缝阿姨');
      R.talk('sew', 3.9, 2.2, '看看缝纫机', '老式缝纫机擦得锃亮，脚一踩踏板就“哒哒哒”地转起来。');
    },
    // ---------- 顾客休息区（2F E1） ----------
lounge: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      var B = R.dB, G = R.dG, GL = R.dGlass;
      // 地面：暖木地板 + 地毯
      B.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xc9a878);
      for (var px = -7; px <= 7; px++) B.box(0.025, 0.012, d - 0.7, px * 1.2, fy + 0.024, 0, 0xb08f62);
      B.box(8.6, 0.03, 5.0, 0, fy + 0.03, 1.0, 0x3f6f8a); B.box(8.0, 0.03, 4.4, 0, fy + 0.045, 1.0, 0xdfe9ec);
      // 背景墙 + 招牌
      B.box(11.6, 3.6, 0.16, -1.2, fy + 1.9, zb + 0.24, 0x2f6a5a);
      R.sign('顾客休息区 · 书咖角 LOUNGE', -1.2, 3.05, zb + 0.35, 0, 7.4, 0.78, { bg: '#22424e', fg: '#e8f8ff', size: 56 });
      R.sign('共享书架 · 随手取阅 · 请放回原处', -1.2, 2.38, zb + 0.35, 0, 5.6, 0.4, { bg: '#35607a', fg: '#e8f8ff', size: 36 });
      // 后墙大书架（整面彩色书脊 + 立式隔板 + 梯子）
      for (var sh = 0; sh < 5; sh++) {
        var shx = -6.2 + sh * 2.35;
        B.box(2.3, 2.3, 0.34, shx, fy + 1.16, zb + 0.62, 0x8a5a36);
        for (var rw = 0; rw < 5; rw++) {
          B.box(2.24, 0.05, 0.42, shx, fy + 0.14 + rw * 0.48, zb + 0.66, 0x6b4226);
          var nb = 9;
          for (var bk = 0; bk < nb; bk++) {
            var bh = 0.26 + ((bk * 7 + rw * 3 + sh) % 5) * 0.03;
            B.box(0.2, bh, 0.26, shx - 1.0 + bk * 0.25, fy + 0.19 + rw * 0.48 + bh / 2, zb + 0.68, PAL_BOOK[(bk + rw * 2 + sh) % PAL_BOOK.length]);
          }
        }
        R.bar(shx, zb + 0.65, 2.34, 0.42, 2.35, 'mall_shelf');
        // 顶部小绿植 / 摆件
        if (sh % 2 === 0) { B.cyl(0.1, 0.08, 0.14, shx + 0.6, fy + 2.4, zb + 0.62, 0xe8e0d0, 8); B.sph(0.15, shx + 0.6, fy + 2.58, zb + 0.62, 0x5a9a52, 1); }
        else { B.box(0.3, 0.22, 0.2, shx - 0.5, fy + 2.44, zb + 0.62, 0xd9b56a); }
      }
      // 书架旁滑梯梯子
      B.box(0.06, 2.5, 0.06, 7.2, fy + 1.25, zb + 0.8, 0x8a5a36); B.box(0.06, 2.5, 0.06, 7.9, fy + 1.25, zb + 0.8, 0x8a5a36);
      for (var ld = 0; ld < 6; ld++) B.box(0.7, 0.05, 0.06, 7.55, fy + 0.3 + ld * 0.38, zb + 0.8, 0x8a5a36);
      // 右侧墙：充电吧台 + 高脚凳 + 插座指示灯
      R.counterZ(-3.6, 1.6, w / 2 - 0.75, 1.04, 0x6b4a2e, 0xe8d4b0, 0.56);
      for (var cs = 0; cs < 4; cs++) {
        var cz2 = -3.0 + cs * 1.2;
        B.cyl(0.2, 0.17, 0.06, w / 2 - 1.45, fy + 0.66, cz2, 0xc85a3a, 10); B.cyl(0.04, 0.04, 0.64, w / 2 - 1.45, fy + 0.34, cz2, 0x8a949c, 6); B.cyl(0.18, 0.18, 0.04, w / 2 - 1.45, fy + 0.02, cz2, 0x8a949c, 10);
        B.box(0.06, 0.08, 0.12, w / 2 - 0.5, fy + 0.62, cz2, 0xdfe6ea); G.box(0.02, 0.03, 0.05, w / 2 - 0.46, fy + 0.64, cz2, 0x5fe6ff);
        B.box(0.18, 0.02, 0.26, w / 2 - 1.1, fy + 1.05, cz2, 0x2a3038);
      }
      B.box(0.06, 1.3, 8.0, w / 2 - 0.3, fy + 1.7, -1.0, 0x2f4a44);
      R.sign('充电吧台 · 无线充 / USB / 插座', w / 2 - 0.42, 2.3, -1.0, -Math.PI / 2, 3.6, 0.42, { bg: '#22424e', fg: '#e8f8ff', size: 38 });
      // 左墙：绿植墙（三层花槽 + 垂蔓）
      for (var pw = 0; pw < 3; pw++) {
        B.box(0.34, 0.16, 8.4, -w / 2 + 0.42, fy + 0.9 + pw * 0.86, -1.2, 0x6b4a2e);
        for (var pl = 0; pl < 9; pl++) {
          var pz = -5.0 + pl * 0.94;
          B.sph(0.26, -w / 2 + 0.46, fy + 1.12 + pw * 0.86, pz, [0x4f9a52, 0x5eb05a, 0x3f8a48, 0x74b85c][(pl + pw) % 4], 0.9);
          B.sph(0.16, -w / 2 + 0.58, fy + 0.98 + pw * 0.86, pz + 0.3, 0x62b062, 1); B.sph(0.13, -w / 2 + 0.6, fy + 0.82 + pw * 0.86, pz - 0.28, 0x3f8a48, 1.15);
        }
      }
      B.box(0.06, 3.0, 8.8, -w / 2 + 0.24, fy + 1.9, -1.2, 0x2f4a44);
      R.sign('绿植墙 · 拍照打卡点', -w / 2 + 0.36, 2.9, -1.2, Math.PI / 2, 3.0, 0.4, { bg: '#22424e', fg: '#dfffe6', size: 36 });
      // 沙发组 A（左中）+ 圆茶几 + 书
      R.sofa(-4.8, 1.4, 2.6, 1, 0x4f8a9c); R.sofa(-4.8, 3.6, 2.6, -1, 0x4f8a9c);
      R.table(-4.8, 2.5, 1.2, 0.9, 0.42, 0xe9dcc6, 0x6b4a2e);
      B.box(0.3, 0.04, 0.22, -5.05, fy + 0.44, 2.4, 0xc85a4a); B.box(0.26, 0.03, 0.2, -4.45, fy + 0.435, 2.6, 0x3d6a8a);
      B.cyl(0.07, 0.05, 0.1, -4.75, fy + 0.47, 2.72, 0xffffff, 8); B.cyl(0.06, 0.06, 0.015, -4.75, fy + 0.52, 2.72, 0x8a5a34, 8);
      // 沙发组 B（右前，避开门口）：单椅 + 茶几
      R.sofa(4.4, 5.2, 1.5, 1, 0xc8855a); R.sofa(2.6, 5.2, 1.5, 1, 0xc8855a);
      R.table(3.5, 6.3, 0.9, 0.6, 0.42, 0xe9dcc6, 0x6b4a2e);
      B.cyl(0.07, 0.05, 0.1, 3.4, fy + 0.47, 6.3, 0xf2f2ee, 8);
      // 自助咖啡机 + 饮品柜（右后）
      R.counterX(3.4, 6.4, zb + 1.4, 1.0, 0x2f5f6a, 0xf2e8d6, 0.62);
      B.box(0.62, 0.86, 0.5, 4.1, fy + 1.44, zb + 1.4, 0x2a3038); B.box(0.5, 0.3, 0.06, 4.1, fy + 1.66, zb + 1.66, 0x1c222a); G.box(0.36, 0.18, 0.02, 4.1, fy + 1.66, zb + 1.7, 0x7fe4ff);
      B.box(0.3, 0.2, 0.24, 4.1, fy + 1.06, zb + 1.62, 0x3a4048); B.cyl(0.05, 0.04, 0.14, 4.1, fy + 1.12, zb + 1.7, 0xffffff, 8);
      for (var cu = 0; cu < 5; cu++) B.cyl(0.05, 0.04, 0.1, 5.0, fy + 1.06 + cu * 0.02, zb + 1.42, [0xffffff, 0xf2e2c0, 0xd9c4a4][cu % 3], 8);
      B.box(0.66, 0.06, 0.5, 5.6, fy + 1.08, zb + 1.4, 0x8a949c); bgBottle(B, 5.45, fy + 1.1, zb + 1.4, 0x8a5a34, 1); bgBottle(B, 5.65, fy + 1.1, zb + 1.4, 0x4aa3df, 1); bgBottle(B, 5.85, fy + 1.1, zb + 1.4, 0x66bb6a, 1);
      R.sign('自助咖啡 · 茶饮 · 免费热水', 4.9, 2.5, zb + 1.05, 0, 3.6, 0.42, { bg: '#22424e', fg: '#ffe9c8', size: 38 });
      // 自动售货机 ×2（左前）
      for (var vm = 0; vm < 2; vm++) {
        var vx = -w / 2 + 1.1 + vm * 1.1, vz = 4.8;
        B.box(1.0, 1.95, 0.72, vx, fy + 0.98, vz, vm ? 0xd85a4a : 0x3f8ac0);
        GL.box(0.8, 1.05, 0.05, vx, fy + 1.28, vz + 0.37, 0xdff3fb);
        for (var vr = 0; vr < 3; vr++) for (var vc = 0; vc < 4; vc++) { var col = PAL_DRINK[(vr * 3 + vc + vm) % PAL_DRINK.length]; bgCan(B, vx - 0.28 + vc * 0.19, fy + 0.86 + vr * 0.32, vz + 0.33, col, 0.92); }
        B.box(0.36, 0.14, 0.05, vx + 0.2, fy + 0.62, vz + 0.38, 0x1c222a); G.box(0.16, 0.05, 0.02, vx + 0.2, fy + 0.62, vz + 0.41, 0x8ff0ff);
        B.box(0.5, 0.16, 0.06, vx, fy + 0.26, vz + 0.37, 0x2a3038); R.bar(vx, vz, 1.06, 0.78, 1.95, 'mall_prop');
      }
      R.sign('自动售货机 · 饮料 / 零食', -w / 2 + 1.65, 2.3, 4.4, 0, 2.6, 0.4, { bg: '#22424e', fg: '#e8f8ff', size: 36 });
      // 报刊架 + 绿植
      B.box(0.5, 1.2, 1.2, 0.6, fy + 0.6, 5.4, 0x8a5a36);
      for (var mg = 0; mg < 4; mg++) B.box(0.04, 0.38, 0.24, 0.87, fy + 1.0 - (mg % 2) * 0.34, 5.0 + (mg >> 1) * 0.42, PAL_BOOK[(mg + 2) % PAL_BOOK.length]);
      R.bar(0.6, 5.4, 0.56, 1.26, 1.2, 'mall_prop');
      R.plant(-7.3, zb + 1.6, 1.4); R.plant(7.6, 6.8, 1.3); R.plant(-2.6, 6.6, 1.2);
      R.talk('rest', -4.8, 3.3, '在沙发上坐一会儿', '沙发软软的，歇了两分钟，脚不酸了。');
      R.talk('coffee', 4.9, zb + 2.4, '接一杯自助咖啡', '咖啡机“嗡”地磨起豆子，一杯热美式落进纸杯，香气一下子散开。');
      R.talk('books', -1.2, zb + 1.7, '翻一翻共享书架', '《方岛植物图鉴》《云端气象手记》《小方趣生活》……每一本都被翻得起了毛边。');
    },
    // ---------- 老王面馆 ----------
    noodle: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xc9a878);
      for (var i = -2; i <= 2; i++) R.dB.box(w - 0.5, 0.012, 0.025, 0, fy + 0.024, i * 0.9, 0xb08c5c);
      R.sign('老王面馆 · 手工拉面', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#5e2418', fg: '#ffeedd', size: 48 });
      R.sign('海鲜汤面 22 · 鱼丸面 18 · 鲜肉馄饨 16', 0, 2.56, zb + 0.26, 0, 3.5, 0.38, { bg: '#2b1a12', fg: '#ffe2b8', size: 34 });
      // 开放煮面窗口（后墙出餐口）：不锈钢台 + 汤锅
      R.dB.box(3.8, 0.95, 0.6, 0, fy + 0.48, zb + 0.55, 0xbfc9cf); R.dB.box(3.9, 0.07, 0.68, 0, fy + 0.97, zb + 0.55, 0xd9e2e7); R.bar(0, zb + 0.55, 3.9, 0.7, 1.0, 'mall_counter');
      for (var p = 0; p < 2; p++) {
        var px = -0.7 + p * 1.4;
        R.dB.cyl(0.3, 0.26, 0.36, px, fy + 1.18, zb + 0.55, 0x7a848c, 12); R.dB.cyl(0.32, 0.32, 0.05, px, fy + 1.37, zb + 0.55, 0x5a646c, 12);
        R.dB.cyl(0.04, 0.04, 0.5, px + 0.24, fy + 1.42, zb + 0.55, 0x9a7a54, 6);
      }
      R.dG.box(3.6, 0.9, 0.05, 0, fy + 2.15, zb + 0.86, 0xffd9a0); // 暖光出餐口
      R.sign('出餐口', 0, 2.05, zb + 0.92, 0, 1.2, 0.32, { bg: '#7a2f22', fg: '#ffeedd', size: 40 });
      // 调料/小菜/筷子筒 台
      R.dB.box(2.0, 0.9, 0.5, 2.6, fy + 0.45, zb + 0.55, 0x9a7850); R.bar(2.6, zb + 0.55, 2.0, 0.52, 0.9, 'mall_counter');
      for (var j = 0; j < 3; j++) { R.dB.cyl(0.14, 0.13, 0.22, 1.9 + j * 0.5, fy + 1.03, zb + 0.55, 0xf2ead8, 10); R.dB.cyl(0.15, 0.15, 0.04, 1.9 + j * 0.5, fy + 1.16, zb + 0.55, [0xb84a2a, 0x4a7a3a, 0x8a5a2a][j], 10); }
      R.clerk({ color: 0x3f92cc, hair: 'short', hairColor: 0x3a2a1a, acc: 'cap', accColor: 0xf2ead8, name: '面馆师傅', scale: 1.08 }, 0.0, -2.0, 0, '面馆师傅');
      // 三张方桌 + 圆凳（中间留通道）
      var tbs = [[-2.4, 1.1], [2.5, 1.4], [-1.0, -0.4]];
      for (var t = 0; t < 3; t++) {
        R.box(tbs[t][0], tbs[t][1], 0.95, 0.95, 0.72, 0xf2e6d0, 'mall_table');
        R.dB.box(1.02, 0.06, 1.02, tbs[t][0], fy + 0.74, tbs[t][1], 0xd9b98c);
        noodleBowl(R.dB, tbs[t][0] + 0.1, fy + 0.77, tbs[t][1], 0.92); // 面碗（汤 + 面 + 香菜 + 肉片）
        R.dB.cyl(0.06, 0.05, 0.08, tbs[t][0] - 0.22, fy + 0.84, tbs[t][1] - 0.1, 0x7a5236, 8);
        for (var s = 0; s < 4; s++) {
          var sx = tbs[t][0] + (s % 2 ? 0.78 : -0.78), sz = tbs[t][1] + (s < 2 ? 0.32 : -0.32);
          R.dB.cyl(0.17, 0.15, 0.42, sx, fy + 0.21, sz, 0x9a5a3a, 10); R.bar(sx, sz, 0.36, 0.36, 0.42, 'mall_chair');
        }
      }
      R.counterX(2.9, 3.7, 0.0, 1.0, 0x8d6845, 0xf2e6d0, 0.5); // 收银小台
      R.dB.box(0.3, 0.26, 0.06, 3.3, fy + 1.12, -0.05, 0x2a2a30); R.dG.box(0.24, 0.16, 0.02, 3.3, fy + 1.14, 0.0, 0xffd66b);
      // 出餐口：点单后端上来的一碗（碗、汤、面、肉片、香菜、筷子都在）
      var serve = new THREE.Group(); serve.visible = false; R.dgrp.add(serve);
      noodleBowl(new GrpBatch(serve), 0, 0, 0, 1.0);
      serve.position.set(1.45, fy + 1.01, zb + 0.55);
      R.shop('shop_noodle', -1.0, 0.6, '点一碗热汤面', '欢迎光临老王面馆！海鲜汤面刚出锅，鱼丸面也巴适得很。', '面馆师傅', function () {
        serve.visible = true;
        if (XF.ui.hud) XF.ui.hud.toast('面馆师傅把面推到出餐口：热汤面，上面压着卤肉片，撒了香菜和葱花。', true);
      });
    },
    // ---------- 咖喱工坊（比多饭） ----------
    curry: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      MALL_THEMES.noodle(R, fy, R.r);
      // 覆盖装饰：换招牌字 & 暖黄元素
      R.sign('咖喱工坊 · 比多饭', 0, 3.05, zb + 0.29, 0, 3.8, 0.55, { bg: '#6b4415', fg: '#fff2cf', size: 48 });
      R.sign('招牌咖喱炸鸡饭 26 · 咖喱蛋包饭 22 · 咖喱乌冬 20', 0, 2.56, zb + 0.3, 0, 3.6, 0.38, { bg: '#3a240c', fg: '#ffe9b8', size: 32 });
      R.dB.box(1.1, 0.5, 0.6, -2.6, fy + 0.55, 2.1, 0xd98a2a); R.bar(-2.6, 2.1, 1.1, 0.6, 0.8, 'mall_prop'); // 南瓜装饰
    },
    // ---------- 麦香烘焙坊 ----------
    bakery: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xe2cba4);
      for (var i = -2; i <= 2; i++) R.dB.box(w - 0.5, 0.012, 0.03, 0, fy + 0.024, i * 0.9, 0xcdb38a);
      R.sign('麦香烘焙坊 · BAKERY', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#6b4a1f', fg: '#fff3dd', size: 48 });
      // 后墙烤炉（两台，发光炉窗）
      for (var ov = 0; ov < 2; ov++) {
        var ox = -2.1 + ov * 1.5, oz = zb + 0.55;
        R.dB.box(1.3, 2.0, 0.72, ox, fy + 1.0, oz, 0x7a848c);
        R.dB.box(1.36, 0.08, 0.76, ox, fy + 1.75, oz, 0x5a646c);
        R.dG.box(0.86, 0.56, 0.04, ox, fy + 1.32, oz + 0.37, 0xffb04a);
        R.dGlass.box(0.94, 0.64, 0.05, ox, fy + 1.32, oz + 0.39, 0xffe0b0);
        R.dB.box(0.96, 0.05, 0.08, ox, fy + 1.64, oz + 0.4, 0x2f363c);
        for (var kn = 0; kn < 3; kn++) R.dB.cyl(0.045, 0.045, 0.05, ox - 0.3 + kn * 0.3, fy + 1.86, oz + 0.38, 0x2f363c, 8);
        R.bar(ox, oz, 1.32, 0.76, 2.0, 'mall_prop');
      }
      // 面包托盘架（后墙右）
      R.dB.box(2.6, 0.08, 0.6, 2.1, fy + 0.45, zb + 0.6, 0xc9a878); R.bar(2.1, zb + 0.6, 2.6, 0.62, 0.5, 'mall_table');
      for (var tr = 0; tr < 2; tr++) {
        R.dB.box(2.5, 0.05, 0.56, 2.1, fy + 0.82 + tr * 0.52, zb + 0.6, 0xb98e5f);
        for (var b = 0; b < 6; b++) bgBread(R.dB, 1.0 + b * 0.42, fy + 0.86 + tr * 0.52, zb + 0.6, [0xd9a05a, 0xc98a4a, 0xe8c07a, 0xb8783a][b % 4], 1.05);
        R.dB.box(0.06, 0.52, 0.5, 0.85, fy + 0.82 + tr * 0.52 - 0.26, zb + 0.6, 0x8a6a45); R.dB.box(0.06, 0.52, 0.5, 3.35, fy + 0.82 + tr * 0.52 - 0.26, zb + 0.6, 0x8a6a45);
      }
      // 玻璃甜品柜（前右）
      R.counterX(1.1, 3.4, 0.35, 0.95, 0xd9c4a2, 0xf2e6d0, 0.7);
      R.dGlass.box(2.2, 0.56, 0.62, 2.25, fy + 1.26, 0.35, 0xe6f5fb); R.dB.box(2.24, 0.06, 0.66, 2.25, fy + 1.56, 0.35, 0xb98e5f);
      R.dB.box(2.1, 0.05, 0.56, 2.25, fy + 1.0, 0.35, 0xfaf6ec);
      for (var b2 = 0; b2 < 6; b2++) bgBread(R.dB, 1.36 + b2 * 0.36, fy + 1.03, 0.35, [0xd9a05a, 0xf2c680, 0xb8783a, 0xe0aa62][b2 % 4], 1);
      // 小圆桌 ×2
      R.table(-2.3, 0.8, 0.8, 0.8, 0.74, 0xf3e6d0, 0x6b5040, true);
      R.table(-2.3, -0.9, 0.8, 0.8, 0.74, 0xf3e6d0, 0x6b5040, true);
      R.dB.cyl(0.24, 0.09, 0.34, -1.2, fy + 0.08, 1.6, 0xd9c4a2, 10); R.dB.cyl(0.03, 0.03, 0.8, -1.2, fy + 0.66, 1.6, 0xb98e5f, 4); // 麦穗篮装饰
      R.clerk({ color: 0xf2c680, hair: 'bun', hairColor: 0x4a3524, acc: 'cap', accColor: 0xffffff, name: '烘焙师', scale: 1.04 }, 2.25, 1.15, Math.PI, '烘焙师');
      R.shop('shop_cafe', 2.25, 1.7, '买现烤面包和咖啡', '欢迎光临麦香烘焙坊！可颂和松饼刚出炉，咖啡也现磨好了。', '烘焙师');
    },
    // ---------- 港式甜品屋 ----------
    dessert: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xf7e4e8);
      for (var i = -2; i <= 2; i++) R.dB.box(w - 0.5, 0.012, 0.03, 0, fy + 0.024, i * 0.9, 0xe8cdd2);
      R.sign('港式甜品屋 · DESSERT', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#8a4a5f', fg: '#fff0f5', size: 48 });
      R.sign('杨枝甘露 20 · 双皮奶 16 · 红豆沙 14 · 芒果班戟 18', 0, 2.56, zb + 0.26, 0, 3.6, 0.38, { bg: '#4a2836', fg: '#ffe6f0', size: 32 });
      // 后吧台 + 糖水锅
      R.counterX(-2.4, 1.6, zb + 0.62, 1.0, 0xf2d8e0, 0xfff8fa, 0.6);
      for (var p = 0; p < 3; p++) { R.dB.cyl(0.24, 0.22, 0.3, -1.6 + p * 0.9, fy + 1.16, zb + 0.62, 0xe8eef2, 10); R.dB.cyl(0.25, 0.25, 0.04, -1.6 + p * 0.9, fy + 1.33, zb + 0.62, [0xffd66b, 0xd85a6a, 0xf2b07a][p], 10); }
      R.dB.box(3.0, 0.05, 0.3, -1.2, fy + 1.85, zb + 0.42, 0xd9b8c2);
      for (var j = 0; j < 6; j++) bgJar(R.dB, -2.4 + j * 0.48, fy + 1.88, zb + 0.42, [0xf2b07a, 0xd85a6a, 0xffe08a, 0xc9a0e8][j % 4], 0.9);
      // 玻璃甜品展示柜（前右）
      R.counterX(1.3, 3.4, 0.55, 0.95, 0xf2c6d2, 0xfff4f8, 0.7);
      R.dGlass.box(2.1, 0.56, 0.62, 2.35, fy + 1.26, 0.55, 0xe6f5fb); R.dB.box(2.14, 0.06, 0.66, 2.35, fy + 1.56, 0.55, 0xd9a6b8);
      R.dB.box(2.0, 0.05, 0.56, 2.35, fy + 1.0, 0.55, 0xfaf6ec);
      for (var c = 0; c < 5; c++) { R.dB.cyl(0.1, 0.07, 0.12, 1.55 + c * 0.4, fy + 1.09, 0.55, 0xffffff, 8); R.dB.cyl(0.085, 0.085, 0.03, 1.55 + c * 0.4, fy + 1.16, 0.55, [0xffd66b, 0xd85a6a, 0xf2b07a, 0x9fe08a, 0xc9a0e8][c], 8); }
      // 两桌卡座
      R.table(-2.2, 0.85, 0.85, 0.8, 0.74, 0xfff4f8, 0xc98a9a, true);
      R.table(-2.2, -1.1, 0.85, 0.8, 0.74, 0xfff4f8, 0xc98a9a, true);
      R.dB.cyl(0.1, 0.07, 0.12, -2.2, fy + 0.81, 0.85, 0xffffff, 8); R.dB.cyl(0.085, 0.085, 0.03, -2.2, fy + 0.88, 0.85, 0xffd66b, 8);
      R.clerk({ color: 0xf08bb8, hair: 'twintails', hairColor: 0x4a2a33, acc: 'bow', accColor: 0xffe08a, name: '甜品姐姐', scale: 1.02 }, 0.1, 1.55, Math.PI, '甜品姐姐');
      R.shop('shop_cafe', 1.2, 1.5, '点一份糖水甜品', '欢迎光临港式甜品屋！双皮奶、杨枝甘露都是现做的，配咖啡也合适～', '甜品姐姐');
    },
    // ---------- 鲜果茶饮 ----------
    tea: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xd8e6cf);
      R.sign('鲜果茶饮 · FRESH TEA', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#25613a', fg: '#eafff0', size: 48 });
      R.sign('满杯葡萄 19 · 鲜橙茉莉 17 · 芝士苹果 18 · 生椰拿铁 20', 0, 2.56, zb + 0.26, 0, 3.6, 0.38, { bg: '#173f25', fg: '#e2ffe6', size: 32 });
      // 后操作台 + 果桶
      R.counterX(-1.8, 2.8, -1.6, 1.05, 0x8fc7a0, 0xf4fbf5, 0.62);
      for (var f = 0; f < 4; f++) {
        var fx = -1.2 + f * 0.95;
        R.dB.cyl(0.2, 0.17, 0.26, fx, fy + 1.2, -1.6, 0xf2f6f2, 10);
        R.dB.cyl(0.21, 0.21, 0.04, fx, fy + 1.34, -1.6, [0xb57edc, 0xf4a340, 0x8ac75a, 0xe2574c][f], 10);
        for (var k = 0; k < 4; k++) R.dB.sph(0.08, fx - 0.09 + (k % 2) * 0.18, fy + 1.39, -1.6 + (k < 2 ? -0.08 : 0.08), [0xb57edc, 0xf4a340, 0x8ac75a, 0xe2574c][f]);
      }
      R.dB.box(0.5, 0.55, 0.4, 2.2, fy + 1.36, -1.65, 0x8a949c); // 制茶机
      R.dB.box(3.2, 0.05, 0.3, 0.4, fy + 1.9, zb + 0.42, 0xc9a878);
      for (var c = 0; c < 8; c++) R.dB.cyl(0.065, 0.055, 0.16, -1.0 + c * 0.38, fy + 2.0, zb + 0.42, [0xffffff, 0x9fd8ef, 0xf7c6d9, 0xb8e6c9][c % 4], 8);
      // 吧台高脚凳 ×3（左前）
      R.dB.box(2.6, 0.06, 0.5, -1.7, fy + 1.02, 1.35, 0xf4fbf5); R.dB.box(2.6, 0.95, 0.12, -1.7, fy + 0.5, 1.65, 0x6fae86); R.bar(-1.7, 1.42, 2.7, 0.66, 1.05, 'mall_counter');
      for (var st = 0; st < 3; st++) { R.dB.cyl(0.18, 0.16, 0.6, -2.55 + st * 0.85, fy + 0.3, 0.78, 0x9a7a54, 10); R.bar(-2.55 + st * 0.85, 0.78, 0.36, 0.36, 0.6, 'mall_chair'); }
      // 水果筐架（右侧）
      R.shelfZ(-2.0, 0.2, w / 2 - 0.5, 2.0, PAL_DRINK, -1, 4);
      for (var fb = 0; fb < 3; fb++) {
        var fbx = 2.3 + (fb % 2) * 0.9, fbz = 0.5 + Math.floor(fb / 2) * 0.8;
        R.dB.box(0.8, 0.44, 0.72, fbx, fy + 0.22, fbz, 0xc99a62); R.bar(fbx, fbz, 0.8, 0.72, 0.44, 'mall_crate');
        for (var fr = 0; fr < 6; fr++) bgFruit(R.dB, fbx - 0.26 + (fr % 3) * 0.26, fy + 0.44, fbz - 0.16 + Math.floor(fr / 3) * 0.3, PAL_FRUIT[(fr + fb) % PAL_FRUIT.length], fr % 2 === 0);
      }
      R.clerk({ color: 0x7fc97a, hair: 'ponytail', hairColor: 0x2a3a22, acc: 'cap', accColor: 0xffffff, name: '茶饮师', scale: 1.04 }, 0.4, -2.05, 0, '茶饮师');
      R.shop('mall_tea', 1.3, 0.9, '点一杯鲜果茶', '欢迎光临鲜果茶饮！葡萄、橙子都是现切现榨的～', '茶饮师');
    },
    // ---------- 美食广场用餐大厅（大） ----------
foodcourt: function (R, fy, r) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      var B = R.dB, G = R.dG;
      B.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xe6dcc8);
      for (var ix = -5; ix <= 5; ix++) B.box(0.03, 0.012, d - 0.7, ix * 1.6, fy + 0.024, 0, 0xd2c4aa);
      for (var iz = -4; iz <= 4; iz++) B.box(w - 0.7, 0.012, 0.03, 0, fy + 0.024, iz * 1.6, 0xd2c4aa);
      R.sign('美食广场 · 用餐大厅', 0, 3.1, zb + 0.25, 0, 6.2, 0.78, { bg: '#7a461f', fg: '#fff2dd', size: 54 });
      R.sign('请先点餐取号 · 用餐后请将餐盘送至回收处', 0, 2.42, zb + 0.25, 0, 5.6, 0.4, { bg: '#9a5a2a', fg: '#fff2dd', size: 34 });
      // 餐桌阵列（中央留 x ±1.4 通道，右侧留门口通道）
      var TCOL = [0xf2e6d0, 0xe6d2b0, 0xf7e8d8, 0xdfd0b8];
      for (var side = -1; side <= 1; side += 2) {
        for (var rx2 = 0; rx2 < 3; rx2++) for (var rz2 = 0; rz2 < 4; rz2++) {
          var tx2 = side * (2.4 + rx2 * 2.45), tz2 = zb + 2.7 + rz2 * 2.55;
          if (rz2 === 3 && rx2 === 2) continue;
          if (rz2 === 0 && rx2 === 2) continue;
          if (rz2 === 3 && side === -1) continue; // 大厅门在左前（本房朝西，门在 local x=-5.9），留出门口通道
          if (rz2 === 2 && side === -1 && rx2 === 2) continue;
          R.table(tx2, tz2, 1.1, 0.8, 0.74, TCOL[(rx2 + rz2 + (tz2 > 0 ? 2 : 0)) % TCOL.length], 0x7d838a, true);
          B.cyl(0.16, 0.13, 0.04, tx2 - 0.2, fy + 0.78, tz2, 0xffffff, 10); B.cyl(0.14, 0.12, 0.05, tx2 + 0.22, fy + 0.79, tz2 + 0.05, 0xffe08a, 10);
          if ((rx2 + rz2) % 2 === 0) { B.box(0.26, 0.04, 0.2, tx2 + 0.1, fy + 0.8, tz2 - 0.14, 0xd85a4a); B.cyl(0.035, 0.035, 0.12, tx2 - 0.05, fy + 0.84, tz2 + 0.16, 0x8a5a34, 6); }
        }
      }
      // 调料/纸巾/饮水台（右后）
      R.counterX(3.4, 6.6, zb + 1.2, 0.95, 0x9a7850, 0xf2e6d0, 0.62);
      for (var ds = 0; ds < 4; ds++) B.cyl(0.08, 0.07, 0.18, 3.9 + ds * 0.56, fy + 1.04, zb + 1.2, [0xd85a4a, 0x4a7a3a, 0x8a5a2a, 0xf2ead8][ds], 8);
      for (var tb = 0; tb < 3; tb++) B.box(0.3, 0.12, 0.22, 6.0, fy + 1.01, zb + 1.2 - 0.26 + (tb % 2) * 0.1, [0xf2f2ee, 0xffe08a, 0xe8f0f4][tb]);
      R.sign('调料 · 纸巾 · 饮用水 自取', 5.0, 2.0, zb + 0.25, 0, 2.8, 0.42, { bg: '#7a461f', fg: '#fff2dd', size: 36 });
      B.box(0.45, 1.05, 0.45, 6.5, fy + 0.52, -3.4, 0xeef2f4); B.cyl(0.16, 0.16, 0.42, 6.5, fy + 1.28, -3.4, 0x8fd4f0, 10); R.bar(6.5, -3.4, 0.5, 0.5, 1.05, 'mall_prop');
      // 餐盘回收车（左后）+ 洗手池
      for (var cr = 0; cr < 2; cr++) {
        var cx2 = -6.4 + cr * 1.3;
        B.box(1.0, 0.82, 0.72, cx2, fy + 0.46, zb + 1.5, 0x9aa6ae); R.bar(cx2, zb + 1.5, 1.0, 0.74, 0.9, 'mall_prop');
        for (var tp = 0; tp < 4; tp++) B.box(0.36, 0.03, 0.28, cx2 - 0.08, fy + 0.92 + tp * 0.035, zb + 1.5, 0xf2f2ee);
        for (var wl2 = 0; wl2 < 4; wl2++) B.cyl(0.06, 0.06, 0.05, cx2 + (wl2 % 2 ? 0.36 : -0.36), fy + 0.07, zb + 1.5 + (wl2 < 2 ? 0.24 : -0.24), 0x3a4048, 8);
      }
      R.sign('餐盘回收处', -5.75, 1.7, zb + 0.25, 0, 2.6, 0.42, { bg: '#2f4a3a', fg: '#e8ffe8', size: 38 });
      // 绿植 + 纸灯笼吊饰
      R.plant(-7.6, zb + 1.2, 1.3); R.plant(7.8, zb + 1.2, 1.3); R.plant(-7.8, 6.6, 1.2); R.plant(7.8, 6.6, 1.2);
      for (var ln2 = 0; ln2 < 6; ln2++) {
        var lx2 = -6.0 + ln2 * 2.4, lz2 = -1.2 + (ln2 % 2) * 2.2;
        B.cyl(0.015, 0.015, 0.9, lx2, fy + 3.78, lz2, 0x8a5a34, 5);
        G.sph(0.24, lx2, fy + 3.2, lz2, [0xff8a5a, 0xffd66b, 0xff6a6a, 0xffb06a][ln2 % 4], 1.15);
      }
      R.talk('tray', -5.75, zb + 2.6, '把餐盘放上回收车', '把空餐盘轻轻放上回收车，阿姨朝你点了点头。');
    },
    // ---------- 后厨 · 员工通道（大） ----------
    kitchen: function (R, fy, r) {
      var w = R.w, d = R.d, zb = R.zb;
      MALL_THEMES.staff(R, fy, { id: r.id, sub: 'kitchen', name: r.name });
      // 不锈钢墙裙感 + 地面防滑线
      for (var iz = -3; iz <= 3; iz++) R.dB.box(w - 0.7, 0.012, 0.04, 0, fy + 0.028, iz * 1.7, 0xaeb9c0);
    },
    // ---------- 轻食吧（大 E1 3F） ----------
    lightfood: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xe9e2cf);
      for (var iz = -4; iz <= 4; iz++) R.dB.box(w - 0.6, 0.012, 0.03, 0, fy + 0.024, iz * 1.3, 0xd6cdb5);
      R.sign('轻食吧 · SALAD & JUICE', 0, 3.08, zb + 0.25, 0, 6.0, 0.76, { bg: '#3a612d', fg: '#f0ffe0', size: 52 });
      R.sign('鸡胸沙拉 24 · 牛油果波奇 28 · 鲜榨橙汁 15', 0, 2.42, zb + 0.26, 0, 5.0, 0.42, { bg: '#4a7a3a', fg: '#f0ffe0', size: 36 });
      // 后墙绿植墙 + 开放备餐台
      R.dB.box(8.6, 2.2, 0.3, 0, fy + 2.0, zb + 0.45, 0x2f5a35);
      for (var gp = 0; gp < 18; gp++) R.dB.sph(0.3, -3.9 + (gp % 9) * 0.95, fy + 1.45 + Math.floor(gp / 9) * 0.95, zb + 0.65, gp % 3 === 0 ? 0x6fbf6f : gp % 3 === 1 ? 0x4f9a52 : 0x8fd68a, 1);
      R.counterX(-3.4, 3.4, zb + 1.35, 1.05, 0xd9e6cf, 0xf8fbf4, 0.72);
      for (var b = 0; b < 6; b++) { R.dB.cyl(0.17, 0.13, 0.12, -2.7 + b * 1.05, fy + 1.14, zb + 1.35, 0xffffff, 12); for (var k = 0; k < 4; k++) R.dB.sph(0.07, -2.7 + b * 1.05 - 0.08 + (k % 2) * 0.16, fy + 1.21, zb + 1.35 - 0.07 + Math.floor(k / 2) * 0.14, [0x8ac75a, 0xe2574c, 0xf5d15c, 0x7fc97a][(b + k) % 4]); }
      R.dB.box(0.9, 0.6, 0.5, 3.0, fy + 1.36, zb + 1.35, 0xbfc9cf); R.dG.box(0.1, 0.1, 0.04, 3.0, fy + 1.3, zb + 1.62, 0xff8f4a); // 榨汁机
      R.clerk({ color: 0x8fd68a, hair: 'ponytail', hairColor: 0x2a3a1a, acc: 'cap', accColor: 0xffffff, name: '轻食店员', scale: 1.04 }, 0.4, zb + 2.35, 0, '轻食店员');
      // 木桌 8 张（中央留通道）
      for (var side = -1; side <= 1; side += 2) for (var rx2 = 0; rx2 < 2; rx2++) for (var rz2 = 0; rz2 < 3; rz2++) {
        var tx2 = side * (2.8 + rx2 * 2.6), tz2 = zb + 4.1 + rz2 * 2.5;
        if (rx2 === 1 && rz2 === 2) continue;
        R.table(tx2, tz2, 1.0, 0.76, 0.74, 0xf3ead6, 0x7d8a6a, true);
        R.dB.cyl(0.15, 0.12, 0.1, tx2 - 0.15, fy + 0.83, tz2, 0xffffff, 10); R.dB.sph(0.07, tx2 - 0.15, fy + 0.92, tz2, 0xffa04d);
      }
      // 果汁冷柜（右墙）
      R.shelfZ(-2.2, 2.6, w / 2 - 0.55, 2.05, PAL_DRINK, -1, 4);
      R.plant(-6.4, 5.0, 1.3); R.plant(6.3, -4.9, 1.2);
      R.shop('mall_food_light', 1.8, 4.2, '点一份轻食沙拉', '欢迎光临轻食吧！沙拉现拌，橙汁现榨，清爽没负担。', '轻食店员');
    },
    // ---------- 河马先生 · 生鲜果蔬区（大 W1 4F） ----------
    superfresh: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xdde6dd);
      for (var ix = -3; ix <= 3; ix++) R.dB.box(0.03, 0.012, d - 0.7, ix * 2.0, fy + 0.024, 0, 0xc6d4c6);
      R.sign('河马先生 · 生鲜果蔬 FRESH MARKET', 0, 3.08, zb + 0.25, 0, 7.2, 0.8, { bg: '#245730', fg: '#eaffe6', size: 50 });
      // 后墙冷柜（奶品/果汁）玻璃门 + 层架
      R.dB.box(9.0, 2.3, 0.5, 0, fy + 1.18, zb + 0.55, 0xe8eef0);
      R.bar(0, zb + 0.55, 9.0, 0.54, 2.3, 'mall_shelf');
      for (var dr = 0; dr < 5; dr++) {
        var dx = -3.5 + dr * 1.75;
        R.dGlass.box(1.56, 1.9, 0.05, dx, fy + 1.22, zb + 0.84, 0xe0f2fa);
        R.dB.box(1.66, 0.08, 0.08, dx, fy + 2.22, zb + 0.84, 0x9fb4bc); R.dB.box(1.66, 0.08, 0.08, dx, fy + 0.24, zb + 0.84, 0x9fb4bc);
        R.dB.box(0.06, 2.0, 0.08, dx + 0.8, fy + 1.22, zb + 0.84, 0x9fb4bc);
        for (var lv = 0; lv < 4; lv++) for (var b2 = 0; b2 < 4; b2++) {
          bgBottle(R.dB, dx - 0.55 + b2 * 0.36, fy + 0.42 + lv * 0.46, zb + 0.78, [0xffffff, 0x9fd8ef, 0xf8b8c8, 0xffe08a, 0xb8e6c9][(b2 + lv + dr) % 5], 0.8);
        }
      }
      // 生鲜岛台 ×4（两两成列，中央及横纵通道留空）
      var isl = [[-4.6, -2.6], [4.6, -2.6], [-4.6, 1.0], [4.6, 1.0]];
      for (var ii = 0; ii < 4; ii++) {
        var ix3 = isl[ii][0], iz3 = isl[ii][1];
        R.dB.box(2.6, 0.72, 1.7, ix3, fy + 0.36, iz3, 0xd9c4a2); R.bar(ix3, iz3, 2.7, 1.8, 0.76, 'mall_table');
        R.dB.box(2.66, 0.06, 1.76, ix3, fy + 0.76, iz3, 0xf3e8d4);
        for (var cr = 0; cr < 6; cr++) {
          var crx = ix3 - 0.86 + (cr % 3) * 0.86, crz = iz3 - 0.4 + Math.floor(cr / 3) * 0.8;
          R.dB.box(0.76, 0.16, 0.66, crx, fy + 0.87, crz, 0xc99a62);
          for (var f = 0; f < 5; f++) bgFruit(R.dB, crx - 0.24 + (f % 3) * 0.24, fy + 0.95, crz - 0.14 + Math.floor(f / 3) * 0.28, PAL_FRUIT[(cr + f + ii) % PAL_FRUIT.length], f % 3 === 0);
          R.dB.box(0.34, 0.14, 0.02, crx, fy + 0.84, crz + 0.34, 0xfff6cc);
        }
      }
      // 西瓜堆（左后）
      R.dB.box(2.4, 0.5, 1.6, -5.2, fy + 0.25, zb + 2.3, 0xc99a62); R.bar(-5.2, zb + 2.3, 2.4, 1.6, 0.5, 'mall_crate');
      for (var wm = 0; wm < 9; wm++) R.dB.sph(0.26, -6.0 + (wm % 4) * 0.54, fy + 0.76, zb + 2.05 + Math.floor(wm / 4) * 0.5, wm % 2 ? 0x3f8a45 : 0x5ca85a, 1, 1, 1);
      // 称重台 ×2
      for (var ws = 0; ws < 2; ws++) {
        var wxs = ws ? 3.2 : -3.2, wzs = 3.2;
        R.counterX(wxs - 0.5, wxs + 0.5, wzs, 0.92, 0x9ab0a0, 0xf3f8f3, 0.56);
        R.dB.cyl(0.05, 0.05, 0.34, wxs, fy + 1.1, wzs, 0x9fb4bc, 6); R.dB.box(0.36, 0.22, 0.06, wxs, fy + 1.34, wzs, 0x3a4650); R.dG.box(0.28, 0.14, 0.02, wxs, fy + 1.34, wzs + 0.045, 0x6fe0a0);
      }
      // 收银台 ×2（前右）
      R.counterX(1.4, 4.4, 4.4, 1.02, 0xd9c4a2, 0xfaf3e4, 0.62);
      R.dB.box(0.4, 0.3, 0.08, 2.4, fy + 1.18, 4.3, 0x2f3a42); R.dG.box(0.32, 0.2, 0.02, 2.4, fy + 1.2, 4.35, 0x8ff0c0);
      R.dB.box(0.4, 0.3, 0.08, 3.6, fy + 1.18, 4.3, 0x2f3a42); R.dG.box(0.32, 0.2, 0.02, 3.6, fy + 1.2, 4.35, 0x8ff0c0);
      R.clerk({ color: 0x7fc97a, hair: 'ponytail', hairColor: 0x2a3a22, acc: 'cap', accColor: 0x2f8a52, name: '生鲜区店员', scale: 1.04 }, 2.9, 5.15, Math.PI, '生鲜区店员');
      // 购物车列（左前）
      for (var sc = 0; sc < 4; sc++) {
        var scx = -6.2 + sc * 0.55, scz = 4.6;
        R.dB.box(0.46, 0.4, 0.8, scx, fy + 0.5, scz, 0xb9c6ce);
        for (var wl = 0; wl < 4; wl++) R.dB.cyl(0.07, 0.07, 0.05, scx + (wl % 2 ? 0.2 : -0.2), fy + 0.1, scz + (wl < 2 ? 0.3 : -0.3), 0x3a4048, 8);
        R.dB.box(0.04, 0.5, 0.04, scx, fy + 0.92, scz - 0.36, 0xb9c6ce);
      }
      R.bar(-5.4, 4.6, 2.0, 0.9, 0.95, 'mall_prop');
      R.shop('mall_samclub', 0.0, 2.9, '选购生鲜果蔬 · 去收银台结账', '欢迎光临河马先生生鲜区！果蔬都是今早刚上架的，可以挑好到前面收银台结账。', '生鲜区店员');
    },
    // ---------- 河马先生 · 零食百货区（大 W2 4F） ----------
    supergoods: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xe4e6dd);
      for (var ix = -3; ix <= 3; ix++) R.dB.box(0.03, 0.012, d - 0.7, ix * 2.0, fy + 0.024, 0, 0xcdd2c6);
      R.sign('河马先生 · 零食百货 SUPERMARKET', 0, 3.08, zb + 0.25, 0, 7.2, 0.8, { bg: '#245730', fg: '#eaffe6', size: 50 });
      R.sign('零食 · 饮料 · 日用 · 粮油 · 猫粮猫砂', 0, 2.42, zb + 0.25, 0, 5.0, 0.42, { bg: '#2f6b3a', fg: '#eaffe6', size: 36 });
      // 中央双面货架组 ×4 列（中央通道 x ±1.5，列间通道 1.2）
      var colsPos = [-5.2, -2.9, 2.9, 5.2];
      for (var cp = 0; cp < 4; cp++) {
        var gx = colsPos[cp];
        for (var seg = 0; seg < 2; seg++) {
          var gz = zb + 3.4 + seg * 2.9;
          // 双面：两个贴背的 shelfZ 用 R.shelfZ（face ±1）
          var pal = cp % 2 ? PAL_DRINK : PAL_SNACK;
          R.shelfZ(gz - 1.15, gz + 1.15, gx - 0.28, 2.05, pal, -1, 5);
          R.shelfZ(gz - 1.15, gz + 1.15, gx + 0.28, 2.05, pal.slice().reverse(), 1, 5);
          // 顶部分类头牌
          R.dB.box(0.06, 0.34, 2.3, gx, fy + 2.28, gz, 0xe2574c);
        }
      }
      // 端架促销堆（前部）
      for (var end = 0; end < 2; end++) {
        var ex = end ? 4.2 : -4.2, ez = 3.9;
        R.box(ex, ez, 1.3, 0.95, 0.9, 0xffe08a, 'mall_prop');
        for (var eb = 0; eb < 6; eb++) bgStock(R.dB, PAL_SNACK, ex - 0.4 + (eb % 3) * 0.4, fy + 0.97, ez - 0.2 + Math.floor(eb / 3) * 0.34, eb, 0.95);
        R.dB.box(0.6, 0.26, 0.03, ex, fy + 1.28, ez + 0.47, 0xe2574c);
      }
      // 冷柜（雪糕/速冻，右后）
      for (var fr2 = 0; fr2 < 2; fr2++) {
        var fx2 = 4.4 + fr2 * 1.35, fz2 = zb + 1.85;
        R.dB.box(1.25, 0.86, 1.9, fx2, fy + 0.43, fz2, 0xeef3f6);
        R.dGlass.box(1.05, 0.05, 1.7, fx2, fy + 0.88, fz2, 0xd6eefb);
        for (var ic = 0; ic < 6; ic++) bgBox(R.dB, fx2 - 0.3 + (ic % 2) * 0.6, fy + 0.6, fz2 - 0.6 + Math.floor(ic / 2) * 0.6, [0xf7c6d9, 0x9fd8ef, 0xffe08a, 0xb8e6c9][ic % 4], 0.8);
        R.bar(fx2, fz2, 1.3, 1.95, 0.9, 'mall_prop');
      }
      // 粮油/日化整墙货架（后墙左）
      R.shelfX(-6.2, -1.8, zb + 0.5, 2.45, PAL_SNACK.concat(PAL_DRINK), 1, 5);
      // 猫粮猫砂地堆（左后）
      for (var pf = 0; pf < 6; pf++) {
        var pfx = -6.0 + (pf % 3) * 0.72, pfz = zb + 1.7 + Math.floor(pf / 3) * 0.78;
        R.dB.box(0.64, 0.56, 0.68, pfx, fy + 0.28, pfz, pf % 2 ? 0x4a8ac0 : 0xf2b84b);
        R.dB.box(0.66, 0.1, 0.7, pfx, fy + 0.36, pfz, 0xffffff);
      }
      R.bar(-5.3, zb + 2.1, 2.3, 1.7, 0.6, 'mall_prop');
      // 收银台 ×2（前部）
      R.counterX(0.6, 4.4, 4.6, 1.02, 0xd9c4a2, 0xfaf3e4, 0.62);
      R.dB.box(0.4, 0.3, 0.08, 1.6, fy + 1.18, 4.5, 0x2f3a42); R.dG.box(0.32, 0.2, 0.02, 1.6, fy + 1.2, 4.55, 0x8ff0c0);
      R.dB.box(0.4, 0.3, 0.08, 3.4, fy + 1.18, 4.5, 0x2f3a42); R.dG.box(0.32, 0.2, 0.02, 3.4, fy + 1.2, 4.55, 0x8ff0c0);
      R.clerk({ color: 0x7fc9a8, hair: 'ponytail', hairColor: 0x2a3a2a, acc: 'cap', accColor: 0x2f8a52, name: '收银员小禾', scale: 1.04 }, 2.0, 5.35, Math.PI, '收银员小禾');
      // 购物车列
      for (var sc = 0; sc < 4; sc++) {
        var scx = -6.2 + sc * 0.55, scz = 4.8;
        R.dB.box(0.46, 0.4, 0.8, scx, fy + 0.5, scz, 0xb9c6ce);
        for (var wl = 0; wl < 4; wl++) R.dB.cyl(0.07, 0.07, 0.05, scx + (wl % 2 ? 0.2 : -0.2), fy + 0.1, scz + (wl < 2 ? 0.3 : -0.3), 0x3a4048, 8);
        R.dB.box(0.04, 0.5, 0.04, scx, fy + 0.92, scz - 0.36, 0xb9c6ce);
      }
      R.bar(-5.4, 4.8, 2.0, 0.9, 0.95, 'mall_prop');
      R.shop('mall_samclub', 2.4, 3.4, '逛超市 · 去收银台结账', '欢迎光临河马先生！零食饮料日用品都在架上，挑完到前面收银台结账。', '收银员小禾');
    },
    // ---------- 宠物生活馆 ----------
    pet: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xf0e6d0);
      R.sign('宠物生活馆 · PET LIFE', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#54461f', fg: '#fff4d6', size: 48 });
      R.shelfX(-3.3, -0.4, zb + 0.42, 2.15, [0xf2b84b, 0x4a8ac0, 0xf7c6d9, 0xb8e6c9, 0xffe08a], 1, 4);
      R.shelfX(0.5, 3.3, zb + 0.42, 2.15, [0x8ac75a, 0xf4a340, 0x9fd8ef, 0xf2f2ee], 1, 4);
      // 猫爬架（左前）
      R.dB.box(0.7, 0.1, 0.7, -2.9, fy + 0.05, 1.0, 0xd9c4a2); R.bar(-2.9, 1.0, 0.7, 0.7, 0.1, 'mall_prop');
      R.dB.cyl(0.07, 0.07, 1.2, -2.9, fy + 0.7, 1.0, 0xc9b08a, 8);
      R.dB.box(0.72, 0.12, 0.72, -2.9, fy + 1.34, 1.0, 0xf2d8b8);
      R.dB.cyl(0.06, 0.06, 0.6, -2.6, fy + 1.7, 1.0, 0xc9b08a, 8); R.dB.box(0.5, 0.1, 0.5, -2.75, fy + 2.03, 1.0, 0xf7c6d9);
      R.dB.sph(0.2, -2.9, fy + 1.6, 1.0, 0xf7d7a8, 0.8, 1.2, 1); // 猫窝
      // 宠物床 & 食盆
      R.dB.box(1.1, 0.2, 0.8, -1.9, fy + 0.1, 1.8, 0x8fc7e8); R.dB.box(0.84, 0.1, 0.56, -1.9, fy + 0.22, 1.8, 0xfff4e0);
      R.dB.cyl(0.16, 0.12, 0.1, -0.7, fy + 0.05, 1.9, 0x4a8ac0, 10); R.dB.cyl(0.12, 0.12, 0.02, -0.7, fy + 0.09, 1.9, 0xd98a4a, 10);
      // 鱼缸（发光，右中）
      R.dB.box(1.3, 0.9, 0.7, 2.4, fy + 0.45, 0.4, 0x2a3a48); R.bar(2.4, 0.4, 1.3, 0.7, 0.9, 'mall_prop');
      R.dGlass.box(1.16, 0.62, 0.56, 2.4, fy + 1.02, 0.4, 0x7fd6f0);
      R.dG.box(1.1, 0.04, 0.5, 2.4, fy + 0.97, 0.4, 0x4fe0c8);
      for (var f = 0; f < 4; f++) R.dB.box(0.16, 0.08, 0.05, 2.0 + f * 0.26, fy + 1.06 + (f % 2) * 0.14, 0.4 + (f % 2 ? 0.1 : -0.1), [0xffa04d, 0xffe08a, 0xff7a7a, 0xfff2ee][f]);
      // 提篮/猫砂堆
      R.dB.box(0.8, 0.5, 0.6, 3.0, fy + 0.25, 1.9, 0x4a8ac0); R.bar(3.0, 1.9, 0.8, 0.6, 0.5, 'mall_prop');
      // 考据：小方趣生活1 第25章 宠物生活馆：货架端头（粮袋/罐头靠墙端列，不堵猫爬架与鱼缸）
      R.shelfZ(-1.9, 1.0, w / 2 - 0.5, 1.7, [0xf2b84b, 0x4a8ac0, 0xf7c6d9, 0xffe08a], -1, 4);
      R.counterX(1.6, 3.3, 2.0, 1.0, 0xd9c4a2, 0xfaf3e4, 0.5);
      R.clerk({ color: 0x8fd68a, hair: 'bun', hairColor: 0x3a3324, name: '宠物店员', scale: 1.03 }, 2.5, 2.55, Math.PI, '宠物店员');
      R.shop('mall_pet', -1.6, 0.4, '买猫粮猫砂猫玩具', '欢迎来到宠物生活馆！猫粮、猫砂、逗猫棒都有，廿七一定会喜欢。', '宠物店员');
    },
    // ---------- 方岛药房 ----------
    pharmacy: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xe6f2f2);
      R.sign('方岛药房 · PHARMACY', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#1f5565', fg: '#e8fbff', size: 50 });
      R.sign('OTC 非处方药 · 创可贴 · 退热贴 · 宠物驱虫', 0, 2.56, zb + 0.26, 0, 3.4, 0.36, { bg: '#2a6a7a', fg: '#e8fbff', size: 32 });
      R.shelfX(-3.35, -0.4, zb + 0.42, 2.25, PAL_CARE, 1, 5);
      R.shelfX(0.4, 3.35, zb + 0.42, 2.25, PAL_CARE.slice(2).concat([0xffffff, 0x9fd8ef]), 1, 5);
      R.shelfZ(-2.1, 0.5, -w / 2 + 0.5, 2.1, PAL_CARE, 1, 4);
      R.shelfZ(-2.1, 0.5, w / 2 - 0.5, 2.1, PAL_CARE.slice(1), -1, 4);
      // 考据：小方趣生活1 第25章 方岛药房：分区吊牌（挂货架上方，不堵通道）
      R.sign('感冒退热', -1.9, 2.5, zb + 0.55, 0, 1.6, 0.36, { bg: '#1f5565', fg: '#e8fbff', size: 34 });
      R.sign('外伤护理', 1.9, 2.5, zb + 0.55, 0, 1.6, 0.36, { bg: '#1f5565', fg: '#e8fbff', size: 34 });
      R.sign('宠物驱虫', 0, 2.5, zb + 0.55, 0, 1.6, 0.36, { bg: '#2a7a5a', fg: '#ffffff', size: 34 });
      // 绿十字灯箱
      R.dB.box(0.16, 0.62, 0.62, -w / 2 + 0.3, fy + 3.1, -1.8, 0x2a7a5a);
      R.sign('＋', -w / 2 + 0.4, 3.1, -1.8, Math.PI / 2, 0.5, 0.5, { bg: '#2a9a6a', fg: '#ffffff', size: 90, tw: 128, th: 128 });
      // 柜台
      R.counterX(0.6, 3.2, 1.2, 1.02, 0x7fb8c8, 0xf4fbfd, 0.58);
      R.dB.box(0.4, 0.3, 0.08, 2.7, fy + 1.18, 1.1, 0x2f3a42); R.dG.box(0.32, 0.2, 0.02, 2.7, fy + 1.2, 1.15, 0x8ff0d0);
      R.dB.box(0.3, 0.18, 0.24, 1.4, fy + 1.12, 1.2, 0xffffff); // 血压计
      R.clerk({ color: 0x9fd8ef, hair: 'bun', hairColor: 0x2a3a44, glasses: true, name: '药师', scale: 1.04, y: fy + 0.06 }, 1.9, 1.85, Math.PI, '药师');
      R.shop('mall_pharmacy', 0.0, 1.55, '买药 · 咨询药师', '欢迎光临方岛药房！创可贴、退热贴、驱虫滴剂都备着，有不舒服可以问我。', '药师');
    },
    // ---------- 家居生活馆 ----------
    home: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xe6dcc8);
      R.dB.box(2.2, 0.02, 1.6, 0.5, fy + 0.03, 0.6, 0xf2e2d0); // 地毯
      R.sign('家居生活馆 · HOME', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#46463a', fg: '#f6f4e8', size: 50 });
      R.shelfX(-3.2, -0.4, zb + 0.42, 2.15, [0xf3ead9, 0xc9a878, 0x9fb4a0, 0xf2b6a0, 0xb8c8e0], 1, 4);
      R.shelfX(0.4, 3.2, zb + 0.42, 2.15, [0xe6d2b0, 0x9fb8c8, 0xf7d7c8, 0xd9c4a2, 0xb8e6c9], 1, 4);
      R.shelfZ(-2.0, 0.3, -w / 2 + 0.5, 2.0, [0xe6d2b0, 0xc9a878, 0xf7d7c8, 0x9fb4a0], 1, 4);
      // 地毯上：小茶几 + 茶具 + 云朵抱枕
      R.table(0.5, 0.7, 0.9, 0.6, 0.42, 0xd9b98c, 0x6b5040, false);
      R.dB.cyl(0.13, 0.16, 0.2, 0.3, fy + 0.55, 0.7, 0xb9805a, 10); R.dB.box(0.18, 0.05, 0.04, 0.42, fy + 0.62, 0.7, 0xb9805a); // 茶壶
      for (var tc = 0; tc < 2; tc++) R.dB.cyl(0.05, 0.04, 0.06, 0.55 + tc * 0.16, fy + 0.5, 0.68, 0xf7f2e8, 8);
      R.dB.sph(0.22, -0.5, fy + 0.44, 0.65, 0xffffff, 0.7, 1.2, 1); R.dB.sph(0.2, 1.2, fy + 0.42, 1.25, 0xbfd8f0, 0.72, 1.1, 1);
      // 落地灯 + 小沙发（右前）
      R.lamp(2.7, 0.6);
      R.sofa(1.8, 1.85, 1.6, -1, 0xc98a6a); // 面向 -z? face -1 背朝门墙
      // 香薰/花瓶
      for (var vs = 0; vs < 3; vs++) { R.dB.cyl(0.09, 0.07, 0.26, -2.2 + vs * 0.4, fy + 1.06, zb + 0.75, [0x9fb4c8, 0xd9a6a6, 0xe8d8b8][vs], 8); R.dB.sph(0.12, -2.2 + vs * 0.4, fy + 1.34, zb + 0.75, 0x6faa6f, 0.9); }
      R.counterX(2.6, 3.7, 2.6, 0.95, 0xa98a68, 0xf8f2e6, 0.5);
      R.clerk({ color: 0xd9b98c, hair: 'bun', hairColor: 0x4a3a2a, glasses: true, name: '家居导购', scale: 1.03 }, 3.15, 3.1, Math.PI, '家居导购');
      R.shop('mall_home', 0.5, 1.6, '挑家居好物', '欢迎光临家居生活馆！云朵抱枕、陶土茶壶摸着就舒服。', '家居导购');
    },
    // ---------- 书咖 · 文创 ----------
    books: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xd9c8b0);
      R.sign('书咖 · 文创 BOOKS & COFFEE', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#3a2e48', fg: '#f2eaff', size: 46 });
      // 书墙：后墙 + 两侧墙（书脊一排排）
      function bookRow(x0, x1, z, levels) {
        var wd = x1 - x0, cx2 = (x0 + x1) / 2, hh = 2.35;
        R.dB.box(wd, hh, 0.42, cx2, fy + hh / 2, z, 0x9a7850);
        for (var lv = 0; lv < levels; lv++) {
          var sy = fy + 0.34 + lv * 0.5;
          R.dB.box(wd - 0.08, 0.06, 0.46, cx2, sy, z + 0.02, 0x7a5a3a);
          for (var b = 0; b < Math.floor((wd - 0.2) / 0.105); b++) {
            var bh = 0.3 + ((b * 7 + lv * 3) % 5) * 0.035;
            R.dB.box(0.085, bh, 0.26, x0 + 0.16 + b * 0.105, sy + 0.03 + bh / 2, z + 0.12, PAL_BOOK[(b * 3 + lv * 5) % PAL_BOOK.length]);
          }
        }
        R.bar(cx2, z, wd, 0.5, hh, 'mall_shelf');
      }
      bookRow(-3.3, -0.3, zb + 0.48, 4);
      bookRow(0.3, 3.3, zb + 0.48, 4);
      // 侧墙书架（沿 z 的书脊）
      for (var sd = 0; sd < 2; sd++) {
        var sx = sd ? w / 2 - 0.48 : -w / 2 + 0.48, face = sd ? -1 : 1;
        R.dB.box(0.42, 2.25, 2.6, sx, fy + 1.12, -0.6, 0x9a7850); R.bar(sx, -0.6, 0.46, 2.6, 2.25, 'mall_shelf');
        for (var lv = 0; lv < 4; lv++) {
          var sy2 = fy + 0.32 + lv * 0.52;
          R.dB.box(0.46, 0.06, 2.5, sx + face * 0.02, sy2, -0.6, 0x7a5a3a);
          for (var b2 = 0; b2 < 22; b2++) {
            var bh2 = 0.3 + ((b2 * 5 + lv * 7) % 5) * 0.035;
            R.dB.box(0.26, bh2, 0.085, sx + face * 0.1, sy2 + 0.03 + bh2 / 2, -1.72 + b2 * 0.105, PAL_BOOK[(b2 * 7 + lv * 3 + sd) % PAL_BOOK.length]);
          }
        }
      }
      // 展示台：新书 + 文具
      R.counterX(-1.1, 1.1, 0.3, 0.78, 0x9a7850, 0xf0e6d2, 0.72);
      for (var nb = 0; nb < 6; nb++) {
        var nbx = -0.85 + (nb % 3) * 0.6, nbz = 0.2 + Math.floor(nb / 3) * 0.26;
        R.dB.box(0.34, 0.05, 0.24, nbx, fy + 0.84, nbz, PAL_BOOK[(nb * 3) % PAL_BOOK.length], 0, (nb % 2 - 0.5) * 0.3);
        R.dB.box(0.32, 0.02, 0.22, nbx, fy + 0.83, nbz, 0xfffaf0);
      }
      // 阅读角：扶手椅 + 小圆桌
      R.sofa(-2.4, 1.6, 1.2, 1, 0x8a6a8a);
      R.table(-1.4, 1.6, 0.5, 0.5, 0.55, 0xd9b98c, 0x6b5040, false);
      R.dB.cyl(0.05, 0.04, 0.07, -1.4, fy + 0.62, 1.6, 0xffffff, 8); R.dB.cyl(0.045, 0.045, 0.02, -1.4, fy + 0.66, 1.6, 0x6b4630, 8);
      R.lamp(-3.1, 1.1);
      R.counterX(1.9, 3.3, 1.5, 1.0, 0x8a6a4a, 0xf4ead8, 0.5);
      R.clerk({ color: 0x9a8ac8, hair: 'bun', hairColor: 0x2a2333, glasses: true, name: '图书管理员', scale: 1.04 }, 2.6, 1.98, Math.PI, '图书管理员');
      R.shop('mall_books', -0.6, 1.5, '挑本好书 · 买文创文具', '欢迎光临书咖·文创！新书可以拆封试读，笔记本和明信片也在这儿。', '图书管理员');
      R.talk('read', -2.4, 2.3, '在扶手椅上读两页书', '翻开一本《方岛风物志》，纸张带着淡淡的墨香。');
    },
    // ---------- 钟表礼品 ----------
    gift: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xe8dcc6);
      R.sign('钟表礼品 · CLOCK & GIFT', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#5e441f', fg: '#fff2d6', size: 46 });
      // 后墙：大挂钟 + 两排小闹钟
      R.dB.cyl(0.62, 0.62, 0.1, 0, fy + 2.25, zb + 0.34, 0x8a6a45, 20); R.dB.cyl(0.52, 0.52, 0.04, 0, fy + 2.25, zb + 0.41, 0xfffaf0, 20);
      R.dB.box(0.05, 0.36, 0.02, 0, fy + 2.34, zb + 0.44, 0x2a2a30); R.dB.box(0.26, 0.05, 0.02, 0.1, fy + 2.22, zb + 0.44, 0x2a2a30);
      R.dB.box(1.9, 0.06, 0.42, -2.2, fy + 1.7, zb + 0.42, 0xc9a878); R.dB.box(1.9, 0.06, 0.42, 2.2, fy + 1.7, zb + 0.42, 0xc9a878);
      for (var ck = 0; ck < 4; ck++) {
        R.dB.cyl(0.16, 0.16, 0.1, -2.85 + ck * 0.44, fy + 1.88, zb + 0.42, [0xd85a4a, 0x4a8ac0, 0xf2b84b, 0x7fc97a][ck], 12);
        R.dB.cyl(0.12, 0.12, 0.04, -2.85 + ck * 0.44, fy + 1.88, zb + 0.48, 0xffffff, 12);
        R.dB.cyl(0.16, 0.16, 0.1, 1.55 + ck * 0.44, fy + 1.88, zb + 0.42, [0x9a7ac0, 0xd85a4a, 0x4aa3df, 0xc9a878][ck], 12);
        R.dB.cyl(0.12, 0.12, 0.04, 1.55 + ck * 0.44, fy + 1.88, zb + 0.48, 0xffffff, 12);
      }
      R.bar(0, zb + 0.42, 6.2, 0.4, 0.8, 'mall_prop');
      // 后墙下方礼品柜
      R.shelfX(-3.1, -0.4, zb + 0.42, 1.2, [0xf7c6d9, 0x9fd8ef, 0xffe08a, 0xc9a0e8, 0xb8e6c9], 1, 3);
      R.shelfX(0.4, 3.1, zb + 0.42, 1.2, [0xffe08a, 0xf7c6d9, 0xb8e6c9, 0x9fd8ef], 1, 3);
      // 玻璃展柜 ×2
      for (var dc = 0; dc < 2; dc++) {
        var dx = -1.9 + dc * 3.8, dz = 0.35;
        R.counterX(dx - 0.9, dx + 0.9, dz, 0.86, 0x8a6a4a, 0xf6ecd8, 0.72);
        R.dGlass.box(1.72, 0.5, 0.64, dx, fy + 1.15, dz, 0xe6f5fb); R.dB.box(1.78, 0.06, 0.68, dx, fy + 1.42, dz, 0xb98e5f);
        for (var it = 0; it < 4; it++) { R.dB.box(0.22, 0.16, 0.2, dx - 0.6 + it * 0.4, fy + 0.96, dz, [0xd85a6a, 0x3f8ac0, 0x2f8a5a, 0xd9a03a][it]); R.dB.box(0.1, 0.05, 0.1, dx - 0.6 + it * 0.4, fy + 1.06, dz, 0xffe08a); }
      }
      // 明信片旋转架
      R.dB.cyl(0.04, 0.04, 1.5, -2.9, fy + 0.75, 1.7, 0x8a949c, 6); R.bar(-2.9, 1.7, 0.4, 0.4, 1.5, 'mall_prop');
      for (var pm = 0; pm < 3; pm++) for (var pj = 0; pj < 4; pj++) R.dB.box(0.26, 0.2, 0.03, -2.9 + Math.cos(pj * 1.57) * 0.22, fy + 0.7 + pm * 0.3, 1.7 + Math.sin(pj * 1.57) * 0.22, PAL_BOOK[(pj + pm * 3) % PAL_BOOK.length], 0, -pj * 1.57);
      R.counterX(1.4, 3.1, 1.3, 1.02, 0x7a5a3a, 0xfaf2e4, 0.56);
      R.dB.box(0.34, 0.28, 0.06, 2.75, fy + 1.16, 1.2, 0x2a2a2a); R.dG.box(0.26, 0.18, 0.02, 2.75, fy + 1.18, 1.24, 0xffd66b);
      R.clerk({ color: 0xd9a85a, hair: 'sidepart', hairColor: 0x2a2a33, glasses: true, name: '钟表匠', scale: 1.05 }, 2.25, 1.85, Math.PI, '钟表匠');
      R.shop('mall_gift', -1.0, 1.5, '挑钟表礼品和纪念品', '欢迎光临钟表礼品！挂钟、闹钟都能修也能买，小礼品包装免费。', '钟表匠');
    },
    // ---------- 星光电玩城 ----------
arcade: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      var B = R.dB, G = R.dG, GL = R.dGlass;
      // 地面：深紫地毯 + 霓虹导引条 + 中庭星纹
      B.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0x241a3e);
      B.box(2.6, 0.015, d - 1.0, 0, fy + 0.026, -0.2, 0x33245a);
      for (var gz = -3; gz <= 3; gz++) B.box(2.2, 0.012, 0.06, 0, fy + 0.036, gz * 1.0, 0x4a3282);
      G.box(0.06, 0.014, d - 1.2, -2.55, fy + 0.03, -0.2, 0x35e0ff); G.box(0.06, 0.014, d - 1.2, 2.25, fy + 0.03, -0.2, 0xff4fb0);
      // 后墙：暗紫背景板 + 霓虹大字
      B.box(w - 0.6, 3.74, 0.14, 0, fy + 1.96, zb + 0.2, 0x160f2c);
      B.box(w - 0.6, 0.07, 0.18, 0, fy + 3.76, zb + 0.21, 0x35e0ff);
      B.box(w - 0.6, 0.05, 0.18, 0, fy + 0.32, zb + 0.21, 0xff4fb0);
      R.sign('星光电玩城 · STARLIGHT ARCADE', 0, 3.28, zb + 0.3, 0, 6.2, 0.72, { bg: '#1c1238', fg: '#7fe9ff', size: 52 });
      R.sign('街机 · 跳舞机 · 赛车 · 投篮 · 打地鼠 · 兑币', 0, 2.7, zb + 0.3, 0, 5.2, 0.34, { bg: '#2a1c54', fg: '#ffd9f2', size: 34 });
      // ---- 街机柜构建器（面向 ±x 的立式街机柜：机身+侧板彩绘+像素屏+操作台+投币门+顶灯箱）----
      var PIX = [
        ['001100', '011110', '110011', '111111', '101101', '100001'], // 外星小怪兽
        ['010010', '111111', '101101', '111111', '010010', '100001'], // 幽灵
        ['001000', '011100', '111110', '001000', '010100', '100010'], // 飞船
        ['110011', '111111', '001100', '011110', '110011', '001100']  // 宝石
      ];
      function cabinet(x, z, f, idx, bodyCol, trimCol, label, bgc, fgc) {
        // 底座 + 机身
        B.box(0.54, 0.2, 0.78, x, fy + 0.1, z, 0x121218);
        B.box(0.58, 1.5, 0.8, x, fy + 0.95, z, bodyCol);
        // 两侧彩绘侧板 + 斜纹
        for (var sd = -1; sd <= 1; sd += 2) {
          B.box(0.52, 1.32, 0.03, x, fy + 1.0, z + sd * 0.41, trimCol);
          B.box(0.4, 0.12, 0.02, x, fy + 1.52, z + sd * 0.43, 0x111118);
          B.box(0.1, 0.14, 0.02, x, fy + 1.52, z + sd * 0.445, f > 0 ? 0x35e0ff : 0xff4fb0);
          B.box(0.36, 0.2, 0.02, x - 0.02, fy + 0.62, z + sd * 0.43, f > 0 ? 0xff4fb0 : 0x35e0ff);
          B.box(0.3, 0.05, 0.02, x, fy + 0.42, z + sd * 0.43, 0xffe066);
        }
        // 屏幕（黑面板 + 发光屏 + 像素图案）
        B.box(0.07, 0.56, 0.7, x + f * 0.275, fy + 1.36, z, 0x0c0c12);
        G.box(0.02, 0.42, 0.56, x + f * 0.315, fy + 1.36, z, 0x0e2a4a);
        var art = PIX[idx % PIX.length], ps = 0.082;
        for (var r = 0; r < art.length; r++) for (var c2 = 0; c2 < art[r].length; c2++) {
          if (art[r][c2] === '1') G.box(0.015, ps, ps, x + f * 0.332, fy + 1.36 + (2.5 - r) * ps, z + (c2 - 2.5) * ps, ((r + c2 + idx) % 3 === 0) ? 0xffe066 : (idx % 2 ? 0xff6ad0 : 0x6af0ff));
        }
        B.box(0.03, 0.1, 0.6, x + f * 0.33, fy + 1.08, z, 0x14141c);
        // 操作台（斜台 + 摇杆 + 三颗按钮）
        B.box(0.24, 0.07, 0.72, x + f * 0.4, fy + 1.0, z, 0x2a2a36);
        B.box(0.05, 0.03, 0.6, x + f * 0.46, fy + 1.05, z, 0x3f3f52);
        B.cyl(0.065, 0.075, 0.05, x + f * 0.42, fy + 1.08, z - 0.16, 0x14141c, 10);
        B.cyl(0.022, 0.022, 0.14, x + f * 0.42, fy + 1.15, z - 0.16, 0xb9c6ce, 6);
        B.sph(0.055, x + f * 0.42, fy + 1.24, z - 0.16, 0xff4a5a, 1);
        for (var btn = 0; btn < 3; btn++) { B.cyl(0.052, 0.056, 0.05, x + f * 0.41, fy + 1.085, z + 0.02 + btn * 0.15, 0x1c1c26, 10); B.cyl(0.045, 0.045, 0.03, x + f * 0.41, fy + 1.11, z + 0.02 + btn * 0.15, [0xffe066, 0x6af0ff, 0x7cff7a][btn], 10); }
        // 投币门（金属板 + 双投币口 + 退币钮）
        B.box(0.03, 0.3, 0.32, x + f * 0.29, fy + 0.66, z, 0x9aa6ae);
        B.box(0.02, 0.07, 0.05, x + f * 0.31, fy + 0.72, z - 0.08, 0x14141c); B.box(0.02, 0.07, 0.05, x + f * 0.31, fy + 0.72, z + 0.08, 0x14141c);
        G.box(0.015, 0.025, 0.03, x + f * 0.325, fy + 0.74, z - 0.08, 0xff4a4a); G.box(0.015, 0.025, 0.03, x + f * 0.325, fy + 0.74, z + 0.08, 0xff4a4a);
        B.box(0.025, 0.1, 0.2, x + f * 0.31, fy + 0.54, z, 0x2a3038);
        // 顶部灯箱 + 灯带
        B.box(0.6, 0.36, 0.84, x, fy + 1.92, z, 0x14141c);
        G.box(0.02, 0.28, 0.72, x + f * 0.31, fy + 1.92, z, f > 0 ? 0xff4fb0 : 0x35e0ff);
        R.sign(label, x + f * 0.325, 1.92, z, f > 0 ? Math.PI / 2 : -Math.PI / 2, 0.7, 0.24, { bg: bgc || '#1c1238', fg: fgc || '#ffe066', size: 34, tw: 256, th: 64 });
        B.box(0.64, 0.05, 0.88, x, fy + 2.12, z, 0x0c0c12);
        R.bar(x, z, 0.72, 0.86, 2.1, 'mall_prop');
      }
      // 左侧 4 台立式街机（面向 +x / 走道）
      var LABELS = ['星际战机', '格斗之王', '像素忍者', '音速方块'];
      var BODYS = [0x2a2a6a, 0x5a2a3a, 0x1f4a4a, 0x4a2a6a];
      var TRIMS = [0x3f6ad8, 0xd85a8a, 0x35b0a0, 0x8a5ad8];
      for (var ac = 0; ac < 4; ac++) cabinet(-w / 2 + 0.72, -2.76 + ac * 1.02, 1, ac, BODYS[ac], TRIMS[ac], LABELS[ac], '#1c1238', ['#7fe9ff', '#ff9ad9', '#8affc8', '#ffe066'][ac]);
      // 右侧 2 台立式街机（面向 -x）
      cabinet(w / 2 - 0.72, 1.2, -1, 1, 0x3a2a5a, 0xd85a8a, '音游达人', '#2a1c54', '#ff9ad9');
      cabinet(w / 2 - 0.72, 2.22, -1, 0, 0x2a3a5a, 0x3f6ad8, '太空射手', '#1c1238', '#7fe9ff');
      // ---- 右侧：赛车机（坐舱 + 方向盘 + 仪表屏 + 踏板 + 框架）----
      (function () {
        var rx = w / 2 - 0.95, rz = -2.3;
        B.box(1.1, 0.12, 1.7, rx, fy + 0.06, rz, 0x181820);
        G.box(0.06, 0.01, 1.5, rx - 0.48, fy + 0.125, rz, 0x35e0ff);
        // 屏幕 + 机头（面向 -x）
        B.box(0.36, 0.9, 1.1, rx + 0.25, fy + 1.36, rz - 0.2, 0x24243a);
        B.box(0.08, 0.62, 1.0, rx + 0.04, fy + 1.52, rz - 0.2, 0x0c0c12);
        G.box(0.02, 0.5, 0.88, rx, fy + 1.52, rz - 0.2, 0x123a5a);
        for (var rl = 0; rl < 5; rl++) G.box(0.015, 0.03, 0.7, rx - 0.012, fy + 1.33 + rl * 0.1, rz - 0.2, rl % 2 ? 0xffe066 : 0x6af0ff);
        G.box(0.015, 0.2, 0.16, rx - 0.016, fy + 1.56, rz - 0.2 + Math.sin(1) * 0.1, 0xff5e8a);
        B.box(0.66, 0.36, 0.36, rx, fy + 1.0, rz + 0.42, 0x2a2a3e);
        B.box(0.5, 0.06, 0.3, rx - 0.1, fy + 1.2, rz + 0.42, 0x14141c);
        G.box(0.16, 0.02, 0.1, rx - 0.14, fy + 1.235, rz + 0.42, 0x6af0ff);
        // 方向盘（倾斜）
        B.cyl(0.17, 0.17, 0.05, rx - 0.34, fy + 0.98, rz, 0x181820, 16);
        B.box(0.04, 0.05, 0.34, rx - 0.34, fy + 0.98, rz, 0x3a3a4e);
        B.box(0.04, 0.3, 0.05, rx - 0.34, fy + 0.98, rz, 0x3a3a4e);
        B.cyl(0.045, 0.045, 0.24, rx - 0.22, fy + 0.98, rz, 0x2a2a36, 8);
        // 座椅（桶椅）
        B.box(0.56, 0.14, 0.6, rx - 0.05, fy + 0.48, rz + 0.42, 0x23233a);
        B.box(0.56, 0.7, 0.14, rx + 0.24, fy + 0.84, rz + 0.42, 0x23233a, 0.18, 0);
        B.box(0.5, 0.1, 0.56, rx - 0.05, fy + 0.58, rz + 0.42, 0xd84a6a);
        B.box(0.1, 0.58, 0.4, rx - 0.32, fy + 0.42, rz + 0.42, 0x23233a); B.box(0.1, 0.58, 0.4, rx + 0.22, fy + 0.42, rz + 0.42, 0x23233a);
        // 踏板 + 防滚架
        B.box(0.12, 0.04, 0.2, rx - 0.34, fy + 0.16, rz - 0.34, 0x9aa6ae, 0.4, 0); B.box(0.12, 0.04, 0.2, rx - 0.34, fy + 0.16, rz - 0.56, 0x9aa6ae, 0.4, 0);
        B.box(0.06, 1.5, 0.06, rx - 0.42, fy + 1.3, rz - 0.86, 0x3a3a52); B.box(0.06, 1.5, 0.06, rx + 0.3, fy + 1.3, rz - 0.86, 0x3a3a52);
        B.box(0.78, 0.06, 0.06, rx - 0.06, fy + 2.06, rz - 0.86, 0x3a3a52);
        B.box(0.7, 0.3, 0.06, rx - 0.06, fy + 2.28, rz - 0.86, 0xff3f6a);
        R.sign('极速狂飙 RACING', rx - 0.06, 2.28, rz - 0.82, Math.PI, 0.62, 0.24, { bg: '#3a0f22', fg: '#ffe066', size: 34, tw: 256, th: 64 });
        G.box(0.68, 0.04, 0.06, rx - 0.06, fy + 2.12, rz - 0.83, 0xff4fb0);
        R.bar(rx, rz, 1.14, 1.74, 1.2, 'mall_prop');
      })();
      // ---- 右侧：投篮机（机台 + 斜坡 + 篮板 + 篮筐 + 篮球 + 计分屏）----
      (function () {
        var bx = w / 2 - 0.9, bz = -1.05;
        B.box(1.05, 0.95, 0.9, bx, fy + 0.48, bz, 0x2a3a6a);
        B.box(1.09, 0.06, 0.94, bx, fy + 0.98, bz, 0xdfe6ea);
        // 回球斜坡（向 -x 下坡）
        B.box(0.72, 0.05, 0.66, bx - 0.42, fy + 0.78, bz, 0x4a8ad8);
        B.box(0.6, 0.04, 0.62, bx - 0.02, fy + 0.98, bz, 0x35e0ff, -0.35, 0);
        for (var bb = 0; bb < 3; bb++) B.sph(0.115, bx - 0.42 + bb * 0.2, fy + 0.9 + (bb % 2) * 0.12, bz + (bb - 1) * 0.2, 0xf0802a, 1);
        // 立柱 + 篮板
        B.box(0.08, 2.5, 0.08, bx + 0.38, fy + 1.9, bz - 0.2, 0x3a3a52); B.box(0.08, 2.5, 0.08, bx + 0.38, fy + 1.9, bz + 0.2, 0x3a3a52);
        B.box(0.08, 0.9, 1.0, bx + 0.3, fy + 2.5, bz, 0xf2f6f8);
        B.box(0.03, 0.34, 0.5, bx + 0.27, fy + 2.42, bz, 0xe0482a);
        B.box(0.03, 0.2, 0.36, bx + 0.265, fy + 2.42, bz, 0xf2f6f8);
        // 篮筐 + 网（发光管圈 + 白色网绳）
        B.cyl(0.26, 0.26, 0.05, bx + 0.1, fy + 2.22, bz, 0xff8a3a, 12);
        for (var nt = 0; nt < 8; nt++) { var an = nt / 8 * Math.PI * 2; B.cyl(0.012, 0.012, 0.36, bx + 0.1 + Math.cos(an) * 0.22, fy + 2.04, bz + Math.sin(an) * 0.22, 0xf2f6f8, 4); }
        // 计分屏 + 灯牌
        B.box(0.1, 0.42, 0.86, bx + 0.3, fy + 3.08, bz, 0x14141c);
        G.box(0.03, 0.32, 0.74, bx + 0.24, fy + 3.08, bz, 0x1a3a5a);
        R.sign('投篮机 · SCORE 128', bx + 0.225, 3.08, bz, -Math.PI / 2, 0.72, 0.24, { bg: '#12305a', fg: '#ffe066', size: 34, tw: 256, th: 64 });
        R.bar(bx, bz, 1.1, 0.95, 1.0, 'mall_prop');
      })();
      // ---- 右侧：打地鼠机（台面式：5 洞 + 冒头地鼠 + 两把锤子 + 计分灯）----
      (function () {
        var mx = w / 2 - 0.8, mz = 0.35;
        B.box(0.72, 0.82, 0.92, mx, fy + 0.41, mz, 0x3f6ad8);
        B.box(0.76, 0.07, 0.96, mx, fy + 0.86, mz, 0x7fc45a);
        B.box(0.7, 0.3, 0.74, mx, fy + 1.02, mz - 0.04, 0x58a04a, -0.35, 0);
        var holes = [[-0.15, -0.26], [0.15, -0.26], [-0.15, 0.0], [0.15, 0.0], [0, 0.24]];
        for (var h = 0; h < 5; h++) {
          var hx = mx + holes[h][0], hz2 = mz + holes[h][1];
          B.cyl(0.1, 0.1, 0.03, hx, fy + 1.06 - holes[h][1] * 0.35, hz2, 0x1c2216, 10);
          if (h % 2 === 0) { B.cyl(0.07, 0.08, 0.14, hx, fy + 1.14 - holes[h][1] * 0.35, hz2, 0x9a6a3a, 10); B.sph(0.07, hx, fy + 1.24 - holes[h][1] * 0.35, hz2, 0xa8763f, 1); B.sph(0.025, hx - 0.025, fy + 1.27 - holes[h][1] * 0.35, hz2 + 0.055, 0x141414, 1); B.sph(0.025, hx + 0.025, fy + 1.27 - holes[h][1] * 0.35, hz2 + 0.055, 0x141414, 1); }
        }
        B.cyl(0.018, 0.018, 0.36, mx - 0.1, fy + 1.22, mz + 0.34, 0xc9a26a, 6); B.box(0.16, 0.08, 0.09, mx - 0.1, fy + 1.42, mz + 0.34, 0xd84a4a);
        B.cyl(0.018, 0.018, 0.36, mx + 0.12, fy + 1.22, mz + 0.3, 0xc9a26a, 6); B.box(0.16, 0.08, 0.09, mx + 0.12, fy + 1.42, mz + 0.3, 0xd84a4a);
        B.box(0.06, 0.44, 0.86, mx + 0.2, fy + 1.2, mz - 0.42, 0x14141c);
        G.box(0.02, 0.34, 0.76, mx + 0.165, fy + 1.2, mz - 0.42, 0x123a5a);
        R.sign('打地鼠 · HIT 07', mx + 0.15, 1.2, mz - 0.42, -Math.PI / 2, 0.7, 0.22, { bg: '#1a2a4a', fg: '#ffe066', size: 34, tw: 256, th: 64 });
        R.bar(mx, mz, 0.8, 0.98, 1.05, 'mall_prop');
      })();
      // ---- 后墙中央：跳舞机（四色发光踏板 + 立式大屏 + 双音箱 + 扶手杆）----
      (function () {
        var dx = 0.15, dz = zb + 1.35;
        B.box(1.9, 0.1, 1.9, dx, fy + 0.06, dz, 0x1a1a28);
        B.box(1.78, 0.03, 1.78, dx, fy + 0.125, dz, 0x2a2a40);
        G.box(1.82, 0.02, 0.05, dx, fy + 0.135, dz - 0.88, 0x35e0ff); G.box(1.82, 0.02, 0.05, dx, fy + 0.135, dz + 0.88, 0xff4fb0);
        G.box(0.05, 0.02, 1.78, dx - 0.88, fy + 0.135, dz, 0x35e0ff); G.box(0.05, 0.02, 1.78, dx + 0.88, fy + 0.135, dz, 0xff4fb0);
        var pads = [[-0.44, 0, 0xff4f8a, -Math.PI / 2], [0.44, 0, 0xffd23f, Math.PI / 2], [0, -0.44, 0x5eb0ff, 0], [0, 0.44, 0x6fe06a, Math.PI]];
        for (var pd = 0; pd < 4; pd++) {
          var px2 = dx + pads[pd][0], pz2 = dz + pads[pd][1], pcol = pads[pd][2], pr = pads[pd][3];
          B.box(0.62, 0.035, 0.62, px2, fy + 0.16, pz2, 0x12121c);
          G.box(0.54, 0.025, 0.54, px2, fy + 0.18, pz2, pcol);
          // 箭头（箭杆 + 两条斜臂，绕 Y 旋转成方向）
          var ca = Math.cos(pr), sa = Math.sin(pr);
          B.box(0.08, 0.02, 0.24, px2 + sa * 0.06, fy + 0.2, pz2 + ca * 0.06, 0xffffff);
          B.box(0.2, 0.02, 0.06, px2 + sa * (-0.06) + ca * (-0.1), fy + 0.2, pz2 + ca * (-0.06) - sa * (-0.1), 0xffffff, 0, pr + 0.8);
          B.box(0.2, 0.02, 0.06, px2 + sa * (-0.06) + ca * (0.1), fy + 0.2, pz2 + ca * (-0.06) - sa * 0.1, 0xffffff, 0, pr - 0.8);
        }
        // 立式大屏框架
        B.box(0.12, 3.2, 0.12, dx - 1.0, fy + 1.7, zb + 0.5, 0x20203a); B.box(0.12, 3.2, 0.12, dx + 1.0, fy + 1.7, zb + 0.5, 0x20203a);
        B.box(2.3, 0.22, 0.16, dx, fy + 3.34, zb + 0.5, 0x20203a);
        G.box(2.1, 0.05, 0.14, dx, fy + 3.2, zb + 0.52, 0xff4fb0);
        B.box(1.8, 1.14, 0.12, dx, fy + 2.5, zb + 0.42, 0x0e0e18);
        G.box(1.66, 1.0, 0.04, dx, fy + 2.5, zb + 0.5, 0x160e30);
        var gcols = [0xff4f8a, 0xffd23f, 0x5eb0ff, 0x6fe06a];
        for (var tr = 0; tr < 4; tr++) {
          var tx3 = dx - 0.6 + tr * 0.4;
          B.box(0.02, 1.0, 0.02, tx3, fy + 2.5, zb + 0.53, 0x2a2a48);
          G.box(0.2, 0.07, 0.02, tx3, fy + 3.02, zb + 0.55, gcols[tr]); G.box(0.2, 0.07, 0.02, tx3, fy + 2.62, zb + 0.55, gcols[(tr + 1) % 4]); G.box(0.2, 0.07, 0.02, tx3, fy + 2.16, zb + 0.55, gcols[(tr + 2) % 4]);
        }
        R.sign('跳舞机 · DANCE', dx, 3.34, zb + 0.6, 0, 1.5, 0.3, { bg: '#2a1048', fg: '#7fe9ff', size: 40 });
        // 双音箱（球面喇叭单元）
        for (var spk = -1; spk <= 1; spk += 2) {
          var sx4 = dx + spk * 1.42;
          B.box(0.4, 1.6, 0.4, sx4, fy + 0.86, zb + 0.62, 0x1c1c2c);
          G.box(0.3, 0.05, 0.02, sx4, fy + 1.62, zb + 0.83, spk < 0 ? 0x35e0ff : 0xff4fb0);
          B.cyl(0.14, 0.14, 0.06, sx4, fy + 0.52, zb + 0.84, 0x0c0c12, 14); B.sph(0.09, sx4, fy + 0.52, zb + 0.87, 0x3a3a52, 1, 1, 0.5);
          B.cyl(0.09, 0.09, 0.05, sx4, fy + 1.12, zb + 0.84, 0x0c0c12, 12); B.sph(0.055, sx4, fy + 1.12, zb + 0.87, 0x3a3a52, 1, 1, 0.5);
        }
        // 扶手杆（玩家身后）
        B.box(1.7, 0.07, 0.07, dx, fy + 1.02, zb + 2.42, 0xb9c6ce);
        B.box(0.07, 1.02, 0.07, dx - 0.78, fy + 0.51, zb + 2.42, 0x8a949c); B.box(0.07, 1.02, 0.07, dx + 0.78, fy + 0.51, zb + 2.42, 0x8a949c);
        R.bar(dx, dz, 1.94, 1.94, 0.2, 'mall_prop');
      })();
      // ---- 后墙右：自助兑币机（圆角机身 + 灯牌 + 出币口 + 按钮）----
      (function () {
        var kx = 2.62, kz = zb + 0.75;
        B.box(0.86, 0.14, 0.62, kx, fy + 0.07, kz, 0x12121c);
        B.box(0.8, 1.56, 0.56, kx, fy + 0.9, kz, 0x2f6ad8);
        B.box(0.7, 0.2, 0.6, kx, fy + 1.68, kz, 0x2350a8);
        B.box(0.72, 1.1, 0.04, kx, fy + 1.02, kz + 0.29, 0xf4f8fb);
        B.box(0.56, 0.36, 0.06, kx, fy + 1.36, kz + 0.32, 0x14141c); G.box(0.48, 0.28, 0.02, kx, fy + 1.36, kz + 0.36, 0x35e0ff);
        B.box(0.86, 0.34, 0.62, kx, fy + 2.02, kz, 0x14141c); G.box(0.78, 0.24, 0.02, kx, fy + 2.02, kz + 0.32, 0xffb347);
        R.sign('自助兑币 · 扫码 / 投币', kx, 2.02, kz + 0.34, 0, 0.8, 0.26, { bg: '#3a1f0a', fg: '#ffe066', size: 34, tw: 256, th: 64 });
        B.box(0.08, 0.16, 0.08, kx - 0.22, fy + 0.98, kz + 0.32, 0x9aa6ae); B.box(0.08, 0.16, 0.08, kx - 0.02, fy + 0.98, kz + 0.32, 0x9aa6ae); G.box(0.03, 0.03, 0.02, kx - 0.22, fy + 1.02, kz + 0.37, 0xff4a4a); G.box(0.03, 0.03, 0.02, kx - 0.02, fy + 1.02, kz + 0.37, 0x7cff7a);
        B.box(0.34, 0.14, 0.16, kx + 0.16, fy + 0.56, kz + 0.34, 0x14141c); G.box(0.16, 0.02, 0.06, kx + 0.16, fy + 0.64, kz + 0.38, 0xffb347);
        for (var cl = 0; cl < 6; cl++) B.cyl(0.045, 0.045, 0.02, kx - 0.34 + cl * 0.14, fy + 0.86, kz + 0.32, cl % 2 ? 0xffd23f : 0xdfe6ea, 10);
        R.bar(kx, kz, 0.9, 0.66, 2.0, 'mall_prop');
      })();
      // ---- 后墙左：奖品展示柜（玻璃 + 4 层奖品：玩偶 / 手办 / 模型）----
      (function () {
        var gx0 = -2.72, gz = zb + 0.56;
        B.box(1.96, 2.1, 0.42, gx0, fy + 1.05, gz - 0.02, 0x3a2a6a);
        GL.box(1.86, 1.82, 0.04, gx0, fy + 1.12, gz + 0.24, 0xdff3ff);
        for (var lv2 = 0; lv2 < 4; lv2++) {
          B.box(1.86, 0.05, 0.4, gx0, fy + 0.28 + lv2 * 0.46, gz + 0.04, 0xe9dcc2);
          for (var pz3 = 0; pz3 < 5; pz3++) {
            var px4 = gx0 - 0.72 + pz3 * 0.36, py4 = fy + 0.31 + lv2 * 0.46;
            if ((lv2 + pz3) % 3 === 0) { // 毛绒玩偶
              B.sph(0.085, px4, py4 + 0.12, gz + 0.06, [0xff8fb8, 0x7fe4ff, 0xffe08a, 0xb8e6c9, 0xc9a0e8][(lv2 + pz3) % 5], 1); B.sph(0.055, px4, py4 + 0.28, gz + 0.06, [0xff8fb8, 0x7fe4ff, 0xffe08a, 0xb8e6c9, 0xc9a0e8][(lv2 + pz3) % 5], 1);
              B.sph(0.03, px4 - 0.06, py4 + 0.33, gz + 0.06, [0xff8fb8, 0x7fe4ff, 0xffe08a][(lv2 + pz3) % 3], 1); B.sph(0.03, px4 + 0.06, py4 + 0.33, gz + 0.06, [0xff8fb8, 0x7fe4ff, 0xffe08a][(lv2 + pz3) % 3], 1);
              B.sph(0.014, px4 - 0.03, py4 + 0.29, gz + 0.1, 0x141414, 1); B.sph(0.014, px4 + 0.03, py4 + 0.29, gz + 0.1, 0x141414, 1);
            } else if ((lv2 + pz3) % 3 === 1) { // 手办
              B.box(0.14, 0.06, 0.12, px4, py4 + 0.03, gz + 0.06, 0x14141c); B.box(0.1, 0.16, 0.08, px4, py4 + 0.14, gz + 0.06, [0xd85a4a, 0x4a8ad8, 0x7fc97a, 0xf2b84b, 0xc9a0e8][(lv2 * 2 + pz3) % 5]); B.box(0.07, 0.07, 0.07, px4, py4 + 0.26, gz + 0.06, 0xffe0c8);
            } else { // 盲盒小方盒
              B.box(0.2, 0.22, 0.16, px4, py4 + 0.11, gz + 0.06, [0xf2b84b, 0x6fd3c7, 0xf08bb8, 0x8fa8e8][(pz3 + lv2) % 4]); B.box(0.21, 0.05, 0.17, px4, py4 + 0.2, gz + 0.06, 0xfff4da);
            }
          }
          B.box(0.34, 0.12, 0.02, gx0 - 0.72 + ((lv2 * 2) % 5) * 0.36, py4 + 0.28, gz + 0.23, 0xffd23f);
        }
        B.box(1.96, 0.14, 0.44, gx0, fy + 2.14, gz, 0xff4fb0);
        R.sign('兑奖区 · 彩票换好礼', gx0, 2.5, gz + 0.04, 0, 1.7, 0.32, { bg: '#2a1048', fg: '#ffe066', size: 38 });
        R.bar(gx0, gz, 2.0, 0.5, 2.2, 'mall_shelf');
      })();
      // ---- 左前：扭蛋机 ×2（玻璃球仓 + 彩色扭蛋 + 旋钮 + 底座）----
      for (var gt = 0; gt < 2; gt++) {
        var gtx = -w / 2 + 0.66, gtz = 1.4 + gt * 0.82;
        B.box(0.6, 0.5, 0.68, gtx, fy + 0.25, gtz, gt ? 0xff8fb8 : 0x6fd3c7);
        B.cyl(0.26, 0.26, 0.52, gtx, fy + 0.82, gtz, 0xdff3ff, 14);
        for (var gl = 0; gl < 8; gl++) B.sph(0.07, gtx + Math.cos(gl * 0.8) * 0.12, fy + 0.68 + (gl % 3) * 0.13, gtz + Math.sin(gl * 0.8) * 0.12, [0xff6a8a, 0xffd23f, 0x6af0ff, 0x7cff7a, 0xc99aff][gl % 5], 1);
        B.cyl(0.28, 0.28, 0.1, gtx, fy + 1.13, gtz, 0xf2f6f8, 14);
        B.cyl(0.06, 0.06, 0.08, gtx + 0.33, fy + 0.56, gtz, 0x9aa6ae, 10); B.box(0.06, 0.1, 0.14, gtx + 0.34, fy + 0.56, gtz, 0xdfe6ea);
        B.box(0.12, 0.12, 0.2, gtx + 0.31, fy + 0.28, gtz, 0x14141c);
        R.bar(gtx, gtz, 0.66, 0.74, 1.2, 'mall_prop');
      }
      // 店员 + 交互
      R.clerk({ color: 0x8a5ad8, hair: 'twintails', hairColor: 0x2a1f44, acc: 'hairpin_yellow', accColor: 0xffd23f, name: '电玩城店员', scale: 1.06 }, 1.9, zb + 2.2, 0.2, '电玩城店员');
      R.shop('mall_arcade', 2.2, zb + 1.7, '自助兑币 · 买周边奖品', '欢迎来到星光电玩城！兑币机在右手边，跳舞机、赛车、投篮、打地鼠都能玩，彩票还能换奖品～', '电玩城店员');
      R.talk('dance', 0.15, zb + 3.1, '试玩跳舞机', '踩上发光踏板——“咚、咚、哒！”箭头随着节拍落下，屏幕亮起 PERFECT！');
      R.talk('race', 1.5, -2.3, '坐进赛车机开一局', '方向盘握在手里一震，屏幕上的赛道呼啸后退，过弯时座椅都在晃。');
      R.talk('bball', 1.2, -1.05, '投两球投篮机', '“唰”的一声空心入网，计分屏跳到 130，篮球顺斜坡咕噜噜滚回脚边。');
      R.talk('mole', 1.6, 0.35, '玩一局打地鼠', '小锤子“啪”地敲下去，地鼠应声缩回洞里，计分灯闪了三下。');
      R.talk('gacha', -w / 2 + 1.4, 1.8, '扭一颗扭蛋', '拧动旋钮，“咔哒”一声，一颗粉色扭蛋滚进取物口。');
    },
    // ---------- 桌游吧 · 卡牌屋 ----------
    boardgame: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0x5a3a55);
      for (var iz = -2; iz <= 2; iz++) R.dB.box(w - 0.5, 0.012, 0.03, 0, fy + 0.024, iz * 0.9, 0x6f4a68);
      R.sign('桌游吧 · 卡牌屋', 0, 3.05, zb + 0.25, 0, 3.8, 0.55, { bg: '#461f39', fg: '#ffe6f2', size: 50 });
      R.sign('方岛大富翁 · 双人卡牌 · 跑团桌 · 整晚畅玩', 0, 2.56, zb + 0.26, 0, 3.6, 0.36, { bg: '#5a2a4a', fg: '#ffe6f2', size: 34 });
      // 后墙桌游盒墙（彩色盒+白色封条）
      var GC = [0xd85a6a, 0x4a8ac0, 0xf2b84b, 0x7fc97a, 0x9a7ac8, 0x3a8a8a];
      R.dB.box(5.2, 2.25, 0.4, 0, fy + 1.15, zb + 0.46, 0x3a2848); R.bar(0, zb + 0.46, 5.2, 0.44, 2.25, 'mall_shelf');
      for (var lv = 0; lv < 4; lv++) {
        var ly = fy + 0.38 + lv * 0.52;
        R.dB.box(5.1, 0.05, 0.44, 0, ly, zb + 0.48, 0x5a3a66);
        for (var bi = 0; bi < 7; bi++) {
          R.dB.box(0.56, 0.12, 0.32, -2.2 + bi * 0.74, ly + 0.09, zb + 0.62, GC[(bi + lv * 2) % GC.length]);
          R.dB.box(0.56, 0.12, 0.32, -2.2 + bi * 0.74, ly + 0.23, zb + 0.6, GC[(bi + lv * 2 + 3) % GC.length]);
        }
      }
      // 两桌游戏桌 + 凳子
      var tbs = [[-2.2, 0.9], [2.2, 0.9], [0.0, -0.5]];
      for (var t = 0; t < 3; t++) {
        if (t === 2) continue; // 留出中后走道
        var ttx = tbs[t][0], ttz = tbs[t][1];
        R.box(ttx, ttz, 1.0, 0.74, 1.0, 0x7a5a4a, 'mall_table');
        R.dB.box(1.06, 0.05, 1.06, ttx, fy + 0.76, ttz, 0x2f4a3a);
        R.dB.box(0.52, 0.03, 0.52, ttx + 0.1, fy + 0.79, ttz - 0.08, 0xfff4e0, 0, 0.2);
        R.dB.box(0.12, 0.04, 0.16, ttx - 0.2, fy + 0.8, ttz - 0.1, 0xd85a4a); R.dB.box(0.12, 0.04, 0.16, ttx + 0.3, fy + 0.8, ttz + 0.22, 0x4a8ac0);
        for (var s = 0; s < 4; s++) {
          var sx = ttx + (s % 2 ? 0.78 : -0.78), sz = ttz + (s < 2 ? 0.3 : -0.3);
          R.dB.cyl(0.18, 0.16, 0.44, sx, fy + 0.22, sz, 0x9a6a8a, 10); R.bar(sx, sz, 0.38, 0.38, 0.44, 'mall_chair');
        }
      }
      // 卡牌展示柜 + 收银
      R.counterX(1.6, 3.2, 1.55, 1.0, 0x5a3a6a, 0xf6ecff, 0.56);
      R.dGlass.box(1.2, 0.36, 0.42, 2.4, fy + 1.22, 1.55, 0xe6f5fb);
      R.dB.box(0.34, 0.28, 0.06, 2.95, fy + 1.16, 1.44, 0x1c1a2a); R.dG.box(0.26, 0.18, 0.02, 2.95, fy + 1.18, 1.48, 0xff8fd6);
      R.clerk({ color: 0xc98ae0, hair: 'twintails', hairColor: 0x3a2333, acc: 'bow', accColor: 0xffd23f, name: '桌游店主', scale: 1.04 }, 2.25, 2.05, Math.PI, '桌游店主');
      R.shop('mall_play', -1.2, 1.6, '买桌游 · 卡牌 · 周边', '欢迎来到桌游吧！《方岛大富翁》现货，卡牌包和骰子也在柜台。', '桌游店主');
      R.talk('play', -2.2, 1.65, '在桌游桌坐下玩一局', '掷出两个六！棋子一路冲过中央车站，这局赢得漂亮。');
    },
    // ---------- 抓娃娃机乐园 ----------
claw: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      var B = R.dB, G = R.dG, GL = R.dGlass;
      // 地面：粉紫格子 + 爱心导引
      B.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0x3a1f3a);
      for (var cx0 = -3; cx0 <= 3; cx0++) B.box(0.9, 0.015, 0.9, cx0 * 1.05, fy + 0.026, 0.2, (cx0 % 2 === 0) ? 0x4a2850 : 0x2f1a36);
      B.box(1.1, 0.012, d - 1.4, 0, fy + 0.04, -0.1, 0xd85a8a);
      // 后墙
      B.box(w - 0.6, 3.74, 0.14, 0, fy + 1.96, zb + 0.2, 0x2a1430);
      B.box(w - 0.6, 0.07, 0.18, 0, fy + 3.76, zb + 0.21, 0xff8fb8);
      R.sign('抓娃娃机乐园 · CLAW MACHINE', 0, 3.26, zb + 0.3, 0, 5.8, 0.7, { bg: '#3a1440', fg: '#ffd9f2', size: 52 });
      R.sign('一币一抓 · 抓中就带走 · 廿七同款超好抓', 0, 2.66, zb + 0.3, 0, 4.8, 0.34, { bg: '#4a1c54', fg: '#ffe9f6', size: 34 });
      // 娃娃机（面向 ±x，靠左右墙）
      var PLUSH = [0xff8fb8, 0x7fe4ff, 0xffe08a, 0xb8e6c9, 0xc9a0e8, 0xffa04d, 0x8fa8e8, 0xff6a8a];
      function plush(x, y, z, col, big) {
        var s = big ? 1.2 : 1;
        B.sph(0.085 * s, x, y + 0.09 * s, z, col, 1);
        B.sph(0.07 * s, x, y + 0.23 * s, z, col, 1);
        B.sph(0.035 * s, x - 0.065 * s, y + 0.29 * s, z, col, 1); B.sph(0.035 * s, x + 0.065 * s, y + 0.29 * s, z, col, 1);
        B.sph(0.016 * s, x - 0.03 * s, y + 0.25 * s, z + 0.062 * s, 0x1a1a1a, 1); B.sph(0.016 * s, x + 0.03 * s, y + 0.25 * s, z + 0.062 * s, 0x1a1a1a, 1);
        B.sph(0.035 * s, x - 0.09 * s, y + 0.13 * s, z + 0.04 * s, col, 1); B.sph(0.035 * s, x + 0.09 * s, y + 0.13 * s, z + 0.04 * s, col, 1);
      }
      function clawMachine(x, z, f, col, col2, ci) {
        // 底座（正面投币口 + 取物口 + 摇杆按钮）
        B.box(0.68, 0.9, 0.7, x, fy + 0.47, z, col);
        B.box(0.06, 0.5, 0.56, x + f * 0.35, fy + 0.56, z, 0xfaf0f6);
        B.box(0.03, 0.1, 0.2, x + f * 0.39, fy + 0.72, z - 0.1, 0x2a2a34); G.box(0.02, 0.03, 0.04, x + f * 0.4, fy + 0.72, z - 0.1, 0xff4a4a);
        B.box(0.04, 0.24, 0.3, x + f * 0.385, fy + 0.34, z + 0.08, 0x1c1420);
        B.box(0.06, 0.06, 0.32, x + f * 0.38, fy + 0.46, z + 0.08, col2);
        // 摇杆 + 按钮
        B.cyl(0.06, 0.07, 0.04, x + f * 0.3, fy + 0.94, z - 0.16, 0x1c1420, 10);
        B.cyl(0.02, 0.02, 0.12, x + f * 0.3, fy + 1.0, z - 0.16, 0xb9c6ce, 6); B.sph(0.05, x + f * 0.3, fy + 1.08, z - 0.16, 0xff4a7a, 1);
        B.cyl(0.11, 0.12, 0.05, x + f * 0.28, fy + 0.95, z + 0.16, 0x1c1420, 12); B.cyl(0.085, 0.085, 0.04, x + f * 0.28, fy + 0.98, z + 0.16, col2, 12);
        // 玻璃仓 + 四立柱 + 顶盖灯箱
        GL.box(0.62, 0.9, 0.62, x, fy + 1.42, z, 0xdff3ff);
        for (var px = -1; px <= 1; px += 2) for (var pz = -1; pz <= 1; pz += 2) B.box(0.045, 0.94, 0.045, x + px * 0.32, fy + 1.42, z + pz * 0.32, col2);
        B.box(0.72, 0.22, 0.72, x, fy + 1.98, z, col);
        G.box(0.02, 0.14, 0.5, x + f * 0.37, fy + 1.98, z, 0xffe9f6);
        B.box(0.74, 0.05, 0.74, x, fy + 2.12, z, col2);
        // 仓内：玩偶堆 + 抓爪
        var nP = 5 + (ci % 2);
        for (var pl = 0; pl < nP; pl++) plush(x + Math.cos(pl * 1.3 + ci) * 0.16, fy + 1.0, z + Math.sin(pl * 1.3 + ci) * 0.16, PLUSH[(ci + pl) % PLUSH.length], pl === 0);
        B.cyl(0.016, 0.016, 0.34, x - f * 0.04, fy + 1.78, z + 0.05, 0xbfc9cf, 6);
        B.cyl(0.06, 0.06, 0.06, x - f * 0.04, fy + 1.6, z + 0.05, 0x9aa6ae, 8);
        B.box(0.035, 0.18, 0.035, x - f * 0.04 - 0.07, fy + 1.5, z + 0.05, 0xbfc9cf, 0, 0, 0.45);
        B.box(0.035, 0.18, 0.035, x - f * 0.04 + 0.07, fy + 1.5, z + 0.05, 0xbfc9cf, 0, 0, -0.45);
        B.box(0.035, 0.18, 0.035, x - f * 0.04, fy + 1.5, z + 0.05 + 0.07, 0xbfc9cf, 0.45, 0, 0);
        R.bar(x, z, 0.76, 0.78, 2.1, 'mall_prop');
      }
      var CCOL = [[0xff8fb8, 0xffe08a], [0x7fc4e8, 0xfff2d0], [0xc9a0e8, 0xffe9f6], [0xffa04d, 0xfff2d0], [0x6fd3c7, 0xfff6e0], [0xf2b84b, 0x8a4a2a]];
      for (var i = 0; i < 3; i++) clawMachine(-w / 2 + 0.66, zb + 1.5 + i * 0.95, 1, CCOL[i][0], CCOL[i][1], i);
      for (var j = 0; j < 3; j++) clawMachine(w / 2 - 0.66, zb + 1.5 + j * 0.95, -1, CCOL[3 + j][0], CCOL[3 + j][1], j + 3);
      // 后墙两侧 2 台（面向 +z，靠奖池）
      for (var k = 0; k < 2; k++) {
        var bx2 = -0.9 + k * 1.85, bz2 = zb + 0.72, c3 = CCOL[(k + 1) % 6];
        B.box(0.72, 0.9, 0.66, bx2, fy + 0.47, bz2, c3[0]);
        B.box(0.56, 0.5, 0.06, bx2, fy + 0.56, bz2 + 0.34, 0xfaf0f6);
        B.box(0.2, 0.1, 0.03, bx2 - 0.1, fy + 0.72, bz2 + 0.37, 0x2a2a34); G.box(0.04, 0.03, 0.02, bx2 - 0.1, fy + 0.72, bz2 + 0.39, 0xff4a4a);
        B.box(0.3, 0.24, 0.04, bx2 + 0.08, fy + 0.34, bz2 + 0.36, 0x1c1420); B.box(0.32, 0.06, 0.06, bx2 + 0.08, fy + 0.46, bz2 + 0.37, c3[1]);
        B.cyl(0.06, 0.07, 0.04, bx2 - 0.16, fy + 0.94, bz2 + 0.26, 0x1c1420, 10); B.cyl(0.02, 0.02, 0.12, bx2 - 0.16, fy + 1.0, bz2 + 0.26, 0xb9c6ce, 6); B.sph(0.05, bx2 - 0.16, fy + 1.08, bz2 + 0.26, 0xff4a7a, 1);
        B.cyl(0.11, 0.12, 0.05, bx2 + 0.16, fy + 0.95, bz2 + 0.24, 0x1c1420, 12); B.cyl(0.085, 0.085, 0.04, bx2 + 0.16, fy + 0.98, bz2 + 0.24, c3[1], 12);
        GL.box(0.62, 0.9, 0.62, bx2, fy + 1.42, bz2, 0xdff3ff);
        for (var qx = -1; qx <= 1; qx += 2) for (var qz = -1; qz <= 1; qz += 2) B.box(0.045, 0.94, 0.045, bx2 + qx * 0.32, fy + 1.42, bz2 + qz * 0.32, c3[1]);
        B.box(0.72, 0.22, 0.72, bx2, fy + 1.98, bz2, c3[0]);
        G.box(0.5, 0.14, 0.02, bx2, fy + 1.98, bz2 + 0.37, 0xffe9f6);
        B.box(0.74, 0.05, 0.74, bx2, fy + 2.12, bz2, c3[1]);
        for (var pl2 = 0; pl2 < 5; pl2++) plush(bx2 + Math.cos(pl2 * 1.3 + k) * 0.16, fy + 1.0, bz2 + Math.sin(pl2 * 1.3 + k) * 0.16, PLUSH[(k * 2 + pl2) % PLUSH.length], pl2 === 0);
        B.cyl(0.016, 0.016, 0.34, bx2, fy + 1.78, bz2, 0xbfc9cf, 6); B.cyl(0.06, 0.06, 0.06, bx2, fy + 1.6, bz2, 0x9aa6ae, 8);
        B.box(0.035, 0.18, 0.035, bx2 - 0.07, fy + 1.5, bz2, 0xbfc9cf, 0, 0.45); B.box(0.035, 0.18, 0.035, bx2 + 0.07, fy + 1.5, bz2, 0xbfc9cf, 0, -0.45);
        R.bar(bx2, bz2, 0.78, 0.7, 2.1, 'mall_prop');
      }
      // ---- 自助兑币机（详细机身）----
      (function () {
        var kx = 2.5, kz = zb + 0.72;
        B.box(0.86, 0.14, 0.62, kx, fy + 0.07, kz, 0x1c1420);
        B.box(0.8, 1.56, 0.56, kx, fy + 0.9, kz, 0xd84a8a);
        B.box(0.7, 0.2, 0.6, kx, fy + 1.68, kz, 0xb03a70);
        B.box(0.72, 1.1, 0.04, kx, fy + 1.02, kz + 0.29, 0xfff4fa);
        B.box(0.56, 0.36, 0.06, kx, fy + 1.36, kz + 0.32, 0x1c1420); G.box(0.48, 0.28, 0.02, kx, fy + 1.36, kz + 0.36, 0xffd66b);
        B.box(0.86, 0.34, 0.62, kx, fy + 2.02, kz, 0x1c1420); G.box(0.78, 0.24, 0.02, kx, fy + 2.02, kz + 0.32, 0xffb347);
        R.sign('自助兑币 · 扫码 / 投币', kx, 2.02, kz + 0.34, 0, 0.8, 0.26, { bg: '#3a1424', fg: '#ffe066', size: 34, tw: 256, th: 64 });
        B.box(0.08, 0.16, 0.08, kx - 0.22, fy + 0.98, kz + 0.32, 0x9aa6ae); B.box(0.08, 0.16, 0.08, kx - 0.02, fy + 0.98, kz + 0.32, 0x9aa6ae); G.box(0.03, 0.03, 0.02, kx - 0.22, fy + 1.02, kz + 0.37, 0xff4a4a); G.box(0.03, 0.03, 0.02, kx - 0.02, fy + 1.02, kz + 0.37, 0x7cff7a);
        B.box(0.34, 0.14, 0.16, kx + 0.16, fy + 0.56, kz + 0.34, 0x1c1420); G.box(0.16, 0.02, 0.06, kx + 0.16, fy + 0.64, kz + 0.38, 0xffb347);
        for (var cl = 0; cl < 6; cl++) B.cyl(0.045, 0.045, 0.02, kx - 0.34 + cl * 0.14, fy + 0.86, kz + 0.32, cl % 2 ? 0xffd23f : 0xdfe6ea, 10);
        R.bar(kx, kz, 0.9, 0.66, 2.0, 'mall_prop');
      })();
      // 礼品兑换小架（右墙中段）+ 地垫 + 廿七同款大海报
      B.box(2.0, 1.5, 0.36, 2.55, fy + 0.78, -0.6, 0x5a2a5a); GL.box(1.94, 0.5, 0.04, 2.7, fy + 1.28, -0.42, 0xdff3ff); R.bar(2.55, -0.6, 0.44, 0.9, 1.5, 'mall_prop');
      R.sign('廿七同款 · 超好抓', -w / 2 + 1.1, 1.55, zb + 0.42, 0, 1.5, 0.62, { bg: '#ffe9f6', fg: '#d84a8a', size: 38, tw: 192, th: 96 });
      // 店员 + 交互
      R.clerk({ color: 0xff8fb8, hair: 'twintails', hairColor: 0x3a2333, acc: 'bow', accColor: 0xffd23f, name: '娃娃机店员', scale: 1.05 }, 1.4, 1.6, -0.5, '娃娃机店员');
      R.shop('mall_arcade', -0.9, 1.4, '换币抓娃娃 · 买玩偶', '欢迎来到抓娃娃机乐园！兑币机在右手边，抓到的娃娃也能直接兑换，廿七同款超好抓～', '娃娃机店员');
      R.talk('claw', 0.0, 2.2, '试抓一次娃娃机', '投币——“叮！”抓爪晃悠悠地落下，差一点点就抓起来了，再试一次！');
      R.talk('prize', 1.6, 2.6, '看看兑奖规则', '集齐 5 只同款玩偶可以换一只超大号廿七抱枕，兑奖处就在收银台旁边。');
    },
    // ---------- 千达影城 · 卖品部 ----------
    popcorn: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xc83a3a);
      for (var ix = -3; ix <= 3; ix++) R.dB.box(0.06, 0.012, d - 0.6, ix * 1.0, fy + 0.024, 0, 0xe8d8b8);
      R.sign('千达影城 · 卖品部 POPCORN', 0, 3.08, zb + 0.25, 0, 3.9, 0.58, { bg: '#5e1f1f', fg: '#ffe9d9', size: 46 });
      // 爆米花机（发光暖黄，后中）
      R.dB.box(1.5, 1.9, 0.75, -1.9, fy + 0.95, zb + 0.62, 0xc83a3a);
      R.dB.box(1.56, 0.12, 0.8, -1.9, fy + 1.94, zb + 0.62, 0xfff0c8);
      R.dG.box(1.1, 0.9, 0.06, -1.9, fy + 1.38, zb + 1.0, 0xffd27a);
      R.dGlass.box(1.16, 0.94, 0.05, -1.9, fy + 1.38, zb + 1.02, 0xfff0c8);
      R.dB.sph(0.12, -2.15, fy + 1.3, zb + 0.98, 0xfff0c8, 1); R.dB.sph(0.1, -1.8, fy + 1.36, zb + 0.98, 0xffe6a8, 1); R.dB.sph(0.11, -1.55, fy + 1.28, zb + 0.98, 0xfff4d8, 1);
      R.bar(-1.9, zb + 0.62, 1.56, 0.8, 1.95, 'mall_prop');
      // 汽水机（后右）+ 饮料柜
      R.dB.box(1.2, 1.3, 0.6, 0.1, fy + 0.65, zb + 0.62, 0x3a3f4a);
      for (var dk = 0; dk < 4; dk++) { R.dB.cyl(0.06, 0.06, 0.16, -0.25 + dk * 0.24, fy + 1.02, zb + 0.94, [0xd85a4a, 0x4a8ac0, 0x8ac75a, 0xf2b84b][dk], 8); R.dG.box(0.12, 0.12, 0.03, -0.25 + dk * 0.24, fy + 1.32, zb + 0.92, 0xffe6a8); }
      R.bar(0.1, zb + 0.62, 1.24, 0.64, 1.3, 'mall_prop');
      R.dGlass.box(1.5, 1.7, 0.5, 2.3, fy + 1.1, zb + 0.6, 0xdff3fb); R.dB.box(1.56, 0.1, 0.54, 2.3, fy + 1.98, zb + 0.6, 0xb9c6ce);
      for (var r = 0; r < 4; r++) for (var c2 = 0; c2 < 4; c2++) bgBottle(R.dB, 1.66 + c2 * 0.36, fy + 0.42 + r * 0.42, zb + 0.6, PAL_DRINK[(r + c2) % PAL_DRINK.length], 0.82);
      R.bar(2.3, zb + 0.6, 1.52, 0.56, 2.0, 'mall_shelf');
      // 卖品柜台 + 爆米花桶 + 杯架
      R.counterX(-1.8, 2.8, 0.55, 1.02, 0xd85a4a, 0xfff4e8, 0.66);
      for (var pb = 0; pb < 5; pb++) {
        var ppx = -1.3 + pb * 0.75;
        R.dB.cyl(0.14, 0.1, 0.28, ppx, fy + 1.17, 0.55, pb % 2 ? 0xfff2e0 : 0xd85a4a, 10);
        R.dB.sph(0.12, ppx, fy + 1.34, 0.55, 0xfff2c8, 0.8);
      }
      for (var cp = 0; cp < 4; cp++) { R.dB.cyl(0.075, 0.06, 0.2, 2.0 + cp * 0.2, fy + 1.13, 0.55, 0xffffff, 8); R.dB.cyl(0.068, 0.068, 0.09, 2.0 + cp * 0.2, fy + 1.22, 0.55, 0xd85a4a, 8); }
      // 糖果架（左墙）
      R.shelfZ(-2.1, -0.3, -w / 2 + 0.5, 1.9, [0xff8fb8, 0xffe08a, 0x8fd6ff, 0x9fe08a, 0xffa04d], 1, 4);
      R.clerk({ color: 0xe85d5d, hair: 'ponytail', hairColor: 0x3a1f1f, acc: 'cap', accColor: 0xfff0c8, name: '卖品部店员', scale: 1.04 }, 0.5, 1.3, Math.PI, '卖品部店员');
      R.shop('mall_cinema', 0.4, 1.8, '买爆米花可乐 · 电影票', '欢迎光临千达影城卖品部！焦糖爆米花刚出炉，套餐更划算～', '卖品部店员');
    },
    // ---------- 千达影城 · 售票处 ----------
    ticket: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb;
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0x2f335e);
      for (var ix = -4; ix <= 4; ix++) R.dB.box(0.05, 0.012, d - 0.6, ix * 0.9, fy + 0.024, 0, 0x4a4f88);
      R.sign('千达影城 · 售票处 TICKETS', 0, 3.08, zb + 0.25, 0, 3.9, 0.58, { bg: '#1f1f46', fg: '#ffe9b8', size: 48 });
      R.sign('今日热映：《方岛奇遇》《环岛线》《云端来信》', 0, 2.5, zb + 0.26, 0, 3.6, 0.4, { bg: '#2a2a5a', fg: '#eaeaff', size: 34 });
      // 后墙三块排片灯箱
      for (var po = 0; po < 3; po++) {
        var px = -2.4 + po * 2.4;
        R.dB.box(1.6, 0.9, 0.12, px, fy + 1.82, zb + 0.38, 0x101028);
        R.dG.box(1.46, 0.76, 0.04, px, fy + 1.82, zb + 0.46, [0x3f6ac8, 0xc84a7a, 0x3a9a8a][po]);
        R.sign(['方岛奇遇 19:30', '环岛线 20:00', '云端来信 21:00'][po], px, 1.82, zb + 0.5, 0, 1.4, 0.3, { bg: '#101028', fg: '#ffffff', size: 40 });
      }
      // 自助取票机 ×2（右后）
      for (var k = 0; k < 2; k++) {
        var kx = 1.6 + k * 1.1, kz = zb + 1.1;
        R.dB.box(0.8, 1.8, 0.6, kx, fy + 0.9, kz, 0x4a5a9a);
        R.dG.box(0.54, 0.4, 0.04, kx, fy + 1.32, kz + 0.32, 0x8fd6ff);
        R.dB.box(0.36, 0.05, 0.06, kx, fy + 0.86, kz + 0.32, 0x1c1c2e);
        R.sign(k ? '取票机 2' : '取票机 1', kx, 1.72, kz + 0.32, 0, 0.6, 0.18, { bg: '#2a2a5a', fg: '#ffe9b8', size: 38 });
        R.bar(kx, kz, 0.82, 0.62, 1.8, 'mall_prop');
      }
      // 售票柜台 + 排队隔离带
      R.counterX(-2.6, 1.8, 1.05, 1.04, 0x2a2a5a, 0xf2f2ff, 0.62);
      R.dGlass.box(1.2, 0.7, 0.04, -1.8, fy + 1.5, 1.18, 0xdff3fb);
      R.dB.box(0.36, 0.28, 0.06, -0.9, fy + 1.18, 0.95, 0x14142a); R.dG.box(0.28, 0.18, 0.02, -0.9, fy + 1.2, 0.99, 0x8fd6ff);
      R.clerk({ color: 0x8f9ae8, hair: 'ponytail', hairColor: 0x1f1f3a, acc: 'hairpin_yellow', accColor: 0xffd66b, name: '售票员', scale: 1.04 }, -0.6, 1.78, Math.PI, '售票员');
      // 隔离柱
      for (var q = 0; q < 3; q++) { var qx = -2.3 + q * 1.2, qz = 1.95; R.dB.cyl(0.04, 0.05, 0.95, qx, fy + 0.47, qz, 0xd9b03a, 8); R.dB.cyl(0.16, 0.18, 0.04, qx, fy + 0.02, qz, 0x9a7a20, 10); R.bar(qx, qz, 0.3, 0.3, 0.95, 'mall_prop'); }
      R.dB.box(2.4, 0.03, 0.03, -1.7, fy + 0.86, 1.95, 0xc83a4a); R.dB.box(1.0, 0.03, 0.03, 1.0, fy + 0.86, 1.95, 0xc83a4a);
      R.shop('mall_cinema', -1.6, 0.2, '买电影票和观影套餐', '欢迎光临千达影城售票处！《方岛奇遇》19:30 场还有好位置。', '售票员');
      R.talk('times', 0.3, 0.3, '看看今日排片表', '今日排片：《方岛奇遇》19:30 · 《环岛线》20:00 · 《云端来信》21:00，2 号厅和 1 号厅在走廊对面。');
    },
    // ---------- 千达影城 · 放映厅（大） ----------
cinemaHall: function (R, fy, r) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      var B = R.dB, G = R.dG;
      var hallNo = r.id === 'e1' ? 2 : 1;
      var sw = Math.min(w - 3.2, 12.5), sh = 4.5, shY = 2.95;
      // 深紫地毯 + 中轴过道星星点灯
      B.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0x241a34);
      B.box(1.5, 0.015, d - 1.2, 0, fy + 0.026, 0, 0x3a2438);
      for (var zz = -5; zz <= 5; zz += 1) B.sph(0.05, 0, fy + 0.04, zz * 0.9, 0xffd9a0, 1, 1, 0.3);
      // 两侧声学吸音墙板（竖条交替）
      for (var wp = 0; wp < 22; wp++) {
        var pz = zb + 0.6 + wp * 0.68, pc = (wp % 2) ? 0x2c1c3c : 0x3a2848;
        B.box(0.12, 4.6, 0.6, -w / 2 + 0.3, fy + 2.3, pz, pc); B.box(0.12, 4.6, 0.6, w / 2 - 0.3, fy + 2.3, pz, pc);
      }
      B.box(w - 0.6, 0.1, 0.16, 0, fy + 4.62, -w / 2 + 0 + 0, 0x4a3460);
      // 银幕（后墙）：金边画框 + 发光银幕 + 两侧立柱音箱 + 中置音箱
      B.box(sw + 1.0, sh + 1.0, 0.26, 0, fy + shY, zb + 0.34, 0x120e1c);
      B.box(sw + 0.7, 0.12, 0.3, 0, fy + shY + sh / 2 + 0.42, zb + 0.36, 0xc9a04a);
      B.box(sw + 0.7, 0.12, 0.3, 0, fy + shY - sh / 2 - 0.42, zb + 0.36, 0xc9a04a);
      G.box(sw, sh, 0.06, 0, fy + shY, zb + 0.5, 0xdff1ff);
      G.box(sw - 0.6, 0.05, 0.02, 0, fy + shY + 1.7, zb + 0.54, 0x9fd0ff);
      for (var sp = -1; sp <= 1; sp += 2) {
        var sx = sp * (sw / 2 + 1.05);
        B.box(0.6, 2.6, 0.5, sx, fy + 1.7, zb + 0.7, 0x1a1424);
        for (var un = 0; un < 3; un++) { B.cyl(0.17, 0.17, 0.06, sx, fy + 1.0 + un * 0.7, zb + 0.96, 0x0c0a14, 14); B.sph(0.1, sx, fy + 1.0 + un * 0.7, zb + 0.99, 0x3a3448, 1, 1, 0.5); }
        B.box(0.66, 0.08, 0.56, sx, fy + 3.04, zb + 0.7, 0xc9a04a);
      }
      B.box(2.4, 0.62, 0.42, 0, fy + 0.95, zb + 0.72, 0x1a1424); B.box(2.2, 0.5, 0.04, 0, fy + 0.95, zb + 0.95, 0x2a2438);
      // 舞台 + 阶梯灯带
      B.box(sw + 0.8, 0.24, 1.7, 0, fy + 0.12, zb + 1.5, 0x3a2a4e);
      G.box(sw + 0.6, 0.05, 0.06, 0, fy + 0.25, zb + 2.36, 0xffc978);
      R.bar(0, zb + 1.5, sw + 0.8, 1.7, 0.24, 'mall_stage');
      R.sign('正在热映 · 方岛奇遇记', 0, 3.25, zb + 0.58, 0, 6.6, 1.05, { bg: '#16294a', fg: '#fff6d8', size: 60 });
      R.sign('千达影城 · ' + hallNo + ' 号厅 · DOLBY 全景声', 0, 1.62, zb + 0.58, 0, 5.6, 0.44, { bg: '#2a1c3c', fg: '#ffe0a0', size: 36 });
      // 座椅：左右两区各 9 座 × 8 排（排距 1.05，中央 1.6m 过道 + 两侧 1.4m 过道）
      var seatCol = 0x8a2f3f, seatTop = 0xa83f50;
      for (var row = 0; row < 8; row++) {
        var rz = zb + 3.5 + row * 1.05;
        if (rz > zf - 1.6) break;
        for (var side = -1; side <= 1; side += 2) {
          for (var c = 0; c < 9; c++) {
            var sx2 = side * (1.35 + c * 0.66);
            B.box(0.5, 0.36, 0.46, sx2, fy + 0.3, rz, seatCol);
            B.box(0.5, 0.72, 0.12, sx2, fy + 0.68, rz + 0.27, seatCol, 0.12, 0);
            B.box(0.52, 0.14, 0.26, sx2, fy + 0.98, rz + 0.27, seatTop);
            B.box(0.07, 0.56, 0.52, sx2 + 0.29, fy + 0.56, rz + 0.02, 0x5a1c28);
            if (c === 0 || c === 8) B.box(0.07, 0.56, 0.52, sx2 - 0.29 * 1, fy + 0.56, rz + 0.02, 0x5a1c28);
            B.box(0.3, 0.05, 0.04, sx2, fy + 0.52, rz - 0.24, 0x3a1420);
          }
          // 排前一级台阶沿 + 过道地脚灯
          B.box(6.2, 0.1, 0.12, side * 3.98, fy + 0.05, rz + 0.52, 0x2f2240);
          G.box(0.34, 0.03, 0.05, side * 0.78, fy + 0.09, rz + 0.55, 0xffc978);
          R.bar(side * 3.98, rz, 6.2, 0.62, 0.95, 'mall_seat');
        }
      }
      // 侧壁灯（暖光壁灯，每侧 5 盏）
      for (var sl = 0; sl < 2; sl++) {
        var sx3 = sl ? w / 2 - 0.42 : -w / 2 + 0.42;
        for (var lz = 0; lz < 5; lz++) {
          var lzz = zb + 2.4 + lz * 2.35;
          B.box(0.1, 0.34, 0.2, sx3, fy + 2.7, lzz, 0x1a1424);
          G.box(0.07, 0.26, 0.14, sx3 + (sl ? -0.06 : 0.06), fy + 2.7, lzz, 0xffd9a0);
        }
        R.sign(sl ? '安全出口 →' : '← 安全出口', sx3 * 0.82, 3.15, zb + 1.5, sl ? -0.5 : 0.5, 1.3, 0.32, { bg: '#1f6a4a', fg: '#d8ffe8', size: 36 });
        G.box(0.05, 0.3, 1.1, sx3, fy + 0.16, zf - 1.6, 0x35d87a);
      }
      // 入口（前墙门洞）：红丝绒门帘两片 + 门楣厅号牌
      var dx = 5.9;
      B.box(1.5, 2.5, 0.1, dx - 0.95, fy + 1.3, zf - 0.16, 0x6a1526);
      B.box(1.5, 2.5, 0.1, dx + 0.95, fy + 1.3, zf - 0.16, 0x6a1526);
      B.box(0.3, 2.5, 0.1, dx - 0.2, fy + 1.3, zf - 0.2, 0x8a1f34);
      B.box(0.3, 2.5, 0.1, dx + 0.2, fy + 1.3, zf - 0.2, 0x8a1f34);
      B.box(2.2, 0.12, 0.16, dx, fy + 2.66, zf - 0.2, 0xc9a04a);
      R.sign(hallNo + ' 号厅 · 请对号入座', dx, 2.86, zf - 0.22, Math.PI, 1.9, 0.36, { bg: '#1a1a2e', fg: '#ffe9b8', size: 38 });
      R.sign('' + hallNo + ' 号厅 · 请对号入座', 0, 2.6, zf - 0.16, Math.PI, 2.6, 0.44, { bg: '#1a1a2e', fg: '#ffe9b8', size: 38 });
      // R98：真的能看电影——原版只是弹一句 toast。现在按 E 坐下 → 满屏「放映」15 秒，
      // 期间显示片名/字幕/倒计时，结束给一句散场提示（拍得简陋没关系，用户说「比较简陋就可以」）。
      R.spot('cinema_watch', 0, 2.8, 2.6, '坐下看电影 · 方岛奇遇记', function () {
        if (XF.ui && XF.ui.cinemaPlay) { XF.ui.cinemaPlay(hallNo); return; }
        // 兜底：直接调用内置观影层
        if (window.__xfCinema) { window.__xfCinema(hallNo); return; }
        if (XF.ui.hud) XF.ui.hud.toast('你在中间排坐了下来，银幕亮起——映前广告正要开始，环绕声从四面八方涌来。', true);
      });
    },
    // ---------- 千达影城 · 候影大厅（大） ----------
cinemalounge: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      var B = R.dB, G = R.dG, GL = R.dGlass;
      // 北京红地毯 + 金色星光大道 + 星纹
      B.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0x5a1626);
      B.box(3.0, 0.014, d - 0.8, 0, fy + 0.024, 0, 0x8a2032);
      B.box(0.16, 0.016, d - 0.8, -1.4, fy + 0.03, 0, 0xd8b04a); B.box(0.16, 0.016, d - 0.8, 1.4, fy + 0.03, 0, 0xd8b04a);
      for (var st = 0; st < 12; st++) { var starZ = -8.5 + st * 1.45; B.box(0.34, 0.012, 0.34, 0, fy + 0.036, starZ, 0xd8b04a, 0, Math.PI / 4); B.box(0.2, 0.014, 0.2, 0, fy + 0.04, starZ, 0xa8263c, 0, Math.PI / 4); }
      B.box(w - 0.6, 0.014, 1.1, 0, fy + 0.022, zf - 0.95, 0x2a1c2e);
      // 后墙：藏红护墙板 + 金色踢脚/顶线 + 电影胶片浮雕带
      B.box(w - 0.6, 4.6, 0.18, 0, fy + 2.36, zb + 0.22, 0x3a1222);
      B.box(w - 0.6, 0.1, 0.22, 0, fy + 4.66, zb + 0.24, 0xd8b04a);
      B.box(w - 0.6, 0.14, 0.24, 0, fy + 0.32, zb + 0.25, 0x6a2030);
      for (var fp = 0; fp < 26; fp++) {
        var fx = -16.5 + fp * 1.3;
        B.box(0.7, 0.5, 0.04, fx, fy + 3.9, zb + 0.33, 0x24101c);
        for (var fh = 0; fh < 3; fh++) B.box(0.08, 0.08, 0.03, fx - 0.26 + fh * 0.26, fy + 4.08, zb + 0.36, 0x3a1222);
        for (var fh2 = 0; fh2 < 3; fh2++) B.box(0.08, 0.08, 0.03, fx - 0.26 + fh2 * 0.26, fy + 3.72, zb + 0.36, 0x3a1222);
        if (fp % 4 === 1) B.box(0.5, 0.2, 0.03, fx, fy + 3.9, zb + 0.36, [0xf2c14e, 0xe06a7a, 0x6ab0e0, 0x8ad08a][fp % 4]);
      }
      // 大招牌 + 金色星星
      B.box(13.4, 1.5, 0.2, 0, fy + 4.9, zb + 0.34, 0x1c0c16);
      G.box(13.0, 1.2, 0.03, 0, fy + 4.9, zb + 0.46, 0x3a1426);
      R.sign('千达影城 · WANDA CINEMA', 0, 4.94, zb + 0.5, 0, 12.2, 1.0, { bg: '#2a0e1c', fg: '#ffe08a', size: 86 });
      for (var sp2 = 0; sp2 < 5; sp2++) { B.box(0.36, 0.05, 0.05, -6.9 + sp2 * 0.62, fy + 5.6, zb + 0.4, 0xffd66b, 0, Math.PI / 4); B.box(0.36, 0.05, 0.05, 6.9 - sp2 * 0.62, fy + 5.6, zb + 0.4, 0xffd66b, 0, Math.PI / 4); }
      // 1 号厅 / 2 号厅 入口门廊（左 / 右）
      function portal(px, no, title) {
        B.box(3.0, 3.0, 0.3, px, fy + 1.5, zb + 0.42, 0xd8b04a);
        B.box(2.5, 2.76, 0.34, px, fy + 1.38, zb + 0.46, 0x140a12);
        B.box(0.34, 2.6, 0.1, px - 0.95, fy + 1.3, zb + 0.66, 0x8a1f34); B.box(0.34, 2.6, 0.1, px + 0.95, fy + 1.3, zb + 0.66, 0x8a1f34);
        GL.box(1.3, 2.2, 0.03, px, fy + 1.2, zb + 0.45, 0x2a1626);
        B.box(3.4, 0.8, 0.4, px, fy + 3.36, zb + 0.5, 0x1c0c16);
        G.box(3.2, 0.66, 0.03, px, fy + 3.36, zb + 0.72, 0x5a1626);
        R.sign(no + ' 号厅 · ' + title, px, 3.36, zb + 0.76, 0, 2.8, 0.46, { bg: '#2a0e1c', fg: '#ffe08a', size: 44 });
        B.box(0.06, 0.34, 0.06, px, fy + 2.86, zb + 0.66, 0xd8b04a); G.box(0.14, 0.14, 0.06, px, fy + 2.68, zb + 0.68, 0xffe08a);
      }
      portal(-6.8, 1, '方岛奇遇记');
      portal(6.8, 2, '云端王国·风之旅');
      // 中央：海报柱 + 卡座星墙
      B.box(4.6, 2.0, 0.3, 0, fy + 1.3, zb + 0.46, 0x1c0c16);
      G.box(4.3, 1.7, 0.04, 0, fy + 1.3, zb + 0.62, 0xf2d8a8);
      R.sign('今日热映', 0, 1.3, zb + 0.66, 0, 3.4, 1.2, { bg: '#7a1f2e', fg: '#fff2d0', size: 64 });
      // 右侧墙：6 张电影海报灯箱
      var POST = [
        ['方岛奇遇记', '#1f4a8a', '#ffe08a'], ['风之旅人', '#c97a3a', '#fff2d0'], ['廿七的奇妙冒险', '#8a5ad8', '#ffe9f6'], ['天空王国', '#3aa0c9', '#fffbe0'], ['小方的暑假', '#4a9a5a', '#fff4b8'], ['云端王国·终章', '#5a2a6a', '#ffd9a0']
      ];
      for (var ps = 0; ps < 6; ps++) {
        var pz2 = 6.6 - ps * 2.7, py2 = fy + 2.1, pcol = POST[ps][1];
        B.box(0.16, 2.4, 1.7, w / 2 - 0.42, py2, pz2, 0x1c0c16);
        G.box(0.04, 2.14, 1.44, w / 2 - 0.53, py2, pz2, new THREE.Color(pcol).getHex());
        B.box(0.05, 0.5, 1.2, w / 2 - 0.56, py2 + 0.45, pz2, 0xffe9c0);
        B.box(0.05, 0.3, 0.6, w / 2 - 0.57, py2 - 0.3, pz2 - 0.2, 0x2a1626);
        G.box(0.05, 0.08, 1.5, w / 2 - 0.57, py2 + 1.1, pz2, 0xfff0c8);
        R.sign(POST[ps][0], w / 2 - 0.6, 0.96, pz2, -Math.PI / 2 + Math.PI, 1.3, 0.34, { bg: '#24101c', fg: POST[ps][2], size: 38 });
        G.box(0.05, 0.06, 1.5, w / 2 - 0.58, py2 - 1.14, pz2, 0xffd66b);
      }
      // 左侧墙：3 台自助取票机（落地屏 + 出票口 + 指示灯）
      for (var tm = 0; tm < 3; tm++) {
        var tz = 6.4 - tm * 1.35, tx = -w / 2 + 0.62;
        B.box(0.62, 0.1, 0.64, tx, fy + 0.05, tz, 0x14141c);
        B.box(0.56, 1.3, 0.58, tx, fy + 0.76, tz, 0x2a2a3a);
        B.box(0.64, 0.7, 0.64, tx + 0.04, fy + 1.52, tz, 0x1c1c2a, 0, 0);
        G.box(0.03, 0.56, 0.52, tx + 0.37, fy + 1.54, tz, 0x35a0e0);
        R.sign(tm === 1 ? '取票 / 购票' : '自助取票', tx + 0.39, 1.72, tz, Math.PI / 2, 0.5, 0.18, { bg: '#0e2a44', fg: '#c8ecff', size: 30, tw: 192, th: 48 });
        B.box(0.05, 0.12, 0.3, tx + 0.3, fy + 1.16, tz, 0x0e0e16); G.box(0.03, 0.05, 0.22, tx + 0.33, fy + 1.16, tz, 0xffe08a);
        B.box(0.1, 0.08, 0.2, tx + 0.26, fy + 1.04, tz, 0xdfe6ea);
        G.box(0.03, 0.05, 0.05, tx + 0.29, fy + 0.5, tz, 0x7cff7a);
        R.bar(tx, tz, 0.66, 0.7, 1.8, 'mall_prop');
      }
      // 售票/卖品柜台（右前）：爆米花机 + 饮料机 + 糖果架 + POS
      R.counterX(-3.4, 4.6, 6.9, 1.0, 0xd8b04a, 0x24101c, 0.5, 'mall_prop');
      R.sign('售票 · 卖品', 0.6, 1.55, 6.9, Math.PI, 2.6, 0.44, { bg: '#2a0e1c', fg: '#ffe08a', size: 44 });
      // 爆米花机
      B.box(0.9, 0.5, 0.6, -2.5, fy + 1.25, 6.9, 0xc92a3a); B.box(0.92, 0.1, 0.62, -2.5, fy + 1.54, 6.9, 0xdfe6ea);
      GL.box(0.74, 0.6, 0.46, -2.5, fy + 1.86, 6.9, 0xfff4d8);
      for (var pk = 0; pk < 14; pk++) B.sph(0.07, -2.5 + Math.sin(pk * 2.1) * 0.26, fy + 1.62 + (pk % 3) * 0.1, 6.9 + Math.cos(pk * 1.7) * 0.12, 0xffe9a8, 1);
      G.box(0.62, 0.05, 0.36, -2.5, fy + 2.19, 6.9, 0xffd66b);
      // 饮料机
      for (var dr = 0; dr < 2; dr++) {
        var ddx = 1.8 + dr * 1.1;
        B.box(0.62, 0.85, 0.56, ddx, fy + 1.44, 6.9, 0x2a2a3a);
        G.box(0.54, 0.72, 0.04, ddx, fy + 1.44, 6.62, dr ? 0xe04a3a : 0x3a9ae0);
        B.box(0.16, 0.2, 0.2, ddx, fy + 1.12, 6.72, 0xbfc9cf); B.box(0.3, 0.03, 0.22, ddx, fy + 1.02, 6.78, 0x9aa6ae);
        for (var cup = 0; cup < 3; cup++) B.cyl(0.045, 0.055, 0.32, ddx - 0.26, fy + 1.16, 6.78 - cup * 0.14, cup === 1 ? 0xf2d8a8 : 0xdfe6ea, 8);
      }
      // 糖果零食架 + POS 双屏
      B.box(1.7, 0.52, 0.34, -0.7, fy + 1.28, 6.88, 0xf2d8a8); B.box(1.76, 0.05, 0.38, -0.7, fy + 1.56, 6.88, 0x8a1f34);
      for (var cnd = 0; cnd < 10; cnd++) B.box(0.12, 0.2, 0.24, -1.4 + cnd * 0.155, fy + 1.66, 6.88, [0xff6a8a, 0xffd23f, 0x6af0ff, 0x7cff7a, 0xffa04d][cnd % 5]);
      B.box(0.5, 0.36, 0.08, 3.3, fy + 1.24, 6.72, 0x14141c); G.box(0.42, 0.28, 0.02, 3.3, fy + 1.24, 6.66, 0x35e0a0);
      B.box(0.06, 0.2, 0.06, 3.3, fy + 1.02, 6.72, 0x2a2a36); B.box(0.42, 0.3, 0.16, 3.3, fy + 0.94, 6.9, 0x2a2a36);
      R.clerk({ color: 0xd8b04a, hair: 'bun', hairColor: 0x2a1f1a, acc: 'ribbon', accColor: 0x8a1f34, name: '卖品员小千', scale: 1.05 }, 0.9, 7.75, 0, '卖品员');
      R.clerk({ color: 0xd8b04a, hair: 'bun', hairColor: 0x3a2333, acc: 'ribbon', accColor: 0x8a1f34, name: '卖品员小达', scale: 1.05 }, -1.8, 7.75, 0, '卖品员');
      // 检票闸机 ×3（中央通道）
      for (var gt2 = 0; gt2 < 3; gt2++) {
        var gxz = -1.5 + gt2 * 1.5, gz2 = 1.6;
        B.box(0.3, 1.0, 0.9, gxz, fy + 0.5, gz2, 0x2a2a36);
        B.box(0.34, 0.08, 0.94, gxz, fy + 1.04, gz2, 0xd8b04a);
        G.box(0.04, 0.2, 0.5, gxz + 0.16, fy + 1.18, gz2 - 0.1, 0x35e0a0);
        B.box(0.04, 0.44, 0.2, gxz + 0.15, fy + 0.72, gz2 + 0.3, 0x35a0e0);
        G.box(0.02, 0.1, 0.12, gxz + 0.17, fy + 0.76, gz2 + 0.3, 0x9fe8ff);
        B.box(0.06, 0.5, 0.7, gxz + 0.24, fy + 0.72, gz2 - 0.05, GL ? 0xbfe8ff : 0xbfe8ff, 0, 0);
        R.sign('检票口 ' + (gt2 + 1), gxz, 1.5, gz2 - 0.3, 0, 0.8, 0.22, { bg: '#1c0c16', fg: '#ffe08a', size: 32, tw: 192, th: 56 });
        R.bar(gxz, gz2, 0.36, 0.95, 1.05, 'mall_prop');
      }
      R.clerk({ color: 0x8a1f34, hair: 'ponytail', hairColor: 0x2a1f1a, acc: 'cap', accColor: 0x24101c, name: '检票员小影', scale: 1.06 }, 2.9, 1.5, Math.PI, '检票员');
      R.talk('gate', 2.9, 2.6, '把票递给检票员', '检票员小影接过票，“啪”地打了个孔：“1 号厅直走左转，2 号厅右转，祝您观影愉快！”');
      R.talk('poster', w / 2 - 1.4, 2.0, '看今日海报', '海报灯箱一张比一张亮：《方岛奇遇记》《风之旅人》《廿七的奇妙冒险》……今晚排得满满当当。');
      R.talk('pick', -w / 2 + 1.6, 5.6, '在取票机取票', '取票机“吱”地吐出一张热乎乎的票，上面印着：千达影城 · 今日场次。');
      R.shop('mall_cinema', 1.0, 5.4, '买爆米花套餐 · 电影票', '欢迎光临千达影城！爆米花刚出锅，大桶焦糖味的最受欢迎，电影票检票口在里边～', '卖品员小千');
      // 卡座休息区（左后）：3 组沙发卡座 + 茶几 + 绿植
      for (var bt = 0; bt < 3; bt++) {
        var bx3 = -13.5 + bt * 4.4, bz3 = -5.4;
        R.sofa(bx3, bz3 - 1.3, 3.0, 0, 0x8a2032); R.sofa(bx3, bz3 + 1.3, 3.0, Math.PI, 0x8a2032);
        R.table(bx3, bz3, 1.8, 0.8, 0.46, 0x24101c, 0xd8b04a, 0);
        for (var cu = 0; cu < 3; cu++) B.cyl(0.045, 0.04, 0.14, bx3 - 0.5 + cu * 0.5, fy + 0.55, bz3 + 0.1, cu % 2 ? 0xf2d8a8 : 0xc92a3a, 8);
        R.plant(bx3 - 2.1, bz3 - 0.9, 1.1);
      }
      // 中庭吊灯（金色环 + 散发暖光球）
      B.cyl(1.8, 1.8, 0.1, 0, fy + 4.4, 0, 0x2a1c2e, 20);
      G.cyl(1.7, 1.7, 0.08, 0, fy + 4.32, 0, 0xffe6a8, 20);
      for (var cl2 = 0; cl2 < 10; cl2++) { var ca = cl2 / 10 * Math.PI * 2; B.sph(0.16, Math.cos(ca) * 1.45, fy + 4.05 - (cl2 % 2) * 0.28, Math.sin(ca) * 1.45, 0xfff2c8, 1); B.cyl(0.03, 0.03, 0.5, Math.cos(ca) * 1.45, fy + 4.2, Math.sin(ca) * 1.45, 0xd8b04a, 5); }
      B.cyl(0.2, 0.24, 0.06, 0, fy + 4.54, 0, 0xd8b04a, 12);
      // 今日排片立牌（入口右侧）
      (function () {
        var sx5 = 5.6, sz5 = 4.2;
        B.cyl(0.28, 0.3, 0.08, sx5, fy + 0.04, sz5, 0x24101c, 14); B.cyl(0.05, 0.05, 1.4, sx5, fy + 0.74, sz5, 0xd8b04a, 8);
        B.box(1.5, 1.1, 0.1, sx5, fy + 1.66, sz5, 0x2a0e1c);
        R.sign('今日排片', sx5, 1.98, sz5 + 0.057, 0, 1.4, 0.25, { bg: '#2a0e1c', fg: '#ffe08a', size: 36, tw: 256, th: 56 });
        R.sign('1号厅 方岛奇遇记 14:30 · 2号厅 风之旅人 15:00 · 1号厅 廿七的奇妙冒险 16:10', sx5, 1.6, sz5 + 0.057, 0, 1.42, 0.72, { bg: '#3a1426', fg: '#fff0d0', size: 22, tw: 640, th: 96 });
        R.bar(sx5, sz5, 1.55, 0.24, 1.8, 'mall_prop');
        R.talk('sched', sx5 - 1.1, sz5 + 0.3, '查看今日排片', '《方岛奇遇记》14:30 与 16:10，《风之旅人》15:00，《廿七的奇妙冒险》16:10——每场都还剩不少好座位。');
      })();
      // 绿植点缀
      R.plant(-w / 2 + 1.2, -w / 2 + 1.2, 1.3); R.plant(w / 2 - 1.2, -w / 2 + 1.2, 1.3);
      R.plant(-5.2, 3.5, 1.2); R.plant(10.5, -7.0, 1.2);
      R.sign('千达影城 · 欢迎光临', 0, 3.1, zf - 0.2, Math.PI, 5.6, 0.6, { bg: '#2a0e1c', fg: '#ffe08a', size: 52 });
    },
    // ---------- 花艺生活馆（1F 西侧大店，14.8×12.5） ----------
    flower: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      var FC = [0xf06292, 0xe53935, 0xffd54f, 0xfff8f0, 0xba68c8, 0xff8a65, 0xffb3c1, 0x81c784, 0x64b5f6];
      // 原木地板 + 板缝
      R.dB.box(w - 0.5, 0.02, d - 0.5, 0, fy + 0.012, 0, 0xe3d0b0);
      for (var pz = -5; pz <= 5; pz++) R.dB.box(w - 0.5, 0.012, 0.025, 0, fy + 0.024, pz * 1.05, 0xcfb994);
      // 入口迎宾花环拱门（贴地不挡路）
      for (var ga = 0; ga <= 10; ga++) {
        var aa = ga / 10 * Math.PI;
        var gx = -5.9 + Math.cos(aa) * 1.42, gy = fy + Math.sin(aa) * 2.35 + 0.02;
        R.dB.sph(0.17, gx, gy + 0.06, zf - 0.55, 0x3f8a48, 1, 1, 1);
        if (ga % 2 === 0) R.dB.sph(0.12, gx * 1.03, gy + 0.2, zf - 0.5, FC[ga % FC.length], 1, 1, 1);
      }
      R.dB.cyl(0.05, 0.06, 2.35, -5.9 - 1.42, fy + 1.175, zf - 0.55, 0x6b5236, 8);
      R.dB.cyl(0.05, 0.06, 2.35, -5.9 + 1.42, fy + 1.175, zf - 0.55, 0x6b5236, 8);
      // 后墙绿底招牌区
      R.dB.box(7.0, 1.55, 0.1, 0, fy + 3.0, zb + 0.22, 0x24563a);
      R.dB.box(7.15, 0.09, 0.14, 0, fy + 3.8, zb + 0.24, 0xd9b56a);
      R.dB.box(7.15, 0.09, 0.14, 0, fy + 2.22, zb + 0.24, 0xd9b56a);
      R.sign('花艺生活馆 · FLOWERS & PLANTS', 0, 3.04, zb + 0.3, 0, 5.8, 0.74, { bg: '#24563a', fg: '#eaffd9', size: 52 });
      R.sign('鲜花 · 绿植 · 花束定制 · 开业花篮', 0, 2.5, zb + 0.3, 0, 4.6, 0.36, { bg: '#2f6b45', fg: '#f6ffe8', size: 34 });
      // 后墙两侧：花瓶与园艺用品层架
      R.shelfX(-5.9, -1.7, zb + 0.46, 2.1, [0xe8e0d0, 0xa8d8e8, 0xf2b8c8, 0xc8e6c0, 0xffe08a, 0xd8c0e8], 1, 4);
      R.shelfX(1.7, 5.9, zb + 0.46, 2.1, [0xf2b8c8, 0xc8e6c0, 0xffe08a, 0xa8d8e8, 0xe8e0d0, 0xf0c8a8], 1, 4);
      // 桶装鲜花台（左墙三层阶梯木架）
      function bucket(lx, lz, cols, n, s) {
        s = s || 1;
        R.dB.cyl(0.24 * s, 0.2 * s, 0.42 * s, lx, fy + 0.21 * s, lz, 0xb8c2c8, 10);
        R.dB.cyl(0.255 * s, 0.255 * s, 0.05 * s, lx, fy + 0.41 * s, lz, 0x98a4ac, 10);
        for (var i = 0; i < n; i++) {
          var a = i / n * Math.PI * 2 + lx * 1.7 + lz;
          var rr = 0.105 * s, fx = lx + Math.cos(a) * rr, fz = lz + Math.sin(a) * rr;
          var hh = 0.5 * s + (i % 2) * 0.1 * s;
          R.dB.cyl(0.018, 0.022, hh, fx, fy + 0.42 * s + hh / 2, fz, 0x4f9a52, 5);
          R.dB.sph(0.1 * s, fx, fy + 0.44 * s + hh, fz, cols[(i + Math.floor(lx * 3)) % cols.length], 0.9, 1, 1);
        }
      }
      for (var lv = 0; lv < 3; lv++) {
        var tx = -6.35 + lv * 0.62, th = 0.42 + lv * 0.34;
        R.dB.box(0.62, 0.07, 6.6, tx, fy + th, -1.4, 0xc9a878);
        R.dB.box(0.06, th, 0.06, tx - 0.24, fy + th / 2, -4.5, 0x8a6a45);
        R.dB.box(0.06, th, 0.06, tx - 0.24, fy + th / 2, 1.7, 0x8a6a45);
        R.dB.box(0.06, th, 0.06, tx + 0.24, fy + th / 2, -4.5, 0x8a6a45);
        R.dB.box(0.06, th, 0.06, tx + 0.24, fy + th / 2, 1.7, 0x8a6a45);
        for (var bi = 0; bi < 7; bi++) {
          var bz = -4.3 + bi * 0.95, bc = FC[(bi + lv * 2) % FC.length];
          bucket(tx, bz, [bc, FC[(bi + 3) % FC.length], FC[(bi + 5) % FC.length]], 4, 0.86);
          R.dB.cyl(0.24 * 0.86, 0.2 * 0.86, 0.3, tx, fy + th + 0.19, bz, 0xb8c2c8, 10);
        }
      }
      R.bar(-6.25, -1.4, 1.5, 6.6, 1.6, 'mall_rack');
      // 右墙：观叶绿植 + 多肉盆栽架
      R.shelfZ(-4.6, 0.5, w / 2 - 0.55, 2.05, [0x4f9a52, 0x62b062, 0x3f8a48, 0x8bc978, 0xd9c48a, 0xc48a5a], -1, 4);
      for (var pot = 0; pot < 5; pot++) {
        var ppz = -4.4 + pot * 1.12, ppx = w / 2 - 1.25;
        var pcol = [0x4f9a52, 0x62b062, 0x3f8a48, 0x7fc97a, 0x56a85a][pot];
        R.dB.cyl(0.3, 0.24, 0.5, ppx, fy + 0.25, ppz, [0xb98b62, 0xe8e0d0, 0xc97a5a][pot % 3], 10);
        R.dB.cyl(0.05, 0.06, 1.3 + (pot % 2) * 0.5, ppx, fy + 1.1 + (pot % 2) * 0.25, ppz, 0x6b5236, 6);
        for (var lf = 0; lf < 5; lf++) {
          var la = lf * 1.26 + pot;
          R.dB.sph(0.32, ppx + Math.cos(la) * 0.3, fy + 1.6 + (pot % 2) * 0.45 + (lf % 2) * 0.28, ppz + Math.sin(la) * 0.3, pcol, 0.7, 1.1, 1.0);
        }
        R.bar(ppx, ppz, 0.66, 0.66, 1.2, 'mall_prop');
      }
      // 天花板吊挂绿植
      for (var hp = 0; hp < 5; hp++) {
        var hpx = -3.4 + hp * 1.7, hpz = -0.4 + (hp % 2) * 2.4 - 1.0, hpz2 = hp % 2 ? 2.2 : -2.6;
        R.dB.cyl(0.015, 0.015, 0.62, hpx, fy + 3.92, hpz2, 0x8a949c, 5);
        R.dB.cyl(0.22, 0.16, 0.26, hpx, fy + 3.5, hpz2, [0xd9a06a, 0xe8e0d0, 0xc97a5a][hp % 3], 10);
        R.dB.sph(0.26, hpx, fy + 3.66, hpz2, 0x4f9a52, 0.8, 1, 1);
        R.dB.sph(0.17, hpx + 0.2, fy + 3.34, hpz2 + 0.08, 0x62b062, 1.25, 0.8, 0.8);
        R.dB.sph(0.15, hpx - 0.18, fy + 3.3, hpz2 - 0.06, 0x3f8a48, 1.3, 0.8, 0.8);
      }
      // 中央玄关圆桌：花瓶花束
      R.table(-1.9, 0.3, 1.3, 1.3, 0.76, 0xf4ead6, 0x9a7a55, false);
      var VS = [[0xf06292, 0xfff8f0, 0xffb3c1], [0xffd54f, 0xff8a65, 0xfff8f0], [0xba68c8, 0xf06292, 0xe8e0f8]];
      for (var v = 0; v < 3; v++) {
        var vx = -2.22 + v * 0.32, vz = 0.3 + (v % 2 ? 0.18 : -0.14);
        R.dB.cyl(0.075, 0.1, 0.3, vx, fy + 0.91, vz, [0xa8d8e8, 0xe8e0d0, 0xf2c8d8][v], 10);
        for (var fl = 0; fl < 5; fl++) {
          var fa = fl * 1.256 + v;
          R.dB.cyl(0.014, 0.016, 0.34, vx + Math.cos(fa) * 0.05, fy + 1.2, vz + Math.sin(fa) * 0.05, 0x4f9a52, 5);
          R.dB.sph(0.085, vx + Math.cos(fa) * 0.14, fy + 1.38 + (fl % 2) * 0.07, vz + Math.sin(fa) * 0.14, VS[v][fl % 3], 1, 1, 1);
        }
      }
      // 右侧包装台 + 收银 + 花艺师
      R.counterX(2.3, 5.5, 2.55, 1.02, 0x8d6a48, 0xf4e6cc, 0.62);
      for (var rp = 0; rp < 5; rp++) {
        var rc = [0xf08bb8, 0xffd66b, 0x9fd8ef, 0x8ac75a, 0xf4f0e6][rp];
        R.dB.cyl(0.055, 0.055, 0.78, 2.62 + rp * 0.16, fy + 1.41, 2.42, rc, 8);
      }
      R.dB.box(0.46, 0.34, 0.36, 4.95, fy + 1.19, 2.55, 0x3f4a55);
      R.dG.box(0.34, 0.2, 0.03, 4.95, fy + 1.26, 2.37, 0x7fe4ff);
      R.dB.box(0.5, 0.06, 0.3, 3.6, fy + 1.08, 2.45, 0xfff8f0);
      R.dB.sph(0.11, 3.5, fy + 1.15, 2.45, 0xf06292, 1, 1, 1); R.dB.sph(0.1, 3.72, fy + 1.15, 2.45, 0xfff8f0, 1, 1, 1);
      R.clerk({ color: 0x6fbf8a, hair: 'bun', hairColor: 0x4a3423, acc: 'hairpin_yellow', accColor: 0xffd23f, name: '花艺师', scale: 1.06 }, 3.9, 3.32, Math.PI, '花艺师');
      R.shop('mall_flower', 3.9, 1.65, '买花 · 花束 / 绿植 / 花瓶', '欢迎光临花艺生活馆！玫瑰、向日葵、郁金香今早刚到，也可以现包一束花。', '花艺师');
      // 入口特价花车 + 今日花讯
      R.box(-4.0, 3.4, 1.5, 0.72, 0.9, 0xc9a878, 'mall_table');
      R.dB.box(1.56, 0.06, 0.96, -4.0, fy + 0.75, 3.4, 0xf4ead6);
      for (var fc = 0; fc < 6; fc++) {
        var fcx = -4.5 + fc * 0.2, fcz = 3.16 + (fc % 3) * 0.2;
        R.dB.cyl(0.05, 0.06, 0.22, fcx, fy + 0.87, fcz, [0xa8d8e8, 0xe8e0d0, 0xf2c8d8][fc % 3], 8);
        R.dB.cyl(0.012, 0.014, 0.24, fcx, fy + 1.08, fcz, 0x4f9a52, 5);
        R.dB.sph(0.075, fcx, fy + 1.22, fcz, FC[(fc * 2) % FC.length], 1, 1, 1);
      }
      R.sign('今日花讯 · 玫瑰 6元/支 · 向日葵 8元/支 · 郁金香 10元/支', -4.0, 1.52, 3.52, 0, 1.9, 0.32, { bg: '#2f6b45', fg: '#f6ffe8', size: 30 });
      R.talk('bloom', -1.9, 1.45, '闻闻花香', '满屋子的花香。玫瑰代表热烈的爱，向日葵是“沉默的爱”，郁金香是“博爱”。');
      R.plant(-6.5, 5.3, 1.5); R.plant(6.5, 5.4, 1.4);
    },
    // ---------- 洗手间（每层北侧小房，4.3×5.2） ----------
    toilet: function (R, fy) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      // 瓷砖地 + 网格缝
      R.dB.box(w - 0.4, 0.02, d - 0.4, 0, fy + 0.012, 0, 0xe6eef1);
      for (var gx = -1; gx <= 1; gx++) R.dB.box(0.02, 0.012, d - 0.4, gx * 1.1, fy + 0.024, 0, 0xc4d6de);
      for (var gz = -2; gz <= 2; gz++) R.dB.box(w - 0.4, 0.012, 0.02, 0, fy + 0.024, gz * 1.0, 0xc4d6de);
      // 墙裙 + 腰线（浅蓝瓷砖墙）
      R.dB.box(w - 0.4, 1.3, 0.05, 0, fy + 0.65, zb + 0.1, 0xd2e6ee);
      R.dB.box(w - 0.4, 0.07, 0.07, 0, fy + 1.33, zb + 0.1, 0x6fa8c8);
      R.dB.box(0.05, 1.3, d - 0.4, -w / 2 + 0.13, fy + 0.65, 0, 0xd2e6ee);
      R.dB.box(0.05, 1.3, d - 0.4, w / 2 - 0.13, fy + 0.65, 0, 0xd2e6ee);
      // 后墙招牌
      R.sign('洗手间 · TOILETS', 0, 3.05, zb + 0.18, 0, 2.9, 0.6, { bg: '#1f5f7a', fg: '#eaf8ff', size: 50 });
      R.dB.box(0.5, 0.5, 0.04, -1.55, fy + 3.05, zb + 0.14, 0xffffff);
      R.dB.cyl(0.14, 0.14, 0.05, -1.55, fy + 3.05, zb + 0.18, 0x2f6f8f, 12);
      R.dB.box(0.07, 0.26, 0.06, -1.55, fy + 3.05, zb + 0.2, 0xffffff);
      R.dB.box(0.22, 0.07, 0.06, -1.49, fy + 2.98, zb + 0.2, 0xffffff);
      // 洗手台（后墙前）：台面 + 两个洗手盆 + 镜子
      R.counterX(-1.35, 1.35, zb + 0.92, 0.84, 0xe8f0f4, 0xfafdfe, 0.56);
      for (var bs = -1; bs <= 1; bs += 2) {
        R.dB.cyl(0.22, 0.17, 0.1, bs * 0.62, fy + 0.87, zb + 0.92, 0xffffff, 14);
        R.dB.cyl(0.18, 0.2, 0.02, bs * 0.62, fy + 0.94, zb + 0.92, 0xbfe2ef, 14);
        R.dB.cyl(0.025, 0.03, 0.2, bs * 0.62, fy + 1.0, zb + 0.7, 0xcfd8de, 8);
        R.dB.box(0.05, 0.04, 0.14, bs * 0.62, fy + 1.1, zb + 0.76, 0xcfd8de);
      }
      R.dB.box(2.5, 1.06, 0.06, 0, fy + 1.86, zb + 0.14, 0xa9c6d4);
      R.dGlass.box(2.34, 0.92, 0.03, 0, fy + 1.86, zb + 0.17, 0xdff4fc);
      R.dB.box(1.5, 0.06, 0.08, 0, fy + 2.42, zb + 0.19, 0xfff4d6);
      R.dB.box(0.3, 0.36, 0.12, 1.65, fy + 0.99, zb + 0.92, 0xf4f0e8);
      R.dB.cyl(0.045, 0.05, 0.14, 1.65, fy + 1.1, zb + 0.84, 0x9fd0e8, 8);
      R.dB.box(0.22, 0.26, 0.11, -1.62, fy + 0.94, zb + 0.92, 0xd8e6ec);
      // 右侧小便池 ×3
      for (var ur = 0; ur < 3; ur++) {
        var uz = -1.3 + ur * 1.0, ux = w / 2 - 0.42;
        R.dB.box(0.34, 0.62, 0.44, ux + 0.06, fy + 0.86, uz, 0xffffff);
        R.dB.cyl(0.2, 0.13, 0.34, ux - 0.04, fy + 0.86, uz, 0xf6fbfd, 12);
        R.dB.cyl(0.14, 0.14, 0.02, ux - 0.04, fy + 0.96, uz, 0xc9e4ef, 12);
        R.dB.box(0.05, 0.1, 0.1, ux - 0.02, fy + 1.26, uz, 0xcfd8de);
        R.bar(ux, uz, 0.42, 0.46, 1.0, 'mall_prop');
      }
      // 右墙干手器 + 纸巾盒 + 垃圾桶
      R.dB.box(0.26, 0.42, 0.34, w / 2 - 0.32, fy + 1.42, 1.95, 0xe8eef2);
      R.dB.box(0.04, 0.18, 0.22, w / 2 - 0.46, fy + 1.38, 1.95, 0x6f7a82);
      R.dG.box(0.02, 0.05, 0.14, w / 2 - 0.47, fy + 1.42, 1.95, 0x7fe4ff);
      R.dB.box(0.2, 0.14, 0.28, w / 2 - 0.3, fy + 1.18, 1.45, 0xf4f0e8);
      R.dB.cyl(0.2, 0.17, 0.56, w / 2 - 0.55, fy + 0.28, 2.0, 0xb9c8d0, 12);
      R.bar(w / 2 - 0.55, 2.0, 0.42, 0.42, 0.6, 'mall_prop');
      // 左侧隔间 ×2（隔板 + 半开门 + 马桶 + 纸巾架）
      for (var st = 0; st < 2; st++) {
        var sz0 = st === 0 ? -0.95 : 0.25, sz1 = sz0 + 1.05, scz = (sz0 + sz1) / 2;
        var px0 = -w / 2 + 0.16, px1 = -w / 2 + 1.12;
        // 侧隔板
        R.dB.box(px1 - px0, 2.1, 0.06, (px0 + px1) / 2, fy + 1.05, sz0 - 0.03, 0x9fc0d0);
        R.dB.box(px1 - px0, 2.1, 0.06, (px0 + px1) / 2, fy + 1.05, sz1 + 0.03, 0x9fc0d0);
        R.bar((px0 + px1) / 2, sz0 - 0.03, px1 - px0, 0.1, 2.1, 'mall_wall');
        R.bar((px0 + px1) / 2, sz1 + 0.03, px1 - px0, 0.1, 2.1, 'mall_wall');
        // 门框 + 半开的门（朝走廊斜开一点）
        R.dB.box(0.06, 2.1, 0.1, px1, fy + 1.05, sz0 + 0.02, 0x7fa6b8);
        R.dB.box(0.06, 2.1, 0.1, px1, fy + 1.05, sz1 - 0.02, 0x7fa6b8);
        R.dB.box(0.05, 2.0, 0.92, px1 + 0.12, fy + 1.02, scz, 0x6fa8b8, 0, 0.55);
        // 门锁指示牌（绿=空 / 红=有人）
        R.dB.box(0.05, 0.16, 0.1, px1 + 0.05, fy + 1.55, sz1 - 0.2, st === 0 ? 0x4caf50 : 0xe2574c);
        // 马桶
        var ttx = -w / 2 + 0.55;
        R.dB.box(0.34, 0.62, 0.2, ttx - 0.22, fy + 0.62, scz, 0xf6fbfd);
        R.dB.box(0.36, 0.06, 0.22, ttx - 0.22, fy + 0.95, scz, 0xffffff);
        R.dB.cyl(0.2, 0.15, 0.36, ttx + 0.04, fy + 0.2, scz, 0xffffff, 12);
        R.dB.cyl(0.23, 0.2, 0.07, ttx + 0.04, fy + 0.42, scz, 0xf2f8fa, 12);
        R.dB.cyl(0.15, 0.15, 0.02, ttx + 0.04, fy + 0.47, scz, 0xd6ebf2, 12);
        // 纸巾架 + 衣物钩
        R.dB.box(0.1, 0.12, 0.16, ttx - 0.24, fy + 0.82, scz + 0.34, 0xc8d4da);
        R.dB.box(0.04, 0.06, 0.06, px0 + 0.08, fy + 1.62, sz1 - 0.12, 0xb0bcc4);
        R.bar(ttx, scz, 0.5, 0.5, 0.5, 'mall_prop');
      }
      // 隔间外：拖把桶 + 「清洁中」牌 + 绿萝
      R.dB.cyl(0.17, 0.14, 0.34, -1.58, fy + 0.17, 1.95, 0xf2c14e, 12);
      R.dB.cyl(0.025, 0.025, 1.1, -1.52, fy + 0.72, 1.92, 0xc9a878, 6);
      R.sign('清洁中 · 小心地滑', -1.55, 1.12, 2.32, 0, 0.9, 0.22, { bg: '#ffd23f', fg: '#5a3a00', size: 36 });
      R.dB.cyl(0.2, 0.24, 0.3, 1.62, fy + 0.15, 2.28, 0xf4f0e8, 10);
      R.dB.sph(0.2, 1.62, fy + 0.42, 2.28, 0x4f9a52, 0.8, 1, 1);
      R.dB.sph(0.13, 1.46, fy + 0.34, 2.24, 0x62b062, 1.2, 0.8, 0.8);
      R.talk('wash', 0, -0.2, '洗个手', '感应水龙头哗啦啦出水，洗手液是淡淡的柠檬味，边上还有烘手机。');
    },
// ---------- 海中捞火锅（3F 西翼大店 36×20：等位区 / 明档厨房 / 小料台 / 方桌四宫格 / 捞面表演 / 收银迎宾） ----------
    hotpot: function (R, fy, r) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      var B = R.dB, G = R.dG, GL = R.dGlass;
      // 地面：深红棕地砖 + 暗金缝线
      B.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0x552a21);
      for (var gx = -8; gx <= 8; gx++) B.box(0.03, 0.012, d - 0.7, gx * 2.1, fy + 0.024, 0, 0x6b382c);
      for (var gz = -4; gz <= 4; gz++) B.box(w - 0.7, 0.012, 0.03, 0, fy + 0.024, gz * 2.2, 0x6b382c);
      // 后墙：暗红木饰面 + 金色腰线 + 大字招牌
      B.box(w - 0.8, 3.72, 0.16, 0, fy + 1.95, zb + 0.2, 0x6b1d18);
      B.box(w - 0.8, 0.09, 0.2, 0, fy + 3.76, zb + 0.22, 0xd9a441);
      B.box(w - 0.8, 0.09, 0.2, 0, fy + 2.28, zb + 0.22, 0xd9a441);
      R.sign('海中捞火锅 · HAIDILAO HOTPOT', 2, 3.26, zb + 0.33, 0, 12.5, 1.0, { bg: '#7a1a14', fg: '#ffe6b0', size: 66, tw: 1024, th: 96 });
      R.sign('番茄锅 · 牛油麻辣 · 菌汤三拼 · 师傅现场捞面 · 24 小时营业', 2, 2.6, zb + 0.33, 0, 10.4, 0.44, { bg: '#8f2620', fg: '#ffe9c8', size: 36 });
      // ---- 明档厨房（后墙左段 x -14..-3.4）----
      R.sign('明档厨房 · 鲜切现涮', -8.7, 2.02, zb + 0.33, 0, 3.8, 0.5, { bg: '#4a120e', fg: '#ffe6b0', size: 44 });
      B.box(10.6, 0.06, 0.04, -8.7, fy + 2.42, zb + 0.34, 0xffe0a0);
      G.box(10.2, 0.5, 0.03, -8.7, fy + 3.08, zb + 0.35, 0xff8a3a);
      R.counterX(-13.9, -3.5, zb + 1.2, 0.98, 0xbfc9cf, 0xe6eef2, 0.74);
      for (var p = 0; p < 4; p++) {
        var px = -12.6 + p * 2.45;
        B.cyl(0.42, 0.34, 0.4, px, fy + 1.2, zb + 1.2, 0x8a949c, 14);
        B.cyl(0.46, 0.46, 0.06, px, fy + 1.43, zb + 1.2, 0x6a747c, 14);
        B.cyl(0.3, 0.3, 0.04, px, fy + 1.465, zb + 1.2, [0xd8572a, 0xc9a26a, 0xc9402a, 0x8a5a34][p], 12);
        B.cyl(0.035, 0.035, 0.55, px + 0.3, fy + 1.52, zb + 1.2, 0x9a7a54, 6);
        G.box(0.5, 0.05, 0.02, px, fy + 1.05, zb + 1.58, 0xff8a3a);
        // 肉卷 / 毛肚 / 菜篮备菜盘
        var tray = [[0xd85a5a, 0xf7c6c0], [0x3a2a22, 0x5a4034], [0x5a9a3a, 0x7fc45a], [0xf2ead0, 0xe8dcc0]][p];
        B.cyl(0.3, 0.26, 0.05, px - 0.02, fy + 1.0, zb + 1.62, 0xf8f6f0, 12);
        B.cyl(0.24, 0.24, 0.045, px - 0.02, fy + 1.03, zb + 1.62, tray[0], 10);
        for (var sl = 0; sl < 4; sl++) B.box(0.3, 0.02, 0.07, px - 0.02, fy + 1.06 + sl * 0.012, zb + 1.56 + sl * 0.04, tray[1]);
      }
      // 考据：小方趣生活2 第98章 火锅肉卷山 / 海鲜冰船 / DIY 饮料桶（按楼层裁决作 3F 明档取餐台一侧陈列，不新增碰撞）
      // 肉卷山：三圈肉卷堆叠成小山（明档台左端）
      B.cyl(0.34, 0.3, 0.08, -12.9, fy + 1.04, zb + 1.62, 0xf8f6f0, 12);
      for (var rv = 0; rv < 3; rv++) for (var rc = 0; rc < 5 - rv; rc++) B.cyl(0.1, 0.09, 0.05, -12.9 + (rc - (4 - rv) / 2) * 0.16, fy + 1.1 + rv * 0.05, zb + 1.62, [0xd8576a, 0xf7c6c0][rv % 2], 8);
      // 海鲜冰船：长条冰盘 + 虾/鱼丸/贝类
      B.box(1.7, 0.08, 0.5, -9.3, fy + 1.02, zb + 1.62, 0xdfeef6);
      for (var sc = 0; sc < 6; sc++) B.sph(0.09, -9.95 + sc * 0.26, fy + 1.1, zb + 1.62 + (sc % 2) * 0.12, [0xff8a4a, 0xf2f0e0, 0xd87a4a, 0xfff2ee][sc % 4], 1, 1.3, 1);
      // DIY 饮料桶：三只透明桶（酸梅汤/豆浆/汽水）+ 龙头
      for (var db = 0; db < 3; db++) {
        var dbx = -5.4 + db * 0.95;
        B.cyl(0.2, 0.18, 0.62, dbx, fy + 1.32, zb + 1.62, 0xe0f4fb, 12);
        B.cyl(0.16, 0.16, 0.4, dbx, fy + 1.2, zb + 1.62, [0xc94a2a, 0xe8c07a, 0x5ab0d8][db], 10);
        B.box(0.06, 0.12, 0.06, dbx + 0.18, fy + 1.12, zb + 1.62, 0xbfc9cf);
      }
      R.clerk({ color: 0xf2f2ee, hair: 'short', hairColor: 0x222222, acc: 'cap', accColor: 0xffffff, name: '主厨阿捞', scale: 1.12 }, -8.0, zb + 2.28, 0, '主厨阿捞');
      // 挂勺 / 漏勺架
      B.box(3.2, 0.08, 0.1, -8.4, fy + 2.72, zb + 0.44, 0x9aa4ab);
      for (var ld = 0; ld < 6; ld++) { B.cyl(0.015, 0.015, 0.62, -9.7 + ld * 0.52, fy + 2.4, zb + 0.5, 0xbfc9cf, 5); B.cyl(0.11, 0.08, 0.06, -9.7 + ld * 0.52, fy + 2.08, zb + 0.5, 0x9fb0ba, 8); }
      // ---- 小料台（后墙中段 x -2..8.6）----
      R.sign('小料台 · 自选 12 种调料', 3.3, 2.02, zb + 0.33, 0, 5.2, 0.5, { bg: '#4a120e', fg: '#ffe6b0', size: 44 });
      R.counterX(-2.2, 8.8, zb + 1.2, 0.96, 0x8a5a3a, 0xfaf2e2, 0.76);
      var SC2 = [0xd9b06a, 0x8a4a2a, 0x5a8a3a, 0xe85a3a, 0xf2ead0, 0x3a2a22, 0xc9d8a0, 0xd85a6a, 0xe8c07a, 0x7a4a2a, 0xf2d8a0, 0x9a3a2a];
      for (var s2 = 0; s2 < 12; s2++) {
        var sx2 = -1.6 + s2 * 0.88;
        B.cyl(0.17, 0.13, 0.12, sx2, fy + 1.06, zb + 1.2, 0xf8f6f0, 12);
        B.cyl(0.13, 0.13, 0.02, sx2, fy + 1.13, zb + 1.2, SC2[s2], 12);
        B.box(0.05, 0.03, 0.36, sx2 + 0.15, fy + 1.1, zb + 1.06, 0xc9a26a);
      }
      // 防飞沫玻璃 + 果盘 / 小食碟 / 碗摞
      GL.box(10.6, 0.44, 0.04, 3.3, fy + 1.42, zb + 1.56, 0xdff3fb);
      B.box(10.7, 0.05, 0.08, 3.3, fy + 1.68, zb + 1.56, 0xbfc9cf);
      for (var fw = 0; fw < 3; fw++) {
        B.cyl(0.26, 0.22, 0.08, 6.8 + fw * 0.62, fy + 1.05, zb + 1.2, 0xf8f6f0, 12);
        for (var fc = 0; fc < 6; fc++) B.sph(0.09, 6.8 + fw * 0.62 + Math.cos(fc * 1.05) * 0.13, fy + 1.13, zb + 1.2 + Math.sin(fc * 1.05) * 0.13, [0xf08a5a, 0x7fc45a, 0xf2c84a, 0xd84a3a][(fw + fc) % 4], 1);
      }
      for (var bw = 0; bw < 3; bw++) for (var bl = 0; bl < 6; bl++) B.cyl(0.1, 0.075, 0.05, -1.9, fy + 1.07 + bl * 0.045, zb + 1.05 + bw * 0.22, 0xf8f6f0, 10);
      R.clerk({ color: 0xd84a3a, hair: 'bun', hairColor: 0x2a1a14, acc: 'cap', accColor: 0xfff2e0, name: '小料台阿姨', scale: 1.04 }, 2.2, zb + 2.28, 0, '小料台阿姨');
      // ---- 饮料 / 酸梅汤冰柜（后墙右段 x 9.6..15.6）----
      R.sign('酸梅汤 · 豆浆 · 小零食 自取', 12.4, 2.02, zb + 0.33, 0, 4.0, 0.42, { bg: '#4a120e', fg: '#ffe6b0', size: 38 });
      for (var fr = 0; fr < 2; fr++) {
        var fx = 11.2 + fr * 1.6;
        B.box(1.5, 2.1, 0.74, fx, fy + 1.05, zb + 0.66, 0x9fb4c0);
        GL.box(1.34, 1.5, 0.06, fx, fy + 1.24, zb + 1.05, 0xe0f4fb);
        for (var lv = 0; lv < 3; lv++) for (var b2 = 0; b2 < 4; b2++) bgBottle(B, fx - 0.45 + b2 * 0.3, fy + 0.52 + lv * 0.5, zb + 1.0, PAL_DRINK[(lv + b2 + fr) % PAL_DRINK.length], 0.85);
        B.box(0.05, 0.5, 0.05, fx + 0.62, fy + 1.24, zb + 1.09, 0xdfe6ea);
        R.bar(fx, zb + 0.66, 1.56, 0.8, 2.1, 'mall_shelf');
      }
      B.box(0.6, 0.5, 0.36, 12.4, fy + 1.1, zb + 0.62, 0xd9a441); B.cyl(0.2, 0.16, 0.4, 12.4, fy + 1.5, zb + 0.62, 0x8a3a2a, 12);
      // ---- 餐桌区：方桌 + 四宫格锅底 + 菜品盘 + 方凳 ----
      var TCOL = [0x8a4a2c, 0x6a3a24, 0x7a3f28];
      var colsX = [-8.7, -5.7, -2.7, 2.7, 5.7, 8.7, 11.7, 14.6];
      var rowsZ = [-6.7, -3.9, -1.1, 1.7];
      var pls = [[-0.42, -0.28, 0xd85a5a, 0xe86a6a], [0.4, -0.3, 0x3a2a22, 0x2a1c16], [0.44, 0.28, 0xf2b6b0, 0xf7c6c0], [-0.4, 0.3, 0x5a9a3a, 0x6fbf5a]];
      var STS = [[-0.95, 0], [0.95, 0], [0, -0.95], [0, 0.95]];
      for (var ci = 0; ci < colsX.length; ci++) for (var ri = 0; ri < rowsZ.length; ri++) {
        var tx = colsX[ci], tz = rowsZ[ri];
        if (ci === 1 && ri === 0) continue; // 通往明档的走道口
        if (ci >= 5 && ri === 3) continue; // 右侧留给表演台
        var tcol = TCOL[(ci + ri) % TCOL.length];
        B.box(1.16, 0.08, 1.16, tx, fy + 0.76, tz, tcol);
        B.box(0.14, 0.72, 0.14, tx, fy + 0.37, tz, 0x4a2a1a);
        B.box(0.5, 0.06, 0.5, tx, fy + 0.03, tz, 0x3a2216);
        R.bar(tx, tz, 1.26, 1.26, 0.82, 'mall_table');
        // 电磁炉 + 四宫格锅
        B.cyl(0.27, 0.27, 0.03, tx, fy + 0.815, tz, 0x1c1c20, 16);
        B.cyl(0.3, 0.26, 0.16, tx, fy + 0.9, tz, 0x2f3036, 16);
        B.cyl(0.29, 0.29, 0.03, tx, fy + 0.985, tz, [0xd8572a, 0xc23a22, 0x9a7a4a, 0xd8572a][(ci + ri) % 4], 16);
        B.box(0.56, 0.035, 0.04, tx, fy + 0.992, tz, 0xd0d4d8);
        B.box(0.04, 0.035, 0.56, tx, fy + 0.992, tz, 0xd0d4d8);
        B.box(0.1, 0.05, 0.1, tx - 0.33, fy + 0.92, tz, 0x2f3036); B.box(0.1, 0.05, 0.1, tx + 0.33, fy + 0.92, tz, 0x2f3036);
        B.sph(0.04, tx - 0.13, fy + 1.0, tz + 0.11, 0x5a8a3a, 1); B.sph(0.035, tx + 0.15, fy + 1.0, tz - 0.09, 0x8a1a12, 1);
        // 菜品盘
        for (var pi = 0; pi < 4; pi++) {
          var plx = tx + pls[pi][0], plz = tz + pls[pi][1];
          B.cyl(0.2, 0.16, 0.04, plx, fy + 0.82, plz, 0xf8f6f0, 12);
          B.cyl(0.155, 0.155, 0.03, plx, fy + 0.85, plz, pls[pi][2], 10);
          if (pi === 0) B.box(0.24, 0.025, 0.1, plx, fy + 0.872, plz, pls[pi][3]);
          else if (pi === 1) B.box(0.22, 0.03, 0.16, plx, fy + 0.87, plz, pls[pi][3]);
          else if (pi === 2) B.sph(0.075, plx, fy + 0.88, plz, pls[pi][3], 0.7);
          else B.sph(0.075, plx, fy + 0.885, plz, pls[pi][3], 0.8);
        }
        // 蘸料碗 / 筷子 / 饮料杯
        B.cyl(0.08, 0.06, 0.06, tx - 0.3, fy + 0.83, tz - 0.52, 0xf8f6f0, 10);
        B.cyl(0.06, 0.06, 0.02, tx - 0.3, fy + 0.865, tz - 0.52, (ci + ri) % 2 ? 0xc9a26a : 0xd85a3a, 10);
        B.box(0.03, 0.015, 0.3, tx + 0.24, fy + 0.815, tz - 0.53, 0x8a5a3a);
        B.cyl(0.05, 0.04, 0.14, tx + 0.32, fy + 0.87, tz + 0.52, (ci + ri) % 3 === 0 ? 0xd84a3a : 0x8fd4f0, 8);
        // 四张方凳
        for (var s4 = 0; s4 < 4; s4++) {
          var stx = tx + STS[s4][0], stz = tz + STS[s4][1];
          B.cyl(0.2, 0.17, 0.44, stx, fy + 0.23, stz, 0x8a3a26, 10);
          B.cyl(0.21, 0.21, 0.05, stx, fy + 0.47, stz, 0xd9a05a, 10);
        }
      }
      // ---- 等位区（左前）：长椅 + 小吃台 + 叫号屏 ----
      R.sofa(-15.6, 3.6, 2.6, 1, 0xc84a32); R.sofa(-15.6, 5.2, 2.6, -1, 0xc84a32); R.sofa(-15.6, 6.8, 2.6, 1, 0xb8402a);
      R.box(-13.2, 5.2, 1.1, 0.5, 1.5, 0x8a3a26, 'mall_table'); B.box(1.16, 0.05, 1.56, -13.2, fy + 0.52, 5.2, 0xd9a05a);
      B.cyl(0.2, 0.18, 0.3, -13.2, fy + 0.7, 5.0, 0xf2c84a, 12); B.cyl(0.18, 0.15, 0.26, -13.05, fy + 0.68, 5.42, 0xd85a4a, 12);
      B.cyl(0.07, 0.07, 0.26, -13.42, fy + 0.68, 5.38, 0x8a5a34, 10); B.cyl(0.05, 0.05, 0.34, -13.42, fy + 0.74, 5.38, 0xc9a26a, 8);
      for (var cp = 0; cp < 4; cp++) B.cyl(0.045, 0.035, 0.08, -13.54 + cp * 0.1, fy + 0.6, 5.26, 0xf8f6f0, 8);
      // 叫号屏（立式）
      B.box(0.5, 0.08, 0.4, -11.4, fy + 0.04, 4.2, 0x2f3036);
      B.cyl(0.05, 0.05, 1.2, -11.4, fy + 0.66, 4.2, 0x9aa4ab, 8);
      B.box(1.3, 0.7, 0.1, -11.4, fy + 1.58, 4.2, 0x1c222a);
      G.box(1.16, 0.54, 0.03, -11.4, fy + 1.6, 4.26, 0xff7a3a);
      R.sign('A018 · 前方等候 3 桌', -11.4, 1.62, 4.29, 0, 1.1, 0.5, { bg: '#2a1a14', fg: '#ffe08a', size: 46, tw: 384, th: 128 });
      R.bar(-11.4, 4.2, 1.36, 0.5, 1.95, 'mall_prop');
      R.sign('等位区 · 免费小吃与酸梅汤', -15.4, 2.95, 5.2, Math.PI / 2, 3.4, 0.5, { bg: '#6b1d18', fg: '#ffe6b0', size: 40 });
      // ---- 迎宾台 / 收银（右前）----
      R.counterX(6.4, 9.8, 7.7, 1.06, 0x7a241c, 0xfaf0e0, 0.7);
      B.box(0.5, 0.34, 0.08, 7.4, fy + 1.25, 7.58, 0x1c222a); G.box(0.4, 0.24, 0.02, 7.4, fy + 1.27, 7.63, 0x7fe4ff);
      B.box(0.56, 0.44, 0.06, 8.8, fy + 1.32, 7.7, 0x8a1f1a); G.box(0.46, 0.3, 0.02, 8.8, fy + 1.34, 7.74, 0xffe08a);
      for (var nb = 0; nb < 5; nb++) B.box(0.16, 0.22, 0.03, 8.1 + nb * 0.14, fy + 1.2, 7.9, [0xffd23f, 0xff8fb8, 0x7fe4ff, 0x8aff7a, 0xffe08a][nb]);
      B.box(0.24, 0.14, 0.24, 6.8, fy + 1.16, 7.66, 0xd9a441); for (var cd = 0; cd < 4; cd++) B.cyl(0.05, 0.04, 0.03, 6.74 + (cd % 2) * 0.12, fy + 1.25 + Math.floor(cd / 2) * 0.03, 7.66 + (cd % 2) * 0.1, [0xd84a3a, 0x8a4a2a, 0xf2c84a, 0xd85a8a][cd], 8);
      R.clerk({ color: 0xc8402a, hair: 'ponytail', hairColor: 0x2a1a14, acc: 'bow', accColor: 0xffe08a, name: '迎宾小海', scale: 1.08 }, 8.1, 8.55, Math.PI, '迎宾小海');
      R.sign('迎宾台 · 取号 / 结账', 8.1, 2.42, 7.9, 0, 3.4, 0.46, { bg: '#6b1d18', fg: '#ffe6b0', size: 40 });
      // 立式菜单牌（入口右侧）
      R.box(4.6, 8.4, 0.7, 0.06, 0.42, 0x8a1f1a, 'mall_prop');
      B.cyl(0.04, 0.04, 1.3, 4.6, fy + 0.72, 8.4, 0x9a7a54, 6);
      R.sign('今日锅底', 4.6, 1.62, 8.42, 0, 0.66, 0.78, { bg: '#faf0dc', fg: '#7a1a14', size: 40, tw: 128, th: 160 });
      // ---- 捞面表演台（右侧）----
      R.box(13.4, 4.6, 1.9, 0.26, 1.9, 0x6b1d18, 'mall_prop'); B.box(2.0, 0.05, 2.0, 13.4, fy + 0.28, 4.6, 0xd9a441);
      R.clerk({ color: 0xf2f2ee, hair: 'short', hairColor: 0x222222, acc: 'cap', accColor: 0xd9a441, name: '捞面师傅', scale: 1.14 }, 13.4, 4.6, 0, '捞面师傅');
      for (var nd = 0; nd < 7; nd++) {
        var na = nd * 0.9;
        B.cyl(0.035, 0.035, 0.5, 13.4 + Math.cos(na) * 0.95, fy + 1.42 + Math.sin(na * 2) * 0.08, 4.6 + Math.sin(na) * 0.95, 0xfaf2dc, 6);
      }
      B.cyl(0.3, 0.24, 0.2, 13.4, fy + 1.36, 4.6, 0x8a949c, 12); B.cyl(0.22, 0.22, 0.03, 13.4, fy + 1.47, 4.6, 0xd8572a, 10);
      R.sign('捞面表演 18:30 / 20:00', 13.4, 2.9, 4.6, Math.PI / 2, 3.0, 0.46, { bg: '#6b1d18', fg: '#ffe08a', size: 40 });
      // ---- 服务员 ×2 ----
      R.clerk({ color: 0xc8402a, hair: 'bun', hairColor: 0x2a1a14, acc: 'cap', accColor: 0xfff2e0, name: '服务员阿中', scale: 1.02 }, -5.7, -5.2, 0.3, '服务员阿中');
      R.clerk({ color: 0xc8402a, hair: 'short', hairColor: 0x1a1a1a, acc: 'cap', accColor: 0xfff2e0, name: '服务员小捞', scale: 1.02 }, 5.7, 0.4, -0.4, '服务员小捞');
      // 绿植
      R.plant(-17.0, zb + 1.0, 1.5); R.plant(16.8, zb + 1.0, 1.4); R.plant(15.8, 8.8, 1.3); R.plant(-9.6, 8.8, 1.2);
      // 交互
      var sp = R.tx(7.4, 6.6);
      spot(R.def, 'mt_' + R.key + '_shop', sp[0], sp[1], 2.5, '取号等位 · 点锅底', function () { XF.ui.shop.openShop('mall_hotpot', null, { title: r.name, clerkLine: '欢迎光临海中捞火锅！等位区有酸梅汤和小零食，边吃边等～番茄锅配虾滑、捞面表演都别错过。', clerkName: '迎宾小海' }); }, { y: fy + 0.9 });
      R.talk('sauce', 3.3, zb + 2.3, '调一碗蘸料', '芝麻酱两勺、香油一勺，再撒上蒜泥、葱花和小米辣……碗里调得喷香。');
      R.talk('waiting', -14.0, 5.2, '在等位区吃点小零食', '等位区的酸梅汤、爆米花和小麻花随便吃，叫号屏显示还差 3 桌。');
      R.talk('noodle', 13.4, 5.9, '看捞面表演', '师傅手腕一抖，面条像彩带一样绕着火锅炉转了三圈，稳稳落进锅里。');
    },
    // ---------- 河马先生 · 仓储主卖场（4F 西翼大店 36×20：托盘货架 / 大冷柜 / 试吃台 / 烤鸡档 / 收银线 / 自助收银 / 会员服务台） ----------
    samclub: function (R, fy, r) {
      var w = R.w, d = R.d, zb = R.zb, zf = R.zf;
      var B = R.dB, G = R.dG, GL = R.dGlass;
      var KRAFT = [0xc9a878, 0xb98e5f, 0xd9b98a, 0xa8825a];
      var COLZ = [0xd85a4a, 0x4a8ac0, 0xf2b84b, 0x7fc97a, 0xc9a0e8, 0xff8f5a];
      // 地面：水泥灰地坪 + 伸缩缝 + 黄色通道线
      B.box(w - 0.6, 0.02, d - 0.6, 0, fy + 0.012, 0, 0xa9afac);
      for (var gx = -8; gx <= 8; gx++) B.box(0.025, 0.012, d - 0.7, gx * 2.2, fy + 0.024, 0, 0x959b98);
      for (var gz = -4; gz <= 4; gz++) B.box(w - 0.7, 0.012, 0.025, 0, fy + 0.024, gz * 2.4, 0x959b98);
      var aisleX = [-9.9, -5.8, 2.1, 6.0, 9.6, 12.9];
      for (var ai = 0; ai < aisleX.length; ai++) {
        B.box(0.09, 0.014, 11.0, aisleX[ai] - 0.72, fy + 0.03, -2.2, 0xf0c22e);
        B.box(0.09, 0.014, 11.0, aisleX[ai] + 0.72, fy + 0.03, -2.2, 0xf0c22e);
      }
      // 后墙：蓝底招牌墙 + 大字招牌
      B.box(w - 0.8, 3.72, 0.16, 0, fy + 1.95, zb + 0.2, 0x0f4a6a);
      B.box(w - 0.8, 0.1, 0.2, 0, fy + 3.78, zb + 0.22, 0xffd23f);
      R.sign('河马先生 · MR. HIPPO CLUB', 0, 3.24, zb + 0.33, 0, 12.0, 0.98, { bg: '#0d4a66', fg: '#ffe66b', size: 68, tw: 1024, th: 96 });
      R.sign('会员制仓储超市 · 整箱更划算 · 试吃管够 · 会员卡全球通用', 0, 2.52, zb + 0.33, 0, 10.8, 0.44, { bg: '#125a7a', fg: '#eaf8ff', size: 36 });
      // 货架层高
      var rackY = [fy + 0.35, fy + 1.55, fy + 2.75];
      // 工具：木托盘 + 2×2 整箱堆
      function cartons(x, y, z, nx, nz, c1, c2) {
        for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
          var bx2 = x + (i - (nx - 1) / 2) * 0.5, bz2 = z + (j - (nz - 1) / 2) * 0.5;
          var c = (i + j) % 3 === 0 ? c2 : c1;
          B.box(0.46, 0.36, 0.46, bx2, y + 0.18, bz2, c);
          B.box(0.47, 0.05, 0.47, bx2, y + 0.31, bz2, (i + j) % 2 ? 0xfff4da : 0xf2e2c0);
          if ((i + j + nx) % 2 === 0) B.box(0.44, 0.34, 0.44, bx2, y + 0.36 + 0.17, bz2, (i * 2 + j) % 3 === 0 ? c2 : c1);
        }
      }
      function pallet(x, y, z, c1, c2, swap2) {
        var pw = swap2 ? 1.3 : 1.1, pd = swap2 ? 1.1 : 1.3;
        B.box(pw, 0.12, pd, x, y + 0.06, z, 0xc9a26a);
        B.box(pw * 0.9, 0.05, pd * 0.9, x, y + 0.02, z, 0x8a6a42);
        B.box(pw, 0.04, 0.1, x - pw * 0.32, y + 0.06, z - pd * 0.4, 0x8a6a42); B.box(pw, 0.04, 0.1, x + pw * 0.32, y + 0.06, z + pd * 0.4, 0x8a6a42);
        cartons(x, y + 0.12, z, 2, 2, c1, c2);
      }
      // ---- 后墙左段：重型托盘货架（5 跨 × 3 层，蓝立柱橙横梁）----
      for (var bay = 0; bay < 5; bay++) {
        var bx0 = -17.2 + bay * 2.55;
        B.box(0.1, 3.55, 0.1, bx0, fy + 1.78, zb + 0.95, 0x2a5a9a); B.box(0.1, 3.55, 0.1, bx0, fy + 1.78, zb + 2.05, 0x2a5a9a);
        B.box(0.05, 0.05, 1.2, bx0, fy + 2.9, zb + 1.5, 0x2a5a9a);
        for (var lv = 0; lv < 3; lv++) {
          var by = rackY[lv];
          B.box(2.46, 0.12, 0.08, bx0 + 1.27, by + 0.42, zb + 0.95, 0xf07020);
          B.box(2.46, 0.12, 0.08, bx0 + 1.27, by + 0.42, zb + 2.05, 0xf07020);
          B.box(2.44, 0.05, 1.12, bx0 + 1.27, by + 0.35, zb + 1.5, 0xd8d2c2);
          var cc = [KRAFT[(bay + lv) % 4], COLZ[(bay * 2 + lv) % 6]];
          pallet(bx0 + 0.66, by + 0.38, zb + 1.5, cc[0], cc[1], false);
          pallet(bx0 + 1.88, by + 0.38, zb + 1.5, cc[0], cc[1], false);
        }
        R.bar(bx0 + 1.27, zb + 1.5, 2.55, 1.24, 3.2, 'mall_shelf');
      }
      R.sign('整箱更划算 · 会员批量价', -10.8, 3.02, zb + 0.36, 0, 5.6, 0.44, { bg: '#0d4a66', fg: '#ffe66b', size: 40 });
      // ---- 后墙右段：冷库卷帘门 / 员工通道 / 灭火器 ----
      function rollDoor(x, ww, label, col, bgc) {
        B.box(ww + 0.5, 3.15, 0.16, x, fy + 1.52, zb + 0.3, 0x5a666e);
        B.box(ww, 2.7, 0.1, x, fy + 1.36, zb + 0.4, col);
        for (var r2 = 0; r2 < 7; r2++) B.box(ww - 0.06, 0.03, 0.04, x, fy + 0.3 + r2 * 0.36, zb + 0.46, 0x2f3a42);
        for (var hy = 0; hy < 8; hy++) B.box(0.16, 0.22, 0.04, x - ww / 2 + 0.16 + hy * (ww - 0.32) / 7, fy + 2.82, zb + 0.47, hy % 2 ? 0xf2c230 : 0x2a2a2a);
        B.box(ww + 0.16, 0.12, 0.2, x, fy + 2.92, zb + 0.42, 0xd9a441);
        R.sign(label, x, 2.58, zb + 0.5, 0, ww * 0.86, 0.42, { bg: bgc || '#123c54', fg: '#eaf8ff', size: 42 });
        R.bar(x, zb + 0.45, ww + 0.3, 0.3, 3.0, 'mall_wall');
      }
      rollDoor(-1.4, 2.6, '冷库 · 闲人免进', 0x9fb0bc, '#123c54');
      rollDoor(2.5, 2.2, '员工通道 · STAFF ONLY', 0x8a99a4, '#2c3a44');
      B.box(0.72, 0.9, 0.26, 5.0, fy + 1.12, zb + 0.34, 0xd83a2a); B.box(0.56, 0.16, 0.04, 5.0, fy + 1.24, zb + 0.48, 0xffffff);
      B.box(0.06, 0.06, 0.06, 5.0, fy + 1.64, zb + 0.36, 0x2a2a2a);
      // ---- 河马烤鸡 · 烘焙熟食档口（后墙右段 x 6.6..14.6）----
      R.sign('河马烤鸡 · 现烤现卖 ¥39.8', 10.6, 3.0, zb + 0.44, 0, 5.6, 0.58, { bg: '#b8401f', fg: '#fff2d0', size: 50 });
      R.sign('瑞士卷 · 麻薯 · 华夫饼 · 烤鸡腿 新鲜出炉', 10.6, 2.48, zb + 0.44, 0, 5.4, 0.36, { bg: '#c85a2a', fg: '#fff2d0', size: 34 });
      R.counterX(6.8, 14.4, zb + 1.3, 1.05, 0xd9cbb4, 0xfff8ec, 0.76);
      GL.box(6.0, 1.0, 0.06, 10.6, fy + 1.64, zb + 1.68, 0xfff0d0);
      B.box(6.14, 0.08, 0.52, 10.6, fy + 1.1, zb + 1.36, 0xbfc9cf);
      B.box(6.14, 0.08, 0.52, 10.6, fy + 1.44, zb + 1.36, 0xbfc9cf);
      B.box(6.1, 0.1, 0.8, 10.6, fy + 2.16, zb + 1.36, 0x8a6a4a);
      G.box(5.8, 0.05, 0.05, 10.6, fy + 2.1, zb + 1.74, 0xffb040);
      for (var ck = 0; ck < 6; ck++) {
        var ckx = 8.1 + ck * 1.0;
        B.cyl(0.36, 0.36, 0.03, ckx, fy + 1.15, zb + 1.36, 0x4a4f55, 14);
        for (var cj = 0; cj < 2; cj++) {
          B.sph(0.19, ckx - 0.17 + cj * 0.34, fy + 1.35, zb + 1.34 + (cj % 2) * 0.14, 0xd9862a, 0.82, 1.15, 0.9);
          B.sph(0.06, ckx - 0.2 + cj * 0.4, fy + 1.45, zb + 1.42, 0xf2c26a, 0.8);
        }
        if (ck < 5) { B.cyl(0.3, 0.3, 0.03, ckx + 0.5, fy + 1.47, zb + 1.36, 0x4a4f55, 14); for (var mf = 0; mf < 5; mf++) bgBread(B, ckx + 0.3 + (mf % 3) * 0.16, fy + 1.5, zb + 1.3 + Math.floor(mf / 3) * 0.14, [0xf2d8a0, 0xe8c07a, 0xd9a86a][mf % 3], 0.9); }
      }
      for (var cr2 = 0; cr2 < 3; cr2++) { B.box(0.42, 0.06, 0.28, 13.6, fy + 1.1 + (cr2 % 2) * 0.05, zb + 1.22 + cr2 * 0.14, 0xd0d6da); for (var rl = 0; rl < 3; rl++) B.cyl(0.075, 0.075, 0.14, 13.46 + rl * 0.14, fy + 1.17, zb + 1.22 + cr2 * 0.14, [0xf7e8d0, 0xf2b8c8, 0xe8d2a8][rl], 10); }
      R.clerk({ color: 0xf2efe6, hair: 'bun', hairColor: 0x3a2a1a, acc: 'cap', accColor: 0xb8401f, name: '烤鸡师傅', scale: 1.1 }, 9.4, zb + 2.4, 0, '烤鸡师傅');
      // ---- 左墙：冷冻食品玻璃门冰柜 ×5 ----
      for (var fz = 0; fz < 5; fz++) {
        var fx0 = -w / 2 + 0.7, fz0 = -8.5 + fz * 2.0;
        B.box(1.0, 2.1, 1.9, fx0, fy + 1.05, fz0, 0xe8eef2);
        GL.box(0.05, 1.55, 1.7, fx0 + 0.53, fy + 1.22, fz0, 0xd6eefb);
        B.box(0.08, 0.12, 1.8, fx0 + 0.5, fy + 2.04, fz0, 0x9fb4bc); B.box(0.08, 0.12, 1.8, fx0 + 0.5, fy + 0.3, fz0, 0x9fb4bc);
        B.box(0.05, 0.05, 0.08, fx0 + 0.58, fy + 1.3, fz0 + 0.82, 0xdfe6ea);
        B.box(0.05, 0.05, 0.08, fx0 + 0.58, fy + 1.3, fz0 - 0.82, 0xdfe6ea);
        for (var fl = 0; fl < 5; fl++) for (var fb = 0; fb < 3; fb++) bgBox(B, fx0 + 0.32, fy + 0.42 + fl * 0.32, fz0 - 0.6 + fb * 0.6, [0xf7c6d9, 0x9fd8ef, 0xffe08a, 0xb8e6c9, 0xff8f6b, 0xc9a0e8][(fl + fb + fz) % 6], 1.05);
        R.bar(fx0, fz0, 1.06, 1.94, 2.1, 'mall_shelf');
      }
      R.sign('冷冻食品 · 冰淇淋 · 速冻水饺', -w / 2 + 1.3, 2.78, -4.5, Math.PI / 2, 4.0, 0.46, { bg: '#125a7a', fg: '#eaf8ff', size: 40 });
      // ---- 中央双面重型货架排 ×5（两侧各放托盘整箱）----
      var rackXs = [-7.6, -4.0, 4.2, 7.8, 11.4];
      for (var rx2 = 0; rx2 < rackXs.length; rx2++) {
        var rx = rackXs[rx2], zA = -8.2, zB = 1.9;
        for (var up = 0; up <= 4; up++) {
          var uz = zA + (zB - zA) * up / 4;
          B.box(0.1, 3.3, 0.1, rx - 0.5, fy + 1.65, uz, 0x2a5a9a); B.box(0.1, 3.3, 0.1, rx + 0.5, fy + 1.65, uz, 0x2a5a9a);
        }
        for (var lv2 = 0; lv2 < 3; lv2++) {
          var ry2 = rackY[lv2];
          B.box(0.08, 0.12, zB - zA, rx - 0.5, ry2 + 0.42, (zA + zB) / 2, 0xf07020); B.box(0.08, 0.12, zB - zA, rx + 0.5, ry2 + 0.42, (zA + zB) / 2, 0xf07020);
          B.box(1.1, 0.05, zB - zA, rx, ry2 + 0.35, (zA + zB) / 2, 0xd8d2c2);
          for (var seg2 = 0; seg2 < 4; seg2++) {
            var pz2 = zA + 1.34 + seg2 * 2.5;
            var base2 = rx2 * 3 + lv2 * 2 + seg2;
            var cA = KRAFT[base2 % 4], cB = COLZ[base2 % 6];
            pallet(rx - 0.58, ry2 + 0.38, pz2, cA, cB, true);
            if ((seg2 + lv2) % 3 !== 2) pallet(rx + 0.58, ry2 + 0.38, pz2, cA, cB, true);
          }
        }
        R.bar(rx, (zA + zB) / 2, 1.3, zB - zA, 3.3, 'mall_shelf');
      }
      // 通道上空双面吊牌
      var aNames = ['冷冻食品', '粮油调味 · 整箱装', '零食饮料 · 大包装', '家清日用 · 纸品', '母婴 · 宠物', '烘焙 · 熟食'];
      for (var ad = 0; ad < aisleX.length; ad++) {
        var axx = aisleX[ad];
        B.cyl(0.025, 0.025, 0.55, axx - 1.0, fy + 3.78, -1.6, 0x8a949c, 5); B.cyl(0.025, 0.025, 0.55, axx + 1.0, fy + 3.78, -1.6, 0x8a949c, 5);
        B.box(2.3, 0.56, 0.08, axx, fy + 3.22, -1.6, 0x0f4a9a);
        R.sign(aNames[ad], axx, 3.22, -1.55, 0, 2.1, 0.46, { bg: '#0f4a9a', fg: '#ffffff', size: 42 });
        R.sign(aNames[ad], axx, 3.22, -1.65, Math.PI, 2.1, 0.46, { bg: '#0f4a9a', fg: '#ffffff', size: 42 });
      }
      // ---- 整箱堆头（中央通道 & 前区，会员价黄牌）----
      var stacks = [[2.1, -3.4, 0xd8402a, 0xf2e2c0, '可乐整箱'], [2.1, 1.4, 0x4a8ac0, 0xd9e8f2, '矿泉水整箱'], [0.2, 5.6, 0xf2b84b, 0xfff4da, '薯片礼包'], [4.2, 5.6, 0x7fc97a, 0xe8f4dc, '抽纸整箱'], [-13.6, 5.8, 0xc9a0e8, 0xf2e8fa, '洗衣液箱装'], [-9.9, 4.4, 0xf07a2a, 0xfff2d6, '橙汁整箱']];
      for (var st2 = 0; st2 < stacks.length; st2++) {
        var sx3 = stacks[st2][0], sz3 = stacks[st2][1];
        pallet(sx3, fy + 0.02, sz3, stacks[st2][2], stacks[st2][3], false);
        R.bar(sx3, sz3, 1.3, 1.3, 0.92, 'mall_crate');
        B.cyl(0.03, 0.03, 1.5, sx3, fy + 0.9, sz3 + 0.72, 0x8a949c, 6);
        B.box(0.78, 0.42, 0.04, sx3, fy + 1.66, sz3 + 0.72, 0xffd23f);
        R.sign(stacks[st2][4], sx3, 1.62, sz3 + 0.75, 0, 0.72, 0.34, { bg: '#ffd23f', fg: '#6a2a00', size: 40 });
        R.sign('会员价', sx3, 1.82, sz3 + 0.75, 0, 0.5, 0.18, { bg: '#d83a2a', fg: '#fff2d0', size: 34 });
      }
      // ---- 试吃台 ×2（烤鸡 / 麻薯）----
      var tastings = [[-1.2, 3.6, '试吃员阿姨', 0xf08bb8, 0], [9.3, 4.6, '试吃员小哥', 0x58b6e6, 1]];
      for (var ts2 = 0; ts2 < 2; ts2++) {
        var txx = tastings[ts2][0], tzz = tastings[ts2][1], tmode = tastings[ts2][4];
        R.counterX(txx - 1.05, txx + 1.05, tzz, 0.96, 0xf2ede2, 0xfffaf0, 0.72);
        for (var tp2 = 0; tp2 < 4; tp2++) {
          B.box(0.42, 0.03, 0.3, txx - 0.72 + tp2 * 0.48, fy + 0.985, tzz, 0xd0d6da);
          for (var tb2 = 0; tb2 < 3; tb2++) {
            var bx3 = txx - 0.82 + tp2 * 0.48 + tb2 * 0.1, bz3 = tzz - 0.05 + (tb2 % 2) * 0.1;
            if (!tmode) B.sph(0.055, bx3, fy + 1.04, bz3, 0xd9862a, 0.8, 1.1, 0.9);
            else B.box(0.09, 0.05, 0.09, bx3, fy + 1.025, bz3, [0xf2e6c8, 0xe8c07a, 0xd9a05a][(tp2 + tb2) % 3]);
          }
        }
        B.cyl(0.06, 0.05, 0.12, txx + 0.86, fy + 1.02, tzz, 0xf8f6f0, 8);
        for (var pk2 = 0; pk2 < 5; pk2++) B.cyl(0.008, 0.008, 0.16, txx + 0.86 + (pk2 % 2) * 0.03, fy + 1.12, tzz + (pk2 - 2) * 0.015, 0xe8d2a8, 4);
        B.box(0.38, 0.28, 0.28, txx - 0.75, fy + 1.1, tzz - 0.16, tmode ? 0xf2d8a0 : 0xd85a4a);
        R.dGlass.box(2.0, 0.36, 0.04, txx, fy + 1.32, tzz + 0.32, 0xe8f8ff);
        B.cyl(0.02, 0.02, 1.4, txx - 0.95, fy + 1.7, tzz - 0.40, 0x8a949c, 5); B.cyl(0.02, 0.02, 1.4, txx + 0.95, fy + 1.7, tzz - 0.40, 0x8a949c, 5);
        B.box(2.3, 0.44, 0.06, txx, fy + 2.38, tzz - 0.40, 0xb8401f);
        R.sign(tmode ? '免费试吃 · 瑞士卷 / 麻薯' : '免费试吃 · 河马烤鸡', txx, 2.38, tzz - 0.36, 0, 2.1, 0.38, { bg: '#b8401f', fg: '#fff2d0', size: 40 });
        R.clerk({ color: tastings[ts2][3], hair: tmode ? 'short' : 'bun', hairColor: 0x3a2a20, acc: 'cap', accColor: 0xffffff, name: tastings[ts2][2], scale: 1.06 }, txx, tzz - 0.9, 0, tastings[ts2][2]);
        R.bar(txx, tzz, 2.16, 0.84, 0.96, 'mall_counter');
      }
      // ---- 收银线：4 条人工通道（输送带 + 双屏收银机 + 装袋台 + 编号吊牌）----
      var lanes = [6.2, 8.0, 9.8, 11.6], lz = 6.6;
      for (var ln = 0; ln < lanes.length; ln++) {
        var lx0 = lanes[ln];
        B.box(0.86, 0.86, 2.3, lx0, fy + 0.43, lz + 0.3, 0xdfe3e6);
        B.box(0.9, 0.06, 2.34, lx0, fy + 0.89, lz + 0.3, 0x9aa4ab);
        B.box(0.62, 0.03, 1.4, lx0, fy + 0.93, lz - 0.15, 0x3a4048);
        for (var blt = 0; blt < 7; blt++) B.box(0.66, 0.02, 0.03, lx0, fy + 0.95, lz - 0.8 + blt * 0.21, 0x5a6068);
        B.box(0.86, 0.94, 0.62, lx0, fy + 0.47, lz + 1.62, 0xcfd5da);
        B.box(0.5, 0.1, 0.42, lx0 + 0.06, fy + 1.0, lz + 1.0, 0x2f3640);
        B.cyl(0.04, 0.04, 0.36, lx0 + 0.06, fy + 1.22, lz + 1.0, 0x2f3640, 8);
        B.box(0.46, 0.32, 0.05, lx0 + 0.06, fy + 1.55, lz + 1.0, 0x1c222a);
        G.box(0.4, 0.25, 0.02, lx0 + 0.06, fy + 1.55, lz + 1.035, 0x7fe4ff);
        B.box(0.34, 0.24, 0.05, lx0 + 0.06, fy + 1.5, lz + 0.94, 0x1c222a);
        G.box(0.26, 0.16, 0.02, lx0 + 0.06, fy + 1.5, lz + 0.915, 0x8ff0c0);
        B.box(0.3, 0.08, 0.22, lx0 - 0.14, fy + 0.97, lz + 0.76, 0x2a3038); G.box(0.2, 0.02, 0.1, lx0 - 0.14, fy + 1.015, lz + 0.76, 0xff5e5e);
        B.box(0.16, 0.2, 0.1, lx0 - 0.3, fy + 1.06, lz + 1.12, 0x3a4048);
        // 购物袋 + 已扫商品
        bgBag(B, lx0 - 0.16, fy + 0.96, lz + 1.6, [0xffffff, 0xf2e2c0][ln % 2], 0.95); bgBag(B, lx0 + 0.18, fy + 0.96, lz + 1.66, 0xffffff, 0.9);
        bgBox(B, lx0, fy + 0.95, lz - 0.3, COLZ[ln], 1.1); bgCan(B, lx0 + 0.1, fy + 0.95, lz - 0.56, COLZ[(ln + 2) % 6], 1.1);
        R.bar(lx0, lz + 0.5, 0.94, 3.0, 1.0, 'mall_counter');
        R._counters.push({ x0: lx0 - 0.47, x1: lx0 + 0.47, z0: lz - 0.9, z1: lz + 1.96 });
        // 编号吊牌
        B.cyl(0.02, 0.02, 0.5, lx0 - 0.3, fy + 3.7, lz + 0.6, 0x8a949c, 5); B.cyl(0.02, 0.02, 0.5, lx0 + 0.3, fy + 3.7, lz + 0.6, 0x9fb0ba, 5);
        B.box(0.66, 0.52, 0.08, lx0, fy + 3.24, lz + 0.6, 0x0f4a6a);
        R.sign((ln + 1) + ' 号', lx0, 3.24, lz + 0.65, 0, 0.58, 0.44, { bg: '#0f4a6a', fg: '#ffe66b', size: 64, tw: 128, th: 96 });
        R.sign((ln + 1) + ' 号', lx0, 3.24, lz + 0.55, Math.PI, 0.58, 0.44, { bg: '#0f4a6a', fg: '#ffe66b', size: 64, tw: 128, th: 96 });
        if (ln === 0 || ln === 2) R.clerk({ color: 0x2f8a52, hair: ln === 0 ? 'ponytail' : 'bun', hairColor: 0x2a1f1a, acc: 'cap', accColor: 0xffd23f, name: ln === 0 ? '收银员小姆' : '收银员阿会', scale: 1.06 }, lx0, lz - 1.25, 0, ln === 0 ? '收银员小姆' : '收银员阿会');
      }
      R.sign('收银线 CHECKOUT · 请提前打开会员码', 8.9, 2.1, lz + 1.98, Math.PI, 4.6, 0.46, { bg: '#0d4a66', fg: '#ffe66b', size: 40 });
      // ---- 自助收银机 ×2 ----
      for (var sc3 = 0; sc3 < 2; sc3++) {
        var kx2 = 0.3 + sc3 * 1.4, kz2 = 8.5;
        B.box(0.74, 1.02, 0.52, kx2, fy + 0.51, kz2, 0x2f6a8a);
        B.box(0.76, 0.05, 0.54, kx2, fy + 1.04, kz2, 0xdfe6ea);
        B.box(0.46, 0.5, 0.08, kx2, fy + 1.42, kz2 - 0.06, 0x1c2a34);
        G.box(0.4, 0.38, 0.02, kx2, fy + 1.42, kz2 - 0.01, 0x7fe4ff);
        B.box(0.2, 0.12, 0.2, kx2 + 0.18, fy + 1.16, kz2 - 0.14, 0x2a3038);
        B.box(0.32, 0.06, 0.18, kx2 - 0.1, fy + 1.09, kz2, 0xbfc9cf);
        G.box(0.06, 0.03, 0.06, kx2 - 0.1, fy + 1.13, kz2, 0xff5e5e);
        B.box(0.52, 0.2, 0.04, kx2, fy + 1.92, kz2 - 0.04, 0x0f4a6a);
        R.sign(sc3 ? '自助收银 ②' : '自助收银 ①', kx2, 1.92, kz2 - 0.02, Math.PI, 0.5, 0.2, { bg: '#0f4a6a', fg: '#eaf8ff', size: 38, tw: 256, th: 72 });
        B.cyl(0.03, 0.03, 0.9, kx2 + 0.38, fy + 0.45, kz2 + 0.12, 0x9aa4ab, 6);
        R.bar(kx2, kz2, 0.8, 0.56, 1.6, 'mall_prop');
      }
      R.sign('自助收银 · 扫码即付', 1.0, 2.38, 8.44, Math.PI, 2.6, 0.44, { bg: '#0d4a66', fg: '#eaf8ff', size: 40 });
      // ---- 会员服务台（前区左侧）----
      R.counterX(-7.4, -3.6, 8.5, 1.05, 0x0f4a6a, 0xfff6e0, 0.7);
      B.box(0.46, 0.34, 0.06, -5.6, fy + 1.24, 8.42, 0x1c222a); G.box(0.38, 0.24, 0.02, -5.6, fy + 1.26, 8.46, 0x8ff0c0);
      for (var b4 = 0; b4 < 6; b4++) B.box(0.16, 0.24, 0.04, -6.9 + b4 * 0.2, fy + 1.2, 8.52, [0xffd23f, 0xff8fb8, 0x7fe4ff, 0x8aff7a, 0xffe08a, 0xc9a0e8][b4]);
      B.cyl(0.04, 0.04, 0.3, -4.4, fy + 1.2, 8.4, 0x2a3038, 6); B.cyl(0.05, 0.07, 0.12, -4.4, fy + 1.4, 8.4, 0xd84a3a, 8);
      R.sign('会员服务台 · 办卡 / 续费 / 积分兑换', -5.5, 2.42, 8.22, 0, 3.6, 0.48, { bg: '#0d4a66', fg: '#ffe66b', size: 40 });
      R.clerk({ color: 0xf2c14e, hair: 'bun', hairColor: 0x3a2a1a, acc: 'hairpin_yellow', accColor: 0xffd23f, name: '会员顾问', scale: 1.06 }, -5.5, 9.1, Math.PI, '会员顾问');
      // ---- 购物车列 ×6（前区最左）+ 购物篮摞 ----
      for (var ct2 = 0; ct2 < 6; ct2++) {
        var cx3 = -13.0 + ct2 * 0.54, cz3 = 8.4;
        B.box(0.46, 0.06, 0.88, cx3, fy + 0.56, cz3, 0xb9c6ce); B.box(0.46, 0.06, 0.88, cx3, fy + 0.2, cz3, 0xb9c6ce);
        B.box(0.03, 0.42, 0.03, cx3 - 0.2, fy + 0.38, cz3 - 0.38, 0xb9c6ce); B.box(0.03, 0.42, 0.03, cx3 + 0.2, fy + 0.38, cz3 - 0.38, 0xb9c6ce);
        B.box(0.03, 0.42, 0.03, cx3 - 0.2, fy + 0.38, cz3 + 0.38, 0xb9c6ce); B.box(0.03, 0.42, 0.03, cx3 + 0.2, fy + 0.38, cz3 + 0.38, 0xb9c6ce);
        for (var wl3 = 0; wl3 < 4; wl3++) B.cyl(0.06, 0.06, 0.045, cx3 + (wl3 % 2 ? 0.2 : -0.2), fy + 0.07, cz3 + (wl3 < 2 ? 0.32 : -0.32), 0x3a4048, 8);
        B.box(0.04, 0.56, 0.04, cx3, fy + 0.88, cz3 - 0.4, 0xb9c6ce); B.box(0.42, 0.04, 0.04, cx3, fy + 1.16, cz3 - 0.4, 0xd85a4a);
      }
      R.bar(-11.65, 8.4, 3.3, 0.95, 1.1, 'mall_prop');
      R.sign('购物车 · 请由此取用', -11.6, 2.2, 7.7, 0, 2.6, 0.42, { bg: '#0d4a66', fg: '#eaf8ff', size: 40 });
      for (var bs2 = 0; bs2 < 4; bs2++) { B.box(0.52, 0.3, 0.36, -15.6, fy + 0.16 + bs2 * 0.2, 8.3, 0xd83a2a); B.box(0.1, 0.2, 0.03, -15.6, fy + 0.3 + bs2 * 0.2, 8.48, 0x2a2a2a); }
      R.bar(-15.6, 8.3, 0.58, 0.42, 0.95, 'mall_prop');
      // ---- 交互 ----
      var sp2 = R.tx(-5.0, 7.8);
      spot(R.def, 'mt_' + R.key + '_shop', sp2[0], sp2[1], 2.5, '逛河马先生 · 办会员卡', function () { XF.ui.shop.openShop('mall_samclub', null, { title: r.name, clerkLine: '欢迎光临河马先生会员店！现烤烤鸡、瑞士卷和大包装零食都是招牌，试吃台今天有烤鸡和麻薯～', clerkName: '会员顾问' }); }, { y: fy + 0.9 });
      R.talk('taste', -1.2, 5.0, '尝一口试吃台的烤鸡', '热乎乎的烤鸡切块，皮脆肉嫩，汁水在嘴里爆开——忍不住想拿一整只。');
      R.talk('taste2', 9.3, 6.0, '尝一口麻薯试吃', '刚出炉的麻薯外脆里糯，还带着奶香，试吃员小哥又递来半块。');
      R.talk('chicken', 10.6, zb + 3.0, '看看刚出炉的烤鸡', '保温柜里一排烤鸡油亮亮的，标价 ¥39.8，旁边还摆着刚切好的瑞士卷。');
      R.talk('carts', -11.6, 7.4, '推一辆购物车', '金属车轮“哗啦”一声滚出来，购物车比普通超市的大一圈，能装下一整箱可乐。');
    }
  };

  // ================= 定义室内 =================
  function defineInteriors() {
    // （小方家 1F/2F 已改为海边 17 号真实同场景建筑，见 world/home.js；不再使用独立室内传送）

    // ---------- 3. 方佳的地下室（R61 按小说第6章与用户描述重做）----------
    // 动线：进入后在楼梯底下的小夹层 → 推开地面的小门 → 第二段向下的楼梯 → 深灰色混凝土大房间
    // 大房间只有斜上方天窗采光（丁达尔光柱）；右侧（东侧）是铺瓷砖的独立卫浴，其余全是裸露混凝土；
    // 实木桌（生物学书+电脑）在左侧，桌旁衣柜，墙内侧一张大床。
    I.defs.push({
      id: 'base', name: '方佳的地下室', w: 10.4, d: 14.4, h: 3.0,
      entry: { x: 0, z: 5.35, y: 0.1, ry: 0 }, exitPos: null,
      build: function (g, def) {
        var conc = std(0x62676c, 0.92), concD = std(0x54595e, 0.94), concL = std(0x747a80, 0.9), seam = std(0x3d4247, 0.95);
        var wood = std(0x8a5a3a, 0.62), woodD = std(0x5e3c28, 0.68), steel = std(0x414a52, 0.4, 0.6), white = std(0xe8edf0, 0.35, 0.05);
        // ===== 第一段：楼梯底下的小房间（y=0.1，宽4.4/深3.2）=====
        bx(g, 4.7, 0.24, 3.5, 0, -0.02, 4.8, concD, false); collBox(0, 4.8, 4.7, 3.5, -0.6, 0.1, 'base_entry_floor');
        // 小房间墙（北侧留小门洞 x±0.85）
        bx(g, 4.7, 3.1, 0.26, 0, 1.55, 6.55, conc); collBox(0, 6.55, 4.7, 0.5, 0, 3.2, 'base_w');
        bx(g, 0.26, 3.1, 3.5, -2.35, 1.55, 4.8, conc); collBox(-2.35, 4.8, 0.5, 3.5, 0, 3.2, 'base_w');
        bx(g, 0.26, 3.1, 3.5, 2.35, 1.55, 4.8, conc); collBox(2.35, 4.8, 0.5, 3.5, 0, 3.2, 'base_w');
        bx(g, 1.55, 3.1, 0.26, -1.62, 1.55, 3.2, conc); collBox(-1.62, 3.2, 1.55, 0.4, 0, 3.2, 'base_w');
        bx(g, 1.55, 3.1, 0.26, 1.62, 1.55, 3.2, conc); collBox(1.62, 3.2, 1.55, 0.4, 0, 3.2, 'base_w');
        bx(g, 1.9, 0.8, 0.26, 0, 2.8, 3.2, conc);  // 门洞过梁
        // 楼梯底斜顶：从南高到北低（这是个楼梯底下的夹层小窝）
        for (var rb = 0; rb < 6; rb++) { var ry = 3.0 - rb * 0.22, rz = 6.1 - rb * 0.48; bx(g, 4.7, 0.12, 0.62, 0, ry, rz, concL, false); }
        // 小窝里的旧箱子、扫帚、一圈裸露灯泡（很挤，符合楼梯下小房间）
        bx(g, 0.9, 0.66, 0.6, -1.65, 0.33, 5.85, woodD, true); collBox(-1.65, 5.85, 0.95, 0.65, 0, 0.7, 'base_crate');
        bx(g, 0.7, 0.5, 0.5, -1.6, 0.92, 5.9, std(0x6f7f8f, 0.85));
        bx(g, 0.34, 0.03, 0.22, -1.62, 1.18, 5.9, std(0xd8b36a, 0.85));
        cyl(g, 0.035, 0.035, 1.5, 1.9, 0.82, 5.4, woodD, 8);
        var bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8 }); var blb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), bulbMat); blb.position.set(0, 2.25, 4.95); g.add(blb);
        bx(g, 0.04, 0.55, 0.04, 0, 2.55, 4.95, seam);
        // 地面小门：躺在洞口旁、可开合的厚木板暗门 + 铁拉环 + 液压撑杆
        var hatch = new THREE.Group(); hatch.position.set(-0.98, 0.13, 3.58); hatch.rotation.y = 0.92; g.add(hatch);
        var hm = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.1, 0.92), woodD); hm.position.set(0.86, 0.04, 0); hm.castShadow = true; hatch.add(hm);
        for (var hb = -1; hb <= 1; hb++) { var hpl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.76), wood); hpl.position.set(0.86 + hb * 0.54, 0.105, 0); hatch.add(hpl); }
        var ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 14), steel); ring.position.set(1.55, 0.14, 0.24); ring.rotation.x = Math.PI / 2; hatch.add(ring);
        bx(g, 0.08, 0.42, 0.06, 0.2, 0.3, 3.02, steel);
        spot(def, 'base_exit', 0, 5.75, 1.7, '回到方佳家的走廊', 'base_exit');
        // ===== 第二段：从洞口向下的楼梯（10 级，下降 1.8m）=====
        for (var st = 0; st < 10; st++) {
          var topY = 0.1 - (st + 1) * 0.18, stZ = 2.92 - st * 0.34;
          bx(g, 1.76, 0.18, 0.36, 0, topY - 0.09, stZ, concD, false);
          bx(g, 1.7, 0.035, 0.3, 0, topY + 0.015, stZ, concL, false);
          collBox(0, stZ, 1.76, 0.36, -2.6, topY, 'base_step_' + st);
        }
        // 楼梯两侧混凝土墙 + 扶手
        bx(g, 0.24, 4.6, 3.8, -0.98, -0.35, 1.55, conc); collBox(-0.98, 1.55, 0.36, 3.8, -2.6, 2.3, 'base_stw');
        bx(g, 0.24, 4.6, 3.8, 0.98, -0.35, 1.55, conc); collBox(0.98, 1.55, 0.36, 3.8, -2.6, 2.3, 'base_stw');
        bx(g, 0.05, 0.06, 3.5, 0.86, 0.75, 1.35, steel);
        for (var hr = 0; hr < 5; hr++) bx(g, 0.05, 0.8, 0.05, 0.86, 0.42 - hr * 0.26, 2.7 - hr * 0.7, steel);
        spot(def, 'base_hatch', 0, 3.55, 1.8, '推开地面小门 · 沿楼梯下去', function () { if (XF.ui.hud) XF.ui.hud.toast('地面小门后是一段向下的混凝土楼梯，冷气从下面涌上来'); });
        // 楼梯底与下层房间之间的混凝土休息平台（避免最后一级与楼板之间留缝）
        bx(g, 2.0, 0.2, 0.52, 0, -1.8, -0.42, concD, false);
        collBox(0, -0.42, 2.0, 0.52, -2.8, -1.7, 'base_landing');
        // ===== 大房间（下层，地板顶面 y=-1.7）：裸露深灰混凝土 =====
        var by = -1.7, rx = 5.2, zN = -8.05, zS = -0.55, cz = (zN + zS) / 2, len = zS - zN;
        bx(g, rx * 2 + 0.6, 0.34, len + 0.6, 0, by - 0.17, cz, concD, false); collBox(0, cz, rx * 2 + 0.6, len + 0.6, -3.0, by, 'base_floor');
        // 混凝土地面分缝与轻微色差板
        for (var gx = -4; gx <= 4; gx++) bx(g, 0.025, 0.012, len, gx * 1.15, by + 0.008, cz, seam, false);
        for (var gz = 0; gz < 5; gz++) bx(g, rx * 2, 0.012, 0.025, 0, by + 0.008, zN + 0.7 + gz * 1.45, seam, false);
        // 墙与顶
        bx(g, rx * 2 + 0.6, 3.0, 0.3, 0, by + 1.5, zN - 0.15, conc); collBox(0, zN - 0.15, rx * 2 + 0.6, 0.5, by, by + 3.1, 'base_bw');
        bx(g, 0.3, 3.0, len + 0.6, -rx - 0.15, by + 1.5, cz, conc); collBox(-rx - 0.15, cz, 0.5, len + 0.6, by, by + 3.1, 'base_bw');
        bx(g, 0.3, 3.0, len + 0.6, rx + 0.15, by + 1.5, cz, conc); collBox(rx + 0.15, cz, 0.5, len + 0.6, by, by + 3.1, 'base_bw');
        // 南墙（楼梯口留 x±0.95 门洞）
        bx(g, 4.05, 3.0, 0.3, -3.02, by + 1.5, zS + 0.15, conc); collBox(-3.02, zS + 0.15, 4.05, 0.5, by, by + 3.1, 'base_bw');
        bx(g, 4.05, 3.0, 0.3, 3.02, by + 1.5, zS + 0.15, conc); collBox(3.02, zS + 0.15, 4.05, 0.5, by, by + 3.1, 'base_bw');
        bx(g, 2.1, 0.7, 0.3, 0, by + 2.65, zS + 0.15, conc);
        bx(g, rx * 2 + 0.6, 0.34, len + 0.6, 0, by + 3.17, cz, concD, false);
        // 墙面模板缝 + 对拉螺栓孔（清水混凝土质感，不是纯色平涂）
        for (var wx2 = -4; wx2 <= 4; wx2++) { bx(g, 0.03, 3.0, 0.02, wx2 * 1.15, by + 1.5, zN + 0.01, seam, false); bx(g, 0.02, 3.0, 0.03, -rx + 0.01, by + 1.5, cz + wx2 * 0.7, seam, false); }
        for (var wy2 = 0; wy2 < 3; wy2++) { bx(g, rx * 2, 0.025, 0.02, 0, by + 0.55 + wy2 * 0.95, zN + 0.012, seam, false); bx(g, 0.025, 0.02, len, -rx + 0.012, by + 0.55 + wy2 * 0.95, cz, seam, false); }
        for (var bx2 = -4; bx2 <= 4; bx2++) for (var by2 = 0; by2 < 2; by2++) { var hx = bx2 * 1.15, hy = by + 0.75 + by2 * 1.3; bx(g, 0.05, 0.05, 0.02, hx, hy, zN + 0.016, std(0x30353a, 0.9), false); bx(g, 0.02, 0.05, 0.05, -rx + 0.016, hy, cz + hx * 0.7, std(0x30353a, 0.9), false); }
        // ----- 天窗（唯一自然采光）+ 丁达尔光柱 -----
        var skyX = -1.25, skyZ = -4.35, skyW = 2.05, skyD = 2.55, skyY = by + 3.16;
        // 天窗井（从天花向上凸出 0.55m 的采光井）
        bx(g, skyW + 0.3, 0.7, 0.18, skyX, skyY + 0.3, skyZ - skyD / 2 - 0.08, concL, false); bx(g, skyW + 0.3, 0.7, 0.18, skyX, skyY + 0.3, skyZ + skyD / 2 + 0.08, concL, false);
        bx(g, 0.18, 0.7, skyD + 0.3, skyX - skyW / 2 - 0.08, skyY + 0.3, skyZ, concL, false); bx(g, 0.18, 0.7, skyD + 0.3, skyX + skyW / 2 + 0.08, skyY + 0.3, skyZ, concL, false);
        var skyMat = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, toneMapped: false });
        var skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(skyW, skyD), skyMat); skyPlane.rotation.x = Math.PI / 2; skyPlane.position.set(skyX, skyY + 0.58, skyZ); g.add(skyPlane);
        // 磨砂玻璃格栅（十字窗棂）
        for (var sgx = -1; sgx <= 1; sgx += 2) bx(g, 0.06, 0.08, skyD, skyX + sgx * skyW / 6, skyY + 0.56, skyZ, std(0x4b545c, 0.5, 0.4), false);
        for (var sgz = -1; sgz <= 1; sgz += 2) bx(g, skyW, 0.08, 0.06, skyX, skyY + 0.56, skyZ + sgz * skyD / 6, std(0x4b545c, 0.5, 0.4), false);
        // 光柱：从斜上方天窗斜射到地面床头与桌旁（4 层叠加，丁达尔体积光）
        function beam(x1, y1, z1, x2, y2, z2, r1, r2, op) {
          var a = new THREE.Vector3(x1, y1, z1), b2 = new THREE.Vector3(x2, y2, z2), dv = b2.clone().sub(a), hlen = dv.length();
          var cg = new THREE.CylinderGeometry(r1, r2, hlen, 18, 1, true);
          var cm = new THREE.MeshBasicMaterial({ color: 0xfff1cf, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
          var mesh = new THREE.Mesh(cg, cm); mesh.position.copy(a).add(b2).multiplyScalar(0.5);
          mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().normalize()); mesh.renderOrder = 8; g.add(mesh); return mesh;
        }
        beam(skyX, skyY + 0.5, skyZ, skyX + 1.15, by + 0.05, skyZ + 1.45, 0.42, 1.12, 0.085);
        beam(skyX - 0.18, skyY + 0.5, skyZ + 0.15, skyX + 0.92, by + 0.05, skyZ + 1.8, 0.24, 0.68, 0.07);
        beam(skyX + 0.12, skyY + 0.5, skyZ - 0.2, skyX + 1.38, by + 0.05, skyZ + 1.05, 0.16, 0.45, 0.085);
        // 光柱里的浮尘颗粒
        for (var dp = 0; dp < 42; dp++) { var dk = Math.random(), dpx = skyX + 1.15 * dk + (Math.random() - 0.5) * 0.8, dpy = skyY + 0.3 - (skyY + 0.3 - by) * dk, dpz = skyZ + 1.4 * dk + (Math.random() - 0.5) * 0.7; var dust = new THREE.Mesh(new THREE.SphereGeometry(0.013 + Math.random() * 0.014, 5, 4), new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.55 + Math.random() * 0.35 })); dust.position.set(dpx, dpy, dpz); g.add(dust); }
        // 天窗在地面投下的光斑
        var spotLightPatch = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.3), new THREE.MeshBasicMaterial({ color: 0xfff0cf, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending })); spotLightPatch.rotation.x = -Math.PI / 2; spotLightPatch.position.set(skyX + 1.15, by + 0.02, skyZ + 1.45); g.add(spotLightPatch);
        // ----- 右侧（东侧）：铺瓷砖的独立卫浴间 x 2.05..5.05, z -7.9..-4.55 -----
        var tx0 = 2.05, tx1 = 5.02, tz0 = -7.88, tz1 = -4.58;
        var tileCv = document.createElement('canvas'); tileCv.width = 256; tileCv.height = 256; var tcx = tileCv.getContext('2d');
        tcx.fillStyle = '#dfe7ea'; tcx.fillRect(0, 0, 256, 256); tcx.strokeStyle = '#b4c2c8'; tcx.lineWidth = 8; for (var tl = 0; tl <= 256; tl += 64) { tcx.beginPath(); tcx.moveTo(tl, 0); tcx.lineTo(tl, 256); tcx.stroke(); tcx.beginPath(); tcx.moveTo(0, tl); tcx.lineTo(256, tl); tcx.stroke(); }
        tcx.fillStyle = 'rgba(255,255,255,0.35)'; tcx.fillRect(8, 8, 48, 48); tcx.fillRect(136, 72, 48, 48);
        var tileTex = new THREE.CanvasTexture(tileCv); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(4.2, 5.2); if ('colorSpace' in tileTex && THREE.SRGBColorSpace) tileTex.colorSpace = THREE.SRGBColorSpace;
        var tileMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.35, metalness: 0.05 });
        var tFloor = new THREE.Mesh(new THREE.BoxGeometry(tx1 - tx0, 0.06, tz1 - tz0), tileMat); tFloor.position.set((tx0 + tx1) / 2, by + 0.03, (tz0 + tz1) / 2); tFloor.receiveShadow = true; g.add(tFloor);
        // 瓷砖墙裙（到 1.8m 高）
        var tileWallMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.38, metalness: 0.04 });
        var twH = 1.85;
        var tw1 = new THREE.Mesh(new THREE.BoxGeometry(tx1 - tx0, twH, 0.06), tileWallMat); tw1.position.set((tx0 + tx1) / 2, by + twH / 2, tz0 - 0.02); g.add(tw1);
        var tw2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, twH, tz1 - tz0), tileWallMat); tw2.position.set(tx1 - 0.01, by + twH / 2, (tz0 + tz1) / 2); g.add(tw2);
        // 磨砂玻璃隔断（x=tx0 平面），中间推拉门开口 z -6.05..-5.05
        var frost = new THREE.MeshStandardMaterial({ color: 0xd8edf2, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.42 });
        var gN = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 1.85), frost); gN.position.set(tx0, by + 1.15, -6.98); g.add(gN);
        var gS = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 0.5), frost); gS.position.set(tx0, by + 1.15, -4.82); g.add(gS);
        bx(g, 0.08, 2.35, 0.08, tx0, by + 1.17, -6.06, steel); bx(g, 0.08, 2.35, 0.08, tx0, by + 1.17, -5.04, steel); bx(g, 0.08, 0.08, 3.36, tx0, by + 2.34, (tz0 + tz1) / 2, steel);
        // 磨砂玻璃推拉门扇（半开）
        var slideG = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.2, 0.96), frost); slideG.position.set(tx0 + 0.06, by + 1.12, -6.42); g.add(slideG); bx(g, 0.03, 0.4, 0.05, tx0 + 0.1, by + 1.1, -6.02, steel);
        // 马桶、洗手台、花洒、镜子、毛巾
        cyl(g, 0.24, 0.2, 0.4, 4.45, by + 0.2, -7.25, white, 14); var tb = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.5), white); tb.position.set(4.45, by + 0.44, -7.1); g.add(tb);
        var tank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.18), white); tank.position.set(4.45, by + 0.64, -7.58); g.add(tank);
        bx(g, 0.92, 0.08, 0.5, 4.35, by + 0.82, -5.25, white, true); collBox(4.35, -5.25, 0.95, 0.55, by, by + 0.86, 'base_sink');
        cyl(g, 0.26, 0.22, 0.14, 4.35, by + 0.9, -5.25, std(0xf6fafb, 0.2), 14); cyl(g, 0.03, 0.03, 0.24, 4.35, by + 1.04, -5.48, steel, 8);
        var mir = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.72, 0.86), new THREE.MeshStandardMaterial({ color: 0xcfe8f2, roughness: 0.08, metalness: 0.75 })); mir.position.set(tx1 - 0.06, by + 1.45, -5.25); g.add(mir);
        cyl(g, 0.025, 0.025, 0.45, 3.05, by + 2.18, -6.95, steel, 8); cyl(g, 0.11, 0.07, 0.06, 3.05, by + 1.98, -6.95, std(0xcfd6da, 0.3, 0.7), 12);
        bx(g, 0.05, 0.75, 0.5, 2.12, by + 1.55, -6.9, std(0x7aa6b5, 0.9), false); // 毛巾
        // ----- 左侧：实木书桌（生物学书 + 电脑）+ 桌旁衣柜 -----
        var dz = -4.35, dx0 = -3.55, dy0 = by + 0.86;
        bx(g, 2.15, 0.09, 0.92, dx0, dy0, dz, wood, true); collBox(dx0, dz, 2.2, 0.98, by, dy0, 'base_desk');
        [[-4.45, -4.72], [-2.65, -4.72], [-4.45, -3.98], [-2.65, -3.98]].forEach(function (lg) { bx(g, 0.1, 0.82, 0.1, lg[0], by + 0.41, lg[1], woodD); });
        bx(g, 0.78, 0.5, 0.6, dx0 + 0.52, by + 0.52, dz, woodD, true); bx(g, 0.06, 0.1, 0.2, dx0 + 0.52, by + 0.58, dz + 0.305, steel); // 抽屉柜
        // 电脑：侧透机箱、显示器、键盘、鼠标、耳机
        bx(g, 0.24, 0.46, 0.44, dx0 - 0.78, dy0 + 0.28, dz - 0.12, std(0x222b33, 0.4, 0.5), true);
        bx(g, 0.02, 0.34, 0.3, dx0 - 0.65, dy0 + 0.3, dz - 0.12, std(0x6fe0ff, 0.3, 0.2, 0x1a4a5a));
        bx(g, 0.07, 0.2, 0.07, dx0 - 0.72, dy0 + 0.12, dz, steel); bx(g, 0.68, 0.42, 0.045, dx0 - 0.72, dy0 + 0.48, dz, std(0x121b22, 0.35));
        var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.34), new THREE.MeshBasicMaterial({ color: 0x7fd8f4, toneMapped: false })); scr.position.set(dx0 - 0.72, dy0 + 0.48, dz + 0.026); g.add(scr);
        bx(g, 0.52, 0.025, 0.18, dx0 - 0.72, dy0 + 0.025, dz + 0.28, std(0x2a3238, 0.5)); bx(g, 0.08, 0.03, 0.12, dx0 - 0.3, dy0 + 0.03, dz + 0.28, std(0x39434a, 0.5));
        var hp = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 16, Math.PI), std(0x1c2226, 0.5)); hp.position.set(dx0 - 1.0, dy0 + 0.04, dz - 0.28); hp.rotation.x = Math.PI / 2; g.add(hp);
        // 生物学书堆：厚薄不一、彩色书脊 + 一本摊开的解剖/细胞图谱
        var bioCols = [0x3f6f9f, 0x8a3f3f, 0x3f8a5a, 0xc9a23f, 0x5a4a8a, 0x2f6c72];
        for (var bk = 0; bk < 7; bk++) bx(g, 0.34 + (bk % 2) * 0.03, 0.065, 0.25, dx0 + 0.1 + (bk % 2) * 0.02, dy0 + 0.08 + bk * 0.065, dz - 0.08, std(bioCols[bk % bioCols.length], 0.82));
        bx(g, 0.52, 0.035, 0.36, dx0 + 0.85, dy0 + 0.065, dz + 0.08, std(0xf4f0e4, 0.85)); bx(g, 0.49, 0.02, 0.33, dx0 + 0.85, dy0 + 0.095, dz + 0.08, std(0xdfe9e3, 0.8));
        bx(g, 0.18, 0.02, 0.05, dx0 + 0.85, dy0 + 0.11, dz + 0.08, std(0xc04a4a, 0.7)); // 书签
        // 摊开图谱上的细胞图
        var chart = document.createElement('canvas'); chart.width = 128; chart.height = 96; var chx = chart.getContext('2d'); chx.fillStyle = '#eef4f0'; chx.fillRect(0, 0, 128, 96); chx.strokeStyle = '#4b7d6a'; chx.lineWidth = 3; chx.beginPath(); chx.arc(40, 48, 22, 0, 6.3); chx.stroke(); chx.fillStyle = '#8fcfa8'; chx.beginPath(); chx.arc(40, 48, 12, 0, 6.3); chx.fill(); chx.strokeStyle = '#8a6a4a'; chx.beginPath(); chx.moveTo(75, 28); chx.lineTo(112, 28); chx.moveTo(75, 44); chx.lineTo(108, 44); chx.moveTo(75, 60); chx.lineTo(112, 60); chx.moveTo(75, 76); chx.lineTo(98, 76); chx.stroke();
        var cht = new THREE.CanvasTexture(chart); var chp = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.3), new THREE.MeshBasicMaterial({ map: cht })); chp.rotation.x = -Math.PI / 2; chp.position.set(dx0 + 0.85, dy0 + 0.108, dz + 0.08); g.add(chp);
        // 台灯（暖白，书桌局部）
        cyl(g, 0.08, 0.1, 0.03, dx0 + 0.92, dy0 + 0.03, dz - 0.32, steel, 10); cyl(g, 0.02, 0.02, 0.36, dx0 + 0.92, dy0 + 0.22, dz - 0.32, steel, 8);
        var shade = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.16, 12, 1, true), std(0x2c3640, 0.5)); shade.position.set(dx0 + 0.92, dy0 + 0.42, dz - 0.32); g.add(shade);
        // 椅子（桌前）
        bx(g, 0.52, 0.06, 0.5, dx0 + 0.1, by + 0.48, dz + 0.72, woodD, true); bx(g, 0.52, 0.55, 0.06, dx0 + 0.1, by + 0.78, dz + 0.96, woodD); bx(g, 0.06, 0.48, 0.06, dx0 - 0.1, by + 0.24, dz + 0.72, woodD); bx(g, 0.06, 0.48, 0.06, dx0 + 0.3, by + 0.24, dz + 0.72, woodD);
        // 桌旁衣柜（西墙边，实木高柜，两扇柜门 + 把手）
        var wx0 = -4.62, wz0 = -5.95;
        bx(g, 0.72, 2.15, 1.3, wx0, by + 1.075, wz0, wood, true); collBox(wx0, wz0, 0.78, 1.36, by, by + 2.15, 'base_wardrobe');
        bx(g, 0.04, 1.98, 0.6, wx0 + 0.37, by + 1.09, wz0 - 0.33, woodD); bx(g, 0.04, 1.98, 0.6, wx0 + 0.37, by + 1.09, wz0 + 0.33, woodD);
        bx(g, 0.04, 0.3, 0.04, wx0 + 0.4, by + 1.12, wz0 - 0.07, steel); bx(g, 0.04, 0.3, 0.04, wx0 + 0.4, by + 1.12, wz0 + 0.07, steel);
        // 墙内侧的大床（西墙，深灰金属框架 + 素色被褥叠方正）
        var bdx = -3.85, bdz = -1.75;
        bx(g, 2.05, 0.16, 1.75, bdx, by + 0.3, bdz, std(0x3a4148, 0.55, 0.35), true); collBox(bdx, bdz, 2.1, 1.8, by, by + 0.42, 'base_bed');
        bx(g, 1.95, 0.2, 1.65, bdx, by + 0.48, bdz, std(0xd9dde0, 0.92), true);
        bx(g, 1.1, 0.16, 0.82, bdx - 0.35, by + 0.66, bdz - 0.34, std(0x9aa3ac, 0.92), true); // 叠方正被子
        bx(g, 1.12, 0.05, 0.84, bdx - 0.35, by + 0.75, bdz - 0.34, std(0x7f8992, 0.9), true);
        bx(g, 0.62, 0.14, 0.4, bdx + 0.62, by + 0.64, bdz - 0.55, std(0xf0f0ec, 0.92), true); // 枕头
        [[-4.82, -2.56], [-4.82, -0.94], [-2.88, -2.56], [-2.88, -0.94]].forEach(function (fp) { bx(g, 0.08, 0.52, 0.08, fp[0], by + 0.26, fp[1], steel); });
        // 金属床头栏杆
        for (var br2 = 0; br2 < 5; br2++) bx(g, 0.04, 0.5, 0.04, -4.86, by + 0.62, -2.5 + br2 * 0.36, steel);
        // 角落立式空调 + 大地毯
        bx(g, 0.42, 1.55, 0.42, -4.7, by + 0.78, -0.95, std(0xdfe2e2, 0.55), true); collBox(-4.7, -0.95, 0.5, 0.5, by, by + 1.55, 'base_ac');
        bx(g, 0.34, 0.12, 0.03, -4.7, by + 1.4, -0.72, std(0x202a30, 0.4));
        var rugM = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.025, 2.0), std(0x565d64, 0.96)); rugM.position.set(-0.5, by + 0.02, -3.0); g.add(rugM);
        // 混凝土顶灯（极暗应急灯，不抢天窗主体）
        addLight(g, skyX + 0.3, by + 2.7, skyZ + 0.3, 0xfff1d6, 0.75, 12);
        addLight(g, dx0 + 0.8, dy0 + 0.5, dz - 0.3, 0xffe8c0, 0.35, 4.5);
        addLight(g, 0, 2.2, 4.9, 0xffd9a0, 0.35, 5.5);
      }
    });

    // ---------- 4. 便利店 ----------
    I.defs.push({
      id: 'convenience', name: '便利店', w: 11, d: 8, h: 3.0,
      entry: { x: 0, z: 3.2, y: 0.1, ry: 0 }, exitPos: { x: -900, z: 300 + 8.5, y: 0.2, ry: Math.PI },
      build: function (g, def) {
        shell(g, 11, 8, 4.2, { floor: 0xd9dde0, wall: 0xf4f6f7 });
        // 地砖格线
        for (var i = -2; i <= 2; i++) { bx(g, 11, 0.01, 0.03, 0, 0.012, i * 1.6, std(0xb8c0c6, 0.3), false); bx(g, 0.03, 0.01, 8, i * 2.2, 0.012, 0, std(0xb8c0c6, 0.3), false); }
        // 货架两排（中岛双面货架：薄背板 + 层板 + 瓶/袋/罐/盒混摆 + 价签 + 分类头牌）
        var prod = [0xd85a4a, 0x4a88c0, 0xe8b646, 0x5aa86a, 0xc87ad0, 0xf0f0f0, 0xef8a3a];
        for (var r = 0; r < 2; r++) {
          var rx = -2.6 + r * 3.0;
          bx(g, 0.14, 1.66, 4.4, rx, 0.85, -1.2, std(0xe8eaec, 0.6), true);
          bx(g, 0.9, 0.12, 4.4, rx, 0.07, -1.2, std(0xcfd4d8, 0.6), true);
          for (var sh0 = 0; sh0 < 4; sh0++) bx(g, 0.84, 0.05, 4.4, rx, 0.2 + sh0 * 0.38, -1.2, std(0xf2f4f5, 0.5), false);
          bx(g, 0.2, 0.26, 4.44, rx, 1.8, -1.2, r ? std(0xd85a4a, 0.6) : std(0x1f6a5a, 0.6), false);
          bx(g, 0.21, 0.1, 4.2, rx, 1.8, -1.2, std(0xfff6e0, 0.5), false);
          for (var sh = 0; sh < 4; sh++) {
            for (var k = 0; k < 9; k++) {
              var side = k % 2 ? 1 : -1;
              gStock(g, prod, rx + side * 0.28, 0.23 + sh * 0.38, -2.9 + k * 0.46, k * 3 + sh + r * 2, 0.8);
            }
            for (var pt = 0; pt < 3; pt++) gPriceTag(g, rx + (pt % 2 ? 0.435 : -0.435), 0.2 + sh * 0.38 - 0.02, -2.6 + pt * 1.4, 0.16);
          }
          collBox(rx, -1.2, 1.0, 4.5, 0, 1.7, 'shelf');
        }
        // 收银台（右前）
        bx(g, 2.8, 1.0, 0.8, 3.4, 0.5, 1.8, std(0x5a6a78, 0.5), true); collBox(3.4, 1.8, 2.9, 0.9, 0, 1.0, 'counter');
        bx(g, 3.0, 0.06, 0.9, 3.4, 1.03, 1.8, std(0xdfe4e8, 0.4));
        // 收银机
        bx(g, 0.5, 0.4, 0.4, 2.6, 1.25, 1.7, std(0x2c3238, 0.5));
        // 关东煮保温格（咕嘟咕嘟）
        bx(g, 1.1, 0.3, 0.55, 3.9, 1.2, 1.75, std(0xb9c2c8, 0.3, 0.7));
        for (var o = 0; o < 6; o++) cyl(g, 0.07, 0.07, 0.06, 3.6 + (o % 3) * 0.22, 1.37, 1.65 + Math.floor(o / 3) * 0.2, std([0xe8c07a, 0xf4f0e0, 0xd8905a][o % 3], 0.6), 8);
        def.odenPos = { x: 3.9, y: 1.45, z: 1.75 };
        // 冰柜（左墙）
        bx(g, 0.8, 1.9, 2.6, -4.9, 0.95, 1.4, std(0xcfe6f2, 0.25, 0.3)); collBox(-4.9, 1.4, 0.9, 2.7, 0, 1.9, 'freezer');
        bx(g, 0.82, 1.2, 2.4, -4.9, 1.2, 1.4, std(0x9ac8e0, 0.1, 0.2));
        // 考据：小方趣生活1 第4章 便利店：饭团/三明治冷柜 + 热饮保温柜（贴墙靠边，不堵货架与收银台）
        bx(g, 0.8, 1.6, 1.4, -4.9, 0.8, -2.4, std(0xcfe6f2, 0.25, 0.3), true);
        bx(g, 0.06, 1.3, 1.2, -4.52, 0.85, -2.4, std(0x9ac8e0, 0.1, 0.2));
        for (var dl = 0; dl < 2; dl++) { bx(g, 0.3, 0.05, 1.1, -4.48, 0.35 + dl * 0.5, -2.4, std(0xf2f4f6, 0.4)); for (var dk2 = 0; dk2 < 4; dk2++) gBottle(g, -4.46, 0.38 + dl * 0.5, -2.8 + dk2 * 0.26, [0xf2d8a8, 0xe8b646, 0x7fc97a, 0xd85a6a][dk2], 0.7); }
        bx(g, 0.7, 1.7, 0.7, 4.9, 0.85, -2.8, std(0x3a2a1a, 0.6), true);
        bx(g, 0.05, 1.3, 0.5, 4.56, 0.95, -2.8, std(0xe8c07a, 0.3, 0.1, 0x6a3a14));
        for (var hc = 0; hc < 4; hc++) cyl(g, 0.05, 0.05, 0.2, 4.56, 0.5 + Math.floor(hc / 2) * 0.5, -2.95 + (hc % 2) * 0.3, std([0xd85a3a, 0x4a8ac0][hc % 2], 0.5), 8);
        // 门口购物篮 + 促销小黑板
        gBasket(g, 1.5, 0.07, 2.65, 0x1f6a5a); gBasket(g, 1.5, 0.31, 2.65, 0x1f6a5a);
        signPlane(g, '今日特价 · 关东煮 5 折', 4.1, 2.35, 2.28, Math.PI, 2.6, 0.5, { bg: '#c8452f', fg: '#fff6e0', size: 36 });
        // 门口欢迎垫 + 收银台/货架交互
        bx(g, 2.0, 0.02, 1.0, 0, 0.015, 3.4, std(0x5a7a9a, 0.9), false);
        // R23：门口角落盆栽 + 侧墙挂画 + 货架上方墨绿灯带（贴墙，不堵门口走道）
        decoPlant(g, -4.6, 0, 2.6, 0.85);
        picture(g, '今日鲜食', '新鲜到店', 5.4, 1.9, 0.4, Math.PI / 2, 1.3, 0.9, '#1f6a5a');
        decoStrip(g, 0, 2.15, -3.84, 6.4, 0x2f8a6e);
        spot(def, 'clerk', 2.6, 2.7, 2.0, '和店员说话 / 买东西', 'talk_shop');
        spot(def, 'shelf', -1.1, -1.2, 2.0, '看看货架', 'shop');
        spot(def, 'oden', 3.4, 2.6, 1.8, '关东煮（来一串）', 'oden');
        spot(def, 'exit', 0, 3.3, 1.7, '离开便利店', 'exit');
        signPlane(g, '24 小时便利 · 栖霞店', 0, 2.55, -3.85, 0, 4.6, 0.7, { bg: '#1f6a5a', fg: '#f4fff8', size: 44 });
        addLight(g, 0, 2.6, 0, 0xf4f8ff, 1.0, 16);
        addLight(g, -3, 2.6, 0, 0xeaf4ff, 0.6, 12);
      }
    });

    // ---------- 5. 比多饭 ----------
    I.defs.push({
      id: 'biduofan', name: '比多饭', w: 10, d: 8, h: 3.0,
      entry: { x: 0, z: 3.2, y: 0.1, ry: 0 }, exitPos: { x: -898, z: 345 + 7.5, y: 0.2, ry: Math.PI },
      build: function (g, def) {
        shell(g, 10, 8, 4.2, { floor: 0xd8c6a8, wall: 0xf6ecd8 });
        // 地砖
        for (var i = -2; i <= 2; i++) bx(g, 10, 0.01, 0.04, 0, 0.012, i * 1.5, std(0xb8a584, 0.3), false);
        // 后厨出餐台（北墙）
        bx(g, 6.5, 1.05, 0.9, 0, 0.52, -3.0, std(0xc9954a, 0.55), true); collBox(0, -3.0, 6.6, 1.0, 0, 1.05, 'counter');
        bx(g, 6.7, 0.08, 1.0, 0, 1.08, -3.0, std(0xe8e2d6, 0.4));
        // 菜单灯箱
        signPlane(g, '比多饭 · 招牌咖喱炸鸡饭', 0, 2.45, -3.82, 0, 6.0, 0.85, { bg: '#8a2f1e', fg: '#ffe9a8', size: 46 });
        // 菜单小字（用文字纹理三块）
        ['咖喱炸鸡饭 18', '照烧鸡腿饭 16', '番茄牛腩饭 20'].forEach(function (t, k) {
          signPlane(g, t, -2.2 + k * 2.2, 1.95, -3.83, 0, 1.9, 0.42, { bg: '#fff3d8', fg: '#7a2a14', size: 34 });
        });
        // 餐桌 3 张（左前）
        [[-3.2, 1.2], [-3.2, -0.6], [0.2, 1.4]].forEach(function (p, k) {
          bx(g, 1.5, 0.08, 0.9, p[0], 0.75, p[1], std(0xd8a45a, 0.5), true);
          bx(g, 0.1, 0.72, 0.1, p[0] - 0.55, 0.36, p[1], std(0x8a8a8a, 0.4, 0.5)); bx(g, 0.1, 0.72, 0.1, p[0] + 0.55, 0.36, p[1], std(0x8a8a8a, 0.4, 0.5));
          collBox(p[0], p[1], 1.6, 1.0, 0, 0.8, 'table');
          // 调味瓶 + 纸巾盒
          cyl(g, 0.05, 0.05, 0.16, p[0] - 0.3, 0.87, p[1], std(0xc84a3a, 0.4), 8);
          bx(g, 0.22, 0.12, 0.14, p[0] + 0.35, 0.85, p[1] + 0.05, std(0xf0f0f0, 0.7));
        });
        // 椅子
        [[-3.9, 1.2], [-2.5, 1.2], [-3.9, -0.6], [-2.5, -0.6], [0.9, 1.4]].forEach(function (p) {
          bx(g, 0.42, 0.06, 0.42, p[0], 0.46, p[1], std(0xb07a3a, 0.6)); bx(g, 0.42, 0.45, 0.06, p[0] + (p[0] < -2.9 ? -0.18 : 0.18), 0.72, p[1], std(0xb07a3a, 0.6));
        });
        // 后厨门帘
        bx(g, 2.2, 1.9, 0.1, 3.2, 1.6, -3.1, std(0x3a2a1a, 0.9));
        for (var cl = 0; cl < 3; cl++) bx(g, 0.66, 1.1, 0.04, 2.55 + cl * 0.68, 1.45, -3.03, std(0xb02a1e, 0.9));
        // 考据：小方趣生活1 第3章 比多饭：外卖打包袋摞（出餐台一端，不堵点餐位）
        for (var pb = 0; pb < 3; pb++) bx(g, 0.34, 0.3, 0.2, -2.8 + pb * 0.05, 1.18 + pb * 0.16, -2.9, std(0xe8b646, 0.8));
        bx(g, 0.3, 0.05, 0.18, -2.7, 1.66, -2.9, std(0xf2ead0, 0.8));
        // 饮品冰柜
        bx(g, 1.0, 1.9, 2.0, 4.2, 0.95, -0.6, std(0xcfe6f2, 0.25, 0.3)); collBox(4.2, -0.6, 1.1, 2.1, 0, 1.9, 'fridge2');
        // R23：角落盆栽 + 左墙挂画 + 出餐台暖光灯带（贴墙，不堵点餐位与门口）
        decoPlant(g, -4.4, 0, -2.6, 0.85);
        picture(g, '招牌咖喱', '现炸鸡腿', -4.9, 1.9, 0.6, Math.PI / 2, 1.4, 1.0, '#8a2f1e');
        decoStrip(g, 0, 1.5, -3.86, 6.2, 0xffc87a);
        spot(def, 'order', 0, -1.9, 2.0, '点餐（咖喱炸鸡饭）', 'talk_shop');
        spot(def, 'exit', 0, 3.3, 1.7, '离开比多饭', 'exit');
        addLight(g, 0, 2.5, 0, 0xfff0d0, 1.0, 15);
        addLight(g, -2.5, 2.5, -0.4, 0xffe4b8, 0.5, 11);
      }
    });

    // ---------- 6. 方岛学院 · 教室 ----------
    I.defs.push({
      id: 'classroom', name: '五（3）班教室', w: 16, d: 10, h: 3.2,
      entry: { x: 0, z: 4.15, y: 0.1, ry: 0 }, exitPos: { x: 620, z: -616, y: 0.2, ry: Math.PI },
      build: function (g, def) {
        shell(g, 16, 10, 4.6, { floor: 0xd9c7a6, wall: 0xf2f4ee, doorW: 2.3 });
        // 墙裙（西墙留出窗洞，不遮挡窗外操场）
        bx(g, 16, 0.9, 0.06, 0, 0.45, -4.97, std(0x8fb8a8, 0.7));
        for (var skz = 0; skz < 2; skz++) {
          var sz0 = skz === 0 ? -3.85 : 3.85, slen = skz === 0 ? 2.2 : 2.2;
          bx(g, 0.06, 0.9, slen, -7.97, 0.45, sz0, std(0x8fb8a8, 0.7));
        }
        bx(g, 0.06, 0.9, 2.2, -7.97, 0.45, 0, std(0x8fb8a8, 0.7));
        bx(g, 0.06, 0.9, 10, 7.97, 0.45, 0, std(0x8fb8a8, 0.7));
        // 黑板（北墙）+ 粉笔槽 —— R61：中央嵌入多媒体交互大屏
        bx(g, 7.4, 2.0, 0.1, 0, 2.0, -4.92, std(0x2c5a44, 0.85));
        bx(g, 7.6, 0.1, 0.22, 0, 1.0, -4.83, std(0xc9a878, 0.6));
        signPlane(g, '方岛学院 · 五（3）班', 0, 3.15, -4.9, 0, 3.4, 0.42, { bg: '#f2f4ee', fg: '#335544', size: 34 });
        // 左侧粉笔板书（平方/立方/幂）
        signPlane(g, '平方 a² · 立方 a³', -2.55, 2.05, -4.86, 0, 2.0, 0.42, { bg: '#2c5a44', fg: '#f2f6ee', size: 32 });
        signPlane(g, '3² = 9   4³ = 64', -2.55, 1.55, -4.86, 0, 2.0, 0.36, { bg: '#2c5a44', fg: '#f7dfa0', size: 30 });
        signPlane(g, '今日值日：方方', 2.55, 2.35, -4.86, 0, 1.9, 0.32, { bg: '#2c5a44', fg: '#f2f6ee', size: 28 });
        signPlane(g, '第三节 · 数学', 2.55, 1.95, -4.86, 0, 1.9, 0.3, { bg: '#2c5a44', fg: '#cfe8ff', size: 28 });
        // 多媒体交互大屏（可点亮）
        var sbCv = document.createElement('canvas'); sbCv.width = 1024; sbCv.height = 576; var sbx = sbCv.getContext('2d');
        var sgr = sbx.createLinearGradient(0, 0, 1024, 576); sgr.addColorStop(0, '#0e3f63'); sgr.addColorStop(0.55, '#156b93'); sgr.addColorStop(1, '#0d3150');
        sbx.fillStyle = sgr; sbx.fillRect(0, 0, 1024, 576);
        sbx.fillStyle = '#ffd35a'; sbx.fillRect(46, 42, 8, 76); sbx.fillStyle = '#fff'; sbx.font = 'bold 56px "Microsoft YaHei",sans-serif'; sbx.fillText('分数的意义', 74, 96);
        sbx.fillStyle = '#9fe8ff'; sbx.font = '30px "Microsoft YaHei",sans-serif'; sbx.fillText('把一个整体平均分成若干份，这样的一份或几份', 74, 144);
        // 饼图
        for (var pi = 0; pi < 4; pi++) { sbx.fillStyle = ['#ffd35a', '#ff8a6a', '#7fe3a5', '#8fc6ff'][pi]; sbx.beginPath(); sbx.moveTo(250, 350); sbx.arc(250, 350, 118, pi * Math.PI / 2, (pi + 1) * Math.PI / 2); sbx.closePath(); sbx.fill(); sbx.strokeStyle = '#0d3150'; sbx.lineWidth = 6; sbx.stroke(); }
        sbx.fillStyle = '#fff'; sbx.font = 'bold 44px "Microsoft YaHei",sans-serif'; sbx.fillText('1/4', 486, 320); sbx.font = '34px "Microsoft YaHei",sans-serif'; sbx.fillStyle = '#ffe9a8'; sbx.fillText('每份是整体的四分之一', 486, 378);
        sbx.fillStyle = 'rgba(255,255,255,0.12)'; sbx.fillRect(486, 410, 460, 4); sbx.fillStyle = '#b9f0ff'; sbx.font = '28px "Microsoft YaHei",sans-serif'; sbx.fillText('方岛学院 · 智慧课堂 5.0', 486, 456);
        var sbTex = new THREE.CanvasTexture(sbCv); if ('colorSpace' in sbTex && THREE.SRGBColorSpace) sbTex.colorSpace = THREE.SRGBColorSpace;
        bx(g, 3.36, 1.86, 0.12, 0, 2.02, -4.86, std(0x16222c, 0.35));
        var sb = new THREE.Mesh(new THREE.PlaneGeometry(3.16, 1.66), new THREE.MeshBasicMaterial({ map: sbTex, toneMapped: false })); sb.position.set(0, 2.02, -4.79); g.add(sb); def._smartboard = sb;
        // 中控讲台：显示器、感应区、音箱
        bx(g, 2.0, 0.86, 0.86, 0, 0.43, -4.05, std(0xb9885a, 0.55), true); collBox(0, -4.05, 2.1, 0.96, 0, 0.86, 'podium');
        bx(g, 0.7, 0.06, 0.42, 0, 0.9, -4.05, std(0x2a333a, 0.45));
        bx(g, 0.56, 0.34, 0.03, 0, 1.08, -4.08, std(0x101a22, 0.35));
        var cs = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.28), new THREE.MeshBasicMaterial({ color: 0x8fe7ff, toneMapped: false })); cs.position.set(0, 1.08, -4.06); g.add(cs);
        bx(g, 0.24, 0.2, 0.06, -0.55, 1.0, -4.0, std(0x1c2b36, 0.4)); bx(g, 0.18, 0.14, 0.02, -0.55, 1.0, -3.97, std(0x6fe0ff, 0.3, 0.2, 0x1a4a5a));
        bx(g, 0.3, 0.5, 0.2, -4.8, 2.7, -4.6, std(0x222c34, 0.6)); bx(g, 0.3, 0.5, 0.2, 4.8, 2.7, -4.6, std(0x222c34, 0.6));
        bx(g, 1.3, 1.05, 0.5, -5.3, 0.55, -4.6, std(0xb9885a, 0.6), true); collBox(-5.3, -4.6, 1.4, 0.58, 0, 1.1, 'teacher_cab');
        for (var tcb = 0; tcb < 3; tcb++) bx(g, 1.18, 0.05, 0.46, -5.3, 0.25 + tcb * 0.32, -4.58, std(tcb % 2 ? 0xd9c2a2 : 0xc9b08c, 0.7));
        // R61：全班 50 人 = 10 列 × 5 排课桌椅（双人过道在中间，两侧留窗边通道）
        var deskMat = std(0xd8b27a, 0.55), legMat = std(0x7b8790, 0.4, 0.5), frameMat = std(0x5d666d, 0.45, 0.55);
        var colsX = [-6.1, -4.9, -3.7, -2.5, -1.35, 1.35, 2.5, 3.7, 4.9, 6.1];
        var rowsZ = [-2.2, -0.75, 0.7, 2.15, 3.55];
        var bookCols = [0x4a88c0, 0xd85a4a, 0x5fae6a, 0xe8b646, 0x7f6fc0, 0xe07fae];
        def.deskCount = 0;
        for (var row = 0; row < 5; row++) for (var col = 0; col < 10; col++) {
          var dx = colsX[col], dz = rowsZ[row], dcol = row * 10 + col;
          def.deskCount++;
          // 桌面 / 桌斗 / 金属桌腿 + 横撑
          bx(g, 1.0, 0.055, 0.58, dx, 0.73, dz, deskMat, true);
          bx(g, 0.9, 0.16, 0.46, dx, 0.61, dz - 0.01, std(0xc79f6a, 0.62));
          bx(g, 0.84, 0.035, 0.4, dx, 0.675, dz - 0.02, std(0x45382b, 0.88));
          bx(g, 0.94, 0.14, 0.035, dx, 0.61, dz + 0.245, std(0xd2aa74, 0.55));
          bx(g, 0.16, 0.028, 0.03, dx, 0.61, dz + 0.275, std(0x8a9096, 0.35, 0.65));
          bx(g, 0.05, 0.7, 0.05, dx - 0.43, 0.36, dz - 0.2, frameMat); bx(g, 0.05, 0.7, 0.05, dx + 0.43, 0.36, dz - 0.2, frameMat);
          bx(g, 0.05, 0.7, 0.05, dx - 0.43, 0.36, dz + 0.2, frameMat); bx(g, 0.05, 0.7, 0.05, dx + 0.43, 0.36, dz + 0.2, frameMat);
          bx(g, 0.86, 0.04, 0.04, dx, 0.18, dz - 0.2, frameMat);
          // 抽屉里各有东西：课本、练习册、彩色笔袋、水杯或试卷，排列按座位变化
          bx(g, 0.3, 0.06, 0.24, dx - 0.23, 0.715, dz - 0.02, std(bookCols[dcol % 6], 0.82));
          bx(g, 0.27, 0.045, 0.21, dx - 0.22, 0.765, dz - 0.02, std([0xf2efe4, 0xf6d98a, 0xd5e8f5, 0xf4c7d8][dcol % 4], 0.86));
          bx(g, 0.24, 0.08, 0.15, dx + 0.2, 0.735, dz + 0.01, std([0xff8fb8, 0x7fc97a, 0x6fb8e8, 0xf2b84a][dcol % 4], 0.72));
          bx(g, 0.21, 0.022, 0.13, dx + 0.2, 0.79, dz + 0.01, std(0x37485a, 0.5));
          if (dcol % 3 === 0) bx(g, 0.075, 0.11, 0.075, dx + 0.02, 0.735, dz - 0.13, std(0x6fb8e8, 0.3, 0.2));
          if (dcol % 4 === 1) bx(g, 0.25, 0.025, 0.19, dx + 0.02, 0.73, dz - 0.11, std(0xf8f4e8, 0.9));
          // 椅子（座面 + 靠背 + 双腿）
          bx(g, 0.48, 0.045, 0.44, dx, 0.44, dz + 0.65, std(0xa58352, 0.6), true);
          bx(g, 0.48, 0.44, 0.05, dx, 0.68, dz + 0.86, std(0xa58352, 0.6));
          bx(g, 0.04, 0.42, 0.04, dx - 0.2, 0.22, dz + 0.64, frameMat); bx(g, 0.04, 0.42, 0.04, dx + 0.2, 0.22, dz + 0.64, frameMat);
          bx(g, 0.04, 0.44, 0.04, dx - 0.2, 0.22, dz + 0.86, frameMat); bx(g, 0.04, 0.44, 0.04, dx + 0.2, 0.22, dz + 0.86, frameMat);
          // 桌面书本 / 练习册 / 笔盒
          if (dcol % 2 === 0) bx(g, 0.3, 0.035, 0.22, dx - 0.24, 0.775, dz, std(bookCols[(dcol + 2) % 6], 0.82));
          if (dcol % 3 === 0) bx(g, 0.21, 0.02, 0.27, dx + 0.12, 0.765, dz - 0.03, std(0xf7f4ea, 0.9));
          if (dcol % 2 === 1) bx(g, 0.18, 0.045, 0.1, dx + 0.1, 0.78, dz + 0.12, std([0xffc94a, 0x7fc97a, 0xff8fb8][dcol % 3], 0.65));
          // 每个座位碰撞：桌子+椅子分别给碰撞盒，不能从桌子里钻过去
          collBox(dx, dz, 0.98, 0.56, 0, 0.78, 'desk_' + dcol);
          collBox(dx, dz + 0.72, 0.5, 0.5, 0, 0.9, 'chair_' + dcol);
        }
        // 小方的座位（第三排左起第五列，桌面铺蓝色桌垫，靠中间过道）
        def.myDesk = { x: -1.35, z: rowsZ[2] + 0.22 };
        bx(g, 0.46, 0.02, 0.34, -1.35, 0.765, rowsZ[2], std(0x77c8e0, 0.7), false);
        // 西墙四扇大窗 —— 透出真实校园操场：塑胶跑道、足球场、旗杆、教学楼、绿树
        function makePlaygroundTex(offset) {
          var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640; var x = cv.getContext('2d');
          var sky = x.createLinearGradient(0, 0, 0, 420); sky.addColorStop(0, '#4ea8e8'); sky.addColorStop(0.55, '#9bd4f7'); sky.addColorStop(1, '#dff3ff'); x.fillStyle = sky; x.fillRect(0, 0, 1024, 640);
          // 云
          [[130 + offset * 40, 92, 78], [410 + offset * 15, 64, 60], [700 - offset * 30, 110, 86], [900 + offset * 20, 72, 52]].forEach(function (c) {
            for (var k = 0; k < 6; k++) { var rg = x.createRadialGradient(c[0] + (k - 2.5) * c[2] * 0.45, c[1] + (k % 2) * 12, 4, c[0] + (k - 2.5) * c[2] * 0.45, c[1] + (k % 2) * 12, c[2] * 0.78); rg.addColorStop(0, 'rgba(255,255,255,0.96)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.beginPath(); x.arc(c[0] + (k - 2.5) * c[2] * 0.45, c[1] + (k % 2) * 12, c[2] * 0.78, 0, 6.3); x.fill(); }
          });
          // 远处教学楼 + 钟楼
          x.fillStyle = '#e9e2d4'; x.fillRect(60, 190, 250, 190); x.fillStyle = '#c9d9e6'; for (var wy = 0; wy < 4; wy++) for (var wx = 0; wx < 7; wx++) x.fillRect(76 + wx * 32, 208 + wy * 36, 20, 22);
          x.fillStyle = '#d6cbb8'; x.fillRect(330, 160, 130, 220); x.fillStyle = '#8a5a3a'; x.fillRect(322, 148, 146, 16); x.fillStyle = '#fff7e0'; x.beginPath(); x.arc(395, 196, 22, 0, 6.3); x.fill(); x.strokeStyle = '#6b4a32'; x.lineWidth = 4; x.stroke();
          x.fillStyle = '#7fb36a'; x.fillRect(0, 370, 1024, 270); x.fillStyle = '#6ba55a'; x.fillRect(0, 420, 1024, 220);
          // 红色塑胶跑道椭圆
          x.strokeStyle = '#c95845'; x.lineWidth = 80; x.beginPath(); x.ellipse(512, 560, 470, 180, 0, Math.PI, Math.PI * 2); x.stroke();
          x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 3; [42, 62].forEach(function (yy) { x.beginPath(); x.ellipse(512, 560, 480, 180 + yy * 0.2, 0, Math.PI, Math.PI * 2); x.stroke(); });
          // 足球场 + 球门 + 中圈
          x.fillStyle = '#4f9f54'; x.beginPath(); x.ellipse(512, 548, 330, 102, 0, 0, Math.PI); x.fill();
          x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 4; x.beginPath(); x.ellipse(512, 548, 70, 22, 0, 0, 6.3); x.stroke(); x.beginPath(); x.moveTo(512, 446); x.lineTo(512, 620); x.stroke();
          x.strokeStyle = '#f4f4f4'; x.lineWidth = 6; x.strokeRect(742, 486, 70, 44); x.strokeRect(-10, 446, 70, 44);
          // 旗杆 + 五星红旗（远景）
          x.fillStyle = '#d9dde2'; x.fillRect(610, 250, 5, 180); x.fillStyle = '#e3342f'; x.beginPath(); x.moveTo(615, 256); x.lineTo(676, 266); x.lineTo(615, 288); x.closePath(); x.fill();
          // 跑道上的同学（浅蓝方块小人）
          for (var s = 0; s < 14; s++) { var px = 150 + (s * 61 + offset * 47) % 720, py = 512 + (s % 3) * 22; x.fillStyle = ['#66c7ea', '#79d4ef', '#59b8df'][s % 3]; x.fillRect(px, py - 18, 12, 16); x.fillRect(px + 2, py - 2, 3, 10); x.fillRect(px + 7, py - 2, 3, 10); x.fillStyle = '#1f2d3a'; x.fillRect(px + 2, py - 14, 2, 2); x.fillRect(px + 7, py - 14, 2, 2); }
          // 树
          [[40, 410, 62], [92, 420, 46], [985, 396, 70], [930, 420, 52], [420, 404, 38], [560, 398, 34]].forEach(function (t) { x.fillStyle = '#6b4a2f'; x.fillRect(t[0] - 5, t[1] - 10, 10, 60); x.fillStyle = '#3f8f4f'; x.beginPath(); x.arc(t[0], t[1] - 36, t[2], 0, 6.3); x.fill(); x.fillStyle = '#57ad63'; x.beginPath(); x.arc(t[0] - t[2] * 0.3, t[1] - 52, t[2] * 0.62, 0, 6.3); x.fill(); });
          var tx = new THREE.CanvasTexture(cv); if ('colorSpace' in tx && THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
          return tx;
        }
        var winZ = [-3.25, -1.1, 1.05, 3.2];
        for (var wi = 0; wi < winZ.length; wi++) {
          var wz = winZ[wi], ww = 1.72, wh = 1.95, wy = 2.08;
          // 窗框与窗台
          // R66：原窗景平面放在 -7.9，正好落进 shell 西墙实体盒（-8.15..-7.85）内部被墙面挡住；
          // 前移到内墙皮之外 -7.80，并双面渲染，四扇大窗才真正能看见操场。
          bx(g, 0.12, 0.1, ww + 0.16, -7.78, wy - wh / 2 - 0.05, wz, std(0xf4f1e8, 0.55));
          bx(g, 0.1, 0.1, ww + 0.16, -7.78, wy + wh / 2 + 0.05, wz, std(0xf4f1e8, 0.55));
          bx(g, 0.1, wh + 0.2, 0.1, -7.78, wy, wz - ww / 2 - 0.03, std(0xf4f1e8, 0.55));
          bx(g, 0.1, wh + 0.2, 0.1, -7.78, wy, wz + ww / 2 + 0.03, std(0xf4f1e8, 0.55));
          bx(g, 0.07, wh, 0.055, -7.74, wy, wz, std(0xece7da, 0.55));
          var view = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: makePlaygroundTex(wi), toneMapped: false, side: THREE.DoubleSide }));
          view.position.set(-7.80, wy, wz); view.rotation.y = Math.PI / 2; g.add(view);
          // 玻璃反光层（极淡，不遮窗景）
          var glz = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), XF.world.glass.mat('pane'));
          glz.position.set(-7.76, wy, wz); glz.rotation.y = Math.PI / 2; g.add(glz);
          // 窗台盆栽
          if (wi % 2 === 0) { bx(g, 0.22, 0.2, 0.24, -7.78, wy - wh / 2 + 0.15, wz - 0.55, std(0xb86a48, 0.8)); decoPlant(g, -7.78, wy - wh / 2 + 0.24, wz - 0.55, 0.28); }
        }
        // 教室后墙：荣誉墙 + 板报 + 课程表
        picture(g, '少年英雄榜', '方岛学院', 0, 2.1, 4.94, Math.PI, 2.6, 1.2, '#8a4a2a');
        picture(g, '好好学习', '天天向上', -3.8, 2.1, 4.94, Math.PI, 1.6, 1.0, '#4a7a8a');
        bx(g, 1.8, 1.4, 0.06, 5.2, 2.0, 4.94, std(0xf2f4ee, 0.8));
        for (var st = 0; st < 9; st++) { var stx = 4.6 + (st % 3) * 0.6, sty = 1.6 + Math.floor(st / 3) * 0.42; var star = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: [0xffd23f, 0xff8fb8, 0x7fc97a][st % 3] })); star.position.set(stx, sty, 4.88); g.add(star); }
        signPlane(g, '班级之星 · 评比栏', 5.2, 2.7, 4.94, Math.PI, 1.7, 0.34, { bg: '#8a4a2a', fg: '#ffe9b8', size: 32 });
        signPlane(g, '课程表 · 周一至周五', 2.4, 2.2, 4.94, Math.PI, 1.9, 0.9, { bg: '#f2f4ee', fg: '#335544', size: 30 });
        // 右侧书柜与置物架（贴右墙，不挡过道）
        bx(g, 0.5, 1.8, 2.0, 7.65, 0.9, 1.8, std(0x9a7b5b, 0.7)); collBox(7.65, 1.8, 0.6, 2.1, 0, 1.8, 'shelf3');
        bx(g, 0.5, 1.6, 1.4, 7.65, 0.8, -1.4, std(0x9a7b5b, 0.7)); collBox(7.65, -1.4, 0.6, 1.5, 0, 1.6, 'shelf4');
        bx(g, 1.2, 0.4, 0.3, 6.6, 2.75, -4.7, std(0xf0f0f0, 0.6));
        decoPlant(g, -7.2, 0, -4.3, 0.95);
        decoPlant(g, 7.3, 0, 4.2, 0.85);
        decoPlant(g, 7.65, 1.82, 1.8, 0.55);
        decoStrip(g, 0, 3.15, -4.92, 6.2, 0xfff0c8);
        // 交互点：保留原有剧情锚点位置，新增多媒体黑板 / 窗外操场 / 小方课桌
        spot(def, 'teacher', 0, -3.2, 2.2, '上课 / 和老师说话', 'talk_teacher');
        spot(def, 'class_seat', -1.35, 1.55, 1.9, '坐到座位上', 'sit_seat');
        spot(def, 'exit', 0, 4.25, 1.8, '走出教室', 'exit');
        spot(def, 'multimedia', 0, -3.65, 2.0, '多媒体黑板 · 打开课件', function () {
          var on = !def._sbOn; def._sbOn = on;
          if (def._smartboard) def._smartboard.material.color.setHex(on ? 0xffffff : 0x445566);
          if (XF.ui.hud) XF.ui.hud.toast(on ? '多媒体大屏：分数的意义 · 智慧课堂已连线' : '多媒体大屏息屏');
        });
        spot(def, 'window_view', -6.3, -1.1, 2.2, '看看窗外的操场', function () {
          if (XF.ui.hud) XF.ui.hud.toast('窗外是方岛学院大操场：红色跑道、绿茵场、旗杆和正在上体育课的同学');
        });
        addLight(g, -3.0, 3.3, -1.0, 0xf6fbff, 0.95, 16);
        addLight(g, 3.0, 3.3, 1.5, 0xfff6e6, 0.85, 16);
        addLight(g, 0, 3.0, -3.8, 0xfff0d0, 0.55, 9);
      }
    });

    // ---------- 6B. 3号岛警校 · 307 宿舍（R61 按《小方趣生活2》第83章研学奇袭）----------
    I.defs.push({
      id: 'police_dorm307', name: '3号岛警校 · 307 宿舍', w: 8.4, d: 6.4, h: 3.0,
      entry: { x: 0, z: 2.35, y: 0.1, ry: 0 }, exitPos: null,
      build: function (g, def) {
        shell(g, 8.4, 6.4, 3.05, { floor: 0xd9d6cd, wall: 0xeceee8, skirt: 0x9aa3a6, doorW: 1.7 });
        var iron = std(0x4a545c, 0.42, 0.6), blue = std(0x264f7a, 0.9), blueD = std(0x1d3f63, 0.92), pillowM = std(0xdfe6ec, 0.9), steelM = std(0x6f7d86, 0.38, 0.62);
        // 浅色地砖分缝
        for (var gx = -3; gx <= 3; gx++) bx(g, 0.02, 0.01, 6.2, gx * 1.0, 0.108, 0, std(0xbdb8ad, 0.85), false);
        for (var gz = -2; gz <= 2; gz++) bx(g, 8.2, 0.01, 0.02, 0, 0.108, gz * 1.0, std(0xbdb8ad, 0.85), false);
        // 四张铁架上下铺，分列两边（左 2、右 2），床沿南北向
        function bunk(bx0, bz0, mirror) {
          // 四根立柱 + 上下铺横梁
          [[-0.5, -1.02], [0.5, -1.02], [-0.5, 1.02], [0.5, 1.02]].forEach(function (p) { bx(g, 0.07, 1.95, 0.07, bx0 + p[0], 0.98, bz0 + p[1], iron); });
          [0.46, 1.58].forEach(function (by) {
            bx(g, 1.08, 0.09, 2.08, bx0, by, bz0, iron);
            bx(g, 0.98, 0.06, 1.9, bx0, by + 0.08, bz0, std(0xb7a88c, 0.85));
            // 护栏（上铺外侧/下铺边缘）
            bx(g, 0.05, 0.42, 1.6, bx0 + (mirror ? -0.53 : 0.53), by + 0.38, bz0 + 0.1, iron);
            for (var bl = 0; bl < 5; bl++) bx(g, 0.055, 0.3, 0.05, bx0 + (mirror ? -0.53 : 0.53), by + 0.24, bz0 - 0.65 + bl * 0.36, iron);
          });
          // 下铺：深蓝床单 + 叠成豆腐块的深蓝被子 + 枕头
          bx(g, 0.9, 0.05, 1.8, bx0, 0.56, bz0, blue, true);
          bx(g, 0.68, 0.2, 0.62, bx0, 0.68, bz0 + 0.34, blueD, true);
          bx(g, 0.7, 0.035, 0.64, bx0, 0.79, bz0 + 0.34, std(0x315f8f, 0.88), true);
          bx(g, 0.6, 0.13, 0.38, bx0, 0.66, bz0 - 0.62, pillowM, true);
          bx(g, 0.55, 0.04, 0.5, bx0, 0.61, bz0 - 0.38, std(0x3a7050, 0.94), true); // 军绿薄垫
          // 上铺：仅作行李架（小说：上铺只有行李架），放两只军绿行李包
          bx(g, 0.9, 0.024, 1.82, bx0, 1.68, bz0, std(0x8b9499, 0.55, 0.4));
          if (!mirror) { bx(g, 0.56, 0.3, 0.66, bx0, 1.84, bz0 - 0.36, std(0x4f6b52, 0.9)); bx(g, 0.06, 0.08, 0.3, bx0, 2.4, bz0 + 0.5, std(0x5c666c, 0.6, 0.3)); }
          // 床梯
          bx(g, 0.06, 1.6, 0.06, bx0 - 0.62, 0.82, bz0 + 0.75, iron); bx(g, 0.06, 1.6, 0.06, bx0 - 0.62, 0.82, bz0 + 0.45, iron);
          for (var rung = 0; rung < 4; rung++) bx(g, 0.05, 0.04, 0.34, bx0 - 0.62, 0.35 + rung * 0.36, bz0 + 0.6, iron);
          collBox(bx0, bz0, 1.1, 2.1, 0, 1.72, 'dorm_bunk');
        }
        bunk(-3.0, -1.55, false); bunk(-3.0, 0.95, false); bunk(3.0, -1.55, true); bunk(3.0, 0.95, true);
        // 靠窗两边带锁铁皮柜（军绿/灰绿）
        var lkM = std(0x5c6f5f, 0.55, 0.25);
        [[-3.5, -2.58], [3.5, -2.58]].forEach(function (lk) {
          bx(g, 1.0, 1.55, 0.52, lk[0], 0.88, lk[1], lkM, true); collBox(lk[0], lk[1], 1.05, 0.58, 0, 1.66, 'dorm_locker');
          bx(g, 0.44, 1.42, 0.03, lk[0] - 0.25, 0.88, lk[1] + 0.28, std(0x4d6052, 0.5, 0.3));
          bx(g, 0.44, 1.42, 0.03, lk[0] + 0.25, 0.88, lk[1] + 0.28, std(0x4d6052, 0.5, 0.31));
          bx(g, 0.06, 0.14, 0.05, lk[0] - 0.06, 0.9, lk[1] + 0.31, steelM); bx(g, 0.06, 0.14, 0.05, lk[0] + 0.06, 0.9, lk[1] + 0.31, steelM);
          bx(g, 0.16, 0.2, 0.03, lk[0], 1.38, lk[1] + 0.31, std(0xf0f0e8, 0.8)); // 姓名牌
        });
        // 北墙大窗（铁栅栏），窗外是操场和远处灰白建筑
        var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 620; var cx2 = cv.getContext('2d');
        var gr = cx2.createLinearGradient(0, 0, 0, 360); gr.addColorStop(0, '#6fb6e8'); gr.addColorStop(1, '#dcefff'); cx2.fillStyle = gr; cx2.fillRect(0, 0, 1024, 620);
        cx2.fillStyle = '#eef2f0'; cx2.fillRect(0, 240, 1024, 64); cx2.fillStyle = '#cdd7dc'; for (var bw = 0; bw < 10; bw++) cx2.fillRect(60 + bw * 96, 180, 58, 120);
        cx2.fillStyle = '#78b36a'; cx2.fillRect(0, 300, 1024, 320); cx2.strokeStyle = '#c95845'; cx2.lineWidth = 72; cx2.beginPath(); cx2.ellipse(512, 540, 430, 150, 0, Math.PI, Math.PI * 2); cx2.stroke();
        cx2.fillStyle = '#4e9a55'; cx2.beginPath(); cx2.ellipse(512, 530, 300, 88, 0, 0, Math.PI); cx2.fill();
        cx2.fillStyle = '#d7dade'; cx2.fillRect(720, 240, 5, 150); cx2.fillStyle = '#e3342f'; cx2.beginPath(); cx2.moveTo(725, 246); cx2.lineTo(780, 256); cx2.lineTo(725, 278); cx2.fill();
        for (var sp = 0; sp < 12; sp++) { var px2 = 130 + sp * 62, py2 = 500 + (sp % 3) * 18; cx2.fillStyle = '#1d3f63'; cx2.fillRect(px2, py2 - 22, 11, 20); cx2.fillStyle = '#1f2d3a'; cx2.fillRect(px2 + 2, py2 - 30, 7, 7); }
        var winTex = new THREE.CanvasTexture(cv); winTex.colorSpace = THREE.SRGBColorSpace;
        bx(g, 3.0, 0.12, 0.16, 0, 1.42, -3.14, std(0xdde2e2, 0.5)); bx(g, 3.0, 0.12, 0.16, 0, 2.82, -3.14, std(0xdde2e2, 0.5));
        bx(g, 0.12, 1.52, 0.16, -1.5, 2.12, -3.14, std(0xdde2e2, 0.5)); bx(g, 0.12, 1.52, 0.16, 1.5, 2.12, -3.14, std(0xdde2e2, 0.5));
        var wp = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.34), new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false })); wp.position.set(0, 2.12, -3.08); g.add(wp);
        for (var bar = -6; bar <= 6; bar++) bx(g, 0.03, 1.42, 0.03, bar * 0.22, 2.12, -3.02, std(0x3d464d, 0.4, 0.6));
        for (var barH = 0; barH < 3; barH++) bx(g, 2.92, 0.03, 0.03, 0, 1.66 + barH * 0.44, -3.03, std(0x3d464d, 0.4, 0.6));
        // 老式空调 + 遥控器 + 手写提示牌
        bx(g, 1.15, 0.36, 0.28, 2.85, 2.68, -3.02, std(0xe6e4da, 0.55), true);
        bx(g, 1.0, 0.06, 0.02, 2.85, 2.56, -2.87, std(0x56626a, 0.5));
        bx(g, 0.2, 0.5, 0.04, 2.85, 2.68, -3.02, std(0x9aa4aa, 0.5));
        signPlane(g, '夜间空调限时开启 3 小时', 1.55, 2.95, -3.05, 0, 1.5, 0.34, { bg: '#f7f3e6', fg: '#7a3d2a', size: 34 });
        // 床头插座 + 充电线
        [-1.95, 1.95].forEach(function (sx) { bx(g, 0.24, 0.16, 0.04, sx, 1.28, -3.06, std(0xf2f2ee, 0.5)); bx(g, 0.05, 0.05, 0.02, sx - 0.05, 1.28, -3.03, std(0x22282c, 0.5)); bx(g, 0.05, 0.05, 0.02, sx + 0.05, 1.28, -3.03, std(0x22282c, 0.5)); });
        // 门口独立卫浴（磨砂玻璃门 + 标牌，里面铺瓷砖）
        bx(g, 0.08, 2.15, 1.05, 4.18, 1.12, 1.55, std(0xd4e8ee, 0.25, 0.1, 0x172a30)); bx(g, 0.1, 2.2, 0.08, 4.18, 1.14, 1.02, steelM); bx(g, 0.1, 2.2, 0.08, 4.18, 1.14, 2.08, steelM);
        signPlane(g, '独立卫浴', 4.1, 2.42, 1.55, -Math.PI / 2, 0.9, 0.26, { bg: '#315f8f', fg: '#ffffff', size: 36 });
        // 房门（南墙中央）和衣柜旁小板凳、洗漱盆
        bx(g, 1.35, 2.18, 0.08, 0, 1.14, 3.12, std(0x8d6a48, 0.6)); bx(g, 0.1, 0.28, 0.06, 0.48, 1.02, 3.06, steelM);
        bx(g, 0.62, 0.06, 0.62, -1.0, 0.42, 2.65, std(0x8a765c, 0.7));
        // 顶灯
        bx(g, 1.1, 0.05, 0.24, 0, 2.98, 0, new THREE.MeshBasicMaterial({ color: 0xf6fbff }));
        addLight(g, 0, 2.75, -0.2, 0xf4fbff, 0.9, 11);
        spot(def, 'exit', 0, 2.7, 1.6, '走出 307 宿舍', 'exit');
        spot(def, 'dorm_bed', -2.5, 0.3, 2.0, '坐一下下铺 · 陈教官的子弹壳', function () { if (XF.ui.hud) XF.ui.hud.toast('深蓝被子叠得像豆腐块，床头铁皮柜上放着一枚掏空的黄铜子弹壳'); });
        spot(def, 'dorm_window', 0, -2.2, 2.0, '隔着铁栅栏看操场', function () { if (XF.ui.hud) XF.ui.hud.toast('铁栅栏外是警校大操场：队列方阵正在跑操，远处是灰白的综合楼'); });
      }
    });
    // ---------- 6C. 3号岛警校 · 综合楼学员事务大厅 ----------
    I.defs.push({
      id: 'police_hall', name: '3号岛警校 · 综合楼大厅', w: 14, d: 9, h: 3.2,
      entry: { x: 0, z: 3.45, y: 0.1, ry: 0 }, exitPos: null,
      build: function (g, def) {
        shell(g, 14, 9, 4.2, { floor: 0xcfd3d4, wall: 0xe9ebe7, skirt: 0x747d82, doorW: 1.9 });
        // 地面水磨石纹
        for (var gm = 0; gm < 7; gm++) bx(g, 0.02, 0.01, 8.6, -6 + gm * 2, 0.106, 0, std(0xb9c0c2, 0.8), false);
        // 后墙：警徽 + 校训 + 学员风采墙
        bx(g, 5.4, 2.2, 0.1, 0, 2.3, -4.36, std(0x1d4e7a, 0.55));
        var shield = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 6), std(0xc9a45c, 0.35, 0.65)); shield.rotation.x = Math.PI / 2; shield.position.set(0, 2.85, -4.27); g.add(shield);
        signPlane(g, '忠诚 · 公正 · 为民', 0, 2.05, -4.28, 0, 4.4, 0.55, { bg: '#1d4e7a', fg: '#ffffff', size: 40 });
        signPlane(g, '方岛训练驻留警校 · 学员事务大厅', 0, 3.72, -4.32, 0, 6.4, 0.4, { bg: '#e9ebe7', fg: '#24455c', size: 34 });
        // 学员风采/研学照片墙
        var pics = ['队列训练', '靶场射击', '警犬伙伴', '内务标兵'];
        for (var pi = 0; pi < 4; pi++) { bx(g, 1.25, 0.95, 0.07, 4.25 + (pi % 2) * 1.45, 2.45 - Math.floor(pi / 2) * 1.05, -4.34, std(0xf4f1e8, 0.75)); signPlane(g, pics[pi], 4.25 + (pi % 2) * 1.45, 2.45 - Math.floor(pi / 2) * 1.05, -4.3, 0, 1.1, 0.7, { bg: ['#5b7fa6', '#7a8f6a', '#a67f5b', '#6a6f9a'][pi], fg: '#fff', size: 38 }); }
        // 值班接待台 + 电脑 + 台卡
        bx(g, 3.4, 1.0, 0.9, 0, 0.5, -2.8, std(0x34506a, 0.55), true); collBox(0, -2.8, 3.5, 1.0, 0, 1.02, 'ph_desk');
        bx(g, 3.6, 0.08, 1.05, 0, 1.04, -2.8, std(0xd9d5c8, 0.5));
        bx(g, 0.64, 0.4, 0.05, -0.5, 1.3, -2.85, std(0x151f26, 0.4)); bx(g, 0.54, 0.32, 0.02, -0.5, 1.3, -2.82, std(0x7fd8f4, 0.3, 0.1, 0x1a4a5a));
        signPlane(g, '学员报到处', 0.8, 1.18, -2.52, 0, 0.9, 0.28, { bg: '#f2efe4', fg: '#24455c', size: 36 });
        // 等候长椅、饮水机、自动售货机、绿植
        [2.4, -3.3].forEach(function (bxp) {
          bx(g, 3.0, 0.14, 0.6, bxp, 0.52, 2.4, std(0x8a6a44, 0.65), true); bx(g, 3.0, 0.62, 0.12, bxp, 0.88, 2.72, std(0x8a6a44, 0.65));
          bx(g, 0.08, 0.48, 0.5, bxp - 1.25, 0.26, 2.4, std(0x4b565e, 0.5, 0.4)); bx(g, 0.08, 0.48, 0.5, bxp + 1.25, 0.26, 2.4, std(0x4b565e, 0.5, 0.4));
          collBox(bxp, 2.45, 3.1, 0.72, 0, 0.95, 'ph_bench');
        });
        bx(g, 0.8, 1.85, 0.75, 5.9, 0.95, -3.75, std(0x2e4a60, 0.45), true); collBox(5.9, -3.75, 0.86, 0.8, 0, 1.9, 'ph_vend');
        bx(g, 0.64, 1.0, 0.06, 5.9, 1.1, -3.36, std(0x9fe2ff, 0.3, 0.1, 0x24566a));
        bx(g, 0.45, 1.1, 0.45, -6.3, 0.6, -3.8, std(0xf0f1ee, 0.5)); collBox(-6.3, -3.8, 0.5, 0.5, 0, 1.15, 'ph_water');
        cyl(g, 0.16, 0.18, 0.2, -6.3, 1.25, -3.8, std(0x8fd4f0, 0.2, 0.1), 12);
        decoPlant(g, 6.25, 0, 3.5, 0.95); decoPlant(g, -6.25, 0, 3.5, 0.95);
        // 左右走廊门（通往宿舍/靶场方向）
        bx(g, 0.1, 2.2, 1.3, -6.88, 1.15, -0.6, std(0x8d6a48, 0.6)); signPlane(g, '← 学员宿舍 307', -6.8, 2.45, -0.6, Math.PI / 2, 1.5, 0.3, { bg: '#315f8f', fg: '#fff', size: 34 });
        bx(g, 0.1, 2.2, 1.3, 6.88, 1.15, -0.6, std(0x8d6a48, 0.6)); signPlane(g, '靶场 →', 6.8, 2.45, -0.6, -Math.PI / 2, 1.1, 0.3, { bg: '#7a3d2a', fg: '#fff', size: 34 });
        addLight(g, 0, 3.1, 1.0, 0xf7fbff, 0.95, 15); addLight(g, 0, 3.0, -2.6, 0xfff1dc, 0.6, 10);
        spot(def, 'exit', 0, 3.85, 1.8, '走出综合楼大厅', 'exit');
        spot(def, 'hall_info', 0, -1.7, 2.0, '在值班台咨询研学安排', function () { if (XF.ui.hud) XF.ui.hud.toast('值班教官：307 宿舍在左手边三楼，上午队列训练，下午靶场参观；陈正教官在操场带训'); });
        spot(def, 'hall_wall', 4.8, -3.0, 2.0, '看看学员风采墙', function () { if (XF.ui.hud) XF.ui.hud.toast('照片墙上是队列训练、靶场射击、警犬伙伴和叠成豆腐块的内务标兵'); });
      }
    });

    // ---------- 7. 数码港 · 手机店 ----------
    I.defs.push({
      id: 'digital', name: '数码港 · 方岛手机店', w: 11, d: 9, h: 3.2,
      entry: { x: 0, z: 3.6, y: 0.1, ry: 0 }, exitPos: { x: 240, z: -150 + 8, y: 0.2, ry: Math.PI },
      build: function (g, def) {
        shell(g, 11, 9, 4.6, { floor: 0xcfd6dc, wall: 0xeef2f6 });
        // 发光天花
        bx(g, 5, 0.05, 0.4, 0, 3.12, -1, new THREE.MeshBasicMaterial({ color: 0x9fe4ff })); bx(g, 5, 0.05, 0.4, 0, 3.12, 2, new THREE.MeshBasicMaterial({ color: 0x9fe4ff }));
        // 展台（3 张）
        [[-3.0, -1.0], [0, -1.6], [3.0, -1.0]].forEach(function (p, k) {
          bx(g, 2.2, 0.85, 1.1, p[0], 0.42, p[1], std(0xf4f7f9, 0.35), true); collBox(p[0], p[1], 2.3, 1.2, 0, 0.9, 'stand');
          bx(g, 2.0, 0.04, 0.9, p[0], 0.87, p[1], std(0x1c2228, 0.3));
          // 展示手机（小方块竖立）
          for (var ph = 0; ph < 4; ph++) {
            var pm = bx(g, 0.22, 0.42, 0.04, p[0] - 0.66 + ph * 0.44, 1.06, p[1], std(0x101418, 0.3, 0.5));
            var sc = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.37), new THREE.MeshBasicMaterial({ color: [0x4ac0e0, 0x7a9aff, 0x5ae0a8, 0xe0a85a][(ph + k) % 4] })); sc.position.set(p[0] - 0.66 + ph * 0.44, 1.06, p[1] + 0.025); g.add(sc);
          }
        });
        // 背景墙灯箱
        signPlane(g, '方岛 · FOND PHONE', 0, 2.65, -4.42, 0, 5.6, 0.72, { bg: '#08131e', fg: '#7be4ff', size: 50 });
        signPlane(g, '方芯 Z50 · 搭载方岛 OS', 0, 2.05, -4.41, 0, 3.6, 0.46, { bg: '#0e2233', fg: '#c8f0ff', size: 34 });
        // 考据：小方趣生活1 第9/14章 数码港：旗舰/折叠/中端分区牌 + Z50 价签（贴展台上方，不堵通道）
        [['旗舰 · 方芯 Z50', -3.0], ['折叠 · Z50 Flip', 0], ['中端 · Z50 Lite', 3.0]].forEach(function (s) { signPlane(g, s[0], s[1], 2.1, -4.3, 0, 2.0, 0.34, { bg: '#0e2233', fg: '#c8f0ff', size: 30 }); });
        bx(g, 0.5, 0.16, 0.02, 0, 1.0, -1.05, std(0x1c2228, 0.3));
        signPlane(g, 'Z50 · 2999 元', 0, 1.0, -1.02, 0, 0.46, 0.14, { bg: '#08131e', fg: '#7be4ff', size: 26, tw: 192, th: 48 });
        // 配件墙（右墙）
        bx(g, 0.35, 2.2, 3.2, 5.3, 1.1, -2.2, std(0x2c3540, 0.5)); collBox(5.3, -2.2, 0.5, 3.3, 0, 2.2, 'accwall');
        for (var ac = 0; ac < 12; ac++) bx(g, 0.06, 0.3, 0.22, 5.1, 0.4 + Math.floor(ac / 4) * 0.55, -3.3 + (ac % 4) * 0.7, std([0x4ac0e0, 0xe86a7a, 0xe0c05a, 0x7ad09a][ac % 4], 0.5), false);
        // 考据：小方趣生活1 第14章 维修台（左前角小桌 + 工具盒 + 小屏，不堵展台与收银台）
        bx(g, 1.4, 0.8, 0.6, -4.6, 0.4, 2.4, std(0xdfe7ec, 0.4), true);
        bx(g, 0.5, 0.3, 0.04, -4.9, 0.95, 2.3, std(0x1c2b36, 0.4)); bx(g, 0.42, 0.24, 0.02, -4.9, 0.95, 2.33, std(0x6fe0ff, 0.3));
        bx(g, 0.3, 0.12, 0.2, -4.2, 0.86, 2.4, std(0x3a4650, 0.5));
        // 收银台
        bx(g, 2.4, 1.0, 0.8, 3.4, 0.5, 3.2, std(0x3a4654, 0.4), true); collBox(3.4, 3.2, 2.5, 0.9, 0, 1.0, 'cash');
        // R23：背墙青/品红霓虹灯带 + 左墙全息发光面板 + 角落盆栽（贴墙，不堵展台与收银台）
        decoStrip(g, -3.5, 2.65, -4.4, 2.2, 0x37d8ff);
        decoStrip(g, 3.5, 2.65, -4.4, 2.2, 0xff5ad0);
        bx(g, 0.08, 1.5, 2.2, -5.42, 1.7, 0.4, new THREE.MeshBasicMaterial({ color: 0x1c4a66, transparent: true, opacity: 0.55 }), false);
        decoStrip(g, -5.38, 2.35, 0.4, 1.8, 0x6be8ff, Math.PI / 2);
        decoPlant(g, -5.2, 0, -3.6, 0.85);
        spot(def, 'phone_z50', 0, -0.4, 2.4, '看看方芯 Z50', 'talk_shop');
        spot(def, 'exit', 0, 3.9, 1.8, '离开手机店', 'exit');
        addLight(g, 0, 2.9, 0, 0xdff2ff, 1.0, 16);
      }
    });

    // ---------- 8. 方岛之眼 · 观景层 ----------
    I.defs.push({
      id: 'observation', name: '方岛之眼 · 观光层', w: 14, d: 14, h: 4.8,
      entry: { x: 0, z: 4.8, y: 0.1, ry: 0 }, exitPos: { x: 150, z: 255 + 20, y: 0.2, ry: Math.PI }, circular: true,
      build: function (g, def) {
        // 圆环形观景舱：不同寻常——用地板圆盘 + 一圈 16 面玻璃 + 顶盘
        collBox(0, 0, 15, 15, -1, 0.04, 'obs_floor');
        var fl = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 0.1, 32), std(0x8a9aa8, 0.5)); fl.position.y = -0.05; g.add(fl);
        var inner = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.12, 24), std(0xb9c9d6, 0.4)); inner.position.y = 0.03; g.add(inner);
        var ceil = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.2, 32), std(0xdde6ec, 0.8)); ceil.position.y = 4.7; g.add(ceil);
        // 环形玻璃幕墙（用 CylinderGeometry 开口侧面 + 透明材质）+ 竖框
        var glassGeo = new THREE.CylinderGeometry(6.9, 6.9, 4.6, 32, 1, true);
        var glass = new THREE.Mesh(glassGeo, new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.4, side: THREE.DoubleSide, depthWrite: false })); glass.position.y = 2.35; g.add(glass);
        for (var f = 0; f < 24; f++) { var fa = f / 24 * Math.PI * 2; var mull = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.6, 0.12), std(0xd0dae2, 0.3, 0.6)); mull.position.set(Math.cos(fa) * 6.88, 2.35, Math.sin(fa) * 6.88); g.add(mull); }
        // 环形玻璃碰撞：用 24 个包围盒近似（简化：16 个）
        for (var cb = 0; cb < 16; cb++) { var ca = cb / 16 * Math.PI * 2; XF.world.addBox(I.curOrigin.x + Math.cos(ca) * 7.0, I.curOrigin.z + Math.sin(ca) * 7.0, 3.0, 3.0, 0, 5.2, 'obs_wall'); }
        // 观景望远镜
        [[-3, 3.2], [3.4, 2.6]].forEach(function (p) {
          cyl(g, 0.07, 0.07, 1.2, p[0], 0.6, p[1], std(0x4a5560, 0.4, 0.7), 8);
          var sc = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.9, 10), std(0x2c3640, 0.3, 0.7)); sc.position.set(p[0], 1.35, p[1]); sc.rotation.x = Math.PI / 3; g.add(sc);
        });
        // 中央信息柱
        cyl(g, 0.5, 0.6, 4.4, 0, 2.2, 0, std(0x5a6a78, 0.4, 0.5), 12);
        signPlane(g, '方岛之眼 · 海拔 315 米', 0, 2.6, 0.62, 0, 2.0, 0.5, { bg: '#0e2434', fg: '#aee8ff', size: 32 });
        // 地标指示牌
        ['北 · 方岛学院', '西 · 栖霞社区', '南 · 海滨公园', '东 · 跨海大桥'].forEach(function (t, k) {
          var a = k * Math.PI / 2; var b = bx(g, 0.6, 0.9, 0.08, 0, 1.0, 5.9, std(0x3a4a58, 0.5)); b.rotation.y = -a; b.position.set(Math.sin(a) * 5.9, 1.0, Math.cos(a) * 5.9);
          var pl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.32), new THREE.MeshBasicMaterial({ map: XF.world.mats.textTexture(t, { w: 384, h: 96, bg: '#16303e', fg: '#d8f2ff', size: 44 }), toneMapped: false }));
          pl.position.set(Math.sin(a) * 6.3, 1.35, Math.cos(a) * 6.3); pl.rotation.y = -a; g.add(pl);
        });
        // R23：顶盘环形冷光灯带 + 信息柱两侧全息屏 + 窗边盆栽（贴环，不堵望远镜与观景位）
        for (var rg = 0; rg < 12; rg++) {
          var rga = rg / 12 * Math.PI * 2;
          bx(g, 0.5, 0.05, 0.05, Math.cos(rga) * 6.4, 4.55, Math.sin(rga) * 6.4, new THREE.MeshBasicMaterial({ color: 0xbfe6ff }), false);
        }
        var holo1 = bx(g, 0.9, 1.2, 0.06, -1.15, 1.6, 0.35, new THREE.MeshBasicMaterial({ color: 0x2a6a88, transparent: true, opacity: 0.5 }), false); holo1.rotation.y = Math.PI / 3;
        var holo2 = bx(g, 0.9, 1.2, 0.06, 1.15, 1.6, 0.35, new THREE.MeshBasicMaterial({ color: 0x2a6a88, transparent: true, opacity: 0.5 }), false); holo2.rotation.y = -Math.PI / 3;
        decoPlant(g, Math.cos(Math.PI / 3) * 6.3, 0, Math.sin(Math.PI / 3) * 6.3, 0.8);
        decoPlant(g, Math.cos(Math.PI * 4 / 3) * 6.3, 0, Math.sin(Math.PI * 4 / 3) * 6.3, 0.8);
        // 考据：小方趣生活1 第17章 方岛之眼：贝壳座椅 + 发光全岛地图地板 + 高空邮筒/明信片机 + 玻璃留声亭框架（贴环靠边，不堵望远镜与出口）
        // 贝壳座椅（靠环摆放）
        [Math.PI / 6, -Math.PI / 6].forEach(function (sa) {
          var sx = Math.cos(sa) * 5.4, sz = Math.sin(sa) * 5.4;
          var seat = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), std(0xf2d8c0, 0.85));
          seat.scale.set(1, 0.55, 1); seat.position.set(sx, 0.3, sz); g.add(seat);
          var rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 16), std(0xd8b08a, 0.8));
          rim.rotation.x = Math.PI / 2; rim.position.set(sx, 0.42, sz); g.add(rim);
        });
        // 发光全岛地图地板：中心发光环 + 地标光点（踩亮感用 emissive 面片）
        var mapRing = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.05, 6, 24), new THREE.MeshBasicMaterial({ color: 0x6fe0ff }));
        mapRing.rotation.x = Math.PI / 2; mapRing.position.y = 0.12; g.add(mapRing);
        var mapDots = [[0, 0, 0xffd66b], [-1.2, 0.6, 0x7fc97a], [1.3, 0.5, 0xff8fb8], [0.4, -1.2, 0x8fd6ff]];
        mapDots.forEach(function (d) { var dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: d[2] })); dot.position.set(d[0], 0.14, d[1]); g.add(dot); });
        // 高空邮筒 + 明信片机（贴环靠墙，不堵出口）
        cyl(g, 0.28, 0.26, 0.9, 2.2, 0.45, -5.6, std(0xc83a3a, 0.5, 0.2), 12);
        bx(g, 0.3, 0.18, 0.1, 2.2, 0.72, -5.34, std(0x3a1414, 0.6));
        bx(g, 0.2, 0.3, 0.18, 2.2, 1.05, -5.6, std(0xa82a2a, 0.5));
        cyl(g, 0.1, 0.1, 0.06, 2.2, 1.22, -5.6, std(0xffe9b8, 0.4), 8);
        bx(g, 0.7, 1.5, 0.4, -2.6, 0.75, -5.7, std(0x2f5a7a, 0.5));
        signPlane(g, '明信片 · 纪念票', -2.6, 1.35, -5.48, 0, 0.66, 0.3, { bg: '#16303e', fg: '#d8f2ff', size: 30 });
        // 玻璃留声亭框架（竖框 + 顶框 + 半侧透板，靠环一角）
        var boothX = -5.2, boothZ = -3.4;
        bx(g, 0.1, 2.2, 0.1, boothX, 1.1, boothZ, std(0x8a9aa8, 0.4, 0.5));
        bx(g, 0.1, 2.2, 0.1, boothX + 1.2, 1.1, boothZ, std(0x8a9aa8, 0.4, 0.5));
        bx(g, 1.4, 0.1, 0.1, boothX + 0.6, 2.2, boothZ, std(0x8a9aa8, 0.4, 0.5));
        bx(g, 0.06, 2.0, 0.9, boothX, 1.0, boothZ + 0.45, std(0x9fcbe0, 0.1, 0.2, 0x1a3a4a), false);
        spot(def, 'window', 0, -5.0, 2.2, '俯瞰方岛', 'look_view');
        spot(def, 'exit', 0, 5.2, 1.8, '乘电梯下楼', 'exit');
        addLight(g, 0, 4.2, 0, 0xdff0ff, 0.9, 15);
      }
    });

    // ---------- 9. 方岛中心商场（R17：真实 5 层商场，由 buildMall 构建）----------
    I.defs.push(makeMallDef());

    // ---------- 10. 轨道食堂 · 碧波湾店 ----------
    I.defs.push({
      id: 'canteen', name: '轨道食堂 · 碧波湾店', w: 14, d: 10, h: 3.4,
      entry: { x: 0, z: 4.0, y: 0.1, ry: 0 }, exitPos: { x: 630, z: 985 + 7, y: 0.2, ry: Math.PI },
      build: function (g, def) {
        shell(g, 14, 10, 5.0, { floor: 0xd8c8b0, wall: 0xf6f0e4, lampColor: 0xfff2d8 });
        // 落地窗（南墙 —— 面海）
        bx(g, 10, 2.2, 0.08, 0, 1.7, 4.95, new THREE.MeshStandardMaterial({ color: 0x8fcbe8, roughness: 0.08, metalness: 0.2, emissive: 0x4a7a9a, emissiveIntensity: 0.5 }));
        for (var m = -3; m <= 3; m++) bx(g, 0.12, 2.4, 0.14, m * 1.7, 1.7, 4.9, std(0xffffff, 0.5));
        // 售饭窗口（北墙 3 个）
        bx(g, 10, 1.0, 1.0, 0, 0.5, -4.2, std(0xb9a488, 0.6), true); collBox(0, -4.2, 10.2, 1.1, 0, 1.05, 'counter2');
        bx(g, 10.2, 0.08, 1.1, 0, 1.05, -4.2, std(0xe0e6ea, 0.3, 0.4));
        ['海藻煎饼', '贝类汤面', '渔家套餐'].forEach(function (t, k) {
          signPlane(g, t, -3.2 + k * 3.2, 2.6, -4.92, 0, 2.6, 0.6, { bg: '#1e5a6a', fg: '#e8fbff', size: 44 });
          // 菜盆
          bx(g, 1.6, 0.16, 0.6, -3.2 + k * 3.2, 1.16, -4.2, std(0xb0bcc4, 0.3, 0.6));
          bx(g, 1.4, 0.06, 0.46, -3.2 + k * 3.2, 1.25, -4.2, std([0x5aa86a, 0xe0a85a, 0xd87a4a][k], 0.7));
        });
        // 考据：小方趣生活1 第2章 轨道食堂：贝壳吊顶内侧条纹 + 窗口菜单灯箱
        for (var cs = -6; cs <= 6; cs += 2) bx(g, 0.9, 0.04, 0.5, cs, 3.28, 3.6, std(0xe8d8c0, 0.9), false);
        signPlane(g, '今日渔家套餐 · 海味新鲜到店', 0, 3.2, -4.92, 0, 5.0, 0.5, { bg: '#1e5a6a', fg: '#e8fbff', size: 34 });
        // 餐桌（面窗两排）
        for (var c = 0; c < 3; c++) for (var r = 0; r < 2; r++) {
          var tx = -4.2 + c * 4.2, tz = 1.2 + r * 2.6;
          bx(g, 1.8, 0.08, 0.9, tx, 0.75, tz, std(0xd8b27a, 0.5), true); collBox(tx, tz, 1.9, 1.0, 0, 0.8, 'ctable');
          bx(g, 0.1, 0.72, 0.1, tx, 0.36, tz, std(0x7a8690, 0.4, 0.5));
          bx(g, 0.45, 0.06, 0.45, tx - 0.6, 0.46, tz, std(0xb98a5a, 0.6)); bx(g, 0.45, 0.06, 0.45, tx + 0.6, 0.46, tz, std(0xb98a5a, 0.6));
        }
        // R23：窗侧角落盆栽 + 左墙挂画 + 售饭窗口上方暖光灯带（贴墙，不堵餐桌与取餐位）
        decoPlant(g, -6.4, 0, 3.6, 0.9);
        decoPlant(g, 6.4, 0, 3.6, 0.9);
        picture(g, '渔家套餐', '今日海味', -6.9, 1.9, -1.5, Math.PI / 2, 1.5, 1.0, '#1e5a6a');
        decoStrip(g, 0, 2.15, -4.86, 8.0, 0xffe0b0);
        spot(def, 'track_window', -2.6, -3.0, 2.0, '买海藻煎饼', 'talk_shop');
        def._clerkLine = '「今天有海藻煎饼、贝类汤面、渔家套餐，想吃哪个？」';
        addClerk(g, def, { color: 0x3f92cc, hair: 'short', hairColor: 0x164563, acc: 'cap', accColor: 0xf4f0e6, name: '食堂阿姨', scale: 1.08 }, 5.65, -4.02, 1.15, '食堂阿姨');
        spot(def, 'exit', 0, 4.2, 1.8, '离开轨道食堂', 'exit');
        addLight(g, 0, 3.0, 0, 0xfff4e0, 1.0, 18);
        addLight(g, -4, 3.0, 0, 0xffe8c0, 0.6, 13);
      }
    });

    // ---------- R10：通用社区商铺（R16：实体店员 + 真商品 + 可购买）----------
    I.defs.push({
      id: 'generic_shop', name: '社区商铺', w: 12, d: 8.4, h: 3.2,
      entry: { x: 0, z: 3.15, y: 0.06, ry: 0 }, exitPos: null,
      build: function (g, def) {
        shell(g, 12, 8.4, 4.6, { floor: 0xd6bc93, wall: 0xecdfc6, skirt: 0xb29065, lampColor: 0xffe0a8 });
        // 地板格子提亮
        for (var fx = -5; fx <= 5; fx += 2) bx(g, 1.96, 0.015, 7.8, fx, 0.055, 0, std(0xe4cda8, 0.75), false);
        var accent = std(0xe26a55, 0.75);
        def.gsAccent = accent;
        // 店名招牌（北墙上方，朝向店内/门口）
        var tex = XF.world.mats.textTexture('方岛商铺', { w: 640, h: 128, bg: '#183b50', fg: '#fff7e0', size: 64 });
        def.gsSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.28), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        def.gsSign.position.set(0, 2.62, -4.15); g.add(def.gsSign);
        // 招牌两侧的暖色灯条
        bx(g, 2.2, 0.08, 0.08, -4.3, 2.62, -4.1, accent, false); bx(g, 2.2, 0.08, 0.08, 4.3, 2.62, -4.1, accent, false);
        // 北墙货架 ×3（瓶子/袋子/礼盒/易拉罐/罐子 混摆 + 价签）
        var goodsCols = [0xf2b84b, 0xe9675a, 0x55b7d8, 0x77c47b, 0xd68ee0, 0xf2e3b3, 0xf08a4b];
        var shelfMat = std(0xb78a5e, 0.8);
        var catNames = ['零食饼干', '饮料冲调', '日用百货'];
        for (var sx = 0; sx < 3; sx++) {
          var cx0 = -3.9 + sx * 2.45;
          bx(g, 2.05, 0.1, 0.55, cx0, 0.22, -3.72, shelfMat, true);
          bx(g, 2.05, 0.1, 0.55, cx0, 0.86, -3.72, shelfMat, true);
          bx(g, 2.05, 0.1, 0.55, cx0, 1.5, -3.72, shelfMat, true);
          bx(g, 0.1, 1.9, 0.55, cx0 - 1.0, 1.0, -3.72, shelfMat, true);
          bx(g, 0.1, 1.9, 0.55, cx0 + 1.0, 1.0, -3.72, shelfMat, true);
          bx(g, 2.05, 0.55, 0.06, cx0, 1.86, -3.48, std(0x7a5a3c, 0.8), false);
          signPlane(g, catNames[sx], cx0, 1.86, -3.445, 0, 1.5, 0.36, { bg: '#4a3222', fg: '#fff1d6', size: 36 });
          for (var rw = 0; rw < 3; rw++) {
            for (var gi = 0; gi < 4; gi++) {
              gStock(g, goodsCols, cx0 - 0.66 + gi * 0.44, 0.28 + rw * 0.64, -3.66, sx * 5 + rw * 3 + gi, 1.0);
            }
            gPriceTag(g, cx0 - 0.5, 0.28 + rw * 0.64 - 0.045, -3.43, 0.22);
            gPriceTag(g, cx0 + 0.42, 0.28 + rw * 0.64 - 0.045, -3.43, 0.22);
          }
          collBox(cx0, -3.72, 2.15, 0.7, 0, 2.0, 'shop_shelf');
        }
        // 右侧收银台 + 收银机 + 柜台小货架
        bx(g, 1.0, 0.92, 3.2, 4.55, 0.46, 0.1, std(0xcaa373, 0.75), true);
        bx(g, 1.08, 0.08, 3.3, 4.55, 0.96, 0.1, std(0xf6f0e4, 0.6), false);
        collBox(4.55, 0.1, 1.1, 3.3, 0, 1.05, 'shop_counter');
        bx(g, 0.42, 0.32, 0.38, 4.5, 1.16, 1.1, std(0x33404d, 0.5), true);
        bx(g, 0.3, 0.06, 0.32, 4.5, 1.36, 1.1, std(0xbfe2f2, 0.3), false);
        gJar(g, 4.52, 1.0, 0.25, 0xff8fb0, 0.9); gJar(g, 4.52, 1.0, -0.2, 0xffd23f, 0.9); gJar(g, 4.52, 1.0, -0.65, 0x7fd6ff, 0.9);
        // 左侧冷柜 / 展示柜（瓶装饮料）
        bx(g, 0.9, 1.75, 2.5, -5.0, 0.9, 0.8, std(0xdbe9ee, 0.35, 0.1), true);
        bx(g, 0.06, 1.55, 2.2, -4.52, 0.92, 0.8, std(0x9fd9ea, 0.15, 0.1, 0x244a5a), false);
        collBox(-5.0, 0.8, 1.0, 2.6, 0, 1.85, 'shop_fridge');
        for (var fr = 0; fr < 3; fr++) {
          bx(g, 0.34, 0.04, 2.0, -4.48, 0.26 + fr * 0.46, 0.8, std(0xf2f4f6, 0.4), false);
          for (var fi = 0; fi < 5; fi++) gBottle(g, -4.46, 0.28 + fr * 0.46, -0.1 + fi * 0.42, [0xf08a4b, 0x55b7d8, 0x77c47b, 0xe9675a, 0xf2e3b3][(fi + fr) % 5], 0.9);
        }
        // 中间矮展台（礼盒 & 罐子）
        bx(g, 2.0, 0.55, 1.2, -1.2, 0.34, 0.6, std(0xe0c092, 0.78), true);
        bx(g, 2.06, 0.06, 1.26, -1.2, 0.65, 0.6, std(0xfbf6ea, 0.6), false);
        collBox(-1.2, 0.6, 2.1, 1.3, 0, 0.72, 'shop_display');
        for (var di = 0; di < 4; di++) gStock(g, goodsCols, -1.85 + di * 0.44, 0.68, 0.6, di * 2 + 1, 1.05);
        // 门口购物篮
        gBasket(g, 2.0, 0.07, 2.55, 0xe26a55); gBasket(g, 2.0, 0.31, 2.55, 0xe26a55);
        // 吊灯
        for (var li = -1; li <= 1; li++) { cyl(g, 0.03, 0.03, 0.45, li * 3.2, 2.95, 0.4, std(0x444444, 0.5), 6); bx(g, 0.7, 0.14, 0.7, li * 3.2, 2.7, 0.4, new THREE.MeshBasicMaterial({ color: 0xfff0c8 }), false); }
        // 门口地垫 + 门框（纯装饰）
        bx(g, 2.4, 0.03, 1.0, 0, 0.07, 3.25, accent, false);
        addLight(g, 0, 2.8, 0.5, 0xffe8c0, 0.9, 16);
        addLight(g, -2.5, 2.2, -2.4, 0xfff2d8, 0.38, 10);
        // 实体店员（收银台后）
        addClerk(g, def, CLERK_OPT.generic, CLERK_POS.generic[0], CLERK_POS.generic[1], CLERK_POS.generic[2], '店员');
        // R23：左墙挂画 + 右后角盆栽 + 背墙暖色灯带（贴墙，不堵冷柜、展台与收银台）
        picture(g, '今日好物', '精选上架', -5.9, 1.9, 0.8, Math.PI / 2, 1.4, 1.0, '#183b50');
        decoPlant(g, 4.4, 0, -3.4, 0.85);
        decoStrip(g, 0, 2.15, -4.1, 5.2, 0xffd9a8);
        // 室内交互点：货架 / 店员 都打开真正的购买界面
        spot(def, 'gs_shelf', -1.2, -1.6, 2.4, '看看货架 · 挑点东西买', function () {
          var inf = I.genericInfo || { name: '商铺', kind: 'retail' };
          if (XF.ui.story && XF.ui.story.smallTalk) XF.ui.story.smallTalk('gs_shelf_' + inf.kind, inf.kind === 'food' ? ['「' + inf.name + '」的保温柜里码得整整齐齐，热气混着香味往鼻子里钻。'] : inf.kind === 'service' ? ['墙上挂着价目表，工具和零件分门别类摆了一整面墙。'] : ['货架上塞得满满当当：零食、饮料、日用品都有，标签一律写得清清楚楚。']);
          shopOpen(inf.kind || 'retail', inf.name, '欢迎光临{name}！随便看看，需要什么喊我一声。');
        });
        spot(def, 'gs_clerk', 3.2, 0.6, 2.5, '和店员说话 · 买东西', function () {
          var inf = I.genericInfo || { name: '商铺', kind: 'retail' };
          shopOpen(inf.kind || 'retail', inf.name, '欢迎光临{name}！随便看看，需要什么喊我一声。');
        });
        spot(def, 'gs_exit', 0, 3.55, 1.9, '推门回到街上', function () { I.exit(); });
      }
    });

    // ---------- R12-3：一栋楼一个房间 —— 九套独立店铺室内（按店名行业分配，每套独立房间/家具/交互） ----------
    var SHOPS = [
      { kind: 'retail', title: '方岛杂货铺', floor: 0xd6bc93, wall: 0xecdfc6, accent: 0xe26a55, bg: '#183b50',
        shelfLabel: '看看货架 · 挑点东西买', sx: -1.2, sz: -1.5, cx: 3.2, cz: 0.6,
        shelfLines: ['货架上塞得满满当当：薯片、汽水、抽纸、香皂，标签一律写得清清楚楚。'],
        clerkLines: ['「欢迎光临{name}！随便看看，需要什么喊我一声。」'],
        build: function (g, def) {
          for (var fx = -5; fx <= 5; fx += 2) bx(g, 1.96, 0.015, 7.8, fx, 0.055, 0, std(0xe4cda8, 0.78), false);
          var goodsCols = [0xf2b84b, 0xe9675a, 0x55b7d8, 0x77c47b, 0xd68ee0, 0xf2e3b3, 0xf08a4b];
          var shelfMat = std(0xb78a5e, 0.8);
          var catNames = ['零食饼干', '饮料冲调', '日用百货'];
          for (var sx = 0; sx < 3; sx++) {
            var cx0 = -3.9 + sx * 2.45;
            bx(g, 2.05, 0.1, 0.55, cx0, 0.22, -3.72, shelfMat, true);
            bx(g, 2.05, 0.1, 0.55, cx0, 0.86, -3.72, shelfMat, true);
            bx(g, 2.05, 0.1, 0.55, cx0, 1.5, -3.72, shelfMat, true);
            bx(g, 0.1, 1.9, 0.55, cx0 - 1.0, 1.0, -3.72, shelfMat, true);
            bx(g, 0.1, 1.9, 0.55, cx0 + 1.0, 1.0, -3.72, shelfMat, true);
            bx(g, 2.05, 0.48, 0.06, cx0, 1.84, -3.48, std(0x7a5a3c, 0.8), false);
            signPlane(g, catNames[sx], cx0, 1.84, -3.445, 0, 1.5, 0.34, { bg: '#4a3222', fg: '#fff1d6', size: 34 });
            for (var rw = 0; rw < 3; rw++) {
              for (var gi = 0; gi < 4; gi++) gStock(g, goodsCols, cx0 - 0.66 + gi * 0.44, 0.28 + rw * 0.64, -3.66, sx * 5 + rw * 3 + gi, 1.0);
              gPriceTag(g, cx0 - 0.5, 0.28 + rw * 0.64 - 0.045, -3.43, 0.22);
              gPriceTag(g, cx0 + 0.42, 0.28 + rw * 0.64 - 0.045, -3.43, 0.22);
            }
            collBox(cx0, -3.72, 2.15, 0.7, 0, 2.0, 'shop_shelf');
          }
          bx(g, 1.0, 0.92, 3.2, 4.55, 0.46, 0.1, std(0xcaa373, 0.75), true);
          bx(g, 1.08, 0.08, 3.3, 4.55, 0.96, 0.1, std(0xf6f0e4, 0.6), false);
          collBox(4.55, 0.1, 1.1, 3.3, 0, 1.05, 'shop_counter');
          bx(g, 0.42, 0.32, 0.38, 4.5, 1.16, 1.1, std(0x33404d, 0.5), true);
          bx(g, 0.3, 0.06, 0.32, 4.5, 1.36, 1.1, std(0xbfe2f2, 0.3), false);
          gJar(g, 4.52, 1.0, 0.25, 0xff8fb0, 0.9); gJar(g, 4.52, 1.0, -0.2, 0xffd23f, 0.9); gJar(g, 4.52, 1.0, -0.65, 0x7fd6ff, 0.9);
          bx(g, 0.9, 1.75, 2.5, -5.0, 0.9, 0.8, std(0xdbe9ee, 0.35, 0.1), true);
          bx(g, 0.06, 1.55, 2.2, -4.52, 0.92, 0.8, std(0x9fd9ea, 0.15, 0.1, 0x244a5a), false);
          collBox(-5.0, 0.8, 1.0, 2.6, 0, 1.85, 'shop_fridge');
          for (var fr = 0; fr < 3; fr++) {
            bx(g, 0.34, 0.04, 2.0, -4.48, 0.26 + fr * 0.46, 0.8, std(0xf2f4f6, 0.4), false);
            for (var fi = 0; fi < 5; fi++) gBottle(g, -4.46, 0.28 + fr * 0.46, -0.1 + fi * 0.42, [0xf08a4b, 0x55b7d8, 0x77c47b, 0xe9675a, 0xf2e3b3][(fi + fr) % 5], 0.9);
          }
          bx(g, 2.0, 0.55, 1.2, -1.2, 0.34, 0.6, std(0xe0c092, 0.78), true);
          bx(g, 2.06, 0.06, 1.26, -1.2, 0.65, 0.6, std(0xfbf6ea, 0.6), false);
          collBox(-1.2, 0.6, 2.1, 1.3, 0, 0.72, 'shop_display');
          for (var di = 0; di < 4; di++) gStock(g, goodsCols, -1.85 + di * 0.44, 0.68, 0.6, di * 2 + 1, 1.05);
          gBasket(g, 2.0, 0.07, 2.55, 0xe26a55); gBasket(g, 2.0, 0.31, 2.55, 0xe26a55);
          for (var li = -1; li <= 1; li++) { cyl(g, 0.03, 0.03, 0.45, li * 3.2, 2.95, 0.4, std(0x444444, 0.5), 6); bx(g, 0.7, 0.14, 0.7, li * 3.2, 2.7, 0.4, new THREE.MeshBasicMaterial({ color: 0xfff0c8 }), false); }
        } },
      { kind: 'noodle', title: '方岛小面馆', floor: 0xd9b88a, wall: 0xf6ead4, skirt: 0x9c7443, accent: 0xd65f3c, bg: '#5a2a18', lamp: 0xffd9a0,
        shelfLabel: '看看今日菜单', sx: 1.0, sz: -2.0, cx: 2.0, cz: -1.6,
        shelfLines: ['墙上木牌写着今日供应：海鲜面、鱼丸粗面、葱油拌面、小馄饨，汤头都是用鱼骨熬的。'],
        clerkLines: ['「里面坐！{name}今天鱼丸刚打出来，来一碗不？」'],
        build: function (g, def) {
          for (var fx = -5; fx <= 5; fx += 2) bx(g, 1.94, 0.015, 7.6, fx, 0.055, 0, std(0xe6c99f, 0.78), false);
          bx(g, 6.2, 0.92, 1.15, -1.7, 0.46, -3.45, std(0xb98a5a, 0.72), true);
          bx(g, 6.3, 0.08, 1.25, -1.7, 0.96, -3.45, std(0xe9edf0, 0.32, 0.5), false);
          collBox(-1.7, -3.45, 6.4, 1.3, 0, 1.05, 'shop_kitchen');
          cyl(g, 0.42, 0.36, 0.42, -3.3, 1.2, -3.45, std(0xcfd6dc, 0.3, 0.7), 16);
          cyl(g, 0.38, 0.38, 0.06, -3.3, 1.44, -3.45, std(0xf1f5f8, 0.2, 0.6), 16);
          cyl(g, 0.34, 0.34, 0.22, -1.0, 1.1, -3.45, std(0xe0c088, 0.8), 14);
          cyl(g, 0.34, 0.34, 0.22, -1.0, 1.32, -3.45, std(0xe6c993, 0.8), 14);
          bx(g, 0.7, 0.36, 0.5, 0.6, 1.16, -3.45, std(0x3a3f45, 0.5), true);
          signPlane(g, '海鲜面 · 鱼丸粗面 · 小馄饨', -5.92, 1.95, -1.6, Math.PI / 2, 3.0, 0.82, { bg: '#4a2415', fg: '#ffe9c4', size: 34 });
          [[-3.9, 0.2], [3.6, 0.6], [-3.5, 2.2]].forEach(function (t) {
            cyl(g, 0.72, 0.72, 0.07, t[0], 0.78, t[1], std(0xb07a4a, 0.65), 20);
            cyl(g, 0.08, 0.12, 0.74, t[0], 0.38, t[1], std(0x7c5633, 0.7), 10);
            collBox(t[0], t[1], 1.4, 1.4, 0, 0.85, 'shop_table');
            cyl(g, 0.3, 0.26, 0.08, t[0] - 0.3, 0.44, t[1] + 0.92, std(0xd65f3c, 0.7), 14);
            cyl(g, 0.06, 0.08, 0.42, t[0] - 0.3, 0.2, t[1] + 0.92, std(0x6c4a2e, 0.7), 8);
            cyl(g, 0.3, 0.26, 0.08, t[0] + 0.5, 0.44, t[1] + 0.76, std(0xd65f3c, 0.7), 14);
            cyl(g, 0.06, 0.08, 0.42, t[0] + 0.5, 0.2, t[1] + 0.76, std(0x6c4a2e, 0.7), 8);
            noodleBowl(new GrpBatch(g), t[0] - 0.12, 0.815, t[1], 0.95);  // 面碗：汤/面/肉片/香菜/筷子
          });
          // 点单后端上桌的一碗（先藏起来，买完才出现）
          var serve = new THREE.Group(); serve.visible = false; g.add(serve);
          noodleBowl(new GrpBatch(serve), 0, 0, 0, 1.0);
          serve.position.set(-1.0, 1.0, -2.78);
          spot(def, 'mt_noodle_serve', 1.0, -2.0, 2.4, '点一碗热汤面', function () {
            XF.ui.shop.openShop('shop_noodle', null, {
              title: '方岛小面馆', clerkName: '面馆师傅',
              clerkLine: '「里面坐！海鲜面刚下锅，要不要加个卤蛋？」',
              onBuy: function () {
                serve.visible = true;
                if (XF.ui.hud) XF.ui.hud.toast('热汤面端上来了：面条上压着卤肉片，撒了一把香菜和葱花，筷子架在碗沿。', true);
              }
            });
          }, { y: 0.95 });
          bx(g, 1.1, 1.0, 2.4, 5.15, 0.5, -1.6, std(0xa97a4c, 0.75), true);
          collBox(5.15, -1.6, 1.2, 2.5, 0, 1.1, 'shop_cab');
          for (var li = -1; li <= 1; li++) { cyl(g, 0.03, 0.03, 0.5, li * 3.0, 2.9, 0.2, std(0x3a2c20, 0.6), 6); bx(g, 0.75, 0.16, 0.75, li * 3.0, 2.62, 0.2, new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), false); }
          picture(g, '方岛味道', '栖霞老面馆', -5.75, 1.9, 0.2, Math.PI / 2, 1.6, 1.1, '#8a3b22');
        } },
      { kind: 'cafe', title: '方岛咖啡烘焙', floor: 0xc9a27a, wall: 0xf3e6d2, skirt: 0x7d5a3c, accent: 0x8a5a3a, bg: '#3a2618', lamp: 0xffdfae,
        shelfLabel: '看看今天的面包', sx: -0.4, sz: -2.1, cx: 1.0, cz: -2.0,
        shelfLines: ['玻璃柜里摆着刚出炉的可颂、海盐卷和蓝莓玛芬，空气里全是黄油和咖啡的香味。'],
        clerkLines: ['「欢迎光临{name}！今天想喝拿铁，还是来杯冰美式？」'],
        build: function (g, def) {
          for (var fx = -5; fx <= 5; fx += 1.2) bx(g, 1.12, 0.015, 7.8, fx, 0.055, 0, std(0xd6b088, 0.78), false);
          bx(g, 4.6, 0.96, 1.0, 1.6, 0.48, -3.35, std(0x7d5638, 0.7), true);
          bx(g, 4.7, 0.07, 1.12, 1.6, 1.0, -3.35, std(0xf4efe6, 0.35), false);
          collBox(1.6, -3.35, 4.8, 1.2, 0, 1.08, 'shop_bar');
          bx(g, 1.7, 0.62, 0.8, -0.4, 1.38, -3.35, std(0xdff2f8, 0.15, 0.1, 0x6b8794), false);
          for (var bi = 0; bi < 4; bi++) { if (bi % 2 === 0) gBread(g, -0.9 + bi * 0.34, 1.08, -3.3, [0xd99a52, 0xe7b774, 0xc97a3e, 0xf0c98a][bi], 0.85); else gJar(g, -0.9 + bi * 0.34, 1.08, -3.3, [0xf4d68a, 0xd88fb0][bi % 2], 0.85); }
          gPriceTag(g, -0.4, 1.095, -2.92, 0.3);
          // 门口甜品展示台（蛋糕 + 可颂）
          bx(g, 1.35, 0.52, 0.72, 2.9, 0.3, 2.45, std(0x8a5a3a, 0.7), true);
          bx(g, 1.39, 0.5, 0.76, 2.9, 0.82, 2.45, std(0xdff2f8, 0.15, 0.1, 0x6b8794), false);
          collBox(2.9, 2.45, 1.45, 0.82, 0, 1.08, 'shop_display');
          bx(g, 1.4, 0.05, 0.78, 2.9, 0.58, 2.45, std(0xf4efe6, 0.5), false);
          gBread(g, 2.42, 0.61, 2.45, 0xd99a52, 0.9); gBread(g, 2.72, 0.61, 2.45, 0xe7b774, 0.9);
          cyl(g, 0.17, 0.19, 0.2, 3.1, 0.71, 2.45, std(0xf7e8d2, 0.5), 14); cyl(g, 0.19, 0.19, 0.05, 3.1, 0.84, 2.45, std(0xd88fb0, 0.5), 14);
          gBread(g, 3.38, 0.61, 2.45, 0xc97a3e, 0.9);
          gPriceTag(g, 2.9, 0.62, 2.085, 0.34);
          bx(g, 0.85, 0.62, 0.62, 2.6, 1.36, -3.35, std(0x5a626a, 0.35, 0.6), true);
          bx(g, 0.2, 0.16, 0.3, 2.4, 1.18, -3.02, std(0x2c3237, 0.5), false);
          for (var ci = 0; ci < 5; ci++) cyl(g, 0.07, 0.055, 0.12, 3.35 + ci * 0.12, 1.1, -3.1, std(0xfbf7ef, 0.4), 10);
          signPlane(g, '拿铁 · 美式 · 可颂 · 玛芬', 5.92, 1.95, -1.9, -Math.PI / 2, 3.0, 0.82, { bg: '#2c2a28', fg: '#f7efdc', size: 34 });
          [[-3.6, 0.2], [3.7, 1.3]].forEach(function (t) {
            cyl(g, 0.62, 0.62, 0.07, t[0], 0.76, t[1], std(0xefe6d6, 0.5), 20);
            cyl(g, 0.06, 0.1, 0.72, t[0], 0.37, t[1], std(0x4c4c4c, 0.5), 10);
            collBox(t[0], t[1], 1.3, 1.3, 0, 0.84, 'shop_table');
            [[0, 1.05], [0, -1.05]].forEach(function (o) {
              bx(g, 0.5, 0.08, 0.5, t[0] + o[0], 0.48, t[1] + o[1], std(0x9c6a44, 0.7), true);
              bx(g, 0.5, 0.62, 0.09, t[0] + o[0], 0.8, t[1] + o[1] + (o[1] > 0 ? 0.22 : -0.22), std(0x9c6a44, 0.7), true);
            });
            cyl(g, 0.13, 0.1, 0.1, t[0] + 0.18, 0.85, t[1] - 0.08, std(0xf6f2e8, 0.4), 10);
            cyl(g, 0.045, 0.04, 0.075, t[0] + 0.18, 0.94, t[1] - 0.08, std(0x6b4226, 0.5), 10);
          });
          cyl(g, 0.24, 0.18, 0.4, -5.15, 0.2, -2.6, std(0xb5673f, 0.8), 12);
          for (var pi = 0; pi < 5; pi++) { var pl = bx(g, 0.16, 0.55, 0.05, -5.15 + Math.sin(pi * 1.3) * 0.16, 0.72 + (pi % 2) * 0.14, -2.6 + Math.cos(pi * 1.3) * 0.1, std(0x3f9058, 0.8), false); pl.rotation.z = Math.sin(pi * 1.3) * 0.5; }
          // 左墙装饰画 + 菜单小牌 + 靠墙高脚桌
          picture(g, '今日手冲', '海盐焦糖拿铁', -5.9, 1.95, -1.2, Math.PI / 2, 1.15, 0.8, '#6b4a32');
          picture(g, '岛上慢生活', '栖霞咖啡', -5.9, 1.95, 0.2, Math.PI / 2, 1.15, 0.8, '#3f6f7a');
          picture(g, '新鲜出炉', '每日现烤', -5.9, 1.95, 1.6, Math.PI / 2, 1.15, 0.8, '#8a4b52');
          bx(g, 0.6, 0.06, 0.6, -5.2, 0.92, -0.5, std(0x9c6a44, 0.7), true);
          cyl(g, 0.05, 0.08, 0.9, -5.2, 0.46, -0.5, std(0x4c4c4c, 0.5), 8);
          collBox(-5.2, -0.5, 0.7, 0.7, 0, 0.95, 'shop_table');
          cyl(g, 0.1, 0.08, 0.07, -5.2, 0.99, -0.5, std(0xf6f2e8, 0.4), 10);
          bx(g, 0.32, 0.26, 0.32, -5.3, 0.5, 1.2, std(0x8a5a3a, 0.8), true);
          // R23：吧台下方暖光灯带 + 右后角小盆栽（贴墙，不堵展示台、桌椅与吧台）
          decoStrip(g, 1.6, 1.02, -3.3, 4.2, 0xffdfae);
          decoPlant(g, 4.6, 0, -3.0, 0.8);
        } },
      { kind: 'market', title: '栖霞果蔬铺', floor: 0xdcc7a2, wall: 0xf1efe2, skirt: 0x9aa07a, accent: 0x58a06a, bg: '#1f4a2c', lamp: 0xfff2d0,
        shelfLabel: '挑点新鲜水果', sx: -3.0, sz: -0.6, cx: 0.9, cz: 1.6,
        shelfLines: ['木筐里的水果还带着水珠：橙子、苹果、青提、火龙果，旁边插着手写价签。'],
        clerkLines: ['「{name}的水果都是今早刚到的，先尝后买啊！」'],
        build: function (g, def) {
          for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
            var cx0 = -4.6 + c * 1.5, cy0 = 0.42 + r * 0.55, cz0 = -2.7 - r * 0.62;
            // 木筐：底板 + 四边围板 + 两层水果（带叶子）+ 手写价签
            bx(g, 1.38, 0.07, 0.75, cx0, cy0, cz0, std(0xc59a66, 0.8), true);
            bx(g, 1.38, 0.2, 0.05, cx0, cy0 + 0.11, cz0 + 0.37, std(0xb58752, 0.8), false);
            bx(g, 1.38, 0.2, 0.05, cx0, cy0 + 0.11, cz0 - 0.37, std(0xb58752, 0.8), false);
            bx(g, 0.05, 0.2, 0.74, cx0 - 0.67, cy0 + 0.11, cz0, std(0xb58752, 0.8), false);
            bx(g, 0.05, 0.2, 0.74, cx0 + 0.67, cy0 + 0.11, cz0, std(0xb58752, 0.8), false);
            bx(g, 1.16, 0.03, 0.07, cx0, cy0 + 0.23, cz0 + 0.37, std(0xcf9f6c, 0.8), false);
            var fc = [0xf08a3c, 0xd94f4f, 0x8fc95a, 0xf3c84a, 0x9b6bd6, 0xe86a8a][(r * 3 + c) % 6];
            for (var fi = 0; fi < 5; fi++) gFruit(g, cx0 - 0.46 + fi * 0.23, cy0 + 0.05, cz0 - 0.12 + (fi % 2) * 0.2, fc, fi % 2 === 0);
            for (var fj = 0; fj < 4; fj++) gFruit(g, cx0 - 0.35 + fj * 0.23, cy0 + 0.15, cz0 + 0.02, fc, false);
            bx(g, 0.42, 0.22, 0.03, cx0, cy0 + 0.14, cz0 + 0.405, std(0x2f3a35, 0.8), false);
            bx(g, 0.28, 0.035, 0.035, cx0, cy0 + 0.19, cz0 + 0.41, std(0xfff6e0, 0.6), false);
            bx(g, 0.2, 0.035, 0.035, cx0, cy0 + 0.12, cz0 + 0.41, std(0xffd23f, 0.6), false);
          }
          collBox(-3.1, -3.1, 4.9, 2.1, 0, 1.9, 'shop_produce');
          bx(g, 1.0, 1.8, 3.6, 5.1, 0.9, -0.8, std(0xdbe9ee, 0.35, 0.1), true);
          bx(g, 0.06, 1.6, 3.3, 4.57, 0.92, -0.8, std(0x9fd9ea, 0.15, 0.1, 0x244a5a), false);
          collBox(5.1, -0.8, 1.1, 3.7, 0, 1.9, 'shop_fridge');
          bx(g, 1.7, 0.5, 1.7, 0.9, 0.3, 0.2, std(0xb88a56, 0.8), true);
          bx(g, 1.78, 0.07, 1.78, 0.9, 0.58, 0.2, std(0xfbf4e4, 0.6), false);
          collBox(0.9, 0.2, 1.8, 1.8, 0, 0.66, 'shop_display');
          for (var di = 0; di < 6; di++) { var dm = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), std([0xf08a3c, 0xd94f4f, 0x8fc95a][di % 3], 0.7)); dm.position.set(0.45 + (di % 3) * 0.42, 0.72, -0.12 + Math.floor(di / 3) * 0.48); g.add(dm); }
          bx(g, 1.0, 0.92, 2.4, -4.8, 0.46, 1.8, std(0xcaa373, 0.75), true);
          bx(g, 0.36, 0.12, 0.4, -4.8, 1.02, 2.0, std(0x3c4650, 0.5), true);
          bx(g, 0.3, 0.22, 0.05, -4.8, 1.16, 1.82, std(0x9fe0c0, 0.3, 0.2, 0x174534), false);
          collBox(-4.8, 1.8, 1.1, 2.5, 0, 1.05, 'shop_counter');
          for (var li = -1; li <= 1; li++) bx(g, 0.16, 0.05, 1.7, li * 3.0, 2.98, 0.2, new THREE.MeshBasicMaterial({ color: 0xfff4dc }), false);
        } },
      { kind: 'salon', title: '风格理发与手作', floor: 0xe8e2d8, wall: 0xfaf3ea, skirt: 0x8a8078, accent: 0xd88a5a, bg: '#3a2c2a', lamp: 0xfff0e0,
        shelfLabel: '看看发型画册', sx: -3.8, sz: 0.4, cx: 4.2, cz: -0.6,
        shelfLines: ['茶几上摊着几本发型画册，旁边的小黑板上写着「学生剪发八折」。'],
        clerkLines: ['「欢迎来到{name}！想剪短一点，还是只修修边？」'],
        build: function (g, def) {
          [-2.8, 0.6].forEach(function (mx) {
            bx(g, 1.3, 1.7, 0.08, mx, 1.6, -4.08, std(0x3c3430, 0.5), false);
            bx(g, 1.15, 1.55, 0.05, mx, 1.6, -4.02, std(0xcfe8f2, 0.1, 0.3, 0x33556a), false);
            bx(g, 1.3, 0.08, 0.55, mx, 0.82, -3.8, std(0x6b4a34, 0.7), true);
            for (var ci = 0; ci < 3; ci++) bx(g, 0.1, 0.16 + ci * 0.03, 0.1, mx - 0.42 + ci * 0.42, 0.94, -3.72, std([0x55b7d8, 0xe9a0b4, 0xf2c14e][ci], 0.5), false);
            cyl(g, 0.2, 0.22, 0.12, mx, 0.5, -2.85, std(0x3b3f45, 0.5, 0.3), 10);
            cyl(g, 0.06, 0.07, 0.42, mx, 0.24, -2.85, std(0xc9cdd2, 0.3, 0.6), 8);
            bx(g, 0.62, 0.12, 0.6, mx, 0.6, -2.85, std(0xd88a5a, 0.6), true);
            bx(g, 0.62, 0.66, 0.11, mx, 0.95, -2.55, std(0xd88a5a, 0.6), true);
            collBox(mx, -2.95, 0.8, 0.9, 0, 1.0, 'shop_chair');
          });
          bx(g, 1.1, 0.55, 2.3, 4.9, 0.28, -2.4, std(0xbfe2ee, 0.25, 0.15), true);
          bx(g, 0.75, 0.2, 0.75, 4.9, 0.62, -3.2, std(0xf4f8fa, 0.2, 0.3), true);
          collBox(4.9, -2.5, 1.2, 2.5, 0, 0.7, 'shop_bed');
          cyl(g, 0.26, 0.26, 0.5, 4.9, 1.5, -3.55, std(0xe7ebee, 0.4, 0.4), 12);
          bx(g, 0.9, 0.42, 2.2, -5.1, 0.25, 0.9, std(0x7c6a5a, 0.85), true);
          bx(g, 0.18, 0.62, 2.2, -5.45, 0.62, 0.9, std(0x6b5a4b, 0.85), true);
          collBox(-5.1, 0.9, 1.0, 2.3, 0, 0.5, 'shop_sofa');
          bx(g, 0.6, 0.06, 0.9, -4.1, 0.42, 0.9, std(0xe6d6c0, 0.6), true);
          bx(g, 1.3, 1.8, 0.5, 3.9, 0.9, 2.8, std(0xb78a5e, 0.8), true);
          for (var fi = 0; fi < 4; fi++) { if (fi % 2 === 0) gBottle(g, 3.45 + fi * 0.3, 1.81, 2.8, [0xe9a0b4, 0x6fb7d8, 0xf2c14e, 0x8fc97a][fi], 0.85); else gJar(g, 3.45 + fi * 0.3, 1.81, 2.8, [0xe9a0b4, 0x6fb7d8, 0xf2c14e, 0x8fc97a][fi], 0.85); }
          collBox(3.9, 2.8, 1.4, 0.6, 0, 1.8, 'shop_rack');
          addLight(g, 0, 2.7, -1.5, 0xfff2e2, 0.7, 14);
        } },
      { kind: 'workshop', title: '方岛修理铺', floor: 0xb9b4aa, wall: 0xe7e4dc, skirt: 0x6b6f78, accent: 0x3e93bd, bg: '#1c2f40', lamp: 0xf2f6ff,
        shelfLabel: '看看工具墙', sx: 0.0, sz: -1.9, cx: 2.6, cz: 0.5,
        shelfLines: ['工具墙上挂得整整齐齐：扳手、螺丝刀、电烙铁、放大镜，还有一排贴着标签的小零件盒。'],
        clerkLines: ['「{name}开门做生意，手机贴膜、配钥匙、修拉链都能弄，拿来我瞧瞧。」'],
        build: function (g, def) {
          bx(g, 7.2, 0.9, 1.05, 0, 0.45, -3.4, std(0x8a7a66, 0.75), true);
          bx(g, 7.3, 0.07, 1.15, 0, 0.92, -3.4, std(0xcfd6da, 0.35, 0.5), false);
          collBox(0, -3.4, 7.4, 1.2, 0, 1.0, 'shop_bench');
          bx(g, 6.6, 0.94, 0.08, 0, 1.51, -4.08, std(0xb98a5e, 0.85), false);
          for (var ti = 0; ti < 9; ti++) {
            var tx0 = -2.8 + ti * 0.7, th = 0.26 + (ti % 3) * 0.08;
            bx(g, 0.1, th, 0.07, tx0, 1.5, -4.0, std([0x3c4650, 0xd65f3c, 0x3e93bd, 0xf2c14e][ti % 4], 0.45, 0.3), false);
            if (ti % 2 === 0) cyl(g, 0.07, 0.07, 0.07, tx0, 1.5 + th / 2 + 0.06, -4.0, std(0x3c4650, 0.45, 0.3), 8);
          }
          bx(g, 0.36, 0.28, 0.42, -2.4, 1.08, -3.3, std(0x3f5a78, 0.5, 0.45), true);
          cyl(g, 0.03, 0.03, 0.55, 1.3, 1.22, -3.5, std(0x555b62, 0.5), 6);
          bx(g, 0.55, 0.12, 0.32, 1.3, 1.5, -3.35, std(0x2f5d7a, 0.4), true);
          bx(g, 0.5, 0.03, 0.28, 1.3, 1.43, -3.34, new THREE.MeshBasicMaterial({ color: 0xfff4d0 }), false);
          for (var bi = 0; bi < 4; bi++) bx(g, 0.42, 0.2, 0.36, 2.5 + (bi % 2) * 0.5, 1.06 + Math.floor(bi / 2) * 0.23, -3.35, std([0x3e93bd, 0xdba43f, 0x58a67a, 0x9768c9][bi], 0.6), false);
          bx(g, 1.25, 2.0, 0.6, 4.9, 1.0, -1.2, std(0x8d99a6, 0.55, 0.35), true);
          for (var sr = 0; sr < 3; sr++) for (var sc = 0; sc < 2; sc++) gStock(g, [0xf2b84b, 0x55b7d8, 0xe9675a, 0x77c47b, 0xd68ee0, 0xf2e3b3], 4.62 + sc * 0.5, 0.3 + sr * 0.62, -0.85, sr * 2 + sc, 0.95);
          collBox(4.9, -1.2, 1.35, 0.7, 0, 2.0, 'shop_rack');
          for (var ty = 0; ty < 3; ty++) { var tor = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.14, 8, 16), std(0x2e3238, 0.85)); tor.position.set(-4.9, 0.45 + ty * 0.32, 0.4 + (ty % 2) * 0.15); tor.rotation.x = Math.PI / 2; g.add(tor); }
          collBox(-4.9, 0.45, 0.9, 1.1, 0, 1.1, 'shop_tyres');
          bx(g, 0.9, 0.7, 0.7, -4.9, 0.36, -2.0, std(0xc7a171, 0.85), true);
          bx(g, 0.8, 0.6, 0.6, -4.85, 1.0, -2.0, std(0xb98f5e, 0.85), true);
          collBox(-4.9, -2.0, 1.0, 0.9, 0, 1.35, 'shop_boxes');
          bx(g, 1.0, 0.92, 2.0, 3.9, 0.46, 1.9, std(0xb7a58a, 0.75), true);
          collBox(3.9, 1.9, 1.1, 2.1, 0, 1.0, 'shop_counter');
        } },
      { kind: 'care', title: '方岛药房与宠物屋', floor: 0xe4eef0, wall: 0xf7fbfc, skirt: 0x9fc2c9, accent: 0x4bb7c9, bg: '#1f4a5a', lamp: 0xf2fbff,
        shelfLabel: '看看药柜', sx: -2.4, sz: -1.9, cx: 3.4, cz: -0.4,
        shelfLines: ['一排排小抽屉贴着工整的标签：创可贴、退热贴、晕车药、碘伏棉签……都摆得清清楚楚。'],
        clerkLines: ['「欢迎光临{name}，哪里不舒服？猫猫狗狗的驱虫药也有哦。」'],
        build: function (g, def) {
          for (var sx = 0; sx < 4; sx++) {
            var cx0 = -4.2 + sx * 1.9;
            bx(g, 1.7, 2.0, 0.55, cx0, 1.0, -3.7, std(0xf2f6f7, 0.7), true);
            for (var rw = 0; rw < 4; rw++) for (var gi = 0; gi < 5; gi++) { var mx0 = cx0 - 0.6 + gi * 0.3, my0 = 0.32 + rw * 0.46, mc = [0x7fc8e8, 0xf6f6f6, 0x8fd9b8, 0xf4a8a8, 0xfad27a][(sx + rw + gi) % 5]; if ((sx + rw + gi) % 3 === 0) gBottle(g, mx0, my0, -3.38, mc, 0.72); else if ((sx + rw + gi) % 3 === 1) gBox(g, mx0, my0, -3.38, mc, 0.72); else gJar(g, mx0, my0, -3.38, mc, 0.72); }
            for (var pg = 0; pg < 4; pg++) gPriceTag(g, cx0 - 0.6 + pg * 0.4, 0.32 + rw * 0.46 + 0.32, -3.415, 0.16);
            collBox(cx0, -3.7, 1.8, 0.7, 0, 2.1, 'shop_cab');
          }
          bx(g, 1.0, 0.92, 2.6, 4.8, 0.46, -1.6, std(0xeef4f5, 0.6), true);
          bx(g, 1.06, 0.08, 2.7, 4.8, 0.96, -1.6, std(0xffffff, 0.4), false);
          collBox(4.8, -1.6, 1.1, 2.7, 0, 1.05, 'shop_counter');
          bx(g, 0.36, 0.26, 0.34, 4.75, 1.12, -0.9, std(0x4bb7c9, 0.5), true);
          // 宠物角：猫爬架 + 软垫 + 食盆 + 小窝
          bx(g, 0.7, 0.12, 0.7, -4.6, 0.24, 2.2, std(0xe6c9a2, 0.85), true);
          bx(g, 0.14, 1.1, 0.14, -4.6, 0.85, 2.4, std(0xd9c2a0, 0.85), true);
          bx(g, 0.85, 0.12, 0.85, -4.6, 1.46, 2.2, std(0xf3e3c9, 0.85), true);
          bx(g, 0.5, 0.12, 0.5, -4.6, 0.66, 1.9, std(0xf3e3c9, 0.85), true);
          collBox(-4.6, 2.2, 0.95, 1.0, 0, 1.55, 'shop_cat');
          var bed = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.16, 8, 18), std(0xf4a8b8, 0.85)); bed.position.set(3.8, 0.2, 2.3); bed.rotation.x = Math.PI / 2; g.add(bed);
          var bedIn = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18), std(0xfbe3e8, 0.9)); bedIn.position.set(3.8, 0.16, 2.3); bedIn.rotation.x = -Math.PI / 2; g.add(bedIn);
          collBox(3.8, 2.3, 1.1, 1.1, 0, 0.4, 'shop_bed');
          cyl(g, 0.16, 0.12, 0.1, 2.6, 0.14, 2.6, std(0x55b7d8, 0.5), 12);
          // 中间矮展台（宠物粮 / 保健品）
          bx(g, 1.8, 0.5, 1.0, 0.2, 0.3, 0.6, std(0xbfe3ea, 0.6), true);
          bx(g, 1.86, 0.06, 1.06, 0.2, 0.58, 0.6, std(0xffffff, 0.4), false);
          collBox(0.2, 0.6, 1.9, 1.1, 0, 0.62, 'shop_display');
          for (var di = 0; di < 4; di++) gStock(g, [0x4bb7c9, 0xf4a8b8, 0x8fd9b8, 0xfad27a], -0.42 + di * 0.4, 0.62, 0.6, di + 2, 0.95);
          addLight(g, 0, 2.8, 0.2, 0xf4fbff, 0.9, 17);
          // R23：药柜上方洁净蓝白灯带 + 右后角绿植（贴墙，不堵宠物角、展台与收银台）
          decoStrip(g, 0, 2.15, -3.6, 7.0, 0x9fe8f2);
          decoPlant(g, 4.4, 0, -3.2, 0.8);
        } },
      { kind: 'study', title: '方岛书店与自习室', floor: 0xa77c54, wall: 0xf1e8d8, skirt: 0x6b4a32, accent: 0x2f7d7a, bg: '#1f3a3c', lamp: 0xffeccc,
        shelfLabel: '翻翻书架上的书', sx: -1.6, sz: -1.6, cx: 3.2, cz: -0.6,
        shelfLines: ['书架从地板顶到天花板，按颜色排得整整齐齐。最显眼的一格放着《方岛风物志》和几本旧漫画。'],
        clerkLines: ['「欢迎来到{name}，靠窗的自习位随便坐，书可以拿去翻，别折页就行。」'],
        build: function (g, def) {
          for (var fx = -5; fx <= 5; fx += 2) bx(g, 1.94, 0.015, 7.8, fx, 0.055, 0, std(0xb98b60, 0.75), false);
          var bookCols = [0xd65f3c, 0x3e93bd, 0xdba43f, 0x58a67a, 0x9768c9, 0xd97a9a, 0xf2e3b3, 0x46627a];
          // 北墙整面书墙
          for (var bx0 = 0; bx0 < 5; bx0++) {
            var cx0 = -4.4 + bx0 * 1.75;
            bx(g, 1.6, 2.3, 0.5, cx0, 1.15, -3.82, std(0x7b5638, 0.8), true);
            for (var rw = 0; rw < 5; rw++) {
              bx(g, 1.5, 0.06, 0.5, cx0, 0.32 + rw * 0.42, -3.58, std(0x9a6f48, 0.75), false);
              for (var bi = 0; bi < 8; bi++) {
                var bh = 0.24 + ((bx0 + bi + rw) % 3) * 0.05;
                bx(g, 0.13, bh, 0.28, cx0 - 0.6 + bi * 0.17, 0.35 + rw * 0.42 + bh / 2, -3.55, std(bookCols[(bx0 * 3 + rw * 2 + bi) % bookCols.length], 0.8), false);
              }
            }
            collBox(cx0, -3.8, 1.7, 0.65, 0, 2.4, 'shop_bookshelf');
          }
          // 左侧矮书柜
          bx(g, 0.55, 1.5, 3.2, -5.55, 0.75, 0.6, std(0x7b5638, 0.8), true);
          for (var li2 = 0; li2 < 5; li2++) bx(g, 0.2, 0.3, 0.36, -5.25, 0.5 + (li2 % 2) * 0.45, -0.7 + Math.floor(li2 / 2) * 0.7, std(bookCols[li2], 0.8), false);
          collBox(-5.55, 0.6, 0.65, 3.3, 0, 1.5, 'shop_bookshelf');
          // 自习桌 + 绿罩台灯 + 椅子
          [-1.8, 1.4].forEach(function (tx) {
            bx(g, 2.0, 0.08, 1.0, tx, 0.78, -0.2, std(0xa97848, 0.65), true);
            bx(g, 0.1, 0.72, 0.86, tx - 0.85, 0.38, -0.2, std(0x6b4a30, 0.75), true);
            bx(g, 0.1, 0.72, 0.86, tx + 0.85, 0.38, -0.2, std(0x6b4a30, 0.75), true);
            collBox(tx, -0.2, 2.1, 1.1, 0, 0.84, 'shop_desk');
            [[-0.55, 0], [0.55, 0]].forEach(function (o, oi) {
              cyl(g, 0.05, 0.13, 0.04, tx + o[0], 0.85, -0.2 + o[1], std(0x2f7d7a, 0.5, 0.3), 10);
              cyl(g, 0.025, 0.025, 0.26, tx + o[0], 0.99, -0.2 + o[1], std(0x2f7d7a, 0.5, 0.3), 8);
              bx(g, 0.34, 0.14, 0.2, tx + o[0], 1.15, -0.2 + o[1] - 0.08, std(0x2f7d7a, 0.4, 0.2), false);
              bx(g, 0.3, 0.04, 0.16, tx + o[0], 1.075, -0.2 + o[1] - 0.06, new THREE.MeshBasicMaterial({ color: 0xfff2c4 }), false);
              bx(g, 0.5, 0.08, 0.5, tx + o[0], 0.48, 0.55 + oi * 0.0, std(0x8a5c38, 0.75), true);
              bx(g, 0.5, 0.58, 0.08, tx + o[0], 0.79, 0.82, std(0x8a5c38, 0.75), true);
              bx(g, 0.28, 0.04, 0.34, tx + o[0] - 0.12, 0.84, -0.28, std(0xf6efdd, 0.9), false);
            });
          });
          // 收银台（靠右墙）
          bx(g, 1.0, 0.94, 2.4, 4.9, 0.47, 2.0, std(0x7b5638, 0.78), true);
          bx(g, 1.08, 0.07, 2.5, 4.9, 0.97, 2.0, std(0xcda679, 0.7), false);
          collBox(4.9, 2.0, 1.1, 2.5, 0, 1.05, 'shop_counter');
          bx(g, 0.34, 0.26, 0.34, 4.85, 1.14, 1.2, std(0x33404d, 0.5), true);
          // R23：左前角绿植 + 书墙顶暖光灯带 + 右墙小挂画（贴墙，不堵自习桌与收银台）
          decoPlant(g, -5.2, 0, 2.6, 0.85);
          decoStrip(g, 0, 2.5, -3.8, 9.0, 0xffe8b8);
          picture(g, '窗边阅读', '安静自习', 5.9, 1.9, 2.0, Math.PI / 2, 1.3, 0.9, '#1f3a3c');
        } },
      { kind: 'flower', title: '栖霞花店', floor: 0xc9b593, wall: 0xf6f1e4, skirt: 0x86a07a, accent: 0xe06f9a, bg: '#2a5a3c', lamp: 0xfff4e0,
        shelfLabel: '闻闻今天的鲜花', sx: -2.4, sz: -0.6, cx: 2.6, cz: 1.0,
        shelfLines: ['木桶和花架上一束束鲜花还带着水汽：向日葵、粉玫瑰、小雏菊、满天星，还有一盆圆滚滚的多肉。'],
        clerkLines: ['「欢迎来{name}！送人还是自己养？我帮你搭一束。」'],
        build: function (g, def) {
          for (var fx = -5; fx <= 5; fx += 2) bx(g, 1.94, 0.015, 7.8, fx, 0.055, 0, std(0xd8c5a0, 0.8), false);
          // 三级花架（北墙）
          var bloomCols = [0xf26d8e, 0xffd24a, 0xf6f2ee, 0xb48ce8, 0xf08a4b, 0xff97b4];
          [-3.8, -0.6, 2.6].forEach(function (fb) {
            for (var lv = 0; lv < 3; lv++) {
              var cx0 = fb + lv * 0.45, cy0 = 0.3 + lv * 0.6;
              bx(g, 1.6, 0.12, 0.8, cx0, cy0, -3.35, std(0xb98a5a, 0.8), true);
              for (var bi = 0; bi < 3; bi++) {
                var bx1 = cx0 - 0.5 + bi * 0.5;
                cyl(g, 0.16, 0.12, 0.28, bx1, cy0 + 0.2, -3.35, std([0x7fb4c9, 0xe8a6b8, 0xc9b28a][(bi + lv) % 3], 0.4, 0.2), 10);
                cyl(g, 0.025, 0.025, 0.42, bx1, cy0 + 0.5, -3.35, std(0x3f9058, 0.8), 6);
                for (var pi = 0; pi < 3; pi++) { var bm = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), std(bloomCols[(lv * 3 + bi + pi + (fb > 0 ? 2 : 0)) % bloomCols.length], 0.75)); bm.position.set(bx1 + Math.sin(pi * 2.1) * 0.11, cy0 + 0.64 + (pi % 2) * 0.07, -3.35 + Math.cos(pi * 2.1) * 0.09); g.add(bm); }
              }
            }
            collBox(fb + 0.45, -3.35, 3.9, 0.95, 0, 1.7, 'shop_stand');
          });
          // 左侧高花架：垂吊绿植 + 大盆栽
          bx(g, 0.5, 1.9, 0.5, -5.2, 0.95, -2.6, std(0x8a6a48, 0.8), true);
          for (var gi2 = 0; gi2 < 5; gi2++) { var lv2 = bx(g, 0.2, 0.7, 0.07, -5.2 + (gi2 - 2) * 0.12, 1.5 - Math.abs(gi2 - 2) * 0.16, -2.6 + 0.32, std(0x3f9058, 0.8), false); lv2.rotation.x = 0.5; }
          cyl(g, 0.3, 0.22, 0.45, -5.2, 0.22, 2.4, std(0xc98a5a, 0.8), 12);
          for (var lp = 0; lp < 6; lp++) { var lf = bx(g, 0.2, 0.8, 0.06, -5.2 + Math.sin(lp * 1.1) * 0.24, 0.85 + (lp % 2) * 0.3, 2.4 + Math.cos(lp * 1.1) * 0.2, std(0x4aa060, 0.8), false); lf.rotation.z = Math.sin(lp * 1.1) * 0.6; }
          collBox(-5.2, -2.6, 0.7, 1.4, 0, 1.9, 'shop_plant');
          // 中央圆形花桌 + 包装纸/剪刀/洒水壶
          cyl(g, 0.95, 0.95, 0.08, -0.4, 0.8, 0.3, std(0xb98a5a, 0.7), 20);
          cyl(g, 0.12, 0.18, 0.78, -0.4, 0.4, 0.3, std(0x7b5638, 0.8), 10);
          collBox(-0.4, 0.3, 1.9, 1.9, 0, 0.86, 'shop_table');
          for (var fi2 = 0; fi2 < 4; fi2++) { var fb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), std(bloomCols[fi2], 0.75)); fb.position.set(-0.82 + (fi2 % 2) * 0.6, 0.95, 0.04 + Math.floor(fi2 / 2) * 0.5); g.add(fb); }
          cyl(g, 0.14, 0.11, 0.24, 0.2, 0.97, 0.35, std(0x6fb7d8, 0.4, 0.25), 10);
          bx(g, 0.34, 0.04, 0.5, 0.36, 1.1, 0.26, std(0xf6d899, 0.85), false);
          // 右侧收银台 + 花束冷柜
          bx(g, 1.0, 0.94, 2.6, 4.95, 0.47, 1.4, std(0xcfb28a, 0.75), true);
          bx(g, 1.08, 0.07, 2.7, 4.95, 0.97, 1.4, std(0xf6efe1, 0.6), false);
          collBox(4.95, 1.4, 1.1, 2.7, 0, 1.05, 'shop_counter');
          bx(g, 0.4, 0.32, 0.36, 4.9, 1.16, 0.7, std(0x33404d, 0.5), true);
          // R23：后角绿植 + 背墙暖光灯带 + 左墙小挂画（贴墙，不堵花架、花桌与收银台）
          decoPlant(g, 4.4, 0, -3.2, 0.85);
          decoStrip(g, 0, 2.15, -3.3, 8.0, 0xffe0c0);
          picture(g, '一束鲜花', '当日新鲜', -5.9, 1.9, 1.6, Math.PI / 2, 1.3, 0.9, '#2a5a3c');
        } }
    ];
    SHOPS.forEach(function (cfg) {
      I.defs.push({
        id: 'shop_' + cfg.kind, name: cfg.title, w: 12, d: 8.4, h: 3.2,
        entry: { x: 0, z: 3.15, y: 0.06, ry: 0 }, exitPos: null,
        build: function (g, def) {
          shell(g, 12, 8.4, 4.6, { floor: cfg.floor, wall: cfg.wall, skirt: cfg.skirt || 0xb29065, lampColor: cfg.lamp || 0xffe0a8 });
          var accent = std(cfg.accent, 0.75);
          def.gsAccent = accent;
          var tex = XF.world.mats.textTexture(cfg.title, { w: 640, h: 128, bg: cfg.bg || '#183b50', fg: '#fff7e0', size: cfg.title.length > 6 ? 52 : 64 });
          def.gsSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.28), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
          def.gsSign.position.set(0, 2.66, -4.15); g.add(def.gsSign);
          bx(g, 2.2, 0.08, 0.08, -4.3, 2.66, -4.1, accent, false); bx(g, 2.2, 0.08, 0.08, 4.3, 2.66, -4.1, accent, false);
          cfg.build(g, def, accent);
          def._shopTitle = cfg.title; def._clerkLine = CLERK_LINE[cfg.kind] || CLERK_LINE.generic;
          var ck = CLERK_OPT[cfg.kind] || CLERK_OPT.generic, cpos = CLERK_POS[cfg.kind] || CLERK_POS.generic;
          addClerk(g, def, Object.assign({}, ck), cpos[0], cpos[1], cpos[2], ck.name);
          addLight(g, 0, 2.8, 0.5, 0xffe8c0, 0.9, 16);
          addLight(g, -2.5, 2.2, -2.0, cfg.lamp || 0xfff2d8, 0.4, 11);
          spot(def, 'gs_shelf', cfg.sx, cfg.sz, 2.4, cfg.shelfLabel || '看看货架 · 挑点东西买', function () {
            shopOpen(cfg.kind, cfg.title, cfg.clerkLines && cfg.clerkLines[0]);
          });
          spot(def, 'gs_clerk', cpos[0], cpos[1], 2.3, '和店员说话 · 买东西', function () {
            shopOpen(cfg.kind, cfg.title, cfg.clerkLines && cfg.clerkLines[0]);
          });
          spot(def, 'gs_exit', 0, 3.55, 1.9, '推门回到街上', function () { I.exit(); });
        }
      });
    });
    // 分配独立坐标原点
    I.defs.forEach(function (d, i) {
      if (!d.origin) d.origin = { x: 6000 + (i % 4) * 150, z: 6000 + Math.floor(i / 4) * 150 };
      d.spots = d.spots || [];
      I.list[d.id] = d;
    });
  }

  // ---------- R74 性能：室内「进门再建 / 出门释放」+ 静态网格按材质合并 ----------
  // 玩家同一时刻只在一间室内：r71/r72/civic_int 这 15 间 SSS 室内不在启动期一次性建完，
  // 只建每间一个空 Group，I.enter 那一帧再 build + 合并，离开时清空子节点、释放几何/贴图、撤掉本房间碰撞体。
  // 其余带门扇动画/店员联动/通用店改造的室内保持启动期建好。
  var LAZY_IDS = { hosp_1f: 1, hosp_ward: 1, clinic_east: 1, fengnian_b1: 1, bookshop: 1, sams_club: 1, cloud_capsule: 1, haojieduo: 1 };
  function isLazyId(id) { return /^r71_/.test(id) || /^r72_/.test(id) || !!LAZY_IDS[id]; }
  I.lazyOn = true;
  try { if (/[?&]lazyint=0/.test(location.search || '')) I.lazyOn = false; } catch (eLZ) { }
  I.lazyStats = {};
  // 懒建发生在 boot 收尾的 fixColorSpace(scene) 之后：这里补做同样的 sRGB→线性转换（__lin 标记保证共享材质不重复转）
  function fixLazyColors(root) {
    var seenMat = new Set(), seenGeo = new Set();
    function conv(c) { if (c && c.isColor && !c.__lin) { c.convertSRGBToLinear(); c.__lin = true; } }
    root.traverse(function (o) {
      var mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
      if (mats) for (var i = 0; i < mats.length; i++) {
        var m = mats[i];
        if (!m || seenMat.has(m)) continue;
        seenMat.add(m);
        if (m.isShaderMaterial || m.isRawShaderMaterial || m.isSpriteMaterial) continue;
        conv(m.color); conv(m.emissive); conv(m.specular); conv(m.sheenColor);
      }
      var g = o.geometry;
      if (g && g.attributes && g.attributes.color && !seenGeo.has(g)) {
        seenGeo.add(g);
        var arr = g.attributes.color.array;
        if (arr && arr.length > 4) {
          for (var k = 0; k < arr.length; k++) arr[k] = Math.pow(arr[k], 2.2);
          g.attributes.color.needsUpdate = true;
        }
      }
    });
  }
  function matSig(m) {
    if (!m) return '';
    return [m.type, m.color ? m.color.getHex() : 0,
      m.roughness === undefined ? '' : m.roughness, m.metalness === undefined ? '' : m.metalness,
      m.emissive ? m.emissive.getHex() : 0, m.emissiveIntensity === undefined ? '' : m.emissiveIntensity,
      m.opacity, m.side, m.toneMapped, m.vertexColors ? 1 : 0, m.alphaTest || 0,
      m.depthWrite === false ? 0 : 1, m.map ? m.map.uuid : '', m.envMap ? m.envMap.uuid : '',
      m.envMapIntensity === undefined ? '' : m.envMapIntensity].join('|');
  }
  function mergeStatic(g) {
    var mg = XF.util && XF.util.mergeGeoms;
    var before = 0;
    g.traverse(function (o) { if (o.isMesh) before++; });
    if (!mg) return { before: before, after: before, groups: 0 };
    g.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
    var buckets = {}, order = [];
    g.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
      var m = o.material;
      if (!m || Array.isArray(m) || m.transparent || m.depthWrite === false) return;
      if (o.userData && o.userData.noMerge) return;
      // 静态人物（FangActor）与任何 noMerge 子树的网格保持原样，不能拆散父子层级
      var a = o, skip = false;
      while (a && a !== g) { if (a.name === 'npc' || (a.userData && a.userData.noMerge)) { skip = true; break; } a = a.parent; }
      if (skip) return;
      if (o.geometry && o.geometry.morphAttributes && Object.keys(o.geometry.morphAttributes).length) return;
      var key = matSig(m) + '|' + (o.receiveShadow ? 1 : 0);
      var b = buckets[key];
      if (!b) { b = buckets[key] = { mat: m, recv: !!o.receiveShadow, list: [] }; order.push(key); }
      b.list.push(o);
    });
    var groups = 0;
    for (var k = 0; k < order.length; k++) {
      var bk = buckets[order[k]];
      if (bk.list.length < 2) continue;
      var geos = [];
      for (var j = 0; j < bk.list.length; j++) {
        var src = bk.list[j];
        var cg = src.geometry.clone();
        cg.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, src.matrixWorld));
        geos.push(cg);
      }
      var merged = mg(geos);
      for (var q = 0; q < geos.length; q++) geos[q].dispose();
      var mm = new THREE.Mesh(merged, bk.mat);
      mm.receiveShadow = bk.recv;
      mm.castShadow = false;   // 与 boot.js 的 noShadow 规则一致：室内组不参与阴影 pass
      mm.name = 'merged';
      g.add(mm);
      for (var r = 0; r < bk.list.length; r++) {
        var old = bk.list[r];
        if (old.parent) old.parent.remove(old);
      }
      groups++;
    }
    var after = 0;
    g.traverse(function (o) { if (o.isMesh) after++; });
    return { before: before, after: after, groups: groups };
  }
  // R74b：出口醒目化改为「真实门」，不再铺荧光贴花（用户明确否掉，觉得扎眼不真实）
  function addExitDecals(g, def) { }   // 保留空壳，兼容既有调用点
  function buildLazyDef(def) {
    if (!def || def._built) return;
    var t0 = (window.performance && performance.now) ? performance.now() : 0;
    def._built = true;
    var g = def.group;
    I.curOrigin = def.origin;
    I._buildDef = def;
    def.spots = [];
    var cols = XF.world && XF.world.colliders;
    var colBefore = cols ? cols.length : 0;
    try {
      def.build(g, def);
    } catch (eB) {
      if (window.console) console.error('[interiors] 懒建失败 ' + def.id, eB);
    }
    try { addExitDecals(g, def); } catch (eED) { }
    if (cols && cols.length > colBefore) def._colSlice = cols.slice(colBefore);
    try { fixLazyColors(g); } catch (eFC) { }
    // 室内组不参与阴影（与启动期 noShadow 处理后保持一致）
    g.traverse(function (o) { if (o.isMesh) o.castShadow = false; });
    var ms = mergeStatic(g);
    if (!def._spotsDone) {
      def._spotsDone = true;
      if (XF.game && XF.game.registerInteractable) {
        def.spots.forEach(function (s) {
          var it = Object.assign({ interior: def.id }, s);
          if (XF.game.wrapSpot) XF.game.wrapSpot(it);
          XF.game.registerInteractable(it);
        });
      }
    }
    g.visible = (I.current === def);
    var used = (window.performance && performance.now) ? Math.round(performance.now() - t0) : 0;
    I.lazyStats[def.id] = { meshesBefore: ms.before, meshesAfter: ms.after, groups: ms.groups, colliders: def._colSlice ? def._colSlice.length : 0, ms: used };
    I.curOrigin = { x: 0, z: 0 }; I._buildDef = null;
    try { if (window.console) console.info('[interiors] 进门再建 ' + def.id + '：网格 ' + ms.before + ' → ' + ms.after + '（合并 ' + ms.groups + ' 组），碰撞体 ' + (def._colSlice ? def._colSlice.length : 0) + '，' + used + 'ms'); } catch (eC) { }
  }
  function releaseLazyDef(def) {
    if (!def || !def._lazy || !def._built) return;
    var g = def.group;
    if (g) {
      var geos = [], mats = [], maps = [];
      g.traverse(function (o) {
        if (!o.isMesh) return;
        if (o.geometry) geos.push(o.geometry);
        var mm = o.material;
        if (mm) { if (Array.isArray(mm)) for (var a = 0; a < mm.length; a++) mats.push(mm[a]); else mats.push(mm); }
      });
      for (var i = g.children.length - 1; i >= 0; i--) g.remove(g.children[i]);
      for (var gi = 0; gi < geos.length; gi++) { try { geos[gi].dispose(); } catch (eG) { } }
      for (var mi = 0; mi < mats.length; mi++) {
        var mt = mats[mi];
        if (!mt) continue;
        // 玻璃等全局共享材质（glass.js / 外部标记 noDispose）不释放，避免影响房间外的同一材质实例
        if (mt.userData && (mt.userData.glass || mt.userData.noDispose || mt.userData.shared)) continue;
        try {
          if (mt.map && maps.indexOf(mt.map) < 0) maps.push(mt.map);
          mt.dispose();
        } catch (eM) { }
      }
      for (var ti = 0; ti < maps.length; ti++) { try { maps[ti].dispose(); } catch (eT) { } }
      g.visible = false;
    }
    if (def._colSlice && XF.world && XF.world.colliders) {
      var cs = XF.world.colliders;
      for (var ci = 0; ci < def._colSlice.length; ci++) {
        var idx = cs.indexOf(def._colSlice[ci]);
        if (idx >= 0) cs.splice(idx, 1);
      }
    }
    def._colSlice = null;
    def._built = false;
  }
  I.buildAll = function (scene) {
    defineInteriors();
    I.root = new THREE.Group(); I.root.name = 'interiors'; scene.add(I.root);
    I.defs.forEach(function (def) {
      I.curOrigin = def.origin;
      I._buildDef = def;
      var g = new THREE.Group(); g.name = 'interior_' + def.id;
      g.position.set(def.origin.x, 0, def.origin.z);
      I.root.add(g);
      def.group = g;
      def.spots = [];
      // 懒建：只留空 Group（坐标原点还在，入口/传送/显隐都不用改），进门再建
      if (I.lazyOn && isLazyId(def.id)) {
        def._lazy = true; def._built = false;
        g.visible = false;
        return;
      }
      def.build(g, def);
      try { addExitDecals(g, def); } catch (eED) { }
      // 每个室内的交互点挂到全局列表
      if (XF.game && XF.game.registerInteractable) {
        def.spots.forEach(function (s) { XF.game.registerInteractable(Object.assign({ interior: def.id }, s)); });
      }
    });
    I.curOrigin = { x: 0, z: 0 }; I._buildDef = null;
    // 所有室内默认不参与渲染：十几套室内常驻会让 draw call 翻倍，是卡顿的另一半原因
    I.defs.forEach(function (d) { if (d.group) d.group.visible = false; });
    // 室内与城市之间加一堵“传送门”外不可见的隔离：无需，距离够远
  };
  // 只渲染当前所在的室内
  I.syncVisibility = function () {
    for (var k in I.list) {
      var d = I.list[k];
      if (d.group) d.group.visible = (I.current === d);
    }
    // R61：方佳地下室的大房间地板在 y=-1.7（低于海平面），不隐藏海面时海水会灌满整间地下室
    var oc = XF.world && XF.world.ocean && XF.world.ocean.mesh;
    if (oc) oc.visible = !(I.current && I.current.id === 'base');
  };
  // R61：室内真实门扇开关（E 触发；开门后门扇碰撞移除，可以真正走出门洞）
  I.doorToggle = function (def) {
    var d = def && def._door; if (!d) return false;
    var P = XF.player;
    if (d.open && P && P.x > d.col.minX - 0.3 && P.x < d.col.maxX + 0.3 && P.z > d.col.minZ - 0.55 && P.z < d.col.maxZ + 0.4) {
      if (XF.ui && XF.ui.hud) XF.ui.hud.toast('先退后一步，别夹到门');
      return false;
    }
    d.open = !d.open; d.target = d.open ? 1 : 0;
    var cols = XF.world.colliders || [], i = cols.indexOf(d.col);
    if (d.open) { if (i >= 0) cols.splice(i, 1); } else { if (i < 0) cols.push(d.col); }
    if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('door'); } catch (e) { } }
    if (XF.ui && XF.ui.hud) XF.ui.hud.toast(d.open ? '推开了门 · 再按 E 或直接走出去' : '门关上了', 1200);
    return true;
  };
  // R16：当前室内的实体店员——玩家走近时转头看向玩家，并播放待机小动作
  I.update = function (dt) {
    // R32：兜底显隐——部分室内（天空王国商城等）在 buildAll 的“默认全隐”之后才注册，Group 默认
    // visible=true，而室内合并网格 frustumCulled=false，9km 外都整栋绘制（商城 1F 一块 45 万 tri）。
    // 非当前室内一律隐藏，代价只是每帧遍历 defs（约 20 个布尔判断）。
    for (var di = 0; di < I.defs.length; di++) {
      var dd = I.defs[di];
      if (dd !== I.current && dd.group && dd.group.visible) dd.group.visible = false;
      // R61：室内门扇摆门动画（开/关平滑过渡）
      if (dd._door) {
        var dr = dd._door, want = dr.open ? 1 : 0;
        if (Math.abs(dr.k - want) > 0.002) {
          dr.k += (want - dr.k) * Math.min(1, dt * 9);
          dr.pivot.rotation.y = -dr.k * Math.PI * 0.56;
        }
      }
    }
    var def = I.current; if (!def) return;
    // R61：推开室内门后真的从门洞走出去 → 自动离开室内
    if (def._door && def._door.open && XF.player && def.origin && def.d) {
      var outZ = XF.player.z - def.origin.z;
      if (outZ > def.d / 2 + 0.42) { I.exit(); return; }
    }
    if (def.id === 'convenience' && def.origin && XF.actors && XF.actors.npc) {
      var ck = XF.actors.npc.get('clerk');
      if (ck) {
        var ctx = def.origin.x + 1.7, ctz = def.origin.z + 1.15;
        if (Math.abs(ck.x - ctx) > 1 || Math.abs(ck.z - ctz) > 1) {
          ck.x = ctx; ck.z = ctz; ck.y = 0.07;
          if (ck.group) ck.group.position.set(ctx, ck.y, ctz);
        }
      }
    }
    // R17：遍历所有店员（商场每层多个），按玩家 y 过滤非同层店员，避免跨层转头
    var p = XF.player;
    var list = def.clerkList;
    if (!list && def.clerkActor && def.clerkAt) list = [{ a: def.clerkActor, x: def.clerkAt.x, z: def.clerkAt.z, ry: def.clerkAt.ry, y: 0.07 }];
    if (list && p && def.origin) {
      for (var ci = 0; ci < list.length; ci++) {
        var it = list[ci], a = it.a; if (!a || !a.group) continue;
        var lx = p.x - def.origin.x, lz = p.z - def.origin.z;
        var dx = lx - it.x, dz = lz - it.z, d2 = dx * dx + dz * dz;
        if (Math.abs((p.y || 0) - (it.y || 0.07)) > 2.7) { if (a.update) a.update(dt, { speed: 0 }); continue; }
        if (d2 < 30 && d2 > 0.35) {
          // mall 店员 actor 直接放实际 local 坐标，rotation 即世界朝向；其他室内 actor 在原点由组旋转，相对关系一致
          var want = Math.atan2(dx, dz), cur = a.group.rotation.y, diff = want - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          a.group.rotation.y = cur + diff * Math.min(1, dt * 4.2);
        } else if (d2 >= 30) {
          var back = it.ry - a.group.rotation.y;
          while (back > Math.PI) back -= Math.PI * 2;
          while (back < -Math.PI) back += Math.PI * 2;
          if (Math.abs(back) > 0.02) a.group.rotation.y += back * Math.min(1, dt * 1.6);
        }
        if (a.update) a.update(dt, { speed: 0 });
      }
    }
    if (def._mallTick) def._mallTick(dt);
  };

  // 进入室内
  I.enter = function (id, spotId) {
    var def = I.list[id]; if (!def) return false;
    if (!I.current && XF.player) {
      I.exitPos = { x: XF.player.x, z: XF.player.z, y: XF.player.y, ry: XF.player.yaw };
      if (def.exitPos) I.exitPos = def.exitPos;
    }
    var prev = I.current;
    if (def._lazy && !def._built) buildLazyDef(def);
    if (prev && prev !== def && prev._lazy && prev._built) releaseLazyDef(prev);
    I.current = def;
    if (I.syncVisibility) I.syncVisibility();
    var entry = def.entry || { x: 0, z: 0, y: 0.1, ry: 0 };
    if (spotId) {
      var s = null; def.spots.forEach(function (sp) { if (sp.id === spotId) s = sp; });
      if (s) entry = { x: s.lx, z: s.lz + 0.8, y: s.y !== undefined ? s.y : entry.y, ry: entry.ry };
    }
    if (XF.player) XF.player.teleport(def.origin.x + entry.x, entry.y !== undefined ? entry.y : 0.1, def.origin.z + entry.z, entry.ry || 0, true);
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
    if (XF.ui && XF.ui.hud) XF.ui.hud.toast('进入：' + def.name);
    return true;
  };
  // R10：进入任意门面店（共用通用社区商铺室内，按店名/行业替换招牌与主色）
  // R12-3：按店名行业分配到九套独立室内（每栋店一个专属房间）
  I.SHOP_KINDS = ['retail', 'noodle', 'cafe', 'market', 'salon', 'workshop', 'care', 'study', 'flower'];
  I.genericKind = function (name) {
    if (/咖啡|奶茶|茶饮|糖水|冰淇淋|蛋糕|面包|烘焙|糕/.test(name)) return 'cafe';
    if (/面|粉|饭|餐|早点|鱼丸|寿司|花甲|粥|饺|馄饨|锅|炸|卤|小吃|排档|酒|肠|烧烤|烤肠/.test(name)) return 'noodle';
    if (/水果|果蔬|鲜果|零食|炒货|糖/.test(name)) return 'market';
    if (/花|绿植|盆栽|园艺/.test(name)) return 'flower';
    if (/书|文具|自习|画|琴|乐器/.test(name)) return 'study';
    if (/药|诊所|宠物|猫|狗|母婴|保健|医/.test(name)) return 'care';
    if (/理发|美发|造型|裁缝|手作|干洗|洗衣|美甲|美容/.test(name)) return 'salon';
    if (/修|配钥匙|开锁|照相|摄影|眼镜|五金|电料|手机|数码|电脑|家居|窗帘|钟表|打印/.test(name)) return 'workshop';
    return 'retail';
  };
  I.enterGenericShop = function (info) {
    var kind = info.kind || I.genericKind(info.name);
    if (kind === 'food') kind = 'noodle'; else if (kind === 'service') kind = 'workshop';
    if (I.SHOP_KINDS.indexOf(kind) < 0) kind = I.genericKind(info.name);
    var def = I.list['shop_' + kind] || I.list['shop_retail'];
    if (!def) return false;
    kind = def.id.replace('shop_', '');
    I.genericInfo = { name: info.name, kind: kind, id: info.id || '', doorX: info.doorX, doorZ: info.doorZ, ry: info.ry || 0 };
    def.name = info.name;
    def.exitPos = { x: info.doorX, z: info.doorZ, y: 0.14, ry: info.ry || 0 };
    if (def.gsSign && def._gsName !== info.name) {
      def._gsName = info.name;
      try {
        if (def.gsSign.material.map && def.gsSign.material.map.dispose) def.gsSign.material.map.dispose();
        def.gsSign.material.map = XF.world.mats.textTexture(info.name, { w: 640, h: 128, bg: '#183b50', fg: '#fff7e0', size: info.name.length > 6 ? 52 : 64 });
        def.gsSign.material.needsUpdate = true;
      } catch (e) { }
    }
    if (def.gsAccent) {
      var pal = [0xe26a55, 0x3e93bd, 0xdba43f, 0x58a67a, 0x9768c9, 0xd97a9a];
      var h = 0; for (var i = 0; i < info.name.length; i++) h = (h * 31 + info.name.charCodeAt(i)) % 997;
      def.gsAccent.color.setHex(pal[h % pal.length]);
    }
    return I.enter(def.id);
  };
  // 离开室内：回到 exitPos
  I.exit = function () {
    if (!I.current) return;
    var def = I.current;
    var ep = def.exitPos || I.exitPos || { x: -560, z: 991.8, y: 0.05, ry: 0 };
    I.current = null;
    if (I.syncVisibility) I.syncVisibility();
    if (def._lazy && def._built) releaseLazyDef(def);
    if (XF.player) XF.player.teleport(ep.x, ep.y || 0.2, ep.z, ep.ry || 0, true);
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
  };
  I.exitTo = function (x, z, y, ry) {
    var prev = I.current;
    I.current = null;
    if (I.syncVisibility) I.syncVisibility();
    if (prev && prev._lazy && prev._built) releaseLazyDef(prev);
    if (XF.player) XF.player.teleport(x, y === undefined ? 0.2 : y, z, ry || 0, true);
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
  };
})();