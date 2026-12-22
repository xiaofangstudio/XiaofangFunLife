/* 小方趣生活 · 家庭成员与方方的自主生活日程（R47）
 * - 爸妈/姐姐/妹妹/方方父母/玲阅 不再全天候挤在小方身边或一直跟着小方：
 *   工作日各自上班/上学/买菜/吃午饭/散步，周末逛商场/去海滨/老街；偶尔在家，偶尔外出。
 * - 方方家（18 号）补上陈叔叔、周阿姨和玲阅的常驻生活，不再是一间空房子。
 * - 离控的方方（duo）按日程去学校/数码港/广场/海滨/回家，被电话叫来同行一段时间后也会自己回去生活。
 * - 仅在自由活动（非剧情演出/过场/序章）时接管；剧情需要他们出场时由 story_runner 自行布场，互不打架。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var FL = XF.world.familyLife = {};
  var _t = 0, _wasStory = false;
  function _rndJ() { return Math.random(); }

  var HOME = {
    mom: { x: -551.8, z: 995.3, y: 0.06, r: 0.55, ry: Math.PI },
    dad: { x: -562.4, z: 1001.6, y: 0.06, r: 0.55, ry: 0.6 },
    fangjia: { x: -568.5, z: 1006.5, y: 0.06, r: 0.45, ry: 1.2 },
    fangqi: { x: -563.2, z: 1005.4, y: 4.54, r: 1.0, ry: 0.6 },
    lingyue: { x: -491.6, z: 1003.2, y: 0.06, r: 0.55, ry: 0.3 },
    fangfang_dad: { x: -494.2, z: 1005.6, y: 0.06, r: 0.55, ry: Math.PI * 0.5 },
    fangfang_mom: { x: -488.8, z: 1001.2, y: 0.06, r: 0.55, ry: Math.PI }
  };
  // 栖霞生活圈以外的目的地（进店/吃饭/散步/逛商场/上学）
  var SPOTS = {
    store: { x: -899, z: 322, r: 2.4, name: '在便利店买东西' },
    biduofan: { x: -899, z: 334, r: 2.0, name: '在比多饭吃饭' },
    walkNear: { x: -528, z: 978, r: 3.0, name: '在社区里散步' },
    park: { x: 18, z: 1138, r: 4.0, name: '在海滨公园散步' },
    seaside: { x: 44, z: 1156, r: 3.2, name: '在海滨吹风' },
    oldstreet: { x: 30, z: 430, r: 3.0, name: '在方岛老街逛街' },
    mall: { x: -200, z: 238, r: 3.4, name: '在中心商场逛街' },
    plaza: { x: 0, z: -69, r: 2.8, name: '在中心广场散步' },
    digital: { x: 240, z: -185, r: 2.8, name: '在数码港逛店' },
    schoolGate: { x: 620, z: -598, r: 3.0, name: '在学校门口等' }
  };
  var QHOME = { x: -492, z: 983, r: 3.4, name: '在方方家门口' };

  function sp(id, name) { var s = SPOTS[id]; return { key: 'spot:' + id, where: 'spot', spot: id, x: s.x, z: s.z, r: s.r, text: name || s.name }; }
  function home(t) { return { key: 'home', where: 'home', text: t || '在家' }; }
  function away(t) { return { key: 'away', where: 'away', text: t || '出门了' }; }

  function weekday(id, h, par) {
    switch (id) {
      case 'dad':
        if (h < 7.5) return home('在家吃早饭');
        if (h < 18.5) return away('在能源站上班');
        if (h < 19.5) return home('下班回家了');
        if (h < 20.7) return sp(par % 2 ? 'walkNear' : 'oldstreet', par % 2 ? '在社区里散步' : '去老街逛逛');
        return home('在家');
      case 'mom':
        if (h < 7.6) return home('在家做早饭');
        if (h < 8.35) return sp('store', '在便利店买菜');
        if (h < 11.1) return home('在家收拾屋子');
        if (h < 14.4) return home('在家做午饭');
        if (h < 15.6) return sp(par % 2 ? 'walkNear' : 'store', par % 2 ? '在社区里和邻居聊天' : '出门买菜');
        if (h < 19.5) return home('在家做晚饭');
        if (h < 20.7) return sp(par % 2 ? 'park' : 'walkNear', par % 2 ? '饭后去海滨公园散步' : '饭后在社区散步');
        return home('在家');
      case 'fangjia':
        if (h < 7.4) return home('在家');
        if (h < 7.75) return sp('store', '在便利店买早饭');
        if (h < 12.0) return away('在实验室');
        if (h < 13.0) return sp('biduofan', '在比多饭吃午饭');
        if (h < 18.0) return away('在实验室');
        if (h < 19.2) return home('下班回家了');
        if (h < 20.7) return sp(par % 2 ? 'oldstreet' : 'mall', par % 2 ? '在老街逛店' : '去中心商场逛逛');
        return home('在家');
      case 'fangqi':
        if (h < 7.25) return home('在家');
        if (h < 15.4) return away('在学校上课');
        if (h < 16.0) return sp('schoolGate', '放学在校门口等家里人来接');
        if (h < 18.0) return home('在家写作业');
        if (h < 19.0) return sp('walkNear', '在家门口玩');
        return home('在家');
      case 'lingyue':
        if (h < 7.3) return home('在家');
        if (h < 7.65) return sp('store', '在便利店买早饭');
        if (h < 12.15) return away('在大学上课');
        if (h < 13.0) return sp('biduofan', '在比多饭吃午饭');
        if (h < 17.4) return away('在大学图书馆');
        if (h < 18.4) return sp('store', '顺路买菜');
        if (h < 19.7) return home('在家');
        if (h < 20.8) return sp(par % 2 ? 'plaza' : 'walkNear', par % 2 ? '在中心广场散步' : '在社区里散步');
        return home('在家');
      case 'fangfang_dad':
        if (h < 7.5) return home('在家吃早饭');
        if (h < 18.3) return away('在材料实验室上班');
        if (h < 19.4) return home('下班回家了');
        if (h < 20.6) return sp(par % 2 ? 'walkNear' : 'oldstreet', par % 2 ? '在社区里散步' : '去老街逛逛');
        return home('在家');
      case 'fangfang_mom':
        if (h < 7.7) return home('在家做早饭');
        if (h < 8.55) return home('在家收拾屋子');
        if (h < 9.15) return sp('store', '在便利店买菜');
        if (h < 14.4) return home('在家');
        if (h < 15.4) return sp('store', '出门买菜');
        if (h < 17.0) return home('在家烤方岛卷');
        if (h < 18.3) return sp('store', '买晚饭的菜');
        if (h < 19.4) return home('在家做晚饭');
        if (h < 20.6) return sp(par % 2 ? 'walkNear' : 'park', par % 2 ? '在社区里散步' : '饭后去海滨公园散步');
        return home('在家');
    }
    return home();
  }

  function weekend(id, h, par) {
    switch (id) {
      case 'dad':
        if (h < 8) return home('在家');
        if (h < 9) return sp('walkNear', '在社区里散步');
        if (h < 12) return home('在家');
        if (h < 13) return home('在家吃午饭');
        if (h < 16.5) return sp(par % 2 ? 'seaside' : 'park', par % 2 ? '全家去海滨' : '去海滨公园');
        if (h < 19) return home('在家');
        if (h < 20.5) return sp('oldstreet', '去老街逛逛');
        return home('在家');
      case 'mom':
        if (h < 8.5) return home('在家');
        if (h < 10) return sp('store', '去便利店买菜');
        if (h < 12) return home('在家');
        if (h < 13.5) return home('在家吃午饭');
        if (h < 16.5) return sp(par % 2 ? 'mall' : 'park', par % 2 ? '去中心商场逛街' : '全家去海滨');
        if (h < 18) return sp('store', '买菜准备晚饭');
        if (h < 19.5) return home('在家做晚饭');
        if (h < 20.6) return sp('walkNear', '饭后在社区散步');
        return home('在家');
      case 'fangjia':
        if (h < 9) return home('在家');
        if (h < 10.5) return sp('store', '在便利店买早饭');
        if (h < 14) return home('在家');
        if (h < 17) return sp(par % 2 ? 'mall' : 'seaside', par % 2 ? '在中心商场逛街' : '在海滨看书');
        if (h < 19) return home('在家');
        if (h < 21) return sp(par % 2 ? 'oldstreet' : 'plaza', par % 2 ? '在老街逛店' : '去中心广场');
        return home('在家');
      case 'fangqi':
        if (h < 8.5) return home('在家');
        if (h < 9.8) return sp('store', '跟妈妈去便利店');
        if (h < 13.5) return home('在家');
        if (h < 16.5) return sp(par % 2 ? 'park' : 'seaside', par % 2 ? '在海滨公园玩' : '全家去海滨');
        if (h < 18.5) return home('在家');
        if (h < 20) return sp(par % 2 ? 'walkNear' : 'park', par % 2 ? '在门口玩' : '晚上去海滨公园');
        return home('在家');
      case 'lingyue':
        if (h < 9) return home('在家');
        if (h < 10) return sp('store', '在便利店买早饭');
        if (h < 13) return home('在家');
        if (h < 17) return sp(par % 2 ? 'mall' : 'seaside', par % 2 ? '在中心商场逛街' : '在海滨散步');
        if (h < 18.5) return sp('store', '顺路买菜');
        if (h < 19.8) return home('在家');
        if (h < 21) return sp(par % 2 ? 'plaza' : 'oldstreet', par % 2 ? '在中心广场' : '在老街逛店');
        return home('在家');
      case 'fangfang_dad':
        if (h < 8.5) return home('在家');
        if (h < 10.5) return sp(par % 2 ? 'seaside' : 'walkNear', par % 2 ? '在海滨晨练' : '在社区里散步');
        if (h < 14.5) return home('在家');
        if (h < 17) return sp(par % 2 ? 'mall' : 'oldstreet', par % 2 ? '去中心商场逛逛' : '去老街逛店');
        if (h < 18.5) return home('在家');
        if (h < 20) return sp('oldstreet', '去老街吃晚饭');
        return home('在家');
      case 'fangfang_mom':
        if (h < 8.5) return home('在家');
        if (h < 10) return sp('store', '去便利店买菜');
        if (h < 12) return home('在家');
        if (h < 16.5) return sp(par % 2 ? 'park' : 'mall', par % 2 ? '全家去海滨公园' : '去中心商场逛街');
        if (h < 18) return sp('store', '买菜准备晚饭');
        if (h < 19.5) return home('在家做晚饭');
        if (h < 20.8) return sp('walkNear', '饭后在社区散步');
        return home('在家');
    }
    return home();
  }

  function schedFor(id, h, wd, par) {
    return (wd >= 1 && wd <= 5) ? weekday(id, h, par) : weekend(id, h, par);
  }

  // 方方（离控主角）的日程：上学/放学/找朋友/回家/晚上去广场
  function qSched(h, wd, par) {
    if (wd >= 1 && wd <= 5) {
      if (h < 7.3) return { key: 'qhome_m', where: 'home', x: QHOME.x, z: QHOME.z, r: QHOME.r, text: '在家门口' };
      if (h < 8.1) return { key: 'qschool_in', where: 'spot', x: 616, z: -590, r: 3.0, text: '去学校' };
      if (h < 15.2) return { key: 'qschool_hide', where: 'away', hide: true, x: 616, z: -590, r: 2, text: '在学校上课' };
      if (h < 15.9) return { key: 'qschool_out', where: 'spot', x: 620, z: -594, r: 3.4, text: '放学和同学出来' };
      if (h < 17.8) { var d = par % 2; return { key: 'qaft' + d, where: 'spot', x: d ? SPOTS.digital.x : SPOTS.plaza.x, z: d ? SPOTS.digital.z : SPOTS.plaza.z, r: 3.2, text: d ? '在数码港看零件' : '在中心广场玩' }; }
      if (h < 19.0) return { key: 'qhome_e', where: 'home', x: QHOME.x, z: QHOME.z, r: QHOME.r, text: '回家吃饭' };
      if (h < 20.8) { var e = par % 2; return { key: 'qeve' + e, where: 'spot', x: e ? SPOTS.seaside.x : SPOTS.digital.x, z: e ? SPOTS.seaside.z : SPOTS.digital.z, r: 3.2, text: e ? '晚上在海滨吹风' : '晚上去数码港逛店' }; }
      return { key: 'qhome_n', where: 'home', x: QHOME.x, z: QHOME.z, r: QHOME.r, text: '在家' };
    }
    if (h < 9) return { key: 'qhome_m', where: 'home', x: QHOME.x, z: QHOME.z, r: QHOME.r, text: '在家' };
    if (h < 11.5) return { key: 'qwen_digital', where: 'spot', x: SPOTS.digital.x, z: SPOTS.digital.z, r: 3.2, text: '在数码港逛店' };
    if (h < 13) return { key: 'qwennoon', where: 'spot', x: SPOTS.biduofan.x, z: SPOTS.biduofan.z, r: 2.5, text: '在比多饭吃饭' };
    if (h < 17) { var w = par % 2; return { key: 'qwe' + w, where: 'spot', x: w ? SPOTS.seaside.x : SPOTS.mall.x, z: w ? SPOTS.seaside.z : SPOTS.mall.z, r: 3.4, text: w ? '在海滨玩' : '在中心商场逛' }; }
    if (h < 18.8) return { key: 'qhome_e', where: 'home', x: QHOME.x, z: QHOME.z, r: QHOME.r, text: '回家吃饭' };
    if (h < 20.8) return { key: 'qeve_sea', where: 'spot', x: SPOTS.seaside.x, z: SPOTS.seaside.z, r: 3.2, text: '晚上在海滨吹风' };
    return { key: 'qhome_n', where: 'home', x: QHOME.x, z: QHOME.z, r: QHOME.r, text: '在家' };
  }

  function safeXZ(x, z, y) {
    var P = XF.player;
    if (!P || !P.solidAt || !P.supportHeight) return { x: x, z: z };
    var yy = y !== undefined ? y : P.supportHeight(x, z, 60);
    yy = yy === undefined ? 0.14 : yy;
    if (!P.solidAt(x, yy + 0.8, z)) return { x: x, z: z };
    for (var ring = 1; ring <= 9; ring++) {
      for (var a = 0; a < 8; a++) {
        var xx = x + Math.cos(a * 0.785) * ring, zz = z + Math.sin(a * 0.785) * ring;
        if (!P.solidAt(xx, yy + 0.8, zz)) return { x: xx, z: zz };
      }
    }
    return { x: x, z: z };
  }

  function applyMember(id, st, force) {
    var N = XF.actors && XF.actors.npc, rec = N && N.get(id);
    if (!rec) return;
    var prevWhere = rec._flWhere || '';
    var same = (rec._flKey === st.key) && !force;
    if (st.where === 'away') {
      if (!same || !rec.hidden) { rec._flHidden = true; N.setVisible(id, false); }
      rec._flKey = st.key; rec._flWhere = 'away'; rec._flSpot = null;
      return;
    }
    if (st.where === 'home') {
      var hm = HOME[id];
      if (!hm) return;
      if (id === 'fangqi') {
        // 方琪在家由 FQ 状态机接管（上下铺/客厅自己活动），这里只在“从外面回来”时送她回房
        if (!same || prevWhere !== 'home' || rec.hidden) {
          N.setVisible(id, true); rec._flHidden = false;
          var hq = safeXZ(hm.x, hm.z, hm.y);
          N.place(id, hq.x, hq.z, hm.ry, hm.y); rec.wanderR = hm.r;
        }
        rec._flKey = st.key; rec._flWhere = 'home'; rec._flSpot = null;
        return;
      }
      if (!same || prevWhere !== 'home' || rec.hidden) {
        N.setVisible(id, true); rec._flHidden = false;
        var hp = safeXZ(hm.x, hm.z, hm.y);
        N.place(id, hp.x, hp.z, hm.ry, hm.y);
        rec.wanderR = hm.r; rec.manual = false;
      }
      rec._flKey = st.key; rec._flWhere = 'home'; rec._flSpot = null;
      return;
    }
    // spot：在便利店/比多饭/海滨/商场/老街/学校门口做自己的事
    var s = SPOTS[st.spot] || st;
    var first = !same || prevWhere !== 'spot' || rec._flSpot !== st.spot || rec.hidden;
    N.setVisible(id, true); rec._flHidden = false;
    if (first) {
      // 每个角色按名字错开 0.4–1.6m，避免几个人同时进店/吃饭时叠在同一个坐标点上
      var hsh = 0; for (var ci = 0; ci < id.length; ci++) hsh = (hsh * 33 + id.charCodeAt(ci)) % 997;
      var jx = ((hsh % 13) - 6) * 0.22 + (_rndJ() - 0.5) * 0.8, jz = (((hsh / 13) | 0) % 11 - 5) * 0.22 + (_rndJ() - 0.5) * 0.8;
      var p = safeXZ(s.x + jx, s.z + jz);
      N.place(id, p.x, p.z, (id.length * 1.7 + s.x * 0.01) % 6.28);
      rec.wanderR = s.r || 2.5; rec.manual = false;
    }
    rec._flKey = st.key; rec._flWhere = 'spot'; rec._flSpot = st.spot;
  }

  function applyQ(qs) {
    var duo = XF.duo;
    if (!duo || !duo.other || duo.activeId !== 'fang') return;
    var b = duo.other();
    if (!b || !b.actor) return;
    if (b.mode !== 'wander') return;
    if (b._sched && b._sched.key === qs.key) {
      b._sched.hide = !!qs.hide; b._sched.anchorX = qs.x; b._sched.anchorZ = qs.z; b._sched.radius = qs.r;
    } else {
      b._sched = { key: qs.key, anchorX: qs.x, anchorZ: qs.z, radius: qs.r, hide: !!qs.hide, where: qs.where, spot: qs.spot || '' };
      b.moving = false; b._schedWalking = false; b.waitT = 0.5;
      if (qs.hide) { b.speed = 0; } else { b.actor.group.visible = true; }
    }
    b.stateText = qs.text;
  }

  FL.spots = SPOTS;
  FL.home = HOME;

  FL.tick = function (dt) {
    var ST = XF.ui && XF.ui.story, G = XF.game, N = XF.actors && XF.actors.npc;
    if (!N || !XF.clock) return;
    if (G && G.prologue && G.prologue.active) return; // 序章站台演出期间不接管
    if (ST && (ST.openingActive || ST.busy || ST.replay || (ST.active && !ST.freeRoam))) { _wasStory = true; return; }
    _t += dt;
    if (_t < 0.5) return;
    _t = 0;
    var force = _wasStory; _wasStory = false;
    var C = XF.clock, h = C.minutes / 60, wd = C.weekdayIdx();
    var par = (C.day + wd) % 2;
    var ids = ['dad', 'mom', 'fangjia', 'fangqi', 'lingyue', 'fangfang_dad', 'fangfang_mom'];
    var fqHome = false;
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], st = schedFor(id, h, wd, par);
      if (id === 'fangqi' && st.where === 'home') fqHome = true;
      applyMember(id, st, force);
    }
    // 方琪不在家时，暂停 FQ 的“上下铺/客厅”自主状态机，避免把外出的方琪拽回小方家
    if (G) G._fqHold = !fqHome;
    applyQ(qSched(h, wd, par));
  };
})();