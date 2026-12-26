/* 小方趣生活 · R23 海边赶海玩法（E04 独占）
 * 玩法：退潮窗口在潮间带生成发光赶海点；靠近按 E 触发 3 段节奏 QTE，命中 2 段即成功，
 * 按稀有度概率表拾海货进桶（容量 12）；到卖货点逐件结算入账。HUD 显示潮位/倒计时/桶内件数/累计价值。
 * 自挂号：engine.register 每帧推进；仅 game.mode 为 play/explore、城市 ready 且非过场/对话时更新。
 * 只读共享文件：beach.js / items.js / terrain.js / locations.js；本文件为唯一可写。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  // boot.js 在本文件之后才创建 XF.game：这里用延迟代理，避免加载期 undefined（R23 主控修）
  var P = XF.player, E = XF.engine, C = XF.clock, UI = XF.ui;
  function _GM() { return window.XF.game || {}; }
  var G = {
    get mode() { return _GM().mode; },
    registerInteractable: function (o) { return _GM().registerInteractable ? _GM().registerInteractable(o) : o; },
    removeInteractable: function (id) { _GM().removeInteractable && _GM().removeInteractable(id); },
    addMoney: function (n, note) { return _GM().addMoney ? _GM().addMoney(n, note) : 0; },
    setFlag: function (k, v) { if (_GM().setFlag) _GM().setFlag(k, v); }
  };
  var HUD = UI && UI.hud;

  // ===================== 海货表（复用 items.js 已有 id；单价 6~65，区间内） =====================
  var SEA = {
    clam:    { name: '花蛤',     price: 6,  rarity: '普通' },
    crab:    { name: '小螃蟹',   price: 8,  rarity: '普通' },
    mussel:  { name: '海虹',     price: 7,  rarity: '普通' },
    oyster:  { name: '牡蛎',     price: 14, rarity: '普通' },
    whelk:   { name: '海螺',     price: 15, rarity: '稀有' },
    shell:   { name: '漂亮贝壳', price: 18, rarity: '稀有' },
    abalone: { name: '鲍鱼',     price: 46, rarity: '史诗' },
    seahorse:{ name: '海马',     price: 65, rarity: '史诗' }
  };
  // 各赶海点类型的概率表（权值，和必须为 1）
  var TABLES = {
    sand_hole:  { clam: 0.45, mussel: 0.25, whelk: 0.15, shell: 0.15 },
    crab_rock: { crab: 0.40, oyster: 0.25, mussel: 0.15, abalone: 0.10, whelk: 0.10 },
    tide_pool: { shell: 0.25, whelk: 0.20, crab: 0.20, oyster: 0.15, abalone: 0.10, seahorse: 0.10 }
  };
  var KIND_CYCLE = ['sand_hole', 'crab_rock', 'tide_pool'];
  var RARITY_COLOR = { '普通': 0x6fb7c9, '稀有': 0x2f8ac9, '史诗': 0x9a6ad9, '传说': 0xd99a2f };

  // ===================== 赶海片区（坐标来自 locations.js 的 east_beach / qixia_beach） =====================
  // 散射矩形：必须落在干沙到浅水之间，避开跨海大桥桥墩走廊与道路带。
  var ZONES = [
    {
      id: 'east', name: '东滩',
      cx: 1400, cz: 150,
      minX: 1350, maxX: 1690, minZ: -170, maxZ: 600,
      perZone: 12,
      exclude: function (x, z) { return z > 210 && z < 292; } // 跨海大桥桥墩走廊
    },
    {
      id: 'qixia', name: '栖霞海岸',
      cx: -640, cz: 1225,
      minX: -1000, maxX: -270, minZ: 1170, maxZ: 1300,
      perZone: 12,
      exclude: null
    }
  ];

  // ===================== 运行状态 =====================
  var initDone = false;
  var markers = [];          // 当前潮次的赶海点
  var startIt = null, sellIt = null;
  var hudEl = null;
  var qte = null;            // 进行中的 QTE
  var signMesh = null;

  var PERIOD_MIN = 6;         // 完整潮次 6 游戏分钟：退潮 3 分 / 涨潮 3 分

  function state() {
    var st = (XF.game.state.beachcomb = XF.game.state.beachcomb || {});
    st.totalCaught = st.totalCaught || 0;
    st.totalEarned = st.totalEarned || 0;
    st.bestCatch = st.bestCatch || null;
    st_sessionKeep(st);
    return st;
  }
  function st_sessionKeep(st) { if (!Array.isArray(st.session)) st.session = []; }

  function hAt(x, z) {
    var T = XF.world && XF.world.terrain;
    return T && T.heightAt ? T.heightAt(x, z) : 0;
  }
  function toast(msg) { if (HUD && HUD.toast) HUD.toast(msg); }
  function tip(txt, ms) { if (HUD && HUD.tip) HUD.tip(txt, ms || 4200); }

  // -------------------- 潮位 --------------------
  function tidePhase() { var m = (C && C.minutes) || 0; return ((m % PERIOD_MIN) + PERIOD_MIN) % PERIOD_MIN / PERIOD_MIN; }
  function isLowTide() { return tidePhase() < 0.5; }
  function tideCountdownSec() {
    var ph = tidePhase();
    var flip = ph < 0.5 ? 0.5 : 1.0;
    return Math.max(0, (flip - ph) * PERIOD_MIN * 60);
  }
  function fmtSec(sec) {
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return (m < 10 ? '0' + m : '' + m) + ':' + (s < 10 ? '0' + s : '' + s);
  }

  // -------------------- 赶海点生成 / 清理 --------------------
  function inRoad(x, z) {
    var rs = XF.data && XF.data.roads;
    if (!rs) return false;
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i];
      if (r.dir === 'ew') { if (Math.abs(z - r.pos) < r.hw + 1.5) return true; }
      else { if (Math.abs(x - r.pos) < r.hw + 1.5) return true; }
    }
    return false;
  }

  function scatterPoint(zone) {
    for (var a = 0; a < 40; a++) {
      var x = zone.minX + Math.random() * (zone.maxX - zone.minX);
      var z = zone.minZ + Math.random() * (zone.maxZ - zone.minZ);
      if (zone.exclude && zone.exclude(x, z)) continue;
      if (inRoad(x, z)) continue;               // 不压道路带
      var h = hAt(x, z);
      if (h > 0.05 || h < -0.7) continue;       // 只落干沙到浅水
      return { x: x, y: h, z: z };
    }
    return null;
  }

  function makeMarkerMesh(m) {
    if (!window.THREE || !E || !E.scene) return null;
    var grp = new THREE.Group();
    grp.position.set(m.x, m.y, m.z);
    var disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.06, 12),
      new THREE.MeshBasicMaterial({ color: RARITY_COLOR[m.rarity] || 0x6fb7c9 })
    );
    disc.position.y = 0.03; grp.add(disc);
    var pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8),
      new THREE.MeshBasicMaterial({ color: 0x2a4a5a })
    );
    pole.position.y = 0.35; grp.add(pole);
    E.scene.add(grp);
    return grp;
  }

  function spawnZone(zone) {
    var existing = markers.filter(function (m) { return m.zoneId === zone.id; });
    var want = zone.perZone;
    var k = 0;
    while (existing.length < want && k < 40) {
      k++;
      var p = scatterPoint(zone);
      if (!p) break;
      var kind = KIND_CYCLE[(existing.length) % KIND_CYCLE.length];
      var marker = {
        zoneId: zone.id, kind: kind,
        x: p.x, y: p.y, z: p.z,
        rarity: '普通', mesh: null, it: null
      };
      marker.mesh = makeMarkerMesh(marker);
      marker.it = G.registerInteractable({
        id: 'r23_bc_marker_' + zone.id + '_' + existing.length,
        getPos: function () { return { x: marker.x, y: marker.y + 0.4, z: marker.z }; },
        r: 2.6, label: '赶海点', enabled: true,
        action: function () { openQte(marker); }
      });
      markers.push(marker);
      existing.push(marker);
    }
  }

  function clearMarkers() {
    markers.forEach(function (m) {
      if (m.it) G.removeInteractable(m.it.id);
      if (m.mesh && E && E.scene) { try { E.scene.remove(m.mesh); } catch (e) { } }
    });
    markers = [];
  }

  function zoneAt(x, z) {
    for (var i = 0; i < ZONES.length; i++) {
      var zn = ZONES[i];
      if (x >= zn.minX - 8 && x <= zn.maxX + 8 && z >= zn.minZ - 8 && z <= zn.maxZ + 8) return zn;
    }
    return null;
  }

  // -------------------- QTE（3 段节奏条；命中 ≥2 成功） --------------------
  function openQte(marker) {
    if (qte) return;
    qte = {
      marker: marker, round: 0, hits: 0,
      p: 0, dir: 1, sweepT: 0, done: false,
      roundDone: [false, false, false]
    };
    ensureHud();
  }

  function judgeQte() {
    if (!qte || qte.done) return;
    var inBand = qte.p >= 0.35 && qte.p <= 0.65;
    qte.roundDone[qte.round] = true;
    if (inBand) qte.hits++;
    qte.round++;
    if (qte.round >= 3) finishQte();
  }

  function finishQte() {
    if (!qte) return;
    var marker = qte.marker;
    var success = qte.hits >= 2;
    if (success) {
      var id = roll(marker.kind);
      var it = SEA[id];
      var st = state();
      if (st.session.length >= 12) {
        toast('桶满了，先去卖货点卖掉海货');
      } else {
        st.session.push({ id: id, name: it.name, price: it.price, rarity: it.rarity });
        st.totalCaught++;
        var best = st.bestCatch;
        if (!best || it.price > best.price) st.bestCatch = { id: id, name: it.name, price: it.price, rarity: it.rarity };
        toast(it.rarity + ' · ' + it.name + '  +¥' + it.price);
      }
    } else {
      toast(Math.random() < 0.5 ? '跑掉了，这里空了' : '只摸到一手沙，什么都没留下');
    }
    // 本潮次不再生成该点
    if (marker.it) G.removeInteractable(marker.it.id);
    if (marker.mesh && E && E.scene) { try { E.scene.remove(marker.mesh); } catch (e) { } }
    markers = markers.filter(function (m) { return m !== marker; });
    qte = null;
  }

  function roll(kind) {
    var t = TABLES[kind] || TABLES.sand_hole;
    var sum = 0, k;
    for (k in t) sum += t[k];
    var r = Math.random() * sum;
    for (k in t) { r -= t[k]; if (r <= 0) return k; }
    for (k in t) return k;
    return 'clam';
  }

  function onKey(e) {
    if (!qte) return;
    if (e.code === 'KeyE') { e.preventDefault(); judgeQte(); }
  }

  // -------------------- 卖货结算 --------------------
  function sellAll() {
    var st = state();
    if (!st.session.length) { toast('桶里还没有海货'); return; }
    var n = 0, sum = 0;
    st.session.forEach(function (it) {
      G.addMoney(it.price, '赶海回收 · ' + it.name);
      n++; sum += it.price;
    });
    st.totalEarned += sum;
    st.session = [];
    G.setFlag('r23_beachcomb');
    toast('共 ' + n + ' 件，卖了 ¥' + sum);
  }

  // -------------------- HUD --------------------
  function ensureHud() {
    if (hudEl) return;
    hudEl = document.createElement('div');
    hudEl.id = 'r23_beach_hud';
    hudEl.style.cssText = 'position:fixed;top:12px;right:12px;z-index:80;width:216px;padding:10px 12px;border-radius:12px;background:rgba(20,34,44,.82);color:#e8f2f6;font:12px/1.5 system-ui,sans-serif;pointer-events:none;display:none;';
    document.body.appendChild(hudEl);
  }

  function refreshHud() {
    if (!hudEl) return;
    var st = state();
    var low = isLowTide();
    var tideTxt = low ? '退潮中' : '涨潮中';
    var col = low ? '#7fd6a8' : '#8fc3d9';
    var hint = low ? '走近发光标记，按 E 赶海' : '涨潮了，等退潮再来';
    hudEl.innerHTML =
      '<div style="font-weight:600;margin-bottom:4px;">赶海 · 拎桶赶海</div>' +
      '<div>潮位：<span style="color:' + col + ';">' + tideTxt + '</span> · ' + fmtSec(tideCountdownSec()) + '</div>' +
      '<div>桶内：' + st.session.length + ' / 12 件</div>' +
      '<div>累计价值：¥' + st.totalEarned + '</div>' +
      '<div style="opacity:.8;margin-top:3px;">' + hint + '</div>';
  }
  function hideHud() { if (hudEl) hudEl.style.display = 'none'; }
  function showHud() { if (hudEl) hudEl.style.display = 'block'; }

  // -------------------- 入口 / 卖货点注册 --------------------
  function registerPorts() {
    if (startIt) return;
    var east = ZONES[0], qx = ZONES[1];
    startIt = G.registerInteractable({
      id: 'r23_beachcomb_start', x: east.cx, z: east.cz, r: 4.0,
      label: '赶海 · 拎桶赶海（E）',
      action: function () {
        if (isLowTide()) tip('退潮了，去滩涂上的发光标记处按 E 赶海');
        else tip('现在涨潮，等退潮再来赶海吧');
      }
    });
    sellIt = G.registerInteractable({
      id: 'r23_beachcomb_sell', x: east.cx + 3, z: east.cz + 3, r: 3.4,
      label: '卖海货 · 回收渔获（E）',
      action: sellAll
    });
    // 栖霞海岸也各补一处入口与卖货点
    G.registerInteractable({
      id: 'r23_beachcomb_start_qx', x: qx.cx, z: qx.cz, r: 4.0,
      label: '赶海 · 拎桶赶海（E）',
      action: function () {
        if (isLowTide()) tip('退潮了，去滩涂上的发光标记处按 E 赶海');
        else tip('现在涨潮，等退潮再来赶海吧');
      }
    });
    G.registerInteractable({
      id: 'r23_beachcomb_sell_qx', x: qx.cx - 3, z: qx.cz + 3, r: 3.4,
      label: '卖海货 · 回收渔获（E）',
      action: sellAll
    });
  }

  // 可选：东滩全息潮汐牌立牌（低面数，纯色自发光）
  function buildSign() {
    if (!window.THREE || !E || !E.scene || signMesh) return;
    var grp = new THREE.Group();
    grp.position.set(ZONES[0].cx, 0, ZONES[0].cz - 6);
    var panel = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.0, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x2f6a8a, transparent: true, opacity: 0.85 })
    );
    panel.position.y = 1.1; grp.add(panel);
    var post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8),
      new THREE.MeshBasicMaterial({ color: 0x2a4a5a })
    );
    post.position.y = 0.55; grp.add(post);
    E.scene.add(grp);
    signMesh = grp;
  }

  // -------------------- 生命周期 --------------------
  function ready() {
    if (!G || (G.mode !== 'play' && G.mode !== 'explore')) return false;
    if (!XF.world || !XF.world.city || !XF.world.city.ready) return false;
    if (UI && UI.cutscene && UI.cutscene.active) return false;
    if (UI && UI.dialogue && UI.dialogue.isOpen && UI.dialogue.isOpen()) return false;
    return true;
  }

  function init() {
    ensureHud();
    registerPorts();
    buildSign();
    initDone = true;
  }

  function update(dt) {
    var player = P;
    var here = player ? zoneAt(player.x, player.z) : null;
    if (!here) {
      clearMarkers();
      hideHud();
      if (qte) finishQte();
      return;
    }
    var low = isLowTide();
    if (low) spawnZone(here); else clearMarkers();
    showHud();
    refreshHud();

    // QTE 推进
    if (qte) {
      qte.sweepT += dt;
      qte.p += qte.dir * dt * 0.85;
      if (qte.p > 1) { qte.p = 1; qte.dir = -1; }
      if (qte.p < 0) { qte.p = 0; qte.dir = 1; }
      if (qte.sweepT > 5.5) finishQte();   // 超时未按完 → 失败判定
    }
  }

  function tick(dt) {
    if (!ready()) return;
    if (!initDone) init();
    update(dt);
  }

  // 自挂号
  // A4：本模块没有被任何剧情/系统引用，且潮汐窗口按游戏分钟计、撒点可能远离玩家、QTE 无界面 → 停用注册（文件与调试钩子保留）
  var ENABLED = false;
  if (ENABLED && E && E.register) E.register(tick);
  if (ENABLED) window.addEventListener('keydown', onKey);

  // 调试 / 静态校验钩子（不进普通玩法流程）
  XF.__r23bc = {
    state: state,
    TABLES: TABLES,
    ZONES: ZONES,
    SEA: SEA,
    markers: function () { return markers; },
    spawnZone: spawnZone,
    clearMarkers: clearMarkers,
    roll: roll,
    sellAll: sellAll,
    openQte: openQte,
    finishQte: finishQte,
    judgeQte: judgeQte,
    qte: function () { return qte; },
    tick: tick,
    isLowTide: isLowTide,
    PERIOD_MIN: PERIOD_MIN
  };
})();
