/* 小方趣生活 · R78：6号岛 · 方岛国际机场（原型深圳宝安国际机场 T3 + 小说 3 第111–114章）
 * 双跑道 / 滑行道 / 停机坪 / 流线型银色航站楼（值机大厅·安检·候机厅·登机口）/ 塔台 / 机库 / 货运 /
 * 双层跨海高架 / 陆侧停车与机场专线 / FangActor 工作人员与旅客 / SK101 方岛→天空王国
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var W = XF.world = XF.world || {};
  var U = XF.util;
  var G = 0.66;
  var ISLE = { id: 6, x: 3800, z: 1600, rx: 1700, rz: 800, kind: 'airport', name: '6号岛 · 方岛国际机场' };
  var CX = ISLE.x, CZ = ISLE.z;
  var TX = CX - 180, TZ = CZ + 300;
  var SZ = TZ + 64, NZ = TZ - 62, FY = G + 0.18;
  var GATE_REL = [-180, -60, 60, 180];
  var AIRPORT_SKY = { x: 5250, z: -2375 };
  var built = false, flying = false;
  var AP = { isle: ISLE, built: false, flying: false, npcs: [], _treeKinds: [], _wApp: -1, flyToSky: null, flyToFang: null, boardSK101: null };
  XF.world.airport = AP;

  var MAT = {};
  function mats() {
    function std(c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.8 : r, metalness: m || 0 }); }
    MAT.sand = std(0xb8a074, 0.95);
    MAT.concrete = std(0x69747c, 0.9);
    MAT.asphalt = std(0x2a2f35, 0.88);
    MAT.taxi = std(0x333940, 0.9);
    MAT.apron = std(0x6c7780, 0.86);
    MAT.white = std(0xc8d1d7, 0.58, 0.06);
    MAT.silver = std(0x8e9ca7, 0.34, 0.34);
    MAT.steel = std(0x5e6b75, 0.42, 0.4);
    MAT.dark = std(0x232a31, 0.62, 0.15);
    MAT.blue = std(0x1c66a6, 0.5, 0.1);
    MAT.seat = std(0x275f93, 0.72);
    MAT.yellow = std(0xe3ba35, 0.62);
    MAT.whiteMark = std(0xeef1f2, 0.66);
    MAT.green = std(0x4f7f45, 0.94);
    MAT.trunk = std(0x6d4c33, 0.92);
    MAT.red = std(0xc8413a, 0.6);
    MAT.floor = std(0x7c8892, 0.3, 0.08);
    MAT.carpet = std(0x3f5263, 0.94);
    MAT.glass = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : new THREE.MeshStandardMaterial({ color: 0x9fd0e4, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
    MAT.snow = new THREE.MeshStandardMaterial({ color: 0xf1f6fb, roughness: 0.82 });
    MAT.leaf = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    MAT.planeWhite = std(0xd6dbdf, 0.36, 0.14);
    MAT.planeBlue = std(0x1668b0, 0.42, 0.1);
    MAT.planeDark = std(0x1d242b, 0.32, 0.25);
    MAT.planeMetal = std(0x86929a, 0.34, 0.5);
    MAT.busWhite = std(0xd4d9dc, 0.5, 0.08);
    MAT.busBlue = std(0x1e79bd, 0.5, 0.08);
    MAT.carYellow = std(0xe0b02a, 0.5, 0.08);
    MAT.carGreen = std(0x348a65, 0.5, 0.08);
    MAT.carRed = std(0xb9443b, 0.5, 0.08);
    MAT.carSilver = std(0x939ea6, 0.45, 0.15);
    MAT.carBlue = std(0x336da6, 0.5, 0.08);
    MAT.cyan = std(0x1a8a9c, 0.55, 0.1);
    MAT.orange = std(0xd97b2b, 0.6, 0.06);
    MAT.teal = std(0x2a9d8f, 0.6, 0.06);
  }

  function sc() { return W.scene || (XF.engine && XF.engine.scene); }
  function add(geo, mat, x, y, z, cast) {
    var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !!cast; m.receiveShadow = false;
    var s = sc(); if (s) s.add(m); return m;
  }
  function box(w, h, d, x, y, z, mat, cast) { return add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, cast); }
  function cyl(rt, rb, h, x, y, z, mat, seg, cast) { return add(new THREE.CylinderGeometry(rt, rb, h, seg || 14), mat, x, y, z, cast); }

  function Batch() { this.g = []; }
  Batch.prototype.push = function (g) { this.g.push(g); return this; };
  Batch.prototype.box = function (w, h, d, x, y, z, ry) { var g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); this.g.push(g); return this; };
  Batch.prototype.cyl = function (rt, rb, h, seg, x, y, z, rx, ry, rz) {
    var g = new THREE.CylinderGeometry(rt, rb, h, seg || 8);
    if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
    g.translate(x, y, z); this.g.push(g); return this;
  };
  Batch.prototype.geo = function (g, x, y, z, rx, ry, rz) {
    if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
    g.translate(x, y, z); this.g.push(g); return this;
  };
  Batch.prototype.mesh = function (mat, cast, recv) {
    if (!this.g.length) return null;
    var m = new THREE.Mesh(U.mergeGeoms(this.g), mat);
    m.castShadow = !!cast; m.receiveShadow = false;
    var s = sc(); if (s) s.add(m);
    for (var i = 0; i < this.g.length; i++) { if (this.g[i].dispose) this.g[i].dispose(); }
    this.g.length = 0; return m;
  };

  function canvasPlane(w, h, cw, ch, x, y, z, rotY, draw, single) {
    var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    draw(cv.getContext('2d'), cw, ch);
    var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    var geo = new THREE.PlaneGeometry(w, h);
    var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
    var s = sc();
    var m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.y = rotY || 0; if (s) s.add(m);
    if (!single) {
      var b = new THREE.Mesh(geo, mat);
      b.position.set(x, y, z); b.rotation.y = (rotY || 0) + Math.PI; if (s) s.add(b);
      m._back = b;
    }
    return m;
  }
  function sign(text, w, h, x, y, z, rotY, bg, fg, big) {
    return canvasPlane(w, h, 1024, Math.max(160, Math.round(1024 * h / w)), x, y, z, rotY, function (c, cw, ch) {
      c.fillStyle = bg || '#0f3f63'; c.fillRect(0, 0, cw, ch);
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 6; c.strokeRect(4, 4, cw - 8, ch - 8);
      c.fillStyle = fg || '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      // R93：按实际文字宽度自动缩字号，长英文招牌不再被画布裁切
      var fs = Math.floor(ch * (big || 0.5));
      c.font = '900 ' + fs + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      var tw = c.measureText(text).width;
      if (tw > cw * 0.92) { fs = Math.max(10, Math.floor(fs * cw * 0.92 / tw)); c.font = '900 ' + fs + 'px "Microsoft YaHei","PingFang SC",sans-serif'; }
      c.fillText(text, cw / 2, ch / 2 + ch * 0.02);
    });
  }
  function multiSign(lines, w, h, x, y, z, rotY, bg, fg, align) {
    return canvasPlane(w, h, 1024, Math.max(200, Math.round(1024 * h / w)), x, y, z, rotY, function (c, cw, ch) {
      c.fillStyle = bg || '#0f3f63'; c.fillRect(0, 0, cw, ch);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; c.strokeRect(3, 3, cw - 6, ch - 6);
      c.textAlign = align || 'center'; c.textBaseline = 'middle';
      var n = lines.length, step = ch / (n + 0.5);
      for (var i = 0; i < n; i++) {
        var ln = lines[i], fs = ln[1] || 0.5;
        c.fillStyle = ln[2] || fg || '#ffffff';
        c.font = '900 ' + Math.floor(step * fs * 1.4) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
        var tx = (align === 'left') ? cw * 0.05 : cw / 2;
        c.fillText(ln[0], tx, step * (i + 0.75));
      }
    });
  }
  function flightBoard(w, h, x, y, z, rotY) {
    return canvasPlane(w, h, 1400, 560, x, y, z, rotY, function (c, cw, ch) {
      c.fillStyle = '#0b1e2d'; c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#123b56'; c.fillRect(0, 0, cw, 86);
      c.fillStyle = '#ffe9a8'; c.textBaseline = 'middle'; c.textAlign = 'left';
      c.font = '900 52px "Microsoft YaHei","PingFang SC",sans-serif';
      c.fillText('出发 DEPARTURES', 34, 46);
      var cols = [['航班', 34], ['目的地', 250], ['计划', 640], ['登机口', 860], ['状态', 1080]];
      c.font = '700 30px "Microsoft YaHei",sans-serif'; c.fillStyle = '#8fb9cf';
      for (var i = 0; i < cols.length; i++) c.fillText(cols[i][0], cols[i][1], 136);
      var rows = [
        ['SK101', '天空王国', '09:40', 'B12', '正在值机', '#7dffb2'],
        ['SK102', '天空王国', '12:15', 'B15', '正点', '#ffe9a8'],
        ['SK105', '天空王国', '15:40', 'B13', '正点', '#ffe9a8'],
        ['SK108', '天空王国', '18:20', 'B14', '正点', '#ffe9a8']
      ];
      for (var r = 0; r < rows.length; r++) {
        var yy = 200 + r * 84;
        c.fillStyle = r === 0 ? 'rgba(40,130,180,.42)' : 'rgba(255,255,255,.04)';
        c.fillRect(16, yy - 36, cw - 32, 72);
        for (var k = 0; k < rows[r].length - 1; k++) {
          c.font = '700 34px "Microsoft YaHei",monospace';
          c.fillStyle = (k === 4) ? rows[r][5] : '#eef6fb';
          c.fillText(rows[r][k], cols[k][1], yy);
        }
      }
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2;
      for (var l = 0; l < 5; l++) { c.beginPath(); c.moveTo(20, 162 + l * 84); c.lineTo(cw - 20, 162 + l * 84); c.stroke(); }
    }, true);
  }

  // ---------- 岛体 ----------
  function baseIsle() {
    var body = add(new THREE.CylinderGeometry(1, 1.06, 3.2, 48), MAT.sand, CX, -1.0, CZ);
    body.scale.set(ISLE.rx, 1, ISLE.rz);
    var beach = add(new THREE.CircleGeometry(1, 48), MAT.sand, CX, 0.60, CZ); beach.rotation.x = -Math.PI / 2; beach.scale.set(ISLE.rx * 1.02, ISLE.rz * 1.02, 1);
    var top = add(new THREE.CircleGeometry(1, 56), MAT.concrete, CX, G, CZ); top.rotation.x = -Math.PI / 2; top.scale.set(ISLE.rx * 0.95, ISLE.rz * 0.955, 1);
    // 绿地
    box(960, 0.03, 76, CX - 200, G + 0.015, CZ + 645, MAT.green);
    add(new THREE.CircleGeometry(110, 22), MAT.green, CX - 1150, G + 0.02, CZ + 240).rotation.x = -Math.PI / 2;
    add(new THREE.CircleGeometry(100, 22), MAT.green, CX + 1150, G + 0.02, CZ + 260).rotation.x = -Math.PI / 2;
    // 礁石
    var rng = (function (s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(78006);
    for (var i = 0; i < 18; i++) {
      var a = i / 18 * Math.PI * 2 + rng() * 0.2, rr = 1.01 + rng() * 0.07;
      var rock = add(new THREE.DodecahedronGeometry(5 + rng() * 8, 0), MAT.concrete, CX + Math.cos(a) * ISLE.rx * rr, 0.4 + rng() * 1.4, CZ + Math.sin(a) * ISLE.rz * rr);
      rock.rotation.set(rng() * 3, rng() * 3, rng() * 3); rock.scale.y = 0.6;
    }
  }

  // ---------- 跑道 / 滑行道 / 停机坪 ----------
  function runway(cz, len, wid, numA, numB) {
    box(len + 30, 0.05, wid + 14, CX, G + 0.02, cz, MAT.concrete);
    box(len, 0.04, wid, CX, G + 0.045, cz, MAT.asphalt);
    var wm = new Batch(), ym = new Batch();
    var y = G + 0.07;
    // 边线（黄） + 中心虚线（白）
    wm.box(len - 8, 0.02, 0.6, CX, y, cz + wid / 2 - 1.6);
    wm.box(len - 8, 0.02, 0.6, CX, y, cz - wid / 2 + 1.6);
    for (var x = -len / 2 + 40; x <= len / 2 - 40; x += 44) wm.box(22, 0.02, 0.9, CX + x, y, cz);
    // 中线附近黄色滑行引导线
    ym.box(len - 120, 0.02, 0.35, CX, y, cz + wid / 2 - 4.2);
    ym.box(len - 120, 0.02, 0.35, CX, y, cz - wid / 2 + 4.2);
    // 跑道入口斑马线
    [-1, 1].forEach(function (s) {
      for (var k = -3; k <= 3; k++) {
        wm.box(28, 0.02, 1.9, CX + s * (len / 2 - 26), y, cz + k * 5.6);
        wm.box(14, 0.02, 1.6, CX + s * (len / 2 - 74), y, cz + k * 5.6);
      }
    });
    wm.mesh(MAT.whiteMark, false, false);
    ym.mesh(MAT.yellow, false, false);
    // 跑道号（09 / 27），贴地画布
    function numberPlane(txt, z, x, rot) {
      var m = canvasPlane(26, 26, 256, 256, x, y + 0.03, z, 0, function (c, cw, ch) {
        c.clearRect(0, 0, cw, ch); c.fillStyle = '#f4f6f7'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '900 170px "Arial Black",sans-serif'; c.fillText(txt, cw / 2, ch / 2 + 8);
      }, true);
      m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.material.transparent = true; m.renderOrder = 2; return m;
    }
    numberPlane(numA, cz, CX - len / 2 + 118, Math.PI / 2);
    numberPlane(numB, cz, CX + len / 2 - 118, -Math.PI / 2);
  }
  function airfield() {
    // 草坪条（跑道/滑行道/机坪之间）
    box(2520, 0.03, 46, CX, G + 0.03, CZ - 385, MAT.green, false);
    box(2440, 0.03, 40, CX, G + 0.03, CZ - 276, MAT.green, false);
    box(2360, 0.03, 50, CX - 40, G + 0.03, CZ - 160, MAT.green, false);
    box(2560, 0.03, 56, CX, G + 0.03, CZ - 500, MAT.green, false);
    runway(CZ - 430, 2500, 45, '09', '27');
    runway(CZ - 230, 2400, 45, '09', '27');
    // 滑行道
    var tb = new Batch();
    tb.box(2200, 0.04, 23, CX, G + 0.045, CZ - 330);
    tb.box(2000, 0.04, 23, CX - 80, G + 0.045, CZ - 105);
    [-1000, -520, -60, 420, 880].forEach(function (dx) {
      tb.box(23, 0.04, 330, CX + dx, G + 0.04, CZ - 280);
      tb.box(23, 0.04, 130, CX + dx, G + 0.04, CZ - 160);
    });
    tb.mesh(MAT.taxi, false, false);
    var yb = new Batch();
    yb.box(2140, 0.02, 0.4, CX, G + 0.075, CZ - 330);
    yb.box(1940, 0.02, 0.4, CX - 80, G + 0.075, CZ - 105);
    [-1000, -520, -60, 420, 880].forEach(function (dx) {
      yb.box(0.4, 0.02, 320, CX + dx, G + 0.075, CZ - 280);
      yb.box(0.4, 0.02, 120, CX + dx, G + 0.075, CZ - 160);
    });
    yb.mesh(MAT.yellow, false, false);
    // 停机坪
    box(1600, 0.04, 320, CX - 200, G + 0.025, CZ + 70, MAT.apron);
    // 机位引导线
    var ab = new Batch();
    [TX - 60, TX + 180, CX + 480].forEach(function (gx, i) {
      ab.box(0.5, 0.02, 250, gx, G + 0.06, CZ + 150);
      ab.box(30, 0.02, 0.5, gx, G + 0.06, CZ + 260);
      ab.box(0.5, 0.02, 70, gx - 9, G + 0.06, CZ + 245);
      ab.box(0.5, 0.02, 70, gx + 9, G + 0.06, CZ + 245);
    });
    ab.mesh(MAT.yellow, false, false);
    // 停机坪灯杆
    var pb = new Batch(), bl = new Batch();
    for (var i = 0; i < 6; i++) {
      var lx = CX - 700 + i * 260;
      [-40, 230].forEach(function (dz) {
        pb.cyl(0.16, 0.24, 22, 7, lx, G + 11, CZ + dz);
        bl.box(3.2, 0.4, 0.9, lx, G + 22.1, CZ + dz);
      });
    }
    pb.mesh(MAT.steel, false, false);
    bl.mesh(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), false, false);
  }

  // ---------- 航站楼 ----------
  function roofY(z) { var a = Math.min(1, Math.abs(z) / 80); return 14.5 * Math.pow(Math.cos(a * Math.PI / 2), 0.85); }
  function vaultGeo(len, halfW, rise, segs, rows) {
    var pos = [], idx = [], uvs = [];
    for (var i = 0; i <= segs; i++) {
      var x = -len / 2 + len * i / segs;
      for (var j = 0; j <= rows; j++) {
        var t = j / rows, z = -halfW + 2 * halfW * t, a = Math.min(1, Math.abs(z) / halfW);
        pos.push(x, rise * Math.pow(Math.cos(a * Math.PI / 2), 0.85), z);
        uvs.push(i / segs, t);
      }
    }
    for (var p = 0; p < segs; p++) for (var q = 0; q < rows; q++) {
      var a0 = p * (rows + 1) + q, b0 = a0 + 1, c0 = a0 + rows + 1, d0 = c0 + 1;
      idx.push(a0, c0, b0, b0, c0, d0);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  function buildTerminal() {
    var bWhite = new Batch(), bDark = new Batch(), bSteel = new Batch(), bGlass = new Batch(), bSeat = new Batch(), bBlue = new Batch();

    // 地坪 + 玻璃幕墙 + 立柱
    box(592, 0.18, SZ - NZ, TX, G + 0.09, (SZ + NZ) / 2, MAT.floor);
    if (W.addPad) W.addPad(TX - 296, TX + 296, NZ, SZ, FY, 'airport_hall');
    box(560, 0.02, 54, TX, FY + 0.012, TZ - 30, MAT.carpet);
    var bJoint = new Batch();
    for (var jx = TX - 280; jx <= TX + 280; jx += 20) bJoint.box(0.14, 0.02, SZ - NZ - 2, jx, FY + 0.006, (SZ + NZ) / 2);
    for (var jz = TZ - 50; jz <= TZ + 50; jz += 20) bJoint.box(590, 0.02, 0.14, TX, FY + 0.006, jz);
    bJoint.mesh(MAT.steel, false, false);

    // 南立面（陆侧）：中央 18m 入口
    var segL = { x0: TX - 292, x1: TX - 9 }, segR = { x0: TX + 9, x1: TX + 292 };
    [segL, segR].forEach(function (sg) {
      var w = sg.x1 - sg.x0, cx = (sg.x0 + sg.x1) / 2;
      bGlass.box(w, 13.6, 0.16, cx, FY + 6.8, SZ);
      W.addBox && W.addBox(cx, SZ, w, 0.5, G - 0.5, FY + 14.2, 'airport_wall');
    });
    for (var sx = TX - 290; sx <= TX + 290; sx += 10) {
      if (Math.abs(sx - TX) < 10) continue;
      if (Math.abs(Math.abs(sx - TX) - 9) < 1.2) continue;
      bWhite.box(0.42, 13.8, 0.5, sx, FY + 6.9, SZ);
    }
    [4.6, 9.2, 13.7].forEach(function (hh) { bWhite.box(583, 0.28, 0.42, TX, FY + hh, SZ); });
    bWhite.box(20, 14.4, 0.6, TX - 9.6, FY + 7.2, SZ); bWhite.box(20, 14.4, 0.6, TX + 9.6, FY + 7.2, SZ);
    bWhite.box(585, 1.4, 0.8, TX, FY + 14.2, SZ);

    // 北立面（空侧）：4 个登机口开口（宽 10m）
    var nSegs = [[-292, -185], [-175, -65], [-55, 55], [65, 175], [185, 292]];
    nSegs.forEach(function (sg) {
      var x0 = TX + sg[0], x1 = TX + sg[1], w = x1 - x0, cx = (x0 + x1) / 2;
      bGlass.box(w, 13.6, 0.16, cx, FY + 6.8, NZ);
      W.addBox && W.addBox(cx, NZ, w, 0.5, G - 0.5, FY + 14.2, 'airport_wall');
      for (var mx = Math.ceil(x0 / 10) * 10; mx <= x1; mx += 10) {
        if (GATE_REL.some(function (g) { return Math.abs(TX + g - mx) < 5.8; })) continue;
        bWhite.box(0.42, 13.8, 0.5, mx, FY + 6.9, NZ);
      }
      bWhite.box(w, 0.28, 0.42, cx, FY + 4.6, NZ);
      bWhite.box(w, 0.28, 0.42, cx, FY + 9.2, NZ);
    });
    bWhite.box(585, 1.4, 0.8, TX, FY + 14.2, NZ);
    GATE_REL.forEach(function (g, gi) {
      var gx = TX + g;
      bWhite.box(0.5, 3.4, 0.7, gx - 5.3, FY + 1.7, NZ); bWhite.box(0.5, 3.4, 0.7, gx + 5.3, FY + 1.7, NZ);
      bWhite.box(11.1, 0.5, 0.7, gx, FY + 3.5, NZ);
      bGlass.box(0.14, 3.0, 2.2, gx - 6.2, FY + 1.5, NZ - 0.6); bGlass.box(0.14, 3.0, 2.2, gx + 6.2, FY + 1.5, NZ - 0.6);
      sign('B' + (12 + gi), 5.5, 1.5, gx, FY + 4.4, NZ + 0.5, 0, '#0f3f63', '#ffe9a8', 0.62);
    });
    // 东西山墙
    [-1, 1].forEach(function (s) {
      var wx = TX + s * 296.6;
      bWhite.box(0.7, 14.4, SZ - NZ + 0.6, wx, FY + 7.0, (SZ + NZ) / 2);
      W.addBox && W.addBox(wx, (SZ + NZ) / 2, 0.7, SZ - NZ, G - 0.5, FY + 14.4, 'airport_wall');
    });

    // 屋顶（流线拱壳）+ 天窗带 + 拱肋
    var roofMat = new THREE.MeshStandardMaterial({ color: 0x7f93a2, roughness: 0.3, metalness: 0.42, side: THREE.DoubleSide });
    var roofBase = G + 15.2;
    var roof = add(vaultGeo(640, 80, 14.5, 24, 16), roofMat, TX, roofBase, TZ + 1, false);
    roof.receiveShadow = false;
    var skyMat = new THREE.MeshBasicMaterial({ color: 0xdcebf7 });
    for (var k = 0; k < 5; k++) {
      var oz = -36 + k * 18;
      var yy = roofBase + roofY(oz) - 0.34;
      var dd = (roofY(oz + 0.6) - roofY(oz - 0.6)) / 1.2;
      var sky = new THREE.Mesh(new THREE.BoxGeometry(560, 0.08, 5.4), skyMat);
      sky.position.set(TX, yy, TZ + 1 + oz); sky.rotation.x = -Math.atan(dd); sc().add(sky);
    }
    // 南/北檐口饰带 + 大招牌
    bWhite.box(644, 2.0, 1.0, TX, roofBase + 0.2, TZ + 81.0);
    bWhite.box(644, 2.0, 1.0, TX, roofBase + 0.2, TZ - 79.0);
    // 拱肋（室内可见钢架）
    var ribs = [];
    for (var ri = 0; ri < 12; ri++) {
      var rx = TX - 275 + ri * 50;
      var rg = vaultGeo(0.55, 73, 12.6, 1, 14); rg.translate(rx, G + 15.0, TZ + 1);
      ribs.push(rg);
    }
    var ribMesh = add(U.mergeGeoms(ribs), MAT.steel, 0, 0, 0, false);
    for (var rj = 0; rj < ribs.length; rj++) { if (ribs[rj].dispose) ribs[rj].dispose(); }

    // 立柱
    var colXs = [-250, -200, -150, -100, -50, 50, 100, 150, 200, 250];
    colXs.forEach(function (dx) {
      bSteel.cyl(0.78, 0.86, 14.4, 12, TX + dx, FY + 7.2, TZ + 14);
      W.addCircle && W.addCircle(TX + dx, TZ + 14, 0.95, G - 0.5, G + 16, 'airport_col');
    });
    [-230, -160, -90, 90, 160, 230].forEach(function (dx) {
      bSteel.cyl(0.78, 0.86, 14.4, 12, TX + dx, FY + 7.2, TZ - 36);
      W.addCircle && W.addCircle(TX + dx, TZ - 36, 0.95, G - 0.5, G + 16, 'airport_col');
    });

    // 入口雨棚
    bWhite.box(46, 0.5, 12, TX, G + 6.4, SZ + 6, 0);
    bSteel.cyl(0.55, 0.65, 6.2, 10, TX - 19, G + 3.1, SZ + 10.5);
    bSteel.cyl(0.55, 0.65, 6.2, 10, TX + 19, G + 3.1, SZ + 10.5);
    W.addCircle && W.addCircle(TX - 19, SZ + 10.5, 0.75, G - 0.5, G + 6.5, 'airport_post');
    W.addCircle && W.addCircle(TX + 19, SZ + 10.5, 0.75, G - 0.5, G + 6.5, 'airport_post');
    box(26, 0.18, 6, TX, G + 0.09, SZ + 3.4, MAT.concrete, false);
    // R93：原「出发/到达」旧入口牌由航站楼前多层立交（buildViaduct）统一布置在落客平台与到达雨棚上

    // 航站楼招牌（南/北）
    sign('方岛国际机场', 92, 8.2, TX, roofBase + 3.2, TZ + 82.2, 0, '#0f3f63', '#ffffff', 0.52);
    sign('FANGDAO INTERNATIONAL AIRPORT', 120, 3.6, TX, roofBase - 1.4, TZ + 82.2, 0, '#123f57', '#cfe8f5', 0.56);
    sign('方岛国际机场', 92, 8.2, TX, roofBase + 3.2, TZ - 80.2, Math.PI, '#0f3f63', '#ffffff', 0.52);

    // ---- 值机大厅（南半区）----
    var islands = [-230, -155, -80, 90, 165];
    var isleNames = ['A', 'B', 'C', 'D', 'E'];
    islands.forEach(function (dx, i) {
      var x = TX + dx, z = TZ + 37;
      bWhite.box(28, 1.15, 4.4, x, FY + 0.575, z);
      bSteel.box(28.5, 0.12, 4.8, x, FY + 1.2, z);
      bBlue.box(27.6, 0.34, 0.2, x, FY + 0.95, z + 2.24);
      bDark.box(27.6, 2.5, 0.32, x, FY + 1.5, z - 5.4);
      bDark.box(29.6, 0.84, 2.5, x, FY + 0.44, z + 4.2);
      bSteel.box(30, 0.14, 0.26, x, FY + 0.9, z + 2.92);
      bSteel.box(30, 0.14, 0.26, x, FY + 0.9, z + 5.48);
      // 传送带上的行李
      for (var sg = 0; sg < 3; sg++) {
        var sx2 = x - 10 + ((i * 7 + sg * 9) % 20);
        bBlue.box(1.0, 0.62, 0.7, sx2, FY + 1.17, z + 4.2, 0.2 * sg);
        bWhite.box(1.0, 0.1, 0.7, sx2, FY + 1.5, z + 4.2, 0.2 * sg);
      }
      W.addBox && W.addBox(x, z + 0.8, 29.4, 10.4, G - 0.5, FY + 1.6, 'airport_counter');
      // 值机岛吊牌
      sign(isleNames[i] + ' 值机岛 · CHECK-IN', 17, 2.4, x, FY + 6.6, z + 2.3, 0, '#1b5d8c', '#ffffff', 0.5);
      bSteel.cyl(0.06, 0.06, 2.6, 5, x - 5, FY + 8.9, z + 2.3);
      bSteel.cyl(0.06, 0.06, 2.6, 5, x + 5, FY + 8.9, z + 2.3);
    });
    // 值机大厅航班大屏
    flightBoard(50, 20, TX + 128, FY + 10.4, TZ + 18, 0);
    bSteel.cyl(0.08, 0.08, 6.0, 5, TX + 106, FY + 14.0, TZ + 18);
    bSteel.cyl(0.08, 0.08, 6.0, 5, TX + 150, FY + 14.0, TZ + 18);
    // 问询台
    bWhite.box(14, 1.1, 3.0, TX - 120, FY + 0.55, TZ + 20);
    bSteel.box(14.4, 0.12, 3.4, TX - 120, FY + 1.16, TZ + 20);
    sign('问询 · INFORMATION', 12, 1.8, TX - 120, FY + 4.2, TZ + 21.6, 0, '#1b5d8c', '#e8f4fb', 0.52);
    W.addBox && W.addBox(TX - 120, TZ + 20, 14.4, 3.4, G - 0.5, FY + 1.3, 'airport_info');

    // ---- 安检区（中部 z=TZ+2..8）----
    var lanes = [-36, -12, 12, 36];
    lanes.forEach(function (dx, i) {
      var x = TX + dx, z = TZ + 6;
      bDark.box(2.6, 0.92, 1.8, x, FY + 0.46, z);
      bSteel.box(2.7, 0.1, 1.9, x, FY + 0.95, z);
      bDark.box(2.2, 0.1, 1.4, x, FY + 1.12, z);
      bWhite.box(0.9, 0.28, 0.6, x, FY + 1.2, z);
      // 金属探测门
      var az = TZ + 2.6;
      bSteel.box(0.34, 2.5, 0.34, x - 0.95, FY + 1.25, az);
      bSteel.box(0.34, 2.5, 0.34, x + 0.95, FY + 1.25, az);
      bSteel.box(2.3, 0.34, 0.4, x, FY + 2.55, az);
      bBlue.box(2.0, 0.3, 0.1, x, FY + 2.55, az + 0.24);
      W.addBox && W.addBox(x, z, 2.9, 2.0, G - 0.5, FY + 1.1, 'airport_xray');
    });
    bGlass.box(12, 1.6, 0.1, TX - 24, FY + 0.8, TZ + 10); bGlass.box(12, 1.6, 0.1, TX + 24, FY + 0.8, TZ + 10);
    W.addBox && W.addBox(TX - 24, TZ + 10, 12, 0.4, G - 0.5, FY + 1.7, 'airport_rail');
    W.addBox && W.addBox(TX + 24, TZ + 10, 12, 0.4, G - 0.5, FY + 1.7, 'airport_rail');
    sign('安全检查 · SECURITY', 26, 3.2, TX, FY + 6.4, TZ + 5, 0, '#123f57', '#ffe9a8', 0.5);

    // ---- 候机厅（北半区）----
    var seatBlocks = [-255, -200, -40, 45, 190, 255];
    seatBlocks.forEach(function (dx) {
      var x = TX + dx;
      [-34, -25, -16, -7].forEach(function (dz) {
        bSeat.box(26, 0.42, 1.0, x, FY + 0.44, TZ + dz);
        bSeat.box(26, 0.62, 0.18, x, FY + 0.78, TZ + dz - 0.5);
        bSteel.box(26.4, 0.08, 0.12, x, FY + 0.22, TZ + dz);
      });
      W.addBox && W.addBox(x, TZ - 20.5, 26.8, 29.4, G - 0.5, FY + 0.9, 'airport_seats');
    });
    // 登机口柜台 + 标识
    GATE_REL.forEach(function (g, gi) {
      var gx = TX + g;
      bWhite.box(8, 1.1, 2.2, gx + 15, FY + 0.55, TZ - 55);
      bSteel.box(8.3, 0.1, 2.5, gx + 15, FY + 1.15, TZ - 55);
      bDark.box(6.5, 2.0, 0.2, gx + 15, FY + 2.2, TZ - 56.4);
      W.addBox && W.addBox(gx + 15, TZ - 55, 8.4, 2.6, G - 0.5, FY + 1.3, 'airport_gatedesk');
      sign('B' + (12 + gi) + ' 登机口', 9, 1.8, gx + 15, FY + 3.8, TZ - 56.3, 0, '#1b5d8c', '#ffffff', 0.56);
    });
    // 登机口 B12 大屏（SK101）
    multiSign([
      ['SK101   方岛 → 天空王国', 0.62, '#ffffff'],
      ['计划起飞 09:40   ·   正在登机', 0.5, '#7dffb2'],
      ['登机口 B12   ·   请在廊桥入口出示登机牌', 0.42, '#ffe9a8']
    ], 30, 7.4, TX - 60, FY + 6.2, NZ + 0.55, 0, '#0b1e2d', '#ffffff', 'center');
    bSteel.cyl(0.06, 0.06, 2.2, 5, TX - 72, FY + 10.4, NZ + 0.55);
    bSteel.cyl(0.06, 0.06, 2.2, 5, TX - 48, FY + 10.4, NZ + 0.55);

    // 登机廊桥（B12 / B15）
    [TX - 60, TX + 180].forEach(function (gx, bi) {
      var cz = TZ - 86;
      bSteel.cyl(3.4, 3.4, 4.4, 14, gx, FY + 2.0, TZ - 65);
      bWhite.box(4.4, 3.6, 40, gx, FY + 2.1, cz);
      bGlass.box(0.14, 1.6, 36, gx - 2.22, FY + 2.6, cz);
      bGlass.box(0.14, 1.6, 36, gx + 2.22, FY + 2.6, cz);
      bWhite.box(5.2, 3.9, 4.8, gx, FY + 2.05, TZ - 105.5);
      bGlass.box(0.14, 1.4, 3.2, gx - 2.62, FY + 2.6, TZ - 105.5);
      bGlass.box(0.14, 1.4, 3.2, gx + 2.62, FY + 2.6, TZ - 105.5);
      for (var pz = TZ - 84; pz >= TZ - 102; pz -= 9) {
        bSteel.cyl(0.34, 0.42, 2.2, 8, gx - 1.7, FY - 0.3, pz);
        bSteel.cyl(0.34, 0.42, 2.2, 8, gx + 1.7, FY - 0.3, pz);
        W.addCircle && W.addCircle(gx - 1.7, pz, 0.5, G - 0.5, FY + 2.6, 'airport_jbp');
        W.addCircle && W.addCircle(gx + 1.7, pz, 0.5, G - 0.5, FY + 2.6, 'airport_jbp');
      }
      // 廊桥通到机舱门的地面标线
      box(0.35, 0.02, 40, gx, G + 0.06, TZ - 110, MAT.yellow);
    });

    // 室内标识
    multiSign([['出发 DEPARTURES', 0.6, '#ffffff'], ['值机 CHECK-IN  ·  安检 SECURITY  ·  候机厅 AIRSIDE', 0.4, '#cfe8f5']], 34, 6.2, TX, FY + 7.4, SZ - 8, 0, '#123f57', '#ffffff', 'center');
    bSteel.cyl(0.06, 0.06, 4.6, 5, TX - 13, FY + 12.6, SZ - 8); bSteel.cyl(0.06, 0.06, 4.6, 5, TX + 13, FY + 12.6, SZ - 8);
    sign('候机厅 · AIRSIDE', 16, 2.2, TX - 245, FY + 4.4, TZ - 50, 0, '#1b5d8c', '#ffffff', 0.5);

    // 檐口蓝饰带 + 室内高棚灯带
    bBlue.box(585, 0.55, 0.3, TX, FY + 13.2, SZ + 0.3);
    bBlue.box(585, 0.55, 0.3, TX, FY + 13.2, NZ - 0.3);
    var bLight = new Batch();
    for (var lx = TX - 270; lx <= TX + 270; lx += 45) {
      [-32, 0, 30].forEach(function (lz) {
        bLight.box(16, 0.22, 0.7, lx, G + 13.6, TZ + 1 + lz);
      });
    }
    bLight.mesh(new THREE.MeshBasicMaterial({ color: 0xfff6dc }), false, false);

    bWhite.mesh(MAT.white, true, true);
    bSteel.mesh(MAT.steel, true, true);
    bGlass.mesh(MAT.glass, false, false);
    bSeat.mesh(MAT.seat, false, true);
    bBlue.mesh(MAT.blue, false, true);
    bDark.mesh(MAT.dark, true, true);
  }

  // ---------- 飞机 ----------
  function finG(pts, depth) {
    var sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    var g = new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: false, steps: 1 });
    g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2);
    return g;
  }
  function airliner(b, x, z) {
    var y = G + 5.25;
    // 机身
    b.white.cyl(2.65, 2.65, 40, 14, x, y, z, Math.PI / 2, 0, 0);
    b.white.geo(new THREE.ConeGeometry(2.65, 6.2, 14), x, y, z + 23.1, Math.PI / 2, 0, 0);
    b.white.geo(new THREE.ConeGeometry(2.3, 9.0, 14), x, y + 0.55, z - 24.5, -Math.PI / 2, 0, 0);
    // 蓝色腰线
    b.blue.box(0.08, 0.72, 36, x + 2.62, y - 0.85, z);
    b.blue.box(0.08, 0.72, 36, x - 2.62, y - 0.85, z);
    b.blue.box(0.08, 0.5, 15, x + 2.35, y - 1.9, z + 5);
    b.blue.box(0.08, 0.5, 15, x - 2.35, y - 1.9, z + 5);
    // 舷窗
    b.dark.box(0.09, 0.56, 33, x + 2.63, y + 0.58, z);
    b.dark.box(0.09, 0.56, 33, x - 2.63, y + 0.58, z);
    b.dark.box(2.4, 0.7, 0.12, x, y + 1.25, z + 21.2);
    // 垂尾 + 平尾
    b.blue.geo(finG([[-5.2, 0], [2.8, 0], [5.8, 8.8], [3.6, 8.8]], 0.6), x, y + 2.25, z - 18.5);
    b.white.geo(new THREE.BoxGeometry(11, 0.3, 2.8), x + 5.4, y + 1.1, z - 23.2, 0, 0.22, 0.06);
    b.white.geo(new THREE.BoxGeometry(11, 0.3, 2.8), x - 5.4, y + 1.1, z - 23.2, 0, -0.22, -0.06);
    // 主翼
    var wgR = new THREE.BoxGeometry(17, 0.45, 4.4); wgR.translate(8.5, 0, 0); b.white.geo(wgR, x + 2.0, y - 1.0, z + 1.2, 0, 0.42, 0.06);
    var wgL = new THREE.BoxGeometry(17, 0.45, 4.4); wgL.translate(8.5, 0, 0); b.white.geo(wgL, x - 2.0, y - 1.0, z + 1.2, 0, Math.PI - 0.42, -0.06);
    b.blue.box(1.4, 0.7, 1.2, x + 17.8, y - 0.1, z - 5.0, 0.42);
    b.blue.box(1.4, 0.7, 1.2, x - 17.8, y - 0.1, z - 5.0, -0.42);
    // 发动机
    [1, -1].forEach(function (s) {
      b.metal.cyl(1.3, 1.42, 5.4, 12, x + s * 6.6, y - 2.1, z + 1.0, Math.PI / 2, 0, 0);
      b.dark.cyl(1.12, 1.12, 0.25, 12, x + s * 6.6, y - 2.1, z + 3.75, Math.PI / 2, 0, 0);
      b.white.box(0.5, 1.5, 2.6, x + s * 6.6, y - 1.0, z + 0.4);
    });
    // 起落架
    [[0, 0, 17, 1.9], [-1.8, 0, -3, 2.9], [1.8, 0, -3, 2.9], [-1.8, 0, 1.5, 2.9], [1.8, 0, 1.5, 2.9]].forEach(function (q) {
      var sy = (q[3] === 1.9) ? 1.3 : 0.95;
      b.metal.cyl(0.16, 0.16, Math.max(1.4, q[3] - 0.6), 7, x + q[0], G + 0.6 + (q[3] - 0.6) / 2, z + q[2]);
      b.dark.cyl(0.62, 0.62, 0.5, 12, x + q[0] - 0.55, G + 0.62, z + q[2], 0, 0, Math.PI / 2);
      b.dark.cyl(0.62, 0.62, 0.5, 12, x + q[0] + 0.55, G + 0.62, z + q[2], 0, 0, Math.PI / 2);
    });
  }
  function buildPlanes() {
    var B = { white: new Batch(), blue: new Batch(), dark: new Batch(), metal: new Batch() };
    var spots = [[TX - 60, TZ - 134], [TX + 180, TZ - 134], [CX + 480, TZ - 130]];
    spots.forEach(function (sp) {
      airliner(B, sp[0], sp[1]);
      W.addBox && W.addBox(sp[0], sp[1], 34, 46, G - 0.5, G + 12, 'airport_plane');
    });
    B.white.mesh(MAT.planeWhite, true, true);
    B.blue.mesh(MAT.planeBlue, true, true);
    B.metal.mesh(MAT.planeMetal, true, true);
    B.dark.mesh(MAT.planeDark, false, true);
    // 摆渡车 / 行李牵引车 / 加油车（停机坪）
    var vb = new Batch(), vw = new Batch();
    function serviceCar(x, z, len) {
      vw.box(2.2, 1.5, len, x, G + 1.0, z);
      vb.box(2.24, 0.5, len - 0.8, x, G + 0.9, z);
      vw.box(2.0, 0.8, 1.2, x, G + 0.75, z + len / 2 - 0.9);
      for (var w = -1; w <= 1; w += 2) for (var d = -1; d <= 1; d += 2) {
        vb.cyl(0.42, 0.42, 0.3, 10, x + w * 1.12, G + 0.42, z + d * (len / 2 - 1.0), 0, 0, Math.PI / 2);
      }
    }
    serviceCar(TX - 20, TZ - 70, 5.5);
    serviceCar(TX + 70, TZ - 95, 7.5);
    serviceCar(TX - 140, TZ - 75, 6.0);
    vb.mesh(MAT.dark, false, true); vw.mesh(MAT.white, true, true);
  }

  // ---------- 塔台 / 机库 / 货运 / 油库 ----------
  function buildSupport() {
    // 塔台
    var twx = CX + 210, twz = CZ + 310;
    box(36, 9, 26, twx, G + 4.5, twz, MAT.white, true);
    box(38, 0.6, 28, twx, G + 9.2, twz, MAT.silver);
    cyl(4.2, 7.6, 58, twx, G + 38.2, twz, MAT.white, 14, true);
    cyl(8.2, 8.2, 0.9, twx, G + 67.5, twz, MAT.silver, 16);
    cyl(11.2, 9.6, 7.2, twx, G + 71.6, twz, MAT.glass, 16);
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2;
      box(0.3, 7.2, 0.3, twx + Math.cos(a) * 10.4, G + 71.6, twz + Math.sin(a) * 10.4, MAT.steel);
    }
    cyl(12.6, 11.4, 1.6, twx, G + 76.0, twz, MAT.white, 16);
    cyl(0.26, 0.3, 11, twx, G + 82.2, twz, MAT.red, 8);
    add(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a4a }), twx, G + 88.1, twz);
    W.addCircle && W.addCircle(twx, twz, 17, G - 0.5, G + 12, 'airport_tower');
    sign('方岛塔台 TWR', 16, 2.6, twx, G + 11.6, twz + 13.4, 0, '#123f57', '#ffe9a8', 0.52);

    // 机库
    var hx = CX - 1280, hz = CZ + 320;
    box(170, 20, 110, hx, G + 10, hz, MAT.silver, true);
    var arch = new THREE.Mesh(new THREE.CylinderGeometry(56, 56, 170, 16, 1, false, 0, Math.PI), MAT.white);
    arch.rotation.z = Math.PI / 2; arch.rotation.y = 0; arch.position.set(hx, G + 20, hz); sc().add(arch);
    box(120, 15, 1.2, hx, G + 7.5, hz + 55.4, MAT.dark);
    sign('方岛航空 · 机库 HANGAR', 54, 5.2, hx, G + 23.8, hz + 56.6, 0, '#123f57', '#ffffff', 0.5);
    W.addBox && W.addBox(hx, hz, 172, 112, G - 0.5, G + 24, 'airport_hangar');

    // 货运站
    var kx = CX - 940, kz = CZ + 560;
    box(120, 14, 60, kx, G + 7, kz, MAT.white, true);
    box(124, 1.2, 64, kx, G + 14.6, kz, MAT.blue);
    box(34, 6, 1.0, kx - 20, G + 3.2, kz + 30.4, MAT.dark);
    box(34, 6, 1.0, kx + 24, G + 3.2, kz + 30.4, MAT.dark);
    sign('航空货运 CARGO', 44, 4.8, kx, G + 10.2, kz + 30.9, 0, '#1b5d8c', '#ffffff', 0.52);
    W.addBox && W.addBox(kx, kz, 122, 62, G - 0.5, G + 15, 'airport_cargo');

    // 油库
    var fx = CX - 1300, fz = CZ + 200;
    [-22, 0, 22].forEach(function (dx) {
      cyl(9, 9, 14, fx + dx, G + 7, fz, MAT.white, 16, true);
      add(new THREE.SphereGeometry(9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.white, fx + dx, G + 14, fz);
    });
    W.addCircle && W.addCircle(fx, fz, 40, G - 0.5, G + 15, 'airport_fuel');
    // 雷达
    var rx = CX - 1420, rz = CZ - 40;
    cyl(0.5, 0.7, 26, rx, G + 13, rz, MAT.steel, 8);
    var dish = add(new THREE.SphereGeometry(6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.white, rx, G + 27, rz);
    dish.rotation.x = -0.7;
    W.addCircle && W.addCircle(rx, rz, 3, G - 0.5, G + 30, 'airport_radar');
  }

  // ---------- 陆侧：广场 / 停车 / 大巴 / 出租车 / 行道树 ----------
  function buildLandside() {
    // 广场
    box(760, 0.06, 72, TX, G + 0.03, TZ + 100, MAT.concrete);
    // 停车场
    var pkz = TZ + 240;
    box(860, 0.05, 190, TX, G + 0.025, pkz, MAT.asphalt);
    // 车位线
    var wl = new Batch();
    for (var row = 0; row < 4; row++) {
      var zz = TZ + 165 + row * 46;
      for (var x = -400; x <= 400; x += 18) {
        wl.box(0.25, 0.02, 20, TX + x, G + 0.06, zz);
      }
      wl.box(820, 0.02, 0.25, TX, G + 0.06, zz - 10);
      wl.box(820, 0.02, 0.25, TX, G + 0.06, zz + 10);
    }
    wl.mesh(MAT.whiteMark, false, false);
    // 停靠车辆（按颜色合批）
    var carB = { y: new Batch(), g: new Batch(), r: new Batch(), s: new Batch(), b: new Batch(), d: new Batch(), w: new Batch() };
    var rng = (function (s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(88006);
    function addCar(x, z, bodyKey, len) {
      var L = len || 4.6, w = 1.9, h = 1.0;
      var bb = carB[bodyKey] || carB.s;
      bb.box(w, h, L, x, G + 0.78, z);
      bb.box(w - 0.2, 0.78, L * 0.52, x, G + 1.62, z - 0.2);
      carB.d.box(w - 0.3, 0.5, L * 0.5 + 0.06, x, G + 1.64, z - 0.2);
      for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
        carB.d.cyl(0.36, 0.36, 0.26, 10, x + sx * 0.95, G + 0.4, z + sz * L * 0.3, 0, 0, Math.PI / 2);
      }
    }
    var keys = ['y', 'g', 'r', 's', 'b', 'w'];
    var nCar = 0;
    for (var r2 = 0; r2 < 4; r2++) {
      for (var c2 = 0; c2 < 8; c2++) {
        if (rng() < 0.36) continue;
        var cxp = TX - 380 + c2 * 100 + (rng() - 0.5) * 6, czp = TZ + 165 + r2 * 46 + (rng() < 0.5 ? -4 : 4);
        addCar(cxp, czp, keys[nCar % keys.length]);
        W.addBox && W.addBox(cxp, czp, 2.6, 5.2, G - 0.5, G + 1.9, 'airport_car');
        nCar++;
      }
    }
    keys.forEach(function (k) { if (k === 'd') return; carB[k].mesh(k === 'y' ? MAT.carYellow : k === 'g' ? MAT.carGreen : k === 'r' ? MAT.carRed : k === 'b' ? MAT.carBlue : MAT.carSilver, false, true); });
    carB.d.mesh(MAT.dark, false, true);

    // 机场大巴 × 3 + 出租车 × 4
    var bus = new Batch(), busW = new Batch(), busD = new Batch();
    [[TX + 150, TZ + 120], [TX + 190, TZ + 120], [TX - 360, TZ + 120]].forEach(function (p) {
      var x = p[0], z = p[1];
      busW.box(3.0, 3.0, 11.5, x, G + 2.1, z);
      bus.box(3.04, 0.62, 11.54, x, G + 1.4, z);
      busD.box(3.08, 1.05, 9.6, x, G + 2.7, z);
      busW.box(0.9, 0.9, 1.2, x, G + 3.55, z);
      for (var wx = -1; wx <= 1; wx += 2) for (var wz = -1; wz <= 1; wz += 2) {
        busD.cyl(0.62, 0.62, 0.34, 12, x + wx * 1.42, G + 0.68, z + wz * 3.6, 0, 0, Math.PI / 2);
      }
      W.addBox && W.addBox(x, z, 3.6, 12, G - 0.5, G + 3.8, 'airport_bus');
    });
    bus.mesh(MAT.busBlue, false, true); busW.mesh(MAT.busWhite, true, true); busD.mesh(MAT.busBlue, false, true);
    var txB = new Batch(), txD = new Batch();
    for (var t = 0; t < 4; t++) {
      var txp = TX - 300 + t * 22, tzp = TZ + 116;
      txB.box(1.9, 0.95, 4.5, txp, G + 0.78, tzp);
      txB.box(1.7, 0.72, 2.2, txp, G + 1.58, tzp - 0.15);
      txD.box(1.76, 0.46, 2.26, txp, G + 1.6, tzp - 0.15);
      for (var sx3 = -1; sx3 <= 1; sx3 += 2) for (var sz3 = -1; sz3 <= 1; sz3 += 2) {
        txD.cyl(0.34, 0.34, 0.26, 10, txp + sx3 * 0.95, G + 0.4, tzp + sz3 * 1.4, 0, 0, Math.PI / 2);
      }
      W.addBox && W.addBox(txp, tzp, 2.6, 5.2, G - 0.5, G + 1.8, 'airport_taxi');
    }
    txB.mesh(MAT.carYellow, false, true); txD.mesh(MAT.dark, false, true);

    // 机场大巴候车亭
    var bz = TZ + 136;
    box(20, 0.4, 5.5, TX - 250, G + 3.6, bz, MAT.white, true);
    box(0.4, 3.6, 0.4, TX - 259, G + 1.8, bz, MAT.steel);
    box(0.4, 3.6, 0.4, TX - 241, G + 1.8, bz, MAT.steel);
    box(12, 0.12, 1.0, TX - 254, G + 0.6, bz - 1.8, MAT.wood || MAT.concrete);
    sign('机场大巴 · 方岛学院 / 方岛市区', 18, 2.2, TX - 250, G + 4.5, bz + 2.9, 0, '#1b5d8c', '#ffe9a8', 0.44);
    W.addCircle && W.addCircle(TX - 259, bz, 0.5, G - 0.5, G + 4, 'airport_post');
    W.addCircle && W.addCircle(TX - 241, bz, 0.5, G - 0.5, G + 4, 'airport_post');

    // 出租车指示牌（小说 3：出租车/巴士指示牌）
    var tb = new Batch(), tbulb = new Batch();
    tb.cyl(0.12, 0.16, 5.4, 8, TX - 318, G + 2.7, bz);
    tbulb.box(2.4, 1.4, 0.2, TX - 318, G + 5.8, bz);
    tb.mesh(MAT.steel, false, false); tbulb.mesh(MAT.blue, false, false);
    sign('出租车 TAXI', 7, 1.3, TX - 318, G + 5.8, bz + 0.16, 0, '#123f57', '#ffe9a8', 0.56);
    sign('巴士 BUS · 机场专线', 16, 2.0, TX - 250, G + 5.9, bz + 3.4, 0, '#123f57', '#e8f4fb', 0.5);

    // 灯杆（广场 + 停车场）
    var lp = new Batch(), lb = new Batch();
    for (var l = 0; l < 10; l++) {
      var lx2 = TX - 360 + l * 80;
      if (Math.abs(lx2 - TX) < 16) continue;
      // R93：原 TZ+86 一排灯杆让位给出发落客平台，统一移到到达车道南侧 TZ+143
      lb.box(0.5, 0.16, 1.6, lx2, G + 9.05, TZ + 143);
      lp.cyl(0.09, 0.13, 9, 7, lx2, G + 4.5, TZ + 143);
      W.addCircle && W.addCircle(lx2, TZ + 143, 0.24, G - 0.5, G + 9, 'airport_lamp');
    }
    lp.mesh(MAT.steel, false, false);
    lb.mesh(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), false, false);
  }

  // ---------- 机场岛树木（棕榈 / 阔叶，冬季覆雪或枯枝） ----------
  function limbG(ax, ay, az, bx, by, bz, r1, r2, seg) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
    var g = new THREE.CylinderGeometry(r2, r1, len, seg || 6);
    g.translate(0, len / 2, 0);
    // 同 props.js：r128 BufferGeometry 无 applyQuaternion，用 Matrix4 旋转，避免整座机场岛建树时崩掉
    var q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
    g.translate(ax, ay, az); return g;
  }
  function blobG(r, x, y, z, sx, sy, sz, seed) {
    var g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, rr = U.rng(seed || 7);
    for (var i = 0; i < p.count; i++) { var k = 0.86 + rr() * 0.28; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    g.computeVertexNormals(); g.scale(sx || 1, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz); g.translate(x, y, z); return g;
  }
  function frondG(len, w, x, y, ang, droop) {
    var g = new THREE.BoxGeometry(w, len, 0.07); g.translate(0, len / 2, 0); g.rotateX(Math.PI * 0.5 + droop); g.rotateY(ang); g.translate(x, y, 0); return g;
  }
  function buildTrees() {
    var rng = (function (s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(99006);
    var palms = [], broads = [];
    for (var i = 0; i < 12; i++) {
      var dx = -330 + i * 60;
      if (Math.abs(dx) < 26) continue;
      // R93：北排棕榈原在 TZ+93（出发落客平台位置），改排到到达车道南侧 TZ+134
      palms.push({ x: TX + dx, z: TZ + 134, s: 0.88 + (i % 3) * 0.07 });
      if (i % 2 === 0) palms.push({ x: TX + dx + 30, z: TZ + 147, s: 0.82 + (i % 4) * 0.06 });
    }
    // R93：物流园绿化（西侧绿带 + 货运大道南侧行道树）
    for (var k3 = 0; k3 < 6; k3++) broads.push({ x: 4121, z: 1990 + k3 * 40, s: 0.8 + rng() * 0.2 });
    for (var k4 = 0; k4 < 5; k4++) broads.push({ x: 4170 + k4 * 78, z: 2249, s: 0.82 + rng() * 0.2 });
    // 东西两侧绿岛
    for (var j = 0; j < 12; j++) {
      var a = j / 12 * Math.PI * 2;
      palms.push({ x: CX - 1150 + Math.cos(a) * (70 + (j % 3) * 18), z: CZ + 240 + Math.sin(a) * (55 + (j % 2) * 14), s: 0.85 + rng() * 0.25 });
      broads.push({ x: CX + 1150 + Math.cos(a + 0.4) * (62 + (j % 3) * 16), z: CZ + 260 + Math.sin(a + 0.4) * (48 + (j % 2) * 12), s: 0.9 + rng() * 0.3 });
    }
    for (var k = 0; k < 5; k++) broads.push({ x: CX - 1150 + Math.cos(k * 1.3) * 38, z: CZ + 240 + Math.sin(k * 1.3) * 32, s: 0.85 + rng() * 0.25 });
    // 南侧绿带
    for (var k2 = 0; k2 < 12; k2++) broads.push({ x: CX - 630 + k2 * 80 + (rng() - 0.5) * 12, z: CZ + 645 + (rng() - 0.5) * 34, s: 0.9 + rng() * 0.35 });
    var specs = {
      palm: { decid: false, list: palms, build: function (p) {
        var bx = 0, by = 0;
        for (var k = 0; k < 5; k++) {
          var nx = 0.6 * Math.pow((k + 1) / 5, 1.6), ny = 6.0 * (k + 1) / 5;
          p.trunk.push(limbG(bx, by, 0, nx, ny, 0, 0.24 - k * 0.025, 0.21 - k * 0.022, 7)); bx = nx; by = ny;
        }
        for (var f = 0; f < 9; f++) p.leaf.push(frondG(2.5 + (f % 2) * 0.3, 0.46, bx, by, f / 9 * Math.PI * 2, 0.2 + (f % 3) * 0.16));
        p.snow.push(blobG(1.05, bx, by + 0.42, 0, 1.05, 0.32, 1.05, 301));
      } },
      broad: { decid: true, list: broads, build: function (p) {
        p.trunk.push(limbG(0, 0, 0, 0, 3.3, 0, 0.23, 0.14, 7));
        p.trunk.push(limbG(0, 2.2, 0, 1.2, 3.8, 0.4, 0.1, 0.05, 6));
        p.trunk.push(limbG(0, 2.4, 0, -1.15, 4.0, -0.45, 0.1, 0.05, 6));
        p.leaf.push(blobG(2.05, 0, 4.6, 0, 1.05, 0.86, 1.05, 311));
        p.leaf.push(blobG(1.45, 1.55, 4.05, 0.45, 1, 0.9, 1, 312));
        p.leaf.push(blobG(1.4, -1.5, 4.15, -0.5, 1, 0.9, 1, 313));
        p.bare.push(limbG(0.5, 2.9, 0.2, 1.8, 4.9, 0.7, 0.05, 0.02, 5));
        p.bare.push(limbG(-0.45, 2.95, -0.2, -1.7, 5.0, -0.6, 0.05, 0.02, 5));
        p.snow.push(blobG(1.85, 0, 5.1, 0, 1, 0.42, 1, 321));
        p.snow.push(blobG(1.15, 1.55, 4.55, 0.45, 1, 0.44, 1, 322));
        p.snow.push(blobG(1.1, -1.5, 4.6, -0.5, 1, 0.42, 1, 323));
      } }
    };
    var colors = { palm: [[0.18, 0.42, 0.16], [0.32, 0.57, 0.24]], broad: [[0.15, 0.34, 0.14], [0.29, 0.53, 0.23]] };
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), e = new THREE.Euler(), col = new THREE.Color();
    Object.keys(specs).forEach(function (key) {
      var def = specs[key], list = def.list; if (!list.length) return;
      var parts = { trunk: [], leaf: [], snow: [], bare: [] }; def.build(parts);
      function inst(geoms, mat, useColor) {
        if (!geoms.length) return null;
        var geo = U.mergeGeoms(geoms);
        for (var g = 0; g < geoms.length; g++) { if (geoms[g].dispose) geoms[g].dispose(); }
        var im = new THREE.InstancedMesh(geo, mat, list.length);
        im.castShadow = true; im.receiveShadow = false;
        for (var i = 0; i < list.length; i++) {
          var tt = list[i], s = tt.s || 1;
          var h = Math.abs(Math.sin(tt.x * 7.13 + tt.z * 3.77) * 43758.5453) % 1;
          e.set(0, h * 6.283, 0); q.setFromEuler(e);
          m4.compose(p3.set(tt.x, G, tt.z), q, s3.set(s, s, s));
          im.setMatrixAt(i, m4);
          if (useColor) {
            var c0 = colors[key][0], c1 = colors[key][1], u = ((h * 91.7) % 1 + 1) % 1;
            col.setRGB(c0[0] + (c1[0] - c0[0]) * u, c0[1] + (c1[1] - c0[1]) * u, c0[2] + (c1[2] - c0[2]) * u);
            im.setColorAt(i, col);
          }
          W.addCircle && W.addCircle(tt.x, tt.z, 0.42 * s, G - 0.5, G + 5.5, 'airport_tree');
        }
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        sc().add(im); return im;
      }
      var trunkMesh = inst(parts.trunk, MAT.trunk, false);
      var leafMesh = inst(parts.leaf, MAT.leaf, true);
      var snowMesh = inst(parts.snow, MAT.snow, false);
      var bareMesh = inst(parts.bare, MAT.trunk, false);
      if (snowMesh) snowMesh.visible = false;
      if (bareMesh) bareMesh.visible = false;
      AP._treeKinds.push({ decid: def.decid, leaf: leafMesh, snow: snowMesh, bare: bareMesh });
    });
    applyTreeWinter(XF.world.seasons ? (XF.world.seasons.winter || 0) : 0);
  }
  function applyTreeWinter(w) {
    var snowy = (w || 0) >= 0.32;
    for (var i = 0; i < AP._treeKinds.length; i++) {
      var v = AP._treeKinds[i];
      if (v.decid) {
        if (v.leaf) { v.leaf.visible = !snowy; v.leaf.userData.ownerHidden = snowy; }
        if (v.bare) { v.bare.visible = snowy; v.bare.userData.ownerHidden = !snowy; }
        if (v.snow) { v.snow.visible = snowy; v.snow.userData.ownerHidden = !snowy; }
      } else {
        if (v.leaf) { v.leaf.userData.ownerHidden = false; }
        if (v.snow) { v.snow.visible = snowy; v.snow.userData.ownerHidden = !snowy; }
      }
    }
  }

  // ---------- R93：航站楼前多层立交（上层出发落客 / 地面到达接客环线 / 货运匝道） ----------
  var INT = {
    A: { x: 1500, z: 1000 }, J0: { x: TX - 360, z: TZ + 62 }, YU: G + 11.0, YD: G + 7.0,
    deckX0: TX - 275, deckX1: TX + 295, deckZ: TZ + 88, deckW: 20,
    arrZ: TZ + 119, eastX: TX + 460, westX: TX - 530, southZ: TZ + 332, roadX1: 4640
  };
  function buildViaduct() {
    var A = INT.A, J0 = INT.J0, YU = INT.YU, YD = INT.YD;
    var deck = new Batch(), rail = new Batch(), mark = new Batch(), pil = new Batch(), blueB = new Batch(), lightB = new Batch(), road = new Batch();
    var carW = new Batch(), carB = new Batch(), carR = new Batch(), carD = new Batch();
    function yawOf(x1, z1, x2, z2) { return Math.atan2(-(z2 - z1), x2 - x1); }
    function flat(x1, z1, x2, z2, y, w, h, batch) {
      var dx = x2 - x1, dz = z2 - z1, l = Math.sqrt(dx * dx + dz * dz);
      (batch || deck).box(l, h || 0.9, w, (x1 + x2) / 2, y, (z1 + z2) / 2, yawOf(x1, z1, x2, z2));
      return l;
    }
    function ramp(x1, z1, y1, x2, z2, y2, w, h) {
      var dx = x2 - x1, dz = z2 - z1, hz = Math.sqrt(dx * dx + dz * dz), dy = y2 - y1;
      var l = Math.sqrt(hz * hz + dy * dy), pitch = Math.atan2(dy, hz);
      deck.geo(new THREE.BoxGeometry(l, h || 0.9, w), (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, 0, yawOf(x1, z1, x2, z2), pitch);
    }
    function edgeRail(x1, z1, y1, x2, z2, y2, w, side, batch) {
      var dx = x2 - x1, dz = z2 - z1, hz = Math.sqrt(dx * dx + dz * dz), dy = y2 - y1;
      var l = Math.sqrt(hz * hz + dy * dy), pitch = Math.atan2(dy, hz), yy = yawOf(x1, z1, x2, z2);
      var nx = -dz / hz, nz = dx / hz, off = (w / 2 - 0.22) * side;
      (batch || rail).geo(new THREE.BoxGeometry(l, 0.95, 0.36), (x1 + x2) / 2 + nx * off, (y1 + y2) / 2 + 0.98, (z1 + z2) / 2 + nz * off, 0, yy, pitch);
    }
    function piers(x1, z1, y1, x2, z2, y2, step, w) {
      var dx = x2 - x1, dz = z2 - z1, l = Math.sqrt(dx * dx + dz * dz), nx = -dz / l, nz = dx / l;
      for (var d = step * 0.6; d < l - 8; d += step) {
        var t = d / l, px = x1 + dx * t, pz = z1 + dz * t, top = y1 + (y2 - y1) * t - 0.45;
        if (top < G + 1.4) continue;
        var h = top + 0.8;
        [-1, 1].forEach(function (s) {
          var off = (w / 2 - 2.0) * s;
          pil.cyl(1.55, 2.1, h, 10, px + nx * off, top - h / 2, pz + nz * off);
        });
        pil.box(w * 0.84, 0.9, 2.6, px, top - 0.2, pz, yawOf(x1, z1, x2, z2));
      }
    }
    function dashes(x1, z1, x2, z2, y, dash, gap, w) {
      var dx = x2 - x1, dz = z2 - z1, l = Math.sqrt(dx * dx + dz * dz), yy = yawOf(x1, z1, x2, z2);
      for (var d = 6; d < l - 6; d += dash + gap) {
        var t = (d + dash / 2) / l;
        mark.box(dash, 0.06, w || 0.34, x1 + dx * t, y, z1 + dz * t, yy);
      }
    }
    function car(x, z, y, ry, bodyBatch) {
      bodyBatch.box(1.9, 0.95, 4.5, x, y, z, ry);
      bodyBatch.box(1.7, 0.72, 2.2, x, y + 0.8, z, ry);
      carD.box(1.76, 0.46, 2.26, x, y + 0.82, z, ry);
      for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
        var lx = sx * 0.95, lz = sz * 1.4, cs = Math.cos(ry), sn = Math.sin(ry);
        carD.cyl(0.34, 0.34, 0.26, 10, x + lx * cs + lz * sn, y - 0.38, z - lx * sn + lz * cs, 0, ry, Math.PI / 2);
      }
    }

    // 1) 主高架：方岛市区跨海 → 航站楼前（上层，出发方向）
    flat(A.x, A.z, J0.x, J0.z, YU, 18, 0.9);
    edgeRail(A.x, A.z, YU, J0.x, J0.z, YU, 18, 1);
    edgeRail(A.x, A.z, YU, J0.x, J0.z, YU, 18, -1);
    piers(A.x, A.z, YU, J0.x, J0.z, YU, 78, 18);
    (function () {
      var dx = J0.x - A.x, dz = J0.z - A.z, l = Math.sqrt(dx * dx + dz * dz), nx = -dz / l, nz = dx / l, yy = yawOf(A.x, A.z, J0.x, J0.z);
      [-1, 1].forEach(function (s) {
        rail.box(l - 8, 0.06, 0.34, (A.x + J0.x) / 2 + nx * 8.2 * s, YU + 0.49, (A.z + J0.z) / 2 + nz * 8.2 * s, yy);
      });
    })();
    dashes(A.x, A.z, J0.x, J0.z, YU + 0.49, 9, 11, 0.4);

    // 2) 出发匝道：主桥 → 落客平台（下坡）
    var P1 = { x: INT.deckX0, z: INT.deckZ };
    ramp(J0.x, J0.z, YU, P1.x, P1.z, YD, 18, 0.9);
    edgeRail(J0.x, J0.z, YU, P1.x, P1.z, YD, 18, 1);
    edgeRail(J0.x, J0.z, YU, P1.x, P1.z, YD, 18, -1);
    (function () {
      var dx = P1.x - J0.x, dz = P1.z - J0.z, hz = Math.sqrt(dx * dx + dz * dz), dy = YD - YU;
      var l = Math.sqrt(hz * hz + dy * dy), pitch = Math.atan2(dy, hz), yy = yawOf(J0.x, J0.z, P1.x, P1.z);
      mark.geo(new THREE.BoxGeometry(l - 4, 0.06, 0.4), (J0.x + P1.x) / 2, (YU + YD) / 2 + 0.49, (J0.z + P1.z) / 2, 0, yy, pitch);
      var top = YD - 0.45, h = top + 0.8;
      pil.cyl(1.5, 1.9, h, 10, (J0.x + P1.x) / 2, top - h / 2, (J0.z + P1.z) / 2);
    })();

    // 3) 出发落客平台（Deck，上层出发）
    var dX0 = INT.deckX0, dX1 = INT.deckX1, dZ = INT.deckZ, dW = INT.deckW, dTop = YD + 0.45, pZ = dW / 2 - 0.21;
    flat(dX0, dZ, dX1, dZ, YD, dW, 0.9);
    W.addBox && W.addBox((dX0 + dX1) / 2, dZ, dX1 - dX0, dW, dTop - 0.55, dTop, 'airport_deck');
    blueB.box(dX1 - dX0 + 4, 0.95, 0.3, (dX0 + dX1) / 2, YD - 0.02, dZ + dW / 2 + 0.18);
    // 南侧护栏（给两处楼梯口留缺口）+ 北侧整段护栏 + 东西端护栏（给端头楼梯留口）
    var cuts = [[TX - 120 - 4.3, TX - 120 + 4.3], [TX + 120 - 4.3, TX + 120 + 4.3]];
    (function () {
      var segs = [], cur = dX0 + 0.3;
      cuts.forEach(function (c) { segs.push([cur, c[0]]); cur = c[1]; });
      segs.push([cur, dX1 - 0.3]);
      segs.forEach(function (sg) {
        var w = sg[1] - sg[0], cx = (sg[0] + sg[1]) / 2;
        rail.box(w, 1.15, 0.42, cx, dTop + 0.57, dZ + pZ);
        W.addBox && W.addBox(cx, dZ + pZ, w, 0.5, dTop, dTop + 1.4, 'airport_parapet');
      });
      rail.box(dX1 - dX0 - 0.6, 1.15, 0.42, (dX0 + dX1) / 2, dTop + 0.57, dZ - pZ);
      W.addBox && W.addBox((dX0 + dX1) / 2, dZ - pZ, dX1 - dX0 - 0.6, 0.5, dTop, dTop + 1.4, 'airport_parapet');
      [dX0, dX1].forEach(function (ex) {
        [dZ - 7.0, dZ + 7.0].forEach(function (zz) {
          rail.box(0.42, 1.15, 5.8, ex, dTop + 0.57, zz);
          W.addBox && W.addBox(ex, zz, 0.5, 5.8, dTop, dTop + 1.4, 'airport_parapet');
        });
      });
    })();
    // 平台标线：白边线 + 黄中线虚线 + 落客车位
    [dZ - 8.6, dZ + 8.6].forEach(function (zz) { rail.box(dX1 - dX0 - 10, 0.06, 0.32, (dX0 + dX1) / 2, dTop + 0.02, zz); });
    dashes(dX0 + 6, dZ, dX1 - 6, dZ, dTop + 0.03, 8, 10, 0.36);
    [TX - 210, TX - 150, TX - 90, TX + 30, TX + 90, TX + 150, TX + 210].forEach(function (bx) {
      [-4.6, 4.6].forEach(function (o) { rail.box(0.28, 0.05, 5.4, bx + o, dTop + 0.025, dZ + 5.6); });
    });
    // 平台立柱 + 横梁
    for (var cxp = dX0 + 32; cxp <= dX1 - 30; cxp += 62) {
      var colTop = YD - 0.45, colH = colTop + 0.8;
      [-6.4, 6.4].forEach(function (oz) {
        pil.cyl(0.72, 0.82, colH, 10, cxp, colTop - colH / 2, dZ + oz);
        W.addCircle && W.addCircle(cxp, dZ + oz, 0.95, G - 0.5, YD, 'airport_col');
      });
      pil.box(3.4, 0.7, 17.2, cxp, YD - 0.8, dZ);
    }
    // 平台灯杆
    [TX - 230, TX - 160, TX - 60, TX + 40, TX + 150, TX + 230].forEach(function (lx) {
      pil.cyl(0.11, 0.15, 5.6, 8, lx, dTop + 2.8, dZ + pZ - 0.02);
      rail.box(0.4, 0.16, 1.6, lx, dTop + 5.66, dZ + pZ - 0.82);
      lightB.box(0.5, 0.12, 1.3, lx, dTop + 5.55, dZ + pZ - 0.9);
    });
    // 平台招牌（南立面）
    sign('出发 DEPARTURES · 落客层', 46, 3.4, TX - 40, dTop + 2.95, dZ + pZ + 0.36, 0, '#0f3f63', '#ffffff', 0.5);
    sign('值机大厅 · 下楼梯 ↓', 22, 2.4, TX + 170, dTop + 2.55, dZ + pZ + 0.36, 0, '#123f57', '#ffe9a8', 0.5);
    // 平台停靠车（落客位）
    car(TX - 140, dZ + 5.7, dTop + 0.78, Math.PI / 2, carB); W.addBox && W.addBox(TX - 140, dZ + 5.7, 5.4, 2.4, dTop - 0.2, dTop + 1.9, 'airport_car');
    car(TX + 90, dZ + 5.7, dTop + 0.78, Math.PI / 2, carW); W.addBox && W.addBox(TX + 90, dZ + 5.7, 5.4, 2.4, dTop - 0.2, dTop + 1.9, 'airport_car');
    car(TX + 210, dZ + 5.7, dTop + 0.78, Math.PI / 2, carR); W.addBox && W.addBox(TX + 210, dZ + 5.7, 5.4, 2.4, dTop - 0.2, dTop + 1.9, 'airport_car');

    // 平台楼梯（可实际走上去/走下来：台阶 19 级，每级 0.39m 在角色可跨步高内）
    function stairSouth(xc) {
      var n = 19, rise = (dTop - (G + 0.08)) / n, run = 0.6, w = 8.2, z0 = dZ + dW / 2;
      for (var i = 0; i < n; i++) {
        var top = dTop - (i + 1) * rise, zc = z0 + i * run + run / 2, h = top - G + 0.35;
        deck.box(w, h, run + 0.02, xc, G - 0.35 + h / 2, zc);
        W.addBox && W.addBox(xc, zc, w, run + 0.02, G - 0.5, top, 'airport_step');
      }
      var l = n * run, yBot = G + 0.08, yMid = (dTop + yBot) / 2, zMid = z0 + l / 2, pitch = Math.atan2(dTop - yBot, l);
      var ls = Math.sqrt(l * l + (dTop - yBot) * (dTop - yBot));
      [-1, 1].forEach(function (s) {
        var gx = xc + s * (w / 2 + 0.18);
        deck.geo(new THREE.BoxGeometry(0.42, 1.15, ls), gx, yMid + 0.25, zMid, pitch, 0, 0);
        rail.geo(new THREE.BoxGeometry(0.1, 0.1, ls), gx, yMid + 1.15, zMid, pitch, 0, 0);
        W.addBox && W.addBox(gx, zMid, 0.5, l, yBot, dTop + 1.3, 'airport_stairwall');
      });
    }
    function stairSide(xTop, dir) {
      var n = 19, rise = (dTop - (G + 0.08)) / n, run = 0.6, w = 8.2;
      for (var i = 0; i < n; i++) {
        var top = dTop - (i + 1) * rise, xc2 = xTop + dir * (i * run + run / 2), h = top - G + 0.35;
        deck.box(run + 0.02, h, w, xc2, G - 0.35 + h / 2, dZ);
        W.addBox && W.addBox(xc2, dZ, run + 0.02, w, G - 0.5, top, 'airport_step');
      }
      var l = n * run, yBot = G + 0.08, yMid = (dTop + yBot) / 2, xMid = xTop + dir * l / 2, pitch = Math.atan2(dTop - yBot, l);
      var ls = Math.sqrt(l * l + (dTop - yBot) * (dTop - yBot));
      [-1, 1].forEach(function (s) {
        var gz = dZ + s * (w / 2 + 0.18);
        deck.geo(new THREE.BoxGeometry(ls, 1.15, 0.42), xMid, yMid + 0.25, gz, 0, 0, -dir * pitch);
        rail.geo(new THREE.BoxGeometry(ls, 0.1, 0.1), xMid, yMid + 1.15, gz, 0, 0, -dir * pitch);
        W.addBox && W.addBox(xMid, gz, l, 0.5, yBot, dTop + 1.3, 'airport_stairwall');
      });
    }
    stairSouth(TX - 120); stairSouth(TX + 120);
    stairSide(dX0, -1); stairSide(dX1, 1);

    // 到达出口雨棚（地面层，出发平台正下方偏东）
    var acX = TX + 150;
    rail.box(46, 0.42, 10.5, acX, G + 5.15, SZ + 5.2);
    blueB.box(46.4, 0.5, 0.3, acX, G + 5.15, SZ + 10.5);
    [-18, 18].forEach(function (dx) {
      pil.cyl(0.4, 0.48, 4.95, 10, acX + dx, G + 2.48, SZ + 9.4);
      W.addCircle && W.addCircle(acX + dx, SZ + 9.4, 0.6, G - 0.5, G + 5.4, 'airport_post');
    });
    sign('到达 ARRIVALS · 行李提取 / 接客', 40, 3.0, acX, G + 6.9, SZ + 10.8, 0, '#14506e', '#e8f4fb', 0.5);

    // 4) 地面到达接客环线（下层）：航站楼前接客车道 + 东/西连接路 + 南侧货运大道
    var aZ = INT.arrZ, ly = G + 0.055;
    flat(INT.westX, aZ, INT.eastX, aZ, ly, 18, 0.07, road);
    flat(INT.eastX, aZ, INT.eastX, INT.southZ, ly, 16, 0.07, road);
    flat(INT.westX, aZ, INT.westX, INT.southZ, ly, 16, 0.07, road);
    flat(INT.westX, INT.southZ, INT.roadX1, INT.southZ, ly, 14, 0.07, road);
    flat(3040, 2172, INT.westX, 2172, ly, 14, 0.07, road);
    // 道路标线
    dashes(INT.westX + 8, aZ, INT.eastX - 8, aZ, G + 0.1, 6, 6, 0.34);
    dashes(INT.westX, aZ + 8, INT.westX, INT.southZ - 8, G + 0.1, 6, 6, 0.34);
    dashes(INT.eastX, aZ + 8, INT.eastX, INT.southZ - 8, G + 0.1, 6, 6, 0.34);
    dashes(INT.westX + 8, INT.southZ, INT.roadX1 - 8, INT.southZ, G + 0.1, 8, 8, 0.4);
    [aZ - 8.4, aZ + 8.4].forEach(function (zz) {
      rail.box(INT.eastX - INT.westX - 10, 0.05, 0.3, (INT.westX + INT.eastX) / 2, G + 0.1, zz);
    });
    // 到达车道门架（到达 / 出发 指引）
    [TX - 170, TX + 170].forEach(function (gx) {
      [aZ - 11.5, aZ + 11.5].forEach(function (gz) {
        pil.cyl(0.38, 0.46, 7.4, 10, gx, G + 3.7, gz);
        W.addCircle && W.addCircle(gx, gz, 0.6, G - 0.5, G + 7.6, 'airport_post');
      });
      rail.box(1.0, 0.9, 25.2, gx, G + 7.6, aZ);
    });
    sign('到达 ARRIVALS · 接客 / 大巴 / 出租车', 22, 2.6, TX - 170, G + 6.6, aZ, Math.PI / 2, '#14506e', '#e8f4fb', 0.48);
    sign('出发 DEPARTURES · 落客平台', 22, 2.6, TX + 170, G + 6.6, aZ, -Math.PI / 2, '#0f3f63', '#ffffff', 0.48);
    // 到达车道上的车（接客中）
    [[TX - 70, aZ - 4.4, carW], [TX + 55, aZ - 4.4, carB], [TX + 230, aZ - 4.4, carR]].forEach(function (q) {
      car(q[0], q[1], G + 0.09 + 0.78, Math.PI / 2, q[2]);
      W.addBox && W.addBox(q[0], q[1], 5.4, 2.4, G, G + 1.9, 'airport_car');
    });

    // 5) 货运匝道：主高架 B0 分流 → 下坡至地面 → 货运大道 → 物流园
    var B0 = { x: A.x + (J0.x - A.x) * 0.74, z: A.z + (J0.z - A.z) * 0.74 };
    var Bm = { x: 2930, z: 1950 }, B1 = { x: 3040, z: 2172 };
    ramp(B0.x, B0.z, YU, Bm.x, Bm.z, G + 5.4, 16, 0.9);
    ramp(Bm.x, Bm.z, G + 5.4, B1.x, B1.z, G - 0.15, 16, 0.9);
    edgeRail(B0.x, B0.z, YU, Bm.x, Bm.z, G + 5.4, 16, 1); edgeRail(B0.x, B0.z, YU, Bm.x, Bm.z, G + 5.4, 16, -1);
    edgeRail(Bm.x, Bm.z, G + 5.4, B1.x, B1.z, G - 0.15, 16, 1); edgeRail(Bm.x, Bm.z, G + 5.4, B1.x, B1.z, G - 0.15, 16, -1);
    piers(B0.x, B0.z, YU, Bm.x, Bm.z, G + 5.4, 46, 16);
    piers(Bm.x, Bm.z, G + 5.4, B1.x, B1.z, G - 0.15, 60, 16);
    // 分流点前门架：出发直行 / 货运右转
    (function () {
      var t = 0.66, G0x = A.x + (J0.x - A.x) * t, G0z = A.z + (J0.z - A.z) * t;
      var dx = J0.x - A.x, dz = J0.z - A.z, l = Math.sqrt(dx * dx + dz * dz), nx = -dz / l, nz = dx / l;
      var yaw = yawOf(A.x, A.z, J0.x, J0.z);
      [-11.5, 11.5].forEach(function (o) {
        var px = G0x + nx * o, pz = G0z + nz * o, h = YU + 7.3;
        pil.cyl(0.42, 0.55, h, 10, px, h / 2 - 0.5, pz);
      });
      rail.box(26, 0.7, 0.9, G0x, YU + 6.3, G0z, yaw - Math.PI / 2);
      multiSign([['↑ 出发 DEPARTURES · 航站楼落客平台', 0.5, '#ffffff'], ['→ 货运 CARGO · 方岛航空物流园', 0.5, '#ffe9a8']], 26, 5.2, G0x, YU + 5.5, G0z, yaw - Math.PI / 2, '#0f3f63', '#ffffff', 'center');
    })();
    // 货运大道上的货车（静态）
    (function () {
      var tB = new Batch(), tW = new Batch();
      [[3380, 2232, tB], [4560, 2232, tW]].forEach(function (q) {
        tB.box(11.0, 2.9, 2.9, q[0], G + 0.09 + 2.15, q[1]);
        q[2].box(2.6, 2.4, 2.6, q[0] + 7.3, G + 0.09 + 1.7, q[1]);
        tB.box(2.6, 0.5, 2.5, q[0] + 7.3, G + 0.09 + 0.75, q[1]);
      });
      tB.mesh(MAT.carBlue, false, true); tW.mesh(MAT.white, false, true);
    })();
    // 方岛一侧桥头标识
    sign('方岛国际机场 6号岛 →', 34, 4.2, 1560, G + 17, 1010, -0.6, '#1b5d8c', '#ffffff', 0.5);

    deck.mesh(MAT.concrete, false, true);
    rail.mesh(MAT.white, false, false);
    mark.mesh(MAT.yellow, false, false);
    pil.mesh(MAT.concrete, false, false);
    blueB.mesh(MAT.blue, false, false);
    lightB.mesh(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), false, false);
    road.mesh(MAT.asphalt, false, true);
    carW.mesh(MAT.white, false, true); carB.mesh(MAT.carBlue, false, true); carR.mesh(MAT.carRed, false, true); carD.mesh(MAT.dark, false, true);
  }

  // ---------- R93：方岛航空物流园（大型物流工厂：超级分拣中心 / 冷链仓 / 调度中心 / 集装箱堆场 / 货车场 / 空侧货站） ----------
  function buildCargoPark() {
    var PX = 4425, PZ = 2085;   // 园区中心（x 4150..4700, z 1975..2195）
    var bW = new Batch(), bS = new Batch(), bSt = new Batch(), bD = new Batch(), bBl = new Batch(), bGl = new Batch(), bCy = new Batch(), bLt = new Batch();
    var cRed = new Batch(), cBlue = new Batch(), cGreen = new Batch(), cOrange = new Batch(), cTeal = new Batch(), cYel = new Batch();

    // 场地与内部道路
    box(550, 0.07, 220, PX, G + 0.035, PZ, MAT.concrete);
    box(520, 0.04, 22, PX, G + 0.075, 2148, MAT.asphalt);        // 货车通道
    box(24, 0.04, 46, 4410, G + 0.06, 2212, MAT.asphalt);        // 大门引道（接货运大道）
    box(24, 0.04, 56, 4410, G + 0.075, 2160, MAT.asphalt);       // 引道延伸进园区
    box(24, 0.04, 140, 4188, G + 0.075, 2084, MAT.asphalt);      // 西侧内部通道（调度中心↔货车通道）
    box(60, 0.035, 220, 4121, G + 0.03, PZ, MAT.green);          // 西侧绿化带
    box(540, 0.035, 10, 4425, G + 0.03, 2198, MAT.green);        // 南侧绿化带

    // 货车绘制（局部 +z 为车头方向）
    function truck(x, z, ry, colBatch, L) {
      L = L || 12.6;
      var cs = Math.cos(ry), sn = Math.sin(ry);
      function Wp(lx, lz) { return { x: x + lx * cs + lz * sn, z: z - lx * sn + lz * cs }; }
      colBatch.box(2.9, 3.0, L, x, G + 2.25, z, ry);
      colBatch.box(2.6, 0.55, L - 0.8, x, G + 0.85, z, ry);
      var f = Wp(0, L / 2 + 1.9), ws = Wp(0, L / 2 + 3.42);
      bW.box(2.6, 2.5, 3.0, f.x, G + 1.75, f.z, ry);
      bD.box(2.3, 0.9, 0.16, ws.x, G + 2.3, ws.z, ry);
      for (var sx = -1; sx <= 1; sx += 2) for (var sz = -1; sz <= 1; sz += 2) {
        var w = Wp(sx * 1.42, sz * (L / 2 - 1.7));
        colBatch.cyl(0.52, 0.52, 0.3, 10, w.x, G + 0.52, w.z, 0, ry, Math.PI / 2);
      }
    }

    // 1) 物流调度中心（办公楼）
    var ox = 4180, oz = 1995, ow = 76, od = 38, oh = 18;
    bW.box(ow, oh, od, ox, G + oh / 2, oz);
    bBl.box(ow + 1.2, 1.5, od + 1.2, ox, G + oh + 0.55, oz);
    for (var fl = 0; fl < 4; fl++) {
      bGl.box(ow - 4, 2.0, 0.4, ox, G + 4.2 + fl * 4.1, oz + od / 2 + 0.05);
      bGl.box(ow - 4, 2.0, 0.4, ox, G + 4.2 + fl * 4.1, oz - od / 2 - 0.05);
    }
    bS.box(ow - 18, 1.0, od - 8, ox, G + oh + 1.4, oz);
    bW.box(22, 0.5, 6.4, ox, G + 4.6, oz + od / 2 + 3.2);
    bGl.box(20, 3.4, 0.3, ox, G + 2.2, oz + od / 2 + 0.15);
    sign('物流调度中心 · DISPATCH', 58, 4.2, ox, G + 15.4, oz + od / 2 + 0.7, 0, '#123f57', '#ffe9a8', 0.5);
    W.addBox && W.addBox(ox, oz, ow, od, G - 0.5, G + oh + 1.2, 'cargo_office');

    // 2) 超级分拣中心（主厂房 236×22×92）
    var hx = 4345, hz = 2062, hw = 236, hd = 92, hh = 22;
    bW.box(hw, hh, hd, hx, G + hh / 2, hz);
    bBl.box(hw + 2, 1.8, hd + 2, hx, G + hh + 0.6, hz);
    bS.box(hw - 10, 1.2, hd - 10, hx, G + hh + 1.9, hz);
    for (var sk = 0; sk < 3; sk++) bGl.box(hw - 60, 0.8, 5, hx, G + hh + 2.6, hz - 26 + sk * 26);
    for (var rb = 0; rb < 7; rb++) bS.box(1.4, hh - 2, 0.8, hx - 102 + rb * 34, G + hh / 2, hz + hd / 2 + 0.3);
    [[-70, -20], [-20, -20], [30, -20], [80, -20]].forEach(function (q) { bS.box(16, 3.2, 10, hx + q[0], G + hh + 3.6, hz + q[1]); });
    // 南侧装卸月台 + 雨棚 + 8 个装卸门
    bS.box(hw - 6, 0.8, 18, hx, G + 8.6, hz + hd / 2 + 9);
    for (var pc = 0; pc < 7; pc++) {
      bSt.box(0.6, 7.8, 0.6, hx - 108 + pc * 36, G + 4.4, hz + hd / 2 + 17.4);
      W.addCircle && W.addCircle(hx - 108 + pc * 36, hz + hd / 2 + 17.4, 0.55, G - 0.5, G + 8.8, 'cargo_post');
    }
    box(hw - 8, 1.25, 12, hx, G + 0.62, hz + hd / 2 + 6, MAT.concrete);
    for (var dr = 0; dr < 8; dr++) {
      bD.box(7.2, 5.2, 0.5, hx - 105 + dr * 30, G + 3.4, hz + hd / 2 + 0.28);
      bBl.box(7.8, 0.6, 0.7, hx - 105 + dr * 30, G + 6.3, hz + hd / 2 + 0.3);
    }
    sign('方岛航空物流 · 超级分拣中心', 150, 7.2, hx, G + 16.6, hz + hd / 2 + 0.8, 0, '#0f3f63', '#ffffff', 0.52);
    sign('FANGDAO AIR CARGO · SORTING HUB', 132, 3.4, hx, G + 12.1, hz + hd / 2 + 0.8, 0, '#123f57', '#cfe8f5', 0.56);
    W.addBox && W.addBox(hx, hz, hw, hd, G - 0.5, G + hh + 2.4, 'cargo_hub');
    W.addBox && W.addBox(hx, hz + hd / 2 + 6, hw - 8, 12, G - 0.5, G + 1.3, 'cargo_dock');
    // 8 辆半挂车倒车靠台
    var cols8 = [cBlue, cRed, cGreen, cOrange, cTeal, cYel, cBlue, cRed];
    for (var t = 0; t < 8; t++) {
      var txp = hx - 105 + t * 30;
      truck(txp, 2130, Math.PI, cols8[t], 12.6);
      W.addBox && W.addBox(txp, 2132, 3.6, 20, G - 0.5, G + 4.3, 'cargo_truck');
    }

    // 3) 冷链仓
    var cx2 = 4570, cz2 = 2048, cw = 112, cd = 68, ch = 16;
    bW.box(cw, ch, cd, cx2, G + ch / 2, cz2);
    bCy.box(cw + 1.6, 1.5, cd + 1.6, cx2, G + ch + 0.5, cz2);
    for (var ck = 0; ck < 3; ck++) bS.box(10, 3, 10, cx2 - 34 + ck * 34, G + ch + 2.2, cz2 - 12);
    for (var cd2 = 0; cd2 < 3; cd2++) bD.box(6.4, 4.6, 0.5, cx2 - 34 + cd2 * 34, G + 3.0, cz2 + cd / 2 + 0.28);
    sign('冷链仓 · COLD CHAIN', 66, 5.4, cx2, G + 12.4, cz2 + cd / 2 + 0.8, 0, '#0e6a7a', '#ffffff', 0.52);
    W.addBox && W.addBox(cx2, cz2, cw, cd, G - 0.5, G + ch + 1.2, 'cargo_cold');
    truck(cx2 - 26, 2094, Math.PI, cTeal, 9.6);
    truck(cx2 + 24, 2094, Math.PI, cBlue, 9.6);
    W.addBox && W.addBox(cx2 - 1, 2095, 66, 16, G - 0.5, G + 4.1, 'cargo_truck');

    // 4) 集装箱堆场（东侧 20 尺箱，1–2 层堆叠）
    var contB = [cRed, cBlue, cGreen, cOrange, cTeal, cYel], ci = 0;
    for (var col = 0; col < 3; col++) {
      for (var row = 0; row < 8; row++) {
        var kx = 4652 + col * 16.5, kz = 2004 + row * 12.2, hi = ((col * 5 + row * 3) % 4 === 0) ? 2 : 1;
        for (var lv = 0; lv < hi; lv++) {
          contB[ci % contB.length].box(6.1, 2.6, 2.45, kx, G + 1.36 + lv * 2.62, kz, 0);
          ci++;
        }
        contB[ci % contB.length].box(6.16, 0.1, 2.5, kx, G + 2.68 + (hi - 1) * 2.62, kz, 0);
      }
    }
    W.addBox && W.addBox(4669, 2047, 56, 92, G - 0.5, G + 5.5, 'cargo_containers');
    // 正面吊（集装箱堆高机）
    cYel.box(3.2, 2.6, 8.6, 4632, G + 1.9, 2110);
    bD.box(3.4, 0.9, 1.2, 4632, G + 3.6, 2107);
    bSt.box(2.6, 6.6, 0.7, 4632, G + 3.9, 2105.2);
    bD.box(3.0, 0.6, 1.0, 4632, G + 0.8, 2106); bD.box(3.0, 0.6, 1.0, 4632, G + 0.8, 2114);
    W.addBox && W.addBox(4632, 2110, 4.2, 9.6, G - 0.5, G + 6.6, 'cargo_stacker');

    // 5) 货车待泊区（两排）
    [[4270, 2172, cBlue], [4296, 2172, cRed], [4322, 2172, cYel], [4348, 2172, cTeal],
     [4276, 2191, cGreen], [4302, 2191, cOrange], [4328, 2191, cBlue], [4354, 2191, cRed]].forEach(function (q) {
      truck(q[0], q[1], Math.PI / 2, q[2], 11.0);
    });
    W.addBox && W.addBox(4312, 2181.5, 116, 34, G - 0.5, G + 4.1, 'cargo_truck');
    // 员工车（西侧通道边）
    for (var sc2 = 0; sc2 < 6; sc2++) {
      var sz3 = 2030 + sc2 * 14;
      cBlue.box(1.9, 0.95, 4.5, 4163, G + 0.85, sz3, Math.PI / 2);
      cBlue.box(1.7, 0.7, 2.2, 4163, G + 1.6, sz3, Math.PI / 2);
    }
    W.addBox && W.addBox(4163, 2065, 5.2, 90, G - 0.5, G + 1.9, 'cargo_car');

    // 6) 园区大门 / 牌楼
    [-19, 19].forEach(function (dx) {
      bW.box(2.4, 8.4, 2.4, 4410 + dx, G + 4.2, 2222);
      bBl.box(2.8, 0.8, 2.8, 4410 + dx, G + 8.6, 2222);
      W.addBox && W.addBox(4410 + dx, 2222, 2.6, 2.6, G - 0.5, G + 9.2, 'cargo_gate');
    });
    bBl.box(46, 2.2, 1.8, 4410, G + 9.4, 2222);
    bSt.box(0.5, 2.6, 0.5, 4391, G + 10.8, 2222); bSt.box(0.5, 2.6, 0.5, 4429, G + 10.8, 2222);
    sign('方岛航空物流园', 34, 4.8, 4410, G + 13.2, 2222.7, 0, '#0f3f63', '#ffffff', 0.55);
    sign('FANGDAO AIR CARGO PARK', 30, 2.4, 4410, G + 9.4, 2223.05, 0, '#0f3f63', '#ffe9a8', 0.55);
    // 门卫室
    bW.box(5, 3.0, 4, 4372, G + 1.5, 2226); bGl.box(4.2, 1.4, 0.2, 4372, G + 1.9, 2228.05); bBl.box(5.4, 0.5, 4.4, 4372, G + 3.25, 2226);
    W.addBox && W.addBox(4372, 2226, 5.4, 4.4, G - 0.5, G + 3.5, 'cargo_gate');

    // 7) 连廊传送带 → 空侧航空货运站（机坪北缘）
    bGl.box(6.4, 4.8, 132, hx, G + 9.6, 1946);
    bW.box(6.8, 0.5, 132, hx, G + 12.25, 1946);
    bW.box(6.8, 0.5, 132, hx, G + 6.95, 1946);
    for (var pz2 = 1895; pz2 <= 2000; pz2 += 35) {
      bSt.cyl(0.55, 0.65, 7.0, 8, hx, G + 3.5, pz2);
      W.addCircle && W.addCircle(hx, pz2, 0.8, G - 0.5, G + 7.4, 'cargo_post');
    }
    var sz2 = 1856;
    bW.box(112, 9.4, 56, hx + 10, G + 4.7, sz2);
    bBl.box(114, 1.2, 58, hx + 10, G + 9.9, sz2);
    for (var sd = 0; sd < 3; sd++) bD.box(11, 6.0, 0.5, hx - 18 + sd * 28, G + 3.3, sz2 - 28.3);
    sign('航空货运站 · AIR CARGO', 78, 5.4, hx + 10, G + 6.9, sz2 - 28.6, Math.PI, '#1b5d8c', '#ffffff', 0.52);
    W.addBox && W.addBox(hx + 10, sz2, 112, 56, G - 0.5, G + 10.4, 'cargo_shed');

    // 8) 园区灯杆 + 货运大道南侧路灯
    for (var li = 0; li < 7; li++) {
      var lx2 = 4200 + li * 66;
      bSt.cyl(0.12, 0.17, 9.0, 8, lx2, G + 4.5, 2204);
      bLt.box(1.6, 0.16, 0.5, lx2, G + 9.05, 2204);
      W.addCircle && W.addCircle(lx2, 2204, 0.3, G - 0.5, G + 9, 'cargo_lamp');
    }
    for (var rl = 0; rl < 8; rl++) {
      var rx2 = 3200 + rl * 195;
      bSt.cyl(0.12, 0.17, 9.0, 8, rx2, G + 4.5, 2248);
      bLt.box(1.6, 0.16, 0.5, rx2, G + 9.05, 2248);
      W.addCircle && W.addCircle(rx2, 2248, 0.3, G - 0.5, G + 9, 'cargo_lamp');
    }

    bW.mesh(MAT.white, true, true);
    bS.mesh(MAT.silver, true, true);
    bSt.mesh(MAT.steel, false, false);
    bD.mesh(MAT.dark, false, false);
    bBl.mesh(MAT.blue, false, false);
    bGl.mesh(MAT.glass, false, false);
    bCy.mesh(MAT.cyan, false, false);
    bLt.mesh(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), false, false);
    cRed.mesh(MAT.carRed, false, true);
    cBlue.mesh(MAT.carBlue, false, true);
    cGreen.mesh(MAT.carGreen, false, true);
    cOrange.mesh(MAT.orange, false, true);
    cTeal.mesh(MAT.teal, false, true);
    cYel.mesh(MAT.carYellow, false, true);
  }

  // ---------- NPC ----------
  function spawnNpc(id, x, z, y, ry, prof, wanderR, label) {
    var FA = XF.actors && XF.actors.FangActor, N = XF.actors && XF.actors.npc;
    if (!FA || !N) return null;
    try {
      var opt = { name: prof.name || '旅客', scale: prof.s || 1.0, color: 0x3cdbf5 };
      if (prof.outfit !== undefined) { opt.outfit = prof.outfit; opt.outfitStyle = prof.outfitStyle || 'uniform'; }
      if (prof.hair !== undefined) opt.hair = prof.hair;
      if (prof.glasses !== undefined) opt.glasses = prof.glasses;
      if (prof.acc !== undefined) opt.acc = prof.acc;
      var a = new FA(opt);
      a.group.traverse(function (o) { o.name = 'npc'; });
      var rec = N.spawn(sc(), id, x, z, { actor: a, y: y, ry: ry, wanderR: wanderR || 0, noLabel: !label, label: label });
      AP.npcs.push(id);
      return rec;
    } catch (e) { return null; }
  }
  function spawnAirportNpcs() {
    // 值机员
    var isles = [-230, -155, -80, 90, 165];
    isles.forEach(function (dx, i) {
      spawnNpc('air_checkin_' + i, TX + dx, TZ + 35.2, FY, 0, { name: '值机员', outfit: 0x1d4f7c, outfitStyle: 'uniform' }, 0, '值机员');
    });
    spawnNpc('air_checkin_5', TX - 80 + 6, TZ + 35.2, FY, 0, { name: '值机员', outfit: 0x1d4f7c, outfitStyle: 'uniform' }, 0, '值机员');
    // 安检员
    [-36, -12, 12, 36].forEach(function (dx, i) {
      spawnNpc('air_sec_' + i, TX + dx + 2.3, TZ + 4.0, FY, -Math.PI / 2, { name: '安检员', outfit: 0x243b53, outfitStyle: 'uniform' }, 0, '安检员');
    });
    // 登机口地勤
    spawnNpc('air_gate_0', TX - 60 + 14, TZ - 51.5, FY, 0, { name: '登机口地勤', outfit: 0x1d4f7c, outfitStyle: 'uniform' }, 0, '登机口地勤');
    spawnNpc('air_gate_1', TX + 180 + 14, TZ - 51.5, FY, 0, { name: '登机口地勤', outfit: 0x1d4f7c, outfitStyle: 'uniform' }, 0, '登机口地勤');
    // 空乘
    spawnNpc('air_crew_0', TX - 64, TZ - 44, FY, 0, { name: '空乘', outfit: 0x1668b0, outfitStyle: 'uniform' }, 0, '空乘');
    spawnNpc('air_crew_1', TX - 55, TZ - 40, FY, 0, { name: '空乘', outfit: 0x1668b0, outfitStyle: 'uniform' }, 0, '空乘');
    // 停机坪地勤
    [[TX - 72, TZ - 118], [TX - 46, TZ - 110], [TX + 168, TZ - 118], [TX + 194, TZ - 108]].forEach(function (p, i) {
      spawnNpc('air_ground_' + i, p[0], p[1], G + 0.02, 0, { name: '地勤', outfit: 0xe08a2c, outfitStyle: 'uniform' }, 1.2, '地勤');
    });
    // 问询台
    spawnNpc('air_info', TX - 120, TZ + 21.6, FY, 0, { name: '问询员', outfit: 0x1d4f7c, outfitStyle: 'uniform' }, 0, '问询员');
    // 旅客
    var travelers = [
      [TX - 144, TZ + 30.5, FY, 2.2], [TX - 66, TZ + 31, FY, 2.0], [TX + 102, TZ + 30, FY, 2.4],
      [TX - 30, TZ - 30, FY, 3.2], [TX + 10, TZ - 22, FY, 2.8], [TX + 118, TZ - 42, FY, 2.6],
      [TX + 36, TZ + 102, G + 0.02, 3.6], [TX - 92, TZ + 114, G + 0.02, 3.4]
    ];
    travelers.forEach(function (q, i) {
      var cols = [0x1f6fb3, 0x2c8f6a, 0xc8623a, 0x7a5aa0, 0x3c9dc4, 0xb3486a];
      spawnNpc('air_pax_' + i, q[0], q[1], q[2], i * 0.8, { name: '旅客', outfit: cols[i % cols.length], outfitStyle: 'casual' }, q[3]);
    });
    // 司机
    spawnNpc('air_driver_0', TX - 248, TZ + 132, G + 0.02, Math.PI, { name: '大巴司机', outfit: 0x1f6fb3, outfitStyle: 'uniform' }, 0, '大巴司机');
    spawnNpc('air_driver_1', TX - 296, TZ + 122, G + 0.02, Math.PI * 0.5, { name: '出租车司机', outfit: 0x2c7d63, outfitStyle: 'uniform' }, 0, '出租车司机');
    // R93：物流园工作人员（调度员 / 分拣员 / 货车司机）
    spawnNpc('air_cargo_0', 4180, 2022, G + 0.1, 0, { name: '调度员', outfit: 0x1d4f7c, outfitStyle: 'uniform' }, 0, '调度员');
    spawnNpc('air_cargo_1', 4340, 2150, G + 0.1, 0, { name: '分拣员', outfit: 0x2c7d63, outfitStyle: 'uniform' }, 2.0, '分拣员');
    spawnNpc('air_cargo_2', 4418, 2212, G + 0.1, Math.PI, { name: '货车司机', outfit: 0x2c6f9c, outfitStyle: 'uniform' }, 1.2, '货车司机');
  }

  // ---------- 交互 / 航班 ----------
  function reg(id, x, z, y, r, label, action) {
    if (XF.game && XF.game.registerInteractable) XF.game.registerInteractable({ id: id, x: x, z: z, y: y, r: r || 4, label: label, action: action });
  }
  function toast(msg, ms) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg, ms || 2600); }
  function sfx(name) { if (XF.audio && XF.audio.ready) { try { XF.audio.sfx(name || 'ui'); } catch (e) { } } }
  function travel(x, y, z, yaw, msg) {
    var P = XF.player; if (!P) return;
    P.teleport(x, y, z, yaw || 0, true); sfx('door'); toast(msg, 2800);
  }
  function skyFloor(x, z) {
    var EX = XF.world.skyExpanse;
    if (EX && EX.floorAt) { var f = EX.floorAt(x, z); if (f !== null && f !== undefined) return f; }
    return 320.12;
  }
  function flyToSky(instant) {
    var P = XF.player; if (!P) return;
    if (P._airFlyTimers) { for (var i = 0; i < P._airFlyTimers.length; i++) clearTimeout(P._airFlyTimers[i]); P._airFlyTimers = null; }
    flying = false; AP.flying = false;
    var EX = XF.world.skyExpanse, A = (EX && EX.airport) ? EX.airport : { x: 5250, z: -2430 };
    var x = A.x + (AIRPORT_SKY.x - 5250), z = A.z + (AIRPORT_SKY.z + 2430);
    var y = skyFloor(x, z) + 0.14;
    P.teleport(x, y, z, Math.PI, true);
    P.airTicket = false; P.airSecured = false;
    if (P.vx !== undefined) { P.vx = 0; P.vz = 0; }
    toast('SK101 已抵达天空王国 · 云上机场：西翼到达厅有环形行李转盘，出门可换乘 S1 云海快线（天光坛）、S2 空港快线（云上中转站）或出租车', 3800);
    AP.lastLanding = { x: x, y: y, z: z, at: Date.now() };
  }
  function flyToFang(instant) {
    var P = XF.player; if (!P) return;
    // 天空王国两套「掉下云海托回广场」保护会把人拽回云端：离开前复位
    if (XF.world.skycity) XF.world.skycity.wasIn = false;
    if (XF.world.skyExpanse) XF.world.skyExpanse.wasIn = false;
    var x = TX + 90, z = TZ + 48;
    P.teleport(x, FY + 0.02, z, Math.PI, true);
    toast('SK102 已抵达方岛国际机场：欢迎回家，行李提取与机场大巴在到达出口', 3400);
    AP.lastLanding = { x: x, y: FY, z: z, at: Date.now() };
  }
  function boardSK101() {
    var P = XF.player; if (!P) return;
    if (flying) return;
    if (!P.airTicket) { toast('请先去值机岛购票并领取登机牌（SK101 经济舱 180 方币）', 2800); return; }
    if (!P.airSecured) { toast('请先通过安全检查，进入候机厅后再登机', 2600); return; }
    if (XF.world.flight && XF.world.flight.tryBoard(0)) return;   // R107：真登机——走进可走动的客舱，飞机沿航线真实飞行
    flying = true; AP.flying = true;
    sfx('ui');
    toast('SK101 开始登机：检票 → 廊桥 → 经济舱落座，舱门关闭', 2600);
    var t1 = setTimeout(function () { toast('SK101 滑行进入跑道 → 起飞：方岛国际机场 → 天空王国云上机场（飞行约 1 小时 40 分）', 3200); }, 950);
    var t2 = setTimeout(function () { flyToSky(); }, 2400);
    P._airFlyTimers = [t1, t2];
  }

  function registerInteractions() {
    // 方岛学院门口：6号岛机场专线站牌
    box(1.2, 3.2, 0.4, 740, 1.8, -598, MAT.blue, false);
    sign('6号岛 · 方岛国际机场专线', 12, 2.6, 740, 3.9, -597.6, 0, '#17445c', '#ffe9a8', 0.44);
    box(2.2, 1.1, 2.4, 712, 0.78, -598, MAT.dark, false);
    reg('air_bus_fang', 740, -596, 1.56, 5.4, '机场专线 · 6号岛 方岛国际机场（上车出发）', function () {
      travel(TX - 250, G + 0.12, TZ + 142, Math.PI, '机场专线驶过双层跨海高架，抵达 6 号岛方岛国际机场出发层');
    });
    // 航站楼：值机
    reg('air_checkin', TX - 80, TZ + 44.8, FY + 0.9, 6.4, '值机岛 C · 购买 SK101 机票（180 方币）并办理值机', function () {
      var P = XF.player; if (!P) return;
      if (P.airTicket) { toast('您已持有 SK101 登机牌：09:40 起飞 · 登机口 B12，请前往安检', 2600); return; }
      if (XF.game && XF.game.spend && !XF.game.spend(180)) { toast('方币不足：SK101 方岛 → 天空王国 经济舱机票 180 方币', 2800); return; }
      P.airTicket = true; sfx('ui');
      toast('已购票并值机：SK101 方岛 → 天空王国 · 经济舱 180 方币 · 09:40 起飞 · 登机口 B12。请前往安全检查', 3400);
    });
    reg('air_baggage', TX - 155, TZ + 44.8, FY + 0.9, 6.4, '值机岛 B · 托运行李（SK101）', function () {
      var P = XF.player; if (!P) return;
      if (!P.airTicket) { toast('请先在值机岛领取登机牌，再托运行李', 2400); return; }
      toast('行李已放上传送带托运：拿到行李提取联，到天空王国后去环形行李转盘取件', 3000);
    });
    // 安检
    reg('air_security', TX, TZ + 10.6, FY + 0.9, 8.0, '安检通道 · 进入候机厅', function () {
      var P = XF.player; if (!P) return;
      if (!P.airTicket) { toast('请先到值机岛办理登机牌，再过安检', 2600); return; }
      if (P.airSecured) { toast('已通过安检——B12 登机口在候机厅左前方', 2400); return; }
      P.airSecured = true; sfx('ui');
      toast('安检通过：包过 X 光机、人过安检门。B12 登机口在候机厅左前方（SK101 正在登机）', 3200);
    });
    // 登机口 B12
    reg('air_gate', TX - 60, TZ - 48, FY + 0.9, 7.5, '登机口 B12 · SK101 方岛→天空王国（检票登机）', boardSK101);
    reg('air_gate2', TX + 180, TZ - 48, FY + 0.9, 6.0, '登机口 B15 · SK102 值机问询', function () {
      toast('B15 登机口：下一班 SK102 前往天空王国，计划 12:15 起飞（本班尚未开始值机）', 2800);
    });
    // 问询
    reg('air_info', TX - 120, TZ + 23, FY + 0.9, 4.4, '问询台 · 航班与航站楼指引', function () {
      toast('方岛国际机场 T3：一层值机大厅 → 安检 → 候机厅 B12–B15 登机口；6 号岛目前唯一航线为方岛 ⇄ 天空王国（SK101/SK102），康岛无机场', 3600);
    });
    // 陆侧大巴 / 出租车
    reg('air_bus_return', TX - 250, TZ + 139, 1.56, 6.0, '机场大巴 · 返回方岛学院', function () {
      travel(620, 0.24, -604, Math.PI, '机场大巴经双层跨海高架回到方岛学院门口');
    });
    reg('air_taxi', TX - 310, TZ + 126, 1.56, 5.0, '出租车候车区 · 打表去方岛市区', function () {
      toast('蓝白出租车排队候客：沿双层跨海高架下层到达车道回方岛市区 / 方岛学院', 2600);
    });
    // R93：方岛航空物流园（大门导览 / 分拣中心月台）
    reg('air_cargo_info', 4410, 2228, G + 1.2, 7.0, '方岛航空物流园 · 园区导览', function () {
      toast('方岛航空物流园：北侧为超级分拣中心（8 个月台 + 空侧货站传送连廊）、冷链仓、物流调度中心与集装箱堆场；货车经航站楼立交的「货运匝道」下到货运大道直达园区', 4200);
    });
    reg('air_cargo_dock', 4345, 2152, G + 1.2, 7.0, '超级分拣中心 · 装卸月台', function () {
      toast('超级分拣中心月台：8 辆半挂车正在靠台装卸，分拣后的货邮经连廊传送带送往空侧航空货运站装机', 3400);
    });
    reg('air_deck', TX - 40, INT.deckZ, G + 7.9, 6.0, '出发落客平台 · 出发层', function () {
      toast('出发落客平台（上层）：送机车辆在此落客，走楼梯下到站前广场，正前方即出发大厅入口（值机岛 A–E → 安检 → 候机厅）', 3600);
    });
    // 天空王国云上机场：值机岛 / 安检 / 登机口 A1–A3 由 R92 sky_airport.js 落地（返回方岛走登机口 A1 → flyToFang）
  }

  // ---------- 构建 ----------
  function build() {
    if (built) return;
    if (!sc()) return;
    built = true; mats();
    // 让玩家 baseGround 认出本岛（椭圆岛面 y=0.66）
    if (W.satIslands && W.satIslands.indexOf && W.satIslands.indexOf(ISLE) < 0) W.satIslands.push(ISLE);
    else if (!W.satIslands) W.satIslands = [ISLE];
    baseIsle();
    airfield();
    buildTerminal();
    buildPlanes();
    buildSupport();
    buildLandside();
    buildViaduct();
    buildCargoPark();
    buildTrees();
    try { spawnAirportNpcs(); } catch (e) { console.warn('[airport] npc failed', e); }
    try { registerInteractions(); } catch (e) { console.warn('[airport] interact failed', e); }
    AP.built = true;
    console.log('[airport] 6号岛 方岛国际机场 3D 已建造');
  }

  AP.build = build;
  AP.flyToSky = flyToSky;
  AP.flyToFang = flyToFang;
  AP.boardSK101 = boardSK101;
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function () {
      if (!built && XF.game && (XF.game.mode === 'play' || XF.game.mode === 'explore')) {
        try { build(); } catch (e) { console.warn('[airport] build failed', e); }
      }
      if (built) {
        var S = XF.world.seasons, w = S ? (S.winter || 0) : 0;
        if (w !== AP._wApp) { AP._wApp = w; applyTreeWinter(w); }
      }
    });
  }
})();
