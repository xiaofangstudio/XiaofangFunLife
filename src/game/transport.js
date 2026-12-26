/* 小方趣生活 · R31 真实交通工具系统 v1
 * 缆车：真实吊厢沿下垂钢索往返运行；进站停车开门等候；玩家在站台按 E 上车；
 * 车厢里可用 WASD 自由走动、靠近座位按 E 落座/起身；到站停稳后走到车尾门边按 E 下车。
 * 不是过场动画、不是按 E 传送——车一直在自己跑，要等它进站。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var T = { routes: {}, promptEl: null, riding: false };
  XF.transport = T;
  var PI = Math.PI;
  var HANG = 3.35;                       // 吊厢地板 → 钢索吊点
  var CAB_W = 1.9, CAB_L = 2.15, CAB_H = 2.3;
  var WALK_HW = 0.78, WALK_HL = 0.82;
  var SEATS = [
    { x: -0.52, z: -0.42, y: -0.17, yaw: PI / 2 },
    { x: -0.52, z: 0.18, y: -0.17, yaw: PI / 2 },
    { x: 0.52, z: -0.42, y: -0.17, yaw: -PI / 2 },
    { x: 0.52, z: 0.18, y: -0.17, yaw: -PI / 2 }
  ];
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function ease(u) { u = clamp(u, 0, 1); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  function toast(t) { try { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(t); } catch (e) { } }
  function sfx(n) { try { if (XF.audio && XF.audio.ready && XF.audio.sfx) XF.audio.sfx(n); } catch (e) { } }
  function scene() { return XF.engine && XF.engine.scene; }

  // ---------------- 提示条 UI ----------------
  function ensurePrompt() {
    if (T.promptEl) return T.promptEl;
    if (!document.getElementById('tr_prompt_css')) {
      var st = document.createElement('style'); st.id = 'tr_prompt_css';
      st.textContent = '#tr_prompt{position:fixed;left:50%;bottom:148px;transform:translateX(-50%);z-index:58;pointer-events:none;' +
        'background:rgba(11,30,44,.86);color:#eaf8ff;border:1px solid rgba(120,210,255,.42);border-radius:999px;' +
        'padding:9px 20px;font:600 14px/1.35 "Microsoft YaHei",system-ui,sans-serif;letter-spacing:.4px;display:none;' +
        'box-shadow:0 8px 24px rgba(0,20,35,.35);max-width:88vw;text-align:center;white-space:nowrap;}' +
        '#tr_prompt b{color:#7fe3ff;font-weight:800;}' +
        '#tr_prompt .k{display:inline-block;min-width:20px;padding:1px 7px;margin:0 3px;border-radius:6px;background:#eaf8ff;color:#0d2636;font-weight:800;font-size:12px;}';
      (document.head || document.documentElement).appendChild(st);
    }
    var d = document.createElement('div'); d.id = 'tr_prompt'; d.style.display = 'none';
    (document.getElementById('ui') || document.body).appendChild(d);
    T.promptEl = d; return d;
  }
  function showPrompt(html) {
    var el = ensurePrompt();
    if (!html) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
    if (T._lastHtml !== html) { el.innerHTML = html; T._lastHtml = html; }
    if (el.style.display !== 'block') el.style.display = 'block';
  }
  function key(k) { return '<span class="k">' + k + '</span>'; }

  // ---------------- 吊厢模型（全透玻璃 + 白顶 + 天蓝饰条 + 4 座） ----------------
  function buildGondola(accent) {
    var g = new THREE.Group();
    function std(c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.55 : r, metalness: m || 0.1 }); }
    var frameM = std(0x24343f, 0.42, 0.55);
    var whiteM = std(0xf3f7fa, 0.5, 0.15);
    var accentM = new THREE.MeshStandardMaterial({ color: accent || 0x2bb7e6, roughness: 0.35, metalness: 0.3, emissive: accent || 0x2bb7e6, emissiveIntensity: 0.22 });
    var floorM = std(0x33424c, 0.72, 0.2);
    var seatM = std(0x2f6f93, 0.68, 0.05);
    var seatHiM = std(0x3d84ab, 0.62, 0.05);
    var glassM = new THREE.MeshStandardMaterial({ color: 0xaee4ff, roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
    var lightM = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
    var metalM = std(0x9aaab4, 0.3, 0.85);
    function add(geo, mat, x, y, z, cast) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (cast) m.castShadow = true; g.add(m); return m; }
    var B = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };
    // 地板 / 顶棚
    add(B(CAB_W, 0.12, CAB_L), floorM, 0, -0.06, 0, true);
    add(B(CAB_W - 0.34, 0.025, 0.95), accentM, 0, 0.013, 0.05);
    add(B(CAB_W, 0.1, CAB_L), whiteM, 0, CAB_H + 0.05, 0, true);
    add(B(CAB_W + 0.05, 0.07, CAB_L + 0.05), accentM, 0, CAB_H + 0.125, 0);
    add(B(CAB_W - 0.52, 0.03, 0.46), lightM, 0, CAB_H - 0.02, 0.05);
    // 立柱 + 上下横梁
    var px = CAB_W / 2 - 0.045, pz = CAB_L / 2 - 0.045;
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) {
      add(B(0.09, CAB_H, 0.09), frameM, sx * px, CAB_H / 2, sz * pz, true);
    }); });
    [-1, 1].forEach(function (sz) { add(B(CAB_W, 0.085, 0.085), frameM, 0, 0.055, sz * pz); add(B(CAB_W, 0.085, 0.085), frameM, 0, CAB_H - 0.055, sz * pz); });
    [-1, 1].forEach(function (sx) { add(B(0.085, 0.085, CAB_L), frameM, sx * px, 0.055, 0); add(B(0.085, 0.085, CAB_L), frameM, sx * px, CAB_H - 0.055, 0); });
    // 玻璃围挡（前后左右）
    var gh = CAB_H - 0.34, gy = CAB_H / 2 + 0.02;
    add(B(CAB_W - 0.2, gh, 0.03), glassM, 0, gy, pz);
    add(B(CAB_W - 0.2, gh, 0.03), glassM, 0, gy, -pz);
    add(B(0.03, gh, CAB_L - 0.2), glassM, px, gy, 0);
    add(B(0.03, gh, CAB_L - 0.2), glassM, -px, gy, 0);
    // 车门（车尾 z=-pz）：两道天蓝门框 + 门缝
    add(B(0.05, gh, 0.05), accentM, -0.36, gy, -pz - 0.01);
    add(B(0.05, gh, 0.05), accentM, 0.36, gy, -pz - 0.01);
    add(B(0.46, gh, 0.03), glassM, 0, gy, -pz - 0.015);
    // 座椅 ×4（两侧长凳，面对面）
    SEATS.forEach(function (s) {
      var sx = s.x < 0 ? -1 : 1;
      add(B(0.44, 0.1, 0.58), seatM, s.x, 0.4, s.z, true);
      add(B(0.46, 0.1, 0.58), seatHiM, s.x, 0.47, s.z);
      add(B(0.46, 0.46, 0.08), seatM, s.x + sx * 0.2, 0.7, s.z, true);
      add(B(0.08, 0.34, 0.42), frameM, s.x, 0.2, s.z);
    });
    // 中央扶手杆
    add(new THREE.CylinderGeometry(0.025, 0.025, CAB_H - 0.3, 8), metalM, 0, CAB_H / 2 + 0.1, 0.22);
    // 吊臂 + 索夹 + 滑轮
    var armH = HANG - CAB_H - 0.1;
    add(B(0.15, armH, 0.15), frameM, 0, CAB_H + 0.1 + armH / 2, 0, true);
    add(B(0.16, 0.16, 0.5), frameM, 0, CAB_H + 0.22, 0);
    add(B(0.54, 0.16, 0.34), metalM, 0, HANG, 0);
    var wh = new THREE.CylinderGeometry(0.15, 0.15, 0.08, 14); wh.rotateZ(PI / 2);
    add(wh, metalM, -0.2, HANG + 0.02, 0); add(wh, metalM, 0.2, HANG + 0.02, 0);
    // 侧面小铭牌
    var pl = add(B(0.02, 0.22, 0.9), accentM, px + 0.055, 1.86, 0);
    // 车头小灯（夜里能看见吊厢）
    var lampM = new THREE.MeshBasicMaterial({ color: 0xfff1c4 });
    add(B(0.36, 0.07, 0.05), lampM, 0, CAB_H - 0.16, pz + 0.02);
    return g;
  }

  // ---------------- 路线 ----------------
  function cat(r, ai, bi, e) {
    var a = ai === 0 ? r.A : r.B, b = bi === 0 ? r.A : r.B;
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - Math.sin(PI * clamp(e, 0, 1)) * r.sag, z: a.z + (b.z - a.z) * e };
  }
  function parseTitle(title) {
    var t = String(title || '🚡 缆车').replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '');
    var parts = t.split('→');
    var head = (parts[0] || '缆车').trim(), tail = (parts[1] || '终点').trim();
    var hi = head.split('·');
    var line = (hi.length > 1 ? hi[0] : head).trim();
    var aName = (hi.length > 1 ? hi[hi.length - 1] : head).trim();
    return { line: line, a: aName, b: tail };
  }
  function buildCableRoute(id, o) {
    var sc = scene(), P = XF.player, E = XF.engine;
    var from = o.from, to = o.to;
    var nm = parseTitle(o.title);
    var dur = Math.max(6.0, (o.dur || 6.5) * 1.15);
    var r = {
      id: id, kind: 'cable', name: nm.line || '缆车', nameA: nm.a, nameB: nm.b,
      A: { x: from.x, y: from.y, z: from.z, name: nm.a, wx: P.x, wy: P.y, wz: P.z },
      B: { x: to.x, y: to.y, z: to.z, name: nm.b, wx: to.x, wy: to.y, wz: to.z },
      sag: o.sag || 10, dur: dur, dwellDur: 4.2,
      state: 'dwell', at: 0, dir: 1, dwellT: 2.0, moveT: 0, waitT: 0, t: Math.random() * 6,
      onEnd: o.onEnd || null, flag: o.flag || null, msg: o.msg || null,
      outA: { x: P.x, y: P.y, z: P.z, ry: P.yaw },
      cabinM: [], t0: performance.now()
    };
    // 吊厢
    var cab = buildGondola(o.accent || 0x2bb7e6);
    sc.add(cab); r.cabin = cab;
    // 钢索（带下垂）
    var pts = [];
    for (var i = 0; i <= 16; i++) { var p = cat(r, 0, 1, i / 16); pts.push(new THREE.Vector3(p.x, p.y, p.z)); }
    var curve = new THREE.CatmullRomCurve3(pts);
    var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.05, 6, false), new THREE.MeshStandardMaterial({ color: 0x2a3a44, roughness: 0.4, metalness: 0.7 }));
    sc.add(tube); r.cable = tube;
    r.yaw = Math.atan2(to.x - from.x, to.z - from.z);
    placeCabin(r, 0);
    T.routes[id] = r;
    return r;
  }
  function placeCabin(r, dt) {
    var cab = r.cabin; if (!cab) return;
    if (r.kind === 'vac') { placeVac(r); return; }
    if (r.kind === 'boat') { placeBoat(r); return; }
    if (r.kind === 'plane') { placePlane(r); return; }
    var sway = Math.sin(r.t * 1.7) * 0.022, bob = Math.sin(r.t * 2.3) * 0.035;
    if (r.state === 'dwell') {
      var a = r.at === 0 ? r.A : r.B;
      cab.position.set(a.x, a.y - HANG + bob * 0.25, a.z);
      cab.rotation.set(Math.sin(r.t * 1.3) * 0.008, r.yaw, sway * 0.6);
    } else {
      var e = ease(r.moveT / r.dur);
      var g = cat(r, r.at, 1 - r.at, e);
      var g2 = cat(r, r.at, 1 - r.at, Math.min(1, e + 0.02));
      var g0 = cat(r, r.at, 1 - r.at, Math.max(0, e - 0.02));
      var tx = g2.x - g0.x, tz = g2.z - g0.z;
      if (Math.abs(tx) + Math.abs(tz) > 1e-5) r.yaw = Math.atan2(tx, tz);
      cab.position.set(g.x, g.y - HANG + bob, g.z);
      cab.rotation.set(Math.sin(r.t * 2.1) * 0.012, r.yaw, sway + Math.sin(r.t * 3.1) * 0.01);
    }
  }
  // 玩家是否在某个站
  function stopDist(r, idx, P) {
    if (idx === 0) return Math.hypot(P.x - r.A.wx, P.z - r.A.wz);
    return Math.hypot(P.x - r.B.wx, P.z - r.B.wz);
  }
  function atStop(r, idx, P) {
    if (r.kind === 'plane') {
      var pw = idx === 0 ? r.A : r.B;
      return Math.hypot(P.x - pw.wx, P.z - pw.wz) < 30 && Math.abs(P.y - pw.wy) < 9;
    }
    if (r.kind === 'boat') {
      var sxw = idx === 0 ? r.A.wx : r.B.wx, szw = idx === 0 ? r.A.wz : r.B.wz;
      return Math.hypot(P.x - sxw, P.z - szw) < (r.waitR ? r.waitR[idx] : 12);
    }
    if (r.kind === 'vac') {
      var wy = idx === 0 ? r.A.wy : r.B.wy;
      if (Math.abs(P.y - wy) > 2.5) return false;
      var tr = XF.world && XF.world.transit;
      if (idx === 0) {
        var sd0 = tr && tr.vacSd0;
        if (sd0 && sd0.l2w) {
          var ang = sd0.ang || 0, ca = Math.cos(ang), sa = Math.sin(ang);
          var dx0 = P.x - r.A.wx, dz0 = P.z - r.A.wz;
          var lx0 = dx0 * ca - dz0 * sa, lz0 = dx0 * sa + dz0 * ca;
          var onPlat = Math.abs(lx0) < 6.6 || (lx0 > 3.8 && lx0 < 9.6 && lz0 > -6.7 && lz0 < -3.4);
          return onPlat && Math.abs(lz0) < 48.2;
        }
        return stopDist(r, 0, P) < 10;
      }
      var S = tr && tr.SKY;
      if (S) { var sxv = P.x - S.x, szv = P.z - S.z; return sxv > 46 && sxv < 120 && szv > 32.8 && szv < 38.6; }
      return stopDist(r, 1, P) < 17;
    }
    if (idx === 0) return stopDist(r, 0, P) < 10 && Math.abs(P.y - r.A.wy) < 14;
    return stopDist(r, 1, P) < 17 && Math.abs(P.y - r.B.y) < 46;
  }
  function nearestStop(r, P) {
    if (atStop(r, 0, P)) return 0;
    if (atStop(r, 1, P)) return 1;
    return -1;
  }
  function etaTo(r, idx) {
    if (idx < 0) return 0;
    if (r.state === 'dwell') {
      var other = 1 - r.at;
      if (idx === r.at) return 0;
      if (idx === other) return Math.max(0, r.dwellT) + r.dur;
      return Math.max(0, r.dwellT) + r.dur + r.dwellDur + r.dur;
    }
    var target = r.dir > 0 ? 1 : 0;
    var rem = (1 - clamp(r.moveT / r.dur, 0, 1)) * r.dur;
    if (idx === target) return rem;
    return rem + r.dwellDur + r.dur;
  }

  // 开场教程期间禁止上真实信风号（真空管道线），否则会把第一章教程顶掉
  function prologueActive() { return !!(XF.game && XF.game.prologue && XF.game.prologue.active); }

  // ---------------- 上下车 / 座位 ----------------
  T.board = function (r) {
    var P = XF.player; if (!P || P.riding) return false;
    if (r.kind === 'vac' && prologueActive()) return false;
    if (P.hidden || (P.inputLocked && !P.riding)) return false;
    var Ir = XF.world && XF.world.interiors, cab = r.cabin;
    if (Ir && Ir.current) Ir.exitTo(cab.position.x, cab.position.z, cab.position.y + 0.05, r.yaw + PI);
    P.riding = { route: r, lx: 0, lz: 0.06, ly: (r.floorY || 0.02), seated: null };
    P.vx = P.vz = P.vy = 0; P.onGround = true; P.hidden = false;
    if (P.actor) { P.actor.group.visible = true; }
    sfx('door');
    toast((r.kind === 'boat' ? '⛴ 已上「' : (r.kind === 'vac' ? '🚄 已上「' : (r.kind === 'plane' ? '✈ 已登机「' : '🚡 已上「'))) + r.name + '」· 用 WASD 在' + (r.kind === 'boat' ? '甲板' : (r.kind === 'plane' ? '客舱' : '车厢')) + '里走动，靠近座位按 E 坐');
    if (XF.game && XF.game.rideNotify) XF.game.rideNotify('已上车 · ' + r.name, '开往 ' + (r.at === 0 ? r.nameB : r.nameA) + '，到站停稳后走到车门按 E 下车', { app: 'taxi', icon: '🚝' });
    return true;
  };
  T.alight = function (r) {
    var P = XF.player; if (!P || !P.riding) return;
    var stop = r.at;
    if (r.kind === 'vac') P.vacTicket = false;   // R58：信风号车票单程有效，出站作废需重新买票
    if (XF.world.transit) XF.world.transit._lastAlightT = performance.now();   // R34：防同帧再上车
    P.riding = null; P.vx = P.vz = P.vy = 0;
    if (r.arrive && r.arrive[stop]) {
      try { r.arrive[stop](); } catch (e) { console.error('[transport] arrive', e); }
      if (r.msgStop && r.msgStop[stop]) { toast(r.msgStop[stop]); if (XF.game && XF.game.rideNotify) XF.game.rideNotify(r.name + ' · 到站提醒', r.msgStop[stop], { app: 'taxi', icon: '🚝' }); }
      P.camSnap = true; sfx('door'); return;
    }
    if (stop === 1) {
      if (r.onEnd) { try { r.onEnd(); } catch (e) { console.error('[transport] onEnd', e); } }
      else { P.teleport(r.B.x, (XF.world.terrain && XF.world.terrain.heightAt ? XF.world.terrain.heightAt(r.B.x, r.B.z) : 0) + 0.1, r.B.z, r.yaw, true); }
      if (r.flag) { try { if (XF.game && XF.game.setFlag) XF.game.setFlag(r.flag, true); } catch (e2) { } }
      if (r.msg) toast(r.msg);
    } else {
      var o = r.outA; P.teleport(o.x, o.y, o.z, o.ry, true);
      toast('回到「' + r.nameA + '」');
    }
    P.camSnap = true; sfx('door');
  };
  function nearDoor(rd) {
    var r = rd.route;
    // R34：真空管道列车——门区表（每站一组 {lz, side}），站在任一亮灯车门旁即可下车
    if (r.doorZones) {
      var zs = r.doorZones[r.at]; if (!zs) return false;
      for (var i = 0; i < zs.length; i++) {
        var dz = zs[i];
        if (Math.abs(rd.lz - dz.lz) < 0.95 && (dz.side === undefined || rd.lx * dz.side > (r.bw || WALK_HW) - 0.55)) return true;
      }
      return false;
    }
    return rd.lz < -((r.bl || WALK_HL) - 0.42);
  }
  function toggleSeat(rd) {
    var P = XF.player;
    var seats = rd.route.seats || SEATS, bl = rd.route.bl || WALK_HL;
    if (rd.seated) {
      rd.seated = null; rd.ly = (rd.route && rd.route.floorY) || 0.02; rd.lz = clamp(rd.lz + 0.52, -bl, bl);
      sfx('ui'); return;
    }
    var best = null, bd = 0.42;
    for (var i = 0; i < seats.length; i++) {
      var s = seats[i], d = Math.hypot(rd.lx - s.x, rd.lz - s.z);
      if (d < bd) { bd = d; best = s; }
    }
    if (best) {
      rd.seated = best; rd.lx = best.x; rd.lz = best.z; rd.ly = best.y; sfx('ui');
      if (P.actor) P.actor.squash = 0.4;
    }
  }

  // ---------------- 每帧：车自己跑 + 玩家在车厢里 ----------------
  T.update = function (dt) {
    var P = XF.player, I = XF.input;
    if (!P) return;
    if (dt > 0.08) dt = 0.08;
    var pressE = !!(I && I.keyWas && I.keyWas('KeyE') && !P.inputLocked && !P.hidden && !(XF.ui && XF.ui.dialogue && XF.ui.dialogue.active));
    var prompt = T._extPrompt || ''; T._extPrompt = '';
    var ridingRoute = P.riding && P.riding.route ? P.riding.route : null;

    for (var id in T.routes) {
      var r = T.routes[id];
      r.t += dt;
      if (r.state === 'dwell') {
        var waitHere = !P.riding && atStop(r, r.at, P);
        r.dwellT -= dt;
        if (waitHere) {
          r.waitT += dt;
          // R76：原来把 dwellT 钉在 1.2（<2.2 关门阈值）→ 玩家在站台等车时门是关的，永远上不了车（列车也就"不会到站"）
          // 现在等车时 dwellT 下限 6.0，门保持开启；等超过 14s 才开始关门发车（留足上车时间）
          if (r.dwellT < 6.0) r.dwellT = 6.0;
          if (r.waitT > 14) r.dwellT -= dt;
        } else { r.waitT = 0; }
        if (r.dwellT <= 0) { r.state = 'move'; r.dir = r.at === 0 ? 1 : -1; r.moveT = 0; r.waitT = 0; sfx('chime'); }
      } else {
        r.moveT += dt;
        if (r.moveT >= r.dur) {
          r.moveT = r.dur; r.at = 1 - r.at; r.state = 'dwell'; r.dwellT = r.dwellDur; r.waitT = 0;
          r.moveT = 0;
        }
      }
      placeCabin(r, dt);

      // —— 提示 + E 交互 ——
      if (!prompt && !(prologueActive() && r.kind === 'vac')) {
        if (P.riding && P.riding.route === r) {
          if (r.state === 'dwell') {
            if (nearDoor(P.riding) || P.riding.seated) {
              prompt = '已到站 <b>' + (r.at === 0 ? r.nameA : r.nameB) + '</b> · ' + key('E') + '下车' + (P.riding.seated ? '（先起身再下车）' : '');
            } else {
              prompt = '已到站 <b>' + (r.at === 0 ? r.nameA : r.nameB) + '</b> · 走到车尾门边 ' + key('E') + '下车 · ' + key('E') + '坐/起身';
            }
          } else {
            var dest = r.at === 0 ? r.nameB : r.nameA;
            prompt = '前往 <b>' + dest + '</b> · 约 ' + Math.max(1, Math.ceil((1 - clamp(r.moveT / r.dur, 0, 1)) * r.dur)) + ' 秒 · WASD 走动 · ' + key('E') + '坐/起身';
          }
        } else if (!P.riding) {
          var si = nearestStop(r, P);
          if (si >= 0) {
            if (r.state === 'dwell' && r.at === si) {
              if (r.kind === 'vac' && !P.vacTicket) prompt = '🚄 <b>' + r.name + '</b> 已进站 · 需先在站台「自助售票机」购票（20 方币）再上车';
              else prompt = (r.kind === 'boat' ? '⛴ ' : (r.kind === 'vac' ? '🚄 ' : (r.kind === 'plane' ? '✈ ' : '🚡 '))) + '<b>' + r.name + '</b> 已进站 · ' + key('E') + '上车（开往 ' + (si === 0 ? r.nameB : r.nameA) + (r.kind === 'vac' ? ' · 已持票' : '') + '）';
            } else {
              prompt = (r.kind === 'boat' ? '⛴ ' : (r.kind === 'vac' ? '🚄 ' : (r.kind === 'plane' ? '✈ ' : '🚡 '))) + '<b>' + r.name + '</b> 运行中 · 约 ' + Math.max(1, Math.ceil(etaTo(r, si))) + ' 秒后进站';
            }
          }
        }
      }
      // E 键（教程期间真实信风号不可上下车）
      if (pressE && !(prologueActive() && r.kind === 'vac')) {
        if (P.riding && P.riding.route === r) {
          var rd = P.riding;
          if (r.state === 'dwell' && (nearDoor(rd) || rd.seated)) {
            if (rd.seated) { toggleSeat(rd); } else { T.alight(r); pressE = false; prompt = ''; }
          } else if (rd.seated || !nearDoor(rd)) {
            var sSeats = r.seats || SEATS;
            if (rd.seated || Math.min.apply(null, sSeats.map(function (s) { return Math.hypot(rd.lx - s.x, rd.lz - s.z); })) < 0.42) toggleSeat(rd);
          }
          pressE = false;
        } else if (!P.riding && r.state === 'dwell' && atStop(r, r.at, P)) {
          if (r.kind !== 'vac' || P.vacTicket) { if (T.board(r)) { pressE = false; prompt = ''; } }
        }
      }
    }
    showPrompt(prompt);

    // R85：信风号车票“出站作废”——离开两端的付费站台/廊桥区域即失效（原来只在 alight 时清，买票不出站会一直留着）
    if (P.vacTicket && !P.riding && T.routes && T.routes.vac) {
      var vr = T.routes.vac;
      if (!atStop(vr, 0, P) && !atStop(vr, 1, P)) P.vacTicket = false;
    }

    // 玩家在车厢内：走动 / 贴到吊厢
    if (P.riding && P.riding.route) rideUpdate(dt);
  };

  function rideUpdate(dt) {
    var P = XF.player, rd = P.riding, r = rd.route, cab = r.cabin; if (!cab) return;
    var I = XF.input, yaw = cab.rotation.y;
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var moving = false;
    // R101：用户「按下手机之后还是会切换到第一人称，我说的是切换到第一人称，并且还能自由移动」——
    // 第一人称（V 键切换）时如果还坐在座位上，就先把坐姿放开：第一人称必须能自由走动。
    // （旧版：按 V 后 firstPerson=true 但 rd.seated 仍占着座椅 → 人物钉死在座位上，只能转头）
    if (P.firstPerson && rd.seated) { rd.seated = null; rd.ly = (r.floorY !== undefined ? r.floorY : 0.02); }
    if (!rd.seated && I && !P.inputLocked) {
      var ix = 0, iz = 0;
      if (I.isDown('forward')) iz -= 1;
      if (I.isDown('back')) iz += 1;
      if (I.isDown('left')) ix -= 1;
      if (I.isDown('right')) ix += 1;
      if (I.usingGamepad) { ix += I.axis('lx'); iz += I.axis('ly'); }
      var len = Math.sqrt(ix * ix + iz * iz);
      if (len > 1) { ix /= len; iz /= len; }
      if (len > 0.05) {
        moving = true;
        // 相机朝向 → 世界方向
        var fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
        var wx = fx * (-iz) + rx * ix, wz = fz * (-iz) + rz * ix;
        var sp = 1.7;
        // 世界 → 车厢局部
        var vlx = (wx * cy - wz * sy) * sp, vlz = (wx * sy + wz * cy) * sp;
        var bwid = r.bw || WALK_HW, blen = r.bl || WALK_HL;
        rd.lx = clamp(rd.lx + vlx * dt, -bwid, bwid);
        rd.lz = clamp(rd.lz + vlz * dt, -blen, blen);
        // R98：车厢里走动穿模——座椅实心，玩家不该穿过座椅。座椅在 x=±1.02 各 4 排（z -2.5/-1.1/0.3/1.7）。
        // 若玩家踩进某排座椅的方形区（|lx|>0.62 且 |lz - 座位z|<0.42），把 lz 推回排与排之间的空隙。
        if (r.seats && r.seats.length) {
          for (var si2 = 0; si2 < r.seats.length; si2++) {
            var st2 = r.seats[si2];
            if (Math.abs(rd.lx - st2.x) < 0.62 && Math.abs(rd.lz - st2.z) < 0.46) {
              var push = (rd.lz >= st2.z ? 1 : -1) * 0.46;
              rd.lz = st2.z + push;
            }
          }
        }
      }
    }
    // 局部 → 世界
    P.x = cab.position.x + rd.lx * cy + rd.lz * sy;
    P.z = cab.position.z - rd.lx * sy + rd.lz * cy;
    P.y = cab.position.y + rd.ly;
    P.vx = P.vz = P.vy = 0; P.onGround = true; P.speed = moving ? 1.5 : 0;
    if (P.actor && P.actor.group) {
      P.actor.group.visible = !P.firstPerson;
      P.actor.group.position.set(P.x, P.y, P.z);
      P.actor.group.rotation.y = rd.seated ? (yaw + rd.seated.yaw) : (P.yaw + PI);
      P.actor.update(dt, { speed: moving ? 1.3 : 0, vy: 0, onGround: true });
    }
    P.updateCamera(dt, P.speed);
  }
  T.rideUpdate = rideUpdate;
  T.toggleSeat = toggleSeat; T.nearDoor = nearDoor; T.atStop = atStop; T.etaTo = etaTo;

  // R34：磁悬浮信风号——沿真空管道曲线运行（车地板为原点，抬头补偿坡度）
  function placeVac(r) {
    var T = XF.world.transit; if (!T || !T.vacCurve || !r.cabin) return;
    var q = r.state === 'move' ? ease(r.moveT / r.dur) : (r.at === 0 ? 0 : 1);
    var p = T.vacCurve.getPointAt(q), tan = T.vacCurve.getTangentAt(q);
    var ang = Math.atan2(tan.x, tan.z);
    r.yaw = ang;
    r.cabin.rotation.order = 'YXZ';
    r.cabin.rotation.set(-Math.asin(Math.max(-0.85, Math.min(0.85, tan.y))), ang, 0);
    r.cabin.position.set(p.x, p.y - (T.VAC ? T.VAC.FLOOR : 2.25), p.z);
  }

  // R107：客机——沿真实航线（滑行/起飞/爬升/巡航/下降/靠桥）运行，客舱可走动挑座
  function placePlane(r) {
    var cv = r.curve; if (!cv || !r.cabin) return;
    var back = r.at === 1, moving = r.state === 'move', q;
    if (moving) { var e = ease(r.moveT / r.dur); q = back ? 1 - e : e; }
    else q = back ? 1 : 0;
    var p = cv.getPointAt(q), tan = cv.getTangentAt(q);
    if (back && moving) { tan.x = -tan.x; tan.y = -tan.y; tan.z = -tan.z; }
    var ang = Math.atan2(tan.x, tan.z);
    r.yaw = ang;
    r.cabin.rotation.order = 'YXZ';
    var bank = r.state === 'move' ? Math.sin(r.moveT * 0.7) * 0.035 : 0;
    r.cabin.rotation.set(-Math.asin(Math.max(-0.7, Math.min(0.7, tan.y))), ang, bank);
    r.cabin.position.set(p.x, p.y, p.z);
  }

  // ---------------- 康岛缆车：startRide({kind:'cable'}) 的真实化入口 ----------------
  T.realCable = function (o) {
    var P = XF.player; if (!P || !o || !o.from || !o.to) return false;
    var id = 'cable_' + Math.round(o.from.x) + '_' + Math.round(o.from.z) + '_' + Math.round(o.to.x) + '_' + Math.round(o.to.z);
    var r = T.routes[id] || buildCableRoute(id, o);
    if (P.riding) return true;
    var si = nearestStop(r, P);
    if (r.state === 'dwell' && r.at === si && si >= 0) { T.board(r); return true; }
    if (si >= 0) toast('🚡 ' + r.name + ' 已开走 · 约 ' + Math.max(1, Math.ceil(etaTo(r, si))) + ' 秒后进站，请站台稍候');
    else toast('🚡 ' + r.name + ' 正在运行 · 进站后按 E 上车');
    return true;
  };

  // ============================================================
  // 接驳船（天蓝船身 + 白顶棚）：真实航行、靠岸等客、甲板可走动挑座
  // ============================================================
  var BOAT_SEATS = [
    { x: -0.88, z: -1.45, y: -0.16, yaw: PI / 2 },
    { x: -0.88, z: 0.25, y: -0.16, yaw: PI / 2 },
    { x: 0.88, z: -1.45, y: -0.16, yaw: -PI / 2 },
    { x: 0.88, z: 0.25, y: -0.16, yaw: -PI / 2 }
  ];
  function buildFerry(accent) {
    var g = new THREE.Group();
    function std(c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.6 : r, metalness: m || 0.05 }); }
    var blueM = std(0x2fb6e6, 0.42, 0.15), whiteM = std(0xf6fafc, 0.45, 0.1);
    var woodM = std(0xd7b07c, 0.8, 0.0), darkM = std(0x35505f, 0.5, 0.3);
    var seatM = std(0x2f8fc4, 0.62), seatHi = std(0x4fb3e2, 0.6);
    var accM = new THREE.MeshStandardMaterial({ color: accent || 0x2bb7e6, roughness: 0.35, metalness: 0.25, emissive: accent || 0x2bb7e6, emissiveIntensity: 0.18 });
    var metalM = std(0xcbd6dd, 0.3, 0.8);
    function add(geo, mat, x, y, z, cast) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (cast) m.castShadow = true; g.add(m); return m; }
    var B = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };
    // 船体：吃水线以下白、船身天蓝、甲板木色
    add(B(2.6, 0.5, 6.0), whiteM, 0, -0.82, -0.2, true);
    add(B(3.15, 0.78, 6.7), blueM, 0, -0.36, -0.1, true);
    add(B(3.2, 0.1, 6.75), whiteM, 0, 0.06, -0.1);
    add(B(2.95, 0.07, 6.5), woodM, 0, 0.135, -0.1);
    // 船头（收尖）+ 船尾平台
    var bow = add(new THREE.CylinderGeometry(0.05, 2.05, 2.1, 4), blueM, 0, -0.36, 4.05, true); bow.rotation.y = PI / 4; bow.scale.set(1.05, 1, 0.98);
    var bowD = add(new THREE.CylinderGeometry(0.05, 1.9, 1.9, 4), woodM, 0, 0.135, 4.0); bowD.rotation.y = PI / 4;
    // 顶棚支柱 + 白顶棚 + 天蓝饰边
    [[-1.42, -3.0], [1.42, -3.0], [-1.42, 1.7], [1.42, 1.7]].forEach(function (p) { add(new THREE.CylinderGeometry(0.06, 0.06, 2.25, 8), whiteM, p[0], 1.27, p[1], true); });
    add(B(3.55, 0.15, 6.2), whiteM, 0, 2.47, -0.65, true);
    add(B(3.62, 0.08, 6.28), accM, 0, 2.56, -0.65);
    add(B(2.7, 0.04, 4.6), new THREE.MeshBasicMaterial({ color: 0xfff4da }), 0, 2.385, -0.65);
    // 栏杆（左 / 右 / 船头；船尾中间留上下船缺口）
    [-1, 1].forEach(function (sx) {
      add(B(0.07, 0.08, 6.4), whiteM, sx * 1.5, 1.0, -0.1);
      add(B(0.05, 0.05, 6.4), metalM, sx * 1.5, 0.58, -0.1);
      for (var z = -3.1; z <= 3.0; z += 0.78) add(B(0.06, 0.86, 0.06), whiteM, sx * 1.5, 0.57, z);
    });
    add(B(3.04, 0.08, 0.07), whiteM, 0, 1.0, -3.28);
    // 船尾门框（上下船口）
    add(B(0.07, 1.9, 0.07), accM, -0.62, 1.0, -3.26); add(B(0.07, 1.9, 0.07), accM, 0.62, 1.0, -3.26);
    // 驾驶台（船头）
    add(B(1.5, 0.86, 0.55), whiteM, 0, 0.6, 2.55, true);
    add(B(1.34, 0.06, 0.4), darkM, 0, 1.06, 2.52);
    var wheel = add(new THREE.TorusGeometry(0.19, 0.035, 8, 18), darkM, 0, 1.18, 2.25); wheel.rotation.x = 0.5;
    var ws = add(B(1.4, 0.62, 0.04), new THREE.MeshStandardMaterial({ color: 0xbfe9ff, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false }), 0, 1.42, 2.8); ws.rotation.x = -0.25;
    // 座椅（两侧 4 个 + 船头长凳）
    BOAT_SEATS.forEach(function (s) {
      var sx = s.x < 0 ? -1 : 1;
      add(B(0.46, 0.1, 0.58), seatM, s.x, 0.4, s.z, true);
      add(B(0.48, 0.09, 0.58), seatHi, s.x, 0.47, s.z);
      add(B(0.46, 0.46, 0.08), seatM, s.x + sx * 0.2, 0.7, s.z, true);
      add(B(0.08, 0.32, 0.42), darkM, s.x, 0.24, s.z);
    });
    // 救生圈（橙色，挂栏杆上）
    var life = new THREE.MeshStandardMaterial({ color: 0xff7a3a, roughness: 0.6 });
    [-1, 1].forEach(function (sx) { var ring = add(new THREE.TorusGeometry(0.24, 0.075, 8, 18), life, sx * 1.56, 0.9, -2.2); ring.rotation.y = PI / 2; });
    // 船尾小旗
    add(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), metalM, 0, 3.0, 2.35);
    add(B(0.5, 0.28, 0.03), accM, 0.27, 3.5, 2.35);
    return g;
  }
  function placeBoat(r) {
    var cab = r.cabin; if (!cab) return;
    var seaBase = (r.seaY !== undefined ? r.seaY : -0.55) + 0.62;
    var bob = Math.sin(r.t * 1.9) * 0.07, roll = Math.sin(r.t * 1.5) * 0.028;
    var e, p, tg;
    if (r.state === 'dwell') { e = r.at === 0 ? 0 : 1; p = r.curve.getPoint(e); tg = r.curve.getTangent(e); if (r.at === 1) { tg.x = -tg.x; tg.z = -tg.z; } }
    else { e = ease(r.moveT / r.dur); if (r.at === 1) e = 1 - e; p = r.curve.getPoint(e); tg = r.curve.getTangent(e); if (r.at === 1) { tg.x = -tg.x; tg.z = -tg.z; } }
    r.yaw = Math.atan2(tg.x, tg.z);
    cab.position.set(p.x, seaBase + bob, p.z);
    cab.rotation.set(Math.sin(r.t * 2.3) * 0.012, r.yaw, roll);
  }
  function buildBoatRoute(id, cfg) {
    var sc = scene(), P = XF.player;
    var pts = cfg.pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
    var curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
    var r = {
      id: id, kind: 'boat', name: cfg.name || '接驳船', nameA: cfg.aName, nameB: cfg.bName,
      A: { x: pts[0].x, z: pts[0].z, wx: cfg.aWait.x, wz: cfg.aWait.z },
      B: { x: pts[pts.length - 1].x, z: pts[pts.length - 1].z, wx: cfg.bWait.x, wz: cfg.bWait.z },
      curve: curve, seaY: cfg.seaY, dur: cfg.dur || 11, dwellDur: cfg.dwellDur || 5.0,
      state: 'dwell', at: 0, dir: 1, dwellT: 2.4, moveT: 0, waitT: 0, t: Math.random() * 6, yaw: 0,
      arrive: cfg.arrive || null, msgStop: cfg.msgStop || null,
      seats: BOAT_SEATS, bw: 1.05, bl: 2.3, waitR: [12, 12],
      outA: { x: P.x, y: P.y, z: P.z, ry: P.yaw }
    };
    r.cabin = buildFerry(cfg.accent || 0x2bb7e6); sc.add(r.cabin);
    placeBoat(r); T.routes[id] = r; return r;
  }
  T.realBoat = function (cfg) {
    var P = XF.player; if (!P || !cfg || !cfg.pts) return false;
    var r = T.routes[cfg.id] || buildBoatRoute(cfg.id, cfg);
    if (cfg.arrive) r.arrive = cfg.arrive;
    if (cfg.msgStop) r.msgStop = cfg.msgStop;
    if (P.riding) return true;
    var si = nearestStop(r, P);
    if (r.state === 'dwell' && r.at === si && si >= 0) { T.board(r); return true; }
    if (si >= 0) toast('⛴ ' + r.name + ' 已离岸 · 约 ' + Math.max(1, Math.ceil(etaTo(r, si))) + ' 秒后靠岸，请码头稍候');
    else toast('⛴ ' + r.name + ' 正在航行 · 靠岸后按 E 上船');
    return true;
  };
})();