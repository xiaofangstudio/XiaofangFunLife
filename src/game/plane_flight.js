// R107：方岛 ⇄ 天空王国 真实航班——买票/值机/安检后从登机口真正走进客舱（可走动/落座），
// 飞机沿真实航线滑行→起飞→爬升→巡航→下降→靠桥，而不是瞬移。
(function () {
  var XF = window.XF = window.XF || {};
  XF.world = XF.world || {};
  var F = { plane: null, route: null, built: false, curve: null };
  XF.world.flight = F;

  function toast(s, d) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(s, d || 2600); }

  // ---- 顶点着色小盒子（与 transit/city 的 colorBox 同构） ----
  function cb(w, h, d, x, y, z, col) {
    var g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { arr[i * 3] = col[0]; arr[i * 3 + 1] = col[1]; arr[i * 3 + 2] = col[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  function textTex(text, w, h, bg, fg, size) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = fg; x.font = 'bold ' + size + 'px "Microsoft YaHei",sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2 + 2);
    var t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    return t;
  }

  // ---- 飞机建模（机头朝 +z，原点 = 客舱地板中心；外机身 FrontSide 以便舱内看不见外壳） ----
  function buildPlane() {
    var grp = new THREE.Group(); grp.name = 'sk101_plane';
    function std(c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.5 : r, metalness: m || 0.1 }); }
    var whiteM = std(0xf2f5f8, 0.42, 0.15), tealM = std(0x18a9c9, 0.36, 0.25), greyM = std(0x9aa7b3, 0.38, 0.55);
    var darkM = std(0x27323c, 0.5, 0.3), wingM = std(0xdfe5ea, 0.46, 0.22), chromeM = std(0xc8d2da, 0.18, 0.85);
    var glassM = new THREE.MeshStandardMaterial({ color: 0x16283a, roughness: 0.12, metalness: 0.7 });
    // R110：真透明玻璃（舷窗/舱门玻璃），里外都能看穿
    var clearGlassM = new THREE.MeshStandardMaterial({ color: 0xbfe2f5, transparent: true, opacity: 0.15, roughness: 0.05, metalness: 0.15, depthWrite: false, side: THREE.DoubleSide });
    function mesh(geo, mat, x, y, z, rx, ry, rz, cast) {
      var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
      if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz;
      if (cast) m.castShadow = true; grp.add(m); return m;
    }
    // 机身（开口圆柱，内壁被背面剔除 → 舱内不挡视线）
    var fus = new THREE.CylinderGeometry(1.72, 1.72, 26, 18, 1, true); fus.rotateX(Math.PI / 2);
    mesh(fus, whiteM, 0, 1.75, -0.5, 0, 0, 0, true);
    // 机头
    var nose = new THREE.SphereGeometry(1.72, 18, 12); nose.scale(1, 0.96, 1.95);
    mesh(nose, whiteM, 0, 1.75, 12.5, 0, 0, 0, true);
    // 尾锥（向 -z 收细）
    var tailC = new THREE.CylinderGeometry(0.42, 1.72, 5.6, 16, 1, true); tailC.rotateX(-Math.PI / 2);
    mesh(tailC, whiteM, 0, 1.78, -16.2, 0, 0, 0, true);
    mesh(new THREE.SphereGeometry(0.42, 10, 8), whiteM, 0, 1.78, -19.0);
    // 蓝色腰线（两侧）
    [-1, 1].forEach(function (sx) { mesh(new THREE.BoxGeometry(0.05, 0.42, 25.6), tealM, sx * 1.735, 1.98, -0.5); });
    // 驾驶舱风挡（带白色窗框）
    mesh(new THREE.BoxGeometry(1.94, 0.58, 0.36), whiteM, 0, 2.38, 12.08, -0.35);
    mesh(new THREE.BoxGeometry(1.86, 0.5, 0.34), glassM, 0, 2.38, 12.12, -0.35);
    [-1, 1].forEach(function (sx) {
      mesh(new THREE.BoxGeometry(0.78, 0.52, 0.32), whiteM, sx * 1.04, 2.34, 11.46, -0.3, sx * 0.5);
      mesh(new THREE.BoxGeometry(0.7, 0.44, 0.3), glassM, sx * 1.05, 2.34, 11.5, -0.3, sx * 0.5);
      // 前登机门（方岛/云上两侧）+ 后服务门：门框线 + 小舷窗
      [9.7, -10.5].forEach(function (dz2) {
        mesh(new THREE.BoxGeometry(0.03, 1.72, 0.86), std(0xe6ebef, 0.45, 0.2), sx * 1.70, 1.62, dz2);
        mesh(new THREE.BoxGeometry(0.035, 0.44, 0.30), clearGlassM, sx * 1.72, 1.86, dz2);
        mesh(new THREE.BoxGeometry(0.04, 0.05, 0.14), chromeM, sx * 1.73, 1.55, dz2 + sx * 0.22);
      });
      // 机腹货舱门
      mesh(new THREE.BoxGeometry(0.03, 0.78, 1.5), std(0xd8dfe4, 0.5, 0.2), sx * 1.64, 0.62, 7.4);
    });
    // 机翼（左右分开，贴在机身下侧，不再横穿客舱）+ 翼梢小翼 + 襟翼整流罩 + 副翼缝
    [-1, 1].forEach(function (sx) {
      mesh(new THREE.BoxGeometry(13.6, 0.26, 4.4), wingM, sx * 8.5, 0.72, 0.6, 0, 0, sx * 0.045, true); // 带一点上反角
      mesh(new THREE.BoxGeometry(1.2, 0.42, 3.4), wingM, sx * 2.15, 0.63, 0.5, 0, 0, 0, true);          // 翼根整流包（机身外）
      mesh(new THREE.BoxGeometry(0.2, 1.7, 1.7), tealM, sx * 15.02, 1.42, 0.1);
      mesh(new THREE.BoxGeometry(0.14, 0.5, 1.1), whiteM, sx * 15.05, 2.25, 0.0);
      // 襟翼滑轨整流罩（机翼后缘下三个）
      [4.6, 8.4, 12.0].forEach(function (fx) {
        var fair = new THREE.CylinderGeometry(0.16, 0.12, 1.7, 8); fair.rotateX(Math.PI / 2); fair.scale(1, 1.3, 1);
        mesh(fair, whiteM, sx * fx, 0.86, 2.4);
      });
      // 副翼/襟翼缝线
      mesh(new THREE.BoxGeometry(12.5, 0.03, 0.06), darkM, sx * 8.4, 0.86, 2.79);
      mesh(new THREE.BoxGeometry(5.6, 0.04, 0.07), darkM, sx * 10.6, 0.955, 2.30);
      // 发动机短舱 + 进气道蓝圈 + 风扇叶 + 尾喷口 + 吊挂
      var nac = new THREE.CylinderGeometry(0.8, 0.8, 3.5, 18); nac.rotateX(Math.PI / 2);
      mesh(nac, greyM, sx * 5.4, 0.72, 1.5, 0, 0, 0, true);
      var lip = new THREE.CylinderGeometry(0.84, 0.72, 0.55, 18); lip.rotateX(Math.PI / 2);
      mesh(lip, tealM, sx * 5.4, 0.72, 3.45);
      var fan = new THREE.CylinderGeometry(0.68, 0.68, 0.05, 16); fan.rotateX(Math.PI / 2);
      mesh(fan, glassM, sx * 5.4, 0.72, 3.66);
      for (var fb = 0; fb < 6; fb++) {
        var blade = new THREE.BoxGeometry(0.5, 0.06, 0.02); blade.rotateZ(fb * Math.PI / 3);
        mesh(blade, chromeM, sx * 5.4, 0.72, 3.70);
      }
      var spin = new THREE.ConeGeometry(0.12, 0.32, 10); spin.rotateX(Math.PI / 2);
      mesh(spin, chromeM, sx * 5.4, 0.72, 3.88);
      var noz = new THREE.CylinderGeometry(0.62, 0.74, 0.9, 16); noz.rotateX(Math.PI / 2);
      mesh(noz, darkM, sx * 5.4, 0.72, -0.6, 0, 0, 0, true);
      mesh(new THREE.BoxGeometry(0.32, 0.8, 1.9), wingM, sx * 5.4, 1.12, 1.5);
      // 主起落架舱门
      mesh(new THREE.BoxGeometry(0.04, 0.55, 1.5), whiteM, sx * 1.62, 0.86, -0.4);
    });
    // 垂尾 + 平尾 + 方向舵缝 + 尾翼航空字
    mesh(new THREE.BoxGeometry(0.28, 4.6, 2.8), whiteM, 0, 4.4, -15.6, 0, 0, 0, true);
    mesh(new THREE.BoxGeometry(0.32, 0.9, 2.5), tealM, 0, 5.7, -15.9);
    mesh(new THREE.BoxGeometry(0.3, 1.2, 0.08), darkM, 0, 4.2, -14.18);
    mesh(new THREE.BoxGeometry(11, 0.22, 2.1), wingM, 0, 2.35, -16.4);
    [-1, 1].forEach(function (sx) { mesh(new THREE.BoxGeometry(4.6, 0.04, 0.06), darkM, sx * 4.8, 2.47, -17.42); });
    // 机背天线 + 空速管
    mesh(new THREE.BoxGeometry(0.05, 0.42, 0.22), whiteM, 0, 3.55, 3.6);
    mesh(new THREE.BoxGeometry(0.05, 0.34, 0.18), whiteM, 0, 3.52, -4.2);
    [-1, 1].forEach(function (sx) { mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6).rotateX(Math.PI / 2), chromeM, sx * 0.55, 2.6, 13.4); });
    // 起落架（轮底 local y=-1.55）+ 支柱 + 舱门线
    [-1, 1].forEach(function (sx) {
      var w = new THREE.CylinderGeometry(0.17, 0.17, 0.16, 12); w.rotateZ(Math.PI / 2);
      mesh(w, darkM, sx * 2.3, -1.38, -0.4);
      mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), darkM, sx * 2.3, -0.95, -0.4);
      mesh(new THREE.BoxGeometry(0.08, 0.1, 0.5), chromeM, sx * 2.3, -1.15, -0.4);
    });
    var nw = new THREE.CylinderGeometry(0.15, 0.15, 0.14, 12); nw.rotateZ(Math.PI / 2);
    mesh(nw, darkM, 0, -1.4, 10.6);
    mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), darkM, 0, -1.02, 10.6);
    mesh(new THREE.BoxGeometry(0.03, 0.03, 0.34), chromeM, 0, -1.28, 10.9);
    // 机身侧字
    var tx1 = textTex('方岛航空 · SK101 云上快线', 1024, 128, 'rgba(0,0,0,0)', '#12809c', 56);
    [1, -1].forEach(function (sg) {
      var p = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 0.92), new THREE.MeshBasicMaterial({ map: tx1, transparent: true, toneMapped: false }));
      p.position.set(sg * 1.745, 2.62, 2.2); p.rotation.y = sg * Math.PI / 2; grp.add(p);
    });
    // 垂尾航徽字
    var txT = textTex('FANGDAO', 512, 96, 'rgba(0,0,0,0)', '#18a9c9', 56);
    [1, -1].forEach(function (sg) {
      var p = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.36), new THREE.MeshBasicMaterial({ map: txT, transparent: true, toneMapped: false }));
      p.position.set(sg * 0.16, 5.0, -15.5); p.rotation.y = sg > 0 ? Math.PI / 2 : -Math.PI / 2; grp.add(p);
    });

    // ===== 客舱（可走动，R110 精细化：真玻璃舷窗 + 小桌板 + 椅背袋 + 行李架舱门 + 窗帘）=====
    var ig = [], winG = [], glassG = [], seats = [];
    var wallC = [0.93, 0.95, 0.97], dado = [0.56, 0.63, 0.74], floorC = [0.18, 0.21, 0.28], aisleC = [0.13, 0.26, 0.44];
    var seatC = [0.13, 0.29, 0.55], seatHi = [0.22, 0.43, 0.72], binC = [0.90, 0.92, 0.95];
    var frameC = [0.84, 0.88, 0.92], shadeC = [0.86, 0.82, 0.72], trayC = [0.88, 0.84, 0.74], pocketC = [0.34, 0.42, 0.52];
    var CL = 23.2, CZ = 0.2;   // 客舱 z -11.4 .. 11.8
    var ROW_Z = [], WIN_Y = 1.49, WIN_W = 0.58, WIN_H = 0.38;
    for (var rr0 = 0; rr0 < 14; rr0++) ROW_Z.push(-9.3 + rr0 * 1.32);
    ig.push(cb(3.24, 0.08, CL, 0, -0.04, CZ, floorC));
    ig.push(cb(0.94, 0.016, CL - 1.2, 0, 0.008, CZ, aisleC));          // 过道蓝地毯
    [-0.30, 0.30].forEach(function (ax) { ig.push(cb(0.025, 0.014, CL - 1.4, ax, 0.012, CZ, [0.72, 0.58, 0.30])); });
    for (var dzD = -10.2; dzD <= 10.8; dzD += 0.9) ig.push(cb(0.035, 0.014, 0.32, 0, 0.013, dzD, [0.78, 0.84, 0.9]));
    [-1, 1].forEach(function (sx) {
      // 侧壁：窗下整板 + 窗上整板 + 窗间立板（挖出 14 个真窗洞）
      ig.push(cb(0.12, WIN_Y - WIN_H / 2, CL, sx * 1.64, (WIN_Y - WIN_H / 2) / 2, CZ, wallC));
      ig.push(cb(0.12, 2.60 - (WIN_Y + WIN_H / 2), CL, sx * 1.64, (WIN_Y + WIN_H / 2 + 2.60) / 2, CZ, wallC));
      ig.push(cb(0.07, 0.52, CL, sx * 1.585, 0.28, CZ, dado));         // 下墙裙
      ig.push(cb(0.03, 0.06, CL, sx * 1.575, 0.54, CZ, [0.16, 0.45, 0.60])); // 青蓝腰线
      var cuts = [-11.4];
      ROW_Z.forEach(function (rz) { cuts.push(rz - WIN_W / 2, rz + WIN_W / 2); });
      cuts.push(11.8);
      for (var ci = 0; ci < cuts.length; ci += 2) {
        var za = cuts[ci], zb = cuts[ci + 1], zlen = zb - za;
        if (zlen > 0.05) ig.push(cb(0.12, WIN_H, zlen, sx * 1.64, WIN_Y, (za + zb) / 2, wallC));
      }
      // 每个舷窗：窗框四边 + 遮光板（部分拉下）+ 拉手 + 真透明玻璃（舱内外两片）
      ROW_Z.forEach(function (rz, ri) {
        var fx = sx * 1.60, top = WIN_Y + WIN_H / 2, bot = WIN_Y - WIN_H / 2;
        ig.push(cb(0.16, 0.055, WIN_W + 0.14, fx, top + 0.028, rz, frameC));
        ig.push(cb(0.16, 0.055, WIN_W + 0.14, fx, bot - 0.028, rz, frameC));
        ig.push(cb(0.16, WIN_H + 0.11, 0.06, fx, WIN_Y, rz - WIN_W / 2 - 0.03, frameC));
        ig.push(cb(0.16, WIN_H + 0.11, 0.06, fx, WIN_Y, rz + WIN_W / 2 + 0.03, frameC));
        var shH = (ri % 5 === 1) ? 0.24 : (ri % 3 === 0 ? 0.13 : 0.08);
        ig.push(cb(0.025, shH, WIN_W, sx * 1.555, top - shH / 2, rz, shadeC));
        ig.push(cb(0.03, 0.035, 0.10, sx * 1.545, top - shH - 0.02, rz, [0.55, 0.58, 0.62]));
        glassG.push(cb(0.018, WIN_H, WIN_W, sx * 1.665, WIN_Y, rz, [1, 1, 1]));
        glassG.push(cb(0.018, WIN_H + 0.02, WIN_W + 0.02, sx * 1.702, WIN_Y, rz, [1, 1, 1]));
      });
      // 行李架：深色箱体 + 每排独立舱门 + 把手 + 下方 PSU 面板（阅读灯/出风口）
      ig.push(cb(0.66, 0.38, CL - 1.3, sx * 1.28, 2.09, CZ, [0.55, 0.60, 0.68]));
      ROW_Z.forEach(function (rz) {
        ig.push(cb(0.64, 0.34, 1.22, sx * 1.24, 2.10, rz, binC));
        ig.push(cb(0.03, 0.035, 0.18, sx * 0.925, 1.965, rz, [0.78, 0.82, 0.86]));
        ig.push(cb(0.035, 0.075, 0.66, sx * 1.06, 1.885, rz, [0.82, 0.86, 0.90]));
        winG.push(cb(0.02, 0.022, 0.07, sx * 1.035, 1.888, rz + 0.20, [1, 0.95, 0.80]));
        ig.push(cb(0.025, 0.03, 0.10, sx * 1.035, 1.888, rz - 0.18, [0.30, 0.34, 0.40]));
      });
      ig.push(cb(0.72, 0.10, CL - 0.8, sx * 1.38, 2.245, CZ, [0.88, 0.91, 0.94])); // 侧壁-顶棚过渡弧板
    });
    ig.push(cb(3.24, 0.10, CL, 0, 2.40, CZ, wallC));                  // 顶棚
    ig.push(cb(0.56, 0.03, CL - 1.6, 0, 2.34, CZ, [0.86, 0.89, 0.92])); // 中央顶板
    // 前后隔板 + 门帘 + 出口指示灯
    [[11.75, 1], [-11.35, -1]].forEach(function (b) {
      var bz = b[0], f = b[1];
      [-1, 1].forEach(function (sx) { ig.push(cb(1.16, 2.36, 0.12, sx * 1.04, 1.18, bz, wallC)); });
      ig.push(cb(0.96, 0.42, 0.12, 0, 2.15, bz, wallC));
      ig.push(cb(0.92, 1.94, 0.05, 0, 0.97, bz + f * 0.05, f > 0 ? [0.30, 0.36, 0.46] : [0.22, 0.26, 0.34]));
      // 收在两侧的青蓝门帘（竖向褶皱）+ 帘杆
      [-1, 1].forEach(function (sx) {
        for (var ci2 = 0; ci2 < 3; ci2++) ig.push(cb(0.10, 1.90, 0.05, sx * (0.42 + ci2 * 0.09), 0.98, bz - f * 0.10, ci2 % 2 ? [0.12, 0.52, 0.66] : [0.16, 0.60, 0.74]));
        ig.push(cb(0.34, 0.05, 0.08, sx * 0.52, 1.98, bz - f * 0.10, [0.75, 0.78, 0.82]));
      });
      winG.push(cb(0.44, 0.11, 0.03, 0, 2.22, bz - f * 0.07, [0.18, 0.95, 0.45]));
      ig.push(cb(0.52, 0.15, 0.05, 0, 2.22, bz - f * 0.045, [0.25, 0.30, 0.36]));
    });
    // 座椅 2+2 × 14 排（全朝机头 +z）：座盆/坐垫/靠背壳/头枕/扶手杯托/小桌板/椅背袋/救生衣
    ROW_Z.forEach(function (rz) {
      [-1.34, -0.86, 0.86, 1.34].forEach(function (sx) {
        ig.push(cb(0.36, 0.26, 0.36, sx, 0.17, rz, [0.16, 0.18, 0.24]));                // 座盆底架
        ig.push(cb(0.46, 0.12, 0.46, sx, 0.42, rz, seatC));                            // 坐垫
        ig.push(cb(0.40, 0.03, 0.40, sx, 0.495, rz, seatHi));                          // 坐垫上表面
        ig.push(cb(0.46, 0.66, 0.11, sx, 0.78, rz - 0.235, seatC));                    // 靠背
        ig.push(cb(0.48, 0.60, 0.05, sx, 0.78, rz - 0.305, [0.30, 0.34, 0.42]));       // 靠背壳
        ig.push(cb(0.42, 0.20, 0.10, sx, 1.14, rz - 0.25, seatHi));                    // 头枕
        ig.push(cb(0.36, 0.07, 0.035, sx, 1.20, rz - 0.305, [0.96, 0.96, 0.94]));      // 头枕巾
        // 扶手（带杯托槽）+ 支撑
        [-1, 1].forEach(function (ax) {
          ig.push(cb(0.06, 0.06, 0.44, sx + ax * 0.26, 0.64, rz, [0.20, 0.22, 0.27]));
          ig.push(cb(0.04, 0.26, 0.08, sx + ax * 0.26, 0.50, rz - 0.14, [0.20, 0.22, 0.27]));
          ig.push(cb(0.05, 0.022, 0.09, sx + ax * 0.26, 0.675, rz + 0.10, [0.10, 0.11, 0.14]));
        });
        // 小桌板（收起状态，贴在前排椅背背面）+ 锁扣 + 铰链
        ig.push(cb(0.38, 0.32, 0.032, sx, 0.86, rz - 0.345, trayC));
        ig.push(cb(0.10, 0.05, 0.03, sx, 1.045, rz - 0.37, [0.50, 0.54, 0.60]));
        ig.push(cb(0.38, 0.03, 0.03, sx, 0.70, rz - 0.36, [0.50, 0.54, 0.60]));
        // 椅背袋 + 杂志 + 安全须知卡
        ig.push(cb(0.36, 0.18, 0.04, sx, 0.58, rz - 0.35, pocketC));
        ig.push(cb(0.24, 0.12, 0.022, sx - 0.04, 0.62, rz - 0.375, [0.94, 0.94, 0.90]));
        ig.push(cb(0.10, 0.10, 0.024, sx + 0.11, 0.615, rz - 0.378, [0.95, 0.56, 0.22]));
        // 椅下救生衣包
        ig.push(cb(0.30, 0.06, 0.22, sx, 0.07, rz + 0.16, [0.93, 0.78, 0.22]));
        seats.push({ x: sx, z: rz, y: 0.52, yaw: 0 });
      });
    });
    // 顶灯带 + 迎宾灯 + 出口灯
    [-1, 1].forEach(function (sx) { winG.push(cb(0.16, 0.03, CL - 1.6, sx * 0.72, 2.325, CZ, [1, 0.97, 0.88])); });
    winG.push(cb(1.2, 0.03, 0.3, 0, 2.325, 10.5, [1, 0.9, 0.7]));
    // 厨房/洗手间门牌（后隔板）
    var igMesh = new THREE.Mesh(XF.util.mergeGeoms(ig), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08 }));
    igMesh.name = 'sk101_cabin_inner'; grp.add(igMesh);
    var winMesh = new THREE.Mesh(XF.util.mergeGeoms(winG), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    winMesh.name = 'sk101_cabin_win'; grp.add(winMesh);
    // 真透明舷窗玻璃（舱内 14×2 + 舱外 14×2）
    var glassMesh = new THREE.Mesh(XF.util.mergeGeoms(glassG), clearGlassM);
    glassMesh.name = 'sk101_cabin_glass'; glassMesh.renderOrder = 2; grp.add(glassMesh);
    // 欢迎牌 / 洗手间牌
    var wt = textTex('SK101 云上快线 · 方岛 ⇄ 天空王国', 1024, 128, '#0c3b52', '#eaf8ff', 46);
    var wp = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.28), new THREE.MeshBasicMaterial({ map: wt, toneMapped: false }));
    wp.position.set(0, 2.08, 11.68); wp.rotation.y = Math.PI; grp.add(wp);
    var wt2 = textTex('洗手间 WC · 厨房 GALLEY', 512, 96, '#f4f8fb', '#0d5d7a', 40);
    var wp2 = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.24), new THREE.MeshBasicMaterial({ map: wt2, toneMapped: false }));
    wp2.position.set(0, 1.9, -11.28); grp.add(wp2);
    grp.rotation.order = 'YXZ';
    return { group: grp, seats: seats };
  }

  F.ensure = function () {
    if (F.built) return true;
    var AP = XF.world && XF.world.airport, EX = XF.world && XF.world.skyExpanse, SC = XF.world && XF.world.skycity;
    var T = XF.transport;
    if (!AP || !T || !T.routes || !EX || !EX.airport || !SC || typeof SC.y !== 'number') return false;
    if (!XF.engine || !XF.engine.scene || !XF.util || !XF.util.mergeGeoms) return false;
    F.built = true;
    var OY = SC.y, AX = EX.airport.x, AZ = EX.airport.z;
    var bp = buildPlane();
    var grp = bp.group;
    // R110：z 由 1782 后移 9m——原位置机尾被 B12 廊桥头舱插进后舱（舱内能看到廊桥模型）
    var A = { x: 3560, y: 2.4, z: 1773, wx: 3560, wy: 2.4, wz: 1781 };
    var B = { x: AX - 100, y: OY + 1.7, z: AZ - 176, wx: AX - 100, wy: OY + 1.7, wz: AZ - 162 };
    var raw = [
      [A.x, A.y, A.z], [A.x, A.y, 1730], [A.x + 80, A.y, 1682], [A.x + 260, A.y, 1690],
      [A.x + 400, A.y + 0.2, 1760], [A.x + 420, A.y + 0.6, 1850], [A.x + 740, A.y + 1.1, 1878],
      [A.x + 1040, A.y + 24, 1862], [A.x + 1290, A.y + 150, 1620], [A.x + 1420, A.y + 320, 900],
      [A.x + 1420, A.y + 430, 100], [A.x + 1420, A.y + 448, -900], [A.x + 1480, A.y + 440, -1700],
      [A.x + 1540, A.y + 410, -2200], [AX + 40, A.y + 380, AZ - 10], [AX + 110, OY + 26, AZ - 260],
      [AX + 30, OY + 10, AZ - 286], [B.x, OY + 3, AZ - 240], [B.x, B.y, B.z]
    ];
    var pts = raw.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
    var curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
    F.curve = curve;
    var route = {
      id: 'flight_fang_sky', kind: 'plane', name: 'SK101 云上快线',
      nameA: '方岛国际机场 · B12', nameB: '天空王国 · 云上机场 A1',
      A: A, B: B, dur: 48, dwellDur: 30, cabin: grp, bl: 10.3, bw: 1.42, floorY: 0.02, yaw: Math.PI,
      seats: bp.seats, curve: curve, state: 'dwell', at: 0, dir: 1, dwellT: 10, moveT: 0, waitT: 0, t: 0,
      arrive: [
        function () {
          var P = XF.player; if (P) { P.airTicket = false; P.airSecured = false; P.skyTicket = false; P.skySecured = false; }
          if (XF.world.airport && XF.world.airport.flyToFang) XF.world.airport.flyToFang(true);
        },
        function () {
          var P = XF.player; if (P) { P.airTicket = false; P.airSecured = false; P.skyTicket = false; P.skySecured = false; }
          if (XF.world.airport && XF.world.airport.flyToSky) XF.world.airport.flyToSky(true);
        }
      ],
      msgStop: ['✈ SK101 已降落方岛国际机场——欢迎回家，到达出口与行李提取在航站楼南侧', '✈ SK101 已降落天空王国 · 云上机场——到达厅在航站楼西翼，出门可换乘 S1 / S2 云上快线']
    };
    T.routes[route.id] = route;
    F.route = route; F.plane = grp;
    XF.engine.scene.add(grp);
    grp.position.set(A.x, A.y, A.z);
    grp.rotation.set(0, Math.PI, 0);
    return true;
  };

  // 登机口调用：idx 0=方岛 B12（飞天空王国） 1=云上 A1（飞方岛）
  F.tryBoard = function (idx) {
    if (!F.ensure()) return false;
    var T = XF.transport, r = F.route, P = XF.player;
    if (!r || !T || !P) return false;
    if (P.riding) return true;
    if (r.state === 'dwell' && r.at === idx) {
      if (T.board(r)) {
        toast('✈ SK101 开始登机：廊桥 → 客舱，用 WASD 在过道里走动，靠近座位按 E 坐下', 3000);
        if (XF.game && XF.game.rideNotify) XF.game.rideNotify('已登机 · SK101 云上快线', '开往 ' + (idx === 0 ? r.nameB : r.nameA) + '，起飞后可在客舱走动，降落停稳后到后舱门按 E 下机', { app: 'taxi', icon: '✈' });
      }
      return true;
    }
    if (r.state === 'dwell') {
      toast('✈ SK101 正在' + (r.at === 0 ? '方岛' : '天空王国') + '停靠，即将飞往' + (r.at === 0 ? '天空王国' : '方岛') + '，约 ' + Math.max(1, Math.ceil(r.dwellT + r.dur)) + ' 秒后返回本站，请在登机口稍候', 3200);
      return true;
    }
    var rem = (1 - Math.max(0, Math.min(1, r.moveT / r.dur))) * r.dur;
    var toward = (r.at === 0 && idx === 1) || (r.at === 1 && idx === 0);
    var eta = rem + (toward ? 0 : r.dwellDur + r.dur);
    toast('✈ SK101 正在飞行中 · 约 ' + Math.max(1, Math.ceil(eta)) + ' 秒后抵达并开舱门，请在登机口稍候', 3000);
    return true;
  };

  // 世界就绪后自动把停靠的飞机摆到登机口
  var tries = 0;
  (function wait() {
    if (F.ensure()) return;
    if (tries++ < 1200) setTimeout(wait, 250);
  })();
})();
