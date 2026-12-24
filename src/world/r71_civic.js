/* r71_civic.js —— R71 SSS 级公共室内（手工重建、可进可互动、与既有场景连通）
 *   1) r71_school_corridor  方岛学院 · 博学楼二层走廊（五（3）班 / 实验楼 / 图书馆 / 食堂 / 一层门厅 全连通）
 *   2) r71_police_hq        方岛警察总局 · 一楼接警大厅（110 接警台 / 警情大屏 / 户籍出入境 / 荣誉墙 / 反诈宣传）
 *   3) r71_fire_station     方岛消防站 · 车库与值班大厅（两台消防车 / 装备架 / 值班台 / 滑杆 / 模拟警铃）
 *   4) r71_city_library     方岛中心图书馆 · 一层大厅与二层自习阁楼（借还台 / 检索机 / 书架 / 儿童绘本 / 报刊 / 自习区 / 地方志）
 *   5) r71_youth_innov      方岛青少年创新中心 · 创客大厅（签到处 / 机器人擂台 / 3D 打印工坊 / 玻璃编程教室 / 航模展台 / 荣誉墙）
 *   6) r71_eco_hall         全息生态互动馆 · 序厅与生态展厅（检票闸机 / 全息穹顶 / 珊瑚礁生态缸 / 湿地微缩 / 四季生态墙 / 生态数据屏）
 * 约定：只使用 MeshStandardMaterial（envMap=null、metalness=0，金属/水面/玻璃除外），玻璃统一走 XF.world.glass；
 *       不建假远景、所有室内均为独立可走碰撞盒；入口交互点由 attach() 在首帧挂载（替换 realbld 兜底写字楼门）。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var I = XF.world.interiors;
  if (!I || !I.defs) return;

  // ---------- 材质与小工具（与 civic_int.js 同一套写法，独立实现） ----------
  function std(c, r, m, e) {
    return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.85 : r, metalness: m || 0, emissive: e || 0x000000 });
  }
  var M = {
    white: std(0xf6f7f4, 0.85), warm: std(0xf0ece0, 0.88), wood: std(0xb08a5e, 0.72), woodD: std(0x6f4f33, 0.78),
    steel: std(0xa8b4ba, 0.45, 0.35), dark: std(0x2a3138, 0.6), grey: std(0x8f9aa3, 0.6), black: std(0x14191e, 0.5),
    brass: std(0xc9a24a, 0.35, 0.55), green: std(0x4b7a3e, 0.9), leaf: std(0x5d9a50, 0.9), pot: std(0xb0694a, 0.8),
    red: std(0xc8342b, 0.62), blue: std(0x23518a, 0.62), yellow: std(0xe8b83a, 0.58), skin: std(0xe6c6a4, 0.85), hair: std(0x2b2620, 0.9)
  };
  function bx(g, w, h, d, x, y, z, mat, cast) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); if (cast) m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  }
  function cyl(g, rt, rb, h, x, y, z, mat, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb === undefined ? rt : rb, h, seg || 12), mat);
    m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m;
  }
  function coll(lx, lz, w, d, y0, y1, tag) {
    if (XF.world.addBox) XF.world.addBox(I.curOrigin.x + lx, I.curOrigin.z + lz, w, d, y0, y1, tag || 'r71');
  }
  function spot(def, id, lx, lz, r, label, action, opts) {
    opts = opts || {};
    def.spots.push({ id: id, x: I.curOrigin.x + lx, z: I.curOrigin.z + lz, y: opts.y, r: r, label: label, action: action, lx: lx, lz: lz });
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
  // 静态布景人（无 AI）
  function person(g, x, y, z, ry, opt) {
    opt = opt || {};
    var s = opt.s || 1;
    var grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry || 0; g.add(grp);
    var body = std(opt.body === undefined ? 0x9db4c8 : opt.body, 0.85);
    var pants = std(opt.pants === undefined ? 0x46525e : opt.pants, 0.9);
    var skin = std(opt.skin === undefined ? 0xe6c6a4 : opt.skin, 0.85);
    var hair = std(opt.hair === undefined ? 0x2b2620 : opt.hair, 0.9);
    bx(grp, 0.16 * s, 0.78 * s, 0.2 * s, -0.1 * s, 0.39 * s, 0, pants, true);
    bx(grp, 0.16 * s, 0.78 * s, 0.2 * s, 0.1 * s, 0.39 * s, 0, pants, true);
    bx(grp, 0.4 * s, 0.56 * s, 0.24 * s, 0, 1.06 * s, 0, body, true);
    bx(grp, 0.26 * s, 0.27 * s, 0.25 * s, 0, 1.48 * s, 0, skin, true);
    if (opt.cap) bx(grp, 0.3 * s, 0.09 * s, 0.29 * s, 0, 1.655 * s, 0, opt.capMat || std(0xf6f9fb, 0.8), false);
    else {
      bx(grp, 0.265 * s, 0.06 * s, 0.25 * s, 0, 1.625 * s, 0, hair, false);
      bx(grp, 0.265 * s, 0.16 * s, 0.055 * s, 0, 1.56 * s, -0.105 * s, hair, false);
    }
    if (opt.vest) { // 反光背心
      bx(grp, 0.43 * s, 0.34 * s, 0.27 * s, 0, 1.14 * s, 0, std(opt.vest, 0.7), false);
      bx(grp, 0.44 * s, 0.05 * s, 0.28 * s, 0, 1.1 * s, 0, std(0xdfe8ea, 0.6), false);
    }
    return grp;
  }
  // 地砖贴图（网格缝 + 轻微色差/污渍）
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

  /* 房间外壳：地板 / 天花 / 四面墙 / 可选南墙门洞 + 玻璃自动门 / 墙裙 / 踢脚 / 碰撞 / 吊顶灯
   * opt: {floor, wall, ceil, skirt, wain, wainCap, band, floorMap, floorBase, floorLine, floorRep, floorStain,
   *       doorW(0=无门), doorX, doorH, lamp, lampZ} */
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
    // 踢脚线
    var sk = std(opt.skirt === undefined ? 0xe2dcd0 : opt.skirt, 0.72);
    bx(g, w, 0.14, 0.06, 0, 0.07, -d / 2 + 0.03, sk, false);
    bx(g, 0.06, 0.14, d, -w / 2 + 0.03, 0.07, 0, sk, false);
    bx(g, 0.06, 0.14, d, w / 2 - 0.03, 0.07, 0, sk, false);
    if (doorW > 0.05) {
      if (lLen > 0.1) bx(g, lLen - 0.6, 0.14, 0.06, (-w / 2 + (doorX - doorW / 2)) / 2, 0.07, d / 2 - 0.03, sk, false);
      if (rLen > 0.1) bx(g, rLen - 0.6, 0.14, 0.06, (w / 2 + doorX + doorW / 2) / 2, 0.07, d / 2 - 0.03, sk, false);
    } else bx(g, w, 0.14, 0.06, 0, 0.07, d / 2 - 0.03, sk, false);
    // 墙裙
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
    // 碰撞
    coll(0, 0, w + 2, d + 2, -1.0, 0.02, 'r71_floor');
    coll(0, -d / 2 - 0.3, w + 1, 0.6, 0, h + 1, 'r71_wall');
    coll(-w / 2 - 0.3, 0, 0.6, d + 1, 0, h + 1, 'r71_wall');
    coll(w / 2 + 0.3, 0, 0.6, d + 1, 0, h + 1, 'r71_wall');
    if (doorW > 0.05) {
      if (lLen > 0.05) coll((-w / 2 - 0.3) + lLen / 2, d / 2 + 0.3, lLen, 0.6, 0, h + 1, 'r71_wall');
      if (rLen > 0.05) coll((w / 2 + 0.3) - rLen / 2, d / 2 + 0.3, rLen, 0.6, 0, h + 1, 'r71_wall');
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
      coll(doorX, d / 2 + 0.02, doorW, 0.16, 0, doorH, 'r71_door');
    } else {
      coll(0, d / 2 + 0.3, w + 1, 0.6, 0, h + 1, 'r71_wall');
    }
    ceilLamps(g, w, d, h, opt.lamp, opt.lampZ);
  }

  // ---------- 窗景贴图（贴墙窗扇，不是假远景：只作为室内窗洞的窗外画面） ----------
  var _viewCache = {};
  function viewTex(kind) {
    if (_viewCache[kind]) return _viewCache[kind];
    var c = document.createElement('canvas'); c.width = 512; c.height = 256; var x = c.getContext('2d');
    if (kind === 'yard') {
      var g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#8fc9ef'); g.addColorStop(0.62, '#d9eefb'); g.addColorStop(1, '#cfe6d2');
      x.fillStyle = g; x.fillRect(0, 0, 512, 256);
      x.fillStyle = 'rgba(255,255,255,0.88)';
      [[90, 48, 38], [120, 42, 30], [300, 70, 46], [340, 64, 32], [430, 40, 28]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], p[2], 0, 6.283); x.fill(); });
      x.fillStyle = '#d9c9a8'; x.fillRect(20, 128, 150, 70);
      x.fillStyle = '#b8a888'; x.fillRect(20, 122, 150, 8);
      for (var i = 0; i < 16; i++) { x.fillStyle = ['#4f8a4a', '#5f9a54', '#3f7a44'][i % 3]; x.beginPath(); x.arc(30 + i * 32, 152 + (i % 3) * 6, 22 + (i % 4) * 3, 0, 6.283); x.fill(); }
      x.fillStyle = '#c96a4a'; x.beginPath(); x.ellipse(256, 252, 238, 70, 0, Math.PI, 0); x.fill();
      x.fillStyle = '#6aa85a'; x.beginPath(); x.ellipse(256, 252, 176, 46, 0, Math.PI, 0); x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 2;
      for (var r = 0; r < 3; r++) { x.beginPath(); x.ellipse(256, 252, 204 + r * 14, 56 + r * 5, 0, Math.PI, 0); x.stroke(); }
      x.fillStyle = '#cfd6da'; x.fillRect(150, 108, 4, 100);
      x.fillStyle = '#e04a3a'; x.beginPath(); x.moveTo(154, 112); x.lineTo(196, 122); x.lineTo(154, 134); x.fill();
      x.fillStyle = '#7a828a'; x.fillRect(360, 150, 5, 60); x.fillStyle = '#f4f4f0'; x.fillRect(346, 140, 34, 22);
    } else if (kind === 'street') {
      var g2 = x.createLinearGradient(0, 0, 0, 256); g2.addColorStop(0, '#7fc0ea'); g2.addColorStop(0.7, '#d4ebfa'); g2.addColorStop(1, '#bcd0c8');
      x.fillStyle = g2; x.fillRect(0, 0, 512, 256);
      x.fillStyle = 'rgba(255,255,255,0.85)'; [[70, 50, 34], [100, 44, 26], [380, 60, 44], [420, 54, 30]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], p[2], 0, 6.283); x.fill(); });
      [[10, 110, 80, 110, '#cfd8de'], [95, 80, 70, 140, '#c2d2dc'], [175, 125, 90, 95, '#dcd4c4'], [275, 95, 70, 125, '#b8c8d4'], [355, 130, 80, 90, '#d8ccb8'], [445, 100, 70, 120, '#c6d4dc']].forEach(function (b) {
        x.fillStyle = b[4]; x.fillRect(b[0], b[1], b[2], b[3]);
        x.fillStyle = 'rgba(90,140,170,0.55)';
        for (var wy = b[1] + 10; wy < 215; wy += 22) for (var wx = b[0] + 8; wx < b[0] + b[2] - 8; wx += 18) x.fillRect(wx, wy, 10, 12);
      });
      for (var t = 0; t < 8; t++) { x.fillStyle = ['#4f8a4a', '#5f9a54'][t % 2]; x.beginPath(); x.arc(24 + t * 66, 212, 18 + (t % 3) * 4, 0, 6.283); x.fill(); x.fillStyle = '#8a6a4a'; x.fillRect(21 + t * 66, 220, 6, 26); }
      x.fillStyle = '#8a9098'; x.fillRect(0, 236, 512, 20);
    } else { // sea
      var g3 = x.createLinearGradient(0, 0, 0, 256); g3.addColorStop(0, '#6fb8e8'); g3.addColorStop(0.55, '#cfe9f8'); g3.addColorStop(0.56, '#3fa8c4'); g3.addColorStop(1, '#2f7fa8');
      x.fillStyle = g3; x.fillRect(0, 0, 512, 256);
      x.fillStyle = 'rgba(255,255,255,0.88)'; [[80, 54, 36], [116, 48, 28], [360, 66, 44], [400, 58, 30]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], p[2], 0, 6.283); x.fill(); });
      x.fillStyle = 'rgba(255,255,255,0.45)';
      for (var s = 0; s < 26; s++) x.fillRect((s * 53) % 500, 152 + (s * 37) % 96, 26 + (s % 4) * 8, 3);
      for (var p2 = 0; p2 < 3; p2++) { x.fillStyle = '#8a6a4a'; x.fillRect(60 + p2 * 190, 130, 8, 112); x.fillStyle = '#3d9a56'; [[-1, 0], [1, 0], [0, -1], [-1, 1], [1, 1]].forEach(function (d) { x.beginPath(); x.ellipse(64 + p2 * 190 + d[0] * 22, 128 + d[1] * 12, 26, 9, d[1] ? 0.6 * d[0] : 0, 0, 6.283); x.fill(); }); }
    }
    var tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4; _viewCache[kind] = tex; return tex;
  }
  function windowPanel(g, x, y, z, w, h, ry, kind) {
    var fr = std(0xd8dde0, 0.5, 0.2);
    var grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry || 0; g.add(grp);
    var pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: viewTex(kind), toneMapped: false }));
    pane.position.z = 0.014; grp.add(pane);
    var f = 0.1;
    bx(grp, w + f * 2, f, 0.1, 0, h / 2 + f / 2, 0.02, fr, false);
    bx(grp, w + f * 2, f, 0.14, 0, -h / 2 - f / 2, 0.03, fr, false);
    bx(grp, f, h + f, 0.1, -w / 2 - f / 2, 0, 0.02, fr, false);
    bx(grp, f, h + f, 0.1, w / 2 + f / 2, 0, 0.02, fr, false);
    bx(grp, 0.06, h, 0.08, 0, 0, 0.03, fr, false);
    bx(grp, w, 0.05, 0.08, 0, 0, 0.03, fr, false);
    return grp;
  }

  // 五角星（平面图形，朝 +Z）
  function starGeo(R, r) {
    var s = new THREE.Shape();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rad = (i % 2 === 0) ? R : r;
      var px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) s.moveTo(px, py); else s.lineTo(px, py);
    }
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }
  function star(g, x, y, z, R, mat) {
    var m = new THREE.Mesh(starGeo(R, R * 0.42), mat); m.position.set(x, y, z); g.add(m); return m;
  }
  // 墙上深色门洞（楼梯间 / 连廊 视觉）
  function archDoor(g, x, z, ry, text, sub, col) {
    var grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry || 0; g.add(grp);
    bx(grp, 1.72, 2.52, 0.06, 0, 1.26, 0.03, std(0x1e2c32, 0.88), false);
    bx(grp, 1.98, 0.14, 0.16, 0, 2.58, 0.08, M.woodD, false);
    bx(grp, 0.14, 2.58, 0.16, -0.98, 1.29, 0.08, M.woodD, false);
    bx(grp, 0.14, 2.58, 0.16, 0.98, 1.29, 0.08, M.woodD, false);
    bx(grp, 1.44, 0.1, 0.36, 0, 0.1, 0.24, std(0x6a747a, 0.8), false);
    bx(grp, 1.44, 0.08, 0.3, 0, 0.05, 0.52, std(0x555f66, 0.8), false);
    sign(grp, text, 0, 2.9, 0.16, 0, 2.0, 0.42, { tw: 420, th: 96, bg: col || '#c8642a', fg: '#fff6e2', size: 44 });
    if (sub) sign(grp, sub, 0, 3.3, 0.16, 0, 2.0, 0.3, { tw: 420, th: 64, bg: '#2b6b7a', fg: '#eef8ff', size: 34 });
    return grp;
  }

  // 通过 realbld id 进入对应楼内（rb_<id>）
  function enterBld(id) {
    var RB = XF.bld;
    if (RB && RB.recs) {
      for (var i = 0; i < RB.recs.length; i++) {
        if (RB.recs[i].id === id) { if (RB.enter(RB.recs[i].idx)) return; break; }
      }
    }
    if (I.list['rb_' + id]) I.enter('rb_' + id);
    else if (XF.ui && XF.ui.hud) XF.ui.hud.toast('（这里暂时走不通）');
  }

  /* ============================================================
   * 1) 方岛学院 · 博学楼二层走廊
   *    西端楼梯下 1F 博学楼门厅；北墙：五（1）/五（2）/五（3）班、教师办公室、洗手间、连廊→实验楼、图书馆翼楼；
   *    东端楼梯下 1F 食堂翼楼。净高 3.8m。
   * ============================================================ */
  I.defs.push({
    id: 'r71_school_corridor', name: '博学楼 · 二层走廊',
    w: 40, d: 4.8, h: 3.8, origin: { x: 8600, z: 8600 },
    entry: { x: -17.0, z: 0.5, y: 0.1, ry: -Math.PI / 2 },
    exitPos: { x: 620, z: -606.5, y: 0.2, ry: Math.PI },
    spots: [],
    build: function (g, def) {
      shell(g, 40, 4.8, 3.8, {
        floorMap: 'r71_cor', floorBase: '#d8d1bd', floorLine: '#b9b09a', floorRep: 12, floorStain: 1,
        wall: 0xf2eee2, ceil: 0xf6f5ef, skirt: 0xc9c2b0, wain: 0x8fb8a8, wainCap: 0x5c8578, band: 0xdbe6de,
        doorW: 0, lamp: 0xfff6e0, lampZ: 0
      });
      // 顶梁（每 4m 一道，强化走廊进深）
      var beamM = std(0xe6ddc9, 0.9);
      for (var bi = 0; bi < 10; bi++) bx(g, 0.24, 0.22, 4.7, -18 + bi * 4, 3.66, 0, beamM, false);

      // ---- 南墙：六扇窗，窗外操场 ----
      var winX = [-14, -8.5, -3, 2.5, 8, 13.5];
      for (var wi = 0; wi < winX.length; wi++) {
        windowPanel(g, winX[wi], 2.05, 2.4 - 0.06, 3.4, 1.8, Math.PI, 'yard');
        bx(g, 3.66, 0.08, 0.26, winX[wi], 1.1, 2.25, M.wood, false); // 窗台
        // 暖气片
        var rad = std(0xe8ebe8, 0.6);
        bx(g, 2.2, 0.56, 0.1, winX[wi], 0.46, 2.33, rad, false);
        for (var rb = 0; rb < 7; rb++) bx(g, 0.05, 0.52, 0.12, winX[wi] - 0.9 + rb * 0.3, 0.46, 2.3, std(0xd2d8d6, 0.55), false);
      }

      // ---- 北墙：教室门 / 办公室 / 洗手间 / 连廊 / 图书馆 ----
      function classDoor(x, name, opt) {
        opt = opt || {};
        var z = -2.36;
        bx(g, 1.34, 2.36, 0.1, x, 1.18, z, M.woodD, false);
        bx(g, 1.08, 2.2, 0.08, x, 1.1, z + 0.04, std(opt.door === undefined ? 0x9a6a3e : opt.door, 0.7), false);
        bx(g, 0.72, 0.46, 0.03, x, 1.72, z + 0.1, std(0xbfe0ea, 0.25, 0.1), false);
        bx(g, 0.08, 0.24, 0.1, x + 0.38, 1.02, z + 0.12, M.steel, false);
        sign(g, name, x, 2.52, z + 0.16, 0, 1.5, 0.34, { tw: 320, th: 80, bg: opt.bg || '#2b6b7a', fg: '#eef8ff', size: 44 });
      }
      classDoor(-13, '五（1）班');
      classDoor(-8.5, '五（2）班');
      classDoor(-4, '五（3）班', { bg: '#b8642a' });
      classDoor(0.5, '教师办公室', { bg: '#3a5a46', door: 0x8a5a34 });
      classDoor(5.0, '洗手间', { bg: '#2f6f7a', door: 0x6f9aa8 });

      // 连廊 → 实验楼（开口式连廊门）
      archDoor(g, 9.0, -2.4 + 0.06, 0, '连廊 · 实验楼 →', '科学实验区', '#2f7a8a');
      // 图书馆翼楼
      classDoor(13.7, '图书馆翼楼 →', { bg: '#7a4a2a', door: 0x6a4a32 });

      // ---- 西端楼梯间（下 1F 门厅） ----
      archDoor(g, -20 + 0.06, 0.2, Math.PI / 2, '楼梯间 · 1F ↓', '一层 · 博学楼门厅', '#c8642a');
      // ---- 东端楼梯间（下 1F 食堂翼楼） ----
      archDoor(g, 20 - 0.06, 0.2, -Math.PI / 2, '楼梯间 · 1F ↓', '一层 · 食堂翼楼', '#c8642a');

      // ---- 班级流动红旗评比栏（五（1）与五（2）之间）----
      var bdX = -10.75, bdZ = -2.4 + 0.06;
      bx(g, 2.9, 1.34, 0.06, bdX, 1.72, bdZ, std(0x3a6a4a, 0.8), false);
      bx(g, 2.7, 1.16, 0.03, bdX, 1.72, bdZ + 0.045, std(0xf2ead2, 0.85), false);
      sign(g, '班级流动红旗评比栏', bdX, 2.22, bdZ + 0.07, 0, 2.2, 0.24, { tw: 512, th: 64, bg: null, fg: '#f4efd8', size: 40 });
      for (var cj = 0; cj < 5; cj++) {
        var cx = bdX - 1.0 + cj * 0.5, cname = ['五1', '五2', '五3', '五4', '五5'][cj];
        bx(g, 0.36, 0.5, 0.02, cx, 1.86, bdZ + 0.07, std(cj === 2 ? 0xf0d27a : 0xe6e0cc, 0.8), false);
        sign(g, cname, cx, 1.98, bdZ + 0.085, 0, 0.3, 0.12, { tw: 128, th: 48, bg: null, fg: '#3a3a2e', size: 36 });
        for (var rd = 0; rd < 3; rd++) {
          var mm = new THREE.Mesh(new THREE.CircleGeometry(0.065, 12), new THREE.MeshBasicMaterial({ color: rd < (cj === 2 ? 3 : 2) ? 0xd8402f : 0xd8d2c0, toneMapped: false }));
          mm.position.set(cx - 0.1 + rd * 0.1, 1.68, bdZ + 0.085); g.add(mm);
        }
      }
      // 墙上小学生手抄报（图书馆翼楼与东楼梯之间）
      bx(g, 1.3, 0.92, 0.04, 16.2, 1.9, -2.4 + 0.05, std(0xdfeef6, 0.85), false);
      bx(g, 0.5, 0.2, 0.02, 16.2, 2.14, -2.4 + 0.08, std(0x6fb8d8, 0.8), false);
      for (var hb = 0; hb < 3; hb++) bx(g, 0.9 - hb * 0.12, 0.09, 0.02, 16.2 - hb * 0.06, 1.84 - hb * 0.18, -2.4 + 0.08, std([0xe8a83a, 0x6fae5a, 0xd8705a][hb], 0.8), false);

      // ---- 饮水机（南墙中段墙垛） ----
      bx(g, 0.46, 1.32, 0.42, -0.3, 0.66, 2.1, std(0xe9edf0, 0.5, 0.15), false);
      bx(g, 0.36, 0.3, 0.36, -0.3, 1.48, 2.1, std(0x7fc0e0, 0.25, 0.1, 0x1a3a4a), false);
      bx(g, 0.3, 0.06, 0.16, -0.3, 1.0, 1.9, M.steel, false);
      coll(-0.3, 2.08, 0.56, 0.5, 0, 1.7, 'r71_water');

      // ---- 窗台长椅（两处） ----
      function bench(x) {
        bx(g, 2.2, 0.08, 0.44, x, 0.44, 1.95, M.wood, false);
        bx(g, 2.1, 0.36, 0.06, x, 0.24, 2.14, std(0x8f9aa3, 0.6), false);
        bx(g, 0.08, 0.42, 0.4, x - 0.95, 0.22, 1.95, std(0x8f9aa3, 0.6), false);
        bx(g, 0.08, 0.42, 0.4, x + 0.95, 0.22, 1.95, std(0x8f9aa3, 0.6), false);
        coll(x, 1.95, 2.3, 0.5, 0, 0.5, 'r71_bench');
      }
      bench(-8.5); bench(8.0);

      // ---- 植物角（东南角） ----
      bx(g, 1.5, 0.34, 0.5, 16.3, 0.17, 2.08, M.wood, false);
      coll(16.3, 2.05, 1.6, 0.6, 0, 0.9, 'r71_plant');
      plant(g, 15.8, 0.34, 2.05, 0.78);
      plant(g, 16.3, 0.34, 2.05, 0.95);
      plant(g, 16.8, 0.34, 2.05, 0.7);

      // ---- 地面导引线 ----
      var lineM = new THREE.MeshBasicMaterial({ color: 0xe8d68a });
      bx(g, 34, 0.012, 0.1, 0, 0.016, 0, lineM, false);
      // 走廊两端导引箭头
      bx(g, 0.9, 0.012, 0.16, -14.2, 0.016, 0.34, lineM, false).rotation.y = 0.5;
      bx(g, 0.9, 0.012, 0.16, -14.2, 0.016, -0.34, lineM, false).rotation.y = -0.5;
      bx(g, 0.9, 0.012, 0.16, 14.2, 0.016, 0.34, lineM, false).rotation.y = -0.5;
      bx(g, 0.9, 0.012, 0.16, 14.2, 0.016, -0.34, lineM, false).rotation.y = 0.5;

      addLight(g, -12, 3.1, 0.4, 0xfff4e0, 0.6, 22);
      addLight(g, 0, 3.1, 0.4, 0xfff4e0, 0.6, 22);
      addLight(g, 12, 3.1, 0.4, 0xfff4e0, 0.6, 22);

      // ---- 交互点 ----
      spot(def, 'r71_corr_class', -4, -1.4, 2.1, '推门进 · 五（3）班教室', function () { I.enter('classroom'); });
      spot(def, 'r71_corr_class1', -13, -1.4, 1.7, '五（1）班 · 听听里面的读书声', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '五（1）班的门虚掩着，里面传来齐刷刷的朗读声：「……潮起潮落，方岛是海的孩子。」' },
          { name: '小方', text: '（是这周的语文课文。下节课好像就要抽背了。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_corr_class2', -8.5, -1.4, 1.7, '五（2）班 · 门上的值日表', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '五（2）班门上贴着一张手绘值日表，周三一栏写着「擦黑板：全班最认真的那个人」。' },
          { name: '小方', text: '（门口挂着他们班的自然角玻璃罐，里面泡着几片海藻标本。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_corr_office', 0.5, -1.4, 1.7, '教师办公室 · 敲敲门', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '教师办公室门上的磨砂玻璃透出暖黄的灯光，隐约听见林老师在和数学老师讨论期中试卷。' },
          { name: '小方', text: '（……还是等下课再来找林老师吧。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_corr_wc', 5.0, -1.4, 1.6, '洗手间 · 洗把脸', function () {
        if (XF.ui.hud) XF.ui.hud.toast('水龙头哗啦啦响，凉水拍在脸上，课间的困意一下散了。');
      });
      spot(def, 'r71_corr_lab', 9.0, -1.4, 2.1, '沿连廊去 · 实验楼门厅', function () { enterBld('b3'); });
      spot(def, 'r71_corr_lib', 13.7, -1.4, 2.1, '沿连廊去 · 图书馆翼楼', function () { enterBld('b4'); });
      spot(def, 'r71_corr_stairs_down', -18.4, 0.2, 2.0, '下楼梯 · 一层博学楼门厅', function () { enterBld('b2'); });
      spot(def, 'r71_corr_canteen', 18.4, 0.2, 2.0, '下楼去 · 食堂翼楼（一层）', function () { enterBld('b5'); });
      spot(def, 'r71_corr_board', -10.75, -1.2, 1.7, '看走廊评比栏', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '「班级流动红旗评比栏」上，五（3）班这一栏的红旗旁贴着一张小纸条：本周卫生、纪律双优。' },
          { name: '小方', text: '（上周方方被值日生抓到垃圾没倒，这周居然扳回来了。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_corr_water', -0.3, 1.3, 1.6, '接一杯温水', function () {
        if (XF.ui.hud) XF.ui.hud.toast('接了半杯温水，水汽在杯口绕了一圈——走廊里飘来隔壁班刚拖过地的清香味。');
      });
      spot(def, 'r71_corr_window', 8.0, 1.0, 1.7, '趴窗台看操场', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '操场红跑道被晒得发亮，体育老师正带着低年级在跳绳，旗杆上的红旗被海风扯得笔直。' },
          { name: '小方', text: '（从这里看，远处的方岛之眼白得晃眼。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_corr_plants', 16.3, 1.1, 1.6, '看看班级植物角', function () {
        if (XF.ui.hud) XF.ui.hud.toast('植物角的薄荷、小番茄和绿萝都挂着名牌，五（3）班那盆薄荷长得最旺。');
      });
    }
  });

  /* ============================================================
   * 2) 方岛警察总局 · 一楼接警大厅
   * ============================================================ */
  I.defs.push({
    id: 'r71_police_hq', name: '方岛警察总局 · 接警大厅',
    w: 28, d: 20, h: 5.2, origin: { x: 8760, z: 8600 },
    entry: { x: 0, z: 8.0, y: 0.1, ry: Math.PI },
    exitPos: { x: -330, z: 99.8, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 28, D = 20, H = 5.2;
      shell(g, W, D, H, {
        floorMap: 'r71_pol', floorBase: '#c8d2d8', floorLine: '#a8b6be', floorRep: 9, floorStain: 1,
        wall: 0xeef1f2, ceil: 0xf6f8f9, skirt: 0x9aa8b4, wain: 0x35507a, wainCap: 0x23395a,
        doorW: 3.6, doorH: 2.8, lamp: 0xeef6ff, lampZ: -3.5
      });
      ceilLamps(g, W, D, H, 0xeef6ff, 5.5);
      var blue = std(0x2a4a78, 0.62), blueL = std(0x4a6fa0, 0.6), silver = M.steel;

      // ---- 北墙：警徽 + 训词 ----
      var badgeM = new THREE.MeshStandardMaterial({ color: 0xd9b25f, roughness: 0.35, metalness: 0.45 });
      var badgeBg = new THREE.MeshStandardMaterial({ color: 0x1c3c6a, roughness: 0.5 });
      bx(g, 1.9, 2.0, 0.14, 1.4, 3.3, -9.86, badgeBg, false);
      var bgShape = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.08, 20), badgeM); bgShape.rotation.x = Math.PI / 2; bgShape.position.set(1.4, 3.3, -9.76); g.add(bgShape);
      var bgIn = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.09, 20), badgeBg); bgIn.rotation.x = Math.PI / 2; bgIn.position.set(1.4, 3.3, -9.73); g.add(bgIn);
      star(g, 1.4, 3.32, -9.66, 0.44, new THREE.MeshBasicMaterial({ color: 0xf2c94c, toneMapped: false }));
      sign(g, '对党忠诚 · 服务人民 · 执法公正 · 纪律严明', 1.4, 4.35, -9.7, 0, 12.5, 0.5, { tw: 1100, th: 96, bg: '#1c3c6a', fg: '#f2d27a', size: 52 });

      // ---- 西北：110 接警台 ----
      bx(g, 8.6, 0.12, 1.25, -8.2, 0.84, -7.4, std(0xd8dee4, 0.55), true);
      bx(g, 8.6, 0.9, 1.25, -8.2, 0.45, -7.4, blue, true);
      bx(g, 8.2, 0.5, 0.06, -8.2, 0.98, -6.8, std(0x8fb4d8, 0.3, 0.1), false); // 台前挡板
      coll(-8.2, -7.4, 8.8, 1.4, 0, 1.2, 'r71_police_desk');
      var scrM = std(0x101a22, 0.35);
      for (var ms = 0; ms < 3; ms++) {
        var mx = -11 + ms * 2.8;
        bx(g, 0.62, 0.42, 0.05, mx, 1.24, -7.55, scrM, false);
        bx(g, 0.54, 0.34, 0.02, mx, 1.24, -7.51, new THREE.MeshBasicMaterial({ color: 0x6fc9ff, toneMapped: false }), false);
        bx(g, 0.34, 0.12, 0.24, mx - 0.55, 0.98, -7.3, std(0x1c2b36, 0.5), false); // 电话
        person(g, mx, 0.02, -8.3, 0, ms === 1 ? { body: 0x2a4a78, pants: 0x1f2f4a, cap: true, capMat: std(0x1c3c6a, 0.7) } : { body: 0x3a5a8a, pants: 0x1f2f4a, cap: true, capMat: std(0x1c3c6a, 0.7) });
      }
      sign(g, '110 接警台 · 有警必接 有难必帮', -8.2, 4.2, -9.7, 0, 8.6, 0.56, { tw: 760, th: 96, bg: '#2f6fd0', fg: '#ffffff', size: 50 });

      // ---- 东北：警情大屏 ----
      bx(g, 4.9, 2.2, 0.12, 7.4, 3.3, -9.84, std(0x0e1c28, 0.4), false);
      var cnt = document.createElement('canvas'); cnt.width = 768; cnt.height = 384; var cx = cnt.getContext('2d');
      var cg = cx.createLinearGradient(0, 0, 768, 384); cg.addColorStop(0, '#0c2438'); cg.addColorStop(1, '#123c5a');
      cx.fillStyle = cg; cx.fillRect(0, 0, 768, 384);
      cx.fillStyle = '#ffd35a'; cx.font = 'bold 40px "Microsoft YaHei",sans-serif'; cx.fillText('方岛警务 · 实时警情看板', 30, 58);
      cx.fillStyle = '#7fe0c0'; cx.font = '26px "Microsoft YaHei",sans-serif';
      cx.fillText('● 今日接警 12 起　● 已处置 11 起　● 在办 1 起', 30, 108);
      cx.fillStyle = 'rgba(255,255,255,0.14)'; cx.fillRect(30, 126, 708, 2);
      cx.fillStyle = '#cfe8ff'; cx.font = '24px "Microsoft YaHei",sans-serif';
      ['08:12　环岛路 · 走失儿童已找回，家属到场', '09:40　中心广场 · 遗失背包已归还失主', '10:25　城东社区 · 反诈劝阻成功，挽回 3200 方币', '11:05　码头 · 游客纠纷调解完毕', '13:30　金沙海滩 · 落水演练，无警情'].forEach(function (t, li) {
        cx.fillStyle = li === 2 ? '#ffe08a' : '#cfe8ff'; cx.fillText(t, 30, 172 + li * 38);
      });
      var cntTex = new THREE.CanvasTexture(cnt); if ('colorSpace' in cntTex && THREE.SRGBColorSpace) cntTex.colorSpace = THREE.SRGBColorSpace;
      var cscr = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.96), new THREE.MeshBasicMaterial({ map: cntTex, toneMapped: false })); cscr.position.set(7.4, 3.3, -9.76); g.add(cscr);

      // ---- 东墙：户籍 / 出入境 / 失物招领窗口 ----
      bx(g, 1.0, 1.1, 8.4, 12.2, 0.55, -1.5, M.wood, true);
      bx(g, 1.2, 0.08, 8.6, 12.15, 1.14, -1.5, std(0xe4ddd0, 0.6), false);
      coll(12.1, -1.5, 1.2, 8.6, 0, 1.25, 'r71_police_win');
      ['户籍办理', '出入境咨询', '失物招领'].forEach(function (nm, wi2) {
        var wz = -4.3 + wi2 * 2.8;
        bx(g, 0.06, 1.5, 2.2, 13.7, 2.0, wz, std(0xbcd6e0, 0.35, 0.1), false);
        bx(g, 0.12, 0.86, 2.0, 13.45, 2.86, wz, blue, false);
        sign(g, nm, 13.38, 2.86, wz, -Math.PI / 2, 1.8, 0.56, { tw: 360, th: 112, bg: '#234a7a', fg: '#f4f8ff', size: 64 });
        bx(g, 0.06, 0.7, 0.5, 13.62, 1.5, wz, std(0x1f3a5c, 0.4), false); // 台内椅背
        person(g, 13.15, 0.02, wz, -Math.PI / 2, { body: 0x3a5a8a, pants: 0x1f2f4a, cap: true, capMat: std(0x1c3c6a, 0.7), s: 0.95 });
      });
      sign(g, '户政 · 出入境 · 失物招领', 13.86, 4.0, -1.5, -Math.PI / 2, 7.6, 0.5, { tw: 720, th: 96, bg: '#2f6fd0', fg: '#ffffff', size: 48 });

      // ---- 候警座椅（两排） ----
      function seatRow(z) {
        bx(g, 7.6, 0.1, 0.5, -3.4, 0.42, z, blueL, false);
        bx(g, 7.6, 0.5, 0.1, -3.4, 0.72, z - 0.24, blueL, false);
        for (var lx = -7; lx <= 0.4; lx += 1.5) bx(g, 0.08, 0.42, 0.44, lx, 0.21, z, silver, false);
        coll(-3.4, z, 7.8, 0.6, 0, 0.95, 'r71_police_seat');
      }
      seatRow(1.6); seatRow(3.4);
      // 等候的居民
      person(g, -5.6, 0.42, 1.6, Math.PI, { body: 0xb8c4cc, pants: 0x5a6570, s: 0.94 });
      person(g, -1.2, 0.42, 3.4, Math.PI, { body: 0xd8a8a0, pants: 0x4a5560, s: 0.92 });

      // ---- 西墙：荣誉墙（锦旗 + 奖牌） ----
      bx(g, 0.08, 0.1, 5.2, -13.86, 3.0, 4.2, std(0xc9a24a, 0.4, 0.4), false);
      for (var qj = 0; qj < 3; qj++) {
        var qz = 2.4 + qj * 1.7;
        bx(g, 0.05, 1.15, 0.86, -13.84, 2.62, qz, std(0xc42e28, 0.7), false);
        bx(g, 0.04, 0.1, 0.9, -13.81, 3.2, qz, std(0xd9b25f, 0.45, 0.4), false);
        star(g, -13.78, 2.86, qz, 0.17, new THREE.MeshBasicMaterial({ color: 0xf0cc5a, toneMapped: false })).rotation.y = Math.PI / 2;
        sign(g, ['守护方岛', '破案神速', '为民服务'][qj], -13.78, 2.52, qz, Math.PI / 2, 0.72, 0.26, { tw: 256, th: 96, bg: '#c42e28', fg: '#ffe9a0', size: 56 });
      }
      bx(g, 0.06, 0.9, 4.6, -13.88, 1.5, 4.2, std(0x6a4a2a, 0.7), false); // 奖牌展示柜背板
      for (var mp = 0; mp < 5; mp++) cyl(g, 0.14, 0.14, 0.05, -13.8, 1.5, 2.5 + mp * 0.85, std([0xd9b25f, 0xbfc7cc][mp % 2], 0.35, 0.45), 14).rotation.z = Math.PI / 2;
      sign(g, '荣 誉 墙', -13.72, 3.62, 4.2, Math.PI / 2, 2.6, 0.5, { tw: 420, th: 96, bg: '#234a7a', fg: '#f2d27a', size: 56 });

      // ---- 东南：反诈宣传角 ----
      bx(g, 0.08, 1.5, 3.4, 13.86, 2.1, 6.4, std(0x2f7a5a, 0.8), false);
      sign(g, '全民反诈 · 方岛无诈', 13.78, 2.66, 6.4, -Math.PI / 2, 3.0, 0.44, { tw: 620, th: 96, bg: '#2f7a5a', fg: '#f2fff4', size: 52 });
      ['陌生来电要转账 · 先挂再打 96110', '刷单返利是陷阱 · 天上不会掉方币', '公检法不会电话办案 · 更不会要验证码'].forEach(function (ln, li) {
        bx(g, 0.04, 0.28, 3.1, 13.79, 2.2 - li * 0.34, 6.4, std(0xdff2e4, 0.85), false);
        sign(g, ln, 13.76, 2.2 - li * 0.34, 6.4, -Math.PI / 2, 2.9, 0.24, { tw: 640, th: 64, bg: '#dff2e4', fg: '#1f4a36', size: 36 });
      });
      // 宣传单架
      bx(g, 0.46, 1.1, 0.9, 12.4, 0.55, 7.6, M.wood, false);
      for (var dl = 0; dl < 3; dl++) bx(g, 0.3, 0.04, 0.7, 12.34, 1.12 - dl * 0.3, 7.6, std([0xe8a83a, 0x6fb8d8, 0xd8705a][dl], 0.8), false);
      coll(12.4, 7.6, 0.56, 1.0, 0, 1.2, 'r71_police_flyer');

      // ---- 入口旁：值班引导台 + 绿植 ----
      bx(g, 1.8, 1.05, 0.7, 3.4, 0.52, 7.1, blue, true);
      bx(g, 1.9, 0.08, 0.78, 3.4, 1.09, 7.1, std(0xe4eaf0, 0.55), false);
      coll(3.4, 7.1, 1.9, 0.8, 0, 1.15, 'r71_police_guide');
      sign(g, '引导 · 咨询', 3.4, 1.5, 7.12, 0, 1.3, 0.3, { tw: 320, th: 72, bg: '#2f6fd0', fg: '#ffffff', size: 44 });
      person(g, 3.4, 0.02, 7.85, Math.PI, { body: 0x3a5a8a, pants: 0x1f2f4a, cap: true, capMat: std(0x1c3c6a, 0.7), s: 0.96 });
      plant(g, -12.8, 0.02, 8.2, 1.05); coll(-12.8, 8.2, 0.6, 0.6, 0, 1.0, 'r71_plant');
      plant(g, 12.8, 0.02, -8.4, 1.0); coll(12.8, -8.4, 0.6, 0.6, 0, 1.0, 'r71_plant');

      // 东墙北段：二楼办公区门
      archDoor(g, 14 - 0.06, -7.2, -Math.PI / 2, '2F 办公区 ↑', '案情研判 · 请勿进入', '#234a7a');

      addLight(g, -7, 4.5, -4, 0xf2f7ff, 0.6, 26);
      addLight(g, 7, 4.5, -3, 0xf2f7ff, 0.6, 26);
      addLight(g, 0, 4.5, 5.5, 0xfff4e2, 0.55, 24);

      // ---- 交互点 ----
      spot(def, 'r71_police_report', -8.2, -5.6, 2.4, '110 接警台 · 咨询 / 报案', function () {
        XF.ui.dialogue.start([
          { name: '值班民警', text: '同学，有什么事？迷路了还是东西丢了？不着急，慢慢说。' },
          { name: '小方', text: '（我只是路过看看……不过大厅里好安静，连键盘声都听得清清楚楚。）', role: 'thought' },
          { name: '值班民警', text: '没事就好。遇到困难随时找警察——记住，110 永远有人接。' }
        ]);
      });
      spot(def, 'r71_police_screen', 7.4, -8.0, 2.4, '看警情大屏', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '大屏上一行行警情滚动着：走失儿童已找回、遗失背包已归还、反诈劝阻挽回三千多方币……几乎每一条后面都缀着「已处置」。' },
          { name: '小方', text: '（方岛这么太平，原来是因为有人一直盯着这块屏幕。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_police_lost', 10.6, -1.5, 2.4, '失物招领 / 户籍咨询', function () {
        XF.ui.dialogue.start([
          { name: '窗口民警', text: '办身份证、迁户口在这边；捡到东西交到失物招领窗口。同学，你叫什么名字？' },
          { name: '小方', text: '刘小方。我就看看……' },
          { name: '窗口民警', text: '好。最近码头那边游客多，捡到东西的也多，你瞧这一架子都贴好标签了。' }
        ]);
      });
      spot(def, 'r71_police_honor', -12.2, 4.2, 2.2, '看荣誉墙', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '锦旗一面挨着一面：「守护方岛」「破案神速」「为民服务」。玻璃柜里一排奖章擦得能照出人影。' },
          { name: '小方', text: '（最旧的那面锦旗边角都磨白了，落款是好多年前。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_police_antifraud', 12.0, 6.4, 2.2, '看看反诈宣传栏', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '「陌生来电要转账，先挂再打 96110」「刷单返利是陷阱」……下面还夹着几张学生手绘的反诈漫画。' },
          { name: '小方', text: '（回去得讲给奶奶听，她上次差点信了中奖电话。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_police_upstairs', 12.6, -7.2, 2.0, '2F 办公区 · 看一眼楼梯', function () {
        if (XF.ui.hud) XF.ui.hud.toast('二楼是案情研判室和民警办公区，门口贴着「非请勿入」。楼梯口传来打印机嗡嗡的声音。');
      });
      spot(def, 'r71_police_exit', 0, 8.8, 2.2, '走出警察总局', function () { I.exit(); });
    }
  });

  /* ============================================================
   * 3) 方岛消防站 · 车库与值班大厅
   * ============================================================ */
  function fireTruck(g, x, z, ry, kind) {
    var grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = ry || 0; g.add(grp);
    var red = std(0xc62f24, 0.42), redD = std(0xa8261e, 0.48), white = std(0xf2f4f2, 0.6), chrome = std(0xc9d2d8, 0.3, 0.55), dark = M.dark;
    var glassM = std(0x172c3c, 0.18, 0.35);
    var lampW = new THREE.MeshBasicMaterial({ color: 0xfff3c8, toneMapped: false });
    var lampR = new THREE.MeshBasicMaterial({ color: 0xe23a2e, toneMapped: false });
    var lampB = new THREE.MeshBasicMaterial({ color: 0x3a8cff, toneMapped: false });
    bx(grp, 2.2, 0.4, 7.8, 0, 0.72, -0.1, dark, true); // 底盘
    [[1.2, 2.5], [-1.2, 2.5], [1.2, -1.2], [-1.2, -1.2], [1.2, -2.3], [-1.2, -2.3]].forEach(function (p) {
      var w = cyl(grp, 0.52, 0.52, 0.34, p[0], 0.52, p[1], std(0x15181c, 0.85), 14); w.rotation.z = Math.PI / 2;
      var h = cyl(grp, 0.25, 0.25, 0.36, p[0], 0.52, p[1], chrome, 12); h.rotation.z = Math.PI / 2;
    });
    // 驾驶室
    bx(grp, 2.44, 1.95, 2.05, 0, 1.78, 2.85, red, true);
    bx(grp, 2.1, 0.74, 0.08, 0, 2.16, 3.88, glassM, false);
    bx(grp, 0.06, 0.64, 1.05, 1.23, 2.14, 2.95, glassM, false);
    bx(grp, 0.06, 0.64, 1.05, -1.23, 2.14, 2.95, glassM, false);
    bx(grp, 2.52, 0.34, 0.24, 0, 0.74, 4.02, dark, false);
    bx(grp, 1.5, 0.5, 0.08, 0, 1.28, 3.9, std(0x202830, 0.5), false);
    bx(grp, 0.36, 0.2, 0.08, 0.88, 1.02, 3.93, lampW, false);
    bx(grp, 0.36, 0.2, 0.08, -0.88, 1.02, 3.93, lampW, false);
    bx(grp, 0.1, 0.34, 0.1, 1.34, 2.2, 3.55, dark, false);
    bx(grp, 0.1, 0.34, 0.1, -1.34, 2.2, 3.55, dark, false);
    // 车身 + 白腰线 + 侧厢卷帘
    bx(grp, 2.48, 2.34, 5.25, 0, 2.1, -0.95, red, true);
    bx(grp, 2.5, 0.2, 5.25, 0, 1.52, -0.95, white, false);
    [-2.55, -1.25, 0.05].forEach(function (cz) {
      bx(grp, 0.05, 1.0, 1.1, 1.25, 1.78, cz, chrome, false);
      bx(grp, 0.05, 1.0, 1.1, -1.25, 1.78, cz, chrome, false);
      bx(grp, 0.06, 0.08, 0.7, 1.27, 1.5, cz, dark, false);
      bx(grp, 0.06, 0.08, 0.7, -1.27, 1.5, cz, dark, false);
    });
    // 警灯
    bx(grp, 2.0, 0.14, 0.36, 0, 2.84, 3.0, dark, false);
    bx(grp, 0.78, 0.16, 0.32, -0.56, 2.95, 3.0, lampR, false);
    bx(grp, 0.78, 0.16, 0.32, 0.56, 2.95, 3.0, lampB, false);
    if (kind === 'ladder') {
      bx(grp, 1.1, 0.32, 1.1, 0, 3.42, -2.35, chrome, false);
      bx(grp, 0.1, 0.12, 6.6, 0.46, 3.72, -0.95, chrome, false);
      bx(grp, 0.1, 0.12, 6.6, -0.46, 3.72, -0.95, chrome, false);
      for (var li = 0; li < 13; li++) bx(grp, 0.96, 0.05, 0.07, 0, 3.72, -4.1 + li * 0.52, chrome, false);
    } else {
      var tk = cyl(grp, 0.86, 0.86, 4.4, 0, 3.6, -1.1, white, 16); tk.rotation.x = Math.PI / 2;
      bx(grp, 0.7, 0.34, 0.7, 0, 4.48, -1.1, redD, false);
      var nozzle = cyl(grp, 0.1, 0.14, 1.1, 0, 4.72, -0.55, chrome, 10); nozzle.rotation.x = 0.8;
    }
    // 车尾
    bx(grp, 2.2, 1.5, 0.08, 0, 1.9, -3.62, chrome, false);
    bx(grp, 0.3, 0.26, 0.08, 0.92, 1.0, -3.64, lampR, false);
    bx(grp, 0.3, 0.26, 0.08, -0.92, 1.0, -3.64, lampR, false);
    bx(grp, 0.6, 0.2, 0.05, 0, 0.72, -3.66, std(0xf0f2ee, 0.6), false);
    return grp;
  }

  I.defs.push({
    id: 'r71_fire_station', name: '方岛消防站 · 车库与值班大厅',
    w: 26, d: 22, h: 5.6, origin: { x: 8920, z: 8600 },
    entry: { x: 0, z: 8.6, y: 0.1, ry: Math.PI },
    exitPos: { x: -145, z: 549.6, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 26, D = 22, H = 5.6;
      shell(g, W, D, H, {
        floorMap: 'r71_fire', floorBase: '#b9bdc0', floorLine: '#9a9fa3', floorRep: 10, floorStain: 1,
        wall: 0xf4f1ea, ceil: 0xdfe3e5, skirt: 0x8a9096, wain: 0xc23a2e, wainCap: 0x8a2620,
        doorW: 3.2, doorH: 2.7, lamp: 0xfff6e6, lampZ: 6.5
      });
      ceilLamps(g, W, D, H, 0xfff6e6, 6.5);
      ceilLamps(g, W, D, H, 0xfff6e6, -1.5);

      // ---- 南墙：两扇红色车库卷帘门 + 标识 ----
      [-6.6, 6.6].forEach(function (gx, gi) {
        bx(g, 4.5, 4.5, 0.14, gx, 2.3, 10.9, std(0xc62f24, 0.6), false);
        for (var sl = 0; sl < 9; sl++) bx(g, 4.4, 0.05, 0.16, gx, 0.55 + sl * 0.46, 10.88, std(0xa8261e, 0.65), false);
        for (var sj = 0; sj < 2; sj++) bx(g, 0.1, 4.4, 0.18, gx - 2.24 + sj * 4.48, 2.3, 10.87, std(0xe8d8b8, 0.6), false);
        sign(g, gi === 0 ? '1 号车库 · 云梯车' : '2 号车库 · 水罐车', gx, 4.95, 10.82, Math.PI, 3.4, 0.44, { tw: 480, th: 96, bg: '#a8261e', fg: '#fff2e0', size: 48 });
      });
      // 车库门前的黄黑警示线
      for (var st = 0; st < 12; st++) bx(g, 0.3, 0.014, 0.7, -8.3 + st * 1.5, 0.022, 9.9, new THREE.MeshBasicMaterial({ color: st % 2 ? 0xe8b83a : 0x2a2c2e, toneMapped: false }), false);

      // ---- 两台消防车 ----
      fireTruck(g, -6.6, -2.4, 0, 'ladder');
      fireTruck(g, 6.6, -2.4, 0, 'tank');
      coll(-6.6, -2.4, 3.0, 9.4, 0, 4.2, 'r71_fire_truck');
      coll(6.6, -2.4, 3.0, 9.4, 0, 4.2, 'r71_fire_truck');

      // ---- 北墙：站训 + 消防盾徽 ----
      sign(g, '方岛消防站', 0, 4.85, -11.7, 0, 6.4, 0.8, { tw: 640, th: 96, bg: '#b02a22', fg: '#fff2d8', size: 64 });
      sign(g, '赴汤蹈火 · 竭诚为民', 0, 4.15, -11.7, 0, 7.6, 0.5, { tw: 760, th: 96, bg: '#1c3c6a', fg: '#f2d27a', size: 50 });
      // 盾徽
      var sh = new THREE.Shape(); sh.moveTo(0, 0.7); sh.lineTo(0.56, 0.46); sh.lineTo(0.5, -0.25); sh.lineTo(0, -0.78); sh.lineTo(-0.5, -0.25); sh.lineTo(-0.56, 0.46); sh.closePath();
      var shM = new THREE.Mesh(new THREE.ShapeGeometry(sh), std(0xd9b25f, 0.35, 0.45)); shM.position.set(0, 3.15, -11.68); g.add(shM);
      var sh2 = new THREE.Mesh(new THREE.ShapeGeometry(sh), std(0xb02a22, 0.55)); sh2.scale.set(0.78, 0.78, 1); sh2.position.set(0, 3.15, -11.66); g.add(sh2);
      star(g, 0, 3.18, -11.63, 0.3, new THREE.MeshBasicMaterial({ color: 0xf2c94c, toneMapped: false }));

      // ---- 西墙：消防装备架（战斗服 / 头盔 / 水带 / 灭火器） ----
      bx(g, 0.08, 0.08, 6.2, -12.3, 2.6, -2.0, M.steel, false);
      bx(g, 0.5, 0.06, 6.2, -12.4, 0.06, -2.0, M.steel, false);
      for (var si = 0; si < 4; si++) {
        var sz = -4.6 + si * 1.45;
        bx(g, 0.5, 1.32, 0.72, -12.3, 1.5, sz, std(0x1c2a44, 0.8), false);            // 战斗服
        bx(g, 0.52, 0.14, 0.74, -12.29, 1.52, sz, std(0xe8d23a, 0.65), false);         // 反光条
        bx(g, 0.52, 0.1, 0.74, -12.29, 1.05, sz, std(0xd2dde0, 0.6), false);
        cyl(g, 0.17, 0.2, 0.2, -12.3, 2.32, sz, si % 2 ? std(0xd8b23a, 0.45) : std(0xc62f24, 0.45), 12); // 头盔
        bx(g, 0.24, 0.34, 0.26, -12.25, 0.26, sz - 0.52, M.black, false);              // 靴子
      }
      // 水带卷 + 灭火器
      for (var hc = 0; hc < 3; hc++) cyl(g, 0.3, 0.3, 0.22, -12.2, 0.34, 1.4 + hc * 0.7, std(0xd8d2c2, 0.85), 14);
      for (var ex = 0; ex < 4; ex++) {
        cyl(g, 0.12, 0.12, 0.6, -12.32, 0.34, 3.4 + ex * 0.36, std(0xc62f24, 0.45), 12);
        bx(g, 0.08, 0.16, 0.08, -12.32, 0.74, 3.4 + ex * 0.36, M.black, false);
      }
      coll(-12.3, -0.4, 0.7, 9.4, 0, 2.3, 'r71_fire_gear');

      // ---- 西南：值班台 ----
      bx(g, 2.8, 1.02, 1.0, -10.2, 0.51, 7.6, std(0x8a5a3a, 0.7), true);
      bx(g, 2.95, 0.08, 1.12, -10.2, 1.06, 7.6, std(0xe8e0cc, 0.55), false);
      coll(-10.2, 7.6, 3.0, 1.15, 0, 1.15, 'r71_fire_desk');
      bx(g, 0.56, 0.4, 0.05, -10.8, 1.32, 7.7, std(0x1a222a, 0.4), false);
      bx(g, 0.48, 0.32, 0.02, -10.8, 1.32, 7.66, new THREE.MeshBasicMaterial({ color: 0x7fd2ff, toneMapped: false }), false);
      bx(g, 0.42, 0.08, 0.3, -9.6, 1.14, 7.5, std(0xd8e8f8, 0.6), false); // 值班日志
      bx(g, 0.3, 0.14, 0.2, -9.95, 1.17, 7.75, M.dark, false); // 电话
      sign(g, '值 班 台', -10.2, 1.55, 8.14, 0, 1.7, 0.34, { tw: 320, th: 72, bg: '#b02a22', fg: '#fff2e0', size: 46 });
      person(g, -10.2, 0.02, 6.85, Math.PI, { body: 0x1c2a44, pants: 0x1c2a44, cap: true, capMat: std(0xb02a22, 0.6), s: 0.97 });

      // ---- 值班滑杆（东北） ----
      var pole = cyl(g, 0.075, 0.075, 5.3, 8.6, 2.66, -8.4, M.brass, 12);
      cyl(g, 0.34, 0.34, 0.06, 8.6, 0.03, -8.4, std(0x8a8f94, 0.7), 16); // 落地垫
      bx(g, 1.6, 0.14, 1.0, 8.6, 5.5, -8.4, std(0x14181c, 0.8), false);  // 二层楼板开口
      coll(8.6, -8.4, 0.5, 0.5, 0, 2.2, 'r71_fire_pole');
      sign(g, '二层 · 备勤室 ↓ 滑杆', 8.6, 4.9, -9.5, 0, 2.6, 0.36, { tw: 420, th: 72, bg: '#234a7a', fg: '#eef6ff', size: 40 });

      // ---- 二层备勤夹层（视觉） ----
      bx(g, 16, 0.16, 3.6, -0.4, 3.02, -9.1, std(0x9aa0a4, 0.8), false);
      bx(g, 16, 0.9, 0.08, -0.4, 3.62, -7.34, std(0x6f7a82, 0.5, 0.2), false); // 栏杆
      for (var rl = 0; rl < 6; rl++) bx(g, 0.08, 1.0, 0.1, -8.0 + rl * 3.0, 3.6, -7.34, std(0x6f7a82, 0.5, 0.2), false);
      bx(g, 3.2, 0.08, 0.9, -3.2, 3.86, -9.4, M.wood, false); // 夹层长桌
      bx(g, 0.08, 0.7, 0.8, -4.6, 3.48, -9.4, M.steel, false);
      bx(g, 0.08, 0.7, 0.8, -1.8, 3.48, -9.4, M.steel, false);
      for (var lk = 0; lk < 4; lk++) bx(g, 0.56, 1.9, 0.5, 2.6 + lk * 0.62, 4.05, -10.3, std(lk % 2 ? 0x8a6a48 : 0x7a5a3c, 0.75), false);
      bx(g, 1.8, 0.7, 0.8, -6.6, 3.48, -10.3, std(0x3a4a66, 0.85), false); // 备勤沙发

      // ---- 东南：消防宣传栏 ----
      bx(g, 0.08, 1.6, 4.2, 12.86, 2.1, 5.6, std(0xb02a22, 0.8), false);
      sign(g, '消防安全 · 人人有责', 12.78, 2.72, 5.6, -Math.PI / 2, 3.6, 0.44, { tw: 640, th: 96, bg: '#b02a22', fg: '#fff2e0', size: 50 });
      ['灭火器：提拔握压 · 对准火焰根部', '火场逃生：低姿弯腰 · 湿毛巾捂口鼻', '油锅起火：关火盖锅盖 · 切勿用水浇', '电动自行车：不进楼 · 不入户 · 不飞线'].forEach(function (ln, li) {
        bx(g, 0.04, 0.3, 3.8, 12.79, 2.26 - li * 0.34, 5.6, std(0xf8ecd8, 0.85), false);
        sign(g, ln, 12.76, 2.26 - li * 0.34, 5.6, -Math.PI / 2, 3.6, 0.26, { tw: 720, th: 64, bg: '#f8ecd8', fg: '#5a2a1a', size: 34 });
      });

      // ---- 模拟警铃（门边东墙） ----
      bx(g, 0.12, 0.46, 0.36, 12.84, 2.5, 8.6, std(0xc62f24, 0.45), false);
      var bell = cyl(g, 0.15, 0.2, 0.14, 12.74, 2.5, 8.6, M.brass, 14); bell.rotation.z = Math.PI / 2;

      // ---- 东北：体能训练角 ----
      bx(g, 2.6, 0.06, 2.2, 11.2, 0.05, -2.6, std(0x2f5f8a, 0.9), false); // 训练垫
      bx(g, 0.5, 0.8, 1.6, 12.5, 0.4, -2.6, M.steel, false); // 哑铃架
      for (var db = 0; db < 3; db++) {
        var dz = -3.2 + db * 0.6;
        cyl(g, 0.09, 0.09, 0.42, 12.42, 0.55 + 0.12, dz, std(0x2a2e34, 0.7), 10).rotation.z = Math.PI / 2;
        cyl(g, 0.13, 0.13, 0.07, 12.26, 0.55 + 0.12, dz, M.dark, 10).rotation.z = Math.PI / 2;
        cyl(g, 0.13, 0.13, 0.07, 12.6, 0.55 + 0.12, dz, M.dark, 10).rotation.z = Math.PI / 2;
      }
      coll(11.9, -2.6, 1.6, 2.4, 0, 1.2, 'r71_fire_gym');

      // 角落绿植
      plant(g, -12.4, 0.02, 9.6, 1.05); coll(-12.4, 9.6, 0.6, 0.6, 0, 1.0, 'r71_plant');
      plant(g, 12.4, 0.02, 9.6, 0.95); coll(12.4, 9.6, 0.6, 0.6, 0, 1.0, 'r71_plant');

      addLight(g, -6, 4.9, 0, 0xfff4e2, 0.62, 28);
      addLight(g, 6, 4.9, 0, 0xfff4e2, 0.62, 28);
      addLight(g, 0, 4.9, 7.5, 0xfff4e2, 0.55, 22);

      // ---- 交互点 ----
      spot(def, 'r71_fire_truck1', -6.6, 3.3, 2.8, '云梯消防车 · 近看', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '红色云梯车的车身擦得锃亮，银色卷帘门上一排卡扣整整齐齐；车顶的云梯收得笔直，梯脚还挂着检查牌。' },
          { name: '小方', text: '（车门上贴着手写的「每次出警都要平安回来」。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_fire_truck2', 6.6, 3.3, 2.8, '水罐消防车 · 近看', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '水罐车顶部背着一只白色大圆罐，车顶的消防水炮昂着头；车尾的卷帘上喷着编号「方岛 02」。' },
          { name: '小方', text: '（驾驶室的座椅套还是新的。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_fire_gear', -11.3, -2.0, 2.5, '看消防装备架', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '四套战斗服一字排开，深蓝的面料上镶着荧光黄反光条；头盔、靴子、水带卷和灭火器各归各位。' },
          { name: '消防员', text: '整套装备三十多斤，一分钟内要穿好上车。小朋友可不能乱动哦。' }
        ]);
      });
      spot(def, 'r71_fire_desk', -8.8, 8.9, 2.0, '值班台 · 和值班消防员聊聊', function () {
        XF.ui.dialogue.start([
          { name: '值班消防员', text: '同学，来参观的吗？消防站周末有开放日，可以试穿小号战斗服。' },
          { name: '小方', text: '（他手边的对讲机沙沙响了两声。）' },
          { name: '值班消防员', text: '有警必出，闻警即动——平时多流汗，战时少流血。' }
        ]);
      });
      spot(def, 'r71_fire_pole', 8.6, -6.9, 2.0, '金色值班滑杆', function () {
        if (XF.ui.hud) XF.ui.hud.toast('黄铜滑杆从二层备勤室直通车库，被手掌磨得温润发亮。旁边挂着牌子：「下楼请走楼梯，滑杆只给值班员」。');
      });
      spot(def, 'r71_fire_safety', 11.3, 5.6, 2.2, '看消防安全宣传栏', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '「提拔握压」「低姿弯腰」「油锅起火关火盖盖」——四条大字下方画着彩色漫画，最底下那行写着：电动自行车不进楼、不入户、不飞线。' },
          { name: '小方', text: '（回去提醒一下楼上叔叔，他的电动车还停在楼道口呢。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_fire_alarm', 11.7, 8.4, 1.9, '轻按模拟出警警铃', function () {
        var G = XF.game;
        if (G.flag && G.flag('r71_fire_alarm')) { XF.ui.hud.toast('（刚才已经按过一次啦，别打扰消防员叔叔出警演练。）'); return; }
        if (G.setFlag) G.setFlag('r71_fire_alarm', true);
        XF.ui.dialogue.start([
          { name: '旁白', text: '「叮铃铃铃铃——」急促的警铃在车库里回荡，红色警灯闪了一下。' },
          { name: '值班消防员', text: '（笑着按停）小同学，这是模拟按钮。真的出警要听口令、穿装备、四十秒内车开出库门。' },
          { name: '小方', text: '（四十秒……原来「方岛速度」是这么练出来的。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_fire_gym', 10.4, -3.2, 2.0, '体能训练角', function () {
        if (XF.ui.hud) XF.ui.hud.toast('训练垫上还留着汗印，哑铃按重量排得整整齐齐。墙上贴着体能标准表：负重登楼、水带保龄、百米障碍。');
      });
      spot(def, 'r71_fire_exit', 0, 9.4, 2.2, '走出消防站', function () { I.exit(); });
    }
  });

  /* ============================================================
   * 4) 方岛中心图书馆 · 一层大厅与二层自习阁楼
   * ============================================================ */
  var _bookMats = {};
  function bookMat(seed) {
    seed = seed % 5;
    if (_bookMats[seed]) return _bookMats[seed];
    var c = document.createElement('canvas'); c.width = 512; c.height = 64; var x = c.getContext('2d');
    x.fillStyle = '#3a2a1c'; x.fillRect(0, 0, 512, 64);
    var cols = ['#c84a3a', '#3f6ea8', '#e2b23a', '#4f8a5a', '#8a5aa8', '#d8783a', '#e8e0cc', '#2f5a6a', '#b84a6a', '#6a8a3a'];
    var px = 0, k = seed * 7 + 1;
    while (px < 510) {
      k = (k * 9301 + 49297) % 233280; var r = k / 233280;
      var w = 8 + Math.floor(r * 14), hh = 42 + Math.floor(((k >> 3) % 18));
      x.fillStyle = cols[Math.floor(r * 97) % cols.length];
      x.fillRect(px, 64 - hh, w - 2, hh);
      x.fillStyle = 'rgba(255,255,255,0.28)'; x.fillRect(px + 1, 64 - hh + 5, w - 4, 2);
      px += w;
    }
    var t = new THREE.CanvasTexture(c); if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    var m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0 });
    _bookMats[seed] = m; return m;
  }
  // 双面/单面书架：len 宽、h 高、0.5 深，正面朝本地 +z；y0 为底座高度
  function bookShelf(g, x, z, len, h, ry, seed, y0) {
    var grp = new THREE.Group(); grp.position.set(x, y0 || 0, z); grp.rotation.y = ry || 0; g.add(grp);
    var wood = M.wood, woodD = M.woodD;
    bx(grp, len, h, 0.06, 0, h / 2, -0.22, woodD, false);
    bx(grp, 0.08, h + 0.06, 0.52, -len / 2, (h + 0.06) / 2, 0, wood, false);
    bx(grp, 0.08, h + 0.06, 0.52, len / 2, (h + 0.06) / 2, 0, wood, false);
    bx(grp, len + 0.1, 0.08, 0.54, 0, h + 0.02, 0, wood, false);
    var rows = Math.max(3, Math.round((h - 0.12) / 0.5));
    var rh = (h - 0.1) / rows;
    for (var i = 0; i < rows; i++) {
      var by = 0.08 + i * rh;
      bx(grp, len, 0.05, 0.48, 0, by, 0, wood, false);
      var pm = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.14, rh - 0.09), bookMat(seed + i));
      pm.position.set(0, by + rh / 2 + 0.01, 0.05); grp.add(pm);
      // 隔板
      if (i < rows - 1) bx(grp, len, 0.04, 0.46, 0, by + rh, 0, wood, false);
    }
    // 分类牌
    bx(grp, 0.5, 0.16, 0.03, 0, h + 0.14, 0.22, std(0xe8e0cc, 0.8), false);
    return grp;
  }
  // 阅读长桌 + 4 椅
  function readTable(g, x, z, len, ry, opt) {
    opt = opt || {};
    var w = opt.w || 1.0, h = opt.h === undefined ? 0.76 : opt.h, y0 = opt.y0 || 0;
    var grp = new THREE.Group(); grp.position.set(x, y0, z); grp.rotation.y = ry || 0; g.add(grp);
    var topM = std(opt.top === undefined ? 0x9a6a44 : opt.top, opt.topRough === undefined ? 0.58 : opt.topRough);
    bx(grp, len, 0.07, w, 0, h - 0.035, 0, topM, true);
    bx(grp, len - 0.2, 0.1, w - 0.24, 0, h - 0.13, 0, std(0x5a3a22, 0.7), false);
    [[-len / 2 + 0.16, -w / 2 + 0.12], [len / 2 - 0.16, -w / 2 + 0.12], [-len / 2 + 0.16, w / 2 - 0.12], [len / 2 - 0.16, w / 2 - 0.12]].forEach(function (p) {
      bx(grp, 0.08, h - 0.07, 0.08, p[0], (h - 0.07) / 2, p[1], std(0x5a3a22, 0.7), false);
    });
    var n = Math.max(2, Math.floor(len / 0.9));
    for (var i = 0; i < n; i++) {
      var cx = -len / 2 + (i + 0.5) * (len / n);
      [-1, 1].forEach(function (sg) {
        var cz = sg * (w / 2 + 0.32);
        bx(grp, 0.42, 0.05, 0.42, cx, 0.44, cz, std(0x6a4a30, 0.7), false);
        bx(grp, 0.42, 0.46, 0.05, cx, 0.67, cz + sg * 0.2, std(0x6a4a30, 0.7), false);
        [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(function (l) {
          bx(grp, 0.04, 0.44, 0.04, cx + l[0], 0.22, cz + l[1], std(0x4a3420, 0.7), false);
        });
      });
    }
    if (opt.lamp) {
      [0, 1].forEach(function (li) {
        var lx = li === 0 ? -len / 4 : len / 4;
        cyl(grp, 0.05, 0.07, 0.04, lx, h + 0.02, 0, M.brass, 10);
        cyl(grp, 0.02, 0.02, 0.22, lx, h + 0.14, 0, M.brass, 8);
        bx(grp, 0.3, 0.1, 0.16, lx, h + 0.29, 0, std(0x2f7a4a, 0.55), false);
        bx(grp, 0.26, 0.03, 0.1, lx, h + 0.235, 0, new THREE.MeshBasicMaterial({ color: 0xffe9b0, toneMapped: false }), false);
      });
    }
    if (!opt.noColl) coll(x, z, ry ? (w + 1.1) : (len + 0.2), ry ? (len + 0.2) : (w + 1.1), y0, y0 + h + 0.4, 'r71_table');
    return grp;
  }

  I.defs.push({
    id: 'r71_city_library', name: '方岛中心图书馆 · 一层大厅',
    w: 34, d: 26, h: 5.6, origin: { x: 8600, z: 8780 },
    entry: { x: 0, z: 10.6, y: 0.1, ry: Math.PI },
    exitPos: { x: 415, z: -62.0, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 34, D = 26, H = 5.6;
      shell(g, W, D, H, {
        floorMap: 'r71_lib', floorBase: '#d8c8a8', floorLine: '#b9a684', floorRep: 11, floorStain: 0,
        wall: 0xf3ead8, ceil: 0xf7f3ea, skirt: 0x9a7a54, wain: 0x9a6a44, wainCap: 0x6f4a2c,
        doorW: 3.8, doorH: 2.9, lamp: 0xfff0d2, lampZ: 0
      });
      ceilLamps(g, W, D, H, 0xfff0d2, 0);
      ceilLamps(g, W, D, H, 0xfff0d2, 8);
      ceilLamps(g, W, D, H, 0xfff0d2, -9.6);

      // ---- 西墙 / 东墙窗（街景） ----
      [-9.5, -5.0, 5.6, 9.0].forEach(function (wz) { windowPanel(g, -17 + 0.06, 2.75, wz, 3.4, 2.3, Math.PI / 2, 'street'); });
      [-10.4, 8.8].forEach(function (wz) { windowPanel(g, 17 - 0.06, 2.75, wz, 3.4, 2.3, -Math.PI / 2, 'street'); });
      sign(g, '知海 · 明理 · 笃行', 16.86, 3.9, -1.0, -Math.PI / 2, 6.4, 0.62, { tw: 760, th: 96, bg: '#6f4a2c', fg: '#f6e8c8', size: 58 });

      // ---- 二层自习阁楼（北侧，y=3.10） ----
      bx(g, 30, 0.16, 6.4, 0, 3.02, -9.8, std(0x8a6a48, 0.8), false);
      bx(g, 30, 0.44, 0.1, 0, 3.28, -6.62, std(0x6f4a2c, 0.7), false); // 阁楼边梁
      // 栏杆
      bx(g, 30, 0.07, 0.08, 0, 4.14, -6.66, M.woodD, false);
      for (var rl2 = 0; rl2 <= 15; rl2++) bx(g, 0.07, 0.96, 0.07, -15 + rl2 * 2.0, 3.62, -6.66, M.woodD, false);
      // 支撑柱
      [-10, -3.4, 3.4, 10].forEach(function (px) { bx(g, 0.26, 3.0, 0.26, px, 1.5, -6.78, M.woodD, false); });
      coll(0, -9.8, 30, 6.4, 2.94, 3.1, 'r71_lib_loft');
      coll(0, -6.64, 30, 0.3, 3.05, 4.3, 'r71_lib_rail');
      [-15.08, 15.08].forEach(function (rx2) {
        bx(g, 0.08, 0.07, 6.4, rx2, 4.14, -9.8, M.woodD, false);
        for (var rp = 0; rp < 5; rp++) bx(g, 0.07, 0.96, 0.07, rx2, 3.62, -12.6 + rp * 1.4, M.woodD, false);
        coll(rx2, -9.8, 0.3, 6.5, 3.05, 4.3, 'r71_lib_rail');
      });
      [-10, -3.4, 3.4, 10].forEach(function (px) { coll(px, -6.78, 0.4, 0.4, 0, 3.0, 'r71_lib_col'); });
      // 阁楼上：自习长桌 ×2 + 地方志书架 ×3
      readTable(g, -7.6, -9.1, 3.0, 0, { lamp: true, y0: 3.1, top: 0xa87448, noColl: true });
      readTable(g, -3.6, -9.1, 3.0, 0, { lamp: true, y0: 3.1, top: 0xa87448, noColl: true });
      bookShelf(g, -12.2, -12.1, 3.0, 2.1, 0, 11, 3.1);
      bookShelf(g, -8.6, -12.1, 3.0, 2.1, 0, 13, 3.1);
      bookShelf(g, -5.0, -12.1, 3.0, 2.1, 0, 17, 3.1);
      // 阁楼边桌 + 地球仪/台灯
      readTable(g, 3.6, -9.2, 2.4, 0, { lamp: true, y0: 3.1, top: 0xa87448, noColl: true });
      // 阁楼吊牌
      bx(g, 0.04, 0.9, 0.04, -2.2, 5.1, -6.66, M.steel, false);
      bx(g, 0.04, 0.9, 0.04, 2.2, 5.1, -6.66, M.steel, false);
      sign(g, '2F 自习区 · 地方志阅览室', 0, 4.62, -6.62, 0, 5.4, 0.5, { tw: 640, th: 96, bg: '#6f4a2c', fg: '#f8ecd0', size: 50 });

      // ---- 东侧楼梯（视觉，通阁楼；走交互点上下） ----
      var stepM = std(0xa87a4e, 0.66), stepM2 = std(0x9a6e44, 0.68);
      for (var si2 = 0; si2 < 12; si2++) {
        var topY = 0.1 + (si2 + 1) * 0.25;
        bx(g, 2.5, 0.26, 0.42, 12.9, topY - 0.13, -2.3 - si2 * 0.36, si2 % 2 ? stepM : stepM2, false);
      }
      // 扶手（两侧斜杆）
      [11.52, 14.28].forEach(function (hx) {
        var hr = bx(g, 0.07, 0.07, 5.1, hx, 2.62, -4.3, M.woodD, false); hr.rotation.x = 0.643;
        for (var hp = 0; hp < 4; hp++) {
          var pz = -2.5 - hp * 1.15, py = 0.3 + hp * 0.92;
          bx(g, 0.06, 0.98, 0.06, hx, py + 0.48, pz, M.woodD, false);
        }
      });
      coll(12.9, -4.45, 2.9, 4.6, 0, 3.0, 'r71_lib_stair');

      // ---- 借还总台（东南，进门右手） ----
      bx(g, 7.0, 1.02, 1.0, 6.8, 0.51, 6.6, M.wood, true);
      bx(g, 6.6, 0.82, 0.08, 6.8, 0.5, 7.12, std(0x6f4a2c, 0.7), false);
      bx(g, 7.25, 0.08, 1.14, 6.8, 1.06, 6.6, std(0xeee6d2, 0.5), false);
      bx(g, 6.6, 0.14, 0.1, 6.8, 0.09, 7.14, M.brass, false);
      coll(6.8, 6.6, 7.3, 1.25, 0, 1.15, 'r71_lib_desk');
      // 台面：显示器 / 扫码器 / 书堆 / 指示牌
      bx(g, 0.6, 0.4, 0.05, 4.6, 1.32, 6.5, std(0x1a222a, 0.4), false);
      bx(g, 0.52, 0.32, 0.02, 4.6, 1.32, 6.46, new THREE.MeshBasicMaterial({ color: 0x7fd2ff, toneMapped: false }), false);
      bx(g, 0.3, 0.1, 0.22, 5.1, 1.15, 7.02, M.dark, false);
      for (var bs = 0; bs < 4; bs++) bx(g, 0.5, 0.07, 0.36, 8.6 + (bs % 2) * 0.06, 1.14 + bs * 0.075, 6.55, std([0xc84a3a, 0x3f6ea8, 0xe2b23a, 0x4f8a5a][bs], 0.8), false);
      sign(g, '借还书 · 办读者证 · 咨询', 6.8, 1.72, 7.2, 0, 4.4, 0.42, { tw: 640, th: 80, bg: '#234a7a', fg: '#f4f8ff', size: 48 });
      person(g, 5.0, 0.02, 5.95, 0, { body: 0x6a8a6a, pants: 0x3a4a3a, s: 0.96 });
      person(g, 8.2, 0.02, 5.95, 0, { body: 0x8a6a8a, pants: 0x3a3a4a, s: 0.94 });
      // 总台旁还书车
      bx(g, 0.9, 0.5, 0.6, 10.2, 0.5, 6.9, std(0x8a9096, 0.5, 0.3), false);
      for (var cb = 0; cb < 5; cb++) bx(g, 0.12, 0.34, 0.5, 9.85 + cb * 0.17, 0.84, 6.9, std([0xc84a3a, 0x3f6ea8, 0xe2b23a, 0x4f8a5a, 0x8a5aa8][cb], 0.8), false);
      coll(10.2, 6.9, 1.0, 0.7, 0, 1.1, 'r71_lib_cart');

      // ---- 电子检索机 ×3 ----
      [-1.2, 0.3, 1.8].forEach(function (kx) {
        bx(g, 0.46, 1.0, 0.36, kx, 0.5, 7.2, std(0x3a4a5a, 0.5, 0.15), false);
        bx(g, 0.62, 0.42, 0.06, kx, 1.26, 7.14, std(0x141c24, 0.35), false);
        bx(g, 0.54, 0.34, 0.02, kx, 1.26, 7.1, new THREE.MeshBasicMaterial({ color: 0x8fe0ff, toneMapped: false }), false);
        coll(kx, 7.2, 0.56, 0.46, 0, 1.45, 'r71_lib_kiosk');
      });
      sign(g, '电 子 检 索', 0.3, 1.92, 7.2, 0, 1.9, 0.34, { tw: 320, th: 72, bg: '#234a7a', fg: '#f4f8ff', size: 44 });

      // ---- 书架区（阁楼下方两排） ----
      var shelfRows = [
        { z: -7.25, xs: [-12.0, -7.8, -3.6, 0.6, 4.8], seed: 1 },
        { z: -11.15, xs: [-12.0, -7.8, -3.6, 0.6, 4.8], seed: 4 }
      ];
      shelfRows.forEach(function (row, ri) {
        row.xs.forEach(function (sx, ci) {
          bookShelf(g, sx, row.z, 3.4, 2.5, 0, row.seed + ci * 3 + ri * 2, 0);
          coll(sx, row.z, 3.5, 0.62, 0, 2.6, 'r71_lib_shelf');
        });
      });
      // 书架端头导览牌
      sign(g, 'A–F 文学 · 历史 · 地理', 4.8, 2.82, -7.0, 0, 2.6, 0.26, { tw: 480, th: 64, bg: '#234a7a', fg: '#f4f8ff', size: 36 });
      sign(g, 'G–L 科普 · 自然 · 海洋', -7.8, 2.82, -7.0, 0, 2.6, 0.26, { tw: 480, th: 64, bg: '#2f6a52', fg: '#f4fff8', size: 36 });

      // ---- 阅读长桌区（中段 2×3） ----
      [-9.6, -3.6, 2.4].forEach(function (tx) {
        readTable(g, tx, -4.55, 2.8, 0, { lamp: true });
        readTable(g, tx, -1.75, 2.8, 0, { lamp: true });
      });
      // 桌边看书的读者
      person(g, -3.2, 0, -5.2, 0, { body: 0xb8cfe0, pants: 0x4a5560, s: 0.9 });
      person(g, 2.9, 0, -1.2, Math.PI, { body: 0xd8b0a0, pants: 0x4a5560, s: 0.9 });
      person(g, -10.0, 0, -4.2, 0, { body: 0x9ab8a0, pants: 0x505a50, s: 0.9 });

      // ---- 西侧：报刊阅览区 ----
      bx(g, 0.36, 1.8, 3.0, -16.55, 1.3, 0.4, M.wood, false);
      for (var nr = 0; nr < 3; nr++) {
        bx(g, 0.06, 0.7, 2.7, -16.36, 1.95 - nr * 0.6, 0.4, std(0xeee8d8, 0.85), false);
        bx(g, 0.02, 0.5, 2.4, -16.32, 1.95 - nr * 0.6, 0.4, std([0xcfd6dc, 0xe6d8c0, 0xd8d2c0][nr], 0.85), false);
      }
      coll(-16.5, 0.4, 0.5, 3.1, 0, 2.2, 'r71_lib_rack');
      // 阅览扶手椅 ×2 + 小圆几
      [[-14.6, 1.3], [-14.6, -0.9]].forEach(function (ac) {
        bx(g, 0.72, 0.44, 0.72, ac[0], 0.24, ac[1], std(0x5a7a5e, 0.88), false);
        bx(g, 0.72, 0.6, 0.16, ac[0] - 0.34, 0.68, ac[1], std(0x5a7a5e, 0.88), false);
        bx(g, 0.14, 0.42, 0.7, ac[0], 0.62, ac[1] - 0.36, std(0x4a6a4e, 0.88), false);
        bx(g, 0.14, 0.42, 0.7, ac[0], 0.62, ac[1] + 0.36, std(0x4a6a4e, 0.88), false);
        coll(ac[0], ac[1], 0.85, 0.85, 0, 0.7, 'r71_lib_chair');
      });
      cyl(g, 0.42, 0.42, 0.05, -15.35, 0.52, 0.2, M.wood, 16);
      cyl(g, 0.06, 0.1, 0.5, -15.35, 0.26, 0.2, M.woodD, 10);
      bx(g, 0.34, 0.05, 0.24, -15.3, 0.57, 0.15, std(0xeee8d8, 0.85), false);
      sign(g, '报 刊 阅 览', -16.34, 2.58, 0.4, Math.PI / 2, 2.4, 0.36, { tw: 420, th: 72, bg: '#2f6a52', fg: '#f4fff8', size: 46 });

      // ---- 西南：儿童绘本区 ----
      var rugM = std(0x6fa8a0, 0.95);
      bx(g, 7.2, 0.03, 6.6, -12.0, 0.03, 5.3, rugM, false);
      bx(g, 5.6, 0.034, 5.0, -12.0, 0.034, 5.3, std(0xe8c88a, 0.95), false);
      bookShelf(g, -15.6, 4.6, 4.2, 1.15, Math.PI / 2, 21, 0);
      coll(-15.6, 4.6, 0.66, 4.3, 0, 1.3, 'r71_lib_kid');
      bookShelf(g, -12.0, 8.0, 3.2, 1.0, Math.PI, 26, 0);
      coll(-12.0, 8.0, 3.3, 0.66, 0, 1.2, 'r71_lib_kid');
      // 软垫 + 小桌 + 玩偶
      [[-10.4, 4.2, 0xd8705a], [-9.6, 6.0, 0xe2b23a], [-13.2, 6.2, 0x4f8a9a]].forEach(function (cu) {
        cyl(g, 0.46, 0.5, 0.22, cu[0], 0.15, cu[1], std(cu[2], 0.95), 14);
      });
      var tt = cyl(g, 0.5, 0.5, 0.05, -11.6, 0.46, 4.7, std(0xe8d8b8, 0.7), 16);
      cyl(g, 0.07, 0.12, 0.42, -11.6, 0.23, 4.7, M.woodD, 10);
      // 小熊玩偶
      var bear = new THREE.Group(); bear.position.set(-12.6, 0.08, 6.6); bear.rotation.y = 0.6; g.add(bear);
      var bm = std(0xb07a4a, 0.92), bm2 = std(0xd8b890, 0.92);
      var bb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), bm); bb.position.y = 0.32; bear.add(bb);
      var bh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), bm); bh.position.y = 0.66; bear.add(bh);
      [[-0.16, 0.84], [0.16, 0.84]].forEach(function (e) { var m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), bm); m.position.set(e[0], e[1], 0); bear.add(m); });
      var bmz = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bm2); bmz.position.set(0, 0.62, 0.17); bear.add(bmz);
      [[-0.26, 0.34, 0], [0.26, 0.34, 0]].forEach(function (p) { var m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), bm); m.position.set(p[0], p[1], 0.06); bear.add(m); });
      sign(g, '儿童绘本 · 亲子共读', -15.48, 1.62, 4.6, Math.PI / 2, 3.2, 0.34, { tw: 520, th: 72, bg: '#d8705a', fg: '#fff8ec', size: 44 });

      // ---- 东南：新书推荐台 ----
      bx(g, 2.6, 0.9, 1.0, 13.6, 0.45, 4.6, M.wood, true);
      bx(g, 2.4, 0.36, 0.86, 13.6, 1.08, 4.6, std(0x6f4a2c, 0.7), false);
      for (var nb = 0; nb < 6; nb++) {
        var bxx = 12.55 + (nb % 3) * 0.72, bzz = 4.3 + Math.floor(nb / 3) * 0.55;
        bx(g, 0.5, 0.08, 0.38, bxx, 1.3 + Math.floor(nb / 3) * 0.02, bzz, std([0xc84a3a, 0x3f6ea8, 0xe2b23a, 0x4f8a5a, 0x8a5aa8, 0xd8783a][nb], 0.75), false);
      }
      coll(13.6, 4.6, 2.7, 1.1, 0, 1.4, 'r71_lib_new');
      sign(g, '新书推荐', 13.6, 1.98, 5.16, 0, 2.2, 0.36, { tw: 360, th: 72, bg: '#b8642a', fg: '#fff6e2', size: 46 });

      // 绿植
      plant(g, -16.0, 0.02, -6.9, 1.05); coll(-16.0, -6.9, 0.6, 0.6, 0, 1.0, 'r71_plant');
      plant(g, 16.0, 0.02, -5.2, 1.0); coll(16.0, -5.2, 0.6, 0.6, 0, 1.0, 'r71_plant');
      plant(g, 16.2, 0.02, 2.1, 0.95); coll(16.2, 2.1, 0.6, 0.6, 0, 1.0, 'r71_plant');

      addLight(g, -9, 5.0, 0, 0xfff0d2, 0.58, 30);
      addLight(g, 8, 5.0, 1, 0xfff0d2, 0.58, 30);
      addLight(g, 0, 5.0, 7, 0xfff0d2, 0.52, 24);

      // ---- 交互点 ----
      spot(def, 'r71_lib_desk', 6.8, 8.0, 2.4, '借还书 · 办读者证', function () {
        var G = XF.game;
        if (G.flag && G.flag('r71_lib_card')) {
          XF.ui.dialogue.start([{ name: '图书管理员', text: '读者证带了吗？没带也没关系，报名字就能借。自习区在二楼，靠窗的位子最抢手。' }]);
          return;
        }
        if (G.setFlag) G.setFlag('r71_lib_card', true);
        XF.ui.dialogue.start([
          { name: '图书管理员', text: '同学，办张读者证吗？免费，一次能借五本，借期三十天。' },
          { name: '小方', text: '办一张！我叫刘小方，方岛学院的。' },
          { name: '旁白', text: '管理员在卡上印好名字递过来：「办好了，方岛中心图书馆欢迎你。」' }
        ]);
      });
      spot(def, 'r71_lib_search', 0.3, 8.3, 2.0, '电子检索机 · 找一本书', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '屏幕上跳出检索框，小方敲下「方岛 海洋 图鉴」，结果第一行写着：馆藏 3 册，在架 2 册，索书号 Q95/08。' },
          { name: '小方', text: '（A–F 文学历史区在东边第一排……不对，索书号是 Q，在靠里的书架。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_lib_shelf', -3.6, -6.3, 2.2, '在书架间挑书', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '一排排书架齐到胸口以上，书脊按颜色和编号排成一道道矮墙，空气里是旧纸和新油墨混在一起的味道。' },
          { name: '小方', text: '（抽出一本讲潮汐的小册子，翻了两页，又小心地放回原位。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_lib_kids', -11.6, 5.3, 2.4, '儿童绘本区', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '矮矮的书架上摆满大开本绘本，地毯正中坐着一只掉了颗纽扣眼睛的棕熊玩偶，旁边几只彩色软垫被坐出了窝。' },
          { name: '小方', text: '（小时候妈妈也常带我来这里，一坐就是一下午。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_lib_paper', -13.8, 0.2, 2.2, '报刊阅览区 · 翻翻今天的报', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '架子上夹着《方岛日报》《海洋周报》《少年科学》，最新一期《方岛日报》头版是环岛路秋景的照片。' },
          { name: '小方', text: '（豆腐块大的角落里写着：方岛学院师生获青少年创新赛一等奖。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_lib_new', 13.6, 6.0, 2.0, '看新书推荐台', function () {
        if (XF.ui.hud) XF.ui.hud.toast('台面上摆着六本塑封新书，每本都夹着管理员手写的推荐卡：「这本讲鲸鱼的声音，很好看」。');
      });
      spot(def, 'r71_lib_stairs', 12.9, -1.2, 2.1, '沿楼梯上二层 · 自习区与地方志', function () {
        var P = XF.player;
        if (P) P.teleport(I.curOrigin.x + 12.4, 3.14, I.curOrigin.z - 7.6, Math.PI, true);
        XF.ui.hud.toast('上到二层 · 自习区 · 地方志阅览室');
      });
      spot(def, 'r71_lib_loft_down', 12.9, -7.8, 1.9, '下楼梯回一层', function () {
        var P = XF.player;
        if (P) P.teleport(I.curOrigin.x + 12.9, 0.1, I.curOrigin.z - 0.6, 0, true);
        XF.ui.hud.toast('回到一层大厅');
      }, { y: 3.1 });
      spot(def, 'r71_lib_loft_study', 3.6, -7.8, 2.2, '二层自习区 · 找个位子', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '阁楼上安静得只剩翻书声和笔尖沙沙声。绿罩台灯把桌面照成一小圈暖黄，窗外能看见整条街的行道树。' },
          { name: '小方', text: '（在这里写作业一定写得特别快……或者特别容易睡着。）', role: 'thought' }
        ]);
      }, { y: 3.1 });
      spot(def, 'r71_lib_loft_local', -7.4, -10.2, 2.4, '地方志阅览室 · 方岛旧志', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '书架上摆着一整套《方岛地方志》，最旧的一本扉页泛黄，夹着一张手绘的老渡口地图。' },
          { name: '小方', text: '（原来一百年前，方岛只有一条渔船码头和一座灯塔。）', role: 'thought' }
        ]);
      }, { y: 3.1 });
      spot(def, 'r71_lib_exit', 0, 11.2, 2.2, '走出中心图书馆', function () { I.exit(); });
    }
  });

  /* ============================================================
   * 5) 方岛青少年创新中心 · 创客大厅
   * ============================================================ */
  I.defs.push({
    id: 'r71_youth_innov', name: '方岛青少年创新中心 · 创客大厅',
    w: 30, d: 22, h: 5.4, origin: { x: 8760, z: 8780 },
    entry: { x: 0, z: 9.2, y: 0.1, ry: Math.PI },
    exitPos: { x: 388, z: -334.0, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 30, D = 22, H = 5.4;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      shell(g, W, D, H, {
        floorMap: 'r71_yic', floorBase: '#d4d8dc', floorLine: '#b4bcc4', floorRep: 10, floorStain: 0,
        wall: 0xf1f3f5, ceil: 0xe8ecf0, skirt: 0x8a949e, wain: 0x3d7ab0, wainCap: 0x2a5a8a,
        doorW: 3.4, doorH: 2.8, lamp: 0xf2f6ff, lampZ: 6.2
      });
      ceilLamps(g, W, D, H, 0xf2f6ff, 6.2);
      ceilLamps(g, W, D, H, 0xf2f6ff, -4.5);

      // 南墙窗、西墙窗
      [-9, 9].forEach(function (wx) { windowPanel(g, wx, 2.6, 10.94, 3.2, 2.0, Math.PI, 'street'); });
      windowPanel(g, -14.94, 2.7, -3.2, 2.6, 2.0, Math.PI / 2, 'street');

      // ---- 西北：玻璃编程教室（x -15..-4.5, z -11..-6） ----
      var roomW = std(0xe6ecf2, 0.7);
      // 东侧实墙
      bx(g, 0.16, 3.0, 5.0, -4.5, 1.5, -8.5, roomW, true);
      // 玻璃隔断（南面 z=-6，门洞 x -6.6..-5.0）
      bx(g, 8.3, 2.9, 0.06, -10.75, 1.55, -6.0, gl, false);
      bx(g, 0.45, 2.9, 0.06, -4.78, 1.55, -6.0, gl, false);
      // 门楣
      bx(g, 1.6, 0.5, 0.1, -5.8, 2.85, -6.0, std(0x2a5a8a, 0.6), false);
      // 竖框
      [-14.95, -12.5, -10.1, -7.7, -6.6, -5.0, -4.55].forEach(function (mx) { bx(g, 0.08, 3.0, 0.1, mx, 1.5, -6.0, std(0x2a5a8a, 0.55), false); });
      bx(g, 0.08, 3.0, 0.1, -4.5, 1.5, -6.0, std(0x2a5a8a, 0.55), false);
      bx(g, 10.5, 0.1, 0.14, -9.75, 3.0, -6.0, std(0x2a5a8a, 0.55), false);
      // 上部实墙 + 招牌
      bx(g, 10.5, 2.4, 0.14, -9.75, 4.2, -6.0, std(0xeef2f6, 0.8), false);
      sign(g, '少儿编程教室 · 图形化编程 / 机器人编程', -9.75, 4.25, -5.9, 0, 7.6, 0.52, { tw: 880, th: 96, bg: '#2a5a8a', fg: '#f2f8ff', size: 48 });
      coll(-10.8, -6.0, 8.4, 0.3, 0, 3.0, 'r71_yic_wall');
      coll(-4.75, -6.0, 0.52, 0.3, 0, 3.0, 'r71_yic_wall');
      coll(-4.5, -8.5, 0.34, 5.0, 0, 3.0, 'r71_yic_wall');
      // 室内：教师大屏（北墙）+ 代码条
      bx(g, 3.7, 1.95, 0.1, -9.6, 2.7, -10.86, M.dark, false);
      bx(g, 3.4, 0.06, 0.03, -9.6, 3.1, -10.8, new THREE.MeshBasicMaterial({ color: 0x2a5a8a, toneMapped: false }), false);
      sign(g, '当绿旗被点击 → 重复执行 10 次 → 移动 10 步 → 说「你好，方岛！」', -9.6, 3.32, -10.79, 0, 3.3, 0.3, { tw: 960, th: 64, bg: '#10202c', fg: '#7fe8b0', size: 30 });
      sign(g, '当 绿旗 被 点击', -9.6, 2.78, -10.79, 0, 3.3, 0.34, { tw: 640, th: 72, bg: '#f2c94c', fg: '#3a2a10', size: 46 });
      sign(g, '重复执行 10 次 { 移动 10 步 }', -9.6, 2.32, -10.79, 0, 3.3, 0.3, { tw: 720, th: 64, bg: '#e8843a', fg: '#fff8ec', size: 38 });
      sign(g, '说「你好，方岛！」', -9.6, 1.92, -10.79, 0, 2.4, 0.3, { tw: 620, th: 64, bg: '#4f8ad8', fg: '#f4faff', size: 38 });
      // 学生电脑桌 3 列 × 2 排
      var dk = std(0xc8d0d6, 0.6), dkT = std(0x8a96a0, 0.5), scM = new THREE.MeshBasicMaterial({ color: 0x8fe0ff, toneMapped: false });
      [-12.4, -9.6, -6.8].forEach(function (cx) {
        [-9.2, -7.25].forEach(function (cz) {
          bx(g, 1.72, 0.72, 0.62, cx, 0.36, cz, dk, true);
          bx(g, 1.76, 0.05, 0.68, cx, 0.75, cz, dkT, false);
          [-0.42, 0.42].forEach(function (ox) {
            bx(g, 0.48, 0.32, 0.05, cx + ox, 1.02, cz - 0.12, std(0x1a222a, 0.4), false);
            bx(g, 0.42, 0.26, 0.02, cx + ox, 1.02, cz - 0.09, scM, false);
            bx(g, 0.46, 0.03, 0.14, cx + ox, 0.8, cz + 0.12, std(0xd8dee2, 0.6), false);
            bx(g, 0.4, 0.05, 0.4, cx + ox, 0.44, cz + 0.56, std(0x3a7ab0, 0.8), false);
            bx(g, 0.4, 0.44, 0.05, cx + ox, 0.66, cz + 0.74, std(0x3a7ab0, 0.8), false);
            bx(g, 0.05, 0.44, 0.05, cx + ox, 0.22, cz + 0.56, std(0x5a6a76, 0.5), false);
          });
          coll(cx, cz + 0.12, 1.84, 1.26, 0, 1.0, 'r71_yic_desk');
        });
      });
      person(g, -10.9, 0.02, -6.8, Math.PI, { body: 0xf0a23a, pants: 0x3a4a5a, s: 0.88 });
      person(g, -6.1, 0.02, -9.0, 0, { body: 0x5a9a6a, pants: 0x3a4a5a, s: 0.86 });

      // ---- 中部：机器人擂台 ----
      var RX = 5.5, RZ = 0.5;
      bx(g, 6.2, 0.3, 6.2, RX, 0.15, RZ, std(0x2c3640, 0.6), true);
      bx(g, 6.0, 0.035, 6.0, RX, 0.315, RZ, std(0x1f6a8a, 0.85), false);
      // 场地白线 + 中线
      [[-2.85, 0, 0.06, 5.8], [2.85, 0, 0.06, 5.8], [0, -2.85, 5.8, 0.06], [0, 2.85, 5.8, 0.06]].forEach(function (l) {
        bx(g, l[2], 0.012, l[3], RX + l[0], 0.338, RZ + l[1], std(0xeeeeee, 0.7), false);
      });
      bx(g, 0.05, 0.012, 5.8, RX, 0.338, RZ, std(0xeeeeee, 0.7), false);
      sign(g, '1', RX - 1.5, 0.35, RZ, -Math.PI / 2, 0.5, 0.5, { tw: 64, th: 64, bg: '#1f6a8a', fg: '#ffffff', size: 48 });
      sign(g, '2', RX + 1.5, 0.35, RZ, -Math.PI / 2, 0.5, 0.5, { tw: 64, th: 64, bg: '#1f6a8a', fg: '#ffffff', size: 48 });
      // 两台小机器人
      function robot(gx, gz, col, col2) {
        var grp = new THREE.Group(); grp.position.set(gx, 0.33, gz); g.add(grp);
        bx(grp, 0.5, 0.34, 0.44, 0, 0.32, 0, std(col, 0.45, 0.3), true);
        bx(grp, 0.36, 0.22, 0.32, 0, 0.62, 0, std(0xe8ecf0, 0.5), true);
        bx(grp, 0.26, 0.08, 0.04, 0, 0.63, 0.17, new THREE.MeshBasicMaterial({ color: 0x5fd8ff, toneMapped: false }), false);
        bx(grp, 0.06, 0.06, 0.3, -0.3, 0.34, 0.1, std(col2, 0.45, 0.3), false); // 机械臂
        bx(grp, 0.06, 0.06, 0.3, 0.3, 0.34, 0.1, std(col2, 0.45, 0.3), false);
        [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(function (p) {
          var w = cyl(grp, 0.09, 0.09, 0.07, p[0], 0.09, p[1], M.black, 10); w.rotation.z = Math.PI / 2;
        });
        return grp;
      }
      robot(RX - 1.5, RZ - 0.6, 0xc8342b, 0x2a3138);
      robot(RX + 1.5, RZ + 0.7, 0x2a5a9a, 0x8a96a0);
      // 四角立柱 + 顶架 + 吊牌 + 灯条
      [[-3.0, -3.0], [3.0, -3.0], [-3.0, 3.0], [3.0, 3.0]].forEach(function (p) {
        bx(g, 0.1, 3.5, 0.1, RX + p[0], 1.75, RZ + p[1], std(0xf0a23a, 0.5), false);
      });
      bx(g, 6.1, 0.1, 0.1, RX, 3.5, RZ - 3.0, std(0x2a3138, 0.5), false);
      bx(g, 6.1, 0.1, 0.1, RX, 3.5, RZ + 3.0, std(0x2a3138, 0.5), false);
      bx(g, 0.1, 0.1, 6.1, RX - 3.0, 3.5, RZ, std(0x2a3138, 0.5), false);
      bx(g, 0.1, 0.1, 6.1, RX + 3.0, 3.5, RZ, std(0x2a3138, 0.5), false);
      bx(g, 5.0, 0.06, 0.22, RX, 3.46, RZ, new THREE.MeshBasicMaterial({ color: 0xeaf6ff, toneMapped: false }), false);
      bx(g, 0.04, 0.5, 0.04, RX - 2.6, 3.85, 0.5, M.steel, false);
      bx(g, 0.04, 0.5, 0.04, RX + 2.6, 3.85, 0.5, M.steel, false);
      sign(g, '方岛少年杯 · 机器人挑战赛', RX, 4.3, RZ + 0.02, 0, 5.2, 0.52, { tw: 880, th: 96, bg: '#f0a23a', fg: '#3a2408', size: 50 });
      sign(g, '方岛少年杯 · 机器人挑战赛', RX, 4.3, RZ - 0.02, Math.PI, 5.2, 0.52, { tw: 880, th: 96, bg: '#f0a23a', fg: '#3a2408', size: 50 });
      coll(RX, RZ, 6.4, 6.4, 0, 0.62, 'r71_yic_ring');

      // ---- 西南：3D 打印工坊（靠西墙） ----
      bx(g, 0.95, 0.85, 5.6, -13.6, 0.43, 2.6, std(0xc8d0d6, 0.65), true);
      bx(g, 1.05, 0.06, 5.7, -13.6, 0.88, 2.6, std(0x8a96a0, 0.5), false);
      [0.9, 2.4, 3.9].forEach(function (pz, pi) {
        bx(g, 0.62, 0.66, 0.62, -13.6, 1.24, pz, std(0x2a3138, 0.5), true);
        bx(g, 0.48, 0.5, 0.03, -13.3, 1.24, pz, std(0x8a96a0, 0.3, 0.3), false); // 打印舱视窗
        bx(g, 0.16, 0.12, 0.16, -13.29, 1.02, pz, std([0xf0a23a, 0x5a9ad8, 0xe8843a][pi], 0.6), false); // 打印件
        var sp = cyl(g, 0.16, 0.16, 0.08, -13.6, 1.68, pz, std([0xe84a3a, 0x3a8a5a, 0x3a6ad8][pi], 0.5), 14); sp.rotation.z = Math.PI / 2;
      });
      // 墙面模型架 + 耗材架
      bx(g, 0.34, 0.05, 5.0, -14.6, 2.25, 2.6, M.wood, false);
      for (var md = 0; md < 7; md++) {
        var mcol = [0xe8843a, 0x3a8ad8, 0x4f9a5a, 0xe8b23a, 0xb05aa8, 0xc84a3a, 0x6a9aa8][md];
        bx(g, 0.2 + (md % 3) * 0.08, 0.16 + (md % 2) * 0.14, 0.2, -14.45, 2.36 + (md % 2) * 0.07, 0.5 + md * 0.68, std(mcol, 0.6), false);
      }
      bx(g, 0.34, 0.05, 5.0, -14.6, 2.95, 2.6, M.wood, false);
      var fcols = [0xc84a3a, 0xe8843a, 0xe8c23a, 0x4f9a5a, 0x3a8ad8, 0x8a5aa8, 0x2a3138, 0xe8e0d0];
      for (var fs = 0; fs < 8; fs++) {
        var sp2 = cyl(g, 0.15, 0.15, 0.07, -14.55, 3.14, 0.5 + fs * 0.6, std(fcols[fs], 0.5), 14); sp2.rotation.z = Math.PI / 2;
      }
      sign(g, '3D 打印工坊', -14.78, 3.85, 2.6, Math.PI / 2, 3.2, 0.5, { tw: 520, th: 96, bg: '#2a5a8a', fg: '#f2f8ff', size: 52 });
      coll(-13.6, 2.6, 1.15, 5.8, 0, 1.0, 'r71_yic_3dp');

      // ---- 东北：航模 / 无人机展台 ----
      bx(g, 5.6, 0.8, 1.8, 6.5, 0.4, -8.4, M.wood, true);
      bx(g, 5.8, 0.06, 1.95, 6.5, 0.83, -8.4, std(0xeef2f4, 0.55), false);
      coll(6.5, -8.4, 5.9, 2.0, 0, 1.3, 'r71_yic_model');
      function planeModel(gx, gy, gz, col, sc, ry) {
        var grp = new THREE.Group(); grp.position.set(gx, gy, gz); grp.rotation.y = ry || 0; grp.scale.setScalar(sc || 1); g.add(grp);
        bx(grp, 0.16, 0.14, 1.1, 0, 0, 0, std(col, 0.5), true); // 机身
        bx(grp, 1.6, 0.04, 0.3, 0, 0.04, -0.05, std(0xeef2f4, 0.6), false); // 主翼
        bx(grp, 0.7, 0.03, 0.18, 0, 0.1, -0.5, std(0xeef2f4, 0.6), false); // 尾翼
        bx(grp, 0.04, 0.26, 0.2, 0, 0.16, -0.52, std(col, 0.5), false); // 垂尾
        var prop = cyl(grp, 0.24, 0.24, 0.03, 0, 0, 0.58, std(0x8a96a0, 0.4, 0.3), 12); prop.rotation.x = Math.PI / 2;
        return grp;
      }
      bx(g, 0.06, 0.34, 0.06, 5.2, 1.02, -8.4, M.steel, false);
      planeModel(5.2, 1.24, -8.4, 0xc8342b, 1.0, 0.5);
      bx(g, 0.06, 0.34, 0.06, 7.4, 1.02, -8.6, M.steel, false);
      planeModel(7.4, 1.24, -8.6, 0x2a5a9a, 0.9, -0.6);
      // 无人机（四旋翼）
      var dr = new THREE.Group(); dr.position.set(6.4, 1.02, -7.9); g.add(dr);
      bx(dr, 0.36, 0.1, 0.36, 0, 0, 0, std(0x2a3138, 0.5), false);
      [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]].forEach(function (p) {
        bx(dr, 0.3, 0.04, 0.06, p[0] * 0.6, 0.04, p[1] * 0.6, std(0x2a3138, 0.5), false).rotation.y = Math.atan2(p[0], p[1]);
        var rot = cyl(dr, 0.2, 0.2, 0.02, p[0], 0.14, p[1], std(0x5a6a76, 0.35, 0.3), 12);
      });
      // 吊挂航模 ×2
      [[1.5, 3.7, -7.6, 0xe8b23a, 1.6, 0.4], [10.2, 3.6, -7.2, 0x4f9a5a, 1.3, -0.5]].forEach(function (pm) {
        bx(g, 0.03, 1.2, 0.03, pm[0], pm[1] + 0.72, pm[2], M.steel, false);
        planeModel(pm[0], pm[1], pm[2], pm[3], pm[4], pm[5]);
      });
      sign(g, '航模 · 无人机展台', 6.5, 2.0, -7.25, 0, 3.4, 0.42, { tw: 520, th: 80, bg: '#234a7a', fg: '#f4f8ff', size: 46 });

      // ---- 东墙北：荣誉墙（奖杯柜） ----
      bx(g, 0.6, 2.3, 3.7, 14.45, 1.15, -7.6, M.wood, true);
      bx(g, 0.06, 1.9, 3.4, 14.1, 1.15, -7.6, std(0xeef2f4, 0.5, 0.1), false);
      for (var tr = 0; tr < 6; tr++) {
        var tz = -9.0 + tr * 0.56, ty = 1.72 + (tr % 2) * 0.56, tx = 14.08;
        cyl(g, 0.12, 0.1, 0.06, tx - 0.02, ty - 0.22, tz, std(tr % 3 === 0 ? 0xd8b23a : tr % 3 === 1 ? 0xc8ced4 : 0xc88a5a, 0.35, 0.45), 12);
        cyl(g, 0.03, 0.04, 0.16, tx - 0.02, ty - 0.1, tz, std(0xd8b23a, 0.35, 0.45), 8);
        var cup = cyl(g, 0.11, 0.06, 0.18, tx - 0.02, ty + 0.04, tz, std(tr % 3 === 0 ? 0xe8c24a : tr % 3 === 1 ? 0xc8ced4 : 0xd89a6a, 0.3, 0.5), 12);
      }
      bx(g, 0.1, 0.1, 3.5, 14.16, 1.3, -7.6, std(0x2a5a8a, 0.6), false);
      sign(g, '荣誉墙 · 方岛少年创客', 13.95, 2.78, -7.6, -Math.PI / 2, 3.6, 0.46, { tw: 640, th: 80, bg: '#1c3c6a', fg: '#f2d27a', size: 46 });
      coll(14.4, -7.6, 0.8, 3.8, 0, 2.4, 'r71_yic_honor');

      // ---- 东墙中：3D 打印耗材墙 ----
      bx(g, 0.08, 2.0, 4.4, 14.88, 1.95, 2.2, std(0xe8d8b8, 0.8), false);
      for (var row = 0; row < 3; row++) {
        for (var col2 = 0; col2 < 6; col2++) {
          var sp3 = cyl(g, 0.15, 0.15, 0.09, 14.72, 1.35 + row * 0.6, 0.55 + col2 * 0.66, std(fcols[(row * 6 + col2) % fcols.length], 0.5), 14);
          sp3.rotation.z = Math.PI / 2;
        }
      }
      sign(g, '3D 打印耗材墙 · 自选配色', 14.8, 3.2, 2.2, -Math.PI / 2, 4.0, 0.46, { tw: 640, th: 80, bg: '#2a5a8a', fg: '#f2f8ff', size: 44 });
      coll(14.75, 2.2, 0.45, 4.5, 0, 2.6, 'r71_yic_mat');

      // ---- 西南：签到处 / 前台 ----
      bx(g, 3.4, 1.0, 0.9, -7, 0.5, 6.4, std(0x3d7ab0, 0.6), true);
      bx(g, 3.55, 0.08, 1.02, -7, 1.04, 6.4, std(0xeef2f4, 0.5), false);
      coll(-7, 6.4, 3.6, 1.06, 0, 1.15, 'r71_yic_front');
      bx(g, 0.55, 0.38, 0.05, -7.9, 1.3, 6.35, std(0x1a222a, 0.4), false);
      bx(g, 0.48, 0.3, 0.02, -7.9, 1.3, 6.31, new THREE.MeshBasicMaterial({ color: 0x8fe0ff, toneMapped: false }), false);
      for (var fm = 0; fm < 4; fm++) bx(g, 0.3, 0.05, 0.22, -5.75, 1.1 + fm * 0.024, 6.4 + (fm % 2) * 0.04, std([0xf0a23a, 0x3d7ab0, 0x4f9a5a, 0xc8342b][fm], 0.7), false);
      sign(g, '签到处 · 活动咨询', -7, 1.62, 6.9, 0, 2.8, 0.38, { tw: 480, th: 72, bg: '#f0a23a', fg: '#3a2408', size: 44 });
      person(g, -7, 0.02, 5.75, 0, { body: 0xf0a23a, pants: 0x3a4a5a, s: 0.96, vest: 0x3d7ab0 });

      // 绿植
      plant(g, -13.8, 0.02, 9.4, 1.0); coll(-13.8, 9.4, 0.6, 0.6, 0, 1.0, 'r71_plant');
      plant(g, 13.4, 0.02, 9.2, 1.0); coll(13.4, 9.2, 0.6, 0.6, 0, 1.0, 'r71_plant');

      addLight(g, -8, 4.7, 0, 0xeaf4ff, 0.55, 28);
      addLight(g, 7, 4.7, 0, 0xeaf4ff, 0.55, 28);
      addLight(g, 0, 4.7, 7, 0xfff4e6, 0.48, 20);

      // ---- 交互点 ----
      spot(def, 'r71_yic_desk', -7, 7.9, 2.0, '签到处 · 领参观手环', function () {
        XF.ui.dialogue.start([
          { name: '创新中心老师', text: '欢迎来到方岛青少年创新中心！今天编程教室和机器人擂台都有体验课，3D 打印工坊可以看作品。' },
          { name: '小方', text: '（递过来一只橙色手环，上面印着「创客 · 探索 · 分享」。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_yic_code', -5.8, -5.2, 2.0, '推门进 · 编程教室', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '推门进去，两排电脑屏幕泛着淡蓝的光，墙上大屏正在示范一段图形化程序：当绿旗被点击、重复执行、移动十步。' },
          { name: '小方', text: '（原来游戏和机器人背后，都是这样一行一行搭出来的。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_yic_code2', -9.6, -10.35, 1.8, '看老师的大屏幕 · 试写一段程序', function () {
        XF.ui.dialogue.start([
          { name: '编程老师', text: '兴趣是最好的老师。想不想上来把「说你好」改成「说方岛你好」？拖一块积木就行。' },
          { name: '小方', text: '（拖动积木的那一刻，屏幕上的小猫真的开口说话了。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_yic_robot', 1.6, 0.6, 2.3, '机器人擂台 · 看机器人对战', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '蓝白配色的小机器人顶着机械臂，在赛场中线两侧对峙；几颗亮蓝色指示灯一闪一闪，像在互相打量。' },
          { name: '小方', text: '（听说擂台赛的规则是：失落的机器人推出去就算输，赢的那台能晋级市里决赛。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_yic_3dp', -12.4, 2.7, 2.2, '3D 打印工坊', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '三台打印机并排立在操作台上，喷头在玻璃舱里不紧不慢地来回移动，一层一层吐出一只小船的轮廓。架子上的耗材卷排了一整面墙，五颜六色。' },
          { name: '小方', text: '（原来「打印」也能打印出立体的东西……下次想打一个方岛灯塔模型。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_yic_model', 6.5, -6.9, 2.2, '航模 · 无人机展台', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '展台上停着一红一蓝两架固定翼航模，桨叶被小心地收在机头；四旋翼无人机张开四个旋翼，像一只蓄势待发的机械蜻蜓。头顶还吊着两架。' },
          { name: '小方', text: '（听说飞行社团周末会去康岛海边试飞。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_yic_honor', 12.9, -7.6, 2.0, '荣誉墙 · 看看方岛少年的奖杯', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '木柜里六座奖杯高低错落，有金色的、银色的，还有一座旧旧的铜杯——铭牌写着「方岛区首届青少年机器人大赛一等奖」。' },
          { name: '小方', text: '（柜子最上层还空着，大概是在等下一座奖杯。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_yic_mat', 13.4, 2.2, 2.0, '3D 打印耗材墙 · 挑一卷颜色', function () {
        if (XF.ui.hud) XF.ui.hud.toast('墙上挂着十八卷打印耗材，从珊瑚红到海玻璃绿排成三行——旁边的小牌子写着：「用完请放回原处，记得称重登记」。');
      });
      spot(def, 'r71_yic_exit', 0, 10.0, 2.2, '走出青少年创新中心', function () { I.exit(); });
    }
  });

  /* ============================================================
   * 6) 全息生态互动馆 · 序厅与生态展厅
   * ============================================================ */
  var _ecoDataTex = null;
  function ecoScreenTex() {
    if (_ecoDataTex) return _ecoDataTex;
    var c = document.createElement('canvas'); c.width = 768; c.height = 384; var x = c.getContext('2d');
    x.fillStyle = '#07181c'; x.fillRect(0, 0, 768, 384);
    x.strokeStyle = '#1a4a52'; x.lineWidth = 2; x.strokeRect(6, 6, 756, 372);
    x.fillStyle = '#7fe8ff'; x.font = 'bold 34px sans-serif'; x.textBaseline = 'middle';
    x.fillText('方岛生态实时监测', 30, 44);
    x.fillStyle = '#3a8a96'; x.font = '18px sans-serif'; x.fillText('FANGDAO ECOLOGY LIVE · 数据每小时更新', 30, 78);
    var rows = [
      ['近海海温', '24.6 ℃', 0.72, '#4fd0e8'],
      ['空气质量 · 优', 'AQI 28', 0.86, '#6fe09a'],
      ['红树林覆盖', '186 公顷', 0.64, '#5fd88a'],
      ['湿地越冬水鸟', '1,240 只', 0.78, '#f0c84a'],
      ['珊瑚礁恢复', '72 %', 0.72, '#f08a6a'],
      ['潮汐水位', '+1.8 m', 0.56, '#8ab8f0']
    ];
    rows.forEach(function (r, i) {
      var y = 122 + i * 40;
      x.fillStyle = '#bfe8f0'; x.font = '22px sans-serif'; x.fillText(r[0], 34, y);
      x.fillStyle = '#173a40'; x.fillRect(300, y - 9, 360, 18);
      x.fillStyle = r[3]; x.fillRect(300, y - 9, 360 * r[2], 18);
      x.fillStyle = '#e8f8fc'; x.font = 'bold 20px sans-serif'; x.fillText(r[1], 676, y);
    });
    var t = new THREE.CanvasTexture(c); if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    _ecoDataTex = t; return t;
  }

  I.defs.push({
    id: 'r71_eco_hall', name: '全息生态互动馆 · 序厅与生态展厅',
    w: 32, d: 24, h: 6.0, origin: { x: 8920, z: 8780 },
    entry: { x: 0, z: 10.0, y: 0.1, ry: Math.PI },
    exitPos: { x: 1052, z: 434.4, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 32, D = 24, H = 6.0;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      shell(g, W, D, H, {
        floorMap: 'r71_eco', floorBase: '#2a3e40', floorLine: '#1e2f31', floorRep: 10, floorStain: 1,
        wall: 0x143638, ceil: 0x0c2224, skirt: 0x0a1e20, wain: 0x0f2a2c, wainCap: 0x2a6a6e,
        doorW: 3.6, doorH: 2.9, lamp: 0x9fe8ff, lampZ: 2.5
      });
      ceilLamps(g, W, D, H, 0x9fe8ff, 2.5);
      ceilLamps(g, W, D, H, 0x9fe8ff, -8.5);
      sign(g, '全息生态互动馆', 0, 3.9, 11.86, Math.PI, 6.2, 0.72, { tw: 640, th: 96, bg: '#0f2a2c', fg: '#9fe8ff', size: 62 });

      // ---- 入口导览牌（西侧墙） ----
      bx(g, 2.6, 1.7, 0.08, -6.6, 1.95, 10.9, std(0x123436, 0.7), false);
      sign(g, '参观导览', -6.6, 2.62, 10.85, Math.PI, 1.6, 0.3, { tw: 320, th: 64, bg: '#2a6a6e', fg: '#eafcff', size: 40 });
      sign(g, '① 全息穹顶  ② 珊瑚礁生态缸  ③ 湿地微缩景观  ④ 四季生态墙  ⑤ 生态数据大屏', -6.6, 2.1, 10.85, Math.PI, 2.4, 0.26, { tw: 960, th: 64, bg: '#123436', fg: '#bfe8f0', size: 34 });
      sign(g, '⑥ 纪念章盖章处（东侧）', -6.6, 1.72, 10.85, Math.PI, 2.0, 0.24, { tw: 560, th: 64, bg: '#123436', fg: '#bfe8f0', size: 34 });

      // ---- 闸机（x -3.6 / -1.2 / 1.2 / 3.6，z=7.2） ----
      [-3.6, -1.2, 1.2, 3.6].forEach(function (tx) {
        bx(g, 0.34, 1.0, 0.95, tx, 0.5, 7.2, std(0x8a9aa2, 0.4, 0.25), true);
        bx(g, 0.36, 0.05, 0.8, tx, 1.03, 7.2, std(0xe8f4f8, 0.5), false);
        bx(g, 0.16, 0.05, 0.16, tx, 1.07, 7.55, new THREE.MeshBasicMaterial({ color: 0x5fe89a, toneMapped: false }), false);
        bx(g, 0.16, 0.05, 0.16, tx, 1.07, 6.85, new THREE.MeshBasicMaterial({ color: 0x5fe89a, toneMapped: false }), false);
        coll(tx, 7.2, 0.42, 1.0, 0, 1.05, 'r71_eco_gate');
      });
      // 半开的玻璃闸门
      [-2.4, 0, 2.4].forEach(function (lx) {
        bx(g, 0.72, 0.7, 0.04, lx - 0.14, 0.64, 7.55, gl, false).rotation.y = -0.5;
        bx(g, 0.72, 0.7, 0.04, lx + 0.14, 0.64, 6.85, gl, false).rotation.y = 0.5;
      });
      bx(g, 8.4, 0.07, 0.5, 0, 1.45, 7.2, std(0x123436, 0.6), false);
      sign(g, '扫码 / 感应手环 入园', 0, 1.45, 7.48, 0, 3.0, 0.34, { tw: 420, th: 64, bg: '#1a4a52', fg: '#9fe8ff', size: 40 });

      // ---- 中央：全息穹顶（中心 0, -0.8） ----
      var holo = new THREE.Group(); holo.position.set(0, 0, -0.8); g.add(holo);
      cyl(holo, 4.3, 4.3, 0.2, 0, 0.1, 0, std(0x16282c, 0.5, 0.15), 40);
      cyl(holo, 3.9, 3.9, 0.05, 0, 0.22, 0, std(0x0e1c20, 0.35, 0.2), 40);
      var ringM = new THREE.Mesh(new THREE.RingGeometry(3.85, 4.2, 48), new THREE.MeshBasicMaterial({ color: 0x5fd8f0, toneMapped: false, side: THREE.DoubleSide }));
      ringM.rotation.x = -Math.PI / 2; ringM.position.set(0, 0.235, 0); holo.add(ringM);
      // 全息光束（上宽下窄的透明锥）
      var coneM = new THREE.MeshBasicMaterial({ color: 0x5fd8f0, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
      var cone = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 0.5, 4.2, 36, 1, true), coneM);
      cone.position.y = 2.3; holo.add(cone);
      // 悬浮环
      [[1.35, 1.5, 0.5], [2.15, 2.35, 0.35], [2.95, 3.2, 0.22]].forEach(function (rr) {
        var tor = new THREE.Mesh(new THREE.TorusGeometry(rr[0], 0.025, 6, 44), new THREE.MeshBasicMaterial({ color: 0x8fe8ff, transparent: true, opacity: rr[2] + 0.2, toneMapped: false }));
        tor.rotation.x = Math.PI / 2; tor.position.y = rr[1]; holo.add(tor);
      });
      // 悬浮生态剪影：鱼 ×3、海龟、飞鸟 ×3、气泡
      var holM = new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.72, toneMapped: false });
      var holM2 = new THREE.MeshBasicMaterial({ color: 0x6fd8e8, transparent: true, opacity: 0.5, toneMapped: false });
      [[-1.4, 1.8, 0.6, 0.55, 0.35], [0.9, 2.5, -0.5, 0.7, -0.4], [1.7, 1.3, 0.8, 0.45, 0.2]].forEach(function (f) {
        var fg = new THREE.Group(); fg.position.set(f[0], f[1], f[2]); fg.rotation.y = f[4] || 0; holo.add(fg);
        var body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), holM); body.scale.set(1, 0.6, 1.9); fg.add(body);
        var tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), holM); tail.rotation.x = -Math.PI / 2; tail.position.z = -0.5; fg.add(tail);
      });
      // 海龟
      var tg = new THREE.Group(); tg.position.set(-0.4, 1.1, 1.2); tg.rotation.y = 0.7; holo.add(tg);
      var tShell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), holM); tShell.scale.set(1, 0.34, 1.25); tg.add(tShell);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), holM); head.position.set(0.36, 0.02, 0); tg.add(head);
      [[-0.2, 0.34, 0.12], [0.2, 0.34, 0.1], [-0.2, 0.1, -0.3], [0.2, 0.1, -0.3]].forEach(function (p) {
        var fl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.14), holM2); fl.position.set(p[2], p[1], p[0]); fl.rotation.y = p[0] > 0 ? 0.5 : -0.5; tg.add(fl);
      });
      // 飞鸟
      [[-2.0, 3.3, -1.0], [0.4, 3.7, 0.4], [2.1, 3.2, -0.6], [1.0, 3.9, -1.4], [-1.0, 3.5, 1.1]].forEach(function (b, bi) {
        var bg = new THREE.Group(); bg.position.set(b[0], b[1], b[2]); bg.rotation.y = bi * 0.7; holo.add(bg);
        var w1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.1), holM); w1.position.x = -0.2; w1.rotation.z = 0.35; bg.add(w1);
        var w2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.1), holM); w2.position.x = 0.2; w2.rotation.z = -0.35; bg.add(w2);
      });
      // 气泡
      for (var bb = 0; bb < 10; bb++) {
        var bub = new THREE.Mesh(new THREE.SphereGeometry(0.04 + (bb % 3) * 0.02, 6, 5), holM2);
        bub.position.set(Math.sin(bb * 1.7) * 2.2, 0.6 + (bb % 5) * 0.62, Math.cos(bb * 2.3) * 1.8); holo.add(bub);
      }
      // 顶部环形灯圈 + 4 束光柱
      var halo = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.07, 8, 48), new THREE.MeshBasicMaterial({ color: 0xbfefff, toneMapped: false }));
      halo.rotation.x = Math.PI / 2; holo.add(halo); halo.position.y = 5.2;
      [[-2.6, -2.6], [2.6, -2.6], [-2.6, 2.6], [2.6, 2.6]].forEach(function (p) {
        var beam = cyl(holo, 0.035, 0.035, 4.8, p[0], 2.75, p[1], new THREE.MeshBasicMaterial({ color: 0x8fe8ff, transparent: true, opacity: 0.35, toneMapped: false }), 6);
      });
      coll(0, -0.8, 8.6, 8.6, 0, 0.6, 'r71_eco_dome');

      // ---- 西墙：珊瑚礁生态缸（z -7.5..4.5） ----
      bx(g, 0.95, 0.9, 12.1, -15.2, 0.45, -1.5, std(0x18282a, 0.7), true);
      bx(g, 0.06, 2.0, 11.9, -15.62, 2.0, -1.5, std(0x1a6a8a, 0.7, 0, 0x0a2a3a), false); // 背板（微发光）
      bx(g, 0.78, 0.14, 11.9, -15.28, 0.97, -1.5, std(0xd8c898, 0.95), false); // 沙床
      bx(g, 0.05, 2.05, 12.0, -14.85, 2.02, -1.5, gl, false); // 正面玻璃
      bx(g, 1.02, 0.16, 12.3, -15.2, 3.1, -1.5, std(0x0e1e20, 0.6), false);
      bx(g, 1.02, 0.1, 12.3, -15.2, 0.95, -1.5, std(0x0e1e20, 0.6), false);
      [-7.55, 4.55].forEach(function (ez) { bx(g, 1.0, 2.3, 0.16, -15.2, 2.02, ez, std(0x0e1e20, 0.6), false); });
      // 顶部灯条
      bx(g, 0.16, 0.05, 11.2, -15.35, 3.02, -1.5, new THREE.MeshBasicMaterial({ color: 0xbfefff, toneMapped: false }), false);
      // 水草
      for (var sw = 0; sw < 14; sw++) {
        var swz = -7.0 + sw * 0.82, swh = 0.7 + (sw % 4) * 0.28;
        bx(g, 0.07, swh, 0.12, -15.48 + (sw % 2) * 0.1, 1.04 + swh / 2, swz, std(0x2f8a4a, 0.9), false);
        bx(g, 0.06, swh * 0.6, 0.1, -15.36 + (sw % 2) * 0.08, 1.0 + swh * 0.3, swz + 0.25, std(0x3a9a5a, 0.9), false);
      }
      // 珊瑚（半球簇 / 枝状 / 扇状）
      var cc = [0xe8848a, 0xf0a24a, 0xa06ad8, 0x4ad0b8, 0xe86a5a, 0xf0d05a];
      for (var cr = 0; cr < 11; cr++) {
        var cz2 = -6.6 + cr * 1.05, cm = std(cc[cr % cc.length], 0.85);
        if (cr % 3 === 0) {
          var dome = new THREE.Mesh(new THREE.SphereGeometry(0.26 + (cr % 2) * 0.08, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), cm);
          dome.position.set(-15.3, 1.03, cz2); g.add(dome);
        } else if (cr % 3 === 1) {
          for (var br = 0; br < 3; br++) {
            var cb = cyl(g, 0.05, 0.07, 0.42 + br * 0.1, -15.32 + br * 0.04, 1.2 + br * 0.05, cz2 + (br - 1) * 0.12, cm, 8);
            cb.rotation.x = (br - 1) * 0.35;
          }
        } else {
          bx(g, 0.08, 0.5, 0.7, -15.34, 1.3, cz2, cm, false);
        }
        // 礁石
        if (cr % 2 === 0) bx(g, 0.3, 0.2, 0.4, -15.34, 1.1, cz2 + 0.4, std(0x4a5458, 0.9), false);
      }
      // 鱼群
      [[-15.1, 1.7, -5.8, 0xf0a23a, 0.14], [-15.0, 2.3, -4.2, 0xe85a4a, 0.12], [-15.15, 1.5, -2.2, 0xf0d05a, 0.15], [-14.98, 2.2, -0.6, 0x4ab8e8, 0.13], [-15.1, 1.8, 1.4, 0xf08a5a, 0.14], [-15.02, 2.4, 3.0, 0xf0e05a, 0.12]].forEach(function (f) {
        var fish = new THREE.Mesh(new THREE.SphereGeometry(f[4], 8, 6), std(f[3], 0.5));
        fish.scale.set(0.55, 0.9, 1.7); fish.position.set(f[0], f[1], f[2]); g.add(fish);
        var ft = new THREE.Mesh(new THREE.ConeGeometry(f[4] * 0.6, f[4] * 1.2, 4), std(f[3], 0.5));
        ft.rotation.x = -Math.PI / 2; ft.position.set(f[0], f[1], f[2] - f[4] * 2.0); g.add(ft);
      });
      bx(g, 0.3, 0.04, 0.9, -15.05, 1.4, -3.2, std(0xf0a23a, 0.5), false); // 小丑鱼藏身的海葵
      sign(g, '珊瑚礁生态缸 · 方岛近海', -14.8, 3.45, -1.5, Math.PI / 2, 5.0, 0.46, { tw: 640, th: 80, bg: '#0f2a2c', fg: '#9fe8ff', size: 46 });
      coll(-15.1, -1.5, 1.3, 12.3, 0, 3.2, 'r71_eco_tank');
      addLight(g, -13.6, 2.5, -1.5, 0x5fd0ff, 0.55, 13);

      // ---- 东侧：湿地微缩模型（中心 10.2, -1.5） ----
      bx(g, 5.2, 0.82, 3.0, 10.2, 0.41, -1.5, std(0x263638, 0.7), true);
      bx(g, 5.3, 0.06, 3.1, 10.2, 0.85, -1.5, std(0x0e1c20, 0.5), false);
      // 玻璃罩
      bx(g, 5.0, 0.95, 0.04, 10.2, 1.35, -3.0, gl, false);
      bx(g, 5.0, 0.95, 0.04, 10.2, 1.35, 0.0, gl, false);
      bx(g, 0.04, 0.95, 3.0, 7.7, 1.35, -1.5, gl, false);
      bx(g, 0.04, 0.95, 3.0, 12.7, 1.35, -1.5, gl, false);
      bx(g, 5.1, 0.04, 3.1, 10.2, 1.84, -1.5, gl, false);
      // 模型内容
      bx(g, 4.8, 0.08, 2.8, 10.2, 0.9, -1.5, std(0x3a6a4a, 0.92), false); // 草地基底
      bx(g, 2.4, 0.06, 1.4, 9.4, 0.94, -1.2, std(0x4a9ac8, 0.3, 0.1, 0x123a4a), false); // 水面
      bx(g, 1.1, 0.06, 0.5, 9.0, 0.98, -1.0, std(0x5aa87a, 0.92), false); // 浅滩
      var mound = cyl(g, 0.5, 1.0, 0.28, 12.0, 1.04, -1.9, std(0x6a8a4a, 0.92), 14); // 小土丘
      // 芦苇
      for (var rd = 0; rd < 14; rd++) {
        var rz = -2.4 + (rd % 7) * 0.34, rx = 8.1 + Math.floor(rd / 7) * 0.42 + (rd % 3) * 0.1;
        bx(g, 0.03, 0.36 + (rd % 3) * 0.08, 0.03, rx, 1.14, rz, std(0x7a9a3a, 0.9), false);
        if (rd % 2 === 0) bx(g, 0.05, 0.12, 0.05, rx, 1.32 + (rd % 3) * 0.06, rz, std(0x8a5a3a, 0.9), false);
      }
      // 木栈道
      for (var bw = 0; bw < 9; bw++) bx(g, 0.3, 0.03, 0.16, 9.0 + bw * 0.34, 1.0, -2.2 + bw * 0.12, std(0xb08a5a, 0.8), false);
      // 观鸟屋
      bx(g, 0.42, 0.34, 0.36, 11.8, 1.14, -1.0, std(0xa87a4e, 0.85), false);
      bx(g, 0.52, 0.06, 0.46, 11.8, 1.34, -1.0, std(0x5a3a22, 0.8), false);
      bx(g, 0.18, 0.08, 0.04, 11.8, 1.17, -0.82, std(0xe8dcc0, 0.8), false);
      // 微型水鸟 ×4
      [[8.6, 1.06, -0.7], [9.6, 1.06, -1.5], [10.4, 1.06, -0.9], [11.2, 1.09, -2.3]].forEach(function (bd) {
        var b2 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), std(0xf0f0ea, 0.85)); b2.scale.set(1, 0.8, 1.4); b2.position.set(bd[0], bd[1], bd[2]); g.add(b2);
        bx(g, 0.03, 0.05, 0.03, bd[0] + 0.07, bd[1] + 0.03, bd[2] + 0.02, std(0xf0c84a, 0.7), false);
        bx(g, 0.02, 0.06, 0.02, bd[0], bd[1] - 0.07, bd[2], std(0x2a3138, 0.8), false);
      });
      coll(10.2, -1.5, 5.5, 3.3, 0, 1.95, 'r71_eco_wetland');
      sign(g, '湿地微缩景观 · 候鸟驿站', 10.2, 2.15, 0.15, 0, 4.2, 0.42, { tw: 640, th: 80, bg: '#0f2a2c', fg: '#9fe8ff', size: 44 });

      // ---- 北墙东：四季生态墙（x 4.8..15） ----
      var seasons = [
        ['春 · 候鸟北归', 0x4f9a6a, '#4f9a6a', '#f4fff6'],
        ['夏 · 红树林繁茂', 0x2f8a8a, '#2f8a8a', '#f0ffff'],
        ['秋 · 滩涂观鸟季', 0xd88a3a, '#d88a3a', '#fff8ec'],
        ['冬 · 越冬水鸟', 0x4a7ab0, '#4a7ab0', '#f2f8ff']
      ];
      seasons.forEach(function (s, i) {
        var sx = 6.05 + i * 2.5;
        bx(g, 2.3, 1.95, 0.08, sx, 2.95, -11.86, std(s[1], 0.85), false);
        bx(g, 2.14, 0.9, 0.06, sx, 3.42, -11.8, std(0xf4f8f4, 0.9), false);
        bx(g, 2.14, 0.34, 0.06, sx, 2.84, -11.8, std(s[1], 0.8), false);
        sign(g, s[0], sx, 2.2, -11.78, 0, 2.1, 0.42, { tw: 420, th: 80, bg: s[2], fg: s[3], size: 44 });
      });
      sign(g, '方岛四季 · 生态画卷', 9.8, 4.35, -11.8, 0, 6.0, 0.5, { tw: 640, th: 80, bg: '#0f2a2c', fg: '#9fe8ff', size: 48 });

      // ---- 北墙西：生态数据大屏 ----
      bx(g, 5.5, 2.6, 0.14, -9, 3.25, -11.85, std(0x0a1418, 0.5), false);
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 2.28), new THREE.MeshBasicMaterial({ map: ecoScreenTex(), toneMapped: false }));
      scr.position.set(-9, 3.25, -11.76); g.add(scr);
      bx(g, 5.7, 0.08, 0.1, -9, 4.62, -11.76, new THREE.MeshBasicMaterial({ color: 0x5fd8f0, toneMapped: false }), false);
      sign(g, '生态数据 · 实时看板', -9, 4.95, -11.78, 0, 4.2, 0.42, { tw: 480, th: 72, bg: '#0f2a2c', fg: '#9fe8ff', size: 44 });

      // ---- 东南：纪念章盖章处 ----
      cyl(g, 0.34, 0.4, 1.0, 12.6, 0.5, 8.4, std(0x1a4a52, 0.6), 16);
      bx(g, 0.5, 0.42, 0.5, 12.6, 1.22, 8.4, std(0x2a6a6e, 0.5, 0.15), true);
      cyl(g, 0.15, 0.17, 0.12, 12.6, 1.5, 8.4, std(0xc8342b, 0.45), 14);
      bx(g, 0.08, 0.3, 0.08, 12.6, 1.68, 8.4, M.woodD, false);
      bx(g, 0.4, 0.05, 0.4, 12.6, 1.44, 8.4, std(0xe8dcc0, 0.8), false);
      coll(12.6, 8.4, 0.85, 0.85, 0, 1.6, 'r71_eco_stamp');
      sign(g, '纪念章 · 盖章留念', 12.6, 2.15, 8.4, 0, 2.4, 0.36, { tw: 420, th: 72, bg: '#f0a23a', fg: '#3a2408', size: 44 });

      // 绿植
      plant(g, -13.6, 0.02, 9.4, 1.05); coll(-13.6, 9.4, 0.6, 0.6, 0, 1.0, 'r71_plant');
      plant(g, 14.2, 0.02, 5.8, 0.98); coll(14.2, 5.8, 0.6, 0.6, 0, 1.0, 'r71_plant');

      addLight(g, 0, 4.5, -0.8, 0x9fe8ff, 0.85, 23);
      addLight(g, -11, 4.4, 4, 0xfff0d8, 0.5, 20);
      addLight(g, 10.5, 4.4, 4, 0xfff0d8, 0.5, 20);
      addLight(g, 0, 4.6, 8, 0xbfeaff, 0.5, 18);

      // ---- 交互点 ----
      spot(def, 'r71_eco_gate', 0, 8.5, 2.2, '扫码过闸机', function () {
        var G = XF.game;
        if (G.flag && G.flag('r71_eco_entered')) { XF.ui.hud.toast('闸机「嘀」了一声，绿色箭头亮起——请进。'); return; }
        if (G.setFlag) G.setFlag('r71_eco_entered', true);
        XF.ui.dialogue.start([
          { name: '旁白', text: '感应手环贴近读卡区，「嘀」的一声轻响，玻璃闸门缓缓向两侧打开，绿色的通行箭头亮了起来。' },
          { name: '小方', text: '（正前方就是全息穹顶，一片淡蓝色的光从地面升起来。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_eco_dome', 0, 4.7, 2.4, '全息穹顶 · 看方岛海底', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '淡蓝色的光束从圆形地台升起，海龟慢悠悠地划过光幕，鱼群绕着光环打转，几只海鸟掠过穹顶——整个方岛近海像被装进了一只水晶球。' },
          { name: '小方', text: '（原来抬头看海、低头看天，是这种感觉。）', role: 'thought' },
          { name: '旁白', text: '地台上的铭牌写着：全息穹顶每天整点演示 5 分钟「方岛四季海」主题秀。' }
        ]);
      });
      spot(def, 'r71_eco_tank', -13.2, -1.5, 2.4, '珊瑚礁生态缸 · 近看小鱼', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '十二米长的生态缸像一面会呼吸的墙：沙床上珊瑚东一簇西一簇，粉的、橙的、紫的；水草随着水流轻轻摇摆，六条小鱼在礁石间钻来钻去。' },
          { name: '小方', text: '（一条蓝色的小鱼躲在海葵里，只露出半个尾巴。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_eco_wetland', 8.2, 0.6, 2.3, '湿地微缩景观 · 找候鸟', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '玻璃罩里的微缩湿地做得极细致：弯曲的木栈道穿过芦苇荡，观鸟屋亮着灯，几只白色水鸟立在浅滩上，像是在等潮水退去。' },
          { name: '小方', text: '（按这个比例，芦苇比我还高。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_eco_seasons', 9.8, -10.2, 2.3, '四季生态墙 · 看方岛的春夏秋冬', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '春·候鸟北归、夏·红树林繁茂、秋·滩涂观鸟季、冬·越冬水鸟——四幅灯箱一字排开，把方岛湿地的四季都收在了同一面墙上。' },
          { name: '小方', text: '（原来冬天的方岛，也这么热闹。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_eco_screen', -9, -9.8, 2.4, '生态数据大屏 · 看实时监测', function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '大屏上六行条形图缓缓跳动：近海海温 24.6℃、空气质量优、红树林 186 公顷、越冬水鸟 1,240 只、珊瑚礁恢复 72%、潮汐水位 +1.8 米。' },
          { name: '小方', text: '（每个数字背后，都有人在岛上认认真真地记录。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_eco_stamp', 12.3, 7.3, 2.0, '盖一枚生态馆纪念章', function () {
        if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast('「咔哒」——纪念章盖好了，印面是一只小海龟，下面写着「方岛全息生态互动馆」。');
      });
      spot(def, 'r71_eco_exit', 0, 11.0, 2.2, '走出全息生态互动馆', function () { I.exit(); });
    }
  });

  /* ============================================================
   * 6.5) 方岛医院 · 东侧急诊通道（实体雨棚 / 双扇玻璃门 / 地面标线 / 24H 灯箱）
   *      原 city.js 只在南立面挂了一块「急诊通道」牌子，没有真正的急诊入口；
   *      这里在东立面靠东南角补一条可走到的 24H 急诊通道，与救护车停靠位相邻。
   * ============================================================ */
  function buildHospitalER(scene) {
    if (!scene || scene.userData._r71HospER) return;
    scene.userData._r71HospER = true;
    var G0 = new THREE.Group(); G0.name = 'r71_hosp_er'; scene.add(G0);
    var y0 = 0.18;
    var white = std(0xf1f3f0, 0.82), steel = std(0xa8b4ba, 0.45, 0.35), apron = std(0xdfe2df, 0.88);
    var red = new THREE.MeshStandardMaterial({ color: 0xc4271f, roughness: 0.5, metalness: 0, emissive: 0x4a0d09 });
    var redPaint = std(0xb9352c, 0.72);
    var pMat = XF.world.glass.mat('pane');
    // 落客区地坪（与门廊齐平的可行走垫层）
    bx(G0, 14.2, 0.12, 11.2, 731.2, y0 - 0.06, -563, apron, false);
    if (XF.world.addPad) XF.world.addPad(724.1, 738.3, -568.6, -557.4, y0, 'hosp_er');
    // 门框 + 红沿口（东立面 x=724 外挑）
    bx(G0, 0.56, 3.15, 0.42, 724.24, y0 + 1.575, -565.0, white, false);
    bx(G0, 0.56, 3.15, 0.42, 724.24, y0 + 1.575, -561.0, white, false);
    bx(G0, 0.56, 0.52, 4.42, 724.24, y0 + 3.41, -563.0, red, false);
    // 双扇玻璃自动门
    bx(G0, 0.08, 2.86, 1.86, 724.16, y0 + 1.43, -563.95, pMat, false);
    bx(G0, 0.08, 2.86, 1.86, 724.16, y0 + 1.43, -562.05, pMat, false);
    // 雨棚（10 × 8）+ 红色沿口
    bx(G0, 10.2, 0.26, 8.2, 729.3, y0 + 3.95, -563, white, false);
    bx(G0, 10.3, 0.42, 0.14, 729.3, y0 + 3.78, -558.92, red, false);
    bx(G0, 10.3, 0.42, 0.14, 729.3, y0 + 3.78, -567.08, red, false);
    bx(G0, 0.14, 0.42, 8.2, 734.42, y0 + 3.78, -563, red, false);
    // 雨棚立柱（带碰撞）
    [-559.7, -566.3].forEach(function (cz) {
      cyl(G0, 0.16, 0.16, 3.8, 733.5, y0 + 1.9, cz, steel, 10);
      if (XF.world.addBox) XF.world.addBox(733.5, cz, 0.52, 0.52, -1, y0 + 3.9, 'hosp_er_col');
    });
    // 棚顶红十字灯箱（面向东侧来车）
    bx(G0, 0.26, 1.5, 0.5, 729.6, y0 + 4.83, -563, red, false);
    bx(G0, 0.26, 0.5, 1.5, 729.6, y0 + 4.83, -563, red, false);
    var mt = XF.world.mats;
    function erSign(text, x, y, z, ry, w, h, opt) {
      if (!mt || !mt.textTexture) return;
      opt = opt || {};
      var tex = mt.textTexture(text, { w: opt.tw || 768, h: opt.th || 128, bg: opt.bg || '#c4271f', fg: opt.fg || '#ffffff', size: opt.size || 56, borderColor: 'rgba(255,255,255,.55)' });
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      m.position.set(x, y, z); m.rotation.y = ry || 0; if (opt.rx) m.rotation.x = opt.rx; if (opt.rz) m.rotation.z = opt.rz; G0.add(m);
    }
    erSign('急诊 24H · EMERGENCY', 734.5, y0 + 3.99, -563, Math.PI / 2, 6.8, 0.86, { tw: 1024, size: 62 });
    erSign('急诊通道 · 救护车专用', 729.3, y0 + 3.99, -558.93, 0, 7.6, 0.86, { bg: '#f4f6f3', fg: '#c4271f', tw: 1024, size: 60 });
    erSign('急诊入口', 724.1, y0 + 2.35, -559.3, Math.PI / 2, 1.9, 0.5, { tw: 512, size: 46 });
    // 地面导引：红色边线 + 「急诊通道 · 请勿占用」地贴
    bx(G0, 12.6, 0.015, 0.14, 730.6, y0 + 0.008, -566.4, redPaint, false);
    bx(G0, 12.6, 0.015, 0.14, 730.6, y0 + 0.008, -559.6, redPaint, false);
    erSign('急 诊 通 道 · 请 勿 占 用', 731.4, y0 + 0.02, -563, 0, 7.6, 1.05, { bg: '#dfe2df', fg: '#b9352c', tw: 1024, size: 64, rx: -Math.PI / 2 });
    // 这组是运行时才挂进场景的，标记 noCull 避免远景距离剔除在重建列表时把它漏掉
    G0.traverse(function (o) { o.userData.noCull = true; });
  }

  /* ============================================================
   * 6.6) 方岛之眼 · 售票厅窗口 + 南门观光电梯入口 + 观光层电梯/交互升级（R71）
   *      塔体外观见 transit.js（R58 平安金融中心式重做），不重复建模；
   *      这里补齐：西侧售票厅真正可买票（80 方币）→ 塔下南门凭票乘观光电梯上 255m 观光层；
   *      观光层内补电梯门、邮筒/留声亭/全息地图/贝壳椅/望远镜/下行动线，出口改回塔外南广场。
   * ============================================================ */
  function buildEyeEntrance(scene) {
    if (!scene || scene.userData._r71EyeGate) return;
    scene.userData._r71EyeGate = true;
    var G0 = new THREE.Group(); G0.name = 'r71_eye_gate'; scene.add(G0);
    var gy = 0.3;                                   // 塔基广场面（transit.js plaza 顶面 0.3）
    var woodD = M.woodD, brass = M.brass, steel = M.steel, dark = M.dark;
    var pMat = XF.world.glass.mat('pane');
    var yellow = std(0xe8b83a, 0.6);
    // ---- 售票厅窗口（西侧 kiosk 朝东：x=114.6±3.2，z=252±5.5 → 门脸 x=117.84）----
    bx(G0, 0.46, 0.1, 3.4, 118.02, gy + 1.06, 252.0, woodD, false);
    bx(G0, 0.34, 0.12, 3.4, 118.02, gy + 1.66, 252.0, woodD, false);
    bx(G0, 0.06, 0.56, 3.2, 118.02, gy + 1.36, 252.0, pMat, false);
    [-1.66, 1.66].forEach(function (dz) { bx(G0, 0.4, 1.62, 0.14, 118.02, gy + 0.86, 252.0 + dz, woodD, false); });
    bx(G0, 0.08, 1.62, 0.08, 118.02, gy + 0.86, 252.0, woodD, false);
    sign(G0, '售票 9:00–21:00 · 成人 80 方币', 118.34, gy + 1.94, 252.0, Math.PI / 2, 3.0, 0.34, { bg: '#0d5d7a', fg: '#eaf8ff', tw: 768, size: 44 });
    // 排队导流柱 + 红带
    var qzs = [249.2, 250.9, 252.6, 254.3];
    qzs.forEach(function (qz) {
      cyl(G0, 0.055, 0.075, 1.0, 119.5, gy + 0.5, qz, brass, 10);
      cyl(G0, 0.16, 0.18, 0.06, 119.5, gy + 0.03, qz, dark, 12);
    });
    var beltM = std(0xb3262a, 0.8);
    for (var qi = 0; qi < qzs.length - 1; qi++) bx(G0, 0.035, 0.07, qzs[qi + 1] - qzs[qi], 119.5, gy + 0.92, (qzs[qi] + qzs[qi + 1]) / 2, beltM, false);
    // ---- 南门观光电梯入口：导视立牌 + 地面导引条 ----
    bx(G0, 0.56, 0.14, 0.56, 155.6, gy + 0.07, 287.2, dark, false);
    bx(G0, 0.16, 1.86, 0.16, 155.6, gy + 1.0, 287.2, brass, false);
    bx(G0, 2.0, 0.92, 0.12, 155.6, gy + 2.2, 287.2, std(0x0d4f6a, 0.6), false);
    sign(G0, '观光电梯 · 上方岛之眼观光层 255m', 155.6, gy + 2.42, 287.27, 0, 1.9, 0.3, { bg: '#0d4f6a', fg: '#ffe9b8', tw: 1024, size: 44 });
    sign(G0, '请由此进站 · 凭票乘梯', 155.6, gy + 2.04, 287.27, 0, 1.7, 0.26, { bg: '#0d4f6a', fg: '#bfe8ff', tw: 768, size: 40 });
    if (XF.world.addCircle) XF.world.addCircle(155.6, 287.2, 0.42, gy - 0.2, gy + 2.7, 'r71_eye_sign');
    [149.1, 150.9].forEach(function (sx) { bx(G0, 0.16, 0.014, 3.8, sx, gy + 0.012, 286.5, yellow, false); });
    for (var ar = 0; ar < 4; ar++) bx(G0, 0.5, 0.014, 0.16, 150, gy + 0.013, 288.9 - ar * 0.8, yellow, false).rotation.y = 0.62;
    G0.traverse(function (o) { o.userData.noCull = true; });
  }
  function eyeToast(m) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(m); }
  function eyeSay(lines) { if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start(lines); }
  function upgradeEyeObs() {
    var G = XF.game, def = I.list && I.list.observation;
    if (!G || !def || !def.group || def._r71Up) return;
    def._r71Up = true;
    // 出口改到塔外南门广场（原 (150,275) 落在塔身 r29.4 碰撞圈内，出来就被挤回去）
    def.exitPos = { x: 150, z: 287.9, y: 0.2, ry: Math.PI };
    var g = def.group, o = def.origin;
    var brass = M.brass, steel = M.steel, dark = M.dark;
    // 观光电梯门（南侧，贴玻璃幕墙内侧）
    bx(g, 2.5, 0.2, 0.28, 0, 2.5, 6.55, brass, false);
    bx(g, 0.2, 2.5, 0.28, -1.15, 1.25, 6.55, brass, false);
    bx(g, 0.2, 2.5, 0.28, 1.15, 1.25, 6.55, brass, false);
    bx(g, 0.98, 2.36, 0.12, -0.5, 1.18, 6.56, steel, false);
    bx(g, 0.98, 2.36, 0.12, 0.5, 1.18, 6.56, steel, false);
    bx(g, 0.05, 2.36, 0.15, 0, 1.18, 6.56, dark, false);
    bx(g, 0.26, 0.36, 0.06, 1.42, 2.7, 6.58, std(0x14232e, 0.4), false);
    bx(g, 0.2, 0.16, 0.05, 1.42, 2.72, 6.55, new THREE.MeshBasicMaterial({ color: 0x7fe4ff }), false);
    sign(g, '观光电梯 · 255m ⇅ 1F 售票厅', 0, 2.86, 6.4, Math.PI, 2.0, 0.26, { bg: '#0e2434', fg: '#aee8ff', tw: 768, size: 42 });
    [-1.5, 1.5].forEach(function (hx) { bx(g, 0.06, 0.06, 0.5, hx, 1.05, 6.42, brass, false); });
    function reg(id, lx, lz, r, label, action) {
      if (G.getInteractable(id)) return;
      G.registerInteractable({ id: id, interior: 'observation', x: o.x + lx, z: o.z + lz, r: r, label: label, action: action });
    }
    reg('r71_eye_post', 2.2, -4.7, 1.8, '高空邮筒 · 寄一张明信片（5 方币）', function () {
      if (!G.spend(5)) { eyeToast('方币不够，明信片 5 方币一张'); return; }
      G.addItem('postcard', 1);
      eyeToast('明信片投进高空邮筒——邮戳上印着「方岛之眼 · 255m」');
    });
    reg('r71_eye_scope', -2.7, 2.3, 1.7, '投币望远镜 · 看看栖霞社区', function () {
      if (!G.spend(2)) { eyeToast('望远镜投币 2 方币，口袋里的硬币不够了'); return; }
      eyeSay([
        { name: '旁白', text: '投了两枚方币，望远镜里的方岛一下子拉到了眼前：栖霞社区的红瓦屋顶一排排挤在海边，楼下的小广场上有人遛猫。' },
        { name: '小方', text: '（从 255 米往下看，连家门口那棵大榕树都只有一粒绿豆那么大。）', role: 'thought' }
      ]);
    });
    reg('r71_eye_booth', -4.2, -2.3, 1.8, '玻璃留声亭 · 听一段方岛之声', function () {
      eyeSay([
        { name: '旁白', text: '留声亭里缓缓转着的老唱片，放着海浪、海鸥和一段口琴曲——《方岛之眼》，七十年前在岛上传唱过的调子。' },
        { name: '小方', text: '（隔着玻璃，好像真能听见码头传来的汽笛声。）', role: 'thought' }
      ]);
    });
    reg('r71_eye_map', 1.5, 1.5, 1.7, '发光全岛地图 · 找找小方家', function () {
      eyeSay([
        { name: '旁白', text: '脚下的发光地图把整座方岛铺在玻璃地板上：栖霞社区、学城、方岛之眼、中心商场、跨海大桥……每一处都亮着小小的光点。' },
        { name: '小方', text: '（我踩在海边那粒最亮的光点上——原来从这里看，家离学校这么近。）', role: 'thought' }
      ]);
    });
    reg('r71_eye_shell', 4.1, 2.2, 1.7, '贝壳座椅 · 坐一会儿歇歇脚', function () {
      eyeToast('陷进贝壳座椅里，暖烘烘的，像被海浪轻轻托着晃了一下');
    });
    (G.interactables || []).forEach(function (it) {
      if (it.interior !== 'observation') return;
      if (it.id === 'exit' || it._spotAct === 'exit') it.label = '乘观光电梯下行 · 返回塔下广场';
    });
  }

  /* ============================================================
   * 6.7) 方岛学院 · 中学部（实验楼 / 连廊教学楼 / 中央大操场看台）
   *      + 大学部（学生宿舍 1 栋 / 大学生活服务中心 / 林荫坡道）
   *      校园北坡地形自南向北由 0m 缓升到 8m：大学部两栋楼做成吊脚台地（石砌台基 + 台阶 pad 可走上去），
   *      不削地形、不悬空。全部外观用 Builder 合并网格（每个材质 1 个 draw call）。
   * ============================================================ */

  /* ---- 7.1 中学部实验楼 · 科学大厅（净高 5.2m） ---- */
  I.defs.push({
    id: 'r71_mid_lab', name: '方岛学院 · 中学部实验楼',
    w: 28, d: 20, h: 5.2, origin: { x: 9300, z: 9000 },
    entry: { x: 0, z: 8.2, y: 0.1, ry: Math.PI },
    exitPos: { x: 764, z: -750.5, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 28, D = 20, H = 5.2;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      shell(g, W, D, H, {
        floorMap: 'r71_midlab', floorBase: '#d5dde0', floorLine: '#b6c2c8', floorRep: 7, floorStain: 1,
        wall: 0xeef1ee, ceil: 0xf1f4f2, skirt: 0xc6d0d4, wain: 0xa7bcc6, wainCap: 0x5f7f8f,
        doorW: 3.4, doorH: 2.9, lamp: 0xeaf6ff, lampZ: 3.0
      });
      ceilLamps(g, W, D, H, 0xeaf6ff, -5.0);
      sign(g, '中学部实验楼 · 科学大厅', 0, 3.9, 9.86, Math.PI, 5.6, 0.62, { bg: '#1d4a5e', fg: '#f2f8f4', size: 60 });

      // ---- 西侧：实验员值班台（登记 · 领参观证） ----
      bx(g, 0.75, 0.95, 3.2, -9.4, 0.48, 4.6, M.white, true);
      bx(g, 0.88, 0.06, 3.36, -9.4, 0.98, 4.6, M.woodD, false);
      bx(g, 0.05, 0.5, 3.1, -9.01, 0.62, 4.6, std(0x2a6a8a, 0.6), false);
      bx(g, 0.5, 0.05, 0.36, -9.3, 1.04, 5.3, M.white, false);
      cyl(g, 0.05, 0.05, 0.22, -9.35, 1.14, 4.0, M.red, 10);
      sign(g, '实验员值班台 · 登记领参观证', -8.98, 1.28, 4.6, Math.PI / 2, 2.9, 0.34, { bg: '#2b6b4a', fg: '#f2fff4', tw: 640, size: 40 });
      person(g, -10.5, 0, 4.6, Math.PI / 2, { body: 0xf0f2f4, pants: 0x46525e, cap: true, capMat: std(0xf6f9fb, 0.8) });
      coll(-9.4, 4.6, 1.1, 3.3, 0, 1.05, 'r71_lab_desk');
      coll(-10.5, 4.6, 0.7, 0.7, 0, 1.8, 'r71_lab_staff');

      // ---- 中央实验展示台（显微镜 / 试管架 / 培养皿） ----
      bx(g, 6.4, 0.9, 2.2, 0.5, 0.45, -1.5, std(0xe8ecec, 0.7), true);
      bx(g, 6.56, 0.08, 2.36, 0.5, 0.94, -1.5, std(0x35424a, 0.5), false);
      coll(0.5, -1.5, 6.7, 2.5, 0, 1.0, 'r71_lab_bench');
      // 显微镜 ×3
      [-1.5, 0.5, 2.4].forEach(function (mx) {
        bx(g, 0.3, 0.07, 0.36, mx, 1.02, -1.5, M.dark, false);
        cyl(g, 0.035, 0.045, 0.36, mx, 1.22, -1.62, M.dark, 8);
        cyl(g, 0.055, 0.055, 0.2, mx, 1.3, -1.44, M.brass, 10);
        bx(g, 0.24, 0.03, 0.2, mx, 1.07, -1.44, M.dark, false);
      });
      // 试管架
      bx(g, 0.74, 0.05, 0.2, 1.5, 1.02, -0.82, M.wood, false);
      [0xe86a5a, 0x5aa8e8, 0x6ac86a, 0xe8c05a, 0xb07ae0].forEach(function (c, ti) {
        cyl(g, 0.035, 0.035, 0.24, 1.24 + ti * 0.13, 1.12, -0.82, std(c, 0.25), 8);
      });
      // 培养皿
      [[-0.6, -0.82], [-0.2, -0.9], [3.3, -1.0]].forEach(function (p) {
        cyl(g, 0.16, 0.16, 0.04, p[0], 1.0, p[1], gl, 14);
        cyl(g, 0.12, 0.12, 0.02, p[0], 0.99, p[1], std(0xd8b86a, 0.8), 12);
      });

      // ---- 北墙西段：藻类培养罐（生物实验区，呼应能源中心/生物实验楼） ----
      bx(g, 5.8, 0.85, 1.1, -7.0, 0.42, -9.1, M.white, true);
      bx(g, 6.0, 0.06, 1.2, -7.0, 0.88, -9.1, M.dark, false);
      for (var ti = 0; ti < 3; ti++) {
        var tx = -8.6 + ti * 1.6;
        cyl(g, 0.56, 0.56, 2.0, tx, 1.92, -9.1, gl, 18);
        cyl(g, 0.45, 0.45, 1.5, tx, 1.72, -9.1, std(0x4aa85a, 0.3, 0, 0x123a1e), 14);
        cyl(g, 0.6, 0.6, 0.14, tx, 2.98, -9.1, M.steel, 16);
        bx(g, 0.06, 0.04, 0.9, tx, 2.88, -9.1, new THREE.MeshBasicMaterial({ color: 0xbfefff, toneMapped: false }), false);
        for (var bb = 0; bb < 4; bb++) {
          var bub = new THREE.Mesh(new THREE.SphereGeometry(0.045 + (bb % 2) * 0.02, 6, 5), std(0x9fe0a8, 0.3, 0, 0x3a8a4a));
          bub.position.set(tx + Math.sin(bb * 2.1 + ti) * 0.26, 1.15 + bb * 0.34, -9.1 + Math.cos(bb * 1.7) * 0.2); g.add(bub);
        }
      }
      sign(g, '藻类培养罐 · 生物实验区', -7.0, 3.5, -8.86, 0, 4.2, 0.4, { tw: 640, th: 64, bg: '#1d4a5e', fg: '#eaf8ff', size: 40 });
      coll(-7.0, -9.0, 6.2, 1.6, 0, 3.1, 'r71_lab_tanks');

      // ---- 东侧：玻璃隔断实验区（上课中，不可进入） ----
      bx(g, 0.08, 2.9, 7.2, 9.0, 1.5, -4.7, gl, false);
      bx(g, 0.12, 0.12, 7.4, 9.0, 3.0, -4.7, M.steel, false);
      [-8.3, -5.7, -3.1, -0.5].forEach(function (pz) { bx(g, 0.14, 2.9, 0.12, 9.0, 1.5, pz, M.steel, false); });
      bx(g, 0.2, 3.0, 4.4, 9.0, 1.5, 6.6, M.white, false);
      coll(9.0, -2.6, 0.3, 13.0, 0, 3.2, 'r71_lab_glass');
      sign(g, '生物 · 化学实验区（上课中）', 8.88, 2.4, -4.7, -Math.PI / 2, 3.8, 0.4, { bg: '#2b6b4a', fg: '#f2fff4', tw: 640, size: 40 });
      // 隔断后的实验台 / 通风橱 / 试剂架（实景）
      bx(g, 3.2, 0.88, 1.3, 11.3, 0.44, -6.6, std(0xe8ecec, 0.7), false);
      bx(g, 3.3, 0.07, 1.4, 11.3, 0.92, -6.6, std(0x35424a, 0.5), false);
      bx(g, 3.2, 0.88, 1.3, 11.3, 0.44, -3.4, std(0xe8ecec, 0.7), false);
      bx(g, 3.3, 0.07, 1.4, 11.3, 0.92, -3.4, std(0x35424a, 0.5), false);
      bx(g, 2.2, 2.5, 1.2, 12.2, 1.25, -8.1, M.white, false);              // 通风橱
      bx(g, 1.6, 1.1, 0.06, 12.2, 1.65, -7.48, gl, false);
      bx(g, 1.3, 0.05, 0.34, 12.2, 1.0, -7.45, new THREE.MeshBasicMaterial({ color: 0xffe7a8, toneMapped: false }), false);
      // 试剂瓶排
      [0xe86a5a, 0x5aa8e8, 0xe8c05a, 0x6ac86a, 0xb07ae0, 0x5ad0c8].forEach(function (c, ri) {
        cyl(g, 0.06, 0.07, 0.24, 10.0 + ri * 0.5, 1.07, -6.6, std(c, 0.3), 8);
      });
      // 演示台
      bx(g, 2.6, 0.9, 1.2, 11.4, 0.45, -0.2, M.wood, false);

      // ---- 西墙：黑板 + 安全须知 + 洗手池 ----
      bx(g, 0.08, 1.6, 7.0, -13.72, 2.3, -2.0, std(0x22463a, 0.85), false);
      bx(g, 0.1, 0.1, 7.2, -13.7, 1.48, -2.0, M.woodD, false);
      bx(g, 0.1, 0.1, 7.2, -13.7, 3.12, -2.0, M.woodD, false);
      sign(g, '实验室安全守则：穿实验服 · 戴护目镜 · 不尝药品', -13.66, 2.45, -2.0, Math.PI / 2, 5.4, 0.36, { bg: '#1f3a32', fg: '#d8f2e2', tw: 1024, size: 40 });
      bx(g, 0.8, 0.8, 3.4, -13.3, 0.4, -6.8, M.white, true);
      [-7.6, -6.0].forEach(function (sx) { cyl(g, 0.26, 0.22, 0.1, -13.2, 0.86, sx, M.steel, 12); });
      bx(g, 0.06, 0.34, 1.8, -13.68, 1.5, -6.8, std(0x9fc0cc, 0.25), false);
      coll(-13.3, -6.8, 1.0, 3.5, 0, 0.9, 'r71_lab_sink');

      plant(g, -12.4, 0, 8.6, 1.25); plant(g, 12.4, 0, 8.6, 1.25);
      addLight(g, 0, 4.6, 0, 0xeaf6ff, 0.8, 28);

      spot(def, 'r71_mid_lab_guide', -7.4, 4.6, 2.0, '在实验员值班台登记 · 领参观证', function () {
        var Gm = XF.game;
        if (Gm.setFlag) Gm.setFlag('r71_midlab_ok', true);
        if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start([
          { name: '实验员', text: '参观证挂脖子上别摘。实验台可以看、可以记，玻璃后面的药品不能碰。' },
          { name: '小方', text: '（参观证上印着“中学部实验楼 · 访客”，还盖了一个小小的烧瓶章。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_mid_lab_micro', -1.2, -3.7, 1.8, '用显微镜看看洋葱表皮细胞', function () {
        if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start([
          { name: '旁白', text: '把眼睛凑到目镜上——淡紫色的格子一格挨着一格，像谁用小刀切得整整齐齐的城墙砖。' },
          { name: '小方', text: '（生物老师说这就是细胞壁……原来课本上那张图，真的能亲眼看到。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_mid_lab_algae', -7.0, -7.0, 2.0, '看看藻类培养罐', function () {
        if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start([
          { name: '旁白', text: '三只透明的培养罐里，绿色的藻液冒着细小的气泡，顶上的灯管把罐子照得像三缸会发光的青苹果汁。' },
          { name: '小方', text: '（讲解员说过，这些藻类一年能产出不少环保材料……方方能从这里看出“成本”来吗？）', role: 'thought' }
        ]);
      });
      spot(def, 'exit', 0, 8.6, 2.0, '走出实验楼 · 回中学部校园', 'exit');
    }
  });

  /* ---- 7.2 中学部教学楼 · 一层走廊（净高 4.0m，≥3.6m） ---- */
  I.defs.push({
    id: 'r71_mid_hall', name: '方岛学院 · 中学部教学楼',
    w: 30, d: 16, h: 4.0, origin: { x: 9500, z: 9000 },
    entry: { x: 0, z: 6.4, y: 0.1, ry: Math.PI },
    exitPos: { x: 812, z: -719.6, y: 0.2, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 30, D = 16, H = 4.0;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      shell(g, W, D, H, {
        floorMap: 'r71_midhall', floorBase: '#d8cdb8', floorLine: '#bcae94', floorRep: 8, floorStain: 1,
        wall: 0xf1ebdd, ceil: 0xf5f1e6, skirt: 0x8a6a48, wain: 0xa88a62, wainCap: 0x6b4f33,
        doorW: 3.4, doorH: 2.8, lamp: 0xfff2d8, lampZ: 3.0
      });
      ceilLamps(g, W, D, H, 0xfff2d8, -3.2);
      sign(g, '中学部教学楼 · 一层走廊', 0, 3.45, 7.86, Math.PI, 5.4, 0.5, { bg: '#8a5a2a', fg: '#fff6e2', size: 54 });

      // ---- 北墙：七（2）班 / 八（1）班 / 九年级组办公室（真门 + 班级牌 + 门玻璃） ----
      [[-10, '七（2）班', '七 2'], [0, '八（1）班', '八 1'], [10, '九年级组办公室', '九年级']].forEach(function (c, ci) {
        var x0 = c[0];
        var dcol = ['#2f6a8a', '#8a5a2a', '#4a6a3a'][ci];
        bx(g, 0.16, 2.55, 0.16, x0 - 1.45, 1.27, -7.84, M.woodD, false);
        bx(g, 0.16, 2.55, 0.16, x0 + 0.25, 1.27, -7.84, M.woodD, false);
        bx(g, 1.86, 0.18, 0.16, x0 - 0.6, 2.6, -7.84, M.woodD, false);
        bx(g, 1.5, 2.4, 0.08, x0 - 0.6, 1.22, -7.92, std(ci === 2 ? 0x6f4f33 : 0x9a7a52, 0.78), false);
        bx(g, 0.42, 0.95, 0.05, x0 - 0.6, 1.78, -7.86, gl, false);
        bx(g, 1.5, 0.22, 0.09, x0 - 0.6, 0.13, -7.91, M.steel, false);
        bx(g, 0.06, 0.22, 0.1, x0 - 1.2, 1.12, -7.84, M.brass, false);
        sign(g, c[1], x0 - 0.6, 2.95, -7.8, 0, 2.2, 0.4, { bg: dcol, fg: '#fff8e8', tw: 640, th: 96, size: 46 });
        // 门牌边上的班训小条
        bx(g, 1.1, 0.5, 0.05, x0 + 1.7, 2.1, -7.9, std(0xf6f2e6, 0.9), false);
        sign(g, ['勤学 · 善思', '团结 · 向上', '教书 · 育人'][ci], x0 + 1.7, 2.1, -7.86, 0, 1.05, 0.36, { bg: '#f2ecd8', fg: '#4a5a6a', tw: 420, th: 96, size: 38 });
      });

      // ---- 南墙：宣传栏（课程表 / 光荣榜）+ 饮水机 ----
      bx(g, 5.0, 1.4, 0.08, -9.0, 2.0, 7.8, std(0x7a5a3a, 0.8), false);
      bx(g, 4.7, 1.15, 0.05, -9.0, 2.0, 7.74, std(0xf6f2e2, 0.9), false);
      sign(g, '中学部 · 课程表与光荣榜', -9.0, 2.98, 7.76, Math.PI, 3.4, 0.34, { bg: '#8a5a2a', fg: '#fff6e2', tw: 640, size: 40 });
      [[-10.7, '周一', '#f3e6c8'], [-9.5, '周二', '#e2eef2'], [-8.3, '周三', '#f3e6c8'], [-7.1, '周四', '#e2eef2']].forEach(function (p) {
        bx(g, 1.0, 0.85, 0.03, p[0], 2.0, 7.71, std(0xffffff, 0.9), false);
        sign(g, p[1], p[0], 2.22, 7.69, Math.PI, 0.8, 0.18, { bg: p[2], fg: '#4a4a4a', tw: 256, th: 64, size: 34 });
        for (var ln = 0; ln < 4; ln++) bx(g, 0.74, 0.035, 0.02, p[0], 1.98 - ln * 0.13, 7.68, std(ln % 2 ? 0xd8d2c0 : 0xc6d8e2, 0.9), false);
      });
      // 光荣榜红纸
      bx(g, 1.3, 0.9, 0.03, -6.2, 1.9, 7.71, std(0xc8442a, 0.85), false);
      sign(g, '光荣榜', -6.2, 2.14, 7.69, Math.PI, 0.9, 0.2, { bg: '#b03a24', fg: '#ffe9b8', tw: 256, th: 64, size: 36 });
      // 饮水机
      bx(g, 0.52, 1.15, 0.46, 9.4, 0.58, 7.62, M.white, true);
      cyl(g, 0.17, 0.17, 0.42, 9.4, 1.42, 7.62, std(0x8fc8e8, 0.25), 12);
      bx(g, 0.1, 0.08, 0.08, 9.4, 0.92, 7.36, M.red, false);
      bx(g, 0.1, 0.08, 0.08, 9.4, 0.78, 7.36, M.blue, false);
      sign(g, '直饮水 · 冷 / 热', 9.4, 1.72, 7.86, Math.PI, 1.3, 0.26, { bg: '#2a6a8a', fg: '#eef8ff', tw: 420, size: 36 });
      coll(9.4, 7.62, 0.8, 0.7, 0, 1.5, 'r71_mid_water');

      // 走廊尽头：教师风采墙 + 绿植 + 长椅
      bx(g, 0.08, 1.5, 4.6, 14.72, 2.1, 0.5, std(0x7a5a3a, 0.8), false);
      sign(g, '教师风采 · 中学部', 14.68, 2.55, 0.5, -Math.PI / 2, 2.6, 0.34, { bg: '#4a6a3a', fg: '#f2ffe8', tw: 640, size: 40 });
      bx(g, 2.4, 0.42, 0.62, -12.6, 0.24, 7.1, M.wood, false);
      bx(g, 2.4, 0.5, 0.14, -12.6, 0.66, 7.38, M.wood, false);
      coll(-12.6, 7.1, 2.6, 0.9, 0, 0.95, 'r71_mid_bench');
      plant(g, -13.6, 0, 5.4, 1.15); plant(g, 13.6, 0, -6.6, 1.15);
      addLight(g, 0, 3.6, 0, 0xfff2d8, 0.75, 26);

      spot(def, 'r71_mid_hall_board', -9.0, 5.6, 2.2, '看看走廊宣传栏 · 课程表与光荣榜', function () {
        if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start([
          { name: '旁白', text: '宣传栏里贴着中学部的课程表和光荣榜：周三下午是实验课，周五最后一节是社团活动。光荣榜上好几个名字后面都标着“五（3）班 方方 推荐”。' },
          { name: '小方', text: '（原来中学部的实验课这么多……等升上来，我也要抢周三下午第一排。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_mid_hall_class', 1.0, -5.6, 2.2, '在八（1）班门口听听朗读声', function () {
        if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start([
          { name: '旁白', text: '八（1）班的门虚掩着，里面传来整齐的朗读声，还有粉笔在黑板上“笃笃”敲了两下。' },
          { name: '小方', text: '（比我们小学部的走廊安静多了……不对，是我们班太吵了。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_mid_hall_water', 9.4, 5.9, 1.8, '接一杯温水', function () {
        if (XF.ui && XF.ui.hud) XF.ui.hud.toast('接了一杯温水，纸杯壁上印着“方岛学院 · 节约用水”');
      });
      spot(def, 'exit', 0, 6.8, 2.0, '走出教学楼 · 回中学部校园', 'exit');
    }
  });

  /* ---- 7.3 大学部宿舍楼 · 一层门厅（净高 5.0m） ---- */
  I.defs.push({
    id: 'r71_uni_dorm', name: '方岛学院 · 大学部学生宿舍',
    w: 26, d: 16, h: 5.0, origin: { x: 9500, z: 9200 },
    entry: { x: 0, z: 6.4, y: 0.1, ry: Math.PI },
    exitPos: { x: 706, z: -802.4, y: 5.05, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 26, D = 16, H = 5.0;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      shell(g, W, D, H, {
        floorMap: 'r71_unidorm', floorBase: '#d9d3c6', floorLine: '#bcb5a4', floorRep: 7, floorStain: 1,
        wall: 0xf3efe6, ceil: 0xf6f3ea, skirt: 0x9a8a74, wain: 0xb0a38e, wainCap: 0x6d6050,
        doorW: 3.4, doorH: 2.9, lamp: 0xfff1d6, lampZ: 2.8
      });
      ceilLamps(g, W, D, H, 0xfff1d6, -4.2);
      sign(g, '大学部学生宿舍 1 栋 · 一层门厅', 0, 3.9, 7.86, Math.PI, 6.0, 0.58, { bg: '#6a4a8a', fg: '#fbf2ff', size: 58 });

      // ---- 西侧：宿管值班台 ----
      bx(g, 3.0, 0.98, 0.75, -8.8, 0.49, 2.6, M.wood, true);
      bx(g, 3.12, 0.06, 0.86, -8.8, 1.0, 2.6, M.woodD, false);
      bx(g, 2.86, 0.55, 0.04, -8.8, 0.62, 2.21, std(0x6a4a8a, 0.6), false);
      bx(g, 0.5, 0.04, 0.36, -9.3, 1.04, 2.6, M.white, false);
      cyl(g, 0.055, 0.055, 0.24, -8.1, 1.14, 2.6, M.red, 10);
      bx(g, 0.4, 0.26, 0.04, -8.8, 1.12, 2.36, std(0x2a2e33, 0.5), false);   // 登记本+台历
      sign(g, '宿管值班台 · 会客登记', -8.8, 2.35, 2.14, 0, 3.0, 0.4, { bg: '#6a4a8a', fg: '#fbf2ff', tw: 640, size: 40 });
      person(g, -8.8, 0, 1.45, 0, { body: 0x8a6a9a, pants: 0x46525e, hair: 0x4a3a2e });
      coll(-8.8, 2.6, 3.3, 1.05, 0, 1.05, 'r71_dorm_desk');
      coll(-8.8, 1.45, 0.65, 0.65, 0, 1.8, 'r71_dorm_aunt');

      // ---- 东侧前：会客区（沙发 + 茶几） ----
      bx(g, 2.6, 0.42, 0.95, 8.4, 0.26, 3.6, std(0x5a7a9a, 0.85), true);
      bx(g, 2.6, 0.55, 0.24, 8.4, 0.68, 3.12, std(0x4f6f8f, 0.85), false);
      bx(g, 0.24, 0.5, 0.9, 7.2, 0.5, 3.6, std(0x4f6f8f, 0.85), false);
      bx(g, 0.24, 0.5, 0.9, 9.6, 0.5, 3.6, std(0x4f6f8f, 0.85), false);
      bx(g, 1.4, 0.4, 0.72, 8.4, 0.2, 5.1, M.wood, false);
      bx(g, 0.34, 0.04, 0.24, 8.1, 0.42, 5.1, std(0xf0e6cc, 0.9), false);
      coll(8.4, 3.5, 2.9, 1.3, 0, 0.95, 'r71_dorm_sofa');
      coll(8.4, 5.1, 1.5, 0.8, 0, 0.45, 'r71_dorm_table');

      // ---- 东墙：公告栏（舞蹈社招新 / 宿舍公约 / 露天电影） ----
      bx(g, 0.08, 1.95, 5.6, 12.72, 2.4, -0.6, std(0x8a6a48, 0.8), false);
      bx(g, 0.05, 1.7, 5.3, 12.66, 2.4, -0.6, std(0xf6f2e2, 0.9), false);
      sign(g, '大学部 · 宿舍公告栏', 12.62, 3.55, -0.6, -Math.PI / 2, 3.6, 0.4, { bg: '#6a4a8a', fg: '#fbf2ff', tw: 640, size: 40 });
      bx(g, 0.03, 1.2, 1.0, 12.62, 2.35, -2.3, std(0xe88a5a, 0.85), false);
      sign(g, '舞蹈社招新', 12.6, 2.72, -2.3, -Math.PI / 2, 0.9, 0.26, { bg: '#c85a3a', fg: '#fff2e2', tw: 320, size: 38 });
      sign(g, '零基础也欢迎', 12.6, 2.36, -2.3, -Math.PI / 2, 0.86, 0.22, { bg: '#e88a5a', fg: '#fff8ee', tw: 320, size: 34 });
      sign(g, '每周三/五 19:00', 12.6, 2.06, -2.3, -Math.PI / 2, 0.86, 0.2, { bg: '#e88a5a', fg: '#fff8ee', tw: 320, size: 32 });
      bx(g, 0.03, 1.3, 0.95, 12.62, 2.4, -0.9, std(0xe8e2f2, 0.9), false);
      sign(g, '宿舍公约', 12.6, 2.78, -0.9, -Math.PI / 2, 0.8, 0.24, { bg: '#6a4a8a', fg: '#fbf2ff', tw: 256, size: 36 });
      for (var dl = 0; dl < 4; dl++) bx(g, 0.02, 0.06, 0.76, 12.6, 2.56 - dl * 0.16, -0.9, std(0x9a94aa, 0.9), false);
      bx(g, 0.03, 1.2, 1.0, 12.62, 2.35, 0.6, std(0xf2e6c2, 0.9), false);
      sign(g, '露天电影 · 周五晚', 12.6, 2.72, 0.6, -Math.PI / 2, 0.92, 0.24, { bg: '#4a6a3a', fg: '#f2ffe8', tw: 320, size: 34 });
      sign(g, '操场草坪 19:30', 12.6, 2.32, 0.6, -Math.PI / 2, 0.86, 0.2, { bg: '#4a6a3a', fg: '#e8f8dc', tw: 320, size: 32 });
      bx(g, 0.03, 1.1, 0.9, 12.62, 2.3, 1.95, std(0xf6e8e2, 0.9), false);
      sign(g, '失物招领', 12.6, 2.64, 1.95, -Math.PI / 2, 0.76, 0.24, { bg: '#8a5a6a', fg: '#fff2f6', tw: 256, size: 36 });

      // ---- 北墙西段：开水间 · 自助洗衣房 ----
      bx(g, 0.76, 0.95, 0.72, -11.4, 0.48, -7.1, M.white, true);
      cyl(g, 0.25, 0.25, 0.06, -11.4, 0.55, -6.72, M.dark, 14).rotation.x = Math.PI / 2;
      bx(g, 0.3, 0.1, 0.04, -11.4, 0.98, -6.72, M.steel, false);
      bx(g, 0.76, 0.95, 0.72, -10.45, 0.48, -7.1, M.white, true);
      cyl(g, 0.25, 0.25, 0.06, -10.45, 0.55, -6.72, M.dark, 14).rotation.x = Math.PI / 2;
      bx(g, 0.3, 0.1, 0.04, -10.45, 0.98, -6.72, M.steel, false);
      bx(g, 0.5, 1.15, 0.46, -8.7, 0.62, -7.2, M.steel, true);
      bx(g, 0.2, 0.08, 0.1, -8.7, 1.02, -6.94, M.red, false);
      bx(g, 0.2, 0.08, 0.1, -8.7, 0.86, -6.94, M.blue, false);
      bx(g, 0.06, 0.06, 0.04, -8.7, 1.16, -6.94, new THREE.MeshBasicMaterial({ color: 0xff8a5a, toneMapped: false }), false);
      sign(g, '开水间 · 自助洗衣房（扫码）', -9.8, 2.4, -7.84, 0, 3.8, 0.4, { bg: '#4a6a8a', fg: '#eef8ff', tw: 640, size: 40 });
      coll(-9.9, -7.1, 5.2, 1.3, 0, 1.15, 'r71_dorm_laundry');

      // ---- 北墙中段：信箱墙 ----
      bx(g, 4.6, 1.5, 0.14, 0.6, 2.05, -7.84, M.steel, false);
      for (var mbx = 0; mbx < 5; mbx++) for (var mby = 0; mby < 4; mby++) {
        bx(g, 0.78, 0.3, 0.05, -1.3 + mbx * 0.95, 1.48 + mby * 0.36, -7.75, std(0xb8c4c8, 0.5), false);
        bx(g, 0.1, 0.03, 0.03, -1.3 + mbx * 0.95 + 0.22, 1.48 + mby * 0.36, -7.72, M.dark, false);
      }
      sign(g, '信箱 · 201–420', 0.6, 3.0, -7.8, 0, 2.4, 0.32, { bg: '#5a6a72', fg: '#f2f8fa', tw: 640, size: 38 });

      // ---- 北墙东段：楼梯口（2F–5F 宿舍） ----
      bx(g, 3.0, 3.1, 0.16, 9.6, 1.55, -7.86, M.woodD, false);
      bx(g, 2.4, 2.75, 0.1, 9.6, 1.4, -7.82, std(0x2c3238, 0.85), false);
      bx(g, 1.0, 2.75, 0.12, 8.85, 1.4, -7.8, std(0x7a5a3a, 0.78), false);
      bx(g, 0.3, 0.9, 0.06, 8.85, 1.75, -7.73, gl, false);
      sign(g, '楼梯 · 2F–5F 宿舍', 9.0, 3.35, -7.76, 0, 2.8, 0.38, { bg: '#6a4a8a', fg: '#fbf2ff', tw: 640, size: 40 });
      coll(9.6, -7.86, 3.2, 0.5, 0, 3.2, 'r71_dorm_stair');

      plant(g, -12.2, 0, 6.6, 1.15); plant(g, 12.2, 0, 6.6, 1.15);
      addLight(g, 0, 4.4, 0, 0xfff1d6, 0.8, 26);

      spot(def, 'r71_uni_dorm_aunt', -7.4, 4.0, 2.2, '和宿管阿姨打个招呼', function () {
        if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start([
          { name: '宿管阿姨', text: '来看姐姐呀？她住 412，这会儿应该去生活服务中心的自习角了。上楼记得刷卡，别在走廊里跑。' },
          { name: '小方', text: '（阿姨连姐姐住哪间都记得清清楚楚……大学部的宿舍楼可比我们小学部热闹多了。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_uni_dorm_board', 10.8, -0.6, 2.2, '看看宿舍公告栏（舞蹈社招新）', function () {
        if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start([
          { name: '旁白', text: '公告栏上贴着舞蹈社招新海报、宿舍公约和周五晚操场草坪的露天电影通知。海报最下面写着：零基础也欢迎，现场报名。' },
          { name: '小方', text: '（大学生们都住校，姐姐平时就在这栋楼里……周末才回栖霞社区。原来她说的“宿舍生活”，就是这个样子。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_uni_dorm_laundry', -9.6, -5.0, 2.2, '在开水间接一杯热水', function () {
        if (XF.ui && XF.ui.hud) XF.ui.hud.toast('接了一杯热水，暖手正好；旁边的洗衣机正咕噜咕噜转着');
      });
      spot(def, 'exit', 0, 6.8, 2.0, '走出宿舍楼 · 回大学部坡道', 'exit');
    }
  });

  /* ---- 7.4 大学生活服务中心 · 食堂 / 舞蹈社活动室 / 自习角（净高 5.4m） ---- */
  I.defs.push({
    id: 'r71_uni_life', name: '方岛学院 · 大学生活服务中心',
    w: 30, d: 18, h: 5.4, origin: { x: 9700, z: 9200 },
    entry: { x: 0, z: 7.2, y: 0.1, ry: Math.PI },
    exitPos: { x: 706, z: -832.4, y: 7.95, ry: 0 },
    spots: [],
    build: function (g, def) {
      var W = 30, D = 18, H = 5.4;
      var gl = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('pane') : std(0xa8d8e8, 0.2, 0.1);
      shell(g, W, D, H, {
        floorMap: 'r71_unilife', floorBase: '#dcd4c2', floorLine: '#bdb4a0', floorRep: 8, floorStain: 1,
        wall: 0xf4efe2, ceil: 0xf7f3e8, skirt: 0x9a8a74, wain: 0xb8a68a, wainCap: 0x6d6050,
        doorW: 3.4, doorH: 2.9, lamp: 0xfff0d2, lampZ: 3.2
      });
      ceilLamps(g, W, D, H, 0xfff0d2, -4.6);
      sign(g, '大学生活服务中心 · 食堂 / 舞蹈社 / 自习角', 0, 4.1, 8.86, Math.PI, 8.0, 0.6, { bg: '#8a5a2a', fg: '#fff6e2', size: 56 });

      // ---- 北墙西段：食堂打饭档口 ----
      bx(g, 11.2, 0.95, 1.0, -8.2, 0.48, -7.9, std(0xd8d2c4, 0.8), true);
      bx(g, 11.3, 0.06, 1.1, -8.2, 0.99, -7.9, M.steel, false);
      bx(g, 10.8, 0.05, 0.05, -8.2, 1.5, -7.48, gl, false);
      [-13.3, -9.4, -5.5].forEach(function (px) { bx(g, 0.1, 0.52, 0.1, px, 1.25, -7.48, M.steel, false); });
      bx(g, 10.8, 0.04, 0.06, -8.2, 1.52, -7.48, M.steel, false);
      // 保温餐盘 + 菜色
      [['#c8442a', '#e8c05a'], ['#8a4a2a', '#d89a5a'], ['#3a8a4a', '#7ac05a'], ['#d8c05a', '#f2e6b2'], ['#e8e2d2', '#c8b898'], ['#6a8a3a', '#a8c05a']].forEach(function (cc, ci) {
        var cx = -13.0 + ci * 1.7;
        bx(g, 1.3, 0.12, 0.66, cx, 1.06, -7.86, M.steel, false);
        bx(g, 1.14, 0.08, 0.5, cx, 1.13, -7.86, std(parseInt(cc[0].slice(1), 16), 0.7), false);
        for (var fd = 0; fd < 4; fd++) bx(g, 0.2, 0.06, 0.18, cx - 0.36 + fd * 0.24, 1.19, -7.86 + (fd % 2 ? 0.1 : -0.08), std(parseInt(cc[1].slice(1), 16), 0.8), false);
      });
      sign(g, '今日学生套餐 · 12 方币：番茄炒蛋 / 糖醋里脊 / 时蔬 / 例汤', -8.2, 3.25, -8.86, 0, 8.8, 0.56, { bg: '#7a2f22', fg: '#fff2d8', tw: 1024, th: 64, size: 40 });
      sign(g, '面档 · 牛肉面 10 方币 · 鲜肉馄饨 8 方币', -8.2, 2.6, -8.86, 0, 5.4, 0.42, { bg: '#7a2f22', fg: '#ffe9c8', tw: 768, th: 64, size: 38 });
      person(g, -8.2, 0, -8.45, 0, { body: 0xf0f2f4, pants: 0x3a4650, cap: true, capMat: std(0xf8f8f4, 0.8) });
      coll(-8.2, -7.8, 11.6, 1.6, 0, 1.1, 'r71_life_canteen');
      coll(-8.2, -8.45, 0.65, 0.65, 0, 1.8, 'r71_life_cook');

      // ---- 中央餐桌区（4 桌 + 圆凳） ----
      [[-4.4, -2.8], [-4.4, 1.4], [-0.4, -2.8], [-0.4, 1.4]].forEach(function (p, ti) {
        bx(g, 1.5, 0.06, 1.5, p[0], 0.76, p[1], M.wood, false);
        cyl(g, 0.08, 0.1, 0.74, p[0], 0.37, p[1], M.steel, 10);
        [[-0.98, 0], [0.98, 0], [0, -0.98], [0, 0.98]].forEach(function (o) {
          cyl(g, 0.19, 0.17, 0.44, p[0] + o[0], 0.22, p[1] + o[1], std(ti % 2 ? 0x3a6a8a : 0x4a7a5a, 0.7), 12);
        });
        coll(p[0], p[1], 1.6, 1.6, 0, 0.82, 'r71_life_table');
      });

      // ---- 东侧：舞蹈社活动室（玻璃隔断 + 敞开入口） ----
      bx(g, 0.08, 2.9, 7.0, 6.5, 1.5, -4.8, gl, false);
      bx(g, 0.16, 0.14, 7.2, 6.5, 3.0, -4.8, M.woodD, false);
      [-8.3, -5.9, -3.5, -1.3].forEach(function (pz) { bx(g, 0.16, 2.9, 0.14, 6.5, 1.5, pz, M.woodD, false); });
      bx(g, 0.08, 2.9, 0.9, 6.5, 1.5, 0.5, gl, false);
      bx(g, 0.16, 0.14, 1.0, 6.5, 3.0, 0.5, M.woodD, false);
      coll(6.5, -4.8, 0.3, 7.2, 0, 3.2, 'r71_life_dance_glass');
      sign(g, '舞蹈社活动室', 6.38, 3.36, -0.4, -Math.PI / 2, 2.8, 0.42, { bg: '#8a4a9a', fg: '#fbf2ff', tw: 640, size: 44 });
      // 镜墙 + 把杆（北墙）
      bx(g, 6.9, 2.55, 0.06, 10.6, 1.8, -8.82, std(0xcfe2ea, 0.12, 0.2, 0x0a1a22), false);
      bx(g, 7.1, 0.12, 0.1, 10.6, 3.12, -8.8, M.woodD, false);
      bx(g, 7.1, 0.12, 0.1, 10.6, 0.48, -8.8, M.woodD, false);
      [7.6, 10.6, 13.6].forEach(function (pz) { bx(g, 0.1, 2.55, 0.12, pz, 1.8, -8.76, M.woodD, false); });
      var barre = cyl(g, 0.035, 0.035, 6.4, 10.6, 1.15, -8.2, M.wood, 10);
      barre.rotation.z = Math.PI / 2;
      [7.9, 10.6, 13.3].forEach(function (bx2) { bx(g, 0.07, 0.07, 0.5, bx2, 1.15, -8.42, M.steel, false); });
      // 地垫 / 音响 / 海报 / 长椅
      bx(g, 5.7, 0.03, 5.6, 10.6, 0.02, -4.6, std(0x8a5a9a, 0.9), false);
      bx(g, 0.5, 0.72, 0.42, 13.9, 0.41, -1.7, M.dark, false);
      cyl(g, 0.14, 0.14, 0.06, 13.9, 0.78, -1.48, M.grey, 12);
      sign(g, '舞蹈社 · 每周三 / 五 19:00 活动 · 零基础欢迎', 14.8, 2.7, -5.0, -Math.PI / 2, 4.8, 0.46, { bg: '#8a4a9a', fg: '#fbf2ff', tw: 768, size: 40 });
      bx(g, 2.6, 0.42, 0.62, 10.4, 0.24, -0.9, M.wood, false);
      bx(g, 2.6, 0.5, 0.14, 10.4, 0.66, -1.2, M.wood, false);
      coll(10.4, -0.9, 2.8, 0.9, 0, 0.95, 'r71_life_dance_bench');

      // ---- 西南角：自习角（书架 + 长桌 + 台灯） ----
      bx(g, 0.4, 2.2, 5.0, -14.4, 1.1, 4.4, M.woodD, true);
      for (var sh = 0; sh < 4; sh++) {
        bx(g, 0.06, 0.05, 4.7, -14.16, 0.5 + sh * 0.5, 4.4, M.wood, false);
        for (var bk = 0; bk < 11; bk++) bx(g, 0.24, 0.32, 0.09, -14.12, 0.7 + sh * 0.5, 2.4 + bk * 0.38, std([0xc85a4a, 0x5a8ac8, 0x6aa85a, 0xd8b85a, 0x9a6ac8][(bk + sh) % 5], 0.85), false);
      }
      coll(-14.4, 4.4, 0.7, 5.2, 0, 2.3, 'r71_life_bookshelf');
      bx(g, 1.7, 0.06, 3.8, -11.6, 0.76, 4.4, M.wood, false);
      [[-12.2, 2.9], [-11.0, 2.9], [-12.2, 5.9], [-11.0, 5.9]].forEach(function (l) { bx(g, 0.08, 0.74, 0.08, l[0], 0.37, l[1], M.steel, false); });
      [-11.9, -11.3].forEach(function (lx) {
        bx(g, 0.3, 0.06, 0.3, lx, 0.83, 3.6, M.dark, false);
        cyl(g, 0.02, 0.02, 0.34, lx, 1.0, 3.6, M.steel, 8);
        var shd = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.16, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9b8, toneMapped: false, side: THREE.DoubleSide }));
        shd.position.set(lx, 1.2, 3.6); g.add(shd);
      });
      // 摊开的书 + 笔
      bx(g, 0.5, 0.03, 0.36, -11.6, 0.8, 4.0, std(0xf6f2e2, 0.9), false);
      coll(-11.6, 4.4, 2.0, 4.0, 0, 0.82, 'r71_life_study');
      [[-12.2, 2.9], [-11.0, 2.9], [-12.2, 5.9], [-11.0, 5.9]].forEach(function (l) { coll(l[0], l[1], 0.3, 0.3, 0, 0.75, 'r71_life_stool'); });

      plant(g, -13.6, 0, 7.4, 1.15); plant(g, 13.8, 0, 7.4, 1.15); plant(g, 3.0, 0, 6.8, 1.0);
      addLight(g, -6, 4.8, -2, 0xfff0d2, 0.8, 28);
      addLight(g, 10, 4.6, -4.6, 0xffe8de, 0.7, 18);

      spot(def, 'r71_uni_life_canteen', -8.2, -5.4, 2.4, '打一份学生套餐（12 方币）', function () {
        var Gm = XF.game;
        if (Gm.spend && !Gm.spend(12)) {
          if (XF.ui && XF.ui.hud) XF.ui.hud.toast('方币不够，一份学生套餐 12 方币');
          return;
        }
        if (XF.ui && XF.ui.hud) XF.ui.hud.toast('阿姨舀了一大勺番茄炒蛋，还多添了一勺例汤——学生套餐 12 方币');
      });
      spot(def, 'r71_uni_life_dance', 9.4, -2.0, 2.2, '参观舞蹈社活动室', function () {
        if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start([
          { name: '旁白', text: '舞蹈社活动室里，一整面墙的镜子映着木把杆和紫色地垫，角落的音响正放着一首轻快的钢琴曲。镜子边贴着排班表：周三、周五晚上活动。' },
          { name: '小方', text: '（住在大学部真热闹，连社团活动室都这么亮堂……难怪姐姐说周末才回栖霞社区。）', role: 'thought' }
        ]);
      });
      spot(def, 'r71_uni_life_study', -10.2, 4.4, 2.0, '在自习角坐一会儿', function () {
        if (XF.ui && XF.ui.hud) XF.ui.hud.toast('在自习角的长桌前坐下，台灯暖黄暖黄的，连翻书的声音都变轻了');
      });
      spot(def, 'exit', 0, 7.6, 2.2, '走出生活服务中心 · 回大学部坡道', 'exit');
    }
  });

  /* ---- 7.5 校园北区外观（Builder 合并网格 + 碰撞 + 台阶 pad） ---- */
  function buildCampus(scene) {
    if (!scene || scene.userData._r71Campus) return;
    scene.userData._r71Campus = true;
    var G0 = new THREE.Group(); G0.name = 'r71_campus'; scene.add(G0);
    var gl = XF.world.glass.mat('pane');
    var wW = std(0xece7db, 0.9), wW2 = std(0xf4f0e6, 0.88), stone = std(0xbdb5a4, 0.92), stoneD = std(0x8d8578, 0.86),
      frame = std(0x3b4a55, 0.6), roof = std(0x505a62, 0.78), wood = std(0x9a7a52, 0.8), seatM = std(0x2f5f8a, 0.72),
      leafM = std(0x4f8a4a, 0.9), leaf2M = std(0x5d9a50, 0.9), trunkM = std(0x6f5238, 0.88);
    var bWall = new XF.world.Builder(), bWall2 = new XF.world.Builder(), bStone = new XF.world.Builder(),
      bFrame = new XF.world.Builder(), bGlassB = new XF.world.Builder(), bRoof = new XF.world.Builder(),
      bWood = new XF.world.Builder(), bSeat = new XF.world.Builder(), bLeaf = new XF.world.Builder(),
      bLeaf2 = new XF.world.Builder(), bTrunk = new XF.world.Builder(), bDark = new XF.world.Builder();
    var glassDark = std(0x24323c, 0.3, 0.1);
    var bGlow = new XF.world.Builder();
    function gyAt(x, z) {
      var C = XF.world.city;
      if (C && C.groundHeight) { try { return C.groundHeight(x, z); } catch (e) { } }
      return 0;
    }

    // 楼体：台基 + 主体 + 层间线脚 + 女儿墙 + 四面窗带（全部合并进 Builder）
    function block(cx, cz, w, d, floors, fh, baseY, opt) {
      opt = opt || {};
      var h = floors * fh;
      if (baseY > 0.02) bStone.box(w + 0.9, baseY, d + 0.9, cx, baseY / 2, cz);
      bStone.box(w + 0.5, 0.55, d + 0.5, cx, baseY + 0.27, cz);
      (opt.alt ? bWall2 : bWall).box(w, h, d, cx, baseY + h / 2, cz);
      for (var f = 1; f <= floors; f++) bStone.box(w + 0.32, 0.22, d + 0.32, cx, baseY + f * fh, cz);
      bStone.box(w + 0.5, 0.72, 0.34, cx, baseY + h + 0.36, cz + d / 2 + 0.08);
      bStone.box(w + 0.5, 0.72, 0.34, cx, baseY + h + 0.36, cz - d / 2 - 0.08);
      bStone.box(0.34, 0.72, d + 0.5, cx - w / 2 - 0.08, baseY + h + 0.36, cz);
      bStone.box(0.34, 0.72, d + 0.5, cx + w / 2 + 0.08, baseY + h + 0.36, cz);
      var baysX = Math.max(3, Math.round(w / 6.5)), baysZ = Math.max(2, Math.round(d / 6.5));
      var winH = Math.min(fh * 0.5, 2.3);
      // 窗：暗色玻璃背衬（贴墙）+ 透明玻璃（外凸）+ 窗框（凸出），玻璃用统一 XF.world.glass
      function winZ(x, y, z, sign) {
        bDark.box(bw, winH, 0.035, x, y, z - sign * 0.01);
        bGlassB.box(bw, winH, 0.07, x, y, z);
        bFrame.box(bw + 0.16, 0.12, 0.18, x, y - winH / 2 - 0.06, z);
        bFrame.box(bw + 0.16, 0.1, 0.18, x, y + winH / 2 + 0.05, z);
        bFrame.box(0.1, winH, 0.18, x - bw / 2, y, z);
        bFrame.box(0.1, winH, 0.18, x + bw / 2, y, z);
      }
      function winX(x, y, z, sign) {
        bDark.box(0.035, winH, bd, x - sign * 0.01, y, z);
        bGlassB.box(0.07, winH, bd, x, y, z);
        bFrame.box(0.18, 0.12, bd + 0.16, x, y - winH / 2 - 0.06, z);
        bFrame.box(0.18, 0.1, bd + 0.16, x, y + winH / 2 + 0.05, z);
        bFrame.box(0.18, winH, 0.1, x, y, z - bd / 2);
        bFrame.box(0.18, winH, 0.1, x, y, z + bd / 2);
      }
      var bw = w / baysX * 0.7, bd = d / baysZ * 0.7;
      for (var f2 = 0; f2 < floors; f2++) {
        var cy = baseY + f2 * fh + fh * 0.55;
        for (var i = 0; i < baysX; i++) {
          var wx = cx - w / 2 + (i + 0.5) * (w / baysX);
          var skipS = (f2 === 0 && opt.doorX !== undefined && Math.abs(wx - opt.doorX) < 3.4);
          if (!skipS) winZ(wx, cy, cz + d / 2 + 0.03, 1);
          winZ(wx, cy, cz - d / 2 - 0.03, -1);
        }
        for (var j = 0; j < baysZ; j++) {
          var wz = cz - d / 2 + (j + 0.5) * (d / baysZ);
          winX(cx + w / 2 + 0.03, cy, wz, 1);
          winX(cx - w / 2 - 0.03, cy, wz, -1);
        }
      }
      if (XF.world.addBox) XF.world.addBox(cx, cz, w, d, 0, baseY + h + 2, opt.tag || 'r71_campus');
      return baseY + h;
    }
    // 南向入口：玻璃双开门 + 雨棚 + 立柱（带碰撞）+ 台阶 + 招牌
    function portal(cx, cz, w, d, baseY, doorX, title, sub, accent) {
      var zf = cz + d / 2;
      bFrame.box(0.22, 3.15, 0.32, doorX - 1.5, baseY + 1.58, zf + 0.34);
      bFrame.box(0.22, 3.15, 0.32, doorX + 1.5, baseY + 1.58, zf + 0.34);
      bFrame.box(3.24, 0.24, 0.32, doorX, baseY + 3.16, zf + 0.34);
      bGlassB.box(2.72, 2.86, 0.08, doorX, baseY + 1.48, zf + 0.3);
      bFrame.box(0.09, 2.86, 0.14, doorX, baseY + 1.48, zf + 0.34);
      bFrame.box(0.1, 0.72, 0.14, doorX - 0.2, baseY + 1.15, zf + 0.38);
      bFrame.box(0.1, 0.72, 0.14, doorX + 0.2, baseY + 1.15, zf + 0.38);
      bWall2.box(7.8, 0.34, 3.0, doorX, baseY + 3.78, zf + 1.45);
      bFrame.box(8.0, 0.12, 3.2, doorX, baseY + 3.98, zf + 1.45);
      [doorX - 3.3, doorX + 3.3].forEach(function (px2) {
        bFrame.box(0.28, 3.62, 0.28, px2, baseY + 1.81, zf + 2.6);
        if (XF.world.addBox) XF.world.addBox(px2, zf + 2.6, 0.42, 0.42, 0, baseY + 3.8, 'r71_campus_col');
      });
      if (baseY < 0.3) {
        bStone.box(8.4, 0.18, 2.6, doorX, baseY + 0.09, zf + 1.7);
        bStone.box(9.2, 0.12, 1.2, doorX, baseY - 0.05, zf + 3.3);
        if (XF.world.addPad) XF.world.addPad(doorX - 4.2, doorX + 4.2, zf + 0.35, zf + 3.0, 0.18, 'r71_campus_step');
      }
      sign(G0, title, doorX, baseY + 4.62, zf + 0.24, 0, Math.min(w * 0.62, 16.5), 1.15, { tw: 1024, th: 128, bg: '#1d4a5e', fg: '#f2f8f4', size: 62 });
      if (sub) sign(G0, sub, doorX, baseY + 3.42, zf + 0.24, 0, 5.2, 0.42, { tw: 640, th: 64, bg: accent || '#2b6b4a', fg: '#fff7e6', size: 40 });
    }
    function tree(x, z, s) {
      s = s || 1;
      var y = gyAt(x, z);
      bTrunk.cyl(0.14 * s, 0.2 * s, 2.5 * s, 7, x, y + 1.25 * s, z);
      bLeaf.cyl(0.6 * s, 1.55 * s, 1.7 * s, 9, x, y + 2.75 * s, z);
      bLeaf2.cyl(0.3 * s, 1.05 * s, 1.3 * s, 9, x, y + 3.7 * s, z);
      if (XF.world.addCircle) XF.world.addCircle(x, z, 0.32 * s, y - 0.5, y + 2.4 * s, 'r71_tree');
    }
    function bench(x, z, ry) {
      var y = gyAt(x, z);
      bWood.box(1.9, 0.09, 0.5, x, y + 0.46, z, ry || 0);
      bWood.box(1.9, 0.42, 0.08, x + Math.sin(ry || 0) * 0.24, y + 0.72, z - Math.cos(ry || 0) * 0.24, ry || 0);
      [-0.78, 0.78].forEach(function (o) { bFrame.box(0.1, 0.46, 0.46, x + Math.cos(ry || 0) * o, y + 0.23, z + Math.sin(ry || 0) * o, ry || 0); });
      if (XF.world.addBox) XF.world.addBox(x, z, 2.0, 0.7, y - 0.5, y + 0.95, 'r71_bench');
    }
    function lamp(x, z) {
      var y = gyAt(x, z);
      bFrame.cyl(0.06, 0.085, 4.2, 8, x, y + 2.1, z);
      bFrame.box(0.7, 0.08, 0.22, x, y + 4.2, z);
      bGlow.box(0.5, 0.1, 0.18, x, y + 4.14, z);
      if (XF.world.addCircle) XF.world.addCircle(x, z, 0.16, y - 0.5, y + 4.2, 'r71_lamp');
    }

    // ===== 1) 中学部实验楼（778,-762）46×18×3F =====
    var H1 = block(778, -762, 46, 18, 3, 4.4, 0, { doorX: 764 });
    portal(778, -762, 46, 18, 0, 764, '方岛学院 · 中学部实验楼', '物理 · 化学 · 生物 实验区', '#2b6b4a');
    // 实验楼东端玻璃楼梯间 + 楼顶排风管/机组
    bGlassB.box(4.6, 11.6, 0.3, 795, 6.2, -752.9);
    [1.5, 4.4, 7.3, 10.2, 12.0].forEach(function (yy) { bFrame.box(4.8, 0.16, 0.36, 795, yy, -752.9); });
    bFrame.box(0.16, 11.8, 0.36, 795, 6.2, -752.9);
    bFrame.cyl(0.3, 0.34, 2.6, 10, 770, H1 + 1.6, -770);
    bFrame.cyl(0.3, 0.34, 2.6, 10, 773, H1 + 1.6, -770);
    bStone.box(5.2, 2.3, 4.2, 786, H1 + 1.15, -768);
    bFrame.box(1.6, 1.1, 0.1, 786, H1 + 1.2, -765.86);
    bFrame.box(1.3, 0.9, 1.0, 761, H1 + 0.45, -768);

    // ===== 2) 中学部教学楼（806,-730）48×16×4F =====
    var H2 = block(806, -730, 48, 16, 4, 3.8, 0, { doorX: 812, alt: true });
    portal(806, -730, 48, 16, 0, 812, '方岛学院 · 中学部教学楼', '七 · 八 · 九年级', '#8a5a2a');
    bStone.box(6.0, 2.6, 4.4, 792, H2 + 1.3, -734);
    bFrame.box(1.4, 2.0, 0.1, 792, H2 + 1.0, -731.76);
    bFrame.cyl(1.15, 1.15, 2.4, 12, 818, H2 + 1.9, -735);
    bFrame.cyl(1.2, 1.2, 0.2, 12, 818, H2 + 3.2, -735);
    bFrame.box(2.4, 1.0, 1.6, 823, H2 + 0.5, -724);

    // ===== 3) 连廊（2F 空中连廊：实验楼南面 ↔ 教学楼北面，x=790，z -753..-738） =====
    bStone.box(3.9, 0.34, 15.8, 790, 4.72, -745.5);
    bRoof.box(4.4, 0.26, 16.2, 790, 7.42, -745.5);
    bWall2.box(3.9, 0.5, 15.8, 790, 7.02, -745.5);
    [788.06, 791.94].forEach(function (gx) {
      bGlassB.box(0.08, 2.2, 15.0, gx, 5.98, -745.5);
      [1.0, 4.0, 7.0, 10.0, 13.0, 15.0].forEach(function (o) { bFrame.box(0.14, 2.3, 0.14, gx, 5.98, -753 + o); });
      bFrame.box(0.16, 0.14, 15.4, gx, 7.1, -745.5);
      bFrame.box(0.16, 0.14, 15.4, gx, 4.88, -745.5);
    });
    [[788.3, -750.5], [791.7, -750.5], [788.3, -740.5], [791.7, -740.5]].forEach(function (p) {
      bFrame.box(0.3, 4.56, 0.3, p[0], 2.28, p[1]);
      if (XF.world.addBox) XF.world.addBox(p[0], p[1], 0.44, 0.44, 0, 4.6, 'r71_bridge_col');
    });
    bStone.box(3.6, 0.06, 15.4, 790, 0.03, -745.5);
    sign(G0, '连廊 · 实验楼 ⇄ 教学楼', 790, 5.1, -737.8, 0, 3.2, 0.32, { tw: 640, th: 64, bg: '#1d4a5e', fg: '#eaf8ff', size: 40 });

    // ===== 4) 中央大操场看台（x 736..826，z -702..-687，面朝南侧操场） =====
    for (var tr = 0; tr < 5; tr++) {
      var tz = -688.5 - tr * 3.0, top = 0.5 * (tr + 1);
      bStone.box(90, top, 3.0, 781, top / 2, tz);
      if (tr < 4) bSeat.box(86, 0.34, 0.86, 781, top + 0.17, tz + 0.55);
      if (tr < 4) bSeat.box(86, 0.42, 0.16, 781, top + 0.5, tz + 0.98);
    }
    bStone.box(90, 0.42, 0.32, 781, 0.21, -686.86);
    bRoof.box(90, 0.28, 9.6, 781, 6.35, -697.0);
    bWall2.box(90, 0.34, 0.3, 781, 6.22, -692.3);
    [739, 760, 781, 802, 823].forEach(function (px3) {
      bFrame.box(0.3, 4.0, 0.3, px3, 4.5, -701.3);
      bFrame.box(0.3, 5.2, 0.3, px3, 3.9, -692.6);
    });
    sign(G0, '方岛学院 · 中央大操场', 781, 6.82, -692.1, 0, 13.5, 0.92, { tw: 1024, th: 96, bg: '#2f5f8a', fg: '#f2f8ff', size: 56 });
    if (XF.world.addBox) XF.world.addBox(781, -694.5, 90, 15.2, 0, 3.0, 'r71_stand');

    // ===== 5) 大学部学生宿舍 1 栋（706,-811）46×12×5F，台地 5.0m =====
    var baseD = 5.0;
    var H3 = block(706, -811, 46, 12, 5, 3.2, baseD, { doorX: 706, alt: true, tag: 'r71_dorm' });
    portal(706, -811, 46, 12, baseD, 706, '方岛学院 · 大学部学生宿舍', '学生宿舍 1 栋 · 宿管值班室', '#6a4a8a');
    // 台基 + 前平台 + 六步台阶（pad 可走）
    bStone.box(50, baseD, 4.6, 706, baseD / 2, -803.0);
    if (XF.world.addPad) XF.world.addPad(681, 731, -805.3, -800.8, baseD, 'r71_dorm_terrace');
    for (var st = 0; st < 6; st++) {
      var stz = -800.45 + st * 0.46, stTop = baseD - 0.333 * (st + 1);
      bStone.box(18, stTop - 2.4, 0.46, 706, (stTop + 2.4) / 2, stz);
      if (XF.world.addPad) XF.world.addPad(697, 715, stz - 0.23, stz + 0.23, stTop, 'r71_dorm_step');
    }
    // 阳台板（南立面 2F–5F）+ 屋顶设备
    for (var fb = 1; fb <= 4; fb++) {
      bStone.box(46.4, 0.16, 0.9, 706, baseD + fb * 3.2 - 0.5, -804.6);
      bGlassB.box(46.2, 0.85, 0.06, 706, baseD + fb * 3.2 - 0.02, -804.18);
    }
    bStone.box(5.6, 2.4, 4.2, 694, H3 + 1.2, -813);
    bFrame.cyl(1.2, 1.2, 2.2, 12, 718, H3 + 1.7, -813);
    bFrame.box(1.4, 0.9, 1.0, 714, H3 + 0.45, -808.5);
    // 坡道口指示牌（楼梯东侧独立立柱，按地形高度落地）
    var sgy = gyAt(720.5, -796.4);
    bFrame.box(0.16, 3.3, 0.16, 720.5, sgy + 1.65, -796.4);
    bStone.box(3.6, 0.86, 0.14, 720.5, sgy + 3.2, -796.4);
    sign(G0, '大学部生活区 ↑ 学生宿舍 · 生活服务中心', 720.5, sgy + 3.2, -796.32, 0, 3.4, 0.62, { bg: '#6a4a8a', fg: '#fbf2ff', tw: 1024, th: 96, size: 44 });
    if (XF.world.addBox) XF.world.addBox(720.5, -796.4, 0.5, 0.5, sgy - 0.5, sgy + 3.6, 'r71_uni_sign');

    // ===== 6) 大学生活服务中心（706,-841）42×12×2F，台地 7.9m =====
    var baseL = 7.9;
    var H4 = block(706, -841, 42, 12, 2, 4.4, baseL, { doorX: 706, tag: 'r71_life' });
    portal(706, -841, 42, 12, baseL, 706, '方岛学院 · 大学生活服务中心', '学生食堂 · 舞蹈社活动室 · 自习角', '#a05a2a');
    bStone.box(45.6, baseL, 4.4, 706, baseL / 2, -833.0);
    if (XF.world.addPad) XF.world.addPad(683.2, 728.8, -835.2, -831.0, baseL, 'r71_life_terrace');
    for (var st2 = 0; st2 < 5; st2++) {
      var stz2 = -830.75 + st2 * 0.46, stTop2 = baseL - 0.34 * (st2 + 1);
      bStone.box(18, stTop2 - 5.4, 0.46, 706, (stTop2 + 5.4) / 2, stz2);
      if (XF.world.addPad) XF.world.addPad(697, 715, stz2 - 0.23, stz2 + 0.23, stTop2, 'r71_life_step');
    }
    bStone.box(4.8, 2.0, 3.6, 720, H4 + 1.0, -843);
    bFrame.box(1.3, 0.8, 0.9, 692, H4 + 0.4, -842);
    // 屋顶光伏板（D 级屋顶设备示范：斜面深蓝板 + 支架）
    var pvMat = std(0x1c3a6a, 0.28, 0.0, 0x0a1630);
    for (var pv = 0; pv < 3; pv++) {
      var pvx = 694 + pv * 10.2;
      var pval = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 3.0), pvMat);
      pval.rotation.x = -1.19;
      pval.position.set(pvx, H4 + 1.06, -838.6);
      pval.userData.noCull = true;
      G0.add(pval);
      bFrame.box(8.4, 0.12, 0.12, pvx, H4 + 0.55, -839.6);
      bFrame.box(8.4, 0.12, 0.12, pvx, H4 + 1.55, -837.6);
      bFrame.box(0.12, 1.05, 0.12, pvx - 4.0, H4 + 0.55, -838.6);
      bFrame.box(0.12, 1.05, 0.12, pvx + 4.0, H4 + 0.55, -838.6);
    }

    // ===== 7) 校园绿化 / 座椅 / 路灯 / 指示牌 =====
    [[745, -750, 1.0], [745, -741, 0.95], [748, -731, 0.9], [838, -742, 1.0], [840, -728, 0.95], [842, -714, 0.9],
     [730, -750, 0.95], [723, -760, 0.9], [736, -712, 0.9], [832, -704, 0.9],
     [688, -793, 0.95], [724, -793, 0.95], [684, -822, 1.0], [728, -822, 1.0], [688, -836, 0.9], [724, -836, 0.9],
     [684, -850, 1.0], [728, -850, 1.0]].forEach(function (t) { tree(t[0], t[1], t[2]); });
    bench(706, -795.6, Math.PI);
    bench(706, -823.5, Math.PI);
    bench(736, -748, Math.PI / 2);
    [[742, -756], [742, -738], [764, -746], [820, -746], [720, -797.6], [692, -797.6], [720, -828.0], [692, -828.0], [752, -704], [812, -704]].forEach(function (p) { lamp(p[0], p[1]); });
    // 中学部方向指示牌（操场北入口旁）
    bFrame.box(0.12, 2.2, 0.12, 722, 1.1, -707.5);
    bStone.box(3.6, 0.72, 0.12, 722, 2.2, -707.5);
    sign(G0, '← 中学部实验楼 · 教学楼 · 看台', 722, 2.2, -707.42, 0, 3.4, 0.5, { bg: '#1d4a5e', fg: '#eaf8ff', tw: 1024, th: 96, size: 42 });

    // 合并网格入组（每个材质 1 个 draw call）
    var meshes = [
      [bWall.mesh(wW, true, true)], [bWall2.mesh(wW2, true, true)], [bStone.mesh(stone, true, true)],
      [bFrame.mesh(frame, true, true)], [bRoof.mesh(roof, true, true)], [bWood.mesh(wood, true, true)],
      [bSeat.mesh(seatM, true, true)], [bLeaf.mesh(leafM, true, true)], [bLeaf2.mesh(leaf2M, true, true)],
      [bTrunk.mesh(trunkM, true, true)], [bGlow.mesh(new THREE.MeshBasicMaterial({ color: 0xfff2c8, toneMapped: false }), false, false)],
      [bGlassB.mesh(gl, false, false)], [bDark.mesh(glassDark, false, false)]
    ];
    meshes.forEach(function (arr) { arr[0].userData.noCull = true; G0.add(arr[0]); });
    // 台地补 pad 之外的旧碰撞：无
    G0.traverse(function (o) { o.userData.noCull = true; });
  }


  /* ============================================================
   * 7) 世界入口挂接（替换 RB 通用入口；教室出口改回走廊）
   * ============================================================ */
  var ENTRIES = [
    { id: 'r71_police_hq', x: -330, z: 97.4, r: 3.8, label: '进入 · 方岛警察总局（接警大厅）', room: 'r71_police_hq' },
    { id: 'r71_fire_station', x: -145, z: 547.2, r: 3.8, label: '进入 · 方岛消防站（车库）', room: 'r71_fire_station' },
    { id: 'r71_city_library', x: 415, z: -64.4, r: 3.8, label: '进入 · 方岛中心图书馆', room: 'r71_city_library' },
    { id: 'r71_youth_innov', x: 388, z: -336.4, r: 3.8, label: '进入 · 方岛青少年创新中心', room: 'r71_youth_innov' },
    { id: 'r71_eco_hall', x: 1052, z: 432, r: 3.8, label: '进入 · 全息生态互动馆', room: 'r71_eco_hall' }
  ];
  // 这些是 realbld 自动生成的通用门厅入口，由 R71 的 SSS 专用室内入口替代
  var REPLACE = ['bld_b17', 'bld_b18', 'bld_b20', 'bld_b21', 'bld_b16'];
  var attached = false;
  function attach() {
    if (attached) return;
    var G = XF.game, L = I.list;
    if (!G || !G.registerInteractable) return;
    if (!L || !L.classroom || !L.mall_1f) return; // 等 buildAll 完成
    attached = true;
    try { buildHospitalER(XF.engine && XF.engine.scene); } catch (eER) { }
    REPLACE.forEach(function (id) { if (G.removeInteractable) G.removeInteractable(id); });
    // R71：方岛之眼售票厅 / 观光电梯 / 观光层升级（替换 life_fill 的占位入口 amb_eye_ticket）
    try { buildEyeEntrance(XF.engine && XF.engine.scene); } catch (eEye) { }
    if (L.observation) {
      if (G.removeInteractable) G.removeInteractable('amb_eye_ticket');
      try { upgradeEyeObs(); } catch (eObs) { if (window.console) console.error('[r71] eyeObs', eObs); }
      if (!G.getInteractable('r71_eye_ticket')) {
        G.registerInteractable({
          id: 'r71_eye_ticket', x: 120.0, z: 252.0, r: 3.0, label: '买票 · 方岛之眼观光层（80 方币）',
          action: function () {
            var Gm = XF.game;
            function say(lines) { if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start(lines); }
            if (Gm.flag('r71_eye_ticket')) {
              say([{ name: '售票员', text: '您的票已经买好啦（当日有效），出这扇门往东走到塔下南门，凭票乘观光电梯上 255 米观光层就行。' }]);
              return;
            }
            if (!Gm.spend(80)) {
              say([{ name: '售票员', text: '成人票 80 方币一张。零花钱不够的话，攒够了再来，姐姐给你留张好看的票。' }]);
              return;
            }
            Gm.setFlag('r71_eye_ticket', true);
            say([
              { name: '售票员', text: '好嘞，成人票一张，80 方币，收好——出这扇门往东走到塔下南门，刷票进观光电梯，直达 255 米观光层！' },
              { name: '小方', text: '（票面印着方岛之眼的剪影，背面还有一张小小的全岛地图。）', role: 'thought' }
            ]);
          }
        });
      }
      if (!G.getInteractable('r71_eye_lift')) {
        G.registerInteractable({
          id: 'r71_eye_lift', x: 150, z: 286.2, r: 2.8, label: '乘观光电梯 · 上方岛之眼观光层（255m）',
          action: function () {
            var Gm = XF.game;
            if (!Gm.flag('r71_eye_ticket')) {
              if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start([{ name: '检票员', text: '请先到西侧蓝色雨棚的「方岛之眼 · 售票厅」买票，再凭票乘观光电梯。' }]);
              return;
            }
            if (XF.ui && XF.ui.hud) XF.ui.hud.toast('叮——观光电梯门合上，高速上行 · 255 米观光层到了');
            I.enter('observation');
          }
        });
      }
    }
    // R71：中学部实验楼 / 连廊教学楼 / 看台 + 大学部学生宿舍与生活服务中心
    try { buildCampus(XF.engine && XF.engine.scene); } catch (eCampus) { if (window.console) console.error('[r71] campus', eCampus); }
    [
      { id: 'r71_mid_lab', x: 764, z: -750.6, r: 3.2, label: '进入 · 中学部实验楼（科学大厅）', room: 'r71_mid_lab' },
      { id: 'r71_mid_hall', x: 812, z: -719.6, r: 3.2, label: '进入 · 中学部教学楼（一层走廊）', room: 'r71_mid_hall' },
      { id: 'r71_uni_dorm', x: 706, z: -802.4, r: 3.0, label: '进入 · 大学部学生宿舍', room: 'r71_uni_dorm' },
      { id: 'r71_uni_life', x: 706, z: -832.6, r: 3.0, label: '进入 · 大学生活服务中心', room: 'r71_uni_life' }
    ].forEach(function (e) {
      if (!L[e.room] || G.getInteractable(e.id)) return;
      G.registerInteractable({
        id: e.id, x: e.x, z: e.z, r: e.r, label: e.label,
        action: function () { I.enter(e.room); }
      });
    });
    if (!G.getInteractable('r71_mid_stand')) {
      G.registerInteractable({
        id: 'r71_mid_stand', x: 781, z: -704.6, r: 3.0, label: '看台 · 坐下来看看操场',
        action: function () {
          if (XF.ui && XF.ui.hud) XF.ui.hud.toast('在看台上坐下——深蓝色座椅晒得暖烘烘的，操场上跑步的班级刚跑完一圈');
        }
      });
    }
    if (L.hosp_1f && !G.getInteractable('r71_hosp_er')) {
      G.registerInteractable({
        id: 'r71_hosp_er', x: 727.6, z: -563, r: 3.2, label: '进入 · 方岛医院急诊通道（24H 分诊）',
        action: function () { I.enter('hosp_1f'); }
      });
    }
    ENTRIES.forEach(function (e) {
      if (!L[e.room] || G.getInteractable(e.id)) return;
      G.registerInteractable({
        id: e.id, x: e.x, z: e.z, r: e.r, label: e.label,
        action: function () { I.enter(e.room); }
      });
    });
    // 五（3）班教室：走出教室 → 回博学楼二层走廊（不再直接瞬移回校门外）
    (G.interactables || []).forEach(function (it) {
      if (it.interior !== 'classroom') return;
      if (it._spotAct === 'exit' || it.label === '走出教室') {
        it._spotAct = 'r71_to_corridor';
        it.label = '走出教室 · 回二楼走廊';
        it.action = function () { I.enter('r71_school_corridor', 'r71_corr_class'); };
      }
    });
  }
  XF.world.r71Civic = {
    list: ['r71_school_corridor', 'r71_police_hq', 'r71_fire_station', 'r71_city_library', 'r71_youth_innov', 'r71_eco_hall', 'r71_mid_lab', 'r71_mid_hall', 'r71_uni_dorm', 'r71_uni_life'],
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
