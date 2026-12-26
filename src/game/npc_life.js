/* 小方趣生活 · R56 路人生活日程与分时人流
 * 让街头路人不是全天乱逛：学生只在上下学时段出现在学院门口，医生/病人按门诊时间到医院，
 * 警察/消防按班次在岗，商场客流按工作日/周末和早晚变化，餐馆只在饭点聚人，
 * 图书馆/青少年创新中心/生态互动馆/农业中心只在开放时段有人。
 * 只接管 boot.js 用 randomPasser 生成的 passerN（0..67 与 900..904），不碰剧情角色与家人作息。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var L = { _t: 0.8, ready: false };
  XF.npcLife = L;

  var MALL = [[-206, 237], [-186, 237], [-224, 231], [-170, 233], [-200, 246], [-238, 243], [-160, 245], [-205, 221]];
  var SCHOOL = [[614, -589], [596, -584], [634, -586], [604, -576], [646, -580], [586, -572]];
  var HOSP = [[600, -532], [702, -534], [612, -546], [690, -548], [575, -542], [726, -530], [620, -506], [662, -504], [634, -536], [668, -533]];
  var HOSP_LOBBY = [[628, -560], [638, -558], [664, -560], [674, -557], [650, -562]];
  var POLICE = [[-368, 126], [-296, 120], [-330, 145], [-362, 108], [-300, 148]];
  var FIRE = [[-162, 554], [-108, 554], [-210, 560], [-88, 558], [-148, 556]];
  var BIDUO = [[-893, 331], [-905, 335], [-888, 339], [-900, 326]];
  var SEAFOOD = [[372, 1150], [388, 1152], [380, 1142], [370, 1144]];
  var LIB = [[410, -60], [420, -60], [432, -60]];
  var YOUTH = [[380, -331], [396, -331], [386, -326]];
  var ECO = [[1042, 472], [1062, 472], [1052, 480]];
  var AGRI = [[-878, -400], [-864, -400]];
  var DIGITAL = [[238, -126], [240, -140], [256, -150]];
  var BOOK = [[-252, -172], [-244, -176]];
  var CONV = [[-896, 338], [-902, 344]];
  var PARK = [[-770, 494], [-826, 516], [-752, 556], [-748, 486]];
  // 方岛之眼观景广场（广州塔式人流：游客、拍照、拎手信，白天与傍晚都有人）
  var EYE = [[133, 290], [167, 290], [126, 272], [174, 272], [132, 280], [168, 280], [127, 240], [173, 240], [138, 296], [162, 296], [150, 286], [121, 258], [179, 258], [145, 228], [155, 228]];

  // 角色分配：按 passer 编号固定，不随帧变化
  var ROLE = {};
  function setRole(ids, role, slots) {
    ids.forEach(function (id, k) { ROLE[id] = { role: role, slots: slots || [], k: k }; });
  }
  setRole([21, 22, 3, 14, 33, 44], 'student', SCHOOL);
  setRole([48, 49, 50, 51, 52, 53, 54, 55, 56, 57], 'hospital', HOSP);
  setRole([900, 901, 902, 903, 904], 'hospital_lobby', HOSP_LOBBY);
  setRole([58, 59, 60, 61, 62], 'police', POLICE);
  setRole([63, 64, 65, 66, 67], 'fire', FIRE);
  setRole([7, 29, 6, 34, 40, 43, 46, 13], 'mall', MALL);
  setRole([1, 10, 17, 36, 47], 'biduo', BIDUO);
  setRole([18, 19, 20], 'seafood', SEAFOOD);
  setRole([0, 5], 'library', LIB);
  setRole([25, 27], 'youth', YOUTH);
  setRole([37, 41], 'ecohall', ECO);
  setRole([39, 45], 'agri', AGRI);
  setRole([8, 9], 'digital', DIGITAL);
  setRole([2, 16], 'bookstore', BOOK);
  setRole([12, 42], 'convenience', CONV);
  setRole([13, 15, 30, 31, 32, 38, 41].filter(function (v) { return !ROLE[v]; }), 'park', PARK);
  setRole([4, 11, 23, 24, 26, 28, 35], 'eye', EYE);

  // R101：把角色表原样暴露出去，fang.js 创建 passer 时按角色换制服（警员/消防）
  L.ROLE = ROLE;

  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }
  function inSpan(h, a, b) { return h >= a && h < b; }

  // 每种角色在 (weekday, hour) 下应该出现几个人；0 = 全部不出现
  function quota(role, h, wd) {
    var weekend = (wd === 0 || wd === 6);
    switch (role) {
      case 'student':
        if (weekend) return 0;
        return (inSpan(h, 7.3, 8.2) || inSpan(h, 11.6, 12.4) || inSpan(h, 16.8, 17.8)) ? 6 : (inSpan(h, 8.2, 11.5) || inSpan(h, 12.5, 16.7) ? 0 : 0);
      case 'hospital':
        if (inSpan(h, 7.5, 11.8)) return 8;
        if (inSpan(h, 11.8, 13.5)) return 5;
        if (inSpan(h, 13.5, 17.5)) return 8;
        if (inSpan(h, 17.5, 20.5)) return 4;
        if (inSpan(h, 20.5, 7.5)) return 1; // 夜间急诊值守/挂号
        return 2;
      case 'hospital_lobby':
        if (inSpan(h, 7.5, 17.5)) return 5;
        if (inSpan(h, 17.5, 21)) return 3;
        return 1;
      case 'police':
        if (inSpan(h, 8, 18)) return 4;
        if (inSpan(h, 18, 22)) return 2;
        return 1;
      case 'fire':
        if (inSpan(h, 7, 19)) return 5;
        if (inSpan(h, 19, 22)) return 2;
        return 1;
      case 'mall':
        if (h < 10 || h >= 22) return 0;
        if (weekend) return inSpan(h, 10, 21) ? 8 : 4;
        if (inSpan(h, 17, 21)) return 6;
        if (inSpan(h, 10, 17)) return 3;
        return 2;
      case 'biduo':
        if (inSpan(h, 6.8, 9.2) || inSpan(h, 11.3, 13.6) || inSpan(h, 17.3, 20.6)) return weekend ? 5 : 4;
        return 0;
      case 'seafood':
        if (inSpan(h, 11.3, 13.6) || inSpan(h, 17.3, 21.2)) return weekend ? 4 : 3;
        return 0;
      case 'library':
        if (h >= 9 && h < 21) return weekend ? 3 : 2;
        return 0;
      case 'youth':
        if (weekend) return inSpan(h, 9.5, 17) ? 3 : 0;
        return inSpan(h, 13.5, 17) ? 2 : (inSpan(h, 9, 11.5) ? 1 : 0);
      case 'ecohall':
        if (weekend) return inSpan(h, 9.5, 19) ? 3 : 0;
        return inSpan(h, 15, 19.5) ? 2 : (inSpan(h, 10, 15) ? 1 : 0);
      case 'agri':
        if (wd === 0) return 0;
        if (inSpan(h, 8, 17)) return 2;
        if (wd === 6 && inSpan(h, 9, 15)) return 1;
        return 0;
      case 'digital':
        if (weekend) return inSpan(h, 10.5, 22) ? 2 : 0;
        return inSpan(h, 10, 21) ? 2 : 0;
      case 'bookstore':
        return inSpan(h, 9, 21) ? 2 : 0;
      case 'convenience':
        return inSpan(h, 7, 23) ? 2 : 0;
      case 'park':
        if (inSpan(h, 6, 8.5)) return 4;
        if (inSpan(h, 8.5, 17)) return 3;
        if (inSpan(h, 17, 21.5)) return 5;
        return 0;
      case 'eye':
        if (inSpan(h, 8.5, 21.5)) return weekend ? 7 : 5;
        if (inSpan(h, 21.5, 22.8)) return 3;
        if (inSpan(h, 7, 8.5)) return 2;
        return 0;
      default: return 0;
    }
  }

  // R59：角色行为与随身道具（书/购物袋/餐碗/公文包/书包/相机/气球），并让路人沿街走到店门口再开始活动
  var ACT = {
    student: { prop: 'backpack', face: 0, speed: 1.9 },
    hospital: { prop: 'chart', face: 0, speed: 1.6 },
    hospital_lobby: { prop: 'chart', face: 0, speed: 1.4 },
    police: { prop: 'hat', face: 0, speed: 1.4 },
    fire: { prop: 'gear', face: 0, speed: 1.4 },
    mall: { prop: 'bags', face: Math.PI, speed: 1.7, shop: true },
    biduo: { prop: 'bowl', face: Math.PI, speed: 1.6, eat: true },
    seafood: { prop: 'bowl', face: Math.PI, speed: 1.6, eat: true },
    library: { prop: 'book', face: 0, speed: 1.5 },
    youth: { prop: 'clipboard', face: 0, speed: 1.6 },
    ecohall: { prop: 'camera', face: 0, speed: 1.6 },
    agri: { prop: 'crate', face: 0, speed: 1.4 },
    digital: { prop: 'phone', face: 0, speed: 1.5 },
    bookstore: { prop: 'book', face: 0, speed: 1.5 },
    convenience: { prop: 'bags', face: 0, speed: 1.6 },
    park: { prop: 'balloon', face: 0, speed: 1.4, family: true },
    eye: { prop: 'camera', face: 0, speed: 1.3 }
  };
  function mat(c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.65 : r, metalness: m || 0 }); }
  function mkProp(kind, seed) {
    var g = new THREE.Group();
    function bx(w, h, d, x, y, z, mm) { var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mm); o.position.set(x, y, z); g.add(o); return o; }
    function cy(r1, r2, h, x, y, z, mm) { var o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 10), mm); o.position.set(x, y, z); g.add(o); return o; }
    if (kind === 'backpack') { bx(0.34, 0.42, 0.18, 0, 1.0, -0.23, mat([0x3f7fb8, 0xd86a5a, 0x5f9e6a][seed % 3])); bx(0.22, 0.14, 0.06, 0, 0.88, -0.34, mat(0xf2e6c8)); }
    else if (kind === 'bags') { bx(0.32, 0.36, 0.14, 0.36, 0.72, 0.08, mat([0xef8a5a, 0x4a9ac8, 0xe8c24a, 0xdb6a7a][seed % 4])); bx(0.28, 0.3, 0.12, -0.38, 0.68, 0.06, mat([0xf2ede0, 0x8fc48a, 0x9a7fd0][seed % 3])); bx(0.04, 0.2, 0.04, 0.32, 0.98, 0.08, mat(0xeae2d0)); bx(0.04, 0.2, 0.04, 0.4, 0.98, 0.08, mat(0xeae2d0)); }
    else if (kind === 'bowl') { cy(0.17, 0.11, 0.13, 0.34, 0.96, 0.2, mat(0xf4f2ea, 0.35)); cy(0.13, 0.13, 0.03, 0.34, 1.02, 0.2, mat([0xd86a3a, 0x8fb84a, 0xe8c050][seed % 3])); bx(0.5, 0.025, 0.025, 0.3, 1.08, 0.08, mat(0x8a5a36)); bx(0.025, 0.025, 0.32, 0.54, 1.03, 0.26, mat(0x8a5a36)); }
    else if (kind === 'book') { var b = bx(0.05, 0.3, 0.22, 0.34, 1.02, 0.18, mat([0x3f78b0, 0xc85a4a, 0x4a9a7a][seed % 3])); b.rotation.z = -0.18; bx(0.04, 0.26, 0.18, -0.34, 1.0, 0.16, mat(0xf2ede0)); }
    else if (kind === 'chart') { bx(0.34, 0.24, 0.03, 0.3, 1.0, 0.18, mat(0xf4f2e8)); bx(0.26, 0.04, 0.035, 0.3, 1.04, 0.185, mat(0x5a8fb8)); bx(0.02, 0.22, 0.02, 0.3, 0.88, 0.18, mat(0x8a9096)); }
    else if (kind === 'hat') { cy(0.24, 0.3, 0.1, 0, 1.62, 0, mat(0x1f3f66)); bx(0.26, 0.05, 0.05, 0, 1.56, 0.25, mat(0xe8c040)); }
    else if (kind === 'gear') { bx(0.44, 0.34, 0.2, 0, 1.05, -0.24, mat(0xd9a23a)); bx(0.2, 0.18, 0.05, 0, 1.2, -0.34, mat(0xf4f2e8)); }
    else if (kind === 'camera') { bx(0.28, 0.2, 0.14, 0.28, 1.22, 0.24, mat(0x2c3a44)); cy(0.07, 0.07, 0.08, 0.28, 1.22, 0.33, mat(0x7fc4dd)); cy(0.11, 0.12, 0.08, 0.28, 1.22, 0.39, mat(0x1e2a32)); }
    else if (kind === 'crate') { bx(0.46, 0.3, 0.34, 0, 0.84, 0.3, mat(0xc89a62)); for (var i = 0; i < 3; i++) bx(0.08, 0.12, 0.08, -0.13 + i * 0.13, 1.04, 0.3, mat([0xe8c050, 0x7fb85a, 0xd86a4a][i])); }
    else if (kind === 'clipboard') { bx(0.3, 0.22, 0.03, 0.3, 1.02, 0.18, mat(0xc89a62)); bx(0.24, 0.16, 0.035, 0.3, 1.02, 0.185, mat(0xf4f2e8)); }
    else if (kind === 'phone') { bx(0.12, 0.2, 0.03, 0.26, 1.28, 0.28, mat(0x22323e)); bx(0.09, 0.16, 0.035, 0.26, 1.28, 0.285, mat(0x7fd4ff)); }
    else if (kind === 'balloon') { cy(0.02, 0.02, 0.7, 0.34, 1.45, 0.12, mat(0xe8e8e8)); var s = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 9), mat([0xff7a8a, 0xffd24a, 0x6fc4ff][seed % 3])); s.position.set(0.34, 1.9, 0.12); g.add(s); }
    return g;
  }
  function clearProp(rec) { if (rec._lifeProp) { try { rec.group.remove(rec._lifeProp); } catch (e) {} rec._lifeProp = null; } }
  function attachProp(rec, kind, seed) {
    if (!rec || !rec.group || !THREE) return;
    clearProp(rec);
    rec._lifeProp = mkProp(kind, seed);
    rec.group.add(rec._lifeProp);
  }
  function beginLife(id, rec, rr, sp, order) {
    var N = XF.actors && XF.actors.npc, A = ACT[rr.role] || {};
    // 先放到店/广场南侧 12~22m 的人行道，再走到目标点：被看见时是“走过来”的，不是原地刷新
    var dx = (order % 3 - 1) * 1.35;
    // 家庭/朋友结伴：公园与商场按 2 人一组轻微错位；带孩子的家长牵气球
    if (A.family) dx = (order % 2 === 0 ? -0.75 : 0.75);
    else if (rr.role === 'mall' || rr.role === 'park') dx = (order % 2 === 0 ? -0.9 : 0.9) + (order % 3 - 1) * 0.2;
    var tx = sp[0] + dx, tz = sp[1];
    var sx = tx + ((order % 2) ? 1.5 : -1.5), sz = tz + 14 + (order % 4) * 2;
    N.place(id, sx, sz, Math.atan2(tx - sx, tz - sz), 0.07);
    if (!rec.group.visible) N.setVisible(id, true);
    if (N.walkTo) N.walkTo(id, tx, tz, (A.face || 0) + (order % 2 ? 0.25 : -0.25), undefined, A.speed || 1.6);
    rec.wanderR = (A.eat || A.shop) ? 0.35 : 0.9;
    attachProp(rec, A.prop, order);
    rec._lifeKey = 'life:' + rr.role + ':' + order;
    rec._lifeAct = A;
  }
  // 吃饭/选购/阅读活动动画：手持道具轻微起伏，位置在店门口外摆区/入口一带
  L.animate = function (rec, t) {
    var A = rec._lifeAct; if (!A || !rec._lifeProp) return;
    var p = rec._lifeProp;
    if (A.eat) { p.position.y = 0.03 + Math.sin(t * 3.2 + rec.x) * 0.035; p.rotation.x = Math.sin(t * 1.6) * 0.06; }
    else if (A.shop) { p.rotation.z = Math.sin(t * 2.1 + rec.z) * 0.05; p.position.y = Math.abs(Math.sin(t * 2.6)) * 0.03; }
    else if (A.prop === 'book' || A.prop === 'phone') { p.rotation.x = Math.sin(t * 0.8 + rec.x) * 0.03; }
  };
  function place(rec, id, x, z, y) {
    var N = XF.actors && XF.actors.npc;
    if (!N || !N.place) return;
    N.place(id, x, z, rec.ry || 0, y);
    rec.wanderR = 2.4;
  }

  L.tick = function () {
    var N = XF.actors && XF.actors.npc;
    var C = XF.clock;
    if (!N || !N.list || !C) return;
    var S = XF.ui && XF.ui.story;
    if (S && (S.active || S.openingActive) && !S.freeRoam) return;
    var G = XF.game;
    if (G && G.prologue && G.prologue.active) return;
    var wd = C.weekdayIdx ? C.weekdayIdx() : 1;
    var h = num(C.minutes, 720) / 60;
    Object.keys(ROLE).forEach(function (sid) {
      var id = 'passer' + sid, rec = N.get(id), rr = ROLE[sid];
      if (!rec) return;
      var q = quota(rr.role, h, wd);
      var order = rr.k;
      // 该角色下的第 k 个人：k < quota 才出现，超出的人回到自己的 slot 或隐藏
      if (order < q) {
        var sp = rr.slots[order % rr.slots.length];
        var key = 'life:' + rr.role + ':' + order;
        if (rec._lifeKey !== key) beginLife(id, rec, rr, sp, order);
        else if (!rec.group.visible) N.setVisible(id, true);
      } else {
        if (rec._lifeKey !== 'hide') { rec._lifeKey = 'hide'; clearProp(rec); rec.wanderR = 0; if (rec.group.visible) N.setVisible(id, false); }
      }
    });
  };
  L.update = function (dt) {
    L._t -= dt;
    if (L._t > 0) return;
    L._t = 2.0;
    var m = XF.game && XF.game.mode;
    if (m !== 'play' && m !== 'explore') return;
    L.tick();
  };
  // 时间快进/时间轮盘拨动后立即重排
  L._animT = 0; L._phase = 0;
  if (XF.engine && XF.engine.register) XF.engine.register(function (dt) {
    L.update(dt || 0.016);
    L._animT += dt || 0.016; L._phase += dt || 0.016;
    var N = XF.actors && XF.actors.npc;
    if (N && N.list && L._animT > 0.08) {
      L._animT = 0; var P = XF.player, px = P ? P.x : 0, pz = P ? P.z : 0;
      Object.keys(ROLE).forEach(function (sid) {
        var rec = N.get('passer' + sid);
        if (rec && rec.group.visible && rec._lifeProp && Math.abs(rec.x - px) < 45 && Math.abs(rec.z - pz) < 45) L.animate(rec, L._phase);
      });
    }
  });
})();