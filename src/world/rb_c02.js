/* rb_c02.js —— R22 真实楼宇批次 C02（方岛学院 4 栋教学楼）
 * 契约：docs/realbld_contract.md。每栋楼独立主题、独立内饰，禁止复制粘贴。
 * 对应 C.blds：idx2 博学楼主楼 / idx3 实验楼 / idx4 图书馆翼楼 / idx5 食堂翼楼。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var RB = XF.bld; if (!RB) return;

  function rngFor(api, k) { return XF.util.rng(api.seed * 13 + k); }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

  // ============ 自定义窗内房间原型 ============
  // C02-A：实验楼窗——双排实验台 + 玻璃器皿 + 试管架
  RB.room('c02_labWin', function (W, rng, c) {
    W.cell(0xf2efe4, 0xc9b78e, 0xf7f4ea);
    // 两张实验台（左右进深）
    for (var r = 0; r < 2; r++) {
      var lz = 0.55 + r * 0.7, lx = 0;
      W.box(1.7, 0.07, 0.5, lx, 0.72, lz, 0x8a9a86);
      W.box(0.07, 0.68, 0.44, lx - 0.78, 0.36, lz, 0x6a7478);
      W.box(0.07, 0.68, 0.44, lx + 0.78, 0.36, lz, 0x6a7478);
      // 器皿：烧杯/试管
      for (var g = 0; g < 4; g++) {
        var gx = -0.62 + g * 0.42, gy = 0.86, gz = lz + (r ? 0.05 : -0.05);
        W.cyl(0.09, 0.22, gx, gy, gz, pick(rng, [0xbfe0ea, 0xe8f0d8, 0xecc8c8]), 8);
      }
      W.box(0.3, 0.18, 0.12, 0.62, 0.84, lz, 0x5a6a72);
    }
    // 后墙仪器柜剪影
    W.box(1.8, 1.5, 0.24, 0, 0.95, W.d - 0.16, 0x9aa4a8);
    W.box(1.6, 0.06, 0.2, 0, 1.35, W.d - 0.05, 0x7a848a);
  });

  // ============ 楼栋注册 ============
  RB.register({
    id: 'C02',
    buildings: [
      // 1) idx2 · 博学楼主楼（620,-725，96×26）—— 教学楼门厅
      {
        x: 620, z: -725,
        name: '博学楼 · 方岛学院小学部',
        wall: 0xefe6d0, trim: 0xd4c4a2, frame: 0x5b6a72, door: 0x7a5236,
        rooms: ['classRoom', 'dutyRoom', 'officeDesk', 'musicRoom', 'libraryRoom'],
        interior: {
          name: '博学楼门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 11);
            var w = 12, d = 9, h = 3.8;
            api.room(w, d, h, { floor: 0xc9b78e, wall: 0xefe6d0, ceil: 0xfaf6ea });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 后墙校训 + 公告栏
            api.text('博 学 笃 志 · 善 思 健 行', 5.2, 0.5, 0, 2.7, -d / 2 + 0.08, 0, { fg: '#5a4a2e', bg: '#f2ead2' });
            api.box(3.0, 1.4, 0.08, -3.2, 1.95, -d / 2 + 0.08, 0x3a6a4a);
            for (var p = 0; p < 6; p++) api.box(0.5 + (p % 2) * 0.1, 0.56, 0.03, -4.2 + (p % 3) * 0.95, 2.25 - Math.floor(p / 3) * 0.72, -d / 2 + 0.15,
              pick(rng, [0xf4f0e0, 0xf0d8a8, 0xd0e0f0, 0xf0c8c8, 0xd8f0c8]));
            api.text('光 荣 榜', 1.4, 0.34, 3.2, 2.86, -d / 2 + 0.14, 0, { fg: '#8a6a2a', bg: null });
            for (var s = 0; s < 6; s++) api.box(0.6, 0.46, 0.04, 2.2 + (s % 3) * 1.0, 2.3 - Math.floor(s / 3) * 0.62, -d / 2 + 0.14,
              pick(rng, [0xd9a83a, 0xf4f0e0, 0xe8d27a]));
            api.spot('board', -3.2, -d / 2 + 1.3, 2.3, '看公告栏', api.talk('公告栏：本周三下午少先队活动，值日生负责走廊清扫。'));
            // 左侧值班台 + 电脑
            api.box(2.4, 1.0, 0.7, -w / 2 + 1.7, 0.5, -d / 2 + 1.6, 0x8a6a44);
            api.box(2.5, 0.08, 0.78, -w / 2 + 1.7, 1.04, -d / 2 + 1.6, 0xd8c8a0);
            api.box(0.56, 0.38, 0.05, -w / 2 + 1.1, 1.28, -d / 2 + 1.6, 0x2a3036);
            api.box(0.48, 0.3, 0.02, -w / 2 + 1.1, 1.28, -d / 2 + 1.56, 0x6fc09a);
            api.collide(-w / 2 + 1.7, -d / 2 + 1.6, 2.5, 0.86);
            api.spot('desk', -w / 2 + 1.7, -d / 2 + 2.5, 2.1, '值班台', api.talk('值班老师提醒：课间不要在走廊追跑打闹，上下楼梯靠右行。'));
            // 右侧楼梯（上二楼）
            for (var st = 0; st < 7; st++) api.box(1.4, 0.2, 0.34, w / 2 - 1.0, 0.16 + st * 0.19, -d / 2 + 0.3 + st * 0.32,
              pick(rng, [0xc8b898, 0xc0b090, 0xd0c0a0]));
            api.box(0.07, 1.2, 0.07, w / 2 - 0.32, 0.6, -d / 2 + 0.34, 0x7a5a3a);
            api.collide(w / 2 - 1.0, -d / 2 + 1.5, 1.5, 2.3);
            // R71：楼梯口交互点 —— 上二楼进入真实走廊（五（3）班教室 / 实验楼 / 图书馆翼楼 / 食堂翼楼连通）
            api.spot('r71_stairs', 4.3, -1.3, 1.9, '上二楼 · 教学楼走廊', function () {
              var IW = XF.world.interiors;
              if (IW && IW.list.r71_school_corridor) IW.enter('r71_school_corridor');
              else if (XF.ui && XF.ui.hud) XF.ui.hud.toast('二楼走廊正在整理中，请稍后再来');
            });
            // 中部学生课桌两排（门厅课间休息用）
            for (var r2 = 0; r2 < 2; r2++) for (var c2 = 0; c2 < 3; c2++) {
              var dx = -1.8 + c2 * 1.8, dz = 0.6 + r2 * 1.7;
              api.box(1.2, 0.06, 0.6, dx, 0.72, dz, 0xd8b27a);
              api.box(0.06, 0.7, 0.5, dx - 0.5, 0.36, dz, 0x7b8790); api.box(0.06, 0.7, 0.5, dx + 0.5, 0.36, dz, 0x7b8790);
              api.box(0.5, 0.45, 0.06, dx, 0.62, dz + 0.34, 0x9a7a4a);
            }
            api.collide(0, 1.4, 5.6, 2.6);
            // 盆栽
            api.cyl(0.3, 0.24, 0.24, -w / 2 + 0.6, 0.12, d / 2 - 0.8, 0x8a6a52, { seg: 14 });
            api.sph(0.48, -w / 2 + 0.6, 1.3, d / 2 - 0.8, 0x4f8c46, { sy: 1.3 });
            api.collide(-w / 2 + 0.6, d / 2 - 0.8, 0.7, 0.7);
            // 考据：小方趣生活1 第7/8章 · 学院走廊评比栏/公告海报；小方2 第70/91章 · 楼层指示与宣传画
            // 楼层指示牌（右墙楼梯口旁，贴墙不挡楼梯）
            api.box(0.7, 0.5, 0.06, w / 2 - 0.08, 2.3, -1.2, 0x5b6a72);
            api.text('2F 教室', 0.6, 0.24, w / 2 - 0.12, 2.3, -1.2, -Math.PI / 2, { fg: '#f4f0e0', bg: null });
            // 昆虫科普展海报（左墙中部）
            api.box(0.72, 1.0, 0.04, -w / 2 + 0.06, 1.7, 0.6, 0xd8e8c8);
            for (var ic = 0; ic < 3; ic++) api.box(0.5, 0.1, 0.02, -w / 2 + 0.09, 1.95 - ic * 0.26, 0.6, [0x6f9a4a, 0xe8a83a, 0x4a7ab0][ic]);
            api.text('昆虫科普展', 0.6, 0.18, -w / 2 + 0.1, 1.45, 0.6, Math.PI / 2, { fg: '#3a5a2a', bg: null });
            // 发明大赛「齿轮+闪电」海报（右墙中部）
            api.box(0.72, 1.0, 0.04, w / 2 - 0.06, 1.7, 1.2, 0xe8d8c8);
            api.cyl(0.16, 0.16, 0.04, w / 2 - 0.09, 1.85, 1.2, 0x8a9aa4, { seg: 12 });
            api.box(0.1, 0.3, 0.02, w / 2 - 0.09, 1.85, 1.2, 0xd9a23a);
            api.text('发明大赛', 0.6, 0.18, w / 2 - 0.1, 1.45, 1.2, -Math.PI / 2, { fg: '#5a4a2a', bg: null });
            // 后墙宣传画（公告栏与光荣榜之间）
            api.box(0.9, 0.6, 0.04, 0, 1.8, -d / 2 + 0.06, 0xc8d8e8);
            api.box(0.6, 0.12, 0.02, 0, 1.9, -d / 2 + 0.09, 0x6fb8d8);
            // 吊顶吊扇（中央，低模叶片）
            api.cyl(0.14, 0.14, 0.12, 0, h - 0.14, 0, 0x6a7478, { seg: 12 });
            for (var bl = 0; bl < 3; bl++) { var ba = bl * Math.PI * 2 / 3; api.box(0.5, 0.03, 0.12, Math.cos(ba) * 0.25, h - 0.18, Math.sin(ba) * 0.25, 0x7a848a, { ry: ba }); }
            for (var l = 0; l < 2; l++) { api.box(2.2, 0.06, 0.34, -2.2 + l * 4.4, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.2 + l * 4.4, h - 0.8, 0.5, 0xfff4e0, 0.8, 16); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 2) idx3 · 实验楼（620,-696.4，36×30）—— 实验楼门厅
      {
        x: 620, z: -696,
        name: '方岛学院 · 实验楼',
        wall: 0xe8eef0, trim: 0xc2ccd0, frame: 0x4a555e, door: 0x5c6e5a,
        rooms: ['c02_labWin', 'workshop', 'serverRoom', 'classRoom', 'dutyRoom'],
        interior: {
          name: '实验楼门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 12);
            var w = 11, d = 8, h = 3.8;
            api.room(w, d, h, { floor: 0xbfc8c8, wall: 0xe8eef0, ceil: 0xf6f8f8 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 后墙安全标语 + 仪器柜
            api.text('安 全 第 一 · 规 范 操 作', 4.6, 0.5, 0, 2.7, -d / 2 + 0.08, 0, { fg: '#2f5a6a', bg: '#eaf2f4' });
            for (var fc = 0; fc < 2; fc++) {
              var fx = -2.4 + fc * 2.6;
              api.box(1.9, 2.0, 0.5, fx, 1.0, -d / 2 + 0.55, 0x7a8a92);
              for (var fr = 0; fr < 3; fr++) api.box(1.7, 0.06, 0.44, fx, 0.45 + fr * 0.55, -d / 2 + 0.8, 0x5f6e76);
              // 玻璃器皿剪影
              for (var bk = 0; bk < 4; bk++) api.cyl(0.1, 0.1, 0.1, fx - 0.6 + bk * 0.4, 0.58, -d / 2 + 0.85, pick(rng, [0xbfe0ea, 0xe8f0d8, 0xecc8c8]), { seg: 8 });
            }
            api.collide(-1.1, -d / 2 + 0.9, 4.2, 0.9);
            // 中部实验台两张
            for (var tb = 0; tb < 2; tb++) {
              var tx = -2.4 + tb * 2.6, tz = 0.2;
              api.box(2.1, 0.09, 0.9, tx, 0.9, tz, 0x8a9a86);
              api.box(0.1, 0.88, 0.82, tx - 0.95, 0.44, tz, 0x5a6468);
              api.box(0.1, 0.88, 0.82, tx + 0.95, 0.44, tz, 0x5a6468);
              // 显微镜/烧杯
              api.box(0.3, 0.24, 0.3, tx - 0.6, 1.05, tz, 0x3a444c);
              api.cyl(0.1, 0.09, 0.09, tx + 0.55, 0.93, tz, 0xbfe0ea, { seg: 8 });
              api.collide(tx, tz, 2.2, 1.0);
            }
            // 左墙标本架（瓶罐陈列）
            api.box(0.5, 1.9, 2.4, -w / 2 + 0.35, 0.95, -0.6, 0x9a7b5b);
            for (var lv = 0; lv < 3; lv++) for (var j = 0; j < 3; j++) {
              api.cyl(0.13, 0.13, 0.13, -w / 2 + 0.35, 0.35 + lv * 0.55, -1.3 + j * 0.7,
                pick(rng, [0xc8e0d8, 0xe8d8c8, 0xd8c8e0, 0xc8d8e8]), { seg: 8 });
            }
            api.collide(-w / 2 + 0.35, -0.6, 0.6, 2.5);
            api.spot('cab', -w / 2 + 1.2, -0.6, 1.9, '标本架', api.talk('标本瓶里浸着蝴蝶、贝壳和植物标本，标签上写着采集日期。'));
            // 灭火器 + 急救箱（右前）
            api.cyl(0.16, 0.16, 0.16, w / 2 - 0.7, 0.08, d / 2 - 0.9, 0xc23a32, { seg: 12 });
            api.box(0.5, 0.4, 0.18, w / 2 - 0.7, 1.15, d / 2 - 0.9, 0xe8e8e8);
            api.collide(w / 2 - 0.7, d / 2 - 0.9, 0.6, 0.6);
            // 考据：小方趣生活1 第40/43/44章 · 生物实验室门牌/危害标/实验器材；小方2 第94章 · 实验室陈设
            // 深蓝门牌「生物实验室-3」（后墙右侧）
            api.box(1.5, 0.45, 0.06, 3.6, 2.3, -d / 2 + 0.06, 0x2a4a6a);
            api.text('生物实验室-3', 1.3, 0.22, 3.6, 2.3, -d / 2 + 0.1, 0, { fg: '#ffffff', bg: null });
            // 生物危害标（门牌下方）
            api.box(0.34, 0.34, 0.04, 3.6, 1.78, -d / 2 + 0.06, 0x8a2a2a);
            api.box(0.18, 0.18, 0.02, 3.6, 1.78, -d / 2 + 0.09, 0xe8c83a);
            // 实验台水槽（第二张台中）+ 水龙头
            api.box(0.5, 0.07, 0.34, 0.2, 0.95, 0.2, 0xc8d2d8);
            api.cyl(0.03, 0.03, 0.18, 0.2, 1.08, 0.12, 0x6a7478, { seg: 8 });
            // 载玻片盒（标本架中层）
            api.box(0.3, 0.1, 0.2, -w / 2 + 0.35, 0.95, -0.6, 0xd8e0e8);
            // 试剂瓶（第一张台面上）
            api.cyl(0.07, 0.07, 0.22, -2.8, 1.0, 0.2, 0xe8f0d8, { seg: 8 });
            api.cyl(0.06, 0.06, 0.18, -2.0, 0.98, 0.15, 0xecc8c8, { seg: 8 });
            for (var l2 = 0; l2 < 2; l2++) { api.box(2.2, 0.06, 0.34, -2.2 + l2 * 4.4, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.2 + l2 * 4.4, h - 0.8, 0.5, 0xfff4e0, 0.8, 16); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 3) idx4 · 图书馆翼楼（720,-680，20×46）—— 图书馆门厅
      {
        x: 720, z: -680,
        name: '方岛学院 · 图书馆',
        wall: 0xf0e8d8, trim: 0xd8c8a8, frame: 0x6a5a3e, door: 0x7a5236,
        rooms: ['libraryRoom', 'study', 'teaRoom', 'restLounge', 'officeDesk'],
        interior: {
          name: '图书馆门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 13);
            var w = 10, d = 8, h = 3.6;
            api.room(w, d, h, { floor: 0xc8b898, wall: 0xf0e8d8, ceil: 0xf8f4ea });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 后墙高书架两列 + 检索台
            for (var sc = 0; sc < 2; sc++) {
              var sx = -2.5 + sc * 2.6, sz = -d / 2 + 0.6;
              api.box(2.2, 2.4, 0.4, sx, 1.2, sz, 0x8a6a44);
              for (var lv2 = 0; lv2 < 4; lv2++) api.box(2.0, 0.06, 0.36, sx, 0.45 + lv2 * 0.55, sz, 0x6a4a2c);
              for (var bk = 0; bk < 9; bk++) api.box(0.12, 0.36, 0.26, sx - 0.85 + bk * 0.21, 0.62 + Math.floor(bk / 3) * 0.55, sz + 0.1,
                pick(rng, [0x8a3a3a, 0x3a5a7a, 0x5a6a3a, 0x7a6a3a, 0xd8d2c4]));
              api.collide(sx, sz, 2.3, 0.7);
            }
            api.text('藏 书 楼 · 静 阅 区', 3.4, 0.42, 0, 2.95, -d / 2 + 0.12, 0, { fg: '#5a4a2e', bg: '#f2ead2' });
            // 中部阅览长桌 + 长椅
            api.box(3.4, 0.09, 1.1, 0, 0.78, 0.2, 0xb08a5e);
            api.box(3.2, 0.06, 0.3, 0, 0.46, -0.65, 0x8a6a44);
            api.box(3.2, 0.06, 0.3, 0, 0.46, 1.05, 0x8a6a44);
            for (var c3 = 0; c3 < 3; c3++) {
              api.box(0.5, 0.06, 0.5, -1.1 + c3 * 1.1, 0.44, -0.65, 0x9a7a4a);
              api.box(0.5, 0.06, 0.5, -1.1 + c3 * 1.1, 0.44, 1.05, 0x9a7a4a);
            }
            api.collide(0, 0.2, 3.6, 2.0);
            // 检索终端（左前）
            var rx = -w / 2 + 1.1, rz = d / 2 - 1.6;
            api.box(0.9, 1.05, 0.7, rx, 0.52, rz, 0x6a7a84);
            api.box(0.7, 0.4, 0.05, rx, 1.25, rz + 0.36, 0x2a3036);
            api.box(0.6, 0.3, 0.02, rx, 1.25, rz + 0.33, 0x7fc0d8);
            api.collide(rx, rz, 1.0, 0.8);
            api.spot('search', rx, rz + 0.9, 1.9, '检索终端', api.talk('检索屏按书名、作者和分类号查找图书，新书上架在一层东侧。'));
            // 右墙期刊架
            api.box(0.4, 1.7, 2.2, w / 2 - 0.3, 0.85, -0.4, 0x9a7b5b);
            for (var jl = 0; jl < 3; jl++) for (var jm = 0; jm < 3; jm++) api.box(0.06, 0.3, 0.22, w / 2 - 0.3, 0.5 + jl * 0.5, -1.15 + jm * 0.7,
              pick(rng, [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2]));
            api.collide(w / 2 - 0.3, -0.4, 0.5, 2.3);
            // 考据：小方趣生活1 第8章 · 图书馆书架/阅读长桌/暖木窗台；小方3 第124章 · 静阅区陈设
            // 暖木窗台长凳（左墙后侧，靠墙不挡检索终端）
            api.box(0.5, 0.45, 1.9, -w / 2 + 0.25, 0.22, -1.6, 0xa8845a);
            for (var sb = 0; sb < 3; sb++) api.box(0.14, 0.3, 0.22, -w / 2 + 0.25, 0.62, -2.1 + sb * 0.5, [0x8a3a3a, 0x3a5a7a, 0x5a6a3a][sb]);
            api.cyl(0.28, 0.22, 0.22, w / 2 - 0.8, 0.11, d / 2 - 0.7, 0x8a6a52, { seg: 14 });
            api.sph(0.44, w / 2 - 0.8, 1.2, d / 2 - 0.7, 0x5a9a50, { sy: 1.3 });
            for (var l3 = 0; l3 < 2; l3++) { api.box(2.2, 0.06, 0.34, -2.2 + l3 * 4.4, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.2 + l3 * 4.4, h - 0.8, 0.5, 0xfff4e0, 0.8, 16); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 4) idx5 · 食堂翼楼（540,-700，18×30）—— 食堂门厅
      {
        x: 540, z: -700,
        name: '方岛学院 · 学生食堂',
        wall: 0xece2d2, trim: 0xd2c2a4, frame: 0x5b6a72, door: 0x7a5236,
        rooms: ['dining', 'kitchen', 'pantry', 'restLounge', 'dutyRoom'],
        interior: {
          name: '食堂门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 14);
            var w = 10, d = 8, h = 3.6;
            api.room(w, d, h, { floor: 0xc2b29a, wall: 0xece2d2, ceil: 0xf8f4ea });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 后墙打饭窗口（两扇）
            api.text('就 餐 时 间 11:30–13:00', 3.6, 0.4, 0, 2.85, -d / 2 + 0.08, 0, { fg: '#6a4a2a', bg: '#f2ead2' });
            for (var win = 0; win < 2; win++) {
              var wx = -2.3 + win * 2.6;
              api.box(2.1, 1.5, 0.12, wx, 1.45, -d / 2 + 0.12, 0x8a6a44);
              api.box(1.9, 1.1, 0.06, wx, 1.45, -d / 2 + 0.2, 0x9fc8d8);
              api.box(2.0, 0.12, 0.5, wx, 0.72, -d / 2 + 0.3, 0xd8c8a0);
            }
            api.collide(0, -d / 2 + 0.6, 4.6, 0.8);
            // 中部餐桌两排
            for (var dt = 0; dt < 2; dt++) {
              var dz2 = 0.4 + dt * 1.8;
              api.box(3.6, 0.08, 0.8, 0, 0.76, dz2, 0xb08a5e);
              api.box(3.4, 0.06, 0.26, 0, 0.44, dz2 - 0.5, 0x8a6a44);
              api.box(3.4, 0.06, 0.26, 0, 0.44, dz2 + 0.5, 0x8a6a44);
              // 餐盘/汤碗
              for (var pl = 0; pl < 4; pl++) api.cyl(0.16, 0.16, 0.05, -1.3 + pl * 0.85, 0.79, dz2, 0xe8e4dc, { seg: 10 });
            }
            api.collide(0, 1.2, 4.0, 2.6);
            // 左前取餐盘架 + 调料台
            api.box(0.6, 1.2, 1.4, -w / 2 + 0.6, 0.6, 0.6, 0x8a9a86);
            for (var lv3 = 0; lv3 < 3; lv3++) api.box(0.5, 0.05, 1.2, -w / 2 + 0.6, 0.35 + lv3 * 0.4, 0.6, 0x6a7a72);
            api.collide(-w / 2 + 0.6, 0.6, 0.8, 1.6);
            var tx2 = w / 2 - 1.2, tz2 = -0.2;
            api.box(1.4, 0.85, 0.7, tx2, 0.42, tz2, 0xd8c8a0);
            api.box(1.5, 0.08, 0.78, tx2, 0.88, tz2, 0x8a6a44);
            for (var sp = 0; sp < 3; sp++) api.cyl(0.11, 0.11, 0.11, tx2 - 0.4 + sp * 0.4, 0.97, tz2, pick(rng, [0xc23a32, 0xd9a23a, 0x5a8a5a]), { seg: 10 });
            api.collide(tx2, tz2, 1.5, 0.86);
            api.spot('cond', tx2, tz2 + 1.0, 1.9, '调料台', api.talk('调料台上有醋、辣椒和酱油，汤勺放在消毒柜里。'));
            // 考据：小方趣生活1 第40章 · 学生食堂不锈钢桌椅/菜单灯箱/大屏电视；小方2 第70章 · 就餐区陈设
            // 窗口上方菜单灯箱（两扇）
            for (var mb = 0; mb < 2; mb++) {
              var mbx = -2.3 + mb * 2.6;
              api.box(1.9, 0.55, 0.05, mbx, 2.25, -d / 2 + 0.08, 0x3a2a1e);
              for (var md = 0; md < 3; md++) api.box(0.5, 0.09, 0.02, mbx - 0.6 + md * 0.6, 2.32 - (md % 2) * 0.2, -d / 2 + 0.12, [0xf4e6c0, 0xffd27a, 0xffe9b0][md]);
            }
            // 两侧大屏电视（贴墙，不挡通道）
            api.box(0.06, 0.75, 1.3, -w / 2 + 0.08, 1.9, -1.4, 0x1c2228);
            api.box(0.02, 0.6, 1.1, -w / 2 + 0.11, 1.9, -1.4, 0x6fc09a);
            api.box(0.06, 0.75, 1.3, w / 2 - 0.08, 1.9, 1.2, 0x1c2228);
            api.box(0.02, 0.6, 1.1, w / 2 - 0.11, 1.9, 1.2, 0x6fb8d8);
            // 小讲台（后墙左角）
            api.box(0.8, 1.1, 0.5, -4.0, 0.55, -d / 2 + 0.55, 0x8a6a44);
            api.box(0.86, 0.08, 0.56, -4.0, 1.12, -d / 2 + 0.55, 0xd8c8a0);
            // 后厨双开门（右后）
            api.box(1.6, 2.2, 0.1, w / 2 - 0.2, 1.1, -d / 2 + 0.3, 0x7a5236);
            api.box(0.7, 2.0, 0.06, w / 2 - 0.6, 1.0, -d / 2 + 0.36, 0x6a4428);
            api.box(0.7, 2.0, 0.06, w / 2 + 0.2, 1.0, -d / 2 + 0.36, 0x6a4428);
            for (var l4 = 0; l4 < 2; l4++) { api.box(2.2, 0.06, 0.34, -2.2 + l4 * 4.4, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.2 + l4 * 4.4, h - 0.8, 0.5, 0xfff4e0, 0.8, 16); }
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 5) 数码港（240,-150，office）—— 科技公司门厅：开放工位 + 服务器机架 + 产品展台
      {
        x: 240, z: -150,
        name: '数码港 · 方芯科技园',
        wall: 0xe8eef2, trim: 0xc2ccd4, frame: 0x39444c, door: 0x3a464e,
        rooms: ['officeDesk', 'serverRoom', 'meeting', 'officeBoss'],
        interior: {
          name: '数码港门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 21);
            var w = 12, d = 9, h = 3.8;
            api.room(w, d, h, { floor: 0xb8c2c8, wall: 0xe8eef2, ceil: 0xf6f8fa });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 前台（右后）
            api.box(3.0, 1.0, 0.8, w / 2 - 2.2, 0.5, -d / 2 + 1.5, 0x6a7a84);
            api.box(3.1, 0.08, 0.88, w / 2 - 2.2, 1.04, -d / 2 + 1.5, 0xd8e2e8);
            api.box(0.56, 0.38, 0.05, w / 2 - 2.8, 1.28, -d / 2 + 1.5, 0x1c2228);
            api.collide(w / 2 - 2.2, -d / 2 + 1.5, 3.1, 0.9);
            api.spot('desk', w / 2 - 2.2, -d / 2 + 2.4, 2.1, '前台', api.talk('前台登记：访客请先在终端扫码，工位区在二层东侧。'));
            // 开放工位两排
            for (var r = 0; r < 2; r++) for (var c = 0; c < 3; c++) {
              var dx = -3.6 + c * 2.4, dz = -1.0 + r * 2.2;
              api.box(1.3, 0.07, 0.7, dx, 0.74, dz, 0x8a9aa4);
              api.box(0.5, 0.34, 0.04, dx, 1.05, dz, 0x1c2228);
            }
            api.collide(-1.2, 0.1, 6.0, 4.0);
            // 服务器机架（左墙两列）
            for (var rc = 0; rc < 2; rc++) {
              var rx = -w / 2 + 0.9, rz = -2.4 + rc * 2.4;
              api.box(0.8, 2.2, 1.1, rx, 1.1, rz, 0x3a444c);
              for (var lv = 0; lv < 4; lv++) api.box(0.66, 0.18, 0.05, rx, 0.5 + lv * 0.5, rz + 0.56, 0x6fc09a);
              api.collide(rx, rz, 0.9, 1.2);
            }
            api.spot('rack', -w / 2 + 1.4, -1.2, 1.9, '服务器机架', api.talk('机架上指示灯闪烁，机房恒温 22 度，非请勿入。'));
            // 产品展台（中部）
            api.box(1.6, 0.1, 1.0, 0, 0.72, 0.6, 0xd8e2e8);
            for (var ph = 0; ph < 3; ph++) api.box(0.22, 0.4, 0.04, -0.5 + ph * 0.5, 1.0, 0.6, 0x101418);
            api.collide(0, 0.6, 1.7, 1.1);
            api.light(0, h - 0.8, 0.5, 0xe8f4ff, 0.8, 16);
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 6) 能源中心（1060,-643，industrial）—— 中控室 + 配电柜列 + 储能柜
      {
        x: 1060, z: -643,
        name: '方岛能源中心',
        wall: 0xe6e8e4, trim: 0xc0c8c0, frame: 0x4a5550, door: 0x5c6e5a,
        rooms: ['serverRoom', 'workshop', 'warehouse', 'dutyRoom'],
        interior: {
          name: '能源中心门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 22);
            var w = 11, d = 8, h = 3.6;
            api.room(w, d, h, { floor: 0xb9c2b8, wall: 0xe6e8e4, ceil: 0xf4f6f2 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 中控台（后墙）+ 大屏
            api.box(3.4, 1.0, 0.8, -1.6, 0.5, -d / 2 + 1.4, 0x5a6a62);
            api.text('安 全 供 电 · 稳 定 运 行', 3.6, 0.4, -1.6, 2.7, -d / 2 + 0.08, 0, { fg: '#2f5a44', bg: '#e2ecdf' });
            api.box(3.0, 1.0, 0.1, -1.6, 1.7, -d / 2 + 0.12, 0x16324a);
            api.collide(-1.6, -d / 2 + 1.4, 3.5, 0.9);
            // 配电柜列（左墙）
            for (var pc = 0; pc < 3; pc++) {
              var px = -w / 2 + 0.8, pz = -2.6 + pc * 2.0;
              api.box(0.7, 2.0, 1.2, px, 1.0, pz, 0x7a8478);
              api.box(0.5, 0.16, 0.05, px, 1.5, pz + 0.62, 0xd9a23a);
              api.collide(px, pz, 0.8, 1.3);
            }
            api.spot('cab', -w / 2 + 1.3, -1.6, 1.9, '配电柜', api.talk('配电柜柜门上锁，运行参数由中控室统一监控。'));
            // 储能柜（右侧两柜）
            for (var sc = 0; sc < 2; sc++) {
              api.box(1.4, 1.8, 1.0, w / 2 - 1.3, 0.9, -1.4 + sc * 2.2, 0x4a5a52);
              api.box(1.2, 0.12, 0.05, w / 2 - 1.3, 1.4, -1.4 + sc * 2.2 + 0.52, 0x6fc09a);
              api.collide(w / 2 - 1.3, -1.4 + sc * 2.2, 1.5, 1.1);
            }
            // 值班椅
            api.box(0.6, 0.45, 0.6, -1.6, 0.3, -1.6, 0x3a444c);
            api.light(0, h - 0.8, 0.5, 0xeef4e6, 0.8, 16);
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 7) 轨道食堂 · 碧波湾店（640,975，shop）
      {
        x: 640, z: 975,
        name: '轨道食堂 · 碧波湾店',
        wall: 0xf0e8d8, trim: 0xd8c8a8, frame: 0x5b6a72, door: 0x7a5236,
        rooms: ['dining', 'kitchen', 'pantry', 'restLounge'],
        interior: {
          name: '碧波湾食堂门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 23);
            var w = 10, d = 8, h = 3.4;
            api.room(w, d, h, { floor: 0xc2b29a, wall: 0xf0e8d8, ceil: 0xf8f4ea });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 后墙取餐窗口
            api.text('早 餐 6:30 · 晚 餐 20:00', 3.4, 0.4, 0, 2.8, -d / 2 + 0.08, 0, { fg: '#6a4a2a', bg: '#f2ead2' });
            for (var win = 0; win < 2; win++) {
              var wx = -2.3 + win * 2.6;
              api.box(2.1, 1.4, 0.12, wx, 1.4, -d / 2 + 0.12, 0x8a6a44);
              api.box(1.9, 1.0, 0.06, wx, 1.4, -d / 2 + 0.2, 0x9fc8d8);
            }
            // 餐桌两排
            for (var dt = 0; dt < 2; dt++) {
              var dz = 0.4 + dt * 1.8;
              api.box(3.6, 0.08, 0.8, 0, 0.76, dz, 0xb08a5e);
              for (var pl = 0; pl < 4; pl++) api.cyl(0.16, 0.16, 0.05, -1.3 + pl * 0.85, 0.79, dz, 0xe8e4dc, { seg: 10 });
            }
            api.collide(0, 1.2, 4.0, 2.6);
            api.box(1.4, 0.9, 0.7, w / 2 - 1.2, 0.45, -0.2, 0xd8c8a0);
            api.collide(w / 2 - 1.2, -0.2, 1.5, 0.86);
            api.light(0, h - 0.8, 0.5, 0xfff4e0, 0.8, 16);
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 8) 渔人码头棚（430,1215，shop）—— 售票亭 + 渔具架 + 救生衣 + 候船长椅
      {
        x: 430, z: 1215,
        name: '渔人码头 · 海鲜市场',
        wall: 0xece2d2, trim: 0xd2c2a4, frame: 0x5b6a72, door: 0x7a5236,
        rooms: ['pantry', 'warehouse', 'dutyRoom', 'restLounge'],
        interior: {
          name: '码头棚门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 24);
            var w = 9, d = 8, h = 3.2;
            api.room(w, d, h, { floor: 0xb8a888, wall: 0xece2d2, ceil: 0xf4ecdc });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 售票亭（后墙左）
            api.box(2.2, 1.9, 0.5, -2.6, 0.95, -d / 2 + 0.5, 0x8a6a44);
            api.box(1.6, 0.7, 0.06, -2.6, 1.5, -d / 2 + 0.78, 0x9fc8d8);
            api.spot('ticket', -2.6, -d / 2 + 1.5, 1.9, '售票亭', api.talk('船票按班次发售，末班返程船 18:30 离岸。'));
            // 渔具架（右墙）
            api.box(0.4, 1.8, 2.4, w / 2 - 0.3, 0.9, -0.6, 0x9a7b5b);
            for (var j = 0; j < 3; j++) for (var jm = 0; jm < 2; jm++) api.box(0.06, 0.5, 0.3, w / 2 - 0.3, 0.6 + j * 0.5, -1.3 + jm * 1.2, pick(rng, [0x8a6a44, 0x5a7a8a, 0x6a8a5a]));
            api.collide(w / 2 - 0.3, -0.6, 0.5, 2.5);
            // 救生衣挂架（左前）
            api.box(0.12, 1.6, 1.8, -w / 2 + 0.4, 0.8, 0.8, 0x5a6a72);
            for (var lj = 0; lj < 3; lj++) api.box(0.1, 0.5, 0.4, -w / 2 + 0.45, 0.9, 0.2 + lj * 0.5, 0xd86a3a);
            api.collide(-w / 2 + 0.4, 0.8, 0.5, 1.9);
            // 候船长椅
            api.box(2.4, 0.42, 0.7, 0, 0.21, 1.6, 0x8a6a44);
            api.light(0, h - 0.7, 0.5, 0xfff4e0, 0.7, 14);
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 9) 海鲜排档（382,1150，shop）—— 海鲜池 + 冰台 + 灶台 + 冰柜
      {
        x: 382, z: 1150,
        name: '海鲜排档 · 炭火',
        wall: 0xe8eef0, trim: 0xc2ccd0, frame: 0x4a555e, door: 0x5c6e5a,
        rooms: ['kitchen', 'pantry', 'dining'],
        interior: {
          name: '排档门厅',
          build: function (spec, api) {
            var rng = rngFor(api, 25);
            var w = 9, d = 8, h = 3.2;
            api.room(w, d, h, { floor: 0xbfc8c8, wall: 0xe8eef0, ceil: 0xf6f8f8 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 海鲜池（后墙左，蓝色）
            api.box(2.4, 0.7, 1.4, -2.4, 0.35, -d / 2 + 1.2, 0x2a6a80);
            api.box(2.2, 0.1, 1.2, -2.4, 0.72, -d / 2 + 1.2, 0x3f9fc8);
            api.spot('pool', -2.4, -d / 2 + 2.0, 1.9, '海鲜池', api.talk('池子里是刚到的虾和贝类，氧气泵一直开着。'));
            // 冰台（后墙右）
            api.box(2.4, 0.9, 0.9, 2.4, 0.45, -d / 2 + 0.9, 0x7a8a92);
            api.box(2.2, 0.12, 0.7, 2.4, 0.95, -d / 2 + 0.9, 0xe8f0f2);
            for (var f = 0; f < 4; f++) api.box(0.3, 0.18, 0.24, 1.7 + f * 0.45, 1.08, -d / 2 + 0.9, pick(rng, [0xd8d2c4, 0xc8c8d0, 0xe0d8c8]));
            api.collide(2.4, -d / 2 + 0.9, 2.5, 1.0);
            // 灶台（右侧）
            api.box(1.6, 0.9, 0.8, w / 2 - 0.9, 0.45, -0.4, 0x5b6773);
            api.box(1.4, 0.1, 0.6, w / 2 - 0.9, 0.95, -0.4, 0x2a2a2a);
            api.collide(w / 2 - 0.9, -0.4, 1.7, 0.9);
            // 冰柜（左前）
            api.box(1.2, 1.5, 0.8, -w / 2 + 0.8, 0.75, 1.2, 0xdfe6ea);
            api.collide(-w / 2 + 0.8, 1.2, 1.3, 0.9);
            api.light(0, h - 0.7, 0.5, 0xeef4f8, 0.7, 14);
            return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
          }
        }
      }
    ]
  });
})();
