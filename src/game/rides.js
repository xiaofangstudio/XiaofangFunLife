/* rides.js —— R23 天台游乐场：摩天轮 + 过山车（真能玩 + 数值反馈）
 * 独占模块：只在本文件内建造设施 / 碰撞 / 交互点 / 乘坐相机与 HUD。
 * 坐标全部读 XF.world.r23（缺省值同契约表），不覆盖别人的键。
 * 自挂号：XF.engine.register，首帧 city.ready 且 mode=play 后 init 一次。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.game = XF.game || {};
  var U = XF.util;

  // ---------- 锚点兜底（不覆盖主控已写的键） ----------
  var R = (XF.world.r23 = XF.world.r23 || {});
  if (!R.mallA) R.mallA = { roofY: 26.0 };
  if (!R.ferris) R.ferris = { cx: -172, cz: 207, r: 13.5, y: 26.0 };
  if (!R.amuse) R.amuse = { x0: -212, x1: -146, z0: 155, z1: 225, y: 26.0 };
  if (!R.coasterZone) R.coasterZone = { x0: -210, x1: -150, z0: 157, z1: 191, y: 26.0 };
  if (!R.roofLandingA) R.roofLandingA = { x: -195, z: 203, y: 26.0 };
  if (!R.roofGate) R.roofGate = { x: -172, z: 236 };

  var PRICE = { ferris: 20, coaster: 25 };
  var DUR = { ferris: 60, coaster: 40 };      // 一圈时长（秒）
  var GONDOLA_N = 14;
  var CAR_N = 3;
  var SAMPLE_N = 72;

  var S = {
    inited: false,
    group: null,
    wheel: null,
    gondolas: [],
    cars: [],
    coaster: { curve: null, pts: [], yaw: [] },
    ride: null,
    hud: null,
    panel: null
  };

  function scene() { return XF.engine.scene || XF.world.scene; }
  function roofY() { return R.mallA.roofY; }
  function G() { return XF.game; }

  // ---------- 几何小工具 ----------
  function boxGeo(w, h, d, x, y, z, ry) {
    var g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return g;
  }
  function merged(geoms, mat, cast, receive) {
    var m = new THREE.Mesh(U.mergeGeoms(geoms), mat);
    m.castShadow = !!cast; m.receiveShadow = receive !== false;
    return m;
  }

  // ================= 摩天轮 =================
  function buildFerris() {
    var F = R.ferris, ry0 = roofY();
    // R23 锚点未就绪时 F.r 会是 undefined，applyQuaternion/translate 顶点变 NaN，
    // 之后 computeBoundingSphere 会刷 60 条警告。给个合法兜底半径。
    var r = (F && isFinite(F.r) && F.r > 0) ? F.r : 13.5;
    var hubY = ry0 + 10.0;
    var cx = F.cx, cz = F.cz;
    var wheel = new THREE.Group();
    wheel.position.set(cx, hubY, cz);

    var steel = new THREE.MeshStandardMaterial({ color: 0x6a7480, roughness: 0.6, metalness: 0.3 });
    var neon = new THREE.MeshBasicMaterial({ color: 0x66e0ff });
    var cabinA = new THREE.MeshStandardMaterial({ color: 0xe8a45c, roughness: 0.55 });
    var cabinB = new THREE.MeshStandardMaterial({ color: 0x5aa8c8, roughness: 0.55 });

    // 主轮缘 + 霓虹轮缘
    var rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.2, 8, 48), steel);
    rim.rotation.y = Math.PI / 2;
    wheel.add(rim);
    var rimNeon = new THREE.Mesh(new THREE.TorusGeometry(r + 0.18, 0.06, 6, 48), neon);
    rimNeon.rotation.y = Math.PI / 2;
    wheel.add(rimNeon);

    // 辐条（合并几何，控 draw call）
    var spokes = [];
    for (var i = 0; i < GONDOLA_N; i++) {
      var a = (i / GONDOLA_N) * Math.PI * 2;
      var dir = new THREE.Vector3(0, Math.cos(a), Math.sin(a));
      var mid = dir.clone().multiplyScalar(r / 2);
      var g = new THREE.CylinderGeometry(0.08, 0.08, r, 6);
      // R31 兼容老版 three：BufferGeometry 没有 applyQuaternion，改用 rotateX（dir=(0,cos a,sin a) 即绕 X 转 a）
      if (g.applyQuaternion) { g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); }
      else { g.rotateX(a); }
      g.translate(mid.x, mid.y, mid.z);
      spokes.push(g);
    }
    wheel.add(merged(spokes, steel, true, true));

    // 轮毂（轴沿 x）
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.6, 10), steel);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);

    // 轿厢
    for (var k = 0; k < GONDOLA_N; k++) {
      var ga = (k / GONDOLA_N) * Math.PI * 2;
      var gx = 0, gy = Math.cos(ga) * r, gz = Math.sin(ga) * r;
      var cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.4), k % 2 ? cabinB : cabinA);
      cab.position.set(gx, gy - 0.2, gz);
      var light = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), neon);
      light.position.set(0, 0.78, 0);
      cab.add(light);
      wheel.add(cab);
      S.gondolas.push(cab);
    }

    // A 字支撑塔架（两侧沿轴），合并立柱 + 斜撑
    var legs = [];
    var legH = hubY - ry0;
    for (var s = -1; s <= 1; s += 2) {
      var lx = cx + s * 2.1;
      legs.push(boxGeo(0.6, legH, 0.6, lx, ry0 + legH / 2, cz, 0));
      legs.push(boxGeo(0.35, legH * 0.86, 0.35, lx, ry0 + legH * 0.43, cz + s * 1.4, 0.35 * s));
    }
    S.group.add(merged(legs, steel, true, true));
    S.group.add(wheel);
    S.wheel = wheel;
  }

  // ================= 过山车 =================
  function buildCoaster() {
    var Z = R.coasterZone, ry0 = roofY();
    // 闭合样条控制点（全部落在 coasterZone 内）
    var pts = [
      new THREE.Vector3(-196, ry0 + 1.1, 188),
      new THREE.Vector3(-181, ry0 + 2.4, 186),
      new THREE.Vector3(-165, ry0 + 6.3, 182),
      new THREE.Vector3(-156, ry0 + 8.4, 173),
      new THREE.Vector3(-166, ry0 + 5.4, 163),
      new THREE.Vector3(-184, ry0 + 2.9, 159),
      new THREE.Vector3(-200, ry0 + 1.9, 165)
    ];
    var curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.35);
    curve.arcLengthDivisions = 600;
    S.coaster.curve = curve;

    var left = [], right = [], deck = [], yaw = [];
    for (var i = 0; i < SAMPLE_N; i++) {
      var u = i / SAMPLE_N;
      var p = curve.getPointAt(u);
      var t = curve.getTangentAt(u);
      var n = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 1, 0)).normalize();
      left.push(p.clone().addScaledVector(n, 0.95));
      right.push(p.clone().addScaledVector(n, -0.95));
      deck.push(p);
      yaw.push(Math.atan2(t.x, t.z));
    }
    S.coaster.pts = deck;
    S.coaster.yaw = yaw;

    var railMat = new THREE.MeshStandardMaterial({ color: 0x5d6670, roughness: 0.5, metalness: 0.4 });
    var deckMat = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.7 });

    var curveL = new THREE.CatmullRomCurve3(left, true);
    var curveR = new THREE.CatmullRomCurve3(right, true);
    S.group.add(new THREE.Mesh(new THREE.TubeGeometry(curveL, 96, 0.11, 6, true), railMat));
    S.group.add(new THREE.Mesh(new THREE.TubeGeometry(curveR, 96, 0.11, 6, true), railMat));
    S.group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.16, 6, true), deckMat));

    // 枕木（InstancedMesh）
    var sleeperGeo = new THREE.BoxGeometry(1.9, 0.09, 0.24);
    var sleepers = new THREE.InstancedMesh(sleeperGeo, deckMat, SAMPLE_N);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
    for (var j = 0; j < SAMPLE_N; j++) {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw[j]);
      pv.copy(deck[j]);
      m4.compose(pv, q, sc);
      sleepers.setMatrixAt(j, m4);
    }
    sleepers.instanceMatrix.needsUpdate = true;
    S.group.add(sleepers);

    // 支撑柱（每 8 个样本一根，合并几何）
    var sup = [];
    S.coaster.supCols = [];
    for (var k = 0; k < SAMPLE_N; k += 8) {
      var p = deck[k];
      var h = p.y - ry0;
      if (h > 0.3) {
        sup.push(boxGeo(0.5, h, 0.5, p.x, ry0 + h / 2, p.z, yaw[k]));
        S.coaster.supCols.push({ x: p.x, z: p.z, top: p.y });
      }
    }
    S.group.add(merged(sup, railMat, true, true));

    // 站台
    var st0 = pts[0];
    var station = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 3.4), deckMat);
    station.position.set(st0.x, ry0 + 0.25, st0.z);
    station.receiveShadow = true;
    S.group.add(station);

    // 发光灯带（沿轨道外侧）
    var strip = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.05, 5, true), new THREE.MeshBasicMaterial({ color: 0xffd66b }));
    strip.position.y = 0.12;
    S.group.add(strip);

    // 小车厢
    var carMat = new THREE.MeshStandardMaterial({ color: 0xc23a32, roughness: 0.5 });
    for (var c = 0; c < CAR_N; c++) {
      var car = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 1.2), carMat);
      car.castShadow = true;
      S.group.add(car);
      S.cars.push(car);
    }
    S.coaster.station = st0;
  }

  // ================= 碰撞 =================
  function addColliders() {
    var W = XF.world, ry0 = roofY();
    // 摩天轮底座
    if (W.addCircle) W.addCircle(R.ferris.cx, R.ferris.cz, 3.4, ry0 - 0.3, R.mallA.roofY + 11, 'r23_ferris');
    // 过山车站台 + 支撑柱
    if (W.addBox) W.addBox(S.coaster.station.x, S.coaster.station.z, 4.4, 3.4, ry0 - 0.3, ry0 + 1.1, 'r23_coaster');
    (S.coaster.supCols || []).forEach(function (c) {
      if (W.addBox) W.addBox(c.x, c.z, 0.55, 0.55, ry0 - 0.3, c.top, 'r23_coaster');
    });
    // 兜底：mall2 未挂时整片 amuse 屋顶可站立
    if (!R.mall2DeckReady && W.addBox) {
      var A = R.amuse;
      W.addBox((A.x0 + A.x1) / 2, (A.z0 + A.z1) / 2, A.x1 - A.x0, A.z1 - A.z0, ry0 - 0.3, ry0, 'r23_roof');
    }
    if (XF.player && XF.player.rebuildGrid) XF.player.rebuildGrid();
  }

  // ================= HUD / 面板 =================
  function ensureHud() {
    if (S.hud) return;
    var hud = document.createElement('div');
    hud.id = 'r23_hud';
    hud.style.cssText = 'position:fixed;top:14px;left:14px;z-index:60;pointer-events:none;font-family:inherit;color:#eaf6ff;' +
      'background:rgba(20,32,44,.72);border:1px solid rgba(120,200,255,.35);border-radius:10px;padding:10px 12px;min-width:190px;';
    hud.innerHTML = '<div class="r23_line" style="font-size:13px;font-weight:600;"></div>' +
      '<div class="r23_line" style="margin-top:4px;font-size:12px;"></div>' +
      '<div style="margin-top:6px;height:6px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden;"><div class="r23_bar" style="height:100%;width:0%;background:#66e0ff;"></div></div>';
    document.getElementById('ui').appendChild(hud);
    S.hud = hud;
  }
  function showHud(kind) {
    ensureHud();
    S.hud.style.display = '';
    S.hud.querySelector('.r23_line').textContent = kind === 'ferris' ? '🎡 摩天轮' : '🎢 过山车';
  }
  function hideHud() { if (S.hud) S.hud.style.display = 'none'; }

  function openPanel() {
    ensurePanel();
    S.panel.style.display = '';
  }
  function closePanel() { if (S.panel) S.panel.style.display = 'none'; }
  function ensurePanel() {
    if (S.panel) return;
    var p = document.createElement('div');
    p.id = 'r23_gate_panel';
    p.style.cssText = 'position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:61;background:rgba(24,36,48,.94);' +
      'border:1px solid rgba(120,200,255,.4);border-radius:14px;padding:16px 18px;color:#eaf6ff;min-width:230px;';
    var title = document.createElement('div');
    title.style.cssText = 'font-size:15px;font-weight:600;margin-bottom:10px;';
    title.textContent = '天台游乐场';
    p.appendChild(title);
    function btn(label, fn) {
      var b = document.createElement('button');
      b.style.cssText = 'display:block;width:100%;margin:6px 0;padding:8px 10px;border-radius:8px;border:1px solid rgba(120,200,255,.4);' +
        'background:#2c4256;color:#eaf6ff;font-size:13px;cursor:pointer;';
      b.textContent = label;
      b.addEventListener('click', fn);
      p.appendChild(b);
    }
    btn('🎡 摩天轮（20 元）', function () { choose('ferris'); });
    btn('🎢 过山车（25 元）', function () { choose('coaster'); });
    btn('回广场', function () { returnPlaza(); });
    document.getElementById('ui').appendChild(p);
    S.panel = p;
  }

  // ================= 乘坐流程 =================
  function choose(kind) {
    if (S.ride) return;
    if (!G().spend(PRICE[kind])) { toast('余额不足'); return; }
    startRide(kind);
  }

  function teleportToLanding() {
    var P = XF.player, L = R.roofLandingA;
    P.teleport(L.x, roofY(), L.z, P.yaw, true);
  }

  function startRide(kind) {
    S.ride = { kind: kind, t: 0, dur: DUR[kind], maxKmh: 0, elapsed: 0 };
    var P = XF.player;
    P.inputLocked = true; P.cameraLocked = true; P.camSnap = true;
    if (XF.input) XF.input.releaseLock();
    teleportToLanding();
    closePanel();
    showHud(kind);
  }

  function finishRide() {
    var ride = S.ride;
    if (!ride) return;
    S.ride = null;
    var P = XF.player;
    P.inputLocked = false; P.cameraLocked = false; P.camSnap = true;
    hideHud();

    // 状态落盘（state.r23 兜底）
    var st = G().state;
    st.r23 = st.r23 || {};
    var rd = st.r23.rides = st.r23.rides || { ferrisRides: 0, coasterRides: 0, coasterBestKmh: 0 };
    if (ride.kind === 'ferris') {
      rd.ferrisRides++;
      G().setFlag('r23_rode_ferris', true);
      toast('🎡 一圈结束！用时 ' + ride.elapsed.toFixed(1) + ' 秒');
    } else {
      rd.coasterRides++;
      rd.coasterBestKmh = Math.max(rd.coasterBestKmh, ride.maxKmh);
      G().setFlag('r23_rode_coaster', true);
      toast('🎢 一圈结束！最高 ' + Math.round(ride.maxKmh) + ' km/h · 用时 ' + ride.elapsed.toFixed(1) + ' 秒');
    }
  }

  function toast(msg) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg); }

  // 过山车：车厢沿曲线推进（上坡慢、下坡快）
  function updateCoaster(dt) {
    var c = S.coaster, len = c.curve.getLength();
    var ride = S.ride;
    // 速度按坡度调节
    var u = ride._u !== undefined ? ride._u : 0;
    var p = c.curve.getPointAt(u), t = c.curve.getTangentAt(u);
    var slope = t.y;
    var v = 6.5 * U.clamp(1 - 1.6 * slope, 0.45, 1.7);
    ride._u = (u + (v * dt) / len) % 1;
    ride.maxKmh = Math.max(ride.maxKmh, v * 3.6);

    var cam = XF.engine.camera;
    for (var i = 0; i < CAR_N; i++) {
      var ui = (ride._u + i / CAR_N) % 1;
      var cp = c.curve.getPointAt(ui);
      var car = S.cars[i];
      car.position.copy(cp);
      car.rotation.y = c.yaw[Math.floor(ui * SAMPLE_N) % SAMPLE_N];
      if (i === 0) {
        var back = t.clone().multiplyScalar(-2.4);
        cam.position.copy(cp).add(back);
        cam.position.y += 1.6;
        cam.lookAt(cp.x + t.x * 2, cp.y + 0.5, cp.z + t.z * 2);
      }
    }
    // HUD 数值
    var kmh = v * 3.6, height = Math.max(0, p.y - roofY());
    var gForce = U.clamp(1 + Math.abs(slope) * 0.6 + (v / 8) * 0.4, 0, 3);
    var bar = S.hud.querySelector('.r23_bar');
    S.hud.querySelectorAll('.r23_line')[1].textContent =
      '时速 ' + kmh.toFixed(1) + ' km/h · 高度 ' + height.toFixed(1) + ' m · G ' + gForce.toFixed(2);
    bar.style.width = (ride._u * 100).toFixed(1) + '%';
  }

  // 摩天轮：镜头坐进轿厢随轮转一圈
  function updateFerris(dt) {
    var ride = S.ride;
    var g = S.gondolas[0];
    var world = g.getWorldPosition(new THREE.Vector3());
    var cam = XF.engine.camera;
    var radial = world.clone().sub(S.wheel.position).normalize();
    cam.position.copy(world).add(new THREE.Vector3(0, 0.15, 0));
    cam.lookAt(world.clone().add(radial.multiplyScalar(2.2)));

    var height = Math.max(0, world.y - roofY());
    var remain = Math.max(0, ride.dur - ride.t);
    var bar = S.hud.querySelector('.r23_bar');
    S.hud.querySelectorAll('.r23_line')[1].textContent =
      '高度 ' + height.toFixed(1) + ' m · 剩余 ' + remain.toFixed(1) + ' s';
    bar.style.width = ((1 - remain / ride.dur) * 100).toFixed(1) + '%';
  }

  function tickRide(dt) {
    // 摩天轮空闲也缓慢旋转（低配：仅更新一个组的角度）
    if (S.wheel) S.wheel.rotation.x += dt * Math.PI * 2 / 60;
    if (!S.ride) return;
    var ride = S.ride;
    ride.t += dt; ride.elapsed += dt;
    if (ride.kind === 'coaster') updateCoaster(dt); else updateFerris(dt);
    // Esc / E 提前下乘
    var I = XF.input;
    if (I && (I.keyWas('Escape') || I.keyWas('KeyE'))) { finishRide(); return; }
    if (ride.t >= ride.dur) finishRide();
  }

  // ================= 交互点注册 =================
  function registerInteractables() {
    var G0 = G();
    G0.registerInteractable({
      id: 'r23_ride_gate', x: R.roofGate.x, z: R.roofGate.z, r: 4.2,
      label: '天台游乐场 · 摩天轮 / 过山车', action: openPanel
    });
    G0.registerInteractable({
      id: 'r23_ferris_ride', x: R.ferris.cx, z: R.ferris.cz, r: 3.2,
      label: '乘坐摩天轮（20元）', action: function () { choose('ferris'); }
    });
    G0.registerInteractable({
      id: 'r23_coaster_ride', x: S.coaster.station.x, z: S.coaster.station.z, r: 3.2,
      label: '乘坐过山车（25元）', action: function () { choose('coaster'); }
    });
    G0.registerInteractable({
      id: 'r23_roof_exit', x: R.roofLandingA.x, z: R.roofLandingA.z, r: 3.0,
      label: '回广场（E）', action: returnPlaza
    });
  }

  function returnPlaza() {
    var P = XF.player;
    closePanel();
    P.teleport(R.roofGate.x, 0.14, R.roofGate.z + 5, P.yaw, true);
    toast('已回到广场');
  }

  function init() {
    if (S.inited) return;
    S.group = new THREE.Group();
    buildFerris();
    buildCoaster();
    addColliders();
    var sc = scene();
    if (sc) sc.add(S.group);
    registerInteractables();
    S.inited = true;
  }

  // ---------- 自挂号：仅 play 且无过场/对话时推进；首帧 ready 后 init ----------
  XF.engine.register(function (dt) {
    try {
      if (!S.inited) {
        if (!XF.world.city || !XF.world.city.ready) return;
        if (!G() || G().mode !== 'play') return;
        if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return;
        if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return;
        init();
        return;
      }
      tickRide(dt);
    } catch (e) {
      if (!XF.engine._r23Err) { XF.engine._r23Err = true; console.error('rides.js:', e); }
    }
  });

  // 暴露给静态桩 harness / 调试
  XF.game.r23 = {
    init: init,
    price: PRICE,
    dur: DUR,
    choose: choose,
    get state() { return S; },
    get cars() { return S.cars; },
    get trackPoints() { return S.coaster.pts; },
    get colliders() { return XF.world.colliders; },
    startRide: startRide,
    finishRide: finishRide
  };
})();
