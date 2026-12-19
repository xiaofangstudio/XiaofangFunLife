/* 小方趣生活 · 轨道交通与地标： *   - 环岛线：倒挂式磁悬浮（固定永磁梁 + 支撑柱 + 车顶钩爪 + 流线银白车厢，离地 17 米） *   - 方岛之眼：318 米螺旋观光塔 + 圆环观景舱 *   - 真空管道：通往远方的透明管道与信风号 *   - 云上中转站与信风号（开场专用场景，位于 (3000, 320, 3000) 的云海之上） */(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util, M = XF.world.mats;
  var T = {
    BEAM_Y: 17, PLAT_Y: 12.3,
    stations: [], curve: null, length: 0, train: null, riding: false,
    trainState: { s: 0, speed: 0, dwell: 0, next: 0, doorsOpen: 0 },
    ride: { view: 0, boardStation: 0, targetStation: 3, doneCb: null },
    trainMesh: null, cars: []
  };
  XF.world.transit = T;
  var STATION_DEFS = [
    { id: 'community_station', name: '珊瑚湾站', x: -790, z: 250 },
    { id: 'west_shore', name: '西岸站', x: -620, z: 700 },
    { id: 'seaside_park', name: '海滨公园站', x: 20, z: 1100 },
    { id: 'biwowan', name: '碧波湾站', x: 600, z: 1000 },
    { id: 'east_shore', name: '东岸站', x: 930, z: 300 },
    { id: 'college', name: '学院站', x: 620, z: -490 },
    { id: 'cyberport', name: '数码港站', x: 250, z: -60 },
    { id: 'central', name: '中心区站', x: -60, z: 30 }
  ];
  function colorBox(w, h, d, x, y, z, col, ry) {
    var g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { arr[i * 3] = col[0]; arr[i * 3 + 1] = col[1]; arr[i * 3 + 2] = col[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  function cylC(rt, rb, h, seg, x, y, z, col) {
    var g = new THREE.CylinderGeometry(rt, rb, h, seg || 10); g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { arr[i * 3] = col[0]; arr[i * 3 + 1] = col[1]; arr[i * 3 + 2] = col[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  var silver = [0.82, 0.86, 0.9], dark = [0.14, 0.17, 0.2], glass = [0.08, 0.16, 0.24], cyan = [0.35, 0.85, 1.0], white = [0.95, 0.96, 0.97], deco = [0.18, 0.45, 0.62];
  T.init = function (scene) {
    // ---------- 环岛线曲线 ----------
    var pts = STATION_DEFS.map(function (s) { return new THREE.Vector3(s.x, T.BEAM_Y, s.z); });
    var curve = T.curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.35);
    curve.arcLengthDivisions = 800;
    T.length = curve.getLength();
    // 计算每个站的弧长位置
    var N = 1600, samples = [];
    for (var i = 0; i < N; i++) samples.push(curve.getPointAt(i / N));
    STATION_DEFS.forEach(function (sd, idx) {
      var best = 0, bd = 1e18;
      for (var k = 0; k < N; k++) { var d = U.dist2(samples[k].x, samples[k].z, sd.x, sd.z); if (d < bd) { bd = d; best = k; } }
      sd.u = best / N; sd.s = sd.u * T.length; sd.idx = idx;
      sd.pos = new THREE.Vector3(sd.x, T.BEAM_Y, sd.z);
      var tan = curve.getTangentAt(sd.u);
      sd.tangent = tan; sd.angle = Math.atan2(tan.x, tan.z);
      T.stations.push(sd);
    });
    T.stations.sort(function (a, b) { return a.s - b.s; });
    T.stations.forEach(function (s, i) { s.idx = i; });
    // ---------- 轨道梁（TubeGeometry）+ 发光缝隙 ----------
    var beamGeo = new THREE.TubeGeometry(curve, 520, 0.62, 8, true);
    var beamMat = new THREE.MeshStandardMaterial({ color: 0xa8b3bc, roughness: 0.32, metalness: 0.8 });
    var beam = new THREE.Mesh(beamGeo, beamMat);
    beam.castShadow = true; beam.name = 'ring_beam';
    scene.add(beam);
    // 发光缝隙（梁底一条亮线）
    var glowPts = [];
    for (var g = 0; g <= 520; g++) { var p = curve.getPointAt(g / 520); glowPts.push(new THREE.Vector3(p.x, p.y - 0.68, p.z)); }
    var glowCurve = new THREE.CatmullRomCurve3(glowPts, true);
    var glow = new THREE.Mesh(new THREE.TubeGeometry(glowCurve, 520, 0.1, 4, true), new THREE.MeshBasicMaterial({ color: 0x66e4ff }));
    scene.add(glow);
    // ---------- 支撑柱（每隔 ~34m）----------
    var pillarsB = new XF.world.Builder();
    var nPil = Math.round(T.length / 34);
    for (var pi = 0; pi < nPil; pi++) {
      var u = pi / nPil;
      var pp = curve.getPointAt(u);
      // 跳过站台正中
      var nearStation = false;
      for (var si = 0; si < T.stations.length; si++) {
        if (Math.abs(T.stations[si].s - u * T.length) < 12) { nearStation = true; break; }
      }
      if (nearStation) continue;
      pillarsB.cyl(0.42, 0.52, T.BEAM_Y - 0.9, 8, pp.x, (T.BEAM_Y - 0.9) / 2, pp.z);
      pillarsB.box(0.9, 0.5, 0.9, pp.x, T.BEAM_Y - 0.85, pp.z);
      // 柱底护栏墩
      pillarsB.cyl(0.9, 1.0, 0.5, 8, pp.x, 0.25, pp.z);
    }
    var pillarMesh = pillarsB.mesh(new THREE.MeshStandardMaterial({ color: 0x9aa4ac, roughness: 0.42, metalness: 0.65 }), true, false);
    pillarMesh.name = 'ring_pillars';
    scene.add(pillarMesh);
    // ---------- 站台（第三轮重做：空铁轨道在上方、车挂梁下；站台在轨道一侧，底下是通透的柱子，不再是一根实心大塔）----------
    T.stations.forEach(function (sd, idx) {
      var ang = Math.atan2(sd.tangent.x, sd.tangent.z); // 沿切线
      var nx = Math.cos(ang), nz = -Math.sin(ang);
      // 指向站台一侧的法线
      var POFF = 5.9;
                                    // 站台中心距轨道中心 5.9m，近轨边缘正好贴着车门
      var px = sd.x + nx * POFF, pz = sd.z + nz * POFF;
      sd.px = px; sd.pz = pz;
      var plat = new THREE.Group();
      plat.position.set(px, T.PLAT_Y - 0.3, pz);
      plat.rotation.y = ang;
      var deckMat = new THREE.MeshStandardMaterial({ color: 0xeef2f5, roughness: 0.55 });
      var deck = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.6, 23), deckMat);
      deck.receiveShadow = true; plat.add(deck);
      // 站台地砖线 + 近轨侧安全黄线
      var strip = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 22.4), new THREE.MeshBasicMaterial({ color: 0x18b4dd }));
      strip.rotation.x = -Math.PI / 2; strip.position.set(-3.0, 0.315, 0); plat.add(strip);
      var yellow = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 22.4), new THREE.MeshBasicMaterial({ color: 0xffc43a }));
      yellow.rotation.x = -Math.PI / 2; yellow.position.set(-4.0, 0.318, 0); plat.add(yellow);
      // 外侧玻璃安全门/栏（+x 侧为远离轨道侧）
      var railMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.35, metalness: 0.55 });
      var glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd8ee, transparent: true, opacity: 0.3, roughness: 0.12, metalness: 0.2, depthWrite: false });
      var glass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 22.6), glassMat); glass.position.set(4.05, 0.95, 0); plat.add(glass);
      var railTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 22.8), railMat); railTop.position.set(4.05, 1.55, 0); plat.add(railTop);
      // 侧面半透明雨棚（只遮外侧半边，不再横在悬挂列车上）
      var roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 23), glassMat); roof.position.set(2.35, 3.55, 0); plat.add(roof);
      [1.0, 3.7].forEach(function (cx) { [-10.5, -3.5, 3.5, 10.5].forEach(function (cz) { var col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.55, 8), railMat); col.position.set(cx, 1.9, cz); plat.add(col); }); });
      // 站名牌（立在外侧玻璃上方，不挡列车）
      var signTex = M.textTexture('环岛空铁 · ' + sd.name, { w: 640, h: 128, bg: '#f4fbff', fg: '#0a6f95', size: 54 });
      [-11.35, 11.35].forEach(function (sz, si) {
        var sign = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.45), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide, toneMapped: false }));
        // 两块牌都朝 +z：一块给站台上的人看，一块正对从站外楼梯上来的人
        sign.position.set(0.4, 2.6, sz); plat.add(sign);
      });
      // 站台长椅 + 线路牌
      for (var bch = -1; bch <= 1; bch++) { var seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 2.6), new THREE.MeshStandardMaterial({ color: 0x5fb6d8 })); seat.position.set(3.0, 0.62, bch * 6.5); plat.add(seat); }
      scene.add(plat);
      sd.platGroup = plat;
      sd.platY = T.PLAT_Y;
      // 平台下方：细长 V 形支撑柱 + 横梁（底下是空的、通透视）
      var below = new THREE.Group(); below.position.set(px, 0, pz); below.rotation.y = ang;
      [-9.2, 9.2].forEach(function (cz) {
        [2.6, 3.4].forEach(function (cx) {
          var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, T.PLAT_Y - 0.6, 10), new THREE.MeshStandardMaterial({ color: 0xc9d5dd, roughness: 0.5, metalness: 0.4 }));
          leg.position.set(cx, (T.PLAT_Y - 0.6) / 2, cz); leg.castShadow = true; below.add(leg);
        });
        var cross = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.42, 0.5), new THREE.MeshStandardMaterial({ color: 0xbccad4, roughness: 0.5, metalness: 0.4 }));
        cross.position.set(0, T.PLAT_Y - 0.85, cz); below.add(cross);
      });
      scene.add(below);
      // ---------- 地面站厅（玻璃站厅，可走进去；扶梯通往上方站台 —— 像地铁站但方向朝上）----------
      var ox = sd.x + nx * 6.2, oz = sd.z + nz * 6.2;
      sd.lobby = { x: ox, z: oz };
      var lobby = new THREE.Group();
      lobby.position.set(ox, 0, oz); lobby.rotation.y = ang;
      // 地台（一级台阶高 0.12）+ 四角柱 + 玻璃幕墙（背侧留入口）
      var floorS = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 8.4), new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.7 }));
      floorS.position.y = 0.12; floorS.receiveShadow = true; lobby.add(floorS);
      var colMat = new THREE.MeshStandardMaterial({ color: 0xf2f6f9, roughness: 0.4, metalness: 0.2 });
      var wallMat = new THREE.MeshStandardMaterial({ color: 0x9fd8ee, transparent: true, opacity: 0.32, roughness: 0.12, depthWrite: false });
      [-4.3, 4.3].forEach(function (cx) { [-3.8, 3.8].forEach(function (cz) { var cM = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.2, 0.32), colMat); cM.position.set(cx, 2.1, cz); lobby.add(cM); }); });
      // 屋顶（浅色薄板）
      var lobbyRoof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.22, 8.8), colMat); lobbyRoof.position.y = 4.3; lobbyRoof.castShadow = true; lobby.add(lobbyRoof);
      // 背墙玻璃 + 两侧玻璃（本地 +z 朝外留门）
      var backGlass = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.6, 0.08), wallMat); backGlass.position.set(0, 2.0, -3.8); lobby.add(backGlass);
      [-4.3, 4.3].forEach(function (cx) { var sg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.6, 7.4), wallMat); sg.position.set(cx, 2.0, 0); lobby.add(sg); });
      // 站厅内：自动售票机、闸机、吊顶灯
      var kioskMat = new THREE.MeshStandardMaterial({ color: 0x2a9cc8, roughness: 0.35, metalness: 0.3 });
      [-2.6, -1.4].forEach(function (kx) { var km = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.7), kioskMat); km.position.set(kx, 1.05, -3.2); lobby.add(km); var ks = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), new THREE.MeshBasicMaterial({ color: 0xdff6ff })); ks.position.set(kx, 1.45, -2.83); lobby.add(ks); });
      for (var gi = -1; gi <= 1; gi++) { var gate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.0, 1.4), new THREE.MeshStandardMaterial({ color: 0xe6edf2, roughness: 0.4, metalness: 0.3 })); gate.position.set(gi * 1.5, 0.62, 0.8); lobby.add(gate); }
      for (var li = -1; li <= 1; li++) { var lt = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff })); lt.position.set(li * 2.4, 4.05, 0); lobby.add(lt); }
      // 扶梯：从站厅里斜向上通往 12.3m 高的站台（玻璃罩 + 踏板）
      var escLen = Math.hypot(T.PLAT_Y - 4.3, 7.6); // 从站厅顶穿出去，续到站台
      var esc = new THREE.Group();
      esc.position.set(1.8, T.PLAT_Y / 2 + 0.2, -4.2);
      esc.rotation.x = -Math.atan2(7.6, T.PLAT_Y + 0.3);
      var escStep = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.25, escLen + 4), new THREE.MeshStandardMaterial({ color: 0xd6e1e8, roughness: 0.5, metalness: 0.3 }));
      esc.add(escStep);
      [-1.05, 1.05].forEach(function (ex) { var hr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, escLen + 4), glassMat); hr.position.set(ex, 0.6, 0); esc.add(hr); });
      lobby.add(esc);
      // 站厅招牌（浅底蓝字）
      var lobbySign = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.35), new THREE.MeshBasicMaterial({ map: M.textTexture('环岛空铁 · ' + sd.name + ' 站', { w: 640, h: 128, bg: '#f4fbff', fg: '#0a6f95', size: 58 }), side: THREE.DoubleSide, toneMapped: false }));
      lobbySign.position.set(0, 4.75, 4.25); lobby.add(lobbySign);
      scene.add(lobby);
      sd.lobbyGroup = lobby;
      XF.world.addBox(ox, oz, 9.1, 8.3, -1, 0.24, 'station_lobby_floor');
      // 站台甲板碰撞（可站立行走，与站台同位置）
      sd.platColliderIndex = XF.world.colliders.length;
      XF.world.colliders.push({
        type: 'obb', x: px, z: pz, w: 8.4, d: 23, rot: ang, tag: 'platform',
        minY: T.PLAT_Y - 0.6, maxY: T.PLAT_Y, y0: T.PLAT_Y - 0.6, y1: T.PLAT_Y,
        minX: px - 12, maxX: px + 12, minZ: pz - 12, maxZ: pz + 12
      });
      // ---------- 站外露天楼梯 + 扶梯：从地面走（或乘扶梯）上站台，不用按 E 传送 ----------
      (function () {
        var nst = 40, srise = T.PLAT_Y / nst, srun = 0.5, z0 = 11.5;
        var sa = Math.sin(ang), ca = Math.cos(ang);
        var slope = Math.atan2(T.PLAT_Y, 20), runLen = Math.hypot(T.PLAT_Y, 20);
        var gs = [];
        for (var q = 0; q < nst; q++) {
          var ly = T.PLAT_Y - q * srise;          // 越靠近站台越高
          var zz = z0 + q * srun + srun / 2;
          var g2 = new THREE.BoxGeometry(1.66, ly, srun + 0.02);
          g2.translate(-0.87, ly / 2, zz);
          gs.push(g2);
          XF.world.addObb(px + zz * sa, pz + zz * ca, 3.4, srun + 0.04, -ang, 0, ly, 'stair');
        }
        var stm = new THREE.Mesh(U.mergeGeoms(gs), new THREE.MeshStandardMaterial({ color: 0xdfe7ec, roughness: 0.62 }));
        stm.position.set(px, 0, pz); stm.rotation.y = ang; stm.castShadow = true; stm.receiveShadow = true; scene.add(stm);
        // 扶梯（右半）：斜面梯板 + 齿状踏板 + 两侧玻璃
        var eg = [];
        var plate = new THREE.BoxGeometry(1.52, 0.16, runLen);
        plate.rotateX(slope); plate.translate(0.87, T.PLAT_Y / 2 - 0.06, z0 + 10);
        eg.push(plate);
        for (var sq = 0; sq < 32; sq++) {
          var sz3 = z0 + 0.4 + sq * 0.58;
          var sy3 = (z0 + 20 - sz3) * (T.PLAT_Y / 20);
          var tg = new THREE.BoxGeometry(1.44, 0.05, 0.2);
          tg.rotateX(slope); tg.translate(0.87, sy3 + 0.03, sz3);
          eg.push(tg);
        }
        var esm = new THREE.Mesh(U.mergeGeoms(eg), new THREE.MeshStandardMaterial({ color: 0xcdd9e1, roughness: 0.42, metalness: 0.5 }));
        esm.position.set(px, 0, pz); esm.rotation.y = ang; scene.add(esm);
        // 扶手（按坡度倾斜，向站台一侧升高）
        var rg = [];
        [-1.72, 0, 1.72].forEach(function (rx2) {
          var rgGeo = new THREE.BoxGeometry(0.1, 0.1, runLen + 0.6);
          rgGeo.rotateX(slope);
          rgGeo.translate(rx2, T.PLAT_Y / 2 + 0.98, z0 + 10);
          rg.push(rgGeo);
        });
        var rm = new THREE.Mesh(U.mergeGeoms(rg), new THREE.MeshStandardMaterial({ color: 0x2f7f9c, roughness: 0.5 }));
        rm.position.set(px, 0, pz); rm.rotation.y = ang; scene.add(rm);
        // 两列玻璃挡板
        var gg = [];
        [-1.78, -0.06, 1.78].forEach(function (rx2) {
          var g3 = new THREE.BoxGeometry(0.06, 1.0, runLen + 0.2);
          g3.rotateX(slope); g3.translate(rx2, T.PLAT_Y / 2 + 0.5, z0 + 10);
          gg.push(g3);
        });
        var gm = new THREE.Mesh(U.mergeGeoms(gg), new THREE.MeshStandardMaterial({ color: 0x9fd8ee, transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.1 }));
        gm.position.set(px, 0, pz); gm.rotation.y = ang; scene.add(gm);
        // 楼梯口的闸机（付费区起点）：四座岛 + 两道闸翼，刷卡才抬
        var gz2 = 32.0, gateY = 0.72;
        var postMat = new THREE.MeshStandardMaterial({ color: 0xe6edf2, roughness: 0.4, metalness: 0.3 });
        var pg = [];
        [-1.25, -0.42, 0.42, 1.25].forEach(function (gx3) {
          var p2 = new THREE.BoxGeometry(0.2, 1.02, 1.3);
          p2.translate(gx3, 0.55, gz2); pg.push(p2);
        });
        // 两侧封边玻璃，防止绕闸
        [-1.95, 1.95].forEach(function (gx3) {
          var p3 = new THREE.BoxGeometry(0.3, 1.05, 1.3);
          p3.translate(gx3, 0.55, gz2); pg.push(p3);
        });
        var posts = new THREE.Mesh(U.mergeGeoms(pg), postMat);
        posts.position.set(px, 0, pz); posts.rotation.y = ang; scene.add(posts);
        var flapMat = new THREE.MeshStandardMaterial({ color: 0xbfe6f5, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.9 });
        var flapG = new THREE.Group(); flapG.position.set(px, gateY, pz); flapG.rotation.y = ang; scene.add(flapG);
        var zLocal = gz2;
        [-0.835, 0, 0.835].forEach(function (fxc) {
          [-0.2, 0.2].forEach(function (fo) {
            var fl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.06), flapMat);
            fl.position.set(fxc + fo, 0, zLocal); flapG.add(fl);
          });
        });
        sd.gateFlapG = flapG;
        sd.gateCol = {
          type: 'obb', x: px + gz2 * sa, z: pz + gz2 * ca, w: 4.4, d: 1.4, rot: -ang, minY: -1, maxY: 1.12, tag: 'railgate',
          minX: px + gz2 * sa - 3, maxX: px + gz2 * sa + 3, minZ: pz + gz2 * ca - 3, maxZ: pz + gz2 * ca + 3
        };
        XF.world.colliders.push(sd.gateCol);
        sd.gateOpen = false;
        // 闸机雨棚 + 指示牌
        var cn = new THREE.BoxGeometry(4.2, 0.14, 2.6); cn.translate(0, 2.7, gz2 + 0.3);
        var cnMesh = new THREE.Mesh(cn, new THREE.MeshStandardMaterial({ color: 0xf2f6f9, roughness: 0.45 }));
        cnMesh.position.set(px, 0, pz); cnMesh.rotation.y = ang; scene.add(cnMesh);
        var gSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.62), new THREE.MeshBasicMaterial({ map: M.textTexture('刷卡进站 · 环岛空铁 ' + sd.name, { w: 640, h: 128, bg: '#f7fbfd', fg: '#0d5d7a', size: 54 }), side: THREE.DoubleSide, toneMapped: false }));
        gSign.position.set(px + (gz2 + 1.55) * sa, 2.66, pz + (gz2 + 1.55) * ca);
        gSign.rotation.y = ang; scene.add(gSign);
        sd.gateGate = { x: px + (gz2 + 1.7) * sa, z: pz + (gz2 + 1.7) * ca, lz: gz2 };
      })();
      // 交互：站台站次表 + 服务中心（走近按 E）
      if (XF.game && XF.game.registerInteractable) {
        var nx2 = T.stations[(idx + 1) % T.stations.length], pv2 = T.stations[(idx - 1 + T.stations.length) % T.stations.length];
        // 楼梯口闸机：真的要刷卡，闸翼才抬起来
        XF.game.registerInteractable({
          id: 'railgate_' + idx, x: sd.gateGate.x, z: sd.gateGate.z, r: 3.4, label: '刷卡进站 · ' + sd.name,
          action: function () {
            var H = XF.ui.hud;
            if (sd.gateOpen) { if (H) H.toast('闸机已经开了，上去吧'); return; }
            if (!XF.game.hasItem('trafficcard')) { if (H) H.toast('终端里没有交通卡——先在售票机买一张'); return; }
            sd.gateOpen = true;
            sd.gateCol.maxY = -5;
            [-0.835, 0, 0.835].forEach(function (fxc, ai) {
              sd.gateFlapG.children[ai * 2].position.x = fxc - 0.62;
              sd.gateFlapG.children[ai * 2 + 1].position.x = fxc + 0.62;
            });
            if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
            if (H) H.toast('滴——绿灯，闸翼抬起，请进站');
          }
        });
        XF.game.registerInteractable({
          id: 'skystation_' + idx, x: px, z: pz, y: T.PLAT_Y, r: 6.0, label: '站台服务 · 站次表',
          action: function () {
            if (!XF.ui.hud.stationPanel) return;
            XF.ui.hud.stationPanel({
              title: sd.name + ' · 站台服务',
              sub: '看清列车开往的方向再上车：环岛线是单向环线，本站只有这一个方向。',
              rows: [
                { label: '本次列车 → ' + (nx2 ? nx2.name : ''), desc: '环岛线 · 单向环行 · 下一站 ' + (nx2 ? nx2.name : ''), value: '开往', active: true },
                { label: '反方向 ← ' + (pv2 ? pv2.name : ''), desc: '需先坐过一站，再在对向站台换乘', value: '不可直达' },
                { label: '服务中心', desc: '问询 / 失物招领 / 无障碍引导', value: '在站厅', onClick: function () { XF.ui.hud.closeStationPanel(); XF.ui.hud.toast('服务中心在楼下站厅，售票机和闸机都在那边'); } }
              ]
            });
          }
        });
      }
    });
    // ---------- 列车（3 节，倒挂）----------
    T.buildTrain(scene);
    // ---------- 方岛之眼 ----------
    T.buildEye(scene);
    // ---------- 真空管道 ----------
    T.buildVacuum(scene);
    // ---------- 云上中转站（开场）----------
    T.buildSkySet(scene);
    // ---------- 信风号车厢内景（开场过场专用，藏在云海另一侧）----------
    T.buildCarriage(scene);
  };
  T.buildTrain = function (scene) {
    var scene2 = scene;
    var cars = [];
    var paint = [0.91, 0.94, 0.96];
    for (var c = 0; c < 3; c++) {
      var geoms = [];
      // 车身（流线型：中段盒体 + 两端略收）
      geoms.push(colorBox(3.1, 2.75, 7.4, 0, 0, 0, paint));
      geoms.push(colorBox(2.7, 2.3, 0.8, 0, -0.1, -4.0, paint));
      geoms.push(colorBox(2.7, 2.3, 0.8, 0, -0.1, 4.0, paint));
      // 腰线
      geoms.push(colorBox(3.14, 0.22, 7.42, 0, -0.45, 0, [0.18, 0.52, 0.72]));
      // 大窗（弧形玻璃近似：深蓝玻璃带）
      geoms.push(colorBox(3.16, 1.25, 6.2, 0, 0.45, 0, glass));
      geoms.push(colorBox(2.86, 1.15, 7.46, 0, 0.45, 0, glass));
      // 车门框（两侧各一处）
      geoms.push(colorBox(3.18, 2.0, 1.1, 0, -0.2, 1.4, [0.72, 0.8, 0.86]));
      // 底部设备箱
      geoms.push(colorBox(2.4, 0.35, 6.2, 0, -1.5, 0, dark));
      // 车灯
      geoms.push(colorBox(0.5, 0.18, 0.1, 0.8, -0.7, 4.42, [1, 0.95, 0.8]));
      geoms.push(colorBox(0.5, 0.18, 0.1, -0.8, -0.7, 4.42, [1, 0.95, 0.8]));
      // 车顶连接座
      geoms.push(colorBox(1.4, 0.5, 1.6, 0, 1.58, 0, [0.3, 0.36, 0.42]));
      // 钩爪（向上卡进梁底）
      geoms.push(colorBox(0.7, 1.9, 0.9, 0, 2.7, 0, [0.42, 0.48, 0.55]));
      geoms.push(colorBox(1.15, 0.5, 1.15, 0, 3.65, 0, [0.55, 0.62, 0.7]));
      geoms.push(colorBox(0.2, 0.5, 0.28, 0, 3.98, 0, cyan));
      var mesh = new THREE.Mesh(U.mergeGeoms(geoms), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.55 }));
      mesh.castShadow = true;
      mesh.name = 'ring_train_car' + c;
      scene.add(mesh);
      cars.push(mesh);
    }
    T.cars = cars;
    T.trainState.s = T.stations[0].s - 8;
    T.trainState.speed = 0; T.trainState.dwell = 0; T.trainState.next = 0; T.trainState.doorsOpen = 0;
  };
  T.updateTrain = function (dt) {
    if (!T.cars.length) return;
    var st = T.trainState, L = T.length;
    var CAR_GAP = 8.4;
    var ns = T.stations[st.next % T.stations.length];
    if (st.dwell > 0) {
      st.dwell -= dt; st.speed = U.damp(st.speed, 0, 6, dt);
      st.doorsOpen = Math.min(1, st.doorsOpen + dt * 2.5);
      if (st.dwell <= 0) {
        st.next = (st.next + 1) % T.stations.length;
        if (T.riding && T.ride.doneCb && T.ride.alightNow) { T.alightNow(); }
      }
    } else {
      st.doorsOpen = 0;
      // 距下一站距离
      var sMod = ((st.s % L) + L) % L;
      var distNext = ns.s - sMod; if (distNext < -1) distNext += L;
      var targetV = 17;
      if (distNext < 40) targetV = Math.max(2.5, distNext * 0.6);
      st.speed = U.damp(st.speed, targetV, distNext < 30 ? 2.2 : 0.9, dt);
      st.s += st.speed * dt;
      if (distNext < 0.8 && st.speed < 4) {
        st.s = sMod + distNext; st.dwell = 7.5; st.speed = 0;
        if (XF.audio && XF.audio.ready) XF.audio.sfx('chime');
      }
    }
    // 摆放三节车厢
    for (var c = 0; c < T.cars.length; c++) {
      var s = st.s - c * CAR_GAP;
      var u = ((s / L) % 1 + 1) % 1;
      var p = T.curve.getPointAt(u);
      var tan = T.curve.getTangentAt(u);
      var m = T.cars[c];
      m.position.set(p.x, T.BEAM_Y - 3.0, p.z);
      m.rotation.y = Math.atan2(tan.x, tan.z);
    }
  };
  T.stationAt = function (s) {
    var L = T.length; s = ((s % L) + L) % L;
    for (var i = 0; i < T.stations.length; i++) {
      var a = T.stations[i].s;
      var d = Math.abs(s - a); d = Math.min(d, L - d);
      if (d < 2) return T.stations[i];
    }
    return null;
  };
  // 玩家在站台上按 E 上下车
  T.trainDockedAt = function (station) {
    var st = T.trainState;
    if (st.dwell <= 0) return false;
    var dockS = T.stations[st.next % T.stations.length].s;
    var d = Math.abs(((st.s % T.length) + T.length) % T.length - dockS);
    return d < 3 && station && Math.abs(station.s - dockS) < 2;
  };
  // 骑乘：进入车厢视角
  T.board = function (station) {
    T.riding = true;
    T.ride.boardStation = station.idx;
    T.ride.view = 0;
    if (XF.player) XF.player.hidden = true;
    T.ride.doneCb = null;
  };
  T.alight = function () {
    T.riding = false;
    if (XF.player) XF.player.hidden = false;
  };
  // ---------- 方岛之眼 ----------
  T.buildEye = function (scene) {
    var EX = 150, EZ = 255;
    var g = new THREE.Group(); g.position.set(EX, 0, EZ);
    // 基座广场
    var plaza = new THREE.Mesh(new THREE.CylinderGeometry(30, 30.5, 0.3, 40), new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: 0.8 }));
    plaza.position.y = 0.15; plaza.receiveShadow = true; g.add(plaza);
    var plaza2 = new THREE.Mesh(new THREE.CylinderGeometry(20, 20.5, 0.35, 32), new THREE.MeshStandardMaterial({ color: 0x9db9c9, roughness: 0.5, metalness: 0.3 }));
    plaza2.position.y = 0.32; g.add(plaza2);
    // 主塔：分段渐细 + 扭纹
    var towerMat = new THREE.MeshStandardMaterial({ color: 0xa9c7dc, roughness: 0.22, metalness: 0.72 });
    var segs = 26;
    for (var i = 0; i < segs; i++) {
      var y0 = 0.5 + i * 11.1, r0 = 10.5 - i * 0.24, r1 = 10.5 - (i + 1) * 0.24;
      var seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 11.1, 12, 1, true), towerMat);
      seg.position.y = y0 + 5.55; seg.rotation.y = i * 0.14; seg.castShadow = i < 8; g.add(seg);
      // 螺旋发光带
      if (i % 3 === 0) {
        var band = new THREE.Mesh(new THREE.TorusGeometry(r0 + 0.25, 0.22, 4, 16), new THREE.MeshBasicMaterial({ color: 0x7fe4ff }));
        band.rotation.x = Math.PI / 2; band.position.y = y0 + 0.5; g.add(band);
      }
    }
    // 三条螺旋外肋（细管）
    for (var h = 0; h < 3; h++) {
      var pts = [];
      for (var t = 0; t <= 60; t++) {
        var yy = 4 + t / 60 * 284;
        var rr = 11.2 - t / 60 * 6.8;
        var aa = t / 60 * Math.PI * 2 * 1.6 + h * Math.PI * 2 / 3;
        pts.push(new THREE.Vector3(Math.cos(aa) * rr, yy, Math.sin(aa) * rr));
      }
      var hc = new THREE.CatmullRomCurve3(pts);
      var rib = new THREE.Mesh(new THREE.TubeGeometry(hc, 70, 0.28, 5, false), new THREE.MeshStandardMaterial({ color: 0xd8edf8, roughness: 0.2, metalness: 0.8 }));
      g.add(rib);
    }
    // 圆环观景舱（y ≈ 242）
    var ringY = 242;
    var ringMat = new THREE.MeshStandardMaterial({ color: 0xb6d3e4, roughness: 0.18, metalness: 0.75 });
    var ring = new THREE.Mesh(new THREE.TorusGeometry(27, 4.0, 10, 48), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.y = ringY; g.add(ring);
    var ringGlass = new THREE.Mesh(new THREE.TorusGeometry(27, 3.3, 8, 48), new THREE.MeshStandardMaterial({ color: 0x2a6f96, roughness: 0.08, metalness: 0.5 }));
    ringGlass.rotation.x = Math.PI / 2; ringGlass.position.y = ringY; g.add(ringGlass);
    var ringGlow = new THREE.Mesh(new THREE.TorusGeometry(31.2, 0.28, 5, 48), new THREE.MeshBasicMaterial({ color: 0x8feaff }));
    ringGlow.rotation.x = Math.PI / 2; ringGlow.position.y = ringY; g.add(ringGlow);
    T.eyeRingGlow = ringGlow;
    // 环上窗灯
    for (var w = 0; w < 18; w++) {
      var wa = w / 18 * Math.PI * 2;
      var wm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 0.3), new THREE.MeshBasicMaterial({ color: 0xffe9b0 }));
      wm.position.set(Math.cos(wa) * 29.6, ringY, Math.sin(wa) * 29.6); wm.lookAt(0, ringY, 0); g.add(wm);
    }
    // 尖顶 (290 → 318)
    var spire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 26, 10), towerMat); spire.position.y = 300; g.add(spire);
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff6a6a })); beacon.position.y = 315; g.add(beacon);
    T.eyeBeacon = beacon;
    // 底部入口雨棚
    var entrance = new THREE.Mesh(new THREE.BoxGeometry(14, 4.6, 8), new THREE.MeshStandardMaterial({ color: 0xe8edf0, roughness: 0.5 }));
    entrance.position.set(0, 2.3, 14); g.add(entrance);
    var esign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.MeshBasicMaterial({ map: M.textTexture('方岛之眼 · 观光层', { w: 512, h: 128, bg: '#eef8fc', fg: '#0d5d7a', size: 52 }), toneMapped: false }));
    esign.position.set(0, 4.9, 18.05); g.add(esign);
    scene.add(g);
    T.eye = g;
    XF.world.addCircle(EX, EZ, 11.2, -1, 320, 'eye_tower');
    T.eyeEntrance = { x: EX, z: EZ + 18 };
  };
  // ---------- 真空管道 ----------
  T.buildVacuum = function (scene) {
    var mat = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
    function tube(pts) {
      var c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
      var m = new THREE.Mesh(new THREE.TubeGeometry(c, 100, 3.4, 12, false), mat);
      scene.add(m);
      // 环形肋
      for (var i = 0; i <= 22; i++) {
        var p = c.getPointAt(i / 22), tan = c.getTangentAt(i / 22);
        var rib = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.22, 5, 14), new THREE.MeshStandardMaterial({ color: 0xe4f2fa, roughness: 0.35, metalness: 0.5 }));
        rib.position.copy(p); rib.lookAt(p.clone().add(tan));
        scene.add(rib);
      }
      return c;
    }
    // 两条管道：从中央车站后方向西北 / 东北延伸入云
    T.tubeA = tube([[0, 60, -240], [-260, 150, -500], [-700, 220, -760], [-1250, 260, -900], [-1900, 280, -1000]]);
    T.tubeB = tube([[40, 60, -240], [420, 150, -520], [900, 220, -760], [1500, 250, -880], [2100, 270, -960]]);
    // 信风号（沿管道来回的白色流线车）
    var geoms = [];
    geoms.push(colorBox(4.6, 4.2, 36, 0, 0, 0, [0.95, 0.97, 0.99]));
    geoms.push(colorBox(4.7, 1.5, 34, 0, 0.6, 0, glass));
    geoms.push(colorBox(4.2, 3.2, 6, 0, 0, 20, [0.95, 0.97, 0.99]));
    geoms.push(colorBox(3.2, 2.4, 3, 0, 0, 24.6, [0.95, 0.97, 0.99]));
    geoms.push(colorBox(3.6, 0.4, 30, 0, -2.1, 0, [0.2, 0.5, 0.72]));
    var tfm = new THREE.Mesh(U.mergeGeoms(geoms), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.4 }));
    tfm.name = 'xinfeng_train';
    scene.add(tfm);
    T.vacTrain = tfm; T.vacS = 0.1; T.vacCurve = T.tubeA;
  };
  T.updateVac = function (dt) {
    if (!T.vacTrain) return;
    T.vacS += dt * 0.012;
    if (T.vacS > 1) T.vacS -= 1;
    var c = T.vacS < 0.5 ? T.tubeA : T.tubeB;
    var u = T.vacS < 0.5 ? T.vacS * 2 : (T.vacS - 0.5) * 2;
    if (T.vacS < 0.5) { u = 1 - u; }
    var p = c.getPointAt(u), tan = c.getTangentAt(u);
    T.vacTrain.position.copy(p);
    T.vacTrain.lookAt(p.clone().add(tan));
  };
  // ---------- 云上中转站（开场）----------
  // 小说第一章：巨大的水晶碗穹顶下是熙熙攘攘的售票大厅，大厅中央有一根全息投影柱，
  // 头顶纵横着真空管道；买完票过闸机，穿过通道就是候车口——一面巨大的透明弧形墙，
  // 墙外是真空管道、信风号和三号站台。
  T.SKY = { x: 3000, y: 320, z: 3000 };
  T.buildSkySet = function (scene) {
    var S = T.SKY, g = new THREE.Group(); g.name = 'skyset'; g.position.set(S.x, S.y, S.z);
    var local = [];             // 局部坐标下的碰撞盒（[x,z,w,d,minY,maxY,tag]）
    var B = { frame: new XF.world.Builder(), trim: new XF.world.Builder(), rail: new XF.world.Builder(), seat: new XF.world.Builder(), white: new XF.world.Builder(), dark: new XF.world.Builder() };
    function addBox(x, z, w, d, y0, y1, tag) { local.push([x, z, w, d, y0, y1, tag]); }

    // ================= 材质 =================
    function tex(canvas, rep) {
      var t = new THREE.CanvasTexture(canvas);
      if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
      if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
      if (rep) t.repeat.set(rep[0], rep[1]);
      return t;
    }
    // 地面：暖白大理石 + 深青石带，不再是一片惨白
    var floorCv = U.canvas(512, 512, function (ctx, w, h) {
      ctx.fillStyle = '#b8b1a2'; ctx.fillRect(0, 0, w, h);
      var r = U.rng(4211), n = 4, s = w / n;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
        var v = 202 + Math.floor(r() * 16);
        ctx.fillStyle = 'rgb(' + v + ',' + (v - 7) + ',' + (v - 20) + ')';
        ctx.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
        // 大理石纹：细、淡，只做一点点肌理
        ctx.strokeStyle = 'rgba(150,142,128,' + (0.16 + r() * 0.1) + ')'; ctx.lineWidth = 1;
        for (var k = 0; k < 3; k++) {
          ctx.beginPath();
          for (var x = 0; x <= s; x += 10) { var y = (k * 21 + x * 0.5 + Math.sin(x * 0.04 + k) * 12) % s; if (x === 0) ctx.moveTo(i * s + x, j * s + y); else ctx.lineTo(i * s + x, j * s + y); }
          ctx.stroke();
        }
      }
      // 深青石镶边
      ctx.strokeStyle = '#2f6b78'; ctx.lineWidth = 7;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.strokeStyle = 'rgba(26,58,68,0.55)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(0, 0, w, h);
    });
    var matFloor = new THREE.MeshStandardMaterial({ map: tex(floorCv, [21, 12]), color: 0x9d978c, roughness: 0.56, metalness: 0.04 });
    var matWall = new THREE.MeshStandardMaterial({ color: 0xd9d0bd, roughness: 0.72, metalness: 0.04, emissive: 0x6e6455, emissiveIntensity: 0.3 });
    var matWall2 = new THREE.MeshStandardMaterial({ color: 0xc6d4dc, roughness: 0.6, emissive: 0x6f8896, emissiveIntensity: 0.34 });
    var matTeal = new THREE.MeshStandardMaterial({ color: 0x1d6f8c, roughness: 0.4, metalness: 0.3, emissive: 0x0b3444, emissiveIntensity: 0.34 });
    var matBrass = new THREE.MeshStandardMaterial({ color: 0xc9a45c, roughness: 0.32, metalness: 0.75 });
    var matSteel = new THREE.MeshStandardMaterial({ color: 0xaebbc4, roughness: 0.35, metalness: 0.55 });
    var matDark = new THREE.MeshStandardMaterial({ color: 0x3b4a54, roughness: 0.55, metalness: 0.4 });
    var matGlass = new THREE.MeshStandardMaterial({ color: 0xbfe6f6, roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false });
    var matGlass2 = new THREE.MeshStandardMaterial({ color: 0x8fd4ec, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false });
    var matGlow = new THREE.MeshBasicMaterial({ color: 0x8fe6ff });
    var matGlowWarm = new THREE.MeshBasicMaterial({ color: 0xfff1cf });

    // ================= 地面 =================
    var floor = new THREE.Mesh(new THREE.BoxGeometry(170, 1.2, 94), matFloor);
    floor.position.y = -0.6; floor.receiveShadow = true; g.add(floor);
    addBox(0, 0, 170, 94, -1.6, 0, 'skyplatform');
    // 站台外缘压顶 + 灯带
    B.trim.box(170, 0.16, 1.2, 0, 0.03, 46.6);
    B.trim.box(170, 0.16, 1.2, 0, 0.03, -46.6);
    var edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(170.6, 0.1, 94.6), matGlow);
    edgeGlow.position.y = -0.18; edgeGlow.scale.z = 1.0; g.add(edgeGlow);

    // 地面导引线：售票 → 闸机 → 候车口 → 登车，一条青色发光线 + 箭头
    function guide(x0, z0, x1, z1, wdt) {
      var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(L, wdt), new THREE.MeshBasicMaterial({ color: 0x2ec6e8, transparent: true, opacity: 0.55, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dz, dx);
      m.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); g.add(m);
      for (var a = 3; a < L - 1; a += 7) {
        var ar = new THREE.Mesh(new THREE.CircleGeometry(0.62, 3), new THREE.MeshBasicMaterial({ color: 0x2ec6e8, transparent: true, opacity: 0.5, depthWrite: false }));
        ar.rotation.x = -Math.PI / 2; ar.rotation.z = -Math.atan2(dz, dx) - Math.PI / 2;
        ar.position.set(x0 + dx / L * a, 0.025, z0 + dz / L * a); g.add(ar);
      }
    }
    // 地面导引线：站外自助购票 → 进站口 → 闸机 → 候车口 → 登车
    guide(-30, -110.5, -25, -95, 0.5);
    guide(-25, -95, -21, -72, 0.5);
    guide(-21, -72, -4, -53, 0.5);
    guide(-4, -53, 0, -44, 0.5);
    guide(0, -44, 0, -38, 0.5);
    guide(0, -38, 4, -30, 0.5);
    guide(4, -30, 26, -14, 0.5);
    guide(26, -14, 36, -3.2, 0.5);
    guide(36, -3.2, 40, -1.9, 0.5);
    guide(46, -1.9, 59, 8, 0.5);
    guide(59, 8, 62, 22, 0.5);
    guide(62, 24, 72, 26.5, 0.5);

    // ================= 站外广场（买票在站外）+ 深圳北站式超大弧形屋顶 =================
    // —— 站外地面：z -47 → -151，宽 212（和站厅地面严密拼接，不重叠不闪） ——
    var matForeFloor = new THREE.MeshStandardMaterial({ map: tex(floorCv, [26, 13]), color: 0xb6b0a2, roughness: 0.6, metalness: 0.03 });
    var fore = new THREE.Mesh(new THREE.BoxGeometry(212, 1.2, 104), matForeFloor);
    fore.position.set(2, -0.6, -99); fore.receiveShadow = true; g.add(fore);
    addBox(2, -99, 212, 104, -1.6, 0, 'skyplatform');
    var foreGlow = new THREE.Mesh(new THREE.BoxGeometry(213, 0.1, 104.6), matGlow);
    foreGlow.position.set(2, -0.24, -99); g.add(foreGlow);
    B.trim.box(214, 0.2, 1.4, 2, 0.02, -150.6);
    B.trim.box(1.4, 0.2, 104, -103.6, 0.02, -99);
    B.trim.box(1.4, 0.2, 104, 107.6, 0.02, -99);
    // 广场中轴深色石材带（从入口一直铺到售票处，引导视线）
    var axisMat = new THREE.MeshStandardMaterial({ color: 0x9aa6ad, roughness: 0.62 });
    var axis1 = new THREE.Mesh(new THREE.PlaneGeometry(12, 96), axisMat);
    axis1.rotation.x = -Math.PI / 2; axis1.position.set(0, 0.015, -92); axis1.receiveShadow = true; g.add(axis1);
    var axis2 = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), axisMat);
    axis2.rotation.x = -Math.PI / 2; axis2.position.set(-28, 0.015, -104.6); axis2.receiveShadow = true; g.add(axis2);

    // 玻璃幕墙分格贴图（天空反射 + 白色竖梃横梁）
    var glassCv = U.canvas(512, 512, function (ctx, w, h) {
      var gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#4d8db6'); gr.addColorStop(0.45, '#7cb5d3'); gr.addColorStop(1, '#c6e5f2');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(150, 0); ctx.lineTo(-80, 512); ctx.lineTo(-190, 512); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(320, 0); ctx.lineTo(360, 0); ctx.lineTo(130, 512); ctx.lineTo(90, 512); ctx.closePath(); ctx.fill();
      ctx.restore();
      var rg = U.rng(5521);
      for (var gi = 0; gi < 8; gi++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.05 + (gi % 3) * 0.06) + ')'; ctx.fillRect(gi * 64 + 3, 0, 60, h);
        ctx.fillStyle = 'rgba(248,252,255,0.9)'; ctx.fillRect(gi * 64, 0, 4, h);
      }
      for (var gj = 0; gj < 4; gj++) { ctx.fillStyle = 'rgba(248,252,255,0.85)'; ctx.fillRect(0, gj * 128, w, 4); }
      for (var gk = 0; gk < 22; gk++) { ctx.fillStyle = 'rgba(255,246,224,' + (0.08 + rg() * 0.12) + ')'; ctx.fillRect(Math.floor(rg() * 8) * 64 + 8, 264 + Math.floor(rg() * 2) * 128 + 10, 46, 96); }
    });
    var matGlassFacade = new THREE.MeshStandardMaterial({ map: tex(glassCv), roughness: 0.2, metalness: 0.32, side: THREE.DoubleSide });
    var facadeGeoms = [];
    function glassPanel(cx, cy, cz, w, h, ry) {
      var pg = new THREE.PlaneGeometry(w, h);
      var uv = pg.attributes.uv;
      for (var ui = 0; ui < uv.count; ui++) uv.setXY(ui, uv.getX(ui) * w / 6.4, uv.getY(ui) * h / 7.2);
      if (ry) pg.rotateY(ry);
      pg.translate(cx, cy, cz);
      facadeGeoms.push(pg);
    }
    // 正立面玻璃幕墙（入口两侧 + 门洞上方）与东西两侧幕墙
    glassPanel(-43.5, 14.75, -42.3, 57, 29.5, 0);
    glassPanel(49.5, 14.75, -42.3, 69, 29.5, 0);
    glassPanel(0, 20.4, -42.3, 30, 18.2, 0);
    glassPanel(-66.3, 16.5, -5, 73, 33, -Math.PI / 2);
    glassPanel(80.3, 16.5, -5, 73, 33, Math.PI / 2);
    var facadeMesh = new THREE.Mesh(U.mergeGeoms(facadeGeoms), matGlassFacade);
    facadeMesh.name = 'skyFacade'; facadeMesh.receiveShadow = true; g.add(facadeMesh);
    addBox(-43.5, -42.3, 57, 0.6, 0, 30, 'wall');
    addBox(49.5, -42.3, 69, 0.6, 0, 30, 'wall');
    addBox(-66.5, -5, 0.6, 73, 0, 33, 'wall');
    addBox(80.5, -5, 0.6, 73, 0, 33, 'wall');

    // —— 深圳北站式白色大屋顶：超大弧形悬挑，前沿低、向站厅方向一路拱起 ——
    var roofProf = [[-92, 10.8], [-86, 13.2], [-78, 17.2], [-68, 21.8], [-56, 26.9], [-42, 31.4], [-26, 35.4], [-10, 38.4], [6, 40.2], [22, 39.8], [34, 37.0], [42, 32.2]];
    var rShp = new THREE.Shape();
    rShp.moveTo(-roofProf[0][0], roofProf[0][1] - 1.5);
    for (var ri = 0; ri < roofProf.length; ri++) rShp.lineTo(-roofProf[ri][0], roofProf[ri][1]);
    for (var rj = roofProf.length - 1; rj >= 0; rj--) rShp.lineTo(-roofProf[rj][0], roofProf[rj][1] - 1.5);
    var roofGeo = new THREE.ExtrudeGeometry(rShp, { depth: 192, bevelEnabled: false, steps: 1 });
    roofGeo.rotateY(Math.PI / 2); roofGeo.translate(-95, 0, 0);
    var roofMesh = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ color: 0xf7f9fb, roughness: 0.5, metalness: 0.08, emissive: 0xb9c6d2, emissiveIntensity: 0.42 }));
    roofMesh.receiveShadow = true; roofMesh.name = 'skyRoof'; g.add(roofMesh);
    // 屋檐底面的密排白色格栅肋（悬挑下方，抬头可见）
    (function () {
      var ang = -0.412, len = 49.6, finGeoms = [];
      for (var fx = -92; fx <= 94; fx += 3.1) {
        var fg = new THREE.BoxGeometry(0.34, 0.66, len);
        fg.rotateX(ang); fg.translate(fx, 20.5, -67);
        finGeoms.push(fg);
      }
      var finMesh = new THREE.Mesh(U.mergeGeoms(finGeoms), new THREE.MeshStandardMaterial({ color: 0xeef3f6, roughness: 0.42, metalness: 0.26 }));
      finMesh.name = 'skyRoofFins'; g.add(finMesh);
    })();
    // 透明文字牌（透明底，直接浮在屋顶斜面/门楣上）
    function textPlane(txt, sub, pw, ph, fg, px, py, pz, rx, ry) {
      var cv2 = document.createElement('canvas'); cv2.width = 1024; cv2.height = sub ? 256 : 192;
      var c2 = cv2.getContext('2d');
      c2.clearRect(0, 0, cv2.width, cv2.height);
      c2.textAlign = 'center'; c2.textBaseline = 'middle';
      c2.fillStyle = fg;
      c2.font = '900 ' + (sub ? 138 : 150) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      c2.fillText(txt, 512, sub ? 102 : 98);
      if (sub) { c2.font = '600 38px "Microsoft YaHei",sans-serif'; c2.fillText(sub, 512, 212); }
      var t2 = new THREE.CanvasTexture(cv2);
      if (THREE.sRGBEncoding !== undefined) t2.encoding = THREE.sRGBEncoding;
      if ('colorSpace' in t2 && THREE.SRGBColorSpace) t2.colorSpace = THREE.SRGBColorSpace;
      var m2 = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: t2, transparent: true, depthWrite: false, toneMapped: false }));
      m2.position.set(px, py, pz);
      if (rx || ry) { m2.rotation.order = 'YXZ'; m2.rotation.set(rx || 0, ry || 0, 0); }
      g.add(m2);
      return m2;
    }
    // 屋顶斜面上的红色站名（像深圳北站那样挂在大屋檐上，从站前广场抬头正读）
    textPlane('天空王国站', 'TIANKONG KINGDOM STATION', 36, 9, '#c4271f', 0, 26.22, -58.5, Math.PI / 2 - 0.402, Math.PI);

    // —— 进站口：两根大门柱 + 门楣 + 玻璃滑门 + 进站口灯牌 ——
    B.white.box(2.4, 12.6, 2.8, -14.6, 6.3, -42.1);
    B.white.box(2.4, 12.6, 2.8, 14.6, 6.3, -42.1);
    B.trim.box(2.7, 0.5, 3.0, -14.6, 0.3, -42.1);
    B.trim.box(2.7, 0.5, 3.0, 14.6, 0.3, -42.1);
    B.white.box(32, 1.9, 2.8, 0, 11.3, -42.1);
    B.trim.box(32.4, 0.24, 3.0, 0, 10.34, -42.1);
    addBox(-14.6, -42.1, 2.5, 2.9, 0, 12.6, 'portal');
    addBox(14.6, -42.1, 2.5, 2.9, 0, 12.6, 'portal');
    var entSign = M.textTexture('进 站 口  ·  ENTRANCE', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 74 });
    var entSignM = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.4), new THREE.MeshBasicMaterial({ map: entSign, toneMapped: false }));
    entSignM.position.set(0, 11.3, -40.66); g.add(entSignM);
    // 半开的玻璃滑门（两侧各一扇，中间留出 12m 通道）
    [-9.8, 9.8].forEach(function (dxx) {
      var gd = new THREE.Mesh(new THREE.BoxGeometry(5.6, 9.8, 0.14), matGlass2);
      gd.position.set(dxx, 4.9, -42.0); g.add(gd);
      B.rail.box(0.16, 9.9, 0.24, dxx - 2.85, 4.95, -42.0);
      B.rail.box(0.16, 9.9, 0.24, dxx + 2.85, 4.95, -42.0);
      B.rail.box(5.8, 0.16, 0.24, dxx, 9.86, -42.0);
    });

    // ================= 外墙（北墙中间留出 26m 进站口 / 西 / 东）=================
    [
      [-39.5, -41.2, 53, 1.0, 12],    // 北墙西段
      [45.5, -41.2, 65, 1.0, 12],     // 北墙东段
      [-65.2, -5, 1.0, 73, 12],       // 西墙
      [79.2, -5, 1.0, 73, 12]         // 东墙
    ].forEach(function (w) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w[2], w[4], w[3]), matWall);
      m.position.set(w[0], w[4] / 2, w[1]); m.castShadow = true; m.receiveShadow = true; g.add(m);
    });
    addBox(-39.5, -41.2, 53, 1.0, 0, 12, 'wall');
    addBox(45.5, -41.2, 65, 1.0, 0, 12, 'wall');
    addBox(-65.2, -5, 1.0, 73, 0, 12, 'wall');
    addBox(79.2, -5, 1.0, 73, 0, 12, 'wall');
    // 墙裙 + 竖向壁柱（用合并网格，省 draw call；进站口中间跳过）
    for (var px = -62; px <= 76; px += 9) {
      if (px > -16 && px < 16) continue;
      B.trim.box(0.9, 11.4, 0.34, px, 5.7, -40.6);
      B.white.box(0.28, 9.4, 0.16, px + 0.55, 4.9, -40.5);
    }
    [-40, -26, -12, 2, 16, 28].forEach(function (pz) {
      B.trim.box(0.34, 11.4, 0.9, -64.6, 5.7, pz);
      B.trim.box(0.34, 11.4, 0.9, 78.6, 5.7, pz);
    });
    B.dark.box(144, 0.5, 1.2, 6, 11.8, -41.2);
    B.dark.box(1.2, 0.5, 73, -65.2, 11.8, -5);
    B.dark.box(1.2, 0.5, 73, 79.2, 11.8, -5);
    // 檐下暖光灯带：让巨大的厅有层次，不再是白茫茫一片
    for (var lg2 = -60; lg2 <= 72; lg2 += 12) {
      var strip = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.12, 0.3), matGlowWarm);
      strip.position.set(lg2, 10.6, -40.4); g.add(strip);
      var strip2 = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.12, 0.3), matGlowWarm);
      strip2.position.set(lg2, 10.6, 29.2); g.add(strip2);
    }
    // 北墙上的候车大厅门洞（装饰性的通勤口，避开中间的进站口）
    [-20, 30].forEach(function (dx0) {
      B.dark.box(9, 7.2, 0.5, dx0, 3.6, -40.7);
      B.trim.box(10.4, 0.5, 1.4, dx0, 7.5, -40.4);
      var gl = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 6.6), matGlass2);
      gl.position.set(dx0, 3.6, -40.42); g.add(gl);
    });

    // ================= 巨大的透明弧形墙（候车口 · 看向真空管道）=================
    var wallPts = [];
    for (var wx = -64; wx <= 68; wx += 12) wallPts.push([wx, 30 + 2.0 * Math.cos((wx - 2) / 46)]);
    for (var wp = 0; wp < wallPts.length - 1; wp++) {
      var p0 = wallPts[wp], p1 = wallPts[wp + 1];
      var dxw = p1[0] - p0[0], dzw = p1[1] - p0[1], len = Math.hypot(dxw, dzw), ang = -Math.atan2(dzw, dxw);
      var pane = new THREE.Mesh(new THREE.BoxGeometry(len + 0.1, 11, 0.16), matGlass);
      pane.position.set((p0[0] + p1[0]) / 2, 5.5, (p0[1] + p1[1]) / 2);
      pane.rotation.y = ang; pane.renderOrder = 1; g.add(pane);
      B.trim.box(len + 0.2, 0.18, 0.24, (p0[0] + p1[0]) / 2, 11.1, (p0[1] + p1[1]) / 2, ang);
      B.trim.box(len + 0.2, 0.14, 0.22, (p0[0] + p1[0]) / 2, 0.14, (p0[1] + p1[1]) / 2, ang);
      B.rail.box(len + 0.2, 0.07, 0.14, (p0[0] + p1[0]) / 2, 4.1, (p0[1] + p1[1]) / 2, ang);
      B.rail.box(len + 0.2, 0.07, 0.14, (p0[0] + p1[0]) / 2, 7.6, (p0[1] + p1[1]) / 2, ang);
      B.trim.box(0.16, 11, 0.34, p0[0], 5.5, p0[1]);
      // 玻璃墙碰撞：实心薄墙
      addBox((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, Math.abs(dxw) + 0.7, 0.7, 0, 11, 'glasswall');
    }
    B.trim.box(0.16, 11, 0.34, 68, 5.5, 30 + 2.0 * Math.cos((68 - 2) / 46));
    // 墙上「三号站台 · 候车口」大字
    var wallSignTex = M.textTexture('三号站台 · 候车口', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 78 });
    var wallSign = new THREE.Mesh(new THREE.PlaneGeometry(22, 3.4), new THREE.MeshBasicMaterial({ map: wallSignTex, toneMapped: false }));
    wallSign.position.set(24, 8.4, 27.5); wallSign.rotation.y = Math.PI; g.add(wallSign);
    // 玻璃墙外的站台边缘（真正「漂在云上」的那道边）
    B.frame.box(150, 0.5, 1.4, -8, 0.1, 46.4);
    B.rail.box(150, 0.12, 0.18, -8, 1.35, 46.3);
    for (var rp = -80; rp <= 66; rp += 10) B.rail.box(0.14, 1.35, 0.14, rp, 0.7, 46.3);

    // ================= 售票处（北墙西侧：一整排柜台 + 三扇窗）=================
    (function () {
      var b = new THREE.Group(); b.position.set(0, 0, 0); g.add(b);
      var cx = -48, cz = -37.6;
      B.white.box(21, 1.15, 1.7, cx, 0.6, cz);
      B.trim.box(21.4, 0.14, 1.9, cx, 1.24, cz);
      B.trim.box(21.4, 0.5, 1.9, cx, 0.22, cz);
      // 后墙与顶棚
      B.white.box(21, 4.4, 0.4, cx, 2.2, -39.9);
      B.white.box(0.4, 4.4, 3.0, cx - 10.5, 2.2, -38.4);
      B.white.box(0.4, 4.4, 3.0, cx + 10.5, 2.2, -38.4);
      B.white.box(22, 0.36, 4.2, cx, 4.45, -38.5);
      // 三扇服务窗 + 灯
      [-6.4, 0, 6.4].forEach(function (wx) {
        var gl = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.4), matGlass2);
        gl.position.set(cx + wx, 2.5, cz + 0.9); b.add(gl);
        B.trim.box(4.6, 0.16, 0.24, cx + wx, 3.8, cz + 0.9);
        B.trim.box(4.6, 0.16, 0.24, cx + wx, 1.32, cz + 0.9);
        B.white.box(0.2, 2.6, 0.24, cx + wx - 2.2, 2.5, cz + 0.9);
        B.white.box(0.2, 2.6, 0.24, cx + wx + 2.2, 2.5, cz + 0.9);
        var lamp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.1), matGlowWarm); lamp.position.set(cx + wx, 3.95, cz + 1.0); b.add(lamp);
        var scr = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62), new THREE.MeshBasicMaterial({ color: 0x2b6f52 }));
        scr.position.set(cx + wx + 1.2, 3.65, cz + 0.98); b.add(scr);
        var scr2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.56), new THREE.MeshBasicMaterial({ color: 0x2b6f52 }));
        scr2.position.set(cx + wx - 1.2, 2.0, cz + 0.98); b.add(scr2);
      });
      // 招牌（挂在柜台正上方，不会被柱子挡住）
      var signTex = M.textTexture('行 李 寄 存 · 问 询 处', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 68 });
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.1), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
      sign.position.set(cx, 5.6, cz + 1.6); b.add(sign);
      B.white.box(16.4, 2.5, 0.2, cx, 5.6, cz + 1.4);
      // 一米线 + 排队立牌
      for (var q = -1; q <= 1; q++) {
        B.rail.box(5.4, 0.1, 0.14, cx + q * 6.4, 1.0, -33.2);
        B.rail.box(0.14, 1.0, 0.14, cx + q * 6.4 - 2.6, 0.5, -33.2);
        B.rail.box(0.14, 1.0, 0.14, cx + q * 6.4 + 2.6, 0.5, -33.2);
        var qm = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.16), new THREE.MeshBasicMaterial({ color: 0xffc43a, transparent: true, opacity: 0.75 }));
        qm.rotation.x = -Math.PI / 2; qm.position.set(cx + q * 6.4, 0.03, -31.4); b.add(qm);
      }
      addBox(cx, -38.6, 21.4, 3.4, 0, 4.6, 'booth');
    })();

    // ================= 自助购票终端（三台一排，屏幕朝南）=================
    function buildTVM(x, z, index, flip) {
      var t = new THREE.Group(); t.position.set(x, 0, z); g.add(t);
      var body = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.05, 0.66), matWall2);
      body.position.y = 0.54; body.castShadow = true; body.receiveShadow = true; t.add(body);
      B.dark.box(1.5, 0.12, 0.74, x, 0.06, z);
      var head = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.94, 0.26), matWall2);
      head.position.set(0, 1.78, 0.06); head.rotation.x = -0.18; head.castShadow = true; t.add(head);
      B.trim.box(1.44, 0.1, 0.3, x, 1.31, z + (flip ? -0.06 : 0.06));
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 352;
      var tc = cv.getContext('2d');
      tc.fillStyle = '#0b2f43'; tc.fillRect(0, 0, 512, 352);
      tc.fillStyle = '#12455f'; tc.fillRect(0, 0, 512, 64);
      tc.fillStyle = '#9ff0ff'; tc.font = 'bold 34px "Microsoft YaHei", sans-serif'; tc.textAlign = 'center';
      tc.fillText('售 票 · 方岛方向', 256, 44);
      tc.fillStyle = '#ffffff'; tc.font = 'bold 40px "Microsoft YaHei", sans-serif';
      tc.fillText('G-7  信风号', 256, 132);
      tc.fillStyle = '#8fe6ff'; tc.font = '30px "Microsoft YaHei", sans-serif';
      tc.fillText('天空王国旧址 → 方岛', 256, 184);
      tc.strokeStyle = '#7fe3ff'; tc.lineWidth = 3; tc.strokeRect(56, 210, 400, 52);
      tc.fillStyle = '#7fe3ff'; tc.font = 'bold 30px "Microsoft YaHei", sans-serif';
      tc.fillText('08:40 开 · 三号站台', 256, 246);
      tc.fillStyle = '#ffd166'; tc.font = '26px "Microsoft YaHei", sans-serif';
      tc.fillText('请点击取票', 256, 306);
      var tx2 = new THREE.CanvasTexture(cv);
      if (THREE.sRGBEncoding !== undefined) tx2.encoding = THREE.sRGBEncoding;
      if ('colorSpace' in tx2 && THREE.SRGBColorSpace) tx2.colorSpace = THREE.SRGBColorSpace;
      var sm = new THREE.MeshBasicMaterial({ map: tx2, toneMapped: false });
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.78), sm);
      scr.position.set(0, 1.79, 0.2); scr.rotation.x = -0.18; t.add(scr);
      var slot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.1), matTeal); slot.position.set(0, 1.2, 0.34); t.add(slot);
      var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0x6fffa8 }));
      lamp.position.set(0.6, 1.2, 0.3); t.add(lamp);
      if (flip) { t.rotation.y = Math.PI; }
      addBox(x, z, 1.5, 0.8, 0, 2.2, 'tvm');
      if (index === 1) { T.tvmScreen = sm; T.tvmBase = sm.color.clone(); T.tvmLamp = lamp; }
      return t;
    }
    // ================= 站外自助购票终端（站外广场 · 五台一排，屏幕朝南）=================
    // （小说里姐姐方佳就是在购票终端前把三张票买好的——买票在车站外面）
    [-36, -32, -28, -24, -20].forEach(function (tx, ti) { buildTVM(tx, -104.2, ti, true); });
    (function () {
      // 售票区小雨棚 + 招牌（朝北，正对从广场走来的小方）+ 排队黄线
      B.white.box(24.4, 0.42, 6.8, -28, 4.42, -105.0);
      B.white.box(24.8, 0.2, 7.15, -28, 4.16, -105.0);
      B.trim.box(24.9, 0.36, 0.18, -28, 4.30, -108.40);
      B.trim.box(0.18, 0.36, 7.0, -40.2, 4.30, -105.0);
      B.trim.box(0.18, 0.36, 7.0, -15.8, 4.30, -105.0);
      [[-39.2, -102.4], [-16.8, -102.4], [-39.2, -107.8], [-16.8, -107.8]].forEach(function (cc) {
        B.frame.cyl(0.22, 0.26, 4.1, 10, cc[0], 2.05, cc[1]);
        addBox(cc[0], cc[1], 0.5, 0.5, 0, 4.1, 'col');
      });
      var tSign = M.textTexture('自助售票 · 开往方岛', { w: 1024, h: 148, bg: '#f7fbfd', fg: '#a3281f', size: 70, border: false, glow: 'rgba(0,0,0,0)' });
      var ts = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.47), new THREE.MeshBasicMaterial({ map: tSign, toneMapped: false }));
      ts.position.set(-28, 5.28, -108.56); ts.rotation.y = Math.PI; g.add(ts);
      B.white.box(10.8, 1.9, 0.26, -28, 5.28, -108.36);
      B.trim.box(11.0, 0.16, 0.34, -28, 6.26, -108.36);
      B.trim.box(11.0, 0.16, 0.34, -28, 4.30, -108.36);
      var qMat = new THREE.MeshBasicMaterial({ color: 0xffc43a });
      [-36, -32, -28, -24, -20].forEach(function (qx) {
        var qm2 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.16), qMat);
        qm2.rotation.x = -Math.PI / 2; qm2.position.set(qx, 0.03, -105.7); g.add(qm2);
      });
      // 售票区两侧的半高护栏（把排队区和走路区分开）
      [-40.8, -15.2].forEach(function (rx2) {
        B.rail.box(0.12, 1.05, 6.4, rx2, 0.55, -104.8);
        B.rail.box(0.2, 0.1, 6.5, rx2, 1.1, -104.8);
        addBox(rx2, -104.8, 0.3, 6.5, 0, 1.15, 'rail');
      });
    })();

    // ================= 检票闸机（x=38，五座岛式 + 四条通道）=================
    var gateZ = [-8.6, -4.1, 0.4, 4.9, 9.4];
    gateZ.forEach(function (gz) {
      B.white.box(1.9, 1.3, 1.5, 38, 0.66, gz);
      B.trim.box(2.0, 0.12, 1.6, 38, 1.36, gz);
      var flap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 1.2), matGlass2);
      flap.position.set(38, 1.5, gz); g.add(flap);
      var led = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.08, 0.1), matGlow);
      led.position.set(38, 1.42, gz + 0.76); g.add(led);
      addBox(38, gz, 2.0, 1.55, 0, 1.45, 'gate');
    });
    var gateSignTex = M.textTexture('检 票 口   →   三号站台', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 74 });
    var gateSign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.4), new THREE.MeshBasicMaterial({ map: gateSignTex, toneMapped: false }));
    gateSign.position.set(37.02, 5.4, 0.4); gateSign.rotation.y = -Math.PI / 2; g.add(gateSign);
    B.white.box(0.26, 2.8, 17, 37.22, 5.4, 0.4);
    [-8, 8].forEach(function (gz2) { B.trim.box(0.3, 6.6, 0.3, 38, 3.3, 0.4 + gz2); });

    // ================= 候车区座椅 + 行李 =================
    var seatZ = [8.5, 12.5, 16.5];
    seatZ.forEach(function (sz) {
      for (var sx = 44; sx <= 56; sx += 4.6) {
        B.seat.box(4.2, 0.16, 1.1, sx, 0.46, sz);
        B.seat.box(4.2, 0.75, 0.14, sx, 0.86, sz + 0.52);
        B.trim.box(0.16, 0.46, 1.0, sx - 2.0, 0.23, sz);
        B.trim.box(0.16, 0.46, 1.0, sx + 2.0, 0.23, sz);
        addBox(sx, sz, 4.3, 1.2, 0, 1.2, 'seat');
      }
    });
    // 行李：几个彩色登机箱
    [[46.5, 20.5, 0xd95f5f], [57.5, 16.8, 0x4f8fbf], [68, 20.5, 0xd9a94f], [44.5, 5.0, 0x6fa87f], [70, 9.5, 0xb56fa8]].forEach(function (lg) {
      var bx = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.05, 0.52), new THREE.MeshStandardMaterial({ color: lg[2], roughness: 0.55 }));
      bx.position.set(lg[0], 0.53, lg[1]); bx.rotation.y = (lg[0] * 0.7) % 1; bx.castShadow = true; g.add(bx);
      B.dark.box(0.1, 0.9, 0.08, lg[0], 1.5, lg[1]);
    });

    // ================= 大厅中央的全息投影柱 =================
    (function () {
      var holo = new THREE.Group(); holo.position.set(6, 0, -3); g.add(holo);
      var base = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 0.7, 36), matDark);
      base.position.y = 0.35; base.castShadow = true; base.receiveShadow = true; holo.add(base);
      var baseGlow = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.08, 8, 56), matGlow);
      baseGlow.rotation.x = Math.PI / 2; baseGlow.position.y = 0.72; holo.add(baseGlow);
      var shell = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 8.4, 24, 1, true), matGlass2);
      shell.position.y = 4.7; holo.add(shell);
      var core = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 8.0, 16), new THREE.MeshBasicMaterial({ color: 0x4fd8ff }));
      core.position.y = 4.4; holo.add(core);
      // 全息路线图（Canvas 贴图卷成圆柱，缓慢旋转）
      var hcv = document.createElement('canvas'); hcv.width = 1024; hcv.height = 384;
      var hx = hcv.getContext('2d');
      hx.fillStyle = 'rgba(6,40,58,0.0)'; hx.clearRect(0, 0, 1024, 384);
      hx.strokeStyle = 'rgba(120,230,255,0.85)'; hx.lineWidth = 3;
      for (var hl = 0; hl < 6; hl++) {
        hx.beginPath();
        for (var hh = 0; hh <= 1024; hh += 16) {
          var hy = 80 + hl * 40 + Math.sin(hh * 0.006 + hl * 1.3) * 22;
          if (hh === 0) hx.moveTo(hh, hy); else hx.lineTo(hh, hy);
        }
        hx.stroke();
      }
      var hr = U.rng(9182);
      for (var hd = 0; hd < 90; hd++) {
        var dx2 = hr() * 1024, dy2 = 60 + hr() * 264;
        hx.fillStyle = 'rgba(180,255,255,' + (0.4 + hr() * 0.6) + ')';
        hx.beginPath(); hx.arc(dx2, dy2, 1.6 + hr() * 2.6, 0, Math.PI * 2); hx.fill();
      }
      hx.fillStyle = 'rgba(140,240,255,0.9)'; hx.font = 'bold 30px "Microsoft YaHei", sans-serif';
      hx.fillText('环岛线 · 实时班次', 24, 44);
      var htex = new THREE.CanvasTexture(hcv);
      if ('colorSpace' in htex && THREE.SRGBColorSpace) htex.colorSpace = THREE.SRGBColorSpace;
      var holoMap = new THREE.Mesh(
        new THREE.CylinderGeometry(4.6, 4.6, 3.4, 48, 1, true),
        new THREE.MeshBasicMaterial({ map: htex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      holoMap.position.y = 10.6; holo.add(holoMap);
      var rings = [];
      [0, 1, 2].forEach(function (ri) {
        var ring = new THREE.Mesh(new THREE.TorusGeometry(4.2 + ri * 1.1, 0.04, 6, 64), new THREE.MeshBasicMaterial({ color: 0x7fe6ff, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
        ring.rotation.x = Math.PI / 2 + (ri - 1) * 0.3; ring.position.y = 9.3 + ri * 1.0; holo.add(ring); rings.push(ring);
      });
      // 光柱
      var beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3.4, 12.5, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      beam.position.y = 6.6; holo.add(beam);
      // 地面一圈座位/围栏，提示「这是大厅中心」
      var ringBase = new THREE.Mesh(new THREE.RingGeometry(5.6, 6.0, 56), new THREE.MeshBasicMaterial({ color: 0x2ec6e8, transparent: true, opacity: 0.35 }));
      ringBase.rotation.x = -Math.PI / 2; ringBase.position.y = 0.03; holo.add(ringBase);
      addBox(6, -3, 9.2, 9.2, 0, 3, 'holo');
      T.skyHolo = { group: holo, map: holoMap, rings: rings, beam: beam, base: baseGlow };
    })();

    // ================= 云海：站台外真的漂着云（不要只靠远处一层平面）=================
    (function () {
      var cc = document.createElement('canvas'); cc.width = 192; cc.height = 128;
      var cx2 = cc.getContext('2d');
      var rnd = U.rng(7731);
      for (var ci = 0; ci < 9; ci++) {
        var px2 = 40 + rnd() * 112, py2 = 52 + rnd() * 40, pr = 26 + rnd() * 30;
        var gr2 = cx2.createRadialGradient(px2, py2, 1, px2, py2, pr);
        gr2.addColorStop(0, 'rgba(255,255,255,0.95)');
        gr2.addColorStop(0.5, 'rgba(240,247,255,0.62)');
        gr2.addColorStop(1, 'rgba(226,238,252,0)');
        cx2.fillStyle = gr2; cx2.beginPath(); cx2.arc(px2, py2, pr, 0, Math.PI * 2); cx2.fill();
      }
      var ct = new THREE.CanvasTexture(cc);
      if (THREE.sRGBEncoding !== undefined) ct.encoding = THREE.sRGBEncoding;
      var puffMat = new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: 0.9, depthWrite: false, fog: true });
      var pr2 = U.rng(3312);
      for (var cf = 0; cf < 26; cf++) {
        var sp2 = new THREE.Sprite(puffMat);
        var ang2 = pr2() * Math.PI * 2, rad2 = 60 + pr2() * 190;
        sp2.position.set(Math.cos(ang2) * rad2, -22 + pr2() * 8, Math.min(120, Math.sin(ang2) * rad2));
        var sc2 = 45 + pr2() * 85;
        sp2.scale.set(sc2, sc2 * 0.55, 1);
        g.add(sp2);
      }
    })();

    // ================= 真空管道 + 信风号（玻璃墙外，z = 40）=================
    var tubeMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(0x9adcff) } },
      vertexShader: [
        'varying vec3 vN; varying vec3 vV;',
        'void main(){',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vN = normalize(mat3(modelMatrix) * normal);',
        '  vV = normalize(cameraPosition - wp.xyz);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor; varying vec3 vN; varying vec3 vV;',
        'void main(){',
        '  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);',
        '  gl_FragColor = vec4(uColor, 0.03 + f * 0.72);',
        '}'
      ].join('\n')
    });
    var tubeGeo = new THREE.CylinderGeometry(4.7, 4.7, 460, 26, 1, true);
    tubeGeo.rotateZ(Math.PI / 2); tubeGeo.translate(150, 6.6, 40);
    g.add(new THREE.Mesh(tubeGeo, tubeMat));
    for (var tr2 = -9; tr2 <= 15; tr2++) {
      var rib2 = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.09, 6, 26), new THREE.MeshStandardMaterial({ color: 0xe6f5ff, roughness: 0.4, metalness: 0.35, transparent: true, opacity: 0.7 }));
      rib2.rotation.y = Math.PI / 2; rib2.position.set(-140 + tr2 * 36, 6.6, 40); g.add(rib2);
    }
    // 管道支撑墩
    [-100, -64, -28, 8].forEach(function (sx2) {
      B.frame.box(1.6, 2.4, 1.6, sx2, 1.2, 44.4);
      B.frame.box(4.2, 0.5, 3.0, sx2, 2.2, 42.6);
    });
    // 信风号：水滴形银白列车（停在 x≈86，车头朝东）
    var trainG = [];
    var bodyC = [0.96, 0.97, 0.99], glassC = [0.05, 0.12, 0.2], blueC = [0.16, 0.45, 0.68];
    trainG.push(colorBox(56, 5.2, 4.6, 0, 0, 0, bodyC));
    trainG.push(colorBox(10, 4.6, 4.4, 32, -0.1, 0, bodyC));
    trainG.push(colorBox(6.5, 3.6, 4.0, 38.5, -0.45, 0, bodyC));
    trainG.push(colorBox(3.4, 1.2, 3.2, 42.2, -0.7, 0, bodyC));
    trainG.push(colorBox(56.1, 1.7, 4.3, 0, 0.7, 0, glassC));
    trainG.push(colorBox(56.1, 0.5, 4.64, 0, -1.4, 0, blueC));
    trainG.push(colorBox(9, 1.5, 3.9, 32.6, 1.0, 0, glassC));
    // 车门（对着登车台 x=74）
    trainG.push(colorBox(3.2, 2.6, 0.16, -16, 0.1, -2.34, glassC));
    trainG.push(colorBox(3.6, 0.22, 0.3, -16, 1.5, -2.36, blueC));
    var xf = new THREE.Mesh(U.mergeGeoms(trainG), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.5 }));
    xf.position.set(90, 6.6, 40); xf.castShadow = true; g.add(xf);
    T.skyTrain = xf; T.skyTrainHome = 90;

    // ================= 登车廊桥 + 扶梯（x=74，穿过玻璃墙的登车口）=================
    var deckY = 6.6;
    B.white.box(21, 0.5, 4.0, 74, deckY - 0.25, 35.5);
    B.trim.box(21.2, 0.22, 4.2, 74, deckY - 0.06, 35.5);
    [64.5, 74, 83.5].forEach(function (ppx) { B.frame.cyl(0.3, 0.4, deckY - 0.5, 10, ppx, (deckY - 0.5) / 2, 35.5); });
    [[64.2, 75.3], [82.0, 83.8]].forEach(function (seg) {
      var len = seg[1] - seg[0], cxx = (seg[0] + seg[1]) / 2;
      var gl2 = new THREE.Mesh(new THREE.BoxGeometry(len, 1.1, 0.06), matGlass);
      gl2.position.set(cxx, deckY + 0.62, 33.7); g.add(gl2);
      B.rail.box(len, 0.09, 0.12, cxx, deckY + 1.24, 33.7);
    });
    // 扶梯：站厅 (z≈26.5) → 登车台 (z≈34)
    var escLen = Math.sqrt(7.6 * 7.6 + deckY * deckY);
    var escG = new THREE.Group(); escG.position.set(74, 0, 26.5); escG.rotation.x = -Math.atan2(deckY, 7.6); g.add(escG);
    var escBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, escLen), matSteel);
    escBase.position.set(0, -0.18, 0); escBase.castShadow = true; escG.add(escBase);
    var stepGeoms = [];
    for (var stp = 0; stp < 18; stp++) {
      var sg = new THREE.BoxGeometry(3.0, 0.16, 0.34);
      sg.translate(0, 0.06, -escLen / 2 + 0.34 + stp * (escLen - 0.68) / 17);
      stepGeoms.push(sg);
    }
    var stepMesh = new THREE.Mesh(U.mergeGeoms(stepGeoms), new THREE.MeshStandardMaterial({ color: 0xc8d8e2, roughness: 0.5, metalness: 0.3 }));
    escG.add(stepMesh);
    [-1.58, 1.58].forEach(function (sx3) {
      var side = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, escLen), matGlass);
      side.position.set(sx3, 0.5, 0); escG.add(side);
      var hr2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, escLen), matTeal);
      hr2.position.set(sx3, 1.02, 0); escG.add(hr2);
    });
    // 扶梯口地面迎宾垫 + 黄色安全线
    var matGate = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshStandardMaterial({ color: 0x1d6f8c, roughness: 0.8 }));
    matGate.rotation.x = -Math.PI / 2; matGate.position.set(74, 0.03, 24.6); g.add(matGate);
    var safeLine = new THREE.Mesh(new THREE.PlaneGeometry(11, 0.3), new THREE.MeshBasicMaterial({ color: 0xffc43a }));
    safeLine.rotation.x = -Math.PI / 2; safeLine.position.set(74, 0.03, 23.2); g.add(safeLine);
    // 登车口门楣
    var boardSignTex = M.textTexture('三号站台 · 信风号  ↑ 由此登车', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 66 });
    var boardSign = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.1), new THREE.MeshBasicMaterial({ map: boardSignTex, toneMapped: false }));
    boardSign.position.set(74, 8.6, 27.6); boardSign.rotation.y = Math.PI; g.add(boardSign);
    B.white.box(13.4, 2.5, 0.2, 74, 8.6, 27.45);
    [-6, 6].forEach(function (bl) { B.trim.cyl(0.16, 0.16, 7.6, 8, 74 + bl, 3.8, 27.5); });
    addBox(74, 31.2, 3.8, 6.0, 0, 7.2, 'escalator');

    // ================= 站厅小景：咖啡亭 / 花箱 / 灯柱 / 时钟 / 信息屏 =================
    (function () {
      var kiosk = new THREE.Group(); kiosk.position.set(-54, 0, 6); g.add(kiosk);
      var kb = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.0, 8.6), new THREE.MeshStandardMaterial({ color: 0xead9bd, roughness: 0.75 }));
      kb.position.y = 1.5; kb.castShadow = true; kb.receiveShadow = true; kiosk.add(kb);
      B.trim.box(5.0, 0.3, 9.2, -54, 3.14, 6);
      var kSignTex = M.textTexture('云朵咖啡 · 热牛奶', { w: 512, h: 128, bg: '#fff6e6', fg: '#8a5a2b', size: 60 });
      var kSign = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.2), new THREE.MeshBasicMaterial({ map: kSignTex, toneMapped: false }));
      kSign.position.set(-51.7, 3.9, 6); kSign.rotation.y = Math.PI / 2; kiosk.add(kSign);
      for (var aw = 0; aw < 5; aw++) {
        var awn = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.5), new THREE.MeshStandardMaterial({ color: aw % 2 ? 0xf7fbfd : 0x3fb0d8, roughness: 0.6 }));
        awn.position.set(-51.6, 2.95, 2.4 + aw * 1.7); awn.rotation.z = 0.22; kiosk.add(awn);
      }
      var kWin = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 1.4), matGlass2); kWin.position.set(-51.75, 1.7, 6); kWin.rotation.y = Math.PI / 2; kiosk.add(kWin);
      B.white.box(0.9, 0.16, 7.6, -51.3, 1.12, 6);
      addBox(-54, 6, 5.0, 9.2, 0, 3.4, 'kiosk');
    })();
    // 花箱（沿北墙摆，绝不挡出生视线）
    [[-62, 14, 0.0], [-60, 26, 0.0], [-24, -8, 0.0], [16, -30, 0.0], [52, -30, 0.0]].forEach(function (pl, i) {
      B.white.box(1.8, 0.85, 4.6, pl[0], 0.42, pl[1]);
      B.seat.box(1.5, 0.12, 4.3, pl[0], 0.9, pl[1]);
      var bloomC = [0xff8fa3, 0xffd166, 0xff6f91, 0xf7a8c4];
      for (var fl = 0; fl < 5; fl++) {
        var bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 + (fl % 2) * 0.1, 0), new THREE.MeshStandardMaterial({ color: fl % 2 ? bloomC[(i + fl) % 4] : 0x4f8a5b, roughness: 0.85, flatShading: true }));
        bush.position.set(pl[0] + ((fl % 3) - 1) * 0.3, 1.15, pl[1] - 1.7 + fl * 0.85); bush.castShadow = true; g.add(bush);
      }
      addBox(pl[0], pl[1], 1.9, 4.7, 0, 1.0, 'planter');
    });
    // 靠墙的长椅（大厅里总得有人坐）
    [[-16, -34, 0], [8, -34, 0], [30, -34, 0], [54, -34, 0], [-60, 2, Math.PI / 2], [60, 22, Math.PI]].forEach(function (bn) {
      var bw2 = 5.2, rot = bn[2];
      B.seat.box(bw2, 0.16, 1.0, bn[0], 0.44, bn[1], rot);
      B.seat.box(bw2, 0.72, 0.14, bn[0] - Math.sin(rot) * 0.45, 0.84, bn[1] - Math.cos(rot) * 0.45, rot);
      B.trim.box(0.16, 0.44, 0.9, bn[0] - Math.cos(rot) * 2.4, 0.22, bn[1] + Math.sin(rot) * 2.4, rot);
      B.trim.box(0.16, 0.44, 0.9, bn[0] + Math.cos(rot) * 2.4, 0.22, bn[1] - Math.sin(rot) * 2.4, rot);
      addBox(bn[0], bn[1], rot ? 1.2 : 5.3, rot ? 5.3 : 1.2, 0, 1.2, 'seat');
    });
    // 灯柱
    [[-42, -8], [-14, 12], [22, -14], [54, -8], [70, 6], [-58, 24], [24, 24]].forEach(function (lp) {
      B.frame.cyl(0.12, 0.2, 6.4, 8, lp[0], 3.2, lp[1]);
      var globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffe9b8, emissiveIntensity: 0.5, roughness: 0.4 }));
      globe.position.set(lp[0], 6.7, lp[1]); g.add(globe);
      addBox(lp[0], lp[1], 0.5, 0.5, 0, 6.5, 'lamp');
    });
    // 时钟柱（大厅中央偏北）
    B.trim.box(1.1, 7.2, 1.1, -8, 3.6, -18);
    var clockFace = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28), new THREE.MeshBasicMaterial({ color: 0xf4fbff }));
    clockFace.position.set(-8, 7.7, -17.4); g.add(clockFace);
    B.trim.box(3.4, 0.3, 0.5, -8, 9.1, -18);
    addBox(-8, -18, 1.2, 1.2, 0, 8.4, 'clock');
    // 发车信息屏（横挂在大厅中央上空，四面八方都看得到）
    var depTex = M.textTexture('08:40  G-7 信风号 → 方岛   三号站台 检票中', { w: 1024, h: 160, bg: '#eaf6fc', fg: '#0d5d7a', size: 54 });
    var dep = new THREE.Mesh(new THREE.BoxGeometry(20, 1.9, 0.4), matWall2);
    dep.position.set(4, 8.6, 12); g.add(dep);
    var depFace = new THREE.Mesh(new THREE.PlaneGeometry(19.4, 1.65), new THREE.MeshBasicMaterial({ map: depTex, toneMapped: false }));
    depFace.position.set(4, 8.6, 12.22); g.add(depFace);
    var depFace2 = new THREE.Mesh(new THREE.PlaneGeometry(19.4, 1.65), new THREE.MeshBasicMaterial({ map: depTex, toneMapped: false }));
    depFace2.position.set(4, 8.6, 11.78); depFace2.rotation.y = Math.PI; g.add(depFace2);
    B.trim.cyl(0.1, 0.1, 7.6, 6, -4, 4.2, 12);
    B.trim.cyl(0.1, 0.1, 7.6, 6, 12, 4.2, 12);
    // 站名牌（挂在北墙上，正对出生点）
    var signTex = M.textTexture('天空王国 · 云上中转站', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 72 });
    var sgn = new THREE.Mesh(new THREE.PlaneGeometry(30, 4.2), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
    sgn.position.set(44, 9.0, -40.4); g.add(sgn);
    B.white.box(31, 4.8, 0.24, 44, 9.0, -40.55);

    // ================= 二层换乘夹层（真楼梯 / 真扶梯 / 真电梯上去）=================
    (function () {
      var MZ = 6.6;                     // 夹层地面高度
      // 楼板（中间留出楼梯与扶梯的中庭）
      var slabA = new THREE.Mesh(new THREE.BoxGeometry(79, 0.7, 20), matWall2);
      slabA.position.set(-24.5, MZ - 0.35, -30); slabA.receiveShadow = true; slabA.castShadow = true; g.add(slabA);
      // 东侧楼板一直伸到电梯门口（否则出电梯会踩空）
      var slabB = new THREE.Mesh(new THREE.BoxGeometry(9, 0.7, 14.4), matWall2);
      slabB.position.set(19.5, MZ - 0.35, -27.2); slabB.receiveShadow = true; slabB.castShadow = true; g.add(slabB);
      addBox(-24.5, -30, 79, 20, MZ - 0.7, MZ, 'mezz');
      addBox(19.5, -27.2, 9, 14.4, MZ - 0.7, MZ, 'mezz');
      // 夹层的暖色地面
      var mzFloor = new THREE.Mesh(new THREE.BoxGeometry(78.6, 0.06, 19.6), new THREE.MeshStandardMaterial({ map: matFloor.map, color: 0x9d978c, roughness: 0.6 }));
      mzFloor.position.set(-24.5, MZ + 0.01, -30); g.add(mzFloor);
      var mzFloor2 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.06, 14.0), mzFloor.material);
      mzFloor2.position.set(19.5, MZ + 0.01, -27.2); g.add(mzFloor2);
      // 支撑柱
      [-60, -30, 0, 12].forEach(function (cx) {
        B.white.cyl(0.55, 0.62, MZ, 12, cx, MZ / 2, -22);
        B.trim.box(1.3, 0.3, 1.3, cx, MZ - 0.8, -22);
        addBox(cx, -22, 1.3, 1.3, 0, MZ, 'column');
      });
      // 夹层边缘护栏（楼梯口、扶梯口留空）
      function rail(x0, x1, z) {
        var L = x1 - x0, cx = (x0 + x1) / 2;
        B.rail.box(L, 0.1, 0.14, cx, MZ + 1.15, z);
        B.rail.box(L, 0.08, 0.12, cx, MZ + 0.55, z);
        for (var rx = x0; rx <= x1 + 0.01; rx += 2.2) B.rail.box(0.1, 1.1, 0.1, Math.min(rx, x1), MZ + 0.55, z);
        addBox(cx, z, L, 0.4, MZ, MZ + 1.25, 'rail');
      }
      rail(-64, -45, -20.2); rail(-33, -5, -20.2); rail(5, 15, -20.2); rail(15.2, 24, -20.2);

      // —— 真楼梯：33 级，从大厅 z=-9 走到夹层 z=-20 ——
      var steps = 33, rise = MZ / steps, run = 10.6 / steps;
      // 台阶下的斜梁（看起来是实心楼梯，不是悬空踏板）
      var stringer = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.5, Math.sqrt(10.6 * 10.6 + MZ * MZ)), matWall2);
      stringer.position.set(-39, MZ / 2 - 0.35, -14.85);
      stringer.rotation.x = Math.atan2(MZ, 10.6); g.add(stringer);
      for (var si2 = 0; si2 < steps; si2++) {
        var sz = -9.2 - si2 * run, sy2 = (si2 + 1) * rise;
        // 每一级都是「从地面长上来」的实体，不是悬空踏板
        B.white.box(10.4, sy2, run + 0.02, -39, sy2 / 2, sz - run / 2);
        B.trim.box(10.5, 0.05, 0.06, -39, sy2, sz - run);
        addBox(-39, sz - run / 2, 10.4, run + 0.04, 0, sy2, 'stair');
      }
      // 楼梯扶手
      [-44.2, -33.8].forEach(function (sxr) {
        for (var qi = 0; qi < steps; qi += 2) {
          var qz = -9.2 - qi * run, qy = (qi + 1) * rise;
          B.rail.box(0.1, 1.0, 0.1, sxr, qy + 0.5, qz);
        }
        B.rail.box(0.12, 0.12, 11.6, sxr, 0.35, -14.8);
      });

      // —— 真扶梯：从大厅 z=-9 上行到夹层 z=-19 ——
      (function () {
        var escLen2 = Math.sqrt(10.4 * 10.4 + MZ * MZ);
        var grp = new THREE.Group(); grp.position.set(0, 0, -9.0); grp.rotation.x = Math.atan2(MZ, 10.4); g.add(grp);
        var base = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.5, escLen2), matSteel);
        base.position.set(0, -0.22, -escLen2 / 2 + 0.2); grp.add(base);
        var stepG = new THREE.Group(); grp.add(stepG);
        var stepGeo = new THREE.BoxGeometry(7.4, 0.18, 0.42);
        var stepMat2 = new THREE.MeshStandardMaterial({ color: 0xb9c6ce, roughness: 0.45, metalness: 0.35 });
        for (var ei = 0; ei < 24; ei++) {
          var st2 = new THREE.Mesh(stepGeo, stepMat2);
          st2.position.set(0, 0.08, -0.2 - ei * 0.44); stepG.add(st2);
        }
        T.skyEscStep = stepG;
        [-3.85, 3.85].forEach(function (sx4) {
          var side2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, escLen2), matGlass);
          side2.position.set(sx4, 0.55, -escLen2 / 2 + 0.2); grp.add(side2);
          var hand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, escLen2), matTeal);
          hand.position.set(sx4, 1.12, -escLen2 / 2 + 0.2); grp.add(hand);
        });
        // 扶手两端立牌
        B.trim.box(0.2, 3.2, 0.2, -4.1, 1.6, -8.7); B.trim.box(0.2, 3.2, 0.2, 4.1, 1.6, -8.7);
        // 隐形台阶碰撞：可以真的走上去
        var nes = 32, nrise = MZ / nes, nrun = 10.4 / nes;
        for (var ni = 0; ni < nes; ni++) addBox(0, -9.2 - ni * nrun - nrun / 2, 7.8, nrun + 0.04, 0, (ni + 1) * nrise, 'esc');
      })();

      // —— 真电梯：轿厢 + 滑门 + 面板（T.skyElevator）——
      (function () {
        var EX = 19, EZ = -36.5;          // 轿厢中心
        var shaftMat = new THREE.MeshStandardMaterial({ color: 0xa9b7c0, roughness: 0.4, metalness: 0.5 });
        // 井道三面
        B.white.box(0.4, 13.0, 7.4, EX - 3.4, 6.4, EZ);
        B.white.box(0.4, 13.0, 7.4, EX + 3.4, 6.4, EZ);
        B.white.box(7.2, 13.0, 0.4, EX, 6.4, EZ - 3.4);
        addBox(EX - 3.4, EZ, 0.5, 7.4, 0, 13, 'shaft');
        addBox(EX + 3.4, EZ, 0.5, 7.4, 0, 13, 'shaft');
        addBox(EX, EZ - 3.4, 7.4, 0.5, 0, 13, 'shaft');
        // 门框
        B.trim.box(0.3, 3.4, 0.3, EX - 2.0, 1.6, EZ + 3.2);
        B.trim.box(0.3, 3.4, 0.3, EX + 2.0, 1.6, EZ + 3.2);
        B.trim.box(4.4, 0.35, 0.34, EX, 3.3, EZ + 3.2);
        // 轿厢
        var car = new THREE.Group(); car.position.set(EX, 0, EZ); g.add(car);
        var carMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ec, roughness: 0.35, metalness: 0.25 });
        var floor2 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 5.6), carMat); floor2.position.y = 0.09; car.add(floor2);
        var ceil2 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 5.6), carMat); ceil2.position.y = 2.75; car.add(ceil2);
        B.trim.box(5.4, 0.2, 5.4, EX, 0.02, EZ);
        [[-2.7, 0, 0], [2.7, 0, 0], [0, 0, -2.7]].forEach(function (w2) {
          var wall2 = new THREE.Mesh(new THREE.BoxGeometry(w2[0] ? 0.16 : 5.5, 2.6, w2[0] ? 5.5 : 0.16), carMat);
          wall2.position.set(w2[0], 1.4, w2[2]); car.add(wall2);
        });
        var lgt = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.06, 0.5), matGlowWarm); lgt.position.set(0, 2.68, 0); car.add(lgt);
        // 两扇滑门（沿 x 滑开）——空闲时是开着的，等人进来
        var doorMat = new THREE.MeshStandardMaterial({ color: 0xc3d3da, roughness: 0.22, metalness: 0.55 });
        var dL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 0.1), doorMat); dL.position.set(-2.16, 1.3, 2.68); car.add(dL);
        var dR = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 0.1), doorMat); dR.position.set(2.16, 1.3, 2.68); car.add(dR);
        // 轿厢内的楼层按钮面板（E 打开）
        var panel = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.05), new THREE.MeshStandardMaterial({ color: 0x2a3b45, roughness: 0.4, metalness: 0.5 }));
        panel.position.set(2.45, 1.3, 2.6); panel.rotation.y = -0.25; car.add(panel);
        var pf = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.72), new THREE.MeshBasicMaterial({ map: (function () {
          var cv = document.createElement('canvas'); cv.width = 128; cv.height = 160; var x2 = cv.getContext('2d');
          x2.fillStyle = '#eef7fb'; x2.fillRect(0, 0, 128, 160);
          x2.fillStyle = '#0d5d7a'; x2.font = 'bold 26px "Microsoft YaHei",sans-serif'; x2.textAlign = 'center';
          x2.fillText('2F', 64, 48); x2.fillText('1F', 64, 108);
          var t2 = new THREE.CanvasTexture(cv); if (THREE.sRGBEncoding !== undefined) t2.encoding = THREE.sRGBEncoding; return t2;
        })(), toneMapped: false }));
        pf.position.set(2.44, 1.3, 2.63); pf.rotation.y = -0.25; car.add(pf);
        T.skyElevator = { car: car, dL: dL, dR: dR, x: EX, z: EZ, y: 0, target: 0, state: 'idle', t: 0 };
        // 电梯口地面标识
        var eVest = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.6), new THREE.MeshStandardMaterial({ color: 0x1d6f8c, roughness: 0.8 }));
        eVest.rotation.x = -Math.PI / 2; eVest.position.set(EX, 0.02, EZ + 4.2); g.add(eVest);
        var eSign = M.textTexture('电梯 · ELEVATOR', { w: 512, h: 128, bg: '#f7fbfd', fg: '#0d5d7a', size: 64 });
        var es = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshBasicMaterial({ map: eSign, toneMapped: false }));
        es.position.set(EX, 4.0, EZ + 3.25); g.add(es);
      })();

      // ================= 夹层：服务中心 / 换乘口 / 站次表 =================
      // 服务中心（柜台朝南）
      var scx = -24, scz = -36.6;
      B.white.box(20, 1.15, 1.7, scx, MZ + 0.6, scz);
      B.trim.box(20.4, 0.14, 1.9, scx, MZ + 1.24, scz);
      B.trim.box(20.4, 0.45, 1.9, scx, MZ + 0.22, scz);
      B.white.box(20, 3.6, 0.4, scx, MZ + 1.8, -39.7);
      B.white.box(0.36, 4.2, 3.4, scx - 10.2, MZ + 2.1, -38.2);
      B.white.box(0.36, 4.2, 3.4, scx + 10.2, MZ + 2.1, -38.2);
      B.white.box(21, 0.34, 4.4, scx, MZ + 4.25, -38.4);
      [-6.2, 0, 6.2].forEach(function (wx2) {
        var gl3 = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.0), matGlass2);
        gl3.position.set(scx + wx2, MZ + 2.3, scz + 0.9); g.add(gl3);
        B.trim.box(4.4, 0.14, 0.22, scx + wx2, MZ + 3.4, scz + 0.9);
        B.trim.box(4.4, 0.14, 0.22, scx + wx2, MZ + 1.32, scz + 0.9);
        var lamp2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), matGlowWarm);
        lamp2.position.set(scx + wx2, MZ + 3.55, scz + 1.0); g.add(lamp2);
      });
      addBox(scx, scz - 1.4, 20.4, 3.4, MZ, MZ + 4.4, 'counter');
      var scSign = M.textTexture('服务中心 · 问询 / 改签 / 失物招领 / 无障碍', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 58 });
      var scs = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.0), new THREE.MeshBasicMaterial({ map: scSign, toneMapped: false }));
      scs.position.set(scx, MZ + 5.0, scz + 1.7); g.add(scs);
      B.white.box(16.4, 2.4, 0.2, scx, MZ + 5.0, scz + 1.5);

      // 换乘口（岛式闸机 + 门楣）—— 放在夹层楼板上，扶梯上来正对着
      [-12, -7.5, -3.0, 1.5].forEach(function (gx2) {
        B.white.box(1.8, 1.25, 1.4, gx2, MZ + 0.63, -28.0);
        B.trim.box(1.9, 0.1, 1.5, gx2, MZ + 1.3, -28.0);
        addBox(gx2, -28.0, 1.9, 1.45, MZ, MZ + 1.35, 'xgate');
      });
      var trSignTex = M.textTexture('换乘口  TRANSFER  →  环岛线 / 云上快线', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 56 });
      var trSign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.2), new THREE.MeshBasicMaterial({ map: trSignTex, toneMapped: false }));
      trSign.position.set(-5.25, MZ + 3.0, -25.6); g.add(trSign);
      B.trim.box(0.28, 4.2, 0.3, -13.5, MZ + 2.1, -25.9);
      B.trim.box(0.28, 4.2, 0.3, 3.0, MZ + 2.1, -25.9);

      // 站次表（北墙大屏，可走近看详细）
      var depRows = [
        ['08:40', 'G-7', '方岛', '三号站台', '检票中', '#0d7ea8'],
        ['08:52', 'G-8', '天空王国旧址', '三号站台', '正点', '#1c6b4a'],
        ['09:06', 'C-2', '珊瑚湾', '四号站台', '正点', '#1c6b4a'],
        ['09:18', 'C-5', '学院区', '四号站台', '正点', '#1c6b4a'],
        ['09:30', 'G-9', '方岛', '三号站台', '正点', '#1c6b4a']
      ];
      var depCv = document.createElement('canvas'); depCv.width = 1024; depCv.height = 512;
      var dc = depCv.getContext('2d');
      dc.fillStyle = '#eef7fb'; dc.fillRect(0, 0, 1024, 512);
      dc.fillStyle = '#d3ebf6'; dc.fillRect(0, 0, 1024, 76);
      dc.fillStyle = '#0d4a63'; dc.font = 'bold 40px "Microsoft YaHei",sans-serif';
      dc.fillText('站次表 · 云上中转站', 34, 52);
      dc.font = '24px "Microsoft YaHei",sans-serif'; dc.fillStyle = '#3d6d82';
      dc.fillText('发车时间', 40, 118); dc.fillText('车次', 250, 118); dc.fillText('终到站', 400, 118); dc.fillText('站台', 700, 118); dc.fillText('状态', 860, 118);
      depRows.forEach(function (row, i) {
        var y = 176 + i * 62;
        if (i % 2 === 0) { dc.fillStyle = 'rgba(13,74,99,0.07)'; dc.fillRect(24, y - 34, 976, 54); }
        dc.fillStyle = row[5]; dc.font = (i === 0 ? 'bold ' : '') + '28px "Microsoft YaHei",sans-serif';
        dc.fillText(row[0], 40, y); dc.fillText(row[1], 250, y); dc.fillText(row[2], 400, y);
        dc.fillText(row[3], 700, y); dc.fillText(row[4], 860, y);
      });
      var depT = new THREE.CanvasTexture(depCv); if (THREE.sRGBEncoding !== undefined) depT.encoding = THREE.sRGBEncoding;
      var bigDep = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: depT, toneMapped: false }));
      bigDep.position.set(-46, MZ + 4.1, -39.4); g.add(bigDep);
      B.white.box(14.6, 3.9, 0.3, -46, MZ + 4.1, -39.6);

      // 夹层长椅、绿植、吸顶灯
      [-52, -44, -12, 4].forEach(function (bx) {
        B.seat.box(4.6, 0.16, 1.0, bx, MZ + 0.44, -22.4);
        B.seat.box(4.6, 0.7, 0.14, bx, MZ + 0.83, -22.9);
        B.trim.box(0.16, 0.44, 0.9, bx - 2.2, MZ + 0.22, -22.4);
        B.trim.box(0.16, 0.44, 0.9, bx + 2.2, MZ + 0.22, -22.4);
        addBox(bx, -22.6, 4.7, 1.1, MZ, MZ + 1.2, 'seat');
      });
      for (var mzLx = -56; mzLx <= 12; mzLx += 12) {
        var mzLamp = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.5), matGlowWarm);
        mzLamp.position.set(mzLx, MZ + 3.6, -30); g.add(mzLamp);
      }
      // 夹层底下（1F 售票厅）的补光：买票的地方别黑着
      for (var uLx = -56; uLx <= 8; uLx += 16) {
        var uLamp = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 0.42), matGlowWarm);
        uLamp.position.set(uLx, MZ - 0.12, -30.5); g.add(uLamp);
      }
      // 2F 电梯口灯箱
      B.trim.box(0.16, 3.0, 0.16, 16.9, MZ + 1.5, -33.0);
      B.trim.box(0.16, 3.0, 0.16, 21.1, MZ + 1.5, -33.0);
      var eSign2 = M.textTexture('电梯 · 2F 换乘夹层', { w: 640, h: 128, bg: '#f7fbfd', fg: '#0d5d7a', size: 56 });
      var es2 = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.76), new THREE.MeshBasicMaterial({ map: eSign2, toneMapped: false }));
      es2.position.set(19, MZ + 2.75, -33.0); g.add(es2);
    })();

    // ================= 站外广场小景：灯柱 / 花箱 / 旗杆 / 长椅 =================
    (function () {
      [[-54, -66], [-54, -120], [58, -66], [58, -120], [-86, -92], [90, -92]].forEach(function (lp2) {
        B.frame.cyl(0.14, 0.24, 7.6, 8, lp2[0], 3.8, lp2[1]);
        var globe2 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffe9b8, emissiveIntensity: 0.55, roughness: 0.4 }));
        globe2.position.set(lp2[0], 7.9, lp2[1]); g.add(globe2);
        B.trim.box(0.7, 0.3, 0.7, lp2[0], 0.18, lp2[1]);
        addBox(lp2[0], lp2[1], 0.55, 0.55, 0, 7.6, 'lamp');
      });
      [[-56, -92], [56, -92], [-56, -134], [56, -134]].forEach(function (pl2, pi) {
        B.white.box(3.4, 0.9, 3.4, pl2[0], 0.45, pl2[1]);
        B.seat.box(3.0, 0.14, 3.0, pl2[0], 0.94, pl2[1]);
        var bloomC2 = [0xff8fa3, 0xffd166, 0xff6f91, 0xf7a8c4];
        for (var fl2 = 0; fl2 < 6; fl2++) {
          var bush2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46 + (fl2 % 2) * 0.12, 0), new THREE.MeshStandardMaterial({ color: fl2 % 2 ? bloomC2[(pi + fl2) % 4] : 0x4f8a5b, roughness: 0.85, flatShading: true }));
          bush2.position.set(pl2[0] + ((fl2 % 3) - 1) * 0.78, 1.28, pl2[1] + (Math.floor(fl2 / 3) - 0.5) * 1.6); bush2.castShadow = true; g.add(bush2);
        }
        addBox(pl2[0], pl2[1], 3.5, 3.5, 0, 1.25, 'planter');
      });
      [-40, -26, 26, 40].forEach(function (fx2) {
        B.frame.cyl(0.1, 0.14, 17, 8, fx2, 8.5, -57);
        var flag = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.9, 6, 1), new THREE.MeshStandardMaterial({ color: 0xd8352a, roughness: 0.8, side: THREE.DoubleSide }));
        flag.position.set(fx2 + 1.55, 15.8, -57); flag.rotation.y = 0.35; g.add(flag);
        addBox(fx2, -57, 0.4, 0.4, 0, 17, 'flag');
      });
      [[-46, -78], [50, -78]].forEach(function (bn2) {
        B.seat.box(5.2, 0.16, 1.0, bn2[0], 0.46, bn2[1]);
        B.seat.box(5.2, 0.72, 0.14, bn2[0], 0.86, bn2[1] - 0.45);
        B.trim.box(0.16, 0.46, 0.9, bn2[0] - 2.4, 0.23, bn2[1]);
        B.trim.box(0.16, 0.46, 0.9, bn2[0] + 2.4, 0.23, bn2[1]);
        addBox(bn2[0], bn2[1], 5.3, 1.2, 0, 1.2, 'seat');
      });
    })();

    // ================= 合并重复构件，压低 draw call =================
    var bmat = {
      frame: matSteel, trim: matTeal, rail: matSteel, seat: new THREE.MeshStandardMaterial({ color: 0x2f6b86, roughness: 0.75 }),
      white: matWall, dark: matDark
    };
    Object.keys(B).forEach(function (k) {
      if (!B[k].geoms.length) return;
      var m = B[k].mesh(bmat[k], true, true);
      m.name = 'skyset_' + k; g.add(m);
    });

    scene.add(g);
    T.skySet = g;
    // 局部碰撞 → 世界坐标
    local.forEach(function (b) {
      if (b[6] === 'skyplatform') return XF.world.addBox(S.x + b[0], S.z + b[1], b[2], b[3], S.y + b[4], S.y + b[5], 'skyplatform');
      XF.world.addBox(S.x + b[0], S.z + b[1], b[2], b[3], S.y + b[4], S.y + b[5], b[6]);
    });
  };

  // 电梯：关门 → 升降 → 开门；玩家锁在轿厢里跟着一起走
  T.elevatorFloorY = function (floor) { return floor === 2 ? 6.6 : 0; };
  T.callElevator = function (floor) {
    var e = T.skyElevator;
    if (!e || e.state !== 'idle' || XF.ui.dialogue.isOpen()) return false;
    e.from = e.y; e.target = T.elevatorFloorY(floor);
    if (Math.abs(e.target - e.from) < 0.05) { if (XF.ui.hud) XF.ui.hud.toast('已经在这一层了'); return false; }
    e.state = 'closing'; e.t = 0;
    if (XF.player) { XF.player.inputLocked = true; XF.player.vx = XF.player.vz = 0; }
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
    if (XF.ui.hud) XF.ui.hud.toast(floor === 2 ? '电梯上行 · 2F 换乘夹层' : '电梯下行 · 1F 站厅层', 1800);
    return true;
  };
  T.updateElevator = function (dt) {
    var e = T.skyElevator; if (!e || e.state === 'idle') return;
    var S = T.SKY, P = XF.player;
    e.t += dt;
    if (e.state === 'closing' || e.state === 'opening') {
      var k = Math.min(1, e.t / 0.9);
      // 关门：从两侧滑回中间（±2.16 → ±1.1）；开门反过来
      var slide = (e.state === 'closing' ? 1 - k : k) * 1.06;
      e.dL.position.x = -1.1 - slide; e.dR.position.x = 1.1 + slide;
      if (k >= 1) {
        if (e.state === 'closing') { e.state = 'moving'; e.t = 0; }
        else {
          e.state = 'idle';
          if (P) { P.inputLocked = false; P.y = S.y + e.y + 0.02; P.vy = 0; P.onGround = true; }
          if (XF.audio && XF.audio.ready) XF.audio.sfx('chime');
        }
      }
    } else if (e.state === 'moving') {
      var k2 = Math.min(1, e.t / 2.4);
      var ee = k2 < 0.5 ? 2 * k2 * k2 : 1 - Math.pow(-2 * k2 + 2, 2) / 2;
      e.y = e.from + (e.target - e.from) * ee;
      e.car.position.y = e.y;
      if (P) { P.y = S.y + e.y + 0.02; P.vy = 0; P.onGround = true; }
      if (k2 >= 1) { e.state = 'opening'; e.t = 0; if (XF.audio && XF.audio.ready) XF.audio.sfx('door'); }
    }
  };
  // ---------- 信风号车厢内景（开场过场专用）----------
  // [场景] 信风号车厢 · 靠窗三连座
  T.CAR = { x: 2600, y: 620, z: -900 };
  T.buildCarriage = function (scene) {
    var C0 = T.CAR, g = new THREE.Group(); g.position.set(C0.x, C0.y, C0.z); g.name = 'carriage';
    var wallMat = new THREE.MeshStandardMaterial({ color: 0xeff4f8, roughness: 0.58, metalness: 0.04 });
    var floorMat = new THREE.MeshStandardMaterial({ color: 0xb6c3cc, roughness: 0.72 });
    var seatMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe7, roughness: 0.9 });
    var seatMat2 = new THREE.MeshStandardMaterial({ color: 0x92a9bb, roughness: 0.78 });
    var steelMat = new THREE.MeshStandardMaterial({ color: 0x9fb2c0, roughness: 0.4, metalness: 0.35 });
    // 地板 / 天花板 / 灯带
    var floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 3.9), floorMat); floor.position.set(0, -0.1, 0); floor.receiveShadow = true; g.add(floor);
    var ceil = new THREE.Mesh(new THREE.BoxGeometry(16, 0.16, 3.9), wallMat); ceil.position.set(0, 2.64, 0); g.add(ceil);
    [-1.25, 1.25].forEach(function (lz) { var lt = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.06, 0.2), new THREE.MeshBasicMaterial({ color: 0xfff4dc })); lt.position.set(0, 2.54, lz); g.add(lt); });
    // 窗侧外墙：上下墙板 + 立柱，中间整条窗
    var lower = new THREE.Mesh(new THREE.BoxGeometry(16, 0.95, 0.14), wallMat); lower.position.set(0, 0.47, -1.9); g.add(lower);
    var upper = new THREE.Mesh(new THREE.BoxGeometry(16, 0.46, 0.14), wallMat); upper.position.set(0, 2.42, -1.9); g.add(upper);
    for (var px = -8; px <= 8; px += 2.6) { var pil = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.52, 0.17), wallMat); pil.position.set(px, 2.17, -1.9); g.add(pil); }
    var sill = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.08, 0.26), seatMat2); sill.position.set(0, 0.97, -1.86); g.add(sill);
    // 走廊侧墙（机位背后，防止看到虚空）
    var aisle = new THREE.Mesh(new THREE.BoxGeometry(16, 2.8, 0.14), wallMat); aisle.position.set(0, 1.4, 1.95); g.add(aisle);
    // 两端封头（车厢尽头，别让镜头看穿到天空）
    [-8.0, 8.0].forEach(function (ex) {
      var cap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.8, 3.9), wallMat); cap.position.set(ex, 1.4, 0); g.add(cap);
      var dr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 1.0), new THREE.MeshStandardMaterial({ color: 0x9fb2c0, roughness: 0.5 })); dr.position.set(ex + (ex > 0 ? -0.1 : 0.1), 0.95, 0); g.add(dr);
    });
    // 行李架
    var rack = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.12, 0.42), steelMat); rack.position.set(0, 2.12, -1.62); g.add(rack);
    // 窗外云海（一张会缓慢飘动的画布）
    var cc = document.createElement('canvas'); cc.width = 512; cc.height = 256; var cx2 = cc.getContext('2d');
    var grd = cx2.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#1f6aa8'); grd.addColorStop(0.55, '#6fb2dc'); grd.addColorStop(1, '#c9e6f6');
    cx2.fillStyle = grd; cx2.fillRect(0, 0, 512, 256);
    for (var cb = 0; cb < 26; cb++) {
      var bx2 = (cb * 97) % 512, by2 = 90 + ((cb * 53) % 130), br2 = 26 + ((cb * 37) % 46);
      var rg2 = cx2.createRadialGradient(bx2, by2, 2, bx2, by2, br2);
      rg2.addColorStop(0, 'rgba(255,255,255,0.96)'); rg2.addColorStop(0.6, 'rgba(255,255,255,0.72)'); rg2.addColorStop(1, 'rgba(255,255,255,0)');
      cx2.fillStyle = rg2; cx2.beginPath(); cx2.arc(bx2, by2, br2, 0, Math.PI * 2); cx2.fill();
    }
    var cloudTex = new THREE.CanvasTexture(cc);
    if ('colorSpace' in cloudTex && THREE.SRGBColorSpace) cloudTex.colorSpace = THREE.SRGBColorSpace;
    cloudTex.wrapS = cloudTex.wrapT = THREE.RepeatWrapping; cloudTex.repeat.set(2, 1);
    var cloud = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), new THREE.MeshBasicMaterial({ map: cloudTex, color: 0x9ec4dc, toneMapped: false }));
    cloud.position.set(0, 5.2, -11.5); g.add(cloud);
    T.carCloud = cloudTex;
    // 三连座（朝 +z，靠背贴着窗）
    var seatsX = [-2.7, -1.3, 0.1];
    seatsX.forEach(function (sx3) {
      var base = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.16, 0.86), seatMat); base.position.set(sx3, 0.42, -1.24); base.castShadow = true; g.add(base);
      var cush = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 0.8), new THREE.MeshStandardMaterial({ color: 0xe6ebf0, roughness: 0.92 })); cush.position.set(sx3, 0.5, -1.24); g.add(cush);
      var back = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.98, 0.16), seatMat); back.position.set(sx3, 0.86, -1.62); back.castShadow = true; g.add(back);
      var head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 0.14), new THREE.MeshStandardMaterial({ color: 0xf3f7fa, roughness: 0.92 })); head.position.set(sx3, 1.24, -1.6); g.add(head);
      var leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.5), steelMat); leg.position.set(sx3, 0.18, -1.24); g.add(leg);
      // 扶手
      [-0.64, 0.64].forEach(function (ox) { var arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.62), seatMat2); arm.position.set(sx3 + ox, 0.62, -1.24); g.add(arm); });
    });
    // 对面一排：只留远端两个座位当纵深，靠近机位的一律不做（会怼镜头）
    [[-6.2, 0.3]].forEach(function (p2) {
      var b2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 0.84), seatMat); b2.position.set(p2[0], 0.42, 1.2); g.add(b2);
      var bk2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.96, 0.16), seatMat); bk2.position.set(p2[0], 0.86, 1.58); g.add(bk2);
    });
    // 车厢内部光：顶部面光 + 两盏点光，避免车体孤立在世界外时一片死灰
    var amb = new THREE.HemisphereLight(0xeaf6ff, 0x9aa8b4, 0.55); amb.position.set(0, 2.4, 0); g.add(amb);
    var p1 = new THREE.PointLight(0xfff2dc, 0.62, 12, 2); p1.position.set(0.2, 2.35, 0); g.add(p1);
    var p2 = new THREE.PointLight(0xd9ecff, 0.38, 10, 2); p2.position.set(-4.6, 2.3, 0.4); g.add(p2);
    var p3 = new THREE.PointLight(0xd9ecff, 0.34, 10, 2); p3.position.set(5.2, 2.3, 0.4); g.add(p3);
    // 小桌板 + 一杯水
    var table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.6), new THREE.MeshStandardMaterial({ color: 0xdde5ec, roughness: 0.5 })); table.position.set(2.4, 0.72, -0.6); g.add(table);
    var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); cup.position.set(2.0, 0.83, -0.6); g.add(cup);
    scene.add(g); T.carriage = g;
  };
  // 每帧更新
  T.update = function (dt) {
    T.updateTrain(dt);
    T.updateVac(dt);
    // 电梯：即使全息柱被收起也要继续跑（开门/升降/关门）
    if (T.skyElevator) T.updateElevator(dt);
    // 云上中转站：大厅中央的全息投影柱缓缓旋转
    if (T.skyHolo && T.skySet && T.skySet.visible) {
      var ht = performance.now() * 0.001, hh = T.skyHolo;
      hh.map.rotation.y = ht * 0.22;
      for (var hi = 0; hi < hh.rings.length; hi++) {
        hh.rings[hi].rotation.z = ht * (0.35 + hi * 0.2) * (hi % 2 ? -1 : 1);
        hh.rings[hi].rotation.x = Math.PI / 2 + (hi - 1) * 0.3 + Math.sin(ht * 0.6 + hi) * 0.12;
      }
      hh.beam.material.opacity = 0.07 + 0.04 * Math.abs(Math.sin(ht * 1.4));
      hh.base.material.color.setRGB(0.45 + 0.2 * Math.abs(Math.sin(ht)), 0.9, 1.0);
      // 扶梯踏板在动
      if (T.skyEscStep) T.skyEscStep.position.z = ((ht * 0.45) % 0.44);
    }
    // 方岛之眼：夜间灯光
    if (T.eyeBeacon) {
      var night = XF.sky && XF.sky.state ? XF.sky.state.night : 0;
      var t = performance.now() * 0.002;
      T.eyeBeacon.material.color.setRGB(0.4 + 0.6 * Math.abs(Math.sin(t)), 0.25 + 0.25 * night, 0.25);
      if (T.eyeRingGlow) T.eyeRingGlow.material.color.setRGB(0.45 + 0.4 * night, 0.85, 1.0);
    }
  };})();
