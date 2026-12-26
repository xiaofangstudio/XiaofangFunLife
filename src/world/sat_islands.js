/* 小方趣生活 · R59：方岛 1–5 号附属岛 3D 实体化
 * 坐标与 src/ui/map.js 的 SAT_ISLES 完全一致：
 *  1号岛 游乐园 / 2号岛 山姆会员商店 / 3号岛 警校 / 4号岛 科学园 / 5号岛 人民公园
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var W = XF.world = XF.world || {};
  var built = false;
  var ISLES = [
    { id: 1, x: 1930, z: 1060, rx: 182, rz: 132, kind: 'fun', name: '1号岛 · 游乐园' },
    { id: 2, x: 1830, z: -420, rx: 165, rz: 124, kind: 'sams', name: '2号岛 · 山姆会员商店' },
    { id: 3, x: 2360, z: 235, rx: 318, rz: 232, kind: 'school', name: '3号岛 · 警校' },
    { id: 4, x: 2500, z: 900, rx: 198, rz: 142, kind: 'sci', name: '4号岛 · 科学园' },
    { id: 5, x: 2200, z: -690, rx: 208, rz: 146, kind: 'park', name: '5号岛 · 人民公园' }
  ];
  var MAT = {};
  function mats() {
    MAT.sand = new THREE.MeshStandardMaterial({ color: 0xe6d6a8, roughness: 0.95 });
    MAT.grass = new THREE.MeshStandardMaterial({ color: 0x78ab68, roughness: 0.96 });
    MAT.path = new THREE.MeshStandardMaterial({ color: 0xd8cfba, roughness: 0.92 });
    MAT.rock = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.9 });
    MAT.white = new THREE.MeshStandardMaterial({ color: 0xf1f4f4, roughness: 0.72 });
    MAT.gray = new THREE.MeshStandardMaterial({ color: 0x9ba7ae, roughness: 0.78 });
    MAT.dark = new THREE.MeshStandardMaterial({ color: 0x34424c, roughness: 0.7 });
    MAT.glass = new THREE.MeshStandardMaterial({ color: 0x7fc4dd, roughness: 0.15, metalness: 0.35, transparent: true, opacity: 0.62 });
    MAT.red = new THREE.MeshStandardMaterial({ color: 0xd9584c, roughness: 0.62 });
    MAT.blue = new THREE.MeshStandardMaterial({ color: 0x4a92c8, roughness: 0.52 });
    MAT.yellow = new THREE.MeshStandardMaterial({ color: 0xf2c64c, roughness: 0.6 });
    MAT.wood = new THREE.MeshStandardMaterial({ color: 0x9a7750, roughness: 0.78 });
    MAT.trunk = new THREE.MeshStandardMaterial({ color: 0x6d4c33, roughness: 0.9 });
    MAT.leaf = new THREE.MeshStandardMaterial({ color: 0x4e8f56, roughness: 0.92 });
    MAT.leaf2 = new THREE.MeshStandardMaterial({ color: 0x6aa867, roughness: 0.92 });
    MAT.sakura = new THREE.MeshStandardMaterial({ color: 0xf4a9bd, roughness: 0.9 });
    MAT.water = new THREE.MeshStandardMaterial({ color: 0x67bed6, roughness: 0.18, metalness: 0.2, transparent: true, opacity: 0.86 });
    MAT.glow = new THREE.MeshBasicMaterial({ color: 0xffe6a0 });
    MAT.gold = new THREE.MeshStandardMaterial({ color: 0xc9a45c, roughness: 0.35, metalness: 0.65 });
  }
  function stdMat(c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.8 : r, metalness: m || 0 }); }
  function add(geo, mat, x, y, z, parent, cast) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !!cast; m.receiveShadow = true; (parent || W.scene || XF.engine.scene).add(m); return m; }
  function box(w, h, d, x, y, z, mat, parent, cast) { return add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, cast); }
  function cyl(rt, rb, h, x, y, z, mat, parent, seg) { return add(new THREE.CylinderGeometry(rt, rb, h, seg || 16), mat, x, y, z, parent, !!mat); }
  function sign(text, w, h, x, y, z, rotY, bg, fg) {
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.max(160, Math.round(1024 * h / w));
    var ctx = cv.getContext('2d'); ctx.fillStyle = bg || '#17445c'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, cv.width - 10, cv.height - 10);
    ctx.fillStyle = fg || '#fff4cf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.floor(cv.height * 0.52) + 'px "Microsoft YaHei","PingFang SC",sans-serif'; ctx.fillText(text, cv.width / 2, cv.height / 2);
    var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = rotY || 0; (W.scene || XF.engine.scene).add(m); return m;
  }
  function redSign(text, w, h, x, y, z, rotY) {
    var cv = document.createElement('canvas'); cv.width = 2048; cv.height = Math.round(2048 * h / w);
    var c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 ' + Math.floor(cv.height * 0.62) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.fillStyle = '#8f1010'; c.fillText(text, cv.width / 2 + 10, cv.height / 2 + 12);
    c.fillStyle = '#d92020'; c.fillText(text, cv.width / 2, cv.height / 2);
    c.strokeStyle = 'rgba(255,210,190,0.55)'; c.lineWidth = 4; c.strokeText(text, cv.width / 2, cv.height / 2);
    var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = rotY || 0; (W.scene || XF.engine.scene).add(m); return m;
  }
  function reg(id, x, z, y, r, label, action) {
    if (XF.game && XF.game.registerInteractable) XF.game.registerInteractable({ id: 'sat_' + id, x: x, z: z, y: y, r: r || 3, label: label, action: action });
  }
  function travel(x, y, z, yaw, msg) {
    var P = XF.player; if (!P) return;
    P.teleport(x, y, z, yaw || 0, true);
    if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('door'); } catch (e) { } }
    if (XF.ui.hud) XF.ui.hud.toast(msg || '研学专线大巴到站', 2400);
  }
  function yellowBus(x, z, ry, y) {
    var g = new THREE.Group(); g.position.set(x, y === undefined ? 0.7 : y, z); g.rotation.y = ry || 0;
    var body = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.52, metalness: 0.18 }), stripe = new THREE.MeshStandardMaterial({ color: 0x202a32, roughness: 0.5 }), gl = new THREE.MeshStandardMaterial({ color: 0x6fa8c4, roughness: 0.18, metalness: 0.4 }), tire = new THREE.MeshStandardMaterial({ color: 0x1b2024, roughness: 0.9 });
    var b = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.0, 2.9), body); b.position.y = 2.15; b.castShadow = true; g.add(b);
    var roof = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.22, 2.7), body); roof.position.y = 3.75; g.add(roof);
    var strip = new THREE.Mesh(new THREE.BoxGeometry(11.52, 0.26, 2.92), stripe); strip.position.y = 2.28; g.add(strip);
    for (var w = -4; w <= 4; w++) { var win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.85, 0.06), gl); win.position.set(w * 1.1, 3.0, 1.46); g.add(win); var win2 = win.clone(); win2.position.z = -1.46; g.add(win2); }
    var wind = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 2.4), gl); wind.position.set(5.76, 2.95, 0); g.add(wind);
    [-3.7, 3.7].forEach(function (wx) { [-1.42, 1.42].forEach(function (wz) { var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.32, 14), tire); wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.85, wz); g.add(wh); }); });
    var top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, 1.1), body); top.position.set(0, 3.95, 0); g.add(top);
    (W.scene || XF.engine.scene).add(g); return g;
  }
  function tree(x, z, s, mat, kind) {
    s = s || 1; mat = mat || MAT.leaf;
    var sc = W.scene || XF.engine.scene;
    // R111：改用主城同一套高模树（分树种：松/樱/香樟/银杏/红枫/榕树/棕榈），不再是球+锥低模
    var P0 = XF.world && XF.world.props;
    if (P0 && P0.makeTreeMesh) {
      var h = Math.abs(Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453) % 1;
      var tk = kind === 'pine' ? 'pine' : (mat === MAT.sakura ? 'sakura' : (h < 0.34 ? 'camphor' : h < 0.52 ? 'ginkgo' : h < 0.7 ? 'maple' : (s >= 1.05 && h < 0.86 ? 'banyan' : (h > 0.93 ? 'palm' : 'camphor'))));
      var g2 = P0.makeTreeMesh(tk, s * 0.95);
      g2.position.set(x, 0.85, z); g2.rotation.y = h * 6.283;
      sc.add(g2); return g2;
    }
    var g = new THREE.Group();
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.72 * s, 5 * s, 8), MAT.trunk); tr.position.y = 2.5 * s; g.add(tr);
    if (kind === 'pine') {
      for (var i = 0; i < 3; i++) { var c = new THREE.Mesh(new THREE.ConeGeometry((3.3 - i * 0.65) * s, 4.6 * s, 9), mat); c.position.y = (4.2 + i * 2.5) * s; g.add(c); }
    } else {
      var s1 = new THREE.Mesh(new THREE.SphereGeometry(3.4 * s, 12, 9), mat); s1.position.y = 6.6 * s; s1.scale.y = 0.86; g.add(s1);
      var s2 = new THREE.Mesh(new THREE.SphereGeometry(2.4 * s, 10, 8), mat); s2.position.set(1.8 * s, 5.6 * s, 0.6 * s); g.add(s2);
      var s3 = new THREE.Mesh(new THREE.SphereGeometry(2.2 * s, 10, 8), mat); s3.position.set(-1.7 * s, 5.9 * s, -0.8 * s); g.add(s3);
    }
    g.position.set(x, 0.85, z); sc.add(g); return g;
  }
  function bench(x, z, ry) {
    var g = new THREE.Group();
    var seat = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 1.3), MAT.wood); seat.position.y = 1.05; g.add(seat);
    var back = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.25, 0.18), MAT.wood); back.position.set(0, 1.75, -0.56); g.add(back);
    [-1.7, 1.7].forEach(function (dx) { var leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, 1.1), MAT.dark); leg.position.set(dx, 0.5, 0); g.add(leg); });
    g.position.set(x, 0.86, z); g.rotation.y = ry || 0; (W.scene || XF.engine.scene).add(g);
  }
  function lamp(x, z, h) {
    h = h || 8; cyl(0.12, 0.18, h, x, 0.85 + h / 2, z, MAT.dark, null, 8);
    add(new THREE.SphereGeometry(0.55, 8, 6), MAT.glow, x, 0.85 + h + 0.35, z);
  }
  function base(isl, rng) {
    var sc = W.scene || XF.engine.scene;
    // 岛体：沙色基座 + 草甸台面 + 环岛礁石
    var body = add(new THREE.CylinderGeometry(1, 1.08, 2.6, 40), MAT.sand, isl.x, -0.65, isl.z); body.scale.set(isl.rx, 1, isl.rz);
    var top = add(new THREE.CircleGeometry(1, 44), MAT.grass, isl.x, 0.62, isl.z); top.rotation.x = -Math.PI / 2; top.scale.set(isl.rx * 0.94, isl.rz * 0.92, 1);
    var beach = add(new THREE.CircleGeometry(1, 44), MAT.sand, isl.x, 0.60, isl.z); beach.rotation.x = -Math.PI / 2; beach.scale.set(isl.rx * 1.02, isl.rz * 1.02, 1);
    for (var i = 0; i < 18; i++) {
      var a = i / 18 * Math.PI * 2 + rng() * 0.2, rr = 1.02 + rng() * 0.1;
      var rock = add(new THREE.DodecahedronGeometry(3 + rng() * 6, 0), MAT.rock, isl.x + Math.cos(a) * isl.rx * rr, 0.5 + rng() * 1.2, isl.z + Math.sin(a) * isl.rz * rr);
      rock.rotation.set(rng() * 3, rng() * 3, rng() * 3); rock.scale.y = 0.65;
    }
    // 环岛步道
    var ring = add(new THREE.TorusGeometry(1, 0.018, 4, 60), MAT.path, isl.x, 0.64, isl.z);
    ring.rotation.x = Math.PI / 2; ring.scale.set(isl.rx * 0.72, isl.rz * 0.72, 1);
    W.addCircle && W.addCircle(isl.x, isl.z, Math.min(isl.rx, isl.rz) * 0.92, 0.4, 0.66, 'sat_island_' + isl.id);
  }
  function buildFun(isl, rng) {
    var cx = isl.x, cz = isl.z;
    // 入口拱门 + 招牌
    box(3, 16, 3, cx - 24, 8.6, cz + 104, MAT.red, null, true); box(3, 16, 3, cx + 24, 8.6, cz + 104, MAT.red, null, true);
    box(54, 3.2, 3.4, cx, 17.2, cz + 104, MAT.blue, null, true);
    sign('1号岛 · 方岛欢乐游乐园', 48, 6.4, cx, 17.2, cz + 106.0, 0, '#b83a52', '#fff3d6');
    // 摩天轮（大圆环 + 辐条 + 彩色轿厢）
    var fx = cx - 58, fz = cz - 28, R = 48, hubY = 60;
    [-1, 1].forEach(function (s) { box(3.2, hubY + 4, 3.2, fx + s * 14, (hubY + 4) / 2 + 0.8, fz, MAT.white, null, true); box(2.2, 2.2, 30, fx + s * 14, hubY + 3, fz, MAT.white); });
    var rim = add(new THREE.TorusGeometry(R, 1.6, 10, 48), MAT.red, fx, hubY, fz); rim.rotation.y = 0;
    var rim2 = add(new THREE.TorusGeometry(R * 0.78, 0.8, 8, 40), MAT.yellow, fx, hubY, fz);
    var hub = add(new THREE.CylinderGeometry(5, 5, 8, 16), MAT.gold, fx, hubY, fz); hub.rotation.x = Math.PI / 2;
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2;
      var sp = add(new THREE.BoxGeometry(R, 0.55, 0.55), MAT.white, fx + Math.cos(a) * R / 2, hubY + Math.sin(a) * R / 2, fz); sp.rotation.z = a;
      var cab = add(new THREE.BoxGeometry(8, 7, 8.5), [MAT.red, MAT.yellow, MAT.blue, MAT.glow][i % 4], fx + Math.cos(a) * R, hubY + Math.sin(a) * R, fz);
      cab.castShadow = true;
      box(6.2, 2.2, 8.7, fx + Math.cos(a) * R, hubY + Math.sin(a) * R + 1.2, fz, MAT.glass);
    }
    // 旋转木马
    var mx = cx + 52, mz = cz + 6;
    cyl(15, 15, 1.2, mx, 1.2, mz, MAT.yellow, null, 24);
    cyl(2.2, 2.2, 14, mx, 8.2, mz, MAT.gold, null, 12);
    var canopy = add(new THREE.ConeGeometry(18, 8, 20), MAT.red, mx, 17.5, mz); canopy.castShadow = true;
    for (var h = 0; h < 8; h++) { var ha = h / 8 * Math.PI * 2; box(1.3, 4.2, 3.6, mx + Math.cos(ha) * 10, 5.4, mz + Math.sin(ha) * 10, [MAT.white, MAT.blue, MAT.yellow][h % 3]); }
    // 过山车轨道（高架起伏）+ 站台
    for (var t = 0; t <= 22; t++) {
      var u = t / 22, tx = cx - 94 + u * 188, tz = cz - 78 + Math.sin(u * Math.PI * 3) * 24, ty = 10 + Math.abs(Math.sin(u * Math.PI * 2)) * 20;
      box(8, 1.0, 2.6, tx, ty, tz, MAT.red); if (t % 3 === 0) box(0.9, ty, 0.9, tx, ty / 2 + 0.6, tz, MAT.gray);
    }
    box(34, 8, 18, cx + 82, 5.2, cz - 58, MAT.blue, null, true); box(38, 1.2, 21, cx + 82, 9.6, cz - 58, MAT.white);
    sign('过山车 · 欢乐号', 22, 3.2, cx + 99.2, 8.0, cz - 58, Math.PI / 2, '#2a5f95', '#fff4cf');
    // 花坛、路灯、树、长椅
    for (var f = 0; f < 10; f++) { var fa = f / 10 * Math.PI * 2; cyl(3.4, 3.8, 1.2, cx + Math.cos(fa) * 92, 1.25, cz + Math.sin(fa) * 62, MAT.yellow, null, 14); add(new THREE.SphereGeometry(2.6, 8, 6), [MAT.sakura, MAT.red, MAT.leaf][f % 3], cx + Math.cos(fa) * 92, 4.0, cz + Math.sin(fa) * 62); }
    for (var l = 0; l < 12; l++) { var la = l / 12 * Math.PI * 2; lamp(cx + Math.cos(la) * 112, cz + Math.sin(la) * 78, 7); }
    for (var tr = 0; tr < 22; tr++) { var ra = rng() * 6.28, rrf = 0.48 + rng() * 0.42; tree(cx + Math.cos(ra) * isl.rx * rrf, cz + Math.sin(ra) * isl.rz * rrf, 0.8 + rng() * 0.5, tr % 4 === 0 ? MAT.sakura : (tr % 2 ? MAT.leaf : MAT.leaf2), tr % 3 === 0 ? 'pine' : 'round'); }
    W.addCircle && W.addCircle(fx, fz, 10, 0.62, 80, 'ferris'); W.addCircle && W.addCircle(mx, mz, 13, 0.62, 16, 'carousel');
  }
  function buildSams(isl) {
    var cx = isl.x, cz = isl.z;
    // 停车场
    box(250, 0.18, 92, cx, 0.72, cz + 54, MAT.dark);
    for (var s = -6; s <= 6; s++) { box(0.35, 0.05, 12, cx + s * 18, 0.84, cz + 30, MAT.white); box(0.35, 0.05, 12, cx + s * 18, 0.84, cz + 82, MAT.white); }
    for (var c = 0; c < 14; c++) { var px = cx - 100 + (c % 7) * 30, pz = cz + 30 + Math.floor(c / 7) * 46; box(9, 4.2, 17, px, 2.8, pz, [MAT.white, MAT.blue, MAT.gray, MAT.red][c % 4]); box(7, 2.0, 8, px, 5.2, pz - 2.5, MAT.glass); }
    // 山姆会员商店大盒子：蓝灰仓储式卖场 + 玻璃前厅 + 巨大招牌
    var bx0 = cx, bz0 = cz - 34;
    box(236, 27, 82, bx0, 14.1, bz0, MAT.white, null, true);
    box(240, 3.0, 86, bx0, 28.6, bz0, MAT.blue, null, true);
    box(238, 2.6, 84, bx0, 2.0, bz0, MAT.gray);
    box(204, 11, 0.8, bx0, 8.0, bz0 + 41.2, MAT.glass);
    for (var m = -8; m <= 8; m++) box(0.75, 11.2, 1.2, bx0 + m * 12.2, 8.0, bz0 + 41.6, MAT.white);
    for (var mh = 0; mh < 4; mh++) box(204, 0.36, 1.2, bx0, 3.2 + mh * 3.2, bz0 + 41.6, MAT.blue);
    // 入口门厅 + 雨棚
    box(48, 8.8, 0.9, bx0, 5.0, bz0 + 41.9, MAT.glass);
    box(58, 0.9, 10, bx0, 11.4, bz0 + 47.0, MAT.blue, null, true);
    box(58.4, 0.3, 10.4, bx0, 11.95, bz0 + 47.0, MAT.white);
    [-26, 26].forEach(function (dx) { cyl(0.7, 0.7, 11, bx0 + dx, 6.1, bz0 + 51.2, MAT.white, null, 10); });
    // 山姆招牌 + 蓝绿菱形标 + “会员商店”副牌
    sign('山姆会员商店', 112, 12.5, bx0, 22.0, bz0 + 42.3, 0, '#1f5f8f', '#ffffff');
    sign('SAM\'S CLUB · 2号岛店', 82, 4.6, bx0, 15.5, bz0 + 42.3, 0, '#1f5f8f', '#b9e8ff');
    var dia = add(new THREE.BoxGeometry(11, 11, 1.2), MAT.blue, bx0, 29.6, bz0 + 43.2); dia.rotation.z = Math.PI / 4;
    // 加油站雨棚 + 会员服务
    for (var p = 0; p < 3; p++) { box(22, 0.8, 12, cx - 130, 7.6, cz - 20 + p * 22, MAT.white); [-9, 9].forEach(function (dx) { box(1.1, 7.2, 1.1, cx - 130 + dx, 4.2, cz - 20 + p * 22, MAT.gray); }); box(4, 1.6, 2.4, cx - 130, 1.9, cz - 20 + p * 22, MAT.blue); }
    for (var tr = 0; tr < 16; tr++) { var tx = cx - 105 + (tr % 8) * 30, tz = cz - 88 + (tr % 2) * 8; tree(tx, tz, 0.8 + (tr % 3) * 0.15, MAT.leaf); }
    W.addBox && W.addBox(bx0, bz0, 240, 86, 0.62, 31, 'sams');
  }
  function buildSchool(isl, rng) {
    var cx = isl.x, cz = isl.z;
    // 灰色警校主楼群（灰白建筑群，小说跨海大桥可见）
    box(196, 0.2, 130, cx, 0.74, cz, MAT.path);
    // 主教学楼 U 形三栋
    box(112, 28, 34, cx - 12, 14.6, cz - 28, MAT.white, null, true);
    box(34, 25, 92, cx - 52, 13.1, cz + 14, MAT.white, null, true);
    box(34, 25, 92, cx + 52, 13.1, cz + 14, MAT.gray, null, true);
    // 窗带
    for (var w = 0; w < 7; w++) { box(104, 1.5, 0.4, cx - 12, 5.5 + w * 3.1, cz - 10.6, MAT.glass); box(0.4, 1.5, 84, cx - 69.2, 5.5 + w * 3.1, cz + 14, MAT.glass); box(0.4, 1.5, 84, cx + 69.2, 5.5 + w * 3.1, cz + 14, MAT.glass); }
    box(118, 1.4, 40, cx - 12, 29.3, cz - 28, MAT.gray);
    // 警校主楼钟楼 + 警徽蓝灯
    box(22, 54, 22, cx - 12, 27.6, cz - 28, MAT.white, null, true);
    box(26, 2.4, 26, cx - 12, 55.2, cz - 28, MAT.gray);
    box(10, 10, 10, cx - 12, 61.4, cz - 28, MAT.blue); add(new THREE.ConeGeometry(8, 10, 4), MAT.gray, cx - 12, 71.2, cz - 28);
    sign('方岛警察学院', 72, 8, cx - 12, 45.5, cz - 16.6, 0, '#1d4e7a', '#ffffff');
    sign('忠诚 · 公正 · 为民', 58, 4.2, cx - 12, 39.5, cz - 16.6, 0, '#1d4e7a', '#cfeaff');
    // 操场跑道 + 旗杆 + 宿舍楼
    var track = add(new THREE.TorusGeometry(1, 0.06, 4, 48), MAT.red, cx + 100, 0.82, cz + 42); track.rotation.x = Math.PI / 2; track.scale.set(56, 36, 1);
    var infield = add(new THREE.CircleGeometry(1, 36), MAT.leaf2, cx + 100, 0.78, cz + 42); infield.rotation.x = -Math.PI / 2; infield.scale.set(46, 28, 1);
    cyl(0.28, 0.35, 26, cx + 100, 13.5, cz + 42, MAT.white, null, 8); box(15, 9, 0.3, cx + 100 + 7.5, 23, cz + 42, MAT.red);
    box(72, 24, 30, cx - 118, 12.6, cz - 25, MAT.gray, null, true); box(76, 1.6, 34, cx - 118, 25.4, cz - 25, MAT.white);
    for (var w2 = 0; w2 < 6; w2++) box(64, 1.4, 0.4, cx - 118, 5.2 + w2 * 3.4, cz - 9.8, MAT.glass);
    // 大门 + 围栏 + 警车
    box(6, 14, 6, cx - 12, 7.6, cz + 96, MAT.gray, null, true); box(6, 14, 6, cx + 42, 7.6, cz + 96, MAT.gray, null, true);
    box(60, 2.4, 3, cx + 15, 15.2, cz + 96, MAT.blue); sign('3号岛 · 方岛警察学院', 54, 4.8, cx + 15, 15.2, cz + 97.7, 0, '#1d4e7a', '#ffffff');
    for (var f = -16; f <= 16; f++) box(0.4, 3.2, 0.4, cx + 15 + f * 4, 2.1, cz + 96, MAT.dark);
    box(8, 3.2, 16, cx + 10, 2.4, cz + 76, MAT.white); box(7, 2.0, 8, cx + 10, 4.0, cz + 76, MAT.glass); box(2.4, 0.55, 1.2, cx + 10, 5.35, cz + 76, MAT.red);
    // 校园树阵 + 灯
    for (var tr = 0; tr < 26; tr++) { var tx = cx - 170 + (tr % 13) * 29, tz = cz + (tr < 13 ? 72 : -72); if (tr < 13 && ((tx > cx - 114 && tx < cx - 64) || (tx > cx - 10 && tx < cx + 45))) continue; tree(tx, tz, 0.85 + (tr % 3) * 0.1, tr % 2 ? MAT.leaf : MAT.leaf2, 'round'); }
    for (var l = 0; l < 10; l++) lamp(cx - 135 + l * 30, cz + 58, 7);
    // ===== R61：把 3 号岛警校真正做成《小方趣生活2》第83/84章研学场景 =====
    // 建筑碰撞（原来只有岛面碰撞，建筑可以穿进去）
    W.addBox && W.addBox(cx - 12, cz - 28, 114, 36, 0.6, 30, 'police_main');
    W.addBox && W.addBox(cx - 52, cz + 14, 36, 94, 0.6, 27, 'police_wing_l');
    W.addBox && W.addBox(cx + 52, cz + 14, 36, 94, 0.6, 27, 'police_wing_r');
    W.addBox && W.addBox(cx - 118, cz - 25, 74, 32, 0.6, 26, 'police_dorm');
    // 学校大门内外：深蓝制服站岗、岗亭、减速带、校内主干道和修剪草坪
    box(20, 0.14, 110, cx + 15, 0.76, cz + 44, MAT.path);
    box(140, 0.12, 18, cx - 12, 0.75, cz + 12, MAT.path);
    box(150, 0.14, 26, cx + 100, 0.76, cz + 42, MAT.stone || MAT.gray);
    function sentry(gx, gz) {
      box(3.4, 0.4, 3.4, gx, 0.9, gz, MAT.gray); box(3.0, 3.8, 2.6, gx, 2.9, gz, MAT.blue, null, true); box(3.4, 0.34, 3.0, gx, 4.95, gz, MAT.dark);
      box(3.1, 2.3, 0.08, gx, 2.8, gz + 1.36, MAT.glass);
    }
    sentry(cx - 18, cz + 90); sentry(cx + 50, cz + 90);
    // R111：原来是「长方躯干 + 方块头」的积木人；改成方族警校学员（方族圆角方块身 + 大檐帽 + 深蓝作训服）
    [[-6, 74], [36, 74], [8, 84], [22, 84]].forEach(function (gp, gi) {
      var px = cx + gp[0], pz = cz + gp[1];
      if (XF.actors && XF.actors.FangActor) {
        var ga = new XF.actors.FangActor({ name: '警校学员', color: 0x24486e, outfit: 0x1d3f63, outfitStyle: 'police', hair: 'buzz', hairColor: 0x1a1614, acc: 'cap', accColor: 0x16293d, scale: 1.0 });
        ga.group.position.set(px, 0.82, pz);
        ga.group.rotation.y = gi % 2 ? 0.18 : -0.18;
        ga.setPose(gi % 2 ? 'cool' : 'idle');
        (W.scene || XF.engine.scene).add(ga.group);
      } else {
        box(1.05, 1.5, 0.7, px, 1.5, pz, stdMat(0x1d3f63, 0.82), null, true);
        box(0.95, 0.82, 0.86, px, 2.75, pz, MAT.white, null, true);
        box(1.02, 0.3, 0.96, px, 3.18, pz, MAT.dark);
      }
    });
    // 主楼屋顶最高处巨大红色立体字：方岛训练驻留警校（第83章原文）
    redSign('方岛训练驻留警校', 106, 9.2, cx - 12, 35.6, cz - 9.8, 0);
    for (var rs = -3; rs <= 3; rs++) box(1.0, 3.4, 0.8, cx - 12 + rs * 15, 30.8, cz - 10.4, MAT.dark);
    // 宿舍楼：白墙浅色踢脚、成排带铁栅栏的窗、307 入口门与门牌
    box(76, 1.0, 34, cx - 118, 1.2, cz + 28, MAT.white);
    for (var dw = 0; dw < 4; dw++) {
      [-30, -16, 16, 30].forEach(function (ox) {
        var wx = cx - 118 + ox, wy = 5.0 + dw * 5.0;
        box(7.2, 2.4, 0.35, wx, wy, cz + 43.15, MAT.glass);
        for (var bi = -3; bi <= 3; bi++) box(0.12, 2.5, 0.18, wx + bi * 1.0, wy, cz + 43.4, MAT.dark);
        box(7.6, 0.2, 0.5, wx, wy - 1.35, cz + 43.35, MAT.gray);
      });
    }
    box(6.6, 8.8, 1.0, cx - 118, 5.0, cz - 9.3, MAT.gray, null, true);
    box(5.0, 7.2, 0.3, cx - 118, 4.7, cz - 8.75, stdMat(0x6e563e, 0.6), null, true);
    sign('学员宿舍 · 307', 18, 2.6, cx - 118, 10.4, cz - 8.65, 0, '#315f8f', '#ffffff');
    box(120, 0.2, 18, cx - 118, 0.76, cz - 2, MAT.path);
    // 宿舍前水磨石台阶 + 集合空地（第83章：宿舍楼前台阶与集合空地）
    for (var dstep = 0; dstep < 3; dstep++) box(18, 0.26, 1.4, cx - 118, 0.78 + dstep * 0.18, cz - 5.8 + dstep * 1.3, MAT.stone || MAT.gray);
    // 靶场（第84章：灰白水泥墙 + 尖刺铁丝网 + 绿铁门岗亭；展示区/靶道/犬舍）
    var rx = cx + 172, rz = cz - 88;
    box(96, 0.18, 74, rx, 0.74, rz, MAT.sand);
    box(96, 5.2, 1.8, rx, 3.3, rz - 36, MAT.gray, null, true); // 挡弹墙
    box(1.8, 4.4, 72, rx - 47, 2.9, rz, MAT.gray, null, true); box(1.8, 4.4, 72, rx + 47, 2.9, rz, MAT.gray, null, true);
    W.addBox && W.addBox(rx, rz - 36, 96, 3, 0.6, 6.4, 'range_wall'); W.addBox && W.addBox(rx - 47, rz, 3, 74, 0.6, 5.2, 'range_wall'); W.addBox && W.addBox(rx + 47, rz, 3, 74, 0.6, 5.2, 'range_wall');
    // 顶部一圈尖刺铁丝网立柱
    for (var fb = -24; fb <= 24; fb += 2) { cyl(0.08, 0.08, 1.4, rx + fb * 2, 7.0, rz - 36, MAT.dark, null, 6); box(0.08, 0.08, 2, rx + fb * 2, 7.7, rz - 36, MAT.dark); }
    // 靶道（5 条射击位）+ 人形靶 + 犬舍 + 展示区凉棚
    for (var lane = -2; lane <= 2; lane++) {
      box(2.6, 0.16, 54, rx + lane * 12, 0.86, rz + 6, MAT.path);
      box(2.4, 4.0, 0.22, rx + lane * 12, 2.6, rz - 26, MAT.white, null, true);
      add(new THREE.CircleGeometry(0.72, 18), MAT.red, rx + lane * 12, 2.9, rz - 25.86);
      add(new THREE.CircleGeometry(0.42, 18), MAT.white, rx + lane * 12, 2.9, rz - 25.85);
      add(new THREE.CircleGeometry(0.18, 16), MAT.red, rx + lane * 12, 2.9, rz - 25.84);
      box(3.0, 0.9, 1.4, rx + lane * 12, 1.4, rz + 24, stdMat(0x4c6b4e, 0.82), null, true);
    }
    // 犬舍（东侧三间）+ 绿铁门岗亭
    for (var ken = 0; ken < 3; ken++) { box(5.2, 3.4, 7.0, rx - 55, 2.5, rz - 22 + ken * 8.5, stdMat(0x5f7a64, 0.78), null, true); box(4.2, 2.4, 0.2, rx - 52.3, 2.2, rz - 22 + ken * 8.5, MAT.dark); }
    box(5.0, 4.2, 5.0, rx + 43, 2.9, rz + 28, stdMat(0x2f5d43, 0.7), null, true); box(5.6, 0.4, 5.6, rx + 43, 5.2, rz + 28, MAT.dark);
    sign('靶场 · 实弹射击与警犬训练区', 48, 5.2, rx, 7.8, rz + 33, 0, '#36523c', '#fff2cf');
    sign('射击位 / 狙击位 / 犬舍 / 展示区', 40, 3.2, rx - 22, 4.8, rz + 35.8, 0, '#3f4a44', '#f2e9d2');
    // 大巴停车场：两辆黄色研学大巴
    yellowBus(cx + 28, cz + 112, 0, 0.42); yellowBus(cx - 28, cz + 116, 0.12, 0.42);
    // 交互点：307 宿舍 / 综合楼大厅 / 靶场 / 陈正教官 / 返程
    reg('school_dorm307', cx - 118, cz - 7.4, 1.3, 3.6, '进入学员宿舍 307（研学住宿）', function () {
      var I = XF.world && XF.world.interiors; if (!I) return;
      var def = I.list['police_dorm307']; if (def) def.exitPos = { x: cx - 118, z: cz - 6.2, y: 0.74, ry: Math.PI };
      I.enter('police_dorm307');
    });
    reg('school_hall', cx - 12, cz - 8.6, 1.3, 3.8, '进入综合楼 · 学员事务大厅', function () {
      var I = XF.world && XF.world.interiors; if (!I) return;
      var def = I.list['police_hall']; if (def) def.exitPos = { x: cx - 12, z: cz - 7.2, y: 0.74, ry: Math.PI };
      I.enter('police_hall');
    });
    reg('school_range', rx, rz + 30, 1.3, 5.0, '靶场大门 · 参观射击区与警犬舍', function () {
      if (XF.ui.hud) XF.ui.hud.toast('第84章靶场：灰白水泥墙、尖刺铁丝网、五条靶道、狙击位和犬舍都在这边；展示区摆着拆解的模型枪和护具', 3200);
    });
    reg('school_chen', cx + 15, cz + 76, 1.4, 4.0, '和带训教官陈正说话（阿力教官）', function () {
      if (XF.ui.hud) XF.ui.hud.toast('陈正教官（二十七八岁，作训服）：五（3）班到齐了？307 宿舍先放行李，二十分钟后操场集合！', 3200);
    });
    reg('school_back', cx - 2, cz + 104, 1.4, 4.8, '返程大巴 · 回方岛学院', function () { travel(620, 0.24, -610, Math.PI, '黄色大巴沿跨海大桥回到方岛学院'); });
  }
  function buildSci(isl, rng) {
    var cx = isl.x, cz = isl.z;
    // 科学园：三座玻璃穹顶实验馆 + 射电望远镜 + 能源塔 + 广场喷泉
    var domes = [[-52, 10, 26, 16], [46, 22, 20, 13], [0, -44, 22, 14]];
    domes.forEach(function (d, i) {
      var dx = cx + d[0], dz = cz + d[1], r = d[2], h = d[3];
      cyl(r + 2, r + 4, 4.2, dx, 2.8, dz, i % 2 ? MAT.white : MAT.gray, null, 28);
      var dm = add(new THREE.SphereGeometry(r, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.glass, dx, 4.8, dz); dm.scale.y = 0.62;
      var ring = add(new THREE.TorusGeometry(r + 0.4, 0.55, 6, 30), MAT.blue, dx, 5.2, dz); ring.rotation.x = Math.PI / 2;
      for (var k = 0; k < 6; k++) { var a = k / 6 * Math.PI * 2; box(0.5, 4.2, 0.5, dx + Math.cos(a) * (r + 1.8), 2.8, dz + Math.sin(a) * (r + 1.8), MAT.glass); }
    });
    // 射电望远镜（大锅 + 支架）
    var tx = cx + 108, tz = cz - 44;
    box(10, 4, 10, tx, 2.8, tz, MAT.gray); cyl(2.2, 3, 24, tx, 16.5, tz, MAT.white, null, 14);
    var dish = add(new THREE.SphereGeometry(17, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), MAT.white, tx, 30, tz); dish.rotation.set(0.75, 0, 0.3); dish.scale.y = 0.42;
    var dishRim = add(new THREE.TorusGeometry(17, 0.5, 6, 28), MAT.blue, tx, 30, tz); dishRim.rotation.set(0.75 + Math.PI / 2, 0, 0.3); dishRim.scale.set(1, 1, 1);
    // 能源塔 + 风车
    var ex = cx - 110, ez = cz - 44;
    cyl(6, 9, 34, ex, 17.8, ez, MAT.white, null, 16);
    for (var q = 0; q < 3; q++) { var qa = q / 3 * Math.PI * 2; var rng2 = add(new THREE.TorusGeometry(8.4, 0.55, 6, 20), MAT.blue, ex, 12 + q * 10, ez); rng2.rotation.x = Math.PI / 2; }
    add(new THREE.SphereGeometry(4.5, 14, 10), MAT.glow, ex, 37.5, ez);
    // 广场喷泉 + 步道 + 招牌
    cyl(14, 15, 1.6, cx, 1.4, cz + 42, MAT.stone || MAT.gray, null, 28);
    cyl(11, 11, 1.8, cx, 1.45, cz + 42, MAT.glass, null, 28);
    cyl(1.4, 2.2, 8, cx, 5.4, cz + 42, MAT.white, null, 12);
    sign('4号岛 · 方岛科学园', 62, 7, cx, 14.5, cz + 104, 0, '#17445c', '#d9f2ff');
    box(44, 8, 4, cx, 4.8, cz + 104, MAT.gray); box(48, 1.2, 5, cx, 9.2, cz + 104, MAT.blue);
    for (var l = 0; l < 10; l++) { var la = l / 10 * Math.PI * 2; lamp(cx + Math.cos(la) * 70, cz + Math.sin(la) * 48, 6.5); }
    for (var tr = 0; tr < 18; tr++) { var ra = rng() * 6.28, rf = 0.62 + rng() * 0.3; tree(cx + Math.cos(ra) * isl.rx * rf, cz + Math.sin(ra) * isl.rz * rf, 0.85 + rng() * 0.3, MAT.leaf, 'round'); }
  }
  function buildPark(isl, rng) {
    var cx = isl.x, cz = isl.z;
    // 人民公园：中心湖 + 九曲桥 + 湖心亭 + 樱花林 + 雕像广场 + 草坪
    var lake = add(new THREE.CircleGeometry(1, 44), MAT.water, cx - 18, 0.74, cz + 10); lake.rotation.x = -Math.PI / 2; lake.scale.set(84, 52, 1);
    var shore = add(new THREE.TorusGeometry(1, 0.055, 4, 56), MAT.path, cx - 18, 0.8, cz + 10); shore.rotation.x = Math.PI / 2; shore.scale.set(86, 54, 1);
    // 九曲桥
    box(7, 0.4, 56, cx - 18, 1.15, cz + 10, MAT.stone || MAT.white); box(44, 0.4, 7, cx - 18, 1.16, cz - 14, MAT.stone || MAT.white);
    // 湖心亭
    var px = cx - 18, pz = cz - 14;
    cyl(8.5, 9.5, 0.8, px, 1.6, pz, MAT.path, null, 20);
    for (var p = 0; p < 6; p++) { var pa = p / 6 * Math.PI * 2; cyl(0.45, 0.45, 6.2, px + Math.cos(pa) * 6.2, 5.1, pz + Math.sin(pa) * 6.2, MAT.wood, null, 8); }
    var roof = add(new THREE.ConeGeometry(10.2, 4.8, 8), MAT.red, px, 10.2, pz); roof.castShadow = true; add(new THREE.SphereGeometry(0.8, 8, 6), MAT.gold, px, 12.8, pz);
    // 雕像广场（南入口）
    var sx = cx + 2, sz = cz + 78;
    cyl(16, 17.5, 1.4, sx, 1.3, sz, MAT.path, null, 28); cyl(5, 6.2, 5.0, sx, 4.4, sz, MAT.gray, null, 16);
    cyl(2.2, 3.0, 6.5, sx, 10.1, sz, MAT.gray, null, 16); add(new THREE.SphereGeometry(2.4, 12, 10), MAT.gray, sx, 14.2, sz);
    box(3.2, 4.6, 1.2, sx + 1.2, 10.8, sz + 1.2, MAT.gray);
    sign('5号岛 · 人民公园', 58, 7, cx + 2, 11.5, cz + 118, 0, '#285f47', '#fff2c8');
    box(4, 12, 4, cx - 26, 6.8, cz + 118, MAT.gray); box(4, 12, 4, cx + 30, 6.8, cz + 118, MAT.gray); box(62, 2.2, 3.4, cx + 2, 13.2, cz + 118, MAT.red);
    // 樱花林 + 绿树 + 长椅 + 灯 + 草坪
    for (var s = 0; s < 34; s++) {
      var a = rng() * 6.28, rf = 0.4 + rng() * 0.5, tx = cx + Math.cos(a) * isl.rx * rf, tz = cz + Math.sin(a) * isl.rz * rf;
      if (Math.abs(tx - (cx - 18)) < 96 && Math.abs(tz - (cz + 10)) < 64) continue;
      tree(tx, tz, 0.85 + rng() * 0.55, s % 3 === 0 ? MAT.sakura : (s % 2 ? MAT.leaf : MAT.leaf2), s % 4 === 0 ? 'pine' : 'round');
    }
    for (var b = 0; b < 12; b++) { var ba = b / 12 * Math.PI * 2; bench(cx + Math.cos(ba) * 108, cz + Math.sin(ba) * 64, -ba + Math.PI / 2); lamp(cx + Math.cos(ba + 0.26) * 114, cz + Math.sin(ba + 0.26) * 70, 6.5); }
    // 小拱桥 + 游船
    box(18, 1.6, 6, cx + 58, 2.6, cz + 34, MAT.wood); box(1.0, 1.1, 6, cx + 49, 3.4, cz + 34, MAT.wood); box(1.0, 1.1, 6, cx + 67, 3.4, cz + 34, MAT.wood);
    for (var bt = 0; bt < 4; bt++) { var bx2 = cx - 56 + bt * 24, bz2 = cz + 34 + (bt % 2) * 14; box(11, 1.4, 4.4, bx2, 1.1, bz2, [MAT.red, MAT.yellow, MAT.blue, MAT.white][bt]); box(7, 1.2, 4.6, bx2, 2.1, bz2, MAT.wood); }
  }
  // R61：主岛 ↔ 五座附属岛交通 + 各岛可玩内容 / 建筑物碰撞
  function buildTravel() {
    var f = ISLES[0], s2 = ISLES[1], s3 = ISLES[2], s4 = ISLES[3], s5 = ISLES[4];
    // ---- 跨海大桥东端 → 3号岛下桥引道 ----
    // R75：改回全桥宽 26m 的连续沥青下坡道（x 2100→2220，y 6.06→0.66）。
    // 此前只有 10.2m 宽、逐级 0.41m 的窄台阶，桥面外侧车道在 x>2100 悬空入海，走上去会掉下去。
    (function () {
      var RAMP_X0 = 2100, RAMP_X1 = 2220, RAMP_L = 120, RAMP_DROP = 5.4, RAMP_SLOPE = Math.atan2(RAMP_DROP, RAMP_L);
      var rampLen = Math.sqrt(RAMP_L * RAMP_L + RAMP_DROP * RAMP_DROP);
      function rampY(x) { return 6.06 - Math.max(0, Math.min(1, (x - RAMP_X0) / RAMP_L)) * RAMP_DROP; }
      var roadMat = new THREE.MeshStandardMaterial({ color: 0x3c464f, roughness: 0.88 });
      var g = new THREE.Group(); g.position.set(RAMP_X0, 6.06, 250); g.rotation.z = -RAMP_SLOPE;
      (W.scene || XF.engine.scene).add(g);
      // 路面板（顶面与物理坡面一致）
      var deck = box(rampLen + 0.3, 0.5, 26, rampLen / 2, -0.25, 0, roadMat, g, true); deck.receiveShadow = true;
      // 标线：中央双黄线、两条车道虚线、两侧白边线
      box(rampLen, 0.03, 0.16, rampLen / 2, 0.02, -0.15, MAT.yellow, g);
      box(rampLen, 0.03, 0.16, rampLen / 2, 0.02, 0.15, MAT.yellow, g);
      box(rampLen, 0.03, 0.18, rampLen / 2, 0.02, -12.35, MAT.white, g);
      box(rampLen, 0.03, 0.18, rampLen / 2, 0.02, 12.35, MAT.white, g);
      for (var k = 0; k < 10; k++) {
        box(6.2, 0.03, 0.14, 5.4 + k * 12, 0.02, -5.8, MAT.white, g);
        box(6.2, 0.03, 0.14, 5.4 + k * 12, 0.02, 5.8, MAT.white, g);
      }
      // 护栏横梁（随坡倾斜）+ 立柱 / 路灯 / 桥墩（竖直，按坡面高度落位）
      [-12.94, 12.94].forEach(function (rz) {
        box(rampLen, 0.16, 0.16, rampLen / 2, 1.0, rz, MAT.white, g);
        box(rampLen, 0.1, 0.1, rampLen / 2, 0.62, rz, MAT.gray, g);
      });
      for (var px = RAMP_X0 + 2; px <= RAMP_X1; px += 8) {
        var py = rampY(px);
        [-12.94, 12.94].forEach(function (rz) {
          box(0.14, 1.1, 0.14, px, py + 0.5, 250 + rz, MAT.gray);
        });
      }
      for (var lx = RAMP_X0 + 20; lx <= RAMP_X1 - 10; lx += 40) {
        var ly = rampY(lx);
        [237.0, 263.0].forEach(function (lz) {
          cyl(0.09, 0.12, 5.4, lx, ly + 2.7, lz, MAT.gray, null, 6);
          box(0.9, 0.14, 0.34, lx + (lz < 250 ? 0.35 : -0.35), ly + 5.3, lz, MAT.gray);
        });
      }
      for (var bx = RAMP_X0 + 15; bx < RAMP_X1; bx += 25) {
        var by = rampY(bx), hh = by + 0.9;
        [243, 257].forEach(function (bz) {
          box(2.2, hh, 2.2, bx, by - 0.55 - hh / 2, bz, MAT.gray);
        });
      }
      // 坡面支撑碰撞：每 2m 一段、全宽 26m，级差 0.09m（远小于 0.45 步高），确保岛面走上坡道与桥上行走一样平顺
      for (var cx = RAMP_X0; cx < RAMP_X1; cx += 2) {
        var topY = rampY(cx + 1);
        W.addBox && W.addBox(cx + 1, 250, 2.05, 26, topY - 0.6, topY, 'sat_bridge_ramp');
      }
      // 护栏碰撞（只挡两侧，不挡路面）
      for (var sx = RAMP_X0; sx < RAMP_X1; sx += 15) {
        var sy = rampY(sx + 7.5);
        [237.06, 262.94].forEach(function (sz) {
          W.addBox && W.addBox(sx + 7.5, sz, 15.2, 0.25, sy - 0.8, sy + 1.05, 'sat_bridge_rail');
        });
      }
    })();
    // 下桥后的校内柏油路：绕过西翼楼西侧接南侧校内路与正门（R75：不再穿过宿舍与教学楼）
    box(66, 0.12, 14, 2242, 0.68, 250, MAT.dark);
    box(14, 0.12, 78, 2273, 0.68, 285, MAT.dark);
    box(100, 0.12, 14, 2323, 0.68, 320, MAT.dark);
    box(14, 0.12, 104, 2352, 0.68, 292, MAT.dark);
    sign('方岛训练驻留警校 →', 28, 3.2, 2246, 4.2, 260.5, 0, '#1d4e7a', '#fff4cf');
    box(1.4, 4.4, 1.4, 2234, 2.8, 261, MAT.gray); box(1.4, 4.4, 1.4, 2258, 2.8, 261, MAT.gray);
    // ---- 方岛学院门口：五岛研学专线候车亭（五个站牌，可直达每座岛）----
    box(190, 0.16, 12, 620, 0.24, -602, MAT.path);
    box(188, 0.22, 13, 620, 4.2, -604, MAT.blue, null, true);
    for (var p = 0; p < 8; p++) box(0.4, 4.0, 0.4, 532 + p * 25, 2.2, -608, MAT.gray);
    sign('附属岛研学专线 · 候车亭', 54, 3.6, 620, 5.0, -598.8, 0, '#1f5f8f', '#fff4cf');
    var dest = [
      { id: 1, key: 'fun', label: '1号岛 · 方岛欢乐游乐园', x: f.x, y: 0.76, z: f.z + 114, yaw: 0, s: f },
      { id: 2, key: 'sams', label: '2号岛 · 山姆会员商店', x: s2.x, y: 0.76, z: s2.z + 106, yaw: 0, s: s2 },
      { id: 3, key: 'school', label: '3号岛 · 警校研学基地', x: s3.x + 15, y: 0.76, z: s3.z + 104, yaw: 0, s: s3 },
      { id: 4, key: 'sci', label: '4号岛 · 方岛科学园', x: s4.x, y: 0.76, z: s4.z + 108, yaw: 0, s: s4 },
      { id: 5, key: 'park', label: '5号岛 · 人民公园', x: s5.x + 2, y: 0.76, z: s5.z + 110, yaw: 0, s: s5 }
    ];
    dest.forEach(function (d, di) {
      var hx = 540 + di * 40, hz = -598;
      box(2.6, 3.0, 0.3, hx, 1.75, hz - 4.2, MAT.blue, null, true);
      box(2.2, 0.9, 0.36, hx, 2.7, hz - 4.2, MAT.yellow);
      box(0.9, 0.9, 0.9, hx + 1.4, 0.72, hz - 3.4, MAT.dark);
      sign(d.id + ' 号岛专线', 12, 2.8, hx, 4.5, hz - 3.5, 0, '#17445c', '#ffe9a8');
      reg('line_' + d.id, hx, hz, 1.4, 4.2, '研学大巴 · ' + d.label + '（上车出发）', (function (dd) {
        return function () {
          travel(dd.x, dd.y, dd.z, dd.yaw, '黄色研学大巴驶过跨海大桥，抵达' + dd.label);
          if (XF.ui.hud) XF.ui.hud.toast('到达 ' + dd.label + '，往岛内走就能看到入口和互动点', 2200);
        };
      })(d));
      // 岛上的返程站牌
      var rb = { x: d.x + (d.id === 3 ? -38 : -26), z: d.z + 6 };
      box(2.2, 2.8, 0.26, rb.x, 1.8, rb.z, MAT.blue, null, true);
      sign('返程 · 方岛学院', 10, 2.2, rb.x, 3.5, rb.z + 0.16, 0, '#17445c', '#fff4cf');
      reg('back_' + d.id, rb.x, rb.z + 1.2, 1.4, 4.2, '返程大巴 · 回方岛学院', (function () {
        return function () { travel(620, 0.24, -604, Math.PI, '研学大巴回到方岛学院门口'); };
      })());
    });
    // ---- 1号岛：游乐园玩法 + 设施碰撞 ----
    var fc = f.x - 58, fz = f.z - 28;
    reg('fun_ferris', fc, fz + 22, 1.4, 5.2, '排队乘坐摩天轮（方岛之眼观景）', function () {
      if (XF.ui.hud) XF.ui.hud.toast('摩天轮缓缓升到最高点：整座 1 号岛、跨海大桥和方岛的楼群都在脚下，海风很舒服', 3200);
    });
    reg('fun_carousel', f.x + 52, f.z + 26, 1.4, 4.8, '乘坐旋转木马', function () { if (XF.ui.hud) XF.ui.hud.toast('旋转木马伴着音乐转了一圈，彩色灯带一闪一闪', 2600); });
    reg('fun_coaster', f.x + 82, f.z - 42, 1.4, 5.2, '过山车站台 · 排队乘欢乐号', function () { if (XF.ui.hud) XF.ui.hud.toast('欢乐号过山车俯冲、回环、贴着海岸线飞驰，全岛都是尖叫声', 3000); });
    W.addBox && W.addBox(f.x + 82, f.z - 58, 38, 21, 0.6, 5.2, 'coaster_station');
    W.addBox && W.addBox(f.x - 24, f.z + 104, 3.4, 3.4, 0.6, 16, 'fun_gate'); W.addBox && W.addBox(f.x + 24, f.z + 104, 3.4, 3.4, 0.6, 16, 'fun_gate');
    // ---- 2号岛：山姆会员商店可进入 + 停车场碰撞 ----
    reg('sams_enter', s2.x, s2.z + 49, 1.4, 5.2, '推开玻璃门 · 进入山姆会员商店', function () {
      var I = XF.world && XF.world.interiors; if (!I || !I.enterGenericShop) return;
      var info = { name: '山姆会员商店', kind: 'retail', doorX: s2.x, doorZ: s2.z + 46, ry: Math.PI };
      if (I.enterGenericShop(info)) { if (I.current) I.current.exitPos = { x: s2.x, z: s2.z + 46, y: 0.74, ry: Math.PI }; }
    });
    reg('sams_fuel', s2.x - 130, s2.z - 8, 1.4, 4.4, '山姆加油站 · 会员服务台', function () { if (XF.ui.hud) XF.ui.hud.toast('会员加油站：92/95 号油枪、玻璃水和便利店热咖啡，持会员卡优惠', 2800); });
    // ---- 4号岛：科学园三座馆与研学点位 ----
    reg('sci_forest', s4.x - 52, s4.z + 38, 1.4, 5.2, '进入立体森林温室（研学点）', function () { if (XF.ui.hud) XF.ui.hud.toast('立体森林温室：三层环形栈道种着热带雨林植物，空气湿润，头顶是玻璃穹顶', 3000); });
    reg('sci_ocean', s4.x + 46, s4.z + 42, 1.4, 5.0, '参观海岛生态观测站（研学点）', function () { if (XF.ui.hud) XF.ui.hud.toast('海岛生态观测站：大屏上跳动着方岛近海的潮汐、珊瑚和鱼群数据', 3000); });
    reg('sci_relic', s4.x, s4.z - 22, 1.4, 5.0, '走进历史遗迹复原区（研学点）', function () { if (XF.ui.hud) XF.ui.hud.toast('历史遗迹复原区：等比复原的海岛渔村石屋和旧灯塔模型，讲解牌写着方岛百年渔港史', 3200); });
    reg('sci_dome', s4.x - 52, s4.z + 10, 1.4, 5.0, '参观穹顶实验馆', function () { if (XF.ui.hud) XF.ui.hud.toast('穹顶实验馆：会发光的植物培养架、机器人臂和风洞实验装置排成一圈', 3000); });
    reg('sci_radio', s4.x + 108, s4.z - 20, 1.4, 5.0, '射电望远镜 · 听宇宙的声音', function () { if (XF.ui.hud) XF.ui.hud.toast('巨大的白色射电锅缓缓转向天空，耳机里传来脉冲星规律的滴答声', 3000); });
    domes4().forEach(function (d, i) { W.addCircle && W.addCircle(s4.x + d[0], s4.z + d[1], d[2] + 3.5, 0.6, 5.2, 'sci_dome'); });
    W.addCircle && W.addCircle(s4.x + 108, s4.z - 44, 8, 0.6, 28, 'sci_radio');
    W.addCircle && W.addCircle(s4.x - 110, s4.z - 44, 8, 0.6, 36, 'sci_energy');
    // ---- 5号岛：人民公园玩法与桥/亭碰撞 ----
    reg('park_boat', s5.x + 58, s5.z + 42, 1.4, 4.8, '乘坐脚踏游船游湖', function () { if (XF.ui.hud) XF.ui.hud.toast('脚踏船慢慢划进湖心，樱花花瓣落在水面上，远处湖心亭的飞檐倒映在水里', 3200); });
    reg('park_pav', s5.x - 18, s5.z - 4, 1.4, 4.6, '湖心亭 · 歇脚看风景', function () { if (XF.ui.hud) XF.ui.hud.toast('湖心亭里凉风习习，九曲桥、樱花林和整片湖面一览无余', 2800); });
    reg('park_sakura', s5.x + 86, s5.z - 12, 1.4, 5.0, '樱花林 · 拍照散步', function () { if (XF.ui.hud) XF.ui.hud.toast('樱花林开了满树粉白，风一吹就下起花瓣雨', 2600); });
    reg('park_statue', s5.x + 2, s5.z + 90, 1.4, 4.8, '雕像广场 · 读纪念碑文', function () { if (XF.ui.hud) XF.ui.hud.toast('纪念碑刻着历代守护方岛的普通人名字，底座摆着市民献的白菊', 3000); });
    W.addCircle && W.addCircle(s5.x - 18, s5.z - 14, 9.2, 0.6, 4.0, 'park_pavilion');
    W.addBox && W.addBox(s5.x + 2, s5.z + 78, 22, 22, 0.6, 11, 'park_statue');
  }
  function domes4() { return [[-52, 10, 26], [46, 22, 20], [0, -44, 22]]; }

  function build() {
    if (built) return;
    var sc = W.scene || (XF.engine && XF.engine.scene); if (!sc) return;
    built = true; mats();
    var rng = (function (s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(59059);
    ISLES.forEach(function (isl) { base(isl, rng); });
    buildFun(ISLES[0], rng); buildSams(ISLES[1]); buildSchool(ISLES[2], rng); buildSci(ISLES[3], rng); buildPark(ISLES[4], rng);
    try { buildTravel(); } catch (e) { console.warn('[sat_islands] travel build failed', e); }
    W.satIslands = ISLES;
    console.log('[sat_islands] 5 座附属岛 3D 已建造');
  }
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function () {
      if (!built && XF.game && (XF.game.mode === 'play' || XF.game.mode === 'explore')) {
        try { build(); } catch (e) { console.warn('[sat_islands] build failed', e); }
      }
    });
  }
  W.buildSatIslands = build;
})();