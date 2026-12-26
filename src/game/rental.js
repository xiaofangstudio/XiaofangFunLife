/* 小方趣生活 · 共享电驴（rental.js）
 * 70+ 处自助租还点（方岛主城 / 康岛 / 天空王国都有），扫码即走、任意点归还。
 * 速度约为小方跑步的 3 倍（≈25 m/s），骑行时右下角显示车速与里程。
 * 性能：全城停放的电动车合成 1 个 InstancedMesh；租车点牌匾共用 1 张贴图，静态件由 optimize 合批。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  var R = { stations: [], bikes: null, bikeGeo: null, bikeMat: null, riding: null, km: 0, built: false, hud: null };
  XF.world.rental = R;
  // R76：租还点扩到 120+ 处（方岛 120 + 康岛 8 + 天空王国 4）→ 每个点 3 辆，MAX 相应放大
  var MAX = 440;

  // ---------- 自行车/电驴模型（顶点色合并成 1 个几何） ----------
  function cbox(w, h, d, x, y, z, c, rx, ry, rz) {
    var g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    var col = new THREE.Color(c);
    for (var i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  function ccyl(rr, h, x, y, z, c, rx, ry, rz, seg) {
    var g = new THREE.CylinderGeometry(rr, rr, h, seg || 8);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    var col = new THREE.Color(c);
    for (var i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  function torus(r, tube, x, y, z, c, ry) {
    var g = new THREE.TorusGeometry(r, tube, 6, 14);
    g.rotateY(Math.PI / 2);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    var col = new THREE.Color(c);
    for (var i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  // R76：电驴整车建模大升级——前后独立车轮（可转可滚）、可转向的前叉/车把/前筐组、
  // 双色车壳腰线、轮毂电机与刹车盘、辐条、双减震、后货架尾箱、后视镜、灯具/牌照/侧撑。
  // 返回 4 组几何：body（车身）/ front（转向组，原点=转向立柱）/ fw、rw（前后轮，原点=轮心）
  function bikeParts() {
    var body = 0xf4f7f3, frame = 0x2f9e8f, frameD = 0x1f7a70, dark = 0x181d22, leather = 0x25211e,
      chrome = 0xc9d4d8, steel = 0x8b989e, glass = 0xdfeef2, lens = 0xbff3fb, amber = 0xffb347,
      red = 0xd6342f, plate = 0xf1f4ef, mat = 0x1c2226, basket = 0x93a9a4;
    var B = [], F = [], s, k;
    // ---- 车身（不随车把转向）----
    B.push(cbox(0.26, 0.12, 0.86, 0, 0.235, -0.02, 0x222a2e));          // 底盘大梁
    B.push(cbox(0.37, 0.075, 0.64, 0, 0.305, 0.05, frame));             // 踏板
    B.push(cbox(0.31, 0.02, 0.46, 0, 0.345, 0.05, mat));                // 防滑胶垫
    for (s = 0; s < 4; s++) B.push(cbox(0.30, 0.016, 0.032, 0, 0.352, -0.13 + s * 0.12, 0x2a3338));
    B.push(cbox(0.40, 0.05, 0.58, 0, 0.27, 0.04, body));                // 踏板下沿包边
    B.push(cbox(0.39, 0.60, 0.10, 0, 0.585, 0.395, body, -0.10));       // 前围腿挡板
    B.push(cbox(0.33, 0.30, 0.025, 0, 0.60, 0.338, 0x232a2f, -0.10));   // 内侧膝盖垫
    B.push(cbox(0.20, 0.055, 0.02, 0, 0.715, 0.452, frame, -0.10));     // 车标
    B.push(cbox(0.05, 0.045, 0.035, 0.165, 0.665, 0.44, amber));        // 前转向灯
    B.push(cbox(0.05, 0.045, 0.035, -0.165, 0.665, 0.44, amber));
    B.push(cbox(0.20, 0.16, 0.16, 0, 0.40, 0.36, frameD, -0.2));        // 头管
    // 座桶 / 电池仓（双色 + 腰线）
    B.push(cbox(0.36, 0.34, 0.56, 0, 0.50, -0.26, frame));
    B.push(cbox(0.37, 0.15, 0.47, 0, 0.595, -0.28, body));
    B.push(cbox(0.378, 0.035, 0.40, 0, 0.555, -0.26, frameD));
    B.push(cbox(0.378, 0.03, 0.14, 0, 0.47, -0.12, body));
    B.push(cbox(0.03, 0.10, 0.06, 0.186, 0.40, -0.40, chrome));         // 充电口
    B.push(cbox(0.30, 0.06, 0.20, 0, 0.31, -0.50, 0x222a2e));
    // 坐垫（前主座 + 后乘员座）
    B.push(cbox(0.33, 0.095, 0.54, 0, 0.668, -0.24, leather));
    B.push(cbox(0.30, 0.055, 0.18, 0, 0.725, -0.50, leather, -0.12));
    B.push(cbox(0.05, 0.05, 0.02, 0, 0.68, 0.035, dark));
    // 后挡泥板 / 后摇臂 / 双减震
    B.push(cbox(0.19, 0.05, 0.46, 0, 0.552, -0.61, body, 0.10));
    B.push(cbox(0.20, 0.17, 0.03, 0, 0.36, -0.865, mat, 0.10));
    B.push(cbox(0.05, 0.08, 0.34, 0.135, 0.30, -0.44, 0x2b3238));
    B.push(cbox(0.05, 0.08, 0.34, -0.135, 0.30, -0.44, 0x2b3238));
    B.push(ccyl(0.028, 0.30, 0.135, 0.42, -0.50, steel, 0.45, 0, 0, 6));
    B.push(ccyl(0.028, 0.30, -0.135, 0.42, -0.50, steel, 0.45, 0, 0, 6));
    // 尾灯 / 后转向灯 / 牌照
    B.push(cbox(0.17, 0.055, 0.05, 0, 0.615, -0.565, red));
    B.push(cbox(0.035, 0.045, 0.03, 0.155, 0.615, -0.55, amber));
    B.push(cbox(0.035, 0.045, 0.03, -0.155, 0.615, -0.55, amber));
    B.push(cbox(0.17, 0.11, 0.02, 0, 0.47, -0.60, plate));
    B.push(cbox(0.13, 0.03, 0.012, 0, 0.49, -0.612, 0x25406e));
    // 后货架 / 扶手 / 尾箱
    B.push(cbox(0.30, 0.035, 0.32, 0, 0.80, -0.62, 0x3a444a));
    B.push(ccyl(0.016, 0.30, 0.16, 0.745, -0.48, chrome, Math.PI / 2, 0, 0, 6));
    B.push(ccyl(0.016, 0.30, -0.16, 0.745, -0.48, chrome, Math.PI / 2, 0, 0, 6));
    B.push(cbox(0.36, 0.23, 0.30, 0, 0.945, -0.655, frame));
    B.push(cbox(0.372, 0.045, 0.312, 0, 1.082, -0.655, body));
    B.push(cbox(0.30, 0.045, 0.012, 0, 1.00, -0.808, body));
    B.push(cbox(0.08, 0.045, 0.02, 0, 1.01, -0.818, chrome));
    B.push(cbox(0.02, 0.05, 0.16, 0.185, 0.95, -0.655, amber));
    B.push(cbox(0.02, 0.05, 0.16, -0.185, 0.95, -0.655, amber));
    B.push(cbox(0.22, 0.05, 0.03, 0, 0.885, -0.812, red));
    // 侧撑 / 乘员脚踏
    B.push(ccyl(0.016, 0.34, 0.17, 0.17, -0.10, chrome, 0, 0, 0.42, 6));
    B.push(cbox(0.10, 0.02, 0.06, 0.24, 0.03, -0.10, dark));
    B.push(cbox(0.24, 0.025, 0.05, 0.27, 0.33, -0.34, dark));
    B.push(cbox(0.24, 0.025, 0.05, -0.27, 0.33, -0.34, dark));
    // ---- 转向组（局部坐标：转向立柱在 (0,0,0)，世界 z = 局部 z + 0.44）----
    F.push(ccyl(0.032, 0.68, 0, 0.62, 0.03, chrome, -0.20, 0, 0, 8));     // 转向立管
    F.push(ccyl(0.05, 0.10, 0, 0.955, -0.035, dark, -0.20, 0, 0, 8));     // 把立
    F.push(cbox(0.05, 0.44, 0.06, 0.078, 0.49, 0.115, dark, -0.12));      // 前叉（左右）
    F.push(cbox(0.05, 0.44, 0.06, -0.078, 0.49, 0.115, dark, -0.12));
    F.push(cbox(0.185, 0.05, 0.46, 0, 0.548, 0.175, body, -0.08));        // 前挡泥板
    F.push(cbox(0.19, 0.035, 0.34, 0, 0.567, 0.155, frame, -0.08));
    F.push(cbox(0.19, 0.13, 0.035, 0, 0.455, 0.385, body, 0.28));         // 挡泥板下唇
    F.push(ccyl(0.021, 0.64, 0, 0.992, -0.01, dark, 0, 0, Math.PI / 2, 8)); // 车把横管
    F.push(ccyl(0.033, 0.12, 0.265, 0.992, -0.01, leather, 0, 0, Math.PI / 2, 8)); // 握把套
    F.push(ccyl(0.033, 0.12, -0.265, 0.992, -0.01, leather, 0, 0, Math.PI / 2, 8));
    F.push(cbox(0.035, 0.035, 0.05, 0.20, 0.992, -0.01, frame));
    F.push(cbox(0.035, 0.035, 0.05, -0.20, 0.992, -0.01, frame));
    F.push(cbox(0.15, 0.02, 0.028, 0.235, 0.965, 0.06, chrome, 0, 0.18, 0));  // 刹把
    F.push(cbox(0.15, 0.02, 0.028, -0.235, 0.965, 0.06, chrome, 0, -0.18, 0));
    F.push(cbox(0.27, 0.095, 0.16, 0, 1.01, 0.0, 0x1b2126, -0.34));        // 仪表
    F.push(cbox(0.18, 0.014, 0.085, 0, 1.048, -0.03, lens, -0.34));        // 仪表屏
    F.push(cbox(0.06, 0.03, 0.04, 0, 0.985, 0.09, frame));
    F.push(cbox(0.24, 0.15, 0.12, 0, 0.845, 0.055, body));                 // 大灯壳
    F.push(cbox(0.17, 0.10, 0.04, 0, 0.848, 0.118, glass));                // 大灯
    F.push(cbox(0.10, 0.06, 0.02, 0, 0.848, 0.142, 0xeafcff));
    F.push(cbox(0.15, 0.022, 0.03, 0, 0.757, 0.112, lens));                // 日行灯
    F.push(ccyl(0.012, 0.22, 0.225, 1.09, 0.0, chrome, 0, 0, -0.5, 5));    // 后视镜杆
    F.push(ccyl(0.012, 0.22, -0.225, 1.09, 0.0, chrome, 0, 0, 0.5, 5));
    F.push(cbox(0.13, 0.085, 0.035, 0.285, 1.20, -0.01, dark, 0, 0.22, 0)); // 后视镜
    F.push(cbox(0.13, 0.085, 0.035, -0.285, 1.20, -0.01, dark, 0, -0.22, 0));
    F.push(cbox(0.105, 0.062, 0.014, 0.282, 1.20, -0.026, 0xa9d8e6, 0, 0.22, 0));
    F.push(cbox(0.105, 0.062, 0.014, -0.282, 1.20, -0.026, 0xa9d8e6, 0, -0.22, 0));
    // 前筐
    F.push(cbox(0.36, 0.03, 0.24, 0, 0.695, 0.295, basket));
    F.push(cbox(0.36, 0.21, 0.025, 0, 0.795, 0.185, basket));
    F.push(cbox(0.36, 0.21, 0.025, 0, 0.795, 0.405, basket));
    F.push(cbox(0.025, 0.21, 0.22, 0.168, 0.795, 0.295, basket));
    F.push(cbox(0.025, 0.21, 0.22, -0.168, 0.795, 0.295, basket));
    F.push(cbox(0.385, 0.03, 0.26, 0, 0.905, 0.295, chrome));
    F.push(cbox(0.32, 0.015, 0.20, 0, 0.712, 0.295, 0x3b474b));
    F.push(cbox(0.05, 0.22, 0.04, 0, 0.69, 0.16, steel));
    return { body: B, front: F };
  }
  function bikeWheelGeos(rear) {
    var gs = [];
    gs.push(torus(0.252, 0.066, 0, 0, 0, 0x15181c));                      // 轮胎
    gs.push(torus(0.198, 0.018, 0, 0, 0, 0x2a3036));                      // 胎肩
    gs.push(ccyl(0.172, 0.045, 0, 0, 0, 0xb9c6ca, 0, 0, Math.PI / 2, 16)); // 轮辋
    gs.push(ccyl(0.058, rear ? 0.15 : 0.11, 0, 0, 0, 0x2b3238, 0, 0, Math.PI / 2, 10)); // 轮毂
    if (rear) gs.push(ccyl(0.135, 0.115, 0, 0, 0, 0x374248, 0, 0, Math.PI / 2, 14));    // 轮毂电机
    gs.push(ccyl(0.028, 0.19, 0, 0, 0, 0xd7e2e6, 0, 0, Math.PI / 2, 8));   // 轴
    gs.push(ccyl(0.125, 0.014, 0.05, 0, 0, 0x9aa7ab, 0, 0, Math.PI / 2, 14)); // 刹车盘
    for (var k = 0; k < 5; k++) {
      var a = k * Math.PI * 2 / 5;
      gs.push(cbox(0.04, 0.036, 0.155, 0, Math.sin(a) * 0.082, Math.cos(a) * 0.082, 0xcfdadd, -a));
    }
    return gs;
  }
  function buildBikeGeo() {
    // 停放车（InstancedMesh）用：整车合并成 1 个几何
    var pt = bikeParts(), gs = [];
    pt.body.forEach(function (g) { gs.push(g); });
    pt.front.forEach(function (g) { g.translate(0, 0, 0.44); gs.push(g); });
    bikeWheelGeos(false).forEach(function (g) { g.translate(0, 0.27, 0.61); gs.push(g); });
    bikeWheelGeos(true).forEach(function (g) { g.translate(0, 0.27, -0.61); gs.push(g); });
    return U.mergeGeoms(gs);
  }
  function buildBikeRig() {
    // 骑行用：车身 + 转向组（前叉/车把/前筐/前轮）+ 后轮，可转向、可滚轮
    var pt = bikeParts(), mat = R.bikeMat;
    var root = new THREE.Group();
    root.add(new THREE.Mesh(U.mergeGeoms(pt.body), mat));
    var front = new THREE.Group(); front.position.set(0, 0, 0.44);
    front.add(new THREE.Mesh(U.mergeGeoms(pt.front), mat));
    var fw = new THREE.Mesh(U.mergeGeoms(bikeWheelGeos(false)), mat);
    fw.position.set(0, 0.27, 0.17); front.add(fw);
    root.add(front);
    var rw = new THREE.Mesh(U.mergeGeoms(bikeWheelGeos(true)), mat);
    rw.position.set(0, 0.27, -0.61); root.add(rw);
    return { root: root, front: front, fw: fw, rw: rw, steer: 0, spin: 0 };
  }

  function kioskTexture() {
    return U.tex(U.canvas(256, 320, function (c) {
      var g = c.createLinearGradient(0, 0, 0, 320);
      g.addColorStop(0, '#0f5f6e'); g.addColorStop(1, '#0a3a46');
      c.fillStyle = g; c.fillRect(0, 0, 256, 320);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 308);
      c.fillStyle = '#eafcff'; c.textAlign = 'center';
      c.font = 'bold 48px "Microsoft YaHei", sans-serif'; c.fillText('小方电驴', 128, 76);
      c.font = 'bold 24px "Microsoft YaHei", sans-serif'; c.fillStyle = '#9fe8ef'; c.fillText('扫码租车 · 自助归还', 128, 118);
      // 二维码示意
      c.fillStyle = '#ffffff'; c.fillRect(60, 142, 136, 136);
      c.fillStyle = '#123'; var rnd = 7717;
      for (var y = 0; y < 13; y++) for (var x = 0; x < 13; x++) {
        rnd = (rnd * 1103515245 + 12345) & 0x7fffffff;
        if ((rnd >> 7) % 3 === 0 || (x < 3 && y < 3) || (x > 9 && y < 3) || (x < 3 && y > 9)) c.fillRect(64 + x * 10, 146 + y * 10, 9, 9);
      }
    }));
  }

  // ---------- 租车点生成 ----------
  function addStation(x, z, region) {
    if (R.stations.length >= 150) return;
    var R2 = R.stations;
    for (var i = 0; i < R2.length; i++) {
      var dx = R2[i].x - x, dz = R2[i].z - z;
      if (dx * dx + dz * dz < 26 * 26) return; // 同点不重复
    }
    R2.push({ x: x, z: z, region: region || '方岛', ground: null });
  }
  var FANG_CAP = 120;
  function generateStations() {
    var roads = (XF.data && XF.data.roads) || [];
    var main = roads.filter(function (r) { return !r.kangdao && !r.sky; });
    var all = main.length ? main : roads;
    function fangCount() { var n = 0; for (var i = 0; i < R.stations.length; i++) if (R.stations[i].region === '方岛') n++; return n; }
    // 沿主路两侧交错布点：步距 48m（原来 62m），方岛布满 120 处
    for (var ri = 0; ri < all.length; ri++) {
      var r = all[ri], isEW = r.dir === 'ew';
      var len = r.to - r.from;
      if (len < 24) continue;
      var step = 48;
      var n = Math.floor(len / step);
      for (var k = 0; k < n; k++) {
        var t = r.from + 14 + step * k;
        if (t > r.to - 6) continue;
        if (fangCount() >= FANG_CAP) break;
        var side = (k % 2 === 0) ? 1 : -1;
        var off = r.hw + 3.55;
        var x = isEW ? t : r.pos + side * off;
        var z = isEW ? r.pos + side * off : t;
        // 离路口太近不设点（避免挡住斑马线）
        var near = false;
        for (var j = 0; j < roads.length; j++) {
          var q = roads[j]; if (q === r) continue;
          if (q.dir === r.dir) continue;
          if (Math.abs(x - q.pos) < 9 || Math.abs(z - q.pos) < 9) { near = true; break; }
        }
        if (near) continue;
        addStation(x, z, '方岛');
      }
      if (fangCount() >= FANG_CAP) break;
    }
    // 兜底：没凑满 120 就沿路随机补
    var extra = 0;
    while (fangCount() < FANG_CAP && extra < 160) {
      var rr = all[extra % all.length]; if (!rr) break;
      var tt = rr.from + (rr.to - rr.from) * (0.15 + 0.7 * Math.random());
      var isEW2 = rr.dir === 'ew', sd2 = (extra % 2 === 0) ? 1 : -1, of2 = rr.hw + 3.55;
      addStation(isEW2 ? tt : rr.pos + sd2 * of2, isEW2 ? rr.pos + sd2 * of2 : tt, '方岛');
      extra++;
    }
    // 康岛度假区 + 康岛中转枢纽站台（甲板 y≈1.84，上面就有车可租）
    [[-8600, 2600], [-8568, 2618], [-8640, 2585], [-8590, 2665], [-8556, 2726]].forEach(function (p) { addStation(p[0], p[1], '康岛'); });
    [[-9600, 2840], [-9626, 2822], [-9574, 2822]].forEach(function (p) { addStation(p[0], p[1], '康岛'); });
    // 天空王国（高空平台，坐标由 skycity 提供）
    try {
      var SK = XF.world.skycity;
      if (SK && isFinite(SK.x)) {
        addStation(SK.x - 44, SK.z + 46, '天空王国');
        addStation(SK.x + 44, SK.z + 46, '天空王国');
        addStation(SK.x - 68, SK.z - 8, '天空王国');
        addStation(SK.x + 68, SK.z - 8, '天空王国');
      }
    } catch (e) { }
  }

  function build(scene) {
    if (R.built || !scene) return;
    R.built = true;
    generateStations();
    if (!R.stations.length) return;
    var root = new THREE.Group(); root.name = 'rental'; scene.add(root);
    R.bikeGeo = buildBikeGeo();
    R.bikeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
    // 停放车：一个 InstancedMesh
    var inst = new THREE.InstancedMesh(R.bikeGeo, R.bikeMat, MAX);
    inst.name = 'rental_bikes'; inst.castShadow = false; inst.receiveShadow = false;
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(inst);
    R.bikes = inst;
    var dummy = new THREE.Object3D();
    var slot = 0, nB = 0;
    var boardTex = kioskTexture();
    var boardMat = new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false });
    var postMat = new THREE.MeshStandardMaterial({ color: 0x44525a, roughness: 0.5, metalness: 0.5 });
    R.stations.forEach(function (s, si) {
      // 站位地面高度（人行道/沙滩/康岛平台各自取实际支撑面）
      var gy = 0.16;
      try {
        var SKY = XF.world.skycity;
        if (SKY && SKY.contains && SKY.contains(s.x, s.z) && SKY.floorAt) gy = SKY.floorAt(s.x, s.z) + 0.1;
        else if (XF.world.kangdao && XF.world.kangdao.contains && XF.world.kangdao.contains(s.x, s.z) && XF.world.kangdao.floorAt) gy = XF.world.kangdao.floorAt(s.x, s.z);
        else {
          var ph = XF.world.padAt ? XF.world.padAt(s.x, s.z, 12, 12) : null;
          if (ph !== null && ph !== undefined) gy = ph;
        }
      } catch (eY) { }
      s.ground = gy;
      // 3 辆一排
      s.base = slot;
      s.bikes = [];
      for (var b = 0; b < 3; b++) {
        var bx = s.x + (b - 1) * 0.62, bz = s.z + (b - 1) * 0.06;
        dummy.position.set(bx, gy, bz);
        dummy.rotation.set(0, 1.35 + (b - 1) * 0.06, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        inst.setMatrixAt(slot, dummy.matrix);
        s.bikes.push({ idx: slot, x: bx, z: bz, gy: gy, hidden: false, base: dummy.matrix.clone() });
        slot++;
      }
      nB = slot;
      // 立牌（每个点两面，远景也能认出来）
      var g = new THREE.Group(); g.position.set(s.x + 0.9, gy, s.z + 0.55); g.rotation.y = -0.5; root.add(g);
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), postMat);
      post.position.y = 1.0; g.add(post);
      var bd = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.9), boardMat);
      bd.position.set(0, 1.55, 0.03); g.add(bd);
      var bk = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.9), boardMat);
      bk.position.set(0, 1.55, -0.03); bk.rotation.y = Math.PI; g.add(bk);
      XF.world.addBox(s.x + 0.9, s.z + 0.55, 0.16, 0.16, gy, gy + 1.9, 'rental_post');
      // 交互点
      if (XF.game && XF.game.registerInteractable) {
        var st = R.stations[si];
        st.it = XF.game.registerInteractable({
          id: 'rental_' + si, x: st.x, z: st.z, r: 3.6,
          label: '小方电驴 · 租车 / 还车 (E)',
          action: function () { toggle(st); }
        });
      }
    });
    inst.count = nB;
    inst.instanceMatrix.needsUpdate = true;
    // 地图 POI：每个区域挑一个代表站点（避免 70 个点把地图挤爆）
    try {
      if (XF.data && XF.data.pois) {
        var picked = {};
        R.stations.forEach(function (s) {
          var key = s.region;
          if (picked[key]) return;
          picked[key] = 1;
          XF.data.pois.push({
            id: 'rental_' + key, name: '小方电驴 · ' + key + '租还点', sub: '共享电驴 · 3km 内任意还车',
            area: key, x: s.x, z: s.z, r: 24, kind: 'shop',
            desc: '扫码租一辆小方电驴，速度约是跑步的 3 倍；方岛 / 康岛 / 天空王国共 120+ 处租还点，骑到哪还到哪。'
          });
        });
      }
    } catch (eP) { }
    // 站牌下的地面标线（共享材质，静待合批）
    var lineMat = new THREE.MeshBasicMaterial({ color: 0x2f9e8f, transparent: true, opacity: 0.5 });
    R.stations.forEach(function (s) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.8), lineMat);
      m.rotation.x = -Math.PI / 2; m.position.set(s.x, (s.ground || 0.16) + 0.02, s.z);
      root.add(m);
    });
  }

  function hideBike(s, on) {
    if (!R.bikes) return;
    var dummy = new THREE.Object3D();
    for (var i = 0; i < s.bikes.length; i++) {
      var b = s.bikes[i];
      if (b.hidden === on) continue;
      // 只藏/显一辆
      if (on) {
        b.hidden = true;
        dummy.position.set(b.x, -5, b.z); dummy.scale.set(0.001, 0.001, 0.001); dummy.updateMatrix();
        R.bikes.setMatrixAt(b.idx, dummy.matrix);
      } else {
        b.hidden = false;
        dummy.position.set(b.x, b.gy || 0.16, b.z); dummy.rotation.set(0, 1.35, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        R.bikes.setMatrixAt(b.idx, dummy.matrix);
      }
      R.bikes.instanceMatrix.needsUpdate = true;
      return b;
    }
    return null;
  }

  function nearestStation(maxD) {
    var P = XF.player, best = null, bd = maxD * maxD;
    for (var i = 0; i < R.stations.length; i++) {
      var s = R.stations[i], dx = s.x - P.x, dz = s.z - P.z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  function toggle(s) {
    var P = XF.player;
    if (P.swim) { tip('水里没法骑电驴，先上岸吧'); return; }
    if (R.riding) {
      // 归还
      var st = nearestStation(6.5);
      if (!st) { tip('还车请回到任意「小方电驴」租还点（地图上青色圆点）'); return; }
      var slot = hideBike(st, false);
      var rd = R.riding;
      if (rd.mesh && rd.mesh.parent) rd.mesh.parent.remove(rd.mesh);
      R.riding = null;
      P.bike = null;
      if (P.actor && P.actor.setPose) P.actor.setPose('idle');
      if (P.actor) { P.actor.rideLean = 0; P.actor.ridePitch = 0; }
      R.lean = 0; R._pyaw = undefined;
      P._vehOn = false; P.steerK = 0;
      // R98：还车回到第三人称（骑行默认用第一人称，见借车处）
      P.firstPerson = false; P.hidden = false; P.eyeBoost = 0; P.camSnap = true;
      if (P.actor && P.actor.group) P.actor.group.visible = true;
      var km = R.km;
      tip('已还车 · 本次骑行 ' + km.toFixed(2) + ' km');
      if (XF.game && XF.game.addMoney) XF.game.addMoney(-Math.max(1, Math.round(km * 0.5)), '共享电驴');
      R.km = 0;
      return;
    }
    // 借车
    var st2 = nearestStation(4.2);
    if (!st2) { tip('走近「小方电驴」站牌（3 米内）再按 E'); return; }
    var b = hideBike(st2, true);
    if (!b) { tip('这个点的车都被骑走了，换个站点试试'); return; }
    // R76：骑行用带转向/滚轮的分件模型（前叉车把组随 A/D 转，车轮按车速滚动）
    var rig = buildBikeRig();
    var holder = new THREE.Group();
    holder.position.y = -0.02;
    holder.add(rig.root);
    if (P.actor && P.actor.group) P.actor.group.add(holder);
    else if (XF.engine.scene) XF.engine.scene.add(holder);
    R.riding = { from: st2, mesh: holder, rig: rig };
    P.bike = R.riding;
    P._vehOn = false; P.steerK = 0;
    R.km = 0; R.lean = 0; R._pyaw = undefined;
    // R98：骑行默认第一人称（用户：「虽然说还能控制小方，但是也需要切换到第一人称」）；
    // V 键仍可切回第三人称。
    P.firstPerson = true; P.hidden = false; P.eyeBoost = 0.0; P.camSnap = true;
    if (P.actor && P.actor.setPose) P.actor.setPose('ride');
    tip('扫码成功 · 小方电驴已解锁（第一人称骑行，V 可切换视角）。<b>W/S</b> 油门刹车，<b>A/D</b> 转向，<b>Shift</b> 全速，<b>空格</b> 翘头，到任意租还点按 <b>E</b> 还车');
  }

  var TIP = null;
  function tip(msg) {
    if (XF.ui && XF.ui.hud && XF.ui.hud.toast) { XF.ui.hud.toast(msg, true); return; }
    if (!TIP) {
      TIP = document.createElement('div');
      TIP.style.cssText = 'position:fixed;left:50%;bottom:22%;transform:translateX(-50%);background:rgba(255,255,255,.95);color:#123447;border:1px solid rgba(14,168,207,.35);box-shadow:0 10px 26px rgba(22,72,104,.2);padding:10px 16px;border-radius:10px;font:14px/1.5 "Microsoft YaHei",sans-serif;z-index:9999;max-width:70vw';
      document.body.appendChild(TIP);
    }
    TIP.textContent = String(msg).replace(/<[^>]+>/g, '');
    TIP.style.display = 'block';
    clearTimeout(TIP._t);
    TIP._t = setTimeout(function () { TIP.style.display = 'none'; }, 3200);
  }

  function hud() {
    if (R.hud) return R.hud;
    var d = document.createElement('div');
    d.id = 'ebikeHud';
    // R69：HUD 统一浅色玻璃（原来这块是深青底，和其余浅色 UI 打架）
    d.style.cssText = 'position:fixed;right:18px;bottom:84px;display:none;background:linear-gradient(160deg,rgba(250,253,255,.94),rgba(238,248,251,.95));border:1px solid rgba(47,196,201,.45);border-radius:14px;padding:10px 14px;color:#23404e;font-family:"Microsoft YaHei",sans-serif;z-index:9000;min-width:132px;box-shadow:0 6px 20px rgba(46,84,104,.18)';
    d.innerHTML = '<div style="font-size:11px;letter-spacing:1px;color:#14798c">小方电驴</div>' +
      '<div style="display:flex;align-items:baseline;gap:6px;margin-top:2px"><span id="ebSpeed" style="font-size:30px;font-weight:700;line-height:1;color:#23404e">0</span><span style="font-size:12px;color:#6b8394">km/h</span></div>' +
      '<div style="font-size:12px;color:#6b8394;margin-top:4px">里程 <b id="ebKm">0.00</b> km</div>';
    document.body.appendChild(d);
    R.hud = d;
    return d;
  }

  R.update = function (dt) {
    var E = XF.engine, P = XF.player;
    if (!E || !E.scene || !P) return;
    if (!R.built) build(E.scene);
    if (R.riding) {
      // 骑进水里自动还车
      if (P.swim) {
        // B6：落水自动锁车——车一定归还到最近站点（找不到就还回借车站），并同样结算里程与费用
        var st = nearestStation(8) || (R.riding && R.riding.from) || null;
        if (st) { hideBike(st, false); }
        var kmW = R.km || 0;
        if (R.riding.mesh && R.riding.mesh.parent) R.riding.mesh.parent.remove(R.riding.mesh);
        R.riding = null; P.bike = null;
        if (P.actor && P.actor.setPose) P.actor.setPose('idle');
        if (P.actor) { P.actor.rideLean = 0; P.actor.ridePitch = 0; }
        R.lean = 0; R._pyaw = undefined; P._vehOn = false; P.steerK = 0;
        P.firstPerson = false; P.eyeBoost = 0; P.camSnap = true;
        var feeW = Math.max(1, Math.round(kmW * 0.5));
        if (XF.game && XF.game.addMoney) XF.game.addMoney(-feeW, '共享电驴');
        R.km = 0;
        tip('扑通！电驴不能下水，已自动锁车 · 本次骑行 ' + kmW.toFixed(2) + ' km，扣费 ¥' + feeW);
      } else {
        var d2 = (P.vx * P.vx + P.vz * P.vz);
        R.km += Math.sqrt(d2) * dt / 1000;
        var h = hud(); h.style.display = 'block';
        var kmh = Math.sqrt(d2) * 3.6;
        h.querySelector('#ebSpeed').textContent = kmh.toFixed(0);
        h.querySelector('#ebKm').textContent = R.km.toFixed(2);
        // R69：压弯——车身与骑手一起侧倾
        // R72：NaN 防护——一旦 dt / 速度为非有限值，lean 会变 NaN 并污染整棵车身矩阵导致电驴凭空消失
        // R96：压弯改由「转向输入 × 车速」驱动（和真实小电驴一致：打把才压弯，速度越高压得越少），
        // 不再用 yaw 角速度反推——上一版那样一打方向 lean 立刻顶到上限 18°，画面里像整台车横着甩。
        var sp3 = Math.sqrt(d2);
        var accelT = (sp3 > 0.8) ? Math.min(1, sp3 / 16) : 0;
        var tgtLean = Math.max(-0.30, Math.min(0.30, -(P.steerK || 0) * 0.26 * (0.35 + 0.65 * accelT)));
        if (!isFinite(tgtLean)) tgtLean = 0;
        R.lean = (isFinite(R.lean) ? R.lean : 0) + (tgtLean - (isFinite(R.lean) ? R.lean : 0)) * Math.min(1, dt * 7);
        if (!isFinite(R.lean)) R.lean = 0;
        if (P.actor) { P.actor.rideLean = R.lean * 0.9; P.actor.ridePitch = P.bikePitch || 0; }
        if (R.riding.mesh) {
          // R96：车身压弯由世界空间转向角速度驱动（不再跟着「车头 vehYaw」走，避免车头提前拧过去、
          // 车身还朝旧方向滑出的甩尾感）；同时骑手 body 倾斜用同一份 R.lean。
          R.riding.mesh.rotation.z = R.lean;
          // R70：空格翘头——前轮抬起（近似绕后轮轴心转），松开弹性落地；保留怠速微颤
          var wp = P.bikePitch || 0;
          R.riding.mesh.rotation.x = -wp + Math.sin(performance.now() * 0.004) * 0.008;
          R.riding.mesh.position.y = -0.02 + Math.sin(wp) * 0.60;
          // R96：车身朝向与车头解耦——用 vehYaw 的「已对齐部分」做 mesh 朝向，
          // 让车体在急转时也只倾斜、不跟着瞬间掉头。
          R.riding.mesh.rotation.y = 0;
        }
        // R76：把立/前叉/前筐跟着 A/D 转，车轮按实际前进速度滚动
        var rig = R.riding.rig;
        if (rig) {
          // R96：车把转角只跟「当前实际转向输入」走（steerK 已经过平滑），
          // 不再和车体 lean 同相位放大；高速时把把角收一点，避免看着像整台车在拧。
          rig.steer = (rig.steer || 0) + ((P.steerK || 0) - (rig.steer || 0)) * Math.min(1, dt * 14);
          var _hf = Math.min(1, sp3 / 12);
          rig.front.rotation.y = -rig.steer * 0.40 * (1 - 0.35 * _hf);
          var vFwd = P.vx * Math.sin(P.vehYaw || 0) + P.vz * Math.cos(P.vehYaw || 0);
          rig.spin = (rig.spin || 0) + vFwd * dt / 0.27;
          rig.fw.rotation.x = rig.spin; rig.rw.rotation.x = rig.spin;
        }
        if (XF.ui && XF.ui.hud && XF.ui.hud.setRide) { try { XF.ui.hud.setRide(kmh, R.km); } catch (e) { } }
      }
    }
    if (!R.riding && R.hud) R.hud.style.display = 'none';
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { R.update(dt); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { R.update(dt); }); }, 0);
})();
