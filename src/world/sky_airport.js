/* 小方趣生活 · R94 天空王国 · 云上机场（全面重做）
 * 深色沥青机坪/道路 + 蓝玻璃幕墙 + 暖木色大厅内景，高对比、有体量、有细节。
 * 南侧陆侧（站前广场 / 落客道 / 出租车 / 巴士岛 / 停车场）→ 航站楼（出发大厅·值机岛·安检·候机厅·登机口 A1–A3 /
 * 西翼到达厅·环形行李转盘）→ 北侧机坪（客机 + 廊桥 + 地服）→ 东侧滑行道绕回南侧跑道（1200m）；西侧塔台，东侧机库、油库、消防站。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  XF.world.buildSkyAirport = function (E) {
    var OY = XF.world.skycity.y, AX = E.airport.x, AZ = E.airport.z, GRP = E.group, PI = Math.PI;
    var FL = OY + 0.24;
    function std(c, r, m, e, ei) { var p = { color: c, roughness: r === undefined ? 0.8 : r, metalness: m || 0 }; if (e) { p.emissive = e; p.emissiveIntensity = ei || 0.55; } return new THREE.MeshStandardMaterial(p); }
    function glow(c) { return new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); }
    // ---------- 材质（低明度、低反光，避免整片过曝发白）----------
    var mGrass = std(0x4f7549, 0.97), mAsph = std(0x2c3137, 0.95), mApron = std(0x50575f, 0.93), mConc = std(0x9a9fa2, 0.88),
      mKerb = std(0xc9cac4, 0.82), mWhite = std(0xdedcd4, 0.7), mCream = std(0xece7da, 0.64), mRoof = std(0x5f6f7b, 0.52, 0.35),
      mRoofD = std(0x37424b, 0.56, 0.3), mSteel = std(0x8c99a2, 0.36, 0.6), mDark = std(0x20272d, 0.62, 0.15), mNavy = std(0x0d2b40, 0.55, 0.15),
      mBlue = std(0x0f628d, 0.5, 0.12), mSky = std(0x2b83aa, 0.46, 0.1), mTeal = std(0x148597, 0.5, 0.1), mRed = std(0xb23a2e, 0.6),
      mWood = std(0x94673a, 0.82), mWoodD = std(0x5c4325, 0.86), mSeat = std(0x1d6b93, 0.72), mFloor = std(0xa2957f, 0.66),
      mCeil = std(0x1b242b, 0.92), mPlane = std(0xe6e7e3, 0.42, 0.15), mPlaneB = std(0x0e6696, 0.45, 0.12), mPlaneT = std(0x128c99, 0.45, 0.12),
      mPlaneR = std(0xb2402e, 0.45, 0.12), mGreen = std(0x3a663c, 0.95), mGreen2 = std(0x4a7d45, 0.95), mTrunk = std(0x5f4229, 0.9),
      mMarkW = std(0xc9cbc6, 0.86), mMarkY = std(0xcfa72f, 0.86), mSoil = std(0x6a5a45, 0.95),
      mGlowW = glow(0xffe2ae), mGlowC = glow(0x86e2ff), mBeacon = glow(0xff4a36), mGreenL = glow(0x7dffb2), mAmber = glow(0xffbe45);
    var mGlass = new THREE.MeshStandardMaterial({ color: 0x2a6a8c, roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
    // R94：飞机蒙皮/涂装是光滑铝皮，不套 realism_mat 的灰泥砖纹（否则白机身像起皮的墙）
    mPlane.userData.rlSeen = true; mPlaneB.userData.rlSeen = true; mPlaneT.userData.rlSeen = true; mPlaneR.userData.rlSeen = true;
    // ---------- 画布贴图（自带颗粒/分格，让大面不“惨白”）----------
    function tex(draw, w, h, rx, ry) {
      var t = U.tex(U.canvas(w, h, draw, false), { repeat: [rx || 1, ry || 1], wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
      return t;
    }
    function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
    var texGrass = tex(function (c, w, h) {
      c.fillStyle = '#4c7247'; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 380; i++) { var x = hash(i) * w, y = hash(i + 500) * h, r = 6 + hash(i + 900) * 22; c.fillStyle = hash(i + 77) > 0.5 ? 'rgba(62,104,58,.55)' : 'rgba(96,132,82,.4)'; c.beginPath(); c.ellipse(x, y, r, r * 0.55, hash(i) * 3, 0, 6.3); c.fill(); }
    }, 256, 256, 96, 36);
    var texAsph = tex(function (c, w, h) {
      c.fillStyle = '#2d3238'; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 900; i++) { var x = hash(i + 11) * w, y = hash(i + 311) * h; c.fillStyle = hash(i + 21) > 0.5 ? 'rgba(120,128,136,.22)' : 'rgba(10,12,14,.35)'; c.fillRect(x, y, 1 + hash(i) * 2.4, 1 + hash(i + 5) * 2.4); }
      for (var k = 0; k < 5; k++) { c.strokeStyle = 'rgba(16,18,20,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hash(k + 3) * w, 0); c.bezierCurveTo(hash(k + 8) * w, h * 0.4, hash(k + 13) * w, h * 0.6, hash(k + 18) * w, h); c.stroke(); }
    }, 256, 256, 60, 3);
    var texApron = tex(function (c, w, h) {
      c.fillStyle = '#555d65'; c.fillRect(0, 0, w, h);
      for (var i = 0; i < 500; i++) { c.fillStyle = hash(i + 3) > 0.5 ? 'rgba(140,148,155,.16)' : 'rgba(28,32,36,.28)'; c.fillRect(hash(i + 30) * w, hash(i + 60) * h, 2 + hash(i) * 5, 2 + hash(i + 9) * 5); }
      c.strokeStyle = 'rgba(34,38,43,.75)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
    }, 256, 256, 26, 6);
    var texPave = tex(function (c, w, h) {
      c.fillStyle = '#b3b0a6'; c.fillRect(0, 0, w, h);
      var n = 4, s = w / n;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { var v = 168 + Math.floor(hash(i * 9 + j * 3) * 22); c.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 12) + ')'; c.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); }
      c.strokeStyle = 'rgba(122,119,110,.9)'; c.lineWidth = 2.4; for (var q = 0; q <= n; q++) { c.beginPath(); c.moveTo(q * s, 0); c.lineTo(q * s, h); c.moveTo(0, q * s); c.lineTo(w, q * s); c.stroke(); }
    }, 256, 256, 62, 4.6);
    var texTile = tex(function (c, w, h) {
      c.fillStyle = '#b9ae99'; c.fillRect(0, 0, w, h);
      var n = 4, s = w / n;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { var v = 190 + Math.floor(hash(i * 7 + j * 5 + 2) * 26); c.fillStyle = 'rgb(' + v + ',' + (v - 8) + ',' + (v - 26) + ')'; c.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); if (i === j) { c.fillStyle = 'rgba(255,248,232,.14)'; c.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); } }
      c.strokeStyle = 'rgba(120,108,90,.85)'; c.lineWidth = 2.2; for (var q = 0; q <= n; q++) { c.beginPath(); c.moveTo(q * s, 0); c.lineTo(q * s, h); c.moveTo(0, q * s); c.lineTo(w, q * s); c.stroke(); }
    }, 256, 256, 38, 10.5);
    var texFacade = tex(function (c, w, h) {
      c.fillStyle = '#0b2130'; c.fillRect(0, 0, w, h);
      var cols = 4, cw = w / cols, topH = h * 0.7;
      for (var i = 0; i < cols; i++) {
        var g = c.createLinearGradient(0, 0, 0, topH); g.addColorStop(0, '#2c6d94'); g.addColorStop(0.45, '#18425e'); g.addColorStop(1, '#0e2a3e');
        c.fillStyle = g; c.fillRect(i * cw + 5, 8, cw - 10, topH - 14);
        c.save(); c.beginPath(); c.rect(i * cw + 5, 8, cw - 10, topH - 14); c.clip();
        c.strokeStyle = 'rgba(150,210,235,.2)'; c.lineWidth = 12; c.beginPath(); c.moveTo(i * cw - 20, topH); c.lineTo(i * cw + cw * 0.75, 0); c.stroke();
        c.restore();
        // 下层：通透的暖色大厅窗 + 深色门窗
        var lit = (i % 3 !== 1);
        var g2 = c.createLinearGradient(0, topH + 6, 0, h); g2.addColorStop(0, lit ? '#f2c987' : '#1d3f56'); g2.addColorStop(1, lit ? '#c98f52' : '#122c3e');
        c.fillStyle = g2; c.fillRect(i * cw + 5, topH + 6, cw - 10, h - topH - 12);
        c.fillStyle = 'rgba(20,30,36,.55)'; for (var m2 = 1; m2 < 4; m2++) c.fillRect(i * cw + 5 + (cw - 10) * m2 / 4 - 2, topH + 6, 4, h - topH - 12);
      }
      c.fillStyle = '#c8ced0'; c.fillRect(0, topH - 5, w, 10); c.fillRect(0, 0, w, 8);
      for (var k = 0; k <= cols; k++) c.fillRect(k * cw - 4, 0, 8, h);
    }, 512, 256, 28.75, 1);
    function matTex(t, c, r, m, side) { return new THREE.MeshStandardMaterial({ map: t, color: c || 0xffffff, roughness: r === undefined ? 0.8 : r, metalness: m || 0, side: side || THREE.FrontSide }); }
    var mGrassT = matTex(texGrass, 0xffffff, 0.97), mAsphT = matTex(texAsph, 0xffffff, 0.95), mApronT = matTex(texApron, 0xffffff, 0.93),
      mPaveT = matTex(texPave, 0xffffff, 0.84), mTileT = matTex(texTile, 0xffffff, 0.5, 0.04),
      mFacade = matTex(texFacade, 0xffffff, 0.24, 0.3, THREE.DoubleSide);
    // ---------- 合并输出器 ----------
    var ST = {};
    function mk(k, mat, cast, recv) { ST[k] = { b: new XF.world.Builder(), mat: mat, cast: cast !== false, recv: recv !== false }; }
    function box_(k, w, h, d, x, y, z, ry) { var g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(AX + x, OY + y, AZ + z); ST[k].b.geoms.push(g); }
    function cyl_(k, rt, rb, h, seg, x, y, z) { var g = new THREE.CylinderGeometry(rt, rb, h, seg); g.translate(AX + x, OY + y, AZ + z); ST[k].b.geoms.push(g); }
    function sph_(k, r, x, y, z, sx, sy, sz) { var g = new THREE.SphereGeometry(r, 8, 6); if (sx) g.scale(sx, sy, sz); g.translate(AX + x, OY + y, AZ + z); ST[k].b.geoms.push(g); }
    function flatm(mat, w, d, x, y, z, rot) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -PI / 2; if (rot) m.rotation.z = rot; m.position.set(AX + x, OY + y, AZ + z); m.receiveShadow = true; GRP.add(m); return m; }
    function wallm(mat, w, h, x, y, z, ry) { var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(AX + x, OY + y, AZ + z); m.rotation.y = ry || 0; GRP.add(m); return m; }
    // 标牌（单面 PlaneGeometry；需要双面请调两次，避免 DoubleSide 背面镜像反字）
    function board(lines, w, h, x, y, z, ry, bg, accent) {
      var cv = U.canvas(1536, Math.max(200, Math.round(1536 * h / w)), function (c, cw, ch) {
        var g = c.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, bg || '#0d2433'); g.addColorStop(1, '#07141f');
        c.fillStyle = g; c.fillRect(0, 0, cw, ch);
        c.strokeStyle = accent || 'rgba(140,220,255,.5)'; c.lineWidth = 6; c.strokeRect(5, 5, cw - 10, ch - 10);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        var n = lines.length, step = ch / (n + 0.35);
        for (var i = 0; i < n; i++) {
          var ln = lines[i]; c.fillStyle = ln[2] || '#ffe6a0';
          c.font = '900 ' + Math.floor(step * (ln[1] || 0.7)) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
          c.fillText(ln[0], cw / 2, step * (i + 0.72));
        }
      }, false);
      var t = U.tex(cv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
      m.position.set(AX + x, OY + y, AZ + z); m.rotation.y = ry || 0; GRP.add(m); return m;
    }
    function board2(lines, w, h, x, y, z, bg, accent) { // 双面各自正向
      board(lines, w, h, x, y, z + 0.11, 0, bg, accent); board(lines, w, h, x, y, z - 0.11, PI, bg, accent);
    }
    function wb(cx, cz, w, d, y0, y1, tag) { XF.world.addBox(AX + cx, AZ + cz, w, d, OY + y0, OY + y1, tag || 'sky_airport'); }
    function reg(id, cx, cz, cy, r, label, action) { if (XF.game && XF.game.registerInteractable) XF.game.registerInteractable({ id: id, x: AX + cx, z: AZ + cz, y: OY + cy, r: r, label: label, action: action }); }
    function toast(msg, ms) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg, ms || 2800); }
    function sfx(n) { if (XF.audio && XF.audio.ready) { try { XF.audio.sfx(n || 'ui'); } catch (e) { } } }
    // 登记所有合并桶
    mk('conc', mConc, true, false); mk('white', mWhite, true, false); mk('cream', mCream, true, false); mk('roof', mRoof, true, false); mk('roofD', mRoofD, true, false);
    mk('steel', mSteel, true, true); mk('dark', mDark, true, true); mk('navy', mNavy, true, true); mk('blue', mBlue, true, true); mk('sky', mSky, true, true);
    mk('teal', mTeal, true, true); mk('red', mRed, true, true); mk('wood', mWood, true, true); mk('woodD', mWoodD, true, true); mk('seat', mSeat, true, true);
    mk('floor', mFloor, true, true); mk('ceil', mCeil, false, true); mk('kerb', mKerb, false, true); mk('markW', mMarkW, false, true); mk('markY', mMarkY, false, true);
    mk('green', mGreen, true, true); mk('green2', mGreen2, true, true); mk('trunk', mTrunk, true, true); mk('soil', mSoil, false, true);
    mk('glowW', mGlowW, false, false); mk('glowC', mGlowC, false, false); mk('beacon', mBeacon, false, false); mk('greenL', mGreenL, false, false); mk('amber', mAmber, false, false);
    // R94：浅色光面（机身/白墙/混凝土）不开 receiveShadow —— 否则会被自身的阴影贴图打出满身噪点斑纹
    mk('plane', mPlane, true, false); mk('planeB', mPlaneB, true, false); mk('planeT', mPlaneT, true, false); mk('planeR', mPlaneR, true, false);
    mk('carW', std(0xd8d9d5, 0.42, 0.2), true, true); mk('carD', std(0x2c343b, 0.42, 0.25), true, true); mk('carR', std(0xa83a30, 0.42, 0.2), true, true);
    mk('carB', std(0x2a6c9e, 0.42, 0.2), true, true); mk('carY', std(0xdcae2a, 0.42, 0.2), true, true); mk('carG', std(0x3c7a5c, 0.42, 0.2), true, true); mk('carGlass', std(0x16222b, 0.15, 0.4), false, false);
    mk('tire', std(0x15181b, 0.9), false, true);

    // ============================================================
    // 一、场地：草地基座 / 机坪 / 跑道 / 滑行道 / 陆侧道路 / 广场铺装
    // ============================================================
    flatm(mGrassT, 1500, 560, 100, 0.072, 40);
    flatm(mApronT, 1040, 226, 0, 0.088, -144);                     // 北侧机坪（z -257..-31）
    flatm(mAsphT, 1200, 60, 0, 0.082, 152);                        // 跑道
    flatm(mAsphT, 1200, 18, 0, 0.083, 100);                        // 平行滑行道
    flatm(mAsphT, 20, 132, 450, 0.083, 32); flatm(mAsphT, 20, 132, -450, 0.083, 32);   // 东西联络道
    flatm(mAsphT, 1060, 28, 0, 0.082, 18);                         // 落客道（4 车道）
    flatm(mAsphT, 1060, 20, 0, 0.082, 47);                         // 巴士 / 出租车道
    flatm(mAsphT, 1000, 8, 0, 0.083, -168);                        // 机坪后侧服务道
    flatm(mAsphT, 170, 56, 318, 0.083, 88);                        // 东侧停车场
    flatm(mPaveT, 500, 37, 0, 0.084, -14.5);                       // 站前广场铺装（z -33..+4）
    flatm(mPaveT, 1040, 12, 0, 0.086, 62);                         // 南侧人行道
    flatm(mGrassT, 1040, 60, 0, 0.075, 96);                        // 南侧绿化带
    flatm(mGrassT, 420, 7.2, 0, 0.115, 35.8);                      // 巴士岛绿带
    flatm(mGrassT, 430, 7.2, -255, 0.115, 35.8); flatm(mGrassT, 130, 7.2, 345, 0.115, 35.8);
    // 路缘石（薄边）
    box_('kerb', 504, 0.2, 0.5, 0, 0.1, 3.85);
    box_('kerb', 508, 0.22, 0.4, 0, 0.11, 32.1); box_('kerb', 508, 0.22, 0.4, 0, 0.11, 39.4);
    box_('kerb', 1040, 0.2, 0.4, 0, 0.1, 56.9); box_('kerb', 1040, 0.2, 0.4, 0, 0.1, 62.9);
    // 跑道 / 滑行道 / 机坪标线
    for (var rx = -560; rx <= 560; rx += 50) box_('markW', 26, 0.02, 0.9, rx, 0.096, 152);
    [-28.6, 28.6].forEach(function (o) { box_('markW', 1130, 0.02, 0.7, 0, 0.096, 152 + o); });
    for (var pz = -20; pz <= 20; pz += 8) { box_('markW', 34, 0.02, 4.2, -565, 0.097, 152 + pz); box_('markW', 34, 0.02, 4.2, 565, 0.097, 152 + pz); }
    for (var tx = -440; tx <= 440; tx += 44) box_('markY', 16, 0.02, 0.5, tx, 0.097, 100);
    [-450, 450].forEach(function (cx2) { for (var cz2 = -28; cz2 <= 92; cz2 += 15) box_('markY', 0.5, 0.02, 9, cx2, 0.097, cz2); });
    [-250, -100, 40, 140, 285].forEach(function (gx) {
      box_('markY', 0.35, 0.02, 150, gx, 0.097, -128);
      box_('markY', 20, 0.02, 0.35, gx, 0.097, -208);
      box_('markW', 42, 0.02, 0.24, gx, 0.097, -186);
    });
    box_('markW', 960, 0.02, 0.3, 0, 0.097, -168);
    for (var lx = -520; lx <= 520; lx += 12) { box_('markW', 5, 0.02, 0.26, lx, 0.095, 11); box_('markW', 5, 0.02, 0.26, lx, 0.095, 25); }
    box_('markY', 1050, 0.02, 0.2, 0, 0.095, 17.74); box_('markY', 1050, 0.02, 0.2, 0, 0.095, 18.26);
    [4.9, 31.2, 39.6, 56.3].forEach(function (lz) { box_('markW', 1050, 0.02, 0.2, 0, 0.095, lz); });
    for (var bx2 = -520; bx2 <= 520; bx2 += 14) box_('markW', 6, 0.02, 0.24, bx2, 0.095, 48);
    [120, -120].forEach(function (sx) { box_('markY', 16, 0.02, 0.26, sx, 0.095, 40.2); box_('markY', 0.26, 0.02, 3.6, sx - 8, 0.095, 42); box_('markY', 0.26, 0.02, 3.6, sx + 8, 0.095, 42); });
    for (var pk = 0; pk < 8; pk++) box_('markW', 0.2, 0.02, 42, 236 + pk * 22, 0.094, 88);
    box_('markW', 154, 0.02, 0.2, 313, 0.094, 67); box_('markW', 154, 0.02, 0.2, 313, 0.094, 109);
    // 跑道编号
    function rwyNum(txt, x, z, col) {
      var cv = U.canvas(256, 256, function (c, w, h) { c.clearRect(0, 0, w, h); c.fillStyle = col || '#e8eae6'; c.font = '900 150px "Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2, h / 2); }, false);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ map: U.tex(cv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), transparent: true, toneMapped: false }));
      m.rotation.x = -PI / 2; m.position.set(AX + x, OY + 0.1, AZ + z); GRP.add(m);
    }
    rwyNum('18', -520, 152); rwyNum('36', 520, 152);
    ['A1', 'A2', 'A3'].forEach(function (t, i) { rwyNum(t, [-100, 40, 140][i], -222, '#e0b73a'); });
    for (var li = 0; li < 24; li++) for (var sd = 0; sd < 2; sd++) {
      var lx2 = -575 + li * 50, lz2 = 152 + (sd ? 31 : -31);
      box_('glowW', 0.7, 0.28, 0.7, lx2, 0.42, lz2);
    }

    // ============================================================
    // 二、航站楼外壳：玻璃幕墙 + 白色翅片 + 大跨拱形金属屋面 + 入口门厅
    // ============================================================
    wallm(mFacade, 460, 14.6, 0, 7.6, -32.86, 0);
    wallm(mFacade, 460, 14.6, 0, 7.6, -159.14, PI);
    wallm(mFacade, 126, 14.6, -229.86, 7.6, -96, -PI / 2);
    wallm(mFacade, 126, 14.6, 229.86, 7.6, -96, PI / 2);
    box_('conc', 464, 0.62, 130.6, 0, 0.31, -96);                       // 基座
    box_('white', 465, 0.6, 2.4, 0, 14.8, -32.6); box_('white', 465, 0.6, 2.4, 0, 14.8, -159.4);
    box_('blue', 460.4, 0.36, 0.32, 0, 4.95, -32.42); box_('blue', 460.4, 0.36, 0.32, 0, 4.95, -159.58);
    for (var fx = -222; fx <= 222; fx += 14.8) if (Math.abs(fx) > 40) { box_('white', 0.5, 14.5, 1.1, fx, 7.55, -32.2); box_('white', 0.5, 14.5, 1.1, fx, 7.55, -159.8); }
    for (var fz = -150; fz <= -42; fz += 13.5) { box_('white', 1.1, 14.5, 0.5, -230.4, 7.55, fz); box_('white', 1.1, 14.5, 0.5, 230.4, 7.55, fz); }
    // 拱形金属屋面（14 段，带立缝肋 + 中央采光带）
    (function () {
      var zc = -96, halfW = 74, y0 = 14.9, rise = 14.2, segs = 14, xLen = 476;
      for (var i = 0; i < segs; i++) {
        var t0 = i / segs * PI, t1 = (i + 1) / segs * PI;
        var za = zc - halfW * Math.cos(t0), ya = y0 + rise * Math.sin(t0);
        var zb = zc - halfW * Math.cos(t1), yb = y0 + rise * Math.sin(t1);
        var dz = zb - za, dy = yb - ya, L = Math.sqrt(dz * dz + dy * dy), ang = -Math.atan2(dy, dz);
        var g = new THREE.BoxGeometry(xLen, 0.5, L + 0.4); g.rotateX(ang); g.translate(AX, OY + (ya + yb) / 2, AZ + (za + zb) / 2); ST.roof.b.geoms.push(g);
        if (i === 6 || i === 7) {
          var gs = new THREE.BoxGeometry(xLen - 60, 0.16, L * 0.5); gs.rotateX(ang); gs.translate(AX, OY + (ya + yb) / 2 + 0.32, AZ + (za + zb) / 2); ST.sky.b.geoms.push(gs);
        }
        for (var rx2 = -232; rx2 <= 232; rx2 += 7.6) {
          var gr = new THREE.BoxGeometry(0.36, 0.2, L + 0.3); gr.rotateX(ang); gr.translate(AX + rx2, OY + (ya + yb) / 2 + 0.3, AZ + (za + zb) / 2); ST.roof.b.geoms.push(gr);
        }
      }
      // 山墙（椭圆拱玻璃 + 白色拱肋）
      [-232.6, 232.6].forEach(function (ex) {
        var cg = new THREE.CircleGeometry(1, 26, 0, PI); cg.scale(halfW, rise, 1); cg.rotateY(ex < 0 ? -PI / 2 : PI / 2); cg.translate(AX + ex, OY + y0 + 0.15, AZ + zc);
        var gm = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0x2c5f7d, roughness: 0.22, metalness: 0.35, side: THREE.DoubleSide })); GRP.add(gm);
      });
    })();
    // 入口门厅（出发）：凸出玻璃厅 + 深雨棚 + 木格栅吊顶 + 立柱 + 屋顶大招牌
    (function () {
      box_('cream', 2.6, 15.5, 10.4, -36.9, 7.75, -28); box_('cream', 2.6, 15.5, 10.4, 36.9, 7.75, -28);
      wallm(mFacade, 72.6, 14.4, 0, 7.9, -22.86, 0);
      box_('white', 82, 1.4, 11.4, 0, 15.6, -28); box_('blue', 82.4, 0.32, 0.24, 0, 15.02, -22.5);
      box_('white', 86, 0.56, 27.4, 0, 11.24, -9.4);                    // 雨棚板（z -23..+4.3）
      box_('blue', 86.4, 0.38, 0.34, 0, 11.3, 4.1);
      box_('steel', 86.4, 0.22, 0.5, 0, 11.62, 4.05);
      var texWood = tex(function (c, w, h) { c.fillStyle = '#7d5a32'; c.fillRect(0, 0, w, h); for (var i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#946a3a' : '#6b4b28'; c.fillRect(i * w / 24 + 1, 0, w / 24 - 2, h); } c.fillStyle = 'rgba(30,20,10,.5)'; c.fillRect(0, h * 0.5 - 2, w, 4); }, 256, 128, 22, 1);
      var sf = new THREE.Mesh(new THREE.PlaneGeometry(84, 26), new THREE.MeshStandardMaterial({ map: texWood, roughness: 0.85, side: THREE.DoubleSide }));
      sf.rotation.x = PI / 2; sf.position.set(AX, OY + 10.95, AZ - 9.4); GRP.add(sf);
      [-34, -17, 0, 17, 34].forEach(function (cx3) {
        cyl_('white', 0.56, 0.68, 11.0, 14, cx3, 5.5, -1.6); cyl_('steel', 0.8, 0.86, 0.32, 14, cx3, 0.16, -1.6);
      });
      [-18, -6].forEach(function (cz3) { for (var lx3 = -34; lx3 <= 34; lx3 += 17) box_('glowW', 4.6, 0.06, 0.24, lx3, 10.88, cz3); });
      // 屋顶招牌（落地支撑在雨棚上，有背板，不悬空）
      box_('navy', 48.4, 5.5, 0.6, 0, 14.32, 2.2);
      [-17, 17].forEach(function (sx2) { box_('steel', 0.5, 5.2, 0.5, sx2, 14.2, 2.2); box_('steel', 0.4, 2.2, 0.4, sx2, 12.2, -2); });
      board([['云上机场', 0.66], ['CLOUDTOP INTERNATIONAL AIRPORT · T1 航站楼', 0.2, '#bfe9ff']], 46.6, 4.9, 0, 14.32, 2.56, 0, '#0c2b40');
      board([['出发 DEPARTURES  ·  值机 A–D  ·  国内安检', 0.6]], 40, 1.9, 0, 13.5, -22.6, 0, '#0e4c6e');
      // 门口地垫 + 行李推车列
      box_('dark', 12, 0.03, 3.6, -11, 0.105, 0.6); box_('dark', 12, 0.03, 3.6, 11, 0.105, 0.6);
      [-32, -28, -24, 24, 28, 32].forEach(function (tx2) { box_('steel', 0.9, 0.06, 1.5, tx2, 0.3, -6); box_('blue', 0.86, 1.5, 0.08, tx2, 0.95, -6.7); box_('steel', 0.06, 0.5, 0.06, tx2 - 0.4, 0.25, -6); box_('steel', 0.06, 0.5, 0.06, tx2 + 0.4, 0.25, -6); });
    })();
    // 到达门厅（西翼）
    (function () {
      box_('cream', 2.0, 12.4, 9.4, -181.2, 6.2, -28.4); box_('cream', 2.0, 12.4, 9.4, -148.8, 6.2, -28.4);
      wallm(mFacade, 32.4, 11.6, -165, 6.2, -23.86, 0);
      box_('white', 36.4, 1.15, 10, -165, 12.35, -28.2); box_('blue', 36.6, 0.3, 0.24, -165, 11.82, -23.4);
      box_('white', 40, 0.5, 13.4, -165, 8.95, -17.2);
      var sw = new THREE.Mesh(new THREE.PlaneGeometry(38.6, 12.4), new THREE.MeshStandardMaterial({ color: 0x8a6538, roughness: 0.85, side: THREE.DoubleSide }));
      sw.rotation.x = PI / 2; sw.position.set(AX - 165, OY + 8.68, AZ - 17.2); GRP.add(sw);
      [-179, -151].forEach(function (cx4) { cyl_('white', 0.46, 0.56, 8.6, 12, cx4, 4.3, -11.6); });
      [-176, -168, -160, -152].forEach(function (cx5) { box_('glowW', 3.4, 0.06, 0.22, cx5, 8.61, -13.4); });
      box_('navy', 25, 2.9, 0.44, -165, 10.5, -10.8);
      board([['到达 ARRIVALS', 0.62], ['行李提取 · 出口 · 出租车 / 巴士', 0.26, '#bfe9ff']], 24, 2.5, -165, 10.5, -10.55, 0, '#0d4a3a');
      box_('dark', 11, 0.03, 3.4, -165, 0.105, 0.2);
    })();
    function meshAt(geo, mat, x, y, z, cast) { var m = new THREE.Mesh(geo, mat); m.position.set(AX + x, OY + y, AZ + z); if (cast) m.castShadow = true; m.receiveShadow = true; GRP.add(m); return m; }

    // ============================================================
    // 三、室内：出发大厅（暖色石材地 / 木格栅吊顶 / 值机岛 / 安检 / 候机厅 / 登机口 / 配套）+ 到达厅
    // ============================================================
    box_('floor', 464, 0.2, 130, 0, 0.14, -96); wb(0, -96, 468, 132, -0.3, 0.24, 'sky_air_floor');
    flatm(mTileT, 460, 126, 0, 0.245, -96);
    flatm(std(0x2c4759, 0.95), 136, 18, -130, 0.249, -62);                     // 到达厅地毯
    box_('ceil', 460, 0.3, 128, 0, 12.16, -96);                               // 深色吊顶
    for (var bz = -154; bz <= -38; bz += 3.2) box_('woodD', 458, 0.34, 0.44, 0, 11.85, bz);   // 木格栅
    [-48, -72, -96, -120, -144].forEach(function (lz3) { box_('glowW', 452, 0.08, 0.8, 0, 11.56, lz3); });
    [-36, 24, 84, 144, 204].forEach(function (cx6) { [-56, -136].forEach(function (cz6) { cyl_('white', 0.8, 0.88, 11.7, 16, cx6, 6.09, cz6); cyl_('sky', 0.92, 0.92, 0.6, 16, cx6, 10.4, cz6); }); });
    [[-40, -44], [40, -44]].forEach(function (p) { /* 门内花坛 */ cyl_('white', 1.6, 1.3, 0.8, 14, p[0], 0.64, p[1]); cyl_('soil', 1.45, 1.45, 0.12, 14, p[0], 1.08, p[1]); sph_('green', 1.35, p[0], 2.0, p[1], 1, 1, 1); sph_('green2', 0.8, p[0] + 0.5, 2.75, p[1] + 0.2, 1, 1, 1); });
    // 值机岛 A–D
    [[10, 'A'], [60, 'B'], [110, 'C'], [160, 'D']].forEach(function (it) {
      var ix = it[0], iz = -76, tag = it[1];
      box_('white', 40, 1.05, 2.8, ix, 0.24 + 0.52, iz);
      box_('steel', 40.6, 0.16, 3.2, ix, 0.24 + 1.12, iz);
      box_('blue', 40.2, 0.26, 3.0, ix, 0.24 + 0.68, iz);
      box_('dark', 36, 0.36, 0.8, ix, 0.24 + 1.28, iz - 0.4);
      box_('dark', 13, 2.4, 0.36, ix, 0.24 + 1.95, iz - 1.8);
      box_('glowW', 11, 0.5, 0.06, ix, 0.24 + 2.6, iz - 1.6);
      [-7.5, 7.5].forEach(function (sx3) { box_('steel', 0.14, 2.6, 0.14, ix + sx3, 0.24 + 4.3, iz - 1.8); });
      box_('navy', 18.6, 3.0, 0.3, ix, 0.24 + 4.3, iz - 1.86);
      board([['值机岛 ' + tag + ' · CHECK-IN', 0.56], ['行李托运 · 登机牌办理', 0.3, '#9fe2ff']], 18, 2.7, ix, 0.24 + 4.3, iz - 1.68, 0, '#0f3d57');
      for (var qp = -7; qp <= 7; qp++) { cyl_('steel', 0.055, 0.07, 0.95, 8, ix + qp * 2, 0.24 + 0.48, iz + 3.4); if (qp < 7) box_('blue', 2, 0.07, 0.05, ix + qp * 2 + 1, 0.24 + 0.86, iz + 3.4); }
      wb(ix, iz, 40.6, 3.4, 0.2, 1.4, 'sky_air_desk');
    });
    // 出发航班大屏（R94：从 46×12 的巨大噪点板改成 24×7.4 的清晰航班表，双吊杆从吊顶垂下）
    (function () {
      box_('navy', 25, 8.4, 0.5, 46, 0.24 + 7.7, -100.5);
      [-9.4, 9.4].forEach(function (rx3) { box_('steel', 0.16, 4.2, 0.16, 46 + rx3, 10.4, -100.4); });
      var cv = U.canvas(1536, 480, function (c, w, h) {
        c.fillStyle = '#061520'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#0e3d58'; c.fillRect(0, 0, w, 86);
        c.textBaseline = 'middle'; c.textAlign = 'left';
        c.fillStyle = '#ffe6a0'; c.font = '900 56px "Microsoft YaHei",sans-serif'; c.fillText('出发 DEPARTURES', 36, 46);
        c.textAlign = 'right'; c.fillStyle = '#8fd8ff'; c.font = '700 40px "Microsoft YaHei",sans-serif'; c.fillText('云上机场 T1 · CLOUDTOP', w - 36, 46);
        var rows = [['12:15', 'SK102', '方岛 FANGDAO', 'A1', '正在值机', '#ffd94a'], ['14:40', 'SK106', '天光坛 SKYLIGHT', 'A2', '正点', '#9df0b6'], ['17:05', 'SK108', '星海 STARSEA', 'A3', '正点', '#9df0b6'], ['19:30', 'SK110', '方岛 FANGDAO', 'A1', '正点', '#9df0b6']];
        rows.forEach(function (r, i) {
          var y = 138 + i * 88;
          c.fillStyle = i % 2 ? '#0a2634' : '#071c28'; c.fillRect(16, y - 40, w - 32, 80);
          c.textAlign = 'left'; c.font = '700 52px "Microsoft YaHei",sans-serif'; c.fillStyle = '#eaf5fb';
          c.fillText(r[0], 44, y + 2); c.fillText(r[1], 300, y + 2); c.fillText(r[2], 590, y + 2); c.fillText(r[3], 1090, y + 2);
          c.fillStyle = r[5]; c.fillText(r[4], 1220, y + 2);
        });
      }, false);
      var t = U.tex(cv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
      var m = new THREE.Mesh(new THREE.PlaneGeometry(24, 7.4), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
      m.position.set(AX + 46, OY + 0.24 + 7.7, AZ - 100.22); GRP.add(m);
    })();
    // 安检通道 ×3
    for (var sl = 0; sl < 3; sl++) {
      var sx = 20 + sl * 22, sz = -108;
      [-1.9, 1.9].forEach(function (o) { box_('steel', 0.3, 2.5, 0.34, sx + o, 0.24 + 1.25, sz); box_('glowC', 0.1, 1.7, 0.36, sx + o, 0.24 + 1.3, sz + 0.02); });
      box_('steel', 4.3, 0.34, 0.4, sx, 0.24 + 2.56, sz);
      box_('white', 2.6, 1.1, 2.2, sx + 3.6, 0.24 + 0.55, sz);
      box_('dark', 2.2, 0.18, 1.8, sx + 3.6, 0.24 + 1.14, sz);
      box_('dark', 2.0, 0.9, 0.05, sx + 3.6, 0.24 + 0.62, sz + 1.11);
      box_('steel', 2.2, 0.72, 1.1, sx - 3.0, 0.24 + 0.36, sz);
      wb(sx + 3.6, sz, 2.8, 2.4, 0.2, 1.3, 'sky_air_sec');
    }
    [4, 12, 76, 84].forEach(function (gx2) { box_('steel', 0.16, 2.7, 0.16, gx2, 0.24 + 1.35, -102); });
    box_('glowC', 40, 0.06, 0.06, 44, 2.94, -102);
    board([['安全检查 SECURITY', 0.62], ['请出示登机牌与身份证件 · 液体单独取出', 0.26, '#9fe2ff']], 20, 3.2, 42, 0.24 + 5.0, -106, 0, '#0f3a55');
    box_('navy', 20.6, 3.7, 0.3, 42, 0.24 + 5.0, -106.3);
    [-8, 8].forEach(function (sx2) { box_('steel', 0.14, 5.3, 0.14, 42 + sx2, 0.24 + 9.2, -106.1); });
    // 候机厅座椅（双排对坐）
    function seatRow(cx, cz, n) {
      for (var i = 0; i < n; i++) {
        var px = cx + (i - (n - 1) / 2) * 1.05;
        box_('seat', 0.86, 0.12, 0.9, px, 0.24 + 0.44, cz);
        box_('seat', 0.86, 0.66, 0.12, px, 0.24 + 0.78, cz + 0.44);
        box_('steel', 0.1, 0.44, 0.6, px, 0.24 + 0.22, cz);
        box_('steel', 0.05, 0.14, 0.86, px + 0.47, 0.24 + 0.58, cz);
      }
      wb(cx, cz + 0.1, n * 1.05, 1.1, 0.2, 1.1, 'sky_air_seat');
    }
    [[-110, -122, 10], [-110, -135, 10], [-22, -122, 10], [-22, -135, 10], [78, -122, 10], [78, -135, 10], [170, -122, 8], [170, -135, 8], [-124, -62, 8], [-204, -70, 8]].forEach(function (r) { seatRow(r[0], r[1], r[2]); });
    // 登机口 A1–A3（北墙）
    [[-100, 'A1', 'SK102 方岛', 'sky_air_gate1'], [40, 'A2', 'SK106 天光坛', 'sky_air_gate2'], [140, 'A3', 'SK108 星海', 'sky_air_gate3']].forEach(function (gt) {
      var gx = gt[0];
      // 登机门：深色门洞 + 钢门框（立柱/门楣）+ 顶部青色指示灯带，不再是悬空整块灰板
      box_('dark', 5.6, 2.76, 0.2, gx, 0.24 + 1.38, -158.86);
      box_('glowC', 5.2, 0.06, 0.22, gx, 0.24 + 2.72, -158.74);
      [-1, 1].forEach(function (sd5) { box_('steel', 0.3, 2.9, 0.34, gx + sd5 * 2.95, 0.24 + 1.45, -158.7); });
      box_('steel', 6.3, 0.34, 0.36, gx, 0.24 + 2.95, -158.7);
      // 登机口柜台（含台面设备）
      box_('white', 7, 1.05, 2.2, gx, 0.24 + 0.52, -150.5);
      box_('steel', 7.4, 0.14, 2.5, gx, 0.24 + 1.1, -150.5);
      box_('blue', 7.2, 0.24, 2.3, gx, 0.24 + 0.7, -150.5);
      [-2.4, 0, 2.4].forEach(function (mx) { box_('dark', 0.72, 0.5, 0.1, gx + mx, 0.24 + 1.42, -150.1); box_('steel', 0.14, 0.2, 0.14, gx + mx, 0.24 + 1.26, -150.14); });
      // 登机口门牌：再缩一档 + 双吊杆
      box_('navy', 17.4, 2.9, 0.34, gx, 0.24 + 6.6, -157.16);
      [-6.6, 6.6].forEach(function (rx4) { box_('steel', 0.14, 4.1, 0.14, gx + rx4, 0.24 + 10.05, -157.3); });
      board([['登机口 ' + gt[1] + ' · ' + gt[2], 0.52], ['BOARDING GATE · 航班起飞前 15 分钟关闭', 0.24, '#9fe2ff']], 16.6, 2.5, gx, 0.24 + 6.6, -156.96, 0, '#0d415e');
      wb(gx, -150.5, 7.4, 2.6, 0.2, 1.4, 'sky_air_gatedesk');
    });
    // 问询台
    cyl_('white', 3.2, 3.3, 1.08, 22, -22, 0.24 + 0.54, -52);
    cyl_('sky', 3.28, 3.28, 0.26, 22, -22, 0.24 + 0.82, -52);
    cyl_('steel', 3.55, 3.55, 0.14, 22, -22, 0.24 + 1.14, -52);
    [-26, -18].forEach(function (ix2) { box_('steel', 0.18, 3.4, 0.18, ix2, 0.24 + 2.9, -53.6); });
    box_('navy', 12.8, 2.3, 0.3, -22, 0.24 + 4.4, -53.86);
    board([['ℹ 问询台 INFORMATION', 0.56]], 12, 1.9, -22, 0.24 + 4.4, -53.68, 0, '#0f4d6b');
    wb(-22, -52, 6.6, 6.6, 0.2, 1.3, 'sky_air_info');
    // 东侧服务核：卫生间 / 母婴室 / 无障碍
    box_('white', 30, 4.6, 54, 211, 0.24 + 2.3, -78);
    box_('sky', 30.3, 0.46, 54.3, 211, 3.62, -78);
    box_('conc', 31, 0.3, 55, 211, 4.95, -78);
    box_('woodD', 0.32, 0.3, 44, 195.72, 4.1, -78);
    [10, 22, 34].forEach(function (oz) { box_('white', 0.5, 4.4, 1.6, 195.6, 2.4, -78 + oz - 22); });
    wb(211, -78, 30, 54, 0.2, 4.6, 'sky_air_wc');
    box_('navy', 0.3, 3.8, 31, 195.74, 0.24 + 6.0, -78);
    board([['卫生间 TOILETS  ·  母婴室  ·  无障碍', 0.44]], 30, 3.4, 195.56, 0.24 + 6.0, -78, -PI / 2, '#0f4d6b');
    [[-96, '男'], [-78, '女'], [-60, '无障碍 / 母婴']].forEach(function (wc) {
      box_('dark', 0.2, 2.5, 1.04, 195.86, 0.24 + 1.25, wc[0]);
      board([[wc[1], 0.58]], 1.0, 1.1, 195.74, 0.24 + 2.78, wc[0], -PI / 2, '#17506e');
    });
    // 云上咖啡 · 云端免税
    box_('wood', 22, 3.3, 8, 181, 0.24 + 1.65, -128);
    box_('dark', 22.4, 0.5, 8.4, 181, 3.72, -128);
    box_('red', 22.8, 0.2, 1.8, 181, 3.42, -123.2);
    box_('glowW', 18, 1.3, 0.1, 181, 0.24 + 1.95, -123.93);
    box_('dark', 18, 1.44, 0.14, 181, 0.24 + 1.95, -123.98);
    box_('navy', 22.8, 3.2, 0.3, 181, 0.24 + 4.8, -123.95);
    board([['云上咖啡 · 云端免税', 0.56], ['COFFEE · DUTY FREE', 0.24, '#ffd9a8']], 22, 3.0, 181, 0.24 + 4.8, -123.78, 0, '#553620');
    wb(181, -128, 22.3, 8.3, 0.2, 3.6, 'sky_air_shop');
    // 吊挂双面导向牌（各自正向）
    function hangSign(lines, w, h, x, y, z) {
      box_('navy', w + 0.4, h + 0.3, 0.26, x, y, z);
      [-w * 0.36, w * 0.36].forEach(function (o) { box_('steel', 0.12, 12.05 - y, 0.12, x + o, (12.05 + y) / 2 + 0.15, z); });
      board2(lines, w, h, x, y, z, '#0d3550');
    }
    hangSign([['值机 A–D ▼   安检 ↑   出发大屏 ↑', 0.6]], 24, 2.0, 10, 0.24 + 7.8, -62);
    hangSign([['← 安检 · 登机口 A1 / A2 / A3   问询台 ↓', 0.56]], 26, 2.0, 96, 0.24 + 7.8, -114);
    hangSign([['← 到达 / 行李提取     出发大厅 / 值机 / 安检 →', 0.52]], 20, 2.2, -45.2, 0.24 + 5.4, -75);
    hangSign([['行李提取 ←   到达出口 ↑   租车 / 酒店接送 →', 0.54]], 20, 2.0, -150, 0.24 + 6.6, -66);
    // 到达厅：环形行李转盘
    (function () {
      var bx0 = -150, bz0 = -92, ringM = std(0xa9b4bb, 0.36, 0.55);
      var ring = meshAt(new THREE.TorusGeometry(8, 0.85, 8, 30), ringM, bx0, 0.24 + 0.8, bz0, true); ring.rotation.x = PI / 2; ring.scale.z = 0.55;
      box_('dark', 11.6, 0.55, 11.6, bx0, 0.24 + 0.28, bz0);
      box_('steel', 12.3, 0.16, 12.3, bx0, 0.24 + 0.62, bz0);
      box_('glowC', 11.8, 0.05, 0.12, bx0, 0.24 + 0.71, bz0 + 6.1);
      var bagCols = [0xc94a3f, 0x2a7fae, 0xd09b2e, 0x3f8a5a, 0xbf6a9c, 0x32597d];
      for (var bi = 0; bi < 12; bi++) {
        var a = bi / 12 * PI * 2, rr = 6.9 + (bi % 3) * 0.5;
        var bag = meshAt(new THREE.BoxGeometry(0.9, 0.62, 0.62), std(bagCols[bi % bagCols.length], 0.7), bx0 + Math.cos(a) * rr, 0.24 + 0.88, bz0 + Math.sin(a) * rr, true); bag.rotation.y = -a;
      }
      cyl_('steel', 2.1, 2.4, 4.2, 14, bx0, 0.24 + 2.1, bz0);
      cyl_('sky', 2.3, 2.3, 0.5, 14, bx0, 0.24 + 3.4, bz0);
      box_('navy', 27, 5.4, 0.34, bx0, 0.24 + 6.5, -113.8);
      board([['行李提取 BAGGAGE CLAIM', 0.56], ['环形转盘 · 1 号  ·  SK101 方岛 → 云上', 0.28, '#9fe2ff']], 26, 4.8, bx0, 0.24 + 6.5, -113.6, 0, '#0d3a52');
      wb(-150, -92, 20.4, 20.4, 0.2, 1.4, 'sky_air_belt');
    })();
    box_('navy', 19, 4.2, 0.34, -165, 0.24 + 5.2, -36.2);
    board([['到达出口 EXIT', 0.62], ['出租车 · S1 / S2 空港快线 · 停车场', 0.26, '#bfe9ff']], 18, 3.6, -165, 0.24 + 5.2, -35.98, 0, '#0f5f3a');
    // 租车 / 酒店接送柜台
    box_('white', 18, 1.05, 2.6, -212, 0.24 + 0.52, -128);
    box_('teal', 18.2, 0.26, 2.8, -212, 0.24 + 0.68, -128);
    box_('steel', 18.4, 0.14, 3.0, -212, 0.24 + 1.12, -128);
    box_('navy', 17.4, 2.5, 0.3, -212, 0.24 + 4.2, -128.2);
    board([['租车 CAR RENTAL · 酒店接送', 0.5]], 17, 2.1, -212, 0.24 + 4.2, -128.02, 0, '#0f4a5c');
    wb(-212, -128, 18.6, 3.1, 0.2, 1.4, 'sky_air_rental');
    // 室内杂项：垃圾桶 / 行李车 / 花箱 / 盲道
    [[-2, -42], [186, -106], [68, -112], [-60, -50], [156, -146], [-200, -52]].forEach(function (tp) {
      cyl_('steel', 0.42, 0.36, 0.95, 10, tp[0], 0.24 + 0.48, tp[1]); cyl_('dark', 0.46, 0.46, 0.12, 10, tp[0], 0.24 + 0.98, tp[1]);
    });
    [[-142, -58], [-136, -58], [-130, -58], [-86, -88]].forEach(function (cp) { box_('steel', 0.9, 0.06, 1.5, cp[0], 0.52, cp[1]); box_('blue', 0.86, 1.4, 0.08, cp[0], 1.16, cp[1] - 0.7); box_('steel', 0.06, 0.5, 0.06, cp[0] - 0.4, 0.48, cp[1]); box_('steel', 0.06, 0.5, 0.06, cp[0] + 0.4, 0.48, cp[1]); });
    [[-34, -56], [56, -56], [150, -56], [160, -98], [180, -64], [-60, -150], [14, -150.5], [-142, -150.5], [-92, -56]].forEach(function (p) {
      cyl_('white', 1.15, 0.95, 0.8, 14, p[0], 0.24 + 0.4, p[1]); cyl_('soil', 1.05, 1.05, 0.1, 14, p[0], 0.24 + 0.83, p[1]);
      sph_('green', 1.05, p[0], 0.24 + 1.45, p[1], 1, 1.05, 1); sph_('green2', 0.64, p[0] + 0.36, 0.24 + 2.1, p[1] + 0.16, 1, 1, 1);
    });
    // 广场盲道（门外 → 落客道）
    box_('markY', 0.6, 0.03, 26, -11, 0.1, -9); box_('markY', 0.6, 0.03, 26, 11, 0.1, -9);
    box_('markY', 0.6, 0.03, 18, -165, 0.1, -14); box_('markY', 24, 0.03, 0.6, -11, 0.1, 2.6);

    // ============================================================
    // 四、机坪：客机（3 架）/ 廊桥 / 地服车辆 / 塔台 / 机库 / 油库 / 消防站 / 货运站
    // ============================================================
    function makePlane(cx, cz, liv, scale) {
      var s = scale || 1, py = 4.76;
      function pb(k, w, h, d, x, y, z, ry) { var g = new THREE.BoxGeometry(w * s, h * s, d * s); if (ry) g.rotateY(ry); g.translate(AX + cx + x * s, OY + py + y * s, AZ + cz + z * s); ST[k].b.geoms.push(g); }
      function pc(k, rt, rb, len, seg, x, y, z, rx) { var g = new THREE.CylinderGeometry(rt * s, rb * s, len * s, seg); if (rx) g.rotateX(rx); g.translate(AX + cx + x * s, OY + py + y * s, AZ + cz + z * s); ST[k].b.geoms.push(g); }
      function pw(k, r, w, x, y, z) { var g = new THREE.CylinderGeometry(r * s, r * s, w * s, 10); g.rotateZ(PI / 2); g.translate(AX + cx + x * s, OY + py + y * s, AZ + cz + z * s); ST[k].b.geoms.push(g); }
      // R94：局部开口环带（θ=0 为机腹底、π/2 为右舷、π 为机顶），用来贴舷窗带/机腹涂装，不再整圈包住机身
      function pband(k, r, len, y, z, th0, thLen) {
        var g = new THREE.CylinderGeometry(r * s, r * s, len * s, 14, 1, true, th0, thLen);
        g.rotateX(PI / 2); g.translate(AX + cx, OY + py + y * s, AZ + cz + z * s);
        ST[k].b.geoms.push(g);
      }
      // 后掠翼面（挤出二维轮廓：shape x=|z|，经 rotateY(90°) 映到 -z）
      function pfin(k, pts, thick) {
        var sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
        sh.closePath();
        var g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false, curveSegments: 4 });
        g.rotateY(PI / 2); g.translate(-thick / 2, 0, 0); g.scale(s, s, s);
        g.translate(AX + cx, OY + py, AZ + cz);
        ST[k].b.geoms.push(g);
      }
      pc('plane', 3.05, 3.05, 32, 18, 0, 0, 0, PI / 2);                       // 机身
      pc('plane', 0.34, 3.05, 7.4, 18, 0, 0, 19.7, PI / 2);                   // 机头
      pc('dark', 0.3, 0.34, 0.5, 8, 0, 0, 23.45, PI / 2);
      pc('plane', 0.55, 3.05, 10.2, 18, 0, 0.85, -21.1, -PI / 2);             // 尾锥
      // 涂装（局部弧带）：机腹彩带 + 舷窗带 + 腰线
      pband(liv, 3.09, 23.5, -0.1, 0.6, -0.8, 1.6);
      pband(liv, 3.06, 7.0, 0.9, -14.6, -0.62, 1.24);
      [1, -1].forEach(function (sd) {
        var th = sd > 0 ? PI / 2 : -PI / 2;
        pband('navy', 3.085, 25.4, 0.6, 0.7, th - 0.3, 0.6);
        pband('white', 3.1, 25.6, 1.3, 0.7, th - 0.12, 0.24);
      });
      // 驾驶舱风挡
      pb('dark', 1.9, 0.62, 0.6, 0, 1.05, 18.6); pb('dark', 3.4, 0.5, 0.5, 0, 0.5, 17.8);
      // 机翼 + 翼梢小翼
      pb('plane', 17, 0.5, 5.4, 8.4, -0.95, 1.0, 0.32); pb('plane', 17, 0.5, 5.4, -8.4, -0.95, 1.0, -0.32);
      pb(liv, 0.32, 1.9, 1.5, 16.2, 0.3, -1.2, 0.32); pb(liv, 0.32, 1.9, 1.5, -16.2, 0.3, -1.2, -0.32);
      // 发动机
      [1, -1].forEach(function (sd3) {
        pc('plane', 1.34, 1.34, 4.8, 16, sd3 * 7.3, -2.35, 2.6, PI / 2);
        pc('dark', 1.4, 1.4, 0.55, 16, sd3 * 7.3, -2.35, 5.0, PI / 2);
        pc('steel', 0.8, 1.04, 0.8, 14, sd3 * 7.3, -2.35, 4.75, PI / 2);
        pb('plane', 0.5, 1.6, 3.8, sd3 * 7.3, -1.2, 2.2);
      });
      // 后掠垂尾（涂装色）+ 白色翼尖 + 后掠平尾
      pfin(liv, [[13.5, 2.1], [20.4, 2.6], [23.1, 10.7], [21.3, 10.9]], 0.58);
      pfin('plane', [[20.9, 10.15], [23.05, 10.45], [23.15, 10.95], [21.25, 11.1]], 0.62);
      pfin('plane', [[19.2, 0.85], [25.6, 0.5], [25.9, 1.05], [21.4, 1.35]], 12.4);
      // 起落架
      pb('steel', 0.18, 2.2, 0.18, 0, -2.85, 13.8); pw('tire', 0.6, 0.38, 0.3, -4.0, 13.8); pw('tire', 0.6, 0.38, -0.3, -4.0, 13.8);
      [1, -1].forEach(function (sd4) {
        pb('steel', 0.24, 2.5, 0.24, sd4 * 3.4, -2.95, -0.8);
        pw('tire', 0.68, 0.44, sd4 * 3.4 + 0.48, -4.0, -0.8); pw('tire', 0.68, 0.44, sd4 * 3.4 - 0.48, -4.0, -0.8);
      });
    }
    makePlane(-100, -204, 'planeB'); makePlane(40, -204, 'planeT'); makePlane(-268, -198, 'planeR', 0.9);
    // 廊桥（A1 / A2）
    [-100, 40].forEach(function (gx) {
      cyl_('steel', 3.1, 3.1, 5.8, 16, gx + 7.5, 3.1, -166); cyl_('white', 3.4, 3.4, 0.5, 16, gx + 7.5, 6.15, -166);
      box_('white', 3.7, 3.3, 8.4, gx + 7.5, 5.0, -162.2); box_('blue', 3.76, 0.34, 8.44, gx + 7.5, 6.5, -162.2);
      var ddx = 3.05 - 7.5, ddz = -192.5 + 166, blen = Math.sqrt(ddx * ddx + ddz * ddz), bry = Math.atan2(ddx, ddz);
      box_('white', 3.4, 3.0, blen, gx + 5.28, 4.9, -179.25, bry);
      box_('blue', 3.46, 0.36, blen, gx + 5.28, 6.52, -179.25, bry);
      box_('dark', 3.46, 0.72, blen * 0.82, gx + 5.28, 5.05, -179.25, bry);
      cyl_('steel', 0.6, 0.7, 4.2, 10, gx + 6.6, 2.1, -180.5);
      box_('steel', 4.4, 3.5, 4.6, gx + 3.05, 4.85, -192.4, bry);
      box_('dark', 3.1, 2.8, 0.5, gx + 3.05, 4.8, -194.6, bry);
    });
    // 地服车辆：摆渡车 / 行李车列 / 牵引车 / 锥桶 / 客梯车
    box_('white', 13, 2.6, 3.0, 150, 1.45, -198); box_('blue', 13.2, 0.9, 3.1, 150, 2.2, -198); box_('dark', 12, 0.86, 3.06, 150, 2.05, -198);
    for (var gc = 0; gc < 4; gc++) { box_(gc % 2 ? 'steel' : 'white', 3.2, 1.9, 2.0, -200 - gc * 4.2, 1.15, -176); box_('blue', 3.24, 0.3, 2.04, -200 - gc * 4.2, 1.75, -176); }
    box_('white', 8, 2.4, 2.8, -234, 1.34, -176); box_('blue', 2.4, 1.9, 2.7, -230.2, 1.56, -176); box_('dark', 2.0, 0.8, 2.76, -230.2, 1.9, -176);
    box_('steel', 2.4, 2.0, 6.0, -252, 1.1, -185); for (var as = 0; as < 5; as++) box_('white', 2.2, 0.24, 0.9, -252, 0.5 + as * 0.42, -181.6 - as * 0.9);
    for (var cn = 0; cn < 10; cn++) box_('red', 0.46, 0.62, 0.46, -180 + cn * 10, 0.42, -186 + (cn % 2) * 3);
    box_('white', 5.2, 2.2, 2.2, -180, 1.34, -170); box_('blue', 5.2, 0.5, 2.24, -180, 2.2, -170);
    // 塔台
    (function () {
      var tx = -330, tz = -130;
      cyl_('white', 4.6, 6.3, 38.4, 20, tx, 19.4, tz);
      [8, 15, 22, 29].forEach(function (ty) { cyl_('blue', 5.15, 5.15, 0.55, 20, tx, ty, tz); });
      cyl_('white', 9.6, 8.2, 1.3, 20, tx, 39.4, tz);
      cyl_('sky', 8.5, 7.6, 5.6, 20, tx, 42.8, tz);
      for (var ti = 0; ti < 12; ti++) { var ta = ti / 12 * PI * 2; box_('steel', 0.32, 5.6, 0.5, tx + Math.cos(ta) * 8.05, 42.8, tz + Math.sin(ta) * 8.05, -ta); }
      cyl_('white', 9.9, 9.0, 1.5, 20, tx, 46.3, tz);
      sph_('beacon', 0.6, tx, 47.5, tz);
      cyl_('steel', 0.16, 0.24, 7.4, 8, tx, 50.8, tz); cyl_('beacon', 0.3, 0.3, 0.4, 8, tx, 54.7, tz);
      box_('white', 17, 6.8, 15, tx, 3.6, tz + 1); box_('sky', 17.3, 1.8, 15.3, tx, 5.0, tz + 1);
      box_('navy', 14, 3.6, 0.5, tx, 15.4, tz + 6.2);
      board([['云上塔台 · TWR', 0.56], ['CLOUDTOP TOWER 118.5', 0.28, '#9fe2ff']], 13, 3.2, tx, 15.4, tz + 6.5, 0, '#0d3a52');
      XF.world.addCircle(AX + tx, AZ + tz, 7.6, OY - 1, OY + 52, 'sky_air_tower');
    })();
    // 机库（筒拱 + 拱肋 + 大机库门）
    (function () {
      var hx = 330, hz = -122;
      box_('conc', 84.6, 1.5, 52.6, hx, 0.95, hz);
      box_('white', 84, 14.4, 52, hx, 7.6, hz);
      var vault = meshAt(new THREE.CylinderGeometry(26, 26, 84, 22, 1, false, 0, PI), mRoof, hx, 14.78, hz, true); vault.rotation.z = PI / 2;
      [290, 310, 330, 350, 370].forEach(function (rx4) { var tr = meshAt(new THREE.TorusGeometry(26, 0.42, 6, 18, PI), mRoofD, rx4, 14.78, hz, false); tr.rotation.y = PI / 2; });
      box_('dark', 72, 12.4, 0.6, hx, 6.5, hz + 26.2);
      for (var d2 = -32; d2 <= 32; d2 += 8) box_('steel', 0.4, 12.4, 0.74, hx + d2, 6.5, hz + 26.3);
      box_('blue', 84.4, 1.6, 0.5, hx, 13.6, hz + 26.15);
      box_('navy', 42, 3.5, 0.5, hx, 10.9, hz + 26.5);
      board([['云上航空 · 机库 MAINTENANCE', 0.52]], 40, 3.0, hx, 10.9, hz + 26.8, 0, '#0d3a52');
      wb(hx, hz, 84, 52, 0.2, 16, 'sky_air_hangar');
    })();
    // 油库 / 消防站 / 航空货运站
    [[-362, -48], [-346, -62]].forEach(function (tk) {
      cyl_('white', 5, 5, 9.4, 16, tk[0], 5.0, tk[1]); cyl_('red', 5.15, 5.15, 0.7, 16, tk[0], 8.6, tk[1]); cyl_('steel', 5.2, 5.2, 0.3, 16, tk[0], 9.8, tk[1]);
      XF.world.addCircle(AX + tk[0], AZ + tk[1], 5.6, OY - 1, OY + 9.4, 'sky_air_tank');
    });
    box_('steel', 0.5, 0.5, 16, -354, 0.9, -55); box_('conc', 30, 0.9, 26, -354, 0.45, -55);
    box_('red', 26, 8, 18, -382, 4.3, 6); box_('white', 26.4, 0.9, 18.4, -382, 8.7, 6);
    [-391, -382, -373].forEach(function (dx3) { box_('white', 6.6, 5.4, 0.4, dx3, 2.9, 15.2); box_('dark', 6.0, 0.3, 0.5, dx3, 1.0, 15.3); });
    box_('white', 20, 1.8, 0.5, -382, 9.6, 15.0); board([['消防站 FIRE STATION', 0.56]], 19, 1.5, -382, 9.6, 15.3, 0, '#8f2a22');
    wb(-382, 6, 26, 18, 0.2, 9, 'sky_air_fire');
    box_('white', 70, 9.4, 36, -430, 4.9, 96); box_('blue', 70.4, 1.3, 36.4, -430, 8.6, 96); box_('sky', 56, 1.5, 36.1, -430, 6.6, 96);
    box_('navy', 34, 3.2, 0.5, -430, 8.7, 77.7); board([['航空货运 CARGO', 0.56]], 32, 2.6, -430, 8.7, 77.42, PI, '#0d3a52');
    [-458, -444, -430, -416].forEach(function (dx4) { box_('dark', 11, 5.2, 0.5, dx4, 3.0, 77.7); box_('steel', 0.3, 5.2, 0.6, dx4 - 5.8, 3.0, 77.75); });
    [-456, -442, -428].forEach(function (vx) { box_('white', 2.4, 2.5, 5.4, vx, 1.6, 73.4); box_('blue', 2.44, 0.7, 2.4, vx, 2.2, 72.2); });
    wb(-430, 96, 70, 36, 0.2, 10, 'sky_air_cargo');

    // ============================================================
    // 五、陆侧：绿化 / 路灯 / 落客与出租车流 / 停车场 / 站名立柱 / 门架 / 旗杆
    // ============================================================
    function tree(x, z, s, kind) {
      s = s || 1;
      if (kind === 'palm') {
        cyl_('trunk', 0.2 * s, 0.32 * s, 5.2 * s, 7, x, 0.08 + 2.6 * s, z);
        for (var k = 0; k < 7; k++) { var a = k / 7 * PI * 2, g = new THREE.BoxGeometry(0.58 * s, 0.1 * s, 3.6 * s); g.translate(0, 0, 1.8 * s); g.rotateX(0.55); g.rotateY(a); g.translate(AX + x, OY + 0.08 + 5.2 * s, AZ + z); ST.green2.b.geoms.push(g); }
        sph_('green', 0.6 * s, x, 0.08 + 5.2 * s, z); return;
      }
      cyl_('trunk', 0.24 * s, 0.36 * s, 3.2 * s, 7, x, 0.08 + 1.6 * s, z);
      sph_('green', 2.5 * s, x, 0.08 + 4.7 * s, z, 1, 1.05, 1);
      sph_('green2', 1.75 * s, x + 0.9 * s, 0.08 + 5.5 * s, z + 0.5 * s, 1, 1, 1);
      sph_('green', 1.6 * s, x - 1.0 * s, 0.08 + 5.0 * s, z - 0.5 * s, 1, 1, 1);
    }
    function lamp(x, z, h) { h = h || 8; cyl_('steel', 0.1, 0.18, h, 8, x, 0.1 + h / 2, z); box_('steel', 0.24, 0.18, 1.9, x, 0.1 + h, z); box_('glowW', 0.34, 0.1, 1.4, x, 0.1 + h - 0.1, z); }
    function addCar(k, x, z, ry, taxi) {
      function add(kk, geo) { geo.rotateY(ry); geo.translate(AX + x, OY + 0.1, AZ + z); ST[kk].b.geoms.push(geo); }
      add(k, new THREE.BoxGeometry(1.86, 0.6, 4.34).translate(0, 0.64, 0));
      add(k, new THREE.BoxGeometry(1.72, 0.14, 2.4).translate(0, 1.52, -0.14));
      add('carGlass', new THREE.BoxGeometry(1.64, 0.56, 2.26).translate(0, 1.18, -0.14));
      add('glowW', new THREE.BoxGeometry(0.3, 0.16, 0.06).translate(0.64, 0.72, 2.2));
      add('glowW', new THREE.BoxGeometry(0.3, 0.16, 0.06).translate(-0.64, 0.72, 2.2));
      if (taxi) add('glowW', new THREE.BoxGeometry(0.62, 0.16, 0.26).translate(0, 1.68, -0.2));
      [[-0.86, 1.36], [0.86, 1.36], [-0.86, -1.36], [0.86, -1.36]].forEach(function (w) { var wg = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10); wg.rotateZ(PI / 2); add('tire', wg.translate(w[0], 0.34, w[1])); });
    }
    // 站前广场棕榈 + 花坛
    [-206, -176, -128, -88, 56, 92, 128, 160, 190, 214].forEach(function (px) { tree(px, -24, 0.92, 'palm'); });
    [[-236, -22], [236, -22], [-236, 1], [236, 1]].forEach(function (p) { box_('conc', 7, 0.6, 7, p[0], 0.3, p[1]); box_('soil', 6.2, 0.2, 6.2, p[0], 0.62, p[1]); tree(p[0], p[1], 1.15); });
    // 中央绿带行道树 / 路灯
    for (var mx = -432; mx <= 432; mx += 24) if (Math.abs(Math.abs(mx) - 120) > 12) tree(mx, 35.8, 0.86);
    for (var ml = -420; ml <= 420; ml += 60) if (Math.abs(Math.abs(ml) - 120) > 10) lamp(ml, 35.8, 8.6);
    for (var sx4 = -456; sx4 <= 456; sx4 += 38) tree(sx4, 66, 1.05, (Math.abs(sx4) % 76 < 5) ? 'palm' : null);
    for (var sl2 = -420; sl2 <= 420; sl2 += 70) lamp(sl2, 59.4, 7.6);
    for (var px3 = -196; px3 <= 196; px3 += 56) if (Math.abs(px3) > 44) lamp(px3, -2.4, 6.4);
    // 落客道车流（东行 z=8.2 / 15，西行 z=21.4 / 28.2）
    [[-64, 8.2, 'carW'], [-34, 8.2, 'carD'], [10, 8.2, 'carB'], [54, 8.2, 'carW'], [-86, 15, 'carR'], [-14, 15, 'carW'], [30, 15, 'carD'], [84, 15, 'carW'], [112, 15, 'carB'],
    [-102, 21.4, 'carD'], [-52, 21.4, 'carW'], [-24, 21.4, 'carB'], [46, 21.4, 'carW'], [94, 21.4, 'carG'], [-70, 28.2, 'carW'], [10, 28.2, 'carD'], [64, 28.2, 'carR']
    ].forEach(function (c) { addCar(c[2], c[0], c[1], Math.PI / 2); });
    [[10, 52], [16.6, 52], [23.2, 52], [29.8, 52], [36.4, 52], [43, 52]].forEach(function (c) { addCar('carY', c[0], c[1], -Math.PI / 2, true); });
    // 东侧停车场
    for (var pk2 = 0; pk2 < 8; pk2++) {
      var cols = ['carW', 'carD', 'carB', 'carR', 'carG', 'carW', 'carD', 'carB'];
      addCar(cols[pk2], 247 + pk2 *22, 76, Math.PI); if (pk2 !== 3 && pk2 !== 6) addCar(cols[(pk2 + 3) % 8], 247 + pk2 * 22, 100, 0);
    }
    box_('white', 1.2, 3.2, 1.2, 232, 1.7, 66); box_('blue', 1.6, 4.2, 0.3, 232, 5.2, 66); board([['P 停车场', 0.62], ['小型车 · 24 小时', 0.26, '#bfe9ff']], 3.4, 4.6, 232, 5.2, 66.2, 0, '#0e4a6a');
    // 站名立柱（广场东西两侧入口）
    [-238, 238].forEach(function (px4) {
      box_('conc', 4.4, 1.3, 4.4, px4, 0.65, 52); box_('white', 1.9, 12.4, 1.9, px4, 7.5, 52);
      box_('blue', 2.02, 0.5, 2.02, px4, 2.2, 52);
      box_('navy', 2.5, 6.6, 2.2, px4, 16.6, 52);
      board([['云', 0.74], ['上', 0.74], ['机', 0.74], ['场', 0.74]], 2.3, 6.2, px4, 16.6, 53.12, 0, '#0c2b40');
      board([['云', 0.74], ['上', 0.74], ['机', 0.74], ['场', 0.74]], 2.3, 6.2, px4, 16.6, 50.88, PI, '#0c2b40');
      XF.world.addBox(AX + px4, AZ + 52, 4.0, 4.0, OY - 1, OY + 12, 'sky_air_pylon');
    });
    // 交通指引门架（跨巴士/出租车道）
    [37.6, 56.4].forEach(function (gz) { box_('steel', 0.52, 6.7, 0.52, 30, 3.45, gz); });
    box_('steel', 0.52, 0.52, 20.2, 30, 6.85, 47);
    box_('navy', 0.42, 2.3, 18.6, 30, 5.55, 47);
    board([['出租车 TAXI →    S1 云海快线 →    S2 空港快线 ←', 0.5]], 18, 2.0, 29.76, 5.55, 47, -PI / 2, '#0e4c6a');
    board([['← 出租车    ← S1 云海快线    S2 空港快线 →', 0.5]], 18, 2.0, 30.24, 5.55, 47, PI / 2, '#0e4c6a');
    // 广场旗杆 + 阻车桩 + 垃圾桶
    [58, 64, 70, 76, 82].forEach(function (fx2, fi) {
      cyl_('steel', 0.1, 0.15, 12, 6, fx2, 6.1, -6); var fl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), new THREE.MeshBasicMaterial({ color: [0x1f6fb3, 0xe6b93a, 0x2c8f6a, 0xb8422f, 0x2a86b8][fi], side: THREE.DoubleSide })); fl.position.set(AX + fx2 + 1.7, OY + 10.9, AZ - 6); GRP.add(fl);
    });
    for (var bo = -42; bo <= 42; bo += 4) if (Math.abs(Math.abs(bo) - 11) > 3.2) cyl_('steel', 0.14, 0.16, 0.78, 8, bo, 0.44, 3.2);
    [[-56, -10], [56, -10], [-236, 3], [236, 3]].forEach(function (tp) { cyl_('dark', 0.46, 0.4, 0.95, 10, tp[0], 0.62, tp[1]); cyl_('steel', 0.5, 0.5, 0.12, 10, tp[0], 1.14, tp[1]); });

    // ============================================================
    // 六、合并输出 + 交互点 + 出口数据
    // ============================================================
    Object.keys(ST).forEach(function (k) { GRP.add(ST[k].b.mesh(ST[k].mat, ST[k].cast, ST[k].recv)); });
    reg('sky_air_checkin', 10, -70.5, 1.2, 6.5, '值机岛 A · 购买 SK102 机票（180 方币）并办理值机（云上机场 → 方岛）', function () {
      var P = XF.player; if (!P) return;
      if (P.skyTicket) { toast('您已持有 SK102 登机牌：12:15 起飞 · 登机口 A1，请前往安检', 2600); return; }
      if (XF.game && XF.game.spend && !XF.game.spend(180)) { toast('方币不足：SK102 天空王国 → 方岛 经济舱机票 180 方币', 2800); return; }
      P.skyTicket = true; P.skySecured = false; sfx('ui');
      toast('已购票并值机：SK102 天空王国 → 方岛 · 经济舱 180 方币 · 12:15 起飞 · 登机口 A1（候机厅北侧）。请前往安全检查', 3400);
    });
    reg('sky_air_bag', 60, -70.5, 1.2, 6.5, '值机岛 B · 托运行李（SK102）', function () {
      var P = XF.player; if (!P) return;
      if (!P.skyTicket) { toast('请先在值机岛 A 领取登机牌，再托运行李', 2400); return; }
      toast('行李已贴上 SK102 行李条并放上传送带——到达方岛国际机场后凭联提取', 2800);
    });
    reg('sky_air_sec', 42, -104, 1.2, 9, '安检通道 · 进入国内候机厅', function () {
      var P = XF.player; if (!P) return;
      if (!P.skyTicket) { toast('请先到值机岛办理登机牌，再过安检', 2500); return; }
      if (P.skySecured) { toast('已通过安检——登机口 A1 在候机厅左前方（北侧）', 2400); return; }
      P.skySecured = true; sfx('ui');
      toast('安检通过：包过 X 光机、人过安检门。A1 登机口在候机厅左前方，A2 / A3 在右侧', 3200);
    });
    reg('sky_air_gate1', -100, -147.5, 1.2, 7, '登机口 A1 · SK102 云上→方岛（检票登机）', function () {
      var P = XF.player; if (!P) return;
      if (!P.skyTicket) { toast('请先到出发大厅值机岛 A 办理 SK102 值机', 2600); return; }
      if (!P.skySecured) { toast('请先通过安全检查，进入候机厅后再登机', 2500); return; }
      if (XF.world.flight && XF.world.flight.tryBoard(1)) return;   // R107：真登机——走进可走动的客舱，沿航线真实飞行
      toast('SK102 开始登机：检票 → 廊桥 → 经济舱落座，舱门关闭', 2400); sfx('ui');
      var t = setTimeout(function () { if (XF.world.airport && XF.world.airport.flyToFang) XF.world.airport.flyToFang(); }, 1200);
      P._airFlyTimers = [t];
    });
    reg('sky_air_gate2', 40, -147.5, 1.2, 6, '登机口 A2 · SK106 天光坛（尚未开始登机）', function () { toast('A2 登机口：SK106「云上—天光坛」观光航线，14:40 起飞，本班尚未开始登机', 2800); });
    reg('sky_air_gate3', 140, -147.5, 1.2, 6, '登机口 A3 · SK108 星海（尚未开始登机）', function () { toast('A3 登机口：SK108「云上—星海」航线，17:05 起飞，本班尚未开始登机', 2800); });
    reg('sky_air_info', -22, -46.5, 1.2, 5.5, '问询台 · 航班与航站楼指引', function () {
      toast('云上机场 T1：南侧 2 号门进 → 值机岛 A–D → 安全检查 → 候机厅 A1–A3 登机口；西翼到达厅有环形行李转盘；出门是 S1 云海快线（往天光坛）、S2 空港快线（往云上中转站）与出租车道', 4200);
    });
    reg('sky_air_belt', -150, -79, 1.2, 6.5, '环形行李转盘 · 等待 SK101 行李', function () { toast('环形转盘缓缓转动，行李箱一只只从帘子里滑出来——SK101 的行李已经到齐了', 2800); });
    reg('sky_air_wc', 191, -78, 1.2, 5, '卫生间 / 母婴室 / 无障碍', function () { toast('航站楼东侧服务核：男卫、女卫、无障碍与母婴室，门口有直饮水台', 2600); });
    reg('sky_air_shop', 181, -121, 1.2, 6, '云上咖啡 · 云端免税', function () { toast('“云上咖啡”现磨拿铁 18 元，旁边免税店有云海主题明信片与方岛航空模型', 2800); });
    reg('sky_air_rental', -212, -124, 1.2, 5.5, '租车 CAR RENTAL · 酒店接送', function () { toast('到达厅西侧租车柜台：云上租车、康岛度假酒店接送车可在此预约', 2800); });
    E.skyAirport = { x: AX, z: AZ, s1: { x: AX + 120, z: AZ + 44 }, s2: { x: AX - 120, z: AZ + 44 }, arr: { x: AX, z: AZ + 55 } };
  };
})();
