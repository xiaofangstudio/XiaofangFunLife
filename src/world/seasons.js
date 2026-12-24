/* 小方趣生活 · R13：四季 / 下雪积雪 / 玩雪滚雪球 / 《风之旅人》风沙滩 / 季节挂饰
 * - winter 因子随季节平滑过渡：地形顶点色覆雪、屋顶雪盖、雪花粒子；
 * - 冬天（或下雪后）按 R：团雪球 → 推着走越滚越大 → 再按 R 投掷；足够大时按 R 堆雪人；
 * - 海滩：金色沙丘顶点色、发光沙斑、沙草、浪花线、红色长幡、金色光粒；
 * - 小方家 / 方方家 门口按季节挂花环、风铃、南瓜、圣诞彩灯。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  var S = {
    winter: 0, _cached: false, _beachDone: false, _lastSeason: null, _lastWinterUpd: -1,
    snowmen: [], ball: null, puffs: [], _prevX: 0, _prevZ: 0, _hinted: false, _time: 0,
    homeXY: [[-560, 989.6], [-492, 989.6]]
  };
  XF.world.seasons = S;

  // —— 稳定伪随机 ——
  var _seed = 20261219;
  function rnd() { _seed = (_seed * 1664525 + 1013904223) & 0x7fffffff; return _seed / 0x7fffffff; }
  function hash2(x, z) { var s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, z) {
    var xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    var a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function softDot(hex) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(cv); t.needsUpdate = true; return t;
  }
  var _dotTex = null;

  function onWestBeach(x, z) { return x > -1008 && x < -252 && z > 1078 && z < 1412; }
  function groundAt(x, z) {
    var T = XF.world.terrain, Cc = XF.world.city;
    var h = (T && T.heightAt) ? T.heightAt(x, z) : 0; if (!isFinite(h)) h = 0;
    var g = (Cc && Cc.groundHeight) ? Cc.groundHeight(x, z) : -99; if (!isFinite(g)) g = -99;
    h = Math.max(h, g);
    if (h < -1.24) h = -1.24;
    return h;
  }

  // ======================= R66：冬季积雪分区（扫雪机清过的路面不积雪，绿化带/草坪/草丛积雪）=======================
  // 扫雪逻辑：
  //   · 车行道（hw 内）和人行道（hw..hw+3.12）会被扫雪机清掉 → 雪落地即化 / 被清走，不覆盖雪层；
  //   · 路沿绿化带（hw+3.12..hw+4.3）、公园草坪（tag=lawn）、中央隔离带绿篱、花坛、树冠 → 积雪；
  //   · 硬质铺装 pad（pave / st_plaza / st_step / st_floor / home）视作已清扫 → 不积雪；
  //   · 草坪 pad（lawn / grass / park）及自然草地 → 积雪。
  function padSnowable(tag) { return tag === 'lawn' || tag === 'grass' || tag === 'park' || tag === 'snow'; }
  function padSweptAt(x, z) {
    var pads = (XF.world && XF.world.pads) || [], best = null;
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i];
      if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) { if (!best || p.y > best.y) best = p; }
    }
    if (!best) return false;
    // 高台地坪/屋顶不在冬季覆雪范围里（例如中央车站 1.5/10.4 的二层楼板顶面属于已清扫建筑平台）
    if (best.y > 1.2) return true;
    return !padSnowable(best.tag);
  }
  function roadZoneAt(x, z) {
    var roads = (XF.data && XF.data.roads) || [], green = false;
    for (var i = 0; i < roads.length; i++) {
      var r = roads[i];
      var along, d;
      if (r.dir === 'ew') { if (x < r.from || x > r.to) continue; along = true; d = Math.abs(z - r.pos); }
      else { if (z < r.from || z > r.to) continue; along = false; d = Math.abs(x - r.pos); }
      if (d <= r.hw + 3.12) return 1;              // 沥青 + 人行道：扫雪机清扫范围
      if (d <= r.hw + 4.3) green = true;           // 路沿绿化带：留着雪
    }
    return green ? 2 : 0;
  }
  // 地形顶点是否属于被清扫的硬质面（车行道/人行道/硬质铺装）
  function terrainSweptAt(x, z) {
    if (x < -3000 || x > 3200 || z < -2600 || z > 2600) return false; // 只处理方岛主岛城市范围，康岛/天空王国不受影响
    var rz = roadZoneAt(x, z);
    if (rz === 1) return true;
    if (padSweptAt(x, z)) return true;
    return false;
  }
  S.snowDebug = function (x, z) {
    var pads = (XF.world && XF.world.pads) || [], hit = null;
    for (var i = 0; i < pads.length; i++) { var p = pads[i]; if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1 && (!hit || p.y > hit.y)) hit = p; }
    return { roadZone: roadZoneAt(x, z), pad: hit ? { tag: hit.tag, y: hit.y } : null, swept: terrainSweptAt(x, z), snowable: !!snowLayer && snowLayer.visible };
  };
  var snowLayer = null;
  function makeSnowTex() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 256;
    var c = cv.getContext('2d');
    c.fillStyle = '#f3f8fd'; c.fillRect(0, 0, 256, 256);
    var sd = 92711;
    function rr() { sd = (sd * 1664525 + 1013904223) & 0x7fffffff; return sd / 0x7fffffff; }
    // 雪面起伏的冷灰蓝阴影与细小亮晶
    for (var i = 0; i < 520; i++) {
      var x = rr() * 256, y = rr() * 256, rad = 6 + rr() * 26;
      var g = c.createRadialGradient(x, y, 0, x, y, rad);
      if (i % 4 === 0) { g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); }
      else { g.addColorStop(0, 'rgba(180,202,222,' + (0.06 + rr() * 0.12).toFixed(3) + ')'); g.addColorStop(1, 'rgba(180,202,222,0)'); }
      c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 6.3); c.fill();
    }
    // 顺风方向的细雪纹
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.2;
    for (var s = 0; s < 26; s++) { c.beginPath(); var yy = rr() * 256; c.moveTo(rr() * 200, yy); c.bezierCurveTo(80, yy + 6, 170, yy - 5, 256, yy + 2); c.stroke(); }
    var tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4;
    if ('colorSpace' in tx && THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  }
  function buildSnowLayers(scene) {
    var geoms = [];
    function quad(x0, x1, z0, z1, y) {
      var w = x1 - x0, d = z1 - z0; if (w < 0.15 || d < 0.15) return;
      var g = new THREE.PlaneGeometry(w, d), uv = g.attributes.uv;
      for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4.5, uv.getY(i) * d / 4.5);
      g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); geoms.push(g);
    }
    // 1) 草坪 / 公园绿地 / 小区绿化带（所有 tag=lawn 的 pad，留 0.12m 草边不盖死）
    var pads = (XF.world && XF.world.pads) || [];
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i];
      if (!padSnowable(p.tag)) continue;
      if (p.y > 0.5 || p.x1 < -2400 || p.x0 > 3000 || p.z1 < -2200 || p.z0 > 1900) continue;
      quad(p.x0 + 0.12, p.x1 - 0.12, p.z0 + 0.12, p.z1 - 0.12, p.y + 0.038);
    }
    // 2) 路沿绿化带：每条路两侧外侧 1.1m 宽草带，分小段生成，避开路口与已铺装 pad
    var roads = (XF.data && XF.data.roads) || [];
    for (var ri = 0; ri < roads.length; ri++) {
      var r = roads[ri], isEW = r.dir === 'ew';
      var step = 2.4, len = r.to - r.from;
      if (len < 3) continue;
      for (var t = r.from + step / 2; t < r.to - 0.3; t += step) {
        var a0 = Math.max(r.from, t - step / 2 + 0.06), a1 = Math.min(r.to, t + step / 2 - 0.06);
        if (a1 - a0 < 0.4) continue;
        [-1, 1].forEach(function (sg) {
          var d0 = r.hw + 3.12, d1 = r.hw + 4.22;
          var cx = isEW ? (a0 + a1) / 2 : r.pos + sg * (d0 + d1) / 2;
          var cz = isEW ? r.pos + sg * (d0 + d1) / 2 : (a0 + a1) / 2;
          if (roadZoneAt(cx, cz) === 1) return;         // 落在别的路口/清扫范围 → 跳过
          if (padSweptAt(cx, cz)) return;              // 被广场/铺装盖住 → 跳过
          if (isEW) quad(a0, a1, r.pos + sg * d0 - (sg < 0 ? 0 : 1.1), r.pos + sg * d1 + (sg < 0 ? 1.1 : 0), 0.228);
          else quad(r.pos + sg * d0 - (sg < 0 ? 0 : 1.1), r.pos + sg * d1 + (sg < 0 ? 1.1 : 0), a0, a1, 0.228);
        });
      }
    }
    // 3) 中央隔离带绿篱顶部积雪（从 median 碰撞盒取范围，雪压在绿篱上，不落到车道）
    var cols = (XF.world && XF.world.colliders) || [];
    for (var ci = 0; ci < cols.length; ci++) {
      var c = cols[ci];
      if (c.type !== 'box' || c.tag !== 'median') continue;
      if (c.maxX < -2400 || c.minX > 3000 || c.maxZ < -2200 || c.minZ > 1900) continue;
      quad(c.minX + 0.16, c.maxX - 0.16, c.minZ + 0.16, c.maxZ - 0.16, c.maxY + 0.045);
    }
    if (!geoms.length) return;
    var mesh = new THREE.Mesh(U.mergeGeoms(geoms), new THREE.MeshStandardMaterial({
      color: 0xffffff, map: makeSnowTex(), roughness: 0.94, metalness: 0.0,
      transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    }));
    mesh.name = 'winter_snow_layers'; mesh.receiveShadow = true; mesh.renderOrder = 2; mesh.visible = false;
    scene.add(mesh); snowLayer = mesh; S.snowLayer = mesh;
  }
  S.setWinterNow = function (w) {
    S.winter = w; S._terrainStep = -1; applyTerrain(1, w); applyFrost(w);
    if (snowLayer) { snowLayer.visible = w > 0.08; snowLayer.material.opacity = Math.min(1, w * 1.25); }
  };

  // ======================= 初始化 =======================
  S.init = function (scene) {
    S.scene = scene;
    _dotTex = softDot();
    buildSnow();
    buildAmbient();
    buildMotes();
    buildBeachExtras(scene);
    buildDecor(scene);
    buildRoofSnow(scene);
    buildFoam(scene);
    precomputeSnowNoise();
    collectGreens(scene);
    buildSnowLayers(scene);
    // 西海滨浴场可见的沙地纹理层（westBeachSand）：夏天染成风之旅人金色，冬天渐隐露出底下覆雪的地形
    S._bs = scene.getObjectByName('westBeachSand') || null;
    S._bsTint = new THREE.Color(1, 1, 1);
    if (S._bs && S._bs.material) { S._bs.material.transparent = true; S._bs.material.opacity = 1; }
    // 雪球网格（一开始隐藏）
    var ballMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fd, roughness: 0.86, metalness: 0.0 });
    S.ballMat = ballMat;
    S.ballMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), ballMat);
    S.ballMesh.castShadow = true; S.ballMesh.visible = false;
    scene.add(S.ballMesh);
    // 雪人通用材质
    S.matSnow = ballMat;
    S.matCoal = new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.6 });
    S.matCarrot = new THREE.MeshStandardMaterial({ color: 0xe8762a, roughness: 0.7 });
    S.matTwig = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.9 });
    S.matScarf = new THREE.MeshStandardMaterial({ color: 0xd94b4b, roughness: 0.8 });
    S.matHat = new THREE.MeshStandardMaterial({ color: 0x252a31, roughness: 0.7 });
  };

  // —— 雪粒子 ——
  var SNOW_N = 1200, SNOW_BOX = 56, SNOW_H = 44;
  function buildSnow() {
    var g = new THREE.BufferGeometry(), pos = new Float32Array(SNOW_N * 3), spd = new Float32Array(SNOW_N), ph = new Float32Array(SNOW_N);
    for (var i = 0; i < SNOW_N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 2 * SNOW_BOX; pos[i * 3 + 1] = Math.random() * SNOW_H; pos[i * 3 + 2] = (Math.random() - 0.5) * 2 * SNOW_BOX;
      spd[i] = 1.8 + Math.random() * 2.4; ph[i] = Math.random() * 6.28;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var m = new THREE.PointsMaterial({ map: _dotTex, size: 0.26, transparent: true, opacity: 0, depthWrite: false, color: 0xffffff, sizeAttenuation: true });
    var pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 20;
    S.snowPts = pts; S.snowData = { pos: pos, spd: spd, ph: ph };
    S.scene.add(pts);
  }

  // —— 季节氛围粒子（春花瓣 / 秋落叶 / 夏夜萤火）——
  var AMB_N = 260;
  function buildAmbient() {
    var g = new THREE.BufferGeometry(), pos = new Float32Array(AMB_N * 3), ph = new Float32Array(AMB_N);
    for (var i = 0; i < AMB_N; i++) { pos[i * 3] = (Math.random() - 0.5) * 46; pos[i * 3 + 1] = Math.random() * 9; pos[i * 3 + 2] = (Math.random() - 0.5) * 46; ph[i] = Math.random() * 6.28; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var m = new THREE.PointsMaterial({ map: _dotTex, size: 0.3, transparent: true, opacity: 0.85, depthWrite: false, color: 0xffc2d6, sizeAttenuation: true });
    var pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 19;
    S.ambPts = pts; S.ambData = { pos: pos, ph: ph, mode: '' };
    S.scene.add(pts);
  }

  // —— 海滩金色光粒（风之旅人感）——
  var MOTE_N = 220;
  function buildMotes() {
    var g = new THREE.BufferGeometry(), pos = new Float32Array(MOTE_N * 3), ph = new Float32Array(MOTE_N), sp = new Float32Array(MOTE_N);
    for (var i = 0; i < MOTE_N; i++) { var a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 13; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = 0.2 + Math.random() * 3.2; pos[i * 3 + 2] = Math.sin(a) * r; ph[i] = Math.random() * 6.28; sp[i] = 0.25 + Math.random() * 0.5; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var m = new THREE.PointsMaterial({ map: _dotTex, size: 0.085, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffc874, sizeAttenuation: true });
    var pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 18;
    S.motePts = pts; S.moteData = { pos: pos, base: pos.slice(0), ph: ph, sp: sp };
    S.scene.add(pts);
  }

  // —— 沙滩：光斑 / 沙草 / 红幡 ——
  S.patches = []; S.tufts = []; S.banners = [];
  function buildBeachExtras(scene) {
    var T = XF.world.terrain;
    // 光斑
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var g2 = cv.getContext('2d'), gr = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,224,150,0.85)'); gr.addColorStop(0.5, 'rgba(255,200,110,0.35)'); gr.addColorStop(1, 'rgba(255,190,100,0)');
    g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
    var ptex = new THREE.CanvasTexture(cv); ptex.needsUpdate = true;
    var pmat = new THREE.MeshBasicMaterial({ map: ptex, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffdba0 });
    S.patchMat = pmat;
    for (var i = 0; i < 14; i++) {
      var x = -960 + rnd() * 660, z = 1195 + rnd() * 150;
      var h = T.heightAt(x, z);
      if (h < -0.6 || h > 0.02) { i--; if (rnd() < 0.02) break; continue; }
      var sz = 16 + rnd() * 18;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz * (0.7 + rnd() * 0.5)), pmat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = rnd() * 6.28; m.position.set(x, h + 0.45, z);
      m.renderOrder = 3; scene.add(m); S.patches.push(m);
    }
    // 沙草（两簇色系 InstancedMesh）
    var bladeGeo = new THREE.ConeGeometry(0.07, 0.74, 4); bladeGeo.translate(0, 0.37, 0);
    var matA = new THREE.MeshStandardMaterial({ color: 0xc6a85c, roughness: 0.92 });
    var matB = new THREE.MeshStandardMaterial({ color: 0x8f9c62, roughness: 0.92 });
    var N_T = 1200, hA = N_T / 2;
    var imA = new THREE.InstancedMesh(bladeGeo, matA, hA), imB = new THREE.InstancedMesh(bladeGeo, matB, hA);
    var o = new THREE.Object3D(), ia = 0, ib = 0, guard = 0;
    while ((ia < hA || ib < hA) && guard < 9000) {
      guard++;
      var tx = -985 + rnd() * 700, tz = 1175 + rnd() * 230;
      var th = T.heightAt(tx, tz);
      if (!(th > -0.55 && th < 0.02)) continue;
      // 成簇：3~5 根
      var clump = 3 + Math.floor(rnd() * 3);
      for (var c = 0; c < clump && (ia < hA || ib < hA); c++) {
        o.position.set(tx + (rnd() - 0.5) * 0.25, th - 0.03, tz + (rnd() - 0.5) * 0.25);
        o.rotation.set((rnd() - 0.5) * 0.35, rnd() * 6.28, (rnd() - 0.5) * 0.35);
        var sc = 0.7 + rnd() * 0.9; o.scale.set(sc, sc * (0.8 + rnd() * 0.6), sc);
        o.updateMatrix();
        if (rnd() < 0.5 && ia < hA) { imA.setMatrixAt(ia++, o.matrix); }
        else if (ib < hA) { imB.setMatrixAt(ib++, o.matrix); }
        else if (ia < hA) { imA.setMatrixAt(ia++, o.matrix); }
      }
    }
    imA.count = ia; imB.count = ib;
    imA.instanceMatrix.needsUpdate = true; imB.instanceMatrix.needsUpdate = true;
    imA.frustumCulled = false; imB.frustumCulled = false;
    scene.add(imA); scene.add(imB);
    S.tufts.push(imA, imB);
    // 三面红色长幡（风之旅人标志）
    var poleMat = new THREE.MeshStandardMaterial({ color: 0x6e5a44, roughness: 0.85 });
    var clothMat = new THREE.MeshStandardMaterial({ color: 0xc93a28, roughness: 0.78, side: THREE.DoubleSide, emissive: 0x4a0e08, emissiveIntensity: 0.8 });
    // 沿西海滨浴场岸线内侧 24m 的沙丘上立三面红幡（跟随真实海岸线，保证画面里有海有幡）
    var cand = [-955, -865, -775, -685, -595, -505];
    var placed = 0;
    for (var b = 0; b < cand.length && placed < 3; b++) {
      var bx = cand[b], shoreZ = -1;
      for (var zs = 1095; zs < 1400; zs += 3) { if (T.heightAt(bx, zs) < -1.45) { shoreZ = zs; break; } }
      if (shoreZ < 0) continue;
      var bz = shoreZ - 21, bh = T.heightAt(bx, bz);
      if (!(bh > -0.95 && bh < 7.5)) { bz = shoreZ - 14; bh = T.heightAt(bx, bz); }
      if (!(bh > -0.95 && bh < 7.5)) continue;
      bh = Math.max(bh, -0.9);
      var grp = new THREE.Group(); grp.position.set(bx, bh, bz);
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 7.2, 8), poleMat);
      pole.position.y = 3.6; pole.castShadow = true; grp.add(pole);
      var cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe0b65a, roughness: 0.4, metalness: 0.5 }));
      cap.position.y = 7.26; grp.add(cap);
      var cg = new THREE.PlaneGeometry(5.2, 1.9, 12, 2); cg.translate(2.6, 0, 0);
      var cloth = new THREE.Mesh(cg, clothMat); cloth.position.set(0.1, 6.0, 0); cloth.rotation.y = 0.55 + b * 0.4;
      grp.add(cloth);
      scene.add(grp);
      S.banners.push({ cloth: cloth, geo: cg, base: cg.attributes.position.array.slice(0), ph: b * 1.7 });
      placed++;
    }
  }

  // —— 季节挂饰（两户门口）——
  S.decor = { spring: [], summer: [], autumn: [], winter: [] };
  function buildDecor(scene) {
    function mk(type) {
      var g = new THREE.Group();
      var bright = function (c) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }); };
      if (type === 'spring') {
        var w = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.09, 8, 20), bright(0x4f9a5a)); g.add(w);
        [[-0.2, 0.18, 0xff8fb0], [0.12, 0.26, 0xffd15c], [0.26, -0.08, 0xff9ec4], [-0.1, -0.26, 0xfff0f4]].forEach(function (f) { var s = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), bright(f[2])); s.position.set(f[0], f[1], 0.08); g.add(s); });
        var bow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), bright(0xe8506a)); bow.position.set(0, -0.38, 0.05); g.add(bow);
        var hs = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), bright(0xd8c7a0)); hs.position.y = 0.55; g.add(hs);
      } else if (type === 'summer') {
        var top = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 14), bright(0x9a7a52)); top.position.y = 0.2; g.add(top);
        var hs2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), bright(0xd8c7a0)); hs2.position.y = 0.5; g.add(hs2);
        var cols = [0xbfe9f7, 0xffe08a, 0xa8e6c4, 0xffb0c8, 0xd8e8ff];
        for (var i = 0; i < 5; i++) {
          var a = (i / 5) * 6.28, tb = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.34 + (i % 2) * 0.12, 6), bright(cols[i]));
          tb.position.set(Math.cos(a) * 0.15, -0.05 - (i % 2) * 0.04, Math.sin(a) * 0.15); g.add(tb);
        }
        var lan = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff7a45, emissive: 0x6a1e06, emissiveIntensity: 0.6, roughness: 0.6 })); lan.position.set(0.0, -0.42, 0.06); g.add(lan);
      } else if (type === 'autumn') {
        var w2 = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.1, 8, 20), bright(0xb85a26)); g.add(w2);
        [[-0.24, 0.1, 0xd98a2b], [0.18, 0.24, 0xa93c22], [0.27, -0.1, 0xe0a03a], [-0.14, -0.24, 0xc8641f]].forEach(function (f) { var s = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), bright(f[2])); s.scale.y = 0.55; s.position.set(f[0], f[1], 0.07); s.rotation.z = f[0] * 3; g.add(s); });
        var pk = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bright(0xe6762a)); pk.scale.y = 0.82; pk.position.set(0, -0.42, 0.08); g.add(pk);
        var st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.1, 6), bright(0x4f7a3a)); st.position.set(0, -0.27, 0.08); g.add(st);
        var hs3 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), bright(0xd8c7a0)); hs3.position.y = 0.55; g.add(hs3);
      } else {
        var w3 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.1, 8, 20), bright(0x2f6e46)); g.add(w3);
        [[-0.22, 0.16, 0xd63a3a], [0.2, 0.2, 0xd63a3a], [0.24, -0.14, 0xffd15c], [-0.18, -0.2, 0xd63a3a], [0, 0.34, 0xffd15c]].forEach(function (f) { var s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), bright(f[2])); s.position.set(f[0], f[1], 0.09); g.add(s); });
        var bw = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), bright(0xd63a3a)); bw.position.set(0, -0.4, 0.06); g.add(bw);
        var hs4 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), bright(0xd8c7a0)); hs4.position.y = 0.55; g.add(hs4);
        // 彩灯串
        var lc = [0xffd27a, 0xff6b6b, 0x7ae8ff, 0x8dff9e];
        for (var li = 0; li < 11; li++) {
          var lx = (li - 5) * 0.17, ly = 0.62 - Math.pow(li - 5, 2) * 0.018;
          var bm = new THREE.MeshBasicMaterial({ color: lc[li % 4] });
          var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), bm);
          bulb.position.set(lx, ly, 0.02); g.add(bulb);
          if (li % 2 === 0) { var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: _dotTex, color: lc[li % 4], transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.set(0.34, 0.34, 1); glow.position.copy(bulb.position); g.add(glow); }
        }
      }
      return g;
    }
    ['spring', 'summer', 'autumn', 'winter'].forEach(function (key) {
      S.homeXY.forEach(function (xy) {
        var d = mk(key);
        d.position.set(xy[0], 2.58, xy[1] - 0.32);
        d.visible = false; d.userData.season = key;
        scene.add(d); S.decor[key].push(d);
      });
    });
  }

  // —— 屋顶雪盖（InstancedMesh 覆盖全部建筑平顶）——
  function buildRoofSnow(scene) {
    var foot = (XF.world.city && XF.world.city.foot) || [];
    if (!foot.length) return;
    var cap = Math.min(foot.length, 7000);
    var geo = new THREE.BoxGeometry(1, 1, 1);
    // R69：原 0.24m 厚、几乎铺满整顶、近纯白 0xf3f8fd → 逆光远看是一大片白色尖刺。
    // 收到檐口内 0.5m、厚 0.08m、亮度压一档，小棚屋不铺。
    var mat = new THREE.MeshStandardMaterial({ color: 0xdde6ef, roughness: 0.95, metalness: 0.0 });
    var im = new THREE.InstancedMesh(geo, mat, cap);
    var o = new THREE.Object3D(), n = 0;
    for (var i = 0; i < foot.length && n < cap; i++) {
      var f = foot[i]; if (!f || !(f.w > 4.5) || !(f.d > 4.5)) continue;
      o.position.set(f.x, f.h + 0.05, f.z);
      o.rotation.set(0, 0, 0);
      o.scale.set(Math.max(1, f.w - 1.0), 0.08, Math.max(1, f.d - 1.0));
      o.updateMatrix(); im.setMatrixAt(n++, o.matrix);
    }
    im.count = n; im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; im.visible = false; im.renderOrder = 2;
    scene.add(im);
    S.roofSnow = im; S.roofMat = mat;
  }

  // —— 浪花线（沿西海滨浴场海岸线）——
  function buildFoam(scene) {
    var T = XF.world.terrain; if (!T || !T.heightAt) return;
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 32;
    var g = cv.getContext('2d');
    g.clearRect(0, 0, 128, 32);
    for (var k = 0; k < 26; k++) {
      var cx = Math.random() * 128, cy = 6 + Math.random() * 20, r = 4 + Math.random() * 10;
      var gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    var tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.repeat.set(26, 1); tex.needsUpdate = true;
    var pos = [], uv = [], idx = [], x0 = -990, x1 = -268, step = 8;
    var prevOk = false, col = 0;
    for (var x = x0; x <= x1; x += step) {
      // 从沙滩往海里找岸线：heightAt 降到 -1.42 的位置
      var zs = -1;
      for (var z = 1090; z < 1405; z += 2.5) { if (T.heightAt(x, z) < -1.45) { zs = z; break; } }
      if (zs < 0) { prevOk = false; continue; }
      var y = -1.16;
      var zA = zs - 1.1, zB = zs + 1.9;
      pos.push(x, y, zA, x, y, zB);
      var u = (x - x0) / (x1 - x0);
      uv.push(u, 0, u, 1);
      if (prevOk) { var b = col * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); }
      col++; prevOk = true;
    }
    if (!pos.length) return;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide, color: 0xffffff });
    var mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 4;
    scene.add(mesh);
    S.foamMesh = mesh; S.foamTex = tex; S.foamMat = mat;
  }

  // —— 冬季：把场景里的绿色材质（行道树、草坪、绿篱）一起“落霜覆雪” ——
  S._greens = null; S._frostInit = false;
  function collectGreens(scene) {
    var list = [], seen = {};
    scene.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      var ms = Array.isArray(o.material) ? o.material : [o.material];
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (!m || !m.color || m.map || m.isShaderMaterial || m.vertexColors || m.isSpriteMaterial) continue;
        if (seen[m.uuid]) continue;
        var c = m.color;
        // 绿色主导：G 明显高于 R / B，且不是深色近黑
        if (c.g > c.r * 1.12 && c.g > c.b * 1.12 && c.g > 0.16) { seen[m.uuid] = 1; list.push(m); }
      }
    });
    S._greens = list;
  }
  function applyFrost(w) {
    var list = S._greens; if (!list || !list.length) return;
    if (!S._frostInit) {
      S._frostInit = true; S._frostOrig = []; S._frostSnow = new THREE.Color(0xdbe7f2).convertSRGBToLinear();
      for (var i = 0; i < list.length; i++) S._frostOrig.push(list[i].color.clone());
    }
    for (var j = 0; j < list.length; j++) {
      var m = list[j]; if (!m.color) continue;
      m.color.copy(S._frostOrig[j]).lerp(S._frostSnow, w * 0.93);
    }
  }

  // ======================= 地形顶点色：海滩金色重绘 + 冬季覆雪 =======================
  S._terrain = null; S._snowNoise = null;
  // 预计算每个顶点的雪噪声（只算一次）
  function precomputeSnowNoise() {
    var T = XF.world.terrain, mesh = T && T.mesh;
    if (!mesh || !mesh.geometry) return;
    mesh.updateMatrixWorld(true);
    var posA = mesh.geometry.attributes.position, n = posA.count;
    var arr = new Float32Array(n), swept = new Float32Array(n), v = new THREE.Vector3();
    for (var i = 0; i < n; i++) {
      v.fromBufferAttribute(posA, i).applyMatrix4(mesh.matrixWorld);
      arr[i] = vnoise(v.x * 0.045, v.z * 0.045) * 0.5 + vnoise(v.x * 0.14, v.z * 0.14) * 0.5;
      swept[i] = terrainSweptAt(v.x, v.z) ? 1 : 0;
    }
    S._snowNoise = arr; S._sweptMask = swept;
  }
  function ensureTerrainCache() {
    if (S._cached) return;
    var T = XF.world.terrain, mesh = T && T.mesh;
    if (!mesh || !mesh.geometry) return;
    var geo = mesh.geometry, colA = geo.attributes.color;
    if (!colA) return;
    mesh.updateMatrixWorld(true);
    var posA = geo.attributes.position, n = posA.count;
    var orig = new Float32Array(colA.array.length); orig.set(colA.array);
    var beach = new Float32Array(orig.length); beach.set(orig);
    var v = new THREE.Vector3();
    // 注意：地形顶点色已被 fixColorSpace 转成线性，这里的新调色板也必须先转线性，否则画面发白
    var cDryA = new THREE.Color(0xf2b556).convertSRGBToLinear(), cDryB = new THREE.Color(0xc9823e).convertSRGBToLinear();
    var cWetN = new THREE.Color(0x9a6c38).convertSRGBToLinear(), cEdgeN = new THREE.Color(0xc9a878).convertSRGBToLinear();
    var tmp = new THREE.Color(), mixc = new THREE.Color();
    var beachIdx = [];
    for (var i = 0; i < n; i++) {
      v.fromBufferAttribute(posA, i).applyMatrix4(mesh.matrixWorld);
      var x = v.x, z = v.z, i3 = i * 3;
      var r = orig[i3], g = orig[i3 + 1], b = orig[i3 + 2];
      if (onWestBeach(x, z) && r > g && g >= b && b < r * 0.82) {
        // 只在原先是沙/湿沙的顶点上重绘
        var lum = r * 0.35 + g * 0.45 + b * 0.2;
        var sat = r - b;
        var nz = vnoise(x * 0.035, z * 0.035) * 0.6 + vnoise(x * 0.1, z * 0.1) * 0.4;
        var t = clamp(0.5 + nz * 0.62, 0, 1);
        // 沙纹（细密风纹）
        var ripple = Math.sin((x * 0.55 + z * 0.32 + nz * 6.5) * 0.55) * 0.5 + 0.5;
        tmp.copy(cDryB).lerp(cDryA, t);
        if (sat < 0.2 || lum < 0.48) { mixc.copy(cWetN).lerp(cEdgeN, clamp(nz * 0.5 + 0.5, 0, 1)); tmp.lerp(mixc, 0.8); }
        var k2 = 0.94 + ripple * 0.1;
        beach[i3] = tmp.r * k2; beach[i3 + 1] = tmp.g * k2; beach[i3 + 2] = tmp.b * k2;
        beachIdx.push(i);
      }
    }
    S._terrain = { mesh: mesh, geo: geo, colA: colA, orig: orig, beach: beach, beachIdx: beachIdx, n: n, v: v };
    S._cached = true;
    applyTerrain(1, 1);
  }
  function applyTerrain(beachF, winterF) {
    var D = S._terrain; if (!D) return;
    var colA = D.colA, arr = colA.array, orig = D.orig, beach = D.beach, n = D.n;
    var posA = D.geo.attributes.position, v = D.v;
    var w = winterF, snowN = S._snowNoise;
    for (var i = 0; i < n; i++) {
      var i3 = i * 3;
      var r = orig[i3], g = orig[i3 + 1], b = orig[i3 + 2];
      // 海滩重绘
      if (beachF > 0) {
        var br = beach[i3], bg = beach[i3 + 1], bb = beach[i3 + 2];
        if (br !== r || bg !== g || bb !== b) { r += (br - r) * beachF; g += (bg - g) * beachF; b += (bb - b) * beachF; }
      }
      if (w > 0) {
        // 水下/深海（偏蓝绿）不覆雪
        var waterish = (b > r * 0.95 && g > r * 0.9) || (r + g + b < 0.35);
        if (!waterish) {
          var nn = snowN ? snowN[i] : 0;
          // 雪色（线性空间）：偏冷的亮白，微微随噪声起伏
          var snL = 0.74 + nn * 0.05;
          var sw = w * clamp(0.88 + nn * 0.12, 0, 1);
          if (S._sweptMask && S._sweptMask[i] > 0.5) sw = 0; // 扫雪机清过的路面/人行道/硬铺装：地面不积雪
          r += (snL * 0.97 - r) * sw; g += (snL * 1.0 - g) * sw; b += (snL * 1.05 - b) * sw;
        }
      }
      arr[i3] = r; arr[i3 + 1] = g; arr[i3 + 2] = b;
    }
    colA.needsUpdate = true;
  }

  // ======================= 雪球 / 雪人 =======================
  function spawnBall(r) {
    var P = XF.player; if (!P) return;
    var fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    var bx = P.x + fx * 1.15, bz = P.z + fz * 1.15;
    var gy = groundAt(bx, bz);
    S.ball = { x: bx, z: bz, y: gy + (r || 0.3), r: r || 0.3, vx: 0, vz: 0, vy: 0, fly: false, rot: 0 };
    S.ballMesh.visible = true; S.ballMesh.scale.setScalar(S.ball.r); S.ballMesh.position.set(bx, S.ball.y, bz);
  }
  S.debugSpawnBall = function (r) { spawnBall(r); return S.ball; };
  S.throwBall = function () {
    var b = S.ball; if (!b || b.fly) return;
    var P = XF.player; var fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    b.fly = true; b.vx = fx * 10.5; b.vz = fz * 10.5; b.vy = 5.2;
  };
  S.buildSnowmanNow = function () {
    var b = S.ball; if (!b) return null;
    var P = XF.player, r = b.r;
    var gy = groundAt(b.x, b.z);
    var g = new THREE.Group();
    var base = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), S.matSnow); base.position.y = r * 0.92; base.castShadow = true; g.add(base);
    var rm = r * 0.74;
    var mid = new THREE.Mesh(new THREE.SphereGeometry(rm, 18, 12), S.matSnow); mid.position.y = r * 0.92 + rm * 0.78; mid.castShadow = true; g.add(mid);
    var rh = r * 0.52;
    var hy = mid.position.y + rm * 0.78 + rh * 0.78;
    var head = new THREE.Mesh(new THREE.SphereGeometry(rh, 16, 12), S.matSnow); head.position.y = hy; head.castShadow = true; g.add(head);
    var fz = rh * 0.86;
    [-1, 1].forEach(function (s) { var e = new THREE.Mesh(new THREE.SphereGeometry(rh * 0.11, 8, 6), S.matCoal); e.position.set(s * rh * 0.34, hy + rh * 0.2, fz); g.add(e); });
    var nose = new THREE.Mesh(new THREE.ConeGeometry(rh * 0.13, rh * 0.62, 8), S.matCarrot); nose.rotation.x = Math.PI / 2; nose.position.set(0, hy + rh * 0.02, fz + rh * 0.28); g.add(nose);
    for (var mi = 0; mi < 3; mi++) { var m = new THREE.Mesh(new THREE.SphereGeometry(rh * 0.075, 6, 5), S.matCoal); m.position.set(0, hy - rh * 0.25 - mi * rh * 0.16, fz * 0.92); g.add(m); }
    // 围巾
    var scarf = new THREE.Mesh(new THREE.TorusGeometry(rm * 0.72, rm * 0.16, 8, 18), S.matScarf); scarf.rotation.x = Math.PI / 2; scarf.position.y = mid.position.y + rm * 0.76; g.add(scarf);
    var tail = new THREE.Mesh(new THREE.BoxGeometry(rm * 0.3, rm * 0.85, rm * 0.14), S.matScarf); tail.position.set(rm * 0.55, mid.position.y + rm * 0.4, rm * 0.55); tail.rotation.z = -0.2; g.add(tail);
    // 树枝手臂
    [-1, 1].forEach(function (s) {
      var arm = new THREE.Mesh(new THREE.CylinderGeometry(rm * 0.05, rm * 0.075, rm * 1.5, 6), S.matTwig);
      arm.position.set(s * rm * 1.15, mid.position.y + rm * 0.2, 0); arm.rotation.z = s * 1.15; g.add(arm);
    });
    // 礼帽
    var hatM = new THREE.Mesh(new THREE.CylinderGeometry(rh * 0.62, rh * 0.68, rh * 0.85, 14), S.matHat); hatM.position.y = hy + rh * 0.98; g.add(hatM);
    var brim = new THREE.Mesh(new THREE.CylinderGeometry(rh * 1.02, rh * 1.02, rh * 0.12, 16), S.matHat); brim.position.y = hy + rh * 0.62; g.add(brim);
    var band = new THREE.Mesh(new THREE.CylinderGeometry(rh * 0.7, rh * 0.7, rh * 0.16, 14), S.matScarf); band.position.y = hy + rh * 0.74; g.add(band);
    // 面向玩家
    var dx = (P ? P.x : b.x) - b.x, dz = (P ? P.z : b.z + 3) - b.z;
    g.rotation.y = Math.atan2(dx, dz);
    g.position.set(b.x, gy, b.z);
    S.scene.add(g);
    S.snowmen.push(g);
    S.ballMesh.visible = false; S.ball = null;
    return g;
  };
  function puff(x, y, z, r) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), S.matSnow.clone());
    m.material.transparent = true; m.material.opacity = 0.9;
    m.position.set(x, y, z); m.scale.setScalar(r * 0.6);
    S.scene.add(m); S.puffs.push({ m: m, t: 0, r: r });
  }

  // 雪球玩法每帧
  function tickSnowGame(dt, P) {
    var I = XF.input, C = XF.clock;
    var gy = groundAt(P.x, P.z);
    var onSnowGround = S.winter > 0.55 && gy > -1.2;
    var pressingR = I && I.just && I.just['KeyR'];
    var b = S.ball;
    // 轨迹更新
    var pvx = (P.x - S._prevX) / Math.max(dt, 0.001), pvz = (P.z - S._prevZ) / Math.max(dt, 0.001);
    S._prevX = P.x; S._prevZ = P.z;
    if (pressingR && onSnowGround) {
      if (!b) {
        spawnBall(0.3);
        XF.ui.hud && XF.ui.hud.tip('推着雪球走会越滚越大 · 再按 <b>R</b> 投掷，滚到够大时按 <b>R</b> 堆雪人', 4200);
      } else if (!b.fly) {
        if (b.r >= 1.05) {
          S.buildSnowmanNow();
          XF.ui.hud && XF.ui.hud.toast('堆好了一个雪人！');
          if (XF.audio && XF.audio.sfx) { try { XF.audio.sfx('confirm'); } catch (e) { } }
        } else {
          S.throwBall();
        }
      }
    }
    b = S.ball;
    if (b) {
      if (b.fly) {
        b.vy -= 16 * dt;
        b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;
        var g2 = groundAt(b.x, b.z) + b.r;
        b.rot += (Math.abs(b.vx) + Math.abs(b.vz)) * dt / Math.max(0.2, b.r);
        if (b.y <= g2) {
          puff(b.x, g2, b.z, b.r * 1.6);
          S.ballMesh.visible = false; S.ball = null;
          if (XF.audio && XF.audio.sfx) { try { XF.audio.sfx('ui'); } catch (e) { } }
        } else { S.ballMesh.position.set(b.x, b.y, b.z); S.ballMesh.rotation.x = b.rot; }
      } else {
        // 玩家推球
        var dx = b.x - P.x, dz = b.z - P.z, d = Math.hypot(dx, dz);
        var minD = b.r + 0.62;
        var pushSpd = Math.hypot(pvx, pvz);
        if (d < minD + 0.28 && d > 0.001) {
          var nx = dx / d, nz = dz / d;
          if (d < minD) { b.x = P.x + nx * minD; b.z = P.z + nz * minD; }
          if (pushSpd > 0.35) {
            // 沿玩家前进方向推（防止从球里穿过去）
            var along = pvx * nx + pvz * nz;
            if (along > -0.2) {
              var sp = Math.min(4.2, pushSpd * 0.95);
              b.vx = nx * sp; b.vz = nz * sp;
            }
          }
        }
        // 惯性 + 摩擦
        b.x += b.vx * dt; b.z += b.vz * dt;
        var fr = Math.exp(-3.4 * dt); b.vx *= fr; b.vz *= fr;
        var sp2 = Math.hypot(b.vx, b.vz);
        if (sp2 > 0.06) {
          var dist = sp2 * dt;
          b.rot += dist / Math.max(0.2, b.r);
          // 越滚越大（有上限）
          var room = Math.max(0, 1 - b.r / 2.5);
          b.r = Math.min(2.45, b.r + dist * 0.048 * (0.35 + room));
        }
        // 不能滚进海里：贴岸线
        var gb = groundAt(b.x, b.z);
        if (gb <= -1.2 && S.winter > 0.5) { /* 海滩雪地上也可滚，-1.24 是雪滩下限 */ }
        b.y = gb + b.r;
        S.ballMesh.scale.setScalar(b.r);
        S.ballMesh.position.set(b.x, b.y, b.z);
        S.ballMesh.rotation.x = b.rot;
      }
    }
    // 雪雾
    for (var i = S.puffs.length - 1; i >= 0; i--) {
      var p = S.puffs[i]; p.t += dt;
      var k = p.t / 0.55;
      p.m.scale.setScalar(p.r * (0.6 + k * 1.4));
      p.m.material.opacity = Math.max(0, 0.9 * (1 - k));
      if (k >= 1) { S.scene.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); S.puffs.splice(i, 1); }
    }
  }

  // ======================= 每帧更新 =======================
  var _terrainStep = -1;
  S.update = function (dt) {
    var C = XF.clock; if (!C) return;
    S._time += dt;
    var t = S._time;
    if (!S.scene) return;
    ensureTerrainCache();
    var P = XF.player;
    var cam = XF.engine && XF.engine.camera;
    var season = C.season();
    var _P0 = XF.player, _inKang = !!(XF.climate && _P0 && XF.climate.isKang(_P0.x, _P0.z));
    // R60 康岛低纬：无冬无雪；方岛冬季才下雪
    if (_inKang && (C.weatherTo === 'snow' || C.weather === 'snow')) C.setWeather('sunny', true);
    if (!_inKang && season === 'winter' && C.weatherTo !== 'snow' && C.weather !== 'snow' && !C.forceWeather) C.setWeather('snow', true);
    // 季节变化
    if (S._lastSeason === null) S._lastSeason = season;
    if (season !== S._lastSeason) {
      var prevS = S._lastSeason; S._lastSeason = season;
      var info = C.seasonInfo();
      var twBusy = XF.ui && XF.ui.timewheel && XF.ui.timewheel.spinning;
      if (season === 'winter' && !_inKang) { if (C.weatherTo !== 'snow' && C.weather !== 'snow') C.setWeather('snow', true); }
      else if (C.weatherTo === 'snow' || C.weather === 'snow') { C.setWeather('cloudy', true); }
      if (!twBusy) {
        var msg = _inKang ? '☀ 康岛纬度低、四季温暖——这里永远不会下雪' : { spring: '🌸 春天来了，岛上的花开得正好', summer: '☀ 夏天到了，去海边吹吹风吧', autumn: '🍂 秋风起，叶子黄了', winter: '❄ 冬天到了，方岛开始下雪——按 R 可以团雪球、滚雪球、堆雪人！' }[season];
        if (XF.ui.hud && msg) XF.ui.hud.toast(msg, true);
      }
      if (season === 'winter' && prevS !== 'winter' && !_inKang) {
        XF.ui.hud && XF.ui.hud.tip('方岛下雪了：出门记得去玄关衣柜穿羽绒服；按 <b>R</b> 团雪球、滚雪球、堆雪人', 5600);
      }
    }
    // 冬季因子（康岛恒为 0）
    var wTarget = (season === 'winter' && !_inKang) ? 1 : 0;
    S.winter += (wTarget - S.winter) * Math.min(1, dt * 2.0);
    if (Math.abs(wTarget - S.winter) < 0.004) S.winter = wTarget;
    var wi = Math.round(S.winter * 8);
    if (wi !== _terrainStep) { _terrainStep = wi; applyTerrain(1, S.winter); applyFrost(S.winter); }
    // R66：草坪/绿化带/中央隔离带上的实际积雪层（扫过的路面上不生成）
    if (snowLayer) {
      var sv = !_inKang && S.winter > 0.08;
      if (snowLayer.visible !== sv) snowLayer.visible = sv;
      if (sv) snowLayer.material.opacity = Math.min(1, S.winter * 1.3);
    }
    // 沙滩沙地层调色：春淡金 / 夏风之旅人金 / 秋琥珀 / 冬渐隐成雪
    if (S._bs && S._bs.material) {
      var tint = S._seasonTint || (S._seasonTint = { spring: new THREE.Color(1.0, 0.85, 0.68), summer: new THREE.Color(1.0, 0.76, 0.46), autumn: new THREE.Color(1.0, 0.74, 0.54), winter: new THREE.Color(1, 1, 1) });
      var tg = tint[season] || tint.summer;
      S._bsTint.lerp(tg, Math.min(1, dt * 2.2));
      if (S.winter > 0.001) S._bsTint.lerp(tint.winter, Math.min(1, dt * 2.2 * S.winter + S.winter * S.winter * 0.5));
      S._bs.material.color.copy(S._bsTint);
      S._bs.material.opacity = Math.max(0, 1 - S.winter * 1.08);
      S._bs.visible = S.winter < 0.985;
    }
    // 沙草团：冬天被雪盖住（不再露出绿草尖）
    if (S.tufts && S.tufts.length) { var tv = S.winter < 0.5; if (S.tufts[0].visible !== tv) { S.tufts[0].visible = tv; S.tufts[1].visible = tv; } }
    // 屋顶雪盖（不透明实例化，避免透明大面积填充拖慢低配机）
    if (S.roofSnow) { S.roofSnow.visible = S.winter > 0.12; }
    // 季节挂饰
    ['spring', 'summer', 'autumn', 'winter'].forEach(function (key) {
      var vis = season === key;
      S.decor[key].forEach(function (d, i) { if (d.visible !== vis) d.visible = vis; if (vis) d.rotation.y = Math.sin(t * 1.3 + i * 1.4) * 0.09; });
    });
    // 雪花粒子
    var snowAmt = _inKang ? 0 : (C.snow || 0);
    if (S.snowPts) {
      var svis = snowAmt > 0.02 && !(XF.world.interiors && XF.world.interiors.current);
      S.snowPts.visible = svis;
      if (svis) {
        var cx = cam ? cam.position.x : (P ? P.x : 0), cy = cam ? cam.position.y : 0, cz = cam ? cam.position.z : (P ? P.z : 0);
        var sd = S.snowData, pos = sd.pos, wind = (C.wind || 0.4) * 2.2;
        for (var i = 0; i < SNOW_N; i++) {
          var i3 = i * 3;
          pos[i3] += (wind + Math.sin(t * 1.1 + sd.ph[i]) * 0.9) * dt;
          pos[i3 + 1] -= sd.spd[i] * dt;
          pos[i3 + 2] += Math.cos(t * 0.9 + sd.ph[i]) * 0.6 * dt;
          if (pos[i3 + 1] < 0) pos[i3 + 1] += SNOW_H;
          if (pos[i3] > SNOW_BOX) pos[i3] -= SNOW_BOX * 2; else if (pos[i3] < -SNOW_BOX) pos[i3] += SNOW_BOX * 2;
          if (pos[i3 + 2] > SNOW_BOX) pos[i3 + 2] -= SNOW_BOX * 2; else if (pos[i3 + 2] < -SNOW_BOX) pos[i3 + 2] += SNOW_BOX * 2;
        }
        S.snowPts.geometry.attributes.position.needsUpdate = true;
        S.snowPts.material.opacity = Math.min(0.95, snowAmt * 1.05);
        S.snowPts.material.size = snowAmt > 0.6 ? 0.27 : 0.22;
        // 粒子层锚定在相机周围：本地 y 从 0..SNOW_H 对应相机下方 10m 起
        S.snowPts.position.set(cx, cy - 10, cz);
      }
    }
    // 季节氛围粒子
    if (S.ambPts) {
      var mode = season === 'spring' ? 'petal' : season === 'autumn' ? 'leaf' : (season === 'summer' && C.isNight() && snowAmt < 0.2 ? 'firefly' : '');
      if (season === 'winter') mode = '';
      var ad = S.ambData, ap = ad.pos;
      S.ambPts.visible = !!mode && !(XF.world.interiors && XF.world.interiors.current);
      if (S.ambPts.visible) {
        if (ad.mode !== mode) {
          ad.mode = mode;
          if (mode === 'petal') { S.ambPts.material.color.setHex(0xffc0d6); S.ambPts.material.size = 0.28; S.ambPts.material.opacity = 0.85; S.ambPts.material.blending = THREE.NormalBlending; }
          else if (mode === 'leaf') { S.ambPts.material.color.setHex(0xe08a3a); S.ambPts.material.size = 0.34; S.ambPts.material.opacity = 0.9; S.ambPts.material.blending = THREE.NormalBlending; }
          else { S.ambPts.material.color.setHex(0xd8ff8a); S.ambPts.material.size = 0.26; S.ambPts.material.opacity = 0.95; S.ambPts.material.blending = THREE.AdditiveBlending; }
        }
        var px = cam ? cam.position.x : 0, pz = cam ? cam.position.z : 0, py = cam ? cam.position.y : 0;
        for (var j = 0; j < AMB_N; j++) {
          var j3 = j * 3, phj = ad.ph[j];
          if (mode === 'firefly') {
            ap[j3] += Math.sin(t * 0.7 + phj) * 0.5 * dt;
            ap[j3 + 1] = Math.sin(t * 0.9 + phj * 2) * 0.7 + 1.2 + (j % 5) * 0.25;
            ap[j3 + 2] += Math.cos(t * 0.6 + phj) * 0.5 * dt;
          } else {
            ap[j3] += (0.9 + Math.sin(t + phj) * 0.7) * dt;
            ap[j3 + 1] -= (mode === 'leaf' ? 0.9 : 0.55) * dt;
            ap[j3 + 2] += Math.cos(t * 0.8 + phj) * 0.9 * dt;
            if (ap[j3 + 1] < -0.3) ap[j3 + 1] += 9.3;
          }
          // 环绕相机
          var rrx = ap[j3] - px;
          if (rrx > 23) ap[j3] -= 46; else if (rrx < -23) ap[j3] += 46;
          var rrz = ap[j3 + 2] - pz;
          if (rrz > 23) ap[j3 + 2] -= 46; else if (rrz < -23) ap[j3 + 2] += 46;
        }
        S.ambPts.geometry.attributes.position.needsUpdate = true;
        S.ambPts.position.set(0, (py - 1.2), 0);
      }
    }
    // 海滩光粒 / 光斑 / 浪花
    var onBeach = P && !P.hidden && !(XF.world.interiors && XF.world.interiors.current) && onWestBeach(P.x, P.z);
    if (S.motePts) {
      var dayK = clamp(1 - (C.cloud || 0) * 0.7, 0, 1);
      var mv = onBeach && S.winter < 0.5 && !C.isNight();
      S.motePts.visible = mv;
      if (mv) {
        var md = S.moteData, mp = md.pos, mb = md.base;
        for (var k = 0; k < MOTE_N; k++) {
          var k3 = k * 3, p3 = md.ph[k];
          mp[k3] = P.x + mb[k3] + Math.sin(t * 0.5 + p3) * 1.1;
          mp[k3 + 2] = P.z + mb[k3 + 2] + Math.cos(t * 0.42 + p3) * 1.1;
          var up = (t * md.sp[k] + p3) % 2.1;
          mp[k3 + 1] = groundAt(mp[k3], mp[k3 + 2]) + 0.12 + up;
        }
        S.motePts.geometry.attributes.position.needsUpdate = true;
        S.motePts.material.opacity = 0.5 * dayK * (0.72 + Math.sin(t * 1.6) * 0.28);
      }
    }
    var patchK = onBeach || (cam && cam.position.z > 1000 && cam.position.z < 1460 && cam.position.x < -200 && cam.position.x > -1100) ? 1 : 0;
    for (var pi = 0; pi < S.patches.length; pi++) {
      S.patches[pi].visible = patchK > 0 && S.winter < 0.6;
    }
    if (S.foamTex) { S.foamTex.offset.x = (t * 0.035) % 1; S.foamMat.opacity = 0.66 + Math.sin(t * 1.3) * 0.12; }
    // 红幡飘动
    if (S.banners.length && (onBeach || patchK)) {
      for (var bi = 0; bi < S.banners.length; bi++) {
        var bn = S.banners[bi], arrP = bn.geo.attributes.position.array, base = bn.base;
        for (var vv = 0; vv < arrP.length; vv += 3) {
          var vx = base[vv], vy = base[vv + 1], u = clamp(vx / 5.2, 0, 1);
          arrP[vv + 2] = Math.sin(vx * 1.35 - t * 4.2 + bn.ph) * u * 0.78 + Math.sin(vx * 2.8 - t * 6.8 + bn.ph * 2) * u * 0.16;
          arrP[vv + 1] = vy + Math.sin(vx * 1.1 - t * 3.1 + bn.ph) * u * 0.18;
        }
        bn.geo.attributes.position.needsUpdate = true;
        bn.geo.computeVertexNormals();
      }
    }
    // —— 雪球玩法（只在可自由操作时）——
    if (P && !P.hidden && !(XF.world.interiors && XF.world.interiors.current)) {
      var modal = (XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) || (XF.ui.phone && XF.ui.phone.open) || (XF.ui.map && XF.ui.map.vis) ||
        (XF.ui.settings && XF.ui.settings.vis) || (XF.ui.timewheel && XF.ui.timewheel.isOpen) || (XF.ui.os && XF.ui.os.vis) || (XF.ui.freechat && XF.ui.freechat.isOpen) || (XF.world.beach && XF.world.beach.panelOpen) || XF.inputLocked;
      if (!modal) {
        S._prevX = S._prevX || P.x; S._prevZ = S._prevZ || P.z;
        tickSnowGame(dt, P);
      }
    }
  };
})();