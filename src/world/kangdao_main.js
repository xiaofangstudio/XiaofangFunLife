/* kangdao_main.js —— 康岛主岛建筑（R24）
 * 康岛国际大酒店（23F 白色主楼，全岛唯一高楼）/ 落客区 / 中央花园泳池 / 酒店后街 /
 * 私家迷你码头 / 金沙海滩（潜水小屋·便利店·沙滩车·观光游轮）/ 康岛大马戏团游乐园（静态体）/ 主岛缆车站 / 白色步道 / 植被。
 * 动态设施（摩天轮转轮、过山车轨道车厢、旋转木马、海盗船、茶杯）在 src/game/kangdao_play.js 里建；
 * 本文件只建静态底座、围栏、招牌。
 */
(function () {
  'use strict';
  var XF = window.XF;
  var K = XF.world.kangdao;
  var M = K.M;
  var U = XF.util;
  var PI = Math.PI, TAU = PI * 2;
  var box = K.box, cyl = K.cyl, cone = K.cone, sph = K.sph, dome = K.dome, dodec = K.dodec, mk = K.mk, sign = K.sign;
  K.parts = K.parts || {};

  function gy(x, z) { return K.gy(x, z); }

  // ============================================================
  // A. 康岛国际大酒店
  // ============================================================
  function buildHotel(root) {
    var g = new THREE.Group(); g.name = 'kd_hotel'; root.add(g);
    var baseY = 2.6;
    var HX = -40, PZ = -121;                    // 酒店中心

    // ---- 裙楼（1–3F：大堂 / 2F 自助·观海餐厅 / 3F 专属缆车站）----
    var podW = 104, podD = 50, podH = 11.2;     // x -92..12, z -146..-96
    box(g, podW, podH, podD, HX, baseY, PZ, M.white);
    box(g, podW + 1.2, 0.5, podD + 1.2, HX, baseY + podH - 0.1, PZ, M.cream);          // 檐口
    box(g, podW - 4, 0.3, podD - 4, HX, baseY + podH + 0.4, PZ, M.stone);              // 屋面
    // 正面（朝南 z=-96）通高隐框玻璃幕墙 + 古铜竖鳍 + 悬浮雨棚
    var fz = PZ + podD / 2;
    box(g, 32, 8.4, 0.35, HX - 30, baseY, fz + 0.16, M.glassDark);
    box(g, 32, 8.4, 0.35, HX + 30, baseY, fz + 0.16, M.glassDark);
    box(g, 34, 0.42, 0.55, HX - 30, baseY + 8.4, fz + 0.16, M.gold);
    box(g, 34, 0.42, 0.55, HX + 30, baseY + 8.4, fz + 0.16, M.gold);
    // 古铜色竖向鳍片（每 4m 一根，入口区让开）
    [-46, -42, -38, -34, -30, -26, -22, -18, -14, 14, 18, 22, 26, 30, 34, 38, 42, 46].forEach(function (dx) {
      box(g, 0.22, podH - 0.5, 0.5, HX + dx, baseY, fz + 0.36, M.gold);
    });
    // 两翼悬浮雨棚（挑出 4.4m，底面嵌暖光灯带）
    [-30, 30].forEach(function (dx) {
      box(g, 30, 0.36, 4.4, HX + dx, baseY + 8.9, fz + 2.2, M.cream);
      box(g, 30.4, 0.1, 4.5, HX + dx, baseY + 8.84, fz + 2.2, M.neonWarm);
      box(g, 30.6, 0.22, 0.34, HX + dx, baseY + 9.22, fz + 4.3, M.gold);
    });
    // 幕墙前的长条种植池（深绿灌木 + 石质池壁）
    [-34, 34].forEach(function (dx) {
      box(g, 20, 0.58, 1.9, HX + dx, baseY, fz + 1.3, M.stone);
      box(g, 19.2, 0.5, 1.3, HX + dx, baseY + 0.58, fz + 1.3, M.greenDark);
      K.collBox(HX + dx, fz + 1.3, 20, 1.9, baseY - 0.2, baseY + 1.1, 'kd_planter');
    });
    // 入口门厅：4 根香槟金圆柱 + 雨棚
    box(g, 24, 0.55, 11, HX, baseY + 5.2, fz + 5.5, M.cream);
    box(g, 24.6, 0.3, 11.6, HX, baseY + 5.75, fz + 5.5, M.gold);
    [-10.5, -3.6, 3.6, 10.5].forEach(function (dx) {
      cyl(g, 0.42, 0.46, 5.2, HX + dx, baseY, fz + 9.8, M.gold, 12);
      cyl(g, 0.55, 0.55, 0.3, HX + dx, baseY, fz + 9.8, M.cream, 12);
      K.collCircle(HX + dx, fz + 9.8, 0.55, baseY - 0.3, baseY + 5.2, 'kd_col');
    });
    box(g, 12, 4.6, 0.4, HX, baseY, fz + 0.3, M.gold);              // 金框大门
    box(g, 10.4, 4.1, 0.3, HX, baseY, fz + 0.42, M.glassWarm);
    // 正门招牌
    sign(g, '康岛国际大酒店', HX, baseY + 7.4, fz + 0.45, 0, 30, 3.6, { tw: 1024, th: 128, bg: '#10394e', fg: '#ffe9b0', size: 76, borderColor: '#e6c26a' });
    // ---- 正门主入口：挑高 15m 的香槟金门廊（万达式大挑檐 + 通高玻璃幕墙 + 旗阵）----
    box(g, 26, 10.4, 0.6, HX, baseY + 0.4, fz + 0.25, M.glass);                    // 通高玻璃幕墙（一、二层通高）
    for (var mx = -12; mx <= 12; mx += 4) box(g, 0.28, 10.4, 0.72, HX + mx, baseY + 0.4, fz + 0.3, M.gold);
    for (var my = 3.4; my < 10.2; my += 3.4) box(g, 26, 0.26, 0.72, HX, baseY + 0.4 + my, fz + 0.3, M.gold);
    [-14.5, 14.5].forEach(function (dx) {
      box(g, 2.4, 12.6, 1.6, HX + dx, baseY, fz + 10.4, M.cream);
      box(g, 2.8, 0.5, 2.0, HX + dx, baseY + 12.6, fz + 10.4, M.gold);
      box(g, 2.9, 0.35, 2.1, HX + dx, baseY + 4.6, fz + 10.4, M.gold);
      K.collBox(HX + dx, fz + 10.4, 2.6, 1.8, baseY - 0.3, baseY + 12.8, 'kd_portal');
    });
    box(g, 34, 1.5, 2.2, HX, baseY + 13.1, fz + 10.4, M.cream);                    // 横贯大梁
    box(g, 35, 0.45, 2.6, HX, baseY + 14.6, fz + 10.4, M.gold);
    box(g, 33, 0.32, 10.2, HX, baseY + 12.9, fz + 5.6, M.gold);                    // 大挑檐金边
    box(g, 32.4, 0.28, 9.8, HX, baseY + 12.6, fz + 5.7, M.glassWarm);              // 挑檐玻璃底（暖光透下来）
    for (var fq = 0; fq < 3; fq++) {
      [HX - 19 - fq * 3.2, HX + 19 + fq * 3.2].forEach(function (fx) {
        cyl(g, 0.1, 0.12, 8.6, fx, baseY, fz + 13.5, M.metal, 8);
        box(g, 1.9, 1.2, 0.08, fx + 1.0, baseY + 7.2, fz + 13.5, [M.red, M.blue, M.gold][fq]);
      });
    }
    sign(g, 'KANGDAO INTERNATIONAL HOTEL', HX, baseY + 13.55, fz + 11.55, 0, 22, 1.15, { tw: 1024, th: 96, bg: '#f4efe2', fg: '#1c4a63', size: 50, border: false });

    // ---- 主楼（4F–23F：20 层客房塔楼 + 顶层 360° 观光大厅）----
    // R66：改为隐框玻璃幕墙 + 竖向香槟金遮阳鳍 + 细水平装饰线，去掉 2000 年代式白色厚楼板带
    var twW = 78, twD = 24, tz = -122, flH = 3.4, floors = 20;
    var ty0 = baseY + podH + 0.6;               // 塔楼起算
    // 蓝灰镜面幕墙（比通用玻璃更实、更接近高端酒店）
    var towerGlass = new THREE.MeshStandardMaterial({
      color: 0x5f8fa8, metalness: 0.55, roughness: 0.07, transparent: true, opacity: 0.92,
      side: THREE.DoubleSide, envMapIntensity: 2.0
    });
    box(g, twW - 3, floors * flH, twD - 3, HX, ty0, tz, towerGlass);     // 玻璃体
    // 中央核心筒 + 每层深色窗槛（让玻璃塔有实体感，不再是空心骨架）
    box(g, 20, floors * flH, 11, HX, ty0, tz - 1.5, M.stone);
    for (var i = 0; i < floors; i++) {
      var fy0 = ty0 + i * flH;
      box(g, twW - 4.2, 0.62, twD - 4.2, HX, fy0 + 0.12, tz, M.steelDark);
    }
    // 每两层一道 12cm 银灰细线
    for (var i = 0; i <= floors; i += 2) {
      var fy = ty0 + i * flH;
      box(g, twW + 1.0, 0.12, twD + 1.0, HX, fy - 0.06, tz, M.steel);
    }
    // 逐层隐框玻璃栏杆
    for (var i2 = 0; i2 < floors; i2++) {
      var fy2 = ty0 + i2 * flH;
      box(g, twW - 2.4, 0.55, 0.12, HX, fy2 + 0.28, tz + twD / 2 + 0.72, M.glass);
      box(g, twW - 2.4, 0.55, 0.12, HX, fy2 + 0.28, tz - twD / 2 - 0.72, M.glass);
    }
    // 南/北立面通高竖向银白遮阳鳍（现代豪华酒店的标志性竖线条）
    for (var c = -6; c <= 6; c++) {
      box(g, 0.34, floors * flH + 0.6, 0.58, HX + c * 6.2, ty0, tz + twD / 2 + 0.5, M.cream);
      box(g, 0.34, floors * flH + 0.6, 0.58, HX + c * 6.2, ty0, tz - twD / 2 - 0.5, M.cream);
    }
    // 四角银色竖向边框（不是整面端墙）
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sz) {
        box(g, 1.5, floors * flH + 1.0, 1.5, HX + sx * (twW / 2 - 0.4), ty0, tz + sz * (twD / 2 - 0.4), M.chrome);
      });
    });
    box(g, 0.4, floors * flH, 0.4, HX - twW / 2 - 0.2, ty0, tz + twD / 2 + 0.2, M.neonWarm);
    box(g, 0.4, floors * flH, 0.4, HX + twW / 2 + 0.2, ty0, tz + twD / 2 + 0.2, M.neonWarm);
    // 顶层（23F 之上）：360° 环形观光大厅 —— 云端漫步登舱口
    var topY = ty0 + floors * flH + 0.4;
    box(g, twW + 2.4, 0.6, twD + 2.4, HX, topY - 0.2, tz, M.white);
    box(g, twW - 5, 5.4, twD - 5, HX, topY + 0.3, tz, M.glass);
    for (var v = -3; v <= 3; v++) box(g, 0.3, 5.4, 0.62, HX + v * 10.5, topY + 0.3, tz + twD / 2 - 2.4, M.gold);
    // 白色冠部实体檐口，让顶冠从远处看是“实心”的
    box(g, twW + 1.2, 1.5, twD + 1.2, HX, topY + 4.2, tz, M.white);
    // 悬挑 2.6m 的香槟金顶冠 + 环形发光带（夜景最醒目的部分）
    box(g, twW + 5.6, 0.65, twD + 5.6, HX, topY + 5.7, tz, M.gold);
    box(g, twW + 5.8, 0.16, twD + 5.8, HX, topY + 6.35, tz, M.neonWarm);
    box(g, twW - 1.5, 0.35, twD - 1.5, HX, topY + 6.55, tz, M.white);
    // 冠顶玻璃天窗
    box(g, twW - 14, 0.18, twD - 12, HX, topY + 6.9, tz, M.glass);
    // 屋顶：酒店招牌字 + 桅杆
    sign(g, '康岛国际大酒店', HX, topY + 7.6, tz + twD / 2 - 3, 0, 34, 3.4, { tw: 1024, th: 128, bg: '#0f3448', fg: '#ffe6a6', size: 78, borderColor: '#e6c26a' });
    cyl(g, 0.25, 0.42, 9, HX, topY + 6.5, tz - 4, M.metal, 8);
    mk(g, new THREE.SphereGeometry(0.5, 8, 6), M.red, 0, 0, 0).position.set(HX, topY + 15.6, tz - 4);
    // 屋顶水箱 / 设备
    box(g, 5, 2.2, 4, HX + 20, topY + 6.5, tz - 5, M.stone);
    box(g, 4, 1.8, 4, HX - 22, topY + 6.5, tz - 4, M.stone);
    // 考据：小方趣生活2 第62章 顶层观光厅外观：环形观景望远镜
    [[-14, tz + 6], [14, tz + 6]].forEach(function (p) {
      cyl(g, 0.09, 0.12, 1.1, p[0], topY + 0.5, p[1], M.steelDark, 8);
      var tel = cyl(g, 0.13, 0.19, 0.85, p[0], topY + 1.5, p[1], M.steel, 10);
      tel.rotation.x = -0.75;
      cyl(g, 0.05, 0.05, 0.9, p[0] - 0.4, topY + 0.5, p[1], M.steelDark, 6);
    });

    // ---- 3F 屋顶缆车站（西翼屋顶）：玻璃雨棚 + 3 条索道桅杆 ----
    var roofY = baseY + podH + 0.55;
    var sx = -72, sz = PZ - 6;
    box(g, 16, 0.5, 12, sx, roofY, sz, M.stone);
    [[-7, -5], [7, -5], [-7, 5], [7, 5]].forEach(function (p) { cyl(g, 0.22, 0.22, 5.2, sx + p[0], roofY, sz + p[1], M.white, 8); });
    box(g, 17, 0.4, 13, sx, roofY + 5.2, sz, M.roofBlue);
    sign(g, '3F 云端缆车站 · 通往七座岛', sx, roofY + 3.6, sz + 6.4, 0, 15, 1.9, { tw: 1024, th: 112, bg: '#134560', fg: '#eaf7ff', size: 56 });
    // 桅杆 + 顶部滑轮（索道线缆由 play 文件补）
    var mastX = -86, mastZ = sz - 2;
    box(g, 1.1, 13, 1.1, mastX, roofY + 5.4, mastZ, M.steel);
    box(g, 9, 0.5, 0.5, mastX, roofY + 17.6, mastZ, M.steel);
    box(g, 0.5, 0.5, 5, mastX, roofY + 17.6, mastZ, M.steel);
    K.parts.hotelMast = { x: mastX, y: roofY + 18.1, z: mastZ };

    // ---- 落客区：环岛喷泉 + 车道 + 棕榈 ----
    var dz = -80;
    var ring = K.torusY(g, 7.6, 0.45, HX, baseY + 0.16, dz, M.pathSlate, 36);
    cyl(g, 3.2, 3.5, 0.75, HX, baseY, dz, M.stone, 16);
    cyl(g, 2.7, 2.7, 0.2, HX, baseY + 0.62, dz, M.water, 16);
    cyl(g, 0.5, 0.7, 2.4, HX, baseY + 0.6, dz, M.stone, 10);
    sph(g, 1.0, HX, baseY + 3.3, dz, M.water, 10, 8);
    K.collCircle(HX, dz, 4.0, baseY - 0.5, baseY + 3.5, 'kd_fountain');
    K.ribbon(g, [[-40, -96], [-40, -88]], 10, M.pathSlate, 0.07, { segs: 4 });
    K.ribbon(g, [[-40, -72], [-38, -58], [-34, -44], [-32, -32]], 9, M.pathSlate, 0.07, { segs: 10 });
    for (var pz = -70; pz <= -54; pz += 8) { K.palm(g, -50, pz, 1.05, 100 + pz); K.palm(g, -30, pz, 1.05, 200 + pz); }
    [0, 1, 2, 3].forEach(function (i) { var a = i * PI / 2 + 0.4; K.palm(g, HX + Math.cos(a) * 11, dz + Math.sin(a) * 11, 0.95, 300 + i); });

    // R66：酒店前庭石材广场 + 三级大台阶 + 花坛（避免酒店孤零零立在草地上）
    box(g, 112, 0.12, 42, HX, 1.02, -59, M.pathWhite);
    K.pavedBox(HX, -59, 112, 42);
    box(g, 34, 0.45, 1.5, HX, 1.14, -79.2, M.stone);
    box(g, 34, 0.45, 1.5, HX, 1.59, -78.2, M.stone);
    box(g, 34, 0.45, 1.5, HX, 2.04, -77.2, M.stone);
    [-32, 32].forEach(function (dx) {
      box(g, 30, 0.62, 7, HX + dx, 1.06, -56, M.stone);
      box(g, 29.2, 0.5, 6.2, HX + dx, 1.68, -56, M.greenDark);
      box(g, 29.2, 0.28, 1.0, HX + dx, 1.98, -56, M.flowerR || M.red);
      K.collBox(HX + dx, -56, 30, 7, 1.0, 2.1, 'kd_forecourt');
    });
    for (var fp = -2; fp <= 2; fp++) {
      K.palm(g, HX + fp * 24, -44, 1.0, 500 + fp);
      K.palm(g, HX + fp * 24, -74, 0.96, 600 + fp);
    }

    // ---- 碰撞 ----
    K.collBox(HX, PZ, podW, podD, baseY - 0.5, baseY + podH, 'kd_hotel');
    K.collBox(HX, PZ + 5.5, 24, 11, baseY + 4.6, baseY + 6.2, 'kd_hotel_canopy');

    // ---- 酒店后门（通后街）----
    box(g, 6, 3.4, 0.4, HX, baseY, PZ - podD / 2 - 0.2, M.wood);
    sign(g, '后门 · 酒店后街', HX, baseY + 4.1, PZ - podD / 2 - 0.5, PI, 6, 0.9, { tw: 512, th: 96, bg: '#3d3020', fg: '#ffe7b8', size: 46 });

    // 酒店占地登记（供植被避让）
    K.parts.hotelBlock = { x0: -95, x1: 15, z0: -150, z1: -92 };
  }

  // ============================================================
  // B. 中央花园 · 泳池区
  // ============================================================
  function buildPoolGarden(root) {
    var g = new THREE.Group(); g.name = 'kd_pool'; root.add(g);
    var D = 1.06;   // 泳池平台顶面（地形 1.0 + 石台 0.06 视觉）
    // R66：石材泳池大平台——圆形平台中间真挖出主泳池的坑（不再是一整块平板盖水）
    var kdPool = null, WP = XF.world.water;
    if (WP && WP.ringDeck) {
      WP.ringDeck(g, { cx: -30, cz: -15, r: 56, hole: { x0: -59.3, x1: -16.7, z0: -24.7, z1: -3.3 }, top: D, thickness: 0.24, mat: M.stoneWarm });
    } else {
      var deck = cyl(g, 55, 56, 0.24, -30, D - 0.22, -15, M.stoneWarm, 48);
      deck.receiveShadow = true;
    }
    // 主泳池：真坑（池壁 / 池底 / 压顶 / 可爬扶梯，入水自动游泳）
    if (WP && WP.buildPool) {
      kdPool = WP.buildPool(g, {
        cx: -38, cz: -14, w: 42, d: 21, surface: D + 0.04, deck: D + 0.02, depth: 1.6,
        deckSlab: false, ox: K.x, oz: K.z,
        ladders: [{ side: 'S', off: -14 }, { side: 'S', off: 14 }],
        name: 'kd_pool_main'
      });
      K.parts.mainPool = kdPool.body;
    } else {
      box(g, 42, 0.14, 21, -38, D - 0.02, -14, M.water);
      box(g, 43.6, 0.34, 1.2, -38, D - 0.3, -24.7, M.white); box(g, 43.6, 0.34, 1.2, -38, D - 0.3, -3.3, M.white);
      box(g, 1.2, 0.34, 21, -59.3, D - 0.3, -14, M.white); box(g, 1.2, 0.34, 21, -16.7, D - 0.3, -14, M.white);
    }
    // 入水扶梯已由 waterplay.buildPool 生成（真实可爬），此处不再叠装饰扶梯
    // 无边泳池（东侧，向东南望海）
    box(g, 30, 0.14, 11, 12, D - 0.02, -13, M.waterCool);
    box(g, 31.6, 0.32, 1.0, 12, D - 0.28, -19.0, M.white); box(g, 31.6, 0.32, 1.0, 12, D - 0.28, -7.0, M.white);
    box(g, 1.0, 0.32, 11, -3.5, D - 0.28, -13, M.white); box(g, 1.0, 0.32, 11, 27.5, D - 0.28, -13, M.white);
    // 儿童浅水池（圆）
    cyl(g, 5.2, 5.2, 0.16, -6, D - 0.02, 14, M.waterCool, 24);
    var kr = K.torusY(g, 5.5, 0.26, -6, D + 0.02, 14, M.white, 28);
    // 泳池吧台
    box(g, 14, 1.1, 3.2, -14, D, -33, M.teak);
    box(g, 15, 0.3, 4.4, -14, D + 2.05, -33, M.cream);
    K.collBox(-14, -33, 14, 3.4, D - 0.3, D + 1.1, 'kd_bar');
    [-20, -14, -8].forEach(function (px) { cyl(g, 0.12, 0.12, 2.05, px, D, -33, M.wood, 8); });
    sign(g, '泳池吧台', -14, D + 2.6, -31.6, 0, 4.2, 0.6, { tw: 512, th: 96, bg: '#1c5c74', fg: '#fff3d0', size: 46 });
    // 遮阳伞 + 躺椅（K.lounger/K.umbrella 用地面高度 1.0，贴台面）
    var umCols = [M.red, M.yellow, M.teal, M.pink, M.blue];
    for (var i = 0; i < 6; i++) {
      var ux = -56 + i * 6.2;
      if (i === 2 || i === 3) continue; // 给入水扶梯留口
      K.lounger(g, ux - 1, -29.5, PI, M.skyBlue);
      K.umbrella(g, ux + 1.6, -30.5, umCols[i % 5]);
    }
    for (var j = 0; j < 5; j++) {
      K.lounger(g, 0 + j * 6.5, -1.5, 0, M.mint);
      K.umbrella(g, 2.6 + j * 6.5, -0.2, umCols[(j + 2) % 5]);
    }
    // 灌木花坛（沿平台外缘）
    [[-72, -34], [-60, -44], [-44, -48], [-26, -50], [-8, -48], [8, -42]].forEach(function (p, k) {
      box(g, 4.4, 0.7, 1.4, p[0], gy(p[0], p[1]), p[1], k % 2 ? M.leafDark : M.leaf2, 0.6);
      K.flowerPatch(g, p[0], p[1] - 1.4, 6, 2.2, 400 + k, k % 2 ? M.yellow : M.pink);
    });
    // 四周棕榈
    for (var a = 0; a < 14; a++) {
      if (a > 2 && a < 6) continue;
      var ang = a / 14 * TAU;
      var px = -30 + Math.cos(ang) * 49.5, pz = -15 + Math.sin(ang) * 49.5;
      K.palm(g, px, pz, 1.0 + (a % 3) * 0.1, 500 + a);
    }
    // 考据：小方趣生活2 第60章 酒店后花园海滨步道：花坛、长椅、灯柱
    [[-44, 30], [-16, 30]].forEach(function (p) {
      K.flowerPatch(g, p[0], p[1] - 1.4, 6, 3, 610 + p[0], M.pink);
      var t = new THREE.Group(); t.position.set(p[0], D - 0.22, p[1]); g.add(t);
      box(t, 2.4, 0.14, 0.7, 0, 0.5, 0, M.teak);
      box(t, 2.4, 0.6, 0.12, 0, 0.62, -0.34, M.teak);
      box(t, 0.14, 0.5, 0.6, -1.0, 0, 0, M.steelDark); box(t, 0.14, 0.5, 0.6, 1.0, 0, 0, M.steelDark);
    });
    [[-52, 32], [-8, 32]].forEach(function (p) { K.lamp(g, p[0], p[1], 3.2, M.lampWarm); });
    K.parts.poolBlock = { x: -30, z: -15, r: 60 };
  }

  // ============================================================
  // C. 酒店后街（z -150..-172）
  // ============================================================
  function buildBackStreet(root) {
    var g = new THREE.Group(); g.name = 'kd_backstreet'; root.add(g);
    var sy = gy(-40, -160);
    box(g, 100, 0.14, 22, -38, sy - 0.02, -161, M.pathSlate).receiveShadow = true;
    K.pavedBox(-38, -161, 100, 22);
    // 南侧一排小店（面朝北）
    var shops = [
      { n: '老陈记猪脚饭', bg: '#7a2e1e', fg: '#ffe6b0', awn: M.red, x: -70, w: 15 },
      { n: '阿婆清补凉', bg: '#1e5a4a', fg: '#eafff2', awn: M.teal, x: -53, w: 12 },
      { n: '后街杂货铺', bg: '#4a3a22', fg: '#ffe8b8', awn: M.yellow, x: -39, w: 11 },
      { n: '椰青小站', bg: '#25526a', fg: '#e8f7ff', awn: M.skyBlue, x: -26, w: 10 },
      { n: '康岛冰室', bg: '#3d5c86', fg: '#ffffff', awn: M.pink, x: -12, w: 12 }
    ];
    var shopZ = -171.5;
    shops.forEach(function (s, i) {
      var y0 = gy(s.x, shopZ);
      box(g, s.w, 4.4, 7, s.x, y0, shopZ, i % 2 ? M.cream : M.sand);
      box(g, s.w + 0.8, 0.5, 7.8, s.x, y0 + 4.4, shopZ, M.woodDark);
      // 遮阳棚（向北挑出）
      var aw = box(g, s.w - 1, 0.18, 3.0, s.x, y0 + 3.3, shopZ + 4.6, s.awn);
      aw.rotation.x = 0.22;
      // 门面开口
      box(g, s.w - 3, 2.8, 0.3, s.x, y0 + 0.1, shopZ + 3.55, M.glassWarm);
      // 招牌
      sign(g, s.n, s.x, y0 + 4.9, shopZ + 4.12, 0, Math.min(s.w - 1.5, 10), 1.5, { tw: 640, th: 128, bg: s.bg, fg: s.fg, size: 64 });
      // 门口灯笼
      sph(g, 0.28, s.x - s.w / 2 + 1.2, y0 + 3.0, shopZ + 4.6, M.neonWarm, 8, 6);
      sph(g, 0.28, s.x + s.w / 2 - 1.2, y0 + 3.0, shopZ + 4.6, M.neonWarm, 8, 6);
    });
    K.collBox(-38, shopZ, 100, 7.2, sy - 0.5, sy + 4.6, 'kd_shoprow');
    // 老陈记门口的圆桌与矮凳
    for (var t = 0; t < 4; t++) {
      var tx = -74 + t * 4.6, tz = -155 - (t % 2) * 2.4;
      var ty = gy(tx, tz);
      cyl(g, 0.9, 0.9, 0.08, tx, ty + 0.72, tz, M.wood, 14);
      cyl(g, 0.1, 0.14, 0.72, tx, ty, tz, M.woodDark, 8);
      for (var k = 0; k < 4; k++) { var a = k * PI / 2 + 0.4; cyl(g, 0.24, 0.28, 0.46, tx + Math.cos(a) * 1.35, ty, tz + Math.sin(a) * 1.35, M.redDark, 8); }
    }
    // 考据：小方趣生活2 第56章 老陈记猪脚饭：卤锅、案板、菜单灯箱；大排档棚顶串灯
    (function () {
      var py = gy(-70, -167.8);
      cyl(g, 0.85, 0.75, 0.55, -70, py, -167.8, M.dark, 14);              // 卤锅
      cyl(g, 0.7, 0.7, 0.1, -70, py + 0.55, -167.8, M.steelDark, 14);    // 锅盖
      sph(g, 0.16, -70, py + 0.72, -167.8, M.gold, 8, 6);               // 锅盖钮
      box(g, 1.7, 0.1, 0.85, -74.6, py + 0.05, -167.4, M.wood);         // 案板
      box(g, 1.5, 0.06, 0.7, -74.6, py + 0.16, -167.4, M.woodDark);
      sign(g, '卤味猪脚 · 例汤', -70, py + 2.6, -166.7, 0, 5.2, 0.9, { tw: 512, th: 96, bg: '#5a2416', fg: '#ffe6b0', size: 44 });
      // 棚顶串灯（沿街一串小彩灯）
      var ly = gy(-70, -166.6) + 3.9;
      box(g, 84, 0.05, 0.05, -36, ly, -166.6, M.woodDark);
      for (var bl = 0; bl < 50; bl++) {
        var bx2 = -78 + bl * 1.68;
        sph(g, 0.16, bx2, ly - 0.28, -166.6, [M.neonWarm, M.neonPink, M.red, M.yellow][bl % 4], 8, 6);
      }
    })();
    // 后街路灯 + 垃圾桶 + 长椅
    [-88, -58, -28, 2].forEach(function (lx) { K.lamp(g, lx, -151, 3.2, M.lampWarm); });
    K.fence(g, -88, -174.6, 12, -174.6, 2.2, M.woodDark, 4);
    K.palm(g, -90, -166, 0.9, 611); K.palm(g, 14, -160, 0.9, 612);
  }

  // ============================================================
  // D. 私家迷你码头（酒店专用 → 风味岛接驳船）
  // ============================================================
  function buildHotelDock(root) {
    var g = new THREE.Group(); g.name = 'kd_hdock'; root.add(g);
    var px = -150, z0 = 290, z1 = 342, deckY = 0.55;
    // 栈桥
    box(g, 6, 0.3, z1 - z0, px, deckY - 0.3, (z0 + z1) / 2, M.plank);
    for (var z = z0 + 3; z <= z1; z += 7) {
      box(g, 0.5, 3.2, 0.5, px - 2.8, deckY - 3.2, z, M.woodDark); box(g, 0.5, 3.2, 0.5, px + 2.8, deckY - 3.2, z, M.woodDark);
      K.fence(g, px - 2.9, z - 3.4, px - 2.9, z + 3.4, 1.0, M.wood, 3.4);
      K.fence(g, px + 2.9, z - 3.4, px + 2.9, z + 3.4, 1.0, M.wood, 3.4);
    }
    K.collBox(px, (z0 + z1) / 2, 6, z1 - z0 + 1, deckY - 1.2, deckY, 'kd_pier');
    // 登船牌坊（天蓝 + 白顶棚）
    [[-3.4, 1], [3.4, 1]].forEach(function (p) { cyl(g, 0.16, 0.16, 3.6, px + p[0], deckY, z0 + 5, M.white, 8); });
    box(g, 8.4, 0.3, 2.6, px, deckY + 3.6, z0 + 5, M.roofBlue);
    sign(g, '康岛酒店私家码头 · 风味岛接驳船', px, deckY + 4.35, z0 + 4.2, 0, 8, 0.9, { tw: 1024, th: 112, bg: '#1f6f9c', fg: '#ffffff', size: 50 });
    // 候船亭（白顶棚）
    box(g, 7, 0.26, 5.6, px, deckY + 3.0, z1 - 4, M.white);
    [[-3.2, -2.6], [3.2, -2.6], [-3.2, 2.6], [3.2, 2.6]].forEach(function (p) { cyl(g, 0.13, 0.13, 3.0, px + p[0], deckY, z1 - 4 + p[1], M.white, 8); });
    box(g, 5, 0.45, 0.5, px, deckY + 0.45, z1 - 1.6, M.teak);
    // 接驳船（天蓝色船身 + 白顶棚）
    var bx = px, bz = z1 + 13;
    var boat = new THREE.Group(); boat.position.set(bx, K.SEA, bz); g.add(boat);
    box(boat, 6.6, 1.5, 17, 0, 0.1, 0, M.skyBlue);
    box(boat, 6.9, 0.3, 17.4, 0, 1.6, 0, M.white);
    box(boat, 4.6, 1.5, 11, 0, 1.0, -0.5, M.white);
    box(boat, 5.6, 0.28, 13, 0, 3.62, -0.5, M.white);
    [[-2.4, -5], [2.4, -5], [-2.4, 4], [2.4, 4]].forEach(function (p) { cyl(boat, 0.1, 0.1, 2.2, p[0], 1.5, p[1] - 0.5, M.white, 8); });
    box(boat, 3.4, 0.9, 0.2, 0, 1.55, 5.4, M.glassDark);
    sign(boat, '风味岛接驳船', 0, 2.35, 8.56, 0, 5, 0.85, { tw: 512, th: 96, bg: '#f4f7f9', fg: '#1a5e8a', size: 52 });
    K.parts.hotelDockBoat = { x: bx, z: bz, g: boat };
  }

  // ============================================================
  // E. 金沙海滩（金沙 + 果冻海）
  // ============================================================
  function buildGoldenBeach(root) {
    var g = new THREE.Group(); g.name = 'kd_beach'; root.add(g);
    // ---- 缆车木平台（酒店 3F 全透玻璃底缆车 → 沙滩边缘）----
    var sx = 85, sz = 262, sy = gy(sx, sz);
    // 平台台面高 0.36（可直接迈上去），下垫木桩
    var PY2 = sy + 0.36;
    box(g, 18, 0.6, 12, sx, sy - 0.24, sz, M.plank);
    box(g, 18, 0.08, 12, sx, PY2 - 0.06, sz, M.teak);
    [[-8, -5], [8, -5], [-8, 5], [8, 5]].forEach(function (p) { cyl(g, 0.16, 0.16, 4.2, sx + p[0], PY2, sz + p[1], M.white, 8); });
    box(g, 19, 0.3, 13, sx, PY2 + 4.2, sz, M.roofBlue);
    sign(g, '金沙海滩站', sx, PY2 + 4.9, sz + 6.2, 0, 8.5, 1.3, { tw: 512, th: 96, bg: '#1a5e8a', fg: '#ffffff', size: 60 });
    // 索道桅杆（朝向酒店 3F）
    box(g, 0.8, 12, 0.8, sx - 8.5, PY2 + 4.3, sz - 4, M.steel);
    box(g, 4.5, 0.4, 0.4, sx - 8.5, PY2 + 16.3, sz - 4, M.steel);
    K.parts.beachStation = { x: sx, z: sz, y: PY2, mastX: sx - 8.5, mastY: PY2 + 16.5, mastZ: sz - 4 };
    K.collBox(sx, sz, 18, 12, sy - 0.3, PY2, 'platform');

    // ---- 潜水装备租赁小木屋 ----
    var dx = 58, dzy = 267, dy = gy(dx, dzy);
    box(g, 8, 4.2, 5.6, dx, dy, dzy, M.wood);
    box(g, 9.2, 0.5, 6.8, dx, dy + 4.2, dzy, M.woodDark);
    box(g, 4.2, 2.8, 0.3, dx, dy, dzy + 2.85, M.glassDark);
    sign(g, '潜水装备租赁 · 浮潜 / 水肺', dx, dy + 5.1, dzy + 3.5, 0, 8.4, 1.2, { tw: 768, th: 112, bg: '#0e4b63', fg: '#d9f6ff', size: 50 });
    // 冲浪板/脚蹼架
    for (var b = 0; b < 4; b++) {
      var bm = box(g, 0.7, 2.4, 0.12, dx - 5.4 + b * 0.9, dy + 0.1, dzy + 3.3, [M.yellow, M.teal, M.pink, M.blue][b]);
      bm.rotation.z = 0.12 * (b - 1.5);
    }
    K.collBox(dx, dzy, 8.2, 6, dy - 0.4, dy + 4.4, 'kd_divehut');

    // ---- 便利店 ----
    var cx = 112, cz = 258, cy = gy(cx, cz);
    box(g, 9, 4.4, 6, cx, cy, cz, M.white);
    box(g, 10, 0.4, 7, cx, cy + 4.4, cz, M.roofBlue);
    box(g, 5, 2.7, 0.3, cx, cy, cz + 3.05, M.glass);
    sign(g, '金沙便利店', cx, cy + 5.3, cz + 3.6, 0, 7, 1.1, { tw: 512, th: 96, bg: '#f26b4f', fg: '#ffffff', size: 60 });
    // 考据：小方趣生活2 第62章 沙滩便利店：冷饮冰柜（玻璃门 + 层架）
    box(g, 1.9, 1.7, 0.75, cx - 2.2, cy + 0.1, cz + 2.4, M.glassDark);
    box(g, 1.7, 0.12, 0.6, cx - 2.2, cy + 0.5, cz + 2.4, M.white);
    box(g, 1.7, 0.12, 0.6, cx - 2.2, cy + 1.05, cz + 2.4, M.white);
    K.collBox(cx, cz, 9.2, 6.2, cy - 0.4, cy + 4.6, 'kd_shop');

    // ---- 冲洗区 ----
    var wx = 70, wz = 253, wy = gy(wx, wz);
    for (var s = 0; s < 3; s++) {
      cyl(g, 0.08, 0.08, 2.7, wx + s * 1.8, wy, wz, M.chrome, 8);
      sph(g, 0.22, wx + s * 1.8, wy + 2.7, wz, M.chrome, 8, 6);
      box(g, 1.4, 0.1, 0.1, wx + s * 1.8 + 0.5, wy + 2.5, wz, M.chrome);
    }
    box(g, 0.2, 1.9, 2.2, wx + 3.4, wy, wz, M.teak);
    sign(g, '冲洗区', wx + 1.8, wy + 3.3, wz + 0.2, 0, 3.2, 0.7, { tw: 256, th: 80, bg: '#2e6f8a', fg: '#ffffff', size: 48 });

    // 考据：小方趣生活2 第62章 金沙海滩：浮球线、救生岗高椅、救生衣挂钩板
    for (var bu = 0; bu < 12; bu++) {
      var bux = 64 + bu * 7.5, buz = 292 + Math.sin(bu * 0.8) * 2;
      sph(g, 0.3, bux, K.SEA + 0.15, buz, bu % 2 ? M.orange : M.yellow, 8, 6);
    }
    (function () {
      var lx = 92, lz = 268, ly = gy(lx, lz);
      [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(function (o) {
        box(g, 0.14, 1.9, 0.14, lx + o[0], ly, lz + o[1], M.woodDark);
      });
      box(g, 1.8, 0.14, 1.6, lx, ly + 1.9, lz, M.wood);
      box(g, 1.8, 0.9, 0.12, lx, ly + 2.0, lz - 0.72, M.wood);
      box(g, 0.12, 0.8, 0.12, lx - 0.7, ly + 1.2, lz, M.woodDark);
      box(g, 0.12, 0.8, 0.12, lx + 0.7, ly + 1.2, lz, M.woodDark);
      sign(g, '救生岗', lx, ly + 3.1, lz - 0.7, 0, 3, 0.6, { tw: 256, th: 64, bg: '#1c5c74', fg: '#fff3d0', size: 36 });
    })();
    // 救生衣挂钩板（潜水小屋侧墙）
    box(g, 2.0, 1.5, 0.12, dx - 5.4, dy + 0.6, dzy + 2.6, M.woodDark);
    for (var v = 0; v < 4; v++) {
      box(g, 0.4, 0.7, 0.18, dx - 6.1 + v * 0.47, dy + 0.8, dzy + 2.7, M.orange);
      box(g, 0.18, 0.2, 0.2, dx - 6.1 + v * 0.47, dy + 1.25, dzy + 2.7, M.white);
    }

    // ---- 租伞区 / 躺椅 ----
    var umCols = [M.red, M.yellow, M.teal, M.pink, M.blue, M.orange];
    for (var r = 0; r < 2; r++) for (var c = 0; c < 6; c++) {
      if (r === 0 && c === 0) continue;       // 在木平台附近留空
      var ux = 130 + c * 12 + (r ? 4 : 0), uz = 276 + r * 14;
      K.lounger(g, ux - 1.6, uz, PI, r ? M.sand : M.skyBlue);
      K.lounger(g, ux + 1.6, uz, PI, r ? M.sand : M.skyBlue);
      K.umbrella(g, ux, uz - 0.4, umCols[(c + r * 2) % 6]);
    }
    // 指示牌
    sign(g, '租伞区 · 躺椅 →', 118, gy(118, 272) + 2.4, 272, -0.5, 5, 0.85, { tw: 512, th: 96, bg: '#2c7a8f', fg: '#ffffff', size: 46 });
    cyl(g, 0.08, 0.08, 2.4, 118, gy(118, 272), 272, M.steelDark, 6);

    // ---- 沙堡 ----
    var bx2 = 100, bz2 = 298, by2 = gy(bx2, bz2);
    cyl(g, 2.6, 3.4, 1.4, bx2, by2, bz2, M.sand, 12);
    cyl(g, 1.4, 1.7, 1.8, bx2, by2 + 1.4, bz2, M.sand, 10);
    [[-2.2, 0.6], [2.2, 0.8], [0.4, -2.0]].forEach(function (p) { cyl(g, 0.7, 0.85, 2.2, bx2 + p[0], by2, bz2 + p[1], M.sand, 8); cone(g, 0.85, 1.0, bx2 + p[0], by2 + 2.2, bz2 + p[1], M.sand, 8); });
    cone(g, 1.75, 1.5, bx2, by2 + 3.2, bz2, M.red, 10);
    cyl(g, 0.05, 0.05, 1.4, bx2, by2 + 4.7, bz2, M.woodDark, 5);
    box(g, 0.8, 0.5, 0.06, bx2 + 0.45, by2 + 5.5, bz2, M.yellow);
    K.collCircle(bx2, bz2, 3.4, by2 - 0.3, by2 + 3.5, 'kd_sandcastle');

    // ---- 沙滩车租赁区（平缓沙丘 + 矮灌木 + 标志桶绕圈，双人红/粉小车）----
    var qx = 250, qz = 255, qy = gy(qx, qz);
    // 围栏（四边留北口）
    K.fence(g, qx - 30, qz - 18, qx + 30, qz - 18, 0.9, M.wood, 3.0);
    K.fence(g, qx - 30, qz + 18, qx + 30, qz + 18, 0.9, M.wood, 3.0);
    K.fence(g, qx - 30, qz - 6, qx - 30, qz + 18, 0.9, M.wood, 3.0);
    K.fence(g, qx + 30, qz - 18, qx + 30, qz + 18, 0.9, M.wood, 3.0);
    // 绕圈路线（椭圆虚线土路）
    for (var a = 0; a < 26; a++) {
      var ang = a / 26 * TAU;
      box(g, 2.6, 0.06, 1.3, qx + Math.cos(ang) * 20, qy + 0.04, qz + Math.sin(ang) * 11.5, M.sand, -ang).receiveShadow = true;
    }
    // 标志桶（橙色锥桶）
    for (var t2 = 0; t2 < 10; t2++) {
      var a2 = t2 / 10 * TAU + 0.3;
      cone(g, 0.34, 0.8, qx + Math.cos(a2) * 26.5, qy, qz + Math.sin(a2) * 15, M.orange, 8);
      cone(g, 0.2, 0.3, qx + Math.cos(a2) * 26.5, qy + 0.42, qz + Math.sin(a2) * 15, M.white, 8);
    }
    // 两辆双人小车（红 / 粉）
    function kart(cx2, cz2, ry, col) {
      var t = new THREE.Group(); t.position.set(cx2, qy + 0.05, cz2); t.rotation.y = ry; g.add(t);
      box(t, 1.7, 0.5, 2.8, 0, 0.28, 0, col);
      box(t, 1.6, 0.22, 1.3, 0, 0.7, 0.35, M.dark);
      box(t, 1.6, 0.75, 0.16, 0, 0.75, 0.15, M.dark);                 // 靠背
      box(t, 0.14, 0.5, 0.14, 0, 0.75, -0.65, M.dark);
      mk(t, new THREE.TorusGeometry(0.26, 0.05, 6, 12), M.black, 0, 1.2, -0.75);
      box(t, 0.5, 0.55, 0.18, 0, 0.6, -1.3, M.white);
      [[-0.88, 0.95], [0.88, 0.95], [-0.88, -0.95], [0.88, -0.95]].forEach(function (p) {
        var w = mk(t, new THREE.CylinderGeometry(0.34, 0.34, 0.26, 12), M.black, p[0], 0.34, p[1]); w.rotation.z = PI / 2;
      });
      box(t, 0.06, 1.6, 0.06, 0.7, 0.7, 1.2, M.steel);
      box(t, 0.5, 0.34, 0.05, 0.9, 2.2, 1.2, col);
      return t;
    }
    kart(qx - 10, qz - 12, 0.5, M.red);
    kart(qx + 8, qz - 13, -0.4, M.pink);
    // 棚屋 + 招牌
    box(g, 8, 4, 5, qx - 22, qy, qz - 16, M.wood);
    box(g, 9.4, 0.4, 6.4, qx - 22, qy + 4.0, qz - 16, M.roofBlue);
    K.collBox(qx - 22, qz - 16, 8, 5, qy - 0.4, qy + 4.0, 'kd_shop');
    sign(g, '沙滩车租赁', qx - 22, qy + 4.95, qz - 12.8, 0, 7, 1.2, { tw: 512, th: 96, bg: '#b8452e', fg: '#fff4d6', size: 60 });
    sign(g, '双人沙滩车 · 绕圈 5 分钟', qx, qy + 2.6, qz - 19, 0, 12, 1.1, { tw: 768, th: 96, bg: '#184f68', fg: '#ffffff', size: 46 });
    cyl(g, 0.08, 0.08, 2.6, qx - 6, qy, qz - 19, M.steelDark, 6); cyl(g, 0.08, 0.08, 2.6, qx + 6, qy, qz - 19, M.steelDark, 6);
    // 岩石 + 矮灌木
    [[300, 250, 1.6], [312, 238, 2.0], [292, 230, 1.3], [318, 262, 1.8], [22, 246, 1.4], [30, 240, 1.1]].forEach(function (r, i) { K.rock(g, r[0], r[1], r[2], 700 + i); });
    [[232, 272, 1.1], [270, 274, 0.9], [206, 282, 1.0], [36, 258, 1.1], [48, 244, 0.9], [70, 240, 1.0], [296, 268, 1.2]].forEach(function (b, i) { K.bush(g, b[0], b[1], b[2], 720 + i); });

    // ---- 观光游轮码头栈桥 + 白色多层观光游轮 ----
    var pierX = 22, pz0 = 314, pz1 = 366, pdeck = 0.55;
    box(g, 5, 0.3, pz1 - pz0, pierX, pdeck - 0.3, (pz0 + pz1) / 2, M.plank);
    for (var z2 = pz0 + 4; z2 <= pz1; z2 += 8) {
      box(g, 0.45, 3.4, 0.45, pierX - 2.3, pdeck - 3.4, z2, M.woodDark); box(g, 0.45, 3.4, 0.45, pierX + 2.3, pdeck - 3.4, z2, M.woodDark);
      K.fence(g, pierX - 2.4, z2 - 4, pierX - 2.4, z2 + 4, 1.0, M.wood, 4);
      K.fence(g, pierX + 2.4, z2 - 4, pierX + 2.4, z2 + 4, 1.0, M.wood, 4);
    }
    K.collBox(pierX, (pz0 + pz1) / 2, 5, pz1 - pz0 + 1, pdeck - 1.2, pdeck, 'kd_pier');
    sign(g, '观光游轮码头', pierX, pdeck + 3.2, pz0 + 2.5, 0, 8, 1.0, { tw: 512, th: 96, bg: '#205a7a', fg: '#ffffff', size: 52 });
    cyl(g, 0.13, 0.13, 3.2, pierX - 3.2, pdeck, pz0 + 2.5, M.white, 8); cyl(g, 0.13, 0.13, 3.2, pierX + 3.2, pdeck, pz0 + 2.5, M.white, 8);
    // 游轮
    var sh = new THREE.Group(); sh.position.set(pierX + 9, K.SEA, pz1 + 16); g.add(sh);
    function sbox(w, h, d, x, y, z, mat, ry) { return box(sh, w, h, d, x, y, z, mat, ry); }
    sbox(13, 5.2, 46, 0, 0.1, 0, M.white);                               // 主船体
    sbox(13.4, 0.9, 46.6, 0, 0.6, 0, M.blue);
    sbox(13.4, 0.5, 46.6, 0, 5.0, 0, M.white);
    // 船艏（楔形）
    var bow = box(sh, 9.2, 5.2, 9.2, 0, 2.7, 27, M.white, PI / 4); bow.scale.set(1, 1, 0.7);
    sbox(11, 3.4, 30, 0, 5.5, -3, M.white);                              // 二层
    sbox(10, 2.6, 24, 0, 6.3, -4, M.glassDark);                          // 二层玻璃观景舱
    sbox(12, 0.5, 31, 0, 8.9, -3, M.white);
    sbox(9.4, 2.6, 18, 0, 9.4, -6, M.white);                             // 三层
    sbox(8.4, 1.8, 15, 0, 10.0, -6, M.glassDark);
    sbox(10.6, 0.4, 19.4, 0, 12.0, -6, M.white);
    // 顶层露天甲板栏杆 + 躺椅 + 遮阳
    sbox(10.2, 0.16, 18.6, 0, 12.42, -6, M.teak);
    for (var rx = -5; rx <= 5; rx += 2.5) { box(sh, 0.1, 1.0, 0.1, rx, 12.5, 2.9, M.white); box(sh, 0.1, 1.0, 0.1, rx, 12.5, -14.9, M.white); }
    box(sh, 10.2, 0.08, 0.1, 0, 13.4, 2.9, M.white); box(sh, 10.2, 0.08, 0.1, 0, 13.4, -14.9, M.white);
    box(sh, 0.1, 0.08, 18, -5.1, 13.4, -6, M.white); box(sh, 0.1, 0.08, 18, 5.1, 13.4, -6, M.white);
    for (var u = 0; u < 4; u++) { cone(sh, 1.6, 0.7, -2.4 + (u % 2) * 4.8, 13.6, -10 + Math.floor(u / 2) * 6, u % 2 ? M.yellow : M.teal, 10); box(sh, 0.08, 1.5, 0.08, -2.4 + (u % 2) * 4.8, 12.5, -10 + Math.floor(u / 2) * 6, M.white); }
    // 烟囱
    cyl(sh, 1.5, 1.8, 6, 0, 12.2, -10, M.white, 14);
    cyl(sh, 1.55, 1.55, 1.1, 0, 16.6, -10, M.red, 14);
    cyl(sh, 1.35, 1.5, 0.9, 0, 17.7, -10, M.black, 14);
    sign(sh, '康岛观光游轮', 0, 4.0, 23.5, 0, 10, 1.2, { tw: 512, th: 96, bg: '#17557a', fg: '#ffffff', size: 56 });
    K.parts.cruise = { x: pierX + 9, z: pz1 + 16 };

    // ---- 海滩棕榈带（沙滩后缘）----
    for (var i2 = 0; i2 < 16; i2++) {
      var px2 = -10 + i2 * 17.5;
      if (px2 > 46 && px2 < 74) continue;      // 给潜水小屋/冲洗区留口
      if (px2 > 74 && px2 < 100) continue;     // 木平台
      if (px2 > 100 && px2 < 122) continue;    // 便利店
      K.palm(g, px2, 238 + (i2 % 3) * 3, 1.0 + (i2 % 2) * 0.15, 800 + i2);
    }
    K.parts.diveHut = { x: dx, z: dzy };
    K.parts.beachKart = { x: qx, z: qz };
    K.parts.beachSign = { x: bx2, z: bz2 };
  }

  // ============================================================
  // F. 康岛大马戏团（游乐园） —— 静态部分
  // ============================================================
  function buildCircus(root) {
    var g = new THREE.Group(); g.name = 'kd_circus'; root.add(g);
    var PY = 0.3;   // 游乐园铺地
    // ---- 铺装广场（浅色碎石地）----
    var plaza = cyl(g, 148, 148, 0.22, 290, 0.2, 42, M.stoneWarm, 56);
    plaza.receiveShadow = true; plaza.scale.set(1, 1, 1);
    // 彩色地砖圈
    [M.pink, M.yellow, M.teal, M.blue].forEach(function (m, i) { K.torusY(g, 22 + i * 3, 0.22, 290, 0.44, 42, m, 40); });

    // ---- 正门拱门（(150,42)）----
    var ax = 150, az = 42;
    box(g, 2.6, 9.5, 2.8, ax, PY, az - 7, M.red); box(g, 2.6, 9.5, 2.8, ax, PY, az + 7, M.red);
    box(g, 3.0, 0.8, 3.2, ax, PY + 9.5, az - 7, M.gold); box(g, 3.0, 0.8, 3.2, ax, PY + 9.5, az + 7, M.gold);
    box(g, 1.4, 1.4, 17, ax, PY + 8.2, az, M.gold);
    // 拱顶弧形（用若干小段拼）
    for (var i = 0; i < 9; i++) {
      var t = (i / 8 - 0.5) * 2, xx = ax, zz = az + t * 7.5, yy = PY + 9.6 + Math.cos(t * 1.45) * 1.4;
      box(g, 1.6, 0.7, 1.5, xx, yy, zz, i % 2 ? M.yellow : M.red);
    }
    sign(g, '康岛大马戏团', ax - 1.2, PY + 12.4, az, -PI / 2, 15, 2.6, { tw: 1024, th: 160, bg: '#8e2438', fg: '#ffe9a8', size: 84, borderColor: '#f2c95a' });
    sign(g, 'KANGDAO CIRCUS', ax - 1.2, PY + 10.2, az, -PI / 2, 11, 1.2, { tw: 1024, th: 96, bg: '#f6e7c6', fg: '#8e2438', size: 62, border: false });
    K.collBox(ax, az - 7, 2.8, 3.0, PY - 0.3, PY + 10.5, 'kd_arch');
    K.collBox(ax, az + 7, 2.8, 3.0, PY - 0.3, PY + 10.5, 'kd_arch');
    // 门口彩旗串
    for (var b = 0; b < 12; b++) box(g, 0.3, 0.4, 0.5, ax + 1.4, PY + 7.4 - Math.sin(b / 11 * PI) * 1.0, az - 11 + b * 2, [M.pink, M.yellow, M.teal, M.blue][b % 4]);

    // ---- 售票 + 纪念品店（(165, 60 附近)）----
    var tx = 168, tz = 62, ty = gy(tx, tz);
    box(g, 11, 5.2, 8, tx, ty, tz, M.cream);
    box(g, 12.4, 0.5, 9.4, tx, ty + 5.2, tz, M.redDark);
    box(g, 6.4, 2.2, 0.3, tx, ty + 1.9, tz + 4.1, M.teal);
    box(g, 3.6, 1.6, 0.3, tx - 4.6, ty + 1.9, tz + 4.1, M.glassDark);
    sign(g, '康岛大马戏团 · 售票处', tx, ty + 6.2, tz + 4.3, 0, 12, 1.5, { tw: 768, th: 112, bg: '#1d4d6a', fg: '#ffe9a8', size: 56 });
    sign(g, '纪念品店', tx - 4.6, ty + 4.1, tz + 4.3, 0, 5, 0.8, { tw: 384, th: 88, bg: '#b8452e', fg: '#fff3d6', size: 46 });
    K.collBox(tx, tz, 11.2, 8.2, ty - 0.4, ty + 5.4, 'kd_shop');

    // ---- 马戏大帐篷（(330, 40) r 52 —— 4000+ 座的大型马戏场馆，挑高 36m）----
    var cx = 330, cz = 40, cy = gy(cx, cz), rT = 52, wallH = 14.0, roofH = 22.0, ring = 15;
    // 围护墙：30 段弧形墙板（留 4 个门洞——东/南/北为观众入口，西为正门），内外双面可见
    var segN = 30, segA = TAU / segN;
    var doorAt = [0, PI / 2, Math.PI, -PI / 2];
    function nearDoor(a) {
      for (var di = 0; di < doorAt.length; di++) {
        var dd = Math.abs(Math.atan2(Math.sin(a - doorAt[di]), Math.cos(a - doorAt[di])));
        if (dd < segA * 0.62) return true;
      }
      return false;
    }
    for (var wsi = 0; wsi < segN; wsi++) {
      var wa = (wsi + 0.5) * segA;
      if (nearDoor(wa)) continue;
      var wpan = box(g, 2 * rT * Math.sin(segA / 2) * 1.04, wallH, 0.9, cx + Math.cos(wa) * (rT - 0.45), cy, cz + Math.sin(wa) * (rT - 0.45), M.cream, -wa + PI / 2);
      wpan.castShadow = false;   // 室内不能因为外墙投影变成黑箱
    }
    // 门洞上方的过梁（门高 8.6m）
    doorAt.forEach(function (da2) {
      var lx4 = cx + Math.cos(da2) * (rT - 0.45), lz4 = cz + Math.sin(da2) * (rT - 0.45);
      box(g, 2 * rT * Math.sin(segA * 1.3), wallH - 8.6, 0.9, lx4, cy + 8.6, lz4, M.cream, -da2 + PI / 2);
    });
    // 红白条纹围墙（24 段）
    for (var s = 0; s < 24; s++) {
      var a1 = s / 24 * TAU, a2 = (s + 0.56) / 24 * TAU;
      for (var sub = 0; sub < 3; sub++) {
        var aa = a1 + (a2 - a1) * (sub + 0.5) / 3;
        if (nearDoor(aa)) continue;
        box(g, (TAU * rT / 24) * 0.72, wallH - 1.5, 0.74, cx + Math.cos(aa) * (rT + 0.05), cy + 0.7, cz + Math.sin(aa) * (rT + 0.05), M.red, -aa + PI / 2);
      }
    }
    // 石砌基座 + 蓝金腰线 + 二层观景环廊（一圈奶白挑台 + 金栏杆）
    K.torusY(g, rT + 0.15, 0.55, cx, cy + 0.5, cz, M.stoneWarm, 64);
    K.torusY(g, rT + 0.9, 0.34, cx, cy + wallH - 1.0, cz, M.gold, 64);
    K.torusY(g, rT + 2.1, 1.05, cx, cy + wallH - 2.6, cz, M.cream, 64);
    for (var rp = 0; rp < 52; rp++) { var pa = rp / 52 * TAU; box(g, 0.26, 1.15, 0.26, cx + Math.cos(pa) * (rT + 2.85), cy + wallH - 1.95, cz + Math.sin(pa) * (rT + 2.85), M.gold, -pa + PI / 2); }
    K.torusY(g, rT + 2.9, 0.12, cx, cy + wallH - 1.35, cz, M.gold, 64);
    // 帐篷顶（红色大锥 + 奶白波浪檐 + 18 条金骨肋）；双面材质，站在棚里仰头能看到红色帆布顶
    var tentRoofMat = new THREE.MeshStandardMaterial({ color: 0xc0342f, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide });
    var tentCreamMat = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide });
    // 红白相间的 24 片帆布顶（真马戏棚的样子），双面可见，站在棚里仰头也是红白条纹
    for (var pn = 0; pn < 24; pn++) {
      var th0 = pn / 24 * TAU;
      var secGeo = new THREE.ConeGeometry(rT + 2.0, roofH, 2, 1, true, th0, TAU / 24);
      var sec = new THREE.Mesh(secGeo, pn % 2 ? tentCreamMat : tentRoofMat);
      sec.position.set(cx, cy + wallH + roofH / 2, cz);
      sec.castShadow = false; sec.receiveShadow = false;
      g.add(sec);
    }
    for (var rib = 0; rib < 56; rib++) {
      var ra = rib / 56 * TAU;
      box(g, (TAU * rT / 56) * 0.8, 0.7, 2.0, cx + Math.cos(ra) * (rT + 1.9), cy + wallH - 0.35, cz + Math.sin(ra) * (rT + 1.9), M.cream, -ra + PI / 2);
    }
    var topY = cy + wallH + roofH;
    cyl(g, 0.34, 0.9, 6.2, cx, topY - 0.4, cz, M.gold, 12);
    mk(g, new THREE.SphereGeometry(1.15, 12, 10), M.gold, cx, topY + 5.9, cz);
    // 顶灯（夜间帐篷顶一圈暖光，远看就是游乐园地标）
    for (var tl = 0; tl < 24; tl++) {
      var ta = tl / 24 * TAU;
      mk(g, new THREE.SphereGeometry(0.34, 6, 5), M.neonWarm, cx + Math.cos(ta) * (rT - 3), cy + wallH - 0.6, cz + Math.sin(ta) * (rT - 3));
    }

    // ---- 内部：中央马戏圆场 + 三面阶梯看台（约 4200 座）+ 环廊 ----
    // 三面看台：沿 x 展开（北 / 南）与沿 z 展开（东），每排 44m / 40m，18 排
    (function () {
      var rows = 18, rowD = 1.12, rowH = 0.46;
      function bank(alongX, near, w, dirSign) {
        for (var i = 0; i < rows; i++) {
          var h = rowH * (i + 1), off = near + dirSign * (i + 0.5) * rowD;
          var sx0, sx1, sz0, sz1;
          if (alongX) { sx0 = cx - w / 2; sx1 = cx + w / 2; sz0 = cz + off - rowD / 2; sz1 = cz + off + rowD / 2; }
          else { sz0 = cz - w / 2; sz1 = cz + w / 2; sx0 = cx + off - rowD / 2; sx1 = cx + off + rowD / 2; }
          box(g, sx1 - sx0, h, sz1 - sz0, (sx0 + sx1) / 2, cy, (sz0 + sz1) / 2, M.stone);
          // 红色座椅长条 + 靠背
          var sy = cy + h;
          if (alongX) {
            box(g, w - 1.2, 0.13, 0.62, cx, sy, cz + off - dirSign * (rowD / 2 - 0.36), M.red);
            box(g, w - 1.2, 0.42, 0.12, cx, sy, cz + off + dirSign * (rowD / 2 - 0.42), M.redDark);
          } else {
            box(g, 0.62, 0.13, w - 1.2, cx + off - dirSign * (rowD / 2 - 0.36), sy, cz, M.red);
            box(g, 0.12, 0.42, w - 1.2, cx + off + dirSign * (rowD / 2 - 0.42), sy, cz, M.redDark);
          }
          XF.world.addPad(sx0 + K.x, sx1 + K.x, sz0 + K.z, sz1 + K.z, sy, 'kd_circus_seat');
        }
      }
      bank(true, -20, 44, -1);     // 北看台，朝南
      bank(true, 20, 44, 1);       // 南看台，朝北
      bank(false, 20, 40, 1);      // 东看台，朝西
      // 看台两侧的安全通道栏杆
      [[-22.6, -1], [22.6, 1]].forEach(function (o) {
        box(g, 0.14, 1.0, 19, cx + o[0], cy + 8.6, cz, M.gold);
      });
    })();
    // 中央圆场（沙地 + 金色围栏 + 演员入口）
    cyl(g, ring, ring, 0.16, cx, cy + 0.01, cz, M.sand, 56);
    K.torusY(g, ring + 0.35, 0.24, cx, cy + 0.34, cz, M.gold, 48);
    for (var rf = 0; rf < 48; rf++) {
      var ra2 = rf / 48 * TAU;
      if (ra2 > PI - 0.36 && ra2 < PI + 0.36) continue;   // 西侧留演员入口
      box(g, 0.56, 0.95, 0.16, cx + Math.cos(ra2) * (ring + 0.4), cy + 0.12, cz + Math.sin(ra2) * (ring + 0.4), M.gold, -ra2 + PI / 2);
    }
    // 空中表演桁架（高空秋千 / 吊环）+ 灯光架
    [0.35, -0.35].forEach(function (fz2, fi) {
      box(g, 30, 0.3, 0.3, cx, cy + wallH + 4.5, cz + fz2 * 20, M.steel);
      for (var rp2 = 0; rp2 < 2; rp2++) {
        var rx3 = cx + (rp2 ? 9 : -9) * (fi ? -1 : 1);
        box(g, 0.1, 4.2, 0.1, rx3, cy + wallH + 0.4, cz + fz2 * 20, M.steelDark);
        box(g, 1.6, 0.1, 0.1, rx3, cy + wallH + 0.4, cz + fz2 * 20, M.gold);
      }
    });
    for (var lz2 = -1; lz2 <= 1; lz2 += 2) {
      for (var lx3 = -1; lx3 <= 1; lx3 += 2) {
        cyl(g, 0.12, 0.12, 7.6, cx + lx3 * (ring + 2.2), cy, cz + lz2 * (ring + 2.2), M.steelDark, 8);
        mk(g, new THREE.SphereGeometry(0.42, 8, 6), M.neonWarm, cx + lx3 * (ring + 2.2), cy + 7.7, cz + lz2 * (ring + 2.2));
      }
    }
    // 中央大吊灯（自发光球 + 金环）——棚内亮堂堂，从外面也能看到帐篷顶的红光
    K.torusY(g, 4.2, 0.26, cx, cy + wallH + 5.2, cz, M.gold, 28);
    for (var cl = 0; cl < 12; cl++) {
      var cla = cl / 12 * TAU;
      mk(g, new THREE.SphereGeometry(0.34, 8, 6), M.neonWarm, cx + Math.cos(cla) * 4.2, cy + wallH + 4.8, cz + Math.sin(cla) * 4.2);
    }
    cyl(g, 0.12, 0.12, 5.4, cx, cy + wallH + 5.5, cz, M.steelDark, 6);
    // 观众入口门洞（东 / 南 / 北；西侧为正门门廊）
    [0, PI / 2, -PI / 2].forEach(function (da) {
      var dx2 = cx + Math.cos(da) * (rT - 0.15), dz2 = cz + Math.sin(da) * (rT - 0.15);
      box(g, 7.4, 8.6, 0.6, dx2, cy, dz2, M.black, -da + PI / 2);
      box(g, 8.8, 0.75, 1.0, dx2, cy + 8.6, dz2, M.gold, -da + PI / 2);
      // 门内红毯
      box(g, 6.6, 0.06, 6.0, cx + Math.cos(da) * (rT - 4.2), cy + 0.02, cz + Math.sin(da) * (rT - 4.2), M.redDark, -da + PI / 2);
      // 门楣「入口 / ENTRANCE」
      sign(g, '入 口', dx2 - Math.cos(da) * 0.4, cy + 9.6, dz2 - Math.sin(da) * 0.4, -da + PI / 2, 5.2, 1.2, { tw: 512, th: 128, bg: '#7d1f30', fg: '#ffe9a8', size: 64, borderColor: '#f2c95a' });
    });

    // 西侧正门门廊：加高加宽 + 山花拱 + 旗杆 + 红毯
    box(g, 0.06, 0.06, 0.06, cx, cy, cz, M.cream);

    // 入口门廊（朝西）：加高加宽 + 山花拱 + 旗杆 + 红毯
    box(g, 5.6, 8.2, 16, cx - rT - 2.2, cy, cz, M.cream);
    // 门廊正面红白竖条（马戏棚的入口语言：一眼看出是马戏团）
    for (var pst = 0; pst < 8; pst++) {
      box(g, 0.22, 8.2, 1.25, cx - rT - 5.02, cy, cz - 7.35 + pst * 2.1, M.red);
    }
    box(g, 6.2, 0.7, 17.2, cx - rT - 2.2, cy + 8.2, cz, M.gold);
    cone(g, 4.2, 4.4, cx - rT - 2.2, cy + 8.9, cz, M.red, 4).rotation.y = PI / 4;
    // 门廊地面红毯 + 门洞金边
    box(g, 6.4, 0.06, 8.0, cx - rT - 2.6, cy + 0.02, cz, M.redDark);
    box(g, 0.5, 8.6, 0.7, cx - rT + 0.35, cy, cz - 3.6, M.gold);
    box(g, 0.5, 8.6, 0.7, cx - rT + 0.35, cy, cz + 3.6, M.gold);
    for (var pf = 0; pf < 4; pf++) {
      var pz2 = cz - 7.2 + pf * 4.8;
      box(g, 0.16, 3.4, 0.16, cx - rT - 5.6, cy + 9.2, pz2, M.gold);
      box(g, 0.12, 1.1, 1.6, cx - rT - 5.6, cy + 10.5, pz2 + 0.85, [M.pink, M.yellow, M.teal, M.blue][pf % 4]);
    }
    sign(g, '康岛大马戏团', cx - rT - 5.7, cy + 7.0, cz, -PI / 2, 17, 2.6, { tw: 1024, th: 144, bg: '#8e2438', fg: '#ffe9a8', size: 84, borderColor: '#f2c95a' });
    sign(g, '大马戏棚 · 4200 座 · 每日三场', cx - rT - 5.65, cy + 4.2, cz, -PI / 2, 14, 1.3, { tw: 1024, th: 96, bg: '#f6e7c6', fg: '#8e2438', size: 46 });
    // 门廊只挡两侧墙体，中间留给玩家通行（以前整块挡住，根本进不去）
    K.collBox(cx - rT - 2.2, cz - 6.4, 5.4, 2.4, cy - 1, cy + 9.2, 'kd_porch');
    K.collBox(cx - rT - 2.2, cz + 6.4, 5.4, 2.4, cy - 1, cy + 9.2, 'kd_porch');
    // 帐篷外墙：分段环形碰撞（4 个门洞处断开）
    for (var cs = 0; cs < segN; cs++) {
      var ca = (cs + 0.5) * segA;
      if (nearDoor(ca)) continue;
      K.collCircle(cx + Math.cos(ca) * (rT - 0.5), cz + Math.sin(ca) * (rT - 0.5), 2 * rT * Math.sin(segA / 2) * 0.56, cy - 0.8, cy + wallH, 'kd_tent');
    }
    K.parts.tent = { x: cx, z: cz, r: rT };

    // 考据：小方趣生活2 第58章 马戏帐篷外侧演出海报：小狗钻圈 / 鹦鹉骑车 / 白马 / 摩托飞笼剪影
    function poster(lx, lz, ry, title, draw) {
      var cv = document.createElement('canvas'); cv.width = 256; cv.height = 320;
      var p = cv.getContext('2d');
      p.fillStyle = '#f6e7c6'; p.fillRect(0, 0, 256, 320);
      p.strokeStyle = '#8e2438'; p.lineWidth = 5; p.fillStyle = '#8e2438';
      draw(p);
      p.fillStyle = '#8e2438'; p.fillRect(0, 262, 256, 58);
      p.fillStyle = '#ffe9a8'; p.font = 'bold 28px sans-serif'; p.textAlign = 'center'; p.fillText(title, 128, 299);
      var tex = U.tex(cv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
      var m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      m.position.set(lx, gy(lx, lz) + 2.2, lz); m.rotation.y = ry; m.userData.noMerge = true; g.add(m);
    }
    poster(cx - rT - 2.6, cz - 7, -PI / 2, '小狗钻圈', function (p) {
      p.beginPath(); p.arc(128, 150, 68, 0, TAU); p.stroke();
      p.beginPath(); p.ellipse(128, 176, 34, 19, 0, 0, TAU); p.fill();
      p.beginPath(); p.arc(128, 150, 17, 0, TAU); p.fill();
      p.beginPath(); p.moveTo(118, 138); p.lineTo(112, 124); p.lineTo(124, 132); p.fill();
      p.beginPath(); p.moveTo(138, 138); p.lineTo(144, 124); p.lineTo(132, 132); p.fill();
    });
    poster(cx - rT - 2.6, cz + 7, -PI / 2, '鹦鹉骑车', function (p) {
      p.beginPath(); p.arc(128, 204, 28, 0, TAU); p.stroke();
      p.beginPath(); p.ellipse(128, 148, 21, 27, 0, 0, TAU); p.fill();
      p.beginPath(); p.moveTo(146, 142); p.lineTo(162, 150); p.lineTo(146, 156); p.fill();
      p.beginPath(); p.ellipse(128, 116, 10, 14, 0, 0, TAU); p.fill();
    });
    poster(cx - 12, cz + rT + 0.4, 0, '白马', function (p) {
      p.fillRect(92, 150, 72, 34);
      p.fillRect(150, 112, 20, 42);
      p.fillRect(160, 102, 28, 20);
      p.fillRect(100, 184, 12, 30); p.fillRect(146, 184, 12, 30);
    });
    poster(cx + 12, cz + rT + 0.4, 0, '摩托飞笼', function (p) {
      p.beginPath(); p.ellipse(128, 150, 68, 78, 0, 0, TAU); p.stroke();
      p.beginPath(); p.arc(104, 196, 16, 0, TAU); p.stroke();
      p.beginPath(); p.arc(152, 196, 16, 0, TAU); p.stroke();
      p.beginPath(); p.moveTo(104, 196); p.lineTo(128, 160); p.lineTo(152, 196); p.stroke();
      p.beginPath(); p.arc(128, 146, 14, 0, TAU); p.fill();
    });
    // 动物雕塑小件（拱门两侧，低面数）
    function animal(x, z, ry, col, kind) {
      var t = new THREE.Group(); t.position.set(x, gy(x, z), z); t.rotation.y = ry; g.add(t);
      if (kind === 'horse') {
        box(t, 1.5, 0.85, 0.6, 0, 0.5, 0, col);
        box(t, 0.4, 1.0, 0.4, 0.7, 1.1, 0, col);
        box(t, 0.55, 0.4, 0.35, 0.95, 1.55, 0, col);
        [[-0.6, -0.2], [-0.6, 0.2], [0.5, -0.2], [0.5, 0.2]].forEach(function (o) { box(t, 0.18, 0.7, 0.18, o[0], 0, o[1], col); });
      } else if (kind === 'dog') {
        box(t, 1.0, 0.55, 0.5, 0, 0.35, 0, col);
        sph(t, 0.3, 0.7, 0.75, 0, col, 8, 6);
        cone(t, 0.12, 0.3, 0.55, 0.9, 0.85, 0, col, 6);
      } else {
        box(t, 1.6, 1.0, 0.9, 0, 0.55, 0, col);
        sph(t, 0.42, 0.95, 0.95, 0, col, 8, 6);
        cyl(t, 0.12, 0.16, 0.7, 1.1, 0.5, 0, col, 8);
      }
    }
    animal(157, 56, 0.4, M.stone, 'elephant');
    animal(179, 56, -0.5, M.sand, 'horse');
    animal(157, 68, 1.2, M.stoneWarm, 'dog');

    // ---- 跳楼机（(185, 95)，总高 21m）----
    var jx = 185, jz = 95, jy = gy(jx, jz);
    box(g, 3.2, 2.2, 3.2, jx, jy, jz, M.stone);
    box(g, 1.5, 19, 1.5, jx, jy + 2.2, jz, M.steel);
    for (var h = 0; h < 9; h++) box(g, 2.0, 0.22, 2.0, jx, jy + 3.2 + h * 2.0, jz, M.steelDark);
    box(g, 3.0, 1.2, 3.0, jx, jy + 21.2, jz, M.red);
    mk(g, new THREE.SphereGeometry(0.45, 8, 6), M.neonWarm, jx, jy + 22.8, jz);
    sign(g, '冲天塔', jx, jy + 2.7, jz + 2.4, 0, 4, 0.9, { tw: 384, th: 96, bg: '#33414f', fg: '#ffd98a', size: 52 });
    K.collBox(jx, jz, 3.4, 3.4, jy - 0.4, jy + 22, 'kd_tower');

    // ---- 古堡探秘（(388, 74)）----
    var gx = 388, gz = 74, gyv = gy(gx, gz);
    box(g, 14, 8.5, 10, gx, gyv, gz, M.stoneDark);
    for (var cr = 0; cr < 6; cr++) { box(g, 1.5, 0.9, 1.2, gx - 5.8 + cr * 2.3, gyv + 8.5, gz + 4.6, M.stoneDark); }
    [[-6.6, 2.2, 14.5], [6.6, 2.2, 16]].forEach(function (t, k) {
      cyl(g, t[1], t[1] + 0.25, t[2], gx + t[0], gyv, gz + 3.6, M.stoneDark, 14);
      cone(g, t[1] + 0.5, 3.6, gx + t[0], gyv + t[2], gz + 3.6, M.purple, 14);
      box(g, 0.7, 1.2, 0.2, gx + t[0], gyv + t[2] - 3.2, gz + 3.6 + t[1], M.black);
    });
    box(g, 4.6, 5.2, 0.5, gx, gyv, gz + 5.1, M.black);                 // 大门洞
    box(g, 5.4, 0.7, 0.8, gx, gyv + 5.2, gz + 5.2, M.stone);
    sign(g, '古堡探秘', gx, gyv + 6.6, gz + 5.35, 0, 7, 1.3, { tw: 512, th: 96, bg: '#3a2f52', fg: '#f0d9a0', size: 60 });
    K.collBox(gx, gz, 15, 10.5, gyv - 0.4, gyv + 9, 'kd_castle');

    // ---- 碰碰车棚（(190, 140)）----
    var bx = 192, bz = 143, by = gy(bx, bz);
    box(g, 24, 0.2, 16, bx, by, bz, M.pathSlate).receiveShadow = true;
    K.pavedBox(bx, bz, 24, 16);
    [[-11, -7], [11, -7], [-11, 7], [11, 7], [0, -7], [0, 7]].forEach(function (p) { cyl(g, 0.28, 0.28, 4.6, bx + p[0], by, bz + p[1], M.red, 10); });
    box(g, 26, 0.6, 18, bx, by + 4.6, bz, M.teal);
    box(g, 26.6, 0.35, 18.6, bx, by + 5.2, bz, M.white);
    sign(g, '碰碰车', bx, by + 6.2, bz + 7.6, 0, 8, 1.5, { tw: 512, th: 96, bg: '#17706a', fg: '#ffe9a8', size: 62 });
    var carCols = [M.red, M.yellow, M.blue, M.pink, M.purple, M.orange];
    for (var cc = 0; cc < 6; cc++) {
      var kx = bx - 8 + (cc % 3) * 8, kz = bz - 3 + Math.floor(cc / 3) * 6, ry = cc * 0.7;
      box(g, 2.3, 0.7, 2.9, kx, by + 0.2, kz, carCols[cc], ry);
      box(g, 2.0, 0.5, 1.0, kx, by + 0.9, kz - 0.2, M.dark, ry);
      mk(g, new THREE.TorusGeometry(0.3, 0.06, 6, 12), M.black, kx, by + 1.4, kz + 0.5).rotation.x = PI / 2 - 0.4;
    }
    K.collBox(bx, bz, 24, 16, by - 0.3, by + 5, 'kd_bumper');

    // ---- 海盗船餐厅（(232, 177)）----
    var rx2 = 232, rz2 = 177, ry2 = gy(rx2, rz2);
    box(g, 20, 6.2, 13, rx2, ry2, rz2, M.wood);
    box(g, 21.6, 0.6, 14.6, rx2, ry2 + 6.2, rz2, M.woodDark);
    // 屋顶上的船体装饰
    box(g, 16, 2.2, 4.6, rx2, ry2 + 6.8, rz2, M.woodDark);
    box(g, 16.4, 0.4, 5.0, rx2, ry2 + 9.0, rz2, M.gold);
    cyl(g, 0.22, 0.3, 5.4, rx2 + 2, ry2 + 7.0, rz2, M.woodDark, 8);
    box(g, 3.6, 2.4, 0.14, rx2 + 3.7, ry2 + 10.6, rz2, M.white);
    sign(g, '海盗船餐厅', rx2, ry2 + 7.0, rz2 + 6.7, 0, 12, 1.7, { tw: 768, th: 112, bg: '#4a2c1a', fg: '#ffe3a6', size: 66 });
    [-6, 0, 6].forEach(function (dx2) { box(g, 3.4, 2.8, 0.3, rx2 + dx2, ry2 + 1.2, rz2 + 6.6, M.glassWarm); });
    K.collBox(rx2, rz2, 20.4, 13.2, ry2 - 0.4, ry2 + 6.6, 'kd_restaurant');

    // ---- 气球摊 / 爆米花车 / 长椅 / 灯 ----
    function popcorn(x, z, col) {
      var y = gy(x, z), t = new THREE.Group(); t.position.set(x, y, z); g.add(t);
      box(t, 2.4, 1.5, 1.5, 0, 0.55, 0, M.white); box(t, 2.6, 0.16, 1.7, 0, 1.45, 0, col);
      box(t, 2.0, 0.3, 1.2, 0, 2.05, 0, M.red); box(t, 2.0, 0.3, 1.2, 0, 2.55, 0, M.white); box(t, 2.0, 0.3, 1.2, 0, 3.05, 0, M.red);
      [-0.9, 0.9].forEach(function (dx2) { var w = mk(t, new THREE.CylinderGeometry(0.4, 0.4, 0.14, 10), M.black, dx2, 0.4, 0.8); w.rotation.x = PI / 2; });
      return t;
    }
    popcorn(160, 30, M.red); popcorn(275, 100, M.yellow);
    K.collBox(160, 30, 2.6, 1.7, gy(160, 30) - 0.3, gy(160, 30) + 1.6, 'kd_cart');
    K.collBox(275, 100, 2.6, 1.7, gy(275, 100) - 0.3, gy(275, 100) + 1.6, 'kd_cart');
    // 气球束
    [[170, 48, M.pink], [212, 110, M.yellow], [262, 70, M.teal], [305, 60, M.pink], [340, 96, M.blue]].forEach(function (b, i) {
      var y = gy(b[0], b[1]);
      cyl(g, 0.04, 0.04, 2.2, b[0], y, b[1], M.white, 5);
      for (var k = 0; k < 5; k++) sph(g, 0.34, b[0] + Math.cos(k * 1.26 + i) * 0.42, y + 2.5 + (k % 2) * 0.45, b[1] + Math.sin(k * 1.26 + i) * 0.42, k % 2 ? b[2] : M.white, 8, 6);
    });
    // 长椅
    function bench(x, z, ry) {
      var y = gy(x, z), t = new THREE.Group(); t.position.set(x, y, z); t.rotation.y = ry; g.add(t);
      box(t, 2.4, 0.14, 0.7, 0, 0.5, 0, M.teak); box(t, 2.4, 0.6, 0.12, 0, 0.62, -0.34, M.teak);
      box(t, 0.14, 0.5, 0.6, -1.0, 0, 0, M.steelDark); box(t, 0.14, 0.5, 0.6, 1.0, 0, 0, M.steelDark);
    }
    bench(196, 34, 0.3); bench(252, 44, 1.2); bench(310, 98, -0.6); bench(226, 62, 2.2); bench(168, 76, -1.0);
    for (var l = 0; l < 10; l++) {
      var la = l / 10 * TAU, lx = 290 + Math.cos(la) * 46, lz = 42 + Math.sin(la) * 46;
      if (lx < 160 && Math.abs(lz - 42) < 14) continue;
      K.lamp(g, lx, lz, 3.6, M.neonWarm);
    }
    // 彩色围栏（外环）
    for (var f2 = 0; f2 < 20; f2++) {
      var fa = f2 / 20 * TAU;
      var fx = 290 + Math.cos(fa) * 140, fz = 42 + Math.sin(fa) * 140;
      if (fx < 150 && Math.abs(fz - 42) < 16) continue;   // 正门留口
      box(g, 1.8, 0.9, 0.25, fx, gy(fx, fz), fz, f2 % 4 === 0 ? M.red : (f2 % 4 === 2 ? M.white : M.teal), -fa + PI / 2);
    }
    K.parts.parkCenter = { x: 290, z: 42, y: PY };
  }

  // ============================================================
  // G. 主岛缆车站（(46, -22)）
  // ============================================================
  function buildMainStation(root) {
    var g = new THREE.Group(); g.name = 'kd_station'; root.add(g);
    var sx = 46, sz = -22, y = gy(sx, sz);
    box(g, 22, 0.5, 16, sx, y, sz, M.stone);
    // 淡蓝色低层站房：拱形玻璃顶棚 + 白柱
    box(g, 18, 5.6, 12, sx, y + 0.5, sz - 1, M.white);
    box(g, 12, 3.2, 0.3, sx, y + 1.4, sz + 5.05, M.glassDark);
    box(g, 19, 0.5, 13, sx, y + 6.1, sz - 1, M.roofBlue);
    [[-9, 6.8], [9, 6.8], [-9, -8.2], [9, -8.2], [0, 6.8]].forEach(function (p) { cyl(g, 0.26, 0.3, 4.2, sx + p[0], y + 0.5, sz + p[1], M.white, 10); });
    // 波浪形蓝玻璃雨棚（一排斜板）
    for (var i = 0; i < 5; i++) {
      var b = box(g, 25, 0.22, 4.4, sx, y + 6.9 + (i % 2) * 0.5, sz + 7.6, M.glass);
      b.rotation.x = 0.28 + (i % 2) * 0.1;
    }
    sign(g, '环岛观光线 · 康岛主岛站', sx, y + 7.8, sz + 5.5, 0, 19, 1.9, { tw: 1024, th: 112, bg: '#175377', fg: '#eaf7ff', size: 56 });
    // 站台栏杆 + 索道桅杆
    box(g, 1.1, 12, 1.1, sx - 13, y + 0.5, sz - 9, M.steel);
    box(g, 5, 0.5, 0.5, sx - 13, y + 12.5, sz - 9, M.steel);
    K.parts.mainStation = { x: sx, z: sz, y: y, mastX: sx - 13, mastY: y + 13, mastZ: sz - 9 };
    K.collBox(sx, sz - 1, 18.4, 12.4, y - 0.4, y + 6.2, 'kd_station');
    K.collBox(sx, sz + 4.6, 2.4, 2.4, y - 0.4, y + 6.5, 'kd_station');
    // 电瓶接驳车停靠牌 / 长椅
    sign(g, 'P 电瓶车道', sx + 12, y + 2.5, sz + 8, 0, 4.6, 0.8, { tw: 384, th: 80, bg: '#3f7d4c', fg: '#ffffff', size: 46 });
    cyl(g, 0.07, 0.07, 2.5, sx + 12, y, sz + 8, M.steelDark, 6);
    K.palm(g, sx - 12, sz + 9, 1.0, 901); K.palm(g, sx + 14, sz + 11, 1.05, 902);
  }

  // ============================================================
  // H. 白色步道 + 球路灯
  // ============================================================
  function buildPaths(root) {
    var g = new THREE.Group(); g.name = 'kd_paths'; root.add(g);
    var W = 2.6, paths = [
      [[-8, -90], [8, -70], [18, -46], [12, -22], [4, -6], [-4, 6]],                      // 酒店前 → 泳池东侧 → 花园南口
      [[-26, 34], [-22, 72], [-6, 122], [18, 170], [44, 214], [68, 248], [82, 260]],     // 花园南口 → 金沙海滩站
      [[56, -10], [80, 0], [104, 14], [128, 28], [148, 40]],                             // 缆车站 → 马戏团正门
      [[-80, 2], [-102, 32], [-128, 72], [-150, 122], [-156, 190], [-152, 250], [-150, 284]], // 花园西侧 → 私家码头
      [[40, -32], [30, -56], [18, -80]],                                                  // 缆车站北 → 酒店东翼
      [[-100, -159], [-86, -159]],                                                        // 后街西口
      [[-40, -150], [-40, -146]],                                                         // 酒店后门 → 后街
      [[-72, -159], [-70, -159]]
    ];
    paths.forEach(function (pts) { K.ribbon(g, pts, W + 0.9, M.stone, 0.05, { segs: 40 }); K.ribbon(g, pts, W, M.pathWhite, 0.085, { segs: 40 }); });
    // 记录步道采样点，供植被避让
    K._pathPts = [];
    paths.forEach(function (pts) {
      var cv0 = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); }));
      var n0 = Math.max(3, Math.round(cv0.getLength() / 5));
      for (var i0 = 0; i0 <= n0; i0++) { var q0 = cv0.getPoint(i0 / n0); K._pathPts.push([q0.x, q0.z]); }
    });
    // 马戏团内环路
    var ring = [[150, 42], [190, 52], [240, 52], [285, 68], [312, 92], [306, 122], [268, 142], [225, 132], [190, 108], [165, 78], [152, 55]];
    K.ribbon(g, ring, 4.4, M.stone, 0.05, { segs: 60 }); K.ribbon(g, ring, 3.4, M.pathWhite, 0.085, { segs: 60 });
    // 步道边球路灯（沿几条主路等距放）
    var lampPaths = [paths[0], paths[1], paths[2], paths[3]];
    lampPaths.forEach(function (pts, pi) {
      var cv = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); }));
      var len = cv.getLength(), n = Math.max(2, Math.round(len / 26));
      for (var i = 0; i <= n; i++) {
        var t = i / n, p = cv.getPoint(t), tg = cv.getTangent(t);
        var nx = -tg.z, nz = tg.x, l = Math.hypot(nx, nz) || 1, side = (i % 2 ? 1 : -1);
        var lx = p.x + nx / l * (W / 2 + 1.3) * side, lz = p.z + nz / l * (W / 2 + 1.3) * side;
        if (!K.onLand(lx, lz, 0.93)) continue;
        K.lamp(g, lx, lz, 3.0, M.lamp);
      }
    });
  }

  // ============================================================
  // I. 植被（避让建筑/道路）
  // ============================================================
  function buildGreens(root) {
    var g = new THREE.Group(); g.name = 'kd_greens'; root.add(g);
    var pool = K.parts.poolBlock, hb = K.parts.hotelBlock;
    var blk = [
      { x: pool.x, z: pool.z, r: pool.r },
      { x: 290, z: 42, r: 120 },       // 马戏团（铺装+设施区）
      { x: 175, z: 262, r: 96 },       // 海滩服务区
      { x: 46, z: -22, r: 26 },
      { x: -150, z: 300, r: 44 },
      { x: 60, z: 150, r: 14 }, { x: 40, z: 100, r: 10 }, { x: 110, z: 190, r: 12 },
      { x: 14, z: -38, r: 14 }, { x: -12, z: -70, r: 12 }
    ];
    function blocked(x, z) {
      if (hb && x > hb.x0 - 3 && x < hb.x1 + 3 && z > hb.z0 - 3 && z < hb.z1 + 3) return true;
      if (z > -178 && z < -144 && x > -92 && x < 14) return true;         // 后街
      for (var i = 0; i < blk.length; i++) { var b = blk[i]; if (Math.hypot(x - b.x, z - b.z) < b.r) return true; }
      // 步道近似避让：距关键折线点太近
      if (K._pathPts) for (var pp = 0; pp < K._pathPts.length; pp++) if (Math.hypot(x - K._pathPts[pp][0], z - K._pathPts[pp][1]) < 5.4) return true;
      var avoid = [[-40, -80, 12], [-40, -125, 12]];
      for (var k = 0; k < avoid.length; k++) if (Math.hypot(x - avoid[k][0], z - avoid[k][1]) < avoid[k][2]) return true;
      return false;
    }
    var r = U.rng(20261220);
    // 阔叶树（草坪随机）
    var placed = [];
    function okSpot(x, z, dmin) {
      for (var i = 0; i < placed.length; i++) if (Math.hypot(x - placed[i][0], z - placed[i][1]) < dmin) return false;
      return true;
    }
    for (var i = 0; i < 900 && placed.length < 105; i++) {
      var x = -420 + r() * 840, z = -300 + r() * 560;
      var isl = K.islAt(x, z); if (!isl || isl.id !== 'main') continue;
      var rn = K.normR(isl, x, z); if (rn > 0.84) continue;
      if (blocked(x, z)) continue;
      if (!okSpot(x, z, 10.5)) continue;
      var h = K.gy(x, z);
      if (h < 0.25) continue;
      placed.push([x, z]);
      K.tree(g, x, z, 1.0 + r() * 0.5, 1000 + i);
    }
    // 灌木
    for (var j = 0; j < 560; j++) {
      var bx = -400 + r() * 800, bz = -280 + r() * 540;
      var isl2 = K.islAt(bx, bz); if (!isl2 || isl2.id !== 'main') continue;
      if (K.normR(isl2, bx, bz) > 0.86) continue;
      if (blocked(bx, bz)) continue;
      if (j % 3 === 0) K.bush(g, bx, bz, 0.8 + r() * 0.6, 2000 + j);
      else if (j % 3 === 1) K.flowerPatch(g, bx, bz, 5, 2.4, 2100 + j, r() > 0.5 ? M.yellow : M.white);
      else if (j % 7 === 2) K.palm(g, bx, bz, 0.85 + r() * 0.3, 2200 + j);
    }
    // 酒店后坡的树
    [[-120, -180], [-100, -196], [-60, -205], [-20, -200], [24, -180], [36, -160], [-128, -150], [30, -136]].forEach(function (p, k) { K.tree(g, p[0], p[1], 1.2 + (k % 3) * 0.15, 3000 + k); });
  }

  // ============================================================
  // G. 康岛度假专线 · 码头（《小方趣生活2》第 65 章 退房返程登船）
  //    金沙海滩东段：岸上候船亭 + 检票口 + 木栈桥 + 停靠的「海风号」双甲板渡船
  //    局部坐标 (210, 295..358) → 世界坐标 (-8390, 2895..2958)
  // ============================================================
  function buildFerryDock(root) {
    var g = new THREE.Group(); g.name = 'kd_ferry_dock'; root.add(g);
    var px = 210, qz = 295, pz0 = 299.5, pz1 = 358, D = 0.24, PD = 0.42;
    // 1) 岸上候船平台（暖色石板，和沙滩平缓衔接）
    box(g, 15, D + 0.4, 9, px, -0.4, qz, M.stoneWarm);
    K.collBox(px, qz, 15, 9, -0.6, D, 'kd_ferry_quay');
    [px - 5.2, px + 5.2].forEach(function (ex) { box(g, 4.4, 0.26, 0.42, ex, D, qz + 4.35, M.stone); });
    // 2) 木栈桥（引桥 + 桥面 + 桥桩 + 两侧栏杆，尽头留登船口）
    box(g, 4.4, 0.22, pz1 - pz0, px, PD - 0.22, (pz0 + pz1) / 2, M.plank);
    K.collBox(px, (pz0 + pz1) / 2, 4.4, pz1 - pz0, -1.6, PD, 'kd_ferry_pier');
    for (var pz = 302; pz <= 356; pz += 9) {
      box(g, 0.26, 2.8, 0.26, px - 2.35, -2.4, pz, M.woodDark);
      box(g, 0.26, 2.8, 0.26, px + 2.35, -2.4, pz, M.woodDark);
      box(g, 4.9, 0.16, 0.22, px, PD - 0.12, pz, M.woodDark);
    }
    for (var sx = -1; sx <= 1; sx += 2) {
      var rx = px + sx * 2.12, rl = pz1 - 3.2 - pz0 - 1.2, rm = (pz0 + 1.5 + pz1 - 2.5) / 2;
      for (var rz = pz0 + 1.5; rz <= pz1 - 2.5; rz += 3.2) box(g, 0.12, 1.0, 0.12, rx, PD, rz, M.woodDark);
      box(g, 0.1, 0.1, rl, rx, PD + 0.92, rm, M.wood);
      box(g, 0.08, 0.08, rl, rx, PD + 0.48, rm, M.wood);
      // 栏杆当墙：挡住玩家从栈桥两侧掉进海里
      K.collBox(rx, rm, 0.16, rl, PD, PD + 1.1, 'kd_ferry_rail');
    }
    K.collBox(px, pz1 - 0.2, 4.4, 0.2, PD, PD + 1.1, 'kd_ferry_rail');
    // 3) 候船亭：四柱 + 蓝白顶 + 屋顶牌匾（朝北，从沙滩方向过来正对）
    [[-6.2, -3.4], [6.2, -3.4], [-6.2, 3.4], [6.2, 3.4]].forEach(function (p) {
      cyl(g, 0.16, 0.18, 3.35, px + p[0], D, qz + p[1], M.white, 10);
    });
    box(g, 13.6, 0.24, 8.2, px, D + 3.35, qz, M.blue);
    box(g, 14.2, 0.16, 8.8, px, D + 3.59, qz, M.cream);
    box(g, 12.8, 1.25, 0.28, px, D + 3.72, qz - 4.45, M.white);
    K.sign(g, '康岛度假专线 · 码头', px, D + 4.35, qz - 4.62, Math.PI, 11.2, 1.0, { tw: 1024, th: 112, bg: '#0f5a86', fg: '#ffffff', size: 62, borderColor: '#ffd36b' });
    K.sign(g, '返程 · 海风号 → 方岛渔人码头', px, D + 2.95, qz - 4.26, Math.PI, 8.6, 0.66, { tw: 768, th: 96, bg: '#ffd36b', fg: '#0f3f5e', size: 44, borderColor: '#0f5a86' });
    // 检票口（两根闸机柱 + 顶牌）
    [[-2.45, 0], [2.45, 0]].forEach(function (p) {
      box(g, 0.42, 1.02, 1.5, px + p[0], D, pz0 - 0.75, M.white);
      box(g, 0.3, 0.08, 0.3, px + p[0], D + 1.06, pz0 - 0.75, M.yellow);
    });
    box(g, 0.08, 1.55, 0.08, px - 1.6, D, pz0 - 1.5, M.steelDark); box(g, 0.08, 1.55, 0.08, px + 1.6, D, pz0 - 1.5, M.steelDark);
    K.sign(g, '检票口 · 凭票登船', px, D + 1.62, pz0 - 1.5, Math.PI, 3.2, 0.5, { tw: 512, th: 80, bg: '#0f5a86', fg: '#ffffff', size: 40 });
    // 候船亭左侧：售票/检票小亭
    var bx0 = px - 5.2, bz0 = qz - 0.6;
    box(g, 2.6, 2.5, 2.0, bx0, D, bz0, M.white);
    box(g, 2.8, 0.14, 2.2, bx0, D + 2.5, bz0, M.blue);
    box(g, 1.6, 0.85, 0.12, bx0, D + 1.05, bz0 + 1.02, M.glassDark);
    box(g, 2.0, 0.1, 0.3, bx0, D + 0.95, bz0 + 1.15, M.wood);
    K.sign(g, '候船 · 售票', bx0, D + 2.24, bz0 - 1.03, Math.PI, 2.2, 0.42, { tw: 512, th: 80, bg: '#0f5a86', fg: '#ffffff', size: 40 });
    K.collBox(bx0, bz0, 2.8, 2.2, -0.4, D + 2.6, 'kd_ferry_booth');
    // 候船长椅 ×2 + 时刻立牌
    [[-4.9, qz + 2.7], [4.9, qz + 2.7]].forEach(function (p) {
      box(g, 2.2, 0.1, 0.55, px + p[0], D + 0.42, p[1], M.wood);
      box(g, 2.2, 0.5, 0.1, px + p[0], D + 0.5, p[1] - 0.3, M.wood);
      box(g, 0.1, 0.42, 0.45, px + p[0] - 0.9, D, p[1], M.steelDark);
      box(g, 0.1, 0.42, 0.45, px + p[0] + 0.9, D, p[1], M.steelDark);
    });
    cyl(g, 0.06, 0.07, 2.1, px + 2.4, D, qz + 3.5, M.steelDark, 8);
    K.sign(g, '海风号 · 开往方岛渔人码头', px + 2.4, D + 2.15, qz + 3.56, Math.PI, 1.9, 0.55, { tw: 512, th: 96, bg: '#f4f8fb', fg: '#12557e', size: 34 });
    // 4) 停靠在栈桥东侧的「海风号」双甲板渡船
    var bg = new THREE.Group(); bg.position.set(px + 6.9, 0, 338); g.add(bg);
    box(bg, 6.6, 1.55, 23, 0, -0.95, 0, M.white);              // 船体
    box(bg, 6.72, 0.36, 23.2, 0, -0.35, 0, M.blue);           // 蓝色腰线
    box(bg, 6.3, 0.16, 22.6, 0, 0.6, 0, M.plank);             // 主甲板
    box(bg, 3.0, 1.4, 3.0, 0, -0.7, 11.9, M.white);           // 船艏
    box(bg, 5.2, 2.3, 13.6, 0, 0.76, -1.2, M.white);          // 一层舱
    box(bg, 5.32, 0.78, 12.0, 0, 1.62, -1.2, M.glassDark);    // 一层舷窗
    box(bg, 5.5, 0.14, 11.2, 0, 3.06, -2.2, M.plank);         // 二层甲板
    box(bg, 4.2, 1.95, 7.2, 0, 3.2, -2.6, M.white);           // 二层舱
    box(bg, 4.32, 0.6, 5.8, 0, 3.92, -2.6, M.glassDark);      // 二层舷窗
    box(bg, 4.8, 0.16, 8.2, 0, 5.15, -2.6, M.blue);           // 顶棚
    cyl(bg, 0.45, 0.55, 1.7, 0, 5.31, -4.9, M.red, 10);       // 烟囱
    cyl(bg, 0.47, 0.47, 0.3, 0, 6.95, -4.9, M.white, 10);
    for (var bz = -10; bz <= 10; bz += 2.5) {
      box(bg, 0.08, 0.85, 0.08, -3.0, 0.76, bz, M.white);
      box(bg, 0.08, 0.85, 0.08, 3.0, 0.76, bz, M.white);
    }
    box(bg, 0.1, 0.1, 21.5, -3.0, 1.56, 0, M.white); box(bg, 0.1, 0.1, 21.5, 3.0, 1.56, 0, M.white);
    [5.5, -5.5].forEach(function (bz2) {
      var tr = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 6, 14), M.orange);
      tr.position.set(-3.42, 1.15, bz2); tr.rotation.y = Math.PI / 2; tr.castShadow = true; bg.add(tr);
    });
    K.sign(bg, '海风号', -3.44, 2.35, 2.5, -Math.PI / 2, 3.4, 0.8, { tw: 512, th: 112, bg: '#0f5a86', fg: '#ffffff', size: 62, borderColor: '#ffd36b' });
    box(bg, 0.08, 1.7, 0.08, 0, 6.1, -10.2, M.steelDark);
    box(bg, 0.05, 0.7, 1.1, 0, 7.1, -10.75, M.red);
    // 5) 系船柱 + 海面浮标
    [[px - 2.5, pz1 - 1], [px + 2.5, pz1 - 1]].forEach(function (p) { cyl(g, 0.16, 0.2, 0.7, p[0], PD, p[1], M.dark, 10); });
    for (var fy = 0; fy < 4; fy++) sph(g, 0.32, px - 4.4 + (fy % 2) * 8.8, K.SEA + 0.16, pz1 - 4 + fy * 6.5, fy % 2 ? M.orange : M.yellow, 8, 6);
    // 6) 码头引路石灯 ×2
    [px - 7.2, px + 7.2].forEach(function (lx) { K.lamp(g, lx, qz - 4.0, 3.1, M.lampWarm); });
  }

  // ============================================================
  K.buildMain = function (root) {
    var gm = new THREE.Group(); gm.name = 'kd_main_all'; root.add(gm);
    try { buildHotel(gm); } catch (e) { console.error('[KD] hotel', e); }
    try { buildPoolGarden(gm); } catch (e) { console.error('[KD] pool', e); }
    try { buildBackStreet(gm); } catch (e) { console.error('[KD] backstreet', e); }
    try { buildHotelDock(gm); } catch (e) { console.error('[KD] hdock', e); }
    try { buildGoldenBeach(gm); } catch (e) { console.error('[KD] beach', e); }
    try { buildFerryDock(gm); } catch (e) { console.error('[KD] ferry', e); }
    try { buildCircus(gm); } catch (e) { console.error('[KD] circus', e); }
    try { buildMainStation(gm); } catch (e) { console.error('[KD] station', e); }
    try { buildPaths(gm); } catch (e) { console.error('[KD] paths', e); }
    try { buildGreens(gm); } catch (e) { console.error('[KD] greens', e); }
  };
})();