/* rb_e04.js —— 真实楼宇批次 E04（老城东区/市中心南侧、海滨东段内陆；由对应子代理独占编辑；契约见 docs/realbld_contract.md） */
(function () {
  var XF = (window.XF = window.XF || {});
  if (!XF.bld) return;
  var RB = XF.bld;
  var SH = RB.shade;

  // ================= 自定义窗内房间原型 =================

  // 裁缝铺窗内：布卷货架 + 挂衣料 + 线轴筐
  RB.room('e04_tailorWin', function (W, rng, c) {
    W.cell(0xeadfc6, 0x9e8660, 0xf7f3e8);
    var cloth = [0xc25a52, 0x5a7aa2, 0x7a9a5a, 0xc8a04a, 0x8a6aa2];
    for (var i = 0; i < 4; i++) {
      W.box(0.5, 0.32, 0.34, -0.9 + i * 0.6, 0.18, W.d - 0.3, cloth[Math.floor(rng() * cloth.length)]);
      W.cyl(0.12, 0.12, 0.7, -0.9 + i * 0.6, 0.55, W.d - 0.35, cloth[Math.floor(rng() * cloth.length)], 10);
    }
    W.box(1.8, 0.05, 0.05, 0, 2.1, W.d - 0.55, 0x6a4a2e);
    for (var k = 0; k < 3; k++) W.box(0.34, 1.1, 0.06, -0.55 + k * 0.55, 1.5, W.d - 0.55, cloth[Math.floor(rng() * cloth.length)]);
    W.cyl(0.2, 0.22, 0.28, 0.85, 0.14, 0.35, 0x8a6a4a, 10);
    W.cyl(0.05, 0.05, 0.2, 0.8, 0.36, 0.33, 0xc25a52, 8);
  });

  // 老楼公共门厅窗内：竹椅 + 煤炉水壶 + 信箱格
  RB.room('e04_oldHallWin', function (W, rng, c) {
    W.cell(0xe6dcc6, 0xa88a64, 0xf8f6f0);
    W.box(0.42, 0.06, 0.42, -0.55, 0.45, W.d - 0.7, 0xb89a5a);
    W.box(0.42, 0.5, 0.06, -0.55, 0.72, W.d - 0.88, 0xa88a4a);
    W.box(0.05, 0.4, 0.05, -0.7, 0.2, W.d - 0.86, 0x4a3220);
    W.box(0.05, 0.4, 0.05, -0.4, 0.2, W.d - 0.86, 0x4a3220);
    W.cyl(0.2, 0.22, 0.5, 0.55, 0.25, W.d - 0.7, 0x4a4a4a, 12);
    W.cyl(0.14, 0.16, 0.22, 0.55, 0.6, W.d - 0.7, 0xc8a83a, 12);
    W.box(0.9, 0.9, 0.2, 0, 1.2, W.d - 0.15, 0x8a6238);
    for (var r = 0; r < 2; r++) for (var cc = 0; cc < 3; cc++)
      W.box(0.24, 0.26, 0.06, -0.3 + cc * 0.3, 1.05 + r * 0.3, W.d - 0.15, 0xa87a52);
  });

  // 钟表铺窗内：挂钟排 + 闹钟柜
  RB.room('e04_clockWin', function (W, rng, c) {
    W.cell(0xeadfc6, 0x9e8660, 0xf7f3e8);
    for (var i = 0; i < 3; i++) {
      var cx = -0.7 + i * 0.7, cy = 2.1;
      W.cyl(0.24, 0.24, 0.05, cx, cy, W.d - 0.2, 0xf0e8d8, 14);
      W.box(0.03, 0.14, 0.02, cx, cy, W.d - 0.17, 0x2a2a2a);
    }
    W.box(1.2, 0.7, 0.3, 0, 0.35, W.d - 0.25, 0x7a5430);
    for (var a = 0; a < 3; a++) W.cyl(0.1, 0.11, 0.16, -0.4 + a * 0.4, 0.78, W.d - 0.25, [0xc25a52, 0x2f5a8a, 0x3a6a4a][a], 10);
  });

  // 酱园窗内：酱缸排 + 干货麻袋
  RB.room('e04_sauceWin', function (W, rng, c) {
    W.cell(0xeadfc6, 0x9e8660, 0xf7f3e8);
    for (var i = 0; i < 3; i++) {
      var gx = -0.7 + i * 0.7;
      W.cyl(0.26, 0.3, 0.55, gx, 0.28, W.d - 0.3, 0x5a4a3a, 12);
      W.cyl(0.2, 0.2, 0.08, gx, 0.6, W.d - 0.3, 0x3a2e22, 12);
    }
    W.box(0.8, 0.35, 0.3, 0.6, 0.18, 0.3, 0xc2a872);
  });

  // 理发店窗内：理发椅 + 镜台
  RB.room('e04_barberWin', function (W, rng, c) {
    W.cell(0xeadfc6, 0xa88a64, 0xf7f3e8);
    W.box(0.5, 0.16, 0.5, -0.4, 0.42, W.d - 0.7, 0x8a3a3a);
    W.box(0.5, 0.55, 0.1, -0.4, 0.75, W.d - 0.9, 0x8a3a3a);
    W.box(1.2, 1.3, 0.14, 0.5, 0.65, W.d - 0.15, 0x8a6238);
    W.box(1.0, 0.9, 0.04, 0.5, 0.7, W.d - 0.26, 0xd8e8ec);
  });

  // 旧书店窗内：旧书架 + 地上书堆
  RB.room('e04_bookWin', function (W, rng, c) {
    W.cell(0xe6dcc6, 0xb09068, 0xf8f6f0);
    W.box(1.6, 1.7, 0.3, 0, 0.85, W.d - 0.2, 0x7a5430);
    var bc = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a, 0x4a4a5a];
    for (var b = 0; b < 8; b++) W.box(0.11, 0.32, 0.2, -0.65 + b * 0.18, 0.55 + Math.floor(b / 5) * 0.55, W.d - 0.2, bc[b % 5]);
    W.box(0.7, 0.16, 0.5, 0.5, 0.08, 0.3, 0x8a3a3a);
  });

  // ================= 室内小家具助手 =================
  function chair(api, x, z, ry, col) {
    api.box(0.44, 0.06, 0.44, x, 0.45, z, col, ry);
    api.box(0.44, 0.5, 0.06, x, 0.72, z - 0.19, SH(col, 0.88), ry);
    api.box(0.05, 0.42, 0.05, x - 0.17, 0.21, z - 0.17, 0x4a3a2a);
    api.box(0.05, 0.42, 0.05, x + 0.17, 0.21, z - 0.17, 0x4a3a2a);
    api.box(0.05, 0.42, 0.05, x - 0.17, 0.21, z + 0.17, 0x4a3a2a);
    api.box(0.05, 0.42, 0.05, x + 0.17, 0.21, z + 0.17, 0x4a3a2a);
  }
  function tableLegs(api, x, z, w, d, h, legCol) {
    api.box(0.07, h, 0.07, x - w / 2 + 0.08, h / 2, z - d / 2 + 0.08, legCol);
    api.box(0.07, h, 0.07, x + w / 2 - 0.08, h / 2, z - d / 2 + 0.08, legCol);
    api.box(0.07, h, 0.07, x - w / 2 + 0.08, h / 2, z + d / 2 - 0.08, legCol);
    api.box(0.07, h, 0.07, x + w / 2 - 0.08, h / 2, z + d / 2 - 0.08, legCol);
  }
  function oldStairs(api, w, d, side) {
    var sx = side === 'L' ? -w / 2 + 0.66 : w / 2 - 0.66;
    for (var st = 0; st < 6; st++) api.box(1.0, 0.2, 0.34, sx, 0.16 + st * 0.19, -d / 2 + 0.36 + st * 0.32, 0x9a7a52);
    api.box(0.07, 1.15, 0.07, sx + (side === 'L' ? 0.5 : -0.5), 0.58, -d / 2 + 0.36, 0x6a4a2a);
    api.collide(sx, -d / 2 + 1.3, 1.1, 2.0);
  }

  RB.register({
    id: 'E04',
    buildings: [

      // 1. #3092 商住楼 —— 绣春裁缝铺
      {
        x: 307.2, z: 640.7, name: '绣春裁缝铺',
        wall: 0xd9c8a8, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['e04_tailorWin', 'shopDisplay', 'dining', 'kitchen'],
        interior: {
          name: '绣春裁缝铺',
          build: function (spec, api) {
            var w = 10, d = 7, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe6dfd0, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.2, 1.9, 0.4, -2.6, 1.0, -d / 2 + 0.25, wood);
            api.box(3.2, 1.9, 0.4, 2.6, 1.0, -d / 2 + 0.25, wood);
            var cloth = [0xc25a52, 0x5a7aa2, 0x7a9a5a, 0xc8a04a, 0x8a6aa2];
            for (var i = 0; i < 5; i++) {
              api.box(0.6, 0.36, 0.4, -3.6 + i * 0.5, 1.62, -d / 2 + 0.25, cloth[i % 5]);
              api.box(0.6, 0.32, 0.4, -3.6 + i * 0.5, 1.18, -d / 2 + 0.25, cloth[(i + 2) % 5]);
            }
            for (var j = 0; j < 5; j++) {
              api.box(0.6, 0.36, 0.4, 1.6 + j * 0.5, 1.62, -d / 2 + 0.25, cloth[(j + 3) % 5]);
              api.box(0.6, 0.32, 0.4, 1.6 + j * 0.5, 1.18, -d / 2 + 0.25, cloth[(j + 1) % 5]);
            }
            api.box(3.4, 0.06, 0.06, 0, 2.25, -0.6, 0x5a3a22);
            for (var k = 0; k < 4; k++) api.box(0.4, 1.15, 0.08, -1.2 + k * 0.8, 1.6, -0.6, cloth[(k + 1) % 5]);
            var sx = -3.4, sz = 1.4;
            api.box(1.5, 0.08, 0.7, sx, 0.78, sz, wood);
            tableLegs(api, sx, sz, 1.5, 0.7, 0.7, 0x4a3220);
            api.box(0.5, 0.34, 0.3, sx - 0.3, 1.0, sz, 0x3a4a52);
            api.box(0.34, 0.1, 0.18, sx + 0.1, 0.92, sz, 0x3a4a52);
            api.box(0.9, 0.04, 0.3, sx, 0.32, sz, 0x5a3a22);
            api.collide(sx, sz, 1.6, 0.8);
            var tx = 3.2, tz = 1.6;
            api.box(1.6, 0.08, 0.9, tx, 0.82, tz, 0x9a7248);
            tableLegs(api, tx, tz, 1.6, 0.9, 0.74, 0x4a3220);
            api.box(0.5, 0.03, 0.18, tx - 0.3, 0.88, tz, 0x8a8a8a);
            api.box(1.2, 0.02, 0.05, tx + 0.2, 0.88, tz, 0xd8b46a);
            api.collide(tx, tz, 1.7, 1.0);
            api.text('绣春裁缝铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('cloth', -2.6, -1.4, 1.9, '看看布卷', api.talk('一柜子布料，绸缎、棉布、灯芯绒，颜色挑花了眼。'));
            api.spot('sew', -3.4, 1.2, 1.9, '试试缝纫机', api.talk('老缝纫机踩起来咯吱响，针脚倒还整齐。'));
          }
        }
      },

      // 2. #2804 居民楼 —— 晨光居民楼
      {
        x: 317.8, z: 622.3, name: '晨光居民楼',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['e04_oldHallWin', 'elderRoom', 'bedroom', 'kitchen'],
        interior: {
          name: '晨光居民楼',
          build: function (spec, api) {
            var w = 8, d = 6, h = 3.2;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var mc = 0x8a6238;
            api.box(0.34, 1.25, 2.0, -w / 2 + 0.24, 1.45, -d / 2 + 1.5, mc);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.5, 0.4, 2.1);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.5, -w / 2 + 0.43, 1.0 + r * 0.38, -d / 2 + 0.82 + c * 0.62, SH(mc, 1.15));
              api.box(0.03, 0.05, 0.32, -w / 2 + 0.46, 1.07 + r * 0.38, -d / 2 + 0.82 + c * 0.62, 0xd8b46a);
            }
            oldStairs(api, w, d, 'R');
            chair(api, -1.6, 0.6, 0, 0xb89a5a);
            api.box(0.8, 0.06, 0.8, -1.6, 0.5, -0.3, 0x7a5430);
            tableLegs(api, -1.6, -0.3, 0.8, 0.8, 0.48, 0x4a3220);
            api.collide(-1.6, -0.3, 0.9, 0.9);
            api.cyl(0.22, 0.24, 0.55, w / 2 - 1.5, 0.28, d / 2 - 1.2, 0x4a4a4a, { seg: 12 });
            api.cyl(0.16, 0.18, 0.26, w / 2 - 1.5, 0.68, d / 2 - 1.2, 0xc8a83a, { seg: 12 });
            api.box(0.04, 0.04, 0.24, w / 2 - 1.32, 0.74, d / 2 - 1.2, 0x6a6a6a);
            api.collide(w / 2 - 1.5, d / 2 - 1.2, 0.5, 0.5);
            var bx = -w / 2 + 1.3, bz = d / 2 - 1.2;
            api.cyl(0.32, 0.32, 0.05, bx - 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.32, 0.32, 0.05, bx + 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.box(0.9, 0.05, 0.05, bx, 0.62, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx - 0.4, 0.55, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx + 0.44, 0.62, bz, 0xc23a32);
            api.box(0.06, 0.05, 0.46, bx + 0.44, 0.9, bz, 0x2a2a2a);
            api.collide(bx, bz, 1.3, 0.5);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('mail', -w / 2 + 0.9, -d / 2 + 1.5, 1.9, '看看木信箱', api.talk('信箱里塞着一张物业通知：本周六停水检修。'));
          }
        }
      },

      // 3. #2803 居民楼 —— 槐树居民楼
      {
        x: 299.5, z: 619.4, name: '槐树居民楼',
        wall: 0xeadfc8, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['kitchen', 'livingSofa', 'dorm', 'elderRoom', 'teaRoom'],
        interior: {
          name: '槐树居民楼',
          build: function (spec, api) {
            var w = 9, d = 6.5, h = 3.2;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            for (var i = 0; i < 3; i++) {
              var gz = -d / 2 + 0.9 + i * 0.95;
              api.cyl(0.3, 0.34, 0.62, -w / 2 + 0.85, 0.31, gz, 0x9a6a44, { seg: 12 });
              api.cyl(0.22, 0.24, 0.12, -w / 2 + 0.85, 0.68, gz, 0x7a4a2e, { seg: 12 });
              api.collide(-w / 2 + 0.85, gz, 0.6, 0.6);
            }
            api.box(1.6, 0.08, 0.4, w / 2 - 0.9, 1.0, -d / 2 + 0.5, wood);
            api.box(1.6, 0.08, 0.4, w / 2 - 0.9, 0.5, -d / 2 + 0.5, wood);
            var flask = [0xc25a52, 0x2f5a8a, 0x3a6a4a];
            for (var f = 0; f < 3; f++) {
              api.cyl(0.12, 0.13, 0.4, w / 2 - 1.4 + f * 0.5, 0.72, -d / 2 + 0.5, flask[f], { seg: 10 });
              api.cyl(0.06, 0.06, 0.1, w / 2 - 1.4 + f * 0.5, 0.97, -d / 2 + 0.5, 0xf0e8d8, { seg: 10 });
            }
            api.collide(w / 2 - 0.9, -d / 2 + 0.5, 1.7, 0.5);
            api.box(1.7, 1.8, 0.32, 0, 0.9, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(1.6, 0.05, 0.28, 0, 0.45 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var bookc = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a, 0x4a4a5a];
            for (var b = 0; b < 8; b++) api.box(0.12, 0.34, 0.22, -0.7 + b * 0.19, 0.64 + Math.floor(b / 4) * 0.55, -d / 2 + 0.25, bookc[b % 5]);
            api.box(2.2, 0.08, 0.42, -0.6, 0.45, d / 2 - 1.1, 0xa87a52);
            api.box(0.09, 0.44, 0.38, -1.5, 0.22, d / 2 - 1.1, 0x4a4a4a);
            api.box(0.09, 0.44, 0.38, 0.3, 0.22, d / 2 - 1.1, 0x4a4a4a);
            api.collide(-0.6, d / 2 - 1.1, 2.3, 0.5);
            for (var st = 0; st < 6; st++) api.box(1.0, 0.2, 0.34, w / 2 - 0.66, 0.16 + st * 0.19, 0.3 + st * 0.32, SH(wood, 1.05));
            api.box(0.07, 1.15, 0.07, w / 2 - 0.16, 0.58, 0.32, 0x6a4a2a);
            api.collide(w / 2 - 0.6, 0.9, 1.1, 1.9);
            api.spot('pickle', -w / 2 + 0.85, -d / 2 + 0.9, 1.9, '看看泡菜缸', api.talk('酸菜、萝卜干、豇豆，一屋子酸香。'));
            api.spot('shelf', 0, -d / 2 + 0.4, 1.9, '翻翻旧书', api.talk('架上堆着旧杂志和小人书，纸都发黄了。'));
          }
        }
      },

      // 4. #3093 居民楼 —— 红砖居民楼
      {
        x: 329.6, z: 640.7, name: '红砖居民楼',
        wall: 0xd9c0a8, trim: 0xb89a6a, frame: 0x4a555e, door: 0x7a5430,
        rooms: ['kitchen', 'dining', 'storage', 'laundry', 'pantryRoom'],
        interior: {
          name: '红砖居民楼',
          build: function (spec, api) {
            var w = 8, d = 6, h = 3.2;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            api.box(2.2, 0.85, 0.7, -2.2, 0.43, -d / 2 + 0.35, 0x8a5a44);
            api.box(2.0, 0.06, 0.6, -2.2, 0.88, -d / 2 + 0.35, 0x6a4436);
            api.cyl(0.26, 0.2, 0.16, -2.8, 0.98, -d / 2 + 0.35, 0x3a3a3a, { seg: 12 });
            api.cyl(0.22, 0.18, 0.14, -1.7, 0.98, -d / 2 + 0.35, 0x4a4a4a, { seg: 12 });
            api.collide(-2.2, -d / 2 + 0.35, 2.3, 0.8);
            api.box(1.5, 1.5, 0.35, 2.2, 0.75, -d / 2 + 0.25, 0x7a5430);
            for (var s = 0; s < 2; s++) api.box(1.4, 0.05, 0.3, 2.2, 0.5 + s * 0.6, -d / 2 + 0.25, 0x9a7248);
            for (var p = 0; p < 4; p++) api.cyl(0.13, 0.13, 0.08, 1.75 + p * 0.3, 0.58, -d / 2 + 0.25, 0xe8e0d0, { seg: 10 });
            api.collide(2.2, -d / 2 + 0.25, 1.6, 0.5);
            api.cyl(0.42, 0.46, 0.95, -w / 2 + 0.9, 0.48, 1.2, 0x7a8a90, { seg: 14 });
            api.cyl(0.36, 0.36, 0.06, -w / 2 + 0.9, 0.98, 1.2, 0x5a6a70, { seg: 14 });
            api.collide(-w / 2 + 0.9, 1.2, 0.8, 0.8);
            api.box(1.2, 0.06, 0.7, 2.4, 0.72, 1.3, 0x8a6238);
            tableLegs(api, 2.4, 1.3, 1.2, 0.7, 0.66, 0x4a3220);
            api.cyl(0.22, 0.22, 0.1, 2.1, 0.8, 1.3, 0x9a7248, { seg: 12 });
            api.box(0.3, 0.03, 0.12, 2.6, 0.8, 1.3, 0x8a8a8a);
            api.collide(2.4, 1.3, 1.3, 0.8);
            for (var st = 0; st < 6; st++) api.box(0.9, 0.2, 0.32, w / 2 - 0.55, 0.16 + st * 0.19, -d / 2 + 0.3 + st * 0.3, 0x7a5430);
            api.box(0.07, 1.15, 0.07, w / 2 - 0.15, 0.58, -d / 2 + 0.32, 0x5a3a22);
            api.collide(w / 2 - 0.5, 0.8, 1.0, 1.8);
            api.spot('stove', -2.2, -d / 2 + 0.6, 1.9, '看看灶上的锅', api.talk('大铁锅炖着萝卜排骨，锅盖缝里冒着白汽。'));
          }
        }
      },

      // 5. #3100 居民楼 —— 巷口居民楼
      {
        x: 305.9, z: 658.6, name: '巷口居民楼',
        wall: 0xe6dcc6, trim: 0xc2a878, frame: 0x5a646c, door: 0x6a4a2e,
        rooms: ['livingTV', 'bedroom', 'elderRoom', 'storage', 'laundry'],
        interior: {
          name: '巷口居民楼',
          build: function (spec, api) {
            var w = 8, d = 6, h = 3.2;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            chair(api, -2.6, -1.4, 0, 0xb89a5a);
            chair(api, -1.4, -1.4, Math.PI / 2, 0xa88a4a);
            api.box(0.7, 0.06, 0.7, -2.0, 0.45, -0.6, wood);
            tableLegs(api, -2.0, -0.6, 0.7, 0.7, 0.42, 0x4a3220);
            api.collide(-2.0, -1.0, 1.6, 1.4);
            api.box(1.4, 1.3, 0.18, 0.2, 0.65, -d / 2 + 0.15, 0x8a6238);
            for (var s = 0; s < 3; s++) api.box(1.2, 0.04, 0.16, 0.2, 0.4 + s * 0.38, -d / 2 + 0.15, 0x6a4a2a);
            var news = [0xe8e0d0, 0xd8c8a8, 0xc8d0d4];
            for (var p = 0; p < 3; p++) api.box(1.1, 0.26, 0.04, 0.2, 0.46 + p * 0.38, -d / 2 + 0.1, news[p]);
            api.collide(0.2, -d / 2 + 0.15, 1.5, 0.4);
            api.box(0.06, 1.1, 0.06, w / 2 - 0.5, 0.55, -d / 2 + 0.5, 0x5a6a70);
            api.cyl(0.3, 0.24, 0.16, w / 2 - 0.5, 0.85, -d / 2 + 0.5, 0xe8ecec, { seg: 12 });
            api.cyl(0.26, 0.26, 0.05, w / 2 - 0.5, 0.95, -d / 2 + 0.5, 0x5a8ab0, { seg: 12 });
            api.collide(w / 2 - 0.5, -d / 2 + 0.5, 0.5, 0.5);
            api.cyl(0.36, 0.4, 0.8, w / 2 - 0.9, 0.4, 1.3, 0x9a6a44, { seg: 12 });
            api.cyl(0.28, 0.28, 0.1, w / 2 - 0.9, 0.85, 1.3, 0x7a4a2e, { seg: 12 });
            api.collide(w / 2 - 0.9, 1.3, 0.7, 0.7);
            for (var st = 0; st < 6; st++) api.box(1.0, 0.2, 0.32, -w / 2 + 0.66, 0.16 + st * 0.19, 0.3 + st * 0.3, wood);
            api.box(0.07, 1.15, 0.07, -w / 2 + 0.16, 0.58, 0.32, 0x5a3a22);
            api.collide(-w / 2 + 0.6, 0.9, 1.1, 1.9);
            api.spot('news', 0.2, -d / 2 + 0.3, 1.9, '翻翻报架', api.talk('报纸压在架子上，头版还是上个月的天气。'));
          }
        }
      },

      // 6. #3040 居民楼 —— 和平居民楼
      {
        x: 282.1, z: 640.7, name: '和平居民楼',
        wall: 0xefe8d8, trim: 0xc8c2b4, frame: 0x5f7a8a, door: 0x8a949c,
        rooms: ['livingSofa', 'bedroom', 'kidRoom', 'homeOffice', 'study'],
        interior: {
          name: '和平居民楼',
          build: function (spec, api) {
            var w = 9, d = 7, h = 3.4;
            api.room(w, d, h, { floor: 0xb9c0c0, wall: 0xeee6d6, ceil: 0xf4f1ea });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            api.box(1.2, 2.3, 0.16, 0, 1.15, -d / 2 + 0.1, 0x8a949c);
            api.box(0.98, 2.1, 0.06, -0.26, 1.1, -d / 2 + 0.2, 0xb8c2c8);
            api.box(0.98, 2.1, 0.06, 0.26, 1.1, -d / 2 + 0.2, 0xc0c8cc);
            api.box(0.34, 0.16, 0.04, 0, 2.5, -d / 2 + 0.22, 0x1e282e);
            api.box(0.16, 0.09, 0.02, 0, 2.5, -d / 2 + 0.25, 0xffb04a, { basic: true });
            api.text('住 户 电 梯', 1.1, 0.24, 0, 2.76, -d / 2 + 0.03, 0, { fg: '#f0f0ea', bg: '#3a444c' });
            api.spot('lift', 0, -d / 2 + 1.2, 1.9, '按电梯', api.talk('电梯显示屏滚动着：请文明乘梯，先下后上。'));
            var mcol = 0x7a8a94;
            api.box(0.34, 1.2, 2.2, -w / 2 + 0.24, 1.45, -d / 2 + 1.6, mcol);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.3);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) {
              api.box(0.05, 0.3, 0.46, -w / 2 + 0.43, 1.0 + r * 0.38, -d / 2 + 0.8 + c * 0.53, SH(mcol, 1.15));
              api.box(0.03, 0.06, 0.28, -w / 2 + 0.465, 1.07 + r * 0.38, -d / 2 + 0.8 + c * 0.53, 0xd8b46a);
            }
            api.box(0.07, 0.8, 1.3, w / 2 - 0.05, 1.55, d / 2 - 2.3, 0x6a8a9a);
            api.box(0.03, 0.64, 1.12, w / 2 - 0.1, 1.55, d / 2 - 2.3, 0xf4f0e0);
            for (var pp = 0; pp < 4; pp++) api.box(0.02, 0.24, 0.22, w / 2 - 0.12, 1.66 - (pp % 2) * 0.3, d / 2 - 2.72 + pp * 0.26, [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2][pp]);
            api.spot('board', w / 2 - 0.9, d / 2 - 2.3, 1.9, '看公告栏', api.talk('公告栏：社区周末在方岛书城有旧书交换活动。'));
            api.box(1.0, 0.9, 0.36, -w / 2 + 0.7, 0.45, d / 2 - 0.7, 0x8a9a8a);
            for (var s2 = 0; s2 < 3; s2++) api.box(0.9, 0.05, 0.32, -w / 2 + 0.7, 0.2 + s2 * 0.28, d / 2 - 0.7, 0x6a7a6a);
            api.collide(-w / 2 + 0.7, d / 2 - 0.7, 1.1, 0.5);
            var px = w / 2 - 0.6, pz = d / 2 - 0.8;
            api.cyl(0.22, 0.17, 0.42, px, 0.23, pz, 0x8a6a52, { seg: 12 });
            api.cyl(0.04, 0.05, 0.5, px, 0.68, pz, 0x4a7a3e, { seg: 8 });
            api.sph(0.36, px, 1.25, pz, 0x5a9a50, { sy: 1.25 });
            api.collide(px, pz, 0.6, 0.6);
            for (var st = 0; st < 6; st++) api.box(1.0, 0.2, 0.34, w / 2 - 0.7, 0.16 + st * 0.19, -d / 2 + 0.36 + st * 0.32, 0xc8c2b4);
            api.box(0.07, 1.2, 0.07, w / 2 - 0.18, 0.6, -d / 2 + 0.36, 0x5a646c);
            api.collide(w / 2 - 0.66, -d / 2 + 1.35, 1.14, 2.1);
          }
        }
      },

      // 7. #2802 商住楼 —— 滴答钟表铺
      {
        x: 277.2, z: 620.8, name: '滴答钟表铺',
        wall: 0xd9c8a8, trim: 0xb89a6a, frame: 0x4a555e, door: 0x5a3a22,
        rooms: ['e04_clockWin', 'workshop', 'officeDesk', 'study'],
        interior: {
          name: '滴答钟表铺',
          build: function (spec, api) {
            var w = 10, d = 7, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe6dfd0, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x6a4a2e;
            for (var i = 0; i < 5; i++) {
              var cx = -3.4 + i * 1.7, cy = 2.3;
              api.cyl(0.28, 0.28, 0.06, cx, cy, -d / 2 + 0.08, 0xf0e8d8, { seg: 16, rx: Math.PI / 2 });
              api.cyl(0.24, 0.24, 0.02, cx, cy, -d / 2 + 0.12, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
              api.box(0.03, 0.16, 0.01, cx, cy, -d / 2 + 0.14, 0xf0e8d8);
              api.box(0.13, 0.03, 0.01, cx + 0.03, cy, -d / 2 + 0.14, 0xf0e8d8);
            }
            api.text('滴 答 钟 表 铺', 2.6, 0.5, 0, 2.9, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            var sx = -3.0, sz = 0.6;
            api.box(1.8, 0.08, 0.8, sx, 0.82, sz, wood);
            tableLegs(api, sx, sz, 1.8, 0.8, 0.74, 0x4a3220);
            api.cyl(0.14, 0.16, 0.05, sx - 0.5, 0.88, sz - 0.15, 0x3a4a52, { seg: 10 });
            api.cyl(0.03, 0.03, 0.4, sx - 0.5, 1.1, sz - 0.15, 0x3a4a52, { seg: 8 });
            api.cyl(0.1, 0.08, 0.1, sx - 0.5, 1.32, sz - 0.15, 0x2a3a42, { seg: 10, rx: Math.PI / 2 });
            api.cyl(0.09, 0.09, 0.04, sx + 0.2, 0.88, sz, 0x8a8a8a, { seg: 10 });
            api.collide(sx, sz, 1.9, 0.9);
            api.box(1.6, 1.7, 0.4, w / 2 - 0.9, 0.85, -d / 2 + 0.25, wood);
            for (var s = 0; s < 2; s++) api.box(1.5, 0.05, 0.36, w / 2 - 0.9, 0.5 + s * 0.6, -d / 2 + 0.25, 0x8a6238);
            var alarm = [0xc25a52, 0x2f5a8a, 0x3a6a4a, 0xc8a04a];
            for (var a = 0; a < 4; a++) {
              api.cyl(0.13, 0.14, 0.2, w / 2 - 1.5 + a * 0.4, 0.62, -d / 2 + 0.25, alarm[a], { seg: 10 });
              api.sph(0.05, w / 2 - 1.5 + a * 0.4 - 0.12, 0.78, -d / 2 + 0.25, 0x2a2a2a);
              api.sph(0.05, w / 2 - 1.5 + a * 0.4 + 0.12, 0.78, -d / 2 + 0.25, 0x2a2a2a);
            }
            api.collide(w / 2 - 0.9, -d / 2 + 0.25, 1.7, 0.5);
            api.box(3.0, 0.7, 0.8, 0.4, 0.35, d / 2 - 1.2, 0x8a6238);
            api.box(3.0, 0.35, 0.78, 0.4, 0.88, d / 2 - 1.2, 0xd8e8ec, { basic: true });
            api.collide(0.4, d / 2 - 1.2, 3.1, 0.9);
            api.spot('watch', -3.0, 0.6, 1.9, '看看修表台', api.talk('放大镜下，小小的齿轮排得整整齐齐。'));
            api.spot('clock', w / 2 - 0.9, -d / 2 + 0.5, 1.9, '听听挂钟', api.talk('满屋子滴答滴答，错不齐的钟声响成一片。'));
          }
        }
      },

      // 8. #2805 居民楼 —— 矮楼老院
      {
        x: 337.1, z: 619.1, name: '矮楼老院',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['e04_oldHallWin', 'elderRoom', 'livingSofa', 'teaRoom', 'kitchen'],
        interior: {
          name: '矮楼老院',
          build: function (spec, api) {
            var w = 8, d = 6, h = 3.0;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x8a6238;
            api.cyl(0.22, 0.24, 0.55, -w / 2 + 1.0, 0.28, -d / 2 + 0.9, 0x4a4a4a, { seg: 12 });
            api.cyl(0.16, 0.18, 0.26, -w / 2 + 1.0, 0.68, -d / 2 + 0.9, 0xc8a83a, { seg: 12 });
            api.box(0.04, 0.04, 0.24, -w / 2 + 1.18, 0.74, -d / 2 + 0.9, 0x6a6a6a);
            api.collide(-w / 2 + 1.0, -d / 2 + 0.9, 0.5, 0.5);
            var lx = w / 2 - 1.2, lz = -d / 2 + 1.2;
            api.box(0.6, 0.06, 1.5, lx, 0.42, lz, 0xb89a5a, { rx: -0.12 });
            api.box(0.6, 0.7, 0.08, lx, 0.85, lz - 0.68, 0xb89a5a, { rx: -0.35 });
            api.box(0.05, 0.4, 0.05, lx - 0.24, 0.2, lz + 0.6, 0x4a3220);
            api.box(0.05, 0.4, 0.05, lx + 0.24, 0.2, lz + 0.6, 0x4a3220);
            api.collide(lx, lz, 0.8, 1.6);
            api.box(1.3, 0.06, 0.9, 0, 0.7, 0.2, wood);
            tableLegs(api, 0, 0.2, 1.3, 0.9, 0.66, 0x4a3220);
            api.box(1.1, 0.07, 0.28, 0, 0.38, 1.2, 0xa87a52);
            api.collide(0, 0.5, 1.5, 1.4);
            api.box(0.5, 1.1, 0.3, -w / 2 + 0.8, 0.55, d / 2 - 0.7, wood);
            api.cyl(0.18, 0.18, 0.04, -w / 2 + 0.8, 0.78, d / 2 - 0.52, 0xf0e8d8, { seg: 14, rx: Math.PI / 2 });
            api.collide(-w / 2 + 0.8, d / 2 - 0.7, 0.6, 0.5);
            for (var b = 0; b < 10; b++) api.box(0.04, 1.8, 0.03, -0.7 + b * 0.15, 1.35, -d / 2 + 0.05, 0xc8a868);
            api.spot('recliner', lx, lz, 1.9, '坐坐竹躺椅', api.talk('躺椅吱呀一声，竹篾磨得发亮，坐着凉快。'));
            api.spot('clock', -w / 2 + 0.8, d / 2 - 0.7, 1.9, '看看座钟', api.talk('老式座钟慢悠悠走着，摆锤一左一右。'));
          }
        }
      },

      // 9. #3046 居民楼 —— 小院粮店楼
      {
        x: 284.2, z: 657.4, name: '小院粮店楼',
        wall: 0xeadfc8, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['kitchen', 'dining', 'storage', 'bedroom', 'elderRoom'],
        interior: {
          name: '小院粮店楼',
          build: function (spec, api) {
            var w = 7, d = 6, h = 3.2;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            var sx = -w / 2 + 0.9, sz = -d / 2 + 0.9;
            api.box(1.4, 0.08, 0.65, sx, 0.78, sz, wood);
            tableLegs(api, sx, sz, 1.4, 0.65, 0.7, 0x4a3220);
            api.box(0.44, 0.3, 0.26, sx - 0.26, 1.0, sz, 0x3a4a52);
            api.box(0.8, 0.04, 0.26, sx, 0.3, sz, 0x5a3a22);
            api.collide(sx, sz, 1.5, 0.8);
            api.cyl(0.3, 0.24, 0.3, w / 2 - 0.8, 0.15, -d / 2 + 0.9, 0x9a7a44, { seg: 12 });
            api.cyl(0.32, 0.32, 0.06, w / 2 - 0.8, 0.32, -d / 2 + 0.9, 0x7a5a30, { seg: 12 });
            api.sph(0.14, w / 2 - 0.9, 0.34, -d / 2 + 0.8, 0x7a9a3a, { sy: 0.8 });
            api.sph(0.13, w / 2 - 0.7, 0.34, -d / 2 + 1.0, 0xc25a3a, { sy: 0.8 });
            api.collide(w / 2 - 0.8, -d / 2 + 0.9, 0.6, 0.6);
            api.cyl(0.38, 0.42, 0.85, w / 2 - 0.9, 0.43, d / 2 - 1.0, 0x9a6a44, { seg: 12 });
            api.cyl(0.3, 0.3, 0.1, w / 2 - 0.9, 0.9, d / 2 - 1.0, 0x7a4a2e, { seg: 12 });
            api.collide(w / 2 - 0.9, d / 2 - 1.0, 0.7, 0.7);
            api.box(0.4, 0.05, 0.4, -0.4, 0.3, 0.4, 0xa87a52);
            api.box(0.05, 0.28, 0.05, -0.55, 0.14, 0.25, 0x4a3220);
            api.box(0.05, 0.28, 0.05, -0.25, 0.14, 0.25, 0x4a3220);
            api.box(0.05, 0.28, 0.05, -0.55, 0.14, 0.55, 0x4a3220);
            api.box(0.05, 0.28, 0.05, -0.25, 0.14, 0.55, 0x4a3220);
            for (var st = 0; st < 6; st++) api.box(0.95, 0.2, 0.32, -w / 2 + 0.6, 0.16 + st * 0.19, 0.3 + st * 0.3, wood);
            api.box(0.07, 1.15, 0.07, -w / 2 + 0.14, 0.58, 0.32, 0x5a3a22);
            api.collide(-w / 2 + 0.55, 0.9, 1.05, 1.8);
            api.spot('basket', w / 2 - 0.8, -d / 2 + 0.9, 1.9, '看看菜篮', api.talk('篮里装着青菜和两个西红柿，还带着泥。'));
          }
        }
      },

      // 10. #3094 居民楼 —— 筒子楼公共门厅
      {
        x: 343.5, z: 640.7, name: '筒子楼公共门厅',
        wall: 0xe6dcc6, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['dorm', 'kitchen', 'laundry', 'storage', 'livingTV'],
        interior: {
          name: '筒子楼公共门厅',
          build: function (spec, api) {
            var w = 7, d = 6, h = 3.2;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            for (var i = 0; i < 2; i++) {
              var gz = -d / 2 + 0.9 + i * 0.9;
              api.cyl(0.28, 0.32, 0.55, -w / 2 + 0.8, 0.28, gz, 0x8a5a44, { seg: 12 });
              api.cyl(0.2, 0.22, 0.1, -w / 2 + 0.8, 0.6, gz, 0x6a4436, { seg: 12 });
              api.collide(-w / 2 + 0.8, gz, 0.55, 0.55);
            }
            api.box(1.1, 0.55, 0.7, w / 2 - 0.9, 0.28, -d / 2 + 0.9, 0x8a6238);
            api.box(0.9, 0.45, 0.6, w / 2 - 0.9, 0.8, -d / 2 + 0.9, 0x7a5430);
            api.collide(w / 2 - 0.9, -d / 2 + 0.9, 1.2, 0.8);
            api.box(0.16, 1.5, 0.3, w / 2 - 0.08, 0.9, d / 2 - 1.2, 0x3a4a52);
            api.box(0.12, 0.2, 0.2, w / 2 - 0.12, 1.25, d / 2 - 1.2, 0x1e282e);
            api.box(0.05, 0.3, 0.08, w / 2 - 0.14, 1.05, d / 2 - 1.05, 0xc23a32);
            api.collide(w / 2 - 0.1, d / 2 - 1.2, 0.3, 0.4);
            var flask = [0xc25a52, 0x2f5a8a];
            for (var f = 0; f < 2; f++) {
              api.cyl(0.12, 0.13, 0.42, -w / 2 + 0.7 + f * 0.4, 0.21, d / 2 - 1.1, flask[f], { seg: 10 });
              api.cyl(0.06, 0.06, 0.1, -w / 2 + 0.7 + f * 0.4, 0.47, d / 2 - 1.1, 0xf0e8d8, { seg: 10 });
            }
            api.collide(-w / 2 + 0.85, d / 2 - 1.1, 0.8, 0.5);
            api.box(1.8, 0.07, 0.36, -0.2, 0.4, 0.2, 0xa87a52);
            api.box(0.08, 0.38, 0.32, -0.9, 0.19, 0.2, 0x4a4a4a);
            api.box(0.08, 0.38, 0.32, 0.5, 0.19, 0.2, 0x4a4a4a);
            api.collide(-0.2, 0.2, 1.9, 0.5);
            api.spot('phone', w / 2 - 0.1, d / 2 - 1.2, 1.9, '公用电话', api.talk('公用电话蒙着灰，号码牌磨得看不清了。'));
          }
        }
      },

      // 11. #3101 商住楼 —— 老酱园
      {
        x: 306.2, z: 675.4, name: '老酱园',
        wall: 0xd9c8a8, trim: 0xb89a6a, frame: 0x4a555e, door: 0x5a3a22,
        rooms: ['e04_sauceWin', 'pantry', 'shopDisplay', 'kitchen'],
        interior: {
          name: '老酱园',
          build: function (spec, api) {
            var w = 9, d = 6.5, h = 3.3;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe6dfd0, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x6a4a2e;
            for (var i = 0; i < 3; i++) {
              var gx = -w / 2 + 1.0 + i * 1.1, gz = -d / 2 + 0.7;
              api.cyl(0.38, 0.42, 0.75, gx, 0.38, gz, 0x5a4a3a, { seg: 14 });
              api.cyl(0.3, 0.3, 0.1, gx, 0.8, gz, 0x3a2e22, { seg: 14 });
              api.collide(gx, gz, 0.8, 0.8);
            }
            for (var k = 0; k < 2; k++) {
              var tx = w / 2 - 0.9 - k * 1.0, tz = -d / 2 + 0.7;
              api.cyl(0.26, 0.3, 0.6, tx, 0.3, tz, 0x7a3a2e, { seg: 12 });
              api.cyl(0.1, 0.12, 0.14, tx, 0.68, tz, 0x5a2a22, { seg: 10 });
              api.collide(tx, tz, 0.6, 0.6);
            }
            api.box(2.6, 0.8, 0.9, 0, 0.4, 0.8, wood);
            api.box(2.4, 0.06, 0.7, 0, 0.83, 0.8, 0x8a6238);
            for (var s = 0; s < 3; s++) api.sph(0.22, -0.8 + s * 0.8, 0.95, 0.8, [0xc2a872, 0xa88a5a, 0xd0b884][s], { sy: 0.8 });
            api.collide(0, 0.8, 2.7, 1.0);
            api.text('老 酱 园', 2.2, 0.5, 0, 2.7, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('jar', -w / 2 + 1.0, -d / 2 + 0.7, 1.9, '闻闻酱缸', api.talk('黄豆酱晒得深红，酱香混着日晒的味道。'));
          }
        }
      },

      // 12. #3039 商住楼 —— 春风理发店
      {
        x: 263.6, z: 640.7, name: '春风理发店',
        wall: 0xe2d6be, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['e04_barberWin', 'dutyRoom', 'livingTV'],
        interior: {
          name: '春风理发店',
          build: function (spec, api) {
            var w = 9, d = 6.5, h = 3.3;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe6dfd0, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var cx = -2.4, cz = -d / 2 + 1.2;
            api.cyl(0.28, 0.32, 0.12, cx, 0.06, cz, 0x2a2a2a, { seg: 12 });
            api.box(0.55, 0.18, 0.55, cx, 0.45, cz, 0x8a3a3a);
            api.box(0.55, 0.6, 0.12, cx, 0.8, cz - 0.22, 0x8a3a3a);
            api.box(0.2, 0.14, 0.1, cx, 1.15, cz - 0.22, 0x7a2a2a);
            api.box(0.08, 0.25, 0.08, cx - 0.3, 0.5, cz + 0.1, 0x2a2a2a);
            api.box(0.08, 0.25, 0.08, cx + 0.3, 0.5, cz + 0.1, 0x2a2a2a);
            api.collide(cx, cz, 0.9, 0.9);
            api.box(1.7, 1.6, 0.16, 1.6, 0.8, -d / 2 + 0.15, 0x8a6238);
            api.box(1.4, 1.0, 0.04, 1.6, 0.85, -d / 2 + 0.26, 0xd8e8ec, { basic: true });
            api.box(1.6, 0.08, 0.3, 1.6, 0.32, -d / 2 + 0.3, 0x6a4a2e);
            api.box(0.22, 0.04, 0.08, 1.2, 0.38, -d / 2 + 0.3, 0x8a8a8a);
            api.box(0.18, 0.03, 0.06, 1.9, 0.38, -d / 2 + 0.3, 0x9a9a9a);
            api.collide(1.6, -d / 2 + 0.3, 1.8, 0.5);
            api.cyl(0.1, 0.1, 0.9, w / 2 - 0.6, 0.45, d / 2 - 1.2, 0x5a6a70, { seg: 10 });
            api.sph(0.28, w / 2 - 0.6, 1.0, d / 2 - 1.2, 0xc8a04a, { sy: 0.7 });
            api.collide(w / 2 - 0.6, d / 2 - 1.2, 0.5, 0.5);
            api.text('春 风 理 发 店', 2.6, 0.5, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('chair', cx, cz, 1.9, '看看理发椅', api.talk('老式理发椅能躺平，围布上别着一排梳子。'));
          }
        }
      },

      // 13. #3095 商住楼 —— 拾光旧书店
      {
        x: 353.5, z: 640.8, name: '拾光旧书店',
        wall: 0xeadfc8, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['e04_bookWin', 'libraryRoom', 'study'],
        interior: {
          name: '拾光旧书店',
          build: function (spec, api) {
            var w = 7, d = 6, h = 3.2;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            function bookShelf(sx) {
              api.box(1.4, 1.9, 0.34, sx, 0.95, -d / 2 + 0.25, wood);
              for (var s = 0; s < 3; s++) api.box(1.3, 0.05, 0.3, sx, 0.45 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
              var bc = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a, 0x4a4a5a];
              for (var b = 0; b < 7; b++) api.box(0.11, 0.34, 0.22, sx - 0.55 + b * 0.18, 0.64 + Math.floor(b / 4) * 0.55, -d / 2 + 0.25, bc[b % 5]);
            }
            bookShelf(-w / 2 + 0.9); bookShelf(w / 2 - 0.9);
            api.box(1.4, 0.06, 0.8, 0, 0.72, 0.4, 0x8a6238);
            tableLegs(api, 0, 0.4, 1.4, 0.8, 0.68, 0x4a3220);
            chair(api, -0.5, 1.2, 0, 0xa87a52);
            chair(api, 0.5, 1.2, Math.PI, 0x9a6a44);
            api.box(0.7, 0.2, 0.5, w / 2 - 0.7, 0.1, d / 2 - 0.7, 0x8a3a3a);
            api.box(0.6, 0.16, 0.44, w / 2 - 0.7, 0.28, d / 2 - 0.7, 0x3a5a8a);
            api.collide(w / 2 - 0.7, d / 2 - 0.7, 0.8, 0.6);
            api.text('拾 光 旧 书 店', 2.4, 0.5, 0, 2.7, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('read', 0, 0.6, 1.9, '翻翻旧书', api.talk('旧书页里夹着老书签，字迹褪得淡淡的。'));
          }
        }
      },

      // 14. #3047 居民楼 —— 巷口茶馆
      {
        x: 284.2, z: 674, name: '巷口茶馆',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['teaRoom', 'dining', 'elderRoom', 'livingSofa'],
        interior: {
          name: '巷口茶馆',
          build: function (spec, api) {
            var w = 8, d = 6, h = 3.2;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            function teaTable(tx, tz) {
              api.box(1.2, 0.06, 0.8, tx, 0.7, tz, wood);
              tableLegs(api, tx, tz, 1.2, 0.8, 0.66, 0x4a3220);
              api.cyl(0.16, 0.14, 0.14, tx, 0.82, tz, 0x8a5a3a, { seg: 10 });
              api.cyl(0.07, 0.07, 0.1, tx - 0.25, 0.78, tz + 0.15, 0xe8e0d0, { seg: 8 });
              api.cyl(0.07, 0.07, 0.1, tx + 0.25, 0.78, tz + 0.15, 0xe8e0d0, { seg: 8 });
              api.box(1.1, 0.07, 0.26, tx, 0.36, tz - 0.7, 0xa87a52);
              api.box(1.1, 0.07, 0.26, tx, 0.36, tz + 0.7, 0xa87a52);
              api.collide(tx, tz, 1.5, 1.8);
            }
            teaTable(-1.8, 0); teaTable(1.8, 0);
            api.box(1.5, 1.6, 0.36, -w / 2 + 0.9, 0.8, -d / 2 + 0.25, wood);
            for (var s = 0; s < 2; s++) api.box(1.4, 0.05, 0.32, -w / 2 + 0.9, 0.5 + s * 0.6, -d / 2 + 0.25, 0x8a6238);
            for (var p = 0; p < 4; p++) api.cyl(0.08, 0.09, 0.14, -w / 2 + 1.35 - p * 0.3, 0.58, -d / 2 + 0.25, 0xe8e0d0, { seg: 8 });
            api.collide(-w / 2 + 0.9, -d / 2 + 0.25, 1.6, 0.5);
            api.box(1.2, 1.2, 0.16, w / 2 - 0.9, 0.6, -d / 2 + 0.15, 0x8a6238);
            for (var n = 0; n < 3; n++) api.box(1.0, 0.24, 0.04, w / 2 - 0.9, 0.4 + n * 0.34, -d / 2 + 0.1, [0xe8e0d0, 0xd8c8a8, 0xc8d0d4][n]);
            api.collide(w / 2 - 0.9, -d / 2 + 0.15, 1.3, 0.4);
            api.spot('tea', -1.8, 0, 1.9, '泡杯茶', api.talk('粗茶一盏，热气慢慢升到脸上。'));
          }
        }
      },

      // 15. #3102 居民楼 —— 光明照相馆
      {
        x: 349.2, z: 660, name: '光明照相馆',
        wall: 0xd9c8a8, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['study', 'bedroom', 'officeDesk', 'livingTV'],
        interior: {
          name: '光明照相馆',
          build: function (spec, api) {
            var w = 8, d = 6, h = 3.2;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.4, 2.2, 0.06, 0, 1.1, -d / 2 + 0.08, 0xc8c0b0);
            for (var i = 0; i < 4; i++) {
              api.box(0.06, 0.5, 0.36, -w / 2 + 0.08, 1.4, -d / 2 + 0.6 + i * 0.55, wood);
              api.box(0.03, 0.36, 0.24, -w / 2 + 0.12, 1.4, -d / 2 + 0.6 + i * 0.55, 0xd8d0c0);
            }
            api.box(1.6, 1.5, 0.4, w / 2 - 0.9, 0.75, -d / 2 + 0.25, wood);
            for (var s = 0; s < 2; s++) api.box(1.5, 0.05, 0.36, w / 2 - 0.9, 0.5 + s * 0.6, -d / 2 + 0.25, 0x8a6238);
            api.sph(0.16, w / 2 - 1.3, 0.62, -d / 2 + 0.25, 0x3a3a3a, { sy: 0.6 });
            api.cyl(0.05, 0.04, 0.4, w / 2 - 0.7, 0.62, -d / 2 + 0.25, 0x7a9a3a, { seg: 8 });
            api.sph(0.12, w / 2 - 0.7, 0.86, -d / 2 + 0.25, 0xc25a7a);
            api.collide(w / 2 - 0.9, -d / 2 + 0.25, 1.7, 0.5);
            api.box(1.3, 0.06, 0.7, -w / 2 + 1.0, 0.72, d / 2 - 1.0, 0x8a6238);
            tableLegs(api, -w / 2 + 1.0, d / 2 - 1.0, 1.3, 0.7, 0.68, 0x4a3220);
            api.box(0.16, 0.4, 0.16, -w / 2 + 1.0, 0.98, d / 2 - 1.0, 0x3a4a52);
            api.cyl(0.12, 0.1, 0.1, -w / 2 + 1.0, 1.24, d / 2 - 1.0, 0x2a3a42, { seg: 10 });
            api.collide(-w / 2 + 1.0, d / 2 - 1.0, 1.4, 0.8);
            api.cyl(0.22, 0.22, 0.4, 1.2, 0.2, 0.6, 0x8a3a3a, { seg: 12 });
            api.collide(1.2, 0.6, 0.5, 0.5);
            api.text('光 明 照 相 馆', 2.4, 0.5, 0, 2.7, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('bg', 0, -d / 2 + 0.6, 1.9, '看看背景布', api.talk('灰布背景有点发皱，旁边靠着补光灯。'));
          }
        }
      },

      // 16. #6785 旧五金铺
      {
        x: 315.7, z: 580.7, name: '旧五金铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['storage', 'workshop', 'shopDisplay', 'pantry'],
        interior: {
          name: '旧五金铺',
          build: function (spec, api) {
            var w = 10, d = 7, h = 3.4;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430, iron = 0x4a4a4a;
            api.box(3.4, 1.9, 0.36, -2.6, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.3, 0.05, 0.32, -2.6, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var bin = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a];
            for (var b = 0; b < 6; b++) api.box(0.4, 0.28, 0.28, -3.8 + b * 0.5, 0.66 + Math.floor(b / 3) * 0.55, -d / 2 + 0.25, bin[b % 4]);
            api.box(2.4, 1.6, 0.36, 2.6, 0.85, -d / 2 + 0.25, wood);
            api.box(2.2, 0.06, 0.06, 2.6, 1.7, -d / 2 + 0.1, 0x5a3a22);
            for (var t = 0; t < 4; t++) { api.box(0.06, 0.5, 0.04, 1.9 + t * 0.45, 1.42, -d / 2 + 0.1, iron); api.box(0.12, 0.1, 0.06, 1.9 + t * 0.45, 1.18, -d / 2 + 0.1, iron); }
            var bx = -2.6, bz = 1.4;
            api.box(2.6, 0.08, 0.9, bx, 0.8, bz, 0x9a7248);
            tableLegs(api, bx, bz, 2.6, 0.9, 0.76, 0x4a3220);
            api.box(0.3, 0.3, 0.22, bx - 0.8, 1.0, bz, iron);
            api.box(0.12, 0.22, 0.12, bx + 0.3, 0.95, bz, 0x3a4a52);
            api.cyl(0.05, 0.04, 0.3, bx + 0.5, 0.95, bz, 0x6a6a6a, { seg: 8 });
            api.collide(bx, bz, 2.7, 1.0);
            api.box(1.6, 0.6, 0.5, 2.6, 0.3, 1.4, wood);
            for (var p = 0; p < 4; p++) api.box(0.32, 0.34, 0.4, 2.05 + p * 0.37, 0.34, 1.4, bin[(p + 1) % 4]);
            api.collide(2.6, 1.4, 1.7, 0.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('旧 五 金 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('shelf', -2.6, -d / 2 + 0.4, 1.9, '看看零件', api.talk('螺丝、螺母、合页、铁丝，按格子码得整整齐齐。'));
            api.spot('bench', -2.6, 1.2, 1.9, '摆弄台钳', api.talk('台钳磨得发亮，旁边搁着一把生锈的扳手。'));
          }
        }
      },

      // 17. #2801 大院居民楼
      {
        x: 256, z: 620.2, name: '大院居民楼',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['e04_oldHallWin', 'livingSofa', 'elderRoom', 'bedroom', 'kitchen'],
        interior: {
          name: '大院居民楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            api.box(3.0, 1.4, 0.12, 0, 1.7, -d / 2 + 0.1, wood);
            api.box(2.8, 1.2, 0.04, 0, 1.7, -d / 2 + 0.18, 0xf0e8d0);
            var note = [0xe8e0d0, 0xd8c8a8, 0xc8d0d4, 0xd9a7b0];
            for (var n = 0; n < 5; n++) api.box(0.42, 0.5, 0.02, -1.0 + n * 0.5, 1.7, -d / 2 + 0.21, note[n % 4]);
            api.collide(0, -d / 2 + 0.1, 3.1, 0.4);
            api.box(2.4, 0.08, 0.55, w / 2 - 1.4, 0.55, -0.4, 0xa87a52);
            api.box(2.4, 0.5, 0.08, w / 2 - 1.4, 0.95, -0.62, 0x9a7248);
            api.box(0.09, 0.5, 0.5, w / 2 - 2.3, 0.28, -0.4, 0x4a4a4a);
            api.box(0.09, 0.5, 0.5, w / 2 - 0.5, 0.28, -0.4, 0x4a4a4a);
            api.collide(w / 2 - 1.4, -0.4, 2.5, 0.8);
            api.box(1.2, 0.9, 0.3, 2.4, 0.45, d / 2 - 1.3, wood);
            for (var p = 0; p < 3; p++) api.box(1.1, 0.06, 0.24, 2.4, 0.3 + p * 0.28, d / 2 - 1.3, SH(wood, 1.15));
            api.collide(2.4, d / 2 - 1.3, 1.3, 0.5);
            var bx = -w / 2 + 1.5, bz = d / 2 - 1.4;
            api.cyl(0.3, 0.3, 0.05, bx - 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.3, 0.3, 0.05, bx + 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.box(0.9, 0.05, 0.05, bx, 0.62, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx - 0.4, 0.55, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx + 0.44, 0.62, bz, 0xc23a32);
            api.collide(bx, bz, 1.3, 0.6);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('board', 0, -d / 2 + 0.4, 1.9, '看看公告', api.talk('告示栏贴着停水通知、寻物启事和一张老照片。'));
          }
        }
      },

      // 18. #2806 职工宿舍门厅
      {
        x: 358.2, z: 619.3, name: '职工宿舍门厅',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['dorm', 'elderRoom', 'bedroom', 'teaRoom'],
        interior: {
          name: '职工宿舍门厅',
          build: function (spec, api) {
            var w = 11, d = 7.5, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            var bx = -3.0, bz = -d / 2 + 1.1;
            api.box(2.4, 0.07, 1.1, bx, 0.5, bz, wood);
            api.box(2.4, 0.07, 1.1, bx, 1.6, bz, wood);
            api.box(0.08, 1.6, 1.0, bx - 1.15, 0.8, bz, 0x4a3220);
            api.box(0.08, 1.6, 1.0, bx + 1.15, 0.8, bz, 0x4a3220);
            api.box(2.2, 0.16, 0.9, bx, 0.58, bz, 0x8a9a7a);
            api.box(2.2, 0.16, 0.9, bx, 1.68, bz, 0x7a8aa0);
            api.collide(bx, bz, 2.5, 1.3);
            api.box(2.6, 0.08, 0.55, w / 2 - 1.5, 0.55, 0, 0xa87a52);
            api.box(0.09, 0.5, 0.5, w / 2 - 2.4, 0.28, 0, 0x4a4a4a);
            api.box(0.09, 0.5, 0.5, w / 2 - 0.6, 0.28, 0, 0x4a4a4a);
            api.collide(w / 2 - 1.5, 0, 2.7, 0.8);
            var tx = 2.2, tz = 1.6;
            api.box(1.4, 0.06, 0.8, tx, 0.7, tz, 0x8a6238);
            tableLegs(api, tx, tz, 1.4, 0.8, 0.66, 0x4a3220);
            api.cyl(0.13, 0.14, 0.42, tx - 0.3, 0.95, tz, 0x2f5a8a, { seg: 10 });
            api.cyl(0.07, 0.07, 0.08, tx - 0.3, 1.2, tz, 0xf0e8d8, { seg: 10 });
            for (var m = 0; m < 3; m++) api.cyl(0.09, 0.09, 0.1, tx + 0.15 + m * 0.25, 0.78, tz, 0xe8e0d0, { seg: 8 });
            api.collide(tx, tz, 1.5, 0.9);
            api.box(2.0, 0.06, 0.06, 1.5, 1.9, -d / 2 + 0.1, 0x5a3a22);
            for (var h = 0; h < 4; h++) api.box(0.05, 0.3, 0.04, 0.8 + h * 0.45, 1.7, -d / 2 + 0.1, 0x6a6a6a);
            api.collide(1.5, -d / 2 + 0.1, 2.1, 0.4);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('bed', bx, bz, 1.9, '看看铺位', api.talk('上下铺叠得整齐，枕头上绣着番号。'));
          }
        }
      },

      // 19. #2675 老院居民楼
      {
        x: 332.6, z: 580.9, name: '老院居民楼',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['kitchen', 'elderRoom', 'storage', 'livingSofa'],
        interior: {
          name: '老院居民楼',
          build: function (spec, api) {
            var w = 11, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(1.6, 1.2, 0.7, -w / 2 + 0.9, 0.6, -d / 2 + 0.9, 0x5a4a3a);
            for (var c = 0; c < 6; c++) api.cyl(0.13, 0.13, 0.12, -w / 2 + 0.55 + (c % 3) * 0.35, 0.3 + Math.floor(c / 3) * 0.45, -d / 2 + 0.9, 0x2a2a2a, { seg: 10 });
            api.collide(-w / 2 + 0.9, -d / 2 + 0.9, 1.7, 0.9);
            api.box(1.8, 1.5, 0.35, w / 2 - 0.9, 0.8, -d / 2 + 0.25, wood);
            for (var j = 0; j < 4; j++) { api.cyl(0.16, 0.18, 0.4, w / 2 - 1.5 + j * 0.4, 0.35, -d / 2 + 0.25, 0x9a6a44, { seg: 12 }); api.cyl(0.12, 0.12, 0.08, w / 2 - 1.5 + j * 0.4, 0.6, -d / 2 + 0.25, 0x7a4a2e, { seg: 12 }); }
            api.collide(w / 2 - 0.9, -d / 2 + 0.25, 1.9, 0.5);
            chair(api, -1.6, 0.6, 0, 0xb89a5a);
            chair(api, 1.6, 0.6, Math.PI, 0xa87a52);
            api.box(1.2, 0.06, 0.8, 0, 0.5, 0, 0x9a7248);
            tableLegs(api, 0, 0, 1.2, 0.8, 0.46, 0x4a3220);
            api.collide(0, 0, 1.4, 1.0);
            api.box(1.6, 1.7, 0.5, 3.2, 0.85, 1.2, 0x6a4a2e);
            api.box(1.4, 0.05, 0.44, 3.2, 0.9, 1.2, 0x8a6238);
            api.collide(3.2, 1.2, 1.7, 0.7);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('coal', -w / 2 + 0.9, -d / 2 + 0.9, 1.9, '看看煤球', api.talk('煤球码得整整齐齐，墙角堆着半袋蜂窝煤。'));
          }
        }
      },

      // 20. #3048 筒子楼公用厨房
      {
        x: 292.5, z: 690.7, name: '筒子楼公用厨房',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['kitchen', 'dining', 'pantryRoom', 'laundry'],
        interior: {
          name: '筒子楼公用厨房',
          build: function (spec, api) {
            var w = 8, d = 8.5, h = 3.2;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(2.6, 0.85, 0.7, -2.2, 0.43, -d / 2 + 0.35, 0x8a5a44);
            api.box(2.4, 0.06, 0.6, -2.2, 0.88, -d / 2 + 0.35, 0x6a4436);
            api.cyl(0.24, 0.2, 0.16, -2.8, 0.98, -d / 2 + 0.35, 0x3a3a3a, { seg: 12 });
            api.cyl(0.2, 0.17, 0.14, -1.7, 0.98, -d / 2 + 0.35, 0x4a4a4a, { seg: 12 });
            api.collide(-2.2, -d / 2 + 0.35, 2.7, 0.8);
            api.box(1.6, 1.6, 0.35, 2.2, 0.8, -d / 2 + 0.25, wood);
            for (var s = 0; s < 2; s++) api.box(1.5, 0.05, 0.3, 2.2, 0.5 + s * 0.6, -d / 2 + 0.25, 0x9a7248);
            for (var p = 0; p < 4; p++) api.cyl(0.13, 0.13, 0.08, 1.75 + p * 0.3, 0.58, -d / 2 + 0.25, 0xe8e0d0, { seg: 10 });
            api.collide(2.2, -d / 2 + 0.25, 1.7, 0.5);
            api.cyl(0.42, 0.46, 0.95, -w / 2 + 0.9, 0.48, 1.4, 0x7a8a90, { seg: 14 });
            api.cyl(0.36, 0.36, 0.06, -w / 2 + 0.9, 0.98, 1.4, 0x5a6a70, { seg: 14 });
            api.collide(-w / 2 + 0.9, 1.4, 0.8, 0.8);
            api.box(1.3, 0.06, 0.8, 2.2, 0.72, 1.5, 0x8a6238);
            tableLegs(api, 2.2, 1.5, 1.3, 0.8, 0.68, 0x4a3220);
            api.cyl(0.24, 0.24, 0.05, 2.0, 0.79, 1.5, 0x9a7248, { seg: 12 });
            api.box(0.4, 0.04, 0.18, 2.5, 0.79, 1.5, 0x8a3a3a);
            api.collide(2.2, 1.5, 1.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('stove', -2.2, -d / 2 + 0.4, 1.9, '看看灶台', api.talk('两眼灶台共用一个烟囱，锅里还温着粥。'));
          }
        }
      },

      // 21. #6784 豆腐坊
      {
        x: 314.9, z: 570.7, name: '老街豆腐坊',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['workshop', 'kitchen', 'pantry', 'storage'],
        interior: {
          name: '老街豆腐坊',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // stone mill left
            var mx = -2.4, mz = -d / 2 + 1.3;
            api.cyl(0.42, 0.46, 0.3, mx, 0.16, mz, 0x8a8a86, { seg: 14 });
            api.cyl(0.36, 0.4, 0.26, mx, 0.45, mz, 0x9a9a94, { seg: 14 });
            api.cyl(0.05, 0.05, 0.7, mx + 0.35, 0.5, mz, 0x5a3a22, { seg: 8, ry: 0.6 });
            api.box(0.5, 0.1, 0.12, mx + 0.62, 0.68, mz, 0x5a3a22);
            api.collide(mx, mz, 1.0, 1.0);
            // prep table center
            var tx = 0.4, tz = 0.6;
            api.box(2.4, 0.08, 1.0, tx, 0.78, tz, 0x9a7248);
            tableLegs(api, tx, tz, 2.4, 1.0, 0.74, 0x4a3220);
            for (var k = 0; k < 4; k++) api.box(0.4, 0.1, 0.3, tx - 0.8 + k * 0.5, 0.88, tz, 0xe8e0d0);
            api.collide(tx, tz, 2.5, 1.2);
            // soy milk barrel + vat right
            api.cyl(0.4, 0.44, 0.9, 2.6, 0.46, 1.2, 0x7a8a90, { seg: 14 });
            api.cyl(0.34, 0.34, 0.06, 2.6, 0.96, 1.2, 0x5a6a70, { seg: 14 });
            api.collide(2.6, 1.2, 0.8, 0.8);
            // wicker baskets back-right
            api.box(0.7, 0.35, 0.5, 2.6, 0.18, -d / 2 + 0.7, 0xc2a872);
            api.box(0.6, 0.3, 0.45, 2.6, 0.5, -d / 2 + 0.7, 0xb89a5a);
            api.collide(2.6, -d / 2 + 0.7, 0.9, 0.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('老 街 豆 腐 坊', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('mill', mx, mz, 1.9, '看看石磨', api.talk('石磨一圈一圈转着，豆浆顺着槽口流进木桶。'));
          }
        }
      },

      // 22. #3103 老街杂货铺
      {
        x: 349.2, z: 679, name: '老街杂货铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'dining'],
        interior: {
          name: '老街杂货铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // back goods shelves
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.36, 0.3, 0.28, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, good[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            // grain vats row right
            for (var v = 0; v < 3; v++) { api.cyl(0.32, 0.36, 0.7, 3.0, 0.36, -d / 2 + 0.7 + v * 0.9, 0x9a7248, { seg: 12 }); api.cyl(0.26, 0.26, 0.08, 3.0, 0.74, -d / 2 + 0.7 + v * 0.9, 0x7a5430, { seg: 12 }); }
            api.collide(3.0, -d / 2 + 1.6, 0.8, 2.8);
            // booze / cigarette cabinet back center
            api.box(1.8, 1.5, 0.35, 0.4, 0.8, -d / 2 + 0.25, wood);
            for (var b = 0; b < 3; b++) api.box(1.7, 0.05, 0.3, 0.4, 0.45 + b * 0.5, -d / 2 + 0.25, 0x9a7248);
            for (var ci = 0; ci < 4; ci++) api.box(0.14, 0.3, 0.16, -0.2 + ci * 0.4, 0.6, -d / 2 + 0.25, [0xc25a52, 0x2f5a8a, 0x3a6a4a, 0x8a6a3a][ci]);
            api.collide(0.4, -d / 2 + 0.25, 1.9, 0.5);
            // front counter with scale
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.cyl(0.18, 0.14, 0.16, cx + 1.0, 1.02, cz, 0x6a6a6a, { seg: 10 });
            api.box(0.5, 0.05, 0.2, cx + 1.0, 1.12, cz, 0x4a4a4a);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('grain', 3.0, -d / 2 + 1.6, 1.9, '看看粮缸', api.talk('米、面、杂粮分缸装着，盖子上压着石块。'));
          }
        }
      },

      // 23. #3038 居民楼门厅
      {
        x: 244.4, z: 640.7, name: '向阳居民楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['e04_oldHallWin', 'livingSofa', 'bedroom', 'elderRoom'],
        interior: {
          name: '向阳居民楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // mailbox bank back-left
            api.box(0.34, 1.7, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.44, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.44, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            // shoe cabinet right wall
            api.box(0.5, 1.2, 2.2, w / 2 - 0.3, 0.6, 0.4, wood);
            for (var s = 0; s < 3; s++) api.box(0.46, 0.3, 2.0, w / 2 - 0.3, 0.3 + s * 0.38, 0.4, SH(wood, 1.12));
            api.collide(w / 2 - 0.3, 0.4, 0.7, 2.4);
            // bulletin board back center
            api.box(3.0, 1.3, 0.12, -0.4, 1.7, -d / 2 + 0.1, wood);
            api.box(2.8, 1.1, 0.04, -0.4, 1.7, -d / 2 + 0.18, 0xf0e8d0);
            var note = [0xe8e0d0, 0xd8c8a8, 0xc8d0d4, 0xd9a7b0];
            for (var n = 0; n < 5; n++) api.box(0.42, 0.46, 0.02, -1.4 + n * 0.5, 1.7, -d / 2 + 0.21, note[n % 4]);
            api.collide(-0.4, -d / 2 + 0.1, 3.1, 0.4);
            // potted plants near door
            var pz = d / 2 - 1.2;
            api.cyl(0.22, 0.26, 0.4, -1.6, 0.2, pz, 0xb0694a, { seg: 10 });
            api.sph(0.3, -1.6, 0.62, pz, 0x4b7a3e, { sy: 0.8 });
            api.cyl(0.18, 0.22, 0.34, 1.6, 0.17, pz, 0x8d8f8c, { seg: 10 });
            api.sph(0.26, 1.6, 0.55, pz, 0x5d9a50, { sy: 0.85 });
            api.collide(-1.6, pz, 0.6, 0.6); api.collide(1.6, pz, 0.6, 0.6);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('board', -0.4, -d / 2 + 0.4, 1.9, '看看公告', api.talk('墙上贴着缴费通知和小区活动照片。'));
          }
        }
      },

      // 24. #3096 家属院楼
      {
        x: 306.6, z: 697.1, name: '家属院居民楼',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['kitchen', 'elderRoom', 'storage', 'teaRoom'],
        interior: {
          name: '家属院居民楼',
          build: function (spec, api) {
            var w = 10, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // sewing machine table back-left
            var sx = -2.6, sz = -d / 2 + 1.2;
            api.box(1.6, 0.08, 0.7, sx, 0.78, sz, wood);
            tableLegs(api, sx, sz, 1.6, 0.7, 0.74, 0x4a3220);
            api.box(0.5, 0.34, 0.3, sx - 0.3, 1.0, sz, 0x3a4a52);
            api.box(0.34, 0.1, 0.18, sx + 0.1, 0.92, sz, 0x3a4a52);
            api.box(0.9, 0.04, 0.3, sx, 0.32, sz, 0x5a3a22);
            api.collide(sx, sz, 1.7, 0.8);
            // grain vat right-back
            api.cyl(0.4, 0.44, 0.9, 2.6, 0.46, -d / 2 + 1.1, 0x9a7248, { seg: 14 });
            api.cyl(0.34, 0.34, 0.07, 2.6, 0.95, -d / 2 + 1.1, 0x7a5430, { seg: 14 });
            api.collide(2.6, -d / 2 + 1.1, 0.8, 0.8);
            // vegetable baskets center
            api.box(0.7, 0.3, 0.5, 0, 0.15, 0.4, 0xc2a872);
            api.box(0.6, 0.26, 0.45, 0.7, 0.13, 0.4, 0xb89a5a);
            api.sph(0.14, -0.2, 0.32, 0.4, 0x7a9a3a, { sy: 0.8 });
            api.sph(0.13, 0.2, 0.3, 0.4, 0xc25a52, { sy: 0.8 });
            api.collide(0.35, 0.4, 1.5, 0.7);
            // small stools front
            api.box(0.4, 0.06, 0.4, -1.4, 0.3, d / 2 - 1.2, 0xa87a52);
            api.box(0.07, 0.28, 0.07, -1.55, 0.14, d / 2 - 1.35, 0x4a3220);
            api.box(0.07, 0.28, 0.07, -1.25, 0.14, d / 2 - 1.35, 0x4a3220);
            api.box(0.4, 0.06, 0.4, 1.4, 0.3, d / 2 - 1.2, 0x9a6a44);
            api.box(0.07, 0.28, 0.07, 1.25, 0.14, d / 2 - 1.35, 0x4a3220);
            api.box(0.07, 0.28, 0.07, 1.55, 0.14, d / 2 - 1.35, 0x4a3220);
            api.collide(-1.4, d / 2 - 1.2, 0.5, 0.5); api.collide(1.4, d / 2 - 1.2, 0.5, 0.5);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('sew', sx, sz, 1.9, '看看缝纫机', api.talk('蝴蝶牌缝纫机，机头擦得乌黑发亮。'));
          }
        }
      },

      // 25. #6947 修车铺
      {
        x: 293.8, z: 567.3, name: '巷口修车铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['workshop', 'storage', 'warehouse', 'pantry'],
        interior: {
          name: '巷口修车铺',
          build: function (spec, api) {
            var w = 9, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430, iron = 0x4a4a4a;
            // tire stack left
            for (var t = 0; t < 3; t++) api.cyl(0.36, 0.36, 0.18, -2.8, 0.1 + t * 0.18, -d / 2 + 1.2, 0x2a2a2a, { seg: 14 });
            api.collide(-2.8, -d / 2 + 1.2, 0.9, 0.9);
            // tool rack back wall
            api.box(2.6, 1.7, 0.12, 0.6, 0.95, -d / 2 + 0.1, 0x5a4a3a);
            for (var h = 0; h < 5; h++) { api.box(0.07, 0.5, 0.05, -0.5 + h * 0.55, 1.1, -d / 2 + 0.18, iron); api.box(0.14, 0.12, 0.06, -0.5 + h * 0.55, 0.85, -d / 2 + 0.18, iron); }
            api.collide(0.6, -d / 2 + 0.1, 2.7, 0.4);
            // repair stand center
            var rx = 0.4, rz = 0.8;
            api.box(1.8, 0.08, 0.7, rx, 0.78, rz, 0x9a7248);
            tableLegs(api, rx, rz, 1.8, 0.7, 0.74, 0x4a3220);
            api.box(0.5, 0.1, 0.3, rx - 0.5, 0.88, rz, 0x3a3a3a);
            api.cyl(0.06, 0.05, 0.5, rx + 0.3, 0.9, rz, 0x6a6a6a, { seg: 8 });
            api.collide(rx, rz, 1.9, 0.9);
            // pump + parts box right
            api.cyl(0.16, 0.18, 0.7, 2.8, 0.35, 1.4, 0x3a6a4a, { seg: 10 });
            api.box(0.3, 0.12, 0.12, 2.8, 0.76, 1.4, 0x3a3a3a);
            api.box(0.7, 0.35, 0.5, 2.6, 0.18, -d / 2 + 0.6, 0x8a5a44);
            api.collide(2.8, 1.4, 0.6, 0.6); api.collide(2.6, -d / 2 + 0.6, 0.8, 0.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('巷 口 修 车 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('rack', 0.6, -d / 2 + 0.3, 1.9, '看看工具', api.talk('扳手套筒挂了一排，机油味混着橡胶味。'));
          }
        }
      },

      // 26. #3097 老单元楼
      {
        x: 321.5, z: 697.1, name: '和平单元楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['e04_oldHallWin', 'elderRoom', 'livingTV', 'bedroom'],
        interior: {
          name: '和平单元楼',
          build: function (spec, api) {
            var w = 10, d = 7.5, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // mailbox bank left
            api.box(0.34, 1.6, 2.2, -w / 2 + 0.24, 1.5, -d / 2 + 1.5, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.5, 0.4, 2.3);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.28, 0.55, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.85 + c * 0.66, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.32, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.85 + c * 0.66, 0xd8b46a);
            }
            // old TV on stand right-back
            api.box(1.6, 0.5, 0.4, 2.8, 1.0, -d / 2 + 0.3, wood);
            api.box(1.4, 0.34, 0.06, 2.8, 1.0, -d / 2 + 0.1, 0x2a2a2a);
            api.box(1.3, 0.26, 0.04, 2.8, 1.0, -d / 2 + 0.06, 0x3a4a42);
            api.cyl(0.02, 0.02, 0.5, 3.3, 1.4, -d / 2 + 0.3, 0x6a6a6a, { seg: 6, rx: 0.4 });
            api.collide(2.8, -d / 2 + 0.3, 1.7, 0.6);
            // bench center-right
            api.box(2.2, 0.08, 0.55, 1.6, 0.55, 1.2, 0xa87a52);
            api.box(2.2, 0.5, 0.08, 1.6, 0.95, 1.0, 0x9a7248);
            api.box(0.09, 0.5, 0.5, 0.7, 0.28, 1.2, 0x4a4a4a);
            api.box(0.09, 0.5, 0.5, 2.5, 0.28, 1.2, 0x4a4a4a);
            api.collide(1.6, 1.2, 2.3, 0.8);
            // notice slip on back center
            api.box(1.6, 1.1, 0.1, -0.4, 1.6, -d / 2 + 0.1, wood);
            api.box(1.4, 0.9, 0.04, -0.4, 1.6, -d / 2 + 0.18, 0xf0e8d0);
            api.collide(-0.4, -d / 2 + 0.1, 1.7, 0.4);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('tv', 2.8, -d / 2 + 0.3, 1.9, '看看旧电视', api.talk('黑白电视机壳泛黄，天线还支着。'));
          }
        }
      },

      // 27. #3146 电梯厅
      {
        x: 373.4, z: 640.7, name: '新城居民楼',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['livingSofa', 'livingTV', 'teaRoom', 'bedroom'],
        interior: {
          name: '新城居民楼',
          build: function (spec, api) {
            var w = 11, d = 7.5, h = 3.4;
            api.room(w, d, h, { floor: 0xb9c0c0, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // sofa back-left
            api.box(2.6, 0.4, 0.85, -2.6, 0.25, -d / 2 + 0.5, 0x5a7aa2);
            api.box(2.4, 0.16, 0.7, -2.6, 0.5, -d / 2 + 0.5, 0x6a8ab2);
            api.box(2.6, 0.6, 0.16, -2.6, 0.62, -d / 2 + 0.15, 0x4a6a92);
            api.collide(-2.6, -d / 2 + 0.5, 2.7, 1.0);
            // coffee table center
            var tx = -0.6, tz = 0.8;
            api.box(1.6, 0.06, 0.9, tx, 0.42, tz, 0x8a6238);
            tableLegs(api, tx, tz, 1.6, 0.9, 0.38, 0x4a3220);
            api.cyl(0.12, 0.1, 0.1, tx - 0.3, 0.5, tz, 0xe8e0d0, { seg: 10 });
            api.collide(tx, tz, 1.7, 1.1);
            // notice board right
            api.box(1.8, 1.4, 0.12, 2.8, 1.6, -d / 2 + 0.1, wood);
            api.box(1.6, 1.2, 0.04, 2.8, 1.6, -d / 2 + 0.18, 0xf0e8d0);
            var note = [0xe8e0d0, 0xd8c8a8, 0xc8d0d4, 0xd9a7b0];
            for (var n = 0; n < 4; n++) api.box(0.4, 0.44, 0.02, 2.3 + (n % 2) * 0.5, 1.4 + Math.floor(n / 2) * 0.5, -d / 2 + 0.21, note[n % 4]);
            api.collide(2.8, -d / 2 + 0.1, 1.9, 0.4);
            // tall plant front-right
            var pz = d / 2 - 1.2;
            api.cyl(0.22, 0.26, 0.4, 1.8, 0.2, pz, 0x8d8f8c, { seg: 10 });
            api.sph(0.3, 1.8, 0.66, pz, 0x5d9a50, { sy: 0.9 });
            api.sph(0.22, 2.1, 0.95, pz - 0.05, 0x6cae5a, { sy: 0.9 });
            api.collide(1.8, pz, 0.7, 0.7);
            // elevator doors back center
            api.box(1.6, 2.2, 0.1, -0.2, 1.1, -d / 2 + 0.05, 0x8a8a86);
            api.box(0.06, 2.0, 0.06, -0.2, 1.1, -d / 2 + 0.12, 0x5a5a56);
            api.collide(-0.2, -d / 2 + 0.05, 1.7, 0.3);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('board', 2.8, -d / 2 + 0.3, 1.9, '看看公告', api.talk('电梯检修通知贴在软木板上，旁边还有快递柜指引。'));
          }
        }
      },

      // 28. #2676 小院楼
      {
        x: 348.5, z: 579.6, name: '小院居民楼',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['kitchen', 'elderRoom', 'storage', 'teaRoom'],
        interior: {
          name: '小院居民楼',
          build: function (spec, api) {
            var w = 10, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // wood stove back-left
            api.box(1.4, 0.8, 0.7, -2.8, 0.4, -d / 2 + 0.35, 0x4a4a4a);
            api.box(1.2, 0.06, 0.6, -2.8, 0.84, -d / 2 + 0.35, 0x3a3a3a);
            api.cyl(0.22, 0.18, 0.16, -3.1, 0.96, -d / 2 + 0.35, 0x2a2a2a, { seg: 12 });
            api.collide(-2.8, -d / 2 + 0.35, 1.5, 0.8);
            // water vat center-left
            api.cyl(0.42, 0.46, 0.95, -1.2, 0.48, 1.4, 0x7a8a90, { seg: 14 });
            api.cyl(0.36, 0.36, 0.06, -1.2, 0.98, 1.4, 0x5a6a70, { seg: 14 });
            api.collide(-1.2, 1.4, 0.8, 0.8);
            // bamboo lounge right
            api.box(1.8, 0.08, 0.6, 2.4, 0.45, 0.6, 0xb89a5a);
            api.box(1.8, 0.4, 0.07, 2.4, 0.75, 0.35, 0xa87a52);
            api.box(0.08, 0.45, 0.55, 1.6, 0.25, 0.6, 0x4a3220);
            api.box(0.08, 0.45, 0.55, 3.2, 0.25, 0.6, 0x4a3220);
            api.collide(2.4, 0.6, 1.9, 0.9);
            // old cabinet back-right
            api.box(1.6, 1.7, 0.5, 2.6, 0.85, -d / 2 + 0.3, 0x6a4a2e);
            api.box(1.4, 0.05, 0.44, 2.6, 0.9, -d / 2 + 0.3, 0x8a6238);
            api.collide(2.6, -d / 2 + 0.3, 1.7, 0.7);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('stove', -2.8, -d / 2 + 0.35, 1.9, '看看柴灶', api.talk('灶膛里柴火噼啪响，铁锅上蒸着窝头。'));
          }
        }
      },

      // 29. #6946 粮油铺
      {
        x: 282.3, z: 567.3, name: '诚信粮油铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['pantry', 'storage', 'shopDisplay', 'warehouse'],
        interior: {
          name: '诚信粮油铺',
          build: function (spec, api) {
            var w = 9, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // rice vats row back
            for (var v = 0; v < 3; v++) { var gx = -2.6 + v * 2.6; api.cyl(0.36, 0.4, 0.75, gx, 0.38, -d / 2 + 0.7, 0x9a7248, { seg: 12 }); api.cyl(0.3, 0.3, 0.08, gx, 0.78, -d / 2 + 0.7, 0x7a5430, { seg: 12 }); }
            api.collide(-2.6, -d / 2 + 0.7, 0.8, 0.8); api.collide(0, -d / 2 + 0.7, 0.8, 0.8); api.collide(2.6, -d / 2 + 0.7, 0.8, 0.8);
            // flour sacks center
            for (var s = 0; s < 3; s++) api.box(0.6, 0.45, 0.4, -0.8 + s * 0.8, 0.24, 0.6, 0xd8c8a8);
            api.box(0.55, 0.4, 0.36, 0.4, 0.66, 0.6, 0xc8b898);
            api.collide(0, 0.6, 2.4, 0.7);
            // counter with scale front-right
            var cx = 2.2, cz = 1.6;
            api.box(2.0, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(1.8, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.cyl(0.2, 0.16, 0.16, cx - 0.4, 1.02, cz, 0x6a6a6a, { seg: 10 });
            api.box(0.5, 0.05, 0.2, cx - 0.4, 1.12, cz, 0x4a4a4a);
            api.collide(cx, cz, 2.1, 0.9);
            // small cabinet left-front
            api.box(1.2, 1.0, 0.4, -2.6, 0.5, 1.6, wood);
            for (var f = 0; f < 2; f++) api.box(1.1, 0.05, 0.36, -2.6, 0.35 + f * 0.45, 1.6, SH(wood, 1.12));
            api.collide(-2.6, 1.6, 1.3, 0.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('诚 信 粮 油 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('vat', 0, -d / 2 + 0.7, 1.9, '看看米缸', api.talk('缸里新碾的米，颜色发白，闻着有稻香。'));
          }
        }
      },

      // 30. #3152 居民楼门厅
      {
        x: 370.9, z: 660.8, name: '望江居民楼',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['e04_oldHallWin', 'livingSofa', 'bedroom', 'elderRoom'],
        interior: {
          name: '望江居民楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // mailbox bank back-left
            api.box(0.34, 1.7, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.44, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.44, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            // shoe cabinet right
            api.box(0.5, 1.2, 2.2, w / 2 - 0.3, 0.6, -0.2, wood);
            for (var s = 0; s < 3; s++) api.box(0.46, 0.3, 2.0, w / 2 - 0.3, 0.3 + s * 0.38, -0.2, SH(wood, 1.12));
            api.collide(w / 2 - 0.3, -0.2, 0.7, 2.4);
            // fish tank back center
            api.box(2.0, 1.2, 0.3, 0.2, 1.0, -d / 2 + 0.2, 0x3a4a52);
            api.box(1.8, 1.0, 0.04, 0.2, 1.0, -d / 2 + 0.36, 0x9ac0d0, { basic: true });
            api.sph(0.1, -0.3, 1.0, -d / 2 + 0.3, 0xe8e0d0, { sy: 0.6 });
            api.sph(0.09, 0.5, 0.9, -d / 2 + 0.3, 0xd8a04a, { sy: 0.6 });
            api.collide(0.2, -d / 2 + 0.2, 2.1, 0.5);
            // seats front
            chair(api, -1.6, 1.6, 0, 0xb89a5a);
            chair(api, 1.6, 1.6, Math.PI, 0xa87a52);
            api.box(1.2, 0.06, 0.8, 0, 0.5, 1.6, 0x8a6238);
            tableLegs(api, 0, 1.6, 1.2, 0.8, 0.46, 0x4a3220);
            api.collide(0, 1.6, 1.5, 1.0);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('fish', 0.2, -d / 2 + 0.3, 1.9, '看看鱼缸', api.talk('金鱼在水草间打转，缸壁擦得透亮。'));
          }
        }
      },

      // 31. #3043 筒子楼门厅
      {
        x: 281, z: 697.1, name: '筒子楼门厅',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['elderRoom', 'storage', 'teaRoom', 'dorm'],
        interior: {
          name: '筒子楼门厅',
          build: function (spec, api) {
            var w = 10, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // public phone on back wall
            api.box(0.6, 0.9, 0.12, -2.6, 1.5, -d / 2 + 0.1, 0x3a4a52);
            api.box(0.16, 0.4, 0.08, -2.6, 1.5, -d / 2 + 0.04, 0x2a2a2a);
            api.cyl(0.05, 0.05, 0.4, -2.3, 1.3, -d / 2 + 0.1, 0x6a6a6a, { seg: 8 });
            api.collide(-2.6, -d / 2 + 0.1, 0.8, 0.4);
            // pickle jars row right-back
            for (var j = 0; j < 4; j++) { api.cyl(0.17, 0.19, 0.42, 2.8, 0.36, -d / 2 + 0.6 + j * 0.7, 0x9a6a44, { seg: 12 }); api.cyl(0.13, 0.13, 0.08, 2.8, 0.64, -d / 2 + 0.6 + j * 0.7, 0x7a4a2e, { seg: 12 }); }
            api.collide(2.8, -d / 2 + 1.65, 0.7, 2.8);
            // thermos + mugs on small table center
            var tx = -0.6, tz = 0.6;
            api.box(1.4, 0.06, 0.8, tx, 0.7, tz, 0x8a6238);
            tableLegs(api, tx, tz, 1.4, 0.8, 0.66, 0x4a3220);
            api.cyl(0.13, 0.14, 0.42, tx - 0.3, 0.95, tz, 0x2f5a8a, { seg: 10 });
            api.cyl(0.07, 0.07, 0.08, tx - 0.3, 1.2, tz, 0xf0e8d8, { seg: 10 });
            for (var m = 0; m < 3; m++) api.cyl(0.09, 0.09, 0.1, tx + 0.15 + m * 0.25, 0.78, tz, 0xe8e0d0, { seg: 8 });
            api.collide(tx, tz, 1.5, 0.9);
            // long bench front-right
            api.box(2.2, 0.08, 0.55, 1.8, 0.55, d / 2 - 1.2, 0xa87a52);
            api.box(2.2, 0.5, 0.08, 1.8, 0.95, d / 2 - 1.4, 0x9a7248);
            api.box(0.09, 0.5, 0.5, 0.9, 0.28, d / 2 - 1.2, 0x4a4a4a);
            api.box(0.09, 0.5, 0.5, 2.7, 0.28, d / 2 - 1.2, 0x4a4a4a);
            api.collide(1.8, d / 2 - 1.2, 2.3, 0.8);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('phone', -2.6, -d / 2 + 0.3, 1.9, '看看公用电话', api.talk('拨号盘磨得发亮，听筒线打了好几个结。'));
          }
        }
      },

      // 32. #6952 早点铺
      {
        x: 303, z: 562, name: '巷口早点铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['kitchen', 'pantry', 'dining', 'storage'],
        interior: {
          name: '巷口早点铺',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.0;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // stove back-left
            api.box(1.6, 0.8, 0.7, -2.4, 0.4, -d / 2 + 0.35, 0x8a5a44);
            api.box(1.4, 0.06, 0.6, -2.4, 0.84, -d / 2 + 0.35, 0x6a4436);
            api.cyl(0.24, 0.2, 0.16, -2.8, 0.96, -d / 2 + 0.35, 0x3a3a3a, { seg: 12 });
            api.collide(-2.4, -d / 2 + 0.35, 1.7, 0.8);
            // steamer stack on prep table center
            var tx = 0.6, tz = -0.2;
            api.box(2.2, 0.08, 1.0, tx, 0.78, tz, 0x9a7248);
            tableLegs(api, tx, tz, 2.2, 1.0, 0.74, 0x4a3220);
            for (var k = 0; k < 3; k++) api.cyl(0.3, 0.3, 0.16, tx - 0.5, 0.9 + k * 0.16, tz, 0xc2a872, { seg: 12 });
            for (var k2 = 0; k2 < 2; k2++) api.cyl(0.28, 0.28, 0.15, tx + 0.4, 0.9 + k2 * 0.15, tz, 0xb89a5a, { seg: 12 });
            api.collide(tx, tz, 2.3, 1.2);
            // long stools front
            api.box(1.6, 0.06, 0.4, -1.6, 0.3, d / 2 - 1.2, 0xa87a52);
            api.box(0.08, 0.28, 0.35, -2.2, 0.14, d / 2 - 1.2, 0x4a3220);
            api.box(0.08, 0.28, 0.35, -1.0, 0.14, d / 2 - 1.2, 0x4a3220);
            api.box(1.6, 0.06, 0.4, 1.6, 0.3, d / 2 - 1.2, 0x9a6a44);
            api.box(0.08, 0.28, 0.35, 1.0, 0.14, d / 2 - 1.2, 0x4a3220);
            api.box(0.08, 0.28, 0.35, 2.2, 0.14, d / 2 - 1.2, 0x4a3220);
            api.collide(-1.6, d / 2 - 1.2, 1.7, 0.6); api.collide(1.6, d / 2 - 1.2, 1.7, 0.6);
            // dough basket right
            api.box(0.7, 0.35, 0.5, 2.8, 0.18, -d / 2 + 0.6, 0xc2a872);
            api.collide(2.8, -d / 2 + 0.6, 0.8, 0.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('巷 口 早 点 铺', 2.6, 0.55, 0, 2.55, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('steam', tx, tz, 1.9, '看看蒸笼', api.talk('蒸笼摞得老高，包子掀开盖冒起白汽。'));
          }
        }
      },

      // 33. #3044 老式住宅门厅
      {
        x: 240.8, z: 658.9, name: '老巷住宅',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['elderRoom', 'livingSofa', 'teaRoom', 'bedroom'],
        interior: {
          name: '老巷住宅',
          build: function (spec, api) {
            var w = 11, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // wood cabinet back-left
            api.box(1.8, 1.7, 0.5, -3.0, 0.85, -d / 2 + 0.3, wood);
            api.box(1.6, 0.05, 0.44, -3.0, 0.9, -d / 2 + 0.3, 0x8a6238);
            api.box(1.6, 0.6, 0.06, -3.0, 1.5, -d / 2 + 0.32, SH(wood, 1.1));
            api.collide(-3.0, -d / 2 + 0.3, 1.9, 0.7);
            // wicker chairs + tea table center
            chair(api, -1.4, 0.8, 0, 0xb89a5a);
            chair(api, 1.4, 0.8, Math.PI, 0xa87a52);
            api.box(1.3, 0.06, 0.9, 0, 0.5, 0.8, 0x9a7248);
            tableLegs(api, 0, 0.8, 1.3, 0.9, 0.46, 0x4a3220);
            api.cyl(0.12, 0.1, 0.1, -0.3, 0.58, 0.8, 0xe8e0d0, { seg: 10 });
            api.collide(0, 0.8, 1.5, 1.1);
            // old clock on stand right-back
            api.box(0.5, 0.9, 0.4, 3.0, 0.45, -d / 2 + 0.4, 0x6a4a2e);
            api.cyl(0.26, 0.26, 0.06, 3.0, 1.15, -d / 2 + 0.4, 0xf0e8d8, { seg: 14, rx: Math.PI / 2 });
            api.box(0.03, 0.16, 0.02, 3.0, 1.15, -d / 2 + 0.36, 0x2a2a2a);
            api.collide(3.0, -d / 2 + 0.4, 0.7, 0.7);
            // sideboard right-front
            api.box(1.6, 1.0, 0.45, 2.8, 0.5, 1.6, wood);
            for (var f = 0; f < 2; f++) api.box(1.5, 0.05, 0.4, 2.8, 0.35 + f * 0.45, 1.6, SH(wood, 1.12));
            api.collide(2.8, 1.6, 1.7, 0.6);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('clock', 3.0, -d / 2 + 0.4, 1.9, '看看老座钟', api.talk('座钟慢悠悠走着，钟摆一晃一晃。'));
          }
        }
      },

      // 34. #3098 老街布店
      {
        x: 338.9, z: 696.4, name: '锦绣布店',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'workshop', 'storage', 'pantry'],
        interior: {
          name: '锦绣布店',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            var cloth = [0xc25a52, 0x5a7aa2, 0x7a9a5a, 0xc8a04a, 0x8a6aa2, 0x9a5a7a];
            // cloth roll wall back
            api.box(3.6, 2.0, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            for (var c = 0; c < 6; c++) { api.cyl(0.16, 0.16, 0.5, -4.1 + c * 0.5, 0.72, -d / 2 + 0.25, cloth[c], { seg: 10 }); api.box(0.5, 0.34, 0.3, -4.1 + c * 0.5, 1.45, -d / 2 + 0.25, cloth[(c + 2) % 6]); }
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            // hanging cloth samples right
            api.box(2.2, 0.06, 0.06, 2.8, 2.0, -d / 2 + 0.1, 0x5a3a22);
            for (var h = 0; h < 4; h++) api.box(0.42, 1.2, 0.08, 2.1 + h * 0.46, 1.4, -d / 2 + 0.1, cloth[h % 6]);
            api.collide(2.8, -d / 2 + 0.1, 2.3, 0.4);
            // front counter
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.box(0.5, 0.03, 0.18, cx + 1.0, 0.98, cz, 0xd8b46a);
            api.collide(cx, cz, 3.5, 0.9);
            // folded cloth stack left-front
            api.box(0.8, 0.12, 0.5, -2.6, 0.1, 1.6, cloth[0]);
            api.box(0.75, 0.1, 0.46, -2.6, 0.24, 1.6, cloth[1]);
            api.box(0.7, 0.1, 0.42, -2.6, 0.36, 1.6, cloth[3]);
            api.collide(-2.6, 1.6, 0.9, 0.7);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('锦 绣 布 店', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('cloth', -2.8, -d / 2 + 0.4, 1.9, '看看布料', api.talk('绸缎棉布摞了一柜，花色从素净到鲜亮。'));
          }
        }
      },

      // 35. #2800 老居民楼
      {
        x: 235.9, z: 621.8, name: '青石板老楼',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['kitchen', 'elderRoom', 'storage', 'teaRoom'],
        interior: {
          name: '青石板老楼',
          build: function (spec, api) {
            var w = 11, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // coal stove back-left
            api.cyl(0.22, 0.24, 0.55, -w / 2 + 1.5, 0.28, -d / 2 + 1.2, 0x4a4a4a, { seg: 12 });
            api.cyl(0.16, 0.18, 0.26, -w / 2 + 1.5, 0.68, -d / 2 + 1.2, 0xc8a83a, { seg: 12 });
            api.box(0.04, 0.04, 0.24, -w / 2 + 1.68, 0.74, -d / 2 + 1.2, 0x6a6a6a);
            api.collide(-w / 2 + 1.5, -d / 2 + 1.2, 0.5, 0.5);
            // old bookshelf back-right
            api.box(1.8, 1.8, 0.35, w / 2 - 1.0, 0.9, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(1.7, 0.05, 0.3, w / 2 - 1.0, 0.45 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var bookc = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a, 0x4a4a5a];
            for (var b = 0; b < 9; b++) api.box(0.12, 0.34, 0.22, w / 2 - 1.6 + b * 0.19, 0.64 + Math.floor(b / 5) * 0.55, -d / 2 + 0.25, bookc[b % 5]);
            api.collide(w / 2 - 1.0, -d / 2 + 0.25, 1.9, 0.5);
            // bicycle corner center-left
            var bx = -1.4, bz = 1.4;
            api.cyl(0.3, 0.3, 0.05, bx - 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.3, 0.3, 0.05, bx + 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.box(0.9, 0.05, 0.05, bx, 0.62, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx - 0.4, 0.55, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx + 0.44, 0.62, bz, 0xc23a32);
            api.collide(bx, bz, 1.3, 0.6);
            // bamboo chairs + low table right-front
            chair(api, 1.6, 0.8, 0, 0xb89a5a);
            chair(api, 2.6, 0.8, Math.PI, 0xa87a52);
            api.box(1.0, 0.06, 0.7, 2.1, 0.45, 0.8, 0x8a6238);
            tableLegs(api, 2.1, 0.8, 1.0, 0.7, 0.42, 0x4a3220);
            api.collide(2.1, 0.8, 1.3, 1.0);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('books', w / 2 - 1.0, -d / 2 + 0.4, 1.9, '翻翻旧书', api.talk('书架上堆着旧杂志和连环画，纸都发脆了。'));
          }
        }
      },

      // 36. #2807 烟茶副食店
      {
        x: 378.1, z: 619.1, name: '利民副食店',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'dining'],
        interior: {
          name: '利民副食店',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // back shelves with cans / tins
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var tin = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.cyl(0.13, 0.13, 0.26, -4.1 + g * 0.6, 0.64 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, tin[g % 5], { seg: 10 });
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            // booze / tea cabinet back center
            api.box(1.8, 1.5, 0.35, 0.4, 0.8, -d / 2 + 0.25, wood);
            for (var b = 0; b < 3; b++) api.box(1.7, 0.05, 0.3, 0.4, 0.45 + b * 0.5, -d / 2 + 0.25, 0x9a7248);
            for (var ci = 0; ci < 4; ci++) api.box(0.14, 0.3, 0.16, -0.2 + ci * 0.4, 0.6, -d / 2 + 0.25, [0xc25a52, 0x2f5a8a, 0x3a6a4a, 0x8a6a3a][ci]);
            api.collide(0.4, -d / 2 + 0.25, 1.9, 0.5);
            // dried goods baskets right
            for (var k = 0; k < 3; k++) api.box(0.7, 0.35, 0.5, 2.8, 0.18, -d / 2 + 0.6 + k * 0.9, 0xc2a872);
            api.collide(2.8, -d / 2 + 1.5, 0.9, 2.8);
            // front counter with hanging scale
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.cyl(0.16, 0.12, 0.18, cx + 1.0, 1.04, cz, 0x6a6a6a, { seg: 10 });
            api.box(0.44, 0.05, 0.18, cx + 1.0, 1.14, cz, 0x4a4a4a);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('tin', -2.8, -d / 2 + 0.4, 1.9, '看看罐头', api.talk('酱油、咸菜、罐头瓶子排满货架，标签贴着价。'));
          }
        }
      },

      // 37. #6783 老点心铺
      {
        x: 314.3, z: 559.4, name: '老巷点心铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['pantry', 'kitchen', 'shopDisplay', 'storage'],
        interior: {
          name: '老巷点心铺',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // pastry cabinet back wall
            api.box(2.6, 1.5, 0.35, 0, 0.8, -d / 2 + 0.25, wood);
            for (var s = 0; s < 2; s++) api.box(2.5, 0.05, 0.3, 0, 0.5 + s * 0.6, -d / 2 + 0.25, 0x9a7248);
            for (var p = 0; p < 6; p++) api.box(0.34, 0.16, 0.26, -1.0 + (p % 3) * 1.0, 0.62 + Math.floor(p / 3) * 0.6, -d / 2 + 0.25, [0xd8b46a, 0xc88a5a, 0xb87a4a][p % 3]);
            api.collide(0, -d / 2 + 0.25, 2.7, 0.5);
            // prep table center
            var tx = -0.6, tz = 0.6;
            api.box(2.2, 0.08, 1.0, tx, 0.78, tz, 0x9a7248);
            tableLegs(api, tx, tz, 2.2, 1.0, 0.74, 0x4a3220);
            for (var k = 0; k < 4; k++) api.box(0.36, 0.1, 0.28, tx - 0.8 + k * 0.5, 0.88, tz, 0xe8e0d0);
            api.collide(tx, tz, 2.3, 1.2);
            // steamer stack left
            for (var st = 0; st < 3; st++) api.cyl(0.3, 0.3, 0.16, -2.8, 0.1 + st * 0.16, 0.8, 0xc2a872, { seg: 12 });
            api.collide(-2.8, 0.8, 0.8, 0.8);
            // sugar jars right
            for (var j = 0; j < 3; j++) { api.cyl(0.16, 0.18, 0.4, 2.8, 0.36, -d / 2 + 0.6 + j * 0.7, 0xe8e0d0, { seg: 12 }); api.cyl(0.12, 0.12, 0.08, 2.8, 0.64, -d / 2 + 0.6 + j * 0.7, 0xd8c8a8, { seg: 12 }); }
            api.collide(2.8, -d / 2 + 1.65, 0.7, 2.8);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('老 巷 点 心 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('pastry', 0, -d / 2 + 0.4, 1.9, '看看糕点', api.talk('酥饼、桃酥、蜜三刀，用油纸包着递过来。'));
          }
        }
      },

      // 38. #6945 竹器铺
      {
        x: 271.4, z: 567.3, name: '老陈竹器铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['storage', 'workshop', 'warehouse', 'pantry'],
        interior: {
          name: '老陈竹器铺',
          build: function (spec, api) {
            var w = 9, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var bamboo = 0xb89a5a;
            // bamboo baskets on back rack
            api.box(2.6, 1.6, 0.3, 0, 0.8, -d / 2 + 0.2, 0x5a4a3a);
            for (var b = 0; b < 5; b++) { api.box(0.5, 0.34, 0.4, -1.0 + (b % 3) * 1.0, 0.4 + Math.floor(b / 3) * 0.6, -d / 2 + 0.2, bamboo); api.box(0.44, 0.06, 0.34, -1.0 + (b % 3) * 1.0, 0.58 + Math.floor(b / 3) * 0.6, -d / 2 + 0.2, 0x9a7a44); }
            api.collide(0, -d / 2 + 0.2, 2.7, 0.5);
            // bamboo chairs left
            chair(api, -2.8, 0.6, 0, bamboo);
            chair(api, -2.8, 1.6, Math.PI, 0xa87a52);
            api.collide(-2.8, 1.1, 0.9, 1.3);
            // brooms / rakes leaning right wall
            for (var h = 0; h < 4; h++) { api.box(0.06, 1.4, 0.05, 3.4, 0.7, -d / 2 + 0.5 + h * 0.55, 0x9a7a44); api.box(0.16, 0.3, 0.08, 3.4, 0.15, -d / 2 + 0.5 + h * 0.55, bamboo); }
            api.collide(3.4, -d / 2 + 1.3, 0.5, 2.6);
            // woven stools center
            api.box(0.42, 0.06, 0.42, 0.6, 0.3, 0.8, bamboo);
            api.box(0.07, 0.28, 0.07, 0.45, 0.14, 0.65, 0x4a3220);
            api.box(0.07, 0.28, 0.07, 0.75, 0.14, 0.65, 0x4a3220);
            api.box(0.42, 0.06, 0.42, 1.5, 0.3, 0.8, 0xa87a52);
            api.collide(1.05, 0.8, 1.5, 0.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('老 陈 竹 器 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('basket', 0, -d / 2 + 0.3, 1.9, '看看竹筐', api.talk('竹篮竹筐编得密实，泛着一层温润的黄。'));
          }
        }
      },

      // 39. #2677 单位家属楼
      {
        x: 362.8, z: 580.3, name: '单位家属楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['e04_oldHallWin', 'livingSofa', 'elderRoom', 'bedroom'],
        interior: {
          name: '单位家属楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // mailbox bank back-left
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            // bench + newspaper rack center-right
            api.box(2.4, 0.08, 0.55, 1.6, 0.55, 0.2, 0xa87a52);
            api.box(2.4, 0.5, 0.08, 1.6, 0.95, -0.02, 0x9a7248);
            api.box(0.09, 0.5, 0.5, 0.7, 0.28, 0.2, 0x4a4a4a);
            api.box(0.09, 0.5, 0.5, 2.5, 0.28, 0.2, 0x4a4a4a);
            api.collide(1.6, 0.2, 2.5, 0.8);
            api.box(1.2, 0.9, 0.3, 2.6, 0.45, d / 2 - 1.3, wood);
            for (var p = 0; p < 3; p++) api.box(1.1, 0.06, 0.24, 2.6, 0.3 + p * 0.28, d / 2 - 1.3, SH(wood, 1.15));
            api.collide(2.6, d / 2 - 1.3, 1.3, 0.5);
            // bicycle corner left-front
            var bx = -w / 2 + 1.6, bz = d / 2 - 1.4;
            api.cyl(0.3, 0.3, 0.05, bx - 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.3, 0.3, 0.05, bx + 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.box(0.9, 0.05, 0.05, bx, 0.62, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx - 0.4, 0.55, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx + 0.44, 0.62, bz, 0xc23a32);
            api.collide(bx, bz, 1.3, 0.6);
            // notice board back center
            api.box(2.6, 1.2, 0.12, -0.4, 1.6, -d / 2 + 0.1, wood);
            api.box(2.4, 1.0, 0.04, -0.4, 1.6, -d / 2 + 0.18, 0xf0e8d0);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('board', -0.4, -d / 2 + 0.4, 1.9, '看看公告', api.talk('宣传栏贴着工厂通知和劳模照片。'));
          }
        }
      },

      // 40. #2688 教工宿舍门厅
      {
        x: 328.1, z: 557.5, name: '教工宿舍',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['dorm', 'elderRoom', 'bedroom', 'teaRoom'],
        interior: {
          name: '教工宿舍',
          build: function (spec, api) {
            var w = 10, d = 7.5, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // bunk bed back-left
            var bx = -3.0, bz = -d / 2 + 1.1;
            api.box(2.4, 0.07, 1.1, bx, 0.5, bz, wood);
            api.box(2.4, 0.07, 1.1, bx, 1.6, bz, wood);
            api.box(0.08, 1.6, 1.0, bx - 1.15, 0.8, bz, 0x4a3220);
            api.box(0.08, 1.6, 1.0, bx + 1.15, 0.8, bz, 0x4a3220);
            api.box(2.2, 0.16, 0.9, bx, 0.58, bz, 0x8a9a7a);
            api.box(2.2, 0.16, 0.9, bx, 1.68, bz, 0x7a8aa0);
            api.collide(bx, bz, 2.5, 1.3);
            // long bench right
            api.box(2.4, 0.08, 0.55, w / 2 - 1.5, 0.55, 0, 0xa87a52);
            api.box(0.09, 0.5, 0.5, w / 2 - 2.4, 0.28, 0, 0x4a4a4a);
            api.box(0.09, 0.5, 0.5, w / 2 - 0.6, 0.28, 0, 0x4a4a4a);
            api.collide(w / 2 - 1.5, 0, 2.5, 0.8);
            // thermos + mugs table center
            var tx = 0.6, tz = 1.6;
            api.box(1.4, 0.06, 0.8, tx, 0.7, tz, 0x8a6238);
            tableLegs(api, tx, tz, 1.4, 0.8, 0.66, 0x4a3220);
            api.cyl(0.13, 0.14, 0.42, tx - 0.3, 0.95, tz, 0x3a6a8a, { seg: 10 });
            api.cyl(0.07, 0.07, 0.08, tx - 0.3, 1.2, tz, 0xf0e8d8, { seg: 10 });
            for (var m = 0; m < 3; m++) api.cyl(0.09, 0.09, 0.1, tx + 0.15 + m * 0.25, 0.78, tz, 0xe8e0d0, { seg: 8 });
            api.collide(tx, tz, 1.5, 0.9);
            // book shelf back center
            api.box(1.8, 1.6, 0.3, 0.2, 0.8, -d / 2 + 0.2, wood);
            for (var s = 0; s < 2; s++) api.box(1.7, 0.05, 0.26, 0.2, 0.5 + s * 0.55, -d / 2 + 0.2, 0x9a7248);
            var bookc = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a];
            for (var b = 0; b < 6; b++) api.box(0.12, 0.32, 0.2, -0.5 + b * 0.24, 0.62 + Math.floor(b / 4) * 0.55, -d / 2 + 0.2, bookc[b % 4]);
            api.collide(0.2, -d / 2 + 0.2, 1.9, 0.5);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('bed', bx, bz, 1.9, '看看铺位', api.talk('上下铺各放一床被子，枕边摊着教案。'));
          }
        }
      },

      // 41. #3042 大院居民楼门厅
      {
        x: 263.6, z: 697.1, name: '红旗大院楼',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['e04_oldHallWin', 'livingSofa', 'elderRoom', 'bedroom'],
        interior: {
          name: '红旗大院楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            api.box(0.5, 1.2, 2.2, w / 2 - 0.3, 0.6, -0.2, wood);
            for (var s = 0; s < 3; s++) api.box(0.46, 0.3, 2.0, w / 2 - 0.3, 0.3 + s * 0.38, -0.2, SH(wood, 1.12));
            api.collide(w / 2 - 0.3, -0.2, 0.7, 2.4);
            api.box(3.0, 1.3, 0.12, -0.4, 1.6, -d / 2 + 0.1, wood);
            api.box(2.8, 1.1, 0.04, -0.4, 1.6, -d / 2 + 0.18, 0xf0e8d0);
            var note = [0xe8e0d0, 0xd8c8a8, 0xc8d0d4, 0xd9a7b0];
            for (var n = 0; n < 5; n++) api.box(0.42, 0.46, 0.02, -1.4 + n * 0.5, 1.6, -d / 2 + 0.21, note[n % 4]);
            api.collide(-0.4, -d / 2 + 0.1, 3.1, 0.4);
            // coat hooks back center-right
            api.box(1.6, 0.06, 0.06, 2.4, 1.9, -d / 2 + 0.1, 0x5a3a22);
            for (var h = 0; h < 3; h++) api.box(0.05, 0.3, 0.04, 1.8 + h * 0.5, 1.7, -d / 2 + 0.1, 0x6a6a6a);
            api.collide(2.4, -d / 2 + 0.1, 1.7, 0.4);
            var pz = d / 2 - 1.2;
            api.cyl(0.22, 0.26, 0.4, -1.6, 0.2, pz, 0xb0694a, { seg: 10 });
            api.sph(0.3, -1.6, 0.62, pz, 0x4b7a3e, { sy: 0.8 });
            api.collide(-1.6, pz, 0.6, 0.6);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('board', -0.4, -d / 2 + 0.4, 1.9, '看看公告', api.talk('大红告示旁贴着黑板报和一张先进表彰榜。'));
          }
        }
      },

      // 42. #3099 窄筒子楼厨房
      {
        x: 352.8, z: 696.9, name: '窄筒子楼厨房',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['kitchen', 'pantryRoom', 'dining', 'laundry'],
        interior: {
          name: '窄筒子楼厨房',
          build: function (spec, api) {
            var w = 7, d = 8, h = 3.2;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(2.0, 0.85, 0.7, -1.8, 0.43, -d / 2 + 0.35, 0x8a5a44);
            api.box(1.8, 0.06, 0.6, -1.8, 0.88, -d / 2 + 0.35, 0x6a4436);
            api.cyl(0.22, 0.18, 0.16, -2.2, 0.98, -d / 2 + 0.35, 0x3a3a3a, { seg: 12 });
            api.collide(-1.8, -d / 2 + 0.35, 2.1, 0.8);
            api.box(1.5, 1.6, 0.35, 1.8, 0.8, -d / 2 + 0.25, wood);
            for (var s = 0; s < 2; s++) api.box(1.4, 0.05, 0.3, 1.8, 0.5 + s * 0.6, -d / 2 + 0.25, 0x9a7248);
            for (var p = 0; p < 3; p++) api.cyl(0.13, 0.13, 0.08, 1.45 + p * 0.32, 0.58, -d / 2 + 0.25, 0xe8e0d0, { seg: 10 });
            api.collide(1.8, -d / 2 + 0.25, 1.6, 0.5);
            api.cyl(0.4, 0.44, 0.9, -1.6, 0.46, 1.5, 0x7a8a90, { seg: 14 });
            api.cyl(0.34, 0.34, 0.06, -1.6, 0.96, 1.5, 0x5a6a70, { seg: 14 });
            api.collide(-1.6, 1.5, 0.8, 0.8);
            api.box(1.2, 0.06, 0.7, 1.8, 0.72, 1.6, 0x8a6238);
            tableLegs(api, 1.8, 1.6, 1.2, 0.7, 0.68, 0x4a3220);
            api.cyl(0.22, 0.22, 0.05, 1.6, 0.79, 1.6, 0x9a7248, { seg: 12 });
            api.collide(1.8, 1.6, 1.4, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('stove', -1.8, -d / 2 + 0.4, 1.9, '看看灶台', api.talk('灶上坐着铁锅，墙边摞着齐整的碗碟。'));
          }
        }
      },

      // 43. #3153 居民楼门厅
      {
        x: 370.9, z: 679.2, name: '临江居民楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingSofa', 'livingTV', 'teaRoom', 'bedroom'],
        interior: {
          name: '临江居民楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // fish tank back-left
            api.box(2.0, 1.2, 0.3, -2.8, 1.0, -d / 2 + 0.2, 0x3a4a52);
            api.box(1.8, 1.0, 0.04, -2.8, 1.0, -d / 2 + 0.36, 0x9ac0d0, { basic: true });
            api.sph(0.1, -3.2, 1.0, -d / 2 + 0.3, 0xe8e0d0, { sy: 0.6 });
            api.sph(0.09, -2.4, 0.9, -d / 2 + 0.3, 0xd8a04a, { sy: 0.6 });
            api.collide(-2.8, -d / 2 + 0.2, 2.1, 0.5);
            // sofa back-right
            api.box(2.6, 0.4, 0.85, 2.6, 0.25, -d / 2 + 0.5, 0x5a7aa2);
            api.box(2.4, 0.16, 0.7, 2.6, 0.5, -d / 2 + 0.5, 0x6a8ab2);
            api.box(2.6, 0.6, 0.16, 2.6, 0.62, -d / 2 + 0.15, 0x4a6a92);
            api.collide(2.6, -d / 2 + 0.5, 2.7, 1.0);
            // mailbox bank right wall
            api.box(0.34, 1.5, 2.2, w / 2 - 0.24, 1.5, 0.4, 0x8a6238);
            api.collide(w / 2 - 0.24, 0.4, 0.4, 2.3);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.28, 0.55, w / 2 - 0.43, 1.0 + r * 0.42, -0.35 + c * 0.66, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.32, w / 2 - 0.46, 1.07 + r * 0.42, -0.35 + c * 0.66, 0xd8b46a);
            }
            // coffee table center
            var tx = -0.6, tz = 1.0;
            api.box(1.6, 0.06, 0.9, tx, 0.42, tz, 0x8a6238);
            tableLegs(api, tx, tz, 1.6, 0.9, 0.38, 0x4a3220);
            api.cyl(0.12, 0.1, 0.1, tx - 0.3, 0.5, tz, 0xe8e0d0, { seg: 10 });
            api.collide(tx, tz, 1.7, 1.1);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('fish', -2.8, -d / 2 + 0.3, 1.9, '看看鱼缸', api.talk('鱼缸贴着墙摆，水草随气泡轻轻晃。'));
          }
        }
      },

      // 44. #3045 日用百货铺
      {
        x: 240.8, z: 677.5, name: '万家百货铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '万家百货铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // back shelves with misc goods
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.36, 0.3, 0.28, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, good[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            // washbasin rack right-back
            api.box(1.6, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 3; k++) api.cyl(0.2, 0.18, 0.12, 2.3 + k * 0.5, 0.55, -d / 2 + 0.25, 0xe8e0d0, { seg: 10 });
            api.collide(2.8, -d / 2 + 0.25, 1.7, 0.5);
            // thermos cabinet back center
            api.box(1.8, 1.5, 0.35, 0.4, 0.8, -d / 2 + 0.25, wood);
            for (var b = 0; b < 3; b++) api.cyl(0.13, 0.14, 0.36, -0.2 + b * 0.6, 0.55, -d / 2 + 0.25, [0x2f5a8a, 0x3a6a4a, 0x8a3a3a][b], { seg: 10 });
            api.collide(0.4, -d / 2 + 0.25, 1.9, 0.5);
            // misc baskets right-front
            for (var k2 = 0; k2 < 3; k2++) api.box(0.7, 0.32, 0.5, 2.8, 0.16, 0.8 + k2 * 0.9, 0xc2a872);
            api.collide(2.8, -d / 2 + 1.7, 0.9, 2.8);
            // front counter
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('万 家 百 货 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', -2.8, -d / 2 + 0.4, 1.9, '看看杂货', api.talk('脸盆、暖瓶、针线、火柴，日用物件一应俱全。'));
          }
        }
      },

      // 45. #6892 铁器铺
      {
        x: 256.1, z: 567.3, name: '老铁匠铁器铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['workshop', 'warehouse', 'storage', 'pantry'],
        interior: {
          name: '老铁匠铁器铺',
          build: function (spec, api) {
            var w = 9, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430, iron = 0x4a4a4a;
            // iron stock rack back
            api.box(2.6, 1.7, 0.3, 0, 0.8, -d / 2 + 0.2, 0x5a4a3a);
            for (var s = 0; s < 3; s++) api.box(2.5, 0.05, 0.26, 0, 0.45 + s * 0.55, -d / 2 + 0.2, 0x3a3a3a);
            for (var b = 0; b < 6; b++) api.box(0.12, 0.5, 0.18, -1.0 + (b % 3) * 1.0, 0.6 + Math.floor(b / 3) * 0.55, -d / 2 + 0.2, iron);
            api.collide(0, -d / 2 + 0.2, 2.7, 0.5);
            // anvil block center-left
            api.box(0.9, 0.3, 0.6, -2.4, 0.15, 0.8, 0x5a4a3a);
            api.box(0.7, 0.22, 0.3, -2.4, 0.42, 0.8, iron);
            api.box(0.16, 0.18, 0.34, -2.0, 0.44, 0.8, 0x3a3a3a);
            api.collide(-2.4, 0.8, 1.1, 0.9);
            // tool row right wall
            api.box(0.12, 1.6, 2.6, 3.4, 0.95, -d / 2 + 1.3, 0x5a4a3a);
            for (var h = 0; h < 5; h++) { api.box(0.07, 0.5, 0.05, 3.3, 1.1, -d / 2 + 0.5 + h * 0.55, iron); api.box(0.14, 0.12, 0.06, 3.3, 0.85, -d / 2 + 0.5 + h * 0.55, iron); }
            api.collide(3.4, -d / 2 + 1.3, 0.5, 2.6);
            // coal stove front-right
            api.cyl(0.22, 0.24, 0.55, 2.6, 0.28, 1.6, 0x4a4a4a, { seg: 12 });
            api.cyl(0.16, 0.18, 0.26, 2.6, 0.68, 1.6, 0xc8a83a, { seg: 12 });
            api.collide(2.6, 1.6, 0.5, 0.5);
            // hammer / tongs on bench front-left
            api.box(1.6, 0.08, 0.7, -1.2, 0.72, 1.8, 0x9a7248);
            tableLegs(api, -1.2, 1.8, 1.6, 0.7, 0.68, 0x4a3220);
            api.box(0.3, 0.1, 0.12, -1.6, 0.8, 1.8, iron);
            api.cyl(0.05, 0.05, 0.4, -0.9, 0.8, 1.8, 0x6a6a6a, { seg: 8 });
            api.collide(-1.2, 1.8, 1.7, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('铁 器 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('anvil', -2.4, 0.8, 1.9, '看看砧台', api.talk('铁砧磨出一圈亮痕，旁边搁着锤和钳子。'));
          }
        }
      },

      // 46. #6951 杂货小铺
      {
        x: 299.4, z: 549.4, name: '巷尾杂货小铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '巷尾杂货小铺',
          build: function (spec, api) {
            var w = 8, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // back shelf
            api.box(2.8, 1.8, 0.36, 0, 0.95, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(2.7, 0.05, 0.32, 0, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a];
            for (var g = 0; g < 8; g++) api.box(0.34, 0.28, 0.26, -1.2 + g * 0.34, 0.66 + Math.floor(g / 4) * 0.55, -d / 2 + 0.25, good[g % 4]);
            api.collide(0, -d / 2 + 0.25, 2.9, 0.5);
            // dried baskets left
            for (var k = 0; k < 3; k++) api.box(0.66, 0.32, 0.48, -2.8, 0.16, -d / 2 + 0.6 + k * 0.8, 0xc2a872);
            api.collide(-2.8, -d / 2 + 1.4, 0.8, 2.6);
            // counter with scale front-right
            var cx = 1.8, cz = 1.6;
            api.box(1.8, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(1.6, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.cyl(0.18, 0.14, 0.16, cx - 0.4, 1.02, cz, 0x6a6a6a, { seg: 10 });
            api.box(0.44, 0.05, 0.18, cx - 0.4, 1.12, cz, 0x4a4a4a);
            api.collide(cx, cz, 1.9, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('杂 货 小 铺', 2.4, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', 0, -d / 2 + 0.4, 1.9, '看看货品', api.talk('小铺子挤得满满当当，针头线脑都有得卖。'));
          }
        }
      },

      // 47. #6782 糕饼铺
      {
        x: 315.6, z: 548.7, name: '老街糕饼铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['pantry', 'kitchen', 'shopDisplay', 'storage'],
        interior: {
          name: '老街糕饼铺',
          build: function (spec, api) {
            var w = 9, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // pastry cabinet back
            api.box(2.8, 1.5, 0.35, 0, 0.8, -d / 2 + 0.25, wood);
            for (var s = 0; s < 2; s++) api.box(2.7, 0.05, 0.3, 0, 0.5 + s * 0.6, -d / 2 + 0.25, 0x9a7248);
            for (var p = 0; p < 6; p++) api.box(0.36, 0.16, 0.26, -1.1 + (p % 3) * 1.1, 0.62 + Math.floor(p / 3) * 0.6, -d / 2 + 0.25, [0xd8b46a, 0xc88a5a, 0xb87a4a][p % 3]);
            api.collide(0, -d / 2 + 0.25, 2.9, 0.5);
            // prep table center
            var tx = -0.8, tz = 0.6;
            api.box(2.2, 0.08, 1.0, tx, 0.78, tz, 0x9a7248);
            tableLegs(api, tx, tz, 2.2, 1.0, 0.74, 0x4a3220);
            for (var k = 0; k < 4; k++) api.box(0.36, 0.1, 0.28, tx - 0.8 + k * 0.5, 0.88, tz, 0xe8e0d0);
            api.collide(tx, tz, 2.3, 1.2);
            // steamer stack left
            for (var st = 0; st < 3; st++) api.cyl(0.3, 0.3, 0.16, -3.0, 0.1 + st * 0.16, 0.8, 0xc2a872, { seg: 12 });
            api.collide(-3.0, 0.8, 0.8, 0.8);
            // sugar / syrup jars right
            for (var j = 0; j < 3; j++) { api.cyl(0.16, 0.18, 0.4, 3.0, 0.36, -d / 2 + 0.6 + j * 0.7, 0xe8e0d0, { seg: 12 }); api.cyl(0.12, 0.12, 0.08, 3.0, 0.64, -d / 2 + 0.6 + j * 0.7, 0xd8c8a8, { seg: 12 }); }
            api.collide(3.0, -d / 2 + 1.65, 0.7, 2.8);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('老 街 糕 饼 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('pastry', 0, -d / 2 + 0.4, 1.9, '看看糕点', api.talk('桃酥、月饼、蜜饯排着队，糖霜还沾在纸上。'));
          }
        }
      },

      // 48. #2742 教工宿舍门厅
      {
        x: 351, z: 559.8, name: '教师宿舍',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['dorm', 'elderRoom', 'bedroom', 'teaRoom'],
        interior: {
          name: '教师宿舍',
          build: function (spec, api) {
            var w = 10, d = 7.5, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            var bx = -3.0, bz = -d / 2 + 1.1;
            api.box(2.4, 0.07, 1.1, bx, 0.5, bz, wood);
            api.box(2.4, 0.07, 1.1, bx, 1.6, bz, wood);
            api.box(0.08, 1.6, 1.0, bx - 1.15, 0.8, bz, 0x4a3220);
            api.box(0.08, 1.6, 1.0, bx + 1.15, 0.8, bz, 0x4a3220);
            api.box(2.2, 0.16, 0.9, bx, 0.58, bz, 0x8a9a7a);
            api.box(2.2, 0.16, 0.9, bx, 1.68, bz, 0x7a8aa0);
            api.collide(bx, bz, 2.5, 1.3);
            api.box(2.4, 0.08, 0.55, w / 2 - 1.5, 0.55, 0, 0xa87a52);
            api.box(0.09, 0.5, 0.5, w / 2 - 2.4, 0.28, 0, 0x4a4a4a);
            api.box(0.09, 0.5, 0.5, w / 2 - 0.6, 0.28, 0, 0x4a4a4a);
            api.collide(w / 2 - 1.5, 0, 2.5, 0.8);
            var tx = 0.6, tz = 1.6;
            api.box(1.4, 0.06, 0.8, tx, 0.7, tz, 0x8a6238);
            tableLegs(api, tx, tz, 1.4, 0.8, 0.66, 0x4a3220);
            api.cyl(0.13, 0.14, 0.42, tx - 0.3, 0.95, tz, 0x3a6a8a, { seg: 10 });
            api.cyl(0.07, 0.07, 0.08, tx - 0.3, 1.2, tz, 0xf0e8d8, { seg: 10 });
            api.collide(tx, tz, 1.5, 0.9);
            // book shelf back center
            api.box(1.8, 1.6, 0.3, 0.2, 0.8, -d / 2 + 0.2, wood);
            for (var s = 0; s < 2; s++) api.box(1.7, 0.05, 0.26, 0.2, 0.5 + s * 0.55, -d / 2 + 0.2, 0x9a7248);
            var bookc = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a];
            for (var b = 0; b < 6; b++) api.box(0.12, 0.32, 0.2, -0.5 + b * 0.24, 0.62 + Math.floor(b / 4) * 0.55, -d / 2 + 0.2, bookc[b % 4]);
            api.collide(0.2, -d / 2 + 0.2, 1.9, 0.5);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('bed', bx, bz, 1.9, '看看铺位', api.talk('床头摞着课本和作业本，墙上贴着课程表。'));
          }
        }
      },

      // 49. #3147 文具百货铺
      {
        x: 392.9, z: 641, name: '青文具百货铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'officeDesk', 'storage', 'pantry'],
        interior: {
          name: '青文具百货铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // back shelves with stationery boxes
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var stat = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.34, 0.28, 0.26, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, stat[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            // stationery baskets right-back
            api.box(1.8, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 4; k++) api.box(0.3, 0.3, 0.26, 2.3 + (k % 2) * 0.9, 0.55 + Math.floor(k / 2) * 0.55, -d / 2 + 0.25, stat[(k + 2) % 5]);
            api.collide(2.8, -d / 2 + 0.25, 1.9, 0.5);
            // sample rack back center with notebooks
            api.box(1.8, 1.5, 0.35, 0.4, 0.8, -d / 2 + 0.25, wood);
            for (var nb = 0; nb < 5; nb++) api.box(0.2, 0.34, 0.1, -0.2 + nb * 0.3, 0.6, -d / 2 + 0.25, [0xc25a52, 0x2f5a8a, 0x3a6a4a, 0x8a6a3a, 0x4a4a5a][nb]);
            api.collide(0.4, -d / 2 + 0.25, 1.9, 0.5);
            // front counter
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.box(0.5, 0.04, 0.18, cx + 1.0, 0.98, cz, 0xd8b46a);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('青 文 具 百 货 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('stat', -2.8, -d / 2 + 0.4, 1.9, '看看文具', api.talk('本子、铅笔、橡皮、尺子，一盒一盒码得整齐。'));
          }
        }
      },

      // 50. #3104 家属院楼
      {
        x: 317.9, z: 719, name: '建工家属院楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['e04_oldHallWin', 'elderRoom', 'livingSofa', 'bedroom'],
        interior: {
          name: '建工家属院楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            // bench + paper rack center-right
            api.box(2.4, 0.08, 0.55, 1.6, 0.55, 0.2, 0xa87a52);
            api.box(2.4, 0.5, 0.08, 1.6, 0.95, -0.02, 0x9a7248);
            api.box(0.09, 0.5, 0.5, 0.7, 0.28, 0.2, 0x4a4a4a);
            api.box(0.09, 0.5, 0.5, 2.5, 0.28, 0.2, 0x4a4a4a);
            api.collide(1.6, 0.2, 2.5, 0.8);
            api.box(1.2, 0.9, 0.3, 2.6, 0.45, d / 2 - 1.3, wood);
            for (var p = 0; p < 3; p++) api.box(1.1, 0.06, 0.24, 2.6, 0.3 + p * 0.28, d / 2 - 1.3, SH(wood, 1.15));
            api.collide(2.6, d / 2 - 1.3, 1.3, 0.5);
            // bicycle left-front
            var bx = -w / 2 + 1.6, bz = d / 2 - 1.4;
            api.cyl(0.3, 0.3, 0.05, bx - 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.3, 0.3, 0.05, bx + 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.box(0.9, 0.05, 0.05, bx, 0.62, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx - 0.4, 0.55, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx + 0.44, 0.62, bz, 0xc23a32);
            api.collide(bx, bz, 1.3, 0.6);
            // notice board back center
            api.box(2.6, 1.2, 0.12, -0.4, 1.6, -d / 2 + 0.1, wood);
            api.box(2.4, 1.0, 0.04, -0.4, 1.6, -d / 2 + 0.18, 0xf0e8d0);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('board', -0.4, -d / 2 + 0.4, 1.9, '看看公告', api.talk('门口黑板写着排班，旁边靠着一辆二八大杠。'));
          }
        }
      },

      // 51. #6891 老酱菜铺
      {
        x: 247.2, z: 567.3, name: '老巷酱菜铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['pantry', 'storage', 'shopDisplay', 'warehouse'],
        interior: {
          name: '老巷酱菜铺',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // sauce vat row back
            for (var v = 0; v < 3; v++) { var gx = -2.6 + v * 2.6; api.cyl(0.3, 0.34, 0.62, gx, 0.32, -d / 2 + 0.6, 0x5a4a3a, { seg: 12 }); api.cyl(0.24, 0.24, 0.1, gx, 0.68, -d / 2 + 0.6, 0x3a2e22, { seg: 12 }); }
            api.collide(-2.6, -d / 2 + 0.6, 0.8, 0.8); api.collide(0, -d / 2 + 0.6, 0.8, 0.8); api.collide(2.6, -d / 2 + 0.6, 0.8, 0.8);
            // jars right
            for (var j = 0; j < 4; j++) { api.cyl(0.16, 0.18, 0.4, 2.8, 0.36, -d / 2 + 0.6 + j * 0.7, 0x9a6a44, { seg: 12 }); api.cyl(0.12, 0.12, 0.08, 2.8, 0.64, -d / 2 + 0.6 + j * 0.7, 0x7a4a2e, { seg: 12 }); }
            api.collide(2.8, -d / 2 + 1.65, 0.7, 2.8);
            // counter front
            var cx = -0.6, cz = 1.8;
            api.box(2.6, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(2.4, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 2.7, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('酱 菜 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('vat', 0, -d / 2 + 0.6, 1.9, '看看酱缸', api.talk('萝卜干、雪里蕻、酱黄瓜，一缸一缸压得严实。'));
          }
        }
      },

      // 52. #2799 副食杂货铺
      {
        x: 218.4, z: 620.8, name: '惠民副食铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '惠民副食铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.36, 0.3, 0.28, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, good[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            // grain vats right
            for (var v = 0; v < 3; v++) { api.cyl(0.32, 0.36, 0.7, 3.0, 0.36, -d / 2 + 0.7 + v * 0.9, 0x9a7248, { seg: 12 }); api.cyl(0.26, 0.26, 0.08, 3.0, 0.74, -d / 2 + 0.7 + v * 0.9, 0x7a5430, { seg: 12 }); }
            api.collide(3.0, -d / 2 + 1.6, 0.8, 2.8);
            // cabinet back center
            api.box(1.8, 1.5, 0.35, 0.4, 0.8, -d / 2 + 0.25, wood);
            for (var b = 0; b < 3; b++) api.cyl(0.13, 0.14, 0.36, -0.2 + b * 0.6, 0.55, -d / 2 + 0.25, [0x2f5a8a, 0x3a6a4a, 0x8a3a3a][b], { seg: 10 });
            api.collide(0.4, -d / 2 + 0.25, 1.9, 0.5);
            // front counter with scale
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.cyl(0.18, 0.14, 0.16, cx + 1.0, 1.02, cz, 0x6a6a6a, { seg: 10 });
            api.box(0.44, 0.05, 0.18, cx + 1.0, 1.12, cz, 0x4a4a4a);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('grain', 3.0, -d / 2 + 1.6, 1.9, '看看粮缸', api.talk('米和面分缸装着，缸盖上压着木牌。'));
          }
        }
      },

      // 53. #2678 居民楼门厅
      {
        x: 381.3, z: 581.6, name: '东风居民楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingSofa', 'livingTV', 'teaRoom', 'bedroom'],
        interior: {
          name: '东风居民楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            // sofa back-right
            api.box(2.6, 0.4, 0.85, 2.6, 0.25, -d / 2 + 0.5, 0x5a7aa2);
            api.box(2.4, 0.16, 0.7, 2.6, 0.5, -d / 2 + 0.5, 0x6a8ab2);
            api.box(2.6, 0.6, 0.16, 2.6, 0.62, -d / 2 + 0.15, 0x4a6a92);
            api.collide(2.6, -d / 2 + 0.5, 2.7, 1.0);
            // coffee table center
            var tx = -0.6, tz = 1.0;
            api.box(1.6, 0.06, 0.9, tx, 0.42, tz, 0x8a6238);
            tableLegs(api, tx, tz, 1.6, 0.9, 0.38, 0x4a3220);
            api.collide(tx, tz, 1.7, 1.1);
            // notice board back center
            api.box(2.6, 1.2, 0.12, -0.4, 1.6, -d / 2 + 0.1, wood);
            api.box(2.4, 1.0, 0.04, -0.4, 1.6, -d / 2 + 0.18, 0xf0e8d0);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('board', -0.4, -d / 2 + 0.4, 1.9, '看看公告', api.talk('布告栏贴着社区通知，沙发上铺着蓝布垫。'));
          }
        }
      },

      // 54. #2808 单元楼门厅
      {
        x: 396.5, z: 619.9, name: '朝阳单元楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['e04_oldHallWin', 'elderRoom', 'livingTV', 'bedroom'],
        interior: {
          name: '朝阳单元楼',
          build: function (spec, api) {
            var w = 10, d = 7.5, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.5, 2.2, -w / 2 + 0.24, 1.5, -d / 2 + 1.5, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.5, 0.4, 2.3);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.28, 0.55, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.85 + c * 0.66, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.32, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.85 + c * 0.66, 0xd8b46a);
            }
            // old TV right-back
            api.box(1.6, 0.5, 0.4, 2.8, 1.0, -d / 2 + 0.3, wood);
            api.box(1.4, 0.34, 0.06, 2.8, 1.0, -d / 2 + 0.1, 0x2a2a2a);
            api.box(1.3, 0.26, 0.04, 2.8, 1.0, -d / 2 + 0.06, 0x3a4a42);
            api.collide(2.8, -d / 2 + 0.3, 1.7, 0.6);
            // bench center-right
            api.box(2.2, 0.08, 0.55, 1.6, 0.55, 1.2, 0xa87a52);
            api.box(2.2, 0.5, 0.08, 1.6, 0.95, 1.0, 0x9a7248);
            api.box(0.09, 0.5, 0.5, 0.7, 0.28, 1.2, 0x4a4a4a);
            api.box(0.09, 0.5, 0.5, 2.5, 0.28, 1.2, 0x4a4a4a);
            api.collide(1.6, 1.2, 2.3, 0.8);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('tv', 2.8, -d / 2 + 0.3, 1.9, '看看旧电视', api.talk('黑白电视搁在木柜上，天线还支着。'));
          }
        }
      },

      // 55. #6949 小修理铺
      {
        x: 271.7, z: 548.6, name: '街口修理铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['workshop', 'storage', 'warehouse', 'pantry'],
        interior: {
          name: '街口修理铺',
          build: function (spec, api) {
            var w = 9, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430, iron = 0x4a4a4a;
            // workbench center-left
            var rx = -1.6, rz = 0.8;
            api.box(2.0, 0.08, 0.75, rx, 0.78, rz, 0x9a7248);
            tableLegs(api, rx, rz, 2.0, 0.75, 0.74, 0x4a3220);
            api.box(0.3, 0.1, 0.12, rx - 0.6, 0.88, rz, iron);
            api.cyl(0.05, 0.05, 0.4, rx + 0.3, 0.88, rz, 0x6a6a6a, { seg: 8 });
            api.collide(rx, rz, 2.1, 0.9);
            // parts boxes back
            api.box(2.6, 1.5, 0.35, 0, 0.75, -d / 2 + 0.25, wood);
            for (var f = 0; f < 2; f++) api.box(2.5, 0.05, 0.3, 0, 0.5 + f * 0.6, -d / 2 + 0.25, 0x9a7248);
            var boxc = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a];
            for (var b = 0; b < 6; b++) api.box(0.34, 0.28, 0.26, -1.05 + (b % 3) * 1.05, 0.62 + Math.floor(b / 3) * 0.6, -d / 2 + 0.25, boxc[b % 4]);
            api.collide(0, -d / 2 + 0.25, 2.7, 0.5);
            // tool row right wall
            api.box(0.12, 1.6, 2.6, 3.4, 0.95, -d / 2 + 1.3, 0x5a4a3a);
            for (var h = 0; h < 5; h++) { api.box(0.07, 0.5, 0.05, 3.3, 1.1, -d / 2 + 0.5 + h * 0.55, iron); api.box(0.14, 0.12, 0.06, 3.3, 0.85, -d / 2 + 0.5 + h * 0.55, iron); }
            api.collide(3.4, -d / 2 + 1.3, 0.5, 2.6);
            // stool front-left
            api.box(0.42, 0.06, 0.42, -3.0, 0.3, 1.8, 0xa87a52);
            api.box(0.07, 0.28, 0.07, -3.15, 0.14, 1.65, 0x4a3220);
            api.box(0.07, 0.28, 0.07, -2.85, 0.14, 1.65, 0x4a3220);
            api.collide(-3.0, 1.8, 0.5, 0.5);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('修 理 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('bench', rx, rz, 1.9, '看看工作台', api.talk('台面上摆着螺丝、电线和拆开的旧钟表。'));
          }
        }
      },

      // 56. #3041 粮油副食铺
      {
        x: 242.9, z: 696.5, name: '丰裕粮油铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['pantry', 'storage', 'shopDisplay', 'warehouse'],
        interior: {
          name: '丰裕粮油铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // rice vats back-left
            for (var v = 0; v < 3; v++) { var gx = -3.2 + v * 2.0; api.cyl(0.32, 0.36, 0.72, gx, 0.38, -d / 2 + 0.6, 0x9a7248, { seg: 12 }); api.cyl(0.26, 0.26, 0.08, gx, 0.76, -d / 2 + 0.6, 0x7a5430, { seg: 12 }); }
            api.collide(-3.2, -d / 2 + 0.6, 0.8, 0.8); api.collide(-1.2, -d / 2 + 0.6, 0.8, 0.8); api.collide(0.8, -d / 2 + 0.6, 0.8, 0.8);
            // flour sacks center
            for (var s = 0; s < 3; s++) api.box(0.6, 0.45, 0.4, -0.8 + s * 0.8, 0.24, 0.6, 0xd8c8a8);
            api.box(0.55, 0.4, 0.36, 0.4, 0.66, 0.6, 0xc8b898);
            api.collide(0, 0.6, 2.4, 0.7);
            // cabinet right-back
            api.box(1.8, 1.5, 0.35, 3.0, 0.8, -d / 2 + 0.25, wood);
            for (var b = 0; b < 3; b++) api.box(1.7, 0.05, 0.3, 3.0, 0.45 + b * 0.5, -d / 2 + 0.25, 0x9a7248);
            api.collide(3.0, -d / 2 + 0.25, 1.9, 0.5);
            // front counter with scale
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.cyl(0.18, 0.14, 0.16, cx + 1.0, 1.02, cz, 0x6a6a6a, { seg: 10 });
            api.box(0.44, 0.05, 0.18, cx + 1.0, 1.12, cz, 0x4a4a4a);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('vat', -1.2, -d / 2 + 0.6, 1.9, '看看米缸', api.talk('缸里新米发亮，旁边麻袋垛着白面。'));
          }
        }
      },

      // 57. #3051 家属楼门厅
      {
        x: 277.8, z: 718.8, name: '红光家属楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['e04_oldHallWin', 'elderRoom', 'livingSofa', 'bedroom'],
        interior: {
          name: '红光家属楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            // bench center-right
            api.box(2.4, 0.08, 0.55, 1.6, 0.55, 0.2, 0xa87a52);
            api.box(2.4, 0.5, 0.08, 1.6, 0.95, -0.02, 0x9a7248);
            api.box(0.09, 0.5, 0.5, 0.7, 0.28, 0.2, 0x4a4a4a);
            api.box(0.09, 0.5, 0.5, 2.5, 0.28, 0.2, 0x4a4a4a);
            api.collide(1.6, 0.2, 2.5, 0.8);
            // bicycle left-front
            var bx = -w / 2 + 1.6, bz = d / 2 - 1.4;
            api.cyl(0.3, 0.3, 0.05, bx - 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.3, 0.3, 0.05, bx + 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.box(0.9, 0.05, 0.05, bx, 0.62, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx - 0.4, 0.55, bz, 0xc23a32);
            api.box(0.05, 0.5, 0.05, bx + 0.44, 0.62, bz, 0xc23a32);
            api.collide(bx, bz, 1.3, 0.6);
            // book shelf back center
            api.box(2.0, 1.6, 0.3, -0.4, 0.8, -d / 2 + 0.2, wood);
            for (var s = 0; s < 2; s++) api.box(1.9, 0.05, 0.26, -0.4, 0.5 + s * 0.55, -d / 2 + 0.2, 0x9a7248);
            var bookc = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a];
            for (var b = 0; b < 8; b++) api.box(0.12, 0.32, 0.2, -1.1 + b * 0.2, 0.62 + Math.floor(b / 5) * 0.55, -d / 2 + 0.2, bookc[b % 4]);
            api.collide(-0.4, -d / 2 + 0.2, 2.1, 0.5);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('books', -0.4, -d / 2 + 0.4, 1.9, '翻翻旧书', api.talk('门厅书架摆着报纸和画报，供来往的人翻看。'));
          }
        }
      },

      // 58. #2986 日用百货铺
      {
        x: 215.6, z: 640.7, name: '百顺百货铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '百顺百货铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.36, 0.3, 0.28, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, good[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            // washbasin rack right-back
            api.box(1.6, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 3; k++) api.cyl(0.2, 0.18, 0.12, 2.3 + k * 0.5, 0.55, -d / 2 + 0.25, 0xe8e0d0, { seg: 10 });
            api.collide(2.8, -d / 2 + 0.25, 1.7, 0.5);
            // misc baskets right-front
            for (var k2 = 0; k2 < 3; k2++) api.box(0.7, 0.32, 0.5, 2.8, 0.16, 0.8 + k2 * 0.9, 0xc2a872);
            api.collide(2.8, -d / 2 + 1.7, 0.9, 2.8);
            // front counter
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('百 顺 百 货 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', -2.8, -d / 2 + 0.4, 1.9, '看看货品', api.talk('脸盆、暖瓶、针线、火柴，日常物件摆了一排。'));
          }
        }
      },

      // 59. #3149 居民楼门厅
      {
        x: 372.7, z: 697.1, name: '永安居民楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingSofa', 'livingTV', 'teaRoom', 'bedroom'],
        interior: {
          name: '永安居民楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            // shoe cabinet right
            api.box(0.5, 1.2, 2.2, w / 2 - 0.3, 0.6, -0.2, wood);
            for (var s = 0; s < 3; s++) api.box(0.46, 0.3, 2.0, w / 2 - 0.3, 0.3 + s * 0.38, -0.2, SH(wood, 1.12));
            api.collide(w / 2 - 0.3, -0.2, 0.7, 2.4);
            // fish tank back center
            api.box(2.0, 1.2, 0.3, 0.2, 1.0, -d / 2 + 0.2, 0x3a4a52);
            api.box(1.8, 1.0, 0.04, 0.2, 1.0, -d / 2 + 0.36, 0x9ac0d0, { basic: true });
            api.sph(0.1, -0.3, 1.0, -d / 2 + 0.3, 0xe8e0d0, { sy: 0.6 });
            api.sph(0.09, 0.5, 0.9, -d / 2 + 0.3, 0xd8a04a, { sy: 0.6 });
            api.collide(0.2, -d / 2 + 0.2, 2.1, 0.5);
            // seats front
            chair(api, -1.6, 1.6, 0, 0xb89a5a);
            chair(api, 1.6, 1.6, Math.PI, 0xa87a52);
            api.box(1.2, 0.06, 0.8, 0, 0.5, 1.6, 0x8a6238);
            tableLegs(api, 0, 1.6, 1.2, 0.8, 0.46, 0x4a3220);
            api.collide(0, 1.6, 1.5, 1.0);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('fish', 0.2, -d / 2 + 0.3, 1.9, '看看鱼缸', api.talk('门厅靠墙摆着鱼缸，几条金鱼慢悠悠地游。'));
          }
        }
      },

      // 60. #3105 糕点糖果铺
      {
        x: 338.3, z: 719.2, name: '甜蜜糖果铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'dining'],
        interior: {
          name: '甜蜜糖果铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // pastry cabinet back
            api.box(3.0, 1.6, 0.35, -1.4, 0.8, -d / 2 + 0.25, wood);
            for (var s = 0; s < 2; s++) api.box(2.9, 0.05, 0.3, -1.4, 0.5 + s * 0.6, -d / 2 + 0.25, 0x9a7248);
            for (var p = 0; p < 8; p++) api.box(0.34, 0.16, 0.26, -2.5 + (p % 4) * 0.7, 0.62 + Math.floor(p / 4) * 0.6, -d / 2 + 0.25, [0xd8b46a, 0xc88a5a, 0xb87a4a, 0xd9a7b0][p % 4]);
            api.collide(-1.4, -d / 2 + 0.25, 3.1, 0.5);
            // candy jars right-back
            for (var j = 0; j < 4; j++) { api.cyl(0.16, 0.18, 0.42, 3.0, 0.36, -d / 2 + 0.55 + j * 0.7, 0xe8e0d0, { seg: 12 }); api.cyl(0.12, 0.12, 0.08, 3.0, 0.66, -d / 2 + 0.55 + j * 0.7, [0xc25a7a, 0x2f8a8a, 0xc8a04a, 0x8a6aa2][j], { seg: 12 }); }
            api.collide(3.0, -d / 2 + 1.6, 0.7, 2.8);
            // front counter
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.box(0.5, 0.1, 0.3, cx - 1.0, 0.98, cz, 0xd9a7b0);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('甜 蜜 糖 果 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('candy', 3.0, -d / 2 + 1.0, 1.9, '看看糖果', api.talk('玻璃罐里装着水果糖和糖块，五颜六色。'));
          }
        }
      },

      // 61. #6781 小杂货铺
      {
        x: 313.5, z: 538.3, name: '巷尾小杂货铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '巷尾小杂货铺',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(2.8, 1.8, 0.36, 0, 0.95, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(2.7, 0.05, 0.32, 0, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a];
            for (var g = 0; g < 8; g++) api.box(0.34, 0.28, 0.26, -1.2 + g * 0.34, 0.66 + Math.floor(g / 4) * 0.55, -d / 2 + 0.25, good[g % 4]);
            api.collide(0, -d / 2 + 0.25, 2.9, 0.5);
            // dried baskets left
            for (var k = 0; k < 3; k++) api.box(0.66, 0.32, 0.48, -2.8, 0.16, -d / 2 + 0.6 + k * 0.8, 0xc2a872);
            api.collide(-2.8, -d / 2 + 1.4, 0.8, 2.6);
            // counter front-right
            var cx = 1.8, cz = 1.6;
            api.box(1.8, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(1.6, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 1.9, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('小 杂 货 铺', 2.4, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', 0, -d / 2 + 0.4, 1.9, '看看货品', api.talk('铺子不大，针头线脑、瓶瓶罐罐都摆得满满当当。'));
          }
        }
      },

      // 62. #2743 文具百货铺
      {
        x: 367.7, z: 559.3, name: '文海文具铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'officeDesk', 'storage', 'pantry'],
        interior: {
          name: '文海文具铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var stat = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.34, 0.28, 0.26, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, stat[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            // stationery baskets right-back
            api.box(1.8, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 4; k++) api.box(0.3, 0.3, 0.26, 2.3 + (k % 2) * 0.9, 0.55 + Math.floor(k / 2) * 0.55, -d / 2 + 0.25, stat[(k + 2) % 5]);
            api.collide(2.8, -d / 2 + 0.25, 1.9, 0.5);
            // sample rack back center
            api.box(1.8, 1.5, 0.35, 0.4, 0.8, -d / 2 + 0.25, wood);
            for (var nb = 0; nb < 5; nb++) api.box(0.2, 0.34, 0.1, -0.2 + nb * 0.3, 0.6, -d / 2 + 0.25, [0xc25a52, 0x2f5a8a, 0x3a6a4a, 0x8a6a3a, 0x4a4a5a][nb]);
            api.collide(0.4, -d / 2 + 0.25, 1.9, 0.5);
            // front counter
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.box(0.5, 0.04, 0.18, cx + 1.0, 0.98, cz, 0xd8b46a);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('文 海 文 具 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('stat', -2.8, -d / 2 + 0.4, 1.9, '看看文具', api.talk('本子、铅笔、橡皮、尺子，一排排码得整齐。'));
          }
        }
      },

      // 63. #6890 竹木器铺
      {
        x: 237.1, z: 567.3, name: '老竹木器铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['storage', 'workshop', 'warehouse', 'pantry'],
        interior: {
          name: '老竹木器铺',
          build: function (spec, api) {
            var w = 10, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var bamboo = 0xb89a5a;
            // bamboo baskets back rack
            api.box(2.8, 1.6, 0.3, 0, 0.8, -d / 2 + 0.2, 0x5a4a3a);
            for (var b = 0; b < 6; b++) { api.box(0.5, 0.34, 0.4, -1.1 + (b % 3) * 1.1, 0.4 + Math.floor(b / 3) * 0.6, -d / 2 + 0.2, bamboo); api.box(0.44, 0.06, 0.34, -1.1 + (b % 3) * 1.1, 0.58 + Math.floor(b / 3) * 0.6, -d / 2 + 0.2, 0x9a7a44); }
            api.collide(0, -d / 2 + 0.2, 2.9, 0.5);
            // bamboo chairs left
            chair(api, -3.0, 0.6, 0, bamboo);
            chair(api, -3.0, 1.6, Math.PI, 0xa87a52);
            api.collide(-3.0, 1.1, 0.9, 1.3);
            // brooms right wall
            for (var h = 0; h < 4; h++) { api.box(0.06, 1.4, 0.05, 3.6, 0.7, -d / 2 + 0.5 + h * 0.55, 0x9a7a44); api.box(0.16, 0.3, 0.08, 3.6, 0.15, -d / 2 + 0.5 + h * 0.55, bamboo); }
            api.collide(3.6, -d / 2 + 1.3, 0.5, 2.6);
            // woven stools center
            api.box(0.42, 0.06, 0.42, 0.8, 0.3, 0.8, bamboo);
            api.box(0.07, 0.28, 0.07, 0.65, 0.14, 0.65, 0x4a3220);
            api.box(0.07, 0.28, 0.07, 0.95, 0.14, 0.65, 0x4a3220);
            api.box(0.42, 0.06, 0.42, 1.7, 0.3, 0.8, 0xa87a52);
            api.collide(1.25, 0.8, 1.5, 0.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('竹 木 器 铺', 2.4, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('basket', 0, -d / 2 + 0.3, 1.9, '看看竹器', api.talk('竹篮竹筐编得密实，靠墙还靠着几把扫帚。'));
          }
        }
      },

      // 64. #6950 小修理铺
      {
        x: 299.1, z: 536.8, name: '老街修理铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['workshop', 'storage', 'warehouse', 'pantry'],
        interior: {
          name: '老街修理铺',
          build: function (spec, api) {
            var w = 9, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430, iron = 0x4a4a4a;
            // workbench center-left
            var rx = -1.6, rz = 0.8;
            api.box(2.0, 0.08, 0.75, rx, 0.78, rz, 0x9a7248);
            tableLegs(api, rx, rz, 2.0, 0.75, 0.74, 0x4a3220);
            api.box(0.3, 0.1, 0.12, rx - 0.6, 0.88, rz, iron);
            api.cyl(0.05, 0.05, 0.4, rx + 0.3, 0.88, rz, 0x6a6a6a, { seg: 8 });
            api.collide(rx, rz, 2.1, 0.9);
            // parts boxes back
            api.box(2.6, 1.5, 0.35, 0, 0.75, -d / 2 + 0.25, wood);
            for (var f = 0; f < 2; f++) api.box(2.5, 0.05, 0.3, 0, 0.5 + f * 0.6, -d / 2 + 0.25, 0x9a7248);
            var boxc = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a];
            for (var b = 0; b < 6; b++) api.box(0.34, 0.28, 0.26, -1.05 + (b % 3) * 1.05, 0.62 + Math.floor(b / 3) * 0.6, -d / 2 + 0.25, boxc[b % 4]);
            api.collide(0, -d / 2 + 0.25, 2.7, 0.5);
            // tool row right wall
            api.box(0.12, 1.6, 2.6, 3.4, 0.95, -d / 2 + 1.3, 0x5a4a3a);
            for (var h = 0; h < 5; h++) { api.box(0.07, 0.5, 0.05, 3.3, 1.1, -d / 2 + 0.5 + h * 0.55, iron); api.box(0.14, 0.12, 0.06, 3.3, 0.85, -d / 2 + 0.5 + h * 0.55, iron); }
            api.collide(3.4, -d / 2 + 1.3, 0.5, 2.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('修 理 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('bench', rx, rz, 1.9, '看看工作台', api.talk('工作台上摊着零件和电线，墙角立着工具架。'));
          }
        }
      },

      // 65. #6896 老酱菜铺
      {
        x: 255.1, z: 550, name: '老街酱菜铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['pantry', 'storage', 'shopDisplay', 'warehouse'],
        interior: {
          name: '老街酱菜铺',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // sauce vat row back
            for (var v = 0; v < 3; v++) { var gx = -2.6 + v * 2.6; api.cyl(0.3, 0.34, 0.62, gx, 0.32, -d / 2 + 0.6, 0x5a4a3a, { seg: 12 }); api.cyl(0.24, 0.24, 0.1, gx, 0.68, -d / 2 + 0.6, 0x3a2e22, { seg: 12 }); }
            api.collide(-2.6, -d / 2 + 0.6, 0.8, 0.8); api.collide(0, -d / 2 + 0.6, 0.8, 0.8); api.collide(2.6, -d / 2 + 0.6, 0.8, 0.8);
            // jars right
            for (var j = 0; j < 4; j++) { api.cyl(0.16, 0.18, 0.4, 2.8, 0.36, -d / 2 + 0.6 + j * 0.7, 0x9a6a44, { seg: 12 }); api.cyl(0.12, 0.12, 0.08, 2.8, 0.64, -d / 2 + 0.6 + j * 0.7, 0x7a4a2e, { seg: 12 }); }
            api.collide(2.8, -d / 2 + 1.65, 0.7, 2.8);
            // counter front
            var cx = -0.6, cz = 1.8;
            api.box(2.6, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(2.4, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 2.7, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('酱 菜 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('vat', 0, -d / 2 + 0.6, 1.9, '看看酱缸', api.talk('咸菜、酱萝卜、豇豆分缸腌着，封着泥盖。'));
          }
        }
      },

      // 66. #3106 临江家属楼
      {
        x: 352.6, z: 719.3, name: '临江家属楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingSofa', 'bedroom', 'teaRoom', 'elderRoom'],
        interior: {
          name: '临江家属楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            api.box(2.4, 0.08, 0.55, 1.6, 0.55, 0.2, 0xa87a52);
            api.box(2.4, 0.5, 0.08, 1.6, 0.95, -0.02, 0x9a7248);
            api.collide(1.6, 0.2, 2.5, 0.8);
            api.box(2.0, 1.2, 0.3, 0.2, 1.0, -d / 2 + 0.2, 0x3a4a52);
            api.box(1.8, 1.0, 0.04, 0.2, 1.0, -d / 2 + 0.36, 0x9ac0d0, { basic: true });
            api.sph(0.1, -0.3, 1.0, -d / 2 + 0.3, 0xe8e0d0, { sy: 0.6 });
            api.collide(0.2, -d / 2 + 0.2, 2.1, 0.5);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('fish', 0.2, -d / 2 + 0.3, 1.9, '看看鱼缸', api.talk('门厅靠墙鱼缸里，金鱼贴着水草丛慢慢游。'));
          }
        }
      },

      // 67. #3050 红光大院楼
      {
        x: 260.4, z: 718.8, name: '红光大院楼',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['e04_oldHallWin', 'livingTV', 'bedroom', 'dining'],
        interior: {
          name: '红光大院楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            var bx = -w / 2 + 1.6, bz = d / 2 - 1.4;
            api.cyl(0.3, 0.3, 0.05, bx - 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.3, 0.3, 0.05, bx + 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.box(0.9, 0.05, 0.05, bx, 0.62, bz, 0xc23a32);
            api.collide(bx, bz, 1.3, 0.6);
            api.box(2.0, 1.6, 0.3, -0.4, 0.8, -d / 2 + 0.2, wood);
            for (var s = 0; s < 2; s++) api.box(1.9, 0.05, 0.26, -0.4, 0.5 + s * 0.55, -d / 2 + 0.2, 0x9a7248);
            var bc = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a];
            for (var b = 0; b < 8; b++) api.box(0.12, 0.32, 0.2, -1.1 + b * 0.2, 0.62 + Math.floor(b / 5) * 0.55, -d / 2 + 0.2, bc[b % 4]);
            api.collide(-0.4, -d / 2 + 0.2, 2.1, 0.5);
            chair(api, 1.8, 1.6, 0, 0xb89a5a);
            api.box(1.2, 0.06, 0.8, 1.8, 0.5, 2.2, 0x8a6238);
            tableLegs(api, 1.8, 2.2, 1.2, 0.8, 0.46, 0x4a3220);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('books', -0.4, -d / 2 + 0.4, 1.9, '翻翻旧书', api.talk('门厅书架摆着报纸画报，来往的人随手翻看。'));
          }
        }
      },

      // 68. #2993 老城居民楼
      {
        x: 218.5, z: 675.5, name: '老城居民楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingTV', 'bedroom', 'livingSofa', 'kitchen'],
        interior: {
          name: '老城居民楼',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.5, 1.2, 2.2, w / 2 - 0.3, 0.6, -0.2, wood);
            for (var s = 0; s < 3; s++) api.box(0.46, 0.3, 2.0, w / 2 - 0.3, 0.3 + s * 0.38, -0.2, SH(wood, 1.12));
            api.collide(w / 2 - 0.3, -0.2, 0.7, 2.4);
            // TV cabinet back
            api.box(2.4, 0.5, 0.4, -1.2, 0.25, -d / 2 + 0.3, wood);
            api.box(1.5, 0.9, 0.06, -1.2, 1.05, -d / 2 + 0.3, 0x2a2a2a);
            api.collide(-1.2, -d / 2 + 0.3, 2.5, 0.6);
            // tea table front
            api.box(1.4, 0.06, 0.9, 0, 0.5, 1.6, 0x8a6238);
            tableLegs(api, 0, 1.6, 1.4, 0.9, 0.46, 0x4a3220);
            chair(api, -1.8, 1.6, Math.PI, 0xa87a52);
            api.collide(0, 1.6, 1.7, 1.1);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('tv', -1.2, -d / 2 + 0.4, 1.9, '看看电视', api.talk('旧电视机搁在矮柜上，屏幕蒙着一层薄灰。'));
          }
        }
      },

      // 69. #6948 老巷杂货铺
      {
        x: 271.3, z: 536, name: '老巷杂货铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '老巷杂货铺',
          build: function (spec, api) {
            var w = 9, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(2.8, 1.8, 0.36, 0, 0.95, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(2.7, 0.05, 0.32, 0, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a];
            for (var g = 0; g < 8; g++) api.box(0.34, 0.28, 0.26, -1.2 + g * 0.34, 0.66 + Math.floor(g / 4) * 0.55, -d / 2 + 0.25, good[g % 4]);
            api.collide(0, -d / 2 + 0.25, 2.9, 0.5);
            for (var k = 0; k < 3; k++) api.box(0.66, 0.32, 0.48, -2.8, 0.16, -d / 2 + 0.6 + k * 0.8, 0xc2a872);
            api.collide(-2.8, -d / 2 + 1.4, 0.8, 2.6);
            var cx = 1.8, cz = 1.6;
            api.box(1.8, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(1.6, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 1.9, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('杂 货 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', 0, -d / 2 + 0.4, 1.9, '看看货品', api.talk('铺子不大，针头线脑、瓶瓶罐罐摆得满满当当。'));
          }
        }
      },

      // 70. #3148 新城单元楼
      {
        x: 410, z: 640.7, name: '新城单元楼',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['livingSofa', 'bedroom', 'livingTV', 'teaRoom'],
        interior: {
          name: '新城单元楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            // sofa back-right
            api.box(2.4, 0.5, 0.9, 2.0, 0.25, -d / 2 + 0.9, 0x8a5a52);
            api.box(2.4, 0.55, 0.18, 2.0, 0.75, -d / 2 + 0.5, 0x7a4a4a);
            api.collide(2.0, -d / 2 + 0.9, 2.5, 1.1);
            // side table center
            api.box(0.9, 0.06, 0.7, -0.6, 0.5, 1.4, 0x8a6238);
            tableLegs(api, -0.6, 1.4, 0.9, 0.7, 0.46, 0x4a3220);
            api.collide(-0.6, 1.4, 1.1, 0.9);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('sofa', 2.0, -d / 2 + 0.9, 1.9, '看看沙发', api.talk('门厅摆着布艺沙发，旁边是一张小圆边几。'));
          }
        }
      },

      // 71. #6889 竹编铺
      {
        x: 226.2, z: 567.3, name: '老竹编铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['storage', 'workshop', 'warehouse', 'pantry'],
        interior: {
          name: '老竹编铺',
          build: function (spec, api) {
            var w = 9, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var bamboo = 0xb89a5a;
            api.box(2.6, 1.6, 0.3, 0, 0.8, -d / 2 + 0.2, 0x5a4a3a);
            for (var b = 0; b < 6; b++) { api.box(0.5, 0.34, 0.4, -1.0 + (b % 3) * 1.0, 0.4 + Math.floor(b / 3) * 0.6, -d / 2 + 0.2, bamboo); api.box(0.44, 0.06, 0.34, -1.0 + (b % 3) * 1.0, 0.58 + Math.floor(b / 3) * 0.6, -d / 2 + 0.2, 0x9a7a44); }
            api.collide(0, -d / 2 + 0.2, 2.7, 0.5);
            chair(api, -2.8, 0.6, 0, bamboo);
            chair(api, -2.8, 1.6, Math.PI, 0xa87a52);
            api.collide(-2.8, 1.1, 0.9, 1.3);
            for (var h = 0; h < 4; h++) { api.box(0.06, 1.4, 0.05, 3.4, 0.7, -d / 2 + 0.5 + h * 0.55, 0x9a7a44); api.box(0.16, 0.3, 0.08, 3.4, 0.15, -d / 2 + 0.5 + h * 0.55, bamboo); }
            api.collide(3.4, -d / 2 + 1.3, 0.5, 2.6);
            api.box(0.42, 0.06, 0.42, 0.8, 0.3, 0.8, 0xa87a52);
            api.collide(0.8, 0.8, 0.6, 0.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('竹 编 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('basket', 0, -d / 2 + 0.3, 1.9, '看看竹器', api.talk('竹篮竹筐编得密实，墙边靠着几把扫帚竹耙。'));
          }
        }
      },

      // 72. #6780 小早点铺
      {
        x: 313.4, z: 526.8, name: '巷口早点铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['kitchen', 'dining', 'pantry', 'storage'],
        interior: {
          name: '巷口早点铺',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            // stove back-left
            api.box(1.6, 0.8, 0.5, -2.4, 0.4, -d / 2 + 0.3, 0x4a4a4a);
            api.cyl(0.3, 0.3, 0.12, -2.7, 0.86, -d / 2 + 0.3, 0x3a3a3a, { seg: 12 });
            api.cyl(0.3, 0.3, 0.12, -2.1, 0.86, -d / 2 + 0.3, 0x3a3a3a, { seg: 12 });
            api.collide(-2.4, -d / 2 + 0.3, 1.7, 0.7);
            // steamer stack center-back
            for (var s = 0; s < 3; s++) api.cyl(0.26, 0.26, 0.16, -0.2, 0.1 + s * 0.16, -d / 2 + 0.5, 0xc2a872, { seg: 12 });
            api.collide(-0.2, -d / 2 + 0.5, 0.7, 0.7);
            // prep table right
            api.box(1.8, 0.08, 0.75, 2.4, 0.78, 0.4, 0x9a7248);
            tableLegs(api, 2.4, 0.4, 1.8, 0.75, 0.74, 0x4a3220);
            api.collide(2.4, 0.4, 1.9, 0.9);
            // small table front
            api.box(1.2, 0.06, 0.8, 0, 0.5, 1.8, wood);
            tableLegs(api, 0, 1.8, 1.2, 0.8, 0.46, 0x4a3220);
            chair(api, -1.2, 1.8, Math.PI, 0xa87a52);
            api.collide(0, 1.8, 1.5, 1.0);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('早 点 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('steam', -0.2, -d / 2 + 0.5, 1.9, '看看蒸笼', api.talk('蒸笼摞得老高，包子馒头正冒着热气。'));
          }
        }
      },

      // 73. #3111 日用百货铺
      {
        x: 305.8, z: 737.9, name: '顺昌百货铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '顺昌百货铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.36, 0.3, 0.28, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, good[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            // washbasin rack right-back
            api.box(1.6, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 3; k++) api.cyl(0.2, 0.18, 0.12, 2.3 + k * 0.5, 0.55, -d / 2 + 0.25, 0xe8e0d0, { seg: 10 });
            api.collide(2.8, -d / 2 + 0.25, 1.7, 0.5);
            for (var k2 = 0; k2 < 3; k2++) api.box(0.7, 0.32, 0.5, 2.8, 0.16, 0.8 + k2 * 0.9, 0xc2a872);
            api.collide(2.8, -d / 2 + 1.7, 0.9, 2.8);
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('顺 昌 百 货 铺', 2.6, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', -2.8, -d / 2 + 0.4, 1.9, '看看货品', api.talk('脸盆、暖瓶、针线、火柴，日常物件摆了一排。'));
          }
        }
      },

      // 74. #2679 文具铺
      {
        x: 399.5, z: 581, name: '文兴文具铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'officeDesk', 'storage', 'pantry'],
        interior: {
          name: '文兴文具铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var stat = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.34, 0.28, 0.26, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, stat[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            api.box(1.8, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 4; k++) api.box(0.3, 0.3, 0.26, 2.3 + (k % 2) * 0.9, 0.55 + Math.floor(k / 2) * 0.55, -d / 2 + 0.25, stat[(k + 2) % 5]);
            api.collide(2.8, -d / 2 + 0.25, 1.9, 0.5);
            api.box(1.8, 1.5, 0.35, 0.4, 0.8, -d / 2 + 0.25, wood);
            for (var nb = 0; nb < 5; nb++) api.box(0.2, 0.34, 0.1, -0.2 + nb * 0.3, 0.6, -d / 2 + 0.25, [0xc25a52, 0x2f5a8a, 0x3a6a4a, 0x8a6a3a, 0x4a4a5a][nb]);
            api.collide(0.4, -d / 2 + 0.25, 1.9, 0.5);
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('文 具 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('stat', -2.8, -d / 2 + 0.4, 1.9, '看看文具', api.talk('本子、铅笔、橡皮、尺子，一排排码得整齐。'));
          }
        }
      },

      // 74. #3150 糕点糖果铺
      {
        x: 390.8, z: 697.1, name: '香满园糕点铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'dining'],
        interior: {
          name: '甜香糕点铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.0, 1.6, 0.35, -1.4, 0.8, -d / 2 + 0.25, wood);
            for (var s = 0; s < 2; s++) api.box(2.9, 0.05, 0.3, -1.4, 0.5 + s * 0.6, -d / 2 + 0.25, 0x9a7248);
            for (var p = 0; p < 8; p++) api.box(0.34, 0.16, 0.26, -2.5 + (p % 4) * 0.7, 0.62 + Math.floor(p / 4) * 0.6, -d / 2 + 0.25, [0xd8b46a, 0xc88a5a, 0xb87a4a, 0xd9a7b0][p % 4]);
            api.collide(-1.4, -d / 2 + 0.25, 3.1, 0.5);
            for (var j = 0; j < 4; j++) { api.cyl(0.16, 0.18, 0.42, 3.0, 0.36, -d / 2 + 0.55 + j * 0.7, 0xe8e0d0, { seg: 12 }); api.cyl(0.12, 0.12, 0.08, 3.0, 0.66, -d / 2 + 0.55 + j * 0.7, [0xc25a7a, 0x2f8a8a, 0xc8a04a, 0x8a6aa2][j], { seg: 12 }); }
            api.collide(3.0, -d / 2 + 1.6, 0.7, 2.8);
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.box(0.5, 0.1, 0.3, cx - 1.0, 0.98, cz, 0xd9a7b0);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('糕 点 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('candy', 3.0, -d / 2 + 1.0, 1.9, '看看糖果', api.talk('玻璃罐里装着水果糖和糖块，旁边是一屉屉糕点。'));
          }
        }
      },

      // 75. #2990 粮油副食铺
      {
        x: 222.4, z: 697.1, name: '聚丰粮油铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['pantry', 'storage', 'shopDisplay', 'warehouse'],
        interior: {
          name: '聚丰粮油铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            for (var v = 0; v < 3; v++) { var gx = -3.2 + v * 2.0; api.cyl(0.32, 0.36, 0.72, gx, 0.38, -d / 2 + 0.6, 0x9a7248, { seg: 12 }); api.cyl(0.26, 0.26, 0.08, gx, 0.76, -d / 2 + 0.6, 0x7a5430, { seg: 12 }); }
            api.collide(-3.2, -d / 2 + 0.6, 0.8, 0.8); api.collide(-1.2, -d / 2 + 0.6, 0.8, 0.8); api.collide(0.8, -d / 2 + 0.6, 0.8, 0.8);
            for (var s = 0; s < 3; s++) api.box(0.6, 0.45, 0.4, -0.8 + s * 0.8, 0.24, 0.6, 0xd8c8a8);
            api.box(0.55, 0.4, 0.36, 0.4, 0.66, 0.6, 0xc8b898);
            api.collide(0, 0.6, 2.4, 0.7);
            api.box(1.8, 1.5, 0.35, 3.0, 0.8, -d / 2 + 0.25, wood);
            for (var b = 0; b < 3; b++) api.box(1.7, 0.05, 0.3, 3.0, 0.45 + b * 0.5, -d / 2 + 0.25, 0x9a7248);
            api.collide(3.0, -d / 2 + 0.25, 1.9, 0.5);
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.cyl(0.18, 0.14, 0.16, cx + 1.0, 1.02, cz, 0x6a6a6a, { seg: 10 });
            api.box(0.44, 0.05, 0.18, cx + 1.0, 1.12, cz, 0x4a4a4a);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('粮 油 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('vat', -1.2, -d / 2 + 0.6, 1.9, '看看米缸', api.talk('缸里新米发亮，旁边麻袋垛着白面和杂粮。'));
          }
        }
      },

      // 76. #2809 朝阳单元楼
      {
        x: 413.6, z: 621.4, name: '朝阳单元楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingSofa', 'bedroom', 'livingTV', 'teaRoom'],
        interior: {
          name: '朝阳单元楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            api.box(2.4, 0.5, 0.9, 2.0, 0.25, -d / 2 + 0.9, 0x8a5a52);
            api.box(2.4, 0.55, 0.18, 2.0, 0.75, -d / 2 + 0.5, 0x7a4a4a);
            api.collide(2.0, -d / 2 + 0.9, 2.5, 1.1);
            api.box(0.9, 0.06, 0.7, -0.6, 0.5, 1.4, 0x8a6238);
            tableLegs(api, -0.6, 1.4, 0.9, 0.7, 0.46, 0x4a3220);
            api.collide(-0.6, 1.4, 1.1, 0.9);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('sofa', 2.0, -d / 2 + 0.9, 1.9, '看看沙发', api.talk('门厅布艺沙发靠窗摆着，阳光照在坐垫上。'));
          }
        }
      },

      // 77. #3156 副食百货铺
      {
        x: 370.8, z: 719.1, name: '兴旺副食铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '兴旺副食铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.36, 0.3, 0.28, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, good[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            api.box(1.6, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 3; k++) api.cyl(0.2, 0.18, 0.12, 2.3 + k * 0.5, 0.55, -d / 2 + 0.25, 0xe8e0d0, { seg: 10 });
            api.collide(2.8, -d / 2 + 0.25, 1.7, 0.5);
            for (var k2 = 0; k2 < 3; k2++) api.box(0.7, 0.32, 0.5, 2.8, 0.16, 0.8 + k2 * 0.9, 0xc2a872);
            api.collide(2.8, -d / 2 + 1.7, 0.9, 2.8);
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('副 食 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', -2.8, -d / 2 + 0.4, 1.9, '看看货品', api.talk('酱菜、罐头、干货、烟酒，副食一应俱全。'));
          }
        }
      },

      // 78. #2744 单位家属楼
      {
        x: 386.2, z: 559, name: '单位家属楼',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['e04_oldHallWin', 'livingSofa', 'bedroom', 'dining'],
        interior: {
          name: '单位家属楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            var bx = -w / 2 + 1.6, bz = d / 2 - 1.4;
            api.cyl(0.3, 0.3, 0.05, bx - 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.3, 0.3, 0.05, bx + 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.box(0.9, 0.05, 0.05, bx, 0.62, bz, 0x2f5a8a);
            api.collide(bx, bz, 1.3, 0.6);
            api.box(2.0, 1.6, 0.3, -0.4, 0.8, -d / 2 + 0.2, wood);
            for (var s = 0; s < 2; s++) api.box(1.9, 0.05, 0.26, -0.4, 0.5 + s * 0.55, -d / 2 + 0.2, 0x9a7248);
            var bc = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a];
            for (var b = 0; b < 8; b++) api.box(0.12, 0.32, 0.2, -1.1 + b * 0.2, 0.62 + Math.floor(b / 5) * 0.55, -d / 2 + 0.2, bc[b % 4]);
            api.collide(-0.4, -d / 2 + 0.2, 2.1, 0.5);
            chair(api, 1.8, 1.6, 0, 0xb89a5a);
            api.box(1.2, 0.06, 0.8, 1.8, 0.5, 2.2, 0x8a6238);
            tableLegs(api, 1.8, 2.2, 1.2, 0.8, 0.46, 0x4a3220);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('books', -0.4, -d / 2 + 0.4, 1.9, '翻翻旧书', api.talk('门厅书架是单位发的，摆着旧杂志和小说。'));
          }
        }
      },

      // 79. #2798 老城大院楼
      {
        x: 200, z: 620.1, name: '老城大院楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingTV', 'bedroom', 'livingSofa', 'kitchen'],
        interior: {
          name: '老城大院楼',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.5, 1.2, 2.2, w / 2 - 0.3, 0.6, -0.2, wood);
            for (var s = 0; s < 3; s++) api.box(0.46, 0.3, 2.0, w / 2 - 0.3, 0.3 + s * 0.38, -0.2, SH(wood, 1.12));
            api.collide(w / 2 - 0.3, -0.2, 0.7, 2.4);
            api.box(2.4, 0.5, 0.4, -1.2, 0.25, -d / 2 + 0.3, wood);
            api.box(1.5, 0.9, 0.06, -1.2, 1.05, -d / 2 + 0.3, 0x2a2a2a);
            api.collide(-1.2, -d / 2 + 0.3, 2.5, 0.6);
            api.box(1.4, 0.06, 0.9, 0, 0.5, 1.6, 0x8a6238);
            tableLegs(api, 0, 1.6, 1.4, 0.9, 0.46, 0x4a3220);
            chair(api, -1.8, 1.6, Math.PI, 0xa87a52);
            api.collide(0, 1.6, 1.7, 1.1);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('tv', -1.2, -d / 2 + 0.4, 1.9, '看看电视', api.talk('矮柜上摆着老电视，旁边鞋柜塞着四季鞋子。'));
          }
        }
      },

      // 80. #3057 巷口居民楼
      {
        x: 284.2, z: 737.9, name: '巷口居民楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingSofa', 'bedroom', 'elderRoom', 'teaRoom'],
        interior: {
          name: '巷口居民楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(2.4, 0.08, 0.55, 1.6, 0.55, 0.2, 0xa87a52);
            api.box(2.4, 0.5, 0.08, 1.6, 0.95, -0.02, 0x9a7248);
            api.collide(1.6, 0.2, 2.5, 0.8);
            api.box(2.0, 1.2, 0.3, 0.2, 1.0, -d / 2 + 0.2, 0x3a4a52);
            api.box(1.8, 1.0, 0.04, 0.2, 1.0, -d / 2 + 0.36, 0x9ac0d0, { basic: true });
            api.sph(0.1, 0.6, 1.0, -d / 2 + 0.3, 0xd8a04a, { sy: 0.6 });
            api.collide(0.2, -d / 2 + 0.2, 2.1, 0.5);
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('fish', 0.2, -d / 2 + 0.3, 1.9, '看看鱼缸', api.talk('门厅鱼缸里养着几条小金鱼，水草轻轻晃。'));
          }
        }
      },

      // 81. #3049 红旗楼
      {
        x: 241.4, z: 718.8, name: '红旗居民楼',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['livingSofa', 'bedroom', 'livingTV', 'dining'],
        interior: {
          name: '红旗居民楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            api.box(2.4, 0.5, 0.9, 2.0, 0.25, -d / 2 + 0.9, 0x7a5a6a);
            api.box(2.4, 0.55, 0.18, 2.0, 0.75, -d / 2 + 0.5, 0x6a4a5a);
            api.collide(2.0, -d / 2 + 0.9, 2.5, 1.1);
            api.box(1.2, 0.06, 0.8, -0.6, 0.5, 1.4, 0x8a6238);
            tableLegs(api, -0.6, 1.4, 1.2, 0.8, 0.46, 0x4a3220);
            api.collide(-0.6, 1.4, 1.5, 1.0);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('sofa', 2.0, -d / 2 + 0.9, 1.9, '看看沙发', api.talk('门厅靠墙摆着沙发，中间一张茶几放着茶壶。'));
          }
        }
      },

      // 82. #6895 老酱菜铺
      {
        x: 255.1, z: 536.3, name: '老街酱菜铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['pantry', 'storage', 'shopDisplay', 'warehouse'],
        interior: {
          name: '老街酱菜铺',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            for (var v = 0; v < 3; v++) { var gx = -2.6 + v * 2.6; api.cyl(0.3, 0.34, 0.62, gx, 0.32, -d / 2 + 0.6, 0x5a4a3a, { seg: 12 }); api.cyl(0.24, 0.24, 0.1, gx, 0.68, -d / 2 + 0.6, 0x3a2e22, { seg: 12 }); }
            api.collide(-2.6, -d / 2 + 0.6, 0.8, 0.8); api.collide(0, -d / 2 + 0.6, 0.8, 0.8); api.collide(2.6, -d / 2 + 0.6, 0.8, 0.8);
            for (var j = 0; j < 4; j++) { api.cyl(0.16, 0.18, 0.4, 2.8, 0.36, -d / 2 + 0.6 + j * 0.7, 0x9a6a44, { seg: 12 }); api.cyl(0.12, 0.12, 0.08, 2.8, 0.64, -d / 2 + 0.6 + j * 0.7, 0x7a4a2e, { seg: 12 }); }
            api.collide(2.8, -d / 2 + 1.65, 0.7, 2.8);
            var cx = -0.6, cz = 1.8;
            api.box(2.6, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(2.4, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 2.7, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('酱 菜 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('vat', 0, -d / 2 + 0.6, 1.9, '看看酱缸', api.talk('萝卜、豇豆、芥菜分缸腌着，封着泥盖。'));
          }
        }
      },

      // 83. #6944 修车铺
      {
        x: 293.4, z: 523, name: '老街修车铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['workshop', 'storage', 'warehouse', 'pantry'],
        interior: {
          name: '老街修车铺',
          build: function (spec, api) {
            var w = 9, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430, iron = 0x4a4a4a;
            var rx = -1.6, rz = 0.8;
            api.box(2.0, 0.08, 0.75, rx, 0.78, rz, 0x9a7248);
            tableLegs(api, rx, rz, 2.0, 0.75, 0.74, 0x4a3220);
            api.box(0.3, 0.1, 0.12, rx - 0.6, 0.88, rz, iron);
            api.cyl(0.05, 0.05, 0.4, rx + 0.3, 0.88, rz, 0x6a6a6a, { seg: 8 });
            api.collide(rx, rz, 2.1, 0.9);
            api.box(2.6, 1.5, 0.35, 0, 0.75, -d / 2 + 0.25, wood);
            for (var f = 0; f < 2; f++) api.box(2.5, 0.05, 0.3, 0, 0.5 + f * 0.6, -d / 2 + 0.25, 0x9a7248);
            var boxc = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a];
            for (var b = 0; b < 6; b++) api.box(0.34, 0.28, 0.26, -1.05 + (b % 3) * 1.05, 0.62 + Math.floor(b / 3) * 0.6, -d / 2 + 0.25, boxc[b % 4]);
            api.collide(0, -d / 2 + 0.25, 2.7, 0.5);
            api.box(0.12, 1.6, 2.6, 3.4, 0.95, -d / 2 + 1.3, 0x5a4a3a);
            for (var h = 0; h < 5; h++) { api.box(0.07, 0.5, 0.05, 3.3, 1.1, -d / 2 + 0.5 + h * 0.55, iron); api.box(0.14, 0.12, 0.06, 3.3, 0.85, -d / 2 + 0.5 + h * 0.55, iron); }
            api.collide(3.4, -d / 2 + 1.3, 0.5, 2.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('修 车 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('bench', rx, rz, 1.9, '看看工作台', api.talk('台面上摊着内胎、扳手和打气筒，墙角立着工具架。'));
          }
        }
      },

      // 84. #3154 百货铺
      {
        x: 414.2, z: 659.2, name: '利群百货铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '利群百货铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.36, 0.3, 0.28, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, good[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            api.box(1.6, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 3; k++) api.cyl(0.2, 0.18, 0.12, 2.3 + k * 0.5, 0.55, -d / 2 + 0.25, 0xe8e0d0, { seg: 10 });
            api.collide(2.8, -d / 2 + 0.25, 1.7, 0.5);
            for (var k2 = 0; k2 < 3; k2++) api.box(0.7, 0.32, 0.5, 2.8, 0.16, 0.8 + k2 * 0.9, 0xc2a872);
            api.collide(2.8, -d / 2 + 1.7, 0.9, 2.8);
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('百 货 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', -2.8, -d / 2 + 0.4, 1.9, '看看货品', api.talk('搪瓷盆、暖瓶、针线、牙粉，日常百货摆了一排。'));
          }
        }
      },

      // 85. #2985 老街居民楼
      {
        x: 196.4, z: 640.7, name: '老街居民楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingTV', 'bedroom', 'livingSofa', 'dining'],
        interior: {
          name: '老街居民楼',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.5, 1.2, 2.2, w / 2 - 0.3, 0.6, -0.2, wood);
            for (var s = 0; s < 3; s++) api.box(0.46, 0.3, 2.0, w / 2 - 0.3, 0.3 + s * 0.38, -0.2, SH(wood, 1.12));
            api.collide(w / 2 - 0.3, -0.2, 0.7, 2.4);
            api.box(2.4, 0.5, 0.4, -1.2, 0.25, -d / 2 + 0.3, wood);
            api.box(1.5, 0.9, 0.06, -1.2, 1.05, -d / 2 + 0.3, 0x2a2a2a);
            api.collide(-1.2, -d / 2 + 0.3, 2.5, 0.6);
            api.box(1.4, 0.06, 0.9, 0, 0.5, 1.6, 0x8a6238);
            tableLegs(api, 0, 1.6, 1.4, 0.9, 0.46, 0x4a3220);
            chair(api, -1.8, 1.6, Math.PI, 0xa87a52);
            api.collide(0, 1.6, 1.7, 1.1);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('tv', -1.2, -d / 2 + 0.4, 1.9, '看看电视', api.talk('旧电视摆在矮柜上，门厅一张方桌配两把竹椅。'));
          }
        }
      },

      // 86. #3113 文具百货铺
      {
        x: 349.2, z: 736, name: '文汇文具铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'officeDesk', 'storage', 'pantry'],
        interior: {
          name: '文汇文具铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var stat = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.34, 0.28, 0.26, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, stat[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            api.box(1.8, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 4; k++) api.box(0.3, 0.3, 0.26, 2.3 + (k % 2) * 0.9, 0.55 + Math.floor(k / 2) * 0.55, -d / 2 + 0.25, stat[(k + 2) % 5]);
            api.collide(2.8, -d / 2 + 0.25, 1.9, 0.5);
            api.box(1.8, 1.5, 0.35, 0.4, 0.8, -d / 2 + 0.25, wood);
            for (var nb = 0; nb < 5; nb++) api.box(0.2, 0.34, 0.1, -0.2 + nb * 0.3, 0.6, -d / 2 + 0.25, [0xc25a52, 0x2f5a8a, 0x3a6a4a, 0x8a6a3a, 0x4a4a5a][nb]);
            api.collide(0.4, -d / 2 + 0.25, 1.9, 0.5);
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('文 具 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('stat', -2.8, -d / 2 + 0.4, 1.9, '看看文具', api.talk('本子、铅笔、橡皮、尺子，一排排码得整齐。'));
          }
        }
      },

      // 87. #6943 杂货修理铺
      {
        x: 280.9, z: 523.4, name: '巷口修理铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['workshop', 'storage', 'warehouse', 'pantry'],
        interior: {
          name: '巷口修理铺',
          build: function (spec, api) {
            var w = 9, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430, iron = 0x4a4a4a;
            var rx = -1.6, rz = 0.8;
            api.box(2.0, 0.08, 0.75, rx, 0.78, rz, 0x9a7248);
            tableLegs(api, rx, rz, 2.0, 0.75, 0.74, 0x4a3220);
            api.box(0.3, 0.1, 0.12, rx - 0.6, 0.88, rz, iron);
            api.cyl(0.05, 0.05, 0.4, rx + 0.3, 0.88, rz, 0x6a6a6a, { seg: 8 });
            api.collide(rx, rz, 2.1, 0.9);
            api.box(2.6, 1.5, 0.35, 0, 0.75, -d / 2 + 0.25, wood);
            for (var f = 0; f < 2; f++) api.box(2.5, 0.05, 0.3, 0, 0.5 + f * 0.6, -d / 2 + 0.25, 0x9a7248);
            var boxc = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a];
            for (var b = 0; b < 6; b++) api.box(0.34, 0.28, 0.26, -1.05 + (b % 3) * 1.05, 0.62 + Math.floor(b / 3) * 0.6, -d / 2 + 0.25, boxc[b % 4]);
            api.collide(0, -d / 2 + 0.25, 2.7, 0.5);
            api.box(0.12, 1.6, 2.6, 3.4, 0.95, -d / 2 + 1.3, 0x5a4a3a);
            for (var h = 0; h < 5; h++) { api.box(0.07, 0.5, 0.05, 3.3, 1.1, -d / 2 + 0.5 + h * 0.55, iron); api.box(0.14, 0.12, 0.06, 3.3, 0.85, -d / 2 + 0.5 + h * 0.55, iron); }
            api.collide(3.4, -d / 2 + 1.3, 0.5, 2.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('修 理 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('bench', rx, rz, 1.9, '看看工作台', api.talk('台面上摆着螺丝、线圈和拆开的旧钟表。'));
          }
        }
      },

      // 88. #2746 副食糖果铺
      {
        x: 350.1, z: 526.4, name: '五味糖果铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'dining'],
        interior: {
          name: '五味糖果铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.0, 1.6, 0.35, -1.4, 0.8, -d / 2 + 0.25, wood);
            for (var s = 0; s < 2; s++) api.box(2.9, 0.05, 0.3, -1.4, 0.5 + s * 0.6, -d / 2 + 0.25, 0x9a7248);
            for (var p = 0; p < 8; p++) api.box(0.34, 0.16, 0.26, -2.5 + (p % 4) * 0.7, 0.62 + Math.floor(p / 4) * 0.6, -d / 2 + 0.25, [0xd8b46a, 0xc88a5a, 0xb87a4a, 0xd9a7b0][p % 4]);
            api.collide(-1.4, -d / 2 + 0.25, 3.1, 0.5);
            for (var j = 0; j < 4; j++) { api.cyl(0.16, 0.18, 0.42, 3.0, 0.36, -d / 2 + 0.55 + j * 0.7, 0xe8e0d0, { seg: 12 }); api.cyl(0.12, 0.12, 0.08, 3.0, 0.66, -d / 2 + 0.55 + j * 0.7, [0xc25a7a, 0x2f8a8a, 0xc8a04a, 0x8a6aa2][j], { seg: 12 }); }
            api.collide(3.0, -d / 2 + 1.6, 0.7, 2.8);
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('糖 果 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('candy', 3.0, -d / 2 + 1.0, 1.9, '看看糖果', api.talk('玻璃罐里水果糖颜色分明，旁边是糕点柜台。'));
          }
        }
      },

      // 89. #6894 竹编铺
      {
        x: 227, z: 549.5, name: '青竹编铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['storage', 'workshop', 'warehouse', 'pantry'],
        interior: {
          name: '青竹编铺',
          build: function (spec, api) {
            var w = 9, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var bamboo = 0xb89a5a;
            api.box(2.6, 1.6, 0.3, 0, 0.8, -d / 2 + 0.2, 0x5a4a3a);
            for (var b = 0; b < 6; b++) { api.box(0.5, 0.34, 0.4, -1.0 + (b % 3) * 1.0, 0.4 + Math.floor(b / 3) * 0.6, -d / 2 + 0.2, bamboo); api.box(0.44, 0.06, 0.34, -1.0 + (b % 3) * 1.0, 0.58 + Math.floor(b / 3) * 0.6, -d / 2 + 0.2, 0x9a7a44); }
            api.collide(0, -d / 2 + 0.2, 2.7, 0.5);
            chair(api, -2.8, 0.6, 0, bamboo);
            chair(api, -2.8, 1.6, Math.PI, 0xa87a52);
            api.collide(-2.8, 1.1, 0.9, 1.3);
            for (var h = 0; h < 4; h++) { api.box(0.06, 1.4, 0.05, 3.4, 0.7, -d / 2 + 0.5 + h * 0.55, 0x9a7a44); api.box(0.16, 0.3, 0.08, 3.4, 0.15, -d / 2 + 0.5 + h * 0.55, bamboo); }
            api.collide(3.4, -d / 2 + 1.3, 0.5, 2.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('竹 编 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('basket', 0, -d / 2 + 0.3, 1.9, '看看竹器', api.talk('竹篮菜筐编得密，门边靠着几把竹扫帚。'));
          }
        }
      },

      // 90. #6942 早点铺
      {
        x: 270.3, z: 522.9, name: '老街早点铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['kitchen', 'dining', 'pantry', 'storage'],
        interior: {
          name: '老街早点铺',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(1.6, 0.8, 0.5, -2.4, 0.4, -d / 2 + 0.3, 0x4a4a4a);
            api.cyl(0.3, 0.3, 0.12, -2.7, 0.86, -d / 2 + 0.3, 0x3a3a3a, { seg: 12 });
            api.cyl(0.3, 0.3, 0.12, -2.1, 0.86, -d / 2 + 0.3, 0x3a3a3a, { seg: 12 });
            api.collide(-2.4, -d / 2 + 0.3, 1.7, 0.7);
            for (var s = 0; s < 3; s++) api.cyl(0.26, 0.26, 0.16, -0.2, 0.1 + s * 0.16, -d / 2 + 0.5, 0xc2a872, { seg: 12 });
            api.collide(-0.2, -d / 2 + 0.5, 0.7, 0.7);
            api.box(1.8, 0.08, 0.75, 2.4, 0.78, 0.4, 0x9a7248);
            tableLegs(api, 2.4, 0.4, 1.8, 0.75, 0.74, 0x4a3220);
            api.collide(2.4, 0.4, 1.9, 0.9);
            api.box(1.2, 0.06, 0.8, 0, 0.5, 1.8, wood);
            tableLegs(api, 0, 1.8, 1.2, 0.8, 0.46, 0x4a3220);
            chair(api, -1.2, 1.8, Math.PI, 0xa87a52);
            api.collide(0, 1.8, 1.5, 1.0);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('早 点 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('steam', -0.2, -d / 2 + 0.5, 1.9, '看看蒸笼', api.talk('蒸笼摞得老高，包子油条刚出锅，冒着热气。'));
          }
        }
      },

      // 91. #6838 酱菜铺
      {
        x: 215.8, z: 561.6, name: '巷尾酱菜铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['pantry', 'storage', 'shopDisplay', 'warehouse'],
        interior: {
          name: '巷尾酱菜铺',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            for (var v = 0; v < 3; v++) { var gx = -2.6 + v * 2.6; api.cyl(0.3, 0.34, 0.62, gx, 0.32, -d / 2 + 0.6, 0x5a4a3a, { seg: 12 }); api.cyl(0.24, 0.24, 0.1, gx, 0.68, -d / 2 + 0.6, 0x3a2e22, { seg: 12 }); }
            api.collide(-2.6, -d / 2 + 0.6, 0.8, 0.8); api.collide(0, -d / 2 + 0.6, 0.8, 0.8); api.collide(2.6, -d / 2 + 0.6, 0.8, 0.8);
            for (var j = 0; j < 4; j++) { api.cyl(0.16, 0.18, 0.4, 2.8, 0.36, -d / 2 + 0.6 + j * 0.7, 0x9a6a44, { seg: 12 }); api.cyl(0.12, 0.12, 0.08, 2.8, 0.64, -d / 2 + 0.6 + j * 0.7, 0x7a4a2e, { seg: 12 }); }
            api.collide(2.8, -d / 2 + 1.65, 0.7, 2.8);
            var cx = -0.6, cz = 1.8;
            api.box(2.6, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(2.4, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 2.7, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('酱 菜 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('vat', 0, -d / 2 + 0.6, 1.9, '看看酱缸', api.talk('酱瓜、蒜薹、萝卜干分罐码着，门口飘着咸香。'));
          }
        }
      },

      // 92. #3155 家属楼
      {
        x: 414.2, z: 675.9, name: '临江家属楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingSofa', 'bedroom', 'livingTV', 'teaRoom'],
        interior: {
          name: '临江家属楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            api.box(2.4, 0.5, 0.9, 2.0, 0.25, -d / 2 + 0.9, 0x8a5a52);
            api.box(2.4, 0.55, 0.18, 2.0, 0.75, -d / 2 + 0.5, 0x7a4a4a);
            api.collide(2.0, -d / 2 + 0.9, 2.5, 1.1);
            api.box(0.9, 0.06, 0.7, -0.6, 0.5, 1.4, 0x8a6238);
            tableLegs(api, -0.6, 1.4, 0.9, 0.7, 0.46, 0x4a3220);
            api.collide(-0.6, 1.4, 1.1, 0.9);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('sofa', 2.0, -d / 2 + 0.9, 1.9, '看看沙发', api.talk('门厅沙发靠墙，边上是一张圆边几和暖瓶。'));
          }
        }
      },

      // 93. #6779 小杂货铺
      {
        x: 315.7, z: 516.2, name: '街口小杂货铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '街口小杂货铺',
          build: function (spec, api) {
            var w = 8, d = 7, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(2.8, 1.8, 0.36, 0, 0.95, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(2.7, 0.05, 0.32, 0, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a];
            for (var g = 0; g < 8; g++) api.box(0.34, 0.28, 0.26, -1.2 + g * 0.34, 0.66 + Math.floor(g / 4) * 0.55, -d / 2 + 0.25, good[g % 4]);
            api.collide(0, -d / 2 + 0.25, 2.9, 0.5);
            for (var k = 0; k < 3; k++) api.box(0.66, 0.32, 0.48, -2.8, 0.16, -d / 2 + 0.6 + k * 0.8, 0xc2a872);
            api.collide(-2.8, -d / 2 + 1.4, 0.8, 2.6);
            var cx = 1.8, cz = 1.6;
            api.box(1.8, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(1.6, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 1.9, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('杂 货 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', 0, -d / 2 + 0.4, 1.9, '看看货品', api.talk('铺子小，油盐酱醋、针头线脑都有卖。'));
          }
        }
      },

      // 94. #2989 老城居民楼
      {
        x: 209.8, z: 697.1, name: '老城居民楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingTV', 'bedroom', 'livingSofa', 'kitchen'],
        interior: {
          name: '老城居民楼',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.5, 1.2, 2.2, w / 2 - 0.3, 0.6, -0.2, wood);
            for (var s = 0; s < 3; s++) api.box(0.46, 0.3, 2.0, w / 2 - 0.3, 0.3 + s * 0.38, -0.2, SH(wood, 1.12));
            api.collide(w / 2 - 0.3, -0.2, 0.7, 2.4);
            api.box(2.4, 0.5, 0.4, -1.2, 0.25, -d / 2 + 0.3, wood);
            api.box(1.5, 0.9, 0.06, -1.2, 1.05, -d / 2 + 0.3, 0x2a2a2a);
            api.collide(-1.2, -d / 2 + 0.3, 2.5, 0.6);
            api.box(1.4, 0.06, 0.9, 0, 0.5, 1.6, 0x8a6238);
            tableLegs(api, 0, 1.6, 1.4, 0.9, 0.46, 0x4a3220);
            chair(api, -1.8, 1.6, Math.PI, 0xa87a52);
            api.collide(0, 1.6, 1.7, 1.1);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('tv', -1.2, -d / 2 + 0.4, 1.9, '看看电视', api.talk('老电视配矮柜，鞋柜里塞着一家人的旧鞋。'));
          }
        }
      },

      // 95. #3157 百货铺
      {
        x: 386.6, z: 718.8, name: '大众百货铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '大众百货铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.36, 0.3, 0.28, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, good[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            api.box(1.6, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 3; k++) api.cyl(0.2, 0.18, 0.12, 2.3 + k * 0.5, 0.55, -d / 2 + 0.25, 0xe8e0d0, { seg: 10 });
            api.collide(2.8, -d / 2 + 0.25, 1.7, 0.5);
            for (var k2 = 0; k2 < 3; k2++) api.box(0.7, 0.32, 0.5, 2.8, 0.16, 0.8 + k2 * 0.9, 0xc2a872);
            api.collide(2.8, -d / 2 + 1.7, 0.9, 2.8);
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('百 货 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', -2.8, -d / 2 + 0.4, 1.9, '看看货品', api.talk('针线、搪瓷、暖壶、日用小物件，架子上摆得满满当当。'));
          }
        }
      },

      // 96. #6833 铁器五金铺
      {
        x: 205.7, z: 567.3, name: '老铁匠铁器铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['workshop', 'storage', 'warehouse', 'pantry'],
        interior: {
          name: '老铁匠铁器铺',
          build: function (spec, api) {
            var w = 10, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430, iron = 0x4a4a4a;
            var rx = -1.6, rz = 0.8;
            api.box(2.0, 0.08, 0.75, rx, 0.78, rz, 0x9a7248);
            tableLegs(api, rx, rz, 2.0, 0.75, 0.74, 0x4a3220);
            api.box(0.3, 0.1, 0.12, rx - 0.6, 0.88, rz, iron);
            api.cyl(0.05, 0.05, 0.4, rx + 0.3, 0.88, rz, 0x6a6a6a, { seg: 8 });
            api.collide(rx, rz, 2.1, 0.9);
            api.box(2.6, 1.5, 0.35, 0, 0.75, -d / 2 + 0.25, wood);
            for (var f = 0; f < 2; f++) api.box(2.5, 0.05, 0.3, 0, 0.5 + f * 0.6, -d / 2 + 0.25, 0x9a7248);
            var boxc = [0x6a6a6a, 0x8a5a44, 0x5a7a9a, 0x7a8a5a];
            for (var b = 0; b < 6; b++) api.box(0.34, 0.28, 0.26, -1.05 + (b % 3) * 1.05, 0.62 + Math.floor(b / 3) * 0.6, -d / 2 + 0.25, boxc[b % 4]);
            api.collide(0, -d / 2 + 0.25, 2.7, 0.5);
            api.box(0.12, 1.6, 2.6, 3.4, 0.95, -d / 2 + 1.3, 0x5a4a3a);
            for (var h = 0; h < 5; h++) { api.box(0.07, 0.5, 0.05, 3.3, 1.1, -d / 2 + 0.5 + h * 0.55, iron); api.box(0.14, 0.12, 0.06, 3.3, 0.85, -d / 2 + 0.5 + h * 0.55, iron); }
            api.collide(3.4, -d / 2 + 1.3, 0.5, 2.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('铁 器 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('bench', rx, rz, 1.9, '看看打铁台', api.talk('铁砧上摆着锤钳，架子上挂着打好的农具铁件。'));
          }
        }
      },

      // 97. #6888 小杂货修理铺
      {
        x: 255.8, z: 522.9, name: '巷尾修理铺',
        wall: 0xdccfae, trim: 0xb89a6a, frame: 0x4a555e, door: 0x6a4a2e,
        rooms: ['workshop', 'storage', 'warehouse', 'pantry'],
        interior: {
          name: '巷尾修理铺',
          build: function (spec, api) {
            var w = 9, d = 7.5, h = 3.2;
            api.room(w, d, h, { floor: 0x8f7355, wall: 0xe6dcc6, ceil: 0xf2ecdf });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430, iron = 0x4a4a4a;
            var rx = -1.6, rz = 0.8;
            api.box(2.0, 0.08, 0.75, rx, 0.78, rz, 0x9a7248);
            tableLegs(api, rx, rz, 2.0, 0.75, 0.74, 0x4a3220);
            api.box(0.3, 0.1, 0.12, rx - 0.6, 0.88, rz, iron);
            api.cyl(0.05, 0.05, 0.4, rx + 0.3, 0.88, rz, 0x6a6a6a, { seg: 8 });
            api.collide(rx, rz, 2.1, 0.9);
            api.box(2.6, 1.5, 0.35, 0, 0.75, -d / 2 + 0.25, wood);
            for (var f = 0; f < 2; f++) api.box(2.5, 0.05, 0.3, 0, 0.5 + f * 0.6, -d / 2 + 0.25, 0x9a7248);
            var boxc = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a];
            for (var b = 0; b < 6; b++) api.box(0.34, 0.28, 0.26, -1.05 + (b % 3) * 1.05, 0.62 + Math.floor(b / 3) * 0.6, -d / 2 + 0.25, boxc[b % 4]);
            api.collide(0, -d / 2 + 0.25, 2.7, 0.5);
            for (var k = 0; k < 3; k++) api.box(0.66, 0.32, 0.48, 3.2, 0.16, -d / 2 + 0.6 + k * 0.8, 0xc2a872);
            api.collide(3.2, -d / 2 + 1.4, 0.8, 2.6);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('修 理 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('bench', rx, rz, 1.9, '看看工作台', api.talk('零件盒分格摆着螺丝、垫片和旧钟表零件。'));
          }
        }
      },

      // 98. #2745 单位家属楼
      {
        x: 403.9, z: 559.4, name: '单位家属楼',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['e04_oldHallWin', 'livingSofa', 'bedroom', 'dining'],
        interior: {
          name: '单位家属楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            var bx = -w / 2 + 1.6, bz = d / 2 - 1.4;
            api.cyl(0.3, 0.3, 0.05, bx - 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.3, 0.3, 0.05, bx + 0.5, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.box(0.9, 0.05, 0.05, bx, 0.62, bz, 0x8a6aa2);
            api.collide(bx, bz, 1.3, 0.6);
            api.box(2.0, 1.6, 0.3, -0.4, 0.8, -d / 2 + 0.2, wood);
            for (var s = 0; s < 2; s++) api.box(1.9, 0.05, 0.26, -0.4, 0.5 + s * 0.55, -d / 2 + 0.2, 0x9a7248);
            var bc = [0x8a3a3a, 0x3a5a8a, 0x5a7a3a, 0x8a6a3a];
            for (var b = 0; b < 8; b++) api.box(0.12, 0.32, 0.2, -1.1 + b * 0.2, 0.62 + Math.floor(b / 5) * 0.55, -d / 2 + 0.2, bc[b % 4]);
            api.collide(-0.4, -d / 2 + 0.2, 2.1, 0.5);
            chair(api, 1.8, 1.6, 0, 0xb89a5a);
            api.box(1.2, 0.06, 0.8, 1.8, 0.5, 2.2, 0x8a6238);
            tableLegs(api, 1.8, 2.2, 1.2, 0.8, 0.46, 0x4a3220);
            oldStairs(api, w, d, 'L');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('books', -0.4, -d / 2 + 0.4, 1.9, '翻翻旧书', api.talk('门厅书架是单位分房时留下的，摆着旧画报。'));
          }
        }
      },

      // 99. #3151 副食百货铺
      {
        x: 409.6, z: 697, name: '顺记副食铺',
        wall: 0xe2d6be, trim: 0xc2a878, frame: 0x5a646c, door: 0x7a5430,
        rooms: ['shopDisplay', 'pantry', 'storage', 'warehouse'],
        interior: {
          name: '顺记副食铺',
          build: function (spec, api) {
            var w = 11, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9a7b5b, wall: 0xe2d6be, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(3.6, 1.9, 0.36, -2.8, 1.0, -d / 2 + 0.25, wood);
            for (var s = 0; s < 3; s++) api.box(3.5, 0.05, 0.32, -2.8, 0.5 + s * 0.55, -d / 2 + 0.25, SH(wood, 1.1));
            var good = [0x8a5a44, 0x5a7a9a, 0x7a8a5a, 0x8a7a4a, 0x6a4a6a];
            for (var g = 0; g < 10; g++) api.box(0.36, 0.3, 0.28, -4.1 + g * 0.6, 0.66 + Math.floor(g / 5) * 0.55, -d / 2 + 0.25, good[g % 5]);
            api.collide(-2.8, -d / 2 + 0.25, 3.7, 0.5);
            api.box(1.6, 1.4, 0.35, 2.8, 0.7, -d / 2 + 0.25, wood);
            for (var k = 0; k < 3; k++) api.cyl(0.2, 0.18, 0.12, 2.3 + k * 0.5, 0.55, -d / 2 + 0.25, 0xe8e0d0, { seg: 10 });
            api.collide(2.8, -d / 2 + 0.25, 1.7, 0.5);
            for (var k2 = 0; k2 < 3; k2++) api.box(0.7, 0.32, 0.5, 2.8, 0.16, 0.8 + k2 * 0.9, 0xc2a872);
            api.collide(2.8, -d / 2 + 1.7, 0.9, 2.8);
            var cx = 0, cz = 1.8;
            api.box(3.4, 0.9, 0.7, cx, 0.45, cz, 0x8a6238);
            api.box(3.2, 0.06, 0.6, cx, 0.92, cz, 0x9a7248);
            api.collide(cx, cz, 3.5, 0.9);
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.text('副 食 铺', 2.2, 0.55, 0, 2.75, -d / 2 + 0.05, 0, { fg: '#f4ead2', bg: '#5a3a22' });
            api.spot('good', -2.8, -d / 2 + 0.4, 1.9, '看看货品', api.talk('腊味、罐头、干货、调料，副食柜台摆得整齐。'));
          }
        }
      },

      // 100. #2680 新城单元楼
      {
        x: 417.5, z: 579.9, name: '新城单元楼',
        wall: 0xe6dcc6, trim: 0xc8b48c, frame: 0x55606a, door: 0x6a4a2e,
        rooms: ['livingSofa', 'bedroom', 'livingTV', 'teaRoom'],
        interior: {
          name: '新城单元楼',
          build: function (spec, api) {
            var w = 12, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0x9e8060, wall: 0xe6dcc6, ceil: 0xf4f0e6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var wood = 0x7a5430;
            api.box(0.34, 1.6, 2.6, -w / 2 + 0.24, 1.5, -d / 2 + 1.6, 0x8a6238);
            api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.7);
            for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
              api.box(0.05, 0.3, 0.6, -w / 2 + 0.43, 1.0 + r * 0.42, -d / 2 + 0.9 + c * 0.75, SH(0x8a6238, 1.15));
              api.box(0.03, 0.05, 0.36, -w / 2 + 0.46, 1.07 + r * 0.42, -d / 2 + 0.9 + c * 0.75, 0xd8b46a);
            }
            api.box(2.4, 0.5, 0.9, 2.0, 0.25, -d / 2 + 0.9, 0x8a5a52);
            api.box(2.4, 0.55, 0.18, 2.0, 0.75, -d / 2 + 0.5, 0x7a4a4a);
            api.collide(2.0, -d / 2 + 0.9, 2.5, 1.1);
            api.box(0.9, 0.06, 0.7, -0.6, 0.5, 1.4, 0x8a6238);
            tableLegs(api, -0.6, 1.4, 0.9, 0.7, 0.46, 0x4a3220);
            api.collide(-0.6, 1.4, 1.1, 0.9);
            oldStairs(api, w, d, 'R');
            api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
            api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
            api.spot('sofa', 2.0, -d / 2 + 0.9, 1.9, '看看沙发', api.talk('门厅沙发靠着窗边，旁边小圆桌放着茶杯。'));
          }
        }
      }

    ]
  });
})();
