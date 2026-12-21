/* 小方趣生活 · R23 天空王国玩法设施（独占）
 * ① 云端光轨飞车（计费 / 计时 / 圈速 / 相机接管）
 * ② 观云飞艇高空观光（购票 / 45s 镜头巡游 / 可跳）
 * ③ 云海捞星（限时 60s 拾取 / 连击 / 计分奖池 / 最佳分存档）
 * ④ 云上自动售货站（自建 DOM 面板 / 扣费 / 入包）
 * 自挂号：XF.engine.register；首帧 play/explore 且世界就绪时一次性构建。
 * 存档：XF.game.state.r23.sky（读时 || {} 兜底）。不改 boot.js / index.html / player.js。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.game = XF.game || {};

  // ---------- 原点与坐标换算（与 skycity.js 对齐） ----------
  var SC = XF.world && XF.world.skycity;
  var OX = SC && SC.x !== undefined ? SC.x : 6200;
  var OY = SC && SC.y !== undefined ? SC.y : 320;
  var OZ = SC && SC.z !== undefined ? SC.z : 2400;
  function wx(lx) { return OX + lx; }
  function wz(lz) { return OZ + lz; }
  function wy(ly) { return OY + (ly || 0); }

  // ---------- 玩法数值 ----------
  var PRICE = { kart: 68, tour: 20, star: 0 };
  var KART_TIME = 1800;      // 30:00 倒计时（秒）
  var TOUR_TIME = 45;        // 观光一圈（秒）
  var STAR_TIME = 60;        // 捞星限时（秒）
  var STAR_REWARD = 2;       // 每分奖励方币

  // 设施锚点（本地 lx/lz，世界坐标由 wx/wz 换算）
  var ANCHOR = {
    kart:   { lx: 0,  lz: 312, cx: 0,  cz: 330, R: 22 },   // 飞车环道绕观云台塔
    tour:   { lx: -32, lz: 330 },
    star:   { lx: 32,  lz: 330 },
    shop:   { lx: -12, lz: 108 }
  };
  // 10 颗星（本地坐标），避开观云台电梯交互点 (0,343)/(0,341.5) ≥3m
  var STAR_POS = [
    { lx: 22,   lz: 330  }, { lx: 14.5, lz: 340.6 }, { lx: 6.2,  lz: 349.0 },
    { lx: -6.2, lz: 349.0 }, { lx: -14.5, lz: 340.6 }, { lx: -22,  lz: 330  },
    { lx: -13.7, lz: 320 }, { lx: -5.9, lz: 311.9 }, { lx: 5.9,  lz: 311.9 },
    { lx: 13.7, lz: 320  }
  ];

  var play = {
    ready: false, built: false,
    group: null,
    kart: { active: false, theta: 0, speed: 0, lap: 0, lapT: 0, best: 0, timeLeft: 0, cart: null, saved: null },
    tour: { active: false, t: 0 },
    star: { active: false, score: 0, combo: 0, timeLeft: 0, alive: [], meshes: [] },
    hud: null, hudBody: null,
    stats: { interactables: 0, meshes: 0, stars: STAR_POS.length }
  };
  XF.game.skyPlay = play;

  // 存档兜底
  function state() {
    var g = XF.game.state;
    if (!g) return null;
    g.r23 = g.r23 || {};
    g.r23.sky = g.r23.sky || {};
    return g.r23.sky;
  }

  function scene() {
    if (XF.engine && XF.engine.scene) return XF.engine.scene;
    return XF.world.scene || null;
  }

  // ---------- 材质 / 几何 ----------
  var MAT = null;
  function buildMats() {
    MAT = {
      track: new THREE.MeshBasicMaterial({ color: 0x8fe9ff }),
      cart: new THREE.MeshStandardMaterial({ color: 0x2f7ea8, roughness: 0.45, metalness: 0.3 }),
      cartSeat: new THREE.MeshStandardMaterial({ color: 0x1d4f6b, roughness: 0.6, metalness: 0.2 }),
      pad: new THREE.MeshStandardMaterial({ color: 0xd8e0e6, roughness: 0.7, metalness: 0.05 }),
      booth: new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.6, metalness: 0.08 }),
      star: new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.95 })
    };
  }
  function addMesh(geo, mat) {
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    play.group.add(m);
    play.stats.meshes++;
    return m;
  }

  // ---------- 世界设施建造 ----------
  function buildKartTrack() {
    var a = ANCHOR.kart;
    var g = new THREE.TorusGeometry(a.R, 0.32, 8, 64);
    g.rotateX(-Math.PI / 2);
    g.translate(wx(a.cx), wy(0.14), wz(a.cz));
    addMesh(g, MAT.track);
    // 飞车模型（停靠在入口北侧环道上）
    var cart = new THREE.Group();
    var bodyG = new THREE.BoxGeometry(1.5, 0.45, 2.2);
    var body = new THREE.Mesh(bodyG, MAT.cart);
    body.castShadow = true;
    cart.add(body);
    var seatG = new THREE.BoxGeometry(1.0, 0.5, 0.9);
    var seat = new THREE.Mesh(seatG, MAT.cartSeat);
    seat.position.set(0, 0.4, -0.35);
    cart.add(seat);
    play.group.add(cart);
    play.stats.meshes += 2;
    play.kart.cart = cart;
    placeCart(0);
  }

  function placeCart(theta) {
    var a = ANCHOR.kart, k = play.kart;
    var x = wx(a.cx + Math.cos(theta) * a.R);
    var z = wz(a.cz + Math.sin(theta) * a.R);
    k.cart.position.set(x, wy(0.15), z);
    k.cart.rotation.y = -theta + Math.PI / 2;
  }

  function buildPad() {
    // 观光登艇台
    var t = ANCHOR.tour;
    var g = new THREE.CylinderGeometry(2.6, 2.6, 0.18, 20);
    g.translate(wx(t.lx), wy(0.1), wz(t.lz));
    addMesh(g, MAT.pad);
  }

  function buildStars() {
    STAR_POS.forEach(function (p, i) {
      var g = new THREE.OctahedronGeometry(0.42);
      g.translate(wx(p.lx), wy(1.4), wz(p.lz));
      var m = addMesh(g, MAT.star);
      play.star.meshes.push(m);
      play.star.alive.push(true);
    });
  }

  function buildBooth() {
    var b = ANCHOR.shop;
    var g = new THREE.BoxGeometry(2.4, 1.5, 1.6);
    g.translate(wx(b.lx), wy(0.75), wz(b.lz));
    addMesh(g, MAT.booth);
    // 立柱碰撞：别穿进售货亭
    if (XF.world.addBox) {
      XF.world.addBox(wx(b.lx), wz(b.lz), 2.4, 1.6, wy(0), wy(1.5), 'sky_booth');
      play.stats.colliders = (play.stats.colliders || 0) + 1;
    }
  }

  function buildAll() {
    var sc = scene();
    if (!sc) return;
    buildMats();
    play.group = new THREE.Group();
    play.group.name = 'r23_skyplay';
    sc.add(play.group);
    buildKartTrack();
    buildPad();
    buildStars();
    buildBooth();
    if (XF.player && XF.player.rebuildGrid) XF.player.rebuildGrid();
    play.built = true;
  }

  // ---------- HUD ----------
  function ensureHud() {
    if (play.hud) return;
    var ui = document.getElementById('ui') || document.body;
    var h = document.createElement('div');
    h.id = 'r23_hud';
    h.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:60;pointer-events:none;'
      + 'background:rgba(20,52,70,.78);color:#eaf7ff;border:1px solid rgba(143,233,255,.35);border-radius:14px;'
      + 'padding:10px 16px;font-size:14px;line-height:1.6;display:none;min-width:220px;text-align:center;';
    var body = document.createElement('div');
    h.appendChild(body);
    var exit = document.createElement('button');
    exit.id = 'r23_exitBtn';
    exit.textContent = '离开';
    exit.style.cssText = 'pointer-events:auto;margin-left:10px;background:#2f7ea8;color:#fff;border:0;border-radius:8px;padding:4px 12px;cursor:pointer;';
    h.appendChild(exit);
    ui.appendChild(h);
    play.hud = h; play.hudBody = body;
  }
  function showHud(html) {
    ensureHud();
    play.hudBody.innerHTML = html;
    play.hud.style.display = 'block';
  }
  function hideHud() {
    if (play.hud) play.hud.style.display = 'none';
  }
  function fmt(t) {
    t = Math.max(0, Math.floor(t));
    var m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  // ---------- 交互点注册 ----------
  function reg(it) {
    if (XF.game.registerInteractable) { XF.game.registerInteractable(it); play.stats.interactables++; }
  }
  function unreg(id) {
    if (XF.game.removeInteractable) XF.game.removeInteractable(id);
  }

  function registerInteractables() {
    var a = ANCHOR;
    reg({
      id: 'r23_kart', x: wx(a.kart.lx), z: wz(a.kart.lz), y: wy(0.9), r: 3.2,
      label: '云端光轨飞车 · 租用（68 方币 / 30 分钟）', action: startKart
    });
    reg({
      id: 'r23_tour', x: wx(a.tour.lx), z: wz(a.tour.lz), y: wy(0.9), r: 3.4,
      label: '观云飞艇 · 高空观光（20 方币）', action: startTour
    });
    reg({
      id: 'r23_star', x: wx(a.star.lx), z: wz(a.star.lz), y: wy(0.9), r: 3.4,
      label: '云海捞星 · 限时 60 秒', action: startStar
    });
    reg({
      id: 'r23_shop', x: wx(a.shop.lx), z: wz(a.shop.lz), y: wy(0.9), r: 2.6,
      label: '云上自动售货站', action: openShop
    });
    STAR_POS.forEach(function (p, i) {
      reg({
        id: 'r23_star_' + i, x: wx(p.lx), z: wz(p.lz), y: wy(1.4), r: 1.8,
        label: '拾取流星', action: function () { pickupStar(i); }
      });
    });
  }

  // ---------- ② 观光 ----------
  function startTour() {
    if (play.tour.active) return;
    if (!XF.game.spend(PRICE.tour)) {
      if (XF.ui && XF.ui.hud) XF.ui.hud.toast('方币不够，观光需 ' + PRICE.tour + ' 方币');
      return;
    }
    var P = XF.player;
    play.tour.active = true;
    play.tour.t = 0;
    if (P) { P.inputLocked = true; P.cameraLocked = true; }
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
  }
  function updateTour(dt) {
    if (!play.tour.active) return;
    play.tour.t += dt;
    var p = play.tour.t / TOUR_TIME;
    if (p >= 1) { endTour(); return; }
    var a = p * Math.PI * 2;
    var R = 40, h = 8 + Math.sin(p * Math.PI) * 12;
    var cam = XF.engine && XF.engine.camera;
    if (cam) {
      cam.position.set(wx(Math.cos(a) * R), wy(h), wz(330 + Math.sin(a) * R));
      cam.lookAt(wx(0), wy(8), wz(330));
    }
    var names = ['云海九曲', '观云台', '新城站', '云上街道'];
    var name = names[Math.floor(p * 4) % 4];
    showHud('<b>观云飞艇</b><br>高度 ' + h.toFixed(1) + ' m · 景色：' + name
      + '<br><small>Esc / 空格 提前结束</small>');
    if (XF.input && (XF.input.wasPressed('skip'))) endTour();
  }
  function endTour() {
    play.tour.active = false;
    var P = XF.player;
    if (P) { P.inputLocked = false; P.cameraLocked = false; P.snapCamera(); }
    var rs = state();
    if (rs) rs.tourDone = true;
    if (XF.game.setFlag) XF.game.setFlag('sky_tour_done');
    if (XF.ui && XF.ui.hud) XF.ui.hud.toast('一圈观光结束，云海尽收眼底', true);
    hideHud();
  }

  // ---------- ① 光轨飞车 ----------
  function startKart() {
    if (play.kart.active) return;
    if (!XF.game.spend(PRICE.kart)) {
      if (XF.ui && XF.ui.hud) XF.ui.hud.toast('余额不足，租用需 ' + PRICE.kart + ' 方币');
      return;
    }
    var P = XF.player;
    if (!P) return;
    var k = play.kart;
    k.active = true;
    k.theta = 0; k.speed = 0; k.lap = 0; k.lapT = 0; k.timeLeft = KART_TIME;
    var rs = state();
    k.best = rs ? (rs.kartBest || 0) : 0;
    k.saved = { x: P.x, y: P.y, z: P.z, yaw: P.yaw, camDistTarget: P.camDistTarget };
    P.inputLocked = true; P.cameraLocked = false;
    if (XF.audio && XF.audio.ready) XF.audio.sfx('buy');
  }
  function updateKart(dt) {
    var k = play.kart;
    if (!k.active) return;
    var I = XF.input;
    var throttle = I && (I.isDown('forward')) ? 1 : 0;
    var brake = I && (I.isDown('back')) ? 1 : 0;
    var steer = 0;
    if (I && I.isDown('left')) steer -= 1;
    if (I && I.isDown('right')) steer += 1;
    var boost = I && I.isDown('run');

    var target = throttle ? (boost ? 12 : 8.5) : 0;
    if (brake) target = 0;
    k.speed += (target - k.speed) * Math.min(1, (brake ? 6 : 2.2) * dt);
    if (k.speed < 0.05) k.speed = 0;

    var a = ANCHOR.kart;
    var prev = k.theta;
    k.theta += k.speed * dt / a.R;
    // 圈速：跨过 2π 记一圈
    var turns = Math.floor(k.theta / (Math.PI * 2));
    if (turns > k.lap) {
      k.lap = turns;
      var lapTime = k.lapT;
      if (k.best === 0 || lapTime < k.best) k.best = lapTime;
      k.lapT = 0;
    }
    k.lapT += dt;
    k.timeLeft -= dt;

    placeCart(k.theta);
    var P = XF.player;
    if (P) {
      var heading = -k.theta + Math.PI / 2;
      P.x = wx(a.cx + Math.cos(k.theta) * a.R);
      P.z = wz(a.cz + Math.sin(k.theta) * a.R);
      P.y = wy(0.15);
      P.yaw = heading;
      P.vx = Math.sin(heading) * k.speed;
      P.vz = Math.cos(heading) * k.speed;
    }

    showHud('<b>云端光轨飞车</b><br>剩余 ' + fmt(k.timeLeft)
      + ' · 第 ' + (k.lap + 1) + ' 圈<br>最快圈 ' + (k.best > 0 ? fmt(k.best) : '--:--')
      + '<br><small>W/S 加减速 · A/D 转向 · Shift 加速 · Q 结束</small>');

    if ((I && (I.keyWas('KeyQ') || I.wasPressed('skip'))) || k.timeLeft <= 0) endKart(k.timeLeft <= 0 ? '时间到' : '提前结束');
  }
  function endKart(reason) {
    var k = play.kart;
    k.active = false;
    var P = XF.player;
    if (P && k.saved) {
      P.teleport(k.saved.x, k.saved.y, k.saved.z, k.saved.yaw, true);
      P.camDistTarget = k.saved.camDistTarget;
      P.inputLocked = false;
      P.snapCamera();
    }
    var rs = state();
    if (rs) {
      if (k.best > 0 && (rs.kartBest === 0 || k.best < rs.kartBest)) rs.kartBest = Math.round(k.best * 100) / 100;
    }
    if (XF.ui && XF.ui.hud) {
      XF.ui.hud.toast('飞车结束（' + reason + '）：完成 ' + k.lap + ' 圈 · 最快圈 ' + (k.best > 0 ? fmt(k.best) : '--:--'), true);
    }
    hideHud();
  }

  // ---------- ③ 云海捞星 ----------
  function startStar() {
    if (play.star.active) return;
    var s = play.star;
    s.active = true; s.score = 0; s.combo = 0; s.timeLeft = STAR_TIME;
    s.alive = STAR_POS.map(function () { return true; });
    s.meshes.forEach(function (m, i) { m.visible = s.alive[i]; });
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
  }
  function pickupStar(i) {
    var s = play.star;
    if (!s.active || !s.alive[i]) return;
    s.alive[i] = false;
    s.meshes[i].visible = false;
    var pts = 1 + (s.combo % 3);   // 连击奖励 1~3 分
    s.combo++;
    s.score += pts;
    if (XF.audio && XF.audio.ready) XF.audio.sfx('buy');
    if (s.alive.indexOf(true) < 0) endStar('全部捞完');
  }
  function updateStar(dt) {
    var s = play.star;
    if (!s.active) return;
    s.timeLeft -= dt;
    showHud('<b>云海捞星</b><br>剩余 ' + fmt(s.timeLeft) + ' · 得分 ' + s.score + ' · 连击 ×' + s.combo
      + '<br><small>走近流星按 E 拾取</small>');
    if (s.timeLeft <= 0) endStar('时间到');
  }
  function endStar(reason) {
    var s = play.star;
    s.active = false;
    var reward = s.score * STAR_REWARD;
    if (reward > 0 && XF.game.addMoney) XF.game.addMoney(reward, '捞星奖励');
    var rs = state();
    if (rs) {
      if (s.score > (rs.starBest || 0)) rs.starBest = s.score;
    }
    if (XF.ui && XF.ui.hud) {
      XF.ui.hud.toast('捞星结束（' + reason + '）：得分 ' + s.score + ' · 奖励 ' + reward + ' 方币', true);
    }
    hideHud();
  }

  // ---------- ④ 云上自动售货站（自建 DOM 面板） ----------
  var MENU = [
    { id: 'water',       name: '矿泉水',     price: 3,  desc: '高空补给，一口清爽。' },
    { id: 'coconut',     name: '椰子水',     price: 12, desc: '方琪的最爱，云端冰镇。' },
    { id: 'curryrice',   name: '咖喱炸鸡饭', price: 18, desc: '比多饭招牌，空中热食。' },
    { id: 'snackbox',    name: '零食大礼包', price: 20, desc: '方方囤货同款，追剧解馋。' }
  ];
  var shopPanel = null;

  function openShop() {
    if (shopPanel) return;
    var P = XF.player;
    if (P) { P.inputLocked = true; P.vx = P.vz = 0; }
    var ui = document.getElementById('ui') || document.body;
    var mask = document.createElement('div');
    mask.id = 'r23_shopMask';
    mask.style.cssText = 'position:fixed;inset:0;z-index:65;background:rgba(10,28,38,.55);display:flex;align-items:center;justify-content:center;';
    var panel = document.createElement('div');
    panel.style.cssText = 'background:#f7fbfd;border:1px solid rgba(30,90,120,.35);border-radius:18px;width:340px;max-width:88vw;padding:18px;box-shadow:0 18px 50px rgba(0,0,0,.35);';
    var head = document.createElement('div');
    head.innerHTML = '<h2 style="margin:0 0 4px;font-size:18px;color:#0d5d7a">云上自动售货站 <span style="font-size:12px;color:#5a8296">方币 ' + (XF.game.state ? XF.game.state.money : 0) + '</span></h2>'
      + '<p style="margin:0 0 12px;font-size:12px;color:#5a8296">云端补给 · 即买即取</p>';
    panel.appendChild(head);
    var list = document.createElement('div');
    list.style.cssText = 'display:flex;flex-direction:column;gap:10px;';
    MENU.forEach(function (it) {
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:10px;padding:10px;border:1px solid #d6e6ee;border-radius:12px;background:#fff;';
      var main = document.createElement('div');
      main.style.cssText = 'flex:1;';
      main.innerHTML = '<b style="font-size:14px;color:#1d4f6b">' + it.name + '</b><div style="font-size:11px;color:#6a8a9a">' + it.desc + '</div>';
      var price = document.createElement('span');
      price.style.cssText = 'font-size:13px;color:#0f8fb4;font-weight:700;';
      price.textContent = it.price + ' 币';
      var btn = document.createElement('button');
      btn.textContent = '购买';
      btn.style.cssText = 'background:#2f7ea8;color:#fff;border:0;border-radius:9px;padding:6px 14px;cursor:pointer;font-size:13px;';
      btn.addEventListener('click', function () {
        if (!XF.game.spend(it.price)) {
          if (XF.ui && XF.ui.hud) XF.ui.hud.toast('方币不够…（还差 ' + (it.price - (XF.game.state ? XF.game.state.money : 0)) + '）');
          if (XF.audio && XF.audio.ready) XF.audio.sfx('fail');
          return;
        }
        if (!XF.game.addItem(it.id, 1)) {
          if (XF.ui && XF.ui.hud) XF.ui.hud.toast('背包满了');
          return;
        }
        if (XF.audio && XF.audio.ready) XF.audio.sfx('buy');
        if (XF.ui && XF.ui.hud) XF.ui.hud.toast('购买 <b>' + it.name + '</b>，花费 ' + it.price + ' 方币', true);
        head.querySelector('span').textContent = '方币 ' + (XF.game.state ? XF.game.state.money : 0);
      });
      row.appendChild(main); row.appendChild(price); row.appendChild(btn);
      list.appendChild(row);
    });
    panel.appendChild(list);
    var close = document.createElement('button');
    close.textContent = '关闭';
    close.style.cssText = 'margin-top:14px;width:100%;background:#e2eef4;color:#1d4f6b;border:0;border-radius:10px;padding:8px;cursor:pointer;font-size:13px;';
    close.addEventListener('click', closeShop);
    panel.appendChild(close);
    mask.appendChild(panel);
    mask.addEventListener('click', function (e) { if (e.target === mask) closeShop(); });
    ui.appendChild(mask);
    shopPanel = { mask: mask, panel: panel };
  }
  function closeShop() {
    if (!shopPanel) return;
    if (shopPanel.mask.parentNode) shopPanel.mask.parentNode.removeChild(shopPanel.mask);
    shopPanel = null;
    var P = XF.player;
    if (P) P.inputLocked = false;
    if (XF.audio && XF.audio.ready) XF.audio.sfx('uiBack');
  }

  // ---------- 总控每帧 ----------
  function gateOk() {
    if (!XF.game) return false;
    var m = XF.game.mode;
    if (m !== 'play' && m !== 'explore') return false;
    if (!XF.world.city || !XF.world.city.ready) return false;
    if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return false;
    if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return false;
    return true;
  }

  function update(dt) {
    if (!gateOk()) return;
    // 同 scifi_sky：建场失败也不要每帧重试，否则每帧都会往场景里再塞一整套设施
    if (!play.built) {
      try { buildAll(); registerInteractables(); } catch (eB) { try { console.warn('[skyplay] build failed:', eB); } catch (e2) { } }
      play.built = true;
    }
    updateTour(dt);
    updateKart(dt);
    updateStar(dt);
  }

  // 退出按钮（统一）
  function bindExit() {
    ensureHud();
    var btn = play.hud.querySelector('#r23_exitBtn');
    if (btn) btn.addEventListener('click', function () {
      if (play.kart.active) endKart('提前结束');
      else if (play.tour.active) endTour();
      else if (play.star.active) endStar('提前结束');
    });
  }

  if (XF.engine && XF.engine.register) {
    XF.engine.register(function (dt) { update(dt || 0.016); });
  }
  bindExit();
})();
