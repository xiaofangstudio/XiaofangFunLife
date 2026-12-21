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
  function colorCyl(rt, rb, h, seg, x, y, z, col, rotX) {
    var g = new THREE.CylinderGeometry(rt, rb, h, seg); if (rotX) g.rotateZ(Math.PI / 2); g.translate(x, y, z);
    var n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { a[i * 3] = col[0]; a[i * 3 + 1] = col[1]; a[i * 3 + 2] = col[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }
  var glass = [0.09, 0.14, 0.2], tire = [0.07, 0.07, 0.08], silver = [0.72, 0.76, 0.8], lampF = [1, 0.96, 0.82], lampR = [0.85, 0.12, 0.12], trim = [0.12, 0.13, 0.15];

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
    [[wx, wz], [-wx, wz], [wx, -wz], [-wx, -wz]].forEach(function (p) {
      g.push(colorCyl(wr, wr, 0.26, 10, p[0], wy, p[1], tire, true));
    });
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
    return { geo: U.mergeGeoms(g), L: L, W: W };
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
    return { geo: U.mergeGeoms(g), L: L, W: W };
  }

  Tr.init = function (scene) {
    var roads = XF.data.roads;
    var _rngF = U.rng(20260718);
    var rng = { next: _rngF, range: function (a, b) { return a + _rngF() * (b - a); } };
    var mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.45 });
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

    // ---------- 行人：方族方块人（和玩家同一套形象：一个立方身体 + 两只胶囊眼，没有头/手臂/腿）----------
    var N = 120;
    // R10：身体与小方同尺寸（0.84×0.86×0.84，圆角感方族），不再比小方矮一截
    var pgeo = new THREE.BoxGeometry(0.84, 0.86, 0.84); pgeo.translate(0, 0.45, 0);
    var cnt = pgeo.attributes.position.count, ca = new Float32Array(cnt * 3);
    for (var ci = 0; ci < cnt; ci++) { ca[ci * 3] = 1; ca[ci * 3 + 1] = 1; ca[ci * 3 + 2] = 1; }
    pgeo.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    var pmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.05, emissive: 0x06222c, emissiveIntensity: 0.35 });
    var pedMesh = new THREE.InstancedMesh(pgeo, pmat, N);
    pedMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    pedMesh.frustumCulled = false;
    pedMesh.castShadow = true;
    scene.add(pedMesh);
    Tr.pedMesh = pedMesh;
    // 眼睛：两枚黑色竖胶囊（合批成一个几何体，和身体共用同一套实例矩阵）
    var eyeGeos = [];
    [-0.163, 0.163].forEach(function (ex) {
      var eg = new THREE.BoxGeometry(0.085, 0.2, 0.03); eg.translate(ex, 0.605, 0.432);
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
    var pal = [[0.133, 0.827, 0.941], [0.239, 0.624, 0.831], [0.122, 0.435, 0.659], [0.078, 0.333, 0.498]];
    var pedData = [];
    for (var pi = 0; pi < N; pi++) {
      var road = roads[Math.floor(rng.next() * roads.length)];
      var side = rng.next() < 0.5 ? 1 : -1;
      var lat = road.hw + 2.3 + rng.next() * 1.8;
      var d = rng.next() < 0.5 ? 1 : -1;
      pedData.push({
        road: road, side: side, lat: lat, dir: d,
        s: rng.range(road.from, road.to), speed: rng.range(1.05, 1.7),
        phase: rng.next() * 6.28, h: rng.range(0.98, 1.04),
        phone: rng.next() < 0.34,             // 刷手机
        waitT: rng.range(3, 14), waiting: false
      });
      var c = pal[Math.floor(rng.next() * pal.length)];
      pedMesh.instanceColor.setXYZ(pi, c[0], c[1], c[2]);
    }
    Tr.pedData = pedData;
    Tr._m4 = new THREE.Matrix4(); Tr._q = new THREE.Quaternion(); Tr._v = new THREE.Vector3(); Tr._sc = new THREE.Vector3();
    Tr._e = new THREE.Euler();
  };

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
    var cars = Tr.cars, inter = Tr.intersections;
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i], r = c.road;
      var target = c.baseSpeed;
      var s = c.s, dir = c.dir;
      // 前方路口红灯 → 停止线前减速
      for (var k = 0; k < inter.length; k++) {
        var it = inter[k];
        var isEW = r.dir === 'ew';
        var onRoad = isEW ? (Math.abs(it.z - r.pos) < 1) : (Math.abs(it.x - r.pos) < 1);
        if (!onRoad) continue;
        var ix = isEW ? it.x : it.z; // 沿车道坐标
        var dAhead = (ix - s) * dir;
        var stopDist = dAhead - (r.hw + 6.5 + c.len * 0.5);
        if (dAhead > -1 && dAhead < 34 && stopDist > -2) {
          var green = isEW ? ewG : nsG;
          if (!green) {
            target = Math.min(target, Math.max(0, stopDist * 0.55));
          }
        }
      }
      // 跟车
      for (var j = 0; j < cars.length; j++) {
        if (j === i) continue;
        var o = cars[j];
        if (o.road !== r || o.dir !== dir || o.lane !== c.lane) continue;
        var gap = (o.s - s) * dir;
        if (gap > 0 && gap < c.len * 0.5 + o.len * 0.5 + 6 + c.speed * 0.6) {
          target = Math.min(target, Math.max(0, (gap - c.len * 0.5 - o.len * 0.5 - 1.5) * 1.3));
        }
      }
      // R15：车前有玩家（小方）时刹车，不再径直从人身上穿过去
      var PP = XF.player;
      if (PP && !PP.hidden) {
        var latP = r.dir === 'ew' ? (PP.z - r.pos) : (PP.x - r.pos);
        var laneLat = (r.dir === 'ew' ? (dir > 0 ? 1 : -1) : (dir > 0 ? -1 : 1)) * c.offset;
        if (Math.abs(latP - laneLat) < 2.8) {
          var ahead = (r.dir === 'ew' ? (PP.x - s) : (PP.z - s)) * dir;
          if (ahead > 0.4 && ahead < 18) target = Math.min(target, Math.max(0, (ahead - c.len * 0.5 - 1.4) * 0.85));
        }
      }
      c.speed = U.damp(c.speed, target, target < c.speed ? 4.5 : 1.4, dt);
      c.s += c.speed * dt * dir;
      if (c.s > r.to) c.s = r.from + 4 + (c.s - r.to);
      if (c.s < r.from) c.s = r.to - 4 - (r.from - c.s);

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

    // 行人（每帧更新矩阵）
    if (Tr.pedMesh) {
      var pdata = Tr.pedData;
      var _pm = Tr._m4 || (Tr._m4 = new THREE.Matrix4());
      for (var p = 0; p < pdata.length; p++) {
        var pd = pdata[p], rd = pd.road;
        // 刷手机的人会时不时停下来低头刷一会儿
        var moving = true;
        if (pd.phone) {
          pd.waitT -= dt;
          if (pd.waitT <= 0) {
            pd.waiting = !pd.waiting;
            pd.waitT = pd.waiting ? 2.5 + Math.random() * 3.5 : 6 + Math.random() * 12;
          }
          moving = !pd.waiting;
        }
        if (moving) {
          pd.s += pd.speed * (pd.phone ? 0.82 : 1) * dt * pd.dir;
          if (pd.s > rd.to) { pd.s = rd.to; pd.dir = -1; }
          if (pd.s < rd.from) { pd.s = rd.from; pd.dir = 1; }
        }
        var lat = pd.side * pd.lat;
        var x, z, ry;
        if (rd.dir === 'ew') { x = pd.s; z = rd.pos + lat; ry = pd.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
        else { x = rd.pos + lat; z = pd.s; ry = pd.dir > 0 ? 0 : Math.PI; }
        var bob = moving ? Math.abs(Math.sin(pd.s * 2.6 + pd.phase)) * 0.06 : 0;
        var gy = XF.world.groundHeight ? XF.world.groundHeight(x, z) : 0.14;
        // 刷手机 = 上半身往前倾；驻足时倾得更多
        var tilt = pd.phone ? (pd.waiting ? 0.26 : 0.17) : 0;
        _dummy.position.set(x, gy + bob, z);
        _dummy.rotation.order = 'YXZ';
        _dummy.rotation.set(tilt, ry, 0);
        _dummy.scale.set(1, pd.h, 1);
        _dummy.updateMatrix();
        Tr.pedMesh.setMatrixAt(p, _dummy.matrix);
        if (Tr.pedEyes) Tr.pedEyes.setMatrixAt(p, _dummy.matrix);
        if (Tr.pedPhones) {
          // 不刷手机的把手机缩成 0（几何已内嵌在胸前，直接复用身体矩阵）
          if (pd.phone) Tr.pedPhones.setMatrixAt(p, _dummy.matrix);
          else { _pm.makeScale(0, 0, 0); Tr.pedPhones.setMatrixAt(p, _pm); }
        }
      }
      Tr.pedMesh.instanceMatrix.needsUpdate = true;
      if (Tr.pedEyes) Tr.pedEyes.instanceMatrix.needsUpdate = true;
      if (Tr.pedPhones) Tr.pedPhones.instanceMatrix.needsUpdate = true;
    }
  };
})();