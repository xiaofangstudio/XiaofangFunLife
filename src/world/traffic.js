/* 小方趣生活 · 车流与行人
 * 车辆：逐辆独立生成（不复制粘贴）、按车型分色的顶点色网格（轿车/SUV/商务车/公交/货车/出租车），
 *       沿车道右侧行驶、跟车减速、遇红灯在停止线前停车、到路尾循环。
 * 信号灯：按路口方向汇集的全局红绿灯材质，东西绿灯 ↔ 南北绿灯 交替。
 * 行人：InstancedMesh 单网格 + instanceColor，沿人行道步行。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;

  var Tr = { cars: [], peds: null, pedData: [], intersections: [], matEWGreen: null, matNSGreen: null, enabled: true, pedMesh: null };
  XF.world.traffic = Tr;

  function colorBox(w, h, d, x, y, z, col) {
    var g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z);
    var n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { a[i * 3] = col[0]; a[i * 3 + 1] = col[1]; a[i * 3 + 2] = col[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }
  // R66：带旋转的色块（做倾斜前后风挡、车灯斜面）
  function colorBoxR(w, h, d, x, y, z, col, rx, ry) {
    var g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    var n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { a[i * 3] = col[0]; a[i * 3 + 1] = col[1]; a[i * 3 + 2] = col[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }
  function colorCyl(rt, rb, h, seg, x, y, z, col, rotX) {
    var g = new THREE.CylinderGeometry(rt, rb, h, seg); if (rotX) g.rotateZ(Math.PI / 2); g.translate(x, y, z);
    var n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { a[i * 3] = col[0]; a[i * 3 + 1] = col[1]; a[i * 3 + 2] = col[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }
  var glass = [0.09, 0.14, 0.2], tire = [0.07, 0.07, 0.08], silver = [0.72, 0.76, 0.8], lampF = [1, 0.96, 0.82], lampR = [0.85, 0.12, 0.12], trim = [0.12, 0.13, 0.15];
  // R76 建模升级调色板
  var chrome = [0.86, 0.89, 0.92], darkChrome = [0.34, 0.37, 0.4], carbon = [0.16, 0.17, 0.19],
    tire2 = [0.11, 0.11, 0.12], rimL = [0.78, 0.81, 0.84], rimD = [0.36, 0.39, 0.42],
    drl = [1, 1, 0.92], amber = [1, 0.62, 0.16], plateB = [0.16, 0.36, 0.78], plateY = [0.96, 0.82, 0.22],
    redL = [1, 0.2, 0.16], glassT = [0.05, 0.08, 0.12], cloth = [0.2, 0.22, 0.26];

  // R76：立体车轮——胎面 / 胎肩 / 轮毂辐条 / 中心盖 / 刹车盘，比原来的两根圆柱精致得多
  function addWheel(g, x, y, z, r, w, style) {
    var sx = x > 0 ? 1 : -1;
    g.push(colorCyl(r, r, w, 16, x, y, z, tire, true));
    g.push(colorCyl(r * 0.93, r * 0.93, w + 0.02, 16, x - sx * 0.01, y, z, tire2, true));
    g.push(colorCyl(r * 0.62, r * 0.62, w + 0.04, 14, x, y, z, style === 'steel' ? darkChrome : rimD, true));
    g.push(colorCyl(r * 0.55, r * 0.55, w + 0.06, 14, x + sx * 0.005, y, z, style === 'steel' ? [0.5, 0.52, 0.55] : rimL, true));
    g.push(colorCyl(r * 0.2, r * 0.2, w + 0.09, 8, x + sx * 0.008, y, z, chrome, true));
    if (style !== 'steel') {
      for (var i = 0; i < 5; i++) {
        var a = i * Math.PI * 2 / 5;
        g.push(colorBoxR(w * 1.06, r * 0.5, r * 0.12, x + sx * 0.004, y + Math.cos(a) * r * 0.3, z + Math.sin(a) * r * 0.3, rimL, a + Math.PI / 2));
      }
    }
  }
  // R76：轮眉 + 侧裙 + 门把手 + 腰线，各车型共用
  function addBodyKit(g, L, W, paint, o) {
    o = o || {};
    var wz = o.wz != null ? o.wz : L * 0.3, r = o.r || 0.36, y = o.wy != null ? o.wy : 0.3;
    // 轮眉（深色弧形饰板，贴在翼子板外侧）
    [[wz, 1], [-wz, 1], [wz, -1], [-wz, -1]].forEach(function (p) {
      g.push(colorBox(W + 0.04, 0.08, r * 2.5, 0, y + r + 0.02, p[0], o.archCol || carbon));
      g.push(colorBox(0.05, r * 1.1, r * 2.2, p[1] * (W / 2 - 0.03), y + r * 0.45, p[0], o.archCol || carbon));
    });
    // 侧裙
    g.push(colorBox(W + 0.03, 0.1, L * 0.58, 0, y + 0.02, 0, o.sill || carbon));
    // 门把手（前后门各一）
    var hy = o.hy != null ? o.hy : 0.98, hz = o.hz || [L * 0.14, -L * 0.08];
    for (var i = 0; i < 2; i++) {
      g.push(colorBox(0.05, 0.045, 0.2, W / 2 + 0.01, hy, hz[i], o.handle || chrome));
      g.push(colorBox(0.05, 0.045, 0.2, -(W / 2 + 0.01), hy, hz[i], o.handle || chrome));
    }
    // 腰线饰条（车侧贯穿的镀铬线）
    if (o.belt !== false) {
      g.push(colorBox(0.02, 0.035, L * 0.8, W / 2 + 0.012, o.beltY != null ? o.beltY : 1.02, 0, o.beltCol || chrome));
      g.push(colorBox(0.02, 0.035, L * 0.8, -(W / 2 + 0.012), o.beltY != null ? o.beltY : 1.02, 0, o.beltCol || chrome));
    }
    // 门缝（细黑线，让侧门有分区感）
    if (o.seams !== false) {
      for (var s = 0; s < 3; s++) {
        var zz = (s - 1) * L * 0.2 + (o.seamOff || 0);
        g.push(colorBox(W + 0.025, o.seamH || 0.5, 0.022, 0, o.seamY != null ? o.seamY : 1.0, zz, [0.05, 0.05, 0.06]));
      }
    }
  }
  // R76：车头/车尾灯组（透镜 + 灯带 + 转向灯）与格栅条
  function addLightSet(g, L, W, y, o) {
    o = o || {};
    var ly = y != null ? y : 0.74, lx = W / 2 - (o.inset || 0.3);
    [-1, 1].forEach(function (sgn) {
      // 前大灯：主透镜 + 上沿日行灯带 + 外侧琥珀转向灯
      g.push(colorBox(o.lw || 0.4, o.lh || 0.15, 0.08, sgn * lx, ly, L / 2 + 0.03, lampF));
      g.push(colorBox((o.lw || 0.4) + 0.04, 0.045, 0.09, sgn * lx, ly + (o.lh || 0.15) / 2 + 0.03, L / 2 + 0.035, drl));
      g.push(colorBox(0.09, (o.lh || 0.15) * 0.9, 0.09, sgn * (lx + (o.lw || 0.4) / 2 - 0.02), ly, L / 2 + 0.035, amber));
      // 尾灯：贯穿感灯块 + 倒车白条
      var ty = o.tailY != null ? o.tailY : 0.78;
      g.push(colorBox(o.tw || 0.44, o.th || 0.14, 0.07, sgn * (W / 2 - (o.tinset || 0.28)), ty, -L / 2 - 0.03, lampR));
      g.push(colorBox((o.tw || 0.44) * 0.55, 0.035, 0.08, sgn * (W / 2 - (o.tinset || 0.28)), ty - (o.th || 0.14) / 2 - 0.02, -L / 2 - 0.035, redL));
      if (o.reverse !== false) g.push(colorBox(0.08, 0.05, 0.085, sgn * (W / 2 - (o.inset || 0.3)), ty - 0.02, -L / 2 - 0.04, [0.95, 0.96, 0.92]));
    });
    // 格栅（多条横栅 + 外框）
    if (o.grille !== false) {
      var gw = o.gw || W * (o.gwK || 0.5), gh = o.gh || 0.22, gy = o.gy != null ? o.gy : ly - 0.04;
      g.push(colorBox(gw + 0.04, gh + 0.04, 0.05, 0, gy, L / 2 + 0.04, o.grilleCol || carbon));
      for (var i = 0; i < 4; i++) {
        g.push(colorBox(gw, 0.022, 0.07, 0, gy - gh / 2 + (i + 0.5) * gh / 4, L / 2 + 0.045, o.slat || chrome));
      }
      // 下进气口（梯形感：两层递减）
      g.push(colorBox(W * 0.72, 0.13, 0.05, 0, gy - gh / 2 - 0.19, L / 2 + 0.035, carbon));
      g.push(colorBox(W * 0.6, 0.06, 0.06, 0, gy - gh / 2 - 0.11, L / 2 + 0.04, carbon));
    }
    // 牌照（前蓝后蓝 / 货车黄）与徽标
    g.push(colorBox(0.42, 0.13, 0.035, 0, o.plateY != null ? o.plateY : 0.5, L / 2 + 0.055, o.plate || plateB));
    g.push(colorBox(0.42, 0.13, 0.035, 0, o.plateY != null ? o.plateY : 0.56, -L / 2 - 0.055, o.plate || plateB));
    g.push(colorBox(0.1, 0.1, 0.04, 0, gy + gh / 2 + 0.1, L / 2 + 0.05, chrome));
  }
  // R76：后视镜（镜壳 + 支臂 + 反光片）与鲨鱼鳍天线
  function addMirrors(g, L, W, z, y, paint, big) {
    [-1, 1].forEach(function (sgn) {
      g.push(colorBox(0.14, 0.05, 0.1, sgn * (W / 2 + 0.04), y - 0.03, z, carbon));
      g.push(colorBox(0.16, 0.12, 0.24, sgn * (W / 2 + 0.1), y, z - 0.02, paint));
      g.push(colorBox(0.02, 0.09, 0.2, sgn * (W / 2 + 0.181), y, z - 0.02, [0.55, 0.68, 0.8]));
    });
    g.push(colorBox(0.06, 0.1, 0.22, 0, 1.86, -L * 0.16, paint));
  }
  // R76：车顶细节（天窗 / 行李架 / 鲨鱼鳍 / 雨刮）
  function addRoof(g, L, W, ro, paint) {
    ro = ro || {};
    var ry = ro.y != null ? ro.y : 1.5;
    if (ro.sunroof) g.push(colorBox(W * 0.5, 0.03, L * 0.24, 0, ry + 0.025, ro.z || -0.2, glassT));
    if (ro.rails) {
      [-1, 1].forEach(function (sgn) {
        g.push(colorBox(0.06, 0.06, L * (ro.railL || 0.5), sgn * W * 0.33, ry + 0.1, ro.z || -0.3, silver));
        for (var i = 0; i < 3; i++) g.push(colorBox(0.07, 0.07, 0.08, sgn * W * 0.33, ry + 0.06, (ro.z || -0.3) + (i - 1) * L * 0.17, darkChrome));
      });
    }
    // 雨刮（前风挡下沿两条）
    [-0.34, 0.34].forEach(function (sx) {
      g.push(colorBox(0.5, 0.03, 0.04, sx, ro.wy || 1.02, ro.wz || 0.98, carbon));
    });
  }

  // 车辆模板（车头朝 +Z，长 L 宽 W）
  function buildCarGeo(type, paint) {
    var g = [];
    var L, W;
    if (type === 'sedan') {
      L = 4.5; W = 1.85;
      g.push(colorBox(W, 0.62, L, 0, 0.62, 0, paint));
      g.push(colorBox(W * 0.9, 0.2, L * 0.5, 0, 1.0, -0.15, paint));
      // 车舱（上窄下宽）
      g.push(colorBox(W * 0.86, 0.56, L * 0.5, 0, 1.2, -0.15, paint));
      g.push(colorBox(W * 0.87, 0.44, L * 0.47, 0, 1.22, -0.15, glass));
      g.push(colorBox(W * 0.94, 0.34, 0.12, 0, 0.66, L / 2 + 0.01, trim));
      g.push(colorBox(W * 0.94, 0.34, 0.12, 0, 0.66, -L / 2 - 0.01, trim));
      // 灯
      g.push(colorBox(0.42, 0.14, 0.06, W / 2 - 0.32, 0.72, L / 2 + 0.04, lampF));
      g.push(colorBox(0.42, 0.14, 0.06, -(W / 2 - 0.32), 0.72, L / 2 + 0.04, lampF));
      g.push(colorBox(0.4, 0.13, 0.06, W / 2 - 0.32, 0.74, -L / 2 - 0.04, lampR));
      g.push(colorBox(0.4, 0.13, 0.06, -(W / 2 - 0.32), 0.74, -L / 2 - 0.04, lampR));
      // R66 写实化：引擎盖/后备箱、倾斜风挡、侧窗、后视镜、格栅、牌照、排气管
      g.push(colorBox(W * 0.94, 0.12, L * 0.3, 0, 0.95, L * 0.3, paint));
      g.push(colorBox(W * 0.94, 0.1, L * 0.22, 0, 0.95, -L * 0.36, paint));
      g.push(colorBoxR(W * 0.82, 0.6, 0.07, 0, 1.26, 0.62, glass, -0.52));
      g.push(colorBoxR(W * 0.82, 0.55, 0.07, 0, 1.26, -0.9, glass, 0.48));
      g.push(colorBox(0.02, 0.34, L * 0.4, W * 0.44, 1.24, -0.14, glass));
      g.push(colorBox(0.02, 0.34, L * 0.4, -W * 0.44, 1.24, -0.14, glass));
      g.push(colorBox(0.16, 0.1, 0.24, W / 2 + 0.06, 1.1, 0.45, paint));
      g.push(colorBox(0.16, 0.1, 0.24, -W / 2 - 0.06, 1.1, 0.45, paint));
      g.push(colorBox(W * 0.62, 0.14, 0.05, 0, 0.72, L / 2 + 0.04, trim));
      g.push(colorBox(W * 0.5, 0.13, 0.04, 0, 0.5, L / 2 + 0.05, [0.92, 0.93, 0.9]));
      g.push(colorBox(W * 0.5, 0.13, 0.04, 0, 0.52, -L / 2 - 0.05, [0.92, 0.93, 0.9]));
      g.push(colorCyl(0.05, 0.05, 0.12, 6, W * 0.28, 0.28, -L / 2 - 0.04, trim, true));
    } else if (type === 'suv') {
      L = 4.7; W = 1.95;
      g.push(colorBox(W, 0.78, L, 0, 0.76, 0, paint));
      g.push(colorBox(W * 0.9, 0.72, L * 0.62, 0, 1.46, -0.3, paint));
      g.push(colorBox(W * 0.91, 0.5, L * 0.58, 0, 1.48, -0.3, glass));
      g.push(colorBox(W * 0.96, 0.28, 0.14, 0, 0.5, L / 2, trim));
      g.push(colorBox(0.4, 0.14, 0.06, W / 2 - 0.3, 0.92, L / 2 + 0.05, lampF));
      g.push(colorBox(0.4, 0.14, 0.06, -(W / 2 - 0.3), 0.92, L / 2 + 0.05, lampF));
      g.push(colorBox(0.38, 0.2, 0.06, W / 2 - 0.3, 0.95, -L / 2 - 0.05, lampR));
      g.push(colorBox(0.38, 0.2, 0.06, -(W / 2 - 0.3), 0.95, -L / 2 - 0.05, lampR));
      // R66 写实化：倾斜风挡、侧窗、后视镜、车顶行李架、格栅/牌照
      g.push(colorBoxR(W * 0.84, 0.7, 0.07, 0, 1.52, 0.78, glass, -0.42));
      g.push(colorBoxR(W * 0.84, 0.62, 0.07, 0, 1.52, -1.12, glass, 0.4));
      g.push(colorBox(0.02, 0.42, L * 0.5, W * 0.45, 1.5, -0.3, glass));
      g.push(colorBox(0.02, 0.42, L * 0.5, -W * 0.45, 1.5, -0.3, glass));
      g.push(colorBox(0.18, 0.12, 0.26, W / 2 + 0.07, 1.3, 0.72, paint));
      g.push(colorBox(0.18, 0.12, 0.26, -W / 2 - 0.07, 1.3, 0.72, paint));
      g.push(colorBox(0.08, 0.08, L * 0.6, W * 0.3, 1.86, -0.3, silver));
      g.push(colorBox(0.08, 0.08, L * 0.6, -W * 0.3, 1.86, -0.3, silver));
      g.push(colorBox(W * 0.66, 0.18, 0.05, 0, 0.86, L / 2 + 0.05, trim));
      g.push(colorBox(W * 0.5, 0.14, 0.04, 0, 0.6, L / 2 + 0.06, [0.92, 0.93, 0.9]));
      g.push(colorBox(W * 0.5, 0.14, 0.04, 0, 0.62, -L / 2 - 0.06, [0.92, 0.93, 0.9]));
    } else if (type === 'van') {
      L = 4.9; W = 1.9;
      g.push(colorBox(W, 1.5, L * 0.86, 0, 1.15, -0.3, paint));
      g.push(colorBox(W * 0.94, 0.86, 1.0, 0, 1.0, L / 2 - 0.52, paint));
      g.push(colorBox(W * 0.95, 0.55, 0.5, 0, 1.38, L / 2 - 0.15, glass));
      g.push(colorBox(W + 0.02, 0.46, L * 0.5, 0, 1.5, -0.5, glass));
      g.push(colorBox(W * 0.9, 0.25, 0.1, 0, 0.5, L / 2 + 0.02, trim));
      g.push(colorBox(0.4, 0.16, 0.06, W / 2 - 0.3, 0.86, L / 2 + 0.06, lampF));
      g.push(colorBox(0.4, 0.16, 0.06, -(W / 2 - 0.3), 0.86, L / 2 + 0.06, lampF));
      g.push(colorBox(0.3, 0.3, 0.06, W / 2 - 0.26, 1.0, -L / 2 - 0.09, lampR));
      g.push(colorBox(0.3, 0.3, 0.06, -(W / 2 - 0.26), 1.0, -L / 2 - 0.09, lampR));
      // R66 写实化：倾斜风挡、侧窗带、后视镜、防擦条、牌照
      g.push(colorBoxR(W * 0.9, 0.62, 0.07, 0, 1.56, L / 2 - 0.38, glass, -0.4));
      g.push(colorBox(0.02, 0.5, L * 0.55, W * 0.46, 1.56, -0.55, glass));
      g.push(colorBox(0.02, 0.5, L * 0.55, -W * 0.46, 1.56, -0.55, glass));
      g.push(colorBox(0.2, 0.14, 0.3, W / 2 + 0.08, 1.36, L / 2 - 0.62, trim));
      g.push(colorBox(0.2, 0.14, 0.3, -W / 2 - 0.08, 1.36, L / 2 - 0.62, trim));
      g.push(colorBox(W + 0.02, 0.08, L * 0.8, 0, 0.72, -0.3, trim));
      g.push(colorBox(W * 0.5, 0.15, 0.04, 0, 0.55, L / 2 + 0.04, [0.92, 0.93, 0.9]));
    } else if (type === 'bus') {
      L = 11.5; W = 2.5;
      g.push(colorBox(W, 2.5, L, 0, 1.62, 0, paint));
      g.push(colorBox(W + 0.03, 0.95, L * 0.92, 0, 2.05, 0, glass));
      g.push(colorBox(W + 0.04, 0.3, L * 0.96, 0, 1.05, 0, [0.2, 0.5, 0.74])); // 腰线
      g.push(colorBox(W, 0.38, L + 0.02, 0, 2.85, 0, [0.93, 0.94, 0.95]));
      g.push(colorBox(W * 0.86, 1.4, 0.1, 0, 1.7, L / 2 + 0.02, glass));
      g.push(colorBox(0.45, 0.18, 0.07, W / 2 - 0.35, 0.85, L / 2 + 0.05, lampF));
      g.push(colorBox(0.45, 0.18, 0.07, -(W / 2 - 0.35), 0.85, L / 2 + 0.05, lampF));
      g.push(colorBox(0.4, 0.3, 0.06, W / 2 - 0.3, 1.0, -L / 2 - 0.04, lampR));
      g.push(colorBox(0.4, 0.3, 0.06, -(W / 2 - 0.3), 1.0, -L / 2 - 0.04, lampR));
      // 车顶显示屏
      g.push(colorBox(1.4, 0.4, 0.1, 0, 2.95, L / 2 - 0.2, [1, 0.72, 0.25]));
    } else if (type === 'truck') {
      L = 7.2; W = 2.3;
      g.push(colorBox(W, 2.2, 2.4, 0, 1.6, L / 2 - 1.3, paint));           // 驾驶头
      g.push(colorBox(W * 0.94, 0.7, 0.12, 0, 2.15, L / 2 - 0.08, glass));
      g.push(colorBox(W + 0.08, 2.6, 4.4, 0, 1.9, -L / 2 + 2.3, [0.86, 0.88, 0.9])); // 货厢
      g.push(colorBox(0.45, 0.16, 0.07, W / 2 - 0.35, 0.86, L / 2 - 0.08, lampF));
      g.push(colorBox(0.45, 0.16, 0.07, -(W / 2 - 0.35), 0.86, L / 2 - 0.08, lampF));
    }
    // 车轮（所有车型共用位置规则）
    var wy = type === 'bus' ? 0.5 : type === 'truck' ? 0.48 : 0.34;
    var wr = type === 'bus' ? 0.5 : type === 'truck' ? 0.48 : 0.34;
    var wz = type === 'bus' || type === 'truck' ? L * 0.32 : L * 0.3;
    var wx = W / 2 - 0.06;
    var wStyle = (type === 'van' || type === 'bus' || type === 'truck') ? 'steel' : 'alloy';
    [[wx, wz], [-wx, wz], [wx, -wz], [-wx, -wz]].forEach(function (p) {
      addWheel(g, p[0], wy, p[1], wr, 0.27, wStyle);
    });
    // 货车后轮双胎（外侧再加一只）
    if (type === 'truck') {
      addWheel(g, wx + 0.28, wy, -wz, wr, 0.24, 'steel');
      addWheel(g, -(wx + 0.28), wy, -wz, wr, 0.24, 'steel');
    }
    // 驾驶员（方族：一个蓝色方块身体 + 深蓝头块，坐在前部左侧：中国左舵）
    if (type !== 'bus' && type !== 'truck') {
      var cabZ = type === 'van' ? L * 0.28 : L * 0.1;
      g.push(colorBox(0.42, 0.5, 0.3, -0.4, 1.2, cabZ, [0.42, 0.66, 0.82]));   // 身体（中蓝）
      g.push(colorBox(0.32, 0.32, 0.3, -0.4, 1.62, cabZ, [0.22, 0.55, 0.75]));  // 头（蓝）
    } else if (type === 'bus') {
      g.push(colorBox(0.5, 0.56, 0.35, -0.6, 2.0, L / 2 - 0.8, [0.42, 0.66, 0.82]));
      g.push(colorBox(0.36, 0.36, 0.34, -0.6, 2.48, L / 2 - 0.8, [0.22, 0.55, 0.75]));
    } else {
      g.push(colorBox(0.5, 0.6, 0.35, -0.55, 1.9, L / 2 - 1.6, [0.42, 0.66, 0.82]));
      g.push(colorBox(0.36, 0.36, 0.34, -0.55, 2.42, L / 2 - 1.6, [0.22, 0.55, 0.75]));
    }
    g = g.concat(detailParts(type, paint, L, W));
    return { geo: U.mergeGeoms(g), L: L, W: W };
  }

  // R76：各车型专属的建模升级件（灯组 / 车身套件 / 车顶件 / 后视镜 / 排气 / 尾翼等）
  function detailParts(type, paint, L, W) {
    var g = [];
    if (type === 'sedan') {
      addBodyKit(g, L, W, paint, { wz: L * 0.3, r: 0.36, wy: 0.34, hy: 0.98, beltY: 1.02, seamY: 0.98 });
      addLightSet(g, L, W, 0.72, { lw: 0.44, lh: 0.15, tailY: 0.78, tw: 0.46, gy: 0.68, gwK: 0.52, gh: 0.24, plateY: 0.5 });
      addMirrors(g, L, W, 0.48, 1.12, paint);
      addRoof(g, L, W, { y: 1.48, sunroof: true, z: -0.2, wy: 0.95, wz: 1.06 }, paint);
      // 车顶弧线：叠两层收窄的车顶盖，做出圆润过渡
      g.push(colorBox(W * 0.72, 0.07, L * 0.42, 0, 1.5, -0.18, paint));
      g.push(colorBox(W * 0.56, 0.05, L * 0.34, 0, 1.53, -0.18, paint));
      // C 柱三角窗 + 窗框镀铬
      [-1, 1].forEach(function (sgn) {
        g.push(colorBox(0.04, 0.3, 0.3, sgn * (W * 0.44), 1.26, -0.92, paint));
        g.push(colorBox(0.025, 0.03, L * 0.46, sgn * (W * 0.452), 1.08, -0.14, chrome));
      });
      // 前唇 / 后扩散器 / 双出排气
      g.push(colorBox(W * 0.94, 0.07, 0.28, 0, 0.235, L / 2 - 0.1, carbon));
      g.push(colorBox(W * 0.9, 0.1, 0.32, 0, 0.26, -L / 2 + 0.12, carbon));
      [-0.42, 0.42].forEach(function (x) { g.push(colorCyl(0.055, 0.055, 0.16, 8, x, 0.27, -L / 2 - 0.03, chrome, true)); });
    } else if (type === 'suv') {
      addBodyKit(g, L, W, paint, { wz: L * 0.3, r: 0.4, wy: 0.38, hy: 1.12, hz: [L * 0.16, -L * 0.1], beltY: 1.14, seamY: 1.1, sill: darkChrome });
      addLightSet(g, L, W, 0.92, { lw: 0.42, lh: 0.17, tailY: 0.98, tw: 0.34, th: 0.24, gy: 0.88, gwK: 0.56, gh: 0.28, plateY: 0.6 });
      addMirrors(g, L, W, 0.62, 1.32, paint);
      addRoof(g, L, W, { y: 1.82, rails: true, z: -0.3, railL: 0.56, wy: 1.18, wz: 1.0 }, paint);
      g.push(colorBox(W * 0.8, 0.07, L * 0.58, 0, 1.83, -0.3, paint));
      // 车顶行李横杆（两横）
      [0.5, -0.9].forEach(function (z) { g.push(colorBox(W * 0.72, 0.05, 0.07, 0, 1.9, z, carbon)); });
      // 前护板 / 后护板 / 侧踏板
      g.push(colorBox(W * 0.86, 0.16, 0.2, 0, 0.36, L / 2 - 0.06, silver));
      g.push(colorBox(W * 0.86, 0.16, 0.2, 0, 0.38, -L / 2 + 0.06, silver));
      [-1, 1].forEach(function (sgn) {
        g.push(colorBox(0.14, 0.05, L * 0.42, sgn * (W / 2 + 0.09), 0.3, 0, darkChrome));
        g.push(colorBox(0.025, 0.03, L * 0.6, sgn * (W * 0.452), 1.14, -0.3, chrome));
        // D 柱
        g.push(colorBox(0.05, 0.34, 0.26, sgn * (W * 0.45), 1.5, -L * 0.44, paint));
      });
    } else if (type === 'van') {
      addBodyKit(g, L, W, paint, { wz: L * 0.3, r: 0.37, wy: 0.34, hy: 1.02, hz: [L * 0.3, -L * 0.02], belt: false, sill: darkChrome, seamY: 1.1, seamH: 0.7 });
      addLightSet(g, L, W, 0.86, { lw: 0.42, lh: 0.17, tailY: 1.0, tw: 0.26, th: 0.34, gy: 0.82, gwK: 0.5, gh: 0.24, plateY: 0.56 });
      addMirrors(g, L, W, L / 2 - 0.44, 1.36, paint);
      // 车顶弧面 + 顶置空调/行李架 + 侧滑门导轨
      g.push(colorBox(W * 0.84, 0.08, L * 0.78, 0, 1.9, -0.3, paint));
      g.push(colorBox(W * 0.6, 0.12, 0.9, 0, 1.99, -0.9, [0.85, 0.87, 0.9]));
      g.push(colorBox(W * 0.56, 0.03, 0.7, 0, 2.06, -0.9, [0.5, 0.52, 0.55]));
      [-1, 1].forEach(function (sgn) {
        g.push(colorBox(0.035, 0.05, L * 0.34, sgn * (W / 2 + 0.01), 1.32, -0.9, carbon));
        g.push(colorBox(0.03, 0.04, L * 0.72, sgn * (W / 2 + 0.012), 1.12, -0.4, darkChrome));
      });
      // 后门中缝 + 高位刹车灯
      g.push(colorBox(0.04, 1.1, 0.04, 0, 1.2, -L / 2 - 0.035, [0.05, 0.05, 0.06]));
      g.push(colorBox(0.5, 0.05, 0.06, 0, 2.0, -L / 2 - 0.015, redL));
      g.push(colorBox(W * 0.9, 0.09, 0.26, 0, 0.3, L / 2 - 0.14, carbon));
      g.push(colorBox(W * 0.92, 0.1, 0.24, 0, 0.34, -L / 2 + 0.1, carbon));
    } else if (type === 'bus') {
      addLightSet(g, L, W, 0.86, { lw: 0.48, lh: 0.2, tailY: 1.02, tw: 0.3, th: 0.42, gy: 0.86, gwK: 0.5, gh: 0.22, plateY: 0.62, plate: plateY, reverse: false });
      // 车窗立柱（把整条黑玻璃切成逐扇窗）
      for (var i = 0; i < 7; i++) {
        var zz = (i - 3) * L * 0.125;
        [-1, 1].forEach(function (sgn) {
          g.push(colorBox(0.04, 0.96, 0.14, sgn * (W / 2 + 0.035), 2.05, zz, paint));
          g.push(colorBox(0.03, 0.03, L * 0.9, sgn * (W / 2 + 0.035), 1.6, 0, chrome));
        });
      }
      // 前后门（双开门框 + 玻璃）
      [-1, 1].forEach(function (sgn) {
        [L * 0.34, -L * 0.05].forEach(function (z) {
          g.push(colorBox(0.05, 1.86, 1.05, sgn * (W / 2 + 0.02), 1.35, z, carbon));
          g.push(colorBox(0.06, 1.2, 0.86, sgn * (W / 2 + 0.025), 1.72, z, glassT));
          g.push(colorBox(0.07, 0.14, 0.03, sgn * (W / 2 + 0.03), 1.4, z, chrome));
        });
      });
      // 后视镜（长臂）+ 车顶空调 + 路线屏 + 轮拱
      addMirrors(g, L, W, L / 2 - 0.25, 2.0, paint);
      g.push(colorBox(W * 0.7, 0.22, 2.4, 0, 3.16, -1.6, [0.86, 0.88, 0.91]));
      g.push(colorBox(W * 0.62, 0.06, 2.0, 0, 3.3, -1.6, [0.52, 0.54, 0.57]));
      g.push(colorBox(2.0, 0.34, 0.06, 0, 3.02, L / 2 - 0.02, [0.06, 0.08, 0.1]));
      g.push(colorBox(1.9, 0.24, 0.075, 0, 3.02, L / 2 - 0.015, [1, 0.78, 0.3]));
      g.push(colorBox(W * 0.96, 0.14, 0.3, 0, 0.36, L / 2 - 0.04, carbon));
      g.push(colorBox(W * 0.96, 0.14, 0.3, 0, 0.36, -L / 2 + 0.04, carbon));
      // 车尾散热格栅 + 高位灯
      g.push(colorBox(W * 0.6, 0.3, 0.05, 0, 1.35, -L / 2 - 0.02, carbon));
      g.push(colorBox(0.5, 0.06, 0.06, 0, 2.88, -L / 2 - 0.02, redL));
    } else if (type === 'truck') {
      // 驾驶室：挡风上沿遮阳板 + 车顶导流罩 + 侧窗 + 门把手 + 后视镜 + 登车踏板
      g.push(colorBox(W * 0.92, 0.1, 0.4, 0, 2.62, L / 2 - 0.2, paint));
      g.push(colorBoxR(W * 0.86, 0.8, 0.1, 0, 2.95, L / 2 - 0.85, paint, 0.5));
      [-1, 1].forEach(function (sgn) {
        g.push(colorBox(0.05, 0.52, 0.8, sgn * (W / 2 + 0.005), 2.05, L / 2 - 1.1, glassT));
        g.push(colorBox(0.04, 0.5, 0.1, sgn * (W / 2 + 0.015), 2.05, L / 2 - 1.5, paint));
        g.push(colorBox(0.05, 0.05, 0.2, sgn * (W / 2 + 0.02), 1.72, L / 2 - 0.7, chrome));
        // 后视镜：粗臂 + 双镜片
        g.push(colorBox(0.1, 0.05, 0.5, sgn * (W / 2 + 0.16), 2.28, L / 2 - 0.28, carbon));
        g.push(colorBox(0.12, 0.46, 0.2, sgn * (W / 2 + 0.26), 2.1, L / 2 - 0.06, carbon));
        g.push(colorBox(0.03, 0.38, 0.16, sgn * (W / 2 + 0.325), 2.1, L / 2 - 0.06, [0.6, 0.72, 0.84]));
        g.push(colorBox(0.12, 0.3, 0.2, sgn * (W / 2 + 0.26), 1.72, L / 2 - 0.06, carbon));
      });
      addLightSet(g, L, W, 0.9, { lw: 0.46, lh: 0.18, tailY: 1.0, tw: 0.32, th: 0.2, gy: 0.86, gwK: 0.56, gh: 0.34, plateY: 0.56, plate: plateY });
      // 前保险杠 + 防钻撞杠 + 踏板
      g.push(colorBox(W + 0.06, 0.3, 0.26, 0, 0.5, L / 2 + 0.06, [0.2, 0.21, 0.23]));
      g.push(colorBox(W * 0.9, 0.14, 0.12, 0, 0.42, L / 2 + 0.2, silver));
      [-1, 1].forEach(function (sgn) { g.push(colorBox(0.26, 0.12, 0.5, sgn * (W / 2 - 0.02), 0.44, L / 2 - 0.86, carbon)); });
      // 货厢：加强筋、侧板分段、尾门锁杆、后防撞梁、尾灯、挡泥板、备胎
      for (var k = 0; k < 8; k++) {
        var rz = -L / 2 + 0.7 + k * 0.55;
        [-1, 1].forEach(function (sgn) { g.push(colorBox(0.05, 2.45, 0.07, sgn * (W / 2 + 0.045), 1.9, rz, [0.72, 0.75, 0.79])); });
      }
      g.push(colorBox(W + 0.1, 0.12, 4.42, 0, 3.22, -L / 2 + 2.3, [0.72, 0.75, 0.79]));
      g.push(colorBox(W + 0.08, 0.16, 4.4, 0, 0.6, -L / 2 + 2.3, carbon));
      [-0.5, 0.5].forEach(function (x) { g.push(colorBox(0.06, 2.3, 0.06, x, 1.9, -L / 2 - 0.0, darkChrome)); });
      g.push(colorBox(W, 0.18, 0.2, 0, 0.58, -L / 2 - 0.02, [0.22, 0.23, 0.25]));
      [-1, 1].forEach(function (sgn) {
        g.push(colorBox(0.36, 0.14, 0.06, sgn * (W / 2 - 0.32), 0.92, -L / 2 - 0.12, lampR));
        g.push(colorBox(0.3, 0.08, 0.07, sgn * (W / 2 - 0.32), 0.82, -L / 2 - 0.125, amber));
        g.push(colorBox(0.32, 0.06, 0.32, sgn * (W / 2 - 0.1), 0.62, -L * 0.32, carbon));
      });
      g.push(colorCyl(0.42, 0.42, 0.3, 12, 0, 1.1, -L / 2 + 0.45, tire, false));
      g.push(colorCyl(0.2, 0.2, 0.34, 8, 0, 1.1, -L / 2 + 0.45, silver, false));
    }
    return g;
  }

  var PAINTS = {
    sedan: [[0.93, 0.94, 0.95], [0.93, 0.94, 0.95], [0.86, 0.88, 0.9], [0.16, 0.18, 0.22], [0.3, 0.42, 0.56], [0.62, 0.66, 0.7], [0.62, 0.14, 0.14]],
    suv: [[0.9, 0.91, 0.92], [0.25, 0.28, 0.32], [0.4, 0.46, 0.5], [0.55, 0.52, 0.46]],
    van: [[0.93, 0.94, 0.95], [0.82, 0.85, 0.88], [0.3, 0.46, 0.6]],
    bus: [[0.28, 0.58, 0.82], [0.3, 0.62, 0.56], [0.86, 0.88, 0.9]],
    truck: [[0.82, 0.84, 0.86], [0.3, 0.5, 0.72], [0.72, 0.4, 0.26]],
    taxi: [[0.22, 0.7, 0.78]]
  };

  function buildTaxiGeo() {
    var g = [];
    var L = 4.5, W = 1.85, paint = PAINTS.taxi[0];
    g.push(colorBox(W, 0.62, L, 0, 0.62, 0, paint));
    g.push(colorBox(W * 0.86, 0.56, L * 0.5, 0, 1.2, -0.15, [0.95, 0.96, 0.97]));
    g.push(colorBox(W * 0.87, 0.44, L * 0.47, 0, 1.22, -0.15, glass));
    g.push(colorBox(0.7, 0.2, 0.3, 0, 1.58, -0.15, [1, 0.95, 0.6])); // 顶灯
    g.push(colorBox(0.42, 0.14, 0.06, W / 2 - 0.32, 0.72, L / 2 + 0.04, lampF));
    g.push(colorBox(0.42, 0.14, 0.06, -(W / 2 - 0.32), 0.72, L / 2 + 0.04, lampF));
    g.push(colorBox(0.4, 0.13, 0.06, W / 2 - 0.32, 0.74, -L / 2 - 0.04, lampR));
    g.push(colorBox(0.4, 0.13, 0.06, -(W / 2 - 0.32), 0.74, -L / 2 - 0.04, lampR));
    var wz = L * 0.3, wx = W / 2 - 0.06;
    [[wx, wz], [-wx, wz], [wx, -wz], [-wx, -wz]].forEach(function (p) { g.push(colorCyl(0.34, 0.34, 0.26, 10, p[0], 0.34, p[1], tire, true)); });
    g.push(colorBox(0.42, 0.5, 0.3, -0.4, 1.2, 0.4, [0.42, 0.66, 0.82]));
    g.push(colorBox(0.32, 0.32, 0.3, -0.4, 1.62, 0.4, [0.22, 0.55, 0.75]));
    // R76：出租车升级——白顶蓝身双色、腰线格纹条、顶灯+支架、车身套件、镜组
    addBodyKit(g, L, W, paint, { wz: L * 0.3, r: 0.36, wy: 0.34, hy: 0.98, beltY: 1.02, seamY: 0.98 });
    addLightSet(g, L, W, 0.72, { lw: 0.44, lh: 0.15, tailY: 0.78, tw: 0.46, gy: 0.68, gwK: 0.52, gh: 0.24, plateY: 0.5 });
    addMirrors(g, L, W, 0.48, 1.12, paint);
    g.push(colorBox(W * 0.72, 0.07, L * 0.42, 0, 1.5, -0.18, [0.95, 0.96, 0.97]));
    g.push(colorBox(W * 0.56, 0.05, L * 0.34, 0, 1.53, -0.18, [0.95, 0.96, 0.97]));
    // 顶灯：底座 + 发光牌 + 两端灯珠
    g.push(colorBox(0.86, 0.06, 0.36, 0, 1.55, -0.15, carbon));
    g.push(colorBox(0.74, 0.2, 0.26, 0, 1.66, -0.15, [1, 0.93, 0.52]));
    g.push(colorBox(0.78, 0.05, 0.3, 0, 1.77, -0.15, [1, 0.98, 0.8]));
    [-1, 1].forEach(function (sgn) {
      g.push(colorBox(0.05, 0.14, 0.2, sgn * 0.4, 1.65, -0.15, [1, 0.55, 0.2]));
      // 棋盘格腰线（前后门位置各 6 格）
      for (var i = 0; i < 6; i++) {
        g.push(colorBox(0.025, 0.09, 0.16, sgn * (W / 2 + 0.012), 0.86, -0.95 + i * 0.31, i % 2 ? [0.95, 0.96, 0.97] : [0.16, 0.2, 0.26]));
      }
      g.push(colorBox(0.04, 0.3, 0.3, sgn * (W * 0.44), 1.26, -0.92, [0.95, 0.96, 0.97]));
    });
    g.push(colorBox(W * 0.94, 0.07, 0.28, 0, 0.235, L / 2 - 0.1, carbon));
    g.push(colorBox(W * 0.9, 0.1, 0.32, 0, 0.26, -L / 2 + 0.12, carbon));
    g.push(colorBox(0.46, 0.04, 0.04, -0.4, 0.98, 1.02, carbon));
    g.push(colorBox(0.46, 0.04, 0.04, 0.4, 0.98, 1.02, carbon));
    return { geo: U.mergeGeoms(g), L: L, W: W };
  }

  Tr.init = function (scene) {
    var roads = XF.data.roads;
    var _rngF = U.rng(20260718);
    var rng = { next: _rngF, range: function (a, b) { return a + _rngF() * (b - a); } };
    // R111：原来 roughness 0.34 / metalness 0.45，会被 realism_fx 自动挂上天空环境贴图，车身反射太阳/天空，
    // 配合泛光在路面上形成跟着车走的「一大团光斑」；改成哑光车漆（metalness<0.35 不再挂 envMap），光斑消失
    var mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.12 });
    var templates = {};
    ['sedan', 'suv', 'van', 'bus', 'truck', 'taxi'].forEach(function (k) {
      var arr = [];
      var paints = PAINTS[k] || [[0.9, 0.9, 0.9]];
      paints.forEach(function (p) { arr.push(k === 'taxi' ? buildTaxiGeo() : buildCarGeo(k, p)); });
      templates[k] = arr;
    });

    // ---------- 路口 ----------
    var ewRoads = roads.filter(function (r) { return r.dir === 'ew'; });
    var nsRoads = roads.filter(function (r) { return r.dir === 'ns'; });
    var inter = [];
    ewRoads.forEach(function (a) {
      nsRoads.forEach(function (b) {
        if (b.pos < a.from + 2 || b.pos > a.to - 2) return;
        if (a.pos < b.from + 2 || a.pos > b.to - 2) return;
        inter.push({ x: b.pos, z: a.pos, ew: a, ns: b, roadA: a, roadB: b });
      });
    });
    Tr.intersections = inter;

    // R38 信号灯重做：每个路口 4 根立杆 + 朝路口伸出的横臂，车道上方悬真正的信号灯箱——
    // 竖排三灯（上红 / 中黄 / 下绿），绿灯位随信号相位切换红 ↔ 绿，路口很远就能看清。
    var ewG = [], nsG = [], poleGeoms = [], darkG = [];
    function lamp(level, size) { // level: 0=红 1=黄 2=绿
      var g = new THREE.BoxGeometry(size[0], 0.21, size[2]);
      g.translate(level[0], level[1], level[2]); return g;
    }
    inter.forEach(function (it) {
      var hwA = it.ew.hw + 1.4, hwB = it.ns.hw + 1.4;
      [[hwB, hwA], [-hwB, -hwA], [hwB, -hwA], [-hwB, hwA]].forEach(function (o) {
        var px = it.x + o[0], pz = it.z + o[1];
        var dx = px > it.x ? -1 : 1, dz = pz > it.z ? -1 : 1;
        poleGeoms.push(colorCyl(0.09, 0.11, 5.6, 6, px, 2.8, pz, [0.42, 0.46, 0.5], false));
        // —— 东西向灯：横臂沿 x 伸向路口，灯箱悬在东西车道上方，灯面朝 ±x（东西向司机看）——
        poleGeoms.push(colorBox(1.7, 0.12, 0.12, px + dx * 0.85, 5.5, pz, [0.42, 0.46, 0.5]));
        var hx = px + dx * 1.62;
        darkG.push((function () { var g = new THREE.BoxGeometry(0.36, 1.2, 0.42); g.translate(hx, 4.86, pz); return g; })());
        [-1, 1].forEach(function (f) {
          [[5.24, 0x520f0f], [4.86, 0x54450c]].forEach(function (lv) {
            var g = new THREE.BoxGeometry(0.07, 0.22, 0.24); g.translate(hx + f * 0.205, lv[0], pz); darkG.push(g);
          });
          var g2 = new THREE.BoxGeometry(0.07, 0.22, 0.24); g2.translate(hx + f * 0.205, 4.48, pz); ewG.push(g2);
        });
        // —— 南北向灯：横臂沿 z 伸向路口，灯面朝 ±z（南北向司机看）——
        poleGeoms.push(colorBox(0.12, 0.12, 1.7, px, 5.5, pz + dz * 0.85, [0.42, 0.46, 0.5]));
        var hz = pz + dz * 1.62;
        darkG.push((function () { var g = new THREE.BoxGeometry(0.42, 1.2, 0.36); g.translate(px, 4.86, hz); return g; })());
        [-1, 1].forEach(function (f) {
          [[5.24, 0x520f0f], [4.86, 0x54450c]].forEach(function (lv) {
            var g = new THREE.BoxGeometry(0.24, 0.22, 0.07); g.translate(px, lv[0], hz + f * 0.205); darkG.push(g);
          });
          var g2 = new THREE.BoxGeometry(0.24, 0.22, 0.07); g2.translate(px, 4.48, hz + f * 0.205); nsG.push(g2);
        });
      });
    });
    Tr.matEWGreen = new THREE.MeshBasicMaterial({ color: 0x35e07a });
    Tr.matNSGreen = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
    if (darkG.length) {
      var dm = new THREE.Mesh(U.mergeGeoms(darkG), new THREE.MeshStandardMaterial({ color: 0x171b20, roughness: 0.55, metalness: 0.35 }));
      dm.name = 'traffic_boxes'; scene.add(dm);
    }
    if (ewG.length) {
      var mEW = new THREE.Mesh(U.mergeGeoms(ewG), Tr.matEWGreen); mEW.name = 'lights_ew'; scene.add(mEW);
      var mNS = new THREE.Mesh(U.mergeGeoms(nsG), Tr.matNSGreen); mNS.name = 'lights_ns'; scene.add(mNS);
    }
    if (poleGeoms.length) {
      var pm = new THREE.Mesh(U.mergeGeoms(poleGeoms), new THREE.MeshStandardMaterial({ color: 0x5a636b, roughness: 0.5, metalness: 0.5 }));
      pm.name = 'traffic_poles'; scene.add(pm);
    }
    Tr.phaseT = 0; Tr.ewGreen = true;

    // ---------- 车辆 ----------
    var lanesFor = function (road) {
      var n = Math.max(1, Math.floor(road.lanes / 2));
      return Math.max(1, Math.min(3, n));
    };
    var cars = [];
    roads.forEach(function (road) {
      var len = road.to - road.from;
      var n = Math.max(2, Math.floor(len / 150));
      if (road.main) n = Math.floor(len / 110);
      var nLanes = lanesFor(road);
      for (var i = 0; i < n; i++) {
        // 车型分布：轿车最多，其次 SUV，少量出租/商务/公交/货车
        var roll = rng.next();
        var type = roll < 0.36 ? 'sedan' : roll < 0.58 ? 'suv' : roll < 0.68 ? 'taxi' : roll < 0.79 ? 'van' : roll < 0.92 ? 'bus' : 'truck';
        if (road.hw < 6 && (type === 'bus' || type === 'truck')) type = 'sedan';
        var list = templates[type];
        var tpl = list[Math.floor(rng.next() * list.length)];
        var mesh = new THREE.Mesh(tpl.geo, mat);
        mesh.castShadow = false;
        mesh.name = 'car_' + type;
        scene.add(mesh);
        var dir = rng.next() < 0.5 ? 1 : -1; // +1 沿正向（ew: +x；ns:+z）
        var lane = Math.floor(rng.next() * nLanes);           // 0 = 最内侧（贴中线）
        // 车道居中：整个行驶带限制在车行道内，车轮不压中线、不上人行道
        var laneW = Math.max(2.6, (road.hw - 0.9) / nLanes);
        var offset = Math.min(road.hw - 1.5, 0.9 + (lane + 0.5) * laneW);
        // 出生点不要和同车道前车叠在一起
        var spawn = rng.range(road.from + 10, road.to - 10);
        for (var sp3 = 0; sp3 < 6; sp3++) {
          var hit = false;
          for (var ci3 = 0; ci3 < cars.length; ci3++) {
            var cd = cars[ci3];
            if (cd.road !== road || cd.dir !== dir || cd.lane !== lane) continue;
            if (Math.abs(cd.s - spawn) < 16) { hit = true; break; }
          }
          if (!hit) break;
          spawn = rng.range(road.from + 10, road.to - 10);
        }
        cars.push({
          mesh: mesh, road: road, dir: dir, lane: lane, offset: offset,
          s: spawn,
          len: tpl.L, w: tpl.W,
          baseSpeed: road.main ? rng.range(10, 14) : rng.range(8, 11.5),
          speed: 0, braking: 0, honk: rng.next()
        });
      }
    });
    Tr.cars = cars;
    Tr.matCar = mat;

    // R42：全岛行人密度大幅提高（120 → 420，全走 InstancedMesh，仅 3 个 draw call）：
    // - 商圈/广场/车站/老街/海滨按热点成团（逛/排队/聊天/拍照），栖霞别墅区只留 4 个安静居民；
    // - 其余沿人行道通勤，主干道权重更高；全部随机路人不带名牌（名牌只属于 NPC 系统的剧情角色）。
    // R43：路人数从 420 降到 220（纯 CPU/手机 110），热点密度减半并拉开站位，避免"一坨怪物挤在脸上"；
    // 几何升级为圆角方族：圆角身体 + 头发盖 + 两侧小手（同一份合并几何，顶点色压出深蓝发色，仍是 3 个 draw call）。
    var softPed = !!(XF.engine && XF.engine.profile && (XF.engine.profile.software || XF.engine.profile.mobile));
    var N = softPed ? 110 : 220;
    var quietRoads = { qixia: 1, qixia_lane: 1 };
    var walkRoads = roads.filter(function (r) { return !quietRoads[r.id]; });
    var mainRoads = walkRoads.filter(function (r) { return r.main; });
    function rbox43(w, h, d, r, seg) {
      r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
      seg = seg || 2;
      var shape = new THREE.Shape(), hw = w / 2 - r, hh = h / 2 - r;
      shape.moveTo(-hw, -h / 2); shape.lineTo(hw, -h / 2);
      shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -hh); shape.lineTo(w / 2, hh);
      shape.quadraticCurveTo(w / 2, h / 2, hw, h / 2); shape.lineTo(-hw, h / 2);
      shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, hh); shape.lineTo(-w / 2, -hh);
      shape.quadraticCurveTo(-w / 2, -h / 2, -hw, -h / 2);
      var bevel = Math.min(0.055, d * 0.22);
      var g = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: seg, curveSegments: seg + 1 });
      g.translate(0, 0, -(d - bevel * 2) / 2);
      return g;
    }
    function tint43(g2, c) {
      var n2 = g2.attributes.position.count, a2 = new Float32Array(n2 * 3);
      for (var i2 = 0; i2 < n2; i2++) { a2[i2 * 3] = c[0]; a2[i2 * 3 + 1] = c[1]; a2[i2 * 3 + 2] = c[2]; }
      g2.setAttribute('color', new THREE.BufferAttribute(a2, 3)); return g2;
    }
    var pgeo = U.mergeGeoms([
      tint43(rbox43(0.82, 0.84, 0.82, 0.14, 2).translate(0, 0.48, 0), [1.0, 1.0, 1.0]),
      tint43(rbox43(0.86, 0.19, 0.86, 0.095, 2).translate(0, 0.925, -0.012), [0.20, 0.27, 0.36]),
      tint43(rbox43(0.60, 0.11, 0.09, 0.045, 2).translate(0, 0.845, 0.395), [0.22, 0.29, 0.38]),
      tint43(rbox43(0.15, 0.34, 0.15, 0.06, 2).translate(-0.475, 0.48, 0.03), [0.78, 0.86, 0.94]),
      tint43(rbox43(0.15, 0.34, 0.15, 0.06, 2).translate(0.475, 0.48, 0.03), [0.78, 0.86, 0.94])
    ]);
    var pmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.04, emissive: 0x06222c, emissiveIntensity: 0.22 });
    var pedMesh = new THREE.InstancedMesh(pgeo, pmat, N);
    pedMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    pedMesh.frustumCulled = false;
    pedMesh.castShadow = !softPed;
    scene.add(pedMesh);
    Tr.pedMesh = pedMesh;
    // 眼睛：两枚圆角竖胶囊（和方族主角同款），不再是生硬的方孔
    var eyeGeos = [];
    [-0.165, 0.165].forEach(function (ex) {
      var eg = rbox43(0.092, 0.215, 0.045, 0.046, 2); eg.translate(ex, 0.60, 0.412);
      eyeGeos.push(eg);
    });
    var eyeMesh = new THREE.InstancedMesh(U.mergeGeoms(eyeGeos), new THREE.MeshBasicMaterial({ color: 0x101418 }), N);
    eyeMesh.frustumCulled = false;
    scene.add(eyeMesh);
    Tr.pedEyes = eyeMesh;
    // 手机：约三分之一的行人边走边刷手机（低头 + 胸前一块发光屏）
    var phoneGeo = (function () {
      function tint(g2, c) {
        var n2 = g2.attributes.position.count, a2 = new Float32Array(n2 * 3);
        for (var i2 = 0; i2 < n2; i2++) { a2[i2 * 3] = c[0]; a2[i2 * 3 + 1] = c[1]; a2[i2 * 3 + 2] = c[2]; }
        g2.setAttribute('color', new THREE.BufferAttribute(a2, 3)); return g2;
      }
      var body2 = new THREE.BoxGeometry(0.27, 0.38, 0.03); body2.rotateX(0.58); body2.translate(0, 0.45, 0.53);
      var scr2 = new THREE.BoxGeometry(0.225, 0.325, 0.032); scr2.rotateX(0.58); scr2.translate(0, 0.45, 0.545);
      return U.mergeGeoms([tint(body2, [0.07, 0.08, 0.1]), tint(scr2, [0.72, 0.92, 1.0])]);
    })();
    var phoneMesh = new THREE.InstancedMesh(phoneGeo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), N);
    phoneMesh.frustumCulled = false;
    for (var pzi = 0; pzi < N; pzi++) { _dummy.rotation.set(0, 0, 0); _dummy.position.set(0, 0, 0); _dummy.scale.set(0, 0, 0); _dummy.updateMatrix(); phoneMesh.setMatrixAt(pzi, _dummy.matrix); }
    scene.add(phoneMesh);
    Tr.pedPhones = phoneMesh;
    // 方族四层蓝：亮青蓝 / 中蓝 / 深蓝 / 更深蓝（行人只能在这四层里取色）
    var pal = [[0.06, 0.55, 0.72], [0.06, 0.42, 0.6], [0.05, 0.3, 0.46], [0.04, 0.23, 0.36]];
    // R47：路人不再“全岛平均撒 220 个 + 10 个热点全天固定扎堆”，改成按时段/地点运转的生活人流：
    // - 每个区域有固定名额，按游戏时钟（工作日/周末、早高峰/上课/午休/放学/晚饭/深夜）算出街上该有多少人；
    // - 商场/数码港/老街/海滨/码头/车站/便利店比多饭的客人会真的走到店门口，进店（淡出）逛一会儿再出来；
    // - 学校门口只有上学、午休、放学时段才出现学生，上课期间校门口基本清空（学生在校内）；
    // - 栖霞住宅区白天几乎没人，只有傍晚/周末才有少量居民；深夜全岛稀疏。
    var ZDEF = [
      { id: 'plaza', x: 0, z: -69, r: 7, base: 22, visits: [[0, -63], [4, -69], [-4, -71]], center: [0, -69] },
      { id: 'digital', x: 240, z: -186, r: 9, base: 14, visits: [[240, -178], [228, -178], [252, -178]], center: [240, -185] },
      { id: 'mall', x: -200, z: 237, r: 10, base: 20, visits: [[-200, 226.8], [-214, 229], [-186, 229]], center: [-200, 236] },
      { id: 'oldstreet', x: 30, z: 430, r: 22, base: 16, visits: [[8, 412], [52, 414], [30, 448], [-10, 440]], center: [30, 430] },
      { id: 'seaside', x: 20, z: 1146, r: 22, base: 18, visits: [[20, 1124], [-12, 1150], [50, 1158]], center: [20, 1144] },
      { id: 'wharf', x: 470, z: 1238, r: 14, base: 14, visits: [[452, 1222], [486, 1228], [470, 1252]], center: [470, 1238] },
      { id: 'station', x: 0, z: -868, r: 15, base: 20, visits: [[0, -884], [-14, -868], [14, -866]], center: [0, -868] },
      { id: 'life', x: -899, z: 328, r: 8, base: 6, visits: [[-900, 308.5], [-899, 333.5]], center: [-899, 328] },
      { id: 'qixia', x: -830, z: 492, r: 10, base: 4, visits: [], center: [-830, 492] }
    ];
    var ZSCHOOL = { id: 'school', x: 620, z: -600, r: 12, base: 26, gate: [620, -616], outer: [620, -562], center: [620, -592] };
    var kd = N / 220, zUsed = 0, zi2, zcap = 0;
    for (zi2 = 0; zi2 < ZDEF.length; zi2++) { ZDEF[zi2].cap = Math.max(1, Math.round(ZDEF[zi2].base * kd)); zUsed += ZDEF[zi2].cap; }
    ZSCHOOL.cap = Math.max(1, Math.round(ZSCHOOL.base * kd)); zUsed += ZSCHOOL.cap;
    var roadCap = Math.max(0, N - zUsed);
    Tr.pedZones = ZDEF; Tr.pedSchool = ZSCHOOL; Tr.pedZoneState = []; Tr.pedRoadCap = roadCap;
    var pedData = [];
    var pi = 0, _rnd = function () { return rng.next(); };
    function pushPedData(o) {
      if (pi >= N) return;
      pedData.push(o);
      var c = pal[Math.floor(rng.next() * pal.length)];
      pedMesh.instanceColor.setXYZ(pi, c[0], c[1], c[2]);
      pi++;
    }
    function inZone(zn, rr) {
      var a = _rnd() * 6.2832, rad = Math.sqrt(_rnd()) * rr;
      return [zn.x + Math.cos(a) * rad, zn.z + Math.sin(a) * rad];
    }
    // 1) 区域人流（逛街/进店/吃饭/上学）
    for (zi2 = 0; zi2 < ZDEF.length; zi2++) {
      var zn = ZDEF[zi2];
      for (var k = 0; k < zn.cap; k++) {
        var p0 = inZone(zn, zn.r * 0.9);
        var d0 = zn.visits.length ? zn.visits[Math.floor(_rnd() * zn.visits.length)] : null;
        pushPedData({
          kind: 'zone', z: zi2, slot: k, zone: zn,
          x: p0[0], zz: p0[1], tx: p0[0], tz: p0[1],
          state: 'idle', stT: 1 + _rnd() * 6, speed: 1.0 + _rnd() * 0.42,
          dirX: 1, dirZ: 0, ry: _rnd() * 6.28, alpha: 0, vis: 0, want: false,
          h: 0.95 + _rnd() * 0.1, phone: _rnd() < 0.24, waiting: false,
          phase: _rnd() * 6.28, tilt: 0, bob: 0,
          door: d0 ? [d0[0], d0[1]] : null, busy: false
        });
      }
    }
    // 2) 学校学生（按时段进校/放学/午休，上课时隐藏）
    for (var ks = 0; ks < ZSCHOOL.cap; ks++) {
      pushPedData({
        kind: 'school', slot: ks, zone: ZSCHOOL,
        lane: (_rnd() - 0.5) * 5.2, s: _rnd(), st: '', stT: 0,
        speed: 0.9 + _rnd() * 0.35, alpha: 0, vis: 0, want: false,
        x: ZSCHOOL.gate[0], zz: ZSCHOOL.gate[1], ry: Math.PI, waiting: false, tx: ZSCHOOL.gate[0], tz: ZSCHOOL.gate[1],
        h: 0.9 + _rnd() * 0.12, phone: _rnd() < 0.16,
        phase: _rnd() * 6.28, tilt: 0, bob: 0, gx: ZSCHOOL.gate[0] + (_rnd() - 0.5) * 9, gz: ZSCHOOL.gate[1] + 3 + _rnd() * 7
      });
    }
    // 3) 沿人行道通勤人群：主干道为主，栖霞街/小巷不排
    for (var kr = 0; kr < roadCap; kr++) {
      var pool = _rnd() < 0.65 ? mainRoads : walkRoads;
      var road = pool[Math.floor(_rnd() * pool.length)];
      var side = _rnd() < 0.5 ? 1 : -1;
      var lat = road.hw + 1.9 + _rnd() * 2.3;
      var dd = _rnd() < 0.5 ? 1 : -1;
      var s0 = _rnd() < 0.7 ? Math.max(road.from, Math.min(road.to, rng.range(-700, 700))) : rng.range(road.from, road.to);
      var lat2 = lat + (_rnd() < 0.28 ? (_rnd() < 0.5 ? 1 : -1) * rng.range(0.8, 1.4) : 0);
      pushPedData({
        kind: 'walk', slot: kr, road: road, side: side, lat: lat2, dir: dd,
        s: s0, speed: rng.range(1.05, 1.62),
        phase: _rnd() * 6.28, h: 0.96 + _rnd() * 0.09,
        phone: _rnd() < 0.34, waitT: rng.range(3, 14), waiting: false, stopT: 0,
        vis: 0, want: false, alpha: 0
      });
    }
    Tr.pedData = pedData;
    Tr._m4 = new THREE.Matrix4(); Tr._q = new THREE.Quaternion(); Tr._v = new THREE.Vector3(); Tr._sc = new THREE.Vector3();
    Tr._e = new THREE.Euler();
    Tr._pedT = 999; Tr._pedSig = -1;
  };

  // ---------- R47：按时段/区域计算该有多少人在街上 ----------
  function _sm(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function _band(h, a, b, soft) { soft = soft || 1; return _sm((h - (a - soft * 0.5)) / soft) * (1 - _sm((h - (b - soft * 0.5)) / soft)); }
  function _bell(h, c, w) { var d = Math.abs(h - c); if (d >= w) return 0; return _sm(1 - d / w); }
  Tr._computeZones = function (h, wd, rain) {
    var sd = wd >= 1 && wd <= 5, we = !sd, out = [];
    var wf = 1 - (rain || 0) * 0.45;
    var lunch = _bell(h, 12.35, 1.35), dinner = _bell(h, 18.55, 1.75), bfast = _bell(h, 8.0, 1.25);
    var rush = Math.max(_bell(h, 8.0, 1.6), _bell(h, 18.0, 1.7) * (sd ? 1 : 0.65));
    var after = _band(h, 13.0, 18.0, 1.5);
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    var ws = {
      plaza: cl(0.05 + 0.5 * _band(h, 9, 21.5) + 0.18 * lunch + 0.28 * dinner),
      digital: cl(0.04 + 0.68 * _band(h, 10, 21.5) + 0.18 * lunch + 0.2 * dinner + (we ? 0.1 * after : 0)),
      mall: cl(0.03 + 0.78 * _band(h, 10, 22) + 0.2 * lunch + 0.24 * dinner),
      oldstreet: cl(0.04 + 0.58 * _band(h, 8, 21.5) + 0.3 * lunch + 0.36 * dinner + (we ? 0.12 * after : 0)),
      seaside: cl(0.05 + 0.5 * _band(h, 7, 21) + 0.16 * after + 0.26 * dinner + (we ? 0.18 * after : 0)),
      wharf: cl(0.06 + 0.22 * _band(h, 9, 21) + 0.72 * lunch + 0.86 * dinner),
      station: cl(0.1 + 0.62 * rush + 0.36 * _band(h, 6.5, 21) + 0.12 * lunch),
      life: cl(0.05 + 0.72 * bfast + 0.82 * lunch + 0.86 * dinner),
      qixia: sd ? Math.max(0, 0.22 * _band(h, 18, 21.5, 1) - 0.02) : cl(0.06 + 0.2 * after + 0.16 * dinner)
    };
    var ZD = Tr.pedZones || [], rcap = Tr.pedRoadCap || 0;
    // R66：冬天室外人少、商场/数码港/生活区人多
    var wint = 0;
    try { wint = (XF.world.seasons && XF.world.seasons.winter) || 0; } catch (eW) { }
    var OUT = { plaza: 1, seaside: 1, wharf: 0.85, oldstreet: 0.7, station: 0.5, qixia: 0.9 };
    for (var i = 0; i < ZD.length; i++) {
      var zn = ZD[i];
      var w = ws[zn.id] * (zn.id === 'qixia' ? 1 : wf);
      if (zn.id === 'qixia' && sd && h > 7.5 && h < 17.5) w = 0;
      if (wint > 0.05) {
        if (OUT[zn.id]) w *= (1 - 0.52 * wint * OUT[zn.id]);
        else w *= (1 + 0.38 * wint); // 商场 / 数码港 / 生活区
      }
      var cnt = w < 0.075 ? ((zn.id === 'station' && h >= 0 && h < 5.2) ? 1 : 0) : Math.round(zn.cap * Math.min(1, w));
      out.push(Math.max(0, Math.min(zn.cap, cnt)));
    }
    // 学校：只在工作日出现；上学/午休/放学三种时段
    var schoolMode = 'off', sw = 0;
    if (sd) {
      var arr = _band(h, 7.15, 8.45, 0.55);
      var dis = _band(h, 15.2, 17.5, 0.55);
      var lun = _bell(h, 12.1, 0.8);
      var inClass = h >= 8.45 && h < 15.2;
      if (arr >= dis && arr >= lun && arr > 0.12) { schoolMode = 'arrival'; sw = 0.28 + 0.72 * arr; }
      else if (dis >= lun && dis > 0.12) { schoolMode = 'dismissal'; sw = 0.28 + 0.72 * dis; }
      else if (lun > 0.18) { schoolMode = 'lunch'; sw = 0.62 * lun; }
      else if (inClass) { schoolMode = 'class'; sw = 0; }
      else if (h > 6.3 && h < 21.5) { schoolMode = 'idle'; sw = 0; }
    }
    var roadW = cl(0.08 + 0.62 * rush + 0.22 * _band(h, 8, 21) + 0.14 * lunch + 0.16 * dinner) * wf * (1 - 0.5 * wint);
    return { zones: out, schoolMode: schoolMode, schoolW: sw, road: roadW, roadCap: rcap };
  };
  Tr._zoneInfo = { schoolMode: 'off', active: [] };
  function _rr() { return Math.random(); }
  function _zonePoint(zn, rr) { var a = Math.random() * 6.2832, rad = Math.sqrt(Math.random()) * rr; return [zn.x + Math.cos(a) * rad, zn.z + Math.sin(a) * rad]; }

  var _pedTmp = new THREE.Matrix4();
  function _pedRand(seed) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed; }

  var _dummy = new THREE.Object3D();

  Tr.update = function (dt) {
    if (!Tr.enabled) return;
    // 信号周期：ew 绿 14s → 全红 1.2s → ns 绿 14s → 全红 1.2s
    Tr.phaseT += dt;
    var cyc = Tr.phaseT % 30.4;
    var ewG = cyc < 14, nsG = cyc >= 15.2 && cyc < 29.2;
    if (ewG !== Tr.ewGreen) {
      Tr.ewGreen = ewG;
      Tr.matEWGreen.color.setHex(ewG ? 0x35e07a : 0xff3b3b);
      Tr.matNSGreen.color.setHex(nsG ? 0x35e07a : 0xff3b3b);
    }
    if (nsG && Tr.matEWGreen.color.getHex() !== 0xff3b3b) {
      Tr.matEWGreen.color.setHex(0xff3b3b); Tr.matNSGreen.color.setHex(0x35e07a);
    }

    // 车辆
    // R70 算法优化（原来每帧 O(N²)：139 辆车 × 139 次跟车比较 ≈ 1.9 万次 + 每车扫全岛路口表，
    // 是 CPU 卡顿大头）。改为：
    //  1) 跟车按 (路, 方向, 车道) 分组、沿行驶方向排序后只看前车 → O(N)；
    //  2) 路口按路一次性预计算，每车只扫自己那条路的几个路口；
    //  3) 距玩家 >600m 的车降频到 1/3（dt×3 补偿，远景不可辨）。
    var cars = Tr.cars, inter = Tr.intersections;
    if (Tr._intersByRoad !== inter) {
      var _iby = {};
      inter.forEach(function (it) {
        var ek = 'ew@' + it.ew.id, nk = 'ns@' + it.ns.id;
        (_iby[ek] = _iby[ek] || []).push(it.x);
        (_iby[nk] = _iby[nk] || []).push(it.z);
      });
      Tr._intersByRoad = inter; Tr._intersIdx = _iby;
    }
    var _iby2 = Tr._intersIdx, EMPTY_INTS = Tr._emptyInts || (Tr._emptyInts = []);
    var laneMap = Tr._laneMap || (Tr._laneMap = new Map());
    laneMap.clear();
    for (var g0 = 0; g0 < cars.length; g0++) {
      var c0 = cars[g0];
      var key0 = c0.road.id + '|' + c0.dir + '|' + c0.lane;
      var a0 = laneMap.get(key0);
      if (!a0) { a0 = []; laneMap.set(key0, a0); }
      a0.push(c0);
    }
    laneMap.forEach(function (laneCars) {
      if (laneCars.length < 2) { laneCars[0]._ahead = null; return; }
      laneCars.sort(function (a, b) { return (a.s - b.s) * a.dir; });
      for (var q = 0; q < laneCars.length; q++) laneCars[q]._ahead = laneCars[(q + 1) % laneCars.length];
    });
    var PP0 = XF.player, roadLen0 = 0;
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i], r = c.road;
      var isEW = r.dir === 'ew';
      var dtc = dt;
      if (PP0) {
        var pdx = c.mesh.position.x - PP0.x, pdz = c.mesh.position.z - PP0.z;
        if (pdx * pdx + pdz * pdz > 360000) {
          c._skip = ((c._skip || 0) + 1) % 3;
          if (c._skip !== 0) continue;
          dtc = dt * 3;
        } else c._skip = 0;
      }
      var target = c.baseSpeed;
      var s = c.s, dir = c.dir;
      // 前方路口红灯 → 停止线前减速（只扫本路预计算好的路口）
      var ints = _iby2[(isEW ? 'ew@' : 'ns@') + r.id] || EMPTY_INTS;
      for (var k = 0; k < ints.length; k++) {
        var ix = ints[k]; // 沿车道坐标
        var dAhead = (ix - s) * dir;
        var stopDist = dAhead - (r.hw + 6.5 + c.len * 0.5);
        if (dAhead > -1 && dAhead < 34 && stopDist > -2) {
          if (!(isEW ? ewG : nsG)) target = Math.min(target, Math.max(0, stopDist * 0.55));
        }
      }
      // 跟车：只看同车道前车（首尾相接的环线：尾车的前车是绕回后的头车）
      var o = c._ahead;
      if (o && o !== c) {
        var gap = (o.s - s) * dir;
        roadLen0 = r.to - r.from;
        if (gap < -roadLen0 * 0.5) gap += roadLen0; // 跨越绕回点
        if (gap > 0 && gap < c.len * 0.5 + o.len * 0.5 + 6 + c.speed * 0.6) {
          target = Math.min(target, Math.max(0, (gap - c.len * 0.5 - o.len * 0.5 - 1.5) * 1.3));
        }
      }
      // R15：车前有玩家（小方）时刹车，不再径直从人身上穿过去
      if (PP0 && !PP0.hidden) {
        var latP = isEW ? (PP0.z - r.pos) : (PP0.x - r.pos);
        var laneLat = (isEW ? (dir > 0 ? 1 : -1) : (dir > 0 ? -1 : 1)) * c.offset;
        if (Math.abs(latP - laneLat) < 2.8) {
          var ahead = (isEW ? (PP0.x - s) : (PP0.z - s)) * dir;
          if (ahead > 0.4 && ahead < 18) target = Math.min(target, Math.max(0, (ahead - c.len * 0.5 - 1.4) * 0.85));
        }
      }
      c.speed = U.damp(c.speed, target, target < c.speed ? 4.5 : 1.4, dtc);
      c.s += c.speed * dtc * dir;
      // R98：车辆到头「瞬间消失」——原实现到路尾直接 c.s 跳回起点（r.from+4），
      // 用户看到「车开过去立马消失」。改为到尽头**原地掉头**（方向取反、换另一条车道），
      // 车头反向沿来路开回去，全程在视野里可见。
      if (c.s > r.to - 6) { c.s = r.to - 6; c.dir = -c.dir; c._flipT = 0.6; }
      if (c.s < r.from + 6) { c.s = r.from + 6; c.dir = -c.dir; c._flipT = 0.6; }
      if (c._flipT > 0) { c._flipT -= dtc; }
      dir = c.dir;

      // 摆放
      var laneOff = (r.dir === 'ew' ? (dir > 0 ? 1 : -1) : (dir > 0 ? -1 : 1)) * c.offset;
      if (r.dir === 'ew') {
        c.mesh.position.set(c.s, 0.045, r.pos + laneOff);
        c.mesh.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        c.mesh.position.set(r.pos + laneOff, 0.045, c.s);
        c.mesh.rotation.y = dir > 0 ? 0 : Math.PI;
      }
    }

    // 行人（R47：按时段/区域驱动的生活人流）
    if (Tr.pedMesh) {
      var pdata = Tr.pedData;
      // R70：地面高度采样缓存——行人挪动超过 1.2m 才重新采样。
      // 原来每个可见行人每帧做一次全路网 groundHeight 扫描（220 人 × 每帧 = 纯浪费）。
      function pedGround(pd, x, z) {
        var gdx = x - (pd._gx !== undefined ? pd._gx : 1e9), gdz = z - (pd._gz !== undefined ? pd._gz : 1e9);
        if (pd._gy === undefined || gdx * gdx + gdz * gdz > 1.44) {
          pd._gx = x; pd._gz = z;
          pd._gy = XF.world.groundHeight ? XF.world.groundHeight(x, z) : 0.14;
        }
        return pd._gy;
      }
      var _pm = Tr._m4 || (Tr._m4 = new THREE.Matrix4());
      var _tNow = (XF.engine && XF.engine.elapsed) || 0;
      var C0 = XF.clock;
      Tr._pedT += dt;
      if (Tr._pedT > 0.6 || !Tr._zoneInfo.zones) {
        Tr._pedT = 0;
        var hNow = C0 ? C0.minutes / 60 : 12, wdNow = C0 ? C0.weekdayIdx() : 6;
        var zs = Tr._computeZones(hNow, wdNow, C0 ? C0.rain : 0);
        Tr._zoneInfo = { zones: zs.zones, schoolMode: zs.schoolMode, schoolW: zs.schoolW, road: zs.road, roadCap: zs.roadCap };
        var roadN = Math.round(zs.roadCap * zs.road);
        for (var q0 = 0; q0 < pdata.length; q0++) {
          var pd0 = pdata[q0];
          if (pd0.kind === 'zone') pd0.want = pd0.slot < zs.zones[pd0.z];
          else if (pd0.kind === 'school') pd0.want = zs.schoolMode !== 'off' && pd0.slot < Math.round(Tr.pedSchool.cap * zs.schoolW);
          else pd0.want = pd0.slot < roadN;
        }
      }
      var zi = Tr._zoneInfo;
      for (var p = 0; p < pdata.length; p++) {
        var pd = pdata[p];
        // 显隐平滑（区域按名额淡入淡出，不是整块瞬间出现/消失）
        var tv = pd.want ? 1 : 0;
        pd.vis += (tv - pd.vis) * Math.min(1, dt * (tv > 0 ? 1.6 : 2.4));
        if (pd.vis < 0.015) {
          _pm.makeScale(0, 0, 0);
          Tr.pedMesh.setMatrixAt(p, _pm);
          if (Tr.pedEyes) Tr.pedEyes.setMatrixAt(p, _pm);
          if (Tr.pedPhones) Tr.pedPhones.setMatrixAt(p, _pm);
          continue;
        }
        var x = 0, z = 0, ry = 0, bob = 0, tilt = 0, gy = 0.14, mov = false, hideA = 0;
        if (pd.kind === 'zone') {
          var zn = pd.zone;
          if (pd.state === 'inside') {
            pd.stT -= dt;
            pd.alpha += (0 - pd.alpha) * Math.min(1, dt * 5.0);
            if (pd.stT <= 0) {
              // 买完东西/吃完饭从店门口出来
              var dr = pd.door || [zn.x, zn.z];
              pd.x = dr[0] + (_rr() - 0.5) * 1.4; pd.zz = dr[1] + (_rr() - 0.5) * 1.4 + 0.6;
              pd.state = 'idle'; pd.stT = 0.8 + _rr() * 1.8;
              pd.alpha = 0;
            }
            x = pd.x; z = pd.zz; ry = pd.ry; hideA = pd.alpha;
          } else {
            pd.alpha += (1 - pd.alpha) * Math.min(1, dt * 4.0);
            hideA = pd.alpha;
            if (pd.state === 'idle') {
              pd.stT -= dt;
              if (pd.stT <= 0) {
                // 四成概率进店（购物/吃饭），其余换个位置逛
                if (zn.visits.length && pd.x !== undefined && _rr() < 0.42) {
                  var vt = zn.visits[Math.floor(_rr() * zn.visits.length)];
                  pd.tx = vt[0] + (_rr() - 0.5) * 0.9; pd.tz = vt[1] + (_rr() - 0.5) * 0.9;
                  pd.door = [pd.tx, pd.tz]; pd.state = 'toDoor';
                } else {
                  var np = _zonePoint(zn, zn.r * 0.92);
                  pd.tx = np[0]; pd.tz = np[1]; pd.state = 'walk';
                  pd.stT = 14 + _rr() * 10;
                }
              }
              if (pd.phone) tilt = 0.2;
              pd.bobT = 0;
            } else {
              var spd = pd.speed * (pd.state === 'toDoor' ? 1.12 : 1);
              var ddx = pd.tx - pd.x, ddz = pd.tz - pd.zz, dl = Math.hypot(ddx, ddz);
              pd.stT -= dt;
              if (dl < 0.42 || pd.stT <= 0) {
                if (pd.state === 'toDoor') {
                  pd.state = 'inside'; pd.stT = 5 + _rr() * 11;   // 进店逛 5–16 秒
                  pd.x = pd.tx; pd.zz = pd.tz;
                } else {
                  pd.state = 'idle'; pd.stT = 1.4 + _rr() * 4.4; pd.ry = _rr() * 6.28;
                }
              } else {
                var stp = Math.min(dl, spd * dt);
                pd.x += ddx / dl * stp; pd.zz += ddz / dl * stp;
                var wry = Math.atan2(ddx, ddz), dfy = wry - pd.ry;
                while (dfy > Math.PI) dfy -= 6.2832; while (dfy < -Math.PI) dfy += 6.2832;
                pd.ry += dfy * Math.min(1, dt * 7);
                mov = true; bob = Math.abs(Math.sin(_tNow * 5.4 + pd.phase)) * 0.05;
                tilt = pd.phone ? 0.16 : 0;
              }
            }
            x = pd.x; z = pd.zz; ry = pd.ry;
          }
          gy = pedGround(pd, x, z);
        } else if (pd.kind === 'school') {
          var sm = zi.schoolMode || 'off';
          if (pd.st !== sm) {
            pd.st = sm; pd.stT = 0; pd.bWait = 0; pd.alpha = 0;
            if (sm === 'arrival') pd.s = Math.random() * 0.86;          // 错开进校进度，避免全校学生排成一堵横墙同时起步
            else if (sm === 'dismissal') pd.s = 0.12 + Math.random() * 0.86;
            else if (sm === 'lunch') {
              var lp = _zonePoint({ x: 620, z: -603, r: 9 }, 9); pd.x = lp[0]; pd.zz = lp[1]; pd.tx = lp[0]; pd.tz = lp[1]; pd.mv = false;
            }
          }
          var sc = Tr.pedSchool, ox = sc.outer[0], oz = sc.outer[1], gx0 = sc.gate[0], gz0 = sc.gate[1];
          if (sm === 'arrival' || sm === 'dismissal') {
            var arr = sm === 'arrival';
            if (pd.bWait > 0) {
              pd.bWait -= dt; hideA = 0; x = gx0; z = gz0; ry = arr ? Math.PI : 0;
              if (pd.bWait <= 0) { pd.s = arr ? 0 : 1; }
              pd.alpha = 0;
            } else {
              pd.alpha += (1 - pd.alpha) * Math.min(1, dt * 3.5);
              pd.s += (arr ? 1 : -1) * pd.speed * dt / 54;
              if (arr && pd.s >= 1) { pd.s = 1; pd.bWait = 3 + _rr() * 8; }
              else if (!arr && pd.s <= 0) { pd.s = 0; pd.bWait = 2 + _rr() * 6; }
              var k = Math.max(0, Math.min(1, pd.s));
              var le = k * k * (3 - 2 * k);
              var laneK = pd.lane * (1 - 0.35 * le);
              x = ox + (gx0 - ox) * le + laneK; z = oz + (gz0 - oz) * le;
              ry = arr ? Math.PI : 0; mov = true;
              bob = Math.abs(Math.sin(_tNow * 5.6 + pd.phase)) * 0.05;
              tilt = pd.phone ? 0.13 : 0;
              hideA = pd.alpha;
            }
            gy = pedGround(pd, x, z);
          } else {
            // 午休：校门口三三两两站着；上课/放学后/周末：全部隐藏（人在校内）
            if (!pd.want) { _pm.makeScale(0, 0, 0); Tr.pedMesh.setMatrixAt(p, _pm); if (Tr.pedEyes) Tr.pedEyes.setMatrixAt(p, _pm); if (Tr.pedPhones) Tr.pedPhones.setMatrixAt(p, _pm); continue; }
            pd.alpha += (1 - pd.alpha) * Math.min(1, dt * 3.5); hideA = pd.alpha;
            if (sm === 'lunch') {
              var dxl = pd.tx - pd.x, dzl = pd.tz - pd.zz, dll = Math.hypot(dxl, dzl);
              if (pd.mv) {
                if (dll < 0.35) { pd.mv = false; pd.stT = 1.5 + _rr() * 4; pd.ry = _rr() * 6.28; }
                else { pd.x += dxl / dll * 1.05 * dt; pd.zz += dzl / dll * 1.05 * dt; var wl = Math.atan2(dxl, dzl), dfl = wl - pd.ry; while (dfl > Math.PI) dfl -= 6.2832; while (dfl < -Math.PI) dfl += 6.2832; pd.ry += dfl * Math.min(1, dt * 6); mov = true; bob = Math.abs(Math.sin(_tNow * 5 + pd.phase)) * 0.05; }
              } else {
                pd.stT -= dt;
                if (pd.stT <= 0) { var nl = _zonePoint({ x: 620, z: -603, r: 9 }, 8.5); pd.tx = nl[0]; pd.tz = nl[1]; pd.mv = true; }
              }
              x = pd.x; z = pd.zz; ry = pd.ry; tilt = pd.phone ? 0.14 : 0;
            } else {
              x = pd.gx; z = pd.gz; ry = Math.PI * 0.9; pd.alpha = 1; hideA = 1;
            }
            gy = pedGround(pd, x, z);
          }
        } else {
          // 通勤/逛街路上的行人
          var rd = pd.road;
          var moving = true;
          if (pd.phone) {
            pd.waitT -= dt;
            if (pd.waitT <= 0) { pd.waiting = !pd.waiting; pd.waitT = pd.waiting ? 2.5 + _rr() * 3.5 : 6 + _rr() * 12; }
            moving = !pd.waiting;
          }
          if (moving) {
            pd.s += pd.speed * (pd.phone ? 0.82 : 1) * dt * pd.dir;
            if (pd.s > rd.to) { pd.s = rd.to; pd.dir = -1; }
            if (pd.s < rd.from) { pd.s = rd.from; pd.dir = 1; }
          }
          var latS = pd.side * pd.lat;
          if (rd.dir === 'ew') { x = pd.s; z = rd.pos + latS; ry = pd.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
          else { x = rd.pos + latS; z = pd.s; ry = pd.dir > 0 ? 0 : Math.PI; }
          bob = moving ? Math.abs(Math.sin(pd.s * 2.6 + pd.phase)) * 0.055 : 0;
          gy = pedGround(pd, x, z);
          tilt = pd.phone ? (pd.waiting ? 0.24 : 0.15) : 0;
          pd.alpha = 1; hideA = 1;
        }
        // 路人给小方让位：1.4m 内平滑推开，避免从小方身体里穿过去（含进店/学生/通勤全部路人）
        var PL = XF.player;
        if (PL && !PL.hidden) {
          var adx = x - PL.x, adz = z - PL.z, ad2 = adx * adx + adz * adz;
          if (ad2 < 2.0 && ad2 > 0.0001) {
            var ad = Math.sqrt(ad2), push = (1.4 - ad);
            x += adx / ad * push; z += adz / ad * push;
          }
        }
        var scVis = Math.max(0, Math.min(1, pd.vis * (hideA === undefined ? 1 : hideA)));
        if (scVis < 0.02) {
          _pm.makeScale(0, 0, 0);
          Tr.pedMesh.setMatrixAt(p, _pm);
          if (Tr.pedEyes) Tr.pedEyes.setMatrixAt(p, _pm);
          if (Tr.pedPhones) Tr.pedPhones.setMatrixAt(p, _pm);
          continue;
        }
        _dummy.position.set(x, gy + bob, z);
        _dummy.rotation.order = 'YXZ';
        _dummy.rotation.set(tilt, ry, 0);
        _dummy.scale.set(scVis, pd.h * scVis, scVis);
        _dummy.updateMatrix();
        Tr.pedMesh.setMatrixAt(p, _dummy.matrix);
        if (Tr.pedEyes) Tr.pedEyes.setMatrixAt(p, _dummy.matrix);
        if (Tr.pedPhones) {
          if (pd.phone && pd.kind !== 'school' || (pd.phone && pd.kind === 'school' && !hideA)) Tr.pedPhones.setMatrixAt(p, _dummy.matrix);
          else { _pm.makeScale(0, 0, 0); Tr.pedPhones.setMatrixAt(p, _pm); }
        }
      }
      Tr.pedMesh.instanceMatrix.needsUpdate = true;
      if (Tr.pedEyes) Tr.pedEyes.instanceMatrix.needsUpdate = true;
      if (Tr.pedPhones) Tr.pedPhones.instanceMatrix.needsUpdate = true;
    }
  };
})();
