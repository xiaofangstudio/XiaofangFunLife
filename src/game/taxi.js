/* 小方趣生活 · 飞驰出行（出租车）
 * - 手机 App「飞驰出行」选目的地 → 车沿真实路网开到玩家身边 → 按 E 上车 → 沿路网真实行驶到目的地 → 计价扣费
 * - 乘坐复用 transport 的车厢系统（P.riding + rideUpdate）：能在车里走动、靠近座位按 E 坐
 * - 路网来自 XF.data.roads（东西/南北正交网格），Dijkstra 找最优路口路径
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var U = XF.util;
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  function lerpAngle(a, b, t) { var d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

  var TF = { state: 'idle', dest: null, pickup: null, path: null, wp: 0, speed: 0, yaw: 0, fare: 0, riddenM: 0, waitT: 0, arriveT: 0, _built: false };
  XF.game = XF.game || {};
  XF.game.taxi = TF;

  // ---------------- 路网 ----------------
  var EW = [], NS = [], _skyRoads = false;
  function roadInit() {
    if (!EW.length) {
      (XF.data.roads || []).forEach(function (r) {
        if (r.id === 'fangdao') return; // 大道太宽、穿过中央广场，出租车不走
        (r.dir === 'ew' ? EW : NS).push(r);
      });
    }
    // 天空王国：小说 3 里无人驾驶出租车是常态，云基道路网直接并入叫车寻路
    if (!_skyRoads) {
      var EX = XF.world && XF.world.skyExpanse;
      if (EX && EX.roads && EX.roads.length) {
        EX.roads.forEach(function (r) { (r.dir === 'ew' ? EW : NS).push(r); });
        _skyRoads = true;
      }
    }
  }
  function onRoad(r, x, z) {
    if (r.dir === 'ew') return x >= r.from - 4 && x <= r.to + 4;
    return z >= r.from - 4 && z <= r.to + 4;
  }
  function snapRoad(x, z) {
    roadInit();
    var best = null, bd = 1e18;
    EW.forEach(function (r) { var d = Math.abs(z - r.pos); if (d < bd && onRoad(r, x, z)) { bd = d; best = { x: clamp(x, r.from, r.to), z: r.pos, r: r }; } });
    NS.forEach(function (r) { var d = Math.abs(x - r.pos); if (d < bd && onRoad(r, x, z)) { bd = d; best = { x: r.pos, z: clamp(z, r.from, r.to), r: r }; } });
    if (!best) { // 网格外：就近投影到最近的线段
      EW.forEach(function (r) { var d = Math.abs(z - r.pos), dx = Math.max(r.from - x, x - r.to, 0); var dd = d * d + dx * dx; if (dd < bd) { bd = dd; best = { x: clamp(x, r.from, r.to), z: r.pos, r: r }; } });
      NS.forEach(function (r) { var d = Math.abs(x - r.pos), dz = Math.max(r.from - z, z - r.to, 0); var dd = d * d + dz * dz; if (dd < bd) { bd = dd; best = { x: r.pos, z: clamp(z, r.from, r.to), r: r }; } });
    }
    return best;
  }
  // 交点图：节点 = 路口 + 起终点；Dijkstra
  function planPath(ax, az, bx, bz) {
    roadInit();
    var A = snapRoad(ax, az), B = snapRoad(bx, bz);
    var nodes = [{ x: A.x, z: A.z }, { x: B.x, z: B.z }]; // 0=A 1=B
    var i, j;
    EW.forEach(function (e) {
      NS.forEach(function (n) {
        if (e.pos >= n.from - 4 && e.pos <= n.to + 4 && n.pos >= e.from - 4 && n.pos <= e.to + 4) {
          nodes.push({ x: n.pos, z: e.pos });
        }
      });
    });
    function edgeOn(list, cross) { // 同一条路上相邻节点连边（cross=true 为南北路：节点共享同一 x）
      for (i = 0; i < list.length; i++) for (j = i + 1; j < list.length; j++) {
        var a = list[i], b = list[j];
        var same = cross ? (a.x === b.x) : (a.z === b.z);
        if (!same) continue;
        var d = Math.abs(cross ? (a.z - b.z) : (a.x - b.x));
        adj[a.n].push({ v: b.n, w: d }); adj[b.n].push({ v: a.n, w: d });
      }
    }
    // 标记每个节点在哪条路上（ew: z==pos；ns: x==pos）
    var byE = {}, byN = {};
    nodes.forEach(function (p, k) { p.n = k; });
    nodes.forEach(function (p) {
      EW.forEach(function (r) { if (Math.abs(p.z - r.pos) < 0.01 && p.x >= r.from - 4 && p.x <= r.to + 4) (byE[r.id] = byE[r.id] || []).push(p); });
      NS.forEach(function (r) { if (Math.abs(p.x - r.pos) < 0.01 && p.z >= r.from - 4 && p.z <= r.to + 4) (byN[r.id] = byN[r.id] || []).push(p); });
    });
    var adj = nodes.map(function () { return []; });
    for (var id in byE) edgeOn(byE[id], false);
    for (var id2 in byN) edgeOn(byN[id2], true);
    // Dijkstra
    var dist = nodes.map(function () { return 1e18; }), prev = nodes.map(function () { return -1; }), done = nodes.map(function () { return false; });
    dist[0] = 0;
    for (var it = 0; it < nodes.length; it++) {
      var u = -1, ud = 1e18;
      for (i = 0; i < nodes.length; i++) if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; }
      if (u < 0 || u === 1) break;
      done[u] = true;
      adj[u].forEach(function (e) { if (dist[u] + e.w < dist[e.v]) { dist[e.v] = dist[u] + e.w; prev[e.v] = u; } });
    }
    var path = [], c = 1;
    while (c >= 0) { path.unshift({ x: nodes[c].x, z: nodes[c].z }); if (c === 0) break; c = prev[c]; }
    if (path.length < 2) path = [{ x: A.x, z: A.z }, { x: B.x, z: B.z }];
    return path;
  }
  function pathLen(p) { var L = 0; for (var i = 1; i < p.length; i++) L += Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z); return L; }

  // ---------------- 车辆 ----------------
  function groundY(x, z) {
    var S = XF.world && XF.world.skycity;
    if (S && S.contains && S.contains(x, z)) {
      var sy = S.floorAt(x, z);
      if (sy > -79) return sy;
    }
    try { return XF.world.city.groundHeight(x, z); } catch (e) { return 0.14; }
  }
  function buildCar() {
    if (TF._built) return;
    var sc = XF.engine.scene;
    var g = new THREE.Group();
    function sb(w, h, d, x, y, z, mat, cast) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (cast) m.castShadow = true; g.add(m); return m; }
    var yellow = new THREE.MeshStandardMaterial({ color: 0xf7c520, roughness: 0.42, metalness: 0.1 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x1c2226, roughness: 0.6 });
    var glass = new THREE.MeshStandardMaterial({ color: 0x9fd6ea, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.45, depthWrite: false });
    var steel = new THREE.MeshStandardMaterial({ color: 0xcdd6dc, roughness: 0.35, metalness: 0.75 });
    var white = new THREE.MeshStandardMaterial({ color: 0xf6f8f9, roughness: 0.7 });
    // 车身：底盘 / 车体 / 车顶
    sb(1.9, 0.18, 4.7, 0, 0.44, 0, dark, true);
    sb(1.86, 0.62, 4.5, 0, 0.84, 0, yellow, true);
    sb(1.7, 0.58, 2.3, 0, 1.44, -0.25, yellow, true);
    // 车窗
    sb(1.72, 0.4, 2.12, 0, 1.5, -0.25, glass);
    sb(1.6, 0.42, 0.04, 0, 1.48, 1.28, glass);
    sb(1.6, 0.42, 0.04, 0, 1.48, -1.42, glass);
    // 前脸 / 尾灯 / 保险杠
    sb(1.86, 0.34, 0.12, 0, 0.86, 2.26, dark); sb(1.86, 0.34, 0.12, 0, 0.86, -2.26, dark);
    sb(0.36, 0.1, 0.05, -0.6, 1.0, 2.32, white); sb(0.36, 0.1, 0.05, 0.6, 1.0, 2.32, white);
    sb(0.4, 0.1, 0.05, -0.6, 1.0, -2.33, new THREE.MeshStandardMaterial({ color: 0xd84040, roughness: 0.4 }));
    sb(0.4, 0.1, 0.05, 0.6, 1.0, -2.33, new THREE.MeshStandardMaterial({ color: 0xd84040, roughness: 0.4 }));
    // 顶灯 TAXI 牌
    var tex = XF.world.mats.textTexture('TAXI · 飞驰出行', { w: 320, h: 72, bg: '#101418', fg: '#ffd94a', size: 40 });
    var top = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.22), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }));
    top.position.set(0, 1.82, 0.6); g.add(top);
    sb(0.9, 0.2, 0.2, 0, 1.8, 0.6, dark);
    // 座椅（后排两座，玩家可坐）
    [-0.5, 0.5].forEach(function (sx) { sb(0.66, 0.12, 0.56, sx, 1.02, -1.0, dark); sb(0.66, 0.5, 0.1, sx, 1.3, -1.28, dark); });
    // 方向盘 + 仪表台
    sb(0.9, 0.3, 0.4, -0.5, 1.18, 1.1, dark);
    var wh = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 14), dark); wh.position.set(-0.5, 1.3, 0.86); wh.rotation.x = 0.5; g.add(wh);
    // R67：副驾真车门（铰链在前缘，上车时向外摆开再关上）+ 驾驶座师傅
    var doorPivot = new THREE.Group();
    doorPivot.position.set(0.94, 0, 1.15);
    var dp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 1.14), yellow);
    dp.position.set(0, 1.44, -0.57); dp.castShadow = true; doorPivot.add(dp);
    var dg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.40, 0.90), glass);
    dg.position.set(0, 1.90, -0.57); doorPivot.add(dg);
    var dh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.16), steel);
    dh.position.set(0.03, 1.46, -0.96); doorPivot.add(dh);
    g.add(doorPivot);
    TF.door = doorPivot;
    try {
      if (XF.actors && XF.actors.FangActor) {
        var drv = new XF.actors.FangActor({ name: '出租车师傅', color: 0x3c8fc8, scale: 0.82, hair: 'short', hairColor: 0x262c34 });
        drv.group.position.set(-0.5, 0.88, 0.52);
        drv.group.rotation.y = 0;
        g.add(drv.group);
        TF.driver = drv;
      }
    } catch (e) {}
    // 车轮
    [[-0.86, 1.45], [0.86, 1.45], [-0.86, -1.5], [0.86, -1.5]].forEach(function (w) {
      var wm = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 12), dark);
      wm.rotation.z = Math.PI / 2; wm.position.set(w[0], 0.33, w[1]); g.add(wm);
      var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 8), steel);
      hub.rotation.z = Math.PI / 2; hub.position.set(w[0], 0.33, w[1]); g.add(hub);
    });
    g.visible = false;
    g.name = 'taxi_car';
    g.userData.noFreeze = 1;   // R67：绝不让静态矩阵冻结把行驶中的出租车钉死在原地
    sc.add(g);
    TF.car = g;
    TF._rt = {
      id: 'taxi_ride', kind: 'car', name: '出租车', bw: 0.62, bl: 1.5, floorY: 0.86,
      // R63：cabin 必须指向车体——此前缺失，transport.rideUpdate 每帧直接 return，
      // 玩家位置/相机全程无人接管，冻在上车瞬间的姿势（站在车顶就冻在车顶、视角锁死）
      cabin: TF.car,
      seats: [
        { x: -0.5, z: -1.0, y: 1.08, yaw: Math.PI },   // 后排左
        { x: 0.5, z: -1.0, y: 1.08, yaw: Math.PI },    // 后排右
        { x: 0.5, z: 0.55, y: 1.08, yaw: Math.PI }     // 前排乘客位（默认上车坐这里，看窗外）
      ]
    };
    TF._built = true;
  }

  // ---------------- 计价 ----------------
  TF.quote = function (ax, az, bx, bz) {
    var d = Math.hypot(bx - ax, bz - az);
    var S = XF.world && XF.world.skycity, sky = !!(S && S.contains && S.contains(ax, az));
    var base = sky ? 12 : 8, rate = sky ? 1.6 : 1.8;
    var fare = Math.round(base + Math.max(0, d - 2000) / 1000 * rate);
    return { dist: d, fare: fare, roadKm: 0, sky: sky };
  };

  // ---------------- 状态机 ----------------
  TF.hail = function (poi) {
    var P = XF.player;
    if (!P || TF.state !== 'idle') return false;
    if (XF.world.kangdao && XF.world.kangdao.contains && XF.world.kangdao.contains(P.x, P.z)) { toast('康岛内部没有出租车，坐观光接驳车或缆车吧'); return false; }
    var SKY = XF.world && XF.world.skycity, inSky = !!(SKY && SKY.contains && SKY.contains(P.x, P.z));
    if (P.y > 150 && !inSky) { toast('云上真空列车车厢里叫不到车，到站再叫吧'); return false; }
    var st = XF.game.state;
    var q = TF.quote(P.x, P.z, poi.x, poi.z), minFare = q.sky ? 12 : 8;
    if (st && st.money < minFare) { toast('方币不够，起步价都要 ' + minFare + ' 块…'); return false; }
    buildCar();
    TF.dest = { x: poi.x, z: poi.z, name: poi.name || poi.sub || '目的地' };
    TF.fare = Math.max(minFare, q.fare);
    TF.pickup = snapRoad(P.x, P.z);
    // 出发点：离玩家 260~420m 的路上，看起来像「从别处开过来」
    var ang = Math.random() * Math.PI * 2, dd = 260 + Math.random() * 160;
    var sx = P.x + Math.cos(ang) * dd, sz = P.z + Math.sin(ang) * dd;
    var start = snapRoad(sx, sz);
    TF.path = planPath(start.x, start.z, TF.pickup.x, TF.pickup.z);
    TF.wp = 0; TF.speed = 0; TF.state = 'coming'; TF.cameFrom = start;
    TF.car.visible = true;
    TF.car.position.set(start.x, groundY(start.x, start.z) + 0.14, start.z);
    var a0 = TF.path[1] || TF.path[0];
    TF.yaw = Math.atan2(a0.x - start.x, a0.z - start.z);
    TF.car.rotation.y = TF.yaw;
    toast('🚕 已叫到车，师傅正沿 ' + roadName(TF.path) + ' 过来，约 ' + Math.max(4, Math.round(TF.eta())) + ' 秒');
    if (XF.game && XF.game.rideNotify) XF.game.rideNotify('飞驰出行 · 已叫车', '司机正沿 ' + roadName(TF.path) + ' 赶来，约 ' + Math.max(4, Math.round(TF.eta())) + ' 秒到达上车点', { target: 'taxi' });
    return true;
  };
  function roadName(path) { return '就近道路'; }
  TF.cancel = function () {
    if (TF.state === 'riding') return false;
    TF._board = null;
    if (XF.player) { XF.player.animOverride = null; XF.player.inputLocked = false; }
    if (TF.door) TF.door.rotation.y = 0;
    TF.state = 'idle'; TF.path = null; if (TF.car) TF.car.visible = false;
    toast('已取消叫车');
    return true;
  };
  TF.eta = function () {
    if (TF.state === 'coming') {
      var L = 0; for (var i = TF.wp; i < TF.path.length - 1; i++) L += Math.hypot(TF.path[i + 1].x - TF.path[i].x, TF.path[i + 1].z - TF.path[i].z);
      return L / 11;
    }
    if (TF.state === 'riding') { var L2 = 0; for (var k = TF.wp; k < TF.path.length - 1; k++) L2 += Math.hypot(TF.path[k + 1].x - TF.path[k].x, TF.path[k + 1].z - TF.path[k].z); return L2 / 11; }
    return 0;
  };
  TF.status = function () {
    return { state: TF.state, dest: TF.dest, fare: TF.fare, eta: Math.ceil(TF.eta()), money: XF.game.state ? XF.game.state.money : 0 };
  };

  // R67：真实上车动作——走向副驾 → 推开副驾车门 → 弯腰坐进前排 → 关门 → 第一人称出发
  TF._board = null;
  function carLocalToWorld(lx, lz) {
    var cs = Math.cos(TF.yaw), sn = Math.sin(TF.yaw);
    return { x: TF.car.position.x + lx * cs + lz * sn, z: TF.car.position.z - lx * sn + lz * cs };
  }
  function startBoardAnim() {
    var P = XF.player;
    if (!P || P.riding || TF.state !== 'waiting' || TF._board) return;
    var door = carLocalToWorld(1.55, 0.45);
    var seat = carLocalToWorld(TF._rt.seats[2].x, TF._rt.seats[2].z);
    var d0 = Math.hypot(door.x - P.x, door.z - P.z);
    var walkDur = clamp(d0 / 3.2, 0.30, 1.30);
    TF._board = {
      t: 0, phase: 'walk', walkDur: walkDur, enterDur: 0.62,
      x0: P.x, y0: P.y, z0: P.z,
      door: door, seat: seat,
      gyDoor: groundY(door.x, door.z) + 0.14,
      gySeat: TF.car.position.y + TF._rt.seats[2].y - 0.14,
      faceDoor: Math.atan2(door.x - P.x, door.z - P.z)
    };
    P.inputLocked = true;
    P.firstPerson = false;
    P.hidden = false;
    P.vx = P.vy = P.vz = 0;
    if (P.actor) P.actor.group.visible = true;
    P.animOverride = updateBoardAnim;
    sfx('door');
  }
  function updateBoardAnim(dt) {
    var B = TF._board, P = XF.player;
    if (!B || !P) { if (P) { P.animOverride = null; P.inputLocked = false; } return; }
    B.t += dt;
    if (P.actor) P.actor.group.visible = true;
    if (B.phase === 'walk') {
      var t = clamp(B.t / B.walkDur, 0, 1);
      var e = t * t * (3 - 2 * t);
      P.x = B.x0 + (B.door.x - B.x0) * e;
      P.z = B.z0 + (B.door.z - B.z0) * e;
      P.y = B.y0 + (B.gyDoor - B.y0) * e;
      P.yaw = lerpAngle(P.yaw, B.faceDoor + Math.PI, 1 - Math.exp(-12 * dt));
      if (P.actor) {
        P.actor.group.position.set(P.x, P.y, P.z);
        P.actor.group.rotation.y = B.faceDoor;
        P.actor.update(dt, { speed: 3.2, onGround: true });
      }
      if (TF.door) TF.door.rotation.y = -1.15 * clamp((t - 0.4) / 0.6, 0, 1);
      if (t >= 1) { B.phase = 'enter'; B.t = 0; sfx('door'); }
    } else {
      var t2 = clamp(B.t / B.enterDur, 0, 1);
      var e2 = t2 * t2 * (3 - 2 * t2);
      P.x = B.door.x + (B.seat.x - B.door.x) * e2;
      P.z = B.door.z + (B.seat.z - B.door.z) * e2;
      P.y = B.gyDoor + (B.gySeat - B.gyDoor) * e2 + Math.sin(t2 * Math.PI) * 0.08;
      P.yaw = lerpAngle(P.yaw, TF.yaw + Math.PI, 1 - Math.exp(-10 * dt));
      if (P.actor) {
        P.actor.group.position.set(P.x, P.y - 0.18 * e2, P.z);
        P.actor.group.rotation.y = lerpAngle(P.actor.group.rotation.y, TF.yaw, 1 - Math.exp(-10 * dt));
        P.actor.update(dt, { speed: 1.2 * (1 - t2), onGround: true });
      }
      if (TF.door) TF.door.rotation.y = -1.15 * (1 - clamp((t2 - 0.55) / 0.45, 0, 1));
      if (t2 >= 1) {
        TF._board = null;
        P.animOverride = null;
        P.inputLocked = false;
        if (TF.door) TF.door.rotation.y = 0;
        boardTaxi();
      }
    }
    if (!P.cameraLocked) P.updateCamera(dt, 0);
  }

  function boardTaxi() {
    var P = XF.player; if (!P || P.riding) return;
    TF._board = null;
    P.animOverride = null;
    TF.state = 'riding';
    TF.riddenM = 0;
    TF.path = planPath(TF.pickup.x, TF.pickup.z, TF.dest.x, TF.dest.z);
    // 路网可能没覆盖到目的地（如车站广场），最后一段允许下路直开到目的地门口
    var lastP = TF.path[TF.path.length - 1];
    if (Math.hypot(TF.dest.x - lastP.x, TF.dest.z - lastP.z) > 6) TF.path.push({ x: TF.dest.x, z: TF.dest.z });
    TF.wp = 0;
    // R63：上车直接坐前排乘客位 + 第一人称"看窗外狂飞"（V 键或 E 起身可换姿势）
    var frontSeat = TF._rt.seats[2];
    P.riding = { route: TF._rt, lx: frontSeat.x, lz: frontSeat.z, ly: frontSeat.y, seated: frontSeat };
    P.vx = P.vz = P.vy = 0; P.hidden = false;
    P.firstPerson = true;
    P.yaw = TF.yaw; P.pitch = 0.02; P.camSnap = true;
    toast('🚕 已上车 · 目的地 <b>' + TF.dest.name + '</b> · 预计车费 ' + TF.fare + ' 方币 · 坐稳看风景，E 起身可在车里走动，到站自动下车扣费');
    if (XF.game && XF.game.rideNotify) XF.game.rideNotify('飞驰出行 · 已上车', '前往 ' + TF.dest.name + '，预计车费 ' + TF.fare + ' 方币', { target: 'taxi' });
    sfx('door');
  }
  function alightTaxi(charged) {
    var P = XF.player, st = XF.game.state;
    if (!P || !P.riding || P.riding.route !== TF._rt) return;
    P.riding = null; P.camSnap = true;
    P.firstPerson = false;   // R63：下车恢复第三人称，别把第一人称带下车
    var side = TF.yaw + Math.PI / 2;
    var ex = TF.car.position.x + Math.sin(side) * 2.4, ez = TF.car.position.z + Math.cos(side) * 2.4;
    P.teleport(ex, groundY(ex, ez) + 0.14, ez, TF.yaw, true);
    var pay = charged || TF.fare;
    // B7/C5：扣钱走 addMoney 记账（余额不会为负、账单可查）
    if (XF.game && XF.game.addMoney) XF.game.addMoney(-pay, '出租车 · ' + (TF.dest ? TF.dest.name : ''));
    else if (st) st.money = Math.max(0, st.money - pay);
    toast('🚕 已到达 <b>' + TF.dest.name + '</b> · 本次车费 ' + pay + ' 方币（余额 ' + (st ? st.money : '?') + '）');
    if (XF.game && XF.game.rideNotify) XF.game.rideNotify('飞驰出行 · 已到达', '已抵达 ' + TF.dest.name + '，本次车费 ' + pay + ' 方币', { target: 'taxi' });
    TF.state = 'idle'; TF.path = null;
    setTimeout(function () { if (TF.state === 'idle') TF.car.visible = false; }, 1200);
    sfx('door');
  }

  // ---------------- 每帧 ----------------
  // R65 行人避让：车不撞死人。
  // 车头前方扇形内有行人 → 渐减速停车 + 鸣笛 + 让 NPC 快步闪到路侧；
  // 兜底再把车体半径内的 NPC 柔性推开，绝不穿过身体。
  function pedAhead(car) {
    var fx = Math.sin(TF.yaw), fz = Math.cos(TF.yaw), best = null;
    var list = (XF.actors.npc && XF.actors.npc.all) || [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.hidden || (n.group && !n.group.visible)) continue;
      var dx = n.x - car.position.x, dz = n.z - car.position.z;
      var fwd = dx * fx + dz * fz;
      if (fwd < 0.4 || fwd > 12) continue;
      var side = Math.abs(dx * fz - dz * fx);
      if (side > 2.6) continue;
      if (!best || fwd < best.fwd) best = { rec: n, fwd: fwd };
    }
    return best;
  }
  function dodgeNPC(rec, fx, fz) {
    if (!rec) return;
    // 往车行进方向的侧前方小跑闪避（选离自己近的一侧）
    // B7：用相对车体的坐标判左右侧（原来用绝对坐标，变道方向在大部分路面上都是错的）
    var rx = rec.x - TF.car.position.x, rz = rec.z - TF.car.position.z;
    var sgn = ((rx * fz - rz * fx) >= 0) ? 1 : -1;
    rec.tx = rec.x + fz * sgn * 5 + fx * 4;
    rec.tz = rec.z - fx * sgn * 5 + fz * 4;
    rec.moving = true; rec._walkSpeed = 3.4; rec.wanderT = 5;
  }
  function pushAside(car) {
    var list = (XF.actors.npc && XF.actors.npc.all) || [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.hidden || (n.group && !n.group.visible)) continue;
      var dx = n.x - car.position.x, dz = n.z - car.position.z;
      var d = Math.hypot(dx, dz);
      if (d < 2.6 && d > 0.01) {
        n.x = car.position.x + dx / d * 2.6; n.z = car.position.z + dz / d * 2.6;
        n.group.position.set(n.x, n.y, n.z);
      }
    }
  }
  TF.update = function (dt) {
    if (!TF._built || TF.state === 'idle') return;
    var P = XF.player, T = XF.transport, I = XF.input;
    if (!P) return;
    var car = TF.car;
    // —— 行驶 ——
    if (TF.state === 'coming' || TF.state === 'riding') {
      var tgt = TF.path[Math.min(TF.wp + 1, TF.path.length - 1)];
      var cur = TF.path[TF.wp];
      var dx = tgt.x - car.position.x, dz = tgt.z - car.position.z, d = Math.hypot(dx, dz);
      if (d < 1.2 && TF.wp < TF.path.length - 1) { TF.wp++; }
      var done = TF.wp >= TF.path.length - 1;
      var want = Math.atan2(dx, dz);
      TF.yaw = lerpAngle(TF.yaw, want, 1 - Math.exp(-6 * dt));
      // R65：行人避让——前方有行人才减速；鸣笛催让，NPC 快步闪到路侧
      var ped = pedAhead(car);
      var blocked = !!(ped && ped.fwd < 11);
      if (blocked) {
        TF._hornT = (TF._hornT || 0) - dt;
        if (TF._hornT <= 0) { sfx('horn'); TF._hornT = 2.4; }
        dodgeNPC(ped.rec, Math.sin(TF.yaw), Math.cos(TF.yaw));
      }
      TF.speed = done ? 0 : (TF.state === 'coming' ? 11 : 11);
      if (blocked) TF.speed = Math.min(TF.speed, Math.max(0, (ped.fwd - 3.4) * 1.2));
      if (!done) {
        car.position.x += Math.sin(TF.yaw) * TF.speed * dt;
        car.position.z += Math.cos(TF.yaw) * TF.speed * dt;
        if (TF.state === 'riding') TF.riddenM += TF.speed * dt;
        if (TF.speed > 0.01) pushAside(car);
      }
      car.rotation.y = TF.yaw;
      car.position.y = groundY(car.position.x, car.position.z) + 0.14;
      if (done) {
        if (TF.state === 'coming') { TF.state = 'waiting'; TF.waitT = 45; toast('🚕 车已到 · 走到车边按 <b>E</b> 上车（等太久师傅会走）'); if (XF.game && XF.game.rideNotify) XF.game.rideNotify('飞驰出行 · 司机已到达', '走到车边按 E 上车（等太久师傅会走）', { target: 'taxi' }); }
        else if (TF.state === 'riding') { TF.arriveT += dt; }
      } else TF.arriveT = 0;
    }
    if (TF.state === 'waiting') {
      if (TF._board) TF.waitT = Math.max(TF.waitT, 8);
      else TF.waitT -= dt;
      if (TF.waitT <= 0) { TF.state = 'idle'; TF.path = null; TF.car.visible = false; toast('等太久，师傅接了别的单走了…（重新叫即可）'); return; }
    }
    // —— 提示 ——
    var pr = '';
    var riding = P.riding && P.riding.route === TF._rt ? P.riding : null;
    if (riding) {
      var nearSeat = Math.min.apply(null, TF._rt.seats.map(function (s) { return Math.hypot(riding.lx - s.x, riding.lz - s.z); })) < 0.5;
      if (TF.arriveT > 0) {
        pr = '已到达 <b>' + TF.dest.name + '</b> · ' + key('E') + '下车 · 车费 <b>' + TF.fare + '</b> 方币';
        if (TF.arriveT > 8) { alightTaxi(); return; }
      } else {
        var etaS = Math.ceil(TF.eta());
        pr = '前往 <b>' + TF.dest.name + '</b> · 约 ' + etaS + ' 秒 · 行驶中 · ' + key('E') + (nearSeat ? '起身' : '坐') + ' · 到站后 ' + key('E') + '下车';
      }
    } else if (TF._board) {
      pr = '🚕 正在打开车门，小方走向副驾坐进车里…';
    } else if (TF.state === 'waiting') {
      var dd2 = Math.hypot(P.x - car.position.x, P.z - car.position.z);
      if (dd2 < 6.5) pr = '🚕 <b>飞驰出行</b> 已到达 · ' + key('E') + '上车（目的地 ' + TF.dest.name + ' · 约 ' + TF.fare + ' 方币）';
      else pr = '🚕 车在 <b>' + Math.round(dd2) + 'm</b> 外等你 · 照着车顶灯牌走过去，' + Math.ceil(TF.waitT) + ' 秒后师傅离开';
    } else if (TF.state === 'coming') {
      pr = '🚕 车辆赶来中 · 约 ' + Math.ceil(TF.eta()) + ' 秒';
    }
    if (pr && T) T._extPrompt = pr;
    // —— E 键 ——
    if (I && I.keyWas && I.keyWas('KeyE') && !P.inputLocked && !(XF.ui && XF.ui.dialogue && XF.ui.dialogue.active)) {
      if (riding) {
        if (TF.arriveT > 0) { alightTaxi(); }
        else if (!riding.seated && (Math.abs(riding.lx) > 0.4 || riding.lz > 0.8)) {
          // 中途下车：按已行驶里程计费，就近路边停
          TF.path = TF.path.slice(0, TF.wp + 1);
          var mid = snapRoad(car.position.x, car.position.z);
          TF.dest = { x: mid.x, z: mid.z, name: '中途下车点' };
          TF.fare = Math.max(8, Math.round(8 + TF.riddenM / 1000 * 1.8));
          alightTaxi();
        } else if (T) T.toggleSeat(riding);
      } else if (TF.state === 'waiting') {
        var dd3 = Math.hypot(P.x - car.position.x, P.z - car.position.z);
        if (dd3 < 6.5 && !P.riding && !TF._board) startBoardAnim();
      }
    }
  };
  function toast(html) { if (XF.ui.hud) XF.ui.hud.toast(html); }
  function sfx(n) { if (XF.audio && XF.audio.ready) XF.audio.sfx(n); }
  function key(k) { return '<span class="k">' + k + '</span>'; }

  // 目的地候选（手机 App 用）：主要 POI
  TF._plan = planPath; TF._snap = snapRoad; // 调试用
  TF.destList = function () {
    var P = XF.player, S = XF.world && XF.world.skycity, EX = XF.world && XF.world.skyExpanse;
    var inSky = !!(P && S && S.contains && S.contains(P.x, P.z));
    if (inSky && EX) {
      var seen = {}, out = [];
      (EX.pois || []).concat(EX.stops || []).forEach(function (p, i) {
        if (!p || !p.name || seen[p.name]) return;
        seen[p.name] = 1;
        out.push({ id: 'sky_' + i, name: p.name, sub: p.sub || p.area || '天空王国', x: p.x, z: p.z, kind: p.kind });
      });
      if (!out.length) {
        out = [
          { id: 'sky_airport', name: '云上机场', sub: '出租车 / 巴士枢纽', x: EX.airport.x, z: EX.airport.z },
          { id: 'sky_center', name: '天光坛', sub: '城心广场', x: EX.center.x, z: EX.center.z },
          { id: 'sky_home', name: '云边新家', sub: '爷爷奶奶家', x: EX.newHome.x, z: EX.newHome.z },
          { id: 'sky_school', name: '天空学院', sub: '大学区', x: EX.school.x, z: EX.school.z }
        ];
      }
      return out.slice(0, 18);
    }
    // R98：打车覆盖全岛（用户：「打车的话可以覆盖 60% 的交通」）——
    // 旧版写死 10 个 POI。改为：全部 POI + 全部空铁站（11 站）+ 全部电驴租还点。
    var o = [];
    (XF.data.pois || []).forEach(function (p) { if (p && p.name) o.push(p); });
    // 空铁站（可直接打车到站）
    var T = XF.world && XF.world.transit;
    if (T && T.stations) T.stations.forEach(function (st, i) {
      o.push({ id: 'st_taxi_' + i, name: st.name + '（空铁站）', sub: '空铁 · 环岛线', x: st.px !== undefined ? st.px : st.x, z: st.pz !== undefined ? st.pz : st.z, kind: 'station' });
    });
    // 电驴租还点（每隔几个取一个，避免列表爆掉）
    var RL = XF.world && XF.world.rental;
    if (RL && RL.stations) RL.stations.forEach(function (rs, i) {
      if (i % 3 === 0 && Math.abs(rs.x) < 1500 && rs.z > -1100 && rs.z < 1400) {
        o.push({ id: 'eg_taxi_' + i, name: '小方电驴 · 租还点', sub: '共享电驴', x: rs.x, z: rs.z, kind: 'rental' });
      }
    });
    if (!o.length) o = (XF.data.pois || []).slice(0, 12);
    return o;
  };
})();
