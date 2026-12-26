/* R23 · 商场购物车加速滑行（E03 独占）
 * 场地：方岛中心商场 1F 中庭 / 主通道（interior 'mall_1f'）。
 * 玩法：取车点按 E 坐进购物车；W 蹬车加速 / 保持惯性，S 刹车，A/D 转向，
 * Space 漂移（横向摩擦骤降 + 车身倾斜 + 尾灯火花 + 连击分），Shift 跑/走切换（能量槽 0~100，
 * 耗 35/秒、松手回充，0.5s 内速度 ×1.6）。低摩擦惯性滑行：高速转向迟缓、松手滑很远。
 * 撞墙 / 货架减速回退。按 E 下车还原；切层 / 离开室内 / 切场景自动结束并清理。
 * 持久化：XF.game.state.r23.cart = { bestSpeedKmh, driftScore }；flag 'r23_cart_rode'。
 * 只读共享文件：interiors.js / player.js / input.js / props.js；本文件为唯一可写。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};

  // ---- 物理 / 手感参数（公开给静态桩 harness 断言） ----
  var C = {
    maxSpeed: 13.5,        // m/s 极速
    accel: 15.0,           // 蹬车纵向加速度
    brake: 20.0,           // 刹车减速度
    reverse: 2.5,          // 倒车上限
    drag: 0.30,            // 常态纵向阻力系数（低摩擦惯性）
    steerBase: 1.85,       // 基础转向角速度 rad/s
    steerSpeedK: 0.12,     // 高速转向迟缓系数
    lateralNorm: 3.2,      // 常态横向摩擦
    lateralDrift: 0.55,    // 漂移横向摩擦（骤降）
    sprintDrain: 35.0,     // 冲刺耗能 / 秒
    sprintRegen: 18.0,     // 松手回充 / 秒
    sprintMult: 1.6,      // 冲刺前向 ×1.6
    cartR: 0.5,            // 车体碰撞半径 m
    floorY: 0.02,          // 1F 地面高度
    halfX: 31.0,           // 室内边界（相对原点）
    halfZ: 17.0
  };

  // ---- 取车点（mall_1f 室内局部坐标；中庭/主通道旁，不堵门、不压既有交互点） ----
  var PICK_POINTS = [
    { id: 'r23_cart_pick_1', lx: -3.0, lz: 4.2, label: '坐进购物车 · 滑行（E）' },
    { id: 'r23_cart_pick_2', lx: 3.0, lz: -3.0, label: '坐进购物车 · 滑行（E）' },
    { id: 'r23_cart_pick_3', lx: 6.4, lz: 3.2, label: '坐进购物车 · 滑行（E）' }
  ];

  var K = {
    ready: false, active: false,
    x: 0, z: 0, yaw: 0, vx: 0, vz: 0, speed: 0, lat: 0,
    energy: 100, drifting: false, driftCombo: 0, driftScore: 0,
    bestSpeedKmh: 0, hud: null, itIds: [], prevInputLocked: false, prevCameraLocked: false
  };

  function toast(msg, ms) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg, ms || 2400); }

  function def() { var L = XF.world.interiors && XF.world.interiors.list; return L && L.mall_1f; }

  // 室内局部 → 世界坐标（origin 由 interiors.js 分配，运行时读取，不臆造）
  function toWorld(lx, lz) {
    var d = def(); var o = (d && d.origin) || { x: 0, z: 0 };
    return { x: o.x + lx, z: o.z + lz };
  }

  // ===================== 交互点注册（仅 mall_1f 室内激活） =====================
  function registerSpots() {
    if (!XF.game || !XF.game.registerInteractable) return;
    PICK_POINTS.forEach(function (pk) {
      if (XF.game.getInteractable && XF.game.getInteractable(pk.id)) return;
      var p = toWorld(pk.lx, pk.lz);
      var it = XF.game.registerInteractable({
        id: pk.id, interior: 'mall_1f',
        x: p.x, z: p.z, y: C.floorY + 0.9, r: 2.6,
        label: pk.label,
        action: function () { startSession(pk); }
      });
      K.itIds.push(pk.id);
    });
  }

  // ===================== HUD =====================
  function ensureHud() {
    if (K.hud) return;
    var hud = document.createElement('div');
    hud.id = 'r23_cart_hud';
    hud.style.cssText = 'position:fixed;top:14px;left:14px;z-index:900;pointer-events:none;' +
      'font-family:"Microsoft YaHei",system-ui,sans-serif;color:#eaf6ff;text-shadow:0 1px 2px rgba(0,0,0,.6);' +
      'background:rgba(18,32,44,.6);border:1px solid rgba(80,200,255,.35);border-radius:10px;padding:10px 14px;display:none;';
    hud.innerHTML =
      '<div style="font-size:17px;font-weight:700;">购物车滑行</div>' +
      '<div style="font-size:15px;margin-top:4px;">时速 <span id="r23_cart_spd">0</span> km/h</div>' +
      '<div style="margin-top:6px;width:150px;height:10px;background:rgba(255,255,255,.15);border-radius:6px;overflow:hidden;">' +
      '<div id="r23_cart_energy" style="height:100%;width:100%;background:linear-gradient(90deg,#2fd8ff,#7affd8);"></div></div>' +
      '<div style="font-size:13px;margin-top:4px;">漂移连击 ×<span id="r23_cart_combo">0</span> · 漂移分 <span id="r23_cart_score">0</span></div>' +
      '<div style="font-size:12px;opacity:.8;margin-top:4px;">W 加速 · S 刹车 · A/D 转向 · Space 漂移 · Shift 跑/走切换 · E 下车</div>';
    document.body.appendChild(hud);
    K.hud = hud;
  }
  function showHud() { if (K.hud) K.hud.style.display = 'block'; }
  function hideHud() { if (K.hud) K.hud.style.display = 'none'; }
  function refreshHud() {
    if (!K.hud) return;
    var sp = document.getElementById('r23_cart_spd');
    var en = document.getElementById('r23_cart_energy');
    var cb = document.getElementById('r23_cart_combo');
    var sc = document.getElementById('r23_cart_score');
    if (sp) sp.textContent = Math.round(K.speed * 3.6);
    if (en) en.style.width = Math.max(0, Math.min(100, K.energy)) + '%';
    if (cb) cb.textContent = K.driftCombo;
    if (sc) sc.textContent = Math.round(K.driftScore);
  }

  // ===================== 会话开关 =====================
  function loadState() {
    var st = (XF.game && XF.game.state) || {};
    st.r23 = st.r23 || {};
    if (!st.r23.cart) st.r23.cart = { bestSpeedKmh: 0, driftScore: 0 };
    K.bestSpeedKmh = st.r23.cart.bestSpeedKmh || 0;
    K.driftScore = st.r23.cart.driftScore || 0;
  }
  function saveState() {
    var st = (XF.game && XF.game.state) || {};
    if (!st.r23) st.r23 = {};
    st.r23.cart = { bestSpeedKmh: K.bestSpeedKmh, driftScore: K.driftScore };
  }

  function startSession(pk) {
    var P = XF.player;
    if (!P) return;
    K.prevInputLocked = !!P.inputLocked;
    K.prevCameraLocked = !!P.cameraLocked;
    var p = pk ? toWorld(pk.lx, pk.lz) : { x: P.x, z: P.z };
    K.x = p.x; K.z = p.z; K.yaw = P.yaw || 0;
    K.vx = 0; K.vz = 0; K.speed = 0; K.lat = 0;
    K.energy = 100; K.drifting = false; K.driftCombo = 0;
    P.inputLocked = true; P.cameraLocked = true; P.firstPerson = false; P.hidden = false;
    P.vx = 0; P.vz = 0;
    K.active = true;
    ensureHud(); showHud(); refreshHud();
  }

  function endSession(auto) {
    if (!K.active) return;
    var P = XF.player;
    K.active = false;
    // 结算持久化
    K.bestSpeedKmh = Math.max(K.bestSpeedKmh, Math.round(K.speed * 3.6));
    saveState();
    if (XF.game) XF.game.setFlag('r23_cart_rode', true);
    if (P) {
      P.inputLocked = K.prevInputLocked;
      P.cameraLocked = K.prevCameraLocked;
      P.vx = 0; P.vz = 0; P.camSnap = true;
    }
    hideHud();
    if (!auto) toast('已下车 · 本次极速 ' + K.bestSpeedKmh + ' km/h · 漂移分 ' + Math.round(K.driftScore), 2800);
  }

  // ===================== 碰撞：室内墙体 / 货架（圆-矩形回退，撞墙减速） =====================
  function collide(x, z) {
    var out = { x: x, z: z, hit: false };
    var d = def(); var o = (d && d.origin) || { x: 0, z: 0 };
    var cols = (XF.world && XF.world.colliders) || [];
    var r = C.cartR;
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      if (c.minY === undefined || c.maxY === undefined) continue;
      if (!(c.minY < C.floorY + 0.35 && c.maxY > C.floorY)) continue; // 只判本层
      if (c.type === 'box') {
        var nx = Math.max(c.minX, Math.min(x, c.maxX));
        var nz = Math.max(c.minZ, Math.min(z, c.maxZ));
        var dx = x - nx, dz = z - nz;
        var dd = dx * dx + dz * dz;
        if (dd < r * r) {
          if (dd > 1e-9) {
            var dlen = Math.sqrt(dd);
            out.x = nx + dx / dlen * r;
            out.z = nz + dz / dlen * r;
          } else {
            // 圆心在盒内：沿最小穿透轴推出
            var pushL = x - c.minX, pushR = c.maxX - x, pushB = z - c.minZ, pushT = c.maxZ - z;
            var m = Math.min(pushL, pushR, pushB, pushT);
            if (m === pushL) out.x = c.minX - r; else if (m === pushR) out.x = c.maxX + r;
            if (m === pushB) out.z = c.minZ - r; else if (m === pushT) out.z = c.maxZ + r;
          }
          out.hit = true;
        }
      } else if (c.type === 'circle') {
        var cx = c.x, cz = c.z, cr = (c.r || 0) + r;
        var ddx = x - cx, ddz = z - cz, d2 = ddx * ddx + ddz * ddz;
        if (d2 < cr * cr) {
          var dl = Math.sqrt(d2) || 0.001;
          out.x = cx + ddx / dl * cr; out.z = cz + ddz / dl * cr;
          out.hit = true;
        }
      }
    }
    // 室内硬边界（相对原点）
    if (out.x < o.x - C.halfX) { out.x = o.x - C.halfX; out.hit = true; }
    if (out.x > o.x + C.halfX) { out.x = o.x + C.halfX; out.hit = true; }
    if (out.z < o.z - C.halfZ) { out.z = o.z - C.halfZ; out.hit = true; }
    if (out.z > o.z + C.halfZ) { out.z = o.z + C.halfZ; out.hit = true; }
    return out;
  }

  // ===================== 物理步进（公开给 harness 直接调用断言） =====================
  function step(dt) {
    var I = XF.input;
    var fwd = !!(I && (I.isDown('forward') || I.keys['KeyW'] || I.keys['ArrowUp']));
    var back = !!(I && (I.isDown('back') || I.keys['KeyS'] || I.keys['ArrowDown']));
    var left = !!(I && (I.isDown('left') || I.keys['KeyA'] || I.keys['ArrowLeft']));
    var right = !!(I && (I.isDown('right') || I.keys['KeyD'] || I.keys['ArrowRight']));
    var drift = !!(I && (I.isDown('jump') || I.keys['Space']));
    var sprint = !!(I && (I.isDown('run') || I.keys['ShiftLeft'] || I.keys['ShiftRight']));

    // 前向 / 右向（与 player.js 同一约定）
    var fx = -Math.sin(K.yaw), fz = -Math.cos(K.yaw);
    var rx = Math.cos(K.yaw), rz = -Math.sin(K.yaw);

    // 能量槽：冲刺耗能，松手/刹车回充
    var boosting = sprint && K.energy > 0;
    if (boosting) K.energy = Math.max(0, K.energy - C.sprintDrain * dt);
    else K.energy = Math.min(100, K.energy + C.sprintRegen * dt);

    // 纵向速度
    if (fwd) K.speed += C.accel * (boosting ? C.sprintMult : 1) * dt;
    else if (back) { if (K.speed > 0.5) K.speed -= C.brake * dt; else K.speed -= C.reverse * dt; }
    // 常态低摩擦惯性：松手缓慢减速
    K.speed -= C.drag * K.speed * dt;
    K.speed = Math.max(-C.reverse, Math.min(C.maxSpeed, K.speed));

    // 转向：速度越高转向越迟缓
    var steer = (right ? 1 : 0) - (left ? 1 : 0);
    var sr = C.steerBase / (1 + Math.abs(K.speed) * C.steerSpeedK);
    K.yaw += steer * sr * dt * (K.speed >= 0 ? 1 : -1);

    // 漂移：横向摩擦骤降，保留侧向速度；连击累计
    var latFriction = drift ? C.lateralDrift : C.lateralNorm;
    K.lat = K.lat * Math.max(0, 1 - latFriction * dt);
    if (drift && Math.abs(K.speed) > 3.0) {
      K.drifting = true;
      K.driftCombo += dt * (2 + Math.abs(K.speed) * 0.4);
      K.driftScore += dt * (1 + Math.abs(K.speed) * 0.6);
    } else {
      K.drifting = false;
      K.driftCombo = Math.max(0, K.driftCombo - dt * 3);
    }

    // 合成速度向量：前向 + 侧向
    K.vx = K.speed * fx + K.lat * rx;
    K.vz = K.speed * fz + K.lat * rz;

    var nx = K.x + K.vx * dt;
    var nz = K.z + K.vz * dt;
    var hit = collide(nx, nz);
    if (hit.hit) {
      K.x = hit.x; K.z = hit.z;
      K.speed *= 0.55; K.lat *= 0.45;
      K.vx = K.speed * fx + K.lat * rx;
      K.vz = K.speed * fz + K.lat * rz;
    } else {
      K.x = nx; K.z = nz;
    }

    K.speed = Math.sqrt(K.vx * K.vx + K.vz * K.vz);
    K.bestSpeedKmh = Math.max(K.bestSpeedKmh, Math.round(K.speed * 3.6));

    // 接管玩家位置与相机
    var P = XF.player;
    if (P) {
      P.x = K.x; P.z = K.z; P.y = C.floorY; P.yaw = K.yaw;
      P.vx = K.vx; P.vz = K.vz;
    }
    var cam = (XF.engine && XF.engine.camera);
    if (cam) {
      var back = boosting ? 5.6 : 5.0;
      cam.position.set(K.x - fx * back, C.floorY + 2.0, K.z - fz * back);
      cam.lookAt(K.x + fx * 4, C.floorY + 1.2, K.z + fz * 4);
      var fov = 68 + Math.min(10, K.speed * 0.7);
      if (Math.abs(cam.fov - fov) > 0.3) { cam.fov = fov; cam.updateProjectionMatrix(); }
    }
    refreshHud();
  }

  // ===================== 主循环（自挂号） =====================
  function ready() {
    if (!XF.game || (XF.game.mode !== 'play' && XF.game.mode !== 'explore')) return false;
    if (!XF.world || !XF.world.city || !XF.world.city.ready) return false;
    if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return false;
    if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return false;
    return true;
  }

  loadState();
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function (dt) {
      try {
        if (!ready()) return;
        if (!K.ready) { registerSpots(); K.ready = true; }

        // 离开商场 / 切层 / 切场景：自动结束并清理
        var cur = XF.world.interiors && XF.world.interiors.current;
        if (K.active && (!cur || cur.id !== 'mall_1f')) { endSession(true); return; }

        if (K.active) {
          var I = XF.input;
          if (I && (I.wasPressed('interact') || I.just['KeyE'])) { endSession(false); return; }
          step(dt);
        }
      } catch (e) {
        if (XF.world && XF.world._r23cartErr === undefined) XF.world._r23cartErr = String(e && e.stack || e);
      }
    });
  }

  // ---- 静态桩 harness / 调试钩子 ----
  XF.__r23cart = {
    C: C, PICK_POINTS: PICK_POINTS,
    state: K, loadState: loadState, saveState: saveState,
    startSession: startSession, endSession: endSession,
    step: step, collide: collide, toWorld: toWorld, registerSpots: registerSpots
  };
})();
