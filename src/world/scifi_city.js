/* 小方趣生活 · R23 城市科幻层（scifi_city.js）
 * 发光灯带 / 全息广告牌 / 沿街霓虹 / 空中玻璃连廊 / 低空飞行器 / 地面科技装置。
 * 纯装饰层：不放碰撞体；地面设施一律在道路带外 ≥1.5m，避开商场片区。
 * 首帧在 XF.world.city.ready 后 init 一次；动画走 XF.engine.register 轻量更新。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;

  var S = {
    ready: false, init: false,
    group: null,
    leds: [], holos: [], flyers: [], bridges: [], devices: [],
    interactIds: [],
    count: { led: 0, holo: 0, flyer: 0, bridge: 0, neon: 0, device: 0, interact: 0 }
  };
  XF.world.scifi = S;

  // ---------- 片区排除 ----------
  var MALL = { x0: -256, x1: -118, z0: 152, z1: 246 }; // 商场片区（不进）

  function inMall(x, z) {
    return x >= MALL.x0 && x <= MALL.x1 && z >= MALL.z0 && z <= MALL.z1;
  }

  // 道路带 + 余量：ew 路看 z，ns 路看 x；返回 true 表示被占（不能放地面设施）
  function roadBlocked(x, z, margin) {
    margin = margin === undefined ? 1.5 : margin;
    var roads = (XF.data && XF.data.roads) || [];
    for (var i = 0; i < roads.length; i++) {
      var r = roads[i], hw = (r.hw || 4) + margin;
      if (r.dir === 'ew') { if (Math.abs(z - r.pos) < hw) return true; }
      else if (Math.abs(x - r.pos) < hw) return true;
    }
    return false;
  }

  function groundY(x, z) {
    var T = XF.world && XF.world.terrain;
    if (T && typeof T.heightAt === 'function') {
      var h = T.heightAt(x, z);
      if (typeof h === 'number' && isFinite(h)) return h;
    }
    return 0.14;
  }

  function scene() {
    return (XF.engine && XF.engine.scene) || XF.world.scene || null;
  }

  // ---------- 全息文案 ----------
  var HOLO_DEFS = [
    { x: 250, z: -120, yaw: 0.35, text: '数码港 · 创意集群', fg: '#8fe6ff', bg: '#0d2733' },
    { x: 15.5, z: -52, yaw: 0.0, text: '河马先生 · 4F', fg: '#ffd98a', bg: '#33260d' },
    { x: 168, z: 232, yaw: -0.5, text: '方岛之眼 · 观光塔', fg: '#b7ffd9', bg: '#0d3322' },
    { x: -22, z: -156, yaw: 0.2, text: '中央车站 · 候车厅', fg: '#d9c8ff', bg: '#221433' },
    { x: -250, z: -168, yaw: -0.25, text: '方岛书城 · 城市阅读', fg: '#ffe0b0', bg: '#33240d' },
    { x: 1060, z: 180, yaw: 0.4, text: '医疗中心 · 门诊大厅', fg: '#b8f0e0', bg: '#0d332c' }
  ];

  // 地面导览台（可交互）
  var TERM_DEFS = [
    { x: 15.5, z: -52, yaw: 0.0, label: '方岛导览台', msg: '方岛导览：数码港 · 站前广场 · 方岛之眼 · 中央车站' },
    { x: 238, z: -108, yaw: 0.4, label: '数码港导览台', msg: '数码港：创意工作室、会展中心与空中连廊' }
  ];

  // 光能充电桩（贴路缘外，不进车道）
  var PILE_DEFS = [
    { x: -40, z: 18.5 }, { x: 40, z: -18.5 },
    { x: -15.5, z: 40 }, { x: 15.5, z: -40 }
  ];

  // ---------- 构建 ----------
  function buildLeds() {
    var B = XF.world.Builder;
    if (!B) return;
    var cyan = new B(), amber = new B();
    var ledList = [];

    // 方岛大道（ew z=0, hw15）路缘外 16.5m
    var xSeg = [[-220, -16], [16, 220]];
    xSeg.forEach(function (seg) {
      for (var x = seg[0]; x < seg[1]; x += 8) {
        var len = Math.min(8, seg[1] - x);
        cyan.box(len, 0.08, 0.22, x + len / 2, 0.06, 16.5);
        cyan.box(len, 0.08, 0.22, x + len / 2, 0.06, -16.5);
        ledList.push({ x: x + len / 2, z: 16.5 }, { x: x + len / 2, z: -16.5 });
      }
    });
    // 中央大道（ns x=0, hw12）路缘外 13.5m
    var zSeg = [[-180, -16], [16, 120]];
    zSeg.forEach(function (seg) {
      for (var z = seg[0]; z < seg[1]; z += 8) {
        var lz = Math.min(8, seg[1] - z);
        amber.box(0.22, 0.08, lz, 13.5, 0.06, z + lz / 2);
        amber.box(0.22, 0.08, lz, -13.5, 0.06, z + lz / 2);
        ledList.push({ x: 13.5, z: z + lz / 2 }, { x: -13.5, z: z + lz / 2 });
      }
    });
    // 环岛高架轨道沿线矮桩灯带（读 transit.curve 采样，地面桩位）
    var T = XF.world.transit;
    if (T && T.curve && typeof T.curve.getPointAt === 'function') {
      for (var i = 0; i < 28; i++) {
        var p = T.curve.getPointAt(i / 28);
        var nx = p.x, nz = p.z;
        if (roadBlocked(nx, nz, 1.2) || inMall(nx, nz)) continue;
        cyan.cyl(0.12, 0.14, 0.5, 6, nx, 0.25, nz);
        ledList.push({ x: nx, z: nz });
      }
    }

    var cyanMesh = cyan.mesh(new THREE.MeshBasicMaterial({ color: 0x7fe9ff }), false, false);
    var amberMesh = amber.mesh(new THREE.MeshBasicMaterial({ color: 0xffc87a }), false, false);
    S.group.add(cyanMesh); S.group.add(amberMesh);
    S.leds = ledList;
    S.count.led = ledList.length;
    S._ledMats = [cyanMesh.material, amberMesh.material];
  }

  function buildHolos() {
    var M = XF.world.mats;
    HOLO_DEFS.forEach(function (def, idx) {
      if (roadBlocked(def.x, def.z, 1.0) || inMall(def.x, def.z)) return;
      var g = new THREE.Group();
      g.position.set(def.x, groundY(def.x, def.z), def.z);
      g.rotation.y = def.yaw || 0;

      // 底座 + 立柱
      var baseMat = new THREE.MeshStandardMaterial({ color: 0x3a424a, roughness: 0.45, metalness: 0.6 });
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.28, 10), baseMat);
      base.position.y = 0.14; g.add(base);
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 8), baseMat);
      pole.position.y = 1.7; g.add(pole);

      // 全息面板（半透明发光面 + 扫描线）
      var tex = M.textTexture(def.text, {
        w: 512, h: 256, bg: def.bg, fg: def.fg, size: 64,
        glow: 'rgba(120,220,255,.8)', glowBlur: 18, borderColor: 'rgba(160,230,255,.35)'
      });
      var panelMat = new THREE.MeshBasicMaterial({
        map: tex, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false
      });
      var panel = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.9), panelMat);
      panel.position.y = 2.7; g.add(panel);

      S.group.add(g);
      S.holos.push({ group: g, panel: panel, mat: panelMat, yaw: def.yaw || 0, phase: idx * 1.37 });
    });
    S.count.holo = S.holos.length;
  }

  function buildNeons() {
    var C = XF.world.city;
    if (!C || !C.blds) return;
    var B = XF.world.Builder;
    if (!B) return;
    var cyan = new B(), pink = new B();
    var picked = 0;
    var limit = 14;

    for (var i = 0; i < C.blds.length && picked < limit; i++) {
      var b = C.blds[i];
      if (!b || inMall(b.x, b.z)) continue;
      if (Math.abs(b.x) > 260 || Math.abs(b.z) > 260) continue;
      if (b.style !== 'shop' && b.style !== 'office' && b.style !== 'residential') continue;
      // 临街：距主路带边缘 ≤5m
      var nearRoad = false;
      var roads = (XF.data && XF.data.roads) || [];
      for (var r = 0; r < roads.length; r++) {
        var rd = roads[r], hw = rd.hw || 4;
        var dd = rd.dir === 'ew' ? Math.abs(b.z - rd.pos) - hw : Math.abs(b.x - rd.pos) - hw;
        if (dd <= 5) { nearRoad = true; break; }
      }
      if (!nearRoad) continue;

      var side = b.doorSide || 'S';
      var n = side === 'S' ? [0, 1] : side === 'N' ? [0, -1] : side === 'E' ? [1, 0] : [-1, 0];
      var off = (side === 'S' || side === 'N' ? b.d / 2 : b.w / 2) + 0.1;
      var fx = b.x + n[0] * off, fz = b.z + n[1] * off;
      var faceW = (side === 'E' || side === 'W') ? b.d : b.w;
      var stripW = Math.min(faceW - 1.2, 8);
      var y = Math.min(b.h - 1.0, 5.8);
      var bar = (side === 'E' || side === 'W')
        ? [0.1, 0.16, stripW] : [stripW, 0.16, 0.1];
      var target = (U.hash(b.id + ':neon') % 2 === 0) ? cyan : pink;
      target.box(bar[0], bar[1], bar[2], fx, y, fz);
      picked++;
    }

    var cyanMesh = cyan.mesh(new THREE.MeshBasicMaterial({ color: 0x66e4ff }), false, false);
    var pinkMesh = pink.mesh(new THREE.MeshBasicMaterial({ color: 0xff7fb8 }), false, false);
    S.group.add(cyanMesh); S.group.add(pinkMesh);
    S.count.neon = picked;
  }

  function buildBridges() {
    var C = XF.world.city;
    if (!C || !C.blds) return;
    var tall = [];
    for (var i = 0; i < C.blds.length; i++) {
      var b = C.blds[i];
      if (b && b.h >= 14 && !inMall(b.x, b.z) && Math.abs(b.x) < 260 && Math.abs(b.z) < 260) tall.push(b);
    }
    var pairs = [], used = {};
    for (var a = 0; a < tall.length && pairs.length < 3; a++) {
      if (used[tall[a].id]) continue;
      for (var c = a + 1; c < tall.length; c++) {
        if (used[tall[c].id]) continue;
        var dx = tall[c].x - tall[a].x, dz = tall[c].z - tall[a].z;
        var d = Math.sqrt(dx * dx + dz * dz);
        if (d >= 15 && d <= 40) {
          pairs.push([tall[a], tall[c]]);
          used[tall[a].id] = used[tall[c].id] = true;
          break;
        }
      }
    }

    var glassMat = new THREE.MeshBasicMaterial({ color: 0x9fd8e8, transparent: true, opacity: 0.34, depthWrite: false });
    var frameMat = new THREE.MeshStandardMaterial({ color: 0x5c666e, roughness: 0.4, metalness: 0.7 });

    pairs.forEach(function (pr) {
      var A = pr[0], B = pr[1];
      var mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2;
      var len = Math.sqrt((B.x - A.x) * (B.x - A.x) + (B.z - A.z) * (B.z - A.z));
      var yaw = Math.atan2(B.x - A.x, B.z - A.z);
      var y = Math.max(15, Math.min(28, (Math.min(A.h, B.h) - 2.5)));
      var g = new THREE.Group();
      g.position.set(mx, y, mz);
      g.rotation.y = yaw;

      var slab = new THREE.Mesh(new THREE.BoxGeometry(len, 0.18, 2.2), glassMat);
      g.add(slab);
      [-1.1, 1.1].forEach(function (rz) {
        var rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.12), frameMat);
        rail.position.set(0, 1.05, rz); g.add(rail);
      });
      // 两端装饰立柱（不做碰撞）
      [-len / 2 + 0.3, len / 2 - 0.3].forEach(function (rx) {
        var col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.6, 8), frameMat);
        col.position.set(rx, 0.8, 0); g.add(col);
      });
      S.group.add(g);
      S.bridges.push({ group: g, len: len, y: y });
    });
    S.count.bridge = S.bridges.length;
  }

  function buildDevices() {
    var B = XF.world.Builder;
    if (!B) return;
    var baseMat = new THREE.MeshStandardMaterial({ color: 0x3f4a52, roughness: 0.5, metalness: 0.55 });
    var glowMat = new THREE.MeshBasicMaterial({ color: 0x8fe9ff });
    var bases = new B();
    var dev = [];

    // 充电桩
    PILE_DEFS.forEach(function (p) {
      if (roadBlocked(p.x, p.z, 1.5) || inMall(p.x, p.z)) return;
      bases.cyl(0.22, 0.26, 1.1, 8, p.x, 0.55, p.z);
      bases.box(0.34, 0.18, 0.1, p.x, 0.9, p.z + 0.2);
      dev.push({ x: p.x, z: p.z, kind: 'pile' });
    });

    // 导览台
    TERM_DEFS.forEach(function (t) {
      if (roadBlocked(t.x, t.z, 1.5) || inMall(t.x, t.z)) return;
      var g = new THREE.Group();
      g.position.set(t.x, groundY(t.x, t.z), t.z);
      g.rotation.y = t.yaw || 0;
      var base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.5), baseMat);
      base.position.y = 0.5; g.add(base);
      var panel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.06), glowMat);
      panel.position.set(0, 1.15, 0.12); panel.rotation.x = -0.35; g.add(panel);
      S.group.add(g);
      dev.push({ x: t.x, z: t.z, kind: 'terminal', label: t.label, msg: t.msg, yaw: t.yaw || 0 });

      // 交互点
      if (XF.game && typeof XF.game.registerInteractable === 'function') {
        var id = 'r23_guide_' + dev.length;
        XF.game.registerInteractable({
          id: id, x: t.x, z: t.z, r: 2.4, label: t.label,
          action: function () {
            if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(t.msg);
          }
        });
        S.interactIds.push(id);
      }
    });

    var baseMesh = bases.mesh(baseMat, true, false);
    S.group.add(baseMesh);
    S.devices = dev;
    S.count.device = dev.length;
    S.count.interact = S.interactIds.length;
  }

  // ---------- 飞行器（共用几何/材质，InstancedMesh 1+1）----------
  var flyerPaths = [];
  function buildFlyers() {
    var N = 12;
    var bodyGeo = new THREE.BoxGeometry(0.9, 0.26, 1.5);
    var bodyMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.35, metalness: 0.6 });
    var glowGeo = new THREE.BoxGeometry(0.5, 0.1, 0.5);
    var glowMat = new THREE.MeshBasicMaterial({ color: 0x7fe9ff });
    var body = new THREE.InstancedMesh(bodyGeo, bodyMat, N);
    var glow = new THREE.InstancedMesh(glowGeo, glowMat, N);
    body.castShadow = false; glow.castShadow = false;
    S.group.add(body); S.group.add(glow);

    flyerPaths = [];
    for (var k = 0; k < N; k++) {
      var path;
      if (k < 4) {
        // 中央椭圆环线
        path = { kind: 'ellipse', cx: 0, cz: 0, rx: 70, rz: 45, y: 20, off: k / 4 };
      } else if (k < 8) {
        // 环岛轨道沿线（复用 transit.curve）
        path = { kind: 'curve', off: (k - 4) / 4, y: 19 };
      } else {
        // 方岛大道低空往复
        path = { kind: 'line', off: (k - 8) / 4, y: 22, z: (k % 2 ? 8 : -8) };
      }
      flyerPaths.push(path);
    }
    S._flyBody = body; S._flyGlow = glow; S._flyPaths = flyerPaths;
    S.count.flyer = N;
  }

  function flyerPoint(path, t) {
    var x, z, y, tx, tz;
    if (path.kind === 'ellipse') {
      var u = 2 * Math.PI * (path.off + t * 0.04);
      x = path.cx + path.rx * Math.cos(u);
      z = path.cz + path.rz * Math.sin(u);
      y = path.y + Math.sin(2 * u) * 0.8;
      tx = -path.rx * Math.sin(u); tz = path.rz * Math.cos(u);
    } else if (path.kind === 'curve') {
      var T = XF.world.transit;
      var u = (path.off + t * 0.05) % 1;
      var p = T.curve.getPointAt(u);
      var p2 = T.curve.getPointAt((u + 0.01) % 1);
      x = p.x; z = p.z; y = path.y;
      tx = p2.x - p.x; tz = p2.z - p.z;
    } else {
      var s = path.off + t * 0.05;
      var s2 = ((s % 1) + 1) % 1;
      x = -180 + 360 * s2;
      z = path.z;
      y = path.y + Math.sin(s2 * Math.PI * 2) * 0.6;
      tx = 1; tz = 0;
    }
    return { x: x, y: y, z: z, yaw: Math.atan2(tx, tz) };
  }

  var _m4 = null, _q = null, _e = null, _v = null, _s3 = null, _c = null;
  function updateFlyers(t) {
    if (!S._flyBody) return;
    if (!_m4) {
      _m4 = new THREE.Matrix4(); _q = new THREE.Quaternion(); _e = new THREE.Euler();
      _v = new THREE.Vector3(); _s3 = new THREE.Vector3(1, 1, 1); _c = new THREE.Color();
    }
    for (var k = 0; k < flyerPaths.length; k++) {
      var p = flyerPoint(flyerPaths[k], t);
      _e.set(0, p.yaw, 0); _q.setFromEuler(_e);
      _m4.compose(_v.set(p.x, p.y, p.z), _q, _s3);
      S._flyBody.setMatrixAt(k, _m4);
      S._flyGlow.setMatrixAt(k, _m4);
      _c.setRGB(0.35 + 0.1 * Math.sin(t + k), 0.85, 1.0);
      S._flyBody.setColorAt(k, _c);
    }
    S._flyBody.instanceMatrix.needsUpdate = true;
    S._flyGlow.instanceMatrix.needsUpdate = true;
    if (S._flyBody.instanceColor) S._flyBody.instanceColor.needsUpdate = true;
  }

  function updateHolos(t) {
    for (var i = 0; i < S.holos.length; i++) {
      var h = S.holos[i];
      h.group.rotation.y = h.yaw + Math.sin(t * 0.3 + h.phase) * 0.18;
      h.mat.opacity = 0.72 + 0.16 * Math.sin(t * 1.2 + h.phase);
    }
  }

  function updateLeds(t) {
    if (!S._ledMats) return;
    var k = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.6));
    S._ledMats[0].color.setRGB(k, k * 1.15, Math.min(1, k * 1.3));
    S._ledMats[1].color.setRGB(Math.min(1, k * 1.15), k * 0.9, k * 0.6);
  }

  // ---------- 初始化入口 ----------
  function init() {
    var sc = scene();
    if (!sc || S.init) return;
    S.group = new THREE.Group();
    S.group.name = 'r23_scifi';
    buildLeds();
    buildHolos();
    buildNeons();
    buildBridges();
    buildDevices();
    buildFlyers();
    sc.add(S.group);
    S.init = true;
    S.ready = true;
  }

  function inPlay() {
    var g = XF.game;
    if (!g || (g.mode !== 'play' && g.mode !== 'explore')) return false;
    if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return false;
    if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen()) return false;
    var c = XF.world && XF.world.city;
    return !!(c && c.ready);
  }

  XF.engine.register(function (dt, elapsed) {
    if (!inPlay()) return;
    if (!S.init) { try { init(); } catch (e) { if (!S._initErr) { S._initErr = true; console.error('scifi init:', e); } } }
    if (!S.ready) return;
    var t = elapsed || 0;
    try {
      updateLeds(t);
      updateHolos(t);
      updateFlyers(t);
    } catch (e) { if (!S._updErr) { S._updErr = true; console.error('scifi update:', e); } }
  });

  // 供静态 harness / 调试直接调用
  S._init = init;
  S._roadBlocked = roadBlocked;
  S._inMall = inMall;
})();
