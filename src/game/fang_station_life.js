/* fang_station_life.js —— 方岛中央车站 · 真空管道站 站内人物与一日生活（R110）
 * 新建 11 位有名字、有岗位、有完整作息的站内 NPC：
 *   值班站长 / 安检员 / 保洁员 / 云海咖啡咖啡师 / 方岛面包烘焙师 / 海风便当店员 /
 *   旅途书报店员 / 伴手礼店员 / 每日坐信风号去云上上班的通勤客 / 爱泡游戏车的少年 / 坐信天翁号去康岛度假的旅客。
 * 每人按 XF.clock 的真实时刻表上班、休息、吃饭、通勤、乘车：
 *   - 一层候车厅 / 服务台 / 安检 / 检票口 / 候车排椅；
 *   - 二层环廊 6 间商铺柜台、卡座、北侧长椅；
 *   - 北门连廊 → 台阶 → 1 站台（信风号）/ 2 站台（信天翁号）；
 *   - 通勤客与少年会真的等车、在信风号停靠时上车（运行中隐去=在车上），回到 1 站台再下车；
 *   - 去康岛的旅客在 2 站台等信天翁号，按时“乘车”消失、傍晚“返程”出现、出站回家。
 * 驱动器：自己维护路网节点图 + 最短路，接管 npc 记录的 manual 位置/朝向/姿势。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var S = { inited: false, agents: [], err: false, tries: 0 };
  XF.world.fangStationLife = S;

  var F1 = 1.5, F2 = 10.4, PY = 12.3;
  var PI = Math.PI, HPI = PI / 2;
  function hm(h, m) { return h + m / 60; }
  function inR(h, a, b) { return h >= a && h < b; }
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function lerpAngle(a, b, t) {
    var d = b - a;
    while (d > PI) d -= PI * 2;
    while (d < -PI) d += PI * 2;
    return a + d * t;
  }

  // ---------- 路网节点：[x, y, z, 朝向 ry, 姿势] ----------
  var ND = {
    // 一层
    S: [0, F1, -848.5, PI, 'idle'], H: [0, F1, -855.8, PI, 'idle'], D: [-36.5, F1, -856.4, HPI, 'idle'],
    H2: [0, F1, -852.4, 0, 'idle'],
    ESC_L1: [-6.5, F1, -852.4, PI, 'idle'], ESC_R1: [6.5, F1, -852.4, PI, 'idle'],
    C1: [3.0, F1, -862.5, PI, 'idle'], SECG: [3.8, F1, -868.6, 0, 'idle'], SEC: [3.0, F1, -870.4, PI, 'idle'],
    C2: [3.0, F1, -880.0, PI, 'idle'], C3: [3.0, F1, -895.5, PI, 'idle'], GATE: [3.0, F1, -900.4, PI, 'idle'],
    W1: [-30.0, F1, -884.0, -HPI, 'idle'], W2: [-41.2, F1, -884.0, -HPI, 'idle'],
    WSEAT: [-48.5, F1, -889.0, PI, 'idle'], WSEATSIT: [-48.5, F1 + 0.44, -890.4, PI, 'sit'],
    WSEAT2: [-45.5, F1, -887.0, 0, 'idle'],
    E1: [30.0, F1, -884.0, HPI, 'idle'], E2: [41.2, F1, -884.0, HPI, 'idle'],
    E2B: [41.2, F1, -902.6, PI, 'idle'], WATER: [63.2, F1, -903.5, -HPI, 'idle'],
    ESEAT: [48.5, F1, -889.0, PI, 'idle'], ESEATSIT: [48.5, F1 + 0.44, -890.4, PI, 'sit'],
    P_W: [-40.5, F1, -875.0, PI, 'idle'], P_W2: [-40.5, F1, -899.6, 0, 'idle'],
    P_E: [40.5, F1, -875.0, PI, 'idle'], P_E2: [40.5, F1, -899.6, 0, 'idle'],
    // 二层主环廊
    ESC_L2: [-6.5, F2, -887.2, PI, 'idle'], ESC_R2: [6.5, F2, -887.2, PI, 'idle'],
    BR: [2.5, F2, -894.0, PI, 'idle'], BN: [0, F2, -906.0, PI, 'idle'],
    NW1: [-11, F2, -906, -HPI, 'idle'], NW2: [-24, F2, -906, -HPI, 'idle'],
    NW3: [-36, F2, -906, -HPI, 'idle'], NW4: [-47, F2, -906, -HPI, 'idle'],
    NE1: [11, F2, -906, HPI, 'idle'], NE2: [24, F2, -906, HPI, 'idle'],
    NE3: [36, F2, -906, HPI, 'idle'], NE4: [47, F2, -906, HPI, 'idle'],
    // 二层西侧商铺：云海咖啡 / 方岛面包 / 旅途书报（F 柜台前、C 顾客位、I 入口、B 柜后过道、S 店员位）
    WCF: [-55.5, F2, -903.0, -HPI, 'idle'], WCC: [-57.3, F2, -901.8, -HPI, 'idle'],
    WCI: [-61.3, F2, -896.9, -HPI, 'idle'], WCB: [-64.8, F2, -897.6, PI, 'idle'], WCS: [-64.8, F2, -902.6, HPI, 'idle'],
    WBF: [-55.5, F2, -883.0, -HPI, 'idle'], WBC: [-57.3, F2, -881.8, -HPI, 'idle'],
    WBI: [-61.3, F2, -876.9, -HPI, 'idle'], WBB: [-64.8, F2, -877.6, PI, 'idle'], WBS: [-64.8, F2, -882.6, HPI, 'idle'],
    WKF: [-55.5, F2, -863.0, -HPI, 'idle'], WKC: [-57.3, F2, -861.8, -HPI, 'idle'],
    WKI: [-61.3, F2, -856.9, -HPI, 'idle'], WKB: [-64.8, F2, -857.8, 0, 'idle'], WKS: [-64.8, F2, -862.6, HPI, 'idle'],
    // 二层东侧商铺：海风便当 / 站台小食 / 伴手礼
    EBF: [55.5, F2, -903.0, HPI, 'idle'], EBC: [57.3, F2, -901.8, HPI, 'idle'],
    EBI: [61.3, F2, -896.9, HPI, 'idle'], EBB: [64.8, F2, -897.6, PI, 'idle'], EBS: [64.8, F2, -902.6, -HPI, 'idle'],
    ESF: [55.5, F2, -883.0, HPI, 'idle'], ESC: [57.3, F2, -881.8, HPI, 'idle'],
    ESI: [61.3, F2, -876.9, HPI, 'idle'], ESB: [64.8, F2, -877.6, PI, 'idle'], ESS: [64.8, F2, -882.6, -HPI, 'idle'],
    EGF: [55.5, F2, -863.0, HPI, 'idle'], EGC: [57.3, F2, -861.8, HPI, 'idle'],
    EGI: [61.3, F2, -856.9, HPI, 'idle'], EGB: [64.8, F2, -857.8, 0, 'idle'], EGS: [64.8, F2, -862.6, -HPI, 'idle'],
    // 二层南环廊卡座
    WMid: [-26, F2, -872, 0, 'idle'], WCS2: [-26, F2, -853, 0, 'idle'],
    BOOTH_WA: [-13.8, F2, -852.2, PI, 'idle'], BOOTH_W: [-13.8, F2 + 0.44, -849.6, PI, 'sit'],
    BOOTH_C: [0, F2, -851.5, 0, 'idle'],
    BOOTH_EA: [13.8, F2, -852.2, PI, 'idle'], BOOTH_E: [13.8, F2 + 0.44, -849.6, PI, 'sit'],
    EMid: [26, F2, -872, 0, 'idle'], ECS2: [26, F2, -853, 0, 'idle'],
    // 二层北侧长椅
    BNWA: [-28.5, F2, -909.6, 0, 'idle'], BNWS: [-28.5, F2 + 0.44, -912.1, 0, 'sit'],
    BNEA: [28.5, F2, -909.6, 0, 'idle'], BNES: [28.5, F2 + 0.44, -912.1, 0, 'sit'],
    // 北门 → 连廊 → 台阶 → 1 站台 / 2 站台
    NXL: [-10.3, F2, -912.7, PI, 'idle'], NXR: [10.3, F2, -912.7, PI, 'idle'],
    B1L: [-10.3, 10.4, -920, PI, 'idle'], B1R: [10.3, 10.4, -920, PI, 'idle'],
    B2L: [-10.3, 10.4, -932, PI, 'idle'], B2R: [10.3, 10.4, -932, PI, 'idle'],
    B3L: [-10.3, 10.4, -943.6, PI, 'idle'], B3R: [10.3, 10.4, -943.6, PI, 'idle'],
    STL: [-10.3, PY, -955.5, PI, 'idle'], STR: [10.3, PY, -955.5, PI, 'idle'],
    P1A: [-10.3, PY, -961, PI, 'idle'], P1B: [-8.8, PY, -976, PI, 'idle'], P1C: [-8.6, PY, -994, PI, 'idle'],
    P1DOOR: [-9.4, PY, -1004.6, HPI, 'idle'],
    P1WALK1: [-11.8, PY, -978, PI, 'idle'], P1WALK2: [-11.8, PY, -1002, 0, 'idle'],
    P2A: [10.3, PY, -961, PI, 'idle'], P2B: [10.6, PY, -978, PI, 'idle'], P2C: [9.0, PY, -994, PI, 'idle'],
    P2DOOR: [9.8, PY, -1003.6, HPI, 'idle'], P2BA: [8.1, PY, -996.3, 0, 'idle'], P2BS: [8.1, PY + 0.44, -997.9, 0, 'sit']
  };

  var EG = [
    ['S', 'H'], ['H', 'D'], ['H', 'H2'], ['H', 'C1'], ['H2', 'ESC_L1'], ['H2', 'ESC_R1'],
    ['ESC_L1', 'ESC_L2'], ['ESC_R1', 'ESC_R2'],
    ['C1', 'SEC'], ['SEC', 'SECG'], ['SEC', 'C2'], ['C2', 'C3'], ['C3', 'GATE'],
    ['C2', 'W1'], ['C3', 'W1'], ['W1', 'W2'], ['W2', 'WSEAT'], ['WSEAT', 'WSEATSIT'], ['W2', 'WSEAT2'],
    ['W2', 'P_W'], ['P_W', 'P_W2'], ['W2', 'P_W2'],
    ['C2', 'E1'], ['C3', 'E1'], ['E1', 'E2'], ['E2', 'ESEAT'], ['ESEAT', 'ESEATSIT'],
    ['E2', 'P_E'], ['P_E', 'P_E2'], ['E2', 'E2B'], ['E2B', 'WATER'],
    // 二层主路
    ['ESC_L2', 'BR'], ['ESC_R2', 'BR'], ['BR', 'BN'],
    ['BN', 'NW1'], ['NW1', 'NW2'], ['NW2', 'NW3'], ['NW3', 'NW4'],
    ['BN', 'NE1'], ['NE1', 'NE2'], ['NE2', 'NE3'], ['NE3', 'NE4'],
    // 西侧店铺
    ['NW4', 'WCF'], ['NW4', 'WBF'], ['WCF', 'WCC'], ['WCF', 'WCI'], ['WCI', 'WCB'], ['WCB', 'WCS'],
    ['WCF', 'WBF'], ['WBF', 'WBC'], ['WBF', 'WBI'], ['WBI', 'WBB'], ['WBB', 'WBS'],
    ['WBF', 'WKF'], ['WKF', 'WKC'], ['WKF', 'WKI'], ['WKI', 'WKB'], ['WKB', 'WKS'],
    // 东侧店铺
    ['NE4', 'EBF'], ['NE4', 'ESF'], ['EBF', 'EBC'], ['EBF', 'EBI'], ['EBI', 'EBB'], ['EBB', 'EBS'],
    ['EBF', 'ESF'], ['ESF', 'ESC'], ['ESF', 'ESI'], ['ESI', 'ESB'], ['ESB', 'ESS'],
    ['ESF', 'EGF'], ['EGF', 'EGC'], ['EGF', 'EGI'], ['EGI', 'EGB'], ['EGB', 'EGS'],
    // 南环廊与卡座
    ['NW2', 'WMid'], ['WMid', 'WCS2'], ['WCS2', 'BOOTH_WA'], ['BOOTH_WA', 'BOOTH_W'],
    ['BOOTH_WA', 'BOOTH_C'], ['BOOTH_C', 'BOOTH_EA'], ['BOOTH_EA', 'BOOTH_E'],
    ['NE2', 'EMid'], ['EMid', 'ECS2'], ['ECS2', 'BOOTH_EA'],
    // 北侧长椅
    ['NW2', 'BNWA'], ['BNWA', 'BNWS'], ['NE2', 'BNEA'], ['BNEA', 'BNES'],
    // 北门 → 连廊 → 台阶 → 站台
    ['BN', 'NXL'], ['BN', 'NXR'],
    ['NXL', 'B1L'], ['B1L', 'B2L'], ['B2L', 'B3L'], ['B3L', 'STL'], ['STL', 'P1A'], ['P1A', 'P1B'], ['P1B', 'P1C'],
    ['P1C', 'P1DOOR'], ['P1C', 'P1WALK1'], ['P1WALK1', 'P1WALK2'], ['P1WALK2', 'P1DOOR'],
    ['NXR', 'B1R'], ['B1R', 'B2R'], ['B2R', 'B3R'], ['B3R', 'STR'], ['STR', 'P2A'], ['P2A', 'P2B'], ['P2B', 'P2C'],
    ['P2C', 'P2DOOR'], ['P2C', 'P2BA'], ['P2BA', 'P2BS']
  ];

  // Dijkstra（节点少，按需算）：返回从 from 的下一个节点到 to 的节点 id 数组
  var ADJ = null;
  function buildAdj() {
    ADJ = {};
    for (var k in ND) ADJ[k] = [];
    for (var i = 0; i < EG.length; i++) {
      var a = EG[i][0], b = EG[i][1];
      if (!ND[a] || !ND[b]) continue;
      var wa = ND[a], wb = ND[b];
      var d = Math.sqrt(Math.pow(wa[0] - wb[0], 2) + Math.pow(wa[1] - wb[1], 2) + Math.pow(wa[2] - wb[2], 2)) + 0.01;
      ADJ[a].push([b, d]); ADJ[b].push([a, d]);
    }
  }
  function route(from, to) {
    if (!from || !to || from === to) return [];
    if (!ADJ) buildAdj();
    if (!ADJ[from] || !ADJ[to]) return [];
    var dist = {}, prev = {}, vis = {};
    dist[from] = 0;
    var open = [from];
    while (open.length) {
      var bi = 0;
      for (var oi = 1; oi < open.length; oi++) if ((dist[open[oi]] || 1e9) < (dist[open[bi]] || 1e9)) bi = oi;
      var u = open.splice(bi, 1)[0];
      if (u === to) break;
      if (vis[u]) continue; vis[u] = true;
      var nb = ADJ[u];
      for (var ni = 0; ni < nb.length; ni++) {
        var v = nb[ni][0], nd = dist[u] + nb[ni][1];
        if (dist[v] === undefined || nd < dist[v]) {
          if (ADJ[from] && v !== from) { } // 允许经过起点，但 prev 不设环
          dist[v] = nd; prev[v] = u;
          if (open.indexOf(v) < 0) open.push(v);
        }
      }
    }
    if (prev[to] === undefined) return [];
    var path = [], cur = to, guard = 0;
    while (cur !== from && guard++ < 200) { path.unshift(cur); cur = prev[cur]; if (cur === undefined) return []; }
    return path;
  }

  // ---------- 线路状态 ----------
  function vacDocked0() {
    var v = XF.transport && XF.transport.routes && XF.transport.routes.vac;
    return !!(v && v.state === 'dwell' && v.at === 0);
  }

  // ---------- 人物作息表 ----------
  // 每个 sched(h, a) 返回 { id, node?, hidden?, entry?, board? }
  var AG = [
    {
      id: 'st_staff_master_lin', name: '林知远', role: '值班站长',
      opts: { name: '林知远', color: 0x2f5f8a, outfit: 0x1f4b73, outfitStyle: 'jacket', hair: 'sidepart', hairColor: 0x262220, acc: 'cap', accColor: 0x16324d, glasses: true, scale: 1.0 },
      sched: function (h) {
        if (inR(h, hm(6, 0), hm(6, 12))) return { id: 'm0', entry: 'S', node: 'S' };
        if (inR(h, hm(6, 12), hm(7, 0))) return { id: 'm1', node: 'W1' };
        if (inR(h, hm(7, 0), hm(7, 25))) return { id: 'm2', node: 'SECG' };
        if (inR(h, hm(7, 25), hm(8, 0))) return { id: 'm3', node: 'GATE' };
        if (inR(h, hm(8, 0), hm(12, 0))) return { id: 'm4', node: 'D' };
        if (inR(h, hm(12, 0), hm(12, 15))) return { id: 'm5', node: 'WBF' };
        if (inR(h, hm(12, 15), hm(12, 50))) return { id: 'm6', node: 'BOOTH_W' };
        if (inR(h, hm(12, 50), hm(17, 0))) return { id: 'm7', node: 'D' };
        if (inR(h, hm(17, 0), hm(17, 20))) return { id: 'm8', node: 'P1C' };
        if (inR(h, hm(17, 20), hm(17, 50))) return { id: 'm9', node: 'P1DOOR' };
        if (inR(h, hm(17, 50), hm(19, 30))) return { id: 'm10', node: 'P1C' };
        if (inR(h, hm(19, 30), hm(20, 0))) return { id: 'm11', node: 'D' };
        if (inR(h, hm(20, 0), hm(21, 30))) return { id: 'm12', node: 'S' };
        return { id: 'off', hidden: true };
      }
    },
    {
      id: 'st_staff_sec_zhao', name: '赵铁柱', role: '安检员',
      opts: { name: '赵铁柱', color: 0x2a4a6a, outfit: 0x1d3d5c, outfitStyle: 'jacket', hair: 'buzz', hairColor: 0x1a1614, acc: 'cap', accColor: 0x122a40, scale: 1.03 },
      sched: function (h) {
        if (inR(h, hm(6, 10), hm(6, 22))) return { id: 'z0', entry: 'S', node: 'S' };
        if (inR(h, hm(6, 22), hm(11, 30))) return { id: 'z1', node: 'SECG' };
        if (inR(h, hm(11, 30), hm(11, 55))) return { id: 'z2', node: 'BOOTH_E' };
        if (inR(h, hm(11, 55), hm(12, 25))) return { id: 'z2b', node: 'BOOTH_E' };
        if (inR(h, hm(12, 25), hm(14, 30))) return { id: 'z3', node: 'SECG' };
        if (inR(h, hm(14, 30), hm(15, 30))) return { id: 'z4', node: 'P1C' };
        if (inR(h, hm(15, 30), hm(16, 30))) return { id: 'z5', node: 'P2C' };
        if (inR(h, hm(16, 30), hm(17, 20))) return { id: 'z6', node: 'P1C' };
        if (inR(h, hm(17, 20), hm(22, 0))) return { id: 'z7', node: 'SECG' };
        return { id: 'off', hidden: true };
      }
    },
    {
      id: 'st_staff_clean_wang', name: '王秀兰', role: '保洁员',
      opts: { name: '王秀兰', color: 0x6f9a7f, outfit: 0x4f7f66, outfitStyle: 'casual', hair: 'bun', hairColor: 0x3a3330, scale: 0.97 },
      sched: function (h) {
        if (inR(h, hm(5, 30), hm(5, 42))) return { id: 'w0', entry: 'S', node: 'S' };
        if (inR(h, hm(5, 42), hm(6, 50))) return { id: 'w1', node: 'P_W' };
        if (inR(h, hm(6, 50), hm(7, 40))) return { id: 'w2', node: 'P_E' };
        if (inR(h, hm(7, 40), hm(8, 20))) return { id: 'w3', node: 'GATE' };
        if (inR(h, hm(8, 20), hm(9, 0))) return { id: 'w4', node: 'SEC' };
        if (inR(h, hm(9, 0), hm(9, 30))) return { id: 'w5', node: 'BN' };
        if (inR(h, hm(9, 30), hm(10, 10))) return { id: 'w6', node: 'NW4' };
        if (inR(h, hm(10, 10), hm(10, 40))) return { id: 'w7', node: 'NE4' };
        if (inR(h, hm(10, 40), hm(11, 0))) return { id: 'w8', node: 'BNWS' };
        if (inR(h, hm(11, 0), hm(11, 40))) return { id: 'w9', node: 'P1WALK2' };
        if (inR(h, hm(11, 40), hm(12, 40))) return { id: 'w10', node: 'BOOTH_W' };
        if (inR(h, hm(12, 40), hm(13, 30))) return { id: 'w11', node: 'P1C' };
        if (inR(h, hm(13, 30), hm(14, 20))) return { id: 'w12', node: 'P2C' };
        if (inR(h, hm(14, 20), hm(15, 10))) return { id: 'w13', node: 'P1WALK2' };
        if (inR(h, hm(15, 10), hm(16, 0))) return { id: 'w14', node: 'W1' };
        if (inR(h, hm(16, 0), hm(16, 50))) return { id: 'w15', node: 'E1' };
        if (inR(h, hm(16, 50), hm(17, 30))) return { id: 'w16', node: 'BN' };
        if (inR(h, hm(17, 30), hm(18, 10))) return { id: 'w17', node: 'NW4' };
        if (inR(h, hm(18, 10), hm(18, 50))) return { id: 'w18', node: 'NE4' };
        if (inR(h, hm(18, 50), hm(19, 20))) return { id: 'w19', node: 'BNWS' };
        if (inR(h, hm(19, 20), hm(20, 0))) return { id: 'w20', node: 'SEC' };
        if (inR(h, hm(20, 0), hm(21, 0))) return { id: 'w21', node: 'S' };
        return { id: 'off', hidden: true };
      }
    },
    {
      id: 'st_clerk_barista_su', name: '苏小满', role: '咖啡师',
      opts: { name: '苏小满', color: 0xa77a4d, outfit: 0x7a5436, outfitStyle: 'casual', hair: 'ponytail', hairColor: 0x4a3323, scale: 0.98 },
      sched: function (h) {
        if (inR(h, hm(6, 45), hm(6, 58))) return { id: 's0', entry: 'S', node: 'S' };
        if (inR(h, hm(6, 58), hm(12, 30))) return { id: 's1', node: 'WCS' };
        if (inR(h, hm(12, 30), hm(12, 40))) return { id: 's2', node: 'BOOTH_WA' };
        if (inR(h, hm(12, 40), hm(13, 15))) return { id: 's3', node: 'BOOTH_W' };
        if (inR(h, hm(13, 15), hm(17, 30))) return { id: 's4', node: 'WCS' };
        if (inR(h, hm(17, 30), hm(18, 0))) return { id: 's5', node: 'EBC' };
        if (inR(h, hm(18, 0), hm(18, 30))) return { id: 's6', node: 'BOOTH_W' };
        if (inR(h, hm(18, 30), hm(21, 0))) return { id: 's7', node: 'WCS' };
        if (inR(h, hm(21, 0), hm(21, 20))) return { id: 's8', node: 'S' };
        return { id: 'off', hidden: true };
      }
    },
    {
      id: 'st_clerk_baker_zhou', name: '周麦', role: '面包师',
      opts: { name: '周麦', color: 0xc9a06a, outfit: 0xd8c3a0, outfitStyle: 'casual', hair: 'short', hairColor: 0x3a2c22, acc: 'cap', accColor: 0xe8dfd0, scale: 1.0 },
      sched: function (h) {
        if (inR(h, hm(5, 20), hm(5, 35))) return { id: 'b0', entry: 'S', node: 'S' };
        if (inR(h, hm(5, 35), hm(12, 0))) return { id: 'b1', node: 'WBS' };
        if (inR(h, hm(12, 0), hm(12, 15))) return { id: 'b2', node: 'WCC' };
        if (inR(h, hm(12, 15), hm(12, 50))) return { id: 'b3', node: 'BOOTH_W' };
        if (inR(h, hm(12, 50), hm(18, 0))) return { id: 'b4', node: 'WBS' };
        if (inR(h, hm(18, 0), hm(18, 30))) return { id: 'b5', node: 'BOOTH_E' };
        if (inR(h, hm(18, 30), hm(18, 45))) return { id: 'b6', node: 'S' };
        return { id: 'off', hidden: true };
      }
    },
    {
      id: 'st_clerk_bento_gu', name: '顾海风', role: '便当店员',
      opts: { name: '顾海风', color: 0x7a8fa8, outfit: 0x5f7f9a, outfitStyle: 'casual', hair: 'short', hairColor: 0x241f1c, scale: 1.0 },
      sched: function (h) {
        if (inR(h, hm(7, 50), hm(8, 5))) return { id: 'g0', entry: 'S', node: 'S' };
        if (inR(h, hm(8, 5), hm(13, 30))) return { id: 'g1', node: 'EBS' };
        if (inR(h, hm(13, 30), hm(13, 40))) return { id: 'g2', node: 'BOOTH_EA' };
        if (inR(h, hm(13, 40), hm(14, 25))) return { id: 'g3', node: 'BOOTH_E' };
        if (inR(h, hm(14, 25), hm(20, 0))) return { id: 'g4', node: 'EBS' };
        if (inR(h, hm(20, 0), hm(20, 18))) return { id: 'g5', node: 'S' };
        return { id: 'off', hidden: true };
      }
    },
    {
      id: 'st_clerk_books_lin', name: '林墨', role: '书店店员',
      opts: { name: '林墨', color: 0x9aa87a, outfit: 0x6f7f52, outfitStyle: 'sweater', hair: 'short', hairColor: 0x2a2420, glasses: true, scale: 0.98 },
      sched: function (h) {
        if (inR(h, hm(8, 20), hm(8, 32))) return { id: 'k0', entry: 'S', node: 'S' };
        if (inR(h, hm(8, 32), hm(12, 0))) return { id: 'k1', node: 'WKS' };
        if (inR(h, hm(12, 0), hm(12, 15))) return { id: 'k2', node: 'WCC' };
        if (inR(h, hm(12, 15), hm(13, 0))) return { id: 'k3', node: 'BOOTH_W' };
        if (inR(h, hm(13, 0), hm(20, 30))) return { id: 'k4', node: 'WKS' };
        if (inR(h, hm(20, 30), hm(20, 45))) return { id: 'k5', node: 'S' };
        return { id: 'off', hidden: true };
      }
    },
    {
      id: 'st_clerk_gift_li', name: '李伴伴', role: '伴手礼店员',
      opts: { name: '李伴伴', color: 0xd08a9a, outfit: 0xb36a7c, outfitStyle: 'sweater', hair: 'ponytail', hairColor: 0x3a2a22, scale: 0.97 },
      sched: function (h) {
        if (inR(h, hm(8, 50), hm(9, 4))) return { id: 'l0', entry: 'S', node: 'S' };
        if (inR(h, hm(9, 4), hm(12, 30))) return { id: 'l1', node: 'EGS' };
        if (inR(h, hm(12, 30), hm(13, 0))) return { id: 'l2', node: 'BOOTH_E' };
        if (inR(h, hm(13, 0), hm(21, 0))) return { id: 'l3', node: 'EGS' };
        if (inR(h, hm(21, 0), hm(21, 15))) return { id: 'l4', node: 'S' };
        return { id: 'off', hidden: true };
      }
    },
    {
      id: 'st_passer_commuter_fang', name: '方启明', role: '跨城通勤客',
      opts: { name: '方启明', color: 0x4a6f8c, outfit: 0x46607a, outfitStyle: 'jacket', hair: 'short', hairColor: 0x1f1c1a, glasses: true, scale: 1.0 },
      sched: function (h) {
        if (inR(h, hm(6, 40), hm(6, 48))) return { id: 'f0', entry: 'S', node: 'S' };
        if (inR(h, hm(6, 48), hm(7, 12))) return { id: 'f1', node: 'WSEATSIT' };
        if (inR(h, hm(7, 12), hm(7, 30))) return { id: 'f2', node: 'P1DOOR' };
        if (inR(h, hm(7, 30), hm(9, 30))) {
          if (vacDocked0()) return { id: 'f3a', hidden: true };
          return { id: 'f3b', node: 'P1DOOR' };
        }
        if (inR(h, hm(9, 30), hm(18, 0))) return { id: 'f4', hidden: true };
        if (inR(h, hm(18, 0), hm(19, 0))) {
          if (vacDocked0()) return { id: 'f5a', entry: 'P1DOOR', node: 'P1DOOR' };
          return { id: 'f5b', hidden: true };
        }
        if (inR(h, hm(19, 0), hm(19, 15))) return { id: 'f6', node: 'EBC' };
        if (inR(h, hm(19, 15), hm(19, 50))) return { id: 'f7', node: 'BOOTH_E' };
        if (inR(h, hm(19, 50), hm(20, 10))) return { id: 'f8', node: 'S' };
        return { id: 'off', hidden: true };
      }
    },
    {
      id: 'st_passer_kid_gao', name: '高小飞', role: '游戏车常客',
      opts: { name: '高小飞', color: 0x6fa8c9, outfit: 0x4f8fbf, outfitStyle: 'tee', hair: 'short', hairColor: 0x26201c, acc: 'cap', accColor: 0xe0793f, scale: 0.84 },
      sched: function (h, a) {
        if (inR(h, hm(15, 30), hm(15, 40))) return { id: 'x0', entry: 'S', node: 'S' };
        if (inR(h, hm(15, 40), hm(16, 10))) return { id: 'x1', node: 'P1C' };
        if (inR(h, hm(16, 10), hm(18, 30))) {
          if (a.mem.riding) {
            // 上车后要等车真的开走（离开方岛）再回来，才算坐了一圈
            if (!vacDocked0()) { a.mem.sawAway = true; return { id: 'x3', hidden: true }; }
            if (a.mem.sawAway) { a.mem.riding = false; a.mem.cool = h + 0.10; return { id: 'x4', node: 'P1C' }; }
            return { id: 'x3', hidden: true };
          }
          if (vacDocked0() && h >= (a.mem.cool || 0) && h < hm(18, 15)) return { id: 'x3', hidden: true, board: true };
          return { id: 'x2', node: 'P1WALK2' };
        }
        if (inR(h, hm(18, 30), hm(19, 10))) return { id: 'x5', node: 'BNWS' };
        if (inR(h, hm(19, 10), hm(19, 25))) return { id: 'x6', node: 'S' };
        return { id: 'off', hidden: true };
      }
    },
    {
      id: 'st_passer_traveler_mei', name: '梅小雨', role: '去康岛的旅客',
      opts: { name: '梅小雨', color: 0xe0a8a0, outfit: 0xd98c84, outfitStyle: 'jacket', hair: 'ponytail', hairColor: 0x33261f, scale: 0.95 },
      sched: function (h) {
        if (inR(h, hm(10, 30), hm(10, 40))) return { id: 'y0', entry: 'S', node: 'S' };
        if (inR(h, hm(10, 40), hm(11, 10))) return { id: 'y1', node: 'WCC' };
        if (inR(h, hm(11, 10), hm(11, 35))) return { id: 'y2', node: 'BOOTH_W' };
        if (inR(h, hm(11, 35), hm(12, 10))) return { id: 'y3', node: 'P2BS' };
        if (inR(h, hm(12, 10), hm(17, 10))) return { id: 'y4', hidden: true };
        if (inR(h, hm(17, 10), hm(17, 35))) return { id: 'y5', entry: 'P2DOOR', node: 'P2DOOR' };
        if (inR(h, hm(17, 35), hm(17, 55))) return { id: 'y6', node: 'S' };
        return { id: 'off', hidden: true };
      }
    }
  ];

  // ---------- 接管：状态切换 & 行走 ----------
  function placeAt(a, nodeId) {
    var n = ND[nodeId], r = a.rec;
    r.x = n[0]; r.y = n[1]; r.z = n[2]; r.ry = n[3] || 0;
    r.group.position.set(r.x, r.y, r.z);
    r.group.rotation.y = r.ry;
    a.node = nodeId;
    a.path = [];
  }
  function setState(a, st, jumped) {
    if (st.id === a.curId && !jumped) return;
    var r = a.rec, wasHidden = a.hiddenFlag;
    a.curId = st.id;
    if (st.hidden) {
      if (st.board) { a.mem.riding = true; a.mem.sawAway = false; }
      a.hiddenFlag = true;
      r.hidden = true; r._qHid = false; r.group.visible = false;
      r.moving = false; r.speed = 0;
      a.path = []; a.node = null;
      return;
    }
    a.hiddenFlag = false;
    r.hidden = false; r._qHid = false; r.group.visible = true;
    var nid = st.node;
    if (!ND[nid]) nid = 'S';
    if (wasHidden || jumped) {
      if (wasHidden && st.entry && st.entry !== nid && !jumped) {
        placeAt(a, st.entry);
        var p0 = route(st.entry, nid);
        if (p0.length) a.path = p0; else placeAt(a, nid);
      } else {
        placeAt(a, nid);
      }
    } else if (a.node !== nid) {
      var from = (a.path && a.path.length) ? a.path[0] : a.node;
      var p = route(from || nid, nid);
      if (p && p.length) { a.path = p; }
      else placeAt(a, nid);
    }
    // 站立初始朝向：先朝下一个路点，没路就朝节点朝向
    if (a.path && a.path.length) {
      var nn = ND[a.path[0]];
      var want = Math.atan2(nn[0] - r.x, nn[2] - r.z);
      if (isFinite(want)) r.ry = want;
    } else {
      var n0 = ND[nid];
      r.ry = n0[3] || 0;
      if (n0[4] === 'sit') r.actor.setPose('sit'); else if (r.actor.pose !== 'idle') r.actor.setPose('idle');
    }
  }
  function arrive(a, nodeId) {
    var n = ND[nodeId], r = a.rec;
    r.x = n[0]; r.y = n[1]; r.z = n[2];
    a.node = nodeId;
    if (n[4] === 'sit') r.actor.setPose('sit');
    else if (r.actor.pose !== 'idle') r.actor.setPose('idle');
    r.moving = false; r.speed = 0;
  }
  function stepAgent(a, dt, h) {
    var r = a.rec;
    var st = a.def.sched(h, a);
    var jumped = a.lastH !== undefined && Math.abs(h - a.lastH) > 0.35;
    a.lastH = h;
    setState(a, st, jumped);
    if (a.hiddenFlag) return;
    // 对话中：站定，朝向交给对话系统
    var talking = !!(XF.actors && XF.actors.talk && XF.actors.talk.target === r);
    if (talking) { r.moving = false; r.speed = 0; return; }
    if (a.path && a.path.length) {
      var nid = a.path[0], n = ND[nid];
      var dx = n[0] - r.x, dz = n[2] - r.z, dy = n[1] - r.y;
      var d2 = dx * dx + dz * dz, d = Math.sqrt(d2);
      var sp = 1.45;
      var step = sp * dt;
      if (d <= step || d < 0.02) {
        r.x = n[0]; r.y = n[1]; r.z = n[2];
        a.path.shift();
        if (!a.path.length) arrive(a, nid); else a.node = nid;
      } else {
        r.x += dx / d * step; r.z += dz / d * step; r.y += dy * (step / d);
        r.ry = lerpAngle(r.ry, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
        r.moving = true; r.speed = sp;
        if (r.actor.pose !== 'idle') r.actor.setPose('idle');
      }
      return;
    }
    r.moving = false; r.speed = 0;
    var nn = ND[a.node];
    if (nn) r.ry = lerpAngle(r.ry, nn[3] || 0, 1 - Math.exp(-5 * dt));
  }

  function init() {
    if (S.inited) return;
    var N = XF.actors && XF.actors.npc, FA = XF.actors && XF.actors.FangActor;
    var scene = XF.engine && XF.engine.scene;
    if (!N || !FA || !scene || !XF.world.city || !XF.world.city.landmarks || !XF.world.city.landmarks.central_station) return;
    buildAdj();
    for (var i = 0; i < AG.length; i++) {
      var def = AG[i];
      try {
        var actor = new FA(def.opts);
        var n0 = ND.S;
        var rec = N.spawn(scene, def.id, n0[0], n0[2], { y: n0[1], ry: n0[3], actor: actor, label: def.name, hidden: true });
        rec.followY = false; rec.manual = true; rec.wanderR = 0; rec.speed = 0; rec.moving = false;
        var a = { def: def, rec: rec, path: [], node: null, curId: null, hiddenFlag: true, mem: {}, lastH: undefined };
        S.agents.push(a);
      } catch (e) { console.warn('[fangStationLife] spawn', def.id, e); }
    }
    S.inited = true;
  }

  function tick(dt, t) {
    if (!S.inited) {
      if (S.tries > 2400) return;
      S.tries++;
      try { init(); } catch (e) { if (!S.err) { S.err = true; console.error('[fangStationLife] init', e); } }
      return;
    }
    if (!XF.clock) return;
    var h = (XF.clock.minutes || 0) / 60;
    for (var i = 0; i < S.agents.length; i++) {
      try { stepAgent(S.agents[i], dt, h); } catch (e2) {
        if (!S.err) { S.err = true; console.error('[fangStationLife] step', S.agents[i].def.id, e2); }
      }
    }
  }

  XF.engine.register(function (dt, t) { try { tick(dt || 0.016, t || 0); } catch (e) { if (!S.err) { S.err = true; console.error('[fangStationLife] tick', e); } } });

  // 调试/验证接口
  S.info = function () {
    return S.agents.map(function (a) {
      return { id: a.def.id, name: a.def.name, role: a.def.role, state: a.curId, hidden: a.hiddenFlag, node: a.node, x: +a.rec.x.toFixed(1), y: +a.rec.y.toFixed(2), z: +a.rec.z.toFixed(1), pose: a.rec.actor.pose, riding: !!a.mem.riding };
    });
  };
  S.tick = tick;
})();
