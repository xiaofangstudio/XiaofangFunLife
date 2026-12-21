/* mall2.js —— R23 方岛中心商场升级（W02 独占）
 * 职责：B 馆外观清场 + 幕墙/霓虹/门头雨棚；2 条空中廊桥；A 馆天台铺面/女儿墙/护栏/
 *       天台花园；amuse 区只铺底 + 外沿护栏 + 入口霓虹拱门；户外广场铺装/雕塑/导视。
 * 契约：docs/r23_contract.md。不改 index.html / boot.js / city.js / interiors.js。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;

  // ---------- 锚点（单一事实来源；不覆盖别人的键） ----------
  var R = (XF.world.r23 = XF.world.r23 || {});
  function def(key, val) { if (R[key] === undefined) R[key] = val; }
  def('mallA', { x0: -254, x1: -146, z0: 155, z1: 225, roofY: 26.0, cx: -200, cz: 190, w: 108, d: 70, h: 26 });
  def('mallB', { x0: -143.5, x1: -119.6, z0: 156, z1: 225, roofY: 22.0, cx: -131.55, cz: 190.5, w: 23.9, d: 69, h: 22 });
  def('clearBlds', ['b1922', 'b1924']);
  def('bridge2F', { y: 6.9, z: 190.5, w: 2.6 });
  def('bridge4F', { y: 15.8, z: 190.5 });
  def('roofGarden', { x0: -254, x1: -212, z0: 155, z1: 225, y: 26.0 });
  def('amuse', { x0: -212, x1: -146, z0: 155, z1: 225, y: 26.0 });
  def('plaza', { x0: -252, x1: -146, z0: 227, z1: 245, y: 0.14 });
  def('bEntrance', { x: -131.5, z: 226.5 });
  def('ferris', { cx: -172, cz: 207, r: 13.5, y: 26.0 });
  def('coasterZone', { x0: -210, x1: -150, z0: 157, z1: 191, y: 26.0 });
  def('roofLandingA', { x: -195, z: 203, y: 26.0 });
  def('garden', { x0: -254, x1: -212, z0: 155, z1: 225, y: 26.0 });
  def('kart', { x0: -142.2, x1: -121.0, z0: 157.5, z1: 223.5, y: 22.0 });
  def('kartLanding', { x: -131.6, z: 219.5, y: 22.0 });
  def('roofGate', { x: -172, z: 236 });
  def('kartGate', { x: -131.5, z: 229 });
  def('mallEntrance', { x: -200, z: 225.6 });

  // ---------- 材质 ----------
  function std(col, r, m, e) {
    return new THREE.MeshStandardMaterial({ color: col, roughness: r === undefined ? 0.8 : r, metalness: m || 0, emissive: e || 0x000000 });
  }
  var matWall = std(0xded4c0, 0.85);
  var matTrim = std(0xc2b494, 0.7);
  var matMetal = std(0x2d373d, 0.5, 0.4);
  var matSlab = std(0xd2c6ac, 0.75);
  var matGlass = new THREE.MeshStandardMaterial({ color: 0xaad6ea, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });
  var matNeon = new THREE.MeshBasicMaterial({ color: 0x35d0e6, toneMapped: false });
  var matNeonPink = new THREE.MeshBasicMaterial({ color: 0xff5a9a, toneMapped: false });
  // B馆半反光不透明幕墙 + 内侧不透光背板（挡住 footprint 内既有占位楼从玻璃后透出）
  var matBFacade = std(0x3f6070, 0.55, 0.35);
  var matBacking = std(0x232c31, 0.8, 0.1);

  var G = null; // 场景组

  function box(w, h, d, x, y, z, mat, cast) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = !!cast; m.receiveShadow = true; G.add(m); return m;
  }
  function cyl(rt, rb, h, x, y, z, mat, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb === undefined ? rt : rb, h, seg || 12), mat);
    m.position.set(x, y, z); m.receiveShadow = true; G.add(m); return m;
  }
  function sph(r, x, y, z, mat, sy) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.scale.y = sy || 1; m.position.set(x, y, z); m.receiveShadow = true; G.add(m); return m;
  }
  function coll(cx, cz, w, d, y0, y1, tag) { if (XF.world.addBox) XF.world.addBox(cx, cz, w, d, y0, y1, tag || 'r23'); }
  function sign(text, x, y, z, ry, w, h, bg, fg) {
    if (!(XF.world.mats && XF.world.mats.textTexture)) return;
    var tex = XF.world.mats.textTexture(text, { w: 512, h: 96, bg: bg || '#1d3346', fg: fg || '#eaf6ff', size: 44 });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; G.add(m); return m;
  }

  // 考据：小方趣生活1 第25章 商场外立面电子春联与剪纸航天贺岁短片；小方趣生活2 第98章 玻璃幕墙正门
  function posterTex(bg, accent, title, sub) {
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 320;
    var c = cv.getContext('2d');
    c.fillStyle = bg; c.fillRect(0, 0, 256, 320);
    c.strokeStyle = accent; c.lineWidth = 10; c.strokeRect(10, 10, 236, 300);
    c.fillStyle = accent;
    c.beginPath(); c.arc(128, 104, 44, 0, Math.PI * 2); c.fill();
    c.fillStyle = bg; c.beginPath(); c.arc(144, 92, 28, 0, Math.PI * 2); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fff7e6'; c.font = 'bold 32px "Microsoft YaHei", sans-serif';
    c.fillText(title, 128, 206);
    c.font = '19px "Microsoft YaHei", sans-serif'; c.fillText(sub, 128, 252);
    var tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; return tex;
  }
  function poster(x, y, z, ry, tex) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.8), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; G.add(m); return m;
  }

  function extents(c) {
    if (c.type === 'box') return { x0: c.minX, x1: c.maxX, z0: c.minZ, z1: c.maxZ };
    if (c.type === 'circle') return { x0: c.x - c.r, x1: c.x + c.r, z0: c.z - c.r, z1: c.z + c.r };
    if (c.type === 'obb') return { x0: c.x - c.w / 2, x1: c.x + c.w / 2, z0: c.z - c.d / 2, z1: c.z + c.d / 2 };
    return { x0: -1e9, x1: 1e9, z0: -1e9, z1: 1e9 };
  }

  // ---------- 1) B 馆清场：隐藏占位楼 + 清 footprint 内碰撞 ----------
  function clearB() {
    var B = R.mallB;
    var recs = (XF.bld && XF.bld.recs) || [];
    var clearIds = R.clearBlds || [];
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      var inside = r.x > B.x0 - 1 && r.x < B.x1 + 1 && r.z > B.z0 - 1 && r.z < B.z1 + 1;
      if (inside && (clearIds.indexOf(r.id) >= 0 || r.modId === undefined)) {
        r._r23Cleared = true; // 由近景/远景构建时跳过（见下方过滤）
      }
    }
    // 删除落在 B footprint 内的既有碰撞
    var cols = XF.world.colliders || [];
    XF.world.colliders = cols.filter(function (c) {
      var e = extents(c);
      var inB = e.x1 > B.x0 && e.x0 < B.x1 && e.z1 > B.z0 && e.z0 < B.z1;
      return !inB;
    });
  }

  // ---------- 2) B 馆外观 ----------
  function buildMallB() {
    var B = R.mallB, W = B.w, D = B.d, H = B.h, roofY = B.roofY;
    var x0 = B.x0, x1 = B.x1, z0 = B.z0, z1 = B.z1;
    var cx = B.cx, cz = B.cz;

    // 幕墙四面（半反光不透明板 + 金属框）；内衬不透光背板挡住占位楼透出
    box(W, H, 0.24, cx, H / 2, z1 - 0.12, matBFacade, false);   // 南
    box(W, H, 0.24, cx, H / 2, z0 + 0.12, matBFacade, false);   // 北
    box(0.24, H, D, x0 + 0.12, H / 2, cz, matBFacade, false);   // 西
    box(0.24, H, D, x1 - 0.12, H / 2, cz, matBFacade, false);   // 东
    var bt = 0.14, bi = 0.2;
    box(W, H, bt, cx, H / 2, z1 - bi - bt / 2, matBacking, false);
    box(W, H, bt, cx, H / 2, z0 + bi + bt / 2, matBacking, false);
    box(bt, H, D, x0 + bi + bt / 2, H / 2, cz, matBacking, false);
    box(bt, H, D, x1 - bi - bt / 2, H / 2, cz, matBacking, false);
    // 竖向龙骨
    var mull = Math.max(3, Math.round(W / 4));
    for (var m = 0; m <= mull; m++) {
      var mx = x0 + (W * m) / mull;
      box(0.1, H, 0.16, mx, H / 2, z1 - 0.1, matMetal, false);
      box(0.1, H, 0.16, mx, H / 2, z0 + 0.1, matMetal, false);
    }
    // 层间腰线
    for (var f = 1; f < 5; f++) box(W, 0.12, 0.18, cx, f * (H / 5), z1 - 0.1, matTrim, false);
    // 考据：小方趣生活1 第25章 商场外立面灯带（竖向柔光线条，不刺眼）；幕墙分格高光补缺
    var stripM = new THREE.MeshBasicMaterial({ color: 0x6fc7d8, toneMapped: false });
    for (var st = 1; st < mull; st++) {
      var sx = x0 + (W * st) / mull;
      box(0.05, H - 0.6, 0.06, sx, H / 2, z1 - 0.05, stripM, false);
    }
    for (var fh = 1; fh < 5; fh++) box(W - 0.4, 0.05, 0.06, cx, fh * (H / 5) + 0.18, z1 - 0.05, matTrim, false);

    // 屋顶平台铺面 + 女儿墙（屋顶留给 kart.js，只铺底 + 围栏）
    box(W, 0.2, D, cx, roofY - 0.1, cz, matSlab, false);
    var parH = 1.0, parT = 0.24;
    box(W, parH, parT, cx, roofY + parH / 2, z1 - parT / 2, matWall, false);
    box(W, parH, parT, cx, roofY + parH / 2, z0 + parT / 2, matWall, false);
    box(parT, parH, D, x0 + parT / 2, roofY + parH / 2, cz, matWall, false);
    box(parT, parH, D, x1 - parT / 2, roofY + parH / 2, cz, matWall, false);
    // 屋顶霓虹轮廓灯带
    box(W, 0.08, 0.1, cx, roofY + parH + 0.05, z1 - parT / 2, matNeon, false);
    box(W, 0.08, 0.1, cx, roofY + parH + 0.05, z0 + parT / 2, matNeon, false);

    // 门头雨棚（南立面，B 馆大门上方）
    var door = R.bEntrance;
    var canopyW = 6.4, canopyD = 2.6;
    box(canopyW, 0.16, canopyD, door.x, 3.4, z1 - canopyD / 2, matTrim, false);
    box(canopyW, 0.06, 0.12, door.x, 3.3, z1 - 0.2, matNeon, false);
    // 雨棚立柱
    box(0.18, 3.3, 0.18, door.x - canopyW / 2 + 0.3, 1.65, z1 - canopyD / 2, matMetal, false);
    box(0.18, 3.3, 0.18, door.x + canopyW / 2 - 0.3, 1.65, z1 - canopyD / 2, matMetal, false);

    // 发光竖招（南立面）
    sign('方岛中心商场 · B馆', door.x, 15.5, z1 - 0.06, 0, 9.0, 1.4, '#16323f', '#35d0e6');

    // 屋顶站立面（薄 box，顶面 = roofY）
    coll(cx, cz, W, D, -2, roofY, 'mallB_deck');
    // 女儿墙/护栏低墙碰撞（挡外沿）
    coll(cx, z1 - 0.3, W, 0.6, roofY, roofY + parH, 'mallB_par');
    coll(cx, z0 + 0.3, W, 0.6, roofY, roofY + parH, 'mallB_par');
    coll(x0 + 0.3, cz, 0.6, D, roofY, roofY + parH, 'mallB_par');
    coll(x1 - 0.3, cz, 0.6, D, roofY, roofY + parH, 'mallB_par');
  }

  // ---------- 2b) 主入口：橱窗海报 / 花箱 / 导视立牌 ----------
  // 考据：小方趣生活1 第25章 红金年货与航天贺岁外立面；小方趣生活2 第98章 玻璃幕墙正门
  function buildEntranceDecor() {
    var P = R.plaza, y = P.y;
    var texRed = posterTex('#a8261f', '#e8b64c', '航天贺岁', '新春快乐 · 中心商场');
    var texBlue = posterTex('#1d4d6a', '#7fd8e8', '潮流生活', '1F 新品季');
    // A 馆南立面一层橱窗海报（避开门前 3m 通道）
    poster(-232, 1.95, 225.42, 0, texRed);
    poster(-218, 1.95, 225.42, 0, texBlue);
    poster(-182, 1.95, 225.42, 0, texBlue);
    poster(-168, 1.95, 225.42, 0, texRed);
    // 入口两侧花箱
    function planter(x, z) {
      box(1.7, 0.5, 0.7, x, y + 0.25, z, matWood(), false);
      sph(0.26, x - 0.5, y + 0.55, z, std(0x6fae5a, 0.8), 1.1);
      sph(0.26, x + 0.5, y + 0.55, z, std(0x5a9a50, 0.8), 1.1);
    }
    planter(-204.5, 227.6); planter(-195.5, 227.6);
    // 导视立牌（偏西，不挡中央 ≥6m 通道）
    box(0.3, 2.2, 0.3, -211, y + 1.1, 229.5, matMetal, false);
    sign('商场导览 ↑', -211, y + 1.8, 229.3, 0, 1.7, 0.8, '#1d3346', '#eaf6ff');
  }

  // ---------- 3) 空中廊桥 ×2 ----------
  function buildBridges() {
    var B = R.mallB, A = R.mallA;
    var xA = A.x1, xB = B.x0;               // -146 .. -143.5
    var z0 = 184, z1 = 197;
    var bw = R.bridge2F.w;
    [R.bridge2F, R.bridge4F].forEach(function (br, idx) {
      var y = br.y;
      var len = xB - xA;
      var cx = (xA + xB) / 2, cz = (z0 + z1) / 2;
      // 桥面
      box(len, 0.18, bw, cx, y - 0.09, cz, matSlab, false);
      // 两侧玻璃栏板 + 钢骨架
      var railH = 1.1;
      box(len, railH, 0.08, cx, y + railH / 2, cz - bw / 2 + 0.04, matGlass, false);
      box(len, railH, 0.08, cx, y + railH / 2, cz + bw / 2 - 0.04, matGlass, false);
      box(len, 0.1, 0.1, cx, y + railH, cz - bw / 2 + 0.04, matMetal, false);
      box(len, 0.1, 0.1, cx, y + railH, cz + bw / 2 - 0.04, matMetal, false);
      // 钢骨架竖肋
      var ribs = 4;
      for (var r = 0; r <= ribs; r++) {
        var rx = xA + (len * r) / ribs;
        box(0.08, railH, 0.1, rx, y + railH / 2, cz - bw / 2 + 0.04, matMetal, false);
        box(0.08, railH, 0.1, rx, y + railH / 2, cz + bw / 2 - 0.04, matMetal, false);
      }
      // 发光灯带（桥面两侧）
      box(len, 0.05, 0.06, cx, y + 0.05, cz - bw / 2 + 0.08, matNeon, false);
      box(len, 0.05, 0.06, cx, y + 0.05, cz + bw / 2 - 0.08, matNeon, false);
      // 考据：小方趣生活1 第25章 空中廊桥桥头指示牌
      sign('← A馆', xA + 0.15, y + 1.7, cz, Math.PI / 2, 1.5, 0.7, '#16323f', '#bff2ff');
      sign('B馆 →', xB - 0.15, y + 1.7, cz, -Math.PI / 2, 1.5, 0.7, '#16323f', '#bff2ff');
      // 桥面站立碰撞
      coll(cx, cz, len, bw, -2, y, 'bridge_deck');
    });
  }

  // ---------- 4) A 馆天台：铺面 + 女儿墙/护栏 + 花园 ----------
  function buildRoof() {
    var A = R.mallA, roofY = A.roofY;
    var x0 = A.x0, x1 = A.x1, z0 = A.z0, z1 = A.z1;
    var W = A.w, D = A.d, cx = A.cx, cz = A.cz;

    // 整片天台铺面
    box(W, 0.2, D, cx, roofY - 0.1, cz, matSlab, false);
    // 周边女儿墙 + 玻璃栏杆
    var parH = 1.05, parT = 0.26;
    box(W, parH, parT, cx, roofY + parH / 2, z1 - parT / 2, matWall, false);
    box(W, parH, parT, cx, roofY + parH / 2, z0 + parT / 2, matWall, false);
    box(parT, parH, D, x0 + parT / 2, roofY + parH / 2, cz, matWall, false);
    box(parT, parH, D, x1 - parT / 2, roofY + parH / 2, cz, matWall, false);
    // 玻璃栏杆（内贴女儿墙）
    box(W - 0.6, 0.85, 0.06, cx, roofY + 0.55, z1 - parT - 0.04, matGlass, false);
    box(W - 0.6, 0.85, 0.06, cx, roofY + 0.55, z0 + parT + 0.04, matGlass, false);
    box(0.06, 0.85, D - 0.6, x0 + parT + 0.04, roofY + 0.55, cz, matGlass, false);
    box(0.06, 0.85, D - 0.6, x1 - parT - 0.04, roofY + 0.55, cz, matGlass, false);
    // 霓虹轮廓灯带
    box(W, 0.08, 0.1, cx, roofY + parH + 0.05, z1 - parT / 2, matNeonPink, false);
    box(W, 0.08, 0.1, cx, roofY + parH + 0.05, z0 + parT / 2, matNeonPink, false);
    box(0.1, 0.08, D, x0 + parT / 2, roofY + parH + 0.05, cz, matNeonPink, false);
    box(0.1, 0.08, D, x1 - parT / 2, roofY + parH + 0.05, cz, matNeonPink, false);

    // 站立面（整片 deck）
    coll(cx, cz, W, D, -2, roofY, 'roof_deck');
    // 外沿护栏低墙碰撞
    coll(cx, z1 - 0.3, W, 0.6, roofY, roofY + parH, 'roof_par');
    coll(cx, z0 + 0.3, W, 0.6, roofY, roofY + parH, 'roof_par');
    coll(x0 + 0.3, cz, 0.6, D, roofY, roofY + parH, 'roof_par');
    coll(x1 - 0.3, cz, 0.6, D, roofY, roofY + parH, 'roof_par');

    // ---- 天台花园（roofGarden: x -254..-212）----
    var Gd = R.roofGarden;
    var gy = roofY;
    // 花坛两排
    function bed(x, z, w, d) {
      box(w, 0.34, d, x, gy + 0.17, z, std(0x7a5a3c, 0.7), false);
      var n = Math.max(3, Math.round(w / 0.9));
      for (var i = 0; i < n; i++) {
        sph(0.22, x - w / 2 + 0.5 + i * (w - 1) / (n - 1), gy + 0.45, z, std([0x5a9a50, 0x6fae5a, 0x4f8c46][i % 3], 0.8), 1.15);
      }
      coll(x, z, w, d, gy, gy + 0.5, 'roof_bed');
    }
    bed(Gd.x0 + 10.5, Gd.z0 + 8, 17, 2.4);
    bed(Gd.x0 + 10.5, Gd.z1 - 8, 17, 2.4);
    // 藤架（横梁 + 立柱）
    var tx = Gd.x0 + 10.5, tz = (Gd.z0 + Gd.z1) / 2;
    for (var p = 0; p < 4; p++) {
      var px = tx - 7 + p * 4.6;
      box(0.16, 2.2, 0.16, px, gy + 1.1, tz, matWood(), false);
    }
    box(15.2, 0.16, 0.4, tx, gy + 2.2, tz, matWood(), false);
    // 灯光步道（中轴）
    for (var s = 0; s < 6; s++) box(0.8, 0.05, 1.2, tx, gy + 0.03, Gd.z0 + 4 + s * 5.6, matNeon, false);
    // 考据：小方趣生活3 第127章 天台花园木平台/串灯/座椅补缺
    // 木平台（中轴步道）
    box(3.0, 0.06, 64, tx, gy + 0.03, tz, matWood(), false);
    // 藤架串灯（暖黄/青/粉交替，低面数小球）
    var lampGold = new THREE.MeshBasicMaterial({ color: 0xffd98a, toneMapped: false });
    var lampCols = [lampGold, matNeon, matNeonPink, lampGold, matNeon, matNeonPink];
    for (var sl = 0; sl < 6; sl++) {
      sph(0.09, tx - 6.5 + sl * 2.6, gy + 1.95, tz, lampCols[sl], 1);
    }
    // 花园座椅（咖啡座北侧）
    var bnx = Gd.x1 - 5, bnz = tz + 3.2;
    box(1.6, 0.08, 0.5, bnx, gy + 0.46, bnz, matWood(), false);
    box(0.08, 0.46, 0.44, bnx - 0.6, gy + 0.23, bnz, matMetal, false);
    box(0.08, 0.46, 0.44, bnx + 0.6, gy + 0.23, bnz, matMetal, false);
    // 咖啡座（花园中段东侧）
    var cfx = Gd.x1 - 5, cfz = tz;
    cyl(0.55, 0.55, 0.07, cfx, gy + 0.74, cfz, matWood(), 16);
    cyl(0.08, 0.1, 0.72, cfx, gy + 0.36, cfz, matMetal, 10);
    coll(cfx, cfz, 2.2, 1.8, gy, gy + 0.9, 'roof_cafe');
    // 全息「空中花园」标
    sign('空 中 花 园', tx, gy + 2.6, Gd.z0 + 1.2, 0, 7.0, 1.0, 'rgba(20,60,70,0.55)', '#bff2ff');

    // ---- amuse 区入口霓虹拱门（区内永久物留给 rides.js） ----
    var ax = -172, az = 224.8, aw = 8.0, ah = 3.0;
    box(0.24, ah, 0.24, ax - aw / 2, roofY + ah / 2, az, matMetal, false);
    box(0.24, ah, 0.24, ax + aw / 2, roofY + ah / 2, az, matMetal, false);
    box(aw, 0.24, 0.24, ax, roofY + ah, az, matMetal, false);
    box(aw, 0.08, 0.12, ax, roofY + ah + 0.06, az, matNeonPink, false);
    sign('天台游乐场', ax, roofY + ah - 0.6, az - 0.15, Math.PI, 7.0, 0.9, '#3a1d33', '#ffb7d6');
  }
  function matWood() { return std(0x8a6a44, 0.6); }

  // ---------- 5) 户外广场 ----------
  function buildPlaza() {
    var P = R.plaza;
    var x0 = P.x0, x1 = P.x1, z0 = P.z0, z1 = P.z1, y = P.y;
    var W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;

    // 彩绘铺装（分色条带）
    box(W, 0.06, D, cx, y, cz, std(0xb9c2c4, 0.8), false);
    var bands = 4;
    for (var b = 0; b < bands; b++) {
      var bx = x0 + (W * (b + 0.5)) / bands;
      box(W / bands - 0.2, 0.04, D, bx, y + 0.02, cz, std([0xc9d2d4, 0xbcc8cc, 0xd2dad9, 0xc2cdd0][b], 0.8), false);
    }
    // 中央通行通道（≥6m，沿 x≈-200 南北向，留空不摆设施）
    // 中央霓虹雕塑 / 全息喷泉（偏西，让出中央 ≥6m 通行通道，不压 A/B 馆门）
    var fx = -188, fz = 238;
    cyl(2.2, 2.4, 0.3, fx, y + 0.15, fz, std(0x9aa6a8, 0.6), 24);
    cyl(1.5, 1.7, 0.24, fx, y + 0.42, fz, std(0xbcc6c8, 0.6), 20);
    sph(0.7, fx, y + 1.4, fz, matNeon, 1.2);
    cyl(0.1, 0.16, 1.4, fx, y + 0.9, fz, matNeonPink, 10);
    coll(fx, fz, 4.4, 4.4, y, y + 1.6, 'plaza_fountain');

    // 霓虹拱门「方岛中心广场」（广场南侧入口，z≈244 内侧）
    var archX = -199, archZ = 242.6, archW = 9.0, archH = 3.4;
    box(0.3, archH, 0.3, archX - archW / 2, y + archH / 2, archZ, matMetal, false);
    box(0.3, archH, 0.3, archX + archW / 2, y + archH / 2, archZ, matMetal, false);
    box(archW, 0.3, 0.3, archX, y + archH, archZ, matMetal, false);
    box(archW, 0.1, 0.12, archX, y + archH + 0.05, archZ, matNeon, false);
    sign('方 岛 中 心 广 场', archX, y + archH - 0.7, archZ - 0.18, Math.PI, 8.0, 1.0, '#1d3346', '#eaf6ff');

    // 长椅 + 花坛（东西两侧，避开门前 3m）
    function bench(x, z, ry) {
      var m = box(1.8, 0.08, 0.5, x, y + 0.46, z, matWood(), false);
      if (ry) m.rotation.y = ry;
      box(0.08, 0.46, 0.46, x - 0.7, y + 0.23, z, matMetal, false);
      box(0.08, 0.46, 0.46, x + 0.7, y + 0.23, z, matMetal, false);
      coll(x, z, 1.9, 0.7, y, y + 0.9, 'plaza_bench');
    }
    bench(-246, 232, Math.PI / 2); bench(-152, 232, -Math.PI / 2);
    bench(-246, 240, Math.PI / 2); bench(-152, 240, -Math.PI / 2);
    // 花坛
    function plazaBed(x, z, w, d) {
      box(w, 0.3, d, x, y + 0.15, z, std(0x7a5a3c, 0.7), false);
      sph(0.24, x - w / 2 + 0.5, y + 0.42, z, std(0x6fae5a, 0.8), 1.1);
      sph(0.24, x + w / 2 - 0.5, y + 0.42, z, std(0x5a9a50, 0.8), 1.1);
      coll(x, z, w, d, y, y + 0.45, 'plaza_bed');
    }
    plazaBed(-246, 236, 3.0, 2.2); plazaBed(-152, 236, 3.0, 2.2);

    // 市集小摊（东侧沿，不挡 B 馆门 -131.5,226.5 与通道）
    for (var k = 0; k < 3; k++) {
      var sx = -160 - k * 3.4, sz = 230;
      box(2.6, 0.9, 1.8, sx, y + 0.45, sz, matWood(), false);
      box(2.8, 0.1, 2.0, sx, y + 1.5, sz, std(0xd05a7a, 0.7), false);
      coll(sx, sz, 2.8, 2.0, y, y + 1.5, 'plaza_stall');
    }

    // 发光导视线：指向 A 馆门 (-200,225.6) 与 B 馆门 (-131.5,226.5)
    var lineMat = matNeon;
    for (var g2 = 0; g2 < 8; g2++) {
      var lz = 228 + g2 * 2.0;
      box(0.12, 0.04, 1.4, -200, y + 0.03, lz, lineMat, false);   // → A 馆
      box(0.12, 0.04, 1.4, -131.5, y + 0.03, lz, lineMat, false);  // → B 馆
    }

    // 考据：小方趣生活1 第25章 广场节庆小红灯笼/旗串；小方趣生活1 第1章 广场导视/长椅/花坛补缺
    // 节庆旗串（两立柱之间微垂）
    var fpL = -236, fpR = -156, fpZ = 238, fpH = 2.6;
    box(0.22, fpH, 0.22, fpL, y + fpH / 2, fpZ, matMetal, false);
    box(0.22, fpH, 0.22, fpR, y + fpH / 2, fpZ, matMetal, false);
    var pennM = [0xc43a3a, 0xe8b64c, 0x3f7aa8, 0xd05a9a].map(function (c) {
      return new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
    });
    for (var pn = 0; pn < 7; pn++) {
      var pt = (pn + 0.5) / 7;
      var px = fpL + (fpR - fpL) * pt;
      var py = y + fpH - 0.28 * Math.sin(Math.PI * pt);
      var pm = box(0.34, 0.34, 0.05, px, py, fpZ, pennM[pn % 4], false);
      pm.rotation.z = 0.12 * (pn % 2 ? 1 : -1);
    }
    // 垃圾桶（沿西侧/东侧留白，不堵门与通道）
    cyl(0.28, 0.26, 0.8, -184, y + 0.4, 235, matMetal, 12);
    cyl(0.28, 0.26, 0.8, -234, y + 0.4, 241, matMetal, 12);
    // 树池（广场南北两角）
    function treePool(x, z) {
      cyl(1.1, 1.15, 0.35, x, y + 0.175, z, std(0x7a5a3c, 0.7), 16);
      sph(0.5, x, y + 0.7, z, std(0x5a9a50, 0.8), 1.15);
    }
    treePool(-249, 243); treePool(-149, 243);
  }

  // ---------- 入口交互点 ----------
  function registerEntrance() {
    if (!(XF.game && XF.game.registerInteractable)) return;
    var door = R.bEntrance;
    XF.game.registerInteractable({
      id: 'mallb_entrance', x: door.x, z: door.z, r: 4.0,
      label: '进入 · 方岛中心商场 B馆',
      action: function () { XF.world.interiors.enter('mallb_1f'); }
    });
  }

  // ---------- 首帧 init 一次 ----------
  var inited = false;
  function init() {
    if (inited) return;
    var scene = (XF.engine && XF.engine.scene) || XF.world.scene;
    if (!scene) return;
    G = new THREE.Group(); G.name = 'r23_mall';
    clearB();
    buildMallB();
    buildBridges();
    buildRoof();
    buildPlaza();
    buildEntranceDecor();
    scene.add(G);
    registerEntrance();
    if (XF.player && XF.player.rebuildGrid) XF.player.rebuildGrid();
    inited = true;
  }

  XF.engine = XF.engine || {};
  if (XF.engine.register) {
    XF.engine.register(function () {
      var ready = XF.world && XF.world.city && XF.world.city.ready;
      if (!ready) return;
      if (XF.game && XF.game.mode && XF.game.mode !== 'play' && XF.game.mode !== 'explore') return;
      if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return;
      if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return;
      init();
    });
  } else {
    init();
  }
})();
