/* 小方趣生活 · 城市公共设施（civic.js）
 * 方岛市民服务中心 / 方岛食品厂 / 老街菜市场 / 方岛大饭店
 * 都是真建筑：有门厅、玻璃幕墙、雨棚、台阶、烟囱、摊位与碰撞，也登记进地图 POI。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var C = { built: false };
  XF.world.civic = C;

  var Mx = null;
  function mats() {
    if (Mx) return Mx;
    Mx = {
      wall: new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.82 }),
      wall2: new THREE.MeshStandardMaterial({ color: 0xd9d3c4, roughness: 0.86 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x3a4248, roughness: 0.55, metalness: 0.2 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x9aa6ac, roughness: 0.42, metalness: 0.55 }),
      roof: new THREE.MeshStandardMaterial({ color: 0x6b5140, roughness: 0.85 }),
      red: new THREE.MeshStandardMaterial({ color: 0xb8453a, roughness: 0.7 }),
      awning: new THREE.MeshStandardMaterial({ color: 0xe0a33c, roughness: 0.8 }),
      door: new THREE.MeshStandardMaterial({ color: 0x7a5a3e, roughness: 0.6 }),
      glass: XF.world.glass.mat('pane')
    };
    return Mx;
  }
  function bx(g, w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); g.add(m); return m; }
  function cyl(g, rt, rb, h, x, y, z, mat, seg) { var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat); m.position.set(x, y + h / 2, z); g.add(m); return m; }
  function sign(g, text, sub, x, y, z, w, h, ry, bg, fg) {
    var t = XF.world.mats.textTexture(text, { w: 512, h: 96, bg: bg || '#123a4e', fg: fg || '#f2fbff', size: 52 });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m);
    if (sub) {
      var t2 = XF.world.mats.textTexture(sub, { w: 512, h: 64, bg: 'rgba(0,0,0,0)', fg: '#cfe9f0', size: 30 });
      var m2 = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, h * 0.55), new THREE.MeshBasicMaterial({ map: t2, transparent: true, toneMapped: false }));
      m2.position.set(x, y - h * 0.72, z); m2.rotation.y = ry || 0; g.add(m2);
    }
  }
  function pad(x0, x1, z0, z1, y) { XF.world.addPad(x0, x1, z0, z1, y, 'civic'); }
  function box(x, z, w, d, y0, y1) { XF.world.addBox(x, z, w, d, y0, y1, 'civic'); }

  function buildCivicHall(root) {
    var g = new THREE.Group(); root.add(g);
    var x = -292, z = 688, w = 56, d = 42, h = 13, y0 = 0.16;
    var mt = mats();
    // 台阶 + 入口平台
    for (var i = 0; i < 5; i++) {
      var sh = 0.16 + i * 0.16;
      bx(g, 30 - i * 1.4, 0.16, 1.6, x, y0 + i * 0.16, z + d / 2 + 3.2 - i * 1.2, mt.wall2);
    }
    bx(g, 64, 0.4, 52, x, y0, z, mt.wall2);
    pad(x - 32, x + 32, z - 26, z + 26, y0 + 0.4);
    // 主体 + 玻璃幕墙
    bx(g, w, h, d, x, y0 + 0.4, z, mt.wall);
    bx(g, w - 6, h - 4.2, 0.3, x, y0 + 2.6, z + d / 2 + 0.18, mt.glass);
    for (var c = 0; c < 6; c++) {
      bx(g, 1.0, h - 1.2, 1.0, x - w / 2 + 2 + c * (w - 4) / 5, y0 + 0.4, z + d / 2 + 1.9, mt.wall2);
    }
    // 大屋檐
    bx(g, w + 8, 0.7, d + 7, x, y0 + 0.4 + h, z, mt.wall2);
    bx(g, w + 5, 1.4, 0.5, x, y0 + h - 0.4, z + d / 2 + 3.0, mt.metal);
    // 国徽位置（简化红底金章）
    bx(g, 2.6, 2.6, 0.2, x, y0 + h - 3.6, z + d / 2 + 0.35, mt.red);
    // 门 + 两侧玻璃门洞
    bx(g, 4.2, 4.0, 0.35, x, y0 + 0.4, z + d / 2 + 0.25, mt.door);
    bx(g, 1.4, 4.0, 0.3, x - 4.4, y0 + 0.4, z + d / 2 + 0.26, mt.glass);
    bx(g, 1.4, 4.0, 0.3, x + 4.4, y0 + 0.4, z + d / 2 + 0.26, mt.glass);
    sign(g, '方岛市民服务中心', '政务大厅 · 社保 · 户籍 · 出入境', x, y0 + h - 1.6, z + d / 2 + 3.35, 22, 3.2, 0, '#0f4a63');
    // 旗杆
    for (var f = 0; f < 3; f++) {
      cyl(g, 0.07, 0.09, 12, x - 10 + f * 10, y0 + 0.4, z + d / 2 + 9, mt.metal, 8);
      bx(g, 2.4, 1.5, 0.06, x - 10 + f * 10 + 1.25, y0 + 11.4, z + d / 2 + 9, f === 1 ? mt.red : mt.red);
    }
    // 两侧花坛
    bx(g, 10, 0.5, 3, x - 20, y0 + 0.4, z + d / 2 + 4, mt.wall2);
    bx(g, 10, 0.7, 3, x + 20, y0 + 0.4, z + d / 2 + 4, mt.wall2);
    box(x, z, w + 2, d + 2, y0, y0 + h + 1);
    // 门厅可进（内部大堂简单挑空）
    C.poi('civic_hall', '方岛市民服务中心', '政务大厅 · 办事窗口 · 自助机', '市中心', x, z, 46, 'landmark',
      '挑高的大厅里排着办事窗口，取号机滴滴响。玻璃幕墙外就是市民广场，晚上有人跳舞。');
  }

  function buildFactory(root) {
    var g = new THREE.Group(); root.add(g);
    var x = 1125, z = -695, w = 78, d = 56, y0 = 0.16;
    var mt = mats();
    bx(g, w + 10, 0.3, d + 8, x, y0, z, mt.wall2);
    pad(x - (w + 10) / 2, x + (w + 10) / 2, z - (d + 8) / 2, z + (d + 8) / 2, y0 + 0.3);
    // 主车间
    bx(g, w, 9, d, x, y0 + 0.3, z, mt.wall);
    // 锯齿屋顶
    for (var i = 0; i < 7; i++) {
      var rx = x - w / 2 + 5.5 + i * 11;
      bx(g, 11, 0.5, d, rx, y0 + 9.3, z, mt.metal);
      bx(g, 9, 2.4, 0.35, rx, y0 + 9.4, z + d / 2 - 0.4, mt.wall2);
    }
    // 玻璃带窗
    bx(g, w - 6, 2.2, 0.25, x, y0 + 5.4, z + d / 2 + 0.16, mt.glass);
    bx(g, w - 6, 2.2, 0.25, x, y0 + 5.4, z - d / 2 - 0.16, mt.glass);
    // 大门 + 卸货平台
    bx(g, 10, 5.4, 0.4, x - 20, y0 + 0.3, z + d / 2 + 0.2, mt.dark);
    bx(g, 18, 0.7, 4, x - 20, y0 + 0.3, z + d / 2 + 2.3, mt.metal);
    // 烟囱
    cyl(g, 2.0, 2.8, 30, x + 28, y0 + 0.3, z - 16, mt.wall2, 14);
    cyl(g, 2.15, 2.15, 1.2, x + 28, y0 + 30, z - 16, mt.red, 14);
    // 储料罐
    for (var s = 0; s < 3; s++) cyl(g, 3.2, 3.2, 8.5, x - 26 + s * 8, y0 + 0.3, z - 32, mt.metal, 14);
    sign(g, '方岛食品厂', '鱼丸 · 鱼糕 · 海味罐头', x, y0 + 11.6, z + d / 2 + 0.6, 20, 2.8, 0, '#5a2a16', '#ffe9c4');
    box(x, z, w + 2, d + 2, y0, y0 + 10.5);
    C.poi('factory', '方岛食品厂', '鱼丸 · 鱼糕 · 罐头生产线', '东岸', x, z, 52, 'landmark',
      '海边老食品厂，烟囱冒着白汽，空气里是鱼丸和高汤的味道。卸货口的叉车来来回回。');
  }

  function buildMarket(root) {
    var g = new THREE.Group(); root.add(g);
    var x = 183, z = 328, w = 62, d = 48, y0 = 0.16;
    var mt = mats();
    bx(g, w + 6, 0.25, d + 6, x, y0, z, mt.wall2);
    pad(x - (w + 6) / 2, x + (w + 6) / 2, z - (d + 6) / 2, z + (d + 6) / 2, y0 + 0.25);
    // 市场大棚：柱子 + 坡屋顶
    for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) {
      bx(g, 0.4, 6.2, 0.4, x - w / 2 + 2 + i * (w - 4) / 3, y0 + 0.25, z - d / 2 + 2 + j * (d - 4) / 2, mt.metal);
    }
    bx(g, w + 4, 0.8, d + 4, x, y0 + 6.4, z, mt.wall2);
    bx(g, w + 6, 0.5, d + 6, x, y0 + 7.2, z, mt.awning);
    // 摊位：两排，彩色雨棚 + 台面 + 菜筐
    for (var t = 0; t < 8; t++) {
      var sx = x - w / 2 + 6 + (t % 4) * 14, sz = z - 8 + Math.floor(t / 4) * 14;
      bx(g, 5.2, 0.9, 2.1, sx, y0 + 0.25, sz, mt.wall2);
      bx(g, 5.6, 0.1, 2.5, sx, y0 + 1.15, sz, [mt.red, mt.awning, mt.metal, mt.red][t % 4]);
      bx(g, 1.6, 0.5, 1.0, sx - 1.2, y0 + 1.2, sz, mt.roof);
      bx(g, 1.4, 0.4, 0.9, sx + 1.1, y0 + 1.2, sz, mt.red);
    }
    sign(g, '老街菜市场', '海鲜 · 蔬菜 · 熟食 · 早点', x, y0 + 8.6, z + d / 2 + 3.1, 22, 2.8, 0, '#6a3d12', '#fff2cf');
    box(x, z, w, d, y0, y0 + 7.6);
    C.poi('market', '老街菜市场', '海鲜 · 蔬菜 · 熟食 · 早点', '老城区', x, z, 40, 'shop',
      '塑料棚下是此起彼伏的吆喝声，鱼摊的冰上铺着带鱼，菜摊的水雾里全是青菜味。');
  }

  function buildHotel(root) {
    var g = new THREE.Group(); root.add(g);
    var x = 363, z = 668, w = 46, d = 38, y0 = 0.16;
    var mt = mats();
    bx(g, w + 8, 0.4, d + 8, x, y0, z, mt.wall2);
    pad(x - (w + 8) / 2, x + (w + 8) / 2, z - (d + 8) / 2, z + (d + 8) / 2, y0 + 0.4);
    // 四层，层层退台 + 玻璃阳台
    for (var f = 0; f < 5; f++) {
      var fw = w - f * 2.2, fd = d - f * 1.8;
      bx(g, fw, 3.2, fd, x, y0 + 0.4 + f * 3.2, z, f % 2 ? mt.wall : mt.wall2);
      bx(g, fw + 1.2, 0.28, fd + 1.2, x, y0 + 0.4 + (f + 1) * 3.2, z, mt.wall2);
      // 阳台玻璃栏板
      bx(g, fw - 4, 1.0, 0.12, x, y0 + 0.4 + f * 3.2 + 1.2, z + fd / 2 + 0.72, mt.glass);
      for (var win = 0; win < 4; win++) {
        bx(g, 2.4, 2.0, 0.12, x - fw / 2 + 3 + win * (fw - 6) / 3, y0 + 0.4 + f * 3.2 + 0.5, z + fd / 2 + 0.06, mt.glass);
      }
    }
    // 入口雨棚
    bx(g, 16, 0.4, 7, x, y0 + 4.2, z + d / 2 + 4.5, mt.wall2);
    for (var p = 0; p < 4; p++) bx(g, 0.5, 4.2, 0.5, x - 7 + p * 4.7, y0 + 0.4, z + d / 2 + 7.6, mt.wall2);
    bx(g, 5.6, 3.2, 0.3, x, y0 + 0.4, z + d / 2 + 0.2, mt.glass);
    sign(g, '方岛大饭店', '中餐 · 婚宴 · 海景客房', x, y0 + 17.2, z + d / 2 + 1.0, 20, 2.8, 0, '#4a1f16', '#ffe6b0');
    box(x, z, w, d, y0, y0 + 17);
    C.poi('hotel_big', '方岛大饭店', '中餐 · 婚宴 · 海景客房', '市中心', x, z, 42, 'shop',
      '方岛最气派的饭店：水晶灯、旋转门、门口穿制服的门童，二楼包间看得到海。');
  }

  // 岗厦北式大型空铁枢纽：中心区站上方加一座无柱感玻璃穹顶（不动机务，只加建筑）
  function buildHub(root) {
    var g = new THREE.Group(); root.add(g);
    var x = -60, z = 30, y0 = 0.16;
    var mt = mats();
    var glass2 = XF.world.glass.mat('pane');
    var steel = new THREE.MeshStandardMaterial({ color: 0xd7dde2, roughness: 0.35, metalness: 0.65 });
    // 枢纽前广场（浅灰石材，替代生硬的绿地）
    var stone = new THREE.MeshStandardMaterial({ color: 0xd9d7cf, roughness: 0.85 });
    bx(g, 60, 0.05, 60, x, 0.18, z, stone);
    pad(x - 30, x + 30, z - 30, z + 30, 0.24);
    // 南向进站大道：把车站和城市街道接起来，避免一大片空绿地
    bx(g, 24, 0.24, 74, x, 0, z + 66, stone);
    pad(x - 12, x + 12, z + 29, z + 103, 0.24);
    // 大道两侧行道树 + 树池
    var trunkM = new THREE.MeshStandardMaterial({ color: 0x6b4f36, roughness: 0.9 });
    var leafM = new THREE.MeshStandardMaterial({ color: 0x3f7a42, roughness: 0.88 });
    var wmM = new THREE.MeshStandardMaterial({ color: 0xbdb8ab, roughness: 0.9 });
    for (var ti = 0; ti < 6; ti++) {
      var tz = z + 40 + ti * 11;
      [-16, 16].forEach(function (ox) {
        var tx = x + ox;
        bx(g, 2.2, 0.22, 2.2, tx, 0.24, tz, wmM);
        cyl(g, 0.16, 0.22, 2.9, tx, 0.2, tz, trunkM, 7);
        var leaf = new THREE.Mesh(new THREE.SphereGeometry(1.45, 8, 6), leafM);
        leaf.position.set(tx, 4.0, tz); leaf.scale.y = 1.18; g.add(leaf);
        box(tx, tz, 0.44, 0.44, 0, 3.2);
      });
    }
    // 广场花坛/长椅
    for (var pi = 0; pi < 4; pi++) {
      var px = x + (pi < 2 ? -22 : 22), pz = z + (pi % 2 ? -22 : 22);
      bx(g, 6, 0.5, 6, px, 0.23, pz, mt.wall2);
      bx(g, 5.2, 0.35, 5.2, px, 0.55, pz, new THREE.MeshStandardMaterial({ color: 0x4d7a3e, roughness: 0.95 }));
      box(px, pz, 6, 6, 0, 0.9);
    }
    // 8 根外圈立柱
    var cols = [[-26, -26], [26, -26], [-26, 26], [26, 26], [0, -27], [0, 27], [-27, 0], [27, 0]];
    cols.forEach(function (c) {
      cyl(g, 0.62, 0.78, 26, x + c[0], y0, z + c[1], steel, 10);
    });
    // 环形钢梁
    bx(g, 56, 0.8, 0.8, x, y0 + 25.2, z - 26, steel);
    bx(g, 56, 0.8, 0.8, x, y0 + 25.2, z + 26, steel);
    bx(g, 0.8, 0.8, 56, x - 26, y0 + 25.2, z, steel);
    bx(g, 0.8, 0.8, 56, x + 26, y0 + 25.2, z, steel);
    // 十字形玻璃采光顶（中间留空给穹顶）
    bx(g, 55, 0.16, 17, x, y0 + 26.3, z - 17.5, glass2);
    bx(g, 55, 0.16, 17, x, y0 + 26.3, z + 17.5, glass2);
    bx(g, 17, 0.16, 17, x - 17.5, y0 + 26.3, z, glass2);
    bx(g, 17, 0.16, 17, x + 17.5, y0 + 26.3, z, glass2);
    // 中央玻璃穹顶（半球压扁）
    var dome = new THREE.Mesh(new THREE.SphereGeometry(15, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass2);
    dome.position.set(x, y0 + 26.3, z); dome.scale.y = 0.55; g.add(dome);
    // 穹顶钢肋
    for (var r = 0; r < 8; r++) {
      var ang = r / 8 * Math.PI * 2;
      var rib = new THREE.Mesh(new THREE.TorusGeometry(15, 0.12, 5, 18, Math.PI / 2), steel);
      rib.position.set(x, y0 + 26.3, z);
      rib.rotation.set(0, ang, 0);
      rib.rotation.z = 0; rib.rotation.x = Math.PI / 2; rib.rotation.y = ang;
      // 简化：竖直半圆肋条
      rib.rotation.set(Math.PI / 2, ang, 0);
      g.add(rib);
    }
    // 站名牌（面向南侧）
    sign(g, '岗厦北 · 方岛中央空铁枢纽', '环岛线 / 滨海线 / 真空管道线 换乘', x, y0 + 19.6, z + 30.6, 30, 3.4, 0, '#0b3f56');
    var sm = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.6), new THREE.MeshBasicMaterial({ map: XF.world.mats.textTexture('岗厦北', { w: 512, h: 96, bg: '#0d4f68', fg: '#f2fdff', size: 66 }), toneMapped: false }));
    sm.position.set(x, y0 + 24.0, z + 30.3); g.add(sm);
    // 地面换乘大厅雨棚（低层玻璃）
    bx(g, 34, 0.3, 10, x, y0 + 4.6, z + 18, glass2);
    for (var k = 0; k < 6; k++) cyl(g, 0.18, 0.2, 4.6, x - 15 + k * 6, y0, z + 22.5, steel, 8);
    C.poi('hub', '岗厦北 · 方岛中央空铁枢纽', '三线换乘 · 玻璃穹顶站厅', '市中心', x, z, 58, 'landmark',
      '巨大十字玻璃穹顶压在三层站台上，换乘通道像机场一样长；广播里同时报着环岛线、滨海线和真空管道线的班次。');
  }

  C.poi = function (id, name, sub, area, x, z, r, kind, desc) {
    try {
      if (!XF.data || !XF.data.pois) return;
      for (var i = 0; i < XF.data.pois.length; i++) if (XF.data.pois[i].id === id) return;
      XF.data.pois.push({ id: id, name: name, sub: sub, area: area, x: x, z: z, r: r || 30, kind: kind || 'landmark', desc: desc || '' });
    } catch (e) { }
  };

  C.update = function () {
    var E = XF.engine;
    if (!E || !E.scene || C.built) return;
    C.built = true;
    var root = new THREE.Group(); root.name = 'civic'; E.scene.add(root);
    try { buildCivicHall(root); } catch (e1) { console.error('[civic] hall', e1); }
    try { buildFactory(root); } catch (e2) { console.error('[civic] factory', e2); }
    try { buildMarket(root); } catch (e3) { console.error('[civic] market', e3); }
    try { buildHotel(root); } catch (e4) { console.error('[civic] hotel', e4); }
    try { buildHub(root); } catch (e5) { console.error('[civic] hub', e5); }
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function () { C.update(); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function () { C.update(); }); }, 0);
})();
