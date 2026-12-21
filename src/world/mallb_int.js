/* mallb_int.js —— R23 方岛中心商场 B 馆可进入室内（mallb_1f）
 * 契约：docs/r23_contract.md。归属 W02 独占文件之一。
 * 两层：1F 潮玩 / 运动 / 咖啡；2F 数码 / 潮牌；中庭 + 扶梯 + 真玻璃门。
 * 本模块只往 XF.world.interiors.list 注册独立 def，几何由本文件自挂到 I.root。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};

  var IW = XF.world.interiors;
  if (!IW) return;

  // ---------- 小工具 ----------
  function std(col, r, m, e) {
    return new THREE.MeshStandardMaterial({ color: col, roughness: r === undefined ? 0.8 : r, metalness: m || 0, emissive: e || 0x000000 });
  }
  function box(g, w, h, d, x, y, z, mat, cast) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = !!cast; m.receiveShadow = true; g.add(m); return m;
  }
  function cyl(g, rt, rb, h, x, y, z, mat, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb === undefined ? rt : rb, h, seg || 12), mat);
    m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m;
  }
  function coll(lx, lz, w, d, y0, y1, tag) {
    if (XF.world.addBox) XF.world.addBox(IW.curOrigin.x + lx, IW.curOrigin.z + lz, w, d, y0, y1, tag || 'mallb');
  }
  function spot(def, id, lx, lz, r, label, action) {
    def.spots.push({ id: id, x: IW.curOrigin.x + lx, z: IW.curOrigin.z + lz, r: r, label: label, action: action, lx: lx, lz: lz });
  }
  function sign(g, text, x, y, z, ry, w, h, bg, fg) {
    var tex = XF.world.mats && XF.world.mats.textTexture ? XF.world.mats.textTexture(text, { w: 512, h: 96, bg: bg || '#1d3346', fg: fg || '#eaf6ff', size: 46 }) : null;
    if (!tex) return;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m); return m;
  }

  var W = 18, D = 16, FH = 4.4, H = FH * 2;

  function build(g, def) {
    var wallM = std(0xe9e2d2, 0.9);
    var floorM = std(0xc6b896, 0.7);
    var ceilM = std(0xf6f2e8, 0.95);
    var slabM = std(0xd8cdb2, 0.75);
    var metalM = std(0x2d373d, 0.5, 0.4);
    var woodM = std(0x8a6a44, 0.6);
    var glassM = new THREE.MeshStandardMaterial({ color: 0xaad6ea, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });

    // 地板 / 天花 / 四面墙
    box(g, W, 0.12, D, 0, -0.06, 0, floorM, false);
    box(g, W, 0.16, D, 0, H + 0.08, 0, ceilM, false);
    box(g, W + 0.6, H, 0.3, 0, H / 2, -D / 2 - 0.15, wallM, false);
    box(g, W + 0.6, H, 0.3, 0, H / 2, D / 2 + 0.15, wallM, false);
    box(g, 0.3, H, D, -W / 2 - 0.15, H / 2, 0, wallM, false);
    box(g, 0.3, H, D, W / 2 + 0.15, H / 2, 0, wallM, false);
    // 踢脚线
    var skirtM = std(0xe4ded2, 0.7);
    box(g, W, 0.14, 0.06, 0, 0.07, -D / 2 + 0.03, skirtM); box(g, W, 0.14, 0.06, 0, 0.07, D / 2 - 0.03, skirtM);
    box(g, 0.06, 0.14, D, -W / 2 + 0.03, 0.07, 0, skirtM); box(g, 0.06, 0.14, D, W / 2 - 0.03, 0.07, 0, skirtM);
    // 碰撞：地板 + 四面墙
    coll(0, 0, W + 2, D + 2, -1.0, 0.02, 'mb_floor');
    coll(0, -D / 2 - 0.3, W + 1, 0.6, 0, H + 1, 'mb_wall');
    coll(0, D / 2 + 0.3, W + 1, 0.6, 0, H + 1, 'mb_wall');
    coll(-W / 2 - 0.3, 0, 0.6, D + 1, 0, H + 1, 'mb_wall');
    coll(W / 2 + 0.3, 0, 0.6, D + 1, 0, H + 1, 'mb_wall');

    // ---------- 二层楼板（两侧留中庭洞口） ----------
    var slabY = FH;
    // 西半 / 东半 / 南侧条带，中间 x∈[-4.5,4.5]、z∈[-5,5] 为中庭
    box(g, W / 2 - 0.2, 0.18, D, -W / 4 - 0.1, slabY, 0, slabM, false);
    box(g, W / 2 - 0.2, 0.18, D, W / 4 + 0.1, slabY, 0, slabM, false);
    box(g, 9.0, 0.18, D / 2 - 0.6, 0, slabY, D / 4 + 0.3, slabM, false);
    // 二层楼板下沿灯带
    var lampM = new THREE.MeshBasicMaterial({ color: 0xfff3d8 });
    for (var l = 0; l < 3; l++) {
      box(g, Math.min(3.0, W / 3 - 0.4), 0.05, 0.5, -W / 3 + l * W / 3, slabY - 0.08, 0, lampM, false);
    }

    // ---------- 中庭四周二层护栏 ----------
    var railH = 1.05;
    function rail(x, z, w, d, ry) {
      var r = box(g, w, railH, d, x, slabY + railH / 2, z, metalM, false);
      if (ry) r.rotation.y = ry;
    }
    rail(0, -5.0, 9.0, 0.12, 0);            // 北沿
    rail(-4.5, 0, 0.12, 10.0, 0);           // 西沿
    rail(4.5, 0, 0.12, 10.0, 0);            // 东沿
    // 护栏玻璃
    box(g, 8.8, 0.9, 0.06, 0, slabY + 0.55, -5.02, glassM, false);
    box(g, 0.06, 0.9, 9.8, -4.52, slabY + 0.55, 0, glassM, false);
    box(g, 0.06, 0.9, 9.8, 4.52, slabY + 0.55, 0, glassM, false);

    // ---------- 扶梯（1F → 2F，沿中庭西侧） ----------
    var ex = -3.2, ez0 = -4.2, ez1 = 3.6;
    var stepM = std(0x5a6a72, 0.6);
    var nSt = 10, run = ez1 - ez0, rise = FH;
    for (var s = 0; s < nSt; s++) {
      var t = (s + 0.5) / nSt;
      box(g, 1.4, 0.16, run / nSt + 0.05, ex, t * rise + 0.08, ez0 + t * run, stepM, false);
    }
    // 扶梯两侧斜梁
    var sideM = std(0x3a444c, 0.5, 0.3);
    var railL = box(g, 0.08, 0.9, Math.sqrt(run * run + rise * rise), ex - 0.72, rise / 2, (ez0 + ez1) / 2, sideM, false);
    railL.rotation.x = Math.atan2(rise, run);
    var railR = box(g, 0.08, 0.9, Math.sqrt(run * run + rise * rise), ex + 0.72, rise / 2, (ez0 + ez1) / 2, sideM, false);
    railR.rotation.x = Math.atan2(rise, run);
    coll(ex, (ez0 + ez1) / 2, 1.6, run + 0.6, 0, 0.02, 'mb_esc');

    // ---------- 1F 业态：潮玩 / 运动 / 咖啡 ----------
    // 潮玩货架（西北）
    function shelf(x, z, w, d, col) {
      box(g, w, 1.9, 0.5, x, 0.95, z, woodM, false);
      for (var lv = 0; lv < 3; lv++) box(g, w - 0.1, 0.06, 0.46, x, 0.4 + lv * 0.6, z, std(col, 0.6));
      // 摆件剪影
      for (var k = 0; k < 5; k++) {
        cyl(g, 0.12, 0.13, 0.3, x - w / 2 + 0.5 + k * (w - 1) / 4, 0.55 + 0.6, z, std([0xd05a7a, 0x4f7aa8, 0x6f8f6a, 0xb08a5a, 0x8a6ab0][k], 0.5), 10);
      }
      coll(x, z, w, d, 0, 2.0, 'mb_shelf');
    }
    shelf(-6.4, -3.6, 3.4, 1.4, 0x8a6a44);
    // 运动货架（西南）
    shelf(-6.4, 2.6, 3.4, 1.4, 0x6a7a5a);

    // 考据：小方趣生活2 第96章 玩具益智店盲盒/魔方陈列；小方趣生活1 第25章 商场中庭扶梯与店铺陈设
    // 盲盒墙（北墙 3×2 小方盒矩阵 + 彩色顶标）
    var bbCols = [0xd05a7a, 0x4f7aa8, 0x6f8f6a, 0xb08a5a, 0x8a6ab0, 0xe0a84a];
    for (var bb = 0; bb < 6; bb++) {
      var bbx = -7.4 + (bb % 3) * 1.0;
      var bby = 0.95 + Math.floor(bb / 3) * 0.6;
      box(g, 0.26, 0.26, 0.18, bbx, bby, -7.7, std(bbCols[bb], 0.5), false);
      box(g, 0.26, 0.05, 0.19, bbx, bby + 0.16, -7.7, std(bbCols[(bb + 3) % 6], 0.4), false);
    }
    // 手办开放展柜（潮玩架东侧，不新增玻璃）
    box(g, 1.6, 0.06, 0.5, -4.3, 0.5, -3.6, woodM, false);
    box(g, 1.6, 0.06, 0.5, -4.3, 1.15, -3.6, woodM, false);
    for (var fig = 0; fig < 3; fig++) {
      cyl(g, 0.11, 0.12, 0.28, -4.8 + fig * 0.5, 0.68, -3.6, std([0xd05a7a, 0x4f7aa8, 0x6f8f6a][fig], 0.5), 10);
      cyl(g, 0.11, 0.12, 0.28, -4.8 + fig * 0.5, 1.33, -3.6, std([0xb08a5a, 0x8a6ab0, 0xe0a84a][fig], 0.5), 10);
    }
    // 运动区：鞋墙（既有货架层板补缺）
    for (var sh = 0; sh < 5; sh++) {
      box(g, 0.22, 0.12, 0.3, -7.7 + sh * 0.65, 0.55, 2.6, std([0x3a3f45, 0xd8d2c2, 0x5a7a9a, 0x7a4a3a, 0x4a4a4a][sh], 0.5), false);
    }
    // 球类架（西墙）
    box(g, 0.1, 1.6, 1.2, -8.4, 0.8, 2.6, metalM, false);
    cyl(g, 0.22, 0.22, 0.22, -8.15, 0.5, 2.3, std(0xd8d2c2, 0.6), 12);
    cyl(g, 0.22, 0.22, 0.22, -8.15, 1.0, 2.6, std(0x4f7aa8, 0.6), 12);
    cyl(g, 0.22, 0.22, 0.22, -8.15, 1.5, 2.9, std(0x6f8f6a, 0.6), 12);
    // 运动服挂杆
    box(g, 2.6, 0.06, 0.06, -6.4, 1.75, 2.2, metalM, false);
    for (var cl = 0; cl < 4; cl++) {
      box(g, 0.36, 0.66, 0.1, -7.3 + cl * 0.6, 1.35, 2.2, std([0x3a5a7a, 0x4a7a4a, 0x7a3a3a, 0x5a5a6a][cl], 0.6), false);
    }
    // 咖啡吧台（东南）
    var bx = 5.4, bz = 3.4;
    box(g, 3.6, 1.0, 1.2, bx, 0.5, bz, woodM, false);
    box(g, 3.7, 0.08, 1.3, bx, 1.04, bz, std(0xe8ddc2, 0.5));
    coll(bx, bz, 3.8, 1.4, 0, 1.1, 'mb_bar');
    // 考据：小方趣生活3 第127章 咖啡吧台/菜单灯箱；小方趣生活2 第96章 商场店铺陈设
    // 咖啡机 + 菜单灯箱 + 高脚凳
    box(g, 0.7, 0.5, 0.5, bx - 1.1, 1.3, bz + 0.2, metalM, false);
    box(g, 0.3, 0.18, 0.3, bx - 1.1, 1.62, bz + 0.2, std(0x2a3036, 0.4), false);
    sign(g, '咖啡 · 轻食 · 甜点', bx, 2.4, D / 2 - 0.08, Math.PI, 3.4, 0.55, '#3a2a1d', '#ffe9b8');
    for (var st2 = 0; st2 < 3; st2++) {
      var sx2 = bx - 1.1 + st2 * 1.1;
      cyl(g, 0.24, 0.24, 0.06, sx2, 0.62, bz - 0.95, stepM, 12);
      cyl(g, 0.05, 0.07, 0.55, sx2, 0.3, bz - 0.95, metalM, 8);
    }
    // 咖啡座（中南）
    var tx = 1.6, tz = 3.2;
    cyl(g, 0.55, 0.55, 0.07, tx, 0.74, tz, woodM, 16);
    cyl(g, 0.08, 0.1, 0.72, tx, 0.36, tz, sideM, 10);
    for (var c = 0; c < 3; c++) {
      var ang = c / 3 * Math.PI * 2;
      cyl(g, 0.26, 0.26, 0.06, tx + Math.cos(ang) * 0.95, 0.45, tz + Math.sin(ang) * 0.95, stepM, 12);
    }
    coll(tx, tz, 2.4, 2.0, 0, 0.9, 'mb_table');

    // ---------- 2F 业态：数码 / 潮牌 ----------
    // 数码展台（西北二层）
    var dx = -6.2, dz = -3.2;
    box(g, 3.2, 0.9, 1.3, dx, slabY + 0.45, dz, woodM, false);
    for (var dp = 0; dp < 4; dp++) {
      box(g, 0.5, 0.36, 0.05, dx - 1.1 + dp * 0.72, slabY + 1.15, dz - 0.5, std(0x2a3036, 0.4));
      box(g, 0.44, 0.28, 0.02, dx - 1.1 + dp * 0.72, slabY + 1.15, dz - 0.47, std(0x6fc09a, 0.4));
    }
    coll(dx, dz, 3.4, 1.5, slabY, slabY + 0.95, 'mb_disp');
    // 潮牌挂架（东北二层）
    var fx = 6.2, fz = -3.0;
    box(g, 3.4, 0.08, 0.5, fx, slabY + 1.7, fz, sideM, false);
    for (var hg = 0; hg < 6; hg++) {
      box(g, 0.34, 0.7, 0.1, fx - 1.4 + hg * 0.56, slabY + 1.25, fz, std([0x7a3a3a, 0x3a5a7a, 0x4a7a4a, 0x8a7a3a, 0x5a4a6a, 0x6a6a6a][hg], 0.6));
    }
    coll(fx, fz, 3.6, 0.9, slabY, slabY + 1.8, 'mb_rack');
    // 考据：小方趣生活1 第25章 1F 数码区手机/耳机；试衣镜前排队（2F 潮牌）
    // 数码配件：耳机 / 手表（既有展台补缺）
    for (var hd = 0; hd < 2; hd++) {
      box(g, 0.3, 0.12, 0.22, dx - 0.6 + hd * 1.2, slabY + 1.05, dz + 0.3, std(0x2a3036, 0.4), false);
      cyl(g, 0.07, 0.07, 0.05, dx - 0.6 + hd * 1.2 - 0.12, slabY + 1.12, dz + 0.3, std(0x3a444c, 0.4), 8);
      cyl(g, 0.07, 0.07, 0.05, dx - 0.6 + hd * 1.2 + 0.12, slabY + 1.12, dz + 0.3, std(0x3a444c, 0.4), 8);
    }
    for (var wt = 0; wt < 2; wt++) {
      box(g, 0.3, 0.1, 0.3, dx + 0.6 - wt * 1.2, slabY + 1.05, dz + 0.3, std(0xe8ddc2, 0.5), false);
      cyl(g, 0.09, 0.09, 0.04, dx + 0.6 - wt * 1.2, slabY + 1.12, dz + 0.3, std(0x2a3036, 0.4), 10);
    }
    // 试衣镜框（北墙，潮牌架旁）
    box(g, 1.1, 1.9, 0.08, fx, slabY + 0.95, -D / 2 + 0.12, metalM, false);
    var mirrorM = new THREE.MeshBasicMaterial({ color: 0xbcd6e0, toneMapped: false });
    box(g, 0.92, 1.72, 0.03, fx, slabY + 0.95, -D / 2 + 0.17, mirrorM, false);

    // ---------- 招牌 / 灯光 ----------
    sign(g, '潮 玩 铺', -6.4, 2.7, -D / 2 + 0.08, 0, 3.2, 0.5, '#7a3a5a');
    sign(g, '运 动 户 外', -6.4, 2.7, D / 2 - 0.08, Math.PI, 3.6, 0.5, '#3a6a4a');
    sign(g, '数 码 体 验', 6.2, 2.7, -D / 2 + 0.08, 0, 3.4, 0.5, '#2f5a6a');
    sign(g, 'B 馆 · 方岛中心商场', 0, H - 0.7, D / 2 - 0.1, Math.PI, 6.5, 0.6, '#1d3346', '#eaf6ff');

    // 考据：小方趣生活1 第25章 中庭垂吊绿植与扶梯口导视；小方趣生活3 第127章 商场吊灯串/导视立牌
    // 扶梯口指示牌（不挡扶梯踏步与出口）
    sign(g, '↑ 2F 数码 · 潮牌', -1.6, 1.8, -3.8, Math.PI, 2.6, 0.6, '#1d3346', '#eaf6ff');
    // 垂吊绿植（中庭上空，吊杆 + 绿植球）
    var plantM = std(0x4f8c46, 0.8);
    [[0, -2.5], [3.2, 1.5]].forEach(function (hp) {
      box(g, 0.04, 0.8, 0.04, hp[0], slabY - 0.4, hp[1], metalM, false);
      cyl(g, 0.26, 0.3, 0.34, hp[0], slabY - 0.95, hp[1], plantM, 12);
    });
    // 中庭串灯小球
    var atriumLamp = new THREE.MeshBasicMaterial({ color: 0xfff3d8, toneMapped: false });
    [[-1.5, 0.5], [1.5, -1.5], [0, 2.5]].forEach(function (lp) {
      cyl(g, 0.08, 0.08, 0.08, lp[0], slabY - 0.6, lp[1], atriumLamp, 8);
    });
    // 导视立牌（东侧留白，不堵门/扶梯口）
    box(g, 0.26, 1.9, 0.26, 7.6, 0.95, 1.0, metalM, false);
    sign(g, '导览 →', 7.6, 1.6, 0.82, Math.PI, 1.4, 0.7, '#1d3346', '#eaf6ff');

    // 点光源
    function light(x, y, z, col, i, dist) {
      var l = new THREE.PointLight(col || 0xfff0d8, i || 0.8, dist || 16, 1.6);
      l.position.set(x, y, z); g.add(l);
    }
    light(0, H - 0.6, 0, 0xfff4e0, 0.9, 18);
    light(-6.4, 3.4, 0, 0xffecc8, 0.6, 12);
    light(6.4, 3.4, 0, 0xd8ecff, 0.6, 12);

    // ---------- 入口真玻璃门（南墙中） ----------
    var doorW = 3.0, doorH = 2.6, dy = 0.02;
    // 门套
    box(g, 0.18, doorH + 0.2, 0.3, -doorW / 2 - 0.06, dy + (doorH + 0.2) / 2, D / 2 - 0.02, metalM, false);
    box(g, 0.18, doorH + 0.2, 0.3, doorW / 2 + 0.06, dy + (doorH + 0.2) / 2, D / 2 - 0.02, metalM, false);
    box(g, doorW + 0.4, 0.18, 0.3, 0, dy + doorH + 0.06, D / 2 - 0.02, metalM, false);
    // 双扇玻璃门
    var leafW = doorW / 2 - 0.06;
    box(g, leafW, doorH - 0.12, 0.06, -leafW / 2 - 0.03, dy + doorH / 2, D / 2 - 0.05, glassM, false);
    box(g, leafW, doorH - 0.12, 0.06, leafW / 2 + 0.03, dy + doorH / 2, D / 2 - 0.05, glassM, false);
    // 拉手
    box(g, 0.05, 0.5, 0.08, -0.16, 1.2, D / 2 - 0.1, std(0xc9a54a, 0.4, 0.5));
    box(g, 0.05, 0.5, 0.08, 0.16, 1.2, D / 2 - 0.1, std(0xc9a54a, 0.4, 0.5));

    // 出口交互点（玻璃门内侧）
    spot(def, 'mb_exit', 0, D / 2 - 1.2, 2.0, '推门出去 · 回 B 馆门口', function () { IW.exit(); });
  }

  // ---------- 注册 def 到 interiors.list ----------
  var def = {
    id: 'mallb_1f', name: '方岛中心商场 · B馆', isMall: true,
    w: W, d: D, h: H,
    entry: { x: 0, z: D / 2 - 1.6, y: 0.1, ry: Math.PI },
    exitPos: { x: -131.5, z: 226.5, y: 0.2, ry: Math.PI },
    spots: [],
    build: function (g, d) { build(g, d); }
  };

  // 独立原点（远离既有 6000 区），避免与其它室内重叠
  def.origin = { x: 6600, z: 6600 };

  // 由本模块自挂场景（buildAll 已在加载期跑完，不会再遍历本 def）
  IW.list = IW.list || {};
  IW.list[def.id] = def;
  function mount() {
    if (IW._mallbMounted) return;
    if (!IW.root) return;
    var g = new THREE.Group(); g.name = 'interior_mallb_1f';
    g.position.set(def.origin.x, 0, def.origin.z);
    IW.curOrigin = def.origin;
    def.build(g, def);
    def.group = g;
    IW.root.add(g);
    g.visible = false;
    // 交互点挂全局
    if (XF.game && XF.game.registerInteractable) {
      def.spots.forEach(function (s) { XF.game.registerInteractable(Object.assign({ interior: def.id }, s)); });
    }
    if (XF.player && XF.player.rebuildGrid) XF.player.rebuildGrid();
    IW._mallbMounted = true;
  }
  IW.mountMallB = mount;

  // 首帧挂号（满足 play / 城市就绪条件后只挂一次）
  XF.engine = XF.engine || {};
  if (XF.engine.register) {
    XF.engine.register(function () {
      var ready = XF.world && XF.world.city && XF.world.city.ready;
      if (!ready) return;
      if (XF.game && XF.game.mode && XF.game.mode !== 'play' && XF.game.mode !== 'explore') return;
      if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return;
      if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return;
      mount();
    });
  } else {
    mount();
  }
})();
