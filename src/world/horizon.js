/* 小方趣生活 · R38 遥远地平线（Distant Horizons）
 * 多档距离 LOD + 地标保护：
 *   · 0–100m：主场景细模（optimize/culling 会把 100m 外的 city_* 巨型网格块隐藏）；
 *   · 100–300m（L1）：较精细远景代理——楼体 + 屋顶 + 底座裙楼 + 屋顶设备 + 立面腰线 + 完整路网；
 *   · 300–600m（L2）：40m 子块聚合楼栋（每格最多 16 块，取面积加权平均高度/颜色）+ 主干道色带；
 *   · 600–1000m（L3）：80m 子块聚合（每格最多 4 块），不再画路；
 *   · 1000m+（L4）：每格 1 个纯色大立方体。
 * 地标保护：方岛之眼、商场、中央车站、医院、学校等大占地地标单独建专用轮廓模型（塔身+观景环+尖顶等），
 *   任何距离都不降成方块，按屏幕占比一直保留可辨识轮廓。
 * 数据来源：XF.world.city.blds / C.landmarks（确定性数据，只需保存"访问过的格子"到 localStorage）。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  // R45 分档：0–350m 主场景正常画质（含材质/内饰）；350–1000m 逐栋完整轮廓但纯色无贴图；1000–1800m 80m 子块纯色立方体；1800m+ 整格 1 个大立方体。
  // 地标（方岛之眼/商场/车站/学校/医院等）任何距离都用专用轮廓模型，永不降成方块。
  var HZ = {
    CELL: 160, visited: {}, cells: {}, scene: null, cam: null, ready: false, _built: false,
    near: 350, far: 3200, _lastKey: '', _t: 0, _saveT: 0, _lights: null, _fog: null, _count: 0,
    TIER_D: [0, 1000, 1800, 1e9]
  };
  XF.horizon = HZ;
  var LS = 'xf_horizon_visited_v1';
  var PAL = {
    residential: [232, 220, 200], office: [142, 166, 186], shop: [216, 184, 156], old: [200, 172, 140],
    school: [230, 220, 196], hospital: [232, 238, 240], industrial: [170, 178, 184], blank: [200, 208, 216]
  };
  var ROOF = [126, 132, 140];
  var MAJOR = { eye: 1, mall: 1, digital: 1, bookstore: 1, hospital: 1, school: 1, central_station: 1, training: 1, energy: 1, pier: 1 };

  function loadVisited() {
    try {
      var a = JSON.parse(localStorage.getItem(LS) || '[]');
      if (a && a.length) for (var i = 0; i < a.length; i++) HZ.visited[a[i]] = 1;
    } catch (e) { }
  }
  function saveVisited() {
    try {
      var ks = Object.keys(HZ.visited); if (ks.length > 2500) ks = ks.slice(ks.length - 2500);
      localStorage.setItem(LS, JSON.stringify(ks));
    } catch (e) { }
  }
  loadVisited();

  function keyOf(x, z) { return Math.floor(x / HZ.CELL) + '|' + Math.floor(z / HZ.CELL); }
  function cellOfKey(k) { var p = k.split('|'); return { ix: parseInt(p[0], 10), iz: parseInt(p[1], 10) }; }

  // ---------- 全局楼栋索引（按 160m 格分组）+ 地标索引 ----------
  var grid = null, lmGrid = {}, blm = [];
  function buildLandmarks(C) {
    lmGrid = {}; blm = [];
    var dl = C.landmarks || {};
    var eye = { id: 'eye', x: 150, z: 255 };
    var src = {};
    for (var id in MAJOR) if (dl[id] && dl[id].x !== undefined) src[id] = dl[id];
    if (!src.eye) src.eye = eye;
    var blds = C.blds || [];
    for (var key in src) {
      var p = src[key], rr = key === 'eye' ? 42 : (key === 'mall' ? 68 : 46);
      var lm = { id: key, x: p.x, z: p.z, type: key === 'eye' ? 'eye' : (key === 'central_station' ? 'station' : 'hall'), r: rr };
      if (key === 'eye') {
        lm.w = 62; lm.d = 62; lm.h = 318; lm.color = [168, 199, 222];
      } else {
        var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, mh = 0, sx = 0, sz = 0, sn = 0, cr = 0, cg = 0, cb = 0;
        for (var i = 0; i < blds.length; i++) {
          var b = blds[i], dx = b.x - p.x, dz = b.z - p.z;
          if (dx * dx + dz * dz > rr * rr) continue;
          if (Math.abs(dx) < 1 && Math.abs(dz) < 1) continue;
          if (b.x - b.w / 2 < x0) x0 = b.x - b.w / 2; if (b.x + b.w / 2 > x1) x1 = b.x + b.w / 2;
          if (b.z - b.d / 2 < z0) z0 = b.z - b.d / 2; if (b.z + b.d / 2 > z1) z1 = b.z + b.d / 2;
          if (b.h > mh) mh = b.h; sx += b.x; sz += b.z; sn++;
          var pal = PAL[b.style] || PAL.blank; cr += pal[0]; cg += pal[1]; cb += pal[2];
        }
        if (sn && x1 > x0 && z1 > z0) {
          lm.w = Math.min(110, x1 - x0 + 8); lm.d = Math.min(90, z1 - z0 + 8); lm.h = Math.max(10, mh);
          lm.x = (x0 + x1) / 2; lm.z = (z0 + z1) / 2;
          lm.color = [Math.round(cr / sn), Math.round(cg / sn), Math.round(cb / sn)];
        } else {
          lm.w = key === 'central_station' ? 86 : 44; lm.d = key === 'central_station' ? 44 : 32; lm.h = key === 'central_station' ? 22 : 18;
          lm.color = PAL[key === 'school' ? 'school' : key === 'hospital' ? 'hospital' : 'shop'];
        }
      }
      blm.push(lm);
      var k = keyOf(lm.x, lm.z);
      (lmGrid[k] || (lmGrid[k] = [])).push(lm);
    }
  }
  function nearLandmark(x, z) {
    for (var i = 0; i < blm.length; i++) {
      var lm = blm[i], dx = x - lm.x, dz = z - lm.z, rr = lm.type === 'eye' ? 38 : (lm.id === 'mall' ? 44 : 22);
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    return false;
  }
  function buildGrid() {
    var C = XF.world.city;
    if (!C || !C.blds || !C.blds.length) return false;
    grid = {};
    for (var i = 0; i < C.blds.length; i++) {
      var b = C.blds[i];
      var k = keyOf(b.x, b.z);
      (grid[k] || (grid[k] = [])).push(b);
    }
    buildLandmarks(C);
    return true;
  }

  // ---------- 几何缓冲工具 ----------
  function newBuf() { return { pos: [], nor: [], col: [], idx: [] }; }
  function pushBox(buf, x, y0, z, w, h, d, r, g, bl) {
    var pos = buf.pos, nor = buf.nor, col = buf.col, idx = buf.idx;
    var x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y0 + h;
    var S = 0.92, T = 1.18, B = 0.62;
    function face(ax, ay, az, verts, lit) {
      var cr = Math.min(255, Math.round(r * lit)), cg = Math.min(255, Math.round(g * lit)), cb = Math.min(255, Math.round(bl * lit));
      for (var i = 0; i < 4; i++) {
        pos.push(verts[i][0], verts[i][1], verts[i][2]);
        nor.push(ax, ay, az); col.push(cr / 255, cg / 255, cb / 255);
      }
    }
    face(0, 0, 1, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], S);
    face(0, 0, -1, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], S);
    face(1, 0, 0, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], S);
    face(-1, 0, 0, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], S);
    face(0, 1, 0, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], T);
  }
  // 把任意 Three 几何（圆柱/圆环/圆锥）按世界矩阵烘进顶点色缓冲
  function addGeo(buf, geo, mat, r, g, bl, lit) {
    lit = lit === undefined ? 1 : lit;
    var g2 = geo.clone(); if (mat) g2.applyMatrix4(mat);
    var p = g2.attributes.position, n = g2.attributes.normal, base = buf.pos.length / 3;
    var cr = Math.min(255, Math.round(r * lit)) / 255, cg = Math.min(255, Math.round(g * lit)) / 255, cb = Math.min(255, Math.round(bl * lit)) / 255;
    for (var i = 0; i < p.count; i++) {
      buf.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      if (n) buf.nor.push(n.getX(i), n.getY(i), n.getZ(i)); else buf.nor.push(0, 1, 0);
      buf.col.push(cr, cg, cb);
    }
    if (g2.index) { for (var q = 0; q < g2.index.count; q++) buf.idx.push(base + g2.index.getX(q)); }
    else { for (var q2 = 0; q2 < p.count; q2++) buf.idx.push(base + q2); }
    g2.dispose();
  }
  function matAt(x, y, z, rx) {
    var m = new THREE.Matrix4();
    if (rx) m.makeRotationX(rx);
    m.setPosition(x, y, z);
    return m;
  }
  function finishBuf(buf, name, layer) {
    if (!buf.pos.length) return null;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
    geo.setIndex(buf.idx);
    geo.computeBoundingSphere();
    var mat = HZ._mat || (HZ._mat = new THREE.MeshLambertMaterial({
      vertexColors: true, fog: true, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2
    }));
    var m = new THREE.Mesh(geo, mat);
    m.frustumCulled = true; m.matrixAutoUpdate = false; m.updateMatrix();
    m.name = name;
    m.layers.set(layer || 2);
    HZ.scene.add(m);
    return m;
  }

  // ---------- 路面色带 ----------
  function addRoads(buf, cx, cz, minLanes) {
    var roads = (XF.data && XF.data.roads) || [];
    for (var ri = 0; ri < roads.length; ri++) {
      var r = roads[ri];
      if ((r.lanes || 2) < minLanes) continue;
      var hw = (r.hw || 4) + 0.5, x0, x1, z0, z1;
      if (r.dir === 'ew') {
        if (r.pos + hw < cz || r.pos - hw > cz + HZ.CELL) continue;
        x0 = Math.max(r.from, cx); x1 = Math.min(r.to, cx + HZ.CELL);
        z0 = Math.max(r.pos - hw, cz); z1 = Math.min(r.pos + hw, cz + HZ.CELL);
      } else {
        if (r.pos + hw < cx || r.pos - hw > cx + HZ.CELL) continue;
        z0 = Math.max(r.from, cz); z1 = Math.min(r.to, cz + HZ.CELL);
        x0 = Math.max(r.pos - hw, cx); x1 = Math.min(r.pos + hw, cx + HZ.CELL);
      }
      if (x1 - x0 < 2 || z1 - z0 < 1) continue;
      var c3 = buf.pos.length / 3, yr = 0.12;
      buf.pos.push(x0, yr, z1, x1, yr, z1, x1, yr, z0, x0, yr, z0);
      for (var n3 = 0; n3 < 4; n3++) { buf.nor.push(0, 1, 0); buf.col.push(74 / 255, 80 / 255, 90 / 255); }
      buf.idx.push(c3, c3 + 1, c3 + 2, c3, c3 + 2, c3 + 3);
      if ((r.lanes || 2) >= 4) {
        var c4 = buf.pos.length / 3, ym = 0.15;
        if (r.dir === 'ew') { var mz = r.pos; buf.pos.push(x0, ym, mz + 0.55, x1, ym, mz + 0.55, x1, ym, mz - 0.55, x0, ym, mz - 0.55); }
        else { var mx = r.pos; buf.pos.push(mx - 0.55, ym, z1, mx + 0.55, ym, z1, mx + 0.55, ym, z0, mx - 0.55, ym, z0); }
        for (var n4 = 0; n4 < 4; n4++) { buf.nor.push(0, 1, 0); buf.col.push(196 / 255, 188 / 255, 162 / 255); }
        buf.idx.push(c4, c4 + 1, c4 + 2, c4, c4 + 2, c4 + 3);
      }
    }
  }

  // ---------- 楼栋聚合（L2/L3）----------
  function aggregate(list, cx, cz, sub) {
    var cells = {};
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (nearLandmark(b.x, b.z)) continue;
      var k = Math.floor((b.x - cx) / sub) + '|' + Math.floor((b.z - cz) / sub);
      var a = cells[k];
      var w = Math.max(2, b.w), d = Math.max(2, b.d), h = Math.max(3, b.h), area = w * d;
      if (!a) { a = cells[k] = { x0: b.x - w / 2, x1: b.x + w / 2, z0: b.z - d / 2, z1: b.z + d / 2, h: h, ha: area * h, area: area, cr: 0, cg: 0, cb: 0, n: 0 }; }
      else {
        if (b.x - w / 2 < a.x0) a.x0 = b.x - w / 2; if (b.x + w / 2 > a.x1) a.x1 = b.x + w / 2;
        if (b.z - d / 2 < a.z0) a.z0 = b.z - d / 2; if (b.z + d / 2 > a.z1) a.z1 = b.z + d / 2;
        if (h > a.h) a.h = h; a.ha += area * h; a.area += area;
      }
      var pal = PAL[b.style] || PAL.blank;
      a.cr += pal[0] * area; a.cg += pal[1] * area; a.cb += pal[2] * area; a.n++;
    }
    var out = [];
    for (var kk in cells) {
      var q = cells[kk];
      out.push({
        x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, w: Math.max(3, q.x1 - q.x0 + 1.5), d: Math.max(3, q.z1 - q.z0 + 1.5),
        h: Math.max(3, q.ha / q.area), r: q.cr / q.area, g: q.cg / q.area, bl: q.cb / q.area
      });
    }
    return out;
  }
  function cellCube(list, cx, cz) {
    var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, ha = 0, area = 0, cr = 0, cg = 0, cb = 0;
    for (var i = 0; i < list.length; i++) {
      var b = list[i]; if (nearLandmark(b.x, b.z)) continue;
      var w = Math.max(2, b.w), d = Math.max(2, b.d), h = Math.max(3, b.h), ar = w * d, pal = PAL[b.style] || PAL.blank;
      if (b.x - w / 2 < x0) x0 = b.x - w / 2; if (b.x + w / 2 > x1) x1 = b.x + w / 2;
      if (b.z - d / 2 < z0) z0 = b.z - d / 2; if (b.z + d / 2 > z1) z1 = b.z + d / 2;
      ha += ar * h; area += ar; cr += pal[0] * ar; cg += pal[1] * ar; cb += pal[2] * ar;
    }
    if (area <= 0) return null;
    var bw = Math.min(HZ.CELL - 18, x1 - x0 + 10), bd = Math.min(HZ.CELL - 18, z1 - z0 + 10);
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: Math.max(8, bw), d: Math.max(8, bd), h: Math.max(5, ha / area), r: cr / area, g: cg / area, bl: cb / area };
  }

  // ---------- 地标专用轮廓（永不降级成方块）----------
  function buildLandmarkMesh(lm) {
    var buf = newBuf();
    if (lm.type === 'eye') {
      // 方岛之眼：基座裙摆 + 渐细塔身 + 318m 观景圆环 + 尖顶 + 红灯
      addGeo(buf, new THREE.CylinderGeometry(30, 31.5, 2.6, 20), matAt(lm.x, 1.3, lm.z), 198, 206, 214, 1);
      addGeo(buf, new THREE.CylinderGeometry(11.6, 14.8, 5.4, 16), matAt(lm.x, 5.3, lm.z), 192, 207, 219, 1);
      addGeo(buf, new THREE.CylinderGeometry(7.2, 11.2, 286, 14, 1, true), matAt(lm.x, 148, lm.z), 168, 199, 222, 1);
      var ringM = new THREE.Matrix4().makeTranslation(lm.x, 242, lm.z).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
      addGeo(buf, new THREE.TorusGeometry(27, 4.4, 8, 28), ringM, 192, 216, 232, 1);
      addGeo(buf, new THREE.TorusGeometry(27, 3.0, 6, 28), ringM, 52, 114, 150, 0.95);
      addGeo(buf, new THREE.TorusGeometry(31.3, 0.5, 4, 28), ringM, 142, 234, 255, 1);
      addGeo(buf, new THREE.ConeGeometry(5.4, 28, 10), matAt(lm.x, 303, lm.z), 170, 201, 224, 1);
      addGeo(buf, new THREE.SphereGeometry(2.0, 8, 6), matAt(lm.x, 316, lm.z), 255, 104, 104, 1);
    } else {
      var w = Math.max(18, lm.w), d = Math.max(14, lm.d), h = Math.max(8, lm.h), c = lm.color;
      var y = 0;
      pushBox(buf, lm.x, 0, lm.z, w * 1.1, 2.4, d * 1.1, c[0] * 0.86, c[1] * 0.86, c[2] * 0.86);
      y = 2.4;
      pushBox(buf, lm.x, y, lm.z, w, h, d, c[0], c[1], c[2]);
      // 立面腰线（避免远景只是一块死板大盒）
      pushBox(buf, lm.x, y + h * 0.32, lm.z, w * 1.015, Math.max(0.8, h * 0.05), d * 1.015, c[0] * 0.62, c[1] * 0.62, c[2] * 0.72);
      pushBox(buf, lm.x, y + h * 0.68, lm.z, w * 1.02, Math.max(0.8, h * 0.045), d * 1.02, c[0] * 0.66, c[1] * 0.66, c[2] * 0.76);
      // 屋顶 + 中央采光顶/设备塔
      pushBox(buf, lm.x, y + h, lm.z, w * 1.03, Math.max(1.2, h * 0.05), d * 1.03, ROOF[0], ROOF[1], ROOF[2]);
      pushBox(buf, lm.x, y + h + Math.max(1.2, h * 0.05), lm.z, w * 0.42, Math.max(2.5, h * 0.22), d * 0.42, c[0] * 0.82, c[1] * 0.86, c[2] * 0.92);
      if (lm.type === 'station') {
        pushBox(buf, lm.x - w * 0.28, y + h, lm.z, w * 0.14, h * 0.42, d * 0.5, c[0] * 0.82, c[1] * 0.84, c[2] * 0.9);
        pushBox(buf, lm.x + w * 0.28, y + h, lm.z, w * 0.14, h * 0.42, d * 0.5, c[0] * 0.82, c[1] * 0.84, c[2] * 0.9);
        pushBox(buf, lm.x, y + h * 0.45, lm.z + d * 0.505, w * 0.5, h * 0.16, 0.7, 110, 168, 198);
      } else if (lm.type === 'hall') {
        pushBox(buf, lm.x, y + h * 0.38, lm.z + d * 0.505, w * 0.62, h * 0.2, 0.7, 76, 136, 168);
        pushBox(buf, lm.x, y + h, lm.z + d * 0.30, w * 0.16, h * 0.5, d * 0.12, c[0] * 0.7, c[1] * 0.74, c[2] * 0.82);
      }
    }
    var mesh = finishBuf(buf, 'hz_landmark_' + lm.id, 2);
    if (mesh) { mesh.userData.isLandmark = 1; mesh.userData.lx = lm.x; mesh.userData.lz = lm.z; mesh.userData.lid = lm.id; }
    return mesh;
  }

  // ---------- 每格 4 档 LOD 几何 ----------
  function ensureCell(k) {
    if (HZ.cells[k]) return HZ.cells[k];
    if (!grid) return null;
    var list = grid[k] || [], lms = lmGrid[k] || [];
    var p = cellOfKey(k), cx = p.ix * HZ.CELL, cz = p.iz * HZ.CELL;
    var rec = { tiers: [null, null, null, null, null], lms: [], cx: cx + HZ.CELL / 2, cz: cz + HZ.CELL / 2, n: list.length, built: true };
    if (list.length) {
      var c0 = HZ.CELL * 0.5;
      // T1（350–1000m）：逐栋完整轮廓，纯色无贴图——楼体 + 底座裙楼 + 退台/腰线 + 屋顶 + 屋顶设备 + 路网
      var b1 = newBuf();
      for (var i = 0; i < list.length; i++) {
        var b = list[i]; if (nearLandmark(b.x, b.z)) continue;
        var pal = PAL[b.style] || PAL.blank, w = Math.max(2, b.w), h = Math.max(3, b.h), d = Math.max(2, b.d);
        pushBox(b1, b.x, 0, b.z, w, h, d, pal[0], pal[1], pal[2]);
        pushBox(b1, b.x, 0, b.z, w * 1.045, Math.min(3.2, h * 0.2), d * 1.045, pal[0] * 0.78, pal[1] * 0.78, pal[2] * 0.82);
        if (h > 11) pushBox(b1, b.x, h * 0.5, b.z, w * 1.008, Math.max(0.5, h * 0.025), d * 1.008, pal[0] * 0.82, pal[1] * 0.86, pal[2] * 0.92);
        pushBox(b1, b.x, h, b.z, w * 0.94, Math.max(0.55, h * 0.045 + 0.6), d * 0.94, ROOF[0], ROOF[1], ROOF[2]);
        if (h > 8) pushBox(b1, b.x + w * 0.16, h + Math.max(0.55, h * 0.045 + 0.6), b.z - d * 0.1, w * 0.26, Math.max(1.0, h * 0.04), d * 0.28, pal[0] * 0.72, pal[1] * 0.76, pal[2] * 0.82);
        // 高层退台（只做轮廓剪影，不加材质/假窗）
        if (h > 42) pushBox(b1, b.x, h * 0.72, b.z, w * 0.72, h * 0.28, d * 0.72, pal[0] * 0.96, pal[1] * 0.97, pal[2] * 0.99);
      }
      addRoads(b1, cx, cz, 2);
      rec.tiers[1] = finishBuf(b1, 'hz_cell_l1', 2);
      // T2（1000–1800m）：80m 子块聚合，每格最多 4 个纯色立方体，不画路
      var b2 = newBuf(), ag2 = aggregate(list, cx, cz, 80);
      for (var a2 = 0; a2 < ag2.length; a2++) { var q2 = ag2[a2]; pushBox(b2, q2.x, 0, q2.z, q2.w, q2.h, q2.d, q2.r, q2.g, q2.bl); }
      rec.tiers[2] = finishBuf(b2, 'hz_cell_l2', 2);
      // T3（1800m+）：整格 1 个纯色大立方体
      var b3 = newBuf(), cb = cellCube(list, cx, cz);
      if (cb) { pushBox(b3, cb.x, 0, cb.z, cb.w, cb.h, cb.d, cb.r, cb.g, cb.bl); rec.tiers[3] = finishBuf(b3, 'hz_cell_l3', 2); }
      rec.tiers[4] = null;
      HZ._count++;
    }
    for (var li = 0; li < lms.length; li++) {
      // 方岛之眼不使用远景替身：主场景的真 3D 塔体恒显，避免远近切换时与代理重叠闪烁
      if (lms[li].id === 'eye') continue;
      var mm = buildLandmarkMesh(lms[li]);
      if (mm) { rec.lms.push(mm); HZ._count++; }
    }
    HZ.cells[k] = rec;
    return rec;
  }

  function initScene() {
    if (HZ.scene) return;
    HZ.scene = new THREE.Scene();
    HZ.cam = new THREE.PerspectiveCamera(62, 16 / 9, 0.5, 4800);
    HZ.cam.layers.set(2);
    HZ._fog = new THREE.FogExp2(0xcfe4f5, 0.0008);
    HZ.scene.fog = HZ._fog;
    HZ._hemi = new THREE.HemisphereLight(0xd8e8ff, 0x6a7480, 0.9);
    HZ._sun = new THREE.DirectionalLight(0xfff2d6, 1.0);
    HZ._sun.position.set(0.5, 0.8, 0.3).multiplyScalar(100);
    HZ.scene.add(HZ._hemi); HZ.scene.add(HZ._sun);
    HZ.scene.traverse(function (o) { o.layers && o.layers.set(2); });
    HZ._mat && HZ._mat.layers && HZ._mat.layers.set(2);
  }
  // 必须在脚本加载时就把更新函数挂进主循环：之前写在 initScene 里，
  // 而 initScene 又要等 update 被调用才会执行 → 死循环，导致遥远地平线从未自动运行。
  (function () {
    var E0 = XF.engine;
    if (E0 && E0.register) E0.register(function (dt) { HZ.update(dt); });
  })();

  function tierFor(d) {
    if (d < 1000) return 1;
    if (d < 1800) return 2;
    return 3;
  }
  function distToCell(px, cx, pz, cz) {
    var nx = Math.max(cx - HZ.CELL / 2, Math.min(px, cx + HZ.CELL / 2));
    var nz = Math.max(cz - HZ.CELL / 2, Math.min(pz, cz + HZ.CELL / 2));
    return Math.hypot(px - nx, pz - nz);
  }

  HZ.update = function (dt) {
    var E = XF.engine, P = XF.player;
    if (!E || !P || !E.scene) return;
    if (!HZ.scene) initScene();
    if (!grid) { if (!buildGrid()) return; }
    HZ._t += dt || 0.016;
    var tick = 0.22;
    if (HZ._t < tick) return;
    HZ._t = 0;
    // 1) 记录玩家当前所在格及周围 1 圈（当前能看到的范围都算"逛过"）
    var cx = Math.floor(P.x / HZ.CELL), cz = Math.floor(P.z / HZ.CELL), dirty = false;
    for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) {
      var k2 = (cx + dx) + '|' + (cz + dz);
      if (!HZ.visited[k2]) { HZ.visited[k2] = 1; dirty = true; }
      if (!HZ.cells[k2] && (grid[k2] || lmGrid[k2])) ensureCell(k2);
    }
    if (dirty && (HZ._saveT += tick) > 3) { HZ._saveT = 0; saveVisited(); }
    // 2) 视距：350m 内主场景正常画质；350–1000m 同轮廓纯色；1000–1800m 立方体块；1800m+ 整格立方体；地标永不简化
    var stE = E.settings || {};
    var onHz = stE.horizon !== false;
    var vd = stE.viewDist || 720;
    var near = onHz ? 350 : 0;
    var far = onHz ? Math.max(1600, stE.horizonDist || Math.min(4600, Math.max(2600, vd * 4.8))) : 0;
    HZ.near = near; HZ.far = far; HZ.on = onHz;
    var outdoor = E.activeScene === E.scene && P.y < 160 && onHz;
    if (!onHz) {
      // 关闭遥远地平线：隐藏所有远景代理，主场景细模由 culling 按视距全量显示
      for (var kOff in HZ.cells) {
        var cO = HZ.cells[kOff];
        for (var tO = 1; tO <= 4; tO++) if (cO.tiers[tO] && cO.tiers[tO].visible) cO.tiers[tO].visible = false;
        for (var lO = 0; lO < cO.lms.length; lO++) if (cO.lms[lO].visible) cO.lms[lO].visible = false;
      }
      var eyeOff = XF.world && XF.world.transit && XF.world.transit.eye;
      if (eyeOff && !eyeOff.visible) eyeOff.visible = true;
      HZ._syncEyeCam();
      HZ._tierCounts = { 1: 0, 2: 0, 3: 0, lm: 0 };
      return;
    }
    // 2b) 视距内的远格自动补建（不再只建「逛过的格」——否则新开局 350m 外一片空白）；
    //     每 tick 最多 24 格，几秒内把视距内的远景天際线铺满；地标格单独也建。
    if (outdoor) {
      var made = 0;
      function tryCell(kv) {
        if (made >= 8 || HZ.cells[kv]) return;
        var cp = cellOfKey(kv), mx = cp.ix * HZ.CELL + HZ.CELL / 2, mz = cp.iz * HZ.CELL + HZ.CELL / 2;
        if (Math.hypot(P.x - mx, P.z - mz) < far + 320) { ensureCell(kv); made++; }
      }
      for (var kg in grid) tryCell(kg);
      for (var kl in lmGrid) tryCell(kl);
    }
    // 3) 每格按距离只显示当前档位
    var cnt = { 1: 0, 2: 0, 3: 0, 4: 0, lm: 0 };
    for (var k in HZ.cells) {
      var c = HZ.cells[k];
      var d = distToCell(P.x, c.cx, P.z, c.cz);
      c.d = d;
      var show = outdoor && d > near && d < far;
      var want = show ? tierFor(d) : 0;
      c.want = want;
      for (var t = 1; t <= 4; t++) {
        var tm = c.tiers[t];
        if (tm) { var vis = (t === want); if (tm.visible !== vis) tm.visible = vis; if (vis) cnt[t]++; }
      }
      for (var li = 0; li < c.lms.length; li++) {
        var lm = c.lms[li], lx = lm.userData.lx, lz = lm.userData.lz;
        var ld = Math.hypot(P.x - lx, P.z - lz);
        var lv = outdoor && ld > near * 1.02 && ld < far + 120;
        if (lm.visible !== lv) lm.visible = lv;
        if (lv) cnt.lm++;
      }
    }
    HZ._tierCounts = cnt;
    // 3b) 方岛之眼主体：任何时候都显示主场景的真 3D 塔体，不再切换成远景替身
    var eyeG = XF.world && XF.world.transit && XF.world.transit.eye;
    if (eyeG) {
      HZ._eye = eyeG;
      if (!eyeG.visible) eyeG.visible = true;
    }
    // 4) 相机/天色/雾同步（裁剪面也必须与主相机一致，否则共享深度时会产生远距闪烁）
    var cam = E.camera, hz = HZ.cam;
    hz.position.copy(cam.position);
    hz.quaternion.copy(cam.quaternion);
    if (hz.near !== cam.near) hz.near = cam.near;
    if (hz.far !== cam.far) hz.far = cam.far;
    if (hz.fov !== cam.fov || Math.abs(hz.aspect - cam.aspect) > 0.001 || hz._projDirty) {
      hz.fov = cam.fov; hz.aspect = cam.aspect; hz._projDirty = false; hz.updateProjectionMatrix();
    }
    var S = XF.sky, st = S && S.state;
    if (st) {
      HZ._fog.color.copy(st.fogColor || st.horizonColor);
      HZ._fog.density = (st.fogDensity || 0.002) * 0.42;
      HZ._hemi.color.copy(st.topColor || HZ._hemi.color);
      HZ._hemi.intensity = 0.85;
      HZ._sun.color.copy(st.sunColor || HZ._sun.color);
      HZ._sun.intensity = Math.max(0.15, st.sunIntensity || 0.8);
    }
  };

  HZ._syncEyeCam = function () {
    var cam = XF.engine && XF.engine.camera, hz = HZ.cam;
    if (!cam || !hz) return;
    if (hz.near !== cam.near) { hz.near = cam.near; hz._projDirty = true; }
    if (hz.far !== cam.far) { hz.far = cam.far; hz._projDirty = true; }
    if (hz._projDirty) { hz.updateProjectionMatrix(); hz._projDirty = false; }
  };

  HZ.render = function (r) {
    if (!HZ.scene || !HZ.cam || HZ.on === false) return false;
    var E = XF.engine, P = XF.player;
    if (!E || E.activeScene !== E.scene || !P || P.y >= 160) return false;
    var any = false;
    for (var k in HZ.cells) {
      var c = HZ.cells[k];
      if (c.want && c.tiers[c.want] && c.tiers[c.want].visible) { any = true; break; }
      for (var li = 0; li < c.lms.length; li++) if (c.lms[li].visible) { any = true; break; }
      if (any) break;
    }
    if (!any) return false;
    var ac = r.autoClear; r.autoClear = false;
    try { r.render(HZ.scene, HZ.cam); } catch (e) { }
    r.autoClear = ac;
    return true;
  };

  HZ.addBoxes = function (region, boxes) { /* 预留外部区域 */ };

  HZ.stats = function () {
    return {
      visited: Object.keys(HZ.visited).length, cells: Object.keys(HZ.cells).length, meshes: HZ._count,
      near: HZ.near, far: Math.round(HZ.far), tiers: HZ._tierCounts || null, lms: blm.length
    };
  };
  (function boot() {
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var E = XF.engine, C = XF.world && XF.world.city;
      if (E && E.running && E.scene && C && C.blds && C.blds.length) { clearInterval(timer); initScene(); }
      else if (tries > 1200) clearInterval(timer);
    }, 500);
  })();
  HZ.reset = function () { try { localStorage.removeItem(LS); HZ.visited = {}; } catch (e) { } };
})();