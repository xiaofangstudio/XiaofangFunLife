/* 小方趣生活 · 栖霞里 · 海滨段 16–22 号：一栋栋独立大院落海边别墅（不再联排紧挨）
 * 小方家 17 号：占地 30×20，前院 34m + 后院 30m；后院围栏外就是海滨路人行道 → 海滨路 → 人行道 → 沙滩 → 海。
 *   一楼和后院、门前街道同一场景（不加载不传送）；一楼暖黄色，二楼木地板。
 *   一楼：入户左侧厨房、右侧车库（白色「大白」）→ 往里客厅（右侧楼梯，楼梯下有门通姐姐方佳的房间）→ 后面游戏室和厕所；餐厅大玻璃移门通后院。
 *   二楼：楼梯上来一条长走廊；走廊左边依次是厕所、爸妈房间，右边是小方和方琪的房间（上下铺），再往东是书房。
 * 方方家 18 号：26×20 独立大院落，一楼二楼同样在同一场景（无加载）。
 * 其余 16、19–22 号：同款独立别墅外观 + 大院子（关着门）。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util, M = XF.world.mats;
  var H = {
    pools: [], hx: -560, ffx: -492, ZC: 1000, FH: 3.3, F2: 6.15,
    homeDoor: { x: -560, z: 989.6 }, ffDoor: { x: -492, z: 989.6 },
    banyanPos: { x: -547, z: 1028 },
    gate: { x: -560, z: 955.4 }, backGate: { x: -549, z: 1039.2 }, beachZ: 1061,
    pcSpot: { x: -560 - 9.8, z: 1000 + 8.45, y: 3.3 }
  };
  XF.world.home = H;

  // ---------- 基础材质 / 几何工具 ----------
  function std(c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.85 : r, metalness: m || 0 }); }
  function emat(c, r, e, ei) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.88 : r, metalness: 0, emissive: e || 0x000000, emissiveIntensity: ei || 0 }); }
  function bb(g, x0, x1, y0, y1, z0, z1, mat, cast, recv) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (cast !== false) m.castShadow = true; if (recv !== false) m.receiveShadow = true;
    g.add(m);
    // R31：前院草坪/入户石径/门廊石台/踏石等贴地薄板登记成可行走 pad（防角色半截陷进路面）
    if (XF.world.addPad && y1 <= 0.45 && y1 >= 0.045 && (y1 - y0) <= 0.095 && (x1 - x0) * (z1 - z0) >= 1.0) {
      XF.world.addPad(x0, x1, z0, z1, y1, 'home');
    }
    return m;
  }
  // ================= R44：可开关门系统（真实门扇 + 开关碰撞 + E 键提示）=================
  // 之前入口/后门/房间门都是静态摆件：要么永远敞开、要么永远关着，还没有碰撞。现在统一由这里管理。
  var DOOR_WOOD = null, DOOR_PANEL = null, DOOR_BRASS = null, DOOR_FRAME = null, DOOR_GLASS = null;
  function doorMats() {
    if (DOOR_WOOD) return;
    DOOR_WOOD = std(0x9c6a44, 0.56); DOOR_PANEL = std(0xb27e56, 0.6);
    DOOR_BRASS = new THREE.MeshStandardMaterial({ color: 0xe0bc7a, roughness: 0.28, metalness: 0.72 });
    DOOR_FRAME = std(0x5d4737, 0.55);
    DOOR_GLASS = XF.world.glass.mat('thick');
  }
  function makeWoodLeaf(w, h) {
    doorMats(); var grp = new THREE.Group(); var th = 0.07;
    var slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, th), DOOR_WOOD); slab.position.set(w / 2, h / 2, 0); slab.castShadow = true; slab.receiveShadow = true; grp.add(slab);
    // R44：竖拼木门芯（竖向木条纹理，不在门面/门框上横加板子）
    for (var pi = 0; pi < 4; pi++) {
      var pw = (w - 0.12) / 4;
      [-1, 1].forEach(function (s) {
        var pn = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.025, h - 0.20, 0.016), pi % 2 ? DOOR_PANEL : DOOR_WOOD);
        pn.position.set(0.06 + pw * (pi + 0.5), h / 2, s * (th / 2 + 0.010)); grp.add(pn);
      });
    }
    [-1, 1].forEach(function (s) {
      var knob = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.07, 10), DOOR_BRASS);
      knob.rotation.x = Math.PI / 2; knob.position.set(w - 0.15, h * 0.45, s * 0.07); grp.add(knob);
      var plate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.19, 0.02), DOOR_BRASS); plate.position.set(w - 0.15, h * 0.45, s * 0.045); grp.add(plate);
    });
    // R44 关键修复：boot 的 mergeStatic 会把家门当静态网格合批并抽离父节点，导致门轴转了门却原地不动——整扇门标记不参与静态合并
    grp.traverse(function (o) { o.userData.noMerge = true; });
    return grp;
  }
  function makeGlassLeaf(w, h) {
    doorMats(); var grp = new THREE.Group(); var th = 0.055;
    var glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.22, h - 0.28, 0.028), DOOR_GLASS); glass.position.set(w / 2, h / 2, 0); grp.add(glass);
    [[0, 0.055, w, 0.11], [0, h - 0.055, w, 0.11], [0.055, h / 2, 0.11, h], [w - 0.055, h / 2, 0.11, h]].forEach(function (q) {
      var fr = new THREE.Mesh(new THREE.BoxGeometry(q[2], q[3], th), DOOR_FRAME); fr.position.set(q[0], q[1], 0); fr.castShadow = true; grp.add(fr);
    });
    var hd = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.10), DOOR_BRASS); hd.position.set(w - 0.14, h * 0.46, 0); grp.add(hd);
    grp.traverse(function (o) { o.userData.noMerge = true; });
    return grp;
  }
  H.doors = [];
  function doorSetCollider(d, on) {
    var cols = XF.world.colliders || [], i = cols.indexOf(d.col);
    if (on) { if (i < 0) cols.push(d.col); } else { if (i >= 0) cols.splice(i, 1); }
  }
  H._doorToggle = function (d) {
    var open = d.target < 0.5;
    if (!open) {
      var P = XF.player, c = d.col;
      if (P && P.x > c.minX - 0.42 && P.x < c.maxX + 0.42 && P.z > c.minZ - 0.42 && P.z < c.maxZ + 0.42 && P.y + 0.8 > c.minY && P.y < c.maxY) {
        if (XF.ui && XF.ui.hud) XF.ui.hud.toast('门口站着人呢，先让一让再关门');
        return;
      }
    }
    d.target = open ? 1 : 0; doorSetCollider(d, !open);
    if (d.it) d.it.label = (open ? '关闭' : '打开') + d.name;
    if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('door'); } catch (e) { } }
  };
  H._addDoor = function (g, o) {
    var y0 = o.y0 || 0, pivot = new THREE.Group(); pivot.position.set(o.lx, y0, o.lz); pivot.rotation.y = o.rotC; pivot.userData.keepHier = true; g.add(pivot);
    var leaf = o.glass ? makeGlassLeaf(o.w, o.h) : makeWoodLeaf(o.w, o.h); pivot.add(leaf);
    var gx = g.position.x, gz = g.position.z;
    var pfx = g.name === 'home17' ? 'h17' : (g.name === 'home18' ? 'h18' : 'nb');
    var col = { type: 'box', minX: gx + o.col[0], maxX: gx + o.col[1], minZ: gz + o.col[2], maxZ: gz + o.col[3], minY: y0, maxY: y0 + o.h, tag: pfx + '_door' };
    XF.world.colliders.push(col);
    var d = { id: o.id, name: o.name, kind: 'hinge', pivot: pivot, k: 0, target: 0, rotC: o.rotC, rotO: o.rotO, col: col, it: null };
    H.doors.push(d);
    var cx = gx + (o.col[0] + o.col[1]) / 2, cz = gz + (o.col[2] + o.col[3]) / 2;
    var it = { id: 'door_' + o.id, x: cx, z: cz, y: y0 + 1.15, r: o.r || 1.95, label: '打开' + o.name, getDoor: function () { return d; }, action: function () { H._doorToggle(d); } };
    d.it = it;
    if (XF.game && XF.game.registerInteractable) XF.game.registerInteractable(it);
    return d;
  };
  H._addSlideDoor = function (g, o) {
    var root = new THREE.Group(); root.userData.keepHier = 'slide'; g.add(root); var gx = g.position.x, gz = g.position.z;
    var pfxS = g.name === 'home17' ? 'h17' : (g.name === 'home18' ? 'h18' : 'nb');
    var d = { id: o.id, name: o.name, kind: 'slide', parts: [], k: 0, target: 0, col: { type: 'box', minX: gx + o.col[0], maxX: gx + o.col[1], minZ: gz + o.col[2], maxZ: gz + o.col[3], minY: o.y0 || 0, maxY: (o.y0 || 0) + o.h, tag: pfxS + '_door' }, it: null };
    o.panels.forEach(function (p) {
      var leaf = makeGlassLeaf(p.w, o.h); leaf.position.set(p.x, p.y0 || 0, p.z); leaf.userData.keepHierLeaf = true; root.add(leaf);
      d.parts.push({ obj: leaf, x0: p.x, x1: p.x + p.dx });
    });
    XF.world.colliders.push(d.col); H.doors.push(d);
    var cx = gx + (o.col[0] + o.col[1]) / 2, cz = gz + (o.col[2] + o.col[3]) / 2;
    var it = { id: 'door_' + o.id, x: cx, z: cz, y: (o.y0 || 0) + 1.15, r: o.r || 2.1, label: '打开' + o.name, getDoor: function () { return d; }, action: function () { H._doorToggle(d); } };
    d.it = it;
    if (XF.game && XF.game.registerInteractable) XF.game.registerInteractable(it);
    return d;
  };

  function signPlane(g, txt, w, h, x, y, z, ry, opts) {
    var tex = M.textTexture(txt, opts || { w: 512, h: 128, bg: '#2c4f63', fg: '#ffffff', size: 64 });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.position.set(x, y, z); if (ry) m.rotation.y = ry; g.add(m); return m;
  }
  // R37：欢迎地垫（编织椰棕纹理 + 包边 + 字样，平贴地面，不再是一块像砖的纯色方块）
  var _matTexCache = {};
  function doormat(g, cx, cz, w, d, y, title) {
    var key = 'm' + (title || '欢迎回家');
    var tx = _matTexCache[key];
    if (!tx) {
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 192;
      var c = cv.getContext('2d');
      c.fillStyle = '#6d5136'; c.fillRect(0, 0, 512, 192);
      c.fillStyle = '#a17a4e'; c.fillRect(10, 10, 492, 172);
      for (var yy = 12; yy < 182; yy += 4) { c.fillStyle = (yy % 8 === 0) ? 'rgba(70,45,20,0.22)' : 'rgba(255,230,190,0.12)'; c.fillRect(12, yy, 488, 2); }
      c.strokeStyle = '#f0dfbd'; c.lineWidth = 5; c.strokeRect(22, 22, 468, 148);
      c.strokeStyle = '#5a4028'; c.lineWidth = 3; c.strokeRect(30, 30, 452, 132);
      c.fillStyle = '#fff3d8'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = 'bold 76px "Microsoft YaHei","PingFang SC",sans-serif';
      c.fillText(title || '欢迎回家', 256, 88);
      c.font = 'bold 20px sans-serif'; c.fillStyle = 'rgba(255,240,215,0.75)'; c.fillText('W E L C O M E   H O M E', 256, 146);
      tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 4;
      _matTexCache[key] = tx;
    }
    var mat = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.96, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2; m.position.set(cx, y, cz); m.receiveShadow = true; m.name = 'doormat'; g.add(m);
    return m;
  }
  // R37：鹅卵石/石子路贴图（程序化，无外部素材，暖灰米色卵石 + 深色缝）
  var _pebbleCanvas = null;
  function pebbleCanvas() {
    if (_pebbleCanvas) return _pebbleCanvas;
    var S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
    var c = cv.getContext('2d');
    c.fillStyle = '#5d5952'; c.fillRect(0, 0, S, S);
    var seed = 20261221;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    // R48：压暗为暖灰赭石，去掉每颗卵石上的白色高光（避免暗处满地白斑）
    var pal = ['#8a857b', '#7e796f', '#948e84', '#777268', '#8c8172', '#9a9488', '#726d64', '#857868', '#8f8678'];
    for (var i = 0; i < 190; i++) {
      var px = rnd() * S, py = rnd() * S, rx = 8 + rnd() * 12, ry = 6 + rnd() * 9, rot = rnd() * Math.PI;
      var col = pal[(rnd() * pal.length) | 0];
      for (var ox = -S; ox <= S; ox += S) for (var oy = -S; oy <= S; oy += S) {
        var X = px + ox, Y = py + oy; if (X < -30 || X > S + 30 || Y < -30 || Y > S + 30) continue;
        c.save(); c.translate(X, Y); c.rotate(rot);
        c.fillStyle = 'rgba(35,30,24,0.35)'; c.beginPath(); c.ellipse(1.5, 2, rx + 1, ry + 1, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
    _pebbleCanvas = cv; return cv;
  }
  function pebbleMat(repeatX, repeatY, tint) {
    var tx = new THREE.CanvasTexture(pebbleCanvas());
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(repeatX, repeatY); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: tx, color: tint || 0xffffff, roughness: 0.93, metalness: 0 });
  }

  // ---------- 木纹贴图（暖色地板 / 屋瓦）----------
  var TEX = null;
  function buildTex() {
    if (TEX) return TEX;
    // 暖色木地板（1F 蜂蜜木 / 2F 浅橡木 共用灰阶图，靠材质 color 上色）
    function plank(rows, seed) {
      var wc = document.createElement('canvas'); wc.width = 256; wc.height = 256;
      var x = wc.getContext('2d'), rh = 256 / rows;
      x.fillStyle = '#dcdcdc'; x.fillRect(0, 0, 256, 256);
      for (var r = 0; r < rows; r++) {
        var g = 226 + ((r * 53 + seed) % 23) - 11;
        x.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; x.fillRect(0, r * rh, 256, rh);
        for (var k = 0; k < 9; k++) {
          var yy = r * rh + 3 + ((k * 11 + r * 5) % (rh - 5));
          x.strokeStyle = 'rgba(90,60,30,' + (0.06 + ((k * 5) % 5) * 0.015) + ')'; x.lineWidth = 1;
          x.beginPath();
          for (var px = 0; px <= 256; px += 16) { var wy = yy + Math.sin(px * 0.05 + k * 1.7 + r) * 1.6; if (px === 0) x.moveTo(px, wy); else x.lineTo(px, wy); }
          x.stroke();
        }
        x.fillStyle = 'rgba(60,35,15,0.5)'; x.fillRect(0, r * rh + rh - 2, 256, 2);
        x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(0, r * rh, 256, 1.5);
        var jx = (r * 97 + seed * 13 + 31) % 256;
        x.fillStyle = 'rgba(60,35,15,0.45)'; x.fillRect(jx, r * rh + 1, 2, rh - 3);
      }
      return U.tex(wc, { repeat: [4, 4] });
    }
    var floor1 = plank(8, 3), floor2 = plank(10, 11);
    // 屋瓦
    var rc = document.createElement('canvas'); rc.width = 128; rc.height = 128;
    var y = rc.getContext('2d'); y.fillStyle = '#dcdcdc'; y.fillRect(0, 0, 128, 128);
    for (var rr = 0; rr < 8; rr++) {
      var rg = 216 + ((rr * 41) % 24) - 12;
      y.fillStyle = 'rgb(' + rg + ',' + rg + ',' + rg + ')'; y.fillRect(0, rr * 16, 128, 16);
      for (var cc = 0; cc < 4; cc++) {
        var tx = (cc * 32 + (rr % 2) * 16) % 128;
        var shade = (((cc * 13 + rr * 7) % 9) - 4) * 3;
        y.fillStyle = 'rgba(' + (shade > 0 ? '255,255,255' : '0,0,0') + ',' + Math.abs(shade) * 0.016 + ')';
        y.fillRect(tx, rr * 16, 32, 16);
        y.fillStyle = 'rgba(0,0,0,0.4)'; y.fillRect(tx, rr * 16, 2, 16);
      }
      y.fillStyle = 'rgba(0,0,0,0.5)'; y.fillRect(0, rr * 16 + 14, 128, 2.5);
      y.fillStyle = 'rgba(255,255,255,0.25)'; y.fillRect(0, rr * 16, 128, 1.5);
    }
    var roof = U.tex(rc, { repeat: [8, 4] });
    // 石砖铺地
    var pc = document.createElement('canvas'); pc.width = 256; pc.height = 256;    var p = pc.getContext('2d'); p.fillStyle = '#a8a094'; p.fillRect(0, 0, 256, 256);
    for (var pr = 0; pr < 4; pr++) {
      var poff = (pr % 2) * 64;
      for (var pcl = -1; pcl < 3; pcl++) {
        var pbx = pcl * 128 + poff, pt = 158 + ((pr * 37 + pcl * 53 + 40) % 23) - 11;
        p.fillStyle = 'rgb(' + pt + ',' + (pt - 6) + ',' + (pt - 14) + ')';
        p.fillRect(pbx + 2, pr * 64 + 2, 124, 60);
      }
      p.fillStyle = 'rgba(0,0,0,0.4)'; p.fillRect(0, pr * 64, 256, 3);
      for (var pc2 = -1; pc2 < 3; pc2++) { p.fillStyle = 'rgba(0,0,0,0.3)'; p.fillRect(pc2 * 128 + poff, pr * 64, 3, 64); }
    }
    var pave = U.tex(pc, { repeat: [2, 2] }), paveCanvas = pc;
    // 室内瓷砖（玄关 / 厨房 / 卫生间）：4×4 块，带 2px 砖缝、砖面渐变和细微斑点
    var tcv = document.createElement('canvas'); tcv.width = 256; tcv.height = 256;
    var tc = tcv.getContext('2d');
    tc.fillStyle = '#8d8880'; tc.fillRect(0, 0, 256, 256);
    for (var ti = 0; ti < 4; ti++) for (var tj = 0; tj < 4; tj++) {
      var txc = ti * 64 + 2, tyc = tj * 64 + 2, tv = 226 + ((ti * 7 + tj * 13) % 9) * 2 - 8;
      var tg = tc.createLinearGradient(txc, tyc, txc + 60, tyc + 60);
      tg.addColorStop(0, 'rgb(' + (tv + 12) + ',' + (tv + 9) + ',' + (tv + 4) + ')');
      tg.addColorStop(1, 'rgb(' + (tv - 8) + ',' + (tv - 10) + ',' + (tv - 12) + ')');
      tc.fillStyle = tg; tc.fillRect(txc, tyc, 60, 60);
      for (var sp2 = 0; sp2 < 16; sp2++) { tc.fillStyle = 'rgba(150,144,134,' + (0.05 + ((sp2 * 13) % 7) * 0.012).toFixed(3) + ')'; tc.fillRect(txc + ((sp2 * 17) % 56), tyc + ((sp2 * 29) % 56), 1.6, 1.6); }
      tc.fillStyle = 'rgba(255,255,255,0.32)'; tc.fillRect(txc, tyc, 60, 1.6); tc.fillRect(txc, tyc, 1.6, 60);
    }
    var tile = U.tex(tcv, { repeat: [1, 1] });
    // 小方房间墙上的「方岛之眼」海报（程序化插画）
    var pcv = document.createElement('canvas'); pcv.width = 256; pcv.height = 192;
    var q = pcv.getContext('2d'); var grad = q.createLinearGradient(0, 0, 0, 192); grad.addColorStop(0, '#2f6fa8'); grad.addColorStop(1, '#8fd0e8'); q.fillStyle = grad; q.fillRect(0, 0, 256, 192);
    q.fillStyle = 'rgba(255,255,255,0.9)'; q.beginPath(); q.ellipse(128, 56, 44, 18, 0, 0, 6.3); q.fill(); q.fillStyle = '#e8f6ff'; q.fillRect(118, 56, 20, 98);
    q.fillStyle = '#2b6a8f'; for (var bq = 0; bq < 6; bq++) q.fillRect(10 + bq * 42, 132, 30, 60);
    var poster = U.tex(pcv);
    TEX = { floor1: floor1, floor2: floor2, roof: roof, pave: pave, paveCanvas: paveCanvas, poster: poster, tile: tile };
    return TEX;
  }

  // ---------- 泳池（R66：真挖坑泳池——池壁/池底/压顶/可爬扶梯，入水自动游泳）----------
  function buildPool(parent, cx, cz, w, d) {
    if (XF.world.water && XF.world.water.buildPool) {
      var r = XF.world.water.buildPool(parent, {
        cx: cx, cz: cz, w: w, d: d,
        surface: 0.3, deck: 0.34, depth: 1.55,
        deckSlab: false,
        ladders: [{ side: 'S', off: -w / 2 + 1.0 }, { side: 'N', off: w / 2 - 1.0 }],
        name: 'home_pool'
      });
      H.pools.push(r.mat);
      return r.group;
    }
    // 兜底：旧版平铺水面（只在 waterplay 未加载时走到）
    var grp = new THREE.Group(); grp.position.set(cx, 0, cz); parent.add(grp);
    var rimMat = std(0xe6dfd2, 0.85);
    bb(grp, -w / 2 - 0.5, w / 2 + 0.5, 0.16, 0.34, d / 2 + 0.02, d / 2 + 0.55, rimMat);
    bb(grp, -w / 2 - 0.5, w / 2 + 0.5, 0.16, 0.34, -d / 2 - 0.55, -d / 2 - 0.02, rimMat);
    bb(grp, w / 2 + 0.02, w / 2 + 0.55, 0.16, 0.34, -d / 2, d / 2, rimMat);
    bb(grp, -w / 2 - 0.55, -w / 2 - 0.02, 0.16, 0.34, -d / 2, d / 2, rimMat);
    var tileMat = std(0x8fd4e6, 0.5);
    bb(grp, -w / 2, w / 2, 0.04, 0.14, -d / 2, d / 2, tileMat, false);
    var geo = new THREE.PlaneGeometry(w, d, 24, 16); geo.rotateX(-Math.PI / 2);
    var mat = new THREE.ShaderMaterial({
      transparent: true, fog: false, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, uNight: { value: 0 } },
      vertexShader: [
        '#include <common>',
        '#include <logdepthbuf_pars_vertex>',
        'uniform float uTime; varying vec3 vW; varying vec2 vUv; void main(){ vUv=uv; vec3 p=position; p.y += sin(p.x*1.8+uTime*1.3)*0.026 + cos(p.z*2.4+uTime*1.1)*0.022; vec4 wp=modelMatrix*vec4(p,1.0); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp;',
        '#include <logdepthbuf_vertex>',
        '}'
      ].join('\n'),
      fragmentShader: [
        '#include <common>',
        '#include <logdepthbuf_pars_fragment>',
        'uniform float uTime; uniform vec3 uSun; uniform float uNight; varying vec3 vW; varying vec2 vUv;',
        'void main(){',
        '#include <logdepthbuf_fragment>',
        ' vec3 col=vec3(0.12,0.5,0.66); gl_FragColor=vec4(col,0.86);',
        '}'
      ].join('\n')
    });
    var water = new THREE.Mesh(geo, mat); water.position.y = 0.3; grp.add(water);
    H.pools.push(mat);
    return grp;
  }

  // ---------- 大榕树 ----------
  function buildBanyan(parent, x, z, s) {
    s = s || 1;
    var g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    var bark = std(0x5b4636, 0.95), leaf = new THREE.MeshStandardMaterial({ color: 0x3f8a4a, roughness: 0.9, flatShading: true });
    var leaf2 = new THREE.MeshStandardMaterial({ color: 0x57a35a, roughness: 0.9, flatShading: true });
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.95 * s, 1.6 * s, 5.0 * s, 10), bark); trunk.position.y = 2.5 * s; trunk.castShadow = true; g.add(trunk);
    var flare = new THREE.Mesh(new THREE.CylinderGeometry(1.6 * s, 2.4 * s, 1.2 * s, 10), bark); flare.position.y = 0.6 * s; g.add(flare);
    [[2.6, 5.6, 0.6, 0.25, 3.4], [4.1, 5.2, 1.2, -0.3, 3.0], [5.4, 5.8, -0.2, 0.42, 3.2], [0.3, 5.6, -0.9, 0.36, 3.0], [5.8, 6.0, 0.4, -0.3, 2.6]].forEach(function (b) {
      var br = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * s, 0.5 * s, b[4] * s, 7), bark);
      br.position.set(0, 5.2 * s, 0); br.rotation.z = Math.cos(b[0]) * b[3] * 1.6; br.rotation.x = Math.sin(b[0]) * b[3] * 1.6;
      br.translateY(b[4] * s * 0.45); br.castShadow = true; g.add(br);
    });
    [[0, 8.2, 0, 5.4, 2.4], [3.6, 7.8, 1.2, 3.8, 1.9], [-3.4, 7.6, 1.4, 3.6, 1.8], [1.2, 7.4, -3.4, 3.8, 1.8], [-1.4, 8.6, 2.6, 3.4, 1.7], [4.6, 8.4, -1.6, 3.0, 1.5], [-4.4, 8.2, -1.8, 3.0, 1.5], [0.4, 9.8, 0.2, 3.4, 1.6]].forEach(function (c, i) {
      var m = new THREE.Mesh(new THREE.IcosahedronGeometry(c[3] * s, 1), i % 2 ? leaf2 : leaf);
      m.position.set(c[0] * s, c[1] * s, c[2] * s); m.scale.y = c[4] / c[3]; m.castShadow = true; g.add(m);
    });
    for (var i = 0; i < 14; i++) {
      var a = i / 14 * Math.PI * 2 + (i % 3) * 0.4, r = (3.0 + (i % 4) * 0.55) * s, len = (4.4 + (i % 3) * 0.9) * s;
      var root = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.09 * s, len, 5), bark);
      root.position.set(Math.cos(a) * r, 7.6 * s - len / 2, Math.sin(a) * r); g.add(root);
    }
    XF.world.addCircle(x, z, 1.7 * s, 0, 12, 'banyan');
    return g;
  }

  // ---------- 小汽车（方族方块车）----------
  function buildCar(parent, x, z, ry, paintCol, glCol) {
    var g = [];
    function cb(w, h, d, px, py, pz, col) {
      var b = new THREE.BoxGeometry(w, h, d); b.translate(px, py, pz);
      var nn = b.attributes.position.count, a = new Float32Array(nn * 3);
      for (var i = 0; i < nn; i++) { a[i * 3] = col[0]; a[i * 3 + 1] = col[1]; a[i * 3 + 2] = col[2]; }
      b.setAttribute('color', new THREE.BufferAttribute(a, 3)); return b;
    }
    var W = 1.95, paint = paintCol || [0.94, 0.95, 0.96], gl = glCol || [0.16, 0.24, 0.34], tir = [0.09, 0.09, 0.1];
    g.push(cb(W, 0.85, 4.7, 0, 0.8, 0, paint));
    g.push(cb(W * 0.9, 0.78, 2.9, 0, 1.56, -0.25, paint));
    g.push(cb(W * 0.91, 0.46, 2.66, 0, 1.58, -0.25, gl));
    g.push(cb(W * 0.95, 0.3, 0.14, 0, 0.5, 2.34, [0.14, 0.15, 0.17]));
    g.push(cb(0.5, 0.16, 0.07, 0.62, 0.93, 2.36, [1, 0.96, 0.82])); g.push(cb(0.5, 0.16, 0.07, -0.62, 0.93, 2.36, [1, 0.96, 0.82]));
    g.push(cb(0.42, 0.22, 0.07, 0.66, 0.96, -2.36, [0.86, 0.13, 0.13])); g.push(cb(0.42, 0.22, 0.07, -0.66, 0.96, -2.36, [0.86, 0.13, 0.13]));
    g.push(cb(1.5, 0.08, 2.2, 0, 1.98, -0.3, [0.55, 0.6, 0.64]));
    [[0.95, 1.45], [-0.95, 1.45], [0.95, -1.45], [-0.95, -1.45]].forEach(function (p) {
      var cy = new THREE.CylinderGeometry(0.37, 0.37, 0.28, 12); cy.rotateZ(Math.PI / 2); cy.translate(p[0], 0.37, p[1]);
      var nn = cy.attributes.position.count, a = new Float32Array(nn * 3);
      for (var i = 0; i < nn; i++) { a[i * 3] = tir[0]; a[i * 3 + 1] = tir[1]; a[i * 3 + 2] = tir[2]; }
      cy.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.push(cy);
    });
    var m = new THREE.Mesh(U.mergeGeoms(g), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.45 }));
    m.position.set(x, 0.06, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  }

  // ---------- 栅栏几何 ----------
  function fenceGeoms(x0, z0, x1, z1, h) {
    var geoms = []; var dx = x1 - x0, dz = z1 - z0, len = Math.sqrt(dx * dx + dz * dz);
    var n = Math.max(1, Math.round(len / 0.5)), ang = Math.atan2(dx, dz);   // R52：高木栅栏加密板条，从院外只看得见树冠
    for (var i = 0; i <= n; i++) {
      var t = i / n; var g = new THREE.BoxGeometry(0.09, h, 0.05); g.translate(0, h / 2, 0); g.rotateY(ang); g.translate(x0 + dx * t, 0, z0 + dz * t); geoms.push(g);
    }
    [h * 0.3, h * 0.78].forEach(function (yy) {
      var rg = new THREE.BoxGeometry(0.05, 0.07, len); rg.rotateY(ang); rg.translate((x0 + x1) / 2, yy, (z0 + z1) / 2); geoms.push(rg);
    });
    return geoms;
  }
  function hedgeLine(parent, x0, z0, x1, z1, h, r, mat) {
    var len = Math.sqrt((x1 - x0) * (x1 - x0) + (z1 - z0) * (z1 - z0));
    var n = Math.max(1, Math.round(len / (r * 1.15)));
    for (var i = 0; i <= n; i++) {
      var t = i / n; var m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
      m.position.set(x0 + (x1 - x0) * t, h * 0.62, z0 + (z1 - z0) * t);
      m.scale.set(1.15, h / (r * 1.55), 1.15); m.rotation.y = i * 1.3; m.castShadow = true; m.receiveShadow = true; parent.add(m);
    }
  }

  // ---------- 墙（带门窗洞口），自动生成实体段网格与碰撞 ----------
  // isX=true: 墙沿 X 方向，位于 z=pos；isX=false: 墙沿 Z 方向，位于 x=pos
  function wallRun(g, isX, pos, a0, a1, y0, y1, thick, openings, mat, cbf, tag, noColY) {
    var ops = (openings || []).slice().sort(function (p, q) { return p.a0 - q.a0; });
    function seg(sa, sb, sy0, sy1) {
      if (sb - sa < 0.02 || sy1 - sy0 < 0.02) return;
      var x0, x1, z0, z1;
      if (isX) { x0 = sa; x1 = sb; z0 = pos - thick / 2; z1 = pos + thick / 2; }
      else { z0 = sa; z1 = sb; x0 = pos - thick / 2; x1 = pos + thick / 2; }
      bb(g, x0, x1, sy0, sy1, z0, z1, mat);
      if (cbf && !(noColY && sy0 >= noColY)) cbf(x0, x1, sy0, sy1, z0, z1, tag || 'wall');
    }
    var cur = a0;
    for (var i = 0; i < ops.length; i++) {
      var op = ops[i];
      if (op.a0 > cur) seg(cur, op.a0, y0, y1);
      if (op.b0 > y0) seg(op.a0, op.a1, y0, op.b0);
      if (op.b1 < y1) seg(op.a0, op.a1, op.b1, y1);
      cur = op.a1;
    }
    if (cur < a1) seg(cur, a1, y0, y1);
  }

  // 窗：在外墙面 a 处放窗框 + 玻璃 + 中梃（face: 'n' | 's' | 'e' | 'w'）
  // 只用于 2F / 实心外墙的装饰窗（1F 有洞口的窗另行填充）
  function decoWin(g, face, pos, a, yc, w, h, lit, GM, GM_LIT) {
    var fr = 0.09, dep = 0.12, out = 0.04;
    var cx, cz, rx, rz, fw, fd;
    if (face === 'n') { cx = a; cz = pos - out; fw = w + 0.26; fd = dep; }
    else if (face === 's') { cx = a; cz = pos + out; fw = w + 0.26; fd = dep; }
    else if (face === 'e') { cx = pos + out; cz = a; fw = dep; fd = w + 0.26; }
    else { cx = pos - out; cz = a; fw = dep; fd = w + 0.26; }
    // R66：只做四边窗框，不再用整块实心板堵死窗洞——保证室内能透过玻璃看院子/街景
    if (face === 'n' || face === 's') {
      bb(g, cx - fw / 2, cx + fw / 2, yc + h / 2, yc + h / 2 + 0.14, cz - fd / 2, cz + fd / 2, GMFRAME);
      bb(g, cx - fw / 2, cx + fw / 2, yc - h / 2 - 0.14, yc - h / 2, cz - fd / 2, cz + fd / 2, GMFRAME);
      bb(g, cx - fw / 2, cx - w / 2, yc - h / 2, yc + h / 2, cz - fd / 2, cz + fd / 2, GMFRAME);
      bb(g, cx + w / 2, cx + fw / 2, yc - h / 2, yc + h / 2, cz - fd / 2, cz + fd / 2, GMFRAME);
    } else {
      bb(g, cx - fd / 2, cx + fd / 2, yc + h / 2, yc + h / 2 + 0.14, cz - fw / 2, cz + fw / 2, GMFRAME);
      bb(g, cx - fd / 2, cx + fd / 2, yc - h / 2 - 0.14, yc - h / 2, cz - fw / 2, cz + fw / 2, GMFRAME);
      bb(g, cx - fd / 2, cx + fd / 2, yc - h / 2, yc + h / 2, cz - fw / 2, cz - w / 2, GMFRAME);
      bb(g, cx - fd / 2, cx + fd / 2, yc - h / 2, yc + h / 2, cz + w / 2, cz + fw / 2, GMFRAME);
    }
    // 玻璃
    if (face === 'n' || face === 's') {
      var zz = cz + (face === 'n' ? -0.02 : 0.02);
      bb(g, cx - w / 2, cx + w / 2, yc - h / 2, yc + h / 2, zz - 0.03, zz + 0.03, lit ? GM_LIT : GM, false);
      bb(g, cx - 0.035, cx + 0.035, yc - h / 2, yc + h / 2, cz - 0.08, cz + 0.08, GMFRAME, false);
      bb(g, cx - w / 2, cx + w / 2, yc - 0.035, yc + 0.035, cz - 0.08, cz + 0.08, GMFRAME, false);
      bb(g, cx - w / 2 - 0.16, cx + w / 2 + 0.16, yc - h / 2 - 0.2, yc - h / 2 - 0.1, cz - 0.1, cz + 0.14, GMFRAME);
    } else {
      var xx = cx + (face === 'e' ? 0.02 : -0.02);
      bb(g, xx - 0.03, xx + 0.03, yc - h / 2, yc + h / 2, cz - w / 2, cz + w / 2, lit ? GM_LIT : GM, false);
      bb(g, cx - 0.08, cx + 0.08, yc - h / 2, yc + h / 2, cz - 0.035, cz + 0.035, GMFRAME, false);
      bb(g, cx - 0.08, cx + 0.08, yc - 0.035, yc + 0.035, cz - w / 2, cz + w / 2, GMFRAME, false);
      bb(g, cx - 0.1, cx + 0.14, yc - h / 2 - 0.2, yc - h / 2 - 0.1, cz - w / 2 - 0.16, cz + w / 2 + 0.16, GMFRAME);
    }
  }
  var BCOLS = [0xd86a5a, 0x5a8ec4, 0xe8c05a, 0x6aaa7a, 0x9a7ac4, 0xf0ece0];
  var GMFRAME = null, GMWIN = null, GMWIN_LIT = null;
  function initWinMats() {
    if (GMFRAME) return;
    GMFRAME = std(0xf6efe0, 0.75);
    // R66：住宅窗改成真透明玻璃（以前是不透明蓝板，在屋里看窗外只能看见一块蓝墙）
    GMWIN = new THREE.MeshStandardMaterial({ color: 0xa8d6ea, roughness: 0.08, metalness: 0.08, transparent: true, opacity: 0.20, emissive: 0x3f7a9a, emissiveIntensity: 0.08, depthWrite: false });
    GMWIN_LIT = new THREE.MeshStandardMaterial({ color: 0xffdca6, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.28, emissive: 0xffb85c, emissiveIntensity: 0.38, depthWrite: false });
  }
  // 在 1F 外墙洞口里补窗玻璃 + 十字窗框（坐标直接用洞口参数，isX 同 wallRun）
  function fillWindow(g, isX, pos, a0, a1, y0, y1, lit, outDir) {
    var t = 0.06, cz = pos;
    // R36：窗户补碰撞——以前玻璃只是装饰，玩家能直接穿窗出屋。
    // tag 必须带房屋前缀（h17/h18/neighbor），remapHouseGroup 才会把碰撞盒跟着挑高一起映射，否则视觉/碰撞错位。
    var wox = g.position.x, woz = g.position.z;
    var wtag = (g.name === 'home18' ? 'h18' : (g.name === 'neighbor' ? 'neighbor' : 'h17')) + '_window';
    if (isX) XF.world.addBox(wox + (a0 + a1) / 2, woz + cz, a1 - a0, 0.12, y0, y1, wtag);
    else XF.world.addBox(wox + cz, woz + (a0 + a1) / 2, 0.12, a1 - a0, y0, y1, wtag);
    if (isX) {
      bb(g, a0, a1, y0, y1, cz - t / 2, cz + t / 2, lit ? GMWIN_LIT : GMWIN, false);
      bb(g, (a0 + a1) / 2 - 0.045, (a0 + a1) / 2 + 0.045, y0, y1, cz - 0.1, cz + 0.1, GMFRAME, false);
      bb(g, a0, a1, (y0 + y1) / 2 - 0.045, (y0 + y1) / 2 + 0.045, cz - 0.1, cz + 0.1, GMFRAME, false);
      bb(g, a0, a1, y0 - 0.08, y0 + 0.06, cz - 0.12, cz + 0.12, GMFRAME, false);
      bb(g, a0, a1, y1 - 0.06, y1 + 0.08, cz - 0.12, cz + 0.12, GMFRAME, false);
      bb(g, a0 - 0.06, a0 + 0.06, y0, y1, cz - 0.12, cz + 0.12, GMFRAME, false);
      bb(g, a1 - 0.06, a1 + 0.06, y0, y1, cz - 0.12, cz + 0.12, GMFRAME, false);
    } else {
      bb(g, cz - t / 2, cz + t / 2, y0, y1, a0, a1, lit ? GMWIN_LIT : GMWIN, false);
      bb(g, cz - 0.1, cz + 0.1, y0, y1, (a0 + a1) / 2 - 0.045, (a0 + a1) / 2 + 0.045, GMFRAME, false);
      bb(g, cz - 0.1, cz + 0.1, (y0 + y1) / 2 - 0.045, (y0 + y1) / 2 + 0.045, a0, a1, GMFRAME, false);
      bb(g, cz - 0.12, cz + 0.12, y0 - 0.08, y0 + 0.06, a0, a1, GMFRAME, false);
      bb(g, cz - 0.12, cz + 0.12, y1 - 0.06, y1 + 0.08, a0, a1, GMFRAME, false);
      bb(g, cz - 0.12, cz + 0.12, y0, y1, a0 - 0.06, a0 + 0.06, GMFRAME, false);
      bb(g, cz - 0.12, cz + 0.12, y0, y1, a1 - 0.06, a1 + 0.06, GMFRAME, false);
    }
  }

  // ---------- 双坡屋顶 + 山墙 ----------
  function buildRoof(g, W, D, eaveY, ridgeH, roofMat, roofDark, gableMat, over) {
    over = over === undefined ? 0.9 : over;
    var hd = D / 2 + over, sl = Math.sqrt(hd * hd + ridgeH * ridgeH), th = Math.atan2(ridgeH, hd);
    [-1, 1].forEach(function (sg) {
      var slab = new THREE.Mesh(new THREE.BoxGeometry(W + over * 2, 0.22, sl + 0.16), roofMat);
      slab.position.set(0, eaveY + 0.08 + ridgeH / 2, sg * hd / 2); slab.rotation.x = sg * th; slab.castShadow = true; slab.receiveShadow = true; g.add(slab);
    });
    var ridge = new THREE.Mesh(new THREE.BoxGeometry(W + over * 2 + 0.1, 0.22, 0.42), roofDark); ridge.position.set(0, eaveY + 0.12 + ridgeH + 0.03, 0); ridge.castShadow = true; g.add(ridge);
    [-1, 1].forEach(function (sx) {
      var sh = new THREE.Shape(); sh.moveTo(-hd, 0); sh.lineTo(hd, 0); sh.lineTo(0, ridgeH); sh.lineTo(-hd, 0);
      var gm = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false });
      gm.rotateY(Math.PI / 2); gm.translate(sx * (W / 2 - 0.12) - 0.12 + sx * 0.02, eaveY + 0.05, 0);
      var mm = new THREE.Mesh(gm, gableMat); mm.castShadow = true; g.add(mm);
    });
  }

  // 共用室内材质（会在两栋房子里各建一套，暖色调）
  var MAT = null;
  function initInteriorMats() {
    if (MAT) return;
    var T = buildTex();
    initWinMats();
    MAT = {
      wall1: emat(0xf6d999, 0.92, 0x8a5f24, 0.3),       // 一楼暖黄色墙
      wallTrim: emat(0xe9b45e, 0.9, 0x7a4f1a, 0.22),    // 暖黄护墙/踢脚
      wall2: emat(0xf8ead0, 0.93, 0x8a6c44, 0.26),      // 二楼暖米色墙
      ceil: emat(0xfdf7ec, 0.95, 0x8d8474, 0.2),
      floor1: new THREE.MeshStandardMaterial({ map: T.floor1, color: 0xe0b070, roughness: 0.6, metalness: 0.02, emissive: 0x4a2f14, emissiveIntensity: 0.2 }),
      floor2: (function () { var ft = T.floor2.clone(); ft.needsUpdate = true; ft.repeat.set(5, 4); return new THREE.MeshStandardMaterial({ map: ft, color: 0xc79a62, roughness: 0.62, metalness: 0.02, emissive: 0x4a3018, emissiveIntensity: 0.2 }); })(),
      wood: emat(0xb57d4a, 0.72, 0x2a1808, 0.12),
      woodD: emat(0x86552f, 0.74, 0x231206, 0.1),
      woodL: emat(0xdcb07a, 0.72, 0x3a2612, 0.12),
      white: emat(0xf4eee2, 0.72, 0x5c564c, 0.12),
      cream: emat(0xf6ecd8, 0.8, 0x5e5240, 0.12),
      cab: emat(0xeec27c, 0.7, 0x4a3212, 0.16),          // 暖木色橱柜
      counter: emat(0xf7f2e8, 0.4, 0x4a463e, 0.1),
      steel: std(0xb8c0c6, 0.3, 0.7),
      dark: emat(0x2c3036, 0.5, 0x0c0e10, 0.1),
      sofa: emat(0x7094ac, 0.95, 0x1c2a36, 0.14),
      sofa2: emat(0xe0a27a, 0.95, 0x40261a, 0.14),
      bedBlue: emat(0x6d9dc4, 0.92, 0x1a2c3e, 0.14),
      bedPink: emat(0xe6a0b4, 0.92, 0x3e2028, 0.14),
      bedGreen: emat(0x7fae86, 0.92, 0x1c3020, 0.14),
      bedCream: emat(0xf3ead8, 0.92, 0x4c4436, 0.12),
      rugA: emat(0xe2d0b0, 0.98, 0x3e3426, 0.13),
      rugB: emat(0xa8d2da, 0.98, 0x1e3034, 0.13),
      rugC: emat(0xd8b4c4, 0.98, 0x34222a, 0.12),
      lamp: new THREE.MeshStandardMaterial({ color: 0xfff2d0, roughness: 0.4, emissive: 0xffd88c, emissiveIntensity: 1.25 }),
      screen: new THREE.MeshBasicMaterial({ color: 0x35709a, toneMapped: false }),
      screen2: new THREE.MeshBasicMaterial({ color: 0x4fb4d8, toneMapped: false }),
      screen3: new THREE.MeshBasicMaterial({ color: 0xffd884, toneMapped: false }),
      cyan: new THREE.MeshBasicMaterial({ color: 0x58e0f4, toneMapped: false }),
      plant: new THREE.MeshStandardMaterial({ color: 0x4fa053, roughness: 0.9, flatShading: true }),
      pot: std(0xb86a48, 0.85),
      frame: emat(0xf3e8d2, 0.7, 0x3a3226, 0.1),
      stone: std(0xe0d8c8, 0.9),
      paint: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, emissive: 0x4e4a44, emissiveIntensity: 0.16 })
    };
    // R42 写实 PBR：CC0 木地板 / 灰泥墙 / 石材（pbr_pack.js 加载完贴图后接管，保留原色与自发光暖调）
    MAT.floor1.userData.pbrRole = 'woodfloor'; MAT.floor1.userData.pbrTint = 0xe2c08c; MAT.floor1.userData.pbrRepeat = [4, 3]; MAT.floor1.userData.pbrRoughness = 0.58;
    MAT.floor2.userData.pbrRole = 'woodfloor'; MAT.floor2.userData.pbrTint = 0xd9b17c; MAT.floor2.userData.pbrRepeat = [5, 4]; MAT.floor2.userData.pbrRoughness = 0.6;
    MAT.wall1.userData.pbrRole = 'plaster'; MAT.wall1.userData.pbrTint = 0xf6d999; MAT.wall1.userData.pbrRepeat = [4, 3];
    MAT.wall2.userData.pbrRole = 'plaster'; MAT.wall2.userData.pbrTint = 0xf8ead0; MAT.wall2.userData.pbrRepeat = [4, 3];
    MAT.ceil.userData.pbrRole = 'plaster'; MAT.ceil.userData.pbrTint = 0xfdf7ec; MAT.ceil.userData.pbrRepeat = [4, 4];
    MAT.stone.userData.pbrRole = 'rock'; MAT.stone.userData.pbrTint = 0xe0d8c8; MAT.stone.userData.pbrRepeat = [2, 2];
    MAT.paint.userData.pbrRole = 'plaster'; MAT.paint.userData.pbrTint = 0xffffff; MAT.paint.userData.pbrRepeat = [4, 3];
    [[MAT.wood, 'woodfloor', 0xb57d4a, [2, 2]], [MAT.woodD, 'woodfloor', 0x86552f, [2, 2]], [MAT.woodL, 'woodfloor', 0xdcb07a, [2, 2]],
     [MAT.cab, 'woodfloor', 0xeec27c, [2, 2]], [MAT.counter, 'plaster', 0xf7f2e8, [2, 1]], [MAT.white, 'plaster', 0xf4eee2, [2, 2]],
     [MAT.cream, 'plaster', 0xf6ecd8, [2, 2]], [MAT.wallTrim, 'plaster', 0xe9b45e, [3, 1]], [MAT.frame, 'plaster', 0xf3e8d2, [1, 1]]
    ].forEach(function (a) { a[0].userData.pbrRole = a[1]; a[0].userData.pbrTint = a[2]; a[0].userData.pbrRepeat = a[3]; a[0].userData.pbrRoughness = 0.68; });
  }

  // 小家具零件（本地 coords）
  function lampShade(g, x, y, z, r, mat) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, r * 0.9, 12), mat || MAT.lamp);
    m.position.set(x, y, z); g.add(m); return m;
  }
  function pendant(g, x, y, z, cordLen, r, mat) {
    bb(g, x - 0.02, x + 0.02, y + r * 0.6, y + cordLen, z - 0.02, z + 0.02, MAT.dark, false);
    lampShade(g, x, y, z, r, mat);
  }
  function pottedPlant(g, x, z, s, y0) {
    s = s || 1; y0 = y0 || 0;
    var p = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * s, 0.2 * s, 0.42 * s, 10), MAT.pot); p.position.set(x, y0 + 0.21 * s, z); p.castShadow = true; g.add(p);
    var l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * s, 1), MAT.plant); l.position.set(x, y0 + 0.78 * s, z); l.scale.set(1, 1.25, 1); l.castShadow = true; g.add(l);
    var l2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26 * s, 0), MAT.plant); l2.position.set(x + 0.18 * s, y0 + 1.08 * s, z - 0.08 * s); g.add(l2);
  }
  function chair(g, x, z, ry, colMat, y0) {
    var c = new THREE.Group(); c.position.set(x, y0 || 0, z); c.rotation.y = ry || 0; g.add(c);
    bb(c, -0.32, 0.32, 0.46, 0.54, -0.32, 0.32, colMat || MAT.woodL);
    bb(c, -0.32, 0.32, 0.54, 1.08, 0.24, 0.33, colMat || MAT.woodL);
    [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]].forEach(function (p) { bb(c, p[0] - 0.035, p[0] + 0.035, 0, 0.46, p[1] - 0.035, p[1] + 0.035, MAT.woodD); });
    return c;
  }
  function tableLamp(g, x, z, y0) {
    bb(g, x - 0.07, x + 0.07, y0, y0 + 0.03, z - 0.07, z + 0.07, MAT.dark, false);
    bb(g, x - 0.02, x + 0.02, y0, y0 + 0.28, z - 0.02, z + 0.02, MAT.dark, false);
    lampShade(g, x, y0 + 0.4, z, 0.14);
  }

  // 外立面腰线 / 檐口封板：只做四周一圈的环形边框（不能做成实心整板，否则会封住二楼室内地板）
  function trimRing(g, x0, x1, z0, z1, y0, y1, mat, t) {
    t = t || 0.55;
    bb(g, x0, x1, y0, y1, z0, z0 + t, mat, false);
    bb(g, x0, x1, y0, y1, z1 - t, z1, mat, false);
    bb(g, x0, x0 + t, y0, y1, z0 + t, z1 - t, mat, false);
    bb(g, x1 - t, x1, y0, y1, z0 + t, z1 - t, mat, false);
  }

  // 室内瓷砖地面（玄关 / 厨房 / 卫生间）：每 1.2m 一组 4 块 30cm 方砖，砖缝清晰
  function tileFloor(g, x0, x1, z0, z1, y) {
    var T = buildTex(), w = x1 - x0, d = z1 - z0;
    var t = T.tile.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, Math.round(w / 1.2)), Math.max(1, Math.round(d / 1.2)));
    var m = new THREE.MeshStandardMaterial({ map: t, color: 0xf4efe6, roughness: 0.3, metalness: 0.04, emissive: 0x4a443a, emissiveIntensity: 0.1 });
    m.userData.pbrRole = 'plaster'; m.userData.pbrTint = 0xf2eee6; m.userData.pbrRepeat = [Math.max(1, Math.round(w / 1.2)), Math.max(1, Math.round(d / 1.2))]; m.userData.pbrRoughness = 0.38; m.userData.pbrMetalness = 0.02;
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); pl.rotation.x = -Math.PI / 2;
    pl.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); pl.receiveShadow = true; g.add(pl); return pl;
  }

  // 二楼木地板铺面（每间按尺寸单独设置纹理重复，保证木条纹清晰可见）
  function woodFloor2(g, x0, x1, z0, z1) {    var T = buildTex(), w = x1 - x0, d = z1 - z0;
    var t = T.floor2.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, Math.round(w / 2.6)), Math.max(1, Math.round(d / 2.4)));
    var m = new THREE.MeshStandardMaterial({ map: t, color: 0xc4935a, roughness: 0.62, metalness: 0.02, emissive: 0x4a3018, emissiveIntensity: 0.16 });
    m.userData.pbrRole = 'woodfloor'; m.userData.pbrTint = 0xd6b07c; m.userData.pbrRepeat = [Math.max(1, Math.round(w / 2.6)), Math.max(1, Math.round(d / 2.4))]; m.userData.pbrRoughness = 0.6; m.userData.pbrMetalness = 0.02;
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); pl.rotation.x = -Math.PI / 2;
    pl.position.set((x0 + x1) / 2, 3.303, (z0 + z1) / 2); pl.receiveShadow = true; g.add(pl); return pl;
  }

  // =====================================================================
  //  R14 挑高提升：整栋屋子建完后按分段高度映射整体抬高
  //  1F 净高 3.0→4.2m，2F 净高 3.75→4.2m（18 号 2.85→4.2），屋顶同步抬高，家具高度不变
  // =====================================================================
  var _ymV = new THREE.Vector3();
  var HMAP17 = function (y) {
    if (y <= 2.05) return y;
    if (y <= 3.3) return 2.05 + (y - 2.05) * 1.96;
    if (y <= 5.35) return 4.5 + (y - 3.3) * 1.0;            // 2F 下段：3.3→4.50，5.35→6.55
    if (y <= 7.05) return 6.55 + (y - 5.35) * (3.05 / 1.7); // 2F 上段：7.05→9.60（净高约 5.1m）
    return y + 2.55;
  };
  var HMAP18 = function (y) {
    if (y <= 2.05) return y;
    if (y <= 3.3) return 2.05 + (y - 2.05) * 1.96;
    if (y <= 4.8) return y + 1.2;
    if (y <= 6.15) return 6.0 + (y - 4.8) * (3.2 / 1.35);    // 6.15→9.20（净高约 4.7m）
    return y + 3.05;
  };
  var HMAPN = function (y) {
    if (y <= 2.05) return y;
    if (y <= 3.3) return 2.05 + (y - 2.05) * 1.96;
    return 4.5 + (y - 3.3) * (4.2 / 2.85);
  };
  function remapHouseGroup(g, ymap, stairScale, tagPrefix) {
    var saved = g.position.clone();
    g.position.set(0, 0, 0); g.updateMatrixWorld(true);
    var stairFn = function (y) { return y * stairScale; };
    // R44：可开关门（带门轴/滑轨层级）不能被「拉平挂到 g 并清零变换」——那会把门扇焊死在门框里。
    // 先把门轴/滑门的 Y 基准按楼高映射抬高，再只映射其网格顶点的局部高度，保留父级层级和可动变换。
    g.traverse(function (o) {
      if (o === g) return;
      if (o.userData && (o.userData.keepHier || o.userData.keepHierLeaf)) {
        var oy = o.position.y; o.position.y = ymap(oy); o.userData._yDelta = o.position.y - oy;
      }
    });
    g.updateMatrixWorld(true);
    var list = [];
    g.traverse(function (o) {
      if (o === g || !(o.isMesh || o.isLight || o.isSprite)) return;
      var q = o.parent, keep = false;
      while (q && q !== g) { if (q.userData && q.userData.keepHier) { keep = true; break; } q = q.parent; }
      if (keep) o.userData._keep = true;
      list.push(o);
    });
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (o.userData._keep) {
        if (o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position && Math.abs(o.rotation.x) < 1e-4 && Math.abs(o.rotation.z) < 1e-4) {
          var anchor = null, qq = o.parent;
          while (qq && qq !== g) { if (qq.userData && (qq.userData.keepHierLeaf || (qq.userData.keepHier && qq.userData.keepHier !== 'slide'))) { anchor = qq; break; } qq = qq.parent; }
          var delta = anchor && anchor.userData._yDelta !== undefined ? anchor.userData._yDelta : 0;
          var newOff = 0, rr = o; while (rr && rr !== g) { newOff += rr.position.y; rr = rr.parent; }
          var gk = o.geometry; if (gk.userData.ymDone) { gk = gk.clone(); o.geometry = gk; } gk.userData.ymDone = true;
          var pak = gk.attributes.position;
          for (var kk = 0; kk < pak.count; kk++) { var oldWY = newOff + pak.getY(kk) - delta; pak.setY(kk, ymap(oldWY) - newOff); }
          pak.needsUpdate = true; gk.computeVertexNormals(); gk.attributes.normal.needsUpdate = true;
        }
        continue; // 保留原父级与本地变换，不再拉平
      }
      if (o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position) {
        var geo = o.geometry;
        if (o.userData.ymFlat) {
          // 楼板：整体平移 +1.2（厚度保持 0.3）
          var pa0 = geo.attributes.position;
          for (var a = 0; a < pa0.count; a++) { _ymV.fromBufferAttribute(pa0, a).applyMatrix4(o.matrixWorld); pa0.setXYZ(a, _ymV.x, _ymV.y + 1.2, _ymV.z); }
          pa0.needsUpdate = true; geo.computeVertexNormals(); geo.attributes.normal.needsUpdate = true;
        } else {
          if (geo.userData.ymDone) { geo = geo.clone(); o.geometry = geo; }
          geo.userData.ymDone = true;
          var pa = geo.attributes.position, fn = o.userData.ymStair ? stairFn : ymap;
          for (var k = 0; k < pa.count; k++) { _ymV.fromBufferAttribute(pa, k).applyMatrix4(o.matrixWorld); _ymV.y = fn(_ymV.y); pa.setXYZ(k, _ymV.x, _ymV.y, _ymV.z); }
          pa.needsUpdate = true;
          if (geo.attributes.normal) { geo.computeVertexNormals(); geo.attributes.normal.needsUpdate = true; }
        }
        if (o.parent !== g) g.add(o);
        o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix();
      } else {
        _ymV.setFromMatrixPosition(o.matrixWorld); _ymV.y = ymap(_ymV.y);
        if (o.parent !== g) g.add(o);
        o.position.copy(_ymV); o.updateMatrix();
      }
    }
    g.position.copy(saved); g.updateMatrixWorld(true);
    if (tagPrefix && XF.world.colliders) {
      var cols = XF.world.colliders;
      for (var c = 0; c < cols.length; c++) {
        var cb = cols[c]; if (!cb || !cb.tag || cb.tag.indexOf(tagPrefix) !== 0) continue;
        var f = cb.tag.indexOf('stair') >= 0 ? stairFn : ymap;
        if (cb.minY !== undefined) cb.minY = f(cb.minY);
        if (cb.maxY !== undefined) cb.maxY = f(cb.maxY);
      }
    }
  }

  // =====================================================================
  //                           小 方 家  17 号
  // =====================================================================
  function buildHouse17(G) {
    initInteriorMats();
    var T = buildTex();
    var hx = H.hx, ZC = H.ZC, HW = 15, HD = 10, FH = 3.3, F2 = 7.05;
    var g = new THREE.Group(); g.position.set(hx, 0, ZC); g.name = 'home17'; G.add(g);
    function cbf(x0, x1, y0, y1, z0, z1, tag) { XF.world.addBox(hx + (x0 + x1) / 2, ZC + (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1, tag || 'h17'); }
    function c1(x0, x1, z0, z1, y0, y1, tag) { cbf(x0, x1, y0, y1, z0, z1, tag); }

    // ---------- 外墙材质 ----------
    // R15：白墙（小方家外观：白墙 + 正面可见的大坡屋顶 + 右侧大车库）
    var extWall = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.86, emissive: 0x6e6a62, emissiveIntensity: 0.18 });
    var extTrim = std(0xeeece4, 0.78);
    var roofMat = new THREE.MeshStandardMaterial({ map: T.roof, color: 0xc8623e, roughness: 0.82, emissive: 0x3a180c, emissiveIntensity: 0.14 });
    roofMat.userData.pbrRole = 'rock'; roofMat.userData.pbrTint = 0xa26a4a; roofMat.userData.pbrRepeat = [8, 4];
    var roofDark = new THREE.MeshStandardMaterial({ map: T.roof, color: 0x8e432a, roughness: 0.85 });
    roofDark.userData.pbrRole = 'rock'; roofDark.userData.pbrTint = 0x8e5a40; roofDark.userData.pbrRepeat = [8, 4];
    var gableMat = new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.88, emissive: 0x5a564e, emissiveIntensity: 0.14 });
    var baseMat = std(0xd8d4cb, 0.9);

    // 一楼地板（蜂蜜色木地板，室内 x[-14.75,14.75] z[-9.75,9.75]）
    bb(g, -15, 15, -0.3, 0.0, -10, 10, baseMat, false, true);
    var fl1 = bb(g, -14.75, 14.75, 0.0, 0.03, -9.75, 9.75, MAT.floor1, false, true);
    // 玄关 / 厨房 / 厕所铺瓷砖（有砖缝，油污和水渍好擦，跟客厅木地板分得清）
    tileFloor(g, -2.45, 2.45, -9.72, -2.58, 0.034);      // 玄关
    tileFloor(g, 2.58, 14.72, -9.72, -2.58, 0.034);      // 厨房
    tileFloor(g, 3.06, 5.94, 5.56, 9.72, 0.034);         // 1F 厕所

    // ---------- 1F 外墙（含门窗洞）----------
    // 北墙 z=-10（thick .5）: 大门 / 车库门 / 厨房窗
    wallRun(g, true, -10.0, -15.25, 15.25, 0, FH, 0.5, [
      { a0: -0.95, a1: 0.95, b0: 0, b1: 2.78 },
      { a0: -14.6, a1: -6.0, b0: 0, b1: 2.6 },
      { a0: 5.8, a1: 9.6, b0: 1.1, b1: 2.45 }
    ], extWall, cbf, 'h17_ext');
    // 南墙 z=+10：餐厅大玻璃移门 / 方佳房窗 / 游戏室窗 / 厕所小窗
    wallRun(g, true, 10.0, -15.25, 15.25, 0, FH, 0.5, [
      { a0: 8.6, a1: 13.2, b0: 0, b1: 2.5 },
      { a0: -12.2, a1: -8.4, b0: 1.1, b1: 2.45 },
      { a0: -2.6, a1: 0.6, b0: 1.1, b1: 2.45 },
      { a0: 3.9, a1: 5.1, b0: 1.6, b1: 2.35 }
    ], extWall, cbf, 'h17_ext');
    // 东墙 x=+15：厨房东窗 / 餐厅东窗
    wallRun(g, false, 15.0, -10.25, 10.25, 0, FH, 0.5, [
      { a0: -8.2, a1: -5.4, b0: 1.2, b1: 2.45 },
      { a0: 0.6, a1: 4.2, b0: 1.0, b1: 2.45 }
    ], extWall, cbf, 'h17_ext');
    // 西墙 x=-15：方佳房西窗
    wallRun(g, false, -15.0, -10.25, 10.25, 0, FH, 0.5, [
      { a0: 3.2, a1: 7.2, b0: 1.1, b1: 2.45 }
    ], extWall, cbf, 'h17_ext');
    // 1F 窗玻璃填充
    fillWindow(g, true, -10.0, 5.8, 9.6, 1.1, 2.45, true);
    fillWindow(g, true, 10.0, -12.2, -8.4, 1.1, 2.45, false);
    fillWindow(g, true, 10.0, -2.6, 0.6, 1.1, 2.45, false);
    fillWindow(g, true, 10.0, 3.9, 5.1, 1.6, 2.35, true);
    fillWindow(g, false, 15.0, -8.2, -5.4, 1.2, 2.45, true);
    fillWindow(g, false, 15.0, 0.6, 4.2, 1.0, 2.45, false);
    fillWindow(g, false, -15.0, 3.2, 7.2, 1.1, 2.45, false);
    // R44：餐厅通后院的古铜框玻璃移门（两扇对开，默认关闭，按 E 推开）
    bb(g, 8.52, 13.28, 2.46, 2.58, 9.88, 10.08, std(0x6a5140, 0.55), false);
    H._addSlideDoor(g, { id: 'h17_back', name: '后门', y0: 0.03, h: 2.42, z: 9.96, col: [8.6, 13.2, 9.86, 10.08], r: 2.2, panels: [
      { x: 8.62, w: 2.28, z: 9.99, dx: -2.3 }, { x: 10.92, w: 2.28, z: 9.93, dx: 2.3 }
    ] });

    // ---------- 2F 外墙（北墙实心；南墙给小方&方琪房开一整面落地窗）----------
    // R66：按 decoWin 坐标在 2F 四向外墙开真窗洞，让爸妈房/书房/方方的房间都能看到室外
    wallRun(g, true, -10.0, -15.25, 15.25, FH, F2, 0.5, [
      { a0: -11.98, a1: -10.62, b0: 4.17, b1: 5.53 }, { a0: -7.38, a1: -6.42, b0: 4.57, b1: 5.53 }, { a0: 0.42, a1: 3.18, b0: 3.97, b1: 5.63 }
    ], extWall, cbf, 'h17_ext2');
    wallRun(g, true, 10.0, -15.25, 15.25, FH, F2, 0.5, [
      { a0: -8.0, a1: -3.0, b0: 3.34, b1: 6.52 },
      { a0: -13.83, a1: -11.97, b0: 4.42, b1: 5.98 }, { a0: 0.82, a1: 3.58, b0: 4.22, b1: 5.98 }, { a0: 9.62, a1: 12.38, b0: 4.22, b1: 5.98 }
    ], extWall, cbf, 'h17_ext2');
    wallRun(g, false, 15.0, -10.25, 10.25, FH, F2, 0.5, [
      { a0: -0.48, a1: 1.48, b0: 3.99, b1: 5.71 }, { a0: 4.42, a1: 6.38, b0: 3.99, b1: 5.71 }
    ], extWall, cbf, 'h17_ext2');
    wallRun(g, false, -15.0, -10.25, 10.25, FH, F2, 0.5, [
      { a0: 3.12, a1: 5.68, b0: 3.99, b1: 5.71 }
    ], extWall, cbf, 'h17_ext2');
    // 落地窗玻璃与古铜色窗框（进门正前方，朝南看后院和一小段海）
    (function () {
      var wf = std(0x4f3a2a, 0.5);
      var glassM = XF.world.glass.mat('pane');
      bb(g, -8.0, -3.0, 3.34, 6.52, 9.94, 10.05, glassM, false);
      bb(g, -8.04, -7.94, 3.3, 6.54, 9.86, 10.12, wf, false); bb(g, -3.06, -2.96, 3.3, 6.54, 9.86, 10.12, wf, false);
      bb(g, -8.06, -2.94, 3.3, 3.42, 9.84, 10.14, wf, false); bb(g, -8.06, -2.94, 6.46, 6.58, 9.84, 10.14, wf, false);
      [-6.33, -4.67].forEach(function (mx) { bb(g, mx - 0.035, mx + 0.035, 3.42, 6.46, 9.95, 10.08, wf, false); });
      bb(g, -8.0, -3.0, 5.02, 5.08, 9.96, 10.07, wf, false);
    })();
    // 腰线（层间木梁）
    trimRing(g, -15.45, 15.45, -10.45, 10.45, FH - 0.1, FH + 0.14, extTrim, 0.62);
    // 2F 装饰窗
    decoWin(g, 'n', -10.25, -11.3, 4.85, 1.3, 1.2, false, GMWIN, GMWIN_LIT);
    decoWin(g, 'n', -10.25, -6.9, 5.05, 0.9, 0.8, true, GMWIN, GMWIN_LIT);
    decoWin(g, 'n', -10.25, 1.8, 4.8, 2.6, 1.5, true, GMWIN, GMWIN_LIT);
    decoWin(g, 's', 10.25, -12.9, 5.2, 1.7, 1.4, false, GMWIN, GMWIN_LIT);
    decoWin(g, 's', 10.25, 2.2, 5.1, 2.6, 1.6, true, GMWIN, GMWIN_LIT);
    decoWin(g, 's', 10.25, 11.0, 5.1, 2.6, 1.6, false, GMWIN, GMWIN_LIT);
    decoWin(g, 'e', 15.25, 0.5, 4.85, 1.8, 1.55, true, GMWIN, GMWIN_LIT);
    decoWin(g, 'e', 15.25, 5.4, 4.85, 1.8, 1.55, false, GMWIN, GMWIN_LIT);
    decoWin(g, 'w', -15.25, 4.4, 4.85, 2.4, 1.55, true, GMWIN, GMWIN_LIT);

    // ---------- 屋顶 ----------
    trimRing(g, -15.4, 15.4, -10.4, 10.4, F2, F2 + 0.14, extTrim, 0.6);   // 檐口封板
    // 屋脊沿南北向：正面（北）是一整面山墙 + 左右两大片屋面 → 街上一眼就是坡屋顶
    var roofG = new THREE.Group(); roofG.rotation.y = Math.PI / 2; g.add(roofG);
    buildRoof(roofG, 20, 30, F2 + 0.12, 5.6, roofMat, roofDark, gableMat, 1.0);
    // 烟囱
    bb(g, 7.6, 8.5, F2 + 2.0, F2 + 5.2, -1.2, -0.3, std(0xc98a6a, 0.9));
    bb(g, 7.5, 8.6, F2 + 5.2, F2 + 5.38, -1.3, -0.2, std(0x8c8a86, 0.8));
    // 顶棚（2F 天花板，底面朝下）
    bb(g, -15.25, 15.25, F2 - 0.06, F2 + 0.02, -10.25, 10.25, MAT.ceil, false, true);

    // ---------- 2F 楼板（留楼梯洞 lx[-13.6,-9.4] lz[-1.4,1.3]）----------
    var slabMats = [MAT.ceil, MAT.ceil, MAT.floor2, MAT.ceil, MAT.ceil, MAT.ceil];
    function slab(x0, x1, z0, z1) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.3, z1 - z0), slabMats);
      m.position.set((x0 + x1) / 2, 3.15, (z0 + z1) / 2); m.receiveShadow = true; g.add(m); m.userData.ymFlat = true;
      cbf(x0, x1, 3.0, 3.3, z0, z1, 'h17_floor2');
    }
    slab(-15, 15, -10, -1.4);
    slab(-15, 15, 1.3, 10);
    slab(-9.4, 15, -1.4, 1.3);
    slab(-15, -13.6, -1.4, 1.3);
    // 2F 木地板铺面（走廊 / 厕所 / 爸妈房 / 小方方琪房 / 书房）
    woodFloor2(g, -9.4, 8.0, -1.0, 2.25);
    woodFloor2(g, -9.0, -4.5, -9.75, -1.12);
    woodFloor2(g, -4.5, 8.0, -9.75, -1.0);
    woodFloor2(g, -14.75, 8.0, 1.72, 9.75);
    woodFloor2(g, -14.75, -9.4, 1.3, 1.72);
    woodFloor2(g, 8.0, 14.75, -9.75, 9.75);
    tileFloor(g, -8.96, -4.54, -9.72, -1.18, 3.306);      // 2F 厕所瓷砖

    // ---------- 楼梯（14 级，从 lz -2.8 升到 1.2，顶 y=3.3）----------
    var STEP_N = 14, RUN = 4.0 / STEP_N, RISE = FH / STEP_N;
    for (var si = 0; si < STEP_N; si++) {
      var top = (si + 1) * RISE, z0 = -2.8 + si * RUN, z1 = z0 + RUN + 0.04;
      bb(g, -13.5, -9.5, top - 0.15, top, z0, z1, MAT.wood, true, true).userData.ymStair = true;
      cbf(-13.5, -9.5, top - 0.15, top, z0, z1, 'h17_stair');
    }
    // 楼梯侧梁（斜板）+ 扶手
    var slope = Math.atan2(FH, 4.0);
    [-13.52, -9.48].forEach(function (sx, idx) {
      var sb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 5.3), MAT.woodD);
      sb.position.set(sx, 1.62, -0.82); sb.rotation.x = -slope; sb.castShadow = true; sb.userData.ymStair = true; g.add(sb);
      if (idx === 1) {
        var rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 5.3), MAT.woodD);
        rail.position.set(sx + 0.05, 1.62 + 1.02, -0.82); rail.rotation.x = -slope; rail.userData.ymStair = true; g.add(rail);
        for (var bi = 0; bi < STEP_N; bi += 2) {
          var bz = -2.8 + (bi + 0.5) * RUN, bt = (bi + 1) * RISE;
          bb(g, sx, sx + 0.06, bt, bt + 0.98, bz - 0.03, bz + 0.03, MAT.woodD, false).userData.ymStair = true;
        }
      }
    });
    // 楼梯洞护栏（2F 走廊东侧；R26 修正：楼梯顶口留出 1m 出口，南侧顶层踏步与楼板齐平，不再被护栏挡死）
    bb(g, -9.42, -9.32, 3.3, 4.3, -1.4, 0.28, MAT.woodD);
    cbf(-9.5, -9.3, 3.3, 4.35, -1.42, 0.3, 'h17_rail');
    bb(g, -9.47, -9.27, 3.3, 4.5, 0.18, 0.36, MAT.woodD);

    // ===== R36 小说第6章：楼梯下方＝暗门小窝（外面看是实心墙、里面是空的小房间）=====
    // 楼梯沿 z 从 -2.8 爬到 1.2，朝客厅一侧（x=-9.5）封一面米白乳胶漆斜墙；
    // 斜墙靠北留一个 1.5m 宽暗门洞（按压/蹭墙滑开的滑轨机关），门后是方佳的夹层小窝。
    // 先补踏步下方的实心楔体（挡住从客厅一侧看进去的空洞），再在朝客厅面做斜墙。
    for (var wi = 0; wi < STEP_N; wi++) {
      var wz0 = -2.8 + wi * RUN, wz1 = wz0 + RUN + 0.04;
      var wtop = (wi + 1) * RISE;
      // 楼梯下填充：从地面到踏步底，做成实心（外面看实心），只在北段留暗门洞
      if (wi >= 4 && wi <= 6) continue; // 暗门洞 z ≈ -1.66..-1.03
      bb(g, -13.46, -9.54, 0, wtop - 0.14, wz0, wz1, MAT.wall1, false, true).userData.ymStair = true;
    }
    // 朝客厅面（x=-9.5）的斜墙板：分段贴合台阶坡度，米白乳胶漆
    [-13.48, -9.52].forEach(function (sx) {
      for (var ki = 0; ki < STEP_N; ki++) {
        if (ki >= 4 && ki <= 6 && sx > -10) continue; // 客厅侧留暗门洞
        var kz0 = -2.8 + ki * RUN, kz1 = kz0 + RUN + 0.04, kt = (ki + 1) * RISE;
        bb(g, sx - 0.06, sx + 0.06, 0, kt - 0.02, kz0, kz1, MAT.wall1, false, true).userData.ymStair = true;
      }
    });
    // 暗门：滑轨机关的伪装墙板（按 E 进入秘密基地），门洞 z -1.66..-0.8、x=-9.5
    var secretPanel = bb(g, -9.58, -9.42, 0.03, 2.16, -1.66, -0.8, MAT.wall1, false, true);
    bb(g, -9.60, -9.40, 2.16, 2.28, -1.72, -0.74, MAT.woodD, false);
    bb(g, -9.62, -9.38, 0.03, 2.16, -1.70, -1.64, MAT.woodD, false);
    bb(g, -9.62, -9.38, 0.03, 2.16, -0.86, -0.80, MAT.woodD, false);
    // 暗门把手（小拉手，暗示可以拉开）
    bb(g, -9.66, -9.56, 0.95, 1.18, -1.28, -1.16, MAT.steel, false);
    // R36：楼梯腹内实心——补碰撞（从客厅一侧看是实心墙；门板关闭挡住玩家，
    // 进入秘密基地走 boot.js 的 interactable -> IW.enter('base')，与商场大门同一套传送机制）
    // 注意：tag 含 stair 的碰撞体会被 remapHouseGroup 按楼梯缩放系数二次抬高，
    // 这里一律注册重映射前的原始高度，缩放交给 remap 统一做。
    for (var wi2 = 0; wi2 < STEP_N; wi2++) {
      if (wi2 >= 4 && wi2 <= 6) continue; // 门洞段不封，门板自身有碰撞
      var fz0 = -2.8 + wi2 * RUN, fz1 = fz0 + RUN + 0.04, ft = (wi2 + 1) * RISE;
      cbf(-13.46, -9.54, 0, Math.max(0.25, ft - 0.14), fz0, fz1, 'h17_stairfill');
    }
    // 朝客厅侧板碰撞（分段贴合台阶，留门洞 z -1.66..-0.8）
    for (var ki2 = 0; ki2 < STEP_N; ki2++) {
      if (ki2 >= 4 && ki2 <= 6) continue;
      var ez0 = -2.8 + ki2 * RUN, ez1 = ez0 + RUN + 0.04, et = (ki2 + 1) * RISE;
      cbf(-9.62, -9.42, 0, et, ez0, ez1, 'h17_stairwall');
    }
    cbf(-13.60, -13.36, 0, FH, -2.8, 1.24, 'h17_stairwall'); // 西侧整条
    cbf(-9.62, -9.38, 0, 2.16, -1.66, -0.8, 'h17_stairdoor'); // 暗门板（tag 含 stair 走同款缩放）

    // ---------- 1F 内墙 ----------
    var w1 = MAT.wall1;
    // 玄关西墙（与车库之间，门洞 lz -7.4..-6.0 → 墙沿 Z 在 x=-2.5）
    wallRun(g, false, -2.5, -9.75, -3.6, 0, 3.0, 0.24, [{ a0: -7.4, a1: -6.0, b0: 0, b1: 2.25 }], w1, cbf, 'h17_iw');
    // R36：小说里小方家厨房是开放式（料理台 + 中岛早餐吧台），玄关与厨房之间不该有隔断墙。
    // 原来这堵半截墙（用户说的「半拉半拉的墙」）已拆除，玄关→厨房→客厅一体通透。
    // 中岛（见下方 x6.3..9.3）自然分隔两个功能区，不再需要门板或墙。
    // 车库南墙（沿 X，z=-3.6，x -14.75..-2.5）
    wallRun(g, true, -3.6, -14.75, -2.5, 0, 3.0, 0.24, [], w1, cbf, 'h17_iw');
    // 方佳房北墙（z=0.4，x -14.75..-4.5；门洞 -12.6..-11.2 → 楼梯下那扇门）
    wallRun(g, true, 1.62, -14.75, -4.5, 0, 3.0, 0.24, [{ a0: -12.6, a1: -11.2, b0: 0, b1: 2.25 }], w1, cbf, 'h17_iw');
    // 方佳房东墙（x=-4.5，z 0.4..9.75）
    wallRun(g, false, -4.5, 1.74, 9.75, 0, 3.0, 0.24, [], w1, cbf, 'h17_iw');
    // 客厅南墙（z=5.5，x -4.5..6）：游戏室拱形开口 -2.6..0.6；厕所门 4.0..5.2
    wallRun(g, true, 5.5, -4.5, 6.0, 0, 3.0, 0.24, [
      { a0: -2.6, a1: 0.6, b0: 0, b1: 2.35 },
      { a0: 4.0, a1: 5.2, b0: 0, b1: 2.25 }
    ], w1, cbf, 'h17_iw');
    // 游戏室 / 厕所以及厕所 / 餐厅隔墙（x=3 与 x=6，z 5.5..9.75）
    wallRun(g, false, 3.0, 5.5, 9.75, 0, 3.0, 0.24, [], w1, cbf, 'h17_iw');
    wallRun(g, false, 6.0, 5.5, 9.75, 0, 3.0, 0.24, [], w1, cbf, 'h17_iw');
    // 踢脚线（暖黄护墙，贴外墙内侧一圈，视觉暖调）
    // R61：踢脚线在门洞处必须截断（大门 -0.95..0.95、车库卷帘门 -14.6..-6.0、南侧玻璃移门 8.6..13.2），不能横穿门口
    [[-14.72, -14.62], [-5.98, -1.07], [1.07, 14.72]].forEach(function (q) { bb(g, q[0], q[1], 0.03, 0.16, -9.74, -9.68, MAT.wallTrim, false); });
    [[-14.72, 8.58], [13.22, 14.72]].forEach(function (q) { bb(g, q[0], q[1], 0.03, 0.16, 9.68, 9.74, MAT.wallTrim, false); });

    // 门洞木框（大门 / 车库门 / 移门 / 车库内门 / 方佳房门 / 厕所门）
    // R36：门框只留两侧立框——去掉门顶横梁（用户反馈「所有门都横着挡一块板子」）。
    // 门洞上方本就是墙段，横梁多余且视觉上像门被封住一半。
    function frameX(z, a0, a1, y1, t) { bb(g, a0 - 0.09, a0 + 0.03, 0, y1 + 0.09, z - t, z + t, MAT.woodD, false); bb(g, a1 - 0.03, a1 + 0.09, 0, y1 + 0.09, z - t, z + t, MAT.woodD, false); }
    function frameZ(x, a0, a1, y1, t) { bb(g, x - t, x + t, 0, y1 + 0.09, a0 - 0.09, a0 + 0.03, MAT.woodD, false); bb(g, x - t, x + t, 0, y1 + 0.09, a1 - 0.03, a1 + 0.09, MAT.woodD, false); }
    frameX(-10.0, -0.95, 0.95, 2.78, 0.4);          // 大门（R44：只留两侧立框，上面是墙体，不再横一块门楣板）
    // 原车库门洞现在是通往新车库的室内过道，不再装门扇
    frameX(10.0, 8.6, 13.2, 2.5, 0.4);             // 后院移门
    frameX(1.62, -12.6, -11.2, 2.25, 0.22);        // 方佳房门（R36：移出楼梯范围）
    frameX(5.5, 4.0, 5.2, 2.25, 0.22);             // 1F 厕所门
    frameZ(-2.5, -7.4, -6.0, 2.25, 0.2);           // 车库内门
    // R44：补齐所有室内房门（默认关闭，按 E 开关，关闭时真实挡人）
    H._addDoor(g, { id: 'h17_wc1', name: '洗手间门', lx: 4.02, lz: 5.5, y0: 0, w: 1.14, h: 2.22, rotC: 0, rotO: -1.45, col: [4.0, 5.2, 5.38, 5.62] });
    H._addDoor(g, { id: 'h17_garage', name: '车库门', lx: -2.5, lz: -7.38, y0: 0, w: 1.34, h: 2.22, rotC: -Math.PI / 2, rotO: -Math.PI / 2 - 1.45, col: [-2.62, -2.38, -7.4, -6.0] });
    H._addDoor(g, { id: 'h17_wc2', name: '二楼洗手间门', lx: -7.98, lz: -1.0, y0: 3.3, w: 1.34, h: 2.12, rotC: 0, rotO: 1.45, col: [-8.0, -6.6, -1.12, -0.88] });
    H._addDoor(g, { id: 'h17_parents', name: '爸妈房门', lx: 0.52, lz: -1.0, y0: 3.3, w: 1.54, h: 2.12, rotC: 0, rotO: 1.45, col: [0.5, 2.1, -1.12, -0.88] });
    H._addDoor(g, { id: 'h17_study', name: '书房门', lx: 8.0, lz: -0.43, y0: 3.3, w: 1.44, h: 2.12, rotC: -Math.PI / 2, rotO: -Math.PI / 2 + 1.45, col: [7.88, 8.12, -0.45, 1.05] });

    // ---------- 入户门外：门廊 / 台阶 / 门牌 / 门铃 ----------
    bb(g, -2.6, 2.6, 3.25, 3.42, -12.5, -10.2, roofDark);     // 门廊顶
    bb(g, -2.2, -1.95, 0, 3.25, -12.3, -12.05, MAT.woodD);    // 廊柱
    bb(g, 1.95, 2.2, 0, 3.25, -12.3, -12.05, MAT.woodD);
    bb(g, -2.0, 2.0, 0, 0.14, -11.6, -10.25, baseMat);
    bb(g, -1.4, 1.4, 0, 0.07, -12.2, -11.6, baseMat);
    // R44：大门改成真实可开关门扇（默认关着，按 E 开关；带门碰碰撞）
    H._addDoor(g, { id: 'h17_front', name: '大门', lx: 0.93, lz: -10.0, y0: 0, w: 1.86, h: 2.74, rotC: Math.PI, rotO: Math.PI + 1.62, col: [-0.95, 0.95, -10.14, -9.86], r: 2.2 });
    // 门旁路灯 + 门牌
    bb(g, 1.35, 1.47, 2.15, 2.5, -10.33, -10.25, MAT.lamp, false);
    signPlane(g, '栖霞 17', 1.25, 0.42, -1.55, 2.1, -10.27, Math.PI, { w: 256, h: 96, bg: '#2c4f63', fg: '#ffffff', size: 56 });
    // ---------- 右侧大车库：外扩一间车库（白墙 + 双坡小屋顶 + 朝街大卷帘门）----------
    var GW0 = -15.0, GW1 = -5.6, GZ0 = -15.8, GZ1 = -9.75;
    wallRun(g, false, GW0, GZ0, GZ1, 0, FH, 0.4, [], extWall, cbf, 'h17_ext');
    wallRun(g, false, GW1, GZ0, GZ1, 0, FH, 0.4, [], extWall, cbf, 'h17_ext');
    wallRun(g, true, GZ0, GW0, GW1, 0, FH, 0.4, [{ a0: -13.9, a1: -6.7, b0: 0, b1: 2.62 }], extWall, cbf, 'h17_ext');
    bb(g, GW0 - 0.7, GW1 + 0.3, -0.04, 0.04, GZ0 - 2.8, GZ1, std(0xcac6bd, 0.95), false, true);   // 车库地坪 + 门口坡道
    bb(g, -14.0, -6.6, 2.64, 3.0, GZ0 - 0.24, GZ0 + 0.04, std(0xd2cec6, 0.6));                     // 卷帘门收在洞口上方
    bb(g, -13.96, -13.84, 0, 2.64, GZ0 - 0.22, GZ0 + 0.02, std(0x8e8e88, 0.6));
    bb(g, -6.76, -6.64, 0, 2.64, GZ0 - 0.22, GZ0 + 0.02, std(0x8e8e88, 0.6));
    bb(g, -12.6, -8.2, FH - 0.14, FH - 0.06, -14.4, -12.8, MAT.lamp, false);                        // 车库顶灯
    bb(g, -14.7, -14.2, 0, 1.15, -13.8, -11.4, MAT.woodD);                                          // 工具架
    bb(g, -14.7, -14.2, 1.15, 1.22, -13.8, -11.4, MAT.woodL, false);
    // 考据：小方趣生活2 第77/78章 · 车库靠墙工作台、手绘图纸板、工具挂墙、纸箱零件盒、旧折叠桌、哑铃片堆、帆布盖杂物（不挡车位）
    (function () {
      // 工作台（靠北墙，台面 0.85 高）
      bb(g, -13.6, -8.8, 0.78, 0.86, -15.6, -15.05, MAT.woodL);
      [[-13.4, -15.45], [-9.0, -15.45], [-13.4, -15.2], [-9.0, -15.2]].forEach(function (p) { bb(g, p[0] - 0.06, p[0] + 0.06, 0, 0.78, p[1] - 0.06, p[1] + 0.06, MAT.woodD); });
      // 手绘图纸板（立在台面靠墙）+ 线条
      bb(g, -12.9, -10.3, 0.86, 1.7, -15.5, -15.42, MAT.bedCream, false);
      bb(g, -12.6, -10.6, 1.0, 1.05, -15.415, -15.4, MAT.steel, false);
      // 工具挂墙（北墙上方挂杆 + 几件手工具）
      bb(g, -13.4, -9.0, 1.9, 1.96, -15.74, -15.68, MAT.steel, false);
      [-13.0, -12.1, -11.2, -10.3].forEach(function (tx, ti) {
        bb(g, tx - 0.03, tx + 0.03, 1.5, 1.9, -15.72, -15.66, ti % 2 ? MAT.dark : MAT.steel, false);
      });
      // 纸箱 / 零件盒（工作台下与西角）
      bb(g, -14.5, -13.5, 0.03, 0.5, -10.6, -9.85, std(0xc9a273, 0.9));
      bb(g, -14.4, -13.6, 0.5, 0.82, -10.55, -9.9, std(0xb89365, 0.9));
      bb(g, -13.3, -12.3, 0.03, 0.34, -10.5, -9.8, std(0x8fb8d9, 0.85), false);
      // 旧折叠桌（东南角，靠墙不挡车位）
      bb(g, -7.6, -6.1, 0.62, 0.68, -10.9, -10.0, MAT.woodL);
      [[-7.45, -10.75], [-6.25, -10.75], [-7.45, -10.15], [-6.25, -10.15]].forEach(function (p) { bb(g, p[0] - 0.04, p[0] + 0.04, 0, 0.62, p[1] - 0.04, p[1] + 0.04, MAT.woodD); });
      // 哑铃片堆（西角地上）
      [0.08, 0.18, 0.28].forEach(function (sy, i) { var pl = new THREE.Mesh(new THREE.CylinderGeometry(0.26 - i * 0.04, 0.26 - i * 0.04, 0.09, 12), MAT.dark); pl.position.set(-14.3, sy, -10.2); g.add(pl); });
      // 帆布盖着的杂物（北角靠墙）
      bb(g, -7.7, -6.4, 0.03, 0.55, -15.5, -14.8, std(0x6a7a6a, 0.95));
      bb(g, -7.55, -6.55, 0.55, 0.62, -15.35, -14.9, std(0x5f6f5f, 0.95), false);
    })();
    var gw = new THREE.Group(); gw.position.set((GW0 + GW1) / 2, 0, (GZ0 + GZ1) / 2); g.add(gw);
    buildRoof(gw, GW1 - GW0 + 0.6, GZ1 - GZ0 + 0.6, FH + 0.06, 1.85, roofMat, roofDark, gableMat, 0.5);
    // 车库里停着白色「大白」（车头朝车库门，从街上就能看见）
    buildCar(g, -10.4, -12.4, Math.PI, [0.95, 0.96, 0.97], [0.16, 0.24, 0.34]);
    c1(-12.9, -7.9, -14.9, -10.2, 0, 2.0, 'dabai');

    // ======================= 1F 家具 =======================
    // —— 玄关 ——
    bb(g, -2.38, -1.95, 0, 1.05, -8.7, -6.7, MAT.cab); c1(-2.4, -1.95, -8.72, -6.68, 0, 1.05, 'shoecab');
    bb(g, -2.42, -1.92, 1.05, 1.1, -8.74, -6.66, MAT.counter);
    bb(g, 1.98, 2.38, 0, 0.84, -8.9, -7.3, MAT.woodL); c1(1.95, 2.4, -8.92, -7.28, 0, 0.84, 'console');
    tableLamp(g, 2.18, -7.6, 0.84);
    pottedPlant(g, 2.15, -8.65, 0.42, 0.84);
    doormat(g, 0, -9.18, 2.5, 0.98, 0.04, '欢迎回家');
    // 玄关旁角落里的宠物航空箱（给廿七准备的家）
    bb(g, -2.36, -1.84, 0.03, 0.52, -2.72, -2.02, std(0x6fa8c8, 0.7, null)); c1(-2.4, -1.8, -2.76, -1.98, 0, 0.55, 'carrier');
    bb(g, -2.3, -1.9, 0.28, 0.44, -1.99, -1.97, std(0x2a343c, 0.5), false);
    bb(g, -2.36, -1.84, 0.52, 0.58, -2.72, -2.02, std(0x5a92b0, 0.7), false);
    // 挂钟（玄关东墙）
    var clock = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 18), MAT.white); clock.rotation.x = Math.PI / 2; clock.position.set(2.62, 2.35, -8.3); g.add(clock);
    // —— 厨房（暖黄橱柜）——
    bb(g, 3.0, 14.5, 0, 0.9, -9.72, -9.05, MAT.cab); cbf(3.0, 14.5, 0, 0.9, -9.75, -9.02, 'kitchen');
    bb(g, 2.96, 14.56, 0.9, 0.965, -9.76, -9.0, MAT.counter);
    // 水槽 + 龙头
    bb(g, 5.1, 6.5, 0.955, 0.975, -9.6, -9.12, MAT.steel, false);
    bb(g, 5.75, 5.82, 0.96, 1.22, -9.42, -9.35, MAT.steel, false);
    // 灶台 + 两口锅
    bb(g, 7.8, 9.3, 0.96, 0.985, -9.62, -9.1, MAT.dark, false);
    var pot1 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.14, 12), MAT.steel); pot1.position.set(8.2, 1.06, -9.36); g.add(pot1);
    var pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.1, 12), std(0xd86a4a, 0.4)); pot2.position.set(8.9, 1.04, -9.36); g.add(pot2);
    // 吊柜 + 抽油烟机
    bb(g, 3.2, 7.4, 1.62, 2.3, -9.72, -9.36, MAT.cream);
    bb(g, 7.6, 9.5, 1.9, 2.2, -9.72, -9.2, MAT.steel);
    // 台面小物：砧板、水果篮、咖啡机、一排罐子
    bb(g, 4.2, 4.8, 0.965, 0.99, -9.5, -9.15, MAT.woodL, false);
    for (var jr = 0; jr < 3; jr++) { var jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), [MAT.bedBlue, MAT.bedPink, MAT.bedGreen][jr]); jar.position.set(10.3 + jr * 0.22, 1.07, -9.35); g.add(jar); }
    bb(g, 12.0, 12.5, 0.965, 1.28, -9.55, -9.15, MAT.dark, false);
    var bwl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.14, 12), MAT.white); bwl.position.set(13.2, 1.04, -9.36); g.add(bwl);
    // 冰箱（可交互）
    bb(g, 13.62, 14.62, 0, 1.95, -9.7, -8.72, emat(0xf2f4f6, 0.35, 0x5a6068, 0.14)); c1(13.6, 14.64, -9.72, -8.7, 0, 1.95, 'fridge');
    bb(g, 13.58, 13.66, 0.9, 1.6, -9.25, -9.15, MAT.steel, false);
    // 中岛 + 3 张高脚凳
    bb(g, 6.3, 9.3, 0, 0.9, -6.6, -5.35, MAT.cab); c1(6.3, 9.3, -6.6, -5.35, 0, 0.92, 'island');
    bb(g, 6.15, 9.45, 0.9, 0.96, -6.72, -5.22, MAT.counter);
    [7.0, 7.8, 8.6].forEach(function (sx) {
      bb(g, sx - 0.04, sx + 0.04, 0, 0.58, -4.9, -4.82, MAT.dark, false);
      var st = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.08, 12), MAT.woodL); st.position.set(sx, 0.62, -4.86); g.add(st);
    });
    bb(g, 7.2, 8.4, 0.96, 0.99, -6.2, -5.7, MAT.woodL, false);
    pendant(g, 7.2, 2.12, -5.98, 0.86, 0.2); pendant(g, 7.8, 2.06, -5.98, 0.92, 0.22); pendant(g, 8.4, 2.12, -5.98, 0.86, 0.2);
    // R36 小说布局：东侧靠南窗这一大块（原餐桌位）改成客厅——沙发 / 茶几 / 电视大屏。
    // 小说：「客厅连餐厅、视野开阔；沙发对面几乎占据整面墙的巨大屏幕」。
    bb(g, 8.9, 13.6, 0.03, 0.055, -0.6, 2.7, MAT.rugA, false);
    // 电视柜 + 整面墙大屏（挂北墙 z≈-2.4，面朝南）
    bb(g, 9.2, 13.2, 0, 0.5, -2.55, -2.05, MAT.woodD); c1(9.2, 13.2, -2.55, -2.05, 0, 0.5, 'tvstand_e');
    bb(g, 9.1, 13.3, 0.88, 2.15, -2.5, -2.36, MAT.dark);
    bb(g, 9.25, 13.15, 0.98, 2.05, -2.35, -2.32, MAT.screen, false);
    // 沙发组（面朝北看电视），三人位 + 两侧扶手
    bb(g, 9.6, 12.9, 0, 0.44, 0.55, 1.65, MAT.sofa); c1(9.35, 13.15, 0.5, 1.7, 0, 0.92, 'sofa_e');
    bb(g, 9.6, 12.9, 0.44, 0.95, 1.28, 1.65, MAT.sofa);
    bb(g, 9.5, 9.72, 0, 0.68, 0.5, 1.65, MAT.sofa); bb(g, 12.78, 13.0, 0, 0.68, 0.5, 1.65, MAT.sofa);
    // 茶几
    bb(g, 10.5, 12.1, 0.38, 0.44, -0.95, -0.05, MAT.woodL); c1(10.5, 12.1, -0.95, -0.05, 0, 0.46, 'coffee_e');
    bb(g, 11.0, 11.45, 0.44, 0.5, -0.7, -0.32, MAT.white, false);
    // 沙发靠垫 + 花纹毯（呼应第1章旧靠垫）
    bb(g, 10.1, 10.9, 0.5, 0.72, 1.28, 1.32, std(0xc97a6a, 0.9), false);
    bb(g, 11.7, 12.5, 0.5, 0.72, 1.28, 1.32, std(0x7aa8c9, 0.9), false);
    bb(g, 9.7, 12.8, 0.86, 0.95, 1.25, 1.64, MAT.bedCream, false);
    pendant(g, 11.25, 2.08, 0.4, 0.88, 0.3);
    // 餐桌移到开放厨房中岛旁（中岛 x6.3~9.3 z-6.6~-5.35，餐桌放其南侧 z-3.6）
    bb(g, 6.4, 9.2, 0.72, 0.78, -3.7, -2.5, MAT.woodL); c1(6.4, 9.2, -3.7, -2.5, 0, 0.8, 'dtable');
    [6.9, 8.7].forEach(function (cx2) { chair(g, cx2, -4.05, 0, MAT.woodL); chair(g, cx2, -2.15, Math.PI, MAT.woodL); });
    var vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.26, 8), MAT.bedPink); vase.position.set(7.8, 0.92, -3.1); g.add(vase);
    var fruit = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), MAT.bedGreen); fruit.position.set(8.5, 0.93, -3.1); g.add(fruit);
    // 餐边柜 + 盆栽 + 窗帘
    bb(g, 14.2, 14.72, 0, 0.9, 5.4, 8.2, MAT.cab); c1(14.18, 14.74, 5.38, 8.22, 0, 0.92, 'sideboard');
    bb(g, 14.15, 14.75, 0.9, 0.95, 5.35, 8.25, MAT.counter);
    tableLamp(g, 14.45, 6.0, 0.95); pottedPlant(g, 14.3, 9.1, 0.8, 0);
    bb(g, 8.1, 8.55, 0.15, 2.62, 9.42, 9.52, MAT.bedCream, false); bb(g, 13.25, 13.7, 0.15, 2.62, 9.42, 9.52, MAT.bedCream, false);
    // —— 客厅 ——
    bb(g, -7.6, -0.4, 0.03, 0.055, -2.8, 2.6, MAT.rugA, false);
    bb(g, -6.9, -3.3, 0, 0.5, -3.5, -3.02, MAT.woodL); c1(-6.9, -3.3, -3.5, -3.0, 0, 0.5, 'tvstand');
    bb(g, -6.6, -3.6, 0.1, 0.46, -3.46, -3.06, MAT.woodD, false);
    bb(g, -6.5, -3.7, 0.95, 2.05, -3.46, -3.36, MAT.dark);           // 电视（R26 修正：原 z -3.56..-3.5 嵌在墙体里，现在挂在墙南面 z=-3.48 外侧）
    bb(g, -6.32, -3.88, 1.05, 1.95, -3.36, -3.32, MAT.screen, false);
    // 沙发（面朝北看电视）
    bb(g, -7.1, -3.1, 0, 0.44, -0.55, 0.55, MAT.sofa); c1(-7.35, -2.85, -0.6, 0.85, 0, 0.9, 'sofa');
    bb(g, -7.1, -3.1, 0.44, 0.95, 0.45, 0.82, MAT.sofa);
    bb(g, -7.38, -7.08, 0, 0.68, -0.6, 0.82, MAT.sofa); bb(g, -3.12, -2.82, 0, 0.68, -0.6, 0.82, MAT.sofa);
    bb(g, -6.5, -5.7, 0.46, 0.72, 0.18, 0.44, MAT.sofa2, false); bb(g, -4.5, -3.7, 0.46, 0.72, 0.18, 0.44, MAT.bedCream, false);
    // 茶几
    bb(g, -5.9, -4.3, 0.38, 0.44, -2.4, -1.55, MAT.woodL); c1(-5.9, -4.3, -2.4, -1.55, 0, 0.46, 'coffee');
    bb(g, -5.3, -4.9, 0.44, 0.5, -2.1, -1.8, MAT.white, false);
    // 考据：小方趣生活1 第1/3/35章 · 沙发旧靠垫带补丁色块、花纹毯搭靠背、地毯散落彩色积木、茶几抽纸盒与茶杯
    (function () {
      // 沙发靠垫上的补丁色块（洗得发软的旧靠垫，两块对比色补丁）
      bb(g, -6.42, -5.78, 0.5, 0.7, 0.45, 0.48, std(0xc97a6a, 0.9), false);
      bb(g, -4.42, -3.78, 0.5, 0.7, 0.45, 0.48, std(0x7aa8c9, 0.9), false);
      // 花纹毯搭在沙发靠背（米白底 + 三道彩色横带）
      bb(g, -7.0, -3.2, 0.86, 0.95, 0.42, 0.86, MAT.bedCream, false);
      [[0.96, 0xf07a8a], [1.06, 0x6aaa7a], [1.16, 0xe8c05a]].forEach(function (s) {
        bb(g, -6.9, -3.3, s[0], s[0] + 0.045, 0.44, 0.84, std(s[1], 0.9), false);
      });
      // 地毯上散落的彩色积木（低方块 / 圆柱 / 三角锥）
      var blk = [[-2.6, -1.9, 0xd86a5a, 0.14], [-1.8, -2.2, 0x5a8ec4, 0.12], [-2.2, -1.2, 0xe8c05a, 0.13], [-1.4, -1.6, 0x6aaa7a, 0.11]];
      blk.forEach(function (b) { var m = new THREE.Mesh(new THREE.BoxGeometry(b[3], b[3], b[3]), std(b[2], 0.85)); m.position.set(b[0], 0.03 + b[3] / 2, b[1]); m.castShadow = true; g.add(m); });
      var cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 8), std(0x9a7ac4, 0.85)); cyl.position.set(-2.9, 0.09, -1.3); cyl.castShadow = true; g.add(cyl);
      var cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 8), std(0xf0ece0, 0.85)); cone.position.set(-1.1, 0.11, -2.3); cone.castShadow = true; g.add(cone);
      // 茶几抽纸盒 + 两只茶杯
      bb(g, -5.82, -5.34, 0.44, 0.6, -2.3, -1.9, std(0xf3e6d4, 0.85), false);
      bb(g, -5.74, -5.42, 0.6, 0.66, -2.22, -1.98, MAT.white, false);
      [[-5.0, -2.25], [-4.55, -1.85]].forEach(function (cp) { var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 10), MAT.bedBlue); cup.position.set(cp[0], 0.49, cp[1]); g.add(cup); });
    })();
    // 单人椅
    var ac = new THREE.Group(); ac.position.set(0.9, 0, 1.2); ac.rotation.y = -1.1; g.add(ac);
    bb(ac, -0.55, 0.55, 0, 0.42, -0.5, 0.5, MAT.sofa2); bb(ac, -0.55, 0.55, 0.42, 0.92, 0.34, 0.58, MAT.sofa2);
    bb(ac, -0.62, -0.48, 0, 0.62, -0.54, 0.6, MAT.sofa2); bb(ac, 0.48, 0.62, 0, 0.62, -0.54, 0.6, MAT.sofa2);
    c1(0.3, 1.5, 0.6, 1.8, 0, 0.9, 'armchair');
    // 书架（客厅南墙）
    bb(g, 0.9, 4.2, 0, 2.05, 5.02, 5.38, MAT.woodD); c1(0.9, 4.2, 5.0, 5.38, 0, 2.05, 'bookshelf');
    var bcols = [0xd86a5a, 0x5a8ec4, 0xe8c05a, 0x6aaa7a, 0x9a7ac4, 0xf0ece0];
    for (var bk = 0; bk < 24; bk++) bb(g, 1.1 + (bk % 12) * 0.25, 1.25 + (bk % 12) * 0.25, 0.35 + Math.floor(bk / 12) * 0.72, 0.72 + Math.floor(bk / 12) * 0.72, 5.03, 5.2, std(bcols[bk % 6], 0.85), false);
    // 落地灯 + 盆栽
    bb(g, -8.75, -8.7, 0, 1.55, 4.5, 4.55, MAT.dark, false);
    lampShade(g, -8.72, 1.72, 4.52, 0.3);
    c1(-8.9, -8.55, 4.35, 4.7, 0, 1.8, 'lamp');
    pottedPlant(g, -8.7, -2.9, 1.0, 0);
    // 挂钟（方佳房北墙朝客厅一面）
    var clk2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 18), MAT.white); clk2.rotation.x = Math.PI / 2; clk2.position.set(-6.0, 2.35, 1.48); g.add(clk2);
    // —— 方佳的房间（楼梯下那扇门进去）——
    bb(g, -13.9, -12.65, 0, 0.36, 5.2, 7.35, MAT.woodL); c1(-13.9, -12.65, 5.2, 7.35, 0, 0.62, 'bed_jia');
    bb(g, -13.85, -12.7, 0.36, 0.52, 5.25, 7.3, MAT.bedCream, false);
    bb(g, -13.85, -12.7, 0.52, 0.62, 5.95, 7.3, MAT.bedPink, false);
    bb(g, -13.7, -12.85, 0.52, 0.68, 5.3, 5.85, MAT.white, false);
    bb(g, -13.95, -12.6, 0.4, 1.25, 7.3, 7.44, MAT.woodD); c1(-13.95, -12.6, 7.28, 7.46, 0.4, 1.25, 'bb_jia');
    bb(g, -12.55, -11.9, 0, 0.52, 5.25, 5.85, MAT.woodL); tableLamp(g, -12.22, 5.55, 0.52);
    bb(g, -14.72, -14.15, 0, 2.2, 8.0, 9.7, MAT.woodD); c1(-14.74, -14.13, 7.98, 9.72, 0, 2.2, 'wardrobe_jia');
    bb(g, -14.7, -14.17, 1.05, 1.12, 8.05, 9.65, MAT.woodL, false);
    // 书桌（南墙窗下）+ 笔记本 + 台灯 + 漫画
    bb(g, -11.4, -8.6, 0.72, 0.78, 9.05, 9.72, MAT.woodL); c1(-11.4, -8.6, 9.02, 9.74, 0, 0.8, 'desk_jia');
    bb(g, -11.3, -11.15, 0, 0.72, 9.1, 9.25, MAT.woodD); bb(g, -8.85, -8.7, 0, 0.72, 9.1, 9.25, MAT.woodD);
    bb(g, -10.5, -9.8, 0.78, 0.8, 9.2, 9.5, MAT.steel, false);
    bb(g, -10.5, -9.8, 0.8, 1.25, 9.47, 9.5, MAT.screen2, false);
    tableLamp(g, -8.95, 9.4, 0.78);
    bb(g, -11.2, -10.7, 0.78, 0.84, 9.15, 9.45, MAT.bedPink, false); bb(g, -11.16, -10.74, 0.84, 0.9, 9.15, 9.45, MAT.bedBlue, false);
    chair(g, -9.9, 8.4, Math.PI, MAT.bedPink);
    // 书架（东墙）
    bb(g, -5.06, -4.56, 0, 1.9, 3.0, 5.4, MAT.woodD); c1(-5.08, -4.54, 2.98, 5.42, 0, 1.9, 'shelf_jia');
    for (var jb = 0; jb < 20; jb++) bb(g, -5.02, -4.62, 0.3 + (jb % 4) * 0.4, 0.66 + (jb % 4) * 0.4, 3.15 + (jb % 10) * 0.21, 3.3 + (jb % 10) * 0.21, std(bcols[(jb * 3) % 6], 0.85), false);
    // 地毯 + 懒人沙发 + 海报
    bb(g, -11.8, -7.2, 0.03, 0.05, 2.4, 6.4, MAT.rugC, false);
    var bean = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), MAT.bedPink); bean.position.set(-6.2, 0.35, 6.6); bean.scale.set(1.1, 0.72, 1.1); g.add(bean);
    bb(g, -10.4, -8.6, 1.55, 2.35, 9.7, 9.74, MAT.frame, false); bb(g, -10.3, -8.7, 1.65, 2.25, 9.68, 9.71, MAT.screen2, false);
    // 方佳房：可开关木门（默认关闭，按 E 开关）
    H._addDoor(g, { id: 'h17_fangjia', name: '方佳房门', lx: -12.58, lz: 1.62, y0: 0, w: 1.34, h: 2.22, rotC: 0, rotO: -1.45, col: [-12.6, -11.2, 1.50, 1.74] });
    // 秘密基地的暗门（藏在方佳房东墙一小块「储物间」木门里，不起眼）
    bb(g, -4.64, -4.58, 0.03, 1.78, 0.88, 1.86, MAT.woodD);
    bb(g, -4.66, -4.57, 0.03, 1.84, 0.82, 0.9, MAT.wood); bb(g, -4.66, -4.57, 0.03, 1.84, 1.84, 1.92, MAT.wood);
    bb(g, -4.66, -4.57, 1.78, 1.86, 0.82, 1.92, MAT.wood);
    bb(g, -4.60, -4.5, 1.0, 1.14, 1.68, 1.78, MAT.steel, false);
    bb(g, -4.62, -4.56, 0.25, 1.6, 1.34, 1.38, MAT.wood, false);
    // 门口随手堆的几个纸箱/旧书（“储藏间”伪装）
    bb(g, -4.58, -4.18, 0.03, 0.5, 2.1, 2.5, std(0xc9a273, 0.9)); bb(g, -4.58, -4.25, 0.5, 0.86, 2.12, 2.42, std(0xb89365, 0.9));
    // —— 游戏室 ——
    bb(g, -3.6, 2.2, 0.03, 0.055, 6.0, 9.3, MAT.rugB, false);
    bb(g, -2.0, 1.8, 0, 0.5, 9.15, 9.72, MAT.woodL); c1(-2.0, 1.8, 9.13, 9.74, 0, 0.5, 'tvstand2');
    bb(g, -1.6, 1.2, 0.92, 2.0, 9.58, 9.72, MAT.dark);
    bb(g, -1.45, 1.05, 1.02, 1.9, 9.55, 9.59, MAT.screen3, false);
    bb(g, -0.4, 0.1, 0.5, 0.56, 9.3, 9.55, MAT.dark, false);
    bb(g, -0.34, -0.06, 0.56, 0.6, 9.33, 9.5, MAT.cyan, false);
    [[-2.5, 7.3, MAT.bedBlue], [1.4, 7.5, MAT.sofa2]].forEach(function (q) { var b2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), q[2]); b2.position.set(q[0], 0.36, q[1]); b2.scale.set(1.15, 0.66, 1.15); b2.castShadow = true; g.add(b2); });
    bb(g, -0.75, 0.75, 0.3, 0.36, 6.2, 7.2, MAT.woodL); bb(g, -0.1, 0.1, 0, 0.3, 6.6, 6.8, MAT.woodD); c1(-0.75, 0.75, 6.2, 7.2, 0, 0.38, 'lowtable');
    bb(g, 2.5, 2.96, 0, 1.55, 6.0, 8.6, MAT.woodD); c1(2.48, 2.98, 5.98, 8.62, 0, 1.55, 'shelf_game');
    for (var gb = 0; gb < 8; gb++) bb(g, 2.54, 2.94, 0.62 + (gb % 2) * 0.42, 0.82 + (gb % 2) * 0.42, 6.15 + (gb % 4) * 0.6, 6.5 + (gb % 4) * 0.6, std(bcols[(gb * 2 + 1) % 6], 0.85), false);
    // —— 1F 厕所 ——
    bb(g, 5.35, 5.92, 0.42, 0.98, 8.3, 8.95, MAT.white); c1(5.3, 5.96, 8.26, 9.0, 0, 0.98, 'toilet1');
    bb(g, 5.2, 5.9, 0, 0.42, 8.2, 8.9, MAT.white); c1(5.18, 5.92, 8.18, 8.92, 0, 0.45, 'toilet1b');
    bb(g, 3.3, 4.9, 0, 0.8, 9.1, 9.7, MAT.cab); c1(3.3, 4.9, 9.08, 9.72, 0, 0.82, 'sink1');
    bb(g, 3.25, 4.95, 0.8, 0.86, 9.05, 9.74, MAT.counter);
    bb(g, 3.7, 4.5, 0.86, 0.98, 9.2, 9.6, MAT.steel, false);
    bb(g, 3.5, 4.7, 1.3, 2.15, 9.7, 9.74, std(0xbfe0ee, 0.15, 0.4), false);
    bb(g, 3.3, 4.05, 0, 0.86, 5.8, 6.55, emat(0xf2f4f6, 0.4, 0x565a60, 0.12)); c1(3.28, 4.07, 5.78, 6.57, 0, 0.88, 'washer');
    var wdoor = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), MAT.steel); wdoor.rotation.z = Math.PI / 2; wdoor.position.set(4.07, 0.48, 6.18); g.add(wdoor);
    bb(g, 4.4, 5.6, 0.03, 0.05, 6.4, 7.4, MAT.rugB, false);

    // ======================= 2F 内墙 & 家具 =======================
    var w2 = MAT.wall2, BASE = 3.3;
    // 走廊北墙 z=-1.0：x -9.0..8.0；厕所门 -8.0..-6.6；爸妈房门 0.5..2.1
    wallRun(g, true, -1.0, -9.0, 8.0, BASE, F2 - 0.07, 0.24, [
      { a0: -8.0, a1: -6.6, b0: BASE, b1: 5.45 },
      { a0: 0.5, a1: 2.1, b0: BASE, b1: 5.45 }
    ], w2, cbf, 'h17_w2');
    // 走廊南墙 z=2.25（R10：从 1.6 南移，给楼梯口留出 0.83m 落脚走廊，原来只有 0.18m 会卡住/穿墙）；门洞 -6.2..-4.6
    wallRun(g, true, 2.25, -9.4, 8.0, BASE, F2 - 0.07, 0.24, [{ a0: -6.2, a1: -4.6, b0: BASE, b1: 5.45 }], w2, cbf, 'h17_w2');
    // R38：补上楼梯口南侧缺掉的一段隔墙（x -11.2..-9.4），并把原先的大空区（x -14.75..-11.2, z 1.72..9.75）隔成「二楼小客厅」
    wallRun(g, true, 2.25, -11.2, -9.4, BASE, F2 - 0.07, 0.24, [], w2, cbf, 'h17_w2');
    wallRun(g, true, 1.72, -14.75, -11.2, BASE, F2 - 0.07, 0.24, [{ a0: -13.5, a1: -12.1, b0: BASE, b1: 5.45 }], w2, cbf, 'h17_w2');
    // 储物间（西北）南墙 z=-1.4（x -14.75..-9.0）与东墙 x=-9.0（z -9.75..-1.4）
    wallRun(g, true, -1.4, -14.75, -9.0, BASE, F2 - 0.07, 0.24, [], w2, cbf, 'h17_w2');
    wallRun(g, false, -9.0, -9.75, -1.4, BASE, F2 - 0.07, 0.24, [], w2, cbf, 'h17_w2');
    // 2F 厕所 / 爸妈房隔墙 x=-4.5（z -9.75..-1.0）
    wallRun(g, false, -4.5, -9.75, -1.12, BASE, F2 - 0.07, 0.24, [], w2, cbf, 'h17_w2');
    // 爸妈房 / 书房隔墙 x=8.0（z -9.75..-1.0），书房门洞在 z -0.45..1.05（沿 Z 墙）
    wallRun(g, false, 8.0, -9.75, -1.12, BASE, F2 - 0.07, 0.24, [], w2, cbf, 'h17_w2');
    wallRun(g, false, 8.0, -1.0, 1.6, BASE, F2 - 0.07, 0.24, [{ a0: -0.45, a1: 1.05, b0: BASE, b1: 5.45 }], w2, cbf, 'h17_w2');
    wallRun(g, false, 8.0, 1.6, 9.75, BASE, F2 - 0.07, 0.24, [], w2, cbf, 'h17_w2');
    // 2F 门框
    // R36：二楼门框同样去掉顶横梁
    function frame2X(z, a0, a1) { bb(g, a0 - 0.07, a0 + 0.03, BASE, 5.45, z - 0.08, z + 0.08, MAT.woodD, false); bb(g, a1 - 0.03, a1 + 0.07, BASE, 5.45, z - 0.08, z + 0.08, MAT.woodD, false); }
    function frame2Z(x, a0, a1) { bb(g, x - 0.08, x + 0.08, BASE, 5.45, a0 - 0.07, a0 + 0.03, MAT.woodD, false); bb(g, x - 0.08, x + 0.08, BASE, 5.45, a1 - 0.03, a1 + 0.07, MAT.woodD, false); }
    frame2X(-1.0, -8.0, -6.6); frame2X(-1.0, 0.5, 2.1); frame2X(2.25, -6.2, -4.6); frame2Z(8.0, -0.45, 1.05);
    frame2X(1.72, -13.5, -12.1); // 二楼小客厅门框
    // 走廊尽头装饰画 + 壁灯
    bb(g, 2.6, 4.6, 4.5, 5.5, -1.13, -1.09, MAT.frame, false); bb(g, 2.7, 4.5, 4.6, 5.4, -1.11, -1.07, MAT.screen2, false);
    bb(g, 5.2, 5.4, 5.0, 5.5, -1.14, -1.08, MAT.lamp, false);
    // 走廊长条地毯 + 沿途装饰画 + 吸顶灯 + 绿植
    bb(g, -8.6, 7.6, BASE + 0.006, BASE + 0.024, 0.02, 0.62, MAT.rugB, false);
    bb(g, -8.45, 7.45, BASE + 0.024, BASE + 0.028, 0.08, 0.56, MAT.rugA, false);
    [[-5.6, -4.2, 4.45, 5.3, MAT.screen2], [-3.4, -2.2, 4.6, 5.25, MAT.screen3], [3.3, 4.9, 4.45, 5.3, MAT.rugC]].forEach(function (f) {
      bb(g, f[0], f[1], f[2], f[3], -0.905, -0.865, MAT.frame, false); bb(g, f[0] + 0.1, f[1] - 0.1, f[2] + 0.1, f[3] - 0.1, -0.87, -0.855, f[4], false);
    });
    [[-2.2, 0.5, 4.45, 5.3, MAT.screen2], [1.9, 3.1, 4.6, 5.25, MAT.screen3], [5.6, 7.0, 4.45, 5.3, MAT.rugA]].forEach(function (f) {
      bb(g, f[0], f[1], f[2], f[3], 2.09, 2.13, MAT.frame, false); bb(g, f[0] + 0.1, f[1] - 0.1, f[2] + 0.1, f[3] - 0.1, 2.05, 2.09, f[4], false);
    });
    [-6.0, -1.5, 3.0, 6.8].forEach(function (lx) { bb(g, lx - 0.32, lx + 0.32, F2 - 0.17, F2 - 0.08, 0.05, 0.55, MAT.lamp, false); });
    pottedPlant(g, -8.7, 1.12, 0.85, BASE); pottedPlant(g, -8.7, -0.55, 0.75, BASE);

    // —— 小方 & 方琪的房间（R11 按小说1 & 书3封面重排）——
    // 进门左手边是上下铺（小方上铺·蓝底白星旧床单+暖黄平安纹被子；方琪下铺）；正前方一整面落地窗；
    // 右侧靠窗是小方电脑，右墙靠门是衣柜；全屋木质装修、挑高 3.75m、吸顶灯、圆形地毯。
    var RX0 = -11.2, RX1 = -0.2, RZ0 = 2.37, RZ1 = 9.75, RCY = F2 - 0.07;
    var woodWall = std(0xb98554, 0.86);
    var woodWall2 = std(0xcf9f70, 0.84);
    var woodCeil = std(0xb07c4c, 0.88);
    // 木质隔墙（右墙 / 左墙 / 北墙西段补全）
    bb(g, RX0 - 0.12, RX0 + 0.12, BASE, RCY, 2.25, RZ1, woodWall); c1(RX0 - 0.12, RX0 + 0.12, 2.25, RZ1, BASE, RCY, 'h17_roomw');
    bb(g, RX1 - 0.12, RX1 + 0.12, BASE, RCY, 2.25, RZ1, woodWall); c1(RX1 - 0.12, RX1 + 0.12, 2.25, RZ1, BASE, RCY, 'h17_roomw');
    bb(g, RX0, -9.4, BASE, RCY, 2.13, 2.37, woodWall); c1(RX0, -9.4, 2.13, 2.37, BASE, RCY, 'h17_roomw');
    // 室内木饰面（护墙板 / 木梁 / 木吊顶）
    bb(g, RX0 + 0.12, -6.2, BASE, RCY - 0.02, 2.37, 2.405, woodWall2, false);
    bb(g, -4.6, RX1 - 0.12, BASE, RCY - 0.02, 2.37, 2.405, woodWall2, false);
    bb(g, RX0 + 0.12, -8.0, BASE, RCY - 0.02, 9.715, 9.75, woodWall2, false);
    bb(g, -3.0, RX1 - 0.12, BASE, RCY - 0.02, 9.715, 9.75, woodWall2, false);
    bb(g, -8.0, -3.0, 6.52, RCY - 0.02, 9.715, 9.75, woodWall2, false);
    bb(g, RX0 + 0.12, -8.0, 3.3, 3.44, 9.705, 9.75, woodWall, false);
    bb(g, -3.0, RX1 - 0.12, 3.3, 3.44, 9.705, 9.75, woodWall, false);
    bb(g, -8.0, -3.0, 6.52, RCY - 0.02, 9.705, 9.75, woodWall, false);
    // 木吊顶 + 横梁
    bb(g, RX0 + 0.12, RX1 - 0.12, RCY - 0.035, RCY, RZ0, RZ1, woodCeil, false);
    [3.7, 5.9, 8.1].forEach(function (bz) { bb(g, RX0 + 0.12, RX1 - 0.12, RCY - 0.22, RCY - 0.035, bz - 0.09, bz + 0.09, MAT.woodD, false); });
    // 吸顶灯（简洁圆形，暖白发光）+ 房间两级暖光
    function ceilLamp(lx, lz, rad) {
      bb(g, lx - 0.05, lx + 0.05, RCY - 0.24, RCY - 0.03, lz - 0.05, lz + 0.05, MAT.woodD, false);
      var rim = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.05, rad + 0.02, 0.06, 24), MAT.woodD); rim.position.set(lx, RCY - 0.25, lz); g.add(rim);
      var lampM = new THREE.MeshStandardMaterial({ color: 0xfff6df, roughness: 0.4, emissive: 0xffe2ad, emissiveIntensity: 1.35 });
      var disc = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.94, 0.08, 24), lampM); disc.position.set(lx, RCY - 0.30, lz); g.add(disc);
    }
    ceilLamp(-8.2, 5.6, 0.46); ceilLamp(-3.3, 6.4, 0.44); ceilLamp(-5.7, 8.7, 0.34);
    // 百叶窗（落地窗顶部半收，呼应小说清晨光栅）
    for (var bl = 0; bl < 9; bl++) bb(g, -7.92, -3.08, 5.86 + bl * 0.065, 5.9 + bl * 0.065, 9.86, 9.94, std(0xe2c9a0, 0.8), false);
    // 上下铺（靠左墙，进门左手边；1.85 宽 × 2.65 长的实木双层床，不会显得像个小玩具）
    var bx0 = RX1 - 1.95, bx1 = RX1 - 0.1, bz0 = 3.3, bz1 = 5.95;
    // 星纹床单贴图（蓝底白色小星星）
    var starTex = (function () {
      var cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; var cx = cv.getContext('2d');
      cx.fillStyle = '#2f63a4'; cx.fillRect(0, 0, 128, 128);
      function star(sx, sy, r) {
        cx.fillStyle = '#f6f8fc'; cx.beginPath();
        for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r; var px = sx + Math.cos(a) * rr, py = sy + Math.sin(a) * rr; if (k) cx.lineTo(px, py); else cx.moveTo(px, py); }
        cx.closePath(); cx.fill();
      }
      [[18, 20, 8], [64, 14, 7], [108, 24, 8], [40, 56, 8], [88, 62, 7], [16, 96, 7], [62, 100, 8], [110, 94, 7]].forEach(function (s) { star(s[0], s[1], s[2]); });
      var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
    })();
    var starMat = new THREE.MeshStandardMaterial({ map: starTex, roughness: 0.92 });
    var quiltMat = std(0xe8b64c, 0.92);
    var lowerQuilt = std(0xe9a3b5, 0.9);
    // 下铺（方琪）
    bb(g, bx0, bx1, BASE, BASE + 0.08, bz0, bz1, MAT.woodD);
    bb(g, bx0 + 0.05, bx1 - 0.05, BASE + 0.08, BASE + 0.28, bz0 + 0.05, bz1 - 0.05, std(0xf3e6d4, 0.94), false);
    bb(g, bx0 + 0.05, bx1 - 0.05, BASE + 0.28, BASE + 0.40, bz0 + 1.02, bz1 - 0.05, lowerQuilt, false);
    bb(g, bx0 + 0.12, bx1 - 0.12, BASE + 0.28, BASE + 0.42, bz0 + 0.12, bz0 + 0.56, MAT.white, false);
    // 上铺（小方）：蓝底白星旧床单 + 暖黄色平安纹被子
    var UB = 1.62;
    bb(g, bx0, bx1, BASE + UB, BASE + UB + 0.08, bz0 - 0.03, bz1 + 0.03, MAT.woodD);
    bb(g, bx0 + 0.05, bx1 - 0.05, BASE + UB + 0.08, BASE + UB + 0.24, bz0 + 0.04, bz1 - 0.04, starMat, false);
    bb(g, bx0 + 0.07, bx1 - 0.07, BASE + UB + 0.24, BASE + UB + 0.36, bz0 + 0.98, bz1 - 0.04, quiltMat, false);
    bb(g, bx0 + 0.13, bx1 - 0.13, BASE + UB + 0.24, BASE + UB + 0.40, bz0 + 0.1, bz0 + 0.52, MAT.white, false);
    // 四根床柱
    [[bx0, bz0], [bx1, bz0], [bx0, bz1], [bx1, bz1]].forEach(function (p) { bb(g, p[0] - 0.055, p[0] + 0.055, BASE, BASE + 2.72, p[1] - 0.055, p[1] + 0.055, MAT.woodD); });
    // 上铺护栏（朝房间一侧 x=bx0，南端留梯子口）
    [BASE + UB + 0.62, BASE + UB + 0.42].forEach(function (ry) { bb(g, bx0 - 0.035, bx0 + 0.035, ry, ry + 0.045, bz0 + 0.25, bz1 - 0.62, MAT.woodD); });
    [bz0 + 0.25, bz0 + 0.8, bz0 + 1.35, bz1 - 0.62].forEach(function (rz) { bb(g, bx0 - 0.04, bx0 + 0.04, BASE + UB + 0.36, BASE + UB + 0.68, rz - 0.025, rz + 0.025, MAT.woodD); });
    // 梯子（朝房间一侧，南端）
    bb(g, bx0 - 0.06, bx0 + 0.02, BASE, BASE + UB + 0.58, bz1 - 0.58, bz1 - 0.5, MAT.woodL);
    bb(g, bx0 - 0.06, bx0 + 0.02, BASE, BASE + UB + 0.58, bz1 - 0.18, bz1 - 0.1, MAT.woodL);
    for (var rg = 0; rg < 5; rg++) bb(g, bx0 - 0.07, bx0 + 0.03, BASE + 0.28 + rg * 0.32, BASE + 0.34 + rg * 0.32, bz1 - 0.56, bz1 - 0.12, MAT.woodL);
    c1(bx0 - 0.1, bx1 + 0.03, bz0 - 0.05, bz1 + 0.05, BASE, BASE + 2.72, 'bunk');
    // 小方电脑桌（右侧靠窗，与 R9 Nexus OS 屏幕坐标保持一致：屏/机箱位置沿用原坐标）
    bb(g, -10.95, -7.98, BASE + 0.72, BASE + 0.78, 9.02, 9.72, MAT.woodL); c1(-10.95, -7.98, 9.0, 9.74, BASE, BASE + 0.8, 'pcdesk');
    bb(g, -10.86, -10.71, BASE, BASE + 0.72, 9.08, 9.2, MAT.woodD); bb(g, -8.22, -8.07, BASE, BASE + 0.72, 9.08, 9.2, MAT.woodD);
    bb(g, -10.57, -8.53, BASE + 0.96, BASE + 2.15, 9.48, 9.60, MAT.dark);
    bb(g, -10.50, -8.60, BASE + 1.02, BASE + 2.09, 9.455, 9.48, MAT.dark, false);
    bb(g, -9.60, -9.50, BASE + 0.985, BASE + 1.01, 9.472, 9.48, MAT.cyan, false);
    bb(g, -9.62, -9.48, BASE + 0.78, BASE + 0.98, 9.52, 9.56, MAT.dark, false);
    bb(g, -9.88, -9.22, BASE + 0.78, BASE + 0.82, 9.42, 9.62, MAT.dark, false);
    bb(g, -10.78, -9.62, BASE + 0.78, BASE + 0.815, 9.10, 9.34, MAT.dark, false);
    for (var kr = 0; kr < 3; kr++) bb(g, -10.72, -9.68, BASE + 0.816, BASE + 0.826, 9.13 + kr * 0.065, 9.13 + kr * 0.065 + 0.036, MAT.bedCream, false);
    bb(g, -9.48, -9.26, BASE + 0.78, BASE + 0.845, 9.14, 9.30, MAT.dark, false);
    bb(g, -9.41, -9.33, BASE + 0.846, BASE + 0.852, 9.195, 9.245, MAT.cyan, false);
    bb(g, -8.48, -8.18, BASE + 0.78, BASE + 1.56, 9.36, 9.70, MAT.dark);
    bb(g, -8.43, -8.23, BASE + 0.88, BASE + 1.44, 9.33, 9.36, MAT.cyan, false);
    bb(g, -8.395, -8.265, BASE + 0.94, BASE + 1.36, 9.325, 9.33, MAT.screen3, false);
    chair(g, -10.7, 8.35, Math.PI, MAT.bedBlue, BASE);
    // 衣柜（右墙靠门，双开门木柜）
    bb(g, RX0 + 0.12, RX0 + 0.72, BASE, BASE + 2.55, 3.25, 5.85, MAT.woodD); c1(RX0 + 0.1, RX0 + 0.74, 3.23, 5.87, BASE, BASE + 2.55, 'ward_room');
    bb(g, RX0 + 0.70, RX0 + 0.75, BASE + 0.08, BASE + 2.47, 3.31, 4.52, MAT.woodL, false);
    bb(g, RX0 + 0.70, RX0 + 0.75, BASE + 0.08, BASE + 2.47, 4.58, 5.79, MAT.woodL, false);
    bb(g, RX0 + 0.75, RX0 + 0.79, BASE + 1.08, BASE + 1.42, 4.42, 4.47, MAT.steel, false);
    bb(g, RX0 + 0.75, RX0 + 0.79, BASE + 1.08, BASE + 1.42, 4.63, 4.68, MAT.steel, false);
    bb(g, RX0 + 0.12, RX0 + 0.74, BASE + 2.55, BASE + 2.62, 3.2, 5.9, MAT.woodD, false);
    // 书柜（西墙中段）+ 顶上的小盆栽：把这块空旷的墙面填满，房间不再像空仓库
    bb(g, RX0 + 0.12, RX0 + 0.64, BASE, BASE + 2.15, 6.5, 9.1, MAT.woodD);
    c1(RX0 + 0.1, RX0 + 0.66, 6.48, 9.12, BASE, BASE + 2.15, 'bookshelf_room');
    for (var rb2 = 0; rb2 < 20; rb2++) bb(g, RX0 + 0.64, RX0 + 0.68, BASE + 0.35 + (rb2 % 5) * 0.38, BASE + 0.68 + (rb2 % 5) * 0.38, 6.75 + Math.floor(rb2 / 5) * 0.58, 7.05 + Math.floor(rb2 / 5) * 0.58, std(bcols[(rb2 * 2) % 6], 0.85), false);
    pottedPlant(g, RX0 + 0.42, 9.35, 0.46, BASE + 2.15);
    // 落地灯 + 床边小地毯（补足房间的空）
    bb(g, -9.9, -9.84, BASE, BASE + 1.5, 6.1, 6.16, MAT.dark, false);
    lampShade(g, -9.87, BASE + 1.66, 6.13, 0.26);
    c1(-10.0, -9.75, 6.0, 6.3, BASE, BASE + 1.8, 'lamp_room');
    bb(g, -9.4, -7.4, BASE + 0.03, BASE + 0.05, 5.2, 6.9, MAT.rugB, false);
    // 圆形地毯（柔和蓝粉米三层同心圆，不再是方板）
    function roundRug(cx, cz, r, y, mat, seg) { var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.026, seg || 48), mat); m.position.set(cx, y, cz); m.receiveShadow = true; g.add(m); return m; }
    roundRug(-5.6, 6.55, 2.2, BASE + 0.028, MAT.rugC);
    roundRug(-5.6, 6.55, 1.86, BASE + 0.044, MAT.bedCream);
    roundRug(-5.6, 6.55, 1.5, BASE + 0.058, MAT.rugB);
    roundRug(-5.6, 6.55, 1.02, BASE + 0.072, MAT.bedCream);
    roundRug(-5.6, 6.55, 0.58, BASE + 0.086, lowerQuilt);
    // 懒人沙发、玩具箱、小球、小书架
    var bean2 = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 10), MAT.bedPink); bean2.position.set(-8.9, BASE + 0.36, 7.25); bean2.scale.set(1.12, 0.68, 1.12); bean2.castShadow = true; g.add(bean2); c1(-9.45, -8.35, 6.75, 7.75, BASE, BASE + 0.65, 'bean');
    var ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), MAT.sofa2); ball.position.set(-2.4, BASE + 0.24, 7.5); ball.castShadow = true; g.add(ball);
    bb(g, -4.42, -3.25, BASE, BASE + 0.58, 2.44, 3.02, MAT.woodL); c1(-4.42, -3.25, 2.44, 3.02, BASE, BASE + 0.58, 'toychest');
    bb(g, -4.37, -3.3, BASE + 0.58, BASE + 0.63, 2.48, 2.98, MAT.bedBlue, false);
    // 考据：小方趣生活1 第15/23章 · 方琪下铺毛绒玩具与手办、书桌方岛之眼冰箱贴与歪扭3D打印云巅之光模型、书桌台灯、墙面夜光星空贴纸、床头小恐龙水杯
    (function () {
      // 玩具箱上的毛绒球 + 低模手办（方琪的玩具）
      var fluff1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), MAT.bedPink); fluff1.position.set(-4.15, BASE + 0.7, 2.72); fluff1.castShadow = true; g.add(fluff1);
      var fluff2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), MAT.bedBlue); fluff2.position.set(-3.6, BASE + 0.66, 2.7); fluff2.castShadow = true; g.add(fluff2);
      // 小恐龙手办（方块身体 + 圆头 + 三角背刺）
      bb(g, -3.7, -3.35, BASE + 0.58, BASE + 0.78, 2.5, 2.82, MAT.bedGreen, false);
      var dHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), MAT.bedGreen); dHead.position.set(-3.32, BASE + 0.82, 2.66); g.add(dHead);
      [[2.56, 0.74], [2.66, 0.78], [2.76, 0.74]].forEach(function (sp) { var spk = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 6), MAT.bedGreen); spk.position.set(-3.5, BASE + sp[1], sp[0]); g.add(spk); });
      // 书桌西端：歪扭 3D 打印「云巅之光」小模型（收窄两层 + 锥顶）
      bb(g, -10.82, -10.32, BASE + 0.78, BASE + 0.86, 9.1, 9.45, std(0xd8eef6, 0.8), false);
      bb(g, -10.76, -10.38, BASE + 0.86, BASE + 1.0, 9.16, 9.39, std(0xc2e2f0, 0.8), false);
      var top = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 8), std(0xaed8ec, 0.8)); top.position.set(-10.57, BASE + 1.1, 9.28); g.add(top);
      // 书桌上方南墙：方岛之眼冰箱贴（小扁贴片，彩色）
      [[-10.5, 0xf07a8a], [-10.15, 0x5a8ec4], [-9.8, 0xe8c05a]].forEach(function (m) { bb(g, m[0] - 0.045, m[0] + 0.045, BASE + 1.38, BASE + 1.62, 9.705, 9.73, std(m[1], 0.6), false); });
      // 书桌台灯（暖光小灯）
      tableLamp(g, -8.12, 9.18, BASE + 0.78);
      // 墙面夜光星空贴纸（卷边小贴片：夜光蓝/黄小圆星，贴北墙）
      var nightCols = [0xbfe8ff, 0xfff0b0, 0xbfe8ff, 0xd8f0c8];
      [[-10.6, 2.41, 0.07], [-10.0, 2.41, 0.05], [-9.4, 2.41, 0.06], [-10.9, 2.41, 0.05]].forEach(function (s, i) {
        var st = new THREE.Mesh(new THREE.CircleGeometry(s[2], 10), emat(nightCols[i], 0.8, nightCols[i], 0.35));
        st.position.set(s[0], BASE + 1.5, s[1]); g.add(st);
      });
      // 下铺床头：小恐龙水杯（杯子 + 背刺）
      var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 10), MAT.bedBlue); cup.position.set(-1.2, BASE + 0.36, 3.55); g.add(cup);
      [[3.5, 0.42], [3.58, 0.46], [3.66, 0.42]].forEach(function (sp) { var spk = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 6), MAT.bedGreen); spk.position.set(-1.2, BASE + sp[1], sp[0]); g.add(spk); });
    })();
    // 小方 & 方琪房门：可开关木门（默认关闭，按 E 开关）
    H._addDoor(g, { id: 'h17_kids', name: '卧室门', lx: -6.18, lz: 2.25, y0: BASE, w: 1.54, h: 2.15, rotC: 0, rotO: -1.45, col: [-6.2, -4.6, 2.13, 2.37] });
    // 房间挂画（左墙）
    bb(g, RX1 - 0.16, RX1 - 0.12, BASE + 1.35, BASE + 2.3, 7.1, 8.7, MAT.frame, false); bb(g, RX1 - 0.175, RX1 - 0.155, BASE + 1.45, BASE + 2.2, 7.2, 8.6, MAT.screen2, false);
    // 房间暖光（吸顶灯对应两盏点光）
    var l1 = new THREE.PointLight(0xffe2b4, 1.05, 13, 1.6); l1.position.set(-8.2, F2 - 0.55, 5.8); g.add(l1);
    var l2 = new THREE.PointLight(0xffe6bf, 0.85, 12, 1.6); l2.position.set(-3.4, F2 - 0.55, 6.4); g.add(l2);
    
    // ===== R38：二楼小客厅（原楼梯口西侧 3.5×8m 大空区，补门/墙面/家具/灯光/猫爬架）=====
    (function () {
      var L = new THREE.Group(); L.name = 'h17_2f_lounge'; g.add(L);
      var wm = std(0xb98554, 0.86);
      // 墙裙与腰线
      bb(L, -14.74, -14.66, BASE, BASE + 0.95, 1.88, 9.62, wm, false);
      bb(L, -14.72, -11.6, BASE, BASE + 0.95, 9.58, 9.66, wm, false);
      bb(L, -14.74, -14.66, BASE + 0.95, BASE + 1.02, 1.88, 9.62, MAT.woodD, false);
      bb(L, -14.72, -11.6, BASE + 0.95, BASE + 1.02, 9.58, 9.66, MAT.woodD, false);
      // 地毯（双层）
      bb(L, -14.3, -11.65, BASE + 0.006, BASE + 0.024, 3.0, 7.6, MAT.rugA, false);
      bb(L, -14.05, -11.9, BASE + 0.024, BASE + 0.032, 3.35, 7.25, MAT.rugC, false);
      // 布艺小沙发（靠西墙朝东）
      bb(L, -14.6, -13.68, BASE, BASE + 0.4, 3.7, 5.9, MAT.sofa2); c1(-14.64, -13.66, 3.66, 5.94, BASE, BASE + 0.92, 'h17_sofa2f');
      bb(L, -14.62, -14.34, BASE + 0.4, BASE + 0.92, 3.7, 5.9, MAT.sofa2);
      bb(L, -14.2, -13.66, BASE + 0.4, BASE + 0.62, 3.66, 3.86, MAT.sofa2); bb(L, -14.2, -13.66, BASE + 0.4, BASE + 0.62, 5.74, 5.94, MAT.sofa2);
      bb(L, -14.2, -13.74, BASE + 0.4, BASE + 0.5, 3.96, 4.86, MAT.bedCream, false); bb(L, -14.2, -13.74, BASE + 0.4, BASE + 0.5, 4.86, 5.66, MAT.bedBlue, false);
      bb(L, -14.3, -13.96, BASE + 0.46, BASE + 0.8, 4.0, 4.34, MAT.bedPink, false); bb(L, -14.32, -14.02, BASE + 0.46, BASE + 0.76, 5.28, 5.6, MAT.bedGreen, false);
      // 茶几 + 书/茶杯
      bb(L, -13.3, -12.25, BASE + 0.4, BASE + 0.46, 4.3, 5.3, MAT.woodL); c1(-13.32, -12.23, 4.28, 5.32, BASE, BASE + 0.48, 'h17_table2f');
      [[-13.25, -12.28, 4.32, 4.4], [-13.25, -12.28, 5.2, 5.28]].forEach(function (q) { bb(L, q[0], q[1], BASE, BASE + 0.4, q[2], q[3], MAT.woodD, false); });
      bb(L, -13.05, -12.62, BASE + 0.46, BASE + 0.5, 4.45, 4.82, std(0x5a8ec4, 0.85), false);
      bb(L, -12.98, -12.68, BASE + 0.5, BASE + 0.535, 4.5, 4.78, std(0xf0ece0, 0.9), false);
      bb(L, -12.55, -12.35, BASE + 0.46, BASE + 0.58, 4.95, 5.15, std(0xe8c05a, 0.8), false);
      var cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 10), MAT.white); cup2.position.set(-12.85, BASE + 0.52, 5.02); L.add(cup2);
      // 南墙整面书柜 + 彩色书脊
      bb(L, -14.6, -11.55, BASE, BASE + 2.15, 9.08, 9.58, MAT.woodD); c1(-14.62, -11.53, 9.06, 9.6, BASE, BASE + 2.16, 'h17_shelf2f');
      [[0.35, 0.62], [0.95, 1.22], [1.55, 1.82]].forEach(function (sh) { bb(L, -14.52, -11.63, BASE + sh[0], BASE + sh[1], 9.06, 9.1, MAT.woodL, false); });
      for (var sb = 0; sb < 30; sb++) {
        bb(L, -14.45 + (sb % 10) * 0.285, -14.25 + (sb % 10) * 0.285, BASE + 0.64 + Math.floor(sb / 10) * 0.6, BASE + 0.93 + Math.floor(sb / 10) * 0.6, 9.0, 9.07, std(bcols[(sb * 5 + 2) % 6], 0.85), false);
      }
      // 阅读角：单人椅 + 落地灯 + 脚凳
      chair(L, -13.95, 6.95, 0.9, MAT.bedGreen);
      bb(L, -13.65, -13.05, BASE, BASE + 0.34, 7.35, 7.9, MAT.bedCream, false);
      bb(L, -14.55, -14.49, BASE, BASE + 1.55, 6.45, 6.51, MAT.dark, false); c1(-14.62, -14.42, 6.38, 6.58, BASE, BASE + 1.68, 'h17_lamp2f');
      lampShade(L, -14.52, BASE + 1.64, 6.48, 0.3);
      // 猫爬架（东南角，廿七专用）
      bb(L, -12.2, -11.58, BASE, BASE + 0.12, 8.1, 8.7, MAT.bedBlue); c1(-12.22, -11.56, 8.08, 8.72, BASE, BASE + 1.5, 'h17_cattree');
      var ctPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.15, 10), std(0xe8dcc4, 0.85)); ctPole.position.set(-11.9, BASE + 0.68, 8.4); L.add(ctPole);
      bb(L, -12.28, -11.52, BASE + 1.2, BASE + 1.28, 8.08, 8.72, MAT.bedCream);
      bb(L, -12.2, -11.86, BASE + 0.85, BASE + 1.0, 8.6, 8.72, MAT.bedCream, false);
      var ctBall = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), MAT.bedPink); ctBall.position.set(-11.62, BASE + 0.95, 8.17); L.add(ctBall);
      bb(L, -11.66, -11.6, BASE + 1.02, BASE + 1.2, 8.14, 8.18, MAT.steel, false);
      // 绿植 / 挂画 / 吸顶灯 / 暖光
      pottedPlant(L, -11.72, 2.32, 0.95, BASE); pottedPlant(L, -14.35, 2.35, 1.05, BASE);
      bb(L, -14.72, -14.66, BASE + 1.35, BASE + 2.25, 2.15, 3.05, MAT.frame, false); bb(L, -14.7, -14.67, BASE + 1.45, BASE + 2.15, 2.25, 2.95, MAT.screen2, false);
      bb(L, -14.72, -14.66, BASE + 1.4, BASE + 2.2, 5.75, 6.55, MAT.frame, false); bb(L, -14.7, -14.67, BASE + 1.5, BASE + 2.1, 5.85, 6.45, MAT.screen3, false);
      ceilLamp(-13.0, 5.6, 0.44);
      var ll = new THREE.PointLight(0xffe2b4, 0.92, 11, 1.6); ll.position.set(-13.0, F2 - 0.55, 5.6); L.add(ll);
      // R44：二楼小客厅木门（可开关，默认关闭）
      H._addDoor(g, { id: 'h17_lounge', name: '小客厅门', lx: -13.48, lz: 1.72, y0: BASE, w: 1.34, h: 2.15, rotC: 0, rotO: -1.45, col: [-13.5, -12.1, 1.60, 1.84] });
      // 楼梯口走廊长条地垫 + 西侧死角改成书报角（书架 + 壁灯 + 绿植）
      bb(g, -14.28, -9.7, BASE + 0.006, BASE + 0.024, 1.36, 1.62, MAT.rugA, false);
      bb(g, -14.7, -14.34, BASE, BASE + 1.86, -0.95, 0.85, MAT.woodD); c1(-14.72, -14.32, -0.97, 0.87, BASE, BASE + 1.88, 'h17_shelfland');
      for (var lb = 0; lb < 14; lb++) bb(g, -14.36, -14.3, BASE + 0.3 + (lb % 3) * 0.44, BASE + 0.64 + (lb % 3) * 0.44, -0.82 + Math.floor(lb / 3) * 0.24, -0.68 + Math.floor(lb / 3) * 0.24, std(bcols[(lb * 9 + 3) % 6], 0.85), false);
      pottedPlant(g, -14.3, 1.05, 0.8, BASE);
      bb(g, -14.74, -14.68, BASE + 1.55, BASE + 1.75, 1.15, 1.45, MAT.lamp, false);
      [[-14.42, -13.7], [-11.98, -11.4]].forEach(function (q) {
        bb(g, q[0], q[1], BASE + 1.45, BASE + 2.25, 1.59, 1.63, MAT.frame, false);
        bb(g, q[0] + 0.08, q[1] - 0.08, BASE + 1.54, BASE + 2.16, 1.57, 1.6, MAT.screen2, false);
      });
    })();

    // —— 2F 厕所（小说：没有窗户的卫生间；缩小成真正合适的尺度，干湿分区）——
    var tileM = std(0xdfe9ea, 0.72);
    wallRun(g, true, -4.6, -9.0, -4.5, BASE, RCY, 0.2, [], MAT.wall2, cbf, 'h17_w2'); // 卫生间南隔墙（后面是储藏区）
    cbf(-9.0, -4.5, BASE, RCY, -4.72, -4.48, 'h17_w2');
    bb(g, -8.95, -4.55, BASE + 0.0, BASE + 0.035, -4.55, -1.15, tileM, false); // 防滑地砖
    bb(g, -4.5, -4.32, BASE, RCY, -4.6, -1.12, MAT.wall2); cbf(-4.5, -4.32, BASE, RCY, -4.6, -1.12, 'h17_w2'); // 东隔墙加厚
    bb(g, -4.5, -4.28, BASE + 0.9, BASE + 2.3, -4.1, -2.3, std(0xbfe0ee, 0.15, 0.4), false); // 镜子
    bb(g, -4.48, -4.3, BASE + 0.86, BASE + 0.93, -4.15, -2.25, MAT.counter, false);
    // 浴缸（西侧靠墙，干湿分离）+ 花洒 + 浴帘
    bb(g, -8.9, -6.55, BASE, BASE + 0.52, -4.45, -3.5, MAT.white); cbf(-8.9, -6.55, BASE, BASE + 0.52, -4.45, -3.5, 'bathtub');
    bb(g, -8.78, -6.67, BASE + 0.4, BASE + 0.53, -4.34, -3.62, std(0x9ad8ec, 0.2, 0.2), false);
    bb(g, -8.86, -8.78, BASE + 0.54, BASE + 2.05, -4.1, -4.02, MAT.steel, false); bb(g, -8.82, -7.85, BASE + 1.98, BASE + 2.06, -4.1, -4.04, MAT.steel, false);
    bb(g, -7.82, -7.75, BASE + 1.9, BASE + 2.06, -4.08, -3.98, MAT.steel, false);
    bb(g, -7.1, -7.04, RCY - 0.14, RCY - 0.02, -4.42, -3.55, MAT.steel, false);
    bb(g, -7.08, -7.02, BASE + 0.12, RCY - 0.12, -4.3, -3.95, std(0xd8eef6, 0.3, 0.25), false); // 浴帘拉起
    // 马桶（靠北墙）
    bb(g, -8.35, -7.62, BASE, BASE + 0.42, -2.25, -1.48, MAT.white); cbf(-8.35, -7.62, BASE, BASE + 0.42, -2.25, -1.48, 'toilet2');
    bb(g, -8.34, -7.64, BASE + 0.42, BASE + 0.66, -2.28, -1.95, MAT.white);
    bb(g, -8.34, -7.64, BASE + 0.42, BASE + 0.96, -1.55, -1.2, MAT.white);
    bb(g, -8.25, -7.72, BASE + 0.96, BASE + 1.0, -1.53, -1.22, MAT.steel, false);
    // 洗手台（东墙）
    bb(g, -5.15, -4.58, BASE, BASE + 0.82, -3.95, -2.45, MAT.woodL); cbf(-5.15, -4.58, BASE, BASE + 0.82, -3.95, -2.45, 'sink2');
    bb(g, -5.18, -4.56, BASE + 0.82, BASE + 0.89, -4.0, -2.4, MAT.counter);
    bb(g, -4.98, -4.66, BASE + 0.89, BASE + 0.97, -3.5, -2.9, MAT.steel, false);
    bb(g, -4.74, -4.68, BASE + 0.9, BASE + 1.18, -3.26, -3.14, MAT.steel, false);
    tableLamp(g, -4.8, -3.8, BASE + 0.89);
    // 高处的储物格（小说台风天躲藏时提到卫生间高处的储物格）
    bb(g, -6.25, -4.62, BASE + 2.2, BASE + 2.65, -4.5, -4.08, MAT.woodL); cbf(-6.25, -4.62, BASE + 2.2, BASE + 2.65, -4.5, -4.08, 'cab2');
    bb(g, -6.1, -5.8, BASE + 2.22, BASE + 2.5, -4.46, -4.12, std(0xf3e6d4, 0.9), false);
    bb(g, -5.65, -5.35, BASE + 2.22, BASE + 2.56, -4.46, -4.12, std(0xbfe0ee, 0.8), false);
    // 毛巾架 + 防滑垫 + 挂钩
    bb(g, -6.6, -5.0, BASE + 1.16, BASE + 1.22, -1.40, -1.34, MAT.steel, false);
    bb(g, -6.35, -5.9, BASE + 0.86, BASE + 1.18, -1.38, -1.3, std(0xf0f4f6, 0.95), false);
    bb(g, -6.95, -5.55, BASE + 0.035, BASE + 0.06, -2.3, -1.55, MAT.rugB, false);
    // 无窗卫生间的吸顶灯
    bb(g, -7.1, -6.0, RCY - 0.1, RCY - 0.03, -3.15, -2.65, MAT.lamp, false);
    // —— 爸妈的房间（北侧大房）——
    bb(g, 0.3, 2.9, BASE, BASE + 0.4, -9.2, -7.0, MAT.woodL); c1(0.3, 2.9, -9.25, -6.95, BASE, BASE + 0.72, 'bed_parents');
    bb(g, 0.4, 2.8, BASE + 0.4, BASE + 0.56, -9.15, -7.05, MAT.bedCream, false);
    bb(g, 0.4, 2.8, BASE + 0.56, BASE + 0.68, -8.35, -7.05, MAT.bedGreen, false);
    bb(g, 0.55, 1.45, BASE + 0.56, BASE + 0.74, -9.05, -8.5, MAT.white, false); bb(g, 1.75, 2.65, BASE + 0.56, BASE + 0.74, -9.05, -8.5, MAT.white, false);
    bb(g, 0.25, 2.95, BASE + 0.4, BASE + 1.35, -9.32, -9.2, MAT.woodD);
    bb(g, -0.3, 0.2, BASE, BASE + 0.55, -9.2, -8.6, MAT.woodL); tableLamp(g, -0.05, -8.9, BASE + 0.55);
    bb(g, 3.0, 3.5, BASE, BASE + 0.55, -9.2, -8.6, MAT.woodL); tableLamp(g, 3.25, -8.9, BASE + 0.55);
    bb(g, 7.25, 7.86, BASE, BASE + 2.15, -8.8, -4.4, MAT.woodD); c1(7.23, 7.88, -8.82, -4.38, BASE, BASE + 2.15, 'ward_parents');
    bb(g, 7.23, 7.29, BASE + 1.05, BASE + 1.13, -8.75, -4.45, MAT.woodL, false);
    bb(g, 4.4, 6.8, BASE, BASE + 0.85, -1.75, -1.28, MAT.woodL); c1(4.4, 6.8, -1.75, -1.26, BASE, BASE + 0.85, 'dresser');
    bb(g, 4.9, 6.3, BASE + 1.1, BASE + 2.0, -1.3, -1.24, std(0xcfe6f0, 0.15, 0.4), false);
    bb(g, 0.2, 3.4, BASE + 0.03, BASE + 0.055, -6.6, -2.6, MAT.rugC, false);
    var ac2 = new THREE.Group(); ac2.position.set(-2.6, BASE, -3.0); ac2.rotation.y = -2.2; g.add(ac2);
    bb(ac2, -0.5, 0.5, 0, 0.4, -0.45, 0.45, MAT.bedGreen); bb(ac2, -0.5, 0.5, 0.4, 0.88, 0.32, 0.5, MAT.bedGreen);
    c1(-3.3, -1.9, -3.7, -2.3, BASE, BASE + 0.9, 'arm_p');
    // 挂画
    bb(g, 3.9, 5.9, BASE + 1.3, BASE + 2.3, -1.14, -1.1, MAT.frame, false); bb(g, 4.0, 5.8, BASE + 1.4, BASE + 2.2, -1.12, -1.08, MAT.screen, false);

    // —— 书房（东侧，走廊尽头）——
    bb(g, 12.8, 14.7, BASE + 0.72, BASE + 0.78, -1.4, 2.4, MAT.woodD); c1(12.8, 14.72, -1.4, 2.4, BASE, BASE + 0.8, 'studydesk');
    bb(g, 13.0, 14.6, BASE, BASE + 0.72, -1.3, -1.0, MAT.wood); bb(g, 13.0, 14.6, BASE, BASE + 0.72, 2.0, 2.3, MAT.wood);
    bb(g, 13.9, 14.3, BASE + 0.78, BASE + 1.3, -0.9, -0.36, MAT.dark); bb(g, 13.94, 14.26, BASE + 1.3, BASE + 1.8, -0.92, -0.86, MAT.screen2, false);
    bb(g, 13.2, 13.9, BASE + 0.78, BASE + 0.82, 0.2, 0.9, MAT.white, false);
    tableLamp(g, 14.2, 1.8, BASE + 0.78);
    // 办公椅
    bb(g, 11.9, 12.5, BASE + 0.44, BASE + 0.52, -0.6, 0.0, MAT.dark); bb(g, 11.9, 12.5, BASE + 0.52, BASE + 1.05, 0.0, 0.08, MAT.dark);
    bb(g, 12.15, 12.25, BASE, BASE + 0.44, -0.35, -0.25, MAT.dark);
    // 书柜（北墙）三组
    bb(g, 8.5, 14.5, BASE, BASE + 2.2, -9.7, -9.1, MAT.woodD); c1(8.5, 14.5, -9.72, -9.08, BASE, BASE + 2.2, 'bookwall');
    for (var sb = 0; sb < 54; sb++) bb(g, 8.65 + (sb % 27) * 0.21, 8.8 + (sb % 27) * 0.21, BASE + 0.28 + Math.floor(sb / 27) * 0.9, BASE + 0.7 + Math.floor(sb / 27) * 0.9, -9.12, -8.94, std(bcols[(sb * 7) % 6], 0.85), false);
    // 阅读沙发 + 茶几 + 落地灯 + 地毯
    bb(g, 9.8, 12.8, BASE, BASE + 0.42, 8.5, 9.4, MAT.bedGreen); c1(9.8, 12.8, 8.45, 9.42, BASE, BASE + 0.85, 'studysfa');
    bb(g, 9.8, 12.8, BASE + 0.42, BASE + 0.92, 9.28, 9.5, MAT.bedGreen);
    bb(g, 10.9, 12.2, BASE + 0.36, BASE + 0.42, 6.8, 7.6, MAT.woodL); c1(10.9, 12.2, 6.8, 7.6, BASE, BASE + 0.44, 'ctable2');
    bb(g, 8.4, 8.45, BASE, BASE + 1.6, 3.2, 3.25, MAT.dark, false); lampShade(g, 8.42, BASE + 1.78, 3.22, 0.28);
    bb(g, 9.0, 13.6, BASE + 0.03, BASE + 0.055, 2.8, 8.4, MAT.rugA, false);
    // 地球仪 + 文件柜
    bb(g, 9.0, 9.6, BASE, BASE + 0.75, -8.4, -7.8, MAT.woodD); c1(9.0, 9.6, -8.4, -7.8, BASE, BASE + 0.78, 'filecab');
    var globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), MAT.bedBlue); globe.position.set(9.3, BASE + 1.12, -8.1); globe.castShadow = true; g.add(globe);
    bb(g, 9.27, 9.33, BASE + 0.78, BASE + 0.94, -8.13, -8.07, MAT.woodD, false);

    // ---------- 室内点光源（只开 5 盏，控制性能）----------
    function pt(x, y, z, color, intensity, dist) { var l = new THREE.PointLight(color, intensity, dist, 1.7); l.position.set(x, y, z); g.add(l); return l; }
    pt(-4.6, 2.5, 0.6, 0xffdfae, 0.8, 14);      // 客厅
    pt(9.5, 2.5, -5.0, 0xffe8c4, 0.6, 12);      // 厨房
    pt(-10.0, 2.4, 6.0, 0xffe2b8, 0.5, 9);      // 方佳房
    pt(-5.6, 6.2, 6.0, 0xffe8c4, 0.75, 18);      // 小方 & 方琪房
    pt(0.0, 6.5, 0.3, 0xffe8c4, 0.6, 13);      // 二楼走廊

    // ================= 17 号 · 细节加密 / 挑高层次 =================
    var trim = MAT.wallTrim, woodD = MAT.woodD, wl = MAT.wall1;
    // —— 1F 护墙板（墙裙）+ 内隔墙踢脚线 ——
    function wainZ(z, x0, x1) { bb(g, x0, x1, 0.18, 1.05, z - 0.035, z + 0.035, trim, false); }
    function wainX(x, z0, z1) { bb(g, x - 0.035, x + 0.035, 0.18, 1.05, z0, z1, trim, false); }
    wainZ(-9.72, -14.75, 14.75); wainZ(9.72, -14.75, 14.75); wainX(14.72, -9.75, 9.75); wainX(-14.72, -9.75, 9.75);
    wainX(-2.5, -9.75, -3.6); wainX(2.5, -9.75, -2.5); wainZ(-3.6, -14.75, -2.5);
    wainX(-4.5, 0.52, 9.75); wainZ(5.5, -4.5, 6.0); wainX(3.0, 5.5, 9.75); wainX(6.0, 5.5, 9.75);
    function baseZ(z, x0, x1) { bb(g, x0, x1, 0.03, 0.14, z - 0.04, z + 0.04, woodD, false); }
    function baseX(x, z0, z1) { bb(g, x - 0.04, x + 0.04, 0.03, 0.14, z0, z1, woodD, false); }
    baseX(-2.5, -9.75, -3.6); baseX(2.5, -9.75, -2.5); baseZ(-3.6, -14.75, -2.5);
    baseX(-4.5, 0.52, 9.75); baseZ(5.5, -4.5, 6.0); baseX(3.0, 5.5, 9.75); baseX(6.0, 5.5, 9.75);
    // —— 客厅 / 餐厅上空暴露木梁（木屋架层次）——
    [-2.0, 0.6, 3.2].forEach(function (bz) { bb(g, -8.6, -0.4, 2.76, 2.94, bz - 0.1, bz + 0.1, woodD, false); });
    [0.2, 2.1].forEach(function (bz) { bb(g, 8.6, 13.4, 2.76, 2.94, bz - 0.1, bz + 0.1, woodD, false); });
    // —— 玄关：换鞋凳 / 雨伞架 / 挂钩 ——
    bb(g, -1.6, 0.5, 0, 0.42, -7.8, -7.15, MAT.woodL); c1(-1.6, 0.5, -7.8, -7.15, 0, 0.44, 'bench');
    bb(g, -1.55, 0.45, 0.42, 0.5, -7.75, -7.2, MAT.bedCream, false);
    var umb = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.5, 10), MAT.dark); umb.position.set(-1.9, 0.25, -6.85); g.add(umb);
    [-0.05, 0.03, 0.09].forEach(function (ux) { bb(g, -1.9 + ux - 0.015, -1.9 + ux + 0.015, 0.3, 1.15, -6.87, -6.83, MAT.bedBlue, false); });
    [-8.4, -7.8, -7.2].forEach(function (hz) { bb(g, 2.44, 2.5, 1.45, 1.6, hz - 0.05, hz + 0.05, MAT.steel, false); });
    // —— 厨房：挂杆锅具 / 刀架 / 罐罐 / 冰箱贴 ——
    bb(g, 7.6, 9.4, 1.5, 1.56, -9.34, -9.28, MAT.steel, false);
    [[8.0, 0x888888], [8.7, 0xd86a4a], [9.2, 0x5a8ec4]].forEach(function (p) {
      var pp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.16, 10), std(p[1], 0.4)); pp.position.set(p[0], 1.28, -9.3); g.add(pp);
      bb(g, p[0] - 0.015, p[0] + 0.015, 1.44, 1.5, -9.32, -9.28, MAT.steel, false);
    });
    bb(g, 3.9, 4.5, 0.965, 1.16, -9.55, -9.2, MAT.woodL, false);                 // 砧板
    bb(g, 3.5, 3.9, 0.965, 1.2, -9.55, -9.2, MAT.steel, false);                  // 刀架
    for (var kk = 0; kk < 4; kk++) { var jc = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8), [MAT.bedBlue, MAT.bedPink, MAT.bedGreen, MAT.bedCream][kk]); jc.position.set(11.2 + kk * 0.24, 1.07, -9.35); g.add(jc); }
    [[13.95, 0xf07a8a], [14.2, 0x5a8ec4], [14.42, 0xe8c05a], [14.05, 0x6aaa7a], [14.3, 0x9a7ac4]].forEach(function (m) { bb(g, m[0] - 0.05, m[0] + 0.05, 1.0, 1.35, -8.715, -8.69, std(m[1], 0.6), false); });
    // —— 餐桌：杯碟 / 盆栽绿植 / 果盘 ——
    [[10.3, 0.6], [11.9, 1.5]].forEach(function (cp) { var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.12, 10), MAT.white); cup.position.set(cp[0], 0.86, cp[1]); g.add(cup); });
    pottedPlant(g, 11.25, 0.88, 0.5, 0.78);
    // —— 窗帘：后院移门（布帘 + 纱帘）——
    bb(g, 8.55, 9.15, 0.15, 2.62, 9.45, 9.55, MAT.bedCream, false);
    bb(g, 12.65, 13.25, 0.15, 2.62, 9.45, 9.55, MAT.bedCream, false);
    bb(g, 8.6, 13.2, 0.18, 2.55, 9.5, 9.54, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.8 }), false);
    // —— 楼梯：起步大柱 / 扶手立柱补全 ——
    bb(g, -13.55, -13.4, 0, 1.05, -2.75, -2.6, woodD);
    bb(g, -9.55, -9.4, 3.3, 4.3, 1.15, 1.3, woodD);
    // —— 2F 走廊护墙板 / 踢脚线 / 横梁 ——
    function wain2Z(z, x0, x1) { bb(g, x0, x1, BASE + 0.16, BASE + 0.95, z - 0.035, z + 0.035, MAT.wallTrim, false); }
    wain2Z(-1.0, -9.0, 8.0); wain2Z(2.25, -9.4, 8.0);
    [-6.0, -1.5, 3.0, 6.8].forEach(function (bz) { bb(g, -8.8, 7.8, F2 - 0.28, F2 - 0.14, bz - 0.09, bz + 0.09, woodD, false); });
    // —— 小方&方琪房：南窗窗帘 + 墙面小书架 + 摆件 ——
    bb(g, -7.95, -7.5, BASE + 0.2, RCY - 0.2, 9.55, 9.65, MAT.bedCream, false);
    bb(g, -3.5, -3.05, BASE + 0.2, RCY - 0.2, 9.55, 9.65, MAT.bedCream, false);
    bb(g, RX0 + 0.14, RX0 + 0.62, BASE + 1.5, BASE + 1.56, 5.9, 6.45, woodD, false);
    for (var rb3 = 0; rb3 < 6; rb3++) bb(g, RX0 + 0.18 + rb3 * 0.07, RX0 + 0.18 + rb3 * 0.07 + 0.05, BASE + 1.56, BASE + 1.82, 6.0, 6.38, std(bcols[rb3 % 6], 0.85), false);
    pottedPlant(g, -4.6, 3.1, 0.4, BASE);

    remapHouseGroup(g, HMAP17, 4.5 / 3.3, 'h17');
    return g;
  }

  // =====================================================================
  //                           方 方 家  18 号
  // =====================================================================
  // =====================================================================
  //                           方 方 家  18 号（冷色调重排）
  // =====================================================================
  function buildHouse18(G) {
    initInteriorMats();
    var T = buildTex();
    var hx = H.ffx, ZC = H.ZC, FH = 3.3, F2 = 6.15;
    var bcols = BCOLS;
    var g = new THREE.Group(); g.position.set(hx, 0, ZC); g.name = 'home18'; G.add(g);
    function cbf(x0, x1, y0, y1, z0, z1, tag) { XF.world.addBox(hx + (x0 + x1) / 2, ZC + (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1, tag || 'h18'); }
    function c1(x0, x1, z0, z1, y0, y1, tag) { cbf(x0, x1, y0, y1, z0, z1, tag); }

    // ---------- 冷色调材质 ----------
    var extWall = new THREE.MeshStandardMaterial({ color: 0x93a5b1, roughness: 0.88, emissive: 0x33404a, emissiveIntensity: 0.18 });
    var extTrim = std(0x7e909c, 0.8);
    var roofMat = new THREE.MeshStandardMaterial({ map: T.roof, color: 0x3d5566, roughness: 0.85, emissive: 0x101c24, emissiveIntensity: 0.16 });
    roofMat.userData.pbrRole = 'rock'; roofMat.userData.pbrTint = 0x5f7f9a; roofMat.userData.pbrRepeat = [8, 4];
    var roofDark = new THREE.MeshStandardMaterial({ map: T.roof, color: 0x2c3f4c, roughness: 0.88 });
    var gableMat = new THREE.MeshStandardMaterial({ color: 0x8b9ca8, roughness: 0.9, emissive: 0x2c363c, emissiveIntensity: 0.12 });
    var baseMat = std(0x6f787e, 0.92);
    var wC = emat(0x47525a, 0.93, 0x131a20, 0.24);        // 炭灰墙
    var wB = emat(0x5f7688, 0.92, 0x172834, 0.22);        // 雾蓝墙
    var wD = std(0x4a3527, 0.78);                          // 深胡桃
    var wDD = std(0x37271c, 0.8);
    var metal = std(0x9aa4ab, 0.35, 0.7);
    var lampC = new THREE.MeshStandardMaterial({ color: 0xe8f2ff, roughness: 0.4, emissive: 0xcfe4ff, emissiveIntensity: 1.2 });
    var cabC = std(0x5c4636, 0.72);
    var counterC = emat(0xd9dee2, 0.45, 0x3c4248, 0.1);
    var sofaC = emat(0x54687a, 0.95, 0x1a2630, 0.14);
    var bedC = emat(0x6e8899, 0.92, 0x1c2e3a, 0.14);
    var bedC2 = emat(0x8a99a6, 0.92, 0x28343c, 0.14);
    var rugC = emat(0x3d4c58, 0.98, 0x1a2228, 0.13);
    var rugC2 = emat(0x516371, 0.98, 0x1e2830, 0.13);
    var darkC = emat(0x262b31, 0.5, 0x0a0c0e, 0.1);
    var screenC = new THREE.MeshBasicMaterial({ color: 0x2f6f96, toneMapped: false });
    var ft = T.floor2.clone(); ft.needsUpdate = true; ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(5, 4);
    var floorC = new THREE.MeshStandardMaterial({ map: ft, color: 0x8a7460, roughness: 0.62, emissive: 0x2a2118, emissiveIntensity: 0.16 });
    function floorPlane(x0, x1, z0, z1, y, mat) { var pl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat); pl.rotation.x = -Math.PI / 2; pl.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); pl.receiveShadow = true; g.add(pl); return pl; }

    // ---------- 地坪 / 地面 ----------
    bb(g, -13, 13, -0.3, 0.0, -10, 10, baseMat, false, true);
    floorPlane(-12.75, 12.75, -9.75, 9.75, 0.03, floorC);
    tileFloor(g, -2.45, 2.45, -9.72, -3.6, 0.034);        // 玄关
    tileFloor(g, 2.58, 12.72, -9.72, -2.0, 0.034);         // 厨房

    // ---------- 1F 外墙 ----------
    wallRun(g, true, -10.0, -13.25, 13.25, 0, FH, 0.5, [
      { a0: -0.95, a1: 0.95, b0: 0, b1: 2.78 },
      { a0: -12.0, a1: -8.6, b0: 0, b1: 2.55 },
      { a0: 4.6, a1: 8.6, b0: 1.1, b1: 2.45 }
    ], extWall, cbf, 'h18_ext');
    wallRun(g, true, 10.0, -13.25, 13.25, 0, FH, 0.5, [
      { a0: 7.4, a1: 12.0, b0: 0, b1: 2.5 },
      { a0: -10.5, a1: -7.0, b0: 1.1, b1: 2.45 },
      { a0: -2.0, a1: 1.0, b0: 1.1, b1: 2.45 },
      { a0: 3.4, a1: 4.6, b0: 1.6, b1: 2.35 }
    ], extWall, cbf, 'h18_ext');
    wallRun(g, false, 13.0, -10.25, 10.25, 0, FH, 0.5, [
      { a0: -8.0, a1: -5.2, b0: 1.2, b1: 2.45 },
      { a0: 0.5, a1: 4.0, b0: 1.0, b1: 2.45 }
    ], extWall, cbf, 'h18_ext');
    wallRun(g, false, -13.0, -10.25, 10.25, 0, FH, 0.5, [
      { a0: 3.0, a1: 7.0, b0: 1.1, b1: 2.45 }
    ], extWall, cbf, 'h18_ext');
    fillWindow(g, true, -10.0, 4.6, 8.6, 1.1, 2.45, true);
    fillWindow(g, true, 10.0, -10.5, -7.0, 1.1, 2.45, false);
    fillWindow(g, true, 10.0, -2.0, 1.0, 1.1, 2.45, false);
    fillWindow(g, true, 10.0, 3.4, 4.6, 1.6, 2.35, true);
    fillWindow(g, false, 13.0, -8.0, -5.2, 1.2, 2.45, true);
    fillWindow(g, false, 13.0, 0.5, 4.0, 1.0, 2.45, false);
    fillWindow(g, false, -13.0, 3.0, 7.0, 1.1, 2.45, false);
    // R44：方方家后院玻璃移门（两扇对开，E 键开关）
    bb(g, 7.32, 12.08, 2.46, 2.58, 9.88, 10.08, std(0x3a464e, 0.55), false);
    H._addSlideDoor(g, { id: 'h18_back', name: '后门', y0: 0.03, h: 2.42, z: 9.96, col: [7.4, 12.0, 9.86, 10.08], r: 2.2, panels: [
      { x: 7.42, w: 2.28, z: 9.99, dx: -2.28 }, { x: 9.72, w: 2.26, z: 9.93, dx: 2.26 }
    ] });

    // ---------- 2F 外墙 / 屋顶 ----------
    wallRun(g, true, -10.0, -13.25, 13.25, FH, F2, 0.5, [
      { a0: -11.98, a1: -10.62, b0: 4.17, b1: 5.53 }, { a0: -6.8, a1: -4.4, b0: 4.105, b1: 5.695 },
      { a0: -0.1, a1: 2.5, b0: 3.98, b1: 5.62 }, { a0: 6.0, a1: 8.4, b0: 3.98, b1: 5.62 }
    ], extWall, cbf, 'h18_ext2');
    wallRun(g, true, 10.0, -13.25, 13.25, FH, F2, 0.5, [
      { a0: -9.6, a1: -6.8, b0: 4.02, b1: 5.78 }, { a0: -0.1, a1: 2.5, b0: 4.02, b1: 5.78 }, { a0: 8.4, a1: 10.8, b0: 4.02, b1: 5.78 }
    ], extWall, cbf, 'h18_ext2');
    wallRun(g, false, 13.0, -10.25, 10.25, FH, F2, 0.5, [
      { a0: -0.5, a1: 1.3, b0: 3.995, b1: 5.705 }, { a0: 4.3, a1: 6.1, b0: 3.995, b1: 5.705 }
    ], extWall, cbf, 'h18_ext2');
    wallRun(g, false, -13.0, -10.25, 10.25, FH, F2, 0.5, [
      { a0: 2.8, a1: 5.2, b0: 4.045, b1: 5.755 }
    ], extWall, cbf, 'h18_ext2');
    trimRing(g, -13.45, 13.45, -10.45, 10.45, FH - 0.1, FH + 0.14, extTrim, 0.6);
    decoWin(g, 'n', -10.25, -11.3, 4.85, 1.3, 1.2, false, GMWIN, GMWIN_LIT);
    decoWin(g, 'n', -10.25, -5.6, 4.9, 2.4, 1.45, true, GMWIN, GMWIN_LIT);
    decoWin(g, 'n', -10.25, 1.2, 4.8, 2.6, 1.5, true, GMWIN, GMWIN_LIT);
    decoWin(g, 'n', -10.25, 7.2, 4.8, 2.4, 1.5, false, GMWIN, GMWIN_LIT);
    decoWin(g, 's', 10.25, -8.2, 4.9, 2.8, 1.6, true, GMWIN, GMWIN_LIT);
    decoWin(g, 's', 10.25, 1.2, 4.9, 2.6, 1.6, true, GMWIN, GMWIN_LIT);
    decoWin(g, 's', 10.25, 9.6, 4.9, 2.4, 1.6, false, GMWIN, GMWIN_LIT);
    decoWin(g, 'e', 13.25, 0.4, 4.85, 1.8, 1.55, true, GMWIN, GMWIN_LIT);
    decoWin(g, 'e', 13.25, 5.2, 4.85, 1.8, 1.55, false, GMWIN, GMWIN_LIT);
    decoWin(g, 'w', -13.25, 4.0, 4.9, 2.4, 1.55, true, GMWIN, GMWIN_LIT);
    trimRing(g, -13.4, 13.4, -10.4, 10.4, F2, F2 + 0.14, extTrim, 0.58);
    buildRoof(g, 26, 20, F2 + 0.12, 2.9, roofMat, roofDark, gableMat, 1.0);
    bb(g, -13.25, 13.25, F2 - 0.06, F2 + 0.02, -10.25, 10.25, MAT.ceil, false, true);

    // ---------- 2F 楼板（楼梯洞 x[-12.1,-8.1] z[-1.4,1.3]）----------
    var slabMats = [MAT.ceil, MAT.ceil, floorC, MAT.ceil, MAT.ceil, MAT.ceil];
    function slab(x0, x1, z0, z1) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.3, z1 - z0), slabMats);
      m.position.set((x0 + x1) / 2, 3.15, (z0 + z1) / 2); m.receiveShadow = true; g.add(m); m.userData.ymFlat = true;
      cbf(x0, x1, 3.0, 3.3, z0, z1, 'h18_floor2');
    }
    slab(-13, 13, -10, -1.4); slab(-13, 13, 1.3, 10); slab(-8.1, 13, -1.4, 1.3); slab(-13, -12.1, -1.4, 1.3);
    woodFloor2(g, -12.1, 10.0, -1.0, 1.6);
    woodFloor2(g, -12.75, 0.0, 1.6, 9.75);
    woodFloor2(g, 0.0, 12.75, 1.6, 9.75);
    woodFloor2(g, -12.75, -0.5, -9.75, -1.0);
    woodFloor2(g, -0.5, 12.75, -9.75, -1.0);

    // ---------- 楼梯（西翼，14 级，z -2.8 → 1.2）----------
    var STEP_N = 14, RUN = 4.0 / STEP_N, RISE = FH / STEP_N;
    for (var si = 0; si < STEP_N; si++) {
      var top = (si + 1) * RISE, z0 = -2.8 + si * RUN, z1 = z0 + RUN + 0.04;
      bb(g, -12.0, -8.2, top - 0.15, top, z0, z1, wD, true, true).userData.ymStair = true;
      cbf(-12.0, -8.2, top - 0.15, top, z0, z1, 'h18_stair');
    }
    var slope = Math.atan2(FH, 4.0);
    var sb18 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 5.3), wDD); sb18.position.set(-8.18, 1.62, -0.82); sb18.rotation.x = -slope; sb18.userData.ymStair = true; g.add(sb18);
    var rail18 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 5.3), metal); rail18.position.set(-8.13, 2.64, -0.82); rail18.rotation.x = -slope; rail18.userData.ymStair = true; g.add(rail18);
    for (var bi = 0; bi < STEP_N; bi += 2) { var bz = -2.8 + (bi + 0.5) * RUN, bt = (bi + 1) * RISE; bb(g, -8.2, -8.14, bt, bt + 0.98, bz - 0.03, bz + 0.03, metal, false).userData.ymStair = true; }
    // R26 修正：2F 走廊东侧护栏只保留北段（至 z=0.28），楼梯顶口 z 0.3..1.3 留 1m 出口接走廊；
    // 南侧顶层踏步与 z≥1.3 的 2F 楼板齐平，不再设护栏挡路。
    bb(g, -8.12, -8.02, 3.3, 4.3, -1.4, 0.28, wDD); cbf(-8.2, -8.0, 3.3, 4.35, -1.42, 0.3, 'h18_rail');
    bb(g, -8.18, -7.98, 3.3, 4.5, 0.18, 0.36, wDD);

    // ---------- 1F 内墙 ----------
    var w1 = wC;
    // 玄关 / 厨房隔墙（x=2.5，大开口）
    wallRun(g, false, 2.5, -9.75, -2.5, 0, 3.0, 0.24, [{ a0: -7.0, a1: -4.6, b0: 0, b1: 2.35 }], w1, cbf, 'h18_iw');
    // 玄关 / 楼梯车库门厅隔墙（x=-2.5，门洞 -7.4..-6.0）
    wallRun(g, false, -2.5, -9.75, -3.6, 0, 3.0, 0.24, [{ a0: -7.4, a1: -6.0, b0: 0, b1: 2.25 }], w1, cbf, 'h18_iw');
    // R26 修正：车库缩到 x[-12.75,-8.0] z[-9.75,-4.2]，把 z[-4.2,-2.8] 让给楼梯口落地区，
    // 玩家从客厅西行到楼梯口，正对楼梯起步；楼梯底下（南墙 z=-4.2）的小门通进车库。
    // 车库东墙（x=-8.0，z -9.75..-4.2，实墙）
    wallRun(g, false, -8.0, -9.75, -4.2, 0, 3.0, 0.24, [], w1, cbf, 'h18_iw');
    // 车库南墙（z=-4.2，x -12.75..-8.0；门洞 -11.9..-10.7 = 楼梯底下通往车库的小门）
    wallRun(g, true, -4.2, -12.75, -8.0, 0, 3.0, 0.24, [{ a0: -11.9, a1: -10.7, b0: 0, b1: 2.25 }], w1, cbf, 'h18_iw');
    // 客厅西墙（x=-8.0，z -2.8..9.75，实墙——楼梯从北端 z[-4.2,-2.8] 的楼梯口上，不从客厅穿墙）
    wallRun(g, false, -8.0, -2.8, 9.75, 0, 3.0, 0.24, [], w1, cbf, 'h18_iw');
    // 厕所隔墙（z=7.5 / x=2.4）
    wallRun(g, true, 7.5, -0.8, 2.4, 0, 3.0, 0.24, [{ a0: 0.2, a1: 1.4, b0: 0, b1: 2.25 }], w1, cbf, 'h18_iw');
    wallRun(g, false, 2.4, 7.5, 9.75, 0, 3.0, 0.24, [], w1, cbf, 'h18_iw');
    wallRun(g, false, -0.8, 7.5, 9.75, 0, 3.0, 0.24, [], w1, cbf, 'h18_iw');
    // 踢脚线（深胡桃）
    function baseZ18(z, x0, x1) { bb(g, x0, x1, 0.03, 0.14, z - 0.04, z + 0.04, wDD, false); }
    function baseX18(x, z0, z1) { bb(g, x - 0.04, x + 0.04, 0.03, 0.14, z0, z1, wDD, false); }
    baseZ18(-4.2, -12.75, -11.95); baseZ18(-4.2, -10.65, -8.0);           // R61：楼梯底小门门洞截断
    baseZ18(7.5, -0.8, 0.15); baseZ18(7.5, 1.45, 2.4);                     // R61：厕所门洞截断
    baseX18(2.5, -9.75, -2.5); baseX18(-2.5, -9.75, -3.6); baseX18(-8.0, -9.75, -4.2); baseX18(-8.0, -2.8, 9.75);
    baseX18(2.4, 7.5, 9.75);

    // 门洞木框 / 深色门套
    function frX(z, a0, a1, y1, t) { bb(g, a0 - 0.09, a0 + 0.03, 0, y1 + 0.09, z - t, z + t, wDD, false); bb(g, a1 - 0.03, a1 + 0.09, 0, y1 + 0.09, z - t, z + t, wDD, false); } // R36：去掉门顶横梁
    frX(-10.0, -0.95, 0.95, 2.5, 0.4); frX(-10.0, -12.0, -8.6, 2.55, 0.4); frX(10.0, 7.4, 12.0, 2.5, 0.4); frX(7.5, 0.2, 1.4, 2.25, 0.22);
    frX(-4.2, -11.9, -10.7, 2.25, 0.22);   // 楼梯底下 · 车库小门门套
    // 车库小门（半开，深灰蓝门扇）+ 门牌
    (function () {
      var dleaf = bb(g, -11.92, -11.85, 0, 2.18, -4.28, -3.42, std(0x4a5a64, 0.55));
      dleaf.position.set(-11.88, 1.09, -3.85); dleaf.rotation.y = 0.95;
    })();

    // ---------- 门廊 / 门牌 ----------
    bb(g, -2.4, 2.4, 3.25, 3.42, -12.4, -10.2, roofDark);
    bb(g, -2.1, -1.9, 0, 3.25, -12.15, -11.95, wDD); bb(g, 1.9, 2.1, 0, 3.25, -12.15, -11.95, wDD);
    bb(g, -1.8, 1.8, 0, 0.14, -11.5, -10.25, baseMat); bb(g, -1.3, 1.3, 0, 0.07, -12.1, -11.5, baseMat);
    // R44：方方家入户门也改成 E 键可开关门扇
    H._addDoor(g, { id: 'h18_front', name: '大门', lx: 0.93, lz: -10.0, y0: 0, w: 1.86, h: 2.40, rotC: Math.PI, rotO: Math.PI + 1.62, col: [-0.95, 0.95, -10.14, -9.86], r: 2.2 });
    bb(g, 1.3, 1.42, 2.15, 2.5, -10.33, -10.25, lampC, false);
    signPlane(g, '栖霞 18', 1.25, 0.42, -1.5, 2.1, -10.27, Math.PI, { w: 256, h: 96, bg: '#33475a', fg: '#ffffff', size: 56 });
    bb(g, -12.0, -8.6, 2.58, 2.86, -10.42, -10.08, std(0x9aa2a8, 0.6));

    // ======================= 1F 家具 =======================
    // —— 玄关 ——
    bb(g, -2.36, -1.95, 0, 1.0, -8.6, -6.8, cabC); cbf(-2.38, -1.95, 0, 1.0, -8.62, -6.78, 'shoecab');
    bb(g, 2.0, 2.38, 0, 0.82, -8.8, -7.4, wD); cbf(1.98, 2.4, 0, 0.82, -8.82, -7.38, 'console');
    pottedPlant(g, 2.15, -8.55, 0.42, 0.82);
    bb(g, -1.7, 1.7, 0.03, 0.05, -9.6, -8.6, rugC, false);
    // —— 车库（楼梯底下小门进入；R26 修正后车库范围 z -9.75..-4.2）——
    buildCar(g, -10.4, -6.9, Math.PI, [0.24, 0.5, 0.78], [0.16, 0.24, 0.34]);
    cbf(-12.2, -8.6, 0, 2.0, -8.8, -5.0, 'car18');
    bb(g, -12.7, -12.1, 0, 1.9, -9.6, -4.5, wDD);                                   // 工具架
    bb(g, -12.68, -12.12, 0.9, 0.98, -9.5, -4.6, wD, false);
    for (var gb18 = 0; gb18 < 5; gb18++) bb(g, -12.62, -12.18, 0.2, 0.5, -9.2 + gb18 * 0.9, -8.95 + gb18 * 0.9, [metal, darkC, bedC, sofaC, metal][gb18], false);
    bb(g, -12.2, -8.8, 2.6, 2.86, -10.42, -10.08, std(0x8b9298, 0.6));
    bb(g, -11.6, -9.2, 2.5, 2.62, -9.6, -9.2, lampC, false);
    // —— 厨房（东翼）——
    bb(g, 3.0, 12.4, 0, 0.9, -9.72, -9.05, cabC); cbf(3.0, 12.4, 0, 0.9, -9.75, -9.02, 'kitchen');
    bb(g, 2.96, 12.46, 0.9, 0.965, -9.76, -9.0, counterC);
    bb(g, 4.8, 6.2, 0.955, 0.975, -9.6, -9.12, metal, false); bb(g, 5.45, 5.52, 0.96, 1.22, -9.42, -9.35, metal, false);
    bb(g, 7.4, 8.9, 0.96, 0.985, -9.62, -9.1, darkC, false);
    var pot18a = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.14, 12), metal); pot18a.position.set(7.9, 1.06, -9.36); g.add(pot18a);
    var pot18b = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.1, 12), std(0x8a4a3a, 0.4)); pot18b.position.set(8.6, 1.04, -9.36); g.add(pot18b);
    bb(g, 3.4, 6.6, 1.62, 2.3, -9.72, -9.36, wD);
    bb(g, 11.98, 12.72, 0, 1.95, -9.72, -8.78, emat(0xe6ecf0, 0.35, 0x566068, 0.14)); cbf(11.96, 12.74, 0, 1.95, -9.74, -8.76, 'fridge');
    bb(g, 11.94, 12.02, 0.9, 1.6, -9.25, -9.15, metal, false);
    // 中岛 + 高脚凳
    bb(g, 6.6, 9.4, 0, 0.9, -6.4, -5.2, cabC); cbf(6.6, 9.4, 0, 0.92, -6.4, -5.2, 'island');
    bb(g, 6.45, 9.55, 0.9, 0.96, -6.52, -5.08, counterC);
    pendant(g, 8.0, 2.08, -5.8, 0.9, 0.26, lampC);
    [7.0, 7.9, 8.8].forEach(function (sx) {
      bb(g, sx - 0.04, sx + 0.04, 0, 0.58, -4.9, -4.82, darkC, false);
      var st = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.08, 12), wD); st.position.set(sx, 0.62, -4.86); g.add(st);
    });
    // —— 餐桌（绿植盆栽居中）——
    bb(g, 8.6, 11.8, 0.72, 0.78, 0.6, 2.05, wD); cbf(8.6, 11.8, 0, 0.8, 0.6, 2.05, 'dtable');
    [[8.85, 0.8], [11.55, 0.8], [8.85, 1.85], [11.55, 1.85]].forEach(function (p) { bb(g, p[0] - 0.06, p[0] + 0.06, 0, 0.72, p[1] - 0.06, p[1] + 0.06, wDD); });
    [9.15, 10.2, 11.25].forEach(function (cx2) { chair(g, cx2, 0.1, 0, wD); chair(g, cx2, 2.55, Math.PI, wD); });
    pottedPlant(g, 10.2, 1.32, 0.62, 0.78);
    // 考据：小方趣生活1 第3章 · 冰镇橙色汽水罐×2（水珠感）+ 翻车菜四件套：糊粥碗/软塌青菜盘/深酱鸡块盘/蕨菜根丝碟
    (function () {
      // 冰镇汽水罐（橙色罐身 + 白色水珠点）
      [[9.2, 1.0], [11.2, 1.5]].forEach(function (sp) {
        var can = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.13, 10), std(0xe88a3a, 0.4, 0.2)); can.position.set(sp[0], 0.85, sp[1]); g.add(can);
        var lid = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 10), metal); lid.position.set(sp[0], 0.92, sp[1]); g.add(lid);
        [[-0.02, 0.03], [0.02, -0.02], [0, -0.045]].forEach(function (w) { var wd = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), MAT.white); wd.position.set(sp[0] + w[0], 0.86, sp[1] + w[1]); g.add(wd); });
      });
      // 翻车菜四件套（低模 + 顶点色）
      // 糊粥碗：白碗 + 米黄粥面
      bb(g, 9.7, 10.3, 0.78, 0.86, 1.5, 2.0, MAT.white, false);
      bb(g, 9.8, 10.2, 0.86, 0.88, 1.6, 1.9, std(0xe8d8a8, 0.95), false);
      // 软塌油亮青菜盘：盘 + 软塌绿菜叶
      bb(g, 10.7, 11.3, 0.78, 0.84, 0.8, 1.3, MAT.white, false);
      [[10.85, 0.95], [11.05, 1.1], [10.9, 1.15]].forEach(function (lv) { var lf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), MAT.bedGreen); lf.scale.set(1.3, 0.5, 1); lf.position.set(lv[0], 0.87, lv[1]); g.add(lf); });
      // 深酱鸡块盘：盘 + 深棕酱块
      bb(g, 9.0, 9.6, 0.78, 0.84, 0.7, 1.2, MAT.white, false);
      [[9.15, 0.85], [9.4, 0.95], [9.2, 1.05]].forEach(function (ck) { bb(g, ck[0] - 0.07, ck[0] + 0.07, 0.84, 0.94, ck[1] - 0.07, ck[1] + 0.07, std(0x5a3420, 0.6), false); });
      // 蕨菜根丝碟：浅碟 + 褐绿细丝
      bb(g, 11.4, 11.9, 0.78, 0.83, 1.5, 1.95, MAT.white, false);
      for (var fr = 0; fr < 6; fr++) bb(g, 11.45 + fr * 0.07, 11.49 + fr * 0.07, 0.83, 0.86, 1.55, 1.9, std(fr % 2 ? 0x7a8a5a : 0x8a6a4a, 0.9), false);
    })();
    pendant(g, 10.2, 2.06, 1.32, 0.9, 0.3, lampC);
    bb(g, 8.0, 12.6, 0.03, 0.05, -0.3, 2.9, rugC2, false);
    // —— 客厅：巨幕 + 远沙发 ——
    bb(g, -7.2, 1.2, 0.03, 0.055, 1.8, 5.4, rugC, false);
    bb(g, -4.6, -1.0, 0, 0.5, -3.5, -3.02, wD); cbf(-4.6, -1.0, 0, 0.5, -3.5, -3.0, 'tvstand');
    bb(g, -4.8, -0.8, 0.95, 2.5, -3.64, -3.56, darkC);                        // 巨幕 3.2m 宽（R26：东移 1.8m 让出楼梯口视线，屏幕朝南正对沙发）
    bb(g, -4.65, -0.95, 1.05, 2.4, -3.56, -3.52, screenC, false);
    bb(g, -4.4, -1.2, 0.5, 0.95, -3.5, -3.0, metal, false);
    // 沙发（退到南侧对面墙边；R26：东移 1.3m 正对巨幕）
    bb(g, -5.4, -1.3, 0, 0.44, 8.2, 9.3, sofaC); cbf(-5.65, -1.05, 0, 0.9, 8.15, 9.35, 'sofa');
    bb(g, -5.4, -1.3, 0.44, 0.95, 9.1, 9.45, sofaC);
    bb(g, -5.68, -5.38, 0, 0.68, 8.2, 9.35, sofaC); bb(g, -1.32, -1.02, 0, 0.68, 8.2, 9.35, sofaC);
    bb(g, -5.0, -4.2, 0.46, 0.72, 8.5, 8.9, bedC2, false); bb(g, -3.1, -2.3, 0.46, 0.72, 8.5, 8.9, rugC2, false);
    // 茶几 + 绿植过渡
    bb(g, -4.0, -2.2, 0.38, 0.44, 3.0, 4.0, wD); cbf(-4.0, -2.2, 0, 0.46, 3.0, 4.0, 'coffee');
    bb(g, -3.5, -2.7, 0.44, 0.5, 3.3, 3.7, counterC, false);
    pottedPlant(g, -7.3, 1.6, 0.85, 0); pottedPlant(g, 1.0, 5.0, 0.8, 0);
    // 考据：小方趣生活1 第3章 · 巨幕两侧立式音箱与游戏手柄、抽象挂画、整墙书架、角落大叶绿植、磨砂玻璃厨房门
    (function () {
      // 立式音箱（巨幕左右）
      [[-5.05, -3.4], [-0.55, -3.4]].forEach(function (sp) {
        bb(g, sp[0] - 0.16, sp[0] + 0.16, 0, 1.25, sp[1] - 0.14, sp[1] + 0.14, darkC);
        var cone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12), MAT.dark); cone.rotation.x = Math.PI / 2; cone.position.set(sp[0], 0.85, sp[1] + 0.15); g.add(cone);
      });
      // 电视柜上的游戏手柄
      bb(g, -3.9, -3.3, 0.5, 0.6, -3.35, -3.05, darkC, false);
      bb(g, -3.82, -3.38, 0.6, 0.66, -3.3, -3.1, metal, false);
      // 西墙整墙书架（技术书/小说/画册彩色书脊）
      bb(g, -7.9, -7.35, 0, 2.0, 2.6, 6.6, wDD);
      for (var sb18 = 0; sb18 < 36; sb18++) {
        var sx = -7.84 + (sb18 % 12) * 0.09, sy = 0.3 + Math.floor(sb18 / 12) * 0.62;
        bb(g, sx, sx + 0.07, sy, sy + 0.32 + (sb18 % 3) * 0.06, 2.75 + Math.floor(sb18 / 12) * 1.85, 2.9, std(bcols[(sb18 * 3) % 6], 0.85), false);
      }
      // 抽象挂画 2 幅（北墙巨幕两侧）
      [[-6.6, 0x5f7688, 0x9aa8b8], [1.3, 0x8a6a9a, 0xc9b8d0]].forEach(function (p) {
        bb(g, p[0] - 0.5, p[0] + 0.5, 1.2, 2.1, -3.48, -3.44, MAT.frame, false);
        bb(g, p[0] - 0.4, p[0] + 0.4, 1.3, 2.0, -3.43, -3.41, std(p[1], 0.9), false);
        bb(g, p[0] - 0.2, p[0] + 0.1, 1.5, 1.8, -3.4, -3.38, std(p[2], 0.9), false);
      });
      // R67：原「东南角」绿植误放在 (1.7,9.0)，正堵在 1F 南向推拉门前挡住室外视野；
      // 移到真正的东南角 (11.6,9.0) 并缩小，门口视线彻底通透
      pottedPlant(g, 11.6, 9.0, 0.72, 0);
      // 磨砂玻璃厨房门（餐厅大开口两扇半透推拉门扇）
      var frost = new THREE.MeshStandardMaterial({ color: 0xd8e2e8, transparent: true, opacity: 0.5, roughness: 0.6, metalness: 0.05 });
      bb(g, 2.42, 2.5, 0.05, 2.35, -6.9, -5.8, frost, false);
      bb(g, 2.5, 2.58, 0.05, 2.35, -5.6, -4.7, frost, false);
    })();
    // —— 1F 厕所 ——
    bb(g, 1.9, 2.4, 0.42, 0.98, 8.3, 8.9, MAT.white); bb(g, 1.75, 2.35, 0, 0.42, 8.2, 8.85, MAT.white); cbf(1.7, 2.4, 0, 0.98, 8.15, 8.92, 'toilet18');
    bb(g, -0.6, 0.9, 0, 0.8, 9.1, 9.7, cabC); bb(g, -0.65, 0.95, 0.8, 0.86, 9.05, 9.74, counterC);
    bb(g, -0.2, 0.5, 0.86, 0.98, 9.2, 9.6, metal, false);
    bb(g, -0.4, 0.7, 1.3, 2.15, 9.7, 9.74, std(0xbfe0ee, 0.15, 0.4), false);

    // ======================= 2F 内墙 / 家具 =======================
    var w2 = wC, BASE = 3.3;
    // 走廊北墙（爸爸 / 妈妈房门）
    wallRun(g, true, -1.0, -12.1, 10.0, BASE, F2 - 0.07, 0.24, [
      { a0: -7.4, a1: -6.0, b0: BASE, b1: 5.45 },
      { a0: 2.0, a1: 3.4, b0: BASE, b1: 5.45 }
    ], w2, cbf, 'h18_w2');
    // 走廊南墙（方方 / 玲阅房门）
    wallRun(g, true, 1.6, -12.1, 10.0, BASE, F2 - 0.07, 0.24, [
      { a0: -6.0, a1: -4.6, b0: BASE, b1: 5.45 },
      { a0: 4.0, a1: 5.4, b0: BASE, b1: 5.45 }
    ], w2, cbf, 'h18_w2');
    // 北 strip 爸妈隔墙 x=-0.5
    wallRun(g, false, -0.5, -9.75, -1.0, BASE, F2 - 0.07, 0.24, [], w2, cbf, 'h18_w2');
    // 南 strip 方方/玲阅隔墙 x=0.0
    wallRun(g, false, 0.0, 1.6, 9.75, BASE, F2 - 0.07, 0.24, [], w2, cbf, 'h18_w2');
    // 2F 门框（深色门套）
    function fr2X(z, a0, a1) { bb(g, a0 - 0.07, a0 + 0.03, BASE, 5.45, z - 0.08, z + 0.08, wDD, false); bb(g, a1 - 0.03, a1 + 0.07, BASE, 5.45, z - 0.08, z + 0.08, wDD, false); bb(g, a0 - 0.07, a1 + 0.07, 5.42, 5.52, z - 0.08, z + 0.08, wDD, false); }
    fr2X(-1.0, -7.4, -6.0); fr2X(-1.0, 2.0, 3.4); fr2X(1.6, -6.0, -4.6); fr2X(1.6, 4.0, 5.4);
    // 走廊地毯 / 冷白吸顶灯 / 挂画
    bb(g, -11.8, 9.7, BASE + 0.006, BASE + 0.024, 0.02, 0.62, rugC, false);
    [[-6.6, -5.2, 4.45, 5.3, screenC], [-2.4, -1.0, 4.6, 5.25, MAT.screen3], [3.6, 5.0, 4.45, 5.3, rugC2], [7.0, 8.4, 4.6, 5.25, screenC]].forEach(function (f) {
      bb(g, f[0], f[1], f[2], f[3], -0.905, -0.865, MAT.frame, false); bb(g, f[0] + 0.1, f[1] - 0.1, f[2] + 0.1, f[3] - 0.1, -0.87, -0.855, f[4], false);
    });
    [-6.0, -1.5, 3.0, 6.8].forEach(function (lx) { bb(g, lx - 0.3, lx + 0.3, F2 - 0.17, F2 - 0.08, 0.05, 0.55, lampC, false); });

    // —— 方方的房间（西南，1.8m 大床）——
    var FX0 = -12.75, FX1 = 0.0, FZ0 = 1.6, FZ1 = 9.75, FCY = F2 - 0.07;
    bb(g, -12.2, -10.4, BASE, BASE + 0.38, 3.2, 5.8, wD); cbf(-12.2, -10.4, BASE, BASE + 0.7, 3.2, 5.8, 'bed_ff');
    bb(g, -12.15, -10.45, BASE + 0.38, BASE + 0.54, 3.25, 5.75, bedC2, false);
    bb(g, -12.15, -10.45, BASE + 0.54, BASE + 0.66, 4.1, 5.75, bedC, false);
    bb(g, -12.1, -11.3, BASE + 0.54, BASE + 0.72, 3.3, 3.85, MAT.white, false);
    bb(g, -12.25, -10.35, BASE + 0.38, BASE + 1.25, 5.8, 5.94, wDD);
    bb(g, -12.55, -12.2, BASE, BASE + 0.52, 3.3, 4.1, wD); bb(g, -12.55, -12.2, BASE, BASE + 0.52, 4.9, 5.7, wD);
    tableLamp(g, -12.37, 3.7, BASE + 0.52); tableLamp(g, -12.37, 5.3, BASE + 0.52);
    // 书桌 + 电脑
    bb(g, -8.6, -6.4, BASE + 0.72, BASE + 0.78, 9.02, 9.72, wD); cbf(-8.6, -6.4, BASE, BASE + 0.8, 9.0, 9.74, 'desk_ff');
    bb(g, -8.45, -7.4, BASE + 0.78, BASE + 0.82, 9.2, 9.6, darkC, false); bb(g, -8.4, -7.5, BASE + 0.82, BASE + 1.25, 9.58, 9.62, screenC, false);
    tableLamp(g, -6.65, 9.4, BASE + 0.78);
    chair(g, -7.5, 8.4, Math.PI, sofaC, BASE);
    // 书架 + 地毯 + 懒人沙发 + 挂画
    bb(g, -0.34, 0.0, BASE, BASE + 2.0, 3.0, 6.0, wDD); cbf(-0.36, 0.0, BASE, BASE + 2.0, 2.98, 6.02, 'shelf_ff');
    for (var fb2 = 0; fb2 < 18; fb2++) bb(g, -0.3, -0.04, BASE + 0.3 + Math.floor(fb2 / 6) * 0.66, BASE + 0.68 + Math.floor(fb2 / 6) * 0.66, 3.2 + (fb2 % 6) * 0.45, 3.45 + (fb2 % 6) * 0.45, std(bcols[(fb2 * 3) % 6], 0.85), false);
    bb(g, -12.0, -0.4, BASE + 0.03, BASE + 0.055, 4.4, 8.4, rugC2, false);
    var bean3 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 8), sofaC); bean3.position.set(-11.2, BASE + 0.36, 7.4); bean3.scale.set(1.1, 0.68, 1.1); g.add(bean3);
    bb(g, -11.2, -8.8, BASE + 1.1, BASE + 2.2, 9.7, 9.74, MAT.frame, false); bb(g, -11.1, -8.9, BASE + 1.2, BASE + 2.1, 9.68, 9.71, screenC, false);
    pottedPlant(g, -1.0, 8.6, 0.5, BASE);
    // 考据：小方趣生活1 第3章 · 方方房角落工作室：零件盒、工具、机器人半成品
    (function () {
      // 零件盒（书桌西角地上，分格色）
      bb(g, -11.6, -10.4, BASE, BASE + 0.3, 8.0, 9.0, wD);
      [[-11.35, 8.25], [-10.85, 8.25], [-11.35, 8.65], [-10.85, 8.65]].forEach(function (px) { bb(g, px[0] - 0.2, px[0] + 0.2, BASE + 0.3, BASE + 0.34, px[1] - 0.18, px[1] + 0.18, metal, false); });
      // 机器人半成品（书桌角：方块身体 + 圆头 + 单臂 + 天线）
      bb(g, -7.0, -6.4, BASE + 0.78, BASE + 1.1, 9.1, 9.5, darkC, false);
      var rHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), metal); rHead.position.set(-6.7, BASE + 1.28, 9.3); g.add(rHead);
      bb(g, -7.0, -6.9, BASE + 0.85, BASE + 0.95, 9.15, 9.25, metal, false);
      var ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 6), MAT.dark); ant.position.set(-6.7, BASE + 1.5, 9.3); g.add(ant);
      // 桌上几件小工具
      bb(g, -7.9, -7.3, BASE + 0.78, BASE + 0.82, 9.2, 9.5, MAT.steel, false);
      var wrench = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), metal); wrench.rotation.z = Math.PI / 2; wrench.position.set(-7.6, BASE + 0.84, 9.35); g.add(wrench);
    })();

    // —— 爸爸房（西北，单人标准床）——
    bb(g, -12.2, -11.0, BASE, BASE + 0.38, -8.8, -6.2, wD); cbf(-12.2, -11.0, BASE, BASE + 0.7, -8.8, -6.2, 'bed_dad');
    bb(g, -12.15, -11.05, BASE + 0.38, BASE + 0.54, -8.75, -6.25, bedC2, false);
    bb(g, -12.15, -11.05, BASE + 0.54, BASE + 0.66, -7.8, -6.25, bedC, false);
    bb(g, -12.1, -11.3, BASE + 0.54, BASE + 0.72, -8.7, -8.2, MAT.white, false);
    bb(g, -12.55, -12.2, BASE, BASE + 0.52, -8.7, -7.9, wD); tableLamp(g, -12.37, -8.3, BASE + 0.52);
    bb(g, -3.0, -1.0, BASE, BASE + 2.1, -8.8, -6.0, wDD); cbf(-3.02, -0.98, BASE, BASE + 2.1, -8.82, -5.98, 'ward_dad');
    bb(g, -6.5, -4.0, BASE + 0.72, BASE + 0.78, -9.6, -8.9, wD); cbf(-6.5, -4.0, BASE, BASE + 0.8, -9.62, -8.88, 'desk_dad');
    bb(g, -6.2, -4.3, BASE + 0.78, BASE + 1.2, -9.4, -9.36, darkC, false);
    chair(g, -5.2, -8.2, 0, sofaC, BASE);
    bb(g, -11.8, -1.2, BASE + 0.03, BASE + 0.055, -8.4, -2.0, rugC, false);
    bb(g, -7.0, -5.0, BASE + 1.3, BASE + 2.3, -1.14, -1.1, MAT.frame, false); bb(g, -6.9, -5.1, BASE + 1.4, BASE + 2.2, -1.12, -1.08, screenC, false);

    // —— 妈妈房（东北，单人标准床 + 梳妆）——
    bb(g, 1.0, 2.2, BASE, BASE + 0.38, -8.8, -6.2, wD); cbf(1.0, 2.2, BASE, BASE + 0.7, -8.8, -6.2, 'bed_mom');
    bb(g, 1.05, 2.15, BASE + 0.38, BASE + 0.54, -8.75, -6.25, bedC2, false);
    bb(g, 1.05, 2.15, BASE + 0.54, BASE + 0.66, -7.8, -6.25, emat(0x9aa8b8, 0.92, 0x2c3840, 0.14), false);
    bb(g, 1.1, 1.9, BASE + 0.54, BASE + 0.72, -8.7, -8.2, MAT.white, false);
    bb(g, 2.25, 2.8, BASE, BASE + 0.52, -8.7, -7.9, wD); tableLamp(g, 2.5, -8.3, BASE + 0.52);
    bb(g, 6.0, 9.0, BASE, BASE + 0.85, -9.6, -8.9, wD); cbf(6.0, 9.0, BASE, BASE + 0.85, -9.62, -8.88, 'dresser_mom');
    bb(g, 6.6, 8.4, BASE + 1.1, BASE + 2.1, -9.68, -9.62, std(0xcfe0ea, 0.15, 0.4), false);
    bb(g, 10.0, 12.4, BASE, BASE + 2.1, -8.8, -6.0, wDD); cbf(9.98, 12.42, BASE, BASE + 2.1, -8.82, -5.98, 'ward_mom');
    bb(g, 0.6, 12.2, BASE + 0.03, BASE + 0.055, -8.4, -2.0, rugC2, false);
    pottedPlant(g, 11.6, -7.0, 0.55, BASE);
    bb(g, 4.0, 6.0, BASE + 1.3, BASE + 2.3, -1.14, -1.1, MAT.frame, false); bb(g, 4.1, 5.9, BASE + 1.4, BASE + 2.2, -1.12, -1.08, emat(0xb8c4cc, 0.9, 0x3a444c, 0.16), false);

    // —— 玲阅房（东南，单人床 + 梳妆镜 + 冷色女性化细节）——
    bb(g, 0.6, 1.8, BASE, BASE + 0.38, 3.2, 5.8, wD); cbf(0.6, 1.8, BASE, BASE + 0.7, 3.2, 5.8, 'bed_ly');
    bb(g, 0.65, 1.75, BASE + 0.38, BASE + 0.54, 3.25, 5.75, bedC2, false);
    bb(g, 0.65, 1.75, BASE + 0.54, BASE + 0.66, 4.1, 5.75, emat(0x9a8aa4, 0.92, 0x322a38, 0.14), false);
    bb(g, 0.7, 1.5, BASE + 0.54, BASE + 0.72, 3.3, 3.85, MAT.white, false);
    bb(g, 0.25, 0.6, BASE, BASE + 0.52, 3.3, 4.1, wD); tableLamp(g, 0.42, 3.7, BASE + 0.52);
    // 书桌 + 椅子 + 书
    bb(g, 3.0, 5.2, BASE + 0.72, BASE + 0.78, 9.02, 9.72, wD); cbf(3.0, 5.2, BASE, BASE + 0.8, 9.0, 9.74, 'desk_ly');
    bb(g, 3.3, 4.9, BASE + 0.78, BASE + 0.82, 9.2, 9.6, darkC, false); bb(g, 3.4, 4.8, BASE + 0.82, BASE + 1.2, 9.58, 9.62, screenC, false);
    chair(g, 4.1, 8.4, Math.PI, sofaC, BASE);
    for (var lb = 0; lb < 5; lb++) bb(g, 3.2 + lb * 0.34, 3.45 + lb * 0.34, BASE + 0.78, BASE + 0.86, 9.3, 9.55, std(bcols[lb % 6], 0.85), false);
    // 衣柜 + 梳妆台 + 圆镜
    bb(g, 11.6, 12.5, BASE, BASE + 2.1, 3.0, 6.0, wDD); cbf(11.58, 12.52, BASE, BASE + 2.1, 2.98, 6.02, 'ward_ly');
    bb(g, 6.0, 8.0, BASE, BASE + 0.78, 3.0, 3.8, wD); cbf(6.0, 8.0, BASE, BASE + 0.78, 3.0, 3.8, 'vanity_ly');
    var vanMirror = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20), std(0xd8e2e8, 0.15, 0.4)); vanMirror.rotation.x = Math.PI / 2; vanMirror.position.set(7.0, BASE + 1.35, 3.05); g.add(vanMirror);
    bb(g, 6.6, 7.4, BASE + 0.78, BASE + 0.84, 3.2, 3.55, counterC, false);
    // 小书架 + 盆栽 + 挂画 + 地毯
    bb(g, 0.4, 2.8, BASE, BASE + 1.9, 6.6, 7.0, wDD);
    for (var lb2 = 0; lb2 < 10; lb2++) bb(g, 0.55 + lb2 * 0.22, 0.75 + lb2 * 0.22, BASE + 0.3, BASE + 0.66, 6.65, 6.95, std(bcols[(lb2 * 2) % 6], 0.85), false);
    pottedPlant(g, 11.8, 8.6, 0.5, BASE);
    bb(g, 0.6, 12.2, BASE + 0.03, BASE + 0.055, 4.4, 8.6, rugC2, false);
    bb(g, 8.0, 10.0, BASE + 1.3, BASE + 2.3, 1.74, 1.78, MAT.frame, false); bb(g, 8.1, 9.9, BASE + 1.4, BASE + 2.2, 1.72, 1.76, emat(0xb8a8b8, 0.9, 0x342c38, 0.16), false);

    // ---------- 室内点光源（冷白 / 冷蓝）----------
    function pt(x, y, z, color, intensity, dist) { var l = new THREE.PointLight(color, intensity, dist, 1.7); l.position.set(x, y, z); g.add(l); return l; }
    pt(-3.6, 2.5, 0.6, 0xd8e8f5, 0.75, 13);     // 客厅
    pt(8.4, 2.5, -5.0, 0xdcecff, 0.55, 11);     // 厨房
    pt(-6.0, 5.6, 5.4, 0xdcecff, 0.7, 13);      // 方方房
    pt(4.0, 5.6, -6.0, 0xdcecff, 0.7, 14);      // 北侧爸妈房

    remapHouseGroup(g, HMAP18, 4.5 / 3.3, 'h18');
    return g;
  }

  // =====================================================================
  //                       邻居家（16、19–22 号）：独立别墅外观
  // =====================================================================
  function buildNeighbor(G, cx, num, wallHex, roofHex, seed) {
    initInteriorMats();
    var T = buildTex();
    var W = 22, D = 18, FH = 3.25, F2 = 6.0, ZC = 1002;
    var g = new THREE.Group(); g.position.set(cx, 0, ZC); G.add(g);
    function cbf(x0, x1, y0, y1, z0, z1, tag) { XF.world.addBox(cx + (x0 + x1) / 2, ZC + (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1, tag || 'neighbor'); }
    var extWall = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.9, emissive: 0x4e4536, emissiveIntensity: 0.13 });
    var extTrim = std(0xd9c4a2, 0.85);
    var roofMat = new THREE.MeshStandardMaterial({ map: T.roof, color: roofHex, roughness: 0.82, emissive: 0x1a1410, emissiveIntensity: 0.14 });
    var roofDark = new THREE.MeshStandardMaterial({ map: T.roof, color: new THREE.Color(roofHex).multiplyScalar(0.66).getHex(), roughness: 0.85 });
    var gableMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.9 });
    // 外壳（实心碰撞体即可，进不去）
    bb(g, -11.25, 11.25, 0, F2, -9.25, 9.25, extWall);
    cbf(-11.3, 11.3, 0, F2 + 3, -9.3, 9.3, 'neighbor_house');
    // 基座
    bb(g, -11.5, 11.5, 0, 0.35, -9.5, 9.5, std(0xd9cfbc, 0.9));
    // 门廊
    bb(g, -1.9, 1.9, 3.1, 3.28, -11.2, -9.2, roofDark);
    bb(g, -2.05, -1.85, 0, 3.1, -11.0, -10.8, MAT.woodD); bb(g, 1.85, 2.05, 0, 3.1, -11.0, -10.8, MAT.woodD);
    bb(g, -0.75, 0.75, 0, 2.35, -9.3, -9.22, std(seed % 2 ? 0x4b7a5c : 0x8a5a3c, 0.55));
    bb(g, -1.5, 1.5, 0, 0.16, -10.5, -9.25, std(0xd9cfbc, 0.9));
    signPlane(g, num, 1.25, 0.42, -1.5, 2.05, -9.27, Math.PI, { w: 256, h: 96, bg: '#2c4f63', fg: '#ffffff', size: 56 });
    // 一层窗
    fillWindow(g, true, -9.25, -8.2, -5.0, 1.1, 2.4, seed % 3 === 0);
    fillWindow(g, true, -9.25, 4.6, 7.8, 1.1, 2.4, seed % 2 === 0);
    fillWindow(g, true, 9.25, -7.4, -4.6, 1.1, 2.4, false);
    fillWindow(g, true, 9.25, 4.4, 7.2, 1.1, 2.4, true);
    fillWindow(g, false, 11.25, -5.5, -1.5, 1.1, 2.4, false);
    fillWindow(g, false, -11.25, 1.5, 5.5, 1.1, 2.4, true);
    // 二层窗（装饰）
    decoWin(g, 'n', -9.25, -7.0, 4.75, 2.2, 1.5, seed % 2 === 0, GMWIN, GMWIN_LIT);
    decoWin(g, 'n', -9.25, 0, 4.75, 2.2, 1.5, seed % 3 === 0, GMWIN, GMWIN_LIT);
    decoWin(g, 'n', -9.25, 7.0, 4.75, 2.2, 1.5, true, GMWIN, GMWIN_LIT);
    decoWin(g, 's', 9.25, -6.5, 4.8, 2.4, 1.55, seed % 2 === 0, GMWIN, GMWIN_LIT);
    decoWin(g, 's', 9.25, 0, 4.8, 2.4, 1.55, true, GMWIN, GMWIN_LIT);
    decoWin(g, 's', 9.25, 6.5, 4.8, 2.4, 1.55, false, GMWIN, GMWIN_LIT);
    decoWin(g, 'e', 11.25, 0, 4.75, 1.8, 1.5, true, GMWIN, GMWIN_LIT);
    // 檐口 + 屋顶
    bb(g, -11.4, 11.4, F2, F2 + 0.14, -9.4, 9.4, extTrim);
    buildRoof(g, W, D, F2 + 0.12, 2.8, roofMat, roofDark, gableMat, 1.0);
    if (seed % 2) { bb(g, 5.2, 6.0, F2 + 0.6, F2 + 3.3, -0.9, -0.1, std(0xc98a6a, 0.9)); }
    remapHouseGroup(g, HMAPN, 4.5 / 3.3, 'neighbor');
    return g;
  }

  // =====================================================================
  //                              场 地
  // =====================================================================
  H.init = function (scene) {
    var G = new THREE.Group(); G.name = 'home_lot'; scene.add(G);
    initInteriorMats(); initWinMats();
    var T = buildTex();
    var white = new THREE.MeshStandardMaterial({ color: 0xf6f4ee, roughness: 0.75 });
    var hedgeMat = new THREE.MeshStandardMaterial({ color: 0x3e7b48, roughness: 0.95, flatShading: true });
    var hedgeMat2 = new THREE.MeshStandardMaterial({ color: 0x4c8d50, roughness: 0.95, flatShading: true });
    var paveMat = new THREE.MeshStandardMaterial({ map: T.pave, color: 0xbdb09c, roughness: 0.93 });
    var paveWalk = new THREE.MeshStandardMaterial({ map: U.tex(T.paveCanvas, { repeat: [1.4, 13] }), color: 0xbdb09c, roughness: 0.93 });
    var lawnBase = (M && M.grassFlat) ? M.grassFlat : std(0x8fae74, 1);
    function lawn(cx, cz, w, d, hex) {
      // R97：草坪矩形登记必须在 grass 模块「接线」之前就存在；XF.world.grass 此时可能还没建起来，
      // 所以同时往 XF.world.homeLawns 留一份，grass 接城市时会一并读入。
      var lr = { x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, y: 0.1, kind: 'home' };
      if (XF.world.grass) XF.world.grass.addRect(lr);
      (XF.world.homeLawns = XF.world.homeLawns || []).push(lr);
      var lm = lawnBase.clone(); lm.color.setHex(hex).lerp(new THREE.Color(0xdde9cb), 0.46);
      var _m = bb(G, cx - w / 2, cx + w / 2, 0.02, 0.09, cz - d / 2, cz + d / 2, lm, false, true);
      lawnOver(cx, cz, w, d);
      return _m;
    }
    // R97：住宅草坪薄板是「种草面」，bb() 会顺手把它登记成 home 硬 pad → 会让草叶判定为硬铺装而不长草。
    // 草坪矩形（kind:'home'）已经单独登记，这里在 bb 之后把覆盖草坪的 'home' pad 顶面标记成 lawn 语义。
    function lawnOver(cx, cz, w, d) {
      var ps = XF.world.pads; if (!ps || !ps.length) return;
      var x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        // 覆盖范围与草坪矩形重叠的 home pad 都改成 homeLawn（≠ 要求 pad 完全包含在矩形内）
        if (p.tag === 'home' && p.x1 > x0 + 0.05 && p.x0 < x1 - 0.05 && p.z1 > z0 + 0.05 && p.z0 < z1 - 0.05) p.tag = 'homeLawn';
      }
    }

    var hx = H.hx, fx = H.ffx, ZC = H.ZC;
    var FY0 = 955.6, FY1 = 990, BY0 = 1010, BY1 = 1039.2;   // 前院 955.6..990，后院 1010..1039.2

    // ---------- 三栋主角房 ----------
    buildHouse17(G);
    buildHouse18(G);

    // ---------- 邻居：16、19、20、21、22 ----------
    var NBS = [
      { cx: -900, num: '栖霞 16', wall: 0xe8d8bc, roof: 0xb85a3e, seed: 11 },
      { cx: -836, num: '栖霞 19', wall: 0xead9c0, roof: 0x5a7a8a, seed: 17 },
      { cx: -772, num: '栖霞 20', wall: 0xe6d2b4, roof: 0xa8543a, seed: 23 },
      { cx: -708, num: '栖霞 21', wall: 0xecdfc8, roof: 0x4f6e7e, seed: 29 },
      { cx: -644, num: '栖霞 22', wall: 0xe4d0b0, roof: 0xb25a3c, seed: 31 }
    ];
    NBS.forEach(function (n, ni) {
    buildNeighbor(G, n.cx, n.num, n.wall, n.roof, n.seed);
    // R49：邻居家也有自己的院子和绿化，不再是「只有小方家豪华的荒院」
    var lawnHue = [0x8fbf7a, 0x86b872, 0x93c27e, 0x89b975, 0x90bd7a][ni % 5];
    lawn(n.cx - 19.2, 1005.5, 17, 24, lawnHue);
    lawn(n.cx + 19.2, 1004.5, 17, 22, lawnHue);
    // 前院两条低矮绿篱花带（门廊两侧留空）
    [-1, 1].forEach(function (sd) {
      var hx0 = n.cx + sd * 2.6, hx1 = n.cx + sd * 10.4;
      bb(G, Math.min(hx0, hx1), Math.max(hx0, hx1), 0.1, 0.36, 991.3, 992.3, std(ni % 2 ? 0x4c8d50 : 0x568f55, 0.94), false);
      for (var fi = 0; fi < 5; fi++) {
        var fx = Math.min(hx0, hx1) + 0.8 + fi * ((Math.abs(hx1 - hx0) - 1.6) / 4);
        var fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), std([0xf07a8a, 0xf6c94e, 0xf8f0e0, 0xb98ae0, 0xf08a5a][(fi + ni) % 5], 0.75));
        fl.position.set(fx, 0.48 + (fi % 2) * 0.05, 991.78); G.add(fl);
      }
      // 侧院灌木列
      for (var bi = 0; bi < 6; bi++) {
        var bz = 994.6 + bi * 3.0;
        var sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46 + (bi % 2) * 0.08, 1), (bi + ni) % 2 ? hedgeMat : hedgeMat2);
        sh.position.set(n.cx + sd * 12.35, 0.46, bz); sh.castShadow = true; G.add(sh);
      }
    });
    // 侧院树木（每户 2–3 棵，位置随种子错开）
    if (XF.world.props && XF.world.props.addTree) {
      var sd2 = (ni % 2) ? 1 : -1;
      [[sd2 * 17.5, 999.5 + ni * 0.6, 0.88 + (ni % 3) * 0.08], [-sd2 * 18.2, 1006.8 - ni * 0.5, 0.96 + (ni % 2) * 0.1],
       [sd2 * 25.2, 1013.5, 0.72 + (ni % 2) * 0.1]].forEach(function (t) {
        XF.world.props.addTree(n.cx + t[0], t[1], t[2]);
      });
    }
  });

    // ======================= 小方家 17 号 前院 =======================
    lawn(hx, (FY0 + FY1) / 2, 44, FY1 - FY0, 0x8fbf7a);
    // 入户石子路（正门 x=-560，宽 2.8，真正的鹅卵石/石子路贴图）+ 门前石台
    bb(G, hx - 1.4, hx + 1.4, 0.08, 0.12, 961, 986.2, pebbleMat(2.4, 22), false);
    bb(G, hx - 2.6, hx + 2.6, 0.08, 0.13, 986.2, 990.4, pebbleMat(3.4, 2.6), false);
    // 石子路两侧的卵石镶边 + 路缘石（每隔 1m 一颗，高低错落）
    for (var eb = 0; eb < 24; eb++) {
      var ez = 962.2 + eb * 1.02;
      [-1, 1].forEach(function (side, si) {
        var em = new THREE.Mesh(new THREE.SphereGeometry(0.15 + ((eb + si * 2) % 3) * 0.035, 7, 5), std([0xb9b0a0, 0xcfc7b8, 0xa29a8d, 0xd8d1c2][(eb + si * 2) % 4], 0.92));
        em.scale.set(1.15, 0.55, 1.0); em.position.set(hx + side * 1.52 + ((eb % 2) ? 0.04 : -0.03), 0.125, ez); em.receiveShadow = true; G.add(em);
      });
    }
    // 侧向汀步：从石子路岔到左侧长椅和右侧自行车（三两块一组的浅色踏石）
    function stepStone(sx, sz, rr) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 1.08, 0.07, 9), std(0xc9c1b1, 0.94));
      m.position.set(sx, 0.1, sz); m.rotation.y = sx * 1.7; m.receiveShadow = true; G.add(m);
    }
    [[-563.4, 978.4, 0.42], [-564.9, 979.0, 0.38], [-566.4, 978.7, 0.4], [-567.9, 979.2, 0.36],
     [-556.7, 981.6, 0.42], [-555.1, 982.2, 0.38], [-553.6, 981.8, 0.4], [-552.0, 982.6, 0.36],
     [-563.5, 968.3, 0.36], [-565.2, 968.9, 0.34], [-566.8, 968.4, 0.36]].forEach(function (s) { stepStone(s[0], s[1], s[2]); });
    // 石子路两边补种的花带（沿路缘，不占路面）
    var edgeCols = [0xf07a8a, 0xf6c94e, 0xf8f0e0, 0xb98ae0, 0xf08a5a, 0x8fc4f0];
    for (var ef = 0; ef < 22; ef++) {
      var fz = 963.4 + ef * 1.05;
      [-1, 1].forEach(function (side, si) {
        var fx2 = hx + side * (1.78 + ((ef + si) % 3) * 0.12), fy2 = 0.12;
        var st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.22, 5), std(0x4f8f52, 0.9)); st.position.set(fx2, fy2 + 0.11, fz + side * 0.08); G.add(st);
        var hd = new THREE.Mesh(new THREE.SphereGeometry(0.095 + ((ef + si) % 2) * 0.025, 6, 5), std(edgeCols[(ef + si * 3) % edgeCols.length], 0.72)); hd.position.set(fx2, fy2 + 0.27, fz + side * 0.08); G.add(hd);
      });
    }
    // 院里的木长椅（左草坪，面向石子路）+ 陶盆花 + 草坪庭院灯
    (function () {
      var wd = std(0x9a7048, 0.86), wdD = std(0x6f4e32, 0.88), iron = std(0x34393d, 0.55, 0.4);
      bb(G, -572.1, -571.38, 0.38, 0.46, 978.6, 980.8, wd);
      bb(G, -572.16, -572.0, 0.46, 1.02, 978.6, 980.8, wd);
      [[-571.9, 978.8], [-571.9, 980.6]].forEach(function (p) { bb(G, p[0] - 0.05, p[0] + 0.05, 0.09, 0.38, p[1] - 0.05, p[1] + 0.05, iron); });
      bb(G, -572.18, -572.05, 0.9, 0.97, 978.55, 980.85, wdD);
      XF.world.addBox(-571.74, 979.7, 0.86, 2.3, 0, 1.0, 'yard_bench');
      // 陶盆花（长椅旁）
      [[-571.0, 977.5, 0xd08a60, 0xf07a8a], [-571.1, 982.1, 0x6d8fa6, 0xf6c94e]].forEach(function (pp) {
        var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.46, 10), std(pp[2], 0.84)); pot.position.set(pp[0], 0.31, pp[1]); pot.castShadow = true; G.add(pot);
        for (var i2 = 0; i2 < 4; i2++) {
          var lf2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: i2 % 2 ? 0x559a52 : 0x6fb467, roughness: 0.88, flatShading: true }));
          lf2.position.set(pp[0] + Math.cos(i2 * 1.6) * 0.16, 0.62 + (i2 % 2) * 0.13, pp[1] + Math.sin(i2 * 1.6) * 0.15); G.add(lf2);
        }
        var fl2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), std(pp[3], 0.72)); fl2.position.set(pp[0], 0.9, pp[1]); G.add(fl2);
        XF.world.addCircle(pp[0], pp[1], 0.34, 0, 0.5, 'pot17');
      });
      // 草坪庭院灯：石子路两侧各两盏，暖光玻璃罩
      [[-562.85, 967.2], [-557.15, 972.6], [-562.85, 978.4], [-557.15, 984.0]].forEach(function (lp) {
        bb(G, lp[0] - 0.055, lp[0] + 0.055, 0.09, 1.02, lp[1] - 0.055, lp[1] + 0.055, iron);
        var gl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.26), emat(0xfff0c4, 0.32, 0xffd27a, 1.25)); gl.position.set(lp[0], 1.16, lp[1]); gl.castShadow = true; G.add(gl);
        bb(G, lp[0] - 0.18, lp[0] + 0.18, 1.31, 1.37, lp[1] - 0.18, lp[1] + 0.18, iron);
        XF.world.addCircle(lp[0], lp[1], 0.18, 0, 1.2, 'yard_lamp');
      });
    })();
    // 车道（x -574.2..-564.6 从步道到车库门）
    bb(G, -574.2, -564.6, 0.08, 0.115, 955.6, 990.2, std(0xcfc8ba, 0.92), false);
    // 前院花圃（沿前栅栏内侧）+ 花簇
    bb(G, -581, -575.2, 0.1, 0.4, 957.0, 958.2, std(0xb8a88e, 0.95), false);
    bb(G, -564, -538.6, 0.1, 0.4, 957.0, 958.2, std(0xb8a88e, 0.95), false);
    var fcol = [0xf07a8a, 0xf6c94e, 0xf08a5a, 0xb98ae0, 0xf8f0e0, 0xf07a8a, 0xf6c94e];
    for (var fb = 0; fb < 30; fb++) {
      var fbx = -580.4 + fb * 1.45, fl = 0.5 + (fb % 3) * 0.08;
      if (fbx > -575 && fbx < -564) continue;
      var flm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), std(fcol[fb % 7], 0.75)); flm.position.set(fbx, 0.62, 957.6 + ((fb * 3) % 3 - 1) * 0.16); G.add(flm);
      var lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: 0x559a52, roughness: 0.9, flatShading: true })); lf.position.set(fbx + 0.42, 0.52, 957.62); G.add(lf);
    }
    // 前院树 + 灌木 + 信箱 + 自行车（R37：多加几棵高低错落的树，院子不再光秃秃）
    if (XF.world.props) {
      [[-546.5, 975.5, 1.15], [-572.5, 971.0, 0.92], [-576.4, 965.4, 1.02], [-544.6, 965.8, 0.95],
       [-541.2, 977.6, 1.08], [-576.8, 986.0, 0.88], [-548.2, 987.4, 0.82], [-568.8, 962.4, 0.86],
       [-550.6, 962.8, 0.8], [-566.0, 985.4, 0.76]].forEach(function (tr) { XF.world.props.addTree(tr[0], tr[1], tr[2]); });
    }
    [[-543, 961], [-545, 962.4], [-577, 978], [-578.4, 980.5], [-574.8, 962.6], [-574.6, 988.0], [-546.2, 978.6], [-544.2, 987.2], [-552.0, 959.6]].forEach(function (q, qi) {
      var sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), qi % 2 ? hedgeMat2 : hedgeMat); sh.position.set(q[0], 0.5, q[1]); sh.castShadow = true; G.add(sh);
      var sh2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), qi % 2 ? hedgeMat : hedgeMat2); sh2.position.set(q[0] + 0.42, 0.4, q[1] - 0.3); sh2.castShadow = true; G.add(sh2);
      XF.world.addCircle(q[0], q[1], 0.45, 0, 0.9, 'bush');
    });
    // 树下和墙根的花丛（纯装饰，无碰撞）
    [[-575.4, 966.2, 0xf07a8a], [-543.6, 966.8, 0xf6c94e], [-540.4, 978.6, 0xf8f0e0], [-576.0, 986.8, 0xb98ae0], [-549.0, 988.2, 0xf08a5a],
     [-567.8, 963.2, 0xf07a8a], [-549.6, 963.8, 0xf6c94e], [-565.0, 986.2, 0xf8f0e0]].forEach(function (fc, fi) {
      for (var k2 = 0; k2 < 4; k2++) {
        var a2 = k2 * 1.57 + fi, rr2 = 0.34 + (k2 % 2) * 0.18;
        var lf3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: k2 % 2 ? 0x559a52 : 0x6fb467, roughness: 0.9, flatShading: true }));
        lf3.position.set(fc[0] + Math.cos(a2) * rr2, 0.28, fc[1] + Math.sin(a2) * rr2); G.add(lf3);
        var bl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 5), std(fc[2], 0.72)); bl.position.set(fc[0] + Math.cos(a2) * rr2 * 0.7, 0.46 + (k2 % 3) * 0.04, fc[1] + Math.sin(a2) * rr2 * 0.7); G.add(bl);
      }
    });
    bb(G, -558.2, -557.7, 0, 1.0, 960.0, 960.1, std(0x3a3f44, 0.5, 0.4));
    bb(G, -558.45, -557.45, 1.0, 1.36, 959.75, 960.3, std(0xfff0c8, 0.4));
    (function () {
      var bike = new THREE.Group(); var tyre = new THREE.TorusGeometry(0.32, 0.05, 6, 14);
      var r1 = new THREE.Mesh(tyre, std(0x2b2f33, 0.6)); r1.position.set(-0.5, 0.33, 0); bike.add(r1);
      var r2 = new THREE.Mesh(tyre, std(0x2b2f33, 0.6)); r2.position.set(0.5, 0.33, 0); bike.add(r2);
      var fr = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.06), std(0x2f7fb0, 0.5, 0.3)); fr.position.set(0, 0.55, 0); bike.add(fr);
      var fr2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), std(0x2f7fb0, 0.5, 0.3)); fr2.position.set(-0.3, 0.55, 0); fr2.rotation.z = 0.35; bike.add(fr2);
      var seat = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.12), std(0x222222, 0.7)); seat.position.set(-0.22, 0.86, 0); bike.add(seat);
      var hb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.5), std(0x888888, 0.5, 0.5)); hb.position.set(0.48, 0.9, 0); bike.add(hb);
      bike.position.set(-541.5, 0.1, 985.2); bike.rotation.y = 0.4; bike.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); G.add(bike);
      XF.world.addCircle(-541.5, 985.2, 0.78, 0, 1.0, 'bike17');
    })();
    // 信箱（有碰撞）
    XF.world.addCircle(-557.95, 960.0, 0.3, 0, 1.36, 'mailbox17');
    // 考据：小方趣生活1 第7章 · 大门门垫 + 门廊两侧花簇（R37：真正的编织欢迎地垫，平贴在门廊石台上，不再下沉/像砖块）
    doormat(G, -560, 988.55, 2.0, 0.92, 0.137, '欢迎回家');
    // 入户门口两侧的陶盆绿植（有碰撞，不挡路）
    [-562.75, -557.25].forEach(function (px3, pi3) {
      var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.52, 12), std(pi3 ? 0xb86a48 : 0x5f7f95, 0.82));
      pot.position.set(px3, 0.13 + 0.26, 988.9); pot.castShadow = true; pot.receiveShadow = true; G.add(pot);
      var rim = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.08, 12), std(pi3 ? 0xd08360 : 0x7c9db3, 0.78));
      rim.position.set(px3, 0.13 + 0.52, 988.9); G.add(rim);
      for (var li = 0; li < 5; li++) {
        var lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24 + (li % 2) * 0.06, 0), new THREE.MeshStandardMaterial({ color: li % 2 ? 0x4f9554 : 0x6cae62, roughness: 0.88, flatShading: true }));
        lf.position.set(px3 + Math.cos(li * 1.3) * 0.2, 0.13 + 0.78 + (li % 3) * 0.14, 988.9 + Math.sin(li * 1.3) * 0.17); lf.castShadow = true; G.add(lf);
      }
      [0xf07a8a, 0xf6c94e, 0xf8f0e0].forEach(function (fc, fi) {
        var fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), std(fc, 0.7));
        fl.position.set(px3 + (fi - 1) * 0.18, 0.13 + 1.02 + fi * 0.07, 988.9 + (fi % 2 ? 0.14 : -0.1)); G.add(fl);
      });
      XF.world.addCircle(px3, 988.9, 0.42, 0, 0.7, 'porch_pot');
    });
    // 门廊壁灯（暖光玻璃罩，夜里也亮）
    [-1.75, 1.75].forEach(function (lx) {
      var lb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.14), emat(0xfff1c8, 0.35, 0xffd58a, 1.15));
      lb.position.set(-560 + lx, 2.35, 989.68); G.add(lb);
      var lcap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.2), std(0x3c4044, 0.5)); lcap.position.set(-560 + lx, 2.53, 989.68); G.add(lcap);
    });
    // 门牌（门右侧墙上）
    signPlane(G, '栖霞 17 · 小方家', 1.7, 0.4, -557.6, 2.05, 989.72, 0, { w: 512, h: 120, bg: '#2c4f63', fg: '#fff6e0', size: 54, border: true, borderColor: '#d8b878' });
    [-562.25, -557.75].forEach(function (fx) {
      var lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), new THREE.MeshStandardMaterial({ color: 0x559a52, roughness: 0.9, flatShading: true })); lf.position.set(fx, 0.4, 988.0); G.add(lf);
      var fl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), std(0xf07a8a, 0.75)); fl.position.set(fx - 0.12, 0.55, 987.95); G.add(fl);
      var fl2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), std(0xf6c94e, 0.75)); fl2.position.set(fx + 0.14, 0.52, 988.05); G.add(fl2);
    });

    // ======================= 小方家 17 号 后院 =======================
    lawn(hx, (BY0 + BY1) / 2, 44, BY1 - BY0, 0x7fb868);
    // 后门（x=-549）到后院门的石径：x -550.4..-547.6, z 1010.2..1039.2
    bb(G, -550.4, -547.6, 0.08, 0.125, 1010.2, 1039.2, paveWalk, false);
    // 泳池木石露台（x -576..-558, z 1013..1023.6）+ 深色压边
    bb(G, -576.3, -557.7, 0.08, 0.13, 1012.7, 1023.9, std(0x9a8468, 0.92), false);
    bb(G, -576, -558, 0.1, 0.16, 1013, 1023.6, new THREE.MeshStandardMaterial({ map: U.tex(T.paveCanvas, { repeat: [5, 3] }), color: 0xc9b294, roughness: 0.9 }), false);
    H.pool1 = buildPool(G, -567, 1018.2, 13, 6.6);
    // 大榕树（后院东侧）
    buildBanyan(G, -545.5, 1028.5, 1.12);
    // 花墙（廿七蹲的矮墙）+ 猫碗
    bb(G, -549.9, -546.1, 0.09, 1.02, 1013.6, 1014.1, std(0xc9bda8, 0.9));
    bb(G, -550.1, -545.9, 1.02, 1.14, 1013.45, 1014.25, std(0x9d9484, 0.85));
    XF.world.addBox(-548, 1013.85, 3.8, 0.6, 0, 1.1, 'garden_wall');
    var bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.12, 12), MAT.bedBlue); bowl.position.set(-546.6, 0.14, 1015.0); G.add(bowl);
    // 遮阳伞圆桌（露台外侧）
    bb(G, -555.6, -555.5, 0.1, 2.6, 1024.9, 1025.0, std(0x9a9fa4, 0.5, 0.4));
    var umb = new THREE.Mesh(new THREE.ConeGeometry(2.2, 0.8, 12), std(0xe88a52, 0.8)); umb.position.set(-555.55, 2.9, 1024.95); umb.castShadow = true; G.add(umb);
    var tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 16), std(0xefe8d8, 0.7)); tbl.position.set(-555.55, 0.82, 1024.95); G.add(tbl);
    var tleg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.72, 8), std(0x70757a, 0.6)); tleg.position.set(-555.55, 0.46, 1024.95); G.add(tleg);
    XF.world.addCircle(-555.55, 1024.95, 1.0, 0, 0.86, 'table');
    // 泳池躺椅
    [0, 1].forEach(function (i) { bb(G, -570.6 + i * 1.5, -569.9 + i * 1.5, 0.36, 0.48, 1021.2, 1023.0, std(0xf3ead6, 0.7)); bb(G, -570.6 + i * 1.5, -569.9 + i * 1.5, 0.48, 1.1, 1022.85, 1022.98, std(0xf3ead6, 0.7)); });
    // 沙坑（西南角）
    bb(G, -574.6, -569.6, 0.09, 0.24, 1029.6, 1033.4, std(0x9a8668, 0.9), false);
    bb(G, -574.3, -569.9, 0.2, 0.32, 1029.9, 1033.1, std(0xe6c88a, 1), false);
    // 晾衣绳（西侧）
    var ropeP1 = new THREE.Vector3(-577.6, 2.1, 1023.0), ropeP2 = new THREE.Vector3(-577.6, 2.1, 1034.6);
    [ropeP1, ropeP2].forEach(function (p) { bb(G, p.x - 0.05, p.x + 0.05, 0.09, 2.2, p.z - 0.05, p.z + 0.05, std(0xaaaaaa, 0.6)); });
    var ropeCurve = new THREE.QuadraticBezierCurve3(ropeP1, new THREE.Vector3(-577.6, 1.72, (ropeP1.z + ropeP2.z) / 2), ropeP2);
    G.add(new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 10, 0.02, 4), std(0xeeeeee, 0.8)));
    [[0.25, 0xe89a9a], [0.5, 0x8fb8d9], [0.75, 0xf0e090]].forEach(function (c) {
      var p = ropeCurve.getPoint(c[0]); bb(G, -577.9, -577.3, p.y - 0.78, p.y - 0.04, p.z - 0.02, p.z + 0.02, std(c[1], 0.9), false);
    });
    // 工具房（西北角，靠房子后墙）
    bb(G, -579.2, -575.6, 0.09, 2.2, 1012.6, 1015.4, std(0xa8825e, 0.9)); bb(G, -579.4, -575.4, 2.2, 2.38, 1012.4, 1015.6, std(0x7a5638, 0.8));
    bb(G, -577.9, -576.9, 0.4, 1.9, 1015.38, 1015.44, std(0x6f4f38, 0.8));
    XF.world.addBox(-577.4, 1014.0, 3.8, 3.0, 0, 2.4, 'shed');
    // 几盆花（房子后墙根）
    [-554, -558, -562, -572].forEach(function (px2, pi) {
      var pm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.23, 0.46, 10), std(pi % 2 ? 0xb86a48 : 0x9aa0a4, 0.85)); pm.position.set(px2, 0.33, 1010.8); G.add(pm);
      var pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), MAT.plant); pl.position.set(px2, 0.88, 1010.8); pl.castShadow = true; G.add(pl);
    });
    // 考据：小方趣生活1 第4章 / 小方趣生活3 第101/105章 · 泳池过滤箱伪装石、遮阳棚支架、榕树树池、花盆架、工具房小窗、喂猫角旧毯
    (function () {
      // 泳池过滤箱伪装石（不规则扁多面体 + 小检修口）
      var rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), std(0x9d9484, 0.95, 0.2));
      rock.scale.set(1.25, 0.72, 0.9); rock.position.set(-571.6, 0.42, 1014.6); rock.castShadow = true; G.add(rock);
      bb(G, -572.1, -571.1, 0.3, 0.72, 1014.2, 1014.26, std(0x6f6a60, 0.8), false);
      // 遮阳棚支架（露台北端两根立柱 + 顶梁 + 半透棚布）
      [-574.2, -560.2].forEach(function (sx) { bb(G, sx - 0.05, sx + 0.05, 0.1, 2.35, 1013.0, 1013.1, std(0x8a8175, 0.7)); });
      bb(G, -574.2, -560.2, 2.3, 2.42, 1013.0, 1013.1, std(0x8a8175, 0.7), false);
      bb(G, -574.2, -560.2, 2.32, 2.36, 1013.1, 1015.6, new THREE.MeshStandardMaterial({ color: 0xf3ead6, transparent: true, opacity: 0.45, roughness: 0.9 }), false);
      // 榕树树池（低矮石圈）
      var ring = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.75, 0.16, 18), std(0xc9bda8, 0.92)); ring.position.set(-545.5, 0.12, 1028.5); ring.receiveShadow = true; G.add(ring);
      var ringIn = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 18), std(0x8a7a5c, 1)); ringIn.position.set(-545.5, 0.1, 1028.5); G.add(ringIn);
      // 花盆架（三层小木架，工具房东侧）+ 三盆小植
      bb(G, -574.6, -574.5, 0.1, 1.7, 1016.0, 1016.1, MAT.woodD);
      bb(G, -572.6, -572.5, 0.1, 1.7, 1016.0, 1016.1, MAT.woodD);
      [0.5, 1.0, 1.5].forEach(function (sy) { bb(G, -574.6, -572.6, sy, sy + 0.06, 1016.0, 1016.6, MAT.woodL, false); });
      [[-574.2, 0.5], [-573.4, 1.0], [-572.9, 1.5]].forEach(function (p) {
        var pm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.22, 8), MAT.pot); pm.position.set(p[0], p[1] + 0.14, 1016.3); G.add(pm);
        var pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), MAT.plant); pl.position.set(p[0], p[1] + 0.36, 1016.3); G.add(pl);
      });
      // 工具房小窗（东侧墙面）
      bb(G, -575.55, -575.5, 1.1, 1.8, 1013.4, 1014.4, std(0xbfe0ee, 0.2, 0.3), false);
      bb(G, -575.6, -575.45, 1.05, 1.12, 1013.35, 1014.45, MAT.woodD, false);
      // 喂猫角旧毯（花墙旁扁片旧布）
      bb(G, -548.6, -546.7, 0.09, 0.14, 1015.1, 1016.3, std(0x7a6a5c, 0.95), false);
      bb(G, -548.4, -546.9, 0.14, 0.17, 1015.3, 1016.1, std(0x8a7a6a, 0.95), false);
    })();

    // ======================= 方方家 18 号 前院 =======================
    // R101：17 号（x -582..-538）与 18 号（x -510..-474）两院之间 x -538..-510 有条 28m 宽的草带空着，
    // 用户「小方家附近这一大片都没有草」指的就是这里（以及两户后院之间 z 1009..1039 的同一空带）。
    lawn(-524, (FY0 + FY1) / 2, 28, FY1 - FY0, 0x8bbb74);
    lawn(-524, (BY0 + BY1) / 2, 28, BY1 - BY0, 0x84b46c);
    lawn(fx, (FY0 + FY1) / 2, 36, FY1 - FY0, 0x85b870);
    bb(G, fx - 1.4, fx + 1.4, 0.08, 0.12, 961, 990.2, paveWalk, false);
    bb(G, fx - 2.5, fx + 2.5, 0.08, 0.13, 986.2, 990.4, paveMat, false);
    bb(G, -506.2, -496.6, 0.08, 0.115, 955.6, 990.2, std(0xcfc8ba, 0.92), false);
    bb(G, -509.6, -493.0, 0.1, 0.4, 957.0, 958.2, std(0xb8a88e, 0.95), false);
    for (var fb3 = 0; fb3 < 20; fb3++) {
      var fx3 = -508.8 + fb3 * 1.25; if (fx3 > -506.5 && fx3 < -496) continue;
      var fm3 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), std(fcol[(fb3 + 2) % 7], 0.75)); fm3.position.set(fx3, 0.62, 957.6 + ((fb3 * 5) % 3 - 1) * 0.15); G.add(fm3);
      var lf3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.27, 0), new THREE.MeshStandardMaterial({ color: 0x559a52, roughness: 0.9, flatShading: true })); lf3.position.set(fx3 + 0.4, 0.52, 957.62); G.add(lf3);
    }
    if (XF.world.props) { XF.world.props.addTree(-478.5, 974.5, 1.05); XF.world.props.addTree(-502.5, 970.5, 0.88); }
    [[-478.6, 960.5], [-480, 962], [-509, 982]].forEach(function (q, qi) { var sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), qi % 2 ? hedgeMat2 : hedgeMat); sh.position.set(q[0], 0.5, q[1]); sh.castShadow = true; G.add(sh); XF.world.addCircle(q[0], q[1], 0.45, 0, 0.9, 'bush'); });
    bb(G, -490.2, -489.7, 0, 1.0, 960.0, 960.1, std(0x3a3f44, 0.5, 0.4)); bb(G, -490.45, -489.45, 1.0, 1.36, 959.75, 960.3, std(0xfff0c8, 0.4));

    // ======================= 方方家 18 号 后院 =======================
    lawn(fx, (BY0 + BY1) / 2, 36, BY1 - BY0, 0x7fb868);
    bb(G, -484.2, -481.6, 0.08, 0.125, 1010.2, 1039.2, paveWalk, false);   // 石径（x=-482.9）
    bb(G, -505.8, -489.6, 0.08, 0.13, 1013.6, 1023.2, std(0x9a8468, 0.92), false);
    bb(G, -505.5, -489.9, 0.1, 0.16, 1013.9, 1022.9, new THREE.MeshStandardMaterial({ map: U.tex(T.paveCanvas, { repeat: [4, 2] }), color: 0xc9b294, roughness: 0.9 }), false);
    H.pool2 = buildPool(G, -497.7, 1018.4, 11, 6.2);
    // 方方家工具房（后院东南角，带卫星锅&零件）
    bb(G, -478.8, -474.4, 0.09, 2.8, 1030.4, 1034.8, std(0xb08a64, 0.9)); bb(G, -479.1, -474.1, 2.8, 3.0, 1030.1, 1035.1, std(0x6a6e74, 0.75));
    bb(G, -477.2, -476.0, 0.4, 2.1, 1030.36, 1030.42, std(0x7a5a3c, 0.8));
    XF.world.addBox(-476.6, 1032.6, 4.8, 4.6, 0, 3.0, 'toolshed');
    var dish = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8, 0, 6.3, 0, 1.1), MAT.steel); dish.position.set(-475.4, 3.55, 1031.6); dish.rotation.x = 1.1; dish.rotation.y = 0.6; G.add(dish);
    var dishPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), MAT.dark); dishPole.position.set(-475.4, 3.1, 1031.9); G.add(dishPole);
    // 躺椅 + 盆栽
    [0, 1].forEach(function (i) { bb(G, -501.8 + i * 1.5, -501.1 + i * 1.5, 0.36, 0.48, 1024.6, 1026.4, std(0xf3ead6, 0.7)); bb(G, -501.8 + i * 1.5, -501.1 + i * 1.5, 0.48, 1.1, 1026.25, 1026.38, std(0xf3ead6, 0.7)); });
    [-504.5, -489.2].forEach(function (px3, pi) { var pm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.23, 0.46, 10), std(pi % 2 ? 0x9aa0a4 : 0xb86a48, 0.85)); pm.position.set(px3, 0.33, 1010.8); G.add(pm); var pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), MAT.plant); pl.position.set(px3, 0.88, 1010.8); pl.castShadow = true; G.add(pl); });
    // —— 18 号后院补充：遮阳伞圆桌 / 第二组躺椅 / 花境 / 小树 ——
    bb(G, -487.6, -487.5, 0.1, 2.6, 1024.9, 1025.0, std(0x9a9fa4, 0.5, 0.4));
    var umb2 = new THREE.Mesh(new THREE.ConeGeometry(2.2, 0.8, 12), std(0x5f7688, 0.8)); umb2.position.set(-487.55, 2.9, 1024.95); umb2.castShadow = true; G.add(umb2);
    var tbl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 16), std(0xdfe6ea, 0.7)); tbl2.position.set(-487.55, 0.82, 1024.95); G.add(tbl2);
    var tleg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.72, 8), std(0x70757a, 0.6)); tleg2.position.set(-487.55, 0.46, 1024.95); G.add(tleg2);
    XF.world.addCircle(-487.55, 1024.95, 1.0, 0, 0.86, 'table');
    [2, 3].forEach(function (i) { bb(G, -501.8 + i * 1.5, -501.1 + i * 1.5, 0.36, 0.48, 1024.6, 1026.4, std(0xdfe6ea, 0.7)); bb(G, -501.8 + i * 1.5, -501.1 + i * 1.5, 0.48, 1.1, 1026.25, 1026.38, std(0xdfe6ea, 0.7)); });
    if (XF.world.props) XF.world.props.addTree(-478.5, 1026.5, 0.95);
    hedgeLine(G, -506.0, 1036.8, -474.0, 1036.8, 0.9, 0.55, hedgeMat);
    bb(G, -505.0, -475.0, 0.1, 0.35, 1035.6, 1036.6, std(0xb8a88e, 0.95), false);
    var fcol2 = [0x8fa1ad, 0xb9c8d2, 0x9aa8b8, 0xc8b8d0, 0xf0ece0, 0x8fa1ad];
    for (var fb4 = 0; fb4 < 14; fb4++) { var fx4 = -504.5 + fb4 * 2.15; var flm2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), std(fcol2[fb4 % 6], 0.75)); flm2.position.set(fx4, 0.58, 1036.1 + ((fb4 * 3) % 3 - 1) * 0.15); G.add(flm2); }
    // 考据：小方趣生活1 第3/4章 · 泳池边浮圈 + 两家后院之间拱形木栅栏小门与黄瓜藤（装饰不挡路）
    (function () {
      // 泳池边充气浮圈（扁环）
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 8, 18), std(0xe88a52, 0.8));
      ring.rotation.x = Math.PI / 2; ring.position.set(-491.6, 0.2, 1022.4); ring.castShadow = true; G.add(ring);
      // 两家之间拱形小门（木柱 + 半圆拱梁）+ 黄瓜藤（绿叶沿拱）
      var gx = -523.0, gz = 1020.0;
      [gx - 0.85, gx + 0.85].forEach(function (px) { bb(G, px - 0.07, px + 0.07, 0.1, 2.1, gz - 0.07, gz + 0.07, MAT.woodD); });
      var arch = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 6, 16, Math.PI), MAT.woodD);
      arch.position.set(gx, 2.1, gz); arch.castShadow = true; G.add(arch);
      // 黄瓜藤叶片（绿小叶块沿拱与柱）
      var vinePts = [[gx - 0.85, 0.6], [gx - 0.85, 1.2], [gx - 0.5, 1.95], [gx, 2.15], [gx + 0.5, 1.95], [gx + 0.85, 1.2], [gx + 0.85, 0.6]];
      vinePts.forEach(function (v) { var lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), MAT.plant); lf.position.set(v[0], v[1], gz); G.add(lf); });
      [[gx - 0.3, 1.7], [gx + 0.3, 1.75], [gx, 1.95]].forEach(function (c) { var cu = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), MAT.bedGreen); cu.position.set(c[0], c[1], gz + 0.05); G.add(cu); });
    })();

    // ======================= 邻居院子（草坪 + 高木围栏）=======================
    NBS.forEach(function (n, ni) {
      var cx = n.cx;
      lawn(cx, (FY0 + FY1) / 2, 36, FY1 - FY0, ni % 2 ? 0x8fbf7a : 0x86b871);
      lawn(cx, (BY0 + BY1) / 2, 36, BY1 - BY0, ni % 2 ? 0x86b871 : 0x7fb868);
      bb(G, cx - 1.3, cx + 1.3, 0.08, 0.12, 961, 993.2, paveWalk, false);
      bb(G, cx + 4.6, cx + 12.6, 0.08, 0.115, 955.6, 993.2, std(0xcfc8ba, 0.92), false);   // 车道（东侧）
      if (XF.world.props) { XF.world.props.addTree(cx + (ni % 2 ? -13 : 13), 976, 1.0); XF.world.props.addTree(cx + (ni % 2 ? 14 : -14), 1028, 1.1); }
      bb(G, cx - 14, cx + 16, 0.09, 3.15, 1037.6, 1038.2, std(0x7c5333, 0.9));   // 后院高木墙
      XF.world.addBox(cx + 1, 1037.9, 30, 0.6, 0, 3.15, 'yard_wall');
    });

    // ======================= 栅栏 / 院门（两个小方高的木栅栏）=======================
    var fh = 3.15, fg = [];
    var woodFence = std(0x8a5c37, 0.9), woodPost = std(0x6d4528, 0.88);
    function F(x0, z0, x1, z1) { fg = fg.concat(fenceGeoms(x0, z0, x1, z1, fh)); }
    // 17 号院：前栅栏 z=955.6（车道口 -574.2..-564.6，大门 -562.2..-557.8）
    F(-582, 955.6, -574.2, 955.6); F(-564.6, 955.6, -562.2, 955.6); F(-557.8, 955.6, -538, 955.6);
    // 两侧 x=-582 / -538（z 955.6..1039.2）
    F(-582, 955.6, -582, 1039.2); F(-538, 955.6, -538, 1039.2);
    // 后院栅栏 z=1039.2（后门 -550.4..-547.6）
    F(-582, 1039.2, -550.4, 1039.2); F(-547.6, 1039.2, -538, 1039.2);
    // 18 号院
    F(-508, 955.6, -506.2, 955.6); F(-496.6, 955.6, -494.2, 955.6); F(-489.8, 955.6, -474, 955.6);
    F(-508, 955.6, -508, 1039.2); F(-474, 955.6, -474, 1039.2);
    F(-508, 1039.2, -484.6, 1039.2); F(-481.8, 1039.2, -474, 1039.2);
    // 邻居院：四周全封（含前门关闭）
    NBS.forEach(function (n) {
      var x0 = n.cx - 18, x1 = n.cx + 18;
      F(x0, 955.6, x1, 955.6); F(x0, 955.6, x0, 1039.2); F(x1, 955.6, x1, 1039.2); F(x0, 1039.2, x1, 1039.2);
    });
    // 门柱
    [[-562.4, 955.6], [-557.6, 955.6], [-550.6, 1039.2], [-547.4, 1039.2], [-494.4, 955.6], [-489.6, 955.6], [-484.8, 1039.2], [-481.6, 1039.2]].forEach(function (p) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.46, fh + 0.35, 0.46), woodPost); post.position.set(p[0], (fh + 0.35) / 2, p[1]); post.castShadow = true; G.add(post);
    });
    var fenceMesh = new THREE.Mesh(U.mergeGeoms(fg), woodFence); fenceMesh.castShadow = true; fenceMesh.receiveShadow = true; fenceMesh.name = 'home_fence'; G.add(fenceMesh);
    // 栅栏碰撞（17）——R37：院门洞（x -562.2..-557.8）必须敞开，之前一整块 invisible 碰撞砖挡在门口；车道也别堵
    XF.world.addBox(-578.1, 955.6, 7.8, 0.4, 0, fh, 'f17_frontW');
    XF.world.addBox(-563.4, 955.6, 2.4, 0.4, 0, fh, 'f17_frontMid');
    XF.world.addBox(-547.9, 955.6, 19.8, 0.4, 0, fh, 'f17_frontE');
    XF.world.addBox(-582, 997.4, 0.4, 87.2, 0, fh, 'f17_sideW');
    XF.world.addBox(-538, 997.4, 0.4, 87.2, 0, fh, 'f17_sideE');
    XF.world.addBox(-566.2, 1039.2, 31.6, 0.4, 0, fh, 'f17_backW');
    XF.world.addBox(-542.8, 1039.2, 9.6, 0.4, 0, fh, 'f17_backE');
    // 栅栏碰撞（18）
    XF.world.addBox(-507.1, 955.6, 1.8, 0.4, 0, fh, 'f18_sideS');
    XF.world.addBox(-495.4, 955.6, 2.4, 0.4, 0, fh, 'f18_gateS');
    XF.world.addBox(-481.9, 955.6, 15.8, 0.4, 0, fh, 'f18_frontE');
    XF.world.addBox(-508, 997.4, 0.4, 87.2, 0, fh, 'f18_sideW');
    XF.world.addBox(-474, 997.4, 0.4, 87.2, 0, fh, 'f18_sideE');
    XF.world.addBox(-496.3, 1039.2, 23.4, 0.4, 0, fh, 'f18_backW');
    XF.world.addBox(-477.9, 1039.2, 7.8, 0.4, 0, fh, 'f18_backE');
    // 邻居院栅栏碰撞（整圈封死）
    NBS.forEach(function (n, i) {
      var x0 = n.cx - 18, x1 = n.cx + 18;
      XF.world.addBox(n.cx, 955.6, 36, 0.4, 0, fh, 'nb_f' + i);
      XF.world.addBox(n.cx, 1039.2, 36, 0.4, 0, fh, 'nb_b' + i);
      XF.world.addBox(x0, 997.4, 0.4, 87.2, 0, fh, 'nb_w' + i);
      XF.world.addBox(x1, 997.4, 0.4, 87.2, 0, fh, 'nb_e' + i);
    });
    // 门柱上的小木牌（面向北，走过步道可见）
    function gateSign(x, z, txt) {
      var m = signPlane(G, txt, 1.5, 0.34, x, 1.42, z - 0.24, Math.PI, { w: 360, h: 84, bg: '#f7efe0', fg: '#2a5a72', size: 46, border: true, borderColor: '#8fb8c8' });
      bb(G, x - 0.85, x + 0.85, 1.2, 1.64, z - 0.2, z - 0.16, MAT.frame, false);
      return m;
    }
    gateSign(-560, 955.6, '17 · 小方家');
    gateSign(-492, 955.6, '18 · 方方家');
    signPlane(G, '← 栖霞海滩', 2.0, 0.44, -551.6, 1.35, 1039.46, 0, { w: 420, h: 92, bg: '#f2fbfd', fg: '#1a6a8a', size: 48, border: true, borderColor: '#7ac0d8' });
    bb(G, -553.9, -549.3, 1.05, 1.65, 1039.4, 1039.46, MAT.frame, false);

    // ======================= 海滨路南侧人行道 → 沙滩（17/18 号正后方）=======================
    // 北侧人行道补一块（z 1039.2..1043.2）与南侧人行道（z 1057..1061.2）——补充到沙滩边缘
    bb(G, -1000, -440, 0.02, 0.07, 1039.2, 1043.2, new THREE.MeshStandardMaterial({ map: U.tex(T.paveCanvas, { repeat: [70, 1] }), color: 0xc8c0b2, roughness: 0.9 }), false);
    bb(G, -1000, -440, 0.02, 0.07, 1057.0, 1061.4, new THREE.MeshStandardMaterial({ map: U.tex(T.paveCanvas, { repeat: [70, 1.2] }), color: 0xc8c0b2, roughness: 0.9 }), false);
    // 海滩入口木牌 + 遮阳伞 / 沙滩巾 / 沙滩球（R14：伞和礁石挪到真正的窄沙带上，绿道只留木牌）
    signPlane(G, '栖霞海滩 · QIXIA BEACH', 3.2, 0.62, -549, 1.75, 1062.2, Math.PI, { w: 720, h: 140, bg: '#f2fbfd', fg: '#1a6a8a', size: 52, border: true, borderColor: '#7ac0d8' });
    bb(G, -550.7, -547.3, 0.05, 1.45, 1062.35, 1062.45, std(0x9a7a54, 0.8));
    (function () {
      var TR = XF.world.terrain; if (!TR || !TR.sd) return;
      function shoreZh(x) { var z = 1150; while (z < 1430 && !(TR.sd(x, z) > 0)) z += 1; return z; }
      function waterZh(x) { var z = shoreZh(x); while (z < 1460 && TR.heightAt(x, z) > -1.32) z += 1; return z; }
      [[-572, 0xf07a6a], [-556, 0x58b6d8], [-640, 0xf6c94e], [-476, 0x72c68a]].forEach(function (u, ui) {
        var ux = u[0], uz = shoreZh(ux) + (waterZh(ux) - shoreZh(ux)) * 0.40, uy = TR.heightAt(ux, uz);
        var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 8), std(0xe8e4da, 0.6)); pole.position.set(ux, uy + 1.25, uz); pole.castShadow = true; G.add(pole);
        var cone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.7, 12), std(u[1], 0.8)); cone.position.set(ux, uy + 2.6, uz); cone.castShadow = true; G.add(cone);
        var t1y = TR.heightAt(ux - 1.0, uz + 1.8) + 0.05;
        bb(G, ux - 1.0, ux + 0.1, t1y, t1y + 0.04, uz + 0.9, uz + 2.6, std(ui % 2 ? 0xf6ecd8 : 0x8fd0e0, 0.95), false);
        var t2y = TR.heightAt(ux + 0.7, uz + 2.4) + 0.05;
        bb(G, ux + 0.15, ux + 1.25, t2y, t2y + 0.04, uz + 1.6, uz + 3.3, std(ui % 2 ? 0xb8e0ec : 0xf6e0c8, 0.95), false);
      });
      var bz0 = shoreZh(-562) + (waterZh(-562) - shoreZh(-562)) * 0.42;
      var bball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), std(0xf4f4f4, 0.6)); bball.position.set(-562, TR.heightAt(-562, bz0) + 0.24, bz0); bball.castShadow = true; G.add(bball);
      // 水线礁石（半浸在浅水里）
      [[-520], [-600], [-452], [-470], [-580]].forEach(function (q, qi) {
        var rz = waterZh(q[0]) - 2.5 - (qi % 3) * 1.6, ry2 = TR.heightAt(q[0], rz);
        var rk = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 + (qi % 3) * 0.35, 1), std(0x9a968c, 0.95)); rk.position.set(q[0], Math.max(ry2, -1.4) + 0.32, rz); rk.scale.set(1.3, 0.55, 1.0); rk.rotation.y = qi * 1.1; rk.castShadow = true; G.add(rk);
      });
    })();
    if (XF.world.homeFx && XF.world.homeFx.init) {
      try { XF.world.homeFx.init(scene); } catch (eHF) { console.error('homeFx init failed', eHF); }
    }
  };

  H._t = 0;
  H.update = function (dt) {
    H._t += dt || 0.016;
    if (XF.world.homeFx && XF.world.homeFx.update) {
      try { XF.world.homeFx.update(dt || 0.016); } catch (eHU) { }
    }
    var t = H._t * 0.12;
    var night = (window.XF.sky && XF.sky.state) ? XF.sky.state.night : 0;
    for (var i = 0; i < H.pools.length; i++) {
      H.pools[i].uniforms.uTime.value = t;
      H.pools[i].uniforms.uNight.value = night;
      if (window.XF.sky && XF.sky.state && XF.sky.state.sunDir) H.pools[i].uniforms.uSun.value.copy(XF.sky.state.sunDir).normalize();
    }
    // R44：门扇开关动画（平滑开关，不瞬移）
    var dts = dt || 0.016;
    for (var di = 0; di < H.doors.length; di++) {
      var d = H.doors[di];
      if (d.k === d.target) continue;
      var step = dts * 4.6;
      if (Math.abs(d.target - d.k) <= step) d.k = d.target; else d.k += (d.target > d.k ? 1 : -1) * step;
      var e = d.k * d.k * (3 - 2 * d.k);
      if (d.kind === 'hinge') { d.pivot.rotation.y = d.rotC + (d.rotO - d.rotC) * e; }
      else { for (var pi = 0; pi < d.parts.length; pi++) { var p = d.parts[pi]; p.obj.position.x = p.x0 + (p.x1 - p.x0) * e; } }
    }
  };
})();
