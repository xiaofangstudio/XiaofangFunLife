/* 小方趣生活 · 双主角系统（小方 / 方方）
 * - XF.player 始终指向当前受控主角；另一主角持有同构状态对象（duo.other()）。
 * - GTA 风格切换：镜头抬高拉远俯瞰 → 连续闪屏 → 落到另一主角身上，期间锁输入。
 * - 离控自主生活 AI：在家周边街区散步/逛街/张望；可被叫来跟随、赶路或原地等待。
 * - 同伴跟随：方方（另一主角）、方佳、方琪，保持侧后队形距离。
 * - 电话：拨号 / 接通 / 选项回应 / 可来电。
 * 本文件不改引擎渲染、光照、材质；不碰猫系统与 home.js。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.duo = XF.duo || {};
  var duo = XF.duo;

  var P = XF.player;

  // ---------- 状态字段（两身体对调时交换的纯量） ----------
  var FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'pitch', 'camDist', 'camDistTarget',
    'onGround', 'speed', 'hidden', 'firstPerson', 'camSnap', 'held'];

  function copyState(src, dst) {
    FIELDS.forEach(function (f) { dst[f] = src[f]; });
    dst.camPos = src.camPos.clone();
    dst.camLook = src.camLook.clone();
  }

  // ---------- 另一主角身体（方方） ----------
  var Q = {
    id: 'fangfang', label: '方方',
    x: -492, y: 0.06, z: 982, vx: 0, vy: 0, vz: 0,
    yaw: Math.PI, pitch: 0.2, camDist: 4.0, camDistTarget: 4.0,
    onGround: true, speed: 0, hidden: false, firstPerson: false, camSnap: true,
    radius: 0.33, height: 1.02,
    camPos: new THREE.Vector3(), camLook: new THREE.Vector3(),
    actor: null,
    mode: 'wander',          // wander | follow | arrive | wait
    stateText: '在散步',
    homeX: -492, homeZ: 982, tx: -492, tz: 982, moving: false, waitT: 2,
    followActive: true, _waitToast: false
  };
  duo.bodies = { fang: P, fangfang: Q };
  duo.activeId = 'fang';

  // P 始终是当前受控主角容器，Q 始终是离控主角容器；切换只交换两者状态
  duo.other = function () { return Q; };
  duo.body = function (id) { return duo.bodies[id] || null; };

  // ---------- 文案池 ----------
  var WANDER_TEXTS = ['正在逛街', '在街边张望', '在家附近晃悠', '在散步'];
  var WAIT_TEXTS = ['在便利店门口', '在家门口等着', '找了个地方歇脚'];
  var CHAT_POOL = [
    '今天天气不错，适合出去转转。',
    '我刚琢磨出一个小零件的做法，改天给你看。',
 '晚上想吃什么？我可以顺路带回去。',
    '你那边忙完了没？没忙完我就自己先逛啦。',
    '方岛这边新开的店挺多，有空一起去看看。'
  ];

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function toast(msg) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg, true); }

  // ---------- 切换条件 ----------
  duo.blockedReason = function () {
    var W = XF.world;
    if (!W) return null;
    if (W.interiors && W.interiors.current) return '室内不能切换主角';
    if (W.transit && W.transit.riding) return '乘坐空铁时不能切换主角';
    if (XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return '对话中不能切换主角';
    return null;
  };

  // ---------- 转场状态 ----------
  var RISE = 0.85, FLASH = 1.2, DROP = 0.95;
  duo.trans = { active: false, phase: 'rise', t: 0, swapped: false, targetId: null };

  duo.requestSwitch = function (id) {
    if (duo.trans.active) return false;
    if (!duo._force) {
      var reason = duo.blockedReason();
      if (reason) { toast(reason); return false; }
    }
    var target = id || (duo.activeId === 'fang' ? 'fangfang' : 'fang');
    if (target === duo.activeId) return false;
    duo.trans.active = true; duo.trans.phase = 'rise'; duo.trans.t = 0;
    duo.trans.swapped = false; duo.trans.targetId = target;
    P.inputLocked = true; P.cameraLocked = true;
    // R100：切换主角「特卡」——交换身体后目标角色的材质/着色器首次进入视野会现编编译（几百 ms 卡顿）。
    // 在转场开始时就先 compile 一次两人已挂的材质，并预热 shader，避免放下镜头时卡一下。
    try {
      var E0 = XF.engine, cam0 = E0 && E0.camera;
      if (E0 && E0.renderer && E0.renderer.compile && E0.scene && cam0) {
        E0.renderer.compile(E0.scene, cam0);
      }
    } catch (eC) { }
    if (duo.ui && duo.ui.flashReset) duo.ui.flashReset();
    return true;
  };

  function swapBodies() {
    var a = P, b = Q;
    FIELDS.forEach(function (f) { var t = a[f]; a[f] = b[f]; b[f] = t; });
    var ta = a.actor; a.actor = b.actor; b.actor = ta;
    ['camPos', 'camLook'].forEach(function (v) {
      var tx = a[v].x; a[v].x = b[v].x; b[v].x = tx;
      var ty = a[v].y; a[v].y = b[v].y; b[v].y = ty;
      var tz = a[v].z; a[v].z = b[v].z; b[v].z = tz;
    });
    // 手持物跟着人走：交换后把物件重新挂到各自的 actor 上
    [a, b].forEach(function (body) {
      var h = body.held;
      if (!h || !h.obj) return;
      if (h.obj.parent) h.obj.parent.remove(h.obj);
      if (body.actor && body.actor.group) body.actor.group.add(h.obj);
    });
    // 切到受控角色必须回到第三人称、角色可见、镜头不贴脸
    a.hidden = false; a.firstPerson = false;
    a.camDist = Math.max(a.camDist || 4, 3.4);
    a.camDistTarget = Math.max(a.camDistTarget || 4, 3.4);
    a.camSnap = b.camSnap = true;
    if (a.actor && a.actor.group) a.actor.group.visible = true;
  }

  // 离控主角的活动锚点必须跟着身份走：切到方方后，离控的是小方，锚点要回小方家
  function syncHomeAnchor() {
    var b = Q, fangfangControlled = duo.activeId === 'fangfang';
    b.homeX = fangfangControlled ? -560 : -492;
    b.homeZ = fangfangControlled ? 989 : 982;
    b.tx = b.homeX; b.tz = b.homeZ; b.moving = false; b.waitT = 2;
    b.mode = 'wander'; b._waitToast = false;
    b._sched = null; b._schedWalking = false; b._followT = 0;
    b.label = fangfangControlled ? '小方' : '方方';
    if (b.actor && b.actor.group) b.actor.group.visible = !b.hidden;
  }

  // ---------- 离控 AI：通用移动 ----------
  function aiMoveTo(b, tx, tz, speed, dt) {
    var dx = tx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz);
    if (d < 0.22) { b.speed = 0; return { arrived: true, blocked: false, d: d }; }
    var v = Math.min(speed, d * 1.4);
    var nx = b.x + dx / d * v * dt, nz = b.z + dz / d * v * dt;
    var res = P.resolveXZ(nx, nz, b.y);
    if (P.solidAt(res.x, b.y + 0.8, res.z)) return { arrived: false, blocked: true, d: d };
    b.x = res.x; b.z = res.z;
    var gy = P.supportHeight(b.x, b.z, b.y);
    if (gy < b.y - 2.2) gy = P.baseGround(b.x, b.z);
    if (gy > b.y + 0.5) gy = b.y;
    b.y += (gy - b.y) * Math.min(1, dt * 10);
    b.speed = v; b.yaw = Math.atan2(dx, dz);
    if (b.actor) {
      b.actor.group.position.set(b.x, b.y, b.z);
      b.actor.group.rotation.y = b.yaw;
      b.actor.update(dt, { speed: v });
    }
    return { arrived: false, blocked: false, d: d };
  }

  function idleAnim(b, dt) {
    b.speed = 0;
    if (b.actor) {
      b.actor.group.position.set(b.x, b.y, b.z);
      b.actor.update(dt, { speed: 0 });
    }
  }

  function clampWaypoint(x, z) {
    // 栖霞 17/18 号周边可活动范围（避墙/避海由碰撞与贴地再兜底）
    return {
      x: Math.max(-590, Math.min(-430, x)),
      z: Math.max(930, Math.min(1040, z))
    };
  }

  function wander(b, dt) {
    // R47：离控主角按自己的日程生活（上学/找朋友/回家/逛街），不再 24 小时黏在自家门口或玩家身边
    var sc = b._sched;
    if (sc && sc.hide) { b.moving = false; b._schedWalking = false; idleAnim(b, dt); return; }
    var ax = (sc && sc.anchorX != null) ? sc.anchorX : b.homeX;
    var az = (sc && sc.anchorZ != null) ? sc.anchorZ : b.homeZ;
    var wr = (sc && sc.radius) ? sc.radius : 8;
    var ad = Math.hypot(b.x - ax, b.z - az);
    if (ad > 24 + wr) {
      var pp = XF.player, ppd = pp ? Math.hypot(pp.x - b.x, pp.z - b.z) : 999;
      var targFar = pp ? Math.hypot(pp.x - ax, pp.z - az) : 999;
      b._schedMoveT = (b._schedMoveT || 0) + dt;
      var goTele = (ppd > 72) || (ad > 95 && ppd > 24) || (b._schedMoveT > 5.5 && targFar > 55) || (b._schedMoveT > 16);
      if (goTele) {
        // 玩家不在跟前（或目标远在别处、已走出几步）时切到日程锚点；避免 500m 全岛慢走，也避免在玩家眼前生硬瞬移
        var sx = ax, sz = az;
        if (P.resolveXZ) { var rz = P.resolveXZ(ax, az, b.y); sx = rz.x; sz = rz.z; }
        b.x = sx; b.z = sz; b.moving = false; b.waitT = 1.2; b._schedMoveT = 0; b._schedWalking = false;
        var gy0 = P.supportHeight(b.x, b.z, b.y);
        if (Math.abs(gy0 - b.y) > 2.2) gy0 = P.baseGround(b.x, b.z);
        b.y = gy0;
        if (b.actor) b.actor.group.position.set(b.x, b.y, b.z);
      } else {
        b.moving = true; b.tx = ax; b.tz = az; b._schedWalking = true;
      }
    } else b._schedMoveT = 0;
    b.waitT -= dt;
    if (b.moving) {
      var spd = b._schedWalking ? 2.8 : 1.5;
      var r = aiMoveTo(b, b.tx, b.tz, spd, dt);
      if (r.arrived || r.blocked) {
        b.moving = false; b._schedWalking = false; b.waitT = 2.5 + Math.random() * 4.5; b.stateText = pick(WAIT_TEXTS);
      }
    } else if (b.waitT <= 0) {
      var a = Math.random() * Math.PI * 2, rad = 2.5 + Math.random() * wr;
      var wx = ax + Math.cos(a) * rad, wz = az + Math.sin(a) * rad;
      var wp = sc ? { x: wx, z: wz } : clampWaypoint(wx, wz);
      b.tx = wp.x; b.tz = wp.z; b.moving = true; b._schedWalking = false; b.stateText = pick(WANDER_TEXTS);
    } else {
      idleAnim(b, dt);
    }
  }

  function followActive(b, dt) {
    var A = P;
    var d = Math.hypot(A.x - b.x, A.z - b.z);
    var interior = XF.world.interiors && XF.world.interiors.current;
    if (interior || Math.abs(A.y - b.y) > 3.5 || d > 30) {
      b.mode = 'wait'; b.stateText = '在原地等你';
      if (!b._waitToast) { toast(b.label + ' 太远了，在原地等你'); b._waitToast = true; }
      idleAnim(b, dt);
      return;
    }
    b._waitToast = false;
    var tx = A.x + Math.sin(A.yaw) * 1.85, tz = A.z + Math.cos(A.yaw) * 1.85;
    var speed = d > 6 ? 4.4 : 1.7;
    var r = aiMoveTo(b, tx, tz, speed, dt);
    b.stateText = d > 6 ? '正赶过来' : '跟着你';
    if (r.arrived) b.stateText = '跟着你';
  }

  function arriveActive(b, dt) {
    var A = P;
    var tx = A.x + Math.sin(A.yaw) * 1.6, tz = A.z + Math.cos(A.yaw) * 1.6;
    var r = aiMoveTo(b, tx, tz, 3.6, dt);
    b.stateText = '正赶过来';
    if (r.arrived) { b.mode = 'follow'; b.stateText = '跟着你'; }
  }

  function updateInactive(dt) {
    var b = duo.other();
    if (!b || !b.actor) return;
    if (b.mode === 'follow') followActive(b, dt);
    else if (b.mode === 'arrive') arriveActive(b, dt);
    else if (b.mode === 'wait') idleAnim(b, dt);
    else wander(b, dt);
    // 漫游模式兜底：离日程/家锚点过远（卡墙/滑出）就拉回锚点附近，避免走到地图外；
    // 玩家就在旁边看着时先不拉，让 wander 自己走过去，防止当面瞬移。
    if (b.mode === 'wander') {
      var sc = b._sched, ax = (sc && sc.anchorX != null) ? sc.anchorX : b.homeX, az = (sc && sc.anchorZ != null) ? sc.anchorZ : b.homeZ;
      var lim = 24 + ((sc && sc.radius) || 0);
      var hd = Math.hypot(b.x - ax, b.z - az);
      var pp = XF.player, ppd = pp ? Math.hypot(pp.x - b.x, pp.z - b.z) : 999;
      if (hd > lim && ppd > 72) {
        b.x = ax; b.z = az; b.moving = false; b.waitT = 2;
        var gy = P.supportHeight(b.x, b.z, b.y); if (Math.abs(gy - b.y) > 2.2) gy = P.baseGround(b.x, b.z); b.y = gy;
        b.actor.group.position.set(b.x, b.y, b.z);
      }
    }
    // 另一主角在世界里始终可见（除非被隐藏/按日程在校内上课）
    var schedHide = b._sched && b._sched.hide && b.mode === 'wander';
    b.actor.group.visible = !b.hidden && !schedHide;
  }

  // ---------- 同伴跟随（NPC：方佳 / 方琪） ----------
  var COMPANIONS = {
    fangjia: { label: '方佳', homeR: 1.2 },
    fangqi: { label: '方琪', homeR: 1.2 }
  };
  duo.followers = [
    { npcId: 'fangjia', mode: 'off' },
    { npcId: 'fangqi', mode: 'off' }
  ];

  function followerRec(npcId) { return XF.actors.npc && XF.actors.npc.get(npcId); }

  duo.setFollowerMode = function (npcId, mode) {
    var f = null;
    for (var i = 0; i < duo.followers.length; i++) if (duo.followers[i].npcId === npcId) f = duo.followers[i];
    if (!f) return;
    var rec = followerRec(npcId);
    f.mode = mode;
    if (mode === 'off') {
      if (rec) { rec.manual = false; rec.wanderR = COMPANIONS[npcId].homeR; rec.moving = false; rec.speed = 0; }
    } else if (rec) {
      rec.manual = true;
    }
  };

  function updateFollowers(dt) {
    var A = P, N = XF.actors.npc;
    if (!N) return;
    var interior = XF.world.interiors && XF.world.interiors.current;
    duo.followers.forEach(function (f) {
      var rec = N.get(f.npcId);
      if (!rec || rec.hidden) return;
      if (f.mode === 'off') return;
      rec.manual = true;
      if (f.mode === 'wait') { rec.speed = 0; rec.moving = false; return; }
      // follow
      var d = Math.hypot(A.x - rec.x, A.z - rec.z);
      if (interior || Math.abs(A.y - rec.y) > 2.5 || d > 30) { rec.speed = 0; rec.moving = false; return; }
      var tx = A.x + Math.sin(A.yaw) * 1.85, tz = A.z + Math.cos(A.yaw) * 1.85;
      var dx = tx - rec.x, dz = tz - rec.z, dd = Math.hypot(dx, dz);
      if (dd < 0.25) { rec.speed = 0; rec.moving = false; return; }
      var speed = d > 6 ? 4.2 : 1.6;
      var v = Math.min(speed, dd * 1.4);
      var nx = rec.x + dx / dd * v * dt, nz = rec.z + dz / dd * v * dt;
      var res = P.resolveXZ(nx, nz, rec.y);
      rec.x = res.x; rec.z = res.z;
      var gy = P.supportHeight(rec.x, rec.z, rec.y);
      if (gy > rec.y + 0.5) gy = rec.y;
      rec.y += (gy - rec.y) * Math.min(1, dt * 10);
      rec.ry = Math.atan2(dx, dz); rec.speed = v; rec.moving = true;
    });
  }

  // ---------- 电话 ----------
  duo.phone = { active: false, inT: 260, lastReply: '' };

  function describeLoc(b) {
    if (b.mode === 'follow') return '在你旁边';
    if (b.mode === 'arrive') return '正往你那边走';
    return '在家附近街上';
  }

  duo.replyWhere = function (b) {
    var t = '我' + describeLoc(b) + '呢，' + b.stateText + '。';
    duo.phone.lastReply = t; return t;
  };
  duo.replyMeet = function (b) {
    b.mode = 'arrive'; b._followT = 0; b._manualCompanion = false;
    var t = '好，我这就过来，在你附近碰头。';
    duo.phone.lastReply = t; return t;
  };
  duo.replyCome = function (b) {
    b.mode = 'follow'; b._waitToast = false; b._followT = 0; b._manualCompanion = false;
    var t = '等着，我马上到你身边！';
    duo.phone.lastReply = t; return t;
  };
  duo.replyChat = function (b) {
    var t = pick(CHAT_POOL);
    duo.phone.lastReply = t; return t;
  };

  duo._phoneReply = function (k) {
    var b = duo.other();
    if (k === 'where') return duo.replyWhere(b);
    if (k === 'meet') return duo.replyMeet(b);
    if (k === 'come') return duo.replyCome(b);
    return duo.replyChat(b);
  };
  // R42：电话全部走手机 UI（Nexus OS 26 Mobile 的「电话」App / 全屏来电页），旧 duo 弹窗永久废弃
  duo.openPhone = function () {
    var Ph = XF.ui && XF.ui.phone; if (!Ph) return;
    Ph.openPhone();
    Ph.openApp('phone');
  };
  duo.closePhone = function () {
    duo.phone.active = false;
    if (duo.ui && duo.ui.closePhone) duo.ui.closePhone();
    var Ph = XF.ui && XF.ui.phone;
    if (Ph && Ph._inCall && Ph._inCall()) Ph.endCall('hangup');
  };

  duo.incomingCall = function () {
    if (duo.trans.active) return;
    var Ph = XF.ui && XF.ui.phone;
    if (!Ph || !Ph.incomingCall) { return; }
    if (duo.phone.active) return; // 已在通话/来电中，不重复弹
    duo.phone.active = true;
    Ph._lastReply = '';
    var ok = Ph.incomingCall({ id: 'fangfang', name: '方方', num: '138-0000-0018' }, {
      onAnswer: function () { duo.phone.active = true; },
      onReply: function (k) { return duo._phoneReply(k); },
      onEnd: function () { duo.phone.active = false; duo.phone.inT = 230 + Math.random() * 160; },
      onDecline: function () {
        duo.phone.active = false; duo.phone.inT = 160 + Math.random() * 140;
        // 方方被拒接后发条短信过来，叙事上不冷场
        if (XF.ui && XF.ui.phone) XF.ui.phone.pushMessage('fangfang', '怎么不接电话？有空回我一下。', { title: '未接来电提醒', toast: false });
      }
    });
    if (!ok) duo.phone.active = false;
  };

  // ---------- 转场镜头 ----------
  function tickTransition(dt) {
    var tr = duo.trans, cam = XF.engine.camera;
    tr.t += dt;
    var b = P;
    if (tr.phase === 'rise') {
      var ox = b.x, oy = b.y + 13.5, oz = b.z;
      var k = 1 - Math.exp(-4.2 * dt);
      cam.position.x += (ox - cam.position.x) * k;
      cam.position.y += (oy - cam.position.y) * k;
      cam.position.z += (oz - cam.position.z) * k;
      cam.lookAt(b.x, b.y + 0.4, b.z);
      if (tr.t >= RISE) { tr.phase = 'flash'; tr.t = 0; }
    } else if (tr.phase === 'flash') {
      cam.position.set(b.x, b.y + 13.5, b.z);
      cam.lookAt(b.x, b.y + 0.4, b.z);
      if (!tr.swapped && tr.t > FLASH * 0.5) {
        swapBodies(); tr.swapped = true;
        duo.activeId = tr.targetId;
        syncHomeAnchor();
      }
      if (duo.debugHold) {
        if (duo.ui && duo.ui.flashShow) duo.ui.flashShow();
      } else {
        if (duo.ui && duo.ui.flashTick) duo.ui.flashTick(tr.t, FLASH);
        if (tr.t >= FLASH) {
          tr.phase = 'drop'; tr.t = 0;
          if (duo.ui && duo.ui.flashHide) duo.ui.flashHide();
        }
      }
    } else {
      var b3 = P;
      var cp = Math.cos(b3.pitch), sp = Math.sin(b3.pitch);
      var dx = Math.sin(b3.yaw) * cp, dy = sp, dz = Math.cos(b3.yaw) * cp;
      var wantDist = b3.camDist;
      var tx = b3.x, ty = b3.y + 0.92, tz = b3.z;
      var ox2 = tx + dx * wantDist, oy2 = ty + dy * wantDist, oz2 = tz + dz * wantDist;
      var k2 = 1 - Math.exp(-5.5 * dt);
      cam.position.x += (ox2 - cam.position.x) * k2;
      cam.position.y += (oy2 - cam.position.y) * k2;
      cam.position.z += (oz2 - cam.position.z) * k2;
      P.camLook.x += (tx - P.camLook.x) * k2;
      P.camLook.y += (ty - P.camLook.y) * k2;
      P.camLook.z += (tz - P.camLook.z) * k2;
      cam.lookAt(P.camLook.x, P.camLook.y, P.camLook.z);
      if (tr.t >= DROP) {
        tr.active = false;
        P.inputLocked = false; P.cameraLocked = false; P.camSnap = true;
      }
    }
  }

  // ---------- 主 tick（由 boot 注册） ----------
  duo.tick = function (dt) {
    // 保证电话入口在测试版/重开后仍在
    var gst = XF.game && XF.game.state;
    if (gst && gst.phone && gst.phone.installed && gst.phone.installed.indexOf('phone') < 0) {
      gst.phone.installed.push('phone');
    }
    if (!duo._callTest && /[?&]calltest=1/.test(location.search)) { duo._callTest = true; duo.phone.inT = 3; }
    if (duo._dbgPhone) { duo._dbgPhone = false; duo.openPhone(); }
    if (duo._dbgComp) { duo._dbgComp = false; if (duo.ui && duo.ui.openCompanion) duo.ui.openCompanion(); }
    if (duo._dbgTrans && !duo.trans.active) { duo._dbgTrans = false; duo.requestSwitch(); }
    updateInactive(dt);
    // R47：被电话叫来/顺路同行一段时间后，方方会自己回去过自己的生活，不会永远黏在玩家身后
    if (duo.activeId === 'fang' && Q) {
      if (Q.mode === 'follow' || Q.mode === 'arrive') {
        Q._followT = (Q._followT || 0) + dt;
        if (Q._followT > 150 && !Q._manualCompanion) {
          Q.mode = 'wander'; Q._followT = 0; Q.moving = false; Q.waitT = 0.6;
          Q.stateText = '回自己那边忙去了';
        }
      } else Q._followT = 0;
    }
    updateFollowers(dt);
    if (duo.trans.active) tickTransition(dt);
    // 来电计时：R42 只认手机里的通话状态，来电/通话期间绝不再计时、不叠弹
    var phCall = gst && gst.phone && gst.phone.call;
    if (!duo.phone.active && !duo.trans.active && !phCall) {
      duo.phone.inT -= dt;
      if (duo.phone.inT <= 0) {
        duo.phone.inT = 260 + Math.random() * 180;
        duo.incomingCall();
      }
    }
    if (duo.ui && duo.ui.refresh) duo.ui.refresh();
  };

  // ---------- 初始化（boot 场景就绪后调用一次） ----------
  duo.init = function (scene) {
    if (duo._inited) return;
    duo._inited = true;
    copyState(P, Q);
    Q.x = -492; Q.y = 0.06; Q.z = 982; Q.homeX = -492; Q.homeZ = 982; Q.tx = -492; Q.tz = 982;

    // 方方角色模型（复用档案外观）
    try {
      Q.actor = XF.actors.createFromProfile('fangfang');
      scene.add(Q.actor.group);
      Q.actor.group.position.set(Q.x, Q.y, Q.z);
    } catch (e) { console.error('[duo] actor init', e); }

    // 隐藏旧版常驻 NPC「方方」，避免两个方方同框
    var N = XF.actors.npc;
    if (N && N.get('fangfang')) { N.setVisible('fangfang', false); }

    registerCompanionInteractables();
    hookNearest();
    registerPhoneApp();

    // URL 调试参数：?duo=fangfang 直接把受控主角设为方方；?duoskip=1 同样跳过转场
    var q = {};
    try { location.search.replace(/[?&]([^=&]+)=?([^&]*)/g, function (m, k, v) { q[k] = decodeURIComponent(v || '1'); }); } catch (e) { }
    if (q.duo === 'fangfang' || q.duoskip === '1') {
      // 出生点：方方是栖霞 18 号门前，不是小方家车库，也不是社区中心
      Q.x = -492; Q.y = 0.06; Q.z = 982; Q.yaw = Math.PI; Q.pitch = 0.2;
      swapBodies(); duo.activeId = 'fangfang'; syncHomeAnchor(); P.camSnap = true;
      P.actor.group.position.set(P.x, P.y, P.z);
    }
    if (q.duocall === '1') { duo.phone.inT = 1.5; }
    // 无头验收调试入口
    duo._dbgPhone = q.duophone === '1';
    duo._dbgComp = q.duocomp === '1';
    duo._dbgTrans = q.duotrans === '1';
    duo._force = q.duotrans === '1';
    duo.debugHold = q.duohold === '1';
  };

  // ---------- 同伴交互点 ----------
  function companionPos(npcId) {
    if (npcId === 'fangfang') return { x: Q.x, y: Q.y, z: Q.z };
    var rec = followerRec(npcId);
    return rec ? { x: rec.x, y: rec.y, z: rec.z } : null;
  }

  function registerCompanionInteractables() {
    var G = XF.game;
    if (!G || !G.registerInteractable) return;
    var entries = [
      { id: 'duo_fangfang', npcId: null, label: '方方' },
      { id: 'duo_fangjia', npcId: 'fangjia', label: '方佳' },
      { id: 'duo_fangqi', npcId: 'fangqi', label: '方琪' }
    ];
    entries.forEach(function (e) {
      if (G.getInteractable(e.id)) return;
      G.registerInteractable({
        id: e.id, npcId: e.npcId, r: 2.8,
        label: e.label,
        getPos: function () { return companionPos(e.npcId); },
        action: function () { if (duo.ui && duo.ui.openCompanion) duo.ui.openCompanion(e.npcId); }
      });
    });
  }

  // 把指向同伴的就近交互改路由到我们的同伴面板（不动原 nearestInteractable 逻辑）
  function hookNearest() {
    var G = XF.game;
    if (!G || G._duoHooked) return;
    G._duoHooked = true;
    var orig = G.nearestInteractable;
    G.nearestInteractable = function () {
      var it = orig.call(G);
      if (it && it.npcId && (it.npcId === 'fangfang' || COMPANIONS[it.npcId])) {
        var mine = G.getInteractable('duo_' + it.npcId);
        if (mine) return mine;
      }
      return it;
    };
  }

  // ---------- 手机 App 入口 ----------
  function registerPhoneApp() {
    if (!XF.ui.phoneApps) return;
    if (!XF.ui.phoneApps.phone) {
      XF.ui.phoneApps.phone = {
        name: '电话',
        ic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
        bg: 'linear-gradient(135deg,#5ad0ff,#2b7fd4)', pre: true
      };
    }
    var st = XF.game && XF.game.state;
    if (st && st.phone && st.phone.installed && st.phone.installed.indexOf('phone') < 0) {
      st.phone.installed.push('phone');
    }
    // 电话 App 本体由 phone.js 提供；不覆盖 app_phone（覆盖会让 openApp→app_phone→openPhone 递归把自己关掉）
  }

  // 供 UI 层读取：另一主角状态
  duo.otherStatus = function () {
    var b = duo.other();
    var d = Math.hypot(P.x - b.x, P.z - b.z);
    var mt = b.mode === 'follow' ? '跟着你' : b.mode === 'arrive' ? '正赶过来' : b.mode === 'wait' ? '在原地等你' : '在散步';
    var label = duo.activeId === 'fang' ? '方方' : '小方';
    // 玩家跑去康岛/天空王国时，「离控主角」仍在栖霞街区；显示 8513m 只会让人以为 AI 跑飞了
    var far = d > 220;
    var distText = far ? '在自己的日程上' : (Math.round(d) + 'm');
    var text = b.stateText || mt;
    if (far && (b.mode === 'wander' || b.mode === 'wait')) text = b._sched && b._sched.hide ? '在学校上课' : (b.stateText || '在外面忙自己的事');
    return { id: duo.activeId === 'fang' ? 'fangfang' : 'fang', label: label, text: text, dist: distText, distM: d, mode: b.mode };
  };
})();
