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
      glass: XF.world.glass.mat('pane'),
      wood: new THREE.MeshStandardMaterial({ color: 0x9a6a3c, roughness: 0.72 }),
      woodD: new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.78 }),
      woodL: new THREE.MeshStandardMaterial({ color: 0xc08a52, roughness: 0.7 }),
      roofT: new THREE.MeshStandardMaterial({ color: 0x7a3a2a, roughness: 0.85 }),
      warm: new THREE.MeshBasicMaterial({ color: 0xffd890 }),
      stone: new THREE.MeshStandardMaterial({ color: 0xcfc6b2, roughness: 0.9 }),
      stoneD: new THREE.MeshStandardMaterial({ color: 0x8f8a7c, roughness: 0.9 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.35, metalness: 0.55 }),
      carpet: new THREE.MeshStandardMaterial({ color: 0x9a2a22, roughness: 0.9 })
    };
    return Mx;
  }
  function bx(g, w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); g.add(m); return m; }
  // R74：通用墙面材质变体（砖红/米黄瓷砖/水刷石灰绿/浅灰水磨石）——相邻建筑用 variantFor(x,z) 按坐标取不同色
  var _wallVars = null;
  function wallVariants() {
    if (_wallVars) return _wallVars;
    _wallVars = [
      new THREE.MeshStandardMaterial({ color: 0xc8a88a, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: 0xd8c8a8, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: 0xb8c0b4, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0xd0ccc4, roughness: 0.86 })
    ];
    return _wallVars;
  }
  function variantFor(x, z) { return wallVariants()[Math.abs(Math.round(x * 7 + z * 13)) % 4]; }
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

  // R74：NPC（摊主/门童/游客）——与玩家同一套 FangActor 建模，蓝色系 + 帽子/配色变体
  function person(g, x, y, z, ry, opt) {
    opt = opt || {};
    var pal = [0x18c4e8, 0x24b2e2, 0x3cc2ec, 0x1aa6d6, 0x2fbce8, 0x14b0e0, 0x40c6ee, 0x28b8e4];
    var col = opt.color || pal[Math.abs(Math.round(x * 17 + z * 7 + (ry || 0) * 11)) % pal.length];
    var prof = { name: opt.name || '方族居民', color: col, scale: opt.s || 1 };
    if (opt.cap) { prof.acc = 'cap'; prof.accColor = opt.capColor || 0xeef4f8; }
    var a = new XF.actors.FangActor(prof);
    a.group.position.set(x, y, z);
    a.group.rotation.y = ry || 0;
    g.add(a.group);
    return a.group;
  }
  // R74：蒸汽/雾气 sprite（海鲜摊冰台、早点摊蒸笼用）
  function steamSpr(g, x, y, z, s, op) {
    if (!steamSpr.tex) {
      var c = document.createElement('canvas'); c.width = c.height = 64;
      var cx = c.getContext('2d');
      var gr = cx.createRadialGradient(32, 32, 4, 32, 32, 30);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
      steamSpr.tex = new THREE.CanvasTexture(c);
    }
    var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamSpr.tex, transparent: true, opacity: op || 0.45, depthWrite: false }));
    m.position.set(x, y, z); m.scale.set(s, s, 1); g.add(m);
    return m;
  }

  function buildCivicHall(root) {
    var g = new THREE.Group(); root.add(g);
    var x = -292, z = 688, w = 56, d = 42, h = 13, y0 = 0.16;
    var mt = mats();
    // 台阶 + 入口平台
    for (var i = 0; i < 5; i++) {
      var sh = 0.16 + i * 0.16;
      bx(g, 30 - i * 1.4, 0.16, 1.6, x, y0 + i * 0.16, z + d / 2 + 3.2 - i * 1.2, mt.wall2);
    }
    // R74：台阶铜扶手 + 东侧无障碍坡道
    for (var hr = 0; hr < 2; hr++) {
      var hx0 = x + (hr ? 15.4 : -15.4);
      bx(g, 0.12, 1.0, 7.4, hx0, y0 + 0.7, z + d / 2 + 2.4, mt.brass);
      bx(g, 0.16, 0.12, 7.4, hx0, y0 + 1.2, z + d / 2 + 2.4, mt.brass);
    }
    var ramp = bx(g, 2.4, 0.14, 9.2, x + 19.5, y0 + 0.45, z + d / 2 + 3.6, mt.stone, false);
    ramp.rotation.x = 0.09;
    bx(g, 0.1, 0.9, 9.2, x + 20.9, y0 + 0.7, z + d / 2 + 3.6, mt.metal, false);
    bx(g, 0.1, 0.9, 9.2, x + 18.1, y0 + 0.7, z + d / 2 + 3.6, mt.metal, false);
    bx(g, 30, 0.16, 1.6, x, y0 + 0.8, z + d / 2 - 2.2, mt.wall2);
    bx(g, 64, 0.4, 52, x, y0, z, mt.wall2);
    pad(x - 32, x + 32, z - 26, z + 26, y0 + 0.4);
    // 主体 + 玻璃幕墙
    bx(g, w, h, d, x, y0 + 0.4, z, mt.wall);
    bx(g, w - 6, h - 4.2, 0.3, x, y0 + 2.6, z + d / 2 + 0.18, mt.glass);
    // R74：幕墙竖向分格（深色窗梃）+ 横向层间梁
    for (var mu = 0; mu < 13; mu++) bx(g, 0.14, h - 4.2, 0.16, x - (w - 6) / 2 + mu * (w - 6) / 12, y0 + 2.6, z + d / 2 + 0.42, mt.dark, false);
    bx(g, w - 6, 0.16, 0.16, x, y0 + 4.6, z + d / 2 + 0.42, mt.dark, false);
    bx(g, w - 6, 0.16, 0.16, x, y0 + 2.6, z + d / 2 + 0.42, mt.dark, false);
    for (var c = 0; c < 6; c++) {
      bx(g, 1.0, h - 1.2, 1.0, x - w / 2 + 2 + c * (w - 4) / 5, y0 + 0.4, z + d / 2 + 1.9, mt.wall2);
    }
    // 大屋檐
    bx(g, w + 8, 0.7, d + 7, x, y0 + 0.4 + h, z, mt.wall2);
    bx(g, w + 5, 1.4, 0.5, x, y0 + h - 0.4, z + d / 2 + 3.0, mt.metal);
    // 国徽位置（简化红底金章）
    bx(g, 2.6, 2.6, 0.2, x, y0 + h - 3.6, z + d / 2 + 0.35, mt.red);
    // 入口门廊：深色石材门套 + 木框玻璃双开门 + 铜拉手 + 门楣
    var fz = z + d / 2;
    bx(g, 8.2, 0.5, 1.2, x, y0 + 4.3, fz + 0.5, mt.dark);
    bx(g, 0.62, 4.3, 1.2, x - 3.8, y0 + 0.4, fz + 0.5, mt.dark);
    bx(g, 0.62, 4.3, 1.2, x + 3.8, y0 + 0.4, fz + 0.5, mt.dark);
    bx(g, 7.0, 0.2, 0.9, x, y0 + 3.98, fz + 0.48, mt.brass);
    for (var dl = 0; dl < 2; dl++) {
      var dx0 = x + (dl ? 0.84 : -0.84);
      bx(g, 0.14, 3.5, 0.18, dx0 - 0.74, y0 + 0.4, fz + 0.32, mt.woodD);
      bx(g, 0.14, 3.5, 0.18, dx0 + 0.74, y0 + 0.4, fz + 0.32, mt.woodD);
      bx(g, 1.62, 0.18, 0.18, dx0, y0 + 3.72, fz + 0.32, mt.woodD);
      bx(g, 1.62, 0.24, 0.18, dx0, y0 + 0.4, fz + 0.32, mt.woodD);
      bx(g, 1.34, 3.3, 0.08, dx0, y0 + 0.64, fz + 0.3, mt.warm);
      bx(g, 0.07, 3.3, 0.12, dx0, y0 + 0.64, fz + 0.36, mt.woodD);
      bx(g, 1.34, 0.08, 0.12, dx0, y0 + 2.2, fz + 0.36, mt.woodD);
      cyl(g, 0.04, 0.04, 0.9, dx0 + (dl ? -0.16 : 0.16), y0 + 1.55, fz + 0.44, mt.brass, 8);
    }
    bx(g, 0.22, 3.5, 0.32, x, y0 + 0.4, fz + 0.36, mt.dark);
    sign(g, '政 务 大 厅', null, x, y0 + 4.08, fz + 1.12, 2.4, 0.42, 0, '#0f4a63', '#ffe9bc');
    bx(g, 1.4, 4.0, 0.3, x - 6.2, y0 + 0.4, fz + 0.3, mt.glass);
    bx(g, 1.4, 4.0, 0.3, x + 6.2, y0 + 0.4, fz + 0.3, mt.glass);
    for (var gl2 = 0; gl2 < 2; gl2++) {
      var gx0 = x + (gl2 ? 6.2 : -6.2);
      bx(g, 1.6, 0.18, 0.2, gx0, y0 + 4.35, fz + 0.32, mt.woodD);
      bx(g, 0.14, 4.0, 0.2, gx0 - 0.78, y0 + 0.4, fz + 0.32, mt.woodD);
      bx(g, 0.14, 4.0, 0.2, gx0 + 0.78, y0 + 0.4, fz + 0.32, mt.woodD);
    }
    // 门前红毯
    bx(g, 3.2, 0.04, 7.6, x, y0 + 0.4, fz + 3.7, mt.carpet);
    bx(g, 0.14, 0.05, 7.6, x - 1.66, y0 + 0.4, fz + 3.7, mt.brass);
    bx(g, 0.14, 0.05, 7.6, x + 1.66, y0 + 0.4, fz + 3.7, mt.brass);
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
      // R74：锯齿朝北面加天窗采光带
      bx(g, 9, 1.6, 0.3, rx, y0 + 10.2, z - d / 2 + 0.55, mt.glass, false);
    }
    // R74：墙面老厂标语（刷漆字）+ 卸货区集装箱 + 叉车道 + 鱼箱堆
    var slogan = XF.world.mats.textTexture('质量立厂 · 安全生产 · 一九九八', { w: 1024, h: 96, bg: 'rgba(0,0,0,0)', fg: '#b8453a', size: 64 });
    var slog = new THREE.Mesh(new THREE.PlaneGeometry(30, 2.6), new THREE.MeshBasicMaterial({ map: slogan, transparent: true, toneMapped: false }));
    slog.position.set(x - 12, y0 + 6.4, z + d / 2 + 0.35); g.add(slog);
    var contM = new THREE.MeshStandardMaterial({ color: 0x2f6a8a, roughness: 0.75, metalness: 0.25 });
    bx(g, 6.2, 2.6, 2.5, x - 33, y0 + 0.3, z + d / 2 + 3.2, contM);
    for (var cr = 0; cr < 7; cr++) bx(g, 0.14, 2.5, 2.52, x - 35.6 + cr * 0.9, y0 + 0.35, z + d / 2 + 3.2, mt.dark, false);
    bx(g, 6.2, 2.6, 2.5, x - 33, y0 + 0.3, z + d / 2 + 6.4, new THREE.MeshStandardMaterial({ color: 0x9a5a2a, roughness: 0.78, metalness: 0.2 }));
    var fishM = new THREE.MeshStandardMaterial({ color: 0x3a6a9a, roughness: 0.85 });
    for (var fk = 0; fk < 3; fk++) bx(g, 1.1, 0.55, 0.75, x + 8, y0 + 0.3 + fk * 0.55, z + d / 2 + 3.6, fishM);
    bx(g, 1.1, 0.55, 0.75, x + 9.3, y0 + 0.3, z + d / 2 + 3.6, fishM);
    bx(g, 18, 0.06, 0.16, x - 14, y0 + 0.32, z + d / 2 + 8.4, new THREE.MeshStandardMaterial({ color: 0xd8b83a, roughness: 0.8 }), false);
    for (var yl = 0; yl < 9; yl++) bx(g, 0.16, 0.06, 5.2, x - 22.5 + yl * 2.2, y0 + 0.32, z + d / 2 + 5.8, new THREE.MeshStandardMaterial({ color: 0xd8b83a, roughness: 0.8 }), false);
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
    // R74：从 (183,328) 搬到老城区 (60,500)——旧址压着方岛之眼塔基广场、还横跨老城巷马路红线，
    // 老城区里才有"老街菜市场"该有的市井气。联动：r72_civic exitPos/door、city.js exclRect 已同步。
    var g = new THREE.Group(); root.add(g);
    var x = 60, z = 500, w = 62, d = 48, y0 = 0.16;
    var mt = mats();
    bx(g, w + 6, 0.25, d + 6, x, y0, z, mt.wall2);
    pad(x - (w + 6) / 2, x + (w + 6) / 2, z - (d + 6) / 2, z + (d + 6) / 2, y0 + 0.25);
    // 市场门前铺装广场 + 南侧步道（穿过楼群中间的巷子往社区路方向）
    bx(g, 38, 0.1, 15, x, 0.02, z + 30.2, mt.stone);
    pad(x - 19, x + 19, z + 23.5, z + 37.8, 0.12);
    bx(g, 4.0, 0.1, 30, x - 7.15, 0.02, z + 50.9, mt.stoneD);
    bx(g, 2.6, 0.04, 29, x - 7.15, 0.08, z + 50.3, mt.stone);
    pad(x - 9.1, x - 5.2, z + 37.8, z + 64, 0.12);
    // 市场大棚：柱子 + 双层坡顶 + 四边檐沟
    for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) {
      bx(g, 0.4, 6.2, 0.4, x - w / 2 + 2 + i * (w - 4) / 3, y0 + 0.25, z - d / 2 + 2 + j * (d - 4) / 2, mt.metal);
    }
    bx(g, w + 4, 0.8, d + 4, x, y0 + 6.4, z, mt.wall2);
    bx(g, w + 6, 0.5, d + 6, x, y0 + 7.2, z, mt.awning);
    // R74：屋面波纹压条 + 排水檐沟（雨棚不再是一块光板）
    for (var rib = 0; rib < 14; rib++) bx(g, w + 5.2, 0.1, 0.5, x, y0 + 7.55, z - (d + 5.2) / 2 + 1.1 + rib * (d + 3) / 13, mt.metal);
    bx(g, w + 6.8, 0.3, 0.55, x, y0 + 6.5, z + (d + 6) / 2 + 0.25, mt.stoneD);
    bx(g, w + 6.8, 0.3, 0.55, x, y0 + 6.5, z - (d + 6) / 2 - 0.25, mt.stoneD);
    bx(g, 0.55, 0.3, d + 6.8, x + (w + 6) / 2 + 0.25, y0 + 6.5, z, mt.stoneD);
    bx(g, 0.55, 0.3, d + 6.8, x - (w + 6) / 2 - 0.25, y0 + 6.5, z, mt.stoneD);
    // 摊位：两排 8 摊——瓷砖台面 + 彩色雨棚 + 菜筐 + 泡沫箱堆 + 摊主 NPC + 价格牌 + 地面水渍
    var crateG = new THREE.MeshStandardMaterial({ color: 0x4d7a3e, roughness: 0.85 });
    var crateB = new THREE.MeshStandardMaterial({ color: 0x3a6a9a, roughness: 0.85 });
    var foamM = new THREE.MeshStandardMaterial({ color: 0xe8e8e2, roughness: 0.9 });
    var stainM = new THREE.MeshStandardMaterial({ color: 0x50606a, roughness: 0.3, transparent: true, opacity: 0.38, depthWrite: false });
    var vegM = [new THREE.MeshStandardMaterial({ color: 0x3f8a42, roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: 0x5a9a3a, roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: 0x2f7a52, roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: 0x6a9a3f, roughness: 0.9 })];
    var meatM = new THREE.MeshStandardMaterial({ color: 0xd88a7a, roughness: 0.8 });
    var fruitM = [new THREE.MeshStandardMaterial({ color: 0xe8944a, roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: 0xd83a3a, roughness: 0.7 }), new THREE.MeshStandardMaterial({ color: 0xe8c84a, roughness: 0.7 })];
    var stallNames = ['海鲜', '蔬菜', '熟食早点', '水果', '干货海味', '粮油', '豆制品', '活禽'];
    for (var t = 0; t < 8; t++) {
      var sx = x - w / 2 + 6 + (t % 4) * 14, sz = z - 8 + Math.floor(t / 4) * 14;
      bx(g, 5.2, 0.9, 2.1, sx, y0 + 0.25, sz, mt.wall2);
      bx(g, 5.6, 0.1, 2.5, sx, y0 + 1.15, sz, [mt.red, mt.awning, mt.metal, mt.red][t % 4]);
      bx(g, 5.24, 0.05, 2.14, sx, y0 + 1.18, sz, mt.wall);      // 台面白瓷砖
      // 台上货：每摊不同（鱼盘 / 菜堆 / 蒸笼 / 果筐 / 干货袋 / 米袋 / 豆腐板 / 笼子）
      if (t === 0) { for (var fs = 0; fs < 3; fs++) bx(g, 1.1, 0.14, 0.7, sx - 1.2 + fs * 1.1, y0 + 1.24, sz, mt.metal); }
      else if (t === 1) { for (var vg = 0; vg < 4; vg++) { bx(g, 0.9, 0.3, 0.6, sx - 1.7 + vg * 1.05, y0 + 1.24, sz, crateG); bx(g, 0.8, 0.16, 0.5, sx - 1.7 + vg * 1.05, y0 + 1.54, sz, vegM[vg], false); } }
      else if (t === 2) { for (var st2 = 0; st2 < 3; st2++) cyl(g, 0.42, 0.42, 0.18, sx - 1.2 + st2 * 1.2, y0 + 1.24, sz, mt.woodL, 12); steamSpr(g, sx, y0 + 2.4, sz, 1.5); }
      else if (t === 3) { for (var fr = 0; fr < 3; fr++) { bx(g, 1.0, 0.35, 0.7, sx - 1.3 + fr * 1.25, y0 + 1.24, sz, crateB); sph2(g, 0.16, sx - 1.5 + fr * 1.25, y0 + 1.7, sz, fruitM[fr]); } }
      else { for (var bg2 = 0; bg2 < 3; bg2++) bx(g, 0.7, 0.8, 0.45, sx - 1.4 + bg2 * 1.3, y0 + 1.24, sz, [mt.roof, mt.woodL, mt.stone][bg2], false); }
      // 摊位背后：泡沫箱堆 + 货筐
      bx(g, 1.2, 0.5, 0.8, sx - 1.9, y0 + 0.25, sz - 2.6, foamM);
      bx(g, 1.2, 0.5, 0.8, sx - 1.9, y0 + 0.75, sz - 2.6, foamM);
      bx(g, 1.2, 0.42, 0.8, sx - 1.9, y0 + 1.25, sz - 2.6, mt.metal);
      bx(g, 1.1, 0.45, 0.75, sx + 1.9, y0 + 0.25, sz - 2.6, t % 2 ? crateG : crateB);
      // 熟食摊挂肉一排（铁钩 + 肉块）
      if (t === 2) for (var hk = 0; hk < 4; hk++) {
        bx(g, 0.03, 0.5, 0.03, sx - 1.5 + hk * 1.0, y0 + 2.3, sz + 0.6, mt.dark, false);
        bx(g, 0.24, 0.4, 0.16, sx - 1.5 + hk * 1.0, y0 + 1.85, sz + 0.6, meatM, false);
      }
      // 摊主 NPC（前 6 摊有人；第一排朝南迎客、第二排朝北迎过道）
      if (t < 6) person(g, sx + (t % 2 ? 1.0 : -1.0), y0 + 0.25, sz - 1.9, Math.floor(t / 4) ? Math.PI : 0, { cap: true, s: 0.96 });
      // 价格牌
      var ps = XF.world.mats.textTexture(stallNames[t], { w: 256, h: 64, bg: '#f6efdd', fg: '#7a3a12', size: 40 });
      var pm = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: ps, toneMapped: false }));
      pm.position.set(sx, y0 + 2.15, sz + 1.32); g.add(pm);
      // 摊前地面水渍 + 排水明沟
      if (t % 2 === 0) {
        var stM = new THREE.Mesh(new THREE.CircleGeometry(1.3 + (t % 3) * 0.3, 10), stainM);
        stM.rotation.x = -Math.PI / 2; stM.position.set(sx + 1.4, y0 + 0.42, sz + 2.7); g.add(stM);
      }
      bx(g, 6.5, 0.04, 0.6, sx, y0 + 0.42, sz + 3.2, mt.stoneD, false);
      for (var gr = 0; gr < 5; gr++) bx(g, 0.5, 0.05, 0.5, sx - 2.6 + gr * 1.3, y0 + 0.46, sz + 3.2, mt.dark, false);
    }
    // R74：南沿门面摊（从前排 18 米空过道变成一眼望去的市集立面）
    for (var f2 = 0; f2 < 4; f2++) {
      var fx2 = x - 21 + f2 * 14, fz2 = z + 19;
      bx(g, 5.2, 0.9, 2.1, fx2, y0 + 0.25, fz2, mt.wall2);
      bx(g, 5.24, 0.05, 2.14, fx2, y0 + 1.18, fz2, mt.wall);
      bx(g, 5.6, 0.1, 2.5, fx2, y0 + 1.15, fz2, f2 % 2 ? mt.awning : mt.red);
      bx(g, 0.9, 0.3, 0.6, fx2 - 1.0, y0 + 1.24, fz2, crateB);
      bx(g, 0.9, 0.3, 0.6, fx2 + 1.0, y0 + 1.24, fz2, crateG);
      bx(g, 1.1, 0.45, 0.7, fx2 + 1.9, y0 + 0.25, fz2 + 1.6, foamM);
      person(g, fx2, y0 + 0.25, fz2 + 1.9, Math.PI, { cap: true, s: 0.96 });
      bx(g, 6.5, 0.04, 0.6, fx2, y0 + 0.42, fz2 - 3.2, mt.stoneD, false);
      for (var gr2 = 0; gr2 < 5; gr2++) bx(g, 0.5, 0.05, 0.5, fx2 - 2.6 + gr2 * 1.3, y0 + 0.46, fz2 - 3.2, mt.dark, false);
    }
    // 门口：早市三轮车（车斗装着菜筐）+ 两个来买菜的街坊
    bx(g, 2.0, 0.1, 1.2, x + 10, y0 + 0.55, z + 28.5, mt.metal, false);
    bx(g, 2.0, 0.5, 0.1, x + 10, y0 + 0.6, z + 27.95, mt.metal, false);
    bx(g, 1.6, 0.55, 1.0, x + 10, y0 + 0.65, z + 28.5, crateG, false);
    var wh1 = cyl(g, 0.32, 0.32, 0.1, x + 9.2, y0 + 0.3, z + 28.5, mt.dark, 10); wh1.rotation.z = Math.PI / 2;
    var wh2 = cyl(g, 0.32, 0.32, 0.1, x + 10.9, y0 + 0.3, z + 28.5, mt.dark, 10); wh2.rotation.z = Math.PI / 2;
    person(g, x + 12.5, y0 + 0.25, z + 27.5, Math.PI * 0.85, { s: 0.92 });
    person(g, x - 12.8, y0 + 0.25, z + 29.5, -Math.PI * 0.4, { s: 0.8 });
    person(g, x + 5.5, y0 + 0.25, z + 31.5, Math.PI * 1.15, { s: 0.86 });
    sign(g, '老街菜市场', '海鲜 · 蔬菜 · 熟食 · 早点', x, y0 + 8.6, z + d / 2 + 3.1, 22, 2.8, 0, '#6a3d12', '#fff2cf');
    box(x, z, w, d, y0, y0 + 7.6);
    C.poi('market', '老街菜市场', '海鲜 · 蔬菜 · 熟食 · 早点', '老城区', x, z, 40, 'shop',
      '塑料棚下是此起彼伏的吆喝声，鱼摊的冰上铺着带鱼，菜摊的水雾里全是青菜味。');
  }

  // 小球体辅助（水果等）：civic 专用
  function sph2(g, r, x, y, z, color) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshStandardMaterial({ color: color, roughness: 0.7 }));
    m.position.set(x, y, z); g.add(m); return m;
  }

  // R74：方岛之眼观光广场 · 南延伸——老菜市场搬走后，塔基南侧复原成游客集散广场（老城巷以东）
  function buildEyePlaza(root) {
    var g = new THREE.Group(); root.add(g);
    var x = 188, z = 326, w = 58, d = 54, y0 = 0.1;
    var mt = mats();
    var stoneL = new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.88 });
    var stoneM = new THREE.MeshStandardMaterial({ color: 0xbfb9aa, roughness: 0.9 });
    var trunkM = new THREE.MeshStandardMaterial({ color: 0x6b4f36, roughness: 0.9 });
    var leafM = new THREE.MeshStandardMaterial({ color: 0x3f7a42, roughness: 0.88 });
    bx(g, w, 0.08, d, x, 0.02, z, stoneL);
    pad(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0.1);
    // 中央环形铺装（呼应塔基圆形广场）
    var ring = new THREE.Mesh(new THREE.RingGeometry(4.5, 7.5, 32), stoneM);
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.1, z - 6); g.add(ring);
    // 北向连接道：接塔基圆形广场
    bx(g, 40, 0.08, 36, 184, 0.02, 281.5, stoneL);
    pad(164, 204, 263.5, 299, 0.1);
    // 导览牌：塔基广场往南就是老城区和菜市场
    bx(g, 0.16, 2.6, 0.16, x - 9, 0.1, z - 14, mt.dark, false);
    bx(g, 3.4, 2.0, 0.12, x - 9, 1.9, z - 14, mt.woodD, false);
    sign(g, '观光导览', '北：方岛之眼 · 南：老街菜市场 · 东：环岛线', x - 9, 2.35, z - 13.9, 3.2, 0.5, 0, '#0f4a63', '#ffe9bc');
    // 长椅 ×4（中央环四周）
    for (var b = 0; b < 4; b++) {
      var ba = b / 4 * Math.PI * 2 + Math.PI / 4;
      var bx0 = x - 6 + Math.sin(ba) * 9.5, bz0 = z - 6 + Math.cos(ba) * 9.5;
      bx(g, 2.4, 0.12, 0.6, bx0, 0.52, bz0, mt.wood, false);
      bx(g, 2.4, 0.5, 0.1, bx0, 0.7, bz0 - 0.26, mt.woodD, false);
      bx(g, 0.15, 0.5, 0.5, bx0 - 1.0, 0.1, bz0, mt.dark, false);
      bx(g, 0.15, 0.5, 0.5, bx0 + 1.0, 0.1, bz0, mt.dark, false);
    }
    // 售水亭：小亭子 + 冰柜 + 摊主
    var kx = x + 14, kz = z - 12;
    bx(g, 3.0, 2.6, 2.6, kx, 0.1, kz, mt.wall2, false);
    bx(g, 3.4, 0.18, 3.0, kx, 2.72, kz, mt.red, false);
    bx(g, 3.2, 0.5, 0.1, kx, 2.0, kz + 1.32, mt.woodD, false);
    bx(g, 1.1, 0.9, 0.6, kx - 0.6, 1.05, kz + 1.1, mt.metal, false);
    sign(g, '饮用水 · 冷饮', null, kx, 3.1, kz + 1.4, 2.6, 0.44, 0, '#b8453a', '#fff2cf');
    person(g, kx + 0.4, 0.1, kz + 1.9, Math.PI, { cap: true, s: 0.95 });
    // 合影框（"我在方岛"打卡框）
    var px0 = x - 14, pz0 = z + 8;
    bx(g, 0.25, 3.4, 0.25, px0 - 1.4, 0.1, pz0, mt.red, false);
    bx(g, 0.25, 3.4, 0.25, px0 + 1.4, 0.1, pz0, mt.red, false);
    bx(g, 3.05, 0.25, 0.25, px0, 3.35, pz0, mt.red, false);
    bx(g, 2.5, 2.9, 0.08, px0, 1.85, pz0, mt.glass, false);
    sign(g, '我在方岛之眼', null, px0, 1.85, pz0 - 0.06, 2.2, 0.4, 0, '#0f4a63', '#ffe9bc');
    // 游客 ×4（一对在合影框前，两个往北走）
    person(g, px0 - 0.9, 0.1, pz0 - 2.2, 0, { s: 0.9 });
    person(g, px0 + 0.9, 0.1, pz0 - 2.4, 0.2, { s: 0.84 });
    person(g, x + 3, 0.1, z - 20, Math.PI * 1.9, { s: 0.88 });
    person(g, x + 6.5, 0.1, z - 24, Math.PI * 2.1, { s: 0.8 });
    // 树池 ×6 + 垃圾桶 ×2
    var spots = [[-22, -16], [-22, 4], [22, -16], [22, 4], [-12, 18], [12, 18]];
    for (var ti = 0; ti < spots.length; ti++) {
      var tx0 = x + spots[ti][0], tz0 = z + spots[ti][1];
      bx(g, 2.0, 0.2, 2.0, tx0, 0.1, tz0, stoneM);
      cyl(g, 0.14, 0.18, 2.6, tx0, 0.2, tz0, trunkM, 7);
      var leaf = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), leafM);
      leaf.position.set(tx0, 3.5, tz0); leaf.scale.y = 1.15; g.add(leaf);
    }
    for (var tb = 0; tb < 2; tb++) {
      cyl(g, 0.28, 0.34, 0.9, x + (tb ? 18 : -18), 0.1, z + (tb ? 14 : 14), mt.dark, 10);
      cyl(g, 0.32, 0.32, 0.08, x + (tb ? 18 : -18), 1.0, z + 14, mt.metal, 10);
    }
  }

  function buildHotel(root) {
    var g = new THREE.Group(); root.add(g);
    var x = 363, z = 668, w = 46, d = 38, y0 = 0.16;
    var mt = mats();
    var fz = z + d / 2;
    bx(g, w + 10, 0.4, d + 10, x, y0, z, mt.stone);
    pad(x - (w + 10) / 2, x + (w + 10) / 2, z - (d + 10) / 2, z + (d + 10) / 2, y0 + 0.4);
    // 门前铺装广场 + 南侧步道（穿过楼群中间的巷子通到街边）
    bx(g, 42, 0.1, 20, x, 0.02, 700.8, mt.stone);
    pad(342, 384, 691, 710.6, 0.12);
    bx(g, 3.4, 0.1, 82, 361.1, 0.02, 751, mt.stoneD);
    bx(g, 2.2, 0.04, 80, 361.1, 0.08, 750, mt.stone);
    pad(359.4, 362.8, 710.6, 792, 0.12);
    // 主体：底层木构裙楼 + 上部客房层（层层退台），每层四扇木格暖窗
    for (var f = 0; f < 5; f++) {
      var fw = w - f * 2.2, fd = d - f * 1.8, fy = y0 + 0.4 + f * 3.2;
      bx(g, fw, 3.2, fd, x, fy, z, f === 0 ? mt.wood : (f % 2 ? mt.wall : mt.wall2));
      bx(g, fw + 1.2, 0.28, fd + 1.2, x, fy + 3.2, z, mt.woodD);
      var wz = z + fd / 2;
      for (var win = 0; win < 4; win++) {
        var wx = x - fw / 2 + 3 + win * (fw - 6) / 3;
        bx(g, 2.9, 2.3, 0.16, wx, fy + 0.5, wz + 0.06, mt.woodD);
        bx(g, 2.4, 1.9, 0.1, wx, fy + 0.62, wz + 0.12, mt.warm);
        bx(g, 0.12, 1.9, 0.12, wx, fy + 0.62, wz + 0.16, mt.woodD);
        bx(g, 2.4, 0.1, 0.12, wx, fy + 1.55, wz + 0.16, mt.woodD);
        bx(g, 3.1, 0.14, 0.34, wx, fy + 0.42, wz + 0.2, mt.woodL);
      }
      if (f > 0) {
        // 阳台木栏杆
        bx(g, fw - 4, 1.0, 0.08, x, fy + 0.45, wz + 0.74, mt.glass);
        bx(g, fw - 4, 0.1, 0.16, x, fy + 1.5, wz + 0.78, mt.woodD);
        for (var rb = 0; rb <= 10; rb++) bx(g, 0.1, 1.05, 0.1, x - (fw - 4) / 2 + rb * (fw - 4) / 10, fy + 0.45, wz + 0.78, mt.woodD);
        // R74：每扇窗下花箱（客房层的烟火气）
        for (var fx = 0; fx < 4; fx++) {
          var fbx = x - fw / 2 + 3 + fx * (fw - 6) / 3;
          bx(g, 3.0, 0.22, 0.42, fbx, fy + 0.3, wz + 0.36, mt.woodL);
          for (var fb = 0; fb < 3; fb++) {
            var fl2 = sph2(g, 0.14, fbx - 0.9 + fb * 0.9, fy + 0.5, wz + 0.36, [0xd85a4a, 0xe8c84a, 0xe87a9a][(fx + fb) % 3]);
            fl2.scale.y = 0.8;
          }
        }
      }
    }
    // 顶檐：挑檐 + 红瓦坡顶 + 屋脊
    bx(g, w - 8, 0.3, d - 6, x, y0 + 16.56, z, mt.roofT);
    bx(g, w - 14, 1.5, d - 14, x, y0 + 16.86, z, mt.roofT);
    bx(g, w - 8, 0.4, 0.6, x, y0 + 16.7, z + (d - 6) / 2, mt.woodD);
    // 入口木构门廊：木柱 + 木梁 + 木檐 + 红灯笼
    bx(g, 16.4, 0.5, 7.6, x, y0 + 4.2, fz + 4.4, mt.woodD);
    bx(g, 16.8, 0.24, 8.0, x, y0 + 4.7, fz + 4.4, mt.roofT);
    for (var p = 0; p < 4; p++) cyl(g, 0.24, 0.3, 4.5, x - 7 + p * 4.67, 0.0, fz + 7.4, mt.woodD, 10);
    for (var ln = 0; ln < 4; ln++) {
      cyl(g, 0.03, 0.03, 0.32, x - 6 + ln * 4, y0 + 4.0, fz + 6.6, mt.woodD, 6);
      var lb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshStandardMaterial({ color: 0xd8342a, roughness: 0.6, emissive: 0x551008 }));
      lb.position.set(x - 6 + ln * 4, y0 + 3.68, fz + 6.6); g.add(lb);
    }
    // 正门：木框玻璃双开门 + 铜拉手 + 门楣 + 红毯
    bx(g, 7.4, 0.45, 0.5, x, y0 + 3.95, fz + 0.2, mt.woodD);
    bx(g, 0.4, 3.6, 0.5, x - 3.3, y0 + 0.4, fz + 0.2, mt.woodD);
    bx(g, 0.4, 3.6, 0.5, x + 3.3, y0 + 0.4, fz + 0.2, mt.woodD);
    for (var hd = 0; hd < 2; hd++) {
      var hx = x + (hd ? 0.8 : -0.8);
      bx(g, 0.14, 3.2, 0.16, hx - 0.72, y0 + 0.4, fz + 0.32, mt.woodD);
      bx(g, 0.14, 3.2, 0.16, hx + 0.72, y0 + 0.4, fz + 0.32, mt.woodD);
      bx(g, 1.58, 0.16, 0.16, hx, y0 + 3.44, fz + 0.32, mt.woodD);
      bx(g, 1.58, 0.26, 0.16, hx, y0 + 0.4, fz + 0.32, mt.woodD);
      bx(g, 1.3, 3.1, 0.08, hx, y0 + 0.66, fz + 0.3, mt.warm);
      bx(g, 0.07, 3.1, 0.12, hx, y0 + 0.66, fz + 0.36, mt.woodD);
      bx(g, 1.3, 0.08, 0.12, hx, y0 + 2.1, fz + 0.36, mt.woodD);
      cyl(g, 0.04, 0.04, 0.9, hx + (hd ? -0.16 : 0.16), y0 + 1.5, fz + 0.44, mt.brass, 8);
    }
    bx(g, 0.2, 3.3, 0.3, x, y0 + 0.4, fz + 0.34, mt.woodD);
    bx(g, 3.4, 0.04, 11, x, y0 + 0.4, fz + 1.4, mt.carpet);
    bx(g, 0.14, 0.05, 11, x - 1.7, y0 + 0.4, fz + 1.4, mt.brass);
    bx(g, 0.14, 0.05, 11, x + 1.7, y0 + 0.4, fz + 1.4, mt.brass);
    // R74：旋转门（玻璃三翼 + 金属顶盘 + 中轴）——POI 文案里说了多少年的旋转门这次真有了
    var revGlass = XF.world.glass.mat('pane');
    cyl(g, 1.75, 1.75, 0.14, x, y0 + 4.0, fz + 2.0, mt.metal, 20);
    cyl(g, 0.12, 0.12, 3.7, x, y0 + 0.4, fz + 2.0, mt.metal, 10);
    var revCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.66, 1.66, 3.7, 24, 1, true), revGlass);
    revCyl.position.set(x, y0 + 2.25, fz + 2.0); g.add(revCyl);
    for (var wg = 0; wg < 3; wg++) {
      var wa = wg / 3 * Math.PI * 2;
      var wing = bx(g, 1.55, 3.5, 0.05, x + Math.sin(wa) * 0.8, y0 + 0.42, fz + 2.0 + Math.cos(wa) * 0.8, mt.glass, false);
      wing.rotation.y = -wa;
      bx(g, 0.08, 3.5, 0.08, x + Math.sin(wa) * 1.58, y0 + 0.42, fz + 2.0 + Math.cos(wa) * 1.58, mt.woodD, false);
    }
    // R74：门童（深蓝制服 + 大檐帽）+ 行李车（铜架 + 两只皮箱）
    person(g, x + 3.1, y0 + 0.4, fz + 3.4, Math.PI * 0.92, { color: 0x2a4a6a, cap: true, capColor: 0x22344a, s: 1.05, name: '门童' });
    bx(g, 1.0, 0.07, 0.6, x - 3.6, y0 + 0.95, fz + 3.3, mt.brass, false);
    bx(g, 0.06, 0.55, 0.06, x - 4.05, y0 + 0.65, fz + 3.3, mt.brass, false);
    bx(g, 0.06, 0.55, 0.06, x - 3.15, y0 + 0.65, fz + 3.3, mt.brass, false);
    var lgw1 = cyl(g, 0.16, 0.16, 0.06, x - 3.9, y0 + 0.6, fz + 3.05, mt.dark, 10); lgw1.rotation.z = Math.PI / 2;
    var lgw2 = cyl(g, 0.16, 0.16, 0.06, x - 3.3, y0 + 0.6, fz + 3.05, mt.dark, 10); lgw2.rotation.z = Math.PI / 2;
    bx(g, 0.55, 0.4, 0.28, x - 3.75, y0 + 1.05, fz + 3.3, mt.roofT, false);
    bx(g, 0.5, 0.36, 0.26, x - 3.45, y0 + 1.05, fz + 3.3, mt.woodD, false);
    // R74：门前落客车道（柏油带 + 白色虚线 + 两盏车道灯）
    var asph = new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.95 });
    bx(g, 34, 0.05, 4.6, x, 0.14, fz + 19.5, asph);
    for (var dl2 = 0; dl2 < 7; dl2++) bx(g, 1.8, 0.02, 0.14, x - 13.5 + dl2 * 4.5, 0.2, fz + 19.5, mt.wall, false);
    for (var bl = 0; bl < 2; bl++) {
      cyl(g, 0.09, 0.12, 1.0, x - 14 + bl * 28, 0.15, fz + 17.2, mt.dark, 8);
      sph2(g, 0.14, x - 14 + bl * 28, 1.3, fz + 17.2, 0xffe2a8);
    }
    bx(g, 22, 3.6, 0.25, x, y0 + 16.85, z + 15.6, mt.woodD);
    sign(g, '方岛大饭店', '中餐 · 婚宴 · 海景客房', x, y0 + 17.5, z + 15.75, 20, 2.8, 0, '#4a1f16', '#ffe6b0');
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
    sign(g, '岗厦北 · 方岛中央空铁枢纽', '环岛线 / 滨海线 换乘', x, y0 + 19.6, z + 30.6, 30, 3.4, 0, '#0b3f56');
    var sm = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.6), new THREE.MeshBasicMaterial({ map: XF.world.mats.textTexture('岗厦北', { w: 512, h: 96, bg: '#0d4f68', fg: '#f2fdff', size: 66 }), toneMapped: false }));
    sm.position.set(x, y0 + 24.0, z + 30.3); g.add(sm);
    // 地面换乘大厅雨棚（低层玻璃）
    bx(g, 34, 0.3, 10, x, y0 + 4.6, z + 18, glass2);
    for (var k = 0; k < 6; k++) cyl(g, 0.18, 0.2, 4.6, x - 15 + k * 6, y0, z + 22.5, steel, 8);
    C.poi('hub', '岗厦北 · 方岛中央空铁枢纽', '双线换乘 · 玻璃穹顶站厅', '市中心', x, z, 58, 'landmark',
      '巨大十字玻璃穹顶压在站台上方，换乘通道像机场一样长；广播里报着环岛线和滨海线的班次。要去真空管道线（信风号）得再往北走一段到方岛中央车站。');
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
    try { buildEyePlaza(root); } catch (e6) { console.error('[civic] eyeplaza', e6); }
    try { buildHotel(root); } catch (e4) { console.error('[civic] hotel', e4); }
    try { buildHub(root); } catch (e5) { console.error('[civic] hub', e5); }
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function () { C.update(); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function () { C.update(); }); }, 0);
})();
