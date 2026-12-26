/* home_fx.js —— R75 小方家（栖霞 17 号）窗光氛围 + 全屋空调
 *   1) 任何时间/天气，各窗户处都有 3D 体积光柱（丁达尔）、窗框投在地上的光影斑块、光柱里漂浮的小灰尘；
 *   2) 全屋室内机（客厅/方佳房/小方房/爸妈房/书房/二楼小客厅）+ 室外机（后院/东墙/二楼支架）；
 *   3) 可交互的空调遥控器（客厅茶几 + 小方房墙面小书架），按 E 打开遥控面板控制全屋空调。
 * 说明：本文件在 home.init 末尾初始化，物体挂在独立 group('home_fx')，不参与 home_lot 的静态合并。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var FX = { ready: false, groups: [], winMats: [], acUnits: [], outUnits: [], u: 0 };
  XF.world.homeFx = FX;

  var HX = -560, HZ = 1000;
  function wy(y) {
    if (y <= 2.05) return y;
    if (y <= 3.3) return 2.05 + (y - 2.05) * 1.96;
    if (y <= 5.35) return 4.5 + (y - 3.3);
    if (y <= 7.05) return 6.55 + (y - 5.35) * (3.05 / 1.7);
    return y + 2.55;
  }
  function lin(hex) { var c = new THREE.Color(hex); c.convertSRGBToLinear(); c.__lin = true; return c; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function damp(a, b, k, dt) { return a + (b - a) * (1 - Math.exp(-k * dt)); }

  // ---------- 材质工具 ----------
  function std(c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.85 : r, metalness: m || 0 }); }

  // ---------- 光照纹理 ----------
  function makeBeamTex() {
    var c = document.createElement('canvas'); c.width = 64; c.height = 256;
    var x = c.getContext('2d');
    // 沿光柱：窗口端（canvas 底部 y=255 → uv v=0）最亮，远端（canvas 顶部 y=0 → v=1）淡出
    var g = x.createLinearGradient(0, 255, 0, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.72)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.38)');
    g.addColorStop(0.82, 'rgba(255,255,255,0.12)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 256);
    // 细小的空气浮尘条纹
    for (var i = 0; i < 34; i++) {
      var sx = Math.random() * 64, sw = 1 + Math.random() * 2.4, sy = 20 + Math.random() * 200;
      x.fillStyle = 'rgba(255,255,255,' + (0.05 + Math.random() * 0.10) + ')';
      x.fillRect(sx, sy, sw, 30 + Math.random() * 80);
    }
    // 横向柔和收边
    x.globalCompositeOperation = 'destination-in';
    var g2 = x.createLinearGradient(0, 0, 64, 0);
    g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.16, 'rgba(0,0,0,1)');
    g2.addColorStop(0.84, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g2; x.fillRect(0, 0, 64, 256);
    x.globalCompositeOperation = 'source-over';
    var t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  function makeSoftTex() {
    var c = document.createElement('canvas'); c.width = 64; c.height = 64;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  function makeDustTex() {
    var c = document.createElement('canvas'); c.width = 32; c.height = 32;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(16, 16, 0.5, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }
  function makePatchTex(win) {
    var S = 256, c = document.createElement('canvas'); c.width = S; c.height = S;
    var x = c.getContext('2d');
    x.clearRect(0, 0, S, S);
    var panes = win.panes;
    for (var i = 0; i < panes.length; i++) {
      var p = panes[i];
      var rx = p[0] * S, rw = (p[2] - p[0]) * S;
      var ry = (1 - p[3]) * S, rh = (p[3] - p[1]) * S;
      // 柔化窗框投影：用多层低透明度矩形叠出光斑边缘的柔和过渡
      for (var k = 0; k < 3; k++) {
        var pad = k * 3;
        x.fillStyle = 'rgba(255,255,255,' + (k === 0 ? 0.30 : 0.28) + ')';
        x.fillRect(rx - pad + 2, ry - pad + 2, Math.max(2, rw + pad * 2 - 4), Math.max(2, rh + pad * 2 - 4));
      }
      // 窗格中心更亮一点（像阳光穿过玻璃）
      var g = x.createLinearGradient(rx, ry, rx + rw, ry + rh);
      g.addColorStop(0, 'rgba(255,255,255,0.34)'); g.addColorStop(0.5, 'rgba(255,255,255,0.2)'); g.addColorStop(1, 'rgba(255,255,255,0.30)');
      x.fillStyle = g; x.fillRect(rx + 3, ry + 3, Math.max(2, rw - 6), Math.max(2, rh - 6));
    }
    // 四周整体淡出，避免光斑像贴上去的硬矩形
    x.globalCompositeOperation = 'destination-in';
    var gm = x.createLinearGradient(0, 0, 0, S);
    gm.addColorStop(0, 'rgba(0,0,0,0)'); gm.addColorStop(0.10, 'rgba(0,0,0,1)'); gm.addColorStop(0.90, 'rgba(0,0,0,1)'); gm.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gm; x.fillRect(0, 0, S, S);
    var gm2 = x.createLinearGradient(0, 0, S, 0);
    gm2.addColorStop(0, 'rgba(0,0,0,0)'); gm2.addColorStop(0.08, 'rgba(0,0,0,1)'); gm2.addColorStop(0.92, 'rgba(0,0,0,1)'); gm2.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gm2; x.fillRect(0, 0, S, S);
    x.globalCompositeOperation = 'source-over';
    var t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  function makePlaidTex() {
    var S = 128, c = document.createElement('canvas'); c.width = S; c.height = S;
    var x = c.getContext('2d');
    x.fillStyle = '#e8b64c'; x.fillRect(0, 0, S, S);
    x.fillStyle = 'rgba(255,240,200,0.55)';
    for (var i = 0; i < S; i += 32) { x.fillRect(i + 14, 0, 5, S); x.fillRect(0, i + 14, S, 5); }
    x.fillStyle = 'rgba(190,130,45,0.35)';
    for (var j = 0; j < S; j += 32) { x.fillRect(j + 4, 0, 3, S); x.fillRect(0, j + 4, S, 3); }
    // 小星星点点（呼应平安纹被子）
    x.fillStyle = 'rgba(255,248,225,0.9)';
    for (var sy = 10; sy < S; sy += 32) for (var sx = 10; sx < S; sx += 32) { x.beginPath(); x.arc(sx + 12, sy + 12, 2.5, 0, Math.PI * 2); x.fill(); }
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t;
  }

  // ---------- 窗户列表（世界坐标；local y 经 wy 映射）----------
  function defPanes(cols, rows, gap, splitV) {
    var out = [], i, k;
    gap = gap === undefined ? 0.028 : gap;
    for (k = 0; k < rows; k++) {
      var v0 = k / rows, v1 = (k + 1) / rows;
      if (splitV && rows === 2 && k === 0) { v0 = 0; v1 = splitV - 0.009; }
      if (splitV && rows === 2 && k === 1) { v0 = splitV + 0.009; v1 = 1; }
      for (i = 0; i < cols; i++) {
        out.push([i / cols + gap, v0 + (k === 0 && !splitV ? gap : 0.0), (i + 1) / cols - gap, v1 - (k === rows - 1 && !splitV ? gap : 0.0)]);
      }
    }
    return out;
  }
  var WINDOWS = [
    // 1F 客厅通后院大玻璃移门
    { id: 'lr_door', side: 's', x0: 8.60, x1: 13.20, y0: 0.05, y1: 2.46, floor: 0.03, cols: 2, rows: 1, depth: 9.3, power: 1.15 },
    // 1F 方佳房南窗
    { id: 'fangjia_s', side: 's', x0: -12.20, x1: -8.40, y0: 1.10, y1: 2.45, floor: 0.03, cols: 2, rows: 1, depth: 7.6, power: 1.0 },
    // 1F 游戏室南窗
    { id: 'game_s', side: 's', x0: -2.60, x1: 0.60, y0: 1.10, y1: 2.45, floor: 0.03, cols: 2, rows: 1, depth: 6.8, power: 1.0 },
    // 1F 厕所小窗
    { id: 'wc1_s', side: 's', x0: 3.90, x1: 5.10, y0: 1.60, y1: 2.35, floor: 0.03, cols: 1, rows: 1, depth: 4.0, power: 0.75 },
    // 1F 厨房北窗
    { id: 'kitchen_n', side: 'n', x0: 5.80, x1: 9.60, y0: 1.10, y1: 2.45, floor: 0.03, cols: 2, rows: 1, depth: 7.0, power: 0.95 },
    // 1F 厨房东窗
    { id: 'kitchen_e', side: 'e', x0: -8.20, x1: -5.40, y0: 1.20, y1: 2.45, floor: 0.03, cols: 2, rows: 1, depth: 5.4, power: 0.9 },
    // 1F 餐厅东窗
    { id: 'dining_e', side: 'e', x0: 0.60, x1: 4.20, y0: 1.00, y1: 2.45, floor: 0.03, cols: 2, rows: 1, depth: 6.0, power: 1.0 },
    // 1F 方佳房西窗
    { id: 'fangjia_w', side: 'w', x0: 3.20, x1: 7.20, y0: 1.10, y1: 2.45, floor: 0.03, cols: 2, rows: 1, depth: 7.0, power: 0.95 },
    // 2F 小方 & 方琪房南侧整面落地窗（重点：清晨光栅 + 光斑）
    { id: 'kids_s', side: 's', x0: -8.00, x1: -3.00, y0: 3.42, y1: 6.46, floor: 4.5, cols: 3, rows: 2, splitV: 0.408, gap: 0.012, depth: 8.8, power: 1.45, hero: true },
    // 2F 爸妈房北窗
    { id: 'parents_n', side: 'n', x0: 0.42, x1: 3.18, y0: 3.97, y1: 5.63, floor: 4.5, cols: 2, rows: 1, depth: 7.4, power: 1.0 },
    // 2F 小客厅南窗
    { id: 'lounge_s', side: 's', x0: -13.83, x1: -11.97, y0: 4.42, y1: 5.98, floor: 4.5, cols: 1, rows: 1, depth: 6.6, power: 0.95 },
    // 2F 书房南窗
    { id: 'study_s', side: 's', x0: 9.62, x1: 12.38, y0: 4.22, y1: 5.98, floor: 4.5, cols: 2, rows: 1, depth: 7.0, power: 1.0 },
    // 2F 书房东窗
    { id: 'study_e', side: 'e', x0: -0.48, x1: 1.48, y0: 3.99, y1: 5.71, floor: 4.5, cols: 1, rows: 1, depth: 6.6, power: 0.9 },
    // 2F 小客厅西窗
    { id: 'lounge_w', side: 'w', x0: 3.12, x1: 5.68, y0: 3.99, y1: 5.71, floor: 4.5, cols: 1, rows: 1, depth: 6.4, power: 0.9 }
  ];

  // ---------- 光柱 & 光斑 ----------
  function buildWindowFx(root, win, mats) {
    var isX = (win.side === 'e' || win.side === 'w');
    var wx0, wx1, wz0, wz1;
    if (isX) {
      wx0 = HX + (win.side === 'e' ? 14.86 : -14.86); wx1 = wx0;
      wz0 = HZ + win.x0; wz1 = HZ + win.x1;
    } else {
      wx0 = HX + win.x0; wx1 = HX + win.x1;
      wz0 = HZ + (win.side === 's' ? 9.74 : -9.74); wz1 = wz0;
    }
    var yb = wy(win.y0), yt = wy(win.y1);
    var c = new THREE.Vector3((wx0 + wx1) / 2, (yb + yt) / 2, (wz0 + wz1) / 2);
    var N = win.side === 's' ? new THREE.Vector3(0, 0, 1) : win.side === 'n' ? new THREE.Vector3(0, 0, -1)
      : win.side === 'e' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-1, 0, 0);
    var inward = N.clone().negate();
    var U = isX ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    var V = new THREE.Vector3(0, 1, 0);
    var w = Math.abs(wx1 - wx0), h = yt - yb;
    win._N = N; win._inward = inward; win._U = U; win._V = V; win._c = c; win._w = w; win._h = h;
    // 光斑窗格
    win.panes = defPanes(win.cols || 1, win.rows || 1, win.gap, win.splitV);
  }
  function windowDirection(win, out) {
    var sd = (window.XF.sky && XF.sky.state && XF.sky.state.sunDir) || { x: 0.4, y: 0.7, z: 0.3 };
    var N = win._N;
    var direct = sd.y > 0.05 && (sd.x * N.x + sd.z * N.z) > 0.04;
    if (direct) out.set(-sd.x, -sd.y, -sd.z);
    else out.set(win._inward.x * 0.80, -0.62, win._inward.z * 0.80);
    out.normalize();
    // 光柱最低下倾角，保证能打到地面形成光斑
    if (out.y > -0.42) { out.y = -0.42; out.normalize(); }
    // 朝室内方向别太贴墙
    var din = out.x * win._inward.x + out.z * win._inward.z;
    if (din < 0.35) {
      out.x = win._inward.x * 0.42 + out.x * 0.35; out.z = win._inward.z * 0.42 + out.z * 0.35; out.y = -0.55; out.normalize();
    }
    return out;
  }
  function buildWindowMeshes(root, win, tex) {
    var shot = new THREE.Group(); shot.name = 'lightshaft_' + win.id; root.add(shot);
    var origin = win._c.clone().addScaledVector(win._N, 0.02);
    var mat = new THREE.MeshBasicMaterial({
      map: tex.beam, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide, toneMapped: false, fog: false
    });
    mat.color = lin(0xfff0d0);
    var sheets = [];
    function sheet(across, offVec, width) {
      var g = new THREE.PlaneGeometry(width, 1);
      var m = new THREE.Mesh(g, mat);
      m.renderOrder = 6; m.frustumCulled = false;
      m.userData.noMerge = true;
      shot.add(m);
      // offVec 用窗的 U/V 轴分量 + 上下/左右类别记号
      sheets.push({ mesh: m, across: across, off: offVec });
      return m;
    }
    var U = win._U, V = win._V;
    // 四面光幕（上下按窗高偏移 + 左右按窗宽偏移），逐帧按太阳方向重排
    sheet(U, { u: 0, v: win._h * 0.30 }, win._w * 0.98);
    sheet(U, { u: 0, v: -win._h * 0.30 }, win._w * 0.98);
    sheet(V, { u: win._w * 0.30, v: 0 }, win._h * 0.98);
    sheet(V, { u: -win._w * 0.30, v: 0 }, win._h * 0.98);
    // 窗口处的柔光晕（贴在窗洞内侧，不随光向变化；独立低透明度材质，避免叠加过曝）
    var gmat = mat.clone(); gmat.opacity = 0.18;
    var glow = new THREE.Mesh(new THREE.PlaneGeometry(win._w * 1.35, win._h * 1.35), gmat);
    glow.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(U, V, win._N));
    glow.position.copy(origin).addScaledVector(win._N, -0.02);
    glow.renderOrder = 5; glow.frustumCulled = false; shot.add(glow);
    // 地面光斑（窗格投影，四角逐帧按太阳方向投射到地面）
    var pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3));
    pg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    pg.setIndex([0, 1, 2, 0, 2, 3]);
    pg.computeVertexNormals();
    var pmat = new THREE.MeshBasicMaterial({
      map: makePatchTex(win), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide, toneMapped: false, fog: false
    });
    pmat.color = lin(0xfff0d0);
    var patch = new THREE.Mesh(pg, pmat);
    patch.renderOrder = 4; patch.frustumCulled = false; patch.userData.noMerge = true;
    shot.add(patch);
    win._fx = { mat: mat, gmat: gmat, pmat: pmat, sheets: sheets, pg: pg, D: new THREE.Vector3(0, -1, 0), L: 3, origin: origin, glow: glow, patch: patch };
    FX.winMats.push(win);
    layoutWindow(win);
  }
  // 按当前太阳方向重排一扇窗的光柱与地面光斑
  function layoutWindow(win) {
    var f = win._fx; if (!f) return;
    var D = f.D; windowDirection(win, D);
    var yb = win._c.y - win._h / 2, yt = win._c.y + win._h / 2;
    var tTop = (win._c.y + win._h / 2 - win.floor) / (-D.y);
    var L = clamp(tTop, 2.2, win.depth);
    f.L = L;
    for (var i = 0; i < f.sheets.length; i++) {
      var sh = f.sheets[i], m = sh.mesh;
      var across = sh.across;
      var zAxis = across.clone().cross(D).normalize();
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, D, zAxis));
      m.position.copy(f.origin)
        .addScaledVector(win._U, sh.off.u).addScaledVector(win._V, sh.off.v)
        .addScaledVector(D, L / 2);
      m.scale.y = L;
    }
    // 投影四角到地面
    var py = win.floor + (win.floor > 2 ? 0.105 : 0.055);
    function proj(px, py0, pz) {
      var t = clamp((py0 - (win.floor + 0.01)) / (-D.y), 0.2, win.depth + 1.5);
      return [px + D.x * t, py, pz + D.z * t];
    }
    var hw = win._w / 2, ux = win._U.x * hw, uz = win._U.z * hw;
    var o = f.origin;
    var bl = proj(o.x - ux, yb, o.z - uz), br = proj(o.x + ux, yb, o.z + uz);
    var tr = proj(o.x + ux, yt, o.z + uz), tl = proj(o.x - ux, yt, o.z - uz);
    var arr = f.pg.attributes.position.array;
    arr[0] = bl[0]; arr[1] = bl[1]; arr[2] = bl[2];
    arr[3] = br[0]; arr[4] = br[1]; arr[5] = br[2];
    arr[6] = tr[0]; arr[7] = tr[1]; arr[8] = tr[2];
    arr[9] = tl[0]; arr[10] = tl[1]; arr[11] = tl[2];
    f.pg.attributes.position.needsUpdate = true;
    f.pg.computeBoundingSphere();
  }
  // ---------- 漂浮灰尘（所有光柱共用一套 Points）----------
  function buildDust(root, rngSeed) {
    var seed = rngSeed || 20261225;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    var base = [], phases = [], speeds = [];
    for (var wi = 0; wi < FX.windows.length; wi++) {
      var win = FX.windows[wi];
      if (!win._fx) continue;
      var area = win._w * win._h;
      var count = Math.round(clamp(area * (win.hero ? 26 : 14), 14, win.hero ? 130 : 64));
      var f = win._fx;
      for (var i = 0; i < count; i++) {
        var t = 0.06 + rnd() * 0.88;
        var u = (rnd() - 0.5) * 0.86;
        var v = (rnd() - 0.5) * 0.86;
        var p = f.origin.clone().addScaledVector(f.D, f.L * t)
          .addScaledVector(win._U, u * win._w).addScaledVector(win._V, v * win._h);
        base.push(p.x, p.y, p.z);
        phases.push(rnd() * Math.PI * 2, rnd() * Math.PI * 2, 0.4 + rnd() * 0.9);
        speeds.push(0.6 + rnd() * 0.9);
      }
    }
    var n = base.length / 3;
    if (!n) return;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(base.slice(), 3));
    var mat = new THREE.PointsMaterial({
      map: makeDustTex(), size: 0.052, sizeAttenuation: true, transparent: true, opacity: 0.8,
      depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff1d6, toneMapped: false, fog: false
    });
    mat.color = lin(0xfff1d6);
    var pts = new THREE.Points(geo, mat);
    pts.name = 'home_dust'; pts.frustumCulled = false; pts.renderOrder = 7; pts.userData.noMerge = true;
    root.add(pts);
    FX.dust = { pts: pts, geo: geo, mat: mat, base: base, phases: phases, speeds: speeds, n: n };
  }
  function updateDust(dt, t) {
    var D = FX.dust; if (!D) return;
    var arr = D.geo.attributes.position.array, b = D.base, ph = D.phases, sp = D.speeds;
    for (var i = 0; i < D.n; i++) {
      var i3 = i * 3, p0 = ph[i * 3], p1 = ph[i * 3 + 1], s = sp[i];
      arr[i3] = b[i3] + Math.sin(t * 0.33 * s + p0) * 0.20 + Math.sin(t * 0.13 + p1) * 0.10;
      arr[i3 + 1] = b[i3 + 1] + Math.sin(t * 0.26 * s + p1) * 0.15 + Math.sin(t * 0.47 + p0) * 0.05;
      arr[i3 + 2] = b[i3 + 2] + Math.cos(t * 0.29 * s + p0) * 0.18 + Math.cos(t * 0.11 + p1) * 0.08;
    }
    D.geo.attributes.position.needsUpdate = true;
  }

  // ---------- 空调 3D 模型 ----------
  var AC_MATS = null;
  function acMats() {
    if (AC_MATS) return AC_MATS;
    AC_MATS = {
      shell: std(0xe4ebef, 0.45), shell2: std(0xf1f5f7, 0.3), trim: std(0xaebbc2, 0.5),
      dark: std(0x283136, 0.62), louver: std(0xe4eaee, 0.44), cream: std(0xe8e4d8, 0.72),
      pipe: std(0xdadbd6, 0.8), metal: std(0x9ba5ab, 0.35, 0.55), pad: std(0x9a9f9f, 0.9),
      fan: std(0x4a555c, 0.5), badge: std(0x8fb8cc, 0.4)
    };
    AC_MATS.led = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x6fffe0), toneMapped: false });
    AC_MATS.led.color.__lin = true;
    return AC_MATS;
  }
  function buildIndoorAC(root, faceX, faceY, faceZ, rotY, roomName) {
    var M = acMats();
    var g = new THREE.Group(); g.name = 'ac_' + roomName;
    g.position.set(faceX, faceY, faceZ); g.rotation.y = rotY;
    function bx(w, h, d, x, y, z, mat, cast) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = cast !== false; m.receiveShadow = true; g.add(m); return m;
    }
    // 主体（背面贴墙，前方朝 +z）
    bx(0.98, 0.30, 0.21, 0, 0, 0.105, M.shell);
    bx(0.94, 0.265, 0.025, 0, 0.004, 0.222, M.shell2);
    // 顶部进风格栅
    bx(0.82, 0.012, 0.11, 0, 0.153, 0.11, M.trim, false);
    // 下方出风口 + 导风板
    bx(0.86, 0.072, 0.02, 0, -0.098, 0.224, M.dark, false);
    var lv = new THREE.Group(); lv.position.set(0, -0.066, 0.226); g.add(lv);
    var flap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.095, 0.016), M.louver);
    flap.position.set(0, -0.046, 0.012); flap.castShadow = true; lv.add(flap);
    var flap2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.018, 0.01), M.shell2);
    flap2.position.set(0, -0.012, 0.017); lv.add(flap2);
    lv.rotation.x = 0.12;
    // 右侧显示条 + 指示灯
    bx(0.11, 0.042, 0.012, 0.395, 0.06, 0.238, M.dark, false);
    var led = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.012), M.led);
    led.position.set(0.36, 0.06, 0.246); g.add(led);
    // 品牌小标
    bx(0.07, 0.014, 0.006, -0.40, -0.045, 0.237, M.badge, false);
    // 左侧冷媒管护套（沿墙向上）+ 排水软管
    bx(0.075, 0.085, 0.10, 0.54, 0.05, 0.06, M.cream);
    bx(0.06, 0.85, 0.055, 0.54, 0.50, 0.035, M.cream);
    var drain = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.55, 6), M.pipe);
    drain.position.set(-0.51, -0.22, 0.04); g.add(drain);
    // 出风气流（开机时显示）
    var flowMat = FX.flowMat;
    var flowGrp = new THREE.Group(); flowGrp.position.set(0, -0.10, 0.24); g.add(flowGrp);
    var fD = new THREE.Vector3(0, -0.62, 0.78).normalize();
    [[-0.24, 0.4], [0.24, 0.4]].forEach(function (q) {
      var fg = new THREE.PlaneGeometry(0.5, 1.9);
      var fm = new THREE.Mesh(fg, flowMat);
      var fU = new THREE.Vector3(1, 0, 0), fV = new THREE.Vector3(0, 1, 0);
      var Z = fU.clone().cross(fD).normalize();
      fm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fU, fD, Z));
      fm.position.set(q[0], 0, 0).addScaledVector(fD, 0.95);
      fm.renderOrder = 7; fm.userData.noMerge = true; flowGrp.add(fm);
    });
    flowGrp.visible = false;
    root.add(g);
    var unit = { g: g, lv: lv, led: led, flow: flowGrp, room: roomName, open: 0 };
    FX.acUnits.push(unit);
    return unit;
  }
  function buildOutdoorAC(root, x, y, z, rotY, wallMount) {
    var M = acMats();
    var g = new THREE.Group(); g.name = 'ac_outdoor';
    g.position.set(x, y, z); g.rotation.y = rotY;
    function bx(w, h, d, px, py, pz, mat, cast) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(px, py, pz); m.castShadow = cast !== false; m.receiveShadow = true; g.add(m); return m;
    }
    // 底部在 y=0
    bx(0.96, 0.66, 0.34, 0, 0.36, 0.17, M.shell);
    bx(0.90, 0.60, 0.02, 0, 0.36, 0.345, M.shell2);
    // 前面风扇罩 + 旋转扇叶
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.02, 22), M.dark);
    hub.rotation.x = Math.PI / 2; hub.position.set(-0.10, 0.36, 0.355); g.add(hub);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.018, 8, 26), M.metal);
    ring.position.set(-0.10, 0.36, 0.365); g.add(ring);
    var fan = new THREE.Group(); fan.position.set(-0.10, 0.36, 0.356); g.add(fan);
    for (var i = 0; i < 3; i++) {
      var bl = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.21, 0.012), M.fan);
      bl.position.y = 0.105; bl.rotation.z = 0.35;
      var wrap = new THREE.Group(); wrap.rotation.z = i * Math.PI * 2 / 3; wrap.add(bl); fan.add(wrap);
    }
    // 右侧散热格栅
    for (var k = 0; k < 5; k++) bx(0.22, 0.025, 0.02, 0.31, 0.17 + k * 0.09, 0.35, M.dark, false);
    // 支脚 / 墙架
    bx(0.12, 0.08, 0.36, -0.32, 0.0, 0.18, M.metal);
    bx(0.12, 0.08, 0.36, 0.32, 0.0, 0.18, M.metal);
    if (wallMount) {
      bx(0.06, 0.05, 0.44, -0.32, -0.05, 0.22, M.metal);
      bx(0.06, 0.05, 0.44, 0.32, -0.05, 0.22, M.metal);
      var br1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), M.metal);
      br1.position.set(-0.32, -0.26, 0.04); br1.rotation.x = 0.75; g.add(br1);
      var br2 = br1.clone(); br2.position.x = 0.32; g.add(br2);
      bx(0.06, 0.42, 0.06, -0.32, -0.26, 0.04, M.metal);
    } else {
      bx(1.06, 0.06, 0.44, 0, -0.07, 0.17, M.pad);
    }
    // 冷媒管
    bx(0.07, 0.07, 0.45, -0.38, 0.30, 0.10, M.cream);
    root.add(g);
    FX.outUnits.push({ g: g, fan: fan });
    return g;
  }
  function buildRemote(root, x, y, z, rotY) {
    var g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY || 0;
    var M = acMats();
    var shell = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.028, 0.062), M.shell2); shell.position.y = 0.014; shell.castShadow = true; g.add(shell);
    var lcdMat = new THREE.MeshBasicMaterial({ color: 0x9fd6cc, toneMapped: false }); lcdMat.color.__lin = true;
    var lcd = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.006, 0.034), lcdMat); lcd.position.set(-0.025, 0.031, 0); g.add(lcd);
    var b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 10), new THREE.MeshBasicMaterial({ color: 0xd9584c }));
    b1.position.set(0.048, 0.031, 0.013); g.add(b1);
    var b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.008, 10), new THREE.MeshBasicMaterial({ color: 0x4d86c8 }));
    b2.position.set(0.048, 0.031, -0.013); g.add(b2);
    var b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 10), std(0xd6dcdf, 0.5));
    b3.position.set(0.070, 0.031, 0); g.add(b3);
    root.add(g); return g;
  }

  // ---------- 空调状态 + 遥控面板 ----------
  var AC = { on: false, temp: 26, mode: 'cool', fan: 'auto', swing: true };
  FX.ac = AC;
  FX.MODES = { cool: '制冷', heat: '制热', fan: '送风' };
  FX.FANS = { auto: '自动风', high: '高风', mid: '中风', low: '低风' };
  function acStore() {
    if (!XF.game || !XF.game.state) return;
    if (!XF.game.state.ac) XF.game.state.ac = {};
    XF.game.state.ac = { on: AC.on, temp: AC.temp, mode: AC.mode, fan: AC.fan, swing: AC.swing };
  }
  function acLoad() {
    var s = XF.game && XF.game.state && XF.game.state.ac;
    if (!s) return;
    AC.on = !!s.on; AC.temp = s.temp || 26; AC.mode = FX.MODES[s.mode] ? s.mode : 'cool';
    AC.fan = FX.FANS[s.fan] ? s.fan : 'auto'; AC.swing = s.swing !== false;
  }
  function toast(t) { if (XF.ui && XF.ui.hud) XF.ui.hud.toast(t); }
  function sfx(n) { if (XF.audio && XF.audio.ready && XF.audio.sfx) { try { XF.audio.sfx(n); } catch (e) { } } }
  function applyAc(playSfx, changedBy) {
    acStore();
    var ledCol = AC.mode === 'cool' ? 0x6fffe0 : AC.mode === 'heat' ? 0xffb066 : 0x8df0a0;
    var mc = acMats();
    mc.led.color.setHex(ledCol); mc.led.color.__lin = true;
    for (var i = 0; i < FX.acUnits.length; i++) FX.acUnits[i].led.visible = AC.on;
    if (FX.flowMat) {
      var fc = AC.mode === 'cool' ? 0xa8dcff : AC.mode === 'heat' ? 0xffc48a : 0xdcebf2;
      FX.flowMat.color.copy(lin(fc));
    }
    FX._fanSpeed = AC.fan === 'high' ? 1.5 : AC.fan === 'low' ? 0.55 : 1.0;
    if (FX.panel) renderAcPanel();
    if (playSfx) sfx(AC.on ? 'acOn' : 'acOff');
  }
  function acToggle(on) {
    var was = AC.on;
    AC.on = on === undefined ? !AC.on : !!on;
    if (!was && AC.on) toast('空调已开启 · ' + AC.temp + '℃ ' + FX.MODES[AC.mode]);
    else if (was && !AC.on) toast('空调已关闭');
    applyAc(true);
  }
  function acStep(d) {
    if (!AC.on) acToggle(true);
    AC.temp = clamp(AC.temp + d, 16, 30);
    sfx('pluck'); applyAc(false);
    toast('空调温度 · ' + AC.temp + '℃ ' + FX.MODES[AC.mode]);
  }
  function acCycleMode() {
    if (!AC.on) acToggle(true);
    var order = ['cool', 'heat', 'fan'];
    AC.mode = order[(order.indexOf(AC.mode) + 1) % order.length];
    sfx('pluck'); applyAc(false);
    toast('空调模式 · ' + FX.MODES[AC.mode]);
  }
  function acCycleFan() {
    if (!AC.on) acToggle(true);
    var order = ['auto', 'high', 'mid', 'low'];
    AC.fan = order[(order.indexOf(AC.fan) + 1) % order.length];
    sfx('pluck'); applyAc(false);
    toast('空调风速 · ' + FX.FANS[AC.fan]);
  }
  function renderAcPanel() {
    var p = FX.panel; if (!p) return;
    var lcd = p.querySelector('#acLcd');
    if (lcd) {
      lcd.innerHTML =
        '<div class="ac-lcd-top"><span>' + (AC.on ? '❄ 运行中' : '待机') + '</span><span>' + FX.MODES[AC.mode] + '</span><span>' + FX.FANS[AC.fan] + '</span></div>' +
        '<div class="ac-lcd-temp">' + (AC.on ? AC.temp : '--') + '<small>℃</small></div>' +
        '<div class="ac-lcd-foot">全屋 ' + FX.acUnits.length + ' 台室内机 · ' + (AC.on ? '送风中' : '按电源开机') + '</div>';
    }
    var pb = p.querySelector('#acPower');
    if (pb) pb.classList.toggle('on', AC.on);
    var mb = p.querySelector('#acModeBtn'); if (mb) mb.textContent = FX.MODES[AC.mode];
    var fb = p.querySelector('#acFanBtn'); if (fb) fb.textContent = FX.FANS[AC.fan];
    var sw = p.querySelector('#acSwingBtn'); if (sw) sw.classList.toggle('on', AC.swing);
  }
  function buildAcPanel() {
    if (FX.panel) return;
    var ui = document.getElementById('ui') || document.body;
    var p = document.createElement('div');
    p.id = 'acPanel';
    p.innerHTML =
      '<div class="ac-body">' +
      '  <div class="ac-head"><b>方岛空调 · 全屋遥控器</b><button id="acClose" class="ac-x">×</button></div>' +
      '  <div id="acLcd" class="ac-lcd"></div>' +
      '  <div class="ac-grid">' +
      '    <button id="acTempDown" class="ac-key ac-temp">温度 −</button>' +
      '    <button id="acPower" class="ac-key ac-power"><span class="ac-p-ico">⏻</span><span>电源</span></button>' +
      '    <button id="acTempUp" class="ac-key ac-temp">温度 ＋</button>' +
      '  </div>' +
      '  <div class="ac-row">' +
      '    <button id="acModeBtn" class="ac-key">制冷</button>' +
      '    <button id="acFanBtn" class="ac-key">自动风</button>' +
      '    <button id="acSwingBtn" class="ac-key on">扫风</button>' +
      '  </div>' +
      '  <div class="ac-tip">室内机、室外机与遥控器状态实时同步 · 按 E / Esc 收起遥控器</div>' +
      '</div>';
    ui.appendChild(p);
    FX.panel = p;
    XF.ui.ac = { vis: false, panel: p, open: function () { openAcPanel(); }, close: function () { closeAcPanel(); } };
    p.addEventListener('click', function (e) { e.stopPropagation(); });
    p.querySelector('#acClose').addEventListener('click', function () { closeAcPanel(); });
    p.querySelector('#acPower').addEventListener('click', function () { acToggle(); });
    p.querySelector('#acTempUp').addEventListener('click', function () { acStep(1); });
    p.querySelector('#acTempDown').addEventListener('click', function () { acStep(-1); });
    p.querySelector('#acModeBtn').addEventListener('click', function () { acCycleMode(); });
    p.querySelector('#acFanBtn').addEventListener('click', function () { acCycleFan(); });
    p.querySelector('#acSwingBtn').addEventListener('click', function () {
      AC.swing = !AC.swing; sfx('pluck'); applyAc(false); toast('空调扫风 · ' + (AC.swing ? '开启' : '关闭'));
    });
    window.addEventListener('keydown', function (e) {
      if (!FX.panelOpen) return;
      if (e.code === 'Escape' || e.code === 'KeyE') {
        e.preventDefault(); e.stopPropagation();
        closeAcPanel();
        if (XF.input && XF.input.flush) XF.input.flush();
      }
    }, true);
  }
  function openAcPanel() {
    buildAcPanel();
    FX.panelOpen = true;
    FX.panel.classList.add('on');
    if (XF.ui.ac) XF.ui.ac.vis = true;
    if (XF.input && XF.input.releaseLock) { try { XF.input.releaseLock(); } catch (e) { } }
    renderAcPanel();
  }
  function closeAcPanel() {
    if (!FX.panel) return;
    FX.panelOpen = false;
    FX.panel.classList.remove('on');
    if (XF.ui.ac) XF.ui.ac.vis = false;
  }
  FX.openPanel = openAcPanel;
  FX.closePanel = closeAcPanel;

  // ---------- 初始化 ----------
  FX.init = function (scene) {
    if (FX.ready || !scene) return;
    FX.ready = true;
    var root = new THREE.Group(); root.name = 'home_fx'; scene.add(root); FX.root = root;

    // 共享气流材质（开机时显示柔和的冷/暖风）
    FX.flowMat = new THREE.MeshBasicMaterial({
      map: makeBeamTex(), transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide, toneMapped: false, fog: false
    });
    FX.flowMat.color = lin(0xa8dcff);

    // 初始化窗光
    FX.windows = [];
    var beamTex = makeBeamTex();
    for (var i = 0; i < WINDOWS.length; i++) {
      var w = WINDOWS[i];
      buildWindowFx(root, w, { beam: beamTex });
      buildWindowMeshes(root, w, { beam: beamTex });
      FX.windows.push(w);
    }
    buildDust(root);

    // ---------- 全屋空调室内机（贴墙安装，背面贴墙，面向室内）----------
    // 客厅东墙（面向西）
    buildIndoorAC(root, HX + 14.74, 2.40, HZ + 7.40, -Math.PI / 2, 'living');
    // 方佳房北墙（面向南）
    buildIndoorAC(root, HX - 7.20, 2.38, HZ + 1.86, 0, 'fangjia');
    // 小方 & 方琪房：西墙书架上方（面向东）
    buildIndoorAC(root, HX - 11.07, wy(5.95), HZ + 7.55, Math.PI / 2, 'kids');
    // 爸妈房：西墙（面向东）
    buildIndoorAC(root, HX - 4.37, wy(5.85), HZ - 5.60, Math.PI / 2, 'parents');
    // 书房：北墙（面向南）
    buildIndoorAC(root, HX + 11.00, wy(5.90), HZ - 9.63, 0, 'study');
    // 二楼小客厅：西墙（面向东）
    buildIndoorAC(root, HX - 14.74, wy(5.95), HZ + 7.40, Math.PI / 2, 'lounge');

    // ---------- 室外机（后院地面一台、东侧墙两台含支架）----------
    buildOutdoorAC(root, HX + 13.95, 0.14, HZ + 10.55, 0, false);
    buildOutdoorAC(root, HX + 15.32, 0.14, HZ + 7.40, Math.PI / 2, false);
    buildOutdoorAC(root, HX + 15.28, wy(4.10), HZ + 8.55, Math.PI / 2, true);

    // 室外冷媒管护套（东墙从 1F 室外机往上到 2F，贴墙走线）
    var pipeMat = acMats().cream;
    function pipeBox(w, h, d, lx, ly, lz) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pipeMat);
      m.position.set(HX + lx, ly, HZ + lz); m.castShadow = false; root.add(m); return m;
    }
    pipeBox(0.08, 2.7, 0.07, 15.36, 1.55, 7.85);
    pipeBox(0.08, 0.08, 0.55, 15.36, 2.86, 7.60);
    pipeBox(0.08, 2.2, 0.07, 15.36, 3.95, 8.55);
    pipeBox(0.08, 0.07, 0.95, 15.36, 5.30, 8.10);

    // ---------- 遥控器（客厅茶几 / 小方房墙面小书架）----------
    buildRemote(root, HX + 10.72, 0.445, HZ - 0.78, 0.35);
    buildRemote(root, HX - 10.78, wy(4.88), HZ + 6.17, -0.25);

    // ---------- 睡觉盖的被子（躺下时显示；盖住身体、露出小方脸）----------
    (function () {
      var plaid = new THREE.MeshStandardMaterial({ map: makePlaidTex(), color: 0xffffff, roughness: 0.93 });
      var bg = new THREE.Group(); bg.name = 'bed_blanket'; bg.visible = false;
      // 上铺床面世界 y≈6.48，被子鼓起盖住身体（身体顶面≈7.36），头/眼睛一侧（北端 z≈1003.7~1003.95）露在外面
      var top = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.11, 1.52), plaid);
      top.position.set(HX - 1.22, 7.30, HZ + 5.06); top.castShadow = false; top.receiveShadow = true; bg.add(top);
      var drapeW = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.58, 1.50), plaid);
      drapeW.position.set(HX - 2.01, 7.02, HZ + 5.06); drapeW.castShadow = false; bg.add(drapeW);
      var drapeE = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.58, 1.50), plaid);
      drapeE.position.set(HX - 0.43, 7.02, HZ + 5.06); drapeE.castShadow = false; bg.add(drapeE);
      var drapeS = new THREE.Mesh(new THREE.BoxGeometry(1.60, 0.48, 0.07), plaid);
      drapeS.position.set(HX - 1.22, 7.08, HZ + 5.80); drapeS.castShadow = false; bg.add(drapeS);
      var fold = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.15, 0.20), plaid);
      fold.position.set(HX - 1.22, 7.34, HZ + 4.32); bg.add(fold);
      root.add(bg);
      FX.blanket = bg;
    })();

    // ---------- 交互点：空调遥控器（打开遥控面板）----------
    var G = XF.game;
    function acAction() { openAcPanel(); }
    if (G && G.registerInteractable) {
      if (!G.getInteractable('home_ac_remote_lr')) {
        G.registerInteractable({
          id: 'home_ac_remote_lr', x: HX + 10.72, z: HZ - 0.78, y: 1.0, r: 2.0,
          label: '拿起客厅茶几上的空调遥控器', action: acAction
        });
      }
      if (!G.getInteractable('home_ac_remote_room')) {
        G.registerInteractable({
          id: 'home_ac_remote_room', x: HX - 10.55, z: HZ + 6.17, y: 5.4, r: 1.8,
          label: '拿起小方房的空调遥控器', action: acAction
        });
      }
    }

    acLoad();
    applyAc(false);
    FX.col = { beam: lin(0xfff0d0), patch: lin(0xfff0d0), dust: lin(0xfff1d6) };
  };

  FX.bedBlanket = function (on) { if (FX.blanket) FX.blanket.visible = !!on; };

  // ---------- 每帧更新 ----------
  FX.update = function (dt) {
    if (!FX.ready) return;
    dt = dt || 0.016;
    FX.u += dt;
    var t = FX.u, st = (window.XF.sky && XF.sky.state) || { day: 1, night: 0, dusk: 0 };
    var clk = XF.clock || { minutes: 720, rain: 0, cloud: 0.25, storm: 0, fog: 0 };
    var day = st.day === undefined ? 1 : st.day;
    var night = st.night === undefined ? (1 - day) : st.night;
    var dusk = st.dusk || 0;
    var mins = clk.minutes || 720;
    var rise = (mins > 310 && mins < 445) ? Math.sin((mins - 310) / 135 * Math.PI) : 0;
    var set = (mins > 1020 && mins < 1180) ? Math.sin((mins - 1020) / 160 * Math.PI) : 0;
    var golden = Math.max(rise, set);
    var wet = clamp((clk.rain || 0) * 0.9 + (clk.storm || 0) * 0.6 + (clk.fog || 0) * 0.4, 0, 1);
    var overcast = clamp((clk.cloud || 0) * 0.55 + wet * 0.55, 0, 1);

    // 让光柱/光斑跟随太阳方位（每 0.15s 重排一次，足够平滑且几乎零开销）
    FX._layT = (FX._layT || 0) + dt;
    if (FX._layT > 0.15) {
      FX._layT = 0;
      for (var li = 0; li < FX.windows.length; li++) {
        try { layoutWindow(FX.windows[li]); } catch (eL) { }
      }
    }

    // 颜色：白天暖白 → 日出日落金橙 → 夜晚冷月光 → 阴雨灰白
    var cDay = FX._cDay || (FX._cDay = lin(0xffd894));
    var cGold = FX._cGold || (FX._cGold = lin(0xffa256));
    var cNight = FX._cNight || (FX._cNight = lin(0x86aaff));
    var cGrey = FX._cGrey || (FX._cGrey = lin(0xcdd8e4));
    var col = FX._tmpCol || (FX._tmpCol = new THREE.Color());
    col.copy(cNight).lerp(cDay, clamp(day * 1.05, 0, 1));
    if (golden > 0.02) col.lerp(cGold, clamp(golden * 0.85, 0, 0.85));
    if (overcast > 0.02) col.lerp(cGrey, clamp(overcast * 0.6, 0, 0.6));
    // 任何时间/天气都保证有明显光柱：基础强度 0.75~1.0，阴雨/夜晚只轻微减弱
    var sunVis = st.sunVis === undefined ? 1 : st.sunVis;
    var strength = clamp(0.62 + 0.38 * day, 0.62, 1.0) * (1 - wet * 0.22) * (0.82 + 0.18 * Math.min(1, sunVis + 0.45));
    var pulse = 1 + Math.sin(t * 0.55) * 0.035;
    var beamAlpha = clamp(0.13 * strength * pulse, 0.06, 0.16);
    var glowAlpha = clamp(0.15 * strength, 0.07, 0.18);
    var patchAlpha = clamp(0.36 * strength, 0.2, 0.42);
    var dustAlpha = clamp(0.78 * (0.72 + 0.28 * strength), 0.5, 0.9);

    for (var i = 0; i < FX.windows.length; i++) {
      var w = FX.windows[i]; if (!w._fx) continue;
      var pw = w.power || 1;
      w._fx.mat.color.copy(col); w._fx.mat.opacity = beamAlpha * pw;
      if (w._fx.gmat) { w._fx.gmat.color.copy(col); w._fx.gmat.opacity = glowAlpha * pw; }
      w._fx.pmat.color.copy(col); w._fx.pmat.opacity = patchAlpha * pw;
    }
    if (FX.dust) {
      FX.dust.mat.color.copy(col).lerp(FX._cDay, 0.25);
      FX.dust.mat.opacity = dustAlpha;
      updateDust(dt, t);
    }

    // 空调：导风板开合、气流显示、风扇转动
    var targetOpen = AC.on ? (AC.swing ? 0.92 : 0.72) : 0.12;
    for (var a = 0; a < FX.acUnits.length; a++) {
      var u = FX.acUnits[a];
      u.open = damp(u.open || 0.12, targetOpen, 7, dt);
      u.lv.rotation.x = u.open + Math.sin(t * 1.8 + a) * 0.06 * (AC.on ? 1 : 0.2);
      u.flow.visible = AC.on;
      if (AC.on) u.flow.children.forEach(function (fm, k) {
        fm.material.opacity = 0.11 + Math.sin(t * 2.2 + a + k) * 0.025;
      });
      // 根据风速调整导风摆动幅度（扫风时左右轻摆）
      u.lv.rotation.z = AC.on && AC.swing ? Math.sin(t * 0.9 + a * 0.7) * 0.08 : 0;
    }
    if (FX.flowMat) FX.flowMat.opacity = 0.12 + Math.sin(t * 2.1) * 0.025;
    for (var b = 0; b < FX.outUnits.length; b++) {
      var ou = FX.outUnits[b];
      if (AC.on) ou.fan.rotation.z += dt * 9.0 * (FX._fanSpeed || 1);
    }
    // 指示灯轻微呼吸
    if (acMats().led && AC.on) {
      var baseHex = AC.mode === 'cool' ? 0x6fffe0 : AC.mode === 'heat' ? 0xffb066 : 0x8df0a0;
      var cc = FX._cLed || (FX._cLed = new THREE.Color());
      cc.setHex(baseHex); cc.__lin = true;
      cc.multiplyScalar(0.8 + 0.2 * Math.sin(t * 3.2));
      acMats().led.color.copy(cc);
    }
  };
})();
