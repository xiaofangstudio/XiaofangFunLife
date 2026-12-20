/* R23 · 天台卡丁车场（E02 独占）：B 馆屋顶闭合环道 / 计时 / 圈速 / 计费 / 驾驶手感
 * 坐标锚点读 XF.world.r23（kart / kartLanding / kartGate），不覆盖他人键。
 * 玩法：电梯上天台 → 租车亭付费 88 元开 30 分钟 → 2D 车辆模型驾驶、计圈、氮气、手刹漂移。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var R = (XF.world.r23 = XF.world.r23 || {});
  if (!R.kart) R.kart = { x0: -142.2, x1: -121.0, z0: 157.5, z1: 223.5, y: 22.0 };
  if (!R.kartLanding) R.kartLanding = { x: -131.6, z: 219.5, y: 22.0 };
  if (!R.kartGate) R.kartGate = { x: -131.5, z: 229 };

  var C = {
    price: 88, minutes: 30,
    maxSpeed: 10.0,       // ~36 km/h（短椭圆赛道弯多，圈速落在 25~70s）
    accel: 5.0, brake: 12, reverse: 2.5, drag: 0.55,
    steerRate: 1.75,
    nitroDrain: 35, nitroRecharge: 10,
    roadHalf: 3.5, kartR: 0.55, seg: 26
  };

  var K = {
    ready: false, active: false, group: null, hud: null, panel: null,
    x: 0, z: 0, heading: 0, speed: 0, vx: 0, vz: 0, _vs: 0, nitro: 100,
    timeLeft: 0, lapT: 0, lapCount: 0, bestLap: 0, lapTimes: [], lastS: 0, paid: 0,
    state: null
  };

  // ---------- 赛道几何 ----------
  function dims() {
    var k = R.kart;
    var cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2;
    var a = (k.x1 - k.x0) / 2 - C.roadHalf - 0.4, b = (k.z1 - k.z0) / 2 - C.roadHalf - 0.4;
    return { cx: cx, cz: cz, a: a, b: b };
  }
  function ellipseRadius(th, a, b) {
    var ct = Math.cos(th), st = Math.sin(th);
    return 1 / Math.sqrt(ct * ct / (a * a) + st * st / (b * b));
  }
  // 把世界点投影到中心椭圆：返回 th / s∈[0,1) / 相对内外沿的法向偏移
  function project(x, z) {
    var d = dims();
    var th = Math.atan2((z - d.cz) / d.b, (x - d.cx) / d.a);
    for (var i = 0; i < 3; i++) {
      th = Math.atan2((z - d.cz) / d.b, (x - d.cx) / d.a);
    }
    var re = ellipseRadius(th, d.a, d.b);
    var rr = Math.hypot(x - d.cx, z - d.cz);
    return { th: th, s: ((th / (Math.PI * 2)) % 1 + 1) % 1, off: rr - re, re: re };
  }

  // ---------- 小工具 ----------
  function toast(msg, ms) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg, ms || 2200); }
  function fmt(t) {
    if (t < 0) t = 0;
    var m = Math.floor(t / 60), s = Math.floor(t % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function scene() { return (XF.engine && XF.engine.scene) || XF.world.scene; }

  // ---------- 场景建造 ----------
  function ringGeo(roX, roB, riX, riB) {
    var d = dims();
    var s = new THREE.Shape();
    s.absellipse(d.cx, d.cz, roX, roB, 0, Math.PI * 2, false);
    var h = new THREE.Path();
    h.absellipse(d.cx, d.cz, riX, riB, 0, Math.PI * 2, true);
    s.holes.push(h);
    return new THREE.ShapeGeometry(s, 48);
  }

  function init() {
    if (K.ready) return;
    K.ready = true;
    var g = new THREE.Group(); g.name = 'r23_kart'; K.group = g;
    var d = dims(), k = R.kart, y = k.y, U = XF.util;
    var rh = C.roadHalf;

    // 沥青环道
    var asphalt = new THREE.Mesh(ringGeo(d.a + rh, d.b + rh, d.a - rh, d.b - rh),
      new THREE.MeshStandardMaterial({ color: 0x35383d, roughness: 0.95, metalness: 0 }));
    asphalt.rotation.x = -Math.PI / 2; asphalt.position.y = y + 0.02; asphalt.receiveShadow = true;
    g.add(asphalt);

    // 白色路肩线（外沿 / 内沿各一圈）
    var white = new THREE.MeshBasicMaterial({ color: 0xe8e8e2, toneMapped: false });
    var outer = new THREE.Mesh(ringGeo(d.a + rh - 0.12, d.b + rh - 0.12, d.a + rh - 0.7, d.b + rh - 0.7), white);
    outer.rotation.x = -Math.PI / 2; outer.position.y = y + 0.035; g.add(outer);
    var inner = new THREE.Mesh(ringGeo(d.a - rh + 0.7, d.b - rh + 0.7, d.a - rh + 0.12, d.b - rh + 0.12), white);
    inner.rotation.x = -Math.PI / 2; inner.position.y = y + 0.035; g.add(inner);

    // 起终点格子线（南端，靠近落点，黑白相间）
    var checkA = [], checkB = [];
    for (var i = 0; i < 8; i++) {
      var bx = d.cx - rh + 0.43 + i * 0.86;
      var geo = new THREE.BoxGeometry(0.84, 0.04, 0.7);
      geo.translate(bx, y + 0.05, d.cz + d.b);
      (i % 2 === 0 ? checkA : checkB).push(geo);
    }
    g.add(new THREE.Mesh(U.mergeGeoms(checkA),
      new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.9 })));
    g.add(new THREE.Mesh(U.mergeGeoms(checkB),
      new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.9 })));

    // 龙门计时架（双柱 + 横梁 + 全息计时牌）
    var postMat = new THREE.MeshStandardMaterial({ color: 0x4a5a66, roughness: 0.6, metalness: 0.3 });
    var postL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 0.35), postMat);
    postL.position.set(d.cx - rh - 0.3, y + 1.6, d.cz + d.b); g.add(postL);
    var postR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 0.35), postMat);
    postR.position.set(d.cx + rh + 0.3, y + 1.6, d.cz + d.b); g.add(postR);
    var beam = new THREE.Mesh(new THREE.BoxGeometry((rh + 0.3) * 2, 0.3, 0.35), postMat);
    beam.position.set(d.cx, y + 3.2, d.cz + d.b); g.add(beam);
    var board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.1),
      new THREE.MeshBasicMaterial({ color: 0x2fd8ff, transparent: true, opacity: 0.9, toneMapped: false, side: THREE.DoubleSide }));
    board.position.set(d.cx, y + 2.55, d.cz + d.b - 0.2); g.add(board);

    // 轮胎墙（内外沿各一圈，合批）
    var tires = [];
    var tireCols = [0x22242c, 0x22242c, 0x22242c, 0xc23a32];
    for (var t = 0; t < C.seg; t++) {
      var th = (t / C.seg) * Math.PI * 2;
      var re = ellipseRadius(th, d.a, d.b);
      var ct = Math.cos(th), st = Math.sin(th);
      [[re + rh - 0.25, 0], [re - rh + 0.25, 1]].forEach(function (side) {
        var rr = side[0];
        var tg = new THREE.CylinderGeometry(0.32, 0.32, 0.5, 10);
        tg.translate(d.cx + ct * rr, y + 0.25, d.cz + st * rr);
        tires.push(tg);
      });
    }
    var tireMesh = new THREE.Mesh(U.mergeGeoms(tires),
      new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.95 }));
    g.add(tireMesh);

    // 霓虹拱门（东 / 西两端）
    var archMatA = new THREE.MeshBasicMaterial({ color: 0x2fd8ff, toneMapped: false });
    var archMatB = new THREE.MeshBasicMaterial({ color: 0xff5a8a, toneMapped: false });
    [0, Math.PI].forEach(function (th, ai) {
      var re = ellipseRadius(th, d.a, d.b);
      var ax = d.cx + Math.cos(th) * re, az = d.cz + Math.sin(th) * re;
      var arch = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.12, 8, 24, Math.PI), ai ? archMatB : archMatA);
      arch.position.set(ax, y + 0.1, az);
      arch.rotation.y = Math.PI / 2;
      g.add(arch);
    });

    // 看台 / 维修区小景（落点旁）
    var booth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x8a6a4c, roughness: 0.8 }));
    booth.position.set(d.cx + 4.4, y + 0.5, d.cz + d.b - 3.2); g.add(booth);
    var bench = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x6a4a2e, roughness: 0.8 }));
    bench.position.set(d.cx - 4.2, y + 0.45, d.cz + d.b - 3.0); g.add(bench);

    scene().add(g);
    addColliders();
    registerSpots();
    buildHUD();
  }

  // ---------- 碰撞 ----------
  function addColliders() {
    var d = dims(), k = R.kart, y = k.y;
    // 屋顶兜底站立面（薄 0.3）：若主控未铺 B 馆屋顶顶面则补一块
    if (!R.mall2DeckReady) XF.world.addBox(d.cx, d.cz, k.x1 - k.x0, k.z1 - k.z0, y - 0.3, y, 'kart_roof');

    // 护栏分段（内外沿），不挡上方、可在车外步行时被拦住
    var segLen = (2 * Math.PI * ((d.a + d.b) / 2)) / C.seg;
    for (var t = 0; t < C.seg; t++) {
      var th = ((t + 0.5) / C.seg) * Math.PI * 2;
      var re = ellipseRadius(th, d.a, d.b);
      var dx = -d.a * Math.sin(th), dz = d.b * Math.cos(th);
      var rot = -Math.atan2(dz, dx);
      var ct = Math.cos(th), st = Math.sin(th);
      [[re + C.roadHalf - 0.2], [re - C.roadHalf + 0.2]].forEach(function (side) {
        var rr = side[0];
        XF.world.addObb(d.cx + ct * rr, d.cz + st * rr, segLen, 0.35, rot, 0, 1.0, 'kart_rail');
      });
    }
    // 龙门立柱
    XF.world.addBox(d.cx - C.roadHalf - 0.3, d.cz + d.b, 0.4, 0.4, 0, 3.2, 'kart_post');
    XF.world.addBox(d.cx + C.roadHalf + 0.3, d.cz + d.b, 0.4, 0.4, 0, 3.2, 'kart_post');
    if (XF.player && XF.player.rebuildGrid) XF.player.rebuildGrid();
  }

  // ---------- 交互点 ----------
  function rentLabel() {
    return K.active ? ('进行中 · 剩余 ' + fmt(K.timeLeft) + ' / 交车（E）')
      : ('租卡丁车 · 30 分钟 / ' + C.price + ' 元（E）');
  }
  function refreshRentLabel() {
    if (!XF.game || !XF.game.getInteractable) return;
    var it = XF.game.getInteractable('r23_kart_rent');
    if (it) it.label = rentLabel();
  }
  function registerSpots() {
    if (!XF.game || !XF.game.registerInteractable) return;
    XF.game.registerInteractable({
      id: 'r23_kart_gate', x: R.kartGate.x, z: R.kartGate.z, y: 0.14, r: 3.2,
      label: '天台卡丁车场 · 乘电梯（E）',
      action: function () {
        var L = R.kartLanding;
        XF.player.teleport(L.x, L.y + 0.05, L.z, -Math.PI / 2, true);
        toast('天台卡丁车场，注意安全驾驶');
      }
    });
    XF.game.registerInteractable({
      id: 'r23_kart_rent', x: R.kartLanding.x, z: R.kartLanding.z, y: R.kartLanding.y + 0.1, r: 3.0,
      label: rentLabel(), action: onRent
    });
    XF.game.registerInteractable({
      id: 'r23_kart_return', x: R.kartLanding.x + 2.2, z: R.kartLanding.z, y: R.kartLanding.y + 0.1, r: 2.6,
      label: '回广场（E）',
      action: function () {
        var G = R.kartGate;
        XF.player.teleport(G.x, 0.14, G.z, Math.PI, true);
      }
    });
  }

  // ---------- 面板 / HUD ----------
  function buildHUD() {
    var hud = document.createElement('div');
    hud.id = 'r23_kart_hud';
    hud.style.cssText = 'position:fixed;top:14px;left:14px;z-index:900;pointer-events:none;' +
      'font-family:"Microsoft YaHei",sans-serif;color:#eaf6ff;text-shadow:0 1px 2px rgba(0,0,0,.6);' +
      'background:rgba(18,32,44,.55);border:1px solid rgba(80,200,255,.35);border-radius:10px;padding:10px 14px;display:none;';
    hud.innerHTML =
      '<div style="font-size:18px;font-weight:700;" id="r23_kart_time">30:00</div>' +
      '<div style="font-size:13px;margin-top:4px;" id="r23_kart_lap">LAP 1</div>' +
      '<div style="font-size:13px;" id="r23_kart_cur">本圈 0.0s</div>' +
      '<div style="font-size:13px;" id="r23_kart_best">最快圈 —</div>' +
      '<div style="font-size:13px;margin-top:6px;">时速 <span id="r23_kart_spd">0</span> km/h</div>' +
      '<div style="margin-top:6px;width:150px;height:10px;background:rgba(255,255,255,.15);border-radius:6px;overflow:hidden;">' +
      '<div id="r23_kart_nitro" style="height:100%;width:100%;background:linear-gradient(90deg,#2fd8ff,#7affd8);"></div></div>' +
      '<div style="font-size:12px;margin-top:4px;" id="r23_kart_paid">已付 ' + C.price + ' 元</div>';
    document.body.appendChild(hud);
    K.hud = hud;

    var panel = document.createElement('div');
    panel.id = 'r23_kart_panel';
    panel.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:910;display:none;' +
      'background:rgba(24,38,50,.92);border:1px solid rgba(80,200,255,.4);border-radius:14px;padding:22px 26px;' +
      'font-family:"Microsoft YaHei",sans-serif;color:#eaf6ff;text-align:center;';
    panel.innerHTML =
      '<div style="font-size:19px;font-weight:700;margin-bottom:8px;">租卡丁车 · 30 分钟 / ' + C.price + ' 元</div>' +
      '<div style="font-size:13px;opacity:.85;margin-bottom:16px;">油门 W · 刹车 S · 转向 A/D · 手刹 Space · 氮气 Shift</div>' +
      '<button id="r23_kart_yes" style="pointer-events:auto;margin:0 8px;padding:8px 18px;border:0;border-radius:8px;background:#2fd8ff;color:#06222e;font-weight:700;cursor:pointer;">确认租车</button>' +
      '<button id="r23_kart_no" style="pointer-events:auto;margin:0 8px;padding:8px 18px;border:1px solid rgba(255,255,255,.4);border-radius:8px;background:transparent;color:#eaf6ff;cursor:pointer;">取消</button>';
    document.body.appendChild(panel);
    K.panel = panel;

    var yes = document.getElementById('r23_kart_yes');
    var no = document.getElementById('r23_kart_no');
    yes.addEventListener('click', confirmRent);
    no.addEventListener('click', closePanel);
  }
  function showHUD() { if (K.hud) K.hud.style.display = 'block'; }
  function hideHUD() { if (K.hud) K.hud.style.display = 'none'; }
  function openPanel() { if (K.panel) K.panel.style.display = 'block'; }
  function closePanel() { if (K.panel) K.panel.style.display = 'none'; }

  function updateHUD() {
    if (!K.hud) return;
    document.getElementById('r23_kart_time').textContent = fmt(K.timeLeft);
    document.getElementById('r23_kart_lap').textContent = 'LAP ' + (K.lapCount + 1);
    document.getElementById('r23_kart_cur').textContent = '本圈 ' + K.lapT.toFixed(1) + 's';
    document.getElementById('r23_kart_best').textContent = '最快圈 ' + (K.bestLap ? K.bestLap.toFixed(2) + 's' : '—');
    document.getElementById('r23_kart_spd').textContent = Math.round(K.speed * 3.6);
    document.getElementById('r23_kart_nitro').style.width = Math.max(0, Math.min(100, K.nitro)) + '%';
    document.getElementById('r23_kart_paid').textContent = '已付 ' + K.paid + ' 元';
  }

  // ---------- 会话 ----------
  function loadState() {
    var st = (XF.game && XF.game.state) || {};
    st.r23 = st.r23 || {};
    if (!st.r23.kart) st.r23.kart = { bestLap: 0, totalLaps: 0, sessions: 0, lastSpent: 0 };
    K.state = st.r23.kart;
  }
  function onRent() {
    if (K.active) { endSession(false); return; }
    openPanel();
  }
  function confirmRent() {
    if (!XF.game.spend(C.price)) { toast('余额不足（需 ' + C.price + ' 元）'); return; }
    K.state.lastSpent = C.price;
    K.state.sessions++;
    XF.game.setFlag('r23_kart_rented', true);
    startSession();
    closePanel();
  }
  function startSession() {
    var d = dims();
    K.x = d.cx; K.z = d.cz + d.b; K.heading = -Math.PI / 2;
    K.speed = 0; K.vx = 0; K.vz = 0; K._vs = 0; K.nitro = 100;
    K.timeLeft = C.minutes * 60; K.lapT = 0; K.lapCount = 0;
    K.bestLap = K.state.bestLap || 0; K.lapTimes = []; K.lastS = 0; K.paid = C.price;
    K.active = true;
    var P = XF.player;
    P.inputLocked = true; P.cameraLocked = true; P.firstPerson = true; P.hidden = false;
    showHUD();
    refreshRentLabel();
  }
  function endSession(auto) {
    K.state.totalLaps += K.lapCount;
    K.state.bestLap = K.bestLap;
    var msg = '本次圈数 ' + K.lapCount + ' · 最快圈 ' + (K.bestLap ? K.bestLap.toFixed(2) + ' 秒' : '—');
    toast((auto ? '时间到 · ' : '已还车 · ') + msg, 3200);
    K.active = false; K._vs = 0;
    var P = XF.player;
    if (P) { P.inputLocked = false; P.cameraLocked = false; P.firstPerson = false; P.hidden = false; P.camSnap = true; }
    hideHUD();
    refreshRentLabel();
  }

  // ---------- 驾驶物理 ----------
  function step(dt) {
    var I = XF.input, cc = C;
    var up = I.keys['KeyW'] || I.keys['ArrowUp'];
    var dn = I.keys['KeyS'] || I.keys['ArrowDown'];
    var lf = I.keys['KeyA'] || I.keys['ArrowLeft'];
    var rt = I.keys['KeyD'] || I.keys['ArrowRight'];
    var hb = I.keys['Space'];
    var nb = I.keys['ShiftLeft'] || I.keys['ShiftRight'];

    // 纵向
    if (up) {
      K.speed += cc.accel * dt;
      if (nb && K.nitro > 0) { K.speed += 12 * dt; K.nitro = Math.max(0, K.nitro - cc.nitroDrain * dt); }
      else K.nitro = Math.min(100, K.nitro + cc.nitroRecharge * dt);
    } else if (dn) {
      if (K.speed > 0.5) K.speed -= cc.brake * dt; else K.speed -= cc.reverse * dt;
      K.nitro = Math.min(100, K.nitro + cc.nitroRecharge * dt);
    } else {
      K.nitro = Math.min(100, K.nitro + cc.nitroRecharge * dt);
    }
    K.speed -= cc.drag * K.speed * dt;
    K.speed = Math.max(-cc.reverse, Math.min(cc.maxSpeed, K.speed));

    // 转向（自行车模型：航向率 = 车速 × tan(轮角) / 轴距；车速为 0 不打转）
    var steer = (rt ? 1 : 0) - (lf ? 1 : 0);
    var wheel = steer * 0.6;
    var yawRate = K.speed * Math.tan(wheel) / 2.4;
    K.heading += yawRate * dt;
    while (K.heading > Math.PI) K.heading -= Math.PI * 2;
    while (K.heading < -Math.PI) K.heading += Math.PI * 2;

    // 速度向量分解：前向 + 侧向（手刹时侧向摩擦降低，产生侧滑）
    var fx = Math.sin(K.heading), fz = Math.cos(K.heading);
    var nx = Math.cos(K.heading), nz = -Math.sin(K.heading);
    var lat = hb ? 0.9 : 5.0;
    K._vs = (K._vs || 0) * Math.max(0, 1 - lat * dt);
    var vx = K.speed * fx + K._vs * nx;
    var vz = K.speed * fz + K._vs * nz;
    K.x += vx * dt; K.z += vz * dt;
    K.vx = vx; K.vz = vz;

    // 护栏回弹 + 减速（接触首帧才扣速，避免贴墙每帧重复压速）
    var pr = project(K.x, K.z);
    var lim = cc.roadHalf - cc.kartR;
    var ct = Math.cos(pr.th), st = Math.sin(pr.th);
    var hit = false;
    if (pr.off > lim) {
      var back = pr.off - lim;
      K.x -= ct * back; K.z -= st * back; hit = true;
    } else if (pr.off < -lim) {
      var back2 = -lim - pr.off;
      K.x += ct * back2; K.z += st * back2; hit = true;
    }
    if (hit) {
      if (!K._contact) { K.speed *= 0.6; K._vs *= 0.5; }
      K._contact = true;
      // 去掉沿护栏法向的侵入速度
      var vn = K.vx * ct + K.vz * st;
      if (vn > 0) { K.vx -= ct * vn; K.vz -= st * vn; }
    } else {
      K._contact = false;
    }

    // 计圈：正向穿越起终点（上一帧近 1 → 本帧近 0），最小圈时 8s
    K.lapT += dt;
    var s = pr.s;
    if (K.lastS > 0.94 && s < 0.06) {
      var tx = -Math.sin(pr.th), tz = Math.cos(pr.th);
      var dot = fx * tx + fz * tz;
      if (dot > 0 && K.lapT > 8) {
        K.lapCount++;
        K.lapTimes.push(K.lapT);
        if (K.bestLap === 0 || K.lapT < K.bestLap) {
          K.bestLap = K.lapT;
          toast('新最快圈 ' + K.bestLap.toFixed(2) + ' 秒');
        }
        K.lapT = 0;
      }
    }
    K.lastS = s;

    // 倒计时
    K.timeLeft -= dt;
    if (K.timeLeft <= 0) { endSession(true); return; }

    // 接管玩家与相机
    var P = XF.player;
    P.x = K.x; P.z = K.z; P.y = R.kart.y + 0.05; P.yaw = K.heading;
    var cam = (XF.engine && XF.engine.camera);
    if (cam) {
      cam.position.set(K.x - fx * 6.2, R.kart.y + 2.3, K.z - fz * 6.2);
      cam.lookAt(K.x + fx * 7, R.kart.y + 1.2, K.z + fz * 7);
      var fov = 70 + Math.min(10, K.speed * 0.6);
      if (Math.abs(cam.fov - fov) > 0.3) { cam.fov = fov; cam.updateProjectionMatrix(); }
    }
    updateHUD();
  }

  // ---------- 测试 / 调试钩子 ----------
  XF.kart = { getK: function () { return K; }, start: startSession, confirm: confirmRent, end: endSession, step: step, project: project, dims: dims };

  // ---------- 自挂号主循环 ----------
  loadState();
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function (dt) {
      try {
        if (!XF.game || XF.game.mode !== 'play') return;
        if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return;
        if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen()) return;
        if (!XF.world || !XF.world.city || !XF.world.city.ready) return;
        if (!K.ready) init();
        // 面板确认 / 取消
        if (K.panel && K.panel.style.display === 'block') {
          var I = XF.input;
          if (I && (I.just['Enter'] || I.just['KeyE'] || I.just['Space'])) { confirmRent(); return; }
          if (I && I.just['Escape']) { closePanel(); return; }
        }
        if (K.active) step(dt);
        else refreshRentLabel();
      } catch (e) {
        if (XF.world && XF.world._kartErr === undefined) XF.world._kartErr = String(e && e.stack || e);
      }
    });
  }
})();
