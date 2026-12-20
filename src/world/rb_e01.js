/* rb_e01.js —— 真实楼宇批次模块（E01 方岛东半片·能源区/东北工业与居住街区）
 * 契约见 docs/realbld_contract.md；本文件由 E01 子代理独占编辑。 */
(function () {
  var XF = (window.XF = window.XF || {});
  if (!XF.bld) return;
  var RB = XF.bld;
  function rng(seed) { return XF.util.rng(seed * 13 + 7); }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length) % arr.length]; }

  /* ============ 自定义窗内房间原型 ============ */

  // 工人家庭楼道：工具柜、安全帽、夜班饭盒
  RB.room('e01_workerHall', function (W, r, c) {
    W.cell(0xe8e2d2, 0xb9b2a2, 0xf4f1e8);
    W.box(0.5, 1.9, 1.1, -W.w / 2 + 0.3, 0.95, -0.4, 0x6a7a84);
    W.box(0.04, 0.3, 0.9, -W.w / 2 + 0.55, 1.3, -0.4, 0x52606a);
    for (var i = 0; i < 3; i++) W.box(0.04, 0.16, 0.2, -W.w / 2 + 0.55, 0.45 + i * 0.4, -0.7, 0xd8b46a);
    W.box(1.6, 0.1, 0.06, 0.2, 1.75, W.d - 0.15, 0x8a6a4a);
    for (var h = 0; h < 3; h++) {
      var hx = -0.4 + h * 0.6;
      W.cyl(0.16, 0.16, hx, 1.62, W.d - 0.3, pick(r, [0xc23a32, 0xd9a23a, 0x2f6ab0]), 12);
      W.box(0.22, 0.05, 0.16, hx, 1.55, W.d - 0.3, 0x3a3a3a);
    }
    for (var b = 0; b < 2; b++) W.cyl(0.14, 0.34, -0.55 + b * 0.4, 0.17, W.d - 0.55, pick(r, [0xb8c2c8, 0xc8b898]), 10);
    W.box(0.4, 0.06, 0.4, 0.8, 0.4, 0.2, 0x8a6238);
    W.box(0.05, 0.4, 0.05, 0.65, 0.2, 0.05, 0x444444); W.box(0.05, 0.4, 0.05, 0.95, 0.2, 0.05, 0x444444);
  });

  // 储能电池车间：电池柜排、巡检台
  RB.room('e01_batteryBay', function (W, r, c) {
    W.cell(0xd3d8d2, 0x8f968e, 0xe6e8e0);
    for (var k = 0; k < 2; k++) {
      var bx = -0.6 + k * 1.2;
      W.box(0.9, 1.8, 0.7, bx, 0.9, -0.3, pick(r, [0x3a6a5a, 0x2f5a50]));
      for (var v = 0; v < 4; v++) W.box(0.7, 0.05, 0.04, bx, 0.4 + v * 0.35, -0.66, 0x24403a);
      W.box(0.12, 0.08, 0.03, bx + 0.28, 1.55, -0.66, pick(r, [0x6fd0a0, 0xffb04a]), 8);
    }
    W.box(0.8, 0.06, 0.5, 0.5, 0.85, 0.7, 0x8a7256);
    W.box(0.05, 0.8, 0.05, 0.2, 0.4, 0.55, 0x5a5a58); W.box(0.05, 0.8, 0.05, 0.8, 0.4, 0.55, 0x5a5a58);
    W.box(0.3, 0.22, 0.04, 0.5, 1.0, 0.62, 0x2a3036);
  });

  // 加氢站门厅：储氢罐、压缩机、调压柜
  RB.room('e01_hydroBay', function (W, r, c) {
    W.cell(0xdcd8cc, 0x9a968a, 0xece8dc);
    for (var t = 0; t < 2; t++) {
      var tx = -0.65 + t * 1.0;
      W.cyl(0.22, 1.9, tx, 0.95, -0.3, pick(r, [0x6a8a4a, 0x5a7a3e]), 14);
      W.cyl(0.24, 0.08, tx, 1.9, -0.3, 0x4a5a3a, 14);
    }
    W.box(0.6, 0.8, 0.6, 0.7, 0.4, 0.5, 0x7a8288);
    W.cyl(0.14, 0.5, 0.7, 0.95, 0.5, 0x5a6268, 12);
    W.box(0.5, 0.06, 0.06, 0.2, 1.3, -0.3, 0x8a8a82);
    W.box(0.4, 1.2, 0.4, -0.9, 0.6, 0.5, 0x8a7a5a);
    W.cyl(0.09, 0.06, -0.9, 1.0, 0.72, 0xd8e0e6, 12);
  });

  // 倒班宿舍楼道：工衣柜、上下铺、水壶
  RB.room('e01_dormHall', function (W, r, c) {
    W.cell(0xe9e4d8, 0xc2bcac, 0xf6f2e8);
    W.box(0.5, 1.8, 1.4, -W.w / 2 + 0.3, 0.9, -0.2, pick(r, [0x7a8a94, 0x8a9a8a]));
    for (var d = 0; d < 2; d++) W.box(0.04, 0.7, 0.55, -W.w / 2 + 0.55, 0.55 + d * 0.8, -0.6 + d * 0.8, 0x62727a);
    W.box(1.1, 0.08, 0.7, 0.5, 0.35, -0.3, 0xb89a6a);
    W.box(1.1, 0.08, 0.7, 0.5, 1.25, -0.3, 0xa88a5c);
    W.box(0.3, 0.12, 0.22, 0.15, 0.42, -0.3, 0xd8e0e6);
    for (var k = 0; k < 2; k++) W.cyl(0.09, 0.3, -0.4 + k * 0.3, 0.15, 0.7, pick(r, [0xc23a32, 0x2f5a8a]), 10);
  });

  // 光伏板库房：竖放板架、托盘
  RB.room('e01_pvStore', function (W, r, c) {
    W.cell(0xd6d6cc, 0x98948a, 0xe8e8de);
    for (var p = 0; p < 3; p++) {
      var px = -0.7 + p * 0.6;
      W.box(0.4, 1.7, 0.06, px, 0.85, -0.3, 0x2a4a7a, p * 0.08);
      W.box(0.46, 0.06, 0.1, px, 0.05, -0.3, 0x5a6268);
    }
    W.box(1.0, 0.12, 0.8, 0.5, 0.06, 0.6, 0xa88a5c);
    W.box(0.5, 0.4, 0.5, 0.3, 0.35, 0.6, 0xc2a172); W.box(0.42, 0.34, 0.42, 0.72, 0.32, 0.6, 0xd0b284);
  });

  // 汽修厂：举升机立柱、轮胎、零件架
  RB.room('e01_garage', function (W, r, c) {
    W.cell(0xd2cdc2, 0x8a867c, 0xe4e0d6);
    for (var q = 0; q < 2; q++) W.box(0.16, 1.9, 0.16, -0.5 + q * 1.1, 0.95, -0.3, 0x4a5258);
    W.box(1.2, 0.06, 0.3, 0.05, 0.55, -0.3, 0x3a4046);
    for (var t = 0; t < 3; t++) W.cyl(0.24, 0.12, 0.7, 0.1 + t * 0.12, 0.6, 0x222222, 14);
    W.box(0.9, 1.5, 0.3, -0.8, 0.75, 0.5, 0x6a7278);
    for (var v = 0; v < 3; v++) W.box(0.7, 0.06, 0.26, -0.8, 0.3 + v * 0.45, 0.5, 0x525a60);
  });

  // 冷链仓：冷柜货架、保温货箱
  RB.room('e01_coldStore', function (W, r, c) {
    W.cell(0xdde4e6, 0x9aa6aa, 0xeef2f4);
    for (var s = 0; s < 2; s++) {
      var sx = -0.55 + s * 1.1;
      W.box(0.7, 1.7, 0.5, sx, 0.85, -0.3, 0x9ab4bc);
      for (var v = 0; v < 3; v++) W.box(0.6, 0.3, 0.4, sx, 0.3 + v * 0.5, -0.3, pick(r, [0xd8e4e8, 0xc8d8dc, 0xe0ecec]));
    }
    W.box(0.5, 0.4, 0.5, 0.6, 0.2, 0.7, 0xb8c8cc); W.cyl(0.1, 0.3, -0.5, 0.15, 0.7, 0x8fb4bc, 10);
  });

  // 快递分拨站：分拣格口、包裹
  RB.room('e01_sortStation', function (W, r, c) {
    W.cell(0xe2ded2, 0xa49e90, 0xf0ece2);
    W.box(1.6, 1.5, 0.1, 0, 0.85, W.d - 0.15, 0x7a8288);
    for (var g = 0; g < 4; g++) for (var row = 0; row < 2; row++) {
      W.box(0.34, 0.5, 0.06, -0.6 + g * 0.4, 0.5 + row * 0.6, W.d - 0.22, pick(r, [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2]));
    }
    W.box(0.5, 0.4, 0.5, -0.5, 0.2, 0.5, 0xc2a172); W.box(0.42, 0.34, 0.42, 0.0, 0.17, 0.5, 0xd0b284);
    W.box(0.4, 0.3, 0.4, 0.5, 0.15, 0.5, 0xb99462);
  });

  // 值班室旁家属楼：值班桌、监控屏、记录柜
  RB.room('e01_dutyHall', function (W, r, c) {
    W.cell(0xe8e4dc, 0xb4aea0, 0xf4f0e8);
    W.box(1.2, 0.07, 0.6, 0.1, 0.8, 0.2, 0x8a6a4a);
    W.box(0.7, 0.45, 0.04, 0.1, 1.2, 0.1, 0x2a3036);
    W.box(0.6, 0.36, 0.02, 0.1, 1.2, 0.13, 0x6fc0d8);
    W.box(0.5, 1.6, 0.7, -W.w / 2 + 0.3, 0.8, -0.3, 0x7a8288);
    for (var v = 0; v < 3; v++) W.box(0.04, 0.3, 0.55, -W.w / 2 + 0.55, 0.4 + v * 0.45, -0.3, 0x626a70);
    W.box(0.8, 0.08, 0.35, 0.5, 0.35, 0.8, 0xa88a5c);
    W.cyl(0.08, 0.18, 0.2, 0.5, 0.8, 0xc23a32, 10);
  });

  // 11. 家属楼客厅：沙发、茶几、电视柜、餐桌、绿植
  RB.room('e01_familyHall', function (W, r, c) {
    W.cell(0xefe8d8, 0xcdd3d3, 0xf8f6f0);
    W.box(2.2, 0.4, 0.85, -0.4, 0.23, -0.4, 0x7a8a9a);
    W.box(2.2, 0.55, 0.18, -0.4, 0.62, -0.72, 0x6a7a8a);
    W.box(0.4, 0.14, 0.4, -0.95, 0.5, -0.4, 0xd9a7a0); W.box(0.4, 0.14, 0.4, 0.15, 0.5, -0.4, 0x9fb7cf);
    W.box(1.1, 0.08, 0.6, -0.4, 0.42, 0.55, 0xb08a5e);
    W.box(1.5, 0.45, 0.06, 0.85, 0.9, -0.1, 0x2a3036);
    W.box(1.36, 0.3, 0.02, 0.85, 0.9, -0.06, 0x4a6a7a);
    W.box(1.5, 0.08, 0.8, 0.4, 0.76, 0.85, 0xa87a52);
    W.cyl(0.16, 0.3, 0.9, 0.15, 0.85, 0x8a6a52, 10); W.box(0.5, 0.3, 0.5, 0.9, 0.78, 0.85, 0x5a9a50);
  });

  // 12. 老式职工家属楼：旧木柜、饭桌、杂物架、旧车
  RB.room('e01_oldHome', function (W, r, c) {
    W.cell(0xe6dfd0, 0xbcb2a0, 0xf2eee2);
    W.box(0.5, 1.8, 1.0, -W.w / 2 + 0.3, 0.9, -0.2, 0x7a6248);
    for (var d = 0; d < 2; d++) W.box(0.05, 0.7, 0.85, -W.w / 2 + 0.55, 0.5 + d * 0.8, -0.2, 0x62503a);
    W.box(1.4, 0.08, 0.8, 0.2, 0.62, -0.2, 0x9a7a52);
    W.box(0.12, 0.5, 0.12, -0.4, 0.3, -0.45, 0x5a4a36); W.box(0.12, 0.5, 0.12, 0.8, 0.3, -0.45, 0x5a4a36);
    W.box(1.2, 1.5, 0.3, -0.8, 0.75, 0.6, 0x8a7256);
    for (var v = 0; v < 3; v++) W.box(1.0, 0.06, 0.26, -0.8, 0.3 + v * 0.45, 0.6, 0x725c40);
    W.cyl(0.2, 0.1, 0.7, 0.05, 0.6, 0x222222, 14); W.cyl(0.2, 0.1, 0.7, 0.45, 0.05, 0.6, 0x222222, 14);
  });

  // 15. 职工倒班宿舍：上下铺、工衣柜、水壶、小桌
  RB.room('e01_workerDorm', function (W, r, c) {
    W.cell(0xe9e4d8, 0xc2bcac, 0xf6f2e8);
    W.box(0.5, 1.9, 1.5, -W.w / 2 + 0.3, 0.95, -0.2, pick(r, [0x7a8a94, 0x8a9a8a]));
    for (var d = 0; d < 2; d++) W.box(0.05, 0.7, 0.6, -W.w / 2 + 0.55, 0.55 + d * 0.8, -0.5 + d * 0.6, 0x62727a);
    W.box(1.5, 0.08, 0.8, 0.5, 0.35, -0.3, 0xb89a6a);
    W.box(1.5, 0.08, 0.8, 0.5, 1.25, -0.3, 0xa88a5c);
    W.box(0.3, 0.12, 0.22, 0.15, 0.42, -0.3, 0xd8e0e6);
    for (var k = 0; k < 2; k++) W.cyl(0.09, 0.3, -0.4 + k * 0.3, 0.15, 0.7, pick(r, [0xc23a32, 0x2f5a8a]), 10);
  });

  // 17. 值班休息家属楼：值班床、柜、桌、暖壶、公告
  RB.room('e01_restDuty', function (W, r, c) {
    W.cell(0xe8e4dc, 0xb4aea0, 0xf4f0e8);
    W.box(1.6, 0.26, 1.0, -0.4, 0.2, -0.2, 0x8a6a4c);
    W.box(1.5, 0.14, 0.9, -0.4, 0.42, -0.2, 0xf3eee2);
    W.box(1.5, 0.14, 0.5, -0.4, 0.52, -0.35, 0x7a8a9a);
    W.box(0.5, 1.7, 1.0, W.w / 2 - 0.3, 0.85, -0.2, 0x7a8288);
    W.box(1.0, 0.08, 0.5, 0.3, 0.8, 0.7, 0x8a6a4a);
    W.cyl(0.1, 0.26, 0.1, 0.55, 0.7, 0xd8e0e6, 10);
    W.box(1.2, 0.7, 0.04, 0.1, 1.4, W.d - 0.1, 0x6a8a9a);
  });

  // 13. 变配电室：配电柜排、绝缘垫、警示条、巡检柜
  RB.room('e01_switchRoom', function (W, r, c) {
    W.cell(0xd6dcd6, 0x8e968e, 0xe6e8e0);
    for (var k = 0; k < 2; k++) {
      var bx = -0.6 + k * 1.2;
      W.box(0.9, 1.9, 0.7, bx, 0.95, -0.3, pick(r, [0x4a5a50, 0x3f5248]));
      for (var v = 0; v < 4; v++) W.box(0.7, 0.06, 0.04, bx, 0.45 + v * 0.38, -0.66, 0x2a3a34);
      W.box(0.14, 0.1, 0.03, bx + 0.28, 1.6, -0.66, pick(r, [0x6fd0a0, 0xffb04a]), 8);
    }
    W.box(1.4, 0.04, 0.7, 0, 0.03, 0.7, 0xd9b23a);
    W.box(0.6, 1.2, 0.5, 0.8, 0.6, 0.6, 0x5a646c);
  });

  // 14. 材料库：货架、钢型材、纸箱、配件柜
  RB.room('e01_materialStore', function (W, r, c) {
    W.cell(0xd6d6cc, 0x98948a, 0xe8e8de);
    for (var s = 0; s < 2; s++) {
      var sx = -0.55 + s * 1.1;
      W.box(0.7, 1.7, 0.5, sx, 0.85, -0.3, 0x6a7278);
      for (var v = 0; v < 3; v++) W.box(0.55, 0.3, 0.35, sx, 0.3 + v * 0.5, -0.3, pick(r, [0xc2a172, 0xd0b284, 0xb99462]));
    }
    W.box(0.1, 1.6, 0.1, -0.85, 0.8, 0.6, 0x5a6268); W.box(0.1, 1.6, 0.1, -0.65, 0.8, 0.6, 0x5a6268);
    W.box(0.5, 0.4, 0.5, 0.7, 0.2, 0.7, 0xc2a172);
  });

  // 16. 换热站：罐体、管道、水泵、控制盘
  RB.room('e01_boilerRoom', function (W, r, c) {
    W.cell(0xdcd8cc, 0x9a968a, 0xece8dc);
    for (var t = 0; t < 2; t++) {
      var tx = -0.6 + t * 1.2;
      W.cyl(0.26, 1.9, tx, 0.95, -0.3, pick(r, [0x6a8a7a, 0x5a7a6e]), 14);
      W.cyl(0.28, 0.08, tx, 1.9, -0.3, 0x4a5a52, 14);
    }
    W.box(0.6, 0.8, 0.6, 0.7, 0.4, 0.5, 0x7a8288);
    W.cyl(0.16, 0.6, 0.7, 0.9, 0.5, 0x5a6268, 12);
    W.box(0.5, 0.06, 0.06, 0.1, 1.3, -0.3, 0x8a8a82);
    W.box(0.4, 0.3, 0.05, -0.85, 1.1, 0.6, 0x2a3036);
  });

  // 18. 钣金车间：台架、气瓶、材料架、工具柜
  RB.room('e01_sheetMetal', function (W, r, c) {
    W.cell(0xd2cdc2, 0x8a867c, 0xe4e0d6);
    W.box(2.0, 0.08, 0.7, 0, 0.7, -0.3, 0x5a6268);
    W.box(0.1, 0.7, 0.1, -0.85, 0.35, -0.3, 0x4a5258); W.box(0.1, 0.7, 0.1, 0.85, 0.35, -0.3, 0x4a5258);
    for (var g = 0; g < 2; g++) W.cyl(0.12, 0.9, -0.7 + g * 0.4, 0.45, 0.6, pick(r, [0xc23a32, 0x2f6ab0]), 12);
    W.box(0.9, 1.5, 0.3, -0.8, 0.75, 0.5, 0x6a7278);
    for (var v = 0; v < 3; v++) W.box(0.7, 0.06, 0.26, -0.8, 0.3 + v * 0.45, 0.5, 0x525a60);
  });

  // 19. 工具备件库：货架、零件箱、工作台、料架
  RB.room('e01_spareStore', function (W, r, c) {
    W.cell(0xd6d2c8, 0x94908a, 0xe8e4dc);
    for (var s = 0; s < 3; s++) {
      var sx = -0.7 + s * 0.7;
      W.box(0.5, 1.6, 0.45, sx, 0.8, -0.3, 0x626a70);
      W.box(0.4, 0.26, 0.3, sx, 0.35, -0.3, pick(r, [0x8a8a82, 0x7a7a72, 0x9a9a90]));
    }
    W.box(1.2, 0.08, 0.6, 0.4, 0.7, 0.6, 0x8a7256);
    W.box(0.3, 0.3, 0.2, 0.0, 0.3, 0.6, 0xc2a172);
  });

  // 20. 物料周转仓：托盘、料箱、周转车、货架
  RB.room('e01_transitStore', function (W, r, c) {
    W.cell(0xe2ded2, 0xa49e90, 0xf0ece2);
    for (var pl = 0; pl < 2; pl++) W.box(1.1, 0.1, 0.9, -0.5 + pl * 1.0, 0.06, 0.5, 0xa88a5c);
    W.box(0.5, 0.4, 0.5, -0.5, 0.3, 0.5, 0xc2a172); W.box(0.42, 0.34, 0.42, 0.5, 0.17, 0.5, 0xd0b284);
    W.box(1.4, 1.5, 0.3, -0.8, 0.75, -0.5, 0x6a7278);
    for (var v = 0; v < 3; v++) W.box(1.2, 0.06, 0.26, -0.8, 0.3 + v * 0.45, -0.5, 0x525a60);
    W.cyl(0.1, 0.06, 0.7, 0.05, 0.8, 0x222222, 10, 0.1);
  });

  /* ============ 楼栋注册 ============ */
  RB.register({
    id: 'E01',
    buildings: [
      // 1. 居民楼 #5643 —— 能源区工人家庭楼道
      {
        x: 975.5, z: -248.2, name: '工人宿舍 · 5643',
        wall: 0xe8e2d2, trim: 0xc9bda4, frame: 0x5c6b74, door: 0x7a5236,
        rooms: ['e01_workerHall', 'livingSofa', 'bedroom'],
        interior: {
          name: '工人宿舍楼道',
          entry: { x: 0, z: 2.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5643);
            api.room(5.6, 6.2, 3.3, { floor: 0xb9b2a2, wall: 0xe8e2d2, ceil: 0xf4f1e8 });
            api.exitSpot(0, 6.2 / 2 - 1.0, '推门出去');
            api.box(0.34, 1.25, 2.1, -5.6 / 2 + 0.24, 1.45, -6.2 / 2 + 1.6, 0x6a7a84);
            api.collide(-5.6 / 2 + 0.24, -6.2 / 2 + 1.6, 0.4, 2.2);
            for (var rr = 0; rr < 3; rr++) for (var cc = 0; cc < 3; cc++) {
              api.box(0.05, 0.3, 0.5, -5.6 / 2 + 0.43, 1.0 + rr * 0.38, -6.2 / 2 + 0.9 + cc * 0.62, 0x7e8e96);
              api.box(0.03, 0.05, 0.32, -5.6 / 2 + 0.46, 1.07 + rr * 0.38, -6.2 / 2 + 0.9 + cc * 0.62, 0xd8b46a);
            }
            api.text('信 报 箱', 1.0, 0.24, -5.6 / 2 + 0.44, 2.2, -6.2 / 2 + 1.6, Math.PI / 2, { fg: '#3a3a3a', bg: '#e8e2d0' });
            api.box(0.5, 1.8, 1.3, 5.6 / 2 - 0.28, 0.9, -6.2 / 2 + 1.7, 0x5f6e78);
            api.collide(5.6 / 2 - 0.28, -6.2 / 2 + 1.7, 0.6, 1.5);
            for (var t = 0; t < 3; t++) api.box(0.05, 0.16, 0.22, 5.6 / 2 - 0.52, 0.5 + t * 0.42, -6.2 / 2 + 1.3, 0xd8b46a);
            api.box(1.8, 0.1, 0.06, 0.2, 1.8, -6.2 / 2 + 0.15, 0x8a6a4a);
            for (var h = 0; h < 3; h++) {
              var hx = -0.45 + h * 0.65;
              api.cyl(0.17, 0.2, 0.16, hx, 1.66, -6.2 / 2 + 0.3, pick(r, [0xc23a32, 0xd9a23a, 0x2f6ab0]), 12);
              api.box(0.24, 0.05, 0.16, hx, 1.58, -6.2 / 2 + 0.3, 0x3a3a3a);
            }
            api.spot('hats', 0.2, -6.2 / 2 + 1.2, 1.9, '看看安全帽', api.talk('墙上三顶安全帽：红的是班长戴的，黄的是夜班。'));
            for (var b = 0; b < 2; b++) {
              api.cyl(0.15, 0.15, 0.36, 1.4, 0.18, -6.2 / 2 + 0.7, pick(r, [0xb8c2c8, 0xc8b898]), 10);
              api.cyl(0.08, 0.08, 0.06, 1.4, 0.4, -6.2 / 2 + 0.7, 0x6a6a6a, 10);
            }
            var ex = -1.2, ez = 1.2;
            api.box(1.3, 0.4, 0.42, ex, 0.6, ez, pick(r, [0xd05a3a, 0x3a6a9a]));
            api.box(0.42, 0.62, 0.36, ex + 0.52, 0.95, ez, 0xd05a3a);
            api.cyl(0.26, 0.26, 0.09, ex - 0.55, 0.28, ez, 0x222222, { seg: 14, rx: Math.PI / 2 });
            api.cyl(0.26, 0.26, 0.09, ex + 0.55, 0.28, ez, 0x222222, { seg: 14, rx: Math.PI / 2 });
            api.collide(ex, ez, 1.5, 0.6);
            for (var st = 0; st < 6; st++) api.box(1.0, 0.2, 0.34, 5.6 / 2 - 0.7, 0.16 + st * 0.19, -6.2 / 2 + 0.36 + st * 0.32, 0xc8c2b4);
            api.box(0.07, 1.2, 0.07, 5.6 / 2 - 0.18, 0.6, -6.2 / 2 + 0.36, 0x5a646c);
            api.collide(5.6 / 2 - 0.66, -6.2 / 2 + 1.35, 1.14, 2.1);
            api.cyl(0.22, 0.17, 0.42, 2.1, 0.23, 1.6, 0x8a6a52, { seg: 12 });
            api.sph(0.34, 2.1, 1.15, 1.6, 0x5a9a50, { sy: 1.25 });
            api.collide(2.1, 1.6, 0.6, 0.6);
          }
        }
      },

      // 2. 厂房仓库 #5642 —— 储能电池车间
      {
        x: 985.3, z: -255.0, name: '储能电池车间 · 5642',
        wall: 0xd3d8d2, trim: 0x9aa49c, frame: 0x4a5a62, door: 0x3a6a5a,
        rooms: ['e01_batteryBay', 'serverRoom', 'warehouse'],
        interior: {
          name: '储能电池车间',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5642);
            api.room(12, 7.5, 4.6, { floor: 0x8f968e, wall: 0xd3d8d2, ceil: 0xe6e8e0, skirt: 0x6a7a72 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            api.box(11.4, 0.015, 0.12, 0, 0.03, 1.6, 0xd9b23a);
            for (var row = 0; row < 2; row++) {
              var bx = -4.4 + row * 4.8;
              for (var k = 0; k < 2; k++) {
                var cx = bx - 0.75 + k * 1.5;
                api.box(1.3, 2.1, 0.85, cx, 1.05, -7.5 / 2 + 1.3, pick(r, [0x3a6a5a, 0x2f5a50]));
                for (var v = 0; v < 5; v++) api.box(1.1, 0.06, 0.04, cx, 0.45 + v * 0.35, -7.5 / 2 + 0.85, 0x24403a);
                api.box(0.14, 0.1, 0.03, cx + 0.45, 1.7, -7.5 / 2 + 0.85, pick(r, [0x6fd0a0, 0xffb04a]), { basic: true });
                api.collide(cx, -7.5 / 2 + 1.3, 1.4, 1.0);
              }
            }
            api.box(1.8, 0.09, 0.8, 0, 0.92, 0.2, 0x8a7256);
            api.box(0.1, 0.9, 0.74, -0.8, 0.45, 0.2, 0x5a5a58); api.box(0.1, 0.9, 0.74, 0.8, 0.45, 0.2, 0x5a5a58);
            api.box(0.7, 0.42, 0.05, 0, 1.3, 0.1, 0x2a3036);
            api.box(0.6, 0.34, 0.02, 0, 1.3, 0.13, 0x6fc09a);
            api.collide(0, 0.2, 1.9, 0.9);
            api.spot('desk', 0, 1.2, 2.0, '巡检台', api.talk('巡检记录：电池温度 26℃，SOC 82%，无告警。'));
            api.box(0.6, 2.2, 1.6, 12 / 2 - 0.35, 1.1, -0.6, 0x4f5a62);
            for (var s = 0; s < 3; s++) api.box(0.4, 0.5, 0.05, 12 / 2 - 0.6, 0.7 + s * 0.6, -1.0 + s * 0.4, 0x2a3036);
            api.collide(12 / 2 - 0.35, -0.6, 0.8, 1.8);
            api.box(0.08, 1.0, 1.6, -12 / 2 + 0.1, 2.0, 0.4, 0x2a3036);
            api.box(0.04, 0.8, 1.4, -12 / 2 + 0.15, 2.0, 0.4, 0x3f7a6a);
            api.cyl(0.12, 0.13, 0.5, -4.6, 0.25, 2.6, 0xc23a32, { seg: 12 });
            api.cyl(0.08, 0.08, 0.12, -4.6, 0.56, 2.6, 0x6a6a6a, { seg: 10 });
            api.collide(-4.6, 2.6, 0.4, 0.4);
            api.text('储能电池车间 · 严禁烟火', 3.0, 0.5, 0, 3.6, -7.5 / 2 + 0.06, 0, { fg: '#d92b2b', bg: '#f4f0e0' });
            for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.36, -3.6 + l * 3.6, 4.5, 0.5, 0xfff8ea, { basic: true }); api.light(-3.6 + l * 3.6, 3.8, 0.5, 0xfff4e2, 0.7, 18); }
          }
        }
      },

      // 3. 厂房仓库 #5637 —— 加氢站门厅
      {
        x: 976.7, z: -231.2, name: '加氢站门厅 · 5637',
        wall: 0xdcd8cc, trim: 0x8a9298, frame: 0x4a5560, door: 0x6a7a3a,
        rooms: ['e01_hydroBay', 'warehouse', 'workshop'],
        interior: {
          name: '加氢站设备间',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5637);
            api.room(13, 7.5, 4.8, { floor: 0x9a968a, wall: 0xdcd8cc, ceil: 0xece8dc, skirt: 0x6a6e66 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            for (var t = 0; t < 2; t++) {
              var tx = -4.6 + t * 2.2;
              api.cyl(0.32, 0.32, 2.6, tx, 1.3, -7.5 / 2 + 1.6, pick(r, [0x6a8a4a, 0x5a7a3e]), { seg: 16 });
              api.cyl(0.34, 0.34, 0.1, tx, 2.6, -7.5 / 2 + 1.6, 0x4a5a3a, { seg: 16 });
              api.cyl(0.34, 0.34, 0.1, tx, 0.1, -7.5 / 2 + 1.6, 0x4a5a3a, { seg: 16 });
              api.collide(tx, -7.5 / 2 + 1.6, 0.8, 0.8);
            }
            api.box(1.6, 1.2, 1.4, 4.4, 0.6, -7.5 / 2 + 1.8, 0x7a8288);
            api.cyl(0.28, 0.28, 0.8, 4.4, 1.6, -7.5 / 2 + 1.8, 0x5a6268, { seg: 14 });
            api.box(0.5, 0.06, 0.06, 3.2, 2.2, -7.5 / 2 + 1.6, 0x8a8a82);
            api.collide(4.4, -7.5 / 2 + 1.8, 1.8, 1.6);
            api.box(0.9, 1.6, 0.8, 0, 0.8, -0.6, 0x8a7a5a);
            api.cyl(0.16, 0.16, 0.08, 0, 1.3, -0.15, 0xd8e0e6, { seg: 14 });
            api.cyl(0.12, 0.12, 0.08, 0.3, 1.0, -0.15, 0xd8e0e6, { seg: 12 });
            api.collide(0, -0.6, 1.1, 1.0);
            api.spot('valve', 0, 0.4, 1.9, '调压柜', api.talk('调压柜：出口压力 35MPa，管路阀门全部在正常位。'));
            api.box(12, 0.3, 0.3, 0, 4.5, -7.5 / 2 + 0.6, 0x9aa2a8);
            api.cyl(0.3, 0.3, 0.18, -4.8, 0.6, 2.4, 0x3a444c, { seg: 14, rx: Math.PI / 2 });
            api.box(0.06, 1.0, 0.06, -4.8, 0.6, 2.4, 0x5a646c);
            api.collide(-4.8, 2.4, 0.6, 0.6);
            api.cyl(0.14, 0.15, 0.6, 5.0, 0.3, 2.6, 0xc23a32, { seg: 12 });
            api.text('加氢站 · 禁火禁烟', 3.2, 0.5, 0, 3.6, 7.5 / 2 - 0.06, Math.PI, { fg: '#d92b2b', bg: '#f4f0e0' });
            for (var l = 0; l < 3; l++) { api.box(2.8, 0.06, 0.36, -3.6 + l * 3.6, 4.6, 0.6, 0xfff8ea, { basic: true }); api.light(-3.6 + l * 3.6, 3.9, 0.6, 0xfff4e2, 0.7, 18); }
          }
        }
      },

      // 4. 居民楼 #5638 —— 倒班工人宿舍楼道
      {
        x: 989.8, z: -231.2, name: '倒班宿舍 · 5638',
        wall: 0xe9e4d8, trim: 0xc8b89e, frame: 0x5c6b74, door: 0x6a5236,
        rooms: ['e01_dormHall', 'dorm', 'wardrobe'],
        interior: {
          name: '倒班宿舍楼道',
          entry: { x: 0, z: 2.2, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5638);
            api.room(6.4, 6.4, 3.4, { floor: 0xc2bcac, wall: 0xe9e4d8, ceil: 0xf6f2e8 });
            api.exitSpot(0, 6.4 / 2 - 1.0, '推门出去');
            api.box(0.5, 1.9, 2.2, -6.4 / 2 + 0.28, 0.95, -0.6, pick(r, [0x7a8a94, 0x8a9a8a]));
            api.collide(-6.4 / 2 + 0.28, -0.6, 0.6, 2.3);
            for (var d = 0; d < 3; d++) for (var c = 0; c < 2; c++) {
              api.box(0.05, 0.7, 0.9, -6.4 / 2 + 0.55, 0.55 + d * 0.6, -1.35 + c * 1.5, 0x62727a);
              api.box(0.03, 0.1, 0.16, -6.4 / 2 + 0.58, 1.0, -1.35 + c * 1.5, 0xd8b46a);
            }
            var bx = 6.4 / 2 - 1.3, bz = -6.4 / 2 + 1.3;
            api.box(1.8, 0.08, 0.9, bx, 0.35, bz, 0xb89a6a);
            api.box(1.8, 0.08, 0.9, bx, 1.35, bz, 0xa88a5c);
            api.box(0.35, 0.14, 0.24, bx - 0.55, 0.44, bz, 0xd8e0e6);
            api.box(0.35, 0.14, 0.24, bx - 0.55, 1.44, bz, 0xc8d4dc);
            for (var leg = 0; leg < 4; leg++) api.box(0.06, 1.4, 0.06, bx - 0.85 + (leg % 2) * 1.7, 0.7, bz - 0.38 + Math.floor(leg / 2) * 0.76, 0x5a646c);
            api.collide(bx, bz, 2.0, 1.1);
            for (var k = 0; k < 3; k++) api.cyl(0.1, 0.1, 0.32, -1.6 + k * 0.4, 0.16, -6.4 / 2 + 0.5, pick(r, [0xc23a32, 0x2f5a8a, 0xd9a23a]), 10);
            api.box(1.4, 0.9, 0.06, 0.3, 1.9, -6.4 / 2 + 0.1, 0x6a8a9a);
            api.box(1.24, 0.74, 0.03, 0.3, 1.9, -6.4 / 2 + 0.14, 0xf4f0e0);
            for (var p = 0; p < 4; p++) api.box(0.22, 0.2, 0.02, -0.15 + p * 0.3, 1.9, -6.4 / 2 + 0.16, pick(r, [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2]));
            api.spot('board', 0.3, -6.4 / 2 + 1.2, 1.9, '看排班表', api.talk('排班表：今天白班 4 人，夜班 3 人，明早 8 点交接班。'));
            api.box(0.4, 0.06, 0.4, -1.8, 0.4, 1.4, 0x8a6238);
            api.box(0.05, 0.4, 0.05, -1.95, 0.2, 1.25, 0x444444); api.box(0.05, 0.4, 0.05, -1.65, 0.2, 1.25, 0x444444);
            api.cyl(0.1, 0.1, 0.16, -1.4, 0.08, 1.5, 0xd8e0e6, 10);
            api.box(1.0, 0.5, 0.4, -2.2, 0.25, 2.4, 0x7a6a4a);
            api.collide(-2.2, 2.4, 1.1, 0.5);
          }
        }
      },

      // 5. 居民楼 #5701 —— 能源区家属楼
      {
        x: 1007.4, z: -248.2, name: '家属楼 · 5701',
        wall: 0xefe8d8, trim: 0xd8cdb2, frame: 0x5c6b74, door: 0x7a5236,
        rooms: ['livingSofa', 'livingTV', 'kitchen', 'dining', 'kidRoom'],
        interior: {
          name: '家属楼客厅',
          entry: { x: 0, z: 2.6, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5701);
            api.room(10, 7, 3.4, { floor: 0xcdd3d3, wall: 0xefe8d8, ceil: 0xf8f6f0 });
            api.exitSpot(0, 7 / 2 - 1.0, '推门出去');
            var sx = -1.6, sz = -7 / 2 + 1.3;
            api.box(2.6, 0.4, 0.9, sx, 0.23, sz, 0x7a8a9a);
            api.box(2.6, 0.6, 0.18, sx, 0.66, sz - 0.36, 0x6a7a8a);
            api.box(0.2, 0.54, 0.9, sx - 1.2, 0.48, sz, 0x6f7f8f); api.box(0.2, 0.54, 0.9, sx + 1.2, 0.48, sz, 0x6f7f8f);
            api.box(0.5, 0.16, 0.45, sx - 0.7, 0.5, sz, pick(r, [0xd9a7a0, 0x9fb7cf])); api.box(0.5, 0.16, 0.45, sx + 0.7, 0.5, sz, pick(r, [0xd8c48a, 0x9dbfa6]));
            api.collide(sx, sz, 2.8, 1.0);
            api.box(1.3, 0.08, 0.7, sx, 0.42, sz + 1.3, 0xb08a5e);
            api.box(1.1, 0.38, 0.5, sx, 0.19, sz + 1.3, 0x8a6a44);
            api.cyl(0.12, 0.1, 0.26, sx + 0.4, 0.6, sz + 1.2, 0xb0694a, { seg: 12 });
            api.collide(sx, sz + 1.3, 1.4, 0.9);
            api.box(1.8, 0.5, 0.4, -10 / 2 + 0.5, 0.25, 0.2, 0x8a6a4a);
            api.box(1.5, 0.9, 0.06, -10 / 2 + 0.5, 1.1, 0.05, 0x2a3036);
            api.box(1.36, 0.76, 0.02, -10 / 2 + 0.5, 1.1, 0.09, 0x4a6a7a);
            api.collide(-10 / 2 + 0.5, 0.2, 1.9, 0.6);
            var dx = 2.6, dz = 1.2;
            api.box(1.6, 0.08, 0.9, dx, 0.76, dz, 0xa87a52);
            for (var lx = -0.65; lx <= 0.65; lx += 1.3) for (var lz = -0.32; lz <= 0.32; lz += 0.64) {
              api.box(0.4, 0.06, 0.4, dx + lx, 0.46, dz + lz, 0x8a6238);
              api.box(0.4, 0.5, 0.06, dx + lx, 0.72, dz + lz - 0.18, 0x7a5430);
            }
            api.collide(dx, dz, 2.0, 1.4);
            api.spot('table', dx, dz, 2.0, '餐桌', api.talk('餐桌上还摆着没收拾的茶杯，桌上是孩子画的蜡笔画。'));
            api.box(0.9, 0.06, 0.7, -3.0, 0.4, 2.4, 0xd9a23a);
            api.box(0.06, 0.4, 0.06, -3.3, 0.2, 2.15, 0x6a6a6a); api.box(0.06, 0.4, 0.06, -2.7, 0.2, 2.15, 0x6a6a6a);
            for (var bk = 0; bk < 3; bk++) api.box(0.18, 0.18, 0.18, -3.2 + bk * 0.22, 0.12, 2.5, pick(r, [0xc23a32, 0x2f6ab0, 0x3a6a4a]));
            api.cyl(0.24, 0.19, 0.44, 4.0, 0.23, -2.2, 0x8a6a52, { seg: 12 });
            api.sph(0.34, 4.0, 1.15, -2.2, 0x5a9a50, { sy: 1.25 });
            api.cyl(0.16, 0.13, 0.36, 3.3, 0.19, -2.4, 0x6a7a80, { seg: 12 });
            api.sph(0.22, 3.3, 0.78, -2.4, 0x6cae5a, { sy: 1.1 });
            api.collide(3.7, -2.3, 1.2, 0.8);
            api.box(1.2, 0.5, 0.4, 0.6, 0.25, 2.8, 0x7a6a4a);
            api.collide(0.6, 2.8, 1.3, 0.5);
          }
        }
      },

      // 6. 厂房仓库 #5636 —— 光伏板库房
      {
        x: 960.5, z: -231.2, name: '光伏板库房 · 5636',
        wall: 0xd6d6cc, trim: 0x8e9488, frame: 0x44525c, door: 0x5a7a4a,
        rooms: ['e01_pvStore', 'warehouse', 'storage'],
        interior: {
          name: '光伏板库房',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5636);
            api.room(11, 7.5, 4.4, { floor: 0x98948a, wall: 0xd6d6cc, ceil: 0xe8e8de, skirt: 0x6a6e66 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            for (var row = 0; row < 2; row++) {
              var rx = -3.4 + row * 4.0;
              for (var p = 0; p < 4; p++) {
                var px = rx - 1.05 + p * 0.7;
                api.box(0.5, 2.0, 0.07, px, 1.0, -7.5 / 2 + 1.4, 0x2a4a7a, p * 0.06);
                api.box(0.56, 0.06, 0.12, px, 0.05, -7.5 / 2 + 1.4, 0x5a6268);
              }
              api.box(2.6, 0.08, 0.4, rx, 0.12, -7.5 / 2 + 1.4, 0x44525c);
              api.collide(rx, -7.5 / 2 + 1.4, 2.8, 0.6);
            }
            for (var pl = 0; pl < 3; pl++) api.box(1.4, 0.14, 1.1, 0.6, 0.09 + pl * 0.15, -0.4, pl % 2 ? 0xb89a6a : 0xa88a5c);
            api.collide(0.6, -0.4, 1.5, 1.2);
            api.box(0.6, 0.45, 0.6, -2.6, 0.22, 1.6, 0xc2a172);
            api.box(0.5, 0.38, 0.5, -2.0, 0.19, 1.6, 0xd0b284);
            api.cyl(0.22, 0.22, 0.2, 3.6, 0.2, 1.8, 0x8a8a82, { seg: 14 });
            api.cyl(0.1, 0.1, 0.22, 3.6, 0.2, 1.8, 0x5a5a5a, { seg: 10 });
            api.collide(3.6, 1.8, 0.5, 0.5);
            api.box(0.6, 1.4, 1.2, 11 / 2 - 0.35, 0.7, 0.6, 0x6a7278);
            for (var v = 0; v < 3; v++) api.box(0.4, 0.3, 0.9, 11 / 2 - 0.55, 0.4 + v * 0.4, 0.6, 0x525a60);
            api.collide(11 / 2 - 0.35, 0.6, 0.8, 1.4);
            api.box(0.5, 1.5, 0.5, -11 / 2 + 0.3, 0.75, 2.4, 0x4f5a62);
            api.text('光伏组件库房 · 防潮防压', 2.8, 0.5, 0, 3.3, -7.5 / 2 + 0.06, 0, { fg: '#2f5a4a', bg: '#f4f0e0' });
            api.spot('rack', 0.6, 0.6, 2.2, '看看组件', api.talk('每块组件都贴着编号：单晶 550W，到货待检。'));
            for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.36, -3.4 + l * 3.4, 4.3, 0.5, 0xfff8ea, { basic: true }); api.light(-3.4 + l * 3.4, 3.6, 0.5, 0xfff4e2, 0.7, 18); }
          }
        }
      },

      // 7. 厂房仓库 #5641 —— 汽修厂
      {
        x: 985.3, z: -282.8, name: '汽修厂 · 5641',
        wall: 0xd2cdc2, trim: 0x8a8a82, frame: 0x3a444c, door: 0x8a5a2a,
        rooms: ['e01_garage', 'workshop', 'warehouse'],
        interior: {
          name: '汽修车间',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5641);
            api.room(11, 7.5, 4.4, { floor: 0x8a867c, wall: 0xd2cdc2, ceil: 0xe4e0d6, skirt: 0x6a6a62 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            for (var q = 0; q < 2; q++) {
              api.box(0.2, 2.1, 0.2, -1.6 + q * 3.2, 1.05, -7.5 / 2 + 1.6, 0x4a5258);
              api.collide(-1.6 + q * 3.2, -7.5 / 2 + 1.6, 0.4, 0.4);
            }
            api.box(3.0, 0.08, 0.34, 0, 0.6, -7.5 / 2 + 1.6, 0x3a4046);
            api.box(3.0, 0.08, 0.34, 0, 0.6, -7.5 / 2 + 2.4, 0x3a4046);
            api.box(0.35, 1.7, 2.2, -11 / 2 + 0.25, 0.85, -7.5 / 2 + 1.6, 0x6a7278);
            for (var v = 0; v < 3; v++) api.box(0.3, 0.06, 2.0, -11 / 2 + 0.25, 0.35 + v * 0.5, -7.5 / 2 + 1.6, 0x525a60);
            for (var j = 0; j < 6; j++) api.box(0.22, 0.2, 0.3, -11 / 2 + 0.45, 0.45 + (j % 3) * 0.5, -7.5 / 2 + 0.9 + Math.floor(j / 3) * 1.2, pick(r, [0x8a8a82, 0x7a7a72, 0x9a9a90]));
            api.collide(-11 / 2 + 0.25, -7.5 / 2 + 1.6, 0.6, 2.3);
            for (var o = 0; o < 3; o++) {
              api.cyl(0.22, 0.22, 0.5, 3.8 + o * 0.55, 0.25, -7.5 / 2 + 1.4, pick(r, [0x4a6a8a, 0x8a6a3a, 0x3a4a5a]), { seg: 12 });
              api.cyl(0.23, 0.23, 0.06, 3.8 + o * 0.55, 0.53, -7.5 / 2 + 1.4, 0x2a3036, { seg: 12 });
            }
            api.collide(4.35, -7.5 / 2 + 1.4, 1.8, 0.6);
            for (var t = 0; t < 4; t++) api.cyl(0.28, 0.28, 0.13, 4.0, 0.08 + t * 0.13, 2.2, 0x222222, { seg: 16 });
            api.collide(4.0, 2.2, 0.7, 0.7);
            var tx = -3.6, tz = 0.6;
            api.box(0.8, 0.7, 0.5, tx, 0.45, tz, 0xd9a23a);
            for (var dr = 0; dr < 3; dr++) api.box(0.7, 0.16, 0.04, tx, 0.25 + dr * 0.2, tz + 0.26, 0xb88a2a);
            api.cyl(0.08, 0.08, 0.06, tx - 0.3, 0.1, tz - 0.18, 0x222222, { seg: 10, rx: Math.PI / 2 });
            api.cyl(0.08, 0.08, 0.06, tx + 0.3, 0.1, tz - 0.18, 0x222222, { seg: 10, rx: Math.PI / 2 });
            api.collide(tx, tz, 1.0, 0.7);
            api.box(2.0, 0.09, 0.8, -0.4, 0.9, -7.5 / 2 + 3.0, 0x8a7256);
            api.box(0.1, 0.88, 0.74, -1.3, 0.44, -7.5 / 2 + 3.0, 0x5a5a58); api.box(0.1, 0.88, 0.74, 0.5, 0.44, -7.5 / 2 + 3.0, 0x5a5a58);
            api.collide(-0.4, -7.5 / 2 + 3.0, 2.1, 0.9);
            api.spot('bench', -0.4, -7.5 / 2 + 2.2, 2.0, '工作台', api.talk('工作台上摊着火花塞和套筒扳手，机油味道很重。'));
            api.cyl(0.12, 0.13, 0.5, -4.6, 0.25, 2.6, 0xc23a32, { seg: 12 });
            api.box(10.4, 0.015, 0.12, 0, 0.03, 1.6, 0xd9b23a);
            for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.36, -3.4 + l * 3.4, 4.3, 0.5, 0xfff8ea, { basic: true }); api.light(-3.4 + l * 3.4, 3.6, 0.5, 0xfff0d0, 0.8, 18); }
          }
        }
      },

      // 8. 厂房仓库 #5700 —— 冷链仓
      {
        x: 1007.9, z: -266.2, name: '冷链仓 · 5700',
        wall: 0xdde4e6, trim: 0x9aaab2, frame: 0x4a6a7a, door: 0x5a8aa8,
        rooms: ['e01_coldStore', 'warehouse', 'pantry'],
        interior: {
          name: '冷链仓库',
          entry: { x: 0, z: 3.2, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5700);
            api.room(13, 8, 4.6, { floor: 0x9aa6aa, wall: 0xdde4e6, ceil: 0xeef2f4, skirt: 0x7a8a90 });
            api.exitSpot(0, 8 / 2 - 1.0, '推门出去');
            for (var row = 0; row < 2; row++) {
              var rx = -3.6 + row * 4.2;
              for (var s = 0; s < 3; s++) {
                var sx = rx - 1.0 + s * 1.0;
                api.box(0.8, 2.0, 0.6, sx, 1.0, -8 / 2 + 1.5, 0x9ab4bc);
                for (var v = 0; v < 3; v++) api.box(0.66, 0.42, 0.48, sx, 0.45 + v * 0.55, -8 / 2 + 1.5, pick(r, [0xd8e4e8, 0xc8d8dc, 0xe0ecec]));
              }
              api.collide(rx, -8 / 2 + 1.5, 3.2, 0.8);
            }
            for (var cu = 0; cu < 6; cu++) api.box(0.16, 2.2, 0.04, -0.4 + cu * 0.16, 1.1, -8 / 2 + 0.3, 0xb8d0d8, { basic: true });
            var fx = 0.6, fz = -0.4;
            api.box(1.2, 0.9, 1.7, fx, 0.55, fz, pick(r, [0xd9a23a, 0x4a8a5a]));
            api.box(0.9, 0.6, 0.5, fx, 0.55, fz - 1.0, 0x3a4046);
            api.box(0.08, 2.0, 0.08, fx - 0.32, 1.0, fz - 1.0, 0x4a5058); api.box(0.08, 2.0, 0.08, fx + 0.32, 1.0, fz - 1.0, 0x4a5058);
            api.box(0.06, 0.06, 1.1, fx - 0.28, 0.16, fz - 1.5, 0x2a2e32); api.box(0.06, 0.06, 1.1, fx + 0.28, 0.16, fz - 1.5, 0x2a2e32);
            api.collide(fx, fz - 0.5, 1.4, 2.4);
            for (var pl = 0; pl < 3; pl++) api.box(1.3, 0.13, 1.0, -4.4, 0.08 + pl * 0.14, 1.6, 0xb89a6a);
            api.box(0.55, 0.42, 0.55, -4.4, 0.45, 1.6, 0xd0b284);
            api.collide(-4.4, 1.6, 1.5, 1.2);
            api.box(0.7, 1.6, 1.8, 13 / 2 - 0.4, 0.8, 0.6, 0x7a8288);
            api.cyl(0.3, 0.3, 1.2, 13 / 2 - 0.7, 0.9, 0.6, 0x5a6268, { seg: 14 });
            api.collide(13 / 2 - 0.4, 0.6, 0.9, 2.0);
            api.text('冷库 · 库温 -18℃', 2.6, 0.5, 0, 3.4, 8 / 2 - 0.06, Math.PI, { fg: '#2f6a8a', bg: '#eef6f8' });
            api.cyl(0.2, 0.2, 0.05, -3.0, 2.6, 8 / 2 - 0.1, 0xf4f0e0, { seg: 16, rx: Math.PI / 2 });
            api.spot('cold', 0.6, 0.6, 2.2, '看看冷库', api.talk('库温 -18℃，货架上是冻品和冷藏果蔬，进门记得穿棉服。'));
            for (var l = 0; l < 3; l++) { api.box(2.8, 0.06, 0.36, -3.9 + l * 3.9, 4.5, 0.5, 0xfff8ea, { basic: true }); api.light(-3.9 + l * 3.9, 3.8, 0.5, 0xe8f0f8, 0.7, 18); }
          }
        }
      },

      // 9. 厂房仓库 #5694 —— 快递分拨站
      {
        x: 1006.9, z: -231.2, name: '快递分拨站 · 5694',
        wall: 0xe2ded2, trim: 0x9a9284, frame: 0x4a5560, door: 0x7a6a3a,
        rooms: ['e01_sortStation', 'warehouse', 'workshop'],
        interior: {
          name: '快递分拨车间',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5694);
            api.room(10.5, 7.5, 4.2, { floor: 0xa49e90, wall: 0xe2ded2, ceil: 0xf0ece2, skirt: 0x7a7466 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            api.box(4.6, 1.9, 0.12, -0.6, 1.1, -7.5 / 2 + 0.12, 0x7a8288);
            for (var g = 0; g < 5; g++) for (var row = 0; row < 3; row++) {
              api.box(0.78, 0.5, 0.06, -2.4 + g * 0.9, 0.55 + row * 0.58, -7.5 / 2 + 0.22, pick(r, [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2, 0xd0e0c0]));
            }
            api.collide(-0.6, -7.5 / 2 + 0.2, 4.8, 0.4);
            api.spot('bins', -0.6, -7.5 / 2 + 1.2, 2.2, '分拣格口', api.talk('格口按片区分：东边片、西边片、校园件和生鲜件各一格。'));
            api.box(0.6, 0.45, 0.6, -2.2, 0.22, -0.4, 0xc2a172);
            api.box(0.5, 0.38, 0.5, -1.5, 0.19, -0.4, 0xd0b284);
            api.box(0.55, 0.4, 0.55, -1.9, 0.6, -0.4, 0xb99462);
            api.box(0.5, 0.4, 0.5, 1.6, 0.2, 0.4, 0xc8b898); api.box(0.42, 0.34, 0.42, 2.1, 0.17, 0.4, 0xd0b284);
            api.collide(-1.9, -0.4, 1.6, 1.0); api.collide(1.85, 0.4, 1.2, 0.8);
            api.box(0.7, 1.0, 1.8, 10.5 / 2 - 0.35, 0.5, -0.8, 0x6a7278);
            api.box(0.5, 0.34, 0.05, 10.5 / 2 - 0.5, 1.15, -0.8, 0x2a3036);
            api.box(0.42, 0.26, 0.02, 10.5 / 2 - 0.5, 1.15, -0.76, 0x6fc0d8);
            api.collide(10.5 / 2 - 0.35, -0.8, 0.9, 2.0);
            api.box(3.4, 0.12, 0.6, 0, 0.6, 2.2, 0x4a5258);
            for (var rb = 0; rb < 5; rb++) api.box(0.1, 0.08, 0.5, -1.4 + rb * 0.7, 0.62, 2.2, 0x3a4046);
            api.collide(0, 2.2, 3.6, 0.8);
            var cx = -3.6, cz = 1.8;
            api.box(0.9, 0.08, 1.2, cx, 0.7, cz, 0x8a9298);
            api.box(0.06, 0.7, 1.1, cx - 0.4, 0.35, cz, 0x5a6268);
            for (var wh = 0; wh < 2; wh++) api.cyl(0.1, 0.1, 0.06, cx - 0.3, 0.1, cz - 0.4 + wh * 0.8, 0x222222, { seg: 10, rx: Math.PI / 2 });
            api.collide(cx, cz, 1.1, 1.3);
            api.box(0.9, 0.1, 0.7, 3.4, 0.5, 1.8, 0x9aa2a8);
            api.box(0.7, 0.06, 0.5, 3.4, 0.58, 1.8, 0x2a3036);
            api.collide(3.4, 1.8, 1.1, 0.8);
            api.text('快递分拨 · 轻拿轻放', 2.6, 0.5, 0, 3.3, 7.5 / 2 - 0.06, Math.PI, { fg: '#7a6a3a', bg: '#f4f0e0' });
            for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.36, -3.0 + l * 3.0, 4.1, 0.5, 0xfff8ea, { basic: true }); api.light(-3.0 + l * 3.0, 3.4, 0.5, 0xfff4e2, 0.7, 18); }
          }
        }
      },

      // 10. 居民楼 #5640 —— 变电站值班室旁家属楼
      {
        x: 942.4, z: -255.5, name: '值班家属楼 · 5640',
        wall: 0xe8e4dc, trim: 0xb8b2a4, frame: 0x5c6b74, door: 0x5a5236,
        rooms: ['e01_dutyHall', 'dutyRoom', 'officeDesk', 'restLounge'],
        interior: {
          name: '值班室门厅',
          entry: { x: 0, z: 2.6, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5640);
            api.room(10, 7, 3.4, { floor: 0xb4aea0, wall: 0xe8e4dc, ceil: 0xf4f0e8 });
            api.exitSpot(0, 7 / 2 - 1.0, '推门出去');
            var dx = -0.6, dz = -7 / 2 + 1.5;
            api.box(2.4, 0.09, 0.9, dx, 0.8, dz, 0x8a6a4a);
            api.box(0.1, 0.8, 0.8, dx - 1.05, 0.4, dz, 0x5a5248); api.box(0.1, 0.8, 0.8, dx + 1.05, 0.4, dz, 0x5a5248);
            api.box(1.4, 0.7, 0.06, dx, 1.35, dz - 0.1, 0x2a3036);
            api.box(1.26, 0.56, 0.02, dx, 1.35, dz - 0.06, 0x4a7a6a);
            api.collide(dx, dz, 2.6, 1.1);
            api.spot('desk', dx, dz + 0.9, 2.0, '值班桌', api.talk('监控屏上是变电站各路负荷曲线，值班记录摊在桌上。'));
            api.box(0.5, 1.8, 1.6, -10 / 2 + 0.28, 0.9, -7 / 2 + 1.8, 0x7a8288);
            api.collide(-10 / 2 + 0.28, -7 / 2 + 1.8, 0.6, 1.7);
            for (var v = 0; v < 3; v++) for (var c = 0; c < 2; c++) {
              api.box(0.05, 0.34, 0.66, -10 / 2 + 0.55, 0.5 + v * 0.5, -7 / 2 + 1.4 + c * 0.8, 0x626a70);
              api.box(0.03, 0.08, 0.2, -10 / 2 + 0.58, 0.55 + v * 0.5, -7 / 2 + 1.4 + c * 0.8, 0xd8b46a);
            }
            var bx = 10 / 2 - 1.5, bz = -7 / 2 + 1.4;
            api.box(2.0, 0.08, 1.0, bx, 0.35, bz, 0xb89a6a);
            api.box(0.4, 0.14, 0.26, bx - 0.7, 0.44, bz, 0xd8e0e6);
            for (var leg = 0; leg < 4; leg++) api.box(0.06, 0.4, 0.06, bx - 0.9 + (leg % 2) * 1.8, 0.2, bz - 0.4 + Math.floor(leg / 2) * 0.8, 0x5a646c);
            api.collide(bx, bz, 2.2, 1.2);
            api.box(1.2, 0.08, 0.4, -2.6, 0.35, 2.6, 0xa88a5c);
            api.box(0.1, 0.35, 0.36, -3.1, 0.17, 2.6, 0x5a5248); api.box(0.1, 0.35, 0.36, -2.1, 0.17, 2.6, 0x5a5248);
            api.collide(-2.6, 2.6, 1.4, 0.6);
            api.cyl(0.12, 0.12, 0.9, -4.2, 0.45, 2.4, 0x4a6a8a, { seg: 10 });
            api.box(0.06, 0.8, 0.06, -4.2, 0.5, 2.4, 0x2f5a8a);
            api.box(0.07, 0.9, 1.3, 10 / 2 - 0.05, 1.55, 1.6, 0x6a8a9a);
            api.box(0.03, 0.74, 1.12, 10 / 2 - 0.1, 1.55, 1.6, 0xf4f0e0);
            for (var pp = 0; pp < 4; pp++) api.box(0.02, 0.24, 0.22, 10 / 2 - 0.12, 1.66 - (pp % 2) * 0.3, 1.2 + pp * 0.26, pick(r, [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2]));
            api.spot('board', 10 / 2 - 0.9, 1.6, 1.9, '看公告', api.talk('公告栏：夜间巡检每两小时一次，雷雨天气加强值守。'));
            for (var k = 0; k < 2; k++) api.cyl(0.09, 0.09, 0.18, 3.4 + k * 0.3, 0.09, 2.6, pick(r, [0xc23a32, 0x2f5a8a]), 10);
            api.cyl(0.2, 0.16, 0.36, 4.2, 0.19, 1.2, 0x8a6a52, { seg: 12 });
            api.sph(0.28, 4.2, 0.85, 1.2, 0x5a9a50, { sy: 1.2 });
            api.collide(4.2, 1.2, 0.5, 0.5);
          }
        }
      },

      // 11. 居民楼 #5699 —— 家属楼两室一厅
      {
        x: 1008.2, z: -283.3, name: '家属楼 · 5699',
        wall: 0xefe8d8, trim: 0xd8cdb2, frame: 0x5c6b74, door: 0x7a5236,
        rooms: ['e01_familyHall', 'livingSofa', 'bedroom', 'dining'],
        interior: {
          name: '家属楼客厅',
          entry: { x: 0, z: 2.4, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5699);
            api.room(6.4, 6.4, 3.3, { floor: 0xcdd3d3, wall: 0xefe8d8, ceil: 0xf8f6f0 });
            api.exitSpot(0, 6.4 / 2 - 1.0, '推门出去');
            var sx = -1.4, sz = -6.4 / 2 + 1.3;
            api.box(2.4, 0.4, 0.9, sx, 0.23, sz, 0x7a8a9a);
            api.box(2.4, 0.6, 0.18, sx, 0.66, sz - 0.36, 0x6a7a8a);
            api.box(0.2, 0.54, 0.9, sx - 1.1, 0.48, sz, 0x6f7f8f); api.box(0.2, 0.54, 0.9, sx + 1.1, 0.48, sz, 0x6f7f8f);
            api.box(0.5, 0.16, 0.45, sx - 0.65, 0.5, sz, pick(r, [0xd9a7a0, 0x9fb7cf])); api.box(0.5, 0.16, 0.45, sx + 0.65, 0.5, sz, pick(r, [0xd8c48a, 0x9dbfa6]));
            api.collide(sx, sz, 2.6, 1.0);
            api.box(1.2, 0.08, 0.7, sx, 0.42, sz + 1.2, 0xb08a5e);
            api.box(1.0, 0.38, 0.5, sx, 0.19, sz + 1.2, 0x8a6a44);
            api.cyl(0.12, 0.1, 0.26, sx + 0.4, 0.6, sz + 1.1, 0xb0694a, { seg: 12 });
            api.collide(sx, sz + 1.2, 1.3, 0.9);
            api.box(1.6, 0.5, 0.36, -6.4 / 2 + 0.4, 0.25, 0.4, 0x8a6a4a);
            api.box(1.3, 0.8, 0.06, -6.4 / 2 + 0.4, 1.1, 0.25, 0x2a3036);
            api.box(1.16, 0.6, 0.02, -6.4 / 2 + 0.4, 1.1, 0.29, 0x4a6a7a);
            api.collide(-6.4 / 2 + 0.4, 0.4, 1.7, 0.6);
            var dx = 1.6, dz = 1.4;
            api.box(1.5, 0.08, 0.9, dx, 0.76, dz, 0xa87a52);
            for (var lx = -0.6; lx <= 0.6; lx += 1.2) for (var lz = -0.32; lz <= 0.32; lz += 0.64) {
              api.box(0.4, 0.06, 0.4, dx + lx, 0.46, dz + lz, 0x8a6238);
              api.box(0.4, 0.46, 0.06, dx + lx, 0.72, dz + lz - 0.18, 0x7a5430);
            }
            api.collide(dx, dz, 1.9, 1.4);
            api.spot('table', dx, dz, 1.9, '餐桌', api.talk('餐桌上摆着碗筷和一杯热水，墙上挂着全家福。'));
            api.box(0.9, 0.06, 0.7, -2.4, 0.4, 2.4, 0xd9a23a);
            api.box(0.06, 0.4, 0.06, -2.7, 0.2, 2.15, 0x6a6a6a); api.box(0.06, 0.4, 0.06, -2.1, 0.2, 2.15, 0x6a6a6a);
            api.cyl(0.24, 0.19, 0.42, 2.6, 0.23, -2.2, 0x8a6a52, { seg: 12 });
            api.box(0.6, 0.5, 0.6, 2.6, 1.15, -2.2, 0x5a9a50);
            api.collide(2.6, -2.2, 1.0, 0.8);
          }
        }
      },

      // 12. 居民楼 #5635 —— 老式职工家属楼
      {
        x: 943.5, z: -231.2, name: '老式家属楼 · 5635',
        wall: 0xe6dfd0, trim: 0xc2b69e, frame: 0x5c6b74, door: 0x6a5236,
        rooms: ['e01_oldHome', 'livingSofa', 'kitchen', 'storage'],
        interior: {
          name: '老式家属楼',
          entry: { x: 0, z: 2.6, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5635);
            api.room(7.2, 6.6, 3.2, { floor: 0xbcb2a0, wall: 0xe6dfd0, ceil: 0xf2eee2 });
            api.exitSpot(0, 6.6 / 2 - 1.0, '推门出去');
            api.box(0.5, 1.8, 1.4, -7.2 / 2 + 0.3, 0.9, -6.6 / 2 + 1.4, 0x7a6248);
            api.collide(-7.2 / 2 + 0.3, -6.6 / 2 + 1.4, 0.7, 1.6);
            for (var d = 0; d < 2; d++) for (var c = 0; c < 2; c++) {
              api.box(0.05, 0.7, 0.6, -7.2 / 2 + 0.55, 0.5 + d * 0.8, -6.6 / 2 + 0.9 + c * 0.8, 0x62503a);
              api.box(0.03, 0.1, 0.16, -7.2 / 2 + 0.58, 1.0, -6.6 / 2 + 0.9 + c * 0.8, 0xd8b46a);
            }
            var tx = 0.2, tz = -6.6 / 2 + 1.4;
            api.box(1.6, 0.08, 0.9, tx, 0.62, tz, 0x9a7a52);
            api.box(0.12, 0.5, 0.12, tx - 0.6, 0.3, tz - 0.3, 0x5a4a36); api.box(0.12, 0.5, 0.12, tx + 0.6, 0.3, tz - 0.3, 0x5a4a36);
            for (var ch = 0; ch < 2; ch++) api.box(0.42, 0.06, 0.42, tx - 0.6 + ch * 1.2, 0.46, tz + 0.5, pick(r, [0x7a6248, 0x8a7256]));
            api.collide(tx, tz, 1.8, 1.6);
            api.box(1.4, 1.6, 0.36, -7.2 / 2 + 0.6, 0.8, 0.6, 0x8a7256);
            api.collide(-7.2 / 2 + 0.6, 0.6, 1.5, 0.7);
            for (var v = 0; v < 3; v++) api.box(1.2, 0.06, 0.3, -7.2 / 2 + 0.6, 0.3 + v * 0.5, 0.6, 0x725c40);
            var ox = 2.4, oz = 0.8;
            api.cyl(0.22, 0.1, ox - 0.5, 0.05, oz, 0x222222, { seg: 14 }); api.cyl(0.22, 0.1, ox + 0.5, 0.05, oz, 0x222222, { seg: 14 });
            api.box(0.08, 0.7, 0.08, ox, 0.4, oz, 0x4a5258); api.box(0.9, 0.06, 0.06, ox, 0.6, oz, 0x4a5258);
            api.collide(ox, oz, 1.4, 0.6);
            api.spot('oldbike', ox, oz, 1.8, '看看旧车', api.talk('墙角那辆旧自行车，车筐还挂着下班买的青菜。'));
            api.box(1.2, 0.45, 0.4, 1.0, 0.22, 2.6, 0x7a6a4a);
            api.box(0.9, 0.3, 0.3, 1.0, 0.6, 2.6, 0x8a7256);
            api.collide(1.0, 2.6, 1.3, 0.6);
          }
        }
      },

      // 13. 厂房仓库 #5647 —— 变配电室
      {
        x: 985.8, z: -209.2, name: '变配电室 · 5647',
        wall: 0xd6dcd6, trim: 0x96a096, frame: 0x4a5a52, door: 0x3f6a5a,
        rooms: ['e01_switchRoom', 'serverRoom', 'warehouse'],
        interior: {
          name: '变配电室',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5647);
            api.room(11, 7.5, 4.4, { floor: 0x8e968e, wall: 0xd6dcd6, ceil: 0xe6e8e0, skirt: 0x6a7a72 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            api.box(10.4, 0.015, 0.12, 0, 0.03, 1.6, 0xd9b23a);
            for (var row = 0; row < 2; row++) {
              var bx = -3.8 + row * 3.8;
              for (var k = 0; k < 2; k++) {
                var cx = bx - 0.75 + k * 1.5;
                api.box(1.3, 2.1, 0.8, cx, 1.05, -7.5 / 2 + 1.3, pick(r, [0x4a5a50, 0x3f5248]));
                for (var v = 0; v < 5; v++) api.box(1.1, 0.06, 0.04, cx, 0.45 + v * 0.35, -7.5 / 2 + 0.85, 0x2a3a34);
                api.box(0.14, 0.1, 0.03, cx + 0.45, 1.7, -7.5 / 2 + 0.85, pick(r, [0x6fd0a0, 0xffb04a]), { basic: true });
                api.collide(cx, -7.5 / 2 + 1.3, 1.4, 1.0);
              }
            }
            api.box(1.6, 0.9, 1.4, 4.4, 0.45, -7.5 / 2 + 1.8, 0x5a646c);
            api.cyl(0.26, 0.7, 4.4, 1.3, -7.5 / 2 + 1.8, 0x4a5258, { seg: 14 });
            api.collide(4.4, -7.5 / 2 + 1.8, 1.8, 1.6);
            api.box(1.6, 0.09, 0.8, 0, 0.92, 0.2, 0x8a7256);
            api.box(0.7, 0.42, 0.05, 0, 1.3, 0.1, 0x2a3036);
            api.box(0.6, 0.34, 0.02, 0, 1.3, 0.13, 0x6fc09a);
            api.collide(0, 0.2, 1.8, 0.9);
            api.spot('panel', 0, 1.2, 2.0, '巡检柜', api.talk('巡检柜：各路电压电流正常，功率因数 0.96，无接地告警。'));
            api.box(0.6, 2.2, 1.6, -11 / 2 + 0.35, 1.1, -0.6, 0x4f5a52);
            api.collide(-11 / 2 + 0.35, -0.6, 0.8, 1.8);
            api.cyl(0.12, 0.13, 0.5, -4.6, 0.25, 2.6, 0xc23a32, { seg: 12 });
            api.text('变配电室 · 非工作人员禁止入内', 3.2, 0.5, 0, 3.4, -7.5 / 2 + 0.06, 0, { fg: '#2f5a4a', bg: '#f4f0e0' });
            for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.36, -3.6 + l * 3.6, 4.3, 0.5, 0xfff8ea, { basic: true }); api.light(-3.6 + l * 3.6, 3.6, 0.5, 0xfff4e2, 0.7, 18); }
          }
        }
      },

      // 14. 厂房仓库 #5646 —— 材料库
      {
        x: 970.7, z: -209.2, name: '材料库 · 5646',
        wall: 0xd6d6cc, trim: 0x8e9488, frame: 0x44525c, door: 0x5a7a4a,
        rooms: ['e01_materialStore', 'warehouse', 'storage'],
        interior: {
          name: '材料库',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5646);
            api.room(10, 7.5, 4.2, { floor: 0x98948a, wall: 0xd6d6cc, ceil: 0xe8e8de, skirt: 0x6a6e66 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            for (var row = 0; row < 2; row++) {
              var rx = -2.8 + row * 3.4;
              for (var s = 0; s < 3; s++) {
                var sx = rx - 0.9 + s * 0.9;
                api.box(0.7, 1.8, 0.5, sx, 0.9, -7.5 / 2 + 1.4, 0x6a7278);
                for (var v = 0; v < 3; v++) api.box(0.55, 0.3, 0.35, sx, 0.35 + v * 0.5, -7.5 / 2 + 1.4, pick(r, [0xc2a172, 0xd0b284, 0xb99462]));
              }
              api.collide(rx, -7.5 / 2 + 1.4, 3.0, 0.8);
            }
            for (var bar = 0; bar < 4; bar++) {
              api.box(0.12, 1.5, 0.12, -4.2 + bar * 0.3, 0.75, 0.6, 0x5a6268);
              api.box(1.0, 0.06, 0.08, -4.05 + bar * 0.3, 1.5, 0.6, 0x6a7278);
            }
            api.collide(-3.6, 0.6, 1.4, 0.6);
            api.box(0.6, 0.45, 0.6, 2.8, 0.22, 1.6, 0xc2a172);
            api.box(0.5, 0.38, 0.5, 3.4, 0.19, 1.6, 0xd0b284);
            api.cyl(0.22, 0.22, 0.2, 1.6, 0.2, 2.0, 0x8a8a82, { seg: 14 });
            api.collide(1.6, 2.0, 0.5, 0.5);
            api.spot('stock', 0, 0.6, 2.2, '看看材料', api.talk('货架上是型钢、管材和包装件，每垛都贴着入库标签。'));
            api.box(0.6, 1.4, 1.2, 10 / 2 - 0.35, 0.7, 0.6, 0x6a7278);
            api.collide(10 / 2 - 0.35, 0.6, 0.8, 1.4);
            api.text('材料库 · 分类码放', 2.6, 0.5, 0, 3.2, -7.5 / 2 + 0.06, 0, { fg: '#5a6a4a', bg: '#f4f0e0' });
            for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.36, -3.0 + l * 3.0, 4.0, 0.5, 0xfff8ea, { basic: true }); api.light(-3.0 + l * 3.0, 3.3, 0.5, 0xfff4e2, 0.7, 18); }
          }
        }
      },

      // 15. 居民楼 #5695 —— 职工倒班宿舍
      {
        x: 1020, z: -231.2, name: '倒班宿舍 · 5695',
        wall: 0xe9e4d8, trim: 0xc8b89e, frame: 0x5c6b74, door: 0x6a5236,
        rooms: ['e01_workerDorm', 'dorm', 'wardrobe'],
        interior: {
          name: '倒班宿舍',
          entry: { x: 0, z: 2.2, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5695);
            api.room(6.4, 6.4, 3.3, { floor: 0xc2bcac, wall: 0xe9e4d8, ceil: 0xf6f2e8 });
            api.exitSpot(0, 6.4 / 2 - 1.0, '推门出去');
            api.box(0.5, 1.9, 2.2, -6.4 / 2 + 0.28, 0.95, -0.6, pick(r, [0x7a8a94, 0x8a9a8a]));
            api.collide(-6.4 / 2 + 0.28, -0.6, 0.6, 2.3);
            for (var d = 0; d < 3; d++) for (var c = 0; c < 2; c++) {
              api.box(0.05, 0.7, 0.9, -6.4 / 2 + 0.55, 0.55 + d * 0.6, -1.35 + c * 1.5, 0x62727a);
              api.box(0.03, 0.1, 0.16, -6.4 / 2 + 0.58, 1.0, -1.35 + c * 1.5, 0xd8b46a);
            }
            var bx = 6.4 / 2 - 1.3, bz = -6.4 / 2 + 1.3;
            api.box(1.8, 0.08, 0.9, bx, 0.35, bz, 0xb89a6a);
            api.box(1.8, 0.08, 0.9, bx, 1.35, bz, 0xa88a5c);
            api.box(0.35, 0.14, 0.24, bx - 0.55, 0.44, bz, 0xd8e0e6);
            api.box(0.35, 0.14, 0.24, bx - 0.55, 1.44, bz, 0xc8d4dc);
            for (var leg = 0; leg < 4; leg++) api.box(0.06, 1.4, 0.06, bx - 0.85 + (leg % 2) * 1.7, 0.7, bz - 0.38 + Math.floor(leg / 2) * 0.76, 0x5a646c);
            api.collide(bx, bz, 2.0, 1.1);
            for (var k = 0; k < 3; k++) api.cyl(0.1, 0.1, 0.32, -1.6 + k * 0.4, 0.16, -6.4 / 2 + 0.5, pick(r, [0xc23a32, 0x2f5a8a, 0xd9a23a]), 10);
            api.box(1.4, 0.9, 0.06, 0.3, 1.9, -6.4 / 2 + 0.1, 0x6a8a9a);
            api.box(1.24, 0.74, 0.03, 0.3, 1.9, -6.4 / 2 + 0.14, 0xf4f0e0);
            for (var p = 0; p < 4; p++) api.box(0.22, 0.2, 0.02, -0.15 + p * 0.3, 1.9, -6.4 / 2 + 0.16, pick(r, [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2]));
            api.spot('board', 0.3, -6.4 / 2 + 1.2, 1.9, '看排班表', api.talk('排班表：今晚夜班四人，明早七点交接班，被褥都叠好了。'));
            api.box(0.4, 0.06, 0.4, -1.8, 0.4, 1.4, 0x8a6238);
            api.box(0.05, 0.4, 0.05, -1.95, 0.2, 1.25, 0x444444); api.box(0.05, 0.4, 0.05, -1.65, 0.2, 1.25, 0x444444);
            api.cyl(0.1, 0.1, 0.16, -1.4, 0.08, 1.5, 0xd8e0e6, 10);
            api.box(1.0, 0.5, 0.4, -2.2, 0.25, 2.4, 0x7a6a4a);
            api.collide(-2.2, 2.4, 1.1, 0.5);
          }
        }
      },

      // 16. 厂房仓库 #5633 —— 换热站
      {
        x: 975.3, z: -300.3, name: '换热站 · 5633',
        wall: 0xdcd8cc, trim: 0x8a9298, frame: 0x4a5560, door: 0x6a8a7a,
        rooms: ['e01_boilerRoom', 'workshop', 'warehouse'],
        interior: {
          name: '换热站设备间',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5633);
            api.room(12, 7.5, 4.6, { floor: 0x9a968a, wall: 0xdcd8cc, ceil: 0xece8dc, skirt: 0x6a6e66 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            for (var t = 0; t < 2; t++) {
              var tx = -4.4 + t * 2.4;
              api.cyl(0.34, 0.34, 2.7, tx, 1.35, -7.5 / 2 + 1.6, pick(r, [0x6a8a7a, 0x5a7a6e]), { seg: 16 });
              api.cyl(0.36, 0.36, 0.1, tx, 2.7, -7.5 / 2 + 1.6, 0x4a5a52, { seg: 16 });
              api.cyl(0.36, 0.36, 0.1, tx, 0.1, -7.5 / 2 + 1.6, 0x4a5a52, { seg: 16 });
              api.collide(tx, -7.5 / 2 + 1.6, 0.9, 0.9);
            }
            for (var p = 0; p < 2; p++) {
              var px = 4.2, pz = -7.5 / 2 + 1.6 + p * 1.6;
              api.box(1.5, 1.0, 1.3, px, 0.5, pz, 0x7a8288);
              api.cyl(0.26, 0.7, px, 1.3, pz, 0x5a6268, { seg: 14 });
              api.collide(px, pz, 1.8, 1.5);
            }
            api.box(11.4, 0.28, 0.28, 0, 4.3, -7.5 / 2 + 0.6, 0x9aa2a8);
            api.cyl(0.3, 0.3, 0.18, -4.8, 0.6, 2.4, 0x3a444c, { seg: 14, rx: Math.PI / 2 });
            api.box(0.06, 1.0, 0.06, -4.8, 0.6, 2.4, 0x5a646c);
            api.collide(-4.8, 2.4, 0.6, 0.6);
            api.box(1.6, 0.09, 0.8, 0, 0.92, 0.2, 0x8a7256);
            api.box(0.7, 0.42, 0.05, 0, 1.3, 0.1, 0x2a3036);
            api.box(0.6, 0.34, 0.02, 0, 1.3, 0.13, 0x6fc0b0);
            api.collide(0, 0.2, 1.8, 0.9);
            api.spot('panel', 0, 1.2, 2.0, '控制盘', api.talk('控制盘：二次网供水 42℃，回水 36℃，循环泵运行正常。'));
            api.cyl(0.14, 0.15, 0.6, 5.0, 0.3, 2.6, 0xc23a32, { seg: 12 });
            api.text('换热站 · 注意保温防烫', 3.0, 0.5, 0, 3.6, 7.5 / 2 - 0.06, Math.PI, { fg: '#7a5a2a', bg: '#f4f0e0' });
            for (var l = 0; l < 3; l++) { api.box(2.8, 0.06, 0.36, -3.6 + l * 3.6, 4.5, 0.6, 0xfff8ea, { basic: true }); api.light(-3.6 + l * 3.6, 3.8, 0.6, 0xfff4e2, 0.7, 18); }
          }
        }
      },

      // 17. 居民楼 #5634 —— 值班休息家属楼
      {
        x: 989.2, z: -299.9, name: '值班休息楼 · 5634',
        wall: 0xe8e4dc, trim: 0xb8b2a4, frame: 0x5c6b74, door: 0x5a5236,
        rooms: ['e01_restDuty', 'bedroom', 'dutyRoom'],
        interior: {
          name: '值班休息室',
          entry: { x: 0, z: 2.2, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5634);
            api.room(5.4, 6.0, 3.2, { floor: 0xb4aea0, wall: 0xe8e4dc, ceil: 0xf4f0e8 });
            api.exitSpot(0, 6.0 / 2 - 1.0, '推门出去');
            var bx = -1.4, bz = -6.0 / 2 + 1.3;
            api.box(1.8, 0.26, 1.2, bx, 0.2, bz, 0x8a6a4c);
            api.box(1.7, 0.14, 1.1, bx, 0.42, bz, 0xf3eee2);
            api.box(1.7, 0.14, 0.6, bx, 0.52, bz - 0.25, 0x7a8a9a);
            api.box(0.12, 0.75, 1.2, bx - 0.85, 0.5, bz, 0x7a5a3c);
            api.collide(bx, bz, 2.0, 1.4);
            api.box(0.5, 1.7, 1.2, 5.4 / 2 - 0.3, 0.85, -6.0 / 2 + 1.3, 0x7a8288);
            api.collide(5.4 / 2 - 0.3, -6.0 / 2 + 1.3, 0.7, 1.4);
            for (var v = 0; v < 3; v++) api.box(0.05, 0.34, 0.8, 5.4 / 2 - 0.55, 0.5 + v * 0.5, -6.0 / 2 + 1.3, 0x626a70);
            var tx = 0.6, tz = 0.8;
            api.box(1.2, 0.08, 0.6, tx, 0.8, tz, 0x8a6a4a);
            api.box(0.1, 0.7, 0.5, tx - 0.5, 0.4, tz, 0x5a5248); api.box(0.1, 0.7, 0.5, tx + 0.5, 0.4, tz, 0x5a5248);
            api.cyl(0.1, 0.26, tx - 0.2, 0.55, tz, 0xd8e0e6, { seg: 10 });
            api.collide(tx, tz, 1.4, 0.9);
            api.spot('desk', tx, tz, 1.8, '值班桌', api.talk('桌上放着暖壶和值班记录，刚换下来的工服搭在椅背上。'));
            api.box(1.2, 0.7, 0.04, 0, 1.5, -6.0 / 2 + 0.1, 0x6a8a9a);
            api.box(1.04, 0.54, 0.02, 0, 1.5, -6.0 / 2 + 0.14, 0xf4f0e0);
            for (var pp = 0; pp < 3; pp++) api.box(0.2, 0.2, 0.02, -0.3 + pp * 0.3, 1.5, -6.0 / 2 + 0.16, pick(r, [0xe0a0a0, 0xa0c0e0, 0xe0d090]));
            api.box(0.5, 0.06, 0.5, -2.0, 0.35, 2.4, 0xa88a5c);
            api.cyl(0.1, 0.4, -2.0, 0.2, 2.4, 0x4a6a8a, { seg: 10 });
            api.collide(-2.0, 2.4, 0.8, 0.6);
          }
        }
      },

      // 18. 厂房仓库 #5639 —— 钣金车间
      {
        x: 940.9, z: -282.5, name: '钣金车间 · 5639',
        wall: 0xd2cdc2, trim: 0x8a8a82, frame: 0x3a444c, door: 0x8a6a3a,
        rooms: ['e01_sheetMetal', 'workshop', 'warehouse'],
        interior: {
          name: '钣金车间',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5639);
            api.room(12, 7.5, 4.2, { floor: 0x8a867c, wall: 0xd2cdc2, ceil: 0xe4e0d6, skirt: 0x6a6a62 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            for (var w = 0; w < 2; w++) {
              var wx = -2.6 + w * 5.2;
              api.box(2.4, 0.08, 0.8, wx, 0.7, -7.5 / 2 + 1.6, 0x5a6268);
              api.box(0.1, 0.7, 0.1, wx - 1.0, 0.35, -7.5 / 2 + 1.6, 0x4a5258); api.box(0.1, 0.7, 0.1, wx + 1.0, 0.35, -7.5 / 2 + 1.6, 0x4a5258);
              api.collide(wx, -7.5 / 2 + 1.6, 2.6, 1.0);
            }
            for (var g = 0; g < 3; g++) api.cyl(0.12, 0.9, -4.6 + g * 0.4, 0.45, 0.6, pick(r, [0xc23a32, 0x2f6ab0, 0xd9a23a]), 12);
            api.collide(-4.2, 0.6, 1.4, 0.6);
            api.box(1.0, 1.6, 0.36, -12 / 2 + 0.4, 0.8, 0.6, 0x6a7278);
            api.collide(-12 / 2 + 0.4, 0.6, 1.2, 0.7);
            for (var v = 0; v < 3; v++) api.box(0.8, 0.06, 0.3, -12 / 2 + 0.4, 0.3 + v * 0.5, 0.6, 0x525a60);
            api.box(1.6, 0.06, 1.0, 3.6, 0.2, 1.6, 0x7a8288);
            for (var sh = 0; sh < 3; sh++) api.box(0.4, 0.5, 0.05, 3.0 + sh * 0.5, 0.45, 1.6, pick(r, [0x9aa2a8, 0x8a9298, 0xa4aab0]));
            api.collide(3.6, 1.6, 1.8, 1.2);
            api.spot('bench', -2.6, -7.5 / 2 + 1.6, 2.0, '工作台', api.talk('工作台上摊着折弯的钣金和卷尺，边角料堆在脚边。'));
            api.cyl(0.12, 0.13, 0.5, -5.2, 0.25, 2.6, 0xc23a32, { seg: 12 });
            api.box(11.4, 0.015, 0.12, 0, 0.03, 1.6, 0xd9b23a);
            for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.36, -3.6 + l * 3.6, 4.0, 0.5, 0xfff8ea, { basic: true }); api.light(-3.6 + l * 3.6, 3.3, 0.5, 0xfff0d0, 0.8, 18); }
          }
        }
      },

      // 19. 厂房仓库 #5645 —— 工具备件库
      {
        x: 956.7, z: -208.3, name: '备件库 · 5645',
        wall: 0xd6d2c8, trim: 0x94908a, frame: 0x44525c, door: 0x5a7a6a,
        rooms: ['e01_spareStore', 'warehouse', 'workshop'],
        interior: {
          name: '工具备件库',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5645);
            api.room(10, 7.5, 4.2, { floor: 0x94908a, wall: 0xd6d2c8, ceil: 0xe8e4dc, skirt: 0x6a6e66 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            for (var row = 0; row < 2; row++) {
              var rx = -2.8 + row * 3.4;
              for (var s = 0; s < 3; s++) {
                var sx = rx - 0.9 + s * 0.9;
                api.box(0.6, 1.7, 0.5, sx, 0.85, -7.5 / 2 + 1.4, 0x626a70);
                api.box(0.4, 0.26, 0.3, sx, 0.35, -7.5 / 2 + 1.4, pick(r, [0x8a8a82, 0x7a7a72, 0x9a9a90]));
                api.box(0.4, 0.22, 0.3, sx, 0.95, -7.5 / 2 + 1.4, pick(r, [0x8a8a82, 0x7a7a72, 0x9a9a90]));
              }
              api.collide(rx, -7.5 / 2 + 1.4, 3.0, 0.8);
            }
            var tx = 0.6, tz = 0.8;
            api.box(1.4, 0.08, 0.7, tx, 0.85, tz, 0x8a7256);
            api.box(0.1, 0.85, 0.6, tx - 0.6, 0.42, tz, 0x5a5a58); api.box(0.1, 0.85, 0.6, tx + 0.6, 0.42, tz, 0x5a5a58);
            api.box(0.3, 0.3, 0.2, tx - 0.3, 0.3, tz, 0xc2a172);
            api.collide(tx, tz, 1.6, 0.9);
            api.spot('bench', tx, tz, 2.0, '工作台', api.talk('工作台上是分类好的轴承、螺栓和密封圈，零件盒贴着编号。'));
            api.box(0.6, 1.5, 1.2, 10 / 2 - 0.35, 0.75, 0.6, 0x6a7278);
            api.collide(10 / 2 - 0.35, 0.6, 0.8, 1.4);
            api.box(0.55, 0.4, 0.55, -3.6, 0.2, 1.8, 0xc2a172);
            api.box(0.45, 0.34, 0.45, -3.0, 0.17, 1.8, 0xd0b284);
            api.collide(-3.3, 1.8, 1.2, 0.8);
            api.text('备件库 · 账物相符', 2.6, 0.5, 0, 3.2, -7.5 / 2 + 0.06, 0, { fg: '#5a6a5a', bg: '#f4f0e0' });
            for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.36, -3.0 + l * 3.0, 4.0, 0.5, 0xfff8ea, { basic: true }); api.light(-3.0 + l * 3.0, 3.3, 0.5, 0xfff4e2, 0.7, 18); }
          }
        }
      },

      // 20. 厂房仓库 #5632 —— 物料周转仓
      {
        x: 957.6, z: -300.3, name: '周转仓 · 5632',
        wall: 0xe2ded2, trim: 0x9a9284, frame: 0x4a5560, door: 0x7a6a3a,
        rooms: ['e01_transitStore', 'warehouse', 'storage'],
        interior: {
          name: '物料周转仓',
          entry: { x: 0, z: 3.0, y: 0.1, ry: Math.PI },
          build: function (spec, api) {
            var r = rng(api.seed || 5632);
            api.room(11, 7.5, 4.2, { floor: 0xa49e90, wall: 0xe2ded2, ceil: 0xf0ece2, skirt: 0x7a7466 });
            api.exitSpot(0, 7.5 / 2 - 1.0, '推门出去');
            for (var pl = 0; pl < 3; pl++) api.box(1.4, 0.13, 1.1, -3.4, 0.08 + pl * 0.15, -7.5 / 2 + 1.4, pl % 2 ? 0xb89a6a : 0xa88a5c);
            api.collide(-3.4, -7.5 / 2 + 1.4, 1.6, 1.3);
            for (var cx = 0; cx < 2; cx++) {
              var cxx = 0.4 + cx * 2.0, czz = 0.6;
              api.box(0.9, 0.08, 1.2, cxx, 0.7, czz, 0x8a9298);
              api.box(0.06, 0.7, 1.1, cxx - 0.4, 0.35, czz, 0x5a6268);
              for (var wh = 0; wh < 2; wh++) api.cyl(0.1, 0.1, 0.06, cxx - 0.3, 0.1, czz - 0.4 + wh * 0.8, 0x222222, { seg: 10, rx: Math.PI / 2 });
              api.collide(cxx, czz, 1.1, 1.3);
            }
            api.box(0.6, 0.45, 0.6, -1.6, 0.22, 1.6, 0xc2a172);
            api.box(0.5, 0.38, 0.5, -0.9, 0.19, 1.6, 0xd0b284);
            api.box(0.55, 0.4, 0.55, -1.25, 0.6, 1.6, 0xb99462);
            api.collide(-1.25, 1.6, 1.6, 1.0);
            api.box(1.6, 1.5, 0.36, 11 / 2 - 0.4, 0.75, -7.5 / 2 + 1.4, 0x6a7278);
            api.collide(11 / 2 - 0.4, -7.5 / 2 + 1.4, 1.0, 0.8);
            for (var v = 0; v < 3; v++) api.box(1.4, 0.06, 0.3, 11 / 2 - 0.4, 0.3 + v * 0.45, -7.5 / 2 + 1.4, 0x525a60);
            api.spot('trolley', 0.4, 0.6, 2.0, '周转车', api.talk('周转车等着拉货，箱上贴着去向片区和收货单号。'));
            api.text('周转仓 · 随到随走', 2.6, 0.5, 0, 3.2, 7.5 / 2 - 0.06, Math.PI, { fg: '#7a6a3a', bg: '#f4f0e0' });
            for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.36, -3.0 + l * 3.0, 4.0, 0.5, 0xfff8ea, { basic: true }); api.light(-3.0 + l * 3.0, 3.3, 0.5, 0xfff4e2, 0.7, 18); }
          }
        }
      }
    ]
  });
})();
