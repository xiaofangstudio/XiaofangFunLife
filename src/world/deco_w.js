/* 小方趣生活 · R23 西/中南片区室外科幻小品（deco_w.js）
 * 片区：栖霞社区、老街、方岛大道西段。设施：霓虹路牌、贴地发光导视灯带（y+0.02、不挡路）、
 * 全息公交站牌、路缘外慢速循迹的无人配送/清洁机器人（纯装饰动画，不在车道加 collide）。
 * 所有新设施距道路带 ≥1.5m，避开商场片区（x -256..-118, z 152..246）。
 * 自挂号 XF.engine.register；静态件按材质合批，低配友好。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  var D = (XF.world.decoW = { robots: [], ready: false });

  var M = {};
  function mats() {
    if (M.post) return;
    M.post = new THREE.MeshStandardMaterial({ color: 0x2c3238, roughness: 0.5, metalness: 0.5 });
    M.panelCyan = new THREE.MeshBasicMaterial({ color: 0x7fe9ff });
    M.panelPink = new THREE.MeshBasicMaterial({ color: 0xff7fae });
    M.strip = new THREE.MeshBasicMaterial({ color: 0x6fd6ff });
    M.body = new THREE.MeshStandardMaterial({ color: 0x3f6f9a, roughness: 0.55, metalness: 0.2 });
    M.dome = new THREE.MeshBasicMaterial({ color: 0x9ff0ff });
    M.wheel = new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.8 });
    M.glass = new THREE.MeshStandardMaterial({ color: 0xcfe6ef, transparent: true, opacity: 0.24, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false });
    M.leaf = new THREE.MeshStandardMaterial({ color: 0x3f7a46, roughness: 0.9 });
    M.pot = new THREE.MeshStandardMaterial({ color: 0x9a6a45, roughness: 0.85 });
  }

  // 合批容器
  function Bucket() { this.entries = []; }
  Bucket.prototype._e = function (mat) {
    for (var i = 0; i < this.entries.length; i++) if (this.entries[i].mat === mat) return this.entries[i];
    var en = { mat: mat, geoms: [] }; this.entries.push(en); return en;
  };
  Bucket.prototype.add = function (mat, geo) { this._e(mat).geoms.push(geo); return this; };
  Bucket.prototype.box = function (mat, w, h, d, x, y, z, ry) {
    var g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x || 0, y || 0, z || 0); return this.add(mat, g);
  };
  Bucket.prototype.flush = function (parent, prefix) {
    for (var i = 0; i < this.entries.length; i++) {
      var en = this.entries[i]; if (!en.geoms.length) continue;
      var m = new THREE.Mesh(U.mergeGeoms(en.geoms), en.mat);
      m.castShadow = false; m.receiveShadow = true; m.name = (prefix || 'decoW') + '_' + i;
      parent.add(m);
    }
    this.entries = [];
  };

  // 商场片区硬避让
  function inMall(x, z) { return x > -256 && x < -118 && z > 152 && z < 246; }

  function roadById(id) {
    var rs = (XF.data && XF.data.roads) || [];
    for (var i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i];
    return null;
  }
  // 路缘外点位：side=+1/-1，along 为沿道路方向坐标
  function sidePos(road, side, along) {
    var off = road.hw + 2.2;
    if (road.dir === 'ew') return { x: along, z: road.pos + side * off, ry: side > 0 ? Math.PI : 0 };
    return { x: road.pos + side * off, z: along, ry: side > 0 ? -Math.PI / 2 : Math.PI / 2 };
  }

  D.init = function (scene) {
    mats();
    var root = new THREE.Group(); root.name = 'decoWest'; scene.add(root);
    var b = new Bucket();

    // ---- 1) 霓虹路牌 ----
    // [roadId, side, along, 文案, 配色]
    var signs = [
      ['qixia', 1, -980, '栖霞社区', 'cyan'],
      ['qixia', 1, -700, '栖霞社区', 'pink'],
      ['qixia', 1, -420, '栖霞社区', 'cyan'],
      ['old_street', 1, -180, '老街', 'pink'],
      ['old_street', 1, 120, '老街', 'cyan'],
      ['fangdao', 1, -1000, '方岛大道', 'cyan'],
      ['fangdao', 1, -500, '方岛大道', 'pink'],
      ['west_ave', -1, 200, '栖霞大道', 'cyan'],
      ['west_ave', -1, 560, '栖霞大道', 'pink']
    ];
    var labelMats = [];
    signs.forEach(function (sg) {
      var road = roadById(sg[0]); if (!road) return;
      var p = sidePos(road, sg[1], sg[2]);
      if (inMall(p.x, p.z)) return;
      var panelMat = sg[4] === 'pink' ? M.panelPink : M.panelCyan;
      // 立柱
      b.box(M.post, 0.12, 2.5, 0.12, p.x, 1.25, p.z);
      // 面板
      b.box(panelMat, 1.5, 0.62, 0.08, p.x, 2.1, p.z, p.ry);
      // 文字面片
      var tex = XF.world.mats && XF.world.mats.textTexture ? XF.world.mats.textTexture(sg[3], { w: 384, h: 128, bg: '#16222c', fg: '#fff6e0', size: 44 }) : null;
      if (tex) {
        var pl = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.46), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        pl.position.set(p.x, 2.1, p.z + 0.05); pl.rotation.y = p.ry; root.add(pl);
      }
    });

    // ---- 2) 贴地发光导视灯带（y=0.02，不加 collide）----
    function strip(road, side, a0, a1) {
      if (road.dir === 'ew') {
        var z = road.pos + side * (road.hw + 1.7);
        if (inMall((a0 + a1) / 2, z)) return;
        b.box(M.strip, a1 - a0, 0.04, 0.18, (a0 + a1) / 2, 0.02, z);
      } else {
        var x = road.pos + side * (road.hw + 1.7);
        if (inMall(x, (a0 + a1) / 2)) return;
        b.box(M.strip, 0.18, 0.04, a1 - a0, x, 0.02, (a0 + a1) / 2);
      }
    }
    var qx = roadById('qixia'), od = roadById('old_street'), fd = roadById('fangdao'), wa = roadById('west_ave');
    if (qx) { strip(qx, 1, -1020, -320); strip(qx, -1, -1020, -320); }
    if (od) { strip(od, 1, -240, 300); }
    if (fd) { strip(fd, 1, -1100, -120); }
    if (wa) { strip(wa, -1, -560, 960); }

    if (od) {
      var pp = sidePos(od, 1, 60);
      if (!inMall(pp.x, pp.z)) {
        b.box(M.pot, 0.5, 0.4, 0.5, pp.x, 0.2, pp.z);
        b.box(M.leaf, 0.42, 0.36, 0.42, pp.x, 0.56, pp.z);
        b.box(M.post, 0.34, 0.36, 0.34, pp.x + 0.7, 0.18, pp.z + 0.2);
      }
    }

    b.flush(root, 'decoW');

    // ---- 3) 全息公交站牌（一处，防撞体放在路缘外、不在车道带内）----
    if (qx) {
      var hp = sidePos(qx, 1, -560);
      if (!inMall(hp.x, hp.z)) {
        var glass = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.6, 0.06), M.glass);
        glass.position.set(hp.x, 1.35, hp.z); glass.rotation.y = hp.ry; root.add(glass);
        var ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 20), M.dome);
        ring.position.set(hp.x, 2.2, hp.z + 0.04); root.add(ring);
        // 全息线路条（半透明面片）
        var htex = XF.world.mats && XF.world.mats.textTexture ? XF.world.mats.textTexture('B1 环岛 · B2 栖霞大道', { w: 512, h: 96, bg: '#12303a', fg: '#dff6ff', size: 30 }) : null;
        if (htex) {
          var hp2 = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.32), new THREE.MeshBasicMaterial({ map: htex, toneMapped: false, transparent: true, opacity: 0.9 }));
          hp2.position.set(hp.x, 1.35, hp.z + 0.05); hp2.rotation.y = hp.ry; root.add(hp2);
        }
        // 路缘外防撞体（小，落在人行道侧，不在车道带内）
        if (XF.world.addBox) XF.world.addBox(hp.x, hp.z, 2.0, 1.2, 0, 2.6, 'deco_holo_stop');
        if (XF.game && XF.game.registerInteractable && !XF.game.getInteractable('deco_holo_stop')) {
          XF.game.registerInteractable({ id: 'deco_holo_stop', x: hp.x, z: hp.z, y: 1.35, r: 1.6, label: '全息站牌 · 公交线路', action: function () { if (XF.ui && XF.ui.toast) XF.ui.toast('B1 环岛线 · B2 栖霞大道'); } });
        }
      }
    }

    // ---- 4) 路缘外慢速循迹机器人（纯装饰，不加 collide）----
    function robot(x, z, dir, bodyCol) {
      var g = new THREE.Group();
      var body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.5), bodyCol || M.body);
      body.position.y = 0.34; g.add(body);
      var dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), M.dome);
      dome.position.y = 0.66; g.add(dome);
      var w1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10), M.wheel);
      w1.rotation.z = Math.PI / 2; w1.position.set(-0.3, 0.14, 0.16); g.add(w1);
      var w2 = w1.clone(); w2.position.z = -0.16; g.add(w2);
      g.position.set(x, 0, z); root.add(g);
      D.robots.push({ mesh: g, axis: 'x', from: -1000, to: -320, speed: 0.9, dir: dir, phase: Math.random() * 6.28 });
    }
    if (qx) {
      var rp = sidePos(qx, 1, -860); if (!inMall(rp.x, rp.z)) robot(rp.x, rp.z, 1);
      var rp2 = sidePos(qx, -1, -640); if (!inMall(rp2.x, rp2.z)) robot(rp2.x, rp2.z, -1, M.panelPink);
    }

    // R24 补缺：巷边靠墙自行车 + 旧水桶花盆（街景小件，路缘外、不进车道、不加碰撞）
    var qxBike = roadById('qixia');
    if (qxBike) {
      var bp = sidePos(qxBike, 1, -760);
      if (!inMall(bp.x, bp.z)) {
        var bike = new THREE.Group();
        var f1 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 12), M.wheel);
        f1.position.set(0, 0.32, -0.5); bike.add(f1);
        var f2 = f1.clone(); f2.position.z = 0.5; bike.add(f2);
        var fr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), M.body);
        fr.position.set(0, 0.6, 0); bike.add(fr);
        var hd = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.5), M.body);
        hd.position.set(0, 0.85, -0.45); bike.add(hd);
        bike.position.set(bp.x, 0, bp.z); bike.rotation.y = bp.ry; bike.rotation.z = 0.12;
        root.add(bike);
      }
    }
    D.root = root; D.ready = true;
  };

  D.update = function (dt) {
    var t = performance.now() * 0.001;
    for (var i = 0; i < D.robots.length; i++) {
      var rb = D.robots[i];
      var span = rb.to - rb.from;
      var k = ((t * rb.speed / span) * rb.dir + rb.phase) % 1;
      if (k < 0) k += 1;
      rb.mesh.position.x = rb.from + k * span;
      rb.mesh.position.y = Math.sin(t * 3 + rb.phase) * 0.03;
      rb.mesh.rotation.y = rb.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  };

  // city.ready 后首帧初始化（只一次）
  var _init = false;
  function auto() {
    if (_init) return;
    if (!XF.world || !XF.world.city || !XF.world.city.ready) return;
    _init = true;
    try {
      D.init(XF.engine.scene);
      if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { D.update(dt); });
    } catch (e) { if (window.console) console.warn('[decoW] init:', e.message); }
  }
  if (XF.engine && XF.engine.register) XF.engine.register(function () { auto(); });
})();
