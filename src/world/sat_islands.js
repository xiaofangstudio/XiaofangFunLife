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
  function tree(x, z, s, mat, kind) {
    s = s || 1; mat = mat || MAT.leaf;
    var g = new THREE.Group();
    var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.72 * s, 5 * s, 8), MAT.trunk); tr.position.y = 2.5 * s; g.add(tr);
    if (kind === 'pine') {
      for (var i = 0; i < 3; i++) { var c = new THREE.Mesh(new THREE.ConeGeometry((3.3 - i * 0.65) * s, 4.6 * s, 9), mat); c.position.y = (4.2 + i * 2.5) * s; g.add(c); }
    } else {
      var s1 = new THREE.Mesh(new THREE.SphereGeometry(3.4 * s, 12, 9), mat); s1.position.y = 6.6 * s; s1.scale.y = 0.86; g.add(s1);
      var s2 = new THREE.Mesh(new THREE.SphereGeometry(2.4 * s, 10, 8), mat); s2.position.set(1.8 * s, 5.6 * s, 0.6 * s); g.add(s2);
      var s3 = new THREE.Mesh(new THREE.SphereGeometry(2.2 * s, 10, 8), mat); s3.position.set(-1.7 * s, 5.9 * s, -0.8 * s); g.add(s3);
    }
    g.position.set(x, 0.85, z); (W.scene || XF.engine.scene).add(g); return g;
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
    W.addCircle && W.addCircle(isl.x, isl.z, Math.min(isl.rx, isl.rz) * 0.92, 0.62, 1, 'sat_island_' + isl.id);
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
    box(72, 24, 30, cx - 118, 12.6, cz + 28, MAT.gray, null, true); box(76, 1.6, 34, cx - 118, 25.4, cz + 28, MAT.white);
    for (var w2 = 0; w2 < 6; w2++) box(64, 1.4, 0.4, cx - 118, 5.2 + w2 * 3.4, cz + 43.2, MAT.glass);
    // 大门 + 围栏 + 警车
    box(6, 14, 6, cx - 12, 7.6, cz + 96, MAT.gray, null, true); box(6, 14, 6, cx + 42, 7.6, cz + 96, MAT.gray, null, true);
    box(60, 2.4, 3, cx + 15, 15.2, cz + 96, MAT.blue); sign('3号岛 · 方岛警察学院', 54, 4.8, cx + 15, 15.2, cz + 97.7, 0, '#1d4e7a', '#ffffff');
    for (var f = -16; f <= 16; f++) box(0.4, 3.2, 0.4, cx + 15 + f * 4, 2.1, cz + 96, MAT.dark);
    box(8, 3.2, 16, cx + 10, 2.4, cz + 76, MAT.white); box(7, 2.0, 8, cx + 10, 4.0, cz + 76, MAT.glass); box(2.4, 0.55, 1.2, cx + 10, 5.35, cz + 76, MAT.red);
    // 校园树阵 + 灯
    for (var tr = 0; tr < 26; tr++) { var tx = cx - 170 + (tr % 13) * 29, tz = cz + (tr < 13 ? 72 : -72); tree(tx, tz, 0.85 + (tr % 3) * 0.1, tr % 2 ? MAT.leaf : MAT.leaf2, 'round'); }
    for (var l = 0; l < 10; l++) lamp(cx - 135 + l * 30, cz + 58, 7);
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
  function build() {
    if (built) return;
    var sc = W.scene || (XF.engine && XF.engine.scene); if (!sc) return;
    built = true; mats();
    var rng = (function (s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(59059);
    ISLES.forEach(function (isl) { base(isl, rng); });
    buildFun(ISLES[0], rng); buildSams(ISLES[1]); buildSchool(ISLES[2], rng); buildSci(ISLES[3], rng); buildPark(ISLES[4], rng);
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