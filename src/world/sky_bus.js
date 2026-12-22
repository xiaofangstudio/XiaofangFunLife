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
      [A.x, A.z], [A.x + 900, A.z], [R.x, A.z],
      [R.x, C.z], [C.x, C.z], [U.x, C.z], [U.x, U.z],
      [V.x, U.z], [N.x, N.z], [L.x, N.z], [L.x, L.z],
      [M.x, L.z], [M.x, M.z], [C.x, M.z], [R.x, C.z], [A.x, C.z]
    ];
    STOPS = [
      { x: A.x + 120, z: A.z + 4, name: '云上机场 · S1' },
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
  function makeBusMesh() {
    var g = new THREE.Group();
    function sb(w, h, d, x, y, z, mat, cast) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (cast) m.castShadow = true; g.add(m); return m; }
    var white = new THREE.MeshStandardMaterial({ color: 0xf2f7f8, roughness: 0.62 });
    var blue = new THREE.MeshStandardMaterial({ color: 0x168aa8, roughness: 0.52 });
    var glass = new THREE.MeshStandardMaterial({ color: 0xc4e9f6, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
    var dark = new THREE.MeshStandardMaterial({ color: 0x222b31, roughness: 0.78 });
    var seatM = new THREE.MeshStandardMaterial({ color: 0x2d9bb5, roughness: 0.6 });
    sb(2.9, 0.2, 10.4, 0, 0.66, 0, dark, true);
    sb(2.9, 0.24, 10.4, 0, 3.42, 0, white, true);
    [-1, 1].forEach(function (sx) {
      sb(0.09, 1.0, 10.4, sx * 1.42, 1.3, 0, blue, true);
      sb(0.1, 0.14, 10.4, sx * 1.42, 1.86, 0, white);
      sb(0.09, 0.46, 10.4, sx * 1.42, 3.14, 0, white);
      for (var z = -5; z <= 5.05; z += 1.66) sb(0.11, 1.2, 0.13, sx * 1.42, 2.36, z, white);
      sb(0.024, 1.18, 9.9, sx * 1.42, 2.36, 0, glass);
    });
    sb(2.72, 1.2, 0.03, 0, 2.36, 5.17, glass); sb(2.72, 1.2, 0.03, 0, 2.36, -5.17, glass);
    [-0.72, 0.72].forEach(function (dx) { sb(0.08, 2.4, 0.1, dx, 2.0, -5.18, blue); });
    SEATS.forEach(function (s) { sb(0.72, 0.11, 0.58, s.x, 1.06, s.z, seatM); sb(0.72, 0.56, 0.09, s.x, 1.42, s.z - 0.29, seatM); });
    [-3.5, 3.3].forEach(function (wz) { [-1.48, 1.48].forEach(function (wx) {
      var wm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.24, 14), dark);
      wm.rotation.z = Math.PI / 2; wm.position.set(wx, 0.5, wz); g.add(wm);
    }); });
    var tex = XF.world.mats.textTexture('S1 云海快线', { w: 384, h: 96, bg: '#0f6d86', fg: '#e8fbff', size: 42 });
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    pl.position.set(0, 3.22, 5.25); g.add(pl);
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
    var sc = XF.engine && XF.engine.scene; if (!sc) return;
    for (var i = 0; i < 2; i++) {
      var m = makeBusMesh(); sc.add(m);
      var st = STOPS[[0, 4][i]], rec = { obj: m, s: st.s, wait: [5, 8][i], atStop: [0, 4][i] };
      rec.route = { id: 'sky_s1_' + i, kind: 'bus', name: 'S1 云海快线', cabin: m, bw: 1.02, bl: 4.55, floorY: 0.84, seats: SEATS, bus: rec };
      B.buses.push(rec);
      m.position.set(st.x, groundY(st.x, st.z) + 0.1, st.z);
    }
    var white = new THREE.MeshStandardMaterial({ color: 0xf2f7f8, roughness: 0.7 });
    var blue = new THREE.MeshStandardMaterial({ color: 0x168aa8, roughness: 0.6 });
    var steel = new THREE.MeshStandardMaterial({ color: 0xb8c4cc, roughness: 0.35, metalness: 0.75 });
    STOPS.forEach(function (st, si) {
      var gy = groundY(st.x, st.z);
      function box(x, y, z, w, h, d, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = h > 0.3; m.receiveShadow = true; sc.add(m); return m; }
      box(st.x, gy + 2.7, st.z, 4.6, 0.12, 1.9, white);
      box(st.x, gy + 2.84, st.z, 4.8, 0.07, 2.1, blue);
      [-2.1, 2.1].forEach(function (o) { box(st.x + o, gy + 1.35, st.z + 0.75, 0.1, 2.7, 0.1, steel); box(st.x + o, gy + 1.35, st.z - 0.75, 0.1, 2.7, 0.1, steel); });
      var scr = makeEtaScreen(); scr.position.set(st.x, gy + 1.62, st.z + 1.02); scr.userData.stop = st; sc.add(scr);
      st.screen = scr; st.si = si; B.stops.push(st);
      if (XF.game && XF.game.registerInteractable) {
        XF.game.registerInteractable({ id: 'sky_s1_' + si, x: st.x, z: st.z + 1.2, r: 5.2, label: 'S1 云海快线 · ' + st.name, action: function () { B.board(st); } });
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
      if (XF.ui && XF.ui.hud) XF.ui.hud.toast('🚌 已上「S1 云海快线」· 车厢里可走动，走到车尾门按 E 下车');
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
    P.riding = null; P.camSnap = true;
    P.teleport(st.x + 2.2, groundY(st.x + 2.2, st.z + 2.4) + 0.12, st.z + 2.4, Math.PI, true);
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

  if (XF.engine && XF.engine.register) {
    XF.engine.register(function (dt) {
      var m = XF.game && XF.game.mode;
      if (m !== 'play' && m !== 'explore') return;
      B.update(dt || 0.016);
    });
  }
})();
