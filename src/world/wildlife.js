/* 小方趣生活 · 野生动物（wildlife.js）
 * 飞鸟：10 只海鸥/雨燕在城区上空盘旋，翅膀真实扇动（3 个 InstancedMesh，3 个 draw call）。
 * 流浪狗：3 只在老城/菜市场/码头一带溜达、嗅地、趴下休息（每只 1 个合并网格）。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var W = { built: false, birds: [], dogs: [] };
  XF.world.wildlife = W;

  function cbox(gs, w, h, d, x, y, z, c) {
    var g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z);
    var n = g.attributes.position.count, a = new Float32Array(n * 3), col = new THREE.Color(c);
    for (var i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    gs.push(g);
  }

  function buildBirds(scene) {
    var bodyG = new THREE.BoxGeometry(0.16, 0.13, 0.46);
    var wingG = new THREE.PlaneGeometry(0.52, 0.2);
    wingG.rotateX(-Math.PI / 2);
    wingG.translate(0.26, 0, 0); // 翼根在原点，转动时像扇翅
    var mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, metalness: 0.05, side: THREE.DoubleSide });
    var body = new THREE.InstancedMesh(bodyG, mat, 12);
    var wl = new THREE.InstancedMesh(wingG, mat, 12);
    var wr = new THREE.InstancedMesh(wingG, mat, 12);
    [body, wl, wr].forEach(function (m) {
      m.frustumCulled = false; m.castShadow = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 10;
      scene.add(m);
    });
    var col = new Float32Array(12 * 3);
    for (var i = 0; i < 12; i++) {
      var v = i % 3 === 0 ? 0.82 : 1.0;
      col[i * 3] = v; col[i * 3 + 1] = v; col[i * 3 + 2] = v * 0.97;
    }
    body.instanceColor = new THREE.InstancedBufferAttribute(col.slice(0, 30), 3);
    wl.instanceColor = new THREE.InstancedBufferAttribute(col.slice(0, 30), 3);
    wr.instanceColor = new THREE.InstancedBufferAttribute(col.slice(0, 30), 3);
    var centers = [[-570, 1030], [30, 1120], [-70, 197], [470, 1200], [183, 328], [900, -300]];
    for (var b = 0; b < 10; b++) {
      var c = centers[b % centers.length];
      W.birds.push({
        cx: c[0] + (Math.random() - 0.5) * 60, cz: c[1] + (Math.random() - 0.5) * 60,
        r: 18 + Math.random() * 26, ang: Math.random() * 6.28,
        sp: 0.18 + Math.random() * 0.16, h: 16 + Math.random() * 14,
        flap: Math.random() * 6.28, fy: 5 + Math.random() * 2
      });
    }
    W._birds = { body: body, wl: wl, wr: wr };
  }

  function dogGeo(color) {
    var gs = [];
    var c = color, dark = 0x4a3a2c, light = 0xd8c8b0;
    cbox(gs, 0.42, 0.42, 0.95, 0, 0.5, 0, c);         // 身体
    cbox(gs, 0.36, 0.34, 0.34, 0, 0.62, 0.56, c);       // 头
    cbox(gs, 0.2, 0.16, 0.22, 0, 0.5, 0.78, light);     // 嘴
    cbox(gs, 0.09, 0.2, 0.09, -0.1, 0.86, 0.5, dark);   // 耳
    cbox(gs, 0.09, 0.2, 0.09, 0.1, 0.86, 0.5, dark);
    cbox(gs, 0.1, 0.45, 0.1, -0.14, 0.24, 0.34, c);     // 四腿
    cbox(gs, 0.1, 0.45, 0.1, 0.14, 0.24, 0.34, c);
    cbox(gs, 0.1, 0.45, 0.1, -0.14, 0.24, -0.34, c);
    cbox(gs, 0.1, 0.45, 0.1, 0.14, 0.24, -0.34, c);
    cbox(gs, 0.09, 0.09, 0.5, 0, 0.62, -0.62, dark);    // 尾巴
    cbox(gs, 0.44, 0.07, 0.08, 0, 0.56, 0.5, 0xb8453a); // 项圈
    return XF.util.mergeGeoms(gs);
  }
  function buildDogs(scene) {
    var mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
    var spots = [
      { x: 183, z: 328, w: [[170, 316], [198, 340], [176, 352], [205, 310]] },   // 菜市场
      { x: 470, z: 1200, w: [[452, 1188], [488, 1210], [462, 1225]] },             // 渔人码头
      { x: -220, z: 430, w: [[-238, 420], [-205, 440], [-226, 462]] }              // 老城巷子
    ];
    var colors = [0xc9a06a, 0x6b5a4a, 0xe0d6c8];
    spots.forEach(function (s, i) {
      var m = new THREE.Mesh(dogGeo(colors[i]), mat);
      m.castShadow = false;
      scene.add(m);
      W.dogs.push({
        mesh: m, wp: s.w, wi: 0, x: s.w[0][0], z: s.w[0][1],
        t: Math.random() * 4, wait: 0, state: 'walk', ry: 0, sp: 1.1
      });
    });
  }

  W.update = function (dt) {
    var E = XF.engine, P = XF.player;
    if (!E || !E.scene) return;
    if (!W.built) { W.built = true; buildBirds(E.scene); buildDogs(E.scene); }
    var t = performance.now() / 1000;
    // 飞鸟
    var B = W._birds;
    if (B) {
      var d = new THREE.Object3D(), dw = new THREE.Object3D();
      for (var i = 0; i < W.birds.length; i++) {
        var b = W.birds[i];
        b.ang += dt * b.sp;
        var x = b.cx + Math.cos(b.ang) * b.r;
        var z = b.cz + Math.sin(b.ang) * b.r;
        var y = 12 + b.h + Math.sin(t * 0.6 + i) * 1.2;
        try {
          var T = XF.world.terrain;
          if (T && T.heightAt) y = Math.max(y, T.heightAt(x, z) + 14);
        } catch (e) { }
        var yaw = -b.ang - Math.PI / 2;
        b.flap += dt * b.fy;
        var fl = Math.sin(b.flap) * 0.85;
        // 身体
        d.position.set(x, y, z); d.rotation.set(0, yaw, Math.sin(b.flap * 0.5) * 0.08); d.scale.set(1, 1, 1);
        d.updateMatrix(); B.body.setMatrixAt(i, d.matrix);
        // 翅膀（绕翼根上下扇）
        dw.position.set(x, y, z); dw.rotation.set(0, yaw, fl); dw.scale.set(1, 1, 1);
        dw.updateMatrix(); B.wl.setMatrixAt(i, dw.matrix);
        dw.rotation.z = -fl; dw.scale.x = -1;
        dw.updateMatrix(); B.wr.setMatrixAt(i, dw.matrix);
      }
      B.body.instanceMatrix.needsUpdate = true;
      B.wl.instanceMatrix.needsUpdate = true;
      B.wr.instanceMatrix.needsUpdate = true;
    }
    // 流浪狗
    for (var k = 0; k < W.dogs.length; k++) {
      var g = W.dogs[k];
      if (g.wait > 0) {
        g.wait -= dt;
        g.mesh.position.y = (g.gy || 0.16) + 0.01 + Math.sin(t * 1.5 + k) * 0.008; // 趴下/嗅地
        g.mesh.rotation.x = 0.08;
        continue;
      }
      var wp = g.wp[g.wi];
      var dx = wp[0] - g.x, dz = wp[1] - g.z, dd = Math.hypot(dx, dz);
      if (dd < 0.7) {
        g.wi = (g.wi + 1) % g.wp.length;
        g.wait = 2.5 + Math.random() * 5;
        g.mesh.rotation.x = 0;
        continue;
      }
      var vx = dx / dd * g.sp * dt, vz = dz / dd * g.sp * dt;
      g.x += vx; g.z += vz;
      g.ry = Math.atan2(vx, vz);
      var gy = 0.16;
      try {
        if (XF.world.city && XF.world.city.groundHeight) gy = XF.world.city.groundHeight(g.x, g.z);
      } catch (e) { }
      g.mesh.position.set(g.x, gy + Math.abs(Math.sin(t * 6 + k)) * 0.035, g.z);
      g.gy = gy;
      g.mesh.rotation.set(0, g.ry, 0);
      g.mesh.rotation.x = 0;
    }
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { W.update(dt); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { W.update(dt); }); }, 0);
})();
