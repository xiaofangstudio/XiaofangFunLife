/* 小方趣生活 · 方岛 B1 滨海环线大巴
 * - 真实运行的公交环线：栖霞社区 ↔ 海滨东 ↔ 东岸 ↔ 学城南 ↔ 社区中心
 * - 站台带雨棚 / 长椅 / 站牌 / 线路图 / 报时大屏（实时刷新下一班进站秒数）
 * - 乘坐复用 transport 车厢系统：车厢内走动、挑座、车尾门按 E 下车
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var B = { _inited: false, buses: [], stops: [], time: 0, _etaT: 0 };
  XF.world.busline = B;

  var SPEED = 8.5, DWELL = 3.2;
  var ROUTE = [
    [-560, 1050], [900, 1050], [900, 600], [-420, 600], [-420, 1050]
  ];
  var STOPS = [
    { x: -560, z: 1050, name: '栖霞社区站' },
    { x: 340, z: 1050, name: '海滨路东站' },
    { x: 900, z: 1050, name: '东岸·海悦站' },
    { x: 900, z: 600, name: '学城南站' },
    { x: -420, z: 600, name: '社区中心站' },
    { x: -420, z: 1050, name: '栖霞大道站' }
  ];

  // R101：站台不许摆在车行道正中央（用户：「这大马路上停个啥？」）。
  // 车照旧沿车道中心走（ROUTE），但站台雨棚/长椅/站牌要挪到人行道，并且朝路那一侧开门。
  // 偏移量 = 路半宽 + 站台自身深度的一半 + 余量，按站点所在道路查 hw 算出来（查不到就用 6.6）。
  function roadHalfAt(x, z, horiz) {
    var best = 0;
    try {
      var rs = (XF.data && XF.data.roads) || [];
      for (var i = 0; i < rs.length; i++) {
        var r = rs[i];
        if (horiz ? r.dir === 'ew' : r.dir === 'ns') {
          var along = horiz ? (x > r.from - 1 && x < r.to + 1) : (z > r.from - 1 && z < r.to + 1);
          var across = horiz ? Math.abs(z - r.pos) : Math.abs(x - r.pos);
          if (along && across < 3 && r.hw > best) best = r.hw;
        }
      }
    } catch (e) { }
    return best || 6.6;
  }
  // 站台在哪个路上、朝哪个方向让开：从站点最近的一段路线段求法向
  function stopSideDir(st) {
    var best = 1e18, dir = { x: 0, z: 1 };
    for (var k = 0; k < pts.length; k++) {
      var seg = pts[k], px = st.x - seg.x, pz = st.z - seg.z;
      var t = Math.max(0, Math.min(seg.len, px * seg.dx + pz * seg.dz));
      var qx = seg.x + seg.dx * t, qz = seg.z + seg.dz * t;
      var dd = (qx - st.x) * (qx - st.x) + (qz - st.z) * (qz - st.z);
      if (dd < best) { best = dd; dir = { x: seg.dx, z: seg.dz }; }
    }
    // 法向（右手）：水平段 → z 偏移；竖直段 → x 偏移。取正方向（人行道在哪边都能站，统一往 +z / -x 一侧）
    if (Math.abs(dir.x) > Math.abs(dir.z)) return { x: 0, z: 1, horiz: true };
    return { x: -1, z: 0, horiz: false };
  }
  var pts = null, loopLen = 0;
  function routeInit() {
    if (pts) return;
    pts = [];
    for (var i = 0; i < ROUTE.length; i++) {
      var a = ROUTE[i], b = ROUTE[(i + 1) % ROUTE.length];
      var dx = b[0] - a[0], dz = b[1] - a[1], len = Math.sqrt(dx * dx + dz * dz);
      pts.push({ x: a[0], z: a[1], dx: dx / (len || 1), dz: dz / (len || 1), s0: loopLen, len: len });
      loopLen += len;
    }
    STOPS.forEach(function (st) {
      var best = 1e18;
      for (var k = 0; k < pts.length; k++) {
        var seg = pts[k], px = st.x - seg.x, pz = st.z - seg.z;
        var t = Math.max(0, Math.min(seg.len, px * seg.dx + pz * seg.dz));
        var qx = seg.x + seg.dx * t, qz = seg.z + seg.dz * t;
        var dd = (qx - st.x) * (qx - st.x) + (qz - st.z) * (qz - st.z);
        if (dd < best) { best = dd; st.s = seg.s0 + t; st.side = (seg.dz > 0.5 ? 1 : (seg.dz < -0.5 ? -1 : (seg.dx > 0.5 ? -1 : 1))); }
      }
      // 车道中心（车停的位置）与站台中心（雨棚/长椅/站牌的位置）分开记
      st.roadX = st.x; st.roadZ = st.z;
      var sd = stopSideDir(st), hw = roadHalfAt(st.roadX, st.roadZ, sd.horiz);
      st.sideDir = sd;
      st.platX = st.roadX + sd.x * (hw + 2.6);
      st.platZ = st.roadZ + sd.z * (hw + 2.6);
    });
    B.loopLen = loopLen; // R66：供手机「方岛公交」App 实时计算车辆位置/到站时间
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

  // ---------------- 车辆 ----------------
  var SEATS = [];
  (function () { for (var rz = -3.2; rz <= 2.4; rz += 1.15) { SEATS.push({ x: -0.9, z: rz, y: 0.88, yaw: Math.PI }); SEATS.push({ x: 0.9, z: rz, y: 0.88, yaw: Math.PI }); } })();
  function makeBusMesh() {
    var g = new THREE.Group(); g.name = 'bus_b1'; g.userData.noFreeze = true;
    function sb(w, h, d, x, y, z, mat, cast) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (cast) m.castShadow = true; g.add(m); return m; }
    var white = new THREE.MeshStandardMaterial({ color: 0xf4f7f9, roughness: 0.62 });
    var green = new THREE.MeshStandardMaterial({ color: 0x2e8f68, roughness: 0.55 });
    var glass = XF.world.glass.mat('pane');
    var dark = new THREE.MeshStandardMaterial({ color: 0x23282d, roughness: 0.78 });
    var seatM = new THREE.MeshStandardMaterial({ color: 0x3f9e77, roughness: 0.6 });
    var steel = new THREE.MeshStandardMaterial({ color: 0xcbd6dd, roughness: 0.32, metalness: 0.78 });
    sb(2.9, 0.2, 10.4, 0, 0.66, 0, dark, true);
    sb(2.84, 0.05, 10.3, 0, 0.79, 0, new THREE.MeshStandardMaterial({ color: 0x4c5860, roughness: 0.8 }));
    sb(2.9, 0.24, 10.4, 0, 3.42, 0, white, true);
    [-1, 1].forEach(function (sx) {
      sb(0.09, 1.0, 10.4, sx * 1.42, 1.3, 0, green, true);
      sb(0.1, 0.14, 10.4, sx * 1.42, 1.86, 0, white);
      sb(0.09, 0.46, 10.4, sx * 1.42, 3.14, 0, white);
      for (var z = -5.0; z <= 5.05; z += 1.66) sb(0.11, 1.2, 0.13, sx * 1.42, 2.36, z, white);
      sb(0.024, 1.18, 9.9, sx * 1.42, 2.36, 0, glass);
    });
    sb(2.72, 1.2, 0.03, 0, 2.36, 5.17, glass); sb(2.72, 1.2, 0.03, 0, 2.36, -5.17, glass);
    sb(2.9, 0.6, 0.15, 0, 1.04, 5.16, green, true); sb(2.9, 0.6, 0.15, 0, 1.04, -5.16, green, true);
    // 车尾双开门（上车门）
    [-0.72, 0.72].forEach(function (dx) { sb(0.08, 2.4, 0.1, dx, 2.0, -5.18, green); });
    sb(1.56, 0.09, 0.1, 0, 3.2, -5.18, green);
    // 座椅
    SEATS.forEach(function (s) {
      sb(0.72, 0.11, 0.58, s.x, 1.06, s.z, seatM);
      sb(0.72, 0.56, 0.09, s.x, 1.42, s.z - 0.29, seatM);
    });
    sb(0.05, 0.05, 9.2, 0, 3.08, -0.4, steel);
    // 车轮
    [-3.5, 3.3].forEach(function (wz) { [-1.48, 1.48].forEach(function (wx) {
      var wm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.24, 14), dark);
      wm.rotation.z = Math.PI / 2; wm.position.set(wx, 0.5, wz); g.add(wm);
    }); });
    // 线路牌
    var tex = XF.world.mats.textTexture('B1 滨海环线', { w: 384, h: 96, bg: '#14563f', fg: '#ffe9b8', size: 42 });
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    pl.position.set(0, 3.22, 5.25); g.add(pl);
    return g;
  }

  // ---------------- 报时大屏 ----------------
  function makeEtaScreen() {
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    var tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.userData = { cv: cv, tex: tex };
    return m;
  }
  function drawEta(screen, bus) {
    var cv = screen.userData.cv, ctx = cv.getContext('2d'), tex = screen.userData.tex;
    var eta, dest = '—';
    if (bus) {
      var st = screen.userData.stop;
      var d = (st.s - bus.s + loopLen) % loopLen;
      if (bus.atStop === st.si && bus.wait > 0) { eta = 0; dest = '正在进站'; }
      else {
        eta = Math.max(1, Math.ceil(d / SPEED + (bus.wait > 0 ? bus.wait : 0)));
        var nxt = null, bd = 1e18;
        for (var i = 0; i < STOPS.length; i++) { var dn = (STOPS[i].s - bus.s + loopLen) % loopLen; if (dn > 3 && dn < bd) { bd = dn; nxt = STOPS[i]; } }
        dest = '下一站 ' + (nxt ? nxt.name : '—');
      }
    } else { eta = 999; }
    ctx.fillStyle = '#06131c'; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#1e4a60'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 506, 122);
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 64px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(eta === 0 ? '进站' : eta + ' 秒', 26, 86);
    ctx.fillStyle = '#bfe6f7'; ctx.font = '38px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(dest, 492, 80);
    tex.needsUpdate = true;
  }

  // ---------------- 构建 ----------------
  function groundY(x, z) { try { return XF.world.city.groundHeight(x, z); } catch (e) { return 0.14; } }
  B.init = function () {
    if (B._inited) return;
    routeInit();
    var sc = XF.engine.scene;
    // 车辆 ×2（错峰发车）
    for (var i = 0; i < 2; i++) {
      var m = makeBusMesh(); sc.add(m);
      var rec = { obj: m, s: STOPS[[0, 3][i]].s, wait: [4, 7][i], atStop: [0, 3][i], route: null };
      rec.route = { id: 'fd_b1_' + i, kind: 'bus', cabin: m, bw: 1.02, bl: 4.55, floorY: 0.84, seats: SEATS, name: 'B1 滨海环线', bus: rec };
      B.buses.push(rec);
      m.position.set(STOPS[[0, 3][i]].x, groundY(STOPS[[0, 3][i]].x, STOPS[[0, 3][i]].z) + 0.1, STOPS[[0, 3][i]].z);
    }
    // 站台 + 报时屏 + 交互
    STOPS.forEach(function (st, si) {
      // R101：站台搬到人行道（platX/platZ），车道中心只留车停靠位置；朝向按 sideDir 让开
      var px = st.platX !== undefined ? st.platX : st.x, pz = st.platZ !== undefined ? st.platZ : st.z;
      var sd = st.sideDir || { x: 0, z: 1, horiz: true };
      var gy = groundY(px, pz);
      // 站台长轴沿路走：水平路段沿 x，竖直路段沿 z
      var rx = sd.horiz ? 1 : 0, rz = sd.horiz ? 0 : 1;   // 沿路方向
      var fxx = sd.x, fzz = sd.z;                          // 面向车道方向
      function box(cx, cy, cz, w, h, d, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(cx, cy, cz); m.castShadow = h > 0.3; m.receiveShadow = true; sc.add(m); return m; }
      function P(along, out) { return [px + rx * along + fxx * out, pz + rz * along + fzz * out]; }
      var white = new THREE.MeshStandardMaterial({ color: 0xf2f6f8, roughness: 0.7 });
      var green = new THREE.MeshStandardMaterial({ color: 0x2e8f68, roughness: 0.6 });
      var steel = new THREE.MeshStandardMaterial({ color: 0xb8c4cc, roughness: 0.35, metalness: 0.75 });
      var c0 = P(0, 0);
      // 雨棚（长 4.6 沿路 × 深 1.9 朝路）
      var roof = box(c0[0], gy + 2.7, c0[1], 4.6, 0.12, 1.9, white);
      if (!sd.horiz) roof.rotation.y = Math.PI / 2;
      var roof2 = box(c0[0], gy + 2.84, c0[1], 4.8, 0.07, 2.1, green);
      if (!sd.horiz) roof2.rotation.y = Math.PI / 2;
      [-2.1, 2.1].forEach(function (o) {
        var c1 = P(o, 0.75), c2 = P(o, -0.75);
        box(c1[0], gy + 1.35, c1[1], 0.1, 2.7, 0.1, steel); box(c2[0], gy + 1.35, c2[1], 0.1, 2.7, 0.1, steel);
      });
      // 长椅靠里侧（离车道远的一侧）
      var cb = P(0, -0.4);
      var bench = box(cb[0], gy + 0.44, cb[1], 3.2, 0.09, 0.45, new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.7 }));
      if (!sd.horiz) bench.rotation.y = Math.PI / 2;
      [-1.4, 1.4].forEach(function (o) { var c = P(o, -0.4); box(c[0], gy + 0.22, c[1], 0.09, 0.44, 0.42, steel); });
      var sign = function (txt, w, h, along, out, y, opts, faceYaw) {
        var t = XF.world.mats.textTexture(txt, opts || { w: 512, h: 96, bg: '#14563f', fg: '#ffe9b8', size: 44 });
        var mm = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
        var c = P(along, out);
        mm.position.set(c[0], y, c[1]); mm.rotation.y = faceYaw || 0; sc.add(mm); return mm;
      };
      // 牌面正对车道：水平路段朝 ±z（用 sideDir 反向），竖直路段转 90°
      var yawRoad = sd.horiz ? (sd.z > 0 ? 0 : Math.PI) : (sd.x > 0 ? Math.PI / 2 : -Math.PI / 2);
      sign(st.name + ' · B1', 2.6, 0.5, 2.45, 1.1, gy + 2.1, null, yawRoad);
      sign('B1 滨海环线 · 栖霞社区 ↔ 学城南', 4.2, 0.56, 0, 1.05, gy + 2.1, { size: 36, bg: '#0f3f56', fg: '#dff6ff' }, yawRoad);
      var cs = P(0, 1.02);
      var scr = makeEtaScreen(); scr.position.set(cs[0], gy + 1.62, cs[1]); scr.userData.stop = st; scr.rotation.y = yawRoad; sc.add(scr);
      st.screen = scr; st.si = si;
      st.gy = gy;
      B.stops.push(st);
      if (XF.game && XF.game.registerInteractable) {
        XF.game.registerInteractable({
          id: 'fd_bus_' + si, x: px, z: pz, r: 5.4, label: 'B1 滨海环线 · ' + st.name,
          action: function () { B.board(st); }
        });
      }
    });
    B._inited = true;
  };

  // ---------------- 乘坐 ----------------
  B.board = function (st) {
    var P = XF.player; if (!P || P.riding) return;
    var bus = null;
    for (var i = 0; i < B.buses.length; i++) { var b = B.buses[i]; if (b.wait > 0 && b.atStop === st.si) { bus = b; break; } }
    if (bus) {
      P.riding = { route: bus.route, lx: 0, lz: 2.0, ly: 0.84, seated: null };
      P.vx = P.vz = P.vy = 0; P.onGround = true;
      if (XF.ui.hud) XF.ui.hud.toast('🚌 已上「B1 滨海环线」· 车厢里走动，靠近座位按 E 坐，到站走到车尾门按 E 下车');
      if (XF.game && XF.game.rideNotify) XF.game.rideNotify('已上 B1 滨海环线', '车厢内可自由走动挑座，到站后走到车尾门按 E 下车', { target: 'bus_b1' });
      if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
      if (bus.wait < 1.5) bus.wait = 1.5;
    } else {
      var eta = 1e9;
      for (var j = 0; j < B.buses.length; j++) {
        var b2 = B.buses[j], d = (st.s - b2.s + loopLen) % loopLen;
        var tt = d / SPEED + (b2.wait > 0 ? b2.wait : 0);
        if (tt < eta) eta = tt;
      }
      if (XF.ui.hud) XF.ui.hud.toast('🚌 B1 滨海环线 · 最近一班约 ' + Math.max(1, Math.ceil(eta)) + ' 秒后进站（看站台报时屏）');
    }
  };
  function alight(bus) {
    var P = XF.player, st = STOPS[bus.atStop]; if (!st) return;
    P.riding = null; P.camSnap = true;
    // R101：下车落在站台上（人行道一侧），不再落在车道中间
    var px = st.platX !== undefined ? st.platX : st.x + 2.2, pz = st.platZ !== undefined ? st.platZ : st.z + 2.4;
    P.teleport(px, groundY(px, pz) + 0.12, pz, Math.PI, true);
    if (XF.ui.hud) XF.ui.hud.toast('“' + st.name + '”到了');
    if (XF.game && XF.game.rideNotify) XF.game.rideNotify('B1 滨海环线 · 到站', '“' + st.name + '”到了，走到车尾门按 E 下车', { target: 'bus_b1' });
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
  }

  // ---------------- 每帧 ----------------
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
      if (b.wait > 0) {
        b.wait -= dt;
        if (b.wait <= 0) { b.wait = 0; b.atStop = -1; }
      } else {
        var ds = SPEED * dt, prev = b.s;
        b.s = (b.s + ds) % loopLen;
        if (b.atStop < 0) {
          for (var k = 0; k < STOPS.length; k++) {
            var dStop = (STOPS[k].s - prev + loopLen) % loopLen;
            if (dStop > 0.0005 && dStop <= ds + 0.02) { b.atStop = k; b.wait = DWELL; b.s = STOPS[k].s; break; }
          }
        }
      }
      var pt = pointAt(b.s);
      b.obj.position.set(pt.x, groundY(pt.x, pt.z) + 0.1, pt.z);
      b.obj.rotation.y = Math.atan2(pt.dx, pt.dz);
      // 玩家在车上
      var rd = P.riding && P.riding.route === b.route ? P.riding : null;
      // R75：公交从身边驶过声
      if (!rd && b.wait <= 0 && XF.audio && XF.audio.ready) {
        var pdB = Math.hypot(pt.x - P.x, pt.z - P.z);
        if (pdB < 16 && !b._near && B._passCd <= 0) { try { XF.audio.sfx('busPass'); } catch (e) { } B._passCd = 9; }
        b._near = pdB < 24;
      } else if (rd) b._near = true;
      if (rd) {
        if (b.atStop >= 0 && b.wait > 0) {
          var near = T ? T.nearDoor(rd) : rd.lz < -4.1;
          prom = '已到站 <b>' + STOPS[b.atStop].name + '</b> · ' + '<span class="k">E</span>' + (near || rd.seated ? '下车' : '走到车尾门边下车') + ' · <span class="k">E</span>坐/起身';
          if (pressE && T) {
            if (rd.seated) { T.toggleSeat(rd); }
            else if (near) { alight(b); }
            pressE = false;
          }
        } else if (b.atStop < 0) {
          var nxt = null, bd2 = 1e18;
          for (var n = 0; n < STOPS.length; n++) { var dn = (STOPS[n].s - b.s + loopLen) % loopLen; if (dn > 3 && dn < bd2) { bd2 = dn; nxt = STOPS[n]; } }
          if (nxt) prom = '下一站 <b>' + nxt.name + '</b> · 约 ' + Math.max(1, Math.ceil(bd2 / SPEED)) + ' 秒 · <span class="k">E</span>坐/起身';
          if (pressE && T) {
            if (rd.seated) { T.toggleSeat(rd); }
            else if (Math.min.apply(null, SEATS.map(function (s) { return Math.hypot(rd.lx - s.x, rd.lz - s.z); })) < 0.46) { T.toggleSeat(rd); }
            pressE = false;
          }
        }
      }
    }
    if (prom && T) T._extPrompt = prom;
    // 报时屏每 0.5s 刷一次
    B._etaT -= dt;
    if (B._etaT <= 0) {
      B._etaT = 0.5;
      B.stops.forEach(function (st) {
        var bus = null, bd3 = 1e18;
        for (var j = 0; j < B.buses.length; j++) {
          var b3 = B.buses[j], d = (st.s - b3.s + loopLen) % loopLen;
          if (d < bd3) { bd3 = d; bus = b3; }
        }
        drawEta(st.screen, bus);
      });
    }
  };
})();
