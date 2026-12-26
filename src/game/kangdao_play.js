/* kangdao_play.js —— 康岛度假群岛 · 玩法（R24）
 * 缆车/接驳船/隧道 传送、游乐园动件（摩天轮 / 过山车 / 冲天塔 / 旋转木马 / 旋转茶杯 / 海盗船）、
 * 全岛交互点（酒店、泳池、后街、码头、金沙海滩、马戏团、温泉岛、极光穹顶、火山岛、绿坪、风味岛、欢乐岛、探险岛、中转枢纽）、
 * 店铺与物品（风味岛 8 摊档 + 后街 + 酒店周边）、康岛度假专线（方岛渔人码头登船口）、路人 NPC。
 * 坐标：K 局部坐标（世界 = K.x/K.z + 局部）；室内用 interiors 的 origin。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var K = XF.world.kangdao;
  if (!K) { console.error('[KD play] kangdao 未加载'); return; }
  var U = XF.util;
  var PI = Math.PI, TAU = PI * 2;

  var S = {
    inited: false, ride: null, hud: null, fade: null,
    wheel: null, wheelA: 0, gondolas: [],
    coaster: null, cart: null,
    carousel: null, horses: [],
    cups: null, cupList: [],
    pirate: null,
    dropRing: null,
    zipCrate: null,
    cabins: [],
    playApi: null
  };

  function G() { return XF.game; }
  function toast(m) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(m); }
  function scene() { return XF.engine.scene || XF.world.scene; }
  function sm(x) { x = x < 0 ? 0 : (x > 1 ? 1 : x); return x * x * (3 - 2 * x); }
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function gy(lx, lz) { return K.gy(lx, lz); }
  function mat(c, r, m, e) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.6 : r, metalness: m || 0, emissive: e || 0 }); }
  function bx(parent, w, h, d, x, y, z, m) { var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); parent.add(o); return o; }
  function cy(parent, rt, rb, h, x, y, z, m, seg) { var o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 14), m); o.position.set(x, y + h / 2, z); parent.add(o); return o; }
  function signPlane(parent, text, x, y, z, ry, w, h, o) {
    o = o || {};
    var tex = XF.world.mats.textTexture(text, { w: o.tw || 512, h: o.th || 112, bg: o.bg || '#153c55', fg: o.fg || '#ffffff', size: o.size || 56, border: o.border !== false, borderColor: o.borderColor || 'rgba(255,255,255,0.7)' });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; m.userData.noMerge = true; parent.add(m); return m;
  }
  function marker(parent, text, x, y, z) { // 小立柱提示牌（K 局部）
    cy(parent, 0.05, 0.06, 1.9, x, y, z, K.M.steelDark, 6);
    return signPlane(parent, text, x, y + 2.25, z + 0.03, 0, 2.8, 0.6, { tw: 384, th: 88, bg: '#123f5a', fg: '#eaf7ff', size: 40 });
  }

  // 深标记：整组不参与 mergeStatic（会动的部件）
  function nm(o) { o.traverse(function (c) { c.userData = c.userData || {}; c.userData.noMerge = true; }); return o; }

  // ============================================================
  // 一、物品与店铺
  // ============================================================
  var ITEMS = {};
  function I_(id, name, price, satiety, desc, kind) { ITEMS[id] = { id: id, name: name, kind: kind || '食物', price: price, satiety: satiety, desc: desc }; }
  I_('kd_squid', '火山烤鱿鱼', 16, 32, '火焰豪斯的招牌：铁板上一把火，鱿鱼焦香弹牙。');
  I_('kd_jelly', '琥珀椰奶冻', 12, 22, '糖罐子：琥珀色的椰奶冻，要用小木锤敲开。');
  I_('kd_rainbow', '彩虹冰沙', 15, 20, '浪花冰室：高脚杯装的彩虹冰沙，门口是 LED 蓝浪。');
  I_('kd_mochi', '椰子糯米糍', 10, 20, '椰香软糯，一口一个。');
  I_('kd_sugarcane', '鲜榨甘蔗汁', 8, 14, '现榨的，清甜解渴。');
  I_('kd_fishcake', '手工鱼糕', 12, 24, '弹弹的手工鱼糕，刚蒸好。');
  I_('kd_uni', '海胆甘露', 28, 26, '隐士居酒屋：海胆甘露，鲜得很。');
  I_('kd_mangorice', '芒果糯米饭', 14, 34, '甜糯的芒果糯米饭。');
  I_('kd_zhujiaofan', '老陈记猪脚饭', 22, 52, '卤得软烂的猪脚配米饭，肉汁拌饭一绝。');
  I_('kd_qingbuliang', '清补凉', 12, 18, '阿婆清补凉：椰奶里满满一碗料。');
  I_('kd_snack', '杂货铺零食包', 8, 18, '后街杂货铺的怀旧零食。');
  I_('kd_water', '矿泉水', 4, 8, '解渴。');
  I_('kd_coconutfresh', '鲜椰青', 12, 15, '插根吸管，清甜。');
  I_('kd_pineapplebun', '菠萝包', 8, 22, '康岛冰室：热乎乎的菠萝包。');
  I_('kd_milktea', '冰室奶茶', 10, 14, '香滑。');
  I_('kd_icecream', '冰淇淋', 6, 12, '海滩与水上乐园必备。');
  I_('kd_sunscreen', '防晒霜', 20, 0, '沙滩上别晒伤。', '用品');
  I_('kd_magnet', '康岛冰箱贴', 15, 0, '康岛大马戏团纪念款。', '纪念品');
  I_('kd_plush', '小方玩偶', 35, 0, '软乎乎的浅蓝小方。', '纪念品');
  I_('kd_balloon', '彩色气球', 10, 0, '游乐园里人手一只。', '纪念品');
  I_('kd_seafood', '海鲜炒饭', 28, 48, '海盗船餐厅招牌。');
  I_('kd_octopus', '烤章鱼须', 22, 28, '海盗船餐厅的海边小食。');
  I_('kd_cocoashake', '椰子冰沙', 15, 16, '泳池吧台招牌。');
  I_('kd_lemonade', '柠檬苏打', 12, 12, '气泡充足，泡完泳池来一杯。');
  I_('kd_popcorn', '爆米花', 8, 16, '游乐园的奶油爆米花。');
  I_('kd_popsicle', '熊掌冰棍', 5, 10, '欢乐岛小食亭限定。');
  var SHOPS = {
    kd_firehouse: ['kd_squid'], kd_sugarjar: ['kd_jelly'], kd_waveice: ['kd_rainbow'], kd_mochi: ['kd_mochi'],
    kd_cane: ['kd_sugarcane'], kd_fishcake: ['kd_fishcake'], kd_hermit: ['kd_uni'], kd_mangorice: ['kd_mangorice'],
    kd_zhujiao: ['kd_zhujiaofan'], kd_qingbuliang: ['kd_qingbuliang'], kd_backmart: ['kd_snack', 'kd_water'],
    kd_coconutstand: ['kd_coconutfresh'], kd_bingshi: ['kd_pineapplebun', 'kd_milktea'],
    kd_beachmart: ['kd_water', 'kd_icecream', 'kd_sunscreen'], kd_souvenir: ['kd_magnet', 'kd_plush', 'kd_balloon'],
    kd_pirate: ['kd_seafood', 'kd_octopus'], kd_poolbar: ['kd_cocoashake', 'kd_lemonade'],
    kd_popcorn: ['kd_popcorn'], kd_happysnack: ['kd_icecream', 'kd_popsicle']
  };
  function registerShopData() {
    if (!XF.data || !XF.data.items || !XF.data.shops) return;
    for (var k in ITEMS) if (!XF.data.items[k]) XF.data.items[k] = ITEMS[k];
    for (var id in SHOPS) if (!XF.data.shops[id]) XF.data.shops[id] = { id: id, name: '康岛摊档', hours: [0, 24], stock: SHOPS[id] };
  }
  function shop(id, title, clerk, line) {
    return function () {
      if (!XF.data || !XF.data.shops || !XF.data.shops[id]) { toast('摊主：今天卖完啦，明天再来～'); return; }
      XF.data.shops[id].name = title;
      if (XF.ui && XF.ui.shop && XF.ui.shop.openShop) XF.ui.shop.openShop(id, null, { title: title, clerkName: clerk || '康岛摊主', clerkLine: line || '「刚出锅的，来一份？」' });
    };
  }

  // ============================================================
  // 二、乘车/乘船/传送 核心
  // ============================================================
  function ensureHud() {
    if (S.hud) return;
    var hud = document.createElement('div');
    hud.id = 'kd_ride_hud';
    hud.style.cssText = 'position:fixed;top:14px;left:14px;z-index:60;pointer-events:none;font-family:inherit;color:#eaf6ff;' +
      'background:rgba(16,38,54,.74);border:1px solid rgba(120,200,255,.38);border-radius:10px;padding:10px 12px;min-width:210px;max-width:330px;';
    hud.innerHTML = '<div class="kd_t" style="font-size:13px;font-weight:600;"></div>' +
      '<div class="kd_s" style="margin-top:4px;font-size:12px;opacity:.9;"></div>' +
      '<div style="margin-top:6px;height:6px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden;"><div class="kd_bar" style="height:100%;width:0%;background:#66e0ff;"></div></div>' +
      '<div class="kd_sp" style="margin-top:4px;font-size:11px;opacity:.75;"></div>';
    document.getElementById('ui').appendChild(hud);
    S.hud = hud;
  }
  function showHud(title, sub) {
    ensureHud(); S.hud.style.display = '';
    S.hud.querySelector('.kd_t').textContent = title;
    S.hud.querySelector('.kd_s').textContent = sub || '';
    S.hud.querySelector('.kd_bar').style.width = '0%';
    S.hud.querySelector('.kd_sp').textContent = '按 Esc 可提前结束';
  }
  function hideHud() { if (S.hud) S.hud.style.display = 'none'; }
  function ensureFade() {
    if (S.fade) return;
    var d = document.createElement('div');
    d.id = 'kd_fade';
    d.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:66;pointer-events:none;background:#04121c;opacity:0;display:none;';
    d.innerHTML = '<div class="kd_ft" style="position:absolute;left:0;right:0;top:42%;text-align:center;color:#dff4ff;font-size:22px;font-weight:600;letter-spacing:2px;"></div>' +
      '<div class="kd_fs" style="position:absolute;left:0;right:0;top:50%;text-align:center;color:#8fd0ee;font-size:13px;"></div>';
    document.getElementById('ui').appendChild(d);
    S.fade = d;
  }
  function ridePay(cost) {
    if (!cost) return true;
    if (G().spend(cost)) return true;
    toast('方币不够了…（需要 ' + cost + ' 元）');
    return false;
  }
  function startRide(o) {
    if (S.ride) return false;
    // R31：缆车全部改成真实乘坐——吊厢自己在钢索上往返跑、进站停车等你上车，车厢里可以走动挑座，到站自己下车
    if (o && o.kind === 'cable' && XF.transport && XF.transport.realCable) {
      if (o.price && !ridePay(o.price)) return false;
      return XF.transport.realCable(o) !== false;
    }
    var P = XF.player;
    o.t = 0; o._done = false;
    o._back = { x: P.x, y: P.y, z: P.z, ry: P.yaw };
    if (o.price && !ridePay(o.price)) return false;
    S.ride = o;
    P.inputLocked = true; P.cameraLocked = true; P.camSnap = true; P.hidden = true;
    if (XF.input && XF.input.releaseLock) XF.input.releaseLock();
    showHud(o.title, o.sub);
    if (o.onStart) { try { o.onStart(); } catch (e) { console.error('[KD ride] start', e); } }
    return true;
  }
  function finishRide() {
    var r = S.ride; if (!r) return;
    S.ride = null;
    var P = XF.player;
    if (S.fade) { S.fade.style.display = 'none'; S.fade.style.opacity = 0; }
    hideHud();
    if (r.onEnd) { try { r.onEnd(); } catch (e) { console.error('[KD ride] end', e); } }
    else if (!r.noBack) P.teleport(r._back.x, r._back.y, r._back.z, r._back.ry, true);
    P.inputLocked = false; P.cameraLocked = false; P.camSnap = true; P.hidden = false;
    if (r.msg) toast(r.msg);
    if (r.flag) { try { G().setFlag(r.flag, true); } catch (e2) { } }
  }
  function tickRide(dt, t) {
    var r = S.ride; if (!r) return;
    r.t += dt;
    var u = r.dur ? clamp(r.t / r.dur, 0, 1) : 0;
    if (S.hud) S.hud.querySelector('.kd_bar').style.width = Math.round(u * 100) + '%';
    if (r.frame) { try { r.frame(u, dt, t, r); } catch (e) { console.error('[KD ride] frame', e); finishRide(); return; } }
    if (S.ride !== r) return;   // frame 内可能已结束
    var I = XF.input;
    if (I && I.keyWas && (I.keyWas('Escape'))) { finishRide(); return; }
    if (r.t >= r.dur) finishRide();
  }
  function setSub(txt) { if (S.hud) S.hud.querySelector('.kd_s').textContent = txt; }
  function setSp(txt) { if (S.hud) S.hud.querySelector('.kd_sp').textContent = txt; }

  // ---- 缆车帧：from→to 带下垂 + 微晃 ----
  function cableFrame(u, dt, t, r) {
    var cam = XF.engine.camera, f = r.from, to = r.to, sg = r.sag || 0, e = sm(u);
    var y = f.y + (to.y - f.y) * e - Math.sin(e * PI) * sg + 0.7 + Math.sin(t * 2.1) * 0.12;
    cam.position.set(f.x + (to.x - f.x) * e, y, f.z + (to.z - f.z) * e);
    var e2 = Math.min(1, e + 0.02);
    cam.lookAt(f.x + (to.x - f.x) * e2, f.y + (to.y - f.y) * e2 - Math.sin(e2 * PI) * sg, f.z + (to.z - f.z) * e2);
  }
  // 世界坐标（K 局部 parts → 世界）
  function w3(o) { return { x: K.x + o.x, y: o.y, z: K.z + o.z }; }

  // 各岛到达点（K 局部；外岛已整体拉近主岛，坐标随之平移）
  var ARR = {
    hotspring: { lx: -290, lz: -343, ry: PI, y: null },
    aurora: { lx: 153, lz: -401, ry: -1.05, y: 0.75 },
    volcano: { lx: 377, lz: -345, ry: -0.8, y: 30.2 },
    green: { lx: -420, lz: 371, ry: 0.35, y: null },
    beach: { lx: 85, lz: 274, ry: PI, y: null },
    happy: { lx: 374, lz: 261, ry: -2.1, y: null },
    explore: { lx: 506, lz: -92, ry: -1.35, y: null },
    lotus: { lx: -505, lz: 200, ry: 0, y: null },
    mainSt: { lx: 46, lz: -8, ry: 0, y: null },
    hubArr: { lx: -1000, lz: 236, ry: 0, y: 1.9 },
    hubHallN: { lx: -1000, lz: 184, ry: PI, y: 1.85 },
    hubHallE: { lx: -972, lz: 196, ry: PI / 2, y: 1.85 },
    foodPier: { lx: 30, lz: 350, ry: PI, y: null },
    hDock: { lx: -150, lz: 304, ry: PI, y: null },
    pierS: { lx: 22, lz: 324, ry: 0, y: null },
    island: { lx: 100, lz: 22, ry: 0, y: null },
    fountain: { lx: -40, lz: -87, ry: 0, y: null }
  };
  function arrWorld(a) {
    var y = a.y !== null && a.y !== undefined ? a.y : gy(a.lx, a.lz) + 0.25;
    return { x: K.x + a.lx, y: y, z: K.z + a.lz, ry: a.ry };
  }
  function teleportArr(a) { var p = arrWorld(a); XF.player.teleport(p.x, p.y, p.z, p.ry, true); return p; }

  // ---- 3F 云端缆车站 七岛登车口 ----
  var GATES = {
    hotspring: { n: '温泉岛', time: '约 6 分钟', dur: 6.0, arr: 'hotspring', mast: 'hsStation', sag: 26 },
    aurora: { n: '极光穹顶', time: '约 15 分钟', dur: 9.0, arr: 'aurora', mast: 'auroraStation', sag: 42 },
    volcano: { n: '火山岛', time: '约 9 分钟', dur: 8.0, arr: 'volcano', mast: 'volcanoStation', sag: 36 },
    green: { n: '绿坪', time: '约 5 分钟', dur: 5.5, arr: 'green', mast: 'greenStation', sag: 20 },
    beach: { n: '金沙海滩', time: '约 4 分钟', dur: 4.5, arr: 'beach', mast: 'beachStation', sag: 14 },
    happy: { n: '欢乐岛', time: '约 7 分钟', dur: 6.5, arr: 'happy', mast: 'happyStation', sag: 30 },
    explore: { n: '探险岛', time: '约 8 分钟', dur: 7.0, arr: 'explore', mast: 'exploreStation', sag: 30 }
  };
  function mastOf(key) {
    var p = K.parts[key]; if (!p) return null;
    if (p.mastX !== undefined) return { x: p.mastX, y: p.mastY, z: p.mastZ };
    return null;
  }
  function gate(dest) {
    if (S.ride) return;
    var g = GATES[dest]; if (!g) return;
    var to = mastOf(g.mast), from = K.parts.hotelMast; if (!from || !to) { toast('缆车调度中…'); return; }
    var aw = arrWorld(ARR[g.arr]);
    var Ir = XF.world.interiors;
    if (Ir && Ir.current) Ir.exitTo(aw.x, aw.z, aw.y, aw.ry);
    startRide({
      kind: 'cable', title: '🚡 云端缆车 · 酒店 3F → ' + g.n, sub: g.time + ' · 全透玻璃吊厢', dur: g.dur,
      from: w3(from), to: w3(to), sag: g.sag, frame: cableFrame,
      msg: '抵达「' + g.n + '」缆车站', flag: 'kd_visited_' + dest,
      onEnd: function () { teleportArr(ARR[g.arr]); }
    });
  }
  // 各岛站返回酒店 3F（缆车 → 直接送达 3F 云端缆车站大厅）
  function backToHotel3F(mastKey, sag, dur, nm) {
    if (S.ride) return;
    var from = mastOf(mastKey), to = K.parts.hotelMast; if (!from || !to) { toast('缆车调度中…'); return; }
    startRide({
      kind: 'cable', title: '🚡 云端缆车 · ' + nm + ' → 酒店 3F', sub: '往云端缆车站', dur: dur,
      from: w3(from), to: w3(to), sag: sag, frame: cableFrame,
      msg: '抵达酒店 3F · 云端缆车站',
      onEnd: function () { XF.world.interiors.enter('kang_3f'); }
    });
  }
  function lotusToHub() {
    if (S.ride) return;
    var lt = K.parts.lotus; if (!lt) return;
    startRide({
      kind: 'cable', title: '🚡 环岛观光线 · 莲叶岛 → 中转枢纽', sub: '换乘站 · 海上平台', dur: 7.5,
      from: w3(lt.mastA), to: w3(K.parts.hubMast), sag: 15, frame: cableFrame,
      msg: '抵达「康岛中转枢纽」顶层缆车站',
      onEnd: function () { teleportArr(ARR.hubHallN); }
    });
  }
  function hubToLotus() {
    if (S.ride) return;
    var lt = K.parts.lotus; if (!lt) return;
    startRide({
      kind: 'cable', title: '🚡 环岛观光线 · 中转枢纽 → 莲叶岛', sub: '约 5 分钟', dur: 7.5,
      from: w3(K.parts.hubMast), to: w3(lt.mastA), sag: 15, frame: cableFrame,
      msg: '抵达「莲叶岛 · 缆车换乘站」',
      onEnd: function () { teleportArr(ARR.lotus); }
    });
  }
  function lotusToMain() {
    if (S.ride) return;
    var lt = K.parts.lotus, ms = K.parts.mainStation; if (!lt || !ms) return;
    startRide({
      kind: 'cable', title: '🚡 环岛观光线 · 莲叶岛 → 康岛主岛', sub: '沿主岛海岸线', dur: 6.5,
      from: w3(lt.mastB), to: { x: ms.mastX, y: ms.mastY, z: ms.mastZ }, sag: 10, frame: cableFrame,
      msg: '抵达「环岛观光线 · 康岛主岛站」',
      onEnd: function () { teleportArr(ARR.mainSt); }
    });
  }
  function mainToLotus() {
    if (S.ride) return;
    var lt = K.parts.lotus, ms = K.parts.mainStation; if (!lt || !ms) return;
    startRide({
      kind: 'cable', title: '🚡 环岛观光线 · 康岛主岛 → 莲叶岛', sub: '沿主岛海岸线', dur: 6.5,
      from: { x: ms.mastX, y: ms.mastY, z: ms.mastZ }, to: w3(lt.mastB), sag: 10, frame: cableFrame,
      msg: '抵达「莲叶岛 · 缆车换乘站」',
      onEnd: function () { teleportArr(ARR.lotus); }
    });
  }
  // 金沙海滩站 → 酒店（全透玻璃底缆车）
  function beachToHotel() {
    if (S.ride) return;
    var bs = K.parts.beachStation, hm = K.parts.hotelMast; if (!bs || !hm) return;
    startRide({
      kind: 'cable', title: '🚡 全透玻璃底缆车 · 金沙海滩 → 酒店 3F', sub: '脚下就是果冻海', dur: 6.0,
      from: { x: bs.mastX, y: bs.mastY, z: bs.mastZ }, to: w3(hm), sag: 16, frame: cableFrame,
      msg: '抵达酒店 3F · 云端缆车站',
      onEnd: function () { XF.world.interiors.enter('kang_3f'); }
    });
  }
  // 极光缆车站 → 酒店 3F
  function auroraToHotel() {
    if (S.ride) return;
    var st = mastOf('auroraStation'), hm = K.parts.hotelMast; if (!st || !hm) return;
    startRide({
      kind: 'cable', title: '🚡 封闭式缆车 · 极光穹顶 → 酒店 3F', sub: '约 15 分钟', dur: 9.0,
      from: w3(st), to: w3(hm), sag: 42, frame: cableFrame,
      msg: '抵达酒店 3F · 云端缆车站',
      onEnd: function () { XF.world.interiors.enter('kang_3f'); }
    });
  }

  // ---- 信天翁航道：真空管道列车（R25 起改为真正的穿管镜头，由 vacRide 实现）----
  function tunnelRide(dir) { vacRide(dir === 'toHub' || dir === 'toKang' ? 'toKang' : 'toFang'); }

  // ---- 接驳船：酒店私家码头 ↔ 风味岛木码头 ----
  var _boatCv = null;
  function boatCurve() {
    if (_boatCv) return _boatCv;
    _boatCv = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-150, 0, 346), new THREE.Vector3(-118, 0, 358), new THREE.Vector3(-70, 0, 356),
      new THREE.Vector3(-14, 0, 352), new THREE.Vector3(22, 0, 360)
    ]);
    return _boatCv;
  }
  function boatRide(toFood) {
    if (S.ride) return;
    // R31：接驳船改为真实航行——船自己在两个码头之间来回开、靠岸等客，甲板上可走动挑座，到岸自己下船
    if (XF.transport && XF.transport.realBoat) {
      XF.transport.realBoat({
        id: 'kang_ferry', name: '风味岛接驳船', aName: '酒店私家码头', bName: '风味岛木码头', seaY: K.SEA,
        pts: [[K.x - 150, 0, K.z + 344], [K.x - 118, 0, K.z + 354], [K.x - 70, 0, K.z + 352], [K.x - 14, 0, K.z + 349], [K.x + 30, 0, K.z + 345]],
        aWait: { x: K.x - 150, z: K.z + 332 }, bWait: { x: K.x + 30, z: K.z + 343 },
        arrive: [function () { teleportArr(ARR.hDock); }, function () { teleportArr(ARR.foodPier); }],
        msgStop: ['抵达酒店 · 私家码头', '抵达风味岛 · 木码头'], dur: 11
      });
      return;
    }
    startRide({
      kind: 'boat', title: '⛴ 风味岛接驳船（天蓝色 · 白顶棚）', sub: toFood ? '康岛酒店私家码头 → 风味岛木码头' : '风味岛木码头 → 康岛酒店私家码头', dur: 9.5,
      noBack: true,
      frame: function (u, dt, t) {
        var cv = boatCurve(), e = sm(u); if (!toFood) e = 1 - e;
        var p = cv.getPoint(e), tg = cv.getTangent(e); if (!toFood) { tg.x = -tg.x; tg.z = -tg.z; }
        var cam = XF.engine.camera;
        cam.position.set(K.x + p.x, K.SEA + 1.9 + Math.sin(t * 1.9) * 0.14, K.z + p.z);
        cam.lookAt(K.x + p.x + tg.x * 14, K.SEA + 1.4, K.z + p.z + tg.z * 14);
      },
      onEnd: function () { if (toFood) teleportArr(ARR.foodPier); else teleportArr(ARR.hDock); },
      msg: toFood ? '抵达风味岛 · 木码头' : '抵达酒店 · 私家码头'
    });
  }

  // ---- 黑屏快速传送（室内外短途）----
  function quickFade(title, sub, tpFn, msg, dur) {
    startRide({
      kind: 'fade', title: title, sub: sub, dur: dur || 2.0, noBack: true,
      onStart: function () { ensureFade(); S.fade.style.display = ''; S.fade.style.opacity = 0; S.fade.querySelector('.kd_ft').style.color = '#dff4ff'; S.fade.querySelector('.kd_fs').style.color = '#8fd0ee'; S.fade.querySelector('.kd_ft').textContent = title; S.fade.querySelector('.kd_fs').textContent = sub || ''; },
      frame: function (u) {
        var a = u < 0.4 ? u / 0.4 : (u > 0.6 ? (1 - u) / 0.4 : 1);
        S.fade.style.opacity = a.toFixed(3);
        if (u >= 0.5 && !S.ride._tp) { S.ride._tp = true; tpFn(); }
      },
      onEnd: function () { },
      msg: msg
    });
  }

  // ============================================================
  // 三、游乐园动件 & 缆车线
  // ============================================================
  // 摩天轮（R25 重做：转轮立在 XY 平面、正面朝南，从正门大道 / 航拍都看到完整圆轮，不再被看成"反的"）
  function buildFerris(root) {
    var fx = 215, fz = 78, base = 0.42, R = 9.6, hubY = base + R + 2.3;
    var mSteel = mat(0x8b97a3, 0.5, 0.5), mMetal = mat(0xc9d1d8, 0.42, 0.55), mDark = mat(0x5a6570, 0.55, 0.45);
    var g = new THREE.Group(); g.name = 'kd_ferris'; root.add(g);
    // A 字支架：左右两片（z = fz ± 1.4），每片两条腿在 X 方向张开
    [-1.4, 1.4].forEach(function (sz) {
      [-1, 1].forEach(function (sx) {
        var dx = sx * 6.4, dy = hubY - base, L = Math.hypot(dx, dy);
        var leg = new THREE.Mesh(new THREE.BoxGeometry(0.38, L, 0.38), mSteel);
        leg.position.set(fx + dx / 2, base + dy / 2, fz + sz);
        leg.rotation.z = Math.atan2(dx, dy); g.add(leg); leg.castShadow = true;
      });
      bx(g, 8.6, 0.3, 0.3, fx, base + 3.4, fz + sz, mSteel);
    });
    // 水平轴（沿 Z，贯穿两片支架）
    var ax = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3.9, 12), mMetal); ax.rotation.x = PI / 2; ax.position.set(fx, hubY, 78); g.add(ax);
    // 转轮（XY 平面）
    var wh = new THREE.Group(); wh.position.set(fx, hubY, 78); g.add(wh); S.wheel = wh;
    [-0.34, 0.34].forEach(function (oz) {
      var r1 = new THREE.Mesh(new THREE.TorusGeometry(R, 0.2, 8, 48), mMetal); r1.position.z = oz; wh.add(r1);
      var r2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.58, 0.15, 6, 36), mMetal); r2.position.z = oz; wh.add(r2);
      for (var i = 0; i < 16; i++) {
        var a = i / 16 * TAU;
        var sp = new THREE.Mesh(new THREE.BoxGeometry(0.1, R, 0.1), mMetal);
        sp.position.set(-Math.sin(a) * R / 2, Math.cos(a) * R / 2, oz); sp.rotation.z = a; wh.add(sp);
      }
    });
    for (var j = 0; j < 28; j++) { // 两片轮盘之间的横向连接杆
      var ja = j / 28 * TAU, jr = j % 2 ? R : R * 0.58;
      bx(wh, 0.1, 0.1, 0.72, -Math.sin(ja) * jr, Math.cos(ja) * jr, 0, mMetal);
    }
    // 轿厢 × 14（挂点绕 Z 旋转，始终保持竖直）
    var cols = [0xe0584c, 0xf3c34e, 0x3fb8ad, 0x8fd0ee, 0xf08fb0, 0x9b7fd4, 0xf08a3c];
    S.gondolas = [];
    for (var k = 0; k < 14; k++) {
      var ga = k / 14 * TAU;
      var pivot = new THREE.Group(); pivot.position.set(-Math.sin(ga) * R, Math.cos(ga) * R, 0); wh.add(pivot);
      var col = mat(cols[k % cols.length], 0.55);
      bx(pivot, 0.7, 0.14, 0.2, 0, -0.05, 0, mDark);
      bx(pivot, 0.14, 1.02, 0.14, 0, -1.02, 0, mDark);
      bx(pivot, 2.1, 0.18, 2.0, 0, -1.02, 0, col);           // 顶盖
      var win = mat(0xbfe4f2, 0.15, 0.2, 0x24485c);
      bx(pivot, 1.8, 0.86, 1.7, 0, -1.86, 0, win);           // 玻璃围窗
      bx(pivot, 2.1, 0.3, 2.0, 0, -2.14, 0, col);            // 底裙
      [[-0.95, -0.12, 0.12, 0.86, 0.9], [0.95, -0.12, 0.12, 0.86, 0.9], [-0.12, -0.95, 0.9, 0.12, 0.86], [-0.12, 0.95, 0.9, 0.12, 0.86]].forEach(function (p2) {
        bx(pivot, p2[2], p2[4], p2[3], p2[0], -1.86, p2[1], col); // 四角立柱
      });
      S.gondolas.push(pivot);
    }
    nm(wh);
    // 站台（南侧）+ 顶棚 + 招牌 + 排队栏杆
    bx(g, 6.6, 0.46, 3.6, fx, base, 81.6, mat(0xe9dcc0, 0.6));
    bx(g, 7.0, 0.16, 4.0, fx, base + 0.46, 81.6, K.M.red);
    [[fx - 3.0, 79.9], [fx + 3.0, 79.9], [fx - 3.0, 83.3], [fx + 3.0, 83.3]].forEach(function (p) { cy(g, 0.1, 0.11, 3.6, p[0], base + 0.4, p[1], mDark, 8); });
    bx(g, 7.2, 0.2, 4.2, fx, base + 4.0, 81.6, K.M.red);
    K.collBox(fx, fz, 13.4, 3.6, base - 0.2, base + 7.2, 'kd_ride');
    signPlane(g, '🎡 摩天轮 · 童年回忆', fx, base + 4.85, 83.75, 0, 9, 1.5, { tw: 768, th: 128, bg: '#8e2438', fg: '#ffe9a8', size: 64 });
    signPlane(g, '🎡 摩天轮 · 童年回忆', fx, base + 4.85, 79.45, PI, 9, 1.5, { tw: 768, th: 128, bg: '#8e2438', fg: '#ffe9a8', size: 64 });
  }

  function buildCoaster(root) {
    var base = 0.42, g = new THREE.Group(); g.name = 'kd_coaster'; root.add(g);
    var raw = [
      [262, 6, 1.0], [246, -8, 5.0], [256, -26, 10.0], [284, -38, 14.4], [314, -34, 11.0], [342, -42, 8.6],
      [376, -30, 12.6], [402, -6, 14.4], [404, 22, 9.0], [380, 40, 5.2], [346, 44, 4.2], [318, 28, 8.8],
      [330, 10, 5.0], [312, 2, 2.8], [288, 14, 1.6]
    ];
    var pts = raw.map(function (p) { return new THREE.Vector3(p[0], base + p[2], p[1]); });
    var cv = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
    // 双轨过山车：上层红色行车轨 + 下层白色承重轨（远处也看得清）
    var track = new THREE.Mesh(new THREE.TubeGeometry(cv, 320, 0.24, 6, true), mat(0xd9483b, 0.45, 0.3));
    track.userData.noMerge = true; g.add(track);
    var trackLow = new THREE.Mesh(new THREE.TubeGeometry(cv, 320, 0.15, 6, true), mat(0xeef1f4, 0.4, 0.5));
    trackLow.geometry.translate(0, -0.44, 0);
    trackLow.userData.noMerge = true; g.add(trackLow);
    // 支撑柱
    var n = 20;
    for (var i = 0; i < n; i++) {
      var p = cv.getPoint(i / n);
      var h = p.y - base - 0.2; if (h < 0.6) continue;
      var c = cy(g, 0.2, 0.26, h, p.x, base, p.z, K.M.steel, 6);
      c.userData.noMerge = true;
    }
    // 站台 + 招牌
    bx(g, 7.5, 0.5, 5.0, 263, base, 7, mat(0xe9dcc0, 0.6), 0);
    bx(g, 8.2, 0.22, 5.6, 263, base + 0.5, 7, K.M.teal, 0);
    signPlane(g, '🎢 过山车 · 全线 600 米', 259.5, base + 3.6, 12.6, 0, 11, 1.5, { tw: 768, th: 112, bg: '#1c4a7a', fg: '#eaf7ff', size: 60 });
    cy(g, 0.09, 0.09, 3.3, 254.4, base, 12.6, K.M.steelDark, 6); cy(g, 0.09, 0.09, 3.3, 264.6, base, 12.6, K.M.steelDark, 6);
    // 车厢 × 3
    S.cart = [];
    var cols = [0xe0584c, 0xf3c34e, 0x3fb8ad];
    for (var c2 = 0; c2 < 3; c2++) {
      var car = new THREE.Group();
      bx(car, 1.9, 0.7, 2.9, 0, 0.2, 0, mat(cols[c2], 0.5));
      bx(car, 1.7, 0.55, 1.5, 0, 0.9, -0.2, mat(0x2b3440, 0.7));
      bx(car, 0.12, 0.5, 0.9, -0.8, 0.9, 1.0, mat(cols[c2], 0.5));
      g.add(car); nm(car); S.cart.push(car);
    }
    S.coaster = { cv: cv, len: cv.getLength(), base: base };
    updateCartStatic(0);
  }
  function updateCartStatic(u) {
    var c = S.coaster; if (!c || !S.cart) return;
    for (var i = 0; i < S.cart.length; i++) {
      var ui = ((u - i * 0.03) % 1 + 1) % 1;
      var p = c.cv.getPointAt(ui), tg = c.cv.getTangentAt(ui);
      var car = S.cart[i];
      car.position.set(p.x, p.y + 0.26, p.z);
      car.rotation.y = Math.atan2(tg.x, tg.z);
      car.rotation.x = -Math.asin(clamp(tg.y, -0.9, 0.9));
    }
  }

  function buildCarousel(root) {
    var cx = 250, cz = 135, base = 0.42;
    var g = new THREE.Group(); g.name = 'kd_carousel'; root.add(g);
    cy(g, 8.6, 8.9, 0.4, cx, base, cz, K.M.cream, 30);
    cy(g, 8.0, 8.0, 0.25, cx, base + 0.4, cz, mat(0xb88a58, 0.7), 30);
    K.collCircle(cx, cz, 8.9, base - 0.2, base + 0.6, 'kd_ride');
    var rot = new THREE.Group(); rot.position.set(cx, base + 0.65, cz); g.add(rot); S.carousel = rot;
    cy(rot, 0.55, 0.7, 5.0, 0, 0, 0, mat(0xd9b25f, 0.35, 0.6), 14);
    cy(rot, 8.0, 8.0, 0.22, 0, 3.15, 0, mat(0xf3c34e, 0.6), 30);
    var roof = cy(rot, 0.2, 8.6, 2.4, 0, 5.35, 0, K.M.red, 30);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(8.62, 0.16, 6, 36), mat(0xffe9a8, 0.4, 0.2, 0x664400)); rim.rotation.x = PI / 2; rim.position.y = 5.32; rot.add(rim);
    for (var l = 0; l < 18; l++) { var a = l / 18 * TAU; var b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), mat(0xfff2c4, 0.4, 0, 0x886622)); b.position.set(Math.cos(a) * 8.7, 5.15, Math.sin(a) * 8.7); rot.add(b); }
    var hcols = [0xffffff, 0xf08fb0, 0x8fd0ee, 0xf3c34e, 0xa9e2d8];
    S.horses = [];
    for (var i = 0; i < 10; i++) {
      var ha = i / 10 * TAU, hr = 5.5;
      var grp = new THREE.Group(); grp.position.set(Math.cos(ha) * hr, 0, Math.sin(ha) * hr); grp.rotation.y = -ha + PI / 2; rot.add(grp);
      cy(grp, 0.05, 0.05, 3.15, 0, 0, 0, mat(0xd9b25f, 0.35, 0.6), 6);
      var hm = mat(hcols[i % hcols.length], 0.6);
      var body = bx(grp, 0.55, 0.62, 1.5, 0, 1.2, 0, hm);
      bx(grp, 0.4, 0.8, 0.42, 0, 1.45, 0.85, hm).rotation.x = -0.5;
      bx(grp, 0.2, 0.5, 0.7, 0, 1.95, 1.15, hm).rotation.x = 0.5;
      bx(grp, 0.5, 0.18, 1.1, 0, 1.8, -0.05, mat(i % 2 ? 0xe0584c : 0x3fb8ad, 0.7));
      S.horses.push({ g: grp, ph: i * 1.1 });
    }
    nm(rot);
    signPlane(g, '🎠 旋转木马', cx, base + 9.3, cz + 9.4, 0, 7, 1.3, { tw: 512, th: 96, bg: '#8e2438', fg: '#ffe9a8', size: 58 });
    cy(g, 0.08, 0.08, 9.0, cx - 3.4, base, cz + 9.4, K.M.steelDark, 6); cy(g, 0.08, 0.08, 9.0, cx + 3.4, base, cz + 9.4, K.M.steelDark, 6);
  }

  function buildCups(root) {
    var cx = 300, cz = 120, base = 0.42;
    var g = new THREE.Group(); g.name = 'kd_cups'; root.add(g);
    cy(g, 7.6, 7.9, 0.35, cx, base, cz, mat(0xf4e6d0, 0.6), 28);
    K.collCircle(cx, cz, 7.9, base - 0.2, base + 0.5, 'kd_ride');
    var rot = new THREE.Group(); rot.position.set(cx, base + 0.35, cz); g.add(rot); S.cups = rot;
    cy(rot, 6.8, 6.8, 0.22, 0, 0, 0, mat(0xa9e2d8, 0.5), 28);
    var ccols = [0xf08fb0, 0xf3c34e, 0x8fd0ee, 0xa9e2d8, 0x9b7fd4];
    S.cupList = [];
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * TAU, r = 3.6;
      var cup = new THREE.Group(); cup.position.set(Math.cos(a) * r, 0.22, Math.sin(a) * r); rot.add(cup);
      var cm = mat(ccols[i], 0.45);
      cy(cup, 1.15, 0.85, 1.35, 0, 0, 0, cm, 16);
      cy(cup, 0.95, 0.95, 0.08, 0, 1.3, 0, mat(0x6a4a2a, 0.5), 16);
      var handle = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 6, 12), cm); handle.position.set(1.2, 0.7, 0); cup.add(handle);
      S.cupList.push(cup);
    }
    nm(rot);
    signPlane(g, '☕ 旋转茶杯', cx, base + 3.6, cz + 10.2, 0, 6.5, 1.2, { tw: 512, th: 96, bg: '#1c7a8a', fg: '#fff3d0', size: 56 });
    cy(g, 0.08, 0.08, 3.0, cx - 3.0, base, cz + 10.2, K.M.steelDark, 6); cy(g, 0.08, 0.08, 3.0, cx + 3.0, base, cz + 10.2, K.M.steelDark, 6);
  }

  function buildPirate(root) {
    var cx = 355, cz = 108, base = 0.42, pivotY = base + 7.2;
    var g = new THREE.Group(); g.name = 'kd_pirate'; root.add(g);
    var mSteel = mat(0x8b97a3, 0.5, 0.5);
    [-3.3, 3.3].forEach(function (sx) {
      [1, -1].forEach(function (sd) {
        var dz = -sd * 5.6, dy = pivotY - base, L = Math.hypot(dy, dz);
        var leg = new THREE.Mesh(new THREE.BoxGeometry(0.34, L, 0.34), mSteel);
        leg.position.set(cx + sx, base + dy / 2, cz + dz / 2);
        leg.rotation.x = Math.atan2(dz, dy); g.add(leg);
      });
    });
    K.collBox(cx, cz, 7.4, 12.0, base - 0.2, pivotY + 0.2, 'kd_ride');
    var beam = cy(g, 0.24, 0.24, 7.6, cx, pivotY - 0.24, cz, mSteel, 10); beam.rotation.z = PI / 2; beam.position.set(cx, pivotY, cz);
    // 船身（绕 x 轴前后摆）
    var sv = new THREE.Group(); sv.position.set(cx, pivotY + 0.35, cz); g.add(sv); S.pirate = sv;
    var wood = mat(0x9a6a3c, 0.75), wood2 = mat(0x7b4f2a, 0.75), gold = mat(0xd9b25f, 0.35, 0.6);
    bx(sv, 2.3, 1.7, 9.2, 0, -2.4, 0, wood);
    bx(sv, 2.6, 0.3, 9.6, 0, -0.8, 0, wood2);
    bx(sv, 2.5, 0.26, 9.6, 0, -2.55, 0, wood2);
    var prow = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.8, 4), wood); prow.position.set(0, -1.55, 5.1); prow.rotation.x = PI / 2; prow.rotation.y = PI / 4; sv.add(prow);
    var stern = bx(sv, 2.4, 1.4, 0.5, 0, -1.5, -4.8, wood2); stern.rotation.x = -0.3;
    // 座位（两排）
    for (var s = 0; s < 4; s++) bx(sv, 1.9, 0.36, 0.3, 0, -1.2, -3 + s * 1.9, mat(0x3a2a1c, 0.8));
    for (var s2 = 0; s2 < 4; s2++) bx(sv, 1.9, 0.5, 0.16, 0, -1.0, -3.35 + s2 * 1.9, K.M.red);
    cy(sv, 0.09, 0.11, 3.4, 0, -0.8, 0.6, wood2, 6);
    var sail = bx(sv, 0.08, 1.8, 2.6, 0, 1.2, 0.2, mat(0xfff3d6, 0.9));
    bx(sv, 0.1, 0.6, 0.5, 0, 2.4, 1.9, mat(0x2b3440, 0.6));
    // 龙头
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), gold); head.position.set(0, -0.6, 4.9); sv.add(head);
    bx(sv, 0.3, 0.3, 0.9, 0, -1.15, 5.2, gold);
    nm(sv);
    signPlane(g, '🏴‍☠️ 海盗船', cx, base + 12.6, cz + 6.6, 0, 6.5, 1.2, { tw: 512, th: 96, bg: '#3a2414', fg: '#ffe3a6', size: 58 });
    sv.rotation.x = 0.06;
  }

  function buildDropRing(root) {
    var tx = 185, tz = 95, base = 0.42;
    var g = new THREE.Group(); g.name = 'kd_dropring'; root.add(g);
    var ring = new THREE.Group(); ring.position.set(tx, base + 0.8, tz); ring.visible = false; g.add(ring);
    var rm = mat(0xe0584c, 0.5), sm2 = mat(0xf3c34e, 0.55), dk = mat(0x2b3440, 0.7);
    var t1 = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.2, 8, 24), rm); t1.rotation.x = PI / 2; ring.add(t1);
    var core = cy(ring, 1.35, 1.35, 1.0, 0, -0.5, 0, dk, 12);
    for (var i = 0; i < 6; i++) {
      var a = i / 6 * TAU, x = Math.cos(a) * 2.3, z = Math.sin(a) * 2.3;
      bx(ring, 0.62, 0.42, 0.62, x, -0.6, z, sm2);
      var bk = bx(ring, 0.66, 0.8, 0.16, x + Math.cos(a) * 0.26, -0.2, z + Math.sin(a) * 0.26, rm); bk.rotation.y = -a + PI / 2;
    }
    nm(ring);
    S.dropRing = ring;
  }
  function dropY(t) {
    var base = 0.42, low = base + 0.8, high = base + 19.8;
    if (t < 3.2) return low + (high - low) * sm(t / 3.2);
    if (t < 4.6) return high;
    if (t < 5.15) { var k = (t - 4.6) / 0.55; return high - (high - low) * (k * k); }
    var q = t - 5.15;
    return low + 2.6 * Math.exp(-q * 5.5) * Math.abs(Math.sin(q * 14));
  }
  function dropRide() {
    if (S.ride) return;
    if (!S.dropRing) return;
    S.dropRing.visible = true; S.dropRing.position.y = dropY(0);
    startRide({
      kind: 'drop', title: '🗼 冲天塔', sub: '35 米高空 · 2G 速降', dur: 11, price: 15,
      frame: function (u, dt, t) {
        var y = dropY(t);
        S.dropRing.position.y = y;
        var cam = XF.engine.camera;
        cam.position.set(185 + 2.7, y + 1.55, 95 + 0.6);
        cam.lookAt(290, Math.min(y * 0.8 + 2, 34) * 0.85 + 3, 42);
      },
      onEnd: function () { S.dropRing.visible = false; S.dropRing.position.y = 1.22; },
      flag: 'kd_rode_drop', msg: '🎢 「冲天塔」速降结束！腿都软了～'
    });
  }
  function ferrisRide() {
    if (S.ride) return;
    startRide({
      kind: 'ferris', title: '🎡 摩天轮', sub: '一圈 · 俯瞰整座游乐园与果冻海', dur: 40, price: 20,
      frame: function (u, dt, t) {
        var phi = -PI / 2 + u * TAU;
        S.wheelA = phi + PI / 2;        // gondola0 在 phi 处
        var cam = XF.engine.camera, hubY = 0.42 + 9.6 + 2.3, R = 9.6;
        var ox = -Math.sin(S.wheelA) * R, oy = Math.cos(S.wheelA) * R;
        cam.position.set(215 + ox * 1.04, hubY + oy + 0.55, 78 + 2.1);
        cam.lookAt(272, 2.2 + (oy + R) * 0.42, 50);
      },
      flag: 'kd_rode_ferris', msg: '🎡 摩天轮一圈结束！最高点能看到整座康岛和果冻海～'
    });
  }
  function coasterRide() {
    if (S.ride) return;
    startRide({
      kind: 'coaster', title: '🎢 过山车', sub: '全线 600 米 · 爬升 14 米', dur: 44, price: 25, _u: 0, _max: 0,
      frame: function (u, dt, t, r) {
        var c = S.coaster; if (!c) return;
        var tg0 = c.cv.getTangentAt(r._u);
        var v = 15 * clamp(1 - 0.85 * tg0.y, 0.5, 1.55);
        r._u = (r._u + v * dt / c.len) % 1;
        if (v * 3.6 > r._max) r._max = v * 3.6;
        updateCartStatic(r._u);
        var p = c.cv.getPointAt(r._u), tg = c.cv.getTangentAt(r._u);
        var cam = XF.engine.camera;
        cam.position.set(p.x - tg.x * 5.4, p.y + 2.5, p.z - tg.z * 5.4);
        cam.lookAt(p.x + tg.x * 9, p.y + tg.y * 9 + 0.6, p.z + tg.z * 9);
        setSub('最高 ' + Math.round(r._max) + ' km/h · 抓稳啦！');
      },
      onEnd: function () { updateCartStatic(0); },
      flag: 'kd_rode_coaster', msg: '🎢 过山车跑完一圈！风在耳边呼呼地吹～'
    });
  }
  function carouselRide() {
    if (S.ride) return;
    startRide({
      kind: 'carousel', title: '🎠 旋转木马', sub: '音乐响起来了…', dur: 20, price: 10,
      frame: function (u, dt, t, r) {
        if (S.carousel) S.carousel.rotation.y = r.t * 1.3;
        var cam = XF.engine.camera, a = 0.6 + u * TAU * 1.2;
        cam.position.set(250 + Math.cos(a) * 13.6, 0.42 + 3.9 + Math.sin(u * PI) * 0.8, 135 + Math.sin(a) * 13.6);
        cam.lookAt(250, 0.42 + 2.6, 135);
      },
      onEnd: function () { },
      flag: 'kd_rode_carousel', msg: '🎠 旋转木马转呀转，一圈又一圈～'
    });
  }
  function cupsRide() {
    if (S.ride) return;
    startRide({
      kind: 'cups', title: '☕ 旋转茶杯', sub: '转啊转，越转越快…', dur: 16, price: 10,
      frame: function (u, dt, t) {
        if (S.cups) S.cups.rotation.y = u * TAU * 3.2;
        for (var i = 0; i < S.cupList.length; i++) S.cupList[i].rotation.y = u * TAU * 5 * (i % 2 ? 1 : -1);
        var cam = XF.engine.camera, a = 1.2 - u * TAU * 1.4;
        cam.position.set(300 + Math.cos(a) * 11.5, 0.42 + 4.4, 120 + Math.sin(a) * 11.5);
        cam.lookAt(300, 0.42 + 1.4, 120);
      },
      onEnd: function () { },
      flag: 'kd_rode_cups', msg: '☕ 旋转茶杯停下啦，晕乎乎～'
    });
  }
  function pirateRide() {
    if (S.ride) return;
    startRide({
      kind: 'pirate', title: '🏴‍☠️ 海盗船', sub: '荡到最高点啦！', dur: 20, price: 15,
      frame: function (u, dt, t) {
        if (!S.pirate) return;
        S.pirate.rotation.x = Math.sin(t * 1.75) * 1.02;
        var cam = XF.engine.camera;
        cam.position.set(355 - 15.5, 0.42 + 4.6 + Math.sin(t * 0.8) * 0.4, 108 + 12);
        cam.lookAt(355, 0.42 + 7.0 + Math.sin(t * 1.75) * 3.0, 108);
      },
      onEnd: function () { if (S.pirate) S.pirate.rotation.x = 0.06; },
      flag: 'kd_rode_pirate', msg: '🏴‍☠️ 海盗船荡完啦，心脏还在怦怦跳！'
    });
  }
  // 沙滩车 / 游轮 / 索道 / 云端漫步 / 滑雪
  function kartRide() {
    if (S.ride) return;
    startRide({
      kind: 'kart', title: '🏎 双人沙滩车', sub: '绕标志桶 2 圈', dur: 18, price: 30,
      frame: function (u, dt, t) {
        var a = -PI / 2 + u * TAU * 2;
        var x = 250 + Math.cos(a) * 20, z = 255 + Math.sin(a) * 11.5;
        var y = gy(x, z);
        var cam = XF.engine.camera;
        cam.position.set(K.x + x, y + 1.7 + Math.sin(t * 9) * 0.05, K.z + z);
        var a2 = a + 0.22;
        cam.lookAt(K.x + 250 + Math.cos(a2) * 20, gy(250 + Math.cos(a2) * 20, 255 + Math.sin(a2) * 11.5) + 1.1, K.z + 255 + Math.sin(a2) * 11.5);
        setSub('第 ' + Math.min(2, 1 + Math.floor(u * 2)) + ' / 2 圈');
      },
      flag: 'kd_rode_kart', msg: '🏎 沙滩车绕了两圈！沙尘滚滚～'
    });
  }
  var _cruiseCv = null;
  function cruiseCurve() {
    if (_cruiseCv) return _cruiseCv;
    var raw = [[22, 338], [64, 348], [112, 346], [170, 352], [226, 356], [282, 398], [345, 470], [430, 522], [520, 512], [610, 460], [690, 380], [738, 280], [760, 160], [772, 30], [770, -110], [744, -250], [770, -420], [700, -590], [560, -680], [410, -706], [270, -670], [150, -628], [20, -606], [-130, -598], [-290, -640], [-450, -628], [-560, -520], [-640, -370], [-688, -210], [-712, -50], [-700, 110], [-664, 270], [-590, 410], [-470, 490], [-330, 470], [-210, 430], [-120, 398], [-50, 385], [-20, 360], [4, 348]];
    _cruiseCv = new THREE.CatmullRomCurve3(raw.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); }), true, 'catmullrom', 0.35);
    return _cruiseCv;
  }
  function cruiseRide() {
    if (S.ride) return;
    startRide({
      kind: 'cruise', title: '🛳 康岛观光游轮', sub: '绕群岛一周 · 顶层露天甲板', dur: 46, price: 40,
      frame: function (u, dt, t) {
        var cv = cruiseCurve(), p = cv.getPointAt(u % 1), p2 = cv.getPointAt((u + 0.012) % 1);
        var cam = XF.engine.camera;
        cam.position.set(K.x + p.x, -0.55 + 6.4 + Math.sin(t * 1.3) * 0.22, K.z + p.z);
        cam.lookAt(K.x + p2.x, -0.4, K.z + p2.z);
      },
      msg: '🛳 游轮回到码头！白色的船身、果冻色的海，真好看～'
    });
  }
  function zipRide() {
    if (S.ride) return;
    var z = K.parts.zip; if (!z) return;
    var len = z.cv.getLength();
    startRide({
      kind: 'zip', title: '🌿 高空索道', sub: '树屋 A 上空 → 索道塔 B', dur: Math.max(8, len / 8.5), price: 30,
      frame: function (u, dt, t) {
        var e = sm(u), p = z.cv.getPointAt(e), tg = z.cv.getTangentAt(e);
        if (z.crate) z.crate.position.set(p.x, p.y - 1.05, p.z);
        var cam = XF.engine.camera;
        cam.position.set(K.x + p.x, p.y - 0.55 + Math.sin(t * 3.1) * 0.06, K.z + p.z);
        cam.lookAt(K.x + p.x + tg.x * 10, p.y - 1.3 + tg.y * 10, K.z + p.z + tg.z * 10);
      },
      onEnd: function () {
        if (z.crate) { var p0 = z.cv.getPointAt(0); z.crate.position.set(p0.x, p0.y - 1.05, p0.z); }
        var ax = 666, az = -72; XF.player.teleport(K.x + ax, gy(ax, az) + 0.25, K.z + az, PI, true);
      },
      flag: 'kd_rode_zipline', msg: '🌿 高空索道滑到索道塔 B！整片树冠都在脚下～'
    });
  }
  function skyWalkRide() {
    if (S.ride) return;
    startRide({
      kind: 'skywalk', title: '☁ 云端漫步', sub: '360° 环康岛全景飞行', dur: 44, price: 30,
      onStart: function () { K._forceVis = true; },
      frame: function (u, dt, t) {
        var cx = -150, cz = 0, a0 = -0.837, R = 620;
        var a = a0 + u * TAU, r = R + 90 * Math.sin(u * PI), alt = 96 + 22 * Math.sin(u * PI);
        var cp = { x: cx + r * Math.cos(a), y: alt, z: cz + r * Math.sin(a) };
        var hp = { x: -40, y: 100, z: -122 };
        var w = sm(u / 0.10);
        var cam = XF.engine.camera;
        cam.position.set(K.x + hp.x + (cp.x - hp.x) * w, hp.y + (cp.y - hp.y) * w + Math.sin(t * 1.1) * 0.3, K.z + hp.z + (cp.z - hp.z) * w);
        var u2 = u + 0.035, a2 = a0 + u2 * TAU, r2 = R + 90 * Math.sin(u2 * PI), alt2 = 96 + 22 * Math.sin(u2 * PI);
        var tp = { x: cx + r2 * Math.cos(a2), y: alt2 - 26, z: cz + r2 * Math.sin(a2) };
        var w2 = sm(u2 / 0.10);
        cam.lookAt(K.x + hp.x + (tp.x - hp.x) * w2, hp.y + (tp.y - hp.y) * w2, K.z + hp.z + (tp.z - hp.z) * w2);
      },
      onEnd: function () { K._forceVis = false; },
      msg: '☁ 云端漫步结束！从云端看，整座康岛像一串撒在海上的绿宝石～'
    });
  }
  function skiRide() {
    if (S.ride) return;
    var ox = 7940, oz = 7770;     // kang_aurora 室内 origin
    startRide({
      kind: 'ski', title: '⛷ 滑雪速降', sub: '三公里雪道 · 80 米落差（模拟）', dur: 11,
      frame: function (u, dt, t) {
        var e = sm(u);
        // Catmull-Rom 四点：雪道顶 → 中段 → 底
        var P0 = [ox - 26, 10.2, oz - 18], P1 = [ox - 8, 6.6, oz - 22], P2 = [ox + 8, 3.4, oz + 4], P3 = [ox + 26, 1.35, oz + 12];
        function bez(s, arr) { var m = 1 - s; return m * m * m * arr[0][0] + 3 * m * m * s * arr[1][0] + 3 * m * s * s * arr[2][0] + s * s * s * arr[3][0]; }
        var arrX = [[P0[0]], [P1[0]], [P2[0]], [P3[0]]];
        // 直接逐分量三次贝塞尔
        var m = 1 - e;
        var x = m * m * m * P0[0] + 3 * m * m * e * P1[0] + 3 * m * e * e * P2[0] + e * e * e * P3[0] + Math.sin(t * 2.6) * 1.6;
        var y = m * m * m * P0[1] + 3 * m * m * e * P1[1] + 3 * m * e * e * P2[1] + e * e * e * P3[1] + 0.9;
        var z = m * m * m * P0[2] + 3 * m * m * e * P1[2] + 3 * m * e * e * P2[2] + e * e * e * P3[2];
        var e2 = Math.min(1, e + 0.03), m2 = 1 - e2;
        var x2 = m2 * m2 * m2 * P0[0] + 3 * m2 * m2 * e2 * P1[0] + 3 * m2 * e2 * e2 * P2[0] + e2 * e2 * e2 * P3[0];
        var y2 = m2 * m2 * m2 * P0[1] + 3 * m2 * m2 * e2 * P1[1] + 3 * m2 * e2 * e2 * P2[1] + e2 * e2 * e2 * P3[1] + 0.9;
        var z2 = m2 * m2 * m2 * P0[2] + 3 * m2 * m2 * e2 * P1[2] + 3 * m2 * e2 * e2 * P2[2] + e2 * e2 * e2 * P3[2];
        var cam = XF.engine.camera;
        cam.position.set(x, y, z); cam.lookAt(x2, y2 - 0.6, z2);
      },
      onEnd: function () { XF.player.teleport(ox, 0.1, oz + 16, PI, true); },
      flag: 'kd_did_ski', msg: '⛷ 一口气滑到雪道底！雪风呼呼地吹～'
    });
  }

  // 极光穹顶东侧缆车站前 · 临海观景平台（岸边地形太陡，垫一层可行走平台；随岛屿整体平移 (-10,+170)）
  function buildAuroraApron(root) {
    var g = new THREE.Group(); g.name = 'kd_aurora_apron'; root.add(g);
    var top = 0.72, m1 = mat(0xcfc3ad, 0.85), m2 = mat(0xe9dcc0, 0.75);
    bx(g, 32.4, 0.62, 5.8, 164, 0.1, -401.3, m1);
    bx(g, 32.8, 0.12, 6.2, 164, top - 0.12, -401.3, m2);
    bx(g, 14.4, 0.62, 12.2, 155, 0.1, -410, m1);
    bx(g, 14.8, 0.12, 12.6, 155, top - 0.12, -410, m2);
    [[149, -398.8], [156, -398.8], [163.2, -398.8], [171, -398.8], [178.6, -398.8], [148.7, -405], [148.7, -411.5], [148.7, -416]].forEach(function (p) { cy(g, 0.07, 0.08, 1.0, p[0], top, p[1], K.M.steelDark, 6); });
    K.walkDecks.push({ x0: 148.2, x1: 180, z0: -404.2, z1: -398.5, y: top });
    K.walkDecks.push({ x0: 148.2, x1: 162.2, z0: -416, z1: -404.2, y: top });
  }

  // 缆车线（装饰）+ 移动吊厢
  function cableLine(parent, a, b, sag, r) {
    var pts = [];
    for (var i = 0; i <= 18; i++) { var t = i / 18; pts.push(new THREE.Vector3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * PI) * sag, a.z + (b.z - a.z) * t)); }
    var cv = new THREE.CatmullRomCurve3(pts);
    var m = new THREE.Mesh(new THREE.TubeGeometry(cv, 26, r || 0.1, 5, false), K.M.steelDark);
    m.castShadow = false; m.userData.noMerge = true; parent.add(m);
    return cv;
  }
  function buildCables(root) {
    var hm = K.parts.hotelMast, hubM = K.parts.hubMast, lt = K.parts.lotus, ms = K.parts.mainStation;
    if (!hm) return;
    if (hubM && lt) cableLine(root, lt.mastA, hubM, 15);
    if (lt && ms) cableLine(root, lt.mastB, { x: ms.mastX, y: ms.mastY, z: ms.mastZ }, 10);
    var keys = ['hotspring', 'aurora', 'volcano', 'green', 'beach', 'happy', 'explore'];
    var sagMap = { hotspring: 26, aurora: 42, volcano: 36, green: 20, beach: 14, happy: 30, explore: 30 };
    var movingKeys = { beach: 1, aurora: 1 };
    keys.forEach(function (k) {
      var g = GATES[k]; if (!g) return;
      var m = mastOf(g.mast); if (!m) return;
      var cv = cableLine(root, hm, m, sagMap[k] || 26, 0.12);
      if (movingKeys[k]) {
        for (var j = 0; j < 2; j++) {
          var cab = new THREE.Group(); cab.userData.noMerge = true;
          var col = mat(k === 'beach' ? 0x8fd0ee : 0xdfeaf2, 0.3, 0.2);
          bx(cab, 1.7, 0.18, 1.7, 0, -1.35, 0, col); bx(cab, 1.3, 0.7, 1.3, 0, -1.2, 0, mat(0xbfe4f2, 0.12, 0.2, 0x2a4a5e));
          bx(cab, 0.1, 0.6, 0.1, 0, -0.6, 0, K.M.steelDark);
          root.add(cab); nm(cab);
          S.cabins.push({ g: cab, cv: cv, ph: j * 0.5, spd: 0.045 + j * 0.004 });
        }
      }
    });
  }

  // ============================================================
  // 三·B、康岛大马戏团 · 填满游乐园（R25）
  // 铺装步道网 / 彩旗 / 花坛 / 摊位 / 飓风飞椅 / 迷你小火车 / 野餐区 / 树木长椅路灯
  // ============================================================
  function buildParkFill(root) {
    var g = new THREE.Group(); g.name = 'kd_park_fill'; root.add(g);
    var Y = 0.42;                     // 广场铺地顶面
    var M = K.M;
    function rb(pts, w, m, yo) { return K.ribbon(g, pts, w, m || M.pathWhite, yo === undefined ? 0.16 : yo); }
    function boxM(w, h, d, x, y, z, m, ry) { return K.box(g, w, h, d, x, y, z, m, ry); }
    function gyP(x, z) { return Y; }

    // ---------- 0. 广场铺装：同心环带 + 放射拼色 + 草坪环（把大片米色地面打散成游乐园广场）----------
    var ST = { cx: 290, cz: 42, y: 0.438 };
    function ringSeg(r0, r1, a0, a1, col, rough) {
      var geo = new THREE.RingGeometry(r0, r1, 20, 1, a0, a1 - a0);
      var m = new THREE.Mesh(geo, mat(col, rough === undefined ? 0.85 : rough));
      m.rotation.x = -PI / 2; m.position.set(ST.cx, ST.y, ST.cz); m.receiveShadow = true; m.userData.noMerge = true; g.add(m); return m;
    }
    function mosaic(r0, r1, n, cA, cB, off) {
      for (var q = 0; q < n; q++) { var a0 = q / n * TAU + (off || 0); ringSeg(r0, r1, a0, a0 + TAU / n, q % 2 ? cA : cB); }
    }
    ringSeg(0, 20, 0, TAU, 0xd9c9a8);                                   // 中心（大棚脚下）
    mosaic(20, 29, 16, 0xd9645a, 0xf5edd8, 0.1);                        // 大棚外红白圈
    ringSeg(29, 30.4, 0, TAU, 0xfdfaf2);
    ringSeg(30.4, 44, 0, TAU, 0xe9d8b6);                                // 内环暖沙色
    mosaic(44, 56, 28, 0x62bdb4, 0xf1e6cc);                             // 青白放射拼色环
    ringSeg(56, 57.6, 0, TAU, 0xe0b55a, 0.5);                           // 金线
    mosaic(57.6, 70, 24, 0xdcc59e, 0xd2b98d, 0.13);
    ringSeg(70, 71.4, 0, TAU, 0xfbf7ee);
    mosaic(71.4, 109, 16, 0x7cc06a, 0xe6d4ad, 0.06);                    // 草绿 / 米色 相间扇区
    ringSeg(109, 110.6, 0, TAU, 0xfbf7ee);
    mosaic(110.6, 143.5, 24, 0xe6d3ac, 0xdcc59a, 0.05);
    ringSeg(143.5, 148.6, 0, TAU, 0xf6f2e6, 0.7);                       // 外圈白色路缘

    // ---------- 1. 步道网（白色主步道 + 暖色边线）----------
    var PATHS = [
      [[150, 42], [176, 42], [202, 42], [232, 41], [262, 41], [292, 40], [304, 40]],                         // 正门大道
      [[150, 42], [176, 42], [202, 42], [232, 41], [262, 41], [292, 40], [304, 40]],                         // (边线同线复用)
      [[204, 42], [207, 58], [211, 72], [215, 79], [215, 85.8]],                                                           // 摩天轮
      [[238, 41], [247, 26], [258, 14], [262, 8]],                                                            // 过山车
      [[184, 44], [183, 64], [185, 84], [185, 91]],                                                           // 冲天塔
      [[168, 55], [173, 49], [184, 43]],                                                                      // 售票处
      [[248, 41], [247, 62], [248, 80], [250, 96], [250, 122]],                                              // 南大道 → 旋转木马
      [[248, 84], [266, 94], [288, 104], [300, 111]],                                                        // → 旋转茶杯
      [[300, 111], [318, 112], [338, 110], [349, 108]],                                                       // → 海盗船
      [[246, 70], [235, 100], [230, 130], [232, 168]],                                                       // → 海盗船餐厅
      [[186, 48], [190, 80], [192, 110], [192, 133]],                                                         // → 碰碰车
      [[302, 64], [318, 72], [340, 74], [360, 66], [372, 52], [380, 62], [388, 82]],                          // 绕马戏大棚 → 古堡
      [[196, 40], [195, 22], [195, 4], [195, -3]],                                                            // → 飓风飞椅
      [[300, 113], [325, 125], [348, 138], [355, 148]],                                                       // → 迷你小火车
      [[299, 40], [303, 40]],                                                                                 // 进大棚红毯
      [[163, 35], [176, 30], [195, 24]]                                                                       // 北侧小环
    ];
    PATHS.forEach(function (p, i) { if (i === 1) return; K.ribbon(g, p, i === 0 ? 6.2 : 3.4, i === 0 ? M.pathWhite : M.pathSlate, 0.17); });
    K.ribbon(g, [[154, 42], [290, 40]], 0.5, M.yellow, 0.19);        // 大道中线
    K.ribbon(g, [[296, 40], [303, 40]], 3.2, M.red, 0.2);            // 红毯

    // ---------- 2. 摊位（游戏摊 + 小吃摊）----------
    function booth(x, z, ry, col, title, sub, bg) {
      var t = new THREE.Group(); t.position.set(x, Y, z); t.rotation.y = ry || 0; g.add(t);
      K.box(t, 3.4, 2.5, 2.3, 0, 0, 0, M.cream);
      K.box(t, 3.6, 0.16, 0.8, 0, 1.0, 1.35, M.white);
      K.box(t, 3.0, 0.3, 0.7, 0, 2.5, 0.95, M.blue);                 // 柜台灯带
      for (var i = 0; i < 5; i++) K.box(t, 0.72, 0.12, 2.7, -1.44 + i * 0.72, 3.25, 0.55, i % 2 ? M.white : col, 0).rotation.x = 0.34;
      K.box(t, 3.6, 0.18, 0.24, 0, 2.86, 1.82, col);
      var tex = XF.world.mats.textTexture(title, { w: 512, h: 96, bg: bg || '#1d4d6a', fg: '#fff6dc', size: 52 });
      var sm = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.62), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }));
      sm.position.set(0, 3.02, 1.98); t.add(sm); sm.userData.noMerge = true;
      if (sub) {
        var tex2 = XF.world.mats.textTexture(sub, { w: 512, h: 72, bg: '#fdf6e3', fg: '#7a3b1d', size: 38 });
        var sm2 = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.4), new THREE.MeshBasicMaterial({ map: tex2, toneMapped: false, side: THREE.DoubleSide }));
        sm2.position.set(0, 1.45, 1.18); t.add(sm2); sm2.userData.noMerge = true;
      }
      K.collBox(x, z, 3.6, 2.6, Y - 0.3, Y + 3.3, 'kd_booth');
      return t;
    }
    // 北侧一排游戏摊（朝南）
    booth(205, 35.4, 0, M.red, '🎯 套圈圈', '10 元 5 个圈', '#8e2438');
    booth(219, 35.4, 0, M.teal, '🎣 捞金鱼', '捞到就带走', '#186a78');
    booth(233, 35.4, 0, M.orange, '🔫 打气球', '百发百中？', '#a14a1e');
    // 南侧一排小吃摊（朝北）
    booth(262, 49.0, PI, M.red, '🌭 热狗屋', '现烤热狗', '#8e2438');
    booth(276, 49.0, PI, M.pink, '🍭 棉花糖', '云朵一样甜', '#9c3566');
    booth(290, 49.0, PI, M.yellow, '🍦 冰淇淋', '双球甜筒', '#b9862a');
    // ---------- 3. 彩旗串（大道上空）----------
    (function () {
      var cols = [M.red, M.yellow, M.teal, M.blue, M.pink, M.orange, M.purple];
      [166, 194, 222, 250, 278].forEach(function (px, i) {
        [-5.6, 5.6].forEach(function (dx) { K.box(g, 0.16, 7.4, 0.16, px + dx, Y, 41.6, M.white); });
        for (var k = 0; k < 11; k++) {
          var t = (k + 0.5) / 11;
          var fxp = px - 5.6 + 11.2 * t, fyp = Y + 7.2 - Math.sin(t * PI) * 1.5;
          K.box(g, 0.56, 0.5, 0.05, fxp, fyp - 0.5, 41.6, cols[(k + i) % cols.length]).rotation.z = 0.78;
        }
      });
    })();

    // ---------- 4. 花坛 / 树木 / 长椅 / 路灯 / 垃圾桶 ----------
    function planter(x, z, r) {
      K.cyl(g, r, r + 0.1, 0.55, x, Y, z, M.stone, 14);
      K.cyl(g, r - 0.22, r - 0.22, 0.12, x, Y + 0.55, z, M.leafDark, 14);
      for (var k = 0; k < 6; k++) {
        var a = k / 6 * TAU + x * 0.3;
        K.sph(g, 0.34, x + Math.cos(a) * r * 0.5, Y + 0.95, z + Math.sin(a) * r * 0.5, k % 2 ? M.pink : M.yellow, 8, 6);
      }
      K.sph(g, 0.42, x, Y + 1.02, z, M.leaf, 8, 6);
    }
    [[180, 50.2, 1.5], [244, 46.6, 1.3], [296, 46.4, 1.3], [170, 34.6, 1.4], [270, 36.4, 1.3], [308, 32.6, 1.5], [224, 62, 1.6], [266, 82, 1.5], [318, 86, 1.5], [214, 122, 1.6], [352, 138, 1.5], [378, 112, 1.6]].forEach(function (p) { planter(p[0], p[1], p[2]); });
    [[162, 60, 1.0], [170, 78, 0.9], [166, 108, 1.0], [188, 140, 1.0], [212, 172, 1.0], [262, 174, 0.95], [286, 184, 0.9], [324, 174, 0.95], [346, 168, 0.9], [392, 148, 1.0], [404, 108, 1.0], [414, 88, 0.95], [232, -22, 1.05], [208, -42, 1.0], [176, -28, 1.0], [163, 2, 0.95], [356, -60, 1.0], [372, -30, 1.0], [304, -86, 1.0], [240, -70, 1.0], [190, -70, 1.0], [406, 58, 0.9]].forEach(function (p, i) {
      try { if (i % 3 === 0) K.palm(g, p[0], p[1], p[2], 7700 + i); else K.tree(g, p[0], p[1], p[2], 7800 + i); } catch (e) { }
    });
    function bench(x, z, ry) {
      var t = new THREE.Group(); t.position.set(x, Y, z); t.rotation.y = ry || 0; g.add(t);
      K.box(t, 2.5, 0.14, 0.7, 0, 0.5, 0, M.teak); K.box(t, 2.5, 0.62, 0.12, 0, 0.62, -0.35, M.teak);
      K.box(t, 0.14, 0.5, 0.64, -1.05, 0, 0, M.steelDark); K.box(t, 0.14, 0.5, 0.64, 1.05, 0, 0, M.steelDark);
    }
    bench(206, 50.4, 0); bench(268, 51.2, 0); bench(284, 34.4, PI); bench(196, 33.6, PI); bench(222, 116, 1.57); bench(316, 104, -1.2); bench(356, 150, 0.4); bench(246, 138, PI);
    [160, 180, 208, 240, 268, 292].forEach(function (px) { K.lamp(g, px, 46.4, 3.6, M.neonWarm); });
    [172, 200, 228, 256, 286].forEach(function (px) { K.lamp(g, px, 37.2, 3.6, M.neonWarm); });
    [[214, 62], [248, 100], [300, 108], [184, 66], [372, 60], [266, 134], [330, 138], [194, 18]].forEach(function (p) { try { K.lamp(g, p[0], p[1], 3.4, M.neonWarm); } catch (e) { } });
    [[192, 49.6], [246, 48.6], [300, 47.6], [252, 100.6], [186, 100], [338, 116], [354, 160]].forEach(function (p) { K.cyl(g, 0.32, 0.28, 0.9, p[0], Y, p[1], M.steelDark, 8); K.cyl(g, 0.36, 0.36, 0.1, p[0], Y + 0.9, p[1], M.teal, 8); });

    // ---------- 5. 飓风飞椅（(195,-8)）----------
    (function () {
      var cx = 195, cz = -8;
      K.cyl(g, 0.55, 0.7, 12.6, cx, Y, cz, M.white, 12);
      for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; K.cyl(g, 0.1, 0.1, 0.5, cx + Math.cos(a) * 6.4, Y, cz + Math.sin(a) * 6.4, M.steelDark, 6); }
      K.cyl(g, 7.6, 0.8, 2.2, cx, Y + 10.6, cz, M.red, 20);
      K.cyl(g, 7.9, 7.9, 0.25, cx, Y + 10.55, cz, M.gold, 20);
      var tc = [M.pink, M.yellow, M.teal, M.blue, M.orange, M.purple];
      for (var k = 0; k < 12; k++) {
        var b = k / 12 * TAU, rx = cx + Math.cos(b) * 6.2, rz = cz + Math.sin(b) * 6.2;
        for (var s = 0; s < 3; s++) K.cyl(g, 0.025, 0.025, 4.8, rx + Math.cos(s * 2.1) * 0.2, Y + 5.6, rz + Math.sin(s * 2.1) * 0.2, M.steel, 4);
        K.box(g, 0.9, 0.16, 0.9, rx, Y + 5.3, rz, tc[k % 6]);
        K.box(g, 0.9, 0.9, 0.14, rx - Math.cos(b) * 0.42, Y + 5.5, rz - Math.sin(b) * 0.42, tc[k % 6], -b + PI / 2);
      }
      signPlane(g, '🎪 飓风飞椅', cx, Y + 4.6, cz + 8.6, 0, 6.4, 1.15, { tw: 512, th: 96, bg: '#8e2438', fg: '#ffe9a8', size: 56 });
      cy(g, 0.07, 0.08, 4.0, cx - 2.7, Y, cz + 8.6, M.steelDark, 6); cy(g, 0.07, 0.08, 4.0, cx + 2.7, Y, cz + 8.6, M.steelDark, 6);
    })();

    // ---------- 6. 迷你小火车（(364,146) 椭圆环线）----------
    (function () {
      var cx = 364, cz = 146, rx = 23, rz = 12.5;
      var pts = [];
      for (var i = 0; i < 28; i++) { var a = i / 28 * TAU; pts.push(new THREE.Vector3(cx + Math.cos(a) * rx, Y + 0.22, cz + Math.sin(a) * rz)); }
      var cv = new THREE.CatmullRomCurve3(pts, true);
      var rail = new THREE.Mesh(new THREE.TubeGeometry(cv, 80, 0.11, 6, true), M.steel); rail.userData.noMerge = true; g.add(rail);
      var rail2 = new THREE.Mesh(new THREE.TubeGeometry(cv, 80, 0.07, 5, true), M.steelDark); rail2.geometry.translate(0, -0.32, 0); rail2.userData.noMerge = true; g.add(rail2);
      for (var s = 0; s < 40; s++) { var sa = s / 40 * TAU; K.box(g, 0.22, 0.12, 2.3, cx + Math.cos(sa) * rx, Y + 0.04, cz + Math.sin(sa) * rz, M.woodDark, -sa); }
      // 小火车（车头 + 2 节车厢），停在车站一侧
      var cols = [M.red, M.yellow, M.teal];
      for (var c2 = 0; c2 < 3; c2++) {
        var u = 0.62 - c2 * 0.085, p = cv.getPointAt(u), tg = cv.getTangentAt(u);
        var car = new THREE.Group(); car.position.set(p.x, p.y + 0.32, p.z); car.rotation.y = Math.atan2(tg.x, tg.z);
        if (c2 === 0) {
          K.box(car, 1.5, 1.0, 2.6, 0, 0, 0, M.red); K.box(car, 1.3, 0.9, 1.2, 0, 1.0, 0.3, M.blue);
          K.cyl(car, 0.24, 0.28, 0.9, 0, 1.2, -0.8, M.steelDark, 8); K.cyl(car, 0.32, 0.32, 0.12, 0, 2.1, -0.8, M.gold, 8);
        } else {
          K.box(car, 1.5, 0.6, 2.4, 0, 0, 0, cols[c2]); K.box(car, 1.3, 0.55, 2.2, 0, 0.6, 0, M.cream);
          K.box(car, 1.6, 0.14, 2.5, 0, 1.15, 0, cols[c2]);
        }
        g.add(car); nm(car);
      }
      K.box(g, 7.0, 0.35, 2.6, cx, Y, cz + rz + 1.9, M.cream); K.box(g, 7.4, 0.14, 3.0, cx, Y + 0.35, cz + rz + 1.9, M.red);
      signPlane(g, '🚂 康岛小火车 · 环园线', cx, Y + 3.2, cz + rz + 3.6, 0, 8.4, 1.2, { tw: 768, th: 96, bg: '#8e2438', fg: '#ffe9a8', size: 54 });
      cy(g, 0.08, 0.08, 2.9, cx - 3.6, Y, cz + rz + 3.6, M.steelDark, 6); cy(g, 0.08, 0.08, 2.9, cx + 3.6, Y, cz + rz + 3.6, M.steelDark, 6);
    })();

    // ---------- 7. 野餐休息区（遮阳伞 + 桌椅）----------
    function parasol(x, z, col) {
      K.cyl(g, 0.06, 0.07, 2.5, x, Y, z, M.white, 6);
      K.cone(g, 1.9, 0.7, x, Y + 2.3, z, col, 10);
      K.cyl(g, 0.75, 0.75, 0.1, x, Y + 0.72, z, M.white, 12);
      K.cyl(g, 0.1, 0.12, 0.72, x, Y, z, M.steelDark, 6);
      [[1.15, 0], [-1.15, 0], [0, 1.15], [0, -1.15]].forEach(function (p) { K.cyl(g, 0.28, 0.3, 0.46, x + p[0], Y, z + p[1], col, 8); });
    }
    parasol(168, 124, M.pink); parasol(182, 152, M.teal); parasol(160, 148, M.yellow); parasol(172, -50, M.blue); parasol(390, 128, M.orange); parasol(232, 170, M.teal);

    // ---------- 8. 门口导览图 / 演出时刻牌 ----------
    (function () {
      K.box(g, 0.24, 2.6, 0.24, 156, Y, 50.8, M.steelDark); K.box(g, 0.24, 2.6, 0.24, 156, Y, 53.2, M.steelDark);
      K.box(g, 0.3, 1.7, 3.4, 156, Y + 2.3, 52, M.cream);
      signPlane(g, '康岛大马戏团 · 导览图', 155.82, Y + 3.25, 52, -PI / 2, 3.0, 0.55, { tw: 512, th: 96, bg: '#fdf6e3', fg: '#8e2438', size: 48 });
      K.box(g, 0.24, 2.4, 0.24, 160, Y, 31.5, M.steelDark); K.box(g, 0.24, 2.4, 0.24, 160, Y, 35.5, M.steelDark);
      K.box(g, 3.4, 1.6, 0.25, 160, Y + 2.1, 33.5, M.steelDark);
      signPlane(g, '今日演出  大马戏 10:30 / 14:00 / 19:00', 160, Y + 2.9, 33.66, 0, 3.6, 0.62, { tw: 768, th: 96, bg: '#123c52', fg: '#ffe9a8', size: 42 });
    })();

    // ---------- 9. 主岛海岸线步道（从私家码头沿海岸绕到金沙海滩、再往东）----------
    K.ribbon(g, [[-140, 296], [-112, 300], [-80, 306], [-40, 310], [0, 312], [40, 314], [70, 304], [86, 286], [96, 272]], 3.2, M.pathWhite, 0.07);
    K.ribbon(g, [[150, 286], [190, 296], [232, 300], [268, 292], [300, 272], [322, 246]], 3.2, M.pathWhite, 0.07);
  }

  // ============================================================
  // 三·C、各外岛人行步道网（R25：每座岛从缆车站到各景点都有路可走）
  // ============================================================
  function buildWalkways(root) {
    var g = new THREE.Group(); g.name = 'kd_walkways'; root.add(g);
    var M = K.M;
    var C = { hotspring: [-290, -460], aurora: [50, -480], green: [-420, 310], food: [40, 440], happy: [470, 310], explore: [610, -115], lotus: [-505, 165] };
    function rw(id, pts, w, m) {
      var c = C[id]; if (!c) return;
      K.ribbon(g, pts.map(function (p) { return [c[0] + p[0], c[1] + p[1]]; }), w || 3.0, m || M.pathWhite, 0.08);
    }
    // —— 温泉岛：站前 → 牌坊 → 六池环线 → 更衣室 → 水上乐园 ——
    rw('hotspring', [[0, 104], [0, 90], [0, 70]], 3.4);
    rw('hotspring', [[0, 66], [0, 52], [-8, 40], [-18, 26], [-28, 14]], 3.2);
    rw('hotspring', [[0, 66], [12, 68], [24, 70]], 3.0);
    rw('hotspring', [[-28, 14], [-40, 6], [-46, -2]], 2.8);
    rw('hotspring', [[-18, 26], [-6, 16], [8, 8], [22, 2], [40, 6], [46, 14]], 2.8);
    rw('hotspring', [[22, 2], [10, 18], [4, 30], [0, 44]], 2.6);
    rw('hotspring', [[-28, 14], [-46, 22], [-66, 30], [-86, 40], [-102, 42]], 3.0);
    rw('hotspring', [[0, 52], [10, 50], [22, 44], [34, 34]], 2.6);
    // —— 极光穹顶：门前广场环线 ＋ 东西两翼 ＋ 缆车站连廊（apron 之外的地面）——
    rw('aurora', [[0, 72], [0, 88], [0, 96]], 5.0);
    rw('aurora', [[0, 84], [-30, 86], [-62, 84], [-92, 82], [-118, 74]], 3.6);
    rw('aurora', [[0, 84], [30, 86], [62, 84], [92, 80], [114, 78]], 3.6);
    rw('aurora', [[-118, 74], [-110, 94], [-80, 100], [-40, 100], [0, 98], [40, 100], [80, 100], [110, 94], [114, 78]], 3.0);
    rw('aurora', [[-30, 86], [-34, 62], [-36, 40]], 2.8);
    rw('aurora', [[30, 86], [36, 62], [38, 40]], 2.8);
    rw('aurora', [[-92, 82], [-108, 60], [-124, 40]], 2.6);
    rw('aurora', [[92, 80], [108, 60], [122, 42]], 2.6);
    // —— 绿坪：站 → 野餐 → 帐篷 ——
    rw('green', [[0, 48], [-2, 34], [-6, 18], [-8, 0], [-2, -20]], 3.0);
    rw('green', [[-6, 18], [-26, 12], [-44, 4]], 2.6);
    rw('green', [[-6, 18], [16, 14], [36, 6], [52, -4]], 2.6);
    rw('green', [[-8, 0], [-30, -12], [-52, -22]], 2.4);
    // —— 风味岛：石板步行街主街 + 两条横街 + 观景平台 ——
    rw('food', [[-10, -104], [-10, -84], [-8, -64], [-8, -40], [-8, -16], [-8, 8], [-8, 30]], 4.2, M.pathSlate);
    rw('food', [[-16, -60], [-8, -58], [4, -56]], 2.4, M.pathSlate);
    rw('food', [[-16, -40], [-8, -38], [4, -36]], 2.4, M.pathSlate);
    rw('food', [[-16, -20], [-8, -18], [4, -16]], 2.4, M.pathSlate);
    rw('food', [[-16, 0], [-8, 2], [4, 4]], 2.4, M.pathSlate);
    rw('food', [[-8, 30], [-4, 48], [0, 62], [2, 72]], 3.2, M.pathSlate);
    rw('food', [[4, -56], [14, -52], [22, -46]], 2.4, M.pathSlate);
    rw('food', [[4, -36], [14, -32], [22, -28]], 2.4, M.pathSlate);
    rw('food', [[4, -16], [14, -12], [22, -8]], 2.4, M.pathSlate);
    rw('food', [[4, 4], [14, 8], [22, 12]], 2.4, M.pathSlate);
    // —— 欢乐岛：站 → 大泳池 / 滑梯 / 充气城堡 / 小食亭 ——
    rw('happy', [[-100, -62], [-84, -50], [-64, -36], [-40, -24], [-16, -12], [0, 0]], 3.4);
    rw('happy', [[-40, -24], [-38, 0], [-20, 16], [0, 26]], 3.0);
    rw('happy', [[0, 0], [28, 8], [52, 22], [72, 44], [76, 50]], 3.2);
    rw('happy', [[52, 22], [58, 36], [66, 52]], 2.8);
    rw('happy', [[28, 8], [30, -14], [38, -32]], 2.6);
    rw('happy', [[52, 22], [96, 40], [130, 82], [160, 108]], 2.8);
    // —— 探险岛：站 → 树屋 A / 索道 / 营地 / 树屋 B ——
    rw('explore', [[-100, 10], [-82, 4], [-62, -8], [-46, -20]], 3.0);
    rw('explore', [[-62, -8], [-40, 4], [-18, 14], [0, 22], [22, 28], [44, 32]], 2.8);
    rw('explore', [[-46, -20], [-30, -34], [-12, -42], [10, -40]], 2.6);
    rw('explore', [[0, 22], [18, 8], [44, 0], [70, 4], [104, 12], [128, 16]], 2.8);
  }

  // ============================================================
  // 三·D、中转枢纽补充：停车场 + 车辆 + 大巴落客区 + 员工通道 + 斑马线
  // ============================================================
  function buildHubPlus(root) {
    var g = new THREE.Group(); g.name = 'kd_hub_plus'; root.add(g);
    var M = K.M, hx = K.HUB.x, hz = K.HUB.z, DY = K.HUB.deck + 0.01;
    function hb(w, h, d, lx, ly, lz, m, ry) { return K.box(g, w, h, d, hx + lx, DY + ly, hz + lz, m, ry); }
    function car(lx, lz, ry, col) {
      var t = new THREE.Group(); t.position.set(hx + lx, DY, hz + lz); t.rotation.y = ry; g.add(t);
      K.box(t, 1.9, 0.7, 4.4, 0, 0.3, 0, col);
      K.box(t, 1.78, 0.62, 2.3, 0, 1.0, -0.15, mat(0x2c3e4a, 0.3, 0.2));
      K.box(t, 1.82, 0.16, 2.1, 0, 1.15, -0.15, col);
      K.box(t, 1.5, 0.5, 0.06, 0, 0.95, 1.02, mat(0x9fd3ea, 0.15, 0.2));
      [[-0.95, 1.4], [0.95, 1.4], [-0.95, -1.4], [0.95, -1.4]].forEach(function (p) {
        var w = K.mk(t, new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10), mat(0x1c2228, 0.8), p[0], 0.34, p[1]); w.rotation.z = PI / 2;
      });
      K.box(t, 0.5, 0.16, 0.06, -0.55, 0.62, 2.2, mat(0xfff3c4, 0.3, 0, 0x554400));
      K.box(t, 0.5, 0.16, 0.06, 0.55, 0.62, 2.2, mat(0xfff3c4, 0.3, 0, 0x554400));
      return t;
    }
    // ---- 1. 社会车辆停车场（东侧 local x 56..118，z 44..84；站台以东 8m 净空）----
    var px0 = 56, px1 = 118, pz0 = 44, pz1 = 84;
    hb(px1 - px0 + 5, 0.06, pz1 - pz0 + 5, (px0 + px1) / 2, 0.0, (pz0 + pz1) / 2, mat(0x4a5560, 0.85));
    for (var r = 0; r < 2; r++) {
      var zr = r === 0 ? pz0 + 3.4 : pz1 - 3.4;
      for (var s2 = 0; s2 <= 10; s2++) hb(0.16, 0.04, 5.6, px0 + 1 + s2 * 6.0, 0.07, zr, M.white);
      hb((px1 - px0) - 1, 0.04, 0.16, (px0 + px1) / 2, 0.07, r === 0 ? zr + 2.8 : zr - 2.8, M.white);
    }
    var carCols = [0xe0584c, 0xf3f6f8, 0x3f9ad6, 0xf3c34e, 0x4f5d6b, 0x7ed0b8, 0xf08fb0, 0xffffff, 0x2c6e8f, 0xd9d3c8, 0xf08a3c, 0x8e9aa6];
    var ci = 0;
    for (var r2 = 0; r2 < 2; r2++) {
      var zc = r2 === 0 ? pz0 + 3.4 : pz1 - 3.4, ry = r2 === 0 ? PI : 0;
      for (var k = 0; k < 10; k++) {
        if ((k + r2 * 3) % 4 === 2) continue;
        car(px0 + 4 + k * 6.0, zc, ry + ((k % 3) - 1) * 0.04, mat(carCols[ci++ % carCols.length], 0.45, 0.25));
      }
    }
    // 充电桩 × 4（北排车位后侧）
    for (var c2 = 0; c2 < 4; c2++) {
      var qx = px0 + 13 + c2 * 12;
      hb(0.5, 1.5, 0.4, qx, 0.1, pz0 - 1.2, M.white);
      hb(0.62, 0.3, 0.5, qx, 1.55, pz0 - 1.2, M.teal);
      hb(0.1, 0.5, 0.1, qx + 0.3, 1.1, pz0 - 1.05, M.black);
    }
    K.cyl(g, 0.14, 0.16, 4.8, hx + px0 - 2.8, DY, hz + pz0 + 2, M.steel, 8);
    K.sign(g, '🅿 社会车辆停车场 · 小车 10 元/天 · 新能源充电车位', hx + px0 - 2.8, DY + 5.5, hz + pz0 + 2, 0, 12.6, 1.4, { tw: 1024, th: 112, bg: '#1657a0', fg: '#ffffff', size: 46 });
    K.cyl(g, 0.16, 0.18, 6.4, hx + px1 + 6, DY, hz + pz1 + 2, M.blue, 8);
    K.sign(g, 'P', hx + px1 + 6, DY + 7.2, hz + pz1 + 2, 0, 3.2, 3.2, { tw: 128, th: 128, bg: '#1657a0', fg: '#ffffff', size: 96 });
    // ---- 2. 旅游大巴 / 团队落客区（站台以西：local x -86..-54，z 64..102）----
    function coach(lx, lz, ry, col) {
      var t = new THREE.Group(); t.position.set(hx + lx, DY, hz + lz); t.rotation.y = ry; g.add(t);
      K.box(t, 2.8, 2.5, 11.2, 0, 0.45, 0, col);
      K.box(t, 2.64, 0.9, 9.4, 0, 1.9, -0.4, mat(0x24343e, 0.25, 0.2));
      K.box(t, 2.6, 2.3, 0.3, 0, 0.55, 5.55, mat(0x24343e, 0.25, 0.2));
      K.box(t, 2.86, 0.4, 11.24, 0, 0.85, 0, M.white);
      K.box(t, 2.2, 0.3, 3.0, 0, 2.95, -1.5, M.steel);
      [[-1.3, 3.6], [1.3, 3.6], [-1.3, -3.6], [1.3, -3.6]].forEach(function (p) { var w = K.mk(t, new THREE.CylinderGeometry(0.48, 0.48, 0.3, 10), mat(0x1c2228, 0.8), p[0], 0.48, p[1]); w.rotation.z = PI / 2; });
      return t;
    }
    hb(36, 0.06, 38, -70, 0, 83, mat(0x56616c, 0.85));
    [-80, -72, -64, -56].forEach(function (bx2) { hb(0.18, 0.04, 11.4, bx2, 0.08, 83, M.yellow); });
    coach(-76, 83, 0, M.white); coach(-60, 83, 0, mat(0x3f9ad6, 0.45, 0.2));
    K.collBox(hx - 76, hz + 83, 2.9, 11.4, DY - 0.3, DY + 2.9, 'kd_bus');
    K.collBox(hx - 60, hz + 83, 2.9, 11.4, DY - 0.3, DY + 2.9, 'kd_bus');
    K.sign(g, '🚌 旅游大巴 / 团队落客区', hx - 70, DY + 4.6, hz + 103.6, 0, 15, 1.5, { tw: 1024, th: 112, bg: '#1a5f7a', fg: '#ffffff', size: 52 });
    K.cyl(g, 0.1, 0.11, 4.2, hx - 78, DY, hz + 103.6, M.steelDark, 6); K.cyl(g, 0.1, 0.11, 4.2, hx - 62, DY, hz + 103.6, M.steelDark, 6);
    // ---- 3. 出租车 / 网约车候客位（停车场东侧 local x 126，z 40..62）----
    for (var t2 = 0; t2 < 2; t2++) hb(2.6, 0.05, 6.0, 126, 0.08, 44 + t2 * 8, mat(0xd9c36a, 0.8));
    car(126, 44, PI, mat(0xf3c34e, 0.4, 0.2)); car(126, 52, PI, mat(0xf3c34e, 0.4, 0.2));
    K.sign(g, '🚕 出租车候客位', hx + 126, DY + 3.4, hz + 64, 0, 7.6, 1.0, { tw: 512, th: 88, bg: '#b9862a', fg: '#ffffff', size: 48 });
    // ---- 4. 观光接驳电瓶车 × 2（停放于站房南廊以东）----
    function buggy(lx, lz, ry, col) {
      var t = new THREE.Group(); t.position.set(hx + lx, DY, hz + lz); t.rotation.y = ry; g.add(t);
      K.box(t, 2.0, 0.3, 3.6, 0, 0.42, 0, M.white); K.box(t, 1.9, 0.12, 3.2, 0, 0.75, 0, col);
      [[-0.92, 1.2], [0.92, 1.2], [-0.92, -1.2], [0.92, -1.2]].forEach(function (p) { K.box(t, 0.1, 1.9, 0.1, p[0], 0.72, p[1], M.steelDark); });
      K.box(t, 2.2, 0.12, 3.4, 0, 2.62, 0, col); K.box(t, 1.9, 0.7, 0.1, 0, 1.0, 1.7, M.glass);
      K.box(t, 1.7, 0.14, 0.7, 0, 0.88, 0.4, M.teak); K.box(t, 1.7, 0.14, 0.7, 0, 0.88, -0.6, M.teak);
      [[-0.95, 1.15], [0.95, 1.15], [-0.95, -1.15], [0.95, -1.15]].forEach(function (p) { var w = K.mk(t, new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10), mat(0x1c2228, 0.8), p[0], 0.3, p[1]); w.rotation.z = PI / 2; });
      return t;
    }
    buggy(39, 40, PI / 2, M.teal); buggy(39, 46, PI / 2, M.yellow);
    // ---- 5. 员工通道（沿东西向 z=-14 的绿色专用道 + 隔离栏 + 指示牌 + 员工电瓶车）----
    var sy = 0.09;
    hb(210, 0.05, 2.6, 4, sy, -14, mat(0x2f8f6a, 0.8));
    for (var d2 = -98; d2 <= 104; d2 += 8) hb(3.4, 0.03, 0.22, d2, sy + 0.02, -14, M.white);
    for (var fx2 = -100; fx2 <= 104; fx2 += 4) {
      K.cyl(g, 0.07, 0.07, 1.05, hx + fx2, DY, hz - 12.2, mat(0x3aa77a, 0.6), 6);
      K.box(g, 4.0, 0.07, 0.07, hx + fx2 + 2, DY + 0.95, hz - 12.2, mat(0x3aa77a, 0.6));
    }
    [[-58, -12.8, '员工通道 STAFF ONLY'], [6, -12.8, '员工通道 · 请走斑马线'], [72, -12.8, '员工通道 → 停车场 / 设备区']].forEach(function (p, i) {
      K.sign(g, p[2], hx + p[0], DY + 4.0, hz + p[1], 0, 11, 1.1, { tw: 1024, th: 96, bg: '#1f7a57', fg: '#ffffff', size: 50 });
      K.cyl(g, 0.08, 0.09, 3.4, hx + p[0] - 4.4, DY, hz + p[1] + 0.1, M.steelDark, 6); K.cyl(g, 0.08, 0.09, 3.4, hx + p[0] + 4.4, DY, hz + p[1] + 0.1, M.steelDark, 6);
    });
    buggy(-24, -14, PI / 2, mat(0x2f8f6a, 0.5));
    // ---- 6. 行人斑马线（停车场 ↔ 站前通道；大巴区 ↔ 站前）----
    for (var zb = 0; zb < 6; zb++) {
      hb(4.4, 0.03, 0.5, 52, 0.09, 48 + zb * 1.9, M.white);
      hb(0.5, 0.03, 4.4, -44 + zb * 1.9, 0.09, 70, M.white);
    }
    // ---- 7. 绿篱花池 + 长椅 + 灯柱 ----
    [[-92, 60, 14, 3], [-108, 86, 10, 3], [56, 36, 10, 2.4], [-38, 38, 8, 2.4]].forEach(function (p) {
      hb(p[2], 0.7, p[3], p[0], 0.02, p[1], M.stone); hb(p[2] - 0.6, 0.5, p[3] - 0.6, p[0], 0.7, p[1], M.leaf2);
      for (var k = 0; k < 3; k++) K.sph(g, 0.3, hx + p[0] - p[2] / 2 + 2 + k * (p[2] - 4) / 2, DY + 1.35, hz + p[1], k % 2 ? M.pink : M.yellow, 7, 5);
    });
    [[-38, 68, PI / 2], [38, 66, -PI / 2], [-50, 94, PI], [-98, 72, 0.6], [72, 38, PI], [-10, 30, PI], [128, 76, 0.4]].forEach(function (p) {
      var t = new THREE.Group(); t.position.set(hx + p[0], DY, hz + p[1]); t.rotation.y = p[2]; g.add(t);
      K.box(t, 2.6, 0.14, 0.7, 0, 0.48, 0, M.teak); K.box(t, 2.6, 0.6, 0.12, 0, 0.6, -0.35, M.teak);
      K.box(t, 0.14, 0.48, 0.64, -1.1, 0, 0, M.steelDark); K.box(t, 0.14, 0.48, 0.64, 1.1, 0, 0, M.steelDark);
    });
    [[-70, 50], [10, 30], [96, 34], [130, 16], [-30, 30], [-64, 18], [-124, 70], [-124, -70], [120, -70], [88, -52], [-60, -52], [128, 96]].forEach(function (p) { K.lamp(g, hx + p[0], hz + p[1], 4.2, M.lamp); });
  }


  // ============================================================
  // 三·D2、中转枢纽北广场（站房北侧 hub 局部 x -50..50, z -30..48）：棋盘铺装 + 水景花坛 + 树阵 + 长椅 + 旗杆 + 接驳候车区
  // ============================================================
  function buildHubPlazaN(root) {
    var g = new THREE.Group(); g.name = 'kd_hub_plaza_n'; root.add(g);
    var M = K.M, hx = K.HUB.x, hz = K.HUB.z, DY = K.HUB.deck + 0.01;
    function hb(w, h, d, lx, ly, lz, m, ry) { return K.box(g, w, h, d, hx + lx, DY + ly, hz + lz, m, ry); }
    var mTileA = mat(0xe9eef2, 0.72), mTileB = mat(0xd5dfe5, 0.72), mAxis = mat(0xf5edd9, 0.65);
    var mTealL = mat(0x1d7f9c, 0.5, 0.1, 0x0b3444), mGold = mat(0xd9b25a, 0.5);
    // 1) 棋盘铺装
    for (var ix = -5; ix <= 5; ix++) for (var iz = -4; iz <= 6; iz++) {
      var tx = ix * 7, tz = iz * 7 + 10;
      if (tz < -24 || tz > 46) continue;
      if (Math.abs(tx) < 4.8) continue;
      if (Math.hypot(tx, tz - 2) < 12) continue;
      hb(6.8, 0.05, 6.8, tx, 0.02, tz, ((ix + iz) & 1) ? mTileA : mTileB);
    }
    // 2) 中轴迎宾大道（z -30..49 直抵站房），青色镶边 + 金色横饰
    hb(9, 0.06, 78, 0, 0.035, 10, mAxis);
    hb(0.5, 0.07, 78, -4.7, 0.045, 10, mTealL); hb(0.5, 0.07, 78, 4.7, 0.045, 10, mTealL);
    for (var dz2 = -28; dz2 <= 46; dz2 += 6) hb(8.6, 0.065, 0.3, 0, 0.05, dz2, mGold);
    // 3) 东西向连廊轴线（通东侧停车场 / 西侧大巴区）
    hb(96, 0.06, 5.4, 0, 0.03, 26, mTileA);
    hb(96, 0.07, 0.4, 0, 0.045, 23.1, M.teal); hb(96, 0.07, 0.4, 0, 0.045, 28.9, M.teal);
    // 4) 中心水景花坛（围住既有水幕立柱）
    K.torusY(g, 10.2, 0.75, hx, DY + 0.42, hz + 2, M.stone, 36);
    K.torusY(g, 8.9, 0.55, hx, DY + 0.5, hz + 2, mat(0x2a8fb0, 0.2, 0.3, 0x0f3a4a), 32);
    K.flowerPatch(g, hx, hz + 2, 26, 8.2, 3101, 0xff7f9f);
    // 5) 棕榈树池
    var seed = 3200;
    [[-30, -18], [-30, 2], [-30, 40], [30, -18], [30, 2], [30, 40], [-14, -20], [14, -20], [-14, 42], [14, 42], [-38, 14], [38, 14]].forEach(function (p) {
      hb(3.2, 0.55, 3.2, p[0], 0.0, p[1], M.stone);
      hb(2.6, 0.2, 2.6, p[0], 0.55, p[1], M.leafDark);
      K.palm(g, hx + p[0], hz + p[1], 1.0 + ((seed % 5) * 0.04), seed++);
    });
    // 6) 长椅（沿中轴两侧）
    [[-7.2, -8, PI / 2], [7.2, -8, -PI / 2], [-7.2, 4, PI / 2], [7.2, 4, -PI / 2], [-7.2, 16, PI / 2], [7.2, 16, -PI / 2], [-7.2, 34, PI / 2], [7.2, 34, -PI / 2]].forEach(function (p) {
      var t = new THREE.Group(); t.position.set(hx + p[0], DY, hz + p[1]); t.rotation.y = p[2]; g.add(t);
      K.box(t, 2.6, 0.14, 0.7, 0, 0.48, 0, M.teak); K.box(t, 2.6, 0.6, 0.12, 0, 0.6, -0.35, M.teak);
      K.box(t, 0.14, 0.48, 0.64, -1.1, 0, 0, M.steelDark); K.box(t, 0.14, 0.48, 0.64, 1.1, 0, 0, M.steelDark);
    });
    // 7) 灯柱 + 旗杆
    [[-5.8, -14], [5.8, -14], [-5.8, 10], [5.8, 10], [-5.8, 32], [5.8, 32], [-40, 26], [40, 26], [-22, -24], [22, -24]].forEach(function (p) { K.lamp(g, hx + p[0], hz + p[1], 4.6, M.lamp); });
    [[-12, -27], [12, -27]].forEach(function (p, i) {
      K.cyl(g, 0.11, 0.13, 9.5, hx + p[0], DY, hz + p[1], M.steel, 8);
      K.sph(g, 0.26, hx + p[0], DY + 9.6, hz + p[1], mGold, 10, 8);
      K.sign(g, i ? '康岛欢迎您' : 'WELCOME', hx + p[0], DY + 8.2, hz + p[1] + 0.9, 0, 2.6, 5.4, { tw: 128, th: 256, bg: '#1d7f9c', fg: '#ffffff', size: 40 });
    });
    // 8) 北入口迎宾大牌（双面）+ 导览图立牌
    hb(1.0, 0.8, 1.0, -14, 0, -29.5, M.stone); hb(1.0, 0.8, 1.0, 14, 0, -29.5, M.stone);
    hb(30, 0.5, 0.5, 0, 5.2, -29.5, M.white);
    K.sign(g, '🌴 欢迎来到康岛 · WELCOME TO KANGDAO', 0, DY + 5.95, -29.15, 0, 26, 1.5, { tw: 1536, th: 112, bg: '#0f4f6e', fg: '#ffffff', size: 52 });
    K.sign(g, '🌴 欢迎来到康岛 · WELCOME TO KANGDAO', 0, DY + 5.95, -29.85, PI, 26, 1.5, { tw: 1536, th: 112, bg: '#0f4f6e', fg: '#ffffff', size: 52 });
    hb(3.4, 2.3, 0.28, 12, 0.1, 25.2, M.steelDark);
    K.sign(g, '康岛导览图 · 酒店 / 大马戏团 / 温泉 / 极光穹顶 / 真空管道列车站', 12, DY + 1.95, 25.0, 0, 5.2, 2.9, { tw: 768, th: 320, bg: '#f7fbfd', fg: '#0f4f6e', size: 30 });
    hb(3.4, 1.0, 1.0, 12, 0, 25.2, M.stone);
    // 9) 接驳候车雨棚（东侧）+ 两辆接驳商务车
    var mGlassT = new THREE.MeshStandardMaterial({ color: 0x9ad8ee, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
    hb(15, 0.22, 6.0, 34, 3.6, 36, mGlassT);
    hb(15.4, 0.16, 0.3, 34, 3.82, 33.1, M.white); hb(15.4, 0.16, 0.3, 34, 3.82, 38.9, M.white);
    [[27.2, 33.4], [40.8, 33.4], [27.2, 38.6], [40.8, 38.6]].forEach(function (p) { K.cyl(g, 0.12, 0.14, 3.7, hx + p[0], DY, hz + p[1], M.steel, 8); });
    K.sign(g, '🚐 酒店接驳 / 出租车候车区', 34, DY + 4.55, 33.0, 0, 11.5, 1.1, { tw: 1024, th: 96, bg: '#b9862a', fg: '#ffffff', size: 50 });
    function van(lx, lz, ry, col) {
      var t = new THREE.Group(); t.position.set(hx + lx, DY, hz + lz); t.rotation.y = ry; g.add(t);
      K.box(t, 2.0, 1.9, 4.8, 0, 0.42, 0, col);
      K.box(t, 1.9, 0.55, 3.0, 0, 1.45, -0.2, mat(0x24343e, 0.25, 0.2));
      K.box(t, 1.5, 0.5, 0.08, 0, 1.2, 2.42, mat(0x9fd3ea, 0.15, 0.2));
      [[-0.95, 1.55], [0.95, 1.55], [-0.95, -1.55], [0.95, -1.55]].forEach(function (p) { var w = K.mk(t, new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10), mat(0x1c2228, 0.8), p[0], 0.34, p[1]); w.rotation.z = PI / 2; });
      K.box(t, 0.5, 0.16, 0.06, -0.55, 0.66, 2.42, mat(0xfff3c4, 0.3, 0, 0x554400)); K.box(t, 0.5, 0.16, 0.06, 0.55, 0.66, 2.42, mat(0xfff3c4, 0.3, 0, 0x554400));
      return t;
    }
    van(30.5, 36.6, PI / 2, mat(0xf3c34e, 0.4, 0.2)); van(38.5, 36.6, -PI / 2, mat(0x4a9ad6, 0.4, 0.2));
    // 10) 四角绿篱花池
    [[-40, -8, 12, 2.6], [40, -8, 12, 2.6], [-40, 40, 12, 2.6], [40, 40, 12, 2.6]].forEach(function (p) {
      hb(p[2], 0.7, p[3], p[0], 0.02, p[1], M.stone); hb(p[2] - 0.6, 0.5, p[3] - 0.6, p[0], 0.7, p[1], M.leaf2);
      for (var k = 0; k < 3; k++) K.sph(g, 0.3, hx + p[0] - p[2] / 2 + 2 + k * (p[2] - 4) / 2, DY + 1.35, hz + p[1], k % 2 ? M.pink : M.yellow, 7, 5);
    });
    // 碰撞：中心花坛 + 候车雨棚区 + 迎宾牌底座
    K.collCircle(hx, hz + 2, 10.6, DY, DY + 1.2, 'kd');
    K.collBox(hx + 34, hz + 36, 16, 7.2, DY, DY + 4.2, 'kd');
    K.collBox(hx, hz - 29.5, 30, 1.0, DY, DY + 6.0, 'kd');
  }

  // ============================================================
  // 三·E、极光穹顶岛补充（(50,-480)）：站前广场、雪人、冰雕、暖房、售票亭、松林、长椅路灯
  // ============================================================
  function buildAuroraPlus(root) {
    var g = new THREE.Group(); g.name = 'kd_aurora_plus'; root.add(g);
    var M = K.M, AX = 50, AZ = -480;
    function A(lx, lz) { return [AX + lx, AZ + lz]; }
    function ay(lx, lz) { return gy(AX + lx, AZ + lz); }
    var mTile1 = mat(0xe9eef2, 0.75), mTile2 = mat(0xbfd9e8, 0.6), mSnow = mat(0xf6fbff, 0.85), mIce = mat(0x9fe3ff, 0.18, 0.3, 0x1c5a7a), mIce2 = mat(0xcfeeff, 0.1, 0.4, 0x2c6e94);
    // 站前广场铺装（门前 z 74..100，宽 130：蓝白棋盘砖）
    for (var ix = -9; ix <= 9; ix++) for (var iz = 0; iz < 4; iz++) {
      var tx = ix * 7 + 3.5, tz = 76 + iz * 6.5 + 3.25;
      if (Math.abs(tx) < 7) continue;                // 中轴留给主步道
      var m = K.mk(g, new THREE.BoxGeometry(6.6, 0.1, 6.1), (ix + iz) % 2 ? mTile1 : mTile2, AX + tx, 0.5, AZ + tz); m.receiveShadow = true;
    }
    // 中轴迎宾带（红毯 + 冰蓝灯带）
    K.box(g, 9, 0.12, 26, AX, 0.5, AZ + 87, mat(0xdfeef6, 0.6));
    K.box(g, 1.2, 0.04, 26, AX - 4.2, 0.62, AZ + 87, M.neonCyan).userData.noMerge = true;
    K.box(g, 1.2, 0.04, 26, AX + 4.2, 0.62, AZ + 87, M.neonCyan).userData.noMerge = true;
    // 雪人
    function snowman(lx, lz, s) {
      var x = AX + lx, z = AZ + lz, y = ay(lx, lz);
      K.sph(g, 1.15 * s, x, y + 1.05 * s, z, mSnow, 12, 9);
      K.sph(g, 0.85 * s, x, y + 2.55 * s, z, mSnow, 12, 9);
      K.sph(g, 0.58 * s, x, y + 3.65 * s, z, mSnow, 12, 9);
      K.cone(g, 0.16 * s, 0.7 * s, x, y + 3.6 * s, z + 0.75 * s, M.orange, 8).rotation.x = PI / 2;
      K.cyl(g, 0.42 * s, 0.42 * s, 0.5 * s, x, y + 4.1 * s, z, mat(0x2b3440, 0.7), 10);
      K.cyl(g, 0.6 * s, 0.6 * s, 0.08 * s, x, y + 4.0 * s, z, mat(0x2b3440, 0.7), 10);
      K.sph(g, 0.08 * s, x - 0.22 * s, y + 3.82 * s, z + 0.5 * s, mat(0x1a1f24, 0.5), 6, 5);
      K.sph(g, 0.08 * s, x + 0.22 * s, y + 3.82 * s, z + 0.5 * s, mat(0x1a1f24, 0.5), 6, 5);
      K.box(g, 1.5 * s, 0.16 * s, 0.16 * s, x, y + 2.8 * s, z, mat(0x3a6ea5, 0.7), 0).rotation.z = 0.5;
    }
    snowman(-22, 80, 1.0); snowman(26, 82, 0.9); snowman(-58, 92, 1.15); snowman(64, 94, 0.95);
    // 冰雕（冰晶 + 基座）
    function iceSculpt(lx, lz, s) {
      var x = AX + lx, z = AZ + lz, y = ay(lx, lz);
      K.cyl(g, 1.4 * s, 1.6 * s, 0.7, x, y, z, M.stone, 12);
      var d = K.dodec(g, 1.25 * s, x, y + 2.1 * s, z, mIce, 0.5); d.rotation.x = 0.3;
      var d2 = K.dodec(g, 0.75 * s, x + 0.5 * s, y + 3.3 * s, z - 0.2 * s, mIce2, 0.9); d2.rotation.z = 0.4;
      var c1 = K.cyl(g, 0.16 * s, 0.5 * s, 1.6 * s, x, y + 0.7 * s, z, mIce, 5); c1.rotation.x = 0.12;
    }
    iceSculpt(-14, 86, 1.0); iceSculpt(14, 86, 1.0); iceSculpt(-44, 84, 0.85); iceSculpt(46, 84, 0.85);
    // 售票 / 雪具租赁亭 × 2
    function kiosk(lx, lz, ry, title, col) {
      var t = new THREE.Group(); t.position.set(AX + lx, ay(lx, lz) + 0.05, AZ + lz); t.rotation.y = ry; g.add(t);
      K.box(t, 5.4, 3.0, 3.4, 0, 0, 0, M.white); K.box(t, 5.8, 0.3, 3.8, 0, 3.0, 0, col);
      K.box(t, 4.6, 1.3, 0.2, 0, 1.1, 1.72, M.glassDark); K.box(t, 4.8, 0.16, 0.7, 0, 1.0, 1.95, M.cream);
      signPlane(t, title, 0, 3.75, 1.95, 0, 5.2, 0.8, { tw: 512, th: 88, bg: '#155a7c', fg: '#ffffff', size: 50 });
      K.collBox(AX + lx, AZ + lz, 5.8, 3.8, ay(lx, lz) - 0.3, ay(lx, lz) + 3.4, 'kd_a_kiosk');
    }
    kiosk(-36, 92, 0.18, '❄ 冰雪世界售票处', M.blue);
    kiosk(38, 92, -0.18, '🎿 雪具租赁 · 冲锋衣', M.teal);
    // 暖房候车亭（玻璃亭 + 暖气光带）
    (function () {
      var x = AX - 2, z = AZ + 103, y = ay(-2, 103);
      K.box(g, 12, 0.2, 4.4, x, y, z, M.woodDark);
      [[-5.6, -1.9], [5.6, -1.9], [0, -1.9], [-5.6, 1.9], [5.6, 1.9], [0, 1.9]].forEach(function (p) { K.cyl(g, 0.1, 0.1, 2.9, x + p[0], y + 0.2, z + p[1], M.steelDark, 8); });
      K.box(g, 12.4, 0.18, 4.8, x, y + 3.1, z, M.white);
      K.box(g, 11.2, 0.06, 0.2, x, y + 3.0, z, M.neonWarm).userData.noMerge = true;
      K.box(g, 10.4, 1.9, 0.12, x, y + 0.3, z - 1.95, mat(0xbfe6f6, 0.1, 0.2, 0x1c4a5c));
      K.box(g, 0.12, 1.9, 3.4, x - 5.7, y + 0.3, z, mat(0xbfe6f6, 0.1, 0.2, 0x1c4a5c));
      K.box(g, 8.6, 0.14, 0.7, x, y + 0.68, z - 1.2, M.teak); K.box(g, 8.6, 0.62, 0.14, x, y + 0.8, z - 1.58, M.teak);
      K.box(g, 8.6, 0.5, 0.5, x, y + 0.2, z - 1.45, M.steelDark);
      signPlane(g, '🔥 暖房候车亭 · 免费热水', x, y + 3.55, z + 2.45, 0, 6.4, 0.7, { tw: 512, th: 88, bg: '#8a4a1c', fg: '#fff0d0', size: 46 });
    })();
    // 行李寄存柜
    (function () {
      var x = AX + 12, z = AZ + 104, y = ay(12, 104);
      K.box(g, 7.0, 2.3, 1.3, x, y, z, M.steel);
      for (var i = 0; i < 5; i++) for (var j = 0; j < 3; j++) K.box(g, 1.26, 0.66, 0.12, x - 2.8 + i * 1.4, y + 0.15 + j * 0.72, z + 0.68, i % 2 ? M.white : M.iceBlue);
      signPlane(g, '🧳 自助行李寄存', x, y + 2.75, z + 0.7, 0, 5.0, 0.6, { tw: 512, th: 80, bg: '#1a5170', fg: '#ffffff', size: 46 });
    })();
    // 松树 / 雪松 / 雪堆 / 岩石（绕着广场与两侧）
    var pd = [[-70, 70, 1.3], [-84, 88, 1.1], [-98, 72, 1.2], [-64, 104, 1.0], [-84, 104, 1.2], [-54, 70, 0.9], [70, 70, 1.2], [84, 86, 1.1], [98, 70, 1.25], [66, 104, 1.0], [86, 102, 1.15], [56, 70, 0.9], [-110, 96, 1.3], [112, 96, 1.2], [-122, 56, 1.1], [124, 54, 1.1], [-138, 30, 1.2], [138, 28, 1.1], [-136, -20, 1.15], [136, -24, 1.1], [-116, 104, 1.0], [118, 102, 1.0], [0, 108, 1.0], [-16, 110, 0.9], [18, 110, 0.95]];
    pd.forEach(function (p, i) { try { K.pine(g, AX + p[0], AZ + p[1], p[2], 6500 + i); } catch (e) { } });
    [[-72, 78, 1.6], [74, 78, 1.5], [-104, 60, 1.4], [106, 58, 1.5], [-50, 108, 1.3], [52, 108, 1.4], [-8, 112, 1.2]].forEach(function (p, i) {
      var r = K.rock(g, AX + p[0], AZ + p[1], p[2], 6700 + i);
    });
    for (var s3 = 0; s3 < 12; s3++) { // 小雪堆
      var sx = [[-34, 76], [34, 76], [-60, 98], [62, 98], [-20, 106], [24, 106], [-90, 90], [92, 88], [-120, 80], [122, 78], [-70, 62], [72, 62]][s3];
      K.sph(g, 1.5, AX + sx[0], ay(sx[0], sx[1]) + 0.15, AZ + sx[1], mSnow, 10, 6).scale.set(1.4, 0.5, 1.0);
    }
    // 长椅 / 灯柱 / 导览牌 / 旗杆
    [[-30, 78, 0], [30, 78, 0], [-64, 86, 0.8], [64, 86, -0.8], [-88, 100, 0.4], [88, 100, -0.4], [-14, 96, 0], [16, 96, 0]].forEach(function (p) {
      var t = new THREE.Group(); t.position.set(AX + p[0], ay(p[0], p[1]), AZ + p[1]); t.rotation.y = p[2]; g.add(t);
      K.box(t, 2.6, 0.14, 0.7, 0, 0.48, 0, M.teak); K.box(t, 2.6, 0.6, 0.12, 0, 0.6, -0.35, M.teak);
      K.box(t, 0.14, 0.48, 0.64, -1.1, 0, 0, M.steelDark); K.box(t, 0.14, 0.48, 0.64, 1.1, 0, 0, M.steelDark);
    });
    [[-46, 78], [46, 78], [-78, 100], [78, 100], [-8, 108], [10, 108], [-108, 84], [108, 82], [-62, 70], [64, 70]].forEach(function (p) { K.lamp(g, AX + p[0], AZ + p[1], 4.0, M.lamp); });
    K.sign(g, '极光穹顶 · 冰雪世界 ← 售票 / 租赁 / 寄存', AX, 4.2, AZ + 75.2, 0, 26, 1.3, { tw: 1024, th: 96, bg: '#0f4f6e', fg: '#e8fbff', size: 44 });
    [[-9.5, 74.5], [9.5, 74.5], [-9.5, 103], [9.5, 103]].forEach(function (p) {
      K.cyl(g, 0.09, 0.11, 8.2, AX + p[0], ay(p[0], p[1]), AZ + p[1], M.white, 8);
      K.box(g, 2.0, 1.2, 0.08, AX + p[0] + (p[0] < 0 ? 1.05 : -1.05), ay(p[0], p[1]) + 6.6, AZ + p[1], p[0] < 0 ? M.blue : M.teal, 0);
    });
  }

  // ============================================================
  // 三·F、康岛站 · 真空管道列车站（中转枢纽南缘，K 局部坐标；hub 中心 = (-1000,140)）
  // ============================================================
  var HUBV = null;   // { cv: 管道曲线(K 局部), tubeMesh }
  // R95：「信天翁号」高铁化外观（多节编组 + 真实车窗带 + 窗间立柱 + 车门 + 深色风挡 + 流线车头），局部 +z 为车头、y=0 为车厢地板
  function kdHSR(cars, carLen, noseLen, name) {
    var t = new THREE.Group(); t.name = name;
    var mBody = mat(0xf6fafc, 0.22, 0.45), mWin = mat(0x16374d, 0.08, 0.55, 0x0c2233), mWinD = mat(0x1d4257, 0.08, 0.5, 0x0e2838), mBand = mat(0x1d8fb0, 0.35, 0.35), mDark = mat(0x27323a, 0.5, 0.3), mSteel = mat(0xb9c6d0, 0.35, 0.5);
    var mLamp = new THREE.MeshBasicMaterial({ color: 0xfff3d0, toneMapped: false });
    var W = 3.8, WB = -0.55, WT = 3.35, W0 = 1.68, W1 = 2.64, JT = 1.15;
    var bodyLen = cars * carLen, z0 = -bodyLen / 2;
    for (var c = 0; c < cars; c++) {
      var a = z0 + c * carLen + (c ? JT / 2 : 0), b = z0 + (c + 1) * carLen - (c < cars - 1 ? JT / 2 : 0);
      var len = b - a, mid = (a + b) / 2;
      K.box(t, W, WT - WB, len, 0, WB, mid, mBody);                       // 车体
      K.box(t, W + 0.04, W1 - W0, len, 0, W0, mid, mWin);                 // 车窗带（整条深色玻璃）
      K.box(t, W + 0.06, 0.1, len, 0, W0 - 0.1, mid, mSteel);             // 窗下饰条
      K.box(t, W + 0.06, 0.1, len, 0, W1, mid, mSteel);                   // 窗上饰条
      K.box(t, W + 0.05, 0.22, len, 0, W0 - 0.36, mid, mBand);            // 窗下蓝腰线
      K.box(t, W + 0.05, 0.09, len, 0, W1 + 0.1, mid, mBand);             // 窗上蓝线
      var nP = Math.max(2, Math.round(len / 2.03));
      for (var pi2 = 0; pi2 <= nP; pi2++) K.box(t, W + 0.08, W1 - W0 + 0.1, 0.16, 0, W0 - 0.05, a + len * (pi2 / nP), mBody);   // 窗间立柱
      [-len * 0.27, len * 0.27].forEach(function (dz2) {                    // 车门（每节两处，双开深色门）
        var zd = mid + dz2;
        K.box(t, W + 0.06, 2.28, 0.95, 0, 0.02, zd, mWinD);
        K.box(t, W + 0.08, 2.28, 0.05, 0, 0.02, zd, mSteel);
        K.box(t, W + 0.07, 0.1, 0.42, 0, 2.38, zd, mLamp);
      });
      K.box(t, W - 0.2, 0.55, len, 0, WB - 0.02, mid, mDark);             // 悬浮裙板
      K.box(t, 2.2, 0.3, len * 0.32, 0, WT, mid, mSteel);                 // 车顶空调罩
    }
    for (var j = 1; j < cars; j++) {                                       // 车厢间深色风挡
      var zj = z0 + j * carLen;
      K.box(t, W - 0.14, WT - WB - 0.22, JT + 0.12, 0, WB + 0.11, zj, mDark);
      [-0.32, 0, 0.32].forEach(function (o) { K.box(t, W - 0.06, WT - WB - 0.16, 0.1, 0, WB + 0.08, zj + o, mDark); });
    }
    var nose = new THREE.SphereGeometry(1, 16, 12);
    [1, -1].forEach(function (sd) {
      var ze = sd * bodyLen / 2;
      var ns = new THREE.Mesh(nose, mBody); ns.scale.set(W / 2, (WT - WB) / 2, noseLen); ns.position.set(0, (WT + WB) / 2, ze); t.add(ns);
      var ws = new THREE.Mesh(nose, mWin); ws.scale.set(1.55, 0.6, noseLen * 0.62); ws.position.set(0, 2.4, ze + sd * noseLen * 0.42); t.add(ws);
      var bs = new THREE.Mesh(nose, mBand); bs.scale.set(W / 2 + 0.02, 0.15, noseLen * 1.01); bs.position.set(0, 0.52, ze); t.add(bs);
    });
    nm(t);
    return t;
  }
  function buildKangVacStation(root) {
    var g = new THREE.Group(); g.name = 'kd_vac_station'; root.add(g);
    var M = K.M, HX = -1000, HZ = 140, DY = 1.8;
    var mWhite = mat(0xf4f8fb, 0.55), mSteel = mat(0xb9c6d0, 0.35, 0.5), mTeal = mat(0x1d7f9c, 0.4, 0.25, 0x0b3444), mDark = mat(0x2c3b46, 0.6), mGlass = mat(0xbfe6f6, 0.08, 0.15, 0x1c4458), mGlass2 = mat(0x9ad8ee, 0.1, 0.2, 0x245a70);
    var mGlow = new THREE.MeshBasicMaterial({ color: 0x8fe8ff, toneMapped: false });
    var mGlowW = new THREE.MeshBasicMaterial({ color: 0xfff1cf, toneMapped: false });
    var mYellow = mat(0xf2c230, 0.7);
    // ---- 高架站台板（z 214..247，x -1048..-952）----
    K.box(g, 96, 0.5, 34, HX, DY - 0.02, HZ + 90, mat(0xdfe6ea, 0.7)).receiveShadow = true;   // 站台面 y≈2.28? -> 顶 1.8+(-0.02)+0.5? compute: box y center = y+h/2 → 1.78+0.25=2.03 top 2.28. adjust below
    // 修正：站台面顶 = 1.84（与甲板齐平）
    g.children[g.children.length - 1].position.y = 1.84 - 0.25;
    // R76：K.box 的 y 是底边。石材面底边 1.66、厚 0.18 → 顶面 1.84，与可行走甲板 1.84 / NPC 脚底 1.85 对齐
    // （之前底边写成 1.84，顶面 2.02 把站台 NPC 的脚和小腿全埋进地板里，看起来像只剩一个躯干盒）
    K.box(g, 94, 0.18, 30, HX, 1.66, HZ + 91, mat(0xeef3f6, 0.6)).receiveShadow = true;          // 浅色石材站台面（顶 1.84）
    K.box(g, 94, 0.05, 0.55, HX, 1.84, HZ + 104.2, mYellow);                                    // 盲道/安全黄线
    K.box(g, 94, 0.04, 0.16, HX, 1.84, HZ + 105.3, mGlow);
    // 屏蔽门立柱 + 玻璃（沿南缘站台边 z 106.2，留 3 个登车口；R95 内移到站台边、让开玻璃管道）
    for (var px = -46; px <= 46; px += 4.6) {
      if (Math.abs(px + 27) < 3.2 || Math.abs(px - 3) < 3.2 || Math.abs(px - 33) < 3.2) continue;
      K.box(g, 0.22, 2.7, 0.22, HX + px, 1.9, HZ + 106.2, mSteel);
    }
    // R95：门楣/玻璃/门牌整体抬高（原 4.35 正好挡住高铁车窗带 y 4.1..5.06），让旅客一眼看到玻璃管里的整列车
    K.box(g, 92, 0.26, 0.3, HX, 5.12, HZ + 106.2, mWhite);
    [[-38, 14], [-12, 12], [18, 12], [44, 10]].forEach(function (s2) { K.box(g, s2[1], 1.25, 0.08, HX + s2[0], 2.78, HZ + 106.2, mGlass2); });
    K.sign(g, '🚄 1 站台 · 信天翁号 → 方岛（G-21 次）', HX - 27, 5.72, HZ + 106.02, PI, 9.6, 0.95, { tw: 768, th: 88, bg: '#0f4f6e', fg: '#e8fbff', size: 46, two: true });
    K.sign(g, '🚄 康岛站 · 真空管道列车', HX + 3, 5.72, HZ + 106.02, PI, 11, 0.95, { tw: 768, th: 88, bg: '#f5f9fc', fg: '#204c62', size: 48, two: true });
    // ---- 大跨拱形雨棚（罩住站台 + 轨道，北端接站房、南端落柱；钢肋 + 拱形玻璃）----
    var cX = HX, cZ0 = HZ + 94, archR = 21, archK = 0.68, segZ = 37;
    for (var rz = 0; rz <= 7; rz++) {
      var zz = cZ0 - 21 + rz * 6;
      var rib = new THREE.Mesh(new THREE.TorusGeometry(archR, 0.24, 6, 24, PI), mSteel);
      rib.position.set(cX, 1.9, zz); rib.scale.y = archK; rib.castShadow = true; g.add(rib);
      // 肋脚下的小柱（落在站台边与站台南侧挡墙）
      if (rz === 0 || rz === 5 || rz === 6 || rz === 7) {
        var dzR = zz - cZ0, spanR = Math.sqrt(Math.max(1, archR * archR - dzR * dzR));
        [-1, 1].forEach(function (sd) { if (Math.abs(dzR) < 3) K.cyl(g, 0.16, 0.2, 2.0, cX + sd * 30, 1.9, zz, mSteel, 8); });
      }
    }
    (function () {
      var half = new THREE.CylinderGeometry(archR, archR, 46, 24, 1, true, 0, PI);
      half.rotateZ(PI / 2); half.rotateY(PI / 2); // 轴转到 Z 方向、拱朝上
      var mm = new THREE.Mesh(half, mat(0xd9f0fb, 0.08, 0.3, 0x2a5b70)); mm.material.transparent = true; mm.material.opacity = 0.2; mm.material.depthWrite = false; mm.material.side = THREE.DoubleSide;
      mm.scale.y = archK; mm.scale.x = 1; mm.position.set(cX, 1.9, cZ0); mm.userData.noMerge = true; g.add(mm);
      // 纵向檩条（沿拱 5 道）+ 檐口白边
      for (var ai = -2; ai <= 2; ai++) {
        var ang = PI / 2 + ai * 0.36, ry2 = Math.sin(ang) * archR * archK;
        K.box(g, 46, 0.1, 0.14, cX, 1.9 + ry2, cZ0 + Math.cos(ang) * archR, mSteel);
      }
      [-1, 1].forEach(function (sd) { K.box(g, 46, 0.5, 0.24, cX, 1.86, cZ0 + sd * (archR + 0.06), mWhite); });
      // R94：两端不再封玻璃山墙——原来那面半透明圆盘正好把站台两端视野糊成一堵“白墙”，改成通透敞口
    })();
    // 雨棚纵向灯带（沿拱内两侧，夜间照明站台）
    K.box(g, 38, 0.12, 0.2, cX, 10.6, cZ0 - 7.5, mGlow); K.box(g, 38, 0.12, 0.2, cX, 10.6, cZ0 + 7.5, mGlow);
    // ---- 站房主楼（把原到达大厅包成大玻璃盒子：加玻璃幕墙 + 屋顶大字招牌）----
    // 原大厅 local (0,62) → abs (-1000, 202)，56×26，顶 y = DY+7.5
    K.box(g, 60, 0.6, 30, HX, DY + 7.6, HZ + 62, mTeal);
    K.box(g, 61, 0.2, 31, HX, DY + 8.2, HZ + 62, mWhite);
    K.box(g, 58, 3.4, 0.3, HX, DY + 2.6, HZ + 75.4, mGlass);        // 南向玻璃幕墙（看到里面有暖光）
    for (var mx = -27; mx <= 27; mx += 6) K.box(g, 0.5, 7.4, 0.5, HX + mx, DY, HZ + 75.6, mWhite);
    K.box(g, 58, 0.45, 0.6, HX, DY + 6.0, HZ + 75.65, mWhite);
    // 屋顶站名牌（面向南侧站台 & 面向北侧进站）—— 高铁站式红字白牌
    K.box(g, 44, 4.6, 0.5, HX, DY + 8.4, HZ + 77.6, mWhite);
    K.sign(g, '康 岛 站', HX, DY + 10.7, HZ + 77.9, 0, 26, 3.6, { tw: 1024, th: 144, bg: '#f7fbfd', fg: '#b3241c', size: 96 });
    K.sign(g, 'KANGDAO VACUUM STATION', HX, DY + 8.95, HZ + 77.9, 0, 26, 0.9, { tw: 1024, th: 72, bg: '#f7fbfd', fg: '#1d6a86', size: 44 });
    K.sign(g, '康 岛 站', HX, DY + 10.7, HZ + 77.3, PI, 26, 3.6, { tw: 1024, th: 144, bg: '#f7fbfd', fg: '#b3241c', size: 96 });
    // 北立面（朝枢纽广场）：门头灯箱 + 落地玻璃 + 雨棚
    K.box(g, 24, 1.7, 0.4, HX, DY + 6.2, HZ + 47.4, mWhite);
    K.sign(g, '🚄 康岛站 · 到达大厅 / 售票 · 安检 · 候车', HX, DY + 7.05, HZ + 47.15, PI, 22, 1.35, { tw: 1536, th: 96, bg: '#0f4f6e', fg: '#ffffff', size: 48 });
    K.box(g, 24, 3.0, 0.3, HX, DY + 0.4, HZ + 48.9, mGlass);
    [-9, 0, 9].forEach(function (dx2) { K.box(g, 0.45, 3.2, 0.45, HX + dx2, DY, HZ + 48.9, mWhite); });
    K.box(g, 27, 0.3, 5.0, HX, DY + 4.0, HZ + 46.6, mTeal);
    K.box(g, 27, 0.12, 0.2, HX, DY + 3.95, HZ + 44.2, mGlow);
    // R94 北立面（朝枢纽广场）度假风补强：两翼木格栅屏 + 木压顶/木裙 + 玻璃后暖光槽 + 屋顶北向站名大牌
    var mTeak = mat(0xb98a56, 0.85);
    for (var nf = -29; nf <= 29; nf += 1.45) {
      if (Math.abs(nf) < 13.4) continue;
      K.box(g, 0.3, 5.6, 0.46, HX + nf, DY + 1.0, HZ + 46.6, mTeak);
    }
    K.box(g, 33.6, 0.44, 0.62, HX, DY + 6.35, HZ + 46.6, mTeak);
    K.box(g, 60, 0.4, 0.6, HX, DY + 0.25, HZ + 46.72, mat(0x6b4a2c, 0.86));
    K.box(g, 23, 0.22, 0.12, HX, DY + 3.25, HZ + 48.72, mGlowW);
    [-11.4, 11.4].forEach(function (gx3) { K.box(g, 0.26, 3.0, 0.3, HX + gx3, DY + 0.4, HZ + 48.72, mGlowW); });
    K.box(g, 30, 3.0, 0.5, HX, DY + 8.5, HZ + 45.9, mWhite);
    K.sign(g, '康 岛 站', HX, DY + 10.3, HZ + 45.6, PI, 15, 2.0, { tw: 1024, th: 136, bg: '#f7fbfd', fg: '#b3241c', size: 92 });
    K.sign(g, 'KANGDAO ISLAND STATION', HX, DY + 8.95, HZ + 45.6, PI, 15, 0.8, { tw: 1024, th: 60, bg: '#f7fbfd', fg: '#1d6a86', size: 40 });
    // 站房门廊（南侧 3 个入口雨棚 + 灯箱）
    K.box(g, 36, 0.35, 5.0, HX, DY + 5.2, HZ + 78.2, mWhite);
    K.box(g, 36, 0.12, 0.2, HX, DY + 5.15, HZ + 80.6, mGlow);
    [-15, 0, 15].forEach(function (dx) { K.cyl(g, 0.16, 0.18, 5.2, HX + dx - 5, DY, HZ + 80.4, mWhite, 10); K.cyl(g, 0.16, 0.18, 5.2, HX + dx + 5, DY, HZ + 80.4, mWhite, 10); });
    // 进站大屏（车次表）
    K.box(g, 14, 2.2, 0.3, HX - 20, DY + 5.4, HZ + 78.2, mDark);
    K.sign(g, 'G-21 信天翁号 08:40 → 方岛 1站台 检票中   |   G-22 信天翁号 09:10 → 云上中转站 1站台', HX - 20, DY + 6.5, HZ + 78.4, 0, 13.6, 1.6, { tw: 1536, th: 160, bg: '#0a1f2e', fg: '#7dffb0', size: 40 });
    // ---- 真空管道（透明管 + 环肋 + 桥墩）+ 信天翁号 ----
    var tubeMat = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
    var cvPts = [];
    // K 局部曲线：站内直线段（x -1060..-940, 站台面 y≈5.0, z 250.5）→ 向东爬升入海天
    // R95：站内管段下压到站台高度（原 6.2 悬空 4m 无法登车），管径 3.8 能罩住整列信天翁号
    cvPts.push(new THREE.Vector3(-1060, 5.0, 250.5), new THREE.Vector3(-1020, 5.0, 250.5), new THREE.Vector3(-985, 5.0, 250.5), new THREE.Vector3(-940, 5.45, 251.2), new THREE.Vector3(-880, 9.0, 262), new THREE.Vector3(-790, 16, 300), new THREE.Vector3(-640, 30, 380), new THREE.Vector3(-420, 50, 520), new THREE.Vector3(-180, 70, 680), new THREE.Vector3(60, 86, 820), new THREE.Vector3(320, 96, 940));
    var cv = new THREE.CatmullRomCurve3(cvPts);
    HUBV = { cv: cv };
    var tg = new THREE.Mesh(new THREE.TubeGeometry(cv, 120, 3.8, 14, false), tubeMat); tg.userData.noMerge = true; g.add(tg);
    var NSEG = 46;
    for (var i = 0; i <= NSEG; i++) {
      var p = cv.getPointAt(i / NSEG), tn = cv.getTangentAt(i / NSEG);
      var rib2 = new THREE.Mesh(new THREE.TorusGeometry(3.98, 0.2, 6, 16), mSteel);
      rib2.position.copy(p); rib2.lookAt(p.clone().add(tn)); rib2.userData.noMerge = true; g.add(rib2);
      if (i > 0 && i % 5 === 0 && i < NSEG - 2) { // 桥墩：从海面/甲板撑住管道
        K.cyl(g, 0.55, 0.8, Math.max(0.4, p.y - 3.7 - K.SEA), p.x, K.SEA, p.z, mWhite, 8);
        K.box(g, 2.6, 0.5, 2.6, p.x, p.y - 4.1, p.z, mSteel);
      }
    }
    // 信天翁号（R95 高铁化：3 节编组 + 真实车窗带/立柱/车门/风挡/流线车头，停在站内 1 站台，车头朝东）
    (function () {
      var train = kdHSR(3, 27.5, 6, 'kd_train_kang');
      train.position.set(HX - 2, 2.42, HZ + 110.5); train.rotation.y = PI / 2; g.add(train);
      // 车侧名（朝站台一侧）
      var tex = XF.world.mats.textTexture('信天翁号', { w: 512, h: 72, bg: '#f6fafc', fg: '#12506c', size: 44, border: false });
      var nmP = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.95), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, side: THREE.DoubleSide }));
      nmP.position.set(1.93, 0.85, 0); nmP.rotation.y = PI / 2; train.add(nmP); nmP.userData.noMerge = true;
      g.userData.train = train;
    })();
    // 站台长椅 × 6 / 灯带 / 时刻屏 / 指示牌
    for (var bx3 = -40; bx3 <= 40; bx3 += 16) {
      if (Math.abs(bx3 + 9) < 5) continue;
      K.box(g, 4.2, 0.16, 1.0, HX + bx3, 2.2, HZ + 100.5, M.teak);
      K.box(g, 4.2, 0.66, 0.14, HX + bx3, 2.36, HZ + 99.9, M.teak);
      K.box(g, 0.14, 0.42, 0.9, HX + bx3 - 1.9, 1.86, HZ + 100.5, mSteel); K.box(g, 0.14, 0.42, 0.9, HX + bx3 + 1.9, 1.86, HZ + 100.5, mSteel);
    }
    // R94 站台导向牌：原来一块 18m 大牌横在站台正中且背面反字——拆成东西两块正反同字的小牌，立在站台两侧
    [[-27, '← 出站口 · 换乘 缆车 / 出租车 / 大巴 / 停车场', '#123c52'], [27, '1 站台 检票口 → · 候车厅 / 售票 / 卫生间', '#0f4f6e']].forEach(function (sg) {
      var sx5 = HX + sg[0], sy5 = 5.05;
      K.box(g, 11.2, 1.08, 0.08, sx5, sy5 - 0.54, HZ + 93.15, mTeal);
      K.sign(g, sg[1], sx5, sy5, HZ + 93.2, 0, 10.6, 0.92, { tw: 1024, th: 88, bg: sg[2], fg: '#eaf7ff', size: 42, two: true, backOff: 0.1 });
      [-5.0, 5.0].forEach(function (ox) { K.cyl(g, 0.075, 0.085, 3.2, sx5 + ox, 1.86, HZ + 93.2, mSteel, 6); });
      K.cyl(g, 0.075, 0.085, 3.2, sx5, 1.86, HZ + 93.2, mSteel, 6);
    });
    // 站台两端的白色立柱与灯箱（夜间也亮）
    [-45, 45].forEach(function (ex) {
      K.box(g, 0.7, 9.5, 0.7, HX + ex, 1.86, HZ + 104.5, mWhite);
      K.box(g, 1.1, 0.8, 1.1, HX + ex, 11.4, HZ + 104.5, mGlowW);
    });
    // ---- R92 度假风升级：海鸥翼白壳屋顶 / 迎宾门廊 / 木平台 / 椰子水小站 / 礼宾·寄存·售取票 ----
    (function () {
      var mShell = new THREE.MeshStandardMaterial({ color: 0xf7fbfd, roughness: 0.42, metalness: 0.04, side: THREE.DoubleSide });
      mShell.userData.rlSeen = true;   // R94：海鸥翼白壳是光滑屋面，不套灰泥/砖纹（否则整片屋顶像绗缝被）
      var mTimber = mat(0xb98a56, 0.85), mThatch = mat(0xd8b878, 0.92), mLeaf = mat(0x3f8a5c, 0.9), mClay = mat(0xd9cbb4, 0.8);
      var mShellGlass = mat(0xc4e9f6, 0.08, 0.22, 0x2f5f74);
      // R94：站房屋顶整片筒拱（海鸥翼式）——落在 61×31 的屋顶白边上，不再是两片飘着的小棚
      var vR = 15.4, vK = 0.42, vL = 60.4, vZ = HZ + 62;
      var vGeo = new THREE.CylinderGeometry(vR, vR, vL, 28, 1, true, 0, PI);
      vGeo.rotateZ(PI / 2); // 弧面跨 z、沿 x 延伸
      var vault = new THREE.Mesh(vGeo, mShell); vault.name = 'kd_vault'; vault.position.set(HX, DY + 8.36, vZ); vault.scale.y = vK; vault.castShadow = false; vault.receiveShadow = false; g.add(vault);
      [-1, 1].forEach(function (sd) {
        // 檐口白边（把拱脚和屋顶接起来）
        K.box(g, vL + 0.8, 0.56, 0.34, HX, DY + 8.1, vZ + sd * (vR + 0.04), mWhite);
        K.box(g, vL + 0.8, 0.14, 0.4, HX, DY + 8.02, vZ + sd * (vR + 0.1), mTeal);
        // 两端山墙玻璃半圆 + 白色弧形包边
        var gx = HX + sd * (vL / 2 - 0.35);
        var cap = new THREE.Mesh(new THREE.CircleGeometry(vR - 0.3, 26, 0, PI), mShellGlass);
        cap.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; cap.scale.y = vK; cap.position.set(gx, DY + 8.36, vZ); g.add(cap);
        var fr = new THREE.Mesh(new THREE.TorusGeometry(vR, 0.24, 6, 26, PI), mWhite);
        fr.rotation.y = PI / 2; fr.scale.y = vK; fr.position.set(gx + sd * 0.12, DY + 8.36, vZ); g.add(fr);
      });
      // 拱肋（每 10m 一道）+ 屋脊青色压顶 + 屋脊暖光
      for (var vx = -30; vx <= 30; vx += 10) {
        var vr2 = new THREE.Mesh(new THREE.TorusGeometry(vR + 0.08, 0.2, 6, 26, PI), mTeal);
        vr2.rotation.y = PI / 2; vr2.scale.y = vK; vr2.position.set(HX + vx, DY + 8.36, vZ); vr2.castShadow = true; g.add(vr2);
      }
      K.box(g, vL + 0.3, 0.3, 0.95, HX, DY + 8.36 + vR * vK - 0.2, vZ, mTeal);
      K.box(g, vL - 10, 0.1, 0.28, HX, DY + 8.36 + vR * vK + 0.08, vZ, mGlowW);
      // 迎宾门廊（木构 + 茅草檐 + 两侧棕榈）
      [-12, 12].forEach(function (ax) { K.cyl(g, 0.32, 0.42, 5.6, HX + ax, DY, HZ + 43, mTimber, 10); });
      K.box(g, 29, 0.55, 0.9, HX, DY + 5.55, HZ + 43, mTimber);
      K.box(g, 31, 0.34, 1.7, HX, DY + 6.02, HZ + 43, mThatch);
      K.sign(g, '🏝 康岛 · 海岛度假区  KANGDAO ISLAND RESORT', HX, DY + 5.55, HZ + 42.45, 0, 22, 1.4, { tw: 1280, th: 96, bg: '#0f5c6e', fg: '#fff3d0', size: 46 });
      K.sign(g, '🏝 康岛 · 海岛度假区  KANGDAO ISLAND RESORT', HX, DY + 5.55, HZ + 43.55, PI, 22, 1.4, { tw: 1280, th: 96, bg: '#0f5c6e', fg: '#fff3d0', size: 46 });
      for (var fl = -10; fl <= 10; fl += 4) { var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mGlowW); bulb.position.set(HX + fl, DY + 5.12, HZ + 43.5); g.add(bulb); }
      K.box(g, 13, 0.08, 7, HX, DY + 0.02, HZ + 45, mTimber);            // 木栈道
      try { K.palm(g, HX - 17, HZ + 45.5, 0.9, 9101); K.palm(g, HX + 17, HZ + 45.5, 0.9, 9102); } catch (e) { }
      // 站台木平台条 + 盲道 + 盆栽 + 垃圾桶
      K.box(g, 84, 0.05, 3.0, HX, 1.845, HZ + 97.4, M.teak);
      K.box(g, 90, 0.03, 0.42, HX, 1.855, HZ + 102.0, mYellow);
      K.box(g, 90, 0.03, 0.42, HX, 1.855, HZ + 103.0, mYellow);
      [-42, 42].forEach(function (px4) {
        K.box(g, 2.6, 0.7, 1.1, HX + px4, 1.85, HZ + 100.6, mWhite);
        K.box(g, 2.3, 0.2, 0.85, HX + px4, 2.55, HZ + 100.6, mLeaf);
        var sh4 = new THREE.Mesh(new THREE.SphereGeometry(0.72, 8, 6), mLeaf); sh4.position.set(HX + px4, 3.2, HZ + 100.6); sh4.scale.y = 0.8; g.add(sh4);
      });
      [-30, 30].forEach(function (bx5) {
        K.cyl(g, 0.36, 0.32, 0.9, HX + bx5, 1.85, HZ + 99.4, mSteel, 10);
        K.cyl(g, 0.4, 0.4, 0.12, HX + bx5, 2.75, HZ + 99.4, mTeal, 10);
      });
      // 椰子水小车（茅草伞 + 招牌）
      var cx2 = HX + 22, cz2 = HZ + 100.8;
      K.box(g, 2.7, 0.95, 1.15, cx2, 1.86, cz2, mWhite);
      K.box(g, 2.75, 0.28, 1.2, cx2, 2.55, cz2, mTeal);
      K.cyl(g, 0.08, 0.08, 2.5, cx2, 2.8, cz2, mTimber, 8);
      var umb = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.75, 12), mThatch); umb.position.set(cx2, 5.5, cz2); umb.castShadow = true; g.add(umb);
      K.sign(g, '🥥 冰镇椰子水 ¥6', cx2, 4.9, cz2 - 0.05, 0, 3.0, 0.7, { tw: 384, th: 96, bg: '#0f5c6e', fg: '#fff3d0', size: 44 });
      [[-0.8, 3.08], [0, 3.1], [0.8, 3.06]].forEach(function (pp) { var nut = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mLeaf); nut.position.set(cx2 + pp[0], pp[1], cz2 + 0.2); g.add(nut); });
      // 交互：自助售取票 / 寄存柜 / 礼宾台 / 椰子水 / 卫生间
      try {
        var G0 = G();
        function rs(id, lx, lz, r, label, fn) { if (G0 && G0.registerInteractable) G0.registerInteractable({ id: id, x: K.x + lx, z: K.z + lz, r: r, label: label, action: fn }); }
        var tt = function (m, ok) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(m, ok ? 3200 : 2800); };
        rs('kd_vac_tvm', HX - 18, HZ + 88, 4.4, '自助售取票机 · G-21 信天翁号（康岛 → 方岛）', function () { tt('自助机出票：G-21 次 信天翁号 · 1 站台 → 方岛，08:40 开；电子票已绑定，站台刷脸上车'); if (XF.audio && XF.audio.ready) XF.audio.sfx('ui'); });
        rs('kd_vac_locker', HX + 14, HZ + 69, 4.4, '行李寄存柜 · 寄存 / 取件', function () { tt('寄存柜还有空位：小柜 8 方币 / 大柜 15 方币 每日——把行李箱塞进 12 号格口，轻装去沙滩'); });
        rs('kd_vac_concierge', HX - 10, HZ + 93, 4.6, '度假区礼宾台 · 酒店 / 接送 / 水上项目', function () { tt('礼宾员递来手绘地图：左转是康岛国际大酒店与花园泳池，右转是果冻海沙滩、潜水店与火山观景步道；去莲叶岛在换乘港坐渡轮'); });
        rs('kd_vac_coconut', cx2, cz2 - 2.0, 3.4, '🥥 冰镇椰子水 · 6 方币', function () {
          var Gm = XF.game; if (!Gm || !Gm.spend) return;
          if (!Gm.spend(6)) { tt('方币不够——冰镇椰子水要 6 方币'); return; }
          tt('🥥 捧着冰镇椰子，吸管一插，暑气全消（-6 方币）', true); if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
        });
        rs('kd_vac_wc', HX - 40, HZ + 96, 3.8, '🚻 卫生间 / 母婴室（站台西端）', function () { tt('站台西端是卫生间与母婴室，东端有直饮水台——免费开放'); });
      } catch (e) { }
    })();
  }

  // ============================================================
  // 三·G、方岛站 · 真空管道列车站（方岛中央车站北侧，世界坐标，高架跨线站房）
  // ============================================================
  var FANGV = null;
  // R107：旧版把 56.6m 高的「方岛站」盖在市中心 (20,·,-203)，与真空管、空铁全挤在一起——已废弃，见下方新版
  function buildFangdaoVacStation_OLD() {
    var sc = scene(); if (!sc) return;
    var T = XF.world.transit;
    var g = new THREE.Group(); g.name = 'fang_vac_station'; sc.add(g);
    var mWhite = new THREE.MeshStandardMaterial({ color: 0xf4f8fb, roughness: 0.55 });
    var mSteel = new THREE.MeshStandardMaterial({ color: 0xb9c6d0, roughness: 0.35, metalness: 0.5 });
    var mTeal = new THREE.MeshStandardMaterial({ color: 0x1d7f9c, roughness: 0.4, metalness: 0.25, emissive: 0x0b3444, emissiveIntensity: 0.3 });
    var mDark = new THREE.MeshStandardMaterial({ color: 0x2c3b46, roughness: 0.6 });
    var mFloor = new THREE.MeshStandardMaterial({ color: 0xeef3f6, roughness: 0.6 });
    var mGlass = new THREE.MeshStandardMaterial({ color: 0x9ad8ee, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
    var mGlow = new THREE.MeshBasicMaterial({ color: 0x8fe8ff, toneMapped: false });
    var mGlowW = new THREE.MeshBasicMaterial({ color: 0xfff1cf, toneMapped: false });
    var PY = 56.6;                                   // 站台面高度（与 y=60 的真空管道底齐平）
    var CX = 20;                                     // 站台/站房中心 x（两股道 x=0 与 x=40 之间）
    // ---- 高架站台板（x -12..52，z -238..-168）----
    K.box(g, 64, 1.8, 70, CX, PY - 1.95, -203, mFloor).receiveShadow = true;
    K.box(g, 66, 1.3, 72, CX, PY - 3.2, -203, mWhite);
    K.box(g, 60, 0.1, 62, CX, PY - 0.05, -203, new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.7 }));
    K.box(g, 0.5, 0.07, 62, 4.4, PY, -203, new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.7 }));
    K.box(g, 0.5, 0.07, 62, 35.6, PY, -203, new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.7 }));
    // 桥墩（4 根巨型 V 形墩）
    [-226, -180].forEach(function (pz) { [-6, 46].forEach(function (px) { K.cyl(g, 1.4, 1.9, PY - 2.4, px, 0, pz, mWhite, 12); }); });
    // ---- 站房：高大玻璃幕墙 + 大跨拱顶（跨 x -12..52，肋每 11m 一道）----
    for (var rz = 0; rz <= 6; rz++) {
      var zz = -172 - rz * 11;
      var rib = new THREE.Mesh(new THREE.TorusGeometry(34, 0.42, 6, 26, PI), mSteel);
      rib.position.set(CX, PY, zz); rib.scale.y = 0.42; rib.castShadow = true; g.add(rib);
    }
    (function () {
      var half = new THREE.CylinderGeometry(34, 34, 70, 26, 1, true, 0, PI);
      half.rotateZ(PI / 2); half.rotateY(PI / 2);
      var m = new THREE.Mesh(half, mGlass); m.scale.y = 0.42; m.position.set(CX, PY, -203); m.userData.noMerge = true; g.add(m);
    })();
    [-206, -236, -172].forEach(function (lz) { K.box(g, 58, 0.16, 0.26, CX, PY + 14.0, lz, mGlow); });
    // 端墙（南 z=-168 大玻璃山墙 + 北 z=-238 管道洞口墙）
    K.box(g, 62, 15.5, 0.6, CX, PY, -168.3, mWhite);
    K.box(g, 44, 11.5, 0.4, CX, PY + 1.6, -167.9, mGlass);
    for (var gx2 = -21; gx2 <= 21; gx2 += 7) K.box(g, 0.5, 12.2, 0.5, CX + gx2, PY, -167.7, mWhite);
    // 北大圆洞门框（两股道 x=0 / x=40，y=60）
    [0, 40].forEach(function (tx) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(3.95, 0.5, 8, 24), mSteel); ring.position.set(tx, 60, -238.5); g.add(ring);
      K.box(g, 9.2, 0.5, 0.8, tx, 63.4, -238.5, mWhite);
    });
    // ---- 屋顶大招牌「方岛站」----
    K.box(g, 46, 5.0, 0.6, CX, PY + 15.2, -166.5, mWhite);
    K.sign(g, '方 岛 站', CX, PY + 17.9, -166.1, 0, 30, 4.0, { tw: 1024, th: 144, bg: '#f7fbfd', fg: '#b3241c', size: 96 });
    K.sign(g, 'FANGDAO VACUUM STATION · 真空管道列车', CX, PY + 15.4, -166.1, 0, 30, 1.0, { tw: 1024, th: 72, bg: '#f7fbfd', fg: '#1d6a86', size: 44 });
    K.sign(g, '方 岛 站', CX, PY + 17.9, -166.9, PI, 30, 4.0, { tw: 1024, th: 144, bg: '#f7fbfd', fg: '#b3241c', size: 96 });
    // 站台内挂屏 + 车次信息
    K.box(g, 16, 2.0, 0.3, CX - 4, PY + 8.4, -186, mDark);
    K.sign(g, 'G-21 信天翁号 08:40 → 康岛 1站台 检票中  |  D-3 云上快线 09:05 → 云上中转站 2站台 正点', CX - 4, PY + 9.4, -185.8, 0, 15.6, 1.5, { tw: 1536, th: 160, bg: '#0a1f2e', fg: '#7dffb0', size: 40 });
    K.sign(g, '↑ 1 站台 · 信天翁号 → 康岛（G-21）', CX - 18, PY + 5.2, -185.9, 0, 12, 1.3, { tw: 768, th: 96, bg: '#0f4f6e', fg: '#e8fbff', size: 46 });
    K.sign(g, '↑ 2 站台 · 云上快线 → 云上中转站（D-3）', CX + 16, PY + 5.2, -185.9, 0, 13, 1.3, { tw: 768, th: 96, bg: '#0f4f6e', fg: '#e8fbff', size: 46 });
    // 站台立柱 × 2 排 / 长椅 / 灯带
    [-190, -204, -218, -232].forEach(function (pz2) { [6, 34].forEach(function (px2) { K.box(g, 0.7, 12.6, 0.7, px2, PY, pz2, mWhite); }); });
    [-224, -210, -196, -182].forEach(function (pz3) {
      K.box(g, 4.2, 0.16, 1.0, CX, PY + 0.42, pz3, new THREE.MeshStandardMaterial({ color: 0xcf9e69, roughness: 0.7 }));
      K.box(g, 4.2, 0.66, 0.14, CX, PY + 0.58, pz3 - 0.42, new THREE.MeshStandardMaterial({ color: 0xcf9e69, roughness: 0.7 }));
    });
    // ---- 信天翁号（R95 高铁化：2 节编组真窗真门 + 流线车头；1 站台 x=0 股道，车头朝北 / -z）----
    (function () {
      var train = kdHSR(2, 26, 6, 'kd_train_fang');
      train.position.set(0, PY + 0.6, -207); train.rotation.y = PI; g.add(train);
      // 车侧名（站台侧 = +x；车体旋转 180° 后局部 -x 朝向站台）
      var tex = XF.world.mats.textTexture('信天翁号', { w: 512, h: 72, bg: '#f6fafc', fg: '#12506c', size: 44, border: false });
      var nmP = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.95), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, side: THREE.DoubleSide }));
      nmP.position.set(-1.93, 0.85, 0); nmP.rotation.y = -PI / 2; train.add(nmP); nmP.userData.noMerge = true;
      g.userData.train = train;
    })();
    // 股道（细轨道梁 + 导向轨）x=0 与 x=40，从站内一直到入口
    [0, 40].forEach(function (tx2) {
      K.box(g, 3.2, 0.35, 66, tx2, PY - 0.05, -205, mDark);
      [-0.8, 0.8].forEach(function (dx2) { K.box(g, 0.2, 0.22, 66, tx2 + dx2, PY + 0.28, -205, mSteel); });
    });
    // ---- 东侧地面进站口（中央车站东翼外侧 x=90，z=-160）+ 玻璃电梯塔 + 空中连廊上到 2F 站台 ----
    var EX = 64, EZ = -158;
    K.box(g, 24, 0.5, 16, EX, 0.3, EZ, mFloor);                     // 进站广场
    K.box(g, 28, 0.32, 11, EX, 5.2, EZ - 1.0, mTeal);               // 进站雨棚
    K.box(g, 28, 0.14, 0.24, EX, 5.16, EZ + 4.5, mGlow);
    [[-12, -5.6], [12, -5.6], [-12, 3.6], [12, 3.6]].forEach(function (p) { K.cyl(g, 0.28, 0.34, 4.9, EX + p[0], 0.5, EZ + p[1], mWhite, 10); });
    K.box(g, 18, 3.6, 0.3, EX, 0.55, EZ - 5.6, mGlass);             // 玻璃门厅
    [[-9, -5.6], [9, -5.6], [0, -5.6]].forEach(function (p) { K.box(g, 0.4, 3.7, 0.5, EX + p[0], 0.55, EZ - 5.6, mWhite); });
    K.box(g, 20, 1.5, 0.4, EX, 4.1, EZ - 5.6, mWhite);
    K.box(g, 19, 1.5, 0.35, EX, 5.45, EZ + 4.62, mWhite);
    K.sign(g, '🚄 康岛线 · 方岛站', EX, 5.45, EZ + 4.84, 0, 18, 1.35, { tw: 1024, th: 112, bg: '#f7fbfd', fg: '#b3241c', size: 68 });
    K.sign(g, '真空管道列车 · 售票 / 安检 / 候车 → 2F 站台（信天翁号 → 康岛）', EX, 7.55, EZ + 4.7, 0, 26, 1.5, { tw: 1536, th: 112, bg: '#0f4f6e', fg: '#ffffff', size: 50 });
    // 电梯塔玻璃井道（EX, -176：从地面直上 2F 站台）
    var TWX = EX, TWZ = -176;
    K.box(g, 6.4, PY - 0.2, 6.4, TWX, 0.4, TWZ, mGlass);
    [[-3.1, -3.1], [3.1, -3.1], [-3.1, 3.1], [3.1, 3.1]].forEach(function (c) { K.box(g, 0.42, PY + 0.4, 0.42, TWX + c[0], 0.4, TWZ + c[1], mSteel); });
    for (var ty = 8; ty <= PY - 4; ty += 9) K.box(g, 6.9, 0.35, 6.9, TWX, ty, TWZ, mWhite);
    K.box(g, 7.4, 1.6, 7.4, TWX, PY + 0.6, TWZ, mTeal);
    K.box(g, 7.8, 0.3, 7.8, TWX, PY + 2.2, TWZ, mWhite);
    K.sign(g, '方岛站 · 2F', TWX, PY - 1.6, TWZ + 3.35, 0, 6.4, 0.9, { tw: 512, th: 80, bg: '#0f4f6e', fg: '#ffffff', size: 48 });
    // 空中玻璃连廊：电梯塔 2F（x 87）→ 高架站台东缘（x 52），z=-178
    K.box(g, 12, 0.5, 6.4, 56, 51.6, -178, mFloor);
    K.box(g, 12, 4.4, 0.28, 56, 52.1, -175.0, mGlass); K.box(g, 12, 4.4, 0.28, 56, 52.1, -181.0, mGlass);
    K.box(g, 12.4, 0.36, 6.6, 56, 56.5, -178, mWhite);
    K.box(g, 11, 0.14, 0.5, 56, 56.1, -178, mGlow);
    for (var bx4 = 53; bx4 <= 60.1; bx4 += 3.5) {
      K.box(g, 0.34, 4.4, 0.34, bx4, 52.1, -174.9, mWhite); K.box(g, 0.34, 4.4, 0.34, bx4, 52.1, -181.1, mWhite);
      K.box(g, 0.3, 0.3, 6.2, bx4, 56.5, -178, mSteel);
    }
    K.box(g, 0.5, 12, 0.5, 54, 39.6, -178, mWhite); K.box(g, 0.5, 12, 0.5, 60, 39.6, -178, mWhite);   // 连廊斜撑
    // 与既有 T.tubeA / tubeB 的衔接环
    [0, 40].forEach(function (tx3) {
      var ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.36, 6, 20), mSteel); ring2.position.set(tx3, 60, -241.5); g.add(ring2);
    });
    try { if (U.fixColorSpace) U.fixColorSpace(g); } catch (e) { }
    FANGV = { cv: T.tubeA || null };
    // 进站交互点（世界坐标）：乘信天翁号去康岛站
    try {
      if (typeof G === 'function') {
        var G1 = G();
        // R76：原来 (64,-152) 正好压在人行道花池树 (64,-152) 的碰撞体上，搬到站前广场空地 (64,-146.5) 并放大触发半径
        if (G1 && G1.registerInteractable) G1.registerInteractable({ id: 'vac_fangdao', x: EX, z: EZ + 11.5, r: 7.0, label: '🚄 康岛线方岛站 · 乘「信天翁号」真空管道列车 → 康岛站', action: function () { vacRide('toKang'); } });
      }
    } catch (e13) { }
  }

  // ============================================================
  // R107：方岛中央车站北站台区 · 真空管道 2 站台（康岛线 信天翁号）
  //   布局（世界坐标）：1 站台(信风号→天空王国) x -16.3..-4.3 | 管道 A x=0 | 2 站台 x 5.0..15.5 | 管道 B x=20.6
  //   站台面 y=12.3，z -1054..-958；乘客由方岛中央车站 2F 北出站口走连廊 B 到达
  // ============================================================
  function buildFangdaoVacStation() {
    var sc = scene(); if (!sc) return;
    var T = XF.world.transit;
    var g = new THREE.Group(); g.name = 'fang_vac_station'; sc.add(g);
    var mWhite = new THREE.MeshStandardMaterial({ color: 0xf4f8fb, roughness: 0.55 });
    var mSteel = new THREE.MeshStandardMaterial({ color: 0xb9c6d0, roughness: 0.35, metalness: 0.5 });
    var mTeal = new THREE.MeshStandardMaterial({ color: 0x1d7f9c, roughness: 0.4, metalness: 0.25, emissive: 0x0b3444, emissiveIntensity: 0.3 });
    var mDark = new THREE.MeshStandardMaterial({ color: 0x2c3b46, roughness: 0.6 });
    var mFloor = new THREE.MeshStandardMaterial({ color: 0xeef3f6, roughness: 0.6 });
    var mGlass = new THREE.MeshStandardMaterial({ color: 0x9ad8ee, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
    var mGlowW = new THREE.MeshBasicMaterial({ color: 0xfff1cf, toneMapped: false });
    var PY = 12.3, BX = 10.3, TX2 = 20.6, Z0 = -1054, Z1 = -958, ZC = -1006, LEN = Z1 - Z0;
    // ---- 站台板（x 5.05..15.55，z -1054..-958，台面 y=12.3）----
    K.box(g, 10.5, 1.1, LEN, BX, PY - 0.55, ZC, mWhite);
    K.box(g, 10.1, 0.06, LEN - 0.6, BX, PY + 0.03, ZC, mFloor);
    K.box(g, 0.42, 0.06, LEN - 3, BX - 4.3, PY + 0.06, ZC, new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.7 }));
    try { XF.world.addPad(BX - 5.25, BX + 5.25, Z0, Z1, PY, 'platform'); } catch (e0) { }
    // ---- 立柱 + 雨棚 ----
    for (var pz = Z0 + 6; pz <= Z1 - 4; pz += 16) {
      [BX - 4.5, BX + 4.5].forEach(function (px) { K.box(g, 0.55, 4.3, 0.55, px, PY + 2.15, pz, mWhite); });
    }
    K.box(g, 11.6, 0.34, LEN - 4, BX, PY + 4.45, ZC, mWhite);
    K.box(g, 11.7, 0.3, 0.3, BX, PY + 4.45, Z0 + 1.9, mTeal); K.box(g, 11.7, 0.3, 0.3, BX, PY + 4.45, Z1 - 1.9, mTeal);
    K.box(g, 0.3, 0.3, LEN - 4, BX - 5.75, PY + 4.45, ZC, mTeal); K.box(g, 0.3, 0.3, LEN - 4, BX + 5.75, PY + 4.45, ZC, mTeal);
    K.box(g, 0.5, 0.06, LEN - 8, BX, PY + 4.25, ZC, mGlowW);
    // R110：雨棚下暖木格栅吊顶（沿站台等距木条，与 1 站台拱顶木格栅呼应）
    (function () {
      var mWood = new THREE.MeshStandardMaterial({ color: 0xb58047, roughness: 0.72 });
      for (var wz = Z0 + 4; wz <= Z1 - 4; wz += 1.15) K.box(g, 10.9, 0.12, 0.46, BX, PY + 4.33, wz, mWood);
    })();
    // ---- 屏蔽门（站台东缘 x=15.45 面向管道 B）+ 玻璃栏杆（西缘面向管道 A）----
    K.box(g, 0.14, 1.5, LEN - 4, BX + 5.15, PY + 0.75, ZC, mGlass);
    K.box(g, 0.22, 0.16, LEN - 4, BX + 5.15, PY + 1.56, ZC, mSteel);
    for (var pz2 = Z0 + 4; pz2 <= Z1 - 4; pz2 += 8) K.box(g, 0.26, 1.7, 0.26, BX + 5.15, PY + 0.85, pz2, mSteel);
    K.box(g, 0.12, 1.15, LEN - 4, BX - 5.15, PY + 0.58, ZC, mGlass);
    K.box(g, 0.2, 0.14, LEN - 4, BX - 5.15, PY + 1.2, ZC, mSteel);
    try { XF.world.addBox(BX + 5.2, ZC, 0.2, LEN - 4, PY - 0.5, PY + 1.7, 'rail_psd'); } catch (e1) { }
    try { XF.world.addBox(BX - 5.2, ZC, 0.2, LEN - 4, PY - 0.5, PY + 1.3, 'rail_psd'); } catch (e2) { }
    // ---- 管道 B（x=20.6，r=4.7，轴 y=14.55）：站内段 + 环肋 + 南端封头 + 北端入海 ----
    var mTube = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
    var tb = new THREE.Mesh(new THREE.CylinderGeometry(4.7, 4.7, 132, 20, 1, true), mTube); tb.rotation.x = PI / 2; tb.position.set(TX2, 14.55, -996); g.add(tb);
    for (var rz = -1060; rz <= -932; rz += 8) { var ring = new THREE.Mesh(new THREE.TorusGeometry(4.86, 0.2, 5, 16), mSteel); ring.position.set(TX2, 14.55, rz); g.add(ring); }
    var cap = new THREE.Mesh(new THREE.CircleGeometry(4.8, 26), mTeal); cap.position.set(TX2, 14.55, -929.8); g.add(cap);
    var cring = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.36, 8, 26), mWhite); cring.position.set(TX2, 14.55, -929.8); g.add(cring);
    // 入海段（沿康岛线轨迹取前段）
    try {
      if (T && T.kangCurve) {
        var kp = []; for (var ki = 0; ki <= 26; ki++) kp.push(T.kangCurve.getPointAt(0.02 + ki * 0.011));
        var kTube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(kp), 80, 4.7, 14, false), mTube); g.add(kTube);
        var kRail = []; for (var kj = 0; kj <= 26; kj++) { var pp = T.kangCurve.getPointAt(0.02 + kj * 0.011); if (kj % 2 === 0) { var rr = new THREE.Mesh(new THREE.TorusGeometry(4.86, 0.2, 5, 14), mSteel); rr.position.copy(pp); kRail.push(rr); } }
        kRail.forEach(function (rr2) { g.add(rr2); });
      }
    } catch (e3) { }
    K.box(g, 5.4, 0.8, 132, TX2, 9.45, -996, mDark);
    [-1046, -1026, -986, -966].forEach(function (pz3) { [-2.4, 2.4].forEach(function (dx) { K.cyl(g, 0.34, 0.44, 16, TX2 + dx, 1.5, pz3, mSteel, 10); }); });
    // ---- 信天翁号（2 节，停靠 2 站台东侧管道 B，车头朝北）----
    (function () {
      var train = kdHSR(2, 26, 6, 'kd_train_fang');
      train.position.set(TX2, PY + 0.6, ZC); train.rotation.y = PI; g.add(train);
      var tex = XF.world.mats.textTexture('信天翁号', { w: 512, h: 72, bg: '#f6fafc', fg: '#12506c', size: 44, border: false });
      var nmP = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.95), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, side: THREE.DoubleSide }));
      nmP.position.set(1.93, 0.85, 0); nmP.rotation.y = PI / 2; train.add(nmP); nmP.userData.noMerge = true;
      g.userData.train = train;
    })();
    // ---- 站台标识 / 车次屏 / 长椅 ----
    K.sign(g, '2 站台 · 康岛线 · 信天翁号 → 康岛', BX, PY + 3.35, ZC + 20, 0, 9.4, 1.15, { tw: 1024, th: 112, bg: '#0f4f6e', fg: '#ffffff', size: 54 });
    K.sign(g, '2 站台 · 康岛线 · 信天翁号 → 康岛', BX, PY + 3.35, ZC - 20, 0, 9.4, 1.15, { tw: 1024, th: 112, bg: '#0f4f6e', fg: '#ffffff', size: 54 });
    K.box(g, 9.6, 1.5, 0.3, BX, PY + 2.4, Z1 - 8, mDark);
    K.sign(g, 'G-21 信天翁号 → 康岛 08:40 检票中  |  G-22 信风号 → 天空王国 09:10 正点', BX, PY + 2.4, Z1 - 7.82, 0, 9.2, 1.25, { tw: 1536, th: 160, bg: '#0a1f2e', fg: '#7dffb0', size: 40 });
    [ZC - 24, ZC - 8, ZC + 8, ZC + 24].forEach(function (pz4) {
      K.box(g, 4.2, 0.16, 1.0, BX - 2.2, PY + 0.42, pz4, new THREE.MeshStandardMaterial({ color: 0xcf9e69, roughness: 0.7 }));
      K.box(g, 4.2, 0.66, 0.14, BX - 2.2, PY + 0.58, pz4 - 0.42, new THREE.MeshStandardMaterial({ color: 0xcf9e69, roughness: 0.7 }));
    });
    try { if (U.fixColorSpace) U.fixColorSpace(g); } catch (e) { }
    FANGV = { cv: T.tubeA || null };
    try {
      if (typeof G === 'function') {
        var G1 = G();
        if (G1 && G1.registerInteractable) G1.registerInteractable({ id: 'vac_fangdao', x: BX, z: ZC, y: PY, r: 6.0, label: '🚄 2 站台 · 乘「信天翁号」真空管道列车 → 康岛站', action: function () { vacRide('toKang'); } });
      }
    } catch (e13) { }
  }

  // ---- 真空管道列车乘坐：方岛站 ⇄ 康岛站（真正的穿管镜头 + 到站，不再黑屏）----
  function vacRide(dir) {
    if (S.ride) return;
    var toKang = dir === 'toKang';
    var T = XF.world.transit;
    var hubCv = HUBV ? HUBV.cv : null, fangCv = T && T.tubeA ? T.tubeA : null;
    var hubW = function (p) { return { x: K.x + p.x, y: p.y, z: K.z + p.z }; };
    function vp(f) { var arr = []; for (var i = 0; i <= 24; i++) { var v = f(i / 24); arr.push(v); } return arr; }
    startRide({
      kind: 'vac', title: '🚄 信天翁号 · 真空管道列车', sub: toKang ? '方岛中央车站 · 2 站台 → 康岛站（信天翁航道）' : '康岛站 → 方岛中央车站 · 2 站台（信天翁航道）', dur: 8.2,
      noBack: true,
      onStart: function () {
        ensureFade(); S.fade.style.display = ''; S.fade.style.background = '#dff8ff'; S.fade.style.opacity = 0;
        S.fade.querySelector('.kd_ft').style.color = '#0f4f6e'; S.fade.querySelector('.kd_fs').style.color = '#1d7f9c';
        S.fade.querySelector('.kd_ft').textContent = toKang ? '信天翁号 · 方岛中央车站 → 康岛站' : '信天翁号 · 康岛站 → 方岛中央车站';
        S.fade.querySelector('.kd_fs').textContent = '透明真空管道 · 巡航 1200 km/h';
        K._forceVis = true;
      },
      frame: function (u, dt, t) {
        var cam = XF.engine.camera, r = S.ride;
        // 阶段：0~0.22 出发加速 → 0.22~0.34 闪白 → 0.34~0.66 巡航（白底流光）→ 0.66~0.78 闪白 → 0.78~1 进站减速
        var fadeA = 0;
        if (u > 0.2 && u < 0.8) fadeA = u < 0.34 ? (u - 0.2) / 0.14 : (u > 0.66 ? (0.8 - u) / 0.14 : 1);
        S.fade.style.opacity = Math.min(1, fadeA).toFixed(3);
        if (u < 0.2) {
          var e = sm(u / 0.2);
          if (toKang && fangCv) {          // 方岛：沿 tubeA 加速穿管
            var u2 = e * 0.16, p = fangCv.getPointAt(u2), tg = fangCv.getTangentAt(u2);
            cam.position.set(p.x, p.y + 0.55 + Math.sin(t * 31) * 0.04, p.z);
            var look = fangCv.getPointAt(Math.min(0.5, u2 + 0.03));
            cam.lookAt(look.x, look.y + 0.3, look.z);
          } else if (hubCv) {                // 康岛：从站台沿管道往外
            var u3 = 0.68 + e * 0.26, p2 = hubCv.getPointAt(u3), tg2 = hubCv.getTangentAt(u3), w2 = hubW(p2);
            cam.position.set(w2.x, w2.y + 0.5 + Math.sin(t * 31) * 0.04, w2.z);
            var l2 = hubW(hubCv.getPointAt(Math.min(1, u3 + 0.03))); cam.lookAt(l2.x, l2.y + 0.3, l2.z);
          }
        } else if (u > 0.8) {
          var e2 = sm((u - 0.8) / 0.2);
          if (!toKang && fangCv) {           // 回到方岛：tubeA 里减速进站
            var u4 = 0.16 * (1 - e2) + 0.004, p3 = fangCv.getPointAt(u4), tg3 = fangCv.getTangentAt(u4);
            cam.position.set(p3.x, p3.y + 0.55 + Math.sin(t * 23) * 0.03, p3.z);
            var l3 = fangCv.getPointAt(Math.max(0, u4 - 0.03)); cam.lookAt(l3.x, l3.y + 0.3, l3.z);
          } else if (hubCv) {                 // 到康岛：管道里减速停在站台
            var u5 = 0.94 - 0.2 * (1 - e2), p4 = hubCv.getPointAt(u5), w4 = hubW(p4);
            cam.position.set(w4.x, w4.y + 0.55 + Math.sin(t * 23) * 0.03, w4.z);
            var l4 = hubW(hubCv.getPointAt(Math.max(0, u5 - 0.03))); cam.lookAt(l4.x, l4.y + 0.3, l4.z);
          }
        } else if (r && !r._sw) {
          r._sw = true;
          if (toKang) teleportArr(ARR.hubArr);
          else XF.player.teleport(10.3, 12.36, -1002, 0, true);
        }
      },
      onEnd: function () {
        K._forceVis = false;
        if (S.fade) { S.fade.style.opacity = 0; S.fade.style.background = '#04121c'; var ft0 = S.fade.querySelector('.kd_ft'), fs0 = S.fade.querySelector('.kd_fs'); if (ft0) ft0.style.color = '#dff4ff'; if (fs0) fs0.style.color = '#8fd0ee'; }
        if (toKang) teleportArr(ARR.hubArr);
        else XF.player.teleport(10.3, 12.36, -1002, 0, true);
      },
      msg: toKang ? '🚄 抵达「康岛站」· 1 站台' : '🚄 抵达「方岛中央车站 · 真空管道 2 站台」'
    });
  }

  // ============================================================
  // 四、方岛渔人码头 · 康岛度假专线登船口
  // ============================================================
  function buildFangdaoKiosk() {
    var sc = scene(); if (!sc) return;
    var kg = new THREE.Group(); kg.name = 'kd_fangdao_kiosk';
    var gx = 461, gz = 1221;
    var gy0 = (XF.world.city && XF.world.city.groundHeight) ? XF.world.city.groundHeight(gx, gz) : 0.14;
    kg.position.set(gx, gy0, gz); sc.add(kg);
    var mWhite = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.7 });
    var mBlue = new THREE.MeshStandardMaterial({ color: 0x3f9ad6, roughness: 0.6 });
    var mWood = new THREE.MeshStandardMaterial({ color: 0xcf9e69, roughness: 0.7 });
    var mDark = new THREE.MeshStandardMaterial({ color: 0x345268, roughness: 0.6 });
    // 雨棚 + 四柱 + 柜台
    [[-2.6, -1.6], [2.6, -1.6], [-2.6, 1.6], [2.6, 1.6]].forEach(function (p) { cy(kg, 0.1, 0.12, 3.1, p[0], 0, p[1], mWhite, 8); });
    bx(kg, 6.4, 0.24, 4.2, 0, 3.1, 0, mBlue);
    bx(kg, 6.8, 0.16, 4.6, 0, 3.34, 0, mWhite);
    bx(kg, 4.4, 1.05, 0.9, 0, 0, 1.9, mWood);
    bx(kg, 4.6, 0.1, 1.1, 0, 1.05, 1.9, mWhite);
    bx(kg, 5.2, 2.2, 0.2, 0, 0, -1.5, mDark);
    // 招牌（双面）
    var tex = XF.world.mats.textTexture('康岛度假专线 · 真空管道列车接驳点', { w: 768, h: 128, bg: '#0f5a86', fg: '#ffffff', size: 54, borderColor: '#9fe0ff' });
    var sm1 = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.94), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide }));
    sm1.position.set(0, 2.45, -1.62); sm1.rotation.y = Math.PI; kg.add(sm1);   // 朝北（从城里过来最先看到正面）
    var tex2 = XF.world.mats.textTexture('信天翁航道 · 真空管道列车 → 康岛站', { w: 768, h: 96, bg: '#f4f8fb', fg: '#12557e', size: 42 });
    var sm2 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.66), new THREE.MeshBasicMaterial({ map: tex2, toneMapped: false, side: THREE.DoubleSide }));
    sm2.position.set(0, 2.95, 1.92); kg.add(sm2);
    // 立牌
    cy(kg, 0.06, 0.06, 2.2, 3.4, 0, 2.4, mDark, 6);
    var tex3 = XF.world.mats.textTexture('康岛', { w: 256, h: 128, bg: '#3f9ad6', fg: '#ffffff', size: 72 });
    var sm3 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshBasicMaterial({ map: tex3, toneMapped: false, side: THREE.DoubleSide }));
    sm3.position.set(3.4, 2.4, 2.42); kg.add(sm3);
    // 颜色空间：本组在 boot 的 fixColorSpace 之后才建，手动补一次
    try { if (U.fixColorSpace) U.fixColorSpace(kg); } catch (e) { }
    if (XF.world.addBox) XF.world.addBox(gx, gz, 6.4, 4.2, gy0 - 0.3, gy0 + 3.2, 'kd_kiosk');
    // 交互点：方岛 → 康岛 中转枢纽
    var G0 = G();
    if (G0 && G0.registerInteractable && !(G0.getInteractable && G0.getInteractable('kd_ferry_fangdao'))) {
      G0.registerInteractable({ id: 'kd_ferry_fangdao', x: 470, z: 1222.5, r: 5.0, label: '🚄 康岛度假专线 · 乘「信天翁号」真空管道列车去康岛站', action: function () { tunnelRide('toHub'); } });
    }
  }

  // ============================================================
  // 五、路人 NPC
  // ============================================================
  function spawnPassers() {
    var N = XF.actors && XF.actors.npc, D = XF.data && XF.data.npc;
    if (!N || !D || !D.randomPasser) return;
    var list = [
      // 主岛 · 酒店前 / 泳池 / 后街
      [-52, -86, 3, 2.6], [-28, -85, 3, 2.6], [-70, -84, 3, 2.6],
      [-10, -27, 3, 1.0], [-42, -4.5, 3, 1.0], [14, 6, 3, 1.0],
      [-70, -161.5, 2.5, null], [-47, -161, 2.5, null], [-30, -161.6, 2.5, null],
      // 主岛 · 金沙海滩
      [104, 281, 5, null], [142, 291, 5, null], [68, 281, 4, null], [120, 300, 5, null], [170, 278, 5, null], [200, 290, 5, null],
      // 游乐园（大门大道 / 各项目前）
      [178, 43, 5, null], [200, 40, 5, null], [224, 44, 6, null], [242, 39, 5, null], [262, 44, 5, null], [284, 42, 5, null],
      [212, 68, 5, null], [216, 84, 4, null], [184, 78, 4, null], [250, 104, 5, null], [246, 128, 4, null],
      [300, 108, 5, null], [330, 110, 5, null], [352, 114, 4, null], [346, 74, 5, null], [372, 62, 5, null], [386, 84, 4, null],
      [230, 150, 5, null], [192, 132, 5, null], [204, 33, 3, null], [270, 52, 3, null], [195, 2, 5, null], [360, 150, 5, null],
      // 主岛 · 缆车站
      [50, -8, 3, null],
      // 中转枢纽（站台 / 大厅 / 停车场 / 落客区 / 员工通道）
      [-1000, 236, 5, 1.85], [-986, 222, 6, 1.85], [-1010, 204, 5, 1.85], [-990, 188, 6, 1.85], [-1002, 170, 6, 1.85],
      [-960, 190, 5, 1.85], [-940, 182, 5, 1.85], [-1000, 228, 4, 1.85],
      [-956, 232, 4, 1.85], [-966, 230, 3, 1.85], [-1020, 226, 3, 1.85],
      [-956, 126, 4, 1.85], [-900, 126, 4, 1.85], [-986, 126, 3, 1.85], [-960, 92, 4, 1.85], [-912, 198, 4, 1.85], [-918, 216, 4, 1.85], [-1074, 218, 4, 1.85], [-870, 184, 4, 1.85],
      // 风味岛
      [35, 390, 4, null], [36, 424, 4, null], [34, 458, 4, null], [50, 406, 4, null], [20, 406, 4, null], [34, 488, 4, null],
      // 温泉岛
      [-300, -420, 4, null], [-262, -378, 4, null], [-290, -392, 4, null], [-330, -448, 4, null],
      // 极光穹顶
      [42, -400, 4, null], [30, -394, 5, null], [70, -398, 5, null], [8, -392, 4, null], [90, -404, 4, null], [20, -390, 4, null],
      // 火山岛
      [397, -347, 4, 30], [386, -342, 3, 30], [412, -342, 3, 30],
      // 绿坪
      [-422, 342, 5, null], [-428, 372, 5, null],
      // 欢乐岛
      [462, 304, 5, null], [420, 282, 5, null], [440, 292, 4, null], [528, 356, 4, null],
      // 探险岛
      [538, -103, 4, null], [566, -140, 3, null], [610, -92, 4, null], [660, -76, 4, null]
    ];
    for (var i = 0; i < list.length; i++) {
      try {
        var e = list[i];
        var p = D.randomPasser(300 + i * 7);
        p.id = 'kd_passer_' + i; D.npcs[p.id] = p;
        var a = XF.actors.createFromProfile(p.id);
        var y = e[3] !== null ? e[3] : gy(e[0], e[1]);
        N.spawn(scene(), p.id, K.x + e[0], K.z + e[1], { actor: a, y: y, wanderR: e[2], ry: (i * 1.7) % TAU, label: p.name, noLabel: true });
      } catch (err) { console.warn('[KD] passer', i, err); }
    }
  }

  // ============================================================
  // 六、全部交互点
  // ============================================================
  function spot(id, lx, lz, r, label, action) {
    var G0 = G(); if (!G0 || !G0.registerInteractable) return;
    if (G0.getInteractable && G0.getInteractable(id)) return;
    G0.registerInteractable({ id: id, x: K.x + lx, z: K.z + lz, r: r, label: label, action: action });
  }
  function flagOnce(flag, msg, extra) {
    return function () {
      if (G().flag && G().flag(flag)) { toast('（已经体验过啦）'); return; }
      if (extra && extra.price && !G().spend(extra.price)) { toast('方币不够了…（需要 ' + extra.price + ' 元）'); return; }
      if (extra && extra.sat) G().state.satiety = Math.min(100, (G().state.satiety || 0) + extra.sat);
      if (G().setFlag) G().setFlag(flag, true);
      toast(msg);
    };
  }

  function registerAllSpots() {
    // ---------- 主岛 · 酒店 ----------
    spot('kd_hotel_front', -40, -93.6, 2.6, '进入 · 康岛国际大酒店（大堂）', function () { XF.world.interiors.enter('kang_lobby'); });
    spot('kd_hotel_back', -40, -148.2, 3.0, '推开后门 · 进酒店大堂', function () { XF.world.interiors.enter('kang_lobby'); });
    spot('kd_pool_bar', -14, -30.2, 3.2, '泳池吧台 · 点杯冰饮', shop('kd_poolbar', '泳池吧台', '吧台小哥', '「游完泳来一杯？椰子冰沙刚打好！」'));
    spot('kd_pool_main', -38, -2.0, 2.8, '中央花园泳池 · 跳下去游泳', flagOnce('kd_swam_pool', '“扑通”一声跳进花园泳池，水凉凉的；抬头就是白色的康岛国际大酒店～'));
    spot('kd_pool_edge', 12, -5.6, 2.6, '无边泳池 · 看海', flagOnce('kd_saw_infinity', '无边泳池的水面像是一直连到了果冻海，远处能看到冒白汽的绿冠火山。'));
    spot('kd_pool_kids', -6, 20.4, 2.8, '儿童浅水池', flagOnce('kd_saw_kidpool', '浅浅的儿童池，水只到膝盖，小朋友在里面拍水花。'));
    // ---------- 后街 5 家 ----------
    spot('kd_zhujiao', -70, -165.4, 3.2, '🍚 老陈记猪脚饭（点单）', shop('kd_zhujiao', '老陈记猪脚饭', '老陈', '「酒店后头这条小街，就数我家猪脚饭最香！来一份？」'));
    spot('kd_qingbuliang', -53, -165.6, 3.0, '🥣 阿婆清补凉', shop('kd_qingbuliang', '阿婆清补凉', '阿婆', '「天热，来碗清补凉降降温～」'));
    spot('kd_backmart', -39, -165.8, 2.8, '🏪 后街杂货铺', shop('kd_backmart', '后街杂货铺', '杂货铺老板', '「水、零食、拖鞋都有！」'));
    spot('kd_coconutstand', -26, -165.8, 2.8, '🥥 椰青小站', shop('kd_coconutstand', '椰青小站', '椰青小哥', '「现砍的椰青，插根吸管就能喝！」'));
    spot('kd_bingshi', -12, -165.8, 2.8, '🧋 康岛冰室', shop('kd_bingshi', '康岛冰室', '冰室阿姨', '「菠萝包刚出炉，配奶茶正好～」'));
    // ---------- 私家码头 ----------
    spot('kd_hotel_dock', -150, 294.5, 2.6, '⛴ 搭乘接驳船 → 风味岛（天蓝色 · 白顶棚）', function () { boatRide(true); });
    // ---------- 金沙海滩 ----------
    spot('kd_beach_station', 85, 270.2, 2.4, '🚡 全透玻璃底缆车 → 酒店 3F', beachToHotel);
    spot('kd_dive', 58, 272.4, 3.2, '🤿 潜水装备租赁 · 浮潜（30 元）', function () {
      if (G().flag('kd_dive')) { toast('潜水面镜、呼吸管、脚蹼都租好啦；珊瑚礁那边能看到彩色小鱼～'); return; }
      if (!G().spend(30)) { toast('方币不够了…（需要 30 元）'); return; }
      G().setFlag('kd_dive', true);
      toast('🤿 租了面镜、呼吸管和脚蹼！珊瑚礁那边能看到彩色的鱼群～');
    });
    spot('kd_beachmart', 112, 262.4, 2.8, '🏪 金沙便利店', shop('kd_beachmart', '金沙便利店', '便利店店员', '「防晒霜、冰淇淋、矿泉水都有！」'));
    spot('kd_shower', 71.8, 256.2, 2.6, '🚿 冲洗区 · 冲掉脚上的沙子', flagOnce('kd_shower', '冲掉脚上的沙子，清清爽爽！'));
    spot('kd_kart', 226, 243.5, 3.2, '🏎 双人沙滩车 · 绕圈（30 元）', function () { if (!S.ride) kartRide(); });
    spot('kd_cruise', 22, 318, 2.6, '🛳 康岛观光游轮 · 出海（40 元）', function () { if (!S.ride) cruiseRide(); });
    spot('kd_sandcastle', 100, 293.6, 3.2, '🏰 全岛最大的沙堡', flagOnce('kd_sandcastle', '一个插着小红旗的沙堡，有护城河和三个塔楼，是小朋友们的杰作！'));
    spot('kd_rentumb', 130, 270, 3.0, '⛱ 租伞区 · 租一把大遮阳伞', flagOnce('kd_umbrella', '租了一把大遮阳伞和两张躺椅，躺着听海浪声～', { price: 10 }));
    // ---------- 康岛度假专线 · 码头（第 65 章 退房返程登船） ----------
    spot('kd_ferry_wait', 210, 294.5, 3.0, '🎫 康岛度假专线 · 候船检票', function () { toast('检票口：康岛度假专线「海风号」开往方岛渔人码头。沿栈桥一直走到尽头登船。'); });
    spot('kd_ferry_board', 210, 347, 3.4, '🚢 康岛度假专线 · 登船返程（开往方岛渔人码头）', function () {
      if (S.ride) return;
      quickFade('🚢 康岛度假专线 · 海风号', '康岛码头 → 方岛渔人码头', function () {
        var gy = (XF.world.city && XF.world.city.groundHeight) ? XF.world.city.groundHeight(470, 1216) : 0.2;
        XF.player.teleport(470, gy + 0.25, 1218, Math.PI, true);
      }, '「海风号」鸣笛离港，康岛在身后一点点变小……靠岸：方岛渔人码头', 3.2);
    });
    // ---------- 游乐园 ----------
    spot('kd_park_gate', 152.6, 42, 3.4, '🎪 康岛大马戏团 · 游乐园', flagOnce('kd_park_gate', '康岛大马戏团：摩天轮、过山车、冲天塔、旋转木马、旋转茶杯、海盗船……往里走！'));
    spot('kd_park_ticket', 168, 67.4, 3.0, '🎟 售票处 · 纪念品店', shop('kd_souvenir', '康岛大马戏团 · 售票处 / 纪念品店', '售票员', '「今天所有项目都开放！纪念品也有哦～」'));
    spot('kd_ferris_spot', 215, 85.6, 4.8, '🎡 摩天轮（20 元 · 一圈）', ferrisRide);
    spot('kd_coaster_spot', 262, 12.2, 4.0, '🎢 过山车（25 元 · 全线 600 米）', coasterRide);
    spot('kd_tent_spot', 285.2, 40, 3.4, '🎪 康岛大马戏 · 看表演（30 元）', function () {
      if (!G().spend(30)) { toast('方币不够了…（需要 30 元）'); return; }
      G().setFlag('kd_saw_show', true);
      toast('🎪 大马戏开演！空中飞人、小丑、会转圈的海狮……全场都是欢呼声！');
    });
    spot('kd_castle_spot', 388, 81.4, 3.4, '🏰 古堡探秘（20 元）', function () {
      if (!G().spend(20)) { toast('方币不够了…（需要 20 元）'); return; }
      G().setFlag('kd_did_castle', true);
      toast('🏰 古堡里黑漆漆的，走廊尽头……原来是镜子！吓得心跳都漏了一拍。');
    });
    spot('kd_drop_spot', 185, 99.6, 3.2, '🗼 冲天塔（15 元 · 高空速降）', dropRide);
    spot('kd_bumper_spot', 192, 153.4, 3.6, '🚗 碰碰车（15 元）', function () {
      if (!G().spend(15)) { toast('方币不够了…（需要 15 元）'); return; }
      G().setFlag('kd_did_bumper', true);
      toast('🚗 碰碰车“砰砰砰”撞成一团，方向盘都快抓不住了！');
    });
    spot('kd_carousel_spot', 250, 143.4, 4.0, '🎠 旋转木马（10 元）', carouselRide);
    spot('kd_cups_spot', 300, 127.2, 3.8, '☕ 旋转茶杯（10 元）', cupsRide);
    spot('kd_pirate_spot', 355, 116.4, 4.2, '🏴‍☠️ 海盗船（15 元）', pirateRide);
    spot('kd_pirate_rest', 232, 185.4, 3.2, '🍽 海盗船餐厅', shop('kd_pirate', '海盗船餐厅', '船长', '「海盗船餐厅！海鲜炒饭和烤章鱼须管够！」'));
    spot('kd_popcorn1', 160, 33.2, 2.6, '🍿 爆米花车（8 元）', shop('kd_popcorn', '爆米花车', '爆米花小哥', '「奶油味爆米花，刚爆好的！」'));
    spot('kd_popcorn2', 275, 103.2, 2.6, '🍿 爆米花车（8 元）', shop('kd_popcorn', '爆米花车', '爆米花小哥', '「奶油味爆米花，刚爆好的！」'));
    spot('kd_balloon', 170, 50, 2.4, '🎈 气球束 · 买一只气球（10 元）', function () {
      if (!G().spend(10)) { toast('方币不够了…（需要 10 元）'); return; }
      toast('🎈 买了一只粉色的气球，牵在手里轻飘飘的～');
      try { if (G().addItem) G().addItem('kd_balloon', 1); } catch (e) { }
    });
    // ---- 游乐园新增（R25）：飓风飞椅 / 迷你小火车 / 游戏摊 / 套圈 ----
    spot('kd_swing_spot', 195, 0.6, 4.2, '🎠 飓风飞椅（15 元 · 旋转升空）', function () {
      if (!G().spend(15)) { toast('方币不够了…（需要 15 元）'); return; }
      G().setFlag('kd_did_swing', true);
      toast('🎠 飓风飞椅越转越快，椅子“呼”地甩起来，风从耳边呼呼过——整座游乐园都在脚下转圈！');
    });
    spot('kd_train_spot', 364, 158.6, 4.4, '🚂 康岛小火车 · 环园线（10 元）', function () {
      if (!G().spend(10)) { toast('方币不够了…（需要 10 元）'); return; }
      toast('🚂 “呜——咔嚓咔嚓”，小火车慢悠悠地绕园一圈：摩天轮、马戏大棚、旋转木马、海盗船全从窗边滑过～');
    });
    spot('kd_booth1', 205, 38.4, 2.8, '🎯 套圈圈 · 10 元 5 个圈', function () {
      if (!G().spend(10)) { toast('方币不够了…（需要 10 元）'); return; }
      toast('🎯 五个圈飞出去，“好耶”——套中了一只小方玩偶！');
    });
    spot('kd_booth2', 219, 38.4, 2.8, '🎣 捞金鱼 · 10 元一网', function () {
      if (!G().spend(10)) { toast('方币不够了…（需要 10 元）'); return; }
      toast('🎣 纸网一入水就破，金鱼甩着尾巴跑了，老板笑着又递来一网～');
    });
    spot('kd_booth3', 233, 38.4, 2.8, '🔫 打气球 · 10 元 10 发', function () {
      if (!G().spend(10)) { toast('方币不够了…（需要 10 元）'); return; }
      toast('🔫 啪！啪！啪！打爆了八只气球，老板送了一颗棒棒糖。');
    });
    spot('kd_booth4', 262, 46.0, 2.8, '🌭 热狗屋 · 现烤热狗（12 元）', shop('kd_hotdog', '热狗屋', '热狗大叔', '「现烤热狗，加芝士加酸黄瓜？」'));
    spot('kd_booth5', 276, 46.0, 2.8, '🍭 棉花糖 · 云朵一样甜（10 元）', shop('kd_cottoncandy', '棉花糖', '棉花糖姐姐', '「粉色的还是蓝色的？都是云朵味的～」'));
    spot('kd_booth6', 290, 46.0, 2.8, '🍦 冰淇淋 · 双球甜筒（12 元）', shop('kd_parkicecream', '冰淇淋', '冰淇淋小哥', '「香草加草莓，双球甜筒！」'));
    // ---------- 主岛缆车站 ----------
    spot('kd_main_station', 46, -9.6, 3.0, '🚡 环岛观光线缆车 → 莲叶岛', mainToLotus);
    // ---------- 中转枢纽 ----------
    spot('kd_hub_back', -1000, 236, 3.4, '🚄 1 站台 · 乘「信天翁号」真空管道列车 → 方岛中央车站', function () { vacRide('toFang'); });
    spot('kd_hub_arrive', -1000, 200, 4.2, '🚄 康岛站 · 进站口（到达大厅 → 1 站台 · 信天翁号）', function () { toast('康岛站：往南穿过门廊就是 1 站台，乘「信天翁号」真空管道列车 8 分钟直达方岛站；往北是枢纽大厅、缆车、停车场和落客区。'); });
    spot('kd_hub_park', -914, 204, 4.5, '🅿 社会车辆停车场 · 旅游大巴落客区', function () { toast('东边是 20 个小车位的停车场（带 8 个充电桩），西边是旅游大巴落客区和出租车候客位；绿色地面是员工通道。'); });
    spot('kd_hub_station', -1000, 112.4, 3.2, '🚡 顶层缆车站 · 乘缆车 → 莲叶岛', hubToLotus);
    spot('kd_hub_staff', -994, 127, 3.0, '🦺 员工通道 · 设备区 / 停车场（STAFF ONLY）', function () { toast('绿色地面是员工专用通道：行李车、设备维护和观光接驳车都走这条线，游客请沿斑马线过车道。'); });
    // ---------- 莲叶岛 ----------
    spot('kd_lotus_main', -499, 167, 4.2, '🚡 环岛观光线 · 乘缆车 → 康岛主岛站', lotusToMain);
    spot('kd_lotus_hub', -503, 167, 4.2, '🚡 乘缆车 → 中转枢纽', lotusToHub);
    spot('kd_lotus_cart', -505, 189.5, 3.0, '🛺 电瓶接驳车 · 绕莲叶岛一圈', flagOnce('kd_lotus_cart', '🛺 电瓶接驳车“嘀嘀”地载着你绕了莲叶岛一圈，风里都是海的味道～'));
    // ---------- 温泉岛 ----------
    spot('kd_hs_back', -290, -340.6, 2.8, '🚡 乘缆车 → 酒店 3F', function () { backToHotel3F('hsStation', 26, 6.0, '温泉岛'); });
    spot('kd_hs_arch', -290, -398, 3.0, '绿荫温泉区 · 牌坊', flagOnce('kd_hs_arch', '穿过竹木石头牌坊，热气扑面而来——绿荫温泉区到了。附近有更衣室可以换浴袍。'));
    spot('kd_hs_dress', -264, -389.2, 3.0, '更衣室 · 领浴袍和毛巾', flagOnce('kd_hs_dress', '换好浴袍、拿上毛巾，先去哪个池子好呢？'));
    var poolInfo = [
      ['清心池 42℃', '清心池 42℃：稍微有点烫，泡一会儿全身都松了～（别泡太久哦）'],
      ['活络池 40℃', '活络池 40℃：热流顺着肩膀散开，走了一天的腿不酸了。'],
      ['美肌池 38℃', '美肌池 38℃：牛奶色的汤，像泡在温热的牛奶里～'],
      ['花香池 37℃', '花香池 37℃：水面上漂着花瓣，带着淡淡花香。'],
      ['综合池 38–40℃', '综合池 38–40℃：最大的池子，坐在池边石头上看树影。'],
      ['清凉池 30℃', '清凉池 30℃：凉丝丝的，泡完热汤来这里降降温正好。']
    ];
    var poolR = [7.2, 6.2, 6.2, 6.6, 11, 7.2];
    if (K.parts.hsPools) {
      K.parts.hsPools.forEach(function (p, i) {
        spot('kd_hs_pool' + i, p.x, p.z, poolR[i] + 1.8, '♨ 泡温泉 · ' + poolInfo[i][0], flagOnce('kd_hs_soak' + i, poolInfo[i][1]));
      });
    }
    spot('kd_hs_park', -385, -420, 5.0, '💦 温泉水上乐园 · 彩色滑梯戏水', flagOnce('kd_hs_waterpark', '彩色滑梯、喷水蘑菇、戏水池……“哗啦”一下滑进水里，真凉快！'));
    // ---------- 极光穹顶 ----------
    spot('kd_aurora_door', 50, -407.6, 4.2, '❄ 进入 · 极光穹顶（室内滑雪场）', function () { XF.world.interiors.enter('kang_aurora'); });
    spot('kd_aurora_station', 161, -400.8, 3.2, '🚡 封闭式缆车 → 酒店 3F（约 15 分钟）', auroraToHotel);
    // ---------- 火山岛 ----------
    spot('kd_volcano_back', 372.4, -352.4, 2.8, '🚡 乘加固缆车 → 酒店 3F', function () { backToHotel3F('volcanoStation', 36, 8.0, '火山岛'); });
    spot('kd_volcano_aya', 386, -349.6, 3.0, '🧭 火山博物馆 · 向导阿雅', function () {
      if (G().flag('kd_met_aya')) { toast('阿雅：“步道往南上火山口观景台，东边是天然温泉区，温泉源头在更东边——记得别靠近蒸汽口和沸泉哦！”'); return; }
      G().setFlag('kd_met_aya', true);
      toast('向导阿雅：“欢迎来到绿冠火山岛！这里是唯一允许游客靠近火山口的岛——先看看地质模型和火山岩石标本吧，手动模拟喷发可以亲手试一下。”');
    });
    spot('kd_volcano_pumice', 402, -349.2, 2.8, '🪨 浮石台 · 手动模拟喷发', flagOnce('kd_volcano_pumice', '按一下「手动模拟喷发」按钮——“噗”地喷出一团白汽！浮石轻得像泡沫，真的能浮在水上。'));
    spot('kd_volcano_view', 490, -386, 3.2, '🌋 火山口观景台 · 看冒白汽的火山口', flagOnce('kd_volcano_view', '从观景台望下去，圆润的绿色火山口正冒着白汽，像大地在轻轻呼吸。'));
    spot('kd_volcano_steam', 446, -364.6, 3.4, '♨ 地热蒸汽喷口区（请勿靠近蒸汽口）', flagOnce('kd_volcano_steam', '地面灰白、土黄、铁锈红交织，硫磺结晶亮晶晶的；蒸汽口“嘶——”地冒白汽，可得离远点。'));
    spot('kd_volcano_mud', 414, -392, 3.4, '🫧 泥浆池', flagOnce('kd_volcano_mud', '“咕嘟咕嘟”，泥浆池冒着泡，像一锅煮开的巧克力粥～'));
    spot('kd_volcano_hs', 555, -370.6, 4.0, '♨ 天然温泉区 · 泡一泡（40℃）', flagOnce('kd_volcano_hs', '天然温泉池 40℃，乳白淡蓝的汤水，热气腾腾～（宠物不能靠近温泉池哦）'));
    spot('kd_volcano_dress2', 546, -377.6, 2.6, '更衣室 · 冲洗区', flagOnce('kd_volcano_dress2', '在更衣室冲了冲脚，换上干净的鞋——继续往温泉源头探秘！'));
    spot('kd_volcano_src', 575, -363.4, 3.2, '💧 温泉源头 · 黝黑洞口涌沸泉', flagOnce('kd_volcano_src', '岩石环抱着一汪浅潭，脸盆大的黝黑洞口里“咕嘟咕嘟”涌着沸泉——千万别伸手碰！'));
    // ---------- 绿坪 ----------
    spot('kd_green_back', -426, 367.2, 3.0, '🚡 乘缆车 → 酒店 3F', function () { backToHotel3F('greenStation', 20, 5.5, '绿坪'); });
    spot('kd_green_picnic', -426, 331.6, 3.2, '🧺 铺开野餐垫 · 野餐', flagOnce('kd_green_picnic', '在及膝深的青草上铺开野餐垫，白黄小野花就在手边，风一吹沙沙响～', { sat: 25 }));
    spot('kd_green_tent', -414, 323.4, 2.8, '⛺ 钻进帐篷 · 露营休息', flagOnce('kd_green_tent', '钻进小帐篷眯了一会儿，草地软软的，醒来满鼻子都是青草香。'));
    // ---------- 风味岛 ----------
    spot('kd_food_back', 30, 337, 2.8, '⛴ 搭接驳船 → 康岛酒店私家码头', function () { boatRide(false); });
    var stallSpots = [
      ['kd_st_fire', 24.4, 384, 3.0, '🦑 火焰豪斯 · 火山烤鱿鱼', 'kd_firehouse', '火焰豪斯', '光头大叔', '「看好了——火焰烤鱿鱼！」铁板“轰”地窜起一团火。'],
      ['kd_st_sugar', 41.8, 384, 3.0, '🍮 糖罐子 · 琥珀椰奶冻', 'kd_sugarjar', '糖罐子 · 琥珀椰奶冻', '糖罐子阿姨', '「琥珀椰奶冻要拿小木锤敲开哦～」'],
      ['kd_st_wave', 24.4, 404, 3.0, '🍧 浪花冰室 · 彩虹冰沙', 'kd_waveice', '浪花冰室 · 彩虹冰沙', '冰室小哥', '「LED 蓝浪门口那家就是我们！高脚杯彩虹冰沙，来一杯？」'],
      ['kd_st_mochi', 41.8, 404, 3.0, '🍡 椰子糯米糍', 'kd_mochi', '椰子糯米糍', '糯米糍阿婆', '「椰子糯米糍，椰香软糯～」'],
      ['kd_st_cane', 24.4, 424, 3.0, '🥤 鲜榨甘蔗汁', 'kd_cane', '鲜榨甘蔗汁', '甘蔗汁大叔', '「现榨的甘蔗汁，清甜解渴！」'],
      ['kd_st_fishcake', 41.8, 424, 3.0, '🍥 手工鱼糕', 'kd_fishcake', '手工鱼糕', '鱼糕师傅', '「手工鱼糕，刚蒸好，弹弹的～」'],
      ['kd_st_hermit', 24.4, 444, 3.0, '🏮 隐士居酒屋 · 海胆甘露', 'kd_hermit', '隐士居酒屋 · 海胆甘露', '居酒屋老板', '「海胆甘露，鲜得很。」'],
      ['kd_st_mango', 41.8, 444, 3.0, '🥭 芒果糯米饭', 'kd_mangorice', '芒果糯米饭', '芒果摊主', '「甜糯的芒果糯米饭！」']
    ];
    stallSpots.forEach(function (s) { spot(s[0], s[1], s[2], s[3], s[4], shop(s[5], s[6], s[7], s[8])); });
    spot('kd_food_map', 55.2, 485, 3.2, '🗺 风味岛活动中心 · 美食地图', flagOnce('kd_food_map', '美食地图：火焰豪斯烤鱿鱼 → 糖罐子椰奶冻 → 浪花冰室彩虹冰沙 → 椰子糯米糍 → 甘蔗汁 → 手工鱼糕 → 隐士居酒屋海胆甘露 → 芒果糯米饭！'));
    spot('kd_food_view', 42, 506, 3.2, '🌊 木质观景平台 · 看海吹风', flagOnce('kd_food_view', '长椅、地灯、海风——坐在观景平台上，南边就是一望无际的果冻海。'));
    // ---------- 欢乐岛 ----------
    spot('kd_happy_back', 370, 256.6, 2.6, '🚡 乘缆车 → 酒店 3F（约 7 分钟）', function () { backToHotel3F('happyStation', 30, 6.5, '欢乐岛'); });
    spot('kd_happy_slide', 436, 290.6, 3.4, '🎢 滑水滑梯（20 元）', function () {
      if (!G().spend(20)) { toast('方币不够了…（需要 20 元）'); return; }
      G().setFlag('kd_happy_slide', true);
      toast('“嗖——”从彩色螺旋滑梯一头扎进水里，水花溅了一身！方琪一定叫它滑滑梯岛～');
    });
    spot('kd_happy_pool', 470, 300.4, 3.2, '🏊 跳进大泳池戏水', flagOnce('kd_happy_pool', '充气圈、浮床、喷水蘑菇——“哗啦”一声跳进泳池，真凉快！'));
    spot('kd_happy_bouncy', 464, 281.4, 3.0, '🏰 充气城堡 · 蹦蹦跳跳', flagOnce('kd_happy_bouncy', '在充气城堡上蹦啊蹦，弹起来比树还高！'));
    spot('kd_happy_snack', 528, 356, 2.8, '🍦 欢乐小食 · 冰饮', shop('kd_happysnack', '欢乐小食 · 冰饮', '小食亭阿姨', '「玩累了？来根冰棍！」'));
    // ---------- 探险岛 ----------
    spot('kd_explore_back', 510, -96.4, 2.8, '🚡 乘缆车 → 酒店 3F（约 8 分钟）', function () { backToHotel3F('exploreStation', 30, 7.0, '探险岛'); });
    spot('kd_explore_houseA', 568, -139, 3.2, '🌳 爬树屋 A（绳梯）', flagOnce('kd_explore_houseA', '顺着绳梯爬上树屋 A，坐在木平台上，整座探险岛的树冠都在脚下～'));
    spot('kd_explore_houseB', 663, -74, 3.2, '🌳 爬树屋 B（绳梯）', flagOnce('kd_explore_houseB', '树屋 B 的平台挂着青色小旗，从这里能看到远处的高空索道。'));
    spot('kd_explore_zip', 558, -140.4, 3.0, '🪢 滑高空索道（30 元）→ 索道塔 B', zipRide);
    spot('kd_explore_camp', 610, -92.4, 3.0, '🔥 营地篝火 · 烤烤火休息', flagOnce('kd_explore_camp', '篝火噼啪作响，暖烘烘的——坐在营地帐篷边都不想走了。'));
  }

  // ============================================================
  // 七、循环动画（空闲旋转）
  // ============================================================
  function tickPlay(dt, t) {
    S._ticks = (S._ticks || 0) + 1; S._dt = dt; S._t = t;
    // 摩天轮空闲慢转
    if (S.wheel) {
      if (!S.ride || S.ride.kind !== 'ferris') S.wheelA += dt * TAU / 90;
      S.wheel.rotation.z = S.wheelA;   // 轮面在 XY 平面，绕 Z 转；轿厢反向自转保持竖直
      for (var i = 0; i < S.gondolas.length; i++) S.gondolas[i].rotation.z = -S.wheelA;
    }
    // 旋转木马空闲慢转 + 小马起伏
    if (S.carousel && (!S.ride || S.ride.kind !== 'carousel')) S.carousel.rotation.y += dt * 0.35;
    for (var h = 0; h < S.horses.length; h++) S.horses[h].g.position.y = Math.sin(t * 2.4 + S.horses[h].ph) * 0.22;
    // 旋转茶杯空闲慢转
    if (S.cups && (!S.ride || S.ride.kind !== 'cups')) S.cups.rotation.y += dt * 0.22;
    // 海盗船空闲轻摆
    if (S.pirate && (!S.ride || S.ride.kind !== 'pirate')) S.pirate.rotation.x = 0.06 + Math.sin(t * 0.8) * 0.07;
    // 缆车吊厢
    for (var c = 0; c < S.cabins.length; c++) {
      var cb = S.cabins[c];
      var u = ((t * cb.spd + cb.ph) % 1 + 1) % 1;
      var p = cb.cv.getPointAt(u);
      cb.g.position.set(p.x, p.y - 0.1, p.z);
    }
    if (S.ride) tickRide(dt, t);
  }

  // ---- 调试/截图视角（?kdview=name，仅本地调试；不影响正常游玩）----
  var VIEWS = {
    hotel: [-40, -64, 0, null, 0.16],
    pool: [-30, 30, 0, null, 0.3],
    back: [-40, -154, PI, null, 0.06],
    park: [174, 42, -PI / 2, null, 0.16],
    park2: [226, 62, -1.85, null, 0.22],
    park_w: [236, 108, -0.62, null, 0.18],
    park_s: [258, 18, 0.35, null, 0.16],
    park_e: [348, 60, -1.25, null, 0.16],
    park_sw: [200, 12, 0.35, null, 0.16],
    prom: [-30, 308, 1.25, null, 0.06],
    beach: [66, 280, -0.85, null, 0.1],
    beach2: [152, 300, 0.45, null, 0.14],
    hub: [-1000, 234, 0, 1.85, 0.05],
    hub_s: [-1000, 174, PI, 1.85, 0.12],
    hub_e: [-952, 204, 1.25, 1.85, 0.1],
    hub_park: [-952, 176, 0.75, 1.85, 0.12],
    vac_k: [-1000, 174, PI, 1.85, 0.12],
    vac_k2: [-1000, 234, 0, 1.85, 0.05],
    vac_f: [90, -150, 0, null, 0.16],
    vac_f2: [146, -150, -1.2, null, 0.16],
    vac_f3: [126, -170, -1.3, null, 0.16],
    lotus: [-505, 191, 0, null, 0.14],
    hotspring: [-290, -396, 0, null, 0.08],
    aurora: [50, -392, 0, null, 0.18],
    aurora_p: [18, -392, 0.55, null, 0.1],
    volcano: [386, -341, -0.76, 30.2, 0.3],
    green: [-420, 376, 0.2, null, 0.14],
    food: [32, 374, PI, null, 0.06],
    food2: [34, 492, 0, null, 0.2],
    happy: [430, 260, -2.42, null, 0.22],
    explore: [530, -100, -1.35, null, 0.18],
    vtower: [490, -386, 0.18, 63.5, 0.35],
    pier: [472, 1209, 2.356, null, 0.06]
  };
  var WORLDVIEWS = { vac_f: 1, vac_f2: 1, vac_f3: 1 };
  function debugView() {
    if (typeof location === 'undefined') return;
    // 自由机位：?kdcam=lx,ly,lz,tx,ty,tz（K 局部坐标；仅调试用，注册在引擎回调末尾覆盖相机）
    var cm = /[?&]kdcam=([-0-9\.,]+)/i.exec(location.search || '');
    if (cm) {
      var v = cm[1].split(',').map(Number);
      if (v.length >= 6 && v.every(function (n) { return isFinite(n); })) {
        XF.engine.register(function () {
          var cam = XF.engine.camera;
          cam.position.set(K.x + v[0], v[1], K.z + v[2]);
          cam.lookAt(K.x + v[3], v[4], K.z + v[5]);
        });
        setTimeout(function () { try { XF.player.teleport(K.x - 30, gy(-30, 10) + 0.2, K.z + 10, 0, true); } catch (e) {} }, 2600);
      }
    }
    var im = /[?&]kdint=([a-z0-9_]+)/i.exec(location.search || '');
    if (im) {
      setTimeout(function () {
        try { if (XF.world.interiors && XF.world.interiors.enter) XF.world.interiors.enter('kang_' + im[1]); } catch (e) { console.warn('[KD play] debugInt', e); }
      }, 2600);
    }
    // 世界坐标自由机位（方岛等非康岛区域）：?kdcamw=x,y,z,tx,ty,tz
    var cw = /[?&]kdcamw=([-0-9\.,]+)/i.exec(location.search || '');
    if (cw) {
      var w = cw[1].split(',').map(Number);
      if (w.length >= 6 && w.every(function (n) { return isFinite(n); })) {
        XF.engine.register(function () {
          var cam = XF.engine.camera;
          cam.position.set(w[0], w[1], w[2]);
          cam.lookAt(w[3], w[4], w[5]);
        });
      }
    }
    // 自动演示/自测钩子：?kdauto=vac_kang|vac_fang|ferris|coaster|drop|carousel|cups|pirate|cruise|skywalk
    var am = /[?&]kdauto=([a-z_]+)/i.exec(location.search || '');
    if (am) {
      var runAuto = function () {
        try {
          if (S.ride) return;
          var A = { vac_kang: function () { vacRide('toKang'); }, vac_fang: function () { vacRide('toFang'); }, ferris: ferrisRide, coaster: coasterRide, drop: dropRide, carousel: carouselRide, cups: cupsRide, pirate: pirateRide, cruise: cruiseRide, skywalk: skyWalkRide };
          if (A[am[1]]) A[am[1]]();
        } catch (e) { console.warn('[KD play] kdauto', e); }
      };
      [2900, 6500, 9000].forEach(function (d) { setTimeout(runAuto, d); });
      setTimeout(function () { try { console.log('[KD play] auto state', am[1], 'riding', S.ride ? S.ride.kind + ' t=' + S.ride.t.toFixed(2) : 'no', 'inited', S.inited, 'ticks', S._ticks, 'dt', S._dt, 'ply', (XF.player.x - K.x).toFixed(0), (XF.player.y).toFixed(1), (XF.player.z - K.z).toFixed(0)); } catch (e) {} }, 13000);
      setTimeout(function () { try { console.log('[KD play] auto state2', am[1], 'riding', S.ride ? S.ride.kind + ' t=' + S.ride.t.toFixed(2) : 'no', 'inited', S.inited, 'ticks', S._ticks, 'dt', S._dt, 'ply', (XF.player.x - K.x).toFixed(0), (XF.player.y).toFixed(1), (XF.player.z - K.z).toFixed(0)); } catch (e) {} }, 20000);
    }
    // R31 真实缆车自测钩子：?trtest=lotus|hub|boat  （自动走到站台上车并打印状态）
    var tm = /[?&]trtest=([a-z0-9]+)/i.exec(location.search || '');
    if (tm && /^(lotus|hub|boat)$/.test(tm[1])) {
      var trLog = function (tag) { try { var P = XF.player, T = XF.transport, r0 = T && T.routes ? T.routes[(tm[1] === 'boat' ? 'kang_ferry' : 'cable_' + Math.round((tm[1] === 'hub' ? K.x + K.parts.hubMast.x : K.x + K.parts.lotus.mastA.x)) + '_' + Math.round((tm[1] === 'hub' ? K.z + K.parts.hubMast.z : K.z + K.parts.lotus.mastA.z)) + '_' + Math.round((tm[1] === 'hub' ? K.x + K.parts.lotus.mastA.x : K.x + K.parts.hubMast.x)) + '_' + Math.round((tm[1] === 'hub' ? K.z + K.parts.lotus.mastA.z : K.z + K.parts.hubMast.z)))] : null; console.log('[TRTEST]', tag, 'ply', P.x.toFixed(1), P.y.toFixed(2), P.z.toFixed(1), 'riding', P.riding ? P.riding.route.id : 'no', r0 ? ('state=' + r0.state + ' at=' + r0.at + ' moveT=' + r0.moveT.toFixed(1)) : 'no-route', 'routes', T ? Object.keys(T.routes).join(',') : '-'); } catch (e) { console.log('[TRTEST] err', e && e.message); } };
      setTimeout(function () { try { if (tm[1] === 'hub') hubToLotus(); else if (tm[1] === 'boat') boatRide(true); else lotusToHub(); } catch (e) { console.log('[TRTEST] call err', e && e.message); } }, 3200);
      [5200, 9000, 14000, 19000].forEach(function (d) { setTimeout(function () { trLog('t' + d); }, d); });
    }
    // 独立机位表（?kdview=名字：直接用相机覆盖，不依赖玩家朝向；tpw=把玩家放到交互点附近）
    var CAMV = {
      k_circus: { c: [236, 24, 128, 326, 15, 40] },
      k_hotel: { c: [10, 7, -46, -40, 12, -100] },
      k_sun: { c: [120, 3, 20, 230, 56, 38] },
      k_park1: { c: [176, 16, 142, 268, 3, 44] },
      k_park2: { c: [300, 34, 148, 292, 0, 40] },
      k_ferris: { c: [212, 6, 122, 214, 16, 80] },
      k_hub_n: { c: [-1000, 13, 112, -1000, 5, 196] },
      k_hub_arr: { c: [-1000, 8, 247, -1000, 6, 205] },
      k_hub_e: { c: [-950, 12, 122, -912, 3, 205] },
      k_hub_w: { c: [-1060, 12, 130, -1075, 3, 205] },
      k_vac_k_air: { c: [-992, 44, 182, -1000, 6, 232] },
      k_aurora: { c: [50, 13, -362, 50, 9, -470] },
      k_coast: { c: [-60, 6, 302, 40, 2, 352] },
      k_hotspring: { c: [-290, 9, -372, -290, 6, -455] },
      k_green: { c: [-420, 9, 384, -420, 4, 312] },
      k_food: { c: [36, 26, 336, 40, 3, 440] },
      w_fang_ent: { w: [64, 5.6, -131, 64, 4.6, -162], tpw: [64, -149, 0] },
      w_fang_air: { w: [140, 72, -122, 30, 50, -200] },
      w_fang_side: { w: [112, 30, -150, 40, 45, -195] },
      w_sky: { w: [3090, 345, 3090, 3000, 330, 3000] }
    };
    var cmv = /[?&]kdview=([a-z0-9_]+)/i.exec(location.search || '');
    if (cmv && CAMV[cmv[1]]) {
      var cv2 = CAMV[cmv[1]];
      XF.engine.register(function () {
        var cam = XF.engine.camera;
        if (cv2.w) { cam.position.set(cv2.w[0], cv2.w[1], cv2.w[2]); cam.lookAt(cv2.w[3], cv2.w[4], cv2.w[5]); }
        else { cam.position.set(K.x + cv2.c[0], cv2.c[1], K.z + cv2.c[2]); cam.lookAt(K.x + cv2.c[3], cv2.c[4], K.z + cv2.c[5]); }
      });
      [2600, 4600, 6800].forEach(function (dd) {
        setTimeout(function () {
          try {
            var Pp = XF.player;
            if (cv2.tpw) {
              var gyW = (XF.world.city && XF.world.city.groundHeight) ? XF.world.city.groundHeight(cv2.tpw[0], cv2.tpw[1]) : 0.5;
              Pp.teleport(cv2.tpw[0], gyW + 0.25, cv2.tpw[1], cv2.tpw[2], true);
            } else if (!cv2.w) {
              Pp.teleport(K.x + cv2.c[3], gy(cv2.c[3], cv2.c[5]) + 0.2, K.z + cv2.c[5], 0, true);
            }
          } catch (e) {}
        }, dd);
      });
      return;
    }
    var m = /[?&]kdview=([a-z0-9_]+)/i.exec(location.search || '');
    if (!m || !VIEWS[m[1]]) return;
    var applyView = function () {
      try {
        var v = VIEWS[m[1]], P = XF.player;
        if (m[1] === 'pier') {
          // 方岛渔人码头：v[0]/v[1] 是方岛世界坐标，不叠加康岛原点
          var wy = (XF.world.city && XF.world.city.groundHeight) ? XF.world.city.groundHeight(v[0], v[1]) + 0.2 : 4.2;
          P.teleport(v[0], wy, v[1], v[2], true);
        } else if (WORLDVIEWS[m[1]]) {
          // 方岛世界坐标视角（如方岛站 vac_f）
          var wy2 = (XF.world.city && XF.world.city.groundHeight) ? XF.world.city.groundHeight(v[0], v[1]) + 0.25 : 2.0;
          P.teleport(v[0], wy2, v[1], v[2], true);
        } else {
          P.teleport(K.x + v[0], (v[3] !== null && v[3] !== undefined) ? v[3] : gy(v[0], v[1]) + 0.2, K.z + v[1], v[2], true);
        }
        P.yaw = v[2]; P.pitch = v[4] || 0.05;
      } catch (e) { console.warn('[KD play] debugView', e); }
    };
    // 多次重试，避免“世界还没建完就把玩家挪回出生点”的竞态
    [2600, 4600, 6600, 8600].forEach(function (d) { setTimeout(applyView, d); });
    if (/[?&]kdlog=1/.test(location.search || '')) setTimeout(function () {
      try {
        var P2 = XF.player, c = XF.engine.camera, d = new THREE.Vector3(); c.getWorldDirection(d);
        console.log('[KD play] view', m[1], 'pyaw', (+P2.yaw || 0).toFixed(2), 'plocal', (P2.pos ? (P2.pos.x - K.x).toFixed(1) : '?'), (P2.pos ? P2.pos.z - K.z : 0), 'localcam', (c.position.x - K.x).toFixed(1), c.position.y.toFixed(1), (c.position.z - K.z).toFixed(1), 'localdir', d.x.toFixed(2), d.y.toFixed(2), d.z.toFixed(2));
      } catch (e) {}
    }, 9200);
  }

  // ============================================================
  // 八、初始化（挂在 K.readyFns：K.init 内、mergeStatic 之前执行）
  // ============================================================
  function initPlay(root) {
    if (S.inited) return;
    S.inited = true;
    registerShopData();
    try { buildFerris(root); } catch (e) { console.error('[KD play] ferris', e); }
    try { buildCoaster(root); } catch (e) { console.error('[KD play] coaster', e); }
    try { buildCarousel(root); } catch (e) { console.error('[KD play] carousel', e); }
    try { buildCups(root); } catch (e) { console.error('[KD play] cups', e); }
    try { buildPirate(root); } catch (e) { console.error('[KD play] pirate', e); }
    try { buildDropRing(root); } catch (e) { console.error('[KD play] drop', e); }
    try { buildAuroraApron(root); } catch (e1) { console.error('[KD play] apron', e1); }
    try { buildCables(root); } catch (e2) { console.error('[KD play] cables', e2); }
    // ---- R25：果冻海之后的“把岛填满”系列 ----
    try { buildParkFill(root); } catch (e7) { console.error('[KD play] parkFill', e7); }
    try { buildWalkways(root); } catch (e8) { console.error('[KD play] walkways', e8); }
    try { buildHubPlus(root); } catch (e9) { console.error('[KD play] hubPlus', e9); }
    try { buildHubPlazaN(root); } catch (e14) { console.error('[KD play] plazaN', e14); }
    try { buildAuroraPlus(root); } catch (e10) { console.error('[KD play] auroraPlus', e10); }
    try { buildKangVacStation(root); } catch (e11) { console.error('[KD play] kangVac', e11); }
    try { buildFangdaoVacStation(); } catch (e12) { console.error('[KD play] fangVac', e12); }
    // 康岛站站台（可行走台面，与枢纽甲板齐平）
    if (K.walkDecks) K.walkDecks.push({ x0: -1048, x1: -952, z0: 215, z1: 246, y: 1.84 });
    // 金沙海滩站平台（可行走台面）
    if (K.walkDecks && K.parts.beachStation) K.walkDecks.push({ x0: 76, x1: 94, z0: 256, z1: 268, y: K.parts.beachStation.y + 0.02 });
    try { registerAllSpots(); } catch (e3) { console.error('[KD play] spots', e3); }
    try { buildFangdaoKiosk(); } catch (e4) { console.error('[KD play] kiosk', e4); }
    try { spawnPassers(); } catch (e5) { console.error('[KD play] passers', e5); }
    try { debugView(); } catch (e6) { console.warn('[KD play] view', e6); }
  }

  K.readyFns.push(function (root) { try { initPlay(root); } catch (e) { console.error('[KD play] init', e); } });

  XF.engine.register(function (dt, t) {
    try { if (S.inited) tickPlay(dt || 0.016, t || 0); } catch (e) { if (!XF.engine._kdPlayErr) { XF.engine._kdPlayErr = true; console.error('[KD play] tick', e); } }
  });

  // 对外接口（kangdao_int.js 的 3F 登车口 / 顶层登舱口 / 雪场缆车 调这三个）
  K.play = {
    gate: gate,
    startSkyWalk: skyWalkRide,
    startSki: skiRide,
    tunnel: tunnelRide,
    vac: vacRide,
    boat: boatRide,
    state: S,
    get riding() { return !!S.ride; },
    rides: { ferris: ferrisRide, coaster: coasterRide, drop: dropRide, carousel: carouselRide, cups: cupsRide, pirate: pirateRide, kart: kartRide, cruise: cruiseRide, zip: zipRide, skywalk: skyWalkRide, ski: skiRide }
  };
})();