/* 小方趣生活 · 冬季扩展（winter_extras.js）
 * 1) 车行道积雪：整条路面覆雪，只留每个车道两条车轮碾出的黑线（其余都是雪）
 * 2) 小方走过雪地留下脚印，走远后慢慢消失
 * 3) 清雪车：沿两条主干道来回作业（铲刀 + 顶灯闪烁）
 * 4) 泳池结冰联动：冬天池面结冰、可在冰上走且打滑（几何在 waterplay.js）
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var WX = { built: false, snowRoad: null, plows: [], foot: null, footData: [], lastFX: 0, lastFZ: 0, lastStep: 0, frozen: null };
  XF.world.winter = WX;

  function snowTex() {
    return XF.util.tex(XF.util.canvas(128, 128, function (c) {
      c.fillStyle = '#f4f9fe'; c.fillRect(0, 0, 128, 128);
      var sd = 991;
      function rr() { sd = (sd * 1664525 + 1013904223) & 0x7fffffff; return sd / 0x7fffffff; }
      for (var i = 0; i < 90; i++) {
        c.fillStyle = 'rgba(204,224,242,' + (0.08 + rr() * 0.14).toFixed(2) + ')';
        c.beginPath(); c.arc(rr() * 128, rr() * 128, 3 + rr() * 12, 0, 6.3); c.fill();
      }
    }));
  }

  function buildRoadSnow(scene) {
    var roads = (XF.data && XF.data.roads) || [];
    var geos = [];
    function quad(x0, x1, z0, z1, yy) {
      var w = x1 - x0, d = z1 - z0;
      if (w < 0.12 || d < 0.12) return;
      var g = new THREE.PlaneGeometry(w, d);
      var uv = g.attributes.uv;
      for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2.2, uv.getY(i) * d / 2.2);
      g.rotateX(-Math.PI / 2);
      g.translate((x0 + x1) / 2, yy === undefined ? 0.045 : yy, (z0 + z1) / 2);
      geos.push(g);
    }
    for (var i = 0; i < roads.length; i++) {
      var r = roads[i];
      if (r.kangdao || r.sky) continue;
      if (r.to - r.from < 18) continue;
      var isEW = r.dir === 'ew';
      var hw = r.hw, laneW = 3.35;
      var lanes = Math.max(2, Math.round((hw * 2) / laneW));
      var realW = hw * 2 / lanes;
      // 每车道两条车辙（居中 ±0.72），车辙之间保留雪
      var gaps = [];
      for (var l = 0; l < lanes; l++) {
        var c0 = -hw + realW * (l + 0.5);
        gaps.push(c0 - 0.72); gaps.push(c0 + 0.72);
      }
      gaps.sort(function (a, b) { return a - b; });
      // 把 [-hw, hw] 按车辙切成若干雪带
      var spans = [], cur = -hw;
      for (var gI = 0; gI < gaps.length; gI++) {
        var gw = 0.46;
        var a = gaps[gI] - gw / 2, b = gaps[gI] + gw / 2;
        if (a > cur + 0.08) spans.push([cur, a]);
        cur = Math.max(cur, b);
      }
      if (hw > cur + 0.08) spans.push([cur, hw]);
      for (var s = 0; s < spans.length; s++) {
        var s0 = spans[s][0], s1 = spans[s][1];
        if (isEW) quad(r.from, r.to, r.pos + s0, r.pos + s1);
        else quad(r.pos + s0, r.pos + s1, r.from, r.to);
      }
    }
    // 草坪 / 绿化带 / 小方家院子：冬天盖一层雪（草叶同时隐藏）
    var grects = (XF.world.grass && XF.world.grass.rects) || [];
    for (var gi = 0; gi < grects.length; gi++) {
      var gr = grects[gi];
      var w0 = gr.x1 - gr.x0, d0 = gr.z1 - gr.z0;
      if (w0 < 0.4 || d0 < 0.4 || w0 > 120 || d0 > 120) continue;
      quad(gr.x0 + 0.05, gr.x1 - 0.05, gr.z0 + 0.05, gr.z1 - 0.05, (gr.y === undefined ? 0.165 : gr.y) + 0.03);
    }
    if (!geos.length) return;
    var mesh = new THREE.Mesh(XF.util.mergeGeoms(geos), new THREE.MeshStandardMaterial({
      map: snowTex(), color: 0xffffff, roughness: 0.92, metalness: 0.0
    }));
    mesh.name = 'winter_road_snow';
    mesh.receiveShadow = false;
    mesh.visible = false;
    scene.add(mesh);
    WX.snowRoad = mesh;
  }

  function buildFootprints(scene) {
    var cv = XF.util.canvas(64, 64, function (c) {
      var g = c.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, 'rgba(118,148,176,0.55)');
      g.addColorStop(0.7, 'rgba(118,148,176,0.28)');
      g.addColorStop(1, 'rgba(118,148,176,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(32, 34, 15, 26, 0, 0, 6.3); c.fill();
    });
    var mat = new THREE.MeshBasicMaterial({ map: XF.util.tex(cv), transparent: true, depthWrite: false, opacity: 0.85 });
    var geo = new THREE.PlaneGeometry(0.22, 0.4); geo.rotateX(-Math.PI / 2);
    var inst = new THREE.InstancedMesh(geo, mat, 240);
    inst.name = 'winter_footprints';
    inst.frustumCulled = false;
    inst.count = 240;
    var d = new THREE.Object3D();
    for (var i = 0; i < 240; i++) {
      d.position.set(0, -999, 0); d.scale.set(0.001, 0.001, 0.001); d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
      WX.footData.push({ x: 0, z: 0, y: -999, ry: 0, t: 0 });
    }
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(inst);
    WX.foot = inst;
    WX.footCursor = 0;
  }

  function makePlow(scene, road, dirSign, offset) {
    var g = new THREE.Group(); g.name = 'snowplow';
    var M = function (c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.6 : r, metalness: m || 0 }); };
    var bodyM = M(0xf2a52e, 0.55, 0.1), dark = M(0x2b3238, 0.8), glass = XF.world.glass.mat('thick');
    function bx(w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; }
    bx(2.1, 1.1, 2.4, 0, 1.25, -0.3, bodyM);       // 驾驶室
    bx(2.0, 0.75, 0.1, 0, 1.45, 0.92, glass);       // 前挡风
    bx(2.2, 1.0, 2.6, 0, 1.0, 2.3, M(0xe8e2d2, 0.7)); // 撒盐斗
    bx(2.5, 0.55, 0.35, 0, 0.52, -1.7, M(0xd9dee2, 0.4, 0.6)); // 铲刀
    bx(2.5, 0.2, 0.5, 0, 0.42, -1.75, M(0xbfc7cc, 0.5, 0.5));
    bx(1.8, 0.18, 0.3, 0, 1.38, -1.55, M(0x333a3f, 0.9));
    var wheels = [];
    [[-1.05, 0.55, 1.35], [1.05, 0.55, 1.35], [-1.05, 0.55, -1.2], [1.05, 0.55, -1.2]].forEach(function (p) {
      var w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 12), dark);
      w.rotation.z = Math.PI / 2; w.position.set(p[0], p[1], p[2]); g.add(w); wheels.push(w);
    });
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa726 }));
    beacon.position.set(0, 1.95, -0.55); g.add(beacon);
    scene.add(g);
    var isEW = road.dir === 'ew';
    return {
      g: g, beacon: beacon, wheels: wheels, isEW: isEW, road: road, dirSign: dirSign, off: offset,
      t: isEW ? (dirSign > 0 ? road.from + 8 : road.to - 8) : (dirSign > 0 ? road.from + 8 : road.to - 8),
      // B5：车头在 -z（铲刀在前），沿 +x 行驶应转 -π/2（原来反向，车倒着开）
      yaw: isEW ? (dirSign > 0 ? -Math.PI / 2 : Math.PI / 2) : (dirSign > 0 ? Math.PI : 0)
    };
  }

  function build(scene) {
    if (WX.built) return;
    WX.built = true;
    buildRoadSnow(scene);
    buildFootprints(scene);
    var roads = ((XF.data && XF.data.roads) || []).filter(function (r) { return !r.kangdao && !r.sky; });
    var ew = null, ns = null;
    roads.forEach(function (r) {
      var len = r.to - r.from;
      if (r.dir === 'ew' && (!ew || len > ew.to - ew.from) && Math.abs(r.pos) < 5) ew = r;
      if (r.dir === 'ns' && (!ns || len > ns.to - ns.from) && Math.abs(r.pos) < 5) ns = r;
    });
    if (ew) { WX.plows.push(makePlow(scene, ew, 1, 1.7)); WX.plows.push(makePlow(scene, ew, -1, -1.7)); }
    if (ns) { WX.plows.push(makePlow(scene, ns, 1, 1.7)); WX.plows.push(makePlow(scene, ns, -1, -1.7)); }
  }

  function addFootprint(px, py, pz, yaw) {
    if (!WX.foot) return;
    var i = WX.footCursor++ % 240;
    var f = WX.footData[i];
    f.x = px; f.y = py + 0.052; f.z = pz; f.ry = yaw; f.t = 0;
  }

  var _fd = null;
  function updateFoot(dt, snowOn, P) {
    if (!WX.foot) return;
    if (!_fd) _fd = new THREE.Object3D();
    var d = _fd;
    var changed = false;
    for (var i = 0; i < 240; i++) {
      var f = WX.footData[i];
      if (f.y < -900) continue;
      f.t += dt;
      var life = 30;
      var k = f.t < life ? 1 : Math.max(0, 1 - (f.t - life) / 8);
      if (k <= 0) { f.y = -999; d.position.set(0, -999, 0); d.scale.set(0.001, 0.001, 0.001); }
      else {
        d.position.set(f.x, f.y, f.z);
        d.rotation.set(0, f.ry, 0);
        var s = 0.85 + (1 - k) * 0.25;
        d.scale.set(k, 1, s);
      }
      d.updateMatrix(); WX.foot.setMatrixAt(i, d.matrix); changed = true;
    }
    if (changed) WX.foot.instanceMatrix.needsUpdate = true;
  }

  WX.update = function (dt) {
    var E = XF.engine, P = XF.player;
    if (!E || !E.scene || !P) return;
    if (!WX.built) build(E.scene);
    var S = XF.world.seasons;
    var winter = S ? (S.winter || 0) : 0;
    if (WX.snowRoad) WX.snowRoad.visible = winter > 0.12;
    // 结冰联动
    var frz = winter > 0.55;
    if (WX.frozen !== frz) {
      WX.frozen = frz;
      if (XF.world.water && XF.world.water.setFrozen) XF.world.water.setFrozen(frz);
      if (frz && XF.ui && XF.ui.hud) XF.ui.hud.toast('❄ 天冷了，泳池结冰了——冰面上走会打滑', true);
    }
    // 清雪车
    for (var i = 0; i < WX.plows.length; i++) {
      var pl = WX.plows[i];
      pl.g.visible = winter > 0.4;
      if (!pl.g.visible) continue;
      var sp = 6.5;
      pl.t += dt * sp * pl.dirSign;
      var r = pl.road;
      if (pl.t > r.to - 2) { pl.t = r.to - 2; pl.dirSign = -1; pl.yaw += Math.PI; }
      if (pl.t < r.from + 2) { pl.t = r.from + 2; pl.dirSign = 1; pl.yaw += Math.PI; }
      if (pl.isEW) pl.g.position.set(pl.t, 0.02, r.pos + pl.off);
      else pl.g.position.set(r.pos + pl.off, 0.02, pl.t);
      pl.g.rotation.y = pl.yaw;
      pl.beacon.material.color.setHex((performance.now() % 700) < 350 ? 0xffc107 : 0x7a4a00);
      if (pl.wheels) for (var w = 0; w < pl.wheels.length; w++) pl.wheels[w].rotation.x += dt * 6;
    }
    // 脚印
    var onSnow = winter > 0.5 && !P.swim && P.onGround && !(XF.world.interiors && XF.world.interiors.current);
    if (onSnow) {
      var dx = P.x - WX.lastFX, dz = P.z - WX.lastFZ;
      if (dx * dx + dz * dz > 0.22) {
        addFootprint(P.x + (WX.lastStep % 2 ? 0.12 : -0.12), P.y, P.z, P.yaw);
        WX.lastFX = P.x; WX.lastFZ = P.z; WX.lastStep++;
      }
    }
    updateFoot(dt, onSnow, P);
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { WX.update(dt); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { WX.update(dt); }); }, 0);
})();
