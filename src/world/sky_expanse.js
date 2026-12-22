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
    return true;
  }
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
  E.school = { x: OX + 4200, z: OZ + 5200 };
  E.retirement = { x: OX + 10100, z: OZ + 5400 };
  E.farm = { x: OX + 10500, z: OZ - 900 };
  E.newHome = { x: X1 - 1550, z: Z1 - 1570 };
  E.cloudVillage = { x: X1 - 900, z: OZ + 2600 };
  E.commercial = { x: OX + 9800, z: OZ + 1200 };
  W.skyExpanse = E;

  // ---------- 材质 ----------
  var M = {};
  function mats() {
    M.ground = new THREE.MeshStandardMaterial({ color: 0xd9d2c0, roughness: 0.96, metalness: 0.0 });
    M.road = new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: 0.92, metalness: 0.0 });
    M.roadMain = new THREE.MeshStandardMaterial({ color: 0xcbd2d4, roughness: 0.88, metalness: 0.02 });
    M.line = new THREE.MeshBasicMaterial({ color: 0xf2f6f7 });
    M.stone = new THREE.MeshStandardMaterial({ color: 0xe8dfc8, roughness: 0.9 });
    M.gold = new THREE.MeshStandardMaterial({ color: 0xc9a45c, roughness: 0.35, metalness: 0.7 });
    M.glass = new THREE.MeshStandardMaterial({ color: 0xa8dcf0, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.35, depthWrite: false });
    M.water = new THREE.MeshStandardMaterial({ color: 0x6fc4d8, roughness: 0.16, metalness: 0.28, transparent: true, opacity: 0.85 });
    M.glow = new THREE.MeshBasicMaterial({ color: 0x8fe9ff });
    M.green = new THREE.MeshStandardMaterial({ color: 0x6f9a6a, roughness: 0.95 });
    M.trunk = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.9 });
    M.farmland = new THREE.MeshStandardMaterial({ color: 0x9dbd78, roughness: 0.98 });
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

  // ---------- 台地 ----------
  function buildPlate() {
    var g = new THREE.PlaneGeometry(TW, TD); g.rotateX(-Math.PI / 2); g.translate(CX, OY + 0.005, CZ);
    var floor = addMesh(g, M.ground, false, true); floor.name = 'skyExpanseFloor';
    // 台体侧缘 + 云裙
    box(TW, 20, TD, CX, OY - 10, CZ, new THREE.MeshStandardMaterial({ color: 0x8d97a1, roughness: 0.98 }), false);
    var cloud = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.6, depthWrite: false });
    for (var i = 0; i < 46; i++) {
      var a = i / 46 * Math.PI * 2;
      var rr = 1 + R() * 0.12;
      var px = CX + Math.cos(a) * (TW / 2) * rr, pz = CZ + Math.sin(a) * (TD / 2) * rr;
      var puff = new THREE.Mesh(new THREE.SphereGeometry(520 + R() * 260, 10, 6), cloud);
      puff.scale.y = 0.12; puff.position.set(px, OY - 22 - R() * 14, pz);
      E.group.add(puff);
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
  function buildRoads() {
    var B = W.Builder, bb = new B(), bl = new B();
    var i;
    for (i = 0; i < ROAD_X.length; i++) {
      bb.box(46, 0.08, TD - 120, ROAD_X[i], OY + 0.07, CZ);
      E.roads.push({ id: 'sky_ns_' + i, dir: 'ns', pos: ROAD_X[i], from: Z0 + 120, to: Z1 - 120, main: false });
    }
    for (i = 0; i < ROAD_Z.length; i++) {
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
          if (R() < 0.13) continue; // 留出空地：疏朗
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
    for (var gx = 0; gx < 12; gx++) for (var gz = 0; gz < 8; gz++) {
      if (R() > 0.22) continue;
      var bx = X0 + 1200 + gx * 1050 + R() * 300, bz = Z0 + 900 + gz * 1200 + R() * 300;
      if (!inExpanse(bx, bz) || nearRoad(bx, bz)) continue;
      for (var k = 0; k < 4; k++) spots.push({ x: bx + (R() - 0.5) * 90, z: bz + (R() - 0.5) * 90 });
    }
    if (!spots.length) return;
    var trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.34, 5, 7), M.trunk, spots.length);
    var crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.9, 1), M.green, spots.length);
    trunk.frustumCulled = false; crown.frustumCulled = false;
    for (var i = 0; i < spots.length; i++) {
      var s = spots[i];
      DUMMY.scale.set(1, 1, 1); DUMMY.rotation.set(0, 0, 0);
      DUMMY.position.set(s.x, OY + 2.5, s.z); DUMMY.updateMatrix(); trunk.setMatrixAt(i, DUMMY.matrix);
      DUMMY.position.set(s.x, OY + 6.1, s.z); DUMMY.scale.set(1, 0.85, 1); DUMMY.updateMatrix(); crown.setMatrixAt(i, DUMMY.matrix);
      W.addCircle(s.x, s.z, 0.6, OY, OY + 5, 'tree');
    }
    trunk.instanceMatrix.needsUpdate = true; crown.instanceMatrix.needsUpdate = true;
    E.group.add(trunk); E.group.add(crown); E.treeCount = spots.length;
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

    // 云上机场：小说 3 开头——云上跑道、航站楼、环形行李转盘、出租车/巴士指示牌
    var ap = E.airport;
    var runway = new THREE.Mesh(new THREE.PlaneGeometry(1200, 76), M.roadMain);
    runway.rotation.x = -Math.PI / 2; runway.position.set(ap.x + 220, OY + 0.09, ap.z + 150);
    E.group.add(runway);
    bb.box(520, 14, 180, ap.x, OY + 7, ap.z - 70);
    bb.box(360, 24, 110, ap.x + 80, OY + 12, ap.z - 150);
    bb.box(140, 8, 90, ap.x - 190, OY + 4, ap.z + 30);
    var carousel = new THREE.Mesh(new THREE.TorusGeometry(34, 2.6, 8, 42), M.stone);
    carousel.rotation.x = Math.PI / 2; carousel.position.set(ap.x - 120, OY + 1.4, ap.z - 30); E.group.add(carousel);
    sign('天空王国 · 云上机场', 120, 12, ap.x, OY + 32, ap.z - 128, 0, { size: 68, bg: '#123f57' });
    sign('出租车 TAXI  →   巴士 BUS  →', 84, 8, ap.x + 190, OY + 8, ap.z + 12, 0, { size: 50, bg: '#0f6d86' });
    E.pois.push({ x: ap.x, z: ap.z - 30, name: '天空王国云上机场', kind: 'station', sub: '环形行李转盘 · 出租车 / 巴士枢纽', area: '空港' });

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
      { name: '机场出租车 / 巴士站', x: ap.x + 120, z: ap.z + 4 },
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
  var npcs = [], npcBody = null, npcHead = null, npcTick = 0;
  var CLOTHES = [0xf2f5f6, 0xdce8ef, 0xe8dfc9, 0xcfe0e9, 0xe6e9ec, 0xbccdd8, 0xf0dfcb, 0xd7e6d8];
  var SKINS = [0xf2d6bd, 0xe2bb96, 0xc99a72, 0xf6e2cf];
  function buildNPCs() {
    var N = 2186; // 小说：天空王国人口 2000 多
    var C = [
      { x: E.airport.x + 100, z: E.airport.z + 30, r: 320, w: 12 },
      { x: E.center.x, z: E.center.z, r: 560, w: 20 },
      { x: RIDGE_X, z: OZ + 1200, r: 420, w: 14 },
      { x: E.school.x, z: E.school.z, r: 300, w: 10 },
      { x: E.retirement.x, z: E.retirement.z, r: 260, w: 8 },
      { x: E.farm.x, z: E.farm.z, r: 240, w: 6 },
      { x: E.newHome.x, z: E.newHome.z, r: 260, w: 7 },
      { x: E.cloudVillage.x, z: E.cloudVillage.z, r: 420, w: 10 },
      { x: E.commercial.x, z: E.commercial.z, r: 380, w: 9 },
      { x: CX, z: CZ, r: 4200, w: 4 }
    ];
    var sum = 0, i;
    for (i = 0; i < C.length; i++) { C[i].cw = sum; sum += C[i].w; }
    function pick() {
      var r = R() * sum, k = C.length - 1;
      for (var j = 0; j < C.length; j++) if (r >= C[j].cw && r < C[j].cw + C[j].w) { k = j; break; }
      return C[k];
    }
    npcBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.75, 2.1, 7), M.npc, N);
    npcHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 8, 6), M.npc, N);
    npcBody.frustumCulled = false; npcHead.frustumCulled = false;
    for (i = 0; i < N; i++) {
      var c = pick(), a = R() * Math.PI * 2, rad = Math.sqrt(R()) * c.r;
      var x = c.x + Math.cos(a) * rad, z = c.z + Math.sin(a) * rad;
      if (!inExpanse(x, z)) { x = c.x; z = c.z; }
      npcs.push({ x0: x, z0: z, x: x, z: z, a: R() * Math.PI * 2, sp: 0.6 + R() * 0.9, ph: R() * Math.PI * 2, on: false });
      DUMMY.position.set(x, OY + 1.05, z); DUMMY.scale.set(0, 0, 0); DUMMY.rotation.set(0, 0, 0); DUMMY.updateMatrix();
      npcBody.setMatrixAt(i, DUMMY.matrix);
      DUMMY.position.set(x, OY + 2.5, z); DUMMY.updateMatrix();
      npcHead.setMatrixAt(i, DUMMY.matrix);
      npcBody.setColorAt(i, new THREE.Color(CLOTHES[(R() * CLOTHES.length) | 0]));
      npcHead.setColorAt(i, new THREE.Color(SKINS[(R() * SKINS.length) | 0]));
    }
    npcBody.instanceMatrix.needsUpdate = true; npcHead.instanceMatrix.needsUpdate = true;
    if (npcBody.instanceColor) npcBody.instanceColor.needsUpdate = true;
    if (npcHead.instanceColor) npcHead.instanceColor.needsUpdate = true;
    E.group.add(npcBody); E.group.add(npcHead); E.npcCount = N;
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
        var n = npcs[k], dx = n.x0 - px, dz = n.z0 - pz;
        var near = inArea && dx * dx + dz * dz < 1200 * 1200;
        if (near !== n.on) {
          n.on = near; changed = true;
          if (!near) {
            DUMMY.position.set(n.x0, OY + 1.05, n.z0); DUMMY.scale.set(0, 0, 0); DUMMY.updateMatrix(); npcBody.setMatrixAt(k, DUMMY.matrix);
            DUMMY.position.set(n.x0, OY + 2.5, n.z0); DUMMY.updateMatrix(); npcHead.setMatrixAt(k, DUMMY.matrix);
          }
        }
        if (!near) continue;
        // 近距离才做小幅游走；远处保持零缩放，2000+ 居民不会拖慢帧率
        n.x = n.x0 + Math.cos(n.a) * Math.sin(t * 0.21 * n.sp + n.ph) * 7;
        n.z = n.z0 + Math.sin(n.a) * Math.cos(t * 0.18 * n.sp + n.ph) * 7;
        DUMMY.rotation.set(0, 0, 0); DUMMY.scale.set(1, 1, 1);
        DUMMY.position.set(n.x, OY + 1.05, n.z); DUMMY.updateMatrix(); npcBody.setMatrixAt(k, DUMMY.matrix);
        DUMMY.position.set(n.x, OY + 2.5, n.z); DUMMY.updateMatrix(); npcHead.setMatrixAt(k, DUMMY.matrix);
        changed = true;
      }
      if (changed) { npcBody.instanceMatrix.needsUpdate = true; npcHead.instanceMatrix.needsUpdate = true; }
    }
    // 扩展区掉出云端：托回天光坛
    if (P && !P.hidden && S.wasIn && P.y < OY - 40 && !S.elev.riding && inExpanse(P.x, P.z)) {
      S.wasIn = false;
      P.teleport(OX + 150, OY + 0.2, OZ + 40, Math.PI, true);
      if (P.snapCamera) P.snapCamera();
      if (XF.ui && XF.ui.hud) XF.ui.hud.toast('云海把你轻轻托回了新城广场');
    }
    if (P && P.y > 150 && inExpanse(P.x, P.z)) S.wasIn = true;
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
    buildLandmarks();
    buildNPCs();
    if (XF.player && XF.player.rebuildGrid) XF.player.rebuildGrid();
  }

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
