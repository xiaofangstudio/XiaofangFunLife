/* civic_int.js —— R70 补齐「剧情要用、世界里却没有」的四套公共室内
 *   1) hosp_1f     方岛医院 · 门诊大厅（挂号 / 导诊 / 候诊 / 影像 / 采血 / 取药 / 静谈室 / 电梯厅）
 *   2) hosp_ward   方岛医院 · 住院部病房（四张病床 / 护士站 / 输液架 / 陪护椅）
 *   3) clinic_east 社区医疗中心 · 门诊（导诊 / 候诊 / 苏明医生诊室 / 静谈室 / 采血窗口）
 *   4) fengnian_b1 方岛中心商场 B1 · 丰年惠市（扶梯 / 购物车 / 生鲜 / 冷冻 / 零食 / 年货 / 收银）
 *   5) bookshop    方岛书城（一层漫画畅销榜 + 二层科普编程 + 收银台 / 阅读角）
 * 考据：小方趣生活1 第10章（社区医疗中心·静谈室）、第13章（书城）、第25章（B1 丰年惠市年货采购）、
 *       第72章（通勤途中急性肠胃痉挛 → 医院门诊）；小方趣生活2 第98章（生物实验楼·消毒水气味）。
 * 说明：本模块只往 XF.world.interiors.defs 塞 def，几何、碰撞、交互点全在本文件内自建；
 *       入口交互点由 attach() 注册（boot.js 的 wrapInteriorSpots 里调用）。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var I = XF.world.interiors;
  if (!I || !I.defs) return;

  // ---------- 材质与小工具 ----------
  function std(c, r, m, e) {
    return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.85 : r, metalness: m || 0, emissive: e || 0x000000 });
  }
  function bx(g, w, h, d, x, y, z, mat, cast) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); if (cast) m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  }
  function cyl(g, rt, rb, h, x, y, z, mat, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb === undefined ? rt : rb, h, seg || 12), mat);
    m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m;
  }
  function coll(lx, lz, w, d, y0, y1, tag) {
    if (XF.world.addBox) XF.world.addBox(I.curOrigin.x + lx, I.curOrigin.z + lz, w, d, y0, y1, tag || 'civic');
  }
  function spot(def, id, lx, lz, r, label, action, opts) {
    opts = opts || {};
    def.spots.push({
      id: id, x: I.curOrigin.x + lx, z: I.curOrigin.z + lz, y: opts.y, r: r,
      label: label, action: action, lx: lx, lz: lz
    });
  }
  function sign(g, text, x, y, z, ry, w, h, opt) {
    opt = opt || {};
    var mt = XF.world.mats;
    if (!mt || !mt.textTexture) return null;
    var tex = mt.textTexture(text, { w: opt.tw || 640, h: opt.th || 128, bg: opt.bg || '#123a4c', fg: opt.fg || '#eef8ff', size: opt.size || 52 });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m); return m;
  }
  function addLight(g, x, y, z, color, intensity, dist) {
    var l = new THREE.PointLight(color || 0xfff4e2, intensity === undefined ? 0.9 : intensity, dist || 18, 1.7);
    l.position.set(x, y, z); g.add(l); return l;
  }
  // 贴墙暖光灯带
  function strip(g, x, y, z, len, color) {
    var m = new THREE.MeshBasicMaterial({ color: color || 0xffe9c8 });
    bx(g, len, 0.05, 0.16, x, y, z, m, false);
  }
  // 一盆绿植
  function plant(g, x, y, z, s) {
    s = s || 1;
    cyl(g, 0.17 * s, 0.14 * s, 0.24 * s, x, y + 0.12 * s, z, std(0xb0694a, 0.8), 10);
    bx(g, 0.22 * s, 0.3 * s, 0.22 * s, x, y + 0.4 * s, z, std(0x4b7a3e, 0.9), false);
    bx(g, 0.13 * s, 0.22 * s, 0.13 * s, x + 0.1 * s, y + 0.58 * s, z, std(0x5d9a50, 0.9), false);
  }
  // R73：护士 / 病人 / 医生 / 顾客（静态布景，不做 AI）——统一改用主角同款 FangActor 建模
  //（亮青蓝圆角方块 + 胶囊眼），废除旧积木小人（肉色脸/四肢）。旧参数映射：body→蓝色系
  //（白大褂/白制服→浅蓝，深色→深蓝），cap→帽饰，mask 忽略（方族没有口罩，靠颜色区分身份）。
  var _npcBlueCI = [0x18c4e8, 0x24b2e2, 0x3cc2ec, 0x1aa6d6, 0x2fbce8, 0x14b0e0, 0x40c6ee, 0x28b8e4, 0x2b7fb8, 0x1f5f8f];
  function person(g, x, y, z, ry, opt) {
    opt = opt || {};
    var s = (opt.s || 1) * 1.02;
    var pick = _npcBlueCI[Math.abs(Math.round(x * 17 + z * 7 + (ry || 0) * 11)) % _npcBlueCI.length];
    var col = pick;
    if (opt.body !== undefined) {
      var br = (opt.body >> 16) & 0xff, bg = (opt.body >> 8) & 0xff, bb = opt.body & 0xff;
      var lum = br * 0.6 + bg * 1.0 + bb * 0.4;
      if (lum > 560) col = 0xbfe4f2;          // 白大褂 / 浅色制服 → 浅蓝
      else if (lum < 260 && pick > 0x2a90c0) col = 0x1f5f8f; // 深色制服 → 深蓝
    }
    var prof = { name: '方族居民', color: col, scale: s };
    if (opt.cap) { prof.acc = 'cap'; prof.accColor = 0xeef4f8; }
    var a = new XF.actors.FangActor(prof);
    a.group.position.set(x, y, z);
    a.group.rotation.y = ry || 0;
    a.group.traverse(function (o) { o.name = "npc"; }); // realism_mat 见到 npc 名字会跳过，避免静态居民被按颜色套上砖纹/木纹
    g.add(a.group);
    return a.group;
  }
  // 吊顶灯带（一排）
  function ceilLamps(g, w, d, h, color) {
    var m = new THREE.MeshBasicMaterial({ color: color || 0xfff3d8 });
    var n = Math.max(2, Math.round(w / 6));
    for (var i = 0; i < n; i++) {
      var lx = -w / 2 + (i + 0.5) * (w / n);
      bx(g, Math.min(2.0, w / n * 0.6), 0.06, 0.5, lx, h - 0.05, 0, m, false);
    }
  }

  // 地砖贴图（自带网格缝 + 轻微污渍，避免大面积纯色发白发糊）
  var _texCache = {};
  function gridTex(key, base, line, rep, stain) {
    if (_texCache[key]) return _texCache[key];
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    // 轻微色差块，让地面不是死板的纯色
    for (var i = 0; i < 64; i++) {
      x.fillStyle = 'rgba(255,255,255,' + (0.012 + Math.random() * 0.03).toFixed(3) + ')';
      var px = (i % 8) * 32, py = Math.floor(i / 8) * 32;
      x.fillRect(px, py, 32, 32);
    }
    if (stain) {
      for (var s = 0; s < 26; s++) {
        x.fillStyle = 'rgba(120,130,128,' + (0.02 + Math.random() * 0.05).toFixed(3) + ')';
        x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, 5 + Math.random() * 22, 0, 6.283); x.fill();
      }
    }
    x.strokeStyle = line; x.lineWidth = 3;
    for (var g2 = 0; g2 <= 4; g2++) {
      var p = g2 * 64;
      x.beginPath(); x.moveTo(p, 0); x.lineTo(p, 256); x.stroke();
      x.beginPath(); x.moveTo(0, p); x.lineTo(256, p); x.stroke();
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep || 8, rep || 8);
    t.anisotropy = 4;
    _texCache[key] = t;
    return t;
  }

  /* 房间外壳：地板 / 天花 / 三面实墙 / 南墙按门洞切开 + 自动门玻璃 + 碰撞
   * opt: {floor, wall, ceil, skirt, band, floorMap, floorBase, floorLine, floorRep, doorW, doorX, doorH, lamp} */
  function roomShell(g, w, d, h, opt) {
    opt = opt || {};
    var floorTex = opt.floorMap ? gridTex(opt.floorMap, opt.floorBase || '#cdd6d4', opt.floorLine || '#adb9b6', opt.floorRep || 8, opt.floorStain) : null;
    var floorM = floorTex
      ? new THREE.MeshStandardMaterial({ map: floorTex, color: 0xffffff, roughness: 0.66, metalness: 0.0 })
      : std(opt.floor === undefined ? 0xcfc6b4 : opt.floor, 0.72);
    var wallM = std(opt.wall === undefined ? 0xf0ece2 : opt.wall, 0.92);
    var ceilM = std(opt.ceil === undefined ? 0xf8f8f6 : opt.ceil, 0.96);
    bx(g, w, 0.12, d, 0, -0.06, 0, floorM, false).receiveShadow = true;
    bx(g, w, 0.16, d, 0, h + 0.08, 0, ceilM, false);
    bx(g, w + 0.6, h, 0.3, 0, h / 2, -d / 2 - 0.15, wallM, false);
    bx(g, 0.3, h, d, -w / 2 - 0.15, h / 2, 0, wallM, false);
    bx(g, 0.3, h, d, w / 2 + 0.15, h / 2, 0, wallM, false);
    var doorW = opt.doorW === undefined ? 3.2 : opt.doorW, doorX = opt.doorX || 0, doorH = opt.doorH || 2.5;
    var lLen = (doorX - doorW / 2) - (-w / 2 - 0.3);
    var rLen = (w / 2 + 0.3) - (doorX + doorW / 2);
    if (lLen > 0.05) bx(g, lLen, h, 0.3, (-w / 2 - 0.3) + lLen / 2, h / 2, d / 2 + 0.15, wallM, false);
    if (rLen > 0.05) bx(g, rLen, h, 0.3, (w / 2 + 0.3) - rLen / 2, h / 2, d / 2 + 0.15, wallM, false);
    if (h > doorH) bx(g, doorW, h - doorH, 0.3, doorX, doorH + (h - doorH) / 2, d / 2 + 0.15, wallM, false);
    // 踢脚线
    var sk = std(opt.skirt === undefined ? 0xe2dcd0 : opt.skirt, 0.72);
    bx(g, w, 0.14, 0.06, 0, 0.07, -d / 2 + 0.03, sk);
    bx(g, 0.06, 0.14, d, -w / 2 + 0.03, 0.07, 0, sk);
    bx(g, 0.06, 0.14, d, w / 2 - 0.03, 0.07, 0, sk);
    // 墙裙（1.1m 高的护墙板/瓷砖，医院和超市最典型的"上白下色"，也把整面白墙的糊感压下去）
    if (opt.wain) {
      var wnM = std(opt.wain, 0.88);
      bx(g, w, 1.1, 0.06, 0, 0.55, -d / 2 + 0.015, wnM, false);
      bx(g, 0.06, 1.1, d, -w / 2 + 0.015, 0.55, 0, wnM, false);
      bx(g, 0.06, 1.1, d, w / 2 - 0.015, 0.55, 0, wnM, false);
      var bnw = doorW / 2;
      var lsw = w / 2 - bnw;
      if (lsw > 0.1) {
        bx(g, lsw, 1.1, 0.06, -w / 2 + lsw / 2, 0.55, d / 2 - 0.015, wnM, false);
        bx(g, lsw, 1.1, 0.06, w / 2 - lsw / 2, 0.55, d / 2 - 0.015, wnM, false);
      }
      // 墙裙上沿压条
      var cpM = std(opt.wainCap === undefined ? 0x8fa3a0 : opt.wainCap, 0.7);
      bx(g, w, 0.06, 0.1, 0, 1.13, -d / 2 + 0.03, cpM, false);
      bx(g, 0.1, 0.06, d, -w / 2 + 0.03, 1.13, 0, cpM, false);
      bx(g, 0.1, 0.06, d, w / 2 - 0.03, 1.13, 0, cpM, false);
    }
    // 腰线（墙裙上方一条略深的色带，避免大面积白墙发糊）
    if (opt.band !== 0) {
      var bm = std(opt.band === undefined ? 0xd3dfdc : opt.band, 0.82);
      bx(g, w, 0.09, 0.04, 0, 1.12, -d / 2 + 0.02, bm, false);
      bx(g, 0.04, 0.09, d, -w / 2 + 0.02, 1.12, 0, bm, false);
      bx(g, 0.04, 0.09, d, w / 2 - 0.02, 1.12, 0, bm, false);
      var bw2 = doorW / 2;
      bx(g, w / 2 - bw2 - 0.3, 0.09, 0.04, -(w / 4 + bw2 / 2), 1.12, d / 2 - 0.02, bm, false);
      bx(g, w / 2 - bw2 - 0.3, 0.09, 0.04, (w / 4 + bw2 / 2), 1.12, d / 2 - 0.02, bm, false);
    }
    // 碰撞
    coll(0, 0, w + 2, d + 2, -1.0, 0.02, 'ci_floor');
    coll(0, -d / 2 - 0.3, w + 1, 0.6, 0, h + 1, 'ci_wall');
    coll(-w / 2 - 0.3, 0, 0.6, d + 1, 0, h + 1, 'ci_wall');
    coll(w / 2 + 0.3, 0, 0.6, d + 1, 0, h + 1, 'ci_wall');
    if (lLen > 0.05) coll((-w / 2 - 0.3) + lLen / 2, d / 2 + 0.3, lLen, 0.6, 0, h + 1, 'ci_wall');
    if (rLen > 0.05) coll((w / 2 + 0.3) - rLen / 2, d / 2 + 0.3, rLen, 0.6, 0, h + 1, 'ci_wall');
    // 自动门：两片玻璃 + 门框（关门状态也挡人，出门走交互点）
    var fr = std(0x8d99a2, 0.5, 0.35), gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
    bx(g, 0.16, doorH + 0.1, 0.44, doorX - doorW / 2 - 0.08, (doorH + 0.1) / 2, d / 2 + 0.04, fr, false);
    bx(g, 0.16, doorH + 0.1, 0.44, doorX + doorW / 2 + 0.08, (doorH + 0.1) / 2, d / 2 + 0.04, fr, false);
    bx(g, doorW + 0.3, 0.14, 0.44, doorX, doorH + 0.07, d / 2 + 0.04, fr, false);
    var pw = doorW / 2 - 0.1;
    [doorX - pw / 2 - 0.02, doorX + pw / 2 + 0.02].forEach(function (px) {
      bx(g, pw, doorH - 0.12, 0.05, px, (doorH - 0.12) / 2 + 0.04, d / 2 + 0.02, gl, false);
      bx(g, pw, 0.08, 0.07, px, 0.5, d / 2 + 0.02, fr, false);
      bx(g, 0.05, doorH - 0.2, 0.07, px + (px < doorX ? pw / 2 - 0.03 : -pw / 2 + 0.03), (doorH - 0.12) / 2 + 0.04, d / 2 + 0.02, fr, false);
    });
    coll(doorX, d / 2 + 0.02, doorW, 0.16, 0, doorH, 'ci_door');
    ceilLamps(g, w, d, h, opt.lamp);
  }

  /* ============================================================
   * 1) 方岛医院 · 门诊大厅
   * ============================================================ */
  I.defs.push({
    id: 'hosp_1f', name: '方岛医院 · 门诊大厅',
    w: 30, d: 22, h: 4.8, origin: { x: 9420, z: 9420 },
    entry: { x: 0, z: 9.0, y: 0.06, ry: 0 },
    exitPos: { x: 650, z: -550.4, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 30, D = 22, H = 4.8;
      roomShell(g, W, D, H, { floorMap: 'hp1', floorBase: '#7f9492', floorLine: '#637674', floorRep: 10, floorStain: 1, wall: 0xdfe3da, ceil: 0xf1f3f0, skirt: 0x9daba7, wain: 0x5e8f88, wainCap: 0x2c4a47, band: 0xd2e0dc, doorW: 3.6, doorH: 2.6, lamp: 0xf2fbff });
      var mint = std(0xd9ece8, 0.8), steel = std(0xa8b4ba, 0.45, 0.4), wood = std(0xb08a5e, 0.7);
      var white = std(0xf6f9f8, 0.8), soft = std(0x2f5d6b, 0.7);

      // ---- 地面导引：黄线 + 绿十字 + 方向箭头 ----
      var lineM = new THREE.MeshBasicMaterial({ color: 0xe8d68a });
      bx(g, 0.18, 0.012, 12, 0, 0.02, 4.5, lineM, false);
      bx(g, 0.18, 0.012, 12, -3.4, 0.02, 4.5, lineM, false);
      bx(g, 0.18, 0.012, 12, 3.4, 0.02, 4.5, lineM, false);
      var crossM = new THREE.MeshBasicMaterial({ color: 0x7fc3a8 });
      bx(g, 1.5, 0.014, 0.5, 0, 0.024, 9.2, crossM, false);
      bx(g, 0.5, 0.014, 1.5, 0, 0.024, 9.2, crossM, false);

      // ---- 西墙：挂号窗口 ×5 + 叫号屏 ----
      bx(g, 0.5, 1.15, 9.0, -14.6, 0.58, 0.5, wood, true);           // 柜台
      bx(g, 0.9, 0.08, 9.2, -14.35, 1.18, 0.5, std(0xf2ece0, 0.6), false);
      for (var rw = 0; rw < 5; rw++) {
        var rz = -3.2 + rw * 1.85;
        bx(g, 0.06, 1.5, 1.6, -14.9, 1.85, rz, std(0xbcd6d2, 0.5), false);  // 磨砂隔断
        bx(g, 0.12, 0.9, 1.2, -14.62, 2.6, rz, std(0xdfeaec, 0.6), false); // 窗口上方灯箱
        sign(g, ['挂号', '挂号', '收费', '挂号', '医保'][rw], -14.52, 2.6, rz, Math.PI / 2, 1.1, 0.54, { tw: 256, th: 128, bg: '#2b6b7a', fg: '#eaf9ff', size: 62 });
        // 窗口内的工作人员
        person(g, -15.4, 0.05, rz, Math.PI / 2, { body: 0xdceef2, cap: true, s: 0.95 });
      }
      coll(-14.6, 0.5, 1.1, 9.2, 0, 1.3, 'hp_counter');
      var csM = std(0x1e2b31, 0.6);
      bx(g, 0.1, 0.9, 2.6, -14.72, 3.3, 3.6, csM, false);
      sign(g, '门诊叫号  A032 → 3 号窗口', -14.64, 3.3, 3.6, Math.PI / 2, 2.5, 0.72, { tw: 768, th: 192, bg: '#0d2a36', fg: '#7ce6c0', size: 44 });

      // ---- 中央：圆形导诊台 ----
      cyl(g, 2.5, 2.5, 1.1, 0, 0.55, 2.6, std(0xd4e0dc, 0.78), 26);
      cyl(g, 2.56, 2.56, 0.16, 0, 0.9, 2.6, std(0x4e8b93, 0.6, 0.15), 26);
      cyl(g, 2.66, 2.66, 0.09, 0, 1.13, 2.6, mint, 26);
      cyl(g, 0.9, 0.9, 0.06, 0, 1.16, 2.6, std(0xdfe9e6, 0.7), 20);
      coll(0, 2.6, 5.3, 5.3, 0, 1.2, 'hp_desk');
      // 导诊台上的立牌 + 分诊触屏
      bx(g, 0.62, 0.42, 0.05, 1.6, 1.4, 2.6, std(0x2a3a42, 0.5), false);
      bx(g, 0.54, 0.34, 0.03, 1.6, 1.4, 2.56, new THREE.MeshBasicMaterial({ color: 0x66c9a8 }), false);
      sign(g, '导 诊 台', 0, 1.55, 0.2, 0, 3.2, 0.6, { tw: 512, th: 96, bg: '#2b6b7a', fg: '#eaf9ff', size: 60 });
      person(g, -0.9, 0.05, 3.6, 0.2, { body: 0xf2fbfd, cap: true, mask: true, s: 0.95 });
      person(g, 1.1, 0.05, 3.5, -0.4, { body: 0xf2fbfd, cap: true, mask: true, s: 0.95 });

      // ---- 候诊区：两排连排椅（西 / 东） ----
      function benchRow(cx, cz, n, ry) {
        for (var i = 0; i < n; i++) {
          var x = cx + (ry ? 0 : i * 1.14), z = cz + (ry ? i * 1.14 : 0);
          bx(g, ry ? 1.0 : 1.06, 0.1, ry ? 1.06 : 1.0, x, 0.44, z, std(0x84a8ad, 0.75), false);
          bx(g, ry ? 0.1 : 1.06, 0.5, ry ? 1.06 : 0.1, x + (ry ? 0.48 : 0), 0.72, z + (ry ? 0 : 0.48), std(0x6f949a, 0.75), false);
          bx(g, 0.08, 0.44, 0.08, x, 0.22, z, steel, false);
        }
        coll(cx + (ry ? 0 : (n - 1) * 0.57), cz + (ry ? (n - 1) * 0.57 : 0), ry ? 1.1 : n * 1.14, ry ? n * 1.14 : 1.1, 0, 0.95, 'hp_bench');
      }
      benchRow(-10.4, 6.0, 6, 0);
      benchRow(-10.4, 8.2, 6, 0);
      benchRow(4.6, 6.0, 6, 0);
      benchRow(4.6, 8.2, 6, 0);
      // 候诊的病人
      [[-10.0, 6.0, 1.6], [-8.9, 6.0, 1.6], [-8.0, 8.2, 0.1], [5.4, 6.0, -1.6], [7.5, 8.2, 3.1]].forEach(function (p, pi) {
        person(g, p[0], 0.5, p[1], p[2], { body: [0x8fa8b8, 0xa8b0a0, 0xb9a89a, 0x9aa8b8, 0xc0b2a2][pi], mask: true, s: 0.94 });
      });

      // ---- 北墙：电梯厅（两台） + 静谈室 + 影像 / 采血 ----
      // 电梯门（x -2.2 / 1.8）
      [-2.4, 1.8].forEach(function (ex) {
        bx(g, 2.5, 3.0, 0.16, ex, 1.5, -D / 2 + 0.08, std(0xb9c4c8, 0.42, 0.5), false);
        bx(g, 1.1, 2.5, 0.06, ex - 0.58, 1.28, -D / 2 + 0.18, steel, false);
        bx(g, 1.1, 2.5, 0.06, ex + 0.58, 1.28, -D / 2 + 0.18, steel, false);
        sign(g, '住院部电梯', ex, 3.5, -D / 2 + 0.2, 0, 2.6, 0.5, { tw: 512, th: 96, bg: '#1d4b58', fg: '#dff6ff', size: 50 });
        // 楼层指示灯
        bx(g, 0.5, 0.26, 0.08, ex, 3.05, -D / 2 + 0.2, new THREE.MeshBasicMaterial({ color: 0xd88a3a }), false);
      });
      // 电梯前的等候护栏
      bx(g, 7.6, 0.9, 0.1, -0.3, 0.45, -8.6, std(0xc8d2d4, 0.6), false);

      // 静谈室（西北角 7×6，开口朝东）
      (function quiet() {
        var qx0 = -14.4, qx1 = -7.4, qz0 = -10.4, qz1 = -4.4;
        var wm = std(0xf3ece2, 0.92);
        bx(g, 0.24, 3.4, qz1 - qz0, qx0, 1.7, (qz0 + qz1) / 2, wm, false);         // 西
        bx(g, qx1 - qx0, 3.4, 0.24, (qx0 + qx1) / 2, 1.7, qz0, wm, false);          // 北
        bx(g, qx1 - qx0, 3.4, 0.24, (qx0 + qx1) / 2, 1.7, qz1, wm, false);          // 南（靠大厅一侧，留门）
        bx(g, 0.24, 3.4, 2.0, qx1, 1.7, qz0 + 1.1, wm, false);                      // 东墙北段
        bx(g, 1.4, 3.4, 0.24, qx1, 1.7, qz1 - 0.7, wm, false);                      // 东墙南段
        coll(qx0, (qz0 + qz1) / 2, 0.5, qz1 - qz0, 0, 3.4, 'hp_quiet_wall');
        coll((qx0 + qx1) / 2, qz0, qx1 - qx0, 0.5, 0, 3.4, 'hp_quiet_wall');
        coll((qx0 + qx1) / 2, qz1, qx1 - qx0, 0.5, 0, 3.4, 'hp_quiet_wall');
        coll(qx1, qz0 + 1.1, 0.5, 2.0, 0, 3.4, 'hp_quiet_wall');
        coll(qx1, qz1 - 0.7, 1.4, 0.5, 0, 3.4, 'hp_quiet_wall');
        sign(g, '静 谈 室', qx1 + 0.16, 2.9, qz1 - 0.7, Math.PI / 2, 1.9, 0.5, { tw: 384, th: 96, bg: '#4a5f68', fg: '#eef7f6', size: 54 });
        // 室内：暖色沙发 + 小圆桌 + 绿植 + 落地灯 + 地毯
        bx(g, 4.2, 0.02, 3.4, -11.0, 0.03, -7.4, std(0xc9b49a, 0.9), false);
        bx(g, 3.0, 0.42, 1.1, -11.2, 0.24, -9.0, std(0xb08a72, 0.85), false);
        bx(g, 3.0, 0.5, 0.24, -11.2, 0.72, -9.5, std(0xa47f68, 0.85), false);
        bx(g, 1.0, 0.42, 1.1, -13.2, 0.24, -7.2, std(0xb08a72, 0.85), false);
        cyl(g, 0.42, 0.42, 0.42, -11.2, 0.24, -7.2, wood, 14);
        coll(-11.2, -9.2, 3.2, 1.4, 0, 0.9, 'hp_sofa');
        cyl(g, 0.05, 0.05, 1.7, -13.8, 0.85, -9.6, steel, 8);
        cyl(g, 0.3, 0.42, 0.42, -13.8, 1.75, -9.6, std(0xfff0cc, 0.6, 0, 0x3a2f1c), 12);
        plant(g, -7.9, 0.02, -4.9, 0.95);
        addLight(g, -11.0, 2.7, -7.2, 0xffe2b8, 1.1, 12);
      })();

      // 影像检查室（东北，x 3.2..9.6 / z -10.4..-5.0）
      (function imageRoom() {
        var wm = std(0xeef2f0, 0.92);
        bx(g, 6.8, 3.4, 0.24, 6.4, 1.7, -10.4, wm, false);
        bx(g, 6.8, 3.4, 0.24, 6.4, 1.7, -5.0, wm, false);
        bx(g, 0.24, 3.4, 5.6, 3.0, 1.7, -7.7, wm, false);
        bx(g, 0.24, 3.4, 5.6, 9.8, 1.7, -7.7, wm, false);
        sign(g, '影像检查 · CT / DR', 6.4, 2.9, -5.15, 0, 3.6, 0.56, { tw: 512, th: 96, bg: '#3a5560', fg: '#e9f6fb', size: 46 });
        // 白色胶囊舱
        var capM = std(0xeef4f6, 0.55);
        cyl(g, 1.05, 1.05, 3.4, 6.4, 1.3, -8.0, capM, 22).rotation.x = Math.PI / 2;
        cyl(g, 1.12, 1.12, 0.3, 6.4, 1.3, -9.5, std(0x9fb0b6, 0.5, 0.3), 22).rotation.x = Math.PI / 2;
        bx(g, 2.6, 0.5, 1.2, 6.4, 0.28, -6.6, std(0xc8d2d6, 0.7), false);
        coll(6.4, -8.0, 2.4, 4.2, 0, 2.4, 'hp_scanner');
      })();

      // 采血 / 检验窗口（东墙 z -3.6..2.4）
      bx(g, 0.5, 1.1, 6.4, 14.6, 0.55, -0.6, std(0xdce8ea, 0.7), true);
      bx(g, 0.9, 0.08, 6.6, 14.35, 1.14, -0.6, white, false);
      for (var bw = 0; bw < 3; bw++) {
        var bz = -2.6 + bw * 2.0;
        bx(g, 0.06, 1.3, 1.7, 14.9, 1.9, bz, std(0xcfe0e4, 0.5), false);
        sign(g, ['采血 1', '采血 2', '化验'], 14.52, 2.72, bz, -Math.PI / 2, 1.3, 0.5, { tw: 384, th: 96, bg: '#2b6b7a', fg: '#eaf9ff', size: 52 });
        person(g, 15.4, 0.05, bz, -Math.PI / 2, { body: 0xf4fbfd, cap: true, mask: true, s: 0.95 });
      }
      coll(14.6, -0.6, 1.1, 6.6, 0, 1.25, 'hp_counter');

      // 取药窗口（东墙 z 3.2..9.4）
      bx(g, 0.5, 1.2, 6.2, 14.6, 0.6, 6.3, std(0xe8efe9, 0.7), true);
      bx(g, 1.0, 0.08, 6.4, 14.3, 1.24, 6.3, std(0xf3efe4, 0.6), false);
      bx(g, 0.36, 2.2, 6.4, 14.92, 2.4, 6.3, std(0xc6d8d4, 0.6), false);
      sign(g, '取 药 窗 口', 14.5, 3.05, 6.3, -Math.PI / 2, 3.0, 0.6, { tw: 512, th: 96, bg: '#2b6b7a', fg: '#eaf9ff', size: 54 });
      sign(g, '凭电子处方取药 · 请核对姓名', 14.5, 2.3, 9.0, -Math.PI / 2, 3.0, 0.4, { tw: 640, th: 96, bg: '#f3efe4', fg: '#4a5f68', size: 38 });
      coll(14.6, 6.3, 1.1, 6.4, 0, 1.35, 'hp_counter');
      // 药架（东墙靠里）
      for (var sh = 0; sh < 4; sh++) bx(g, 0.5, 0.9, 5.6, 14.75, 2.2 + sh * 0.0, 6.3, std(0xd6e4e0, 0.7), false);

      // 轮椅 ×2 / 导览牌 / 洗手间
      [[-6.2, 9.4], [-5.0, 9.4]].forEach(function (q) {
        cyl(g, 0.34, 0.34, 0.08, q[0], 0.42, q[1], std(0x3f4750, 0.7), 14).rotation.z = Math.PI / 2;
        bx(g, 0.5, 0.08, 0.5, q[0], 0.44, q[1], std(0x5a6670, 0.8), false);
        bx(g, 0.5, 0.5, 0.06, q[0] + 0.22, 0.72, q[1], std(0x5a6670, 0.8), false);
      });
      coll(-5.6, 9.4, 2.6, 1.0, 0, 0.9, 'hp_wheelchair');
      sign(g, '门诊大厅 1F · 挂号 · 导诊 · 影像 · 采血 · 取药 · 住院部电梯', 0, 4.1, -9.2, 0, 12, 0.7, { tw: 1024, th: 96, bg: '#1d4b58', fg: '#dff6ff', size: 40 });
      sign(g, '← 静谈室      影像 / 采血 →', 0, 3.6, 7.4, 0, 8, 0.6, { tw: 1024, th: 96, bg: '#eef4f2', fg: '#3c5a62', size: 44 });

      // 灯
      addLight(g, 0, 4.2, 4.0, 0xf3fbff, 0.34, 26);
      addLight(g, -11.0, 4.2, -2.0, 0xf3fbff, 0.34, 18);
      addLight(g, 10.0, 4.2, 4.0, 0xf3fbff, 0.34, 18);

      // ---- 交互点 ----
      spot(def, 'hp_guide', 0, 5.0, 2.8, '导诊台登记 · 领体检指引单', function () {
        var G = XF.game;
        if (G.flag('hp_checked')) { XF.ui.dialogue.start([{ name: '护士', text: '你的体检单已经领过了，往西边挂号窗口或东边采血窗口走就行。' }]); return; }
        G.setFlag('hp_checked', true);
        XF.ui.dialogue.start([
          { name: '护士', text: '欢迎来方岛医院。先在这儿登记一下，我给你打一张体检指引单和电子手环。' },
          { name: '护士', text: '流程是：基础测量 → 影像检查 → 采血 → 回诊室看结果。静谈室在最里面那间，需要的话随时进去坐坐。' },
          { name: '小方', text: '（把电子手环套上）……这次应该不用动刀吧。', role: 'thought' }
        ]);
      });
      spot(def, 'hp_reg', -13.0, 0.4, 2.6, '挂号窗口 · 挂号 / 缴费', function () {
        var G = XF.game;
        if (!G.spend(20)) { XF.ui.hud.toast('方币不够，挂号要 20 方币'); return; }
        XF.ui.hud.toast('挂号完成 · 3 号窗口 · 20 方币');
      });
      spot(def, 'hp_wait', -10.4, 7.1, 2.8, '在候诊椅上坐一会儿', function () {
        XF.ui.dialogue.start([{ name: '旁白', text: '连排椅是凉的，塑料靠背有点硬。走廊那头的叫号屏滴了一声，一个名字跳出来，有人起身往里走。' }]);
        if (XF.game.state.satiety < 40) XF.game.state.satiety += 4;
      });
      spot(def, 'hp_scan', 6.4, -4.4, 2.6, '做影像检查（躺进白色胶囊舱）', function () {
        XF.game.setFlag('hp_scan_done', true);
        XF.ui.dialogue.start([
          { name: '放射科技师', text: '躺进去，双手放在身侧，别动。机器会绕着你转一圈，大概二十秒。' },
          { name: '旁白', text: '白色胶囊舱发出低低的嗡鸣，一圈冷白的光从眼前扫过去。' },
          { name: '小方', text: '（数到十七的时候，光停了。）', role: 'thought' }
        ]);
      });
      spot(def, 'hp_blood', 13.0, -0.6, 2.6, '采血窗口 · 抽一管血', function () {
        XF.game.setFlag('hp_blood_done', true);
        XF.ui.dialogue.start([
          { name: '检验师', text: '握拳，别紧张，就一下。' },
          { name: '旁白', text: '针尖几乎没感觉，只有一小片凉。止血棉按上去的时候，指腹传来一点钝钝的酸。' }
        ]);
      });
      spot(def, 'hp_pharmacy', 13.0, 6.3, 2.6, '取药窗口 · 领药', function () {
        var G = XF.game;
        if (G.flag('hp_meds')) { XF.ui.hud.toast('药已经取过了'); return; }
        G.setFlag('hp_meds', true);
        G.addItem('water', 1);
        XF.ui.dialogue.start([
          { name: '药师', text: '按说明吃，饭后半小时。这两天别吃太油的。' },
          { name: '旁白', text: '一板药、一瓶水，装进印着方岛医院十字标的纸袋里。' }
        ]);
      });
      spot(def, 'hp_quiet', -7.0, -7.2, 2.4, '走进静谈室', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '房间不大，布置得像一个温馨的客厅角落：柔软的沙发，暖色调的灯光，窗台上还放着绿植，完全没有医院的冰冷感。' },
          { name: '苏医生', text: '坐下吧，随便坐。今天不聊病情，聊点别的——你最近睡得好吗？' },
          { name: '小方', text: '（深呼吸）……还好。就是有时候会突然想起来。' },
          { name: '苏医生', text: '那就想起来。想的时候试着慢慢吸气四拍，停两拍，呼气六拍。来，跟着我。' }
        ]);
        XF.game.state.satiety = Math.max(XF.game.state.satiety, 60);
        XF.game.setFlag('hp_quiet_done', true);
      });
      spot(def, 'hp_lift', -0.3, -9.8, 2.6, '乘电梯上住院部', function () { I.enter('hosp_ward'); });
      spot(def, 'hp_exit', 0, 10.2, 2.4, '走出门诊大厅', function () { I.exit(); });
    }
  });

  /* ============================================================
   * 2) 方岛医院 · 住院部病房
   * ============================================================ */
  I.defs.push({
    id: 'hosp_ward', name: '方岛医院 · 住院部病房',
    w: 22, d: 15, h: 3.4, origin: { x: 9600, z: 9420 },
    entry: { x: 0, z: 5.6, y: 0.06, ry: 0 },
    exitPos: { x: 650, z: -550.4, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 22, D = 15, H = 3.4;
      roomShell(g, W, D, H, { floorMap: 'hpw', floorBase: '#8a968c', floorLine: '#6b776f', floorRep: 8, floorStain: 1, wall: 0xe4e2d2, ceil: 0xf2f4ef, skirt: 0xa2ada4, wain: 0x6a8570, wainCap: 0x3a4f3e, band: 0xd8e2de, doorW: 2.4, doorH: 2.3, lamp: 0xf6fbff });
      var steel = std(0xaab6bc, 0.42, 0.42), white = std(0xf7faf9, 0.8);
      var sheet = std(0xeaf1f4, 0.85), blanket = std(0xbcd6d2, 0.88);
      var wood = std(0xb08a5e, 0.72);

      // 护士站（入口右手）
      bx(g, 4.2, 1.05, 0.8, -6.6, 0.52, 5.2, wood, true);
      bx(g, 4.4, 0.08, 1.0, -6.6, 1.1, 5.2, white, false);
      coll(-6.6, 5.2, 4.4, 1.0, 0, 1.2, 'w_desk');
      bx(g, 0.56, 0.38, 0.05, -7.4, 1.36, 5.0, std(0x2a3036, 0.6), false);
      sign(g, '住 院 部 · 护 士 站', -6.6, 2.5, 4.6, 0, 4.0, 0.6, { tw: 640, th: 96, bg: '#2b6b7a', fg: '#eaf9ff', size: 50 });
      person(g, -7.6, 0.05, 4.9, Math.PI, { body: 0xf2fbfd, cap: true, mask: true, s: 0.95 });
      // 病历车 / 输液架
      bx(g, 0.6, 0.9, 0.45, -4.2, 0.45, 5.2, std(0xc8d2d4, 0.6), false);
      coll(-4.2, 5.2, 0.8, 0.6, 0, 1.0, 'w_cart');

      // 四张病床（北侧一排）
      var bedX = [-7.2, -2.4, 2.4, 7.2];
      bedX.forEach(function (bx0, i) {
        // 床架
        bx(g, 1.1, 0.12, 2.15, bx0, 0.52, -2.2, std(0xd6dee0, 0.55, 0.25), false);
        bx(g, 0.94, 0.16, 1.95, bx0, 0.64, -2.2, sheet, false);
        bx(g, 0.96, 0.1, 1.3, bx0, 0.73, -1.9, blanket, false);
        // 床头 / 床尾
        bx(g, 1.14, 0.7, 0.1, bx0, 0.85, -3.28, std(0xc9d4d6, 0.5, 0.3), false);
        bx(g, 1.14, 0.42, 0.09, bx0, 0.7, -1.12, std(0xc9d4d6, 0.5, 0.3), false);
        [-0.46, 0.46].forEach(function (ox2) {
          bx(g, 0.07, 0.5, 0.07, bx0 + ox2, 0.25, -3.2, steel, false);
          bx(g, 0.07, 0.5, 0.07, bx0 + ox2, 0.25, -1.2, steel, false);
        });
        coll(bx0, -2.2, 1.3, 2.4, 0, 0.95, 'w_bed');
        // 床头柜
        bx(g, 0.55, 0.62, 0.5, bx0 + 0.92, 0.31, -3.0, wood, false);
        // 输液架
        cyl(g, 0.04, 0.04, 1.9, bx0 - 0.78, 0.95, -3.0, steel, 8);
        cyl(g, 0.16, 0.16, 0.3, bx0 - 0.78, 1.95, -3.0, std(0xe8f4f8, 0.5), 10);
        bx(g, 0.5, 0.06, 0.06, bx0 - 0.55, 1.86, -3.0, steel, false);
        // 监护仪
        bx(g, 0.3, 0.26, 0.18, bx0 + 0.92, 0.75, -3.0, std(0x2b343a, 0.6), false);
        bx(g, 0.2, 0.14, 0.02, bx0 + 0.92, 0.77, -2.9, new THREE.MeshBasicMaterial({ color: i % 2 ? 0x6fe0b0 : 0x6fc0e0 }), false);
        // 隔帘轨道
        bx(g, 0.06, 0.06, 2.4, bx0 + 1.3, 2.9, -2.2, steel, false);
        bx(g, 0.03, 2.2, 2.2, bx0 + 1.3, 1.7, -2.2, std(0xdfe8ea, 0.9), false);
        // 病人（其中两张有病人）
        if (i === 0 || i === 3) {
          bx(g, 0.7, 0.22, 1.5, bx0, 0.82, -2.2, std(0xe8eef0, 0.85), false);
          bx(g, 0.26, 0.2, 0.24, bx0, 0.92, -2.9, std(0xe6c6a4, 0.85), false);
        }
      });
      // 陪护椅
      bx(g, 0.9, 0.4, 0.7, -4.8, 0.22, 0.4, std(0x8fa8ad, 0.8), false);
      bx(g, 0.9, 0.44, 0.1, -4.8, 0.62, 0.72, std(0x7d969b, 0.8), false);
      coll(-4.8, 0.4, 1.0, 0.9, 0, 0.9, 'w_chair');

      // 北墙窗（三扇，望出去是方岛的绿化带）
      [-7.2, 0, 7.2].forEach(function (wx2) {
        bx(g, 4.6, 1.7, 0.08, wx2, 2.0, -D / 2 + 0.2, std(0xbdd8de, 0.3, 0.1), false);
        bx(g, 4.8, 0.1, 0.16, wx2, 1.15, -D / 2 + 0.2, white, false);
        bx(g, 4.8, 0.1, 0.16, wx2, 2.86, -D / 2 + 0.2, white, false);
      });

      // 呼叫铃面板 / 住院须知
      bx(g, 1.6, 1.1, 0.06, 9.4, 1.8, -D / 2 + 0.22, std(0xf3f0e4, 0.85), false);
      sign(g, '住院须知', 9.4, 2.42, -D / 2 + 0.28, 0, 1.6, 0.36, { tw: 384, th: 96, bg: '#e8e0cc', fg: '#5a4a2e', size: 48 });
      sign(g, '今日值班：苏明 主治医师 · 查房 08:30', -9.6, 2.5, -D / 2 + 0.24, 0, 4.6, 0.44, { tw: 768, th: 96, bg: '#eef4f2', fg: '#3c5a62', size: 40 });

      addLight(g, 0, 3.0, 1.0, 0xf4fbff, 0.32, 22);
      addLight(g, 0, 3.0, -6.0, 0xf4fbff, 0.34, 16);

      spot(def, 'w_bed', -2.4, -0.4, 2.4, '在病床上躺一会儿（恢复体力）', function () {
        var st = XF.game.state;
        st.satiety = Math.min(100, (st.satiety || 0) + 18);
        XF.ui.dialogue.start([
          { name: '旁白', text: '被子是刚换过的，有淡淡的消毒水和阳光晒过的味道。走廊那头护士推车的轮子轻轻响了一下。' },
          { name: '小方', text: '（……好像真的缓过来一点了。）', role: 'thought' }
        ]);
        if (XF.clock && XF.clock.advance) XF.clock.advance(0.7);
      });
      spot(def, 'w_nurse', -6.6, 6.0, 2.6, '在护士站问两句', function () {
        XF.ui.dialogue.start([
          { name: '护士', text: '3 床今天精神好多了。你也别老坐着，走廊尽头有开水间，去接杯温水吧。' },
          { name: '护士', text: '对了，苏医生查房的时候要是问起来，你就照实说——他最怕病人硬撑。' }
        ]);
      });
      spot(def, 'w_back', 0, 7.0, 2.4, '回门诊大厅', function () { I.enter('hosp_1f'); });
      spot(def, 'w_exit', 0, 6.4, 2.0, '出院 · 回到医院门口', function () { I.exit(); });
    }
  });

  /* ============================================================
   * 3) 社区医疗中心 · 门诊（东岸，苏明医生出诊）
   * ============================================================ */
  I.defs.push({
    id: 'clinic_east', name: '社区医疗中心 · 门诊',
    w: 18, d: 14, h: 3.6, origin: { x: 9780, z: 9420 },
    entry: { x: 0, z: 5.2, y: 0.06, ry: 0 },
    exitPos: { x: 1060, z: 221.4, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 18, D = 14, H = 3.6;
      roomShell(g, W, D, H, { floorMap: 'cle', floorBase: '#8fa4a4', floorLine: '#718383', floorRep: 7, wall: 0xdfe7e6, ceil: 0xf3f7f6, skirt: 0xa5b3b3, wain: 0x7ba8a0, wainCap: 0x35564f, band: 0xd0e4e0, doorW: 3.0, doorH: 2.4, lamp: 0xf2fbff });
      var steel = std(0xa8b6bc, 0.42, 0.4), white = std(0xf7fbfb, 0.8);
      var wood = std(0xbb9468, 0.72), mint = std(0xd2e8e6, 0.8);

      // 导诊台（入口左）
      bx(g, 3.4, 1.05, 0.8, -5.2, 0.52, 4.4, wood, true);
      bx(g, 3.6, 0.08, 1.0, -5.2, 1.1, 4.4, white, false);
      coll(-5.2, 4.4, 3.6, 1.0, 0, 1.2, 'cl_desk');
      sign(g, '导 诊 · 分 诊', -5.2, 2.3, 3.9, 0, 3.0, 0.5, { tw: 512, th: 96, bg: '#2b6b7a', fg: '#eaf9ff', size: 50 });
      person(g, -5.9, 0.05, 4.2, Math.PI, { body: 0xf2fbfd, cap: true, mask: true, s: 0.95 });

      // 候诊椅（两排，面向北）
      function bench(cx, cz, n) {
        for (var i = 0; i < n; i++) {
          var x = cx + i * 1.1;
          bx(g, 1.02, 0.1, 0.98, x, 0.44, cz, std(0x8fadb2, 0.78), false);
          bx(g, 1.02, 0.48, 0.1, x, 0.7, cz + 0.44, std(0x7a9aa0, 0.78), false);
        }
        coll(cx + (n - 1) * 0.55, cz, n * 1.1, 1.0, 0, 0.95, 'cl_bench');
      }
      bench(-2.0, 2.4, 5); bench(-2.0, 0.6, 5);
      person(g, -1.0, 0.5, 2.4, 1.6, { body: 0x8fa8b8, mask: true, s: 0.94 });
      person(g, 1.0, 0.5, 0.6, 3.0, { body: 0xb0a090, mask: true, s: 0.94 });

      // 诊室（西北 6×5，开口朝东）
      (function clinic() {
        var wm = std(0xf1f5f4, 0.92);
        bx(g, 0.22, 3.2, 5.0, -8.9, 1.6, -5.0, wm, false);
        bx(g, 6.0, 3.2, 0.22, -5.9, 1.6, -7.5, wm, false);
        bx(g, 6.0, 3.2, 0.22, -5.9, 1.6, -2.5, wm, false);
        bx(g, 0.22, 3.2, 1.6, -2.95, 1.6, -6.7, wm, false);
        bx(g, 0.22, 3.2, 1.4, -2.95, 1.6, -3.2, wm, false);
        coll(-8.9, -5.0, 0.5, 5.0, 0, 3.2, 'cl_wall');
        coll(-5.9, -7.5, 6.0, 0.5, 0, 3.2, 'cl_wall');
        coll(-5.9, -2.5, 6.0, 0.5, 0, 3.2, 'cl_wall');
        sign(g, '全科诊室 · 苏明', -2.85, 2.8, -4.0, Math.PI / 2, 2.6, 0.5, { tw: 512, th: 96, bg: '#2b6b7a', fg: '#eaf9ff', size: 46 });
        // 诊桌 + 电脑 + 血压计 + 听诊器 + 椅子
        bx(g, 2.4, 0.06, 1.1, -6.4, 0.76, -5.0, wood, false);
        bx(g, 2.3, 0.72, 0.9, -6.4, 0.37, -5.0, std(0xcfd8d6, 0.7), false);
        bx(g, 0.52, 0.36, 0.05, -6.9, 1.02, -5.4, std(0x2a3036, 0.6), false);
        bx(g, 0.44, 0.28, 0.03, -6.9, 1.02, -5.36, new THREE.MeshBasicMaterial({ color: 0x6fc09a }), false);
        bx(g, 0.3, 0.2, 0.26, -5.6, 0.9, -5.0, std(0x33404d, 0.6), false);
        bx(g, 0.5, 0.06, 0.4, -6.2, 0.83, -4.7, std(0xd8e4e6, 0.7), false);
        coll(-6.4, -5.0, 2.6, 1.2, 0, 0.95, 'cl_table');
        // 椅子两把
        [[-6.4, -3.9], [-6.4, -6.1]].forEach(function (q) {
          bx(g, 0.6, 0.08, 0.6, q[0], 0.46, q[1], std(0x8fa8ad, 0.8), false);
          bx(g, 0.6, 0.5, 0.08, q[0], 0.72, q[1] + (q[1] < -5 ? -0.26 : 0.26), std(0x7d969b, 0.8), false);
        });
        // 苏明医生（白大褂）
        person(g, -6.9, 0.05, -6.4, 0.4, { body: 0xf8fcfd, pants: 0x3d4b56, s: 0.98 });
        // 诊室小设备：体重身高仪 + 视力表
        bx(g, 0.5, 2.0, 0.5, -8.2, 1.0, -3.4, std(0xd8e2e4, 0.6), false);
        bx(g, 0.7, 1.4, 0.05, -8.7, 1.9, -5.0, std(0xf4f8f8, 0.7), false);
      })();

      // 静谈室（东北 5×4.4）：沙发 + 暖灯 + 绿植 + 小圆桌
      (function quiet2() {
        var wm = std(0xf6f0e4, 0.92);
        bx(g, 0.22, 3.0, 4.4, 7.9, 1.5, -5.2, wm, false);
        bx(g, 5.0, 3.0, 0.22, 5.3, 1.5, -7.4, wm, false);
        bx(g, 5.0, 3.0, 0.22, 5.3, 1.5, -3.0, wm, false);
        bx(g, 0.22, 3.0, 1.4, 2.8, 1.5, -6.7, wm, false);
        coll(7.9, -5.2, 0.5, 4.4, 0, 3.0, 'cl_wall');
        coll(5.3, -7.4, 5.0, 0.5, 0, 3.0, 'cl_wall');
        coll(5.3, -3.0, 5.0, 0.5, 0, 3.0, 'cl_wall');
        sign(g, '静 谈 室', 2.72, 2.5, -3.9, -Math.PI / 2, 1.9, 0.46, { tw: 384, th: 96, bg: '#6b5a42', fg: '#f7efdd', size: 52 });
        bx(g, 3.4, 0.02, 2.8, 5.2, 0.03, -4.6, std(0xcbb69c, 0.9), false);
        bx(g, 2.2, 0.4, 0.9, 4.6, 0.22, -6.0, std(0xb08a72, 0.85), false);
        bx(g, 2.2, 0.46, 0.2, 4.6, 0.66, -6.4, std(0xa47f68, 0.85), false);
        cyl(g, 0.36, 0.36, 0.4, 4.8, 0.22, -4.4, wood, 14);
        cyl(g, 0.05, 0.05, 1.6, 7.2, 0.8, -6.6, steel, 8);
        cyl(g, 0.28, 0.4, 0.4, 7.2, 1.65, -6.6, std(0xfff0cc, 0.6, 0, 0x3a2f1c), 12);
        plant(g, 3.4, 0.02, -3.5, 0.9);
        addLight(g, 5.2, 2.5, -4.8, 0xffe2b8, 1.0, 10);
      })();

      // 采血 / 治疗窗口（东南墙）
      bx(g, 0.5, 1.1, 5.0, 8.6, 0.55, 2.2, std(0xdce8ea, 0.7), true);
      bx(g, 0.9, 0.08, 5.2, 8.35, 1.14, 2.2, white, false);
      sign(g, '采血 · 换药', 8.5, 2.6, 2.2, -Math.PI / 2, 2.6, 0.5, { tw: 512, th: 96, bg: '#2b6b7a', fg: '#eaf9ff', size: 50 });
      coll(8.6, 2.2, 1.1, 5.2, 0, 1.25, 'cl_counter');
      person(g, 9.4, 0.05, 2.2, -Math.PI / 2, { body: 0xf4fbfd, cap: true, mask: true, s: 0.95 });

      // 墙面：健康宣传栏 + 绿十字
      bx(g, 3.4, 1.5, 0.06, -5.0, 2.0, -D / 2 + 0.2, std(0xe9f1ee, 0.85), false);
      sign(g, '社区健康 · 每周三苏明医生门诊', -5.0, 2.62, -D / 2 + 0.26, 0, 3.2, 0.42, { tw: 768, th: 96, bg: '#e9f1ee', fg: '#2b6b7a', size: 42 });
      bx(g, 0.9, 0.28, 0.08, 0, 3.1, -D / 2 + 0.22, std(0x6fbf9c, 0.6, 0, 0x1a3a2c), false);
      bx(g, 0.28, 0.9, 0.08, 0, 3.1, -D / 2 + 0.22, std(0x6fbf9c, 0.6, 0, 0x1a3a2c), false);
      addLight(g, 0, 3.2, 1.0, 0xf4fbff, 0.34, 20);

      // ---- 交互点 ----
      spot(def, 'cl_guide', -5.2, 5.2, 2.6, '在导诊台登记', function () {
        XF.game.setFlag('clinic_checked', true);
        XF.ui.dialogue.start([
          { name: '护士', text: '社区医疗中心今天人不多，直接进去就行。全科诊室在左手边第一间。' },
          { name: '护士', text: '苏医生每周三在门诊，平时也能约，他这人……话少，但很稳。' }
        ]);
      });
      spot(def, 'cl_doc', -4.8, -4.0, 2.6, '进全科诊室 · 找苏明医生', function () {
        XF.ui.dialogue.start([
          { name: '苏明医生', text: '坐。哪儿不舒服，或者——只是想说说话？' },
          { name: '小方', text: '……上次那个检查结果，我都看过了。' },
          { name: '苏明医生', text: '看过了就好。数据只是数据，人不是数据。你今天气色比上次好。' },
          { name: '苏明医生', text: '我给你开点常备药。真难受了再来，别拖着。' }
        ]);
        XF.game.state.satiety = Math.min(100, XF.game.state.satiety + 10);
        XF.game.setFlag('clinic_doc_done', true);
      });
      spot(def, 'cl_quiet', 2.0, -4.4, 2.2, '走进静谈室坐一会儿', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '沙发很软，暖色的灯把墙角那一小块照得发黄。窗台上摆着两盆绿植，叶子擦得很干净。' },
          { name: '苏明医生', text: '呼吸法还记得吗？吸四拍，停两拍，呼六拍。不用急着好起来。' },
          { name: '小方', text: '（照着做了一遍，肩膀好像低下去了一点。）', role: 'thought' }
        ]);
        XF.game.state.satiety = Math.min(100, XF.game.state.satiety + 6);
        XF.game.setFlag('clinic_quiet_done', true);
      });
      spot(def, 'cl_blood', 7.8, 2.2, 2.4, '在采血窗口抽血 / 换药', function () {
        XF.game.setFlag('clinic_blood_done', true);
        XF.ui.dialogue.start([
          { name: '护士', text: '这次放松多了。握拳——好，松开。按住三分钟别揉。' },
          { name: '旁白', text: '棉签按在肘窝上，凉的。窗外有人推着自行车过去，铃铛响了一声。' }
        ]);
      });
      spot(def, 'cl_exit', 0, 6.2, 2.2, '走出社区医疗中心', function () { I.exit(); });
    }
  });

  /* ============================================================
   * 4) 方岛中心商场 B1 · 丰年惠市（年货采购）
   * ============================================================ */
  I.defs.push({
    id: 'fengnian_b1', name: '丰年惠市 · 地下超市',
    w: 34, d: 24, h: 4.2, origin: { x: 9960, z: 9420 },
    entry: { x: 0, z: 10.0, y: 0.06, ry: 0 },
    exitPos: { x: -196, z: 234.4, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 34, D = 24, H = 4.2;
      roomShell(g, W, D, H, { floorMap: 'fmb', floorBase: '#857f70', floorLine: '#66604f', floorRep: 12, floorStain: 1, wall: 0xe2dccb, ceil: 0xecebe2, skirt: 0x968f7e, wain: 0x8a8168, wainCap: 0x4a4433, band: 0xd8d0c0, doorW: 4.0, doorH: 2.6, lamp: 0xfff4d8 });
      var steel = std(0xa8b0b4, 0.4, 0.42), shelfM = std(0xcfc7b4, 0.78), shelfW = std(0xe6dfcd, 0.8);
      var wood = std(0xb08a5e, 0.74), redM = std(0xc2392f, 0.72), goldM = std(0xe0b452, 0.5, 0.3);

      // ---- 入口：下行扶梯（视觉上的"从商场下来"） + 购物车阵 ----
      (function escalator() {
        var stM = std(0x8d979c, 0.5, 0.35);
        for (var s = 0; s < 9; s++) {
          bx(g, 3.0, 0.16, 0.62, 0, 1.9 - s * 0.21, 10.4 - s * 0.62, stM, false);
        }
        bx(g, 0.12, 0.9, 4.6, -1.55, 1.4, 8.4, std(0x3d4a52, 0.5, 0.3), false);
        bx(g, 0.12, 0.9, 4.6, 1.55, 1.4, 8.4, std(0x3d4a52, 0.5, 0.3), false);
        coll(0, 9.0, 3.2, 3.4, 0, 2.0, 'fm_esc');
        sign(g, '↑ 上行 · 回到商场 1F', 0, 2.9, 6.6, 0, 4.4, 0.56, { tw: 640, th: 96, bg: '#1d4b58', fg: '#eaf9ff', size: 46 });
      })();
      // 购物车（一列嵌在入口右手）
      for (var c = 0; c < 6; c++) {
        var cvx = 5.2 + c * 0.62;
        bx(g, 0.5, 0.5, 0.72, cvx, 0.5, 9.6, std(0xb0bcc0, 0.5, 0.3), false);
        bx(g, 0.5, 0.06, 0.72, cvx, 0.76, 9.6, redM, false);
        [0.26, -0.26].forEach(function (oz2) {
          bx(g, 0.06, 0.34, 0.06, cvx, 0.18, 9.6 + oz2, steel, false);
        });
      }
      coll(6.8, 9.6, 4.4, 1.0, 0, 0.9, 'fm_carts');

      // ---- 生鲜区（西侧）：三组蔬果台 + 冰台 ----
      function produce(x, z, w) {
        bx(g, w, 0.6, 1.9, x, 0.3, z, wood, false);
        bx(g, w - 0.2, 0.08, 1.7, x, 0.64, z, std(0x8a6a44, 0.7), false);
        // 斜坡陈列：绿橙红三色果菜
        var cols = [0x6f9a4a, 0xd88a3a, 0xc0402f, 0xe0c050, 0x7aa84a, 0xb03a4a];
        for (var i = 0; i < 14; i++) {
          var ox2 = -w / 2 + 0.35 + (i % 7) * ((w - 0.7) / 6);
          var oz2 = -0.55 + Math.floor(i / 7) * 1.0;
          bx(g, 0.26, 0.2, 0.26, x + ox2, 0.8, z + oz2, std(cols[i % cols.length], 0.7), false);
        }
        coll(x, z, w + 0.3, 2.1, 0, 0.9, 'fm_produce');
      }
      produce(-11.0, -2.0, 6.0);
      produce(-11.0, 2.4, 6.0);
      // 冰台（海鲜）
      bx(g, 6.4, 0.65, 2.0, -11.0, 0.33, -6.6, std(0xd8e4e8, 0.5), false);
      bx(g, 6.2, 0.06, 1.8, -11.0, 0.68, -6.6, std(0xeaf2f6, 0.35), false);
      for (var fsh = 0; fsh < 8; fsh++) {
        bx(g, 0.34, 0.12, 0.18, -13.4 + fsh * 0.72, 0.76, -6.6, std(0xb0bcc0, 0.45, 0.3), false);
      }
      coll(-11.0, -6.6, 6.6, 2.2, 0, 0.95, 'fm_ice');
      sign(g, '生鲜蔬果 · 今日直送', -11.0, 3.0, -9.6, 0, 5.0, 0.6, { tw: 640, th: 96, bg: '#2f6b3a', fg: '#eafbe8', size: 46 });

      // ---- 零食 / 日用 货架 4 排（中部） ----
      function aisle(x, z, len, tag) {
        bx(g, len, 0.1, 1.1, x, 1.85, z, shelfM, false);
        [0.45, 0.95, 1.45].forEach(function (ly) {
          bx(g, len, 0.07, 1.15, x, ly, z, shelfW, false);
          for (var i = 0; i < Math.floor(len / 0.42); i++) {
            var px = x - len / 2 + 0.25 + i * 0.42;
            var col = [0xd85a4a, 0xe0b040, 0x4a8ac0, 0x6faa5a, 0xd06a9a, 0xe8d8b0][(i + Math.round(ly * 3)) % 6];
            bx(g, 0.26, 0.28, 0.3, px, ly + 0.18, z - 0.28, std(col, 0.75), false);
            bx(g, 0.26, 0.26, 0.3, px, ly + 0.17, z + 0.28, std(col, 0.75), false);
          }
        });
        [-len / 2 + 0.2, len / 2 - 0.2].forEach(function (ex2) {
          bx(g, 0.08, 1.9, 1.1, ex2 * 1.0 + x * 0, 0.95, z, steel, false);
        });
        coll(x, z, len + 0.4, 1.5, 0, 2.0, tag || 'fm_aisle');
        // 货架顶端的区域吊牌
        sign(g, tag === 'fm_snack' ? '零食 · 炒货 · 糖' : tag === 'fm_drink' ? '饮料 · 水 · 牛奶' : '日用 · 纸品', x, 3.3, z, 0, 3.6, 0.5, { tw: 512, th: 96, bg: '#8a3a2a', fg: '#ffeede', size: 44 });
      }
      aisle(-3.0, -3.4, 9.0, 'fm_snack');
      aisle(-3.0, 0.6, 9.0, 'fm_snack');
      aisle(-3.0, 4.6, 9.0, 'fm_drink');

      // ---- 冷冻柜（东侧，两排卧式） ----
      function freezer(x, z, len) {
        bx(g, len, 0.85, 1.5, x, 0.42, z, std(0xe8eef0, 0.5), false);
        bx(g, len - 0.2, 0.06, 1.3, x, 0.87, z, std(0xbcd8e2, 0.3), false);
        for (var i = 0; i < 8; i++) {
          bx(g, 0.3, 0.18, 0.34, x - len / 2 + 0.4 + i * (len - 0.8) / 7, 0.96, z, std([0xe0c8a8, 0xd8b0a0, 0xc8d8e0][i % 3], 0.7), false);
        }
        coll(x, z, len + 0.3, 1.7, 0, 1.0, 'fm_freezer');
      }
      freezer(9.4, -4.6, 9.0);
      freezer(9.4, 0.0, 9.0);
      sign(g, '冷冻食品 · -18℃', 9.4, 2.6, -6.6, 0, 4.6, 0.56, { tw: 640, th: 96, bg: '#1d4b58', fg: '#dff6ff', size: 44 });

      // ---- 年货堆头（中央偏南，红金包装） ----
      (function newYear() {
        var x0 = 9.0, z0 = 5.6;
        bx(g, 3.6, 0.5, 2.6, x0, 0.25, z0, redM, false);
        for (var i = 0; i < 18; i++) {
          var ox2 = -1.5 + (i % 6) * 0.6, oz2 = -0.85 + Math.floor(i / 6) * 0.85;
          bx(g, 0.5, 0.4, 0.5, x0 + ox2, 0.7, z0 + oz2, std(i % 3 === 0 ? 0xd8a83a : 0xc8402f, 0.6, 0.1), false);
          bx(g, 0.52, 0.06, 0.52, x0 + ox2, 0.92, z0 + oz2, goldM, false);
        }
        coll(x0, z0, 3.9, 2.9, 0, 1.1, 'fm_pyramid');
        sign(g, '年 货 大 集 · 腊月专供', x0, 3.2, z0 - 1.6, 0, 5.2, 0.64, { tw: 768, th: 96, bg: '#9b2b22', fg: '#ffe9a8', size: 48 });
        // 红灯笼 ×2
        [x0 - 2.6, x0 + 2.6].forEach(function (lx2) {
          cyl(g, 0.02, 0.02, 1.2, lx2, 3.2, z0 - 1.8, steel, 6);
          cyl(g, 0.34, 0.34, 0.5, lx2, 2.5, z0 - 1.8, std(0xc8302a, 0.6, 0, 0x3a0e08), 14);
        });
      })();

      // ---- 收银台 ×3（南墙东段） ----
      for (var ck = 0; ck < 3; ck++) {
        var cx2 = 8.0 + ck * 3.2;
        bx(g, 2.4, 1.05, 0.9, cx2, 0.52, 8.4, std(0xd8d2c4, 0.72), true);
        bx(g, 2.5, 0.08, 1.0, cx2, 1.1, 8.4, std(0xf0ece0, 0.6), false);
        bx(g, 0.4, 0.3, 0.3, cx2 - 0.7, 1.28, 8.35, std(0x33404d, 0.6), false);
        bx(g, 0.34, 0.22, 0.03, cx2 - 0.7, 1.28, 8.2, new THREE.MeshBasicMaterial({ color: 0x8ad8b0 }), false);
        sign(g, String(ck + 1) + ' 号收银', cx2, 2.2, 8.0, 0, 1.8, 0.44, { tw: 384, th: 96, bg: '#2f6b3a', fg: '#eafbe8', size: 46 });
        person(g, cx2, 0.05, 9.0, Math.PI, { body: 0x2f6b3a, s: 0.95 });
        coll(cx2, 8.4, 2.6, 1.1, 0, 1.2, 'fm_counter');
      }
      // ---- 逛超市的顾客（推车 / 提篮 / 排队结账）----
      (function shoppers() {
        function cart(x, z, ry) {
          var cg = new THREE.Group(); cg.position.set(x, 0.02, z); cg.rotation.y = ry || 0; g.add(cg);
          bx(cg, 0.52, 0.44, 0.74, 0, 0.48, 0, std(0xb0bcc0, 0.5, 0.3), false);
          bx(cg, 0.52, 0.06, 0.74, 0, 0.74, 0, redM, false);
          bx(cg, 0.05, 0.5, 0.74, -0.27, 0.9, 0, steel, false);
          bx(cg, 0.05, 0.5, 0.74, 0.27, 0.9, 0, steel, false);
          bx(cg, 0.52, 0.05, 0.05, 0, 1.14, -0.35, redM, false);
          [-0.24, 0.24].forEach(function (oz) {
            bx(cg, 0.06, 0.24, 0.06, -0.21, 0.14, oz, steel, false);
            bx(cg, 0.06, 0.24, 0.06, 0.21, 0.14, oz, steel, false);
          });
          // 车里已经挑好的日用品 / 零食
          bx(cg, 0.24, 0.2, 0.2, -0.1, 0.62, -0.1, std(0xe0b040, 0.7), false);
          bx(cg, 0.2, 0.26, 0.16, 0.12, 0.64, 0.14, std(0x4a8ac0, 0.7), false);
          bx(cg, 0.22, 0.12, 0.26, 0.02, 0.56, -0.2, std(0x6faa5a, 0.7), false);
        }
        function shopper(x, z, ry, mode) {
          var pg = person(g, x, 0.05, z, ry, { body: mode === 1 ? 0x18c4e8 : 0x2b7fb8, s: 0.96 });
          if (mode === 1) { cart(x + Math.sin(ry) * 0.62, z + Math.cos(ry) * 0.62, ry + Math.PI); }
          else {
            bx(pg, 0.36, 0.26, 0.28, 0.0, 0.62, 0.44, std(0xb8483a, 0.7), false);
            bx(pg, 0.04, 0.18, 0.04, 0, 0.76, 0.44, steel, false);
            bx(pg, 0.28, 0.14, 0.2, 0, 0.76, 0.44, std(0xe0b040, 0.75), false);
          }
          return pg;
        }
        shopper(-4.4, -1.5, Math.PI * 0.5, 1);    // 零食货架前看配料表
        shopper(-4.2, 2.5, -Math.PI * 0.5, 0);    // 挑饮料
        shopper(2.8, -1.6, Math.PI, 1);            // 生鲜区旁边
        shopper(3.0, 2.4, 0.2, 0);                 // 拎着篮子看冷冻柜
        shopper(5.0, 6.5, -Math.PI * 0.5, 1);      // 年货堆头前
        shopper(8.0, 7.45, Math.PI, 0);            // 1 号收银排队
        shopper(11.2, 7.55, Math.PI, 0);           // 2 号收银排队
        shopper(14.4, 7.5, Math.PI, 1);            // 3 号收银排队
        // 收银台边待取的购物袋
        for (var gb = 0; gb < 4; gb++) bx(g, 0.34, 0.42, 0.26, 7.2 + gb * 0.5, 0.24, 8.0, std(0xe8e2d2, 0.8), false);
      })();
      // 促销立牌 / 地贴
      sign(g, '丰年惠市 · B1 欢迎光临', 0, 3.6, 10.6, Math.PI, 8.0, 0.72, { tw: 1024, th: 96, bg: '#9b2b22', fg: '#ffe9a8', size: 48 });
      addLight(g, 0, 3.8, 6.0, 0xfff2d0, 0.42, 26);
      addLight(g, -9.0, 3.8, -2.0, 0xfff2d0, 0.4, 20);
      addLight(g, 9.0, 3.8, -2.0, 0xeef6ff, 0.35, 20);

      // ---- 交互点：各货架区打开丰年惠市完整商品清单（可按分类筛选 / 搜索）----
      function openMarket(cat, line, clerkName) {
        var G = XF.game;
        if (XF.ui.shop && XF.ui.shop.openShop) {
          XF.ui.shop.openShop('fengnian_market', null, {
            title: '丰年惠市', clerkLine: line || '随便看看，生鲜、零食、饮料、日用品、数码配件、书籍都有。',
            clerkName: clerkName || '理货员', cat: cat || '全部'
          });
        }
      }
      spot(def, 'fm_cart', 6.8, 8.4, 2.6, '推一辆智能购物车', function () {
        XF.game.setFlag('fm_cart', true);
        XF.ui.dialogue.start([
          { name: '旁白', text: '购物车的扶手上有一块小屏，一推就亮：' },
          { name: '智能购物车', text: '丰年惠市为您服务。左侧生鲜，中部零食，东侧冷冻，收银台在前方。' }
        ]);
      });
      spot(def, 'fm_produce', -11.0, -0.2, 2.8, '生鲜食材 · 挑点新鲜的', function () {
        openMarket('生鲜食材', '早上刚到的货，肉蛋菜都还带着水汽，要什么我帮您拿。');
      });
      spot(def, 'fm_snack', -3.0, -1.4, 2.8, '零食货架 · 挑几包', function () {
        openMarket('零食', '薯片、饼干、辣条、巧克力都在这排，追剧别忘了饮料。');
      });
      spot(def, 'fm_drink', -3.0, 2.6, 2.8, '饮料柜 · 拿一瓶', function () {
        openMarket('饮料', '冰柜门一拉开就凉快，牛奶、果汁、汽水都有。');
      });
      spot(def, 'fm_frozen', 9.4, -2.2, 2.8, '冷冻柜 · 拿一袋', function () {
        openMarket('食品', '卧式冷柜里都是 -18℃ 全程冷链，牛排、烤鸡拿回家热一下就能吃。');
      });
      spot(def, 'fm_newyear', 9.0, 7.4, 2.8, '年货堆头 · 抓两包', function () {
        openMarket('全部', '年货大集都摆这儿了，书和礼盒要送人的话，上面那排有《方趣原文》《方旅原文》。');
      });
      spot(def, 'fm_pay', 9.6, 7.2, 2.4, '在收银台结账', function () {
        var G = XF.game;
        var n = G.bagTotal();
        if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('register'); } catch (e) { } }
        XF.ui.dialogue.start([
          { name: '收银员', text: '一共 ' + n + ' 件。袋子要吗？——不要啊，那给您装篮子里。' },
          { name: '旁白', text: '扫码枪滴、滴、滴，节奏很稳。后面的队伍安静地往前挪了一步。' }
        ]);
      });
      spot(def, 'fm_up', 0, 6.9, 2.4, '上扶梯 · 回到商场 1F', function () {
        if (I.list.mall_1f) I.enter('mall_1f'); else I.exit();
      });
      spot(def, 'fm_exit', 0, 11.0, 2.2, '走出超市', function () { I.exit(); });
    }
  });

  /* ============================================================
   * 5) 方岛书城（一层漫画畅销榜 + 二层科普编程）
   * ============================================================ */
  I.defs.push({
    id: 'bookshop', name: '方岛书城',
    w: 20, d: 16, h: 5.0, origin: { x: 10140, z: 9420 },
    entry: { x: 0, z: 6.6, y: 0.06, ry: 0 },
    exitPos: { x: -250, z: -167.4, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 20, D = 16, H = 5.0, F2 = 2.7;
      roomShell(g, W, D, H, { floorMap: 'bks', floorBase: '#6f5028', floorLine: '#4e3518', floorRep: 8, wall: 0xdfd2b6, ceil: 0xf4f0e2, skirt: 0x7a5734, wain: 0x5e4025, wainCap: 0x2e1d0e, band: 0xdccdb0, doorW: 3.2, doorH: 2.6, lamp: 0xfff0cc });
      var wood = std(0x9b7248, 0.72), woodD = std(0x7a5734, 0.75), paper = std(0xf2ecdc, 0.85);
      var steel = std(0x8d979c, 0.5, 0.3), green = std(0x3f6b4a, 0.8);
      var bookCols = [0xc8452f, 0x2f5d8a, 0xd8a83a, 0x4a7a5a, 0x8a4a7a, 0x33404d, 0xe0d8c0, 0xb04a3a];

      // ---- 一层：靠墙书架（北墙整面）+ 中央展台 ----
      function wallShelf(x, z, w, ry) {
        bx(g, w, 2.3, 0.5, x, 1.15, z, wood, false);
        for (var lv = 0; lv < 5; lv++) {
          bx(g, w - 0.1, 0.05, 0.46, x, 0.35 + lv * 0.44, z, woodD, false);
          for (var b = 0; b < Math.floor(w / 0.16); b++) {
            var bxp = x - w / 2 + 0.12 + b * 0.16;
            bx(g, 0.11, 0.32, 0.3, bxp, 0.54 + lv * 0.44, z + 0.03, std(bookCols[(b + lv * 3) % bookCols.length], 0.8), false);
          }
        }
        coll(x, z, w + 0.4, 0.8, 0, 2.4, 'bs_shelf');
      }
      wallShelf(0, -D / 2 + 0.5, 15.0);
      wallShelf(-W / 2 + 0.5, -3.0, 3.6); // 贴西墙（用 z 展开）
      // 西墙书架改成沿 z 方向
      (function westShelf() {
        var x = -W / 2 + 0.5;
        bx(g, 0.5, 2.3, 7.0, x, 1.15, -2.6, wood, false);
        for (var lv = 0; lv < 5; lv++) {
          bx(g, 0.46, 0.05, 6.9, x, 0.35 + lv * 0.44, -2.6, woodD, false);
          for (var b = 0; b < 36; b++) {
            bx(g, 0.3, 0.32, 0.11, x + 0.03, 0.54 + lv * 0.44, -5.9 + b * 0.19, std(bookCols[(b + lv) % bookCols.length], 0.8), false);
          }
        }
        coll(x, -2.6, 0.8, 7.2, 0, 2.4, 'bs_shelf');
      })();
      // 中央展台（畅销榜平铺）
      bx(g, 5.0, 0.55, 2.4, -3.4, 0.28, 1.2, wood, false);
      bx(g, 5.2, 0.06, 2.6, -3.4, 0.58, 1.2, std(0xe8dcc0, 0.7), false);
      for (var fp = 0; fp < 12; fp++) {
        bx(g, 0.66, 0.05, 0.9, -5.4 + (fp % 6) * 0.82, 0.64, 0.6 + Math.floor(fp / 6) * 1.2, std(bookCols[fp % bookCols.length], 0.8), false);
      }
      coll(-3.4, 1.2, 5.4, 2.8, 0, 0.75, 'bs_table');
      sign(g, '一层 · 漫画 · 畅销榜 · 新书', 0, 2.9, -D / 2 + 1.0, 0, 7.0, 0.6, { tw: 768, th: 96, bg: '#2f5d8a', fg: '#eef6ff', size: 46 });

      // ---- 二层夹层（东侧，x 2..9 / z -6..6） ----
      (function mezz() {
        bx(g, 7.0, 0.2, 12.0, 5.5, F2, 0, std(0xd8c8a8, 0.75), false);
        coll(5.5, 0, 7.2, 12.2, 0, 0.02, 'bs_mezz_floor');
        // 夹层护栏（沿西缘）
        bx(g, 0.12, 1.0, 12.0, 2.02, F2 + 0.5, 0, std(0x3f4a52, 0.6), false);
        bx(g, 0.06, 0.9, 11.8, 2.06, F2 + 0.5, 0, (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xbfe0ea, 0.2), false);
        // 二层书架（贴东墙）
        var x2 = W / 2 - 0.5;
        bx(g, 0.5, 2.1, 9.0, x2, F2 + 1.05, 0, wood, false);
        for (var lv = 0; lv < 4; lv++) {
          bx(g, 0.46, 0.05, 8.9, x2, F2 + 0.3 + lv * 0.46, 0, woodD, false);
          for (var b = 0; b < 46; b++) {
            bx(g, 0.3, 0.3, 0.1, x2 + 0.03, F2 + 0.48 + lv * 0.46, -4.4 + b * 0.19, std(bookCols[(b + lv * 2) % bookCols.length], 0.8), false);
          }
        }
        coll(x2, 0, 0.8, 9.2, F2, F2 + 2.2, 'bs_shelf');
        sign(g, '二层 · 科普 · 编程 · 教材', x2 - 0.3, F2 + 2.0, -5.4, -Math.PI / 2, 4.6, 0.5, { tw: 640, th: 96, bg: '#2f5d8a', fg: '#eef6ff', size: 44 });
        // 阅读角：两把椅子 + 落地灯 + 小圆桌
        bx(g, 0.72, 0.08, 0.72, 4.2, F2 + 0.42, 3.4, std(0x8a6a44, 0.8), false);
        bx(g, 0.72, 0.62, 0.1, 4.2, F2 + 0.72, 3.78, std(0x7a5a38, 0.8), false);
        cyl(g, 0.4, 0.4, 0.42, 5.2, F2 + 0.22, 4.2, std(0xe8dcc0, 0.7), 14);
        cyl(g, 0.05, 0.05, 1.5, 6.4, F2 + 0.76, 4.6, steel, 8);
        cyl(g, 0.26, 0.36, 0.36, 6.4, F2 + 1.58, 4.6, std(0xfff0cc, 0.6, 0, 0x3a2f1c), 12);
        plant(g, 7.6, F2 + 0.02, 5.2, 0.85);
        // 楼梯（从 1F 南侧上到夹层）+ 斜梁 + 细扶手 + 立柱
        for (var s = 0; s < 12; s++) {
          bx(g, 1.5, 0.18, 0.46, -1.6, 0.15 + s * 0.215, 5.4 - s * 0.42, std(0xc8b898, 0.8), false);
        }
        [-2.38, -0.82].forEach(function (sx) {
          var beam = bx(g, 0.14, 0.24, 6.9, sx, F2 * 0.5 + 0.05, 3.1, std(0x8a6a44, 0.75), false);
          beam.rotation.x = -0.47;
        });
        [-2.38, -0.82].forEach(function (sx) {
          var rail = bx(g, 0.06, 0.09, 6.6, sx, F2 * 0.5 + 0.98, 3.1, std(0x5e4025, 0.6), false);
          rail.rotation.x = -0.47;
          for (var pp = 0; pp < 4; pp++) {
            var pz = 5.5 - pp * 1.7;
            bx(g, 0.05, 0.95, 0.05, sx, 0.55 + (5.5 - pz) * 0.42, pz, std(0x5e4025, 0.6), false);
          }
        });
        coll(-1.6, 2.9, 1.8, 6.0, 0, 0.02, 'bs_stair');
      })();

      // 收银台（入口右手）
      bx(g, 3.2, 1.05, 0.85, 5.6, 0.52, 6.4, wood, true);
      bx(g, 3.4, 0.08, 1.0, 5.6, 1.1, 6.4, std(0xf2ecdc, 0.65), false);
      bx(g, 0.46, 0.34, 0.3, 4.8, 1.3, 6.3, std(0x33404d, 0.6), false);
      coll(5.6, 6.4, 3.4, 1.1, 0, 1.2, 'bs_counter');
      sign(g, '收 银 · 阅 读 咖 啡', 5.6, 2.3, 5.9, 0, 3.4, 0.5, { tw: 512, th: 96, bg: '#8a5a2a', fg: '#fff3dc', size: 44 });
      person(g, 5.6, 0.05, 7.0, Math.PI, { body: 0x8a5a2a, s: 0.95 });

      // 书城内部氛围：吊灯 / 顶天立地的"书脊柱" / 绿植
      cyl(g, 1.1, 1.1, 0.16, -3.4, 4.4, 1.2, std(0xfff0cc, 0.5, 0, 0x2a2010), 18);
      plant(g, -8.2, 0.02, 6.2, 1.0);
      plant(g, 8.6, 0.02, -6.6, 0.95);
      addLight(g, -3.0, 4.0, 1.0, 0xffeccc, 0.4, 22);
      addLight(g, 5.5, F2 + 2.4, 0.0, 0xffeccc, 0.45, 16);

      // ---- 交互点 ----
      spot(def, 'bs_floor1', -3.4, 3.0, 2.8, '翻一层的新书和漫画', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '畅销榜的封面上贴着手写的小纸条：「本周第一，读过的都说好」。旁边一整排漫画的塑封在灯下反光。' },
          { name: '小方', text: '（抽出一本翻了两页，又放回去，然后抽出了另一本。）', role: 'thought' }
        ]);
      });
      spot(def, 'bs_floor2', 6.2, 2.2, 2.6, '上二层看科普与编程', function () {
        var P = XF.player;
        if (P) P.teleport(I.curOrigin.x + 5.0, 2.82, I.curOrigin.z + 4.4, Math.PI, true);
        XF.ui.hud.toast('上到二层 · 科普 · 编程 · 教材');
      }, { y: 1.4 });
      spot(def, 'bs_floor2b', 5.0, 4.6, 2.6, '在二层书架前挑书', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '二层的书架一直到顶，靠梯子才够得着最上面那排。空气里有旧纸和新油墨混在一起的味道。' },
          { name: '小方', text: '（《CW Script 入门》还在，翻到折角那页。）', role: 'thought' }
        ]);
      }, { y: 2.82 });
      spot(def, 'bs_buy', 6.2, 5.6, 2.4, '在收银台买书 / 读原文书', function () {
        if (XF.ui.shop && XF.ui.shop.openShop) {
          XF.ui.shop.openShop('bookstore', null, {
            title: '方岛书城', clerkLine: '《方趣原文》和《方旅原文》今天刚补货，买回去还能摆在自家书架上慢慢读。',
            clerkName: '店员', cat: '书籍'
          });
        }
      });
      spot(def, 'bs_down', 5.0, 4.4, 2.0, '下楼梯回一层', function () {
        var P = XF.player;
        if (P) P.teleport(I.curOrigin.x - 1.6, 0.08, I.curOrigin.z + 6.4, Math.PI, true);
        XF.ui.hud.toast('回到一层');
      }, { y: 2.82 });
      spot(def, 'bs_stair', -1.6, 7.4, 2.2, '沿楼梯上二层', function () {
        var P = XF.player;
        if (P) P.teleport(I.curOrigin.x + 5.0, 2.82, I.curOrigin.z + 4.4, Math.PI, true);
      });
      spot(def, 'bs_exit', 0, 7.6, 2.2, '走出方岛书城', function () { I.exit(); });
    }
  });

  /* ============================================================
   * 入口交互点（boot.js 的 wrapInteriorSpots 里调用）
   * ============================================================ */
  var CIVIC = (XF.world.civicInt = {
    list: [
      { id: 'hosp_entrance', x: 650, z: -552.2, r: 3.6, label: '进入 · 方岛医院（门诊大厅）', room: 'hosp_1f' },
      { id: 'clinic_east_door', x: 1060, z: 221.2, r: 3.2, label: '进入 · 社区医疗中心（门诊）', room: 'clinic_east' },
      { id: 'fengnian_entrance', x: -188, z: 233.6, r: 3.2, label: '进入 · 丰年惠市（B1 地下超市）', room: 'fengnian_b1' },
      { id: 'bookshop_entrance', x: -250, z: -168.4, r: 3.4, label: '进入 · 方岛书城', room: 'bookshop' }
    ],
    attach: function () {
      var G = XF.game;
      if (!G || !G.registerInteractable) return;
      this.list.forEach(function (d) {
        if (G.getInteractable(d.id)) return;
        if (!I.list[d.room]) return;
        G.registerInteractable({
          id: d.id, x: d.x, z: d.z, r: d.r, label: d.label,
          action: function () { I.enter(d.room); }
        });
      });
      // 商场 1F 中庭下方补一部「下 B1 丰年惠市」的扶梯（1F 内场景交互点）
      var m1 = I.list.mall_1f;
      if (m1 && m1.origin && !G.getInteractable('mall_b1_down')) {
        G.registerInteractable({
          id: 'mall_b1_down', interior: 'mall_1f',
          x: m1.origin.x + 0, z: m1.origin.z + 10, r: 2.8,
          label: '下扶梯 · B1 丰年惠市',
          action: function () { I.enter('fengnian_b1'); }
        });
      }
    }
  });
})();
