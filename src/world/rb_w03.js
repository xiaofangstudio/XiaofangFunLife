/* rb_w03.js —— R22 真实楼宇批次 W03：方岛西半片·老城/市中心西侧（x∈[-737,-23], z∈[-30,729]）
 * 由对应子代理独占编辑；契约见 docs/realbld_contract.md。本文件只写本批次楼栋的点名改造。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var RB = XF.bld; if (!RB) return;

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }
  function rr(rng, a, b) { return a + (b - a) * rng(); }
  function shade(hex, f) { return RB.shade(hex, f); }
  function rngFor(api) { return XF.util.rng(api.seed * 13 + 7); }

  // ================= 自定义窗内房间原型（逐栋主题） =================

  // #2549 河马先生生鲜 · 果蔬货架橱窗
  RB.room('w03_marketWin', function (W, rng) {
    W.cell(0xeef2e2, 0xc8c4b2, 0xfaf8f0, { noSkirt: true, lamp: 0xfff0cc });
    var hw = W.w / 2;
    for (var s = 0; s < 3; s++) {
      var sx = -hw + 0.7 + s * ((W.w - 1.4) / 2);
      W.box(1.1, 0.06, 0.6, sx, 0.5, W.d - 0.46, 0xb08a5a);
      W.box(1.1, 0.06, 0.6, sx, 1.08, W.d - 0.46, 0xb08a5a);
      W.box(0.06, 1.85, 0.6, sx - 0.52, 0.95, W.d - 0.46, 0x8a6a44);
      W.box(0.06, 1.85, 0.6, sx + 0.52, 0.95, W.d - 0.46, 0x8a6a44);
      for (var lv = 0; lv < 2; lv++) for (var k = 0; k < 4; k++) {
        if (rng() < 0.18) continue;
        var fruit = pick(rng, [0xd95a4a, 0xe8a83a, 0x6f9a4a, 0xc87a9a, 0xd8c04a]);
        W.box(0.2, 0.16, 0.24, sx - 0.36 + k * 0.24, 0.56 + lv * 0.58, W.d - 0.46, fruit);
      }
    }
    // 地面水果筐
    W.box(0.8, 0.34, 0.5, -hw + 0.5, 0.18, W.d - 1.35, 0x9a7a52);
    W.box(0.8, 0.34, 0.5, hw - 0.5, 0.18, W.d - 1.35, 0x9a7a52);
    for (var f = 0; f < 5; f++) {
      W.box(0.16, 0.14, 0.18, -hw + 0.28 + f * 0.12, 0.36, W.d - 1.35, pick(rng, [0xd95a4a, 0xe8a83a, 0x6f9a4a]));
      W.box(0.16, 0.14, 0.18, hw - 0.72 + f * 0.12, 0.36, W.d - 1.35, pick(rng, [0xc87a9a, 0xd8c04a, 0x6f9a4a]));
    }
  });

  // #2575 暖阳药店 · 药柜橱窗
  RB.room('w03_pharmWin', function (W, rng) {
    W.cell(0xeaf2f0, 0xbfc8c6, 0xf8fbfb, { noSkirt: true, lamp: 0xfff4e0 });
    var hw = W.w / 2;
    // 后墙百子药柜（小抽屉）
    W.box(W.w - 0.6, 1.7, 0.34, 0, 1.05, W.d - 0.3, 0x7a5a3a);
    for (var r = 0; r < 4; r++) for (var c = 0; c < 6; c++) {
      W.box(0.26, 0.3, 0.06, -hw + 0.7 + c * ((W.w - 1.4) / 5), 0.5 + r * 0.4, W.d - 0.16, shade(0x7a5a3a, 1.14));
      W.box(0.14, 0.05, 0.02, -hw + 0.7 + c * ((W.w - 1.4) / 5), 0.5 + r * 0.4, W.d - 0.12, 0xd8b46a);
    }
    // 玻璃药瓶陈列台
    W.box(1.6, 0.08, 0.5, 0, 0.72, W.d - 1.2, 0x8a6a44);
    for (var b = 0; b < 7; b++) {
      W.cyl(0.07, 0.18, -0.66 + b * 0.22, 0.72, W.d - 1.2, pick(rng, [0xd8ecf2, 0xf0e6c8, 0xe8f0d8, 0xf2d8d8]), 8);
      W.cyl(0.05, 0.04, -0.66 + b * 0.22, 0.85, W.d - 1.2, 0xd8b46a, 8);
    }
    // 柜上秤
    W.box(0.3, 0.16, 0.22, hw - 0.5, 0.86, W.d - 0.7, 0x9aa4a8);
  });

  // #2557 巷口美发厅 · 镜台橱窗
  RB.room('w03_salonWin', function (W, rng) {
    W.cell(0xf2e8ec, 0xc0b0a8, 0xfaf6f8, { noSkirt: true, lamp: 0xffecd8 });
    var hw = W.w / 2;
    // 镜子墙
    W.box(W.w - 0.5, 1.6, 0.05, 0, 1.5, W.d - 0.08, 0xbfd6e2);
    W.box(W.w - 0.66, 1.44, 0.02, 0, 1.5, W.d - 0.11, 0xe8f2f6);
    // 镜台 + 理发椅
    for (var t = 0; t < 2; t++) {
      var tx = -hw + 0.9 + t * 1.8;
      W.box(0.86, 0.07, 0.4, tx, 0.78, W.d - 0.5, 0x8a6a5a);
      W.cyl(0.1, 0.34, tx, 0.36, W.d - 0.5, 0x6a4a3a, 8);
      W.box(0.5, 0.08, 0.5, tx, 0.46, W.d - 0.5, pick(rng, [0xd86a8a, 0x8a6ab0, 0x6a8aa8, 0xb06a5a]));
      W.box(0.5, 0.5, 0.1, tx, 0.72, W.d - 0.68, shade(0x8a6a8a, 0.9));
      // 台面上发胶/剪刀
      W.cyl(0.05, 0.16, tx - 0.26, 0.86, W.d - 0.46, 0xe8e4dc, 8);
      W.box(0.18, 0.02, 0.05, tx + 0.24, 0.83, W.d - 0.46, 0x3a3a3a);
    }
    // 等候长椅
    W.box(1.4, 0.08, 0.4, 0, 0.42, W.d - 1.5, 0xa87a8a);
    W.box(1.4, 0.4, 0.07, 0, 0.7, W.d - 1.68, 0x9a6a7a);
  });

  // #6314 老茶馆 · 茶桌橱窗
  RB.room('w03_teaWin', function (W, rng) {
    W.cell(0xeadfc8, 0xc2a878, 0xf8f4e8, { noSkirt: true, lamp: 0xffe8c0 });
    var hw = W.w / 2;
    // 八仙桌 + 竹椅
    W.box(1.2, 0.08, 0.7, 0, 0.4, W.d * 0.52, 0x7a5a3a);
    W.box(1.0, 0.32, 0.5, 0, 0.2, W.d * 0.52, 0x6a4c30);
    var cc = pick(rng, [0xc25b4a, 0x5f84a8, 0xd9a23f, 0x6f9a6a]);
    W.cyl(0.15, 0.07, -0.58, 0.4, W.d * 0.52, cc, 10);
    W.cyl(0.15, 0.07, 0.58, 0.4, W.d * 0.52, cc, 10);
    W.cyl(0.08, 0.14, 0, 0.48, W.d * 0.52, 0x8a5a3a, 8);
    // 竹椅两把
    W.box(0.42, 0.06, 0.42, -0.8, 0.46, W.d * 0.78, 0xb89a6c);
    W.box(0.42, 0.5, 0.06, -0.8, 0.72, W.d * 0.6, 0xa88a5c);
    W.box(0.42, 0.06, 0.42, 0.8, 0.46, W.d * 0.78, 0xb89a6c);
    W.box(0.42, 0.5, 0.06, 0.8, 0.72, W.d * 0.6, 0xa88a5c);
    // 墙上字画
    W.box(0.44, 0.9, 0.03, 0, 2.0, W.d - 0.05, 0xe8dcc0);
    W.box(0.3, 0.76, 0.03, 0, 2.0, W.d - 0.065, pick(rng, [0x5f6f7a, 0x8a5a4a]));
  });

  // #6315 裁缝铺 · 布料橱窗
  RB.room('w03_tailorWin', function (W, rng) {
    W.cell(0xe6e0d2, 0xb89a70, 0xf8f6f2, { noSkirt: true, lamp: 0xfff0d8 });
    var hw = W.w / 2;
    // 布料卷架（后墙）
    for (var c = 0; c < 5; c++) {
      var cx = -hw + 0.6 + c * ((W.w - 1.2) / 4);
      W.cyl(0.13, 0.62, cx, 1.5, W.d - 0.2, pick(rng, [0xd86a5a, 0x4f7aa8, 0xd9b04a, 0x5f9a7a, 0x8a6ab0, 0xe4e0d6]), 10);
    }
    W.box(W.w - 0.6, 0.06, 0.3, 0, 1.16, W.d - 0.2, 0x8a6a44);
    // 裁案板
    W.box(1.6, 0.08, 0.7, 0, 0.86, W.d - 1.1, 0xa88a5e);
    W.box(0.1, 0.82, 0.64, -0.72, 0.43, W.d - 1.1, 0x6a5a44);
    W.box(0.1, 0.82, 0.64, 0.72, 0.43, W.d - 1.1, 0x6a5a44);
    // 布样堆叠
    for (var p = 0; p < 4; p++) W.box(0.5, 0.08, 0.4, -0.5 + p * 0.32, 0.94 + p * 0.07, W.d - 1.1, pick(rng, [0xd86a5a, 0x4f7aa8, 0xd9b04a, 0x5f9a7a]));
    // 线轴盒
    W.box(0.5, 0.14, 0.3, hw - 0.4, 0.2, W.d - 0.7, 0x7a6a58);
    for (var t = 0; t < 4; t++) W.cyl(0.05, 0.12, hw - 0.56 + t * 0.11, 0.2, W.d - 0.7, pick(rng, [0xc23a32, 0x2f5a8a, 0xd9b04a, 0x3a6a4a]), 8);
  });

  // #6313 修表匠作坊 · 工作台橱窗
  RB.room('w03_watchWin', function (W, rng) {
    W.cell(0xe2dcc8, 0x989ea0, 0xf6f4ec, { noSkirt: true, lamp: 0xffe8c8 });
    var hw = W.w / 2;
    // 工作台
    W.box(W.w - 1.0, 0.08, 0.6, 0, 0.82, W.d - 0.7, 0x8a7256);
    W.box(0.1, 0.78, 0.54, -hw + 0.5, 0.41, W.d - 0.7, 0x5a5a58);
    W.box(0.1, 0.78, 0.54, hw - 0.5, 0.41, W.d - 0.7, 0x5a5a58);
    // 挂墙老钟
    for (var k = 0; k < 3; k++) {
      W.cyl(0.18, 0.05, -0.7 + k * 0.7, 2.3, W.d - 0.05, 0xf4f0e4, 12);
      W.box(0.02, 0.12, 0.02, -0.7 + k * 0.7, 2.32, W.d - 0.08, 0x2a2a2a);
    }
    // 台灯 + 零件盒 + 放大镜
    W.cyl(0.12, 0.04, -0.6, 0.86, W.d - 0.7, 0x3a3a3a, 10);
    W.cyl(0.025, 0.5, -0.6, 1.1, W.d - 0.7, 0x555555, 6);
    W.box(0.26, 0.16, 0.2, -0.6, 1.38, W.d - 0.7, 0xfff0c0, { basic: true });
    W.box(0.5, 0.12, 0.3, 0.3, 0.92, W.d - 0.7, 0x9aa4a8);
    for (var j = 0; j < 5; j++) W.box(0.08, 0.06, 0.1, 0.12 + j * 0.1, 1.0, W.d - 0.7, pick(rng, [0xc8c2b4, 0xd8b46a, 0x8a9a9a]));
  });

  // #6316 酱园杂货铺 · 酱缸橱窗
  RB.room('w03_sauceWin', function (W, rng) {
    W.cell(0xe8dcc4, 0xa88a62, 0xf8f4e8, { noSkirt: true, lamp: 0xffe8c0 });
    var hw = W.w / 2;
    // 酱缸两排
    for (var r = 0; r < 2; r++) for (var k = 0; k < 3; k++) {
      var gx = -hw + 0.6 + k * ((W.w - 1.2) / 2), gz = W.d - 1.55 + r * 0.95;
      W.cyl(0.26, 0.3, gx, 0.26, gz, 0x8a6a4a, 12);
      W.cyl(0.24, 0.06, gx, 0.55, gz, 0xd8c8a8, 12);
      W.box(0.3, 0.1, 0.05, gx, 0.34, gz + 0.28, 0x5c4a36);
    }
    // 木架坛子
    W.box(1.3, 0.06, 0.4, 0, 1.05, W.d - 0.3, 0x7a5a3a);
    W.box(1.3, 0.06, 0.4, 0, 1.6, W.d - 0.3, 0x7a5a3a);
    for (var t = 0; t < 4; t++) W.cyl(0.14, 0.3, -0.48 + t * 0.32, 1.22, W.d - 0.3, pick(rng, [0xb0694a, 0x9a7a52, 0xc8a878]), 10);
    for (var t2 = 0; t2 < 3; t2++) W.cyl(0.13, 0.26, -0.32 + t2 * 0.32, 1.77, W.d - 0.3, pick(rng, [0x8a6a4a, 0xa88a5c]), 10);
    // 竹筐
    W.box(0.6, 0.3, 0.45, -hw + 0.5, 0.17, W.d - 0.7, 0xb89a6c);
  });

  // #2574 晨光文具书店 · 书架橱窗
  RB.room('w03_stationWin', function (W, rng) {
    W.cell(0xeef0e6, 0xb08a5e, 0xf8f8f4, { noSkirt: true, lamp: 0xfff4e0 });
    var hw = W.w / 2;
    // 后墙书架两层
    for (var lv = 0; lv < 2; lv++) {
      W.box(W.w - 0.6, 0.06, 0.34, 0, 0.7 + lv * 0.75, W.d - 0.25, 0x7a6a58);
      for (var k = 0; k < 7; k++) {
        var bw = 0.14 + rng() * 0.08;
        W.box(bw, 0.5, 0.24, -hw + 0.55 + k * ((W.w - 1.1) / 6), 0.73 + lv * 0.75, W.d - 0.25, pick(rng, [0xd86a5a, 0x4f7aa8, 0xd9b04a, 0x5f9a7a, 0x8a6ab0, 0xe4e0d6, 0x2f3f52]));
      }
    }
    // 文具陈列台
    W.box(1.7, 0.08, 0.55, 0, 0.5, W.d - 1.2, 0x9a7a52);
    for (var p = 0; p < 6; p++) {
      if (p % 2) W.cyl(0.04, 0.18, -0.66 + p * 0.26, 0.5, W.d - 1.2, pick(rng, [0xc23a32, 0x2f5a8a, 0xd9b04a]), 8);
      else W.box(0.16, 0.12, 0.2, -0.66 + p * 0.26, 0.5, W.d - 1.2, pick(rng, [0xe8e4dc, 0x6a8aa8]));
    }
    // 促销小牌
    W.box(0.5, 0.3, 0.03, hw - 0.5, 0.72, W.d - 0.6, 0xd9a23a);
  });

  // #2547 惠民粮油店 · 米面橱窗
  RB.room('w03_grainWin', function (W, rng) {
    W.cell(0xeef0e2, 0xa88a5e, 0xf8f6ee, { noSkirt: true, lamp: 0xfff0cc });
    var hw = W.w / 2;
    for (var s = 0; s < 2; s++) {
      var sx = -hw + 0.7 + s * ((W.w - 1.4) / 2);
      W.box(1.1, 0.06, 0.6, sx, 0.5, W.d - 0.46, 0x8a6a44);
      W.box(1.1, 0.06, 0.6, sx, 1.08, W.d - 0.46, 0x8a6a44);
      for (var lv = 0; lv < 2; lv++) for (var k = 0; k < 3; k++) {
        if (rng() < 0.16) continue;
        W.box(0.3, 0.34, 0.34, sx - 0.34 + k * 0.34, 0.5 + lv * 0.58, W.d - 0.46, pick(rng, [0xd8c898, 0xc8b078, 0xe8dcc0, 0xb8a068]));
      }
    }
    for (var b = 0; b < 3; b++) W.cyl(0.16, 0.3, -hw + 0.5 + b * 0.3, 0.16, W.d - 1.3, pick(rng, [0x6a7a8a, 0x7a8a6a, 0x8a7a5a]), 10);
  });

  // #2587 家乐便利铺 · 货架橱窗
  RB.room('w03_martWin', function (W, rng) {
    W.cell(0xeef2f0, 0xc0b8a4, 0xf8faf8, { noSkirt: true, lamp: 0xfff4e0 });
    var hw = W.w / 2;
    for (var s = 0; s < 2; s++) {
      var sx = -hw + 0.7 + s * ((W.w - 1.4) / 2);
      for (var lv = 0; lv < 3; lv++) W.box(1.1, 0.06, 0.56, sx, 0.5 + lv * 0.55, W.d - 0.44, 0x9aa2a6);
      for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 4; k++) {
        if (rng() < 0.18) continue;
        W.box(0.2, 0.22, 0.22, sx - 0.38 + k * 0.26, 0.56 + lv2 * 0.55, W.d - 0.44, pick(rng, [0xd05a4a, 0x3f8ac0, 0xd9a83a, 0x5aa86a, 0x9a6ab8, 0xf0e4c8]));
      }
    }
    W.box(1.4, 1.3, 0.5, 0, 0.65, W.d - 1.3, 0x8fb4bc);
    W.box(1.24, 1.12, 0.05, 0, 0.65, W.d - 1.05, 0xd8ecf2);
  });

  // #2556 一口香小吃 · 灶台橱窗
  RB.room('w03_snackWin', function (W, rng) {
    W.cell(0xf2e8dc, 0xb89a78, 0xf8f4ec, { noSkirt: true, lamp: 0xffe8c0 });
    var hw = W.w / 2;
    W.box(1.9, 0.86, 0.7, 0, 0.43, W.d - 0.5, 0xc8c2b4);
    W.box(1.96, 0.06, 0.76, 0, 0.9, W.d - 0.5, 0xd8d2c4);
    for (var p = 0; p < 3; p++) {
      W.cyl(0.22, 0.28, -0.62 + p * 0.62, 0.96, W.d - 0.5, 0x9aa0a4, 10);
      W.cyl(0.2, 0.04, -0.62 + p * 0.62, 1.26, W.d - 0.5, 0xd8c8a8, 10);
    }
    for (var b = 0; b < 3; b++) W.cyl(0.22, 0.12, hw - 0.4, 0.95 + b * 0.13, W.d - 0.5, 0xd8b884, 12);
    W.box(0.72, 0.06, 0.5, -hw + 0.6, 0.4, W.d - 1.5, 0xb07a4a);
    W.cyl(0.13, 0.42, -hw + 0.32, 0, W.d - 1.5, 0xd06a4a, 8);
    W.cyl(0.13, 0.42, -hw + 0.88, 0, W.d - 1.5, 0xd06a4a, 8);
  });

  // #6317 老竹器铺 · 竹器橱窗
  RB.room('w03_bambooWin', function (W, rng) {
    W.cell(0xece8d8, 0x9a8a62, 0xf8f4ea, { noSkirt: true, lamp: 0xfff0cc });
    var hw = W.w / 2;
    for (var s = 0; s < 2; s++) {
      var sx = -hw + 0.7 + s * ((W.w - 1.4) / 2);
      W.box(0.8, 0.32, 0.6, sx, 0.16, W.d - 0.5, 0xb89a6c);
      W.box(0.72, 0.26, 0.52, sx, 0.46, W.d - 0.5, 0xc8a878);
    }
    for (var k = 0; k < 5; k++) W.cyl(0.05, 0.9, -hw + 0.4 + k * 0.28, 1.35, W.d - 0.2, pick(rng, [0xc8a868, 0xb89858, 0xd8b878]), 8);
    W.box(0.6, 0.06, 0.5, hw - 0.5, 0.44, W.d - 1.4, 0xb89a6c);
    W.box(0.6, 0.46, 0.06, hw - 0.5, 0.7, W.d - 1.6, 0xa88a5c);
  });

  // #6312 老面馆 · 面桌橱窗
  RB.room('w03_noodleWin', function (W, rng) {
    W.cell(0xe8e0d0, 0xa88a64, 0xf8f4ea, { noSkirt: true, lamp: 0xffe8c0 });
    var hw = W.w / 2;
    for (var t = 0; t < 2; t++) {
      var tx = t ? 0.8 : -0.8;
      W.box(0.9, 0.06, 0.55, tx, 0.42, W.d * 0.55, 0x8a6a44);
      W.box(0.72, 0.3, 0.44, tx, 0.21, W.d * 0.55, 0x6a4c30);
      W.cyl(0.1, 0.1, tx - 0.22, 0.45, W.d * 0.55, 0xf4f0e6, 8);
      W.cyl(0.1, 0.1, tx + 0.22, 0.45, W.d * 0.55, 0xf4f0e6, 8);
      W.box(0.5, 0.06, 0.34, tx, 0.46, W.d * 0.86, 0xb89a6c);
    }
    W.box(1.3, 0.9, 0.5, 0, 0.45, W.d - 0.3, 0xc8b8a8);
    for (var w = 0; w < 4; w++) W.cyl(0.1, 0.2, -0.45 + w * 0.3, 0.55, W.d - 0.3, pick(rng, [0xf4f0e6, 0xd8c8a8]), 8);
  });

  // #6382 老布庄 · 布匹橱窗
  RB.room('w03_clothWin', function (W, rng) {
    W.cell(0xeae6da, 0xb8a078, 0xf8f6f0, { noSkirt: true, lamp: 0xfff0d8 });
    var hw = W.w / 2;
    for (var c = 0; c < 5; c++) {
      var cx = -hw + 0.6 + c * ((W.w - 1.2) / 4);
      W.cyl(0.12, 0.58, cx, 1.5, W.d - 0.2, pick(rng, [0xc85a52, 0x4f7aa8, 0xd9b04a, 0x5f9a7a, 0x8a6ab0, 0xe4e0d6]), 10);
    }
    W.box(W.w - 0.6, 0.06, 0.3, 0, 1.14, W.d - 0.2, 0x8a6a44);
    W.box(1.5, 0.08, 0.6, 0, 0.84, W.d - 1.1, 0xa88a5e);
    for (var p = 0; p < 3; p++) W.box(0.46, 0.08, 0.36, -0.45 + p * 0.45, 0.92 + p * 0.07, W.d - 1.1, pick(rng, [0xc85a52, 0x4f7aa8, 0xd9b04a, 0x5f9a7a]));
  });

  // #6383 老酒坊 · 酒坛橱窗
  RB.room('w03_wineWin', function (W, rng) {
    W.cell(0xe6d8c4, 0x8a6a4a, 0xf8f2e8, { noSkirt: true, lamp: 0xffe8c0 });
    var hw = W.w / 2;
    for (var r = 0; r < 2; r++) for (var k = 0; k < 3; k++) {
      var gx = -hw + 0.6 + k * ((W.w - 1.2) / 2), gz = W.d - 1.55 + r * 0.95;
      W.cyl(0.24, 0.3, gx, 0.26, gz, 0x9a6a4a, 12);
      W.cyl(0.22, 0.06, gx, 0.55, gz, 0xd8c8a8, 12);
    }
    W.box(1.3, 0.06, 0.4, 0, 1.05, W.d - 0.3, 0x7a5a3a);
    W.box(1.3, 0.06, 0.4, 0, 1.6, W.d - 0.3, 0x7a5a3a);
    for (var t = 0; t < 4; t++) W.cyl(0.13, 0.28, -0.48 + t * 0.32, 1.22, W.d - 0.3, pick(rng, [0x8a5a3a, 0xa87a52, 0xc8a878]), 10);
  });

  // #6376 老剃头铺 · 镜台橱窗
  RB.room('w03_barberWin', function (W, rng) {
    W.cell(0xece4ea, 0xb8b0ac, 0xf8f4f8, { noSkirt: true, lamp: 0xffecd8 });
    var hw = W.w / 2;
    W.box(W.w - 0.5, 1.6, 0.05, 0, 1.5, W.d - 0.08, 0xbfd6e2);
    W.box(W.w - 0.66, 1.44, 0.02, 0, 1.5, W.d - 0.11, 0xe8f2f6);
    for (var t = 0; t < 2; t++) {
      var tx = -hw + 0.9 + t * 1.8;
      W.box(0.86, 0.07, 0.4, tx, 0.78, W.d - 0.5, 0x8a6a5a);
      W.cyl(0.1, 0.34, tx, 0.36, W.d - 0.5, 0x6a4a3a, 8);
      W.box(0.5, 0.08, 0.5, tx, 0.46, W.d - 0.5, pick(rng, [0x5f6a74, 0x8a6a5a, 0x6a7a8a]));
      W.box(0.5, 0.5, 0.1, tx, 0.72, W.d - 0.68, 0x7a5a4a);
    }
    W.cyl(0.14, 1.5, -hw + 0.25, 0.75, W.d - 0.4, 0x2f5a8a, 12);
  });

  // #2573 鲜果水果店 · 果筐橱窗
  RB.room('w03_fruitWin', function (W, rng) {
    W.cell(0xeef2e4, 0xb08a5e, 0xf8f6ee, { noSkirt: true, lamp: 0xfff0cc });
    var hw = W.w / 2;
    for (var f = 0; f < 3; f++) {
      var fx = -hw + 0.6 + f * ((W.w - 1.2) / 2);
      W.box(0.86, 0.34, 0.56, fx, 0.17, W.d - 0.6, 0x9a7a52);
      for (var k = 0; k < 5; k++) W.box(0.16, 0.14, 0.18, fx - 0.3 + k * 0.15, 0.38, W.d - 0.6, pick(rng, [0xd95a4a, 0xe8a83a, 0x6f9a4a, 0xc87a9a, 0xd8c04a]));
    }
    W.box(1.2, 0.06, 0.5, 0, 1.05, W.d - 0.3, 0xb08a5a);
    for (var f2 = 0; f2 < 6; f2++) W.box(0.2, 0.18, 0.22, -0.5 + f2 * 0.2, 1.12, W.d - 0.3, pick(rng, [0xd95a4a, 0xe8a83a, 0x6f9a4a]));
  });

  // #6379 老补鞋铺 · 修鞋橱窗
  RB.room('w03_shoeWin', function (W, rng) {
    W.cell(0xe8e2d2, 0x8a7a5e, 0xf8f4ec, { noSkirt: true, lamp: 0xffe8c8 });
    var hw = W.w / 2;
    W.box(1.6, 0.08, 0.6, 0, 0.76, W.d - 0.7, 0x8a7256);
    W.box(0.1, 0.72, 0.54, -hw + 0.5, 0.36, W.d - 0.7, 0x5a5a58);
    W.box(0.1, 0.72, 0.54, hw - 0.5, 0.36, W.d - 0.7, 0x5a5a58);
    W.box(0.46, 0.06, 0.46, -0.3, 0.42, W.d - 0.7, 0x6a6a6a);
    for (var t = 0; t < 5; t++) W.cyl(0.05, 0.12, 0.25 + t * 0.1, 0.2, W.d - 0.5, pick(rng, [0xc23a32, 0x2f5a8a, 0xd9b04a, 0x3a6a4a]), 8);
    W.box(1.2, 0.8, 0.3, 0, 1.5, W.d - 0.2, 0x7a6a52);
    for (var k2 = 0; k2 < 3; k2++) W.box(0.3, 0.18, 0.16, -0.4 + k2 * 0.4, 1.5, W.d - 0.08, pick(rng, [0x4a4a4a, 0x6a5a44, 0x8a6a44]));
  });

  // #6318 老粮店 · 米袋橱窗
  RB.room('w03_riceWin', function (W, rng) {
    W.cell(0xeef0e6, 0xc8a878, 0xf8f6ee, { noSkirt: true, lamp: 0xfff0d8 });
    var hw = W.w / 2;
    for (var s = 0; s < 2; s++) {
      var sx = -hw + 0.7 + s * ((W.w - 1.4) / 2);
      for (var lv = 0; lv < 2; lv++) for (var k = 0; k < 3; k++) {
        if (rng() < 0.15) continue;
        W.box(0.32, 0.36, 0.34, sx - 0.34 + k * 0.34, 0.5 + lv * 0.6, W.d - 0.46, pick(rng, [0xe8dcc0, 0xd8c898, 0xf0ead6]));
      }
    }
    W.box(0.7, 0.3, 0.5, hw - 0.5, 0.15, W.d - 1.3, 0x9a7a52);
    W.box(0.3, 0.22, 0.3, hw - 0.5, 0.4, W.d - 1.3, 0xd8b46a);
  });

  // #6311 老豆腐坊 · 木盘橱窗
  RB.room('w03_tofuWin', function (W, rng) {
    W.cell(0xe8ecd8, 0xa89a72, 0xf8f6ec, { noSkirt: true, lamp: 0xfff0d8 });
    var hw = W.w / 2;
    for (var s = 0; s < 2; s++) {
      var sx = -hw + 0.7 + s * ((W.w - 1.4) / 2);
      W.box(1.0, 0.08, 0.6, sx, 0.5, W.d - 0.46, 0x8a6a44);
      for (var k = 0; k < 4; k++) W.box(0.2, 0.16, 0.24, sx - 0.34 + k * 0.22, 0.62, W.d - 0.46, pick(rng, [0xf4f0e4, 0xe8e0cc, 0xf0ead8]));
    }
    W.cyl(0.2, 0.3, -hw + 0.5, 0.15, W.d - 1.3, 0x9a7a52, 12);
    W.cyl(0.16, 0.24, hw - 0.5, 0.12, W.d - 1.3, 0x8a6a4a, 12);
  });

  // ================= 专属室内 build（逐栋独立，禁止复制粘贴） =================

  // #2549 河马先生生鲜 · 超市门厅
  function buildMarket(spec, api) {
    var w = 12, d = 10, h = 3.6;
    api.room(w, d, h, { floor: 0xc8c4b2, wall: 0xeef2e2, ceil: 0xfaf8f0 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 左排生鲜货架（三层）
    for (var s = 0; s < 2; s++) {
      var sx = -w / 2 + 1.3, sz = -d / 2 + 2.0 + s * 2.6;
      for (var lv = 0; lv < 3; lv++) api.box(2.0, 0.06, 0.8, sx, 0.55 + lv * 0.7, sz, 0xb08a5a);
      api.box(0.08, 1.95, 0.8, sx - 0.96, 0.95, sz, 0x8a6a44); api.box(0.08, 1.95, 0.8, sx + 0.96, 0.95, sz, 0x8a6a44);
      for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 4; k++) {
        if (R() < 0.2) continue;
        api.box(0.3, 0.2, 0.26, sx - 0.66 + k * 0.44, 0.6 + lv2 * 0.7, sz, pick(R, [0xd95a4a, 0xe8a83a, 0x6f9a4a, 0xc87a9a, 0xd8c04a]));
      }
      api.collide(sx, sz, 2.1, 0.9);
    }

    // 右排冷藏柜（立式玻璃柜）
    for (var c = 0; c < 2; c++) {
      var cx = w / 2 - 1.3, cz = -d / 2 + 2.2 + c * 2.6;
      api.box(1.7, 2.2, 0.8, cx, 1.1, cz, 0x8fb4bc);
      api.box(1.46, 1.96, 0.06, cx, 1.1, cz - 0.42, 0xd8ecf2);
      for (var lv3 = 0; lv3 < 3; lv3++) api.box(1.4, 0.05, 0.3, cx, 0.55 + lv3 * 0.6, cz - 0.36, 0xb8d2d8);
      for (var pk = 0; pk < 6; pk++) api.box(0.16, 0.22, 0.18, cx - 0.55 + pk * 0.22, 0.6 + (pk % 3) * 0.6, cz - 0.36, pick(R, [0xf0e6c8, 0xe8f0d8, 0xf2d8d8, 0xd8ecf2]));
      api.collide(cx, cz, 1.8, 0.9);
    }

    // 后墙收银台 + 背景招牌
    api.box(3.0, 1.0, 0.8, -1.6, 0.5, -d / 2 + 1.2, 0x5f8a5a);
    api.box(3.1, 0.08, 0.9, -1.6, 1.04, -d / 2 + 1.2, 0xe8f0dc);
    api.collide(-1.6, -d / 2 + 1.2, 3.1, 0.95);
    api.box(0.56, 0.36, 0.06, -2.3, 1.28, -d / 2 + 1.2, 0x2a3036);
    api.box(0.46, 0.28, 0.02, -2.3, 1.28, -d / 2 + 1.16, 0x6fc09a);
    api.text('河马先生生鲜', 2.6, 0.5, -1.6, 2.5, -d / 2 + 0.08, 0, { fg: '#f4f0e0' });
    api.spot('desk', -1.6, -d / 2 + 2.1, 2.1, '收银台', api.talk('收银台提醒：今日蔬菜 8 折，鸡蛋限购两板。'));

    // 入口促销堆头（果蔬筐两摞）
    for (var p = 0; p < 2; p++) {
      var px = 0.9 + p * 1.6, pz = d / 2 - 1.6;
      api.box(1.2, 0.36, 0.7, px, 0.18, pz, 0x9a7a52);
      for (var f = 0; f < 6; f++) api.box(0.18, 0.16, 0.2, px - 0.42 + f * 0.17, 0.4, pz, pick(R, [0xd95a4a, 0xe8a83a, 0x6f9a4a, 0xc87a9a]));
      api.collide(px, pz, 1.3, 0.8);
    }

    // 购物篮架 + 地贴导向
    api.cyl(0.16, 0.12, 0.40, 1.2, 0.2, -d / 2 + 0.6, 0x4f7a6a, 10);
    for (var b = 0; b < 3; b++) api.box(0.42, 0.2, 0.3, 1.2, 0.4 + b * 0.22, -d / 2 + 0.6, pick(R, [0xd86a5a, 0x6a8aa8, 0xd9b04a]));
    api.box(2.4, 0.015, 0.14, 0, 0.03, 1.2, 0xd9b23a);
    // 考据：00 设定清单 A1 · 招牌为「河马先生」（非海马先生）；小方趣生活1 第25章 · 生鲜超市烤鸡柜/烘焙柜/牛奶堆头/价签吊牌
    // 烤鸡保温柜（右后靠墙，暖柜玻璃门 + 烤鸡陈列）
    api.box(1.3, 1.9, 0.7, 3.6, 0.95, -d / 2 + 0.9, 0xd8b46a);
    api.box(1.1, 1.6, 0.06, 3.6, 0.95, -d / 2 + 1.26, 0xf2e6c8, { basic: true });
    api.box(1.0, 0.05, 0.3, 3.6, 0.6, -d / 2 + 1.3, 0xc8a860);
    api.box(1.0, 0.05, 0.3, 3.6, 1.2, -d / 2 + 1.3, 0xc8a860);
    for (var rc = 0; rc < 2; rc++) api.sph(0.14, 3.35 + rc * 0.5, 0.68, -d / 2 + 1.3, 0xd88a3a, { sy: 0.85 });
    for (var rc2 = 0; rc2 < 2; rc2++) api.sph(0.13, 3.35 + rc2 * 0.5, 1.28, -d / 2 + 1.3, 0xc87a30, { sy: 0.85 });
    // 烘焙/麻薯柜（左后靠墙）
    api.box(1.2, 1.7, 0.6, -4.4, 0.85, -d / 2 + 0.9, 0xb88a5a);
    api.box(1.0, 1.4, 0.06, -4.4, 0.85, -d / 2 + 1.21, 0xe8dcc0, { basic: true });
    for (var mk = 0; mk < 3; mk++) api.sph(0.09, -4.7 + mk * 0.3, 0.9, -d / 2 + 1.25, 0xe8d8c8);
    // 整箱牛奶堆头（入口左前，码两层）
    for (var ml = 0; ml < 2; ml++) for (var mc = 0; mc < 2 - ml; mc++) {
      api.box(0.3, 0.25, 0.2, -3.0 + mc * 0.34 + ml * 0.17, 0.13 + ml * 0.26, d / 2 - 1.6, 0xf0f2f4);
      api.box(0.3, 0.08, 0.02, -3.0 + mc * 0.34 + ml * 0.17, 0.16 + ml * 0.26, d / 2 - 1.5, 0x4a8ab0);
    }
    // 价签吊牌（堆头与货架上方小吊牌）
    for (var tg = 0; tg < 4; tg++) {
      var tgx = tg < 2 ? 0.9 + tg * 1.6 : -3.0 + (tg - 2) * 0.34;
      api.box(0.2, 0.12, 0.02, tgx, 1.15, tg < 2 ? d / 2 - 1.6 : d / 2 - 1.5, 0xf4f0e0);
    }
    for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.36, -3.4 + l * 3.4, h - 0.05, 0, 0xfff8ea, { basic: true }); api.light(-3.4 + l * 3.4, h - 0.8, 0.5, 0xfff4e2, 0.6, 14); }
  }

  // #2550 老式家属院 · 单元门厅（木楼梯/煤炉/自行车/茶桌）
  function buildOldUnit(spec, api) {
    var w = 9, d = 7.2, h = 3.4;
    api.room(w, d, h, { floor: 0xa88a64, wall: 0xe6dcc6, ceil: 0xf8f6f0, skirt: 0x7a5a3a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);
    var mc = pick(R, [0x8a6238, 0x7a5430, 0x966c3e]);

    // 左墙木信箱（格子小柜）
    api.box(0.34, 1.3, 2.1, -w / 2 + 0.24, 1.4, -d / 2 + 1.6, mc);
    api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.2);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
      api.box(0.05, 0.3, 0.5, -w / 2 + 0.43, 1.0 + r * 0.38, -d / 2 + 0.9 + c * 0.6, shade(mc, 1.15));
      api.box(0.03, 0.05, 0.3, -w / 2 + 0.46, 1.07 + r * 0.38, -d / 2 + 0.9 + c * 0.6, 0xd8b46a);
    }
    api.text('信 报 箱', 1.0, 0.22, -w / 2 + 0.44, 2.25, -d / 2 + 1.6, Math.PI / 2, { fg: '#3a3a3a', bg: '#e8e2d0' });
    api.spot('mail', -w / 2 + 1.0, -d / 2 + 1.6, 1.9, '看看木信箱', api.talk('信箱里塞着一张物业通知：本周六停水检修。'));

    // 右后木楼梯（六步上楼）
    for (var st = 0; st < 6; st++) api.box(1.1, 0.2, 0.34, w / 2 - 0.78, 0.16 + st * 0.19, -d / 2 + 0.32 + st * 0.32, shade(mc, 1.06));
    api.box(0.07, 1.15, 0.07, w / 2 - 0.26, 0.58, -d / 2 + 0.34, 0x6a4a2a);
    api.collide(w / 2 - 0.72, -d / 2 + 1.3, 1.2, 2.0);

    // 靠墙自行车
    var bx = -w / 2 + 1.5, bz = d / 2 - 1.4;
    api.cyl(0.32, 0.32, 0.05, bx - 0.52, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
    api.cyl(0.32, 0.32, 0.05, bx + 0.52, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
    api.box(0.9, 0.05, 0.05, bx, 0.62, bz, pick(R, [0xc23a32, 0x2f5a8a, 0x3a6a4a]));
    api.box(0.05, 0.5, 0.05, bx - 0.42, 0.55, bz, 0xc23a32);
    api.box(0.05, 0.5, 0.05, bx + 0.46, 0.62, bz, 0xc23a32);
    api.box(0.06, 0.05, 0.46, bx + 0.46, 0.9, bz, 0x2a2a2a);
    api.collide(bx, bz, 1.3, 0.5);

    // 煤炉 + 水壶 + 煤球堆
    api.cyl(0.22, 0.24, 0.55, w / 2 - 1.6, 0.28, d / 2 - 1.3, 0x4a4a4a, { seg: 12 });
    api.cyl(0.16, 0.18, 0.26, w / 2 - 1.6, 0.68, d / 2 - 1.3, 0xc8a83a, { seg: 12 });
    api.box(0.04, 0.04, 0.24, w / 2 - 1.42, 0.74, d / 2 - 1.3, 0x6a6a6a);
    api.collide(w / 2 - 1.6, d / 2 - 1.3, 0.5, 0.5);
    for (var coal = 0; coal < 4; coal++) api.cyl(0.1, 0.1, 0.12, w / 2 - 2.1 + coal * 0.22, 0.08, d / 2 - 0.5, 0x3a3a3a, { seg: 8 });

    // 前厅八仙桌 + 竹椅（歇脚）
    api.box(1.2, 0.08, 0.7, 0.4, 0.42, 0.4, 0x7a5a3a);
    api.box(1.0, 0.3, 0.5, 0.4, 0.21, 0.4, 0x6a4c30);
    for (var ch = 0; ch < 2; ch++) {
      var cx = 0.4 + (ch ? 0.85 : -0.85), cz = 0.4;
      api.box(0.42, 0.06, 0.42, cx, 0.46, cz, 0xb89a6c);
      api.box(0.42, 0.5, 0.06, cx, 0.72, cz + (ch ? 0.18 : -0.18), 0xa88a5c);
    }
    api.collide(0.4, 0.4, 1.4, 0.8);

    // 老吊灯 + 墙上奖状/公告
    api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true });
    api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
    api.box(0.07, 0.8, 1.2, w / 2 - 0.05, 1.6, -d / 2 + 1.6, 0x6a8a9a);
    api.box(0.03, 0.64, 1.04, w / 2 - 0.1, 1.6, -d / 2 + 1.6, 0xf4f0e0);
    api.spot('board', w / 2 - 0.9, -d / 2 + 1.6, 1.9, '看公告栏', api.talk('公告栏：社区周末在方岛书城有旧书交换活动。'));
  }

  // #2575 暖阳药店 · 药铺门厅
  function buildPharmacy(spec, api) {
    var w = 10, d = 8, h = 3.4;
    api.room(w, d, h, { floor: 0xbfc8c6, wall: 0xeaf2f0, ceil: 0xf8fbfb, skirt: 0x8aa4ac });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 后墙百子药柜（中药抽屉）
    api.box(4.6, 1.9, 0.36, -1.4, 1.15, -d / 2 + 0.3, 0x7a5a3a);
    for (var r = 0; r < 4; r++) for (var c = 0; c < 7; c++) {
      api.box(0.52, 0.34, 0.06, -3.3 + c * 0.64, 0.55 + r * 0.42, -d / 2 + 0.48, shade(0x7a5a3a, 1.14));
      api.box(0.2, 0.06, 0.02, -3.3 + c * 0.64, 0.55 + r * 0.42, -d / 2 + 0.52, 0xd8b46a);
    }
    api.text('百 子 柜', 1.4, 0.3, -1.4, 2.4, -d / 2 + 0.1, 0, { fg: '#f4f0e0', bg: null });

    // 左墙玻璃成药柜（两层 + 药瓶）
    api.box(2.4, 2.0, 0.5, -w / 2 + 1.3, 1.0, -d / 2 + 1.6, 0x8fb4bc);
    api.box(2.16, 1.76, 0.05, -w / 2 + 1.3, 1.0, -d / 2 + 1.35, 0xd8ecf2);
    for (var lv = 0; lv < 3; lv++) api.box(2.1, 0.05, 0.3, -w / 2 + 1.3, 0.55 + lv * 0.6, -d / 2 + 1.4, 0xb8d2d8);
    for (var pk = 0; pk < 8; pk++) api.box(0.18, 0.24, 0.2, -w / 2 + 0.55 + pk * 0.22, 0.6 + (pk % 3) * 0.6, -d / 2 + 1.4, pick(R, [0xf0e6c8, 0xe8f0d8, 0xf2d8d8, 0xd8ecf2]));
    api.collide(-w / 2 + 1.3, -d / 2 + 1.6, 2.5, 0.7);

    // 柜台（中后）+ 药秤/算盘
    api.box(3.2, 1.0, 0.8, 1.6, 0.5, -d / 2 + 1.4, 0x9aa4a8);
    api.box(3.3, 0.08, 0.9, 1.6, 1.04, -d / 2 + 1.4, 0xe8e4dc);
    api.collide(1.6, -d / 2 + 1.4, 3.3, 0.95);
    api.box(0.34, 0.16, 0.24, 1.0, 1.14, -d / 2 + 1.4, 0xc8a83a);
    api.cyl(0.06, 0.1, 0.12, 1.0, 1.28, -d / 2 + 1.4, 0xd8b46a, 8);
    api.box(0.5, 0.12, 0.3, 2.2, 1.1, -d / 2 + 1.4, 0x8a6a44);
    api.spot('desk', 1.6, -d / 2 + 2.4, 2.1, '柜台', api.talk('药铺老师傅提醒：煎药要先用冷水浸泡半小时。'));

    // 右侧药罐陈列架 + 处方笺墙
    for (var t = 0; t < 3; t++) {
      api.cyl(0.16, 0.22, 0.40, w / 2 - 0.7, 0.2 + t * 0.7, -d / 2 + 1.2, pick(R, [0xb0694a, 0x9a7a52, 0xc8a878]), 10);
    }
    api.box(0.07, 0.9, 1.3, w / 2 - 0.05, 1.6, 0.4, 0x6a8a9a);
    api.box(0.03, 0.74, 1.14, w / 2 - 0.1, 1.6, 0.4, 0xf4f0e0);
    for (var pp = 0; pp < 4; pp++) api.box(0.02, 0.26, 0.24, w / 2 - 0.12, 1.7 - (pp % 2) * 0.3, 0.1 + pp * 0.28, pick(R, [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2]));

    // 等候小凳 + 饮水机 + 吊灯
    api.box(1.0, 0.08, 0.4, -2.6, 0.42, d / 2 - 1.0, 0x8a6a5a);
    api.box(0.5, 1.15, 0.46, w / 2 - 0.5, 0.58, d / 2 - 0.8, 0xe8eaec);
    api.cyl(0.2, 0.2, 0.46, w / 2 - 0.5, 1.38, d / 2 - 0.8, 0x8fd0e8, { seg: 12 });
    api.collide(w / 2 - 0.5, d / 2 - 0.8, 0.6, 0.6);
    api.text('暖阳药店 · 望闻问切', 2.8, 0.44, 0, 2.85, -d / 2 + 0.06, 0, { fg: '#2f6a8a', bg: '#eef6f8' });
    for (var l = 0; l < 2; l++) { api.box(2.6, 0.06, 0.36, -2.5 + l * 5, h - 0.05, 0, 0xfffaf0, { basic: true }); api.light(-2.5 + l * 5, h - 0.8, 0.5, 0xfff6e8, 0.7, 16); }
  }

  // #2557 巷口美发厅 · 狭长镜台厅
  function buildSalon(spec, api) {
    var w = 6.4, d = 11, h = 3.3;
    api.room(w, d, h, { floor: 0xc0b0a8, wall: 0xf2e8ec, ceil: 0xfaf6f8, skirt: 0xa88a8a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 两侧镜台 + 理发椅（沿纵深排三对）
    for (var t = 0; t < 3; t++) {
      var tz = -d / 2 + 2.0 + t * 3.0;
      // 左镜台
      api.box(1.6, 1.5, 0.05, -w / 2 + 0.8, 1.5, tz - 0.35, 0xbfd6e2);
      api.box(1.44, 1.34, 0.02, -w / 2 + 0.8, 1.5, tz - 0.38, 0xe8f2f6);
      api.box(1.5, 0.07, 0.4, -w / 2 + 0.8, 0.78, tz, 0x8a6a5a);
      api.cyl(0.1, 0.1, 0.34, -w / 2 + 0.8, 0.36, tz, 0x6a4a3a, 8);
      api.box(0.5, 0.08, 0.5, -w / 2 + 0.8, 0.46, tz, pick(R, [0xd86a8a, 0x8a6ab0, 0x6a8aa8, 0xb06a5a]));
      api.box(0.5, 0.5, 0.1, -w / 2 + 0.8, 0.72, tz - 0.18, 0x9a6a7a);
      api.cyl(0.05, 0.16, 0.12, -w / 2 + 0.4, 0.86, tz + 0.05, 0xe8e4dc, 8);
      api.collide(-w / 2 + 0.8, tz, 1.6, 0.6);
      // 右镜台
      api.box(1.6, 1.5, 0.05, w / 2 - 0.8, 1.5, tz - 0.35, 0xbfd6e2);
      api.box(1.44, 1.34, 0.02, w / 2 - 0.8, 1.5, tz - 0.38, 0xe8f2f6);
      api.box(1.5, 0.07, 0.4, w / 2 - 0.8, 0.78, tz, 0x8a6a5a);
      api.cyl(0.1, 0.1, 0.34, w / 2 - 0.8, 0.36, tz, 0x6a4a3a, 8);
      api.box(0.5, 0.08, 0.5, w / 2 - 0.8, 0.46, tz, pick(R, [0x8a6ab0, 0xd86a8a, 0xb06a5a, 0x6a8aa8]));
      api.box(0.5, 0.5, 0.1, w / 2 - 0.8, 0.72, tz - 0.18, 0x9a6a7a);
      api.box(0.18, 0.02, 0.05, w / 2 - 1.1, 0.83, tz + 0.05, 0x3a3a3a);
      api.collide(w / 2 - 0.8, tz, 1.6, 0.6);
    }

    // 后墙洗头床 + 洗头盆
    api.box(1.8, 0.3, 0.8, 0, 0.4, -d / 2 + 0.9, 0x7a8a9a);
    api.box(1.8, 0.5, 0.16, 0, 0.7, -d / 2 + 0.55, 0x6a7a8a);
    api.cyl(0.24, 0.12, 0.18, 0, 0.62, -d / 2 + 1.1, 0xd8ecf2, 12);
    api.box(0.06, 0.3, 0.06, 0, 0.78, -d / 2 + 0.85, 0x9aa4a8);
    api.collide(0, -d / 2 + 0.9, 1.9, 0.9);

    // 入口等候长椅 + 转灯 + 发胶货架
    api.box(1.6, 0.08, 0.45, 0, 0.42, d / 2 - 1.2, 0xa87a8a);
    api.box(1.6, 0.4, 0.07, 0, 0.7, d / 2 - 1.4, 0x9a6a7a);
    api.collide(0, d / 2 - 1.2, 1.7, 0.6);
    api.cyl(0.16, 0.16, 1.7, -w / 2 + 0.25, 0.85, d / 2 - 0.6, 0x2f5a8a, 12);
    api.cyl(0.18, 0.12, 0.12, -w / 2 + 0.25, 1.78, d / 2 - 0.6, 0xd8ecf2, 12);
    api.box(0.07, 0.8, 0.5, w / 2 - 0.05, 1.4, d / 2 - 0.8, 0x8a6a5a);
    for (var j = 0; j < 4; j++) api.cyl(0.05, 0.18, 0.12, w / 2 - 0.12, 1.15 + j * 0.18, d / 2 - 0.8, pick(R, [0xe8e4dc, 0xd86a8a, 0x6a8aa8]), 8);

    api.text('巷口美发厅', 2.2, 0.44, 0, 2.7, -d / 2 + 0.06, 0, { fg: '#8a5a7a', bg: '#f8eef2' });
    for (var l = 0; l < 3; l++) { api.box(1.8, 0.06, 0.32, -1.5 + l * 1.5, h - 0.05, 0, 0xfff8ea, { basic: true }); api.light(-1.5 + l * 1.5, h - 0.8, 0.5, 0xffecd8, 0.6, 14); }
    api.spot('wait', 0, d / 2 - 1.9, 1.9, '等候区', api.talk('等候区的杂志架上摆着上月的发型周刊。'));
  }

  // #2548 现代家属楼 · 单元门厅（双电梯/快递柜/长椅绿植）
  function buildModernUnit(spec, api) {
    var w = 9, d = 7.2, h = 3.6;
    api.room(w, d, h, { floor: 0xcdd3d3, wall: 0xe8ecec, ceil: 0xf8f6f0, skirt: 0x8aa0a4 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 后墙双电梯
    for (var e = 0; e < 2; e++) {
      var ex = -0.7 + e * 1.9;
      api.box(1.3, 2.3, 0.16, ex, 1.15, -d / 2 + 0.1, 0x8a949c);
      api.box(1.06, 2.1, 0.06, ex - 0.28, 1.1, -d / 2 + 0.2, pick(R, [0xb8c2c8, 0xc8d0d4, 0xa8b4ba]));
      api.box(1.06, 2.1, 0.06, ex + 0.28, 1.1, -d / 2 + 0.2, pick(R, [0xb4bec4, 0xc0c8cc]));
      api.box(0.36, 0.16, 0.04, ex, 2.5, -d / 2 + 0.22, 0x1e282e);
      api.box(0.16, 0.09, 0.02, ex, 2.5, -d / 2 + 0.25, 0xffb04a, { basic: true });
    }
    api.text('住 户 电 梯', 1.6, 0.24, 0.25, 2.76, -d / 2 + 0.03, 0, { fg: '#f0f0ea', bg: '#3a444c' });
    api.spot('lift', 0.25, -d / 2 + 1.2, 1.9, '按电梯', api.talk('电梯正在维保，状态灯一闪一闪的。'));

    // 右墙信箱墙
    var mcol = pick(R, [0x7a8a94, 0x8a9a8a, 0x9a8a7a, 0x5f7a8a]);
    api.box(0.34, 1.2, 2.2, w / 2 - 0.24, 1.45, -d / 2 + 1.6, mcol);
    api.collide(w / 2 - 0.24, -d / 2 + 1.6, 0.4, 2.3);
    for (var rr2 = 0; rr2 < 3; rr2++) for (var cc = 0; cc < 4; cc++) {
      api.box(0.05, 0.3, 0.46, w / 2 - 0.43, 1.0 + rr2 * 0.38, -d / 2 + 0.8 + cc * 0.53, shade(mcol, 1.15));
      api.box(0.03, 0.06, 0.28, w / 2 - 0.465, 1.07 + rr2 * 0.38, -d / 2 + 0.8 + cc * 0.53, 0xd8b46a);
    }
    api.text('信 报 箱', 1.0, 0.24, w / 2 - 0.44, 2.2, -d / 2 + 1.6, -Math.PI / 2, { fg: '#3a3a3a', bg: '#e8e2d0' });
    api.spot('mail', w / 2 - 1.0, -d / 2 + 1.6, 2.0, '看看信箱', api.talk('你家信箱里躺着一张快递取件码：8 栋菜鸟柜 3-2-1104。'));

    // 后墙右侧快递柜一排
    var kx = w / 2 - 1.1, kz = -d / 2 + 0.45;
    api.box(0.7, 1.9, 1.6, kx, 0.95, kz + 1.3, pick(R, [0x2f6ab0, 0x2f8a6a, 0xd08a2a]));
    api.collide(kx, kz + 1.3, 0.8, 1.7);
    for (var ck = 0; ck < 3; ck++) for (var ck2 = 0; ck2 < 3; ck2++) api.box(0.02, 0.42, 0.4, kx - 0.36, 0.5 + ck2 * 0.55, kz + 0.85 + ck * 0.5, 0xd8e0e6);
    api.text('快 递 柜', 0.9, 0.2, kx - 0.37, 1.82, kz + 1.3, -Math.PI / 2, { fg: '#ffffff', bg: null });

    // 左墙长椅 + 绿植角 + 雨伞架
    api.box(1.6, 0.08, 0.46, -w / 2 + 1.0, 0.46, d / 2 - 1.0, 0xb08a5e);
    api.box(1.6, 0.42, 0.07, -w / 2 + 1.0, 0.76, d / 2 - 1.2, 0xb08a5e);
    api.box(0.09, 0.46, 0.42, -w / 2 + 0.3, 0.23, d / 2 - 1.0, 0x4a4a4a);
    api.box(0.09, 0.46, 0.42, -w / 2 + 1.7, 0.23, d / 2 - 1.0, 0x4a4a4a);
    api.collide(-w / 2 + 1.0, d / 2 - 1.0, 1.7, 0.5);
    var px = -w / 2 + 0.55, pz = -d / 2 + 1.0;
    api.cyl(0.22, 0.17, 0.42, px, 0.23, pz, pick(R, [0x8a6a52, 0x6a7a80, 0xb0694a]), { seg: 12 });
    api.cyl(0.04, 0.05, 0.5, px, 0.68, pz, 0x4a7a3e, { seg: 8 });
    api.sph(0.36, px, 1.25, pz, 0x5a9a50, { sy: 1.25 });
    api.sph(0.26, px + 0.12, 1.62, pz - 0.05, 0x6cae5a, { sy: 1.1 });
    api.collide(px, pz, 0.6, 0.6);
    api.cyl(0.14, 0.14, 0.5, -w / 2 + 0.5, 0.27, d / 2 - 0.5, 0x4a6a8a, { seg: 10 });
    for (var u = 0; u < 3; u++) api.box(0.05, 0.8, 0.05, -w / 2 + 0.4 + u * 0.1, 0.6, d / 2 - 0.5, pick(R, [0xc23a32, 0x2f5a8a, 0x3a6a4a]));

    // 消防箱 + 导视小牌
    api.box(0.08, 0.85, 0.3, w / 2 - 0.08, 1.55, d / 2 - 3.0, 0xc23a32);
    api.collide(w / 2 - 0.1, d / 2 - 3.0, 0.2, 0.4);
    api.text('1F 门厅 · 2F–5F 住户', 2.0, 0.22, -1.0, 2.3, -d / 2 + 0.06, 0, { fg: '#3a444c', bg: '#e8e8e0' });
    for (var l = 0; l < 2; l++) { api.box(2.4, 0.06, 0.34, -2.2 + l * 4.4, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.2 + l * 4.4, h - 0.8, 0.5, 0xfff4e0, 0.7, 16); }
  }

  // #6314 老茶馆 · 八仙桌/竹椅/茶炉
  function buildTeaHouse(spec, api) {
    var w = 6.2, d = 7.6, h = 3.1;
    api.room(w, d, h, { floor: 0xc2a878, wall: 0xeadfc8, ceil: 0xf8f4e8, skirt: 0x7a5a3a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 两张八仙桌 + 竹椅
    for (var t = 0; t < 2; t++) {
      var tx = t ? 1.1 : -1.1, tz = -d / 2 + 2.4;
      api.box(1.2, 0.08, 0.7, tx, 0.42, tz, 0x7a5a3a);
      api.box(1.0, 0.3, 0.5, tx, 0.21, tz, 0x6a4c30);
      // 茶具
      Wcyl(api, tx, tz, R);
      for (var ch = 0; ch < 3; ch++) {
        var cx = tx + (ch === 0 ? -0.85 : ch === 1 ? 0.85 : 0), cz = tz + (ch === 2 ? 0.75 : 0);
        api.box(0.42, 0.06, 0.42, cx, 0.46, cz, 0xb89a6c);
        api.box(0.42, 0.5, 0.06, cx, 0.72, cz - 0.18, 0xa88a5c);
      }
      api.collide(tx, tz, 1.5, 1.3);
    }

    // 后墙柜台 + 茶叶罐
    api.box(2.4, 1.0, 0.6, 0, 0.5, -d / 2 + 0.9, 0x8a6238);
    api.box(2.5, 0.08, 0.7, 0, 1.04, -d / 2 + 0.9, 0xd8c8a8);
    api.collide(0, -d / 2 + 0.9, 2.5, 0.8);
    for (var j = 0; j < 5; j++) {
      api.cyl(0.13, 0.18, 0.12, -0.85 + j * 0.42, 1.14, -d / 2 + 0.9, pick(R, [0xb0694a, 0x9a7a52, 0xc8a878, 0x8a6a4a]), 10);
      api.cyl(0.1, 0.05, 0.12, -0.85 + j * 0.42, 1.28, -d / 2 + 0.9, 0xd8b46a, 10);
    }
    api.text('老 茶 馆', 1.8, 0.44, 0, 2.3, -d / 2 + 0.06, 0, { fg: '#5c4a36', bg: '#f0ead6' });

    // 右后长条凳 + 评书桌 + 茶炉
    api.box(1.8, 0.08, 0.4, w / 2 - 1.0, 0.42, 0.6, 0x9a7a52);
    api.box(1.8, 0.4, 0.07, w / 2 - 1.0, 0.7, 0.4, 0x8a6a44);
    api.collide(w / 2 - 1.0, 0.6, 1.9, 0.5);
    api.box(1.0, 0.08, 0.55, -w / 2 + 0.9, 0.78, -d / 2 + 2.6, 0x7a5a3a);
    api.box(0.1, 0.72, 0.48, -w / 2 + 0.5, 0.38, -d / 2 + 2.6, 0x5a4a30);
    api.box(0.1, 0.72, 0.48, -w / 2 + 1.3, 0.38, -d / 2 + 2.6, 0x5a4a30);
    api.collide(-w / 2 + 0.9, -d / 2 + 2.6, 1.2, 0.7);
    // 茶炉 + 水壶
    api.cyl(0.2, 0.22, 0.5, w / 2 - 0.7, 0.25, -d / 2 + 0.9, 0x4a4a4a, { seg: 12 });
    api.cyl(0.15, 0.17, 0.24, w / 2 - 0.7, 0.62, -d / 2 + 0.9, 0xc8a83a, { seg: 12 });

    // 藤椅一把 + 字画 + 老吊灯
    api.box(0.7, 0.3, 0.7, -w / 2 + 0.8, 0.3, d / 2 - 1.2, 0x8a6a4a);
    api.box(0.7, 0.55, 0.14, -w / 2 + 0.8, 0.6, d / 2 - 1.5, 0x7a5a3a);
    api.box(0.3, 0.2, 0.1, -w / 2 + 0.8, 0.7, d / 2 - 1.2, 0xd9a23f);
    api.box(0.44, 0.9, 0.03, 0, 1.9, -d / 2 + 0.05, 0xe8dcc0);
    api.box(0.3, 0.76, 0.03, 0, 1.9, -d / 2 + 0.065, 0x5f6f7a);
    api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0.4, 0xfff0c0, { basic: true });
    api.light(0, h - 1.0, 0.4, 0xffe8c0, 0.9, 16);
    api.spot('tea', 0, -d / 2 + 3.2, 1.9, '喝茶歇脚', api.talk('盖碗茶刚沏好，冒着热气，坐下来听段评书吧。'));
  }
  function Wcyl(api, tx, tz, R) {
    var cc = pick(R, [0xc25b4a, 0x5f84a8, 0xd9a23f, 0x6f9a6a]);
    api.cyl(0.14, 0.06, 0.18, tx - 0.3, 0.42, tz, cc, 10);
    api.cyl(0.14, 0.06, 0.18, tx + 0.3, 0.42, tz, cc, 10);
    api.cyl(0.08, 0.14, 0.18, tx, 0.48, tz, 0x8a5a3a, 8);
  }

  // #6315 裁缝铺 · 缝纫机/案板/布料架
  function buildTailor(spec, api) {
    var w = 9, d = 9.6, h = 3.1;
    api.room(w, d, h, { floor: 0xb89a70, wall: 0xe6e0d2, ceil: 0xf8f6f2, skirt: 0x7a6a52 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 两台脚踏缝纫机（左后）
    for (var t = 0; t < 2; t++) {
      var tx = -w / 2 + 1.6 + t * 2.2, tz = -d / 2 + 1.8;
      api.box(1.6, 0.08, 0.7, tx, 0.78, tz, 0x6a4a30);
      api.box(0.1, 0.72, 0.6, tx - 0.7, 0.38, tz, 0x5a3e28);
      api.box(0.1, 0.72, 0.6, tx + 0.7, 0.38, tz, 0x5a3e28);
      // 机头 + 线轴
      api.box(0.34, 0.3, 0.26, tx + 0.45, 1.0, tz, 0x3a3a3a);
      api.cyl(0.05, 0.12, 0.12, tx + 0.45, 1.2, tz, 0xd8b46a, 8);
      api.box(0.16, 0.05, 0.05, tx - 0.1, 0.82, tz, 0x2a2a2a);
      // 踏板 + 脚踏轮
      api.box(0.5, 0.05, 0.3, tx, 0.18, tz, 0x8a6a44);
      api.cyl(0.18, 0.18, 0.04, tx, 0.2, tz + 0.22, 0x2a2a2a, { seg: 12, rx: Math.PI / 2 });
      api.collide(tx, tz, 1.8, 0.9);
    }

    // 中央裁案板（大桌）
    api.box(2.6, 0.08, 1.1, 0.6, 0.86, -d / 2 + 3.4, 0xa88a5e);
    api.box(0.12, 0.82, 1.0, -0.6, 0.43, -d / 2 + 3.4, 0x6a5a44);
    api.box(0.12, 0.82, 1.0, 1.8, 0.43, -d / 2 + 3.4, 0x6a5a44);
    api.collide(0.6, -d / 2 + 3.4, 2.8, 1.2);
    // 案板上布样堆叠 + 剪刀
    for (var p = 0; p < 4; p++) api.box(0.7, 0.08, 0.5, -0.1 + p * 0.42, 0.94 + p * 0.07, -d / 2 + 3.4, pick(R, [0xd86a5a, 0x4f7aa8, 0xd9b04a, 0x5f9a7a, 0x8a6ab0]));
    api.box(0.22, 0.02, 0.06, 1.4, 0.92, -d / 2 + 3.2, 0x3a3a3a);
    api.box(0.12, 0.02, 0.05, 1.55, 0.92, -d / 2 + 3.35, 0x3a3a3a);

    // 右后布料卷架（两层靠墙）
    for (var lv = 0; lv < 2; lv++) {
      api.box(2.2, 0.06, 0.4, w / 2 - 1.2, 1.0 + lv * 0.75, -d / 2 + 0.4, 0x7a5a3a);
      for (var k = 0; k < 5; k++) api.cyl(0.13, 0.13, 0.62, w / 2 - 1.95 + k * 0.38, 1.12 + lv * 0.75, -d / 2 + 0.4, pick(R, [0xd86a5a, 0x4f7aa8, 0xd9b04a, 0x5f9a7a, 0x8a6ab0, 0xe4e0d6]), 10);
    }
    api.collide(w / 2 - 1.2, -d / 2 + 0.4, 2.4, 0.6);

    // 入口人体模特 + 线轴盒 + 布样墙
    api.box(0.5, 0.9, 0.28, -w / 2 + 0.9, 0.85, d / 2 - 1.2, 0xe8e4dc);
    api.sph(0.16, -w / 2 + 0.9, 1.45, d / 2 - 1.2, 0xe8e4dc, { sy: 1.15 });
    api.box(0.44, 0.5, 0.24, -w / 2 + 0.9, 0.7, d / 2 - 1.2, pick(R, [0xd86a5a, 0x4f7aa8, 0x5f9a7a]));
    api.collide(-w / 2 + 0.9, d / 2 - 1.2, 0.7, 0.5);
    api.box(0.6, 0.16, 0.34, w / 2 - 1.0, 0.2, d / 2 - 1.0, 0x7a6a58);
    for (var t = 0; t < 5; t++) api.cyl(0.05, 0.05, 0.12, w / 2 - 1.22 + t * 0.11, 0.2, d / 2 - 1.0, pick(R, [0xc23a32, 0x2f5a8a, 0xd9b04a, 0x3a6a4a]), 8);
    // 布样墙（右墙）
    api.box(0.07, 1.0, 1.8, w / 2 - 0.05, 1.7, 1.2, 0x8a6a52);
    for (var bp = 0; bp < 6; bp++) api.box(0.03, 0.3, 0.26, w / 2 - 0.1, 1.85 - (bp % 2) * 0.36, 0.6 + Math.floor(bp / 2) * 0.5, pick(R, [0xd86a5a, 0x4f7aa8, 0xd9b04a, 0x5f9a7a]));

    api.text('老 裁 缝 铺', 2.2, 0.44, 0, 2.5, -d / 2 + 0.06, 0, { fg: '#5a4a36', bg: '#f0ead6' });
    api.spot('sew', 0, -d / 2 + 4.6, 2.0, '看看布料', api.talk('布样架上挂着今年新到的几种花布，随便挑。'));
  }

  // #6313 修表匠作坊 · 工作台/零件柜/挂钟
  function buildWatchShop(spec, api) {
    var w = 9, d = 6.6, h = 3.0;
    api.room(w, d, h, { floor: 0x989ea0, wall: 0xe2dcc8, ceil: 0xf6f4ec, skirt: 0x5a5a52 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 后墙工作台一排
    api.box(w - 1.4, 0.08, 0.7, 0, 0.82, -d / 2 + 0.7, 0x8a7256);
    api.box(0.1, 0.78, 0.64, -w / 2 + 0.7, 0.41, -d / 2 + 0.7, 0x5a5a58);
    api.box(0.1, 0.78, 0.64, w / 2 - 0.7, 0.41, -d / 2 + 0.7, 0x5a5a58);
    api.collide(0, -d / 2 + 0.7, w - 1.2, 0.8);

    // 桌上三盏放大镜台灯 + 零件盒 + 钟表
    for (var k = 0; k < 3; k++) {
      var kx = -2.6 + k * 2.6;
      api.cyl(0.12, 0.04, 0.12, kx, 0.86, -d / 2 + 0.7, 0x3a3a3a, 10);
      api.cyl(0.025, 0.025, 0.5, kx, 1.1, -d / 2 + 0.7, 0x555555, 6);
      api.box(0.26, 0.16, 0.2, kx, 1.38, -d / 2 + 0.7, 0xfff0c0, { basic: true });
      api.box(0.5, 0.12, 0.3, kx + 0.45, 0.92, -d / 2 + 0.7, 0x9aa4a8);
      for (var j = 0; j < 5; j++) api.box(0.08, 0.06, 0.1, kx + 0.27 + j * 0.1, 1.0, -d / 2 + 0.7, pick(R, [0xc8c2b4, 0xd8b46a, 0x8a9a9a]));
    }

    // 挂墙老钟（后墙一排）
    for (var g = 0; g < 3; g++) {
      api.cyl(0.2, 0.05, 0.12, -2.6 + g * 2.6, 2.3, -d / 2 + 0.05, 0xf4f0e4, 12);
      api.box(0.02, 0.14, 0.02, -2.6 + g * 2.6, 2.34, -d / 2 + 0.08, 0x2a2a2a);
      api.box(0.1, 0.02, 0.02, -2.6 + g * 2.6 + 0.05, 2.3, -d / 2 + 0.08, 0x2a2a2a);
    }

    // 左墙零件抽屉柜
    api.box(0.7, 1.8, 1.4, -w / 2 + 0.4, 0.9, 0.6, 0x7a6a52);
    for (var dr = 0; dr < 5; dr++) for (var dc = 0; dc < 2; dc++) {
      api.box(0.26, 0.26, 0.5, -w / 2 + 0.24 + dc * 0.32, 0.35 + dr * 0.32, 0.6, shade(0x7a6a52, 1.12));
      api.box(0.1, 0.04, 0.02, -w / 2 + 0.24 + dc * 0.32, 0.35 + dr * 0.32, 0.86, 0xd8b46a);
    }
    api.collide(-w / 2 + 0.4, 0.6, 0.8, 1.5);

    // 右墙玻璃钟柜（陈列修好的表）
    api.box(1.6, 1.9, 0.5, w / 2 - 0.9, 0.95, -d / 2 + 0.5, 0x6a5a44);
    api.box(1.4, 1.7, 0.05, w / 2 - 0.9, 0.95, -d / 2 + 0.26, 0xd8ecf2);
    for (var lv = 0; lv < 3; lv++) {
      api.box(1.34, 0.05, 0.3, w / 2 - 0.9, 0.55 + lv * 0.55, -d / 2 + 0.3, 0x8a7a5e);
      for (var k2 = 0; k2 < 3; k2++) api.cyl(0.1, 0.06, 0.18, w / 2 - 1.35 + k2 * 0.45, 0.62 + lv * 0.55, -d / 2 + 0.3, pick(R, [0xf4f0e4, 0xd8c8a8, 0xc8c2b4]), 10);
    }
    api.collide(w / 2 - 0.9, -d / 2 + 0.5, 1.7, 0.7);

    // 入口修表凳 + 工具墙 + 招牌
    api.box(0.5, 0.08, 0.5, 0, 0.42, d / 2 - 1.2, 0x6a6a6a);
    api.cyl(0.08, 0.08, 0.4, 0, 0.2, d / 2 - 1.2, 0x4a4a4a, 8);
    api.box(0.07, 0.9, 1.2, -w / 2 + 0.05, 1.6, 1.9, 0x5a5a52);
    for (var tp = 0; tp < 5; tp++) api.box(0.03, 0.18, 0.06, -w / 2 + 0.09, 1.75 - (tp % 2) * 0.3, 1.55 + tp * 0.2, 0x2a2a2a);
    api.text('老 修 表 铺', 2.2, 0.44, 0, 2.55, -d / 2 + 0.06, 0, { fg: '#3a3a32', bg: '#f0ead6' });
    api.spot('watch', 0, -d / 2 + 1.8, 1.9, '看看钟表', api.talk('满墙挂钟滴答作响，老师傅正戴着放大镜拆一枚老怀表。'));
  }

  // #6316 酱园杂货铺 · 酱缸/木桶/货架
  function buildSauceShop(spec, api) {
    var w = 10, d = 8.8, h = 3.2;
    api.room(w, d, h, { floor: 0xa88a62, wall: 0xe8dcc4, ceil: 0xf8f4e8, skirt: 0x7a5a3a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 前厅酱缸两排（带木盖）
    for (var r = 0; r < 2; r++) for (var k = 0; k < 3; k++) {
      var gx = -w / 2 + 1.3 + k * 2.4, gz = -d / 2 + 2.2 + r * 2.4;
      api.cyl(0.3, 0.34, 0.60, gx, 0.3, gz, 0x8a6a4a, 12);
      api.cyl(0.28, 0.08, 0.18, gx, 0.66, gz, 0xd8c8a8, 12);
      api.box(0.34, 0.12, 0.06, gx, 0.38, gz + 0.32, 0x5c4a36);
      api.collide(gx, gz, 0.7, 0.7);
    }

    // 后墙木货架（坛子/竹筐两层）
    for (var lv = 0; lv < 2; lv++) {
      api.box(w - 2.0, 0.06, 0.45, 0, 1.0 + lv * 0.78, -d / 2 + 0.45, 0x7a5a3a);
      for (var t = 0; t < 6; t++) api.cyl(0.15, 0.24, 0.12, -3.6 + t * 1.44, 1.16 + lv * 0.78, -d / 2 + 0.45, pick(R, [0xb0694a, 0x9a7a52, 0xc8a878, 0x8a6a4a]), 10);
    }
    api.collide(0, -d / 2 + 0.45, w - 1.8, 0.6);

    // 右侧柜台 + 木秤 + 酱醋坛
    api.box(2.6, 1.0, 0.8, w / 2 - 1.7, 0.5, -d / 2 + 1.6, 0x8a6238);
    api.box(2.7, 0.08, 0.9, w / 2 - 1.7, 1.04, -d / 2 + 1.6, 0xd8c8a8);
    api.collide(w / 2 - 1.7, -d / 2 + 1.6, 2.7, 0.95);
    api.box(0.3, 0.16, 0.22, w / 2 - 2.4, 1.14, -d / 2 + 1.6, 0xc8a83a);
    api.cyl(0.05, 0.1, 0.12, w / 2 - 2.4, 1.28, -d / 2 + 1.6, 0xd8b46a, 8);
    for (var t2 = 0; t2 < 2; t2++) api.cyl(0.18, 0.18, 0.26, w / 2 - 1.4 + t2 * 0.7, 1.16, -d / 2 + 1.6, 0x9a7a52, 10);
    api.spot('desk', w / 2 - 1.7, -d / 2 + 2.6, 2.1, '柜台', api.talk('酱园掌柜：老抽、生抽、陈醋，要打哪一味？'));

    // 左墙木桶 + 竹筐堆
    for (var b = 0; b < 3; b++) api.cyl(0.24, 0.28, 0.22, -w / 2 + 0.7, 0.22 + b * 0.3, 0.8, 0x9a7a52, 12);
    api.collide(-w / 2 + 0.7, 0.8, 0.7, 0.7);
    api.box(0.7, 0.34, 0.5, -w / 2 + 1.0, 0.17, d / 2 - 1.2, 0xb89a6c);
    api.box(0.6, 0.3, 0.45, -w / 2 + 1.0, 0.5, d / 2 - 1.2, 0xc8a878);

    // 墙上价目牌 + 招牌
    api.box(1.6, 0.8, 0.06, -w / 2 + 1.4, 1.7, -d / 2 + 0.06, 0x6a4a30);
    for (var pr = 0; pr < 4; pr++) api.box(0.9, 0.1, 0.02, -w / 2 + 1.4, 1.95 - pr * 0.2, -d / 2 + 0.1, pick(R, [0xf4e6c0, 0xffd27a, 0xffe9b0]));
    api.text('老 酱 园 · 杂 货', 2.8, 0.46, 1.2, 2.6, -d / 2 + 0.06, 0, { fg: '#5c4a36', bg: '#f0ead6' });
    for (var l = 0; l < 2; l++) { api.box(2.6, 0.06, 0.34, -2.4 + l * 4.8, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.4 + l * 4.8, h - 0.8, 0.5, 0xfff4e0, 0.7, 16); }
  }

  // #2574 晨光文具书店 · 书架/文具柜/阅览长桌
  function buildStation(spec, api) {
    var w = 13, d = 10, h = 3.6;
    api.room(w, d, h, { floor: 0xb08a5e, wall: 0xeef0e6, ceil: 0xf8f8f4, skirt: 0x7a6a58 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 两排书架（左右，纵深方向）
    for (var s = 0; s < 2; s++) {
      var sx = s ? w / 2 - 1.6 : -w / 2 + 1.6, sz = -d / 2 + 2.6;
      for (var lv = 0; lv < 3; lv++) api.box(2.4, 0.06, 0.55, sx, 0.55 + lv * 0.7, sz, 0x7a6a58);
      api.box(0.08, 2.0, 0.55, sx - 1.16, 1.0, sz, 0x5a4a36);
      api.box(0.08, 2.0, 0.55, sx + 1.16, 1.0, sz, 0x5a4a36);
      for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 6; k++) {
        if (R() < 0.15) continue;
        var bw = 0.14 + R() * 0.08;
        api.box(bw, 0.5, 0.24, sx - 0.95 + k * 0.36, 0.6 + lv2 * 0.7, sz, pick(R, [0xd86a5a, 0x4f7aa8, 0xd9b04a, 0x5f9a7a, 0x8a6ab0, 0xe4e0d6, 0x2f3f52]));
      }
      api.collide(sx, sz, 2.5, 0.7);
    }

    // 中央阅览长桌 + 长凳
    api.box(3.2, 0.08, 1.0, 0, 0.82, 0.6, 0x9a7a52);
    api.box(0.12, 0.78, 0.9, -1.5, 0.41, 0.6, 0x6a5a44);
    api.box(0.12, 0.78, 0.9, 1.5, 0.41, 0.6, 0x6a5a44);
    api.collide(0, 0.6, 3.4, 1.1);
    api.box(3.0, 0.08, 0.4, 0, 0.42, 1.7, 0x8a6a44);
    api.box(3.0, 0.08, 0.4, 0, 0.42, -0.5, 0x8a6a44);
    // 桌上书摊开 + 笔筒
    for (var bk = 0; bk < 4; bk++) api.box(0.36, 0.05, 0.26, -1.1 + bk * 0.7, 0.88, 0.6, pick(R, [0xd86a5a, 0x4f7aa8, 0xd9b04a, 0x5f9a7a]));
    api.cyl(0.1, 0.18, 0.12, 1.2, 0.9, 0.3, 0x7a5a3a, 10);
    for (var pen = 0; pen < 4; pen++) api.box(0.03, 0.18, 0.03, 1.14 + pen * 0.04, 0.9, 0.3, pick(R, [0xc23a32, 0x2f5a8a, 0x3a6a4a]));

    // 后墙收银台 + 招牌
    api.box(3.0, 1.0, 0.8, -1.4, 0.5, -d / 2 + 1.2, 0x5a6a5a);
    api.box(3.1, 0.08, 0.9, -1.4, 1.04, -d / 2 + 1.2, 0xe8ecd8);
    api.collide(-1.4, -d / 2 + 1.2, 3.1, 0.95);
    api.box(0.56, 0.36, 0.06, -2.1, 1.28, -d / 2 + 1.2, 0x2a3036);
    api.box(0.46, 0.28, 0.02, -2.1, 1.28, -d / 2 + 1.16, 0x6fc09a);
    api.text('晨光文具书店', 2.6, 0.5, -1.4, 2.5, -d / 2 + 0.08, 0, { fg: '#f4f0e0' });
    api.spot('desk', -1.4, -d / 2 + 2.1, 2.1, '收银台', api.talk('收银台提醒：开学季笔记本买二送一，书包八折。'));

    // 右前文具陈列柜（笔/本/橡皮）
    api.box(1.8, 1.1, 0.7, w / 2 - 1.4, 0.55, -d / 2 + 1.6, 0x8a9a8a);
    api.box(1.6, 0.9, 0.05, w / 2 - 1.4, 0.55, -d / 2 + 1.28, 0xd8ecf2);
    for (var lv = 0; lv < 3; lv++) api.box(1.5, 0.05, 0.3, w / 2 - 1.4, 0.3 + lv * 0.3, -d / 2 + 1.3, 0xb8d2c8);
    for (var st = 0; st < 9; st++) api.box(0.16, 0.12, 0.2, w / 2 - 2.0 + (st % 3) * 0.4, 0.35 + Math.floor(st / 3) * 0.3, -d / 2 + 1.3, pick(R, [0xe8e4dc, 0xd86a8a, 0x6a8aa8, 0xd9b04a]));
    api.collide(w / 2 - 1.4, -d / 2 + 1.6, 1.9, 0.8);

    // 入口促销堆头 + 海报灯箱
    api.box(1.2, 0.34, 0.6, -w / 2 + 1.2, 0.17, d / 2 - 1.4, 0x9a7a52);
    for (var pk = 0; pk < 6; pk++) api.box(0.18, 0.16, 0.2, -w / 2 + 0.85 + pk * 0.16, 0.38, d / 2 - 1.4, pick(R, [0xd9b04a, 0xd86a5a, 0x6a8aa8]));
    api.collide(-w / 2 + 1.2, d / 2 - 1.4, 1.3, 0.7);
    api.box(1.4, 1.8, 0.08, w / 2 - 0.7, 1.2, d / 2 - 0.6, 0xd9a23a);
    api.text('开学季', 1.1, 0.4, w / 2 - 0.7, 1.6, d / 2 - 0.55, -Math.PI / 2, { fg: '#5c3a1a' });
    for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.34, -3.8 + l * 3.8, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-3.8 + l * 3.8, h - 0.8, 0.5, 0xfff4e0, 0.7, 16); }
  }

  // #2547 惠民粮油店 · 米面粮袋/油桶/柜台
  function buildGrain(spec, api) {
    var w = 10, d = 9, h = 3.4;
    api.room(w, d, h, { floor: 0xa88a5e, wall: 0xeef0e2, ceil: 0xf8f6ee, skirt: 0x7a5a3a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 左排米面袋货架（三层）
    for (var s = 0; s < 2; s++) {
      var sx = -w / 2 + 1.4, sz = -d / 2 + 2.0 + s * 2.6;
      for (var lv = 0; lv < 3; lv++) api.box(2.0, 0.06, 0.78, sx, 0.55 + lv * 0.7, sz, 0x8a6a44);
      api.box(0.08, 1.95, 0.78, sx - 0.96, 0.95, sz, 0x6a4c30);
      api.box(0.08, 1.95, 0.78, sx + 0.96, 0.95, sz, 0x6a4c30);
      for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 4; k++) {
        if (R() < 0.18) continue;
        api.box(0.3, 0.34, 0.34, sx - 0.66 + k * 0.44, 0.6 + lv2 * 0.7, sz, pick(R, [0xd8c898, 0xc8b078, 0xe8dcc0, 0xb8a068]));
      }
      api.collide(sx, sz, 2.1, 0.85);
    }

    // 右墙油桶/粮桶排
    for (var b = 0; b < 3; b++) {
      var bx = w / 2 - 0.8, bz = -d / 2 + 1.8 + b * 2.2;
      api.cyl(0.28, 0.3, 0.6, bx, 0.3, bz, pick(R, [0x6a7a8a, 0x7a8a6a, 0x8a7a5a]), { seg: 12 });
      api.cyl(0.24, 0.24, 0.06, bx, 0.62, bz, 0xd8c8a8, { seg: 12 });
      api.collide(bx, bz, 0.7, 0.7);
    }

    // 后墙柜台 + 木斗 + 秤 + 招牌
    api.box(3.0, 1.0, 0.8, -1.4, 0.5, -d / 2 + 1.2, 0x8a6238);
    api.box(3.1, 0.08, 0.9, -1.4, 1.04, -d / 2 + 1.2, 0xd8c8a8);
    api.collide(-1.4, -d / 2 + 1.2, 3.1, 0.95);
    api.box(0.3, 0.18, 0.26, -2.2, 1.14, -d / 2 + 1.2, 0xc8a83a);
    api.cyl(0.06, 0.06, 0.12, -2.2, 1.3, -d / 2 + 1.2, 0xd8b46a, 8);
    api.text('惠民粮油店', 2.6, 0.5, -1.4, 2.5, -d / 2 + 0.08, 0, { fg: '#f4f0e0' });
    api.spot('desk', -1.4, -d / 2 + 2.2, 2.1, '柜台', api.talk('粮油掌柜：新到的玉米面刚磨好，米要淘两遍再下锅。'));

    // 入口麻袋堆 + 价目牌
    for (var p = 0; p < 2; p++) {
      var px = 0.8 + p * 1.6, pz = d / 2 - 1.5;
      api.box(1.1, 0.36, 0.66, px, 0.18, pz, 0xb89a6c);
      api.collide(px, pz, 1.2, 0.75);
    }
    api.box(1.4, 0.7, 0.06, w / 2 - 1.2, 1.6, -d / 2 + 0.06, 0x6a4a30);
    for (var pr = 0; pr < 3; pr++) api.box(0.8, 0.1, 0.02, w / 2 - 1.2, 1.85 - pr * 0.2, -d / 2 + 0.1, pick(R, [0xf4e6c0, 0xffd27a, 0xffe9b0]));
    for (var l = 0; l < 2; l++) { api.box(2.6, 0.06, 0.34, -2.4 + l * 4.8, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.4 + l * 4.8, h - 0.8, 0.5, 0xfff4e0, 0.7, 16); }
  }

  // #2587 家乐便利铺 · 零食货架/冷柜/收银
  function buildMart(spec, api) {
    var w = 11, d = 9, h = 3.5;
    api.room(w, d, h, { floor: 0xc0b8a4, wall: 0xeef2f0, ceil: 0xf8faf8, skirt: 0x8aa0a4 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 左排零食货架纵深
    for (var s = 0; s < 2; s++) {
      var sx = -w / 2 + 1.5, sz = -d / 2 + 2.2 + s * 2.6;
      for (var lv = 0; lv < 3; lv++) api.box(2.2, 0.06, 0.6, sx, 0.55 + lv * 0.7, sz, 0x9aa2a6);
      for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 5; k++) {
        if (R() < 0.16) continue;
        api.box(0.2, 0.22, 0.22, sx - 0.8 + k * 0.38, 0.6 + lv2 * 0.7, sz, pick(R, [0xd05a4a, 0x3f8ac0, 0xd9a83a, 0x5aa86a, 0x9a6ab8, 0xf0e4c8]));
      }
      api.collide(sx, sz, 2.3, 0.7);
    }

    // 右排立式冷柜
    for (var c = 0; c < 2; c++) {
      var cx = w / 2 - 1.4, cz = -d / 2 + 2.2 + c * 2.6;
      api.box(1.8, 2.2, 0.78, cx, 1.1, cz, 0x8fb4bc);
      api.box(1.56, 1.96, 0.06, cx, 1.1, cz - 0.4, 0xd8ecf2);
      for (var lv3 = 0; lv3 < 3; lv3++) api.box(1.5, 0.05, 0.28, cx, 0.55 + lv3 * 0.6, cz - 0.34, 0xb8d2d8);
      for (var pk = 0; pk < 6; pk++) api.box(0.16, 0.22, 0.18, cx - 0.55 + pk * 0.22, 0.6 + (pk % 3) * 0.6, cz - 0.34, pick(R, [0xf0e6c8, 0xe8f0d8, 0xf2d8d8, 0xd8ecf2]));
      api.collide(cx, cz, 1.9, 0.85);
    }

    // 后墙收银台 + 招牌
    api.box(3.0, 1.0, 0.8, -1.4, 0.5, -d / 2 + 1.2, 0x5f7a7a);
    api.box(3.1, 0.08, 0.9, -1.4, 1.04, -d / 2 + 1.2, 0xe8ecd8);
    api.collide(-1.4, -d / 2 + 1.2, 3.1, 0.95);
    api.box(0.56, 0.36, 0.06, -2.1, 1.28, -d / 2 + 1.2, 0x2a3036);
    api.box(0.46, 0.28, 0.02, -2.1, 1.28, -d / 2 + 1.16, 0x6fc09a);
    api.text('家乐便利', 2.4, 0.5, -1.4, 2.5, -d / 2 + 0.08, 0, { fg: '#f4f0e0' });
    api.spot('desk', -1.4, -d / 2 + 2.2, 2.1, '收银台', api.talk('便利铺：矿泉水、面包、泡面，夜里也亮着灯。'));

    // 入口报刊架 + 饮料堆头
    api.box(0.6, 1.3, 0.3, w / 2 - 0.6, 0.65, d / 2 - 1.0, 0x7a8a9a);
    for (var np = 0; np < 4; np++) api.box(0.44, 0.26, 0.03, w / 2 - 0.6, 0.45 + np * 0.28, d / 2 - 0.82, pick(R, [0xe05a4a, 0x4a8ad0, 0xe0b03a, 0x5ac07a]));
    api.collide(w / 2 - 0.6, d / 2 - 1.0, 0.7, 0.5);
    api.box(1.2, 0.34, 0.6, -w / 2 + 1.2, 0.17, d / 2 - 1.4, 0x9a7a52);
    for (var dp = 0; dp < 6; dp++) api.cyl(0.08, 0.08, 0.22, -w / 2 + 0.85 + dp * 0.16, 0.34, d / 2 - 1.4, pick(R, [0x3f8ac0, 0xd05a4a, 0x5aa86a]), 8);
    for (var l = 0; l < 2; l++) { api.box(2.6, 0.06, 0.34, -2.4 + l * 4.8, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.4 + l * 4.8, h - 0.8, 0.5, 0xfff4e0, 0.7, 16); }
  }

  // #2588 北家属院老楼 · 单元门厅（信箱/自行车/长条凳/公告）
  function buildLobby2588(spec, api) {
    var w = 9, d = 7.2, h = 3.3;
    api.room(w, d, h, { floor: 0xb08a64, wall: 0xe6dcc6, ceil: 0xf8f6f0, skirt: 0x7a5a3a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);
    var mc = pick(R, [0x8a6238, 0x7a5430, 0x966c3e]);

    // 后墙木信箱格
    api.box(2.4, 1.3, 0.34, 0, 1.4, -d / 2 + 0.24, mc);
    api.collide(0, -d / 2 + 0.24, 2.5, 0.45);
    for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) {
      api.box(0.5, 0.3, 0.05, -0.9 + c * 0.6, 1.0 + r * 0.38, -d / 2 + 0.42, shade(mc, 1.15));
      api.box(0.28, 0.05, 0.02, -0.9 + c * 0.6, 1.07 + r * 0.38, -d / 2 + 0.46, 0xd8b46a);
    }
    api.text('信 报 箱', 1.2, 0.22, 0, 2.25, -d / 2 + 0.1, 0, { fg: '#3a3a3a', bg: '#e8e2d0' });
    api.spot('mail', 0, -d / 2 + 1.2, 1.9, '看看信箱', api.talk('信箱里夹着一张煤票，和一张居委会的晚会通知。'));

    // 左侧靠墙自行车
    var bx = -w / 2 + 1.5, bz = d / 2 - 1.4;
    api.cyl(0.32, 0.32, 0.05, bx - 0.52, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
    api.cyl(0.32, 0.32, 0.05, bx + 0.52, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
    api.box(0.9, 0.05, 0.05, bx, 0.62, bz, pick(R, [0xc23a32, 0x2f5a8a, 0x3a6a4a]));
    api.box(0.05, 0.5, 0.05, bx - 0.42, 0.55, bz, 0xc23a32);
    api.box(0.05, 0.5, 0.05, bx + 0.46, 0.62, bz, 0xc23a32);
    api.box(0.06, 0.05, 0.46, bx + 0.46, 0.9, bz, 0x2a2a2a);
    api.collide(bx, bz, 1.3, 0.5);

    // 右侧长条凳 + 公告栏
    api.box(1.8, 0.08, 0.4, w / 2 - 0.9, 0.42, 0.8, 0x9a7a52);
    api.box(1.8, 0.4, 0.07, w / 2 - 0.9, 0.7, 0.62, 0x8a6a44);
    api.collide(w / 2 - 0.9, 0.8, 1.9, 0.5);
    api.box(0.07, 0.8, 1.2, w / 2 - 0.05, 1.6, -d / 2 + 1.6, 0x6a8a9a);
    api.box(0.03, 0.64, 1.04, w / 2 - 0.1, 1.6, -d / 2 + 1.6, 0xf4f0e0);
    api.spot('board', w / 2 - 0.9, -d / 2 + 1.6, 1.9, '看公告栏', api.talk('公告栏贴着：本月卫生评比，三号楼得红旗。'));

    // 前厅小方桌 + 煤炉
    api.box(1.0, 0.08, 0.7, 0.2, 0.42, 1.2, 0x7a5a3a);
    api.box(0.8, 0.3, 0.5, 0.2, 0.21, 1.2, 0x6a4c30);
    api.collide(0.2, 1.2, 1.2, 0.8);
    api.cyl(0.2, 0.24, 0.56, -w / 2 + 0.7, 0.28, -d / 2 + 1.2, 0x4a4a4a, { seg: 12 });
    api.cyl(0.16, 0.18, 0.18, -w / 2 + 0.7, 0.68, -d / 2 + 1.2, 0xc8a83a, { seg: 12 });
    api.collide(-w / 2 + 0.7, -d / 2 + 1.2, 0.5, 0.5);
    api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0.6, 0xfff0c0, { basic: true });
    api.light(0, h - 1.0, 0.6, 0xffe8c0, 0.9, 16);
  }

  // #2556 一口香小吃 · 灶台汤锅/小桌凳
  function buildSnack(spec, api) {
    var w = 7.5, d = 10, h = 3.3;
    api.room(w, d, h, { floor: 0xb89a78, wall: 0xf2e8dc, ceil: 0xf8f4ec, skirt: 0x8a6a44 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 后墙灶台 + 汤锅蒸笼
    api.box(2.6, 0.86, 0.8, 0, 0.43, -d / 2 + 0.6, 0xc8c2b4);
    api.box(2.66, 0.06, 0.86, 0, 0.9, -d / 2 + 0.6, 0xd8d2c4);
    api.collide(0, -d / 2 + 0.6, 2.8, 0.9);
    for (var p = 0; p < 3; p++) {
      api.cyl(0.24, 0.3, 0.3, -0.75 + p * 0.75, 0.96, -d / 2 + 0.6, 0x9aa0a4, 10);
      api.cyl(0.22, 0.22, 0.04, -0.75 + p * 0.75, 1.26, -d / 2 + 0.6, 0xd8c8a8, 10);
    }
    for (var b = 0; b < 3; b++) api.cyl(0.24, 0.24, 0.13, 0.95, 0.95 + b * 0.14, -d / 2 + 0.6, 0xd8b884, 12);
    api.spot('stove', 0, -d / 2 + 1.6, 1.9, '灶台', api.talk('汤锅咕嘟咕嘟炖着骨头汤，蒸笼一层叠一层冒着热气。'));

    // 两侧小桌凳（纵深两排）
    for (var t = 0; t < 2; t++) {
      var tx = t ? w / 2 - 1.1 : -w / 2 + 1.1, tz = -d / 2 + 3.4 + t * 2.2;
      api.box(1.0, 0.06, 0.6, tx, 0.42, tz, 0xb07a4a);
      api.box(0.8, 0.3, 0.46, tx, 0.21, tz, 0x8a5a3a);
      api.box(0.8, 0.06, 0.34, tx, 0.46, tz + 0.62, 0xb89a6c);
      api.box(0.8, 0.06, 0.34, tx, 0.46, tz - 0.62, 0xb89a6c);
      api.cyl(0.1, 0.1, 0.1, tx - 0.24, 0.45, tz, 0xf4f0e6, 8);
      api.cyl(0.1, 0.1, 0.1, tx + 0.24, 0.45, tz, 0xf4f0e6, 8);
      api.collide(tx, tz, 1.2, 1.4);
    }

    // 入口调味台 + 吊灯
    api.box(1.4, 0.8, 0.5, 0, 0.4, d / 2 - 1.4, 0x9a7a52);
    for (var k = 0; k < 5; k++) api.cyl(0.07, 0.07, 0.16, -0.5 + k * 0.25, 0.9, d / 2 - 1.4, pick(R, [0xd06a4a, 0x7fb85a, 0xd9a04a, 0x8a5a3a]), 8);
    api.collide(0, d / 2 - 1.4, 1.5, 0.6);
    api.text('一口香小吃', 2.0, 0.44, 0, 2.7, -d / 2 + 0.06, 0, { fg: '#7a4a32', bg: '#f8ecdc' });
    for (var l = 0; l < 2; l++) { api.box(1.8, 0.06, 0.32, -1.5 + l * 3, h - 0.05, 0, 0xfff8ea, { basic: true }); api.light(-1.5 + l * 3, h - 0.8, 0.5, 0xffecd8, 0.6, 14); }
  }

  // #6317 老竹器铺 · 竹筐/竹竿/加工台
  function buildBamboo(spec, api) {
    var w = 8, d = 8, h = 3.1;
    api.room(w, d, h, { floor: 0x9a8a62, wall: 0xece8d8, ceil: 0xf8f4ea, skirt: 0x7a5a3a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 左墙竹筐叠放两排
    for (var s = 0; s < 2; s++) {
      var sx = -w / 2 + 1.0, sz = -d / 2 + 1.8 + s * 2.4;
      api.box(0.9, 0.34, 0.7, sx, 0.17, sz, 0xb89a6c);
      api.box(0.8, 0.28, 0.6, sx, 0.48, sz, 0xc8a878);
      api.collide(sx, sz, 1.0, 0.8);
    }

    // 右后竹竿捆 + 加工台
    for (var k = 0; k < 6; k++) api.cyl(0.05, 0.05, 1.0, w / 2 - 0.7, 1.4, -d / 2 + 1.4 + k * 0.22, pick(R, [0xc8a868, 0xb89858, 0xd8b878]), 8);
    api.box(2.0, 0.08, 0.8, 0, 0.82, -d / 2 + 3.0, 0xa88a5e);
    api.box(0.12, 0.78, 0.72, -0.8, 0.39, -d / 2 + 3.0, 0x6a5a44);
    api.box(0.12, 0.78, 0.72, 0.8, 0.39, -d / 2 + 3.0, 0x6a5a44);
    api.collide(0, -d / 2 + 3.0, 2.2, 0.9);
    // 台上竹篮半成品 + 篾条
    api.box(0.5, 0.22, 0.4, -0.5, 0.94, -d / 2 + 3.0, 0xb89a6c);
    api.box(0.4, 0.18, 0.34, 0.4, 0.92, -d / 2 + 3.0, 0xc8a878);

    // 入口竹椅两把 + 成品篮架
    api.box(0.6, 0.06, 0.5, -w / 2 + 1.0, 0.44, d / 2 - 1.4, 0xb89a6c);
    api.box(0.6, 0.46, 0.06, -w / 2 + 1.0, 0.7, d / 2 - 1.6, 0xa88a5c);
    api.box(0.6, 0.06, 0.5, w / 2 - 1.0, 0.44, d / 2 - 1.4, 0xb89a6c);
    api.box(0.6, 0.46, 0.06, w / 2 - 1.0, 0.7, d / 2 - 1.6, 0xa88a5c);
    api.box(1.4, 0.06, 0.4, 0, 1.05, d / 2 - 0.6, 0x8a6a44);
    for (var b = 0; b < 3; b++) api.cyl(0.18, 0.18, 0.22, -0.45 + b * 0.45, 1.18, d / 2 - 0.6, pick(R, [0xb89a6c, 0xc8a878]), 10);
    api.text('老竹器铺', 1.8, 0.44, 0, 2.5, -d / 2 + 0.06, 0, { fg: '#5c4a36', bg: '#f0ead6' });
    api.spot('craft', 0, -d / 2 + 4.0, 1.9, '看竹器', api.talk('篾条在老师傅手里翻折几下，一只竹篮就见了形。'));
  }

  // #2580 东家属院楼 · 老单元门厅（信箱/长椅/报架/绿植）
  function buildLobby2580(spec, api) {
    var w = 9, d = 7.2, h = 3.5;
    api.room(w, d, h, { floor: 0xc4bca8, wall: 0xe8ece6, ceil: 0xf8f6f0, skirt: 0x8a9a8a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 左墙信箱木格
    var mcol = pick(R, [0x7a8a7a, 0x8a9a8a, 0x9a8a7a]);
    api.box(0.34, 1.2, 2.2, -w / 2 + 0.24, 1.45, -d / 2 + 1.6, mcol);
    api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.3);
    for (var rr2 = 0; rr2 < 3; rr2++) for (var cc = 0; cc < 4; cc++) {
      api.box(0.05, 0.3, 0.46, -w / 2 + 0.43, 1.0 + rr2 * 0.38, -d / 2 + 0.8 + cc * 0.53, shade(mcol, 1.15));
      api.box(0.03, 0.06, 0.28, -w / 2 + 0.465, 1.07 + rr2 * 0.38, -d / 2 + 0.8 + cc * 0.53, 0xd8b46a);
    }
    api.text('信 报 箱', 1.0, 0.24, -w / 2 + 0.44, 2.2, -d / 2 + 1.6, Math.PI / 2, { fg: '#3a3a3a', bg: '#e8e2d0' });
    api.spot('mail', -w / 2 + 1.0, -d / 2 + 1.6, 2.0, '看看信箱', api.talk('你家信箱里躺着一张水电费催缴单，字迹被雨水洇开了。'));

    // 右墙长椅 + 报架
    api.box(1.6, 0.08, 0.46, w / 2 - 1.0, 0.46, d / 2 - 1.0, 0xb08a5e);
    api.box(1.6, 0.42, 0.07, w / 2 - 1.0, 0.76, d / 2 - 1.2, 0xb08a5e);
    api.collide(w / 2 - 1.0, d / 2 - 1.0, 1.7, 0.5);
    api.box(0.5, 1.2, 0.28, w / 2 - 0.5, 0.6, -d / 2 + 1.0, 0x7a8a9a);
    for (var np = 0; np < 3; np++) api.box(0.4, 0.24, 0.03, w / 2 - 0.5, 0.45 + np * 0.28, -d / 2 + 0.84, pick(R, [0xe05a4a, 0x4a8ad0, 0xe0b03a]));

    // 后墙绿植角 + 消防箱
    var px = -w / 2 + 0.6, pz = -d / 2 + 1.0;
    api.cyl(0.22, 0.17, 0.42, px, 0.23, pz, pick(R, [0x8a6a52, 0x6a7a80, 0xb0694a]), { seg: 12 });
    api.sph(0.36, px, 1.25, pz, 0x5a9a50, { sy: 1.25 });
    api.sph(0.26, px + 0.12, 1.62, pz - 0.05, 0x6cae5a, { sy: 1.1 });
    api.collide(px, pz, 0.6, 0.6);
    api.box(0.08, 0.85, 0.3, w / 2 - 0.08, 1.55, d / 2 - 2.6, 0xc23a32);
    api.collide(w / 2 - 0.1, d / 2 - 2.6, 0.2, 0.4);
    api.text('1F 门厅 · 住户 2F–4F', 2.0, 0.22, 0, 2.3, -d / 2 + 0.06, 0, { fg: '#3a444c', bg: '#e8e8e0' });
    for (var l = 0; l < 2; l++) { api.box(2.4, 0.06, 0.34, -2.2 + l * 4.4, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.2 + l * 4.4, h - 0.8, 0.5, 0xfff4e0, 0.7, 16); }
  }

  // #6312 老面馆 · 面桌条凳/灶台/调料台
  function buildNoodle(spec, api) {
    var w = 9, d = 8.5, h = 3.2;
    api.room(w, d, h, { floor: 0xa88a64, wall: 0xe8e0d0, ceil: 0xf8f4ea, skirt: 0x7a5a3a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 两排面桌 + 条凳
    for (var t = 0; t < 2; t++) {
      var tx = t ? 1.7 : -1.7, tz = -d / 2 + 3.2;
      api.box(1.2, 0.06, 0.7, tx, 0.42, tz, 0x8a6a44);
      api.box(1.0, 0.3, 0.5, tx, 0.21, tz, 0x6a4c30);
      api.box(1.0, 0.06, 0.34, tx, 0.46, tz + 0.72, 0xb89a6c);
      api.box(1.0, 0.06, 0.34, tx, 0.46, tz - 0.72, 0xb89a6c);
      api.cyl(0.1, 0.1, 0.1, tx - 0.26, 0.45, tz, 0xf4f0e6, 8);
      api.cyl(0.1, 0.1, 0.1, tx + 0.26, 0.45, tz, 0xf4f0e6, 8);
      api.collide(tx, tz, 1.5, 1.6);
    }

    // 后墙灶台大锅 + 碗筷架
    api.box(2.4, 0.86, 0.7, 0, 0.43, -d / 2 + 0.6, 0xc8c2b4);
    api.box(2.46, 0.06, 0.76, 0, 0.9, -d / 2 + 0.6, 0xd8d2c4);
    api.collide(0, -d / 2 + 0.6, 2.6, 0.8);
    api.cyl(0.3, 0.34, 0.45, -0.5, 0.96, -d / 2 + 0.6, 0x9aa0a4, 12);
    api.cyl(0.27, 0.27, 0.06, -0.5, 1.32, -d / 2 + 0.6, 0xd8c8a8, 12);
    api.box(1.6, 1.5, 0.4, w / 2 - 0.9, 0.75, -d / 2 + 0.4, 0x8a6a44);
    for (var w2 = 0; w2 < 4; w2++) for (var k = 0; k < 3; k++) api.cyl(0.09, 0.09, 0.18, w / 2 - 1.3 + k * 0.4, 0.5 + w2 * 0.32, -d / 2 + 0.4, pick(R, [0xf4f0e6, 0xd8c8a8]), 8);
    api.collide(w / 2 - 0.9, -d / 2 + 0.4, 1.8, 0.6);

    // 左侧调料台 + 吊牌
    api.box(1.2, 0.8, 0.5, -w / 2 + 0.9, 0.4, -d / 2 + 1.4, 0x9a7a52);
    for (var k2 = 0; k2 < 5; k2++) api.cyl(0.07, 0.07, 0.16, -w / 2 + 0.5 + k2 * 0.2, 0.9, -d / 2 + 1.4, pick(R, [0xd06a4a, 0x7fb85a, 0xd9a04a]), 8);
    api.collide(-w / 2 + 0.9, -d / 2 + 1.4, 1.3, 0.6);
    api.text('老 面 馆', 1.6, 0.44, 0, 2.6, -d / 2 + 0.06, 0, { fg: '#5c4a36', bg: '#f0ead6' });
    api.spot('noodle', 0, -d / 2 + 4.2, 1.9, '吃面', api.talk('一碗阳春面，汤清味鲜，葱花浮在面上，趁热吃。'));
    for (var l = 0; l < 2; l++) { api.box(2.2, 0.06, 0.32, -2.2 + l * 4.4, h - 0.05, 0, 0xfff8ea, { basic: true }); api.light(-2.2 + l * 4.4, h - 0.8, 0.5, 0xffecd8, 0.6, 14); }
  }

  // #6382 老布庄 · 布料卷架/裁案/人台
  function buildCloth(spec, api) {
    var w = 10, d = 9, h = 3.2;
    api.room(w, d, h, { floor: 0xb8a078, wall: 0xeae6da, ceil: 0xf8f6f0, skirt: 0x7a6a52 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 后墙布料卷架两层
    for (var lv = 0; lv < 2; lv++) {
      api.box(w - 2.0, 0.06, 0.4, 0, 1.0 + lv * 0.78, -d / 2 + 0.4, 0x7a5a3a);
      for (var k = 0; k < 6; k++) api.cyl(0.12, 0.12, 0.58, -3.6 + k * 1.44, 1.12 + lv * 0.78, -d / 2 + 0.4, pick(R, [0xc85a52, 0x4f7aa8, 0xd9b04a, 0x5f9a7a, 0x8a6ab0, 0xe4e0d6]), 10);
    }
    api.collide(0, -d / 2 + 0.4, w - 1.8, 0.6);

    // 中央裁案
    api.box(2.6, 0.08, 1.1, 0.4, 0.86, -d / 2 + 3.4, 0xa88a5e);
    api.box(0.12, 0.82, 1.0, -0.8, 0.43, -d / 2 + 3.4, 0x6a5a44);
    api.box(0.12, 0.82, 1.0, 1.6, 0.43, -d / 2 + 3.4, 0x6a5a44);
    api.collide(0.4, -d / 2 + 3.4, 2.8, 1.2);
    for (var p = 0; p < 4; p++) api.box(0.7, 0.08, 0.5, -0.1 + p * 0.42, 0.94 + p * 0.07, -d / 2 + 3.4, pick(R, [0xc85a52, 0x4f7aa8, 0xd9b04a, 0x5f9a7a, 0x8a6ab0]));

    // 入口人台 + 线轴盒 + 布样墙
    api.box(0.5, 0.9, 0.28, -w / 2 + 0.9, 0.85, d / 2 - 1.2, 0xe8e4dc);
    api.sph(0.16, -w / 2 + 0.9, 1.45, d / 2 - 1.2, 0xe8e4dc, { sy: 1.15 });
    api.box(0.44, 0.5, 0.24, -w / 2 + 0.9, 0.7, d / 2 - 1.2, pick(R, [0xc85a52, 0x4f7aa8, 0x5f9a7a]));
    api.collide(-w / 2 + 0.9, d / 2 - 1.2, 0.7, 0.5);
    api.box(0.6, 0.16, 0.34, w / 2 - 1.0, 0.2, d / 2 - 1.0, 0x7a6a58);
    for (var t = 0; t < 5; t++) api.cyl(0.05, 0.05, 0.12, w / 2 - 1.22 + t * 0.11, 0.2, d / 2 - 1.0, pick(R, [0xc23a32, 0x2f5a8a, 0xd9b04a, 0x3a6a4a]), 8);
    api.box(0.07, 1.0, 1.8, w / 2 - 0.05, 1.7, 1.2, 0x8a6a52);
    for (var bp = 0; bp < 6; bp++) api.box(0.03, 0.3, 0.26, w / 2 - 0.1, 1.85 - (bp % 2) * 0.36, 0.6 + Math.floor(bp / 2) * 0.5, pick(R, [0xc85a52, 0x4f7aa8, 0xd9b04a, 0x5f9a7a]));
    api.text('老 布 庄', 1.8, 0.44, 0, 2.5, -d / 2 + 0.06, 0, { fg: '#5a4a36', bg: '#f0ead6' });
    api.spot('cloth', 0, -d / 2 + 4.6, 2.0, '看布料', api.talk('一匹匹花布卷在架上，纹路细密，掌柜随手抖开一匹给你看。'));
  }

  // #2586 北区居民楼 · 单元门厅（电梯/信箱/长椅/告示）
  function buildLobby2586(spec, api) {
    var w = 10, d = 7.4, h = 3.5;
    api.room(w, d, h, { floor: 0xd0d4d2, wall: 0xeaece8, ceil: 0xf8f6f0, skirt: 0x8aa0a0 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 后墙双电梯
    for (var e = 0; e < 2; e++) {
      var ex = -0.8 + e * 2.0;
      api.box(1.3, 2.3, 0.16, ex, 1.15, -d / 2 + 0.1, 0x8a949c);
      api.box(1.06, 2.1, 0.06, ex - 0.28, 1.1, -d / 2 + 0.2, pick(R, [0xb8c2c8, 0xc8d0d4, 0xa8b4ba]));
      api.box(1.06, 2.1, 0.06, ex + 0.28, 1.1, -d / 2 + 0.2, pick(R, [0xb4bec4, 0xc0c8cc]));
      api.box(0.36, 0.16, 0.04, ex, 2.5, -d / 2 + 0.22, 0x1e282e);
      api.box(0.16, 0.09, 0.02, ex, 2.5, -d / 2 + 0.25, 0xffb04a, { basic: true });
    }
    api.text('住 户 电 梯', 1.6, 0.24, 0.2, 2.76, -d / 2 + 0.03, 0, { fg: '#f0f0ea', bg: '#3a444c' });
    api.spot('lift', 0.2, -d / 2 + 1.2, 1.9, '按电梯', api.talk('电梯楼层指示灯一跳一跳，轿厢里贴着消防安全须知。'));

    // 左墙信箱
    var mcol = pick(R, [0x7a8a94, 0x8a9a8a, 0x5f7a8a]);
    api.box(0.34, 1.2, 2.0, -w / 2 + 0.24, 1.45, -d / 2 + 1.6, mcol);
    api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.1);
    for (var rr3 = 0; rr3 < 3; rr3++) for (var cc2 = 0; cc2 < 3; cc2++) {
      api.box(0.05, 0.3, 0.5, -w / 2 + 0.43, 1.0 + rr3 * 0.38, -d / 2 + 0.9 + cc2 * 0.6, shade(mcol, 1.15));
      api.box(0.03, 0.06, 0.3, -w / 2 + 0.465, 1.07 + rr3 * 0.38, -d / 2 + 0.9 + cc2 * 0.6, 0xd8b46a);
    }

    // 右墙长椅 + 告示牌
    api.box(1.6, 0.08, 0.46, w / 2 - 1.0, 0.46, d / 2 - 1.0, 0xb08a5e);
    api.box(1.6, 0.42, 0.07, w / 2 - 1.0, 0.76, d / 2 - 1.2, 0xb08a5e);
    api.collide(w / 2 - 1.0, d / 2 - 1.0, 1.7, 0.5);
    api.box(0.07, 0.8, 1.2, w / 2 - 0.05, 1.6, -d / 2 + 1.6, 0x6a8a9a);
    api.box(0.03, 0.64, 1.04, w / 2 - 0.1, 1.6, -d / 2 + 1.6, 0xf4f0e0);
    api.spot('board', w / 2 - 0.9, -d / 2 + 1.6, 1.9, '看告示牌', api.talk('告示牌上是小区改造通知：下周起更换楼道照明。'));
    api.box(0.08, 0.85, 0.3, -w / 2 + 0.08, 1.55, d / 2 - 2.6, 0xc23a32);
    for (var l = 0; l < 2; l++) { api.box(2.6, 0.06, 0.34, -2.4 + l * 4.8, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.4 + l * 4.8, h - 0.8, 0.5, 0xfff4e0, 0.7, 16); }
  }

  // #6383 老酒坊 · 酒坛/木架/柜台酒葫芦
  function buildWine(spec, api) {
    var w = 9, d = 8, h = 3.2;
    api.room(w, d, h, { floor: 0x8a6a4a, wall: 0xe6d8c4, ceil: 0xf8f2e8, skirt: 0x5c4a36 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 前厅酒坛两排
    for (var r = 0; r < 2; r++) for (var k = 0; k < 3; k++) {
      var gx = -w / 2 + 1.3 + k * 2.4, gz = -d / 2 + 2.2 + r * 2.4;
      api.cyl(0.28, 0.34, 0.6, gx, 0.3, gz, 0x9a6a4a, 12);
      api.cyl(0.26, 0.26, 0.08, gx, 0.66, gz, 0xd8c8a8, 12);
      api.box(0.3, 0.1, 0.05, gx, 0.38, gz + 0.3, 0x5c4a36);
      api.collide(gx, gz, 0.7, 0.7);
    }

    // 后墙木货架酒罐
    for (var lv = 0; lv < 2; lv++) {
      api.box(w - 2.0, 0.06, 0.4, 0, 1.0 + lv * 0.78, -d / 2 + 0.4, 0x7a5a3a);
      for (var t = 0; t < 5; t++) api.cyl(0.14, 0.14, 0.28, -3.2 + t * 1.6, 1.16 + lv * 0.78, -d / 2 + 0.4, pick(R, [0x8a5a3a, 0xa87a52, 0xc8a878]), 10);
    }
    api.collide(0, -d / 2 + 0.4, w - 1.8, 0.6);

    // 柜台 + 酒葫芦
    api.box(2.6, 1.0, 0.8, w / 2 - 1.7, 0.5, -d / 2 + 1.6, 0x8a6238);
    api.box(2.7, 0.08, 0.9, w / 2 - 1.7, 1.04, -d / 2 + 1.6, 0xd8c8a8);
    api.collide(w / 2 - 1.7, -d / 2 + 1.6, 2.7, 0.95);
    api.sph(0.16, w / 2 - 2.4, 1.14, -d / 2 + 1.6, 0x6a4a2a);
    api.cyl(0.05, 0.05, 0.1, w / 2 - 2.4, 1.34, -d / 2 + 1.6, 0xd8b46a, 8);
    api.cyl(0.16, 0.16, 0.24, w / 2 - 1.4, 1.16, -d / 2 + 1.6, 0x9a7a52, 10);
    api.spot('desk', w / 2 - 1.7, -d / 2 + 2.6, 2.1, '柜台', api.talk('酒坊掌柜：陈年花雕埋在地下窖里，要打二两尝尝吗？'));

    // 左墙酒缸 + 价签
    api.cyl(0.26, 0.3, 0.5, -w / 2 + 0.7, 0.25, 0.8, 0x8a6a4a, 12);
    api.collide(-w / 2 + 0.7, 0.8, 0.7, 0.7);
    api.box(1.5, 0.7, 0.06, -w / 2 + 1.4, 1.7, -d / 2 + 0.06, 0x6a4a30);
    for (var pr = 0; pr < 3; pr++) api.box(0.8, 0.1, 0.02, -w / 2 + 1.4, 1.95 - pr * 0.2, -d / 2 + 0.1, pick(R, [0xf4e6c0, 0xffd27a, 0xffe9b0]));
    api.text('老 酒 坊', 1.8, 0.44, 1.2, 2.6, -d / 2 + 0.06, 0, { fg: '#5c4a36', bg: '#f0ead6' });
    for (var l = 0; l < 2; l++) { api.box(2.6, 0.06, 0.34, -2.4 + l * 4.8, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.4 + l * 4.8, h - 0.8, 0.5, 0xfff4e0, 0.7, 16); }
  }

  // #6376 老剃头铺 · 镜台/剃头椅/洗头盆
  function buildBarber(spec, api) {
    var w = 8, d = 8, h = 3.1;
    api.room(w, d, h, { floor: 0xb8b0ac, wall: 0xece4ea, ceil: 0xf8f4f8, skirt: 0x8a7a8a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 两侧镜台 + 剃头椅
    for (var t = 0; t < 2; t++) {
      var tz = -d / 2 + 2.2 + t * 2.6;
      api.box(1.6, 1.5, 0.05, -w / 2 + 0.8, 1.5, tz - 0.35, 0xbfd6e2);
      api.box(1.44, 1.34, 0.02, -w / 2 + 0.8, 1.5, tz - 0.38, 0xe8f2f6);
      api.box(1.5, 0.07, 0.4, -w / 2 + 0.8, 0.78, tz, 0x8a6a5a);
      api.cyl(0.1, 0.1, 0.34, -w / 2 + 0.8, 0.36, tz, 0x6a4a3a, 8);
      api.box(0.5, 0.08, 0.5, -w / 2 + 0.8, 0.46, tz, pick(R, [0x5f6a74, 0x8a6a5a, 0x6a7a8a]));
      api.box(0.5, 0.5, 0.1, -w / 2 + 0.8, 0.72, tz - 0.18, 0x7a5a4a);
      api.collide(-w / 2 + 0.8, tz, 1.6, 0.6);
      api.box(1.6, 1.5, 0.05, w / 2 - 0.8, 1.5, tz - 0.35, 0xbfd6e2);
      api.box(1.44, 1.34, 0.02, w / 2 - 0.8, 1.5, tz - 0.38, 0xe8f2f6);
      api.box(1.5, 0.07, 0.4, w / 2 - 0.8, 0.78, tz, 0x8a6a5a);
      api.cyl(0.1, 0.1, 0.34, w / 2 - 0.8, 0.36, tz, 0x6a4a3a, 8);
      api.box(0.5, 0.08, 0.5, w / 2 - 0.8, 0.46, tz, pick(R, [0x6a7a8a, 0x5f6a74, 0x8a6a5a]));
      api.box(0.5, 0.5, 0.1, w / 2 - 0.8, 0.72, tz - 0.18, 0x7a5a4a);
      api.collide(w / 2 - 0.8, tz, 1.6, 0.6);
    }

    // 后墙洗头盆 + 洗头床
    api.box(1.8, 0.3, 0.8, 0, 0.4, -d / 2 + 0.9, 0x7a8a9a);
    api.box(1.8, 0.5, 0.16, 0, 0.7, -d / 2 + 0.55, 0x6a7a8a);
    api.cyl(0.24, 0.12, 0.18, 0, 0.62, -d / 2 + 1.1, 0xd8ecf2, 12);
    api.box(0.06, 0.3, 0.06, 0, 0.78, -d / 2 + 0.85, 0x9aa4a8);
    api.collide(0, -d / 2 + 0.9, 1.9, 0.9);

    // 入口等候凳 + 转灯 + 工具墙
    api.box(1.6, 0.08, 0.45, 0, 0.42, d / 2 - 1.2, 0xa88a8a);
    api.collide(0, d / 2 - 1.2, 1.7, 0.6);
    api.cyl(0.16, 0.16, 1.7, -w / 2 + 0.25, 0.85, d / 2 - 0.6, 0x2f5a8a, 12);
    api.cyl(0.18, 0.12, 0.12, -w / 2 + 0.25, 1.78, d / 2 - 0.6, 0xd8ecf2, 12);
    api.box(0.07, 0.9, 1.2, w / 2 - 0.05, 1.6, 1.9, 0x7a5a4a);
    for (var tp = 0; tp < 5; tp++) api.box(0.03, 0.18, 0.06, w / 2 - 0.09, 1.75 - (tp % 2) * 0.3, 1.55 + tp * 0.2, 0x2a2a2a);
    api.text('老 剃 头 铺', 2.0, 0.44, 0, 2.6, -d / 2 + 0.06, 0, { fg: '#6a4a5a', bg: '#f8eef2' });
    api.spot('wait', 0, d / 2 - 1.9, 1.9, '等候区', api.talk('老师傅的剃刀磨得锃亮，椅子一转，围布一抖，就该你了。'));
  }

  // #2573 鲜果水果店 · 果蔬货架/冷藏柜/堆头
  function buildFruit(spec, api) {
    var w = 11, d = 9, h = 3.5;
    api.room(w, d, h, { floor: 0xb08a5e, wall: 0xeef2e4, ceil: 0xf8f6ee, skirt: 0x7a5a3a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 两排果蔬货架
    for (var s = 0; s < 2; s++) {
      var sx = s ? w / 2 - 1.6 : -w / 2 + 1.6, sz = -d / 2 + 2.6;
      for (var lv = 0; lv < 3; lv++) api.box(2.4, 0.06, 0.7, sx, 0.55 + lv * 0.7, sz, 0xb08a5a);
      api.box(0.08, 1.95, 0.7, sx - 1.16, 0.95, sz, 0x8a6a44);
      api.box(0.08, 1.95, 0.7, sx + 1.16, 0.95, sz, 0x8a6a44);
      for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 6; k++) {
        if (R() < 0.16) continue;
        api.box(0.22, 0.2, 0.24, sx - 0.95 + k * 0.36, 0.6 + lv2 * 0.7, sz, pick(R, [0xd95a4a, 0xe8a83a, 0x6f9a4a, 0xc87a9a, 0xd8c04a]));
      }
      api.collide(sx, sz, 2.5, 0.8);
    }

    // 后墙冷藏柜
    api.box(1.9, 2.2, 0.8, 0, 1.1, -d / 2 + 1.0, 0x8fb4bc);
    api.box(1.66, 1.96, 0.06, 0, 1.1, -d / 2 + 0.7, 0xd8ecf2);
    for (var lv3 = 0; lv3 < 3; lv3++) api.box(1.6, 0.05, 0.3, 0, 0.55 + lv3 * 0.6, -d / 2 + 0.76, 0xb8d2d8);
    for (var pk = 0; pk < 7; pk++) api.box(0.16, 0.22, 0.18, -0.6 + pk * 0.2, 0.6 + (pk % 3) * 0.6, -d / 2 + 0.76, pick(R, [0xf0e6c8, 0xe8f0d8, 0xf2d8d8, 0xd8ecf2]));
    api.collide(0, -d / 2 + 1.0, 2.0, 0.9);

    // 收银台 + 入口堆头 + 篮架
    api.box(2.8, 1.0, 0.8, -1.4, 0.5, -d / 2 + 2.2, 0x5f8a5a);
    api.box(2.9, 0.08, 0.9, -1.4, 1.04, -d / 2 + 2.2, 0xe8f0dc);
    api.collide(-1.4, -d / 2 + 2.2, 2.9, 0.95);
    api.text('鲜果水果店', 2.4, 0.5, -1.4, 2.5, -d / 2 + 1.3, 0, { fg: '#f4f0e0' });
    api.spot('desk', -1.4, -d / 2 + 3.2, 2.1, '收银台', api.talk('水果店：今早上好苹果刚到，橙子是昨天进的，挑新鲜的称。'));
    for (var p = 0; p < 2; p++) {
      var px = 0.9 + p * 1.6, pz = d / 2 - 1.5;
      api.box(1.2, 0.36, 0.7, px, 0.18, pz, 0x9a7a52);
      for (var f = 0; f < 6; f++) api.box(0.18, 0.16, 0.2, px - 0.42 + f * 0.17, 0.4, pz, pick(R, [0xd95a4a, 0xe8a83a, 0x6f9a4a, 0xc87a9a]));
      api.collide(px, pz, 1.3, 0.8);
    }
    api.cyl(0.16, 0.12, 0.40, w / 2 - 0.8, 0.2, -d / 2 + 0.6, 0x4f7a6a, 10);
    for (var b = 0; b < 3; b++) api.box(0.42, 0.2, 0.3, w / 2 - 0.8, 0.4 + b * 0.22, -d / 2 + 0.6, pick(R, [0xd86a5a, 0x6a8aa8, 0xd9b04a]));
    for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.34, -3.8 + l * 3.8, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-3.8 + l * 3.8, h - 0.8, 0.5, 0xfff4e0, 0.7, 16); }
  }

  // #6379 老补鞋铺 · 修鞋凳/线轴柜/鞋架
  function buildShoe(spec, api) {
    var w = 7, d = 8.5, h = 3.0;
    api.room(w, d, h, { floor: 0x8a7a5e, wall: 0xe8e2d2, ceil: 0xf8f4ec, skirt: 0x5a5a52 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 后墙修鞋工作台
    api.box(w - 1.4, 0.08, 0.7, 0, 0.8, -d / 2 + 0.7, 0x8a7256);
    api.box(0.1, 0.76, 0.64, -w / 2 + 0.7, 0.38, -d / 2 + 0.7, 0x5a5a58);
    api.box(0.1, 0.76, 0.64, w / 2 - 0.7, 0.38, -d / 2 + 0.7, 0x5a5a58);
    api.collide(0, -d / 2 + 0.7, w - 1.2, 0.8);
    // 修鞋凳 + 楦头 + 锥子线
    api.box(0.5, 0.06, 0.5, -0.6, 0.42, -d / 2 + 0.7, 0x6a6a6a);
    api.cyl(0.08, 0.08, 0.4, -0.6, 0.2, -d / 2 + 0.7, 0x4a4a4a, 8);
    api.box(0.3, 0.16, 0.18, 0.3, 0.92, -d / 2 + 0.7, 0x9aa4a8);
    for (var j = 0; j < 5; j++) api.box(0.08, 0.06, 0.1, 0.12 + j * 0.1, 1.0, -d / 2 + 0.7, pick(R, [0xc8c2b4, 0xd8b46a, 0x8a9a9a]));

    // 左墙线轴柜
    api.box(0.7, 1.6, 1.3, -w / 2 + 0.4, 0.8, 0.6, 0x7a6a52);
    for (var dr = 0; dr < 4; dr++) for (var dc = 0; dc < 2; dc++) {
      api.box(0.26, 0.28, 0.46, -w / 2 + 0.24 + dc * 0.32, 0.34 + dr * 0.34, 0.6, shade(0x7a6a52, 1.12));
      api.cyl(0.05, 0.05, 0.1, -w / 2 + 0.24 + dc * 0.32, 0.34 + dr * 0.34, 0.86, pick(R, [0xc23a32, 0x2f5a8a, 0xd9b04a, 0x3a6a4a]), 8);
    }
    api.collide(-w / 2 + 0.4, 0.6, 0.8, 1.4);

    // 右墙鞋架（待修/修好）
    api.box(1.5, 1.7, 0.5, w / 2 - 0.85, 0.85, -d / 2 + 0.5, 0x6a5a44);
    for (var lv = 0; lv < 3; lv++) {
      api.box(1.4, 0.05, 0.3, w / 2 - 0.85, 0.5 + lv * 0.55, -d / 2 + 0.3, 0x8a7a5e);
      for (var k2 = 0; k2 < 3; k2++) api.box(0.26, 0.14, 0.16, w / 2 - 1.3 + k2 * 0.45, 0.6 + lv * 0.55, -d / 2 + 0.3, pick(R, [0x4a4a4a, 0x6a5a44, 0x8a6a44, 0x3a3a3a]));
    }
    api.collide(w / 2 - 0.85, -d / 2 + 0.5, 1.6, 0.7);

    // 入口皮料卷 + 工具墙 + 招牌
    api.box(0.6, 0.3, 0.5, 0, 0.15, d / 2 - 1.2, 0x9a7a52);
    api.collide(0, d / 2 - 1.2, 0.7, 0.6);
    api.box(0.07, 0.9, 1.2, -w / 2 + 0.05, 1.6, 1.9, 0x5a5a52);
    for (var tp = 0; tp < 5; tp++) api.box(0.03, 0.18, 0.06, -w / 2 + 0.09, 1.75 - (tp % 2) * 0.3, 1.55 + tp * 0.2, 0x2a2a2a);
    api.text('老 补 鞋 铺', 1.8, 0.44, 0, 2.5, -d / 2 + 0.06, 0, { fg: '#3a3a32', bg: '#f0ead6' });
    api.spot('shoe', 0, -d / 2 + 1.8, 1.9, '看看鞋子', api.talk('鞋架上一排排旧鞋擦得干干净净，针线在皮料上翻飞。'));
  }

  // #6318 老粮店 · 米面袋垛/柜台木秤/粮囤
  function buildRice(spec, api) {
    var w = 8, d = 8.5, h = 3.2;
    api.room(w, d, h, { floor: 0xc8a878, wall: 0xeef0e6, ceil: 0xf8f6ee, skirt: 0x7a5a3a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 两排米面袋垛
    for (var s = 0; s < 2; s++) {
      var sx = -w / 2 + 1.3, sz = -d / 2 + 2.0 + s * 2.8;
      for (var lv = 0; lv < 2; lv++) for (var k = 0; k < 3; k++) {
        if (R() < 0.15) continue;
        api.box(0.34, 0.38, 0.36, sx - 0.4 + k * 0.4, 0.5 + lv * 0.6, sz, pick(R, [0xe8dcc0, 0xd8c898, 0xf0ead6]));
      }
      api.collide(sx, sz, 1.5, 0.9);
    }

    // 后墙柜台 + 木秤 + 斗子
    api.box(2.6, 1.0, 0.8, 1.0, 0.5, -d / 2 + 1.2, 0x8a6238);
    api.box(2.7, 0.08, 0.9, 1.0, 1.04, -d / 2 + 1.2, 0xd8c8a8);
    api.collide(1.0, -d / 2 + 1.2, 2.7, 0.95);
    api.box(0.3, 0.16, 0.22, 0.3, 1.14, -d / 2 + 1.2, 0xc8a83a);
    api.cyl(0.05, 0.1, 0.12, 0.3, 1.28, -d / 2 + 1.2, 0xd8b46a, 8);
    api.box(0.4, 0.3, 0.34, 1.8, 1.14, -d / 2 + 1.2, 0xd8b46a);
    api.spot('desk', 1.0, -d / 2 + 2.2, 2.1, '柜台', api.talk('粮店掌柜：新米刚脱壳，尝一口就知道香不香，米要压平了再斗。'));

    // 左墙粮囤木桶 + 价目牌
    for (var b = 0; b < 3; b++) api.cyl(0.24, 0.28, 0.22, -w / 2 + 0.7, 0.22 + b * 0.3, 0.8, 0x9a7a52, 12);
    api.collide(-w / 2 + 0.7, 0.8, 0.7, 0.7);
    api.box(1.4, 0.7, 0.06, -w / 2 + 1.4, 1.7, -d / 2 + 0.06, 0x6a4a30);
    for (var pr = 0; pr < 3; pr++) api.box(0.8, 0.1, 0.02, -w / 2 + 1.4, 1.95 - pr * 0.2, -d / 2 + 0.1, pick(R, [0xf4e6c0, 0xffd27a, 0xffe9b0]));
    api.text('老 粮 店', 1.8, 0.44, 0, 2.6, -d / 2 + 0.06, 0, { fg: '#5c4a36', bg: '#f0ead6' });
    for (var l = 0; l < 2; l++) { api.box(2.6, 0.06, 0.34, -2.4 + l * 4.8, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.4 + l * 4.8, h - 0.8, 0.5, 0xfff4e0, 0.7, 16); }
  }

  // #6311 老豆腐坊 · 木盘豆腐/石磨/豆浆桶
  function buildTofu(spec, api) {
    var w = 8.5, d = 9, h = 3.1;
    api.room(w, d, h, { floor: 0xa89a72, wall: 0xe8ecd8, ceil: 0xf8f6ec, skirt: 0x7a6a4a });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    var R = rngFor(api);

    // 两排豆腐木盘
    for (var s = 0; s < 2; s++) {
      var sx = -w / 2 + 1.4, sz = -d / 2 + 2.2 + s * 2.8;
      api.box(2.0, 0.08, 0.7, sx, 0.5, sz, 0x8a6a44);
      for (var k = 0; k < 5; k++) api.box(0.3, 0.18, 0.26, sx - 0.72 + k * 0.36, 0.64, sz, pick(R, [0xf4f0e4, 0xe8e0cc, 0xf0ead8]));
      api.collide(sx, sz, 2.1, 0.85);
    }

    // 后墙石磨 + 豆浆桶
    api.cyl(0.42, 0.34, 0.68, -0.6, 0.34, -d / 2 + 0.8, 0x9a9a9a, 14);
    api.cyl(0.36, 0.12, 0.12, -0.6, 0.72, -d / 2 + 0.8, 0xb0b0b0, 14);
    api.box(0.06, 0.5, 0.06, -0.6, 1.0, -d / 2 + 0.8, 0x6a6a6a);
    api.collide(-0.6, -d / 2 + 0.8, 1.0, 0.9);
    api.cyl(0.26, 0.3, 0.52, 1.0, 0.26, -d / 2 + 0.8, 0x8a6a4a, 12);
    api.cyl(0.22, 0.08, 0.18, 1.0, 0.58, -d / 2 + 0.8, 0xd8c8a8, 12);
    api.collide(1.0, -d / 2 + 0.8, 0.7, 0.7);
    api.spot('mill', 0, -d / 2 + 1.8, 1.9, '石磨', api.talk('石磨缓缓转着，黄豆磨成白浆，豆浆桶里热气腾腾。'));

    // 右墙案板 + 井台水桶
    api.box(1.6, 0.08, 0.7, w / 2 - 1.0, 0.82, -d / 2 + 2.4, 0xa88a5e);
    api.box(0.1, 0.78, 0.64, w / 2 - 1.6, 0.39, -d / 2 + 2.4, 0x6a5a44);
    api.box(0.1, 0.78, 0.64, w / 2 - 0.4, 0.39, -d / 2 + 2.4, 0x6a5a44);
    api.collide(w / 2 - 1.0, -d / 2 + 2.4, 1.8, 0.8);
    api.cyl(0.22, 0.26, 0.26, 0, 0.13, d / 2 - 1.2, 0x9a7a52, 12);
    api.cyl(0.18, 0.2, 0.20, -0.4, 0.1, d / 2 - 1.2, 0x8a6a4a, 12);
    api.collide(0, d / 2 - 1.2, 0.9, 0.6);
    api.text('老 豆 腐 坊', 1.8, 0.44, 0, 2.5, -d / 2 + 0.06, 0, { fg: '#5c5a36', bg: '#f0ead6' });
    for (var l = 0; l < 2; l++) { api.box(2.4, 0.06, 0.32, -2.2 + l * 4.4, h - 0.05, 0, 0xfff8ea, { basic: true }); api.light(-2.2 + l * 4.4, h - 0.8, 0.5, 0xfff4e0, 0.7, 15); }
  }

  // ================= 注册本批次楼栋 =================
  RB.register({
    id: 'W03',
    buildings: [
      {
        id: 'b2549', x: -286.5, z: 363.7, doorSide: 'S',
        name: '河马先生生鲜',
        wall: 0xeef2e4, trim: 0xd8e0cc, frame: 0x4f6a5a, door: 0x6a8a5a,
        rooms: ['w03_marketWin', 'pantry', 'kitchen', 'dining'],
        interior: { name: '河马先生生鲜超市', build: buildMarket }
      },
      {
        id: 'b2550', x: -270.3, z: 365.0, doorSide: 'S',
        name: '西家属院老楼',
        wall: 0xece4d4, trim: 0xd6c9b2, frame: 0x5a6a74, door: 0x7a5236,
        rooms: ['bedroom', 'kidRoom', 'elderRoom', 'livingTV'],
        interior: { name: '家属院单元门厅', build: buildOldUnit }
      },
      {
        id: 'b2575', x: -292.9, z: 345.8, doorSide: 'S',
        name: '暖阳药店',
        wall: 0xeaf2f0, trim: 0xd4e2de, frame: 0x4a6a72, door: 0x5a8a80,
        rooms: ['w03_pharmWin', 'clinicRoom', 'dutyRoom', 'bathroom'],
        interior: { name: '药铺门厅', build: buildPharmacy }
      },
      {
        id: 'b2557', x: -259.1, z: 366.1, doorSide: 'E',
        name: '巷口美发厅',
        wall: 0xf2e8ec, trim: 0xe2d2da, frame: 0x6a5a74, door: 0x8a6a8a,
        rooms: ['w03_salonWin', 'bathroom', 'musicRoom', 'bedroom'],
        interior: { name: '美发厅镜台厅', build: buildSalon }
      },
      {
        id: 'b2548', x: -301.6, z: 365.1, doorSide: 'S',
        name: '新家属楼',
        wall: 0xe8ecec, trim: 0xd2d8d8, frame: 0x4f5f6a, door: 0x5f7a8a,
        rooms: ['livingSofa', 'study', 'wardrobe', 'homeOffice'],
        interior: { name: '现代单元门厅', build: buildModernUnit }
      },
      {
        id: 'b6314', x: -255.3, z: 345.9, doorSide: 'W',
        name: '老茶馆',
        wall: 0xeadfc8, trim: 0xd4c4a4, frame: 0x5c4a36, door: 0x7a5236,
        rooms: ['w03_teaWin', 'teaRoom', 'elderRoom', 'dining'],
        interior: { name: '老茶馆厅堂', build: buildTeaHouse }
      },
      {
        id: 'b6315', x: -249.2, z: 364.4, doorSide: 'W',
        name: '老裁缝铺',
        wall: 0xe6e0d2, trim: 0xd0c8b4, frame: 0x5a5a52, door: 0x6a5a44,
        rooms: ['w03_tailorWin', 'study', 'wardrobe', 'kidRoom'],
        interior: { name: '裁缝铺作坊', build: buildTailor }
      },
      {
        id: 'b6313', x: -256.0, z: 336.5, doorSide: 'W',
        name: '老修表铺',
        wall: 0xe2dcc8, trim: 0xccbfa0, frame: 0x4a4a42, door: 0x5a4a36,
        rooms: ['w03_watchWin', 'study', 'officeDesk', 'storage'],
        interior: { name: '修表匠作坊', build: buildWatchShop }
      },
      {
        id: 'b6316', x: -254.6, z: 379.2, doorSide: 'W',
        name: '老酱园杂货铺',
        wall: 0xe8dcc4, trim: 0xd2c2a2, frame: 0x5c4a36, door: 0x7a5236,
        rooms: ['w03_sauceWin', 'pantry', 'kitchen', 'storage'],
        interior: { name: '酱园铺面', build: buildSauceShop }
      },
      {
        id: 'b2574', x: -309.3, z: 345.0, doorSide: 'S',
        name: '晨光文具书店',
        wall: 0xeef0e6, trim: 0xd8dcc8, frame: 0x5a6a5a, door: 0x6a8a6a,
        rooms: ['w03_stationWin', 'libraryRoom', 'study', 'officeDesk'],
        interior: { name: '文具书店门厅', build: buildStation }
      },
      {
        id: 'b2547', x: -315.1, z: 364.8, doorSide: 'S',
        name: '惠民粮油店',
        wall: 0xeef0e2, trim: 0xd4c8a8, frame: 0x6a5a3a, door: 0x8a6238,
        rooms: ['w03_grainWin', 'pantry', 'kitchen', 'dining'],
        interior: { name: '粮油店铺面', build: buildGrain }
      },
      {
        id: 'b2587', x: -286.3, z: 394.2, doorSide: 'N',
        name: '家乐便利铺',
        wall: 0xeef2f0, trim: 0xd2dcd8, frame: 0x4f6a72, door: 0x5f8a8a,
        rooms: ['w03_martWin', 'kitchen', 'dining', 'pantry'],
        interior: { name: '便利铺门厅', build: buildMart }
      },
      {
        id: 'b2588', x: -272.7, z: 395.3, doorSide: 'N',
        name: '北家属院楼',
        wall: 0xece4d4, trim: 0xd6c9b2, frame: 0x5a6a74, door: 0x7a5236,
        rooms: ['bedroom', 'elderRoom', 'livingTV', 'kitchen'],
        interior: { name: '家属院单元门厅', build: buildLobby2588 }
      },
      {
        id: 'b2556', x: -269.7, z: 321.0, doorSide: 'E',
        name: '一口香小吃',
        wall: 0xf2e8dc, trim: 0xe0d0b8, frame: 0x6a5238, door: 0x8a5a3a,
        rooms: ['w03_snackWin', 'kitchen', 'dining', 'pantry'],
        interior: { name: '小吃铺灶间', build: buildSnack }
      },
      {
        id: 'b6317', x: -255.2, z: 390.0, doorSide: 'W',
        name: '老竹器铺',
        wall: 0xece8d8, trim: 0xd2c6a8, frame: 0x5c4a36, door: 0x7a5a3a,
        rooms: ['w03_bambooWin', 'study', 'storage', 'wardrobe'],
        interior: { name: '竹器作坊', build: buildBamboo }
      },
      {
        id: 'b2580', x: -287.6, z: 318.6, doorSide: 'E',
        name: '东家属院楼',
        wall: 0xe8ece6, trim: 0xd2d8cc, frame: 0x4f5f6a, door: 0x6a7a6a,
        rooms: ['livingSofa', 'bedroom', 'study', 'homeOffice'],
        interior: { name: '单元门厅', build: buildLobby2580 }
      },
      {
        id: 'b6312', x: -254.8, z: 324.5, doorSide: 'W',
        name: '老面馆',
        wall: 0xe8e0d0, trim: 0xd0c2a2, frame: 0x5c4a36, door: 0x7a5236,
        rooms: ['w03_noodleWin', 'kitchen', 'dining', 'pantry'],
        interior: { name: '面馆厅堂', build: buildNoodle }
      },
      {
        id: 'b6382', x: -237.4, z: 355.0, doorSide: 'W',
        name: '老布庄',
        wall: 0xeae6da, trim: 0xd2cab2, frame: 0x5a5a52, door: 0x6a5a44,
        rooms: ['w03_clothWin', 'wardrobe', 'study', 'kidRoom'],
        interior: { name: '布庄作坊', build: buildCloth }
      },
      {
        id: 'b2586', x: -302.5, z: 394.3, doorSide: 'N',
        name: '北区居民楼',
        wall: 0xeaece8, trim: 0xd4d8d2, frame: 0x4f5f6a, door: 0x5f7a8a,
        rooms: ['livingSofa', 'bedroom', 'elderRoom', 'kitchen'],
        interior: { name: '居民楼门厅', build: buildLobby2586 }
      },
      {
        id: 'b6383', x: -237.0, z: 367.6, doorSide: 'W',
        name: '老酒坊',
        wall: 0xe6d8c4, trim: 0xd0c0a0, frame: 0x5c4a36, door: 0x7a5236,
        rooms: ['w03_wineWin', 'pantry', 'storage', 'kitchen'],
        interior: { name: '酒坊铺面', build: buildWine }
      },
      {
        id: 'b6376', x: -237.8, z: 341.2, doorSide: 'N',
        name: '老剃头铺',
        wall: 0xece4ea, trim: 0xd8ccd4, frame: 0x6a5a74, door: 0x8a6a8a,
        rooms: ['w03_barberWin', 'bathroom', 'musicRoom', 'bedroom'],
        interior: { name: '剃头铺镜厅', build: buildBarber }
      },
      {
        id: 'b2573', x: -324.6, z: 345.8, doorSide: 'S',
        name: '鲜果水果店',
        wall: 0xeef2e4, trim: 0xd8e0c8, frame: 0x4f6a5a, door: 0x6a8a5a,
        rooms: ['w03_fruitWin', 'pantry', 'kitchen', 'dining'],
        interior: { name: '水果店铺面', build: buildFruit }
      },
      {
        id: 'b6379', x: -240.2, z: 385.6, doorSide: 'S',
        name: '老补鞋铺',
        wall: 0xe8e2d2, trim: 0xd0c4a8, frame: 0x5a5a52, door: 0x6a5a44,
        rooms: ['w03_shoeWin', 'storage', 'study', 'workshop'],
        interior: { name: '修鞋作坊', build: buildShoe }
      },
      {
        id: 'b6318', x: -255.6, z: 399.9, doorSide: 'W',
        name: '老粮店',
        wall: 0xeef0e6, trim: 0xd6cba8, frame: 0x6a5a3a, door: 0x8a6238,
        rooms: ['w03_riceWin', 'pantry', 'storage', 'kitchen'],
        interior: { name: '粮店铺面', build: buildRice }
      },
      {
        id: 'b6311', x: -254.3, z: 312.9, doorSide: 'W',
        name: '老豆腐坊',
        wall: 0xe8ecd8, trim: 0xd2d8b8, frame: 0x5c5a36, door: 0x7a6238,
        rooms: ['w03_tofuWin', 'kitchen', 'pantry', 'dining'],
        interior: { name: '豆腐坊作坊', build: buildTofu }
      }
    ]
  });
})();
