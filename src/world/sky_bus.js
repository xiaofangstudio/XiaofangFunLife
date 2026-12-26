/* 小方趣生活 · 天空王国 S1 云海快线
 * 小说 3：机场有出租车和巴士指示牌，云基道路网络发达；天空王国主流交通是打车和大巴。
 * 本模块与方岛 B1 环线分开，避免动到已验证的旧逻辑；复用 transport 车厢系统，可在车内走动。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var B = { _inited: false, buses: [], stops: [], time: 0, _etaT: 0, name: 'S1 云海快线' };
  XF.world.skyBus = B;

  var SPEED = 13, DWELL = 3.6;
  var EX = XF.world.skyExpanse, ROUTE = [], STOPS = [];
  function initRoute() {
    if (!EX) return false;
    if (ROUTE.length) return true;
    var A = EX.airport, C = EX.center, R = EX.ridge, U = EX.school, V = EX.retirement;
    var N = EX.newHome, L = EX.cloudVillage, M = EX.commercial;
    ROUTE = [
      [A.x, A.z + 44], [A.x + 900, A.z + 44], [R.x, A.z + 44],
      [R.x, C.z], [C.x, C.z], [U.x, C.z], [U.x, U.z],
      [V.x, U.z], [N.x, N.z], [L.x, N.z], [L.x, L.z],
      [M.x, L.z], [M.x, M.z], [C.x, M.z], [R.x, C.z], [A.x, C.z]
    ];
    STOPS = [
      { x: A.x + 120, z: A.z + 44, name: '云上机场 · S1' },
      { x: R.x + 40, z: A.z + 200, name: '云脊路南站 · S1' },
      { x: C.x + 220, z: C.z + 80, name: '天光坛 · S1' },
      { x: U.x, z: U.z + 140, name: '天空学院 · S1' },
      { x: V.x, z: V.z + 100, name: '云栖社区 · S1' },
      { x: N.x - 180, z: N.z + 70, name: '云边新家 · S1' },
      { x: L.x, z: L.z + 120, name: '云田别墅区 · S1' },
      { x: M.x, z: M.z + 80, name: '商业街 · S1' }
    ];
    return true;
  }

  var pts = null, loopLen = 0;
  function routeInit() {
    if (!initRoute()) return false;
    if (pts) return true;
    pts = [];
    for (var i = 0; i < ROUTE.length; i++) {
      var a = ROUTE[i], b = ROUTE[(i + 1) % ROUTE.length];
      var dx = b[0] - a[0], dz = b[1] - a[1], len = Math.sqrt(dx * dx + dz * dz) || 1;
      pts.push({ x: a[0], z: a[1], dx: dx / len, dz: dz / len, s0: loopLen, len: len });
      loopLen += len;
    }
    STOPS.forEach(function (st) {
      var best = 1e18;
      for (var k = 0; k < pts.length; k++) {
        var seg = pts[k], px = st.x - seg.x, pz = st.z - seg.z;
        var t = Math.max(0, Math.min(seg.len, px * seg.dx + pz * seg.dz));
        var qx = seg.x + seg.dx * t, qz = seg.z + seg.dz * t;
        var dd = (qx - st.x) * (qx - st.x) + (qz - st.z) * (qz - st.z);
        if (dd < best) { best = dd; st.s = seg.s0 + t; }
      }
    });
    return true;
  }
  function pointAt(s) {
    s = ((s % loopLen) + loopLen) % loopLen;
    for (var i = 0; i < pts.length; i++) {
      var seg = pts[i];
      if (s <= seg.s0 + seg.len) {
        var t = s - seg.s0;
        return { x: seg.x + seg.dx * t, z: seg.z + seg.dz * t, dx: seg.dx, dz: seg.dz };
      }
    }
    var l = pts[0]; return { x: l.x, z: l.z, dx: l.dx, dz: l.dz };
  }
  function groundY(x, z) {
    var S = XF.world && XF.world.skycity;
    if (S && S.contains && S.contains(x, z)) { var y = S.floorAt(x, z); if (y > -79) return y; }
    return 320.06;
  }

  var SEATS = [];
  (function () { for (var rz = -3.4; rz <= 2.4; rz += 1.15) { SEATS.push({ x: -0.9, z: rz, y: 0.88, yaw: Math.PI }); SEATS.push({ x: 0.9, z: rz, y: 0.88, yaw: Math.PI }); } })();
  // R94 新巴士：圆润车头 + 全幅风挡 + LED 路牌 + 车门/后视镜/轮毂 + 完整车厢内衬（车窗可透视）
  function makeBusMesh(label, sub) {
    var g = new THREE.Group(); g.name = 'sky_bus'; g.userData.noFreeze = true;
    function sb(w, h, d, x, y, z, mat, cast) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (cast) m.castShadow = true; g.add(m); return m; }
    function sc(rt, rb, h, seg, x, y, z, mat, rz) { var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); if (rz) m.rotation.z = rz; m.position.set(x, y, z); g.add(m); return m; }
    var white = new THREE.MeshStandardMaterial({ color: 0xe9edea, roughness: 0.5, metalness: 0.08 });
    var blue = new THREE.MeshStandardMaterial({ color: 0x0f7ea6, roughness: 0.46, metalness: 0.1 });
    var navy = new THREE.MeshStandardMaterial({ color: 0x123247, roughness: 0.55, metalness: 0.1 });
    var glass = new THREE.MeshStandardMaterial({ color: 0x2a647f, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
    var dark = new THREE.MeshStandardMaterial({ color: 0x1d252b, roughness: 0.78 });
    var tire = new THREE.MeshStandardMaterial({ color: 0x15191c, roughness: 0.92 });
    var hub = new THREE.MeshStandardMaterial({ color: 0xaab4bb, roughness: 0.4, metalness: 0.6 });
    var seatM = new THREE.MeshStandardMaterial({ color: 0x23859f, roughness: 0.62, emissive: 0x0b3340, emissiveIntensity: 0.5 });
    var cream = new THREE.MeshStandardMaterial({ color: 0xcfc9b8, roughness: 0.8, emissive: 0x3a372f, emissiveIntensity: 0.55 });
    var ceilM = new THREE.MeshStandardMaterial({ color: 0xd4d9dc, roughness: 0.8, emissive: 0x5a6064, emissiveIntensity: 0.55 });
    var floorM = new THREE.MeshStandardMaterial({ color: 0x353c42, roughness: 0.9, emissive: 0x14181b, emissiveIntensity: 0.6 });
    var aisleM = new THREE.MeshStandardMaterial({ color: 0x2a4d63, roughness: 0.92, emissive: 0x102430, emissiveIntensity: 0.6 });
    var railY = new THREE.MeshStandardMaterial({ color: 0xd3ae3c, roughness: 0.45, metalness: 0.35, emissive: 0x4a3b0e, emissiveIntensity: 0.5 });
    var rackM = new THREE.MeshStandardMaterial({ color: 0xa9b2b8, roughness: 0.6, emissive: 0x2a2f33, emissiveIntensity: 0.5 });
    var glowW = new THREE.MeshBasicMaterial({ color: 0xffe4b0, toneMapped: false });
    var glowC = new THREE.MeshBasicMaterial({ color: 0x86e2ff, toneMapped: false });
    var red = new THREE.MeshBasicMaterial({ color: 0xff3b2e, toneMapped: false });
    // 轮组 / 底盘
    [-3.15, 3.15].forEach(function (wz) { [-1.27, 1.27].forEach(function (wx) { sc(0.54, 0.54, 0.34, 16, wx, 0.54, wz, tire, Math.PI / 2); sc(0.22, 0.22, 0.36, 10, wx + (wx > 0 ? 0.02 : -0.02), 0.54, wz, hub, Math.PI / 2); }); });
    sb(2.7, 0.24, 9.9, 0, 0.62, 0, dark, true);
    // 外壳：白车身 + 蓝裙带 + 深色窗带
    sb(2.86, 1.0, 10.24, 0, 1.22, 0, white, true);
    sb(2.88, 0.28, 10.26, 0, 0.86, 0, blue);
    sb(2.88, 1.34, 10.26, 0, 2.52, 0, glass, false);
    [-1, 1].forEach(function (sx) {
      for (var pz = -4.2; pz <= 4.21; pz += 1.68) sb(0.1, 1.36, 0.17, sx * 1.445, 2.52, pz, white);
      sb(0.07, 0.07, 10.2, sx * 1.445, 3.22, 0, blue);
      sb(0.3, 0.06, 0.06, sx * 1.6, 2.92, 5.0, navy); sb(0.1, 0.46, 0.26, sx * 1.77, 2.72, 5.05, dark);
    });
    sb(2.9, 0.34, 10.3, 0, 3.36, 0, white, true);
    sb(2.5, 0.22, 10.0, 0, 3.63, 0, white);
    [-2.6, 2.4].forEach(function (az) { sb(1.5, 0.26, 2.1, 0, 3.86, az, hub); });
    // 车头
    sc(0.52, 0.52, 2.7, 16, 0, 1.14, 5.06, white, Math.PI / 2);
    sb(2.72, 0.9, 0.34, 0, 1.3, 5.14, white);
    sb(2.9, 0.34, 0.5, 0, 0.72, 5.18, navy);
    sb(2.66, 1.52, 0.12, 0, 2.5, 5.12, navy);
    sb(2.46, 1.34, 0.12, 0, 2.5, 5.2, glass);
    [-0.92, 0.92].forEach(function (hx) { sb(0.52, 0.2, 0.08, hx, 1.02, 5.36, glowW); });
    sb(1.7, 0.07, 0.06, 0, 1.32, 5.36, glowC);
    // 车尾
    sb(2.86, 1.0, 0.2, 0, 1.24, -5.1, white);
    sb(2.7, 0.34, 0.4, 0, 0.72, -5.14, navy);
    sb(2.3, 0.92, 0.08, 0, 2.72, -5.14, glass);
    sb(2.34, 1.0, 0.1, 0, 2.72, -5.1, navy);
    [-1.04, 1.04].forEach(function (tx) { sb(0.34, 0.5, 0.08, tx, 1.28, -5.24, red); });
    // 车门（前门 / 后门 / 对侧前门）
    [[-1.45, 3.9, 1.0], [-1.45, -4.25, 0.95], [1.45, 3.9, 1.0]].forEach(function (d) {
      sb(0.06, 2.3, d[2], d[0], 2.0, d[1], navy); sb(0.07, 1.84, d[2] - 0.14, d[0], 2.06, d[1], glass);
    });
    // 侧身路牌
    var sideCv = XF.util.canvas(512, 96, function (c, w, h) { c.fillStyle = '#0f7ea6'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2fbff'; c.font = '900 56px "Microsoft YaHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label || 'S1 云海快线', w / 2, h / 2 + 2); }, false);
    var sideT = new THREE.CanvasTexture(sideCv); sideT.anisotropy = 4; sideT.encoding = THREE.sRGBEncoding;
    [1, -1].forEach(function (sx) { var m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.58), new THREE.MeshBasicMaterial({ map: sideT, toneMapped: false })); m.position.set(sx * 1.452, 1.34, 1.0); m.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(m); });
    // 车头 LED 路牌
    var ledCv = XF.util.canvas(512, 104, function (c, w, h) {
      c.fillStyle = '#06090c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb733'; c.font = '900 54px "Microsoft YaHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label || 'S1 云海快线', w / 2, 44);
      c.fillStyle = '#9fe2ff'; c.font = '700 26px "Microsoft YaHei",sans-serif'; c.fillText(sub || '云海快线', w / 2, 88);
    }, false);
    var ledT = new THREE.CanvasTexture(ledCv); ledT.encoding = THREE.sRGBEncoding;
    var led = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.4), new THREE.MeshBasicMaterial({ map: ledT, toneMapped: false })); led.position.set(0, 3.24, 5.24); g.add(led);
    // —— 车厢内衬 ——
    sb(2.66, 0.06, 9.9, 0, 0.87, 0, floorM, false);
    sb(1.0, 0.02, 9.5, 0, 0.905, -0.1, aisleM, false);
    [-1, 1].forEach(function (sx) {
      sb(0.07, 1.14, 10.0, sx * 1.34, 1.42, 0, cream, false);
      sb(0.085, 0.32, 10.0, sx * 1.33, 1.2, 0, aisleM, false);
      sb(0.07, 0.28, 10.0, sx * 1.34, 3.14, 0, cream, false);
      sb(0.34, 0.05, 8.8, sx * 1.1, 2.98, -0.2, rackM, false);
    });
    sb(2.6, 0.06, 10.0, 0, 3.31, 0, ceilM, false);
    [-0.6, 0.6].forEach(function (lx) { sb(0.3, 0.05, 8.8, lx, 3.27, -0.2, glowW, false); });
    sb(0.07, 0.04, 8.8, 0, 3.28, -0.2, glowC, false);
    sb(2.62, 2.46, 0.08, 0, 2.1, -5.02, cream, false);
    sb(0.96, 2.06, 0.1, 0, 1.94, -4.97, navy, false); sb(0.8, 1.8, 0.06, 0, 2.0, -4.93, glass, false);
    sb(2.5, 0.92, 0.42, 0, 1.32, 4.84, dark, false);
    sb(2.5, 0.06, 0.5, 0, 1.8, 4.84, hub, false);
    sb(0.5, 0.5, 0.1, 0, 1.9, 4.6, glowC, false);
    sb(0.62, 0.12, 0.56, -0.85, 1.42, 4.2, seatM, false); sb(0.62, 0.72, 0.1, -0.85, 1.78, 4.44, seatM, false);
    [-0.72, 0.72].forEach(function (px) { [4.25, 1.35, -1.75, -3.3].forEach(function (pz) { sc(0.035, 0.035, 2.34, 8, px, 2.1, pz, railY); }); });
    [-0.72, 0.72].forEach(function (px) { sb(0.05, 0.05, 7.6, px, 3.02, 0.45, railY, false); });
    SEATS.forEach(function (s) {
      sb(0.72, 0.11, 0.58, s.x, 1.06, s.z, seatM); sb(0.72, 0.6, 0.09, s.x, 1.44, s.z - 0.3, seatM);
      sb(0.66, 0.06, 0.1, s.x, 1.76, s.z - 0.3, aisleM); sb(0.08, 0.5, 0.5, s.x + (s.x > 0 ? 0.36 : -0.36), 0.72, s.z, hub);
    });
    return g;
  }
  // —— 乘车相机：进车厢切第一人称（贴眼 / 隐藏小方 / 镜头跟车头转），下车恢复 ——
  function enterCabin(P, busRec) {
    if (!P || P._skyCam) return;
    P._skyCam = { fp: !!P.firstPerson, cd: P.camDistTarget, pitch: P.pitch, yaw: P.yaw };
    P.firstPerson = true; P.pitch = 0.05;
    busRec._yawBase = busRec.obj ? busRec.obj.rotation.y : null;
    if (busRec.obj) P.yaw = busRec.obj.rotation.y + Math.PI;
  }
  function exitCabin(P) {
    if (!P || !P._skyCam) return;
    var s = P._skyCam; P.firstPerson = s.fp; P.camDistTarget = s.cd; P.pitch = s.pitch; P.yaw = s.yaw; P._skyCam = null; P.camSnap = true;
  }
  function followCabin(b) {
    var P = XF.player; if (!P || !P._skyCam || !b.obj) return;
    var ry = b.obj.rotation.y;
    if (b._yawBase === undefined || b._yawBase === null) { b._yawBase = ry; P.yaw = ry + Math.PI; return; }
    var d = ry - b._yawBase; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.abs(d) > 1.2) P.yaw = ry + Math.PI; else P.yaw += d;
    b._yawBase = ry;
  }
  // —— 真实候车亭（站台雨棚 + 线路板 + ETA 屏 + 座椅 + 站牌杆）——
  function makeShelter(x, y, z, ry, title, sub, tag) {
    var g = new THREE.Group(); g.name = 'sky_stop_shelter'; g.position.set(x, y, z); g.rotation.y = ry || 0;
    function sb(w, h, d, lx, ly, lz, mat, cast) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(lx, ly, lz); if (cast) m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
    function post(lx, lz, h) { var m = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.16), steel); m.position.set(lx, h / 2, lz); m.castShadow = true; g.add(m); return m; }
    var white = new THREE.MeshStandardMaterial({ color: 0xe4e8e6, roughness: 0.6 });
    var blue = new THREE.MeshStandardMaterial({ color: 0x0f7ea6, roughness: 0.5 });
    var navy = new THREE.MeshStandardMaterial({ color: 0x0f3348, roughness: 0.6 });
    var steel = new THREE.MeshStandardMaterial({ color: 0x8b98a2, roughness: 0.38, metalness: 0.55 });
    var wood = new THREE.MeshStandardMaterial({ color: 0x9c7040, roughness: 0.8 });
    var glow = new THREE.MeshBasicMaterial({ color: 0xffe3ae, toneMapped: false });
    // 地台（略微抬高，四周白边）
    sb(9.6, 0.14, 3.9, 0, 0.07, 0, new THREE.MeshStandardMaterial({ color: 0x9c9a92, roughness: 0.88 }), false);
    sb(9.8, 0.06, 4.1, 0, 0.15, 0, white, false);
    // 雨棚
    sb(9.0, 0.16, 3.2, 0, 3.42, 0, white, true);
    sb(9.06, 0.5, 3.26, 0, 3.14, 0, blue);
    sb(9.2, 0.1, 3.4, 0, 3.56, 0, white);
    sb(8.2, 0.05, 0.3, 0, 3.3, 0, glow, false);
    [-4.2, 4.2].forEach(function (px) { [-1.35, 1.35].forEach(function (pz) { post(px, pz, 3.34); }); });
    // 背板 + 线路牌（面向雨棚正面 +z）
    sb(7.8, 1.72, 0.1, 0, 2.24, -1.42, navy, true);
    var tCv = XF.util.canvas(768, 180, function (c, w, h) {
      c.fillStyle = '#0d3348'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(140,220,255,.5)'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#ffe6a0'; c.font = '900 50px "Microsoft YaHei",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(title, 28, 56);
      c.fillStyle = '#bfeaff'; c.font = '700 24px "Microsoft YaHei",sans-serif'; c.fillText(sub, 28, 122);
      c.strokeStyle = 'rgba(140,220,255,.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(28, 88); c.lineTo(540, 88); c.stroke();
    }, false);
    var tT = new THREE.CanvasTexture(tCv); tT.encoding = THREE.sRGBEncoding;
    var bp = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.5), new THREE.MeshBasicMaterial({ map: tT, toneMapped: false })); bp.position.set(0, 2.24, -1.36); g.add(bp);
    // 座椅
    sb(4.6, 0.1, 0.52, -1.2, 0.56, -0.78, wood, false); sb(4.6, 0.5, 0.08, -1.2, 0.86, -1.06, wood, false);
    [-3.3, -1.2, 0.9].forEach(function (lx) { sb(0.1, 0.5, 0.5, lx, 0.31, -0.78, steel, false); });
    // 站牌杆（S1/S2 标识 + 方向）
    post(4.75, 0.4, 3.5);
    var sCv = XF.util.canvas(256, 256, function (c, w, h) {
      c.fillStyle = '#e3b52c'; c.fillRect(0, 0, w, h); c.fillStyle = '#103247'; c.font = '900 132px "Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tag, w / 2, h / 2 + 8);
    }, false);
    var sT = new THREE.CanvasTexture(sCv); sT.encoding = THREE.sRGBEncoding;
    var sp = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), new THREE.MeshBasicMaterial({ map: sT, toneMapped: false })); sp.position.set(4.75, 3.12, 0.5); g.add(sp);
    var spb = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), new THREE.MeshBasicMaterial({ map: sT, toneMapped: false })); spb.position.set(4.75, 3.12, 0.3); spb.rotation.y = Math.PI; g.add(spb);
    sb(1.0, 1.0, 0.08, 4.75, 3.12, 0.4, navy, false);
    return g;
  }
  function makeEtaScreen() {
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    var tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.userData = { cv: cv, tex: tex }; return m;
  }
  function drawEta(screen, stop) {
    var cv = screen.userData.cv, ctx = cv.getContext('2d'), tex = screen.userData.tex;
    var eta = 999, dest = '—';
    var bus = null, bd = 1e18;
    for (var i = 0; i < B.buses.length; i++) {
      var b = B.buses[i], d = (stop.s - b.s + loopLen) % loopLen;
      if (b.atStop === stop.si && b.wait > 0) { bus = b; eta = 0; break; }
      if (d < bd) { bd = d; bus = b; }
    }
    if (bus && eta !== 0) eta = Math.max(1, Math.ceil(bd / SPEED + (bus.wait > 0 ? bus.wait : 0)));
    var next = null, nb = 1e18;
    if (bus) for (var j = 0; j < STOPS.length; j++) {
      var dn = (STOPS[j].s - bus.s + loopLen) % loopLen;
      if (dn > 3 && dn < nb) { nb = dn; next = STOPS[j]; }
    }
    dest = eta === 0 ? '正在进站' : ('下一站 ' + (next ? next.name : '—'));
    ctx.fillStyle = '#071923'; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#2b7f9c'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 506, 122);
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 62px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(eta === 0 ? '进站' : eta + ' 秒', 26, 86);
    ctx.fillStyle = '#c4e9f6'; ctx.font = '36px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(dest, 492, 80);
    tex.needsUpdate = true;
  }

  B.init = function () {
    if (B._inited || !routeInit()) return;
    // R94：S1/S2 车辆与候车亭挂到天空浮岛组（EX.group）——挂 scene 会在「云上站/方岛站区域」被 setSkyZone 整组隐藏
    var sc = (EX && EX.group) || (XF.engine && XF.engine.scene); if (!sc) return;
    for (var i = 0; i < 2; i++) {
      var m = makeBusMesh('S1 云海快线', i ? '云边新家 ⇄ 云上机场' : '云上机场 ⇄ 天光坛'); sc.add(m);
      var st = STOPS[[0, 4][i]], rec = { obj: m, s: st.s, wait: [5, 8][i], atStop: [0, 4][i] };
      rec.route = { id: 'sky_s1_' + i, kind: 'bus', name: 'S1 云海快线', cabin: m, bw: 1.02, bl: 4.55, floorY: 0.84, seats: SEATS, bus: rec };
      B.buses.push(rec);
      m.position.set(st.x, groundY(st.x, st.z) + 0.1, st.z);
    }
    // R94：每个 S1 站建真实候车亭（离路缘 5.4m 靠路侧，不再挡在车道上），ETA 屏装进亭内背板右侧
    STOPS.forEach(function (st, si) {
      var q = st.q || pointAt(st.s);
      var nx = q.dz, nz = -q.dx, d = 5.4;
      st.wx = st.x + nx * d; st.wz = st.z + nz * d;
      st.ry = Math.atan2(-nx, -nz);
      var gy = groundY(st.wx, st.wz);
      sc.add(makeShelter(st.wx, gy, st.wz, st.ry, 'S1 · ' + st.name, '云海快线 S1 ｜ 环线 · 每站停靠约 6 秒', 'S1'));
      var scr = makeEtaScreen(); scr.scale.set(0.72, 0.72, 1);
      scr.position.set(st.wx + Math.sin(st.ry) * -1.3 + Math.cos(st.ry) * 2.55, gy + 2.24, st.wz + Math.cos(st.ry) * -1.3 - Math.sin(st.ry) * 2.55);
      scr.rotation.y = st.ry; scr.userData.stop = st; sc.add(scr);
      st.screen = scr; st.si = si; B.stops.push(st);
      if (XF.game && XF.game.registerInteractable) {
        XF.game.registerInteractable({ id: 'sky_s1_' + si, x: st.wx + Math.sin(st.ry) * 1.4, z: st.wz + Math.cos(st.ry) * 1.4, r: 5.6, label: 'S1 云海快线 · ' + st.name, action: function () { B.board(st); } });
      }
    });
    B._inited = true;
  };

  B.board = function (st) {
    var P = XF.player; if (!P || P.riding) return;
    var bus = null;
    for (var i = 0; i < B.buses.length; i++) { var b = B.buses[i]; if (b.wait > 0 && b.atStop === st.si) { bus = b; break; } }
    if (bus) {
      P.riding = { route: bus.route, lx: 0, lz: 2.0, ly: 0.84, seated: null };
      P.vx = P.vz = P.vy = 0; P.onGround = true;
      enterCabin(P, bus);
      if (XF.ui && XF.ui.hud) XF.ui.hud.toast('🚌 已上「S1 云海快线」· 车厢内可走动，靠站时走到车尾门边按 E 下车');
      if (XF.game && XF.game.rideNotify) XF.game.rideNotify('S1 云海快线', '云上机场 ↔ 天光坛 ↔ 云边新家，车厢内可自由走动', { target: 'sky_s1' });
      if (bus.wait < 1.5) bus.wait = 1.5;
    } else {
      var eta = 1e9;
      for (var j = 0; j < B.buses.length; j++) {
        var b2 = B.buses[j], d = (st.s - b2.s + loopLen) % loopLen;
        eta = Math.min(eta, d / SPEED + (b2.wait > 0 ? b2.wait : 0));
      }
      if (XF.ui && XF.ui.hud) XF.ui.hud.toast('🚌 S1 云海快线 · 最近一班约 ' + Math.max(1, Math.ceil(eta)) + ' 秒后进站');
    }
  };
  function alight(bus) {
    var P = XF.player, st = STOPS[bus.atStop]; if (!st) return;
    P.riding = null; exitCabin(P); P.camSnap = true;
    var ay = st.ry !== undefined ? st.ry : 0;
    var px = (st.wx !== undefined ? st.wx : st.x) + Math.sin(ay) * 1.9, pz = (st.wz !== undefined ? st.wz : st.z) + Math.cos(ay) * 1.9;
    P.teleport(px, groundY(px, pz) + 0.14, pz, ay + Math.PI, true);
    if (XF.ui && XF.ui.hud) XF.ui.hud.toast('“' + st.name + '”到了');
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
  }

  B.update = function (dt) {
    if (!B._inited) { B.init(); return; }
    if (!XF.player) return;
    var P = XF.player, T = XF.transport, I = XF.input;
    B.time += dt;
    var pressE = !!(I && I.keyWas && I.keyWas('KeyE') && !P.inputLocked && !P.hidden && !(XF.ui && XF.ui.dialogue && XF.ui.dialogue.active));
    var prom = '';
    B._passCd = (B._passCd || 0) - dt;
    for (var i = 0; i < B.buses.length; i++) {
      var b = B.buses[i];
      if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) { b.wait = 0; b.atStop = -1; } }
      else {
        var ds = SPEED * dt, prev = b.s; b.s = (b.s + ds) % loopLen;
        if (b.atStop < 0) for (var k = 0; k < STOPS.length; k++) {
          var dStop = (STOPS[k].s - prev + loopLen) % loopLen;
          if (dStop > 0.0005 && dStop <= ds + 0.02) { b.atStop = k; b.wait = DWELL; b.s = STOPS[k].s; break; }
        }
      }
      var pt = pointAt(b.s);
      b.obj.position.set(pt.x, groundY(pt.x, pt.z) + 0.1, pt.z);
      b.obj.rotation.y = Math.atan2(pt.dx, pt.dz);
      var rd = P.riding && P.riding.route === b.route ? P.riding : null;
      if (rd) followCabin(b);
      // R75：班车从身边驶过声
      if (!rd && b.wait <= 0 && XF.audio && XF.audio.ready) {
        var pdS = Math.hypot(pt.x - P.x, pt.z - P.z);
        if (pdS < 16 && !b._near && B._passCd <= 0) { try { XF.audio.sfx('busPass'); } catch (e) { } B._passCd = 9; }
        b._near = pdS < 24;
      } else if (rd) b._near = true;
      if (rd) {
        if (b.atStop >= 0 && b.wait > 0) {
          var near = T ? T.nearDoor(rd) : rd.lz < -4.1;
          prom = '已到站 <b>' + STOPS[b.atStop].name + '</b> · ' + '<span class="k">E</span>' + (near || rd.seated ? '下车' : '走到车尾门边下车') + ' · <span class="k">E</span>坐/起身';
          if (pressE && T) {
            if (rd.seated) T.toggleSeat(rd);
            else if (near) alight(b);
            pressE = false;
          }
        } else if (b.atStop < 0) {
          var nxt = null, bd2 = 1e18;
          for (var n = 0; n < STOPS.length; n++) { var dn = (STOPS[n].s - b.s + loopLen) % loopLen; if (dn > 3 && dn < bd2) { bd2 = dn; nxt = STOPS[n]; } }
          if (nxt) prom = '下一站 <b>' + nxt.name + '</b> · 约 ' + Math.max(1, Math.ceil(bd2 / SPEED)) + ' 秒 · <span class="k">E</span>坐/起身';
          if (pressE && T) {
            if (rd.seated) T.toggleSeat(rd);
            else if (Math.min.apply(null, SEATS.map(function (s) { return Math.hypot(rd.lx - s.x, rd.lz - s.z); })) < 0.46) T.toggleSeat(rd);
            pressE = false;
          }
        }
      }
    }
    if (prom && T) T._extPrompt = prom;
    B._etaT -= dt;
    if (B._etaT <= 0) {
      B._etaT = 0.5;
      B.stops.forEach(function (st) { drawEta(st.screen, st); });
    }
  };

  // ================= R92 S2 空港快线：云上中转站 ⇄ 云上机场（高架专用道，真实上下客）=================
  var S2 = { _inited: false, buses: [], stops: [], curve: null, len: 0, name: 'S2 空港快线', T0: 0.004, T1: 0.996 };
  B.S2 = S2;
  var S2_SPEED = 30, S2_DWELL = 6;
  S2.init = function () {
    if (S2._inited || !EX || !EX.airport) return;
    // R95：S2 直接挂到场景根（而不是 EX.group）并逐件打 s2Keep 标记 —— 云上中转站开场处于"天空区"
    //   （setSkyZone(true) 只保留白名单、会把 EX.group 整个藏掉），而 S2 停靠站前巴士湾、要跨云海去机场，必须始终可见。
    var sc = (XF.engine && XF.engine.scene) || EX.group; if (!sc) return;
    var _s2Add = sc.add.bind(sc);
    sc.add = function (o) { if (o && o.userData) o.userData.s2Keep = true; return _s2Add(o); };
    var OY2 = (XF.world.skycity && XF.world.skycity.y) || 320, A = EX.airport;
    // R95 线位：云上中转站巴士湾 → 出广场北上 → 高架全程走台地西侧「云海走廊」（x≈3600，台地边界 x=4000 以外）
    // → 到机场纬度后折向东，跨过云海缺口（台地西北角 x<4560,z<-2100 是云海）→ 从机场西侧沿巴士道落地进站。
    // 桥下不再是 160km² 台地草地，而是云海 + 云上机场自己的场区。
    var raw = [
      [3078, OY2 + 0.10, 2884], [3078, OY2 + 0.10, 2872], [3084, OY2 + 0.12, 2848], [3122, OY2 + 1.4, 2784],
      [3245, OY2 + 6.0, 2570], [3390, OY2 + 14, 2330], [3520, OY2 + 23, 2110], [3592, OY2 + 31, 1850],
      [3600, OY2 + 35, 1450], [3600, OY2 + 37, 900], [3600, OY2 + 37, 200], [3600, OY2 + 37, -500],
      [3600, OY2 + 36, -1200], [3600, OY2 + 34.5, -1800], [3660, OY2 + 31, -2120], [3830, OY2 + 26, -2310],
      [4080, OY2 + 21, -2382], [4400, OY2 + 18, -2392], [4620, OY2 + 14.5, -2390], [4800, OY2 + 9.5, -2388],
      [4950, OY2 + 4.5, -2386], [5030, OY2 + 1.4, -2386], [5090, OY2 + 0.12, -2386], [5145, OY2 + 0.10, -2386],
      [5215, OY2 + 0.10, -2386]
    ];
    var pts = raw.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
    var curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35);
    S2.curve = curve; S2.len = curve.getLength();
    // 停靠点（用曲线反算，保证车站、交互点、车实际停车位置一致）
    function tAtXZ(x, z, near) {
      var best = near, bd = 1e18;
      for (var i = 0; i <= 400; i++) { var t = i / 400, p = curve.getPoint(t); var d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = t; } }
      return best;
    }
    S2.t0 = tAtXZ(3078, 2876, 0.01); S2.t1 = tAtXZ(A.x - 120, A.z + 44, 0.99);
    S2.T0 = S2.t0; S2.T1 = S2.t1;
    // R94 高架桥：桥面 + 白色边梁 + 青色 LED 边条 + 护栏 + 全线桥墩（含跨云段，墩身落到云层下）+ 桥上路灯
    var deck = new XF.world.Builder(), trim = new XF.world.Builder(), rail = new XF.world.Builder(), pier = new XF.world.Builder(), led = new XF.world.Builder(), lampP = new XF.world.Builder(), beam = new XF.world.Builder();
    function seg(b, w, h, ox, oy, p0, p1) {
      var dx = p1.x - p0.x, dz = p1.z - p0.z, dy = p1.y - p0.y, h0 = Math.hypot(dx, dz);
      var L = Math.hypot(h0, dy) + 0.6, yaw = Math.atan2(dx, dz), pitch = -Math.atan2(dy, h0);
      var g = new THREE.BoxGeometry(w, h, L); g.translate(ox, oy, 0); g.rotateX(pitch); g.rotateY(yaw);
      g.translate((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2); b.geoms.push(g);
    }
    var N = 260, prev = curve.getPoint(0), pPrev = prev, pIdx = 0;
    for (var i = 1; i <= N; i++) {
      var pt = curve.getPoint(i / N), t0 = (i - 1) / N;
      if (pt.y > OY2 + 0.5 || prev.y > OY2 + 0.5) {
        seg(deck, 9.4, 0.34, 0, 0.17, prev, pt);
        seg(trim, 9.8, 0.62, 0, -0.1, prev, pt);
        seg(led, 0.14, 0.16, 4.78, 0.2, prev, pt); seg(led, 0.14, 0.16, -4.78, 0.2, prev, pt);
        seg(rail, 0.16, 0.92, 4.7, 0.62, prev, pt); seg(rail, 0.16, 0.92, -4.7, 0.62, prev, pt);
        seg(rail, 0.2, 0.14, 4.7, 1.1, prev, pt); seg(rail, 0.2, 0.14, -4.7, 1.1, prev, pt);
      }
      // 桥墩：隔段设置，带盖梁；跨云段墩身一直下探到云层下
      if (i - pIdx >= 9) {
        // R95：桥下是陆地（云上中转站小岛/台地/机场场区）→ 墩落到地面；桥下是云海 → 墩身下探到云海面以下 6m
        var onLand = !!(XF.world.skycity && XF.world.skycity.contains && XF.world.skycity.contains(pt.x, pt.z));
        var gp = onLand ? groundY(pt.x, pt.z) : OY2;
        var base = onLand ? Math.min(gp - 1.2, OY2 - 5) : (OY2 - 24), top = pt.y - 0.38;
        if (top - base > 2.2) {
          var tx = pt.x - prev.x, tz = pt.z - prev.z, yawP = Math.atan2(tx, tz);
          var hh = top - base;
          pier.cyl(1.15, 2.0, Math.min(hh, 6), 12, pt.x, base + Math.min(hh, 6) / 2, pt.z);
          if (hh > 6) pier.cyl(1.15, 1.4, hh - 6, 12, pt.x, base + 6 + (hh - 6) / 2, pt.z);
          var bg = new THREE.BoxGeometry(8.6, 0.9, 2.2); bg.rotateY(yawP); bg.translate(pt.x, top - 0.45, pt.z); beam.geoms.push(bg);
        }
        pIdx = i;
      }
      // 桥上路灯（每 30 段一根，双侧交错）
      if (i % 30 === 15 && pt.y > OY2 + 2) {
        var dxl = pt.x - pPrev.x, dzl = pt.z - pPrev.z, yawL = Math.atan2(dxl, dzl), side = (i % 60 === 15) ? 1 : -1;
        var nx2 = Math.cos(yawL) * side, nz2 = -Math.sin(yawL) * side;
        var bx3 = pt.x + nx2 * 4.3, bz3 = pt.z + nz2 * 4.3;
        lampP.cyl(0.09, 0.14, 6.4, 8, bx3, pt.y + 3.4, bz3);
        var ag = new THREE.BoxGeometry(0.12, 0.12, 1.7); ag.rotateY(yawL + Math.PI / 2); ag.translate(bx3 - nx2 * 0.8, pt.y + 6.5, bz3 - nz2 * 0.8); lampP.geoms.push(ag);
        var lg = new THREE.BoxGeometry(0.3, 0.12, 0.9); lg.rotateY(yawL + Math.PI / 2); lg.translate(bx3 - nx2 * 1.5, pt.y + 6.42, bz3 - nz2 * 1.5); led.geoms.push(lg);
      }
      pPrev = prev; prev = pt;
    }
    var mDeck = new THREE.MeshStandardMaterial({ color: 0x565d63, roughness: 0.9 });
    var mTrim = new THREE.MeshStandardMaterial({ color: 0xd7dcdc, roughness: 0.7 });
    var mRail = new THREE.MeshStandardMaterial({ color: 0xc9d3d8, roughness: 0.42, metalness: 0.55 });
    var mPier = new THREE.MeshStandardMaterial({ color: 0xaeb7bb, roughness: 0.88 });
    var mLed = new THREE.MeshBasicMaterial({ color: 0x7fe4ff, toneMapped: false });
    var mLamp = new THREE.MeshStandardMaterial({ color: 0x5d6a72, roughness: 0.45, metalness: 0.5 });
    sc.add(deck.mesh(mDeck, false, true)); sc.add(trim.mesh(mTrim, true, true)); sc.add(rail.mesh(mRail, false, false));
    sc.add(pier.mesh(mPier, true, true)); sc.add(beam.mesh(mPier, false, true)); sc.add(lampP.mesh(mLamp, false, false)); sc.add(led.mesh(mLed, false, false));
    // 站前广场东侧巴士湾（沥青带 + 黄色停靠线）
    (function () {
      var bay = new XF.world.Builder();
      bay.box(9.6, 0.05, 46, 3080, OY2 + 0.105, 2884);
      var bayM = new THREE.MeshStandardMaterial({ color: 0x2c3237, roughness: 0.92 });
      sc.add(bay.mesh(bayM, false, true));
      var yl = new XF.world.Builder(); yl.box(0.22, 0.02, 40, 3075.4, OY2 + 0.14, 2884); yl.box(0.22, 0.02, 12, 3078.6, OY2 + 0.14, 2882);
      sc.add(yl.mesh(new THREE.MeshStandardMaterial({ color: 0xd8b23a, roughness: 0.7, emissive: 0x2a220a, emissiveIntensity: 0.4 }), false, false));
    })();
    // R94 两端真实候车亭（广场东侧巴士湾 / 机场巴士岛）+ ETA 屏 + 交互点
    S2.stops = [
      { x: 3078, z: 2876, wx: 3083.4, wz: 2876, ry: -Math.PI / 2, gy: OY2 + 0.06, name: '云上中转站 · S2', label: '云上中转站', other: '云上机场', t: S2.t0, si: 0 },
      { x: A.x - 120, z: A.z + 44, wx: A.x - 120, wz: A.z + 38.2, ry: 0, gy: OY2 + 0.06, name: '云上机场 · S2', label: '云上机场', other: '云上中转站', t: S2.t1, si: 1 }
    ];
    S2.stops.forEach(function (st) {
      var gy = groundY(st.wx, st.wz);
      st.gy = gy;
      sc.add(makeShelter(st.wx, gy, st.wz, st.ry, 'S2 · ' + st.label, '空港快线 ｜ 跨云海高架 ' + st.other + ' · 约 6.6 km', 'S2'));
      var scr = makeEtaScreen(); scr.scale.set(0.72, 0.72, 1);
      scr.position.set(st.wx + Math.cos(st.ry) * 2.55 + Math.sin(st.ry) * -1.3, gy + 2.24, st.wz - Math.sin(st.ry) * 2.55 + Math.cos(st.ry) * -1.3);
      scr.rotation.y = st.ry; scr.userData.stop = st; sc.add(scr); st.screen = scr;
      if (XF.game && XF.game.registerInteractable) {
        XF.game.registerInteractable({ id: 'sky_s2_' + st.si, x: st.wx + Math.sin(st.ry) * 1.6, z: st.wz + Math.cos(st.ry) * 1.6, y: gy + 0.3, r: 5.8, label: 'S2 空港快线 · ' + st.name + '（跨云海高架）', action: function () { S2.board(st); } });
      }
    });
    S2.T0 = S2.t0; S2.T1 = S2.t1;
    for (var bi = 0; bi < 2; bi++) {
      var m2 = makeBusMesh('S2 空港快线', bi ? '云上机场 ⇄ 云上中转站' : '云上中转站 ⇄ 云上机场'); sc.add(m2);
      var rec = { obj: m2, t: bi === 0 ? S2.t0 : S2.t1, dir: bi === 0 ? 1 : -1, wait: [6, 10][bi], atStop: [0, 1][bi] };
      rec.route = { id: 'sky_s2_' + bi, kind: 'bus', name: 'S2 空港快线', cabin: m2, bw: 1.02, bl: 4.55, floorY: 0.84, seats: SEATS, bus: rec };
      S2.buses.push(rec);
    }
    sc.add = _s2Add;
    S2._inited = true;
  };
  // S2 专用 ETA 屏（下一班到站秒数 + 去往方向）
  function drawEtaS2(st) {
    if (!st.screen) return;
    var ud = st.screen.userData, ctx = ud.cv.getContext('2d');
    var eta = 1e9, here = false;
    for (var i = 0; i < S2.buses.length; i++) {
      var b = S2.buses[i];
      if (b.atStop === st.si && b.wait > 0) { here = true; break; }
      var d = Math.abs(b.t - st.t) * S2.len / S2_SPEED + (b.wait > 0 ? b.wait : 0) + (b.dir * (st.t - b.t) < 0 ? (Math.min(b.t, 1 - b.t) * 2 * S2.len / S2_SPEED) : 0);
      if (d < eta) eta = d;
    }
    ctx.fillStyle = '#071923'; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#2b7f9c'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 506, 122);
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 62px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(here ? '进站' : Math.max(1, Math.ceil(eta)) + ' 秒', 26, 86);
    ctx.fillStyle = '#c4e9f6'; ctx.font = '36px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(here ? '正在进站' : ('→ ' + st.other), 492, 80);
    ud.tex.needsUpdate = true;
  }
  S2.board = function (st) {
    var P = XF.player; if (!P || P.riding) return;
    var bus = null;
    for (var i = 0; i < S2.buses.length; i++) { var b = S2.buses[i]; if (b.wait > 0 && b.atStop === S2.stops.indexOf(st)) { bus = b; break; } }
    if (bus) {
      P.riding = { route: bus.route, lx: 0, lz: 2.0, ly: 0.84, seated: null };
      P.vx = P.vz = P.vy = 0; P.onGround = true;
      enterCabin(P, bus);
      if (bus.wait < 1.6) bus.wait = 1.6;
      if (XF.ui && XF.ui.hud) XF.ui.hud.toast('🚌 已上「S2 空港快线」：跨云海高架直达' + (S2.stops.indexOf(st) === 0 ? '云上机场' : '云上中转站') + '，车厢里可走动，到站后走到车尾门按 E 下车', 3600);
      if (XF.game && XF.game.rideNotify) XF.game.rideNotify('S2 空港快线', '云上中转站 ⇄ 云上机场 · 跨云海高架约 6.6 km，桥下就是云海，车厢内可自由走动', { target: 'sky_s2' });
    } else {
      var eta = 1e9;
      for (var j = 0; j < S2.buses.length; j++) { var b2 = S2.buses[j], d = Math.abs(b2.t - st.t) * S2.len; eta = Math.min(eta, d / S2_SPEED + (b2.wait > 0 ? b2.wait : 0)); }
      if (XF.ui && XF.ui.hud) XF.ui.hud.toast('🚌 S2 空港快线 · 最近一班约 ' + Math.max(1, Math.ceil(eta)) + ' 秒后到站', 2600);
    }
  };
  function s2Alight(bus) {
    var P = XF.player, st = S2.stops[bus.atStop]; if (!st) return;
    P.riding = null; exitCabin(P); P.camSnap = true;
    var px = st.wx + Math.sin(st.ry) * 2.1, pz = st.wz + Math.cos(st.ry) * 2.1;
    P.teleport(px, groundY(px, pz) + 0.14, pz, st.ry + Math.PI, true);
    if (XF.ui && XF.ui.hud) XF.ui.hud.toast('“' + st.name + '”到了');
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
  }
  S2.update = function (dt) {
    if (!S2._inited) { S2.init(); return; }
    var P = XF.player; if (!P || !S2.curve) return;
    var T = XF.transport, I = XF.input;
    var pressE = !!(I && I.keyWas && I.keyWas('KeyE') && !P.inputLocked && !P.hidden && !(XF.ui && XF.ui.dialogue && XF.ui.dialogue.active));
    var prom = '';
    for (var i = 0; i < S2.buses.length; i++) {
      var b = S2.buses[i];
      if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) { b.wait = 0; b.atStop = -1; b.dir = (b.t < 0.5) ? 1 : -1; } }
      else {
        b.t += b.dir * S2_SPEED * dt / S2.len;
        if (b.t >= S2.T1) { b.t = S2.T1; b.atStop = 1; b.wait = S2_DWELL; }
        else if (b.t <= S2.T0) { b.t = S2.T0; b.atStop = 0; b.wait = S2_DWELL; }
      }
      var tt = Math.max(0, Math.min(1, b.t)), pt = S2.curve.getPoint(tt), tg = S2.curve.getTangent(tt);
      b.obj.position.set(pt.x, pt.y + 0.30, pt.z);
      b.obj.rotation.y = Math.atan2(tg.x * b.dir, tg.z * b.dir);
      var rd = P.riding && P.riding.route === b.route ? P.riding : null;
      if (rd) followCabin(b);
      if (rd) {
        if (b.atStop >= 0 && b.wait > 0) {
          var near = T ? T.nearDoor(rd) : rd.lz < -4.1;
          prom = '已到站 <b>' + S2.stops[b.atStop].name + '</b> · <span class="k">E</span>' + (near || rd.seated ? '下车' : '走到车尾门边下车') + ' · <span class="k">E</span>坐/起身';
          if (pressE && T) { if (rd.seated) T.toggleSeat(rd); else if (near) s2Alight(b); pressE = false; }
        } else {
          var destT = b.dir > 0 ? 1 : 0, sec = Math.max(1, Math.ceil(Math.abs(destT - b.t) * S2.len / S2_SPEED));
          prom = '下一站 <b>' + S2.stops[b.dir > 0 ? 1 : 0].name + '</b> · 约 ' + sec + ' 秒 · <span class="k">E</span>坐/起身';
          if (pressE && T) {
            if (rd.seated) T.toggleSeat(rd);
            else if (Math.min.apply(null, SEATS.map(function (s) { return Math.hypot(rd.lx - s.x, rd.lz - s.z); })) < 0.46) T.toggleSeat(rd);
            pressE = false;
          }
        }
      }
    }
    if (prom && T) T._extPrompt = prom;
    S2._etaT = (S2._etaT === undefined ? 0 : S2._etaT) - dt;
    if (S2._etaT <= 0) { S2._etaT = 0.5; S2.stops.forEach(drawEtaS2); }
  };

  if (XF.engine && XF.engine.register) {
    XF.engine.register(function (dt) {
      var m = XF.game && XF.game.mode;
      if (m !== 'play' && m !== 'explore') return;
      B.update(dt || 0.016);
      if (EX && EX.built) S2.update(dt || 0.016);
    });
  }
})();
