/* 小方趣生活 · R22 真实楼宇 · 内置房间原型库（窗内陈设 + 门厅 + 店面橱窗）
 * 房间原型签名：function(W, rng, c)
 *   W   = 房间写入器（核心 realbld.js 的 Sink）：局部坐标 x∈[-w/2,w/2]（左右），y∈[0,h]（0=地面，向上），z∈[0,d]（0=窗玻璃面，d=后墙）
 *         W.w / W.h / W.d = 房间尺寸（约 2.5 × 3.6 × 1.5~1.9，透过窗能看到 x∈[-1,1]、y∈[0.95,~2.9] 的中央区）
 *         W.box(w,h,d, lx,ly,lz, color, ry?)     盒子（ly 是中心高度）
 *         W.cyl(r, h, lx, ly, lz, color, seg?, rt?)  竖直棱柱
 *         W.quad(四角数组, 朝向提示, color)         任意平面
 *         W.cell(wallCol, floorCol, ceilCol, opt?)  铺房间壳（地面/天花/后墙/两墙/踢脚线/顶灯）
 *   rng = 确定性随机数函数；c = { w,h,d, rec, side, floor, col, key, winY0, winY1 }
 * 子代理可用 XF.bld.room('自定义key', fn) 追加新原型，再用 mod.buildings[].rooms 引用。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var RB = XF.bld; if (!RB) return;
  var S = RB.shade, Mx = RB.mix, shade = RB.shade;

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }
  function rr(rng, a, b) { return a + (b - a) * rng(); }

  // ---------- 通用小家具（房间局部坐标） ----------
  function rug(W, x, z, w, d, col) { W.quad([[x - w / 2, 0.015, z - d / 2], [x + w / 2, 0.015, z - d / 2], [x + w / 2, 0.015, z + d / 2], [x - w / 2, 0.015, z + d / 2]], [0, 1, 0], col); }
  function table(W, x, z, w, d, h, col) {
    W.box(w, 0.06, d, x, h, z, col);
    var lx = w / 2 - 0.07, lz = d / 2 - 0.07;
    W.box(0.07, h, 0.07, x - lx, h / 2, z - lz, S(col, 0.8)); W.box(0.07, h, 0.07, x + lx, h / 2, z - lz, S(col, 0.8));
    W.box(0.07, h, 0.07, x - lx, h / 2, z + lz, S(col, 0.8)); W.box(0.07, h, 0.07, x + lx, h / 2, z + lz, S(col, 0.8));
  }
  function chair(W, x, z, ry, col) {
    W.box(0.42, 0.06, 0.42, x, 0.46, z, col, ry);
    W.box(0.42, 0.5, 0.06, x, 0.72, z - 0.18, S(col, 0.9), ry);
    W.box(0.05, 0.44, 0.05, x - 0.17, 0.22, z - 0.16, 0x444444); W.box(0.05, 0.44, 0.05, x + 0.17, 0.22, z - 0.16, 0x444444);
    W.box(0.05, 0.44, 0.05, x - 0.17, 0.22, z + 0.16, 0x444444); W.box(0.05, 0.44, 0.05, x + 0.17, 0.22, z + 0.16, 0x444444);
  }
  function sofa(W, x, z, w, ry, col) {
    // 面朝 +z 的三人沙发（ry=0），放好后整体绕 y 转 ry
    var cs = Math.cos(ry), sn = Math.sin(ry);
    function P(lx, lz) { return [x + lx * cs + lz * sn, z - lx * sn + lz * cs]; }
    var p;
    p = P(0, 0); W.box(w, 0.4, 0.78, p[0], 0.22, p[1], S(col, 0.88), ry);            // 座体
    p = P(0, 0); W.box(w - 0.08, 0.14, 0.66, p[0], 0.49, p[1], col, ry);            // 坐垫
    p = P(0, -0.33); W.box(w, 0.62, 0.16, p[0], 0.66, p[1], S(col, 0.8), ry);       // 靠背
    p = P(-w / 2 + 0.09, 0); W.box(0.16, 0.52, 0.78, p[0], 0.4, p[1], S(col, 0.82), ry);
    p = P(w / 2 - 0.09, 0); W.box(0.16, 0.52, 0.78, p[0], 0.4, p[1], S(col, 0.82), ry);
    p = P(-w / 2 + 0.42, 0.05); W.box(0.34, 0.26, 0.1, p[0], 0.72, p[1], pick(rng_, ['0xe8b28a', '0xa9c4d8', '0xd9a7b0', '0xc8d3a2']), ry); // 靠枕
  }
  var rng_ = function () { return 0.5; };
  function plant(W, x, z, s, potCol) {
    s = s || 1;
    W.cyl(0.16 * s, 0.3 * s, x, 0, z, potCol || 0xb0694a, 8);
    W.cyl(0.06 * s, 0.42 * s, x, 0.3 * s, z, 0x4b7a3e, 6);
    W.box(0.5 * s, 0.34 * s, 0.5 * s, x, 0.86 * s, z, 0x5d9a50);
    W.box(0.34 * s, 0.26 * s, 0.34 * s, x + 0.1 * s, 1.14 * s, z - 0.05 * s, 0x6cae5a);
    W.box(0.3 * s, 0.22 * s, 0.3 * s, x - 0.14 * s, 0.72 * s, z + 0.08 * s, 0x4f8c46);
  }
  function tallPlant(W, x, z) { plant(W, x, z, 1.25, 0x8d8f8c); }
  function floorLamp(W, x, z, col) {
    W.cyl(0.18, 0.03, x, 0, z, 0x3a3a3a, 8);
    W.cyl(0.025, 1.35, x, 0.03, z, 0x555555, 6);
    W.box(0.32, 0.26, 0.32, x, 1.48, z, col || 0xfff0c4);
  }
  function bed(W, x, z, w, l, col, ry) {
    ry = ry || 0; var cs = Math.cos(ry), sn = Math.sin(ry);
    function P(lx, lz) { return [x + lx * cs + lz * sn, z - lx * sn + lz * cs]; }
    var p;
    p = P(0, 0); W.box(w, 0.26, l, p[0], 0.2, p[1], 0x8a6a4c, ry);                  // 床架
    p = P(0, 0); W.box(w - 0.06, 0.16, l - 0.08, p[0], 0.42, p[1], 0xf3eee2, ry);  // 床垫
    p = P(0, -l * 0.18); W.box(w - 0.04, 0.14, l * 0.58, p[0], 0.52, p[1], col, ry);  // 被子
    p = P(-w * 0.24, l * 0.36); W.box(w * 0.36, 0.12, 0.3, p[0], 0.55, p[1], 0xffffff, ry);
    p = P(0, -l / 2 + 0.04); W.box(w + 0.06, 0.75, 0.07, p[0], 0.55, p[1], 0x7a5a3c, ry); // 床头板
  }
  function nightstand(W, x, z, col, lampCol) {
    W.box(0.46, 0.5, 0.42, x, 0.25, z, col || 0x9a7a58);
    W.box(0.38, 0.03, 0.03, x, 0.34, z + 0.215, 0xd8c08a);
    if (lampCol !== 0) { W.cyl(0.08, 0.16, x, 0.5, z, lampCol || 0xffe2a0, 8); W.cyl(0.05, 0.1, x, 0.66, z, 0x6a5a4a, 6); }
  }
  function wardrobe(W, x, z, w, h, col) {
    W.box(w, h, 0.5, x, h / 2, z, col);
    W.box(0.03, h - 0.1, 0.02, x, h / 2, z + 0.26, S(col, 0.7));
    W.box(0.04, 0.2, 0.04, x - 0.08, h * 0.52, z + 0.27, 0xd8c08a); W.box(0.04, 0.2, 0.04, x + 0.08, h * 0.52, z + 0.27, 0xd8c08a);
  }
  function bookshelf(W, x, z, w, h, col, rng) {
    W.box(w, h, 0.28, x, h / 2, z, col || 0x8a6a48);
    var rows = Math.min(3, Math.max(2, Math.floor(h / 0.5)));
    for (var r = 0; r < rows; r++) {
      var yy = 0.14 + r * (h - 0.3) / rows;
      W.box(w - 0.08, 0.035, 0.24, x, yy, z + 0.03, S(col || 0x8a6a48, 0.76));
      var bw = (w - 0.16) / 3;
      for (var k = 0; k < 3; k++) {
        var bh = 0.24 + rng() * 0.14;
        W.box(bw - 0.02, bh, 0.18, x - (w - 0.16) / 2 + bw * (k + 0.5), yy + 0.02 + bh / 2, z + 0.05, pick(rng, [0xc25b4a, 0x3f7aa0, 0xd9a23f, 0x5a9a6a, 0x8a5aa0, 0xd0d0c4, 0x3a5a7a, 0xe0e4e8, 0xb0423a, 0x2f6a64]));
      }
    }
  }
  function picture(W, x, y, col, w, h) {
    w = w || 0.5; h = h || 0.42;
    W.box(w + 0.07, h + 0.07, 0.04, x, y, W.d - 0.03, 0x6b4a2f);
    W.box(w, h, 0.05, x, y, W.d - 0.04, col || pick(rng_, [0x8fb3c9, 0xd9a980, 0xa9c4a2, 0xd6b8c8]));
  }
  function tvOnWall(W, x, y, col) {
    W.box(1.15, 0.68, 0.07, x, y, W.d - 0.08, 0x1e2428);
    W.box(1.05, 0.58, 0.02, x, y, W.d - 0.115, col || 0x3f6e8c);
    W.box(1.5, 0.42, 0.32, x, 0.21, W.d - 0.2, 0x8a7256);           // 电视柜
    W.box(0.3, 0.1, 0.16, x - 0.4, 0.47, W.d - 0.2, 0x333638);      // 机顶盒
  }
  function boxesStack(W, x, z, n, rng) {
    for (var i = 0; i < n; i++) {
      var s = 0.3 + rng() * 0.16;
      W.box(s, s * 0.8, s, x + (rng() - 0.5) * 0.5, 0.14 + i * 0.3, z + (rng() - 0.5) * 0.25, pick(rng, [0xc2a172, 0xb99462, 0xd0b284, 0xa98a5c]), (rng() - 0.5) * 0.4);
    }
  }
  function wallPanel(W, x, y, w, h, col) { W.box(w, h, 0.05, x, y, W.d - 0.04, col); }
  function hangingLamp(W, x, z, y, col, r) {
    W.cyl(0.012, W.h - y, x, y, z, 0x333333, 5);
    W.cyl(r || 0.2, 0.2, x, y - 0.2, z, col || 0xffe2a8, 8, 0.06);
  }
  function screenDesk(W, x, z, col, dual) {
    table(W, x, z, 1.3, 0.62, 0.76, col || 0xb08a5e);
    chair(W, x, z - 0.55, 0, 0x3f4a55);
    W.box(0.56, 0.36, 0.04, x, 1.06, z + 0.08, 0x20262a);
    W.box(0.5, 0.3, 0.02, x, 1.06, z + 0.055, 0x5fa3c8);
    if (dual) { W.box(0.46, 0.32, 0.04, x + 0.62, 1.03, z + 0.1, 0x20262a); W.box(0.4, 0.26, 0.02, x + 0.62, 1.03, z + 0.075, 0x7ab6d0); }
    W.box(0.5, 0.03, 0.18, x, 0.795, z - 0.02, 0xe8e8e2);
  }

  // ================= 窗内房间原型（住宅/商住/老城/办公/学校/医疗/工业） =================
  var R = {};

  R.livingSofa = function (W, rng) {
    var wc = pick(rng, [0xf1e7d2, 0xefe3cc, 0xe9e4d8, 0xf2e6d6]), fc = pick(rng, [0xc8a271, 0xb98f63, 0xcfc7b8]);
    W.cell(wc, fc, 0xf8f6ef);
    rug(W, 0, W.d * 0.52, Math.min(W.w - 0.5, 1.9), W.d * 0.55, pick(rng, [0xb85c4a, 0x4f7a9a, 0xc9a04a, 0x6f8f6a]));
    var sc = pick(rng, [0x5f84a8, 0x9a6a54, 0x6f8f6a, 0xb08a5a, 0x7a6f9a]);
    sofa(W, 0, W.d - 0.52, Math.min(1.5, W.w - 0.6), 0, sc);
    table(W, 0, W.d - 1.12, 0.72, 0.42, 0.4, 0xa87a52);
    W.box(0.26, 0.04, 0.2, -0.08, 0.44, W.d - 1.1, 0xe8e2d2); W.cyl(0.05, 0.1, 0.14, 0.42, W.d - 1.14, 0xd9c8a8, 8);
    if (rng() < 0.6) floorLamp(W, W.w / 2 - 0.32, W.d - 0.34, 0xfff0c4);
    if (rng() < 0.7) plant(W, -W.w / 2 + 0.34, W.d - 0.55, 0.95);
    picture(W, rr(rng, -0.35, 0.35), 2.15, pick(rng, [0x8fb3c9, 0xd9a980, 0xa9c4a2, 0xc9b3d6]), 0.62, 0.46);
  };

  R.livingTV = function (W, rng) {
    var wc = pick(rng, [0xefe6d6, 0xe9dfd0, 0xf3ece0]);
    W.cell(wc, pick(rng, [0xc9a878, 0xb88f62]), 0xf8f6ef);
    rug(W, 0, W.d * 0.5, Math.min(W.w - 0.5, 1.9), W.d * 0.52, pick(rng, [0x9a5a4a, 0x4a6f8a, 0xb8944a, 0x6a8a6a]));
    tvOnWall(W, 0, 1.75, pick(rng, [0x3f6e8c, 0xd08a3a, 0x5a9a6a, 0x9a5aa0]));
    var sc = pick(rng, [0x7a8a9a, 0x9a6a54, 0x5f7a5a, 0xb0946a]);
    sofa(W, 0, W.d - 1.2, Math.min(1.5, W.w - 0.6), Math.PI, sc);
    plant(W, W.w / 2 - 0.34, W.d - 0.42, 1.0);
    if (rng() < 0.5) W.box(0.5, 0.62, 0.16, -W.w / 2 + 0.4, 0.32, W.d - 0.16, 0x8a7256);
  };

  R.bedroom = function (W, rng) {
    var flip = rng() < 0.5 ? 1 : -1;
    var wc = pick(rng, [0xe9e2d2, 0xe3e6ea, 0xf0e2d6, 0xe6ead8]);
    W.cell(wc, pick(rng, [0xb98f63, 0xc8a878, 0xcfc4b0]), 0xf7f5ef);
    var bc = pick(rng, [0x5f84a8, 0xb86a6a, 0x6f9a7a, 0xd0a04a, 0x8a7ab0, 0xe2c8a0]);
    bed(W, flip * (W.w / 2 - 0.68), W.d * 0.56, 1.02, Math.min(1.55, W.d - 0.5), bc, 0);
    nightstand(W, flip * (W.w / 2 - 0.14), W.d * 0.56 + 0.74 - 0.02, 0x9a7a58, 0xffe2a0);
    wardrobe(W, -flip * (W.w / 2 - 0.42), W.d - 0.28, 0.78, 1.95, pick(rng, [0x8a6a48, 0xa08260, 0xd8d2c4]));
    picture(W, -flip * (W.w / 2 - 0.42), 2.2, pick(rng, [0x8fb3c9, 0xd9a980, 0xd6b8c8]), 0.44, 0.36);
    if (rng() < 0.6) rug(W, flip * 0.1, W.d * 0.4, 0.8, 0.55, pick(rng, [0xa8b8c8, 0xd8b8a8, 0xb8c8a8]));
  };

  R.kidRoom = function (W, rng) {
    W.cell(pick(rng, [0xf2e6d8, 0xe6eef2, 0xf3eedc]), 0xd9b88a, 0xfaf8f2);
    var bc = pick(rng, [0x5f9ad0, 0xd07a8a, 0x6fae8a, 0xe0a044]);
    bed(W, -W.w / 2 + 0.62, W.d * 0.55, 0.82, Math.min(1.35, W.d - 0.55), bc, 0);
    screenDesk(W, W.w / 2 - 0.7, W.d - 0.42, 0xc09a6a, false);
    W.box(0.4, 0.34, 0.34, W.w / 2 - 0.4, 0.17, W.d - 1.1, pick(rng, [0xd06a5a, 0x4a8ab0, 0xd9a23f]));   // 玩具箱
    for (var i = 0; i < 5; i++) W.box(0.07, 0.07, 0.03, rr(rng, -0.9, 0.9), rr(rng, 1.6, 2.9), W.d - 0.05, pick(rng, [0xffd23f, 0xff8fb8, 0x8fd6ff, 0xa8e070]));
    if (rng() < 0.6) bookshelf(W, W.w / 2 - 0.5, W.d - 0.2, 0.6, 1.1, 0xb08a5e, rng);
  };

  R.dorm = function (W, rng) {
    W.cell(pick(rng, [0xe8e6dc, 0xe6e8ee]), 0xc4bca8, 0xf5f4ee);
    // 上下铺
    var bx = -W.w / 2 + 0.62, bz = W.d * 0.56;
    W.box(0.95, 0.12, 1.5, bx, 0.42, bz, 0x9a7a58); W.box(0.9, 0.14, 1.42, bx, 0.56, bz, pick(rng, [0x5f84a8, 0x6f9a7a, 0xb86a6a]));
    W.box(0.95, 0.12, 1.5, bx, 1.5, bz, 0x9a7a58); W.box(0.9, 0.14, 1.42, bx, 1.64, bz, pick(rng, [0x7a9ab8, 0x8a9a6a, 0xc08a5a]));
    W.box(0.08, 1.75, 0.08, bx - 0.45, 0.87, bz - 0.72, 0x707070); W.box(0.08, 1.75, 0.08, bx + 0.45, 0.87, bz - 0.72, 0x707070);
    W.box(0.08, 1.75, 0.08, bx - 0.45, 0.87, bz + 0.72, 0x707070); W.box(0.08, 1.75, 0.08, bx + 0.45, 0.87, bz + 0.72, 0x707070);
    W.box(0.42, 0.05, 0.5, bx - 0.3, 1.02, bz + 0.5, 0xc0c0c0); W.box(0.42, 0.05, 0.5, bx + 0.3, 1.06, bz + 0.5, 0xc0c0c0);     // 梯级
    screenDesk(W, W.w / 2 - 0.68, W.d - 0.4, 0xc09a6a, false);
    W.box(0.5, 0.7, 0.04, W.w / 2 - 0.6, 2.05, W.d - 0.06, pick(rng, [0x4a8ab0, 0xd07a5a, 0x6a9a6a]));
  };

  R.kitchen = function (W, rng) {
    W.cell(pick(rng, [0xf4f1e8, 0xeef2f0, 0xf6efe0]), pick(rng, [0xd8d4c8, 0xc9c2b0, 0xbfc8cc]), 0xfaf9f5);
    var cb = pick(rng, [0x8fb0c0, 0xc8b494, 0x7a9a8a, 0xd0a08a]);
    // 地柜 + 台面 + 吊柜（后墙）
    W.box(Math.min(1.9, W.w - 0.3), 0.86, 0.56, 0, 0.43, W.d - 0.3, cb);
    W.box(Math.min(1.95, W.w - 0.25), 0.06, 0.6, 0, 0.89, W.d - 0.3, 0xe8e4da);
    W.box(Math.min(1.9, W.w - 0.3), 0.62, 0.34, 0, 2.1, W.d - 0.18, S(cb, 0.92));
    W.box(0.5, 0.04, 0.34, -0.42, 0.95, W.d - 0.32, 0x2a2e32);       // 灶
    W.cyl(0.14, 0.16, -0.42, 0.97, W.d - 0.32, 0x9a9a9a, 10);        // 锅
    W.box(0.5, 0.1, 0.3, -0.42, 2.35, W.d - 0.3, 0xb8bcc0);          // 抽油烟机
    W.box(0.36, 0.02, 0.3, 0.38, 0.93, W.d - 0.32, 0xd8dce0);        // 水槽
    W.cyl(0.03, 0.24, 0.38, 0.93, W.d - 0.14, 0xb0b6ba, 6);
    W.box(0.66, 1.72, 0.6, W.w / 2 - 0.4, 0.86, W.d - 1.25, pick(rng, [0xdfe6e8, 0xc8ccd0, 0xe8e2d2]));    // 冰箱
    W.box(0.03, 0.28, 0.04, W.w / 2 - 0.62, 1.15, W.d - 0.94, 0x9a9a9a);
    // 台面小物
    W.cyl(0.09, 0.1, 0.05, 0.92, W.d - 0.34, 0xd06a4a, 8); W.cyl(0.08, 0.08, 0.28, 0.92, W.d - 0.36, 0x7fb85a, 8);
    W.box(0.2, 0.26, 0.18, 0.72, 1.05, W.d - 0.3, 0xc8ccd0);
    for (var i = 0; i < 3; i++) W.cyl(0.07, 0.13, -0.86 - i * 0.0, 2.1 - 0.62, W.d - 0.2 + i * 0.05, pick(rng, [0xd9a04a, 0x7aa8c0, 0xc86a5a]), 8); // 吊柜下挂件(贴)
    rug(W, 0, W.d * 0.36, 0.9, 0.5, pick(rng, [0xa8b8c0, 0xd8b8a8, 0xc8c0a0]));
  };

  R.dining = function (W, rng) {
    W.cell(pick(rng, [0xf3ead6, 0xefe2cc, 0xf0eadc]), 0xc09a6c, 0xfaf7f0);
    hangingLamp(W, 0, W.d * 0.5, W.h - 0.5, pick(rng, [0xffe2a8, 0xffd6c0, 0xf8e8c0]), 0.22);
    table(W, 0, W.d * 0.52, Math.min(1.35, W.w - 0.6), 0.72, 0.74, pick(rng, [0xa87a52, 0x8a6a48, 0xc09a6c]));
    chair(W, -0.42, W.d * 0.52 - 0.52, 0, 0x7a5a3c); chair(W, 0.42, W.d * 0.52 - 0.52, 0, 0x7a5a3c);
    chair(W, -0.42, W.d * 0.52 + 0.52, Math.PI, 0x7a5a3c); chair(W, 0.42, W.d * 0.52 + 0.52, Math.PI, 0x7a5a3c);
    W.cyl(0.1, 0.2, 0, 0.77, W.d * 0.52, pick(rng, [0x7aa86a, 0xd06a6a, 0xd9a84a]), 8);   // 桌上花瓶/果盘
    W.box(0.24, 0.02, 0.24, 0.34, 0.78, W.d * 0.52 + 0.05, 0xe8e2d2);
    W.box(Math.min(1.2, W.w - 0.7), 0.85, 0.36, 0, 0.43, W.d - 0.22, pick(rng, [0x8a6a48, 0xd8d0c0]));
    for (var i = 0; i < 3; i++) W.box(0.04, 0.62, 0.02, -0.3 + i * 0.3, 0.44, W.d - 0.03, 0xc8b490);
  };

  R.study = function (W, rng) {
    W.cell(pick(rng, [0xe9e0cc, 0xe4e2d4, 0xeee6d6]), pick(rng, [0xa87a52, 0x9a8a70]), 0xf8f6f0);
    bookshelf(W, 0, W.d - 0.18, Math.min(1.95, W.w - 0.3), 2.1, pick(rng, [0x7a5a3c, 0x8a6a48, 0x5f6f7a]), rng);
    table(W, 0, W.d - 1.02, 1.15, 0.56, 0.76, 0xa87a52);
    chair(W, 0, W.d - 1.56, 0, 0x5f6a75);
    W.box(0.34, 0.24, 0.04, 0.2, 1.04, W.d - 1.0, 0x252a2e); W.box(0.3, 0.2, 0.02, 0.2, 1.04, W.d - 1.025, 0x6fb0c8);  // 笔记本屏
    floorLamp(W, -W.w / 2 + 0.3, W.d - 0.4, 0xfff0c0);
    plant(W, W.w / 2 - 0.34, W.d - 0.5, 0.85, 0x6a7a8a);
  };

  R.bathroom = function (W, rng) {
    W.cell(pick(rng, [0xdbe8ec, 0xe6eef0, 0xe0ece4]), pick(rng, [0xc4d0d4, 0xb8c4c8]), 0xf4f8f8, { noSkirt: true });
    // 墙砖分格线
    for (var i = 1; i < 4; i++) W.box(W.w - 0.1, 0.03, 0.02, 0, i * 0.8, W.d - 0.035, 0xb0c0c6);
    W.box(0.82, 0.52, 0.46, 0, 0.72, W.d - 0.3, 0xf4f4f0);                 // 洗手台
    W.cyl(0.16, 0.08, 0, 0.76, W.d - 0.3, 0xd8e4e8, 10);
    W.box(0.72, 0.62, 0.04, 0, 1.55, W.d - 0.06, 0xcfe0e8);                // 镜子
    W.box(0.76, 0.05, 0.06, 0, 1.23, W.d - 0.05, 0x8a6a4a);
    W.box(0.66, 0.86, 0.6, W.w / 2 - 0.42, 0.43, W.d - 0.42, pick(rng, [0xeef0f2, 0xd8dde0]));   // 洗衣机
    W.cyl(0.2, 0.03, W.w / 2 - 0.42, 0.52, W.d - 0.74, 0x5a6a74, 12);
    W.box(0.03, 0.42, 0.42, -W.w / 2 + 0.06, 1.5, W.d - 0.8, pick(rng, [0xd08a94, 0x7aa8c8, 0xd9c46a])); // 毛巾
    W.cyl(0.1, 0.26, -0.7, 0.0, W.d - 0.4, 0xbfc6ca, 8);                   // 垃圾桶
  };

  R.storage = function (W, rng) {
    W.cell(pick(rng, [0xdcd6c8, 0xd2ccbe, 0xe0dacc]), 0x9a9484, 0xeae6dc);
    // 铁货架
    var rx = 0, rz = W.d - 0.42;
    W.box(Math.min(1.7, W.w - 0.5), 0.05, 0.42, rx, 0.35, rz, 0x5f6a72); W.box(Math.min(1.7, W.w - 0.5), 0.05, 0.42, rx, 1.05, rz, 0x5f6a72); W.box(Math.min(1.7, W.w - 0.5), 0.05, 0.42, rx, 1.75, rz, 0x5f6a72);
    W.box(0.06, 1.95, 0.06, -0.8, 0.97, rz - 0.18, 0x5f6a72); W.box(0.06, 1.95, 0.06, 0.8, 0.97, rz - 0.18, 0x5f6a72);
    W.box(0.06, 1.95, 0.06, -0.8, 0.97, rz + 0.18, 0x5f6a72); W.box(0.06, 1.95, 0.06, 0.8, 0.97, rz + 0.18, 0x5f6a72);
    for (var i = 0; i < 9; i++) {
      var lvl = i % 3, bx = -0.68 + (i % 5) * 0.34, bs = 0.22 + rng() * 0.1;
      W.box(bs, bs * 0.8, 0.3, bx, 0.38 + lvl * 0.7 + bs * 0.4, rz, pick(rng, [0xc2a172, 0xb99462, 0xd0b284, 0xa98a5c, 0x7a9ab0, 0xb86a5a]));
    }
    boxesStack(W, -W.w / 2 + 0.45, W.d - 1.0, 2 + Math.floor(rng() * 2), rng);
    W.box(0.5, 0.14, 0.34, W.w / 2 - 0.4, 0.07, W.d - 0.9, pick(rng, [0x4a6a8a, 0x8a5a4a, 0x5a7a5a]));   // 行李箱
    W.box(0.5, 0.1, 0.34, W.w / 2 - 0.4, 0.2, W.d - 0.9, 0x3a3a3a);
  };

  R.laundry = function (W, rng) {
    W.cell(pick(rng, [0xeef0ea, 0xe8ecee, 0xf2f0e4]), 0xb8c0c0, 0xf8f8f4, { noLamp: false });
    // 晾衣杆 + 衣物（窗前上方）
    W.box(W.w - 0.3, 0.035, 0.035, 0, 2.55, 0.45, 0x9aa2a8);
    for (var i = 0; i < 5; i++) {
      var cx = -0.75 + i * 0.38, ch = 0.5 + rng() * 0.3;
      W.box(0.24, ch, 0.035, cx, 2.5 - ch / 2, 0.45, pick(rng, [0xe8a1b4, 0x9fc7e8, 0xf0e0a0, 0xbfe0c0, 0xd8d8e2, 0xe6b88a]));
    }
    W.box(0.66, 0.86, 0.6, -W.w / 2 + 0.45, 0.43, W.d - 0.44, pick(rng, [0xeef0f2, 0xd8dde0]));   // 洗衣机
    W.cyl(0.19, 0.03, -W.w / 2 + 0.45, 0.52, W.d - 0.76, 0x5a6a74, 12);
    W.box(0.34, 0.6, 0.34, W.w / 2 - 0.36, 0.3, W.d - 0.36, pick(rng, [0xc2a172, 0xb99462]));
    W.cyl(0.05, 0.9, W.w / 2 - 0.22, 0.15, W.d - 0.3, 0xc8b090, 6);      // 拖把
    W.cyl(0.14, 0.3, W.w / 2 - 0.4, 0, W.d - 0.7, 0x5a8ab0, 8);          // 水桶
  };

  R.teaRoom = function (W, rng) {
    W.cell(pick(rng, [0xefe6d0, 0xe8dcc0, 0xf0ead6]), pick(rng, [0xc2a878, 0xb89a6c]), 0xf8f4e8);
    // 矮桌 + 坐垫 + 茶具
    W.box(1.1, 0.08, 0.66, 0, 0.36, W.d * 0.52, 0x7a5a3a);
    W.box(0.9, 0.3, 0.5, 0, 0.18, W.d * 0.52, 0x6a4c30);
    var cc = pick(rng, [0xc25b4a, 0x5f84a8, 0xd9a23f, 0x6f9a6a]);
    W.cyl(0.16, 0.07, -0.55, 0, W.d * 0.52, cc, 10); W.cyl(0.16, 0.07, 0.55, 0, W.d * 0.52, cc, 10);
    W.cyl(0.08, 0.12, 0, 0.44, W.d * 0.52, 0x8a5a3a, 8); W.cyl(0.05, 0.05, 0.2, 0.44, W.d * 0.52, 0xe8e4d8, 6); W.cyl(0.05, 0.05, -0.2, 0.44, W.d * 0.52, 0xe8e4d8, 6);
    plant(W, W.w / 2 - 0.34, W.d - 0.42, 1.05, 0x7a6a5a);
    // 墙上一幅字画
    W.box(0.42, 0.9, 0.03, 0, 2.0, W.d - 0.05, 0xe8dcc0); W.box(0.3, 0.76, 0.03, 0, 2.0, W.d - 0.065, pick(rng, [0x5f6f7a, 0x8a5a4a]));
    W.box(0.03, 0.14, 0.03, -0.08, 2.42, W.d - 0.07, 0x222222); W.box(0.03, 0.14, 0.03, 0.02, 2.3, W.d - 0.07, 0x222222);
  };

  R.wardrobe = function (W, rng) {
    W.cell(pick(rng, [0xeae4d8, 0xf0e8dc]), 0xb89a70, 0xf8f6f2);
    // 挂衣杆 + 衣物 + 鞋架
    W.box(W.w - 0.4, 0.04, 0.04, 0, 2.3, W.d - 0.5, 0xa0a4a8);
    for (var i = 0; i < 7; i++) {
      var cx = -0.72 + i * 0.24, ch = 0.72 + rng() * 0.34;
      W.box(0.2, ch, 0.14, cx, 2.24 - ch / 2, W.d - 0.5, pick(rng, [0xd86a5a, 0x4f7aa8, 0xd9b04a, 0x5f9a7a, 0x8a6ab0, 0xe4e0d6, 0x2f3f52, 0xc98a5a]));
    }
    W.box(Math.min(1.7, W.w - 0.5), 0.05, 0.36, 0, 0.3, W.d - 0.3, 0xa88a62); W.box(Math.min(1.7, W.w - 0.5), 0.05, 0.36, 0, 0.7, W.d - 0.3, 0xa88a62);
    for (var j = 0; j < 6; j++) W.box(0.2, 0.14, 0.28, -0.62 + j * 0.26, 0.4, W.d - 0.3, pick(rng, [0x3a4a5a, 0x8a5a4a, 0xe8e4dc, 0x5a6a50]));
    W.box(0.62, 1.7, 0.04, -W.w / 2 + 0.12, 1.05, W.d - 0.92, 0xbfd6e2);
  };

  R.elderRoom = function (W, rng) {
    W.cell(pick(rng, [0xefe4cc, 0xe8dcc4, 0xf2e8d4]), 0xb08a5c, 0xf8f4e8);
    // 皮躺椅
    var ac = pick(rng, [0x8a5a3a, 0x6a5a48, 0x7a6a5a, 0x5a6a7a]);
    W.box(0.9, 0.42, 0.86, 0, 0.24, W.d - 0.85, ac); W.box(0.84, 0.14, 0.72, 0, 0.5, W.d - 0.9, S(ac, 1.15));
    W.box(0.9, 0.78, 0.2, 0, 0.76, W.d - 0.42, S(ac, 0.9), -0.12);
    W.box(0.16, 0.5, 0.6, -0.5, 0.52, W.d - 0.85, S(ac, 0.86)); W.box(0.16, 0.5, 0.6, 0.5, 0.52, W.d - 0.85, S(ac, 0.86));
    // 边几 + 收音机 + 药盒
    table(W, W.w / 2 - 0.42, W.d - 0.5, 0.46, 0.46, 0.56, 0x8a6a48);
    W.box(0.32, 0.2, 0.14, W.w / 2 - 0.42, 0.7, W.d - 0.5, 0x4a3a2e); W.cyl(0.06, 0.03, W.w / 2 - 0.36, 0.7, W.d - 0.42, 0xd9c08a, 8);
    W.box(0.16, 0.1, 0.12, W.w / 2 - 0.5, 0.64, W.d - 0.62, 0xe8e8e2);
    // 墙上挂钟
    W.cyl(0.2, 0.05, 0, 2.55, W.d - 0.05, 0xf4f0e4, 12); W.box(0.02, 0.14, 0.02, 0, 2.58, W.d - 0.08, 0x2a2a2a); W.box(0.1, 0.02, 0.02, 0.04, 2.55, W.d - 0.08, 0x2a2a2a);
    if (rng() < 0.6) plant(W, -W.w / 2 + 0.3, W.d - 1.5, 0.8);
  };

  R.homeOffice = function (W, rng) {
    W.cell(pick(rng, [0xe9e8e0, 0xe4e8ec, 0xeeeae0]), pick(rng, [0xb09a78, 0xa8a090]), 0xf8f8f4);
    screenDesk(W, 0, W.d - 0.5, pick(rng, [0xb08a5e, 0x8a7256, 0xd8d2c4]), rng() < 0.6);
    // 白板（左墙）
    W.box(0.04, 0.86, Math.min(1.2, W.d - 0.7), -W.w / 2 + 0.06, 2.0, W.d * 0.5, 0xf6f6f4);
    for (var i = 0; i < 4; i++) W.box(0.03, 0.04, 0.3 + rng() * 0.4, -W.w / 2 + 0.09, 2.26 - i * 0.16, W.d * 0.5 - 0.2 + rng() * 0.3, pick(rng, [0x4a7aa8, 0xc25b4a, 0x3a3a3a]));
    bookshelf(W, W.w / 2 - 0.36, W.d - 0.2, 0.55, 1.7, 0x7a6a58, rng);
    plant(W, -W.w / 2 + 0.34, W.d - 0.4, 0.9);
  };

  R.petRoom = function (W, rng) {
    W.cell(pick(rng, [0xf2ead8, 0xeee8dc, 0xf3eee2]), 0xc8b088, 0xfaf8f2);
    // 猫爬架
    var cx = -0.45, cz = W.d - 0.52;
    W.box(0.6, 0.08, 0.6, cx, 0.06, cz, 0xb8946a);
    W.cyl(0.07, 1.0, cx, 0.1, cz, 0xd8c8a8, 8); W.box(0.56, 0.07, 0.5, cx, 1.14, cz, 0xb8946a);
    W.cyl(0.07, 0.75, cx + 0.18, 1.17, cz, 0xd8c8a8, 8); W.box(0.46, 0.07, 0.44, cx + 0.1, 1.95, cz, 0xb8946a);
    W.box(0.4, 0.32, 0.38, cx + 0.1, 2.14, cz, pick(rng, [0xe8a1b4, 0x9fc7e8, 0xd9c46a]));   // 猫窝
    W.box(0.28, 0.04, 0.28, cx - 0.08, 1.42, cz, 0xd8c070);                                  // 吊球
    // 猫窝垫 + 食盆
    W.box(0.7, 0.14, 0.56, W.w / 2 - 0.52, 0.07, W.d - 0.46, pick(rng, [0xc25b4a, 0x5f84a8, 0x6f9a6a]));
    W.cyl(0.12, 0.07, W.w / 2 - 0.3, 0, W.d - 1.1, 0x7aa6c8, 10); W.cyl(0.12, 0.07, W.w / 2 - 0.34, 0, W.d - 0.82, 0xd88a5a, 10);
    for (var i = 0; i < 3; i++) W.box(0.1, 0.1, 0.1, 0.2 + i * 0.22, 0.05 + (i % 2) * 0.02, W.d - 1.3, pick(rng, [0xd9a23f, 0xd06a8a, 0x4a9ab0]));
  };

  R.musicRoom = function (W, rng) {
    W.cell(pick(rng, [0xe8e4dc, 0xefe8da, 0xe4e6e2]), 0x9a8a70, 0xf8f6f0);
    // 立式钢琴（后墙）
    var pc = pick(rng, [0x2a2622, 0x5a3a2c, 0xe8e4dc]);
    W.box(1.42, 1.24, 0.56, 0, 0.62, W.d - 0.36, pc);
    W.box(1.36, 0.1, 0.12, 0, 0.86, W.d - 0.62, S(pc, 1.3));
    for (var i = 0; i < 14; i++) W.box(0.06, 0.03, 0.1, -0.62 + i * 0.095, 0.93, W.d - 0.62, (i % 5 === 2 || i % 7 === 4) ? 0x1a1a1a : 0xf4f2ea);
    W.box(1.4, 0.4, 0.06, 0, 1.42, W.d - 0.1, S(pc, 1.2));
    W.box(0.36, 0.06, 0.3, 0, 0.5, W.d - 1.0, 0x3a2a22); W.box(0.3, 0.44, 0.06, 0, 0.66, W.d - 1.0, 0x3a2a22);
    W.box(0.42, 0.3, 0.03, 0.3, 1.06, W.d - 0.6, 0xf4f0e4);   // 乐谱
    W.box(0.32, 0.3, 0.04, -W.w / 2 + 0.08, 2.2, W.d - 0.62, 0x3f4a55); W.box(0.32, 0.3, 0.04, -W.w / 2 + 0.08, 1.75, W.d - 0.62, 0x3f4a55); // 隔音棉
    plant(W, W.w / 2 - 0.3, W.d - 1.2, 0.9);
  };

  R.gymRoom = function (W, rng) {
    W.cell(pick(rng, [0xe6e8e8, 0xecece8, 0xe8eae4]), 0x5a6068, 0xf4f4f2, { noSkirt: true });
    // 跑步机
    W.box(0.74, 0.16, 1.3, -W.w / 2 + 0.56, 0.14, W.d - 0.82, 0x3a4048); W.box(0.66, 0.03, 1.1, -W.w / 2 + 0.56, 0.235, W.d - 0.8, 0x22262a);
    W.box(0.06, 0.9, 0.06, -W.w / 2 + 0.22, 0.6, W.d - 0.2, 0x9aa2a8); W.box(0.06, 0.9, 0.06, -W.w / 2 + 0.9, 0.6, W.d - 0.2, 0x9aa2a8);
    W.box(0.76, 0.34, 0.08, -W.w / 2 + 0.56, 1.06, W.d - 0.2, 0x2a3036); W.box(0.56, 0.2, 0.02, -W.w / 2 + 0.56, 1.06, W.d - 0.245, 0x6fd0a0);
    // 哑铃架 + 镜墙
    W.box(0.9, 0.5, 0.36, W.w / 2 - 0.52, 0.3, W.d - 0.4, 0x4a5058);
    for (var i = 0; i < 4; i++) { W.cyl(0.07, 0.16, W.w / 2 - 0.86 + i * 0.22, 0.4 + (i % 2) * 0.2, W.d - 0.4, 0x22262a, 8); }
    W.box(Math.min(1.5, W.w - 0.5), 1.6, 0.04, 0, 1.25, W.d - 0.06, 0xbfd6e2);
    W.box(0.7, 0.03, 0.5, 0.1, 0.02, W.d * 0.35, pick(rng, [0x9a6ab0, 0x4a8ab0, 0xc26a5a]));
  };

  R.gameRoom = function (W, rng) {
    W.cell(pick(rng, [0x2a2e3a, 0x30303e, 0x2c3440]), 0x4a4640, 0x1e222a);
    // 街机/大屏游戏
    var ac = pick(rng, [0x4a3ab0, 0xb04a6a, 0x2a8a9a, 0xd0702a]);
    W.box(0.76, 1.75, 0.6, -0.5, 0.88, W.d - 0.42, ac);
    W.box(0.66, 0.52, 0.05, -0.5, 1.38, W.d - 0.74, 0x111418); W.box(0.58, 0.44, 0.02, -0.5, 1.38, W.d - 0.775, pick(rng, [0x6fd0ff, 0xff9a6a, 0xa0ff8a, 0xff7ad0]));
    W.box(0.7, 0.08, 0.36, -0.5, 1.0, W.d - 0.78, S(ac, 1.2)); W.cyl(0.03, 0.1, -0.62, 1.04, W.d - 0.86, 0xd04a4a, 6); W.box(0.06, 0.05, 0.06, -0.42, 1.06, W.d - 0.86, 0xffd23f);
    // 电视 + 游戏机 + 豆袋
    tvOnWall(W, 0.56, 1.68, 0x5a9ae0);
    W.box(0.3, 0.08, 0.24, 0.56, 0.5, W.d - 0.2, 0xf0f0f0); W.box(0.14, 0.03, 0.14, 0.56, 0.55, W.d - 0.2, 0x2a6ad0);
    W.box(0.62, 0.5, 0.6, 0.3, 0.26, W.d - 1.06, pick(rng, [0xd06a5a, 0x4a7ab0, 0x6a9a6a])); W.box(0.5, 0.44, 0.5, -0.05, 0.22, W.d - 1.3, pick(rng, [0x9a6ab0, 0xd9a23f, 0x5a9a9a]));
    for (var i = 0; i < 4; i++) W.box(0.36, 0.46, 0.03, -0.7 + i * 0.44, 2.3 + (i % 2) * 0.08, W.d - 0.05, pick(rng, [0xe05a4a, 0x4a8ad0, 0xe0b03a, 0x5ac07a]));
  };

  R.officeDesk = function (W, rng) {
    W.cell(pick(rng, [0xe9ecee, 0xe4e8ea, 0xeef0ee]), pick(rng, [0x8a94a0, 0x9aa4ac, 0x7a8a94]), 0xf4f6f8, { noSkirt: true });
    // 办公隔断 + 卡座
    var sc = pick(rng, [0x5f7a94, 0x7a8a6a, 0x9a7a6a, 0x6a7a9a]);
    W.box(0.06, 1.5, Math.min(1.4, W.d - 0.5), -W.w / 2 + 0.12, 0.75, W.d * 0.52, sc);
    W.box(Math.min(1.7, W.w - 0.4), 1.5, 0.06, 0, 0.75, W.d - 0.7, sc);
    table(W, 0, W.d - 0.5, 1.3, 0.6, 0.75, pick(rng, [0xd8d2c4, 0xb08a5e, 0xc8c2b4]));
    W.box(0.54, 0.34, 0.04, 0, 1.05, W.d - 0.46, 0x20262a); W.box(0.48, 0.28, 0.02, 0, 1.05, W.d - 0.485, pick(rng, [0x5fa3c8, 0x6fc09a, 0x8a9ae0]));
    chair(W, 0, W.d - 1.12, Math.PI, 0x3f4a55);
    // 文件柜 + 打印机 + 绿植
    W.box(0.5, 0.9, 0.44, W.w / 2 - 0.4, 0.45, W.d - 1.2, 0x9aa4ac);
    for (var i = 0; i < 3; i++) W.box(0.44, 0.022, 0.02, W.w / 2 - 0.4, 0.24 + i * 0.26, W.d - 0.97, 0x5a646c);
    W.box(0.46, 0.3, 0.4, W.w / 2 - 0.4, 1.05, W.d - 1.2, 0xe4e6e8); W.box(0.3, 0.04, 0.06, W.w / 2 - 0.4, 1.2, W.d - 1.02, 0x30363c);
    plant(W, -W.w / 2 + 0.4, W.d - 1.1, 0.85);
    for (var f = 0; f < 2; f++) W.box(1.1, 0.05, 0.05, 0, 2.9, W.d * 0.4, 0xf4f8ff);
  };

  R.meeting = function (W, rng) {
    W.cell(pick(rng, [0xe8ecee, 0xeef0ec, 0xe6eaee]), pick(rng, [0x8a7a68, 0x7a8a94]), 0xf4f6f6, { noSkirt: true });
    table(W, 0, W.d * 0.52, Math.min(1.9, W.w - 0.35), 0.86, 0.75, pick(rng, [0x8a6a48, 0xa08260, 0x6a5a4a]));
    for (var i = 0; i < 3; i++) { chair(W, -0.7 + i * 0.7, W.d * 0.52 - 0.66, 0, 0x3f4a55); chair(W, -0.7 + i * 0.7, W.d * 0.52 + 0.66, Math.PI, 0x3f4a55); }
    // 投影幕/白板（后墙）
    W.box(Math.min(1.8, W.w - 0.5), 1.0, 0.05, 0, 1.95, W.d - 0.07, 0xf6f8f8);
    for (var k = 0; k < 4; k++) W.box(0.26 + rng() * 0.5, 0.05, 0.02, -0.6 + rng() * 0.5, 2.28 - k * 0.2, W.d - 0.05, pick(rng, [0x4a7aa8, 0xc25b4a, 0xd9a23f, 0x3f7a5a]));
    W.cyl(0.16, 0.08, 0.3, 0.79, W.d * 0.52 + 0.1, 0xe4e4e0, 10);
    hangingLamp(W, 0, W.d * 0.52, W.h - 0.42, 0xf4f6ff, 0.3);
  };

  R.serverRoom = function (W, rng) {
    W.cell(pick(rng, [0xd6dce0, 0xd0d6da, 0xdce0e0]), pick(rng, [0x6a747c, 0x7a848c]), 0xdfe4e8, { noSkirt: true, lamp: 0xe8f0ff });
    // 机柜排 + 指示灯 + 空调
    for (var i = 0; i < 3; i++) {
      var rx = -0.68 + i * 0.68;
      W.box(0.56, 2.1, 0.7, rx, 1.05, W.d - 0.48, 0x2a3036);
      for (var k = 0; k < 8; k++) {
        W.box(0.46, 0.03, 0.02, rx, 0.3 + k * 0.22, W.d - 0.84, 0x3a4248);
        W.box(0.04, 0.04, 0.02, rx - 0.15 + (k % 3) * 0.12, 0.3 + k * 0.22, W.d - 0.855, pick(rng, [0x4ad06a, 0x4ad06a, 0x4ad06a, 0xe0b03a, 0xe04a4a, 0x4aa8e0]));
      }
    }
    W.box(W.w - 0.2, 0.08, 0.1, 0, 2.5, W.d - 0.7, 0x9aa2a8);
    for (var c = 0; c < 6; c++) W.box(0.04, 0.2, 0.04, -0.8 + c * 0.3, 2.36, W.d - 0.7, pick(rng, [0x4a8ac0, 0xc08a4a, 0x5a5a5a]));
    W.box(0.7, 1.7, 0.36, W.w / 2 - 0.3, 0.85, W.d - 1.5, 0xe6eaec);
  };

  R.pantry = function (W, rng) {
    W.cell(pick(rng, [0xf0ece2, 0xece8e0, 0xf2eee6]), pick(rng, [0xc8c0b0, 0xb8b0a0, 0xd0c8b8]), 0xf8f6f2);
    W.box(Math.min(1.9, W.w - 0.3), 0.92, 0.56, 0, 0.46, W.d - 0.34, pick(rng, [0x8a9aa8, 0xb89a78, 0x7a8a7a]));
    W.box(Math.min(1.95, W.w - 0.25), 0.06, 0.6, 0, 0.95, W.d - 0.34, 0x3a3e42);
    W.box(0.36, 0.46, 0.34, -0.5, 1.2, W.d - 0.34, 0x2e3338); W.cyl(0.05, 0.14, -0.5, 1.2, W.d - 0.14, 0xc8ccd0, 6);    // 咖啡机
    W.box(0.5, 0.32, 0.34, 0.2, 1.13, W.d - 0.34, 0xe6e6e2); W.box(0.42, 0.2, 0.02, 0.2, 1.14, W.d - 0.52, 0x3a3e42);     // 微波炉
    W.box(0.4, 0.5, 0.36, 0.66, 1.24, W.d - 0.34, 0xd8dce0); W.box(0.36, 0.42, 0.02, 0.66, 1.24, W.d - 0.53, 0x9ac2d8);   // 饮水机/冰箱
    for (var i = 0; i < 4; i++) { W.cyl(0.03, 0.24, -0.7 + i * 0.16, 0.06, W.d - 0.95, 0x8a8e92, 6); W.cyl(0.09, 0.05, -0.7 + i * 0.16, 0.33, W.d - 0.95, pick(rng, [0xd06a5a, 0x4a7ab0, 0x6a9a6a]), 8); }  // 高脚凳
    hangingLamp(W, 0, W.d * 0.55, W.h - 0.45, 0xffe8b8, 0.22);
    W.box(0.5, 0.7, 0.03, 0, 2.2, W.d - 0.06, pick(rng, [0x4a6a5a, 0x8a4a3a]));   // 价目板
  };

  R.officeBoss = function (W, rng) {
    W.cell(pick(rng, [0xe6e2d6, 0xe8e4dc, 0xe2ddd0]), pick(rng, [0x7a5a3c, 0x8a6a48]), 0xf6f4ee);
    W.box(Math.min(1.7, W.w - 0.4), 0.78, 0.72, 0, 0.39, W.d - 0.7, pick(rng, [0x5a3a28, 0x6a4a30]));   // 大班台
    W.box(Math.min(1.76, W.w - 0.36), 0.05, 0.78, 0, 0.8, W.d - 0.7, 0x2a2420);
    W.box(0.6, 0.8, 0.14, 0, 0.95, W.d - 1.2, 0x2a2420); W.box(0.48, 0.26, 0.06, 0, 0.7, W.d - 1.24, 0x3a302a);  // 皮椅
    W.box(0.54, 0.36, 0.04, -0.3, 1.06, W.d - 0.62, 0x1e2428); W.box(0.48, 0.3, 0.02, -0.3, 1.06, W.d - 0.65, 0x5fa3c8);
    W.cyl(0.07, 0.12, 0.44, 0.83, W.d - 0.6, 0xd9a23f, 8);                                      // 奖杯/笔筒
    bookshelf(W, W.w / 2 - 0.4, W.d - 0.22, 0.62, 2.1, 0x5a3a28, rng);
    plant(W, -W.w / 2 + 0.42, W.d - 0.5, 1.15);
    picture(W, 0, 2.35, pick(rng, [0x8a6a4a, 0x4a6a8a, 0x6a7a4a]), 0.8, 0.52);
  };

  R.printRoom = function (W, rng) {
    W.cell(pick(rng, [0xe6e8e8, 0xeaecE8 & 0xffffff, 0xe8eae6]), pick(rng, [0x9a9e9a, 0x8a9090]), 0xf4f6f4, { noSkirt: true });
    // 复印机 + 纸箱 + 文件夹架
    W.box(1.0, 1.05, 0.66, -0.3, 0.53, W.d - 0.45, 0xd8dcde);
    W.box(1.02, 0.08, 0.66, -0.3, 0.97, W.d - 0.62, 0x9aa2a8);
    W.box(0.9, 0.16, 0.04, -0.3, 1.24, W.d - 0.14, 0x3a4248); W.box(0.5, 0.1, 0.02, -0.5, 1.24, W.d - 0.165, 0x6fd0a0);
    W.box(0.5, 0.3, 0.4, W.w / 2 - 0.42, 0.15, W.d - 0.5, 0xc2a172); W.box(0.46, 0.28, 0.38, W.w / 2 - 0.44, 0.45, W.d - 0.52, 0xd0b284);
    // 档案架
    for (var s = 0; s < 3; s++) {
      W.box(Math.min(1.5, W.w - 0.5), 0.04, 0.36, 0.1, 0.5 + s * 0.36, W.d - 0.24, 0x8a9298);
      for (var i = 0; i < 6; i++) W.box(0.08, 0.28, 0.3, -0.5 + i * 0.2, 0.66 + s * 0.36, W.d - 0.24, pick(rng, [0xd86a5a, 0x4a7aa8, 0xd9b04a, 0x5f9a7a, 0xe8e4d8]));
    }
  };

  R.restLounge = function (W, rng) {
    W.cell(pick(rng, [0xf2e9da, 0xeee6d8, 0xf3eee2]), 0xb89a70, 0xfaf8f2);
    sofa(W, -0.1, W.d - 0.5, Math.min(1.3, W.w - 0.7), 0, pick(rng, [0x7a9ab8, 0x9a8a6a, 0x8a9a7a]));
    table(W, 0, W.d - 1.18, 0.66, 0.4, 0.4, 0xa87a52);
    W.box(0.5, 1.82, 0.56, W.w / 2 - 0.38, 0.91, W.d - 0.4, pick(rng, [0xc24a4a, 0x3a6ab0, 0x3a8a6a]));    // 自动售货机
    W.box(0.4, 0.9, 0.02, W.w / 2 - 0.38, 1.1, W.d - 0.69, 0xe8f4ff);
    for (var i = 0; i < 6; i++) W.box(0.07, 0.14, 0.02, W.w / 2 - 0.52 + (i % 3) * 0.14, 0.9 + Math.floor(i / 3) * 0.34, W.d - 0.7, pick(rng, [0xd06a5a, 0x4a7ab0, 0xd9b04a, 0x6a9a6a]));
    plant(W, -W.w / 2 + 0.36, W.d - 0.42, 1.0);
  };

  R.clinicRoom = function (W, rng) {
    W.cell(pick(rng, [0xeaf2f4, 0xe4eef0, 0xf0f4f2]), pick(rng, [0xc8d4d8, 0xb8c8cc]), 0xf6fafa, { noSkirt: true });
    // 诊疗桌 + 检查床 + 药柜 + 帘子
    table(W, -0.35, W.d - 0.62, 1.0, 0.58, 0.75, 0xdfe6e8);
    W.box(0.42, 0.3, 0.04, -0.46, 1.02, W.d - 0.6, 0x222a2e); W.box(0.34, 0.24, 0.02, -0.46, 1.02, W.d - 0.625, 0x6fb6d0);
    W.box(0.5, 0.16, 0.4, -0.1, 0.84, W.d - 0.66, 0xf0f2f4);
    chair(W, -0.35, W.d - 1.18, Math.PI, 0x4a6a7a);
    W.box(0.78, 0.56, 1.5, W.w / 2 - 0.42, 0.5, W.d - 0.86, 0x5a8fa0); W.box(0.72, 0.1, 1.42, W.w / 2 - 0.42, 0.8, W.d - 0.86, 0xf2f6f6);  // 检查床
    W.box(0.1, 1.9, 0.1, W.w / 2 - 0.42, 0.95, W.d - 0.06, 0xc8d4d8);
    W.box(0.08, 1.7, 1.0, W.w / 2 - 0.16, 1.05, W.d - 0.86, pick(rng, [0xa8d8e0, 0xc8e0d8]));     // 隔离帘
    W.box(0.6, 0.9, 0.3, -W.w / 2 + 0.3, 0.45, W.d - 0.3, 0xe6ecee);
    for (var i = 0; i < 3; i++) W.box(0.52, 0.02, 0.02, -W.w / 2 + 0.3, 0.3 + i * 0.26, W.d - 0.14, 0x8aa0a8);
    W.box(0.5, 0.3, 0.04, -W.w / 2 + 0.34, 2.0, W.d - 0.06, 0xffffff); W.box(0.3, 0.07, 0.02, -W.w / 2 + 0.34, 2.02, W.d - 0.085, 0xd05a5a); W.box(0.07, 0.3, 0.02, -W.w / 2 + 0.34, 2.02, W.d - 0.085, 0xd05a5a); // 红十字海报
  };

  R.wardRoom = function (W, rng) {
    W.cell(pick(rng, [0xeef4f4, 0xe8f0f2, 0xf2f6f4]), pick(rng, [0xd0dadc, 0xc4d0d4]), 0xf8fbfb, { noSkirt: true });
    var bc = pick(rng, [0x8fb8c8, 0x9ac0b0, 0xb0c0d8]);
    bed(W, -W.w / 2 + 0.66, W.d * 0.55, 0.9, Math.min(1.5, W.d - 0.6), bc, 0);
    bed(W, W.w / 2 - 0.66, W.d * 0.55, 0.9, Math.min(1.5, W.d - 0.6), S(bc, 0.85), 0);
    nightstand(W, 0, W.d * 0.55 + 0.5, 0xdfe6e8, 0); W.cyl(0.09, 0.14, -0.1, 0.5, W.d * 0.55 + 0.5, 0xd05a5a, 8); W.cyl(0.06, 0.16, 0.08, 0.5, W.d * 0.55 + 0.5, 0xe8e8e8, 8);
    W.box(0.08, 1.9, 0.08, 0, 0.95, W.d * 0.55 - 0.3, 0x9aa4a8); W.box(Math.min(1.6, W.w - 0.6), 0.06, 0.06, 0, 1.9, W.d * 0.55 - 0.3, 0x9aa4a8);   // 输液架横杆
    W.box(0.1, 0.24, 0.06, -0.5, 1.66, W.d * 0.55 - 0.3, 0xe8f2f4); W.box(0.1, 0.24, 0.06, 0.5, 1.66, W.d * 0.55 - 0.3, 0xe8f2f4);
    W.box(0.07, 1.85, 1.1, 0, 1.0, W.d - 0.9, pick(rng, [0xa8d8e0, 0xc8e0c8]));    // 床帘
    W.box(0.5, 0.34, 0.04, 0, 2.1, W.d - 0.06, 0xffffff); W.box(0.42, 0.24, 0.02, 0, 2.1, W.d - 0.085, 0x4a9ad0);   // 床头卡/电视
  };

  R.classRoom = function (W, rng) {
    W.cell(pick(rng, [0xf1ecd8, 0xeee8d2, 0xf2eedc]), pick(rng, [0xc8a878, 0xb89868]), 0xfaf8f0);
    // 黑板 + 讲台
    W.box(Math.min(1.9, W.w - 0.3), 1.05, 0.06, 0, 1.85, W.d - 0.07, 0x2f4a3a);
    W.box(Math.min(2.0, W.w - 0.2), 0.07, 0.12, 0, 1.3, W.d - 0.1, 0x8a6a48);
    for (var i = 0; i < 5; i++) W.box(0.16 + rng() * 0.2, 0.035, 0.02, -0.62 + i * 0.28, 1.98 - (i % 2) * 0.22, W.d - 0.1, 0xf4f4ec);
    W.box(0.7, 0.95, 0.5, 0, 0.48, W.d - 0.72, 0xa87a52); W.box(0.5, 0.06, 0.36, 0.06, 0.98, W.d - 0.72, 0x3a6a9a);
    for (var d = 0; d < 3; d++) {
      var dx = -0.62 + d * 0.62, dz = W.d - 1.36;
      W.box(0.5, 0.05, 0.4, dx, 0.66, dz, 0xc89a62); W.box(0.05, 0.64, 0.05, dx - 0.2, 0.33, dz - 0.15, 0x6a6a6a); W.box(0.05, 0.64, 0.05, dx + 0.2, 0.33, dz - 0.15, 0x6a6a6a);
      W.box(0.05, 0.64, 0.05, dx - 0.2, 0.33, dz + 0.15, 0x6a6a6a); W.box(0.05, 0.64, 0.05, dx + 0.2, 0.33, dz + 0.15, 0x6a6a6a);
      // R58：每张课桌都有抽屉，抽屉里有书本/笔袋/练习册（从侧面和前方能看见）
      W.box(0.44, 0.15, 0.34, dx, 0.56, dz, 0xb98f5e);
      W.box(0.4, 0.035, 0.28, dx, 0.61, dz, 0x4a3a2a);
      W.box(0.46, 0.12, 0.035, dx, 0.555, dz + 0.18, 0xc9a06a);
      W.box(0.12, 0.025, 0.025, dx, 0.555, dz + 0.2, 0x8a9096);
      W.box(0.16, 0.055, 0.18, dx - 0.1, 0.645, dz, pick(rng, [0x4a88c0, 0xd85a4a, 0x5fae6a, 0xe8b646]));
      W.box(0.14, 0.04, 0.16, dx - 0.095, 0.69, dz, 0xf2efe4);
      W.box(0.14, 0.07, 0.11, dx + 0.09, 0.66, dz + 0.02, pick(rng, [0xff8fb8, 0x7fc97a, 0x6fb8e8]));
      W.box(0.42, 0.36, 0.05, dx, 0.92, dz - 0.15, 0xa87a52);
      W.box(0.16, 0.03, 0.2, dx, 0.7, dz, 0xf4f2e8);
      chair(W, dx, dz + 0.42, Math.PI, 0x8a9aa8);
      W.box(0.22, 0.02, 0.3, dx, 0.42, dz + 0.42, pick(rng, [0xd06a5a, 0x4a7ab0, 0x5f9a7a]));
    }
    W.cyl(0.03, 0.05, -W.w / 2 + 0.16, 0.04, W.d - 0.86, 0xd8503a, 6);   // 粉笔盒
  };

  R.libraryRoom = function (W, rng) {
    W.cell(pick(rng, [0xf0e8d4, 0xede4cc, 0xf2ecd8]), pick(rng, [0x9a784e, 0x8a6a44]), 0xfaf6ec);
    bookshelf(W, -0.5, W.d - 0.2, 1.05, 2.25, 0x7a5a3a, rng);
    bookshelf(W, 0.62, W.d - 0.2, 0.9, 2.25, 0x8a6a48, rng);
    table(W, 0, W.d - 1.1, 1.15, 0.56, 0.74, 0xa0724a);
    chair(W, 0, W.d - 1.5, Math.PI, 0x6a5238);
    W.cyl(0.09, 0.2, 0.34, 0.76, W.d - 1.02, 0xd8a84a, 8); W.cyl(0.06, 0.06, 0.34, 0.9, W.d - 1.02, 0x3a3a3a, 6);
    W.box(0.3, 0.04, 0.24, -0.24, 0.77, W.d - 1.08, 0xf4f0e4); W.box(0.28, 0.04, 0.22, -0.22, 0.8, W.d - 1.1, 0xd0d8e0);
  };

  R.dutyRoom = function (W, rng) {
    W.cell(pick(rng, [0xebe8dc, 0xe8e6da, 0xeeeae0]), pick(rng, [0x9a958a, 0xa89a80]), 0xf6f5f0);
    bed(W, -W.w / 2 + 0.62, W.d * 0.58, 0.85, Math.min(1.45, W.d - 0.5), pick(rng, [0x5f84a8, 0x6f9a7a, 0xb08a8a]), 0);
    table(W, W.w / 2 - 0.58, W.d - 0.48, 0.9, 0.52, 0.74, 0xa88a62);
    chair(W, W.w / 2 - 0.58, W.d - 1.02, 0, 0x4a5560);
    W.cyl(0.09, 0.22, W.w / 2 - 0.24, 0.76, W.d - 0.42, 0xe6e8ea, 8);   // 电水壶
    W.box(0.46, 1.55, 0.42, W.w / 2 - 0.36, 0.78, W.d - 1.3, 0x8a7256);   // 柜子
    W.box(0.66, 0.2, 0.24, 0, 2.45, W.d - 0.14, 0xe8eaec); W.box(0.5, 0.03, 0.05, 0, 2.33, W.d - 0.2, 0x8a9298);  // 空调内机
  };

  R.warehouse = function (W, rng) {
    W.cell(pick(rng, [0xcfd0c8, 0xc6c8c0, 0xd4d2c6]), pick(rng, [0x9a978c, 0x8e8c82]), 0xdfe0d8, { noSkirt: true, lamp: 0xf4f0dc });
    // 托盘货架 + 货箱 + 叉车一角
    for (var r = 0; r < 2; r++) {
      var rx = -0.55 + r * 1.1;
      W.box(0.6, 0.06, 0.9, rx, 0.5, W.d - 0.62, 0x5a6a74); W.box(0.6, 0.06, 0.9, rx, 1.2, W.d - 0.62, 0x5a6a74); W.box(0.6, 0.06, 0.9, rx, 1.9, W.d - 0.62, 0x5a6a74);
      W.box(0.05, 2.3, 0.05, rx - 0.28, 1.15, W.d - 0.2, 0x44525c); W.box(0.05, 2.3, 0.05, rx + 0.28, 1.15, W.d - 0.2, 0x44525c);
      W.box(0.05, 2.3, 0.05, rx - 0.28, 1.15, W.d - 1.04, 0x44525c); W.box(0.05, 2.3, 0.05, rx + 0.28, 1.15, W.d - 1.04, 0x44525c);
      for (var k = 0; k < 3; k++) {
        if (rng() < 0.25) continue;
        var s = 0.34 + rng() * 0.12;
        W.box(s, s * 0.76, 0.5, rx + (rng() - 0.5) * 0.12, 0.53 + k * 0.7 + s * 0.38, W.d - 0.64, pick(rng, [0xc2a172, 0xb99462, 0xd0b284, 0xa98a5c]));
      }
    }
    W.box(0.1, 0.05, 1.6, 0.2, 0.5, W.d - 1.4, 0x9aa0a4);       // 地摊车货叉
    // 警示条纹
    for (var s2 = 0; s2 < 4; s2++) W.box(0.16, 0.2, 0.02, -0.6 + s2 * 0.4, 2.42, W.d - 0.05, s2 % 2 ? 0xe0b03a : 0x2a2a2a);
  };

  R.workshop = function (W, rng) {
    W.cell(pick(rng, [0xd8d8d0, 0xd2d0c4, 0xdcdad0]), pick(rng, [0x8a8880, 0x96948a]), 0xe4e4dc, { noSkirt: true });
    // 工作台 + 工具挂板 + 台钳 + 零件箱
    W.box(Math.min(1.9, W.w - 0.3), 0.08, 0.7, 0, 0.86, W.d - 0.46, pick(rng, [0x8a7256, 0x6f6a60, 0xa07a4a]));
    W.box(0.08, 0.84, 0.62, -0.78, 0.42, W.d - 0.46, 0x5a5a58); W.box(0.08, 0.84, 0.62, 0.78, 0.42, W.d - 0.46, 0x5a5a58);
    W.box(Math.min(1.6, W.w - 0.5), 0.9, 0.05, 0, 1.78, W.d - 0.07, 0xb8946a);          // 洞洞板
    for (var i = 0; i < 7; i++) W.box(0.06 + rng() * 0.05, 0.2 + rng() * 0.16, 0.04, -0.66 + i * 0.22, 1.85 + (i % 2) * 0.1, W.d - 0.11, pick(rng, [0x3a3e42, 0xb04a3a, 0xd9a23f, 0x8a8e92, 0x4a7aa8]));
    W.box(0.2, 0.2, 0.26, 0.46, 1.0, W.d - 0.42, 0x4a5258); W.cyl(0.03, 0.26, 0.58, 1.06, W.d - 0.42, 0x9aa2a8, 6);   // 台钳
    W.box(0.3, 0.2, 0.2, -0.2, 0.98, W.d - 0.42, 0x2255aa);                              // 工具箱
    W.box(0.3, 0.04, 0.3, 0.2, 0.92, W.d - 0.42, 0xd9a23f);
    W.box(0.56, 0.9, 0.44, W.w / 2 - 0.36, 0.45, W.d - 1.3, 0x7a8a94);
    for (var b = 0; b < 6; b++) W.box(0.2, 0.16, 0.16, W.w / 2 - 0.36 + ((b % 2) - 0.5) * 0.24, 0.6 + Math.floor(b / 2) * 0.0, W.d - 1.56 + Math.floor(b / 2) * 0.22, pick(rng, [0xc25b4a, 0x3f7aa0, 0xd9a23f, 0x5a9a6a]));
  };

  R.pantryRoom = function (W, rng) {
    W.cell(pick(rng, [0xe0ddd0, 0xd9d6c8, 0xe4e0d2]), pick(rng, [0x9a988e, 0x8c8a80]), 0xeeece2, { noSkirt: true });
    // 食堂储物角：货架 + 塑料筐 + 饮水机 + 折叠桌
    for (var r = 0; r < 2; r++) {
      var rx = -0.5 + r * 1.0;
      W.box(0.86, 0.05, 0.5, rx, 0.4, W.d - 0.4, 0x8a949a); W.box(0.86, 0.05, 0.5, rx, 1.0, W.d - 0.4, 0x8a949a); W.box(0.86, 0.05, 0.5, rx, 1.6, W.d - 0.4, 0x8a949a);
      for (var i = 0; i < 3; i++) W.box(0.3, 0.26, 0.34, rx - 0.24 + i * 0.24, 0.56 + (i % 2) * 0.6 + 0.13, W.d - 0.4, pick(rng, [0xd06a4a, 0x4a8ab0, 0x6aa86a, 0xd9b04a, 0xe8e2d4]));
    }
    W.box(0.4, 1.1, 0.4, W.w / 2 - 0.36, 0.55, W.d - 0.9, 0xe8eaec); W.cyl(0.16, 0.42, W.w / 2 - 0.36, 1.1, W.d - 0.9, 0x8fd0e8, 10);  // 饮水机
    table(W, 0.1, W.d - 1.32, 0.9, 0.5, 0.74, 0xc8a878);
  };

  // ================= 门厅实景（真门洞后面的门后空间） =================
  R.lobby = function (W, rng, c) {
    var style = (c && c.style) || 'residential';
    var w = W.w, h = W.h, d = W.d;
    if (style === 'office') {
      W.cell(0xc9d3d8, 0x8f9aa2, 0xeef2f4, { floorCol: 0x8f9aa2 });
      W.quad([[-w / 2, 0.012, 0], [w / 2, 0.012, 0], [w / 2, 0.012, d], [-w / 2, 0.012, d]], [0, 1, 0], 0xb0b8be);
      // 电梯 2 门 + 指示牌 + 闸机 + 绿植
      for (var e = 0; e < 2; e++) {
        var ex = -w / 2 + 0.9 + e * 1.25;
        W.box(0.9, 2.3, 0.1, ex, 1.15, d - 0.06, 0x4f5a62); W.box(0.76, 2.1, 0.04, ex, 1.12, d - 0.12, 0x9aa8b2); W.box(0.03, 2.1, 0.05, ex, 1.12, d - 0.13, 0x3a444c);
        W.box(0.24, 0.14, 0.03, ex, 2.5, d - 0.12, 0x1e2a30); W.box(0.1, 0.08, 0.02, ex, 2.5, d - 0.14, 0xffb04a);
      }
      W.box(0.5, 0.07, 0.5, w / 2 - 0.5, 0.035, d * 0.45, 0xb88a5a); plant(W, w / 2 - 0.5, d * 0.45, 1.2, 0x707a80);
      W.box(w - 1.2, 0.14, 0.36, 0, 2.9, d - 0.2, 0x3a444c); W.box(0.7, 0.1, 0.03, -0.3, 2.9, d - 0.02, 0x8fd0ff);
      return;
    }
    if (style === 'industrial') {
      W.cell(0xb8bcbc, 0x8e9088, 0xdfe2df, { noSkirt: true, lamp: 0xf0ecd8 });
      boxesStack(W, -w / 2 + 0.55, d - 0.6, 3, rng);
      W.box(0.8, 0.06, 0.9, w / 2 - 0.6, 0.6, d - 0.7, 0x5a6a74); W.box(0.8, 0.06, 0.9, w / 2 - 0.6, 1.3, d - 0.7, 0x5a6a74);
      for (var k = 0; k < 3; k++) W.box(0.4, 0.3, 0.5, w / 2 - 0.6, 0.82 + k * 0.36, d - 0.7, pick(rng, [0xc2a172, 0xb99462, 0xd0b284]));
      W.box(0.5, 0.5, 0.06, 0, 2.4, d - 0.06, 0xd9b03a); W.box(0.36, 0.36, 0.02, 0, 2.4, d - 0.1, 0x2a2a2a);
      for (var s = 0; s < 3; s++) W.box(0.2, 0.2, 0.02, -0.2 + s * 0.2, 2.4, d - 0.11, s === 1 ? 0xd9b03a : 0x2a2a2a);
      return;
    }
    if (style === 'old') {
      W.cell(0xe4d8c0, 0x9a8a70, 0xf0e8d4);
      // 木信箱墙 + 木楼梯 + 自行车
      W.box(Math.min(1.6, w - 1.3), 1.1, 0.3, -w / 2 + 0.95, 1.45, d - 0.2, 0x8a6238);
      for (var mb = 0; mb < 2; mb++) for (var ma = 0; ma < 4; ma++) {
        var mx = -w / 2 + 0.42 + ma * 0.36, my = 1.08 + mb * 0.5;
        if (mx > -0.5) continue;
        W.box(0.3, 0.38, 0.06, mx, my + 0.2, d - 0.38, 0xa87a48); W.box(0.2, 0.06, 0.02, mx, my + 0.32, d - 0.42, 0xd8b46a);
      }
      for (var st = 0; st < 5; st++) W.box(1.0, 0.2, 0.34, w / 2 - 0.62, 0.1 + st * 0.2, d - 0.4 - st * 0.32, 0x8a6238);
      W.box(0.06, 1.1, 0.06, w / 2 - 0.14, 0.55, d - 0.34, 0x6a4a2a);
      W.box(0.2, 0.5, 0.08, w / 2 - 1.2, 0.42, d - 1.6, 0x3a4a5a); W.cyl(0.3, 0.05, w / 2 - 1.2, 0.34, d - 1.5, 0x2a2a2a, 10);
      return;
    }
    if (style === 'school') {
      W.cell(0xefe6cc, 0xbfa070, 0xf8f4e8);
      W.box(Math.min(1.8, w - 1.0), 1.0, 0.08, -0.2, 1.9, d - 0.1, 0x3a6a4a);        // 公告栏
      for (var p = 0; p < 4; p++) W.box(0.28 + rng() * 0.12, 0.34, 0.02, -0.8 + p * 0.42, 1.85 + (p % 2) * 0.1, d - 0.15, pick(rng, [0xf4f0e0, 0xf0d8a8, 0xd0e0f0, 0xf0c8c8]));
      W.box(0.9, 1.0, 0.08, w / 2 - 0.75, 1.7, d - 0.1, 0xb8864a);                    // 荣誉墙
      for (var s2 = 0; s2 < 3; s2++) W.box(0.2, 0.26, 0.04, w / 2 - 0.9 + s2 * 0.16, 1.5 + (s2 % 2) * 0.3, d - 0.14, 0xd9a83a);
      for (var st2 = 0; st2 < 4; st2++) W.box(0.9, 0.2, 0.34, -w / 2 + 0.62, 0.1 + st2 * 0.2, d - 0.5 - st2 * 0.32, 0xb89868);
      return;
    }
    if (style === 'hospital') {
      W.cell(0xe9f0f1, 0xc8d2d4, 0xf6f9f9, { noSkirt: true });
      W.box(1.5, 0.95, 0.5, -0.3, 0.48, d - 0.5, 0xdfe8ea); W.box(1.56, 0.06, 0.56, -0.3, 0.98, d - 0.5, 0x9ab4bc);   // 导诊台
      W.box(0.5, 0.7, 0.04, -0.3, 1.6, d - 0.07, 0x8fb8c0); W.box(0.36, 0.3, 0.02, -0.3, 1.62, d - 0.1, 0xffffff);
      W.box(0.3, 0.3, 0.05, -0.36, 1.62, d - 0.11, 0x4a9ad0); W.box(0.1, 0.3, 0.05, -0.36, 1.62, d - 0.115, 0xffffff);
      for (var ch = 0; ch < 3; ch++) { W.box(0.42, 0.06, 0.42, w / 2 - 0.6 - ch * 0.0, 0.46, d - 0.6 - ch * 0.5, 0x5a9ab0); W.box(0.42, 0.5, 0.06, w / 2 - 0.6, 0.72, d - 0.36 - ch * 0.5, 0x4a8aa0); }
      return;
    }
    // 默认：居民楼 / 商住楼 单元门厅
    var tc = pick(rng, [0xcdd3d3, 0xc8c0b0, 0xd6cfc2, 0xc0c8cc]);
    W.cell(pick(rng, [0xf0e9da, 0xebe6dc, 0xf2ecde]), tc, 0xf8f6f0);
    // 地面 2×2 方格亮砖
    W.box(w - 0.5, 0.012, 0.02, 0, 0.02, d * 0.5, shade(tc, 0.86));
    // 信箱墙（左）
    var mcol = pick(rng, [0x7a8a94, 0x8a9a8a, 0x9a8a7a, 0x5f7a8a]);
    W.box(0.3, 1.15, Math.min(1.1, d - 1.4), -w / 2 + 0.2, 1.45, d - 1.25, mcol);
    for (var r = 0; r < 3; r++) for (var q = 0; q < 2; q++) {
      var mz = d - 1.62 + q * 0.42;
      W.box(0.04, 0.3, 0.32, -w / 2 + 0.36, 1.15 + r * 0.36, mz, shade(mcol, 1.12));
      W.box(0.02, 0.05, 0.22, -w / 2 + 0.385, 1.2 + r * 0.36, mz, 0xd8b46a);
    }
    // 消防栓箱
    W.box(0.1, 0.5, 0.42, -w / 2 + 0.06, 1.2, 0.55, 0xc23a32); W.box(0.02, 0.26, 0.28, -w / 2 + 0.12, 1.2, 0.55, 0xdfe6e8);
    // 电梯门（后墙）
    W.box(0.96, 2.25, 0.12, 0, 1.12, d - 0.06, 0x8a949c); W.box(0.8, 2.06, 0.05, 0, 1.1, d - 0.13, 0xb8c2c8); W.box(0.03, 2.06, 0.06, 0, 1.1, d - 0.14, 0x5a646c);
    W.box(0.26, 0.14, 0.03, 0, 2.4, d - 0.14, 0x1e282e); W.box(0.1, 0.08, 0.02, 0, 2.4, d - 0.16, 0xffb04a);
    // 楼梯（右，向后上升）
    for (var st = 0; st < 5; st++) W.box(0.9, 0.2, 0.32, w / 2 - 0.6, 0.1 + st * 0.2, d - 0.32 - st * 0.3, pick(rng, [0xc8c2b4, 0xbdb6a8]));
    W.box(0.06, 1.05, 0.06, w / 2 - 0.16, 0.52, d - 0.3, 0x5a646c);
    // 公告栏（右墙前段）+ 盆栽
    W.box(0.06, 0.62, 0.72, w / 2 - 0.04, 1.55, d - 2.3, 0x6a8a9a); W.box(0.02, 0.48, 0.56, w / 2 - 0.08, 1.55, d - 2.3, 0xf4f0e0);
    for (var pp = 0; pp < 3; pp++) W.box(0.015, 0.14, 0.16, w / 2 - 0.095, 1.62 - (pp % 2) * 0.18, d - 2.46 + pp * 0.16, pick(rng, [0xe0a0a0, 0xa0c0e0, 0xe0d090]));
    plant(W, -w / 2 + 0.42, d - 0.42, 1.1, pick(rng, [0x8a6a52, 0x6a7a80, 0xb0694a]));
    // 电表箱 + 雨伞架
    W.box(0.12, 0.5, 0.36, w / 2 - 0.07, 1.75, 0.7, 0x9aa4a8); W.box(0.02, 0.36, 0.26, w / 2 - 0.14, 1.75, 0.7, 0x5a646c);
    W.cyl(0.12, 0.46, w / 2 - 0.3, 0, 0.9, 0x4a6a8a, 8);
  };

  // ================= 店面橱窗实景（整间店铺陈列） =================
  function shopTheme(name) {
    name = name || '';
    if (/咖啡|奶茶|茶饮|糖水|冰淇淋|蛋糕|面包|烘焙|糕/.test(name)) return 'cafe';
    if (/面|粉|饭|餐|早点|鱼丸|寿司|花甲|粥|饺|馄饨|锅|炸|卤|小吃|排档|酒|肠|烧烤|烤肠/.test(name)) return 'noodle';
    if (/水果|果蔬|鲜果|零食|炒货|糖/.test(name)) return 'market';
    if (/花|绿植|盆栽|园艺/.test(name)) return 'flower';
    if (/书|文具|自习|画|琴|乐器|唱片/.test(name)) return 'study';
    if (/药|诊所|宠物|猫|狗|母婴|保健|医/.test(name)) return 'care';
    if (/理发|美发|造型|裁缝|手作|干洗|洗衣|美甲|美容/.test(name)) return 'salon';
    if (/修|配钥匙|开锁|照相|摄影|眼镜|五金|电料|手机|数码|电脑|家居|窗帘|钟表|打印/.test(name)) return 'workshop';
    return 'retail';
  }
  RB.shopTheme = shopTheme;

  var GOODS = [0xd05a4a, 0x3f8ac0, 0xd9a83a, 0x5aa86a, 0x9a6ab8, 0xe8a060, 0xf0e4c8, 0x4ab0b0, 0xc86a8a, 0x7a9a4a, 0x2f5a8a, 0xe0d0a0];

  R.shopDisplay = function (W, rng, c) {
    var name = (c.rec && c.rec.shopName) || '小店';
    var theme = shopTheme(name);
    var Wd = W.w, H = W.h, D = W.d, hw = Wd / 2;
    var hsh = 0; for (var i = 0; i < name.length; i++) hsh = (hsh * 31 + name.charCodeAt(i)) % 9973;
    var r2 = function () { return Math.random(); };   // 不用随机：下面统一用 rng
    var warm = [0xfff3d6, 0xffefc8, 0xfaf0dc];
    var wallArr = { noodle: [0xf3e3c6, 0xf0dcc0, 0xead6b8], cafe: [0xf0e4d2, 0xe8d8c4, 0xf4ead8], market: [0xeef2e2, 0xf2eedc, 0xe6eedc], flower: [0xeef2e6, 0xf2f0e2], study: [0xf0e8d4, 0xeee4cc], care: [0xe8f2f0, 0xf0f4f0], salon: [0xf2e4ea, 0xefe4d8], workshop: [0xdcdfe0, 0xd6d8d2], retail: [0xf0ead8, 0xece4d0] }[theme] || [0xf0ead8];
    var floorArr = { noodle: [0xb89a78, 0xc0a888], cafe: [0xb08a62, 0xa87a56], market: [0xc8c4b4, 0xbdb8a8], flower: [0xa8b09a, 0xb0b8a0], study: [0xb08a5e, 0xa8805a], care: [0xbfc8c8, 0xb4c0c0], salon: [0xc0b0a8, 0xb8a8a0], workshop: [0x989ea0, 0x8e9496], retail: [0xc0b8a4, 0xb8b09c] }[theme] || [0xc0b8a4];
    W.cell(pick(rng, wallArr), pick(rng, floorArr), 0xfaf8f2, { noSkirt: true, lamp: 0xfff0cc });
    // 顶灯带
    for (var l = 0; l < 3; l++) W.box(Math.min(2.2, Wd * 0.22), 0.05, 0.26, -Wd * 0.28 + l * Wd * 0.28, H - 0.05, 0.9, 0xfff8e8);

    // 通用：后墙货架（逐主题用不同摆设）
    if (theme === 'noodle' || theme === 'cafe') {
      // 后墙菜单牌
      W.box(Math.min(Wd - 2.4, 4.6), 0.7, 0.06, 0, H - 0.55, D - 0.06, 0x3a2a1e);
      for (var m = 0; m < 9; m++) W.box(0.34, 0.1, 0.02, -1.6 + m * 0.4, H - 0.55 + ((m % 2) ? -0.14 : 0.12), D - 0.1, pick(rng, [0xf4e6c0, 0xffd27a, 0xffe9b0]));
      if (theme === 'noodle') {
        // 灶台 + 大汤锅 + 蒸笼 + 陈列台 + 桌凳
        var cx = -Wd * 0.16;
        W.box(2.4, 0.9, 0.8, cx, 0.45, D - 0.55, 0xc8c2b4); W.box(2.46, 0.06, 0.86, cx, 0.93, D - 0.55, 0xd8d2c4);
        for (var p = 0; p < 3; p++) {
          W.cyl(0.26, 0.36, cx - 0.75 + p * 0.75, 0.95, D - 0.55, 0x9aa0a4, 10);
          W.cyl(0.23, 0.04, cx - 0.75 + p * 0.75, 1.31, D - 0.55, p === 1 ? 0xe0a850 : 0xd8c8a8, 10);
        }
        W.box(0.6, 0.06, 0.4, cx - 0.9, 0.98, D - 0.96, 0xb07a4a);
        for (var st = 0; st < 4; st++) { W.cyl(0.06, 0.2, cx - 1.0 + st * 0.28, 1.0, D - 0.98, 0xf4f0e6, 8); }
        // 蒸笼摞
        for (var b = 0; b < 4; b++) W.cyl(0.26, 0.13, Wd * 0.2, 0.95 + b * 0.14, D - 0.5, 0xd8b884, 12);
        W.cyl(0.26, 0.16, Wd * 0.2, 1.51, D - 0.5, 0xe8d0a0, 12);
        // 前厅小桌 + 凳
        for (var t = 0; t < 3; t++) {
          var tx = -Wd * 0.3 + t * (Wd * 0.3);
          table(W, tx, D - 1.75, 0.72, 0.6, 0.74, 0xb07a4a);
          W.cyl(0.14, 0.42, tx - 0.55, 0, D - 1.75, 0xd06a4a, 8); W.cyl(0.14, 0.42, tx + 0.55, 0, D - 1.75, 0xd06a4a, 8);
          W.cyl(0.16, 0.09, tx, 0.77, D - 1.72, 0xf4f0e6, 10); W.cyl(0.12, 0.03, tx, 0.68, D - 1.7, 0xd9a050, 10);
          W.cyl(0.04, 0.18, tx + 0.26, 0.75, D - 1.78, 0x8a5a3a, 6); W.cyl(0.04, 0.18, tx + 0.3, 0.76, D - 1.86, 0x8a5a3a, 6);
        }
      } else {
        // 咖啡/烘焙：吧台 + 咖啡机 + 甜点柜 + 高脚凳 + 吊灯
        W.box(2.6, 0.95, 0.7, -Wd * 0.14, 0.48, D - 0.62, pick(rng, [0x8a6a4a, 0x6a8a7a, 0x5a6a7a])); W.box(2.66, 0.06, 0.76, -Wd * 0.14, 0.98, D - 0.62, 0xe8e2d6);
        W.box(0.62, 0.46, 0.44, -Wd * 0.14 - 0.5, 1.24, D - 0.6, 0x3a3e42); W.box(0.5, 0.08, 0.34, -Wd * 0.14 - 0.5, 1.02, D - 0.66, 0xc8ccd0);
        W.box(1.1, 0.46, 0.5, -Wd * 0.14 + 0.55, 1.1, D - 0.6, 0xd8ecf2);       // 玻璃甜点柜
        for (var ck = 0; ck < 5; ck++) { W.cyl(0.1, 0.1, -Wd * 0.14 + 0.15 + ck * 0.2, 0.98, D - 0.62, pick(rng, [0xe8b070, 0xd88a6a, 0xf0d8a0, 0xc86a8a, 0x8a5a3a]), 8); }
        for (var hs = 0; hs < 4; hs++) { W.cyl(0.03, 0.62, -Wd * 0.24 + hs * 0.78, 0.06, D - 1.42, 0x8a8e92, 6); W.cyl(0.15, 0.05, -Wd * 0.24 + hs * 0.78, 0.7, D - 1.42, 0xb07a52, 8); }
        for (var hb = 0; hb < 3; hb++) hangingLamp(W, -Wd * 0.24 + hb * 0.9, D - 1.1, H - 0.62, 0xffe2a8, 0.16);
        W.box(1.5, 0.05, 0.4, Wd * 0.3, 0.86, D - 1.5, 0xb08a62);       // 面包陈列台
        for (var br = 0; br < 6; br++) W.box(0.2, 0.14, 0.26, Wd * 0.3 - 0.55 + br * 0.22, 0.96, D - 1.5, pick(rng, [0xd8964a, 0xe0a85a, 0xc47a3a, 0xf0c87a]));
      }
      return;
    }
    if (theme === 'market' || theme === 'flower') {
      // 多层货架/花桶
      var shelves = Math.max(2, Math.floor((Wd - 1.0) / 1.5));
      for (var s = 0; s < shelves; s++) {
        var sx = -hw + 0.9 + s * ((Wd - 1.8) / (shelves - 1 || 1));
        W.box(1.1, 0.06, 0.6, sx, 0.5, D - 0.46, 0xb08a5a); W.box(1.1, 0.06, 0.6, sx, 1.05, D - 0.46, 0xb08a5a); W.box(1.1, 0.06, 0.6, sx, 1.6, D - 0.46, 0xb08a5a);
        W.box(0.06, 1.9, 0.6, sx - 0.52, 0.95, D - 0.46, 0x8a6a44); W.box(0.06, 1.9, 0.6, sx + 0.52, 0.95, D - 0.46, 0x8a6a44);
        for (var lv = 0; lv < 3; lv++) for (var k = 0; k < 4; k++) {
          var gx = sx - 0.39 + k * 0.26, gy = 0.54 + lv * 0.55;
          if (theme === 'flower') {
            W.cyl(0.09, 0.26, gx, gy, D - 0.46, pick(rng, [0x7aa8c0, 0xb8a88a, 0xd8d2c2, 0x8ab08a]), 8);
            W.box(0.2, 0.2, 0.2, gx, gy + 0.36, D - 0.46, 0x5a9a50); W.box(0.12, 0.12, 0.12, gx, gy + 0.5, D - 0.46, pick(rng, [0xff8fb8, 0xffd23f, 0xe86a5a, 0xc89ae8, 0xf4f0e0, 0xff9a4a]));
          } else {
            var gc = pick(rng, GOODS), gw = 0.18 + rng() * 0.06;
            W.box(gw, 0.22 + rng() * 0.1, 0.26, gx, gy + 0.14, D - 0.46, gc);
            W.box(gw * 0.8, 0.05, 0.02, gx, gy + 0.06, D - 0.32, 0xfff4cc);
          }
        }
      }
      // 前排：水果筐 / 花桶
      var rows = Math.max(2, Math.floor((Wd - 1.2) / 1.1));
      for (var fr = 0; fr < rows; fr++) {
        var fx = -hw + 0.8 + fr * ((Wd - 1.6) / (rows - 1 || 1));
        W.box(0.9, 0.36, 0.62, fx, 0.2, D - 1.5, 0xb8885a);
        for (var fk = 0; fk < 6; fk++) {
          var fgc = pick(rng, theme === 'flower' ? [0xff8fb8, 0xffd23f, 0xe86a5a, 0xc89ae8, 0xf4f0e0] : [0xe0533a, 0xf0a03a, 0xf0d040, 0x7ab84a, 0xd06a9a, 0x8a5a3a]);
          W.box(0.22, 0.2, 0.24, fx - 0.3 + (fk % 3) * 0.3, 0.46 + Math.floor(fk / 3) * 0.14, D - 1.42 + (fk % 2) * 0.24, fgc);
        }
        W.box(0.34, 0.14, 0.02, fx, 0.5, D - 1.18, 0xfff6cc);
      }
      return;
    }
    if (theme === 'study') {
      // 书架 + 阅览桌 + 台灯 + 文具架
      for (var b = 0; b < 2; b++) bookshelf(W, -hw + 1.2 + b * 1.7, D - 0.24, 1.5, 2.3, 0x7a5a3a, rng);
      W.box(1.5, 0.06, 0.66, 0.5, 0.75, D - 1.25, 0xb08a5e); W.box(0.08, 0.74, 0.56, -0.1, 0.37, D - 1.25, 0x8a6a44); W.box(0.08, 0.74, 0.56, 1.1, 0.37, D - 1.25, 0x8a6a44);
      W.cyl(0.08, 0.24, 0.2, 0.78, D - 1.2, 0xd8a84a, 8); W.cyl(0.06, 0.05, 0.2, 0.93, D - 1.2, 0x3a3a3a, 6);
      W.box(0.34, 0.05, 0.26, 0.72, 0.78, D - 1.28, 0xf4f0e4); W.box(0.32, 0.05, 0.24, 0.74, 0.82, D - 1.3, 0xd0d8e0);
      for (var st2 = 0; st2 < 3; st2++) W.box(0.8, 0.05, 0.5, hw - 0.9, 0.5 + st2 * 0.5, D - 1.6, 0xc8a878);
      for (var pn = 0; pn < 8; pn++) W.cyl(0.03, 0.16, hw - 1.2 + (pn % 4) * 0.14, 0.52 + Math.floor(pn / 4) * 0.5 + (pn % 2) * 0.4, D - 1.6 + (pn % 2) * 0.16, pick(rng, [0x3a6a9a, 0xd05a4a, 0x3a8a5a, 0xd9a83a]), 6);
      return;
    }
    if (theme === 'care' || theme === 'salon' || theme === 'workshop') {
      // 后墙货架（整排）+ 柜台
      W.box(Math.min(Wd - 1.2, 6.5), 0.06, 0.44, 0, 0.7, D - 0.3, 0x9aa2a6); W.box(Math.min(Wd - 1.2, 6.5), 0.06, 0.44, 0, 1.35, D - 0.3, 0x9aa2a6); W.box(Math.min(Wd - 1.2, 6.5), 0.06, 0.44, 0, 2.0, D - 0.3, 0x9aa2a6);
      for (var sk = 0; sk < 3; sk++) for (var it = 0; it < 10; it++) {
        var ix = -Math.min(Wd - 1.6, 5.9) / 2 + 0.3 + it * ((Math.min(Wd - 1.6, 5.9) - 0.4) / 9);
        var iyy = 0.74 + sk * 0.65;
        if (theme === 'salon') {
          if (it % 3 === 0) W.cyl(0.05, 0.18, ix, iyy, D - 0.3, pick(rng, [0xd06a9a, 0x4a9ab0, 0xd9a83a, 0x8a6ab8]), 8);
          else W.box(0.12, 0.24, 0.1, ix, iyy + 0.12, D - 0.3, pick(rng, [0xe8a0b8, 0xf0d8a0, 0x9ac8e0, 0xc8b0e0, 0xf0f0e8]));
        } else if (theme === 'care') {
          W.box(0.16, 0.26, 0.16, ix, iyy + 0.13, D - 0.3, pick(rng, [0xffffff, 0x8fd0a0, 0x6fb0e0, 0xe86a6a, 0xf0d060, 0xd8e8f0]));
          if (it % 4 === 0) W.box(0.12, 0.06, 0.02, ix, iyy + 0.2, D - 0.2, 0xd05a5a);
        } else {
          W.box(0.14 + rng() * 0.08, 0.14 + rng() * 0.18, 0.2, ix, iyy + 0.12, D - 0.3, pick(rng, [0x3a3e42, 0xb04a3a, 0xd9a23f, 0x8a8e92, 0x4a7aa8, 0x5a9a6a, 0xd8d8d0]));
        }
      }
      // 柜台
      W.box(Math.min(Wd - 2.2, 3.6), 0.96, 0.66, 0.3, 0.48, D - 1.25, pick(rng, [0xb89a78, 0x8a9aa2, 0xc8b8a0])); W.box(Math.min(Wd - 2.1, 3.7), 0.06, 0.72, 0.3, 0.99, D - 1.25, 0xe8e4dc);
      W.box(0.5, 0.36, 0.4, 0.0, 1.2, D - 1.25, 0x30363c); W.box(0.42, 0.28, 0.02, 0.0, 1.2, D - 1.46, 0x6fc09a);
      if (theme === 'salon') {
        for (var mr = 0; mr < 2; mr++) { W.box(0.72, 1.0, 0.05, -hw + 1.3 + mr * 1.1, 1.75, D - 0.08, 0xcfe0e8); W.box(0.78, 0.06, 0.08, -hw + 1.3 + mr * 1.1, 1.22, D - 0.1, 0x4a3a2e); }
        for (var ch = 0; ch < 2; ch++) { chair(W, -hw + 1.3 + ch * 1.1, D - 0.95, 0, 0xb0506a); W.cyl(0.2, 0.08, -hw + 1.3 + ch * 1.1, 0.1, D - 0.95, 0x707880, 10); }
      } else {
        for (var bs = 0; bs < 3; bs++) { W.box(0.5, 0.9, 0.42, hw - 1.1 - bs * 0.62, 0.45, D - 1.6, pick(rng, [0xc2a172, 0xb99462, 0xd0b284])); }
      }
      return;
    }
    // retail 杂货铺（默认）：货架排 + 收银台 + 海报
    var rows2 = Math.max(2, Math.floor((Wd - 1.2) / 1.7));
    for (var r3 = 0; r3 < rows2; r3++) {
      var rx = -hw + 1.0 + r3 * ((Wd - 2.0) / (rows2 - 1 || 1));
      W.box(1.3, 0.05, 0.5, rx, 0.55, D - 0.5, 0xd8d2c2); W.box(1.3, 0.05, 0.5, rx, 1.1, D - 0.5, 0xd8d2c2); W.box(1.3, 0.05, 0.5, rx, 1.65, D - 0.5, 0xd8d2c2);
      W.box(0.06, 1.95, 0.5, rx - 0.62, 0.98, D - 0.5, 0xb8b0a0); W.box(0.06, 1.95, 0.5, rx + 0.62, 0.98, D - 0.5, 0xb8b0a0);
      for (var lv2 = 0; lv2 < 3; lv2++) for (var k2 = 0; k2 < 4; k2++) {
        W.box(0.22, 0.24 + rng() * 0.08, 0.28, rx - 0.45 + k2 * 0.3, 0.7 + lv2 * 0.55, D - 0.5, pick(rng, GOODS));
      }
    }
    W.box(1.5, 0.96, 0.64, 0, 0.48, D - 1.5, 0xb89a78); W.box(1.56, 0.06, 0.7, 0, 0.99, D - 1.5, 0xe8e4dc);
    W.box(0.46, 0.32, 0.4, -0.3, 1.18, D - 1.5, 0x30363c);
    for (var j = 0; j < 3; j++) W.box(0.34, 0.44, 0.03, hw - 0.9 - j * 0.42, 2.2, D - 0.06, pick(rng, [0xe05a4a, 0x4a8ad0, 0xe0b03a, 0x5ac07a]));
  };

  // ---- 注册全部内置原型 ----
  for (var k in R) RB.rooms[k] = R[k];
  RB.builtinRoomKeys = Object.keys(R);
})();