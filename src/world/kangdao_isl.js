/* kangdao_isl.js —— 康岛其余 9 座岛的建筑（R24）
 * 中转枢纽（海上平台城市）/ 莲叶岛（缆车换乘站）/ 温泉岛 / 极光穹顶（室内滑雪场外观）/
 * 绿冠火山岛（观测站·博物馆·步道·观景台·温泉区·源头）/ 绿坪 / 风味岛（码头·步行街·摊档·观景平台）/
 * 欢乐岛（滑滑梯岛）/ 探险岛（树屋·高空索道）。
 * 所有坐标为本岛局部坐标（相对岛心）换算到 K 局部坐标；高度一律自动贴合地形（K.gy）。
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

  // 每岛上下文：把岛内局部坐标换成 K 局部坐标的小工具
  function ctx(root, id) {
    var g = new THREE.Group(); g.name = 'kd_' + id + '_b'; root.add(g);
    var I = K.isl[id], cx = I.cx, cz = I.cz;
    return {
      g: g, I: I, cx: cx, cz: cz,
      gy: function (lx, lz) { return K.gy(cx + lx, cz + lz); },
      bx: function (w, h, d, lx, y, lz, mat, ry) { return box(g, w, h, d, cx + lx, y, cz + lz, mat, ry); },
      cy: function (rt, rb, h, lx, y, lz, mat, seg) { return cyl(g, rt, rb, h, cx + lx, y, cz + lz, mat, seg); },
      cn: function (r, h, lx, y, lz, mat, seg) { return cone(g, r, h, cx + lx, y, cz + lz, mat, seg); },
      sp: function (r, lx, y, lz, mat, ws, hs) { return sph(g, r, cx + lx, y, cz + lz, mat, ws, hs); },
      dodec: function (r, lx, y, lz, mat, ry) { return dodec(g, r, cx + lx, y, cz + lz, mat, ry); },
      sg: function (text, lx, y, lz, ry, w, h, o) { return sign(g, text, cx + lx, y, cz + lz, ry, w, h, o); },
      coll: function (lx, lz, w, d, y0, y1, tag) { K.collBox(cx + lx, cz + lz, w, d, y0, y1, tag); },
      collC: function (lx, lz, r, y0, y1, tag) { K.collCircle(cx + lx, cz + lz, r, y0, y1, tag); },
      palm: function (lx, lz, s, seed) { return K.palm(g, cx + lx, cz + lz, s, seed); },
      tree: function (lx, lz, s, seed) { return K.tree(g, cx + lx, cz + lz, s, seed); },
      pine: function (lx, lz, s, seed) { return K.pine(g, cx + lx, cz + lz, s, seed); },
      bush: function (lx, lz, s, seed) { return K.bush(g, cx + lx, cz + lz, s, seed); },
      rock: function (lx, lz, s, seed) { return K.rock(g, cx + lx, cz + lz, s, seed); },
      lamp: function (lx, lz, h, mat) { return K.lamp(g, cx + lx, cz + lz, h, mat); },
      ribbon: function (pts, w, mat, yOff, opts) {
        return K.ribbon(g, pts.map(function (p) { return [cx + p[0], cz + p[1]]; }), w, mat, yOff, opts);
      },
      steam: function (lx, y, lz, n, spread, scale) {
        for (var i = 0; i < n; i++) {
          var wx = cx + lx + ((i % 2) ? spread : -spread) * (0.4 + (i % 3) * 0.25), wz = cz + lz + (((i * 7) % 5) - 2) * spread * 0.22;
          var sm = mk(g, new THREE.SphereGeometry((scale || 1) * (0.8 + (i % 4) * 0.14), 8, 6), M.steam, wx, y + i * 0.5, wz);
          sm.castShadow = false; sm.receiveShadow = false; sm.userData.noMerge = true;
          K.animated.push({ m: sm, kind: 'steam', t: i * 0.37, y0: y, x: wx, z: wz });
        }
      },
      // 台阶式平台（垫高不悬空）
      pad: function (w, d, lx, lz, h, mat) {
        var y = K.gy(cx + lx, cz + lz);
        var m = box(g, w, h + 2.4, d, cx + lx, y - 2.4, cz + lz, mat || M.stoneWarm);
        m.receiveShadow = true; return y - 2.4 + h + 2.4;
      }
    };
  }
  // 木栈道步道（板 + 桩 + 扶栏），pts 为岛内局部坐标
  function boardwalk(c, pts, width, opt) {
    opt = opt || {};
    var curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(c.cx + p[0], 0, c.cz + p[1]); }));
    var len = curve.getLength(), n = Math.max(8, Math.round(len / 2.4));
    var mat = opt.mat || M.plank, rail = opt.rail !== false;
    for (var i = 0; i < n; i++) {
      var t0 = i / n, t1 = (i + 1) / n, p0 = curve.getPoint(t0), p1 = curve.getPoint(t1);
      var mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2;
      var y = Math.max(K.gy(mx, mz), opt.deckY !== undefined ? opt.deckY : -9);
      var dx = p1.x - p0.x, dz = p1.z - p0.z;
      var seg = box(c.g, width, 0.16, Math.hypot(dx, dz) + 0.12, mx, y + 0.12, mz, mat, Math.atan2(dx, dz));
      seg.receiveShadow = true;
      if (rail && i % 2 === 0) {
        var nx = -dz, nz = dx, l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        [-1, 1].forEach(function (s) {
          var px = mx + nx * s * (width / 2 - 0.1), pz = mz + nz * s * (width / 2 - 0.1);
          var py = Math.max(K.gy(px, pz), opt.deckY !== undefined ? opt.deckY : -9);
          box(c.g, 0.16, 1.15, 0.16, px, py + 0.1, pz, opt.postMat || M.woodDark);
        });
      }
    }
    if (rail) {
      // 扶手（每段用一根长条拼在 1.25m 高处）
      for (var j = 0; j < n; j++) {
        var a = curve.getPoint(j / n), b = curve.getPoint((j + 1) / n);
        var mx2 = (a.x + b.x) / 2, mz2 = (a.z + b.z) / 2;
        var y2 = Math.max(K.gy(mx2, mz2), opt.deckY !== undefined ? opt.deckY : -9);
        var dx2 = b.x - a.x, dz2 = b.z - a.z, L = Math.hypot(dx2, dz2);
        var nx2 = -dz2 / L, nz2 = dx2 / L;
        [-1, 1].forEach(function (s) {
          box(c.g, 0.1, 0.1, L + 0.1, mx2 + nx2 * s * (width / 2 - 0.1), y2 + 1.22, mz2 + nz2 * s * (width / 2 - 0.1), opt.postMat || M.woodDark, Math.atan2(dx2, dz2));
        });
      }
    }
    return curve;
  }

  // ============================================================
  // 1. 中转枢纽（海上平台城市：到达大厅 / 顶层缆车站 / 穹顶 / 玻璃连廊 / 房车停车场）
  // ============================================================
  function buildHub(root) {
    var c = ctx(root, 'hub');
    var g = c.g, hx = c.cx, hz = c.cz, DY = 1.8;
    function B(w, h, d, lx, y, lz, mat, ry) { return box(g, w, h, d, hx + lx, y, hz + lz, mat, ry); }
    // ---- 巨型平台基座（海堤 + 甲板）----
    B(302, 3.6, 222, 0, DY - 3.6, 0, M.stone);
    B(298, 0.14, 218, 0, DY - 0.06, 0, M.pathSlate).receiveShadow = true;
    // 甲板分块白线 + 绿化花池
    for (var i = -3; i <= 3; i++) B(0.5, 0.05, 210, i * 42, DY + 0.1, 0, M.stone);
    [[-120, -88, 26, 8], [-120, 92, 26, 8], [118, -90, 22, 6], [40, 96, 30, 7]].forEach(function (p) {
      box(g, p[2], 0.8, p[3], hx + p[0], DY, hz + p[1], M.stone);
      box(g, p[2] - 1, 0.4, p[3] - 1, hx + p[0], DY + 0.75, hz + p[1], M.leaf2);
      for (var k = 0; k < 4; k++) K.palm(g, hx + p[0] - p[2] / 2 + 3 + k * (p[2] - 6) / 3, hz + p[1], 0.8, 900 + k + p[0]);
    });
    // 平台四周护栏
    for (var e = 0; e < 4; e++) { }
    K.fence(g, hx - 149, hz + 108, hx + 149, hz + 108, 1.1, M.white, 10);
    K.fence(g, hx - 149, hz - 108, hx - 40, hz - 108, 1.1, M.white, 10);
    K.fence(g, hx + 40, hz - 108, hx + 149, hz - 108, 1.1, M.white, 10);
    K.fence(g, hx - 149, hz - 108, hx - 149, hz + 108, 1.1, M.white, 10);
    K.fence(g, hx + 149, hz - 108, hx + 149, hz + 108, 1.1, M.white, 10);

    // ---- 到达大厅（南侧 z+58）：海底隧道「信天翁航道」出口 ----
    var ax = 0, az = 62;
    B(56, 7.5, 26, ax, DY, az, M.white);
    B(60, 0.6, 30, ax, DY + 7.5, az, M.roofBlue);
    B(30, 5.2, 0.4, ax, DY + 0.4, az + 13.1, M.glassDark);
    [0, 1, 2, 3].forEach(function (k) { B(29, 0.22, 0.55, ax, DY + 1.2 + k * 1.25, az + 13.2, M.white); });
    c.sg('康岛站 · 到达大厅', 0, DY + 6.55, az + 15.2, 0, 26, 2.6, { tw: 1024, th: 128, bg: '#14496b', fg: '#eaf7ff', size: 84 });
    c.sg('真空管道列车 · 1 站台（信天翁号 → 方岛）', 0, DY + 4.2, az + 13.4, 0, 22, 1.4, { tw: 1024, th: 96, bg: '#1c6a8e', fg: '#ffffff', size: 50 });
    c.coll(ax, az, 56, 26, DY - 0.5, DY + 7.6, 'kd_hub');
    // 南墙大圆拱已由高架站台玻璃山墙取代（见 kangdao_play.js buildKangVacStation）

    // ---- 顶层缆车站塔楼（北侧 z-40）：莲叶岛 / 环岛观光线 ----
    var cx2 = 0, cz2 = -42, H = 19;
    B(30, H, 22, cx2, DY, cz2, M.white);
    B(32, 0.7, 24, cx2, DY + H, cz2, M.roofBlue);
    B(22, 5.5, 0.4, cx2, DY + 2.5, cz2 + 11.1, M.glassDark);
    c.sg('中转枢纽缆车站 · 往莲叶岛', 0, DY + 11.2, cz2 + 11.5, 0, 24, 2.2, { tw: 1024, th: 128, bg: '#164e72', fg: '#ffffff', size: 60 });
    c.sg('顶层 · 缆车站', 0, DY + H + 1.6, cz2 + 12.2, 0, 14, 1.6, { tw: 512, th: 96, bg: '#f4efe2', fg: '#1a4e6a', size: 56 });
    // 塔顶雷达 + 桅杆
    box(g, 0.8, 9, 0.8, hx + cx2 - 12, DY + H + 0.7, hz + cz2 - 8, M.steel);
    box(g, 8, 0.5, 0.5, hx + cx2 - 12, DY + H + 8.8, hz + cz2 - 8, M.steel);
    K.parts.hubMast = { x: hx + cx2 - 12, y: DY + H + 9.2, z: hz + cz2 - 8 };
    c.coll(cx2, cz2, 30, 22, DY - 0.5, DY + H, 'kd_hub');

    // ---- 圆顶大厅 × 2 + 中高层塔楼 × 3（全部 ≤25m）----
    function domeHall(lx, lz, r, h) {
      cyl(g, r, r, h * 0.5, hx + lx, DY, hz + lz, M.iceBlue, 26);
      dome(g, r, h * 0.62, r, hx + lx, DY + h * 0.5, hz + lz, M.membrane, 26);
      K.torusY(g, r + 0.1, 0.25, hx + lx, DY + h * 0.5, hz + lz, M.neonCyan, 28).userData.noMerge = true;
      c.collC(lx, lz, r, DY - 0.5, DY + h, 'kd_hub');
    }
    domeHall(-82, 30, 17, 11);
    c.sg('海洋科普馆', -82, DY + 4.2, 48.4, 0, 10, 1.5, { tw: 512, th: 96, bg: '#1d5f82', fg: '#ffffff', size: 56 });
    domeHall(78, 16, 15, 10);
    c.sg('枢纽免税店', 78, DY + 4.2, 31.6, 0, 10, 1.5, { tw: 512, th: 96, bg: '#1d5f82', fg: '#ffffff', size: 56 });
    function tower(lx, lz, w, d, h, mat, name, nameBg) {
      box(g, w, h, d, hx + lx, DY, hz + lz, mat);
      box(g, w + 1.2, 0.6, d + 1.2, hx + lx, DY + h, hz + lz, M.white);
      box(g, w - 2.4, h * 0.55, 0.3, hx + lx, DY + h * 0.22, hz + lz + d / 2 + 0.1, M.glassDark);
      for (var i2 = 1; i2 <= 3; i2++) box(g, w - 1.2, 0.3, 0.4, hx + lx, DY + i2 * (h / 4.2), hz + lz + d / 2 + 0.14, M.white);
      if (name) sign(g, name, hx + lx, DY + h + 1.5, hz + lz + d / 2 + 0.3, 0, w + 2, 1.5, { tw: 512, th: 96, bg: nameBg || '#1a5170', fg: '#ffffff', size: 54 });
      c.coll(lx, lz, w, d, DY - 0.5, DY + h, 'kd_hub');
    }
    tower(118, -30, 14, 12, 22, M.white, '枢纽酒店', '#154a6a');
    tower(-124, -44, 12, 12, 17, M.cream, '枢纽酒店 2 号楼', '#154a6a');
    tower(26, -88, 16, 10, 13, M.white, '游客服务中心', '#1a6a7a');
    // 空中玻璃连廊（把塔楼/穹顶/缆车站连起来，纯装饰，y≈9）
    function corridor(x1, z1, x2, z2, y) {
      var dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
      var m = box(g, 3.2, 3.0, len, hx + (x1 + x2) / 2, DY + y, hz + (z1 + z2) / 2, M.glass, ry);
      m.userData.noMerge = true;
      box(g, 3.4, 0.3, len + 0.4, hx + (x1 + x2) / 2, DY + y + 3.0, hz + (z1 + z2) / 2, M.white, ry);
      box(g, 3.4, 0.3, len + 0.4, hx + (x1 + x2) / 2, DY + y - 0.3, hz + (z1 + z2) / 2, M.white, ry);
    }
    corridor(0, -31, 0, -20, 8.5);          // 缆车站 → 中心广场（短廊）
    corridor(26, -88, 0, -52, 8.0);
    corridor(78, 16, 30, -30, 9.0);
    corridor(-82, 30, -36, 4, 8.5);
    // 中心景观：立柱水幕 + 指北牌
    cyl(g, 5.5, 6, 1.2, hx, DY, hz + 2, M.stone, 24);
    cyl(g, 4.6, 4.6, 0.25, hx, DY + 1.1, hz + 2, M.water, 24);
    cyl(g, 0.5, 0.7, 7.5, hx, DY + 1.1, hz + 2, M.white, 12);
    sph(g, 1.1, hx, DY + 9.0, hz + 2, M.water, 12, 8);
    c.collC(0, 2, 6.2, DY - 0.5, DY + 1.4, 'kd_hub');

    // ---- 房车停车场（西侧 x-112..-40，z-72..-2）----
    for (var rv = 0; rv < 2; rv++) for (var k2 = 0; k2 < 3; k2++) {
      var rx = -112 + k2 * 26, rz = -66 + rv * 30;
      B(1.4, 0.08, 20, rx - 9, DY + 0.02, rz, M.white); B(1.4, 0.08, 20, rx + 9, DY + 0.02, rz, M.white);
      if ((rv + k2) % 2 === 0) {
        // 房车（圆角白车身 + 彩条）
        box(g, 5.6, 3.4, 11, hx + rx, DY + 0.5, hz + rz, M.white);
        box(g, 5.8, 0.55, 11.2, hx + rx, DY + 2.2, hz + rz, [M.teal, M.orange, M.skyBlue][k2 % 3]);
        box(g, 4.4, 1.0, 0.3, hx + rx, DY + 2.4, hz + rz - 5.6, M.glassDark);
        box(g, 0.3, 1.0, 7, hx + rx + 2.85, DY + 2.3, hz + rz, M.glassDark);
        box(g, 0.3, 1.0, 7, hx + rx - 2.85, DY + 2.3, hz + rz, M.glassDark);
        [[-2.8, -3.4, 0.42], [-2.8, 3.6, 0.42], [-2.8, 0.2, 0.42]].forEach(function (p) { var w = mk(g, new THREE.CylinderGeometry(p[2], p[2], 0.4, 10), M.black, hx + rx - 2.8, DY + p[2], hz + rz + p[1]); w.rotation.z = PI / 2; });
        c.coll(rx, rz, 5.8, 11.2, DY - 0.3, DY + 3.8, 'kd_rv');
      }
    }
    c.sg('房车停车场 · RV CAMP', -84, DY + 3.4, -78, 0, 24, 2.0, { tw: 1024, th: 112, bg: '#2c5c3d', fg: '#ffffff', size: 64 });
    cyl(g, 0.14, 0.14, 3.4, -96, DY, -78, M.steel, 8); cyl(g, 0.14, 0.14, 3.4, -72, DY, -78, M.steel, 8);

    // ---- 路灯 / 长椅 ----
    [[-40, 78], [40, 78], [-40, -78], [40, -78], [-104, 78], [104, 78], [-104, -78], [104, -78], [60, 62], [-60, 62]].forEach(function (p) {
      K.lamp(g, hx + p[0], hz + p[1], 4.2, M.lamp);
    });
    // 考据：小方趣生活2 第52章 中转枢纽到达大厅：导向长椅与指路牌
    [[-22, 76], [22, 76], [-22, 30], [22, 30]].forEach(function (p) {
      var t = new THREE.Group(); t.position.set(hx + p[0], DY, hz + p[1]); g.add(t);
      box(t, 2.6, 0.16, 0.8, 0, 0.5, 0, M.teak);
      box(t, 2.6, 0.6, 0.12, 0, 0.62, -0.36, M.teak);
      box(t, 0.14, 0.5, 0.7, -1.1, 0, 0, M.steelDark); box(t, 0.14, 0.5, 0.7, 1.1, 0, 0, M.steelDark);
    });
    c.sg('到达大厅 → 缆车站台 · 停车区 · 科普馆', 0, DY + 2.6, 52, 0, 22, 1.4, { tw: 1024, th: 112, bg: '#14496b', fg: '#eaf7ff', size: 52 });
    // 高杆探照灯（港湾感）
    [[-140, -100], [140, 100], [140, -100], [-140, 100]].forEach(function (p) {
      cyl(g, 0.3, 0.42, 13, hx + p[0], DY, hz + p[1], M.steel, 8);
      box(g, 3.2, 0.6, 1.2, hx + p[0], DY + 13, hz + p[1], M.neonWarm).userData.noMerge = true;
    });
    K.parts.hub = { x: hx, z: hz };
  }

// ============================================================
  // 2. 莲叶岛 · 莲叶国际换乘港（西兰公国式海上大平台 + 悉尼歌剧院式贝壳屋顶的机场型换乘站）
  // ============================================================
  function buildLotus(root) {
    var c = ctx(root, 'lotus');
    var g = c.g;
    var py = c.gy(0, 0) + 0.34;            // 甲板底高
    var PW = 164, PD = 126;                 // 海上平台尺寸（远超小岛，整座站漂在海上）
    var dy = py + 0.16;                     // 甲板可行走面高度
    // 整块甲板登记为可行走平台（先登记，后摆件用 c.gy 才会贴到甲板面）
    K.walkDecks.push({ x0: c.cx - PW / 2 + 1.2, x1: c.cx + PW / 2 - 1.2, z0: c.cz - PD / 2 + 1.2, z1: c.cz + PD / 2 - 1.2, y: dy });

    // ---- 巨型海上平台基座（厚混凝土裙边 + 防撞钢梁 + 沉箱桩腿）----
    c.bx(PW + 6, 4.2, PD + 6, 0, py - 4.7, 0, M.stoneDark);
    c.bx(PW + 8, 0.7, PD + 8, 0, py - 1.05, 0, M.steelDark);
    c.bx(PW, 0.5, PD, 0, py - 0.5, 0, M.stone);
    c.bx(PW - 2, 0.16, PD - 2, 0, py, 0, M.pathSlate);
    // 甲板外缘警示带
    c.bx(PW - 6, 0.24, 1.1, 0, py + 0.03, PD / 2 - 2.6, M.yellow);
    c.bx(PW - 6, 0.24, 1.1, 0, py + 0.03, -PD / 2 + 2.6, M.yellow);
    // 深水沉箱桩腿 × 12（从海面下托起整座平台）
    for (var i = 0; i < 12; i++) {
      var lx = -PW / 2 + 8 + (i % 6) * (PW - 16) / 5, lz = (i < 6 ? 1 : -1) * (PD / 2 - 8);
      cyl(g, 3.0, 3.5, 18, c.cx + lx, py - 18, c.cz + lz, M.stoneDark, 14);
      cyl(g, 3.35, 3.35, 0.8, c.cx + lx, py - 5.6, c.cz + lz, M.steel, 14);
      cyl(g, 3.35, 3.35, 0.8, c.cx + lx, py - 12, c.cz + lz, M.steelDark, 14);
    }
    // 平台四周围栏（南侧留 20m 登岛闸口）
    function rail(x1, z1, x2, z2) {
      var dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / 4.5)), ry = Math.atan2(dx, dz);
      box(g, 0.14, 1.15, 0.14, c.cx + x1, py, c.cz + z1, M.white);
      box(g, 0.1, 0.1, len, c.cx + (x1 + x2) / 2, py + 1.05, c.cz + (z1 + z2) / 2, M.white, ry);
      box(g, 0.08, 0.08, len, c.cx + (x1 + x2) / 2, py + 0.62, c.cz + (z1 + z2) / 2, M.white, ry);
      for (var k = 1; k < n; k++) box(g, 0.14, 1.15, 0.14, c.cx + x1 + dx * k / n, py, c.cz + z1 + dz * k / n, M.white);
    }
    var RX = PW / 2 - 1.2, RZ = PD / 2 - 1.2;
    rail(-RX, RZ, -10, RZ); rail(10, RZ, RX, RZ);
    rail(-RX, -RZ, RX, -RZ); rail(-RX, -RZ, -RX, RZ); rail(RX, -RZ, RX, RZ);

    // ===== 换乘航站楼（机场式：白钢柱网 + 玻璃幕墙 + 大跨度平屋顶 + 高耸檐口招牌）=====
    var HW = 118, HD = 47, HZ0 = -12.5, HH = 13.2;   // 厅体 x∈[-59,59]，z∈[-36,+10.5]，高 13.2m
    c.bx(HW - 2, 0.08, HD, 0, py + 0.16, HZ0, M.pathWhite);            // 大厅地面（浅色石材，铺在甲板面层之上）
    for (var fl = -2; fl <= 2; fl++) c.bx(0.5, 0.04, HD - 8, fl * 22, py + 0.24, HZ0, M.stone); // 地面分格线
    // 大厅顶部条形暖光灯带（提亮室内）
    [-28, -16, -4, 4].forEach(function (lz) { var lb = c.bx(96, 0.1, 0.9, 0, py + HH - 0.1, lz, M.lamp); lb.castShadow = false; lb.userData.noMerge = true; });
    // 屋顶大平板 + 挑檐 + 天空蓝包边
    c.bx(HW + 8, 0.9, HD + 6, 0, py + HH, HZ0, M.white);
    c.bx(HW + 10, 0.35, HD + 8, 0, py + HH + 0.9, HZ0, M.skyBlue);
    c.bx(HW + 4, 0.45, HD + 2, 0, py + HH - 0.4, HZ0, M.steel);
    // 正面高檐口（立招牌）
    c.bx(HW + 12, 3.8, 0.65, 0, py + HH + 0.5, 10.2, M.white);
    c.bx(HW + 12.4, 0.28, 0.75, 0, py + HH + 4.3, 10.2, M.skyBlue);
    // 白钢柱网（正面/背面留 20m 中门，中间不立柱）
    var colsEdge = [-54, -42, -30, -18, 18, 30, 42, 54];
    colsEdge.forEach(function (x) {
      c.cy(0.45, 0.55, HH, x, py, 10.5, M.white, 10);
      c.cy(0.45, 0.55, HH, x, py, -36, M.white, 10);
    });
    [-42, -18, 18, 42].forEach(function (x) { c.cy(0.42, 0.5, HH, x, py, -12.5, M.white, 10); });
    [-10.5, 10.5].forEach(function (x) {
      c.cy(0.55, 0.65, HH, x, py, 10.5, M.steelDark, 12);
      c.cy(0.55, 0.65, HH, x, py, -36, M.steelDark, 12);
      c.bx(0.7, 6.0, 0.7, x, py, 10.5, M.steelDark); // 门框加粗柱脚
    });
    // 正立面玻璃幕墙（两侧各 48m 宽，中间 20m 敞开入口）
    [[-35, 48], [35, 48]].forEach(function (p) {
      var sx = p[0], sw = p[1];
      c.bx(sw, 11.2, 0.32, sx, py, 10.5, M.glass);
      for (var m = 0; m <= 6; m++) c.bx(0.26, 11.2, 0.5, sx - sw / 2 + m * sw / 6, py, 10.55, M.white);
      [3.8, 7.5].forEach(function (hy) { c.bx(sw, 0.22, 0.42, sx, py + hy, 10.55, M.white); });
      c.bx(sw, 0.8, 0.6, sx, py + 11.2, 10.5, M.white);
      c.bx(sw, 0.65, 0.6, sx, py, 10.5, M.steel);
      c.coll(sx, 10.5, sw, 0.8, py - 0.3, py + HH, 'kd_lotus_wall');
    });
    // 背立面玻璃幕墙（中间 20m 通往缆车站台）
    [[-35, 48], [35, 48]].forEach(function (p) {
      c.bx(p[1], 11.2, 0.32, p[0], py, -36, M.glass);
      for (var m2 = 0; m2 <= 4; m2++) c.bx(0.26, 11.2, 0.5, p[0] - p[1] / 2 + m2 * p[1] / 4, py, -35.95, M.white);
      c.bx(p[1], 0.8, 0.6, p[0], py + 11.2, -36, M.white);
      c.coll(p[0], -36, p[1], 0.8, py - 0.3, py + HH, 'kd_lotus_wall');
    });
    // 东西山墙玻璃
    c.bx(0.32, 11.2, HD - 2, -59, py, HZ0, M.glass); c.bx(0.32, 11.2, HD - 2, 59, py, HZ0, M.glass);
    c.bx(0.6, 0.8, HD, -59, py + 11.2, HZ0, M.white); c.bx(0.6, 0.8, HD, 59, py + 11.2, HZ0, M.white);
    c.coll(-59, HZ0, 0.8, HD, py - 0.3, py + HH, 'kd_lotus_wall'); c.coll(59, HZ0, 0.8, HD, py - 0.3, py + HH, 'kd_lotus_wall');

    // 入口大雨棚（向前伸出，正对抵达广场）
    c.bx(28, 0.55, 7.2, 0, py + 7.5, 14.1, M.white);
    c.bx(28.4, 0.22, 7.6, 0, py + 8.05, 14.1, M.skyBlue);
    [-12.5, 12.5].forEach(function (x) {
      c.cy(0.32, 0.38, 7.5, x, py, 17.4, M.white, 10);
      box(g, 3.0, 0.22, 0.22, c.cx + x, py + 6.6, c.cz + 15.6, M.steel, 0.72);
    });
    // 檐口大招牌（朝南 +z，正对抵达广场与海面，绝不镜像）
    c.sg('莲叶国际换乘港', 0, py + HH + 2.88, 10.56, 0, 46, 2.05, { tw: 1536, th: 128, bg: '#0f4c75', fg: '#ffffff', size: 92 });
    c.sg('LOTUS ISLAND TRANSIT HARBOUR · 康岛环岛缆车枢纽', 0, py + HH + 1.06, 10.56, 0, 36, 0.95, { tw: 1536, th: 64, bg: '#14496b', fg: '#c9ecff', size: 44, border: false });
    // 雨棚下小招牌
    c.sg('出发 DEPARTURES · 环岛缆车 / 到达 ARRIVALS · 海上枢纽', 0, py + 6.92, 17.76, 0, 24, 1.15, { tw: 1280, th: 96, bg: '#f4efe2', fg: '#134b6c', size: 54 });
    c.sg('出发 DEPARTURES · 环岛缆车 / 到达 ARRIVALS · 海上枢纽', 0, py + 6.92, 17.68, PI, 24, 1.15, { tw: 1280, th: 96, bg: '#f4efe2', fg: '#134b6c', size: 54 });

    // ---- 大厅内部：值机岛（A1/A2 检票口）+ 问询台 + 候车椅 + 双面出发信息屏 ----
    [[-30, -22, 'A1 · 环岛观光线 检票口'], [30, -22, 'A2 · 跨海缆车 检票口']].forEach(function (p) {
      c.bx(22, 1.35, 4.2, p[0], py, p[1], M.white);
      c.bx(22.4, 0.22, 4.6, p[0], py + 1.35, p[1], M.teal);
      c.bx(22, 0.3, 0.5, p[0], py + 0.72, p[1] + 2.0, M.steel);
      c.sg(p[2], p[0], py + 3.3, p[1] + 2.35, 0, 14, 1.5, { tw: 1024, th: 112, bg: '#134b6c', fg: '#ffffff', size: 58 });
      c.sg(p[2], p[0], py + 3.3, p[1] - 2.35, PI, 14, 1.5, { tw: 1024, th: 112, bg: '#134b6c', fg: '#ffffff', size: 58 });
      cyl(g, 0.12, 0.12, 2.65, c.cx + p[0] - 7, py + 1.4, c.cz + p[1] + 2.1, M.steelDark, 8);
      cyl(g, 0.12, 0.12, 2.65, c.cx + p[0] + 7, py + 1.4, c.cz + p[1] + 2.1, M.steelDark, 8);
      c.coll(p[0], p[1], 22, 4.6, py - 0.3, py + 1.7, 'kd_lotus_desk');
    });
    // 中央圆形问询台
    c.cy(2.4, 2.9, 1.15, 0, py, -3, M.white, 18);
    c.cy(2.9, 2.9, 0.22, 0, py + 1.15, -3, M.teal, 18);
    c.cy(2.0, 2.0, 0.5, 0, py + 1.37, -3, M.glassDark, 18);
    c.collC(0, -3, 3.0, py - 0.3, py + 1.5, 'kd_lotus_info');
    // 悬挂式双面出发信息屏（朝南 / 朝北两面各自正向）
    c.bx(0.16, 3.4, 0.16, 0, py + HH - 3.6, -8, M.steel);
    c.bx(13, 0.42, 4.0, 0, py + HH - 4.2, -8, M.steelDark);
    c.sg('出发 · 环岛观光线 10 分钟一班', 0, py + HH - 4.4, -6.02, 0, 12.4, 1.5, { tw: 1024, th: 112, bg: '#0c2f4a', fg: '#8fe3ff', size: 48, border: false });
    c.sg('出发 · 环岛观光线 10 分钟一班', 0, py + HH - 4.4, -9.98, PI, 12.4, 1.5, { tw: 1024, th: 112, bg: '#0c2f4a', fg: '#8fe3ff', size: 48, border: false });
    // 候车排椅
    [-1, 1].forEach(function (sgn) {
      [1, 9].forEach(function (bz) {
        for (var r2 = 0; r2 < 3; r2++) {
          c.bx(6.4, 0.16, 1.0, sgn * 14, py + 0.55, bz + r2 * 3.0, M.teak);
          c.bx(6.4, 0.62, 0.14, sgn * 14, py + 0.72, bz + r2 * 3.0 - 0.5, M.steel);
          c.bx(0.14, 0.5, 0.9, sgn * 14 - 2.8, py + 0.1, bz + r2 * 3.0, M.steelDark);
          c.bx(0.14, 0.5, 0.9, sgn * 14 + 2.8, py + 0.1, bz + r2 * 3.0, M.steelDark);
        }
      });
    });
    // 墙面竖向灯带（科技感）
    [-50, -34, 34, 50].forEach(function (x) { [10.2, -35.6].forEach(function (z) { var nb = c.bx(0.16, 9.4, 0.16, x, py + 1.0, z, M.neonCyan); nb.castShadow = false; nb.userData.noMerge = true; }); });
    // 通往北侧缆车站台的出站提示（南北各一面正向）
    c.sg('往 · 环岛观光线 缆车站台 →', 0, py + 10.4, -35.62, 0, 22, 1.7, { tw: 1024, th: 112, bg: '#155a7e', fg: '#eaf7ff', size: 60 });
    c.sg('往 · 环岛观光线 缆车站台 →', 0, py + 10.4, -36.38, PI, 22, 1.7, { tw: 1024, th: 112, bg: '#155a7e', fg: '#eaf7ff', size: 60 });

    // ===== 悉尼歌剧院式白色贝壳屋顶：三组贝壳（中间最大），由前向后逐片升高、向后仰 =====
    var shellGeo = new THREE.SphereGeometry(1, 28, 16, 0, TAU, 0, PI * 0.52);
    function shell(lx, lz, w, hgt, d, tilt) {
      var m = new THREE.Mesh(shellGeo, M.membrane); m.castShadow = true; m.receiveShadow = true;
      // 抬高壳体中心：后仰后最低的壳沿刚好落在屋顶面上，绝不穿进大厅天花板
      var cy = py + HH + 0.95 + d * Math.abs(Math.sin(tilt)) + 0.2;
      m.position.set(c.cx + lx, cy, c.cz + lz);
      m.scale.set(w, hgt, d); m.rotation.x = tilt;
      m.userData.noMerge = true; g.add(m); return m;
    }
    [[-37, 0.9], [0, 1.12], [37, 0.9]].forEach(function (cl) {
      var bx0 = cl[0], s = cl[1];
      shell(bx0, -6.0, 8.0 * s, 9.2 * s, 9.5 * s, -0.44);     // 前片（小）
      shell(bx0, -15.5, 10.5 * s, 13.0 * s, 12.0 * s, -0.36); // 中片
      shell(bx0, -25.5, 12.5 * s, 17.2 * s, 14.0 * s, -0.28); // 后片（最大）
      // 贝壳下的深色玻璃基座
      c.bx(26 * s, 1.5, 30 * s, bx0, py + HH + 0.72, -15.5, M.glassDark);
    });

    // ===== 北侧缆车换乘站台（高挑雨棚 + 两座塔腿式缆车塔 + 停靠吊厢）=====
    c.bx(70, 0.5, 11, 0, py + 5.6, -45, M.white);
    c.bx(70.6, 0.22, 11.6, 0, py + 6.1, -45, M.skyBlue);
    [-30, -15, 0, 15, 30].forEach(function (x) { c.cy(0.34, 0.42, 5.6, x, py, -40.2, M.white, 10); c.cy(0.34, 0.42, 5.6, x, py, -49.8, M.white, 10); });
    c.sg('环岛观光线 · 缆车站台 1 / 2', 0, py + 4.6, -39.42, 0, 22, 1.7, { tw: 1024, th: 112, bg: '#175377', fg: '#eaf7ff', size: 58 });
    c.sg('环岛观光线 · 缆车站台 1 / 2', 0, py + 4.6, -50.58, PI, 22, 1.7, { tw: 1024, th: 112, bg: '#175377', fg: '#eaf7ff', size: 58 });
    function pylon(lx, lz, h) {
      [[-2.7, 0], [2.7, 0], [0, -2.3], [0, 2.3]].forEach(function (o) {
        box(g, 0.75, h, 0.75, c.cx + lx + o[0], py, c.cz + lz + o[1], M.white);
      });
      for (var yy = 6; yy < h; yy += 6) {
        box(g, 6.6, 0.55, 5.8, c.cx + lx, py + yy, c.cz + lz, M.steel);
        box(g, 0.35, 6.5, 0.35, c.cx + lx, py + yy - 0.5, c.cz + lz + 2.86, M.steel, 0.55);
      }
      box(g, 13, 0.85, 3.4, c.cx + lx, py + h, c.cz + lz, M.membrane);
      box(g, 7.0, 0.55, 0.55, c.cx + lx, py + h + 0.95, c.cz + lz, M.steelDark);
      c.coll(lx, lz, 7.6, 6.4, py - 0.3, py + h, 'kd_lotus_pylon');
    }
    pylon(-74, 4, 26); pylon(74, -8, 28);
    // 站台边停靠的两节吊厢
    function gondola(lx, lz, col) {
      var t = new THREE.Group(); t.position.set(c.cx + lx, py + 5.7, c.cz + lz); g.add(t);
      box(t, 2.7, 2.2, 4.4, 0, 0.15, 0, M.white);
      box(t, 2.78, 1.0, 3.2, 0, 0.7, 0, M.glassDark);
      box(t, 2.3, 0.24, 4.2, 0, 2.36, 0, col);
      box(t, 0.18, 1.0, 0.18, 0, 2.6, 0, M.steelDark);
      return t;
    }
    gondola(-21, -45, M.teal); gondola(21, -45, M.skyBlue);
    // 缆车塔顶端点（供缆线与缆车过场使用）
    K.parts.lotus = {
      x: c.cx, z: c.cz, y: dy,
      mastA: { x: c.cx - 74, y: py + 27.3, z: c.cz + 4 },
      mastB: { x: c.cx + 74, y: py + 29.3, z: c.cz - 8 }
    };

    // ===== 塔台 + 直升机坪（机场标配）=====
    // 航空管制塔台（平台东北角）
    cyl(g, 1.3, 1.6, 20, c.cx + 67, py, c.cz - 28, M.white, 14);
    for (var ty = 5; ty < 20; ty += 5) cyl(g, 1.55, 1.55, 0.35, c.cx + 67, py + ty, c.cz - 28, M.skyBlue, 14);
    cyl(g, 2.6, 1.9, 3.8, c.cx + 67, py + 20, c.cz - 28, M.glassDark, 16);
    cyl(g, 3.0, 3.0, 0.5, c.cx + 67, py + 23.8, c.cz - 28, M.white, 16);
    cyl(g, 0.16, 0.16, 5.0, c.cx + 67, py + 24.3, c.cz - 28, M.steelDark, 8);
    var bcn = sph(g, 0.32, c.cx + 67, py + 29.5, c.cz - 28, M.neonCyan, 10, 8); bcn.castShadow = false;
    c.collC(67, -28, 2.6, py - 0.3, py + 24, 'kd_lotus_tower');
    // 直升机坪（平台西北角）
    cyl(g, 7.0, 7.0, 0.1, c.cx - 64, py + 0.17, c.cz - 42, M.steelDark, 30);
    for (var hp = 0; hp < 16; hp++) { var ha = hp / 16 * TAU; box(g, 1.6, 0.05, 0.28, c.cx - 64 + Math.cos(ha) * 6.2, py + 0.27, c.cz - 42 + Math.sin(ha) * 6.2, M.yellow, -ha + PI / 2); }
    box(g, 0.55, 0.06, 3.6, c.cx - 64 - 1.25, py + 0.28, c.cz - 42, M.white); box(g, 0.55, 0.06, 3.6, c.cx - 64 + 1.25, py + 0.28, c.cz - 42, M.white);
    box(g, 2.0, 0.06, 0.55, c.cx - 64, py + 0.28, c.cz - 42, M.white);

    // ===== 抵达广场：导向线 + 电瓶接驳车 + 指路牌 + 花池棕榈 + 路灯 =====
    [[-1, 24], [1, 24]].forEach(function (x) { c.bx(0.32, 0.05, 22, x[0] * 6, py + 0.17, 30, M.yellow); });
    [[-1, 46], [1, 46]].forEach(function (x) { c.bx(0.32, 0.05, 10, x[0] * 6, py + 0.17, 20, M.white); });
    function cart(lx, lz, ry, col) {
      var t = new THREE.Group(); t.position.set(c.cx + lx, dy, c.cz + lz); t.rotation.y = ry; g.add(t);
      box(t, 2.2, 0.5, 3.6, 0, 0.4, 0, M.white);
      box(t, 2.2, 0.2, 3.6, 0, 0.9, 0, col);
      box(t, 2.3, 0.12, 2.2, 0, 2.1, 0.3, M.white);
      [[-0.9, -1.2], [0.9, -1.2], [-0.9, 1.2], [0.9, 1.2]].forEach(function (p) { box(t, 0.1, 1.15, 0.1, p[0], 1.0, p[1], M.steelDark); });
      box(t, 2.0, 0.14, 0.7, 0, 1.1, 0.5, M.teak); box(t, 2.0, 0.6, 0.12, 0, 1.25, -0.6, M.teak);
      box(t, 2.0, 0.14, 0.7, 0, 1.1, 1.5, M.teak);
      [[-1.0, 1.1, 0.3], [1.0, 1.1, 0.3], [-1.0, -1.1, 0.3], [1.0, -1.1, 0.3]].forEach(function (p) { var w = mk(t, new THREE.CylinderGeometry(p[2], p[2], 0.26, 10), M.black, p[0], 0.3, p[1]); w.rotation.z = PI / 2; });
      return t;
    }
    cart(-4.2, 25.4, 0.35, M.teal); cart(17, 27, -0.4, M.skyBlue);
    c.collC(-4.2, 25.4, 1.9, dy - 0.3, dy + 1.9, 'kd_cart'); c.collC(17, 27, 1.9, dy - 0.3, dy + 1.9, 'kd_cart');
    // 指路牌（朝南正对抵达人流）
    c.sg('P 电瓶接驳车 · 环岛观光', -14, py + 2.75, 22.56, 0, 12, 1.35, { tw: 768, th: 96, bg: '#2f7a5a', fg: '#ffffff', size: 56 });
    c.sg('P 电瓶接驳车 · 环岛观光', -14, py + 2.75, 22.44, PI, 12, 1.35, { tw: 768, th: 96, bg: '#2f7a5a', fg: '#ffffff', size: 56 });
    cyl(g, 0.11, 0.11, 3.0, c.cx - 19, dy, c.cz + 22.4, M.steelDark, 8); cyl(g, 0.11, 0.11, 3.0, c.cx - 9, dy, c.cz + 22.4, M.steelDark, 8);
    // 大花池（甲板四角 + 广场两侧）+ 棕榈
    [[-52, 34, 16, 5], [52, 34, 16, 5], [-66, 48, 14, 5], [66, 48, 14, 5], [-70, 14, 12, 5], [70, 16, 12, 5]].forEach(function (p, k) {
      c.bx(p[2], 0.9, p[3], p[0], py + 0.16, p[1], M.white);
      c.bx(p[2] - 0.7, 0.35, p[3] - 0.7, p[0], py + 1.06, p[1], M.leaf2);
      if (k < 4) for (var fb = 0; fb < 4; fb++) c.bx(1.3, 0.16, 1.3, p[0] - p[2] / 2 + 2.6 + fb * (p[2] - 5.2) / 3, py + 1.4, p[1] + ((fb % 2) ? 1.1 : -1.1), fb % 2 ? M.yellow : M.pink);
      c.coll(p[0], p[1], p[2], p[3], py - 0.3, py + 1.5, 'kd_lotus_planter');
    });
    [[-52, 34.5, 1.05, 3301], [52, 34.5, 1.0, 3302], [-66, 48, 0.95, 3303], [66, 48, 1.0, 3304], [-70, 14, 0.95, 3305], [70, 16, 1.0, 3306]].forEach(function (p) { c.palm(p[0], p[1], p[2], p[3]); });
    [[-66, -52, 1.2, 3311], [62, -55, 1.15, 3312]].forEach(function (p) { c.palm(p[0], p[1], p[2], p[3]); });
    // 广场路灯
    [[-30, 32], [30, 32], [-44, 18], [44, 18], [-9, 45], [-62, 30], [62, 30], [-30, -52], [30, -52]].forEach(function (p) { c.lamp(p[0], p[1], 5.2); });
    // 平台外海面上的两块礁石
    c.rock(-90, 22, 1.7, 3401); c.rock(90, 18, 1.5, 3402);
  }

  // ============================================================
  // 3. 温泉岛（绿荫温泉区 + 水上乐园）
  // ============================================================
  function buildHotspring(root) {
    var c = ctx(root, 'hotspring');
    var g = c.g;
    // ---- 缆车站（岛内局部 (0,108)）----
    var sy = c.gy(0, 108);
    c.pad(18, 12, 0, 108, 0.45, M.plank);
    [[-7.5, -4.5], [7.5, -4.5], [-7.5, 4.5], [7.5, 4.5]].forEach(function (p) { cyl(g, 0.24, 0.26, 4.6, c.cx + p[0], sy + 0.45, c.cz + 108 + p[1], M.woodDark, 8); });
    box(g, 19, 0.4, 13, c.cx, sy + 5.05, c.cz + 108, M.roofBlue);
    c.sg('温泉岛站', 0, sy + 4.0, 114.8, 0, 10, 1.6, { tw: 512, th: 96, bg: '#1b5e4a', fg: '#eafff4', size: 60 });
    box(g, 0.9, 11, 0.9, c.cx - 8, sy + 0.45, c.cz + 102, M.steel);
    box(g, 4.6, 0.4, 0.4, c.cx - 8, sy + 11.4, c.cz + 102, M.steel);
    c.coll(-8, 102, 1.2, 1.2, sy + 0.1, sy + 11.4, 'kd_mast');
    K.parts.hsStation = { x: c.cx, z: c.cz + 108, y: sy + 0.45, mastX: c.cx - 8, mastY: sy + 11.8, mastZ: c.cz + 102 };

    // ---- 前厅（竹木石头牌坊，岛内 (0,66)）----
    var fy = c.gy(0, 66);
    [[-5.5, 0], [5.5, 0]].forEach(function (p) { box(g, 1.6, 4.6, 1.6, c.cx + p[0], fy, c.cz + 66, M.stoneWarm); });
    box(g, 15, 0.5, 2.6, c.cx, fy + 4.6, c.cz + 66, M.woodDark);
    box(g, 16.4, 0.3, 3.4, c.cx, fy + 5.1, c.cz + 66, M.teak);
    c.sg('绿荫温泉区', 0, fy + 6.3, 66.7, 0, 12, 1.9, { tw: 768, th: 128, bg: '#2a4a34', fg: '#ffe9a8', size: 76 });
    c.coll(-5.5, 66, 1.7, 1.7, fy - 0.4, fy + 6.5, 'kd_hs');
    c.coll(5.5, 66, 1.7, 1.7, fy - 0.4, fy + 6.5, 'kd_hs');
    [[-7, 68.5], [7, 68.5], [-8, 63.5], [8, 63.5]].forEach(function (p) { c.bush(p[0], p[1], 1.1, 4100 + p[0]); });

    // ---- 更衣室 / 冲洗区（(26, 64)）----
    var by = c.gy(26, 64);
    c.bx(15, 4.6, 10, 26, by, 64, M.wood);
    c.bx(16.4, 0.5, 11.4, 26, by + 4.6, 64, M.woodDark);
    c.bx(4.4, 2.8, 0.3, 22, by, 69.1, M.glassWarm);
    c.bx(3.4, 2.8, 0.3, 28.6, by, 69.1, M.glassDark);
    c.sg('更衣室 · 浴袍领取 · 淋浴', 26, by + 5.4, 69.6, 0, 13, 1.5, { tw: 768, th: 112, bg: '#3a3024', fg: '#ffe9c0', size: 54 });
    c.coll(26, 64, 15.2, 10.2, by - 0.4, by + 4.8, 'kd_hs');
    // 公共淋浴间小隔间
    for (var s = 0; s < 3; s++) { c.bx(2.4, 2.2, 2.4, 4 + s * 2.8, c.gy(4 + s * 2.8, 52), 52, M.plank); }

    // ---- 温泉池群（依山势平地上的六个池）----
    var pools = [
      { x: -45, z: 0, r: 7.2, mat: M.water, name: '清心池 42℃', fn: function () { return '清心池 42℃ · 高温汤'; } },
      { x: -15, z: -15, r: 6.2, mat: M.water, name: '活络池 40℃', },
      { x: 15, z: -5, r: 6.2, mat: M.waterMilky, name: '美肌池 38℃' },
      { x: 42, z: 8, r: 6.6, mat: M.waterFlower, name: '花香池 37℃' },
      { x: 5, z: 25, r: 11, mat: M.water, name: '综合池 38–40℃' },
      { x: -30, z: 30, r: 7.2, mat: M.waterCool, name: '清凉池 30℃' }
    ];
    pools.forEach(function (p, i) {
      var y = c.gy(p.x, p.z);
      cyl(g, p.r, p.r, 0.42, c.cx + p.x, y + 0.02, c.cz + p.z, p.mat, 30).receiveShadow = true;
      var ring = K.torusY(g, p.r + 0.45, 0.5, c.cx + p.x, y + 0.28, c.cz + p.z, M.stone, 34);
      // 池边假山石 + 蕨类
      for (var k = 0; k < 4; k++) {
        var a = i * 1.1 + k * 1.57;
        c.rock(p.x + Math.cos(a) * (p.r + 2.0), p.z + Math.sin(a) * (p.r + 2.0), 1.1 + (k % 2) * 0.6, 4200 + i * 10 + k);
        c.bush(p.x + Math.cos(a + 0.8) * (p.r + 2.6), p.z + Math.sin(a + 0.8) * (p.r + 2.6), 0.8, 4300 + i * 10 + k);
      }
      c.steam(p.x, y + 0.8, p.z, 5, p.r * 0.45, 1.1);
      // 池名牌
      var spx = p.x, spz = p.z + p.r + 1.6, spy = c.gy(spx, spz);
      cyl(g, 0.08, 0.08, 1.7, c.cx + spx, spy, c.cz + spz, M.woodDark, 6);
      c.sg(p.name, spx, spy + 1.9, spz + 0.06, 0, 4.8, 0.85, { tw: 512, th: 96, bg: '#2a4a3a', fg: '#fff2cf', size: 48 });
      if (i === 3) { for (var fp = 0; fp < 14; fp++) { var fa = fp * 0.45; sph(g, 0.16, c.cx + p.x + Math.cos(fa) * (p.r * 0.75), y + 0.5, c.cz + p.z + Math.sin(fa) * (p.r * 0.75), fp % 2 ? M.pink : M.white, 6, 5); } }
    });
    K.parts.hsPools = pools.map(function (p) { return { x: c.cx + p.x, z: c.cz + p.z }; });
    // 考据：小方趣生活2 第57章 温泉岛：假山奇石簇与阔叶绿植
    [[-58, 6], [-52, -10], [56, 16], [30, 38]].forEach(function (p, i) {
      c.rock(p[0], p[1], 1.7 + (i % 2) * 0.5, 4400 + i);
      c.rock(p[0] + 1.6, p[1] - 1.0, 1.1, 4410 + i);
      c.bush(p[0] - 1.6, p[1] + 1.2, 1.0, 4420 + i);
    });

    // ---- 木栈道 / 石板小径 ----
    boardwalk(c, [[0, 58], [-6, 46], [-22, 38], [-30, 36]], 2.4);
    boardwalk(c, [[0, 58], [10, 44], [5, 36]], 2.4);
    boardwalk(c, [[-30, 22], [-34, 10], [-43, 8]], 2.2);
    boardwalk(c, [[-44, -8], [-40, -16], [-30, -22], [-15, -21]], 2.2);
    boardwalk(c, [[-8, -8], [4, -8], [12, -6]], 2.0);
    boardwalk(c, [[22, -2], [32, 2], [37, 6]], 2.0);
    boardwalk(c, [[20, 64], [36, 52], [46, 36], [44, 16]], 2.4);
    boardwalk(c, [[-32, 36], [-48, 26], [-45, 8]], 2.0);
    boardwalk(c, [[-22, 30], [-45, 42], [-58, 44]], 2.2);

    // ---- 水上乐园（岛内 (-95, 40) 一带）----
    var wx = -95, wz = 40, wy = c.gy(wx, wz);
    c.bx(48, 0.24, 30, wx, wy + 0.02, wz, M.water);
    c.bx(50.6, 0.42, 1.4, wx, wy - 0.1, wz - 15.4, M.white); c.bx(50.6, 0.42, 1.4, wx, wy - 0.1, wz + 15.4, M.white);
    c.bx(1.4, 0.42, 30, wx - 24.4, wy - 0.1, wz, M.white); c.bx(1.4, 0.42, 30, wx + 24.4, wy - 0.1, wz, M.white);
    // 滑梯塔
    c.bx(5, 5.4, 5, wx - 14, wy, wz - 10, M.white);
    c.bx(6, 0.3, 6, wx - 14, wy + 5.4, wz - 10, M.yellow);
    c.coll(wx - 14, wz - 10, 5.4, 5.4, wy - 0.3, wy + 5.4, 'kd_slide');
    cone(g, 3.2, 2.2, c.cx + wx - 14, wy + 5.7, c.cz + wz - 10, M.red, 4).rotation.y = PI / 4;
    for (var sl = 0; sl < 3; sl++) {
      var col = [M.pink, M.yellow, M.teal][sl];
      var pts = [[-14, -8], [-8, -6 + sl * 2.4], [-2 + sl * 3, -2], [4 + sl * 4, 2 + sl * 2]];
      var cv = new THREE.CatmullRomCurve3(pts.map(function (p, i3) { return new THREE.Vector3(c.cx + wx + p[0], wy + 5.2 - i3 * 1.55, c.cz + wz + p[1]); }));
      var tube = mk(g, new THREE.TubeGeometry(cv, 24, 0.6, 8), col);
      tube.userData.noMerge = true;
    }
    // 喷水蘑菇 × 3
    [[-4, 4], [8, -4], [14, 6]].forEach(function (p, k) {
      cyl(g, 0.24, 0.3, 1.6, c.cx + wx + p[0], wy + 0.2, c.cz + wz + p[1], M.white, 8);
      cone(g, 2.0, 1.1, c.cx + wx + p[0], wy + 1.8, c.cz + wz + p[1], [M.red, M.yellow, M.pink][k], 12);
      sph(g, 0.4, c.cx + wx + p[0], wy + 2.9, c.cz + wz + p[1], M.water, 8, 6);
    });
    // 戏水小桶
    box(g, 2.2, 2.6, 0.3, c.cx + wx - 18, wy + 0.2, c.cz + wz + 13, M.steel);
    box(g, 1.2, 0.9, 1.0, c.cx + wx - 18, wy + 2.8, c.cz + wz + 13, M.blue);
    c.sg('温泉水上乐园', wx, wy + 3.6, wz + 16.4, 0, 16, 2.0, { tw: 768, th: 112, bg: '#1b6c8a', fg: '#ffffff', size: 68 });
    cyl(g, 0.14, 0.14, 3.6, -95 - 8, wy, 40 + 16.4, M.white, 8); cyl(g, 0.14, 0.14, 3.6, -95 + 8, wy, 40 + 16.4, M.white, 8);
    // 水上乐园躺椅
    c.lounger = function () { };
    [[-116, 22], [-110, 22], [-104, 22], [-74, 22], [-68, 22]].forEach(function (p) { K.lounger(g, c.cx + p[0], c.cz + p[1], 0, M.mint); });

    // ---- 植被（茂密低地）----
    var rng = U.rng(5101), placed = 0;
    for (var i2 = 0; i2 < 420 && placed < 46; i2++) {
      var lx = -150 + rng() * 300, lz = -125 + rng() * 250;
      if (K.normR(c.I, lx, lz) > 0.86) continue;
      var ok = true;
      for (var k2 = 0; k2 < pools.length; k2++) if (Math.hypot(lx - pools[k2].x, lz - pools[k2].z) < pools[k2].r + 5) { ok = false; break; }
      if (Math.hypot(lx, lz - 64) < 20) ok = false;
      if (Math.hypot(lx - 26, lz - 64) < 13) ok = false;
      if (Math.hypot(lx - wx, lz - wz) < 34) ok = false;
      if (Math.abs(lx) < 8 && lz > 30 && lz < 112) ok = false;
      if (!ok) continue;
      placed++;
      if (placed % 4 === 0) c.palm(lx, lz, 0.95 + rng() * 0.3, 5200 + i2); else c.tree(lx, lz, 1.0 + rng() * 0.6, 5300 + i2);
    }
    for (var b2 = 0; b2 < 90; b2++) {
      var bx2 = -142 + rng() * 284, bz2 = -120 + rng() * 240;
      if (K.normR(c.I, bx2, bz2) > 0.9) continue;
      c.bush(bx2, bz2, 0.7 + rng() * 0.5, 5400 + b2);
    }
    K.flowerPatch(g, c.cx + 12, c.cz + 56, 14, 8, 5501, M.yellow);
    K.flowerPatch(g, c.cx - 14, c.cz + 48, 14, 8, 5502, M.pink);
  }

  // ============================================================
  // 4. 极光穹顶（冰雪岛：整岛室内滑雪场的外观——银白气膜巨鲸 + 商场基座）
  // ============================================================
  function buildAurora(root) {
    var c = ctx(root, 'aurora');
    var g = c.g;
    // ---- 商场基座（中庭 + 美食广场，基座高 8m）----
    var baseY = c.gy(0, 0) + 0.1;   // ≈ 0.5
    c.bx(238, 8, 132, 0, baseY, 0, M.white);
    c.bx(240, 0.7, 134, 0, baseY + 8, 0, M.steel);
    // 一层玻璃橱窗带
    c.bx(236, 2.6, 0.4, 0, baseY + 1.0, 66.15, M.glassDark);
    for (var i = -5; i <= 5; i++) c.bx(0.9, 8, 0.9, i * 21.5, baseY, 66.3, M.white);
    // 中庭入口（南门正中央）：玻璃门厅 + 悬挑雨棚
    var ex = 0, ez = 68;
    c.bx(26, 7.2, 9, ex, baseY, ez, M.glassDark);
    for (var k = -2; k <= 2; k++) c.bx(0.7, 7.2, 0.7, ex + k * 6.2, baseY, ez + 4.6, M.white);
    c.bx(34, 0.5, 15, ex, baseY + 7.2, ez + 3, M.white);
    c.bx(34.6, 0.25, 15.6, ex, baseY + 7.75, ez + 3, M.neonCyan).userData.noMerge = true;
    c.sg('极光穹顶 · 冰雪世界', 0, baseY + 9.6, 71.5, 0, 34, 3.0, { tw: 1024, th: 128, bg: '#0f4f6e', fg: '#e8fbff', size: 84, borderColor: '#7fe3ff' });
    c.sg('极光商场 · 美食广场 · 滑雪装备中心', 0, baseY + 6.0, 75.8, 0, 30, 1.6, { tw: 1024, th: 96, bg: '#f2f8fb', fg: '#14536f', size: 54 });
    c.sg('AURORA DOME', 0, baseY + 12.6, 71.5, 0, 22, 1.5, { tw: 768, th: 96, bg: '#e9f6fb', fg: '#1f6f92', size: 62, border: false });
    c.coll(0, 0, 238, 132, baseY - 0.5, baseY + 8.2, 'kd_aurora');
    c.coll(ex, ez + 2, 26, 12, baseY + 6.9, baseY + 8.2, 'kd_aurora');

    // ---- 银白色气膜穹顶（像匍匐在海面的金属巨鲸：流畅弧形）----
    var dY = baseY + 8.35;                          // 穹顶起拱高度
    var rx = 114, rz = 60, hh = 14.4;               // 总高 ≈ 23m（≤25m）
    var d = dome(g, rx, hh, rz, c.cx, dY, c.cz, M.membrane, 44);
    d.castShadow = true; d.receiveShadow = true;
    // 发光线条勾勒（5 道纵肋 + 3 道横弧）
    function arcTube(pts, mat, r) {
      var cv = new THREE.CatmullRomCurve3(pts);
      var t = mk(g, new THREE.TubeGeometry(cv, 44, r || 0.22, 6, false), mat);
      t.userData.noMerge = true; t.castShadow = false; return t;
    }
    [-0.78, -0.42, 0, 0.42, 0.78].forEach(function (u) {
      var pts = [], k = Math.sqrt(1 - u * u);
      for (var a = 0; a <= 14; a++) {
        var t = a / 14 * PI;
        pts.push(new THREE.Vector3(c.cx + u * rx, dY + Math.sin(t) * hh * k + 0.25, c.cz + Math.cos(t) * rz * k));
      }
      arcTube(pts, M.neonCyan, 0.24);
    });
    [0.35, 0.68, 0.94].forEach(function (v, i) {
      var pts = [], rad = Math.cos(v * PI / 2), y = dY + Math.sin(v * PI / 2) * hh + 0.25;
      for (var a = 0; a <= 20; a++) {
        var t = a / 20 * TAU;
        pts.push(new THREE.Vector3(c.cx + Math.cos(t) * rx * rad, y, c.cz + Math.sin(t) * rz * rad));
      }
      arcTube(pts, i === 2 ? M.neonPink : M.neonCyan, 0.2);
    });
    // 鲸背上的“眼睛”天窗 + 顶部鳍
    sph(g, 3.2, c.cx - 70, dY + hh * 0.72, c.cz + rz * 0.52, M.glassWarm, 12, 8).scale.set(1.6, 0.7, 0.5);
    sph(g, 3.2, c.cx - 70, dY + hh * 0.72, c.cz - rz * 0.52, M.glassWarm, 12, 8).scale.set(1.6, 0.7, 0.5);

    // ---- 东侧缆车站（岛内 (120, 70)）----
    var stx = 120, stz = 70, sty = c.gy(stx, stz);
    c.bx(16, 5.4, 12, stx, sty, stz, M.white);
    c.bx(17.4, 0.5, 13.4, stx, sty + 5.4, stz, M.roofBlue);
    c.bx(10, 3.2, 0.3, stx, sty + 1.4, stz + 6.1, M.glassDark);
    c.sg('极光穹顶缆车站', stx, sty + 6.6, stz + 6.8, 0, 14, 1.7, { tw: 768, th: 112, bg: '#155a7c', fg: '#ffffff', size: 56 });
    c.coll(stx, stz, 16.2, 12.2, sty - 0.4, sty + 5.6, 'kd_aurora_st');
    box(g, 0.9, 11, 0.9, c.cx + stx + 5, sty + 5.4, c.cz + stz - 4, M.steel);
    box(g, 4.4, 0.4, 0.4, c.cx + stx + 5, sty + 16.2, c.cz + stz - 4, M.steel);
    K.parts.auroraStation = { x: c.cx + stx, z: c.cz + stz, y: sty, mastX: c.cx + stx + 5, mastY: sty + 16.5, mastZ: c.cz + stz - 4 };

    // ---- 雪松装饰 + 落雪石 ----
    [[-150, 40, 1.2], [-146, -30, 1.3], [150, -40, 1.2], [148, 30, 1.1], [-120, 60, 1.0], [110, 86, 1.0], [-140, 12, 1.0], [136, 56, 0.9]].forEach(function (p, i) {
      var y = c.gy(p[0], p[1]);
      c.pine(p[0], p[1], p[2], 6100 + i);
    });
    [[-152, 62, 1.8], [154, 40, 1.6], [152, -52, 2.0], [-150, -58, 1.7], [-100, 82, 1.3], [96, 88, 1.4]].forEach(function (p, i) { c.rock(p[0], p[1], p[2], 6200 + i); });
    // 考据：小方趣生活2 第59章 极光穹顶室外：雪圈滑道、防护网、装备租赁架
    var slx = -38, slz = 72, sly = c.gy(slx, slz);
    box(g, 8, 0.3, 16, slx, sly, slz, M.snowIce).rotation.x = 0.12;
    K.fence(g, slx - 4.4, slz - 8, slx - 4.4, slz + 8, 1.0, M.white, 2.2);
    K.fence(g, slx + 4.4, slz - 8, slx + 4.4, slz + 8, 1.0, M.white, 2.2);
    for (var st = 0; st < 3; st++) K.torusY(g, 1.0, 0.3, c.cx + slx - 5.5, sly + 0.3 + st * 0.55, c.cz + slz + 6, [M.pink, M.blue, M.yellow][st], 18);
    // 装备租赁架（南门东侧）
    var gx2 = 36, gz2 = 70, gy2 = c.gy(gx2, gz2);
    box(g, 0.18, 2.2, 6, gx2 - 1.2, gy2, gz2, M.steelDark);
    box(g, 0.18, 2.2, 6, gx2 + 1.2, gy2, gz2, M.steelDark);
    box(g, 2.8, 0.16, 6.2, gx2, gy2 + 2.1, gz2, M.steel);
    for (var bd2 = 0; bd2 < 4; bd2++) {
      var bb = box(g, 0.22, 2.0, 0.6, gx2 - 0.9 + bd2 * 0.6, gy2 + 0.1, gz2 - 2 + bd2 * 1.3, [M.red, M.blue, M.teal, M.orange][bd2]);
      bb.rotation.z = 0.12;
    }
    c.sg('雪具租赁 · 雪圈 / 雪板 / 头盔', gx2, gy2 + 3.0, gz2, 0, 12, 1.3, { tw: 768, th: 96, bg: '#155a7c', fg: '#ffffff', size: 46 });
    // 缆车站到南门的步道
    c.ribbon([[stx, stz - 8], [90, 58], [56, 64], [26, 70]], 3.0, M.pathWhite, 0.08, { segs: 24 });
    c.ribbon([[-120, 46], [-88, 60], [-40, 66], [-18, 70]], 3.0, M.pathWhite, 0.08, { segs: 24 });
  }

  // ============================================================
  // 5. 绿冠火山岛（唯一允许游客靠近火山口的岛）
  // ============================================================
  function buildVolcano(root) {
    var c = ctx(root, 'volcano');
    var g = c.g;
    // ---- 加固缆车站 + 火山观测站兼游客中心（岛内 (-95, 85)，台地 y=30）----
    var sx = -95, sz = 85, sy = 30;
    c.bx(30, 0.4, 20, sx, sy - 0.3, sz, M.stone);
    // 加固（四面玻璃厚框）缆车候乘亭
    var gs = new THREE.Group(); gs.position.set(c.cx + sx - 16, sy + 0.1, c.cz + sz - 2); g.add(gs);
    box(gs, 4.6, 3.6, 4.6, 0, 0, 0, M.steelDark);
    box(gs, 4.0, 2.2, 4.0, 0, 0.8, 0, M.glass).userData.noMerge = true;
    [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(function (p) { box(gs, 0.4, 3.6, 0.4, p[0], 0, p[1], M.steel); });
    box(gs, 5.4, 0.4, 5.4, 0, 3.6, 0, M.steelDark);
    c.sg('火山岛站 · 加固缆车', sx - 16, sy + 4.6, sz - 2 + 2.8, 0, 12, 1.4, { tw: 768, th: 96, bg: '#4a2a1a', fg: '#ffe6b0', size: 50 });
    box(g, 1.0, 11, 1.0, c.cx + sx - 16, sy + 4, c.cz + sz - 6, M.steelDark);
    box(g, 5.2, 0.5, 0.5, c.cx + sx - 16, sy + 15.0, c.cz + sz - 6, M.steelDark);
    c.coll(sx - 16, sz - 2, 4.8, 4.8, sy - 0.3, sy + 3.6, 'kd_kiosk');
    c.coll(sx - 16, sz - 6, 1.3, 1.3, sy + 3.7, sy + 15, 'kd_mast');
    K.parts.volcanoStation = { x: c.cx + sx, z: c.cz + sz, y: sy, mastX: c.cx + sx - 16, mastY: sy + 15.4, mastZ: c.cz + sz - 6 };

    // 火山观测站兼游客中心 / 火山博物馆：石材 + 深色木材，质朴硬朗
    var mx = sx + 6, mz = sz - 3;
    c.bx(22, 6.4, 13, mx, sy, mz, M.stone);
    c.bx(22.8, 0.55, 13.8, mx, sy + 6.4, mz, M.woodDark);
    // 深色木腰线 + 木柱
    c.bx(22.3, 1.0, 13.3, mx, sy + 2.3, mz, M.woodDark);
    [-9, -3, 3, 9].forEach(function (dx) { c.bx(0.9, 6.4, 0.5, mx + dx, sy, mz + 6.55, M.woodDark); });
    c.bx(4.6, 3.2, 0.4, mx - 6, sy, mz + 6.6, M.glassWarm);
    c.bx(5.6, 3.0, 0.4, mx + 4.6, sy + 1.3, mz + 6.6, M.glassDark);
    c.sg('绿冠火山观测站 · 火山博物馆', mx, sy + 7.4, mz + 7.1, 0, 20, 1.9, { tw: 1024, th: 112, bg: '#3a2618', fg: '#ffe2a8', size: 58 });
    c.coll(mx, mz, 22.2, 13.2, sy - 0.4, sy + 6.6, 'kd_museum');
    // 博物馆门前：地质模型（分层火山锥）+ 火山岩石标本 + 浮石 + 手动模拟喷发
    var ex = mx, ez = mz + 9.5, ey = c.gy(ex, ez);
    // 地质模型
    cyl(g, 2.2, 2.6, 0.9, c.cx + ex - 8, ey, c.cz + ez, M.stoneDark, 14);
    cyl(g, 1.7, 2.0, 1.0, c.cx + ex - 8, ey + 0.9, c.cz + ez, M.rockWarm, 14);
    cyl(g, 1.2, 1.5, 0.9, c.cx + ex - 8, ey + 1.9, c.cz + ez, M.rockVol, 14);
    cone(g, 1.1, 1.3, c.cx + ex - 8, ey + 2.8, c.cz + ez, M.redDark, 14);
    c.collC(ex - 8, ez, 2.4, ey - 0.3, ey + 3.0, 'kd_expo');
    c.sg('火山地质模型', ex - 8, ey + 4.6, ez + 0.06, 0, 4.4, 0.8, { tw: 512, th: 96, bg: '#2c3540', fg: '#ffe2a8', size: 46 });
    // 岩石标本台
    [[-2, ez, M.rockVol, 0.9], [0.4, ez + 0.5, M.rockDark, 0.7], [2.6, ez - 0.2, M.stone, 0.8]].forEach(function (p, i) {
      cyl(g, 0.9, 1.0, 0.7, c.cx + ex + p[0], ey, c.cz + p[1], M.stoneDark, 10);
      c.dodec(p[3], ex + p[0], ey + 0.65, p[1], p[2], i);
    });
    c.sg('火山岩石标本', ex, ey + 2.2, ez + 0.06, 0, 4.4, 0.75, { tw: 512, th: 96, bg: '#2c3540', fg: '#ffe2a8', size: 46 });
    // 浮石台
    cyl(g, 0.8, 0.9, 0.7, c.cx + ex + 6.2, ey, c.cz + ez, M.stoneDark, 10);
    sph(g, 0.55, c.cx + ex + 6.2, ey + 1.15, c.cz + ez, M.cream, 10, 8);
    sph(g, 0.4, c.cx + ex + 6.9, ey + 0.95, c.cz + ez + 0.4, M.cream, 10, 8);
    c.sg('浮石（能浮在水上的火山石）', ex + 6.4, ey + 2.2, ez + 0.06, 0, 7.2, 0.75, { tw: 768, th: 96, bg: '#2c3540', fg: '#ffe2a8', size: 44 });
    // 手动模拟喷发装置
    cyl(g, 0.8, 1.0, 1.6, c.cx + ex + 11, ey, c.cz + ez, M.steelDark, 12);
    cyl(g, 0.5, 0.5, 0.9, c.cx + ex + 11, ey + 1.6, c.cz + ez, M.glassDark, 12);
    cone(g, 0.42, 0.8, c.cx + ex + 11, ey + 2.4, c.cz + ez, M.orange, 12);
    box(g, 0.9, 0.16, 0.16, c.cx + ex + 11.95, ey + 1.3, c.cz + ez, M.red);
    c.sg('手动模拟喷发', ex + 11, ey + 3.7, ez + 0.06, 0, 4.6, 0.75, { tw: 512, th: 96, bg: '#2c3540', fg: '#ffe2a8', size: 44 });
    // 火山观测步道栏杆（木栏杆：观测站 → 观景台）
    boardwalk(c, [[-74, 72], [-58, 66], [-40, 62], [-22, 58], [-6, 54], [6, 52]], 2.8, { mat: M.plank });

    // ---- 地热蒸汽喷口区（(-34, 68) 附近坡面）----
    var vx = -34, vz = 70, vy = c.gy(vx, vz);
    c.bx(15, 0.22, 10, vx, vy - 0.05, vz, M.stoneDark);
    c.bx(13.6, 0.26, 8.6, vx, vy, vz, M.rockWarm);
    K.fence(g, c.cx + vx - 7.2, c.cz + vz + 4.4, c.cx + vx + 7.2, c.cz + vz + 4.4, 1.0, M.woodDark, 2.4);
    [[-3.6, -1.2], [0.6, 1.4], [4.2, -0.6]].forEach(function (p, i) {
      var hole = mk(g, new THREE.CylinderGeometry(0.85, 1.0, 0.18, 14), M.black, c.cx + vx + p[0], vy + 0.22, c.cz + vz + p[1]);
      K.torusY(g, 1.05, 0.16, c.cx + vx + p[0], vy + 0.24, c.cz + vz + p[1], i % 2 ? M.yellow : M.orange, 16);
      c.steam(vx + p[0], vy + 0.5, vz + p[1], 4, 0.9, 0.85);
    });
    // 硫磺结晶
    [[-5.6, 2.4], [-5.0, 3.0], [5.6, 2.2], [1.8, -3.2]].forEach(function (p, i) {
      var o = cone(g, 0.22, 0.55 + (i % 2) * 0.25, c.cx + vx + p[0], vy + 0.05, c.cz + vz + p[1], M.orange, 6);
      var t = cone(g, 0.18, 0.4, c.cx + vx + p[0] + 0.3, vy + 0.05, c.cz + vz + p[1] + 0.2, M.yellow, 6);
    });
    c.sg('地热蒸汽喷口区 · 请勿靠近蒸汽口', vx, vy + 2.4, vz + 5.2, 0, 13, 1.5, { tw: 1024, th: 96, bg: '#7a3418', fg: '#fff3d0', size: 48 });
    cyl(g, 0.08, 0.08, 2.2, c.cx + vx - 6, vy, c.cz + vz + 5.2, M.woodDark, 6); cyl(g, 0.08, 0.08, 2.2, c.cx + vx + 6, vy, c.cz + vz + 5.2, M.woodDark, 6);

    // ---- 泥浆池（(-66, 44)）----
    var mxp = -66, mzp = 44, myp = c.gy(mxp, mzp);
    cyl(g, 5.6, 6.0, 0.3, c.cx + mxp, myp, c.cz + mzp, M.rockWarm, 22);
    cyl(g, 4.8, 4.8, 0.26, c.cx + mxp, myp + 0.14, c.cz + mzp, M.waterMilky, 22);
    for (var mb = 0; mb < 6; mb++) sph(g, 0.42 + (mb % 2) * 0.2, c.cx + mxp + Math.cos(mb * 1.05) * 2.4, myp + 0.5, c.cz + mzp + Math.sin(mb * 1.05) * 2.4, M.cream, 8, 6);
    c.sg('泥浆池', mxp, myp + 2.0, mzp + 6.8, 0, 4.6, 0.85, { tw: 384, th: 96, bg: '#5a3a1e', fg: '#ffe9c0', size: 50 });

    // ---- 热溪流（从温泉源头沿坡流下）----
    c.ribbon([[90, 76], [80, 72], [70, 70], [60, 64], [52, 56], [40, 48]], 1.5, M.waterCool, 0.1, { segs: 30 });

    // ---- 火山口南缘观景台（(10, 50)，y=63.2）----
    var ox = 10, oz = 50, oy = 63.2;
    c.bx(13, 0.35, 9, ox, oy - 0.28, oz, M.plank);
    K.fence(g, c.cx + ox - 6.2, c.cz + oz - 4.2, c.cx + ox + 6.2, c.cz + oz - 4.2, 1.15, M.woodDark, 2.2);
    K.fence(g, c.cx + ox - 6.2, c.cz + oz - 4.2, c.cx + ox - 6.2, c.cz + oz + 4.2, 1.15, M.woodDark, 2.2);
    K.fence(g, c.cx + ox + 6.2, c.cz + oz - 4.2, c.cx + ox + 6.2, c.cz + oz + 4.2, 1.15, M.woodDark, 2.2);
    c.sg('火山口观景台 · 请勿翻越护栏', ox, oy + 2.3, oz + 4.5, 0, 12, 1.3, { tw: 1024, th: 96, bg: '#5a2a16', fg: '#ffe4b0', size: 48 });
    cyl(g, 0.07, 0.07, 1.1, c.cx + ox - 4, oy, c.cz + oz - 2.8, M.steelDark, 6);
    var tel = cyl(g, 0.11, 0.16, 1.3, c.cx + ox - 4, oy + 1.1, c.cz + oz - 2.8, M.steel, 10);
    tel.rotation.x = -0.9;
    cyl(g, 0.05, 0.05, 1.1, c.cx + ox + 4, oy, c.cz + oz - 2.8, M.steelDark, 6);
    // 火山口内溢出的白汽 + 顶端蒸汽柱（视觉上像火山在冒白汽）
    c.steam(0, 52.5, 4, 7, 7, 2.6);
    c.steam(-6, 53, -2, 4, 5, 2.2);

    // ---- 天然温泉区（岛内 (75, 65)，台地 y=41.5）----
    var tx = 75, tz = 65, ty = 41.5;
    function terracePool(lx, lz, r, mat, name) {
      var y = c.gy(lx, lz);
      cyl(g, r + 0.9, r + 1.3, 1.3, c.cx + lx, y - 0.85, c.cz + lz, M.stone, 24).receiveShadow = true;
      cyl(g, r, r, 0.2, c.cx + lx, y + 0.32, c.cz + lz, mat, 24);
      K.torusY(g, r + 0.25, 0.32, c.cx + lx, y + 0.44, c.cz + lz, M.stoneWarm, 28);
      c.steam(lx, y + 0.8, lz, 4, r * 0.5, 1.2);
      if (name) {
        cyl(g, 0.08, 0.08, 1.6, c.cx + lx, y, c.cz + lz + r + 1.6, M.woodDark, 6);
        c.sg(name, lx, y + 1.9, lz + r + 1.7, 0, 5.6, 0.85, { tw: 512, th: 96, bg: '#4a2e1a', fg: '#fff0d0', size: 46 });
      }
    }
    terracePool(tx, tz, 5.2, M.waterMilky, '天然温泉池 · 40℃');
    // 考据：小方趣生活2 第63章 火山岛：儿童戏水池木牌
    terracePool(tx + 9, tz - 5, 4.4, M.water, '儿童戏水池 · 水温适宜');
    terracePool(tx - 10, tz + 6, 4.6, M.waterMilky, null);
    // 更衣室 / 冲洗区（石+木小屋）
    var chx = tx - 9, chz = tz - 9, chy = c.gy(chx, chz);
    c.bx(9, 4.2, 6, chx, chy, chz, M.stone);
    c.bx(10, 0.45, 7, chx, chy + 4.2, chz, M.woodDark);
    c.bx(2.6, 2.6, 0.3, chx - 2, chy, chz + 3.1, M.glassWarm);
    c.sg('更衣室 · 冲洗区', chx, chy + 5.0, chz + 3.7, 0, 8, 1.2, { tw: 512, th: 96, bg: '#3a2a1c', fg: '#ffe9c0', size: 50 });
    c.coll(chx, chz, 9.2, 6.2, chy - 0.4, chy + 4.4, 'kd_hs2');
    // 温泉区四周岩石 + 蕨类
    [[62, 58, 1.4], [86, 72, 1.6], [66, 78, 1.1], [88, 58, 1.0], [58, 50, 0.9], [96, 66, 1.2]].forEach(function (p, i) { c.rock(p[0], p[1], p[2], 7100 + i); c.bush(p[0] - 1.2, p[1] + 0.8, 0.8, 7200 + i); });

    // ---- 温泉源头探秘小路（(92, 70) 一带，碎石路 + 热溪 + 岩石环抱浅潭 + 黝黑洞口）----
    c.ribbon([[74, 58], [81, 62], [88, 68], [93, 72]], 1.8, M.rockWarm, 0.07, { segs: 16 });
    var qx = 95, qz = 73, qy = c.gy(qx, qz);
    // 浅潭 + 岩石环抱
    cyl(g, 2.6, 2.9, 0.4, c.cx + qx, qy - 0.15, c.cz + qz, M.waterMilky, 18);
    [[-3.2, 0.4, 1.5], [3.0, -0.6, 1.3], [0.2, 3.4, 1.2], [-1.6, -3.2, 1.4], [2.6, 2.6, 1.0], [-3.4, -2.0, 1.1]].forEach(function (p, i) { c.rock(qx + p[0], qz + p[1], p[2], 7300 + i); });
    // 脸盆大小的黝黑洞口（涌沸泉）
    mk(g, new THREE.CylinderGeometry(0.62, 0.72, 0.3, 16), M.black, c.cx + qx - 0.4, qy + 0.12, c.cz + qz - 0.2);
    K.torusY(g, 0.72, 0.16, c.cx + qx - 0.4, qy + 0.24, c.cz + qz - 0.2, M.rockDark, 18);
    c.steam(qx - 0.4, qy + 0.5, qz - 0.2, 5, 0.7, 0.8);
    c.sg('温泉源头 · 请勿触碰沸泉', qx, qy + 2.6, qz + 4.6, 0, 10, 1.2, { tw: 768, th: 96, bg: '#5a2a16', fg: '#ffe4b0', size: 48 });
    cyl(g, 0.08, 0.08, 2.2, c.cx + qx - 4.2, qy, c.cz + qz + 4.6, M.woodDark, 6); cyl(g, 0.08, 0.08, 2.2, c.cx + qx + 4.2, qy, c.cz + qz + 4.6, M.woodDark, 6);
    // 考据：小方趣生活2 第63章 火山岛：地质步道指示牌、泉眼鹅卵石
    (function () {
      var sx2 = -40, sz2 = 62, sy2 = c.gy(sx2, sz2);
      cyl(g, 0.09, 0.09, 1.9, c.cx + sx2, sy2, c.cz + sz2, M.woodDark, 6);
      c.sg('火山地质步道 → 观测台', sx2, sy2 + 2.1, sz2, 0, 6.4, 1.0, { tw: 512, th: 96, bg: '#3a2618', fg: '#ffe2a8', size: 44 });
      for (var peb = 0; peb < 8; peb++) {
        var pa = peb * 0.78;
        c.rock(qx + Math.cos(pa) * 2.4, qz + Math.sin(pa) * 2.2, 0.4 + (peb % 3) * 0.15, 7700 + peb);
      }
    })();

    // ---- 植被：低坡森林 + 高坡稀疏针叶 ----
    var rng = U.rng(7102), n = 0;
    for (var i = 0; i < 700 && n < 110; i++) {
      var lx = -215 + rng() * 430, lz = -200 + rng() * 400;
      var rn = K.normR(c.I, lx, lz);
      if (rn > 0.86) continue;
      var h = c.gy(lx, lz);
      if (h > 42) continue;
      // 避开步道/景点
      if (Math.hypot(lx + 95, lz - 85) < 40) continue;
      if (Math.hypot(lx - 10, lz - 50) < 16) continue;
      if (Math.hypot(lx + 34, lz - 70) < 14) continue;
      if (Math.hypot(lx + 66, lz - 44) < 10) continue;
      if (Math.hypot(lx - 75, lz - 65) < 30) continue;
      if (Math.hypot(lx - 95, lz - 73) < 10) continue;
      // 远离 观测站→观景台 步道线
      var dpath = distToPath([[ -74, 72], [-58, 66], [-40, 62], [-22, 58], [-6, 54], [6, 52]], lx, lz);
      if (dpath < 4.5) continue;
      n++;
      if (h < 22) c.tree(lx, lz, 1.0 + rng() * 0.6, 7400 + i); else c.pine(lx, lz, 1.0 + rng() * 0.4, 7500 + i);
    }
    // 火山口边缘一圈岩石
    for (var k3 = 0; k3 < 9; k3++) {
      var a3 = PI * 0.35 + k3 * 0.12;
      c.rock(Math.cos(a3) * 52, Math.sin(a3) * 48 + 2, 1.6, 7600 + k3);
    }
  }
  function distToPath(pts, x, z) {
    var best = 1e9;
    for (var i = 0; i < pts.length - 1; i++) {
      var ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1];
      var dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      var t = U.clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1);
      var d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
      if (d < best) best = d;
    }
    return best;
  }

  // ============================================================
  // 6. 绿坪（平缓小草岛：野餐垫 + 帐篷露营，无高大树木）
  // ============================================================
  function buildGreen(root) {
    var c = ctx(root, 'green');
    var g = c.g;
    // 缆车木平台（岛内 (0,50)）
    var py = c.gy(0, 50) + 0.3;
    cyl(g, 9, 9.6, 0.55, c.cx, py - 0.5, c.cz + 50, M.plank, 26);
    [[-5, -3], [5, -3], [-5, 3], [5, 3]].forEach(function (p) { cyl(g, 0.22, 0.24, 4.2, c.cx + p[0], py, c.cz + 50 + p[1], M.woodDark, 8); });
    box(g, 12, 0.35, 8.4, c.cx, py + 4.2, c.cz + 50, M.roofBlue);
    c.sg('绿坪站', 0, py + 4.9, 54.4, 0, 7, 1.3, { tw: 512, th: 96, bg: '#2e6b3d', fg: '#ffffff', size: 60 });
    box(g, 0.8, 10, 0.8, c.cx - 6, py, c.cz + 46, M.steel);
    box(g, 4, 0.4, 0.4, c.cx - 6, py + 10, c.cz + 46, M.steel);
    c.coll(-6, 46, 1.1, 1.1, py - 0.3, py + 10, 'kd_mast');
    K.parts.greenStation = { x: c.cx, z: c.cz + 50, y: py, mastX: c.cx - 6, mastY: py + 10.4, mastZ: c.cz + 46 };
    // 野餐垫 × 4
    [[-14, 34, 0.4, M.pink], [10, 30, -0.3, M.yellow], [-6, 20, 0.8, M.skyBlue], [18, 40, 0.1, M.mint]].forEach(function (p) {
      var y = c.gy(p[0], p[1]);
      var mat = box(g, 3.6, 0.06, 2.8, c.cx + p[0], y + 0.05, c.cz + p[1], p[3], p[2]);
      // 野餐篮
      box(g, 0.7, 0.4, 0.5, c.cx + p[0] + 0.9, y + 0.1, c.cz + p[1], M.wood);
      sph(g, 0.22, c.cx + p[0] - 0.8, y + 0.35, c.cz + p[1] + 0.4, M.red, 8, 6);
    });
    // 考据：小方趣生活2 第64章 绿坪：三明治盒、橙汁瓶与蒲公英球
    [[-14, 34], [10, 30], [-6, 20], [18, 40]].forEach(function (p) {
      var y = c.gy(p[0], p[1]);
      box(g, 0.7, 0.18, 0.5, c.cx + p[0] + 0.9, y + 0.06, c.cz + p[1] - 0.5, M.sand);
      cyl(g, 0.13, 0.16, 0.42, c.cx + p[0] + 0.5, y + 0.08, c.cz + p[1] + 0.2, M.orange, 8);
    });
    for (var dp = 0; dp < 10; dp++) {
      var da = dp * 2.2, dr = 14 + (dp % 4) * 10;
      var dx2 = Math.cos(da) * dr, dz2 = Math.sin(da) * dr * 0.9;
      if (K.normR(c.I, dx2, dz2) > 0.84) continue;
      var dy2 = c.gy(dx2, dz2);
      cyl(g, 0.03, 0.04, 0.7, c.cx + dx2, dy2, c.cz + dz2, M.leafDark, 5);
      sph(g, 0.22, c.cx + dx2, dy2 + 0.78, c.cz + dz2, M.white, 8, 6);
    }
    // 帐篷 × 3（三角帐篷）
    function tent(lx, lz, ry, col) {
      var y = c.gy(lx, lz), t = new THREE.Group(); t.position.set(c.cx + lx, y, c.cz + lz); t.rotation.y = ry; g.add(t);
      var a = box(t, 2.6, 0.1, 3.2, -0.95, 0.95, 0, col); a.rotation.z = 0.72;
      var b = box(t, 2.6, 0.1, 3.2, 0.95, 0.95, 0, col); b.rotation.z = -0.72;
      box(t, 0.14, 1.5, 0.14, 0, 0, -1.5, M.woodDark); box(t, 0.14, 1.5, 0.14, 0, 0, 1.5, M.woodDark);
      box(t, 1.0, 1.3, 0.06, 0, 0.05, 1.62, M.dark);
      return t;
    }
    tent(-20, 14, 0.4, M.orange); tent(22, 22, -0.5, M.teal); tent(6, 12, 2.2, M.yellow);
    // 草墩 / 小野花
    for (var i = 0; i < 26; i++) {
      var a = i * 2.4, rr = 12 + (i % 5) * 9;
      var fx = Math.cos(a) * rr, fz = Math.sin(a) * rr * 0.9;
      if (K.normR(c.I, fx, fz) > 0.84) continue;
      K.flowerPatch(g, c.cx + fx, c.cz + fz, 6, 3, 8100 + i, i % 3 === 0 ? M.white : M.yellow);
    }
    // 边缘岩石
    [[-70, 20, 1.6], [66, -20, 1.4], [40, -52, 1.2], [-52, -36, 1.5], [78, 6, 1.1], [-76, -22, 1.0]].forEach(function (p, i) { c.rock(p[0], p[1], p[2], 8200 + i); });
    c.bush(-34, 44, 0.7, 8301); c.bush(34, 46, 0.7, 8302); c.bush(-44, 6, 0.8, 8303); c.bush(46, 8, 0.7, 8304);
    // 及膝深的青草丛（三片叶子一簇，随机撒满草岛）
    var grng = U.rng(8401), gm = new THREE.MeshStandardMaterial({ color: 0x6fb350, roughness: 0.95 }), gm2 = new THREE.MeshStandardMaterial({ color: 0x8bcb60, roughness: 0.95 }), gtuft = 0;
    for (var gi = 0; gi < 420 && gtuft < 170; gi++) {
      var gx = -80 + grng() * 160, gz = -70 + grng() * 150;
      if (K.normR(c.I, gx, gz) > 0.85) continue;
      if (Math.hypot(gx, gz - 50) < 11) continue;                    // 缆车平台
      if (Math.hypot(gx + 14, gz - 34) < 4 || Math.hypot(gx - 10, gz - 30) < 4 || Math.hypot(gx + 6, gz - 20) < 4 || Math.hypot(gx - 18, gz - 40) < 4) continue; // 野餐垫
      var gy0 = c.gy(gx, gz); gtuft++;
      for (var bl = 0; bl < 3; bl++) {
        var ba = bl * 2.1 + grng() * 0.6, lean = 0.16 + grng() * 0.14;
        var blade = cone(g, 0.16, 0.95 + grng() * 0.45, c.cx + gx + Math.cos(ba) * 0.16, gy0 - 0.06, c.cz + gz + Math.sin(ba) * 0.16, bl % 2 ? gm2 : gm, 4);
        blade.rotation.z = Math.cos(ba) * lean; blade.rotation.x = Math.sin(ba) * lean;
      }
    }
  }

  // ============================================================
  // 7. 风味岛（木码头 + 深色石板步行街 + 8 个摊档 + 活动中心 + 木质观景平台）
  // ============================================================
  function buildFood(root) {
    var c = ctx(root, 'food');
    var g = c.g;
    // ---- 木码头（岛内 (-10,-70) → (-10,-104)）----
    var dx = -10, z0 = -72, z1 = -106, deckY = 0.55;
    box(g, 6.5, 0.3, z0 - z1, c.cx + dx, deckY - 0.3, c.cz + (z0 + z1) / 2, M.plank);
    for (var z = z1 + 4; z <= z0; z += 7) {
      box(g, 0.45, 3.2, 0.45, c.cx + dx - 3.0, deckY - 3.2, c.cz + z, M.woodDark); box(g, 0.45, 3.2, 0.45, c.cx + dx + 3.0, deckY - 3.2, c.cz + z, M.woodDark);
      K.fence(g, c.cx + dx - 3.1, c.cz + z - 3.4, c.cx + dx - 3.1, c.cz + z + 3.4, 1.05, M.wood, 3.4);
      K.fence(g, c.cx + dx + 3.1, c.cz + z - 3.4, c.cx + dx + 3.1, c.cz + z + 3.4, 1.05, M.wood, 3.4);
    }
    K.collBox(c.cx + dx, c.cz + (z0 + z1) / 2, 6.5, z0 - z1 + 2, deckY - 1.2, deckY, 'kd_pier');
    // 码头牌坊（木）
    [[-4, 1], [4, 1]].forEach(function (p) { box(g, 0.45, 4.0, 0.45, c.cx + dx + p[0], deckY, c.cz + z0 - 3, M.woodDark); });
    box(g, 9.6, 0.4, 1.6, c.cx + dx, deckY + 4.0, c.cz + z0 - 3, M.woodDark);
    c.sg('风味岛码头', dx, deckY + 5.05, z0 - 2.2, 0, 8, 1.4, { tw: 512, th: 96, bg: '#5a3418', fg: '#ffe9b8', size: 62 });
    [[-8, -80], [6, -88], [-12, -96], [8, -100]].forEach(function (p, i) { c.palm(p[0], p[1], 1.0, 9100 + i); });
    // 码头旁渔船
    var fb = new THREE.Group(); fb.position.set(c.cx + dx + 9, K.SEA, c.cz - 92); g.add(fb);
    box(fb, 3.4, 1.2, 9, 0, 0.1, 0, M.wood);
    box(fb, 3.6, 0.25, 9.2, 0, 1.3, 0, M.teak);
    box(fb, 2.2, 1.5, 2.4, 0, 1.5, -1.2, M.white);
    box(fb, 2.6, 0.2, 2.8, 0, 3.0, -1.2, M.roofBlue);

    // ---- 深色石板步行街（从码头一路往南到观景平台）----
    for (var seg = 0; seg < 11; seg++) {
      var zz = -66 + seg * 11.4;
      var py = c.gy(-8 + seg * 0.3, zz);
      box(g, 8.2 + (seg % 2) * 0.8, 0.14, 11.6, c.cx - 8 + seg * 0.4, py - 0.02, c.cz + zz, M.pathSlate).receiveShadow = true;
    }
    // 石板路两边白线石
    for (var k = 0; k < 12; k++) { box(g, 0.5, 0.1, 0.5, c.cx - 12.4 + k * 0.4, c.gy(-12, -64 + k * 11) + 0.1, c.cz - 64 + k * 11, M.white); box(g, 0.5, 0.1, 0.5, c.cx - 3.4 + k * 0.4, c.gy(-4, -64 + k * 11) + 0.1, c.cz - 64 + k * 11, M.white); }

    // ---- 8 个摊档（两侧各 4 个）----
    var stalls = [
      { n: '火焰豪斯 · 火山烤鱿鱼', col: M.red, bg: '#8a2a1e', fg: '#ffe6b0', fire: true },
      { n: '糖罐子 · 琥珀椰奶冻', col: M.yellow, bg: '#7a5a1e', fg: '#fff3d0' },
      { n: '浪花冰室 · 彩虹冰沙', col: M.skyBlue, bg: '#1b4f78', fg: '#e8f7ff', wave: true },
      { n: '椰子糯米糍', col: M.mint, bg: '#3d6a4a', fg: '#f4fff0' },
      { n: '鲜榨甘蔗汁', col: M.green, bg: '#2f6a3a', fg: '#f4ffe8' },
      { n: '手工鱼糕', col: M.teal, bg: '#1d5a66', fg: '#ffffff' },
      { n: '隐士居酒屋 · 海胆甘露', col: M.violet, bg: '#3a2c58', fg: '#ffe9c0' },
      { n: '芒果糯米饭', col: M.orange, bg: '#8a5a1a', fg: '#fff3d0' }
    ];
    stalls.forEach(function (s, i) {
      var left = i % 2 === 0;                       // 左列（西）/ 右列（东）
      var row = Math.floor(i / 2);
      var lx = left ? -19.5 : 5.2, lz = -56 + row * 20;
      var y = c.gy(lx, lz);
      var ry = left ? PI / 2 : -PI / 2;             // 面朝街心
      var t = new THREE.Group(); t.position.set(c.cx + lx, y, c.cz + lz); t.rotation.y = ry; g.add(t);
      // 摊车/柜台（本地坐标：+z 朝街）
      box(t, 6.6, 1.1, 3.0, 0, 0, 0, M.wood);
      box(t, 6.9, 0.16, 3.3, 0, 1.1, 0, M.teak);
      box(t, 6.6, 0.85, 0.18, 0, 0, 1.55, M.woodDark);
      box(t, 6.0, 0.06, 2.2, 0, 1.28, 0.1, M.stone);            // 台面
      [[-3.1, -1.3], [3.1, -1.3], [-3.1, 1.3], [3.1, 1.3]].forEach(function (p) { box(t, 0.14, 2.7, 0.14, p[0], 1.1, p[1], M.woodDark); });
      var aw = box(t, 7.4, 0.16, 3.9, 0, 3.75, 0.1, s.col); aw.rotation.x = 0.14;
      box(t, 7.0, 0.95, 0.18, 0, 2.72, 1.9, s.col);               // 招牌底板
      var tex = XF.world.mats.textTexture(s.n, { w: 768, h: 112, bg: s.bg, fg: s.fg, size: 54 });
      var sg2 = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 0.95), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      sg2.position.set(0, 3.24, 1.99); t.add(sg2); sg2.userData.noMerge = true;
      // 摊档小装饰
      if (s.fire) {
        // 铁板 + 火焰表演（橙红锥形火苗）
        box(t, 2.4, 0.16, 1.2, -1.4, 1.3, 0.4, M.black);
        var fl = cone(t, 0.55, 1.3, -1.4, 1.45, 0.4, M.orange, 7);
        var fl2 = cone(t, 0.34, 0.9, -1.2, 1.5, 0.25, M.yellow, 6);
        K.noMerge(fl); K.noMerge(fl2);
        K.animated.push({ m: fl, kind: 'flick', tick: (function (m, base) { return function (dt, t2) { m.scale.y = 1 + Math.sin(t2 * 7 + base) * 0.3; m.scale.x = 1 + Math.sin(t2 * 9 + base) * 0.15; }; })(fl, i) });
        // 烤鱿鱼串
        for (var q = 0; q < 4; q++) box(t, 0.1, 0.1, 1.0, -0.4 + q * 0.5, 1.42, 0.4, M.rockWarm);
        sph(t, 0.34, -2.6, 1.9, 0.4, M.rockWarm, 8, 6);         // 光头大叔（浅蓝身体 + 光头）
      } else if (s.wave) {
        // LED 蓝浪门面
        var wv = box(t, 6.2, 0.22, 0.1, 0, 2.05, 1.95, M.neonBlue); wv.userData.noMerge = true;
        for (var w2 = 0; w2 < 4; w2++) { var arc = mk(t, new THREE.TorusGeometry(0.75, 0.08, 6, 14, PI), M.neonCyan, -2.2 + w2 * 1.5, 1.0, 1.85); arc.userData.noMerge = true; }
        // 高脚杯彩虹冰沙
        [[-1.8, [M.pink, M.yellow, M.teal]], [-0.6, [M.teal, M.purple, M.yellow]], [0.6, [M.orange, M.pink, M.skyBlue]]].forEach(function (g2) {
          cyl(t, 0.1, 0.16, 0.4, g2[0], 1.3, 0.5, M.chrome, 8);
          g2[1].forEach(function (mm, k2) { cyl(t, 0.3 - k2 * 0.05, 0.3 - k2 * 0.05, 0.3, g2[0], 1.7 + k2 * 0.3, 0.5, mm, 10); });
        });
      } else if (i === 1) {
        // 考据：小方趣生活2 第61章 糖罐子：橱窗棒棒糖 + 马卡龙
        for (var lp = 0; lp < 4; lp++) {
          cyl(t, 0.03, 0.03, 0.7, -1.9 + lp * 1.2, 1.3, 0.5, M.white, 5);
          sph(t, 0.22, -1.9 + lp * 1.2, 1.75, 0.5, [M.pink, M.yellow, M.teal, M.purple][lp], 8, 6);
        }
        for (var mk2 = 0; mk2 < 3; mk2++) {
          cyl(t, 0.3, 0.3, 0.14, 1.6, 1.3 + mk2 * 0.16, 0.4, [M.pink, M.yellow, M.teal][mk2], 10);
        }
      } else {
        // 食材/蒸笼点缀
        for (var d = 0; d < 3; d++) cyl(t, 0.5, 0.5, 0.3, -1.8 + d * 1.2, 1.3, 0.4, d === 1 ? M.white : M.rockWarm, 12);
      }
      // 摊前高脚凳 × 2
      [-1.4, 1.2].forEach(function (ox) { cyl(t, 0.3, 0.3, 0.08, ox, 0.62, 2.6, M.red, 10); cyl(t, 0.07, 0.1, 0.62, ox, 0, 2.6, M.steelDark, 6); });
      c.coll(lx + (left ? -0.4 : 0.4), lz, 3.4, 7.0, y - 0.4, y + 3.9, 'kd_stall');
    });

    // ---- 灯笼串 / 夜市串灯（横跨街道上空）----
    for (var lz2 = -58; lz2 <= 38; lz2 += 16) {
      var y1 = c.gy(-12, lz2) + 4.4, x1 = c.cx - 12, x2 = c.cx - 2.4;
      box(g, 10.4, 0.07, 0.07, (x1 + x2) / 2, y1, c.cz + lz2, M.woodDark);
      for (var b = 0; b < 6; b++) {
        var bx2 = x1 + 1 + b * 1.65;
        sph(g, 0.3, bx2, y1 - 0.4, c.cz + lz2, [M.neonWarm, M.neonPink, M.red, M.yellow][b % 4], 8, 6);
      }
    }
    for (var lz3 = -46; lz3 <= 30; lz3 += 19) { K.lamp(g, c.cx - 13.4, c.cz + lz3, 3.4, M.neonWarm); K.lamp(g, c.cx - 2.6, c.cz + lz3 + 9.5, 3.4, M.neonWarm); }

    // ---- 活动中心（岛内 (25,45)：美食地图）----
    var ax = 25, az = 45, ay = c.gy(ax, az);
    c.bx(15, 5.0, 10, ax, ay, az, M.cream);
    c.bx(16.4, 0.5, 11.4, ax, ay + 5.0, az, M.woodDark);
    c.bx(4.4, 2.8, 0.3, ax - 3.4, ay, az - 5.1, M.glassWarm);
    // 美食地图大看板（面朝西）
    c.bx(0.35, 3.4, 6.4, ax - 8.0, ay + 0.6, az, M.teak);
    var mapTex = XF.world.mats.textTexture('风味岛美食地图', { w: 512, h: 384, bg: '#f6ecd2', fg: '#5a3418', size: 46 });
    var mp = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.0), new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false }));
    mp.position.set(c.cx + ax - 8.22, ay + 2.3, c.cz + az); mp.rotation.y = -PI / 2; g.add(mp); mp.userData.noMerge = true;
    cyl(g, 0.1, 0.1, 0.6, c.cx + ax - 8.0, ay, c.cz + az - 2.8, M.woodDark, 6); cyl(g, 0.1, 0.1, 0.6, c.cx + ax - 8.0, ay, c.cz + az + 2.8, M.woodDark, 6);
    c.sg('风味岛活动中心 · 美食地图', ax, ay + 6.0, az - 5.6, PI, 14, 1.6, { tw: 1024, th: 112, bg: '#5a3418', fg: '#ffe9b8', size: 56 });
    c.coll(ax, az, 15.2, 10.2, ay - 0.4, ay + 5.2, 'kd_activity');

    // ---- 木质观景平台（岛内 (0,66)：长椅 + 地灯，望向南方海面）----
    var vx = 2, vz = 64, vy = c.gy(vx, vz);
    c.bx(22, 0.55, 12, vx, vy - 0.2, vz, M.plank).receiveShadow = true;
    c.bx(22, 0.08, 12, vx, vy + 0.35, vz, M.teak);
    K.fence(g, c.cx + vx - 11, c.cz + vz + 6, c.cx + vx + 11, c.cz + vz + 6, 1.05, M.wood, 2.75);
    K.fence(g, c.cx + vx - 11, c.cz + vz + 6, c.cx + vx - 11, c.cz + vz - 6, 1.05, M.wood, 3);
    K.fence(g, c.cx + vx + 11, c.cz + vz + 6, c.cx + vx + 11, c.cz + vz - 6, 1.05, M.wood, 3);
    [-6, 0, 6].forEach(function (ox, k) {
      var bx3 = c.cx + vx + ox, bz3 = c.cz + vz + 4.4;
      box(g, 3.0, 0.14, 0.7, bx3, vy + 0.95, bz3, M.teak); box(g, 3.0, 0.6, 0.12, bx3, vy + 1.05, bz3 - 0.36, M.teak);
      box(g, 0.14, 0.52, 0.6, bx3 - 1.3, vy + 0.43, bz3, M.steelDark); box(g, 0.14, 0.52, 0.6, bx3 + 1.3, vy + 0.43, bz3, M.steelDark);
      sph(g, 0.2, bx3 + 1.9, vy + 0.62, bz3 - 0.2, M.neonWarm, 8, 6);
    });
    [[-9.5, 5], [9.5, 5], [-9.5, -4], [9.5, -4]].forEach(function (p) { cyl(g, 0.06, 0.06, 1.2, c.cx + vx + p[0], vy + 0.4, c.cz + vz + p[1], M.steelDark, 6); sph(g, 0.26, c.cx + vx + p[0], vy + 1.75, c.cz + vz + p[1], M.neonWarm, 8, 6); });
    c.sg('风味岛观景平台', vx, vy + 3.3, vz - 6.2, PI, 11, 1.4, { tw: 768, th: 112, bg: '#1b4f6a', fg: '#ffffff', size: 54 });
    cyl(g, 0.12, 0.12, 2.8, c.cx + vx - 5.6, vy, c.cz + vz - 6.2, M.woodDark, 8); cyl(g, 0.12, 0.12,2.8, c.cx + vx + 5.6, vy, c.cz + vz - 6.2, M.woodDark, 8);
    K.collBox(c.cx + vx, c.cz + vz, 22, 12, vy - 0.3, vy + 0.45, 'platform');
    // 考据：小方趣生活2 第61章 观景台南面海面：金色反光条
    for (var gr = 0; gr < 3; gr++) {
      var strip = box(g, 16 - gr * 3, 0.02, 0.7, c.cx + vx, K.SEA + 0.05, c.cz + vz + 8 + gr * 3.2, M.gold);
      strip.userData.noMerge = true;
    }
    // 观景台旁椰子树 / 石头
    [[-18, 56, 1.1, 9201], [20, 56, 1.05, 9202], [-22, 40, 1.0, 9203], [40, 30, 1.0, 9204], [-36, 10, 1.05, 9205], [38, -8, 0.95, 9206], [-42, -30, 1.0, 9207], [40, -46, 1.05, 9208]].forEach(function (p) { c.palm(p[0], p[1], p[2], p[3]); });
    [[-70, 30, 1.6], [70, 20, 1.3], [-60, -30, 1.2], [64, -22, 1.4], [-30, 62, 1.0], [40, 60, 1.2]].forEach(function (p, i) { c.rock(p[0], p[1], p[2], 9300 + i); });
    // 棕榈林 + 灌木
    [[-52, 44], [-60, 12], [58, 8], [50, -36], [-48, -50]].forEach(function (p, i) { c.tree(p[0], p[1], 1.25, 9400 + i); c.bush(p[0] + 4, p[1] + 2, 1.0, 9500 + i); });
  }

  // ============================================================
  // 8. 欢乐岛（滑滑梯岛：彩色滑梯 + 充气戏水设施 + 泳池）
  // ============================================================
  function buildHappy(root) {
    var c = ctx(root, 'happy');
    var g = c.g;
    // ---- 缆车站（岛内 (-100,-62)）----
    var sty = c.gy(-100, -62);
    c.bx(15, 5.2, 11, -100, sty, -62, M.white);
    c.bx(16.4, 0.5, 12.4, -100, sty + 5.2, -62, M.roofBlue);
    c.bx(9, 3.0, 0.3, -100, sty + 1.4, -56.3, M.glassDark);
    c.sg('欢乐岛站', -100, sty + 6.4, -55.4, 0, 10, 1.6, { tw: 512, th: 96, bg: '#c8452e', fg: '#fff6dc', size: 62 });
    c.coll(-100, -62, 15.2, 11.2, sty - 0.4, sty + 5.4, 'kd_happy_st');
    box(g, 0.9, 11, 0.9, c.cx - 104, sty + 5.2, c.cz - 66, M.steel);
    box(g, 4.6, 0.4, 0.4, c.cx - 104, sty + 16.2, c.cz - 66, M.steel);
    K.parts.happyStation = { x: c.cx - 100, z: c.cz - 62, y: sty, mastX: c.cx - 104, mastY: sty + 16.5, mastZ: c.cz - 66 };

    // ---- 大泳池（岛内中心 (0,6) 附近）----
    var wy = c.gy(0, 6);
    c.bx(46, 0.22, 30, 0, wy + 0.02, 6, M.water);
    c.bx(48.6, 0.42, 1.5, 0, wy - 0.08, 6 - 15.6, M.white); c.bx(48.6, 0.42, 1.5, 0, wy - 0.08, 6 + 15.6, M.white);
    c.bx(1.5, 0.42, 30, -24.3, wy - 0.08, 6, M.white); c.bx(1.5, 0.42, 30, 24.3, wy - 0.08, 6, M.white);
    // 泳池里漂着的充气圈 / 浮床
    [[-14, 2, M.pink], [-4, 12, M.yellow], [8, -2, M.teal], [16, 12, M.orange], [0, 0, M.purple]].forEach(function (p, i) {
      K.torusY(g, 0.95, 0.34, c.cx + p[0], wy + 0.36, c.cz + p[1], p[2], 18);
      if (i % 2 === 0) box(g, 2.2, 0.12, 1.1, c.cx + p[0] + 2.6, wy + 0.3, c.cz + p[1] - 1.6, i ? M.skyBlue : M.white, 0.4);
    });

    // ---- 喷水蘑菇 × 4 + 喷水拱门 ----
    [[-8, 8, M.red], [6, 10, M.yellow], [-16, 12, M.pink], [14, 3, M.purple]].forEach(function (p, i) {
      cyl(g, 0.26, 0.34, 2.0, c.cx + p[0], wy + 0.2, c.cz + p[1], M.white, 8);
      cone(g, 2.2, 1.3, c.cx + p[0], wy + 2.2, c.cz + p[1], p[2], 12);
      sph(g, 0.5, c.cx + p[0], wy + 3.5, c.cz + p[1], M.water, 8, 6);
      for (var d = 0; d < 6; d++) { var a = d * 1.05; sph(g, 0.16, c.cx + p[0] + Math.cos(a) * 2.2, wy + 2.05, c.cz + p[1] + Math.sin(a) * 2.2, M.water, 6, 5); }
    });
    [M.pink, M.yellow, M.teal].forEach(function (mm, i) {
      var arc = mk(g, new THREE.TorusGeometry(4.4, 0.42, 8, 22, PI), mm, c.cx - 12 + i * 12, wy + 0.9, c.cz + 21.5 - (i % 2) * 3);
      arc.rotation.y = 0;
    });
    // 水上攀爬架 / 充气城堡（充气戏水设施）
    var ib = new THREE.Group(); ib.position.set(c.cx - 6, wy + 0.2, c.cz - 22); g.add(ib);
    box(ib, 12, 1.0, 8, 0, 0, 0, M.orange); box(ib, 11, 1.2, 7, 0, 1.0, 0, M.yellow);
    [[-5, -3.4, M.red], [5, -3.4, M.red], [-5, 3.4, M.purple], [5, 3.4, M.purple]].forEach(function (p) { box(ib, 1.6, 4.4, 1.6, p[0], 0, p[1], p[2]); cone(ib, 1.2, 1.2, p[0], 4.4, p[1], p[2], 4).rotation.y = PI / 4; });
    box(ib, 4, 0.5, 6, 3, 2.2, 0, M.pink).rotation.z = -0.6;
    c.sg('欢乐岛水上乐园', -6, wy + 5.6, -18.2, 0, 16, 1.8, { tw: 768, th: 112, bg: '#c8452e', fg: '#fff6dc', size: 66 });
    c.coll(-6, -22, 12.4, 8.4, wy - 0.3, wy + 3.2, 'kd_bouncy');

    // ---- 滑梯群塔（岛内 (-38,-28)，最高 9.2m）----
    var sx = -38, sz = -28, sy = c.gy(sx, sz);
    function slideTower(lx, lz, h, col) {
      box(g, 5.6, h, 5.6, c.cx + lx, sy, c.cz + lz, M.white);
      box(g, 6.2, 0.4, 6.2, c.cx + lx, sy + h, c.cz + lz, col);
      for (var f = 1; f < h / 2.4; f++) box(g, 6.0, 0.3, 6.0, c.cx + lx, sy + f * 2.4, c.cz + lz, col);
      cone(g, 3.4, 2.6, c.cx + lx, sy + h + 0.4, c.cz + lz, col, 4).rotation.y = PI / 4;
      box(g, 0.1, 1.4, 0.1, c.cx + lx, sy + h + 3.0, c.cz + lz, M.white);
      box(g, 1.0, 0.6, 0.05, c.cx + lx + 0.5, sy + h + 3.6, c.cz + lz, col);
    }
    slideTower(sx, sz, 9.2, M.pink);
    slideTower(sx + 8, sz + 4, 7.4, M.teal);
    // 螺旋滑梯管 × 4（彩色）
    function slide(pts, col, r, turns) {
      var cv = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(c.cx + p[0], sy + p[1], c.cz + p[2]); }));
      var tube = mk(g, new THREE.TubeGeometry(cv, 46, r || 0.62, 9, false), col);
      tube.userData.noMerge = true; return tube;
    }
    slide([[sx, 8.8, sz], [sx - 4, 8.0, sz + 4], [sx - 8, 6.0, sz + 9], [sx - 12, 3.2, sz + 13], [sx - 14, 1.4, sz + 16], [sx - 13, 0.5, sz + 18]], M.pink);
    slide([[sx + 8, 7.0, sz + 4], [sx + 12, 6.2, sz + 8], [sx + 15, 4.2, sz + 12], [sx + 16, 2.2, sz + 15], [sx + 15, 0.6, sz + 17]], M.teal);
    // 直滑梯（黄）
    var st = box(g, 1.5, 0.3, 15, c.cx + sx + 4, sy + 4.6, c.cz + sz + 11, M.yellow);
    st.rotation.x = 0.42;
    // 楼梯
    for (var s2 = 0; s2 < 8; s2++) box(g, 2.2, 0.25, 0.7, c.cx + sx + 3.2, sy + s2 * 0.85, c.cz + sz - 3.6 - s2 * 0.55, M.steel);
    c.sg('滑滑梯岛 · 水滑梯塔', sx + 2, sy + 12.6, sz + 3.4, 0, 13, 1.6, { tw: 768, th: 112, bg: '#1b6c8a', fg: '#ffffff', size: 58 });
    c.coll(sx, sz, 5.8, 5.8, sy - 0.4, sy + 9.6, 'kd_slide');
    c.coll(sx + 8, sz + 4, 5.8, 5.8, sy - 0.4, sy + 7.8, 'kd_slide');

    // ---- 休息区（岛内 (58,38)：躺椅 + 遮阳伞 + 小食亭）----
    var ky = c.gy(58, 38);
    c.bx(10, 4.2, 7, 58, ky, 40, M.cream);
    c.bx(11.4, 0.4, 8.4, 58, ky + 4.2, 40, M.red);
    c.bx(6, 2.4, 0.3, 58, ky + 1.2, 43.6, M.teal);
    c.sg('欢乐小食 · 冰饮', 58, ky + 5.0, 44.2, 0, 9, 1.3, { tw: 512, th: 96, bg: '#b8452e', fg: '#fff3d6', size: 54 });
    c.coll(58, 40, 10.2, 7.2, ky - 0.4, ky + 4.4, 'kd_snack');
    [[40, 34, 0.4, M.pink], [45, 34, 0.4, M.yellow], [50, 34, 0.4, M.teal], [40, 28, 0.1, M.skyBlue], [45, 28, 0.1, M.orange], [50, 28, 0.1, M.mint]].forEach(function (p) {
      K.lounger(g, c.cx + p[0], c.cz + p[1], p[2], p[3]);
    });
    [[42.5, 32, 0.4, M.red], [47.5, 32, 0.4, M.teal], [52.5, 32, 0.4, M.yellow], [42.5, 26, 0.1, M.pink], [47.5, 26, 0.1, M.blue], [52.5, 26, 0.1, M.orange]].forEach(function (p) {
      K.umbrella(g, c.cx + p[0], c.cz + p[1], p[3]);
    });
    // 彩旗 + 围栏
    for (var flag = 0; flag < 16; flag++) {
      var fa = flag / 16 * TAU, fx = Math.cos(fa) * 56, fz = 6 + Math.sin(fa) * 44;
      box(g, 0.5, 0.34, 0.06, c.cx + fx, c.gy(fx, fz) + 2.2, c.cz + fz, [M.pink, M.yellow, M.teal, M.blue][flag % 4], -fa);
    }
    [[-52, 34, 1.1, 10101], [50, 16, 1.0, 10102], [-48, -18, 1.05, 10103], [48, -26, 1.1, 10104], [-62, 8, 0.95, 10105], [66, -6, 1.0, 10106], [-20, 48, 1.0, 10107], [24, 52, 1.0, 10108]].forEach(function (p) { c.palm(p[0], p[1], p[2], p[3]); });
    [[-70, 46, 1.5], [74, 30, 1.4], [-64, -40, 1.3], [72, -44, 1.6], [10, 54, 1.2], [-30, -56, 1.4]].forEach(function (p, i) { c.rock(p[0], p[1], p[2], 10200 + i); });
    [[-72, 20, 1.0], [70, 8, 0.9], [-60, -30, 1.1], [-16, 50, 0.9], [36, 50, 1.0]].forEach(function (p, i) { c.bush(p[0], p[1], p[2], 10300 + i); });
  }

  // ============================================================
  // 9. 探险岛（密林 + 树屋 + 高空索道）
  // ============================================================
  function buildExplore(root) {
    var c = ctx(root, 'explore');
    var g = c.g;
    // ---- 缆车站（岛内 (-100, 10)）----
    var sty = c.gy(-100, 10);
    c.pad(16, 12, -100, 10, 0.4, M.plank);
    [[-7, -4.5], [7, -4.5], [-7, 4.5], [7, 4.5]].forEach(function (p) { cyl(g, 0.26, 0.28, 4.6, c.cx - 100 + p[0], sty + 0.4, c.cz + 10 + p[1], M.woodDark, 8); });
    box(g, 17, 0.4, 13, c.cx - 100, sty + 5.0, c.cz + 10, M.teal);
    c.sg('探险岛站', -100, sty + 6.0, 16.8, 0, 9, 1.6, { tw: 512, th: 96, bg: '#234d2a', fg: '#f4ffe8', size: 62 });
    box(g, 0.9, 11, 0.9, c.cx - 106, sty + 0.4, c.cz + 4, M.steelDark);
    box(g, 4.6, 0.4, 0.4, c.cx - 106, sty + 11.2, c.cz + 4, M.steelDark);
    c.coll(-106, 4, 1.2, 1.2, sty + 0.1, sty + 11.2, 'kd_mast');
    K.parts.exploreStation = { x: c.cx - 100, z: c.cz + 10, y: sty + 0.4, mastX: c.cx - 106, mastY: sty + 11.5, mastZ: c.cz + 4 };

    // ---- 树屋（A：岛内 (-45,-30) 高 4.0；B：(50,35) 高 3.5）----
    function treeHouse(lx, lz, baseY, s, col) {
      var gx = c.cx + lx, gz = c.cz + lz;
      // 大树
      cyl(g, 1.5 * s, 2.2 * s, baseY + 3.2, gx, baseY - 0.4, gz, M.trunk, 12);
      for (var r = 0; r < 3; r++) { var br = cyl(g, 0.45 * s, 0.7 * s, 4.5, gx + Math.cos(r * 2.1) * 2.6, baseY + 3.4, gz + Math.sin(r * 2.1) * 2.6, M.trunk, 7); br.rotation.z = Math.cos(r * 2.1) * 0.72; br.rotation.x = -Math.sin(r * 2.1) * 0.72; }
      // 树冠
      sph(g, 5.2 * s, gx, baseY + 10.2, gz, M.leafDark, 12, 9).scale.y = 0.72;
      sph(g, 3.8 * s, gx + 3.2, baseY + 8.6, gz + 1.4, M.leaf, 10, 8).scale.y = 0.72;
      sph(g, 3.6 * s, gx - 3.0, baseY + 8.8, gz - 1.8, M.leaf2, 10, 8).scale.y = 0.72;
      // 木平台 + 小屋
      var py = baseY + 5.0;
      cyl(g, 4.6 * s, 4.6 * s, 0.3, gx, py, gz, M.plank, 20).receiveShadow = true;
      K.torusY(g, 4.5 * s, 0.14, gx, py + 1.5, gz, M.woodDark, 22);
      for (var p2 = 0; p2 < 8; p2++) { var pa = p2 * PI / 4; box(g, 0.16, 1.6, 0.16, gx + Math.cos(pa) * 4.4 * s, py, gz + Math.sin(pa) * 4.4 * s, M.woodDark); }
      box(g, 4.2, 3.0, 4.0, gx - 0.6, py + 0.15, gz - 0.4, M.wood);
      box(g, 4.8, 0.4, 4.6, gx - 0.6, py + 3.15, gz - 0.4, col || M.greenDark);
      cone(g, 3.6, 2.2, gx - 0.6, py + 3.55, gz - 0.4, col || M.greenDark, 4).rotation.y = PI / 4;
      box(g, 1.2, 1.9, 0.2, gx + 1.0, py + 0.2, gz + 1.2, M.dark, -0.4);
      // 绳梯（从平台垂到地面）
      for (var lad = 0; lad < 7; lad++) box(g, 1.0, 0.1, 0.16, gx + 2.6, py - 0.4 - lad * 0.62, gz + 3.6, M.teak);
      box(g, 0.1, 5.0, 0.1, gx + 2.1, py - 4.6, gz + 3.6, M.woodDark); box(g, 0.1, 5.0, 0.1, gx + 3.1, py - 4.6, gz + 3.6, M.woodDark);
      c.coll(lx, lz, 3.4 * s, 3.4 * s, baseY - 0.4, baseY + 8, 'kd_tree');
      return { x: gx, z: gz, topY: py + 0.3 };
    }
    var thA = treeHouse(-45, -30, 4.0, 1.05, M.greenDark);
    var thB = treeHouse(50, 35, 3.5, 0.95, M.teal);
    c.sg('树屋 A', -45, 4.0 + 13.2, -30 + 6.2, 0, 6, 1.2, { tw: 384, th: 96, bg: '#3a2a1a', fg: '#ffe9c4', size: 56 });
    c.sg('树屋 B', 50, 3.5 + 12.6, 35 + 6.0, 0, 6, 1.2, { tw: 384, th: 96, bg: '#3a2a1a', fg: '#ffe9c4', size: 56 });

    // ---- 高空索道（塔 A：(-52,-30) 顶 13m ；塔 B：(56,32) 顶 11.5m）----
    function zipTower(lx, lz, h, name) {
      var y = c.gy(lx, lz), gx = c.cx + lx, gz = c.cz + lz;
      [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(function (p) { box(g, 0.34, h, 0.34, gx + p[0], y, gz + p[1], M.woodDark); });
      for (var lv = 1; lv <= Math.floor(h / 3); lv++) {
        box(g, 2.9, 0.2, 0.2, gx, y + lv * 3, gz - 1.2, M.woodDark); box(g, 2.9, 0.2, 0.2, gx, y + lv * 3, gz + 1.2, M.woodDark);
        box(g, 0.2, 0.2, 2.9, gx - 1.2, y + lv * 3, gz, M.woodDark); box(g, 0.2, 0.2, 2.9, gx + 1.2, y + lv * 3, gz, M.woodDark);
        var br = box(g, 3.2, 0.16, 0.16, gx, y + lv * 3 - 1.3, gz - 1.2, M.wood); br.rotation.z = 0.7;
      }
      box(g, 3.4, 0.35, 3.4, gx, y + h, gz, M.plank);
      box(g, 3.0, 0.9, 0.14, gx, y + h + 0.35, gz + 1.6, M.woodDark); box(g, 3.0, 0.9, 0.14, gx, y + h + 0.35, gz - 1.6, M.woodDark);
      c.sg(name, lx, y + h + 2.2, lz + 2.2, 0, 4.6, 0.95, { tw: 384, th: 96, bg: '#3a2a1a', fg: '#ffe9c4', size: 50 });
      c.coll(lx, lz, 3.0, 3.0, y - 0.4, y + h, 'kd_zip');
      return { x: gx, y: y + h + 0.4, z: gz };
    }
    var zA = zipTower(-52, -30, 13, '索道塔 A'), zB = zipTower(56, 32, 11.5, '索道塔 B');
    // 主索（两根钢缆，略下垂）+ 吊着的滑轮
    function cable(a, b, sag) {
      var pts = [];
      for (var i = 0; i <= 12; i++) {
        var t = i / 12;
        pts.push(new THREE.Vector3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * PI) * sag, a.z + (b.z - a.z) * t));
      }
      var cv = new THREE.CatmullRomCurve3(pts);
      var m = mk(g, new THREE.TubeGeometry(cv, 22, 0.07, 5, false), M.steelDark); m.userData.noMerge = true; return cv;
    }
    var cvA = cable({ x: zA.x - 0.7, y: zA.y, z: zA.z }, { x: zB.x - 0.7, y: zB.y, z: zB.z }, 1.8);
    cable({ x: zA.x + 0.7, y: zA.y, z: zA.z }, { x: zB.x + 0.7, y: zB.y, z: zB.z }, 1.8);
    var tb = new THREE.Group(); g.add(tb);
    box(tb, 0.9, 0.14, 0.3, 0, 0, 0, M.steelDark); box(tb, 0.3, 0.7, 0.3, 0, -0.1, 0, M.yellow);
    box(tb, 0.7, 0.12, 0.7, 0, -0.8, 0, M.wood);
    K.noMerge(tb);
    K.parts.zip = { cv: cvA, crate: tb, cx: c.cx, cz: c.cz };
    c.sg('高空索道', -2, zA.y - 2.2, 0, 0, 8, 1.4, { tw: 512, th: 96, bg: '#234d2a', fg: '#f4ffe8', size: 58 });

    // ---- 小径 + 营地（帐篷、篝火、木箱）----
    c.ribbon([[-90, 12], [-78, 6], [-66, -6], [-56, -20], [-48, -26]], 2.2, M.wood, 0.08, { segs: 24 });
    c.ribbon([[-48, -26], [-30, -20], [-8, -8], [14, 4], [34, 18], [46, 30]], 2.2, M.wood, 0.08, { segs: 30 });
    c.ribbon([[-66, -6], [-40, 2], [-16, 12], [6, 22], [30, 32], [44, 36]], 1.8, M.pathSlate, 0.08, { segs: 30 });
    // 营地（岛内 (0,18)）
    var cyy = c.gy(0, 18);
    [[-3, 16, 0.5, M.orange], [3.5, 20, -0.4, M.green]].forEach(function (p) {
      var y = c.gy(p[0], p[1]); var t = new THREE.Group(); t.position.set(c.cx + p[0], y, c.cz + p[1]); t.rotation.y = p[2]; g.add(t);
      var a1 = box(t, 2.4, 0.1, 3.0, -0.85, 0.88, 0, p[3]); a1.rotation.z = 0.72;
      var a2 = box(t, 2.4, 0.1, 3.0, 0.85, 0.88, 0, p[3]); a2.rotation.z = -0.72;
      box(t, 0.12, 1.4, 0.12, 0, 0, -1.4, M.woodDark); box(t, 0.12, 1.4, 0.12, 0, 0, 1.4, M.woodDark);
    });
    // 篝火
    for (var f2 = 0; f2 < 8; f2++) { var fa2 = f2 * PI / 4; c.dodec(0.36, 0 + Math.cos(fa2) * 1.3, cyy, 18 + Math.sin(fa2) * 1.3, M.rockDark, f2); }
    box(g, 1.6, 0.22, 0.22, c.cx, cyy + 0.1, c.cz + 18, M.woodDark, 0.6); box(g, 1.6, 0.22, 0.22, c.cx, cyy + 0.1, c.cz + 18, M.woodDark, -0.6);
    cone(g, 0.55, 1.1, c.cx, cyy + 0.15, c.cz + 18, M.orange, 7); cone(g, 0.32, 0.75, c.cx, cyy + 0.2, c.cz + 18, M.yellow, 6);
    c.steam(0, cyy + 1.4, 18, 3, 0.5, 0.6);
    // 木箱补给
    [[8, 14, 0.6], [9.2, 15.4, 0.4], [-8, 22, 0.7]].forEach(function (p) { var y = c.gy(p[0], p[1]); box(g, 1.0 * p[2] * 2, 1.0 * p[2] * 2, 1.0 * p[2] * 2, c.cx + p[0], y, c.cz + p[1], M.wood, 0.3 + p[0]); });

    // ---- 密林（植被茂密）----
    var rng = U.rng(9901), n = 0;
    for (var i = 0; i < 420 && n < 74; i++) {
      var lx = -125 + rng() * 250, lz = -105 + rng() * 210;
      if (K.normR(c.I, lx, lz) > 0.86) continue;
      if (Math.hypot(lx + 100, lz - 10) < 15) continue;
      if (Math.hypot(lx + 45, lz + 30) < 11) continue;
      if (Math.hypot(lx - 50, lz - 35) < 11) continue;
      if (Math.hypot(lx, lz - 18) < 11) continue;
      if (distToPath([[-90, 12], [-78, 6], [-66, -6], [-56, -20], [-48, -26], [-30, -20], [-8, -8], [14, 4], [34, 18], [46, 30], [-16, 12], [6, 22], [30, 32], [44, 36]], lx, lz) < 4) continue;
      n++;
      if (n % 3 === 0) c.palm(lx, lz, 0.9 + rng() * 0.35, 11000 + i);
      else if (n % 3 === 1) c.tree(lx, lz, 1.1 + rng() * 0.7, 11100 + i);
      else c.pine(lx, lz, 1.0 + rng() * 0.5, 11200 + i);
    }
    for (var b3 = 0; b3 < 70; b3++) {
      var bx3 = -120 + rng() * 240, bz3 = -100 + rng() * 200;
      if (K.normR(c.I, bx3, bz3) > 0.9) continue;
      c.bush(bx3, bz3, 0.7 + rng() * 0.6, 11300 + b3);
    }
    [[-70, 40, 1.8], [70, 10, 1.6], [20, -60, 1.7], [-24, 62, 1.4], [86, -30, 1.5], [-86, -40, 1.6]].forEach(function (p, i) { c.rock(p[0], p[1], p[2], 11400 + i); });
    K.flowerPatch(g, c.cx - 20, c.cz + 30, 10, 6, 11501, M.yellow);
  }

  // ============================================================
  K.buildIsl = function (root) {
    var fns = [buildHub, buildLotus, buildHotspring, buildAurora, buildVolcano, buildGreen, buildFood, buildHappy, buildExplore];
    fns.forEach(function (fn, i) {
      try { fn(root); } catch (e) { console.error('[KD] isl builder #' + i, e); }
    });
  };
})();
