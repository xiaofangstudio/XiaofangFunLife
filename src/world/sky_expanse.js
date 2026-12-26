/* 小方趣生活 · 天空王国 160km² 扩展大陆（云上新城）
 * 小说依据：①云脊路纵贯南北、天光坛居中、观云台高塔，楼方方正正且不高，
 * 街道笔直宽敞、树少、高处宁静疏朗；②云上机场、环形行李转盘、无人驾驶出租车是常态，
 * 云基道路网发达，车沿云基边缘走，一侧云田和低矮独立屋舍、一侧云基悬崖；
 * ③云基边缘的爷爷奶奶家：四层现代别墅、大草坪、低矮栅栏和旧木门，后院种菜养鸡，
 * 有狗、猫和村口小店。核心 510×604m 保留，外围铺开 15000×10670m ≈ 160km² 台地。
 * 性能：建筑/树/路人全部 InstancedMesh，按 600m 区块与 1200m 路人半径剔除；碰撞纯数据。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var W = XF.world, U = XF.util, S = W.skycity;
  if (!S) return;

  var OX = S.x, OY = S.y, OZ = S.z;
  // 160km² 浮空台地：核心区处在西南门户位置，新城主体向东北展开
  var X0 = 4000, X1 = 19000, Z0 = -3330, Z1 = 7340;
  var CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
  var TW = X1 - X0, TD = Z1 - Z0;

  function inCore(x, z) { return x > OX - 280 && x < OX + 280 && z > OZ - 250 && z < OZ + 410; }
  function inExpanse(x, z) {
    if (x < X0 || x > X1 || z < Z0 || z > Z1) return false;
    if (Math.abs(x - 3000) < 700 && Math.abs(z - 3000) < 700) return false; // 空铁云上站独立平台
    if (x < 4560 && z < -2100) return false; // R95：西北角留出云海缺口——机场西/北两侧直接临云海（S2 空港快线跨云海驶入）
    return true;
  }
  // 天空王国整片浮空区域（云上中转站小岛 + 160km² 台地 + 西北云海缺口），用于云海显示/跌落托回
  function inSkyZone(x, z) { return x > 3350 && x < 19500 && z > -3850 && z < 7500; }
  var origContains = S.contains, origFloorAt = S.floorAt;
  S.contains = function (x, z) { return origContains(x, z) || inExpanse(x, z); };
  S.floorAt = function (x, z) {
    var y = origFloorAt(x, z);
    if (y > -79) return y;
    return inExpanse(x, z) ? OY + 0.06 : -80;
  };

  var E = {
    x0: X0, x1: X1, z0: Z0, z1: Z1, cx: CX, cz: CZ, w: TW, d: TD,
    areaKm2: +(TW * TD / 1e6).toFixed(1), group: null, chunks: [], pois: [],
    roads: [], stops: [],
    buildingCount: 0, treeCount: 0, npcCount: 0, built: false
  };
  // 小说锚点：云上机场、城心、云脊路、大学、爷爷奶奶云边新家、云田别墅区
  E.airport = { x: X0 + 1250, z: Z0 + 900 };
  E.center = { x: OX + 7000, z: OZ + 2600 };
  E.ridge = { x: OX + 2600, z: OZ + 1200 };
  E.school = { x: OX + 4200, z: OZ + 4100 };
  E.retirement = { x: OX + 10100, z: OZ + 3800 };
  E.farm = { x: OX + 10500, z: OZ - 900 };
  E.newHome = { x: X1 - 1550, z: Z1 - 1570 };
  E.cloudVillage = { x: X1 - 900, z: OZ + 2600 };
  E.commercial = { x: OX + 9800, z: OZ + 1200 };
  E.energy = { x: OX + 2600 + 135, z: Z1 - 700 };
  // R56：天空王国大型生态地标（小说：城市边缘生态公园/实验农场/生态牧场/立体森林温室）
  E.forest = { x: OX + 400, z: OZ + 950, rx: 1350, rz: 820 };      // 云岭森林·自然栖息地
  E.wetland = { x: OX + 7600, z: OZ + 3400, rx: 780, rz: 560 };     // 云海湿地·生态观测站
  E.ranch = { x: OX + 8600, z: OZ - 520, rx: 760, rz: 520 };       // 云顶生态牧场·养殖场
  E.innovation = { x: OX + 3300, z: OZ - 1050 };                   // 新城农业科创中心/立体森林温室
  W.skyExpanse = E;

  // ---------- 材质 ----------
  var M = {};
  function mats() {
    M.ground = new THREE.MeshStandardMaterial({ color: 0xa8c28e, roughness: 0.96, metalness: 0.0 });
    M.road = new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: 0.92, metalness: 0.0 });
    M.roadMain = new THREE.MeshStandardMaterial({ color: 0xcbd2d4, roughness: 0.88, metalness: 0.02 });
    M.line = new THREE.MeshBasicMaterial({ color: 0xf2f6f7 });
    M.stone = new THREE.MeshStandardMaterial({ color: 0xe8dfc8, roughness: 0.9 });
    M.gold = new THREE.MeshStandardMaterial({ color: 0xc9a45c, roughness: 0.35, metalness: 0.7 });
    M.glass = XF.world.glass.mat('pane');
    M.water = new THREE.MeshStandardMaterial({ color: 0x6fc4d8, roughness: 0.16, metalness: 0.28, transparent: true, opacity: 0.85 });
    M.glow = new THREE.MeshBasicMaterial({ color: 0x8fe9ff });
    M.green = new THREE.MeshStandardMaterial({ color: 0x5f9563, roughness: 0.95 });
    M.greenDark = new THREE.MeshStandardMaterial({ color: 0x3f7452, roughness: 0.96 });
    M.greenLight = new THREE.MeshStandardMaterial({ color: 0x86b577, roughness: 0.95 });
    M.trunk = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.9 });
    M.farmland = new THREE.MeshStandardMaterial({ color: 0x9dbd78, roughness: 0.98 });
    M.farmland2 = new THREE.MeshStandardMaterial({ color: 0xc9c66f, roughness: 0.98 });
    M.soil = new THREE.MeshStandardMaterial({ color: 0x9a7a55, roughness: 0.98 });
    M.barn = new THREE.MeshStandardMaterial({ color: 0xb6523f, roughness: 0.85 });
    M.roof = new THREE.MeshStandardMaterial({ color: 0xf1e9d8, roughness: 0.8 });
    M.wet = new THREE.MeshStandardMaterial({ color: 0x2f8fb5, roughness: 0.16, metalness: 0.22, transparent: true, opacity: 0.9 });
    M.animal = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.9 });
    M.animalDark = new THREE.MeshStandardMaterial({ color: 0x5b4a3e, roughness: 0.9 });
    M.pasture = new THREE.MeshStandardMaterial({ color: 0x4a8b3f, roughness: 0.98 });
    M.npc = new THREE.MeshStandardMaterial({ color: 0xe8eef2, roughness: 0.8 });
    M.npcDark = new THREE.MeshStandardMaterial({ color: 0x3a5a6a, roughness: 0.8 });
    M.building = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.04 });
  }

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  var R = rng(88231);
  var PALETTE = [0xf0e9d6, 0xf6f1e6, 0xe6eef2, 0xd9e7e6, 0xe9dfc9, 0xdfe9d4, 0xe4ecef];

  function addMesh(g, m, cast, recv) {
    var o = new THREE.Mesh(g, m);
    o.castShadow = !!cast; o.receiveShadow = recv !== false;
    E.group.add(o); return o;
  }
  function box(w, h, d, x, y, z, m, cast) {
    var g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z);
    return addMesh(g, m, cast !== false, true);
  }
  function sign(text, w, h, x, y, z, ry, opt) {
    opt = opt || {};
    var cv = U.canvas(1024, 256, function (ctx) {
      ctx.fillStyle = opt.bg || '#123f57'; ctx.fillRect(0, 0, 1024, 256);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, 1014, 246);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = opt.fg || '#ffe9b0';
      ctx.font = '900 ' + (opt.size || 86) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      ctx.fillText(text, 512, 128);
    });
    var t = U.tex(cv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; E.group.add(m); return m;
  }

  // ---------- 台地（R95：带西北角云海缺口的多边形，不再是整块 15000×10670 草地） ----------
  var PLATE_OUT = [[4560, Z0], [X1, Z0], [X1, Z1], [X0, Z1], [X0, -2100], [4560, -2100]];
  function buildPlate() {
    var shape = new THREE.Shape();
    for (var p = 0; p < PLATE_OUT.length; p++) {
      var ox = PLATE_OUT[p][0], oz = -PLATE_OUT[p][1];
      if (p === 0) shape.moveTo(ox, oz); else shape.lineTo(ox, oz);
    }
    shape.closePath();
    var g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2); g.translate(0, OY + 0.005, 0);
    var floor = addMesh(g, M.ground, false, true); floor.name = 'skyExpanseFloor';
    // 台体侧缘（沿轮廓一圈，20m 高）
    (function () {
      var pos = [], idx = [], k = 0;
      for (var i = 0; i < PLATE_OUT.length; i++) {
        var a = PLATE_OUT[i], b = PLATE_OUT[(i + 1) % PLATE_OUT.length];
        pos.push(a[0], OY + 0.005, a[1], b[0], OY + 0.005, b[1], b[0], OY - 20, b[1], a[0], OY - 20, a[1]);
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4;
      }
      var wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      wg.setIndex(idx); wg.computeVertexNormals();
      var wm = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: 0x8d97a1, roughness: 0.98, side: THREE.DoubleSide }));
      E.group.add(wm);
    })();
    // 云裙：沿外缘漂一圈云；云海缺口的西/北两条边贴一排低云（机场外侧就是云海）
    var cloud = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.6, depthWrite: false });
    for (var i = 0; i < 46; i++) {
      var a = i / 46 * Math.PI * 2;
      var rr = 1 + R() * 0.12;
      var px = CX + Math.cos(a) * (TW / 2) * rr, pz = CZ + Math.sin(a) * (TD / 2) * rr;
      var puff = new THREE.Mesh(new THREE.SphereGeometry(520 + R() * 260, 10, 6), cloud);
      puff.scale.y = 0.12; puff.position.set(px, OY - 22 - R() * 14, pz);
      E.group.add(puff);
    }
    for (var c2 = 0; c2 < 14; c2++) {
      var cp1 = new THREE.Mesh(new THREE.SphereGeometry(70 + R() * 55, 8, 5), cloud);
      cp1.scale.y = 0.16;
      if (c2 < 7) cp1.position.set(4505 - R() * 40, OY - 8 - R() * 8, Z0 + 40 + c2 * 185);
      else cp1.position.set(X0 + 20 + (c2 - 7) * 86, OY - 8 - R() * 8, -2112 + R() * 12);
      E.group.add(cp1);
    }
  }

  // ---------- 路网（小说：街道笔直宽敞，云脊路纵贯南北） ----------
  var ROAD_X = [OX + 1500, OX + 4200, OX + 7000, OX + 9800];
  var ROAD_Z = [];
  for (var z = Z0 + 900; z < Z1; z += 820) ROAD_Z.push(z);
  var RIDGE_X = OX + 2600; // 云脊路
  function nearRoad(x, z) {
    var i;
    for (i = 0; i < ROAD_X.length; i++) if (Math.abs(x - ROAD_X[i]) < 75) return true;
    for (i = 0; i < ROAD_Z.length; i++) if (Math.abs(z - ROAD_Z[i]) < 65) return true;
    if (Math.abs(x - RIDGE_X) < 95) return true;
    return false;
  }
  function inEll(x, z, c, scale) {
    var dx = (x - c.x) / c.rx, dz = (z - c.z) / c.rz;
    return dx * dx + dz * dz < scale * scale;
  }
  // R56：生态/农牧/地标保护范围——普通住宅格不往森林、湿地、牧场、农场里塞盒子楼
  function inEco(x, z) {
    if (inEll(x, z, E.forest, 1.08)) return true;
    if (inEll(x, z, E.wetland, 1.15)) return true;
    if (Math.abs(x - E.ranch.x) < E.ranch.rx + 60 && Math.abs(z - E.ranch.z) < E.ranch.rz + 60) return true;
    if (Math.abs(x - E.farm.x) < 760 && z > E.farm.z - 180 && z < E.farm.z + 840) return true;
    if (Math.abs(x - E.innovation.x) < 300 && Math.abs(z - E.innovation.z) < 220) return true;
    if (Math.abs(x - E.airport.x - 100) < 760 && Math.abs(z - E.airport.z - 40) < 280) return true;
    if (Math.abs(x - E.newHome.x) < 360 && Math.abs(z - E.newHome.z) < 260) return true;
    return false;
  }
  function buildRoads() {
    var B = W.Builder, bb = new B(), bl = new B();
    var i;
    for (i = 0; i < ROAD_X.length; i++) {
      // R95：最西侧机场路只到云海缺口边（z≥-2040），不再悬在云海上
      var rz0 = (i === 0) ? -2040 : Z0 + 120, rlen = (Z1 - 120) - rz0;
      bb.box(46, 0.08, rlen, ROAD_X[i], OY + 0.07, (rz0 + Z1 - 120) / 2);
      E.roads.push({ id: 'sky_ns_' + i, dir: 'ns', pos: ROAD_X[i], from: rz0, to: Z1 - 120, main: false });
    }
    for (i = 0; i < ROAD_Z.length; i++) {
      if (i === 0) {
        // R95：机场横向路：西端缩到云海缺口外（x≥4600），航站楼/站前广场段让给机场自己的陆侧道路
        bb.box(120, 0.08, 40, 4660, OY + 0.07, ROAD_Z[i]);
        bb.box((X1 - 80) - 5810, 0.08, 40, (5810 + X1 - 80) / 2, OY + 0.07, ROAD_Z[i]);
        E.roads.push({ id: 'sky_ew_0', dir: 'ew', pos: ROAD_Z[i], from: 4600, to: 4720, main: false });
        E.roads.push({ id: 'sky_ew_0e', dir: 'ew', pos: ROAD_Z[i], from: 5810, to: X1 - 80, main: false });
        continue;
      }
      bb.box(TW - 160, 0.08, 40, CX, OY + 0.07, ROAD_Z[i]);
      E.roads.push({ id: 'sky_ew_' + i, dir: 'ew', pos: ROAD_Z[i], from: X0 + 120, to: X1 - 120, main: false });
    }
    bb.box(76, 0.1, TD - 100, RIDGE_X, OY + 0.09, CZ); // 云脊路更宽
    E.roads.push({ id: 'sky_ridge', dir: 'ns', pos: RIDGE_X, from: Z0 + 100, to: Z1 - 100, main: true });
    // 云边新家 / 云田别墅区的进村路：小说里车贴着云基边缘走
    var villageX = E.cloudVillage.x;
    bb.box(28, 0.08, 2100, villageX, OY + 0.075, E.cloudVillage.z + 500);
    E.roads.push({ id: 'sky_village', dir: 'ns', pos: villageX, from: OZ + 1400, to: OZ + 3500, main: false });
    E.group.add(bb.mesh(M.road, false, true));
    // 云脊路中央双黄线 + 机场出租车排队线
    bl.box(0.9, 0.03, TD - 140, RIDGE_X - 1.2, OY + 0.11, CZ);
    bl.box(0.9, 0.03, TD - 140, RIDGE_X + 1.2, OY + 0.11, CZ);
    bl.box(260, 0.03, 1.0, E.airport.x + 90, OY + 0.11, E.airport.z - 34);
    E.group.add(bl.mesh(M.gold, false, false));
    sign('云脊路 · CLOUD RIDGE RD', 46, 5, RIDGE_X, OY + 14, OZ + 1200, 0, { size: 58 });
    sign('云脊路', 46, 5, RIDGE_X, OY + 14, OZ + 4200, 0, { size: 76 });
  }

  // ---------- 建筑：分块实例化 ----------
  var DUMMY = new THREE.Object3D();
  function buildBuildings() {
    var CELL = 600, cols = Math.ceil(TW / CELL), rows = Math.ceil(TD / CELL);
    var geo = new THREE.BoxGeometry(1, 1, 1);
    for (var gx = 0; gx < cols; gx++) {
      for (var gz = 0; gz < rows; gz++) {
        var cx = X0 + gx * CELL + CELL / 2, cz = Z0 + gz * CELL + CELL / 2;
        if (!inExpanse(cx, cz) || inCore(cx, cz)) continue;
        var list = [];
        for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
          var bx = X0 + gx * CELL + 110 + i * 190 + (R() - 0.5) * 24;
          var bz = Z0 + gz * CELL + 110 + j * 190 + (R() - 0.5) * 24;
          if (!inExpanse(bx, bz) || nearRoad(bx, bz)) continue;
          if (inEco(bx, bz)) continue; // 把生态/农牧区整块留给森林、湿地、牧场和田垄
          if (R() < 0.10) continue; // 留出空地：疏朗
          var w = 28 + R() * 22, d = 28 + R() * 22, h = 8 + R() * 7; // 2~4 层，不高
          list.push({ x: bx, z: bz, w: w, h: h, d: d, c: PALETTE[(i * 3 + j + gx + gz) % PALETTE.length] });
        }
        if (!list.length) continue;
        var im = new THREE.InstancedMesh(geo, M.building, list.length);
        im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false;
        for (var k = 0; k < list.length; k++) {
          var b = list[k];
          DUMMY.position.set(b.x, OY + b.h / 2, b.z);
          DUMMY.scale.set(b.w, b.h, b.d);
          DUMMY.rotation.set(0, 0, 0); DUMMY.updateMatrix();
          im.setMatrixAt(k, DUMMY.matrix);
          im.setColorAt(k, new THREE.Color(b.c));
          W.addBox(b.x, b.z, b.w, b.d, OY, OY + b.h, 'building');
        }
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.visible = false;
        E.group.add(im);
        E.chunks.push({ mesh: im, x: cx, z: cz });
        E.buildingCount += list.length;
      }
    }
  }

  // ---------- 树（小说：树少；只在街心花园与农场边缘成片） ----------
  function buildTrees() {
    var spots = [];
    for (var gx = 0; gx < 14; gx++) for (var gz = 0; gz < 9; gz++) {
      if (R() > 0.26) continue;
      var bx = X0 + 850 + gx * 1180 + R() * 320, bz = Z0 + 760 + gz * 1120 + R() * 300;
      if (!inExpanse(bx, bz) || nearRoad(bx, bz) || inEco(bx, bz)) continue;
      for (var k = 0; k < 5; k++) spots.push({ x: bx + (R() - 0.5) * 110, z: bz + (R() - 0.5) * 110 });
    }
    // R56：云岭森林——成片高大云杉（小说：城市边缘大片森林/自然栖息地）
    var fcount = 0;
    for (var fi = 0; fi < 7000 && fcount < 2600; fi++) {
      var fa = R() * Math.PI * 2, fr = Math.sqrt(R()) * 0.96;
      var fx = E.forest.x + Math.cos(fa) * E.forest.rx * fr, fz = E.forest.z + Math.sin(fa) * E.forest.rz * fr;
      if (!inExpanse(fx, fz) || nearRoad(fx, fz)) continue;
      spots.push({ x: fx, z: fz, big: 1 }); fcount++;
    }
    // 云海湿地外围芦苇/灌木林带（中间留出水面和观测栈道）
    for (var wi = 0; wi < 260; wi++) {
      var wa = R() * Math.PI * 2, wr = 0.68 + R() * 0.34;
      var wx2 = E.wetland.x + Math.cos(wa) * E.wetland.rx * wr, wz2 = E.wetland.z + Math.sin(wa) * E.wetland.rz * wr;
      if (!inExpanse(wx2, wz2) || nearRoad(wx2, wz2)) continue;
      if (R() < 0.45) spots.push({ x: wx2, z: wz2, big: 0 });
    }
    // 牧场边果园（成排低矮果树）+ 农场防风林
    for (var oi = 0; oi < 5; oi++) for (var oj = 0; oj < 10; oj++) {
      spots.push({ x: E.ranch.x - E.ranch.rx + 40 + oi * 36, z: E.ranch.z - E.ranch.rz - 70 - oj * 26, big: 0 });
    }
    for (var ti = 0; ti < 26; ti++) {
      var tz2 = E.farm.z - 130 - ti * 34;
      spots.push({ x: E.farm.x - 720, z: tz2, big: 1 });
      spots.push({ x: E.farm.x + 720, z: tz2, big: 1 });
    }
    if (!spots.length) return;
    var trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.34, 5, 7), M.trunk, spots.length);
    var crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.9, 1), M.green, spots.length);
    var crown2 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.5, 7.4, 7), M.greenDark, spots.length);
    trunk.frustumCulled = false; crown.frustumCulled = false; crown2.frustumCulled = false;
    for (var i = 0; i < spots.length; i++) {
      var s = spots[i], sc0 = s.big ? 1.55 : 0.82;
      DUMMY.scale.set(sc0 * 0.9, sc0, sc0 * 0.9); DUMMY.rotation.set(0, 0, 0);
      DUMMY.position.set(s.x, OY + 2.5 * sc0, s.z); DUMMY.updateMatrix(); trunk.setMatrixAt(i, DUMMY.matrix);
      DUMMY.position.set(s.x, OY + 6.1 * sc0, s.z); DUMMY.scale.set(sc0, 0.85 * sc0, sc0); DUMMY.updateMatrix(); crown.setMatrixAt(i, DUMMY.matrix);
      DUMMY.position.set(s.x, OY + 7.4 * sc0, s.z); DUMMY.scale.set(sc0, sc0, sc0); DUMMY.updateMatrix(); crown2.setMatrixAt(i, DUMMY.matrix);
      if (s.big) W.addCircle(s.x, s.z, 0.6, OY, OY + 5, 'tree');
    }
    trunk.instanceMatrix.needsUpdate = true; crown.instanceMatrix.needsUpdate = true; crown2.instanceMatrix.needsUpdate = true;
    E.group.add(trunk); E.group.add(crown); E.group.add(crown2); E.treeCount = spots.length;
  }

  // ---------- R56：天空王国的“非楼群”国土——森林/湿地栖息地、生态牧场养殖场、立体森林温室、生态农场 ----------
  function buildCountryside() {
    var fx = E.forest.x, fz = E.forest.z;
    var forestFloor = new THREE.Mesh(new THREE.CircleGeometry(1, 48), M.greenDark);
    forestFloor.rotation.x = -Math.PI / 2; forestFloor.scale.set(E.forest.rx * 1.02, E.forest.rz * 1.02, 1);
    forestFloor.position.set(fx, OY + 0.10, fz); E.group.add(forestFloor);
    var rim = new THREE.Mesh(new THREE.CircleGeometry(1, 48), M.greenLight);
    rim.rotation.x = -Math.PI / 2; rim.scale.set(E.forest.rx * 1.13, E.forest.rz * 1.13, 1);
    rim.position.set(fx, OY + 0.085, fz); E.group.add(rim);
    sign('云岭森林 · 自然栖息地', 76, 8, fx, OY + 18, fz + E.forest.rz + 34, 0, { size: 62, bg: '#1f5a3b' });
    E.pois.push({ x: fx, z: fz, name: '云岭森林 · 自然栖息地', kind: 'park', sub: '成片云杉林 · 林间步道 · 野生动物栖息地', area: '西郊' });

    // 云海湿地：浅水面 + 芦苇带 + 木栈道 + 生态观测站
    var wx = E.wetland.x, wz = E.wetland.z;
    var mud = new THREE.Mesh(new THREE.CircleGeometry(1, 42), M.greenLight);
    mud.rotation.x = -Math.PI / 2; mud.scale.set(E.wetland.rx * 1.04, E.wetland.rz * 1.04, 1); mud.position.set(wx, OY + 0.085, wz); E.group.add(mud);
    var pond = new THREE.Mesh(new THREE.CircleGeometry(1, 42), M.wet);
    pond.rotation.x = -Math.PI / 2; pond.scale.set(E.wetland.rx * 0.66, E.wetland.rz * 0.62, 1); pond.position.set(wx, OY + 0.12, wz); E.group.add(pond);
    // 木栈道（横穿湿地）+ 观鸟/生态观测小屋 + 瞭望塔
    box(E.wetland.rx * 1.5, 0.35, 5.5, wx, OY + 1.05, wz - 40, M.stone, false);
    for (var bp = -5; bp <= 5; bp++) box(0.5, 1.3, 0.5, wx + bp * 110, OY + 0.65, wz - 40, M.trunk, false);
    box(18, 9, 12, wx + E.wetland.rx * 0.62, OY + 4.5, wz + 120, M.stone, true);
    box(20, 1.0, 14, wx + E.wetland.rx * 0.62, OY + 9.2, wz + 120, M.roof, false);
    sign('生态观测站', 20, 3.6, wx + E.wetland.rx * 0.62, OY + 8.0, wz + 126.2, 0, { size: 56, bg: '#1f5a6b' });
    box(8, 14, 8, wx - E.wetland.rx * 0.55, OY + 7, wz - 130, M.trunk, false);
    box(13, 0.8, 13, wx - E.wetland.rx * 0.55, OY + 14.2, wz - 130, M.roof, false);
    for (var rd = 0; rd < 46; rd++) {
      var ra = (rd * 2.399) % 6.28, rr = 0.72 + (rd % 7) * 0.035;
      var rx2 = wx + Math.cos(ra) * E.wetland.rx * rr, rz2 = wz + Math.sin(ra) * E.wetland.rz * rr;
      if (Math.abs(rx2 - wx) < 320 && Math.abs(rz2 - (wz - 40)) < 12) continue;
      box(1.1, 4.2 + (rd % 3), 1.1, rx2, OY + 2.2, rz2, M.green, false);
    }
    // 低空水鸟（白色小盒，停在浅水/芦苇边）
    for (var bd = 0; bd < 18; bd++) {
      var ba = bd * 1.37, br = 0.25 + (bd % 4) * 0.12;
      box(1.8, 0.8, 0.8, wx + Math.cos(ba) * E.wetland.rx * br, OY + 0.65, wz + Math.sin(ba) * E.wetland.rz * br, M.animal, false);
    }
    sign('云海湿地 · 自然栖息地', 72, 8, wx, OY + 17, wz + E.wetland.rz + 30, 0, { size: 62, bg: '#1f5a6b' });
    E.pois.push({ x: wx, z: wz, name: '云海湿地 · 自然栖息地', kind: 'park', sub: '浅水湖 · 芦苇荡 · 生态观测站 · 观鸟栈道', area: '东郊' });

    // 云顶生态牧场·养殖场（小说：天空王国生态牧场，云顶雪花牛，生态评级 A+）
    var ax = E.ranch.x, az = E.ranch.z, arx = E.ranch.rx, arz = E.ranch.rz;
    var pasture = new THREE.Mesh(new THREE.PlaneGeometry(arx * 2, arz * 2), M.pasture);
    pasture.rotation.x = -Math.PI / 2; pasture.position.set(ax, OY + 0.09, az); E.group.add(pasture);
    // 白色木围栏（牧场四周，留南门）
    for (var fxp = -arx; fxp <= arx; fxp += 48) {
      box(1.0, 1.9, 1.0, ax + fxp, OY + 0.95, az - arz, M.roof, false);
      box(1.0, 1.9, 1.0, ax + fxp, OY + 0.95, az + arz, M.roof, false);
      if (Math.abs(fxp) > 40) box(48, 0.35, 0.25, ax + fxp, OY + 1.4, az + arz, M.roof, false);
    }
    for (var fzp = -arz; fzp <= arz; fzp += 48) {
      box(1.0, 1.9, 1.0, ax - arx, OY + 0.95, az + fzp, M.roof, false);
      box(1.0, 1.9, 1.0, ax + arx, OY + 0.95, az + fzp, M.roof, false);
      box(0.25, 0.35, 48, ax - arx, OY + 1.4, az + fzp, M.roof, false);
      box(0.25, 0.35, 48, ax + arx, OY + 1.4, az + fzp, M.roof, false);
    }
    // 三座红墙白顶牛舍 + 两座青贮塔 + 风车提水
    [-arx * 0.52, 0, arx * 0.52].forEach(function (dx, bi) {
      box(86, 13, 34, ax + dx, OY + 6.5, az - arz * 0.12, M.barn, true);
      var roofG = new THREE.ConeGeometry(1, 1, 4); roofG.rotateY(Math.PI / 4);
      box(98, 1.0, 42, ax + dx, OY + 13.4, az - arz * 0.12, M.roof, false);
      box(20, 5.6, 0.4, ax + dx, OY + 3.0, az - arz * 0.12 + 17.3, M.roof, false);
      XF.world && W.addBox && W.addBox(ax + dx, az - arz * 0.12, 90, 38, OY, OY + 13.5, 'barn');
    });
    [-arx * 0.82, -arx * 0.68].forEach(function (dx) {
      var sg = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 26, 14), M.roof);
      sg.position.set(ax + dx, OY + 13, az - arz * 0.05); E.group.add(sg);
      var sgc = new THREE.Mesh(new THREE.ConeGeometry(10, 5, 14), M.barn);
      sgc.position.set(ax + dx, OY + 28.4, az - arz * 0.05); E.group.add(sgc);
    });
    box(1.2, 18, 1.2, ax + arx * 0.74, OY + 9, az - arz * 0.08, M.trunk, false);
    // 风车提水：三片斜向叶片（几何体先旋转再平移，避免绕世界原点乱转）
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.4, 10), M.roof);
    hub.rotation.z = Math.PI / 2; hub.position.set(ax + arx * 0.74, OY + 18, az - arz * 0.08); E.group.add(hub);
    for (var wb = 0; wb < 3; wb++) {
      var bg2 = new THREE.BoxGeometry(8.2, 1.05, 0.22); bg2.translate(4.4, 0, 0); bg2.rotateZ(wb * Math.PI * 2 / 3);
      var bm = new THREE.Mesh(bg2, M.roof); bm.position.set(ax + arx * 0.74, OY + 18, az - arz * 0.08); E.group.add(bm);
    }
    // 牛群（白底黑斑的“云顶雪花牛”）：InstancedMesh 身体 + 头
    var COW = 46, cowB = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1.45, 1.25), M.animal, COW);
    var cowH = new THREE.InstancedMesh(new THREE.BoxGeometry(1.05, 0.95, 0.9), M.animalDark, COW);
    for (var ci = 0; ci < COW; ci++) {
      var ca = (ci * 2.17) % 6.283, cr = 0.22 + ((ci * 37) % 100) / 160;
      var cxp = ax + Math.cos(ca) * arx * cr * 0.86, czp = az + Math.sin(ca) * arz * cr * 0.8;
      if (czp < az - arz * 0.05) czp += arz * 0.05;
      DUMMY.rotation.set(0, ca, 0); DUMMY.scale.set(1, 1, 1);
      DUMMY.position.set(cxp, OY + 1.15, czp); DUMMY.updateMatrix(); cowB.setMatrixAt(ci, DUMMY.matrix);
      DUMMY.position.set(cxp + Math.cos(ca) * 1.55, OY + 1.45, czp - Math.sin(ca) * 1.55); DUMMY.updateMatrix(); cowH.setMatrixAt(ci, DUMMY.matrix);
    }
    cowB.instanceMatrix.needsUpdate = true; cowH.instanceMatrix.needsUpdate = true;
    E.group.add(cowB); E.group.add(cowH);
    sign('云顶生态牧场 · 养殖场', 78, 9, ax, OY + 17, az + arz + 28, 0, { size: 64, bg: '#7a3c2c' });
    sign('云顶雪花牛 · 生态评级 A+', 46, 5, ax, OY + 18, az - arz * 0.12 + 27, 0, { size: 52, bg: '#3b6b4a' });
    E.pois.push({ x: ax, z: az, name: '云顶生态牧场 · 养殖场', kind: 'park', sub: '云顶雪花牛 · 牛舍 · 青贮塔 · 牧场生态评级 A+', area: '东郊' });

    // 新城农业科创中心 · 立体森林温室（玻璃穹顶 + 两座温室大棚 + 水培塔）
    var ix = E.innovation.x, iz = E.innovation.z;
    var glassDome = new THREE.Mesh(new THREE.SphereGeometry(34, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.glass);
    glassDome.position.set(ix, OY + 1.2, iz); E.group.add(glassDome);
    var domeBase = new THREE.Mesh(new THREE.CylinderGeometry(35, 35, 2.6, 28), M.stone);
    domeBase.position.set(ix, OY + 1.3, iz); E.group.add(domeBase);
    for (var gi = 0; gi < 10; gi++) {
      var ga = gi / 10 * Math.PI * 2;
      box(3.1, 15 + (gi % 3) * 4, 3.1, ix + Math.cos(ga) * 18, OY + 3, iz + Math.sin(ga) * 18, M.green, false);
    }
    [-1, 1].forEach(function (side) {
      box(74, 1.2, 26, ix + side * 88, OY + 7.0, iz + 56, M.roof, false);
      box(74, 0.4, 26, ix + side * 88, OY + 0.6, iz + 56, M.green, false);
      for (var gp = -3; gp <= 3; gp++) {
        box(1.2, 7, 1.2, ix + side * 88 + gp * 11, OY + 3.6, iz + 43.2, M.glass, false);
        box(1.2, 7, 1.2, ix + side * 88 + gp * 11, OY + 3.6, iz + 68.8, M.glass, false);
      }
      for (var row = 0; row < 4; row++) box(64, 1.4 + (row % 2), 2.8, ix + side * 88, OY + 1.5, iz + 48 + row * 5.2, M.greenDark, false);
    });
    box(10, 26, 10, ix - 52, OY + 13, iz - 52, M.stone, false);
    for (var hy = 0; hy < 4; hy++) box(13, 5, 13, ix - 52, OY + 3 + hy * 6, iz - 52, M.green, false);
    sign('新城农业科创中心 · 立体森林温室', 96, 9, ix, OY + 40, iz + 40, 0, { size: 62, bg: '#1f5a3b' });
    E.pois.push({ x: ix, z: iz, name: '新城农业科创中心 · 立体森林温室', kind: 'park', sub: '发光蘑菇 · 水培塔 · 玻璃温室 · 基因改良作物', area: '北郊' });
  }

  // ---------- R58：天空王国国土景观层——起伏丘陵/花海/步道/观景台/风车/草垛/低云，让大片平地不再是“平地上摆几个盒子” ----------
  function buildVista() {
    var rv = rng(58217);
    // 1) 起伏丘陵：压扁的半球，分布在生态区外圈和林缘，打破绝对平面
    var hillMats = [M.green, M.greenDark, M.greenLight, new THREE.MeshStandardMaterial({ color: 0x77a96e, roughness: 0.97 })];
    var hills = [
      [E.forest.x - 900, E.forest.z - 480, 560, 96], [E.forest.x + 420, E.forest.z - 620, 480, 76], [E.forest.x - 280, E.forest.z + 540, 520, 88],
      [E.wetland.x - 520, E.wetland.z + 390, 420, 62], [E.wetland.x + 500, E.wetland.z - 360, 460, 70],
      [E.ranch.x - 520, E.ranch.z + 400, 380, 56], [E.ranch.x + 560, E.ranch.z - 330, 440, 72],
      [E.innovation.x - 620, E.innovation.z - 430, 500, 78], [E.innovation.x + 540, E.innovation.z - 500, 420, 64],
      [E.farm.x - 700, E.farm.z + 760, 560, 84], [E.farm.x + 640, E.farm.z + 620, 480, 68],
      [OX + 300, OZ - 700, 520, 80], [X1 - 450, OZ - 500, 500, 86], [OX + 500, Z1 - 520, 580, 104]
    ];
    hills.forEach(function (h, i) {
      var hm = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), hillMats[i % hillMats.length]);
      hm.scale.set(h[2], h[3], h[2] * 0.82); hm.position.set(h[0], OY + 0.02, h[1]); hm.receiveShadow = true; E.group.add(hm);
    });
    // 2) 花海：森林南缘、湿地入口、牧场外侧、农场田埂（InstancedMesh 小色块，成本低）
    var flowers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.62, 0.42), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), 900);
    var cols = [0xffd84a, 0xff8fb8, 0xf6f2ff, 0x9fd4ff, 0xff9f5a, 0xc6a2ff];
    var zoneC = [[E.forest.x, E.forest.z + E.forest.rz - 90, E.forest.rx * 0.8, 150], [E.wetland.x, E.wetland.z + E.wetland.rz - 70, E.wetland.rx * 0.8, 180], [E.ranch.x, E.ranch.z + E.ranch.rz - 50, E.ranch.rx * 0.85, 160], [E.farm.x, E.farm.z - 860, 700, 120]];
    var fc = new THREE.Color();
    for (var fi = 0; fi < 900; fi++) {
      var zc = zoneC[fi % zoneC.length];
      var fx2 = zc[0] + (rv() - 0.5) * 2 * zc[2], fz2 = zc[1] + (rv() - 0.5) * 2 * zc[3];
      var fh2 = 0.5 + rv() * 0.6;
      DUMMY.position.set(fx2, OY + fh2 / 2, fz2); DUMMY.rotation.set(0, rv() * 6.28, 0); DUMMY.scale.set(1.2 + rv() * 1.4, fh2 / 0.62, 1.2 + rv() * 1.4); DUMMY.updateMatrix();
      flowers.setMatrixAt(fi, DUMMY.matrix); fc.setHex(cols[fi % cols.length]); flowers.setColorAt(fi, fc);
    }
    flowers.instanceMatrix.needsUpdate = true; if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true; E.group.add(flowers);
    // 3) 林间/湿地/牧场步道与观景平台
    box(E.forest.rx * 1.5, 0.22, 9, E.forest.x, OY + 0.16, E.forest.z + 220, M.stone, false);
    box(10, 0.22, E.forest.rz * 0.95, E.forest.x + 160, OY + 0.165, E.forest.z + 380, M.stone, false);
    box(52, 0.3, 30, E.wetland.x, OY + 0.2, E.wetland.z + 40, M.stone, false);
    for (var bn = -2; bn <= 2; bn++) box(7, 0.9, 1.2, E.wetland.x - 24 + bn * 11, OY + 0.75, E.wetland.z + 54, M.trunk, false);
    box(34, 0.18, 8, E.wetland.x, OY + 0.3, E.wetland.z + 175, M.stone, false);
    // 湿地观景凉亭（木柱 + 蓝灰顶）
    [-8, 8].forEach(function (dx) { box(1.1, 6, 1.1, E.wetland.x + dx, OY + 3, E.wetland.z + 190, M.trunk, false); });
    box(22, 0.8, 12, E.wetland.x, OY + 6.4, E.wetland.z + 190, M.roof, false);
    box(14, 0.5, 1.2, E.wetland.x, OY + 1.1, E.wetland.z + 190, M.trunk, false);
    // 4) 牧场景观：干草垛、饮水槽、风车群、挤奶厅小招牌
    var hayM = new THREE.MeshStandardMaterial({ color: 0xd9b35a, roughness: 0.95 });
    for (var hy2 = 0; hy2 < 18; hy2++) {
      var hx2 = E.ranch.x + (rv() - 0.5) * E.ranch.rx * 1.5, hz2 = E.ranch.z + 80 + rv() * E.ranch.rz * 0.7;
      var roll = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 5.2, 12), hayM);
      roll.rotation.z = Math.PI / 2; roll.position.set(hx2, OY + 4.3, hz2); E.group.add(roll);
    }
    for (var wt = 0; wt < 3; wt++) {
      var wx2 = E.ranch.x - 380 + wt * 380, wz2 = E.ranch.z - E.ranch.rz - 170 - (wt % 2) * 80;
      box(2.4, 54, 2.4, wx2, OY + 27, wz2, M.roof, false);
      var hubM = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3.6, 12), M.gold); hubM.rotation.x = Math.PI / 2; hubM.position.set(wx2, OY + 52, wz2 + 2.4); E.group.add(hubM);
      for (var bl = 0; bl < 3; bl++) {
        var bladeG = new THREE.BoxGeometry(3.6, 26, 0.6); bladeG.translate(0, 14, 0); bladeG.rotateZ(bl * Math.PI * 2 / 3);
        var bm2 = new THREE.Mesh(bladeG, M.roof); bm2.position.set(wx2, OY + 52, wz2 + 3.2); E.group.add(bm2);
      }
    }
    // 5) 岩石、灌木、路灯、长椅：散布在生态区步道边
    for (var rk2 = 0; rk2 < 70; rk2++) {
      var rzx = [E.forest.x, E.wetland.x, E.ranch.x, E.innovation.x][rk2 % 4] + (rv() - 0.5) * 1500;
      var rzz = [E.forest.z, E.wetland.z, E.ranch.z, E.innovation.z][rk2 % 4] + (rv() - 0.5) * 900;
      var rm = new THREE.Mesh(new THREE.DodecahedronGeometry(5 + rv() * 9, 0), M.stone);
      rm.position.set(rzx, OY + 2.5, rzz); rm.scale.y = 0.55 + rv() * 0.4; rm.rotation.y = rv() * 6; E.group.add(rm);
    }
    [E.forest.x - 420, E.forest.x + 420, E.wetland.x - 360, E.wetland.x + 360, E.ranch.x - 300, E.ranch.x + 300].forEach(function (lx2, li) {
      var lz2 = [E.forest.z + 300, E.forest.z + 300, E.wetland.z + 170, E.wetland.z + 170, E.ranch.z + E.ranch.rz - 60, E.ranch.z + E.ranch.rz - 60][li];
      box(1.0, 12, 1.0, lx2, OY + 6, lz2, M.trunk, false);
      var lamp = new THREE.Mesh(new THREE.SphereGeometry(2.0, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c4 })); lamp.position.set(lx2, OY + 12.6, lz2); E.group.add(lamp);
    });
    // 6) 低空云团：抬高到 35-90m，白云圆滚滚地绕在山丘/森林/牧场上空（无碰撞，不挡路）
    var cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.78, depthWrite: false, emissive: 0xffffff, emissiveIntensity: 0.18 });
    for (var cl2 = 0; cl2 < 26; cl2++) {
      var ccx = OX + 600 + rv() * (X1 - OX - 1200), ccz = OZ - 1800 + rv() * 5000, ccy = OY + 48 + rv() * 55;
      if (Math.hypot(ccx - (OX + 5200), ccz - (OZ + 1400)) < 900) continue;
      var cg = new THREE.Group();
      for (var pp2 = 0; pp2 < 4; pp2++) {
        var puffM = new THREE.Mesh(new THREE.SphereGeometry(18 + rv() * 16, 12, 8), cloudMat);
        puffM.position.set((pp2 - 1.5) * 24 + rv() * 10, rv() * 8, rv() * 16 - 8); puffM.scale.y = 0.62; cg.add(puffM);
      }
      cg.position.set(ccx, ccy, ccz); E.group.add(cg);
    }
    // 7) 生态区入口牌与指路牌（看起来像正经景区，而不是荒郊野外）
    sign('云岭森林步道  ↗ 观景台 · 自然栖息地', 48, 5, E.forest.x, OY + 9, E.forest.z - E.forest.rz - 36, 0, { size: 46, bg: '#245f3f' });
    sign('云海湿地景区  → 栈道 · 观鸟台 · 生态观测站', 52, 5, E.wetland.x, OY + 9, E.wetland.z - E.wetland.rz - 34, 0, { size: 44, bg: '#1f5a6b' });
    sign('云顶牧场参观区  → 奶牛舍 · 挤奶厅 · 干草场', 50, 5, E.ranch.x, OY + 9, E.ranch.z + E.ranch.rz + 52, 0, { size: 44, bg: '#7a3c2c' });
  }

  // ---------- 地标：天光坛 / 学院 / 老年社区 / 农场 / 能源区 ----------
  function buildLandmarks() {
    var B = W.Builder, bb = new B(), glowB = new B();
    // 天光坛：城市中心大广场 + 音乐矩阵喷泉 + 全息雕塑
    var tx = OX + 7000, tz = OZ + 2600;
    var disc = new THREE.Mesh(new THREE.CylinderGeometry(260, 260, 0.3, 48), M.stone);
    disc.position.set(tx, OY + 0.15, tz); disc.receiveShadow = true; E.group.add(disc);
    var pool = new THREE.Mesh(new THREE.CylinderGeometry(72, 72, 0.4, 36), M.water);
    pool.position.set(tx, OY + 0.35, tz); E.group.add(pool);
    for (var i = 0; i < 16; i++) {
      var a = i / 16 * Math.PI * 2;
      glowB.box(1.2, 6, 1.2, tx + Math.cos(a) * 78, OY + 3, tz + Math.sin(a) * 78);
    }
    E.group.add(glowB.mesh(M.glow, false, false));
    var holo = new THREE.Mesh(new THREE.IcosahedronGeometry(16, 1), M.glass);
    holo.position.set(tx, OY + 30, tz); E.group.add(holo);
    sign('天光坛 · 新生纪中央广场', 100, 10, tx, OY + 18, tz + 250, 0, { size: 66, bg: '#0f4f6b' });
    E.pois.push({ x: tx, z: tz, name: '天光坛', kind: 'plaza', sub: '中央广场 · 音乐喷泉 · 全息雕塑', area: '城心' });

    // 天空学院：主塔 + 教学楼
    var ax = OX + 4200, az = OZ + 5200;
    bb.box(120, 10, 120, ax, OY + 5, az);
    bb.box(56, 46, 56, ax - 90, OY + 23, az + 40);
    bb.box(20, 72, 20, ax - 90, OY + 46, az + 40);
    bb.box(90, 16, 60, ax + 90, OY + 8, az - 30);
    sign('天空学院', 54, 8, ax, OY + 54, az + 90, 0, { size: 80 });
    E.pois.push({ x: ax, z: az, name: '天空学院', kind: 'school', sub: '主塔 · 教学楼 · 图书馆', area: '文教区' });

    // 老年社区：低层住宅 + 花园（小说：爷爷奶奶住这里）
    var vx = OX + 9400, vz = OZ + 5400;
    for (var k = 0; k < 6; k++) bb.box(46, 9, 30, vx + (k % 3) * 70, OY + 4.5, vz + Math.floor(k / 3) * 70);
    sign('云栖老年社区', 56, 7, vx + 70, OY + 22, vz - 70, 0, { size: 62 });
    E.pois.push({ x: vx + 70, z: vz + 35, name: '云栖老年社区', kind: 'home', sub: '低层住宅 · 花园 · 棋室', area: '西区' });

    // 生态农场：东部边缘整齐田垄（小说：城市边缘生态公园和实验农场）
    var fx = OX + 10500, fz = OZ - 900;
    for (var r = 0; r < 9; r++) {
      var field = new THREE.Mesh(new THREE.PlaneGeometry(1400, 62), M.farmland);
      field.rotation.x = -Math.PI / 2; field.position.set(fx, OY + 0.08, fz + r * 92);
      E.group.add(field);
    }
    sign('新城生态农场 · 实验田', 70, 8, fx, OY + 16, fz - 140, 0, { size: 58 });
    E.pois.push({ x: fx, z: fz + 300, name: '新城生态农场', kind: 'park', sub: '实验田 · 生态公园', area: '东郊' });

    // 能源区：北缘雪山脚下（小说：蓝石没了，换成干净的新能源设施）
    var nx = OX + 2600, nz = Z1 - 700;
    for (var q = 0; q < 4; q++) bb.box(34, 26, 34, nx + q * 90, OY + 13, nz);
    sign('新城清洁能源区', 60, 7, nx + 135, OY + 44, nz, 0, { size: 60 });
    E.pois.push({ x: nx + 135, z: nz, name: '清洁能源区', kind: 'landmark', sub: '雪山脚下 · 干净能源', area: '北缘' });

    // 云上机场（R92 重建：航站楼 / 机坪 / 塔台 / 陆侧接驳）
    var ap = E.airport;
    if (XF.world.buildSkyAirport) XF.world.buildSkyAirport(E);
    E.pois.push({ x: ap.x, z: ap.z - 30, name: '天空王国 · 云上机场', kind: 'station', sub: '航站楼 · 环形行李转盘 · S1 / S2 空港快线 · 出租车', area: '空港' });

    // 云基边缘新家：四层现代别墅、大草坪、低矮栅栏、旧木门、菜地鸡圈狗屋、村口小店
    var nh = E.newHome;
    var lawn = new THREE.Mesh(new THREE.PlaneGeometry(300, 210), M.green);
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(nh.x + 20, OY + 0.06, nh.z + 18); E.group.add(lawn);
    bb.box(86, 17, 68, nh.x, OY + 8.5, nh.z);
    bb.box(52, 17, 46, nh.x - 58, OY + 8.5, nh.z + 26);
    for (var wy = 1; wy <= 3; wy++) box(88, 0.35, 70, nh.x, OY + wy * 4.25, nh.z, M.stone, false);
    box(8, 2.2, 0.3, nh.x, OY + 1.1, nh.z + 34.2, M.trunk, false); // 旧木门
    sign('云边新家 · 四层小楼', 56, 8, nh.x, OY + 24, nh.z + 10, 0, { size: 58, bg: '#7a5a35' });
    // 低矮栅栏（小说里和四层大宅形成反差：只有旧木门显眼）
    for (var fx = -140; fx <= 160; fx += 14) {
      box(0.22, 1.1, 0.22, nh.x + fx, OY + 0.55, nh.z - 90, M.trunk, false);
      box(0.22, 1.1, 0.22, nh.x + fx, OY + 0.55, nh.z + 126, M.trunk, false);
    }
    for (var fz = -90; fz <= 126; fz += 14) {
      box(0.22, 1.1, 0.22, nh.x - 140, OY + 0.55, nh.z + fz, M.trunk, false);
      box(0.22, 1.1, 0.22, nh.x + 160, OY + 0.55, nh.z + fz, M.trunk, false);
    }
    // 后院菜地、鸡圈、狗屋、村口小店
    for (var gr = 0; gr < 6; gr++) {
      var bed = new THREE.Mesh(new THREE.PlaneGeometry(66, 12), M.farmland);
      bed.rotation.x = -Math.PI / 2; bed.position.set(nh.x - 70, OY + 0.08, nh.z - 62 + gr * 18); E.group.add(bed);
    }
    box(20, 3, 16, nh.x + 92, OY + 1.5, nh.z + 66, M.trunk, false);
    sign('鸡圈', 12, 3, nh.x + 92, OY + 4.4, nh.z + 74, 0, { size: 62, bg: '#6a4b2e' });
    box(7, 4, 7, nh.x + 122, OY + 2, nh.z + 12, M.trunk, false);
    box(26, 7, 18, nh.x + 168, OY + 3.5, nh.z - 46, M.stone, false);
    sign('村口小店', 20, 4, nh.x + 168, OY + 9, nh.z - 36, 0, { size: 62, bg: '#2f6b4a' });
    E.pois.push({ x: nh.x, z: nh.z, name: '云边新家 · 爷爷奶奶家', kind: 'home', sub: '四层现代别墅 · 大草坪 · 旧木门', area: '云基边缘' });
    E.pois.push({ x: nh.x + 168, z: nh.z - 46, name: '村口小店', kind: 'shop', sub: '云边村口 · 零食 / 日用品', area: '云基边缘' });

    // 云田低矮独立屋舍：一侧云田、一侧云基悬崖，出租车沿边缘走
    var cv = E.cloudVillage;
    for (var hi = 0; hi < 8; hi++) {
      var hx = cv.x + (hi % 2) * 520 + (R() - 0.5) * 40;
      var hz = OZ + 1500 + Math.floor(hi / 2) * 620 + (R() - 0.5) * 40;
      box(40 + R() * 18, 8 + R() * 4, 34 + R() * 14, hx, OY + 5, hz, M.stone, false);
    }
    for (var cf = 0; cf < 7; cf++) {
      var field2 = new THREE.Mesh(new THREE.PlaneGeometry(420, 56), M.farmland);
      field2.rotation.x = -Math.PI / 2; field2.position.set(cv.x - 420, OY + 0.08, OZ + 1600 + cf * 240); E.group.add(field2);
    }
    E.pois.push({ x: cv.x, z: cv.z, name: '云田别墅区', kind: 'home', sub: '低矮独立屋舍 · 一侧云田一侧悬崖', area: '云基边缘' });

    // 打车 / 巴士候车点：无人驾驶出租车是天空王国常态
    [
      { name: '机场出租车 / 巴士站', x: ap.x + 20, z: ap.z + 30 },
      { name: '天光坛打车点', x: E.center.x + 220, z: E.center.z + 80 },
      { name: '云脊路打车点', x: RIDGE_X + 40, z: OZ + 2400 },
      { name: '天空学院站', x: E.school.x, z: E.school.z + 140 },
      { name: '云边新家站', x: nh.x - 180, z: nh.z + 70 },
      { name: '商业街站', x: E.commercial.x, z: E.commercial.z + 80 }
    ].forEach(function (st, si) {
      box(14, 0.4, 5, st.x, OY + 2.6, st.z, M.stone, false);
      box(0.25, 2.6, 0.25, st.x - 6, OY + 1.3, st.z, M.stone, false);
      box(0.25, 2.6, 0.25, st.x + 6, OY + 1.3, st.z, M.stone, false);
      sign(st.name, 20, 3, st.x, OY + 3.6, st.z, 0, { size: 48, bg: '#0f6d86' });
      st.id = 'sky_stop_' + si; E.stops.push(st);
      E.pois.push({ x: st.x, z: st.z, name: st.name, kind: 'station', sub: '无人驾驶出租车 / 云海大巴', area: '公共交通' });
    });

    E.group.add(bb.mesh(M.stone, true, true));
  }

  // ---------- 路人：小说设定 2000 多居民，随机生成、不显示人名 ----------
  // R95：旧版是"白胶囊+白球"（圆柱 InstancedMesh），航站楼大厅里看着像一群白衣幽灵。
  // 现在改成「腿 / 躯干+双臂 / 头 / 头发」四件套拼出的方块小人（比例同方族人物），衣服换成彩色；
  // 机场场区、云上中转站站房不随机刷路人——航站楼里改为在候机座椅、值机/安检/登机口、巴士湾精确摆"候车旅客"。
  var npcs = [], npcParts = [], npcTick = 0;
  var CLOTHES = [0xe8ecef, 0x3d7fae, 0xc9564a, 0x4a8f68, 0xdfa03c, 0x7a63b2, 0x2f6d8f, 0xc97a9a, 0x6c7a89, 0xd9e2e6, 0x9a6a46, 0x466f4c, 0xefe4cd, 0x36424e, 0xb84a40, 0x3a8ea4, 0xf0b64a, 0x5b5f9e];
  var PANTS = [0x2c3641, 0x3b4c5e, 0x454b54, 0x1f2a33, 0x5a4a3c, 0x2d4257, 0x6a6f75];
  var SKINS = [0xf2d6bd, 0xe2bb96, 0xc99a72, 0xf6e2cf, 0xd8a97f];
  var HAIRS = [0x1e1b1a, 0x2b2320, 0x3a2c22, 0x121212, 0x4a3a2c, 0x6b6258, 0x8a8078];
  function npcBan(x, z) {
    if (Math.abs(x - E.airport.x - 20) < 470 && Math.abs(z - E.airport.z + 10) < 330) return true; // 云上机场场区
    if (Math.abs(x - OX) < 250 && Math.abs(z - OZ) < 260) return true; // 云上中转站站房
    return false;
  }
  function npcPart(k, part, x, y, z, yaw, sx, sy, sz) {
    DUMMY.position.set(x, y, z); DUMMY.rotation.set(0, yaw || 0, 0); DUMMY.scale.set(sx, sy, sz); DUMMY.updateMatrix();
    npcParts[part].setMatrixAt(k, DUMMY.matrix);
  }
  function npcPlace(k, x, y0, z, yaw, sc, seated) {
    // R103：方族三部件（身体 + 眼睛 + 额头高光），底边贴地（含 LIFT=0.02）。
    // 坐着时身体下沉半个身位（座面高度）。
    var sy = seated ? (y0 - 0.30 * sc) : y0;
    for (var q = 0; q < 3; q++) npcPart(k, q, x, sy, z, yaw, sc, sc, sc);
  }
  function npcZero(k, x, z) { for (var q = 0; q < 3; q++) npcPart(k, q, x, OY, z, 0, 0.0001, 0.0001, 0.0001); }
  // 候车旅客（静态摆位）：机场大厅候机/值机/安检/登机口/巴士湾
  function waiterList() {
    var W2 = [], A = E.airport;
    function add(lx, lz, yaw, seated, ly0, sc) { W2.push({ x: A.x + lx, z: A.z + lz, y0: OY + (ly0 || 0), yaw: yaw, seated: !!seated, sc: sc || 1 }); }
    function rnd(a) { return (R() - 0.5) * 2 * a; }
    // 1) 候机厅座椅：坐 12 个人（座椅朝 -z）
    [[-110, -122, 10, 3], [-22, -135, 10, 3], [78, -122, 10, 3], [170, -135, 8, 2], [-124, -62, 8, 2]].forEach(function (r) {
      for (var k = 0; k < r[3]; k++) {
        var idx = Math.floor(R() * r[2]);
        add(r[0] + (idx - (r[2] - 1) / 2) * 1.05 + rnd(0.04), r[1] - 0.06, Math.PI + rnd(0.16), true, 0.24, 0.96 + R() * 0.1);
      }
    });
    // 2) 值机岛前排队 / 问询台 / 安检口 / 登机口：站着
    [[8, -63, Math.PI], [13, -60.5, Math.PI + 0.3], [5.5, -59, Math.PI - 0.25], [10, -55.5, Math.PI]].forEach(function (p) { add(p[0], p[1], p[2], false, 0.24, 0.96 + R() * 0.1); });
    add(-18.5, -47.2, Math.PI + 0.2, false, 0.24, 0.98); add(-25.6, -47.4, Math.PI - 0.25, false, 0.24, 0.95);
    [[-133, -96, 0.2], [-127, -91, -0.15], [-120, -98, 0.1], [-113, -93, -0.1], [-106, -97, 0.2], [-99, -92, 0]].forEach(function (p) { add(p[0], p[1], p[2], false, 0.24, 0.96 + R() * 0.1); });
    [[-101.5, -145.6, Math.PI], [-98.2, -143.4, Math.PI - 0.25], [-103, -142.2, Math.PI + 0.2], [39.2, -144.6, Math.PI], [41.5, -142.8, Math.PI + 0.2], [142, -144, Math.PI], [138.4, -142.6, Math.PI - 0.2]].forEach(function (p) { add(p[0], p[1], p[2], false, 0.24, 0.96 + R() * 0.1); });
    // 3) 航站楼外落客道 / 巴士湾等车的人（地面 y=OY+0.09）
    [[-12, 8, 0.3], [4, 10, Math.PI + 0.2], [26, 9, -0.2], [46, 36.6, Math.PI], [52, 36.2, Math.PI + 0.25], [58.5, 36.8, Math.PI - 0.2], [-130, 36.4, Math.PI], [-124, 36.9, Math.PI - 0.3], [118, 36.5, Math.PI], [124.5, 36.7, Math.PI + 0.2]].forEach(function (p) { add(p[0], p[1], p[2], false, 0.09, 1); });
    return W2;
  }
  function buildNPCs() {
    var N = 2186, waiters = waiterList(), i, pi;
    var C = [
      { x: E.airport.x + 100, z: E.airport.z + 30, r: 320, w: 6 },
      { x: E.center.x, z: E.center.z, r: 560, w: 22 },
      { x: RIDGE_X, z: OZ + 1200, r: 420, w: 15 },
      { x: E.school.x, z: E.school.z, r: 300, w: 11 },
      { x: E.retirement.x, z: E.retirement.z, r: 260, w: 9 },
      { x: E.farm.x, z: E.farm.z, r: 240, w: 7 },
      { x: E.newHome.x, z: E.newHome.z, r: 260, w: 8 },
      { x: E.cloudVillage.x, z: E.cloudVillage.z, r: 420, w: 11 },
      { x: E.commercial.x, z: E.commercial.z, r: 380, w: 10 },
      { x: CX, z: CZ, r: 4200, w: 4 }
    ];
    var sum = 0;
    for (i = 0; i < C.length; i++) { C[i].cw = sum; sum += C[i].w; }
    function pick() {
      var r = R() * sum, k = C.length - 1;
      for (var j = 0; j < C.length; j++) if (r >= C[j].cw && r < C[j].cw + C[j].w) { k = j; break; }
      return C[k];
    }
    var cap = N + waiters.length;
    // R102：用户「一个 AI 把一堆 NPC 全都改成了不是方族的东西」——
    // 这里原来是「腿 / 躯干+双臂 / 头(肤色球) / 头发(黑半球)」四件套彩色方块小人（2000+ 个云上居民），
    // 跟方岛主城的方族完全不是一套。改回方族：
    //   圆角方块身体（亮青蓝 → 四层蓝随机）+ 正面一对竖胶囊黑眼睛 + 无腿无臂（底部直接坐地）。
    // 用 InstancedMesh 保持 2000+ 的数量与帧率（2 个 draw call：身体 + 眼睛）。
    var rb = XF.actors && XF.actors.roundedBox;
    // R103：严格对齐 FangActor 本体尺寸——BODY_W/H/D=0.86、LIFT=0.02、圆角 0.86*0.075、
    // 眼睛 0.86*0.114 × 0.86*0.262 位置 0.18/0.675、颜色 0x2a3242，多一个额头高光小方块。
    var LIFT = 0.02, BS = 0.86;
    var bodyG = rb ? rb(BS, BS, BS, BS * 0.075, 2) : new THREE.BoxGeometry(BS, BS, BS);
    bodyG = bodyG.clone(); bodyG.translate(0, LIFT + BS / 2, 0);
    var eyeW = BS * 0.114, eyeH = BS * 0.262;
    var eg = rb ? rb(eyeW, eyeH, 0.03, eyeW * 0.5, 3) : new THREE.BoxGeometry(eyeW, eyeH, 0.03);
    var eyeY0 = LIFT + BS * 0.675;
    var eyeG = U.mergeGeoms([
      eg.clone().translate(-BS * 0.18, eyeY0, BS / 2 + 0.008),
      eg.clone().translate(BS * 0.18, eyeY0, BS / 2 + 0.008)
    ]);
    // 额头右上高光小方块（和 FangActor 同款）
    var hiG = (rb ? rb(0.1, 0.045, 0.02, 0.022, 2) : new THREE.BoxGeometry(0.1, 0.045, 0.02));
    hiG.translate(-BS * 0.24, LIFT + BS * 0.84, BS / 2 + 0.008);
    var bodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.44, metalness: 0.03, emissive: 0x3cdbf5, emissiveIntensity: 0.05 });
    var eyeMatI = new THREE.MeshBasicMaterial({ color: 0x2a3242 });
    var hiMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.26, depthWrite: false });
    npcParts = [new THREE.InstancedMesh(bodyG, bodyMat, cap), new THREE.InstancedMesh(eyeG, eyeMatI, cap), new THREE.InstancedMesh(hiG, hiMat, cap)];
    npcParts.forEach(function (m) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (m.material === eyeMatI || m.material === hiMat) m.renderOrder = 1; E.group.add(m); });
    // 方族四层蓝（亮青蓝 / 中蓝 / 深蓝 / 更深蓝）
    var FANG_BLUES = [0x3cdbf5, 0x58b6e6, 0x3f92cc, 0x3379b0];
    function dye(k) {
      var c = new THREE.Color(FANG_BLUES[(R() * FANG_BLUES.length) | 0]);
      npcParts[0].setColorAt(k, c);
    }
    var k = 0;
    for (i = 0; i < N; i++, k++) {
      var x = 0, z = 0, ok = false, c, a, rad;
      for (var tryN = 0; tryN < 8 && !ok; tryN++) {
        c = pick(); a = R() * Math.PI * 2; rad = Math.sqrt(R()) * c.r;
        x = c.x + Math.cos(a) * rad; z = c.z + Math.sin(a) * rad;
        ok = inExpanse(x, z) && !npcBan(x, z);
      }
      var alive = ok;
      npcs.push({ x0: x, z0: z, x: x, z: z, a: R() * Math.PI * 2, sp: 0.5 + R() * 0.75, ph: R() * Math.PI * 2, sc: 0.93 + R() * 0.14, stat: false, alive: alive, on: false });
      npcZero(k, x, z); dye(k);
    }
    for (i = 0; i < waiters.length; i++, k++) {
      var w2 = waiters[i];
      npcs.push({ x0: w2.x, z0: w2.z, x: w2.x, z: w2.z, y0: w2.y0, yaw: w2.yaw, sc: w2.sc, seated: w2.seated, stat: true, alive: true, on: false });
      npcZero(k, w2.x, w2.z); dye(k);
    }
    npcParts.forEach(function (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    E.npcCount = N + waiters.length;
  }

  // ---------- 距离剔除 + 路人游走 ----------
  function update(dt) {
    if (!E.built || !E.group) return;
    var P = XF.player;
    var px = P ? P.x : CX, pz = P ? P.z : CZ;
    var cull = 2600, cull2 = cull * cull;
    for (var i = 0; i < E.chunks.length; i++) {
      var c = E.chunks[i], dx = c.x - px, dz = c.z - pz;
      c.mesh.visible = dx * dx + dz * dz < cull2;
    }
    npcTick -= dt;
    if (npcTick <= 0) {
      npcTick = 0.1;
      var t = (performance.now() || 0) * 0.001, changed = false;
      var inArea = !!(P && Math.abs(px - CX) < TW / 2 + 400 && Math.abs(pz - CZ) < TD / 2 + 400);
      for (var k = 0; k < npcs.length; k++) {
        var n = npcs[k];
        if (!n.alive) continue;
        var dx = n.x0 - px, dz = n.z0 - pz;
        var near = inArea && dx * dx + dz * dz < 1200 * 1200;
        if (near !== n.on) {
          n.on = near; changed = true;
          if (!near) npcZero(k, n.x0, n.z0);
        }
        if (!near) continue;
        if (n.stat) {
          // 候车/候机旅客：固定站位（坐或站），不做游走
          npcPlace(k, n.x0, n.y0, n.z0, n.yaw, n.sc, n.seated); changed = true;
          continue;
        }
        // 近距离才做小幅游走；远处保持零缩放，2000+ 居民不会拖慢帧率
        n.x = n.x0 + Math.cos(n.a) * Math.sin(t * 0.21 * n.sp + n.ph) * 7;
        n.z = n.z0 + Math.sin(n.a) * Math.cos(t * 0.18 * n.sp + n.ph) * 7;
        var vx = Math.cos(n.a) * Math.cos(t * 0.21 * n.sp + n.ph) * n.sp, vz = -Math.sin(n.a) * Math.sin(t * 0.18 * n.sp + n.ph) * n.sp;
        if (vx * vx + vz * vz > 0.0008) n.yaw = Math.atan2(vx, vz);
        npcPlace(k, n.x, OY + 0.06, n.z, n.yaw || 0, n.sc, false); changed = true;
      }
      if (changed) for (var q2 = 0; q2 < npcParts.length; q2++) npcParts[q2].instanceMatrix.needsUpdate = true;
    }
    // 扩展区（含云海缺口/机场外沿）掉出云端：托回最近的陆地（机场落客区或新城广场）
    if (P && !P.hidden && S.wasIn && P.y < OY - 40 && !S.elev.riding && !P.riding && inSkyZone(P.x, P.z)) {
      S.wasIn = false;
      if (P.x > 4300 || P.z < -1900) P.teleport(E.airport.x - 60, OY + 0.3, E.airport.z + 14, Math.PI, true);
      else P.teleport(OX + 150, OY + 0.2, OZ + 40, Math.PI, true);
      if (P.snapCamera) P.snapCamera();
      if (XF.ui && XF.ui.hud) XF.ui.hud.toast('云海把你轻轻托回岸上');
    }
    if (P && !P.riding && P.y > 150 && inSkyZone(P.x, P.z)) S.wasIn = true;
  }

  function build() {
    if (E.built) return;
    E.built = true;
    var sc = XF.engine && XF.engine.scene;
    if (!sc) return;
    E.group = new THREE.Group(); E.group.name = 'skyExpanse'; sc.add(E.group);
    mats();
    buildPlate();
    buildRoads();
    buildBuildings();
    buildTrees();
    buildCountryside();
    buildVista();
    buildLandmarks();
    buildNPCs();
    if (XF.player && XF.player.rebuildGrid) XF.player.rebuildGrid();
  }

  E.build = build;
  function gateOk() {
    if (!XF.game) return false;
    var m = XF.game.mode;
    return m === 'play' || m === 'explore';
  }
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function (dt) {
      if (!gateOk()) return;
      if (!E.built) { try { build(); } catch (e) { console.warn('[skyExpanse] build failed:', e); } }
      if (E.built) update(dt || 0.016);
    });
  }
})();
