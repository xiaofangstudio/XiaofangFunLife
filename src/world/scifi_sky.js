/* 小方趣生活 · R23 天空王国科幻装饰层（独占）
 * 玻璃连廊/霓虹天桥 · 发光灯带 · 全息站牌/云图/星轨投影 · 反重力喷泉 · 悬浮飞行器。
 * 自挂号：XF.engine.register；首帧满足 play/explore 且世界就绪时一次性构建。
 * 低配友好：几何合批、复用材质/几何体，新增 mesh ≤50 个 draw call。
 * 不改 boot.js / index.html / player.js / city.js / interiors.js / skycity.js。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};

  var S = XF.world.skycity;
  // 天空王国原点（与 skycity.js 对齐；读不到时退回契约默认值）
  var OX = S && S.x !== undefined ? S.x : 6200;
  var OY = S && S.y !== undefined ? S.y : 320;
  var OZ = S && S.z !== undefined ? S.z : 2400;

  function wx(lx) { return OX + lx; }
  function wz(lz) { return OZ + lz; }
  function wy(ly) { return OY + (ly || 0); }

  var deco = {
    group: null,
    ready: false,
    built: false,
    ships: [],
    fountain: [],
    holos: [],
    rings: [],
    drones: [],
    robots: [],
    t: 0,
    // 便于静态桩 harness 断言的计数
    stats: { meshes: 0, bridges: 0, rings: 0, holos: 0, ships: 0, drones: 0, robots: 0, colliders: 0 }
  };
  XF.world.scifiSky = deco;

  function scene() {
    if (XF.engine && XF.engine.scene) return XF.engine.scene;
    return XF.world.scene || null;
  }

  // 共享材质（构建一次复用）
  var MAT = null;
  function buildMats() {
    MAT = {
      steel: new THREE.MeshStandardMaterial({ color: 0x9fb0ba, roughness: 0.34, metalness: 0.62 }),
      glass: new THREE.MeshStandardMaterial({ color: 0xa8dcf0, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide }),
      neon: new THREE.MeshBasicMaterial({ color: 0x8fe9ff }),
      neonWarm: new THREE.MeshBasicMaterial({ color: 0xffeccb }),
      holo: new THREE.MeshBasicMaterial({ color: 0x5fd6ff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }),
      water: new THREE.MeshStandardMaterial({ color: 0x58b6d8, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.78 }),
      ship: new THREE.MeshStandardMaterial({ color: 0xe9f2f6, roughness: 0.5, metalness: 0.25 }),
      shipFin: new THREE.MeshStandardMaterial({ color: 0x2f7ea8, roughness: 0.5, metalness: 0.2 }),
      polish: new THREE.MeshStandardMaterial({ color: 0xf4f7f9, roughness: 0.18, metalness: 0.55 }),
      soil: new THREE.MeshStandardMaterial({ color: 0x4a5a44, roughness: 0.95 }),
      plant: new THREE.MeshStandardMaterial({ color: 0x5f9a58, roughness: 0.9, flatShading: true })
    };
  }

  function addMesh(geo, mat, parent) {
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    (parent || deco.group).add(m);
    deco.stats.meshes++;
    return m;
  }
  function boxMesh(lx, ly, lz, w, h, d, mat, parent) {
    var g = new THREE.BoxGeometry(w, h, d);
    g.translate(wx(lx), wy(ly), wz(lz));
    return addMesh(g, mat, parent);
  }
  function cylMesh(lx, ly, lz, rt, rb, h, seg, mat, parent) {
    var g = new THREE.CylinderGeometry(rt, rb, h, seg || 12);
    g.translate(wx(lx), wy(ly), wz(lz));
    return addMesh(g, mat, parent);
  }

  // ---------- 各装饰构件 ----------
  function buildBridges() {
    var deckY = 6.0;
    [160, 220].forEach(function (lz, bi) {
      // 桥面
      boxMesh(0, deckY, lz, 34, 0.35, 2.6, MAT.steel);
      // 两侧玻璃护栏 + 顶部霓虹
      [-16.6, 16.6].forEach(function (x) {
        var rail = boxMesh(x, deckY + 0.72, lz, 0.08, 1.1, 2.6, MAT.glass);
        rail.castShadow = false;
        boxMesh(x, deckY + 1.32, lz, 0.12, 0.12, 2.6, MAT.neon);
      });
      // 支撑柱（避让步道中线）
      [-15, 15].forEach(function (x) {
        boxMesh(x, deckY / 2, lz, 0.5, deckY, 0.5, MAT.steel);
        // 柱体碰撞：站不上去、别穿进去
        if (XF.world.addCircle) {
          XF.world.addCircle(wx(x), wz(lz), 0.5, wy(0), wy(deckY), 'sky_bridge_pillar');
          deco.stats.colliders++;
        }
      });
      deco.stats.bridges++;
    });
  }

  function buildRings() {
    // 观云台广场外圈灯带 R46 + 内环灯带 R26（广场圆心 (0,330)）
    [
      { r: 46, tube: 0.22, mat: MAT.neon },
      { r: 26, tube: 0.16, mat: MAT.neonWarm }
    ].forEach(function (cfg) {
      var g = new THREE.TorusGeometry(cfg.r, cfg.tube, 8, 64);
      g.rotateX(-Math.PI / 2);
      g.translate(wx(0), wy(0.12), wz(330));
      var ring = addMesh(g, cfg.mat);
      deco.rings.push(ring);
      deco.stats.rings++;
    });
  }

  function buildHolos() {
    // 站前广场全息站牌 ×3（面向南）
    [[-28, -52], [0, -50], [28, -52]].forEach(function (p, i) {
      cylMesh(p[0], 1.6, p[1], 0.22, 0.28, 3.2, 10, MAT.steel);
      var panel = boxMesh(p[0], 4.0, p[1], 3.4, 2.0, 0.08, MAT.holo);
      panel.rotation.y = Math.PI;
      panel.castShadow = false;
      deco.holos.push(panel);
      deco.stats.holos++;
    });
    // 全息云图（站前广场上空缓转圆盘）
    var disc = cylMesh(0, 10.0, -50, 6.0, 6.0, 0.12, 24, MAT.holo);
    disc.castShadow = false;
    deco.holos.push(disc);
    // 观云台塔顶星轨投影环（倾斜）
    var track = new THREE.TorusGeometry(8, 0.12, 8, 48);
    track.translate(wx(0), wy(96), wz(330));
    var trackMesh = addMesh(track, MAT.neon);
    trackMesh.rotation.x = Math.PI / 2.4;
    deco.holos.push(trackMesh);
  }

  function buildFountain() {
    // 反重力喷泉（站前广场中央，水池 r5）
    cylMesh(0, 0.12, -44, 5.0, 5.0, 0.25, 24, MAT.water);
    var specs = [
      { r: 0.5, y: 2.2, ph: 0.0 },
      { r: 0.4, y: 3.2, ph: 2.1 },
      { r: 0.32, y: 4.2, ph: 4.2 }
    ];
    specs.forEach(function (sp) {
      var g = new THREE.SphereGeometry(sp.r, 12, 10);
      g.translate(wx(0), wy(sp.y), wz(-44));
      var w = addMesh(g, MAT.water);
      deco.fountain.push({ mesh: w, base: sp.y, ph: sp.ph, r: sp.r });
    });
  }

  function buildShips() {
    // 悬浮飞行器沿云海环线循环飞行（高 ≥15m，绕观云台半径 52）
    var N = 4;
    for (var i = 0; i < N; i++) {
      var ship = new THREE.Group();
      var bodyG = new THREE.SphereGeometry(0.9, 12, 10);
      bodyG.scale(1.6, 0.7, 0.9);
      var body = new THREE.Mesh(bodyG, MAT.ship);
      body.castShadow = true;
      ship.add(body);
      var finG = new THREE.BoxGeometry(0.7, 0.5, 0.1);
      var fin = new THREE.Mesh(finG, MAT.shipFin);
      fin.position.set(-0.8, 0.45, 0);
      ship.add(fin);
      deco.group.add(ship);
      deco.stats.meshes += 2;
      var R = 52, alt = 20 + i * 3;
      deco.ships.push({
        group: ship, R: R, alt: alt,
        base: (i / N) * Math.PI * 2,
        speed: 0.10 + i * 0.015,
        ph: i * 1.7
      });
      deco.stats.ships++;
    }
  }

  // 考据：小方趣生活1 第22章 广场银色无人机（如银色鸟儿在楼宇间穿梭，悬停缓旋）
  function buildDrones() {
    for (var i = 0; i < 2; i++) {
      var d = new THREE.Group();
      var bodyG = new THREE.SphereGeometry(0.4, 12, 10); bodyG.scale(1.2, 0.7, 1);
      var body = new THREE.Mesh(bodyG, MAT.polish); body.castShadow = true; d.add(body);
      for (var q = 0; q < 4; q++) {
        var arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.04), MAT.steel);
        arm.rotation.y = q * Math.PI / 2; d.add(arm);
        var rot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 10), MAT.neon);
        rot.position.set(Math.cos(q * Math.PI / 2) * 0.5, 0.04, Math.sin(q * Math.PI / 2) * 0.5); d.add(rot);
      }
      deco.group.add(d);
      deco.stats.meshes += 5;
      deco.drones.push({ group: d, bx: i ? 22 : -22, bz: 14, alt: 6 + i * 1.5, ph: i * 1.9 });
      deco.stats.drones++;
    }
  }

  // 考据：小方趣生活1 第22章 造型可爱的清洁机器人（慢悠悠沿广场外圈滑行）
  function buildRobots() {
    for (var i = 0; i < 2; i++) {
      var r = new THREE.Group();
      var base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.4, 12), MAT.polish);
      base.position.y = 0.22; base.castShadow = true; r.add(base);
      var dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), MAT.steel);
      dome.position.y = 0.55; r.add(dome);
      var brush = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 10), MAT.neonWarm);
      brush.position.set(0.3, 0.06, 0); r.add(brush);
      deco.group.add(r);
      deco.stats.meshes += 3;
      deco.robots.push({ group: r, R: 30, ang: i * Math.PI, speed: 0.12 + i * 0.05 });
      deco.stats.robots++;
    }
  }

  // 考据：小方趣生活1 第22章 公共艺术雕塑（白色双弧）+ 下沉式花园（种植池/灌木花簇）
  function buildPlazaSculpture() {
    cylMesh(-38, 0.2, 44, 1.6, 1.8, 0.4, 16, MAT.steel);
    [0, Math.PI / 2].forEach(function (ma, k) {
      var arc = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 8, 24, Math.PI), MAT.polish);
      arc.position.set(wx(-38), wy(0.4), wz(44));
      arc.rotation.y = ma; arc.rotation.z = k ? 0.3 : 0;
      arc.castShadow = true; deco.group.add(arc); deco.stats.meshes++;
    });
    var bed = new THREE.Mesh(new THREE.RingGeometry(2.6, 4.4, 28), MAT.soil);
    bed.rotation.x = -Math.PI / 2; bed.position.set(wx(38), wy(0.06), wz(44)); deco.group.add(bed); deco.stats.meshes++;
    var rim = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.12, 6, 28), MAT.steel);
    rim.rotation.x = Math.PI / 2; rim.position.set(wx(38), wy(0.1), wz(44)); deco.group.add(rim); deco.stats.meshes++;
    for (var f = 0; f < 8; f++) {
      var fa = f / 8 * Math.PI * 2, fr = 3.5;
      var bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), MAT.plant);
      bush.position.set(wx(38 + Math.cos(fa) * fr), wy(0.4), wz(44 + Math.sin(fa) * fr));
      bush.scale.set(1.1, 0.6, 1.1); bush.castShadow = true; deco.group.add(bush); deco.stats.meshes++;
      var fl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshStandardMaterial({ color: [0xf28ca2, 0xf5d166, 0xffffff][f % 3], roughness: 0.85 }));
      fl.position.set(wx(38 + Math.cos(fa) * fr), wy(0.85), wz(44 + Math.sin(fa) * fr)); deco.group.add(fl); deco.stats.meshes++;
    }
  }

  function buildAll() {
    var sc = scene();
    if (!sc) return;
    buildMats();
    deco.group = new THREE.Group();
    deco.group.name = 'r23_scifi_sky';
    sc.add(deco.group);
    buildBridges();
    buildRings();
    buildHolos();
    buildFountain();
    buildShips();
    buildDrones();
    buildRobots();
    buildPlazaSculpture();
    if (XF.player && XF.player.rebuildGrid) XF.player.rebuildGrid();
    deco.built = true;
  }

  function gateOk() {
    if (!XF.game) return false;
    var m = XF.game.mode;
    if (m !== 'play' && m !== 'explore') return false;
    if (!XF.world.city || !XF.world.city.ready) return false;
    if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return false;
    if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return false;
    return true;
  }

  function update(dt) {
    if (!gateOk()) return;
    // 注意：这里原来是 if(!built){ buildAll(); if(!built) return; }
    // buildAll 中途抛错时 built 永远不会置位，于是每帧重试、每帧往场景里再塞一整套广场道具 ——
    // 玩几分钟场景就会膨胀到几万个 Mesh，帧率断崖式下跌。现在无论成功失败都只建一次。
    if (!deco.built) {
      try { buildAll(); } catch (eB) { try { console.warn('[scifi_sky] build failed:', eB); } catch (e2) { } }
      deco.built = true;
      if (!deco.group || !deco.group.parent) return;
    }
    deco.t += dt;
    var t = deco.t;

    // 跟随天空王国可见性：玩家离岛很远时整组隐藏省开销
    var P = XF.player;
    if (P) {
      var near = Math.abs(P.x - OX) < 900 && Math.abs(P.z - OZ) < 900;
      deco.group.visible = near;
    }
    if (!deco.group.visible) return;

    // 喷泉反重力水珠：上下浮动 + 缩放呼吸
    deco.fountain.forEach(function (w) {
      var bob = Math.sin(t * 1.5 + w.ph) * 0.45;
      w.mesh.position.y = wy(w.base + bob);
      var s = 1 + Math.sin(t * 2.2 + w.ph) * 0.12;
      w.mesh.scale.setScalar(s);
    });

    // 飞行器绕圈
    deco.ships.forEach(function (sh) {
      var a = sh.base + t * sh.speed;
      sh.group.position.set(wx(Math.cos(a) * sh.R), wy(sh.alt + Math.sin(t * 1.2 + sh.ph) * 0.8), wz(Math.sin(a) * sh.R));
      sh.group.rotation.y = -a + Math.PI / 2;
    });

    // 考据：小方趣生活1 第22章 无人机悬停缓旋 + 清洁机器人沿广场外圈慢滑
    deco.drones.forEach(function (d) {
      var a = t * 0.3 + d.ph;
      d.group.position.set(wx(d.bx + Math.cos(a) * 2), wy(d.alt + Math.sin(t * 0.8 + d.ph) * 0.4), wz(d.bz + Math.sin(a) * 2));
      d.group.rotation.y = a;
    });
    deco.robots.forEach(function (rb) {
      rb.ang += rb.speed * dt;
      var x = Math.cos(rb.ang) * rb.R, z = 14 + Math.sin(rb.ang) * rb.R;
      rb.group.position.set(wx(x), wy(0.1), wz(z));
      rb.group.rotation.y = -rb.ang + Math.PI / 2;
    });

    // 全息面板闪烁 + 云图缓转
    deco.holos.forEach(function (h, i) {
      if (h.material) h.material.opacity = 0.5 + 0.22 * Math.sin(t * 3 + i * 1.3);
    });
    if (deco.holos[3]) deco.holos[3].rotation.y += dt * 0.25;

    // 灯带轻微脉动
    deco.rings.forEach(function (r, i) {
      var s = 1 + Math.sin(t * 2 + i) * 0.006;
      r.scale.set(s, s, s);
    });
  }

  if (XF.engine && XF.engine.register) {
    XF.engine.register(function (dt) { update(dt || 0.016); });
  }
})();
