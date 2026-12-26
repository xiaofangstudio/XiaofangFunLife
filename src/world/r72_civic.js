/* r72_civic.js —— R72 SSS 级剧情出镜建筑落地：civic.js 四座“有门无厅”的公共建筑补门 + 手工室内
 *   1) r72_civic_hall  方岛市民服务中心 · 政务大厅（取号机 / 综合窗口×4 / 自助政务机 / 总服务台 / 政务公开栏）
 *   2) r72_factory     方岛食品厂 · 鱼丸车间参观走廊 + 门市部（生产线玻璃窗 / 试吃台 / 门市柜台 / 海味罐头货架）
 *   3) r72_market      老街菜市场 · 大棚（海鲜摊 / 蔬菜摊 / 熟食早点摊 / 水果摊 / 干货海味摊 / 公平秤）
 *   4) r72_hotel_big   方岛大饭店 · 中餐大厅（迎宾台 / 水晶吊灯 / 红地毯 / 圆桌 / 出菜口 / 二楼海景包间楼梯 / 水族箱）
 *   5) r72_tingyu      听雨巷 · 老宅后的青石板巷与爷爷的象棋局（第37章 SSS）
 * 约定：只用 MeshStandardMaterial（envMap=null、metalness=0，金属/玻璃除外），玻璃走 XF.world.glass；
 *       方族人物：无嘴、无手臂、无腿，身体本体蓝色，手是悬浮立方体，只有胶囊眼；
 *       室内可走、有 4–7 个交互点；入口交互点由 attach() 挂载。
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
  var M = {
    white: std(0xf6f7f4, 0.85), warm: std(0xf0ece0, 0.88), wood: std(0xb08a5e, 0.72), woodD: std(0x6f4f33, 0.78),
    steel: std(0xa8b4ba, 0.45, 0.35), dark: std(0x2a3138, 0.6), grey: std(0x8f9aa3, 0.6), black: std(0x14191e, 0.5),
    brass: std(0xc9a24a, 0.35, 0.55), green: std(0x4b7a3e, 0.9), leaf: std(0x5d9a50, 0.9), pot: std(0xb0694a, 0.8),
    red: std(0xc8342b, 0.62), blue: std(0x23518a, 0.62), yellow: std(0xe8b83a, 0.58)
  };
  var steamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.32, depthWrite: false });
  function bx(g, w, h, d, x, y, z, mat, cast) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); if (cast) m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  }
  function cyl(g, rt, rb, h, x, y, z, mat, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb === undefined ? rt : rb, h, seg || 12), mat);
    m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m;
  }
  function sph(g, r, x, y, z, mat) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    m.position.set(x, y, z); g.add(m); return m;
  }
  function spr(g, r, x, y, z, mat) { return sph(g, r, x, y, z, mat); }
  function coll(lx, lz, w, d, y0, y1, tag) {    if (XF.world.addBox) XF.world.addBox(I.curOrigin.x + lx, I.curOrigin.z + lz, w, d, y0, y1, tag || 'r72');
  }
  function spot(def, id, lx, lz, r, label, action) {
    def.spots.push({ id: id, x: I.curOrigin.x + lx, z: I.curOrigin.z + lz, r: r, label: label, action: action, lx: lx, lz: lz });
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
    var l = new THREE.PointLight(color || 0xfff4e2, intensity === undefined ? 0.6 : intensity, dist || 22, 1.7);
    l.position.set(x, y, z); g.add(l); return l;
  }
  function ceilLamps(g, w, d, h, color, z) {
    var m = new THREE.MeshBasicMaterial({ color: color || 0xfff3d8 });
    var n = Math.max(2, Math.round(w / 6));
    for (var i = 0; i < n; i++) bx(g, Math.min(2.0, w / n * 0.6), 0.06, 0.5, -w / 2 + (i + 0.5) * (w / n), h - 0.05, z || 0, m, false);
  }
  function plant(g, x, y, z, s) {
    s = s || 1;
    cyl(g, 0.17 * s, 0.14 * s, 0.24 * s, x, y + 0.12 * s, z, M.pot, 10);
    bx(g, 0.22 * s, 0.3 * s, 0.22 * s, x, y + 0.4 * s, z, M.green, false);
    bx(g, 0.13 * s, 0.22 * s, 0.13 * s, x + 0.1 * s, y + 0.58 * s, z, M.leaf, false);
  }
  // 静态方族人物：建模统一用主角同款 XF.actors.FangActor（圆角方块 + 胶囊眼 + 无嘴无臂无腿 + 悬浮小方块手 + 贴地软阴影）。
  // 建模统一不等于外观全同：身体只能是蓝色（只分深浅），衣服用 FangActor 自带 outfit 按岗位/场合随意搭配。
  // R73：cap 从「垫脚木箱」改为真正的帽饰（之前食品厂工人/摊主全被放上木箱）；只有 raise 才垫脚
  var _npcBlue = [0x18c4e8, 0x24b2e2, 0x3cc2ec, 0x1aa6d6, 0x2fbce8, 0x14b0e0, 0x40c6ee, 0x28b8e4, 0x2b7fb8, 0x1f5f8f];
  var _npcWear = [0xefe9dc, 0x3a6ea8, 0xe8dcc0, 0x6a8aa0, 0xd86a5a, 0x4a8a6a, 0xc89a62, 0xf2efe6];
  var _npcStyle = ['casual', 'tee', 'sweater', 'jacket', 'uniform', 'labcoat'];
  function person(g, x, y, z, ry, opt) {
    opt = opt || {};
    var s = (opt.s || 1) * 1.02;
    if (opt.raise) { bx(g, 0.95, 0.46, 0.95, x, y + 0.23, z, M.woodD, false); y += 0.46; s = Math.max(s, 1.22); }
    var h = Math.abs(Math.round(x * 17 + z * 7 + (ry || 0) * 11));
    var col = _npcBlue[h % _npcBlue.length];
    if (opt.body !== undefined) {
      var br = (opt.body >> 16) & 0xff, bg = (opt.body >> 8) & 0xff, bb = opt.body & 0xff, lum = br * 0.6 + bg * 1.0 + bb * 0.4;
      if (lum > 560) col = 0xbfe4f2; else if (lum < 300) col = 0x1f5f8f;
    }
    var outfit = opt.outfit !== undefined ? opt.outfit : (opt.apron !== undefined ? opt.apron : _npcWear[h % _npcWear.length]);
    var style = opt.style || (opt.apron !== undefined ? 'casual' : _npcStyle[h % _npcStyle.length]);
    var prof = { name: '方族居民', color: col, scale: s, outfit: outfit, outfitStyle: style };
    if (opt.cap) { prof.acc = 'cap'; prof.accColor = (opt.capMat && opt.capMat.color) ? opt.capMat.color.getHex() : 0xeef4f8; }
    var a = new XF.actors.FangActor(prof);
    a.group.position.set(x, y, z);
    a.group.rotation.y = ry || 0;
    a.group.traverse(function (o) { o.name = "npc"; }); // realism_mat 见到 npc 名字会跳过，避免静态居民被按颜色套上砖纹/木纹
    g.add(a.group);
    return a.group;
  }
  // 地砖贴图
  var _texCache = {};
  function gridTex(key, base, line, rep, stain) {
    if (_texCache[key]) return _texCache[key];
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 64; i++) {
      x.fillStyle = 'rgba(255,255,255,' + (0.012 + Math.random() * 0.03).toFixed(3) + ')';
      x.fillRect((i % 8) * 32, Math.floor(i / 8) * 32, 32, 32);
    }
    if (stain) {
      for (var s = 0; s < 26; s++) {
        x.fillStyle = 'rgba(110,120,118,' + (0.02 + Math.random() * 0.05).toFixed(3) + ')';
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
  // 房间外壳（地板/天花/四面墙/南墙门洞 + 玻璃自动门/墙裙/踢脚/碰撞/吊顶灯）
  function shell(g, w, d, h, opt) {
    opt = opt || {};
    var floorTex = opt.floorMap ? gridTex(opt.floorMap, opt.floorBase || '#cdd6d4', opt.floorLine || '#adb9b6', opt.floorRep || 8, opt.floorStain) : null;
    var floorM = floorTex
      ? new THREE.MeshStandardMaterial({ map: floorTex, color: 0xffffff, roughness: 0.68, metalness: 0.0 })
      : std(opt.floor === undefined ? 0xcfc6b4 : opt.floor, 0.72);
    var wallM = std(opt.wall === undefined ? 0xf0ece2 : opt.wall, 0.92);
    var ceilM = std(opt.ceil === undefined ? 0xf8f8f6 : opt.ceil, 0.96);
    bx(g, w, 0.12, d, 0, -0.06, 0, floorM, false);
    bx(g, w, 0.16, d, 0, h + 0.08, 0, ceilM, false);
    bx(g, w + 0.6, h, 0.3, 0, h / 2, -d / 2 - 0.15, wallM, false);
    bx(g, 0.3, h, d, -w / 2 - 0.15, h / 2, 0, wallM, false);
    bx(g, 0.3, h, d, w / 2 + 0.15, h / 2, 0, wallM, false);
    var doorW = opt.doorW === undefined ? 3.2 : opt.doorW, doorX = opt.doorX || 0, doorH = opt.doorH || 2.6;
    var lLen = 0, rLen = 0;
    if (doorW > 0.05) {
      lLen = (doorX - doorW / 2) - (-w / 2 - 0.3);
      rLen = (w / 2 + 0.3) - (doorX + doorW / 2);
      if (lLen > 0.05) bx(g, lLen, h, 0.3, (-w / 2 - 0.3) + lLen / 2, h / 2, d / 2 + 0.15, wallM, false);
      if (rLen > 0.05) bx(g, rLen, h, 0.3, (w / 2 + 0.3) - rLen / 2, h / 2, d / 2 + 0.15, wallM, false);
      if (h > doorH) bx(g, doorW, h - doorH, 0.3, doorX, doorH + (h - doorH) / 2, d / 2 + 0.15, wallM, false);
    } else bx(g, w + 0.6, h, 0.3, 0, h / 2, d / 2 + 0.15, wallM, false);
    var sk = std(opt.skirt === undefined ? 0xe2dcd0 : opt.skirt, 0.72);
    bx(g, w, 0.14, 0.06, 0, 0.07, -d / 2 + 0.03, sk, false);
    bx(g, 0.06, 0.14, d, -w / 2 + 0.03, 0.07, 0, sk, false);
    bx(g, 0.06, 0.14, d, w / 2 - 0.03, 0.07, 0, sk, false);
    if (doorW > 0.05) {
      if (lLen > 0.1) bx(g, lLen - 0.6, 0.14, 0.06, (-w / 2 + (doorX - doorW / 2)) / 2, 0.07, d / 2 - 0.03, sk, false);
      if (rLen > 0.1) bx(g, rLen - 0.6, 0.14, 0.06, (w / 2 + doorX + doorW / 2) / 2, 0.07, d / 2 - 0.03, sk, false);
    } else bx(g, w, 0.14, 0.06, 0, 0.07, d / 2 - 0.03, sk, false);
    if (opt.wain) {
      var wnM = std(opt.wain, 0.88), cpM = std(opt.wainCap === undefined ? 0x8fa3a0 : opt.wainCap, 0.7);
      bx(g, w, 1.1, 0.06, 0, 0.55, -d / 2 + 0.015, wnM, false);
      bx(g, 0.06, 1.1, d, -w / 2 + 0.015, 0.55, 0, wnM, false);
      bx(g, 0.06, 1.1, d, w / 2 - 0.015, 0.55, 0, wnM, false);
      if (doorW > 0.05) {
        var ls = doorX - doorW / 2 + w / 2;
        if (ls > 0.1) bx(g, ls, 1.1, 0.06, -w / 2 + ls / 2, 0.55, d / 2 - 0.015, wnM, false);
        var rs = w / 2 - (doorX + doorW / 2);
        if (rs > 0.1) bx(g, rs, 1.1, 0.06, w / 2 - rs / 2, 0.55, d / 2 - 0.015, wnM, false);
      } else bx(g, w, 1.1, 0.06, 0, 0.55, d / 2 - 0.015, wnM, false);
      bx(g, w, 0.06, 0.1, 0, 1.13, -d / 2 + 0.03, cpM, false);
      bx(g, 0.1, 0.06, d, -w / 2 + 0.03, 1.13, 0, cpM, false);
      bx(g, 0.1, 0.06, d, w / 2 - 0.03, 1.13, 0, cpM, false);
    }
    coll(0, 0, w + 2, d + 2, -1.0, 0.02, 'r72_floor');
    coll(0, -d / 2 - 0.3, w + 1, 0.6, 0, h + 1, 'r72_wall');
    coll(-w / 2 - 0.3, 0, 0.6, d + 1, 0, h + 1, 'r72_wall');
    coll(w / 2 + 0.3, 0, 0.6, d + 1, 0, h + 1, 'r72_wall');
    if (doorW > 0.05) {
      if (lLen > 0.05) coll((-w / 2 - 0.3) + lLen / 2, d / 2 + 0.3, lLen, 0.6, 0, h + 1, 'r72_wall');
      if (rLen > 0.05) coll((w / 2 + 0.3) - rLen / 2, d / 2 + 0.3, rLen, 0.6, 0, h + 1, 'r72_wall');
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
      coll(doorX, d / 2 + 0.02, doorW, 0.16, 0, doorH, 'r72_door');
    } else {
      coll(0, d / 2 + 0.3, w + 1, 0.6, 0, h + 1, 'r72_wall');
    }
    ceilLamps(g, w, d, h, opt.lamp, opt.lampZ);
  }
  function say(lines) { if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.start) XF.ui.dialogue.start(lines); }
  function toast(msg) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg); }

  /* ============================================================
   * 1) 方岛市民服务中心 · 政务大厅（净高 5.4m）
   * ============================================================ */
  I.defs.push({
    id: 'r72_civic_hall', name: '方岛市民服务中心 · 政务大厅',
    w: 32, d: 18, h: 5.4, origin: { x: 10000, z: 8600 },
    entry: { x: 0, z: 7.4, y: 0.1, ry: Math.PI },
    exitPos: { x: -292, z: 711.8, y: 0.62, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 32, D = 18, H = 5.4;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      shell(g, W, D, H, {
        floorMap: 'r72_civic', floorBase: '#dcd6c8', floorLine: '#b8b2a2', floorRep: 9, floorStain: 1,
        wall: 0xeef0ee, ceil: 0xf6f6f2, skirt: 0x8a8f94, wain: 0xc9d2d6, wainCap: 0x5b6770,
        doorW: 4.0, doorH: 3.0, lamp: 0xf4f8ff, lampZ: 2.2
      });
      sign(g, '方岛市民服务中心 · 政务大厅', 0, 4.65, 8.82, Math.PI, 9.0, 0.66, { bg: '#0f4a63', fg: '#f2fbff', size: 58, tw: 1024, th: 128 });
      // 北墙：4 个综合窗口
      var wins = [[-10.5, 'A01', '户籍 · 身份证'], [-3.5, 'A02', '社保 · 医保'], [3.5, 'A03', '出入境 · 证照'], [10.5, 'A04', '综合受理']];
      wins.forEach(function (w) {
        var cx = w[0];
        bx(g, 5.6, 1.05, 0.95, cx, 0.525, -7.3, M.wood, true);
        bx(g, 5.7, 0.06, 1.05, cx, 1.08, -7.3, M.white, false);
        bx(g, 5.3, 0.5, 0.05, cx, 0.55, -6.81, std(0x1f6fa8, 0.7), false);
        coll(cx, -7.3, 5.7, 1.15, 0, 1.15, 'r72_civic_desk');
        // 服务窗口玻璃隔断
        bx(g, 5.2, 0.08, 0.12, cx, 2.35, -7.72, M.steel, false);
        bx(g, 5.1, 0.95, 0.05, cx, 1.85, -7.72, gl, false);
        bx(g, 0.08, 1.0, 0.12, cx - 2.58, 1.85, -7.71, M.steel, false);
        bx(g, 0.08, 1.0, 0.12, cx + 2.58, 1.85, -7.71, M.steel, false);
        // 叫号小屏 + 窗口牌
        bx(g, 1.15, 0.42, 0.08, cx, 3.0, -8.8, std(0x14191e, 0.5), false);
        sign(g, w[1], cx, 3.0, -8.75, 0, 0.95, 0.34, { bg: '#14191e', fg: '#ff8a5a', tw: 256, th: 96, size: 56 });
        bx(g, 2.7, 0.5, 0.08, cx, 3.66, -8.8, std(0x0f4a63, 0.7), false);
        sign(g, w[2], cx, 3.66, -8.75, 0, 2.5, 0.4, { bg: '#0f4a63', fg: '#eaf7ff', tw: 640, th: 96, size: 46 });
        // 窗口后的工作人员（方族：无嘴、无手臂；身体蓝色，穿统一浅色制服）
        person(g, cx, 0, -8.2, 0, { raise: true, body: 0x58b6e6, outfit: 0xdce8ee, cap: true, capMat: std(0x0f4a63, 0.75) });
        bx(g, 0.32, 0.12, 0.04, cx, 1.02, -8.31, std(0x0f4a63, 0.7), false);
      });
      bx(g, 20, 0.9, 0.08, 0, 4.35, -8.82, std(0x0f4a63, 0.7), false);
      sign(g, '为民服务 · 一次办好', 0, 4.35, -8.76, 0, 18, 0.72, { bg: '#0f4a63', fg: '#eaf7ff', tw: 1024, th: 128, size: 64 });

      // 西侧：取号机 ×2
      [[-14.2, -5.0], [-14.2, -3.0]].forEach(function (p) {
        bx(g, 0.95, 1.5, 0.62, p[0], 0.75, p[1], M.dark, true);
        bx(g, 0.7, 0.5, 0.05, p[0] + 0.36, 1.12, p[1], new THREE.MeshBasicMaterial({ color: 0x4aa8e0 }), false);
        bx(g, 0.3, 0.08, 0.12, p[0] + 0.2, 0.9, p[1] - 0.2, M.steel, false);
        coll(p[0], p[1], 1.15, 0.8, 0, 1.6, 'r72_civic_kiosk');
      });
      sign(g, '取号机 · 请取号', -14.75, 2.0, -4.0, Math.PI / 2, 2.2, 0.36, { bg: '#1f6fa8', fg: '#eef8ff', tw: 512, size: 40 });
      // 西墙：政务公开 · 办事指南
      bx(g, 0.08, 1.8, 4.6, -15.82, 2.0, 2.4, std(0x0f4a63, 0.75), false);
      bx(g, 0.05, 1.5, 4.2, -15.76, 2.0, 2.4, std(0xf4f2ea, 0.9), false);
      sign(g, '政务公开 · 办事指南', -15.72, 3.12, 2.4, Math.PI / 2, 4.2, 0.42, { bg: '#0f4a63', fg: '#eaf7ff', tw: 640, size: 44 });
      [[1.0, '户籍办理', '#2a6a8a'], [-0.2, '社保医保', '#2a6a8a'], [-1.4, '出入境', '#2a6a8a'], [2.2, '便民服务', '#8a6a2a']].forEach(function (p) {
        bx(g, 0.04, 0.92, 0.95, -15.7, 2.0, p[0], std(0xf6efdc, 0.9), false);
        sign(g, p[1], -15.66, 2.2, p[0], Math.PI / 2, 0.85, 0.22, { bg: p[2], fg: '#ffffff', tw: 256, th: 64, size: 36 });
        bx(g, 0.03, 0.05, 0.7, -15.65, 2.02, p[0], std(0x7a8a92, 0.85), false);
        bx(g, 0.03, 0.05, 0.7, -15.65, 1.88, p[0], std(0x9aa8ae, 0.85), false);
      });
      // 等候长椅两排（面朝北侧窗口）
      [[-8.4, -4.7], [-8.4, -2.8]].forEach(function (p) {
        var bxp = p[0], bz = p[1], len = 6.4;
        bx(g, len, 0.1, 0.56, bxp, 0.46, bz, M.blue, true);
        bx(g, len, 0.55, 0.12, bxp, 0.75, bz + 0.32, M.blue, false);
        bx(g, 0.12, 0.42, 0.5, bxp - len / 2 + 0.4, 0.21, bz, M.steel, false);
        bx(g, 0.12, 0.42, 0.5, bxp + len / 2 - 0.4, 0.21, bz, M.steel, false);
        coll(bxp, bz, len + 0.2, 0.85, 0, 0.95, 'r72_civic_bench');
      });
      // 总服务台（中部偏东）
      bx(g, 3.4, 1.02, 0.95, 7.5, 0.51, 1.5, M.wood, true);
      bx(g, 3.55, 0.06, 1.08, 7.5, 1.04, 1.5, M.white, false);
      bx(g, 3.2, 0.5, 0.05, 7.5, 0.55, 2.01, std(0x0f4a63, 0.7), false);
      bx(g, 2.1, 0.42, 0.34, 7.5, 1.28, 1.35, std(0x0f4a63, 0.7), false);
      sign(g, '总服务台 · 咨询 / 指引', 7.5, 1.62, 2.62, 0, 2.9, 0.36, { bg: '#0f4a63', fg: '#eaf7ff', tw: 640, size: 40 });
      person(g, 7.5, 0, 0.65, 0, { body: 0x58b6e6, outfit: 0xdce8ee });
      coll(7.5, 1.5, 3.6, 1.2, 0, 1.1, 'r72_civic_info');
      // 东墙：自助政务机 ×3
      [[-3.2, 'A'], [0, 'B'], [3.2, 'C']].forEach(function (p, i) {
        bx(g, 0.62, 1.9, 0.95, 15.15, 0.95, p[0], M.dark, true);
        bx(g, 0.05, 0.62, 0.55, 14.82, 1.25, p[0], new THREE.MeshBasicMaterial({ color: 0x4aa8e0 }), false);
        bx(g, 0.3, 0.12, 0.34, 14.86, 0.78, p[0], M.steel, false);
        sign(g, '自助政务 ' + p[1], 14.81, 1.75, p[0], -Math.PI / 2, 0.8, 0.2, { bg: '#14191e', fg: '#8fd8ff', tw: 256, th: 64, size: 32 });
        coll(15.15, p[0], 0.85, 1.1, 0, 2.0, 'r72_civic_self');
      });
      sign(g, '自助政务机 · 查记录 · 打证明', 15.95, 2.75, 0, -Math.PI / 2, 5.0, 0.44, { bg: '#1f6fa8', fg: '#eef8ff', tw: 640, size: 42 });
      // 绿植与饮水角
      plant(g, 14.4, 0, 7.2, 1.15); plant(g, -14.8, 0, 7.2, 1.15); plant(g, -14.8, 0, -7.6, 1.15);
      bx(g, 0.55, 1.15, 0.48, 13.9, 0.58, -7.4, M.white, true);
      cyl(g, 0.17, 0.17, 0.42, 13.9, 1.42, -7.4, std(0x8fc8e8, 0.25), 12);
      coll(13.9, -7.4, 0.8, 0.7, 0, 1.5, 'r72_civic_water');
      addLight(g, 0, 4.9, 0, 0xf4f8ff, 0.85, 30);

      spot(def, 'r72_civic_ticket', -12.8, -4.0, 2.2, '取号机 · 取一个办事号', function () {
        toast('滴滴——取号纸：A038 · 前面还有 12 位');
        say([
          { name: '旁白', text: '取号机吐出一张小纸条：A038，前面还有 12 位。大厅里广播正念到“请 A026 号到 3 号窗口”。' },
          { name: '小方', text: '（原来大人办事要等这么久……我就在旁边看看窗口是怎么工作的吧。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_civic_window', -3.5, -6.0, 2.2, '综合窗口 · 问问户籍 / 医保业务', function () {
        say([
          { name: '窗口办事员', text: '您好，办什么业务？户籍、社保、医保、出入境都能在这儿问。小朋友的话，可以先拿份办事指南看看。' },
          { name: '小方', text: '（桌上有老花镜、印泥和小绿植，玻璃上贴着“一次办好”的蓝色贴纸。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_civic_info', 7.5, 2.75, 2.2, '总服务台 · 咨询办事流程', function () {
        say([
          { name: '总服务台工作人员', text: '第一次来先去西边取号机取号，再到北侧对应窗口办；自助机在东墙，打证明、查记录都可以用。' },
          { name: '小方', text: '谢谢！我记住了。', role: 'thought' }
        ]);
      });
      spot(def, 'r72_civic_self', 12.9, 0, 2.4, '自助政务机 · 查一查方岛通', function () {
        say([
          { name: '旁白', text: '屏幕亮着“方岛政务自助办”：社保查询、居住证明打印、公交卡充值、办事进度查询四个大按钮。' },
          { name: '小方', text: '（点了一下进度查询，转了两圈，跳出一行小字：系统升级中，请到综合窗口办理。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_civic_board', -13.9, 2.4, 2.2, '看看政务公开栏 · 办事指南', function () {
        say([
          { name: '旁白', text: '公开栏分成四栏：户籍办理、社保医保、出入境、便民服务。每栏下面都挂着可撕取的表格和蓝色流程图。' },
          { name: '小方', text: '（出入境那一栏夹着几张方岛之眼的明信片，原来是给新市民的欢迎页。）', role: 'thought' }
        ]);
      });
      spot(def, 'exit', 0, 8.2, 2.0, '走出市民服务中心 · 回到广场台阶', 'exit');
    }
  });

  /* ============================================================
   * 2) 方岛食品厂 · 鱼丸车间参观走廊 + 门市部（净高 5.4m）
   * ============================================================ */
  I.defs.push({
    id: 'r72_factory', name: '方岛食品厂 · 鱼丸车间与门市部',
    w: 30, d: 18, h: 5.4, origin: { x: 10200, z: 8600 },
    entry: { x: 0, z: 7.4, y: 0.1, ry: Math.PI },
    exitPos: { x: 1105, z: -663.2, y: 0.52, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 30, D = 18, H = 5.4;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      shell(g, W, D, H, {
        floorMap: 'r72_factory', floorBase: '#cfd6d2', floorLine: '#aeb8b2', floorRep: 8, floorStain: 1,
        wall: 0xe9efe8, ceil: 0xf2f5f0, skirt: 0x7f8f8c, wain: 0xb7c9c2, wainCap: 0x50706c,
        doorW: 4.0, doorH: 3.0, lamp: 0xf4f9ff, lampZ: 2.6
      });
      sign(g, '方岛食品厂 · 鱼丸车间与门市部', 0, 4.55, 8.82, Math.PI, 9.0, 0.62, { bg: '#5a2a16', fg: '#ffe9c4', size: 58, tw: 1024, th: 128 });

      // ---- 生产线玻璃隔断（z = -2.8）----
      [-14.5, -8.7, -2.9, 2.9, 8.7, 14.5].forEach(function (px) {
        bx(g, 0.14, 3.0, 0.16, px, 1.5, -2.8, M.steel, false);
      });
      [-11.6, -5.8, 0, 5.8, 11.6].forEach(function (cx) {
        bx(g, 5.5, 2.7, 0.05, cx, 1.55, -2.8, gl, false);
      });
      bx(g, 29.2, 0.14, 0.2, 0, 3.06, -2.8, M.steel, false);
      bx(g, 29.2, 0.16, 0.24, 0, 0.1, -2.8, M.steel, false);
      coll(0, -2.8, 29.6, 0.35, 0, 3.2, 'r72_factory_glass');
      bx(g, 10.6, 0.6, 0.1, 0, 3.55, -2.72, std(0x5a2a16, 0.7), false);
      sign(g, '鱼丸 · 鱼糕 · 海味罐头 生产线（参观走廊）', 0, 3.55, -2.66, 0, 10.2, 0.5, { bg: '#5a2a16', fg: '#ffe9c4', tw: 1024, th: 96, size: 44 });

      // ---- 玻璃后的生产区（z -8.4..-3.2）----
      var steel2 = std(0xc2ccd2, 0.38, 0.4);
      [-9, -3, 3, 9].forEach(function (vx) {
        cyl(g, 0.95, 1.0, 1.5, vx, 0.75, -6.1, steel2, 16);
        cyl(g, 1.02, 1.02, 0.1, vx, 1.55, -6.1, M.steel, 16);
        cyl(g, 0.16, 0.16, 0.7, vx, 1.95, -6.1, steel2, 10);
        spr(g, 0.55, vx - 0.2, 2.55, -6.1, steamMat);
        spr(g, 0.42, vx + 0.35, 2.85, -6.2, steamMat);
      });
      // 传送带 + 托盘
      bx(g, 22, 0.5, 1.1, 0, 0.55, -4.0, steel2, false);
      bx(g, 21.6, 0.06, 0.9, 0, 0.83, -4.0, std(0x3a4248, 0.6), false);
      for (var ti = -8; ti <= 8; ti += 2.6) {
        bx(g, 0.8, 0.1, 0.62, ti, 0.92, -4.0, M.white, false);
      }
      // 管道
      bx(g, 26, 0.18, 0.18, 0, 3.7, -8.3, steel2, false);
      [-9, -3, 3, 9].forEach(function (px2) { bx(g, 0.16, 2.6, 0.16, px2, 2.4, -8.3, steel2, false); });
      // 车间工人（白帽、浅色工服）
      person(g, -6, 0, -7.2, 0, { raise: true, body: 0x58b6e6, outfit: 0xf0f2ee, cap: true, capMat: std(0xf6f7f4, 0.85) });
      person(g, 4.5, 0, -7.2, 0, { raise: true, body: 0x58b6e6, outfit: 0xf0f2ee, cap: true, capMat: std(0xf6f7f4, 0.85) });
      bx(g, 12, 0.9, 0.1, 0, 4.35, -8.82, std(0x5a2a16, 0.7), false);
      sign(g, '方岛食品厂 · 老字号鱼丸', 0, 4.35, -8.76, 0, 11.4, 0.72, { bg: '#5a2a16', fg: '#ffe9c4', tw: 1024, th: 128, size: 64 });
      addLight(g, 0, 4.4, -5.5, 0xeaf4ff, 0.55, 18);

      // ---- 门市部柜台（西侧，沿 z 向）----
      bx(g, 0.95, 1.0, 6.0, -11.8, 0.5, 2.2, M.wood, true);
      bx(g, 1.08, 0.06, 6.15, -11.8, 1.03, 2.2, M.white, false);
      bx(g, 0.05, 0.5, 5.7, -11.3, 0.52, 2.2, std(0x1f6fa8, 0.7), false);
      bx(g, 0.7, 0.45, 4.8, -11.8, 1.3, 2.2, gl, false);
      [1.0, 2.4, 3.8].forEach(function (tz) {
        bx(g, 0.5, 0.08, 1.05, -11.8, 1.11, tz, M.white, false);
        for (var bi = 0; bi < 4; bi++) sph(g, 0.09, -11.8, 1.19, tz - 0.36 + bi * 0.24, std(0xf2efe6, 0.8));
      });
      coll(-11.8, 2.2, 1.2, 6.2, 0, 1.1, 'r72_factory_counter');
      person(g, -12.7, 0, 0.8, Math.PI / 2, { raise: true, body: 0x58b6e6, outfit: 0xf0f2ee, apron: 0x1f6fa8, cap: true, capMat: std(0xf6f7f4, 0.85) });
      person(g, -12.7, 0, 3.6, Math.PI / 2, { raise: true, body: 0x58b6e6, outfit: 0xf0f2ee, apron: 0x1f6fa8, cap: true, capMat: std(0xf6f7f4, 0.85) });
      sign(g, '门市部 · 现打鱼丸 · 鱼糕', -14.9, 3.05, 2.2, Math.PI / 2, 5.6, 0.5, { bg: '#8a3a1e', fg: '#fff0d4', tw: 640, size: 46 });

      // ---- 试吃台（中部岛台）----
      bx(g, 2.0, 0.85, 0.85, -3.6, 0.425, 3.2, M.white, true);
      bx(g, 2.04, 0.42, 0.05, -3.6, 0.5, 3.64, std(0x1f6fa8, 0.7), false);
      bx(g, 1.3, 0.06, 0.5, -3.6, 0.88, 3.2, M.steel, false);
      for (var fi = 0; fi < 5; fi++) sph(g, 0.075, -4.12 + fi * 0.26, 0.96, 3.2, std(0xf4f0e2, 0.82));
      cyl(g, 0.06, 0.06, 0.16, -2.85, 0.94, 3.2, M.steel, 8);
      sign(g, '试吃台 · 刚出锅的鱼丸', -3.6, 1.42, 3.64, 0, 1.9, 0.3, { bg: '#8a3a1e', fg: '#fff0d4', tw: 512, size: 36 });
      coll(-3.6, 3.2, 2.2, 1.0, 0, 0.95, 'r72_factory_taste');

      // ---- 海味罐头货架（东墙）----
      bx(g, 0.85, 2.4, 6.0, 14.1, 1.2, 2.6, M.woodD, false);
      [0.85, 1.45, 2.05].forEach(function (sy) { bx(g, 0.9, 0.06, 5.8, 14.0, sy, 2.6, M.wood, false); });
      var canCols = [std(0xc8342b, 0.55), std(0xe8b83a, 0.55), std(0xf2f0e8, 0.7), std(0x2f7a8a, 0.55)];
      [1.0, 1.6, 2.2].forEach(function (sy2) {
        for (var ci = 0; ci < 10; ci++) cyl(g, 0.11, 0.11, 0.28, 13.9, sy2 + 0.14, 0.1 + ci * 0.55, canCols[(ci + Math.round(sy2 * 10)) % 4], 10);
      });
      sign(g, '海味罐头 · 鱼糕礼盒', 14.1, 2.85, 2.6, -Math.PI / 2, 4.8, 0.42, { bg: '#1f6fa8', fg: '#eef8ff', tw: 640, size: 44 });
      coll(14.1, 2.6, 1.05, 6.2, 0, 2.4, 'r72_factory_shelf');

      // ---- 南墙海报 + 绿植 ----
      bx(g, 4.6, 1.7, 0.08, 8.6, 2.05, 8.86, std(0xf4ecd8, 0.9), false);
      sign(g, '方岛食品厂 · 始于 1958', 8.6, 2.45, 8.8, Math.PI, 3.8, 0.42, { bg: '#f4ecd8', fg: '#5a2a16', tw: 640, size: 44 });
      sign(g, '一锅老汤 · 一颗好丸', 8.6, 1.85, 8.8, Math.PI, 3.4, 0.34, { bg: '#f4ecd8', fg: '#8a3a1e', tw: 640, size: 38 });
      plant(g, 13.6, 0, 7.8, 1.15); plant(g, -13.6, 0, 7.8, 1.15);
      addLight(g, 0, 4.9, 1.5, 0xf4f9ff, 0.85, 30);

      spot(def, 'r72_factory_line', -5.8, -1.5, 2.3, '隔着玻璃看鱼丸生产线', function () {
        say([
          { name: '旁白', text: '不锈钢大锅咕嘟咕嘟冒着白汽，师傅把雪白的鱼浆一勺勺挤成圆丸，落进传送带上的托盘里，热气扑在玻璃上蒙了一层雾。' },
          { name: '小方', text: '（隔着玻璃都好像闻到鲜味了——原来一颗鱼丸要过这么多道工序。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_factory_taste', -3.6, 4.4, 2.0, '试吃台 · 尝一颗刚出锅的鱼丸', function () {
        toast('尝了一颗刚出锅的鱼丸——弹牙，烫嘴，是海的味道');
        say([{ name: '旁白', text: '牙签串起一颗热乎乎的鱼丸，咬下去弹了一下，鲜汤在嘴里散开。旁边的提示牌写着：“小心烫口”。' }]);
      });
      spot(def, 'r72_factory_buy', -10.2, 2.2, 2.2, '门市部 · 买一袋现打鱼丸（6 方币）', function () {
        var Gm = XF.game;
        if (!Gm.spend(6)) { say([{ name: '店员', text: '一袋 6 方币，零花钱不够的话，先到旁边试吃台尝一颗也行。' }]); return; }
        say([
          { name: '店员', text: '刚出锅的，还烫手——拿好！回家下汤、煮面都鲜。' },
          { name: '小方', text: '（袋口冒着热气，鱼丸圆滚滚的，隔着袋子都闻得到鲜味。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_factory_can', 12.5, 2.6, 2.2, '看看海味罐头货架', function () {
        say([
          { name: '旁白', text: '三层货架上码着红、黄、蓝三色罐头：鱼丸罐头、鱼糕罐头、海味礼盒，罐身上都印着方岛食品厂的老烟囱。' },
          { name: '小方', text: '（最下面一排是给游客的伴手礼，包装上还有一只三条腿的橘猫插画？大概是隔壁设计师画的。）', role: 'thought' }
        ]);
      });
      spot(def, 'exit', 0, 8.2, 2.0, '走出食品厂门市部 · 回到厂门口', 'exit');
    }
  });

  /* ============================================================
   * 3) 老街菜市场 · 大棚（净高 5.2m）
   * ============================================================ */
  I.defs.push({
    id: 'r72_market', name: '老街菜市场',
    w: 34, d: 22, h: 5.2, origin: { x: 10400, z: 8600 },
    entry: { x: 0, z: 9.4, y: 0.1, ry: Math.PI },
    exitPos: { x: 60, z: 526.2, y: 0.46, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 34, D = 22, H = 5.2;
      shell(g, W, D, H, {
        floorMap: 'r72_market', floorBase: '#b9b6ab', floorLine: '#96938a', floorRep: 10, floorStain: 2,
        wall: 0xdcd2c0, ceil: 0xe4dac6, skirt: 0x6a5a48,
        doorW: 5.0, doorH: 3.0, lamp: 0xffe4b8, lampZ: -5.4
      });
      ceilLamps(g, W, D, H, 0xffe4b8, 4.6);
      sign(g, '老街菜市场 · 海鲜 / 蔬菜 / 熟食 / 早点', 0, 4.45, 10.82, Math.PI, 11.0, 0.58, { bg: '#6a3d12', fg: '#fff2cf', size: 54, tw: 1024, th: 128 });

      // ---- 北排三个摊（海鲜 / 蔬菜 / 熟食早点）----
      function northStall(sx, title, stripCol, awCol) {
        bx(g, 6.8, 0.95, 1.8, sx, 0.475, -7.4, M.white, true);
        bx(g, 7.0, 0.08, 2.0, sx, 0.99, -7.4, M.steel, false);
        bx(g, 6.6, 0.55, 0.05, sx, 0.5, -6.49, std(stripCol, 0.75), false);
        bx(g, 7.6, 0.12, 2.9, sx, 3.35, -7.1, std(awCol, 0.85), false);
        bx(g, 7.6, 0.34, 0.06, sx, 3.12, -5.66, std(awCol, 0.85), false);
        bx(g, 2.8, 0.5, 0.08, sx, 3.78, -5.62, std(0x3a2a18, 0.7), false);
        sign(g, title, sx, 3.78, -5.57, 0, 2.6, 0.4, { bg: '#3a2a18', fg: '#ffe9bc', tw: 512, th: 96, size: 44 });
        [-3.6, 3.6].forEach(function (dx) { bx(g, 0.12, 3.3, 0.12, sx + dx, 1.65, -6.5, M.steel, false); });
        coll(sx, -7.4, 7.1, 2.2, 0, 1.1, 'r72_mkt_stall');
        person(g, sx, 0, -8.5, 0, { raise: true, body: 0x58b6e6, outfit: 0xefe9dc, apron: 0xf0ede2, cap: true, capMat: std(0xf2f2ee, 0.85) });
      }
      // 海鲜摊
      northStall(-10, '海鲜摊 · 冰鲜直达', 0x1f6fa8, 0x2a6a8a);
      bx(g, 6.0, 0.12, 1.5, -10, 1.09, -7.3, std(0xd6edf4, 0.5), false);
      for (var fi = 0; fi < 6; fi++) {
        var fm = bx(g, 1.1, 0.1, 0.24, -12.2 + fi * 0.86, 1.2, -7.55 + (fi % 2) * 0.45, std(fi % 2 ? 0x9fb6c2 : 0xb0c4ce, 0.45), false);
        fm.rotation.y = (fi % 3) * 0.25 - 0.25;
      }
      for (var si = 0; si < 5; si++) bx(g, 0.2, 0.14, 0.26, -7.9 + si * 0.24, 1.2, -7.25, std(0xe8a070, 0.6), false);
      for (var bi2 = 0; bi2 < 4; bi2++) cyl(g, 0.14, 0.16, 0.12, -12.4 + bi2 * 0.36, 1.17, -6.95, std(0x5a6a78, 0.5), 8);
      sign(g, '带鱼 18 · 鲳鱼 22 · 对虾 32', -10, 1.78, -6.55, 0, 4.4, 0.3, { bg: '#fff3d6', fg: '#7a2a12', tw: 640, size: 36 });
      // 蔬菜摊
      northStall(0, '蔬菜摊 · 本地时令', 0x3f7a3e, 0x3f8a4a);
      [[-1.9, 0x4f9a4a, 0x6ab05a], [-0.05, 0xd8442a, 0xe8604a], [1.8, 0xe89a3a, 0xf0b04a]].forEach(function (c) {
        bx(g, 1.7, 0.42, 1.2, c[0], 1.2, -7.3, M.wood, false);
        bx(g, 1.46, 0.24, 0.96, c[0], 1.53, -7.3, std(c[1], 0.88), false);
        bx(g, 0.7, 0.2, 0.5, c[0] - 0.32, 1.66, -7.3, std(c[2], 0.88), false);
        bx(g, 0.6, 0.2, 0.5, c[0] + 0.34, 1.65, -7.18, std(c[2], 0.88), false);
      });
      spr(g, 0.4, -0.6, 2.0, -7.0, steamMat);
      sign(g, '青菜 3 · 西红柿 5 · 土豆 2.5', 0, 1.78, -6.55, 0, 4.4, 0.3, { bg: '#fff3d6', fg: '#2a5a22', tw: 640, size: 36 });
      // 熟食早点摊
      northStall(10, '熟食早点 · 包子蒸笼', 0xc8342b, 0xc8523a);
      [8.4, 10.0, 11.6].forEach(function (sx2) {
        for (var li = 0; li < 3; li++) cyl(g, 0.42, 0.42, 0.18, sx2, 1.14 + li * 0.2, -7.3, std(0xd8c090, 0.85), 14);
        cyl(g, 0.3, 0.38, 0.12, sx2, 1.78, -7.3, M.wood, 14);
        spr(g, 0.5, sx2, 2.4, -7.25, steamMat);
        spr(g, 0.36, sx2 + 0.2, 2.72, -7.3, steamMat);
      });
      bx(g, 1.8, 0.06, 1.1, 10, 1.08, -7.5, M.steel, false);
      [[9.5, 0.3], [10.2, 0.5], [10.7, 0.2], [9.9, 0.75]].forEach(function (p, i) { bx(g, 0.26, 0.16, 0.26, p[0], 1.18, -7.6 + (i % 2) * 0.22, std(i % 2 ? 0x9a4a2a : 0xc87a3a, 0.8), false); });
      sign(g, '鲜肉包 2 · 豆浆 2 · 烧腊', 10, 1.78, -6.55, 0, 4.4, 0.3, { bg: '#fff3d6', fg: '#7a2a12', tw: 640, size: 36 });

      // ---- 中排岛摊两个（水果 / 干货海味）----
      function islandStall(sx, title, stripCol, awCol) {
        bx(g, 5.6, 0.95, 1.6, sx, 0.475, 0.5, M.white, true);
        bx(g, 5.8, 0.08, 1.8, sx, 0.99, 0.5, M.steel, false);
        bx(g, 5.4, 0.55, 0.05, sx, 0.5, 1.31, std(stripCol, 0.75), false);
        bx(g, 6.2, 0.12, 2.6, sx, 3.2, 0.5, std(awCol, 0.85), false);
        bx(g, 6.2, 0.32, 0.06, sx, 3.0, 1.78, std(awCol, 0.85), false);
        bx(g, 2.6, 0.46, 0.08, sx, 3.6, 1.74, std(0x3a2a18, 0.7), false);
        sign(g, title, sx, 3.6, 1.69, 0, 2.4, 0.38, { bg: '#3a2a18', fg: '#ffe9bc', tw: 512, th: 96, size: 42 });
        [-2.9, 2.9].forEach(function (dx) { bx(g, 0.12, 3.15, 0.12, sx + dx, 1.6, 1.3, M.steel, false); });
        coll(sx, 0.5, 5.9, 2.0, 0, 1.1, 'r72_mkt_island');
        person(g, sx, 0, -0.6, 0, { raise: true, outfit: 0xefe9dc, apron: 0xe8e2d2 });
      }
      islandStall(-7, '水果摊 · 当季鲜果', 0xe89a3a, 0xe0a33c);
      [[-8.9, 0xe87a2a, 0xf09a3a], [-7.0, 0xd8442a, 0xe8604a], [-5.1, 0xe8c83a, 0xf0dc5a]].forEach(function (c, i) {
        bx(g, 1.6, 0.36, 1.1, c[0], 1.2, 0.5, M.wood, false);
        bx(g, 1.4, 0.22, 0.9, c[0], 1.48, 0.5, std(c[1], 0.88), false);
        sph(g, 0.24, c[0] - 0.3, 1.66, 0.5, std(c[2], 0.85));
        sph(g, 0.24, c[0] + 0.3, 1.66, 0.44, std(c[2], 0.85));
      });
      sign(g, '西瓜 · 芒果 · 荔枝 · 椰子', -7, 1.78, 1.42, 0, 4.0, 0.3, { bg: '#fff3d6', fg: '#7a4a12', tw: 640, size: 36 });
      islandStall(7, '干货海味 · 紫菜虾皮', 0x7a5a2a, 0x8a6a2a);
      [[5.3, 0x5a3a22], [6.5, 0xc8342b], [7.7, 0x8a6a3a], [8.7, 0x2f5a7a]].forEach(function (c) {
        cyl(g, 0.24, 0.24, 0.4, c[0], 1.22, 0.5, std(0xf2e6cc, 0.85), 12);
        cyl(g, 0.2, 0.2, 0.12, c[0], 1.48, 0.5, std(c[1], 0.8), 12);
      });
      sign(g, '紫菜 · 虾皮 · 干贝 · 鱼干', 7, 1.78, 1.42, 0, 4.0, 0.3, { bg: '#fff3d6', fg: '#5a3a12', tw: 640, size: 36 });

      // ---- 公平秤 ----
      bx(g, 1.3, 0.85, 0.9, 13.6, 0.425, 5.6, M.wood, true);
      bx(g, 1.36, 0.06, 0.96, 13.6, 0.88, 5.6, M.steel, false);
      cyl(g, 0.32, 0.32, 0.1, 13.6, 0.96, 5.6, std(0xf2f2ee, 0.6), 16);
      bx(g, 0.28, 0.34, 0.06, 13.95, 1.14, 5.6, M.white, false);
      sign(g, '公平秤', 13.6, 0.66, 6.07, 0, 1.1, 0.26, { bg: '#3f7a3e', fg: '#f2ffe8', tw: 256, size: 36 });
      coll(13.6, 5.6, 1.5, 1.1, 0, 0.95, 'r72_mkt_scale');

      // ---- 今日菜价黑板（西门内侧）----
      bx(g, 0.1, 1.9, 2.6, -13.6, 0.95, 6.4, M.woodD, true);
      sign(g, '今日菜价 · 海鲜 / 蔬菜 / 熟食', -13.54, 1.3, 6.4, Math.PI / 2, 2.3, 1.2, { bg: '#23402a', fg: '#fff2c8', tw: 512, th: 256, size: 34 });
      coll(-13.6, 6.4, 0.5, 2.8, 0, 2.0, 'r72_mkt_board');

      // ---- 地面水渍 + 灯泡串 + 门口泡沫箱 ----
      var wetM = std(0x5a6a70, 0.2); wetM.transparent = true; wetM.opacity = 0.28; wetM.depthWrite = false;
      [[-4, 3.6, 1.1], [4.6, -2.4, 0.9], [-1.2, 6.6, 0.8], [8.6, 4.0, 1.0]].forEach(function (p) {
        var wm = new THREE.Mesh(new THREE.CircleGeometry(p[2], 16), wetM);
        wm.rotation.x = -Math.PI / 2; wm.position.set(p[0], 0.015, p[1]); g.add(wm);
      });
      var bulbM = new THREE.MeshBasicMaterial({ color: 0xffe9b0 });
      for (var bi3 = 0; bi3 < 9; bi3++) {
        sph(g, 0.09, -14 + bi3 * 3.5, 4.25, -5.3, bulbM);
        sph(g, 0.09, -14 + bi3 * 3.5, 4.15, 1.9, bulbM);
      }
      [[-4.2, 8.5], [4.4, 8.3]].forEach(function (p, i) {
        bx(g, 0.95, 0.5, 0.65, p[0], 0.25, p[1], std(0xeef0ea, 0.85), false);
        bx(g, 0.95, 0.5, 0.65, p[0] + (i ? 0.1 : -0.05), 0.75, p[1], std(0xe6e8e0, 0.85), false);
        coll(p[0], p[1], 1.1, 0.8, 0, 1.0, 'r72_mkt_box');
      });
      // ---- 排水管道：顶主管 + 落水管 + 岛摊支管 + 地面篦子沟 ----
      var pipeM = std(0x80868a, 0.42, 0.35);
      var pipeD = std(0x4a4e50, 0.5, 0.3);
      cyl(g, 0.13, 0.13, 32.6, 0, 4.72, -9.75, pipeM, 10).rotation.z = Math.PI / 2;
      [-16.35, 16.35].forEach(function (px) {
        cyl(g, 0.11, 0.11, 4.62, px, 2.41, -9.75, pipeM, 10);
        cyl(g, 0.11, 0.11, 0.55, px, 4.72, -9.5, pipeM, 8).rotation.x = Math.PI / 2;
      });
      [-7, 7].forEach(function (px) {
        cyl(g, 0.08, 0.08, 11.6, px, 4.6, -4.0, pipeM, 8).rotation.x = Math.PI / 2;
        cyl(g, 0.08, 0.08, 1.0, px, 4.1, 1.8, pipeM, 8);
      });
      [-10, 0, 10].forEach(function (px) {
        cyl(g, 0.07, 0.07, 1.3, px + 2.95, 0.13, -6.15, pipeD, 8).rotation.x = Math.PI / 2;
        cyl(g, 0.07, 0.07, 0.5, px + 2.95, 0.3, -6.85, pipeD, 8);
      });
      var grateM = std(0x3a3d3e, 0.5, 0.3);
      [-4.6, 4.9].forEach(function (gx) {
        bx(g, 0.34, 0.03, 17.6, gx, 0.015, 0.2, std(0x2e3132, 0.85), false);
        for (var gi = 0; gi < 22; gi++) bx(g, 0.27, 0.035, 0.09, gx, 0.02, -8.4 + gi * 0.8, grateM, false);
      });
      // ---- 熟食摊前挂杆：菜刀、斩骨刀、腊肉、香肠 ----
      var bladeM = std(0xc8ccd0, 0.28, 0.6);
      cyl(g, 0.035, 0.035, 6.6, 10, 2.72, -6.05, M.steel, 8).rotation.z = Math.PI / 2;
      for (var hk = 0; hk < 8; hk++) {
        var hx = 6.95 + hk * 0.86;
        cyl(g, 0.012, 0.012, 0.26, hx, 2.58, -6.05, pipeD, 6);
        if (hk % 3 === 0) {
          bx(g, 0.05, 0.24, 0.3, hx, 2.3, -6.05, bladeM, false);
          bx(g, 0.05, 0.16, 0.16, hx, 2.46, -6.05, M.woodD, false);
        } else if (hk % 3 === 1) {
          bx(g, 0.1, 0.42, 0.14, hx, 2.28, -6.05, std(0x8a3a22, 0.7), false);
          bx(g, 0.08, 0.14, 0.11, hx, 2.55, -6.05, std(0xf0dcc0, 0.7), false);
        } else {
          bx(g, 0.07, 0.36, 0.09, hx, 2.31, -6.05, std(0xa8402a, 0.6), false);
        }
      }
      // 海鲜摊前挂杆（备用刀 + 塑料袋串）
      cyl(g, 0.03, 0.03, 6.4, -10, 2.72, -6.05, M.steel, 8).rotation.z = Math.PI / 2;
      [-12.4, -11.1, -8.9, -7.6].forEach(function (px, ii) {
        cyl(g, 0.012, 0.012, 0.24, px, 2.6, -6.05, pipeD, 6);
        if (ii % 2 === 0) { bx(g, 0.05, 0.2, 0.34, px, 2.36, -6.05, bladeM, false); bx(g, 0.05, 0.15, 0.15, px, 2.52, -6.05, M.woodD, false); }
        else { bx(g, 0.2, 0.32, 0.05, px, 2.34, -6.05, std(0xe8eef0, 0.5), false); bx(g, 0.18, 0.3, 0.04, px + 0.02, 2.32, -6.02, std(0xf2f6f8, 0.5), false); }
      });
      // ---- 脏污地面：油渍水渍 + 菜叶纸屑 ----
      var grimeM = std(0x3a3a32, 0.95); grimeM.transparent = true; grimeM.opacity = 0.3; grimeM.depthWrite = false;
      [[-10, -5.8, 1.5], [0, -5.6, 1.3], [10, -5.7, 1.6], [-7, 2.4, 1.2], [7, 2.5, 1.3], [0, 5.6, 1.6], [-3.2, -2.2, 1.0], [3.4, -1.8, 1.1], [10.6, 3.8, 1.1], [-11.2, 5.2, 1.2]].forEach(function (p) {
        var gm = new THREE.Mesh(new THREE.CircleGeometry(p[2], 14), grimeM);
        gm.rotation.x = -Math.PI / 2; gm.position.set(p[0], 0.012, p[1]); g.add(gm);
      });
      [[-2.1, -4.4, 0x4f8a3a], [-10.8, -4.9, 0x8a9a8a], [1.4, 3.1, 0xe8e2d0], [8.8, 6.2, 0xe8e2d0], [-6.2, 4.4, 0xd8c8a0], [-0.8, -0.8, 0x6a9a4a], [11.6, 2.6, 0xe8e2d0]].forEach(function (p, i) {
        var sc = bx(g, 0.26, 0.02, 0.18, p[0], 0.022, p[1], std(p[2], 0.9), false); sc.rotation.y = i * 0.7;
      });
      // ---- 墙边杂物：塑料周转筐、竹篮、拖把桶 ----
      [[-15.9, -3.2, 0x3a7a4a], [-15.8, -4.3, 0x2f6a8a], [15.6, -2.8, 0xc8a03a], [15.7, -3.9, 0x3a7a4a], [-15.9, 3.6, 0x9a8a6a], [15.7, 8.6, 0x2f6a8a]].forEach(function (c2, ci) {
        for (var li2 = 0; li2 < (ci % 3) + 1; li2++) bx(g, 0.62, 0.34, 0.46, c2[0], 0.18 + li2 * 0.35, c2[1], std(c2[2], 0.8), ci < 2);
        if (ci < 4) coll(c2[0], c2[1], 0.85, 0.65, 0, 1.1, 'r72_mkt_crate');
      });
      [[-14.6, 1.6], [-14.5, 0.6], [14.6, 1.9], [14.5, 3.0], [-6.4, 8.9], [7.4, 8.7]].forEach(function (p) {
        cyl(g, 0.3, 0.24, 0.3, p[0], 0.15, p[1], std(0xb89a62, 0.85), 12);
      });
      // ---- 赶集的街坊们（买菜、挑菜、等称重、进门）----
      person(g, -9.6, 0, -5.1, Math.PI, { outfit: 0x4a6a8a });
      person(g, -1.3, 0, -5.0, Math.PI, { outfit: 0x7a8a5a });
      person(g, 1.9, 0, -4.5, Math.PI * 0.92, { s: 0.9, outfit: 0xb06a4a });
      person(g, 9.5, 0, -5.0, Math.PI, { outfit: 0x5a7a8a });
      person(g, 11.5, 0, -4.4, Math.PI, { s: 0.9, outfit: 0x6a5a8a });
      person(g, -6.6, 0, 2.2, Math.PI, { outfit: 0x8a6a4a });
      person(g, -8.3, 0, 2.3, Math.PI, { s: 0.9, outfit: 0x4a7a6a });
      person(g, 6.4, 0, 2.3, Math.PI, { outfit: 0x5c6a72 });
      person(g, 0.7, 0, 4.4, Math.PI * 0.2, { outfit: 0x7a4a5a });
      person(g, -2.7, 0, 6.3, -Math.PI / 2, { s: 0.92, outfit: 0x5a6a8a });
      person(g, 2.5, 0, 7.9, Math.PI, { outfit: 0x8a5a3a });
      person(g, 12.2, 0, 6.5, -Math.PI * 0.5, { s: 0.92, outfit: 0x6a7a8a });
      addLight(g, 0, 4.6, -4.5, 0xffe4b8, 0.6, 20);
      addLight(g, 0, 4.6, 4.0, 0xffe4b8, 0.75, 28);

      spot(def, 'r72_market_fish', -10, -4.9, 2.3, '海鲜摊 · 看看今早的带鱼', function () {
        say([
          { name: '海鲜摊主', text: '刚下船的带鱼，眼睛亮着呢！清蒸、红烧都鲜。小朋友，要不要来一条？' },
          { name: '小方', text: '（冰台上的鱼铺得整整齐齐，虾还在轻轻弹。旁边水桶里吐着泡泡。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_market_veg', 0, -4.9, 2.3, '蔬菜摊 · 问问今天什么新鲜', function () {
        say([
          { name: '蔬菜摊主', text: '今早的青菜和西红柿最水灵，土豆是新挖的。妈妈烧什么菜？我帮你挑。' },
          { name: '小方', text: '（货筐上挂着水珠，一筐筐绿得发亮。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_market_breakfast', 10, -4.9, 2.3, '熟食早点摊 · 买两个菜包（3 方币）', function () {
        var Gm = XF.game;
        if (!Gm.spend(3)) { say([{ name: '早点摊主', text: '菜包两块钱一个，先闻闻蒸汽，下次带够零花钱再来。' }]); return; }
        toast('买了两个热乎乎的菜包，揣在手里暖烘烘的');
        say([
          { name: '早点摊主', text: '刚揭笼的菜包，小心烫！拿纸垫着。' },
          { name: '小方', text: '（蒸笼一层叠一层，白汽混着面香飘了半条街。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_market_fruit', -7, 2.0, 2.0, '水果摊 · 看看当季鲜果', function () {
        say([{ name: '旁白', text: '木箱里码着橘子、芒果和一小堆带壳荔枝，旁边还立着几个插了吸管的椰子。摊主正拿着喷壶给水果补水。' }]);
      });
      spot(def, 'r72_market_dry', 7, 2.0, 2.0, '干货海味摊 · 闻闻紫菜和虾皮', function () {
        say([{ name: '旁白', text: '一排玻璃罐里装着紫菜、虾皮、干贝和小鱼干，空气里是淡淡的海水咸香。' }]);
      });
      spot(def, 'r72_market_scale', 12.2, 5.6, 2.0, '公平秤 · 复一下秤', function () {
        toast('把刚买的菜放上公平秤：指针稳稳的，一斤就是一斤');
        say([{ name: '旁白', text: '公平秤的绿色牌子擦得干干净净，秤盘上还垫了一张防滑的纸。旁边贴着一行小字：“放心买，随时复秤”。' }]);
      });
      spot(def, 'r72_market_board', -12.1, 6.4, 2.0, '看看今日菜价牌', function () {
        say([{ name: '旁白', text: '黑板用粉笔分成三栏：海鲜、蔬菜、熟食。最下面一行新添了：“今日推荐：鱼丸汤料包，隔壁食品厂直供”。' }]);
      });
      spot(def, 'exit', 0, 10.0, 2.0, '走出老街菜市场 · 回到市场门口', 'exit');
    }
  });

  /* ============================================================
   * 4) 方岛大饭店 · 中餐大厅（净高 5.8m）
   * ============================================================ */
  I.defs.push({
    id: 'r72_hotel_big', name: '方岛大饭店 · 中餐大厅',
    w: 34, d: 22, h: 5.8, origin: { x: 10600, z: 8600 },
    entry: { x: 0, z: 9.4, y: 0.1, ry: Math.PI },
    exitPos: { x: 363, z: 689.6, y: 0.62, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 34, D = 22, H = 5.8;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      shell(g, W, D, H, {
        floorMap: 'r72_hotel', floorBase: '#b98a5a', floorLine: '#8f6238', floorRep: 12, floorStain: 0,
        wall: 0xf0dfbe, ceil: 0xf0e0c2, skirt: 0x5a3a22, wain: 0x7a4a28, wainCap: 0xc9a24a,
        doorW: 4.2, doorH: 3.2, lamp: 0xffdca0, lampZ: 3.4
      });
      sign(g, '方岛大饭店 · 中餐大厅', 0, 4.95, 10.82, Math.PI, 8.6, 0.62, { bg: '#4a1f16', fg: '#ffe6b0', size: 58, tw: 1024, th: 128 });
      // 木梁 + 木立柱 + 暖色窗与壁灯，把白厅压成木构大堂
      for (var bm = 0; bm < 5; bm++) bx(g, W - 1, 0.28, 0.36, 0, H - 0.34, -8.8 + bm * 4.4, M.woodD, false);
      for (var pl = 0; pl < 7; pl++) {
        bx(g, 0.38, H, 0.38, -8.4 + pl * 2.8, H / 2, -10.62, M.woodD, false);
        if (Math.abs(-8.4 + pl * 2.8) > 3.6) bx(g, 0.38, H, 0.38, -8.4 + pl * 2.8, H / 2, 10.62, M.woodD, false);
      }
      var winGlow = new THREE.MeshBasicMaterial({ color: 0xffd898 });
      for (var wi2 = 0; wi2 < 3; wi2++) {
        var wzz = -8.6 + wi2 * 4.9;
        // 东墙三扇木框暖窗
        bx(g, 0.14, 2.5, 3.2, 16.82, 3.0, wzz, M.woodD, false);
        bx(g, 0.1, 1.95, 2.6, 16.76, 3.05, wzz, winGlow, false);
        bx(g, 0.16, 1.95, 0.12, 16.7, 3.05, wzz, M.woodD, false);
        bx(g, 0.16, 0.12, 2.6, 16.7, 3.05, wzz, M.woodD, false);
        // 西墙两扇（北段留给水族箱）
        if (wi2 > 0) {
          bx(g, 0.14, 2.5, 3.2, -16.82, 3.0, wzz, M.woodD, false);
          bx(g, 0.1, 1.95, 2.6, -16.76, 3.05, wzz, winGlow, false);
          bx(g, 0.16, 1.95, 0.12, -16.7, 3.05, wzz, M.woodD, false);
          bx(g, 0.16, 0.12, 2.6, -16.7, 3.05, wzz, M.woodD, false);
        }
      }
      // 红灯笼一对 + 后墙两幅木框挂画
      [-12.5, 12.5].forEach(function (lx) {
        cyl(g, 0.02, 0.02, 0.55, lx, 4.35, 6.2, M.woodD, 6);
        sph(g, 0.3, lx, 3.95, 6.2, std(0xd8342a, 0.6, 0, 0x6a140c));
      });
      [[-6.6, 0x4f7a6a], [6.6, 0x8a5a3a]].forEach(function (pt) {
        bx(g, 2.4, 1.5, 0.08, pt[0], 2.55, -10.8, M.woodD, false);
        bx(g, 2.05, 1.15, 0.05, pt[0], 2.72, -10.75, std(pt[1], 0.85), false);
        bx(g, 1.5, 0.5, 0.05, pt[0], 2.85, -10.72, std(0xf2e6cc, 0.9), false);
      });

      // 红地毯 + 金边
      bx(g, 2.8, 0.03, 7.6, 0, 0.035, 5.4, std(0x9a2a22, 0.85), false);
      bx(g, 0.12, 0.035, 7.6, -1.46, 0.035, 5.4, M.brass, false);
      bx(g, 0.12, 0.035, 7.6, 1.46, 0.035, 5.4, M.brass, false);

      // ---- 迎宾台（西侧）----
      bx(g, 3.4, 1.02, 0.95, -9.5, 0.51, 5.0, M.woodD, true);
      bx(g, 3.56, 0.06, 1.08, -9.5, 1.04, 5.0, M.white, false);
      bx(g, 3.2, 0.5, 0.05, -9.5, 0.55, 5.51, std(0x9a2a22, 0.7), false);
      bx(g, 3.6, 0.82, 0.08, -9.5, 2.45, 4.2, M.woodD, false);
      sign(g, '迎宾台 · 订位 / 婚宴 / 客房', -9.5, 2.45, 4.25, 0, 3.4, 0.42, { bg: '#8a5a2a', fg: '#fff2d4', tw: 640, size: 44 });
      bx(g, 0.5, 0.4, 0.34, -9.0, 1.24, 4.9, std(0x2a2e33, 0.5), false);
      person(g, -7.1, 0, 5.35, -Math.PI * 0.3, { body: 0x58b6e6, outfit: 0xb83a2e, cap: false });
      coll(-9.5, 5.0, 3.6, 1.1, 0, 1.1, 'r72_hotel_host');

      // ---- 今日招牌菜单水牌 ----
      bx(g, 1.5, 1.9, 0.1, 6.2, 0.95, 5.8, M.woodD, true);
      bx(g, 1.62, 0.1, 0.22, 6.2, 0.05, 5.8, M.woodD, false);
      sign(g, '今日招牌 · 鱼丸汤', 6.2, 1.36, 5.86, 0, 1.3, 0.34, { bg: '#f8eed8', fg: '#7a2a12', tw: 512, size: 38 });
      sign(g, '清蒸带鱼 · 海鲜焖面', 6.2, 0.9, 5.86, 0, 1.3, 0.34, { bg: '#f8eed8', fg: '#7a2a12', tw: 512, size: 34 });
      sign(g, '婚宴 · 寿宴 · 包间预订', 6.2, 0.48, 5.86, 0, 1.3, 0.28, { bg: '#9a2a22', fg: '#ffe9b8', tw: 512, size: 30 });
      coll(6.2, 5.8, 1.7, 0.45, 0, 2.0, 'r72_hotel_menu');

      // ---- 圆桌 ×4 ----
      [[-9.5, -3.6], [9.5, -3.6], [-9.5, -8.0], [9.5, -8.0]].forEach(function (tp) {
        var tx = tp[0], tz = tp[1];
        cyl(g, 1.35, 1.35, 0.07, tx, 0.78, tz, M.white, 20);
        cyl(g, 0.3, 0.4, 0.72, tx, 0.38, tz, M.woodD, 12);
        cyl(g, 0.68, 0.68, 0.05, tx, 0.84, tz, M.wood, 16);
        cyl(g, 0.3, 0.24, 0.1, tx, 0.92, tz, std(0xe8dcc8, 0.7), 14);
        [[-0.75, 0.45], [0.7, 0.5], [0.15, -0.78]].forEach(function (dp) {
          cyl(g, 0.24, 0.18, 0.07, tx + dp[0], 0.86, tz + dp[1], std(0xf2f0ea, 0.7), 12);
        });
        // 四把椅子（无椅腿的方块椅面 + 靠背）
        [[-1.85, 0, -1, 0], [1.85, 0, 1, 0], [0, -1.85, 0, -1], [0, 1.85, 0, 1]].forEach(function (c) {
          var cxp = tx + c[0], czp = tz + c[1];
          bx(g, 0.52, 0.1, 0.52, cxp, 0.48, czp, M.woodD, true);
          if (c[2]) bx(g, 0.1, 0.62, 0.52, cxp + c[2] * 0.24, 0.82, czp, M.woodD, false);
          else bx(g, 0.52, 0.62, 0.1, cxp, 0.82, czp + c[3] * 0.24, M.woodD, false);
        });
        coll(tx, tz, 4.0, 4.0, 0, 0.95, 'r72_hotel_table');
      });

      // ---- 出菜口（北墙正中）----
      bx(g, 3.2, 2.7, 0.12, 0, 1.35, -10.9, std(0x1e262b, 0.8), false);
      bx(g, 3.7, 0.18, 0.22, 0, 2.78, -10.86, M.woodD, false);
      bx(g, 3.8, 1.0, 1.0, 0, 0.5, -10.25, M.woodD, true);
      bx(g, 3.9, 0.06, 1.08, 0, 1.03, -10.25, M.white, false);
      for (var pi2 = 0; pi2 < 4; pi2++) cyl(g, 0.26, 0.2, 0.08, -1.25 + pi2 * 0.84, 1.1, -10.25, std(0xf2f0ea, 0.7), 14);
      spr(g, 0.2, -0.5, 1.34, -10.24, steamMat); spr(g, 0.16, 0.55, 1.46, -10.24, steamMat); spr(g, 0.14, -0.1, 1.52, -10.26, steamMat);
      sign(g, '出菜口 · 方岛味道', 0, 3.35, -10.82, 0, 4.2, 0.45, { bg: '#7a2a16', fg: '#ffe9bc', tw: 640, size: 46 });
      coll(0, -10.25, 4.0, 1.2, 0, 1.1, 'r72_hotel_pass');

      // ---- 二楼海景包间楼梯（东北角）----
      for (var st = 0; st < 7; st++) {
        bx(g, 0.78, 0.22 * (st + 1), 3.0, 11.6 + st * 0.74, 0.11 * (st + 1), -9.0, M.wood, true);
      }
      bx(g, 0.1, 0.95, 3.0, 11.15, 0.5, -7.55, M.brass, false);
      bx(g, 5.4, 0.1, 0.1, 13.9, 1.72, -7.55, M.brass, false);
      bx(g, 4.6, 0.62, 0.08, 13.4, 3.75, -10.86, std(0x8a5a2a, 0.7), false);
      sign(g, '二楼海景包间 ↑', 13.4, 3.75, -10.8, 0, 4.2, 0.5, { bg: '#8a5a2a', fg: '#fff2d4', tw: 640, size: 46 });
      coll(13.85, -9.0, 5.6, 3.2, 0, 2.2, 'r72_hotel_stairs');

      // ---- 鲜活海鲜水族箱（西墙）----
      bx(g, 1.2, 0.6, 3.6, -15.0, 0.3, 1.0, M.woodD, false);
      var waterM = std(0x3fa8c8, 0.2); waterM.transparent = true; waterM.opacity = 0.55; waterM.depthWrite = false;
      bx(g, 0.82, 1.4, 2.9, -15.0, 1.4, 1.0, waterM, false);
      bx(g, 1.0, 1.8, 3.2, -15.0, 1.5, 1.0, gl, false);
      for (var ff = 0; ff < 5; ff++) {
        var fishM = std(ff % 2 ? 0xe87a3a : 0xd8b04a, 0.6);
        var fm2 = bx(g, 0.26, 0.12, 0.08, -15.0, 1.2 + (ff % 3) * 0.36, 0.2 + ff * 0.42, fishM, false);
        fm2.rotation.y = (ff % 2 ? 1 : -0.5);
      }
      bx(g, 0.9, 0.16, 0.9, -15.0, 0.72, 1.0, std(0x6a7a82, 0.8), false);
      sign(g, '鲜活海鲜 · 现点现做', -14.4, 2.75, 1.0, Math.PI / 2, 3.0, 0.42, { bg: '#1f6f8a', fg: '#eef8ff', tw: 512, size: 42 });
      coll(-15.0, 1.0, 1.3, 3.8, 0, 2.6, 'r72_hotel_tank');

      // ---- 水晶吊灯（中部上方，不占碰撞）----
      cyl(g, 0.05, 0.05, 1.5, 0, 4.95, 1.8, M.brass, 8);
      cyl(g, 0.85, 0.85, 0.14, 0, 4.1, 1.8, M.brass, 18);
      cyl(g, 0.62, 0.62, 0.12, 0, 3.86, 1.8, M.brass, 16);
      cyl(g, 0.4, 0.4, 0.12, 0, 3.64, 1.8, M.brass, 14);
      sph(g, 0.3, 0, 4.0, 1.8, new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
      var crysM = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
      for (var ci2 = 0; ci2 < 8; ci2++) {
        var ang = ci2 / 8 * Math.PI * 2;
        bx(g, 0.1, 0.22, 0.1, Math.cos(ang) * 0.82, 3.86, 1.8 + Math.sin(ang) * 0.82, crysM, false);
        bx(g, 0.08, 0.16, 0.08, Math.cos(ang) * 0.56, 3.64, 1.8 + Math.sin(ang) * 0.56, crysM, false);
      }
      // ---- 大厅工作人员与食客：后厨师傅 / 服务员 / 客人 ----
      person(g, 0.9, 0, -9.5, 0, { outfit: 0xf2f0ea, style: 'labcoat', raise: false });
      person(g, -5.4, 0, 2.6, Math.PI * 0.72, { body: 0x58b6e6, outfit: 0xf2efe6, apron: 0x2a2e33 });
      person(g, 4.9, 0, -0.6, -Math.PI * 0.35, { body: 0x58b6e6, outfit: 0xf2efe6, apron: 0x9a2a22 });
      person(g, -11.35, -0.12, -3.6, -Math.PI / 2, { s: 0.82, outfit: 0x4a6a8a });
      person(g, -9.5, -0.12, -1.78, Math.PI, { s: 0.82, outfit: 0x7a5a3a });
      person(g, 11.35, -0.12, -3.6, Math.PI / 2, { s: 0.82, outfit: 0x8a4a5a });
      person(g, 9.5, -0.12, -5.42, 0, { s: 0.82, outfit: 0x5a7a5a });
      person(g, 2.6, 0, 3.0, Math.PI * 0.9, { s: 0.9, outfit: 0x6a5a8a });
      person(g, -12.2, 0, -1.2, Math.PI / 2, { s: 0.92, outfit: 0x4a7a6a });
      // R74：补两张四方桌（大厅 34×22 只摆 4 桌撑不起"方岛最气派的饭店"）+ 两名端托盘的服务员
      [[4.7, -7.6], [-4.7, -7.6]].forEach(function (sq) {
        var qx = sq[0], qz = sq[1];
        bx(g, 1.5, 0.08, 1.5, qx, 0.74, qz, M.wood, true);
        cyl(g, 0.12, 0.16, 0.72, qx, 0.38, qz, M.woodD, 10);
        [[-1.35, 0, -1, 0], [1.35, 0, 1, 0], [0, -1.35, 0, -1], [0, 1.35, 0, 1]].forEach(function (c) {
          var cxp = qx + c[0], czp = qz + c[1];
          bx(g, 0.5, 0.1, 0.5, cxp, 0.46, czp, M.woodD, true);
          if (c[2]) bx(g, 0.1, 0.6, 0.5, cxp + c[2] * 0.23, 0.8, czp, M.woodD, false);
          else bx(g, 0.5, 0.6, 0.1, cxp, 0.8, czp + c[3] * 0.23, M.woodD, false);
        });
        bx(g, 0.3, 0.12, 0.3, qx, 0.83, qz, std(0xf2f0ea, 0.7), false);
        coll(qx, qz, 3.2, 3.2, 0, 0.95, 'r72_hotel_table');
      });
      person(g, 2.3, 0, -4.2, Math.PI * 0.6, { s: 0.9, outfit: 0xf2efe6, apron: 0x9a2a22 });
      bx(g, 0.5, 0.06, 0.5, 2.3, 1.02, -4.9, M.white, false);   // 服务员手里的托盘
      person(g, -2.4, 0, -1.0, -Math.PI * 0.5, { s: 0.9, outfit: 0xf2efe6, apron: 0x2a2e33 });
      bx(g, 0.5, 0.06, 0.5, -2.4, 1.02, -0.3, M.white, false);
      person(g, 4.7, -0.12, -6.2, 0, { s: 0.82, outfit: 0x8a6a4a });   // 四方桌食客
      person(g, -4.7, -0.12, -9.0, Math.PI, { s: 0.82, outfit: 0x3a5a7a });
      addLight(g, 0, 3.8, 1.8, 0xffdca8, 1.0, 28);
      addLight(g, -9, 3.4, 5.0, 0xffe6c0, 0.55, 18);

      plant(g, 14.8, 0, 8.2, 1.2); plant(g, -14.8, 0, 8.2, 1.2);
      spot(def, 'r72_hotel_host', -9.5, 6.1, 2.2, '迎宾台 · 问问订位和婚宴', function () {
        say([
          { name: '领位员', text: '欢迎光临方岛大饭店！散客中餐在左手大厅，二楼是海景包间，婚宴和寿宴要提前订。' },
          { name: '小方', text: '（迎宾台擦得能照出吊灯的影子，旁边的红地毯一直铺到旋转门。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_hotel_menu', 6.2, 6.9, 2.0, '看看今日招牌菜单', function () {
        say([
          { name: '旁白', text: '水牌上写着今日招牌：鱼丸汤、清蒸带鱼、海鲜焖面、白灼虾，还有一行红字——“婚宴包间火热预订中”。' },
          { name: '小方', text: '（鱼丸汤……这家做的和食品厂门市部的会不会是同一个味道？）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_hotel_eat', -9.5, -1.1, 2.2, '点一份招牌鱼丸汤（18 方币）', function () {
        var Gm = XF.game;
        if (!Gm.spend(18)) { say([{ name: '服务员', text: '招牌鱼丸汤一份 18 方币，零花钱不够的话，隔壁食品厂门市部有袋装的。' }]); return; }
        toast('点了一份招牌鱼丸汤——汤色清亮，鱼丸弹牙');
        say([
          { name: '服务员', text: '您的招牌鱼丸汤，小心烫。汤底是用鱼骨和萝卜吊的，趁热喝。' },
          { name: '小方', text: '（白瓷碗里浮着六颗圆滚滚的鱼丸，撒了一撮葱花，热气糊了满脸。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_hotel_pass', 0, -8.8, 2.2, '看看出菜口 · 闻闻今天的例汤', function () {
        say([
          { name: '旁白', text: '出菜口的小窗上挂着暖黄灯，几只白瓷碗排成一列，里面的汤正冒着热气；师傅按了一下铃：“三号桌，上汤——”' },
          { name: '小方', text: '（原来饭店后厨出菜是这个节奏，铃声一响，服务员就端着托盘快步走出来。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72_hotel_room', 13.4, -6.2, 2.2, '上二楼海景包间', function () {
        say([
          { name: '旁白', text: '木楼梯贴着东墙盘旋而上，铜色扶手擦得发亮。楼梯口的小牌子写着：“二楼海景包间 · 可看海 · 请提前预订”。' },
          { name: '小方', text: '（上去看看！二楼包间看得到海……）', role: 'thought' }
        ]);
        I.enter('r72_hotel_2f');
      });
      spot(def, 'r72_hotel_tank', -13.2, 1.0, 2.2, '看看鲜活海鲜水族箱', function () {
        say([
          { name: '旁白', text: '水族箱里氧气泵咕噜咕噜冒着细泡，几条橙红色的鱼慢悠悠地摆着尾巴，箱底铺着贝壳和礁石。' },
          { name: '小方', text: '（箱子旁边的木牌上写着：现点现做，按斤计价。）', role: 'thought' }
        ]);
      });
      spot(def, 'exit', 0, 10.0, 2.0, '走出方岛大饭店 · 回到门口雨棚', 'exit');
    }
  });

  /* ============================================================
   * 4b) 方岛大饭店 · 二楼海景包间（R74 新增：楼梯不再是死路）
   *   走廊 + 两间包间（A 海景散席 / B 婚宴布置）+ 茶水台 + 南墙整面海景玻璃
   * ============================================================ */
  I.defs.push({
    id: 'r72_hotel_2f', name: '方岛大饭店 · 二楼海景包间',
    w: 20, d: 14, h: 4.2, origin: { x: 11000, z: 8600 },
    entry: { x: 0, z: -5.6, y: 0.1, ry: 0 },
    exitPos: { x: 363, z: 689.6, y: 0.62, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 20, D = 14, H = 4.2;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      shell(g, W, D, H, {
        floorMap: 'r72_hotel', floorBase: '#b98a5a', floorLine: '#8f6238', floorRep: 10, floorStain: 0,
        wall: 0xf0dfbe, ceil: 0xf0e0c2, skirt: 0x5a3a22, wain: 0x7a4a28, wainCap: 0xc9a24a,
        doorW: 1.6, doorH: 2.4, lamp: 0xffdca0, lampZ: 3.2
      });
      sign(g, '二楼 · 海景包间', 0, 3.6, 6.82, 0, 6.0, 0.5, { bg: '#4a1f16', fg: '#ffe6b0', size: 46 });
      // ---- 南墙整面海景玻璃（走廊尽头和两间包间都能看海）----
      bx(g, 17.6, 0.14, 0.2, 0, 2.5, 6.85, M.woodD, false);           // 窗楣
      bx(g, 0.24, 3.0, 0.24, 0, 1.5, 6.85, M.woodD, false);           // 中梃
      var seaM = new THREE.MeshBasicMaterial({ color: 0x7ec8e8 });
      var seaHi = new THREE.MeshBasicMaterial({ color: 0xdff2f8 });
      bx(g, 18.6, 2.0, 0.1, 0, 2.0, 7.4, seaM, false);
      bx(g, 18.6, 0.7, 0.1, 0, 3.35, 7.4, seaHi, false);
      for (var sl = 0; sl < 3; sl++) {
        var sail = bx(g, 0.1, 0.9, 0.9, -6 + sl * 5.5, 2.6, 7.5, new THREE.MeshBasicMaterial({ color: 0xf8fbfc }), false);
        sail.rotation.x = 0.5; sail.rotation.y = (sl % 2 ? 0.5 : -0.4);
      }
      // ---- 两间包间的隔墙（南半区 z 0.5..7，中间走廊）----
      bx(g, 0.2, H, 6.5, -1, H / 2, 3.75, M.woodD, true);
      bx(g, 0.2, H, 6.5, 1, H / 2, 3.75, M.woodD, true);
      bx(g, 8.0, H, 0.2, -5, H / 2, 0.5, M.woodD, true);              // 包间 A 南隔墙（带门洞）
      bx(g, 8.0, H, 0.2, 5, H / 2, 0.5, M.woodD, true);               // 包间 B 南隔墙
      [[-5, 8.0], [5, 8.0]].forEach(function (pw) {                    // 门洞上方过梁
        bx(g, 1.4, 0.9, 0.24, pw[0] + (pw[0] < 0 ? 2.6 : -2.6), H - 0.45, 0.5, M.woodD, false);
      });
      bx(g, 3.3, 2.6, 0.12, -2.7, 1.3, 0.52, M.wood, false);          // A 门（半开）
      bx(g, 3.3, 2.6, 0.12, 2.7, 1.3, 0.52, M.wood, false);
      coll(-1, 3.75, 0.3, 6.5, 0, H, 'r72h2_wall'); coll(1, 3.75, 0.3, 6.5, 0, H, 'r72h2_wall');
      coll(-5.6, 0.5, 4.7, 0.3, 0, H, 'r72h2_wall'); coll(-0.2, 0.5, 1.2, 0.3, 0, H, 'r72h2_wall');
      coll(0.2, 0.5, 1.2, 0.3, 0, H, 'r72h2_wall'); coll(5.6, 0.5, 4.7, 0.3, 0, H, 'r72h2_wall');
      // ---- 包间 A：海景散席（圆桌 8 位 + 玻璃转盘 + 卡座）----
      cyl(g, 1.15, 1.15, 0.08, -4.8, 0.76, 3.6, M.white, 20);
      cyl(g, 0.28, 0.36, 0.72, -4.8, 0.38, 3.6, M.woodD, 12);
      cyl(g, 0.78, 0.78, 0.04, -4.8, 0.86, 3.6, gl, 18);              // 玻璃转盘
      cyl(g, 0.26, 0.2, 0.1, -4.8, 0.94, 3.6, std(0xe8dcc8, 0.7), 14);
      for (var ca = 0; ca < 8; ca++) {
        var caa = ca / 8 * Math.PI * 2;
        bx(g, 0.5, 0.1, 0.5, -4.8 + Math.sin(caa) * 1.8, 0.46, 3.6 + Math.cos(caa) * 1.8, M.woodD, true);
        bx(g, 0.1, 0.6, 0.5, -4.8 + Math.sin(caa) * 2.08, 0.8, 3.6 + Math.cos(caa) * 2.08, M.woodD, false);
      }
      coll(-4.8, 3.6, 4.6, 4.6, 0, 0.95, 'r72h2_table');
      person(g, -6.3, 0, 4.9, Math.PI * 0.75, { s: 0.85, outfit: 0x4a6a8a });
      person(g, -3.4, 0, 2.2, -Math.PI * 0.3, { s: 0.85, outfit: 0x7a5a3a });
      // ---- 包间 B：婚宴布置（红桌布 + 双喜 + 礼台）----
      cyl(g, 1.15, 1.15, 0.08, 4.8, 0.76, 3.6, M.red, 20);
      cyl(g, 0.28, 0.36, 0.72, 4.8, 0.38, 3.6, M.woodD, 12);
      cyl(g, 0.78, 0.78, 0.04, 4.8, 0.86, 3.6, gl, 18);
      for (var cb = 0; cb < 8; cb++) {
        var cbb = cb / 8 * Math.PI * 2;
        bx(g, 0.5, 0.1, 0.5, 4.8 + Math.sin(cbb) * 1.8, 0.46, 3.6 + Math.cos(cbb) * 1.8, M.woodD, true);
        bx(g, 0.1, 0.6, 0.5, 4.8 + Math.sin(cbb) * 2.08, 0.8, 3.6 + Math.cos(cbb) * 2.08, M.woodD, false);
      }
      coll(4.8, 3.6, 4.6, 4.6, 0, 0.95, 'r72h2_table');
      bx(g, 2.6, 0.9, 0.7, 7.0, 0.45, 6.4, M.red, true);              // 礼台
      bx(g, 2.8, 0.08, 0.9, 7.0, 0.94, 6.4, M.brass, false);
      sign(g, '囍', 7.0, 2.0, 6.6, 0, 0.7, 0.7, { bg: '#c8342b', fg: '#ffe9b8', size: 96, tw: 128, th: 128 });
      // ---- 茶水台（走廊西端）+ 服务员 ----
      bx(g, 3.2, 0.95, 0.8, -8.2, 0.48, -2.5, M.woodD, true);
      bx(g, 3.3, 0.06, 0.9, -8.2, 0.98, -2.5, M.white, false);
      bx(g, 3.4, 1.1, 0.1, -8.2, 2.3, -3.0, M.woodD, false);
      cyl(g, 0.16, 0.2, 0.3, -8.9, 1.03, -2.5, M.steel, 12);          // 茶桶
      cyl(g, 0.09, 0.09, 0.22, -8.5, 1.03, -2.4, M.white, 10);        // 茶杯叠
      sign(g, '茶水自助', -8.2, 2.5, -2.9, 0, 1.8, 0.35, { bg: '#8a5a2a', fg: '#fff2d4', size: 36 });
      coll(-8.2, -2.5, 3.3, 0.9, 0, 1.1, 'r72h2_tea');
      person(g, -6.0, 0, -3.4, -Math.PI * 0.4, { s: 0.9, outfit: 0xf2efe6, apron: 0x2a2e33 });
      // ---- 走廊地毯 + 绿植 + 灯 ----
      bx(g, 2.4, 0.03, 12.5, 0, 0.035, 0.2, std(0x9a2a22, 0.85), false);
      plant(g, -1.6, 0, -5.8, 1.0); plant(g, 1.6, 0, -5.8, 1.0);
      addLight(g, 0, 3.6, -2.5, 0xffdca8, 0.8, 20);
      addLight(g, -4.8, 3.3, 3.6, 0xffe6c0, 0.5, 14);
      addLight(g, 4.8, 3.3, 3.6, 0xffe6c0, 0.5, 14);
      // ---- 交互点 ----
      spot(def, 'r72h2_sea', 0, 5.9, 2.0, '走廊尽头 · 看海', function () {
        say([
          { name: '旁白', text: '整面南墙都是玻璃，海面一直铺到天边，几片白帆慢悠悠地挪。退潮的时候还能看到滩涂上一排赶海的人。' },
          { name: '小方', text: '（难怪包间要提前订……这窗景比菜还值钱。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72h2_roomA', -4.8, 1.4, 1.9, '包间 A · 看看海景散席', function () {
        say([
          { name: '服务员', text: '这间是海景散席，八位圆桌，玻璃转盘，中午的光线最好——一家人聚餐坐这儿正合适。' },
          { name: '小方', text: '（转盘！外婆转盘的时候我永远夹不到那尾鱼。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72h2_roomB', 4.8, 1.4, 1.9, '包间 B · 看看婚宴包间', function () {
        say([
          { name: '服务员', text: '这间做婚宴用，红桌布双喜字，礼台在窗边。周六的席早订满了，要订得排到下个月。' },
          { name: '小方', text: '（礼台上堆着红纸盒，连椅子背上都系了红绸。）', role: 'thought' }
        ]);
      });
      spot(def, 'r72h2_tea', -8.2, -1.4, 1.6, '茶水台 · 倒杯热茶', function () {
        toast('倒了一杯热大麦茶——服务员说饭前喝这个养胃');
        say([
          { name: '旁白', text: '不锈钢茶桶冒着热气，纸杯叠成一座小塔。墙上贴着一行小字：“茶水自助，请勿浪费”。' }
        ]);
      });
      spot(def, 'r72h2_down', 0, -6.2, 1.8, '下楼梯 · 回中餐大厅', function () { I.enter('r72_hotel_big'); });
    }
  });

  /* ============================================================
   * 5) 听雨巷 · 老宅后的青石板巷与爷爷的象棋局（第37章，SSS）
   * ============================================================ */
  function boardTex() {
    if (_texCache.r72_board) return _texCache.r72_board;
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var x = c.getContext('2d');
    x.fillStyle = '#d8b878'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#f2e2b8'; x.lineWidth = 4; x.strokeRect(10, 10, 236, 236);
    x.strokeStyle = '#5a3a1c'; x.lineWidth = 2;
    for (var i = 0; i < 9; i++) { var p = 26 + i * 25.5; x.beginPath(); x.moveTo(p, 26); x.lineTo(p, 230); x.stroke(); }
    for (var j = 0; j < 10; j++) { var q = 26 + j * 22.67; x.beginPath(); x.moveTo(26, q); x.lineTo(230, q); x.stroke(); }
    // 棋子：红黑两方，残局摆在楚河汉界两侧
    var pieces = [[3, 4, 1], [4, 6, 1], [5, 3, 1], [6, 5, 1], [2, 7, 1], [5, 7, 0], [6, 3, 0], [4, 2, 0], [7, 5, 0], [3, 1, 0], [2, 4, 0], [6, 6, 1]];
    for (var k = 0; k < pieces.length; k++) {
      var cx = 26 + pieces[k][0] * 25.5, cy = 26 + pieces[k][1] * 22.67;
      x.fillStyle = pieces[k][2] ? '#b42a20' : '#20242a';
      x.beginPath(); x.arc(cx, cy, 9, 0, 6.283); x.fill();
      x.fillStyle = '#f2e2b8';
      x.beginPath(); x.arc(cx, cy, 4.2, 0, 6.283); x.fill();
    }
    var t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    _texCache.r72_board = t;
    return t;
  }
  I.defs.push({
    id: 'r72_tingyu', name: '听雨巷 · 爷爷的象棋局',
    w: 24, d: 13, h: 8, origin: { x: 10800, z: 8600 },
    entry: { x: 0, z: 4.6, y: 0.1, ry: Math.PI },
    exitPos: { x: -705, z: 1007.4, y: 0.5, ry: 0 },
    spots: [],
    build: function (g, def) {
      var plaster = std(0xe9e3d6, 0.95), plaster2 = std(0xdcd6c8, 0.95), plasterG = std(0xcfc9bb, 0.95);
      var tileM = std(0x3f4a54, 0.72), woodM = std(0x7a4a2c, 0.78), woodD = std(0x4e3220, 0.8);
      var greenDoor = std(0x3f6a4e, 0.7), stoneM = std(0x9aa2a4, 0.82), glowM = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
      var lanternM = std(0xd8342a, 0.55, 0, 0x6a140c), redPaper = std(0xb82a22, 0.85);
      // 天空 + 雨后湿青石板
      bx(g, 46, 0.1, 40, 0, 9.6, 0, new THREE.MeshBasicMaterial({ color: 0xcfdde6 }), false);
      var slabTex = gridTex('r72_tingyu', '#8d989e', '#687279', 16, 3);
      var slabM = new THREE.MeshStandardMaterial({ map: slabTex, color: 0xffffff, roughness: 0.34, metalness: 0.0 });
      bx(g, 30, 0.12, 22, 0, -0.06, 0, slabM, false);
      coll(0, 0, 30, 22, -1.0, 0.02, 'r72_floor');
      // 积水洼
      var puddleM = new THREE.MeshStandardMaterial({ color: 0x5d6d7a, roughness: 0.06, metalness: 0.0 });
      [[5.6, 2.2, 0.9], [-6.8, 3.4, 0.7], [1.8, -3.6, 0.75], [-8.4, -2.4, 0.6]].forEach(function (p) {
        cyl(g, p[2], p[2], 0.012, p[0], 0.014, p[1], puddleM, 18);
      });

      // ---- 北侧：三间老屋连墙（z = -6.3）----
      bx(g, 8.2, 4.8, 0.7, -8.1, 2.4, -6.3, plaster, false);
      bx(g, 7.8, 5.6, 0.7, -0.4, 2.8, -6.3, plaster2, false);
      bx(g, 8.6, 4.6, 0.7, 7.7, 2.3, -6.3, plasterG, false);
      // 瓦檐
      bx(g, 8.8, 0.16, 1.9, -8.1, 4.86, -5.75, tileM, false);
      bx(g, 8.4, 0.16, 2.1, -0.4, 5.66, -5.65, tileM, false);
      bx(g, 9.2, 0.16, 1.9, 7.7, 4.66, -5.75, tileM, false);
      bx(g, 9.0, 0.22, 0.3, -8.1, 4.98, -4.86, tileM, false);
      bx(g, 8.6, 0.22, 0.3, -0.4, 5.78, -4.66, tileM, false);
      bx(g, 9.4, 0.22, 0.3, 7.7, 4.78, -4.86, tileM, false);
      // 屋1：绿漆木门 + 春联 + 花格窗（爷爷家）
      bx(g, 1.5, 2.3, 0.1, -6.4, 1.15, -5.93, greenDoor, true);
      bx(g, 1.7, 0.14, 0.18, -6.4, 2.36, -5.92, woodD, false);
      bx(g, 0.05, 2.3, 0.12, -6.4, 1.15, -5.9, woodD, false);
      bx(g, 0.28, 1.5, 0.03, -7.4, 1.55, -5.94, redPaper, false);
      bx(g, 0.28, 1.5, 0.03, -5.4, 1.55, -5.94, redPaper, false);
      bx(g, 1.3, 0.26, 0.03, -6.4, 2.72, -5.94, redPaper, false);
      bx(g, 1.2, 1.15, 0.08, -9.6, 1.75, -5.93, woodD, false);
      bx(g, 1.0, 0.95, 0.04, -9.6, 1.75, -5.88, glowM, false);
      bx(g, 0.05, 0.95, 0.06, -9.6, 1.75, -5.86, woodD, false);
      bx(g, 1.0, 0.05, 0.06, -9.6, 1.75, -5.86, woodD, false);
      // 屋2：下层木门 + 巷口小卖部窗口，上层三扇暖窗
      bx(g, 1.25, 2.25, 0.1, -2.6, 1.12, -5.93, woodM, true);
      bx(g, 1.45, 0.14, 0.18, -2.6, 2.3, -5.92, woodD, false);
      bx(g, 2.1, 1.15, 0.1, 1.1, 1.55, -5.93, woodD, false);
      bx(g, 1.9, 0.95, 0.04, 1.1, 1.55, -5.87, glowM, false);
      bx(g, 2.3, 0.1, 0.4, 1.1, 0.93, -5.78, woodM, false);
      sign(g, '巷口小卖部', 1.1, 2.3, -5.86, 0, 1.7, 0.3, { bg: '#7a3c18', fg: '#ffe9bc', tw: 512, th: 96, size: 44 });
      for (var wu = 0; wu < 3; wu++) {
        var wx = -2.4 + wu * 2.05;
        bx(g, 0.95, 1.1, 0.08, wx, 4.15, -5.93, woodD, false);
        bx(g, 0.78, 0.92, 0.04, wx, 4.15, -5.88, glowM, false);
        bx(g, 0.05, 0.92, 0.06, wx, 4.15, -5.86, woodD, false);
      }
      // 屋3：两扇花格窗 + 空调外机 + 长条木凳
      for (var wi = 0; wi < 2; wi++) {
        var wx2 = 5.6 + wi * 4.0;
        bx(g, 1.2, 1.1, 0.08, wx2, 1.8, -5.93, woodD, false);
        bx(g, 1.0, 0.92, 0.04, wx2, 1.8, -5.88, glowM, false);
        bx(g, 0.05, 0.92, 0.06, wx2, 1.8, -5.86, woodD, false);
      }
      bx(g, 0.9, 0.6, 0.35, 10.3, 3.3, -5.78, std(0xd8dde0, 0.7), false);
      bx(g, 1.7, 0.08, 0.42, 8.4, 0.2, -5.82, woodM, true);
      bx(g, 0.1, 0.2, 0.36, 7.7, 0.1, -5.82, woodD, false);
      bx(g, 0.1, 0.2, 0.36, 9.1, 0.1, -5.82, woodD, false);
      // 红灯笼（屋檐下）
      [-10.6, -4.3, 3.2, 6.6, 10.6].forEach(function (lx) {
        cyl(g, 0.02, 0.02, 0.3, lx, 4.55, -5.0, woodD, 6);
        sph(g, 0.22, lx, 4.22, -5.0, lanternM);
        cyl(g, 0.08, 0.08, 0.07, lx, 4.44, -5.0, std(0xd0a040, 0.5, 0.4), 8);
      });
      // 燕子窝（屋檐下，屋1 左段）
      sph(g, 0.28, -9.0, 4.55, -5.86, std(0x8a6a4a, 0.95));
      bx(g, 0.6, 0.12, 0.3, -9.0, 4.52, -5.86, std(0x7a5a3a, 0.95), false);
      [-0.14, 0, 0.14].forEach(function (nx) { sph(g, 0.065, -9.0 + nx, 4.66, -5.72, std(0x2a2420, 0.8)); });

      // ---- 南侧：院墙 + 墙后老屋屋顶 + 探出来的树 ----
      bx(g, 24.6, 3.0, 0.5, 0, 1.5, 6.5, plaster2, false);
      bx(g, 25.0, 0.16, 0.9, 0, 3.08, 6.5, tileM, false);
      bx(g, 14, 6.2, 3.5, -4, 3.1, 9.0, plaster, false);
      bx(g, 14.6, 0.2, 4.1, -4, 6.3, 9.0, tileM, false);
      bx(g, 7, 5.4, 3.2, 8.5, 2.7, 9.2, plasterG, false);
      bx(g, 7.6, 0.2, 3.8, 8.5, 5.5, 9.2, tileM, false);
      bx(g, 0.7, 1.0, 0.7, -8.5, 6.8, 9.0, std(0x8a8478, 0.9), false);
      function crown(cx, cy, cz, r, col) { sph(g, r, cx, cy, cz, std(col, 0.95)); }
      crown(6.4, 4.4, 7.7, 1.35, 0x4c7a48); crown(7.8, 5.2, 8.1, 1.05, 0x5d8f52); crown(5.1, 5.0, 8.3, 0.95, 0x44703f);

      // ---- 东西巷口 ----
      bx(g, 0.7, 7.0, 15, -12.3, 3.5, 0, plasterG, false);
      bx(g, 0.9, 0.2, 15.4, -12.3, 7.0, 0, tileM, false);
      bx(g, 0.7, 7.0, 15, 12.3, 3.5, 0, plasterG, false);
      bx(g, 0.9, 0.2, 15.4, 12.3, 7.0, 0, tileM, false);
      sign(g, '听 雨 巷', -11.9, 3.5, 0, Math.PI / 2, 2.8, 0.7, { bg: '#2f3a44', fg: '#ffe9bc', tw: 512, th: 128, size: 60 });
      bx(g, 3.0, 0.16, 0.9, -11.9, 3.0, 0, tileM, false);
      sign(g, '栖霞社区 →', 11.9, 2.7, -2.2, -Math.PI / 2, 2.2, 0.42, { bg: '#3a5a44', fg: '#eef8ee', tw: 512, th: 96, size: 44 });
      // 巷口竹椅与盆栽
      plant(g, -8.2, 0, 5.6, 1.1); plant(g, -4.6, 0, 5.7, 0.95); plant(g, 4.8, 0, 5.6, 1.1); plant(g, 9.4, 0, 5.7, 0.9);

      // ---- 晾衣绳（北檐 → 南墙）----
      var line = cyl(g, 0.015, 0.015, 12.4, 5.2, 3.85, 0.2, woodD, 6);
      line.rotation.x = Math.PI / 2;
      [[0x9ac0d8, 1.6, 0.82], [0xf0e6c8, 2.9, 0.7], [0xd88a7a, 4.2, 0.9], [0xb8d0a8, 5.6, 0.66], [0xe8d8a8, 6.9, 0.78]].forEach(function (cl, i) {
        bx(g, 0.03, cl[2], 0.55, 5.2 + (i % 2 ? 0.04 : -0.03), 3.85 - cl[2] / 2, cl[1], std(cl[0], 0.9), false);
      });

      // ---- 石桌 · 棋盘 · 鼓凳（巷子中央偏西）----
      var TX = -2.6, TZ = 0.4;
      cyl(g, 0.26, 0.34, 0.62, TX, 0.31, TZ, stoneM, 12);
      cyl(g, 0.92, 0.92, 0.13, TX, 0.70, TZ, std(0xa8b0b2, 0.5), 22);
      var brd = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.03, 0.8), new THREE.MeshStandardMaterial({ map: boardTex(), roughness: 0.6, metalness: 0 }));
      brd.position.set(TX, 0.78, TZ); brd.rotation.y = 0.12; brd.castShadow = true; g.add(brd);
      [[-3.75, 0.4], [-1.45, 0.4], [-2.6, -0.85], [-2.35, 1.72]].forEach(function (st) {
        cyl(g, 0.22, 0.25, 0.44, st[0], 0.22, st[1], std(0xb8b0a0, 0.85), 12);
      });
      coll(TX, TZ, 2.3, 2.3, 0, 0.82, 'r72_table');
      // 方族人物：爷爷（对局）、棋友（对面）、玲阅（旁观讲解）、老街坊
      person(g, TX, 0, TZ - 1.35, 0, { s: 0.96, outfit: 0x6f7d88, cap: true, capMat: std(0x9aa0a4, 0.85) });
      person(g, TX + 1.35, 0, TZ, -Math.PI / 2, { s: 0.96, outfit: 0x7a6a58 });
      person(g, TX + 0.25, 0, TZ + 1.75, Math.PI, { s: 0.94, outfit: 0xa86a5a });
      person(g, TX - 1.7, 0, TZ + 1.25, Math.PI / 2, { s: 0.95, outfit: 0x5c6a72 });

      // ---- 灯光：暖灯笼光 + 小卖部窗光 + 天空冷补光 ----
      addLight(g, -2.6, 2.8, 0.4, 0xffd9a0, 0.85, 16);
      addLight(g, 1.1, 2.2, -4.6, 0xffe2b0, 0.55, 10);
      addLight(g, 6.8, 3.6, 0.5, 0xffdcb0, 0.5, 20);
      addLight(g, -7.6, 3.8, 0.5, 0xffdcb0, 0.45, 18);
      addLight(g, 0, 6.4, 0, 0xbfd4e6, 0.4, 38);

      spot(def, 'chess', -1.15, 1.75, 2.2, '看爷爷下完这局象棋', function () {
        say([
          { name: '爷爷', text: '小方来啦？站这儿看。马走日，象走田，车走直路炮翻山——这局我“马后炮”将死他。' },
          { name: '玲阅', text: '你小时候跟爷爷学过几招，还记得吗？来，试试看。' },
          { name: '小方', text: '我尽量不输得太难看。' }
        ]);
      });
      spot(def, 'tidy', -3.8, 1.7, 2.0, '帮爷爷把石桌和棋盘收好 · 扫干净巷子', function () {
        toast('你把棋子一颗颗收进木盒，又拿来竹扫帚把青石板上的落叶扫到一起。爷爷笑着说：“你这孩子，心静，棋就差不了。”');
      });
      spot(def, 'slab', 7.2, 2.4, 2.2, '看看巷子里的青石板', function () {
        say([
          { name: '旁白', text: '雨后的青石板湿漉漉的，缝里钻出几丛小小的青苔，映着檐下暖黄的灯笼光。' },
          { name: '小方', text: '像一块块洗干净的方糖。', role: 'thought' }
        ]);
      });
      spot(def, 'nest', -7.6, 3.1, 2.4, '看老屋屋檐下的燕子窝', function () {
        say([
          { name: '旁白', text: '屋檐下有一个泥巴燕子窝，几只雏燕正探着头张望，叽叽喳喳。' },
          { name: '旁白', text: '“小声点，别吓着它们。”玲阅在石桌那边轻声提醒。' }
        ]);
      });
      spot(def, 'shop', 1.1, -4.3, 2.0, '看看巷口小卖部的窗口', function () {
        toast('窗口里摆着汽水、冰棍和一排玻璃罐装的陈皮糖，木台面上还压着几张旧报纸。');
      });
      spot(def, 'exit', 0, 5.3, 2.0, '走出听雨巷 · 回到栖霞社区', 'exit');
    }
  });

  /* ============================================================
   * 6) sams_club  山姆会员商店 · 方岛店（仓储式会员店，R87 重做：真购物 + 视觉充实）
   *    R86 只做了通用仓储壳 + 纯对话交互（用户反馈：太空/太抠、不能推购物车、不能真买）。
   *    R87：可走入冷链房 / 烘焙区 / 试吃台 / 4 条收银通道（配收银员）/ 会员服务台 / 入口购物车堆；
   *         货架按托盘分层摆真实包装商品 + 黄色价签；中庭促销堆头；吊挂分区牌；LED 灯带 + 钢桁架；
   *         交互点全部接 XF.shopcart：推车 → 拿真实商品（进车篮 + HUD）→ 收银台真扣方币真入背包。
   * ============================================================ */
  I.defs.push({
    id: 'sams_club', name: '山姆会员商店 · 仓储式会员店',
    w: 34, d: 26, h: 8.5, origin: { x: 11200, z: 8600 },
    entry: { x: 0, z: 10.4, y: 0.1, ry: 0 },
    exitPos: { x: 1830, z: -370, y: 0.74, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 34, D = 26, H = 8.5;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      var blue = std(0x1c5f9e, 0.55), blueD = std(0x123f6a, 0.62), blueL = std(0x2f7fb8, 0.5);
      var steel = std(0x7f8f9c, 0.42, 0.45), darkM = std(0x232b32, 0.62), whiteM = std(0xf2f4f5, 0.82), greyM = std(0xb9c3ca, 0.7);
      var pallet = std(0xa8783f, 0.86), yellow = std(0xf0b93a, 0.55), woodM = std(0x8a6440, 0.78);
      var prodM = [std(0xd94f3f, 0.7), std(0x2f86c4, 0.7), std(0xe6b23c, 0.7), std(0x4a9a62, 0.7), std(0xd878a8, 0.7), std(0x7d68c8, 0.7), std(0xf0efe8, 0.75), std(0xe08a3a, 0.7)];
      var packM = [std(0xc99a64, 0.85), std(0xd8c8a8, 0.88), std(0xb98a52, 0.85), std(0x8fa6b8, 0.8)];
      var winM = new THREE.MeshBasicMaterial({ color: 0xbcdcf2 });
      var ledM = new THREE.MeshBasicMaterial({ color: 0xe8f4ff });
      shell(g, W, D, H, {
        floorMap: 'sams_club2', floorBase: '#7d8a93', floorLine: '#68757e', floorRep: 14, floorStain: 1,
        wall: 0xbfc9d1, ceil: 0x939fa8, skirt: 0x27435a, doorW: 4.4, doorH: 3.2, lamp: 0xdcefff, lampZ: 5.5
      });
      // ---- 天花：钢桁架 + 三条 LED 灯带 ----
      for (var tz = -9; tz <= 11; tz += 4) bx(g, W - 1.2, 0.22, 0.16, 0, H - 0.34, tz, steel, false);
      [-10, 0, 10].forEach(function (lx) {
        [-6.5, 0.5, 7.5].forEach(function (lz) { bx(g, 6.4, 0.07, 0.26, lx, H - 0.64, lz, ledM, false); });
      });
      // ---- 入口门头 + 品牌蓝腰线 ----
      bx(g, 13.5, 1.25, 0.22, 0, 4.35, 12.9, blue, false);
      sign(g, '山姆会员商店 · 方岛店', 0, 4.35, 13.02, Math.PI, 11.6, 0.92, { bg: '#1c5f9e', fg: '#ffffff', tw: 1024, th: 128, size: 62 });
      sign(g, '会员制仓储式商店 · 品质生活 · 省心省力', 0, 3.55, 12.86, Math.PI, 9.4, 0.42, { bg: '#123f6a', fg: '#d8ecff', tw: 1024, th: 96, size: 42 });
      // ---- 北墙高窗带（5 扇）+ 会员价值横幅 ----
      bx(g, 29, 0.9, 0.12, 0, 5.35, -12.84, blueD, false);
      sign(g, '会员价值 · 天天平价 · 大包装更划算', 0, 5.35, -12.76, 0, 22, 0.74, { bg: '#123f6a', fg: '#eaf6ff', tw: 1024, th: 128, size: 54 });
      for (var wi = 0; wi < 5; wi++) {
        var wx0 = -14 + wi * 5.6 + 2.3;
        bx(g, 4.6, 1.9, 0.08, wx0, 7.05, -12.83, winM, false);
        bx(g, 4.9, 0.12, 0.16, wx0, 6.04, -12.82, steel, false);
        bx(g, 4.9, 0.12, 0.16, wx0, 8.06, -12.82, steel, false);
        bx(g, 0.12, 2.0, 0.16, wx0, 7.05, -12.82, steel, false);
      }
      // ---- 主通道蓝色地坪带（正对入口与收银通道之间的缺口）----
      bx(g, 1.7, 0.02, 17.6, -0.9, 0.012, -0.25, std(0x2c6a96, 0.78), false);
      bx(g, 0.1, 0.022, 17.6, -1.76, 0.013, -0.25, whiteM, false);
      bx(g, 0.1, 0.022, 17.6, -0.04, 0.013, -0.25, whiteM, false);
      // ---- 仓储高货架（4 排：整箱饮品 / 粮油 / 家居纸品 / 母婴个护）----
      function rackRow(cx, z0, z1, faces, tags) {
        var len = z1 - z0, zc = (z0 + z1) / 2;
        var bays = Math.max(2, Math.round(len / 2.6)), step = len / bays;
        for (var bi2 = 0; bi2 <= bays; bi2++) {
          var pz = z0 + bi2 * step;
          [-0.85, 0.85].forEach(function (ox) { bx(g, 0.16, 6.2, 0.16, cx + ox, 3.1, pz, blueD, false); });
        }
        [0.5, 2.2, 3.9, 6.0].forEach(function (by) { bx(g, 1.86, 0.16, len + 0.12, cx, by, zc, blue, false); });
        for (var i = 0; i < bays; i++) {
          var z = z0 + (i + 0.5) * step;
          // 底层托盘 + 整箱货（高低错落）
          bx(g, 1.66, 0.14, step - 0.28, cx, 0.66, z, pallet, false);
          for (var k = 0; k < 3; k++) {
            var hh = 1.0 + (k % 2) * 0.2;
            bx(g, 0.5, hh, 0.66, cx - 0.52 + k * 0.52, 0.73 + hh / 2, z - 0.42 + (k % 2) * 0.34, packM[(i + k + Math.round(z)) % packM.length], false);
          }
          // 朝通道一排彩色瓶 / 盒（近人眼高度）
          var pxf = cx + faces[0] * 0.7;
          for (var p = 0; p < 4; p++) bx(g, 0.19, 0.44, 0.19, pxf, 1.42, z - (step - 0.8) / 2 + p * ((step - 0.8) / 3), prodM[(i * 3 + p) % prodM.length], false);
          // 中层整托
          bx(g, 1.66, 0.14, step - 0.28, cx, 4.04, z, pallet, false);
          bx(g, 1.54, 1.15, step - 0.5, cx, 4.72, z, packM[(i + 2) % packM.length], false);
          bx(g, 1.58, 0.1, step - 0.46, cx, 5.34, z, blueL, false);
          // 顶层大件
          bx(g, 1.5, 0.9, step - 0.7, cx, 6.55, z, packM[(i + 1) % packM.length], false);
          // 黄色价签（通道两侧）
          faces.forEach(function (f) {
            var sx = cx + f * 0.94;
            bx(g, 0.04, 0.5, Math.min(1.6, step - 0.5), sx, 2.78, z, yellow, false);
            sign(g, tags[i] || tags[tags.length - 1] || '', sx + f * 0.03, 2.78, z, f > 0 ? Math.PI / 2 : -Math.PI / 2, Math.min(1.52, step - 0.56), 0.42, { bg: '#ffd84a', fg: '#123f6a', tw: 512, th: 128, size: 44 });
          });
        }
        coll(cx, zc, 2.0, len + 0.2, 0, 6.3, 'sams_rack');
      }
      rackRow(-11.4, -7.8, 4.6, [1, -1], ['矿泉水 整箱 ¥3', '方岛汽水 ¥4', '椰子水 整箱 ¥12', '可乐 2L ¥9', '每日坚果 ¥16']);
      rackRow(-7.6, -7.8, 4.6, [-1, 1], ['方岛大米 2kg ¥18', '中筋面粉 ¥8', '鲜鸡蛋 10枚 ¥12', '纯牛奶 1L ¥12', '原味酸奶 ¥7']);
      rackRow(7.6, -4.4, 4.6, [-1, 1], ['抽纸 整提 ¥4', '洗衣液 大桶 ¥18', '纯棉毛巾 ¥12']);
      rackRow(11.4, -4.4, 4.6, [1, -1], ['洗发水 ¥25', '牙膏 ¥9', '垃圾袋 ¥6']);
      // ---- 西墙：整箱饮品地堆（仓储量感）----
      [[-15.7, -4.6], [-15.7, -1.6], [-15.7, 1.4], [-15.7, 4.4]].forEach(function (wp, wi2) {
        bx(g, 1.7, 0.14, 2.4, wp[0], 0.07, wp[1], pallet, true);
        for (var r2 = 0; r2 < 2; r2++) for (var c2 = 0; c2 < 3; c2++) {
          bx(g, 0.74, 0.72, 0.72, wp[0] - 0.44 + c2 * 0.44, 0.5 + r2 * 0.74, wp[1] - 0.72 + (c2 % 2) * 1.44, packM[(wi2 + r2 + c2) % packM.length], false);
        }
        bx(g, 1.3, 0.9, 1.2, wp[0], 1.86, wp[1], packM[(wi2 + 1) % packM.length], false);
      });
      coll(-15.7, -0.1, 1.9, 12.2, 0, 2.4, 'sams_west_stack');
      sign(g, '整箱饮品 · 家庭装', -16.82, 5.2, -0.1, Math.PI / 2, 8.6, 0.7, { bg: '#123f6a', fg: '#eaf6ff', tw: 768, th: 128, size: 56 });
      // ---- 东墙：母婴 · 个护 · 小家电 货架 ----
      bx(g, 0.12, 2.6, 12.4, 16.66, 1.3, -1, blueD, false);
      [0.35, 0.95, 1.55, 2.15].forEach(function (sy, si) {
        bx(g, 0.95, 0.08, 12.2, 16.18, sy, -1, whiteM, false);
        for (var pi = 0; pi < 16; pi++) {
          if ((pi + si) % 5 === 0) continue;
          var hh = 0.28 + ((pi * 7 + si * 3) % 4) * 0.08;
          bx(g, 0.5, hh, 0.56, 16.22, sy + 0.04 + hh / 2, -6.6 + pi * 0.76, prodM[(pi + si * 2) % prodM.length], false);
        }
      });
      coll(16.2, -1, 1.1, 12.6, 0, 2.7, 'sams_wall_shelf');
      sign(g, '母婴 · 个护 · 小家电', 16.56, 3.05, -1, -Math.PI / 2, 7.2, 0.56, { bg: '#123f6a', fg: '#eaf6ff', tw: 1024, th: 128, size: 52 });
      // ---- 冷链专区（可走入的玻璃冷房，0~4℃）----
      bx(g, 9.0, 0.03, 3.3, 6.0, 0.02, -11.25, std(0xa9c4d2, 0.7), false);
      [[1.85, 0.7], [7.15, 6.7]].forEach(function (sg) {
        bx(g, sg[1], 3.4, 0.1, sg[0], 1.7, -9.6, gl, false);
        bx(g, sg[1], 0.12, 0.14, sg[0], 3.46, -9.6, steel, false);
        bx(g, sg[1], 0.1, 0.14, sg[0], 0.06, -9.6, steel, false);
        coll(sg[0], -9.6, sg[1], 0.24, 0, 3.6, 'sams_cold_glass');
      });
      [1.5, 2.2, 3.8, 10.5].forEach(function (px2) { bx(g, 0.14, 3.5, 0.16, px2, 1.75, -9.6, steel, false); });
      bx(g, 0.1, 3.4, 3.3, 1.5, 1.7, -11.25, gl, false);
      bx(g, 0.1, 3.4, 3.3, 10.5, 1.7, -11.25, gl, false);
      coll(1.5, -11.25, 0.24, 3.4, 0, 3.6, 'sams_cold_glass');
      coll(10.5, -11.25, 0.24, 3.4, 0, 3.6, 'sams_cold_glass');
      var caseM = std(0xd2dde5, 0.45, 0.15), coldBack = std(0x22323e, 0.7), coldLed = new THREE.MeshBasicMaterial({ color: 0xd6f0ff });
      var coldProd = [[6, 1, 6, 3], [4, 6, 4], [7, 0, 7]];
      [3.0, 5.9, 8.8].forEach(function (ux, ui) {
        bx(g, 2.7, 2.35, 0.12, ux, 1.175, -12.88, coldBack, false);
        bx(g, 0.12, 2.35, 0.85, ux - 1.29, 1.175, -12.5, caseM, true);
        bx(g, 0.12, 2.35, 0.85, ux + 1.29, 1.175, -12.5, caseM, true);
        bx(g, 2.7, 0.24, 0.85, ux, 2.3, -12.5, caseM, true);
        bx(g, 2.5, 0.06, 0.1, ux, 2.16, -12.14, coldLed, false);
        bx(g, 2.7, 0.34, 0.85, ux, 0.17, -12.5, darkM, true);
        bx(g, 2.74, 0.12, 0.9, ux, 2.42, -12.5, steel, false);
        for (var sh = 0; sh < 3; sh++) {
          var sy2 = 0.62 + sh * 0.52;
          bx(g, 2.46, 0.05, 0.7, ux, sy2, -12.52, whiteM, false);
          for (var q = 0; q < 6; q++) {
            bx(g, 0.3, 0.34, 0.34, ux - 0.95 + q * 0.38, sy2 + 0.2, -12.4, prodM[coldProd[ui][q % coldProd[ui].length]], false);
            bx(g, 0.13, 0.1, 0.02, ux - 0.95 + q * 0.38, sy2 + 0.3, -12.22, whiteM, false);
          }
        }
        coll(ux, -12.5, 2.74, 0.9, 0, 2.5, 'sams_cold_case');
      });
      sign(g, '冷链专区 · 0~4℃ 全程锁鲜', 6.0, 3.95, -9.52, 0, 6.0, 0.5, { bg: '#1c5f9e', fg: '#eaf6ff', tw: 768, th: 96, size: 44 });
      bx(g, 0.56, 0.4, 0.06, 4.2, 2.7, -9.54, darkM, false);
      sign(g, '2.6℃', 4.2, 2.7, -9.5, 0, 0.5, 0.32, { bg: '#10161b', fg: '#5fe0a0', tw: 128, th: 64, size: 44 });
      var fogM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false });
      [[3.2, -10.9], [6.4, -11.2], [9.0, -10.6]].forEach(function (fp) {
        var fog = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), fogM);
        fog.position.set(fp[0], 0.34, fp[1]); fog.rotation.x = -Math.PI / 2; g.add(fog);
      });
      // ---- 山姆烘焙（西侧靠北）----
      bx(g, 5.8, 0.95, 1.1, -10.6, 0.48, -10.6, woodM, true);
      bx(g, 6.0, 0.08, 1.26, -10.6, 1.0, -10.6, std(0xf2e6d0, 0.8), false);
      coll(-10.6, -10.6, 6.0, 1.3, 0, 1.1, 'sams_bakery');
      [0, 1, 2, 3].forEach(function (bi) {
        var bx0 = -13.0 + bi * 1.6;
        bx(g, 1.2, 0.1, 0.9, bx0, 1.06, -10.6, whiteM, false);
        bx(g, 0.8, 0.34, 0.62, bx0 - 0.12, 1.28, -10.6, prodM[2], false);
        bx(g, 0.34, 0.3, 0.34, bx0 + 0.36, 1.26, -10.5, prodM[6], false);
      });
      bx(g, 6.0, 2.3, 0.7, -10.6, 1.15, -12.5, woodM, false);
      [0.8, 1.5, 2.15].forEach(function (by2) { bx(g, 5.8, 0.08, 0.8, -10.6, by2, -12.42, std(0xcda679, 0.72), false); });
      for (var bq = 0; bq < 12; bq++) bx(g, 0.34, 0.24, 0.36, -13.2 + bq * 0.48, 1.0 + (bq % 3) * 0.66, -12.32, prodM[(bq % 2) ? 2 : 7], false);
      coll(-10.6, -12.5, 6.0, 0.8, 0, 2.3, 'sams_bakery_back');
      bx(g, 5.9, 0.12, 1.3, -10.6, 2.62, -10.6, blueD, false);
      sign(g, '山姆烘焙 · 现烤瑞士卷 / 麻薯 / 可颂', -10.6, 2.62, -9.92, 0, 5.4, 0.5, { bg: '#123f6a', fg: '#ffe9c8', tw: 768, th: 96, size: 42 });
      // ---- 试吃台（中央偏西）----
      bx(g, 3.2, 0.95, 1.05, -2.0, 0.48, -10.4, whiteM, true);
      bx(g, 3.35, 0.08, 1.2, -2.0, 0.99, -10.4, blue, false);
      [0, 1, 2, 3].forEach(function (ti) { bx(g, 0.44, 0.16, 0.34, -3.15 + ti * 0.76, 1.1, -10.4, prodM[2], false); });
      coll(-2.0, -10.4, 3.4, 1.25, 0, 1.08, 'sams_sample');
      sign(g, '试吃台 · 今日新品', -2.0, 1.72, -9.84, 0, 2.6, 0.38, { bg: '#1c5f9e', fg: '#ffffff', tw: 512, th: 96, size: 40 });
      // ---- 中庭促销堆头 ----
      function promoPallet(cx, cz, matA, matB, tag) {
        bx(g, 2.0, 0.14, 1.6, cx, 0.07, cz, pallet, true);
        bx(g, 0.84, 0.72, 0.66, cx - 0.44, 0.52, cz - 0.36, matA, false);
        bx(g, 0.84, 0.72, 0.66, cx + 0.44, 0.52, cz - 0.36, matB, false);
        bx(g, 0.84, 0.72, 0.66, cx - 0.44, 0.52, cz + 0.36, matB, false);
        bx(g, 0.84, 0.72, 0.66, cx + 0.44, 0.52, cz + 0.36, matA, false);
        bx(g, 0.9, 0.62, 0.7, cx, 1.2, cz, matA, false);
        bx(g, 1.5, 0.5, 0.06, cx, 1.62, cz + 0.42, yellow, false);
        sign(g, tag, cx, 1.62, cz + 0.46, 0, 1.42, 0.44, { bg: '#ffd84a', fg: '#123f6a', tw: 512, th: 128, size: 44 });
        coll(cx, cz, 2.1, 1.7, 0, 1.7, 'sams_promo');
      }
      promoPallet(-3.4, -2.6, prodM[3], prodM[6], '椰子水 整箱 ¥12');
      promoPallet(3.4, -2.6, prodM[0], prodM[2], '零食大礼包 ¥20');
      promoPallet(5.8, -7.0, prodM[3], prodM[0], '红富士苹果 ¥3/袋');
      // ---- 吊挂分区导视牌 ----
      [['整箱饮品 · 粮油', -9.5, 1.2, 5.2], ['家居 · 清洁 · 纸品', 9.5, 1.2, 5.2], ['冷链专区 0~4℃', 6.0, -8.2, 5.0], ['山姆烘焙 · 现烤', -10.6, -8.2, 5.0], ['母婴 · 个护 · 小家电', 14.2, -1.0, 5.0]].forEach(function (hs) {
        var tx = hs[1], tz2 = hs[2], sw = hs[3];
        bx(g, sw, 0.62, 0.1, tx, 7.45, tz2, blueD, false);
        sign(g, hs[0], tx, 7.45, tz2 + 0.06, 0, sw - 0.3, 0.5, { bg: '#123f6a', fg: '#eaf6ff', tw: 640, th: 128, size: 46 });
        [-sw / 2 + 0.4, sw / 2 - 0.4].forEach(function (rx) { bx(g, 0.05, 1.0, 0.05, tx + rx, 8.2, tz2, steel, false); });
      });
      // ---- 收银区（靠入口南侧，4 条通道 + 收银员）----
      [-6.0, -2.6, 0.8, 4.2].forEach(function (kx, i) {
        bx(g, 1.3, 0.92, 2.2, kx, 0.46, 6.8, std(0xd8dde1, 0.7), true);
        bx(g, 1.36, 0.08, 2.26, kx, 0.94, 6.8, blue, false);
        bx(g, 0.86, 0.05, 1.1, kx, 0.99, 6.15, darkM, false);
        bx(g, 0.5, 0.42, 0.42, kx, 1.16, 7.35, darkM, false);
        bx(g, 0.46, 0.3, 0.05, kx, 1.36, 7.12, new THREE.MeshBasicMaterial({ color: 0x6fd0a0 }), false);
        bx(g, 0.05, 1.5, 0.05, kx + 0.6, 1.75, 7.6, steel, false);
        bx(g, 0.9, 0.42, 0.08, kx + 0.6, 2.5, 7.6, blueD, false);
        sign(g, '收银 ' + (i + 1) + ' 号', kx + 0.6, 2.5, 7.66, Math.PI, 0.86, 0.36, { bg: '#123f6a', fg: '#eaf6ff', tw: 256, th: 96, size: 42 });
        coll(kx, 6.8, 1.5, 2.4, 0, 1.05, 'sams_checkout');
        person(g, kx, 0, 8.3, Math.PI, { body: 0x58b6e6, outfit: 0x1c5f9e, cap: true, capMat: std(0x123f6a, 0.75) });
      });
      bx(g, 7.6, 0.62, 0.1, -0.9, 3.55, 6.8, blueD, false);
      sign(g, '收银台 · 请出示会员码', -0.9, 3.55, 6.86, 0, 7.3, 0.52, { bg: '#1c5f9e', fg: '#ffffff', tw: 768, th: 96, size: 46 });
      [-3.6, 1.8].forEach(function (rx) { bx(g, 0.05, 4.6, 0.05, rx, 6.15, 6.8, steel, false); });
      // ---- 会员服务台（东侧靠入口）----
      bx(g, 4.2, 1.0, 1.0, 12.2, 0.5, 8.6, blue, true);
      bx(g, 4.4, 0.08, 1.16, 12.2, 1.02, 8.6, std(0xf2f6fa, 0.7), false);
      bx(g, 3.8, 0.55, 0.06, 12.2, 0.6, 9.11, blueD, false);
      coll(12.2, 8.6, 4.5, 1.25, 0, 1.1, 'sams_service');
      sign(g, '会员服务台 · 办卡 / 续卡 / 开票', 12.2, 1.95, 9.28, 0, 4.4, 0.46, { bg: '#123f6a', fg: '#eaf6ff', tw: 640, th: 96, size: 42 });
      person(g, 12.2, 0, 7.7, 0, { body: 0x58b6e6, outfit: 0x1c5f9e, cap: true, capMat: std(0x123f6a, 0.75) });
      // ---- 购物车堆（入口两侧，真实车形）----
      function parkedCart(px, pz, ry) {
        var cg = new THREE.Group(); cg.position.set(px, 0, pz); cg.rotation.y = ry || 0; g.add(cg);
        var sm = std(0xc2ccd3, 0.35, 0.55), dm = std(0x222a30, 0.7), bm = std(0x1c5f9e, 0.55), rm = std(0xd9412f, 0.55);
        function cb(w, h, d, x, y, z, m) { var mm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mm.position.set(x, y, z); cg.add(mm); return mm; }
        cb(0.56, 0.04, 0.88, 0, 0.62, 0, sm); cb(0.04, 0.4, 0.88, -0.28, 0.83, 0, sm); cb(0.04, 0.4, 0.88, 0.28, 0.83, 0, sm);
        cb(0.56, 0.4, 0.04, 0, 0.83, -0.44, sm); cb(0.56, 0.26, 0.04, 0, 0.77, 0.44, sm);
        cb(0.44, 0.26, 0.04, 0, 0.95, 0.3, bm);
        cb(0.56, 0.05, 0.6, 0, 0.22, 0, sm);
        cb(0.62, 0.05, 0.05, 0, 1.0, 0.6, rm);
        [-0.3, 0.3].forEach(function (wx2) {
          cb(0.04, 0.42, 0.04, wx2, 0.81, 0.52, sm);
          [-0.36, 0.36].forEach(function (wz2) {
            var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 10), dm);
            wh.rotation.z = Math.PI / 2; wh.position.set(wx2, 0.1, wz2); cg.add(wh);
          });
        });
        cb(0.3, 0.1, 0.02, 0, 0.8, -0.465, bm);
        return cg;
      }
      parkedCart(-5.3, 9.5, 0.06); parkedCart(-6.1, 9.55, -0.04); parkedCart(5.5, 9.5, 0.1); parkedCart(6.2, 9.55, -0.06);
      coll(-5.7, 9.5, 2.2, 1.3, 0, 1.2, 'sams_cart');
      coll(5.85, 9.5, 1.8, 1.3, 0, 1.2, 'sams_cart');
      // ---- 方族人物：店员 + 顾客（不堵主通道与收银缺口）----
      person(g, -3.2, 0, -11.4, 0, { body: 0x58b6e6, outfit: 0xeef2f5, cap: true, capMat: std(0x1c5f9e, 0.7) });
      person(g, -11.6, 0, -9.3, Math.PI, { body: 0x58b6e6, outfit: 0xf2e6d0, cap: true, capMat: std(0x8a6440, 0.75) });
      person(g, -10.12, 0, 0.4, -Math.PI / 2, { outfit: 0x6a8aa0 });
      person(g, -8.88, 0, -5.4, Math.PI / 2, { outfit: 0xc89a62 });
      person(g, 10.12, 0, 0.6, Math.PI / 2, { outfit: 0x4a8a6a });
      person(g, 8.88, 0, -3.0, -Math.PI / 2, { outfit: 0xd86a5a });
      person(g, 6.6, 0, -10.9, Math.PI, { outfit: 0x3a6ea8 });
      person(g, 14.7, 0, -0.6, Math.PI / 2, { outfit: 0xe8dcc0 });
      person(g, 1.7, 0, 2.4, 0.5, { outfit: 0x8a6aa8 });
      // ---- 灯光 ----
      addLight(g, 0, 7.2, 6, 0xf0f7ff, 0.8, 30);
      addLight(g, -10, 6.2, -1, 0xf0f7ff, 0.7, 24);
      addLight(g, 9.5, 6.2, -1, 0xeaf4ff, 0.7, 24);
      addLight(g, 0, 6.6, -7, 0xeaf4ff, 0.7, 26);
      // ---- 交互点：试吃 / 推车 / 18 个真实商品货位 / 收银结账 / 会员服务 / 出口 ----
      spot(def, 'sams_sample', -2.0, -8.9, 2.4, '在试吃台尝一块新品瑞士卷', function () {
        try { var G = XF.game; if (G && G.state) G.state.satiety = Math.min(100, (G.state.satiety || 78) + 4); } catch (e) { }
        say([
          { name: '试吃台店员', text: '刚烤好的瑞士卷，奶油是动物奶油，不腻。今天会员价，带一盒回去？' },
          { name: '小方', text: '（嗯……确实比学校门口的蛋糕店扎实。）', role: 'thought' }
        ]);
      });
      function shelfSpot(id, lx, lz, itemId, label) {
        spot(def, id, lx, lz, 2.2, label, function () {
          if (XF.shopcart && XF.shopcart.pick) XF.shopcart.pick(itemId);
          else toast('先去入口推一辆购物车，再回来拿商品');
        });
      }
      shelfSpot('sams_p_water', -9.5, 2.2, 'water', '拿一件 · 整箱矿泉水 ¥3');
      shelfSpot('sams_p_soda', -9.5, -0.8, 'soda', '拿一件 · 方岛汽水 ¥4');
      shelfSpot('sams_p_snackbox', -9.5, -3.6, 'snackbox', '拿一件 · 零食大礼包 ¥20');
      shelfSpot('sams_p_rice', -9.5, -6.4, 'rice_bag', '拿一件 · 方岛大米 2kg ¥18');
      shelfSpot('sams_p_tissue', 9.5, 2.2, 'tissue', '拿一件 · 抽纸整提 ¥4');
      shelfSpot('sams_p_detergent', 9.5, -0.8, 'detergent', '拿一件 · 洗衣液大桶 ¥18');
      shelfSpot('sams_p_towel', 9.5, -3.4, 'towel', '拿一件 · 纯棉毛巾 ¥12');
      shelfSpot('sams_p_milk', 3.0, -10.7, 'milk_box', '拿一件 · 纯牛奶 1L ¥12');
      shelfSpot('sams_p_yogurt', 5.6, -10.7, 'yogurt', '拿一件 · 原味酸奶 ¥7');
      shelfSpot('sams_p_shrimp', 8.4, -10.7, 'shrimp_fresh', '拿一件 · 冰鲜鲜虾 ¥26');
      shelfSpot('sams_p_croissant', -11.8, -8.8, 'croissant', '拿一件 · 黄油可颂 ¥8');
      shelfSpot('sams_p_muffin', -9.4, -8.8, 'muffin', '拿一件 · 蓝莓玛芬 ¥7');
      shelfSpot('sams_p_coconut', -3.4, -0.5, 'coconut', '搬一箱 · 椰子水 ¥12');
      shelfSpot('sams_p_nuts', 3.4, -0.5, 'nuts', '拿一罐 · 每日坚果 ¥16');
      shelfSpot('sams_p_apple', 5.8, -5.1, 'apple', '拿一袋 · 红富士苹果 ¥3');
      shelfSpot('sams_p_handcream', 14.5, 1.4, 'handcream', '拿一支 · 护手霜 ¥12');
      shelfSpot('sams_p_mug', 14.5, -2.2, 'mug', '拿一个 · 马克杯 ¥16');
      shelfSpot('sams_p_cola', -13.6, 0.8, 'cola_bottle', '搬一箱 · 可乐 2L ¥9');
      spot(def, 'sams_cart', -3.4, 9.3, 2.6, '推一辆购物车', function () {
        if (XF.shopcart && XF.shopcart.toggle) XF.shopcart.toggle();
        else toast('购物车还在补货中');
      });
      spot(def, 'sams_checkout', -0.9, 4.6, 3.2, '收银台 · 结账（出示购物车）', function () {
        if (XF.shopcart && XF.shopcart.checkout) XF.shopcart.checkout();
        else toast('收银员：请把购物车推到收银台前');
      });
      spot(def, 'sams_service', 12.2, 10.2, 2.4, '在会员服务台咨询 / 办卡', function () {
        say([
          { name: '会员服务台店员', text: '欢迎来到山姆方岛店！入口左边推购物车，货架、冷链房、烘焙区看中什么直接放车里，最后推到收银台一起结账。' },
          { name: '小方', text: '（大包装确实划算，推着车逛一圈再说。）', role: 'thought' }
        ]);
      });
      spot(def, 'exit', 0, 11.9, 2.2, '推门出去 · 回到 2 号岛', 'exit');
    }
  });

  /* ============================================================
   * 7) cloud_capsule  云端胶囊 · 胶囊旅馆（R86 替换 amb_capsule 假入口）
   * ============================================================ */
  I.defs.push({
    id: 'cloud_capsule', name: '云端胶囊 · 胶囊旅馆',
    w: 12, d: 9, h: 3.3, origin: { x: 11400, z: 8600 },
    entry: { x: 0, z: 3.1, y: 0.1, ry: Math.PI },
    exitPos: { x: -8640, z: 2513.5, y: 2.74, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 12, D = 9, H = 3.3;
      shell(g, W, D, H, {
        floorMap: 'cloud_capsule', floorBase: '#d9d6ce', floorLine: '#bab6ac', floorRep: 6, floorStain: 1,
        wall: 0xeef0f2, ceil: 0xe2e6ea, skirt: 0x7a8790, wain: 0xcfd8de, wainCap: 0x5b6a74,
        doorW: 2.0, doorH: 2.25, lamp: 0xfff1d8, lampZ: 0
      });
      // 云海观景窗（北墙整面）
      var skyM = new THREE.MeshBasicMaterial({ color: 0xbfe2f6 });
      bx(g, 8.2, 1.8, 0.08, 0, 1.85, -4.42, skyM, false);
      var cloudM = std(0xffffff, 0.95);
      [[-2.6, 1.55, 1.15], [-0.4, 1.9, 1.35], [2.2, 1.6, 1.2], [1.0, 1.3, 0.85], [-1.5, 2.2, 0.8]].forEach(function (c) {
        sph(g, c[2] * 0.5, c[0], c[1], -4.36, cloudM);
      });
      bx(g, 8.5, 0.1, 0.14, 0, 2.78, -4.4, std(0x8d99a2, 0.5, 0.35), false);
      bx(g, 8.5, 0.1, 0.14, 0, 0.92, -4.4, std(0x8d99a2, 0.5, 0.35), false);
      sign(g, '云海观景窗 · 海拔 1200m', 0, 2.98, -4.36, 0, 3.6, 0.32, { bg: '#3a6f8f', fg: '#eef8ff', tw: 512, th: 96, size: 38 });
      // 左侧：6 个胶囊舱（2 层 × 3 列），舱口朝 +x（走廊）
      var podM = std(0xf2f3f0, 0.78), podD = std(0x2c3a44, 0.75), trim = std(0x2a9cc8, 0.5, 0.2), lampM = new THREE.MeshBasicMaterial({ color: 0xffe2b0 });
      for (var row = 0; row < 2; row++) {
        for (var col = 0; col < 3; col++) {
          var pz = -2.7 + col * 2.15, py = 0.2 + row * 1.28;
          bx(g, 2.0, 1.16, 2.0, -4.6, py + 0.58, pz, podM, true);           // 舱体
          bx(g, 0.1, 1.02, 1.62, -3.56, py + 0.58, pz, podD, false);        // 舱内暗面
          bx(g, 0.06, 0.16, 1.7, -3.5, py + 1.08, pz, trim, false);         // 舱口饰条
          bx(g, 0.5, 0.1, 1.35, -3.28, py + 0.3, pz, std(0xf4f1e8, 0.9), false); // 床垫边
          bx(g, 0.06, 0.3, 0.62, -3.32, py + 0.62, pz - 0.2, std(0xd86a5a, 0.85), false); // 枕头/薄被
          bx(g, 0.05, 0.12, 0.3, -3.5, py + 0.92, pz + 0.6, lampM, false);  // 舱内小灯
          sign(g, 'A' + (row * 3 + col + 1), -3.49, py + 0.92, pz + 0.6, Math.PI / 2, 0.42, 0.22, { bg: '#2a9cc8', fg: '#ffffff', tw: 128, th: 64, size: 44 });
        }
      }
      coll(-4.6, 0, 2.2, 6.6, 0, 2.62, 'capsule_pods');
      // 右侧：自助入住机 + 行李柜 + 小桌
      bx(g, 1.0, 1.55, 0.6, 4.9, 0.78, -3.4, std(0x2a3138, 0.5), true);
      bx(g, 0.72, 0.5, 0.05, 4.9, 1.2, -3.09, new THREE.MeshBasicMaterial({ color: 0x58c8e8 }), false);
      coll(4.9, -3.4, 1.15, 0.8, 0, 1.6, 'capsule_kiosk');
      sign(g, '自助入住机', 4.9, 1.78, -3.06, 0, 1.4, 0.28, { bg: '#1c5f9e', fg: '#eef8ff', tw: 384, th: 96, size: 38 });
      for (var lk = 0; lk < 3; lk++) {
        bx(g, 1.15, 1.9, 0.5, 4.85, 0.96, -1.5 + lk * 1.22, std(lk % 2 ? 0x3f6a8a : 0x4a7a9c, 0.6), true);
        bx(g, 0.08, 0.2, 0.05, 4.36, 1.1, -1.5 + lk * 1.22, std(0xd8dde0, 0.5, 0.4), false);
      }
      coll(4.85, -0.28, 1.3, 3.7, 0, 1.95, 'capsule_locker');
      bx(g, 1.4, 0.72, 0.8, 3.6, 0.36, 2.3, M.wood, true);
      bx(g, 1.5, 0.06, 0.9, 3.6, 0.75, 2.3, std(0xf2ede2, 0.8), false);
      coll(3.6, 2.3, 1.6, 1.0, 0, 0.8, 'capsule_desk');
      // 小装饰：拖鞋架 + 绿植
      bx(g, 1.1, 0.5, 0.34, -3.0, 0.25, 3.4, std(0xb08a5e, 0.8), false);
      plant(g, 2.2, 0, 3.6, 0.8);
      // 前台小铃 + 值班店员
      person(g, 3.9, 0, 3.35, Math.PI, { body: 0x58b6e6, outfit: 0x2a9cc8 });
      addLight(g, 0, 2.6, 1.2, 0xffe8c8, 0.85, 14);
      addLight(g, -3.2, 1.9, -1.2, 0xffd8a8, 0.4, 8);
      spot(def, 'capsule_sleep', -2.6, -0.3, 2.0, '钻进胶囊舱睡一会儿', function () {
        try { var G = XF.game; if (G && G.state) G.state.satiety = Math.min(100, (G.state.satiety || 78) + 6); } catch (e) {}
        say([
          { name: '旁白', text: '拉开遮光帘钻进 A2 号舱，舱壁是温润的米白色，小灯把枕头照成一团暖黄。圆窗外的云慢慢飘过去。' },
          { name: '小方', text: '（只有一张床那么宽，却刚好装得下一整晚安静。）', role: 'thought' }
        ]);
      });
      spot(def, 'capsule_window', 0, -3.4, 2.2, '站在云海观景窗前看云', function () {
        say([
          { name: '旁白', text: '整面窗都是翻涌的云海，远处露出康岛的灯塔尖和一线深蓝的海。' },
          { name: '小方', text: '（像睡在云的旁边。）', role: 'thought' }
        ]);
      });
      spot(def, 'capsule_front', 3.2, 3.3, 2.2, '在前台问问胶囊舱', function () {
        say([
          { name: '值班店员', text: '欢迎入住云端胶囊！六间舱按小时或过夜都行，行李柜在右边，观景窗 24 小时开放。' },
          { name: '小方', text: '（比想象中干净。）', role: 'thought' }
        ]);
      });
      spot(def, 'capsule_locker', 3.0, -0.3, 2.0, '打开行李柜放包', function () {
        say([{ name: '旁白', text: '刷一下手环，行李柜"嗒"地弹开，里面有一双干净拖鞋和一瓶水。' }]);
      });
      spot(def, 'exit', 0, 3.9, 1.8, '走出胶囊 · 回到康岛酒店南广场', 'exit');
    }
  });

  /* ============================================================
   * 8) haojieduo  好且多超市 · 学城店（R88 补齐 canon：24 小时社区大型超市）
   *    canon：饮料 / 水果 / 粮油 / 冷藏 / 调味 / 汤料 / 零食 / 宠物用品区 + 收银台扫描枪
   *    （71 章三姐弟乘空铁来采购、76 章爸爸深夜来买宠物羊奶粉）
   *    购物流程：货架按 E 把真实商品放进购物篮 → 收银台按 E 扫码结算（真扣方币 + 真入背包 + 小票）
   * ============================================================ */
  var HJD = { cart: [] };
  I.defs.push({
    id: 'haojieduo', name: '好且多超市 · 学城店（24 小时）',
    w: 16, d: 12, h: 4.0, origin: { x: 11500, z: 8600 },
    entry: { x: 0, z: 4.6, y: 0.1, ry: Math.PI },
    exitPos: { x: 498.8, z: -428, y: 0.32, ry: Math.PI / 2 },
    spots: [],
    build: function (g, def) {
      var W = 16, D = 12, H = 4.0;
      shell(g, W, D, H, {
        floorMap: 'haojieduo', floorBase: '#d9d3c4', floorLine: '#bfb8a6', floorRep: 10, floorStain: 1,
        wall: 0xf1eee4, ceil: 0xe9e6dc, skirt: 0x2e8b57, wain: 0xdce8dc, wainCap: 0x2e8b57,
        doorW: 2.4, doorH: 2.3, lamp: 0xfff4e0, lampZ: 0
      });
      var green = std(0x2e8b57, 0.62), greenD = std(0x1f6b45, 0.6), orange = std(0xee8a2a, 0.55),
        shelfM = std(0xe8e4d8, 0.72), shelfD = std(0x3a4a52, 0.6), woodM = std(0xb58756, 0.74),
        white = std(0xf7f8f4, 0.7);
      var lightStrip = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, toneMapped: false });
      var redGlow = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false });
      var PM = [0xd94f3d, 0x2f8fc4, 0xe8b23a, 0x4fa56a, 0xe07fb0, 0x7a6bd0, 0xf28c28, 0x39a7a0, 0xf2efe6, 0x8a5a3c].map(function (c) { return std(c, 0.55); });
      // 单面招牌：从背面看直接不渲染（避免隔着货架看到镜像字）
      function hsign() { var m = sign.apply(null, arguments); if (m) { m.material.side = THREE.FrontSide; m.material.transparent = false; m.material.needsUpdate = true; } return m; }
      // 双面货架（沿 z 方向）：底座 + 中背板 + 3 层双面商品 + 绿色顶眉 + 分区牌（端头 + 两侧过道各一块）
      function gondola(cx, cz, len, label, seed) {
        bx(g, 1.2, 0.5, len, cx, 0.25, cz, shelfD, true);
        bx(g, 0.08, 1.9, len, cx, 1.45, cz, shelfM, true);
        for (var s = 0; s < 3; s++) {
          var sy = 0.62 + s * 0.58;
          bx(g, 1.26, 0.05, len, cx, sy, cz, shelfM, false);
          for (var side = -1; side <= 1; side += 2) {
            var n = Math.floor(len / 0.42);
            for (var i = 0; i < n; i++) {
              var pz = cz - len / 2 + 0.24 + i * 0.42;
              bx(g, 0.22, 0.34, 0.3, cx + side * 0.42, sy + 0.2, pz, PM[(i * 7 + s * 3 + seed + (side > 0 ? 1 : 0)) % PM.length], false);
            }
          }
        }
        bx(g, 1.3, 0.08, len, cx, 2.44, cz, green, true);
        hsign(g, label, cx, 2.44, cz + len / 2 + 0.06, 0, Math.min(len * 0.56, 2.5), 0.34, { bg: '#1f6b45', fg: '#fff7e4', tw: 512, th: 64, size: 40 });
        hsign(g, label, cx + 0.68, 2.14, cz, Math.PI / 2, Math.min(len * 0.52, 2.3), 0.28, { bg: '#1f6b45', fg: '#fff7e4', tw: 512, th: 64, size: 40 });
        hsign(g, label, cx - 0.68, 2.14, cz, -Math.PI / 2, Math.min(len * 0.52, 2.3), 0.28, { bg: '#1f6b45', fg: '#fff7e4', tw: 512, th: 64, size: 40 });
        coll(cx, cz, 1.7, len + 0.2, 0, 2.5, 'hjd_shelf');
      }
      // ① 饮料货架（左中）
      gondola(-5.2, -2.2, 4.6, '饮料 · 汽水 · 椰子水', 0);
      // ② 零食 · 汤料货架（左前）
      gondola(-5.2, 2.7, 2.6, '零食 · 汤料', 3);
      // ③ 宠物用品区（东墙前段，入口右手边显眼处）：羊奶粉罐 / 猫粮袋 / 猫砂 / 驱虫滴剂
      bx(g, 0.5, 2.0, 3.2, 7.55, 1.0, 3.0, shelfM, true);
      for (var ps = 0; ps < 3; ps++) {
        var psy = 0.5 + ps * 0.55;
        bx(g, 0.62, 0.05, 3.2, 7.5, psy, 3.0, shelfD, false);
        for (var pi = 0; pi < 5; pi++) bx(g, 0.26, 0.36, 0.34, 7.32, psy + 0.21, 1.76 + pi * 0.62, PM[(pi * 3 + ps + 2) % PM.length], false);
      }
      bx(g, 0.5, 0.62, 0.42, 7.0, 0.31, 4.95, std(0xe9c25a, 0.5), true);      // 羊奶粉大罐堆头
      bx(g, 0.36, 0.5, 0.34, 7.0, 0.87, 4.95, std(0xf2d27a, 0.5), false);
      bx(g, 0.7, 0.46, 0.5, 7.25, 0.23, 5.3, std(0x3f7a4c, 0.75), false);     // 猫粮袋（靠墙角）
      hsign(g, '宠物用品区', 7.26, 2.3, 3.0, -Math.PI / 2, 2.4, 0.4, { bg: '#c2571f', fg: '#fff7e6', tw: 512, th: 80, size: 44 });
      coll(7.5, 3.0, 0.9, 3.4, 0, 2.1, 'hjd_petwall');
      coll(7.0, 4.95, 1.0, 0.9, 0, 1.1, 'hjd_petstack');
      // ④ 冷藏柜 ×3（北墙）：暗色内衬 + 冷光灯带 + 3 层鲜奶/酸奶
      for (var fi = 0; fi < 3; fi++) {
        var fx = -1.2 + fi * 2.3;
        bx(g, 2.1, 2.15, 0.85, fx, 1.075, -5.5, std(0xdfe6e8, 0.5), true);
        bx(g, 1.86, 1.5, 0.06, fx, 1.1, -5.06, std(0x1d2b33, 0.35), false);
        bx(g, 1.86, 0.07, 0.07, fx, 1.86, -5.03, lightStrip, false);
        for (var fs = 0; fs < 3; fs++) {
          var fsy = 0.55 + fs * 0.44;
          bx(g, 1.8, 0.04, 0.24, fx, fsy, -5.02, std(0xcfd8dc, 0.5), false);
          for (var fj = 0; fj < 4; fj++) bx(g, 0.3, 0.32, 0.22, fx - 0.66 + fj * 0.44, fsy + 0.2, -4.94, PM[(fi * 3 + fj + fs + 1) % PM.length], false);
        }
      }
      hsign(g, '冷藏 · 鲜奶 · 酸奶', 1.1, 2.5, -5.06, 0, 4.6, 0.42, { bg: '#1b6fa8', fg: '#eef9ff', tw: 768, th: 80, size: 44 });
      coll(1.1, -5.45, 7.0, 1.1, 0, 2.2, 'hjd_cold');
      // ⑤ 粮油区（右后）：托盘 + 方岛大米袋 + 食用油
      bx(g, 1.9, 0.14, 1.5, 4.9, 0.07, -3.3, woodM, true);
      for (var ri = 0; ri < 2; ri++) for (var rj = 0; rj < 2; rj++) {
        bx(g, 0.82, 0.42, 0.62, 4.5 + ri * 0.86, 0.35, -3.62 + rj * 0.68, std(0xf2ead6, 0.8), false);
        bx(g, 0.5, 0.08, 0.2, 4.5 + ri * 0.86, 0.58, -3.62 + rj * 0.68, std(0xc23b2e, 0.6), false);
      }
      bx(g, 0.82, 0.42, 0.62, 4.9, 0.77, -3.28, std(0xf2ead6, 0.8), true);
      bx(g, 0.5, 0.08, 0.2, 4.9, 1.0, -3.28, std(0xc23b2e, 0.6), false);
      for (var oi = 0; oi < 3; oi++) cyl(g, 0.11, 0.11, 0.42, 5.92, 0.35, -3.7 + oi * 0.34, std(0xe9b23c, 0.45), 10);
      hsign(g, '粮油 · 方岛大米 · 食用油', 4.9, 1.95, -3.3, 0, 3.2, 0.36, { bg: '#8a5a1f', fg: '#fff6df', tw: 640, th: 80, size: 40 });
      coll(4.9, -3.3, 2.4, 1.8, 0, 1.0, 'hjd_grain');
      // ⑥ 调味 · 汤料（东墙货架）
      bx(g, 0.5, 2.0, 3.8, 7.55, 1.0, -2.5, shelfM, true);
      for (var ts = 0; ts < 3; ts++) {
        var tsy = 0.5 + ts * 0.55;
        bx(g, 0.62, 0.05, 3.8, 7.5, tsy, -2.5, shelfD, false);
        for (var ti = 0; ti < 6; ti++) bx(g, 0.26, 0.34, 0.3, 7.32, tsy + 0.2, -4.1 + ti * 0.62, PM[(ti * 5 + ts * 2 + 4) % PM.length], false);
      }
      hsign(g, '调味 · 汤料', 7.26, 2.3, -2.5, -Math.PI / 2, 2.6, 0.4, { bg: '#b5462c', fg: '#fff6e8', tw: 512, th: 80, size: 44 });
      coll(7.5, -2.5, 0.9, 4.0, 0, 2.1, 'hjd_condiment');
      // ⑦ 水果摊（右中）：木台 + 4 格水果
      bx(g, 2.6, 0.72, 1.3, 4.7, 0.36, 0.5, woodM, true);
      bx(g, 2.8, 0.08, 1.5, 4.7, 0.78, 0.5, std(0x3d8a52, 0.6), false);
      var FR = [std(0xd8362a, 0.45), std(0xf08a24, 0.45), std(0x8fc23a, 0.45), std(0x7a3fa0, 0.45)];
      for (var ci = 0; ci < 4; ci++) {
        bx(g, 0.52, 0.2, 1.2, 3.72 + ci * 0.66, 0.92, 0.5, std(0xc9a26a, 0.8), false);
        for (var fk = 0; fk < 4; fk++) sph(g, 0.13, 3.72 + ci * 0.66 + (fk % 2 ? 0.12 : -0.12), 1.07, 0.14 + fk * 0.24, FR[ci]);
      }
      bx(g, 0.06, 0.98, 0.06, 3.5, 1.27, 1.2, woodM, false); bx(g, 0.06, 0.98, 0.06, 5.9, 1.27, 1.2, woodM, false);
      hsign(g, '水果 · 当季鲜果', 4.7, 1.75, 1.2, 0, 2.8, 0.36, { bg: '#2e7d4f', fg: '#fff9e8', tw: 640, th: 80, size: 42 });
      coll(4.7, 0.5, 2.9, 1.5, 0, 0.95, 'hjd_fruit');
      // ⑧ 收银台（右前）：柜体 + 传送带 + 收银机 + 亮着的扫码枪 + 收银员
      bx(g, 3.6, 1.0, 0.9, 3.7, 0.5, 3.5, std(0xf0ede2, 0.7), true);
      bx(g, 3.72, 0.1, 0.98, 3.7, 1.02, 3.5, green, false);
      bx(g, 2.0, 0.05, 0.42, 3.2, 1.1, 3.44, std(0x2b3238, 0.5), false);
      bx(g, 0.34, 0.42, 0.32, 4.75, 1.28, 3.5, std(0x22282e, 0.5), false);
      bx(g, 0.3, 0.24, 0.04, 4.75, 1.42, 3.66, new THREE.MeshBasicMaterial({ color: 0x63d4f0, toneMapped: false }), false);
      bx(g, 0.08, 0.16, 0.1, 4.3, 1.2, 3.62, std(0x1d2429, 0.5), false);
      bx(g, 0.05, 0.05, 0.05, 4.3, 1.25, 3.68, redGlow, false);
      hsign(g, '收银台 · 扫码 / 刷手环', 3.7, 1.95, 3.02, Math.PI, 2.9, 0.4, { bg: '#1f6b45', fg: '#fff7e4', tw: 640, th: 80, size: 42 });
      person(g, 4.3, 0, 4.4, Math.PI, { body: 0x2a7fc4, outfit: 0x2e8b57, style: 'uniform' });
      coll(3.7, 3.5, 3.7, 1.0, 0, 1.1, 'hjd_checkout');
      // ⑨ 入口购物篮堆 + 吊旗 + 店员/顾客
      for (var bk = 0; bk < 5; bk++) {
        bx(g, 0.5, 0.06, 0.36, 2.0, 0.14 + bk * 0.09, 5.3, std(0xd94f3d, 0.6), false);
        bx(g, 0.04, 0.26, 0.04, 1.78, 0.26 + bk * 0.09, 5.14, std(0xc23b2e, 0.6), false);
        bx(g, 0.04, 0.26, 0.04, 2.22, 0.26 + bk * 0.09, 5.14, std(0xc23b2e, 0.6), false);
      }
      coll(2.0, 5.3, 0.7, 0.5, 0, 0.7, 'hjd_basket');
      hsign(g, '好且多超市 · 天天好价 · 24 小时营业', 0, 3.1, 5.86, Math.PI, 6.4, 0.56, { bg: '#1f6b45', fg: '#fff7e4', tw: 1024, th: 96, size: 48 });
      person(g, -3.5, 0, 3.5, -Math.PI / 2, { body: 0x2fbce8, outfit: 0x2e8b57, style: 'uniform' });   // 理货员（零食货架旁）
      person(g, -2.7, 0, -4.1, Math.PI, { body: 0x40c6ee, outfit: 0xe8dcc0, style: 'casual' });         // 顾客看冷柜（靠西端，不挡主通道视线）
      ceilLamps(g, W, D, H, 0xfff6e6, 1.2);
      ceilLamps(g, W, D, H, 0xfff6e6, -3.4);
      addLight(g, 0, 3.2, 1.5, 0xfff4e0, 0.9, 18);
      addLight(g, -4.6, 3.0, -2.5, 0xfff2dc, 0.6, 14);
      addLight(g, 4.4, 3.0, -2.0, 0xfff2dc, 0.6, 14);
      addLight(g, 1.1, 2.0, -4.4, 0xcfe8ff, 0.5, 10);

      // ---------- 交互：真拿货 → 真结账 ----------
      function addToBasket(id) {
        var d = XF.data && XF.data.items && XF.data.items[id];
        if (!d) return;
        if (HJD.cart.length >= 12) { toast('购物篮满了（12 件），先去收银台结账吧'); return; }
        HJD.cart.push(id);
        var tot = 0; HJD.cart.forEach(function (x) { tot += ((XF.data.items[x] || {}).price || 0); });
        toast('放进购物篮：<b>' + d.name + '</b> ¥' + d.price + '（篮内 ' + HJD.cart.length + ' 件 · 合计 ' + tot + ' 方币）', true);
      }
      spot(def, 'hjd_drinks', -3.9, -2.2, 2.2, '饮料区 · 拿一瓶方岛汽水（¥4）', function () { addToBasket('soda'); });
      spot(def, 'hjd_snacks', -3.9, 2.7, 2.2, '零食 · 汤料区 · 拿一包海盐薯片（¥6）', function () { addToBasket('chips'); });
      spot(def, 'hjd_cold', 1.1, -4.4, 2.3, '冷藏柜 · 拿一盒鲜牛奶（¥6）', function () { addToBasket('milk'); });
      spot(def, 'hjd_grain', 4.9, -2.0, 2.2, '粮油区 · 扛一袋方岛大米（¥22）', function () { addToBasket('rice'); });
      spot(def, 'hjd_condiment', 6.4, -2.5, 2.2, '调味 · 汤料区 · 拿一包老火汤料（¥9）', function () { addToBasket('soupbase'); });
      spot(def, 'hjd_fruit', 4.7, 1.9, 2.2, '水果区 · 挑两个红富士苹果（¥3/个）', function () { addToBasket('apple'); addToBasket('apple'); });
      spot(def, 'hjd_pet', 6.3, 3.0, 2.2, '宠物用品区 · 买一罐宠物羊奶粉（¥28）', function () { addToBasket('petmilk'); });
      spot(def, 'hjd_checkout', 3.7, 2.5, 2.0, '收银台 · 结账（扫码枪嘀一声）', function () {
        var G = XF.game;
        if (!HJD.cart.length) {
          say([{ name: '收银员', text: '欢迎光临好且多！购物篮是空的——饮料、水果、冷藏、粮油、调味汤料、零食和宠物用品区都在里面，挑好了再过来扫码。' }]);
          return;
        }
        var agg = {}, tot = 0;
        HJD.cart.forEach(function (id) { agg[id] = (agg[id] || 0) + 1; var d = XF.data.items[id]; if (d) tot += d.price || 0; });
        if (G.state.money < tot) { toast('方币不够：合计 ' + tot + ' 方币，还差 ' + (tot - G.state.money) + ' 方币'); say([{ name: '收银员', text: '一共 ' + tot + ' 方币，您这边余额不够，先把不急的放回货架吧。' }]); return; }
        var STACK = ['食物', '零食', '饮料', '食材', '猫用品', '杂物', '关键', '零件', '电子', '日用品', '文具', '书'];
        var needNew = 0;
        Object.keys(agg).forEach(function (id) { var d = XF.data.items[id]; if (d && !G.hasItem(id) && STACK.indexOf(d.kind) < 0) needNew += agg[id]; });
        if (G.bagTotal() + needNew > G.bagCap()) { toast('背包快满了（' + G.bagTotal() + '/' + G.bagCap() + '），先清理一下背包再来结账'); return; }
        if (!G.spend(tot)) { toast('方币不够：合计 ' + tot + ' 方币'); return; }
        var lines = [], refund = 0;
        Object.keys(agg).forEach(function (id) {
          var d = XF.data.items[id]; if (!d) return;
          for (var i = 0; i < agg[id]; i++) { if (!G.addItem(id, 1)) refund += d.price || 0; }
          lines.push(d.name + ' ×' + agg[id] + '  ¥' + (d.price || 0) * agg[id]);
        });
        if (refund > 0) G.addMoney(refund, '退款');
        HJD.cart = [];
        G.setFlag('hjd_bought', true);
        var out = [{ name: '收银员', text: '扫码枪嘀嘀嘀——一共 ' + tot + ' 方币，已经扣好了。' }];
        lines.forEach(function (l) { out.push({ name: '小票', text: l }); });
        out.push({ name: '旁白', text: '「好且多超市 · 24 小时」的小票从机器里吐出来，商品已经放进背包。' });
        say(out);
        toast('结账完成：' + tot + ' 方币 · 商品已放进背包', true);
      });
      spot(def, 'hjd_exit', 0, 5.0, 1.8, '走出好且多超市 · 回学城大道', function () {
        if (HJD.cart.length) { HJD.cart = []; toast('购物篮里的商品放回了货架'); }
        I.exit();
      });
    }
  });

  /* ---- R88：好且多超市 · 学城店 外观（学城大道西侧 486,-428，面朝东 +x，临街玻璃橱窗 + 门厅雨棚 + 屋顶大招牌） ---- */
  var hjdExtBuilt = false;
  function buildHaojieduoExterior(scene) {
    if (hjdExtBuilt || !scene || !XF.world.Builder || !XF.world.glass) return;
    hjdExtBuilt = true;
    var cx = 486, cz = -428, W = 18, D = 14, H = 10, gy = 0;
    try { if (XF.world.city && XF.world.city.groundHeight) gy = XF.world.city.groundHeight(cx, cz) || 0; } catch (e) { gy = 0; }
    var G0 = new THREE.Group(); G0.name = 'r88_haojieduo'; scene.add(G0);
    var gl = XF.world.glass.mat('pane');
    var wWall = std(0xe9e2d0, 0.88), wWall2 = std(0xdcd5c2, 0.9), green = std(0x2e8b57, 0.62), greenD = std(0x1f6b45, 0.6),
      orange = std(0xee8a2a, 0.55), frame = std(0x2f3a42, 0.55), roof = std(0x6d7a80, 0.8), dark = std(0x22303a, 0.3, 0.1),
      stone = std(0xbdb5a4, 0.9), grey = std(0x9aa4aa, 0.6);
    var bWall = new XF.world.Builder(), bWall2 = new XF.world.Builder(), bGreen = new XF.world.Builder(), bOrange = new XF.world.Builder(),
      bFrame = new XF.world.Builder(), bGlass = new XF.world.Builder(), bDark = new XF.world.Builder(), bRoof = new XF.world.Builder(),
      bStone = new XF.world.Builder(), bGrey = new XF.world.Builder(), bGlow = new XF.world.Builder();
    var baseY = gy + 0.18, xf = cx + W / 2;
    // 台基 + 主体 + 绿色腰线 + 檐口 + 屋顶
    bStone.box(W + 1.4, 0.4, D + 1.4, cx, gy + 0.18, cz);
    bWall.box(W, H, D, cx, baseY + H / 2, cz);
    bGreen.box(W + 0.36, 0.92, D + 0.36, cx, baseY + 5.05, cz);
    bOrange.box(W + 0.42, 0.2, D + 0.42, cx, baseY + 5.62, cz);
    bGreen.box(0.62, 5.1, 0.62, xf + 0.06, baseY + 2.55, cz - 7.05);
    bGreen.box(0.62, 5.1, 0.62, xf + 0.06, baseY + 2.55, cz + 7.05);
    bWall2.box(W + 0.3, 0.5, D + 0.3, cx, baseY + H - 0.2, cz);
    bRoof.box(W - 1.0, 0.14, D - 1.0, cx, baseY + H + 0.3, cz);
    bGrey.box(2.2, 0.9, 1.6, cx - 4.5, baseY + H + 0.85, cz - 3.5);
    bGrey.box(2.6, 0.16, 2.0, cx - 4.5, baseY + H + 0.4, cz - 3.5);
    bGrey.box(2.2, 0.9, 1.6, cx + 3.2, baseY + H + 0.85, cz + 2.4);
    // 东立面 1F 橱窗（门洞两侧各一块）+ 2F 窗带
    function shopGlass(z, w) {
      bDark.box(0.04, 2.9, w, xf - 0.02, baseY + 1.95, z);
      bGlass.box(0.09, 2.9, w, xf + 0.02, baseY + 1.95, z);
      bFrame.box(0.2, 0.14, w + 0.2, xf + 0.05, baseY + 0.48, z);
      bFrame.box(0.2, 0.14, w + 0.2, xf + 0.05, baseY + 3.42, z);
      bFrame.box(0.2, 3.0, 0.14, xf + 0.05, baseY + 1.95, z - w / 2);
      bFrame.box(0.2, 3.0, 0.14, xf + 0.05, baseY + 1.95, z + w / 2);
      bFrame.box(0.16, 2.9, 0.1, xf + 0.05, baseY + 1.95, z);
    }
    shopGlass(cz - 3.4, 4.6);
    shopGlass(cz + 3.4, 4.6);
    // 橱窗内的暖光货架剪影（透过玻璃看到亮着的店堂）
    bGlow.box(0.06, 0.5, 4.2, xf - 0.12, baseY + 2.3, cz - 3.4);
    bGlow.box(0.06, 0.5, 4.2, xf - 0.12, baseY + 2.3, cz + 3.4);
    bGlow.box(0.06, 0.36, 4.2, xf - 0.12, baseY + 1.3, cz - 3.4);
    bGlow.box(0.06, 0.36, 4.2, xf - 0.12, baseY + 1.3, cz + 3.4);
    // 2F 东立面窗带
    for (var wi = 0; wi < 5; wi++) {
      var wz = cz - 5.2 + wi * 2.6;
      bDark.box(0.04, 1.7, 1.9, xf - 0.02, baseY + 7.3, wz);
      bGlass.box(0.08, 1.7, 1.9, xf + 0.02, baseY + 7.3, wz);
      bFrame.box(0.16, 0.12, 2.06, xf + 0.04, baseY + 6.42, wz);
      bFrame.box(0.16, 0.12, 2.06, xf + 0.04, baseY + 8.18, wz);
      bFrame.box(0.16, 1.76, 0.1, xf + 0.04, baseY + 7.3, wz - 0.98);
      bFrame.box(0.16, 1.76, 0.1, xf + 0.04, baseY + 7.3, wz + 0.98);
    }
    // 入口玻璃双开门（z = cz）
    bDark.box(0.04, 2.6, 2.9, xf - 0.02, baseY + 1.3, cz);
    bGlass.box(0.08, 2.6, 2.7, xf + 0.04, baseY + 1.3, cz);
    bFrame.box(0.2, 2.76, 0.16, xf + 0.06, baseY + 1.38, cz - 1.45);
    bFrame.box(0.2, 2.76, 0.16, xf + 0.06, baseY + 1.38, cz + 1.45);
    bFrame.box(0.2, 0.16, 3.06, xf + 0.06, baseY + 2.74, cz);
    bFrame.box(0.14, 2.6, 0.08, xf + 0.08, baseY + 1.3, cz);
    bFrame.box(0.08, 0.6, 0.08, xf + 0.16, baseY + 1.15, cz - 0.22);
    bFrame.box(0.08, 0.6, 0.08, xf + 0.16, baseY + 1.15, cz + 0.22);
    // 入口雨棚 + 两根立柱（带碰撞）
    bGreen.box(3.6, 0.3, 7.4, xf + 1.75, baseY + 4.05, cz);
    bOrange.box(3.7, 0.12, 7.5, xf + 1.75, baseY + 3.86, cz);
    [cz - 3.3, cz + 3.3].forEach(function (pz) {
      bFrame.box(0.3, 3.9, 0.3, xf + 3.35, baseY + 1.95, pz);
      if (XF.world.addBox) XF.world.addBox(xf + 3.35, pz, 0.46, 0.46, gy - 0.5, baseY + 4.2, 'hjd_col');
    });
    bGlow.box(2.6, 0.08, 5.6, xf + 1.7, baseY + 3.78, cz);
    // 屋顶大招牌 + 背板 + 24H 副招牌
    bGreen.box(0.34, 2.3, 12.6, xf - 0.1, baseY + H + 1.25, cz);
    sign(G0, '好且多超市', xf + 0.14, baseY + H + 1.25, cz, Math.PI / 2, 12.0, 2.0, { tw: 1024, th: 168, bg: '#1f6b45', fg: '#fff7e4', size: 104 });
    sign(G0, '24H 便利 · 生鲜水果 · 粮油调味 · 宠物用品', xf + 0.24, baseY + 4.95, cz, Math.PI / 2, 10.6, 0.62, { tw: 1280, th: 96, bg: '#ee8a2a', fg: '#fffdf4', size: 52 });
    // 侧面（南墙）小招牌
    sign(G0, '好且多 · 学城店', cx, baseY + 5.05, cz + D / 2 + 0.22, 0, 6.4, 0.8, { tw: 768, th: 96, bg: '#1f6b45', fg: '#fff7e4', size: 56 });
    // 门前铺装广场 pad + 花箱 ×2 + 自行车架
    if (XF.world.addPad) XF.world.addPad(xf + 0.2, xf + 6.6, cz - 8.4, cz + 8.4, gy + 0.18, 'hjd_plaza');
    [cz - 6.2, cz + 6.2].forEach(function (pz) {
      bStone.box(1.3, 0.5, 2.6, xf + 5.6, gy + 0.43, pz);
      bGreen.box(1.1, 0.36, 2.4, xf + 5.6, gy + 0.86, pz);
      if (XF.world.addBox) XF.world.addBox(xf + 5.6, pz, 1.3, 2.6, gy - 0.5, gy + 1.05, 'hjd_planter');
    });
    bFrame.box(0.08, 0.86, 2.8, xf + 2.4, gy + 0.61, cz - 7.2);
    bFrame.box(0.08, 0.86, 2.8, xf + 2.4, gy + 0.61, cz + 7.2);
    // 主体碰撞
    if (XF.world.addBox) XF.world.addBox(cx, cz, W, D, gy - 1, baseY + H + 2.6, 'haojieduo');
    var meshes = [
      [bWall.mesh(wWall, true, true)], [bWall2.mesh(wWall2, true, true)], [bGreen.mesh(green, true, true)], [bOrange.mesh(orange, true, true)],
      [bFrame.mesh(frame, true, true)], [bRoof.mesh(roof, true, true)], [bStone.mesh(stone, true, true)], [bGrey.mesh(grey, true, true)],
      [bGlow.mesh(new THREE.MeshBasicMaterial({ color: 0xfff2cf, toneMapped: false }), false, false)],
      [bGlass.mesh(gl, false, false)], [bDark.mesh(dark, false, false)]
    ];
    meshes.forEach(function (arr) { arr[0].userData.noCull = true; G0.add(arr[0]); });
    G0.traverse(function (o) { o.userData.noCull = true; });
  }

  /* ---- 入口交互点：挂到 civic.js 四栋楼的正门前 ---- */
  var ENTRIES = [
    { id: 'r72_civic_door', x: -292, z: 711.8, r: 3.4, label: '进入 · 方岛市民服务中心（政务大厅）', room: 'r72_civic_hall' },
    { id: 'r72_factory_door', x: 1105, z: -663.2, r: 3.6, label: '进入 · 方岛食品厂（参观走廊与门市部）', room: 'r72_factory' },
    { id: 'r72_market_door', x: 60, z: 526.2, r: 3.6, label: '走进 · 老街菜市场', room: 'r72_market' },
    { id: 'r72_hotel_door', x: 363, z: 689.6, r: 3.8, label: '进入 · 方岛大饭店（中餐大厅）', room: 'r72_hotel_big' },
    { id: 'r72_tingyu_door', x: -705, z: 1007.4, r: 3.2, label: '走进 · 听雨巷（爷爷的象棋局）', room: 'r72_tingyu' },
    { id: 'haojieduo_door', x: 498.8, z: -428, r: 3.2, label: '进入 · 好且多超市（24 小时）', room: 'haojieduo' }
  ];
  var attached = false;
  function attach() {
    if (attached) return;
    var G = XF.game, L = I.list;
    if (!G || !G.registerInteractable) return;
    if (!L || !L.classroom || !L.mall_1f) return; // 等 buildAll 完成
    attached = true;
    try { buildHaojieduoExterior(XF.engine && XF.engine.scene); } catch (eHJ) { }
    // civic.js 原 0.56m 台基高出一步台阶容差（0.51m），补两级过渡垫让玩家能顺着台阶走上去
    if (XF.world.addPad) {
      XF.world.addPad(-309, -275, 713.0, 715.4, 0.28, 'r72_step');
      XF.world.addPad(350, 376, 690.6, 692.6, 0.28, 'r72_step');
    }
    ENTRIES.forEach(function (e) {
      if (!L[e.room] || G.getInteractable(e.id)) return;
      G.registerInteractable({
        id: e.id, x: e.x, z: e.z, r: e.r, label: e.label,
        action: function () { I.enter(e.room); }
      });
    });
  }
  XF.world.r72Civic = {
    list: ['r72_civic_hall', 'r72_factory', 'r72_market', 'r72_hotel_big', 'r72_tingyu'],
    entries: ENTRIES,
    attach: attach
  };
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function () {
      if (attached) return;
      if (!(XF.world && XF.world.city && XF.world.city.ready)) return;
      if (XF.game && XF.game.mode && XF.game.mode !== 'play' && XF.game.mode !== 'explore') return;
      if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return;
      if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return;
      attach();
    });
  } else {
    attach();
  }
})();
