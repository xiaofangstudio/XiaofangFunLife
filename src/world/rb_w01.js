/* rb_w01.js —— 真实楼宇批次模块（R22 子代理独占编辑；契约见 docs/realbld_contract.md）
 * 批次 W01：方岛西半片·西侧中部街区（x∈[-728,-26], z∈[-736,-51]）
 * 每栋楼独立主题与陈设，禁止复制粘贴同一套内饰。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var RB = XF.bld; if (!RB) return;

  function rngFor(api, k) { return XF.util.rng(api.seed * 13 + k); }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

  // ============ 自定义窗内房间原型 ============
  // W01-A：生鲜店橱窗——果蔬筐与冷藏柜
  RB.room('w01_greengrocer', function (W, rng, c) {
    W.cell(0xf0ead8, 0xc9b98a, 0xf6f2e8);
    for (var r = 0; r < 2; r++) {
      for (var lv = 0; lv < 3; lv++) {
        var lx = -0.85 + r * 1.0, ly = 0.32 + lv * 0.55, lz = W.d - 0.42;
        W.box(0.8, 0.3, 0.5, lx, ly, lz, pick(rng, [0xb98a52, 0xa87a44, 0xc89a62]));
        for (var p = 0; p < 3; p++) {
          var col = pick(rng, [0xd94a3a, 0xe8a83a, 0x6aa848, 0xc85a3a, 0xf0d050]);
          W.box(0.16, 0.16, 0.16, lx - 0.22 + p * 0.22, ly + 0.2, lz + (p % 2 ? 0.12 : -0.1), col);
        }
      }
    }
    W.box(0.6, 1.9, 0.5, 0.95, 0.95, W.d - 0.5, 0xdfe6ea);
    W.box(0.5, 1.6, 0.06, 0.95, 0.95, W.d - 0.24, 0x9fc8d8, 0);
    W.box(1.6, 0.75, 0.5, 0, 0.38, 0.5, 0x8a6a44);
  });

  // W01-B：电竞公司窗——机箱与灯带
  RB.room('w01_gaming', function (W, rng, c) {
    W.cell(0x2a3038, 0x3a4048, 0x1c2228);
    for (var r = 0; r < 2; r++) {
      for (var i = 0; i < 3; i++) {
        var lx = -0.8 + i * 0.8, ly = 0.5, lz = W.d - 0.55 - r * 0.5;
        W.box(0.32, 0.9, 0.36, lx, ly, lz, 0x22262c);
        W.box(0.26, 0.06, 0.02, lx, ly + 0.28, lz + 0.19, pick(rng, [0x4fd0ff, 0xff5ad0, 0x6aff9a, 0xffd04a]));
      }
    }
    W.box(1.7, 0.06, 0.5, 0, 0.72, 0.6, 0x2e343c);
    W.box(0.6, 0.36, 0.04, -0.35, 1.0, 0.5, 0x161a1e);
    W.box(0.6, 0.36, 0.04, 0.4, 1.0, 0.5, 0x161a1e);
    W.quad([[-1.1, 1.9, W.d - 0.06], [-1.1, 2.3, W.d - 0.06], [1.1, 2.3, W.d - 0.06], [1.1, 1.9, W.d - 0.06]], [0, 0, 1], 0x3fc8ff);
  });

  // W01-C：牙科诊所窗——导诊台与牙模展柜
  RB.room('w01_clinic', function (W, rng, c) {
    W.cell(0xeef2f0, 0xc8d6d2, 0xf8fbf9);
    // 导诊台
    W.box(1.8, 0.85, 0.5, -0.3, 0.43, W.d - 0.5, 0xdfe8ea);
    W.box(1.9, 0.06, 0.56, -0.3, 0.88, W.d - 0.5, 0x8fb4bc);
    W.box(0.5, 0.36, 0.04, -0.9, 1.15, W.d - 0.5, 0x2a3036);
    // 牙模展柜（右侧）
    W.box(0.6, 1.5, 0.4, 0.95, 0.75, W.d - 0.45, 0xe8eef0);
    for (var m = 0; m < 3; m++) W.cyl(0.1, 0.16, 0.95, 0.35 + m * 0.45, W.d - 0.45, 0xf4f0e8, 10);
    // 候诊椅
    W.box(0.5, 0.06, 0.45, -0.9, 0.46, 0.7, 0x5a9ab0);
    W.box(0.5, 0.44, 0.06, -0.9, 0.72, 0.5, 0x4a8aa0);
  });

  // W01-D：咖啡店窗——吧台与甜点柜
  RB.room('w01_coffee', function (W, rng, c) {
    W.cell(0xefe6d6, 0xc9b18a, 0xf6f2e8);
    // 吧台
    W.box(2.0, 0.85, 0.55, -0.2, 0.43, W.d - 0.5, 0x8a6a44);
    W.box(2.1, 0.06, 0.6, -0.2, 0.88, W.d - 0.5, 0xd8c8a0);
    // 甜点冷藏柜（右）
    W.box(0.6, 1.4, 0.4, 0.95, 0.7, W.d - 0.45, 0xeef2f4);
    for (var t = 0; t < 3; t++) W.box(0.34, 0.12, 0.26, 0.95, 0.4 + t * 0.42, W.d - 0.45, pick(rng, [0xd9a878, 0xc88878, 0xe8c898]));
    // 小圆桌
    W.cyl(0.28, 0.06, -0.7, 0.62, 0.7, 0x8a6a44, 14);
    W.cyl(0.05, 0.56, -0.7, 0.3, 0.7, 0x5a4a38, 8);
  });

  // ============ 楼栋注册 ============
  RB.register({
    id: 'W01',
    buildings: [
      // 1. idx1578 · 商住楼 · 快递驿站门厅（10F）
      {
        x: -281.7, z: -450.9,
        name: '方岛西寓·快递驿站',
        wall: 0xece6d8, trim: 0xcfc8b8, frame: 0x5c6b74, door: 0x7a5236,
        rooms: ['livingSofa', 'kitchen', 'dining', 'study', 'homeOffice'],
        interior: {
          name: '快递驿站门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 1);
            var w = 9, d = 7.2, h = 3.6;
            api.room(w, d, h, { floor: 0xcdd3d3, wall: 0xefe8d8, ceil: 0xf8f6f0 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 快递货架（左墙，三层两列）
            for (var r = 0; r < 2; r++) {
              var rx = -w / 2 + 1.3 + r * 2.0, rz = -d / 2 + 1.4;
              for (var lv = 0; lv < 3; lv++) api.box(1.7, 0.08, 0.95, rx, 0.5 + lv * 1.05, rz, 0x5a6a74);
              api.box(0.08, 3.1, 0.08, rx - 0.82, 1.55, rz - 0.42, 0x44525c);
              api.box(0.08, 3.1, 0.08, rx + 0.82, 1.55, rz - 0.42, 0x44525c);
              api.box(0.08, 3.1, 0.08, rx - 0.82, 1.55, rz + 0.42, 0x44525c);
              api.box(0.08, 3.1, 0.08, rx + 0.82, 1.55, rz + 0.42, 0x44525c);
              for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 3; k++) {
                if (rng() < 0.18) continue;
                var s = 0.5 + rng() * 0.14;
                api.box(s, s * 0.7, 0.72, rx - 0.55 + k * 0.55, 0.54 + lv2 * 1.05 + s * 0.35, rz,
                  pick(rng, [0xc2a172, 0xb99462, 0xd0b284, 0xa98a5c, 0xc8b898]));
              }
              api.collide(rx, rz, 1.8, 1.0);
            }
            api.text('快 递 货 架', 1.6, 0.3, -w / 2 + 2.3, 3.05, -d / 2 + 0.1, 0, { fg: '#3a444c', bg: '#e8e2d0' });
            api.spot('rack', -w / 2 + 2.3, -d / 2 + 2.3, 2.2, '看快递货架', api.talk('货架上码着待取的包裹，取件码尾号 1104 的在最上层。'));
            // 外卖保温箱（后墙右）
            var bx = w / 2 - 1.5, bz = -d / 2 + 1.3;
            for (var s = 0; s < 3; s++) api.box(1.1, 0.55, 0.75, bx, 0.3 + s * 0.6, bz, pick(rng, [0xd95a3a, 0x3a7ab0, 0x5a8a5a]));
            api.collide(bx, bz, 1.2, 0.85);
            api.text('外卖保温箱', 1.4, 0.26, bx, 2.55, -d / 2 + 0.1, 0, { fg: '#f4f0e0', bg: '#7a3a30' });
            // 电瓶车（右中）
            var ex = w / 2 - 1.6, ez = 0.4;
            api.box(1.3, 0.42, 0.42, ex, 0.6, ez, 0x3a6a9a);
            api.box(0.42, 0.62, 0.36, ex + 0.52, 0.95, ez, 0x3a6a9a);
            api.cyl(0.26, 0.26, 0.09, ex - 0.55, 0.28, ez, 0x222222, { seg: 14, rx: Math.PI / 2 });
            api.cyl(0.26, 0.26, 0.09, ex + 0.55, 0.28, ez, 0x222222, { seg: 14, rx: Math.PI / 2 });
            api.box(0.06, 0.05, 0.52, ex + 0.62, 1.32, ez, 0x2a2a2a);
            api.collide(ex, ez, 1.5, 0.6);
            // 打包台（中部靠左前）
            api.box(2.0, 0.09, 0.85, -1.2, 0.9, 1.6, 0x8a7256);
            api.box(0.1, 0.88, 0.78, -2.1, 0.44, 1.6, 0x5a5a58);
            api.box(0.1, 0.88, 0.78, -0.3, 0.44, 1.6, 0x5a5a58);
            api.box(0.5, 0.32, 0.4, -1.6, 1.1, 1.6, 0xc8b898);
            api.collide(-1.2, 1.6, 2.1, 0.95);
            api.spot('pack', -1.2, 2.4, 1.9, '打包台', api.talk('打包台上放着气泡膜、胶带纸和一台面单打印机。'));
            // 公告栏（右墙靠前）
            api.box(0.07, 0.8, 1.3, w / 2 - 0.05, 1.55, d / 2 - 2.3, 0x6a8a9a);
            api.box(0.03, 0.64, 1.12, w / 2 - 0.1, 1.55, d / 2 - 2.3, 0xf4f0e0);
            for (var p = 0; p < 4; p++) api.box(0.02, 0.24, 0.22, w / 2 - 0.12, 1.66 - (p % 2) * 0.3, d / 2 - 2.72 + p * 0.26,
              pick(rng, [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2]));
            api.spot('board', w / 2 - 0.9, d / 2 - 2.3, 1.9, '看公告栏', api.talk('公告栏：驿站营业时间 8:00–21:00，大件包裹请到侧门搬抬。'));
            for (var l = 0; l < 3; l++) { api.box(2.2, 0.06, 0.34, -3.0 + l * 3.0, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-3.0 + l * 3.0, h - 0.8, 0.5, 0xfff4e0, 0.8, 16); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 2. idx1584 · 写字楼 · 正衡律师事务所大堂（7F）
      {
        x: -306.3, z: -430.7,
        name: '正衡律师事务所',
        wall: 0xd8cfc0, trim: 0x9a8464, frame: 0x3a444c, door: 0x5a4030,
        rooms: ['officeDesk', 'meeting', 'officeBoss', 'restLounge', 'libraryRoom'],
        interior: {
          name: '律所大堂',
          build: function (spec, api) {
            var rng = rngFor(api, 2);
            var w = 13, d = 9, h = 4.4;
            api.room(w, d, h, { floor: 0x8f8578, wall: 0xd8cfc0, ceil: 0xf2eee6 });
            for (var gx = -w / 2 + 1.4; gx < w / 2; gx += 1.4) api.box(0.03, 0.012, d - 0.1, gx, 0.026, 0, RB.shade(0x8f8578, 0.8));
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 铜牌前台（左后）+ 背景墙
            api.box(3.2, 1.05, 0.8, -w / 2 + 2.9, 0.53, -d / 2 + 1.5, 0x6a5a48);
            api.box(3.3, 0.08, 0.9, -w / 2 + 2.9, 1.08, -d / 2 + 1.5, 0xd8c8a0);
            api.collide(-w / 2 + 2.9, -d / 2 + 1.5, 3.3, 0.95);
            api.box(3.6, 2.7, 0.12, -w / 2 + 2.9, 2.1, -d / 2 + 0.1, 0x4a3a2c);
            api.text('正 衡 律 师 事 务 所', 3.1, 0.5, -w / 2 + 2.9, 2.5, -d / 2 + 0.18, 0, { fg: '#e8c878', bg: null });
            api.box(0.56, 0.4, 0.06, -w / 2 + 2.1, 1.28, -d / 2 + 1.5, 0x2a3036);
            api.box(0.48, 0.3, 0.02, -w / 2 + 2.1, 1.28, -d / 2 + 1.46, 0x8fb4bc);
            api.spot('desk', -w / 2 + 2.9, -d / 2 + 2.3, 2.2, '前台', api.talk('前台律师助理提醒：委托材料请先到接待室登记，预约在二楼。'));
            // 档案柜墙（后墙中部）
            for (var fc = 0; fc < 3; fc++) {
              var fx = -0.6 + fc * 1.55;
              api.box(1.3, 2.2, 0.5, fx, 1.1, -d / 2 + 0.55, 0x7a6a58);
              for (var fr = 0; fr < 4; fr++) api.box(1.16, 0.42, 0.04, fx, 0.38 + fr * 0.52, -d / 2 + 0.82, RB.shade(0x7a6a58, 1.12));
              api.box(0.2, 0.06, 0.04, fx - 0.3, 1.1, -d / 2 + 0.86, 0xd8b46a);
            }
            api.collide(1.0, -d / 2 + 0.9, 4.6, 0.8);
            api.spot('archive', 1.0, -d / 2 + 1.8, 2.1, '档案柜', api.talk('档案柜按年份编号：2018–2024 案卷均已归档，涉密卷宗需经审批。'));
            // 等候皮沙发（右侧）+ 茶几 + 法律展架
            var sx = w / 2 - 2.6, sz = -d / 2 + 2.4;
            api.box(2.3, 0.42, 0.85, sx, 0.23, sz, 0x6a4a36);
            api.box(2.3, 0.62, 0.18, sx, 0.66, sz - 0.36, 0x5a3e2c);
            api.box(0.2, 0.54, 0.85, sx - 1.1, 0.48, sz, 0x553826);
            api.box(0.2, 0.54, 0.85, sx + 1.1, 0.48, sz, 0x553826);
            api.collide(sx, sz, 2.4, 0.9);
            api.box(1.1, 0.08, 0.6, sx, 0.42, sz + 1.15, 0xb08a5e);
            api.box(0.9, 0.38, 0.4, sx, 0.19, sz + 1.15, 0x8a6a44);
            api.box(0.4, 0.26, 0.06, sx - 0.2, 0.62, sz + 1.1, 0x3a5a7a);
            api.spot('sofa', sx, sz + 1.5, 2.0, '等候沙发', api.talk('皮沙发旁的茶几上摊着一份《民法典》释义汇编。'));
            // 法律资料展架（右前）
            var rx2 = w / 2 - 0.7, rz2 = d / 2 - 1.4;
            api.box(0.9, 1.7, 0.35, rx2, 0.85, rz2, 0x5a4a38);
            for (var sh = 0; sh < 3; sh++) api.box(0.78, 0.06, 0.3, rx2, 0.4 + sh * 0.45, rz2, 0x8a7256);
            for (var bk = 0; bk < 6; bk++) api.box(0.1, 0.34, 0.24, rx2 - 0.3 + bk * 0.12, 0.58 + Math.floor(bk / 3) * 0.45, rz2,
              pick(rng, [0x8a3a3a, 0x3a5a7a, 0x5a6a3a, 0x7a6a3a]));
            api.collide(rx2, rz2, 1.0, 0.5);
            // 导视牌（左墙靠前）
            api.box(0.1, 1.9, 0.8, -w / 2 + 0.5, 1.0, 1.6, 0x2f3a42);
            api.text('楼层导视', 0.72, 0.2, -w / 2 + 0.57, 1.72, 1.6, Math.PI / 2, { fg: '#f0f0ea', bg: null });
            for (var f = 0; f < 5; f++) api.box(0.02, 0.06, 0.5, -w / 2 + 0.57, 1.45 - f * 0.18, 1.6, pick(rng, [0xe8c878, 0xf4f4f4, 0xf4f4f4]));
            api.spot('sign', -w / 2 + 1.2, 1.6, 1.9, '导视牌', api.talk('1F 接待·档案 · 2F 诉讼部 · 3F 非诉部 · 4F 合伙人会议室'));
            for (var l2 = 0; l2 < 4; l2++) { api.box(2.4, 0.06, 0.36, -4.2 + l2 * 2.8, h - 0.05, 0, 0xfff8ea, { basic: true }); api.light(-4.2 + l2 * 2.8, h - 0.8, 0.5, 0xfff4e2, 0.55, 14); }
            api.cyl(0.3, 0.24, 0.5, w / 2 - 0.6, 0.27, d / 2 - 0.7, 0x707a80, { seg: 14 });
            api.sph(0.5, w / 2 - 0.6, 1.35, d / 2 - 0.7, 0x4f8c46, { sy: 1.3 });
            api.collide(w / 2 - 0.6, d / 2 - 0.7, 0.7, 0.7);
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 3. idx1577 · 商住楼 · 鲜蔬小屋底商门厅（10F）
      {
        x: -306, z: -450.9,
        name: '鲜蔬小屋',
        wall: 0xeef0e6, trim: 0xb8c0a8, frame: 0x4a5a4a, door: 0x6a5a3a,
        rooms: ['kitchen', 'dining', 'livingSofa', 'study'],
        interior: {
          name: '生鲜店门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 3);
            var w = 9, d = 7.2, h = 3.6;
            api.room(w, d, h, { floor: 0xc8d2c4, wall: 0xf0f2ea, ceil: 0xf8fbf4 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            var vegCols = [0xd94a3a, 0xe8a83a, 0x6aa848, 0xc85a3a, 0xf0d050, 0x8ac85a];
            // 果蔬货架（后墙，三列两层）
            for (var c = 0; c < 3; c++) {
              var cx = -2.6 + c * 2.6, cz = -d / 2 + 1.3;
              for (var lv = 0; lv < 2; lv++) api.box(2.2, 0.08, 0.9, cx, 0.55 + lv * 1.05, cz, 0x7a8a62);
              api.box(0.08, 2.1, 0.08, cx - 1.05, 1.05, cz - 0.4, 0x5a6a48);
              api.box(0.08, 2.1, 0.08, cx + 1.05, 1.05, cz - 0.4, 0x5a6a48);
              for (var lv2 = 0; lv2 < 2; lv2++) for (var k = 0; k < 4; k++) {
                api.box(0.3, 0.24, 0.3, cx - 0.82 + k * 0.55, 0.62 + lv2 * 1.05, cz, pick(rng, vegCols));
              }
              api.collide(cx, cz, 2.3, 1.0);
            }
            api.text('今 日 鲜 蔬', 1.8, 0.3, 0, 2.85, -d / 2 + 0.1, 0, { fg: '#3a5a3a', bg: '#eef4e2' });
            api.spot('veg', 0, -d / 2 + 2.3, 2.2, '看果蔬架', api.talk('青菜、番茄、萝卜都带晨露，橙子今天刚到一批。'));
            // 冷藏柜（左墙高柜两台）
            for (var r = 0; r < 2; r++) {
              var rx3 = -w / 2 + 0.7, rz3 = -d / 2 + 2.6 + r * 2.0;
              api.box(1.1, 1.95, 0.85, rx3, 0.98, rz3, 0xdfe6ea);
              api.box(0.92, 1.6, 0.06, rx3, 0.98, rz3 + 0.45, 0x9fc8d8, 0);
              for (var mi = 0; mi < 3; mi++) api.box(0.7, 0.3, 0.2, rx3, 0.55 + mi * 0.5, rz3 + 0.48, pick(rng, [0xc8e0e8, 0xe8d8c8, 0xd8e8c8]));
              api.collide(rx3, rz3, 1.2, 1.0);
            }
            api.spot('fridge', -w / 2 + 1.2, -d / 2 + 2.6, 1.9, '冷藏柜', api.talk('冷藏柜里是牛奶、酸奶和盒装豆腐，注意保质期。'));
            // 收银台（右前）
            var cx4 = w / 2 - 1.5, cz4 = d / 2 - 1.6;
            api.box(2.2, 0.95, 0.8, cx4, 0.48, cz4, 0x8a6a44);
            api.box(2.3, 0.08, 0.88, cx4, 0.98, cz4, 0xd8c8a0);
            api.collide(cx4, cz4, 2.3, 0.9);
            api.box(0.56, 0.4, 0.06, cx4 - 0.6, 1.25, cz4, 0x2a3036);
            api.box(0.48, 0.3, 0.02, cx4 - 0.6, 1.25, cz4 - 0.04, 0x6fc09a);
            api.box(0.3, 0.18, 0.3, cx4 + 0.5, 1.12, cz4, 0xe8e4dc);
            api.spot('cash', cx4, cz4 + 1.1, 1.9, '收银台', api.talk('收银台扫码支持移动支付，会员积分在左下角登记。'));
            // 菜筐（中部）+ 秤
            for (var v = 0; v < 3; v++) {
              var vx = -0.8 + v * 0.8, vz = 0.8;
              api.box(0.62, 0.34, 0.5, vx, 0.18, vz, pick(rng, [0xb98a52, 0xa87a44, 0xc89a62]));
              for (var q = 0; q < 3; q++) api.box(0.15, 0.15, 0.15, vx - 0.16 + q * 0.16, 0.42, vz, pick(rng, vegCols));
            }
            api.collide(0, 0.8, 2.6, 0.7);
            api.box(0.4, 0.12, 0.4, 0, 0.55, 0.05, 0x9aa4ac);
            api.box(0.3, 0.2, 0.04, 0, 0.72, 0.05, 0x2a3036);
            for (var l = 0; l < 3; l++) { api.box(2.2, 0.06, 0.34, -3.0 + l * 3.0, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-3.0 + l * 3.0, h - 0.8, 0.5, 0xfff4e0, 0.8, 16); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 4. idx1587 · 商住楼 · 电竞工作室大堂（10F）
      {
        x: -259.6, z: -431.5,
        name: '霓虹电竞工作室',
        wall: 0x3a4148, trim: 0x2a3036, frame: 0x1c2228, door: 0x3a2f3a,
        rooms: ['w01_gaming', 'officeDesk', 'meeting', 'gameRoom'],
        interior: {
          name: '电竞工作室大堂',
          build: function (spec, api) {
            var rng = rngFor(api, 4);
            var w = 9, d = 7.2, h = 3.6;
            api.room(w, d, h, { floor: 0x3a4048, wall: 0x454d55, ceil: 0x262c32 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 展示机柜（左墙，两列三层）
            var ledCols = [0x4fd0ff, 0xff5ad0, 0x6aff9a, 0xffd04a];
            for (var r = 0; r < 2; r++) {
              var rx = -w / 2 + 1.4 + r * 2.1, rz = -d / 2 + 1.4;
              for (var lv = 0; lv < 3; lv++) api.box(1.8, 0.08, 0.95, rx, 0.5 + lv * 1.05, rz, 0x22262c);
              api.box(0.08, 3.1, 0.08, rx - 0.86, 1.55, rz - 0.42, 0x161a1e);
              api.box(0.08, 3.1, 0.08, rx + 0.86, 1.55, rz - 0.42, 0x161a1e);
              for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 3; k++) {
                var gx = rx - 0.56 + k * 0.56, gy = 0.54 + lv2 * 1.05;
                api.box(0.32, 0.86, 0.34, gx, gy + 0.43, rz, 0x1a1e24);
                api.box(0.26, 0.06, 0.02, gx, gy + 0.62, rz + 0.18, pick(rng, ledCols));
              }
              api.collide(rx, rz, 1.9, 1.0);
            }
            api.text('战 队 展 示 柜', 1.7, 0.3, -w / 2 + 2.4, 3.05, -d / 2 + 0.1, 0, { fg: '#8fe0ff', bg: '#1c2228' });
            api.spot('rack', -w / 2 + 2.4, -d / 2 + 2.4, 2.2, '看展示柜', api.talk('机柜里是各赛季征战的主机，灯带颜色随战队应援色轮换。'));
            // 后墙霓虹海报
            api.box(3.4, 1.7, 0.1, 1.6, 1.9, -d / 2 + 0.08, 0x1c2228);
            api.text('霓虹 · 不 眠', 2.6, 0.46, 1.6, 2.05, -d / 2 + 0.16, 0, { fg: '#ff5ad0', bg: null });
            api.box(3.0, 0.06, 0.04, 1.6, 1.35, -d / 2 + 0.16, 0x4fd0ff, { basic: true });
            // 吧台茶水台（右中）
            var bx = w / 2 - 1.4, bz = 0.6;
            api.box(2.0, 1.05, 0.7, bx, 0.53, bz, 0x5a4a38);
            api.box(2.1, 0.08, 0.78, bx, 1.08, bz, 0x8a7256);
            api.collide(bx, bz, 2.1, 0.85);
            for (var b = 0; b < 4; b++) api.cyl(0.07, 0.07, 0.3, bx - 0.6 + b * 0.4, 1.28, bz, pick(rng, [0x6fc0d8, 0xd88888, 0x88c898, 0xc8b888]), 10);
            api.box(0.5, 0.42, 0.4, bx + 0.6, 1.3, bz - 0.1, 0x2a3036);
            api.spot('bar', bx, bz + 1.2, 1.9, '茶水台', api.talk('吧台上有能量饮料和速溶咖啡，集训夜场全靠它续命。'));
            // 中部电竞椅两把 + 小桌
            for (var ch = 0; ch < 2; ch++) {
              var cx = -1.4 + ch * 1.6, cz = 0.9;
              api.box(0.5, 0.08, 0.5, cx, 0.5, cz, 0x2e343c);
              api.box(0.5, 0.6, 0.08, cx, 0.82, cz - 0.22, 0x3a444c);
              api.box(0.06, 0.44, 0.06, cx - 0.2, 0.24, cz + 0.18, 0x161a1e);
              api.box(0.06, 0.44, 0.06, cx + 0.2, 0.24, cz + 0.18, 0x161a1e);
              api.collide(cx, cz, 0.6, 0.6);
            }
            api.box(1.2, 0.06, 0.6, -0.6, 0.68, 0.1, 0x2e343c);
            api.box(0.5, 0.3, 0.04, -0.9, 0.95, 0.1, 0x161a1e);
            // 导视牌
            api.box(0.1, 1.7, 0.7, w / 2 - 0.5, 0.9, -d / 2 + 1.6, 0x1c2228);
            api.text('楼层导视', 0.62, 0.2, w / 2 - 0.57, 1.6, -d / 2 + 1.6, Math.PI / 2, { fg: '#8fe0ff', bg: null });
            for (var f = 0; f < 4; f++) api.box(0.02, 0.06, 0.42, w / 2 - 0.57, 1.35 - f * 0.18, -d / 2 + 1.6, pick(rng, [0xff5ad0, 0xf4f4f4, 0xf4f4f4]));
            for (var l = 0; l < 3; l++) { api.box(2.2, 0.06, 0.34, -3.0 + l * 3.0, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-3.0 + l * 3.0, h - 0.8, 0.5, 0xd8e8ff, 0.7, 15); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 5. idx1585 · 商住楼 · 安心口腔诊所门厅（7F）
      {
        x: -306.3, z: -412.6,
        name: '安心口腔诊所',
        wall: 0xe9f1f2, trim: 0x8aa4ac, frame: 0x3f5a62, door: 0x4a6a72,
        rooms: ['w01_clinic', 'clinicRoom', 'wardRoom', 'officeDesk'],
        interior: {
          name: '诊所门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 5);
            var w = 9, d = 7.2, h = 3.6;
            api.room(w, d, h, { floor: 0xc4d2d4, wall: 0xeef4f4, ceil: 0xf8fbfb });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 导诊台（左后）+ 背景墙
            api.box(2.8, 0.98, 0.78, -1.8, 0.5, -d / 2 + 1.4, 0xdfe8ea);
            api.box(2.9, 0.08, 0.86, -1.8, 1.02, -d / 2 + 1.4, 0x8fb4bc);
            api.collide(-1.8, -d / 2 + 1.4, 2.9, 0.9);
            api.box(0.56, 0.4, 0.06, -2.5, 1.28, -d / 2 + 1.4, 0x2a3036);
            api.box(0.48, 0.3, 0.02, -2.5, 1.28, -d / 2 + 1.36, 0x6fc0d8);
            api.text('安 心 口 腔 诊 所', 2.6, 0.42, -1.8, 2.5, -d / 2 + 0.08, 0, { fg: '#2f6a8a', bg: '#eef6f8' });
            api.spot('desk', -1.8, -d / 2 + 2.3, 2.1, '导诊台', api.talk('导诊护士提醒：洗牙请预约二楼，拔牙术后 24 小时内勿漱口。'));
            // 牙模展柜（后墙右）
            var dx = 2.4, dz = -d / 2 + 1.3;
            api.box(1.4, 1.9, 0.55, dx, 0.95, dz, 0xe8eef0);
            for (var m = 0; m < 4; m++) {
              var my = 0.45 + Math.floor(m / 2) * 0.8, mx = dx - 0.32 + (m % 2) * 0.64;
              api.cyl(0.11, 0.13, 0.18, mx, my, dz, 0xf4f0e8, 10);
              api.box(0.16, 0.1, 0.12, mx, my + 0.14, dz, 0xe8e0d0);
            }
            api.collide(dx, dz, 1.5, 0.8);
            api.text('牙 模 展 柜', 1.3, 0.26, dx, 2.55, -d / 2 + 0.1, 0, { fg: '#3f5a62', bg: '#eef4f4' });
            api.spot('model', dx, dz + 1.2, 1.9, '牙模展柜', api.talk('展柜里是正畸前后的牙模对照，牙齿排列一目了然。'));
            // 候诊椅两排（右中）
            for (var row = 0; row < 2; row++) for (var c = 0; c < 3; c++) {
              var cx2 = w / 2 - 1.2 - c * 0.66, cz2 = -1.2 + row * 1.5;
              api.box(0.58, 0.07, 0.52, cx2, 0.46, cz2, 0x5a9ab0);
              api.box(0.58, 0.5, 0.07, cx2, 0.74, cz2 - 0.26, 0x4a8aa0);
              api.box(0.06, 0.44, 0.06, cx2 - 0.26, 0.23, cz2 + 0.22, 0x6a747c);
              api.box(0.06, 0.44, 0.06, cx2 + 0.26, 0.23, cz2 + 0.22, 0x6a747c);
            }
            api.collide(w / 2 - 2.2, -0.45, 2.6, 2.1);
            // 科室指示牌立柱（左前）
            api.box(0.1, 1.9, 0.7, -w / 2 + 0.5, 1.0, 1.6, 0x2f5a6a);
            api.text('科室指引', 0.62, 0.2, -w / 2 + 0.57, 1.72, 1.6, Math.PI / 2, { fg: '#ffffff', bg: null });
            for (var f2 = 0; f2 < 5; f2++) api.box(0.02, 0.06, 0.46, -w / 2 + 0.57, 1.45 - f2 * 0.18, 1.6, pick(rng, [0x8fd0ff, 0xf4f4f4, 0xf4f4f4]));
            api.spot('sign', -w / 2 + 1.2, 1.6, 1.9, '科室指引', api.talk('1F 咨询·拍片 · 2F 洁牙·正畸 · 3F 修复·种植'));
            // 饮水机 + 绿植
            api.box(0.5, 1.15, 0.46, w / 2 - 0.5, 0.58, d / 2 - 0.7, 0xe8eaec);
            api.cyl(0.2, 0.2, 0.46, w / 2 - 0.5, 1.38, d / 2 - 0.7, 0x8fd0e8, 12);
            api.collide(w / 2 - 0.5, d / 2 - 0.7, 0.6, 0.6);
            api.cyl(0.3, 0.24, 0.5, -w / 2 + 0.6, 0.27, d / 2 - 0.7, 0xbfc6ca, 14);
            api.sph(0.48, -w / 2 + 0.6, 1.3, d / 2 - 0.7, 0x5a9a50, { sy: 1.2 });
            api.collide(-w / 2 + 0.6, d / 2 - 0.7, 0.7, 0.7);
            for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.4, -3.6 + l * 3.6, h - 0.05, 0, 0xfffaf0, { basic: true }); api.light(-3.6 + l * 3.6, h - 0.8, 0.5, 0xfff6e8, 0.8, 18); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 6. idx1579 · 商住楼 · 快递驿站二站门厅（6F）
      {
        x: -261.7, z: -450.7,
        name: '西寓快递二站',
        wall: 0xeae6da, trim: 0xc4bca8, frame: 0x5c6b74, door: 0x6a5236,
        rooms: ['storage', 'kitchen', 'livingSofa', 'dining'],
        interior: {
          name: '快递二站门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 6);
            var w = 9, d = 7.2, h = 3.6;
            api.room(w, d, h, { floor: 0xc6c2b4, wall: 0xefe9da, ceil: 0xf8f6f0 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 取件货架（后墙，三列两层）
            for (var c = 0; c < 3; c++) {
              var cx = -2.6 + c * 2.6, cz = -d / 2 + 1.3;
              for (var lv = 0; lv < 2; lv++) api.box(2.2, 0.08, 0.9, cx, 0.55 + lv * 1.05, cz, 0x5a6a74);
              api.box(0.08, 2.1, 0.08, cx - 1.05, 1.05, cz - 0.4, 0x44525c);
              api.box(0.08, 2.1, 0.08, cx + 1.05, 1.05, cz - 0.4, 0x44525c);
              for (var lv2 = 0; lv2 < 2; lv2++) for (var k = 0; k < 4; k++) {
                if (rng() < 0.15) continue;
                var s = 0.46 + rng() * 0.12;
                api.box(s, s * 0.72, 0.68, cx - 0.82 + k * 0.55, 0.6 + lv2 * 1.05 + s * 0.36, cz,
                  pick(rng, [0xc2a172, 0xb99462, 0xd0b284, 0xa98a5c, 0xc8b898]));
              }
              api.collide(cx, cz, 2.3, 1.0);
            }
            api.text('取 件 货 架', 1.8, 0.3, 0, 2.85, -d / 2 + 0.1, 0, { fg: '#3a444c', bg: '#e8e2d0' });
            api.spot('rack', 0, -d / 2 + 2.3, 2.2, '看取件货架', api.talk('货架按取件码尾号分区，大件包裹放在最下层。'));
            // 分拣打包台（左中长台）
            var px = -2.2, pz = 0.9;
            api.box(2.4, 0.09, 0.9, px, 0.9, pz, 0x8a7256);
            api.box(0.1, 0.88, 0.82, px - 1.1, 0.44, pz, 0x5a5a58);
            api.box(0.1, 0.88, 0.82, px + 1.1, 0.44, pz, 0x5a5a58);
            api.box(0.6, 0.36, 0.45, px - 0.5, 1.12, pz, 0xc8b898);
            api.cyl(0.14, 0.14, 0.22, px + 0.6, 1.05, pz, 0xd8b46a, 10);
            api.collide(px, pz, 2.5, 1.0);
            api.spot('pack', px, pz + 1.3, 1.9, '打包台', api.talk('打包台上有气泡膜、胶带和面单打印机，退件先扫码登记。'));
            // 智能充电柜（右墙格子柜）
            var gx = w / 2 - 0.7, gz = -d / 2 + 1.8;
            api.box(1.3, 2.2, 0.5, gx, 1.1, gz, 0x2f6ab0);
            for (var gr = 0; gr < 4; gr++) for (var gc = 0; gc < 3; gc++) {
              api.box(0.34, 0.4, 0.04, gx - 0.4 + gc * 0.4, 0.42 + gr * 0.5, gz + 0.28, 0xd8e0e6);
              api.box(0.12, 0.05, 0.02, gx - 0.4 + gc * 0.4, 0.5 + gr * 0.5, gz + 0.31, 0x6fd0a0, { basic: true });
            }
            api.collide(gx, gz, 1.4, 0.7);
            api.text('充 电 柜', 1.1, 0.24, gx, 2.45, gz + 0.02, 0, { fg: '#ffffff', bg: '#2f6ab0' });
            // 电瓶车（右前）+ 公告栏
            var ex = w / 2 - 1.5, ez = d / 2 - 1.3;
            api.box(1.3, 0.42, 0.42, ex, 0.6, ez, 0x5a5a5a);
            api.box(0.42, 0.62, 0.36, ex + 0.52, 0.95, ez, 0x5a5a5a);
            api.cyl(0.26, 0.26, 0.09, ex - 0.55, 0.28, ez, 0x222222, { seg: 14, rx: Math.PI / 2 });
            api.cyl(0.26, 0.26, 0.09, ex + 0.55, 0.28, ez, 0x222222, { seg: 14, rx: Math.PI / 2 });
            api.collide(ex, ez, 1.5, 0.6);
            api.box(0.07, 0.8, 1.2, w / 2 - 0.05, 1.55, d / 2 - 2.6, 0x6a8a9a);
            api.box(0.03, 0.64, 1.04, w / 2 - 0.1, 1.55, d / 2 - 2.6, 0xf4f0e0);
            api.spot('board', w / 2 - 0.9, d / 2 - 2.6, 1.9, '看公告栏', api.talk('公告栏：寄件截止 19:00，周末不停业；快递请当面验货。'));
            for (var l = 0; l < 3; l++) { api.box(2.2, 0.06, 0.34, -3.0 + l * 3.0, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-3.0 + l * 3.0, h - 0.8, 0.5, 0xfff4e0, 0.8, 16); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 7. idx1588 · 商住楼 · 木棉咖啡甜品店门厅（8F）
      {
        x: -259.1, z: -411.6,
        name: '木棉咖啡',
        wall: 0xefe6d6, trim: 0xc9b18a, frame: 0x6a5a3a, door: 0x7a5a3a,
        rooms: ['w01_coffee', 'kitchen', 'dining', 'livingSofa'],
        interior: {
          name: '咖啡店门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 7);
            var w = 9, d = 7.2, h = 3.6;
            api.room(w, d, h, { floor: 0xc9b18a, wall: 0xf2ecdc, ceil: 0xf8f4ea });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 吧台（后墙长柜）
            var bx = -0.8, bz = -d / 2 + 1.4;
            api.box(4.2, 1.0, 0.8, bx, 0.5, bz, 0x8a6a44);
            api.box(4.3, 0.08, 0.88, bx, 1.04, bz, 0xd8c8a0);
            api.collide(bx, bz, 4.3, 0.95);
            // 咖啡机 + 磨豆机
            api.box(0.7, 0.62, 0.5, bx - 1.4, 1.36, bz, 0x2a3036);
            api.box(0.5, 0.16, 0.34, bx - 1.4, 1.08, bz + 0.1, 0x4a5058);
            api.cyl(0.16, 0.16, 0.5, bx - 0.5, 1.3, bz, 0x6a5a48, 12);
            for (var b = 0; b < 4; b++) api.cyl(0.07, 0.07, 0.28, bx + 0.3 + b * 0.32, 1.22, bz, pick(rng, [0xd8b46a, 0xa87a52, 0x8a6a44]), 10);
            api.text('木 棉 咖 啡', 2.4, 0.46, bx, 2.55, -d / 2 + 0.1, 0, { fg: '#6a4a2a', bg: '#e8dcc0' });
            api.spot('bar', bx, bz + 1.4, 2.1, '吧台', api.talk('吧台手冲豆子是当日现磨，招牌拿铁配木棉焦糖糖浆。'));
            // 甜点冷藏柜（右后）
            var dx = w / 2 - 1.3, dz = -d / 2 + 1.4;
            api.box(1.6, 1.9, 0.7, dx, 0.95, dz, 0xeef2f4);
            for (var t = 0; t < 3; t++) for (var k = 0; k < 2; k++) {
              api.box(0.5, 0.16, 0.34, dx - 0.36 + k * 0.72, 0.5 + t * 0.55, dz, pick(rng, [0xd9a878, 0xc88878, 0xe8c898, 0xb88888]));
            }
            api.collide(dx, dz, 1.7, 0.85);
            api.spot('cake', dx, dz + 1.3, 1.9, '甜点柜', api.talk('甜点柜里是提拉米苏、焦糖布丁和草莓蛋糕，每日限量。'));
            // 小圆桌两把（中部）
            for (var ch = 0; ch < 2; ch++) {
              var cx = -1.4 + ch * 1.7, cz = 0.9;
              api.cyl(0.3, 0.3, 0.06, cx, 0.62, cz, 0x8a6a44, 14);
              api.cyl(0.06, 0.06, 0.56, cx, 0.3, cz, 0x5a4a38, 8);
              api.box(0.4, 0.06, 0.4, cx, 0.46, cz + 0.6, 0x7a5a3a);
              api.box(0.4, 0.4, 0.06, cx, 0.7, cz + 0.78, 0x7a5a3a);
              api.collide(cx, cz, 0.7, 0.8);
            }
            // 菜单黑板（左墙）
            api.box(0.08, 1.5, 1.8, -w / 2 + 0.06, 1.7, 0.6, 0x2e3430);
            api.text('菜单 · 拿铁/美式/蛋糕', 1.6, 0.3, -w / 2 + 0.14, 1.9, 0.6, Math.PI / 2, { fg: '#f0e8d0', bg: null });
            api.spot('menu', -w / 2 + 0.9, 0.6, 1.9, '菜单板', api.talk('今日特调：桂花燕麦拿铁；烘焙类十点后半价。'));
            // 绿植 + 顶灯
            api.cyl(0.28, 0.22, 0.45, w / 2 - 0.6, 0.24, d / 2 - 0.8, 0x8a6a52, 14);
            api.sph(0.42, w / 2 - 0.6, 1.25, d / 2 - 0.8, 0x5a9a50, { sy: 1.25 });
            api.collide(w / 2 - 0.6, d / 2 - 0.8, 0.6, 0.6);
            for (var l = 0; l < 3; l++) { api.box(2.2, 0.06, 0.34, -3.0 + l * 3.0, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-3.0 + l * 3.0, h - 0.8, 0.5, 0xfff0d8, 0.8, 16); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 8. idx1567 · 商住楼 · 净衣坊干洗店门厅（8F）
      {
        x: -288.8, z: -474,
        name: '净衣坊干洗店',
        wall: 0xe8ecec, trim: 0xaebcbe, frame: 0x4a5a5e, door: 0x5a6a6e,
        rooms: ['laundry', 'storage', 'kitchen', 'homeOffice'],
        interior: {
          name: '干洗店门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 8);
            var w = 9, d = 7.2, h = 3.6;
            api.room(w, d, h, { floor: 0xbecacc, wall: 0xf0f4f4, ceil: 0xf8fbfb });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 洗衣柜列（后墙，三台滚筒）
            for (var m = 0; m < 3; m++) {
              var mx = -2.6 + m * 2.6, mz = -d / 2 + 1.3;
              api.box(1.9, 1.7, 0.9, mx, 0.85, mz, 0xdfe6ea);
              api.cyl(0.42, 0.42, 0.06, mx, 0.85, mz + 0.48, 0x2a3036, { seg: 18, rx: Math.PI / 2 });
              api.cyl(0.3, 0.3, 0.06, mx, 0.85, mz + 0.52, 0x8fb4bc, { seg: 18, rx: Math.PI / 2 });
              api.box(0.5, 0.18, 0.04, mx, 1.5, mz + 0.48, 0x1e282e);
              api.collide(mx, mz, 2.0, 1.0);
            }
            api.text('干 洗 烘 干 柜', 1.8, 0.3, 0, 2.85, -d / 2 + 0.1, 0, { fg: '#3f5a62', bg: '#eef4f4' });
            api.spot('machine', 0, -d / 2 + 2.3, 2.2, '看洗衣柜', api.talk('滚筒柜区分干洗与水洗，羽绒服、西装单独挂烘。'));
            // 折叠烫台（左中）
            var px = -2.4, pz = 0.8;
            api.box(2.2, 0.09, 0.95, px, 0.9, pz, 0x9aa4ac);
            api.box(0.1, 0.88, 0.88, px - 1.0, 0.44, pz, 0x6a747c);
            api.box(0.1, 0.88, 0.88, px + 1.0, 0.44, pz, 0x6a747c);
            api.box(0.5, 0.28, 0.35, px - 0.4, 1.1, pz, 0xe8e0d0);
            api.cyl(0.12, 0.12, 0.5, px + 0.6, 1.15, pz, 0xc8c2b4, 10);
            api.collide(px, pz, 2.3, 1.0);
            api.spot('iron', px, pz + 1.3, 1.9, '烫台', api.talk('烫台上摆着蒸汽熨斗和叠好的衬衫，取衣前会再熨一遍。'));
            // 悬挂衣架杆（右墙）
            var rx = w / 2 - 0.7, rz = -d / 2 + 1.8;
            api.box(0.08, 0.08, 2.6, rx, 2.0, rz, 0x6a747c);
            for (var hg = 0; hg < 5; hg++) {
              var hz = rz - 1.0 + hg * 0.5;
              api.box(0.05, 0.28, 0.05, rx, 1.82, hz, 0x8a7256);
              api.box(0.4, 0.5, 0.1, rx, 1.5, hz, pick(rng, [0x3a4a5a, 0x5a5a5a, 0x6a4a3a, 0x4a5a4a]));
            }
            api.collide(rx, rz, 0.6, 2.8);
            // 接待收银台（右前）
            var cx = w / 2 - 1.5, cz = d / 2 - 1.6;
            api.box(2.2, 0.95, 0.8, cx, 0.48, cz, 0x8a9a9e);
            api.box(2.3, 0.08, 0.88, cx, 0.98, cz, 0xc8d2d4);
            api.collide(cx, cz, 2.3, 0.9);
            api.box(0.56, 0.4, 0.06, cx - 0.6, 1.25, cz, 0x2a3036);
            api.box(0.48, 0.3, 0.02, cx - 0.6, 1.25, cz - 0.04, 0x6fc09a);
            api.text('取 衣 处', 1.3, 0.26, cx, 1.6, cz, 0, { fg: '#2f5a62', bg: '#eef4f4' });
            api.spot('desk', cx, cz + 1.1, 1.9, '收银取衣', api.talk('取衣凭小票编号，洗好的衣物会套防尘袋挂在右侧衣架。'));
            for (var l = 0; l < 3; l++) { api.box(2.2, 0.06, 0.34, -3.0 + l * 3.0, h - 0.05, 0, 0xfffaf0, { basic: true }); api.light(-3.0 + l * 3.0, h - 0.8, 0.5, 0xfff6e8, 0.8, 16); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 9. idx1518 · 写字楼 · 云杉产品工作室大堂（10F）
      {
        x: -329.4, z: -432.9,
        name: '云杉产品工作室',
        wall: 0xd8dee2, trim: 0x9aa8b0, frame: 0x3a444c, door: 0x4a565e,
        rooms: ['officeDesk', 'meeting', 'officeBoss', 'restLounge', 'pantry'],
        interior: {
          name: '产品公司大堂',
          build: function (spec, api) {
            var rng = rngFor(api, 9);
            var w = 13, d = 9, h = 4.4;
            api.room(w, d, h, { floor: 0x8f9aa2, wall: 0xdde2e4, ceil: 0xf2f4f6 });
            for (var gx = -w / 2 + 1.4; gx < w / 2; gx += 1.4) api.box(0.03, 0.012, d - 0.1, gx, 0.026, 0, RB.shade(0x8f9aa2, 0.8));
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 前台（左后）+ 大屏背景墙
            api.box(3.2, 1.05, 0.8, -w / 2 + 2.9, 0.53, -d / 2 + 1.5, 0x5a646c);
            api.box(3.3, 0.08, 0.9, -w / 2 + 2.9, 1.08, -d / 2 + 1.5, 0xe8e4dc);
            api.collide(-w / 2 + 2.9, -d / 2 + 1.5, 3.3, 0.95);
            api.box(3.6, 2.7, 0.12, -w / 2 + 2.9, 2.1, -d / 2 + 0.1, 0x2f5a6a);
            api.text('云 杉 产 品 工 作 室', 3.1, 0.5, -w / 2 + 2.9, 2.5, -d / 2 + 0.18, 0, { fg: '#e8f4f0', bg: null });
            api.box(0.56, 0.4, 0.06, -w / 2 + 2.1, 1.28, -d / 2 + 1.5, 0x2a3036);
            api.box(0.48, 0.3, 0.02, -w / 2 + 2.1, 1.28, -d / 2 + 1.46, 0x6fc09a);
            api.spot('desk', -w / 2 + 2.9, -d / 2 + 2.3, 2.2, '前台', api.talk('前台行政提醒：访客先扫码登记，会议室预约在二楼白板墙。'));
            // 工位样板两排（中部）
            for (var r = 0; r < 2; r++) {
              var ox = -0.6 + r * 3.2, oz = -d / 2 + 3.2;
              for (var k = 0; k < 2; k++) {
                var wx = ox + k * 1.3, wz = oz;
                api.box(1.2, 0.07, 0.7, wx, 0.74, wz, 0x7a8a94);
                api.box(0.5, 0.34, 0.04, wx, 1.0, wz - 0.2, 0x1e282e);
                api.box(0.4, 0.06, 0.28, wx, 0.82, wz + 0.1, 0x3a444c);
                api.box(0.46, 0.06, 0.46, wx, 0.46, wz + 0.7, 0x5a6a74);
                api.box(0.46, 0.42, 0.06, wx, 0.7, wz + 0.5, 0x4a5a64);
              }
              api.collide(ox + 0.65, oz, 2.7, 1.6);
            }
            api.spot('desk2', 1.0, -d / 2 + 3.2, 2.2, '开放工位', api.talk('开放工位摆着双屏工位，键盘鼠标齐全，靠墙是白板讨论区。'));
            // 白板墙（后墙中部）
            api.box(3.0, 1.6, 0.1, 2.2, 2.0, -d / 2 + 0.08, 0xf4f4f0);
            api.box(2.8, 1.4, 0.03, 2.2, 2.0, -d / 2 + 0.14, 0xffffff);
            api.box(0.5, 0.08, 0.02, 1.4, 2.3, -d / 2 + 0.16, 0x3a6a9a);
            api.box(0.7, 0.06, 0.02, 2.3, 1.8, -d / 2 + 0.16, 0xd94a3a);
            api.spot('board', 2.2, -d / 2 + 1.3, 2.1, '白板墙', api.talk('白板上画着产品路线图和迭代排期，旁边贴着用户反馈便签。'));
            // 休闲沙发区（右侧）+ 茶几绿植
            var sx = w / 2 - 2.4, sz = -d / 2 + 2.4;
            api.box(2.2, 0.42, 0.85, sx, 0.23, sz, 0x7a8a9a);
            api.box(2.2, 0.62, 0.18, sx, 0.66, sz - 0.36, 0x6a7a8a);
            api.box(0.2, 0.54, 0.85, sx - 1.05, 0.48, sz, 0x6f7f8f);
            api.box(0.2, 0.54, 0.85, sx + 1.05, 0.48, sz, 0x6f7f8f);
            api.collide(sx, sz, 2.3, 0.9);
            api.box(1.1, 0.08, 0.6, sx, 0.42, sz + 1.15, 0xb08a5e);
            api.box(0.9, 0.38, 0.4, sx, 0.19, sz + 1.15, 0x8a6a44);
            api.sph(0.24, sx + 0.45, 0.98, sz + 1.05, 0x5a9a50, { sy: 1.2 });
            api.spot('sofa', sx, sz + 1.5, 2.0, '休闲沙发', api.talk('沙发区适合午休和临时脑暴，茶几上放着产品体验手册。'));
            // 导视牌（左墙靠前）
            api.box(0.1, 1.9, 0.8, -w / 2 + 0.5, 1.0, 1.6, 0x2f3a42);
            api.text('楼层导视', 0.72, 0.2, -w / 2 + 0.57, 1.72, 1.6, Math.PI / 2, { fg: '#f0f0ea', bg: null });
            for (var f = 0; f < 5; f++) api.box(0.02, 0.06, 0.5, -w / 2 + 0.57, 1.45 - f * 0.18, 1.6, pick(rng, [0x8fd0ff, 0xf4f4f4, 0xf4f4f4]));
            api.spot('sign', -w / 2 + 1.2, 1.6, 1.9, '导视牌', api.talk('1F 接待·开放工位 · 2F 会议室·设计部 · 3F 产品·运营'));
            for (var l = 0; l < 4; l++) { api.box(2.4, 0.06, 0.36, -4.2 + l * 2.8, h - 0.05, 0, 0xfff8ea, { basic: true }); api.light(-4.2 + l * 2.8, h - 0.8, 0.5, 0xfff4e2, 0.55, 14); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 10. idx1586 · 写字楼 · 经纬建筑设计事务所大堂（10F）
      {
        x: -306.3, z: -394.6,
        name: '经纬建筑设计事务所',
        wall: 0xd6d2c8, trim: 0x8a7a5e, frame: 0x3f3a32, door: 0x5a4a38,
        rooms: ['officeDesk', 'meeting', 'officeBoss', 'libraryRoom', 'workshop'],
        interior: {
          name: '建筑设计所大堂',
          build: function (spec, api) {
            var rng = rngFor(api, 10);
            var w = 13, d = 9, h = 4.4;
            api.room(w, d, h, { floor: 0x9a8a72, wall: 0xdcd6c8, ceil: 0xf2eee4 });
            for (var gx = -w / 2 + 1.4; gx < w / 2; gx += 1.4) api.box(0.03, 0.012, d - 0.1, gx, 0.026, 0, RB.shade(0x9a8a72, 0.8));
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 前台（左后）+ 材料样板背景墙
            api.box(3.2, 1.05, 0.8, -w / 2 + 2.9, 0.53, -d / 2 + 1.5, 0x6a5a44);
            api.box(3.3, 0.08, 0.9, -w / 2 + 2.9, 1.08, -d / 2 + 1.5, 0xd8c8a0);
            api.collide(-w / 2 + 2.9, -d / 2 + 1.5, 3.3, 0.95);
            api.box(3.6, 2.7, 0.12, -w / 2 + 2.9, 2.1, -d / 2 + 0.1, 0x4a3e2e);
            api.text('经 纬 建 筑 设 计 事 务 所', 3.2, 0.5, -w / 2 + 2.9, 2.5, -d / 2 + 0.18, 0, { fg: '#e8d8a0', bg: null });
            api.spot('desk', -w / 2 + 2.9, -d / 2 + 2.3, 2.2, '前台', api.talk('前台助理提醒：方案评审在二楼模型室，图纸请先归档编号。'));
            // 沙盘模型展台（后墙中部）
            var mx = 0.4, mz = -d / 2 + 2.0;
            api.box(3.4, 0.16, 2.0, mx, 0.62, mz, 0x8a7256);
            api.box(3.5, 0.06, 2.1, mx, 0.72, mz, 0xc8b898);
            for (var b = 0; b < 9; b++) {
              var bx2 = mx - 1.3 + (b % 3) * 1.0, bz2 = mz - 0.6 + Math.floor(b / 3) * 0.6;
              var bh = 0.3 + rng() * 0.6;
              api.box(0.5, bh, 0.45, bx2, 0.75 + bh / 2, bz2, pick(rng, [0xb8a888, 0xa89878, 0xc8b898, 0x9a8a6a]));
            }
            api.collide(mx, mz, 3.6, 2.2);
            api.text('方 岛 规 划 沙 盘', 2.2, 0.3, mx, 1.5, mz, 0, { fg: '#4a3a22', bg: '#e8dcc0' });
            api.spot('model', mx, mz + 1.6, 2.2, '规划沙盘', api.talk('沙盘上是片区更新方案，高低错落的体块对应不同功能组团。'));
            // 图纸架（左中）
            var rx = -w / 2 + 1.3, rz = -d / 2 + 3.6;
            api.box(1.4, 1.8, 0.4, rx, 0.9, rz, 0x5a4a38);
            for (var sh = 0; sh < 3; sh++) api.box(1.2, 0.06, 0.34, rx, 0.45 + sh * 0.5, rz, 0x8a7256);
            for (var dr = 0; dr < 6; dr++) api.box(0.12, 0.4, 0.28, rx - 0.45 + dr * 0.18, 0.62 + Math.floor(dr / 3) * 0.5, rz,
              pick(rng, [0xe8e0d0, 0xd8c8a8, 0xc8b898]));
            api.collide(rx, rz, 1.5, 0.6);
            api.spot('draw', rx, rz + 1.0, 1.9, '图纸架', api.talk('图纸架按项目归档，卷轴上标注着总图、立面和剖面。'));
            // 评审长桌（右侧）+ 椅
            var tx = w / 2 - 2.2, tz = -d / 2 + 3.4;
            api.box(2.6, 0.09, 1.1, tx, 0.78, tz, 0x7a6248);
            api.box(0.12, 0.74, 1.0, tx - 1.2, 0.37, tz, 0x5a4a38);
            api.box(0.12, 0.74, 1.0, tx + 1.2, 0.37, tz, 0x5a4a38);
            for (var ch = 0; ch < 3; ch++) {
              var cx2 = tx - 0.85 + ch * 0.85, cz2 = tz + 0.9;
              api.box(0.5, 0.06, 0.45, cx2, 0.46, cz2, 0x5a4a38);
              api.box(0.5, 0.42, 0.06, cx2, 0.7, cz2 + 0.18, 0x4a3e2c);
            }
            api.box(0.5, 0.05, 0.36, tx, 0.86, tz, 0xe8e0d0);
            api.collide(tx, tz, 2.8, 2.2);
            api.spot('table', tx, tz + 1.4, 2.1, '评审长桌', api.talk('长桌上摊着方案草图和马克笔，评审会围坐讨论体块与流线。'));
            // 导视牌（右墙靠前）
            api.box(0.1, 1.9, 0.8, w / 2 - 0.5, 1.0, 1.6, 0x2f3a42);
            api.text('楼层导视', 0.72, 0.2, w / 2 - 0.57, 1.72, 1.6, -Math.PI / 2, { fg: '#f0f0ea', bg: null });
            for (var f = 0; f < 5; f++) api.box(0.02, 0.06, 0.5, w / 2 - 0.57, 1.45 - f * 0.18, 1.6, pick(rng, [0xe8c878, 0xf4f4f4, 0xf4f4f4]));
            api.spot('sign', w / 2 - 1.2, 1.6, 1.9, '导视牌', api.talk('1F 接待·沙盘 · 2F 模型室·评审 · 3F 方案·效果图'));
            api.cyl(0.3, 0.24, 0.5, w / 2 - 0.6, 0.27, d / 2 - 0.7, 0x707a80, 14);
            api.sph(0.5, w / 2 - 0.6, 1.35, d / 2 - 0.7, 0x4f8c46, { sy: 1.3 });
            api.collide(w / 2 - 0.6, d / 2 - 0.7, 0.7, 0.7);
            for (var l = 0; l < 4; l++) { api.box(2.4, 0.06, 0.36, -4.2 + l * 2.8, h - 0.05, 0, 0xfff8ea, { basic: true }); api.light(-4.2 + l * 2.8, h - 0.8, 0.5, 0xfff4e2, 0.55, 14); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      }
    ]
  });
})();
