/* kangdao_int.js —— 康岛室内（R24，6 套，自定义 origin 放在 7600,7600 起的独立片区）
 * kang_lobby  康岛国际大酒店 1F 大堂（大理石挑高 + 水晶吊灯 + 香槟金电梯 + 前台）
 * kang_2f     2F 自助餐厅 · 观海餐厅（手环换午餐券 + 嵌入式小烤炉）
 * kang_3f     3F 云端缆车站（7 个登车口 → 温泉岛 / 极光穹顶 / 火山岛 / 绿坪 / 金沙海滩 / 欢乐岛 / 探险岛）
 * kang_23f    23F 客房 23085（小方 & 方方的房间：两张床 / 空调出风口 / 电视 / 浴缸热水 / 窗外绿冠火山）
 * kang_top    顶层 360° 环形玻璃观光大厅（云端漫步登舱口 + 全景画环）
 * kang_aurora 极光穹顶室内雪场大厅（LED 天幕 / 三公里雪道 / 雪具中心 / 暖房餐厅 / 雪人）
 */
(function () {
  'use strict';
  var XF = window.XF;
  if (!XF.world || !XF.world.interiors) { console.error('[KD] interiors 未加载，kangdao_int 跳过'); return; }
  var I = XF.world.interiors;
  var K = XF.world.kangdao;
  var U = XF.util;
  var PI = Math.PI, TAU = PI * 2;

  function std(c, r, m, e, o) {
    var p = { color: c, roughness: r === undefined ? 0.82 : r, metalness: m || 0, emissive: e || 0x000000 };
    if (o) for (var k in o) p[k] = o[k];
    return new THREE.MeshStandardMaterial(p);
  }
  function bx(g, w, h, d, x, y, z, mat, cast) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z); if (cast) m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  }
  function cy(g, rt, rb, h, x, y, z, mat, seg, cast) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 16), mat);
    m.position.set(x, y + h / 2, z); if (cast) m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
  }
  function sp(g, r, x, y, z, mat, ws, hs) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, ws || 12, hs || 9), mat);
    m.position.set(x, y, z); g.add(m); return m;
  }
  function pl(g, w, h, x, y, z, ry, mat) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m); return m;
  }
  function light(g, x, y, z, color, intensity, dist) {
    var l = new THREE.PointLight(color || 0xfff0d8, intensity || 0.9, dist || 22, 1.6);
    l.position.set(x, y, z); g.add(l); return l;
  }
  function textPlane(g, text, x, y, z, ry, w, h, o) {
    o = o || {};
    var tex = XF.world.mats.textTexture(text, { w: o.tw || 512, h: o.th || 112, bg: o.bg || '#153c55', fg: o.fg || '#ffffff', size: o.size || 56, border: o.border !== false, borderColor: o.borderColor || 'rgba(255,255,255,0.7)', glow: o.glow });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m); return m;
  }
  function canvasPlane(g, w, h, x, y, z, drawFn, opt) {
    opt = opt || {};
    var cv = U.canvas(1024, 512, drawFn);
    var tex = U.tex(cv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: opt.double ? THREE.DoubleSide : THREE.FrontSide, transparent: !!opt.alpha, depthWrite: opt.depthWrite !== false }));
    m.position.set(x, y, z); if (opt.rx) m.rotation.x = opt.rx; if (opt.ry) m.rotation.y = opt.ry; g.add(m); return m;
  }
  function shell(def, g, w, d, h, opt) {
    opt = opt || {};
    var O = def.origin;
    function coll(lx, lz, cw, cd, y0, y1, tag) { XF.world.addBox(O.x + lx, O.z + lz, cw, cd, y0, y1, tag || 'int_wall'); }
    var floorMat = opt.floorMat || std(opt.floor || 0xe9e2d4, 0.55, 0.05);
    var wallMat = opt.wallMat || std(opt.wall || 0xf4efe4, 0.88);
    var ceilMat = opt.ceilMat || std(0xf8f8f4, 0.95);
    var fl = bx(g, w, 0.12, d, 0, -0.06, 0, floorMat); fl.castShadow = false;
    bx(g, w + 1.2, 0.16, d + 1.2, 0, h + 0.08, 0, ceilMat).castShadow = false;
    // 墙
    bx(g, w + 0.6, h, 0.3, 0, h / 2, -d / 2 - 0.15, wallMat).castShadow = false;
    bx(g, w + 0.6, h, 0.3, 0, h / 2, d / 2 + 0.15, wallMat).castShadow = false;
    bx(g, 0.3, h, d, -w / 2 - 0.15, h / 2, 0, wallMat).castShadow = false;
    bx(g, 0.3, h, d, w / 2 + 0.15, h / 2, 0, wallMat).castShadow = false;
    // 踢脚线
    var sk = std(0xd9d0c0, 0.7);
    bx(g, w, 0.16, 0.08, 0, 0.08, -d / 2 + 0.04, sk); bx(g, w, 0.16, 0.08, 0, 0.08, d / 2 - 0.04, sk);
    bx(g, 0.08, 0.16, d, -w / 2 + 0.04, 0.08, 0, sk); bx(g, 0.08, 0.16, d, w / 2 - 0.04, 0.08, 0, sk);
    coll(0, 0, w + 3, d + 3, -1.0, 0.02, 'int_floor');
    coll(0, -d / 2 - 0.3, w + 1, 0.6, 0, h + 1, 'int_wall');
    coll(0, d / 2 + 0.3, w + 1, 0.6, 0, h + 1, 'int_wall');
    coll(-w / 2 - 0.3, 0, 0.6, d + 1, 0, h + 1, 'int_wall');
    coll(w / 2 + 0.3, 0, 0.6, d + 1, 0, h + 1, 'int_wall');
    // 顶灯带
    var lampMat = new THREE.MeshBasicMaterial({ color: opt.lampColor || 0xfff3d8 });
    var n = Math.max(1, Math.round(w / 7));
    for (var i = 0; i < n; i++) bx(g, Math.min(2.2, w / n * 0.55), 0.06, 0.6, -w / 2 + (i + 0.5) * (w / n), h - 0.02, opt.stripZ || 0, lampMat).castShadow = false;
    return coll;
  }
  function spot(def, id, lx, lz, r, label, action, opts) {
    var s = { id: id, x: def.origin.x + lx, z: def.origin.z + lz, r: r, label: label, action: action, lx: lx, lz: lz };
    if (opts) for (var k in opts) s[k] = opts[k];
    def.spots.push(s); return s;
  }
  function toast(m) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(m); }
  function G() { return XF.game; }
  function hotelExit() { return { x: K.x - 40, z: K.z - 90.2, y: 2.7, ry: 0 }; }

  // ---------- 画布：远景（绿冠火山 / 果冻海）----------
  function drawFarView(ctx, w, h) {
    // 天空
    var sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
    sky.addColorStop(0, '#6fb9e6'); sky.addColorStop(1, '#d6eef8');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h * 0.6);
    // 云
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    [[180, 110, 90], [330, 80, 60], [760, 100, 110], [900, 70, 55], [600, 140, 70]].forEach(function (c) {
      ctx.beginPath(); ctx.ellipse(c[0], c[1], c[2], c[2] * 0.38, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(c[0] + c[2] * 0.5, c[1] + 10, c[2] * 0.6, c[2] * 0.3, 0, 0, TAU); ctx.fill();
    });
    // 海
    var sea = ctx.createLinearGradient(0, h * 0.58, 0, h);
    sea.addColorStop(0, '#63c8d6'); sea.addColorStop(0.5, '#2f9fc0'); sea.addColorStop(1, '#1d6f96');
    ctx.fillStyle = sea; ctx.fillRect(0, h * 0.58, w, h * 0.42);
    // 左侧：冒白汽的绿冠火山
    ctx.fillStyle = '#3f8a4c';
    ctx.beginPath(); ctx.moveTo(40, h * 0.6); ctx.quadraticCurveTo(220, h * 0.16, 330, h * 0.2); ctx.quadraticCurveTo(420, h * 0.26, 560, h * 0.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5aa35c';
    ctx.beginPath(); ctx.moveTo(120, h * 0.6); ctx.quadraticCurveTo(260, h * 0.3, 330, h * 0.32); ctx.quadraticCurveTo(390, h * 0.34, 470, h * 0.6); ctx.closePath(); ctx.fill();
    // 火山口 + 白汽
    ctx.fillStyle = '#7a6a5c'; ctx.beginPath(); ctx.ellipse(330, h * 0.2, 34, 9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    [[335, 150, 42], [350, 110, 34], [370, 76, 28], [395, 50, 20]].forEach(function (c) { ctx.beginPath(); ctx.ellipse(c[0], c[1], c[2], c[2] * 0.62, 0, 0, TAU); ctx.fill(); });
    // 远处小岛
    ctx.fillStyle = '#3e8a52';
    ctx.beginPath(); ctx.ellipse(720, h * 0.6, 90, 16, 0, PI, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(930, h * 0.6, 60, 11, 0, PI, TAU); ctx.fill();
    // 近处沙滩线
    ctx.fillStyle = '#ecd9a8'; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.9); ctx.quadraticCurveTo(w * 0.5, h * 0.86, w, h * 0.93); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    // 浪花
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5;
    for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0, h * 0.66 + i * 26); ctx.bezierCurveTo(w * 0.3, h * 0.66 + i * 26 - 8, w * 0.6, h * 0.66 + i * 26 + 10, w, h * 0.66 + i * 26 - 4); ctx.stroke(); }
  }
  function drawPanorama(ctx, w, h) {
    var sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
    sky.addColorStop(0, '#5aa8dc'); sky.addColorStop(1, '#cfeaf6');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h * 0.58);
    // 太阳
    var sg = ctx.createRadialGradient(w * 0.2, h * 0.18, 10, w * 0.2, h * 0.18, 130);
    sg.addColorStop(0, 'rgba(255,246,200,0.95)'); sg.addColorStop(0.25, 'rgba(255,240,180,0.5)'); sg.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h * 0.6);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var c = 0; c < 14; c++) { ctx.beginPath(); ctx.ellipse(120 + c * 140, 70 + (c % 4) * 24, 70 - (c % 3) * 10, 22, 0, 0, TAU); ctx.fill(); }
    // 海
    var sea = ctx.createLinearGradient(0, h * 0.56, 0, h);
    sea.addColorStop(0, '#7ed6dc'); sea.addColorStop(0.35, '#3fb0c6'); sea.addColorStop(1, '#1f77a0');
    ctx.fillStyle = sea; ctx.fillRect(0, h * 0.56, w, h * 0.44);
    // 岛影（从左到右：火山 / 温泉岛 / 酒店主岛 / 极光穹顶 / 风味岛 / 欢乐岛）
    ctx.fillStyle = '#3f8a4c';
    ctx.beginPath(); ctx.moveTo(60, h * 0.57); ctx.quadraticCurveTo(170, h * 0.2, 230, h * 0.24); ctx.quadraticCurveTo(300, h * 0.3, 390, h * 0.57); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(235, h * 0.14, 30, 18, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(245, h * 0.08, 22, 14, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a9455';
    ctx.beginPath(); ctx.ellipse(520, h * 0.57, 120, 26, 0, PI, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1180, h * 0.57, 150, 24, 0, PI, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1520, h * 0.57, 90, 18, 0, PI, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1760, h * 0.57, 110, 22, 0, PI, TAU); ctx.fill();
    // 极光穹顶（银白巨鲸）
    ctx.fillStyle = '#dbe8ef';
    ctx.beginPath(); ctx.ellipse(1180, h * 0.57, 130, 46, 0, PI, TAU); ctx.fill();
    ctx.strokeStyle = '#7fe3ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(1180, h * 0.57, 130, 46, 0, PI, TAU); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(1180, h * 0.57, 76, 30, 0, PI, TAU); ctx.stroke();
    // 酒店主岛 + 白色酒店塔楼（画面下方近景，俯视）
    ctx.fillStyle = '#5da54b';
    ctx.beginPath(); ctx.ellipse(880, h * 0.6, 230, 50, 0, PI, TAU); ctx.fill();
    ctx.fillStyle = '#f7f4ec'; ctx.fillRect(845, h * 0.36, 46, h * 0.22);
    ctx.fillStyle = '#bfe0f2'; for (var f = 0; f < 8; f++) ctx.fillRect(850, h * 0.375 + f * 14, 36, 6);
    ctx.fillStyle = '#e9c97a'; ctx.fillRect(843, h * 0.345, 50, 10);
    // 摩天轮 / 帐篷
    ctx.strokeStyle = '#e0584c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(1020, h * 0.52, 34, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#e0584c'; ctx.beginPath(); ctx.moveTo(960, h * 0.6); ctx.lineTo(985, h * 0.5); ctx.lineTo(1010, h * 0.6); ctx.closePath(); ctx.fill();
    // 浪花
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4;
    for (var i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, h * 0.7 + i * 24); ctx.bezierCurveTo(w * 0.3, h * 0.7 + i * 24 - 8, w * 0.65, h * 0.7 + i * 24 + 8, w, h * 0.7 + i * 24 - 6); ctx.stroke(); }
  }

  // ============================================================
  // 1. 1F 大堂
  // ============================================================
  var defLobby = {
    id: 'kang_lobby', name: '康岛国际大酒店 · 大堂',
    origin: { x: 7600, z: 7600 },
    entry: { x: 0, z: 13.5, y: 0.1, ry: PI },
    exitPos: { x: K.x - 40, z: K.z - 90.2, y: 2.75, ry: 0 },
    build: function (g, def) {
      var W = 46, D = 34, H = 12;
      var marble = std(0xece6da, 0.28, 0.08);
      var wallM = std(0xf3eee2, 0.8);
      shell(def, g, W, D, H, { floorMat: marble, wallMat: wallM, floor: 0xece6da, lampColor: 0xfff0cc });
      // 地毯 + 圆形拼花
      bx(g, 12, 0.04, 24, 0, 0.02, 0, std(0xb8564c, 0.9)).castShadow = false;
      var med = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.05, 36), std(0xe9d9b4, 0.5));
      med.position.set(0, 0.055, 0); g.add(med);
      var med2 = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.16, 6, 36), std(0xc8a85a, 0.35, 0.5)); med2.rotation.x = PI / 2; med2.position.set(0, 0.08, 0); g.add(med2);
      // 香槟金立柱 × 2 排
      var goldM = std(0xd9b25f, 0.3, 0.7), colM = std(0xf4efe4, 0.6);
      for (var r = -1; r <= 1; r += 2) for (var c = 0; c < 3; c++) {
        var px = r * 10.5, pz = -12 + c * 9;
        cy(g, 0.62, 0.7, H - 0.4, px, 0, pz, colM, 18, true);
        cy(g, 0.78, 0.78, 0.5, px, 0, pz, goldM, 18);
        cy(g, 0.78, 0.78, 0.5, px, H - 1.2, pz, goldM, 18);
      }
      // 水晶吊灯（中央）
      cy(g, 0.18, 0.22, 4.6, 0, H - 4.8, 0, goldM, 10);
      var lampGlow = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });
      [[3.6, 6.6, 0.9], [2.5, 7.7, 0.55], [1.4, 8.5, 0.25]].forEach(function (rr) {
        var t = new THREE.Mesh(new THREE.TorusGeometry(rr[0], 0.12, 6, 26), goldM); t.rotation.x = PI / 2; t.position.set(0, rr[1], 0); g.add(t);
        var n = Math.round(rr[0] * 7);
        for (var i = 0; i < n; i++) {
          var a = i / n * TAU;
          var s = sp(g, rr[2] * 0.32, Math.cos(a) * rr[0], rr[1] - 0.4 - (i % 2) * 0.35, Math.sin(a) * rr[0], lampGlow, 8, 6);
        }
      });
      sp(g, 1.0, 0, 8.9, 0, lampGlow, 12, 8);
      light(g, 0, 6.5, 0, 0xfff0d0, 1.15, 34);
      light(g, -14, 5, 8, 0xffe9c8, 0.6, 20); light(g, 14, 5, 8, 0xffe9c8, 0.6, 20);

      // 前台（北侧）
      var deskY = 0;
      bx(g, 18, 1.15, 2.0, 0, deskY, -12.5, std(0xb88a58, 0.5)); bx(g, 18.4, 0.12, 2.4, 0, deskY + 1.15, -12.5, goldM);
      bx(g, 18, 3.6, 0.5, 0, deskY, -14.6, std(0xe6d4b0, 0.6));                 // 背景墙
      bx(g, 14, 2.2, 0.14, 0, 1.0, -14.3, std(0x2c4a5e, 0.3));
      textPlane(g, '康岛国际大酒店 · 前台', 0, 4.7, -14.2, 0, 13, 1.7, { tw: 1024, th: 128, bg: '#123d55', fg: '#ffe9b0', size: 68, borderColor: '#e6c26a' });
      textPlane(g, '入住办理 · 行李寄存', 0, 1.25, -11.42, 0, 7, 0.7, { tw: 512, th: 80, bg: '#f2ead8', fg: '#5a4630', size: 44, border: false });
      // 前台后架子 + 时钟
      bx(g, 5, 2.4, 0.6, -11.5, 0, -13.9, std(0x8a6a46, 0.7));
      cy(g, 0.7, 0.7, 0.1, 11.5, 3.2, -14.15, goldM, 20).rotation.x = PI / 2;
      cy(g, 0.55, 0.55, 0.12, 11.5, 3.25, -14.12, std(0xffffff, 0.4), 20).rotation.x = PI / 2;

      // 香槟金电梯（西墙 x=-22.6）：两扇门 + 呼梯面板
      function elevator(z0, label) {
        bx(g, 0.3, 3.4, 3.0, -W / 2 + 0.12, 0, z0, goldM);
        bx(g, 0.34, 2.9, 2.3, -W / 2 + 0.22, 0, z0, std(0xdfe5ea, 0.22, 0.85));
        bx(g, 0.36, 2.9, 0.08, -W / 2 + 0.24, 0, z0, std(0x8d98a4, 0.4, 0.6));
        bx(g, 0.3, 0.5, 3.0, -W / 2 + 0.12, 3.4, z0, std(0x2a3642, 0.5));
        textPlane(g, label, -W / 2 + 0.36, 3.65, z0, PI / 2, 2.7, 0.42, { tw: 256, th: 64, bg: '#1f2c38', fg: '#ffd98a', size: 34, border: false });
        cy(g, 0.12, 0.12, 0.3, -W / 2 + 0.5, 1.2, z0 + 2.1, goldM, 8);
      }
      elevator(-11, '2F 自助餐厅'); elevator(-6, '3F 云端缆车'); elevator(-1, '23F 客房'); elevator(4, '顶层 观光厅');
      // 电梯厅指示牌（东墙镜像）
      textPlane(g, '香槟金电梯', -W / 2 + 0.42, 4.9, -3.5, PI / 2, 9, 1.2, { tw: 512, th: 96, bg: '#7a5a22', fg: '#ffe9b0', size: 56, borderColor: '#e6c26a' });

      // 休息区沙发（东侧）
      function sofa(x, z, ry, col) {
        var t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t);
        bx(t, 4.4, 0.5, 1.6, 0, 0.15, 0, col, true); bx(t, 4.4, 0.7, 0.4, 0, 0.6, -0.62, col);
        bx(t, 0.4, 0.62, 1.6, -2.2, 0.2, 0, col); bx(t, 0.4, 0.62, 1.6, 2.2, 0.2, 0, col);
        bx(t, 1.2, 0.36, 1.0, -1.1, 0.66, 0.1, std(0xf4e6c8, 0.9)); bx(t, 1.2, 0.36, 1.0, 1.1, 0.66, 0.1, std(0xf4e6c8, 0.9));
      }
      sofa(14, 6, -PI / 2, std(0x3f7fa8, 0.85)); sofa(19.4, 6, -PI / 2, std(0xe0b45a, 0.85)); sofa(14, -3, -PI / 2, std(0x3f7fa8, 0.85));
      bx(g, 2.6, 0.45, 1.5, 16.8, 0, 6, std(0x8a6a46, 0.6), true); cy(g, 0.3, 0.35, 0.5, 16.8, 0.45, 6, std(0xd9e6ee, 0.1, 0.2), 12);
      bx(g, 2.6, 0.45, 1.5, 16.8, 0, -3, std(0x8a6a46, 0.6), true);
      // 盆栽
      [[-13, 10], [13, 11], [-13, -8], [12, -9], [-19, 14], [19, 14]].forEach(function (p) {
        cy(g, 0.55, 0.42, 0.8, p[0], 0, p[1], std(0xefe6d6, 0.6), 12);
        sp(g, 0.85, p[0], 1.45, p[1], std(0x3f8f4a, 0.9, 0, 0x0a2a10), 10, 8);
        sp(g, 0.6, p[0] + 0.3, 1.95, p[1] - 0.2, std(0x55a65a, 0.9), 10, 8);
      });
      // 大门（南墙装饰：双开玻璃门 + 门厅雨棚内景）
      bx(g, 8.4, 5.0, 0.2, 0, 0, D / 2 - 0.1, std(0xe9d9a8, 0.4, 0.3));
      bx(g, 3.6, 4.4, 0.16, -1.9, 0, D / 2 - 0.2, std(0xaad8ee, 0.1, 0.1, 0x335566, { transparent: true, opacity: 0.5 }));
      bx(g, 3.6, 4.4, 0.16, 1.9, 0, D / 2 - 0.2, std(0xaad8ee, 0.1, 0.1, 0x335566, { transparent: true, opacity: 0.5 }));
      textPlane(g, '大堂入口 · 康岛国际大酒店', 0, 5.7, D / 2 - 0.25, PI, 12, 1.0, { tw: 768, th: 96, bg: '#f4efe4', fg: '#1c4a63', size: 46, border: false });
      // 地面导视
      textPlane(g, '前台 ↑', -5.6, 0.06, -6, 0, 3, 0.6, { tw: 256, th: 64, bg: 'rgba(0,0,0,0)', fg: '#8a6a3a', size: 40, border: false }).rotation.x = -PI / 2;
      textPlane(g, '香槟金电梯 ←', 2, 0.06, -2, 0, 4.4, 0.6, { tw: 384, th: 64, bg: 'rgba(0,0,0,0)', fg: '#8a6a3a', size: 40, border: false }).rotation.x = -PI / 2;

      // ---- 交互点 ----
      spot(def, 'exit', 0, 16.1, 2.2, '推门出去（回酒店正门）', function () { I.exit(); });
      spot(def, 'checkin', 0, -10.9, 3.0, '前台 · 办理入住 / 领房卡', function () {
        if (!G().flag('kd_checkedin')) {
          G().setFlag('kd_checkedin', true);
          toast('已办理入住：23085 房（小方 & 方方）· 乘香槟金电梯上 23F');
        } else toast('前台：23085 房，祝你们在康岛玩得开心！');
      });
      spot(def, 'lift2', -19.6, -11, 2.3, '香槟金电梯 → 2F 自助餐厅', function () { I.enter('kang_2f'); });
      spot(def, 'lift3', -19.6, -6, 2.3, '香槟金电梯 → 3F 云端缆车站', function () { I.enter('kang_3f'); });
      spot(def, 'lift23', -19.6, -1, 2.3, '香槟金电梯 → 23F 客房 23085', function () { I.enter('kang_23f'); });
      spot(def, 'lift23b', -19.6, 1.6, 2.3, '香槟金电梯 → 23F 客房 23086（家人房）', function () { I.enter('kang_23f2'); });
      spot(def, 'liftTop', -19.6, 4, 2.3, '香槟金电梯 → 顶层观光大厅', function () { I.enter('kang_top'); });
    }
  };

  // ============================================================
  // 2. 2F 自助餐厅 · 观海餐厅
  // ============================================================
  var def2F = {
    id: 'kang_2f', name: '2F 自助餐厅 · 观海餐厅',
    origin: { x: 7770, z: 7600 },
    entry: { x: 0, z: 11, y: 0.1, ry: PI },
    exitPos: { x: K.x - 40, z: K.z - 90.2, y: 2.75, ry: 0 },
    build: function (g, def) {
      var W = 44, D = 30, H = 6;
      shell(def, g, W, D, H, { floor: 0xdcc6a2, wall: 0xf6efdf, lampColor: 0xffe9c0, stripZ: 2 });
      var woodM = std(0xb88a58, 0.65), woodD = std(0x7b5636, 0.7);
      // 观海落地窗（南墙内侧装饰大窗：海景画布）
      function seaView(ctx, w, h) {
        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.55); sky.addColorStop(0, '#79c2e8'); sky.addColorStop(1, '#dcf1f8');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h * 0.55);
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (var i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(120 + i * 170, 70 + (i % 3) * 26, 80, 24, 0, 0, TAU); ctx.fill(); }
        var sea = ctx.createLinearGradient(0, h * 0.55, 0, h); sea.addColorStop(0, '#7fd6dc'); sea.addColorStop(0.4, '#3fb0c8'); sea.addColorStop(1, '#1f7aa2');
        ctx.fillStyle = sea; ctx.fillRect(0, h * 0.55, w, h * 0.45);
        ctx.fillStyle = '#3f8a4c'; ctx.beginPath(); ctx.moveTo(60, h * 0.56); ctx.quadraticCurveTo(190, h * 0.2, 250, h * 0.25); ctx.quadraticCurveTo(330, h * 0.32, 430, h * 0.56); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.82)'; ctx.beginPath(); ctx.ellipse(255, h * 0.13, 34, 20, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 5; for (var k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(0, h * 0.66 + k * 30); ctx.bezierCurveTo(w * 0.3, h * 0.66 + k * 30 - 8, w * 0.6, h * 0.66 + k * 30 + 10, w, h * 0.66 + k * 30 - 4); ctx.stroke(); }
      }
      bx(g, 40, 4.2, 0.25, 0, 0.4, D / 2 - 0.35, std(0xf6f6f2, 0.5));
      var view = canvasPlane(g, 38, 3.8, 0, 2.5, D / 2 - 0.5, seaView, { ry: PI });
      for (var wv = -3; wv <= 3; wv++) bx(g, 0.22, 4.0, 0.3, wv * 6.4, 0.5, D / 2 - 0.48, std(0xfafaf6, 0.5));
      bx(g, 40.4, 0.22, 0.36, 0, 4.55, D / 2 - 0.46, std(0xfafaf6, 0.5));
      // 自助取餐台（北墙一排 + 中央岛台）
      var steel = std(0xd4dce2, 0.25, 0.7);
      bx(g, 34, 0.95, 2.4, 0, 0, -12.6, std(0x9a744c, 0.6)); bx(g, 34.4, 0.1, 2.8, 0, 0.95, -12.6, std(0xf4f0e6, 0.35));
      var foodCols = [0xe0584c, 0xf3c34e, 0x58b868, 0xf08a3c, 0xd88fb0, 0x8f6bd0, 0x4aa8c8, 0xd9b25f, 0xc8e070];
      for (var i = 0; i < 12; i++) {
        var fx = -14.6 + i * 2.65;
        bx(g, 2.1, 0.14, 1.5, fx, 1.05, -12.6, steel);
        bx(g, 1.8, 0.2, 1.2, fx, 1.14, -12.6, std(foodCols[i % foodCols.length], 0.7));
        bx(g, 2.0, 0.1, 0.1, fx, 1.5, -11.95, steel);
      }
      textPlane(g, '自助取餐台 · 手环换午餐券', 0, 4.7, -14.2, 0, 20, 1.5, { tw: 1024, th: 112, bg: '#6b3f1e', fg: '#ffe9b0', size: 56 });
      // 中央岛台（水果 / 甜品 / 饮品）
      bx(g, 14, 0.95, 3.0, -8, 0, -2, std(0x9a744c, 0.6)); bx(g, 14.4, 0.1, 3.4, 0, 0.95, -2, std(0xf4f0e6, 0.35));
      for (var j = 0; j < 6; j++) { bx(g, 1.6, 0.25, 1.4, -13.2 + j * 2.1, 1.05, -2, std(foodCols[(j + 3) % foodCols.length], 0.7)); }
      textPlane(g, '水果 · 甜品 · 饮品', -8, 1.62, -0.2, 0, 8, 0.7, { tw: 512, th: 80, bg: '#f4ecd8', fg: '#6b3f1e', size: 42, border: false });

      // 餐桌 + 嵌入式小烤炉
      function table(x, z, chairs) {
        cy(g, 1.25, 1.25, 0.1, x, 0.72, z, woodM, 18, true);
        cy(g, 0.14, 0.4, 0.72, x, 0, z, woodD, 10);
        var grill = cy(g, 0.42, 0.42, 0.12, x, 0.83, z, std(0x2b3440, 0.5, 0.4), 14);
        cy(g, 0.3, 0.3, 0.04, x, 0.95, z, new THREE.MeshBasicMaterial({ color: 0xff8a3c }), 12);
        for (var k = 0; k < chairs; k++) {
          var a = k * TAU / chairs + 0.5;
          var cx2 = x + Math.cos(a) * 1.85, cz2 = z + Math.sin(a) * 1.85;
          bx(g, 0.7, 0.45, 0.7, cx2, 0.28, cz2, std(0xc89b6a, 0.8), true);
          bx(g, 0.7, 0.55, 0.12, cx2 - Math.cos(a) * 0.32, 0.7, cz2 - Math.sin(a) * 0.32, std(0xc89b6a, 0.8), true, Math.atan2(Math.cos(a), Math.sin(a)));
        }
      }
      var rows = [-10, 0, 10];
      rows.forEach(function (rz, ri) {
        for (var c2 = 0; c2 < 4; c2++) table(3 + c2 * 6.2, rz + (c2 % 2) * 1.5, 4);
        for (var c3 = 0; c3 < 2; c3++) table(-17 + c3 * 6.2, rz + 3, 4);
      });
      // 灯 + 窗边氛围光
      light(g, 0, 4.6, 2, 0xffe9c8, 0.9, 30); light(g, -12, 4.2, -8, 0xffe4bc, 0.55, 18); light(g, 12, 4.2, -8, 0xffe4bc, 0.55, 18);
      // 电梯厅出口（南墙西侧）
      bx(g, 4.4, 3.2, 0.3, -18.5, 0, D / 2 - 0.3, std(0xd9b25f, 0.35, 0.6));
      bx(g, 3.4, 2.8, 0.34, -18.5, 0, D / 2 - 0.32, std(0xdfe5ea, 0.25, 0.8));
      textPlane(g, '电梯厅', -18.5, 3.55, D / 2 - 0.5, PI, 3, 0.6, { tw: 256, th: 64, bg: '#1f2c38', fg: '#ffd98a', size: 36, border: false });

      spot(def, 'exit', -18.5, 13.4, 2.6, '电梯厅 · 下大堂', function () { I.enter('kang_lobby'); });
      spot(def, 'up3', 14, 13.4, 2.6, '电梯 → 3F 云端缆车站', function () { I.enter('kang_3f'); });
      spot(def, 'buffet', 0, -10.4, 3.2, '自助取餐台 · 手环换午餐券', function () {
        if (G().flag('kd_lunch_done')) { toast('自助午餐已经吃过啦，晚点再来～'); return; }
        G().setFlag('kd_lunch_done', true);
        G().state.satiety = 100;
        toast('🍽️ 手环换了午餐券：烤鱿鱼、椰子冻、彩虹冰沙……吃得好饱！');
      });
      spot(def, 'window', 14, 13.2, 2.6, '观海窗边 · 看果冻海', function () {
        toast('窗外是果冻海，左边的远处能看到冒着白汽的绿冠火山～');
      });
    }
  };

  // ============================================================
  // 3. 3F 云端缆车站（7 个登车口）
  // ============================================================
  var GATES = [
    { id: 'hotspring', n: '温泉岛', col: 0x2f8a5a, colc: 0x58c88a, time: '约 6 分钟' },
    { id: 'aurora', n: '极光穹顶', col: 0x3a7aa8, colc: 0x8fd0ee, time: '约 15 分钟' },
    { id: 'volcano', n: '火山岛', col: 0x8a4a2a, colc: 0xf08a3c, time: '约 9 分钟' },
    { id: 'green', n: '绿坪', col: 0x5a9a3a, colc: 0xa8e07a, time: '约 5 分钟' },
    { id: 'beach', n: '金沙海滩', col: 0xb89a3a, colc: 0xf3d76a, time: '约 4 分钟' },
    { id: 'happy', n: '欢乐岛', col: 0xc8452e, colc: 0xff9a6a, time: '约 7 分钟' },
    { id: 'explore', n: '探险岛', col: 0x2a6a3a, colc: 0x6fd07a, time: '约 8 分钟' }
  ];
  var def3F = {
    id: 'kang_3f', name: '3F 云端缆车站',
    origin: { x: 7940, z: 7600 },
    entry: { x: 0, z: 11.5, y: 0.1, ry: PI },
    exitPos: { x: K.x - 40, z: K.z - 90.2, y: 2.75, ry: 0 },
    build: function (g, def) {
      var W = 42, D = 28, H = 7;
      shell(def, g, W, D, H, { floor: 0xcdd6de, wall: 0xeef3f6, lampColor: 0xdff4ff, stripZ: 3 });
      // 天窗灯带（淡蓝）
      for (var i = 0; i < 5; i++) bx(g, 6, 0.1, 1.2, -16 + i * 8, H - 0.08, 4, new THREE.MeshBasicMaterial({ color: 0x9fe2ff })).castShadow = false;
      // 7 个登车口（北墙）
      GATES.forEach(function (gt, i) {
        var gx = -15 + i * 5;
        var fm = std(gt.col, 0.5, 0.1);
        bx(g, 3.6, 4.4, 0.5, gx, 0, -12.6, fm);
        bx(g, 2.6, 3.6, 0.55, gx, 0.1, -12.55, std(0xbfe4f4, 0.1, 0.2, 0x2a4a5e, { transparent: true, opacity: 0.55 }));
        bx(g, 3.9, 0.35, 0.8, gx, 4.4, -12.5, std(0xf4f4f0, 0.5));
        // 登车牌
        textPlane(g, gt.n, gx, 5.45, -12.2, 0, 4.4, 0.95, { tw: 384, th: 96, bg: '#' + gt.col.toString(16).padStart(6, '0'), fg: '#ffffff', size: 56 });
        textPlane(g, '登车口 ' + (i + 1) + ' · ' + gt.time, gx, 4.78, -12.32, 0, 4.2, 0.42, { tw: 384, th: 64, bg: '#1c2c3a', fg: gt.colc ? ('#' + gt.colc.toString(16).padStart(6, '0')) : '#ffffff', size: 30, border: false });
        // 地面等候黄线 + 引导牌
        bx(g, 3.2, 0.03, 0.25, gx, 0.03, -10.6, std(0xf3c34e, 0.7)).castShadow = false;
        cy(g, 0.06, 0.06, 1.3, gx + 1.9, 0, -10.8, std(0x9aa6b2, 0.4, 0.5), 6);
        textPlane(g, gt.n + ' →', gx + 1.9, 1.5, -10.8, 0, 2.2, 0.42, { tw: 256, th: 64, bg: '#' + gt.col.toString(16).padStart(6, '0'), fg: '#ffffff', size: 34 });
      });
      // 吊挂导向牌
      textPlane(g, '云端缆车站 · 七岛登车口', 0, 6.2, 2, 0, 18, 1.3, { tw: 1024, th: 112, bg: '#0f4566', fg: '#eaf7ff', size: 62 });
      // 中央候车座椅
      for (var b = -1; b <= 1; b++) {
        var bx0 = b * 9;
        bx(g, 5.6, 0.16, 0.9, bx0, 0.46, 2.5, std(0x3f8fd0, 0.7), true);
        bx(g, 5.6, 0.6, 0.14, bx0, 0.58, 2.06, std(0x3f8fd0, 0.7), true);
        bx(g, 0.14, 0.46, 0.9, bx0 - 2.6, 0, 2.5, std(0x9aa6b2, 0.4, 0.5)); bx(g, 0.14, 0.46, 0.9, bx0 + 2.6, 0, 2.5, std(0x9aa6b2, 0.4, 0.5));
      }
      light(g, 0, 6, -4, 0xe6f6ff, 0.95, 32); light(g, -12, 5, 6, 0xdff2ff, 0.5, 18); light(g, 12, 5, 6, 0xdff2ff, 0.5, 18);
      // 电梯厅门（南墙）
      bx(g, 4.4, 3.2, 0.3, 0, 0, D / 2 - 0.3, std(0xd9b25f, 0.35, 0.6));
      bx(g, 3.4, 2.8, 0.34, 0, 0, D / 2 - 0.32, std(0xdfe5ea, 0.25, 0.8));
      textPlane(g, '电梯厅 · 大堂 / 2F 自助餐厅', 0, 3.6, D / 2 - 0.5, PI, 7, 0.6, { tw: 512, th: 64, bg: '#1f2c38', fg: '#ffd98a', size: 34, border: false });

      spot(def, 'exit', 0, 13.4, 1.5, '电梯厅 · 下大堂', function () { I.enter('kang_lobby'); });
      spot(def, 'down2f', 17, 12.8, 2.4, '楼梯 · 下 2F 自助餐厅', function () { I.enter('kang_2f'); });
      GATES.forEach(function (gt, i) {
        var gx = -15 + i * 5;
        spot(def, 'gate_' + gt.id, gx, -10.6, 2.2, '登缆车 → ' + gt.n + '（' + gt.time + '）', function () {
          if (K.play && K.play.gate) K.play.gate(gt.id);
          else toast('缆车调度中…');
        });
      });
    }
  };

  // ============================================================
  // 4. 23F 客房 23085（小方 & 方方的房间）
  // ============================================================
  var def23F = {
    id: 'kang_23f', name: '23F 客房 23085 · 小方 & 方方',
    origin: { x: 7600, z: 7770 },
    entry: { x: 0, z: 5.4, y: 0.1, ry: PI },
    exitPos: { x: K.x - 40, z: K.z - 90.2, y: 2.75, ry: 0 },
    build: function (g, def) {
      var W = 22, D = 15, H = 3.8;
      shell(def, g, W, D, H, { floor: 0xd8c4a8, wall: 0xf5f0e6, lampColor: 0xfff0d0, stripZ: 0 });
      var woodM = std(0xb88a58, 0.65), whiteM = std(0xf7f5ef, 0.7), sheetM = std(0xf8f6f0, 0.9), blueM = std(0x6fb6e0, 0.9), mintM = std(0x8fd6c4, 0.9);
      // 大窗（南墙）+ 窗外远景（左边能看到冒白汽的绿冠火山）
      bx(g, 11.6, 2.5, 0.2, -1.5, 0.95, D / 2 - 0.22, std(0xfafaf6, 0.5));
      canvasPlane(g, 11.0, 2.2, -1.5, 2.2, D / 2 - 0.36, drawFarView, { ry: PI });
      bx(g, 0.16, 2.3, 0.24, -1.5, 1.05, D / 2 - 0.32, std(0xfafaf6, 0.5));
      bx(g, 11.6, 0.14, 0.3, -1.5, 3.45, D / 2 - 0.3, std(0xfafaf6, 0.5));
      bx(g, 11.6, 0.16, 0.34, -1.5, 0.9, D / 2 - 0.3, std(0xfafaf6, 0.5));
      // 窗帘
      bx(g, 1.2, 2.5, 0.16, -7.8, 0.95, D / 2 - 0.42, std(0xe9dcc6, 0.9)); bx(g, 1.2, 2.5, 0.16, 4.8, 0.95, D / 2 - 0.42, std(0xe9dcc6, 0.9));
      // 空调出风口（窗上方）
      bx(g, 4.4, 0.34, 0.24, 0, 3.42, D / 2 - 0.5, std(0xe6e9ec, 0.5, 0.2));
      for (var v = 0; v < 7; v++) bx(g, 0.1, 0.26, 0.06, -1.8 + v * 0.6, 3.46, D / 2 - 0.64, std(0x9aa6b2, 0.5));
      // 两张床（左：小方 / 右：方方）
      function bed(x, col, name) {
        bx(g, 2.4, 0.34, 4.4, x, 0.08, -2.2, woodM, true);
        bx(g, 2.25, 0.26, 4.15, x, 0.42, -2.2, sheetM, true);
        bx(g, 2.26, 0.1, 2.5, x, 0.66, -2.8, col, true);
        bx(g, 2.28, 0.06, 0.5, x, 0.66, -1.62, sheetM);
        bx(g, 1.5, 0.22, 0.85, x, 0.68, -4.05, whiteM, true);
        bx(g, 2.5, 1.15, 0.22, x, 0.08, -4.6, woodM, true);       // 床头板
        textPlane(g, name, x, 1.25, -4.48, 0, 1.5, 0.36, { tw: 256, th: 64, bg: '#f2ead8', fg: '#5a4630', size: 32, border: false });
      }
      bed(-4.6, blueM, '小方的床'); bed(2.2, mintM, '方方的床');
      // 床头柜 + 台灯
      [-1.3, 5.6].forEach(function (x) {
        bx(g, 0.9, 0.62, 0.7, x, 0.05, -4.1, woodM, true);
        cy(g, 0.06, 0.09, 0.4, x, 0.67, -4.1, std(0xd9b25f, 0.4, 0.6), 8);
        cy(g, 0.28, 0.36, 0.4, x, 1.06, -4.1, std(0xfff0c8, 0.8, 0, 0x8a6a20), 12);
      });
      // 电视（东墙）+ 电视柜
      bx(g, 0.5, 1.9, 3.6, W / 2 - 0.55, 0.05, -2.0, woodM, true);
      bx(g, 0.16, 1.45, 2.7, W / 2 - 0.86, 1.15, -2.0, std(0x222a32, 0.3, 0.3), true);
      bx(g, 0.12, 1.3, 2.5, W / 2 - 0.92, 1.22, -2.0, std(0x37546a, 0.15, 0.2, 0x122633));
      // 书桌 + 椅子 + 烧水壶（西墙）
      bx(g, 1.6, 0.09, 3.6, -W / 2 + 1.2, 0.78, 2.2, woodM, true);
      bx(g, 0.14, 0.78, 3.4, -W / 2 + 0.55, 0, 2.2, woodM, true); bx(g, 0.14, 0.78, 3.4, -W / 2 + 1.85, 0, 2.2, woodM, true);
      bx(g, 0.8, 0.4, 0.8, -W / 2 + 2.6, 0.24, 2.2, woodM, true); bx(g, 0.8, 0.6, 0.14, -W / 2 + 2.98, 0.6, 2.2, woodM, true);
      cy(g, 0.16, 0.2, 0.42, -W / 2 + 1.1, 0.87, 1.2, std(0xe6e9ec, 0.3, 0.5), 12);
      // 浴缸（东侧靠窗：玻璃隔断 + 白色浴缸 + 热水蒸气）
      bx(g, 0.14, 2.4, 4.4, 5.2, 0, 4.4, std(0xbfe4f2, 0.08, 0.1, 0x335566, { transparent: true, opacity: 0.35 }));
      var tub = std(0xf8f8f5, 0.35);
      bx(g, 3.4, 0.62, 2.1, 8.2, 0, 4.1, tub, true);
      bx(g, 2.9, 0.1, 1.7, 8.2, 0.56, 4.1, std(0x9fe0ec, 0.1, 0.1, 0x2a6a7a, { transparent: true, opacity: 0.85 }));
      cy(g, 0.05, 0.05, 0.5, 9.7, 0.62, 4.1, std(0xd9b25f, 0.3, 0.7), 8);
      bx(g, 0.4, 0.1, 0.6, 9.6, 0.95, 4.1, std(0xd9b25f, 0.3, 0.7));
      light(g, 8.2, 1.6, 4.1, 0xfff2dc, 0.45, 7);
      // 行李架 + 挂钩
      bx(g, 1.4, 0.45, 0.6, -8.4, 0.04, 0.5, woodM, true);
      bx(g, 1.2, 0.5, 0.45, -8.4, 0.5, 0.5, std(0x3d8bd6, 0.7), true);
      // 考据：小方趣生活2 第61章 客房：侧墙海岛挂画、床边拖鞋、浴缸边浴盐托盘
      canvasPlane(g, 2.6, 1.6, -W / 2 + 0.25, 2.2, -2.0, drawFarView, { ry: PI / 2 });
      bx(g, 0.9, 0.08, 0.32, -5.6, 0.06, -1.5, std(0xe9dcc6, 0.9)); bx(g, 0.9, 0.08, 0.32, -5.6, 0.06, -1.0, std(0xe9dcc6, 0.9));
      bx(g, 0.9, 0.08, 0.32, 3.2, 0.06, -1.5, std(0xd8e8d8, 0.9)); bx(g, 0.9, 0.08, 0.32, 3.2, 0.06, -1.0, std(0xd8e8d8, 0.9));
      bx(g, 0.9, 0.1, 0.5, 6.4, 0.06, 5.6, std(0xd9b25f, 0.35, 0.6));
      cy(g, 0.1, 0.12, 0.32, 6.2, 0.16, 5.6, std(0xf0b6c8, 0.8), 8);
      cy(g, 0.1, 0.12, 0.32, 6.6, 0.16, 5.6, std(0x8fd6c4, 0.8), 8);
      // 灯
      light(g, 0, 3.2, 0, 0xfff0d8, 0.85, 18); light(g, -5, 2.4, -3, 0xffe9c8, 0.4, 9); light(g, 4, 2.4, -3, 0xffe9c8, 0.4, 9);

      spot(def, 'exit', 8.6, 6.3, 2.0, '乘香槟金电梯回大堂', function () { I.enter('kang_lobby'); });
      spot(def, 'rest', -4.6, -1.4, 2.3, '躺下休息（小方的床）', function () {
        G().state.satiety = Math.max(G().state.satiety || 0, 85);
        toast('小憩了一会儿，软软的床好舒服～ 精力恢复！');
      });
      spot(def, 'bath', 7.4, 3.2, 2.2, '浴缸 · 放热水泡澡', function () {
        toast('浴缸里放满了热水，热气腾腾，泡一泡一天的疲惫都没了～');
      });
      spot(def, 'view', -1.5, 5.9, 2.4, '看窗外 · 远眺绿冠火山', function () {
        toast('窗外是果冻海和远处的岛影——远景左边，能看到那座冒白汽的绿冠火山。');
      });
      spot(def, 'tv', 9.0, -2.0, 2.2, '打开电视', function () {
        toast('📺 电视里正在播康岛旅游频道：「欢迎来到康岛度假群岛——没有居民区，只有度假酒店和欢笑」');
      });
    }
  };

  // ============================================================
  // 4b. 23F 客房 23086（家人房：爸爸妈妈 / 爷爷奶奶 / 方琪）
  //     与 23085 相邻，串门可见；窗外同样是绿冠火山远景
  // ============================================================
  var def23F2 = {
    id: 'kang_23f2', name: '23F 客房 23086 · 家人房',
    origin: { x: 7670, z: 7770 },
    entry: { x: 0, z: 5.4, y: 0.1, ry: PI },
    exitPos: { x: K.x - 40, z: K.z - 90.2, y: 2.75, ry: 0 },
    build: function (g, def) {
      var W = 22, D = 15, H = 3.8;
      shell(def, g, W, D, H, { floor: 0xd8c4a8, wall: 0xf5f0e6, lampColor: 0xfff0d0, stripZ: 0 });
      var woodM = std(0xb88a58, 0.65), whiteM = std(0xf7f5ef, 0.7), sheetM = std(0xf8f6f0, 0.9);
      var warmM = std(0xe0a889, 0.9), mintM = std(0x8fd6c4, 0.9), pinkM = std(0xf0b6c8, 0.9);
      // 大窗 + 窗外远景（绿冠火山）
      bx(g, 11.6, 2.5, 0.2, -1.5, 0.95, D / 2 - 0.22, std(0xfafaf6, 0.5));
      canvasPlane(g, 11.0, 2.2, -1.5, 2.2, D / 2 - 0.36, drawFarView, { ry: PI });
      bx(g, 0.16, 2.3, 0.24, -1.5, 1.05, D / 2 - 0.32, std(0xfafaf6, 0.5));
      bx(g, 11.6, 0.14, 0.3, -1.5, 3.45, D / 2 - 0.3, std(0xfafaf6, 0.5));
      bx(g, 11.6, 0.16, 0.34, -1.5, 0.9, D / 2 - 0.3, std(0xfafaf6, 0.5));
      bx(g, 1.2, 2.5, 0.16, -7.8, 0.95, D / 2 - 0.42, std(0xe9dcc6, 0.9));
      bx(g, 1.2, 2.5, 0.16, 4.8, 0.95, D / 2 - 0.42, std(0xe9dcc6, 0.9));
      // 空调出风口
      bx(g, 4.4, 0.34, 0.24, 0, 3.42, D / 2 - 0.5, std(0xe6e9ec, 0.5, 0.2));
      for (var v = 0; v < 7; v++) bx(g, 0.1, 0.26, 0.06, -1.8 + v * 0.6, 3.46, D / 2 - 0.64, std(0x9aa6b2, 0.5));
      // 三张床：爸妈 / 爷爷奶奶 / 方琪
      function bed(x, w, col, name) {
        bx(g, w, 0.34, 4.4, x, 0.08, -2.2, woodM, true);
        bx(g, w - 0.15, 0.26, 4.15, x, 0.42, -2.2, sheetM, true);
        bx(g, w - 0.2, 0.1, 2.5, x, 0.66, -2.8, col, true);
        bx(g, w - 0.12, 0.06, 0.5, x, 0.66, -1.62, sheetM);
        bx(g, 1.4, 0.22, 0.85, x, 0.68, -4.05, whiteM, true);
        bx(g, w + 0.1, 1.15, 0.22, x, 0.08, -4.6, woodM, true);
        textPlane(g, name, x, 1.25, -4.48, 0, 1.5, 0.36, { tw: 256, th: 64, bg: '#f2ead8', fg: '#5a4630', size: 32, border: false });
      }
      bed(-6.6, 3.2, warmM, '爸爸妈妈');
      bed(-1.0, 2.0, mintM, '爷爷 奶奶');
      bed(4.6, 1.6, pinkM, '方琪');
      // 床头柜
      [-3.6, 1.9].forEach(function (x) {
        bx(g, 0.85, 0.62, 0.7, x, 0.05, -4.1, woodM, true);
        cy(g, 0.28, 0.36, 0.4, x, 1.06, -4.1, std(0xfff0c8, 0.8, 0, 0x8a6a20), 12);
      });
      // 电视 + 电视柜
      bx(g, 0.5, 1.9, 3.6, W / 2 - 0.55, 0.05, -2.0, woodM, true);
      bx(g, 0.16, 1.45, 2.7, W / 2 - 0.86, 1.15, -2.0, std(0x222a32, 0.3, 0.3), true);
      bx(g, 0.12, 1.3, 2.5, W / 2 - 0.92, 1.22, -2.0, std(0x37546a, 0.15, 0.2, 0x122633));
      // 行李箱 + 儿童小凳
      bx(g, 1.6, 0.5, 1.0, -8.6, 0.02, 1.0, std(0x3d8bd6, 0.7), true);
      bx(g, 1.2, 0.45, 0.9, -8.6, 0.55, 1.0, std(0x2f6fa8, 0.7), true);
      bx(g, 0.7, 0.4, 0.7, 4.6, 0.02, 0.4, pinkM, true);
      // 考据：小方趣生活2 第61章 家人房：侧墙海岛挂画、床边拖鞋
      canvasPlane(g, 2.6, 1.6, -W / 2 + 0.25, 2.2, -2.0, drawFarView, { ry: PI / 2 });
      bx(g, 0.9, 0.08, 0.32, -7.6, 0.06, -1.5, std(0xe9dcc6, 0.9)); bx(g, 0.9, 0.08, 0.32, -7.6, 0.06, -1.0, std(0xe9dcc6, 0.9));
      bx(g, 0.9, 0.08, 0.32, 5.6, 0.06, -1.5, std(0xd8e8d8, 0.9)); bx(g, 0.9, 0.08, 0.32, 5.6, 0.06, -1.0, std(0xd8e8d8, 0.9));
      light(g, 0, 3.2, 0, 0xfff0d8, 0.8, 18);
      light(g, -5, 2.4, -3, 0xffe9c8, 0.4, 9);
      light(g, 4, 2.4, -3, 0xffe9c8, 0.4, 9);

      spot(def, 'exit', 8.6, 6.3, 2.0, '乘香槟金电梯回大堂', function () { I.enter('kang_lobby'); });
      spot(def, 'next', 9.4, 5.0, 2.0, '去隔壁 23085 · 小方和方方的房间', function () { I.enter('kang_23f'); });
      spot(def, 'rest', -6.6, -1.4, 2.3, '躺下休息（爸妈的大床）', function () {
        G().state.satiety = Math.max(G().state.satiety || 0, 85);
        toast('在小方家的大床上小憩了一会儿，精力恢复！');
      });
      spot(def, 'view', -1.5, 5.9, 2.4, '看窗外 · 远眺绿冠火山', function () {
        toast('窗外是果冻海和远处的岛影——左边能看到那座冒白汽的绿冠火山。');
      });
      spot(def, 'tv', 9.0, -2.0, 2.2, '打开电视', function () {
        toast('电视里正在播康岛旅游频道：欢迎来到康岛度假群岛——没有居民区，只有度假酒店和欢笑。');
      });
    }
  };

  // ============================================================
  // 5. 顶层 360° 环形观光大厅
  // ============================================================
  var defTop = {
    id: 'kang_top', name: '顶层 · 360° 环形观光大厅',
    origin: { x: 7770, z: 7770 },
    entry: { x: 0, z: 12.2, y: 0.1, ry: PI },
    exitPos: { x: K.x - 40, z: K.z - 90.2, y: 2.75, ry: 0 },
    build: function (g, def) {
      var R = 16, H = 5.6, O = def.origin;
      function coll(lx, lz, cw, cd, y0, y1, tag) { XF.world.addBox(O.x + lx, O.z + lz, cw, cd, y0, y1, tag || 'int_wall'); }
      // 地板 + 碰撞
      var fl = cy(g, R + 0.4, R + 0.4, 0.3, 0, -0.28, 0, std(0xf0e8d8, 0.3, 0.1), 40); fl.castShadow = false;
      // 同心圆地毯环
      [[3.6, 0.04, 0xd9b25f], [8.6, 0.035, 0x9fd0e8]].forEach(function (t) { var m = new THREE.Mesh(new THREE.TorusGeometry(t[0], t[1] * 2.2, 4, 48), std(t[2], 0.7)); m.rotation.x = PI / 2; m.position.y = 0.06; g.add(m); });
      coll(0, 0, R * 2.4, R * 2.4, -1, 0.02, 'int_floor');
      // 玻璃幕墙环（圆筒，BackSide 从内部可见）
      var glassRing = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 36, 1, true), new THREE.MeshStandardMaterial({ color: 0xbfe6f4, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.22, side: THREE.BackSide, depthWrite: false }));
      glassRing.position.y = H / 2; g.add(glassRing);
      // 12 根白色立柱
      for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; cy(g, 0.32, 0.36, H, Math.cos(a) * (R - 0.5), 0, Math.sin(a) * (R - 0.5), std(0xf7f4ec, 0.6), 12); }
      // 顶环 + 中央天窗
      var ring = new THREE.Mesh(new THREE.RingGeometry(5.2, R + 0.6, 40, 1), std(0xf4f0e6, 0.9)); ring.rotation.x = PI / 2; ring.position.y = H + 0.05; g.add(ring);
      var ocu = new THREE.Mesh(new THREE.CircleGeometry(5.2, 32), new THREE.MeshBasicMaterial({ color: 0xcdeafa, side: THREE.DoubleSide })); ocu.rotation.x = PI / 2; ocu.position.y = H + 0.08; g.add(ocu);
      var ocuRing = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.22, 8, 40), std(0xd9b25f, 0.3, 0.7)); ocuRing.rotation.x = PI / 2; ocuRing.position.y = H + 0.02; g.add(ocuRing);
      // 360° 全景画环（远看群岛）
      var cvs = U.canvas(2048, 512, function (ctx, w, h) { drawPanorama(ctx, w, h); });
      var ptex = U.tex(cvs, { wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping });
      var pano = new THREE.Mesh(new THREE.CylinderGeometry(52, 52, 26, 40, 1, true), new THREE.MeshBasicMaterial({ map: ptex, side: THREE.BackSide, toneMapped: false }));
      pano.position.y = 4.5; g.add(pano);
      // 中央核心筒：云端漫步 · 登舱口
      cy(g, 3.2, 3.4, H, 0, 0, 0, std(0xf4f0e6, 0.5), 24);
      var gb = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.16, 8, 30), std(0xd9b25f, 0.3, 0.75)); gb.rotation.x = PI / 2; gb.position.y = 2.6; g.add(gb);
      bx(g, 2.4, 2.7, 0.3, 0, 0, 3.3, std(0xbfe4f2, 0.08, 0.2, 0x2f6a86, { transparent: true, opacity: 0.6 }));
      bx(g, 3.0, 0.4, 0.5, 0, 2.75, 3.3, std(0xd9b25f, 0.3, 0.7));
      textPlane(g, '云端漫步 · 登舱口', 0, 4.35, 3.48, 0, 5.0, 0.85, { tw: 512, th: 96, bg: '#133d58', fg: '#ffe9b0', size: 52 });
      // 环形观景长椅
      var bench = new THREE.Mesh(new THREE.TorusGeometry(10.6, 0.36, 8, 44), std(0xefe6d2, 0.8)); bench.rotation.x = PI / 2; bench.position.y = 0.46; g.add(bench);
      for (var b = 0; b < 12; b++) { var ba = b / 12 * TAU; cy(g, 0.12, 0.12, 0.36, Math.cos(ba) * 10.6, 0, Math.sin(ba) * 10.6, std(0xd9b25f, 0.4, 0.5), 8); }
      // 观景望远镜 × 4
      [[13.4, 0], [-13.4, 0], [0, 13.4], [0, -13.4]].forEach(function (p) {
        cy(g, 0.08, 0.12, 1.1, p[0], 0, p[1], std(0x9aa6b2, 0.35, 0.6), 8);
        var t = cy(g, 0.14, 0.2, 0.8, p[0], 1.05, p[1], std(0x4a5662, 0.4, 0.5), 10); t.rotation.z = p[0] > 2 ? 1.2 : (p[0] < -2 ? -1.2 : 0); t.rotation.x = p[1] > 2 ? -1.2 : (p[1] < -2 ? 1.2 : 0);
      });
      // 四周小盆栽 + 灯
      for (var pl = 0; pl < 6; pl++) { var pa = pl / 6 * TAU + 0.5; cy(g, 0.42, 0.34, 0.6, Math.cos(pa) * 6.4, 0, Math.sin(pa) * 6.4, std(0xefe6d6, 0.6), 10); sp(g, 0.6, Math.cos(pa) * 6.4, 1.1, Math.sin(pa) * 6.4, std(0x3f8f4a, 0.9), 9, 7); }
      light(g, 0, 4.8, 0, 0xfff3da, 1.0, 30); light(g, 9, 3.5, 0, 0xdff2ff, 0.5, 16); light(g, -9, 3.5, 0, 0xdff2ff, 0.5, 16);
      // 电梯门（南侧）
      bx(g, 4.0, 3.0, 0.4, 0, 0, R - 0.3, std(0xd9b25f, 0.35, 0.6));
      bx(g, 3.0, 2.6, 0.44, 0, 0, R - 0.32, std(0xdfe5ea, 0.25, 0.8));

      spot(def, 'exit', -4.6, 13.6, 1.9, '电梯 · 下大堂', function () { I.enter('kang_lobby'); });
      spot(def, 'skywalk', 0, 4.7, 2.6, '云端漫步 · 登舱口（环康岛全景飞行）', function () {
        if (K.play && K.play.startSkyWalk) K.play.startSkyWalk();
        else toast('云端漫步舱正在检修…');
      });
    }
  };

  // ============================================================
  // 6. 极光穹顶 室内雪场大厅
  // ============================================================
  var defAurora = {
    id: 'kang_aurora', name: '极光穹顶 · 室内雪场大厅',
    origin: { x: 7940, z: 7770 },
    entry: { x: 0, z: 18.5, y: 0.1, ry: PI },
    exitPos: { x: K.x + 60, z: K.z - 650 + 82, y: K.gy(60, -568) + 0.2, ry: PI },
    build: function (g, def) {
      var W = 76, D = 46, H = 14;
      var snowM = std(0xf2f8ff, 0.55);
      shell(def, g, W, D, H, { floorMat: snowM, wall: 0xeaf4fb, ceilMat: std(0xdfeaf2, 0.9), lampColor: 0xe6f6ff, stripZ: 0 });
      // 地板上的雪道色线（3 条）
      [0x3d8bd6, 0xe0584c, 0x3fb8ad].forEach(function (c, i) {
        bx(g, 56, 0.03, 0.7, -4 - i * 4, 0.03, 4 - i * 6, std(c, 0.8)).rotation.y = -0.2;
        bx(g, 56, 0.03, 0.7, 4 - i * 2, 0.03, -10 - i * 3, std(c, 0.8)).rotation.y = -0.2;
      });
      // 弧顶 LED 天幕（模拟蓝天阳光）
      function skyLED(ctx, w, h) {
        var sk = ctx.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, '#3f8fd8'); sk.addColorStop(0.55, '#7fc4ee'); sk.addColorStop(1, '#d8f0fb');
        ctx.fillStyle = sk; ctx.fillRect(0, 0, w, h);
        var sg = ctx.createRadialGradient(w * 0.72, h * 0.3, 8, w * 0.72, h * 0.3, 160);
        sg.addColorStop(0, 'rgba(255,252,225,1)'); sg.addColorStop(0.2, 'rgba(255,244,190,0.75)'); sg.addColorStop(1, 'rgba(255,244,190,0)');
        ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        [[140, 110, 110], [420, 80, 80], [700, 130, 100], [930, 90, 70]].forEach(function (c) { ctx.beginPath(); ctx.ellipse(c[0], c[1], c[2], c[2] * 0.32, 0, 0, TAU); ctx.fill(); });
        // 远山剪影
        ctx.fillStyle = 'rgba(180,215,235,0.8)';
        ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.72); ctx.lineTo(140, h * 0.46); ctx.lineTo(300, h * 0.7); ctx.lineTo(460, h * 0.4); ctx.lineTo(640, h * 0.68); ctx.lineTo(820, h * 0.44); ctx.lineTo(1024, h * 0.72); ctx.lineTo(1024, h); ctx.closePath(); ctx.fill();
      }
      var led = canvasPlane(g, 60, 30, 0, H - 0.35, -2, skyLED, { rx: PI / 2 });
      led.material = led.material.clone(); led.material.side = THREE.DoubleSide; led.rotation.x = PI / 2;
      // 仿真雪岩 + 针叶林布景墙（北墙一面 + 两侧）
      function sceneWall(ctx, w, h) {
        var sk = ctx.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, '#bfe2f4'); sk.addColorStop(1, '#eaf6fc');
        ctx.fillStyle = sk; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#dbe8ee'; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.55); ctx.lineTo(180, h * 0.32); ctx.lineTo(380, h * 0.6); ctx.lineTo(560, h * 0.28); ctx.lineTo(760, h * 0.58); ctx.lineTo(1024, h * 0.4); ctx.lineTo(1024, h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f4f9fc'; ctx.beginPath(); ctx.moveTo(180, h * 0.32); ctx.lineTo(250, h * 0.44); ctx.lineTo(110, h * 0.46); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(560, h * 0.28); ctx.lineTo(640, h * 0.42); ctx.lineTo(490, h * 0.44); ctx.closePath(); ctx.fill();
        // 针叶林
        for (var i = 0; i < 22; i++) {
          var tx = 20 + i * 47, th = 90 + (i % 4) * 30, ty = h * 0.82;
          ctx.fillStyle = i % 2 ? '#2f6a44' : '#3a7a4e';
          for (var k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(tx, ty - th + k * th * 0.26 - 20); ctx.lineTo(tx + 30 - k * 5, ty - th * 0.3 + k * th * 0.26); ctx.lineTo(tx - 30 + k * 5, ty - th * 0.3 + k * th * 0.26); ctx.closePath(); ctx.fill(); }
          ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.moveTo(tx, ty - th - 20); ctx.lineTo(tx + 12, ty - th * 0.72 + 0.26 * th); ctx.lineTo(tx - 12, ty - th * 0.72 + 0.26 * th); ctx.closePath(); ctx.fill();
        }
      }
      bx(g, 62, 7.5, 0.3, 0, 0, -D / 2 + 0.5, std(0xdfeaf2, 0.6));
      canvasPlane(g, 60, 7.0, 0, 3.8, -D / 2 + 0.7, sceneWall, {});
      // 仿真雪岩（立体岩石）
      [[-28, -16, 2.6], [-22, -18, 1.8], [24, -17, 2.2], [30, -14, 1.6], [-33, -8, 1.5], [33, -4, 1.4]].forEach(function (p, i) {
        var m = new THREE.Mesh(new THREE.DodecahedronGeometry(p[2], 0), std(0xc9d8e2, 0.85)); m.position.set(p[0], p[2] * 0.55, p[1]); m.rotation.y = i; m.scale.y = 0.75; g.add(m);
        var sn = sp(g, p[2] * 0.7, p[0], p[2] * 1.02, p[1], snowM, 10, 7); sn.scale.y = 0.35;
      });
      // 立体针叶树 × 8（带雪顶）
      [[-18, -15], [-10, -17], [10, -16], [17, -14], [28, -10], [-30, -3], [31, 4], [-31, 6]].forEach(function (p, i) {
        var y = 0; cy(g, 0.16, 0.22, 1.0, p[0], y, p[1], std(0x7b5636, 0.8), 6);
        var c1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.4, 8), std(0x2f6a44, 0.85)); c1.position.set(p[0], 2.1, p[1]); g.add(c1);
        var c2 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.0, 8), std(0x3a7a4e, 0.85)); c2.position.set(p[0], 3.4, p[1]); g.add(c2);
        var c3 = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.7, 8), snowM); c3.position.set(p[0], 4.0, p[1]); g.add(c3);
      });
      // 雪人 × 2
      function snowman(x, z) {
        sp(g, 0.8, x, 0.8, z, snowM, 12, 9); sp(g, 0.58, x, 1.85, z, snowM, 12, 9); sp(g, 0.42, x, 2.6, z, snowM, 12, 9);
        var nose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 8), std(0xf08a3c, 0.7)); nose.position.set(x, 2.62, z + 0.48); nose.rotation.x = PI / 2; g.add(nose);
        sp(g, 0.06, x - 0.15, 2.74, z + 0.36, std(0x222a32, 0.4), 6, 5); sp(g, 0.06, x + 0.15, 2.74, z + 0.36, std(0x222a32, 0.4), 6, 5);
        cy(g, 0.5, 0.5, 0.1, x, 2.92, z, std(0x222a32, 0.6), 14); cy(g, 0.3, 0.34, 0.42, x, 3.0, z, std(0x222a32, 0.6), 14);
        cy(g, 0.5, 0.5, 0.14, x, 1.45, z, std(0xe0584c, 0.8), 16);
        box2(g, 0.08, 0.7, 0.08, x - 0.62, 1.6, z, std(0x7b5636, 0.8)); box2(g, 0.08, 0.7, 0.08, x + 0.62, 1.6, z, std(0x7b5636, 0.8));
      }
      function box2(g2, w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); g2.add(m); return m; }
      snowman(-12, 6); snowman(9, 9);

      // 雪具服务中心（西侧）：柜台 + 雪板架 + 招牌
      bx(g, 3.0, 1.0, 14, -34, 0, 4, std(0xb88a58, 0.6), true); bx(g, 3.4, 0.1, 14.4, -34, 1.0, 4, std(0xf4f0e4, 0.4));
      textPlane(g, '雪具服务中心 · 雪服 / 雪靴 / 头盔 / 雪镜 / 雪板 / 雪圈', -32.4, 4.6, 4, PI / 2, 12, 1.2, { tw: 1024, th: 96, bg: '#1c5c86', fg: '#ffffff', size: 42 });
      var boards = [0xe0584c, 0x3d8bd6, 0xf3c34e, 0x3fb8ad, 0xf08fb0, 0x9b7fd4, 0xf08a3c, 0x58b868];
      for (var bd = 0; bd < 8; bd++) { var bm = box2(g, 0.26, 2.2, 0.7, -34.6, 0.15, -2 + bd * 1.5, std(boards[bd], 0.6)); bm.rotation.z = 0.1; }
      for (var h2 = 0; h2 < 5; h2++) sp(g, 0.3, -33.2, 1.5, -1 + h2 * 1.6, std(boards[(h2 + 2) % 8], 0.5), 10, 7);
      // 暖房餐厅（东侧）：柜台 + 桌椅 + 暖灯
      bx(g, 3.0, 1.0, 12, 33, 0, -8, std(0x9a744c, 0.6), true); bx(g, 3.4, 0.1, 12.4, 33, 1.0, -8, std(0xf4f0e4, 0.4));
      textPlane(g, '暖房餐厅 · 热可可 / 姜茶 / 烤栗子', 31.3, 4.2, -8, -PI / 2, 10, 1.1, { tw: 768, th: 96, bg: '#7a3a22', fg: '#ffe9c0', size: 46 });
      [[24, -8], [24, -14], [27, -2], [20, -14]].forEach(function (p) {
        cy(g, 0.95, 0.95, 0.08, p[0], 0.72, p[1], std(0xb88a58, 0.6), 16);
        cy(g, 0.08, 0.3, 0.72, p[0], 0, p[1], std(0x7b5636, 0.7), 8);
        [[-1.3, 0], [1.3, 0], [0, 1.2]].forEach(function (o) { cy(g, 0.28, 0.3, 0.44, p[0] + o[0], 0, p[1] + o[1], std(0xe0584c, 0.8), 10); });
        sp(g, 0.16, p[0], 0.9, p[1], std(0x8a5a36, 0.6), 8, 6);
      });
      light(g, 30, 3.4, -8, 0xffc888, 0.85, 16);
      // 儿童滑道（东侧偏南）：3 条彩色短滑道
      [[0xe0584c, 13], [0xf3c34e, 15.5], [0x3fb8ad, 18]].forEach(function (s, i) {
        bx(g, 2.2, 2.4, 2.4, 26, 0, s[1], std(0xbfe4f2, 0.2, 0.1, 0x2f5a7a, { transparent: true, opacity: 0.5 }));
        var sl = box2(g, 1.6, 0.18, 7.2, 22.4, 1.35, s[1], std(s[0], 0.5)); sl.rotation.x = 0.34; sl.rotation.y = 0.5;
      });
      textPlane(g, '儿童滑道', 27.5, 3.2, 15.5, -PI / 2, 4.4, 0.8, { tw: 384, th: 80, bg: '#1b6c8a', fg: '#ffffff', size: 48 });
      // 观光缆车（上雪道顶）：站台 + 吊厢 + 招牌
      bx(g, 5, 0.4, 5, 0, 0, -11, std(0x8a98a6, 0.5, 0.5), true);
      [-2.2, 2.2].forEach(function (dx) { cy(g, 0.16, 0.16, 4.6, dx, 0.4, -11, std(0x5a6570, 0.5, 0.5), 8); });
      bx(g, 5.6, 0.4, 5.6, 0, 5.0, -11, std(0x175377, 0.5), true);
      var cab = new THREE.Group(); cab.position.set(0, 5.4, -12.6); g.add(cab);
      box2(cab, 2.2, 2.0, 2.2, 0, -1.6, 0, std(0xbfe4f2, 0.15, 0.2, 0x2f5a7a, { transparent: true, opacity: 0.6 }));
      box2(cab, 2.4, 0.16, 2.4, 0, -1.75, 0, std(0xe0584c, 0.5));
      box2(cab, 0.1, 0.7, 0.1, 0, -0.6, 0, std(0x5a6570, 0.5, 0.5));
      textPlane(g, '封闭式观光缆车 · 上雪道顶（三公里雪道 · 落差 80 米）', 0, 6.6, -11, 0, 26, 1.5, { tw: 1024, th: 128, bg: '#123f5a', fg: '#eaf8ff', size: 54 });
      // 招牌（南门口内侧）
      textPlane(g, '极光穹顶 · 室内滑雪场', 0, 5.6, 22, PI, 26, 2.2, { tw: 1024, th: 128, bg: '#0f4f6e', fg: '#e8fbff', size: 78, borderColor: '#7fe3ff' });
      light(g, 0, 9.5, 0, 0xe6f4ff, 1.0, 46); light(g, -24, 6, 6, 0xffffff, 0.5, 24); light(g, 22, 6, 0, 0xffe9c8, 0.55, 24);

      spot(def, 'exit', 6.0, 21.4, 1.9, '推开雪场大门（回极光穹顶南门）', function () { I.exit(); });
      spot(def, 'gear', -30.6, 4, 3.4, '雪具服务中心 · 租雪具', function () {
        if (G().flag('kd_ski_gear')) { toast('雪具已经租好啦：雪服、雪靴、头盔、雪镜、雪板都在身上～（宠物防寒小衣服 30 元）'); return; }
        G().setFlag('kd_ski_gear', true);
        toast('🎿 租好了雪服、雪靴、头盔、雪镜、雪板和雪圈！');
      });
      spot(def, 'ski', 0, -8.6, 3.0, '观光缆车 → 滑雪速降（80 米落差）', function () {
        if (K.play && K.play.startSki) K.play.startSki();
        else toast('缆车调度中…');
      });
      spot(def, 'cocoa', 30.6, -8, 2.8, '暖房餐厅 · 热可可（15 元）', function () {
        if (!G().spend(15)) { toast('方币不够买热可可了…'); return; }
        G().state.satiety = Math.min(100, (G().state.satiety || 0) + 12);
        toast('☕ 捧着一杯热可可，暖乎乎地看别人滑雪～');
      });
      spot(def, 'snowman', -12, 4.6, 2.4, '跟雪人合影', function () { toast('⛄ 雪人对着你笑：咔擦！'); });
    }
  };

  [defLobby, def2F, def3F, def23F, def23F2, defTop, defAurora].forEach(function (d) { d.spots = []; I.defs.push(d); });
  K.INT_IDS = { lobby: 'kang_lobby', f2: 'kang_2f', f3: 'kang_3f', f23: 'kang_23f', top: 'kang_top', aurora: 'kang_aurora' };
})();