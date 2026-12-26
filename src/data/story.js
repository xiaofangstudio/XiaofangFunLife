/* 小方趣生活 · 主线（按《小方趣生活1》小说全 50 章重制 · R11） */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.data = XF.data || {};
  // ============ 方岛地点（世界坐标；yMin 用于二楼室内判定）============
  var PL = {
    home: { x: -560, z: 989, r: 5, dir: -1, name: '栖霞17号门口' },
    garage: { x: -570.3, z: 983.2, r: 4, name: '小方家车库门口' },
    homefront: { x: -556, z: 982, r: 7, dir: -1, name: '栖霞社区街道' },
    yard: { x: -560, z: 1020, r: 6, dir: 1, name: '小方家后院' },
    room: { x: -565.4, z: 1006.4, r: 4.2, yMin: 3.0, name: '小方&方琪的房间' },
    roombed: { x: -562.6, z: 1004.9, r: 2.6, yMin: 3.0, name: '上下铺前' },
    roompc: { x: -569.0, z: 1007.8, r: 2.6, yMin: 3.0, name: '书桌电脑前' },
    kitchen: { x: -551.5, z: 993.2, r: 3.2, name: '一楼厨房' },
    living: { x: -550.5, z: 1000.8, r: 4.5, name: '一楼客厅' },
    stairdoor: { x: -569.5, z: 999.0, r: 3.2, name: '楼梯下的暗门' },
    beach: { x: -560, z: 1064, r: 9, dir: 1, name: '栖霞海滩' },
    fangfang: { x: -492, z: 988, r: 5, dir: -1, name: '方方家院门口' },
    community: { x: -705, z: 1012, r: 10, dir: 1, name: '社区花园' },
    convenience: { x: -945, z: 360, r: 5, dir: 1, name: '便利方 24H' },
    biduofan: { x: -898, z: 360, r: 5, dir: 1, name: '比多饭' },
    station: { x: 0, z: -822, r: 8, dir: -1, name: '方岛中央车站' },
    family: { x: 0, z: -778, r: 5, name: '出站口接站处' },
    stationLot: { x: 0, z: -921, r: 12, name: '站后崖壁停车场' },
    plaza: { x: 0, z: -50, r: 9, dir: 1, name: '中心广场' },
    eye: { x: 150, z: 282, r: 7, dir: 1, name: '方岛之眼' },
    mall: { x: -200, z: 232, r: 7, dir: 1, name: '方岛中心商场' },
    digital: { x: 240, z: -114, r: 6, dir: 1, name: '数码港' },
    bookstore: { x: -250, z: -160, r: 5, dir: 1, name: '方岛书城' },
    oldtown: { x: 30, z: 430, r: 11, dir: 1, name: '老城区' },
    oldwell: { x: -150, z: 420, r: 6, dir: 1, name: '老城巷老井' },
    oldsign: { x: 22, z: 340, r: 6, dir: 1, name: '叠压招牌' },
    oldrope: { x: 95, z: 520, r: 6, dir: 1, name: '横街晾衣绳' },
    school: { x: 620, z: -594, r: 8, dir: 1, name: '方岛学院校门' },
    schoolyard: { x: 660, z: -585, r: 10, dir: -1, name: '方岛学院前广场' },
    track: { x: 700, z: -630, r: 11, dir: 1, name: '学院操场' },
    training: { x: 788, z: -374, r: 8, dir: 1, name: '驾考训练场' },
    hospital: { x: 1060, z: 222, r: 7, dir: 1, name: '医疗中心' },
    energy: { x: 1060, z: -600, r: 9, dir: 1, name: '能源中心' },
    seaside: { x: 20, z: 1148, r: 12, dir: 1, name: '海滨公园' },
    pier: { x: 470, z: 1216, r: 7, dir: 1, name: '渔人码头' },
    seafood: { x: 382, z: 1170, r: 6, dir: 1, name: '海鲜排档' },
    tunnel: { x: -400, z: 1198, r: 8, dir: 1, name: '海底隧道观景段' },
    bridge: { x: 1422, z: 232, r: 11, dir: 1, name: '跨海大桥 · 观景带' },
    beach2: { x: 120, z: 1120, r: 12, dir: 1, name: '海滨沙滩' },
    bay: { x: 640, z: 1000, r: 9, dir: 1, name: '碧波湾' },
    // —— 家里（一楼 / 二楼）可供“坐下、摸摸、递东西”的互动锚点 ——
    hall: { x: -560, z: 991.6, r: 3, name: '一楼玄关' },
    homesofa: { x: -548.8, z: 1001.1, r: 3.2, name: '客厅沙发' },
    hometable: { x: -553.2, z: 996.9, r: 3, name: '一楼餐厅' },
    roomwin: { x: -566.6, z: 1007.8, r: 2.4, yMin: 3.0, name: '房间落地窗' },
    roomdoor: { x: -566.0, z: 1003.0, r: 2.4, yMin: 3.0, name: '房门口' },
    // —— 方方家（18 号）：玄关 / 沙发 / 大屏 / 厨房 / 冰箱 / 灶台 / 餐桌 ——
    ffhall: { x: -492, z: 991.4, r: 3, name: '方方家玄关' },
    ffsofa: { x: -495.35, z: 1008.8, r: 3, name: '方方家沙发' },
    fftv: { x: -496.6, z: 997.9, r: 2.4, name: '方方家大屏' },
    ffkitchen: { x: -484.0, z: 995.2, r: 3, name: '方方家厨房' },
    fffridge: { x: -479.9, z: 992.1, r: 2.4, name: '方方家冰箱' },
    ffstove: { x: -483.9, z: 992.2, r: 2.4, name: '方方家灶台' },
    fftable: { x: -481.8, z: 1002.2, r: 3, name: '方方家餐桌' },
    // —— 珊瑚湾站 / 碧波湾站：站台坐标在运行时按环岛线真实几何解析 ——
    coral: { x: -790, z: 250, r: 11, name: '珊瑚湾站' },
    coralLobby: { x: -790, z: 250, r: 4, lobby: 'community_station', name: '珊瑚湾站 · 站厅' },
    coralGate: { x: -790, z: 250, r: 4, gate: 'community_station', name: '珊瑚湾站 · 闸机' },
    coralStair: { x: -790, z: 250, r: 4, stair: 'community_station', name: '珊瑚湾站 · 扶梯口' },
    coralPlat: { x: -790, z: 250, r: 6, plat: 'community_station', name: '珊瑚湾站 · L4 观景站台' },
    // —— 市内线 · 榕树湾站（小说第4/7/8章：社区外那座市内线车站，与环岛线珊瑚湾站不是同一座）——
    banyan: { x: -760, z: 780, r: 10, name: '榕树湾站' },
    banyanLobby: { x: -760, z: 787.2, r: 5, banyan: 'lobby', name: '榕树湾站 · 站厅' },
    banyanGate: { x: -760, z: 785.8, r: 4, banyan: 'gate', name: '榕树湾站 · 闸机' },
    banyanPlat: { x: -751, z: 785, r: 6, banyan: 'plat', name: '榕树湾站 · 市内线站台' },
    // —— 方岛中心商场 B1 丰年惠市（小说第25章年货采购）——
    mallB1: { x: -188, z: 234, r: 8, name: '丰年惠市 · 地下超市入口' },
    // —— 方佳的地下室房间（小说第26章：和"楼梯下的秘密基地"不是同一处）——
    basement: { x: -570, z: 995, r: 3.5, name: '方佳的地下室房间' },
    // —— 城东商业中心 / 环岛南路（小说第27章）——
    petmart: { x: 820, z: 520, r: 9, name: '宠宠欲动 · 用品超市' },
    fireworks: { x: 700, z: 1120, r: 11, name: '新春焰火 · 零售点' },
    biwoPlat: { x: 600, z: 1000, r: 7, plat: 'biwowan', name: '碧波湾站 · 观景站台' },
    canteen: { x: 630, z: 985, r: 7, name: '轨道食堂 · 碧波湾店' },
    leisure: { x: -745, z: 330, r: 6, name: '社区中心 · 休闲驿站' },
    college: { x: 620, z: -490, r: 10, name: '方岛学院站' },
    collegeLobby: { x: 620, z: -490, r: 4, lobby: 'college', name: '方岛学院站 · 站厅' },
    collegeGate: { x: 620, z: -490, r: 4, gate: 'college', name: '方岛学院站 · 闸机' },
    collegeStair: { x: 620, z: -490, r: 4, stair: 'college', name: '方岛学院站 · 扶梯口' },
    collegePlat: { x: 620, z: -490, r: 6, plat: 'college', name: '方岛学院站 · 站台' },
    // —— 天空王国 · 新城（云海之上 320m）——
    skyPlaza: { x: 6200, z: 2420, r: 12, name: '天空王国 · 新城广场' },
    skyHall: { x: 6200, z: 2318, r: 9, name: '新城枢纽站 · 售票厅' },
    skyGate: { x: 6200, z: 2296, r: 6, name: '新城枢纽站 · 闸机' },
    skyEsc: { x: 6200, z: 2289, r: 6, name: '新城枢纽站 · 扶梯口' },
    skyPlat: { x: 6200, z: 2230, r: 9, y: 329.2, yMin: 328.4, name: '新城枢纽站 · 2F 站台' },
    skyMart: { x: 6148, z: 2312, r: 5, name: '新城站 · 便利店' },
    skyGift: { x: 6252, z: 2318, r: 5, name: '新生纪 · 纪念品店' },
    skyEsc2: { x: 6215, z: 2289, r: 5, name: '新城枢纽站 · 东侧扶梯口' },
    skyBus: { x: 6132, z: 2452, r: 6, name: '接驳大巴 · 云巅之光酒店' },
    skyStreet: { x: 6200, z: 2600, r: 12, name: '云上街道' },
    skyHotelFront: { x: 6070, z: 2586, r: 8, name: '云巅之光酒店门口' },
    skyHotelLobby: { x: 6070, z: 2552, r: 8, name: '云巅之光 · 大堂' },
    skyRoom504: { x: 6053, z: 2545, r: 6, y: 340.9, yMin: 340.2, name: '云巅之光 · 504' },
    skyRoomPod: { x: 6042, z: 2540, r: 4, y: 340.9, yMin: 340.2, name: '504 · 睡眠舱' },
    skyRoomDesk: { x: 6051, z: 2541, r: 3.2, y: 340.9, yMin: 340.2, name: '504 · 书桌大屏' },
    skyRoomWindow: { x: 6061, z: 2549, r: 3.2, y: 340.9, yMin: 340.2, name: '504 · 落地窗' },
    skyRoomBath: { x: 6060, z: 2543.5, r: 3, y: 340.9, yMin: 340.2, name: '504 · 浴缸' },
    skyMemorialWall: { x: 6320, z: 2533, r: 5, name: '纪念馆 · 时间轴' },
    skyMemorialBox: { x: 6340, z: 2558, r: 4, name: '纪念馆 · 规划沙盘' },
    skyMemorial: { x: 6320, z: 2550, r: 9, name: '新生纪纪念馆' },
    skyMemorialModel: { x: 6320, z: 2548, r: 4, name: '蓝石生物模型' },
    skyHotelDoor: { x: 6070, z: 2590, r: 5, name: '云巅之光 · 门前' },
    skyFrontDesk: { x: 6070, z: 2546, r: 5, name: '云巅之光 · 前台' },
    skyLift: { x: 6099, z: 2543, r: 5, name: '云巅之光 · 客房电梯' },
    skyRoomDoor: { x: 6053, z: 2551, r: 3, y: 340.9, yMin: 340.2, name: '504 · 房门口' },
    skyHotelStop: { x: 6076, z: 2602, r: 5, name: '酒店门前 · 接驳大巴' },
    skyGuide: { x: 6300, z: 2554, r: 5, name: '纪念馆 · 讲解员' },
    planDoor: { x: 6015, z: 2428, r: 6, name: '未来规划馆 · 入口' },
    planHall: { x: 6015, z: 2440, r: 6, name: '未来规划馆 · 序厅' },
    planSand: { x: 6015, z: 2453.5, r: 4, name: '未来城市沙盘' },
    planFarm: { x: 6049, z: 2450, r: 4, name: '生态农场' },
    planPrint: { x: 5981, z: 2450, r: 4, name: '3D 打印工坊' },
    planWall: { x: 6001, z: 2497, r: 4, name: '留言墙' },
    skyTowerLift: { x: 6200, z: 2743, r: 4, name: '观云台 · 观光电梯' },
    skyTower: { x: 6200, z: 2730, r: 12, name: '观云台' },
    skyTowerDeck: { x: 6200, z: 2730, r: 10, y: 400.5, yMin: 399.4, name: '观云台 · 观景层' },
    // —— 康岛 · 附属度假岛（世界坐标 = K.x(-8600) + lx, K.z(2600) + lz；地面高度由康岛地形解析）——
    kd_hub: { x: -9600, z: 2836, r: 9, name: '中转枢纽 · 康岛站台' },
    kd_lotus: { x: -9105, z: 2745, r: 9, name: '莲叶国际换乘港' },
    kd_hotel: { x: -8640, z: 2506.4, r: 7, name: '康岛国际大酒店 · 门廊' },
    kd_hotelRoom: { x: -8640, z: 2509, r: 6, name: '康岛国际大酒店 · 23 楼海景房' },
    kd_pool: { x: -8638, z: 2598, r: 8, name: '康岛国际大酒店 · 泳池' },
    kd_capsule: { x: -8616, z: 2509, r: 5, name: '云端胶囊 · 胶囊旅馆' },
    kd_backst: { x: -8640, z: 2434.2, r: 8, name: '康岛后街小吃街' },
    kd_beach: { x: -8515, z: 2870.2, r: 10, name: '康岛海滩' },
    kd_dive: { x: -8542, z: 2872.4, r: 6, name: '康岛浮潜下水点' },
    kd_beachmart: { x: -8488, z: 2862.4, r: 5, name: '康岛海滩小卖部' },
    kd_cruise: { x: -8578, z: 2918, r: 7, name: '康岛游轮码头' },
    kd_park: { x: -8447.4, z: 2642, r: 8, name: '康岛大马戏团 · 乐园大门' },
    kd_ferris: { x: -8385, z: 2685.6, r: 7, name: '摩天轮' },
    kd_tent: { x: -8314.8, z: 2640, r: 8, name: '康岛大马戏团 · 大帐篷' },
    kd_castle: { x: -8212, z: 2681.4, r: 7, name: '古堡探秘' },
    kd_rest: { x: -8368, z: 2785.4, r: 6, name: '乐园餐厅' },
    kd_hs: { x: -8890, z: 2202, r: 8, name: '温泉岛 · 牌坊' },
    kd_hspool: { x: -8864, z: 2210.8, r: 6, name: '温泉岛 · 汤池' },
    kd_aurora: { x: -8550, z: 2192.4, r: 7, name: '极光穹顶 · 入口' },
    kd_volcano: { x: -8214, z: 2250.4, r: 8, name: '火山岛 · 地热谷' },
    kd_mud: { x: -8186, z: 2208, r: 6, name: '火山泥浆池' },
    kd_volcanoView: { x: -8110, z: 2214, r: 8, name: '火山观景台' },
    kd_green: { x: -9026, z: 2931.6, r: 9, name: '绿坪野餐区' },
    kd_greenTent: { x: -9014, z: 2923.4, r: 6, name: '绿坪帐篷' },
    kd_food: { x: -8558, z: 3106, r: 8, name: '风味岛 · 观景台' },
    kd_foodMap: { x: -8544.8, z: 3085, r: 6, name: '风味岛 · 美食地图' },
    kd_happy: { x: -8164, z: 2890.6, r: 8, name: '欢乐岛 · 水滑梯' },
    kd_happyPool: { x: -8130, z: 2900.4, r: 7, name: '欢乐岛 · 造浪池' },
    kd_explore: { x: -8090, z: 2503.6, r: 7, name: '探险岛 · 入口' },
    kd_ferry: { x: -8390, z: 2930, r: 10, name: '康岛度假专线 · 码头' },
    // —— 室内锚点：方岛学院 五（3）班教室（room=室内 id，lx/lz=室内本地坐标；世界坐标由 runner 按室内 origin 解析）——
    classDoor: { room: 'classroom', lx: 0, lz: 3.1, r: 2.2, ry: 0, name: '五（3）班教室 · 后门口' },
    classSeat: { room: 'classroom', lx: -1.2, lz: 1.55, r: 1.9, name: '五（3）班教室 · 小方的座位' },
    classFront: { room: 'classroom', lx: 0, lz: -1.45, r: 2.1, name: '五（3）班教室 · 讲台前' },
    classFang: { room: 'classroom', lx: -3.6, lz: 1.0, r: 1.8, name: '五（3）班教室 · 方方的座位' },
    classZhu: { room: 'classroom', lx: 1.2, lz: 1.25, r: 1.8, name: '五（3）班教室 · 朱嘉乐的座位' },
    classLi: { room: 'classroom', lx: 3.6, lz: 1.25, r: 1.8, name: '五（3）班教室 · 李雨欣的座位' },
    classLiDesk: { room: 'classroom', lx: 3.5, lz: 2.7, r: 2.0, name: '五（3）班教室 · 李雨欣桌前' },
    classWindow: { room: 'classroom', lx: -4.9, lz: -1.2, r: 1.9, name: '五（3）班教室 · 窗边' },
    classBoard: { room: 'classroom', lx: 1.5, lz: -3.0, r: 2.0, name: '五（3）班教室 · 黑板前' },
    classStar: { room: 'classroom', lx: 4.9, lz: 3.3, r: 1.9, name: '五（3）班教室 · 班级之星墙' },
    classCorner: { room: 'classroom', lx: -4.8, lz: 3.7, r: 1.8, name: '五（3）班教室 · 后墙角落' }
  };
  function loc(k) { return typeof k === 'string' ? PL[k] : k; }
  var OFFS = [[-7, 8], [6, 11], [0, 16], [-12, 19], [12, 22], [-4, 25]];
  function pickPoints(l, n) {
    var out = [], dir = l.dir || 1;
    for (var i = 0; i < n; i++) { var o = OFFS[i % OFFS.length]; out.push({ x: l.x + o[0], z: l.z + o[1] * dir, yMin: l.yMin }); }
    return out;
  }
  function G(l, text, hint) { return { k: 'go', loc: l, text: text, hint: hint || '' }; }
  function V(l, text, hint, flavor) { return { k: 'visit', loc: l, text: text, hint: hint || '', flavor: flavor || '' }; }
  function C(l, n, item, text, hint) { return { k: 'collect', loc: l, n: n, item: item, text: text, hint: hint || '' }; }
  function T(npc, l, text, hint, lines) { return { k: 'talk', npc: npc, loc: l, text: text, hint: hint || '', lines: lines || [] }; }
  function W(l, text, hint, count, label, flavor) { return { k: 'work', loc: l, text: text, hint: hint || '', count: count || 6, label: label || '动手帮忙', flavor: flavor || '' }; }
  function M(game, text, hint) { return { k: 'mini', game: game, text: text, hint: hint || '' }; }
  function S(lines, text) { return { k: 'say', lines: lines, text: text || '继续' }; }
  var NAME2ID = { '小方': 'xiaofang', '方琪': 'fangqi', '方佳': 'fangjia', '妈妈': 'mom', '爸爸': 'dad', '玲阅': 'lingyue', '方方': 'fangfang', '廿七': 'cat_q', '林老师': 'teacher', '旁白': '',
    '朱嘉乐': 'zhujiale', '朱佳乐': 'zhujiale', '李雨欣': 'liyuxin', '王涛': 'wangtao', '小雅': 'xiaoya', '小张': 'xiaozhang',
    '苏明': 'doctor', '苏明医生': 'doctor', '王大爷': 'wang' };
  // 主线新登场同学的演员档案（五（3）班）：朱嘉乐（闹腾王）、李雨欣（学习委员）
  (function () {
    var npc = XF.data && XF.data.npc; if (!npc || !npc.npcs) return;
    if (!npc.npcs.zhujiale) npc.npcs.zhujiale = {
      id: 'zhujiale', name: '朱嘉乐', full: '朱嘉乐', color: 0x58b6e6, hair: 'short', hairColor: 0x0f3453,
      accessories: [], outfit: 0xbfe8d8, outfitStyle: 'tee', height: 1.03, eye: 'happy',
      idle: ['hop', 'arms', 'look'], voice: '嗓门贼大、一刻也闲不住',
      bio: '五（3）班最坐不住的男生。爱起哄、爱接话，被老师点名次数全班第一。'
    };
    if (!npc.npcs.liyuxin) npc.npcs.liyuxin = {
      id: 'liyuxin', name: '李雨欣', full: '李雨欣', color: 0x3f92cc, hair: 'ponytail', hairColor: 0x113a5a,
      accessories: ['hairpin_yellow'], outfit: 0xffd6e4, outfitStyle: 'child', height: 0.96, eye: 'capsule',
      idle: ['lookhand', 'look', 'hair'], voice: '清亮、倔强、有主见',
      bio: '五（3）班学习委员。平时话不多，字写得最工整，发起火来谁都拦不住。'
    };
  })();
  function mkLines(lines) {
    var out = [];
    (lines || []).forEach(function (l) {
      if (typeof l === 'string') { out.push({ who: '', name: '旁白', text: l, kind: 'narr' }); return; }
      if (l && typeof l === 'object' && !Array.isArray(l)) {
        var n = {
          who: NAME2ID[l.name] || l.who || '', name: l.name || '旁白', text: l.text || '',
          kind: l.kind || (l.name === '旁白' ? 'narr' : 'say'), tag: l.tag || ''
        };
        if (l.opts) n.opts = l.opts.slice();
        if (l.next !== undefined) n.next = l.next;
        if (l.cb) n.cb = l.cb;
        if (l.emo) n.emo = l.emo;
        if (l.pose) n.pose = l.pose;
        if (l.hop) n.hop = l.hop;
        if (l.sfx) n.sfx = l.sfx;
        out.push(n); return;
      }
      var name = l[0], text = l[1], kind = l[2] || (name === '旁白' ? 'narr' : (name === '小方' && l[3] === 'thought' ? 'thought' : 'say'));
      if (name === '小方' && l[3] === 'thought') kind = 'thought';
      var tn = { who: NAME2ID[name] || '', name: name, text: text, kind: kind };
      if (l[2] === 'thought') tn.kind = 'thought';
      if (l[3] && typeof l[3] === 'object') { // ['林老师', '……', 'say', { emo:'angry', pose:'wave', hop:1 }]
        if (l[3].kind) tn.kind = l[3].kind;
        if (l[3].emo) tn.emo = l[3].emo;
        if (l[3].pose) tn.pose = l[3].pose;
        if (l[3].hop) tn.hop = l[3].hop;
        if (l[3].cb) tn.cb = l[3].cb;
      }
      out.push(tn);
    });
    // 用 tag 定位选项跳转与下一句，写剧情时不用数行号
    var tags = {};
    out.forEach(function (n, i) { if (n.tag) tags[n.tag] = i; });
    out.forEach(function (n) {
      if (typeof n.next === 'string' && tags[n.next] !== undefined) n.next = tags[n.next];
      if (n.opts) n.opts.forEach(function (o) { if (typeof o.go === 'string' && tags[o.go] !== undefined) o.goto = tags[o.go]; });
    });
    return out;
  }
  var B1 = [];
  function ch(def) { B1.push(def); }
  // U：走到某个点按 E 触发一段对话（可带一二三选项）——「坐下 / 摸摸 / 递东西」都用它
  // 第 6 个参数 cast 可给这一步单独指定在场人物站位（覆盖章节 cast），如 [{id:'zhujiale', lx:2.3, lz:2.0, ry:2.1}]
  function U(l, label, text, hintOrLines, maybeLines, cast) {
    var lines = Array.isArray(hintOrLines) ? hintOrLines : (maybeLines || []);
    var hint = Array.isArray(hintOrLines) ? '' : (hintOrLines || '');
    var o = { k: 'use', loc: l, label: label, text: text, hint: hint, lines: lines };
    if (cast) o.cast = cast;
    return o;
  }
  // 环岛线：剧情里的“坐车”直接接到下一站站台（真实列车随时可以在站台自己坐）
  function jumpTo(stationId, where, msg) {
    return function () {
      var tr = XF.world && XF.world.transit;
      if (!tr || !tr.stations) return;
      var s = null;
      for (var i = 0; i < tr.stations.length; i++) if (tr.stations[i].id === stationId) s = tr.stations[i];
      if (!s) return;
      if (where === 'lobby' && s.lobby) {
        var ly = (XF.world && XF.world.terrain && XF.world.terrain.heightAt) ? XF.world.terrain.heightAt(s.lobby.x, s.lobby.z) + 0.14 : 0.26;
        XF.player.teleport(s.lobby.x, ly, s.lobby.z, 0, true);
      } else XF.player.teleport(s.px, tr.PLAT_Y + 0.16, s.pz, 0, true);
      if (XF.ui && XF.ui.hud && msg) XF.ui.hud.toast(msg, 2400);
      if (XF.player && XF.player.snapCamera) XF.player.snapCamera();
    };
  }
  function hideNpc(id) { return function () { var N = XF.actors && XF.actors.npc; if (N && N.get && N.get(id)) N.setVisible(id, false); }; }
  // 临时把某个 NPC 摆到剧情现场
  function placeNpc(id, x, z, ry, y) {
    return function () {
      var N = XF.actors && XF.actors.npc;
      if (N && N.place && N.get && N.get(id)) { N.place(id, x, z, ry || 0, y === undefined ? 0.06 : y); N.setVisible(id, true); }
    };
  }
  // 就近传送（出站、到家门口等），按地形自动落位
  function goTo(x, z, msg, ry, y) {
    return function () {
      var P0 = XF.player; if (!P0) return;
      var I = XF.world && XF.world.interiors;
      if (I && I.current && I.exit) { try { I.exit(true); } catch (e) { } }
      var SKY = XF.world && XF.world.skycity;
      var yy = y;
      if (yy === undefined) {
        var KD = XF.world && XF.world.kangdao;
        if (SKY && SKY.contains && SKY.contains(x, z)) yy = SKY.floorAt(x, z) + 0.1;
        else if (KD && KD.gy && x < -7600) yy = KD.gy(x - KD.x, z - KD.z) + 0.14;
        else yy = (XF.world.terrain && XF.world.terrain.heightAt) ? XF.world.terrain.heightAt(x, z) + 0.14 : 0.24;
      }
      P0.teleport(x, yy, z, ry || 0, true);
      if (XF.ui && XF.ui.hud && msg) XF.ui.hud.toast(msg, 2600);
      if (P0.snapCamera) P0.snapCamera();
    };
  }
  // 室内本地坐标 → 世界坐标（运行时按室内 origin 解析；PL 的室内锚点也走这里）
  function roomWorld(l) {
    if (!l || !l.room) return l;
    var I = XF.world && XF.world.interiors, d = I && I.list ? I.list[l.room] : null;
    if (d && d.origin) return { x: d.origin.x + (l.lx || 0), z: d.origin.z + (l.lz || 0), y: l.y !== undefined ? l.y : 0.12, room: l.room };
    return { x: l.lx || 0, z: l.lz || 0, y: l.y !== undefined ? l.y : 0.12, room: l.room };
  }
  // 临时演员就位：按角色 id 叫出来（没有就现场 spawn），摆到室内锚点/相对偏移处
  function castAt(id, l, ry, opt) {
    opt = opt || {};
    return function () {
      var N = XF.actors && XF.actors.npc; if (!N || !N.place) return;
      var A = XF.actors;
      if (!N.get(id)) {
        if (!A || !A.createFromProfile || !XF.engine || !XF.engine.scene) return;
        try {
          var prof = XF.data.npc.byId(id) || { name: id };
          var rec = N.spawn(XF.engine.scene, id, 0, 0, { ry: 0, y: 0.06, actor: A.createFromProfile(id), label: prof.name || id });
          rec.hidden = true; rec.group.visible = false;
        } catch (e) { return; }
      }
      var ll = typeof l === 'string' ? PL[l] : l;
      var w = roomWorld(ll);
      N.place(id, w.x, w.z, ry === undefined ? 0 : ry, w.y === undefined ? 0.06 : w.y);
      N.setVisible(id, true);
      var r2 = N.get(id);
      if (r2 && r2.actor) { try { if (r2.actor.setEmotion) r2.actor.setEmotion(opt.emo || 'normal'); if (r2.actor.setPose) r2.actor.setPose(opt.pose || 'idle'); } catch (e) { } }
    };
  }
  // 走进某间室内（把玩家送进教室并落到本地坐标）
  function enterRoom(room, lx, lz, ry) {
    return function () {
      var P0 = XF.player, I = XF.world && XF.world.interiors; if (!P0 || !I || !I.enter) return;
      var d = I.list && I.list[room], org = (d && d.origin) || { x: 0, z: 0 };
      if (!I.current || I.current.id !== room) I.enter(room);
      P0.teleport(org.x + (lx || 0), 0.16, org.z + (lz || 0), ry || 0, true);
      if (P0.snapCamera) P0.snapCamera();
    };
  }
  // 章内自由探索步骤 R：loc 处是“回到主线”的标记；spots 为可选互动点（loc 锚点 或 相对 loc 的 dx/dz）
  function R(l, text, hint, cfg) {
    cfg = cfg || {};
    return { k: 'roam', loc: l, text: text, hint: hint || '', spots: cfg.spots || [], backLabel: cfg.back || '回到主线', backLines: cfg.backLines || [], r: cfg.r, cast: cfg.cast };
  }

  ch({ t: '方岛，我们来啦！', sub: '中央车站 → 栖霞17号', time: [8, 55], wx: 'sunny', start: 'family', reward: 80,
    introText: '走出中央车站，穿过安检大厅去和接站的爸妈会合',
    intro: [['旁白', '水晶碗穹顶高得有些吓人，清晨的阳光被滤成均匀柔和的乳白色，照亮每一个角落，却又不刺眼。'], ['旁白', '小方背着洗得发白的旧背包，牵着方琪，跟着方佳走出出站通道。空气里是消毒水、面包和一点点海的味道。'], ['方琪', '哥哥你看！那个大大的玻璃碗——上面写着方岛中央车站！'], ['小方', '爸、妈在那边。', 'thought']],
    steps: [
      U('family', '走到出站口，和爸妈抱一下', '接站人群最前面，妈妈正踮着脚朝这边挥手。', [
        ['旁白', '还没走到闸机，小方就一眼看到接站人群最前面的两个身影。爸爸换下了那身旧工装，穿着挺括不少的深蓝色外套；妈妈头发梳得整整齐齐，眼睛已经红了。'],
        ['妈妈', '到了就好……到了就好……路上累不累？有没有不舒服？'],
        ['方琪', '妈妈！爸爸！我们坐了好——长好快的车！还在海底看到大鱼了！'],
        ['爸爸', '（大手拍了拍你的肩膀）长高了。'],
        ['小方', '爸爸的外套是新的。', 'thought'],
        { name: '旁白', text: '妈妈一只手抱着方琪，另一只手还空着，在等你。', opts: [
          { t: '先扑进妈妈怀里', go: 'a' },
          { t: '先问爸爸：车停在哪？', go: 'b' },
          { t: '把方琪往前一推，让她先说', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '哎，我的小方。瘦了。回家给你炖菜，方岛的根茎甜。', next: 'z' },
        { tag: 'b', name: '爸爸', text: '停车场，最东边那排。放心，你妈早把路线背下来了。', next: 'z' },
        { tag: 'c', name: '方琪', text: '我先说！我先说！我们在云上面飞！还有乌龟！', next: 'z' },
        { tag: 'z', name: '方佳', text: '别堵在通道口，后面的人过不去了。走吧，回家。' },
        ['旁白', '一家人挤在一起往出站口走。海风从门外吹进来，带着一点咸咸的、崭新的味道。']
      ]),
      U('stationLot', '走到站后停车场——车就挑在崖壁上', '绕过车站西侧（或东侧）走到站后，抬头就是挑在崖壁上的露天停车场；护栏外是直落的海。', [
        ['旁白', '停车场挑在站后的崖壁上，一排排车辆安静停着。护栏外面，海浪一下一下拍在崖脚，风带着咸味。'],
        ['爸爸', '这边，最东边那排。你妈昨晚还特意来看过车位。'],
        ['方琪', '哇——车车停在海边！会不会掉下去呀？'],
        ['妈妈', '不会，傻孩子。来，上车，我们回家。'],
        ['旁白', '方佳拉开后座车门，把行李塞进去。白色小车轻轻一震，浮起，沿着崖边车道驶出停车场。'],
        ['旁白', '车窗外，海面和城市一起往后退。导航提示音响起：前往栖霞社区 17 号。']
      ]),
      G('home', '跟家人回栖霞 17 号——海边的新家', '坐爸爸的车回家。新家在栖霞社区 17 号，一栋浅米色石材配深棕色木料的双层小别墅。'),
      U('hall', '推开新家的入户门，站在玄关', '门锁是电子感应的，爸爸用识别器贴了一下。', [
        ['旁白', '门“嘀”一声轻响，自动向内打开。一股崭新的、混着木材和淡淡油漆味的空气涌出来——中间还夹着一丝极其熟悉的味道。'],
        ['爸爸', '车库在左手边，以后车就睡这儿。'],
        ['方琪', '哇塞！车车睡觉的房间！'],
        ['方佳', '（换鞋）玄关够大，鞋柜也装好了。'],
        { name: '小方', text: '客厅连着餐厅，落地窗外面是后院。先去哪儿看看？', opts: [
          { t: '去客厅，沙发上好像放着什么', go: 'a' },
          { t: '先上楼，看看我的房间', go: 'b' },
          { t: '绕到后院，看那棵大榕树', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '沙发上摊着几个颜色熟悉、甚至有些陈旧的靠垫，沙发背上还搭着一条花纹眼熟的毯子。', next: 'z' },
        { tag: 'b', name: '旁白', text: '楼梯扶手光滑，踩上去发出轻微的声响。二楼走廊尽头有一扇朝南的门。', next: 'z' },
        { tag: 'c', name: '旁白', text: '落地窗外是一片小草坪，一棵大榕树，一个小沙堆，沙堆旁边是一个还没灌水的游泳池。', next: 'z' },
        { tag: 'z', name: '小方', text: '家。真的是家了。', kind: 'thought' }
      ]),
      U('homesofa', '在客厅沙发上坐下，摸摸那几个旧靠垫', '沙发靠背上的毯子，花纹有点眼熟。', [
        ['旁白', '你陷进沙发里，那几个靠垫就堆在手边。布料的颜色熟悉得让人眼睛发酸。'],
        ['小方', '这是……家里带来的？', 'thought'],
        ['妈妈', '一路都背着呢。你爸说，能带的东西不多，就带最舍不得的。'],
        ['爸爸', '靠垫轻。毯子也轻。'],
        ['方琪', '（扑到沙发另一头）我的小枕头也在！'],
        { name: '旁白', text: '你要怎么回应？', opts: [
          { t: '把靠垫抱在怀里，不说话', go: 'a' },
          { t: '问妈妈：一路上累不累？', go: 'b' },
          { t: '笑她：这靠垫真够旧的', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '布料洗得发软，边角有一处被妈妈补过。你把脸埋进去，闻到一点旧阳光的味道。', next: 'z' },
        { tag: 'b', name: '妈妈', text: '累。可抱着这些东西，就不觉得是在逃难，倒像是在搬家。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '旧是旧了点，靠着舒服。新的哪有这个贴心。', next: 'z' },
        { tag: 'z', name: '方佳', text: '妈，别站着了。让小方先上楼看看他的房间。' }
      ]),
      V('yard', '绕到后院看看：小草坪、大榕树、小沙堆和泳池', '从一楼客厅的落地窗望出去就是后院。', '后院的草坪刚修剪过，大榕树投下一地晃动的光斑，游泳池还没灌水。'),
      U('yard', '在榕树下待一会儿', '后院的草坪刚修剪过，空气里是青草被割断后的味道。', [
        ['旁白', '后院比从窗里看着更大。草坪刚修剪过，大榕树的树冠遮住了半个院子。'],
        ['方琪', '（一脚踩进沙堆）这是我的工地！'],
        ['妈妈', '（站在台阶上）泳池还没灌水，等管道验收。'],
        ['爸爸', '明年夏天就能游了。方岛的夏天长。'],
        { name: '旁白', text: '你想做点什么？', opts: [
          { t: '问爸爸：海边能不能游泳？', go: 'a' },
          { t: '蹲下去帮方琪挖沙', go: 'b' },
          { t: '抬头看看这棵大榕树', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '能。退潮的时候水浅。带方琪去，别走太远。', next: 'z' },
        { tag: 'b', name: '方琪', text: '哥哥你挖这边！这边是护城河！', next: 'z' },
        { tag: 'c', name: '旁白', text: '风一过，整棵树都在响。叶子缝隙里漏下来的光，一块一块地落在你和方琪身上。', next: 'z' },
        { tag: 'z', name: '妈妈', text: '差不多该收拾东西了，都上来吧。' }
      ]),
      G('room', '上二楼，推开那扇属于小方和方琪的房门', '上楼梯，走廊右手边就是小方 & 方琪的房间。'),
      U('roombed', '爬上上铺，坐一会儿', '进门左手边就是上下铺，小方睡上铺，方琪睡下铺。', [
        ['旁白', '朝南的房间，阳光充足。靠墙的上下铺是新打的，木料还带着淡淡的松香味。'],
        ['小方', '上铺……是我的。', 'thought'],
        ['旁白', '你爬上去。上铺铺着那条蓝底白星星的床单——洗得有些发白，角上还有一道小时候勾破、后来被妈妈细针密线补好的痕迹。'],
        ['小方', '这条床单，我以为丢了。', 'thought'],
        ['旁白', '被子是暖黄色的，被面上是妈妈亲手绣的、略显稚拙的方族平安纹。'],
        { name: '旁白', text: '你坐在上铺，想做点什么？', opts: [
          { t: '躺下来，盯着天花板看一会儿', go: 'a' },
          { t: '伸手摸摸那块补丁', go: 'b' },
          { t: '冲楼下喊方琪上来', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '天花板上是新装的吸顶灯，光很软。你躺着，忽然觉得那根一直绷着的弦，松了。', next: 'z' },
        { tag: 'b', name: '旁白', text: '补丁的针脚歪歪扭扭，是妈妈的手艺。你摸了两下，指尖有点发烫。', next: 'z' },
        { tag: 'c', name: '方琪', text: '（噔噔噔跑上来）哥哥！下面那个床是我的吗？我的手办也在耶！', next: 'z' },
        { tag: 'z', name: '妈妈', text: '（站在门口）上铺给你留着，方琪睡下铺，怕她爬上爬下摔着。' }
      ]),
      U('roomwin', '走到窗边，拉开百叶窗', '朝南的落地窗，外面就是方岛的街和海。', [
        ['旁白', '阳光毫无遮挡地涌进来。街道干净整洁，两旁是叶片宽大油绿的植物；更远处，能看见一片蔚蓝的海平面。'],
        ['小方', '一切都是新的。陌生的。', 'thought'],
        ['方佳', '（靠在门边）朝南，采光好。写作业别老对着墙。'],
        { name: '旁白', text: '你要说什么？', opts: [
          { t: '说一句：好亮', go: 'a' },
          { t: '问：姐姐的房间在哪？', go: 'b' },
          { t: '拉方琪一起看海', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '方岛的太阳比王国烈。下午记得拉窗。', next: 'z' },
        { tag: 'b', name: '方佳', text: '（顿了一下）一楼那间小书房。别乱翻我东西。', next: 'z' },
        { tag: 'c', name: '方琪', text: '哇——那是海吗？哥哥我们什么时候去沙滩！', next: 'z' },
        { tag: 'z', name: '小方', text: '这里有海。真的有海。', kind: 'thought' }
      ]),
      U('roomdoor', '和倚在门边的家人说说话', '妈妈、爸爸、方佳和方琪都在门口看着你。', [
        ['妈妈', '朝南的房间，阳光充足吧？'],
        ['爸爸', '这就是咱们的新家了。'],
        ['方佳', '书包先放着，明天再收拾。'],
        ['方琪', '哥哥，我能不能睡上铺？'],
        { name: '小方', text: '他们都在等你说点什么。', kind: 'thought', opts: [
          { t: '大声说：我们到家了！', go: 'a' },
          { t: '很小声地说', go: 'b' },
          { t: '把方琪抱起来', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你的声音在走廊里荡了一下。妈妈的眼圈又红了，爸爸转过身去，假装看窗外。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你说得很轻，可他们全听见了。没有人说话，只是都笑了。', next: 'z' },
        { tag: 'c', name: '方琪', text: '放我下来！我又不是小孩子了——好吧我是。', next: 'z' },
        { tag: 'z', name: '小方', text: '从今天起，这里就是家了。', kind: 'thought' }
      ]),
      C('homefront', 3, '乔迁包裹', '把院门口还没拆的三个乔迁包裹搬进玄关', '三个包裹散在院门到街边之间，走近就能搬起。'),
      U('hall', '在玄关把包裹拆开', '纸箱上还盖着老家的旧邮戳。', [
        ['旁白', '三个纸箱在玄关摊开。胶带有点脆了，一撕就断。'],
        ['爸爸', '都是些舍不得扔的东西。'],
        { name: '旁白', text: '先拆哪个？', opts: [
          { t: '贴着“易碎”的那个', go: 'a' },
          { t: '写着你名字的那个', go: 'b' },
          { t: '让方琪自己挑', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '里面是一盏旧台灯，灯罩边缘有一道磕碰。你记得它一直摆在旧家的书桌上。', next: 'z' },
        { tag: 'b', name: '旁白', text: '里面是一本相册。第一页就是全家在雪山避难所门口的合影，人人都笑得有点勉强。', next: 'z' },
        { tag: 'c', name: '方琪', text: '这个！这个！——是我的手办！她怎么没摔坏呀！', next: 'z' },
        { tag: 'z', name: '妈妈', text: '别都摊在地上，拆完收进柜子。' }
      ]),
      V('hometable', '妈妈在餐厅摆碗筷，喊你吃饭', '一楼的餐厅连着后院。', '长桌上摆了四副碗筷，还多摆了一副——给你。'),
      U('hometable', '坐在餐桌旁，吃方岛的第一顿晚饭', '窗外天色慢慢暗下来。', [
        ['妈妈', '炖菜。方岛的根茎，甜。尝尝。'],
        ['爸爸', '明天我去能源站报到。你妈带你们熟悉熟悉社区。'],
        ['方佳', '学校下周办入学手续。'],
        ['方琪', '我要坐窗边！'],
        { name: '旁白', text: '第一顿饭，你想说点什么？', opts: [
          { t: '夸妈妈手艺', go: 'a' },
          { t: '说想起奶奶做的菜', go: 'b' },
          { t: '问明天能不能去海边', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '就会说好听的。多吃点。', next: 'z' },
        { tag: 'b', name: '旁白', text: '妈妈的手停了一下。爸爸放下筷子，说：以后都会有的。', next: 'z' },
        { tag: 'c', name: '爸爸', text: '去。海滨路走过去就到，退潮那会儿沙子最细。', next: 'z' },
        { tag: 'z', name: '小方', text: '饭菜是热的。灯是亮的。窗外的海在响。', kind: 'thought' }
      ])
    ],
    end: [['旁白', '海风穿过白色矮栅栏，带着一点咸咸的、崭新的味道。方岛的第一天，才刚刚开始。'], ['小方', '从今天起，这里就是家了。', 'thought']]
  });

  ch({ t: '老朋友与新轨道', sub: '珊瑚湾站 → 环岛线 → 碧波湾', time: [7, 10], wx: 'sunny', start: 'roombed', reward: 90,
    introText: '清晨的第一缕阳光照进百叶窗',
    intro: [['旁白', '百叶窗在崭新的木地板上切出一道道明亮的光栅。小方躺在床上，盯着天花板那盏吸顶灯看了好一会儿，才确定自己真的在方岛。'], ['旁白', '左手上的旧伤已经不会剧痛，只是大幅度活动时，还有一点隐隐的牵拉感。'], ['旁白', '手机在床头柜上“嘀嘀”响了两声。发信人：方方。'], ['小方', '这家伙……', 'thought']],
    steps: [
      U('roombed', '拿起手机，看方方发来的消息', '床头柜上的手机还在亮。', [
        ['方方', '到方岛了不告诉我？！要不是昨晚我妈碰到周阿姨聊天，我还不知道！'],
        ['方方', '今天有空没？带你去转转！我知道你肯定憋坏了！'],
        ['旁白', '消息后面跟着一个咧着嘴大笑的方块表情，眼睛弯成两条缝——方方自己画的，从小用到大。'],
        { name: '旁白', text: '怎么回？', opts: [
          { t: '回：昨天下午才到，去哪？', go: 'a' },
          { t: '回一个“好”', go: 'b' },
          { t: '先不回，放下手机下楼', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '就知道！一小时后，你家门口见！带你去坐环岛线！超——酷！', next: 'z' },
        { tag: 'b', name: '方方', text: '就一个“好”？行吧行吧，一小时后你家门口！', next: 'z' },
        { tag: 'c', name: '旁白', text: '手机又连响三下。方方：别装死！一小时后你家门口见！', next: 'z' },
        { tag: 'z', name: '小方', text: '环岛线？', kind: 'thought' }
      ]),
      U('kitchen', '下楼吃早饭', '一楼的厨房里飘着烤面包和果酱的味道。', [
        ['旁白', '烤面包片、煎蛋，还有一罐颜色橙黄、味道清甜的方岛果酱。'],
        ['妈妈', '方方约你出去？'],
        ['爸爸', '环岛观光线路。倒挂式磁悬浮，不占地面也不占地下。'],
        ['爸爸', '（顿了顿）那玩意儿的设计图稿，是你爹画的。'],
        ['方琪', '哥哥，方方哥哥是不是有那个会发光的滑板？'],
        { name: '旁白', text: '你一边涂果酱，一边……', opts: [
          { t: '追问爸爸设计细节', go: 'a' },
          { t: '谢妈妈给的钱和果酱', go: 'b' },
          { t: '逗方琪：滑板是假的吧', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '磁轨固定在大梁上，车顶钩爪卡进缝隙。说了你也不懂——自己去看。', next: 'z' },
        { tag: 'b', name: '妈妈', text: '钱带够了吗？别乱花。中午回来吃饭吗？', next: 'z' },
        { tag: 'c', name: '方琪', text: '才不是假的！我昨天在窗户看到了！', next: 'z' },
        { tag: 'z', name: '妈妈', text: '注意安全，别去太偏僻的地方，终端保持畅通。' }
      ]),
      G('homefront', '出门赴约', '方方说一小时后到你家门口。'),
      T('fangfang', 'homefront', '在院门口和方方碰头', '栅栏外，一个熟悉的身影正蹲着戳花苗。', [
        ['方方', '小方！好家伙，真来了！（一拳，很轻，避开了左肩）'],
        ['方方', '气色还行！就是好像又瘦了点？在避难所没吃饱？'],
        ['小方', '吃挺好的。你倒是没变，还是这么……精神。'],
        ['方方', '那是！方岛空气好，睡得香！走，带你见识见识方岛真正的“血管”！'],
        { name: '旁白', text: '你要怎么接？', opts: [
          { t: '回敬他一拳', go: 'a' },
          { t: '问他左肩的伤', go: 'b' },
          { t: '问他家搬去哪儿了', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '哎哟！力气见长啊！', next: 'z' },
        { tag: 'b', name: '方方', text: '（笑容收了半秒）……早好了。走啦走啦。', next: 'z' },
        { tag: 'c', name: '方方', text: '隔壁山头！拐个弯就到。晚上来我家吃饭？我妈念叨一晚上了。', next: 'z' },
        { tag: 'z', name: '方方', text: '环岛线，走！' }
      ]),
      G('coral', '跟方方走去珊瑚湾站', '银灰色外壳的车站，入口处有发光的标识。'),
      U('coralLobby', '在自动售票机上买票、刷卡', '站厅里挑高很高，还是那种乳白色的光。', [
        ['旁白', '珊瑚湾站只是环岛线众多车站之一。自动售票机前排着不长的队，不少是带着好奇张望的游客。'],
        ['方方', '用你妈早上给你绑定的终端，贴一下就行。'],
        ['旁白', '你学着他的样子把终端贴上感应区。屏幕亮起，跳出一张泛着珍珠光泽的透明卡片。'],
        { name: '旁白', text: '你盯着那张卡片……', opts: [
          { t: '问：卡里还有多少钱？', go: 'a' },
          { t: '问：这卡能坐多远？', go: 'b' },
          { t: '什么也不问，收进口袋', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '我妈给你充了五十，够你坐一整天。', next: 'z' },
        { tag: 'b', name: '方方', text: '环岛一圈都能坐。想下车就下车，站台随便逛。', next: 'z' },
        { tag: 'c', name: '方方', text: '收好啊！丢了要重新绑定，可麻烦了。', next: 'z' },
        { tag: 'z', name: '方方', text: '走，过闸机。' }
      ]),
      U('coralGate', '在闸机刷卡进站', '一排闸机，绿灯亮起闸翼才抬。', [
        ['旁白', '你把终端贴上去。闸机绿灯亮起，闸翼无声滑开。'],
        ['方方', '站台在十二米以上，得上去。楼梯是应急通道，平时都坐扶梯或电梯。'],
        ['小方', '十二米。', 'thought']
      ]),
      U('coralStair', '上到 L4 观景站台', '电梯、扶梯、楼梯，三条路。', [
        ['方方', '电梯稳，扶梯快，楼梯嘛……锻炼身体。'],
        { name: '旁白', text: '你选哪条？', opts: [
          { t: '坐电梯', go: 'a' },
          { t: '乘扶梯', go: 'b' },
          { t: '走楼梯', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '电梯门无声打开，里面已经有两三个游客。楼层灯一路跳到“L4-观景平台”。', next: 'z' },
        { tag: 'b', name: '旁白', text: '扶梯缓缓上行，玻璃罩外的街道一点点落到脚下，风从缝隙里钻进来。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你一级一级走上去。到顶的时候腿有点酸，方方已经站在平台上冲你挥手。', next: 'z' },
        { tag: 'z', name: '方方', text: '到了。看那边。' }
      ]),
      V('coralPlat', '看一列倒挂式磁悬浮滑进站', '站在黄线以内，看清列车往哪个方向来。', '没有铁轨，没有枕木，只有一根直径超过两米的银灰色大梁悬在空中；车厢顶部伸出的钩爪，严丝合缝地卡在梁底的发光缝隙里。'),
      U('coralPlat', '看清方向，上车抢靠海的位置', '车门在站台一侧，整面向上滑开。', [
        ['旁白', '银白色的车厢贴着大梁滑进来。没有轮子，没有摩擦声，只有一种低沉的、仿佛能量流动的嗡鸣。'],
        ['方方', '钩爪里是超导线圈，通电产生磁场，同性相斥——车就“挂”在梁下面。'],
        ['旁白', '阳光在那层光滑的外壳上流淌。某种冰冷的东西忽然攥住你的胃——那银色，那悬空，那无声的力量感……'],
        ['小方', '不是蓝石。是列车。只是列车。', 'thought'],
        ['方方', '（小声）小方？'],
        { name: '旁白', text: '你要怎么回答？', opts: [
          { t: '说“没事，就是第一次见”', go: 'a' },
          { t: '老实说“有点怕”', go: 'b' },
          { t: '什么也不说，先上车', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '理解。我刚来也看傻了。看多了就跟坐公交似的。', next: 'z' },
        { tag: 'b', name: '方方', text: '（没有追问，只是用力拍了拍你的后背）那咱坐里面那侧。', next: 'z' },
        { tag: 'c', name: '旁白', text: '方方没说话，只是拉着你穿过站台门，把你按在靠海的座位上。', next: 'z' },
        { tag: 'z', name: '方方', text: '坐这儿！这边看海景绝了！' }
      ]),
      U('coralPlat', '在车上和方方聊天，看窗外的方岛之眼', '几乎从地板延伸到车顶的弧形玻璃。', [
        ['旁白', '列车滑出站台，离地二十多米。右侧是无边无际的海，左侧是层层叠叠的城市。'],
        ['方方', '（掏出两个纸包）我妈早上烤的“方岛卷”，尝尝。本地一种根茎做的粉。'],
        ['旁白', '淡紫色的螺旋面点，外皮微酥，内里柔软，有种清甜的、类似芋头的味道。'],
        ['小方', '好吃。'],
        ['旁白', '列车转过一个舒缓的弯道。城市中心，一座银蓝色的螺旋塔刺向天空，塔身中上部环着一圈透明观景舱。'],
        ['方方', '方岛之眼。三百一十八米。'],
        ['小方', '方方，你说……他们真的不准备建那个了吗？'],
        { name: '旁白', text: '你想说的是——', opts: [
          { t: '“我不想被立成雕像”', go: 'a' },
          { t: '“你觉得方岛怎么样？”', go: 'b' },
          { t: '什么也不说，看塔', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '你做得对。真要立个雕像，每天路过还得给自己行礼，多傻。', next: 'z' },
        { tag: 'b', name: '方方', text: '挺好的啊！虽然还在建，人也杂，但有股劲儿——一切都会更好。', next: 'z' },
        { tag: 'c', name: '旁白', text: '方方也没说话，陪你一起看。塔尖在阳光里亮得有点不真实。', next: 'z' },
        { tag: 'z', name: '方方', text: '走，下车！再慢一点，午休的工人大军就要把窗口淹没了。', cb: jumpTo('biwowan', 'plat', '环岛线 · 碧波湾站到了') }
      ]),
      V('biwoPlat', '在碧波湾站下车，海风扑面', '站台连着一条长长的空中廊桥。', '海风更加直接地扑面而来，带着鲜活的气息。脚下的廊桥坚固平稳，右侧栏杆外是波光粼粼、无边无际的蔚蓝。'),
      U('canteen', '跑过空中廊桥，去轨道食堂', '建在海岸岩壁上的、造型像展开贝壳的多层建筑。', [
        ['旁白', '站台连着一条长长的空中廊桥，尽头就是“轨道食堂·碧波湾店”。已经能看到不少方在廊桥上走动，说笑声隐隐传来。'],
        ['方方', '快！窗口在二楼！'],
        { name: '旁白', text: '你怎么跑？', opts: [
          { t: '跟着方方一路冲', go: 'a' },
          { t: '停下来看一眼海', go: 'b' },
          { t: '边跑边问他煎饼到底多好吃', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '快点快点！人来了！', next: 'z' },
        { tag: 'b', name: '旁白', text: '海风把咸味直接按在你脸上。你忽然想起，自己在天空王国从来没有见过海。', next: 'z' },
        { tag: 'c', name: '方方', text: '刷特制酱！现摊的！外脆里软！', next: 'z' },
        { tag: 'z', name: '小方', text: '来了来了。', kind: 'thought' }
      ]),
      W('canteen', '和方方一起排队抢海藻煎饼', '午休的工人大军快到了，按 E 跟着队伍往前挪。', 6, '排队取餐', '窗口的阿姨手脚飞快，煎饼在铁板上滋啦一声，刷上深色的酱。'),
      U('canteen', '咬一口刚出炉的海藻煎饼', '纸包还烫手。', [
        ['旁白', '热腾腾的煎饼被纸包着塞进你手里。方方已经一口咬掉半个，烫得直哈气。'],
        ['方方', '怎么样！好吃吧！'],
        { name: '旁白', text: '你的评价是——', opts: [
          { t: '“好吃，真好吃”', go: 'a' },
          { t: '“有点咸，但是香”', go: 'b' },
          { t: '伸手去换他手里那半个', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '我就说吧！我在方岛吃了一个月都没腻。', next: 'z' },
        { tag: 'b', name: '方方', text: '咸才对！海边出汗多，得补盐。', next: 'z' },
        { tag: 'c', name: '方方', text: '不给！你自己那份都快吃完了！', next: 'z' },
        { tag: 'z', name: '小方', text: '海是蓝的，天是亮的。一切都真实得不像真的。', kind: 'thought' }
      ]),
      U('canteen', '坐环岛线回栖霞社区', '吃饱了，沿着廊桥走回站台。', [
        ['方方', '吃饱了就走，回去还能赶上午后的太阳。'],
        ['旁白', '回程的列车里人少了些。你靠着窗，看着海岸线慢慢退远。'],
        ['方方', '明天带你去见更多！社区活动中心、学校，还有——反正多着呢。'],
        ['小方', '嗯。'],
        { name: '旁白', text: '你靠在椅背上，觉得有点困。', opts: [
          { t: '把剩下的方岛卷分他一半', go: 'a' },
          { t: '问他明天几点', go: 'b' },
          { t: '闭眼睡一会儿', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '好兄弟！', next: 'z' },
        { tag: 'b', name: '方方', text: '九点！不许赖床！', next: 'z' },
        { tag: 'c', name: '旁白', text: '你闭着眼，听着车轮下低沉的嗡鸣——这一次，它听起来像白噪音。', next: 'z' },
        { tag: 'z', name: '旁白', text: '列车减速，珊瑚湾站的站台在窗外亮起来。', cb: jumpTo('community_station', 'lobby', '环岛线 · 回到珊瑚湾站') }
      ]),
      G('homefront', '和方方在社区路口道别', '回栖霞社区街道。')
    ],
    end: [['方方', '明天见！别又一个人憋着不出来！'], ['小方', '方岛的第一天，才刚刚开始。', 'thought']]
  });

  ch({ t: '饭菜杀方案', sub: '方方家客厅 → 玲阅的“大餐”', time: [14, 20], wx: 'sunny', start: 'fangfang', reward: 90,
    introText: '去方方家做客，玲阅姐姐说要下厨',
    intro: [['旁白', '午后的阳光透过方方家客厅那扇巨大的落地窗，在地板上铺开一片明亮的光斑。客厅里很凉爽，空调送出均匀的微风，带着点清洁剂的淡香。'], ['方方', '进来进来！拖鞋随便穿！'], ['小方', '（站在玄关）你家……挺大的。', 'thought']],
    steps: [
      U('ffhall', '换上拖鞋，走进方方家的客厅', '玄关右边就是客厅，正对着一块几乎占满整面墙的大屏。', [
        ['旁白', '客厅对面，几乎占据整面墙的，是一块巨大的屏幕，边框极窄，此刻暗着，像一块黑曜石板。'],
        ['方方', '怎么样，够大吧？我爸咬牙买的，“家庭沉浸式娱乐系统核心显示屏”——反正他是这么说的。'],
        ['旁白', '他从厨房拿了两罐冒着凉气的橙色汽水过来，罐身上凝着细密的水珠。'],
        { name: '旁白', text: '你接过汽水……', opts: [
          { t: '先问：你爸妈呢？', go: 'a' },
          { t: '先拉开喝一口', go: 'b' },
          { t: '先夸那块大屏', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '我爸实验室下午有会，我妈在楼上书房赶报告。正好，清净。', next: 'z' },
        { tag: 'b', name: '旁白', text: '甜滋滋的，气泡在嘴里炸开。避难所后期，这种“奢侈”的饮料很少见了。', next: 'z' },
        { tag: 'c', name: '方方', text: '等会儿咱们找个电影看！新出的《深空矿工历险记3》，特效超棒。', next: 'z' },
        { tag: 'z', name: '小方', text: '避难所里没有这种东西。', kind: 'thought' }
      ]),
      U('ffsofa', '在宽大柔软的布艺沙发上坐下', '沙发对面就是大屏。', [
        ['旁白', '你把自己陷进沙发里，身体陷进去一小半，有点不习惯这种过于柔软的包裹感。'],
        ['方方', '（一屁股坐到旁边，沙发弹性很好地晃了两下）咱们看什么？喜剧？动作片？还是探险纪录片？'],
        { name: '旁白', text: '选片时间——', opts: [
          { t: '看那部《深空矿工历险记3》', go: 'a' },
          { t: '看海底探险动画片', go: 'b' },
          { t: '“都行，你挑”', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '有眼光！听说矿洞里那段音效能把人吓一跳！', next: 'z' },
        { tag: 'b', name: '方方', text: '行啊，反正画面漂亮。', next: 'z' },
        { tag: 'c', name: '方方', text: '那我挑了！不好看别怪我。', next: 'z' },
        { tag: 'z', name: '旁白', text: '屏幕亮起，预告片的配乐在客厅里铺开。就在这时，楼梯上传来轻微的脚步声。' }
      ]),
      T('lingyue', 'ffsofa', '和从楼上下来的玲阅姐姐打招呼', '一个戴着细边框眼镜的身影正从二楼走下来。', [
        ['旁白', '她比方佳看起来稍微高挑一点，穿着简单的浅灰色居家服，手里拿着一个透明玻璃水杯。看到客厅里的你，脚步顿了一下，随即眼角弯了弯。'],
        ['玲阅', '方方，有朋友来？'],
        ['方方', '姐！你醒啦？介绍一下，这是我最好的哥们，小方！刘小方！今天刚搬来隔壁街！'],
        ['方方', '小方，这是我姐，周玲阅！'],
        ['小方', '玲阅姐姐好。'],
        ['玲阅', '小方你好，欢迎来玩。在方岛还适应吗？'],
        { name: '旁白', text: '你要说什么？', opts: [
          { t: '“还好，就是有点陌生。”', go: 'a' },
          { t: '“姐姐你是不是认识我姐？”', go: 'b' },
          { t: '“方方说你们家能收到海上的信号？”', go: 'c' }
        ] },
        { tag: 'a', name: '玲阅', text: '刚来都这样。我刚到方岛那阵，晚上睡觉都觉得床太软，不踏实。', next: 'z' },
        { tag: 'b', name: '玲阅', text: '（推了推眼镜）你是方佳的弟弟？我们大学同宿舍，住了两年。', next: 'z' },
        { tag: 'c', name: '玲阅', text: '能。风大的时候会断，不过方岛的基础设施比王国新多了。', next: 'z' },
        { tag: 'z', name: '方方', text: '她们是大学同学！同专业！同宿舍！你居然不知道？' }
      ]),
      T('lingyue', 'ffsofa', '听玲阅姐姐说“我给你们做晚饭吧”', '玲阅把水杯放到桌上，眼睛忽然亮了一下。', [
        ['玲阅', '你们晚上在家吃饭吗？'],
        ['方方', '吃啊！妈说晚上简单吃点，她报告写完估计累瘫了。'],
        ['玲阅', '（不赞同地摇头）外卖多不健康。正好，我今天下午没网课，材料也都有。要不……我给你们做晚饭吧？'],
        ['旁白', '她说这话时，脸上是一种含蓄但隐约带着小得意的笑，眼镜片后的眼睛亮晶晶的。'],
        { name: '旁白', text: '与此同时，你身边的方方，身体几不可察地僵了一下。', opts: [
          { t: '高高兴兴地答应', go: 'a' },
          { t: '先看看方方的表情', go: 'b' },
          { t: '客气一下：太麻烦姐姐了', go: 'c' }
        ] },
        { tag: 'a', name: '小方', text: '真的吗？谢谢玲阅姐姐！', next: 'z' },
        { tag: 'b', name: '旁白', text: '方方的手迅速从你肩上收了回来，眼睛瞪得溜圆，脸上写满难以置信和一种近乎惊恐的情绪。', next: 'z' },
        { tag: 'c', name: '玲阅', text: '不麻烦。小方第一次来我们家，吃外卖像什么话。', next: 'z' },
        { tag: 'z', name: '玲阅', text: '冰箱里还有鸡肉和青菜，好像还有点新鲜的蕨菜根。一个多小时就好。' }
      ]),
      T('fangfang', 'ffsofa', '问方方为什么一副要逃难的样子', '方方已经站起来了，语速快得像爆豆子。', [
        ['方方', '姐！做饭多累啊！要不……我们还是等爸带外卖吧？'],
        ['玲阅', '（绕过他往厨房走）妈妈是妈妈，我是我。你们玩你们的，好了叫你们。'],
        ['方方', '不是，姐！我……我突然想起我还有点事！观察日志！我还没写！'],
        ['小方', '（小声）什么观察日志？今天周六。'],
        ['方方', '（绝望地看你一眼，用近乎悲壮的语气）小方！你……好好坐！电影自己挑！'],
        ['方方', '玲阅姐的晚餐，你……你好好品尝啊！一定！要！认真！品尝！别忘了告诉我……感受！'],
        { name: '旁白', text: '说完他像一阵风冲上二楼，“砰”地关上门。你要——', opts: [
          { t: '追上去问清楚', go: 'a' },
          { t: '留在客厅，等他下来', go: 'b' },
          { t: '先去厨房帮玲阅姐姐', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你跑到楼梯口，只听见楼上传来一声闷闷的：“兄弟，自求多福！”', next: 'z', cb: hideNpc('fangfang') },
        { tag: 'b', name: '旁白', text: '楼上再没有动静。客厅里只剩空调的微风和大屏里的配乐。', next: 'z', cb: hideNpc('fangfang') },
        { tag: 'c', name: '旁白', text: '厨房的磨砂玻璃门关着，里面传来水声，切东西的“笃笃”声。听起来……挺正常的啊？', next: 'z', cb: hideNpc('fangfang') },
        { tag: 'z', name: '小方', text: '玲阅姐姐做饭……有什么问题吗？', kind: 'thought' }
      ]),
      U('fffridge', '打开冰箱，把鸡肉和青菜拿出来递给玲阅', '冰箱在厨房最里面。', [
        ['旁白', '你拉开冰箱门，冷气扑在脸上。鸡肉、青菜、一小袋蕨菜根，还有半盒鸡蛋。'],
        ['玲阅', '（接过食材）谢谢你。你比你姐姐细心——她做实验的时候，试管都能摆成一排歪的。'],
        ['小方', '（愣了一下）玲阅姐姐，你和我姐……很熟吗？'],
        ['玲阅', '（推了推眼镜）我们住一个宿舍两年。一起上课，泡图书馆，做实验。方佳很厉害，尤其是跨学科应用，想法总是很特别。'],
        ['玲阅', '后来……（顿了顿，没有说下去）没想到世界这么小，在方岛还能遇到。'],
        { name: '旁白', text: '你要接着问吗？', opts: [
          { t: '“后来怎么了？”', go: 'a' },
          { t: '“我姐她……很好，就是有点忙。”', go: 'b' },
          { t: '什么也不问，把青菜放到水池里', go: 'c' }
        ] },
        { tag: 'a', name: '玲阅', text: '后来学校就停了。（笑了笑）不说这个。菜洗好了吗？', next: 'z' },
        { tag: 'b', name: '玲阅', text: '那就好。今晚回家，替我跟她问声好。', next: 'z' },
        { tag: 'c', name: '旁白', text: '水龙头开得很大。玲阅在你旁边安静地切着鸡肉，刀落得很慢，像是在量尺寸。', next: 'z' },
        { tag: 'z', name: '玲阅', text: '来，帮我把蕨菜根洗干净，切成细丝。' }
      ]),
      W('ffkitchen', '在料理台上帮玲阅洗菜、切蕨菜根', '在料理台旁按 E 帮忙，切得越细越好。', 6, '洗菜切菜', '蕨菜根被切成一小堆细丝，玲阅认真地点评你的刀工：有点粗，但是很有想法。'),
      U('ffstove', '站在灶台边，看玲阅腌鸡肉、烧锅', '灶台上两口锅，一口炒青菜，一口烧鸡块。', [
        ['旁白', '油下锅，滋啦一声。青菜的香气飘出来——中间似乎混进了一点点焦味。'],
        ['玲阅', '（认真地翻着锅）方岛气候湿，做菜要多放点盐，补充电解质。'],
        ['旁白', '另一口锅里，鸡块泡在深褐色的酱汁里，颜色越来越深。锅盖一直没盖。'],
        { name: '旁白', text: '你决定——', opts: [
          { t: '提醒她：盐是不是有点多？', go: 'a' },
          { t: '什么也不说，默默准备好水杯', go: 'b' },
          { t: '去客厅把方方叫下来帮忙', go: 'c' }
        ] },
        { tag: 'a', name: '玲阅', text: '（尝了一口）嗯……好像是有一点。不过没关系，咸一点下饭。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你从橱柜里拿出三个水杯，倒满，摆到餐桌上一人一个。玲阅以为你只是渴了。', next: 'z' },
        { tag: 'c', name: '旁白', text: '楼梯上安安静静的，连呼吸声都听不见。方方显然已经把自己锁进房间了。', next: 'z' },
        { tag: 'z', name: '玲阅', text: '米饭再焖一会儿。你先去坐着，马上就好。' }
      ]),
      U('fftable', '帮玲阅把三道菜端上桌', '托盘很沉，米饭在碗里晃。', [
        ['旁白', '你把托盘小心地放到餐桌上。玲阅擦了擦额头的汗，笑容很满足，甚至有点小骄傲。'],
        ['玲阅', '来，看看。这是清炒翡翠叶——本地的一种青菜，快火清炒。这是酱烧鸡块，我用新学的酱料腌过。这个是凉拌蕨菜根。哦，还有米饭。'],
        ['旁白', '你看向桌面。中间那一大碗……米饭？米粒已经完全看不出颗粒，融成一片粘稠的、半透明的糊状物，表面浮着一层亮晶晶的水光。'],
        ['旁白', '左边那盘青菜翠绿，但叶片软塌塌地趴在盘子里，油光发亮，还点缀着一些深色的颗粒。'],
        ['旁白', '右边那盘鸡块泡在浓稠的深褐色酱汁里，卖相还行，就是大小不一。'],
        { name: '旁白', text: '玲阅拉开椅子，期待地看着你。', opts: [
          { t: '先夸一句：颜色真好看', go: 'a' },
          { t: '先问：方方不下来吃吗？', go: 'b' },
          { t: '什么也不说，先坐下', go: 'c' }
        ] },
        { tag: 'a', name: '玲阅', text: '（很高兴）是吧？我特意注意了配色。', next: 'z' },
        { tag: 'b', name: '玲阅', text: '（朝楼上喊）方方！吃饭了！——算了，他写作业呢，我们先吃。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你默默抽了一张纸巾，放在手边——以备不时之需。', next: 'z' },
        { tag: 'z', name: '玲阅', text: '别客气，快吃呀。' }
      ]),
      U('fftable', '舀一勺那碗“米饭”', '勺子插进去，几乎不用力。', [
        ['旁白', '玲阅自己先舀了一勺，送进嘴里，嚼了两下，点点头。'],
        ['玲阅', '嗯，米饭……很绵软，容易吸收。不错。'],
        ['旁白', '你学着她的样子舀了一小勺。一种过度糊化的、水叽叽的、几乎没有米香的口感在嘴里散开。'],
        { name: '旁白', text: '你要说实话吗？', opts: [
          { t: '“很……软和。”', go: 'a' },
          { t: '“姐姐，这个好像煮过头了。”', go: 'b' },
          { t: '低头把它吃完，不说话', go: 'c' }
        ] },
        { tag: 'a', name: '玲阅', text: '对吧？火候很重要。（很高兴地给你夹菜）', next: 'z' },
        { tag: 'b', name: '玲阅', text: '（愣了一下，也舀了一勺）……好像是有点。我下次少放点水。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你把那勺糊咽下去，胃里空落落的。玲阅看着你吃完，笑得更开心了。', next: 'z' },
        { tag: 'z', name: '玲阅', text: '尝尝这个，翡翠叶。要趁热吃。' }
      ]),
      U('fftable', '夹一筷子“翡翠叶”', '菜叶油汪汪的，软趴趴地趴在碟子里。', [
        ['旁白', '你深吸一口气，夹起来送进嘴里。'],
        ['旁白', '咸！一股极其凶猛、毫无层次感的咸味像炸弹一样在嘴里炸开，还夹着一丝奇怪的、类似金属的涩感。'],
        ['玲阅', '怎么样？是不是很下饭？我特意多放了点盐。'],
        { name: '旁白', text: '你的反应是——', opts: [
          { t: '抓起水杯猛灌一口', go: 'a' },
          { t: '硬撑着点头：下饭！', go: 'b' },
          { t: '小声说：这个盐……有点多', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '一整杯水下去，那股咸味才勉强冲淡。你觉得可能需要一卡车的水。', next: 'z' },
        { tag: 'b', name: '玲阅', text: '看来合你口味。（又给你夹了一筷子）多吃点。', next: 'z' },
        { tag: 'c', name: '玲阅', text: '（认真地记下）盐多了……好，我记着。下次减一半。', next: 'z' },
        { tag: 'z', name: '玲阅', text: '那再试试这个，我的自信之作。鸡肉我腌了三十分钟，又烧了这么久，应该很入味了。' }
      ]),
      U('fftable', '夹一块酱烧鸡块', '颜色很深的鸡块，外面那层酱汁有点黏。', [
        ['旁白', '你小心地夹起一块看起来小一点的，先用舌尖碰了碰。'],
        ['旁白', '硬的。外面那层酱汁凝固了，有点粘牙。你稍微用力——'],
        ['旁白', '一种诡异的、半凝固的、冰凉粘腻的触感传来，伴随着浓烈的生肉腥气和酱料的咸甜味。'],
        ['旁白', '这鸡肉……根本没熟。'],
        ['旁白', '你下意识地一咬，那块鸡肉内部因为受到挤压，一小股暗红色的液体猛地迸溅出来——“噗”，正中小方脸中央。'],
        ['旁白', '世界仿佛静止了。只有电影里欢快的海底音乐还在不识趣地播放着。'],
        ['玲阅', '（笑容凝固）鸡……鸡肉没解冻？对、对不起！我明明烧了很久啊……小方你没事吧？'],
        { name: '旁白', text: '脸上还挂着那道暗红。你要怎么回答？', opts: [
          { t: '老实说：姐姐，这鸡肉没熟', go: 'a' },
          { t: '委婉一点：要不我们点个外卖对比一下？', go: 'b' },
          { t: '找个借口：我姐让我早点回去！', go: 'c' }
        ] },
        { tag: 'a', name: '玲阅', text: '（脸一下红了）没熟……难怪那么难切。对不起对不起，我重新做！', next: 'z' },
        { tag: 'b', name: '玲阅', text: '外卖……（低头看了看桌上的三道菜）也好。姐姐今天状态不太好。', next: 'z' },
        { tag: 'c', name: '玲阅', text: '这么急吗？菜还没吃完……要不我给你打包点蕨菜根？这个拌得还行。', next: 'z' },
        { tag: 'z', name: '小方', text: '谢谢玲阅姐姐的晚餐！我……我先回去了！', kind: 'thought', cb: function () { if (XF.ui && XF.ui.hud) XF.ui.hud.toast('你几乎是逃出了方方家', 2400); } }
      ]),
      G('home', '几乎是小跑着回家', '从方方家回栖霞 17 号，只要拐两个弯。'),
      T('fangjia', 'homesofa', '一头扎进姐姐怀里告状', '方佳正从楼梯上下来，手里拿着几本书。', [
        ['方佳', '小方？回来啦？玩得开心吗？'],
        ['旁白', '你没有回答。直直地冲过去，在方佳惊讶的目光中，一头扎进姐姐怀里。'],
        ['方佳', '（被撞得后退半步，赶紧稳住）怎么了这是？跟方方吵架了？有人欺负你？'],
        { name: '旁白', text: '你要怎么说？', opts: [
          { t: '“玲阅姐姐做的菜……好难吃啊！”', go: 'a' },
          { t: '忍着不说，只是摇头', go: 'b' },
          { t: '“方方跑得比蓝石生物追的时候还快！”', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '（一愣）……啊？', next: 'z' },
        { tag: 'b', name: '方佳', text: '（轻轻拍你的背）不想说就先不说。姐姐在。', next: 'z' },
        { tag: 'c', name: '方佳', text: '（忍不住笑了一声）他从小就这样，闻到危险跑得比谁都快。', next: 'z' },
        { tag: 'z', name: '小方', text: '米饭是糊的！青菜咸死了！鸡肉没熟，还溅了我一脸……那个！', kind: 'say' }
      ]),
      U('homesofa', '在客厅里把整件事说完', '爸爸放下报纸，妈妈从厨房探出头。', [
        ['旁白', '客厅里安静了一瞬。'],
        ['旁白', '随即，刘方伟第一个没忍住，喉咙里发出一声闷笑，赶紧抬手捂嘴，转头假装咳嗽。周方零也转过身去，肩膀可疑地抖动。'],
        ['方琪', '（不太明白，但看到大家都在笑）咯咯咯——'],
        ['方佳', '（笑出了声，擦掉笑出来的泪花）我们小方英雄，历经雪山追杀、蓝石危机都没哭鼻子，被玲阅的一顿饭给打败了？'],
        { name: '旁白', text: '你有点不好意思。你想说——', opts: [
          { t: '“姐姐，你教教她吧。”', go: 'a' },
          { t: '“她人挺好的，就是不会做饭。”', go: 'b' },
          { t: '“下次我再也不去了。”', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '（愣了一下，然后笑得更厉害）好。等开学，姐姐就去找玲阅。', next: 'z' },
        { tag: 'b', name: '方佳', text: '我知道。她在实验室里一丝不苟，一到厨房就笨手笨脚——大学时候就这样。', next: 'z' },
        { tag: 'c', name: '方佳', text: '那可不行。她是我室友，你是我弟弟。这顿饭，早晚得再吃一次。', next: 'z' },
        { tag: 'z', name: '爸爸', text: '（终于忍不住，笑出了声）行了行了，都别笑了。饭快凉了。' }
      ])
    ],
    end: [['旁白', '窗外方岛的夜幕悄然降临，星星点点的人家灯火次第亮起。那扇亮着灯的窗里传出的不是美食香气，而是久久不散的笑声。'], ['小方', '关于晚餐的“恐怖”记忆，大概会变成以后可以笑着提起的回忆吧。', 'thought']]
  });

  ch({ t: '泳池之夜', sub: '灌满水的泳池 · 一场暴雨 · 姐姐的房间', time: [8, 40], wx: 'sunny', start: 'roombed', reward: 110,
    introText: '夏天一夜之间扑到了方岛身上',
    intro: [['旁白', '前一天还只是暖融融的风。隔天清晨，小方推开窗，一股带着海水咸味和植物蒸腾气息的热浪就涌了进来。'], ['旁白', '后院那棵大榕树的叶子被照得油绿发亮。树下那个空了很久的游泳池，终于灌满了水。'], ['小方', '泳池……真的灌满了。', 'thought']],
    steps: [
      U('roomwin', '趴在窗台上，看那池蓝得晃眼的水', '池水清澈见底，在阳光下荡着碎钻一样的光。', [
        ['旁白', '昨天爸爸妈妈请人弄了一下午。现在池水是漂亮的浅蓝色，看着就让人想一头扎进去。旁边的小沙坑被晒得发白。'],
        ['方琪', '（在楼下蹦）哥哥！哥哥你快下来！妈妈说泳池可以玩啦！'],
        ['妈妈', '（从楼梯口）小方！下来吃早饭——吃完我和你爸要去总部！'],
        { name: '旁白', text: '你最后看了一眼那池蓝水。', opts: [
          { t: '“噔噔噔”冲下楼', go: 'a' },
          { t: '先在窗台上深吸一口带咸味的风', go: 'b' },
          { t: '朝后院大喊一声：泳池我来啦！', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你几乎是一路滑下楼梯的。方琪已经抱着她的小碗坐在餐桌旁，冲你挤眼睛。', next: 'z' },
        { tag: 'b', name: '旁白', text: '空气稠稠的，吸进身体里都带着温度。这是方岛的夏天，比天空王国任何一个季节都要浓。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（在楼下）喊什么喊，先吃饭！饭凉了谁给你热？', next: 'z' },
        { tag: 'z', name: '小方', text: '泳池派对。光是这三个字就让人兴奋。', kind: 'thought' }
      ]),
      U('hometable', '在餐桌旁坐下，听爸妈交代今天的事', '爸爸已经换上了正式的浅色衬衫。', [
        ['爸爸', '（一边咬烤面包片一边看日程）方岛之眼顶层，观光环以下那十几层，现在是整个方岛的行政、科研和项目核心。'],
        ['妈妈', '我去汇报生态恢复区的初步监测数据。你爸那边有新能源并网的技术论证会。'],
        ['方琪', '（晃着身子）晚上能回来吗？'],
        ['爸爸', '（和妈妈对视一眼）看情况。太晚的话，我们就在总部宿舍凑一宿，明天一早回来。'],
        ['妈妈', '（从口袋里掏出一张家门感应卡和一张电子消费券，递给你）泳池是灌满了，可里面空荡荡的。你们几个孩子想玩得有意思点，就去社区中心那家“休闲驿站”看看。'],
        { name: '旁白', text: '你接过卡和券。', opts: [
          { t: '立刻保证：我会看着妹妹的！', go: 'a' },
          { t: '问：那能叫上方方他们吗？', go: 'b' },
          { t: '问：这张券能抵多少？', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '尤其要看着琪琪，不许她一个人靠近深水区。听见没有？', next: 'z' },
        { tag: 'b', name: '妈妈', text: '当然。方方和他姐姐一会儿就过来。你们两个好好玩，注意安全。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '能抵一点。钱从家庭账户走，别乱买。', next: 'z' },
        { tag: 'z', name: '旁白', text: '爸妈匆匆吃完，又叮嘱了几句，一起出门。门外传来家用车启动时轻微的悬浮嗡鸣，渐渐远去。家里一下子安静下来，只剩空调的细微声响。' }
      ]),
      U('hall', '去开院门——门铃“叮咚”响了', '门外站着一个穿海浪背心的身影，还有一个戴遮阳帽的姐姐。', [
        ['方方', '（穿了件印着夸张海浪图案的背心，兴奋得原地小幅度蹦跳）小方！泳池水灌满啦？快快快，让我看看！'],
        ['玲阅', '（素雅的碎花连衣裙，遮阳帽，手里拎着一个挺大的布袋子）小方，打扰了。听说你们家泳池好了，方方从昨晚念叨到现在。'],
        ['方琪', '（从客厅冲到门口）方方哥哥！玲阅姐姐！'],
        { name: '旁白', text: '你侧身让他们进来。', opts: [
          { t: '“欢迎欢迎，拖鞋随便穿！”', go: 'a' },
          { t: '先接过玲阅手里的布袋', go: 'b' },
          { t: '催他们直接去后院看水', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（鞋一蹬就往后冲）后院在哪儿？是不是从客厅过去？', next: 'z' },
        { tag: 'b', name: '玲阅', text: '（笑了笑，把袋子递给你）里面是毛巾和我烤的一点小饼干。玩水容易饿。', next: 'z' },
        { tag: 'c', name: '方方', text: '对！先看水！东西等会儿再说！', next: 'z' },
        { tag: 'z', name: '小方', text: '水是满了，可里面啥也没有。', kind: 'say' }
      ]),
      U('yard', '四个人一起到后院，看那一池碧蓝', '榕树的树荫正好遮住池边一小块地方。', [
        ['旁白', '方方一看到那一池碧蓝，立刻“哇”地大叫一声，冲到池边蹲下身撩水。'],
        ['方方', '哇！好凉快！这大太阳的，泡进去肯定爽翻了！'],
        ['旁白', '方琪也跑过来，学着他的样子想玩水，被你轻轻拉住。'],
        ['小方', '（掏出感应卡和消费券）妈给了钱，让我们去社区中心那家店买点泳池玩具。'],
        ['方方', '（眼睛放光）我知道那家店！水上投篮框、漂浮棋盘，还有那种能喷水的大鲨鱼！'],
        ['玲阅', '（推了推眼镜，有点不好意思）怎么去？我……我还没考到 F5 驾照呢。方方更不用说了。'],
        { name: '旁白', text: '三个人面面相觑。是啊，爸妈又不在。', opts: [
          { t: '“坐空铁去呗！社区中心那站有出口。”', go: 'a' },
          { t: '问玲阅：F5 驾照很难考吗？', go: 'b' },
          { t: '提议：要不我们走过去？', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '对！正好小方你还没坐过市内线吧？跟环岛线差不多，但更快，站多！', next: 'z' },
        { tag: 'b', name: '玲阅', text: '（认真想了想）理论不难。难的是我一上车就分不清哪边是刹车。', next: 'z' },
        { tag: 'c', name: '方方', text: '走过去？太阳底下走四十分钟，到那儿我们都成烤鱼了！', next: 'z' },
        { tag: 'z', name: '方方', text: '那还等什么？出发！' }
      ]),
      G('banyan', '锁好家门，四个方块一起去榕树湾站', '穿过安静整洁的社区街道，来到社区外的市内线车站。车站小巧精致，同样是明亮的色调和干净的线条。'),
      U('banyanLobby', '在售票机前买票、刷卡、过闸，再坐电梯上站台', '市内线的站厅比环岛线小，人却一点不少。', [
        ['旁白', '方方把终端往感应区一贴，“嘀”的一声，闸翼滑开。他回头冲你挑眉，一副“看见没，很熟练”的样子。'],
        ['方方', '市内线跟环岛线差不多，但更快，站多！三站就到社区中心。'],
        ['玲阅', '（在后面提醒）方琪的卡要单独刷。小朋友也要票。'],
        { name: '旁白', text: '你把方琪抱起来，让她自己伸手去贴感应区。', opts: [
          { t: '夸她：你自己刷，很厉害', go: 'a' },
          { t: '让她按住别动，等绿灯', go: 'b' },
          { t: '什么也不说，看她踮脚', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '（郑重地贴上去）嘀——我也有票！', next: 'z' },
        { tag: 'b', name: '方琪', text: '（小手举得高高的）它在看我吗？它认识我吗？', next: 'z' },
        { tag: 'c', name: '旁白', text: '她踮得脚尖都在抖。绿灯亮起时，她回头冲你笑得眼睛只剩下两条缝。', next: 'z' },
        { tag: 'z', name: '旁白', text: '透明电梯把你们送上站台。这里的站台比环岛线的观景台紧凑得多，轨道和支撑柱看起来纤细而密集，不同方向的列车在纵横交错的银色轨道间无声穿梭，快得像一道道影子。' }
      ]),
      V('banyanPlat', '在站台等车，看不同方向的列车无声掠过', '看清哪一侧的车是往社区中心的。', '列车进站时几乎没有声音，只有一股被推开的暖风。车厢更小一些，但很干净，乘客多是出门购物或办事的方。'),
      G('leisure', '出站，走进广场一楼的“休闲驿站”', '招牌很显眼，玻璃门里凉气扑面。'),
      U('leisure', '在货架间慢慢挑水上玩具', '一半是户外体育用品，另一半简直是水上乐园装备库。', [
        ['旁白', '五颜六色的游泳圈挂满架子：普通圆环的、天鹅的、火烈鸟的、西瓜的、恐龙的。还有各种尺寸的水上排球，充气漂浮垫、水枪、潜水镜……最里面甚至摆着几个需要充气的大型滑梯。'],
        ['方琪', '（扑向一堆小黄鸭游泳圈）鸭鸭！鸭鸭！'],
        ['方方', '（像掉进米缸的老鼠，在货架间穿梭）这个排球要！这个带网的浮漂要！诶，这个水上扑克有意思！骰子居然是防水的！'],
        ['玲阅', '（温和地）慢慢挑，看需要什么。'],
        { name: '旁白', text: '你先去哪儿？', opts: [
          { t: '先给方琪挑臂圈和能坐进去的小泳圈', go: 'a' },
          { t: '先去看那个排球网浮漂', go: 'b' },
          { t: '先去挑水枪——打水仗必备', go: 'c' }
        ] },
        { tag: 'a', name: '小方', text: '（想起妈妈说的“注意安全”）她个子小，得用臂圈。', next: 'z' },
        { tag: 'b', name: '方方', text: '有眼光！架在浅水区，我们就能打球了！', next: 'z' },
        { tag: 'c', name: '方方', text: '（和你击了个掌）兄弟！我就知道你也懂！', next: 'z' },
        { tag: 'z', name: '旁白', text: '玲阅拿起一顶很大的、带向日葵花朵装饰的遮阳帽，在方琪头上比了比。小姑娘喜欢得直点头，她就默默把帽子放进了购物篮。' }
      ]),
      C('leisure', 4, '水上玩具', '把清单上的东西一件件搬进购物篮：黄色游泳圈、臂圈、排球网浮漂、水枪', '篮子越来越沉，方琪一直跟在你腿边转。'),
      W('leisure', '在收银台前帮忙装袋、结账', '按 E 把东西一件件装进防水袋。', 6, '装袋结账', '店员帮你们把东西塞进几个大号防水袋，袋子鼓得像要自己跳起来。'),
      G('yard', '拎着沉甸甸的收获回家，把东西摊在后院', '回去的路好像都变短了。'),
      U('yard', '插上电动充气泵，给泳圈和球网充气', '泳池边有配套的充气泵，插上电，“嗡嗡”响着，气流喷涌。', [
        ['旁白', '先把带排球网的浮漂充起来。它是一个长长的、中间带矮网的浮筒，两边有固定桩。'],
        ['方方', '一、二、抬！——往左一点！再左！'],
        ['旁白', '两人喊着号子把它抬进水里，用附带的绳子固定在池边。浅水区立刻有了个像模像样的球场。'],
        ['方琪', '（抱着还没打气的小黄鸭圈）我的鸭鸭也要鼓起来！'],
        ['玲阅', '（把泳圈一个个递给小方充气）小黄鸭、西瓜、彩虹圈，还有这个带遮阳篷的。'],
        { name: '旁白', text: '最后一个泳圈鼓起来的时候——', opts: [
          { t: '一脚把它踢进水里', go: 'a' },
          { t: '先给方琪的鸭鸭圈', go: 'b' },
          { t: '把它们在池边排成一排', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（追着泳圈扑进池里）我的圈！那是我的圈！', next: 'z' },
        { tag: 'b', name: '方琪', text: '（抱着鸭鸭圈就往水里走）哥哥你拉着我！', next: 'z' },
        { tag: 'c', name: '玲阅', text: '（笑起来）排得这么整齐，像在等检阅。', next: 'z' },
        { tag: 'z', name: '方方', text: '（第一个“扑通”跳进水里，水花溅得老高）小方！下来啊！玲阅姐！快来！' }
      ]),
      U('yard', '下水：排球、水上扑克，还有躲不掉的水仗', '水温恰到好处，不像表面那么热，也不冰。', [
        ['旁白', '你抱着方琪慢慢下水。她一碰到水就在泳圈里快乐地扑腾，小手拍起朵朵水花。'],
        ['旁白', '排球很轻，浮力好，打起来不费力，可在水里移动和跳跃比在陆地上难得多——球过来了，人还没扑腾过去，动作笨拙又滑稽。'],
        ['玲阅', '（判断错方向，把球打飞老远，自己也不好意思地笑）我、我明明看准了……'],
        ['方方', '（拿着最大的水枪率先发难）小方！接招！'],
        ['旁白', '一股水柱正正滋在你脸上。你立刻反击，用手泼水。战火很快波及到正在教方琪划水的玲阅。'],
        ['玲阅', '（眼镜片上瞬间挂满水珠，惊叫一声，连忙摘下来，眯着眼笑）方方！你等着！'],
        { name: '旁白', text: '水花在阳光下闪闪发亮。你要——', opts: [
          { t: '把水枪抢过来，反攻方方', go: 'a' },
          { t: '护着方琪，教她用手泼水', go: 'b' },
          { t: '干脆仰面躺倒，漂在水上', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（被滋得睁不开眼）哎哎哎！偷袭！这是偷袭！', next: 'z' },
        { tag: 'b', name: '方琪', text: '（哗啦哗啦地泼水，没什么威力，兴致却最高）我也打！我也打！', next: 'z' },
        { tag: 'c', name: '旁白', text: '耳朵沉进水里，笑声一下子变得很远。头顶是方岛蓝得没有一丝杂色的天。', next: 'z' },
        { tag: 'z', name: '旁白', text: '不知不觉玩了大半个下午。太阳西斜，阳光变成暖暖的金色。榕树的树荫慢慢移动，始终给他们留着一片阴凉。' }
      ]),
      U('yard', '天色毫无征兆地暗了一下——抢救玩具，冲进屋！', '像有谁突然拉了一下窗帘。', [
        ['方方', '（趴在彩虹游泳圈上）累了累了，泡在水里都不想动了，再泡说不定就成巨人观了。'],
        ['旁白', '周玲阅坐在台阶上擦头发和眼镜，脸上带着运动后的红晕。方琪靠在大游泳圈里打盹。一切都那么美好，悠闲。'],
        ['旁白', '就在这时，天色毫无征兆地暗了一下。不是慢慢变暗，而是像有谁突然拉了一下窗帘。紧接着，远天传来一声闷闷的、像巨人打鼾的“轰隆”声。'],
        ['方方', '（直起身子）要下雨？'],
        ['旁白', '话音未落，豆大的雨点“噼里啪啦”砸下来！起初只是稀疏几点，打在池面上激起小小涟漪，转眼就密集成片，连成了线，最后化作一道白茫茫的雨幕。'],
        ['玲阅', '（第一个反应过来，几步跨过去把方琪连同游泳圈一起抱起来）快！快进屋！'],
        ['方方', '（手忙脚乱去捞漂在水上的玩具）我的牌！排球！'],
        { name: '旁白', text: '雨已经劈头盖脸。你要先救什么？', opts: [
          { t: '和方方一起把浮漂拖到池边绑牢', go: 'a' },
          { t: '先护着玲阅和方琪往后门跑', go: 'b' },
          { t: '抓起漂浮托盘上的扑克和骰子', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '两人胡乱把浮漂推到池边，用绳子草草绑在栏杆上。其他游泳圈和小玩具就任由它们漂在越来越密集的雨点里。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你把后门拉开到最大，让抱着方琪的玲阅先进去，自己才跟着冲进来，后背已经全湿。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你一手抓牌一手抓骰子，转身就跑。跑到门口才发现，牌盒里已经灌满了雨水。', next: 'z' },
        { tag: 'z', name: '旁白', text: '身后暴雨如注，疯狂地敲打着玻璃门。刚刚还波光粼粼的泳池，此刻水面被雨点砸得沸腾一般。' }
      ]),
      U('kitchen', '和玲阅在厨房里凑一顿热乎的晚饭', '冰箱里有食材，外面雨大得看不清后院。', [
        ['方方', '（靠在门上喘气，水迹顺着身体流到地板上）呼……这雨怎么说下就下……'],
        ['小方', '（看着窗外）方岛的天气变得真快。'],
        ['玲阅', '（拿来几条大毛巾分给大家）快擦擦，别着凉。这雨看样子一时半会儿停不了。'],
        ['方方', '（这才想起关键问题）完了，晚上怎么回去？'],
        ['玲阅', '（看了看手机）暴雨红色预警，市内线部分区段减速，出租车也叫不到。而且这雨势，就算有车，开也不安全。'],
        ['旁白', '你掏出手机，家庭群里果然有妈妈的消息：“临时会议延长，雨太大，我们今晚留宿总部宿舍。你们锁好门窗。方方和玲阅如果回不去，就在我们家将就一晚。晚饭自己解决，冰箱里有食材。”'],
        { name: '旁白', text: '你把手机举给他们看。', opts: [
          { t: '“我们家有空房间，别客气！”', go: 'a' },
          { t: '“那我来煮面，玲阅姐姐帮我递东西？”', go: 'b' },
          { t: '“先别管睡觉，先弄点热的吃。”', go: 'c' }
        ] },
        { tag: 'a', name: '玲阅', text: '（有些歉意）那就打扰了。', next: 'z' },
        { tag: 'b', name: '玲阅', text: '（立刻挽起袖子）好。我洗菜、递东西，锅归你。', next: 'z' },
        { tag: 'c', name: '方方', text: '（肚子很配合地叫了一声）……对，先吃。', next: 'z' },
        { tag: 'z', name: '旁白', text: '煮方便面，加些青菜和午餐肉，还煎了几个蛋。味道肯定比不上方佳的手艺，但在这种天气里，热乎乎地吃下去，倒也舒服。' }
      ]),
      U('homesofa', '窝在客厅沙发里，看一部轻松的动画电影', '雨声在窗外，屋里只开了一盏暖灯。', [
        ['旁白', '几个人换了干爽的衣服，湿泳衣全丢进洗衣房。外面的雨哗哗下个不停，天色越来越暗。'],
        ['方方', '（摊在沙发上）我睡沙发就行。这鬼天气，我可不想冒险回去。'],
        ['小方', '爸爸妈妈的房间是空的，玲阅姐姐你睡那里可以吗？'],
        ['玲阅', '（点点头）可以。琪琪还是老样子？'],
        ['方琪', '（趴在窗边看雨，用力点头）我要睡我的床上！'],
        { name: '旁白', text: '电影放到一半，方琪已经靠在你身上睡着了。', opts: [
          { t: '把她抱上楼，盖好被子', go: 'a' },
          { t: '让她再靠一会儿', go: 'b' },
          { t: '小声问玲阅：我姐的房间……在一楼吗？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '她轻得像一团棉花。你把她放在下铺，掖好被角，她翻了个身，嘟囔了一句“鸭鸭”。', next: 'z' },
        { tag: 'b', name: '旁白', text: '她的呼吸慢慢变得均匀。客厅里只有电影的配乐和雨声，谁也没有换台的打算。', next: 'z' },
        { tag: 'c', name: '玲阅', text: '（推了推眼镜，声音很轻）一楼？一楼只有客厅、餐厅、厨房、客卫和一间小书房吧。', next: 'z' },
        { tag: 'z', name: '旁白', text: '互道晚安。方方在客厅沙发上铺好了被褥，主卧安静下来。' }
      ]),
      U('roombed', '爬上上铺，听着雨声想一件事', '雨小了一些，还在淅淅沥沥地敲窗。', [
        ['旁白', '下午玩水的兴奋劲过去了，夜晚的安静让思维变得清晰。'],
        ['旁白', '床单是家里带来的旧床单，洗得发白，有妈妈缝补过的痕迹。下铺传来妹妹均匀细微的呼吸声。'],
        ['小方', '搬来方岛好几天了。我进过爸妈的卧室，进过自己的房间，也进过方琪的游戏室……', 'thought'],
        ['小方', '可我好像，从来没进过姐姐的房间。', 'thought'],
        ['旁白', '二楼除了爸妈的主卧、你的房间、客卧、方琪的游戏室，好像就只有一扇总是关着的、对着楼梯口的门。你之前以为那是储物间。'],
        ['小方', '难道姐姐没睡在家里？', 'thought'],
        { name: '旁白', text: '这个念头让心里咯噔一下。你想——', opts: [
          { t: '明天问问妈妈', go: 'a' },
          { t: '明天下楼时留意一下', go: 'b' },
          { t: '算了，姐姐每天都从家里出门', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你把这个问题在心里放好，像放一枚容易滚丢的硬币。', next: 'z' },
        { tag: 'b', name: '旁白', text: '一楼的走廊、楼梯下的角落、那间小书房……你在脑子里一间间走过。', next: 'z' },
        { tag: 'c', name: '旁白', text: '可一楼只有客厅、餐厅、厨房、客卫和一间小小的书房（现在是爸爸在用）。', next: 'z' },
        { tag: 'z', name: '旁白', text: '雨声渐渐停歇。泳池里的玩具静静漂浮着，等待下一个晴朗的日子。而关于姐姐房间的小小疑问，像一颗轻轻投入心湖的石子，漾开浅浅的涟漪。' }
      ])
    ],
    end: [['旁白', '窗外，方岛沉浸在雨后湿润的夜色里，万家灯火在潮湿的空气中晕开温柔的光晕。'], ['小方', '姐姐的房间……到底在哪呢？', 'thought']]
  });

  ch({ t: '驾照风波', sub: '东海岸驾驶技能综合训练场 · 科目二', time: [8, 40], wx: 'sunny', start: 'hometable', reward: 110,
    introText: '冰箱门上贴着一张驾驶技能课程安排表',
    intro: [['旁白', '方岛的夏天，白天长得好像永远用不完。自从泳池灌满水，暑假的日程似乎就切换到了“玩水”和“看太阳”两种模式。'], ['旁白', '不过今天有点不一样。早餐桌上，方佳咬了一口面包，眼睛却盯着贴在冰箱门上的那张“方岛交通管理局驾驶技能课程安排表”。'], ['小方', '姐姐的表情是罕见的、混合着决心和一点点心虚的严肃。', 'thought']],
    steps: [
      U('hometable', '凑过去看冰箱门上的课程表', '“方佳”的名字旁边，今天那格写着：C 级科目二/三综合实训及考核（场外）。', [
        ['小方', '姐，你今天真要去？'],
        ['方佳', '（用力点头，把剩下的面包塞进嘴里，拍了拍手上的碎屑）不能再拖了。'],
        ['方佳', '方岛虽然公共交通方便，但总有需要用车的时候。爸妈上班远，以后万一家里有个急事，总不能老是麻烦别人，或者等慢吞吞的社区接驳车。'],
        ['旁白', '她说着，看了看眼巴巴望着她的弟弟妹妹。'],
        ['方佳', '你俩……今天跟我一起去？训练场旁边有休息区，可以在那儿等我。总比你们自己在家玩水安全，妈妈也放心些。'],
        ['方琪', '（立刻举起小手）我要去！看姐姐开大车车！'],
        { name: '旁白', text: '你当然也想去。你还从没见过姐姐开车的样子。', opts: [
          { t: '“好！我们给你当啦啦队！”', go: 'a' },
          { t: '先问：科目二考什么呀？', go: 'b' },
          { t: '默默去把姐姐的水杯灌满', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '（笑了一下，又立刻板起脸）别喊。考场上不许有啦啦队。', next: 'z' },
        { tag: 'b', name: '方佳', text: '倒车入库、侧方停车、坡道起步……（顿了顿）听起来都不难，对吧？', next: 'z' },
        { tag: 'c', name: '方佳', text: '（接过水杯，愣了一下，声音软下来）……谢谢。走吧。', next: 'z' },
        { tag: 'z', name: '旁白', text: '上午的阳光还没变得毒辣，姐弟三个就出发了。没坐空铁，而是坐了趟线路绕一点、但能直达训练场附近的公共汽车。' }
      ]),
      G('homefront', '去社区路口坐公共汽车', '线路绕一点，但能直达训练场附近。'),
      G('training', '坐车到东海岸的驾驶技能综合训练场', '训练场用高高的铁丝网围着，里面是弯道区、模拟街道和一大片空场地。'),
      V('training', '隔着铁丝网看训练场：几辆白色教练车像谨慎的甲虫', '车顶都挂着“教练车”的牌子。', '有像麻花一样扭来扭去的弯道练习区，有画着十字路口和斑马线的模拟街道，还有一大片空荡荡的、用来练倒车和紧急避让的场地。'),
      U('training', '在休息区找两个靠窗的位置坐下', '休息区是一间有大大玻璃窗的平房，开着冷气。', [
        { name: '旁白', text: '方佳去报到点签字了。你带着方琪在窗边坐下。透过玻璃，能清楚地看到大半个训练场。', cb: placeNpc('fangjia', 792, -371, 0.8) },
        ['方琪', '（整张小脸贴在玻璃上，鼻子压得扁扁的）哪个是姐姐的车呀？'],
        ['旁白', '很快，他们就看到了。方佳从报到点走出来，跟着一位穿浅蓝色制服、表情挺和气的教练，走向一辆停在起始点的白色教练车。'],
        ['旁白', '教练先绕着车走了一圈，指了指几个地方。方佳很认真地听着，不时点头。'],
        ['方琪', '（小声欢呼）姐姐上车啦！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把方琪抱高一点，让她看得更清楚', go: 'a' },
          { t: '朝窗外挥挥手，虽然她看不见', go: 'b' },
          { t: '去自动贩卖机买两瓶水备着', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '（搂着你的脖子）看到了看到了！姐姐坐在方向盘后面！', next: 'z' },
        { tag: 'b', name: '旁白', text: '你挥了两下，自己都觉得傻，又放下了手。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你抱着两瓶水回来，方琪已经自己搬了张椅子，趴得更高了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '车子在原地停了好一会儿，才缓缓地、有些迟疑地开始向前蠕动。' }
      ]),
      U('training', '看姐姐练直线、转弯、掉头、靠边停车', '车子开得很慢，歪歪扭扭，像刚学会走路的孩子。', [
        ['方琪', '（比开车的人还激动）姐姐开动啦！'],
        ['旁白', '有几次车子明明该往左转，车头却往右边偏了一下，又赶紧修正回来。你看得替姐姐捏了把汗。'],
        ['旁白', '不过看起来还算顺利，至少车子一直在移动。转弯、掉头、靠边停车——动作生涩，停得也不是很正，但没出什么大问题。'],
        ['小方', '看来姐姐学得还挺认真。', 'thought'],
        ['旁白', '休息了大概十分钟，教练示意方佳把车开往那片综合训练区，似乎要模拟更复杂的路况。'],
        { name: '旁白', text: '车子慢悠悠地挪了过去。你要——', opts: [
          { t: '继续盯着，别眨眼', go: 'a' },
          { t: '低头给方琪拧开水瓶', go: 'b' },
          { t: '小声点评：这个转弯有点飘', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你盯得很紧。正因为盯得紧，你才会在下一秒，把那一切看得清清楚楚。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（刚喝一口，突然瞪大眼）哥哥！车车！', next: 'z' },
        { tag: 'c', name: '方琪', text: '（认真地）不飘。姐姐是最厉害的。', next: 'z' },
        { tag: 'z', name: '旁白', text: '车子在一个模拟的十字路口前，本该减速观察，然后平稳通过。' }
      ]),
      U('training', '路口那一下——车子猛地向前窜了出去！', '休息区里有人低呼。', [
        ['旁白', '那辆白色小车在路口中央偏右一点的位置，猛地顿了一下。接着，像被什么东西从后面狠狠推了一把，车头突然向上一抬。'],
        ['旁白', '发动机发出一声不怎么悦耳的呜咽，整辆车猝不及防地向前猛窜！'],
        ['旁白', '窜出去的方向，根本不是模拟街道，而是径直冲着路口斜前方、一片用塑料隔离墩围起来的小休息棚！'],
        ['旁白', '“哐当！哗啦！”——车子一头扎进了那个开着门的休息棚。'],
        ['旁白', '轻质材料的棚子猛地摇晃，靠近门口的一张折叠桌被车头顶翻，水杯和本子飞了起来。原本坐在棚边的三位教练吓得魂飞魄散，连滚带爬地扑向两边，其中一位差点摔个跟头，帽子都歪了。'],
        ['方琪', '（结结巴巴，眼睛瞪得溜圆）姐……姐姐把车……开进房子里了？'],
        { name: '旁白', text: '你的心脏“怦怦”直跳。', opts: [
          { t: '立刻站起来往外冲', go: 'a' },
          { t: '先把方琪拉到自己身后', go: 'b' },
          { t: '抓住路过的工作人员问：我姐没事吧？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你刚冲到门口，就被休息区的工作人员礼貌地拦住了：“那边现在乱，家属稍等。”', next: 'z' },
        { tag: 'b', name: '方琪', text: '（小手紧紧抓着你的袖子）姐姐会不会被大车车吃掉？', next: 'z' },
        { tag: 'c', name: '工作人员', text: '人没事，人没事。你看，她自己下车了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '副驾驶的门开了。那位教练捂着额头、脸色煞白地下了车，脚步有些踉跄，对着驾驶座的方向激动地说着什么，还用力挥着手。' }
      ]),
      C('training', 3, '撞飞的隔离墩', '把滚到场地各处的塑料隔离墩捡回路口边', '墩子被撞得“砰砰”翻滚出去，滚得到处都是。'),
      W('training', '帮工作人员扶起折叠桌、收拾休息棚', '在棚子边按 E 帮忙收拾。', 6, '收拾棚子', '有人查看车头，有人扶起桌子，那三位惊魂未定的教练被同伴搀着，一边拍身上的灰一边比划。'),
      U('training', '看姐姐被教练带到一边“深刻谈话”', '她一直低着头，手不安地绞着衣角。', [
        ['旁白', '方佳低着头站在教练旁边，看不清表情，但整个人透着一股浓浓的、无地自容的沮丧。她不停地弯腰道歉。'],
        ['旁白', '大概过了十几分钟，处理似乎告一段落。撞坏的车被开走了（开的时候还得先把后面倒出来），棚子暂时没法用了。'],
        ['方琪', '（小声）姐姐是不是要回家了？'],
        ['旁白', '一位看起来像负责人的教练走过来，又和方佳说了几句，然后指了指训练场另一边。'],
        ['小方', '那边……还有一辆备用的教练车。', 'thought'],
        { name: '旁白', text: '方佳没有回休息区，径直走向那辆车。副驾驶上已经换了另一位教练，表情严肃得多，嘴唇抿得紧紧的。', opts: [
          { t: '“姐姐还要开啊？”', go: 'a' },
          { t: '小声说：她真勇敢', go: 'b' },
          { t: '什么也不说，只是看着', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '（小声）还要开呀……', next: 'z' },
        { tag: 'b', name: '旁白', text: '闯了这么大的祸，居然没被直接取消资格。你在心里替她鼓掌。', next: 'z' },
        { tag: 'c', name: '旁白', text: '她的背挺得很直，走得不快，但一步也没停。', next: 'z' },
        { tag: 'z', name: '旁白', text: '第二次上车，方佳明显更加紧张小心。车子开得比之前更慢，每一个动作都透着十二万分的谨慎。' }
      ]),
      V('training', '看第二次考试：模拟街道、路边停车都顺利通过', '车子停在离路沿有点远的地方，但没再出状况。', '副驾驶的教练脸色稍微缓和了一点。你稍微松了口气。'),
      U('training', '最后一项：倒车入库', '车子缓缓驶入库位前方的准备区。', [
        ['旁白', '停下，然后，开始慢慢向后倒。一下，两下……方向似乎打得有点大，车尾歪向一边。'],
        ['旁白', '方佳赶紧调整，车子又往前挪了一点，重新倒。副驾驶的教练在指导。车子一点点修正着角度，虽然慢，但正在艰难地对准库位线。'],
        ['小方', '稳住了。稳住就好。', 'thought'],
        ['旁白', '就在车尾即将进入库位、看起来快要成功的时候——'],
        ['旁白', '那辆车在应该停下的位置，没有停下。反而在短暂的停顿后，像被无形的弹弓弹射出去，速度不快，但方向诡异：它没有继续往后倒入库，而是车尾一甩，朝着与库位平行的方向，稳稳地、匀速地……溜了过去！'],
        ['方琪', '（天真地惊呼）啊！车车要去游泳了吗？'],
        { name: '旁白', text: '训练场边缘是铁丝网护栏，护栏外是一条管理用道路，再过去就是石头矮堤，矮堤下面，是蔚蓝的、在阳光下闪闪发光的东海岸海水。', opts: [
          { t: '屏住呼吸，盯着那辆车', go: 'a' },
          { t: '一把抱起方琪，怕她乱跑', go: 'b' },
          { t: '喊出声：刹车！刹车啊！', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '车子不紧不慢地顶开了训练场边缘一个没有锁死的检修小门，穿过管理道路，车头轻轻抵在石头矮堤上，停了下来。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（在你怀里蹬腿）我要看！我要看车车游泳！', next: 'z' },
        { tag: 'c', name: '旁白', text: '隔着玻璃和几十米，你的喊声谁也听不见。', next: 'z' },
        { tag: 'z', name: '旁白', text: '车子停了一下，大概也就一两秒。然后，它居然又动了。' }
      ]),
      U('training', '“噗通！！！”——车尾扎进了海里', '一声不算特别响亮、但异常清晰的落水声。', [
        ['旁白', '车尾的红色刹车灯亮了。它在往后倒！沿着与矮堤平行的方向，向后……滑动。'],
        ['旁白', '驾驶室里发生了什么，外面看不清。但结果是清晰的：车尾一点一点，越过了矮堤的边缘。车轮悬空了。'],
        ['旁白', '短暂的、令人窒息的静止后——“噗通！！！”'],
        ['旁白', '教练车的后半截稳稳地、扎扎实实地倒进了海里，水花溅起一米多高。前半截还狼狈地搭在石头堤岸上，后轮在水面上空徒劳地转了几下，才彻底不动。'],
        ['旁白', '训练场上，时间又一次静止了。所有声音都消失了，只剩下海风，和那辆车周围“哗哗”的海浪声。'],
        ['方琪', '（小手紧紧抓着你的胳膊）车车……真的游泳了。'],
        { name: '旁白', text: '副驾驶的门猛地被推开，那位严肃的教练几乎是跳水一样扑出来，站在齐膝深的海水里，脸色发青。', opts: [
          { t: '跑出去看姐姐有没有受伤', go: 'a' },
          { t: '先去找人：有没有拖车？', go: 'b' },
          { t: '把方琪抱紧，别让她看', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '工作人员这次没拦你，只是把你带到堤岸边。方佳正从驾驶座艰难地爬出来，身上溅湿了不少。', next: 'z' },
        { tag: 'b', name: '工作人员', text: '（已经在小跑）拖车！叫拖车！先把人带上来！', next: 'z' },
        { tag: 'c', name: '方琪', text: '（把脸埋在你肩上，又偷偷抬眼）姐姐上来了……姐姐全身都是水。', next: 'z' },
        { tag: 'z', name: '旁白', text: '她站在堤岸上，湿漉漉的头发贴着脸颊，水珠顺着下巴往下滴。你能感觉到她身上散发出的那种巨大的、几乎要实体化的茫然。' }
      ]),
      U('training', '等拖车把车“捞”上来——这一个多小时格外漫长', '警笛声（训练场内部的）响了起来，更多的人围了过去。', [
        ['旁白', '有人试图找拖车，有人围着泡水的车评估，那位落汤鸡教练被同事扶上岸，一边哆嗦一边激动地比划。'],
        ['旁白', '方佳被一位看起来像负责人的女教练带到一边，手里被塞了一条大毛巾，但她只是抓着，低着头，像一棵被暴风雨摧残过的小树。'],
        ['方琪', '（靠在你身上打了个哈欠）哥哥，我们可以回家了吗？'],
        ['旁白', '拖车终于来了。费了不小的力气，在众人的指挥和协助下，那辆倒霉的教练车才被从海里“捞”上来，湿漉漉地滴着水，被拖去维修区。'],
        { name: '旁白', text: '太阳开始西斜，把训练场的影子拉得很长。', opts: [
          { t: '去贩卖机买条毛巾和一瓶热水', go: 'a' },
          { t: '把方琪的外套脱下来，准备给姐姐', go: 'b' },
          { t: '什么也做不了，就在原地等她', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '贩卖机只卖冷饮。你还是买了一瓶，攥在手里，想让它被自己的手心捂热一点。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（很配合地伸出胳膊）给姐姐穿。姐姐会冷。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你站了很久，久到方琪都靠在你身上睡着了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '终于，方佳拖着沉重的步子，朝休息区走了过来。' }
      ]),
      T('fangjia', 'training', '迎上去——姐姐换了一身不太合身的干衣服', '头发还是湿的，随意地披在领子上。', [
        ['方佳', '（勉强扯出一个比哭还难看的笑容）等急了吧？走吧，我们回家。'],
        ['小方', '姐，你没事吧？车……'],
        ['方佳', '（摇摇头，声音有点沙哑）没事，人没事。就是……车有点事。训练场……可能也有点事。'],
        ['方佳', '（叹了口气，伸手牵起方琪）走吧，先回去。饿了吧？想吃什么，姐……回去给你们做。'],
        ['旁白', '她说“做”的时候，明显底气不足。'],
        { name: '旁白', text: '你要说什么？', opts: [
          { t: '“姐，你今天特别勇敢。”', go: 'a' },
          { t: '“我们吃泡面就行，我来煮。”', go: 'b' },
          { t: '什么都不说，接过她手里的毛巾', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '（愣了一下，眼睛忽然有点红）……勇敢什么呀。把车开进海里了。', next: 'z' },
        { tag: 'b', name: '方佳', text: '（轻轻笑了一声）好。今天你煮。', next: 'z' },
        { tag: 'c', name: '方佳', text: '（没挣开，任由你把湿毛巾拿走）……谢谢。', next: 'z' },
        { tag: 'z', name: '旁白', text: '回家的公共汽车上，谁也没提训练场的事。方佳一直看着窗外飞速倒退的风景，眼神放空。' }
      ]),
      G('homefront', '陪姐姐坐车回栖霞社区', '方琪玩累了，靠在你身上睡着了。'),
      U('homesofa', '晚上，妈妈下班回来听说了白天的事', '爸爸放下手里的资料，也走了过来。', [
        { name: '旁白', text: '妈妈听完，倒是没多说什么，只是叹了口气，摸了摸方佳还半干的头发。', cb: placeNpc('fangjia', -563.6, 1000.4, 1.0) },
        ['妈妈', '人没事就好。车和训练场的损失，该赔的赔。驾照……不急，慢慢来。'],
        ['妈妈', '当年你爸学车的时候，差点把教练场的模拟红绿灯撞了。'],
        ['爸爸', '（难得开口，语气是工程师式的严谨）从描述看，可能是紧急情况下对踏板辨识和力度控制产生了混淆，加上紧张导致的判断延迟。'],
        ['爸爸', '需要加强心理素质训练和肌肉记忆形成。'],
        ['旁白', '方佳把头埋进抱枕里，闷闷地“嗯”了一声。'],
        { name: '旁白', text: '你坐在旁边。你想——', opts: [
          { t: '帮姐姐说话：第一次都这样', go: 'a' },
          { t: '小声问：那个棚子要赔多少？', go: 'b' },
          { t: '把热牛奶放到姐姐手边', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '（看了你一眼，居然点头）对。我那次把锥桶撞了七个。', next: 'z' },
        { tag: 'b', name: '妈妈', text: '（叹了口气）估计得一千多方币。从她零花钱里扣。', next: 'z' },
        { tag: 'c', name: '方佳', text: '（从抱枕里伸出手，把杯子握住了）……谢了。', next: 'z' },
        { tag: 'z', name: '妈妈', text: '行了，都别围着了。吃饭。' }
      ]),
      U('roombed', '夜里躺在上铺，听见隔壁床板的“嘎吱”声', '姐姐房间里，翻来覆去的声音一直没停。', [
        ['旁白', '你想起白天那辆冲进休息棚、又倒进海里的白车，还有姐姐最后那副茫然而沮丧的样子。'],
        ['小方', '虽然过程惊心动魄，结局一片狼藉……', 'thought'],
        ['小方', '但这大概是姐姐经历过的最“精彩”的一天之一吧。', 'thought'],
        ['旁白', '而且，姐姐没有放弃。训练场似乎也还给了她机会，尽管可能伴随着一笔不怎么少的赔偿和更严格的监督。'],
        ['小方', '姐姐以后一定能稳稳当当开着车，带我们出去玩的。', 'thought'],
        { name: '旁白', text: '你翻了个身。', opts: [
          { t: '在心里给姐姐加油', go: 'a' },
          { t: '决定明天不提今天的事', go: 'b' },
          { t: '想着想着，自己先笑了', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '道路可能有点漫长，还有点费教练车和休息棚……但总会到的吧。', next: 'z' },
        { tag: 'b', name: '旁白', text: '有些事，不提才是最体面的安慰。', next: 'z' },
        { tag: 'c', name: '旁白', text: '“车车要去游泳了吗？”——方琪那句话在你脑子里又响了一遍。你把脸埋进枕头。', next: 'z' },
        { tag: 'z', name: '旁白', text: '窗外的方岛，夜色温柔，海风平静。' }
      ])
    ],
    end: [['旁白', '训练场的那场风波，似乎也随着潮水慢慢褪去，变成了一个有点好笑、又有点心酸的家庭故事。'], ['小方', '而关于驾驶执照的挑战，显然，还远未结束。', 'thought']]
  });

  ch({ t: '楼梯下的秘密', sub: '十四级台阶 · 一扇暗门 · 混凝土房间', time: [14, 30], wx: 'sunny', start: 'roombed', reward: 120,
    introText: '平平无奇的午后，家里只有空调外机的嗡嗡声',
    intro: [['旁白', '小方觉得，自己大概是被方岛过于充沛的阳光晒得有些恍惚了。'], ['旁白', '爸爸妈妈去上班了，姐姐方佳说要去社区图书馆查资料，妹妹方琪被邻居家的同龄小伙伴叫去玩拼图。家里一下子安静下来。'], ['小方', '看完一本借来的探险漫画，有点渴。下楼倒杯水吧。', 'thought']],
    steps: [
      U('roombed', '从上铺下来，拿着漫画下楼倒水', '走廊里静悄悄的，只有空调外机低沉的嗡嗡声。', [
        { name: '旁白', text: '楼梯是那种常见的直跑楼梯，靠着客厅的墙。你每天上下好多回，闭着眼睛都能数清有多少级台阶——十四级。拐角平台那儿有个小窗户，下午的阳光会斜斜地照进来。', cb: function () { hideNpc('fangjia')(); hideNpc('mom')(); hideNpc('dad')(); hideNpc('fangqi')(); } },
        ['旁白', '你扶着光滑的木头扶手往下走。走到拐角平台，那块阳光正好落在你身上，暖洋洋的。'],
        ['小方', '往旁边靠一点，别让光晃眼睛。', 'thought'],
        { name: '旁白', text: '就在这时，你的后背轻轻蹭到了楼梯侧面、平台下方的墙壁。', opts: [
          { t: '停下来，回头看看那面墙', go: 'a' },
          { t: '没在意，继续往下走', go: 'b' },
          { t: '伸手摸一摸那片墙', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '米白色的乳胶漆墙面，平整，光滑，连条裂缝都没有。看起来和别处没什么不同。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你走了两级，忽然停住——刚才好像有一声极轻的响动，被自己的脚步声盖住了。', next: 'z' },
        { tag: 'c', name: '旁白', text: '指尖下的墙面凉凉的。什么也没有。', next: 'z' },
        { tag: 'z', name: '旁白', text: '“咔。”——就在你身体无意识刮过墙根与踢脚线交接的角落时，一声小小的、像是老旧弹簧卡扣被碰开的轻响。' }
      ]),
      U('stairdoor', '蹲下来，研究墙根那个角落', '平整的墙面上什么也没有。', [
        ['旁白', '你学着漫画里探险家的样子，在刚才后背蹭到的大概位置轻轻按了按。没反应。稍微用力推了推——还是没反应。'],
        ['小方', '难道是木头扶手热胀冷缩的声音？', 'thought'],
        ['旁白', '你摇摇头，觉得自己有点神经质。可就在你要站起来的时候，身子又无意识地刮过了那个角落。'],
        ['旁白', '“咔。”'],
        ['旁白', '这一次，伴随着这声响，你面前那一块大约有半个身体那么宽、从地板高度到胸口高度的墙面，居然向内微微一陷——'],
        ['旁白', '然后悄无声息地，向侧面滑开了一条缝。'],
        { name: '旁白', text: '你吓得猛退半步，差点从楼梯上栽下去。心脏“怦怦”直跳。', opts: [
          { t: '凑近门缝，眯起眼睛往里看', go: 'a' },
          { t: '先回头看看家里有没有别人', go: 'b' },
          { t: '伸手，把那条缝推得更大', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '里面很暗，看不清楚。但似乎有一点点微弱的光源，还有一丝丝凉凉的气息，更干爽，带着点水泥和灰尘的、原始建筑材料的味道。', next: 'z' },
        { tag: 'b', name: '旁白', text: '客厅空荡荡的，厨房的水龙头在滴水。整栋房子安静得像屏住了呼吸。', next: 'z' },
        { tag: 'c', name: '旁白', text: '墙面比你想象的轻，滑动也很顺滑，几乎没发出什么声音，就滑开了足够你侧身进入的宽度。', next: 'z' },
        { tag: 'z', name: '旁白', text: '一股更明显的、带着凉意的空气涌出来，扑在你脸上。' }
      ]),
      U('stairdoor', '侧身挤进去，摸黑找开关', '里面很矮，你不得不微微弯着腰。', [
        ['旁白', '空间非常狭小，大概只有你房间的四分之一大。站直的话，头顶几乎要碰到上面的楼梯底板。'],
        ['旁白', '最先映入眼帘的，是放在正中央的一个巨大的、豆袋一样的深灰色懒人沙发，几乎占满了地面剩余的空间。上面还扔着一条叠起来的薄毯子。'],
        ['旁白', '沙发对面，靠墙放着一张极其简易的小桌子。桌面上赫然是一台处于睡眠状态、屏幕暗着的台式电脑！机箱侧板是透明的，能看见里面隐约有彩色的灯光在缓慢闪烁。'],
        ['旁白', '电脑旁边散落着几本厚厚的、封面严肃的书，和一个黑色的、看起来很专业的头戴式耳机。'],
        ['小方', '这……这怎么看都不像是建筑检修口该有的东西！', 'thought'],
        ['旁白', '空气里非常安静，静得能听见自己“咚咚”的心跳，还有电脑机箱风扇极低沉的、几乎可以忽略的嗡鸣。'],
        { name: '旁白', text: '你摸索着，手碰到了墙壁上一个凸起——是个开关。', opts: [
          { t: '按下去', go: 'a' },
          { t: '先摸摸那台电脑的机箱', go: 'b' },
          { t: '先看看桌上那几本书的封面', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '“啪。”没有预想中刺眼的白光。天花板上（其实就是楼梯的底板）嵌着的几盏小射灯亮了起来，发出柔和的、偏暖黄色的光。', next: 'z' },
        { tag: 'b', name: '旁白', text: '机箱侧板是温的。里面彩色的灯缓慢地明灭，像一颗在里面睡觉的心脏。', next: 'z' },
        { tag: 'c', name: '旁白', text: '借着门外楼梯平台透进来的光，你勉强看清最上面那本的标题：《高等基因表达调控与跨物种应用》。——完全是天书。', next: 'z' },
        { tag: 'z', name: '旁白', text: '这下看得更清楚了。电脑屏幕是曲面的，键盘闪着幽蓝的背光。角落里，甚至还摆着一小盆绿萝，在人工光照下长得郁郁葱葱。' }
      ]),
      U('stairdoor', '在豆袋沙发上坐一下', '它看起来那么软，那么舒服，仿佛在对你招手。', [
        ['小方', '就坐一下。就一下。', 'thought'],
        ['旁白', '你小心地避开地上的电源线，走到沙发边，转过身，试着慢慢坐下去。'],
        ['旁白', '豆袋沙发瞬间包裹上来，软得超乎想象，整个人一下子陷了进去，舒服得你差点哼出声。'],
        ['小方', '比客厅那个硬邦邦的木头椅子强多了。', 'thought'],
        ['旁白', '你放松身体，往后靠了靠，想找个更惬意的姿势——'],
        ['旁白', '然后你忘了这种懒人沙发的特性：没有固定的形状，也没有支撑点。'],
        { name: '旁白', text: '重心一变，整个沙发毫无预兆地向后一歪。', opts: [
          { t: '抓住桌角', go: 'a' },
          { t: '闭紧眼睛', go: 'b' },
          { t: '“哇啊！”', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你抓了个空。指尖擦过桌沿，只带起一片灰。', next: 'z' },
        { tag: 'b', name: '旁白', text: '天旋地转。你只感觉“咕噜噜”几下，沙发好像滚下了一个小小的、柔软的斜坡。', next: 'z' },
        { tag: 'c', name: '旁白', text: '短促的惊叫被软绵绵的布料吞掉了大半。', next: 'z' },
        { tag: 'z', name: '旁白', text: '“咚”的一声，撞到了什么东西，停了下来。' }
      ]),
      U('stairdoor', '从沙发里挣扎出来，环顾这个陌生的房间', '你连人带沙发，已经不在刚才那个灯光柔和的小窝了。', [
        ['旁白', '这是一个比上面那个小窝大得多的房间，但风格迥异。墙壁、天花板、地板，全都是裸露的、打磨光滑的深灰色混凝土。'],
        ['旁白', '没有任何装饰，线条冷硬而简洁，充满了一种奇特的工业感。但这绝对不是没装修好的毛坯房——一切都干干净净，一尘不染，施工精细得仿佛本身就是一种设计。'],
        ['旁白', '在你掉下来的位置斜上方，开着一扇不小的、装着磨砂玻璃的天窗。午后的阳光被过滤成一片均匀柔和的乳白色光晕，洒落进来。'],
        ['旁白', '房间的一角，静静立着一台方方正正的白色立式空调，正向外输送着丝丝凉气，发出极其低微的、令人安心的运行声。'],
        ['旁白', '房间中央，靠墙放着一张样式极其简单、同样是深灰色金属框架的床。素色床单，被子叠得整整齐齐，棱角分明。'],
        ['旁白', '床的斜对面，另一个角落，用一道磨砂玻璃矮墙隔开了一个小区域。能看见里面有一个闪亮的陶瓷马桶，样式现代。隐约还有极其轻微的、持续的流水声。'],
        ['小方', '这一切都干净、整洁、冷清，有一种……实验室或者高级宿舍的感觉。', 'thought'],
        { name: '旁白', text: '和楼上那个充满家庭生活气息的家，截然不同。', opts: [
          { t: '立刻原路爬回去', go: 'a' },
          { t: '先看看那扇磨砂天窗', go: 'b' },
          { t: '朝那张床走过去', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你回头看了一眼那个斜坡。沙发还歪在那儿，像在嘲笑你的好奇心。', next: 'z' },
        { tag: 'b', name: '旁白', text: '光线好得不像是在“地下室”。你伸手摸了摸墙面，凉、干、光滑。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你的脚步自己走了过去。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你的目光，被那张床吸引了。更准确地说，是被床上传来的、一丝极其清淡幽微的香气。' }
      ]),
      U('stairdoor', '在床边停下，闻那股说不清的味道', '若有若无，需要很仔细才能捕捉到。', [
        ['旁白', '不是花香，不是果香，也不是妈妈常用的那种柔软剂的味道。'],
        ['旁白', '是一种更清冽的、带着一点点草本植物微苦后回甘的气息，又混合了阳光晒过后的干净织物味道，还有一点点……极淡的臭氧味？'],
        ['小方', '电视剧里，这种来历不明的香味往往是什么迷魂香……', 'thought'],
        ['小方', '可是……这味道……为什么有点熟悉？', 'thought'],
        ['旁白', '你用力吸了吸鼻子。清冽的草本感，干净的阳光味道，还有那一点点极其特别的、冷静的“科技”感……'],
        ['旁白', '一个模糊的影像闪过脑海——是姐姐方佳。'],
        ['旁白', '她有时候从图书馆回来，身上会带着书本和陈旧纸张的味道；有时候在厨房研究新菜谱，身上沾着食物的香气；但当她洗完澡、头发湿漉漉的，或者清晨刚醒来坐在窗边看书时，靠近了，似乎就能闻到一种类似这样……干净又有点疏离的、独特的味道。'],
        { name: '旁白', text: '你被自己这个大胆的猜测惊得心跳漏了一拍。', opts: [
          { t: '把脸凑近那个叠得整整齐齐的枕头', go: 'a' },
          { t: '退后一步，告诉自己不可能', go: 'b' },
          { t: '去看桌上那几本书和那个耳机', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你屏住呼吸，慢慢地、慢慢地弯下腰，深深地吸了一口气。那清淡的、混合着洁净与理性气息的味道，瞬间盈满感知。', next: 'z' },
        { tag: 'b', name: '旁白', text: '可你已经退不回去了。那个味道像一根细线，把你往床边拉。', next: 'z' },
        { tag: 'c', name: '旁白', text: '书脊上是基因、调控、跨物种……耳机是专业级的降噪款。这个房间的主人，显然不是爸爸，也不是妈妈。', next: 'z' },
        { tag: 'z', name: '小方', text: '没错，就是这个味道。——这里……是姐姐的房间？！', kind: 'thought' }
      ]),
      U('stairdoor', '还没想明白，另一个声音闯了进来', '“哗啦——”', [
        ['旁白', '是清晰的水流声。不是马桶那边细微的循环声，而是更大的、像是淋浴冲淋的声音——而且就在很近的地方！'],
        ['旁白', '就在那面磨砂玻璃矮墙的后面！那里不仅有马桶，还有淋浴间？'],
        ['小方', '完了完了完了。', 'thought'],
        ['旁白', '你吓得魂飞魄散，猛地直起身，瞬间从“发现秘密”的震惊模式切换到了“即将被抓包”的恐慌模式。'],
        ['旁白', '你像只受惊的兔子，下意识地想找地方躲。可这房间一目了然，除了床底下根本没地方藏。'],
        ['旁白', '就在你慌得不知道是该钻进床底还是原路爬回沙发时，那“哗啦”的水声停了。'],
        { name: '旁白', text: '紧接着，是玻璃门被拉开的滑轨声。', opts: [
          { t: '转身就往斜坡上爬', go: 'a' },
          { t: '僵在原地，一动不动', go: 'b' },
          { t: '下意识地往床后面缩', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你刚迈出一步，那扇磨砂玻璃推拉门已经被向旁边拉开了。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你的脚像是被钉在了混凝土地面上。', next: 'z' },
        { tag: 'c', name: '旁白', text: '床和墙之间只有一拳宽。你卡在那儿，进退不得。', next: 'z' },
        { tag: 'z', name: '旁白', text: '氤氲的、带着暖意的水汽率先涌出。然后，一个身影从里面走了出来。' }
      ]),
      U('stairdoor', '和裹着浴袍的姐姐，隔着三步对视', '空气凝固了，只剩空调单调的送风声。', [
        { name: '旁白', text: '刘方佳身上松松地裹着一件白色的浴袍，带子系在腰间，湿漉漉的黑色长发披散在肩头，发梢还在往下滴水。', cb: placeNpc('fangjia', -566.2, 1004.4, 0.35) },
        ['旁白', '她一只手拿着毛巾，正在擦头发。表情是全然放松的，甚至带着点沐浴后的慵懒。'],
        ['旁白', '直到她抬起眼睛——'],
        ['旁白', '她的动作，连同脸上那丝慵懒，瞬间冻结了。'],
        ['旁白', '你也僵在原地，保持着半转身想跑又没跑成的可笑姿势，眼睛瞪得圆圆的。'],
        ['方佳', '（声音带着刚沐浴后的微哑，和一种极力维持的平静）小方？'],
        ['方佳', '你……怎么会在这里？'],
        { name: '旁白', text: '这句话像一把钥匙，猛地打开了你的行动能力。', opts: [
          { t: '“对不起姐姐！我走错了我马上走！”', go: 'a' },
          { t: '“我、我就是想倒杯水……”', go: 'b' },
          { t: '什么也说不出来，只是摇头', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '（浴袍下的身体几不可察地绷紧了，一句话也没说）', next: 'z' },
        { tag: 'b', name: '方佳', text: '（沉默了几秒，声音低下去）水在楼下。', next: 'z' },
        { tag: 'c', name: '方佳', text: '（她看着你那副做贼心虚、恨不得挖个洞钻进去的表情）', next: 'z' },
        { tag: 'z', name: '小方', text: '我什么都没看见！我马上走！', kind: 'say' }
      ]),
      U('stairdoor', '转身扑向那个斜坡，连滚带爬地逃', '你根本不敢再看姐姐的表情。', [
        ['旁白', '你也顾不上什么懒人沙发了，手脚并用地扑向那个掉下来的角落，凭着记忆和求生本能抓住沙发边缘。'],
        ['旁白', '笨拙又狼狈地，把自己“滚”回上面的小空间。'],
        ['旁白', '身后，没有再传来姐姐的声音。只有你自己粗重的喘息，和布料摩擦混凝土的“沙沙”声。'],
        ['旁白', '你踉踉跄跄地冲出暗门，反手把那块滑动的墙面“砰”地一声推回原位。'],
        ['旁白', '背靠着重新变得平整的墙壁，大口喘气。耳朵里还在嗡嗡作响，脸颊烫得吓人，心脏快要从嗓子眼里跳出来。'],
        { name: '旁白', text: '这时你才发现——', opts: [
          { t: '那个懒人沙发还歪在下面', go: 'a' },
          { t: '暗门缝里还透出一线暖黄的光', go: 'b' },
          { t: '你的拖鞋掉了一只', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你想象着姐姐待会儿还要把那个沙发拖回原位，脸更烫了。', next: 'z' },
        { tag: 'b', name: '旁白', text: '那线光落在楼梯平台的木地板上，细细的一条，像谁不小心划开的口子。', next: 'z' },
        { tag: 'c', name: '旁白', text: '它孤零零地躺在墙根，正好在那个“机关”旁边。', next: 'z' },
        { tag: 'z', name: '旁白', text: '楼梯下的暗门……混凝土房间……运转的空调……叠好的被子……姐姐的浴袍和湿头发……' }
      ]),
      U('living', '扶墙走到客厅，一屁股坐在沙发上', '午后的阳光依旧温暖，客厅安静寻常。', [
        ['旁白', '所有的碎片拼凑在一起，指向一个显而易见、却让你之前从未想到的事实。'],
        ['小方', '姐姐的房间，根本不在楼上。', 'thought'],
        ['小方', '她一直，悄悄地，住在这个隐藏在楼梯下面的、像秘密基地一样的混凝土空间里。', 'thought'],
        ['旁白', '可是为什么？家里明明有空房间。二楼那扇总是关着的、对着楼梯口的门，你一直以为是储物间……'],
        ['旁白', '你想不下去。刚才那尴尬到极点的对视画面，一遍又一遍地在脑子里回放。'],
        { name: '旁白', text: '水杯还空着。你要——', opts: [
          { t: '去厨房把水倒满，装作什么都没发生', go: 'a' },
          { t: '上楼把自己关进房间', go: 'b' },
          { t: '坐在客厅，等姐姐出来', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '水从杯口溢出来，流到手上，你才回过神。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你几乎是跑上楼的。上铺的床单还是那条洗得发白的旧床单，此刻却怎么躺都不对。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你坐了整整一个小时。楼梯那边一点动静也没有。', next: 'z' },
        { tag: 'z', name: '旁白', text: '有什么东西，就在刚才，已经不一样了。你知道了姐姐住在哪里。' }
      ]),
      U('roombed', '晚上躺在上铺，翻来覆去', '这个认知带着滚烫的尴尬和一个沉甸甸的问号。', [
        ['旁白', '晚饭时姐姐没有下楼。妈妈说她在图书馆待晚了，在外面吃了。'],
        ['方琪', '（抱着枕头）哥哥，你今天怎么一直不说话？'],
        ['小方', '（含糊）……没什么。', 'say'],
        ['旁白', '夜里，你听着隔壁房间——不对，是楼下——的方向。什么也听不见。'],
        ['小方', '我该装作不知道吗？', 'thought'],
        ['小方', '可是……为什么姐姐要住在那儿？', 'thought'],
        { name: '旁白', text: '你翻了个身。', opts: [
          { t: '明天找机会跟姐姐道歉', go: 'a' },
          { t: '先什么都别说，装作不知道', go: 'b' },
          { t: '想办法弄清楚她为什么住在下面', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你在心里把道歉的话排练了三遍，每一遍听起来都很傻。', next: 'z' },
        { tag: 'b', name: '旁白', text: '有些秘密被撞破一次，就已经够糟了。再提，只会更糟。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你想起那间混凝土房间里的一切：干净的床、叠得棱角分明的被子、那盆在人工光下长得很好的绿萝。', next: 'z' },
        { tag: 'z', name: '小方', text: '姐姐……一直都在照顾这个家，也在照顾她自己。', kind: 'thought' }
      ])
    ],
    end: [['旁白', '午后的阳光依旧温暖，楼下的客厅安静寻常——但小方知道，那面米白色的墙后面，藏着一个只属于姐姐的世界。'], ['小方', '这个认知，大概会在我心里压很久。', 'thought']]
  });

  ch({ t: '开学日风波', sub: '方岛学院小学分部 · 五（3）班', time: [7, 30], wx: 'sunny', start: 'homefront', reward: 110,
    introText: '背着新书包，站在家门口等方方',
    intro: [['旁白', '清晨的阳光已经带上了夏末特有的、清透的力道，毫不吝啬地洒在方岛西岸社区的街道上。'], ['旁白', '小方背着崭新的深蓝色双肩书包，站在家门口，忍不住又调整了一下肩带的长度。'], ['小方', '第一天。别迟到，别紧张，别做任何引人注意的事。', 'thought']],
    steps: [
      U('homefront', '在门口等方方，把新书包再检查一遍', '约定的时间刚到，一个熟悉的身影就从街角蹦出来了。', [
        ['旁白', '书包是昨天和妈妈一起去买的，里面装着刚领到的新课本，散发着油墨和纸张的清新气味，还有几个简单的文具。'],
        ['旁白', '方方也背了个新书包，是亮橙色的，上面还有个夸张的火箭图案。他老远就挥着手，生怕你看不见。'],
        ['方方', '（跑近，气息有些急促）小方！这边！没睡过头吧？'],
        ['方方', '快快快，第一天可别迟到！听说新学校超——级——大！！！我昨晚都等不及了！！！'],
        { name: '旁白', text: '你被他感染了。要说什么？', opts: [
          { t: '“你这书包……火箭是不是有点歪？”', go: 'a' },
          { t: '“你昨晚几点睡的？”', go: 'b' },
          { t: '什么也不说，先走起来', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（立刻把书包转过来看）哪儿歪了？……哎，真的歪。算了，歪的火箭也是火箭！', next: 'z' },
        { tag: 'b', name: '方方', text: '十二点。翻来覆去。我还画了张学校的地图，你看——（掏出一张皱巴巴的纸）', next: 'z' },
        { tag: 'c', name: '方方', text: '（三步并两步跟上）喂喂，等等我！第一天要一起进校门才有仪式感！', next: 'z' },
        { tag: 'z', name: '旁白', text: '两人并肩朝社区外的车站走去。今天的通勤方明显多了，大多是和他们年纪相仿的小方们，空气里全是“新学期”“新班级”“听说有游泳池”的叽叽喳喳。' }
      ]),
      G('banyan', '在榕树湾站坐市内线，换学院专线', '站台上今天多了很多背新书包的小方，远处那条分支轨道通往学院区。'),
      U('banyanLobby', '刷卡进站，在站台上等学院专线', '清晨的阳光里，纵横交错的银色轨道网络显得格外密集。', [
        ['旁白', '一道道流线型的银色车厢如同被无形之力牵引着，在轨道下飞速滑过，留下一片低沉的、充满力量感的嗡鸣余韵。'],
        ['方方', '（指着远处一条分支轨道）看，那条线好像就是通往学院区的专线！听说高峰期五分钟一班，爽！'],
        ['小方', '五分钟一班……比我们以前等的班车靠谱多了。', 'thought'],
        { name: '旁白', text: '车来了。车厢里已经有不少穿着各式校服的小方。', opts: [
          { t: '抢个靠窗的位置', go: 'a' },
          { t: '站在门口，看轨道', go: 'b' },
          { t: '问方方：学院专线要坐几站？', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（挤过来）给我留点地方！', next: 'z' },
        { tag: 'b', name: '旁白', text: '列车启动，加速，城市景象在你的身体下方流畅地展开。', next: 'z' },
        { tag: 'c', name: '方方', text: '四站！我数过了。第四站下来就是小学分部。', next: 'z' },
        { tag: 'z', name: '旁白', text: '不同于环岛线的海滨风光，也不同于市内线的街景穿梭，学院专线逐渐驶离密集的居住区。窗外绿色越来越多，建筑变得疏朗，风格也更统一大气。' }
      ]),
      V('collegePlat', '“方岛学院小学分部站”到了', '列车滑入一个格外宽敞明亮的站台。', '随着人流走出车厢，通过廊桥来到出口大厅，眼前的景象让两个小方不约而同地“哇”了出来。'),
      U('schoolyard', '站在出口大厅外，看那片依山势而建的建筑群', '几栋相连的银白色大楼，巨大的玻璃幕墙映照着蓝天白云。', [
        ['旁白', '楼体不是单调的方正，而是带着优雅的弧度和错落的设计。楼宇之间是宽敞的广场、蜿蜒的步道和大片大片的草坪与花圃。'],
        ['旁白', '更远处，能看见一个标准的环形跑道操场，以及几个造型独特的球形建筑。最引人注目的是，建筑群中央最高的一栋楼顶上，有一个银白色的半球形穹顶。'],
        ['小方', '（喃喃）这也……太大了吧？', 'say'],
        ['方方', '那是！听说中学部、高中部、甚至大学预科都在这个园区里。咱们小学分部只占那边一小块。'],
        ['旁白', '他指着左前方一片相对低矮、颜色更活泼的建筑群。那边楼体多了浅黄、天蓝的装饰，墙上还有巨大的卡通图案。'],
        { name: '旁白', text: '通往小学部的路宽敞平整，还有几部观光电梯连着不同高度的平台。', opts: [
          { t: '排观光电梯', go: 'a' },
          { t: '跑那段有彩虹条纹的大楼梯', go: 'b' },
          { t: '先站在广场上把整个校区看一遍', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（在队伍里蹦）电梯慢！楼梯快！', next: 'z' },
        { tag: 'b', name: '旁白', text: '两人一口气冲上去，到顶的时候都有点喘。方方扶着膝盖，还不忘回头冲你竖拇指。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你数了数，光是能看见的楼就有七八栋。风从草坪上吹过来，带着割草的味道。', next: 'z' },
        { tag: 'z', name: '方方', text: '走！五年级报到区在这边！' }
      ]),
      U('school', '走进五（3）班的教室，找到自己的座位', '走廊又宽又亮，两侧墙上贴满了色彩鲜艳的欢迎海报。', [
        ['旁白', '教室比以前那间至少大上一半。桌椅是淡淡的原木色，看上去很舒服。每扇窗户都很大，几乎落地，窗外就是绿意盎然的庭院。'],
        ['旁白', '黑板（或者说智能屏幕）又宽又薄，讲台旁边还有一个类似控制台的东西。'],
        ['旁白', '你按照贴在桌上的名字找到了自己的座位——很巧，就在窗边。方方的座位果然在你旁边。'],
        ['方方', '（放下书包）第一天，我们坐同桌！这运气！'],
        ['旁白', '你刚想把新笔袋从书包里拿出来摆好，手肘不小心碰到了桌沿。'],
        ['旁白', '笔袋落在桌面上发出轻微“啪”一声。同时，整张桌面忽然轻轻一震，随即发出低低的、平稳的电机运转声——'],
        ['旁白', '桌面竟缓缓向上抬升了大约十厘米！笔袋顺着微微倾斜的角度滑落，“哗啦”一下掉在地上，几支笔滚了出来。'],
        { name: '旁白', text: '“哎哟！”你低呼一声。', opts: [
          { t: '赶紧弯腰去捡笔', go: 'a' },
          { t: '先看桌底是不是卡住了', go: 'b' },
          { t: '举手想叫老师：桌子坏了', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你捡起笔，刚想抬头看看是不是哪里卡住了，目光无意中扫过抬升后的桌面下方。', next: 'z' },
        { tag: 'b', name: '旁白', text: '原本应该是普通桌肚的地方，此刻露出的，竟然是一个嵌在桌面下的、薄薄的、正在亮起的屏幕。', next: 'z' },
        { tag: 'c', name: '旁白', text: '“真——”你刚蹦出一个字，就看见了桌子底下那面亮起来的屏幕，后半句话硬生生咽了回去。', next: 'z' },
        { tag: 'z', name: '小方', text: '这根本不是桌子坏了。这桌子底下藏着一台平板电脑！', kind: 'thought' }
      ]),
      U('school', '研究这张会升降的桌子', '屏幕两侧还有简单的触控区和几个接口。', [
        ['旁白', '屏幕亮着，显示着登录界面，背景是方岛学院的标志。'],
        ['小方', '所以……这是每个学生都有的？上课用的？', 'thought'],
        ['旁白', '你试着按了按桌面侧面一个不显眼的按钮。桌面又平稳无声地降了回去，严丝合缝，看起来就是一张普通的木桌。'],
        ['旁白', '再按一下，又升起来，屏幕再次出现。'],
        ['方方', '（在旁边也玩得不亦乐乎）哇塞，这比王国的学校高级多了！以后信息课是不是不用跑老远了？'],
        ['小方', '（小心翼翼把笔袋放到不会再滚落的位置，又忍不住试了两下）', 'say'],
        { name: '旁白', text: '你按了第几次？', opts: [
          { t: '再按一次，看它会不会卡住', go: 'a' },
          { t: '停下来，怕被老师看见', go: 'b' },
          { t: '帮方方看看他那张桌子的接口', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '它升降得很稳，稳得像在演示。你在心里给它打了个高分。', next: 'z' },
        { tag: 'b', name: '方方', text: '（压低声音）别停啊，我还差一次就凑够十次了。', next: 'z' },
        { tag: 'c', name: '方方', text: '（把自己的桌面升起来）你看这个接口，是不是能插耳机？', next: 'z' },
        { tag: 'z', name: '旁白', text: '班主任走了进来。是位看起来很和蔼的中年女老师，姓林。',
          cb: function () { placeNpc('teacher', 624, -598, 0.5)(); } }
      ]),
      T('teacher', 'school', '听林老师介绍新设施和课程安排', '她带着大家参观教室里的各种新设施。', [
        ['林老师', '同学们，欢迎来到五（3）班。我是你们的班主任，姓林。'],
        ['林老师', '（演示隐藏式电脑桌）这张桌子，上课是课桌，需要的时候就是电脑。轻碰两下桌面边缘，它就会升起来。'],
        ['林老师', '课程安排已经同步到你们的桌面里了。科学、艺术、信息技术，很多课都可以直接在本班或者专业教室上。'],
        ['小方', '（翻着课程表）每周两次“科学探索与实验”……', 'thought'],
        ['旁白', '课程介绍里有简单的电路连接、植物观察，甚至还有矿物识别——不知道会不会讲到蓝石？这个念头让你心里微微一动。'],
        { name: '旁白', text: '林老师走到你桌边，停了一下。', opts: [
          { t: '坐直，装得很自然', go: 'a' },
          { t: '小声问：老师，实验课会讲蓝石吗？', go: 'b' },
          { t: '低头看桌面', go: 'c' }
        ] },
        { tag: 'a', name: '林老师', text: '（笑了笑）坐窗边光线好。上课别走神就行。', next: 'z' },
        { tag: 'b', name: '林老师', text: '（顿了一下，声音放轻）会讲到一点。只是科普，别紧张。', next: 'z' },
        { tag: 'c', name: '林老师', text: '（在你桌角轻轻敲了两下）桌面升起来的时候，笔袋要放平。', next: 'z' },
        { tag: 'z', name: '旁白', text: '上午的最后一节是历史课。' }
      ]),
      W('school', '帮值日生把一摞摞新课本发到每个人桌上', '书很沉，纸味很新。', 6, '发新课本', '课本散发着油墨和纸张的清新气味。方方一边发一边念书名，念到“历史”的时候做了个鬼脸。'),
      U('school', '历史课：陈老师没有翻开课本', '一位头发花白、但精神矍铄的老先生走上讲台。', [
        ['陈老师', '同学们，欢迎来到方岛，也欢迎开始新的学习阶段。'],
        ['陈老师', '历史，不仅仅是讲述过去发生了什么，更是帮助我们理解现在，思考未来。所以，我们今天的课，不从课本的第一页开始。'],
        ['旁白', '他操作讲台屏幕，一幅巨大的图片投射出来：从高空俯瞰的、一片被皑皑白雪覆盖的连绵山脉，山脉中有一处明显的、仿佛被削平了一角的平台。'],
        ['陈老师', '我们从一个对我们所有人、对方岛、对整个族群都至关重要的时间点开始——天空王国，第二次叛乱。'],
        ['旁白', '教室里响起一阵轻微的骚动。你放在桌下的手，不自觉地握紧了。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '低头，只看自己的桌面纹理', go: 'a' },
          { t: '强迫自己抬头，看那张雪山图', go: 'b' },
          { t: '悄悄看方方', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '那些话语像冰凉的雨点，敲打在你记忆的湖面上，激起层层叠叠的、你努力想压下去的涟漪。', next: 'z' },
        { tag: 'b', name: '旁白', text: '雪线、断崖、被削平的那一角。你几乎能听见风从那儿刮过的声音。', next: 'z' },
        { tag: 'c', name: '方方', text: '（冲你挤了挤眼睛，又飞快地收回去）', next: 'z' },
        { tag: 'z', name: '旁白', text: '陈老师的声音平稳而清晰，从叛乱前夕王国能源的枯竭与社会的动荡，讲到那艘撞向蓝石核心的叛军船只，讲到防护崩溃、王国坠落的灾难瞬间。' }
      ]),
      U('school', '屏幕上跳出一张照片——蓝石生物', '一只形态狰狞、由深蓝色矿石构成的生物，正张开布满晶齿的口器。', [
        ['旁白', '你的呼吸一滞，胃部猛地缩紧。'],
        ['小方', '（用力掐了自己的手心一下）那是照片。只是照片。', 'thought'],
        ['旁白', '尽管知道那是照片，但那熟悉的、冰冷的、充满恶意的深蓝色，瞬间把你拉回那个风雪交加的峡谷。左手与身体连接处的旧伤，似乎传来一阵幻痛。'],
        ['陈老师', '（语气变得激昂）在那样至暗的时刻，依然有英雄挺身而出！'],
        ['陈老师', '在雪山之巅，在叛徒的实验室旁，一位勇敢的小方，不顾自身安危，与邪恶抗争，最终阻止了更大的阴谋！'],
        ['旁白', '屏幕上又跳出一张照片。似乎是在某个简陋的医疗点拍的，光线不太好。'],
        ['旁白', '一位小方躺在临时担架上，身上盖着毯子，胸口靠近肩膀的位置，包裹着厚厚的、浸出深色痕迹的绷带。'],
        { name: '旁白', text: '照片的角度似乎是从侧面匆忙拍下的，看不清脸。', opts: [
          { t: '盯着那个绷带的凹陷轮廓', go: 'a' },
          { t: '立刻移开视线', go: 'b' },
          { t: '在心里想：这照片是谁拍的？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '那体型，那伤痕的位置……你的心跳漏了一拍。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你看向窗外。庭院里的树在风里晃，叶子绿得很不真实。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你记得自己昏迷前，左胸上方靠近肩膀的地方被铁钩划开又撞在冰壁上。但这照片是什么时候拍的？你完全没有印象。', next: 'z' },
        { tag: 'z', name: '方方', text: '（顶了顶你，小声）兄弟快看！你载入史册了！！照片旁边拿包的那个就是我！' }
      ]),
      U('school', '陈老师忽然提高了音量，目光扫向教室', '“而这位小英雄……他，今天，就坐在我们的教室里！”', [
        ['陈老师', '（目光如电，声音里充满不容置疑的崇敬）他就是——刘小方同学！'],
        ['旁白', '轰！仿佛一颗炸弹在教室里炸开。所有目光齐刷刷地聚焦过来，带着震惊、好奇、难以置信，以及迅速燃起的崇拜。'],
        ['旁白', '你只觉得“嗡”的一声，全身的血液好像都冲到了头顶，又瞬间褪得干干净净。'],
        ['小方', '（僵在座位上，手冰冷）为什么老师会知道？还当着全班的面……', 'thought'],
        ['旁白', '陈老师似乎完全没感受到你的窘迫，开始更加详细地讲述“小英雄”的“事迹”，当然，是经过美化和简化的版本。'],
        ['旁白', '你如坐针毡，每一秒都像一个世纪那么漫长。只能死死低着头，盯着桌面上一个微小的木纹结节。'],
        { name: '旁白', text: '下课铃响了，简直是天籁之音。你刚要抓书包冲出去——', opts: [
          { t: '站起来，微笑，接受现实', go: 'a' },
          { t: '低头往外挤', go: 'b' },
          { t: '先小声跟陈老师说：能不能别讲了', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你刚站起来，就被围住了。', next: 'z' },
        { tag: 'b', name: '旁白', text: '门口已经堵了三层，隔壁班听到风声的小方块们挤在窗边，兴奋地指指点点。', next: 'z' },
        { tag: 'c', name: '陈老师', text: '（愣了一下，压低声音）……哦。抱歉，孩子。我以为你会高兴。', next: 'z' },
        { tag: 'z', name: '旁白', text: '“真的是他吗？”“能要个签名吗？”“合个影！我要发朋友圈！”“听说他爸还是天空王国总工程师呢！”' }
      ]),
      U('school', '被里三层外三层地围住', '签名的本子、课本、甚至校服递到你面前。', [
        ['旁白', '手机和相机的提示音、闪光灯晃得你眼花。你手忙脚乱，脸烫得能煎鸡蛋，只能机械地应付着。'],
        ['小方', '（不断重复）没有没有……谢谢……过奖了……', 'say'],
        ['旁白', '方方奋力想挤进来帮你解围，但人太多，效果甚微。'],
        ['方方', '（在人缝里喊）让一让！让一让！英雄也要喝水！'],
        ['旁白', '直到下一节课的老师进来，大家才勉强散去。'],
        ['小方', '（瘫坐在椅子上，长长吐出一口气）我现在尬得想立刻转学……', 'say'],
        { name: '旁白', text: '方方同情地拍拍你。', opts: [
          { t: '“你刚才怎么不救我？”', go: 'a' },
          { t: '把脸埋进胳膊里', go: 'b' },
          { t: '“算了，反正都过去了。”', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '我救了！我喊了三遍“让一让”！', next: 'z' },
        { tag: 'b', name: '方方', text: '（在旁边坐下）撑住，兄弟。习惯就好，习惯就好……说不定明天他们就没这么新鲜了。', next: 'z' },
        { tag: 'c', name: '方方', text: '对。而且你今天多了一个好处：以后值日没人敢让你擦黑板。', next: 'z' },
        { tag: 'z', name: '旁白', text: '话是这么说，但一整天，你都能感受到那种无处不在的、好奇的、探究的目光。' }
      ]),
      V('track', '下午体育课：四百米环形跑道、足球场、篮球场', '新操场确实大得离谱。', '去洗手间有人行注目礼，在走廊走路有人小声议论。你只想赶紧跑起来，让风吹散那些目光。'),
      U('track', '自由活动：在足球门柱后面找到躺着的方方', '放眼望去，到处是奔跑跳跃的小方块，穿着统一的运动服，看起来都差不多。', [
        ['小方', '（嘟囔）这操场大是大了，找人真费劲。', 'say'],
        ['方方', '（躺在草坪上嘿嘿一笑）锻炼你眼力嘛。'],
        ['旁白', '你在他旁边坐下。草有点扎，太阳晒得人发困。'],
        ['方方', '说真的，你还好吧？历史课那会儿，你脸都白了。'],
        ['小方', '……', 'say'],
        { name: '旁白', text: '你要怎么回答？', opts: [
          { t: '老实说：看到那张照片，胃里不舒服', go: 'a' },
          { t: '“没事。就是不想被当成展品。”', go: 'b' },
          { t: '“你说，陈老师怎么知道是我？”', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（沉默了一会儿）我也一样。看到那张雪山图的时候，我腿都软了。', next: 'z' },
        { tag: 'b', name: '方方', text: '懂。你又不是展品。你是刘小方，我兄弟。', next: 'z' },
        { tag: 'c', name: '方方', text: '呃……方族百科？上面连我爸的名字都有。', next: 'z' },
        { tag: 'z', name: '旁白', text: '放学的铃声终于响了。' }
      ]),
      U('school', '放学前，林老师拿着一叠彩色传单走进来', '“同学们，稍等一下，发个通知。”', [
        ['旁白', '传单传到手里。设计得很精美，顶部用活泼的美术字写着：“方岛学院首届校园文化美食节！”'],
        ['旁白', '下面有具体时间、地点，还画着各种令人垂涎欲滴的食物卡通图案：旋风土豆、章鱼小丸子、彩虹冰淇淋、巨无霸汉堡……'],
        ['旁白', '地点栏写着：方岛学院中央大操场。'],
        ['方方', '（用力顶了你一下，眼睛发亮）看！下周末！在学院操场！肯定有很多好吃的！咱们一起来吧？'],
        ['旁白', '你的注意力却被“方岛学院中央大操场”这几个字吸住了。你抬头看向窗外远处那片属于中学部、高中部的、更宏伟的建筑群。'],
        ['小方', '方方，这上面写的“方岛学院”……是哪里？是指我们小学部吗？还是……', 'say'],
        { name: '旁白', text: '你指了指传单，又指了指窗外更远的那些楼宇。', opts: [
          { t: '把传单举到窗边比对', go: 'a' },
          { t: '问：中学部那边是不是有观众席？', go: 'b' },
          { t: '把传单小心折好，收进书包', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（凑过来看，挠头）嗯……好像是指整个园区吧？小学、中学、高中都算方岛学院。', next: 'z' },
        { tag: 'b', name: '方方', text: '对！听说他们那边操场有观众席，还有灯光呢！', next: 'z' },
        { tag: 'c', name: '旁白', text: '传单上的食物图案仿佛散发着诱人的香气，暂时冲淡了白日里积攒的尴尬和疲惫。', next: 'z' },
        { tag: 'z', name: '小方', text: '方岛学院……我们只是在这个巨大“学院”的小学部分。', kind: 'thought' }
      ]),
      G('homefront', '和方方一起坐学院专线回家', '回栖霞社区街道。'),
      U('roombed', '晚上躺在上铺，把传单摊在眼前', '彩色的纸在台灯下亮得有点不真实。', [
        ['旁白', '楼下传来妈妈和方佳说话的声音。方琪跑上楼，把她的图画本往你床上一扔，又跑下去了。'],
        ['小方', '那些更高的楼，更先进的设施，那些走来走去的、看起来更成熟的中学生、高中生……都属于这个“方岛学院”。', 'thought'],
        ['小方', '一个比我预想中更大、更复杂的世界，好像刚刚在我面前掀开了一角。', 'thought'],
        ['旁白', '而美食节，会不会是通往那个更大世界的一扇小窗？'],
        { name: '旁白', text: '你把传单贴在床头。', opts: [
          { t: '在传单背面写下要卖什么', go: 'a' },
          { t: '关灯，先睡', go: 'b' },
          { t: '下楼去问妈妈：摆摊要多少钱？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '“蛋炒饭”“黑胡椒牛排”——你写了两个，又划掉了一个。', next: 'z' },
        { tag: 'b', name: '旁白', text: '黑暗中，那张纸的轮廓还亮在眼前。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（在客厅抬头）摆摊？你先把作业写完。', next: 'z' },
        { tag: 'z', name: '小方', text: '下周末。中央大操场。', kind: 'thought' }
      ])
    ],
    end: [['旁白', '白天积攒的尴尬和疲惫，被那张彩色传单冲淡了些。'], ['小方', '美食节，会不会是通往那个更大世界的一扇小窗？', 'thought']]
  });

  ch({ t: '美食节', sub: '四百块本金 · 大学部生活区 · 中央大操场', time: [21, 50], wx: 'sunny', start: 'living', reward: 160,
    introText: '妈妈数出四张一百方币，放在桌上',
    intro: [['旁白', '方岛的夜幕降临时，总带着海风褪去燥热后的清爽。晚上快十点，客厅的灯亮着。'], ['旁白', '小方看着妈妈周方零点出的四张百元钞票，又看看旁边眼睛发亮的妹妹，感觉手里薄薄的纸币有点烫手。'], ['小方', '四百块。买食材，去方岛学院美食节摆摊，自己赚钱。', 'thought']],
    steps: [
      U('living', '在客厅接过四百块本金，听爸妈的嘱咐', '爸爸的表情还挺认真。', [
        ['爸爸', '算是社会实践，也是锻炼。赔了赚了都是经验。'],
        ['爸爸', '注意安全，别买不干净的东西。'],
        ['旁白', '方佳已经回学校宿舍了，临走前拍了拍你的肩，留下一句“别紧张，就当玩”。'],
        ['方琪', '（举着小手）我要做黄金蟹粉炒饭！'],
        ['妈妈', '（把一个带拉链的小腰包递给你）钱放这里，系在腰上，别离身。琪琪的包只放几十块零钱。'],
        { name: '旁白', text: '你把钞票一张张装进腰包。', opts: [
          { t: '系紧腰包，拍了拍：没问题', go: 'a' },
          { t: '问妈妈：赔了怎么办？', go: 'b' },
          { t: '让方琪也摸摸那四张钞票', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '（笑了一下）这才像个小老板。', next: 'z' },
        { tag: 'b', name: '妈妈', text: '赔了就赔了。反正你们要自己想办法挣回来。', next: 'z' },
        { tag: 'c', name: '方琪', text: '（很郑重地摸了一下）好厚。哥哥，我们不能弄丢。', next: 'z' },
        { tag: 'z', name: '旁白', text: '出门。夜里的社区街道很安静，只有路灯和偶尔驶过的车。' }
      ]),
      G('banyan', '带方琪走去榕树湾站', '夜晚的车站比白天安静些，灯光亮如白昼。'),
      U('banyanGate', '在闸机前被工作人员叫住了', '她看了看小方，又看了看还不到他胸口高的方琪。', [
        ['工作人员', '（弯下腰，温和地）小朋友，你妹妹年龄太小，按规定不能单独跟随未成年兄长乘坐空铁哦，需要有成人陪同。'],
        ['工作人员', '或者，让她跟我们工作人员坐一趟车，在目的地站台交接，可以吗？'],
        ['旁白', '小方的脸“腾”地热了。又来了，这种因为年龄和身高带来的、让人无处可逃的尴尬。周围等车的人投来若有若无的目光。'],
        ['方琪', '（懵懂地仰着小脸，小手揪住你的衣角）'],
        { name: '旁白', text: '你把手举起来，想说“我能照顾好她”，可话到嘴边……', opts: [
          { t: '“那……麻烦您了。”', go: 'a' },
          { t: '蹲下来，仔细叮嘱方琪', go: 'b' },
          { t: '先给妈妈打个电话', go: 'c' }
        ] },
        { tag: 'a', name: '工作人员', text: '（点点头）放心，我会一直牵着她。', next: 'z' },
        { tag: 'b', name: '小方', text: '琪琪，你跟这位阿姨坐下一趟车，就坐在阿姨旁边，不要乱跑。到了“方岛学院站”，哥哥在站台出口等你，绝对不乱走，知道吗？', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（在电话里）听工作人员的。方岛的规定严，是为你们好。', next: 'z' },
        { tag: 'z', name: '方琪', text: '（乖乖点头，把手交给工作人员）哥哥等我。' }
      ]),
      U('banyanPlat', '独自登上空铁，二十分钟后到方岛学院站', '璀璨的灯火连成一片光的海洋，比白天多了几分梦幻。', [
        ['旁白', '车厢里人不多。列车高速而安静地穿行在轨道网络间，偶尔与其他列车交错而过，只留下一道光痕。'],
        ['小方', '一个人坐车，怎么反而更不自在了。', 'thought'],
        ['旁白', '二十分钟后，列车平稳滑入“方岛学院站”。这个站台比社区站大了不止一倍，装饰也更富艺术感，穹顶有星辰般的灯光点缀。'],
        { name: '旁白', text: '你在出口处焦灼地等了大概五分钟。', opts: [
          { t: '贴着玻璃看进站的列车', go: 'a' },
          { t: '来回踱步，数着秒', go: 'b' },
          { t: '给方琪的终端发消息（她不会看）', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '一列一列地看。第三列车的门开了。', next: 'z' },
        { tag: 'b', name: '旁白', text: '五分钟长得像五十分钟。', next: 'z' },
        { tag: 'c', name: '旁白', text: '消息发出去，当然没有回复。你自己都觉得好笑。', next: 'z' },
        { tag: 'z', name: '旁白', text: '下一趟车进站了。方琪被工作人员牵着，完好无损地走了出来。' }
      ]),
      U('collegeLobby', '在巨大的交通枢纽大厅里抬头看指示牌', '挑高极高，指示牌密密麻麻。', [
        ['方琪', '（扑过来）哥哥！阿姨给我看了窗外的灯！'],
        ['小方', '（赶紧道谢，接过妹妹的手）谢谢您。'],
        ['旁白', '走出站台，连接的是一个巨大的、挑高极高的交通枢纽大厅。“学院生活区”“教学核心区”“科研实验区”“体育场馆群”——光是看着这些牌子，就有点眼晕。'],
        ['小方', '（喃喃）这真的只是一个“学校”吗？', 'say'],
        ['方琪', '哥哥，超市在哪边？我们要买螃蟹！'],
        { name: '旁白', text: '按妈妈给的清单，得先采购食材。大厅下层就有一家挺大的生鲜超市。', opts: [
          { t: '牵好方琪，直接下楼', go: 'a' },
          { t: '先把指示牌全部看一遍', go: 'b' },
          { t: '在超市门口推一辆购物车', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '自动扶梯往下，冷气和鱼腥味一起涌上来。这个点了，还有不少学生在购物。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（拽你的手）哥哥，我们不是来参观的……', next: 'z' },
        { tag: 'c', name: '旁白', text: '方琪爬上购物车的儿童座椅，两条腿晃得起劲。', next: 'z' },
        { tag: 'z', name: '旁白', text: '生鲜超市灯火通明。' }
      ]),
      C('collegeLobby', 4, '美食节食材', '在超市里买齐：螃蟹、柠檬、百香果、蜂蜜', '方琪坚持要做“黄金蟹粉炒饭”，你只好去水产区挑了几只看起来最活泼的螃蟹。'),
      U('collegeLobby', '正低头对比红茶包的价格，旁边传来“哎呀”一声', '一辆亮蓝色的小型折叠购物车差点撞上你的推车。', [
        ['方方', '（抚着胸口）小方？你也在这儿！吓死我了，我刚还在想这大晚上的谁能叫我名字……'],
        ['旁白', '他身后，玲阅姐姐也走了过来。今晚她穿了条简单的浅蓝色连衣裙，头发柔顺地披着，手里拿着个便签本，似乎正在核对要买的东西。'],
        ['小方', '玲阅姐姐？周方方？！你也来美食节？……不对！', 'say'],
        ['旁白', '你脑子里瞬间拉响警报。玲阅姐姐 + 厨房 = 未知恐怖料理。上次那顿“惊喜”晚餐的惨烈回忆汹涌而来，嘴里的生腥味和咸到发苦的感觉仿佛又复活了。'],
        ['小方', '（打了个不易察觉的寒颤）那恐怕不是美食节，是“试毒大会”了……', 'thought'],
        { name: '旁白', text: '方方似乎看穿了你的脸色。', opts: [
          { t: '委婉地问：姐姐也掌勺吗？', go: 'a' },
          { t: '直接僵在原地', go: 'b' },
          { t: '拉着方琪往后退半步', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（哈哈一笑，拍了拍姐姐的后背）安啦安啦！我姐不下厨，她负责咱们摊位的“门面”！', next: 'z' },
        { tag: 'b', name: '方方', text: '（憋笑）兄弟，你脸色跟那天吃鸡肉的时候一模一样。', next: 'z' },
        { tag: 'c', name: '玲阅', text: '（推了推眼镜，好像明白了什么，有点不好意思）我今晚不碰锅。真的。', next: 'z' },
        { tag: 'z', name: '方方', text: '（压低声音，语气里满是自豪）我姐在大学那会儿参加过舞蹈社，拿过奖的！这次咱们摊位，就靠我姐在门口跳舞招揽顾客！做饭的活儿，归咱俩！' }
      ]),
      U('collegeLobby', '听方方说“我姐负责跳舞”，你把心放回原处', '世界安全了。', [
        ['小方', '（长长地、悄悄地舒了一口气，连忙露出真诚的笑容）那太好了！玲阅姐姐跳舞一定很好看！'],
        ['玲阅', '（笑起来，眼睛弯了弯）尽力。我这几天都在练。'],
        ['方方', '（拍着购物车）结账结账！宿舍里还有些调料和工具，直接去我姐宿舍准备更方便。'],
        ['旁白', '采购完毕，四人一起结账走出超市。'],
        { name: '旁白', text: '你主动——', opts: [
          { t: '拎最重的两个袋子', go: 'a' },
          { t: '把方琪抱上购物车推着走', go: 'b' },
          { t: '问玲阅：宿舍远不远？', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（也拎起两袋）好兄弟！', next: 'z' },
        { tag: 'b', name: '方琪', text: '（扶着车把）我是船长！', next: 'z' },
        { tag: 'c', name: '玲阅', text: '十八楼。走一段，穿过生活区就到。', next: 'z' },
        { tag: 'z', name: '旁白', text: '他们跟着周玲阅，走向所谓的“方岛学院”生活区。' }
      ]),
      G('college', '穿过生活区：图书馆、咖啡馆、书店、小电影院', '路旁建筑造型各异，路上都是抱着书、踩着滑板、三五成群说笑的年轻方。'),
      U('college', '走到 18 楼楼下，玲阅翻遍了包', '门禁需要刷卡。', [
        ['旁白', '周围的建筑从教学风格逐渐过渡成公寓式建筑，设计感十足，阳台上还晾着衣服、种着花草。'],
        ['小方', '（看着手机导航）我这个小蓝点，二十多分钟前就已经在“方岛学院”的范围里了……', 'say'],
        ['小方', '（心想）这哪里是学校，这根本就是一个功能齐全的小型城镇社区。', 'thought'],
        ['玲阅', '（指着不远处一栋二十多层的浅灰色公寓楼）我们宿舍就在前面那栋，18 楼。'],
        ['玲阅', '（摸了摸小包，懊恼）啊，好像忘记带门禁卡了……可能落在刚才的超市了？'],
        ['方方', '（哀嚎）不是吧姐！那怎么办？再回去找？'],
        { name: '旁白', text: '就在这时，你的终端响了一下。', opts: [
          { t: '先看是谁发来的', go: 'a' },
          { t: '提议：我跑回超市找找', go: 'b' },
          { t: '抬头看 18 楼有没有灯', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '是姐姐方佳：“到楼下了？我看到你们了。稍等。”', next: 'z' },
        { tag: 'b', name: '玲阅', text: '（拉住你）等等——有消息。', next: 'z' },
        { tag: 'c', name: '旁白', text: '十八楼有一扇窗亮着。然后，楼下大堂的门锁“咔哒”一声轻响，自动打开了。', next: 'z' },
        { tag: 'z', name: '方佳', text: '（对讲系统里，声音温和）玲阅？是小方和方方吧？老弟老妹闺蜜你们直接上来，1802。' }
      ]),
      U('college', '进了 1802——这哪里像“宿舍”', '进门是个小玄关，左手边是干净的卫生间。', [
        ['旁白', '再进去是开阔的客厅兼餐厅，连着一个小小的开放式厨房。客厅有两扇门，分别通向两个独立的卧室。'],
        ['旁白', '米色的沙发，原木色的餐桌，墙上挂着装饰画，窗台上放着绿植，电视柜上摆着一些书籍和小摆设。整洁，明亮，充满生活气息。'],
        ['小方', '（忍不住）这就是大学宿舍？', 'say'],
        ['方佳', '（刚回来不久，换了身舒适的居家服，头发随意挽着）居民楼改造的公寓式宿舍，两人一套，有独立卫浴和厨房，卧室是分开的。'],
        ['方佳', '（指了指两个关着的门）我和玲阅各住一间。比老王国大学那种上下铺的集体宿舍好多了。'],
        { name: '旁白', text: '最后那点拘谨也消散了。', opts: [
          { t: '“那我睡沙发就行！”', go: 'a' },
          { t: '先去看看那个小厨房', go: 'b' },
          { t: '把方琪抱到餐椅上', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '（笑）今晚谁都不睡。做完就去操场。', next: 'z' },
        { tag: 'b', name: '方佳', text: '（跟过来）锅在下面，刀在抽屉，小心。', next: 'z' },
        { tag: 'c', name: '方琪', text: '（晃着腿）姐姐，我要处理螃蟹！', next: 'z' },
        { tag: 'z', name: '旁白', text: '接下来就是准备食材的重头戏。' }
      ]),
      W('college', '在小厨房里洗水果、切柠檬、泡茶、调糖浆', '按 E 一样样来。', 6, '备料', '宿舍里果然有个小型的制冰机，这下连冰块都有了，果茶的准备非常顺利。'),
      U('college', '看方琪“处理螃蟹”，看方佳拆蟹', '方琪雄心勃勃地宣布她会蒸螃蟹。', [
        ['方琪', '（理直气壮）我只吃蟹黄呀！把蟹黄挑出来就好了嘛！'],
        ['方佳', '（看看在锅里张牙舞爪的螃蟹，又看看眼巴巴只等着吃黄的妹妹，哭笑不得）你呀，这么吃太浪费了，而且这也太亏本了吧！'],
        ['方佳', '一天下来本金都要被你亏光了。蟹肉也很好吃的！！！算了，我来帮你拆吧。'],
        ['旁白', '她系上围裙，手法熟练地将蒸好的螃蟹取出，敲敲剪剪，很快就把完整的蟹肉和蟹黄分门别类剔了出来。'],
        ['旁白', '动作又快又干净，蟹壳堆得像小山。'],
        ['方琪', '（看得目不转睛，满眼崇拜）哇塞，姐姐好厉害！！！'],
        { name: '旁白', text: '你在旁边看着，要——', opts: [
          { t: '偷师：把敲蟹的手法记下来', go: 'a' },
          { t: '帮姐姐把蟹壳收进垃圾袋', go: 'b' },
          { t: '偷偷尝一小块蟹黄', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '（头也不抬）关节处下剪，别硬掰。记住了？', next: 'z' },
        { tag: 'b', name: '方佳', text: '（把袋子递给你）谢谢。手别碰生水。', next: 'z' },
        { tag: 'c', name: '方佳', text: '（手一拍）洗手！', next: 'z' },
        { tag: 'z', name: '旁白', text: '方方那边就简单多了。一口小汤锅，加水，烧开，扔进几片姜，然后大把地放入肥牛卷，撒盐，撒白胡椒粉，再扔一把青菜。' }
      ]),
      U('college', '你低头切着柠檬，一抬头——姐姐手上全是暗红色', '她手里的刀在灯光下闪过一道寒光。', [
        ['旁白', '握着刀的那只手上——沾满了暗红色的、黏稠的液体！'],
        ['旁白', '你脑子里“轰”的一声，全身的血液仿佛瞬间冻住。'],
        ['旁白', '雪山上，铁钩上滴落的血，自己身上崩裂的伤口渗出的血，那冰冷腥黏的触感，混合着剧痛和死亡的恐惧，如同冲破堤坝的洪水，猛地将你淹没。'],
        ['旁白', '你呼吸一窒，手里的柠檬“啪嗒”掉在料理台上，脸色瞬间变得惨白，身体不受控制地晃了一下，下意识地后退半步，撞到了身后的餐椅。'],
        ['方佳', '（立刻转过头，看到你惨白的脸色和惊骇的目光，愣了一下，随即意识到什么）小方？'],
        { name: '旁白', text: '你的反应是——', opts: [
          { t: '张嘴，却发不出声音', go: 'a' },
          { t: '盯着她的手，往后退', go: 'b' },
          { t: '用力闭上眼，数三下', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '（迅速把沾着血的手举到眼前，又看了看案板，脸上露出懊恼和了然）是牛排的血水。', next: 'z' },
        { tag: 'b', name: '方佳', text: '（赶紧把刀放下，快步走到水槽边冲洗双手）你看，是牛肉。', next: 'z' },
        { tag: 'c', name: '旁白', text: '一、二、三。你睁开眼，姐姐已经在水槽边了。', next: 'z' },
        { tag: 'z', name: '方佳', text: '（擦干手，走过来，想碰碰你，又停住，声音放得又轻又缓）没事了。你看，是牛肉，新鲜牛肉的血水。不是别的。深呼吸，小方，看着我，没事了。' }
      ]),
      U('college', '心跳慢慢平复下来', '案板上的牛排纹理清晰。', [
        ['旁白', '她重复着，眼神坚定而温和。你剧烈的心跳慢慢平复，冰冷的手恢复了一点温度。'],
        ['旁白', '那股令人作呕的血腥幻觉才渐渐消散。'],
        ['小方', '（有些脱力地扶住椅背，低低地“嗯”了一声，不敢看姐姐的眼睛）', 'say'],
        ['旁白', '你为自己突如其来的失态感到羞愧。'],
        ['方佳', '（没再多说，只是轻轻揉了揉你的头顶，转身继续处理牛排）'],
        { name: '旁白', text: '你要——', opts: [
          { t: '小声说：对不起', go: 'a' },
          { t: '重新拿起那颗柠檬', go: 'b' },
          { t: '过去帮她按住牛排', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '（背对着你）没什么好对不起的。手别停。', next: 'z' },
        { tag: 'b', name: '旁白', text: '柠檬在案板上滚了一下。你切下去，刀落得很稳。', next: 'z' },
        { tag: 'c', name: '方佳', text: '（抬头看了你一眼，嘴角动了一下）按这儿。别松。', next: 'z' },
        { tag: 'z', name: '旁白', text: '准备工作总算在一种微妙的氛围中完成了。食材、工具、备用的移动电源和照明灯，分门别类装进几个大保温箱。' }
      ]),
      G('track', '推着方方的蓝色小推车，走向中央大操场', '越靠近操场，人流越密集，喧嚣声、音乐声、食物的香气混杂在温暖的夜风里。'),
      U('track', '在拥挤的摊位间找到空位，赶紧占领', '彩灯串和装饰旗帜拉出绚烂的光带，每个摊位都冒出腾腾热气。', [
        ['旁白', '巨大的操场被临时划分成无数个小摊位。烤串的滋滋声，铁板的嗞啦声，摊主的吆喝声，学生的笑闹声，汇成一片欢乐的海洋。'],
        ['方方', '（推着车在人缝里穿）让一让！热汤！小心热汤！'],
        ['旁白', '幸好来得不算太晚。在靠近边缘、相对安静但人流依然可观的地方，找到了一个空着的、带遮阳棚和简易料理台的摊位。'],
        ['旁白', '棚子角落里还挂着一台嗡嗡作响的旧空调扇，吹出阵阵凉风。这简直是黄金位置！'],
        ['方佳', '（放下箱子）就这儿。押金去交一下。'],
        { name: '旁白', text: '挂牌子的时候——', opts: [
          { t: '把招牌挂得正正的', go: 'a' },
          { t: '念一遍招牌上的字', go: 'b' },
          { t: '让方琪来挂', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '方方用歪歪扭扭的艺术字写的招牌：“黄金组合小吃摊”。', next: 'z' },
        { tag: 'b', name: '方方', text: '（叉腰）“黄金组合”！霸气吧！', next: 'z' },
        { tag: 'c', name: '方琪', text: '（踮着脚，把牌子挂歪了）这样好看！', next: 'z' },
        { tag: 'z', name: '方佳', text: '（系上围裙）开火。' }
      ]),
      W('track', '出摊：煎牛排粒、炒蟹粉饭、打果茶、看住汤锅', '按 E 招呼一波又一波客人。', 10, '摊位出餐', '铁板滋滋作响，黑胡椒的香气腾起；果茶桶里冰块碰撞，清甜的果香弥漫开来。'),
      U('track', '玲阅姐姐走到摊位前的空地上，音乐响了', '一首节奏轻快活泼的流行曲。', [
        ['旁白', '起初还有些生涩和不好意思，但很快，舞蹈社的功底显现出来。她的动作变得流畅而富有韵律，裙摆随着旋转轻轻扬起。'],
        ['旁白', '她本来样貌就出众，气质干净，这一跳，立刻吸引了不少目光。'],
        ['旁白', '“哇！快看那边！是周玲阅学姐！”“真的是她！她在跳舞！”“走走走，去看看，顺便买点吃的！”'],
        ['方方', '（一边搅汤一边得意）看见没！我就说吧！'],
        ['方琪', '（踮脚张望）玲阅姐姐好漂亮！'],
        { name: '旁白', text: '摊位前迅速聚拢了一小群人。你要——', opts: [
          { t: '大声吆喝：果茶现调的！', go: 'a' },
          { t: '先把果茶桶的龙头擦一遍', go: 'b' },
          { t: '偷看姐姐煎牛排的火候', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '有人立刻掏出终端扫码。第一杯果茶递出去的时候，你手都在抖。', next: 'z' },
        { tag: 'b', name: '旁白', text: '龙头擦得锃亮。第一杯倒出来，颜色漂亮得像晚霞。', next: 'z' },
        { tag: 'c', name: '方佳', text: '（头也不抬）别看了。想吃得等收摊。', next: 'z' },
        { tag: 'z', name: '旁白', text: '生意比预想中火爆。准备的食材以惊人的速度消耗着。' }
      ]),
      U('track', '趁姐姐不注意，用签子扎了一块刚出锅的牛排粒', '烫得直哈气也舍不得吐。', [
        ['旁白', '外焦里嫩，撒上简单的黑胡椒和盐就美味无比。你三两下吞进肚子，满足地眯起眼。'],
        ['方佳', '（瞥见你偷吃的小动作，嘴角微扬，没说什么，只是又往你手里塞了一小块）'],
        ['方佳', '对了，你不是最喜欢吃臭豆腐吗？这次怎么没想着做？'],
        ['小方', '（被糖浆弄得手黏糊糊的，头也不抬）臭豆腐？那个太难做了，又要卤水又要发酵，咱们这条件哪行啊。还是果茶简单。', 'say'],
        ['方佳', '（笑了笑，没再追问）'],
        { name: '旁白', text: '这时，一个客人指着你的果茶问——', opts: [
          { t: '“加冰还是不加冰？”', go: 'a' },
          { t: '“要不要试试百香果味的？”', go: 'b' },
          { t: '先递给他一杯试喝', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '“加冰！”你利落地舀冰，杯子外壁立刻起了一层白雾。', next: 'z' },
        { tag: 'b', name: '旁白', text: '“百香果的好喝。”那人犹豫了两秒，掏出了终端。', next: 'z' },
        { tag: 'c', name: '旁白', text: '他喝完，愣了一下，回头喊：“这边果茶不错！都来一杯！”', next: 'z' },
        { tag: 'z', name: '旁白', text: '时间在忙碌和喧嚣中飞逝。夜色渐深，气氛却越发高涨。' }
      ]),
      U('track', '凌晨一点，组织方广播提醒收摊', '人流渐渐散去。', [
        ['旁白', '四个人都累得够呛，但清点“战果”时，疲惫一扫而空。'],
        ['方佳', '（把最后一叠零钱推到一起）扣除食材成本、摊位押金……净赚二百多。'],
        ['方方', '（叉着腰）加上阿姨给的四百本金，我们现在手里有六百多！'],
        ['方琪', '（小脸通红）我炒的饭卖完了！'],
        ['旁白', '小方看着终端里增加的余额，心里涨满了成就感。虽然亏损了一块牛排——主要被他偷吃了。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把本金单独收好', go: 'a' },
          { t: '请方方喝一杯没卖完的果茶', go: 'b' },
          { t: '把赚的钱数给方琪看', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '四百块，一张不少。你把腰包重新系紧。', next: 'z' },
        { tag: 'b', name: '方方', text: '（一口喝完）这杯值！', next: 'z' },
        { tag: 'c', name: '方琪', text: '（一张张数，数到一半就乱了）好多！', next: 'z' },
        { tag: 'z', name: '旁白', text: '美食节落幕，灯火阑珊。大学生们各自散去。' }
      ]),
      G('college', '在宿舍楼下和姐姐、玲阅姐、方方道别', '大学生们都住校，这个点回社区的空铁上，人少了很多。'),
      U('coralPlat', '空铁上，方琪靠在肩上已经困得迷迷糊糊', '窗外的城市灯火流转。', [
        ['旁白', '你轻轻摸着腰间小包里那厚实了一些的钞票，望着窗外飞速倒退的、属于方岛学院的璀璨灯火，心里有种奇异的充实感。'],
        ['方琪', '（含糊）哥哥……明天还卖吗……'],
        ['小方', '（小声）明天不上学吗。', 'say'],
        ['小方', '（心想）热闹散场，夜晚归于平静，但有些东西留了下来。', 'thought'],
        { name: '旁白', text: '这时候你想的是——', opts: [
          { t: '姐姐跳舞时飞扬的裙角', go: 'a' },
          { t: '那块偷吃成功的、带黑胡椒香气的牛排', go: 'b' },
          { t: '账户里增加的数字', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '还有她跳舞时，脚尖点地的那一下。你从没见过姐姐那样笑。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你咽了一下口水。糟糕，又饿了。', next: 'z' },
        { tag: 'c', name: '旁白', text: '薄薄的一叠，带着余温。这是你第一次靠自己挣到的钱。', next: 'z' },
        { tag: 'z', name: '旁白', text: '空铁平稳地滑向家的方向，载着疲惫，也载着小小的、温暖的收获。' }
      ])
    ],
    end: [['方琪', '哥哥，我们赚到钱了！'], ['小方', '这真是漫长而有趣的一晚。', 'thought']]
  });

  ch({ t: '旧的不去，新的不来！', sub: '旧手机罢工 · 十二张百元方币 · 方芯 Z50', time: [9, 40], wx: 'sunny', start: 'roombed', reward: 120,
    introText: '旧手机忽然震了一下，然后黑屏了',
    intro: [['旁白', '清晨的阳光透过百叶窗的缝隙，在木地板上切出几道亮白的光条。小方趴在上铺，划拉着那台旧手机。'], ['旁白', '这手机是旧天空王国时代的老型号了，外壳边角摔出细密的裂纹，屏幕上也有几道不明显的划痕。'], ['小方', '美食节的照片……这张方方脸都糊了。', 'thought']],
    steps: [
      U('roombed', '翻到一张煎牛排的特写，掌心忽然一震', '极其轻微，像机器内部某个小零件最后痉挛了一下。', [
        ['旁白', '眼前亮着的屏幕，毫无征兆地，瞬间熄灭了。变成一片纯粹的、深不见底的黑。'],
        ['小方', '嗯？', 'say'],
        ['旁白', '手指又划了一下。没反应。按侧面的电源键。没反应。长按电源键，心里默数十秒、二十秒……屏幕依旧沉寂如深潭。'],
        ['小方', '没电了？昨晚睡前还有百分之三十多。', 'thought'],
        { name: '旁白', text: '你爬下床，从书桌抽屉里翻出充电线。', opts: [
          { t: '插上电，等充电提示音', go: 'a' },
          { t: '换一根备用线再试', go: 'b' },
          { t: '拿吹风机冷风吹接口', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '熟悉的提示音没有响起，屏幕也没有显示任何充电图标。半分钟后，它静静地躺在桌上，像一块冰冷的、灰色的方砖。', next: 'z' },
        { tag: 'b', name: '旁白', text: '还是没反应。你又把它拿到耳边听了听——没有任何风扇或电流的嗡鸣，死寂一片。', next: 'z' },
        { tag: 'c', name: '旁白', text: '冷风呼呼地吹在接口上。你甚至找来一根针，小心翼翼地清了一遍可能存在的灰尘。一切徒劳。', next: 'z' },
        { tag: 'z', name: '小方', text: '彻底关机了？不……更像是，彻底死了。', kind: 'thought' }
      ]),
      U('roombed', '颓然坐倒在椅子上，盯着这块黑屏', '屏幕映出你自己有些茫然而沮丧的脸。', [
        ['旁白', '这部手机陪了你很久。里面存着很多旧照片：有家的，有学校的，有和方方一起胡闹的。'],
        ['旁白', '跟着你经历了避难所的昏暗，雪山的严寒，还有……那场生死搏杀。'],
        ['小方', '我记得最后用力把剑刺进去的时候，手机就在裤兜里，隔着布料都能感到撞击的震颤。', 'thought'],
        ['小方', '后来清理时，发现手机壳缝隙里渗进了一些暗红色的、早已干涸的痕迹，怎么擦也擦不掉。', 'thought'],
        ['爸爸', '（不知何时出现在门口，手里端着杯热茶）怎么了儿子？一脸苦大仇深的。'],
        { name: '旁白', text: '你把手机递过去。', opts: [
          { t: '“突然开不了机了，充电也没反应。”', go: 'a' },
          { t: '“爸，你能修吗？”', go: 'b' },
          { t: '什么也不说，只是看着他', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '（接过，掂了掂，又按了按电源键，翻来覆去看了看外壳上那些陈年旧伤）', next: 'z' },
        { tag: 'b', name: '爸爸', text: '（摇摇头）工具在能源站，不在家。而且这不像能拧开就好的毛病。', next: 'z' },
        { tag: 'c', name: '爸爸', text: '（看了你一眼，把茶杯放下，接过手机）', next: 'z' },
        { tag: 'z', name: '爸爸', text: '看来这老伙计是彻底到头了。主板估计是之前受过内伤，线路或者芯片老化损坏了。' }
      ]),
      U('roombed', '爸爸从工装裤口袋里摸出钱包，数出十二张钞票', '崭新的、印着方岛徽记的淡青色钞票。', [
        ['爸爸', '这种程度的损坏，一般维修店很难修。就算能修，成本也快赶上买台新的了，而且修好了也不稳定。'],
        ['旁白', '他看着你有些失落的表情，把钱直接塞到你手里。'],
        ['小方', '（愣住）一张百元方币……十二张。这是一千二。', 'thought'],
        ['小方', '爸，这……不用这么多！我旧手机坏了就坏了，我可以先用妈妈的旧手机，或者……', 'say'],
        ['爸爸', '（语气不容置疑，又把钱按回你手里）拿着。本来我和你妈就商量着，下个月你生日，给你换个新手机。'],
        ['爸爸', '现在这老伙计提前“退休”了，那就现在换。去数码城自己挑个喜欢的。记住，买实用的，别光追最新最贵的。'],
        { name: '旁白', text: '你看着手里沉甸甸的钞票。', opts: [
          { t: '全收下，说谢谢爸', go: 'a' },
          { t: '抽出三张，塞回爸爸手里', go: 'b' },
          { t: '问：剩下的能自己留着吗？', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '（点点头）剩下的钱自己留着当零花，或者给新手机配个壳、贴个膜。', next: 'z' },
        { tag: 'b', name: '爸爸', text: '（看着塞回来的三百块，笑了笑，接过来揣回兜里，拍了拍你的肩）行，知道节俭是好事。', next: 'z' },
        { tag: 'c', name: '爸爸', text: '（笑了一下）本来就是你生日礼物。花不完的，自己管着。', next: 'z' },
        { tag: 'z', name: '爸爸', text: '去吧，今天周末，正好有空。叫上方方一起去，他小子懂这些。' }
      ]),
      G('fangfang', '手机坏了没法联系——直接去方方家敲门', '几步路的事儿，当饭后消消食。'),
      U('ffhall', '周阿姨开了门，方方从房间里冲出来', '一脸夸张的委屈。', [
        ['周阿姨', '（热情地把你让进屋）小方啊，快进来，方方在他屋里呢，刚还念叨你怎么不回他消息。'],
        ['方方', '（冲出来）小方！你搞什么鬼！我给你发了十几条消息！'],
        ['方方', '从问你今天干嘛，到分享我看到的一个巨好笑的视频，你一条都没回！我还以为你被昨天美食节赚的钱砸晕了，不想理我了呢！'],
        ['小方', '（尴尬地挠头）我手机……彻底坏了，开不了机。刚才才发现。', 'say'],
        ['方方', '（眨眼）啊？坏了？就你那个老古董？终于寿终正寝了？也好，旧的不去新的不来！'],
        ['方方', '（眼睛一亮）正好换新的！你爸给你批经费了没？'],
        { name: '旁白', text: '你拍了拍腰包。', opts: [
          { t: '“批了。一千二。”', go: 'a' },
          { t: '“批了，但我只打算花一半。”', go: 'b' },
          { t: '“先别问钱，带我看看机型。”', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（倒吸一口气）一千二！走！哥带你去数码城挑个好货！保证让你鸟枪换炮，体验飞一般的感觉！', next: 'z' },
        { tag: 'b', name: '方方', text: '（竖起大拇指）会过日子。放心，我认识几家性价比之王。', next: 'z' },
        { tag: 'c', name: '方方', text: '（一把勾住你的脖子）这才是重点！走！', next: 'z' },
        { tag: 'z', name: '旁白', text: '两人跟周阿姨打了声招呼，便兴冲冲地出发了。' }
      ]),
      G('digital', '坐空铁去商业区核心的“方岛数码港”', '一片巨大的、充满现代感和科技感的建筑群，招牌和灯光令人眼花缭乱。'),
      U('digital', '路上，方方开始盘问你的审美', '他眼睛滴溜溜地扫过两旁橱窗里那些造型炫酷、屏幕巨大的样机。', [
        ['方方', '你想买个什么样的？'],
        ['小方', '屏幕不用太大，拿着方便就行，直板的就好。'],
        ['方方', '（像看怪物一样）直板？小屏？你什么审美啊！现在都流行大屏！曲面屏！折叠屏！'],
        ['方方', '看电影打游戏多爽！小屏直板机，那是老人家用的吧？'],
        ['小方', '（坚持）兄弟，我就觉得直板的好用。手机对我来说主要是联系、看信息、拍拍照，偶尔查查资料。', 'say'],
        { name: '旁白', text: '你要不要反击？', opts: [
          { t: '“你那大屏裤兜都塞不下。”', go: 'a' },
          { t: '“折叠的折痕我受不了。”', go: 'b' },
          { t: '算了，让他说', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（一噎）……我可以挂脖子上！', next: 'z' },
        { tag: 'b', name: '方方', text: '（挠头）这个……确实。折着折着就有一道白印。', next: 'z' },
        { tag: 'c', name: '方方', text: '（拿你没办法，耸肩、摇头、摆手）行吧行吧，反正你的手机你做主。不过性能不能拉胯，拍照得好！', next: 'z' },
        { tag: 'z', name: '旁白', text: '数码城里店铺林立：专卖零配件和主板的，卖高端游戏电脑的，还有卖虚拟现实设备的。' }
      ]),
      U('digital', '在数码城里逛了一阵，眼花缭乱', '各种电子产品的招牌和灯光让人有点晕。', [
        ['旁白', '一家店的橱窗里摆着一台水冷主机，管子里流着蓝色的液体，像某种医疗设备。'],
        ['方方', '（贴着玻璃）这台的显卡……啧啧。'],
        ['旁白', '隔壁是虚拟现实体验区，一个戴着头盔的人正在原地转圈，旁边的屏幕上是他看到的世界。'],
        { name: '旁白', text: '你想先看什么？', opts: [
          { t: '零配件和主板', go: 'a' },
          { t: '高端游戏电脑', go: 'b' },
          { t: '虚拟现实体验区', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '一排排主板挂在墙上，芯片像小小的黑色城市。你看不太懂，但觉得很好看。', next: 'z' },
        { tag: 'b', name: '方方', text: '（叹气）等我攒够钱……算了，先看你的手机。', next: 'z' },
        { tag: 'c', name: '方方', text: '（拉你）别去！上次我玩那个，撞墙上了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '最后，你们终于找到了手机品牌的集中区域。' }
      ]),
      U('digital', '走进“方芯”直营店', '店内陈列着最新款的各类手机，从高端旗舰到性价比机型。', [
        ['店员', '（穿整洁制服，笑容得体）两位同学，想看手机吗？有什么可以帮您？'],
        ['小方', '你们最新款的手机是哪款？多少钱？'],
        ['店员', '（眼睛一亮，引你们到重点照亮的玻璃展柜前）这款是我们刚发布的旗舰，方芯 X70 Ultra。'],
        ['店员', '自研 F020 处理器，影像系统和知名光学公司联名，一英寸大底可变光圈，2K 微曲屏，120 瓦超级快充……'],
        ['旁白', '店员滔滔不绝，最后报出一个价格。'],
        ['小方', '（默默听完，心里算了算——远超预算，甚至把爸爸给的全部钱加上美食节赚的都不够）', 'say'],
        { name: '旁白', text: '你的反应是——', opts: [
          { t: '“超预算了。有没有便宜点的？”', go: 'a' },
          { t: '先摸摸展柜里的样机', go: 'b' },
          { t: '看方方的表情', go: 'c' }
        ] },
        { tag: 'a', name: '店员', text: '（笑容不变，立刻转向旁边）那可以参考我们的折叠屏系列，比如这款 Flip，小巧精致……', next: 'z' },
        { tag: 'b', name: '旁白', text: '玻璃是凉的。样机比想象中沉，也比想象中滑。', next: 'z' },
        { tag: 'c', name: '方方', text: '（用口型）贵。很贵。', next: 'z' },
        { tag: 'z', name: '小方', text: '不要折叠的。', kind: 'say' }
      ]),
      U('digital', '店员把你们带到中端机型区', '“这些是咱们的主力畅销机型，性价比很高。”', [
        ['店员', '您对处理器有要求吗？'],
        ['旁白', '你努力回想之前看过的评测。方芯有一款搭载 F018 芯片的手机口碑不错，虽然不如最新的 F020，但对你来说绝对绰绰有余。'],
        ['小方', '有没有用 F018 芯片的？拍照还行的。'],
        ['店员', '有的有的！（从柜台里取出一部深空灰色的直板手机）这款是方芯 Z50。'],
        ['店员', 'F018 处理器，性能非常均衡稳定。后置三摄系统，主摄素质在同价位很能打。您看看手感。'],
        ['旁白', '你接过来掂了掂。重量合适，边框圆润不硌手。'],
        { name: '旁白', text: '你点开相机试了试。', opts: [
          { t: '对着窗外的街景拍一张', go: 'a' },
          { t: '对着方方拍一张', go: 'b' },
          { t: '试试连拍的速度', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '对焦和成像都很快。白天拍照的效果看起来很清晰，远处的招牌字都能认出来。', next: 'z' },
        { tag: 'b', name: '方方', text: '（立刻摆姿势）拍帅一点！……哎你怎么拍的，我眼睛闭着！', next: 'z' },
        { tag: 'c', name: '旁白', text: '“咔咔咔”，一串声音。你翻了翻，每一张都清楚。', next: 'z' },
        { tag: 'z', name: '小方', text: '这个有不同内存版本吗？', kind: 'say' }
      ]),
      U('digital', '“256G 的吧。”——然后你想起了一个功能', '你记得有些中端机可以通过加钱选配高端功能。', [
        ['店员', '有的，128G，256G，还有 512G。256G 的性价比最高，足够用了。'],
        ['小方', '就要 256G 的吧。'],
        ['小方', '（随口问）这个……能加那个可变光圈吗？'],
        ['店员', '（愣了一下，随即笑）同学你挺懂行啊。Z50 本身主摄是固定光圈，但我们可以提供一个付费的“影像增强包”。'],
        ['店员', '包括软件算法优化和一个小外挂镜头模组，能实现类似的可变光圈效果和更好的人像模式，需要额外加一百五十方币。你要加吗？'],
        ['旁白', '你算了算手里的钱。买 256G 的 Z50，再加这个增强包，应该还能剩下一点。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“加吧。”', go: 'a' },
          { t: '“不加了，省点钱。”', go: 'b' },
          { t: '问方方：值得加吗？', go: 'c' }
        ] },
        { tag: 'a', name: '店员', text: '（动作利落地开单，取来未拆封的新机和服务包）好嘞！', next: 'z' },
        { tag: 'b', name: '店员', text: '（点点头）也很合理。基础版本身就很够用。', next: 'z' },
        { tag: 'c', name: '方方', text: '（想了想）加。以后拍照好看，发朋友圈有面子。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你从腰包里拿出那叠钞票，数出相应的金额，递给店员。' }
      ]),
      U('digital', '店员把袋子双手递过来', '“谢谢惠顾！需要我帮您导资料吗？”', [
        ['小方', '不用了，我自己回去弄就行，谢谢。'],
        ['旁白', '你接过袋子，感觉心里一块石头落了地。'],
        ['方方', '（凑过来看）哟，兄弟，Z50？可以嘛！还加了增强包？不错不错。'],
        ['方方', '虽然没我的大屏帅，但估计够你用了。'],
        ['旁白', '你看了眼剩下的钱——还有五十二方币。你小心翼翼地收好。'],
        { name: '旁白', text: '走出数码城，下午的阳光正好。你想——', opts: [
          { t: '请方方喝一瓶汽水', go: 'a' },
          { t: '马上拆开看看', go: 'b' },
          { t: '先把增强包的小镜头模组摸出来看', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（接过来，一口喝掉一半）够意思！', next: 'z' },
        { tag: 'b', name: '方方', text: '（按住你的手）回家再拆！当街拆容易丢零件！', next: 'z' },
        { tag: 'c', name: '方方', text: '（探头）这玩意儿就这么小一个？能变光圈？', next: 'z' },
        { tag: 'z', name: '旁白', text: '回家的路上，袋子在你手里轻轻地晃。' }
      ]),
      G('home', '回到家，迫不及待地拆开包装', '新手机是深邃的灰色，在灯光下泛着细腻的金属光泽。'),
      W('roompc', '在书桌前一步步设置新手机', '开机、选语言、连家里的网络。', 6, '设置新手机', '新手机比旧手机轻薄了不少。你的手指在屏幕上点得越来越顺。'),
      U('roompc', '登录旧的“方云”账号——提示是否从云端恢复数据', '你点了确定。', [
        ['旁白', '接下来，就像魔法一样。'],
        ['旁白', '熟悉的通讯录名单一条条跳了出来，旧照片和视频开始缓慢地下载。'],
        ['旁白', '那些常用的社交软件、学习工具、游戏一个接一个自动安装，图标排列的顺序都和你旧手机上一模一样。'],
        ['旁白', '甚至连你设置的壁纸和主题，都原封不动地回来了。'],
        ['小方', '（忍不住咧开嘴笑）嘿，老伙计转世重生了啊。', 'say'],
        { name: '旁白', text: '你想先打开什么？', opts: [
          { t: '相册——看那些旧照片', go: 'a' },
          { t: '方聊——给方方回那十几条消息', go: 'b' },
          { t: '相机——试试新镜头', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '第一张就是雪山避难所门口的全家合影。人人都笑得有点勉强，但都在。', next: 'z' },
        { tag: 'b', name: '方方', text: '（秒回）终于活了！我还以为你把我拉黑了！', next: 'z' },
        { tag: 'c', name: '旁白', text: '取景框里，窗外的阳光被切成一块一块。对焦快得几乎感觉不到。', next: 'z' },
        { tag: 'z', name: '旁白', text: '妈妈周方零走过来，看到你在摆弄新手机。' }
      ]),
      U('homesofa', '妈妈凑过来看新手机', '“买好了？看着挺精神。”', [
        ['妈妈', '既然换了新手机，那可一定要好好爱护，别像旧的那个似的，磕磕碰碰。'],
        ['妈妈', '现在手机维修可贵了，零件也精贵。'],
        ['小方', '知道了妈，我会小心的。'],
        ['旁白', '你拿起旧手机的保护壳——一个简单的、印着星空图案的硅胶软壳，因为用了很久，边缘有些发白磨损。'],
        ['旁白', '你试着套在新手机上。完美贴合！镜头开孔也对得准准的。'],
        ['旁白', '套上壳之后，新手机那崭新的光泽被掩盖，外观看起来，和抽屉里那部旧手机几乎一模一样。'],
        { name: '旁白', text: '你看着它，觉得——', opts: [
          { t: '这样挺好', go: 'a' },
          { t: '有点想笑', go: 'b' },
          { t: '忽然有点想那部旧的', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '手感是熟悉的。好像什么都没变。', next: 'z' },
        { tag: 'b', name: '旁白', text: '一千二的新手机，套着五块钱的旧壳。你越想越好笑。', next: 'z' },
        { tag: 'c', name: '旁白', text: '它现在躺在抽屉的角落里，像一块安静的灰色方砖。', next: 'z' },
        { tag: 'z', name: '旁白', text: '就在这时，门铃响了。' }
      ]),
      U('hall', '去开门——是方方', '“我算着你该弄好了，过来瞧瞧你的新宝贝！”', [
        ['方方', '（挤进来，一眼看到你手里套着旧壳的新手机）'],
        ['方方', '（拿过去掂了掂，又按亮屏幕看了看，疑惑）咦？你这手机……这不没坏吗？跟我下午看你那个旧的没啥区别啊？'],
        ['旁白', '你把手机拿回来，手指摩挲着冰凉的、套着旧壳的机身。'],
        ['旁白', '又点开相机，用加装了增强包的镜头对准窗外的阳光。对焦迅速，成像锐利。'],
        ['小方', '（抬起头，笑了笑，眼睛在午后阳光下显得很亮）外表是差不多。', 'say'],
        ['小方', '但里面，早就焕然一新啦。', 'say'],
        { name: '旁白', text: '方方愣住了。', opts: [
          { t: '把相册翻给他看', go: 'a' },
          { t: '把手机递给他，让他自己试', go: 'b' },
          { t: '什么也不说，只是笑', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（翻着）哎？这些照片都在！连我那十几条消息都在！', next: 'z' },
        { tag: 'b', name: '方方', text: '（举起来拍了一张）哇，这个夜景算法……比我那台强。', next: 'z' },
        { tag: 'c', name: '方方', text: '（挠头）行吧，你这人就是这样。', next: 'z' },
        { tag: 'z', name: '旁白', text: '窗外，方岛的午后宁静而悠长。阳光透过树叶，在新手机光洁的屏幕上映出晃动的光斑。' }
      ])
    ],
    end: [['小方', '旧的不去，新的不来。'], ['旁白', '这大概就是一次平凡又重要的“新旧交替”吧。']]
  });

ch({ t: '体检风波', sub: '社区医疗中心 · 静谈室 · 呼吸法', time: [8, 30], wx: 'sunny', start: 'living', reward: 120,
    introText: '一份淡绿色的《新移民家庭综合健康关爱计划通知单》',
    intro: [['旁白', '方岛的清晨，带着海风洗刷过的通透。小方一家坐在客厅里，看着妈妈手里那份通知单。'], ['旁白', '淡绿色的纸张，措辞礼貌周到：为保障新移居家庭更好适应环境，方岛社区医疗中心提供一次免费全家深度体检，并建立健康档案。'], ['小方', '免费。全家。深度。', 'thought']],
    steps: [
      U('living', '在客厅听妈妈念通知单', '爸爸从技术手册上抬起头，推了推有点松的眼镜。', [
        ['妈妈', '（看了看终端上的日历）周末上午，时间正好。反正也没什么事，全家一起去吧。'],
        ['妈妈', '（看向你，目光里有关切）尤其是小方。雪山回来也大半年了，正好看看恢复得怎么样。'],
        ['爸爸', '嗯，系统性的健康数据有必要建立。听说方岛医疗中心的设备很先进，有些无创检测项目效率很高。'],
        ['方佳', '（正在给方琪扎头发）我也去。最近写报告总觉得背部斜方肌有点僵。'],
        ['方琪', '（听到医院，小脸立刻皱起来，头顶刚扎好的小揪揪跟着抖了抖）要去打针吗？'],
        { name: '旁白', text: '方佳赶紧哄她。你要——', opts: [
          { t: '帮腔：就是量量身高体重', go: 'a' },
          { t: '逗她：打针的话我先替你挨', go: 'b' },
          { t: '什么也不说，先去看通知单背面', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '不一定打针，可能就是看看，量量身高体重什么的。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（立刻）不行！哥哥也会疼的！', next: 'z' },
        { tag: 'c', name: '旁白', text: '背面印着一行小字：本次体检包含心理支持中心的可选项目。你看了两秒，把纸放下了。', next: 'z' },
        { tag: 'z', name: '妈妈', text: '周六上午，一家人整整齐齐去。' }
      ]),
      G('hospital', '周六上午，一家人去社区医疗中心', '浅蓝色调的大楼，设计得像一座安静的实验室。'),
      U('hospital', '在导诊台登记，领体检指引单和电子手环', '导诊台是智能屏幕和真人护士结合，流程清晰。', [
        ['旁白', '内部宽敞明亮，空气里弥漫着淡淡的消毒水气味，但并不刺鼻，混合着一种令人安心的洁净感。'],
        ['护士', '（笑着把电子手环扣在你手腕上）戴上这个，走到哪个科室都会自动登记。'],
        ['方琪', '（举着手腕）我这个会发光！哥哥你看！'],
        ['小方', '（低头看自己的手环）绿色的。', 'say'],
        { name: '旁白', text: '手环上跳出一行字：刘小方 · 男 · 11 岁 · 项目 9 项。', opts: [
          { t: '问护士：我的项目怎么比妹妹多？', go: 'a' },
          { t: '先帮妈妈把手环扣好', go: 'b' },
          { t: '闭嘴，跟着走', go: 'c' }
        ] },
        { tag: 'a', name: '护士', text: '（看了一眼）你有几项复查，是之前在别处治疗过的部位。医生会跟你解释。', next: 'z' },
        { tag: 'b', name: '妈妈', text: '（笑了笑）我自己来。你先去量身高。', next: 'z' },
        { tag: 'c', name: '旁白', text: '走廊的地面干净得能映出人影。你跟着指示牌往前走。', next: 'z' },
        { tag: 'z', name: '旁白', text: '体检区像一条高效运转的流水线，不同的科室标识明确。' }
      ]),
      U('hospital', '基础测量：方琪站上电子身高体重仪', '她紧张地绷直身体。', [
        ['方琪', '（看到屏幕上跳出数字，立刻问）妈妈我长高了吗？'],
        ['妈妈', '长了。一点五厘米。'],
        ['方琪', '（眉开眼笑，跳下来）一点五！'],
        ['旁白', '轮到你时，你注意到仪器旁边的屏幕不仅显示身高体重，还有简单的体态分析和建议。'],
        ['小方', '（看着屏幕）左右肩高度差 0.8 厘米……', 'say'],
        { name: '旁白', text: '你要——', opts: [
          { t: '按提示做两个拉伸动作', go: 'a' },
          { t: '问方佳：这个准吗？', go: 'b' },
          { t: '记住数字，回头自己练', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '屏幕上的小人跟着你一起动。做完，肩线平了一点。', next: 'z' },
        { tag: 'b', name: '方佳', text: '准。你就是老往左边歪着写字。', next: 'z' },
        { tag: 'c', name: '旁白', text: '0.8 厘米。你在心里默念了一遍。', next: 'z' },
        { tag: 'z', name: '旁白', text: '接着是分项检查：视力、听力、口腔……每个科室都干净整洁，医护人员态度温和。' }
      ]),
      W('hospital', '陪家人一个科室一个科室地跑，帮拿单子', '按 E 在走廊里来回跑。', 6, '陪检跑科室', '爸爸测血压时被医生提醒“正常高值边缘”；妈妈做骨密度检测时有点紧张，方佳在旁边轻轻握着她的手。'),
      U('hospital', '影像检查区：躺进一个像白色胶囊舱的仪器', '护士温和地指引你躺好，保持不动。', [
        ['旁白', '舱门缓缓合上，只留下头部在外。内部亮起柔和的蓝光，传来低沉的、规律的嗡鸣声。'],
        ['旁白', '你的身体几不可察地僵硬了一下。'],
        ['小方', '（心想）封闭的空间，机械的嗡鸣……', 'thought'],
        ['旁白', '一些不愉快的碎片掠过脑海。雪山的实验室、密闭的通道、某种机器持续的低鸣。'],
        ['小方', '（立刻深呼吸，心里默数）这是医院。是安全的。', 'thought'],
        { name: '旁白', text: '扫描很快，不到一分钟就结束了。', opts: [
          { t: '坐起来，装作没事', go: 'a' },
          { t: '坐着缓一会儿再下床', go: 'b' },
          { t: '问护士：这个机器是不是有点响？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你坐起身，才发现手心有点潮。', next: 'z' },
        { tag: 'b', name: '护士', text: '（温和地）不急，慢慢来。', next: 'z' },
        { tag: 'c', name: '护士', text: '是冷却系统。所有小朋友都说像蜜蜂。', next: 'z' },
        { tag: 'z', name: '旁白', text: '最让方琪紧张的项目来了——抽血化验。' }
      ]),
      U('hospital', '采血窗口：方琪“哇”一声哭了出来', '她扭头就往妈妈怀里钻，小身子扭成麻花。', [
        ['方琪', '（哭）不要不要！疼！我怕！妈妈放过我吧！我以后肯定会考 100 分！！！'],
        ['旁白', '护士是一位圆脸、笑容亲切的阿姨，似乎见惯了这场面，一点也不着急。'],
        ['护士', '（不急着抓她，反而从旁边拿出一个巴掌大的、造型像小海豚的白色仪器）小朋友，你看。'],
        ['护士', '我们不用那个尖尖的针哦。我们用这个小海豚，轻轻碰一下你的手指头，像被小蚂蚁亲一口。'],
        ['护士', '一下就好了，一点都不疼。你看，它还会亮彩虹灯呢！'],
        ['旁白', '方琪从妈妈怀里露出一只眼睛，泪汪汪地看向那个“小海豚”，哭声小了点。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '蹲下来，握住妹妹另一只手', go: 'a' },
          { t: '自己先伸出手：我先来', go: 'b' },
          { t: '指着海豚：它肚子在发光', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '（把你的手抓得很紧）哥哥别松。', next: 'z' },
        { tag: 'b', name: '护士', text: '（笑着在你指尖一触）看，好了。', next: 'z' },
        { tag: 'c', name: '方琪', text: '（探头）真的耶……', next: 'z' },
        { tag: 'z', name: '旁白', text: '护士趁她注意力分散，极其迅捷地用“小海豚”的头部在她指尖轻轻一触。' }
      ]),
      U('hospital', '方琪愣愣地看着自己的手指', '只有一个几乎看不见的小红点。', [
        ['护士', '（笑着晃了晃发光的小海豚）看，好了吧？是不是不疼？'],
        ['方琪', '（吸了吸鼻涕，不好意思地把脸埋回妈妈怀里）……不疼。'],
        ['旁白', '全家人都松了口气，觉得这技术真不错。'],
        ['旁白', '一系列检查有条不紊地进行着。你注意到，爸妈和姐姐的项目似乎比你多，尤其是父母，在一些科室停留的时间稍长。'],
        { name: '旁白', text: '你能听到医生和他们低声交谈，内容听不清。', opts: [
          { t: '假装看墙上的海报，靠近一点听', go: 'a' },
          { t: '不去听，带方琪去看鱼缸', go: 'b' },
          { t: '问方佳：他们在说什么？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '“……注意……不要熬夜……”你只捕到几个词。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（趴在鱼缸前）哥哥，这条鱼在看我。', next: 'z' },
        { tag: 'c', name: '方佳', text: '（也看了一眼）大概是些中年人要注意的指标吧。', next: 'z' },
        { tag: 'z', name: '旁白', text: '当全家人的主要项目都差不多完成，聚在宽敞明亮的休息区等待部分化验结果时——' }
      ]),
      U('hospital', '一位女医生从走廊另一头快步走来', '白大褂，头发在脑后利落地挽起，手里拿着一个电子平板。', [
        ['旁白', '她的目光扫过休息区的一家五口，最终精准地落在了你身上。她脚步顿了顿，仔细看了你两秒。'],
        ['旁白', '眼中闪过一丝惊讶，随即是了然的、混合着欣慰和感慨的神色。'],
        ['苏明', '（先向爸爸和妈妈点头致意，语气熟稔）刘工，周工，你们好。'],
        ['苏明', '（目光落在你脸上）刘小方，对吧？还认得我吗？'],
        ['小方', '（茫然地看着这位陌生的女医生）……', 'say'],
        ['旁白', '她笑了笑，指了指自己胸口的名牌——“急诊与创伤外科 / 心理支持中心 副主任医师 苏明”。'],
        { name: '旁白', text: '然后，她做了一个极其细微的动作：左手虚握，右手并拢，快速地在左手腕内侧点了几下，模拟了一个快速缝合的手势。', opts: [
          { t: '盯着那个手势', go: 'a' },
          { t: '下意识摸自己的左肩', go: 'b' },
          { t: '摇摇头，还是想不起来', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '这个手势，像一把钥匙，瞬间打开了记忆深处某个尘封的、混杂着剧痛与混沌的片段。', next: 'z' },
        { tag: 'b', name: '旁白', text: '指尖下面是那道已经淡得几乎看不见的痕迹。', next: 'z' },
        { tag: 'c', name: '苏明', text: '（不急，只是看着你，等）', next: 'z' },
        { tag: 'z', name: '旁白', text: '冰冷的空气，颠簸的担架，视野里晃动模糊的灯光，还有剧痛中一个稳定、清晰、带着不容置疑的冷静的女声。' }
      ]),
      U('hospital', '那个声音在记忆里重新响起', '“按住这里！止血带！孩子，坚持住，看着我，对，呼吸……”', [
        ['旁白', '“伤口很深，有碎片，需要立刻清创缝合，准备局部浸润麻醉……”'],
        ['旁白', '然后是极其细微的、冰凉的刺痛，接着是某种牵扯感，但之前的剧痛在药物的作用下变得麻木、遥远。'],
        ['旁白', '那个女声一直没停，平稳地指挥着，偶尔对你说话：“很好，保持住……就快好了……你做得非常棒……”'],
        ['小方', '（眼睛微微睁大）医……医生？你是当时在天空王国救我那个？', 'say'],
        ['苏明', '（笑容加深，走近两步，很自然地伸手轻轻碰了碰你左肩下方、靠近锁骨的位置）哎，是我。'],
        ['苏明', '嗯，愈合得不错，疤痕很淡，看来后期护理很用心。'],
        { name: '旁白', text: '她的动作带着医生特有的专业审视，又有一种长辈般的熟稔。', opts: [
          { t: '站起来，说谢谢', go: 'a' },
          { t: '坐着，眼睛有点热', go: 'b' },
          { t: '问：你怎么会在方岛？', go: 'c' }
        ] },
        { tag: 'a', name: '苏明', text: '（摆摆手）职责所在，应该的。', next: 'z' },
        { tag: 'b', name: '苏明', text: '（看了你一眼，没说什么，只是把语气放得更轻）', next: 'z' },
        { tag: 'c', name: '苏明', text: '方岛缺医生。我报了名，第一批就来了。', next: 'z' },
        { tag: 'z', name: '苏明', text: '真没想到在这儿碰到你们。那会儿在临时医疗点，条件简陋，时间又紧，处理得还是粗糙了些。' }
      ]),
      U('hospital', '苏医生翻着电子平板，念你的初步体检数据', '爸妈都站了起来。', [
        ['爸爸', '（感激之情溢于言表）苏医生！真是太感谢您了！当初要不是您处理及时……'],
        ['妈妈', '（连连点头，眼圈有点红）'],
        ['苏明', '（打断他们的感谢）我看了一下小方刚才的初步体检数据。'],
        ['苏明', '肋骨和肱骨的骨折愈合良好，骨痂生长得很漂亮，功能应该没受影响。'],
        ['苏明', '心肺、内脏的旧伤震荡也恢复得差不多了，指标都在正常范围。'],
        ['旁白', '全家人都松了口气，露出放心的笑容。'],
        { name: '旁白', text: '然而苏医生的话并没有停。她看着你，目光变得更深邃了一些。', opts: [
          { t: '迎着她的目光', go: 'a' },
          { t: '低头看自己的手', go: 'b' },
          { t: '悄悄看了一眼妈妈', go: 'c' }
        ] },
        { tag: 'a', name: '苏明', text: '（稍稍放低声音，确保只有你们一家人能听清）身体上的伤，看得见，好得也快。', next: 'z' },
        { tag: 'b', name: '旁白', text: '她的声音很轻，却每个字都落得很准。', next: 'z' },
        { tag: 'c', name: '旁白', text: '妈妈的手在膝盖上收紧了一下。', next: 'z' },
        { tag: 'z', name: '苏明', text: '但有些东西，比如……特别响的声音，突然的黑暗，或者看到某些颜色、形状……会不会有时候，还是觉得心里“咯噔”一下？' }
      ]),
      U('hospital', '小方的身体微微一僵', '垂下的眼睫颤动了一下。', [
        ['旁白', '旁边的方佳立刻握住了你的手。爸爸和妈妈的表情也重新变得凝重而关切。'],
        ['苏明', '（将他们的反应尽收眼底，并不意外）这很正常，非常正常。经历过那样的事情，换作谁都一样。'],
        ['苏明', '我们医疗中心，除了看身体，也有心理支持的服务。我这边刚好也负责这一块。'],
        ['苏明', '（扬了扬手中的电子平板）小方，要不要跟苏医生去旁边房间稍微坐一会儿？'],
        ['苏明', '不聊别的，就随便说说。比如……方岛的新学校怎么样？或者，聊聊你养的那条电子宠物鱼？'],
        ['旁白', '她开了个小小的玩笑，试图缓和气氛。'],
        { name: '旁白', text: '“就当是复查的一部分。也让叔叔阿姨，还有姐姐妹妹，能更放心，好不好？”', opts: [
          { t: '看爸妈，等他们点头', go: 'a' },
          { t: '直接说：好', go: 'b' },
          { t: '先问：要很久吗？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '爸爸和妈妈对你轻轻点头，眼神里是全然的信任和支持。', next: 'z' },
        { tag: 'b', name: '苏明', text: '（笑了一下，收起玩笑的语气）那我们走。', next: 'z' },
        { tag: 'c', name: '苏明', text: '二十分钟。最多半小时。', next: 'z' },
        { tag: 'z', name: '方琪', text: '（奶声奶气）哥哥去吧，琪琪等你。' }
      ]),
      U('hospital', '“静谈室”——小方原以为会是很冷的地方', '房间不大，布置得像一个温馨的客厅角落。', [
        ['旁白', '柔软的沙发，暖色调的灯光，窗台上还放着绿植，完全没有医院的冰冷感。'],
        ['旁白', '门轻轻关上，隔开了外面的细微嘈杂。'],
        ['旁白', '苏医生没有坐在办公桌后，而是和你一起坐在沙发上，中间隔着一个舒服的距离。'],
        ['苏明', '（从旁边小茶几下的保温柜里拿出两瓶温热的豆奶，递了一瓶给你）喝点，甜的，定定神。'],
        ['旁白', '你接过来，握在手里。温热的触感很踏实。'],
        ['苏明', '（自己先喝了一口，姿态放松）别紧张，小方。你就当我是个……嗯，见过你最狼狈样子的阿姨。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '也喝一口', go: 'a' },
          { t: '盯着瓶子上的一行小字看', go: 'b' },
          { t: '小声说：那天……我很怕', go: 'c' }
        ] },
        { tag: 'a', name: '苏明', text: '（点点头）对，先吃东西。', next: 'z' },
        { tag: 'b', name: '旁白', text: '“方岛豆乳 · 第二营养厂”。你看得很认真。', next: 'z' },
        { tag: 'c', name: '苏明', text: '（声音放得很轻）我知道。那种时候，谁都会怕。', next: 'z' },
        { tag: 'z', name: '苏明', text: '那会儿在雪山顶上，你可是条硬汉子。疼成那样，哼都没怎么哼。' }
      ]),
      U('hospital', '苏医生话锋一转，说起了家里人', '声音很平缓。', [
        ['苏明', '其实，叫你来聊聊，不光是因为你。'],
        ['苏明', '你爸你妈，还有你姐姐，包括当时我们所有参与救援的人，回来后，多多少少，都需要一点时间来缓。'],
        ['苏明', '你妈妈有段时间，听到稍微大点的动静就手抖；你爸爸总失眠，半夜起来检查门窗。'],
        ['苏明', '你姐姐……压力最大。又要照顾家里，又要担心你，那阵子瘦得厉害。'],
        ['旁白', '你猛地抬起头。这些事，家里人从来没跟你说过。'],
        ['苏明', '你看，大家其实都在用自己的方式慢慢恢复。你也是。'],
        { name: '旁白', text: '你要说什么？', opts: [
          { t: '“我姐……真的瘦得很厉害吗？”', go: 'a' },
          { t: '“我爸现在还失眠吗？”', go: 'b' },
          { t: '什么也说不出', go: 'c' }
        ] },
        { tag: 'a', name: '苏明', text: '现在好多了。她这半年胖回来一点，你没发现吗？', next: 'z' },
        { tag: 'b', name: '苏明', text: '好一些了。你妈说他现在半夜起来只检查一次。', next: 'z' },
        { tag: 'c', name: '苏明', text: '（等了一会儿，没有催你）', next: 'z' },
        { tag: 'z', name: '苏明', text: '身体好了，心理上也需要一点时间“结痂”。今天看到磁悬浮列车，或者听到类似风雪的声音，会不会还有点不舒服？' }
      ]),
      U('hospital', '你犹豫了一下，点了点头', '“有时候……会突然想起来。”', [
        ['小方', '还有……血，红色的。有时候看到会……', 'say'],
        ['苏明', '嗯。这叫“闪回”和“触发点”。大脑的保护机制，提醒你远离危险。'],
        ['苏明', '但有时候，它会有点“过敏”。就像伤口好了，但碰一下那个疤，可能还会有点感觉。'],
        ['小方', '（问出最关心的问题）那……怎么办？', 'say'],
        ['苏明', '（回答出乎意料的简单）不怎么办。首先，知道这是正常的，不是你“胆小”或者“没用”。'],
        ['苏明', '然后，当你觉得不舒服的时候，试试这个——'],
        { name: '旁白', text: '她教给你一个非常简单的呼吸方法。', opts: [
          { t: '跟着她一起数：4、7、8', go: 'a' },
          { t: '先问：真的有用吗？', go: 'b' },
          { t: '认真记在手上', go: 'c' }
        ] },
        { tag: 'a', name: '苏明', text: '（等你做完一轮）吸气四秒，屏住七秒，呼气八秒。告诉我，现在胸口松一点没有？', next: 'z' },
        { tag: 'b', name: '苏明', text: '有用。不是因为它神奇，是因为它让你的身体先慢下来。', next: 'z' },
        { tag: 'c', name: '苏明', text: '（看着你在手背上写数字，笑了）回去写在卡片上吧。', next: 'z' },
        { tag: 'z', name: '苏明', text: '慢慢呼吸，告诉自己“现在很安全，我在方岛，在家里人身边”。' }
      ]),
      U('hospital', '苏医生又说了几句轻的话', '她甚至分享了自己调节心情的笨办法。', [
        ['苏明', '如果做噩梦了，醒了可以开灯，喝点水，或者……把你姐姐叫醒，让她知道你没事。'],
        ['苏明', '（眨眨眼）家人就是干这个用的。别自己硬扛。你看，你爸你妈不也互相打气吗？'],
        ['苏明', '我早年处理完严重事故，回家就拼命整理医疗器械，或者下班后去海边狠狠吼两嗓子。'],
        ['旁白', '你忍不住笑了。想象一位医生站在海边大吼的样子。'],
        ['苏明', '（也笑）笑就对了。'],
        { name: '旁白', text: '谈话接近尾声，她的语气格外认真。', opts: [
          { t: '坐直，认真听', go: 'a' },
          { t: '把豆奶瓶握紧一点', go: 'b' },
          { t: '问：我以后还能来找你吗？', go: 'c' }
        ] },
        { tag: 'a', name: '苏明', text: '你经历过可怕的事，但你挺过来了，还保护了重要的人。这份坚强是真实的。', next: 'z' },
        { tag: 'b', name: '苏明', text: '那些偶尔冒出来的害怕，也是真实的。它们都是你的一部分。', next: 'z' },
        { tag: 'c', name: '苏明', text: '当然。我常年在。', next: 'z' },
        { tag: 'z', name: '苏明', text: '不需要赶走谁，只要学会和它们好好相处。方岛不也是一点点建起来的吗？你比我们很多人，都更早学会了在废墟上重建。' }
      ]),
      U('hospital', '走出“静谈室”，家人立刻围了上来', '眼神关切。', [
        ['旁白', '你看着他们，忽然上前一步，伸出手，第一次主动地、同时抱了抱爸爸和妈妈。动作有点笨拙。'],
        ['妈妈', '（愣了一下，手在你背上拍了拍）'],
        ['爸爸', '（没说话，只是把手臂收紧了一下）'],
        ['旁白', '你松开，对方佳和方琪笑了笑。'],
        ['小方', '我没事。苏医生说我恢复得特别好。'],
        ['苏明', '（对爸妈点了点头，递过一张电子卡片）上面有一些家庭支持的资源和放松建议，有空可以看看。孩子状态很不错，你们做得很好。'],
        { name: '旁白', text: '离开医疗中心时，已近中午。', opts: [
          { t: '把卡片仔细收进兜里', go: 'a' },
          { t: '牵起方琪的手', go: 'b' },
          { t: '和方佳并肩走', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '卡片很薄，边角有点硬。你摸了两下。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（一路蹦）哥哥我跟你说，那个小海豚会亮七种颜色！', next: 'z' },
        { tag: 'c', name: '方佳', text: '（偶尔碰碰你的肩膀，什么也没问）', next: 'z' },
        { tag: 'z', name: '旁白', text: '阳光正好，海风舒爽。一种无形的、关于“那件事”的紧绷感，似乎悄然松动了一些。' }
      ]),
      U('homesofa', '回家后，你把那张写着呼吸法的卡片放在书桌上', '窗外是方岛的海和不断生长的城市轮廓。', [
        ['旁白', '身体检查完了。心里的“复查”，似乎也刚刚完成了一次温柔的清创。'],
        ['小方', '或许还会痒，还会疼。', 'thought'],
        ['小方', '但我知道了，伤口在愈合。而且有人知道怎么护理，有人陪着我一起。', 'thought'],
        ['旁白', '楼下传来妈妈和方佳商量晚饭的声音——“做点清淡的”。'],
        ['方琪', '（跑上楼）哥哥！妈妈说你今天可以多点一个菜！'],
        { name: '旁白', text: '你要点什么？', opts: [
          { t: '“清蒸鱼。”', go: 'a' },
          { t: '“随便，妈妈做什么我吃什么。”', go: 'b' },
          { t: '“方岛的根茎炖菜。”', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '（在楼下应）好，清淡。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（失望）就这样？', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（笑）这个最拿手。', next: 'z' },
        { tag: 'z', name: '小方', text: '这感觉，不坏。', kind: 'thought' }
      ])
    ],
    end: [['妈妈', '检查完就放心了。今晚给你做点好吃的。'], ['小方', '被关心的感觉，不坏。', 'thought']]
  });

  ch({ t: '方岛活了', sub: '失控的空铁 · 三百米裂缝 · KOS-1', time: [7, 10], wx: 'sunny', start: 'coralPlat', reward: 130,
    introText: '清晨的空铁像一条银色的梭鱼',
    intro: [['旁白', '列车在既定的透明轨道下平滑疾驰。小方靠着窗，额角抵在微凉玻璃上，看着外面飞速流过的、尚未完全苏醒的城市轮廓。'], ['旁白', '方方坐在旁边，脑袋一点一点地打着瞌睡，手里还握着咬了一半的能量棒。'], ['小方', '这家伙，能量棒吃到一半也能睡着。', 'thought']],
    steps: [
      U('coralPlat', '在安静的早晨车厢里，看窗外的城市', '车厢里只有列车与轨道摩擦的低沉嗡鸣。', [
        ['旁白', '零星几个乘客低头翻着手机。灯光柔和，广告屏在无声地滚动。'],
        ['方方', '（迷迷糊糊，头一歪，能量棒差点掉了）……嗯？到了？'],
        ['小方', '（扶了他一下）还有四站。'],
        ['方方', '（含含糊糊）哦……那我再眯一会儿。到了叫我。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '也靠着窗闭一会儿眼', go: 'a' },
          { t: '看窗外掠过的屋顶', go: 'b' },
          { t: '小声问：你能量棒哪买的？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你闭上眼。列车稳定的嗡鸣像某种白噪音。', next: 'z' },
        { tag: 'b', name: '旁白', text: '屋顶一栋一栋往后退。有的人家阳台上晾着衣服，被风吹得鼓起来。', next: 'z' },
        { tag: 'c', name: '方方', text: '（不睁眼）楼下便利店……最后一根……别想抢。', next: 'z' },
        { tag: 'z', name: '旁白', text: '然后，这份平稳被粗暴地撕裂了。' }
      ]),
      U('coralPlat', '所有光源同时熄灭', '绝对的黑暗只持续了半次心跳的时间。', [
        ['旁白', '车厢内所有光源——柔和的顶灯、闪烁的广告屏、终端背光——毫无征兆地同时熄灭！'],
        ['旁白', '随即，应急系统激活。刺目的红光取代了所有照明，将车厢内染上一片令人心悸的色彩。'],
        ['旁白', '与此同时，平稳运行的列车像是被无形的巨兽从后面猛踹了一脚，传来一阵前所未有的、近乎暴烈的加速推背感！'],
        ['旁白', '“呜啊——！”“怎么回事？！”“司机！停车！”惊叫和身体失控撞向座椅的声音响成一片。'],
        ['旁白', '方方的脑门“咚”地一声狠狠磕在前排座椅靠背上，能量棒脱手飞了出去。'],
        { name: '旁白', text: '你也被惯性死死压在椅背上。', opts: [
          { t: '抓住前排座椅的扶手', go: 'a' },
          { t: '先去看方方的额头', go: 'b' },
          { t: '死死盯着窗外', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '扶手是凉的，你的手心里全是汗。', next: 'z' },
        { tag: 'b', name: '方方', text: '（捂着迅速红肿起来的额头）疼疼疼——我没事！你抓好！', next: 'z' },
        { tag: 'c', name: '旁白', text: '窗外的景象不再流畅，而是变成一片疯狂后退的模糊色块。', next: 'z' },
        { tag: 'z', name: '方方', text: '过站了！它没停！！！' }
      ]),
      U('coralPlat', '急刹——列车歪斜着停下', '磁力制动装置与轨道发出尖锐到几乎要撕破耳膜的摩擦尖啸。', [
        ['旁白', '失控的加速只持续了不到一分钟，但对车厢里的人们来说漫长得像一个世纪。'],
        ['旁白', '紧接着，更加剧烈的减速到来。最后的金属呻吟之后，列车猛地一顿，像一头力竭的巨兽，歪斜着停在了“滨海观景台站”。'],
        ['旁白', '车门滑开，不是往常轻柔的“嗤”声，而是某种液压系统强制运作的粗重噪音。'],
        ['旁白', '刺耳的警报声瞬间灌满车厢和站台。一个冰冷、呆板，但异常响亮的合成女声在广播中循环：'],
        ['广播', '紧急指令。全体乘客，立即下车。重复，立即下车。空铁系统进入一级管制。'],
        ['广播', '服从指令，迅速撤离站台。重复，立即下车。'],
        { name: '旁白', text: '站台上的工作人员挥舞着荧光棒、吹着刺耳的哨音，拼命驱赶人群。', opts: [
          { t: '拉着方方跟着人流走', go: 'a' },
          { t: '先扶起被撞倒的老奶奶', go: 'b' },
          { t: '回头看一眼车厢', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（被挤得东倒西歪）别松手！别松手！', next: 'z' },
        { tag: 'b', name: '旁白', text: '你把她扶到座椅边，工作人员立刻过来接手。你才被方方拽着挤下车。', next: 'z', cb: goTo(20, 1112, '列车歪斜着停在滨海观景台站') },
        { tag: 'c', name: '旁白', text: '车厢里空荡荡的，红光一闪一闪，能量棒躺在过道上。', next: 'z', cb: goTo(20, 1112, '列车歪斜着停在滨海观景台站') },
        { tag: 'z', name: '旁白', text: '你们夹在混乱的人流中被挤下站台，腿都是软的。站台一片混乱，所有电子显示屏漆黑一片。', cb: goTo(20, 1112, '列车歪斜着停在滨海观景台站') }
      ]),
      U('seaside', '站在站台外，方方掏出手机', '屏幕只有一片无信号的死灰。', [
        ['方方', '（手忙脚乱）没信号？！电话、网络、连紧急呼叫都没了？！'],
        ['旁白', '你也试了试自己的新手机，同样如此。'],
        ['旁白', '一种绝对的、令人不安的寂静感开始蔓延。只有海风穿过站台结构的呜咽，和远处城市隐约传来的、低沉的、仿佛巨兽苏醒前的闷响。'],
        ['方方', '（声音有点发飘）搞什么……上学要迟到了……'],
        ['旁白', '“看那边！都在往那边跑！”有人指着出站口的方向大喊。'],
        ['旁白', '下车的人流并未像往常一样四散，而是不约而同地被某种无形的力量牵引，朝着站外那片延伸向海面的宽阔观景平台涌去。'],
        { name: '旁白', text: '方方的恐惧瞬间被熊熊燃烧的好奇心压倒。', opts: [
          { t: '“走！去看看！”', go: 'a' },
          { t: '“别去了，我们回家吧。”', go: 'b' },
          { t: '什么也不说，先跟着人流走', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（反手抓住你的手腕，逆着部分想离开的人流，奋力往前挤）快！', next: 'z' },
        { tag: 'b', name: '方方', text: '（头也不回）回家？现在连车都没有！先看看怎么回事！', next: 'z' },
        { tag: 'c', name: '方方', text: '（也跟上来了）兄弟你等等我！', next: 'z' },
        { tag: 'z', name: '旁白', text: '你也被这诡异的气氛和人群统一的朝向弄得心神不宁，心脏在胸腔里敲着密集的鼓点。' }
      ]),
      V('seaside', '气喘吁吁地挤上视野开阔的观景平台边缘', '那里是观赏方岛之眼和中心城区的绝佳位置。', '平台早已人山人海。所有人都像被施了定身法，鸦雀无声，面向城市中心的方向，脸上凝固着极致的震惊与恐惧。'),
      U('seaside', '先是你脚下的地面开始震', '不是地震那种杂乱无章的摇晃。', [
        ['旁白', '那是一种沉重、规律、仿佛沉睡的远古心脏正在被强行唤醒搏动的“咚！咚！咚！”的闷响。'],
        ['旁白', '这震动如此强烈，以至于坚固的观景平台栏杆都在随之高频颤抖，发出“嗡嗡”的共鸣。'],
        ['方方', '（扶着栏杆）这……这是机器？'],
        ['旁白', '远处，那座高耸入云、象征着方岛科技与秩序的“方岛之眼”塔楼，此刻竟然也在随着这地心的搏动，发生着肉眼可见的、缓慢而巨大的左右摇摆！'],
        ['旁白', '塔顶的观景环在空气中划出令人胆战心惊的弧线。更远处，原本平静的海面被这来自陆地的恐怖脉动搅动，一圈圈混乱的波纹正急速漾开。'],
        ['小方', '（心想）仿佛有看不见的巨物在海底翻身。', 'thought'],
        { name: '旁白', text: '你要——', opts: [
          { t: '抓紧栏杆，看方岛之眼', go: 'a' },
          { t: '回头看海面', go: 'b' },
          { t: '拉着方方往后退', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '那座塔每摇一下，人群里就响起一片压低的抽气声。', next: 'z' },
        { tag: 'b', name: '旁白', text: '波纹一圈一圈，像有人在水底敲鼓。', next: 'z' },
        { tag: 'c', name: '方方', text: '（不肯退）别拉我！我得看清楚！', next: 'z' },
        { tag: 'z', name: '旁白', text: '然后，是声音——一种低沉到超越听觉、更多是依靠骨骼和内脏感受到的、仿佛亿万吨钢铁在挪移的呻吟与轰鸣。' }
      ]),
      U('seaside', '方岛之眼侧前方，那片“地面”活了', '一道笔直得令人心悸的黑色裂缝。', [
        ['旁白', '裂缝毫无征兆地撕裂了翠绿的草坪、光滑的步道和镶嵌的地灯，如同天神用巨尺和利刃划下的一道伤口。'],
        ['旁白', '裂缝迅速拓宽——十米，五十米，一百米……'],
        ['旁白', '而在裂缝两侧，伴随着震耳欲聋的金属咆哮和液压系统的嘶吼，厚重的、闪烁着冷硬哑光的巨型合金防护墙，从地下轰然升起、翻转、锁定！'],
        ['旁白', '这些墙壁厚达数米，高度超过十五层楼，边缘闪烁着红色的警示灯，如同从地心伸出的巨人臂膀。'],
        ['方方', '（声音都变了）那墙……比我们楼还高。'],
        ['旁白', '裂缝最终稳定在令人绝望的三百米宽度。'],
        { name: '旁白', text: '站在观景台，能清晰地看到裂缝两侧那整齐得可怕的断面。', opts: [
          { t: '盯着那层层强化结构与管线', go: 'a' },
          { t: '往下看——只有吞噬光线的黑暗', go: 'b' },
          { t: '数一数防护墙有多高', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '那绝不是自然地质，而是精密的工程造物。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你只看了一眼，就觉得脚底下空了。方方赶紧把你拽回来。', next: 'z' },
        { tag: 'c', name: '旁白', text: '十五层。你在心里换算了一下，然后放弃了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '就在裂缝稳定、防护墙完全竖起的刹那，更加震耳欲聋的机械运转声从裂缝底部爆发！' }
      ]),
      U('seaside', '两道合金悬臂从墙体内部探出，横跨深渊', '“哐！哐！哐！”', [
        ['旁白', '两道无比粗壮、泛着冷冽银灰色泽的合金悬臂，如同巨神的锁骨，从裂缝两侧的墙体内部缓缓探出。'],
        ['旁白', '悬臂之下，沉重的、由无数碗口粗钢索绞合成的巨型临时索桥，一节一节，伴随着沉重的撞击声和钢索绷紧的“铮铮”鸣响，向着对岸延伸、对接、锁定！'],
        ['方方', '（喃喃）这桥……是刚才才伸出来的。'],
        ['小方', '（心想）显然是为了在裂缝开启期间，紧急维系方岛被一分为二的两部分之间的最基本交通连接。', 'thought'],
        ['旁白', '人群里有人开始小声念着什么，像在祈祷。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '看索桥是怎么锁上的', go: 'a' },
          { t: '问方方：这段有多长？', go: 'b' },
          { t: '忽然想起：学校在裂缝哪一边？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '对岸的接头“咔”地合拢，那一瞬间，整座桥轻轻一沉，然后绷住了。', next: 'z' },
        { tag: 'b', name: '方方', text: '（咽了口口水）三百米。刚才广播说的……我腿软。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你抬头往东看。那边是学城的方向。', next: 'z' },
        { tag: 'z', name: '旁白', text: '然而，最吸引你目光的，却是裂缝中央，那深不见底的黑暗边缘。' }
      ]),
      U('seaside', '工程强光灯骤然亮起，刺破部分黑暗', '你看到了两条平行延伸的巨型滑轨。', [
        ['旁白', '直径远超想象、表面光滑如镜的滑轨，如同神话中支撑大地的梁柱，深深嵌入裂缝两侧的岩体之中。'],
        ['旁白', '滑轨上，隐约可见有房屋大小的、结构复杂的巨型滑轮组在缓缓移动调整，发出“隆隆”的闷响。'],
        ['方方', '（抓住你的胳膊）那轮子……比我家还大。'],
        ['小方', '（心想）仅仅是惊鸿一瞥，那滑轨和滑轮的规模，就足以让人产生自身如蝼蚁般的渺小感。', 'thought'],
        ['旁白', '“轰————！！！”'],
        ['旁白', '未等人们从这机械奇观中回过神，裂缝靠近外海的两端，传来了天崩地裂般的巨响！'],
        { name: '旁白', text: '预先构筑的巨大闸门洞开。', opts: [
          { t: '盯住冲进来的海水', go: 'a' },
          { t: '下意识往后缩', go: 'b' },
          { t: '张着嘴，一个字也说不出来', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '早已蓄势待发的海水如同挣脱囚笼的远古海兽，咆哮着冲入裂缝两侧专门挖掘的巨型缓冲分流渠。', next: 'z' },
        { tag: 'b', name: '方方', text: '（也往后缩）这水要是冲出来……', next: 'z' },
        { tag: 'c', name: '旁白', text: '你身边的人全都张着嘴。整座平台只有水声。', next: 'z' },
        { tag: 'z', name: '旁白', text: '绝大部分海水沿着复杂的分流系统冲回外海，激起数十米高的白色浪墙。' }
      ]),
      U('seaside', '冰冷刺骨的水雾冲天而起', '如同寒冬暴雪，打得人睁不开眼。', [
        ['旁白', '一部分海水被精准导向发射基座区域，通过密密麻麻的喷口，化为足以遮蔽一切的乳白色浓密水雾。'],
        ['旁白', '雾气被爆炸般的气流裹挟着，瞬间席卷了整个观景平台。'],
        ['旁白', '脸颊生疼，衣服迅速湿透，彻骨的寒意钻进每一个毛孔。人群在惊呼中蜷缩、后退。'],
        ['方方', '（牙齿打颤）冷、冷死了……这到底是……'],
        ['旁白', '你抹开糊住眼睛的冰冷水雾，拼命睁大眼睛，看向那被澎湃水雾半掩的、深渊的中心。'],
        { name: '旁白', text: '强光穿透水雾。', opts: [
          { t: '眯起眼，努力看清', go: 'a' },
          { t: '用袖子挡住水雾', go: 'b' },
          { t: '把外套脱下来护住方方的头', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '下方，是一个大到思维几乎无法处理的半球形空洞。', next: 'z' },
        { tag: 'b', name: '旁白', text: '袖子立刻湿透了。你放下手，世界一片模糊的白。', next: 'z' },
        { tag: 'c', name: '方方', text: '（闷在你的外套里）兄弟……你自己也湿透了……', next: 'z' },
        { tag: 'z', name: '旁白', text: '空洞底部并非泥土岩石，而是一个灯火通明、布满错综复杂钢铁支架、管路和平台的发射井。' }
      ]),
      U('seaside', '发射井中央，立着一艘银白色的巨大火箭', '流线优雅到令人窒息。', [
        ['旁白', '箭体上，方岛的徽记和“KOS-1”的字符冰冷而耀眼。'],
        ['旁白', '它的体积是如此骇人，仅仅露出深渊的部分，就已经充满了视野。相比之下，远处的方岛之眼仿佛成了精致的模型。'],
        ['方方', '（声音很小）KOS-1……'],
        ['小方', '（心想）没有倒计时，没有激昂的宣告。', 'thought'],
        ['旁白', '就在冰冷与轰鸣达到顶点的刹那——'],
        ['旁白', '“轰！！！！！！！！！！！”'],
        { name: '旁白', text: '真正的神罚之音降临了。', opts: [
          { t: '捂住耳朵', go: 'a' },
          { t: '睁大眼睛，不眨眼', go: 'b' },
          { t: '抓住栏杆蹲下', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '手掌挡不住。声音是从骨头里来的。', next: 'z' },
        { tag: 'b', name: '旁白', text: '橘红色的、比一千个太阳更耀眼的光芒，从发射台底部猛然爆发！', next: 'z' },
        { tag: 'c', name: '方方', text: '（也蹲下来，抱住头）', next: 'z' },
        { tag: 'z', name: '旁白', text: '即便隔着遥远的距离、厚重的雾气、深渊的阻隔，那光芒依然瞬间剥夺了所有人的视觉。' }
      ]),
      U('seaside', '冲击波横扫一切', '那不是声音，那是实质的、毁灭性的冲击波。', [
        ['旁白', '它混合着亿万钧海水被瞬间汽化的狂暴嘶吼、引擎点燃的混沌雷鸣、以及大地结构承受极限应力的痛苦呻吟。'],
        ['旁白', '以肉眼可见的、扭曲了空气的波纹形态，从深渊中喷涌而出！'],
        ['旁白', '观景台的强化玻璃幕墙发出不堪重负的、即将碎裂的“咔咔”悲鸣。人群如割倒的麦子般成片摔倒，尖叫被淹没在无边的声浪里。'],
        ['旁白', '你感到自己的五脏六腑都在随着这天地之威共振、翻腾，耳膜刺痛，几乎要晕厥过去。'],
        ['方方', '（趴在地上，嘴在动，但听不见声音）'],
        { name: '旁白', text: '你——', opts: [
          { t: '趴下，护住头', go: 'a' },
          { t: '抓住方方的手', go: 'b' },
          { t: '硬撑着，抬头看', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '地面在抖。你的牙齿在抖。', next: 'z' },
        { tag: 'b', name: '旁白', text: '他的手很凉，抓得很紧。', next: 'z' },
        { tag: 'c', name: '旁白', text: '火箭，KOS-1，就在这极致的光、声、雾、震的混沌交响中，开始上升。', next: 'z' },
        { tag: 'z', name: '旁白', text: '起初很慢，仿佛在与整个星球的引力角力，然后越来越快。' }
      ]),
      U('seaside', '它挣脱深渊，刺破浓雾', '尾部喷吐着推动文明的纯粹光与热之洪流。', [
        ['旁白', '笔直地、义无反顾地刺向苍穹，在蔚蓝画布上留下一道久久不散、触目惊心的白色伤痕。'],
        ['方方', '（终于听见自己的声音）上去了……真的上去了……'],
        ['旁白', '直到火箭变成天际一颗闪耀的星辰，最终消失在深邃的宇宙背景中，那吞没一切的轰鸣才渐渐化为低沉的、滚过天际的余韵。'],
        ['旁白', '强光消退，冰冷的水雾在阳光照射下渐渐散开。'],
        ['旁白', '露出下方开始缓缓喷出少量减速蒸汽、并逐渐闭合的恐怖裂缝，以及缓缓回收的悬臂索桥。'],
        { name: '旁白', text: '平台上，狼藉一片。', opts: [
          { t: '扶起旁边摔倒的人', go: 'a' },
          { t: '瘫坐在地上', go: 'b' },
          { t: '看着裂缝慢慢合拢', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '那人抓着你的胳膊，说了句什么，你听不见。你只是点头。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你和方方背靠着冰凉的栏杆坐下。浑身湿透，脸色苍白。', next: 'z' },
        { tag: 'c', name: '旁白', text: '那条三百米的裂缝正在液压巨力的推动下，缓慢而坚定地合拢。', next: 'z' },
        { tag: 'z', name: '旁白', text: '没有人说话，只有压抑的抽泣、剧烈的咳嗽和粗重的喘息。' }
      ]),
      U('seaside', '身后的地面正在“愈合”', '只剩下一道道淡淡的、笔直的接缝。', [
        ['旁白', '厚重的防护墙降下、收回，索桥消失，分流海水的轰鸣停止。'],
        ['旁白', '只有地面的水渍和空气中浓烈的臭氧、海水、高温金属混合的刺鼻气味，证明着刚才的一切并非梦境。'],
        ['方方', '（哑着嗓子，终于找回了声音）学……学校……'],
        ['旁白', '你机械地摸出手机。屏幕亮起，信号格微弱地跳动了一下，一条紧急推送弹了出来。'],
        ['旁白', '“方岛学院联合通知：因不可抗力突发公共事件，今日所有学部全天停课。请各位同学注意安全，暂勿前往学校区域。”'],
        ['旁白', '人群开始骚动着散开，每个人都像是梦游般，朝着来时的方向，或者寻找交通工具回家。'],
        { name: '旁白', text: '你和方方对视一眼。', opts: [
          { t: '“回家吧。”', go: 'a' },
          { t: '“你额头还疼吗？”', go: 'b' },
          { t: '什么也不说，先站起来', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（点点头）回家。', next: 'z' },
        { tag: 'b', name: '方方', text: '（摸了摸额头）肿了。但跟我刚才看见的比，这算什么。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你拖着发软的双腿，跟着沉默的人流，走向空铁站。', next: 'z' },
        { tag: 'z', name: '旁白', text: '回去的列车上，依旧没有多少人说话。每个人都望着窗外那片刚刚上演了神迹（或灾难）的城市中心。' }
      ]),
      G('homefront', '和方方回到家', '浑身湿透，头发还在滴水。'),
      U('homesofa', '一进门——爸爸妈妈竟然都在客厅', '家里的气氛截然不同。', [
        ['妈妈', '（第一个冲上来，脸上没有惊吓，反而是激动的红晕）小方！方方！你们回来了？！我的天，你们没事吧？浑身都湿透了！'],
        ['妈妈', '（手里紧紧攥着手机，屏幕定格在火箭穿破水雾升空的壮丽画面）看到了吗？你们是不是在附近？'],
        ['妈妈', '直播信号一度中断，但我们听到了！感觉到了！整栋楼都在晃！老、老震撼了！KOS-1！“天空王国”号！'],
        ['旁白', '爸爸也站起身。素来沉稳的工程师脸上，此刻焕发着一种近乎神圣的光彩。'],
        ['爸爸', '（用力拍了拍你的肩膀，声音因激动而有些发颤）二级引擎！主控制器！我参与的项目！'],
        ['爸爸', '孩子，你看到了吗？那上升的轨迹，那么稳！控制系统肯定完美运作！'],
        { name: '旁白', text: '他顿了顿，语气里充满自豪，还有未能亲临现场的深深遗憾。', opts: [
          { t: '“爸，我们就在观景台。”', go: 'a' },
          { t: '先接过妈妈递来的毛巾', go: 'b' },
          { t: '什么也说不出来', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '（眼睛一亮）观景台！那你看见点火瞬间了吗？二级引擎的尾焰是什么颜色？', next: 'z' },
        { tag: 'b', name: '妈妈', text: '（一边给你擦头发一边说）先擦干，先擦干。这孩子脸都白了。', next: 'z' },
        { tag: 'c', name: '旁白', text: '冰凉的湿衣服贴在身上，冷得你微微发抖。喉咙干涩，发不出成句的声音。', next: 'z' },
        { tag: 'z', name: '旁白', text: '父母用专业术语热烈地讨论着引擎效率、控制冗余、发射窗口。' }
      ]),
      U('homesofa', '你张了张嘴，终于说出话来', '声音干瘪，像从很远的地方传来。', [
        ['小方', '我……我们在观景台……地……裂开了，好大的缝……', 'say'],
        ['小方', '有墙，有桥，下面有……好大的轨道和轮子……放水，好多雾，冷……', 'say'],
        ['小方', '然后，火箭……上去了。', 'say'],
        ['旁白', '你语无伦次。任何语言在刚才的亲历面前都苍白无力。'],
        ['旁白', '那深渊的黑暗、滑轨的冰冷、巨轮的闷响、防护墙升起的咆哮、海水的狂怒、水雾的刺骨、光与声的毁灭冲击……'],
        ['旁白', '还有父母此刻眼中纯粹的、技术层面的兴奋与自豪。这两幅画面在你脑海里激烈碰撞，让你一阵晕眩。'],
        { name: '旁白', text: '爸爸似乎察觉到了什么。', opts: [
          { t: '“爸，那东西……很可怕。”', go: 'a' },
          { t: '“你们早就知道地下有发射井？”', go: 'b' },
          { t: '低头，把毛巾裹紧', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '（愣了一下，笑容慢慢收住，声音低下来）……是。从外面看，确实可怕。', next: 'z' },
        { tag: 'b', name: '爸爸', text: '知道一部分。我签过保密协议，连你妈都只知道个大概。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（在你旁边坐下，手放在你背上）缓一缓。不急着说。', next: 'z' },
        { tag: 'z', name: '旁白', text: '窗外，夕阳把天际染成金红。' }
      ]),
      U('homesofa', '傍晚，你鬼使神差地又去了一趟滨海观景台', '午后的痕迹正在被迅速抹去。', [
        ['旁白', '城市中心，那道曾撕裂大地的三百米伤口已完全愈合，地面平整如初，中央绿地的喷泉甚至已经开始正常喷水。'],
        ['旁白', '重型索桥和巨型防护墙早已隐入地下，只有几道极其细微、笔直的金属接缝，在夕阳斜照下反射着微弱冷光。'],
        ['旁白', '车流、空铁再次川流不息，霓虹渐次亮起，生活节奏似乎已恢复如常。'],
        ['旁白', '只有空气中，那混合了高温灼烧、特种冷却剂、海水腥气和臭氧的独特气味，依然顽固地残留着。'],
        ['旁白', '只有脚下，当又一阵极其微弱、仿佛余悸般的震动传来时，你猛地一僵。'],
        { name: '旁白', text: '你死死盯着那些地面接缝。你要——', opts: [
          { t: '蹲下去摸那道接缝', go: 'a' },
          { t: '抬头看方岛之眼', go: 'b' },
          { t: '深深吸一口那股气味', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '接缝凉得像冰。它严丝合缝，你甚至找不到指甲能插进去的地方。', next: 'z' },
        { tag: 'b', name: '旁白', text: '它在暮色中静静矗立，仿佛一切如常。', next: 'z' },
        { tag: 'c', name: '旁白', text: '那味道钻进鼻腔，把下午的一切又拽了回来。', next: 'z' },
        { tag: 'z', name: '小方', text: '平静的海面下，暗流从未止息。精致的城市地面之下，隐藏着足以改天换地的巨人器官。', kind: 'thought' }
      ]),
      U('roombed', '夜里，你躺在床上，望着窗外的星空', '火箭消失的方向，一片虚无。', [
        ['旁白', '方岛的灯火在潮湿的夜色里晕开。楼下，爸爸还在和妈妈低声说着什么。'],
        ['小方', '方岛的下面……', 'thought'],
        ['小方', '那下面藏着的，到底是一个怎样的世界？', 'thought'],
        ['小方', '而这枚火箭的升空，又究竟意味着什么？', 'thought'],
        { name: '旁白', text: '你翻了个身。', opts: [
          { t: '决定明天问爸爸', go: 'a' },
          { t: '决定先去查资料', go: 'b' },
          { t: '闭上眼睛，数呼吸', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '问什么？你自己也说不清。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你想起方方说过，方族百科上什么都有。', next: 'z' },
        { tag: 'c', name: '旁白', text: '吸气四秒，屏住七秒，呼气八秒。胸口松了一点。', next: 'z' },
        { tag: 'z', name: '旁白', text: '窗外的方岛，仿佛在这一天彻底活了过来。' }
      ])
    ],
    end: [['小方', '那下面藏着的，到底是一个怎样的世界？', 'thought'], ['旁白', '星辰初现的夜空下，方岛在呼吸。']]
  });

  ch({ t: '特殊的秋游', sub: '方岛之眼底座 · -2150 米 · 地下心脏', time: [8, 0], wx: 'sunny', start: 'school', reward: 150,
    introText: '周六早上八点，教室里弥漫着一股低气压',
    intro: [['旁白', '周末还要来学校，简直违反自然规律。小方打着哈欠把书包塞进桌肚。'], ['旁白', '旁边的方方更是把脸直接贴在了冰凉的桌面上，发出无声的哀嚎。'], ['方方', '（有气无力）欸，你们说，这大周末的把咱们薅来，到底要干嘛啊？']],
    steps: [
      U('school', '打着哈欠，把桌板升起来', '周围同学一个个没精打采，有的偷偷摸出零食。', [
        ['小方', '不知道，总不会是补课吧……'],
        ['旁白', '你学着别人的样子，把桌板升起来，点亮了下面的屏幕。屏幕亮起学院标志，需要学号登录。'],
        { name: '旁白', text: '你正犹豫要不要登上去看看——', opts: [
          { t: '登进去看看有没有通知', go: 'a' },
          { t: '先关掉，趴一会儿', go: 'b' },
          { t: '帮方方也把桌板升起来', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '通知栏里只有一条：“今日活动，详见现场。”', next: 'z' },
        { tag: 'b', name: '方方', text: '（把脸贴在桌面上）别睡，陪我一起熬。', next: 'z' },
        { tag: 'c', name: '方方', text: '（有气无力）谢谢……我不想看屏幕，屏幕晃眼。', next: 'z' },
        { tag: 'z', name: '旁白', text: '教室门被推开了。班主任林老师走了进来，脸上带着一种罕见的、有点神秘的笑容。' }
      ]),
      U('school', '林老师拍了拍手，教室安静下来', '但那股沮丧的劲儿还在空气里飘。', [
        ['林老师', '（笑）同学们，早上好。周末把大家叫来，是不是都很不情愿啊？'],
        ['旁白', '台下响起一片拖长音的、有气无力的“是——”。'],
        ['林老师', '那如果我说，今天不上课——'],
        ['林老师', '而且，我们要出去——秋游呢？'],
        ['旁白', '“哇——！！！”低气压瞬间被点燃，爆炸成一片欢呼。桌板被拍得砰砰响，刚才还死气沉沉的眼睛里此刻全是光。'],
        ['林老师', '（好不容易让声浪平息）安静，安静！不过，这次的秋游地点，有点特别。我们不去海边，也不去公园。'],
        { name: '旁白', text: '她用电子笔在黑板上写下三个大字。', opts: [
          { t: '伸长脖子看', go: 'a' },
          { t: '先问：要带什么？', go: 'b' },
          { t: '和方方对视一眼', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '【方岛能源中心】。教室里安静了一瞬，然后更大的声浪轰然炸开。', next: 'z' },
        { tag: 'b', name: '林老师', text: '（头也不回）不用带。不准带零食。', next: 'z' },
        { tag: 'c', name: '方方', text: '（眉头紧锁，压低声音）方岛有核电站？我怎么从来没听说过？也没见过有冷却塔啊……而且，在哪儿？', next: 'z' },
        { tag: 'z', name: '旁白', text: '是啊，在哪儿？方岛四面环海，建筑现代，如果有核电站那种大型工业设施，不可能完全看不见痕迹。' }
      ]),
      U('school', '林老师宣布纪律，给大家十分钟检查物品', '“绝对遵守纪律，听从指挥。”', [
        ['林老师', '具体是什么样子，老师我也不是很清楚，因为我也没去过。'],
        ['林老师', '这次是方岛能源总局和安全委员会特批的，面向高年级学生的科普参观活动，机会非常难得。'],
        ['林老师', '要求只有一点：绝对遵守纪律，听从指挥。现在，给大家十分钟，检查个人物品，不准带零食，手机静音。'],
        ['旁白', '教室里的场面热闹得像打仗。同学们飞快地关掉桌面屏幕，检查书包，互相询问“你带水了吗”。'],
        ['旁白', '你在嘈杂中看到教室门口，二年级的队伍也在集合。'],
        ['方琪', '（背着小黄鸭书包，在人群里一跳一跳，远远地用力挥手）哥哥！我也去！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '朝她比个“坐好”的手势', go: 'a' },
          { t: '跑过去帮她把书包带调短', go: 'b' },
          { t: '举手问老师：能跟妹妹一个车吗？', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '（立刻坐得笔直，还冲你敬了个礼）', next: 'z' },
        { tag: 'b', name: '方琪', text: '（很得意）我自己会！……好吧你调吧。', next: 'z' },
        { tag: 'c', name: '林老师', text: '（笑）不同年级不同车。到了地方能见到。', next: 'z' },
        { tag: 'z', name: '旁白', text: '操场上，十几辆大巴车已经静静停稳。' }
      ]),
      G('schoolyard', '排队上大巴，按班级坐好', '五年级四班登上属于他们的那辆。'),
      U('eye', '车子穿过周末清晨略显安静的街道——朝方岛之眼驶去', '同学挤在窗边，猜测着目的地。', [
        ['旁白', '车子没有开向郊外，也没有去港口，而是朝着城市最中心的方向。'],
        ['方方', '（贴着窗）不会吧……难道在塔里？'],
        ['旁白', '大巴一路开到“方岛之眼”底部开阔的广场。这里平时是游客集散地，今天却被清场了，多了不少穿统一制服、神情严肃的工作人员。'],
        ['旁白', '各班学生按指引排队下车，集合，点名。'],
        ['小方', '（仰头）三百米……亲眼站在底下仰望，才知道什么叫直插云霄。', 'thought'],
        { name: '旁白', text: '但导游和老师们没有带你们走向观光入口。', opts: [
          { t: '跟着队伍走向那个侧门', go: 'a' },
          { t: '回头再看一眼塔顶', go: 'b' },
          { t: '小声问方方：你紧张吗？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '塔楼底部一个不起眼的、有着多重安全验证的侧门。厚重的金属门滑开。', next: 'z' },
        { tag: 'b', name: '旁白', text: '银蓝色的塔身在晨光中熠熠生辉，螺旋上升的造型充满未来感。', next: 'z' },
        { tag: 'c', name: '方方', text: '（咽了口口水）紧张。但我更好奇。', next: 'z' },
        { tag: 'z', name: '旁白', text: '门里不是大厅，而是一个极为宽敞、挑高惊人、光线冷白的电梯间。' }
      ]),
      U('eye', '小型的室内广场，数部庞大的电梯', '轿厢足以容纳整个班级。', [
        ['旁白', '“同学们，五人一排，按顺序进入电梯。进入后靠边站好，抓紧扶手。”领队老师的声音在空旷的空间里回荡。'],
        ['旁白', '你和方方随着人流挤进一部电梯。轿厢内部是金属原色，简洁到近乎冰冷。'],
        ['方方', '（抬头看按钮）喂……你看这个。'],
        ['旁白', '按钮的数字不是往上，而是从 1 开始，一路向下：-1，-2，-5，-10，-50，-100……'],
        ['旁白', '数字越来越惊人，最后甚至出现了 -1000，-1500，-2000 这样的按钮。'],
        { name: '旁白', text: '同学们发出低低的惊叹。你要——', opts: [
          { t: '数一数一共有多少层按钮', go: 'a' },
          { t: '抓紧扶手', go: 'b' },
          { t: '问领队老师：最深到哪？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你数到十几个就乱了。', next: 'z' },
        { tag: 'b', name: '方方', text: '（也抓紧了）兄弟，我腿有点软。', next: 'z' },
        { tag: 'c', name: '老师', text: '我今天也是第一次下去。', next: 'z' },
        { tag: 'z', name: '旁白', text: '电梯门缓缓合拢，超重的感觉传来，电梯开始下行。' }
      ]),
      U('eye', '下降了大概二三十秒——轿厢一侧的墙壁忽然变成透明的', '不，是电梯穿过了一个有巨大观景窗的楼层。', [
        ['旁白', '窗外，豁然开朗！'],
        ['旁白', '“哇——！！！”全体同学，包括带队老师，都发出了震耳欲聋的惊呼。'],
        ['旁白', '窗外是一个巨大到无法用语言形容的地下空洞。你们正沿着空洞一侧的透明井道高速下降，整个空洞如同一幅磅礴的画卷在眼前展开。'],
        ['方方', '（整个人快贴在井壁上了，眼睛瞪得溜圆，嘴巴微张）'],
        ['小方', '（想指给他看）方方，你看那边……'],
        { name: '旁白', text: '他毫无反应。', opts: [
          { t: '拍拍他的肩', go: 'a' },
          { t: '自己先看个够', go: 'b' },
          { t: '把额头也贴上玻璃', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（猛地回神）啊？啊！你看那个！那个不就是……', next: 'z' },
        { tag: 'b', name: '旁白', text: '正中央，是那个他们前天才在惊天动地的轰鸣中目睹其升空的、银白色的 KOS-1 火箭的发射平台。', next: 'z' },
        { tag: 'c', name: '旁白', text: '玻璃是凉的。下面深得看不到底。', next: 'z' },
        { tag: 'z', name: '旁白', text: '此刻平台静静矗立，上面还能看到清晰的灼烧发黑痕迹。' }
      ]),
      U('eye', '看清那个发射平台', '一些蚂蚁般大小的工程人员正围着巨大的发动机尾部忙碌。', [
        ['旁白', '平台连接着深入下方黑暗的坚固支撑，以及那两条你们曾惊鸿一瞥的、嵌在岩壁上的、泛着冷光的巨型滑轨。'],
        ['旁白', '滑轨之上，果然有房屋般大小的、结构复杂的巨型滑轮组，沉默地悬挂着，仿佛随时准备进行下一次惊天动地的牵引。'],
        ['方方', '（声音在发抖）我的天……我们前天……就在这顶上……'],
        ['旁白', '空洞的穹顶和四周岩壁上，布满了纵横交错的、粗壮得吓人的合金支架和梁柱。'],
        ['旁白', '密密麻麻，形成了无数个坚固的三角形结构，显然是为了对抗难以想象的地压。'],
        ['小方', '（心想）强烈的工程照明灯把这片地下奇观照得一片通明，更显出其非人尺度的宏伟。', 'thought'],
        { name: '旁白', text: '火箭平台旁，还有一些嵌在岩壁里的、带着观察窗的小型房间。', opts: [
          { t: '猜那是发射控制室', go: 'a' },
          { t: '找方琪的二年级队伍', go: 'b' },
          { t: '看那些三角支架', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（点头）肯定是。里面的人按一下按钮，我们就在上面被震得趴下。', next: 'z' },
        { tag: 'b', name: '旁白', text: '另一个井道里，一串小小的身影正贴着玻璃惊呼。你朝那边挥了挥手。', next: 'z' },
        { tag: 'c', name: '旁白', text: '一个三角形接一个三角形。你看久了，觉得整个洞窟像一只巨大的金属肋骨。', next: 'z' },
        { tag: 'z', name: '旁白', text: '电梯继续下降，掠过了发射平台层。' }
      ]),
      U('eye', '下面更让人眼花缭乱', '层层叠叠、如同蜂巢般镶嵌在岩壁中的研究中枢。', [
        ['旁白', '无数走廊和通道像血管一样连接着各个区域，有些窗户亮着灯，能看到里面忙碌的身影和闪烁的仪器屏幕。'],
        ['方方', '（喃喃）这里完全是一个自成体系的地下科技都市……'],
        ['旁白', '你们看到了巨大的、不知用途的混凝土管道，如同巨龙的肠道般延伸向黑暗。'],
        ['旁白', '无数空中连廊和小型交通舱在不同的平台间无声移动。这里的光线变成了偏冷的蓝色调，更添神秘。'],
        { name: '旁白', text: '你——', opts: [
          { t: '盯着一个移动的交通舱', go: 'a' },
          { t: '看那些亮着灯的窗户', go: 'b' },
          { t: '开始有点耳鸣', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '它滑过去，停在一个平台上，门开了，出来两个穿白大褂的人。', next: 'z' },
        { tag: 'b', name: '旁白', text: '有人在对着一面大屏幕比划，屏幕上是你看不懂的曲线。', next: 'z' },
        { tag: 'c', name: '方方', text: '（也揉了揉耳朵）气压变了。咽口水。', next: 'z' },
        { tag: 'z', name: '旁白', text: '终于，电梯轻轻一震，停了下来。楼层显示：-2150。' }
      ]),
      U('eye', '门开了，一股与上层截然不同的空气涌进来', '有点凉，带着一种沉闷感。', [
        ['旁白', '更明显的是那股味道——一种厚重的、类似热金属、机油、和某种极淡的臭氧混合的“焦糊”气息。'],
        ['旁白', '并不难闻，但极具存在感，明确宣告着此处是强大能量转换的核心区域。'],
        ['旁白', '巨大的通风管道在头顶纵横，发出低沉的轰鸣，持续将空气送入这片深达两千米的地底。'],
        ['旁白', '同学们屏息凝神，走出电梯，发现自己站在一个宽阔的、挑高极高的金属平台上。'],
        ['旁白', '平台边缘是坚固的玻璃围栏。下方，是整个参观的高潮，也是此行的终极目的地——'],
        ['旁白', '方岛地核能源中心——裂变反应核心区。'],
        { name: '旁白', text: '眼前的景象，让所有嘈杂瞬间死寂。', opts: [
          { t: '走到玻璃围栏边', go: 'a' },
          { t: '先深吸一口那股味道', go: 'b' },
          { t: '回头看同学们的脸', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '那是一个巨大的、半球形的洞窟。', next: 'z' },
        { tag: 'b', name: '旁白', text: '热金属、机油、臭氧。你把这三样记住了。', next: 'z' },
        { tag: 'c', name: '旁白', text: '每张脸上都是同一种表情：张着嘴，忘了合上。', next: 'z' },
        { tag: 'z', name: '旁白', text: '洞窟中央，并非想象中的庞大建筑体，而是一个散发着柔和的、稳定蓝绿色荧光的巨大“水池”。' }
      ]),
      U('eye', '那个发光的“水池”', '液体异常清澈，却又因为那自内而外的荧光而显得深不可测。', [
        ['旁白', '透过液体，能隐约看到水池底部，有一个被复杂管线包围的、更加明亮的核心在静静悬浮。'],
        ['旁白', '一位穿着能源中心制服、笑容温和但眼神锐利的女工程师已经等在那里，手里拿着便携扩音器。'],
        ['陈工', '五年级的同学们，大家好，欢迎来到方岛的地下心脏。我是今天的讲解员，陈工。'],
        ['陈工', '我知道大家有很多问题，我们边看边聊。首先，你们看到的这个发光的“水池”，里面不是水，而是氟化液。'],
        ['陈工', '一种非常高效的冷却介质。它的任务，是让池子底下的“宝贝”保持冷静。'],
        ['旁白', '她带着大家沿着平台走向一侧的观察走廊，这里的玻璃更厚，视野更好。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '贴着厚玻璃往下看', go: 'a' },
          { t: '举手问：发光是正常的吗？', go: 'b' },
          { t: '把方方从队伍后面拽到前面', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '那光不是一闪一闪的，是全然稳定的，像一块沉在水底的蓝绿色宝石。', next: 'z' },
        { tag: 'b', name: '陈工', text: '正常。是切伦科夫辐射。放心，隔着二十米混凝土和这层玻璃。', next: 'z' },
        { tag: 'c', name: '方方', text: '（被拽得踉跄）我自己会走！……谢谢。', next: 'z' },
        { tag: 'z', name: '陈工', text: '池子底下，就是我们的反应堆核心。不过，它不像老式反应堆那样固定不动。' }
      ]),
      U('eye', '“它被强大的磁场包裹，悬浮在冷却液中央”', '陈工指了指池底那个更亮的核心。', [
        ['陈工', '这样既能最大化散热效率，也杜绝了物理接触带来的磨损和风险。'],
        ['陈工', '驱动磁场的电力，来自反应堆自身产生的极小一部分能量，形成了一个闭环。'],
        ['旁白', '一个男生大胆举手。'],
        ['男生', '陈老师！用的燃料是什么？辐射会不会跑出来？'],
        ['陈工', '（赞许地点头）好问题。我们使用铀和钍的混合熔盐作为燃料。'],
        ['陈工', '它们被封闭在特制的合金管道内，管道本身浸泡在熔盐中。你们看到的那二十米厚的混凝土墙——'],
        { name: '旁白', text: '她指了指“水池”外围那看起来浑然一体的、异常厚实的灰白色墙壁。', opts: [
          { t: '伸手比一比二十米有多厚', go: 'a' },
          { t: '问：那我们在上面安全吗？', go: 'b' },
          { t: '把这个数字记在心里', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你张开双臂量了一下，然后发现根本量不出来。', next: 'z' },
        { tag: 'b', name: '陈工', text: '我们现在站的地方，辐射水平和你在家看电视差不多。', next: 'z' },
        { tag: 'c', name: '旁白', text: '二十米。你想了想自家楼高。', next: 'z' },
        { tag: 'z', name: '陈工', text: '就是第一道，也是最主要的一道生物屏蔽墙。它足以将辐射隔绝在内部。' }
      ]),
      U('eye', '一个女生怯生生地举手', '“那如果……如果停电了怎么办？会不会像电影里那样熔毁？”', [
        ['陈工', '（笑了）这就是我们设计中最有意思的部分之一。'],
        ['陈工', '首先，我们有三套彼此独立的供电系统。同时故障的概率，比流星连续砸中你家窗户还正好砸进你家狗的鼻孔还低。'],
        ['旁白', '队伍里响起一片笑声。'],
        ['陈工', '万一，我是说万一，所有电力中断，反应堆会依靠重力自动关闭调节棒，停止链式反应。'],
        ['陈工', '同时，重力阀会自动打开，备用的冷却液会流入，带走余热。整个过程完全不需要电力，是纯物理法则保障。'],
        { name: '旁白', text: '你听到身后方方小声念了一句什么。', opts: [
          { t: '回头看他', go: 'a' },
          { t: '问：那调节棒多重？', go: 'b' },
          { t: '只是点点头', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（在自言自语）纯物理……不靠电……这设计太稳了。', next: 'z' },
        { tag: 'b', name: '陈工', text: '（眼睛一亮）这个问题很专业。具体参数保密，但你可以想象成一整栋楼。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你忽然觉得，这座地下城比刚才看起来更可靠了一点。', next: 'z' },
        { tag: 'z', name: '旁白', text: '陈工领着队伍继续向前，来到一个布满屏幕和指示灯、但空无一人的控制室前。' }
      ]),
      U('eye', '空无一人的主控室', '“看，这里是主控室。但平时没人。”', [
        ['陈工', '从天空王国时代就开始训练的 AI 系统“方舟”负责一切日常监控和调节。'],
        ['陈工', '它有三个独立运行的“大脑”，每时每刻都在核对数据。'],
        ['陈工', '一旦有丝毫分歧或异常，哪怕只是温度小数点后三位的波动，它都会启动预案。'],
        ['陈工', '它甚至有权直接切断核心区域的非关键电源。想要重新启动，必须由至少三位高级工程师，在不同的物理位置，同时插入密钥并手动确认。'],
        ['陈工', '我们，依然是最终，也是最关键的一道保险。'],
        ['方方', '（不知何时回过神来，问出了一个非常专业且尖锐的问题）那如果……发生了更可怕的，比如核聚变呢？'],
        { name: '旁白', text: '周围的同学都安静下来。', opts: [
          { t: '看向方方', go: 'a' },
          { t: '看向陈工', go: 'b' },
          { t: '屏住呼吸', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '他站得很直，眼睛亮得反常。你第一次觉得，方方好像真的懂这些。', next: 'z' },
        { tag: 'b', name: '旁白', text: '陈工看了方方一眼，表情严肃了些。', next: 'z' },
        { tag: 'c', name: '旁白', text: '整个观察廊道里只有通风管道的低鸣。', next: 'z' },
        { tag: 'z', name: '陈工', text: '你问到点子上了。虽然概率无限接近于零，但我们的设计考虑了所有极端情况。' }
      ]),
      U('eye', '“如果检测到任何类似聚变的能量和粒子特征”', '陈工的声音很稳。', [
        ['陈工', '“方舟”会立刻启动终极预案：向核心区域灌注特制的快速凝结混凝土浆，取代冷却液。'],
        ['陈工', '这会在极短时间内，将整个反应区域彻底封死，形成一座石棺。'],
        ['陈工', '损失是巨大的，但能确保任何风险被绝对控制在地底深处。'],
        ['陈工', '当然，我们还有多层减震和缓冲结构，确保任何冲击都不会影响到上层建筑。'],
        ['旁白', '方方张了张嘴，最后只吐出两个字。'],
        ['方方', '（很小声）石棺。'],
        { name: '旁白', text: '接下来的参观，你们走马观花地看了——', opts: [
          { t: '巨大的汽轮机舱', go: 'a' },
          { t: '密密麻麻的输电管道', go: 'b' },
          { t: '三台“方舟”AI 服务器阵列', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '隔着厚厚的隔音墙，只感到隐隐的震动，像一头巨兽在地下打呼噜。', next: 'z' },
        { tag: 'b', name: '旁白', text: '管道粗得能开进去一辆车。你把手贴上去，能感到里面流动的热。', next: 'z' },
        { tag: 'c', name: '旁白', text: '三台机器各在一个独立屏蔽机房里，指示灯一闪一闪，安静得不像在管着整座岛。', next: 'z' },
        { tag: 'z', name: '旁白', text: '每一处细节，都彰显着极致的工程理性、冗余的安全设计，以及那种将狂暴能量驯服得服服帖帖的、冰冷的科技力量。' }
      ]),
      U('eye', '电梯再次升回地面', '重新沐浴在午后的阳光下。', [
        ['旁白', '几乎所有同学都还处在一种信息过载的晕眩和兴奋中。'],
        ['方方', '（一路喃喃自语）太夸张了……悬浮堆芯……重力安全……AI 三重备份……还有那个混凝土封印……'],
        ['方方', '这哪是核电站，这简直是科幻堡垒……'],
        ['小方', '（在旁边听着，忍不住笑）你刚才问得挺专业啊。'],
        ['方方', '（立刻）我瞎问的！我就是觉得，万一呢？'],
        { name: '旁白', text: '大巴启动，方岛之眼在车窗外缓缓缩小。', opts: [
          { t: '回头再看一眼那座塔', go: 'a' },
          { t: '把今天记在心里', go: 'b' },
          { t: '问方方：你怎么懂这些？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '银蓝色的塔身立在阳光下。你现在知道，它下面是什么了。', next: 'z' },
        { tag: 'b', name: '旁白', text: '两千米。二十二层楼高的墙。一池发光的液体。', next: 'z' },
        { tag: 'c', name: '方方', text: '（有点不好意思）我爸的那些资料，我无聊的时候会翻。', next: 'z' },
        { tag: 'z', name: '旁白', text: '晚上七点，小方带着一身似乎还残留着地底“焦味”的气息回到家。' }
      ]),
      G('homefront', '和方方在社区路口分开，回家', '回栖霞社区街道。'),
      U('living', '冲进客厅，向正在看新闻的爸妈倒豆子', '眼睛亮得惊人。', [
        ['旁白', '方琪早就回来了，正叽叽喳喳跟妈妈讲她看到的“好大好大的机器”和“会发光的绿水池”。'],
        ['小方', '爸！妈！你们知道吗？方岛下面！有个那么——大的核电站！'],
        ['旁白', '你手舞足蹈地比划，从深达两千米的电梯，到火箭发射井，再到那个悬浮在氟化液里的神奇堆芯，以及 AI 控制和混凝土终极预案。'],
        ['妈妈', '（笑着听，不时点头）是啊，不然你们以为空铁、全岛的能源、还有你爸他们搞研究的电，从哪儿来？'],
        ['妈妈', '不过发电这块不归我们管，我们是用的那一边。'],
        ['爸爸', '（等你说完，才放下手里的资料，语气平常）发电是不归我们管，但下面那个坑，当初挖的时候，我倒是参与了前期地质建模和爆破参数计算。'],
        { name: '旁白', text: '“坑？”你一愣。', opts: [
          { t: '“什么坑？”', go: 'a' },
          { t: '“你也下去过？”', go: 'b' },
          { t: '在他对面坐下', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '就是放反应堆和所有这些东西的，那个大洞。', next: 'z' },
        { tag: 'b', name: '爸爸', text: '那时候还没挖好。我下去过几次，全是石头和泥。', next: 'z' },
        { tag: 'c', name: '旁白', text: '他把手里的笔放下，用笔尖在茶几上虚画了一个圈。', next: 'z' },
        { tag: 'z', name: '爸爸', text: '你以为那是天生的？是挖出来的。' }
      ]),
      U('living', '爸爸讲那个“坑”是怎么来的', '语气里带着工程师特有的、对宏大工程的纯粹欣赏。', [
        ['爸爸', '先是在岛中心定位，然后用炸药，分两次爆。'],
        ['爸爸', '第一次，把地面炸开个口子。第二次更关键——用计算好的当量，沿着设计好的破裂面，把地下三十米深、直径几乎覆盖全岛的岩石，一口气炸松炸碎。'],
        ['爸爸', '形成一个规整的圆柱形初始坑。那动静，比你们前天看的火箭发射也不差什么。'],
        ['旁白', '你屏住呼吸，想象着那种天崩地裂的场景。'],
        ['爸爸', '然后，在炸松的坑里，十八台特制的竖井盾构机就位。'],
        ['爸爸', '像打桩一样，围着坑边，一边粉碎石头，一边把碎石运上来，一边用预制件加固井壁，就这么一米一米，硬生生往下挖了两千三百米。'],
        { name: '旁白', text: '爸爸停了停。你要——', opts: [
          { t: '“那些石头呢？”', go: 'a' },
          { t: '“你算错一次会怎样？”', go: 'b' },
          { t: '什么也不问，只是看着他', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '也没浪费。一部分用来填海造陆，一部分加工成了建筑材料。', next: 'z' },
        { tag: 'b', name: '爸爸', text: '（看了你一眼）算错一次，就没有方岛了。所以算了三年。', next: 'z' },
        { tag: 'c', name: '爸爸', text: '你现在身体下方站的地方，下面两公里多的那个大洞，就是这么来的。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你呆呆地站着，看着爸爸平静的侧脸，又看看妈妈温柔的笑容。' }
      ]),
      U('roombed', '躺在上铺，胸口有点发闷', '一种前所未有的、滚烫的敬佩与骄傲，混着地下带回的微凉。', [
        ['旁白', '你想起地下那些冰冷坚固的梁柱、复杂精密的管道、沉默而伟大的反应堆，还有爸爸口中那炸药与盾构机轰鸣的往事。'],
        ['小方', '这一切，那些支撑起方岛蓝天、白云、阳光、海风，支撑起学校、空铁、家的日常的一切……', 'thought'],
        ['小方', '其最深、最重的根基，竟然和我最熟悉的两个人，以及无数像他们一样的方，如此直接地相连。', 'thought'],
        ['旁白', '你张了张嘴，想说什么，却最终只是重重地、用力地点了点头。'],
        ['旁白', '而在楼下，楼梯后那个隐秘空间里，方佳戴着耳机，瘫在懒人沙发里，对着屏幕上的游戏画面奋战正酣。'],
        { name: '旁白', text: '对地上地下发生的这场“认知革命”，她浑然不觉。', opts: [
          { t: '笑了一下：她倒是自在', go: 'a' },
          { t: '想下去跟她说说今天的事', go: 'b' },
          { t: '算了，让她玩', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '一天的游戏时光，大概就是她最好的放松。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你走到楼梯口，又停住了。那扇暗门今天关得很严。', next: 'z' },
        { tag: 'c', name: '旁白', text: '有些事，等她想听的时候再说吧。', next: 'z' },
        { tag: 'z', name: '旁白', text: '窗外的方岛，华灯初上，夜色温柔。' }
      ])
    ],
    end: [['林老师', '今天的见闻，回去写一篇秋游感想。'], ['小方', '滚烫的敬佩和骄傲，混着地下带回的微凉，在心底升腾。', 'thought']]
  });

  ch({ t: '全新爱好', sub: '沙发缝里的旧杂志 · 方岛书城五楼 · 一百二十七方币', time: [15, 30], wx: 'sunny', start: 'living', reward: 120,
    introText: '兴趣这东西，来得像方岛夏天的阵雨',
    intro: [['旁白', '小方在客厅沙发缝里摸到一个硬硬的东西，掏出来是一本旧科普杂志。封面卷边，纸页发黄。'], ['旁白', '杂志里有一篇讲“人工智能如何学习”的文章，配着色彩鲜艳的流程图和几行看起来神秘兮兮的英文单词。'], ['小方', '“用代码和机器对话，创造你自己的世界。”', 'thought']],
    steps: [
      U('homesofa', '把那本旧杂志从头翻到尾', '像一颗小种子，掉进了被火箭、地下核电站震撼过的心田。', [
        ['旁白', '那些流程图弯弯绕绕，箭头从一个个小方块里出来，又进到另一个小方块。'],
        ['小方', '代码……就是那种能指挥电脑的东西？', 'thought'],
        ['旁白', '你翻回扉页，上面有一个歪歪扭扭的签名：周方方。'],
        ['小方', '（心想）难怪会在我们家沙发缝里。', 'thought'],
        { name: '旁白', text: '你要——', opts: [
          { t: '立刻去问姐姐', go: 'a' },
          { t: '先把文章看完', go: 'b' },
          { t: '去方方家还杂志，顺便问问他', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '姐姐懂那么多，实验室的电脑玩得那么溜。你抱着杂志站起来。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你趴在沙发上看了半小时。看懂了一半，另一半全是问号——但那些问号很好看。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你走到门口又停住了。这本书他自己都落在沙发缝里，估计也不记得里面写了什么。', next: 'z' },
        { tag: 'z', name: '小方', text: '编程。听起来像个门。', kind: 'thought' }
      ]),
      U('stairdoor', '走到楼梯后的暗门，礼貌地敲三下', '这次没像上次那样莽撞。', [
        ['旁白', '里面键盘的噼啪声停了一瞬，传来方佳有点模糊的声音：“进。”'],
        ['旁白', '你推开门，把身体探进去一半。'],
        ['旁白', '方佳正瘫在懒人沙发里，腿上架着笔记本电脑。屏幕上是复杂的多色曲线图，旁边还有个小窗口开着聊天框。'],
        ['小方', '姐，问你个事。你知道……编程吗？比如，Python？'],
        ['方佳', '（从屏幕后抬起眼睛）Python？知道啊，挺好用的脚本语言，生物信息学处理数据经常用。怎么了？'],
        ['小方', '（眼睛亮起来）我想学！难吗？该怎么开始？'],
        { name: '旁白', text: '方佳想了想。', opts: [
          { t: '“我能看看你的屏幕吗？”', go: 'a' },
          { t: '“你会教我吗？”', go: 'b' },
          { t: '站直一点，等她回答', go: 'c' }
        ] },
        { tag: 'a', name: '方佳', text: '（把屏幕转过来一点）这些是基因表达量。跟你想做的应该不是一回事。', next: 'z' },
        { tag: 'b', name: '方佳', text: '我最近在赶报告。基础的东西，你自己先看看书更好。', next: 'z' },
        { tag: 'c', name: '方佳', text: '（看了你两秒，笑了一下）这么认真。', next: 'z' },
        { tag: 'z', name: '方佳', text: '想学是好事。入门的话，逻辑清晰、有点耐心就行。' }
      ]),
      U('stairdoor', '姐姐说她手头没有适合小孩子的书', '“不过玲阅可能更清楚点。”', [
        ['方佳', '可以先看看网上的入门教程，或者……去买本基础书看看？'],
        ['方佳', '我当初是老师直接教的，手头没有适合小孩子的书。'],
        ['方佳', '（顿了顿）不过玲阅可能更清楚点。她辅修过计算机图形学，可能知道现在小孩子流行怎么入门。'],
        ['小方', '玲阅姐姐……', 'thought'],
        ['旁白', '你想起那位做饭可怕、但跳舞好看、戴着眼镜气质温柔的姐姐。'],
        { name: '旁白', text: '你道了谢，退出姐姐的“基地”。', opts: [
          { t: '马上给玲阅发消息', go: 'a' },
          { t: '先回房间把杂志再看一遍', go: 'b' },
          { t: '在门口多站了一会儿', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '玲阅回复得很快，很详细。推荐了两本口碑不错的儿童编程入门书，还贴心地说了大概在方岛书城的哪个区域能找到。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你把杂志摊在书桌上，一页一页地看那些流程图。', next: 'z' },
        { tag: 'c', name: '旁白', text: '门在你身后无声地滑回原位，墙面又变得平整。', next: 'z' },
        { tag: 'z', name: '小方', text: '好。有“权威指点”了。', kind: 'thought' }
      ]),
      U('living', '晚饭时，郑重向全家宣布', '“我决定学编程！学 Python！”', [
        ['妈妈', '（笑着给你夹了块鱼）好啊，多学点东西好。不过可别三分钟热度。'],
        ['爸爸', '（从饭碗上抬起头，表情有点意外，但更多是兴趣）编程？想学什么方向的？爸爸倒是写了不少年代码。'],
        ['小方', '（立刻来了精神）真的？爸你用什么写？也是 Python 吗？'],
        ['爸爸', '我啊，主要是 Java，还有一点 C++。以前做控制系统，现在做仿真模拟，都用这些。'],
        ['旁白', '他放下筷子，似乎想给你讲讲。'],
        ['小方', '那爸你快教我！就从最简单的开始！'],
        { name: '旁白', text: '爸爸拿起手机，点开一个不常用的软件，手指快速点动。', opts: [
          { t: '凑过去，睁大眼睛', go: 'a' },
          { t: '先把碗放下，坐正', go: 'b' },
          { t: '喊方琪一起来看', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '屏幕上，那些你只在姐姐电脑和书上见过的英文单词和符号挤在一起，形成一坨又一坨令人眼晕的结构。', next: 'z' },
        { tag: 'b', name: '爸爸', text: '（笑）不用这么正式。看这儿——', next: 'z' },
        { tag: 'c', name: '方琪', text: '（看了一眼）好丑。', next: 'z' },
        { tag: 'z', name: '爸爸', text: '喏，你看，这是一个非常简单的模拟粒子初始位置的方法……' }
      ]),
      U('living', '看着那几行代码，你觉得脑子像一团被猫玩过的毛线', '括号套着括号，分号点缀其中。', [
        ['旁白', '你试图寻找自己能看懂的东西，结果只认出了最开始一个孤零零的“public”，后面就全是天书。'],
        ['小方', '（弱弱地）等等，爸……这个“public”是什么意思？这个“void”呢？'],
        ['小方', '这些点是什么？这个大括号怎么又跑到下面去了？'],
        ['爸爸', '（试图简化解释）这个是类，这个是对象，这里是在实例化……'],
        ['旁白', '那些词蹦出来，让你更加云里雾里。'],
        ['小方', '爸……你写的这个，好像跟我听说过的 Python……不太一样？'],
        { name: '旁白', text: '爸爸愣了一下，拍了拍自己的额头。', opts: [
          { t: '“是不是我太笨了？”', go: 'a' },
          { t: '“print 我认识！”', go: 'b' },
          { t: '把碗里的饭扒完', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '不是你笨。是我给你看的东西太工程化了。', next: 'z' },
        { tag: 'b', name: '爸爸', text: '（笑）对，print。这是唯一一个你能立刻用上的词。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（给你添了半碗汤）先吃饭。代码跑不掉。', next: 'z' },
        { tag: 'z', name: '爸爸', text: '哦对，你说 Python。那是另一种语言，语法更简洁些，适合入门。你想学 Python 是对的。' }
      ]),
      U('living', '跑回房间，抱出那个沉甸甸的小猪存钱罐', '里面是你攒了很久的零花钱，还有上学期期末考的“奖金”。', [
        ['旁白', '你郑重地把它放到妈妈面前。'],
        ['小方', '妈，帮我把这里的钱都存到我手机里吧。存钱罐给你们。'],
        ['小方', '我想和方方去方岛书城买编程书！'],
        ['旁白', '妈妈和爸爸对视一眼，笑了笑。'],
        ['妈妈', '（接过存钱罐）真想好了？买了书可得看哦。'],
        ['小方', '一定！'],
        { name: '旁白', text: '妈妈把存钱罐摇了摇。', opts: [
          { t: '“里面真的不少。”', go: 'a' },
          { t: '“不够的话我先少买一本。”', go: 'b' },
          { t: '盯着那只小猪看', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '（笑）我数数。', next: 'z' },
        { tag: 'b', name: '妈妈', text: '买书别省。要买就买对的。', next: 'z' },
        { tag: 'c', name: '旁白', text: '小猪的鼻子上有一道你小时候用笔画上去的胡子。', next: 'z' },
        { tag: 'z', name: '爸爸', text: '（在旁边）买了书，遇到不懂的可以问我。虽然我的例子你看不懂。' }
      ]),
      U('coral', '第二天周日一大早，在社区空铁站和方方会合', '方方果然一副没睡醒的样子，边走边打哈欠。', [
        ['方方', '（半眯着眼）我说小方，你怎么突然想起学编程了？那玩意儿多枯燥啊，不如打游戏。'],
        ['小方', '先学了再说嘛。说不定以后能自己做游戏呢。'],
        ['旁白', '你们凑在空铁线路图前。方岛书城在中心区，有好几条线可以到。'],
        ['方方', '（指）这条橙色的好像能到“文化广场站”，离书城近。'],
        ['小方', '可我记得蓝色的这条也到“中心图书馆站”，好像更近？'],
        { name: '旁白', text: '两个人看着错综复杂的彩色线路，有点拿不准。', opts: [
          { t: '选橙色的', go: 'a' },
          { t: '选蓝色的', go: 'b' },
          { t: '问站台的工作人员', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（一拍手）听我的！橙色！', next: 'z' },
        { tag: 'b', name: '小方', text: '蓝色。我记得。', next: 'z' },
        { tag: 'c', name: '旁白', text: '工作人员正忙，你们等了半天没等到，最后还是自己选了一条看上去人少的。', next: 'z' },
        { tag: 'z', name: '旁白', text: '刷卡进站。车来了，你们挤上去，还挺得意。' }
      ]),
      U('coralGate', '坐了几站才发现——这条线绕远，而且不到目的地', '两人赶紧在下一站下车，想换乘。', [
        ['旁白', '可出站再进站时，闸机发出刺耳的警报声。'],
        ['闸机', '行程不完整，请补票或查询。'],
        ['方方', '（慌）哎？哎哎哎？我没逃票啊！'],
        ['旁白', '一个工作人员闻声走来，看着两个有点慌的小学生。'],
        ['工作人员', '（和气地）小朋友，怎么回事？是不是坐错车了？'],
        ['旁白', '两人磕磕巴巴地解释了一遍。'],
        { name: '旁白', text: '工作人员看了看你们的刷卡记录，又调出监控看了看。', opts: [
          { t: '老实承认：我们看错线路了', go: 'a' },
          { t: '把线路图递给他看', go: 'b' },
          { t: '低着头，等着挨说', go: 'c' }
        ] },
        { tag: 'a', name: '工作人员', text: '（笑）看出来了。下次看清楚再上车，不然真可能被扣钱哦。', next: 'z' },
        { tag: 'b', name: '工作人员', text: '（指着图）你们该坐这条。这条是区间车，绕远。', next: 'z' },
        { tag: 'c', name: '工作人员', text: '（摇摇头笑）别怕。不是逃票就好办。', next: 'z' },
        { tag: 'z', name: '旁白', text: '他帮你们处理了异常记录，还好心指明了正确的乘车路线。' }
      ]),
      U('bookstore', '终于来到巨大的“方岛书城”门口', '那点疲惫瞬间被震撼取代。', [
        ['旁白', '太——大了！挑高极高的大厅，光线明亮柔和，一眼望不到头的书架像一片片彩色的森林。'],
        ['旁白', '空气里弥漫着好闻的纸张和油墨气味。'],
        ['旁白', '一楼入口处，是最吸引眼球的漫画和卡通专区，琳琅满目的彩色封面，还有巨大的卡通人物立牌和活动海报。'],
        ['方方', '（眼睛直了）哇！是新出的《深渊勇者》番外篇！'],
        ['旁白', '他瞬间忘了来意，一头扎进漫画堆里。'],
        ['旁白', '你也被旁边一套画风精美的科幻冒险漫画吸引，拿起一本翻看起来。'],
        { name: '旁白', text: '不知过了多久——', opts: [
          { t: '再翻一本，就一本', go: 'a' },
          { t: '抬头找方方', go: 'b' },
          { t: '看看时间', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '这一本翻完，你又拿起了下一本。', next: 'z' },
        { tag: 'b', name: '旁白', text: '方方正抱着一摞漫画蹭过来，美滋滋的。', next: 'z' },
        { tag: 'c', name: '旁白', text: '已经过去四十分钟了。你手上有两本漫画。', next: 'z' },
        { tag: 'z', name: '方方', text: '（说着说着愣住，看着你手里的漫画）……' }
      ]),
      U('bookstore', '两个人同时“啊呀”一声', '“兄弟，我们不是来选编程书的吗？”', [
        ['方方', '（挠头）还、还真是……都怪这漫画太好看了，我都忘了。'],
        ['旁白', '两人赶紧把精心挑选的漫画书依依不舍地放回原处。方方一步三回头。'],
        ['旁白', '书城太大了。按照指示牌，你们先上了二楼的“青少年读物”和“科普世界”，没找到。'],
        ['旁白', '又跑到四楼的“专业教材”区，里面都是厚得像砖头、满是公式的大部头，看得你俩头皮发麻。'],
        ['方方', '（小声）这些书……是给大人看的吧。'],
        ['旁白', '最后爬到五楼，在“艺术设计”和“生活休闲”的夹缝中，一个不起眼的、灯光似乎都黯淡几分的角落。'],
        { name: '旁白', text: '那里有一个小小的标识。', opts: [
          { t: '凑近看', go: 'a' },
          { t: '先喘口气', go: 'b' },
          { t: '回头看五楼的走廊', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '——“计算机科学与技术”。', next: 'z' },
        { tag: 'b', name: '方方', text: '（扶着膝盖）爬了五层楼……就为了这个角落……', next: 'z' },
        { tag: 'c', name: '旁白', text: '走廊里空荡荡的，只有你们两个人的脚步声。', next: 'z' },
        { tag: 'z', name: '旁白', text: '和楼下热闹的漫画区相比，这里安静得有点过分。' }
      ]),
      U('bookstore', '在角落一个较矮的书架上，找到“儿童编程”分类', '玲阅推荐的那两本书果然在。', [
        ['旁白', '书架上的书大多颜色素净，书名长得让人看一眼就头晕。'],
        ['旁白', '除此之外，还有一些看起来也挺有趣的、带着卡通图案的入门书。'],
        ['旁白', '你拿起这本看看，又拿起那本翻翻。这本讲得有趣，那本例子更多，纠结得不行。'],
        ['方方', '（在旁边无聊地翻着一本《游戏编程趣味入门》，被里面的简单小游戏案例吸引了）'],
        ['方方', '（嘟囔）这个……好像有点意思。'],
        { name: '旁白', text: '你手里已经挑出三本，书架上还有一本配套的练习册。', opts: [
          { t: '练习册也拿上', go: 'a' },
          { t: '练习册先放回去', go: 'b' },
          { t: '问方方：你也买一本？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '四本。你抱在怀里，估了估重量和价钱。', next: 'z' },
        { tag: 'b', name: '旁白', text: '三本。你在心里盘算着余额。', next: 'z' },
        { tag: 'c', name: '方方', text: '（犹豫了两秒）……万一我也突然想学了呢。', next: 'z' },
        { tag: 'z', name: '旁白', text: '两人抱着一小摞书去结账。' }
      ]),
      U('bookstore', '收银机“嘀嘀”响了几声，吐出账单', '一百二十七方币。', [
        ['旁白', '你看着手机支付后缩水一大截的余额，心里抽了一下。'],
        ['旁白', '但摸着崭新光滑的书封，又充满了期待。'],
        ['方方', '（把自己的那本举起来）我这也算投资。'],
        ['小方', '（心想）一本游戏编程书，也算投资。', 'thought'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把书包好，别折了角', go: 'a' },
          { t: '当场翻开第一本', go: 'b' },
          { t: '请方方喝那瓶答应过的气泡水', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你把四本书仔细塞进背包，还垫了一层纸。', next: 'z' },
        { tag: 'b', name: '旁白', text: '目录之后的第一页：print("Hello, World!")。', next: 'z' },
        { tag: 'c', name: '方方', text: '（眼睛一亮）说好的“海洋之星”！两杯！', next: 'z' },
        { tag: 'z', name: '旁白', text: '回程的空铁上，两人都安静了不少，各自翻看着新买的书。' }
      ]),
      U('coralPlat', '在空铁上翻书', '书里的例子比爸爸的代码简洁得多。', [
        ['旁白', 'print("Hello, World!")，if，for……似乎真的没有那么可怕。'],
        ['小方', '（心想）心里痒痒的，恨不得立刻开始尝试。', 'thought'],
        ['方方', '（翻着自己那本，忽然笑出声）这个游戏，跳一跳就能得分。'],
        ['小方', '（在旁边看着）那个要写多少行？'],
        ['方方', '（数了数）……三十几行。', 'say'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把第一页再看一遍', go: 'a' },
          { t: '问方方：那你教我？', go: 'b' },
          { t: '靠在椅背上，笑了一下', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '第一页讲的是怎么在电脑上安装 Python。', next: 'z' },
        { tag: 'b', name: '方方', text: '我？我自己都还没看懂呢。', next: 'z' },
        { tag: 'c', name: '旁白', text: '窗外的城市在午后阳光里亮得发白。', next: 'z' },
        { tag: 'z', name: '旁白', text: '和方方在社区路口道别，你抱着书，脚步轻快地往家跑。' }
      ]),
      G('homefront', '抱着书回家', '回栖霞社区街道。'),
      U('living', '把书放在客厅茶几上，发出“咚”的一声闷响', '妈妈从厨房探出头。', [
        ['妈妈', '回来啦？书买到了？'],
        ['小方', '（兴奋地拍拍那摞书）买到了！'],
        ['旁白', '爸爸也从书房出来，看到茶几上的书，拿起来翻了翻。'],
        ['爸爸', '嗯，选得不错，这套入门教材口碑很好。有了工具，接下来就是实践了。'],
        ['爸爸', '你打算用什么写代码？爸爸电脑上有一些环境可以……'],
        ['旁白', '这句话像一道闪电，瞬间劈中了你。'],
        { name: '旁白', text: '你脸上的兴奋瞬间凝固。', opts: [
          { t: '慢慢转向爸爸', go: 'a' },
          { t: '眼睛一点点瞪大', go: 'b' },
          { t: '嘴张了张，发不出声音', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '一个被你完全忽略、但至关重要的问题，此刻才轰然砸进脑海。', next: 'z' },
        { tag: 'b', name: '旁白', text: '对啊……书是有了……可是……我用什么来写、来运行这些代码呢？', next: 'z' },
        { tag: 'c', name: '爸爸', text: '（看着你的表情，慢慢把书放下）……', next: 'z' },
        { tag: 'z', name: '小方', text: '电、脑。', kind: 'thought' }
      ]),
      U('living', '站在原地，仿佛变成了一尊雕像', '怀里新书的油墨香还在。', [
        ['旁白', '心里那团热烈的小火苗，被一盆名叫“现实”的冰水，“噗”地一声，浇得只剩一缕尴尬的青烟。'],
        ['旁白', '你慢慢地、慢慢地低下头，看着自己花光了积蓄买来的、此刻显得无比“沉重”的编程书。'],
        ['旁白', '爸爸看着你瞬间垮掉的表情，先是一愣，随即明白了什么。'],
        ['爸爸', '（嘴角动了动，想笑，又觉得不太厚道，努力绷住，干咳一声）'],
        ['爸爸', '（拿起最上面那本教材，翻到第一页，指着上面一行字，用尽量平和的语气）呃……小方啊。'],
        ['爸爸', '这本书第一章，是教你怎么在电脑上安装 Python 环境的。'],
        { name: '旁白', text: '你：', opts: [
          { t: '“……哦。”', go: 'a' },
          { t: '“那我用学习平板行吗？”', go: 'b' },
          { t: '把脸埋进书里', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '（从厨房走出来，擦着手，瞬间也明白了，忍了又忍，最终“噗嗤”一声笑出来）', next: 'z' },
        { tag: 'b', name: '爸爸', text: '（摇头）那个只能看文档和简单画画。编程要能安装软件、能敲代码、能运行程序的。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（笑得更大声，走过来揉了揉你）', next: 'z' },
        { tag: 'z', name: '妈妈', text: '傻孩子，光有兵书，没有兵器，怎么打仗呀？' }
      ]),
      U('roombed', '抱着那摞书，闷闷地挪回房间', '把书放在书桌上，瘫坐在椅子上。', [
        ['妈妈', '书买了就买了，当课外书先看着，学学思路，也挺好。'],
        ['妈妈', '至于电脑……等你真的确定喜欢，能坚持下去，咱们再商量，好不好？'],
        ['旁白', '你脸发烫，变得通红，恨不得找个地缝钻进去。'],
        ['旁白', '你想起自己信誓旦旦的保证，想起那沉甸甸的存钱罐，想起逛书城时的兴奋和纠结……'],
        ['旁白', '结果闹了这么大个笑话。'],
        { name: '旁白', text: '你看着封面上那个笑嘻嘻的卡通机器人。', opts: [
          { t: '觉得它在嘲笑你', go: 'a' },
          { t: '对它说：等着', go: 'b' },
          { t: '抽出一本，胡乱翻开', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '它的眼睛是两个黑点，看起来确实有点像在笑。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你把书立起来，让它靠着台灯。', next: 'z' },
        { tag: 'c', name: '旁白', text: '至少……先看看“兵书”里是怎么说的吧。', next: 'z' },
        { tag: 'z', name: '旁白', text: '窗外的方岛，夕阳西下，给城市镀上一层暖金。' }
      ])
    ],
    end: [['小方', '先看看“兵书”里是怎么说的吧。', 'thought'], ['旁白', '通往代码世界的路，不仅需要热情和书本，有时候还得先搞清楚最基本的“装备”在哪里。']]
  });

  ch({ t: '新电脑', sub: '两千方币预算 · 数码港 · 一堆零件', time: [19, 10], wx: 'sunny', start: 'living', reward: 140,
    introText: '那几本编程书已经被翻得起了毛边',
    intro: [['旁白', '小方对编程的热情，并没有因为“只有兵书没有兵器”的尴尬而熄灭。'], ['旁白', '饭桌上，他开始用“如果……否则……”来分析是先吃菜还是先喝汤；看妹妹摆弄玩具，他会嘀咕“这得有个循环，不然她永远摆不完”。'], ['旁白', '爸爸妈妈看在眼里，觉得好笑，也暗暗点头——这小子，好像真上心了。']],
    steps: [
      U('living', '用“如果……否则……”给全家人分析了一遍晚饭顺序', '方琪听得眼睛都圆了。', [
        ['小方', '如果先喝汤，那么胃里先有水，吃饭就容易饱；否则就先吃菜，把好吃的都吃掉。'],
        ['方琪', '（立刻）那我要否则！'],
        ['妈妈', '（笑着把汤端上来）行了行了，先吃饭。'],
        ['爸爸', '（从资料上抬起头，看了你一眼，忍住笑）逻辑没错，但少了个条件：如果饭已经不烫了。'],
        ['小方', '（一愣）对哦。少了个判断。', 'say'],
        { name: '旁白', text: '你低头扒饭，心里在改那段“代码”。', opts: [
          { t: '把它在心里补完整', go: 'a' },
          { t: '问爸爸：条件太多会不会乱？', go: 'b' },
          { t: '让方琪也学一个', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '如果饭不烫，并且先喝汤，那么……你在心里改了三遍。', next: 'z' },
        { tag: 'b', name: '爸爸', text: '会乱。所以要分优先级。先判断最要紧的那条。', next: 'z' },
        { tag: 'c', name: '方琪', text: '（认真）如果我不吃青菜，那么妈妈会生气。', next: 'z' },
        { tag: 'z', name: '旁白', text: '真正让事情起变化的，是一次“学以致用”。' }
      ]),
      U('yard', '后院的智能控制盒抽了风', '该过滤的时候浇水，该浇水的时候静默。', [
        ['旁白', '那个连接泳池过滤系统和定时灌溉的控制盒，屏幕上的小灯乱闪。'],
        ['旁白', '爸爸拿着说明书和手机 App，蹲在盒子前调试了半天，眉头越皱越紧。'],
        ['妈妈', '（在旁边）再弄不好，花该蔫了。'],
        ['旁白', '你写完作业出来喝水，看见爸爸对着控制盒发愁。'],
        ['小方', '（心想）条件判断、逻辑错误、死循环……', 'thought'],
        ['旁白', '那些名词突然从脑子里蹦了出来。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '凑过去，小声提一句', go: 'a' },
          { t: '先看屏幕上的设置', go: 'b' },
          { t: '站在旁边，等爸爸先开口', go: 'c' }
        ] },
        { tag: 'a', name: '小方', text: '爸，你说……会不会是它里面的“如果”判断写错了？', next: 'z' },
        { tag: 'b', name: '旁白', text: '屏幕上有两行：灌溉 07:00，过滤 19:00。看起来没错。', next: 'z' },
        { tag: 'c', name: '爸爸', text: '（头也不抬）小方，帮我把那个小螺丝刀拿来。', next: 'z' },
        { tag: 'z', name: '小方', text: '比如，它本来该“如果时间是早上七点，就打开浇水”，但程序错写成“如果时间不是早上七点，就打开浇水”，那不就一直开着吗？', kind: 'say' }
      ]),
      U('yard', '爸爸的手停了一下', '他抬头，有些讶异地看了你一眼。', [
        ['旁白', '随即，他的目光重新落回控制盒，眼神变得若有所思。'],
        ['爸爸', '（低声）如果……判断条件反了……'],
        ['旁白', '他不再纠结于复杂的菜单，而是尝试将灌溉和过滤的触发条件手动对调测试。'],
        ['旁白', '几次尝试后，泳池过滤泵突然发出了正常的启动嗡鸣。花圃的喷头也适时地喷出了水雾。'],
        ['爸爸', '（舒了口气，脸上露出笑容）嘿！还真是逻辑设置冲突，优先级反了！'],
        ['爸爸', '（用力揉了揉你的脑袋）行啊小子，书没白看！都能给爸爸提供排查思路了！'],
        { name: '旁白', text: '妈妈端着水果走出来。', opts: [
          { t: '被揉得东倒西歪，笑', go: 'a' },
          { t: '问：那优先级要怎么排？', go: 'b' },
          { t: '看一眼那个盒子，有点得意', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '（笑）看来咱们小方学的东西，还真有点用。', next: 'z' },
        { tag: 'b', name: '爸爸', text: '关系到安全的排最前。浇水把花浇死不算，过滤停了水会浑。', next: 'z' },
        { tag: 'c', name: '旁白', text: '那个盒子现在乖乖地亮着绿灯。', next: 'z' },
        { tag: 'z', name: '旁白', text: '没过几天，期中考试的成绩单也发了下来。' }
      ]),
      U('living', '成绩单：数学和科学，破天荒地都拿了 B-', '虽然不算顶尖，但比起之前徘徊在 C+ 的水平，已经是明显的进步。', [
        ['旁白', '尤其是科学卷子上那道关于简单机械杠杆原理和能量转换的分析题，你答得格外清晰有条理。'],
        ['旁白', '老师还在旁边写了评语：“逻辑严密”。'],
        ['小方', '（看着那三个字，忍不住笑了）', 'say'],
        ['方琪', '（凑过来看）哥哥，B- 是什么？'],
        ['妈妈', '（也凑过来看，眉眼都松开了）哎呀，这个评语好。'],
        ['爸爸', '（拿过去看了很久，什么也没说，把成绩单仔细放回桌上）'],
        { name: '旁白', text: '晚饭后，一家人坐在客厅。爸爸清了清嗓子。', opts: [
          { t: '坐直', go: 'a' },
          { t: '心里隐约猜到点什么', go: 'b' },
          { t: '偷看妈妈的表情', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '小方，我和你妈妈商量了一下。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你的心跳快了一点。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（低着头喝茶，嘴角是笑的）', next: 'z' },
        { tag: 'z', name: '爸爸', text: '看到你这段时间对编程是真有兴趣，还能把学到的思路用出来，这次考试成绩也有进步。我们觉得，是时候支持你一下了。' }
      ]),
      U('living', '“我们决定，给你一笔预算”', '你的心一下子提了起来。', [
        ['爸爸', '两千方币，用来购置你的第一台学习电脑。'],
        ['旁白', '他伸出手，比了个二。'],
        ['爸爸', '这笔钱不算多，买不了太好的笔记本，但组装一台性能足够的台式机，应该没问题。'],
        ['爸爸', '主要目的是辅助学习、上网课、完成需要电脑的作业，当然，最主要还是给你学编程、做实践。'],
        ['爸爸', '（顿了顿，语气温和但认真）也可以适当玩玩游戏，放松一下。但记住，是“适当”。'],
        ['爸爸', '我们说的沉迷，是打到不吃饭、不睡觉、影响正常生活和学习的那种。能做到吗？'],
        { name: '旁白', text: '你几乎要从沙发上跳起来。', opts: [
          { t: '“能！一定能！”', go: 'a' },
          { t: '先深呼吸一次，再说能', go: 'b' },
          { t: '看向妈妈，等她补充', go: 'c' }
        ] },
        { tag: 'a', name: '爸爸', text: '（笑）声音这么大，隔壁都听见了。', next: 'z' },
        { tag: 'b', name: '妈妈', text: '（笑）忍住笑很难受吧。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '这笔钱怎么花，买什么样的配置，需要你自己去调研、去选择。', next: 'z' },
        { tag: 'z', name: '妈妈', text: '爸爸妈妈可以给你建议，但不会包办。这也是学习的一部分，明白吗？' }
      ]),
      U('living', '立刻抓起手机打给方方', '电话响了很久才通。', [
        ['方方', '（含混不清）……又干嘛……小方……天还没亮吧……'],
        ['小方', '（对着话筒喊）方方！快醒醒！我爸我妈答应给我买电脑了！预算两千！快陪我去数码城！'],
        ['旁白', '电话那头沉默了两秒钟。'],
        ['旁白', '然后传来“咚”的一声闷响，像是方方从床上滚了下来。'],
        ['方方', '（瞬间清醒、拔高八度）什么？！电脑？！两千预算？！等着！我马上到！十分钟！不！五分钟！'],
        ['旁白', '挂断电话，你甚至能想象出他在那边手忙脚乱找衣服的样子。'],
        { name: '旁白', text: '果然，不到五分钟，门铃就被人以一种近乎砸的方式按响了。', opts: [
          { t: '跑去开门', go: 'a' },
          { t: '先跟妈妈说一声', go: 'b' },
          { t: '笑着等他砸第二遍', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（气喘吁吁，眼睛瞪得溜圆）真给了两千？台式机预算？', next: 'z' },
        { tag: 'b', name: '妈妈', text: '（从厨房）去吧，晚饭前回来。', next: 'z' },
        { tag: 'c', name: '方方', text: '（在门外）小方！开门！我知道你在家！', next: 'z' },
        { tag: 'z', name: '方方', text: '两千预算，好好规划一下，能配一台相当不错的入门学习机了！走走走，现在就去数码城！' }
      ]),
      U('digital', '去数码港的空铁上，方方一路科普', '这一次他彻底没了瞌睡。', [
        ['方方', '两千预算，咱们得精打细算。CPU 是大脑，显卡是画画和玩游戏的家伙。'],
        ['方方', '内存是干活的地方，硬盘是仓库，主板是身子骨，电源是心脏，机箱是衣服……'],
        ['方方', '对了，你桌子有地方放吧？还得买个插排，最好能夹在桌沿上那种……懂不？？'],
        ['小方', '（听得半懂不懂，只记住“大脑”“心脏”“仓库”）懂。', 'say'],
        ['旁白', '他讲得很起劲，手指在空中比划着各种插槽。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '问他：最贵的是哪个？', go: 'a' },
          { t: '把“大脑心脏仓库”默念一遍', go: 'b' },
          { t: '看窗外的数码港越来越近', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '显卡。然后是 CPU。这两个定下来，剩下的都好办。', next: 'z' },
        { tag: 'b', name: '旁白', text: '大脑、心脏、仓库。你在心里把它们排成一排。', next: 'z' },
        { tag: 'c', name: '旁白', text: '那一片玻璃幕墙的建筑群，在傍晚的灯里亮得像一块电路板。', next: 'z' },
        { tag: 'z', name: '旁白', text: '方方轻车熟路，直奔一家门面不大、但里面摆满各种方形铁盒子和发光部件的店铺。' }
      ]),
      U('digital', '“先看机箱和电源。”', '一个通体黑色、侧面有透明挡板、里面还有彩色风扇的金属盒子。', [
        ['方方', '喏，这个就是机箱。你说的那个“盒子”。'],
        ['方方', '没钱的话用纸箱也不是不行，但咱们预算够，选个散热好、结实的。'],
        ['方方', '这个 36 升的中塔机箱就不错，空间大，以后想升级也方便。'],
        ['方方', '电源嘛，选个靠谱牌子 500 瓦的，带你这套配置绰绰有余了。'],
        ['旁白', '他熟练地挑了一个黑色机箱和一个方方正正的电源，让店员拿新的。'],
        ['小方', '（看着购物车里那两个大件，心里算了算价钱，觉得好像差不多了）那我们付款回家？'],
        { name: '旁白', text: '方方一把拽住你。', opts: [
          { t: '被他拽得一个趔趄', go: 'a' },
          { t: '茫然地看他', go: 'b' },
          { t: '“不是买完了吗？”', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（哭笑不得）大哥！你买的是电脑，不是两件行为艺术雕塑！', next: 'z' },
        { tag: 'b', name: '方方', text: '这只是一个空壳子和供电的！最重要的“肉”还没买呢！', next: 'z' },
        { tag: 'c', name: '方方', text: '（掰着手数）主板、CPU、内存、显卡、硬盘！还有散热器！', next: 'z' },
        { tag: 'z', name: '小方', text: '啊？还要买什么“肉”？', kind: 'say' }
      ]),
      U('digital', '存储配件区：小方把硬盘叫成了内存', '“我写代码的，内存一定要大！”', [
        ['旁白', '方方翻了个白眼，从货架上拿起一个巴掌大、扁扁的金属块。'],
        ['方方', '大哥，这叫固态硬盘，是仓库，存东西的。'],
        ['方方', '你说的那个是内存条，是临时干活用的地方，两码事！'],
        ['旁白', '他拿起一块黑色的小长条：“这才是内存！”又晃了晃手里的硬盘：“这才是硬盘！”'],
        ['方方', '你真是……木头脑袋！'],
        ['旁白', '你被他说得有点不好意思，接过他递来的一个银色硬盘，在手里掂了掂，又好奇地对着光看了看。'],
        { name: '旁白', text: '方方看着你那样子，摇了摇头。', opts: [
          { t: '“那这两个都要买？”', go: 'a' },
          { t: '把硬盘举到灯下照', go: 'b' },
          { t: '小声说：我记住了', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '都要！仓库越大越好，干活的地方够用就行。', next: 'z' },
        { tag: 'b', name: '方方', text: '（无奈）别照了，里面不是金子。', next: 'z' },
        { tag: 'c', name: '方方', text: '（拍拍你）硬盘是仓库，内存是桌子。桌子不用太大，仓库越大越好。', next: 'z' },
        { tag: 'z', name: '旁白', text: '“就这个，1TB 容量，速度够快，牌子靠谱，性价比高。”他把那块硬盘扔进购物篮。' }
      ]),
      U('digital', '“CYPHER Core”——见见电脑的“大脑”', '店面宽敞明亮，装修极具科技感。', [
        ['旁白', '店里展示着各种型号的 CPU，在灯光下闪烁着金属和硅晶的光泽。'],
        ['方方', '（早有目标，指着玻璃下面一颗看起来并不大、但封装精致的方形芯片）就要你们最新的主流款，F21-1635。'],
        ['店员', '（微笑）小朋友眼光不错。这款是我们第六代“方舟”架构的产品，6 核 12 线程，基础频率 3.6GHz，加速频率能到 4.4GHz……'],
        ['方方', '（干脆地打断）直接包起来，拿全新的，谢谢。'],
        ['旁白', '店员愣了一下，随即笑着点头：“好的，请稍等。”'],
        ['小方', '（看着那颗小小的、价格标签写着 380 方币的芯片被仔细包装）这……才 380？', 'say'],
        { name: '旁白', text: '你扯了扯方方。', opts: [
          { t: '“那我们剩下的钱……”', go: 'a' },
          { t: '“最核心的怎么最便宜？”', go: 'b' },
          { t: '把那颗芯片再看了一眼', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（老神在在）急什么。大脑是重要，但干活光有大脑不行。', next: 'z' },
        { tag: 'b', name: '方方', text: '因为最贵的是“四肢”和“好视力”。走，带你去买显卡。', next: 'z' },
        { tag: 'c', name: '旁白', text: '那么小一块，比你的拇指盖大不了多少。', next: 'z' },
        { tag: 'z', name: '方方', text: '尤其是你想偶尔放松玩个游戏的话。' }
      ]),
      U('digital', '“Aethelgard”——一整面墙的显卡', '各式各样造型张扬、装着巨大风扇的显卡。', [
        ['旁白', '方方在几个展柜前徘徊比较，又拿出手机查了查评测和数据。'],
        ['方方', '（指着一块体型适中、双风扇散热、看起来比较朴实的显卡）就这块，“风行者 1660”。'],
        ['方方', '性能足够你学编程、做图形化入门，玩大部分网游和中低画质的单机也够了，最重要的是，价格合适，780 方币。'],
        ['小方', '（惊）七百八？！这比“大脑”还贵一倍多？！'],
        ['方方', '（付钱，接过显卡）不然呢？显卡就是干重活的，好的显卡可不便宜。'],
        ['方方', '你这预算，这块卡是甜点选择。'],
        { name: '旁白', text: '你接过那块显卡。', opts: [
          { t: '掂了掂，比想的沉', go: 'a' },
          { t: '看那两片风扇', go: 'b' },
          { t: '问：它会响吗？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '金属背板是凉的，边角有点硌手。', next: 'z' },
        { tag: 'b', name: '方方', text: '转起来的时候能吹动一张纸。', next: 'z' },
        { tag: 'c', name: '方方', text: '打游戏的时候会。平时不太转。', next: 'z' },
        { tag: 'z', name: '旁白', text: '接下来，你们又去选了主板、内存条、CPU 散热器。' }
      ]),
      U('digital', '主板、内存、散热器，还有显示器和键鼠', '预算已经所剩不多。', [
        ['旁白', '主板是一块深绿色的板子，上面密密麻麻全是插槽和针脚。'],
        ['旁白', '散热器闪着寒光的鳍片，一层一层，像一片金属的树林。'],
        ['旁白', '最后，你们用剩下的钱，买了一块 24 寸的 IPS 显示器，一套最基础的薄膜键盘和光电鼠标，以及一个小巧的桌面音箱。'],
        ['小方', '（看着购物车里堆积如山的盒子，挠头）我还以为电脑是买回家，一个盒子插上电就能用呢……', 'say'],
        ['小方', '原来还要自己配这么多，还得有显示器才能看见啊。'],
        ['方方', '（乐了）不然呢？你以为都跟你家电视似的？'],
        { name: '旁白', text: '方方眼珠转了转。', opts: [
          { t: '“还有零头？”', go: 'a' },
          { t: '看着那堆盒子发愁', go: 'b' },
          { t: '先把显示器抱稳', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '有。而且刚好够干两件事。', next: 'z' },
        { tag: 'b', name: '方方', text: '别愁。装起来比看起来简单。大概。', next: 'z' },
        { tag: 'c', name: '方方', text: '轻点轻点！那个最贵！', next: 'z' },
        { tag: 'z', name: '旁白', text: '他拉着你，又回到外设区。' }
      ]),
      U('digital', '用最后一点预算，买了一个机械键盘和一个手柄', '“编程有时候设快捷键方便！”', [
        ['方方', '（举起那个可以自定义宏键的机械键盘）这个，编程有时候设快捷键方便！'],
        ['方方', '（又晃了晃无线游戏手柄）学累了打打游戏放松，你爸妈都同意了！'],
        ['小方', '（看着他，忽然觉得应该说点什么）'],
        ['旁白', '你抱着那堆几乎拿不动的、塞满了各种硬件的购物袋，激动得不知如何是好。'],
        ['旁白', '你转身就想给方方一个结实的“拥抱”表达感谢。'],
        ['方方', '（像受惊的兔子一样猛地往后一跳，双手交叉在胸前，做出一个极其嫌弃的姿势）'],
        { name: '旁白', text: '“哎哎哎！打住！”', opts: [
          { t: '愣在原地，手还张着', go: 'a' },
          { t: '硬要抱', go: 'b' },
          { t: '笑出声', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '兄弟，虽然咱俩以前逃难时挤过一个睡袋，但现在这大庭广众的，别来这套！肉麻！', next: 'z' },
        { tag: 'b', name: '方方', text: '（躲到货架后面）保安！保安！', next: 'z' },
        { tag: 'c', name: '方方', text: '（也笑了）行了行了，快走，我手都酸了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '两人嘻嘻哈哈，拖着沉重的“战利品”，乘坐空铁回家。' }
      ]),
      G('home', '抱着大包小包回到家', '一路上你的心早就飞回家了。'),
      U('living', '妈妈开门，看到两人满头汗的样子吓了一跳', '赶紧帮忙把东西拿进来。', [
        ['妈妈', '买了这么多？这都是电脑？'],
        ['旁白', '她看着一地印着各种 logo 的盒子。'],
        ['方方', '（脸上带着点小得意）阿姨，这都是电脑的零件，得自己装起来才行。'],
        ['旁白', '妈妈看了看购物单，又听你复述方方怎么精打细算、挑选配置的过程。'],
        ['妈妈', '（不由得笑着摸了摸方方的头）方方真厉害，懂得真多！'],
        ['妈妈', '今天可多亏你了，晚上留在这儿吃饭，姨给你做红烧排骨！！让你好好尝尝我的手艺！'],
        { name: '旁白', text: '方方立刻眉开眼笑。', opts: [
          { t: '“谢谢阿姨！别放小葱！”', go: 'a' },
          { t: '“我要吃三碗饭！”', go: 'b' },
          { t: '先问：能先装电脑吗？', go: 'c' }
        ] },
        { tag: 'a', name: '小方', text: '（站在楼梯上喊）也不要香菜！！！', next: 'z' },
        { tag: 'b', name: '妈妈', text: '（笑）管够。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '先洗手。饭好了叫你们。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你拎着购物袋就跑到楼上去了。' }
      ]),
      U('roombed', '把零件全倒出来', '地上这些尚未组装、却已承载了你全部期待的零件。', [
        ['旁白', '机箱、电源、主板、CPU、内存、显卡、硬盘、散热器、显示器、键鼠、音箱。'],
        ['旁白', '它们摊在地板上，像一堆等待拼装的积木。'],
        ['小方', '（心里充满了前所未有的兴奋和一丝丝迷茫）', 'say'],
        ['小方', '零件是齐了，可接下来，该怎么让它们“活”过来呢？'],
        ['旁白', '你看向方方。'],
        ['方方', '（也正好看过来）'],
        { name: '旁白', text: '两人相视一笑。', opts: [
          { t: '“先装哪个？”', go: 'a' },
          { t: '把主板捧起来', go: 'b' },
          { t: '先把说明书摊开', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（撸起袖子）先把 CPU 装上去。这个最关键，也最容易装错。', next: 'z' },
        { tag: 'b', name: '方方', text: '（赶紧）放下放下！先垫在盒子上！', next: 'z' },
        { tag: 'c', name: '方方', text: '说明书？我从来不看……好吧，这次看看。', next: 'z' },
        { tag: 'z', name: '旁白', text: '下一场战斗——装机大战，马上就要开始了。' }
      ])
    ],
    end: [['方方', '轻点！那个最贵！'], ['小方', '零件是齐了，可接下来，该怎么让它们“活”过来呢？', 'thought']]
  });

  ch({ t: '装机日记', sub: '硅脂 · 铅笔支架 · Hello World', time: [19, 30], wx: 'sunny', start: 'living', reward: 160,
    introText: '零件在客厅地板上摊开',
    intro: [['旁白', '像一场等待被施以魔法、赋予生命的金属与硅的盛宴。'], ['旁白', '方方摩拳擦掌，眼神里闪烁着“技术大佬”（自封的）的光芒。小方蹲在旁边，既兴奋又忐忑。'], ['方方', '首先，最重要的仪式——安装 CPU！']],
    steps: [
      U('living', '方方戴上防静电手环，从盒子里郑重取出 F21-1635', '表情肃穆得像在捧着一枚圣物。', [
        ['方方', '小方，看好了，这东西，金贵。'],
        ['方方', '底下那些小小的、金色的接触点，叫针脚。看见没？歪一根，这“大脑”就直接进 ICU，没得救。'],
        ['方方', '所以，稳，准，轻！！！！我来操作吧！'],
        ['旁白', '他打开主板的 CPU 插槽保护盖，露出里面密密麻麻的针脚阵。'],
        ['小方', '（屏住呼吸）'],
        ['旁白', '方方捏着 CPU 两侧，将其上的金色三角标记对准插槽上的三角标记。'],
        { name: '旁白', text: '然后，像放置一片最薄的冰片，轻轻地将 CPU 放入插槽。', opts: [
          { t: '屏住呼吸，一动不动', go: 'a' },
          { t: '忍不住往前凑', go: 'b' },
          { t: '小声问：要不要压？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '几乎没有声音，严丝合缝。', next: 'z' },
        { tag: 'b', name: '方方', text: '（头也不抬）退后。', next: 'z' },
        { tag: 'c', name: '方方', text: '（压低声音）最后才压。先放着。', next: 'z' },
        { tag: 'z', name: '方方', text: '（夸张地抹了把不存在的汗）呼——第一步，成功！接下来是涂硅脂……硅脂呢？硅脂！' }
      ]),
      U('living', '方方在装主板的盒子里翻找，又在装 CPU 的盒子里翻找', '脸色逐渐变了。', [
        ['小方', '硅脂是什么？'],
        ['方方', '就是……涂在 CPU 顶上，帮助它和散热器粘在一起导热的东西！'],
        ['方方', '像……像牙膏，但是是导热的牙膏！'],
        ['旁白', '他还在翻。盒子、袋子、泡沫垫，全翻了一遍。'],
        ['方方', '（猛地拍了一下自己，声音都变了调）哎呀！我们忘了买散热器了！！！'],
        ['旁白', '客厅里瞬间安静。两个小方大眼瞪小眼。'],
        { name: '旁白', text: '没有散热器，CPU 一开机就能直接表演“铁板烧”，几秒钟就能报销。', opts: [
          { t: '“那……现在去买？”', go: 'a' },
          { t: '“能不能先不装，明天再说？”', go: 'b' },
          { t: '看方方，等他决定', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（跳起来）手机！极速送 APP！', next: 'z' },
        { tag: 'b', name: '方方', text: '明天？我今晚睡不着。', next: 'z' },
        { tag: 'c', name: '方方', text: '（已经掏出手机）我记得数码港有店支持极速送，半小时内到！', next: 'z' },
        { tag: 'z', name: '方方', text: '赶紧选一个！要能压住 F21-1635 的，风冷的就行，便宜够用！' }
      ]),
      U('living', '两个人脑袋凑在一起，在散热器图片里翻找', '琳琅满目。', [
        ['小方', '（一眼看中一个带着五彩 RGB 光效、造型张牙舞爪的大家伙）这个好看！这个帅！选这个！'],
        ['方方', '（瞥了一眼价格和功耗，连连摇头）不要不要！'],
        ['方方', '这个是给发热大怪兽用的，咱们这小 CPU 用不着。'],
        ['方方', '而且它功率大，咱们电源可能有点吃紧，还贵！'],
        ['方方', '选这个，这个朴实无华的四热管侧吹！'],
        ['旁白', '他果断下单了那款基础风冷散热，加了极速送费用。'],
        { name: '旁白', text: '等待送货的时间变得无比煎熬。', opts: [
          { t: '先干点别的', go: 'a' },
          { t: '盯着门口', go: 'b' },
          { t: '把那个 RGB 的页面又翻出来看', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '对。先装内存。', next: 'z' },
        { tag: 'b', name: '方方', text: '（在机箱边比划）别盯着了，帮我扶着主板。', next: 'z' },
        { tag: 'c', name: '方方', text: '（头也不回）想都别想。', next: 'z' },
        { tag: 'z', name: '旁白', text: '于是两人只好先进行其他步骤。' }
      ]),
      U('living', '装内存条和 M.2 固态硬盘', '方方嘴里念叨着“听见咔哒两声没”。', [
        ['旁白', '他用力将两根内存条按进卡槽。“咔哒”“咔哒”。'],
        ['方方', '听见没？两声。那就是对了。'],
        ['旁白', '安装 M.2 固态硬盘时，你看着那小小的银色“贴片”。'],
        ['小方', '这就是我的 1TB 仓库？这么小？'],
        ['方方', '（拧上固定螺丝）科技的力量，兄弟。'],
        ['旁白', '接下来，该把主板装进机箱了。'],
        { name: '旁白', text: '方方比划着机箱里的铜柱位置，让你扶着主板，自己拧螺丝。', opts: [
          { t: '扶得稳稳的', go: 'a' },
          { t: '手有点抖', go: 'b' },
          { t: '问：铜柱是干嘛的？', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（拧着）就这样。别动。', next: 'z' },
        { tag: 'b', name: '方方', text: '（笑）抖什么，它又不会咬人。……好吧它会。', next: 'z' },
        { tag: 'c', name: '方方', text: '把主板垫高，别让背面碰到机箱铁皮。', next: 'z' },
        { tag: 'z', name: '旁白', text: '就在他低头去捡一颗滚到桌底的螺丝时——' }
      ]),
      U('living', '“砰”一声闷响，接着是你“哎呀”一声', '胸口撞在了打开的、边缘锋利的机箱侧板上。', [
        ['方方', '（赶紧抬头）怎么了？'],
        ['旁白', '你捂着胸口，表情有点痛苦。刚才弯腰想帮他捡螺丝，没注意。'],
        ['旁白', '虽然不严重，但吓了一跳。'],
        ['方方', '（过来看）小心点！这机箱边缘利着呢！'],
        ['方方', '没事吧？装机第一法则：保护好自己，再保护零件！'],
        ['方方', '（拍了拍机箱）你看这机箱，它现在像不像个张着嘴的金属怪兽，等着咬人？'],
        { name: '旁白', text: '你揉着被撞的地方，心有余悸地点点头。', opts: [
          { t: '“它已经咬过我了。”', go: 'a' },
          { t: '找块布把边缘盖上', go: 'b' },
          { t: '继续低头找那颗螺丝', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（笑）那它现在吃饱了。', next: 'z' },
        { tag: 'b', name: '方方', text: '（点头）这才对。', next: 'z' },
        { tag: 'c', name: '方方', text: '（也蹲下来）我找那边，你找这边。谁先找到谁赢。', next: 'z' },
        { tag: 'z', name: '旁白', text: '好不容易把主板固定好，安装电源，理那一堆蜘蛛网一样的数据线和供电线。' }
      ]),
      U('living', '理线——方方管这个叫“最难的艺术”', '线一根缠着一根。', [
        ['方方', '这根走背板。这根从这儿绕过去。'],
        ['方方', '别让它们碰到风扇。也别让它们挡着风道。'],
        ['小方', '（手里捏着三根线）这根是哪儿的？', 'say'],
        ['方方', '（看了一眼）别管它。那根是备用的。'],
        ['旁白', '你们把那堆线扎成一束，用塑料扎带固定。'],
        { name: '旁白', text: '就在这时候，门铃响了。', opts: [
          { t: '两人同时抬头', go: 'a' },
          { t: '方方跳起来去开门', go: 'b' },
          { t: '先把手里的线放下', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '（从厨房出来，疑惑地去开门）这个点谁啊？', next: 'z' },
        { tag: 'b', name: '方方', text: '（冲到门口）来了来了！', next: 'z' },
        { tag: 'c', name: '旁白', text: '你手忙脚乱地把线搁在机箱上。', next: 'z' },
        { tag: 'z', name: '旁白', text: '门外是穿着亮黄色制服、气喘吁吁的极速送小哥：“您好，极速送！您订购的电脑散热器！”' }
      ]),
      U('living', '妈妈拎着袋子走到客厅门口，敲了敲门框', '看着满地零件和两个灰头土脸的小方。', [
        ['妈妈', '这……又是啥？'],
        ['小方', '救星！'],
        ['方方', '救星！'],
        ['旁白', '两个小方异口同声，冲过去接过袋子。'],
        ['旁白', '妈妈摇摇头，笑着回去继续做饭了。'],
        ['妈妈', '你们这折腾的……到时候记得收一下房间啊！小方晚上还得睡觉呢！别到时候又让我拖地哈！'],
        { name: '旁白', text: '“知道了妈妈！”“知道了阿姨！”两人同时说。', opts: [
          { t: '对视一眼，忍不住笑', go: 'a' },
          { t: '已经拆开袋子了', go: 'b' },
          { t: '朝妈妈喊：保证收拾干净！', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '两人对视了一眼，在那里哈哈哈地笑。', next: 'z' },
        { tag: 'b', name: '方方', text: '（也伸手）给我给我，我拆。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（在厨房）我记着了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '散热器到手。' }
      ]),
      U('living', '方方熟练地给 CPU 顶面挤上附赠的硅脂', '一小条，像挤牙膏。', [
        ['旁白', '然后安装散热器本体、扣具、风扇。'],
        ['方方', '（拧紧螺丝，嘴里还配着音）嗯——稳了！这下大脑不会发烧了！'],
        ['小方', '（还在疑问）不能挤多一点吗……这么薄！', 'say'],
        ['方方', '多了反而不好。压下去会溢出来，还影响导热。'],
        ['小方', '（似懂非懂）哦。', 'say'],
        ['旁白', '散热器的风扇卡上去，四根热管从侧面伸出来，确实朴实无华。'],
        { name: '旁白', text: '你看着它。', opts: [
          { t: '觉得它其实也挺好看', go: 'a' },
          { t: '还是惦记那个 RGB 的', go: 'b' },
          { t: '问：它转起来会吵吗？', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '对吧？实用主义的美。', next: 'z' },
        { tag: 'b', name: '方方', text: '等你有钱了，随便换。', next: 'z' },
        { tag: 'c', name: '方方', text: '低负载基本不转。你这个配置，它闲得很。', next: 'z' },
        { tag: 'z', name: '旁白', text: '接下来是本次装机的“重量级选手”——显卡。' }
      ]),
      U('living', '把那块沉甸甸的 Aethelgard 1660 从防静电袋里取出', '小方忍不住感叹。', [
        ['小方', '好家伙，这么沉！这家伙真厉害呀！'],
        ['方方', '那当然，料足嘛。'],
        ['旁白', '他将显卡对准主板上的 PCIe 插槽，往下按。'],
        ['旁白', '显卡轻松入槽，但……它那不小的身躯，明显有些“头重脚轻”，前端微微下垂。'],
        ['方方', '（皱眉）啧，忘了这茬。'],
        ['方方', '这显卡需要个支架托着前端，不然长期受力怕对插槽不好。原包装里好像没配……我找找。'],
        { name: '旁白', text: '他翻遍了显卡盒子和其他配件袋，一无所获。', opts: [
          { t: '“支架？什么样的？”', go: 'a' },
          { t: '“我妈妈烤肉用的行吗？”', go: 'b' },
          { t: '环顾四周', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '就是一根能顶在显卡下面和机箱底板之间的柱子，通常金属或塑料的。', next: 'z' },
        { tag: 'b', name: '方方', text: '（摆手）不行不行！那个太大了！', next: 'z' },
        { tag: 'c', name: '旁白', text: '你的目光落在了自己书桌上那个破旧的铅笔盒上。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）长度差不多、粗细也合适的……', kind: 'thought' }
      ]),
      U('living', '你跑过去，从一堆铅笔里挑出一支', '普通木质铅笔。', [
        ['小方', '这个……行吗？只不过不是金属或者塑料，但是跟你说的差不多！'],
        ['方方', '（拿过去看了看，眼睛一亮）嘿！兄弟，说不定真行！长度差不多！'],
        ['旁白', '他跑到厨房，找妈妈要了把手工刀，小心地将铅笔两端削平。'],
        ['旁白', '特别是准备接触显卡和机箱底板的部位，削得尽量平整。'],
        ['旁白', '然后，他测量了高度，将这支“定制铅笔支架”塞进显卡前端下方，抵在机箱底板上。'],
        ['旁白', '刚刚好！显卡那微微的下垂被完美托住，稳如泰山。'],
        { name: '旁白', text: '方方拍手。', opts: [
          { t: '“这也能行？”', go: 'a' },
          { t: '蹲下去看那支铅笔', go: 'b' },
          { t: '有点自豪', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '天才！小方你真是个天才！省钱大天才呀！兄弟！！！！！', next: 'z' },
        { tag: 'b', name: '方方', text: '（也蹲下）环保，实惠，还量身定制！', next: 'z' },
        { tag: 'c', name: '方方', text: '以后这机箱里，就住着一位有“铅笔脊梁”的显卡战士了！', next: 'z' },
        { tag: 'z', name: '旁白', text: '你看着那支支撑着沉重显卡的铅笔，觉得有点滑稽，又有点自豪。' }
      ]),
      U('living', '接上各种供电线，连接显示器、键盘、鼠标、音箱', '方方深吸一口气。', [
        ['旁白', '他按下了机箱上那个小小的电源按钮。'],
        ['旁白', '一瞬间，机箱内的 RGB 风扇亮起柔和的蓝光，显卡上的信仰灯也幽幽亮起，硬盘指示灯快速闪烁。'],
        ['旁白', '显示器“嗡”一声跳出品牌 Logo，然后……陷入一片黑屏，只有左上角一个光标在闪。'],
        ['方方', '（欢呼）自检过了！没问题！'],
        ['方方', '接下来，装系统！'],
        ['旁白', '你们之前已经在他的指导下，用小方的手机和读卡器，下载好了方岛主流个人电脑操作系统“NexusOS”的镜像文件，并制作好了启动 U 盘。'],
        { name: '旁白', text: '插入 U 盘，重启，选择 U 盘启动。', opts: [
          { t: '盯着屏幕，不敢眨眼', go: 'a' },
          { t: '伸手去摸机箱，感受震动', go: 'b' },
          { t: '回头看方方', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '屏幕上出现了简洁的、深蓝色星空背景的 NexusOS 安装界面。', next: 'z' },
        { tag: 'b', name: '旁白', text: '机箱微微发暖。它在活着。', next: 'z' },
        { tag: 'c', name: '方方', text: '（也盯着屏幕）看好了，这才刚开始。', next: 'z' },
        { tag: 'z', name: '旁白', text: '“欢迎来到 NexusOS 宇宙”，一行优雅的字样浮现。' }
      ]),
      U('living', '在方方的指点下，一步步装系统', '接下来的步骤相对简单。', [
        ['旁白', '你选择了语言、时区。'],
        ['方方', '硬盘分区？就一个 C 盘，简单粗暴！'],
        ['旁白', '然后点击了“开始安装”。'],
        ['旁白', '进度条缓慢而坚定地向前爬行。屏幕下方滚动着一些介绍文字。'],
        ['旁白', '“正在解压系统核心……”“部署虚拟方舟框架……”“优化硬件驱动匹配……”'],
        ['小方', '（看得津津有味，虽然大部分看不懂）', 'say'],
        { name: '旁白', text: '安装过程大概持续了二十多分钟，期间自动重启了几次。', opts: [
          { t: '趁这时间去倒两杯水', go: 'a' },
          { t: '一直盯着进度条', go: 'b' },
          { t: '问方方：虚拟方舟是什么？', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（接过水）谢了。快好了。', next: 'z' },
        { tag: 'b', name: '方方', text: '（打哈欠）别盯了，它自己会走。', next: 'z' },
        { tag: 'c', name: '方方', text: '（想了想）大概就是……系统里再套一个小系统。别问我原理。', next: 'z' },
        { tag: 'z', name: '旁白', text: '当最终进入清新简洁的 NexusOS 桌面时，你激动得差点跳起来。' }
      ]),
      U('living', '创建账号、设置密码、连接家里的 Wi-Fi', '桌面干净得发亮。', [
        ['旁白', '你按照指引，创建了用户账号——名字很朴素地用了自己名字的拼音。'],
        ['方方', '（凑过来，熟练地打开系统自带的“方舟软件中心”）来，装软件。'],
        ['方方', '网页浏览器、通讯工具、压缩软件……'],
        ['方方', '以及最重要的——Python 编程环境。'],
        ['旁白', '他点开安装包，一路“下一步”。'],
        ['方方', '注意这个，要把“Add Python to PATH”勾上，不然以后麻烦……好了，完成！'],
        { name: '旁白', text: '他操作如飞。', opts: [
          { t: '“PATH 是什么？”', go: 'a' },
          { t: '认真看着他点每一步', go: 'b' },
          { t: '手已经放在键盘上了', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '就是……让电脑知道去哪儿找它。先记住要勾。', next: 'z' },
        { tag: 'b', name: '旁白', text: '每一步你都记住了。顺序是：下一步、下一步、勾选、完成。', next: 'z' },
        { tag: 'c', name: '方方', text: '（笑）别急。现在，见证奇迹！', next: 'z' },
        { tag: 'z', name: '旁白', text: '他打开开始菜单，找到“终端”，点击。' }
      ]),
      U('living', '黑色的窗口弹出来，光标在闪', '方方敲下几个字母，然后郑重地看向你。', [
        ['方方', '来，输入你的第一行代码，有历史意义的！'],
        ['旁白', '你深吸一口气，回忆着书上的样子。'],
        ['小方', '（小心翼翼地、一个字母一个字母地敲下）', 'say'],
        ['旁白', '然后，按下回车。'],
        ['旁白', '黑色的窗口里，光标跳转到下一行，清晰地显示出了那句话：'],
        ['旁白', 'Hello World！'],
        { name: '旁白', text: '没有错误提示，没有乱码，就这么简单直接地呈现了出来。', opts: [
          { t: '“成功了！”', go: 'a' },
          { t: '又敲了一遍', go: 'b' },
          { t: '回头跟方方击掌', go: 'c' }
        ] },
        { tag: 'a', name: '小方', text: '成功了！虽然你刚刚叽里咕噜的，我看不懂！但是过程我不管，结果是好的！！！谢谢兄弟！！！', next: 'z' },
        { tag: 'b', name: '旁白', text: '第二遍还是一个 Hello World。你笑得停不下来。', next: 'z' },
        { tag: 'c', name: '方方', text: '（也击掌）恭喜你，兄弟，你的数字世界，正式启航了！', next: 'z' },
        { tag: 'z', name: '旁白', text: '一种奇妙的成就感油然而生。这比看书上的例子，比想象中，都要真实和激动人心。' }
      ]),
      U('hometable', '晚饭时，你两眼放光地讲述装机的“惊险”历程', '爸爸妈妈都笑了起来。', [
        ['小方', '（语无伦次）撞机箱、铅笔支架、第一次打印成功……'],
        ['方琪', '（听不懂，但跟着笑）哥哥被机箱咬了！'],
        ['爸爸', '（点头）自己动手，丰衣足食。遇到问题想办法解决，很好。'],
        ['爸爸', '电脑是工具，用好它。别忘了咱们的约定。'],
        ['小方', '（用力点头）嗯！我知道！谢谢爸妈！'],
        ['旁白', '你扒饭的速度都比平时快，心思早就飞回了房间。'],
        { name: '旁白', text: '方方功成身退，揣着承诺的“海洋之星”和饭团（延期兑现）回家。', opts: [
          { t: '送到门口', go: 'a' },
          { t: '喊：明天就请你！', go: 'b' },
          { t: '已经往房间走了', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（在门外）别忘了啊！', next: 'z' },
        { tag: 'b', name: '方方', text: '（头也不回）记着呢！', next: 'z' },
        { tag: 'c', name: '方方', text: '（自己下楼）行了行了，你去玩你的新电脑吧。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你坐在全新的电脑前，屏幕的光映在脸上。' }
      ]),
      U('roompc', '打开编程教材，又打开刚装好的代码编辑器', '一个一个把书上的例子敲进去，运行。', [
        ['旁白', '看着结果在终端里蹦出来，你忍不住笑出声。'],
        ['旁白', '窗外，方岛的夜晚安宁。'],
        ['旁白', '而在你的房间里，一台由“大脑”、“心脏”、“铅笔脊梁”和无数螺丝、硅脂组合而成的机器，正安静地运转着。'],
        ['小方', '（心想）它不仅仅是一堆硬件和系统。', 'thought'],
        ['小方', '（心想）它是一扇门。我自己推开的。', 'thought'],
        { name: '旁白', text: '你敲下最后一个例子。', opts: [
          { t: '再敲一遍 Hello World', go: 'a' },
          { t: '试着自己改一个数', go: 'b' },
          { t: '把书合上，靠回椅背', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: 'Hello World！它还是那么直接。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你把 10 改成 100，屏幕上跑出一百行。你笑得像个傻子。', next: 'z' },
        { tag: 'c', name: '旁白', text: '屏幕的光在墙上晃。门后那片数字宇宙，正等着你。', next: 'z' },
        { tag: 'z', name: '旁白', text: '而今晚，这个故事的开头，是那一句简单而明亮的：Hello World！' }
      ])
    ],
    end: [['方方', '恭喜你，兄弟，你的数字世界，正式启航了！'], ['小方', 'Hello World！', 'thought']]
  });

  ch({ t: '方琪的超级星期六', sub: '会变色的水宝宝 · 彩虹漩涡 · 社区秘密地图', time: [8, 0], wx: 'sunny', start: 'roombed', reward: 120,
    introText: '星期六早晨，阳光先落在书桌角上，再爬到床沿',
    intro: [['旁白', '方岛的星期六早晨，是从窗户缝隙里漏进来的、带着海盐清甜气息的阳光开始的。'], ['旁白', '那阳光懒洋洋、金灿灿的，先在书桌角上铺一小块亮斑，然后慢吞吞地、一寸一寸地往床沿上爬。'], ['旁白', '最后终于暖烘烘地、有点调皮地落在方琪的眼皮上。']],
    steps: [
      U('roombed', '被下铺“腾”的一声坐起来吵醒', '头顶几撮睡翘了的小毛毛在晨光里支棱着。', [
        ['旁白', '方琪在睡梦里挠了挠脸，翻了个身，把脸埋进印着星星月亮图案的枕头里。'],
        ['旁白', '但脑子里有个小闹钟“叮”地响了——今天是星期六！而且，是和小雅约好了的超级星期六！'],
        ['方琪', '（“啪嗒啪嗒”跑到窗边，“唰”地拉开窗帘）'],
        ['旁白', '窗外，方岛的星期六正徐徐展开。天空是洗过一样的湛蓝，飘着几朵胖乎乎、懒洋洋的白云。'],
        ['小方', '（在上铺眯着眼）几点了……', 'say'],
        ['方琪', '（大声）哥哥起床！今天我要和小雅一起玩！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把被子拉过头顶', go: 'a' },
          { t: '翻个身，趴在床沿看她', go: 'b' },
          { t: '问：几点约的？', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '（拽你的被角）不许睡！妈妈说早饭好了！', next: 'z' },
        { tag: 'b', name: '方琪', text: '（在衣柜前翻）我穿那条鹅黄色的！有蝴蝶的那条！', next: 'z' },
        { tag: 'c', name: '方琪', text: '九点！她妈妈送她过来！', next: 'z' },
        { tag: 'z', name: '旁白', text: '楼下传来妈妈的声音：“琪琪，起床了吗？准备吃早饭咯！”' }
      ]),
      U('hometable', '下楼吃早饭，听方琪讲“水宝宝”', '爸爸已经坐在餐桌边看早间新闻。', [
        ['爸爸', '（从新闻上抬起头，笑）早上好，我的小旋风。'],
        ['方琪', '（一口气）爸爸早！哥哥早！妈妈早！姐姐早！'],
        ['旁白', '早餐是妈妈做的蔬菜蛋饼和热牛奶，空气里都是香喷喷的味道。'],
        ['妈妈', '（把她的牛奶杯往前推了推）慢点吃，小心噎着。和小雅约的几点？'],
        ['方琪', '（塞了满嘴蛋饼）九点！我们去社区游乐场，然后去她家看她的新“水宝宝”孵化屋！'],
        ['小方', '（终于抬起眼皮）水宝宝？是那种泡在水里会长大的彩色小珠子？那不是我们小时候玩的吗？'],
        { name: '旁白', text: '方琪咽下食物，认真纠正。', opts: [
          { t: '坐直，认真听', go: 'a' },
          { t: '先把自己的粥喝完', go: 'b' },
          { t: '笑：我们小时候？你才七岁', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '才不是那种简单的！是小雅舅舅从生物材料实验室带回来的新版本！', next: 'z' },
        { tag: 'b', name: '方琪', text: '（等你抬头）哥哥你听我说嘛！', next: 'z' },
        { tag: 'c', name: '方琪', text: '（想了想）反正比你小时候的那个厉害！', next: 'z' },
        { tag: 'z', name: '方琪', text: '用可降解的海藻胶和营养素做的，泡在特制溶液里，不仅能变大，还能根据温度变颜色！里面真的有活的、特别小的共生藻类！' }
      ]),
      U('hometable', '“显微镜下能看到它们动”', '方琪眼睛亮晶晶的。', [
        ['方琪', '孵出来的“宝宝”可以放在小生态瓶里养一阵子呢！'],
        ['小方', '（点头）听着挺酷。', 'say'],
        ['爸爸', '（叮嘱）注意安全，听小雅妈妈的话。别玩得太疯，记得多喝水。'],
        ['方琪', '知道啦！'],
        ['妈妈', '（收拾碗筷）小方，你今天跟着一起去吧。两个小姑娘在游乐场，总得有个大的看着。'],
        ['小方', '（愣了一下）我？'],
        { name: '旁白', text: '妈妈把抹布搭在肩上，看着你。', opts: [
          { t: '“行，我去。”', go: 'a' },
          { t: '“她们玩她们的，我跟着干嘛……”', go: 'b' },
          { t: '看方琪期待的眼神', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '乖。中午在人家家里吃饭，别空着手去。', next: 'z' },
        { tag: 'b', name: '妈妈', text: '（不容置疑）跟着。', next: 'z' },
        { tag: 'c', name: '方琪', text: '（拼命点头）哥哥一起去！哥哥一起去！', next: 'z' },
        { tag: 'z', name: '旁白', text: '八点五十分，方琪已经背好了她的小挎包。' }
      ]),
      U('hall', '陪方琪在大门口等小雅', '她像只守在大门口的小狗，不停地透过门上的玻璃朝外张望。', [
        ['方琪', '妈妈，小雅来了吗？'],
        ['妈妈', '（在客厅）还没到时间呢，琪琪。'],
        ['方琪', '妈妈，你说小雅会穿那件有星星的裙子吗？'],
        ['妈妈', '也许吧。'],
        ['方琪', '（按了一下领口的蝴蝶，七彩光闪烁）妈妈，我的蝴蝶亮不亮？'],
        ['妈妈', '（走过来，整理了一下有点歪的蝴蝶领结）亮，非常亮。我们琪琪今天真漂亮。'],
        { name: '旁白', text: '八点五十八分——', opts: [
          { t: '陪她一起朝外看', go: 'a' },
          { t: '看一眼时间', go: 'b' },
          { t: '逗她：会不会不来了？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '一辆浅蓝色的家庭小车悄无声息地滑到门口停下。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（急）还有两分钟！还有两分钟！', next: 'z' },
        { tag: 'c', name: '方琪', text: '（立刻）不会的！小雅说话算数！', next: 'z' },
        { tag: 'z', name: '旁白', text: '车门打开。' }
      ]),
      U('hall', '小雅跳下车，怀里小心抱着一个透明小盒子', '淡蓝色星空图案的连衣裙，草莓发卡。', [
        ['方琪', '（欢呼）小雅！'],
        ['旁白', '她拉开门就冲了出去。'],
        ['小雅', '（也笑起来）琪琪！'],
        ['旁白', '两个小女孩在门口的花坛边汇合，立刻叽叽喳喳地说起话来。'],
        ['旁白', '小雅妈妈下了车，正和走出来的妈妈打招呼。'],
        ['小雅妈妈', '打扰了，周姐。'],
        ['妈妈', '哪儿的话，李姐，今天麻烦你了。琪琪，要有礼貌哦！'],
        { name: '旁白', text: '方琪头也不回地喊。', opts: [
          { t: '替她补一句“阿姨好”', go: 'a' },
          { t: '跟小雅妈妈点头问好', go: 'b' },
          { t: '笑着看她们俩', go: 'c' }
        ] },
        { tag: 'a', name: '小雅妈妈', text: '（笑）真乖。', next: 'z' },
        { tag: 'b', name: '小雅妈妈', text: '小方也一起去呀？那更放心了。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（小声）你别光站着笑。', next: 'z' },
        { tag: 'z', name: '旁白', text: '“妈妈再见！”“周姐再见，晚上吃完饭我送她回来。”' }
      ]),
      G('community', '跟着两个小姑娘去社区中心游乐场', '她们手拉着手，像两只快乐的小鸟。'),
      U('community', '社区游乐场——孩子们的快乐星球', '色彩鲜艳的悬浮爬架、会自动变幻坡道的滑梯。', [
        ['旁白', '还有能够模拟不同星球重力的弹跳床，沙坑里那些能搭建出简单发光结构的智能沙模。'],
        ['旁白', '到处都是奔跑、欢笑的孩子和坐在旁边长椅上聊天、看顾的家长们。'],
        ['方琪', '（拉着小雅）先玩彩虹漩涡！'],
        ['小雅', '（抱着盒子）盒子怎么办？'],
        ['方琪', '（立刻回头）哥哥帮我们拿着！'],
        ['旁白', '两个小姑娘同时看向你。'],
        { name: '旁白', text: '你——', opts: [
          { t: '接过盒子，找张长椅坐下', go: 'a' },
          { t: '“你们自己抱着，我在这儿看着。”', go: 'b' },
          { t: '把盒子举起来看了看', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '（欢呼）哥哥最好！', next: 'z' },
        { tag: 'b', name: '小雅', text: '（有点为难）可是滑滑梯不方便……', next: 'z' },
        { tag: 'c', name: '小雅', text: '（紧张）轻一点！里面是活的！', next: 'z' },
        { tag: 'z', name: '旁白', text: '“彩虹漩涡”滑梯入口像个张开的彩虹贝壳，里面盘旋而下。' }
      ]),
      U('community', '两个小姑娘尖叫着滑下来，又咯咯笑着从底部爬出来', '滑下去时会响起一阵短促欢快的音乐。', [
        ['旁白', '玩了三四次滑梯，她们又去占领了弹跳床的一角。'],
        ['旁白', '在模拟月球重力的模式下，她们可以跳得老高，感觉轻飘飘的，仿佛真的在月球上漫步。'],
        ['小雅', '（草莓发卡差点飞出去，赶紧捂住）'],
        ['旁白', '方琪裙子上的发光蝴蝶随着跳跃忽明忽暗，像一只真正在飞舞的光蝶。'],
        ['旁白', '你坐在长椅上，抱着那个透明盒子。盒子底部的小屏幕亮着：温度 24.2℃，湿度 68%，孵化剩余 2 小时 15 分。'],
        ['小方', '（心想）还活着。', 'thought'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把盒子放在腿上，别晃', go: 'a' },
          { t: '喊她们下来喝水', go: 'b' },
          { t: '凑近盒盖看里面的珠子', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '盒子很轻，但你能感觉到一点极细微的、来自里面的凉。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（在弹跳床上）再跳一次！', next: 'z' },
        { tag: 'c', name: '旁白', text: '几十颗黄豆大小、颜色各异的半透明珠子，像宝石糖，但又更加水润柔软。', next: 'z' },
        { tag: 'z', name: '旁白', text: '跳累了，她们跑到旁边的休息区，坐在蘑菇形的卡通座椅上喝水。' }
      ]),
      U('community', '小雅献宝似的举起那个透明盒子', '“看，我的水宝宝！”', [
        ['方琪', '（凑过去）哇！好漂亮！'],
        ['方琪', '它们真的会动吗？我是说里面小小的……'],
        ['小雅', '（很权威）我舅舅说，用他给我的那个便携显微镜看，能看到里面有小东西在慢慢游，特别特别小，像会动的小灰尘。'],
        ['小雅', '等它们“孵”出来，其实不是真的破壳啦，是外面的胶质会溶解。'],
        ['小雅', '里面的小藻会和营养液混合，变成一个个有颜色的小水球，可以在生态瓶里活一个星期呢！'],
        ['小雅', '每个颜色的“宝宝”喜欢的温度和光都不一样，我们要好好照顾它们。'],
        { name: '旁白', text: '方琪用力点头。', opts: [
          { t: '问：那我们能做什么？', go: 'a' },
          { t: '把盒子还给小雅', go: 'b' },
          { t: '提议：去树荫下等', go: 'c' }
        ] },
        { tag: 'a', name: '小雅', text: '（从包里拿出笔记本）我带了观察日记本。我们去树荫下等吧。', next: 'z' },
        { tag: 'b', name: '小雅', text: '（小心接过）谢谢哥哥。', next: 'z' },
        { tag: 'c', name: '方琪', text: '（立刻）对对对！太阳晒着它们会热！', next: 'z' },
        { tag: 'z', name: '旁白', text: '两个小女孩转移到一棵大榕树下，找了块干净的石头坐下。' }
      ]),
      U('community', '大榕树下，孵化盒放在两人中间', '像守护一个共同的宝藏。', [
        ['旁白', '小雅从自己的小包里拿出一个封面画着海洋生物的笔记本和两支彩笔。'],
        ['旁白', '她们一边看着倒计时一点点减少，一边在观察日记本上画下盒子的样子，涂上“水宝宝”的颜色，还写下了时间和天气。'],
        ['方琪', '你说，粉色的会先出来吗？？！'],
        ['小雅', '我觉得蓝色可能会，我舅舅说蓝色的藻类喜欢现在的温度。'],
        ['方琪', '绿色的像小叶子！'],
        ['小雅', '黄色的像太阳！！'],
        ['旁白', '她们头碰头，小声讨论着，时而看看盒子，时而在本子上写写画画。'],
        { name: '旁白', text: '你坐在旁边，看着倒计时：00:02:41。', opts: [
          { t: '也跟着一起等', go: 'a' },
          { t: '去旁边买三瓶水', go: 'b' },
          { t: '问：你们给它起名字了吗？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '周围游乐场的喧闹仿佛成了模糊的背景音。时间在专注的期待中，似乎也变慢了。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（头也不抬）谢谢哥哥！', next: 'z' },
        { tag: 'c', name: '小雅', text: '（认真）还没。等孵出来再起。', next: 'z' },
        { tag: 'z', name: '旁白', text: '倒计时跳到 00:00:00 时，盒子发出“嘀”一声轻响，电子屏闪烁了几下。' }
      ]),
      U('community', '两个人屏住呼吸，紧紧盯着盒子', '那些彩色“珠子”外层的胶质开始缓慢溶解、变薄。', [
        ['旁白', '像是融化在浅蓝色的基质里。颜色并没有消失，而是晕染开来，与基质混合。'],
        ['旁白', '渐渐地，每个“珠子”原来所在的位置，留下了一个个颜色更淡、但边界柔和、微微颤动的“小水泡”。'],
        ['旁白', '大约有手的四分之一大小，里面似乎有极其微小的颗粒在悬浮、缓慢移动。'],
        ['方琪', '（小声欢呼）出来了！出来了！'],
        ['小雅', '（看得入迷）真的……像一个个彩色的小世界。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '凑近看', go: 'a' },
          { t: '提醒她们别晃盒子', go: 'b' },
          { t: '把这一幕记在心里', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '哥哥你看！这个粉的在动！', next: 'z' },
        { tag: 'b', name: '小雅', text: '（立刻把手按住盒边）对，别晃。', next: 'z' },
        { tag: 'c', name: '旁白', text: '榕树的叶子在头顶晃，光斑落在盒盖上。', next: 'z' },
        { tag: 'z', name: '旁白', text: '小雅用盒子里配的一根小滴管，小心翼翼地吸起一点带着淡粉色的基质。' }
      ]),
      U('community', '便携显微镜的目镜后面，是另一个世界', '淡粉色的液体里，悬浮着无数极其微小的半透明颗粒。', [
        ['小雅', '（调整目镜，招呼）快看！'],
        ['旁白', '方琪凑过去，一只眼睛闭上，另一只眼睛对准目镜。'],
        ['旁白', '起初是一片模糊的色块，调整焦距后，视野清晰起来。'],
        ['旁白', '有些是圆形，有些是长条形，有些在缓缓旋转，有些在轻微地、懒洋洋地“游动”。'],
        ['方琪', '（抬起头，眼睛睁得圆圆的）它们在动……真的在动！好神奇啊！'],
        ['小雅', '（与有荣焉）我舅舅说，它们虽然很小很小，但也是生命的一种形式。'],
        ['小雅', '是和我们生活在同一个世界，但用不同方式感受世界的邻居。'],
        { name: '旁白', text: '方琪把位置让给你。', opts: [
          { t: '也凑过去看一眼', go: 'a' },
          { t: '说：我不用看，你们看', go: 'b' },
          { t: '“邻居”这个词让你愣了一下', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '目镜里的世界在缓缓转动。你看了一会儿，忽然觉得那里面很安静。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（拉你）哥哥你也要看！', next: 'z' },
        { tag: 'c', name: '旁白', text: '邻居。你在心里把这两个字念了一遍。', next: 'z' },
        { tag: 'z', name: '小雅', text: '（打开说明）接下来要把它们分开，装进生态瓶。' }
      ]),
      W('community', '帮两个小姑娘把“小水泡”分装进生态观察瓶', '按 E 小心地一支一支来。', 6, '分装生态瓶', '淡粉色的和蓝色的放在稍微阴凉一点的瓶座，黄色和绿色的则放在有柔和光照的地方。'),
      U('community', '每个小瓶子都贴上彩色标签，写上名字', '“粉云朵朵”、“蓝海精灵”、“小太阳”、“绿叶宝宝”。', [
        ['方琪', '（一笔一划地写）蓝、海、精、灵。'],
        ['小雅', '（在旁边）写得真好看。'],
        ['旁白', '两个平时活泼好动的小女孩，此刻却异常专注，小手稳稳地操作着滴管，像最认真的小科学家。'],
        ['旁白', '当所有“水宝宝”都安然入住新家，在小小的生态瓶里缓缓悬浮、散发着柔和色泽时，她们都松了一口气。'],
        ['方琪', '（看着一排小瓶子）它们会好好的，对吧？'],
        ['小雅', '只要我们按时给它们加一点点营养，保持合适的光和温度，它们能活好几天呢。'],
        { name: '旁白', text: '小雅把其中一个递给方琪。', opts: [
          { t: '替她接过来，端平', go: 'a' },
          { t: '问：那我们下周还来？', go: 'b' },
          { t: '看标签上的“蓝海精灵”', go: 'c' }
        ] },
        { tag: 'a', name: '小雅', text: '这个“蓝海精灵”分给琪琪。', next: 'z' },
        { tag: 'b', name: '小雅', text: '下个星期六，我们再看它们变成什么样了！', next: 'z' },
        { tag: 'c', name: '方琪', text: '（双手捧着）我会照顾好它的。', next: 'z' },
        { tag: 'z', name: '旁白', text: '不知不觉，已近中午。小雅妈妈来找她们吃饭。' }
      ]),
      U('community', '下午——绘制“社区秘密地图”', '小雅拿出素描本和彩笔，方琪贡献了她的方向感（自认为）。', [
        ['旁白', '她们手拉手，以家为中心，开始探索那些平时匆匆路过、却从未仔细看过的角落。'],
        ['旁白', '围墙边一丛会傍晚自动发出幽蓝光芒的“夜光鼠尾草”。'],
        ['旁白', '便利店老板养在窗台上、会跟着音乐摇摆的机械盆栽。'],
        ['旁白', '健身广场后面一个废弃的、但攀爬架特别有挑战性的小游乐场。'],
        ['旁白', '还有一条开满不知名小野花、蝴蝶特别多的安静小巷。'],
        ['方琪', '（郑重）这里叫“蝴蝶通道”！'],
        { name: '旁白', text: '她们每发现一个“秘密地点”，就在素描本上画下简单的标记。', opts: [
          { t: '帮她们望风，别跑太远', go: 'a' },
          { t: '提议给每个地点打个分', go: 'b' },
          { t: '指着那丛鼠尾草', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '夕阳把她们的影子拉得长长的时候，“秘密地图”已经画满了大半本。', next: 'z' },
        { tag: 'b', name: '小雅', text: '（眼睛一亮）夜光草丛：隐秘度五星，美丽度四星，适合晚上来探险！', next: 'z' },
        { tag: 'c', name: '方琪', text: '（凑过去闻）现在没有味道，晚上才会发光。', next: 'z' },
        { tag: 'z', name: '旁白', text: '腿有点酸，嗓子因为不停说话和欢笑有点干，但心里是满满当当的、晒过太阳般的温暖。' }
      ]),
      G('homefront', '傍晚，小雅妈妈开车送方琪回家', '两个女孩在门口依依不舍地告别。'),
      U('hometable', '晚饭时，方琪还在兴奋地说着今天的冒险', '爸爸妈妈微笑着听着，偶尔问一两个问题。', [
        ['方琪', '（手舞足蹈）会变色的神奇水宝宝！显微镜下的微小世界！还有我们画的秘密地图！'],
        ['妈妈', '（接过她的小挎包）玩得开心吗？'],
        ['方琪', '超级——开心！'],
        ['小方', '（从房间里出来，饶有兴致地听着）'],
        ['爸爸', '（问）那水宝宝现在在哪儿？'],
        ['方琪', '（指楼上）在我床头柜上！“蓝海精灵”！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '补充一句：她在游乐场滑了十几次', go: 'a' },
          { t: '把今天拍的盒子照片给爸妈看', go: 'b' },
          { t: '什么也不说，听她讲', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '（纠正）是十三次！', next: 'z' },
        { tag: 'b', name: '爸爸', text: '（凑近看）这个屏幕上是温度？做得挺细。', next: 'z' },
        { tag: 'c', name: '旁白', text: '她讲得很起劲，连汤都忘了喝。', next: 'z' },
        { tag: 'z', name: '旁白', text: '窗外，方岛的夜晚安宁降临，万家灯火渐次亮起。' }
      ]),
      U('roombed', '睡前，你路过下铺', '方琪已经洗过澡，换上了柔软的睡衣。', [
        ['旁白', '她躺在自己的小床上，身体是疲惫的，但精神却有一种充实的宁静。'],
        ['旁白', '床头柜上，那个装着“蓝海精灵”的迷你生态瓶在夜灯下泛着微光。'],
        ['旁白', '里面那个小小的、宁静的世界，正按照自己的节奏，缓慢地呼吸着。'],
        ['方琪', '（含糊）哥哥……下周六……还去吗……'],
        ['小方', '（轻声）去。', 'say'],
        ['旁白', '她满足地叹了口气，闭上眼睛，嘴角还带着笑意。'],
        { name: '旁白', text: '你替她把被子往上拉了拉。', opts: [
          { t: '看了看那个生态瓶', go: 'a' },
          { t: '关掉夜灯，只留一盏小灯', go: 'b' },
          { t: '回到上铺，躺下', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '淡蓝色的液体里，有极小的东西在缓慢移动。', next: 'z' },
        { tag: 'b', name: '旁白', text: '光落在墙上，是一小片温柔的蓝。', next: 'z' },
        { tag: 'c', name: '旁白', text: '上铺的床单还是那条洗得发白的旧床单。', next: 'z' },
        { tag: 'z', name: '旁白', text: '这只是一个普通的星期六。但就是这样的日子，像一颗颗被小心收藏起来的、发着柔光的彩色玻璃珠。' }
      ])
    ],
    end: [['方琪', '哥哥，下周六我们还去！'], ['小方', '好。', 'say']]
  });

  ch({ t: '云端漫步', sub: '方岛之眼 · 315 米 · VIP 通道', time: [10, 20], wx: 'sunny', start: 'roompc', reward: 140,
    introText: '“列表”和“字典”的区别，让小方的眉头皱得能夹住铅笔',
    intro: [['旁白', '周六的早晨，阳光正好。屏幕上几行简单的代码运行后，蹦出来的却不是想要的结果。'], ['小方', '（叹气）数字世界的大门是推开了，可里面的路好像有点绕。', 'thought'], ['旁白', '就在这时，门铃像被谁用拳头砸一样“叮咚叮咚”狂响起来。']],
    steps: [
      U('roompc', '门铃狂响，手机也疯了似的震动', '屏幕上跳着“宇宙无敌霹雳炸裂比欧巴还帅的超级大帅哥”。', [
        ['小方', '（吓了一跳，差点从椅子上弹起来）来了来了！', 'say'],
        ['旁白', '门刚开一条缝，方方就像颗炮弹一样挤了进来，眼睛亮得吓人。'],
        ['方方', '小方！快快快！别弄你那些蝌蚪文了！有大好事！天大的好事！'],
        ['旁白', '他一把抓住你的手，力气大得差点把你拽个趔趄。'],
        ['小方', '（被晃得头晕）怎么了？慢慢说。'],
        { name: '旁白', text: '方方语速快得像空铁报站。', cb: placeNpc('fangfang', -558, 991, 0.4) },
        { name: '旁白', text: '你要——', opts: [
          { t: '先把拖鞋递给他', go: 'a' },
          { t: '站定了听', go: 'b' },
          { t: '回头看一眼电脑屏幕', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（一边换鞋一边说）我姐！还有你姐！', next: 'z' },
        { tag: 'b', name: '方方', text: '玲阅姐和方佳姐，她们大学不是有什么活动吗——', next: 'z' },
        { tag: 'c', name: '方方', text: '（把你的头扳回来）看我看我！', next: 'z' },
        { tag: 'z', name: '方方', text: '发了两张“方岛之眼”观光层的 VIP 双人券！不用排队，有专属通道，还能去一般游客去不了的观景角！' }
      ]),
      U('hall', '“多出来这张，玲阅姐就给我了”', '方方模仿着玲阅姐姐温柔中带着点调侃的语气。', [
        ['方方', '“带你那傻兄弟一起去开开眼”！'],
        ['旁白', '他用力拍你的肩膀，又指了指手机上的时间。'],
        ['方方', '兄弟！就今天！票是今天的！过期作废！赶紧的，换衣服，出发！'],
        ['旁白', '方岛之眼。那栋刺破天际、高达三百一十八米的银色螺旋巨塔。'],
        ['旁白', '你每天上学放学都能远远望见，在阳光下或夜色中闪烁着冷峻而迷人的光泽。'],
        ['小方', '（心想）近距离看？还要上去？光是想想，脚底就有点发飘。', 'thought'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“等我拿外套！”', go: 'a' },
          { t: '先问：票多少钱一张？', go: 'b' },
          { t: '把那张券拿过来看看', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（在门口蹦）快快快！', next: 'z' },
        { tag: 'b', name: '方方', text: '不知道！反正是白来的！', next: 'z' },
        { tag: 'c', name: '旁白', text: '淡金色的卡面，印着方岛之眼的简约线条，摸上去有细腻的凸起质感。', next: 'z' },
        { tag: 'z', name: '旁白', text: '妈妈从厨房探出头，听方方机关枪似的解释了一遍。' }
      ]),
      U('living', '妈妈叮嘱了几句，又塞给你一点钱', '“中午你们自己解决。”', [
        ['妈妈', '注意安全啊，在那么高的地方别乱跑，听工作人员的话。'],
        ['妈妈', '钱带够没？'],
        ['方方', '带够了！谢谢阿姨！'],
        ['旁白', '他嘴甜地应道，拉着换好衣服、还处于轻微懵圈状态的你就往外冲。'],
        ['妈妈', '（在身后）小方！外套！'],
        ['小方', '（回头）拿了！', 'say'],
        { name: '旁白', text: '你们一路小跑到空铁站。', opts: [
          { t: '边走边系外套扣子', go: 'a' },
          { t: '问方方：你姐她们不去？', go: 'b' },
          { t: '回头看妈妈在门口挥手', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（在前面跑）快点快点！', next: 'z' },
        { tag: 'b', name: '方方', text: '她们说结伴去，用一张刚好！', next: 'z' },
        { tag: 'c', name: '旁白', text: '妈妈还站在门口，手里拿着你没喝完的那杯牛奶。', next: 'z' },
        { tag: 'z', name: '旁白', text: '周末的上午，车站人不少，大多是家庭出游或朋友相约。' }
      ]),
      U('coralPlat', '等车时，你看着线路图上“方岛之眼站”的标识', '忽然想问一件事。', [
        ['小方', '你说，方佳姐和玲阅姐，为什么自己不一起用两张券，非要凑一起用一张，把这张省给我们？'],
        ['旁白', '你想起姐姐那个楼梯下的秘密基地，和玲阅姐姐安静的样子。'],
        ['小方', '总觉得她们不像是会热衷结伴观光的人。'],
        ['方方', '（耸肩）谁知道呢。也许她们嫌两个人用两张浪费？'],
        ['方方', '或者……她们其实有别的安排，只是拿这个当借口把票给我们？'],
        ['方方', '哎呀，管他呢！票到手了就是王道！别想那么多！'],
        { name: '旁白', text: '空铁进站了。', opts: [
          { t: '把这个疑问先放下', go: 'a' },
          { t: '给姐姐发条消息：谢谢票', go: 'b' },
          { t: '又看了一眼那张券', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '今天天气极好，阳光透过透明的管道和车窗，洒满车厢。', next: 'z' },
        { tag: 'b', name: '方佳', text: '（很快回复）玩得开心就好。别贴着玻璃站。', next: 'z' },
        { tag: 'c', name: '方方', text: '（把券收进信封）别弄折了！', next: 'z' },
        { tag: 'z', name: '旁白', text: '越靠近中心区，方岛之眼那巨大的身影就越发具有压迫感。' }
      ]),
      U('eye', '塔底综合大厅：人来人往，热闹非凡', '巨大的电子屏滚动播放着观景层介绍、安全须知和实时天气。', [
        ['旁白', '它不像传统的高塔那样笔直僵硬，而是以一种优雅流畅的螺旋姿态盘旋上升。'],
        ['旁白', '银蓝色的外覆材料在阳光下折射出变幻的光泽，仿佛本身就在缓缓流动、呼吸。'],
        ['方方', '（指着前方）看！我们快到了！'],
        ['旁白', '空铁并入一条通往巨塔基座方向的专用支线。近距离仰望，塔基的规模更是大得惊人。'],
        ['旁白', '普通游客排着长队，等待乘坐高速电梯。空气中弥漫着兴奋的议论声。'],
        ['旁白', '方方拉着你，径直走向一个看起来低调不少、有工作人员值守的侧边通道。'],
        { name: '旁白', text: '他拿出那张淡金色的 VIP 券。', opts: [
          { t: '看工作人员扫描编码', go: 'a' },
          { t: '看旁边那条排队的长龙', go: 'b' },
          { t: '小声说：这有点不好意思', go: 'c' }
        ] },
        { tag: 'a', name: '工作人员', text: '（绿灯亮起，面带微笑）VIP 通道，这边请。', next: 'z' },
        { tag: 'b', name: '旁白', text: '队伍排到了大厅另一头。有人羡慕地看了你们一眼。', next: 'z' },
        { tag: 'c', name: '方方', text: '（也小声）别不好意思。票是正经票。', next: 'z' },
        { tag: 'z', name: '旁白', text: '厚重的、有着精美浮雕的金属门被推开。' }
      ]),
      U('eye', '门后是铺着深色地毯的安静走廊', '灯光柔和。', [
        ['旁白', '走廊尽头，是几部轿厢看起来更大、更稳重的电梯。'],
        ['旁白', '内部装饰是深灰和香槟金的配色，显得高级而安静。'],
        ['方方', '（小声）哇。'],
        ['旁白', '楼层按钮只有寥寥几个。最高处赫然是“观景层 — 315 米”。'],
        ['小方', '（咽了口口水）315。', 'say'],
        ['旁白', '电梯门无声合拢。超重感传来，电梯以令人舒适又高效的速度开始上升。'],
        { name: '旁白', text: '100 米，150 米，200 米……数字不断攀升。', opts: [
          { t: '盯着跳动的数字', go: 'a' },
          { t: '看那面透明的井壁', go: 'b' },
          { t: '咽口水，缓解耳压', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（也盯着）250……260……', next: 'z' },
        { tag: 'b', name: '旁白', text: '起初还能看到快速掠过的、灯火通明的设备层，随着高度增加，外面只剩下高速流动的光影。', next: 'z' },
        { tag: 'c', name: '小方', text: '耳朵有点胀……', next: 'z' },
        { tag: 'z', name: '方方', text: '正常，海拔变化快。', }
      ]),
      U('eye', '“叮”的一声，电梯门向两侧滑开', '一股与地面截然不同的、带着凉意的清新空气扑面而来。', [
        ['旁白', '“哇——！！！”两人不约而同地发出惊叹，被眼前的景象震得一时失语，呆立在电梯口。'],
        ['旁白', '巨大的、完整的环形观景平台。地面是某种超强韧的透明材料，微微泛着蓝光。'],
        ['旁白', '能清晰地看到下方三百多米处，如同玩具模型般的城市街景、火柴盒大小的车辆、以及丝带般的道路和空铁轨道。'],
        ['旁白', '四周则是高达数米、浑然一体的、360 度无死角的巨型曲面玻璃幕墙，一直延伸到头顶。'],
        ['方方', '（声音都轻了）这……整个天空都框进来了。'],
        ['旁白', '阳光毫无遮挡地倾泻而入，将整个空间照得透亮。'],
        { name: '旁白', text: '你小心翼翼地迈出脚步，踩在透明地板上。', opts: [
          { t: '先扶着门框', go: 'a' },
          { t: '深吸一口气，往前走', go: 'b' },
          { t: '低头看脚下', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（已经走出去三步了）喂！别怕！很结实！', next: 'z' },
        { tag: 'b', name: '旁白', text: '最初几步有点发虚，毕竟身体下方是令人晕眩的高度。', next: 'z' },
        { tag: 'c', name: '旁白', text: '车辆在下面慢慢地挪，像一群安静的甲虫。你赶紧抬起头。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你们慢慢挪到玻璃幕墙边，手扶在冰凉的玻璃上。' }
      ]),
      U('eye', '向外望去——整个世界都匍匐在脚下', '东面，是无垠的碧蓝大海。', [
        ['旁白', '阳光在海面上铺出一条碎金闪耀的宽广道路，偶尔有几艘白色的船只，像静止的芝麻点。'],
        ['旁白', '更远处，能看到几个深绿色的、珍珠般散落的小岛轮廓。'],
        ['旁白', '西面，是方岛生机勃勃的全景。整齐的街区、绿色的公园、反射着阳光的玻璃建筑、蜿蜒的空铁网络。'],
        ['方方', '（贴着玻璃）我们家在哪儿？'],
        ['旁白', '你们甚至试图寻找自己家的那片社区，但建筑都变成了统一的浅色小块，难以分辨。'],
        ['旁白', '学校、数码港、医院、中央公园……熟悉的地标都以一种陌生的、上帝般的视角呈现。'],
        { name: '旁白', text: '你要先找哪个？', opts: [
          { t: '找上次看火箭的观景台', go: 'a' },
          { t: '找方岛学院', go: 'b' },
          { t: '找自己家的社区', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（指着一个方向）看那边！是不是我们上次看火箭发射的观景台？', next: 'z' },
        { tag: 'b', name: '小方', text: '（眯起眼）还有那边！方岛学院！', next: 'z' },
        { tag: 'c', name: '旁白', text: '一排排浅色的小块，看起来全都一样。你找了很久，最后放弃了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '那个熟悉的平台轮廓，现在看起来只有手大小。' }
      ]),
      U('eye', '云，仿佛触手可及', '大团大团蓬松洁白的积云在脚下不远处的半空缓缓飘移。', [
        ['旁白', '阳光穿过云隙，在下方城市和海面投下移动的巨大阴影，壮观而梦幻。'],
        ['旁白', '风，在这里变得具体可感。虽然隔着密封的玻璃，但似乎仍能听到高空中特有的、低沉悠长的风声呜咽。'],
        ['小方', '（喃喃）太……太不可思议了……', 'say'],
        ['旁白', '你想起地下那深达两千米的震撼，那是向地心的探索，是力量的震撼。'],
        ['小方', '（心想）而这里，是向天空的延伸，是开阔与自由的震撼。', 'thought'],
        ['方方', '（兴奋地原地转了个圈，张开手）这才叫风景！'],
        { name: '旁白', text: '“课本上说的‘极目远眺’、‘心旷神怡’，就是这种感觉吧！”', opts: [
          { t: '也张开手', go: 'a' },
          { t: '靠着玻璃，什么也不说', go: 'b' },
          { t: '问他：值不值？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '风在玻璃外面走。你的手心里是暖的。', next: 'z' },
        { tag: 'b', name: '旁白', text: '云影从城市上慢慢移过去，一块亮，一块暗。', next: 'z' },
        { tag: 'c', name: '方方', text: '值了！这 VIP 票太值了！', next: 'z' },
        { tag: 'z', name: '旁白', text: '你们在观景平台上慢慢走着，从不同角度俯瞰。' }
      ]),
      U('eye', '透明地板下的世界，让人既害怕又着迷', '方方躺倒在特定设计的、强化过的观景玻璃地板上。', [
        ['旁白', '他看着正下方深渊般的城市，大呼小叫。'],
        ['方方', '（躺在地上）小方！你也躺下试试！'],
        ['小方', '（没敢躺，但也鼓起勇气，坐在地上）……'],
        ['旁白', '你坐着，看了好一会儿。下方的车流在动，人小得看不见。'],
        ['方方', '（躺着张开手脚）我现在是方岛最大的一个人。'],
        ['小方', '（笑）你是方岛最平的一张饼。', 'say'],
        { name: '旁白', text: '你要——', opts: [
          { t: '也躺下去', go: 'a' },
          { t: '继续坐着', go: 'b' },
          { t: '拍一张方方躺着的照片', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你闭上眼，又睁开。三百米下面是城市。心跳很快，但没有害怕。', next: 'z' },
        { tag: 'b', name: '旁白', text: '坐着就已经够了。玻璃很凉，很稳。', next: 'z' },
        { tag: 'c', name: '方方', text: '（立刻摆姿势）拍帅一点！', next: 'z' },
        { tag: 'z', name: '旁白', text: '平台内侧，还有一些互动设施。' }
      ]),
      U('eye', '地面是一张巨大的、实时显示方岛全岛动态信息的发光地图', '轻轻踩上去，相应的区域就会亮起。', [
        ['旁白', '显示该区域的简要信息和实时画面（来自各处监控，非隐私区域）。'],
        ['方方', '（踩来踩去）亮了！这个亮了！'],
        ['旁白', '你们找到了自己家的大概位置，踩了踩。'],
        ['旁白', '果然出现社区中心的俯瞰图。'],
        ['小方', '（看着那张熟悉的街景）原来从上面看是这样。', 'say'],
        ['方方', '（又跳到一个区域）这个是数码港！'],
        { name: '旁白', text: '你要踩哪里？', opts: [
          { t: '踩方岛学院', go: 'a' },
          { t: '踩医疗中心', go: 'b' },
          { t: '踩能源中心', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '屏幕上出现了操场、教学楼，还有那个银白色的半球形穹顶。', next: 'z' },
        { tag: 'b', name: '旁白', text: '浅蓝色的大楼安安静静，门口有三三两两的人。', next: 'z' },
        { tag: 'c', name: '旁白', text: '只有一片白色的建筑群。你知道它下面是什么。', next: 'z' },
        { tag: 'z', name: '旁白', text: '再往里走，是一个“高空邮筒”和一个“云端留声”装置。' }
      ]),
      U('eye', '高空邮筒：特制的、印着方岛之眼全景的电子明信片', '输入亲友的手机号，它就从“方岛之眼云端”发送出去。', [
        ['旁白', '附带此刻的高度和天气信息。'],
        ['方方', '（已经开始输号码了）我发给我爸妈，还有我姐。'],
        ['小方', '（站在旁边）我发给爸、妈、姐姐。'],
        ['旁白', '你一个个输入号码。发送成功的提示音一下一下地响。'],
        ['方方', '（凑过来看）你写了什么？'],
        ['小方', '“我在 315 米。”', 'say'],
        { name: '旁白', text: '方方愣了一下。', opts: [
          { t: '“就这一句？”', go: 'a' },
          { t: '“挺好的。”', go: 'b' },
          { t: '“要不要再加个句号？”', go: 'c' }
        ] },
        { tag: 'a', name: '小方', text: '就这一句。他们一看就知道是我。', next: 'z' },
        { tag: 'b', name: '方方', text: '（点头）确实。', next: 'z' },
        { tag: 'c', name: '小方', text: '（把它加上）', next: 'z' },
        { tag: 'z', name: '旁白', text: '旁边那个小小的隔音玻璃亭，就是“云端留声”。' }
      ]),
      U('eye', '云端留声：对着麦克风说一段话', '可以选择公开（匿名）或私密。', [
        ['旁白', '公开的留言会经过处理，随机在观景平台柔和的背景音乐中，混入一点点模糊的人声痕迹。'],
        ['方方', '（撺掇）去啊！你录一个！'],
        ['旁白', '你憋了半天，脸有点红。'],
        ['小方', '（对着麦克风小声快速）方岛，你好高啊。'],
        ['旁白', '然后逃也似的跑出来。'],
        ['方方', '（哈哈大笑地进去，中气十足地喊）总有一天，我要去比这里更高的地方——！'],
        { name: '旁白', text: '你站在亭子外面，听着自己那句话被混进背景音乐里。', opts: [
          { t: '觉得有点丢人', go: 'a' },
          { t: '又听了一遍', go: 'b' },
          { t: '觉得这句话其实挺好', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（出来）挺好的！很真诚！', next: 'z' },
        { tag: 'b', name: '旁白', text: '混在音乐里，几乎听不出来。但你知道那是你说的。', next: 'z' },
        { tag: 'c', name: '旁白', text: '方岛，你好高啊。确实如此。', next: 'z' },
        { tag: 'z', name: '旁白', text: '玩累了，也看够了，你们在休息区的“云朵”座椅上坐下。' }
      ]),
      U('eye', '云朵座椅柔软舒适，角度正好可以仰望透明的穹顶', '阳光暖洋洋地洒在身上。', [
        ['小方', '你说，建这么高一座塔，除了看风景，还能干什么呢？肯定很贵很麻烦。'],
        ['方方', '（挠头）听说不仅是观光啦。'],
        ['方方', '塔顶那些银白色的环形结构，还有那个尖顶，里面是方岛最高级别的通讯和气象监测中心，还有科学研究站。'],
        ['方方', '好像……也跟空铁的总调度和能源网的监控有点关系。'],
        ['方方', '反正，是个超级厉害的“眼睛”和“大脑”结合体。'],
        ['旁白', '高空的风声仿佛变成了遥远的白噪音，让人昏昏欲睡，又精神亢奋。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '闭一会儿眼', go: 'a' },
          { t: '问：以后能上去工作区吗？', go: 'b' },
          { t: '看穹顶上的云', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '闭眼的时候，还是能感觉到光在眼皮上动。', next: 'z' },
        { tag: 'b', name: '方方', text: '玲阅姐说，有些特殊专业的优秀学生，有机会上去实习或参观。', next: 'z' },
        { tag: 'c', name: '旁白', text: '云从穹顶外面慢慢过去，留下一块移动的暗。', next: 'z' },
        { tag: 'z', name: '旁白', text: '休息够了，你们又去体验了高倍望远镜。' }
      ]),
      U('eye', '高倍望远镜里，海面上的船只清清楚楚', '甚至能看到更远处岛屿上的树木。', [
        ['方方', '（贴着目镜）那艘船上有个人在甲板上！'],
        ['小方', '（在旁边等）让我看看。'],
        ['旁白', '最后，在纪念品商店，你用剩下的零花钱买了一个小小的、透明的冰箱贴。'],
        ['旁白', '里面有一个悬浮的微型“方岛之眼”模型。'],
        ['方方', '（买了一个印着塔顶俯瞰全景的金属书签）'],
        ['小方', '（把冰箱贴举起来对着光）', 'say'],
        { name: '旁白', text: '那小塔在光里轻轻晃。', opts: [
          { t: '小心地收进口袋', go: 'a' },
          { t: '给方方看', go: 'b' },
          { t: '又看了一眼真的塔', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你摸到口袋里的凉意，才觉得刚才那一个多小时是真的。', next: 'z' },
        { tag: 'b', name: '方方', text: '（看）这个做得挺细。', next: 'z' },
        { tag: 'c', name: '旁白', text: '真的塔在玻璃外面，安安静静地立着。', next: 'z' },
        { tag: 'z', name: '旁白', text: '乘坐专用电梯下楼，重新回到热闹的塔底大厅。' }
      ]),
      G('homefront', '回去的空铁上，两人都安静了许多', '兴奋感渐渐沉淀，变成一种充实的、开阔的满足感。'),
      U('homesofa', '推开家门，妈妈正在客厅插花', '“回来啦？上面好玩吗？”', [
        ['小方', '（用力点头）好玩！'],
        ['旁白', '你把外套放到架子上，跑到妈妈身边，开始滔滔不绝。'],
        ['小方', '透明的悬空地板、360 度的无敌视野、脚下的云海和微缩的城市……'],
        ['小方', '还有那个“高空留声”的傻事。'],
        ['妈妈', '（微笑着听，不时问两句）'],
        ['旁白', '最后，你拿出那个冰箱贴，贴在客厅的冰箱上。'],
        { name: '旁白', text: '透明的“小塔”在金属门上微微晃动，折射着厨房窗户透进来的光。', opts: [
          { t: '退后一步看', go: 'a' },
          { t: '把它摆正', go: 'b' },
          { t: '回头看妈妈', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '好看。', next: 'z' },
        { tag: 'b', name: '妈妈', text: '（笑）已经很正了。', next: 'z' },
        { tag: 'c', name: '妈妈', text: '（低头继续插花）今天玩得开心就好。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你看着那个小小的模型，又想起站在三百一十五米高处，那种仿佛拥有全世界，又仿佛自身渺小如尘的复杂感受。' }
      ]),
      U('roompc', '回到房间，书桌上那台电脑静静待命', '屏幕暗着，倒映着窗外的天空。', [
        ['旁白', '代码的世界深不见底，方岛的秘密层层叠叠。'],
        ['旁白', '而眼前的生活，依然有着最平凡的阳光和最踏实的温暖。'],
        ['小方', '（坐下来，打开编辑器）', 'say'],
        ['旁白', '屏幕上，昨天那段没弄明白的代码还在那里。'],
        ['小方', '（心想）列表和字典……再来一遍。', 'thought'],
        { name: '旁白', text: '你把手放在键盘上。', opts: [
          { t: '从头再读一遍书', go: 'a' },
          { t: '先随便改一个地方试试', go: 'b' },
          { t: '把冰箱贴放在显示器旁', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '这次你看得比昨天慢，但看懂的地方比昨天多。', next: 'z' },
        { tag: 'b', name: '旁白', text: '改完运行，报错了。你笑了一下，继续改。', next: 'z' },
        { tag: 'c', name: '旁白', text: '小塔在显示器旁边立着。你敲下一个字母。', next: 'z' },
        { tag: 'z', name: '旁白', text: '这一切，都刚刚好。' }
      ])
    ],
    end: [['方方', '总有一天，我要去比这里更高的地方！'], ['小方', '依然有着最平凡的阳光和最踏实的温暖。', 'thought']]
  });

ch({ t: '显微镜下的秋天', sub: '小学分部负一层 · 生物实验室-3 · 草履虫', time: [10, 40], wx: 'sunny', start: 'school', reward: 140,
    introText: '方岛的秋天，是踩着空铁轨道上第一片泛黄的榕树叶悄悄来的',
    intro: [['旁白', '早晨的风褪去了夏末那点黏糊糊的热气，变得清清爽爽，带着点海盐和不知名花草的干燥香味。'], ['旁白', '小方走在去学校的路上，踩着沙沙响的落叶，盘算着课间能不能用课桌下的电脑和方方再战一局电子魔方。'], ['小方', '昨天输得有点不服气。方方那家伙，从哪儿学来的邪门公式。', 'thought']],
    steps: [
      U('school', '上午第三节课，走廊里的风带着凉意', '路过社区中心小花园时，你看见几个园艺机器人正在修剪过季的花枝。', [
        ['旁白', '机械臂精准地“咔嚓”一下，蔫头耷脑的花朵就掉进收集筐里。'],
        ['小方', '（心想）秋天真是连机器人都忙起来的季节。', 'thought'],
        ['旁白', '教室门推开，生物老师陈老师空着手、笑眯眯地走进来。'],
        ['旁白', '前几周他们一直在用课桌屏幕看会动的三维模型：星星一样的神经细胞、圆滚滚的血红细胞、带鞭毛游得飞快的大肠杆菌。'],
        ['班里同学都有点意外，又有点期待。'],
        ['方方', '（小声）空着手？不做模型了？'],
        { name: '旁白', text: '你——', opts: [
          { t: '坐直，等老师说', go: 'a' },
          { t: '和方方对视一眼', go: 'b' },
          { t: '先把电脑桌面收起来', go: 'c' }
        ] },
        { tag: 'a', name: '陈老师', text: '（推了推眼镜，镜片后的眼睛弯成了月牙）同学们，今天咱们不在这里上课。', next: 'z' },
        { tag: 'b', name: '方方', text: '（挤眉弄眼，偷偷在桌下比了个“耶”）', next: 'z' },
        { tag: 'c', name: '旁白', text: '桌面“咕”地一声降回去，严丝合缝。', next: 'z' },
        { tag: 'z', name: '陈老师', text: '带上你们的观察记录本和笔，排队，跟我走。' }
      ]),
      U('school', '“去一个你们还没去过的地方”', '陈老师卖了个关子，手指轻轻点了点自己的太阳穴。', [
        ['陈老师', '咱们小学分部的——负一层，生物实验室。'],
        ['旁白', '“实验室！”这两个字像火星掉进了干草堆。'],
        ['旁白', '“嗡嗡”的议论声轰然响起，夹杂着兴奋的抽气声和压抑的欢呼。'],
        ['小方', '（心想）实验室！听起来就比教室酷！比三维模型酷一百倍！是真正能动手的地方！', 'thought'],
        ['旁白', '方方也正好转过头，两人对视一眼，都在对方眼里看到了几乎要蹦出来的光。'],
        ['陈老师', '（抬手虚按）安静，安静。实验室有实验室的规矩。一切行动听指挥，尤其要听清楚安全注意事项。'],
        { name: '旁白', text: '队伍出发。', opts: [
          { t: '走在方方旁边', go: 'a' },
          { t: '抱着记录本走在中间', go: 'b' },
          { t: '回头看一眼还留在教室的同学', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（在桌下的事情发生后，还一脸得意）', next: 'z' },
        { tag: 'b', name: '旁白', text: '记录本的封面是硬的，摸着很踏实。', next: 'z' },
        { tag: 'c', name: '旁白', text: '他们趴在窗边看你们，有人还挥了挥手。', next: 'z' },
        { tag: 'z', name: '旁白', text: '大家像一群被放出笼子的小鸟，却又努力保持着纪律。' }
      ]),
      U('school','穿过走廊，来到平时很少使用的、通往楼下的楼梯口', '这里的灯光比楼上略显幽暗，空气里的味道也不同。', [
        ['旁白', '淡淡的、类似消毒水的清冽气味，混合着某种难以形容的、像是崭新塑料和金属的冷淡味道。'],
        ['旁白', '陈老师用识别卡在楼梯口一道不起眼的银色感应区“嘀”地刷了一下。'],
        ['旁白', '栏杆旁一扇平时紧闭的、印着“仅限授权人员”的灰色小门悄然滑开。门后是向下的、铺着防滑垫的楼梯。'],
        ['方方', '（凑到耳边，用气声）哇，像秘密基地的入口。'],
        ['旁白', '走下十几级台阶，来到一扇厚重的、米白色金属门前。'],
        ['旁白', '门上印着“生物实验室-3”，旁边还有一个小小的生物危害标志和“需佩戴防护”的图标。'],
        { name: '旁白', text: '陈老师再次刷卡。', opts: [
          { t: '屏住呼吸', go: 'a' },
          { t: '先看清那个生物危害标志', go: 'b' },
          { t: '看方方', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '伴随着一声低沉的“咔嗒”解锁声和气压平衡的轻微“嘶”声。', next: 'z' },
        { tag: 'b', name: '旁白', text: '三个黑黄相间的扇形，中间一个圆点。你以前只在书上见过。', next: 'z' },
        { tag: 'c', name: '方方', text: '（也有点紧张，咽了口口水）', next: 'z' },
        { tag: 'z', name: '旁白', text: '厚重的金属门向一侧滑开。' }
      ]),
      U('school', '门内，豁然开朗', '实验室比教室大得多，也高得多，明亮而整洁得有些不真实。', [
        ['旁白', '头顶是成排的大型照明板，将整个空间照得如同白昼，却又不刺眼。'],
        ['旁白', '地面是浅灰色的、光洁无缝的特殊材质，走在上面几乎听不到脚步声。'],
        ['旁白', '一排排乳白色的实验桌光滑得能照出模糊的人影。桌子中央，银黑色的供水槽和小型水龙头闪闪发亮。'],
        ['旁白', '而最吸引所有人目光的，是每张桌子正中央那一台台沉稳坐镇的——光学显微镜！'],
        ['旁白', '银灰色的机身，黑色的调焦旋钮，可旋转的物镜转换器上装着不同倍数的镜头。'],
        ['方方', '（声音都轻了）哇……'],
        { name: '旁白', text: '“安静，先找位置，两人一组。”陈老师拍了拍手。', opts: [
          { t: '拉着方方抢占靠里的桌子', go: 'a' },
          { t: '先站在门口看一圈', go: 'b' },
          { t: '问陈老师：能碰吗？', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（眼疾手快）那边！靠里，离窗近！', next: 'z' },
        { tag: 'b', name: '旁白', text: '屋里有二十多台显微镜，灯光下一片冷峻而专业的光泽。', next: 'z' },
        { tag: 'c', name: '陈老师', text: '仪器可以，开关和旋钮等我讲完。瓶瓶罐罐，绝对不行。', next: 'z' },
        { tag: 'z', name: '旁白', text: '“每组使用一台显微镜，共用一套器材。”陈老师的声音在空旷的实验室里产生轻微的回音。' }
      ]),
      U('school', '桌上是塑料托盘，里面的东西排得整整齐齐', '两把不锈钢镊子、几根玻璃滴管、一叠载玻片和盖玻片。', [
        ['旁白', '还有几个只有手一半大小的玻璃滴瓶，装着无色或淡黄色、淡蓝色的液体，瓶身贴着小小的标签。'],
        ['旁白', '托盘旁边放着一小片新鲜的、边缘已经开始微微卷曲发黄的榕树叶，叶脉清晰。'],
        ['旁白', '以及一个很小的玻璃皿，里面盛着大约两三勺看起来有点浑浊的、带着几根细小草梗的“池塘水”。'],
        ['方方', '（凑近那个小玻璃皿，脸几乎要贴上去）这水是干嘛的？养鱼吗？这么小能养什么鱼？微生物鱼？'],
        ['旁白', '他说着，习惯性地就想伸手进去蘸一下。'],
        ['小方', '（一把拍开他的手）“啪”一声，在安静的实验室里有点突兀）', 'say'],
        { name: '旁白', text: '附近几桌的同学都看过来。你脸一热。', opts: [
          { t: '压低声音：不能乱碰！', go: 'a' },
          { t: '假装在看别处', go: 'b' },
          { t: '小声道歉，把手背到身后', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（揉着被拍红的手背，撇嘴）我就看看嘛……', next: 'z' },
        { tag: 'b', name: '方方', text: '（小声）看什么看，没见过兄弟情深。', next: 'z' },
        { tag: 'c', name: '方方', text: '（手指还在桌沿无意识地敲）', next: 'z' },
        { tag: 'z', name: '旁白', text: '陈老师走上讲台，打开演示台的摄像头。' }
      ]),
      U('school', '陈老师示范制作植物叶片的临时装片', '动作流畅、稳定、优雅，带着一种千锤百炼的从容。', [
        ['旁白', '他用镊子夹起榕树叶，在叶背处轻轻划开一个小口。'],
        ['旁白', '然后小心地捏住那层极薄的下表皮，手腕极稳地、慢慢地撕下——一片几乎透明、比蝉翼还薄的薄膜。'],
        ['陈老师', '要撕取单层细胞，越薄越透明越好。'],
        ['旁白', '他将薄膜浸入载玻片中央早已滴好的一滴清水中，用镊子尖展平，避免折叠或气泡。'],
        ['旁白', '接着是最关键的一步：盖盖玻片。让一侧边缘先接触水滴，然后以极其平稳缓慢的速度放下另一侧。'],
        ['旁白', '整个过程，盖玻片完美覆盖，没有夹入一个气泡。'],
        { name: '旁白', text: '台下响起一片真心实意的赞叹。', opts: [
          { t: '觉得简单极了，信心倍增', go: 'a' },
          { t: '把步骤在心里默念一遍', go: 'b' },
          { t: '看方方摩拳擦掌', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（低声）看着也不难嘛，我来撕皮！', next: 'z' },
        { tag: 'b', name: '旁白', text: '滴水、取材、展平、盖片。四个步骤。', next: 'z' },
        { tag: 'c', name: '方方', text: '（已经把手举起来了）', next: 'z' },
        { tag: 'z', name: '陈老师', text: '现在，开始动手。每组只有两片盖玻片、两片载玻片，请谨慎使用。' }
      ]),
      U('school', '分工：你撕表皮，方方滴水', '方方拿起滴管，学着老师的样子。', [
        ['旁白', '他捏住橡胶头，伸进滴瓶，吸水，再拿出来，小心翼翼地悬在载玻片上方——'],
        ['旁白', '然后，用力一捏！'],
        ['旁白', '“噗——”一道小水柱猛地射出，不是一滴，而是一小汪水，准确无误地“砸”在载玻片中央。'],
        ['小方', '（哭笑不得）喂！你浇花呢！', 'say'],
        ['方方', '（嘿嘿笑着，赶紧用滴管头吸回多余的水）失误失误，水吸太多了。'],
        ['旁白', '你深吸一口气，拿起镊子，夹起榕树叶。叶子摸起来比看起来干燥，边缘有些脆。'],
        { name: '旁白', text: '你找到叶背，刺破一个小口，捏住边缘撕开——', opts: [
          { t: '用力一撕', go: 'a' },
          { t: '极其缓慢地拉', go: 'b' },
          { t: '先深呼吸', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '“刺啦”一声，撕下一小块带着厚厚叶肉的不透明组织，根本不能用。', next: 'z' },
        { tag: 'b', name: '旁白', text: '撕到一半，薄膜自己断了。', next: 'z' },
        { tag: 'c', name: '方方', text: '（在旁边）快点，水要干了。', next: 'z' },
        { tag: 'z', name: '小方', text: '（懊恼）撕厚了！', kind: 'say' }
      ]),
      U('school', '方方抢过镊子和叶子，信心满满', '结果他下手更重，直接把叶子撕成了两半。', [
        ['旁白', '想要的表皮却藕断丝连，扯出一堆乱七八糟的纤维。'],
        ['小方', '（笑）哈哈，你比我还糟！'],
        ['旁白', '两人笨手笨脚地尝试了好几次，撕废了好几处叶背。'],
        ['旁白', '才终于合力撕下一小片勉强算得上“薄膜”的东西，虽然边缘毛毛糙糙，还有几个破洞，但至少大部分区域是透光的。'],
        ['旁白', '你用镊子尖颤巍巍地夹着它，小心地转移到载玻片的水滴中。'],
        ['旁白', '薄膜一沾水，立刻卷曲起来，像有了自己的意识。'],
        { name: '旁白', text: '“快快快，展平它！”方方催促。', opts: [
          { t: '用镊子尖一点点拨开', go: 'a' },
          { t: '吹一口气', go: 'b' },
          { t: '手忙脚乱，越弄越卷', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '好不容易才勉强摊开。两人都出了一脑门子汗。', next: 'z' },
        { tag: 'b', name: '旁白', text: '薄膜被吹得翻了个面。方方笑得直不起腰。', next: 'z' },
        { tag: 'c', name: '方方', text: '（伸手）我来我来。', next: 'z' },
        { tag: 'z', name: '方方', text: '好了，该盖盖玻片了！这是技术活，我来！' }
      ]),
      U('school', '方方夹起那片薄得令人心慌的盖玻片', '他学着老师的样子，屏住呼吸。', [
        ['旁白', '一侧边缘缓缓接触水滴边缘……近了，近了……'],
        ['旁白', '就在盖玻片即将平放的刹那，方方不知是紧张还是手酸，手腕极其轻微地抖了一下。'],
        ['旁白', '“嗒。”一声极轻的磕碰声。盖玻片边缘，轻轻擦过了载玻片的边缘。'],
        ['旁白', '方方僵住了。你也屏住了呼吸。'],
        ['旁白', '以接触点为中心，“咔嚓”一下，瞬间蔓延开几道细密而清晰的裂纹，像一朵突然绽放的冰花！'],
        ['旁白', '紧接着，“噗”地一声轻响，盖玻片碎成好几块不规则的碎片，稀里哗啦散落在乳白色的桌面上。'],
        { name: '旁白', text: '有些细小的碎渣甚至崩到了显微镜底座旁。', opts: [
          { t: '看着那一桌狼藉', go: 'a' },
          { t: '先看方方的脸', go: 'b' },
          { t: '恨不得把自己也变成载玻片', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '载玻片上那摊泡在渐渐要干涸的水滴里，可怜巴巴卷曲着的叶片薄膜，一动不动。', next: 'z' },
        { tag: 'b', name: '旁白', text: '方方的脸“唰”地红了，一直红到耳朵根。', next: 'z' },
        { tag: 'c', name: '旁白', text: '附近几桌的同学听到动静，纷纷看过来，发出一阵压低的嗤笑。', next: 'z' },
        { tag: 'z', name: '方方', text: '（干笑两声）行啊兄弟，咱们这实验还没正式开始，就先成功制造了一堆“玻璃细胞样本”，还是碎片态的。' }
      ]),
      U('school', '“你们两个。”陈老师的声音在背后响起', '不知何时已经走了过来。', [
        ['旁白', '他脸上没有责备，只是了然地看着桌上和地上的碎玻璃。'],
        ['旁白', '然后自然地拿起桌角备用的吸水纸，轻轻覆盖在碎玻璃上。'],
        ['旁白', '又用镊子小心地将大块的碎片夹起，放入桌下的专用碎玻璃回收盒。'],
        ['旁白', '再用一张湿的清洁纸擦了一遍桌面。整个过程熟练、平静、无声。'],
        ['陈老师', '第一次操作，难免。盖玻片很脆弱，边缘磕碰很容易碎裂。'],
        ['陈老师', '下次记住，放下时要稳，感觉边缘接触到水面就可以松手，让它自然吸附盖下，不要用力。'],
        { name: '旁白', text: '他重新拿出两片新的盖玻片和载玻片放在托盘里。', opts: [
          { t: '小声说：谢谢老师', go: 'a' },
          { t: '深吸一口气', go: 'b' },
          { t: '看方方', go: 'c' }
        ] },
        { tag: 'a', name: '陈老师', text: '（拍了拍你的肩）别紧张，再来一次，时间还够。', next: 'z' },
        { tag: 'b', name: '旁白', text: '老师的平静极大地安抚了两个男孩的尴尬。', next: 'z' },
        { tag: 'c', name: '方方', text: '（和你对视一眼，都松了口气）', next: 'z' },
        { tag: 'z', name: '小方', text: '这次我来盖。', kind: 'say' }
      ]),
      U('school', '第二次制作，两人都打起了十二万分精神', '方方小心翼翼地滴了一滴完美的水珠。', [
        ['旁白', '你撕取表皮时更加耐心，终于得到了一片比之前大些、也完整些的薄膜。'],
        ['旁白', '转移，展平。轮到你了。'],
        ['旁白', '你能感觉到自己的手有点抖。深呼吸，心里默念“稳、慢、自然下落”。'],
        ['旁白', '盖玻片的一侧轻轻触碰到水滴边缘。'],
        ['旁白', '你松开镊子。'],
        ['旁白', '凭借水的表面张力和自身重力，盖玻片缓缓地、平稳地覆盖了下去。'],
        { name: '旁白', text: '完美！几乎没有气泡！', opts: [
          { t: '“成功了！”', go: 'a' },
          { t: '先看有没有气泡', go: 'b' },
          { t: '和方方击掌', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（低声欢呼）成了！', next: 'z' },
        { tag: 'b', name: '旁白', text: '只有边缘一个小小的、无害的气泡。', next: 'z' },
        { tag: 'c', name: '旁白', text: '“啪”，轻轻的。附近同学这次看过来，眼神不一样了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你们把装片放到显微镜的载物台上，用压片夹固定好。' }
      ]),
      U('school', '两台目镜，两个人脑袋凑在一起', '粗准焦螺旋、细准焦螺旋、物镜转换器、光圈调节杆。', [
        ['旁白', '陈老师走过来，亲自演示了一遍：先转动物镜转换器，让低倍镜对准通光孔。'],
        ['旁白', '然后打开电光源，让光线通过。接着眼睛凑在目镜上，慢慢转动粗准焦螺旋，让镜筒下降。'],
        ['陈老师', '绝不能碰到玻片。再从目镜里观察，缓缓反向转动粗准焦螺旋，提升镜筒。'],
        ['旁白', '你打开光源，调节光圈到合适亮度，小心翼翼地将眼睛凑到目镜上。'],
        ['旁白', '视野里先是一片明亮的光晕，偶尔有灰尘的影子飘过。'],
        ['旁白', '你屏住呼吸，开始慢慢转动粗准焦螺旋。'],
        { name: '旁白', text: '视野里的光斑开始变化，出现一些朦胧的、晃动的影子。', opts: [
          { t: '“有影子了！”', go: 'a' },
          { t: '停下，让方方看', go: 'b' },
          { t: '继续微调', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（赶紧凑到另一个目镜上）我看看我看看！', next: 'z' },
        { tag: 'b', name: '方方', text: '（凑过来）哪儿？我怎么全是白的？', next: 'z' },
        { tag: 'c', name: '旁白', text: '那些模糊的阴影凝聚、成形。', next: 'z' },
        { tag: 'z', name: '旁白', text: '许多排列整齐的、近似长方形的“小格子”，密密麻麻，像一片微型的、井然有序的稻田。' }
      ]),
      U('school', '“这就是细胞？”', '方方呼出的热气在目镜上蒙了一层白雾。', [
        ['方方', '好像蜂巢。还是排列得特整齐的那种。'],
        ['小方', '是叶子里的栅栏组织细胞。'],
        ['旁白', '这些微小的、规整的“房间”，就是构成那片柔软落叶的基本单位。'],
        ['小方', '（心想）生命就是由这样一个个小“盒子”搭建起来的？', 'thought'],
        ['旁白', '你转动物镜转换器，换到放大 10 倍的物镜。视野一下子变窄了，但“小格子”猛地放大了许多。'],
        ['旁白', '能更清楚地看到细胞壁的边界，以及里面那些被称为叶绿体的、更小的绿色颗粒。'],
        { name: '旁白', text: '你们试图换成更高的 40 倍物镜——视野一片漆黑。', opts: [
          { t: '继续瞎调', go: 'a' },
          { t: '举手叫老师', go: 'b' },
          { t: '先移装片找位置', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '越调越黑。', next: 'z' },
        { tag: 'b', name: '陈老师', text: '（走过来看了一眼）高倍镜的工作距离很短，几乎要贴着玻片。', next: 'z' },
        { tag: 'c', name: '陈老师', text: '对，先把要看的部位精确移到视野正中央。', next: 'z' },
        { tag: 'z', name: '陈老师', text: '焦距要更精细。来，我帮你们。' }
      ]),
      U('school', '高倍镜下，世界被一层层揭开', '那些原本只是小点的叶绿体，能看出是扁扁的椭圆形颗粒。', [
        ['旁白', '细胞核也被染液染成了更明显的深色区域。'],
        ['旁白', '每一层都有新的细节。'],
        ['小方', '（忽然“啊呀”一声，猛地直起身）'],
        ['方方', '（开玩笑）怎么了？看到怪兽了？'],
        ['小方', '我们……是不是忘了滴碘伏染色了？'],
        ['旁白', '旁边那瓶孤零零的、标签上写着“碘伏”的棕色小滴瓶，一直没动过。'],
        { name: '旁白', text: '难怪细胞结构看起来颜色对比不那么鲜明。', opts: [
          { t: '“现在还能补吗？”', go: 'a' },
          { t: '看方方', go: 'b' },
          { t: '翻课本找步骤', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（提议）试试从旁边加？', next: 'z' },
        { tag: 'b', name: '方方', text: '（也反应过来，两人面面相觑）', next: 'z' },
        { tag: 'c', name: '旁白', text: '课本上写着：滴水、取材、展平、盖片、染色。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你只好拿起滴管，吸了一丁点碘伏，小心翼翼地靠近盖玻片的边缘。' }
      ]),
      U('school', '碘液靠毛细作用慢慢渗进去', '棕黄色慢慢浸润开来。', [
        ['旁白', '所到之处，细胞结构确实颜色加深了些，但过程缓慢。'],
        ['旁白', '而且因为操作不专业，引入了一个小气泡，在视野里像个碍眼的圆球。'],
        ['陈老师', '（再次路过，看了一眼，了然）第一次操作，步骤记混了很正常。'],
        ['陈老师', '记住顺序：滴水、取材、展平、盖片、染色。'],
        ['陈老师', '染色可以在盖片前滴在材料上，也可以在盖片后从边缘渗入，但后者要小心气泡。'],
        ['陈老师', '你们这个……也算是一次经验。再来一次吧，时间还够，材料也有。'],
        { name: '旁白', text: '虽然有点小挫折，但两人反而被激起了好胜心。', opts: [
          { t: '“这次一定行。”', go: 'a' },
          { t: '重新拿一片叶子', go: 'b' },
          { t: '先把台面擦干净', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（撸袖子）来，第三次。', next: 'z' },
        { tag: 'b', name: '旁白', text: '这次的叶子边缘更脆了，你小心地挑了个软一点的地方。', next: 'z' },
        { tag: 'c', name: '旁白', text: '桌上一点水渍都没留。', next: 'z' },
        { tag: 'z', name: '旁白', text: '第三次制作，简直称得上行云流水。' }
      ]),
      U('school', '第三次：完美', '滴水精准，取材顺利，展平完美，盖片无气泡。', [
        ['旁白', '在盖片前，你小心地在材料上滴了一小滴碘伏。棕黄色迅速蔓延。'],
        ['旁白', '盖上盖玻片后，整个样本区域呈现出均匀的淡黄色。'],
        ['旁白', '再次放到显微镜下——这一次，效果截然不同！'],
        ['旁白', '细胞核被染成了清晰的黄褐色，在淡黄色的细胞质背景下格外醒目。细胞壁的轮廓也更加分明。'],
        ['旁白', '那些整齐划一的排列，在染色的衬托下，仿佛秋日叶子在生命最后阶段，依然严谨地维持着它最基本、最精密的建筑结构。'],
        ['小方', '（心想）这不仅仅是课本上的图片。这是真实存在于一片普通落叶中的、肉眼不可见的浩瀚世界。', 'thought'],
        { name: '旁白', text: '你通过这根细细的镜筒，仿佛一下子拥有了“显微视觉”。', opts: [
          { t: '“真酷。”', go: 'a' },
          { t: '让方方也看久一点', go: 'b' },
          { t: '在记录本上开始画', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（也看得入神，忘了说话）', next: 'z' },
        { tag: 'b', name: '方方', text: '（盯着目镜）等等，我再看看那个核。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你画了个长方形，标上细胞壁、细胞核、叶绿体。', next: 'z' },
        { tag: 'z', name: '旁白', text: '方方的画风则比较抽象写意，旁边还标注：“像好吃的方格饼干”。' }
      ]),
      U('school', '接下来，那杯神秘的“池塘水”', '陈老师说，这里面可能生活着各种微生物。', [
        ['旁白', '而他们今天要寻找的“明星”，是一种叫草履虫的单细胞动物。'],
        ['方方', '（用滴管吸水）要捞有料的部分！'],
        ['旁白', '这次制作装片简单多了：滴一滴浑浊的水，盖上盖玻片。有了前几次的经验，一气呵成。'],
        ['旁白', '你把眼睛凑近目镜，调节光源和焦距。'],
        ['旁白', '低倍镜下，这一滴水立刻变成了一个热闹非凡的微型世界！'],
        ['旁白', '无数微小的、反光的颗粒在做着无规则的、永不停歇的布朗运动，像一场无声的、细密的金色沙暴。'],
        { name: '旁白', text: '还有一些绿色的、纺锤形或圆盘形的藻类，静静地悬浮。', opts: [
          { t: '慢慢移动装片找', go: 'a' },
          { t: '先看那些藻类', go: 'b' },
          { t: '喊方方一起找', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '视野深处，偶尔有更大一些的、形状不定的影子快速划过，看不真切。', next: 'z' },
        { tag: 'b', name: '旁白', text: '它们慢悠悠地转动，像一群不着急的居民。', next: 'z' },
        { tag: 'c', name: '方方', text: '（在另一边）我这没有。你那儿呢？', next: 'z' },
        { tag: 'z', name: '旁白', text: '忽然，一个快速移动的、半透明的小东西闯进了你的视野边缘！' }
      ]),
      U('school', '它比那些乱窜的颗粒大得多', '形状有点像……一个被拉长的水滴。', [
        ['旁白', '或者，真的像一只小小的、圆头尖尾的草鞋底！'],
        ['小方', '（压抑着激动低喊）草履虫！这边！'],
        ['旁白', '方方赶紧调整自己那边的视野。'],
        ['旁白', '那小家伙活力十足，身体表面覆盖着密密麻麻的、不停摆动闪烁的纤毛，像给它披上了一层流动的、晶莹的光晕。'],
        ['旁白', '它依靠这些疯狂划动的“小桨”，在水里横冲直撞，速度快得惊人。'],
        ['旁白', '时而直线猛冲，时而灵活地拐个急弯，时而又会毫无征兆地停顿一下，然后换个方向继续冲刺。'],
        { name: '旁白', text: '方方看得津津有味。', opts: [
          { t: '跟着它移动装片', go: 'a' },
          { t: '盯住它的口沟', go: 'b' },
          { t: '笑：它在跑什么？', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '它一次一次冲出视野，你又一次一次把它找回来。', next: 'z' },
        { tag: 'b', name: '旁白', text: '身体前端一个小凹陷，边缘的纤毛摆得特别密。', next: 'z' },
        { tag: 'c', name: '方方', text: '有谁在追它吗？', next: 'z' },
        { tag: 'z', name: '小方', text: '不知道，可能就是在……巡逻它的领地？或者找吃的？', kind: 'say' }
      ]),
      U('school', '你瞥见托盘里那瓶“牛肉汁培养液（5%）”', '老师说这是给某些需要营养的微生物准备的培养基。', [
        ['旁白', '一个大胆的念头冒了出来。'],
        ['旁白', '趁着陈老师正在教室另一头指导其他小组，你的心跳有点加速。'],
        ['旁白', '你拿起滴管，以这辈子最轻柔、最缓慢的动作，吸了一丁点——真的只是针尖大小的一丁点——牛肉汁。'],
        ['旁白', '然后屏住呼吸，将滴管尖端极其小心地靠近盖玻片的边缘，轻轻触碰水面。'],
        ['旁白', '那微乎其微的牛肉汁依靠毛细作用，悄无声息地渗入这一滴“池塘水”的世界。'],
        ['旁白', '接下来，就是等待。你和方方都紧紧盯着目镜。'],
        { name: '旁白', text: '大概过了十几秒，也许更短——', opts: [
          { t: '屏住呼吸', go: 'a' },
          { t: '小声数秒', go: 'b' },
          { t: '怕被发现，先抬头看老师', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '那只原本横冲直撞、毫无规律的草履虫，游动的轨迹忽然发生了微妙的变化。', next: 'z' },
        { tag: 'b', name: '旁白', text: '三、四、五……数到八的时候，它拐了个弯。', next: 'z' },
        { tag: 'c', name: '旁白', text: '陈老师还在另一头，弯着腰看别人的装片。', next: 'z' },
        { tag: 'z', name: '旁白', text: '它不再是毫无目的的乱窜，而是开始以一种更曲折、但似乎更有“探索”意味的方式，在某个区域来回巡游。' }
      ]),
      U('school', '紧接着，第二只、第三只也出现了', '它们像是被无形的美食香气召唤。', [
        ['旁白', '从“池塘”的各个角落，摇摆着纤毛，朝着牛肉汁渗入的大致方向汇聚过来！'],
        ['旁白', '很快，视野中央那片区域，聚集了四五只草履虫。'],
        ['旁白', '它们不再横冲直撞，而是在那片“富营养”区域附近放缓了速度。'],
        ['旁白', '纤毛摆动的模式似乎也变了，变得更加密集而协调，身体前端的口沟部位更加明显，仿佛在努力“进食”。'],
        ['旁白', '它们的身体看起来似乎比刚才更“饱满”了一些。'],
        ['小方', '（心想）哈哈，它们喜欢这个！', 'thought'],
        { name: '旁白', text: '你差点又想拿起滴管再加一点“饵料”。', opts: [
          { t: '再加一点', go: 'a' },
          { t: '放下滴管', go: 'b' },
          { t: '喊方方快看', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（小声）你喂上瘾了？当心陈老师发现说你擅自添加试剂。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你一个激灵，心脏砰砰跳。', next: 'z' },
        { tag: 'c', name: '方方', text: '（立刻凑过来）哪儿？我看看！', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）它们是活的，真实的，会动，会“吃饭”，会对环境做出反应。', kind: 'thought' }
      ]),
      U('school', '实验课结束前十五分钟，陈老师让大家停止观察', '清理实验台，并将显微镜调回低倍镜，关闭光源。', [
        ['旁白', '然后要求在记录本上画出刚才观察到的草履虫结构简图，标注能认出的部分。'],
        ['旁白', '你画得很认真，虽然线条依旧歪歪扭扭，比例也不一定对。'],
        ['旁白', '但你努力画出了草履虫那种流线型的、“草鞋”般的轮廓。'],
        ['旁白', '用细细的短线条表示纤毛，在身体前端画了个小凹陷表示口沟，还在身体里画了几个小圆圈，表示可能正在形成的食物泡。'],
        ['方方', '（画完，把本子推过来）你看我的。'],
        ['旁白', '他画的草履虫更像一个长了毛的、正在冲锋的橄榄球，旁边还标注：“微观赛道冠军，速度之王！”'],
        { name: '旁白', text: '你——', opts: [
          { t: '笑出声', go: 'a' },
          { t: '把自己的那张给他看', go: 'b' },
          { t: '把他的画仔细看了一遍', go: 'c' }
        ] },
        { tag: 'a', name: '陈老师', text: '（扫了一眼，也笑了）观察得很……有活力。', next: 'z' },
        { tag: 'b', name: '方方', text: '（看）你这个太老实了。', next: 'z' },
        { tag: 'c', name: '旁白', text: '毛画得一根一根的，确实很费功夫。', next: 'z' },
        { tag: 'z', name: '旁白', text: '大家依次排队，把废弃的装片放入专门的回收容器，清洗器材，摆放整齐。' }
      ]),
      G('homefront', '放学后和方方一起坐空铁回家', '秋日的夕阳把天空染成暖暖的橙红色，又渐渐过渡成静谧的蓝紫色。'),
      U('coralPlat', '空铁上，方方还在兴奋地计划', '他说晚上要连社区图书馆的数据库查资料。', [
        ['方方', '我要查更多关于草履虫的东西，还有别的微生物。'],
        ['方方', '看看有没有显微镜的虚拟仿真程序可以玩。'],
        ['小方', '（看着窗外渐渐亮起灯火的建筑）', 'say'],
        ['小方', '诶，方方，你记不记得，方琪她们二年级，好像上学期就去研学了？'],
        ['小方', '回来嘚瑟了好久，说什么去了中心区的立体森林温室，看见会发光的蘑菇，还摸了温顺的基因改良羊驼。'],
        ['小方', '三年级、四年级，好像也都早去过了吧？'],
        { name: '旁白', text: '方方正用手在车窗的雾气上画着歪歪扭扭的草履虫。', opts: [
          { t: '问他：那五年级呢？', go: 'a' },
          { t: '嘟囔：这都秋天了', go: 'b' },
          { t: '看窗外', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（一愣）对啊！玲阅姐也说过，她上中学那会儿，研学可酷了，还能申请去生态研究区或者尖塔观测站外围参观！', next: 'z' },
        { tag: 'b', name: '小方', text: '这都秋天了，咱们五年级，一点消息都没有。', next: 'z' },
        { tag: 'c', name: '旁白', text: '窗外的方岛被夕阳勾勒出熟悉又美丽的轮廓。', next: 'z' },
        { tag: 'z', name: '方方', text: '（眼睛亮起来）我打赌，肯定比咱们今天喂草履虫好玩一百倍！说不定还能遇到比草履虫更怪的生物！' }
      ]),
      U('roombed', '晚上，你翻开生物观察记录本', '硬硬的封面下，夹着方方硬塞给你的那张“冲锋橄榄球”。', [
        ['旁白', '路灯的光从窗外照进来，落在本子上。'],
        ['小方', '（心想）秋天的凉意里，有什么东西像那些被牛肉汁吸引的草履虫。', 'thought'],
        ['小方', '（心想）像显微镜下调焦时逐渐清晰的视野，在心里悄悄骚动、汇聚、生长。', 'thought'],
        ['旁白', '对微观世界的一瞥，仿佛打开了一扇窗，让你对“外面”那个更大、更未知的世界，产生了更强烈的向往。'],
        ['方琪', '（在楼下喊）哥哥！妈妈问你明天吃什么！'],
        ['小方', '（随口）都行！', 'say'],
        { name: '旁白', text: '你在记录本最后一页写下——', opts: [
          { t: '“秋天，是个适合出发的季节。”', go: 'a' },
          { t: '“五年级的研学，到底去哪儿？”', go: 'b' },
          { t: '什么也没写，画了个草履虫', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '写完你自己也愣了一下。这句话好像不像你写的。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你在后面画了个问号，又画了个感叹号。', next: 'z' },
        { tag: 'c', name: '旁白', text: '画得比方方还歪。', next: 'z' },
        { tag: 'z', name: '旁白', text: '虽然还不知道要去哪里，但那份期待本身，已经带着实验室灯光般的微亮。' }
      ])
    ],
    end: [['旁白', '一片叶子里藏着一整个秋天，一滴水里藏着一整个宇宙。'], ['小方', '秋天不仅是落叶的季节，好像也是个适合出发的季节。', 'thought']]
  });

  ch({ t: '天空王国的邀请函', sub: '周五放学后的留堂 · 新城全景 · 五天四夜', time: [15, 40], wx: 'sunny', start: 'school', reward: 150,
    introText: '方岛的秋天一旦动了真格，像在碧蓝天空和银白云团之间打翻了一罐金色蜂蜜',
    intro: [['旁白', '那色泽从最高的榕树树梢开始，一天天、一寸寸往下浸润，染黄了宽大的叶片，染暖了午后斜射的光柱。'], ['旁白', '小方很喜欢这个季节。风吹在脸上是凉的，但阳光照在背上还是暖的，让人心里有种踏实的明亮。'], ['旁白', '周五下午最后一节，地理课。课桌屏幕上，彩色洋流箭头慢悠悠地打着旋。']],
    steps: [
      U('school', '地理课走神，在桌板下摆弄纸折的“滑翔机”', '折得不太像样，但能飞一小段。', [
        ['旁白', '心里盘算着周末：也许可以去社区球场试试新学的悬浮球技巧。'],
        ['旁白', '或者把上周没通关的那个桌面迷宫游戏打通。'],
        ['方方', '（隔着过道，用口型）幻影卡牌。今天到货。'],
        ['小方', '（点头）'],
        ['旁白', '“丁零零——”下课铃清脆地炸响，瞬间掐断了老师拖长的尾音。'],
        ['旁白', '椅子腿摩擦地面、桌板合上的轻响、迫不及待的欢呼混成一片。'],
        { name: '旁白', text: '你——', opts: [
          { t: '利索地把滑翔机塞进笔袋', go: 'a' },
          { t: '先关上桌板，等屏幕暗下去', go: 'b' },
          { t: '抓起书包就往外挤', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '纸翼露了一角在外面。你又塞了塞。', next: 'z' },
        { tag: 'b', name: '旁白', text: '屏幕暗下去的前一秒，彩色洋流图化成了方岛学院的标志。', next: 'z' },
        { tag: 'c', name: '方方', text: '（已经挤到门口）快点快点！', next: 'z' },
        { tag: 'z', name: '旁白', text: '走廊已经变成欢乐的河道。' }
      ]),
      U('school', '在五班门口和方方汇合', '他早就等得不耐烦了。', [
        ['方方', '快点快点！“休闲驿站”新到了一批幻影卡牌，去晚了限定卡包就被抢光了！'],
        ['旁白', '走廊里，低年级的孩子像一群群叽喳的彩色小鸟，扑腾着冲向楼梯。'],
        ['小方', '（把书包带子往上提）限定卡包？'],
        ['方方', '（一边走一边比划）一包三张，据说有张“云脊飞龙”特别难抽！'],
        ['旁白', '两人顺着人潮的旋涡，朝着本层楼梯口的方向移动。'],
        ['旁白', '说笑声、打闹声、讨论周末计划的声音在瓷砖墙壁间撞来撞去。'],
        { name: '旁白', text: '眼看着就要踏上通往自由的下行阶梯——', opts: [
          { t: '加快脚步', go: 'a' },
          { t: '回头喊一声同学', go: 'b' },
          { t: '伸手去够楼梯扶手', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '楼梯口那儿，几位手上戴着“值周”袖标的老师，像礁石般稳稳立在了最前方。', next: 'z' },
        { tag: 'b', name: '旁白', text: '楼道太吵了，谁也听不见。', next: 'z' },
        { tag: 'c', name: '旁白', text: '扶手是凉的，你抓了一下，又松开。', next: 'z' },
        { tag: 'z', name: '老师', text: '（声音平和，但清晰得足以压过喧哗）五年级同学，请先回各自教室。年级有重要通知，稍后放学。' }
      ]),
      U('school', '欢乐的浪潮在楼梯口撞得粉身碎骨', '抱怨和不满的声浪“轰”地翻腾起来。', [
        ['同学甲', '不是吧？又来？'],
        ['同学乙', '都周五了！什么通知不能周一吗？'],
        ['同学丙', '我妈妈在校门口等我呢！'],
        ['方方', '（垮下脸，小声哀嚎）搞什么啊……我的限定卡包……'],
        ['旁白', '你心里也“咯噔”一下。刚刚盘算好的周末计划，蒙上了一层不确定的阴影。'],
        ['旁白', '在值周老师重复的、不容置疑的手势示意下，五年级这支庞大的队伍，像一股不甘心的逆流，缓慢地倒灌回走廊。'],
        { name: '旁白', text: '一间间教室重新亮起灯，重新坐满了人。', opts: [
          { t: '小声问方方：会不会是那件事？', go: 'a' },
          { t: '坐回位置，书包都没解', go: 'b' },
          { t: '看窗外的夕阳', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（压低声音）牛肉汁？不能吧……都过了一个星期了。', next: 'z' },
        { tag: 'b', name: '旁白', text: '气氛和几分钟前截然不同，弥漫着焦躁、猜测和一点点不安。', next: 'z' },
        { tag: 'c', name: '旁白', text: '夕阳正以肉眼可见的速度变得浓郁，从明亮的金黄沉淀成醇厚的金红。', next: 'z' },
        { tag: 'z', name: '旁白', text: '操场上，只有几个戴着“值日生”袖标的一二年级小豆丁，拿着几乎比自己还高的扫帚，慢悠悠地对付满地榕树落叶。' }
      ]),
      U('school', '“到底什么事啊……”', '方方把书包“咚”地一声搁在桌上。', [
        ['方方', '（瘫进椅子）全年级留堂？我们集体把实验室的显微镜拆了卖零件了？'],
        ['小方', '（也心烦）谁知道。'],
        ['旁白', '教室里嗡嗡的议论声低低地回荡，各种猜测在不安的空气里交换。'],
        ['同学', '临时加课？'],
        ['同学', '突击体能测试？'],
        ['同学', '（小声）还是上次那个牛肉汁的事，终于东窗事发了？'],
        { name: '旁白', text: '你——', opts: [
          { t: '心虚地缩了缩脖子', go: 'a' },
          { t: '看方方', go: 'b' },
          { t: '盯着门口', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '那几滴牛肉汁。你在心里把它重放了一遍。', next: 'z' },
        { tag: 'b', name: '方方', text: '（也心虚地看回来，小声）别看我。', next: 'z' },
        { tag: 'c', name: '旁白', text: '窗外的金色渐渐收敛，换上了紫罗兰混合着鸽灰的暮色。', next: 'z' },
        { tag: 'z', name: '旁白', text: '时间黏稠地流淌，每一分钟都被拉得漫长。' }
      ]),
      U('school', '走廊里终于传来了不紧不慢的脚步声', '班主任林老师出现在门口。', [
        ['旁白', '她脸上没什么特别的表情，手里只拿着一个轻薄的、泛着珍珠光泽的电子文件夹。'],
        ['旁白', '教室里瞬间落针可闻，所有目光齐刷刷地钉在她身上。'],
        ['林老师', '（站定，目光缓缓扫过台下，拍了拍讲台面）让大家久等了。'],
        ['林老师', '占用宝贵的放学时间，是因为学校刚刚最终确定，并紧急通过了我们五年级本学期的研学计划。'],
        ['旁白', '研学！这个词像一颗小石子投入平静的湖面。'],
        ['小方', '（心想）期待是有的，毕竟这个“悬案”嘀咕了小半个学期。', 'thought'],
        ['旁白', '但更多的是疑虑和不耐——什么了不得的研学，需要搞得这么神神秘秘？'],
        { name: '旁白', text: '林老师略略提高了声调。', opts: [
          { t: '坐直', go: 'a' },
          { t: '屏住呼吸', go: 'b' },
          { t: '和方方对视', go: 'c' }
        ] },
        { tag: 'a', name: '林老师', text: '本学期五年级的研学目的地是——', next: 'z' },
        { tag: 'b', name: '林老师', text: '——天空王国。', next: 'z' },
        { tag: 'c', name: '方方', text: '（用气声）天空王国？', next: 'z' },
        { tag: 'z', name: '旁白', text: '四个字清晰地落在教室里。' }
      ]),
      U('school', '预想中的欢呼没有出现', '“嘁——”“啊？”“就这？”“没搞错吧……”', [
        ['旁白', '一阵毫不掩饰的、带着浓重失望色彩的叹息和低语，像潮湿的雾气般弥漫开来。'],
        ['旁白', '好几个同学直接肩膀一塌，靠在了椅背上。'],
        ['方方', '（夸张地翻了个白眼，把脸侧向你，用气声）天空王国？回去干嘛？'],
        ['方方', '看那些没清干净的烂房子，闻那股子旧机油的味儿？忆苦思甜大会吗？'],
        ['方方', '我还以为能去方岛大学部，看看真正的火箭发动机测试台呢！'],
        ['旁白', '你心里也滑过一丝淡淡的、连自己都没太辨明滋味的失落。'],
        ['旁白', '天空王国。那个你出生、长大、生活了好久好久的地方。'],
        ['旁白', '记忆的盒子里装着妈妈煎饼的香气、阳台外永远流动的云海、学校走廊里熟悉的笑闹。'],
        { name: '旁白', text: '但也装着最后那些混乱刺耳的警报、冰冷仓惶的奔跑。', opts: [
          { t: '低头看桌面', go: 'a' },
          { t: '轻轻“嗯”了一声', go: 'b' },
          { t: '想说什么，又没说', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '课桌的木纹很细。你盯着看了一会儿。', next: 'z' },
        { tag: 'b', name: '方方', text: '（叹气）唉。', next: 'z' },
        { tag: 'c', name: '旁白', text: '心情有点复杂，像是靠近一盆炭火，既贪恋余温，又怕被尚未熄灭的火星烫到。', next: 'z' },
        { tag: 'z', name: '旁白', text: '林老师似乎对台下这片低迷的“气压”早有预料。' }
      ]),
      U('school', '她在那个珍珠色的电子文件夹表面，轻轻点了一下', '“唰。”', [
        ['旁白', '讲台后方，几乎占据整面墙的智能屏幕，毫无预兆地亮了起来。'],
        ['旁白', '没有冗长的前言，没有枯燥的文字，甚至没有配乐，直接跳入了一幅画面。'],
        ['旁白', '那是一幅从极高处俯瞰的、正沐浴在灿烂剔透晨光中的、无比恢弘的城市全景。'],
        ['旁白', '“嗡——”教室里所有细微的声响，在这一刹那，像被一把无形的快刀齐齐切断。'],
        ['旁白', '死寂。绝对的、仿佛连空气都凝固了的死寂。'],
        ['方方', '（半张着嘴，那个“没意思”的口型还没收回，就僵在了脸上）'],
        { name: '旁白', text: '你觉得自己的呼吸停了。', opts: [
          { t: '瞪大眼睛', go: 'a' },
          { t: '手不自觉地抓住桌沿', go: 'b' },
          { t: '站起来一点，又坐下', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '心脏像是被一只温暖而有力的大手轻轻攥住，然后猛地向下一沉。', next: 'z' },
        { tag: 'b', name: '旁白', text: '桌沿很凉，很硬。', next: 'z' },
        { tag: 'c', name: '旁白', text: '血液哗哗地冲上头顶，撞得耳膜发胀。', next: 'z' },
        { tag: 'z', name: '小方', text: '那……那是……天空王国？', kind: 'thought' }
      ]),
      U('school', '城市的骨骼是熟悉的，深入血脉的熟悉', '蜿蜒如银色丝带的“云脊路”。', [
        ['旁白', '曾经是中央广场、举办过无数庆典的开阔盆地“天光坛”。'],
        ['旁白', '旧市政厅的钟楼、天空学院的主塔……这些地标，像沉睡巨人苏醒后的脊梁。'],
        ['旁白', '但覆盖在这副熟悉骨骼上的一切，全都变了！焕然一新！天翻地覆！'],
        ['旁白', '记忆里那些灰暗的、沉重的水泥森林不见了，取而代之的是一种明亮的、轻盈的、充满蓬勃生命力的崭新肌体。'],
        ['旁白', '温暖的浅金色、柔和的奶白色、清爽的天空蓝、生机勃勃的生态绿……'],
        ['旁白', '大块大块的玻璃幕墙，像无数面巨大的镜子，忠诚地反射着湛蓝的天光。'],
        { name: '旁白', text: '更让人瞠目结舌的是城市上空。', opts: [
          { t: '数那些空中步道', go: 'a' },
          { t: '看天光坛的喷泉', go: 'b' },
          { t: '看边缘的绿色', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '数不清。它们像为城市精心编织的银色与水晶项链。', next: 'z' },
        { tag: 'b', name: '旁白', text: '音乐矩阵喷泉、全息光影雕塑、遍布舒适座椅和遮阳伞的现代都市公园。', next: 'z' },
        { tag: 'c', name: '旁白', text: '大片大片的绿色，是新建的生态公园和实验性农场，一直延伸到云海。', next: 'z' },
        { tag: 'z', name: '方方', text: '（喉咙里发出几个无意义的音节，手在半空中徒劳地抓挠了两下）这……这这……' }
      ]),
      U('school', '一股滚烫的热流从心脏泵向四肢百骸', '你的手在微微发麻。', [
        ['旁白', '屏幕上的城市，与你逃离时在飞艇舷窗外最后回望的、那个风雪中模糊而残破的剪影，截然不同，判若云泥。'],
        ['旁白', '它那么明亮，那么崭新，那么……充满了一种昂扬的、向上的希望。'],
        ['旁白', '一种混杂着极度震惊、狂喜、难以置信的强烈自豪感，如同海啸般淹没了你。'],
        ['旁白', '你脸颊滚烫，嘴角不受控制地、拼命地想向上翘。'],
        ['林老师', '（声音里充满了笑意）如大家所见，这不是大家记忆中的那个旧家园了。'],
        ['林老师', '这是“新生纪”的天空王国新城。'],
        ['林老师', '过去这几个月，当大家在方岛适应新生活时，无数建设者、工程师，还有你们很多选择留在那里、或已经返回的家人、邻居、叔叔阿姨们，一起用被称为“方岛速度”的奇迹，重建了它。'],
        { name: '旁白', text: '屏幕上切换出一张街景近景。', opts: [
          { t: '找熟悉的路口', go: 'a' },
          { t: '看那些招牌', go: 'b' },
          { t: '看长椅上的老人', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '街道整洁，店铺橱窗明亮。有个路口你好像走过。', next: 'z' },
        { tag: 'b', name: '旁白', text: '天空王国文字招牌旁，往往也挂着方岛风格的小旗或灯饰。', next: 'z' },
        { tag: 'c', name: '旁白', text: '有人坐在街心花园的长椅上晒太阳。有孩子踩着发光的小滑板车嬉笑跑过。', next: 'z' },
        { tag: 'z', name: '林老师', text: '本次研学的主题，就是“重返与发现”。重返你们曾经的家，发现它崭新的面貌，感受一种……不一样的重逢。' }
      ]),
      U('school', '林老师开始介绍具体安排', '声音清晰而快速。', [
        ['林老师', '研学为期五天四夜。下周一早上八点，学校操场集合。'],
        ['林老师', '统一乘坐专用大巴前往方岛中央车站，换乘特批的真空管高速列车“新生号”前往新城。'],
        ['林老师', '单程旅行时间约二十小时。目的地是位于新城中心区、毗邻天光坛公园的“云巅之光酒店”，学校已包下相关楼层。住宿标准为两人一间。'],
        ['同学', '（小声惊呼）二十小时车！'],
        ['林老师', '（笑）没错，二十小时。所以，旅途本身也是研学的一部分。'],
        ['林老师', '列车会提供基础简餐和饮水，但鼓励大家自带适量喜欢的、非汤水类零食、便携桌游、书籍或下载好影音节目的设备。'],
        { name: '旁白', text: '她又补充了几句。', opts: [
          { t: '认真记：充电宝', go: 'a' },
          { t: '记：两人一间', go: 'b' },
          { t: '已经在想跟谁一间', go: 'c' }
        ] },
        { tag: 'a', name: '林老师', text: '可以并建议携带手机用于拍照记录和应急联系，但请务必准备好大容量充电宝。', next: 'z' },
        { tag: 'b', name: '林老师', text: '酒店房间配备高速有线网络接口和无线网络。有需要的同学也可以自行准备便携网络设备。', next: 'z' },
        { tag: 'c', name: '方方', text: '（在旁边拼命冲你使眼色）', next: 'z' },
        { tag: 'z', name: '林老师', text: '“云巅之光”是新城首批落成的高标准酒店之一。我们入住的是适合学生的特色房型。' }
      ]),
      U('school', '“此外，研学内容不仅限于参观”', '林老师的目光变得有些神秘。', [
        ['林老师', '还包含新城规划展示馆导览、生态恢复区实地考察、一些有趣的新技术体验工坊。'],
        ['林老师', '以及……根据安排，可能还会有一些需要小组合作完成的、特别的探索任务。'],
        ['林老师', '具体内容，抵达后会详细说明。'],
        ['旁白', '“哇——！！！”'],
        ['旁白', '这一次的欢呼，是彻底挣脱了所有束缚的、火山爆发般的狂喜！'],
        ['旁白', '刚才弥漫在教室里的沮丧、疑惑、不耐烦，被屏幕上那璀璨的新城景象炸得灰飞烟灭！'],
        { name: '旁白', text: '方方嗷一嗓子，整个人从椅子上弹起，扑过来一把死死搂住你。', opts: [
          { t: '被撞得差点连人带椅翻倒', go: 'a' },
          { t: '也用力回拍他', go: 'b' },
          { t: '眼睛还盯着屏幕', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（声音因为极度兴奋而劈了叉）新城！是新城！我的天！你看到没小方？！', next: 'z' },
        { tag: 'b', name: '方方', text: '那个喷泉！那些会发光的空中走廊！还有那个酒店！酷毙了！', next: 'z' },
        { tag: 'c', name: '旁白', text: '画面正在自动播放：晨曦中泛着金光的建筑群，夜色里如星河般蜿蜒的街道灯光。', next: 'z' },
        { tag: 'z', name: '方方', text: '五天！二十小时车！我们可以玩个痛快！太棒了！！！' }
      ]),
      U('school', '“安静！安静一下！”林老师不得不提高了音量', '“有几件重要事情必须强调！”', [
        ['林老师', '第一，安全永远是第一位！一切行动听指挥，绝对不允许擅自离队，尤其在陌生的新城环境里。'],
        ['林老师', '第二，文明礼仪。你们代表着方岛学院小学分部的形象，也代表着归乡游子的形象。'],
        ['林老师', '第三，（敲了敲电子文件夹）详细的通知、物品准备清单、免责协议，已经发送到各位家长的手机以及你们课桌账户的收件箱。'],
        ['林老师', '今晚，务必和家长一起仔细阅读、填写并完成电子签名。这是出发的必要条件。'],
        ['林老师', '第四，准备好个人物品，特别是身份证件、保暖衣物（新城海拔高，秋季夜间较凉），以及刚才提到的娱乐消遣物品。'],
        { name: '旁白', text: '她拉长了声音，看着台下无数双屏息期待的眼睛。', opts: [
          { t: '坐得笔直', go: 'a' },
          { t: '手已经按在书包上了', go: 'b' },
          { t: '和方方一起憋着', go: 'c' }
        ] },
        { tag: 'a', name: '林老师', text: '现在——', next: 'z' },
        { tag: 'b', name: '旁白', text: '椅子被你压得轻轻响了一声。', next: 'z' },
        { tag: 'c', name: '方方', text: '（憋得脸都红了）', next: 'z' },
        { tag: 'z', name: '林老师', text: '（微笑着宣布）放学！祝大家周末愉快，准备好迎接你们的“重返与发现”之旅！' }
      ]),
      U('school', '“耶！！！！！！”', '更大的欢呼声轰然爆发。', [
        ['旁白', '同学们抓起书包，以比放学时迅猛十倍的速度冲向教室门口。'],
        ['旁白', '走廊瞬间被兴奋的咆哮、迫不及待的讨论和欢快的脚步淹没。'],
        ['同学', '五天！太爽了！我要带那副新买的“星际殖民”桌游！'],
        ['同学', '二十小时！足够把攒的动画剧集看完了！我得赶紧回家下载！'],
        ['同学', '充电宝！我得让我爸给我买那个两万毫安快充的！'],
        ['同学', '两人一间！咱们俩一间吧小方！'],
        { name: '旁白', text: '方方已经彻底进入了“战前总动员”的亢奋状态。', opts: [
          { t: '“咱们一间。”', go: 'a' },
          { t: '被他拽着走', go: 'b' },
          { t: '回头看一眼屏幕', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（用力点头）定了！', next: 'z' },
        { tag: 'b', name: '方方', text: '（语速快得像扫射）计划变更！明天，不，今晚就开始！先回家搞定家长签字！', next: 'z' },
        { tag: 'c', name: '旁白', text: '屏幕上，夜色里的新城像一条星河。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你们随着汹涌欢乐的人流挤出校门。' }
      ]),
      G('schoolyard', '傍晚清冽的空气扑面而来', '吹在发烫的脸上，却丝毫不能降低那沸腾的温度。'),
      U('schoolyard', '方方的采购清单开始报菜名', '“然后上手机与电脑查云巅之光酒店的测评！”', [
        ['方方', '明天早上八点，不，七点半！“休闲驿站”门口集合！'],
        ['方方', '先去扫货桌游和零食，然后直奔数码港，看充电宝、便携 WiFi、还有那种多接口充电线！'],
        ['方方', '二十小时车程，设备续航是重中之重！'],
        ['方方', '对了，还得买点独立包装的湿巾、垃圾袋……车上吃零食可不能乱扔……'],
        ['方方', '还有眼罩耳塞，万一想睡觉呢……小方你听到没？清单！得列个清单！'],
        ['小方', '（一边被拽着走，一边努力消化）', 'say'],
        { name: '旁白', text: '一种坚实而雀跃的期待，像春天里疯狂滋生的藤蔓。', opts: [
          { t: '“听到了听到了。”', go: 'a' },
          { t: '“眼罩我家里有。”', go: 'b' },
          { t: '“先回家签字。”', go: 'c' }
        ] },
        { tag: 'a', name: '小方', text: '（带着压抑不住的笑意）明天早上，“休闲驿站”门口，七点半，不见不散。', next: 'z' },
        { tag: 'b', name: '方方', text: '（立刻）那带两个！我一个你一个！', next: 'z' },
        { tag: 'c', name: '方方', text: '（一拍脑门）对对对！签字！差点忘了正事！', next: 'z' },
        { tag: 'z', name: '旁白', text: '两人在社区路口用力击了一下掌。' }
      ]),
      U('homefront', '各自转身，朝着家的方向，几乎是跑了起来', '夕阳的余晖把影子长长地投在洁净的路面上。', [
        ['旁白', '那影子也仿佛雀跃着，迫不及待地想奔向周末。'],
        ['方方', '（跑了几步又回头）七点半！别睡过头！'],
        ['小方', '（头也不回）知道了！', 'say'],
        ['旁白', '这个周末，对于五年级的五百个孩子，以及他们背后的五百个家庭来说，注定将在甜蜜的焦灼里飞快流逝。'],
        ['小方', '（心想）而遥远的天际，云海之上，那座涅槃重生的璀璨新城……', 'thought'],
        { name: '旁白', text: '你推开家门。', opts: [
          { t: '喊：妈！签字！', go: 'a' },
          { t: '先把通知翻出来', go: 'b' },
          { t: '站在门口喘了两口气', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '（从厨房）签什么字？', next: 'z' },
        { tag: 'b', name: '旁白', text: '通知已经躺在手机里，标题很长。', next: 'z' },
        { tag: 'c', name: '旁白', text: '心跳还在不规律地狂跳。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）正等着我们这群小小旧居民的、第一次真正意义上的“归来”。', kind: 'thought' }
      ]),
      U('roombed', '晚上，你把那张通知反反复复看了三遍', '“天空王国新城 · 重返与发现 · 五天四夜”。', [
        ['妈妈', '（在门口）签好了。你爸也看了。'],
        ['小方', '（抬头）你们都同意了？'],
        ['妈妈', '（笑）这是好事。回去看看也好。'],
        ['旁白', '她的语气很平常，但站在门口多停了一会儿。'],
        ['方琪', '（从门口探头）哥哥你要去看我们的老家吗？'],
        ['小方', '（点头）嗯。', 'say'],
        { name: '旁白', text: '你开始往书包里塞东西。', opts: [
          { t: '先把充电宝放进去', go: 'a' },
          { t: '把旧书包的补丁摸了一下', go: 'b' },
          { t: '把方琪的图画塞进侧袋', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '两万毫安。方方说的那个数。', next: 'z' },
        { tag: 'b', name: '旁白', text: '边角被妈妈用同色线细细缝补过，针脚整齐得几乎看不出来。', next: 'z' },
        { tag: 'c', name: '旁白', text: '画上是一座歪歪扭扭的塔，旁边有两个人。', next: 'z' },
        { tag: 'z', name: '旁白', text: '窗外的方岛夜色温柔。而云海之上，那座新城正静静闪耀。' }
      ])
    ],
    end: [['方方', '七天……不对，五天！二十小时车！太棒了！'], ['小方', '第一次真正意义上的“归来”。', 'thought']]
  });

  ch({ t: '穿过云端的列车', sub: '休闲驿站 · 数码港 · 新生号 7 号包间', time: [7, 20], wx: 'cloudy', start: 'roombed', reward: 160,
    introText: '周五夜晚的兴奋，像一颗被投入心湖的糖',
    intro: [['旁白', '它缓慢而持久地释放着甜滋滋的气泡，搅得人难以安眠。'], ['旁白', '小方在床上翻来覆去，脑海里交替闪现着屏幕上那座璀璨新城的光影，和方方机关枪似的采购计划。'], ['旁白', '天刚蒙蒙亮，他就一骨碌爬了起来，比平时上学还积极。']],
    steps: [
      U('roombed', '天刚亮就爬起来，检查背包里的核心物品', '客厅里，妈妈正在准备早餐。', [
        ['妈妈', '（见他出来，了然一笑）这么早？看来是睡不着了。'],
        ['小方', '（用力点头）嗯！', 'say'],
        ['旁白', '昨晚和爸妈一起仔细阅读电子通知、签字确认的情景还历历在目。'],
        ['旁白', '爸爸只是拍了拍他的肩，说了句“注意安全，好好玩”，但眼里的笑意和一丝不易察觉的感慨，你读懂了。'],
        ['旁白', '换洗衣物、洗漱包、记录本和笔、手机、充电线。'],
        ['旁白', '最重要的，是那张淡金色的电子车票卡——“方岛学院小学分部-五年级研学专列”。'],
        { name: '旁白', text: '它被你和家门识别卡一起，装在妈妈给的防水透明卡套里，挂在脖子上。', opts: [
          { t: '摸了摸卡套，确认在', go: 'a' },
          { t: '把它塞进衣领里面', go: 'b' },
          { t: '举起来对着窗外的光看', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '（把早餐推过来）先吃。车不会跑。', next: 'z' },
        { tag: 'b', name: '妈妈', text: '（笑）藏那么严实干嘛。', next: 'z' },
        { tag: 'c', name: '旁白', text: '淡金色的卡面在晨光里，像一小片被压平的太阳。', next: 'z' },
        { tag: 'z', name: '旁白', text: '七点二十分，你已经站在了社区商业中心“休闲驿站”的招牌下。' }
      ]),
      U('leisure', '清晨的商业中心刚开门，店员还在做准备', '空气清冷，带着露水的气息。', [
        ['旁白', '你的背包看起来比平时鼓囊了不少。你微微向上延展身体张望。'],
        ['旁白', '没等几分钟，就看到方方风风火火地从街角跑来。'],
        ['旁白', '他背上那个亮橙色、印着夸张火箭图案的背包更是鼓得像要炸开，手里还拎着一个硕大的、印着某数码品牌 logo 的购物袋。'],
        ['方方', '（喘着气，脸上全是亢奋的红光）呼……呼……没迟到吧？'],
        ['方方', '我跟我妈软磨硬泡到昨晚十二点，才批了额外预算！走走走，开干！'],
        ['小方', '（看他那副样子，忍不住笑）', 'say'],
        { name: '旁白', text: '你要——', opts: [
          { t: '帮他拎一个袋子', go: 'a' },
          { t: '问他预算多少', go: 'b' },
          { t: '推门进去', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（把袋子往你怀里一塞）够意思！', next: 'z' },
        { tag: 'b', name: '方方', text: '（含糊）够买三盒桌游，外加一堆零食。', next: 'z' },
        { tag: 'c', name: '方方', text: '（跟进来）第一站，玩具与文体区！', next: 'z' },
        { tag: 'z', name: '旁白', text: '这里简直是桌游的天堂，货架上琳琅满目。' }
      ]),
      U('leisure', '两个小方一头扎进去，眼睛都不够用了', '货架一排一排。', [
        ['方方', '（拿起一个盒子）《星系拓荒者》！据说超级耗时间，一局能玩两三个小时，正好！'],
        ['小方', '（指着另一个）《密室之谜：合作逃生》版，这个也不错，需要动脑子配合。'],
        ['方方', '（摇头）不行，那个太烧脑了，路上玩累了怎么办？'],
        ['方方', '（眼睛一亮）哎，看这个！《疯狂零食拍卖会》，边玩边吃零食设定，多应景！'],
        ['小方', '还有这个《极速列车》！主题都契合！'],
        ['方方', '（又抽出一盒）我感觉这个《∩U O》挺不错的！合家欢典型啊！'],
        { name: '旁白', text: '两人叽叽喳喳，争论比较。', opts: [
          { t: '坚持要《密室之谜》', go: 'a' },
          { t: '同意《疯狂零食拍卖会》', go: 'b' },
          { t: '提议各退一步', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（妥协）行行行，那再拿一个轻松的。', next: 'z' },
        { tag: 'b', name: '方方', text: '（大喜）有品位！', next: 'z' },
        { tag: 'c', name: '方方', text: '（想了想）那就《极速列车》+《疯狂零食拍卖会》+《元素召唤》！', next: 'z' },
        { tag: 'z', name: '旁白', text: '最终在“旅途欢乐”和“策略深度”之间达成了微妙平衡。方方还眼疾手快拿了两副防水扑克牌和一套便携旅行象棋：“有备无患！”' }
      ]),
      U('leisure', '重头戏——零食采购', '目标明确：耐储存、口味多、分享方便、不易弄脏手和环境。', [
        ['旁白', '膨化食品拿了几种经典口味，独立包装的小蛋糕、肉脯、果干塞了一大把。'],
        ['方方', '（坚持）超大包的辣味海苔脆！还有酸奶油洋葱圈！'],
        ['小方', '（往车里放）独立包装的果汁软糖，还有巧克力威化。'],
        ['方方', '（冲向冷饮柜）饮料！饮料！'],
        ['旁白', '碳酸饮料拿了几罐，各种口味的果汁、茶饮料、运动饮料也挑了不少。'],
        ['方方', '（举起两瓶亮蓝色、气泡十足的“海洋之星”）这个必须多拿！路上爽！'],
        { name: '旁白', text: '你——', opts: [
          { t: '拿几瓶柠檬苏打水', go: 'a' },
          { t: '拿无糖茶', go: 'b' },
          { t: '也拿一瓶“海洋之星”', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（撇嘴）清爽派。', next: 'z' },
        { tag: 'b', name: '方方', text: '（摇头）你真是老人家的口味。', next: 'z' },
        { tag: 'c', name: '方方', text: '（立刻）这就对了！', next: 'z' },
        { tag: 'z', name: '旁白', text: '就在你们觉得差不多时，你瞥见了角落里的“旅行食品”专区。' }
      ]),
      U('leisure', '货架上摆着自热火锅、自热米饭', '甚至还有包装上画着诱人图样的速食臭豆腐。', [
        ['小方', '（声音都激动得变调了）方方！看这个！'],
        ['方方', '（凑过来，眼睛也直了）自热火锅？！还有臭豆腐？列车上……能吃这个吗？'],
        ['旁白', '通知上只说了非汤水类零食，这个好像有点擦边。'],
        ['旁白', '两个小方对着那些散发着“禁忌诱惑”的包装，进行了短暂而激烈的思想斗争。'],
        ['旁白', '对美食的向往，和对“二十小时旅途需要大餐慰藉”的合理想象，压倒了对可能违反规定的微小担忧。'],
        ['方方', '（率先伸手）拿！少拿一点！万一列车饭不好吃呢？'],
        { name: '旁白', text: '他拿了一盒麻辣牛肉自热火锅和一盒番茄牛腩自热米饭。', opts: [
          { t: '“那我也拿一盒菌菇的。”', go: 'a' },
          { t: '先去拿那盒臭豆腐', go: 'b' },
          { t: '紧张地看四周有没有老师', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你的手有点抖，既紧张又兴奋。', next: 'z' },
        { tag: 'b', name: '方方', text: '（小声）这个……真要拿？', next: 'z' },
        { tag: 'c', name: '方方', text: '（也压低声音）没人。快。', next: 'z' },
        { tag: 'z', name: '旁白', text: '“这个臭豆腐，闻着香，拿一盒尝尝？”' }
      ]),
      U('leisure', '结账时，收银员都笑了', '“小朋友，这是要去野营还是搬家啊？”', [
        ['旁白', '两人嘿嘿傻笑，看着长长的账单，虽然肉痛，但更多是满足。'],
        ['旁白', '分装时，他们把自热食品深深埋在其他零食下面，像藏匿宝藏。'],
        ['方方', '（一边塞一边小声）最底下。再压两包薯片。'],
        ['小方', '（也小声）会不会被查？'],
        ['方方', '（想了想）不会。老师只查有没有带违禁品。'],
        ['小方', '（心想）自热火锅算违禁品吗。', 'thought'],
        { name: '旁白', text: '你把袋子口扎紧。', opts: [
          { t: '拍了拍袋子', go: 'a' },
          { t: '还是有点心虚', go: 'b' },
          { t: '换了个袋子装', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（满意）完美。', next: 'z' },
        { tag: 'b', name: '方方', text: '（看出来了）兄弟，放松。', next: 'z' },
        { tag: 'c', name: '方方', text: '（不解）干嘛？', next: 'z' },
        { tag: 'z', name: '方方', text: '第二站，数码港！' }
      ]),
      U('digital', '通讯配件店：便携 WiFi 蛋', '方方目标明确。', [
        ['方方', '（指着一款标着“超长续航、多设备连接”的）就这个！路上四个人联机打游戏，看电影，全靠它了！'],
        ['旁白', '接着是充电宝。在容量和便携性之间，你们再次纠结。'],
        ['方方', '（指着一个像块小砖头、标称五万毫安的巨无霸）这个！'],
        ['小方', '（坚决否决）你是去研学还是去举重？拿这个大的，不如多带两个轻的！'],
        ['旁白', '最终，你们一人挑了一个两万毫安、支持快充、体积还算小巧的充电宝。'],
        ['旁白', '你还特意买了那种一头有三个接口的充电线，可以同时给手机和充电宝充电。'],
        { name: '旁白', text: '方方还在看那个“小砖头”。', opts: [
          { t: '把他拉走', go: 'a' },
          { t: '让他自己掂一掂', go: 'b' },
          { t: '说：你背包已经快炸了', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（被拉着走）我就看看！', next: 'z' },
        { tag: 'b', name: '方方', text: '（掂了掂，皱眉）……好像是有点沉。', next: 'z' },
        { tag: 'c', name: '方方', text: '（看了看自己的包）……那算了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '走过展示区时，你看着那排轻薄笔记本，突发奇想。' }
      ]),
      U('digital', '“要不要……把我那台台式机拆了扛过去？”', '你小声说。', [
        ['方方', '（用看傻子的眼神）大哥，你清醒一点！'],
        ['方方', '那是二十小时火车，不是搬家货车！你电脑机箱是能塞进背包还是能顶在头上？'],
        ['方方', '带个手机，顶多再加个平板，够了！'],
        ['方方', '酒店屏幕再大，也是给你看看资料用的，你还真想在那打大型游戏啊？'],
        ['旁白', '你想起自己那台笨重的机箱，讪讪地放弃了这不切实际的幻想。'],
        ['旁白', '不过，在路过摄影器材区时，你被一个手持手机云台吸引了。小巧的金属结构，可以稳稳夹住手机。'],
        { name: '旁白', text: '“这个好！”你拿起来比划。', opts: [
          { t: '试试它的稳定性', go: 'a' },
          { t: '问方方：贵吗？', go: 'b' },
          { t: '直接放进购物篮', go: 'c' }
        ] },
        { tag: 'a', name: '小方', text: '路上拍窗外的风景，拍海底隧道，拍我们玩的样子，回去说不定能用我电脑剪个小视频，vlog 什么的。', next: 'z' },
        { tag: 'b', name: '方方', text: '（看了看价格，咂咂嘴）你还会剪视频？', next: 'z' },
        { tag: 'c', name: '方方', text: '（看）哟，决心挺大。', next: 'z' },
        { tag: 'z', name: '小方', text: '学呗！电脑都有了。', kind: 'say' }
      ]),
      U('homefront', '走出数码港，背包和手提袋都沉甸甸的', '心里却是满满的踏实和期待。', [
        ['旁白', '方方甚至不知从哪里摸出两张清单，一项项核对打钩。'],
        ['方方', '桌游，√；零食饮料，√；充电宝数据线，√；便携 WiFi，√；手机云台，√；湿巾垃圾袋眼罩耳塞……这些我妈给我塞了。齐活！'],
        ['旁白', '周日下午，最后的检查。'],
        ['旁白', '你把充得满满的电的充电宝、塞得鼓鼓囊囊的零食袋、精心挑选的桌游、崭新的手机云台，一样样放进背包。'],
        ['妈妈', '（又往包里塞了一小包常用药和几个独立包装的口罩）出门在外，备着点。'],
        ['小方', '（点头）知道了。', 'say'],
        { name: '旁白', text: '这个周末，在甜蜜焦灼的等待和充实忙碌的准备中，飞快溜走。', opts: [
          { t: '睡前又把清单看了一遍', go: 'a' },
          { t: '早早就躺下了', go: 'b' },
          { t: '给方方发了条“明天见”', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '每一项后面都打了钩。你才安心关灯。', next: 'z' },
        { tag: 'b', name: '旁白', text: '躺下之后，眼睛却一直睁着。', next: 'z' },
        { tag: 'c', name: '方方', text: '（秒回）明天见！别迟到！', next: 'z' },
        { tag: 'z', name: '旁白', text: '周一清晨，天边刚泛起鱼肚白。' }
      ]),
      U('schoolyard', '方岛学院小学分部的操场，已经变成了欢乐的海洋', '五年级五百个学生，背着鼓鼓囊囊的背包，拖着小型行李箱。', [
        ['旁白', '像一群即将迁徙的、兴奋过度的候鸟。'],
        ['旁白', '家长们围在栏杆外，叮嘱声、告别声、笑声混成一片。'],
        ['妈妈', '（在栏杆外）衣服穿够没有？'],
        ['方琪', '（被妈妈抱着，用力挥手）哥哥！给我带云！'],
        ['小方', '（也挥手）云带不回来！', 'say'],
        ['旁白', '校长简短讲话后，大家按照班级顺序，登上了早已等候在外的十几辆大型豪华巴士。'],
        { name: '旁白', text: '你和方方坐在一起，透过车窗朝外挥手。', opts: [
          { t: '朝妈妈和方琪挥手', go: 'a' },
          { t: '把脸贴在车窗上', go: 'b' },
          { t: '回头看操场', go: 'c' }
        ] },
        { tag: 'a', name: '方琪', text: '（在栏杆外跳）哥哥再见！', next: 'z' },
        { tag: 'b', name: '方方', text: '（也贴过来）让让，我也看看。', next: 'z' },
        { tag: 'c', name: '旁白', text: '操场上的人群越来越小。', next: 'z' },
        { tag: 'z', name: '旁白', text: '巴士启动，驶向方岛中央车站。' }
      ]),
      U('station', '再一次来到这座宏伟如水晶宫殿的车站', '心情却与初次抵达时截然不同。', [
        ['旁白', '那时是陌生与不安，现在则是轻车熟路，带着主人般的从容和旅行者的兴奋。'],
        ['旁白', '五百人的队伍在老师引导下，有序地通过专用通道，来到一个平时不对外开放的站台。'],
        ['旁白', '然后，你们看到了那列静静卧在透明真空管道内的“新生号”专列。'],
        ['旁白', '它比平常的客运列车更长，流线型的银色车身上，漆着“方岛-天空王国新城研学专列”的醒目字样。'],
        ['旁白', '更重要的是，透过管道和车体窗户，能隐约看到内部似乎不是寻常的一排排座位，而是一个个独立的、带有门户的小隔间。'],
        ['同学', '哇，这车好长！'],
        ['同学', '里面好像是一个个小房间？'],
        { name: '旁白', text: '方方撇撇嘴，一副“我早就知道”的样子。', opts: [
          { t: '扒在隔离护栏边看', go: 'a' },
          { t: '问方方：你早就知道？', go: 'b' },
          { t: '看那行字', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你努力想看清内部结构。上次来方岛坐的是普通座，绝没有这种“小房间”的感觉。', next: 'z' },
        { tag: 'b', name: '方方', text: '（眼神飘忽）……猜的。', next: 'z' },
        { tag: 'c', name: '旁白', text: '“方岛-天空王国新城研学专列”。字是新的，漆得很亮。', next: 'z' },
        { tag: 'z', name: '旁白', text: '登车流程开始了。' }
      ]),
      U('station', '站台与列车之间的透明管道外壁缓缓滑开', '露出后面一层几乎看不见的、坚韧的透明薄膜。', [
        ['旁白', '列车对应位置的车门也打开了。'],
        ['旁白', '在老师指挥下，学生们依次快速穿过那层薄膜。'],
        ['旁白', '瞬间有种穿过柔软水膜的错觉，但没有任何气流或声音变化。'],
        ['旁白', '一进去，你和方方就愣住了。'],
        ['旁白', '车厢内部通道并不宽，两侧是一扇扇关闭的、印有房间号的小门。'],
        ['方方', '（小声）这哪里是列车车厢，分明像是高级旅馆的走廊！'],
        { name: '旁白', text: '老师拿着名单，快速分配。', opts: [
          { t: '竖起耳朵听', go: 'a' },
          { t: '紧张地攥着车票卡', go: 'b' },
          { t: '和方方对视', go: 'c' }
        ] },
        { tag: 'a', name: '老师', text: '小方，方方，张文欣，王涛，你们四个，7 号包间。', next: 'z' },
        { tag: 'b', name: '旁白', text: '卡套被攥得有点热。', next: 'z' },
        { tag: 'c', name: '方方', text: '（用口型）七号。', next: 'z' },
        { tag: 'z', name: '旁白', text: '找到 7 号门，用电子车票卡一刷，“嘀”一声，门向侧方滑开。' }
      ]),
      U('station', '“我的天……”方方第一个挤进去', '大约六七平方米的独立包间。', [
        ['旁白', '两侧是宽敞柔软的、可调节成半躺甚至近乎平躺的座椅，中间是一张固定的小桌板。'],
        ['旁白', '最令人惊喜的是，座椅上方还有类似火车卧铺的上铺，不过不是床，而是同样舒适的座椅，有独立的安全带和折叠小桌板。'],
        ['旁白', '这个四人包间，是“上下铺”结构，每边上下各一个座位。'],
        ['旁白', '窗户宽大明亮，头顶有可调节的阅读灯和空调出风口。'],
        ['旁白', '小桌板下方有电源插座和 USB 充电口。'],
        ['王涛', '（直接爬上靠窗的上铺，欢呼）上面视野更好！'],
        { name: '旁白', text: '方方抢了下铺，说方便拿东西。', opts: [
          { t: '也抢上铺', go: 'a' },
          { t: '让给小张，自己坐方方上面', go: 'b' },
          { t: '先把行李放好', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（在下铺）行，我在下面接应。', next: 'z' },
        { tag: 'b', name: '张文欣', text: '（文静地笑了一下）谢谢。', next: 'z' },
        { tag: 'c', name: '旁白', text: '四个人的箱子塞进架子里，居然刚好。', next: 'z' },
        { tag: 'z', name: '小方', text: '（摸着柔软座椅）我还以为就跟来的时候一样，是大通舱呢！', kind: 'say' }
      ]),
      U('station', '方方已经开始从背包里往外掏零食', '摆在中间小桌板上。', [
        ['方方', '（笃定）这肯定是研学福利！快，把好吃的都拿出来，共享！'],
        ['旁白', '很快，小桌板上就堆起了零食小山。'],
        ['旁白', '列车缓缓启动，加速，平稳得几乎感觉不到。窗外，方岛的城市风光开始向后飞掠。'],
        ['方方', '（迫不及待地拿出便携 WiFi 蛋开机，连上）信号满格！'],
        ['旁白', '他和小方、王涛立刻用手机联机，玩起了之前下载好的一个太空对战小游戏，大呼小叫。'],
        ['旁白', '小张则戴上耳机，靠在窗边看起了提前下载好的电子书。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '加入游戏', go: 'a' },
          { t: '先拍一张包间的照片', go: 'b' },
          { t: '看窗外的城市', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（大喊）左边！左边有敌人！', next: 'z' },
        { tag: 'b', name: '方方', text: '（抽空）发给方琪？', next: 'z' },
        { tag: 'c', name: '旁白', text: '熟悉的街区一块一块往后退。你忽然觉得，这一次看它，心情不一样。', next: 'z' },
        { tag: 'z', name: '旁白', text: '不知不觉，列车驶入了那段著名的海底隧道。' }
      ]),
      U('station', '幽蓝的海水，摇曳的光柱，奇形怪状的鱼儿', '还有慢吞吞的海龟。', [
        ['旁白', '虽然都见过，但四个人还是忍不住凑到窗边。'],
        ['王涛', '（贴着玻璃）那只！那只大的！'],
        ['小张', '（也放下书，看了一会儿）'],
        ['旁白', '你赶紧拿出手机，夹在云台上，尝试拍摄。'],
        ['旁白', '画面果然稳定多了。'],
        ['小方', '（心想）回去剪辑的素材，有了。', 'thought'],
        { name: '旁白', text: '你要拍什么？', opts: [
          { t: '拍那只海龟', go: 'a' },
          { t: '拍远处游过的鱼群', go: 'b' },
          { t: '把镜头转向三个同伴', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '它划得很慢，像不知道自己正被看着。', next: 'z' },
        { tag: 'b', name: '旁白', text: '一群银色的鱼被车灯惊起，像碎银子一样散开。', next: 'z' },
        { tag: 'c', name: '方方', text: '（立刻摆姿势）拍帅一点！', next: 'z' },
        { tag: 'z', name: '旁白', text: '列车提供了简单的午餐盒饭。' }
      ]),
      U('station', '打开盒饭：照烧鸡排、清炒蔬菜、米饭、一小份水果', '味道……还行，就是清淡了点。', [
        ['旁白', '方方吃了一口，就撇着嘴去掏自己的零食了。'],
        ['方方', '果然还是得靠我们自己储备。'],
        ['旁白', '漫长旅途，时间在游戏、电影、看书、聊天、吃零食中一点点消磨。'],
        ['旁白', '方方带来的各种饮料派上了大用场，尤其是他钟爱的“海洋之星”，几乎每隔一会儿就要喝几口。'],
        ['旁白', '你也跟着喝了不少果汁和茶饮。'],
        ['旁白', '很快，你们就发现了问题——摄入液体过多，加上列车平稳，几乎没什么运动消耗。'],
        { name: '旁白', text: '于是，7 号包间出现了规律性的“换岗”景象。', opts: [
          { t: '第一个起身去卫生间', go: 'a' },
          { t: '数一数这是第几次', go: 'b' },
          { t: '笑着看方方', go: 'c' }
        ] },
        { tag: 'a', name: '王涛', text: '（笑）饮料循环系统测试，第一轮。', next: 'z' },
        { tag: 'b', name: '旁白', text: '下午第三次。你觉得快成卫生间常客了。', next: 'z' },
        { tag: 'c', name: '方方', text: '（站起来）让让，我也去。', next: 'z' },
        { tag: 'z', name: '旁白', text: '下午和傍晚，你们玩起了桌游。' }
      ]),
      U('station', '《极速列车》玩得大呼过瘾', '《疯狂零食拍卖会》更是把包间气氛推向高潮。', [
        ['旁白', '用虚拟货币竞拍真实的零食，策略和运气交织，笑声不断。'],
        ['方方', '（举牌）三块巧克力，换那包海苔脆！'],
        ['王涛', '（加价）四块！'],
        ['小张', '（安静地举牌，然后赢走了那包果干）'],
        ['旁白', '窗外的景色从海洋变为天空，云层越来越厚。'],
        ['旁白', '夜幕降临，列车穿行在云海之上。'],
        { name: '旁白', text: '窗外是深紫色的夜空和下方无垠的、在月光下泛着银辉的云毯。', opts: [
          { t: '拿云台拍下这一幕', go: 'a' },
          { t: '叫大家来看', go: 'b' },
          { t: '贴近玻璃，看很久', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '画面稳定得像一帧静止的画。', next: 'z' },
        { tag: 'b', name: '方方', text: '（挤过来，安静了两秒）……哇。', next: 'z' },
        { tag: 'c', name: '旁白', text: '云在下面慢慢流，像一片没有边的银色的海。', next: 'z' },
        { tag: 'z', name: '旁白', text: '大概晚上九点多，玩了几乎一天游戏的四人，肚子开始咕咕叫。' }
      ]),
      U('station', '列车提供的晚餐依旧是中规中矩的盒饭', '看着那清淡的菜色，又看看被藏在行李深处的“宝藏”。', [
        ['旁白', '三个男孩和一个安静看着他们的女孩小张，交换了一个心照不宣的眼神。'],
        ['方方', '（压低声音，眼睛瞟向背包）要不……我们……把那个……解决了？'],
        ['小张', '（有些担心）在车上……吃自热火锅？味道会不会太大？'],
        ['王涛', '（咽了口口水，不知是馋的还是吓的）臭豆腐更夸张吧……'],
        ['小方', '（心跳有点快，但兴奋更多）我们小心点，快点吃，把通风开大点！'],
        ['旁白', '你拿出那盒菌菇自热火锅，方方拿出麻辣牛肉的，王涛贡献了他的番茄牛腩自热米饭。'],
        { name: '旁白', text: '而那份“灵魂”臭豆腐，被一致决定由“罪魁祸首”你负责。', opts: [
          { t: '“凭什么是我？”', go: 'a' },
          { t: '认命地把它拿出来', go: 'b' },
          { t: '先把通风开到最大', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（理直气壮）你提议的！', next: 'z' },
        { tag: 'b', name: '小张', text: '（默默戴上了口罩，但眼睛也好奇地盯着）', next: 'z' },
        { tag: 'c', name: '方方', text: '（手忙脚乱）对！开到最大！', next: 'z' },
        { tag: 'z', name: '旁白', text: '做贼心虚般，你们按照说明操作。' }
      ]),
      U('station', '撕开包装，放入食材包，加水，放发热包', '迅速合上盖子。', [
        ['旁白', '小小的包间里，立刻响起了轻微的“咕嘟”声和热气蒸腾的声音。'],
        ['旁白', '那盒臭豆腐一打开，一股独特而浓郁的气味瞬间弥漫开来。'],
        ['王涛', '（小声）完了完了。'],
        ['旁白', '等待的几分钟格外漫长。你们屏息凝神，侧耳倾听走廊外的动静。'],
        ['旁白', '幸好，走廊一直安静。'],
        ['旁白', '时间到！掀开盖子——'],
        { name: '旁白', text: '麻辣鲜香、菌菇醇厚、番茄酸甜的霸道香气，混合着那股“不可言说”的浓烈气味，轰然充满整个小包间！', opts: [
          { t: '深吸一口气', go: 'a' },
          { t: '先夹那口臭豆腐', go: 'b' },
          { t: '招呼大家快吃', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（眼睛都亮了）值了！', next: 'z' },
        { tag: 'b', name: '旁白', text: '闻着臭，吃着香。你的味蕾像被点亮了。', next: 'z' },
        { tag: 'c', name: '王涛', text: '（变魔术般拿出一叠一次性塑料碗和杯子）早有准备！', next: 'z' },
        { tag: 'z', name: '旁白', text: '没有椅子，大家就或坐或靠在各自的铺位边，捧着碗，吃得嘶嘶哈哈，满头冒汗。' }
      ]),
      U('station', '最后一口食物下肚', '空盒子被迅速塞进密封袋，扎紧，塞回背包最底层。', [
        ['旁白', '包间里的味道一时半会儿散不去，但混合了列车本身的空调新风，似乎也没那么明显了。'],
        ['旁白', '四人互相看看对方油光光的嘴巴和满足又带着点调皮坏笑的脸，忍不住都乐了。'],
        ['小张', '（摘下口罩，小声）……那个菌菇锅里的粉丝，还挺好吃。'],
        ['方方', '（得意）我说什么来着！'],
        ['旁白', '这顿深夜的“火锅派对”，成了漫长旅途中最高光、最刺激、也最温暖的记忆点。'],
        ['旁白', '吃饱喝足，倦意袭来。看看时间，已是夜里十一点多，距离抵达还有不到五小时。'],
        { name: '旁白', text: '你爬回自己的铺位。', opts: [
          { t: '把手机里的素材翻一遍', go: 'a' },
          { t: '看着窗外的云海', go: 'b' },
          { t: '小声跟方方说：值了', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '海龟、鱼群、云海、三张油光光的脸。你一张张看过去。', next: 'z' },
        { tag: 'b', name: '旁白', text: '月光下的云海明暗交替，像一条流动的河。', next: 'z' },
        { tag: 'c', name: '方方', text: '（含含糊糊，已经快睡着了）……值。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）这二十小时，一点也不漫长。甚至希望它能再久一点。', kind: 'thought' }
      ])
    ],
    end: [['旁白', '带着对那顿“违规”盛宴的小小窃喜，和对即将抵达的新城的无限憧憬。'], ['小方', '梦中，似乎有璀璨的灯火，和熟悉又陌生的云端街道，在向他招手。', 'thought']]
  });

  // —— 天空王国：传送到指定局部坐标（lx / ly / lz 是天空城局部坐标）——
  function skyTo(lx, ly, lz, ry) {
    return function () {
      var P = XF.player; if (!P) return;
      P.teleport(6200 + lx, 320 + ly, 2400 + lz, ry === undefined ? Math.PI : ry, true);
      if (P.snapCamera) P.snapCamera();
    };
  }
  function skyGateOpen() {
    var SK = XF.world && XF.world.skycity;
    if (SK && SK.openGate) SK.openGate();
  }

  ch({ t: '云巅之光', sub: '新生号到站 · 新城枢纽 · 504', time: [4, 55], wx: 'sunny', start: 'skyPlat', reward: 150,
    introText: '二十小时的云上列车，到站了',
    intro: [
      ['旁白', '凌晨四点五十五分，新城枢纽站的灯光是模拟晨雾的冷白色。'],
      ['旁白', '五百个五年级学生像一条疲惫却仍然兴奋的彩色溪流，从「新生号」一节节包间的滑门里淌出来。'],
      ['林老师', '（举着荧光指挥棒，压低声音）跟紧队伍，看齐前面班级的背心颜色，不要掉队。'],
      ['小方', '（心想）二十小时。真的到了。']
    ],
    steps: [
      U('skyPlat', '走下新生号列车', '跟着人流走下站台，踩在新城的地面上', '站台在 2F，人很多，别掉队。', [
        ['旁白', '站台上没有风。空气清冽，带着一种高海拔特有的纯净与微凉。'],
        ['旁白', '仔细闻，还有一点新刷油漆和清洁剂混在一起的、属于「崭新」的味道。'],
        ['方方', '（背着比上车时更沉的包，打了个长长的哈欠）到了到了！我腿都坐麻了。'],
        ['王涛', '（拖着箱子）这地面……亮得能照出人影。'],
        ['小张', '（小声）指示牌写得很清楚，出站往南。'],
        ['旁白', '站台边一排青蓝色的指示灯，把每个人的影子都拉得很长。'],
        ['方方', '（忽然来了精神）楼梯！我先下去占位置！'],
        ['旁白', '他拖着箱子小跑了两步，又被队伍拦住，只好回头冲你挤眉弄眼。'],
        { name: '旁白', text: '队伍开始往前挪。你要——', opts: [
          { t: '跟上队伍，别让方方跑丢', go: 'a' },
          { t: '回头看一眼载了你们二十小时的那列车', go: 'b' },
          { t: '低头检查背包有没有漏东西', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你快步追上去，正好在他拐错方向前把他拽回队伍。', next: 'z' },
        { tag: 'b', name: '旁白', text: '银白色的车身安静地停在站台边，像一头刚刚睡着的、很长的兽。', next: 'z' },
        { tag: 'c', name: '旁白', text: '拉链、车票、充电宝，都在。你这才放心地跟上人流。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）这里的一切都太干净了，干净得让人不敢大声说话。', kind: 'thought' }
      ]),
      G('skyEsc', '跟着队伍走到站台北端的楼梯口', '两条扶梯只上不下，走中间的普通楼梯。'),
      U('skyEsc', '从中间的楼梯下到一层站厅', '四十五级台阶，一级一级往下走', '旁边两条扶梯是上行的，一直在往站台送人。', [
        ['旁白', '台阶很宽，一次能并排走五六个人。每一级的边缘都嵌着一条浅灰色的防滑条。'],
        ['旁白', '旁边的扶梯一直在往上走，空着，一节一节从下面升上来。'],
        ['方方', '（扶着栏杆往下看）这大厅也太大了吧。'],
        ['旁白', '站厅挑高十几米，屋顶是一整片弧形桁架，吊牌一排排挂在下面：便利店、纪念品、服务中心。'],
        ['王涛', '（指着左边）那边有便利店，等下有时间买水吗？'],
        ['小张', '（翻着研学手册）老师说直接去广场上车，酒店有配早餐。'],
        ['小方', '（心想）凌晨五点，便利店的灯还亮着。这里的人是不睡觉的吗。'],
        ['方方', '（忽然）哎！你看那个大屏！'],
        ['旁白', '大屏上，白色的城市浮在云上，一座透明廊桥从画面左边横穿到右边。'],
        { name: '旁白', text: '方方仰着头，嘴巴微微张着。你要——', opts: [
          { t: '“下面就是海吧。”', go: 'a' },
          { t: '“别看了，跟不上队了。”', go: 'b' },
          { t: '拿手机拍下那段宣传片', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（认真地想了想）那要是掉下去……（自己先打了个寒战）算了别说了。', next: 'z' },
        { tag: 'b', name: '方方', text: '（一把抓住你的袖子）走走走，走走走。', next: 'z' },
        { tag: 'c', name: '旁白', text: '屏幕里的城市比眼前小得多，也假得多。你拍了两秒就放下了手。', next: 'z' },
        { tag: 'z', name: '旁白', text: '楼梯拐角处，志愿者举着「研学团」的牌子。人工通道的闸门已经抬起来了。', cb: skyGateOpen }
      ]),
      V('skyGate', '跟着老师从团体通道出闸', '闸机在站厅北侧。', '十几台闸机的红灯一排排亮着，旁边的人工通道开着，志愿者一边招手一边喊「往这边」。'),
      G('skyPlaza', '穿过站厅，走出玻璃幕墙的大门', '大门在南侧，门外就是站前广场。'),
      U('skyPlaza', '在站前广场上抬头看', '清冷的、泛着鱼肚白的晨光扑面而来', '广场很大，正对着车站大门。', [
        ['旁白', '走出大门的一瞬间，清冷的、泛着鱼肚白的晨光扑面而来。'],
        ['旁白', '广场边缘就是云海。云在脚下慢慢地翻，像有人在下面轻轻搅一锅牛奶。'],
        ['方方', '（把手插进兜里）风是冷的，可是云看着是软的。'],
        ['王涛', '（举着手机）这拍不出来啊。拍出来像假的。'],
        ['小张', '（轻声）本来就是真的。'],
        ['旁白', '远处几座浮岛用透明的廊桥连着，桥上有小小的灯，一格一格亮过去。'],
        ['林老师', '（站在队伍最前面）按班级顺序上车，行李放行李舱，二十分钟到酒店。'],
        ['方方', '（推你一把）快走快走，我要抢靠窗的位置！'],
        { name: '旁白', text: '上车前，你回头看了一眼——', opts: [
          { t: '那座晶莹剔透的车站', go: 'a' },
          { t: '脚下的云海', go: 'b' },
          { t: '远处那片浮岛', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '玻璃幕墙把晨光折成一片一片，像一块立着的、正在慢慢融化的冰。', next: 'z' },
        { tag: 'b', name: '旁白', text: '云海一直在动。可你看久了，又觉得它一动不动。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你不确定那是不是旧日的天空王国。它们太新了。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）新城的清晨很安静。安静得能听见大巴引擎低低地响。', kind: 'thought' }
      ]),
      U('skyBus', '登上接驳大巴，靠着窗坐下', '二十分钟车程，穿过还在沉睡的新城', '大巴停在弧形的候车廊下。', [
        ['旁白', '车门「嗤」地合上。车子驶入还在沉睡的新城街道。'],
        ['旁白', '路灯还没熄，橘黄色的光晕勾出笔直的街和两边建筑新颖的轮廓。'],
        ['方方', '（把额头贴在微凉的窗上）有人晨跑诶。凌晨五点跑步，他们是铁做的吗？'],
        ['小方', '（心想）方岛的凌晨是海浪声。这里的凌晨是……安静。'],
        ['旁白', '偶尔有清洁车无声地滑过去。城市像一个刚睡着的巨人。'],
        ['王涛', '（已经睡着了，脑袋一点一点）'],
        ['小张', '（翻着研学手册）上面写，云巅之光酒店是新城第一批建成的建筑。'],
        ['方方', '（小声）小方，你说……这里的人会不会也早上挤地铁？'],
        ['小方', '（想了想）应该有吧。哪儿的人都要上班。'],
        ['方方', '（笑）那就好，那我就放心了。'],
        { name: '旁白', text: '二十分钟，你怎么过？', opts: [
          { t: '看着窗外一路数红绿灯', go: 'a' },
          { t: '眯一会儿', go: 'b' },
          { t: '和方方低声聊新城的房子', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你数到第十七个的时候，车拐了最后一个弯。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你闭上眼，脑子里还是云海在翻。', next: 'z' },
        { tag: 'c', name: '方方', text: '（认真地）我以后要住那种带阳台的，能看见云。', next: 'z' },
        { tag: 'z', name: '旁白', text: '大约二十分钟后，车停了。车窗外，几片白色的、弧度优美的贝壳叠在一起。', cb: skyTo(-130, 0.12, 200, Math.PI) }
      ]),
      U('skyHotelDoor', '抬头看那几片白色的贝壳', '在「云巅之光酒店」的招牌下站了一会儿', '酒店门口，广场中间有个大型喷泉水景。', [
        ['旁白', '那栋建筑不像方岛的摩天楼。它更像几片大小不一的、弧度优美的白色贝壳交错叠着。'],
        ['旁白', '表面是哑光材质，在凌晨的天光下泛起一层很柔的光。'],
        ['方方', '（仰着头，嘴巴张开）……这酒店是活的吧？我怎么觉得它在呼吸。'],
        ['小方', '（心想）贝壳。海边的东西，被搬到了云上。'],
        ['旁白', '建筑中上部，几个发光的艺术字横在那里：云巅之光酒店。'],
        ['王涛', '（举着手机拍）这比宣传片好看多了。'],
        ['小张', '（轻声念了一遍）云巅之光。'],
        ['旁白', '广场中间的喷泉很轻地响着，像有人在很远的地方翻书。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“走了，先去放行李。”', go: 'a' },
          { t: '“你说，这楼怎么站得稳？”', go: 'b' },
          { t: '拍一张，发给妈妈', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（不情愿地收回目光）好吧好吧，反正要住四天。', next: 'z' },
        { tag: 'b', name: '方方', text: '（一本正经）底下肯定有很粗的柱子。或者……它其实是浮着的？', next: 'z' },
        { tag: 'c', name: '旁白', text: '你按下发送。方岛那边应该还是深夜，她明天早上才会看到。', next: 'z' },
        { tag: 'z', name: '旁白', text: '队伍往自动门走。门无声地滑开，一股雪松和臭氧的清新味道涌出来。' }
      ]),
      U('skyFrontDesk', '在大堂按班级排队领房卡', '轮到你的时候，前台递来一张黑色的卡片', '前台在大堂北侧。', [
        ['旁白', '大堂挑高惊人。白色、浅灰、暗蓝色，流动的光带在上面缓缓变幻着星云的图案。'],
        ['方方', '（深吸一口气）这味儿……比我们家洗衣液高级多了。'],
        ['旁白', '名单早就排好了，两人一间。轮到你的时候，前台把一张卡片推过来。'],
        ['旁白', '卡片触感温润，上面印着「504」，还有一朵抽象的云和几颗星。'],
        ['前台', '（笑着）电梯在右手边。五楼，走廊尽头。'],
        ['方方', '（一把抢过去看）504！五楼！走走走！'],
        ['小张', '（在旁边小声）我们是 506。晚上可以来找你们吗？'],
        ['王涛', '（已经靠着柱子打哈欠）我先上去了……'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“506 随时来。”', go: 'a' },
          { t: '“先把行李放好再说。”', go: 'b' },
          { t: '什么都不说，跟着方方跑', go: 'c' }
        ] },
        { tag: 'a', name: '小张', text: '（笑了一下，把手册抱在怀里）那我洗完澡就来。', next: 'z' },
        { tag: 'b', name: '小张', text: '嗯，也是。那我先回房了。', next: 'z' },
        { tag: 'c', name: '旁白', text: '方方已经拖着箱子冲出去五米远了，还回头喊你快点。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）房卡是温的。像刚从谁手里接过来。', kind: 'thought' }
      ]),
      G('skyLift', '拖着行李走到大堂东侧的客房电梯', '电梯门口亮着青色的光。'),
      S([
        ['旁白', '电梯很快。门开的时候「叮」一声，很轻。'],
        ['旁白', '走廊铺着厚厚的地毯，两个人的脚步声被吸得一干二净。'],
        ['方方', '（把房卡贴上感应区）嘀——'],
        ['旁白', '绿灯亮起，门自动向内弹开一条缝。'],
        ['方方', '（一把推开门）我先看！'],
        { name: '旁白', text: '门开了。两个人同时「哇」出了声。', cb: skyTo(-147, 20.9, 147, Math.PI) }
      ], '上到五楼，推开 504 的门'),
      U('skyRoomPod', '研究那个双层睡眠舱', '靠落地窗的、流线型的白色大模块', '房间中央那一大块。', [
        ['旁白', '它不是上下铺铁架床。它是一个整体的、流线型白色模块，上下两层各自挂着一道深灰色遮光帘。'],
        ['旁白', '上铺不用爬梯子，是一组带隐藏扶手的弧形楼梯，踏板下面有柔和的感应夜灯。'],
        ['方方', '（一把拉开下铺的帘子，扑进门口的豆袋沙发）这沙发绝了！'],
        ['旁白', '帘子一拉上，就是一个私密的小空间。内侧壁嵌着呼吸灯带，此刻是幽蓝色的微光。'],
        ['小方', '（踩着弧形楼梯钻进上铺）……'],
        ['旁白', '床垫比想象中软。床尾是一块单向玻璃，从上铺能看见下面整个房间，和窗外的城市。'],
        ['方方', '（在下面喊）小方！快下来看！这屏幕能连！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '先躺一会儿，试试床', go: 'a' },
          { t: '立刻下去看大屏', go: 'b' },
          { t: '把帘子拉上，感受一下', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你一躺下就不想动了。二十小时的疲惫像潮水一样漫上来。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你踩着弧形楼梯下来，最后一级差点踩空。', next: 'z' },
        { tag: 'c', name: '旁白', text: '外面的一切都被隔开了。只剩呼吸灯的蓝光，和你自己的心跳。', next: 'z' },
        { tag: 'z', name: '方方', text: '（在下铺里，声音闷闷的）我宣布，这床归我了。' }
      ]),
      U('skyRoomDesk', '坐到书桌前，研究那两块曲面屏', '把大屏接上，远控家里的电脑', '书桌在上铺底下。', [
        ['旁白', '桌子很宽，两把人体工学椅。桌上并排固定着两块超薄曲面屏，下面是一排接口。'],
        ['方方', '（已经掏出数据线）有 HDMI，有 Type-C，还有几个我都不认识的。'],
        ['旁白', '屏幕一闪，方方的手机画面被投了上去，大得有点吓人。'],
        ['方方', '（得意）看见没！我一个数码大神……'],
        ['小方', '（打断）等一下。'],
        ['旁白', '你用自己的手机连上家里的电脑，远程开机，又装了一个远控软件。'],
        ['方方', '（目瞪口呆）我靠，还能这么玩？！'],
        ['旁白', '主机上的灯亮起来，巨大的曲面屏闪了几下，出现了你熟悉的桌面。'],
        ['方方', '（一巴掌拍在你背上）兄弟！给我玩玩！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '两个人轮流打一局', go: 'a' },
          { t: '把灯光调成跑马灯模式', go: 'b' },
          { t: '先把研学手册翻一遍', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你们轮流握着手柄，一直打到窗外开始发白。', next: 'z' },
        { tag: 'b', name: '旁白', text: '房间一瞬间变成了未来舞厅。方方当场跳了一段不知名的舞。', next: 'z' },
        { tag: 'c', name: '旁白', text: '手册第一页写着：今天下午，参观新生纪纪念馆。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）在家里那块小屏幕上，可没有这种排面。', kind: 'thought' }
      ]),
      U('skyRoomBath', '推开磨砂玻璃门，看看卫生间', '居然真的有一个浴缸', '进门左手边。', [
        ['旁白', '卫生间干净明亮，干湿分离。'],
        ['旁白', '最让人惊喜的是，居然真的配了一个不算大、但足够舒服的白色浴缸。'],
        ['方方', '（探头进来）还有浴缸！晚上可以泡澡解乏！'],
        ['小方', '（摸着浴缸边缘）酒店都这样吗？'],
        ['方方', '（理所当然）那当然。我姐说，好酒店的标准就是——有没有浴缸。'],
        ['旁白', '淋浴花洒是多模式的，墙上还有一个能调水温的面板。'],
        ['方方', '（已经开始研究面板）这个「雨林模式」是什么？'],
        ['旁白', '他按了下去。头顶的花洒发出一声闷响。'],
        ['方方', '（飞快地缩手）……先别试！先别试！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '赶紧躲开', go: 'a' },
          { t: '帮他把水关掉', go: 'b' },
          { t: '站在原地看着他', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你退到门外的速度，比下车时快多了。', next: 'z' },
        { tag: 'b', name: '旁白', text: '水只出来了一小股，就被你按停了。方方一脸遗憾。', next: 'z' },
        { tag: 'c', name: '方方', text: '（被淋了一脸）……还挺舒服的。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）这就是「未来」啊。连淋浴都有模式。', kind: 'thought' }
      ]),
      U('skyRoomWindow', '拉开遮光帘，看窗外', '五楼，整面落地窗，外面是刚醒的新城', '房间东侧。', [
        ['旁白', '你拉开厚重的遮光帘。巨大的落地窗外，天已经蒙蒙亮了。'],
        ['旁白', '五楼的视野很好。远处错落的建筑、更远处天际线的轮廓，都在晨光里一层层显出来。'],
        ['方方', '（凑过来）哇……咱们在云上诶。真的在云上。'],
        ['旁白', '你的目光忽然定住了。'],
        ['旁白', '在众多新建筑的背后，更远、与云海相接的地方，有一片连绵的、线条冷硬的深色阴影。'],
        ['旁白', '是山。是记忆里那片曾经立着巨大蓝色晶石的雪山的方向。'],
        ['旁白', '此刻望去，山体沉默，是灰蓝色的。山脚下有一些规整的、亮着零星灯光的建筑，还有几个高高的塔状结构。'],
        ['小方', '（轻声）……蓝石没了。'],
        ['方方', '（顺着看过去，立刻明白了，用力拍你的背）行啦，别看了。那破石头没了是好事。'],
        ['方方', '你看这新城，亮堂堂的，用的是正经安全的能源。那些破事儿，都过去了，翻篇了！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“嗯。过去了。”', go: 'a' },
          { t: '“那些塔是干什么的？”', go: 'b' },
          { t: '什么也没说，只是多看了两眼', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你点了点头。心里那点说不清的情绪，散了不少。', next: 'z' },
        { tag: 'b', name: '方方', text: '发电的吧。我姐说，新城全靠它们。', next: 'z' },
        { tag: 'c', name: '旁白', text: '方方没再劝，只是站在你旁边，一起看了一会儿。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）有些东西被挖走了，连痕迹都没留下。可它确实在这儿待过。', kind: 'thought' }
      ]),
      U('skyRoomPod', '拉上遮光帘，睡过去', '二十小时的疲惫终于追了上来', '上铺。', [
        ['旁白', '快六点了。兴奋劲过去，二十小时的旅途疲惫汹涌地涌上来。'],
        ['方方', '（眼睛都快睁不开，摇摇晃晃走向下铺）不行了，顶不住了……老师说一点才集合……'],
        ['旁白', '他拉开帘子钻进去，含糊地补了一句：「能睡到中午……」'],
        ['旁白', '你也爬上上铺，拉好遮光帘。呼吸灯调到最暗，白噪音选了「星空溪流」。'],
        ['旁白', '柔软的床垫把你整个人包住。'],
        ['旁白', '走廊上传来极轻的、蹑手蹑脚的脚步声和压低的兴奋交谈——大概是那些完全不需要倒时差的同学。'],
        ['小方', '（心想）管他呢。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把白噪音调大一点', go: 'a' },
          { t: '再给妈妈发一条「到了」', go: 'b' },
          { t: '什么都不做，就躺着', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '溪流声盖住了一切。世界安静下来。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你按下发送，然后把手机塞到枕头底下。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你睁着眼看了一会儿帘子上的微光。', next: 'z' },
        { tag: 'z', name: '旁白', text: '然后，意识沉进了一片温暖的黑暗。' }
      ]),
      S([
        ['旁白', '你是被手机闹钟叫醒的。不是刺耳的那种，是有节奏的、很执着的振动。'],
        ['旁白', '拉开帘子，房间里一片安静。下铺的帘子还紧闭着，传来轻微的鼾声。'],
        ['旁白', '十二点半。洗漱完，温热的水流让人彻底清醒。'],
        ['旁白', '窗外阳光正好。新城完全苏醒，街道上车流人流，和凌晨的安静判若两城。'],
        ['旁白', '一点整，两人在酒店大堂集合。五百人的队伍依旧浩浩荡荡，脸上都带着饱睡后的红润。'],
        ['林老师', '（清点完人数）下午参观「新生纪」纪念馆，了解天空王国的历史，和重建的历程。'],
        ['旁白', '大巴只开了十分钟。纪念馆是一座造型庄重、线条简洁的灰白色建筑。'],
        ['方方', '（跳下车）讲解员姐姐在那儿！快走！'],
        { name: '旁白', text: '队伍跟着讲解员走进展厅。', cb: skyTo(120, 0.12, 178, Math.PI) }
      ], '一觉睡到中午，下午去纪念馆'),
      T('guide', 'skyGuide', '听讲解员讲天空王国的故事', '讲解员在展厅中间等你们。', [
        ['讲解员', '同学们，欢迎来到「新生纪」纪念馆。这里的每一块展板，都从一场很大的失去开始。'],
        ['旁白', '她的声音很温和。队伍慢慢安静下来。'],
        ['讲解员', '天空王国不是一天建成的，也不是一天塌掉的。我们按时间走一遍——建立、辉煌、危机、坠落。'],
        ['方方', '（小声）坠落那段……会不会很吓人？'],
        ['讲解员', '（听见了，笑了笑）我们做了处理。不过有些事，还是应该被记住。'],
        ['讲解员', '然后是救援、方岛的建设，最后是这座新城的规划与重生。'],
        ['小方', '（心想）一个时代，被挂在几面墙上。'],
        ['讲解员', '大家跟我来。先从最早的一块看起。'],
        { name: '旁白', text: '你要怎么走？', opts: [
          { t: '认真跟着讲解员', go: 'a' },
          { t: '拉着方方先去看蓝石那段', go: 'b' },
          { t: '落后半步，自己慢慢看', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你走在队伍中间，一个字都不想漏。', next: 'z' },
        { tag: 'b', name: '方方', text: '（咽了口口水）……行吧。不过你别一个人站太久啊。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你落在队伍的尾巴上，每一张照片都看了很久。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你们沿着时间轴，慢慢往前走。' }
      ]),
      U('skyMemorialWall', '在时间轴展墙前停下', '从建立、辉煌，到坠落之夜', '大厅北墙。', [
        ['旁白', '五块大屏排成一排：天空王国 · 建立 / 蓝石时代 · 辉煌 / 第一次危机 / 坠落之夜 / 方岛 · 重生。'],
        ['旁白', '第一块上是旧的天空王国：浮岛、廊桥、穿梭的飞行器，灯火比星星多。'],
        ['小方', '（心想）这些画面，好像在哪里见过。又好像从来没有。'],
        ['方方', '（凑近看）这座桥我认识！我小时候好像走过。'],
        ['旁白', '「坠落之夜」那一块最暗。画面做了处理，只有大片大片的、往下掉的灯。'],
        ['旁白', '灯一盏一盏灭下去，最后整块屏都黑了。'],
        ['小张', '（在旁边很轻地说）……我们那时候还小。'],
        ['旁白', '再往后，是方岛。第一根桩、第一座楼、第一条倒挂的磁悬浮。'],
        ['方方', '（忽然指着屏幕）哎！这是我们学校！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“也是我们的家。”', go: 'a' },
          { t: '仔细看方岛建设的时间', go: 'b' },
          { t: '什么也没说，继续往后看', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（愣了一下，然后笑了）对。也是我们的家。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你算了算，动工那一年你才三岁。', next: 'z' },
        { tag: 'c', name: '旁白', text: '最后一块是新城。白色的岛，透明的桥，比记忆里更亮。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）原来我们那一晚，只是这条线上的一个小点。', kind: 'thought' }
      ]),
      U('skyMemorialModel', '走近那个蓝石生物模型', '等身大的、深蓝近黑的晶体模型', '展厅正中。', [
        ['旁白', '巨大的展厅中央，立着一个等比例缩小的、却极为精细的蓝石生物模型。'],
        ['旁白', '深蓝近黑的晶体结构，狰狞的口器，锋利的节肢。灯光从特定角度打进去，内部像还有能量在缓缓流动。'],
        ['旁白', '旁边还有一段动态影像：它在雪山的裂缝里游走、扑击。'],
        ['小方', '（呼吸滞住，脚步停住）'],
        ['旁白', '左肩下方那道早已愈合、只剩淡痕的旧伤，似乎隐隐传来一丝幻痛。'],
        ['旁白', '胃部微微抽搐，手心有点发凉。你仿佛又听见那非金非石的嘶鸣。'],
        ['方方', '（立刻察觉，用身体轻轻碰了碰你，声音很低但很稳）假的。模型而已。'],
        ['讲解员', '（正好讲到）……这种因蓝石能量异变产生的生物，是那场灾难的象征之一。'],
        ['讲解员', '如今，随着蓝石能源被安全替代，这类威胁已彻底成为历史。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '深吸一口气，把目光移开', go: 'a' },
          { t: '问讲解员：它真的不会再出现了吗', go: 'b' },
          { t: '伸手碰一下模型的底座', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你看向旁边关于能源替代技术的展板。字有点糊，但你一个字一个字读完了。', next: 'z' },
        { tag: 'b', name: '讲解员', text: '（认真地）探测做了三遍。连一点残余能量都没有了。孩子，放心。', next: 'z' },
        { tag: 'c', name: '旁白', text: '底座是凉的。真正的石头，比这个冷得多。你收回手。', next: 'z' },
        { tag: 'z', name: '方方', text: '（揽着你的肩，故意用轻松的语气）走吧走吧，前面讲新城规划了，肯定有立体地图看！' }
      ]),
      U('skyMemorialBox', '在新城规划沙盘前找咱们的酒店', '一比两千的立体沙盘，会变色', '大厅东侧。', [
        ['旁白', '沙盘上，整座新城被压缩在一张长桌上。灯一亮，楼群就有了影子。'],
        ['方方', '（趴在边上）咱们酒店在哪儿？我要找咱们酒店！'],
        ['旁白', '讲解员按了一个按钮。沙盘上的城市忽然变了颜色——绿色的生态层一层层浮起来。'],
        ['讲解员', '这是生态层。屋顶、廊桥、甚至轨道下面，都种着东西。'],
        ['小张', '（指着一处）这个玻璃罩里是什么？'],
        ['讲解员', '是农场。新城的蔬菜，有一半是在楼里长的。'],
        ['方方', '（找了半天，忽然大叫）在这儿！云巅之光！就那几个贝壳！'],
        ['旁白', '你凑过去。小小的贝壳模型只有指甲盖大，可你一眼就认出来了。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“那我们现在站在这儿。”', go: 'a' },
          { t: '问：以后会建得更大吗', go: 'b' },
          { t: '找方岛在沙盘的哪个方向', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你用手指点了点沙盘上自己脚下的位置。有点奇妙。', next: 'z' },
        { tag: 'b', name: '讲解员', text: '会。不过我们不想再建「更高」了，我们想建「更稳」的。', next: 'z' },
        { tag: 'c', name: '旁白', text: '沙盘边缘有一小片海的蓝。讲解员说，方岛在这块板子外面。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）原来从上面看，一座城市可以这么小。', kind: 'thought' }
      ]),
      S([
        ['旁白', '参观结束已经四点多。大家在纪念馆外的休息区吃了酒店配送的简餐盒饭。'],
        ['旁白', '饭菜不错，但你吃得有点心不在焉。那个蓝石模型时不时还在脑子里闪一下。'],
        ['林老师', '今天剩下的时间自由活动，只限酒店内部和周边划定的安全区域。晚上九点前回房。'],
        ['方方', '（一出馆就伸了个大大的懒腰）要不我们出去逛逛？酒店旁边好像有小花园和观景台。'],
        ['小方', '（摇了摇头）……不去了，有点累。'],
        ['小方', '而且老师说倒时差。我们昨晚睡得晚，今天又早起，干脆早点睡，把作息调过来。'],
        ['方方', '（想了想）也对！那咱们就「养生」一回！泡个澡，早点睡！'],
        ['旁白', '大巴把你们送回酒店。大厅里人声很轻，大家都在往房间走。'],
        { name: '旁白', text: '推开 504 的门，房间里已经暗下来了。', cb: skyTo(-147, 20.9, 147, Math.PI) }
      ], '简餐、自由活动，回 504'),
      U('skyRoomBath', '放一缸热水，泡进去', '温热的水把一整天的疲惫都泡软了', '卫生间。', [
        ['旁白', '你把水温调到刚好，看着热水一点点把浴缸填满。'],
        ['旁白', '泡进去的一瞬间，全身的骨头都松了。'],
        ['方方', '（隔着玻璃喊）怎么样！是不是很爽！'],
        ['小方', '（闭着眼）……别说话。'],
        ['旁白', '热水裹着肩膀。你忽然想起小时候，天空王国的家里也有一个很大的浴缸。'],
        ['旁白', '那时候水面上会浮着几只橡皮小鸭。你记得其中有一只，少了一只眼睛。'],
        ['小方', '（心想）怎么会忽然想起这个。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '再泡一会儿，什么都不想', go: 'a' },
          { t: '把水面上飘的泡泡吹散', go: 'b' },
          { t: '喊方方：你也来泡', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '水慢慢凉下来。你才舍得起身。', next: 'z' },
        { tag: 'b', name: '旁白', text: '泡泡破在空气里，声音很小。', next: 'z' },
        { tag: 'c', name: '方方', text: '（在门外）不了不了，我怕我进去就不出来了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你擦干头发，换上干净的睡衣。整个人轻了两斤。' }
      ]),
      U('skyRoomPod', '躺进睡眠舱，和方方聊两句', '九点半，房间的主灯灭了', '上铺。', [
        ['旁白', '九点半，房间的主灯灭了，只留下两个睡眠舱里幽暗柔和的呼吸灯。'],
        ['旁白', '遮光帘拉上，白噪音换成「夜风松涛」。'],
        ['方方', '（在下铺，声音隔着帘子传上来）小方。'],
        ['小方', '嗯？'],
        ['方方', '你说……那块石头，真的没了吗。'],
        ['旁白', '你愣了一下。原来他也一直在想。'],
        ['小方', '（想了想）没了。'],
        ['方方', '（沉默了一会儿）那就好。'],
        ['旁白', '过了一会儿，下铺又传来声音：「明天好像要去看未来城市沙盘。听着就厉害。」'],
        ['小方', '（心想）明天。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“睡吧，明天见。”', go: 'a' },
          { t: '“方方。”“嗯？”“谢谢你今天。”', go: 'b' },
          { t: '把呼吸灯调成很暗的暖黄色', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（含糊地）嗯，晚安兄弟。', next: 'z' },
        { tag: 'b', name: '方方', text: '（含糊地）……谢什么啊。快睡。', next: 'z' },
        { tag: 'c', name: '旁白', text: '帘子里变成了很淡的暖色，像小时候房间里那盏小夜灯。', next: 'z' },
        { tag: 'z', name: '旁白', text: '纪念馆的影像、蓝石的模型、窗外的山、崭新的城市灯光……它们在脑子里转了一圈，最后被倦意慢慢抚平。' }
      ])
    ],
    end: [
      ['旁白', '这一次没有兴奋，也没有不安，只有一种平静的疲惫。'],
      ['旁白', '窗外的天空王国新城，灯火璀璨，像坠落在云海里的银河，静静守着这些归来的孩子。'],
      ['小方', '（心想）明天，真正的「重返与发现」，才正式开始。', 'thought'],
      ['旁白', '他把旧日的寒意，关在了温暖的梦境之外。']
    ]
  });

  ch({ t: '新尖塔', sub: '未来规划馆 · 观云台', time: [8, 20], wx: 'sunny', start: 'skyRoomPod', reward: 160,
    introText: '研学第二天，窗帘缝里的光很亮',
    intro: [
      ['旁白', '研学第二天。窗帘缝里的光很亮，亮得人不想睁眼。'],
      ['旁白', '楼下广场上，同学们像彩色的豆子，叽叽喳喳地滚向四面八方。'],
      ['方方', '（闷在下铺的被子里）自由……什么自由……我只想和我的床铺签订永久和平条约。'],
      ['小方', '（心想）我同意。']
    ],
    steps: [
      U('skyRoomPod', '把脸埋回枕头，再赖一会儿', '下铺传来方方翻身的动静', '上铺。', [
        ['旁白', '你把脸更深地埋进枕头。眼皮沉得像坠了铅。'],
        ['方方', '（隔着帘子）小方，你醒了吗。'],
        ['小方', '没有。'],
        ['方方', '我也没醒。'],
        ['旁白', '房间里安静了一会儿。然后方方那边传来一声长长的、认命的叹气。'],
        ['方方', '（拉开帘子看手机）……八点二十。'],
        ['小方', '（一下坐起来）集合是八点半。'],
        ['旁白', '两个人同时从床上弹起来。饥饿被更原始的恐惧压下去了。'],
        ['小方', '（心想）昨天二十小时的疲惫，好像在这一刻全变成了腿软。'],
        { name: '旁白', text: '你要先做什么？', opts: [
          { t: '先洗漱，脸最重要', go: 'a' },
          { t: '先把研学包收好', go: 'b' },
          { t: '先去掀方方的帘子', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你用三十秒刷完牙，创下个人纪录。', next: 'z' },
        { tag: 'b', name: '旁白', text: '手册、笔、充电宝、房卡。你一样样塞进包里。', next: 'z' },
        { tag: 'c', name: '方方', text: '（惨叫着跳起来）别掀！我还没穿袜子！', next: 'z' },
        { tag: 'z', name: '方方', text: '（一边套衣服一边喊）走了走了！早餐在车上吃！' }
      ]),
      U('skyRoomWindow', '拉开窗帘，看看白天的新城', '和凌晨完全不是一个地方', '房间东侧。', [
        ['旁白', '你顺手拉开窗帘，然后停住了。'],
        ['旁白', '白天的天空王国新城，和凌晨根本不是同一个地方。'],
        ['旁白', '阳光把整片云海照得发亮，白色的群岛浮在上面，透明廊桥一格一格地反着光。'],
        ['旁白', '街道上已经有了车流。几架银色的无人机像鸟一样，在楼宇之间穿过。'],
        ['方方', '（叼着袜子凑过来）哇……昨天晚上黑乎乎的，我还以为这儿挺冷清。'],
        ['小方', '（心想）不是冷清。是安静。'],
        ['旁白', '远处那座圆润的、顶着银色球体的塔，在阳光里亮得刺眼。'],
        ['方方', '（指着）那是什么塔？球形的顶！'],
        ['小方', '（翻了翻手册）上面写……观云台。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“明天去那儿。”', go: 'a' },
          { t: '再站一会儿，多看两眼', go: 'b' },
          { t: '拿出手机拍一张', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（眼睛一亮）真的？那我今晚早点睡！', next: 'z' },
        { tag: 'b', name: '旁白', text: '云在楼下慢慢飘。你忽然有种自己站在船上的错觉。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你拍了一张。照片里天很蓝，云很白，塔很小。', next: 'z' },
        { tag: 'z', name: '方方', text: '（在门口喊）走了走了！你还看！' }
      ]),
      U('skyRoomDesk', '用房间的屏幕看今天的安排', '屏幕上自动推送了今天的日程', '书桌。', [
        ['旁白', '房间的屏幕亮着，已经自动推送了今天的日程：研学中心 · 上午九点半。'],
        ['旁白', '下面一行小字：未来城市沙盘 / 生态农场 / 3D 打印工坊。'],
        ['小方', '（念出来）未来城市沙盘……生态农场……3D打印？'],
        ['方方', '（凑过来）3D打印！我要打印一个云巅之光！'],
        ['小方', '（心想）方岛的数码港也有 3D 打印，但要排队，而且打出来总是歪的。'],
        ['旁白', '屏幕上还转着一段三维动画：一座透明的建筑，中间长着树，屋顶上跑着小小的车。'],
        ['方方', '（看得眼睛都直了）这楼是活的吗？'],
        ['小方', '（看了他一眼）你刚才也这么问过酒店。'],
        ['方方', '（理直气壮）因为这里的东西都像活的！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把日程同步到手机', go: 'a' },
          { t: '研究那段三维动画', go: 'b' },
          { t: '“快点，要迟到了。”', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '手机震了一下。屏幕上多了一行：「研学团 · 第 3 组」。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你转了两圈，发现那栋楼的屋顶会跟着太阳慢慢转。', next: 'z' },
        { tag: 'c', name: '方方', text: '（抓起包就跑）等等我！', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）「未来城市」听起来像一句口号。可它就长在那个屏幕上。', kind: 'thought' }
      ]),
      U('skyRoomDoor', '拿起房卡，出门下楼', '走廊很静，地毯把脚步声吸走了', '房门在房间南侧。', [
        ['旁白', '你把房卡从卡槽里抽出来。房间的灯一下子全灭了。'],
        ['方方', '（在门口回头看）……有点舍不得。'],
        ['小方', '就出去半天。'],
        ['方方', '（认真地）不是。我是说，这房间太舒服了。舒服得不像我们该住的。'],
        ['旁白', '走廊里很安静，厚地毯把两个人的脚步全吸走了。'],
        ['旁白', '电梯门开的时候「叮」一声。你们进去，按下 1。'],
        ['方方', '（看着楼层数字往下跳）哎，小方。'],
        ['小方', '嗯？'],
        ['方方', '你说……要是我们一直住这儿，会不会变成那种，早上在云上遛狗的人。'],
        ['小方', '（想了想）那狗怎么办？云上没有树。'],
        ['方方', '（愣住）……你说得对。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“狗可以在廊桥上跑。”', go: 'a' },
          { t: '“想那么多干嘛。”', go: 'b' },
          { t: '“先把今天过完吧。”', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（认真地点头）有道理。', next: 'z' },
        { tag: 'b', name: '方方', text: '（叹气）也是。我就随口一问。', next: 'z' },
        { tag: 'c', name: '方方', text: '（笑）对。今天有 3D 打印！', next: 'z' },
        { tag: 'z', name: '旁白', text: '电梯到底，门开了。大堂里已经站满了人。', cb: skyTo(-130, 0.12, 172, 0) }
      ]),
      U('skyFrontDesk', '在大堂集合，等老师点名', '五百个人，一片彩色的海', '前台在大堂北侧。', [
        ['旁白', '大堂里人声嗡嗡的。背包、帽子、研学手册，一片彩色的海。'],
        ['林老师', '（举着牌子）三组在这边！三组！不要站到别的组里去！'],
        ['方方', '（踮起脚）林老师！我们在这儿！'],
        ['旁白', '小张和王涛已经在队伍里了。王涛正靠着柱子打哈欠。'],
        ['小张', '（把手册翻到第一页）今天上午在研学中心，下午自由活动。'],
        ['王涛', '（含糊地）自由活动……我可以回房间吗。'],
        ['方方', '（一巴掌拍在他背上）不行！3D 打印！'],
        ['旁白', '前台那边，酒店的工作人员正把一箱箱矿泉水搬上车。'],
        ['林老师', '（清点完人数）好，三组到齐。按顺序上车，两人一排。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '帮老师再数一遍人数', go: 'a' },
          { t: '先去拿一瓶水', go: 'b' },
          { t: '和方方抢靠窗的位置', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你数了两遍。第二遍少了一个——是王涛，他蹲下去系鞋带了。', next: 'z' },
        { tag: 'b', name: '旁白', text: '水瓶是凉的，瓶身上凝着一层细小的水雾。', next: 'z' },
        { tag: 'c', name: '方方', text: '（先跑一步）靠窗是我的！', next: 'z' },
        { tag: 'z', name: '旁白', text: '队伍开始往门外走。' }
      ]),
      U('skyHotelStop', '排队上接驳大巴', '车程二十分钟', '大巴停在酒店门前的弧形车道上。', [
        ['旁白', '大巴停在酒店门前的弧形车道上，车身还带着早晨的凉气。'],
        ['旁白', '车门一开，一股空调的冷风涌出来。'],
        ['方方', '（第一个冲上去）靠窗靠窗靠窗——'],
        ['旁白', '你们并排坐下。车窗很大，玻璃上还有一点没干的露水。'],
        ['小张', '（坐在前面一排，回头）听说研学中心有个很高的中庭。'],
        ['王涛', '（已经闭上眼）到了叫我。'],
        ['林老师', '（站在过道里）同学们，系好安全带。车程二十分钟。'],
        ['旁白', '车子启动，缓缓驶离云巅之光酒店。那几片白色的贝壳在车窗里越来越小。'],
        ['方方', '（把额头贴在窗上）哎你看，街上真的有人遛狗。'],
        ['小方', '（凑过去）……那狗是机器狗吧？'],
        ['方方', '（认真地看了两秒）……好像是。它没牵绳。'],
        { name: '旁白', text: '二十分钟，你怎么过？', opts: [
          { t: '一路看着街道', go: 'a' },
          { t: '翻研学手册', go: 'b' },
          { t: '眯一会儿', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '商店、下沉花园、几个看不懂的雕塑。新城白天比凌晨热闹得多。', next: 'z' },
        { tag: 'b', name: '旁白', text: '手册上写着：研学中心，新城的「未来实验室」。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你刚闭上眼，车就拐弯了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '二十分钟后，车速慢了下来。' }
      ]),
      S([
        ['旁白', '大巴在一座白色的建筑前停下。'],
        ['旁白', '它不像酒店那样圆，也不像纪念馆那样方。它像一片斜斜插在地上的、半透明的叶子。'],
        ['方方', '（把脸贴在窗上）那里面是不是有个特别高的中庭？'],
        ['小张', '（合上手册）有。上面写着「三层挑空」。'],
        ['林老师', '（站起来）三组下车，门口排队。进去以后跟着讲解器，不要自己乱跑。'],
        ['旁白', '车门一开，一股混着泥土和青草味道的凉风扑进来。'],
        ['方方', '（深吸一口气）诶，这味儿……像下雨之后的操场。'],
        ['小方', '（心想）门口种满了植物。在一座云上的城市里，这大概是很贵的东西。'],
        { name: '旁白', text: '队伍走进那道透明的门。', cb: skyTo(-185, 0.12, 30, Math.PI) }
      ], '下车，走进未来规划馆'),
      U('planHall', '在序厅里抬头看那个环形吊屏', '三层挑空，屋顶高得看不到灯', '入口进来就是序厅。', [
        ['旁白', '门里是一片极高的空间。屋顶离地面大概有四五层楼那么高。'],
        ['旁白', '一个巨大的环形屏幕悬在半空，慢慢地转，上面是流动的云和一座会生长的城市。'],
        ['方方', '（仰着头，帽子掉了都没发现）……这得多少块屏啊。'],
        ['小张', '（已经举起手机）拍不下来。太宽了。'],
        ['旁白', '服务台在右手边，工作人员正在给每个班发讲解器。'],
        ['工作人员', '（递给你一副）调到「中文 · 少儿版」。走到哪个展区，它就讲哪个。'],
        ['小方', '（戴上）……还挺轻。'],
        ['方方', '（把讲解器贴在耳朵上）喂喂喂？'],
        { name: '旁白', text: '你要——', opts: [
          { t: '认真听讲解', go: 'a' },
          { t: '先去中间那个大圆桌看看', go: 'b' },
          { t: '研究这个讲解器怎么用', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '「欢迎来到未来规划馆。这里展示的，是一座城市可以怎样长大。」', next: 'z' },
        { tag: 'b', name: '方方', text: '（已经走出去五米）这边这边！好大一个沙盘！', next: 'z' },
        { tag: 'c', name: '旁白', text: '你按了两下，讲解器忽然换成了天空王国的旧方言。你赶紧调回来。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）三层挑空。站在这里，人显得很小。', kind: 'thought' }
      ]),
      U('planSand', '走到那个十七米宽的沙盘前', '整座新城被压缩在一张圆桌上', '大厅正中。', [
        ['旁白', '一个直径十几米的圆形沙盘摆在正中间，边缘立着四根按键柱。'],
        ['旁白', '沙盘上的新城做得极细：连云巅之光酒店那几个贝壳都做了出来，只有指甲盖大。'],
        ['方方', '（趴在围边上）咱们酒店！在这儿！'],
        ['小张', '（在旁边轻轻地）方岛在哪边？'],
        ['旁白', '你按下其中一根柱子。整座城市忽然换了一层颜色，绿色的东西从屋顶和桥上浮起来。'],
        ['讲解器', '（在耳边）这是生态层。新城的屋顶、廊桥、轨道下方，都种着植物。'],
        ['方方', '（按了另一根）哇，变蓝了！'],
        ['讲解器', '这是交通层。地面上跑车，空中走无人机，地下是管道。'],
        ['旁白', '还有一根金色的柱子。按下去，城市的心脏亮了起来。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '三层都按一遍，看它们叠在一起', go: 'a' },
          { t: '在沙盘上找方岛的位置', go: 'b' },
          { t: '问方方：以后想住哪一层', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '绿色、蓝色、金色叠在一起，整座城市像活了过来。', next: 'z' },
        { tag: 'b', name: '旁白', text: '沙盘边缘有一小片海的蓝。讲解器说：方岛在这块板子之外，坐车二十小时。', next: 'z' },
        { tag: 'c', name: '方方', text: '（认真地想了很久）……我想住有阳台的那层。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）一座城市被拆成三层，居然还这么好看。', kind: 'thought' }
      ]),
      W('planFarm', '帮农场的工作人员给高处的草莓浇水', '在三排立体栽培架旁按 E，浇六次', 6, '给草莓浇水', '水雾喷上去，草莓叶子抖了抖。工作人员摘了几颗给你和方方尝，甜得有点不像话。'),
      U('planFarm', '站在立体栽培架下抬头看', '生菜、番茄、草莓，一层一层往上长', '东侧。', [
        ['旁白', '三排架子一直顶到天花板，每一层都亮着粉紫色的补光灯。'],
        ['旁白', '水在管子里面走，根泡在雾里，叶子却干干爽爽。'],
        ['方方', '（嘴里还嚼着草莓）这个，比我们楼下买的甜。'],
        ['小方', '（心想）因为没有经过二十小时的运输。'],
        ['旁白', '过道里站着一只白色的机器羊，四条腿细得像筷子。'],
        ['方方', '（蹲下去）咩？'],
        ['旁白', '机器羊抬起头发出一声很短的电子音：「咩。」'],
        ['方方', '（笑得蹲在地上）它说咩！它居然说咩！'],
        ['小张', '（认真地记笔记）机器羊负责吃掉多余的叶子，粪便再做成肥料。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '摸摸机器羊的头', go: 'a' },
          { t: '问小张记了什么', go: 'b' },
          { t: '再要一颗草莓', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '它的外壳是温的，像刚晒过太阳。它很配合地又「咩」了一声。', next: 'z' },
        { tag: 'b', name: '小张', text: '（把本子转过来给你看）一整套循环。叶子、羊、肥料、菜。', next: 'z' },
        { tag: 'c', name: '工作人员', text: '（笑着又摘了两颗）别让老师看见啊。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）在云上种菜，居然真的种得活。', kind: 'thought' }
      ]),
      M('timing', '在 3D 打印工坊用打印笔画一个东西', '看准时机，把「云巅之光」一层层堆起来。'),
      U('planPrint', '把刚打好的东西举起来看', '歪歪扭扭，像一块正在融化的奶酪', '西侧工坊。', [
        ['旁白', '你手里那个东西，怎么看都不太像云巅之光酒店。'],
        ['方方', '（凑过来看）这……是个馒头？'],
        ['小方', '（有点不服气）是贝壳。你看这三个鼓起来的地方。'],
        ['方方', '（很给面子地点头）哦——贝壳。像。特别像。'],
        ['旁白', '工作台上的提示牌写着：作品可以带走，也可以留在成品架上。'],
        ['旁白', '小张在旁边安静地打了一座桥，打得很稳。'],
        ['方方', '（把自己的作品举起来）我这个是「云巅之光 · 爆炸版」。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把它装进背包，带回家', go: 'a' },
          { t: '放在成品架上', go: 'b' },
          { t: '和方方的摆在一起拍张照', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你用餐巾纸把它包了三层，塞进背包最里层。', next: 'z', cb: function () { XF.game.addItem('skyprint', 1); } },
        { tag: 'b', name: '旁白', text: '你把它放上架子。它旁边是一排更歪的。你忽然有点舍不得。', next: 'z', cb: function () { XF.game.addItem('skyprint', 1); } },
        { tag: 'c', name: '方方', text: '（举起手机）来，笑一个。三、二……哎你别把脸挡住！', next: 'z', cb: function () { XF.game.addItem('skyprint', 1); } },
        { tag: 'z', name: '小方', text: '（心想）打印出来的东西，好像比买来的更像「我的」。', kind: 'thought' }
      ]),
      U('planWall', '在南墙的留言墙前站一会儿', '整面墙贴满了五颜六色的便利贴', '大厅南侧。', [
        ['旁白', '整面墙贴满了便利贴，五颜六色，像一片长在室内的花。'],
        ['旁白', '「新城的第一场雪，我在廊桥上看的。」'],
        ['旁白', '「爷爷说旧王国也有这样的桥。他不肯多说。」'],
        ['旁白', '「希望明年还能来。」'],
        ['方方', '（抽了一张空白贴纸递给你）写吗？'],
        ['小张', '（已经写好了，贴在很低的位置）我写的是「谢谢讲解员姐姐」。'],
        ['小方', '（拿着笔，想了想）'],
        { name: '旁白', text: '你要写什么？', opts: [
          { t: '「云上很高，但家还在云下面。」', go: 'a' },
          { t: '「下次带我妈来。」', go: 'b' },
          { t: '画一个小小的方岛', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（凑过来看，然后难得地没开玩笑）……写得挺好。', next: 'z' },
        { tag: 'b', name: '方方', text: '（点头）那我写「下次带我爸来」。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你画了一个歪歪的岛，岛上画了三棵树和一栋小房子。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你把便利贴按在墙上，按得很平。' }
      ]),
      S([
        ['旁白', '参观结束已经快十二点。大家在馆外的草坪上吃了盒饭。'],
        ['林老师', '（拍手）下午自由活动，还是酒店周边。晚上九点前回房。'],
        ['方方', '（把最后一口饭扒完）自由活动！自由活动！'],
        ['小方', '（心想）昨天说要早睡，结果今天又走了半天。'],
        ['旁白', '大巴把你们送回云巅之光。大堂里，同学们三三两两地散开。'],
        ['方方', '（打了个哈欠）要不……先回房间躺一会儿？'],
        ['小方', '（点头）就躺一会儿。'],
        { name: '旁白', text: '房门「嘀」的一声开了。', cb: skyTo(-147, 20.9, 147, Math.PI) }
      ], '回酒店休息'),
      S([
        ['旁白', '那一觉睡得很沉，连梦都没有。'],
        ['旁白', '第三天早上，房间的广播忽然响起来：「各位同学，今天上午为自由活动时间……」'],
        ['旁白', '窗外的阳光亮得晃眼。楼下广场上，同学们像彩色的豆子，叽叽喳喳地滚向四面八方。'],
        ['旁白', '隔壁房间传来兴奋的关门声和远去的脚步。'],
        ['方方', '（闷在下铺的被子里）自由……什么自由……我只想和我的床铺签订永久和平条约。'],
        ['小方', '（把脸埋进枕头）我同意。'],
        ['旁白', '房间里一片瘫软的寂静。'],
        ['旁白', '最后是肚子里一阵接一阵空洞的鸣响，把两个人从床上强行剥离。'],
        ['方方', '（摸着手机）……饿。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“点外卖。”', go: 'a' },
          { t: '“下楼吃自助。”', go: 'b' },
          { t: '“再睡十分钟。”', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（一下坐起来）这个提议，有水平。', next: 'z' },
        { tag: 'b', name: '方方', text: '（沉默了两秒）……床和餐厅之间隔着三十米。太远了。', next: 'z' },
        { tag: 'c', name: '方方', text: '（把被子拉过头顶）……十分钟。就十分钟。', next: 'z' },
        { tag: 'z', name: '方方', text: '（低头滑手机）西北风味。油泼面双人套餐。二十方币。……我下单了。' }
      ], '第三天：谁也不想起床'),
      U('skyRoomPod', '等外卖的二十分钟', '两个人轮流霸占书桌前的屏幕，心不在焉', '上铺。', [
        ['旁白', '等待的时间里，时间黏稠得像化开的糖浆。'],
        ['旁白', '方方打了两局游戏，输了两局，然后把位置让给你。'],
        ['小方', '（握着手柄，眼睛却看着窗外）……'],
        ['方方', '（躺在床上）你说，外卖怎么送上来？五楼啊。'],
        ['小方', '（随口）坐电梯吧。'],
        ['方方', '（很认真地）外卖会坐电梯吗？'],
        ['旁白', '你们对视了两秒，然后同时笑出来。'],
        ['旁白', '手机响了一声：「您的外卖已由智能配送员送达。」'],
        { name: '旁白', text: '你要——', opts: [
          { t: '去开门', go: 'a' },
          { t: '让方方去开', go: 'b' },
          { t: '先从猫眼看看', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你走到门口，手刚碰到门把。', next: 'z' },
        { tag: 'b', name: '方方', text: '（拖着脚步）我方方，今日代表全房间开门。', next: 'z' },
        { tag: 'c', name: '旁白', text: '猫眼里什么也没有。你有点发毛，还是把门拉开了。', next: 'z' },
        { tag: 'z', name: '旁白', text: '门开了。', cb: function () { var SK = XF.world.skycity; if (SK.placeDog) SK.placeDog(-147, 15.3, 150); if (SK.revealDog) SK.revealDog(true); } }
      ]),
      U('skyRoomDoor', '看看门口那个「送餐员」', '一只哑光深灰色的机器狗', '房门边。', [
        ['旁白', '门口的玄关地上放着一个印着店招的保温袋，还冒着热气。'],
        ['旁白', '保温袋旁边，蹲着一只狗。'],
        ['旁白', '线条利落，外壳是哑光深灰色，关节处嵌着蓝色的呼吸灯条。两只圆圆的光学镜头正对着你们。'],
        ['方方', '（整个人向后一弹，后背撞在你身上）哎呀卧……'],
        ['小方', '（被撞得一晃）……'],
        ['旁白', '机器狗幅度很小地点了点头，尾巴晃动的频率快了一点。'],
        ['机器狗', '订单确认。祝您用餐愉快。'],
        ['方方', '（从你背后探出头）酷毙了！机器狗送餐！方岛那边还用着傻乎乎的电动车呢！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '蹲下去，仔细看它', go: 'a' },
          { t: '先把外卖拿进来', go: 'b' },
          { t: '问它叫什么名字', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '它的背上有可开合的储物箱，外卖显然是从那里取出来的。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你提起保温袋，沉甸甸的，香气透出来。', next: 'z' },
        { tag: 'c', name: '机器狗', text: '配送单元编号 K-073。同事叫我小铁。', next: 'z' },
        { tag: 'z', name: '旁白', text: '它忽然向前挪了一小步，抬起前爪，轻轻搭了一下你的腿。' }
      ]),
      U('skyRoomDesk', '帮小铁插上充电线', '它说电量低于百分之十，回不了基站', '书桌旁有插座。', [
        ['机器狗', '检测到低电量警告。配送单元「小铁」当前电量低于百分之十，预估无法返回基站。'],
        ['机器狗', '识别到室内有标准供电接口。请求临时充电，类型：USB-C 或通用无线充电。可否协助？'],
        ['旁白', '空气安静了两秒。'],
        ['方方', '（眼睛瞪得溜圆）它……它要进来充电？'],
        ['小方', '（忍不住笑）这跟在方岛点份炒饭，外卖小哥问「你家充电器能借我用用不」有什么区别。'],
        ['方方', '（笑得直不起腰）那不都一样吗！'],
        ['小方', '（侧过身让开门）行……行啊，进来吧。'],
        ['机器狗', '谢谢。'],
        ['旁白', '它迈着轻快但稳当的步子走进来，径直走向书桌旁的插座，用嘴去拱自己侧腹的一个小盖子。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '帮它把保护盖扣开', go: 'a' },
          { t: '先问它为什么叫小铁', go: 'b' },
          { t: '让方方来（他自称数码大神）', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你伸手把盖子扣开，露出一个 USB-C 接口。插上线的瞬间，它侧腹的灯变成了平稳的黄色。', next: 'z' },
        { tag: 'b', name: '机器狗', text: '因为外壳是铁的。也因为……同事说这个名字顺口。', next: 'z' },
        { tag: 'c', name: '方方', text: '（蹲下去研究了半天，差点被尾巴扫到）……还是你来吧。', next: 'z' },
        { tag: 'z', name: '机器狗', text: '开始充电。预计二十八分钟后可恢复基础行动电量。感谢您的协助。' }
      ]),
      U('skyRoomDesk', '先吃面，面要坨了', '油泼面的辣子香和醋味', '书桌前。', [
        ['旁白', '两个人把外卖摊在小桌上，掀开盖子。'],
        ['旁白', '浓郁的香气混着辣子的焦香和醋的酸爽，扑面而来。'],
        ['方方', '（吸溜了一大口）……值。'],
        ['小方', '（也吃了一口，辣得吸气）……比列车上的盒饭强一百倍。'],
        ['旁白', '角落里的机器狗安静地伏在地毯上，眼睛的光暗下去，只有尾巴尖偶尔扫一下地面。'],
        ['方方', '（含着面）它充完电会自己开门走吗？'],
        ['小方', '（也不太确定）应该……有权限吧。'],
        ['旁白', '面下肚，最后一点懒意也被驱散了。窗外的阳光越来越亮。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“我们出去逛逛？”', go: 'a' },
          { t: '“要不就在房间里待一天。”', go: 'b' },
          { t: '“先看看小铁充到多少了。”', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（把最后一口面汤喝干，一抹嘴）走！去看看这新城白天到底什么样！', next: 'z' },
        { tag: 'b', name: '方方', text: '（想了想）……不行。来都来了。', next: 'z' },
        { tag: 'c', name: '旁白', text: '它侧腹的灯还是黄色，呼吸一样慢慢亮、慢慢暗。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你们收拾好餐盒，看了一眼安静充电的小铁，轻轻带上门出去了。' }
      ]),
      U('skyHotelStop', '用手机叫了一辆观光车', '选「环城精华线」', '酒店门口。', [
        ['旁白', '酒店外的广场阳光灿烂，空气清新。'],
        ['旁白', '抬头能看到几架灵巧的无人机，像银色的鸟，在楼宇之间穿梭。'],
        ['方方', '（举着手机）叫到了！环城精华线，三分钟到。'],
        ['旁白', '一辆没有司机的观光车安静地滑过来，停稳。车里只有舒服的座位和一块显示路线的屏幕。'],
        ['小方', '（系好安全带）……没有司机。'],
        ['方方', '（也系好）没有司机！'],
        ['旁白', '车子平稳启动，沿着洁净的街道慢慢往前走。'],
        ['旁白', '街道很宽，绿意点缀其间。行人比想象中少，但步履从容。'],
        ['方方', '（把脸贴在微凉的车窗上）人好像没方岛多。'],
        ['小方', '（点头）嗯。感觉……更安静。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '看着窗外的街景发呆', go: 'a' },
          { t: '研究车里那块路线屏', go: 'b' },
          { t: '和方方聊「要是住这儿」', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '街道、雕塑、下沉花园，一样一样往后退。安静得像在看一部没有台词的片子。', next: 'z' },
        { tag: 'b', name: '旁白', text: '屏幕上，一条绿线正慢慢爬过整座城。下一站：观云台。', next: 'z' },
        { tag: 'c', name: '方方', text: '（认真地）住这儿我可能会懒死。', next: 'z' },
        { tag: 'z', name: '旁白', text: '车子掠过几个公共艺术雕塑和下沉花园，最后停在一座塔的脚下。', cb: skyTo(0, 0.12, 292, Math.PI) }
      ]),
      U('skyTower', '抬头看那座通体浅金色的塔', '顶上是一个光滑的银色球体', '观云台脚下。', [
        ['旁白', '塔身不再是记忆里那种冷峻尖锐的灰色，而是通体覆盖着温润的浅金色，线条圆润。'],
        ['旁白', '最顶上的观景部分变成了一个光滑的银色球体，在阳光里亮得晃眼。'],
        ['方方', '（仰着头，一路往后退）这比比方岛之眼高吧？'],
        ['小方', '（看着入口的牌子）观云台。公共观景台。'],
        ['旁白', '电子屏上写着票价和场次：30 方币，双人套餐，限时半小时。'],
        ['方方', '（摸出手机）上吗？'],
        ['旁白', '扫码，验票，进门。等候区宽敞明亮，尽头是一部直达观景球的电梯。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“来都来了。”', go: 'a' },
          { t: '先看看票价，犹豫一下', go: 'b' },
          { t: '问方方：你恐高吗', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（笑）我就知道你会这么说。', next: 'z' },
        { tag: 'b', name: '方方', text: '（已经付完钱了）晚了。', next: 'z' },
        { tag: 'c', name: '方方', text: '（挺起胸）我？我怎么会恐高。……你走前面。', next: 'z' },
        { tag: 'z', name: '旁白', text: '电梯门就在前面。门口的灯是青色的。' }
      ]),
      G('skyTowerLift', '走到透明观光电梯前', '按 E 乘坐，直达观景层。'),
      U('skyTowerDeck', '在球形观景层里走一圈', '三百六十度，无死角的云海', '观景层。', [
        ['旁白', '电梯门一开，两个人不约而同地「哇」出了声。'],
        ['旁白', '轿厢的三面是完全透明的——不是隔着井道看风景，而是整个盒子悬在空中。'],
        ['方方', '（脸几乎贴在玻璃上）太酷了！'],
        ['旁白', '此刻站在观景层，深色的地面光可鉴人，环形落地玻璃外是无垠的云海和延展到天际的城廓。'],
        ['旁白', '人很少。几台互动设备罩着防尘布，显得有点空旷。'],
        ['小方', '（慢慢走着，指尖划过冰凉的玻璃）……'],
        ['旁白', '整个新城像精心雕琢的模型。更远处是整齐的生态绿毯，和无边的云涛。'],
        ['方方', '（在另一头喊）这边有望远镜！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '走到望远镜前', go: 'a' },
          { t: '先绕场一圈，看四个方向', go: 'b' },
          { t: '靠着玻璃，什么都不做', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '望远镜是铜色的，投一枚方币就能用。方方已经投了。', next: 'z' },
        { tag: 'b', name: '旁白', text: '四个方向，四种云。你忽然理解了「观云台」这个名字。', next: 'z' },
        { tag: 'c', name: '旁白', text: '玻璃是凉的。云在下面慢慢地流。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你把眼睛凑到望远镜上。' }
      ]),
      U('skyTowerDeck', '从望远镜里看远处的山', '云海与远山交界的地方', '观景层。', [
        ['旁白', '镜筒里，世界被拉近了。'],
        ['旁白', '新城的楼、绿色的屋顶、蜿蜒的街道，一层一层往远处退。'],
        ['旁白', '然后，是山。'],
        ['旁白', '就在云海与远山交界的地方，光线因为云层的折射，形成一片迷离恍惚的光带。'],
        ['旁白', '就在那片光带某个稍纵即逝的间隙里——'],
        ['小方', '（呼吸一滞）……'],
        ['旁白', '一抹幽暗的、几乎像错觉的蓝色微光。一闪，就消失了。'],
        ['小方', '（抓着镜筒的手收紧）我好像……又看到蓝石了。'],
        ['方方', '（凑过来）你绝对眼花了！'],
        ['方方', '（指向山脉脚下那片规整的、泛着金属光泽的建筑群）新电站，干干净净。你肯定是玻璃反光，加上昨晚没睡踏实。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '再仔细看一次', go: 'a' },
          { t: '“大概真是我看错了。”', go: 'b' },
          { t: '把望远镜让给方方', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你把眼睛重新贴上去。云卷云舒，天是澄澈的。什么都没有。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你松开手，紧绷的肩膀垮了下来。方方说得对，都过去了。', next: 'z' },
        { tag: 'c', name: '方方', text: '（看了一会儿）……什么都没有啊。云挺好看的。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）大概是错觉。一定是。', kind: 'thought' }
      ]),
      S([
        ['旁白', '半小时很快结束。回程的电梯里，两个人都没怎么说话。'],
        ['旁白', '夕阳把云海染成橙红和紫粉，新城的灯一盏一盏亮起来。'],
        ['旁白', '回去时他们没再坐车，沿着一条开满不知名小花的步行道慢慢往回走。'],
        ['方方', '（踢着路边的小石子）今天花的钱，比我一个月零花钱还多。'],
        ['小方', '（笑）值吗？'],
        ['方方', '（想都没想）值。'],
        ['旁白', '走到云巅之光门口，天已经暗了。'],
        { name: '旁白', text: '推开 504 的门——门竟然没锁，虚掩着一条缝。', cb: function () { var SK = XF.world.skycity; if (SK && SK.revealDog) SK.revealDog(false); skyTo(-147, 20.9, 147, Math.PI)(); } }
      ], '天黑了，慢慢走回酒店'),
      U('skyRoomDesk', '看看小铁还在不在', '房间里一切如常', '书桌。', [
        ['方方', '（推门进去）那狗跑了？'],
        ['旁白', '房间里一切如常。你的充电线被整齐地卷好，放在书桌一角。'],
        ['旁白', '那只名叫小铁的灰色机器狗已经不见踪影，只在原地毯上留下几道几乎看不见的压痕。'],
        ['小方', '（检查了一下，确认没少东西）……走也不吱一声，门都不给我们带上。'],
        ['方方', '（蹲下去摸地毯上那几道印子）你说它回得去吗？'],
        ['小方', '（想了想）它电充满了。应该能。'],
        ['旁白', '桌上还留着外卖的餐盒。两个人懒得再去餐厅，用下午在楼下买的饭团解决了晚饭。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把那几道压痕拍下来', go: 'a' },
          { t: '把小铁的事记在研学手册上', go: 'b' },
          { t: '给闹钟定到七点', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '照片里几乎看不出来。但你知道它在哪儿。', next: 'z' },
        { tag: 'b', name: '旁白', text: '「机器狗送餐，会讨电。」你写得很认真。', next: 'z' },
        { tag: 'c', name: '旁白', text: '明天就要回去了。你想早点起，再看一眼这座城市。', next: 'z' },
        { tag: 'z', name: '旁白', text: '洗漱完毕，两个人早早爬进了各自那个带遮光帘的睡眠舱。' }
      ]),
      U('skyRoomPod', '躺进睡眠舱，和方方聊最后几句', '舱内灯光调至最暗的暖黄色', '上铺。', [
        ['旁白', '舱内的灯调到了最暗的暖黄色。两个人各自拿着手机，屏幕的光映着脸。'],
        ['方方', '（隔着帘子）明天下午，就要回去了。'],
        ['小方', '（望着舱顶模糊的光晕）……嗯。'],
        ['方方', '五天四夜，感觉才刚尝到点味道，就要见底了。'],
        ['小方', '（笑）你前天还说想签和平条约。'],
        ['方方', '（也笑了）那不冲突。我可以说「床真好」，也可以说「不想走」。'],
        ['旁白', '窗外，新城的灯火像倒悬的星河。远处那座圆润的观云台亮起了轮廓灯，像夜空中一个温暖的、巨大的气泡。'],
        ['小方', '（心想）回去是回到熟悉的地方。可这一趟「回来」，像给旧记忆蒙上了一层新的光。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“那就多看两眼。”', go: 'a' },
          { t: '“回去我给你看我拍的照片。”', go: 'b' },
          { t: '什么也不说，听着他的呼吸', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（把帘子拉开一条缝）……看什么？', next: 'z' },
        { tag: 'b', name: '方方', text: '（满意地）成交。我要挑最帅的那张。', next: 'z' },
        { tag: 'c', name: '旁白', text: '下铺的呼吸慢慢变长。你也闭上了眼睛。', next: 'z' },
        { tag: 'z', name: '旁白', text: '这一夜没有梦。' }
      ]),

    ],
    end: [
      ['旁白', '五天四夜，只剩下最后一天了。'],
      ['小方', '（心想）明天，收拾行李，回家。', 'thought'],
      ['旁白', '窗外的新城还亮着，像一整片被人轻轻放在云上的星。'],
      ['旁白', '远处那几片白色的贝壳，安静地伏在夜色里。']
    ]
  });

  function tp(x, y, z, ry) {
    return function () {
      var P = XF.player; if (!P) return;
      P.teleport(x, y, z, ry === undefined ? 0 : ry, true);
      if (P.snapCamera) P.snapCamera();
    };
  }
  ch({ t: '归途', sub: '收拾行李 · 新城枢纽 · 回方岛', time: [7, 0], wx: 'sunny', start: 'skyRoomPod', reward: 180,
    introText: '在云巅之光的最后一个早晨',
    intro: [
      ['旁白', '第七天清晨。房间里的白噪音早就停了，只剩空调几乎听不见的呼吸声。'],
      ['旁白', '这是他们在云巅之光的最后一晚了——严格说，是最后一个早晨。'],
      ['方方', '（下铺传来翻身和含糊的嘟囔，接着帘子「唰」地拉开）几点了？是不是该收拾东西了？'],
      ['小方', '（心想）「收拾东西」这四个字，好像自带清醒效果。']
    ],
    steps: [
      U('skyRoomPod', '在上铺多躺一会儿', '听着早已停止、余韵却还在的白噪音', '上铺。', [
        ['旁白', '他没有立刻起身。就这样躺在上铺那个柔软的睡眠舱里。'],
        ['旁白', '床垫的承托力让人舍不得动。透过床尾那块单向玻璃，窗外是靛蓝与鱼肚白混在一起的天。'],
        ['旁白', '新城在渐亮的天光里苏醒，楼上的灯还零星亮着，和天际线那抹金红搅在一起。'],
        ['旁白', '他轻轻叹了口气，然后开始在脑子里一帧一帧地回放这几天。'],
        ['旁白', '二十小时列车上的牌局、那顿胆大包天的自热火锅；小铁蹲在墙角充电的灰色身影。'],
        ['旁白', '透明电梯里心脏快跳出来的震撼；观景台上那一瞬间的恍惚，和方方笃定的安慰。'],
        ['旁白', '生态农场草莓的甜；还有那个被打得歪歪扭扭的「云巅之光」。'],
        ['方方', '（在下铺）喂，你醒着吗。'],
        ['小方', '醒着。'],
        ['方方', '（沉默了一会儿）我也醒着。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“再躺五分钟。”', go: 'a' },
          { t: '“起来吧，东西多。”', go: 'b' },
          { t: '什么都不说，继续看窗外', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（很轻地）成交。', next: 'z' },
        { tag: 'b', name: '旁白', text: '下铺传来一声认命的叹气，然后是帘子拉开的声音。', next: 'z' },
        { tag: 'c', name: '旁白', text: '窗外，一架早班的观光缆车慢慢滑过楼顶。', next: 'z' },
        { tag: 'z', name: '旁白', text: '七点。集合返程是十点，在酒店大堂。' }
      ]),
      U('skyRoomDesk', '收拾行李', '穿过的衣服、充电线、零食袋，一样样归位', '书桌。', [
        ['旁白', '两个人爬下楼梯，洗漱。温热的水流冲过脸，人彻底清醒了。'],
        ['旁白', '然后是沉默而高效的收拾。'],
        ['旁白', '穿过的衣服卷起来塞进背包侧袋；充电器、数据线、那个立下汗马功劳的充电宝，被仔细缠好。'],
        ['旁白', '桌上几天堆积的零食袋、饮料瓶被清理一空，露出光洁的桌面。'],
        ['旁白', '你拿起那个用打印笔做的「云巅之光」，在手里掂了掂。'],
        ['旁白', '它像一块融化的奶酪，怎么看都不像一栋酒店。你还是用几张纸巾把它包好，放进背包最里层。'],
        ['方方', '（把边角卷起来的《极速列车》卡牌收进盒子）这牌，回去还能再战。'],
        ['旁白', '两个人的动作都很轻，仿佛怕惊扰了什么。'],
        ['旁白', '背包重新鼓起来，房间也恢复了入住前那种整洁到近乎样板间的模样。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把充电线卷得整整齐齐', go: 'a' },
          { t: '检查一遍有没有落东西', go: 'b' },
          { t: '在桌上留一张便利贴', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '你想起小铁。它也是这样把线卷好的。', next: 'z' },
        { tag: 'b', name: '旁白', text: '床缝、抽屉、插座、卫生间。你查了两遍。', next: 'z' },
        { tag: 'c', name: '旁白', text: '你写了「谢谢」，又觉得有点傻，最后画了一个小小的方岛。', next: 'z' },
        { tag: 'z', name: '方方', text: '（站在房间中央环顾四周）好像……什么都没发生过一样。' }
      ]),
      U('skyRoomWindow', '最后看一眼窗外', '晨光普照，新城完全苏醒', '房间东侧。', [
        ['旁白', '你走到那面巨大的落地窗前。'],
        ['旁白', '晨光已经普照。街道上车流如织，空中偶尔有观光缆车缓缓滑过。'],
        ['旁白', '远处的观云台在朝阳下闪着耀眼的银光。'],
        ['旁白', '山脉的轮廓清晰而沉默，山脚下那片能源建筑群安静地伏在那里，没有任何异常。'],
        ['方方', '（走过来，站在你旁边）什么都没有。'],
        ['小方', '（点头）嗯。什么都没有。'],
        ['旁白', '你们两个都没再说话。有些话不用说完整。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '拍下最后一张全景', go: 'a' },
          { t: '把玻璃上的雾擦掉', go: 'b' },
          { t: '“走吧。”', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '照片里，云海、城市、塔，一样不少。', next: 'z' },
        { tag: 'b', name: '旁白', text: '玻璃上有一小片雾，是你呼出来的。你用手背擦掉了。', next: 'z' },
        { tag: 'c', name: '方方', text: '（背好包）走。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）它看起来，真的已经完全好了。', kind: 'thought' }
      ]),
      U('skyRoomDoor', '刷房卡，关门', '「嘀」的一声轻响', '房门。', [
        ['旁白', '房卡贴上感应区。「嘀」的一声轻响。'],
        ['旁白', '504 重新锁闭，把这几天的痕迹和记忆，都关在了门后。'],
        ['方方', '（回头看了一眼门牌）504。'],
        ['小方', '504。'],
        ['旁白', '走廊的地毯还是那么厚，两个人的脚步声又被吸得一干二净。'],
        ['方方', '（在电梯口按了下行键）哎。'],
        ['小方', '嗯？'],
        ['方方', '我以后大概会记得这个数字。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“我也是。”', go: 'a' },
          { t: '“回去可以吹一年。”', go: 'b' },
          { t: '“房卡要交回去的。”', go: 'c' }
        ] },
        { tag: 'a', name: '方方', text: '（笑了一下，没说话）', next: 'z' },
        { tag: 'b', name: '方方', text: '（大笑）对！一年！', next: 'z' },
        { tag: 'c', name: '方方', text: '（愣了一下，然后有点难过）……哦。', next: 'z' },
        { tag: 'z', name: '旁白', text: '电梯门开了。大堂在下面等着。', cb: skyTo(-130, 0.12, 172, 0) }
      ]),
      U('skyFrontDesk', '在大堂集合，等老师清点人数', '背包都鼓鼓的，脸上是疲惫和不舍', '大堂。', [
        ['旁白', '大堂里已经聚集了不少同学。交谈声比往日低了很多。'],
        ['旁白', '更多是互相展示照片，或者交换最后一点没吃完的零食。'],
        ['同学甲', '看，这是我拍的星空，就在酒店楼顶，等了半晚上！'],
        ['同学乙', '我这个才绝，拍到一只长得像蘑菇云的云！'],
        ['同学丙', '诶，你那包辣条还没吃完？给我一根……'],
        ['方方', '（找到了小张和王涛）你们来得真早。'],
        ['旁白', '小张安静地翻着一本在新城书店买的小画册，王涛正眉飞色舞地比划观云台的电梯有多刺激。'],
        ['王涛', '（手舞足蹈）唰——一下就上去了！耳朵都堵了！'],
        ['林老师', '（举着名单）三组，报数！'],
        { name: '旁白', text: '你要——', opts: [
          { t: '帮着一起报数', go: 'a' },
          { t: '和小张一起看画册', go: 'b' },
          { t: '把那包辣条分了', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '「一、二、三……」你数得比老师还快。', next: 'z' },
        { tag: 'b', name: '小张', text: '（指着一页）这是旧天空王国的照片。你看，那时候的桥是斜的。', next: 'z' },
        { tag: 'c', name: '旁白', text: '一包辣条，四个人，最后剩了一根。方方把它让给了王涛。', next: 'z' },
        { tag: 'z', name: '旁白', text: '人数齐了。队伍往门外走。' }
      ]),
      U('skyHotelStop', '坐上回车站的接驳大巴', '气氛像一片饱吸了阳光后沉甸甸的麦田', '酒店门前。', [
        ['旁白', '车厢里依旧宽敞明亮，但气氛与来时那种爆炸般的兴奋截然不同。'],
        ['旁白', '更像一片饱吸了阳光雨露后沉甸甸的麦田，安静，但是满的。'],
        ['旁白', '大巴启动，缓缓驶离云巅之光。'],
        ['旁白', '你和方方并排坐在窗边，看着那几片贝壳在视野里越来越小，最后被别的楼挡住。'],
        ['方方', '（把额头贴在窗上）酒店再见。'],
        ['旁白', '许多同学也和你们一样，默默看着窗外，仿佛想用目光再多装走一些风景。'],
        ['小张', '（轻声）下次不知道什么时候能再来。'],
        ['小方', '（心想）「下次」这个词，听起来还挺远的。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '记下窗外经过的每个地标', go: 'a' },
          { t: '回头看一眼酒店的方向', go: 'b' },
          { t: '“以后会再来的。”', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '广场、街道、纪念馆、规划馆。你一样一样地记。', next: 'z' },
        { tag: 'b', name: '旁白', text: '楼已经看不见了。但你记得它在哪儿。', next: 'z' },
        { tag: 'c', name: '方方', text: '（很肯定地点头）那当然。', next: 'z' },
        { tag: 'z', name: '旁白', text: '二十分钟后，大巴停在新城枢纽站的站前广场。', cb: skyTo(0, 0.12, 20, Math.PI) }
      ]),
      U('skyGift', '在纪念品店挑带给家人的东西', '云朵棉花糖、明信片、蓝石纹冰箱贴', '车站大厅西侧。', [
        ['旁白', '车站大厅里，广播一遍遍播着班次。'],
        ['旁白', '老师说，离发车还有四十分钟，可以去便利店和纪念品店看看。'],
        ['方方', '（拉着你就往店里跑）纪念品店！我要给我姐买东西！'],
        ['旁白', '店里的东西摆得很整齐：云朵形状的棉花糖、印着旧天空王国的明信片、蓝石纹样的冰箱贴。'],
        ['方方', '（举着一个东西）这个！会发光的新生纪徽章！'],
        ['旁白', '你在货架前站了一会儿。给妈妈、给爸爸、给方佳，各买一样。'],
        ['小张', '（在旁边认真地比较两本画册）这个贵五块，但是纸张好。'],
        ['旁白', '收银台前排起了短短一队，全是穿校服的。'],
        { name: '旁白', text: '你要先挑哪一样？', opts: [
          { t: '云朵形状的棉花糖', go: 'a' },
          { t: '印着旧天空王国的明信片', go: 'b' },
          { t: '会发光的新生纪徽章', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '棉花糖装在透明的盒子里，看上去真的像一朵摘下来的云。', next: 'z' },
        { tag: 'b', name: '旁白', text: '明信片上是一座斜桥，桥上走着很小很小的人。', next: 'z' },
        { tag: 'c', name: '旁白', text: '徽章按一下就亮，暗处能看见一个小小的方岛轮廓。', next: 'z' },
        { tag: 'z', name: '旁白', text: '你把挑好的东西放在收银台上。', cb: function () { XF.ui.shop.openShop('sky_gift'); } }
      ]),
      S([
        ['旁白', '买完东西，队伍在站厅里重新集合，走团体通道进站。'],
        ['旁白', '闸机抬杆，绿灯一盏盏亮过去。'],
        ['方方', '（把手里的袋子举高）我买的这个，回去要供起来。'],
        ['小方', '（笑）供起来会化。'],
        ['方方', '（认真地）那我就供着看，不吃。'],
        ['旁白', '扶梯在站厅北侧，两条，一直往上走。'],
        { name: '旁白', text: '志愿者在旁边喊：「研学团的同学走扶梯，注意脚下。」', cb: skyGateOpen }
      ], '走团体通道进站'),
      G('skyEsc2', '走到东侧的扶梯口', '扶梯只上不下。'),
      U('skyEsc2', '站上扶梯，让它把你送上二楼', '扶手是暖的，脚下的踏板在往上走', '东侧扶梯。', [
        ['旁白', '扶梯很宽，一次能站三个人。你站上去，脚下忽然一轻。'],
        ['旁白', '踏板一级一级从下面升上来，又一级一级消失在顶端。'],
        ['方方', '（站在你旁边，扶着扶手）哎，你发现没有。'],
        ['小方', '什么？'],
        ['方方', '来的时候我们是从中间那个楼梯走下来的。'],
        ['小方', '（想了想）……好像是。'],
        ['方方', '（很感慨地）那时候我还以为这楼有多高呢。'],
        ['旁白', '扶梯升到一半，能看见整个站厅：便利店、纪念品店、服务台、闸机。'],
        ['旁白', '再往上看，是站台的雨棚，和雨棚外面那一小片天。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '回头看一眼站厅', go: 'a' },
          { t: '抬头看越来越近的站台', go: 'b' },
          { t: '和方方并排站着，不说话', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '站厅里的人变得很小。你忽然有点舍不得那个便利店。', next: 'z' },
        { tag: 'b', name: '旁白', text: '雨棚的灯一盏一盏往后退，天光从缝隙里漏下来。', next: 'z' },
        { tag: 'c', name: '方方', text: '（过了一会儿）我这几天，好像没跟你吵架。', next: 'z' },
        { tag: 'z', name: '旁白', text: '扶梯到头了。' }
      ]),
      G('skyPlat', '穿过站台，找到 7 号包间的位置', '银白色的新生号静静停在那儿。'),
      U('skyPlat', '走进 7 号包间，坐下', '还是原来的四个人', '站台。', [
        ['旁白', '月台上，银白色的新生号静静停泊，流线型的车身在站台灯光下闪着冷冽而优雅的光。'],
        ['旁白', '依旧是独立的四人包间。小方、方方、小张、王涛，还是原来的组合。'],
        ['旁白', '关上门，把外界的喧嚣稍稍隔开。'],
        ['旁白', '包间里还残留着极淡的清洁剂气息，很快就被他们身上带来的、新城的阳光和风的味道覆盖。'],
        ['王涛', '（把包往架子上一扔）坐回这个位置，感觉像做梦。'],
        ['小张', '（把画册放在腿上）五天。'],
        ['方方', '（系好安全带，拍了拍座椅）老位置，老朋友。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把包放好，靠窗坐下', go: 'a' },
          { t: '最后看了一眼窗外的站台', go: 'b' },
          { t: '把研学手册收进包最里层', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '座椅很软。你把额头靠在窗上，玻璃是凉的。', next: 'z' },
        { tag: 'b', name: '旁白', text: '站台上有人在挥手，不是送你们的人，只是习惯性地挥。', next: 'z' },
        { tag: 'c', name: '旁白', text: '手册的边角已经卷了。你把它压平，才放进去。', next: 'z' },
        { tag: 'z', name: '旁白', text: '列车轻轻一震，平稳启动。' }
      ]),
      S([
        ['旁白', '加速的过程依旧感觉不到颠簸，只有窗外的站台开始匀速向后移动。'],
        ['旁白', '当列车完全驶出车站、攀上高空轨道，那座刚刚告别的新城最后一次完整地展现在窗外。'],
        ['旁白', '崭新的楼宇、绿色的公园、蜿蜒的街道、圆顶的观云台，在视野中逐渐缩小。'],
        ['旁白', '最终，它化成镶嵌在无垠云海边缘的一枚精致浮雕。'],
        ['方方', '（小声）再见了。'],
        ['旁白', '小方没有说话，只是默默拿出手机，拍下了这最后的全景。'],
        ['方方', '（掏出那副《极速列车》）来来来，最后一程了，决战到下车！这次我一定要赢！'],
        ['小张', '（笑着合上画册）来。'],
        ['王涛', '（立刻响应）来！谁怕谁！'],
        ['旁白', '洗牌声、出牌时的轻响、偶尔的小声争论和惊呼，很快充满了小小的包间。'],
        ['旁白', '阳光透过车窗洒进来，暖洋洋的。二十小时的返程，像那段漫长去程的延续。'],
        ['旁白', '午餐是列车员送来的盒饭。也许是因为心境不同，今天的饭菜格外可口。'],
        ['旁白', '午后，倦意上涌。列车开始下降，准备进入那段著名的海底隧道。'],
        ['旁白', '窗外炫目的天光被幽蓝的海水取代，斑斓的珊瑚礁和悠闲的鱼群再次出现。'],
        ['旁白', '穿过隧道，眼前豁然开朗，是一望无际的、闪着碎钻般光芒的碧蓝大海。'],
        ['王涛', '（指着窗外）看到岛了！'],
        ['旁白', '海天相接处，一个熟悉的轮廓越来越清晰——方岛。'],
        { name: '旁白', text: '车厢里一下子热闹起来。你要——', opts: [
          { t: '凑到窗边，认出每一个地标', go: 'a' },
          { t: '继续打完这一局牌', go: 'b' },
          { t: '把手机举起来，录一段', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '中央车站、方岛之眼、码头……「还是咱们的看着顺眼」。', next: 'z' },
        { tag: 'b', name: '方方', text: '（把最后一张牌拍下去）我赢了！我终于赢了！', next: 'z' },
        { tag: 'c', name: '旁白', text: '你录了三十秒。画面有点抖，但你舍不得删。', next: 'z' },
        { tag: 'z', name: '旁白', text: '列车沿着海岸线滑行，高度不断降低，最终稳稳滑入方岛中央车站的站台。', cb: tp(0, 0.16, -826, 0) }
      ], '返程二十小时，回到方岛'),
      U('family', '走出出站口，在人群里找爸妈', '人声鼎沸，来接孩子的家长挤了半条通道', '出站口。', [
        ['旁白', '「哧——」气压平衡的声音。'],
        ['旁白', '「各位同学，欢迎回到方岛。请带好所有随身物品，有序下车。」'],
        ['旁白', '穿过那层几乎感觉不到的隔膜，重新踩在方岛车站光洁坚实的地面上。'],
        ['旁白', '空气瞬间变换，熟悉的、带着海洋微咸和城市活力的气息涌入鼻腔。'],
        ['方方', '（深吸一口气，夸张地张开手臂）回来了！'],
        ['旁白', '出站通道里人声鼎沸。家长们早已等候在出口，翘首以盼。'],
        ['旁白', '你一眼就看到了人群里的爸爸和妈妈。妈妈正踮着脚张望，爸爸则沉稳地站着。'],
        ['方琪', '（像颗小炮弹一样冲出来）哥哥！你回来啦！给我带礼物了吗？'],
        ['小方', '（弯腰拍了拍她的背）带了带了，一会儿给你看。'],
        ['妈妈', '（仔细打量你）累不累？路上顺利吗？看着好像……结实了点。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '“不累，好玩着呢。”', go: 'a' },
          { t: '“有会送外卖的机器狗。”', go: 'b' },
          { t: '把背包递给爸爸', go: 'c' }
        ] },
        { tag: 'a', name: '妈妈', text: '（笑着摸了摸你的头顶）那就好。回家给你做好吃的。', next: 'z' },
        { tag: 'b', name: '方琪', text: '（眼睛瞪圆）机器狗？！有没有大怪兽？', next: 'z' },
        { tag: 'c', name: '爸爸', text: '（掂了掂）收获不小。', next: 'z' },
        { tag: 'z', name: '旁白', text: '两家人一边聊着，一边朝停车场走去。夕阳把影子拉得很长。', cb: tp(-560, 0.4, 989, 0) }
      ]),
      S([
        ['旁白', '推开熟悉的门，那股混合着食物香气、家具木材和阳光味道的气息，瞬间把你包裹。'],
        ['旁白', '你站在玄关，深深吸了一口。连日的奔波和最后一点离愁，都在这气息里融化了。'],
        ['旁白', '晚餐格外丰盛，都是你爱吃的菜。'],
        ['旁白', '饭桌上，你成了绝对的主角。你讲了漫长的列车旅途、智能的酒店房间、生态农场的草莓。'],
        ['旁白', '讲了小铁来充电的趣事，讲了透明电梯的震撼，也讲了观云台上看到的辽阔风景。'],
        ['旁白', '（那一道蓝色的闪光，你略去了。）'],
        ['方琪', '（听得眼睛瞪得溜圆）哇——好厉害！我也想去！'],
        ['爸爸', '（很认真地问）新城的能源，是用什么替代的？'],
        ['小方', '（把能说清楚的都说了）'],
        { name: '旁白', text: '饭后，你回到自己的房间。', cb: tp(-565.4, 3.3, 1006.4, 0) }
      ], '回家，晚饭'),
      U('roompc', '把两个模型并排放在机箱上', '一个来自现在的家，一个来自曾经的家', '书桌前。', [
        ['旁白', '一切如旧。书桌，电脑，床铺，窗外榕树的影子。'],
        ['旁白', '你把背包里的东西一样样拿出来归位。'],
        ['旁白', '最后剩下两样：一个小小的、透明的「方岛之眼」冰箱贴模型，和那个歪歪扭扭的、灰白色的 3D 打印「云巅之光」。'],
        ['旁白', '你把它们并排放在电脑机箱上方。'],
        ['旁白', '一旧，一新。一个来自现在的家，一个来自曾经、并且焕然一新的家。'],
        ['旁白', '台灯柔和的光落在它们身上，安静得像完成了一次无声的对话。'],
        ['方琪', '（在门外探头）哥哥！你那个歪的楼是什么呀！'],
        ['小方', '（回头）是酒店。……是一个很重要的酒店。'],
        { name: '旁白', text: '你要——', opts: [
          { t: '把这几天的照片导进电脑', go: 'a' },
          { t: '给文件夹起个名字', go: 'b' },
          { t: '先去洗个澡', go: 'c' }
        ] },
        { tag: 'a', name: '旁白', text: '海量的素材瞬间塞满了文件夹。阳光下的新城、幽蓝的海底隧道、同伴的笑脸、小铁安静的侧影。', next: 'z' },
        { tag: 'b', name: '旁白', text: '你新建了一个文件夹，命名为：「重返云端」。', next: 'z' },
        { tag: 'c', name: '旁白', text: '热水冲下来的时候，你才觉得自己真的回来了。', next: 'z' },
        { tag: 'z', name: '小方', text: '（心想）这一趟，好像把什么东西补齐了。', kind: 'thought' }
      ])
    ],
    end: [
      ['旁白', '夜里，方岛的星光稀疏，远处的空铁隐隐作响。'],
      ['旁白', '客厅里妹妹看动画片的声音，厨房里妈妈收拾碗碟的轻响。'],
      ['小方', '（心想）云上很高。但家还在云下面。', 'thought'],
      ['旁白', '梦里，好像有银色的列车在云海里穿行。']
    ]
  });



  ch({ t: '腊八粥，喝几天', sub: '腊八节 · 全家大扫除', time: [9, 0], wx: 'cloudy', start: 'living', reward: 130,
    introText: '腊月初八，方岛的天空是淡淡的铅灰色',
    intro: [['妈妈', '今天腊八，爷爷和奶奶要过来，咱们先把家里大扫除、贴福字，再煮腊八粥。'], ['方琪', '我要挑最大的红枣！'], ['方佳', '红豆和莲子要多洗几遍。']],
    steps: [
      W('living', '全屋大扫除：擦桌子、拖地、掸灰', '从一楼客厅开始。', 8, '大扫除', '阳光照在刚擦过的木地板上，亮得晃眼。'),
      C('yard', 6, '腊八粥食材', '把腊八粥的食材：红豆、莲子、红枣、桂圆、花生、糯米找齐', '食材摊在后院石桌上。'),
      G('station', '和爸爸去车站接爷爷奶奶', '中央车站出站口。'),
      T('fangfang', 'station', '在车站碰到也来接人的方方，说会儿话', '方方在出站口探头探脑。', [['方方', '你们也是来接爷爷奶奶的？我家那位已经到了，在那边买烤红薯呢！'], ['小方', '那我们先过去，回头来家里喝腊八粥！']]),
      W('kitchen', '帮妈妈熬腊八粥，看着火候慢慢搅', '一楼厨房。', 8, '熬腊八粥', '砂锅咕嘟咕嘟冒泡，甜糯的香气慢慢填满整栋房子。'),
      G('living', '一家人围着餐桌喝热腾腾的腊八粥', '回客厅。')
    ],
    end: [['旁白', '门外是腊月的风，屋内是碗里蒸腾的热气。年，真的近了。']]
  });

  ch({ t: '超市大乱斗', sub: '方岛中心商场 B1 丰年惠市 · 年货采购', time: [9, 0], wx: 'cloudy', start: 'garage', reward: 130,
    introText: '腊月廿四，全家总动员，一个都不能少',
    intro: [
      ['妈妈', '快快快，都收拾好了没？今天咱们全家总动员，一个都不能少！'],
      ['爷爷', '瓜子、花生……去年买的五香瓜子还没吃完呢，我看少买点，这东西放久了“皮”。'],
      ['奶奶', '老头子懂什么，过年能没有瓜子花生？客人来了抓一把，看电视抓一把，就是要这个“有”！'],
      ['方佳', '我就不去了吧？我那个……实验数据还得再跑一遍模型……', 'thought'],
      ['妈妈', '放假了就更要活动！天天窝房间里对着屏幕，眼睛要不要了？一年就这一次全家一起置办年货，必须去！']
    ],
    steps: [
      G('garage', '全家七口挤进家用车，去方岛中心商场', '爸爸对着屏幕研究地下停车场空位图，爷爷戴着老花镜核对电子清单。'),
      V('mall', '穿过中庭，跟着妈妈直奔通往地下超市的扶梯', '挑空的中庭里，一条全息光影龙缓缓游动，电子祈福签像金色流星雨不断升起。'),
      S([['旁白', '“丰年惠市”四个大字闪着金红的光。智能购物车整齐排列，空气里混着水果甜香、烤鸡的油润和海鲜区的微腥。'], ['妈妈', '先办正事！买完年货，要是时间早，再上来逛逛。']], '下到 B1 丰年惠市'),
      C('mallB1', 4, '生鲜蔬果', '生鲜蔬果区：挑韭菜、香菇、蒜苗', '妈妈一马当先，爷爷奶奶一左一右牵着方琪，小方紧紧拽着奶奶的衣角。'),
      T('fangjia', 'mallB1', '冷冻区，请方佳扫描“云顶”牛肉的追溯码', '方佳推着小车，戴着降噪耳机。', [
        ['妈妈', '买点这个吧？“天空王国新城生态牧场特供”的云顶雪花牛肉，年夜饭做个黑椒牛柳，上档次。'],
        ['爷爷', '这一小盒够干嘛的？价钱顶半只羊了！家常菜就挺好，买点好排骨，买条活鱼，实惠！'],
        ['方佳', '牧场生态评级A+，屠宰到运输全程低温链数据完整。但性价比低于本土优质黄牛肉约百分之两百七十。建议选隔壁柜的本土谷饲牛腩或肋条。'],
        ['妈妈', '佳佳说得对，自己家吃，实在最重要。不过……这个牛肉碎炒米粉，也算尝个味道。']
      ]),
      V('mallB1', '零食区：方琪要棉花糖，你想要“星际探险家能量礼盒”', '方琪的小嘴扁了，奶奶趁妈妈转身飞快塞了一包星星棉花糖，还做了个“嘘”的手势。'),
      S([['小方', '这个能补充维生素，还有投影灯，可以学习天文知识！是……是STEM教育产品！'], ['方佳', '能量棒主要成分是麦芽糖精、代可可脂和人工合成维生素。我平板上有免费的专业星图软件。想要外观，我可以用3D打印机帮你打个壳子，成本不到它的十分之一。'], ['小方', '可它……它包装好看啊……']], '被姐姐技术压制'),
      M('match', '收银台前手忙脚乱地核对清单', '按提示完成游戏。'),
      S([['旁白', '妈妈输入支付密码，“嘀”的一声完成最后一笔交易。'], ['妈妈', '过年，破例。下不为例啊。'], ['旁白', '她像变魔术一样，从手提包底层掏出那个“星际探险家能量礼盒”和一包闪光跳跳糖。'], ['小方', '！'], ['方琪', '！！']], '妈妈的破例'),
      W('homefront', '提着大包小包从超市回家', '回栖霞社区街道。', 6, '拎年货', '袋子沉得勒手，爸爸和方佳成了主要劳力。'),
      G('living', '把年货分类收进厨房和储物间', '回一楼客厅。')
    ],
    end: [
      ['方佳', '采购效率低于预期百分之三十，但……物资储备充足度达到百分之二百。还行。'],
      ['旁白', '年的味道，不光是腊八粥的甜、腊肉的香，还是超市里人挤人的汗味、购物车上堆积如山的重量，和最后那一点“破例”的纵容。']
    ]
  });

  ch({ t: '不速之客廿七', sub: '腊月二十七 · 雪后 · 大榕树根部的三脚橘猫', time: [8, 10], wx: 'cloudy', start: 'yard', reward: 150, onEnd: 'unlockCat',
    introText: '腊月二十七的雪，是从后半夜开始悄悄下的',
    intro: [
      ['旁白', '没有风，只是一团团、一片片，棉絮般，安静地覆盖了屋顶、街道、后院那棵掉光了叶子的榕树，还有排干水的泳池池底。'],
      ['方琪', '哥哥！雪好软！'],
      ['小方', '院子角落，大榕树根部那个被积雪半掩的枯黄草窠……好像动了一下。', 'thought']
    ],
    steps: [
      V('yard', '雪后清晨，留意大榕树根部耸动的枯草窠', '后院那棵掉光叶子的老榕树。', '草窠簌簌落下雪沫，一个姜黄色的身影狼狈又警惕地挣扎出来。它只有三只脚着地，右后腿齐刷刷不见了，在雪地上拖出一道歪斜的痕迹。'),
      S([['爷爷', '这小猫，好一个“三脚猫功夫”！'], ['爸爸', '爸，您这眼力，是看它功夫不到家，还是夸它身残志坚啊？'], ['奶奶', '哎哟，这大冷天的，还是个残疾，跑到咱家院子，也是缘分。看这毛色，黄澄澄的，多富态，“大橘为重”啊！快过年了，来这么个“金”猫，是好兆头。']], '爷爷奶奶的吉利话'),
      T('fangjia', 'yard', '请方佳从地下室房间出来，给橘猫做专业检查', '方佳裹着厚外套，从地下室入口走出来。', [
        ['方佳', '右后肢缺失，切口相对平整，是陈旧伤，愈合良好，无感染迹象。年龄大概一岁到一岁半。体重偏轻，轻微脱水，应激反应明显。'],
        ['方佳', '腿伤大概率是车祸或机械夹伤造成的，不是先天性缺陷。天气恶劣，它野外生存能力很差，放任不管可能会冻死或者饿死。'],
        ['方佳', '我房间里还有流浪猫社群观察项目剩下的猫粮和基础药品。地方大，也安静。它只有三条腿，跳跃能力严重受限，以我房间的家具高度，基本搞不了破坏。我来负责初步照顾和观察吧。'],
        ['妈妈', '佳佳说得对。那就先养在你那儿，见着了就是缘分，不能不管。']
      ]),
      C('yard', 3, '诱捕用品', '按方佳说的，找来敞口纸箱、旧毛巾和一小碟猫粮', '纸箱里垫了旧毛巾，箱子外放了一小碟猫粮。'),
      V('yard', '纸箱诱捕：趁它专心吃饭，轻轻合上箱盖', '动作要慢，别吓着它。', '饥饿最终战胜了恐惧。橘猫警惕地观察了很久，才以惊人的速度窜过来狼吞虎咽。方佳轻柔而迅速地把箱盖合拢。'),
      G('basement', '把橘猫连箱带猫送进方佳的地下室房间', '一楼通往地下室的楼梯。'),
      S([['方琪', '它有名字吗？'], ['方佳', '腊月二十七捡到的，就叫“廿七”吧。'], ['小方', '廿七……腊月二十七。'], ['旁白', '这只名叫廿七的三脚大橘猫，正式入住方家，成为方佳地下王国的第一位“房客”。']], '给橘猫起名“廿七”'),
      V('basement', '隔着虚掩的门缝，看廿七在软垫纸箱里蜷成一团', '方佳同意远观，但不许靠太近打扰。', '它残缺的后腿被身体小心掩藏着，只有偶尔耳朵轻轻转动，显示它并未沉睡，依然保持着警惕。'),
      S([['方方', '猫？真的吗？在哪在哪！让我看看！'], ['小方', '姐姐说它跳不高，所以养在她房间正好。看起来还挺乖，就是怕人。'], ['方方', '它叫廿七？这名字酷！对了，明天去买烟花，得买声音小点的，或者电子烟花！突然“砰”“啪”一响，再把廿七吓出个好歹，它本来就只有三条腿，再吓跑了可不好找。'], ['小方', '对哦！得跟姐姐说，今年放烟花得选安静的那种。']], '方方来看猫'),
      G('living', '回客厅，告诉爸妈家里多了一位新成员', '回一楼客厅。')
    ],
    end: [
      ['妈妈', '一只猫？还是三脚猫……先照顾好它吧。'],
      ['旁白', '廿七的到来，像一片意外的姜黄色雪花，悄然落在方家日渐浓厚的年味里。']
    ]
  });

  ch({ t: '烟火日记', sub: '玲阅开车 · 城东宠宠欲动 · 环岛南路新春焰火', time: [9, 0], wx: 'sunny', start: 'living', reward: 130,
    introText: '腊月二十八，两张清单：烟花爆竹采购清单、廿七生活必需品',
    intro: [
      ['妈妈', '清单都拿好了没？一张红光闪闪的是烟花爆竹清单，一张米黄色的是廿七生活必需品。'],
      ['爸爸', '咱们家那辆SUV坐五个人正好，可烟花占地方，后座得放倒一半。烟花上不了空铁，可都挤一辆车，人坐满了东西就放不下。'],
      ['方方', '那简单！让我姐开车带我和小方去呗！她驾照都考下来大半年了，车开得稳着呢！宠物店和烟花店又不在一块儿，正好分头行动！'],
      ['爸爸', '玲阅那孩子开车，我倒放心。']
    ],
    steps: [
      G('homefront', '两辆车在门口分道扬镳，坐上玲阅的白色两厢车', 'SUV载着一家老小朝城西去，你们挤进玲阅姐那辆擦得锃亮的两厢车。'),
      S([['玲阅', '安全带。第一站，“宠宠欲动”用品超市，给廿七买东西。第二站，环岛南路“新春焰火”零售点，买烟花。有意见吗？'], ['小方', '没有！'], ['方方', '没有！']], '出发'),
      G('petmart', '玲阅开车到城东的大型社区商业中心', '地下一层就是“宠宠欲动”用品超市。'),
      V('petmart', '走进“宠宠欲动”用品超市', '暖风混着宠物沐浴露、粮食和动物皮毛的气味扑面而来。货架整齐，分区明确，从猫狗粮到豪华猫爬架应有尽有。'),
      C('petmart', 4, '猫咪用品', '按清单分区域找：猫粮、猫碗、饮水机、猫砂盆、猫抓板', '玲阅推来购物车：“按清单，分区域找。先解决基本生存需求：食、水、如厕。”'),
      V('petmart', '猫砂试用区：装四种猫砂回去让廿七自己挑', '原味细颗粒豆腐砂、粗颗粒玉米砂、混合砂、低粉尘膨润土砂。玲阅说颗粒不能太细太滑，它腿脚不便，站不稳容易摔倒。'),
      S([['方方', '你看这个老虎衣服！印着老虎皮毛图案！'], ['玲阅', '猫不需要，而且可能影响它行动和舔毛。更何况这个老虎衣服是四个洞的，这对于廿七有点太地狱笑话了！'], ['小方', '……有道理。']], '玲阅制止了老虎衣服'),
      G('fireworks', '第二站：环岛南路“新春焰火”零售点', '方岛官方指定零售点之一，设在远离住宅区的空地上，搭起了长长的红色棚子。'),
      V('fireworks', '走进红棚子，认准有“方岛安监”激光防伪标的摊位', '火药味混着喧哗、小孩的尖叫和扩音器吆喝，比超市还要热闹十倍。'),
      C('fireworks', 4, '烟花', '按清单挑：一万响鞭炮、八发升空礼花、仙女棒、摔炮', '“金玉满堂”“锦绣前程”“孔雀开屏”“银河落九天”……包装花花绿绿，堆成小山。'),
      S([['玲阅', '这个“八发升空礼花”性价比不错，效果也安全适中，适合家庭观赏。'], ['方方', '这个“坦克车”会自己跑，还一边发射小烟花！还有“飞天陀螺”！'], ['玲阅', '注意别碰到明火。'], ['旁白', '她顺手拿了两盒可以插在地上的“满地珍珠”喷花。“这个适合晚上在院子里摆一排点燃。”']], '满载而归'),
      S([['小方', '玲阅姐，廿七会喜欢哪种猫砂？它只有三条腿，尿尿会不会不方便？'], ['玲阅', '所以要试。等会儿回去，先把几种砂分别放在浅盘里，让它自己选。猫很聪明，会找到自己舒服的方式。']], '回程路上'),
      G('yard', '回家，把猫砂分盘让廿七试，别让它害怕烟花', '回后院。廿七缩在方佳怀里，尾巴轻轻一晃一晃。')
    ],
    end: [
      ['旁白', '年味，大概就是这种宏大喧嚣与微小妥帖交织在一起的、复杂而温暖的滋味。'],
      ['小方', '一种是怀里这些即将绽放的光与热，另一种是后备箱里那些，关于一只三脚猫能否安稳入睡、畅快如厕的、细腻而柔软的牵挂。', 'thought']
    ]
  });

  ch({ t: '年兽来了！', sub: '中央公园 · 驱年纳福烟花活动', time: [19, 0], wx: 'cloudy', start: 'homefront', reward: 150,
    introText: '大年二十八，中央公园有“驱年纳福”烟花活动',
    intro: [['方方', '今晚中央公园有“年兽来了”活动！听说会放好大的烟花，还有互动游戏！'], ['方琪', '年兽是什么？可怕吗？'], ['方佳', '传说里的一种怪兽，用鞭炮和红色赶跑它。']],
    steps: [
      G('community', '和家人去中央公园参加“驱年纳福”活动', '公园在栖霞社区西侧。'),
      C('community', 4, '爆竹与福字', '在公园里把活动道具：福字贴、小爆竹、锣鼓领齐', '广场上人山人海，到处是红色的灯笼。'),
      V('community', '“年兽”出场了——和大家一起把它吓跑', '在活动区等待。', '巨大的年兽玩偶从舞台侧面冲出来，孩子们尖叫着笑成一团。你举起锣鼓使劲敲，年兽“嗷呜”一声转身逃走了。'),
      M('qte', '跟方方挑战“打年兽”反应游戏', '按提示完成小游戏。'),
      V('community', '烟花升空——和方琪一起抬头看', '找个好位置看烟花。', '一簇簇烟花在夜空炸开，方琪骑在爸爸肩膀上，廿七被妈妈裹在怀里。'),
      G('homefront', '活动散场，一家人慢慢走回栖霞社区', '回栖霞社区街道。')
    ],
    end: [['小方', '年兽跑了，年味来了。', 'thought']]
  });

  ch({ t: '除夕前夜', sub: '贴春联 · 准备年夜饭', time: [9, 30], wx: 'cloudy', start: 'living', reward: 140,
    introText: '除夕前一天，亲戚们明天要来家里吃年夜饭',
    intro: [['妈妈', '今天把春联贴好，菜备齐，客房收拾出来。明天爷爷奶奶和亲戚们都要来。'], ['方佳', '我负责高的地方。'], ['方琪', '廿七会不会怕生呀？']],
    steps: [
      W('homefront', '在院门口和客厅贴春联、窗花、挂灯笼', '从院门口开始。', 8, '贴春联', '红底金字的春联贴上门框，院子一下子喜庆起来。'),
      C('mall', 3, '年夜饭食材', '去方岛中心商场超市补齐年夜饭食材', '方岛中心商场。'),
      G('convenience', '顺路去便利店买饺子皮和饮料', '便利方 24H。'),
      V('living', '回家把客房和客厅收拾干净', '回一楼客厅。', '沙发靠垫拍松，茶几擦得发亮，廿七在沙发角落蜷成一只橘色圆饼。'),
      S([['旁白', '傍晚亲戚们陆续到了，客厅里一下子热闹起来。廿七被说话声吓了一跳，钻到沙发底下不肯出来。'], ['方琪', '廿七！出来呀，都是家里人！'], ['小方', '让它自己待一会儿吧，给它留条小鱼干就行。']], '招呼亲戚，安抚躲起来的廿七'),
      G('kitchen', '帮妈妈把明天的菜先备出来', '回一楼厨房。')
    ],
    end: [['旁白', '夜色渐深，厨房里飘出炖汤的香气，客厅里传来大人们的笑声。明天，就是大年三十了。']]
  });

  ch({ t: '大年三十', sub: '年夜饭 · 守岁', time: [17, 0], wx: 'cloudy', start: 'living', reward: 160,
    introText: '大年三十，方岛的家家户户都亮着灯',
    intro: [['爸爸', '又是一年啊。今年咱们家第一次在方岛过年，来，都坐下。'], ['妈妈', '先敬爷爷奶奶，再敬你们三个。']],
    steps: [
      W('kitchen', '帮妈妈把年夜饭的菜一道道上桌', '一楼厨房到客厅。', 8, '端菜上桌', '清蒸鱼、白切鸡、油焖大虾、腊味拼盘……摆满了一整张圆桌。'),
      V('living', '全家围坐吃年夜饭，和每个人碰杯', '回客厅。', '大家举起饮料，有人提议每人说一句新年愿望。轮到你时，你想了想说：“希望明年也能像这样，一家人都在。”'),
      S([['妈妈', '来，压岁红包。'], ['爸爸', '收好，别乱花。'], ['方琪', '谢谢爸妈！我有好多好多想买的东西！'], ['小方', '谢谢爸妈。', 'say']], '收下爸妈的压岁红包'),
      G('yard', '晚上去后院放烟花，看方岛的天空亮起来', '后院里邻居们也都出来了。'),
      V('yard', '和方琪一起守岁倒数', '等午夜钟声。', '“五、四、三、二、一！”新年的钟声敲响，整座方岛的天空同时绽开烟花。'),
      G('living', '午夜过后，回客厅给方佳道一声新年好', '回一楼客厅。')
    ],
    end: [['方佳', '新年快乐，小方。'], ['小方', '新年快乐，姐。', 'say'], ['旁白', '这是他们在方岛过的第一个年，往后还有很多很多个。']]
  });

  ch({ t: '回家的票', sub: '天空王国的回程通知', time: [10, 0], wx: 'sunny', start: 'schoolyard', reward: 140,
    introText: '正月初五，学校突然通知回校集合',
    intro: [['旁白', '年味还没散，方岛学院就收到了来自天空王国的回程邀请——上次交流活动的后续活动。'], ['林老师', '回程安排出来了，但最近春运，票不好买。你们自己想办法把票订好。'], ['方方', '又去天空王国？！这次可以住久一点吗？']],
    steps: [
      C('schoolyard', 3, '订票资料', '在学院前广场把身份证、学生证和行程单收齐', '爸妈说这次让方佳带队，他们这边还有抗震疏散演练要忙。'),
      T('fangjia', 'school', '和方佳商量带廿七一起去', '方佳在学院门口等你。', [['方佳', '廿七刚恢复，放家里没人照顾。航空箱带着，坐火车没问题。'], ['小方', '好，我去买航空箱。']]),
      G('mall', '去方岛中心商场买航空箱和猫用晕车用品', '方岛中心商场。'),
      C('mall', 2, '航空箱与猫用用品', '在商场附近买齐航空箱、软垫和小鱼干', '廿七被放进航空箱试了试，刚好能转身。'),
      G('homefront', '回家收拾行李，把廿七的用品装好', '回栖霞社区街道。')
    ],
    end: [['方琪', '廿七也要坐大火车咯！'], ['旁白', '行李箱又一次摊开在客厅地板上，这次多了一只橘猫的航空箱。']]
  });

  ch({ t: '春运风波', sub: '中央车站 · 人山人海', time: [7, 20], wx: 'cloudy', start: 'homefront', reward: 140,
    introText: '春运期间的中央车站，人比上次多了十倍',
    intro: [['旁白', '中央车站里全是拖着大包小包的人，广播声、行李箱滚轮声混成一片。'], ['方佳', '跟紧我，别走散。廿七的航空箱我来拎。'], ['方琪', '哇……好多人！']],
    steps: [
      G('station', '挤过早高峰的站前广场，到售票厅取票', '中央车站附近。'),
      C('station', 3, '车票', '在取票机前把六个人的车票全部取出来', '排队的人绕了三道弯，你攥着身份证手心都出汗了。'),
      V('station', '过安检：把廿七的航空箱放上履带', '进站口。', '安检员看了看航空箱里的橘猫：“宠物手续齐全，可以过。”廿七睁着大眼睛一声没吭。'),
      W('station', '在候车厅帮大家把行李搬上列车，找六人包间', '按 E 搬行李。', 6, '搬行李', '行李架被塞得满满当当，方方差点被一只箱子砸到脚。'),
      T('fangqi', 'station', '廿七有点害怕，把小鱼干递进航空箱', '方琪抱着航空箱。', [['方琪', '廿七，别怕，下了车就到云上面啦。'], ['小方', '它吃了。应该没事。']]),
      G('station', '列车开动了，大家坐好', '在座位上等待发车。')
    ],
    end: [['旁白', '列车缓缓驶离站台，窗外的方岛慢慢向后退去。'], ['方方', '春运……再也不想经历第二次了。']]
  });

  ch({ t: '海底隧道', sub: '贴着玻璃看鱼群', time: [9, 40], wx: 'sunny', start: 'station', reward: 130,
    introText: '列车驶入海底隧道段，车厢里的灯暗下来',
    intro: [['旁白', '广播提醒列车即将进入海底隧道，观景灯的色温随之变成幽蓝。'], ['方琪', '廿七你看！大鱼！'], ['方方', '这鱼也太大了吧……']],
    steps: [
      V('tunnel', '贴着观景窗看鱼群和珊瑚', '海底隧道观景段。', '一条巨大的鳐鱼像毯子一样从车顶滑过，廿七的耳朵一下子竖了起来。'),
      C('tunnel', 3, '观景手册', '在观景区附近把列车上的海洋生物手册集齐', '手册上印着方岛周围常见的鱼类。'),
      W('tunnel', '给廿七喂小鱼干、换水，安抚它', '在列车/观景段按 E 照顾廿七。', 5, '喂廿七', '廿七小口小口地吃着，尾巴尖轻轻勾住你的手指。'),
      M('qte', '和方方玩海底知识问答', '按提示完成小游戏。'),
      V('station', '列车到站，天空王国新城的冷空气扑面而来', '抵达天空王国。', '站台上的空气清冽干净，远处的白塔在阳光下闪闪发光。')
    ],
    end: [['方方', '好冷！但是好漂亮！'], ['方佳', '先把外套穿上。']]
  });

  ch({ t: '误认', sub: '被当成“英雄故人”的一家', time: [11, 10], wx: 'sunny', start: 'station', reward: 140,
    introText: '刚出站，就有一群游客对着你们指指点点',
    intro: [['游客甲', '快看！那个方块造型，是不是“方岛英雄”故居里的那家人？'], ['游客乙', '对对对，跟展板上一模一样！'], ['小方', '……什么英雄故居？', 'thought']],
    steps: [
      G('plaza', '去新城中心广场看看发生了什么', '新城中心广场。'),
      V('plaza', '在广场上看到“方岛英雄故居”的宣传展板', '广场宣传栏。', '展板上画着几个方块小人，站在一栋海边小楼前，下面写着“欢迎参观英雄故人故居”。'),
      C('plaza', 3, '宣传册', '在广场周围把游客中心的宣传册收齐', '宣传册上印着你们的“故居”照片，越看越不对劲。'),
      T('fangjia', 'plaza', '和方佳商量先回老宅安顿下来', '方佳皱着眉看完展板。', [['方佳', '看来有人把我们在天空王国的旧居改成了景点，还把我们当成“英雄故人”。'], ['方方', '那我们现在算什么？回家还得买票？'], ['小方', '先回老宅看看再说。']]),
      G('training', '穿过校园区，找到林老师联系的老宅', '新城老城区。'),
      V('training', '推开老宅的门——屋里还是原来的样子', '走到老宅附近。', '屋里的摆设和记忆中差不多，只是墙上多了几张游客留言条。廿七从笼子里探出头，嗅了嗅熟悉的气味。')
    ],
    end: [['方琪', '我们的家变成景点了？'], ['旁白', '在云上的家里，莫名其妙成了“故人”，这感觉怪得说不出来。']]
  });

  ch({ t: '在家扮自己', sub: '老宅里的游客敲门声', time: [13, 30], wx: 'sunny', start: 'training', reward: 140,
    introText: '游客们开始敲门，想看看“英雄故人”长什么样',
    intro: [['旁白', '“咚咚咚——”敲门声从早响到晚。'], ['方方', '要不……你们就假装是住在这里的老住户？'], ['方佳', '不行，越解释越乱。']],
    steps: [
      V('training', '在门口挂一张“私人住宅，谢绝参观”的牌子', '老宅正门。', '牌子挂出去不到十分钟，就有游客在门口拍照。'),
      C('training', 3, '游客留言条', '把屋里散落的游客留言条一张张收好', '留言条上大多写着“英雄故人，敬礼！”“方岛英雄，永远怀念！”'),
      S([['旁白', '下午，有游客隔着窗户问：“请问这里现在住的是方岛英雄的后人吗？”'], ['方琪', '我们就是方岛来的呀！'], ['小方', '……方琪，别乱说，快进来。', 'thought']], '应付上门提问的游客'),
      W('training', '等游客散去，把老宅的窗户关好、窗帘拉上', '按 E 整理老宅。', 6, '收拾老宅', '屋子终于安静下来，廿七跳上窗台盯着外面的街道。'),
      T('fangjia', 'training', '和方佳商量晚上偷偷查清事情的来龙去脉', '方佳在桌边写笔记。', [['方佳', '我查了宣传资料，是当地一个旅游公司把老宅包装成了景点。'], ['方方', '太过分了！我们得想个办法进去看看他们到底搞的什么鬼。'], ['小方', '嗯，先摸清情况。']])
    ],
    end: [['旁白', '夜色降临，老宅里的灯一盏盏亮起，外面游客的脚步终于稀少下来。']]
  });

  ch({ t: '买票回家', sub: '排队买“故居体验票”', time: [9, 0], wx: 'sunny', start: 'plaza', reward: 140,
    introText: '要想查清楚，就得先像普通人一样排队参观“自己的家”',
    intro: [['方方', '走！排队买“故居体验票”，进去看看他们怎么编排我们的！'], ['小方', '自己回自己家还要买票……', 'thought']],
    steps: [
      G('plaza', '到旅游服务中心门口排队买“故居体验票”', '新城游客中心。'),
      C('plaza', 3, '体验票', '在服务窗口把五张“故居体验票”买齐、分给每个人', '售票员问：“小朋友身高超过一米二没？”你低头看了看自己，默默掏了钱。'),
      V('plaza', '跟着导游参观“自己的家”', '混在游客队伍里。', '导游指着客厅：“这里就是方岛英雄一家生活过的地方！”你在人群里小声嘀咕：“那是我房间。”'),
      S([['旁白', '讲解结束后，你们在纪念品店门口发现了几本关于“方岛英雄”的册子。'], ['方方', '这册子里还有你们的照片！'], ['小方', '……我们得去找他们把照片撤下来。']], '听导游讲完“自己的故事”'),
      T('fangfang', 'plaza', '和方方逛新城的老街，商量下一步', '方方在街边买了两串烤年糕。', [['方方', '先去问问居民吧，肯定有人知道为什么突然开始宣传你们。'], ['小方', '好。顺便给廿七买点猫粮，它快断粮了。']]),
      G('training', '带着满肚子问号回老宅', '回老宅附近。')
    ],
    end: [['小方', '被人当成故事里的“故人”，走在自己生活过的地板上，真不习惯。', 'thought']]
  });

  ch({ t: '下棋', sub: '听雨巷 · 爷爷的象棋局', time: [15, 0], wx: 'cloudy', start: 'training', reward: 140,
    introText: '老宅后面的听雨巷，有人在下象棋',
    intro: [['旁白', '雨后的听雨巷，石板路湿漉漉的，两位老人正围着石桌下象棋。'], ['玲阅', '小方？来，看爷爷下棋。你小时候跟爷爷学过几招，还记得吗？'], ['小方', '……好像还记得一点。']],
    steps: [
      G('community', '穿过听雨巷，找到下棋的爷爷和玲阅', '社区深巷。'),
      V('community', '站在旁边看爷爷下完一局象棋', '石桌周围围了几个人。', '爷爷一个“马后炮”将死对方，周围人齐声叫好。'),
      T('lingyue', 'community', '向玲阅请教象棋的基本规则', '玲阅在石桌边讲解。', [['玲阅', '马走日，象走田，车走直路炮翻山。来，你试试。'], ['小方', '我尽量不输得太难看。']]),
      M('puzzle', '亲自上一局，和方方对弈', '按提示完成象棋小游戏。'),
      W('community', '帮爷爷把石桌和棋盘收好，顺便扫干净巷子', '按 E 帮忙。', 6, '收拾棋盘', '爷爷笑着说：“你这孩子，心静，棋就差不了。”'),
      G('training', '雨又下起来了，和玲阅一起回老宅', '回老宅附近。')
    ],
    end: [['旁白', '雨滴顺着屋檐滴落，巷子里的青石板映着暖黄的灯，像一幅晕开的水墨画。']]
  });

  ch({ t: '再见，天空王国！', sub: '告别云上的家', time: [10, 30], wx: 'sunny', start: 'training', reward: 150,
    introText: '该回方岛了',
    intro: [['林老师', '今天下午的列车回方岛。大家把老宅收拾好，向邻居们道个别。'], ['方琪', '廿七，跟新认识的朋友说再见啦。'], ['方方', '下次再来，我一定不买票了！']],
    steps: [
      W('training', '把老宅里里外外收拾干净，行李装好', '按 E 收拾。', 8, '收拾老宅', '你把在留言墙上撕下来的照片一张张夹进书里，打算带回方岛。'),
      C('training', 3, '行李', '把散落在老宅周围的行李、猫粮和纪念品收齐', '廿七的航空箱已经放到了门口。'),
      G('station', '去新城枢纽，和邻居、老师告别', '新城枢纽站。'),
      T('teacher', 'station', '向林老师道谢，和同学们碰头', '林老师清点人数。', [['林老师', '这次天空王国之行，大家都看到了不少东西。回去写一篇作文。'], ['方方', '怎么又是作文！']]),
      V('station', '登上返回方岛的列车，回头看最后一眼云海', '列车即将出发。', '列车缓缓启动，窗外的白色城市越来越小，最后变成云海上的一个光点。')
    ],
    end: [['小方', '再见，天空王国。', 'say'], ['旁白', '下一次再来，一定要以更从容的样子。']]
  });

ch({ t: '台风天', sub: '整座方岛都在等风来', time: [14, 0], wx: 'rain', start: 'homefront', reward: 150,
    introText: '手机弹出橙色台风预警：超强台风将正面登陆方岛',
    intro: [['旁白', '天空压得很低，海面翻着灰白色的浪。沿街的店铺纷纷拉下卷闸门，广播循环播放着防灾提醒。'], ['妈妈', '学校提前放学了。你们快回来，把窗户关好，买点水和面包。'], ['方佳', '家里二楼没有窗户的卫生间和中间储藏室最安全，风大了都去那里。']],
    steps: [
      G('school', '先去方岛学院接方琪放学', '台风要来了，学校提前放学。'),
      C('schoolyard', 3, '应急物资', '在学校附近把方琪的书包、雨衣和应急包收好', '风越来越大，雨点砸在伞面上噼啪作响。'),
      G('mall', '回家路上到方岛中心商场买矿泉水、面包和手电筒', '方岛中心商场。'),
      C('mall', 3, '防台物资', '在商场附近把水、面包和电池找齐', '货架上的矿泉水已经被抢得只剩几瓶，你赶紧拿上。'),
      W('homefront', '回到家门口把院子的盆栽、花架搬进屋', '栖霞社区街道。', 8, '固定院落', '风把院子里的榕树吹得东倒西歪，你把最后一盆绿植搬进门。'),
      S([['旁白', '风越来越大，窗户被吹得嗡嗡作响。全家躲进二楼没有窗户的卫生间，廿七被方琪抱在怀里。'], ['方琪', '哥哥，房子会不会被吹走？'], ['小方', '不会的，我们都在呢。'], ['方佳', '听，风的声音像不像是火车？']], '和全家躲进二楼无窗卫生间避风'),
      G('stairdoor', '风雨过去一些后，去一楼楼梯下的小门看看', '检查基地有没有进水。')
    ],
    end: [['旁白', '半夜，风声终于慢慢弱了下去。雨停了，一切都安静下来。'], ['小方', '台风过去了。', 'thought']]
  });

  ch({ t: '物理课？作死课！', sub: '台风后的复课日', time: [9, 30], wx: 'sunny', start: 'schoolyard', reward: 140,
    introText: '台风过后，方岛学院复课了',
    intro: [['旁白', '台风洗过的天空格外干净，校园里到处是断枝和积水，打扫任务艰巨。'], ['林老师', '今天物理课做实验，大家把器材搬到教室来。'], ['方方', '我有个大胆的想法……']],
    steps: [
      W('schoolyard', '和同学一起打扫校园里的断枝落叶', '方岛学院前广场。', 8, '清理校园', '方方扫着扫着就开始拿扫帚当金箍棒，被林老师瞪了一眼。'),
      C('schoolyard', 3, '实验器材', '把物理实验用的线圈、电池、小灯泡搬齐', '实验器材装在两个塑料筐里。'),
      V('schoolyard', '物理实验课上提出“溏心蛋快速加热法”', '在校园里大胆尝试。', '实验倒是成功了，只是加热时烟雾太大，触发了火警铃。'),
      S([['林老师', '刘小方、方方！你们两个……写一份检查，明天交给我。'], ['方方', '太值了，我们发现了物理的新用法！'], ['小方', '……下次还是先在脑子里演算一遍吧。', 'thought']], '向林老师认错并写检查'),
      G('homefront', '放学回栖霞社区，把检查写了一路', '回栖霞社区街道。')
    ],
    end: [['旁白', '写检查的笔尖沙沙作响，窗外方岛的天空已经彻底放晴。']]
  });

  ch({ t: '潮落拾贝', sub: '周六清晨赶海去', time: [6, 50], wx: 'sunny', start: 'homefront', reward: 150,
    introText: '台风过后的第一个大退潮，正是赶海的好时候',
    intro: [['方方', '小方！快起来！大退潮，去迟了贝壳都被别人捡光啦！'], ['方琪', '我也要去！我要捡好多好多小螃蟹！'], ['方佳', '我负责拿桶。']],
    steps: [
      G('beach2', '跟着方方跑到海边赶海', '栖霞海滩往东的海滨沙滩。'),
      C('beach2', 5, '海货', '在退潮的沙滩上找花蛤、小螃蟹、海螺和贝壳', '每样海货都藏在沙洞或石头底下，睁大眼睛慢慢找。'),
      V('beach2', '和方琪比谁捡的贝壳更漂亮', '在沙滩上仔细看。', '方琪捡到一枚带紫色螺纹的小海螺，举起来在阳光里看了半天。'),
      T('fangfang', 'beach2', '和方方一起把太多的海货分装进水桶', '方方桶里已经装了不少。', [['方方', '够了够了，再捡我们吃不完的！'], ['小方', '那就拿去海鲜排档加工，中午吃海鲜大餐！']]),
      G('seafood', '提着海货去渔人码头边的海鲜排档', '海鲜排档在渔人码头旁边。'),
      W('seafood', '在海鲜排档帮老板洗海货、递盘子', '按 E 帮忙。', 6, '处理海货', '老板看着你们满桶的海货直笑：“台风送来的好东西，今天有口福咯！”'),
      V('seafood', '海鲜大餐端上桌，和方方一家开吃', '在排档坐下。', '椒盐皮皮虾、爆炒花蛤、清蒸螃蟹……大家吃得满手流油，方琪打了个大大的饱嗝。')
    ],
    end: [['旁白', '海风咸咸的，带着退潮后的清新味道，这是一个会记很久的周末。']]
  });

  ch({ t: '不堪回首的回忆', sub: '历史剧《方岛开拓记》', time: [13, 0], wx: 'sunny', start: 'schoolyard', reward: 150,
    introText: '班级群通知：学校要排历史剧《方岛开拓记》',
    intro: [['旁白', '消息是方方先看见的：“学校要排历史短剧，题目叫《方岛开拓记》，主角是第一批登岛的方岛开拓者。”'], ['林老师', '每个班都要出一个节目。方方、小方，你们俩负责演员。'], ['小方', '……我有种不好的预感。', 'thought']],
    steps: [
      G('schoolyard', '去学院排练室和大家对台词', '方岛学院前广场附近。'),
      V('schoolyard', '分配角色——居然真的让你演“方岛开拓者”', '开始排练。', '台词写着“用勇气劈开风浪”，可你的声音小得连第一排都听不清。'),
      S([['旁白', '正式演出时，饰演“海怪”的方方不小心踩到自己的披风，一头撞翻了道具船，还把你撞进了“海”里。'], ['观众', '哈哈哈哈——'], ['小方', '……这就是“不堪回首”的回忆吗？', 'thought']], '历史剧演出事故现场'),
      T('teacher', 'school', '和林老师商量重排一遍', '林老师在后台。', [['林老师', '出点意外没关系，大家都很开心。不过为了下周的新生展示，还是再认真重排一次吧。'], ['方方', '这次我绝对不穿带披风的戏服！']]),
      W('schoolyard', '帮大家修好道具船、补好幕布', '按 E 修补道具。', 6, '修补道具', '道具船被重新粘好，幕布上的“海”也补得看不出破绽。'),
      G('homefront', '放学回栖霞社区，把演出服还回去', '回栖霞社区街道。')
    ],
    end: [['旁白', '虽然出了丑，但多年以后回想起来，大概还会忍不住笑出声吧。']]
  });

  ch({ t: '画笔下的方舟', sub: '美术课 · 你心里的“方舟”', time: [14, 20], wx: 'sunny', start: 'schoolyard', reward: 150,
    introText: '美术课的主题是“方舟”',
    intro: [['林老师', '历史老师给大家讲了一段方岛先民乘方舟漂洋过海的故事。今天美术课，就画你心里的“方舟”。']],
    steps: [
      G('bookstore', '去方岛书城翻翻画册，找找灵感', '方岛书城二层。'),
      C('bookstore', 3, '画材', '在书城附近把素描纸、颜料和画笔买齐', '你挑了几支柔和的水彩笔。'),
      V('homefront', '回家摊开画纸，先画一个方块小人和他的家人', '回栖霞社区街道附近。', '画着画着，海面上多了一栋带落地窗的小房子，旁边还有一只三脚橘猫的剪影。'),
      W('homefront', '把画完成：一座不规则的、凹凸有致的方岛', '按 E 继续作画。', 6, '画方舟与方岛', '方岛的形状不像任何标准图形，海岸线弯弯曲曲，像被海水随意咬出来的缺口。'),
      V('schoolyard', '把画带回学校，在班级画展上展示', '回方岛学院前广场。', '林老师在你画前站了很久，说：“这不是船，这是家。”'),
      S([['方方', '你这画的什么呀，怎么还有只三条腿的猫？'], ['小方', '这是方舟。我们大家的方舟。']], '向大家介绍自己的画')
    ],
    end: [['旁白', '画纸上的海是蓝的，天是亮的，一家人整整齐齐，一只猫趴在窗台上。']]
  });

  ch({ t: '天才的发明', sub: '发明大赛 · 蒸汽机模型', time: [10, 30], wx: 'sunny', start: 'schoolyard', reward: 160,
    introText: '方岛学院科技节要举办发明大赛',
    intro: [['林老师', '下个月是方岛学院科技节，发明大赛开始报名。谁想参加？'], ['方方', '我！我要发明一个自动喂猫机！'], ['小方', '那我要做一个蒸汽机模型。', 'thought']],
    steps: [
      G('digital', '去数码港和二手摊收集可用零件', '数码港附近。'),
      C('digital', 4, '废品材料', '在数码港周围收集小马达、铜管、齿轮和木板', '老板们听说你们要做发明，便宜卖给你们不少边角料。'),
      V('homefront', '回家动手组装蒸汽机模型', '回栖霞社区街道附近。', '铜管弯得歪歪扭扭，一通电，小马达转了两圈就停了。'),
      S([['方方', '哈哈哈，这转得比蜗牛还慢！'], ['小方', '……一定是原理没搞对。', 'thought']], '第一次试运行失败'),
      G('bookstore', '去方岛书城图书馆借《方族技术史简编》找原理', '方岛书城。'),
      T('fangfang', 'bookstore', '在书店门口和方方一起翻书查资料', '方方也凑过来看。', [['方方', '你看这里！“密闭容器内气体受热膨胀推动活塞。”'], ['小方', '我们把铜管封死，加热看看？']]),
      G('homefront', '回栖霞社区，按书上的原理重新调整装置', '回栖霞社区街道。')
    ],
    end: [['旁白', '科学的种子，有时就藏在一堆歪歪扭扭的铜管和木块里。']]
  });

  ch({ t: '地板是岩浆！', sub: '和方琪的客厅大冒险', time: [15, 0], wx: 'sunny', start: 'living', reward: 140,
    introText: '爷爷奶奶回了天空王国，方佳和玲阅也出门了',
    intro: [['方琪', '哥哥！现在没人管我们了！来玩地板是岩浆吧！'], ['小方', '……先说好，不能把客厅弄乱。', 'thought'], ['廿七', '喵。']],
    steps: [
      V('living', '宣布游戏开始：地板是岩浆，只能踩沙发和垫子', '一楼客厅。', '方琪把抱枕一个个铺在地上当作“安全岛”，动作熟练得让人怀疑她练过。'),
      W('living', '和方琪在“岩浆”上运送救援物资（抱枕）', '按 E 搬运抱枕。', 8, '运送抱枕', '你小心翼翼踩着抱枕走，方琪在旁边笑得东倒西歪，廿七跳上沙发扶手看热闹。'),
      G('kitchen', '安全抵达“厨房岛”，做一份特制巧克力布丁', '一楼厨房。'),
      C('kitchen', 3, '甜点材料', '在厨房附近把可可粉、面粉和奶油找齐', '厨房里飘着甜甜的可可香。'),
      W('kitchen', '和方琪一起搅拌、蒸烤巧克力布丁', '按 E 动手。', 6, '做巧克力布丁', '方琪忍不住偷吃了一口奶油，嘴巴边上沾了一圈白胡子。'),
      V('living', '端回客厅，把厨房收拾干净', '回一楼客厅。', '你们把抱枕归位、擦干净台面，假装什么都没发生过。')
    ],
    end: [['方琪', '哥哥，下次我们还玩地板是岩浆！'], ['小方', '下次……等爸妈不在再说吧。', 'thought']]
  });

  ch({ t: '太空猫廿七', sub: '廿七占领全家', time: [9, 50], wx: 'sunny', start: 'living', reward: 140,
    introText: '廿七的弹跳能力似乎又变强了',
    intro: [['方琪', '哥哥！廿七跑到冰箱顶上了！'], ['小方', '它一只三脚猫，怎么上去的？', 'thought']],
    steps: [
      V('kitchen', '在厨房寻找失踪的廿七', '一楼厨房。', '冰箱顶上露出半只橘色的爪子和一条晃来晃去的尾巴。'),
      G('living', '用小鱼干把廿七从冰箱上引下来', '回客厅。'),
      C('living', 3, '小鱼干与逗猫棒', '在客厅附近把廿七藏起来的小鱼干和玩具找齐', '廿七蹲在高处，居高临下地看着你忙来忙去。'),
      V('living', '跟在乱窜的廿七后面：窗台、沙发背、书架顶', '在客厅附近追它。', '它跳上书架，又蹿上窗台，最后稳稳蹲在二楼走廊栏杆上，像一尊橘色的小雕像。'),
      T('fangjia', 'living', '请方佳帮忙把廿七从二楼引下来', '方佳正好回来。', [['方佳', '三脚猫的平衡感比你想的强多了。别硬抱，用航空箱。'], ['小方', '……它是不是已经把自己当这个家的主人了？'], ['方佳', '猫都这样。']]),
      V('living', '把廿七抱回它的窝，任务完成', '回客厅。', '廿七在窝里转了两圈，满意地打了个哈欠。')
    ],
    end: [['旁白', '小小的三脚橘猫，就这样大摇大摆地住进了全家的心。']]
  });

  ch({ t: '我们就是，方岛探险队！', sub: '老城区秘密探险', time: [13, 40], wx: 'sunny', start: 'homefront', reward: 170,
    introText: '方方抱着一本旧地图来敲门',
    intro: [['方方', '小方！我淘到一本旧地图，上面标着老城区好几个神秘地点！'], ['小方', '……不会又是哪个店家的宣传单吧？'], ['方方', '这次是真的！我们组成方岛探险队！']],
    steps: [
      G('oldtown', '和方方到老城区入口集合', '老城区在市中心南侧，巷子又窄又旧。'),
      C('oldtown', 4, '探险线索', '在老城区巷口把地图上标记的四处线索找齐', '旧招牌、门牌号、褪色的涂鸦，每一处都藏着一点方岛的过去。'),
      V('oldwell', '钻进巷子深处，找到第一处“密道”', '老城巷的老井。', '老井早就不出水了，井沿被磨得光滑。旁边的砖墙上有一块颜色不同的石砖，你轻轻一按，它转了半圈。'),
      G('oldsign', '在叠压的旧招牌下找到下一行暗语', '巷子里的叠压招牌。', '三层招牌叠在一起，最底下那层露出“北行三十步”。'),
      M('puzzle', '按地图解开老巷机关谜题', '按提示完成小游戏。'),
      G('oldrope', '沿着横街晾衣绳，找到藏起来的旧木箱', '老城横街。', '木箱半掩在墙角，里面是一张泛黄的老照片：几十年前的方岛海边，也站着一群方块小人。'),
      S([['方方', '这是……以前的方岛？'], ['小方', '我们发现了不得了的秘密！', 'thought'], ['方方', '方岛探险队，第一次任务成功！']], '发现老照片的秘密')
    ],
    end: [['旁白', '夕阳把老城的影子拉得很长。有些秘密不惊天动地，却让人和这片土地悄悄连在了一起。']]
  });

  ch({ t: '交换市场', sub: '中心花园广场 · 邻里交换集市', time: [9, 40], wx: 'sunny', start: 'homefront', reward: 150,
    introText: '周末的中心花园广场摆满了小摊',
    intro: [['妈妈', '今天中心花园有邻里交换集市，把你们用不上的旧玩具、旧书整理出来，换点自己喜欢的东西。'], ['方琪', '那我可以换贴纸吗？'], ['方佳', '先把东西分类。']],
    steps: [
      C('living', 4, '闲置物品', '在家把旧书、旧模型、多余的小摆件整理出来', '你翻出一盒旧积木、几本看过的漫画和一个缺了零件的机器人。'),
      G('community', '和方琪提着袋子去中心花园广场', '社区花园。'),
      V('community', '在广场支起“方家小摊”，摆好物品', '找个空位。', '刚摆好就有邻居带着小孩过来看，方琪紧张得躲在你身后。'),
      W('community', '和其他小朋友交换物品，守摊、介绍、讨价还价', '按 E 守摊。', 8, '守摊交换', '你用旧积木换了一架二手望远镜模型，方琪用贴纸换了一颗玻璃弹珠。'),
      T('fangfang', 'community', '和也来摆摊的方方交换“宝贝”', '方方的摊位就在旁边。', [['方方', '我这有个会发光的指南针，换你那本旧漫画怎么样？'], ['小方', '成交！']]),
      G('homefront', '收摊回家，把换来的望远镜擦干净', '回栖霞社区街道。')
    ],
    end: [['旁白', '旧的东西去了新主人手里，新的故事又开始了。']]
  });

  ch({ t: '廿七的社交危机', sub: '灰猫入侵 · 方方的“高科技”装备', time: [10, 20], wx: 'sunny', start: 'yard', reward: 150,
    introText: '一只高大的灰猫出现在后院墙上',
    intro: [['方琪', '哥哥！有只大灰猫凶廿七！'], ['小方', '廿七右后腿少一只脚，打不过它的。', 'thought'], ['方方', '别怕！我发明了“非致命威慑气球装备”！']],
    steps: [
      V('yard', '去后院看看正在对峙的廿七和灰猫', '后院。', '灰猫站在墙头居高临下，廿七压低身子，尾巴炸成一把鸡毛掸子。'),
      C('yard', 3, '装备材料', '在后院周围把气球、彩带和空塑料瓶找齐', '方方从背包里掏出一卷胶带，信心满满。'),
      W('yard', '和方方一起组装“非致命威慑气球装备”', '按 E 组装。', 8, '组装装备', '气球绑在塑料瓶上，一拉绳子就会“砰”地弹起来，还挂满彩色纸条。'),
      S([['方方', '看我的！三、二、一——发射！'], ['旁白', '气球“砰”地炸开，彩带乱飞。灰猫愣了一下，炸着毛翻下墙头跑了。廿七挺起胸膛，对着墙头“喵”了一声。']], '启动气球装备吓退灰猫'),
      T('fangjia', 'yard', '请方佳来看看廿七有没有受伤', '方佳检查了一下。', [['方佳', '没受伤，就是吓着了。你们那个装备还挺管用，没有真的伤到那只灰猫。'], ['小方', '方方，你这发明居然真有用。'], ['方方', '那当然！我可是未来的大发明家！']]),
      G('living', '把廿七抱回客厅，给奖励小鱼干', '回客厅。')
    ],
    end: [['旁白', '廿七趴在沙发正中央，像位打了胜仗的将军。']]
  });

  ch({ t: '意外的礼物', sub: '周末下午 · 一盒凝胶', time: [15, 20], wx: 'sunny', start: 'living', reward: 200,
    introText: '一个安静的周末下午，家里各自忙着各自的事',
    intro: [['旁白', '妈妈在厨房研究新点心，烤箱里飘出黄油香；方佳在楼梯下的实验室里摆弄着一盒盒凝胶。'], ['方佳', '小方，你的望远镜调好了吗？'], ['小方', '差不多了，就差最后校准。']],
    steps: [
      W('living', '在客厅调试望远镜，校准镜筒和支架', '按 E 调试。', 6, '调试望远镜', '你把镜筒对准窗外的大榕树，树叶的脉络清晰得像在眼前。'),
      G('kitchen', '去厨房帮妈妈试吃新烤的小饼干', '一楼厨房。'),
      V('kitchen', '偷吃一块方琪藏起来的饼干，结果被当场抓获', '厨房。', '方琪叉着腰：“哥哥！那是留给廿七的！”'),
      G('stairdoor', '去楼梯下的小门，看看方佳在忙什么', '一楼楼梯下的秘密基地。'),
      S([['旁白', '方佳从实验台下面拿出一个包装简单的小盒子，递到你面前：“给你。上次台风天你安抚方琪，还有帮我收拾线缆——这是谢礼。”'], ['小方', '给我的？', 'thought'], ['方佳', '打开看看。']], '收下方佳递来的礼物'),
      V('living', '拆开盒子——里面是一枚亲手做的方岛与云朵书签', '回客厅。', '透明凝胶凝固成一朵小小的云，里面封着一片方岛的榕树叶，在阳光里泛着微光。'),
      T('fangqi', 'living', '一家人聚到客厅，拍一张全家福', '方琪举着相机跑过来，廿七也跳上了沙发。', [['方琪', '都看镜头！一、二、三——！'], ['妈妈', '晚上想吃什么？'], ['爸爸', '今天我来下厨。'], ['小方', '谢谢大家。']])
    ],
    end: [['旁白', '相机“咔嚓”一声。窗外海面亮晶晶的，玻璃上映着一家人的影子，还有一只三条腿的橘猫。'], ['小方', '这就是我在方岛的生活。', 'thought'], ['旁白', '《小方趣生活1》完。']]
  });

  // ============ 第二部《小方趣生活2》第 51–100 章（康岛篇 → 方岛炎炎 → 长夏未央 → 暑气渐收） ============
  var B2 = [
    // —— 第六卷 康岛旅行，快乐假期（51–65）——
    { t: '康岛日记', sub: '旋转椅小仪式 · 一个特等奖', time: [8, 10], wx: 'sunny', start: 'room', reward: 120,
      introText: '清晨，在书桌前查一查纸飞机怎么飞得更远',
      intro: [['旁白', '清晨的光落在书桌上。小方转了两圈旋转椅，才郑重地点开搜索框。'], ['小方', '怎么折纸飞机飞得更远……机翼要对称，重心要往前。', 'thought'], ['方琪', '哥哥又在查资料啦！']],
      steps: [
        U('roompc', '坐在旋转椅上查“纸飞机怎么飞得更远”', '书桌电脑前。', [['旁白', '搜索结果一条条跳出来：机翼展弦比、重心位置、投掷角度。小方把要点记在便签上。'], ['小方', '原来关键是机头要有一点重量。']]),
        G('living', '楼下突然传来“砰”的一声撞门——去看看', '一楼客厅。'),
        U('living', '听爸爸宣布“我中奖了！！”', '爸爸举着一张银色卡片冲进客厅。', [['爸爸', '我中奖了！！方岛一周年年会——康岛双家庭尊享度假，特等奖！'], ['妈妈', '你先别激动，我看看兑奖页面是不是真的……'], ['方琪', '康岛！是那个有果冻海和游乐园的康岛吗？'], ['爸爸', '白纸黑字，官方兑奖页面，千真万确！']]),
        S([['旁白', '康岛，方岛集团的附属度假岛。两家人，九口，加一只猫——假期就这样从天而降。'], ['小方', '先把纸飞机折好，带上。', 'thought']], '把银色中奖卡和纸飞机收进背包')
      ],
      end: [['旁白', '《小方趣生活2》的故事，从一张银色卡片开始。']]
    },
    { t: '出发！向着云与海的彼岸！', sub: '两家人 · 兵分两路', time: [9, 0], wx: 'sunny', start: 'living', reward: 130,
      introText: '两家人化身高效率作战单位，分头准备车和行李',
      intro: [['妈妈', '今天把行李都收拾好，明天一早就出发。'], ['小方', '我去方方家对清单！']],
      steps: [
        U('room', '上楼收拾自己的行李', '二楼房间。', [['旁白', '换洗衣服、防晒帽、小望远镜，还有折好的纸飞机。背包塞得鼓鼓囊囊。'], ['方琪', '哥哥等等我！我的小黄鸭要坐最外面！']]),
        G('ffhall', '去方方家对出行清单', '方方家玄关。'),
        U('ffhall', '和方方逐项核对付两家九口加一猫的行李', '方方家的玄关。', [['方方', '帐篷、泳镜、猫粮、廿七的航空箱——都齐了！'], ['小方', '牙刷带了吗？'], ['方方', '……带了！吧？']]),
        G('garage', '把行李搬进爸爸的银色房车', '小方家车库门口。'),
        S([['爸爸', '车加满，行李上车，明早六点出发。'], ['妈妈', '是不是把咱家未来十年的惊喜都预支了。'], ['旁白', '两家人在门口击了个掌，像一支准备充分的探险队。']], '行李装车完毕')
      ],
      end: [['旁白', '银色房车的尾灯亮起，映着两家人按捺不住的笑。']]
    },
    { t: '海上，路上，心上', sub: '银色房车 · 跨海大桥', time: [10, 30], wx: 'sunny', start: 'bridge', reward: 130,
      introText: '银色房车驶离跨海大桥，进入一片平滑无际的海上旅途',
      intro: [['方琪', '哇——外面全是海！'], ['妈妈', '坐稳了，别把脸贴玻璃上。']],
      steps: [
        V('bridge', '在跨海大桥上看看两边的海', '跨海大桥。', '桥身像一条被阳光晒得发亮的银线，两边是铺到天边的蓝。'),
        U('bridge', '让爸爸在观景带停一下车，拍张出发合影', '跨海大桥观景带。', [['爸爸', '都下车活动活动，拍张照。'], ['方方', '我举廿七！小方你站那边！'], ['旁白', '快门声里，海风把每个人的头发都吹向了同一个方向。']]),
        S([['小方', '海上，路上，还有心上——都有点满。', 'thought'], ['旁白', '房车重新汇入车流，向着云与海的彼岸驶去。']], '回到房车继续出发')
      ],
      end: [['旁白', '公路在车轮下向远方铺开，海一直在右边陪着。']]
    },
    { t: '缆车悠悠', sub: '莲叶中转枢纽 · 换乘跨海缆车', time: [15, 0], wx: 'sunny', start: 'kd_lotus', reward: 140,
      introText: '房车停在“莲叶”中转枢纽，换乘缆车',
      intro: [['旁白', '三天的车程在一个叫“莲叶”的小岛画上句号。房车停稳，前方是通往康岛的缆车站。'], ['妈妈', '行李轻装，只带随身包。']],
      steps: [
        V('kd_lotus', '在莲叶中转枢纽找到缆车入口', '莲叶岛 · 缆车中枢。', '中转枢纽像一片舒展的莲叶，缆索从叶心伸向海天深处。'),
        U('kd_lotus', '登上跨海缆车，看海岛的轮廓越来越近', '莲叶岛 · 缆车中枢。', [['方琪', '我们在飞！在海上飞！'], ['方方', '看那边！酒店的楼！'], ['旁白', '轿厢轻轻晃着，脚下是透明感的果冻海，海岛的气息一点点涌进来。']]),
        S([['小方', '三天车程，就为了这一眼。', 'thought']], '缆车缓缓驶入康岛站')
      ],
      end: [['旁白', '缆车悠悠，把两家人稳稳送上了康岛。']]
    },
    { t: '康岛！我们来啦！', sub: '两家九口加一猫 · 落地康岛', time: [17, 30], wx: 'sunny', start: 'kd_hotel', reward: 150,
      introText: '两家九口加一猫，终于踏上了康岛',
      intro: [['旁白', '下午五点，暖金色的阳光把“康岛”两个字照得发亮。'], ['方琪', '康岛！我们来啦——！'], ['爸爸', '先到酒店办理入住。']],
      steps: [
        V('kd_hotel', '走到康岛国际大酒店门廊', '康岛国际大酒店 · 门廊。', '门廊的白色立柱高高撑起，海风穿过廊下，带着一点点咸和甜。'),
        U('kd_hotel', '带着一家人和廿七走进酒店大堂', '康岛国际大酒店 · 门廊。', [['前台', '欢迎来到康岛国际大酒店，您的两间海景房已经准备好了。'], ['方方', '廿七也能上楼吗？'], ['前台', '当然，小家伙有专属的宠物欢迎礼。'], ['妈妈', '好了好了，先把行李放上去。']]),
        S([['旁白', '电梯门合上，楼层数字一层层往上跳。两家的康岛假期，正式落地。']], '拿上房卡上楼')
      ],
      end: [['旁白', '窗外，是康岛一整片被夕阳染暖的海。']]
    },
    { t: '傍晚的狂欢', sub: '酒店 23 楼 · 海景与晚风', time: [19, 20], wx: 'sunny', start: 'kd_hotelRoom', reward: 150,
      introText: '23 楼海景房，柔软床垫抚慰一路疲惫',
      intro: [['方琪', '哇！床好软！我陷进去了！'], ['小方', '窗外看得见整个乐园的灯。']],
      steps: [
        V('kd_hotelRoom', '推开海景房的落地窗', '康岛国际大酒店 · 23 楼海景房。', '晚霞把海面铺成橘子汽水的颜色，远处的摩天轮亮起第一圈灯。'),
        U('kd_hotelRoom', '在窗边小桌歇一歇，数楼下亮起的灯', '康岛国际大酒店 · 23 楼海景房。', [['爸爸', '今晚哪也不去，就在酒店好好吃一顿。'], ['方方', '我听说楼下泳池晚上也开！'], ['小方', '那吃完就去看看。']]),
        G('kd_pool', '下楼去酒店泳池边转转', '康岛国际大酒店 · 泳池。'),
        S([['旁白', '泳池的水蓝得发亮，水面上浮着几盏小灯。两家人在池边坐成一排，笑声被晚风送出去很远。'], ['小方', '这才是假期。', 'thought']], '在泳池边的晚风里坐一会儿')
      ],
      end: [['旁白', '第一夜，所有人都睡得特别香。']]
    },
    { t: '温泉岛', sub: '落地窗阳光 · 疗愈的汤池', time: [9, 30], wx: 'sunny', start: 'kd_hotelRoom', reward: 150,
      introText: '上午的阳光铺进落地窗，今天去温泉岛',
      intro: [['妈妈', '今天去温泉岛，把坐车的累都泡掉。'], ['方琪', '泡汤！泡汤！']],
      steps: [
        G('kd_hs', '一家人在暖阳里走到温泉岛牌坊', '温泉岛 · 牌坊。'),
        U('kd_hspool', '换好衣服，把脚探进温热的汤池', '温泉岛 · 汤池。', [['旁白', '热汽从水面慢慢升起来，像一层薄薄的纱。'], ['小方', '呼——肩膀一下子就松了。'], ['爸爸', '这水温刚刚好。'], ['方琪', '廿七不能进来哦，猫猫怕烫！']]),
        S([['旁白', '阳光透过蒸汽落在每个人脸上。旅途的疲惫，被一池暖汤轻轻熨平。']], '在温泉岛多坐一会儿')
      ],
      end: [['旁白', '泡完汤，连走路都轻了几分。']]
    },
    { t: '康岛大马戏团', sub: '被键盘声吵醒 · 马戏团表演日', time: [8, 30], wx: 'sunny', start: 'kd_hotelRoom', reward: 160,
      introText: '一大早被隔壁的键盘声吵醒——今天是马戏团表演日',
      intro: [['旁白', '清晨，隔壁传来“哒哒哒”的键盘敲击声，把小方从梦里敲醒。'], ['方方', '醒了没！今天马戏团表演日，去晚了没座位！']],
      steps: [
        U('kd_hotelRoom', '揉揉眼睛爬起来，背上包出门', '康岛国际大酒店 · 23 楼海景房。', [['小方', '你几点起来的……'], ['方方', '六点！我查好了节目单，十点半是大型驯兽和空中飞人。']]),
        G('kd_park', '两家人赶到康岛大马戏团乐园大门', '康岛大马戏团 · 乐园大门。'),
        U('kd_tent', '钻进大帐篷看马戏表演', '康岛大马戏团 · 大帐篷。', [['旁白', '灯光暗下来，一束追光打在中央。空中飞人手拉着手荡出去，全场“哇”地一声。'], ['方琪', '哥哥快看！那个小丑在抛彩球！'], ['小方', '（鼓掌）真厉害……'], ['妈妈', '别光顾着看，袋子里的爆米花分一下。']]),
        U('kd_ferris', '散场后去坐摩天轮，从最高处看海', '摩天轮。', [['方方', '到顶了！整个康岛都在脚底下！'], ['小方', '那边是酒店，那边是我们来的方向。']]),
        S([['旁白', '摩天轮缓缓转过最高点，把乐园的彩旗和笑声都收进了视野。']], '从摩天轮上下来')
      ],
      end: [['旁白', '这一天，笑声比海浪还响。']]
    },
    { t: '赤道上的冬日奇迹', sub: '凌晨出发 · 极光穹顶冰雪王国', time: [5, 40], wx: 'cloudy', start: 'kd_hotel', reward: 170,
      introText: '凌晨出发，去极光穹顶看冰雪王国',
      intro: [['旁白', '天还墨黑，两家人裹着厚外套在大堂集合。'], ['小方', '赤道上……看雪？', 'thought'], ['方方', '到了你就知道了！']],
      steps: [
        G('kd_aurora', '乘接驳车到极光穹顶入口', '极光穹顶 · 入口。'),
        U('kd_aurora', '推门走进冰雪王国', '极光穹顶 · 入口。', [['旁白', '门一开，冷气裹着雪光扑面而来。穹顶之上，绿色的极光像绸带一样缓缓流动。'], ['方琪', '真的是雪！好厚！'], ['爸爸', '外面赤道，里面冬天——这就是技术。'], ['方方', '小方，接招！']]),
        S([['旁白', '雪球在风雪里飞来飞去，两个爸爸被砸得连连后退。赤道上的冬日奇迹，成了全家人记忆里最清凉的一页。']], '在雪地里玩到鼻子通红')
      ],
      end: [['旁白', '脱下厚手套，指尖还留着雪的温度。']]
    },
    { t: '云端胶囊', sub: '冰雪归来 · 胶囊旅馆奇遇', time: [11, 0], wx: 'sunny', start: 'kd_aurora', reward: 160,
      introText: '从冰雪王国回来仍意犹未尽，今晚体验云端胶囊',
      intro: [['方琪', '我还没玩够雪……'], ['妈妈', '先去办入住，晚上再过来。']],
      steps: [
        G('kd_capsule', '到云端胶囊旅馆看看今晚的“小窝”', '云端胶囊 · 胶囊旅馆。'),
        U('kd_capsule', '钻进胶囊舱，体验满满科技感的上下铺', '云端胶囊 · 胶囊旅馆。', [['旁白', '一排排圆角胶囊舱像蜂巢，每个里面都有小灯、小桌板和一面圆窗。'], ['方方', '这个好酷，像太空舱！'], ['小方', '两个胶囊还能用短波联系，等下试试。']]),
        S([['旁白', '夜里，小方躺在胶囊里，透过圆窗看见康岛的星星。'], ['小方', '晚安，云端。', 'thought']], '在胶囊里躺下休息')
      ],
      end: [['旁白', '一夜好梦，连呼吸都像带着云。']]
    },
    { t: '风味岛吃货记', sub: '夕阳如蜂蜜 · 美食巡礼', time: [17, 40], wx: 'sunny', start: 'kd_capsule', reward: 170,
      introText: '傍晚去风味岛，来一场美食巡礼',
      intro: [['方方', '我列了七家必吃！七家！'], ['小方', '你的胃装得下吗……'], ['爸爸', '走，奉陪到底。']],
      steps: [
        G('kd_foodMap', '到风味岛美食地图前研究路线', '风味岛 · 美食地图。'),
        W('kd_food', '跟着地图逐摊打卡：烤肉、海鲜、甜品……', '按 E 品尝一家。', 6, '美食打卡', '第一口下去，小方就明白为什么方方写了七家。'),
        V('kd_food', '捧着最后一杯冰饮站上观景台', '风味岛 · 观景台。', '夕阳像蜂蜜一样铺满海天，连风里都是甜的。'),
        S([['爸爸', '这一趟，值了。'], ['妈妈', '明天开始少吃一点。'], ['方琪', '不要——']], '一家人摸着肚子笑成一团')
      ],
      end: [['旁白', '风味岛的甜，留在舌尖上很久。']]
    },
    { t: '沸腾之海！', sub: '海上冒险 · 浮潜与游轮', time: [8, 30], wx: 'sunny', start: 'kd_hotelRoom', reward: 180,
      introText: '清晨阳光照醒，今天去海上冒险',
      intro: [['方琪', '大海！我听见大海在喊我！'], ['妈妈', '防晒涂了没有？']],
      steps: [
        G('kd_beach', '一家人来到康岛海滩', '康岛海滩。'),
        U('kd_dive', '戴上面镜去浮潜，看海底的鱼群', '康岛浮潜下水点。', [['旁白', '把头埋进水里的一瞬间，世界安静了。阳光在水底摇成一格一格亮斑，鱼群像一把撒开的硬币。'], ['小方', '……（屏住呼吸）'], ['方方', '看到那条蓝色的了吗！好大！']]),
        G('kd_cruise', '换乘游轮，出海兜一圈', '康岛游轮码头。'),
        S([['旁白', '游轮犁开果冻一样的海面，浪花在船尾翻成一条白线。所有人扶着栏杆，任海风把笑声吹散。'], ['小方', '沸腾之海——原来是真的在沸腾。', 'thought']], '在甲板上吹海风')
      ],
      end: [['旁白', '回程时，每个人的头发都硬邦邦地立着，像被海风定了型。']]
    },
    { t: '地心传来的暖意', sub: '火山岛 · 泥浆与地热', time: [11, 20], wx: 'sunny', start: 'kd_hotelRoom', reward: 180,
      introText: '肚子咕噜叫醒的早晨，去火山岛感受地心的暖意',
      intro: [['肚子的声音', '咕噜——'], ['方琪', '哥哥的肚子在讲话！'], ['小方', '……先去吃早饭，再去火山岛。']],
      steps: [
        G('kd_volcano', '走进火山岛地热谷', '火山岛 · 地热谷。'),
        U('kd_mud', '把脚伸进温热的火山泥浆池', '火山泥浆池。', [['旁白', '泥浆“咕嘟”冒了一个泡，暖意顺着脚底一路爬到心口。'], ['方方', '这泥巴滑滑的，像巧克力酱。'], ['小方', '别说了，我又饿了。']]),
        V('kd_volcanoView', '登上火山观景台，看白汽从谷底升起', '火山观景台。', '白汽一缕缕升上山口，远处的海在热气后面晃成一片金。'),
        S([['爸爸', '火山底下是地热，把海水烧暖，也把这一整片岛托起来。'], ['妈妈', '地心传来的暖意，大概就是这个意思。']], '离开火山岛')
      ],
      end: [['旁白', '那天晚上，小方的梦里都是暖烘烘的。']]
    },
    { t: '最后的野餐', sub: '炙热诚意 · 绿坪野餐', time: [10, 40], wx: 'sunny', start: 'kd_hotel', reward: 190,
      introText: '假期尾声，在绿坪铺开最后的野餐',
      intro: [['旁白', '康岛“炙热诚意”的阳光切开窗帘，把房间照得暖洋洋的。'], ['妈妈', '今天哪也不赶，就在绿坪野餐。'], ['方方', '我去占树荫！']],
      steps: [
        G('kd_greenTent', '两家人扛着大包小包走到绿坪帐篷', '绿坪帐篷。'),
        W('kd_green', '铺开野餐垫，把三明治、水果和小蛋糕摆好', '按 E 摆一样。', 6, '摆野餐', '方琪把最后一只草莓郑重地摆在了正中央。'),
        U('kd_green', '全家人围坐在一起，举杯说“干杯”', '绿坪野餐区。', [['爸爸', '敬这个假期。'], ['妈妈', '敬辛苦开车的爸爸。'], ['方方', '敬康岛！'], ['方琪', '敬廿七！'], ['小方', '敬……下一趟旅行。']]),
        S([['旁白', '风从草坪上滚过去，吹动了野餐垫的边角。没有人急着说话，这一刻安静得刚刚好。']], '在草地上躺一会儿')
      ],
      end: [['旁白', '假期的最后一天，慢得像一块正在融化的奶油。']]
    },
    { t: '海风记得我们来过', sub: '退房 · 告别康岛', time: [15, 0], wx: 'sunny', start: 'kd_hotel', reward: 220,
      introText: '空调低鸣送走最后清凉，该和康岛说再见了',
      intro: [['旁白', '房间里的空调低低地响着，窗外海面亮得睁不开眼。'], ['妈妈', '东西都检查一遍，别落东西。'], ['方琪', '我的小黄鸭呢？']],
      steps: [
        U('kd_hotelRoom', '回房间最后检查一遍行李', '康岛国际大酒店 · 23 楼海景房。', [['方方', '都带齐了。小黄鸭在方琪怀里。'], ['小方', '窗帘……再看一眼吧。'], ['旁白', '小方站在落地窗前，把这片海认认真真记在心里。']]),
        G('kd_hotel', '下楼退房', '康岛国际大酒店 · 门廊。'),
        G('kd_ferry', '一家人来到码头，登上返程的度假专线', '康岛度假专线 · 码头。'),
        S([['旁白', '船离岸了。康岛在身后一点点变小，浪花把码头的声音拉长。'], ['小方', '海风会记得我们来过。', 'thought'], ['方方', '下次还来！带着冰沙和小面包一起来！']], '向着方岛返航')
      ],
      end: [['旁白', '《小方趣生活2》第一卷《康岛旅行》完——但夏天，才刚刚开始。']]
    },
    // —— 第七卷 方岛炎炎，奇幻夏日（66–80）——
    { t: '枕头里的秘密星球', sub: '周日清晨 · 赖床的想象', time: [8, 0], wx: 'sunny', start: 'room', reward: 140,
      introText: '周日清晨，枕头里好像藏着一颗秘密星球',
      intro: [['旁白', '阳光爬上窗帘缝，小方把脸埋进枕头，脑子里却开始长出奇奇怪怪的念头。'], ['小方', '如果枕头里有一颗星球……它的居民会不会也在这个点赖床？', 'thought']],
      steps: [
        U('roombed', '在床上再赖五分钟，构思“枕头星球”', '上下铺前。', [['方琪', '哥哥起床！太阳晒屁股啦！'], ['小方', '再等一分钟，星球还没转完一圈。'], ['方琪', '什么星球？我也要看！']]),
        V('roomwin', '拉开窗帘，把“秘密星球”画进本子里', '房间落地窗。', '窗外云很白，风把晾在阳台的衣角吹得一鼓一鼓，像星球上的小旗。'),
        S([['旁白', '早餐的香味从楼下飘上来。秘密星球的事，等吃完再说。']], '下楼吃早餐')
      ],
      end: [['旁白', '那个本子上的“星球”，后来又多画了好几页。']]
    },
    { t: '猫屁股黑客！', sub: '周末下午 · 廿七踩上键盘', time: [14, 0], wx: 'sunny', start: 'room', reward: 140,
      introText: '周末下午，廿七在电脑桌前“工作”',
      intro: [['旁白', '小方只是去倒了杯水，回来就看到屏幕上的窗口全都变了样。'], ['小方', '……我的文档呢？', 'thought']],
      steps: [
        U('roompc', '抢救被“黑客”入侵的电脑', '书桌电脑前。', [['旁白', '屏幕角落，廿七正端端正正坐在键盘上，尾巴一甩一甩，时不时还伸出右前爪按两下回车。'], ['小方', '黑客竟是……猫屁股。'], ['方琪', '廿七好厉害！它在帮你打字！'], ['小方', '它把我的文件夹重命名成了“喵喵喵”。']]),
        G('living', '抱着廿七下楼，看看还有没有“同伙”', '一楼客厅。'),
        U('living', '把“猫屁股黑客”的事迹讲给全家人听', '一楼客厅。', [['方方', '这叫技术型捣蛋猫！'], ['方佳', '建议给键盘加个盖子。'], ['妈妈', '廿七，过来，不许再踩哥哥电脑。'], ['旁白', '廿七“喵”了一声，跳上交换机趴下，像什么都没发生过。']]),
        S([['小方', '行吧，今天的工作总结：防猫。']], '把键盘盖上')
      ],
      end: [['旁白', '“猫屁股黑客”从此成了家里的固定笑话。']]
    },
    { t: '街头追捕令', sub: '放学铃后 · 街头的追捕游戏', time: [16, 20], wx: 'sunny', start: 'homefront', reward: 140,
      introText: '放学铃一响，孩子们在街区里玩起了追捕游戏',
      intro: [['方方', '追捕令已发布！目标——小方！'], ['小方', '凭什么是我？'], ['方琪', '因为哥哥跑得慢！']],
      steps: [
        G('community', '跑向社区花园躲藏', '社区花园。'),
        W('community', '在花坛和树丛间来一场追捕拉锯战', '按 E 躲闪冲刺。', 6, '追捕躲闪', '你借着花坛一个侧身甩开了方方，方琪笑得直拍手。'),
        S([['方方', '不追了不追了，跑不动了……'], ['小方', '认输？'], ['方方', '才没有！明天继续！']], '在花园长椅上喘口气')
      ],
      end: [['旁白', '夕阳把几个人的影子拉得老长。']]
    },
    { t: '方氏兄弟解决烦恼有限公司', sub: '尤其是骨牌 · 开业大吉', time: [9, 30], wx: 'sunny', start: 'ffhall', reward: 150,
      introText: '小方和方方决定开办一家“解决烦恼公司”',
      intro: [['方方', '公司名字我想好了——方氏兄弟解决烦恼有限公司！'], ['小方', '主营业务呢？'], ['方方', '尤其是骨牌。']],
      steps: [
        U('ffhall', '在方方家玄关写下公司招牌和价目表', '方方家玄关。', [['旁白', '招牌是用硬纸板剪的，歪歪扭扭写着“解决烦恼，童叟无欺”。'], ['小方', '价目表：一次一个冰淇淋。'], ['方方', '成交！']]),
        G('community', '把摊子摆到社区花园', '社区花园。'),
        W('community', '接待邻居们的“烦恼单”：找猫、搬花盆、拼骨牌……', '按 E 受理一单。', 6, '解决烦恼', '骨牌在石板路上排成一条弯弯的长龙，最后一枚倒下的声音清脆极了。'),
        S([['旁白', '一天的营业结束，账本上记着三个冰淇淋、两声谢谢和一串骨牌的哗啦声。'], ['方方', '明天继续营业！']], '收摊')
      ],
      end: [['旁白', '方氏兄弟的名号，在小区里传开了。']]
    },
    { t: '体力超雄与废柴', sub: '周一晨光 · 体育课对比喜剧', time: [8, 10], wx: 'sunny', start: 'schoolyard', reward: 150,
      introText: '周一晨光，体育课上的体力差距一目了然',
      intro: [['旁白', '周一早晨的操场，空气里都是“不想跑步”的味道。'], ['方方', '小方，你脸色怎么这么白？'], ['小方', '……是晨光太刺眼。']],
      steps: [
        V('track', '硬着头皮站上操场跑道', '学院操场。', '体育老师吹响哨子，队伍像一条还没睡醒的长龙。'),
        W('track', '跟着队伍跑圈、做体能训练', '按 E 坚持一组。', 5, '体能训练', '跑到第三圈，小方觉得自己像一块正在融化的方糖。'),
        S([['方方', '还行嘛，没掉队！'], ['小方', '我……只是在用意志力走路。'], ['旁白', '体育老师拍拍两人的肩膀：“体力这种东西，练练就有了。”']], '扶着膝盖喘气')
      ],
      end: [['旁白', '放学时，小方的腿还是软的。']]
    },
    { t: '操场上的多脚兽', sub: '周一操场 · 集体协作大挑战', time: [10, 0], wx: 'sunny', start: 'track', reward: 150,
      introText: '操场上出现了一只“多脚兽”——原来是绑腿赛跑',
      intro: [['旁白', '几根绑带把相邻同学的腿系在一起，远远看去，像一只摇摇晃晃的多脚兽。'], ['方方', '一二一！一二一！'], ['小方', '先迈左脚还是右脚？！', 'thought']],
      steps: [
        U('track', '和方方、同学们系上绑带，商量口号', '学院操场。', [['方方', '喊“一”迈外面的脚，喊“二”迈中间的脚。'], ['小方', '听起来很科学。'], ['方琪', '那我在旁边喊加油！']]),
        W('track', '一起练习，让“多脚兽”跑起来', '按 E 协同迈步。', 6, '多脚兽练习', '越走越齐，绑带勒得脚踝有点痒，但大家笑个不停。'),
        S([['旁白', '比赛时，“多脚兽”居然第一个冲过了线。'], ['方方', '看吧！这就是团队的力量！']], '在终点线笑成一团')
      ],
      end: [['旁白', '那只“多脚兽”，后来成了这学期最受欢迎的课间游戏。']]
    },
    { t: '突如其来的“盲肠战争”', sub: '周三通勤空铁 · 一场虚惊', time: [7, 30], wx: 'cloudy', start: 'station', reward: 160,
      introText: '周三通勤的空铁上，小方突然肚子疼得直不起腰',
      intro: [['旁白', '早高峰的空铁车厢轻轻晃着。小方捂着右下腹，脸色越来越白。'], ['方方', '小方？你出冷汗了！'], ['小方', '这里……好疼。', 'thought']],
      steps: [
        G('plaza', '下车透气，在站前广场缓一缓', '站前广场。'),
        S([['旁白', '爸妈接到电话赶来，二话不说带着小方去了医疗中心。'], ['妈妈', '不怕，让医生看看。']], '跟着爸妈去医疗中心'),
        G('hospital', '走进医疗中心', '医疗中心。'),
        U('hospital', '配合医生做检查', '医疗中心。', [['医生', '别紧张，是急性肠胃痉挛，不是大问题。'], ['小方', '……不是要动刀吧？'], ['医生', '暂时不用。先吃药，好好休息。'], ['旁白', '所有人都松了一口气——一场“盲肠战争”，在开战前就被医生劝和了。']]),
        S([['方方', '吓死我了！以后早饭必须吃！'], ['小方', '知道了知道了……']], '拿上药回家休息')
      ],
      end: [['旁白', '这场虚惊，让小方头一回认真想：身体也是需要维护的。']]
    },
    { t: '驾校风波 2', sub: '五月初夏 · 驾考训练场的续集', time: [9, 0], wx: 'sunny', start: 'training', reward: 160,
      introText: '五月初夏，驾校训练场又热闹起来',
      intro: [['旁白', '驾考训练场的倒库线被太阳晒得发白，爸爸摇下车窗冲小方挥手。'], ['爸爸', '上来，今天教你认识方向盘。'], ['方方', '我也要学！']],
      steps: [
        V('training', '在驾考训练场看爸爸示范倒车入库', '驾考训练场。', '车子一把倒进库里，稳稳当当，像被尺子量过。'),
        U('training', '坐进驾驶座，分清刹车和油门', '驾考训练场。', [['爸爸', '记住，右脚不踩油门，就放在刹车上。'], ['小方', '记住了。'], ['方方', '报告教练，我倒库压线了！'], ['爸爸', '……那是花坛，不是线。']]),
        S([['旁白', '一个下午，训练场里充满了刹车声、喇叭声和爸爸们的叹气声。'], ['小方', '离拿驾照，还差很远。', 'thought']], '下车')
      ],
      end: [['旁白', '“驾校风波”第二季，依旧以笑声收场。']]
    },
    { t: '米饭三重奏', sub: '五月下旬 · 一锅米饭的三种吃法', time: [17, 30], wx: 'sunny', start: 'kitchen', reward: 160,
      introText: '五月底的傍晚，厨房里围着米饭打转',
      intro: [['妈妈', '今天新米到了，给你们做三样。'], ['方琪', '三样米饭？'], ['妈妈', '白米饭、炒饭，还有锅巴。']],
      steps: [
        U('kitchen', '帮妈妈淘米、看电饭煲跳闸', '一楼厨房。', [['旁白', '水在米粒上打了个转。电饭煲“咔哒”一声跳到保温，白汽顶开盖子。'], ['小方', '好香。'], ['妈妈', '别急，还有两重呢。']]),
        W('kitchen', '打蛋、切菜、守锅台，做蛋炒饭和锅巴', '按 E 翻炒一下。', 5, '米饭三重奏', '锅铲碰着锅沿，饭粒在锅里跳起舞；锅底的锅巴被铲起来，金黄酥脆。'),
        S([['爸爸', '一锅米，吃出三种花样。'], ['方方', '第三重锅巴给我留一块！'], ['旁白', '晚饭桌上，那锅米饭被吃得一粒不剩。']], '端菜上桌')
      ],
      end: [['旁白', '有些幸福，就是一家人围着一锅米饭。']]
    },
    { t: '午后暴雨', sub: '五月尾巴 · 体育课被大雨打断', time: [13, 30], wx: 'rain', start: 'school', reward: 160,
      introText: '体育课上到一半，天色忽然暗了下来',
      intro: [['旁白', '乌云像被人一把拉上了锅盖，第一滴雨“啪”地砸在塑胶跑道上。'], ['方方', '要下大了！快跑！'], ['小方', '去哪里躲？']],
      steps: [
        V('track', '在雨点击中前冲下操场', '学院操场。', '雨线斜斜地扫过来，操场很快就起了一层白雾。'),
        G('canteen', '冲进轨道食堂躲雨', '轨道食堂 · 碧波湾店。'),
        U('canteen', '买杯热饮，坐在窗边看暴雨', '轨道食堂 · 碧波湾店。', [['方方', '这雨也太大了……'], ['小方', '你看屋檐，雨滴连成一条线了。'], ['方琪', '像水帘洞！'], ['旁白', '外面哗哗下着，窗玻璃上全是水痕，屋里的热饮冒着热气。']]),
        S([['旁白', '雨一直下到放学，把整座城洗得干干净净。'], ['小方', '下次体育课，希望天晴。']], '等雨小一点')
      ],
      end: [['旁白', '雨停之后，空气里有一股好闻的土味。']]
    },
    { t: '方岛黑盒', sub: '五月晨光 · 镜前那一道旧痕', time: [6, 30], wx: 'sunny', start: 'room', reward: 170,
      introText: '五月的一个清晨，小方对着镜子发了很久的呆',
      intro: [['旁白', '晨光很淡。小方站在镜子前，看着身上那道早已愈合的浅浅痕迹。'], ['小方', '它还在。', 'thought']],
      steps: [
        U('room', '在镜子前，认真看一看那道旧痕', '二楼房间。', [['旁白', '那道痕迹很浅了，只有凑近才看得清。它曾经很疼，现在只是安静地待着。'], ['小方', '像一只被锁起来的小黑盒。'], ['方琪', '哥哥？你在看什么？'], ['小方', '没什么。只是觉得，它也是我的一部分。']]),
        V('roomwin', '拉开窗帘，让阳光照进来', '房间落地窗。', '阳光一下子铺满了地板。镜子里的人眨了眨眼，像和过去的自己打了个招呼。'),
        S([['旁白', '小方把镜子擦干净，转身下楼。'], ['小方', '有些东西不用怕，看清楚了，它就没那么大了。', 'thought']], '把这段心情记进本子')
      ],
      end: [['旁白', '这是这个夏天，最安静也最勇敢的一个早晨。']]
    },
    { t: '黄豆狂想曲', sub: '五月末 · 流理台上的黄豆', time: [10, 0], wx: 'sunny', start: 'kitchen', reward: 160,
      introText: '厨房流理台上的一碗黄豆，引发了一连串实验',
      intro: [['旁白', '一碗黄豆泡在清水里，圆滚滚的，像一盆还没想好要做什么的点子。'], ['小方', '黄豆，能变成什么？'], ['方方', '豆浆！豆腐！豆芽！']],
      steps: [
        U('kitchen', '把黄豆淘洗干净，泡进碗里', '一楼厨房。', [['旁白', '豆子落进水里，起了一层细小的气泡。'], ['小方', '先泡一夜，看它明天会不会变胖。'], ['方琪', '那我要给它起名字！']]),
        W('kitchen', '搬出豆浆机，试着打一壶豆浆', '按 E 打一壶。', 5, '黄豆狂想曲', '豆浆机“嗡”地转起来，白色的浆液翻滚着从滤网流下。'),
        S([['方方', '怎么样？'], ['小方', '有点糊底……但能喝。'], ['妈妈', '下次火小一点。']], '把自己做的第一杯豆浆分给大家')
      ],
      end: [['旁白', '那碗黄豆，后来一半成了豆浆，一半成了餐桌上的豆腐。']]
    },
    { t: '后院的制导计划', sub: '盛夏 · 把纸飞机装上“制导系统”', time: [15, 0], wx: 'sunny', start: 'yard', reward: 170,
      introText: '盛夏的下午，后院变成了临时试验场',
      intro: [['方方', '我想给纸飞机加个尾翼，让它按路线飞！'], ['小方', '那叫制导。'], ['方方', '那就叫制导计划！']],
      steps: [
        U('yard', '在后院支起小桌，画制导路线图', '小方家后院。', [['旁白', '粉笔线在草坪边的空地上画出三道弧线，尽头摆着一个小水桶当靶子。'], ['小方', '第一版：加副翼。'], ['方琪', '我来当靶子！……啊不，我来记分！']]),
        W('yard', '调机翼、换纸料、试飞，一遍遍校准', '按 E 试飞一次。', 6, '制导试飞', '第一架歪歪扭扭栽进了灌木丛，第五架终于擦着靶桶沿飞了过去。'),
        S([['方方', '命中了！！'], ['小方', '这说明——只要调得够多，纸飞机也能找到路。'], ['旁白', '后院的夕阳把两个人的影子拉得很长。']], '捡回所有纸飞机')
      ],
      end: [['旁白', '“制导计划”的第一份飞行记录，被郑重地写进了本子。']]
    },
    { t: '无声的引擎', sub: '周日夜晚 · 安静的机械心跳', time: [21, 0], wx: 'sunny', start: 'home', reward: 170,
      introText: '周日夜晚，后院安静得听得见远处的声音',
      intro: [['旁白', '夜风很轻，整个社区都慢了下来。'], ['小方', '爸说，最好的引擎声音很轻。', 'thought']],
      steps: [
        V('yard', '一个人走到后院', '小方家后院。', '月光落在草地上，树叶的影子像一张安静的地图。'),
        U('yard', '靠着榕树坐下，听听这座岛的“心跳”', '小方家后院。', [['旁白', '远处有列车滑过的轻响，有海浪一下一下的呼吸，还有不知道谁家的风铃。'], ['小方', '原来安静的时候，能听见这么多东西。'], ['方琪', '哥哥，你在这儿呀。'], ['小方', '嗯。别说，听。']]),
        S([['旁白', '兄妹俩并排坐着，谁也没再出声。夜像一台无声的引擎，把整座方岛轻轻托着。']], '回屋睡觉')
      ],
      end: [['旁白', '那一晚，小方睡得格外沉。']]
    },
    { t: '反向生日', sub: '周五黄昏 · 一场反转的庆生', time: [18, 0], wx: 'sunny', start: 'homefront', reward: 180,
      introText: '周五黄昏，方方被叫来“帮忙搬东西”',
      intro: [['方方', '到底是什么东西这么重，非要我来搬？'], ['小方', '到了你就知道。'], ['方琪', '嘿嘿。']],
      steps: [
        G('fangfang', '把方方领到方方家院门口', '方方家院门口。'),
        U('ffsofa', '推开门——客厅里亮起灯，彩带“啪”地弹开', '方方家沙发。', [['旁白', '“砰！”彩带落下来，桌上摆着一个歪歪扭扭但很认真的蛋糕。'], ['小方', '反向生日——今天不是谁过生日，是谢谢你。'], ['方方', '……你们什么时候计划的？'], ['方琪', '哥哥偷偷准备了一个星期！'], ['方方', '好啊，那我许个愿。']]),
        S([['旁白', '方方闭眼吹蜡烛的时候，夕阳正从窗外照进来。'], ['方方', '我许的愿是——明年还要一起过夏天。']], '分蛋糕')
      ],
      end: [['旁白', '反向的生日，正好的朋友。']]
    },
    // —— 第八卷 长夏未央，日月无歇（81–92）——
    { t: '暖热时光', sub: '晨光黏稠昏黄 · 黏糊糊的家庭早晨', time: [8, 0], wx: 'sunny', start: 'living', reward: 160,
      introText: '晨光黏稠昏黄，一家人像被夏天黏在了一起',
      intro: [['旁白', '早晨的光像化开的麦芽糖，慢慢淌进客厅。'], ['方琪', '好热啊……不想动。'], ['妈妈', '不想动也要吃早饭。']],
      steps: [
        U('living', '窝在沙发上，听厨房和客厅的动静', '一楼客厅。', [['旁白', '厨房传来切水果的笃笃声，风扇一圈一圈摇着头，廿七摊在地板上像一张融化的橘色饼。'], ['小方', '夏天就是这样……黏糊糊的。'], ['爸爸', '黏糊糊的，也是好日子。']]),
        S([['旁白', '没有大事发生的一个上午，安静得像一杯加了两块冰的柠檬水。']], '吃完早饭帮忙收碗')
      ],
      end: [['旁白', '暖热的时光，就这样一小口一小口地过完了。']]
    },
    { t: '家长会惊魂', sub: '周六 · 好得有点过分的太阳', time: [9, 0], wx: 'sunny', start: 'school', reward: 160,
      introText: '周六去学校开家长会，太阳好得有点过分',
      intro: [['妈妈', '小方，老师说这次家长会要请你一起参加。'], ['小方', '我？为什么？', 'thought'], ['方方', '因为你是“进步之星”还是“重点关注”？']],
      steps: [
        V('schoolyard', '和家长一起走进校园', '方岛学院前广场。', '周六的校园空荡荡的，只有广播里在放轻音乐，蝉在树上叫得很卖力。'),
        U('schoolyard', '在操场边的树荫下等林老师，心里七上八下', '方岛学院前广场。', [['林老师', '小方，其实是想当面夸夸你——这学期的动手课，你的作品全班第一。'], ['小方', '……吓死我了。', 'thought'], ['妈妈', '听见没，老师夸你呢。'], ['林老师', '就是上课有时候太沉不住气，一有想法就想马上拆东西。']]),
        S([['旁白', '从学校出来，妈妈难得没念叨，只是笑着买了两根冰棍。'], ['小方', '下次家长会，能不能提前说一声是好事。']], '吃着冰棍回家')
      ],
      end: [['旁白', '家长会惊魂，虚惊一场，还剩一根冰棍的甜。']]
    },
    { t: '研学奇袭', sub: '周三 · 五年级研学旅行突然启动', time: [8, 10], wx: 'sunny', start: 'school', reward: 170,
      introText: '周三一早，五年级研学旅行“奇袭”启动',
      intro: [['林老师', '同学们，今天开始研学旅行，大巴已经在门口了。'], ['方方', '啊？我以为下星期！'], ['小方', '我的行李箱还在床底……', 'thought']],
      steps: [
        U('school', '在教室集合，听林老师宣布研学纪律', '方岛学院校门。', [['林老师', '两人一间宿舍，307。手机只许晚上用，路上不许乱跑。'], ['方方', '307！我和小方一间！'], ['朱佳乐', '我带了三包榨菜！']]),
        V('schoolyard', '背起包，跟着队伍上大巴', '方岛学院前广场。', '大巴发动的时候，车窗外的校园一点点往后退。'),
        S([['旁白', '研学奇袭——兵荒马乱的早晨，就这样出发了。']], '在车上找好座位')
      ],
      end: [['旁白', '前面等着他们的，是 307 宿舍和一段吵吵闹闹的旅程。']]
    },
    { t: '靶场', sub: '研学 · 307 宿舍窗光与打靶课', time: [9, 30], wx: 'sunny', start: 'training', reward: 170,
      introText: '研学第二天，来到基地的靶场',
      intro: [['旁白', '晨光从 307 宿舍的窗口斜斜照进来，广播已经开始集合。'], ['方方', '听说今天打靶，谁打中靶心谁请客。'], ['小方', '那你先去准备请客。', 'thought']],
      steps: [
        G('training', '跟着队伍走进靶场', '驾考训练场（研学靶场）。'),
        W('training', '屏住呼吸，一枪一枪练习瞄准与击发', '按 E 射击一次。', 5, '打靶练习', '第一枪偏得很远；第三枪擦到八环；旁边的朱佳乐激动得差点把帽子扔出去。'),
        S([['方方', '几环？'], ['小方', '……保密。'], ['方方', '我看见了，七环！我要吃两个冰淇淋！']], '收起靶纸')
      ],
      end: [['旁白', '靶场上的风很大，把靶纸吹得哗哗响。']]
    },
    { t: '当今日普法成为下饭剧', sub: '周末晨光 · 榨菜配普法', time: [12, 0], wx: 'sunny', start: 'schoolyard', reward: 170,
      introText: '周末的研学日程是——看普法片配榨菜',
      intro: [['旁白', '餐厅的电视里放着《今日普法》，朱佳乐从口袋里摸出三包榨菜。'], ['朱佳乐', '配这个，绝了。'], ['方方', '真的假的？']],
      steps: [
        U('canteen', '端着餐盘坐下，边吃边看普法片', '轨道食堂 · 碧波湾店。', [['旁白', '电视里的案例一环扣一环，桌上的榨菜一袋接一袋。'], ['小方', '怎么感觉比电影还好看。'], ['朱佳乐', '我早说了，这是下饭剧！'], ['方方', '林老师，这算不算课堂内容？'], ['林老师', '……算。']]),
        S([['旁白', '一顿饭吃完，大家不仅吃饱了，还莫名其妙学会了好几条法律常识。']], '收拾餐盘')
      ],
      end: [['旁白', '《今日普法》配榨菜，成了这次研学最出圈的名场面。']]
    },
    { t: '集体押送', sub: '队列练习 · 浩浩荡荡的大部队', time: [10, 0], wx: 'sunny', start: 'plaza', reward: 170,
      introText: '普法课后，是浩浩荡荡的队列行进',
      intro: [['林老师', '排好队，两人一列，向下一站出发！'], ['方方', '这阵仗，像不像集体押送？'], ['小方', '小声点，被林老师听见你就完了。']],
      steps: [
        W('plaza', '跟着大部队走队列，喊口号、对齐步子', '按 E 跟上队列。', 6, '队列练习', '“一二一——”几百双鞋同时落地，扬起一小片尘土。'),
        S([['旁白', '队伍拐过街角，远远看过去，红帽子连成一条长长的线。'], ['朱佳乐', '我们是最整齐的五年级！'], ['小方', '也是最吵的五年级。']], '在休息点坐下')
      ],
      end: [['旁白', '虽然嘴上抱怨，每个人腰板都挺得直直的。']]
    },
    { t: '繁殖的夜宵', sub: '夕阳碎成咸蛋黄 · 研学夜聊', time: [19, 30], wx: 'sunny', start: 'seafood', reward: 170,
      introText: '夕阳落下去，五年级的夜宵时间到了',
      intro: [['旁白', '夕阳碎成一颗咸蛋黄，慢慢沉进海面。'], ['方方', '夜宵吃什么？'], ['朱佳乐', '我带来的方便面，三包。']],
      steps: [
        U('seafood', '在排档坐下，和同学们分吃夜宵', '海鲜排档。', [['旁白', '一桌人围着几碗热腾腾的面，话题从“猫能不能吃虾”一路飘到“廿七什么时候当爸爸”。'], ['方方', '猫一窝能生几只？'], ['小方', '三到五只吧，回头查一下。'], ['朱佳乐', '我先说好，断奶了给我留一只！']]),
        S([['旁白', '夜风从海面吹来，混着面汤的香味。这顿夜宵，吃得比正餐还热闹。']], '帮忙收碗')
      ],
      end: [['旁白', '后来大家才明白，有些话在当时只是随口一提。']]
    },
    { t: '归途', sub: '明亮晨光 · 研学结束回家', time: [8, 0], wx: 'sunny', start: 'school', reward: 170,
      introText: '研学的最后一天，明亮晨光里踏上归途',
      intro: [['旁白', '行李箱轮子在地面上滚成一片，大家都比来时安静了一点。'], ['方方', '好像……有点舍不得？'], ['小方', '是有点。']],
      steps: [
        G('station', '坐上回方岛的列车', '方岛中央车站。'),
        S([['旁白', '车窗外的风景一格格往后退，307 宿舍的吵、靶场的风、榨菜的味道，都装进了记忆里。'], ['小方', '回家了。', 'thought']], '到站下车'),
        G('home', '回到栖霞 17 号', '栖霞17号门口。'),
        V('home', '推开家门，喊一声“我回来了”', '栖霞17号门口。', '玄关里传来拖鞋的啪嗒声，廿七第一个蹿出来，绕着行李箱转了三圈。')
      ],
      end: [['旁白', '出去一趟才知道，家会一直在原地等你。']]
    },
    { t: '变装惊魂', sub: '周六晨光 · 一场认错人的喜剧', time: [9, 0], wx: 'sunny', start: 'homefront', reward: 170,
      introText: '周六早晨，家门口出现了一个“陌生人”',
      intro: [['旁白', '小方一出门，看见一个戴帽子、架墨镜、还围了条花围巾的家伙站在门口。'], ['小方', '……你找谁？', 'thought'], ['陌生人', '嘿嘿。']],
      steps: [
        U('homefront', '警惕地盘问这个“陌生人”', '栖霞社区街道。', [['小方', '你是谁？'], ['陌生人', '是我啊！'], ['小方', '……方方？'], ['方方', '（摘墨镜）惊不惊喜！我新学的变装！'], ['小方', '惊魂就有。']]),
        S([['方琪', '方方哥哥好像个大侦探！'], ['方方', '以后我就用这身去打探情报。'], ['小方', '拜托你先把围巾的颜色换一下。']], '被逗得直摇头')
      ],
      end: [['旁白', '“变装惊魂”事件，以方方的围巾被妈妈没收告终。']]
    },
    { t: '家有孕猫', sub: '周末厨房晨光 · 廿七要当爸爸了', time: [7, 30], wx: 'sunny', start: 'kitchen', reward: 190,
      introText: '妈妈在厨房宣布了一件大事：家里的猫要生崽了',
      intro: [['妈妈', '小方，方琪，你们过来一下。'], ['妈妈', '冰沙怀孕了。'], ['小方', '……那廿七要当爸爸了？'], ['方琪', '我要当姑姑啦！']],
      steps: [
        U('kitchen', '听妈妈讲清楚：廿七、冰沙和“三位小伙伴”', '一楼厨房。', [['妈妈', '冰沙最近嗜睡，饭量也大了，兽医说大概还有一个月。'], ['爸爸', '这段时间要给猫妈妈加营养，廿七也得看着点，别老去烦它。'], ['小方', '廿七，听见没，你要成熟一点。'], ['旁白', '廿七歪着头“喵”了一声，显然完全没听懂。']]),
        G('yard', '去后院看看躺在阳光里的廿七', '小方家后院。'),
        U('yard', '蹲下来摸摸廿七，跟它说说话', '小方家后院。', [['小方', '你要当爸爸了。'], ['旁白', '廿七眯起眼睛，把脑袋往小方手心里拱了拱，尾巴尖轻轻拍了拍地面。'], ['方琪', '廿七说：我会的！']]),
        S([['旁白', '从这天起，全家的日程表上多了一项：照顾孕猫。']], '回屋查养猫资料')
      ],
      end: [['旁白', '家有孕猫，日子一下子有了盼头。']]
    },
    { t: '数学王子', sub: '周一教室 · 一道题难倒全班', time: [8, 10], wx: 'sunny', start: 'schoolyard', reward: 170,
      introText: '周一教室里，一道题让全班安静了下来',
      intro: [['林老师', '这道题，谁能上来做？'], ['旁白', '黑板上的数字排成一座小山，教室里只有风扇转动的声音。'], ['方方', '小方，你上！'], ['小方', '我？']],
      steps: [
        U('schoolyard', '被推上讲台，盯着黑板深吸一口气', '方岛学院前广场（教室外）。', [['旁白', '粉笔在手里转了个圈。小方想起爸爸说过的：拆开看，一步一步来。'], ['小方', '先算这一半……再代回去……'], ['林老师', '对了！而且方法比标准答案还简洁。'], ['朱佳乐', '数学王子！数学王子！']]),
        W('schoolyard', '课间被同学们围着讲题', '按 E 讲一道题。', 5, '课间讲题', '讲到最后，连自己也更明白了。'),
        S([['方方', '行啊，数学王子！'], ['小方', '别喊了，怪不好意思的。']], '上课铃响了')
      ],
      end: [['旁白', '“数学王子”的外号，从此跟了小方一整个夏天。']]
    },
    { t: '午夜“喜”讯', sub: '七月闷夜 · 全家总动员', time: [23, 30], wx: 'cloudy', start: 'living', reward: 200,
      introText: '七月闷热的夜晚，一阵急促的声音惊醒了全家',
      intro: [['旁白', '墙上的钟指向十一点半，空气闷得像盖了层被子。'], ['方琪', '哥哥……廿七在叫。'], ['小方', '不是廿七——是冰沙！']],
      steps: [
        G('yard', '跟着灯亮的方向跑到后院产房', '小方家后院。'),
        U('yard', '全家守着猫窝，给冰沙递水、擦汗、打气', '小方家后院。', [['妈妈', '准备得很充分，别围太近，让它安心。'], ['爸爸', '热水、毛巾、手套都在。'], ['方琪', '冰沙加油……'], ['旁白', '廿七蹲在窝边，一动不动，像一名紧张的哨兵。'], ['小方', '快看！第一只出来了！']]),
        S([['旁白', '夜色很深，猫窝的小灯亮了一整夜。凌晨将近，三只湿漉漉的小猫挤成一团。'], ['小方', '午夜喜讯——到了。', 'thought']], '守着猫窝直到天亮')
      ],
      end: [['旁白', '这个闷热的夏夜，成了全家最难忘的一晚。']]
    },
    // —— 第九卷 暑气渐收，假日方长（93–100）——
    { t: '为了猫崽，冲啊！', sub: '清晨 · 为猫崽出生冲刺动员', time: [5, 30], wx: 'sunny', start: 'home', reward: 200,
      introText: '天刚蒙蒙亮，全家为猫崽忙碌起来',
      intro: [['旁白', '墨蓝的天色被晨光一点点拨开。'], ['妈妈', '产房要再保暖一点，奶粉、奶瓶都备好。'], ['方琪', '我负责当小护士！']],
      steps: [
        G('living', '把产房从后院挪到客厅安静角', '一楼客厅。'),
        U('living', '和方琪一起铺软垫、调温度、摆好奶瓶', '一楼客厅。', [['旁白', '旧毛衣剪成的垫子铺得厚厚软软，小台灯罩了层布，光线柔和。'], ['方方', '（在电话里）需要什么就喊我，我十分钟冲到！'], ['小方', '先把猫粮泡软，等会儿冰沙要吃。']]),
        W('living', '三只小猫崽要轮流喂奶、换垫子、记体重', '按 E 照顾一只猫崽。', 6, '照顾猫崽', '最小的那只挤在兄弟中间，吃饱了就翻个身，肚皮朝天睡过去。'),
        S([['旁白', '忙到中午，三只小家伙终于排成一排在垫子上睡着了。'], ['小方', '为了猫崽，冲啊！']], '坐在旁边守着')
      ],
      end: [['旁白', '家里多了三团小毛球，连空气都变软了。']]
    },
    { t: '雷霆与静流', sub: '五（3）班教室 · 被搅乱的语文课 · 挺身而出', time: [10, 0], wx: 'sunny', start: 'classSeat', reward: 190,
      // 示范章：整章在五（3）班教室室内开演，六位角色在场（含两位新登场同学：朱嘉乐、李雨欣）
      castRoom: 'classroom',
      cast: [
        { id: 'fangfang', lx: -3.6, lz: 1.05, ry: 3.14 },
        { id: 'zhujiale', lx: 1.2, lz: 1.05, ry: 3.14 },
        { id: 'liyuxin', lx: 3.6, lz: 1.05, ry: 3.14 },
        { id: 'teacher', lx: 0, lz: -2.8, ry: 0 },
        { id: 'wangtao', lx: 1.2, lz: 3.2, ry: 3.14 },
        { id: 'xiaoya', lx: -3.6, lz: 3.2, ry: 3.14 }
      ],
      introText: '林老师临时去礼堂开会，教室里放起了电影——直到那个“刺耳的声音”又站了起来',
      intro: [
        ['旁白', '上午最后一节语文课。林老师去大礼堂开紧急短会，班长点开了《动物王国大冒险》。片头音乐刚响——'],
        { name: '方方', text: '看片！看片！一天天的，总算能喘口气了！', emo: 'happy', pose: 'wave' },
        ['小方', '……只要后排那位别再站起来就行。', 'thought'],
        { name: '旁白', text: '电影刚放到草原大迁徙。你决定——', opts: [
          { t: '认真看电影，别惹事', go: 'i1' },
          { t: '和方方小声吐槽', go: 'i2' },
          { t: '回头瞄一眼朱嘉乐', go: 'i3' }
        ] },
        { tag: 'i1', name: '小方', text: '（把下巴搁在课桌上）安静看完这二十分钟，就是胜利。', kind: 'thought', next: 'iz' },
        { tag: 'i2', name: '方方', text: '（压低声音）你看那只角马，跑得比朱嘉乐交作业还快！', emo: 'happy', next: 'iz' },
        { tag: 'i3', name: '旁白', text: '他正坐立不安地扭来扭去，屁股底下像垫了一颗随时会炸的电容器。', next: 'iz' },
        { tag: 'iz', name: '旁白', text: '就在这时——“啪！”一声拍桌，把电影里的象群都震得停了一拍。' }
      ],
      steps: [
        U('classSeat', '在座位上看电影，听朱嘉乐拍桌大喊', '五（3）班教室 · 小方的座位。走近按 E。', [
          { name: '朱嘉乐', text: '看看看！看个屁啊看！平均分年级第几？倒数！还有心思看电影？！', emo: 'angry', pose: 'cheer', hop: 1 },
          ['小方', '（后槽牙咬得咯吱响）', 'thought'],
          { name: '方方', text: '又来了……一天天的，这货又开始了！', emo: 'angry' },
          ['旁白', '没人理他。电影继续放着，同学们只是皱了皱眉。'],
          { name: '旁白', text: '朱嘉乐还在拍桌子。你打算——', opts: [
            { t: '忍一忍，别理他', go: 'a' },
            { t: '起身制止他', go: 'b' },
            { t: '小声骂一句“有毛病”', go: 'c' }
          ] },
          { tag: 'a', name: '小方', text: '（深呼吸）不生气，不生气。当他是背景噪音。', kind: 'thought', emo: 'angry', next: 'z' },
          { tag: 'b', name: '小方', text: '朱嘉乐，你不想看可以出去，别影响大家。', emo: 'angry', pose: 'wave', next: 'b2' },
          { tag: 'b2', name: '朱嘉乐', text: '（斜你一眼）哟，好学生说话了？你算老几啊！', emo: 'angry', hop: 1, next: 'z' },
          { tag: 'c', name: '方方', text: '（悄悄竖了个大拇指）骂得好，但小声点，别被他听见。', next: 'z' },
          { tag: 'z', name: '旁白', text: '朱嘉乐见没人接茬，反而更来劲了——他清了清嗓子，把英语书举过了头顶。' }
        ]),
        U('classFang', '凑到方方课桌边，听朱嘉乐扯着嗓子“朗读英语”', '五（3）班教室 · 方方的座位。', [
          { name: '朱嘉乐', text: 'A—ban—don！A！B！A！N！D！O！N！B—a—na—na！香蕉！香蕉！', emo: 'happy', pose: 'cheer', hop: 1 },
          ['旁白', '声音洪亮刺耳，把电影的音效撞得七零八落，教室里的空气紧绷成一根弦。'],
          { name: '方方', text: '（把笔一摔）香蕉都能拼错，他在这装什么热爱学习？！', emo: 'angry' },
          ['小方', '（小声）方方，冷静……', 'thought'],
          { name: '旁白', text: '方方攥着拳头就要站起来。你——', opts: [
            { t: '按住方方的肩膀', go: 'a' },
            { t: '跟着起哄：“香蕉同学，请坐下”', go: 'b' },
            { t: '捂住耳朵，默念“静流”', go: 'c' }
          ] },
          { tag: 'a', name: '方方', text: '（被按回椅子上，气鼓鼓地）我就说一句！就一句！', emo: 'angry', next: 'z' },
          { tag: 'b', name: '朱嘉乐', text: '谁？谁说的？！有本事站出来说！', emo: 'angry', hop: 1, next: 'z' },
          { tag: 'c', name: '小方', text: '雷霆是雷霆，我是静流……我是静流……', kind: 'thought', next: 'z' },
          { tag: 'z', name: '旁白', text: '就在这时，前排“唰”地站起来一个人——是学习委员李雨欣。' }
        ]),
        U('classLi', '走到李雨欣桌前，看她站起来回击朱嘉乐', '五（3）班教室 · 李雨欣的座位。', [
          { name: '李雨欣', text: '朱！嘉！乐！你学的这是个什么蛋？！要学滚出去学！', emo: 'angry', pose: 'cheer', hop: 1 },
          { name: '朱嘉乐', text: '你管得着吗你！装什么装！', emo: 'angry', hop: 1 },
          ['旁白', '朱嘉乐被当众揭短，涨红着脸冲过去，双手一掀——“哗啦！”课桌翻倒在地，桌角重重刮过李雨欣的脸颊。'],
          { name: '方方', text: '这个混蛋！人家李雨欣多好的一个女孩子！', emo: 'angry' },
          { name: '旁白', text: '李雨欣捂着见红的脸颊，眼圈一下子红了。你——', opts: [
            { t: '冲上去，挡在李雨欣身前', go: 'a' },
            { t: '一把拽住朱嘉乐的胳膊', go: 'b' },
            { t: '转身冲出教室去找林老师', go: 'c' }
          ] },
          { tag: 'a', name: '小方', text: '朱嘉乐，你闹够了没有！这是教室，不是你撒野的地方！', emo: 'angry', pose: 'wave', next: 'a2' },
          { tag: 'a2', name: '朱嘉乐', text: '（梗着脖子）少管闲事！她先骂我的！', emo: 'angry', next: 'z' },
          { tag: 'b', name: '旁白', text: '你死死拽住他的胳膊。他挣了两下没挣开，脸涨成了猪肝色。', next: 'z' },
          { tag: 'c', name: '旁白', text: '你刚冲到门口，身后突然传来“啪”的一声脆响——', next: 'z2' },
          { tag: 'z', name: '旁白', text: '李雨欣抹了把泪，扬起手，“啪”地一记耳光结结实实扇在朱嘉乐脸上。', next: 'z2' },
          { tag: 'z2', name: '朱嘉乐', text: '你敢打我？！你等着！我这就去告诉林老师！', emo: 'surprised', hop: 1, next: 'z3' },
          { tag: 'z3', name: '旁白', text: '他捂着哭腔冲出了教室。有人递来纸巾，班长跑过去扶李雨欣。可——林老师还没回来。', cb: hideNpc('zhujiale') }
        ], [{ id: 'zhujiale', lx: 2.35, lz: 2.05, ry: 2.15 }, { id: 'liyuxin', lx: 3.55, lz: 1.55, ry: -1.3 }]),
        G('schoolyard', '跑出教学楼，去学院前广场迎开完会的林老师', '林老师在大礼堂开会，回教学楼必经前广场。'),
        U('schoolyard', '把教室里发生的事一五一十告诉林老师', '方岛学院前广场。', [
          { name: '林老师', text: '什么？朱嘉乐把课桌都掀了？！', emo: 'surprised' },
          ['小方', '李雨欣的脸被桌角划破了，朱嘉乐还在教室里闹。'],
          { name: '林老师', text: '不像话！走，跟我回教室！', emo: 'angry', pose: 'wave' },
          ['旁白', '林老师把文件夹往腋下一夹，高跟鞋敲得地面“哒哒”响。你赶紧跟上去。'],
          { name: '旁白', text: '（跟着林老师推门回到五（3）班教室）', cb: enterRoom('classroom', 0, 3.0, Math.PI) }
        ], [{ id: 'teacher', room: '', lx: -2.2, lz: 2.0, ry: 0.5 }]),
        { k: 'say', text: '林老师铁青着脸回到教室，朱嘉乐被罚站到后墙角落',
          cast: [{ id: 'teacher', lx: 0, lz: -2.8, ry: 0 }, { id: 'zhujiale', lx: -4.8, lz: 3.9, ry: 1.2 }],
          lines: [
            { name: '林老师', text: '朱、嘉、乐！你给我闭嘴！立刻滚到后墙那边站着去！学！我看着你学！', emo: 'angry', pose: 'wave', hop: 1 },
            ['旁白', '朱嘉乐贴着墙站着，捡起一本数学书“认真阅读”——书却是倒着拿的，眼珠子还偷偷往幕布上瞟。'],
            { name: '方方', text: '（憋笑）倒着看数学书，他这是要练反重力？', emo: 'happy' },
            ['旁白', '林老师被教务处叫出去拿冰块和登记表。前脚刚走，后排就传来凳子挪动的声响——']
          ] },
        U('classDoor', '走到门边开关旁，朱嘉乐“啪啪啪”把全教室的灯都打开', '五（3）班教室 · 后门口。', [
          ['旁白', '“啪、啪、啪——”头顶的日光灯一盏接一盏全亮了，幕布反出一片刺眼的白。'],
          { name: '朱嘉乐', text: '你们看不到电影，我就看不到书了吗？！我这都是为了营造良好的学习光线环境！', emo: 'happy', pose: 'cheer', hop: 1 },
          { name: '小方', text: '朱嘉乐！你干什么？！灯开这么亮，幕布反光，什么都看不清了！', emo: 'angry', pose: 'wave' },
          { name: '方方', text: '（低声）这家伙就是泄气的煤气罐，离近了都怕中毒。', emo: 'angry' },
          { name: '旁白', text: '全班的目光一下子全落在你身上。你——', opts: [
            { t: '伸手把灯关回去', go: 'a' },
            { t: '叉着腰跟他讲道理', go: 'b' },
            { t: '看向方方，等她开口', go: 'c' }
          ] },
          { tag: 'a', name: '旁白', text: '你抬手“啪”地按灭了两排灯。教室重新暗下来，只剩幕布上那一小片晃动的光。', next: 'z' },
          { tag: 'b', name: '小方', text: '你不想看可以趴着睡，没人有义务陪你耗着。', emo: 'angry', next: 'b2' },
          { tag: 'b2', name: '朱嘉乐', text: '你……你管我！我这是热爱学习！', emo: 'angry', next: 'z' },
          { tag: 'c', name: '方方', text: '看什么看！我又没说他不敢……（深吸一口气）朱嘉乐，你安静五分钟会掉块肉吗？', emo: 'angry', next: 'z' },
          { tag: 'z', name: '旁白', text: '就在这时，门口传来一声轻轻的咳嗽。林老师抱着一袋冰块站在那儿，谁也不知道她听了多久。' }
        ], [{ id: 'zhujiale', lx: -0.5, lz: 4.15, ry: 2.9 }, { id: 'teacher', hide: true }]),
        R('classSeat', '课间十分钟 · 在五（3）班教室里自由活动', '林老师回办公室取语文书去了。四处走走，和同学说说话、看看教室；准备好了就回座位等林老师回来上课。', {
          r: 2.4, back: '回到座位，等林老师回来上课',
          backLines: [
            ['旁白', '你回到自己的座位上坐好。窗外的风把窗帘吹起一角，教室里安静下来。'],
            { name: '林老师', text: '都坐好了？上课。', emo: 'normal' }
          ],
          cast: [{ id: 'teacher', hide: true }, { id: 'zhujiale', lx: -4.8, lz: 3.9, ry: 1.2 }, { id: 'liyuxin', lx: 3.55, lz: 1.55, ry: 3.14 }, { id: 'fangfang', lx: -3.6, lz: 1.05, ry: 3.14 }],
          spots: [
            { loc: 'classFang', label: '和方方说说话', lines: [
              { name: '方方', text: '刚才真解气！李雨欣那一巴掌，打得我都想鼓掌。', emo: 'happy' },
              ['小方', '你还说。刚才要不是李雨欣先站起来，你差点就冲上去了。'],
              { name: '方方', text: '……那你可别告诉林老师。', emo: 'surprised' }
            ] },
            { loc: 'classLiDesk', label: '去看看李雨欣的伤', lines: [
              ['李雨欣', '没事，就一点划痕。冰块敷着，已经不疼了。'],
              ['小方', '刚才……你别往心里去。朱嘉乐就是嘴欠。'],
              ['李雨欣', '我知道。可我就是忍不了他那样糟蹋课堂。'],
              ['旁白', '她低头把翻倒的课本一本一本码齐，背又挺直了。']
            ] },
            { loc: 'classBoard', label: '看看黑板上的板书', lines: [
              ['旁白', '黑板上还留着林老师的粉笔字：“静水流深”。旁边不知被谁偷偷画了一只举着香蕉的小人。'],
              ['方方', '（凑过来）那可不是我画的！……好吧，是我画的。']
            ] },
            { loc: 'classWindow', label: '去窗边透口气', lines: [
              ['旁白', '你把窗推开一条缝，风灌进来，把刚才那股火气一点点吹散。操场上传来别班上体育课的哨声。'],
              ['小方', '雷霆是雷霆，静流是静流……', 'thought']
            ] },
            { loc: 'classStar', label: '看看班级之星墙', lines: [
              ['旁白', '“班级之星”那栏贴着李雨欣的照片，下面有一行小字：“认真，是最安静的力量。”'],
              ['小方', '……还真是。', 'thought']
            ] },
            { loc: 'classCorner', label: '瞄一眼罚站的朱嘉乐', lines: [
              { name: '朱嘉乐', text: '（瞪你一眼）看什么看，我已经在反省了！', emo: 'angry' },
              ['小方', '（指了指他手里的书）你书还倒着呢。'],
              { name: '朱嘉乐', text: '……我这是倒背如流！', emo: 'surprised' }
            ] }
          ]
        }),
        U('classBoard', '林老师拿冰块回来，在黑板上写下“课外诵读”', '五（3）班教室 · 讲台前。', [
          { name: '林老师', text: '上课。把语文书翻到第 52 页，今天进行课外诵读拓展——大家有没有读过关于小动物的课外书？', emo: 'normal', pose: 'wave' },
          ['旁白', '她转身在黑板上写下四个字：课外诵读。底下立刻响起几声议论。'],
          { name: '朱嘉乐', text: '老师！老师！我知道！我看过《红楼演义》！四大名著！可厚了！', emo: 'happy', pose: 'cheer', hop: 1 },
          ['旁白', '教室里响起一片压抑的、肩膀直抖的闷笑。林老师的嘴角几不可察地抽搐了一下。'],
          { name: '旁白', text: '方方用胳膊肘捅了捅你，憋笑憋得脸都红了。你——', opts: [
            { t: '把脸埋进语文书里憋笑', go: 'a' },
            { t: '小声纠正：“那是《红楼梦》”', go: 'b' },
            { t: '看方方一眼，交换一个“你懂的”眼神', go: 'c' }
          ] },
          { tag: 'a', name: '旁白', text: '你把整张脸埋进书页，肩膀却不听话地一抖一抖。', next: 'z' },
          { tag: 'b', name: '小方', text: '（小声）那是《红楼梦》……', kind: 'thought', next: 'z' },
          { tag: 'c', name: '方方', text: '（用口型比划）红——楼——演——义——', next: 'z' },
          { tag: 'z', name: '林老师', text: '（敲了敲黑板）安静。第 52 页，翻开。', emo: 'normal' }
        ], [{ id: 'teacher', lx: 0.25, lz: -2.9, ry: 0.3 }, { id: 'zhujiale', lx: -4.8, lz: 3.9, ry: 1.2 }]),
        { k: 'say', text: '把语文书翻到第 52 页',
          cast: [{ id: 'teacher', lx: 0.25, lz: -2.9, ry: 0.3 }, { id: 'zhujiale', lx: -4.8, lz: 3.9, ry: 1.2 }],
          lines: [
            ['小方', '雷霆是那些刺耳的噪音，静流……是我们没让它把日子搅乱。', 'thought'],
            { name: '方方', text: '下次他再发癫，我可不一定忍得住。', emo: 'happy' },
            { name: '李雨欣', text: '（小声对你说）谢谢。刚才……你站出来了。', emo: 'happy' },
            ['旁白', '李雨欣脸上的红痕还清晰着，但她的背挺得很直。阳光移过黑板，“静水流深”四个字亮了一瞬。']
          ] }
      ],
      end: [['旁白', '雷霆再响，也盖不过静流——那节课之后，大家都记住了李雨欣挺直背影的样子。']]
    },
    { t: '喵生大事', sub: '智能窗帘滑开 · 猫崽睁开眼', time: [10, 0], wx: 'sunny', start: 'living', reward: 200,
      introText: '智能窗帘缓缓滑开，猫崽出生这件“喵生大事”有了新进展',
      intro: [['旁白', '窗帘滑开的瞬间，阳光落在猫窝边。'], ['方琪', '哥哥！它们睁眼了！'], ['小方', '真的！']],
      steps: [
        U('living', '趴在猫窝边，看三只猫崽第一次睁眼', '一楼客厅。', [['旁白', '三双蓝蒙蒙的小眼睛半睁着，摇摇晃晃地打量这个世界。一只橘色的最活泼，最先往垫子外面拱。'], ['小方', '这只橘的……和廿七小时候一模一样。'], ['廿七', '喵。'], ['妈妈', '给它们取个名字吧。']]),
        S([['方琪', '巧克力！奶油！还有……小橘子！'], ['小方', '行，就叫巧克力、奶油，和小橘子。']], '在记录本上写下三个名字')
      ],
      end: [['旁白', '三只猫崽，从此有了名字。']]
    },
    { t: '天才妹妹的诞生', sub: '汽水渐乏的假期 · 新成员的新气象', time: [9, 0], wx: 'sunny', start: 'living', reward: 200,
      introText: '假期像放久了的汽水，可家里又冒出了新鲜事',
      intro: [['旁白', '“妹妹”——方琪给自己封的新称号。因为猫崽里那只最机灵的奶油，谁都不理，只认方琪。'], ['方琪', '奶油，来，姐姐抱！'], ['小方', '它都不理我……', 'thought']],
      steps: [
        U('living', '试着抱一抱奶油，结果被无视了', '一楼客厅。', [['旁白', '奶油扭过头，稳稳爬进方琪的臂弯，还打了个小小的哈欠。'], ['方方', '哈哈哈，你被猫嫌弃了！'], ['小方', '这不科学。'], ['方琪', '因为我是它妹妹呀！']]),
        S([['旁白', '方琪抱着奶油满屋子炫耀，小方只好去照顾同样不理人的巧克力和小橘子。'], ['小方', '……至少还有两只。']], '给另外两只猫崽添粮')
      ],
      end: [['旁白', '“天才妹妹”的传说，在家里传了好几天。']]
    },
    { t: '暴雨后的草坪', sub: '清晨雨后天晴 · 湿漉漉的绿', time: [8, 0], wx: 'sunny', start: 'yard', reward: 190,
      introText: '一夜暴雨过后，后院草坪像被重新上了色',
      intro: [['旁白', '清晨的雨汽还没散，草叶上挂满了水珠。'], ['方琪', '好绿啊……'], ['小方', '像刚洗过。']],
      steps: [
        V('yard', '赤脚踩进湿漉漉的草坪', '小方家后院。', '草叶凉凉地贴着脚心，一步一串水印。'),
        U('yard', '帮爸爸把被风刮倒的花盆扶起来', '小方家后院。', [['爸爸', '昨晚风不小，这几盆都倒了。'], ['小方', '我来扶！'], ['旁白', '扶正花盆，重新培土。一道浅浅的彩虹挂在远处楼顶上，很快又淡了。']]),
        S([['旁白', '雨后的草坪，有一股让人想深呼吸的味道。'], ['小方', '夏天好像快过完了。', 'thought']], '把工具收回杂物间')
      ],
      end: [['旁白', '暴雨洗过的清晨，安静又透亮。']]
    },
    { t: '回本的幻想', sub: '生物实验楼 · 消毒水的气味', time: [14, 0], wx: 'sunny', start: 'energy', reward: 190,
      introText: '参观生物实验楼，小方心里打起了小算盘',
      intro: [['旁白', '实验楼走廊里是干净的消毒水味。玻璃窗后面，一排排培养皿整整齐齐。'], ['方方', '你说，我们要是自己做点东西卖……能回本吗？'], ['小方', '……你指什么？']],
      steps: [
        G('energy', '跟着讲解员走进生物实验楼', '能源中心（生物实验楼）。'),
        U('energy', '听讲解员介绍实验楼里的“小生意”', '能源中心。', [['讲解员', '这些藻类培养罐，一年能产出不少环保材料。'], ['方方', '那成本呢？多久能回本？'], ['讲解员', '……这位同学很有商业头脑。'], ['小方', '他只是在幻想。']]),
        S([['旁白', '回去的路上，方方一直在算“回本周期”。'], ['小方', '先把暑假作业回本吧。']], '追上队伍')
      ],
      end: [['旁白', '回本的幻想，最后只换来一支实验楼送的纪念圆珠笔。']]
    },
    { t: '海滩寻鲜记', sub: '周六厨房晨光 · 去海边找回午饭', time: [6, 30], wx: 'sunny', start: 'kitchen', reward: 190,
      introText: '周六清晨，妈妈把菜篮子递给了小方',
      intro: [['妈妈', '今天午饭想煮海鲜汤，你们去海滩边看看有没有新鲜的。'], ['方琪', '寻鲜记！出发！'], ['小方', '带上小桶和夹子。']],
      steps: [
        U('kitchen', '在厨房领好任务和菜篮子', '一楼厨房。', [['妈妈', '贝壳要挑闭紧的，拿不准的别乱碰。'], ['小方', '明白，安全第一。']]),
        G('beach', '一家兄妹赶到栖霞海滩', '栖霞海滩。'),
        W('beach', '在潮水退过的沙滩上翻石头、找贝类', '按 E 翻找一处。', 6, '海滩寻鲜', '小桶渐渐沉了：几枚花蛤、两只小海螺，还有一只举着钳子示威的小螃蟹——拍完照又放回了海里。'),
        S([['旁白', '中午的汤鲜得让人眯起眼睛。'], ['妈妈', '自己找回来的，就是不一样。'], ['方琪', '我找到最多！']], '提着空桶回家')
      ],
      end: [['旁白', '海的味道，原来可以从沙滩一路端到餐桌上。']]
    },
    { t: '交换的心意', sub: '七月第一个周末 · 科技与友谊', time: [9, 0], wx: 'sunny', start: 'room', reward: 260,
      introText: '七月的第一个周末，方方带着一个小盒子来了',
      intro: [['旁白', '小方把 3D 打印的“方岛之眼”模型摆在书桌上，阳光正好落在塔尖上。'], ['方方', '小方！开门，有个东西给你。']],
      steps: [
        U('room', '从书桌上拿起方岛之眼模型，下楼开门', '二楼房间。', [['旁白', '模型不大，塔身一圈圈螺纹清晰，底座上刻着“方岛之眼 · 1/500”。'], ['小方', '等会儿把底座再打磨一下。', 'thought']]),
        G('ffhall', '去方方家，看看他要给什么', '方方家玄关。'),
        U('ffhall', '接过方方手制的友谊徽章', '方方家玄关。', [['方方', '喏，给你。用订书钉和旧电路板做的，中间这道闪电，像你。'], ['小方', '……手工不错。'], ['方方', '那当然！工程师的勋章，镇桌之宝！'], ['小方', '那我的方岛之眼模型，也给你一个。交换。']]),
        S([['旁白', '两件小东西并排摆在书桌上：一边是 3D 打印的方岛之眼，一边是订书钉拼的友谊徽章。一边科技远航，一边友谊心意。'], ['小方', '有些信号，一旦连接，便再也不会中断。', 'thought'], ['旁白', '《小方趣生活2》完——小方就要升六年级了，《小方趣生活3》再见。']], '把两件宝贝并排摆好')
      ],
      end: [['旁白', '暑假还长，故事未完。']]
    }
  ];

  // ============ 薄弱章节补齐注入（数据在 src/data/story_upgrades.js → XF.data.storyUp）============
  var UP = (XF.data && XF.data.storyUp) || {};
  // 在对话末尾追加一段“玩家选择”：prompt → opts（go 到 ch0/ch1/…）→ 各自反应 → chz 合流
  function applyChoice(lines, c) {
    var out = (lines || []).slice();
    var prompt = typeof c.prompt === 'string' ? { name: c.who || '旁白', text: c.prompt } : c.prompt;
    prompt.opts = (c.opts || []).map(function (o, i) { return { t: o.t, go: 'ch' + i }; });
    out.push(prompt);
    (c.opts || []).forEach(function (o, i) {
      var ln = { tag: 'ch' + i, name: o.name || '旁白', text: o.text || '……', next: 'chz' };
      if (o.kind) ln.kind = o.kind;
      if (o.emo) ln.emo = o.emo; if (o.pose) ln.pose = o.pose; if (o.hop) ln.hop = o.hop;
      out.push(ln);
    });
    var z = c.after || ['旁白', '……'];
    out.push({ tag: 'chz', name: z[0] || '旁白', text: z[1] || '……', kind: z[2] });
    return out;
  }
  // 地点任务：去 place（G）→ 按 E 完成任务（U，可带选择）→ 可选返回（G）
  function upErrand(e) {
    var out = [];
    out.push(G(e.place, e.goText, e.goHint || ''));
    var lines = (e.lines || [['旁白', '……']]).slice();
    if (e.choice) lines = applyChoice(lines, e.choice);
    var placeName = (loc(e.place) || {}).name || '';
    out.push(U(e.place, e.label || '查看', e.text || e.goText, e.hint || ('走到「' + placeName + '」，按 E'), lines));
    if (e.back) out.push(G(e.back, e.backText || '回到原来的地方', e.backHint || ''));
    return out;
  }
  function applyUpgrade(def, up) {
    var intro = (def.intro || []).slice(), steps = [];
    if (up.choice && up.choice.step === -1) intro = applyChoice(intro, up.choice);
    (def.steps || []).forEach(function (st, i) {
      var s2 = st;
      if (up.choice && up.choice.step === i) {
        s2 = Object.assign({}, st);
        if (st.k === 'say' || st.k === 'use' || st.k === 'talk') s2.lines = applyChoice(st.lines || [], up.choice);
      }
      steps.push(s2);
      if (up.errand && up.errand.after === i) steps = steps.concat(upErrand(up.errand));
      if (up.roam && up.roam.after === i) {
        var rm = up.roam;
        steps.push(R(rm.loc, rm.text, rm.hint, { spots: rm.spots, back: rm.back, backLines: rm.backLines, r: rm.r, cast: rm.cast }));
      }
    });
    return { intro: intro, steps: steps };
  }

  // ============ 构建章节 ============
  var chapters = [], dialogues = {};
  function roundSpot(l) {
    if (!l) return null;
    var o = { x: l.x, z: l.z, r: l.r || 6, y: l.y, yMin: l.yMin, name: l.name || '' };
    if (l.room) { o.room = l.room; o.lx = l.lx || 0; o.lz = l.lz || 0; o.ry = l.ry; }
    if (l.plat) o.plat = l.plat;
    if (l.lobby) o.lobby = l.lobby;
    if (l.gate) o.gate = l.gate;
    if (l.stair) o.stair = l.stair;
    if (l.banyan) o.banyan = l.banyan;
    return o;
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function buildBook(defs, bookNo) {
    defs.forEach(function (def0, i) {
      var n = (bookNo === 1 ? 0 : B1.length) + i + 1, cid = 'ch' + n, key = 'b' + bookNo + '_' + (i + 1);
      var def = def0, introLines = def.intro || [['旁白', def.sub || def.t]], stepDefs = def.steps || [];
      // 薄弱章节补齐：对话选项 / 自由探索 / 地点任务（见文件末尾 UP 表）
      var up = (typeof UP !== 'undefined') ? UP[n] : null;
      if (up) { var u = applyUpgrade(def, up); introLines = u.intro; stepDefs = u.steps; }
      var chObj = {
        id: cid, num: '第' + n + '章', kicker: 'BOOK ' + bookNo + ' · CH ' + pad2(n), book: bookNo,
        title: def.t, sub: def.sub || '', time: def.time || [9, 0], wx: def.wx || 'sunny',
        start: def.start === null ? null : roundSpot(loc(def.start || 'home')),
        region: (loc(def.start || 'home').name || '').split(' ')[0],
        reward: def.reward || 80, onEnd: def.onEnd || '', objectives: [],
        introText: def.introText || ('进入 ' + def.sub), summary: def.sub || def.t
      };
      if (def.cast) chObj.cast = def.cast;
      if (def.castRoom) chObj.castRoom = def.castRoom;
      var ik = key + '_intro'; dialogues[ik] = mkLines(introLines);
      chObj.objectives.push({ type: 'dialog', key: ik, text: chObj.introText, cast: def.introCast });
      stepDefs.forEach(function (st, si) {
        var l = st.loc ? loc(st.loc) : null;
        if (st.k === 'go') {
          chObj.objectives.push({ type: 'goto', x: l.x, z: l.z, r: l.r || 6, yMin: l.yMin, locName: l.name || '', text: st.text, hint: st.hint || ('前往：' + (l.name || '目标地点')) });
        } else if (st.k === 'visit') {
          chObj.objectives.push({ type: 'visit', x: l.x, z: l.z, r: l.r || 6, yMin: l.yMin, locName: l.name || '', text: st.text, hint: st.hint || ('走到：' + (l.name || '目标地点')), flavor: st.flavor || '' });
        } else if (st.k === 'collect') {
          var pts = pickPoints(l, st.n || 3);
          chObj.objectives.push({ type: 'collect', points: pts, item: st.item || '物品', total: pts.length, text: st.text, hint: st.hint || ('在「' + (l.name || '附近') + '」周围收集：' + (st.item || '物品')), locName: l.name || '', anchorX: l.x, anchorZ: l.z, r: 30 });
        } else if (st.k === 'talk') {
          var tk = key + '_tlk' + si; dialogues[tk] = mkLines(st.lines && st.lines.length ? st.lines : [['旁白', '……']]);
          chObj.objectives.push({ type: 'talk', npc: st.npc, x: l.x, z: l.z, r: Math.max(3.2, l.r || 4), yMin: l.yMin, locName: l.name || '', text: st.text, hint: st.hint || '找到并交谈', dlg: tk });
        } else if (st.k === 'work') {
          chObj.objectives.push({ type: 'work', x: l.x, z: l.z, r: l.r || 6, yMin: l.yMin, locName: l.name || '', text: st.text, hint: st.hint || '按 E 动手', count: st.count || 6, label: st.label || '动手帮忙', flavor: st.flavor || '' });
        } else if (st.k === 'mini') {
          var prev = chObj.objectives[chObj.objectives.length - 1] || {};
          chObj.objectives.push({ type: 'minigame', game: st.game || 'timing', text: st.text, hint: st.hint || '完成小游戏', x: prev.x, z: prev.z });
        } else if (st.k === 'say') {
          var sk = key + '_say' + si; dialogues[sk] = mkLines(st.lines || [['旁白', '……']]);
          chObj.objectives.push({ type: 'dialog', key: sk, text: st.text || '继续' });
        } else if (st.k === 'use') {
          var uk = key + '_use' + si;
          dialogues[uk] = mkLines(st.lines && st.lines.length ? st.lines : [['旁白', '……']]);
          chObj.objectives.push({
            type: 'use', x: l.x, z: l.z, r: Math.max(2.2, l.r || 3.2), yMin: l.yMin, locName: l.name || '',
            text: st.text, hint: st.hint || ('走近「' + (l.name || '目标') + '」，按 E'), label: st.label || '查看', dlg: uk
          });
        } else if (st.k === 'roam') {
          // 章内自由探索：可选互动点 + “回到主线”标记
          var rl = loc(st.loc) || {};
          var spots = (st.spots || []).map(function (sp, pi) {
            var sl = sp.loc ? loc(sp.loc) : null;
            var so = { label: sp.label || '看看', r: sp.r || 2.6, note: sp.note || '' };
            var sk2 = key + '_roam' + si + '_s' + pi;
            dialogues[sk2] = mkLines(sp.lines && sp.lines.length ? sp.lines : [['旁白', '……']]); so.dlg = sk2;
            if (sl) { if (sl.room) { so.room = sl.room; so.lx = sl.lx || 0; so.lz = sl.lz || 0; } else { so.x = sl.x; so.z = sl.z; } }
            else if (rl.room) { so.room = rl.room; so.lx = (rl.lx || 0) + (sp.dx || 0); so.lz = (rl.lz || 0) + (sp.dz || 0); }
            else { so.x = (rl.x || 0) + (sp.dx || 0); so.z = (rl.z || 0) + (sp.dz || 0); }
            return so;
          });
          var rk = key + '_roam' + si + '_back';
          dialogues[rk] = mkLines(st.backLines && st.backLines.length ? st.backLines : [['旁白', '……']]);
          var ro = {
            type: 'roam', x: rl.x, z: rl.z, r: st.r || Math.max(4, rl.r || 5), yMin: rl.yMin, locName: rl.name || '',
            text: st.text, hint: st.hint || '自由探索：四处走走看看，准备好了就按 E 回到主线', spots: spots, backLabel: st.backLabel || '回到主线', dlg: rk
          };
          if (rl.room) { ro.room = rl.room; ro.lx = rl.lx || 0; ro.lz = rl.lz || 0; }
          chObj.objectives.push(ro);
        }
        var lastO = chObj.objectives[chObj.objectives.length - 1];
        // 室内锚点：记下 room/lx/lz，世界坐标运行时按室内 origin 解析
        if (l && lastO && l.room && st.k !== 'say' && st.k !== 'mini') { lastO.room = l.room; lastO.lx = l.lx || 0; lastO.lz = l.lz || 0; }
        // 站台/站厅类锚点在运行时按环岛线真实几何解析
        if (l && lastO && st.k !== 'say' && st.k !== 'mini') {
          if (l.plat) lastO.plat = l.plat;
          if (l.lobby) lastO.lobby = l.lobby;
          if (l.gate) lastO.gate = l.gate;
          if (l.stair) lastO.stair = l.stair;
          if (l.banyan) lastO.banyan = l.banyan;
        }
        if (st.cast && lastO) lastO.cast = st.cast;
      });
      var ok = key + '_end'; dialogues[ok] = mkLines(def.end || [['旁白', '……']]);
      chObj.objectives.push({ type: 'dialog', key: ok, text: '章节尾声' });
      // 自动收集本章的说话人作为“在场 cast”（没有显式 def.cast 时使用）
      var seen = {}, autoCast = [];
      function scan(kd) {
        (dialogues[kd] || []).forEach(function (ln) {
          var w = ln.who; if (w && w !== 'xiaofang' && !seen[w]) { seen[w] = 1; autoCast.push(w); }
        });
      }
      chObj.objectives.forEach(function (o) {
        if (o.type === 'dialog') scan(o.key);
        else if (o.dlg) scan(o.dlg);
        if (o.spots) o.spots.forEach(function (sp) { scan(sp.dlg); });
      });
      chObj.autoCast = autoCast.slice(0, 5);
      chObj.objCount = chObj.objectives.length;
      chapters.push(chObj);
    });
  }
  buildBook(B1, 1);
  buildBook(B2, 2);
  XF.data.story = {
    book: 1, bookName: '小方趣生活1', chapters: chapters, dialogues: dialogues, places: PL,
    books: [
      { id: 1, title: '小方趣生活 1', sub: '第一部 · 方岛篇', from: 0, to: B1.length - 1, tint: '#5aa982' },
      { id: 2, title: '小方趣生活 2', sub: '第二部 · 康岛篇', from: B1.length, to: B1.length + B2.length - 1, tint: '#d98a4e' }
    ],
    volumeCount: 9
  };
})();

