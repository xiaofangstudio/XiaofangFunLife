/* 小方趣生活 · 静态合批优化（optimize.js）
 * 问题：整个世界 2.8 万个 Mesh、1 万个独立材质、8000 个投影体 —— 每帧上千 draw call + 2.8 万次遍历，
 *       显卡再好也会被 CPU 提交拖住。
 * 做法：世界搭好、跑过几帧后：
 *   1) 给所有 Mesh 的世界矩阵拍快照，0.7 秒后再拍一张；两张不一致 = 会动的（电梯/扶梯/门/车），跳过。
 *   2) 角色 / 车辆 / 宠物按注册表整棵排除，绝不合并。
 *   3) 静止物体按「房间级锚点 + 材质签名」合并成一个 BufferGeometry（世界变换烘进顶点），
 *      合并体挂回原锚点 —— 房间的显隐、室内的进出照旧生效。
 * 效果：draw call 与材质数大幅下降，阴影投射体同步减少。
 * 关闭方式：URL 加 ?nomerge=1
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};
  var U = XF.util;
  var O = { stats: null, done: false };
  XF.core.optimize = O;

  // 只处理这些顶层分组
  var ROOTS = {
    interiors: 1, kangdao: 1, skycity: 1, skyset: 1, home_lot: 1, story_places: 1,
    r23_mall: 1, westCoastDetail: 1, city: 1, mall: 1, mallb: 1, scifi: 1, deco: 1, waterplay: 1, rental: 1, civic: 1, modern_plus: 1
  };
  var DYN = /(bus|train|carriage|npc|actor|door|lift|elev|escalat|anim|ride|kart|player|fang|cat_|balloon|ferris|wheel|wind|flag|water|rain|snow|sprite)/i;

  function matSig(m) {
    if (!m || m.isShaderMaterial || m.isRawShaderMaterial || m.isSpriteMaterial) return null;
    if (m.userData && m.userData.noMerge) return null;
    var s = m.type + '|' + (m.map ? m.map.uuid : '') + '|' + (m.alphaMap ? m.alphaMap.uuid : '');
    if (m.color) s += '|' + m.color.getHexString();
    s += '|r' + (m.roughness === undefined ? 'x' : m.roughness) + '|m' + (m.metalness === undefined ? 'x' : m.metalness);
    if (m.emissive) s += '|e' + m.emissive.getHexString() + '|ei' + (m.emissiveIntensity === undefined ? 1 : m.emissiveIntensity);
    s += '|t' + (m.transparent ? 1 : 0) + '|o' + (m.opacity === undefined ? 1 : m.opacity) + '|s' + (m.side === undefined ? 0 : m.side) + '|v' + (m.vertexColors ? 1 : 0);
    if (m.toneMapped === false) s += '|nt';
    if (m.depthWrite === false) s += '|dw';
    return s;
  }

  function topRoot(o, scene) {
    var p = o;
    while (p && p.parent && p.parent !== scene) p = p.parent;
    return (p && p.parent === scene) ? p : null;
  }

  function sameM(a, b) {
    var e = a.elements, f = b.elements;
    for (var i = 0; i < 16; i++) if (Math.abs(e[i] - f[i]) > 0.0004) return false;
    return true;
  }

  // 角色 / 车辆 / 宠物的根节点集合
  function dynRoots() {
    var s = new Set();
    try { ((XF.actors && XF.actors.npc && XF.actors.npc.all) || []).forEach(function (r) { if (r.group) s.add(r.group); }); } catch (e) { }
    try { ((XF.world.traffic && XF.world.traffic.cars) || []).forEach(function (c) { if (c.mesh) s.add(c.mesh); }); } catch (e) { }
    try {
      var C = XF.actors && XF.actors.cat;
      if (C) { (C.all || []).forEach(function (r) { if (r.group) s.add(r.group); }); }
    } catch (e) { }
    try { if (XF.player && XF.player.group) s.add(XF.player.group); } catch (e) { }
    return s;
  }

  // R32：巨型单体切块。city.js 把全城按材质各烘成一个超巨 mesh（city_railMetal 96 万 tri、
  // city_trim 44 万、terrain 40 万……），直接挂 scene 顶层——包围球上千，视锥剔除永远失效，
  // 站在站前广场也要整城全量绘制（实测 32 个 20 万顶点以上单体 ≈ 767 万 tri/帧）。
  // 处理：按三角形重心落 256m 网格分块重排索引，替换原 mesh——远处整块剔除，draw 略升 tris 大降。
  // 注意：不能用 DYN 正则——里面的 'rain' 会误杀 'terrain'（te-rrain），这里只挡真正会动的头缀。
  var DYN_HEAD = /^(bus|train|carriage|npc|actor|door|lift|elev|escalat|anim|ride|kart|player|cat_|balloon|ferris|wheel|wind|flag|water|snow|sprite)/i;
  function splitMono(m, CELL) {
    var g = m.geometry;
    var pos = g.attributes.position;
    var idx = g.index;
    var triN = idx ? (idx.count / 3 | 0) : (pos.count / 3 | 0);
    // 世界变换烘进顶点（挂回原 parent，局部恒等矩阵）
    var rel = new THREE.Matrix4().copy(m.parent.matrixWorld).invert().multiply(m.matrixWorld);
    var buckets = new Map();
    var a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), cen = new THREE.Vector3();
    for (var t = 0; t < triN; t++) {
      var i0, i1, i2;
      if (idx) { i0 = idx.getX(t * 3); i1 = idx.getX(t * 3 + 1); i2 = idx.getX(t * 3 + 2); }
      else { i0 = t * 3; i1 = t * 3 + 1; i2 = t * 3 + 2; }
      a.fromBufferAttribute(pos, i0).applyMatrix4(rel);
      b.fromBufferAttribute(pos, i1).applyMatrix4(rel);
      c.fromBufferAttribute(pos, i2).applyMatrix4(rel);
      cen.copy(a).add(b).add(c).multiplyScalar(1 / 3);
      var key = Math.floor(cen.x / CELL) + '|' + Math.floor(cen.z / CELL);
      var arr = buckets.get(key);
      if (!arr) { arr = []; buckets.set(key, arr); }
      arr.push(i0, i1, i2);
    }
    var made = 0;
    buckets.forEach(function (tris) {
      if (tris.length < 3 * (O.lowSpec ? 36 : 120)) return;      // 碎块不值一个 draw call
      var used = new Set();
      for (var q = 0; q < tris.length; q++) used.add(tris[q]);
      var remap = new Map(), n = 0;
      used.forEach(function (v) { remap.set(v, n++); });
      var ng = new THREE.BufferGeometry();
      for (var name in g.attributes) {
        var src = g.attributes[name];
        var dst = new src.array.constructor(n * src.itemSize);
        used.forEach(function (v) {
          var w = remap.get(v) * src.itemSize, s0 = v * src.itemSize;
          for (var k = 0; k < src.itemSize; k++) dst[w + k] = src.array[s0 + k];
        });
        ng.setAttribute(name, new THREE.BufferAttribute(dst, src.itemSize));
      }
      var nidx = new (n > 65535 ? Uint32Array : Uint16Array)(tris.length);
      for (var q2 = 0; q2 < tris.length; q2++) nidx[q2] = remap.get(tris[q2]);
      ng.setIndex(new THREE.BufferAttribute(nidx, 1));
      var mm = new THREE.Mesh(ng, m.material);
      mm.name = 'mono_chunk';
      mm.userData.monoChunk = 1;
      mm.userData.srcName = m.name || '';
      mm.userData.cityMain = /^city_/.test(m.name || '');
      mm.matrixAutoUpdate = false; mm.updateMatrix();
      mm.castShadow = m.castShadow; mm.receiveShadow = m.receiveShadow;
      mm.renderOrder = m.renderOrder;
      m.parent.add(mm);
      made++;
    });
    if (made) {
      // R32：原单体的几何体必须显式释放——Mesh 移出场景后属性数组仍被闭包/快照引用，
      // WebGL 端缓冲更是只有 dispose() 才回收（实测不释放 JS heap 多吃 4GB+）。
      try { m.geometry.dispose(); } catch (eD) { }
      m.parent.remove(m);
    }
    return made;
  }
  O.splitMono = splitMono;

  O.run = function () {
    if (O.done) return;
    var E = XF.engine, scene = E && E.scene;
    if (!scene) return;
    O.done = true;
    var t0 = performance.now();
    // R35：无 GPU（软件渲染）/ 移动端：更激进地切块与合批，CPU 光栅最怕大单体与海量 draw call
    var _pr = (E && E.profile) || {};
    var LOW = !!(_pr.software || _pr.mobile);
    O.lowSpec = LOW;
    scene.updateMatrixWorld(true);
    var snap = new Map(), list = [];
    scene.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
      if (o.userData && o.userData.noMerge) return; // R44：可开关门扇等会动的网格禁止进静态合批
      if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      snap.set(o, o.matrixWorld.clone());
      list.push(o);
    });

    setTimeout(function () {
      try {
        scene.updateMatrixWorld(true);
        var dyn = dynRoots(), dyncount = 0;
        function inDyn(o) { var p = o; while (p) { if (dyn.has(p)) return true; p = p.parent; } return false; }

        // 第零遍：巨型单体切块（city_* 单体直接挂 scene，合批白名单够不着它们，必须先行处理）
        var splitMade = 0;
        for (var s0 = 0; s0 < list.length; s0++) {
          var sm = list[s0];
          if (!sm.parent) continue;
          if (sm.userData && sm.userData.noMerge) continue;
          if (inDyn(sm) || sm.isSkinnedMesh || sm.isInstancedMesh) continue;
          if (sm.name && DYN_HEAD.test(sm.name)) continue;
          // R40：海面是相机跟随的极坐标着色器网格，绝不能被静态切块/移出场景
          if (sm.name === 'ocean' || (sm.material && (sm.material.isShaderMaterial || sm.material.isRawShaderMaterial))) continue;
          if (sm.material && sm.material.userData && sm.material.userData.noMerge) continue;
          if (!sm.geometry || !sm.geometry.attributes.position) continue;
          var gBS = sm.geometry.boundingSphere;
          if (!gBS) { try { sm.geometry.computeBoundingSphere(); gBS = sm.geometry.boundingSphere; } catch (eB) { continue; } }
          var triCnt = sm.geometry.index ? sm.geometry.index.count / 3 : sm.geometry.attributes.position.count / 3;
          // R32b：门槛从 12 万 tri 降到 2.5 万——管道/绿篱/店门/晾晒布这些「半径上千但三角形不多」的
          // 单体同样永远在视锥内整城绘制（单个 3-9 万 tri，合计 70 万+）
          // R35：低配阈值降为 8 千 tri / 半径 120m，块大小 192m，碎块合并门槛同步放低
          if (LOW ? (triCnt < 8000 || gBS.radius < 120) : (triCnt < 25000 || gBS.radius < 350)) continue;   // 只动真正的巨型单体
          try { splitMade += splitMono(sm, LOW ? 192 : 384); } catch (eS) { }
        }
        // 被切块替换的原单体 parent 已置空，下面遍历 list 时自动跳过；chunk mesh 不进 list、不参与合批
        // 第一遍：找出每个「房间锚点」下的 Mesh 数，太小的不动
        var anchorN = new Map(), anchors = new Map();
        for (var i = 0; i < list.length; i++) {
          var o = list[i];
          if (!o.parent) continue;
          if (o.userData && o.userData.noMerge) continue;
          var root = topRoot(o, scene);
          if (!root || !(ROOTS[root.name] || /^seaport_/.test(root.name))) continue;
          var an = o, ap = o.parent;
          while (ap && ap !== root) { an = ap; ap = ap.parent; }
          // R82：直接挂在顶层分组下的网格（r23_mall 248 个 / waterplay 263 个 / home_lot 158 个）
          // 以前把网格自己当锚点 → anchorN=1 < 12 整批漏合。它们的显隐本来就跟着顶层分组走，锚点=顶层分组即可
          if (o.parent === root) an = root;
          anchors.set(o, an);
          anchorN.set(an, (anchorN.get(an) || 0) + 1);
        }

        // 第二遍：分组合并
        // R32：必须按空间分块！整片合一个 mesh 会废掉视锥剔除（boundingSphere 巨大永远在视野内，
        // 实测 tris 88 万→767 万、核显 fps 反降）。256m 网格分块：块外整体剔除，draw 与 tris 两头都低。
        var CELL = LOW ? 192 : 256;
        var groups = new Map(), dynSkip = 0;
        for (var j = 0; j < list.length; j++) {
          var m2 = list[j];
          if (!m2.parent) continue;
          if (m2.userData && m2.userData.noMerge) continue;
          var an2 = anchors.get(m2);
          if (!an2) continue;
          if ((anchorN.get(an2) || 0) < (LOW ? 8 : 12)) continue;         // 小组件容器（道具/NPC）不动
          if (inDyn(m2)) { dynSkip++; continue; }
          var before = snap.get(m2);
          if (before && !sameM(before, m2.matrixWorld)) { dyncount++; continue; }
          if (m2.name && DYN.test(m2.name)) { dyncount++; continue; }
          var pn = m2.parent.name || '';
          // R82：waterplay 是静态合批白名单根分组，名字里含 'water' 会被 DYN 误判成动态组整批跳过
          if (pn && pn !== 'waterplay' && DYN.test(pn)) { dyncount++; continue; }
          var mm = m2.material;
          if (!mm || Array.isArray(mm)) continue;
          var sig = matSig(mm);
          if (!sig) continue;
          var wE = m2.matrixWorld.elements;
          var ck = Math.floor(wE[12] / CELL) + '|' + Math.floor(wE[14] / CELL);
          var key = an2.uuid + '|' + sig + '|' + ck;
          var g = groups.get(key);
          if (!g) { g = { an: an2, mat: mm, geos: [], meshes: [], cast: false, recv: false }; groups.set(key, g); }
          var geo = m2.geometry.clone();
          var rel = new THREE.Matrix4().copy(an2.matrixWorld).invert().multiply(m2.matrixWorld);
          geo.applyMatrix4(rel);
          g.geos.push(geo);
          g.meshes.push(m2);
          g.cast = g.cast || !!m2.castShadow;
          g.recv = g.recv || !!m2.receiveShadow;
        }

        var made = 0, killed = 0;
        groups.forEach(function (g) {
          if (g.geos.length < 2) { for (var q = 0; q < g.geos.length; q++) g.geos[q].dispose(); return; }
          var merged = null;
          try { merged = U.mergeGeoms(g.geos); } catch (e) { merged = null; }
          if (!merged || !merged.attributes.position || merged.attributes.position.count < 3) {
            for (var q2 = 0; q2 < g.geos.length; q2++) g.geos[q2].dispose();
            return;
          }
          var mesh = new THREE.Mesh(merged, g.mat);
          mesh.castShadow = g.cast; mesh.receiveShadow = g.recv;
          mesh.matrixAutoUpdate = false; mesh.updateMatrix();
          mesh.name = 'merged';
          g.an.add(mesh);
          for (var k = 0; k < g.meshes.length; k++) {
            var c = g.meshes[k];
            if (c.parent) { c.parent.remove(c); killed++; }
            try { if (c.geometry) c.geometry.dispose(); } catch (eD2) { }   // R32：不释放会滞留 WebGL 缓冲
          }
          for (var q3 = 0; q3 < g.geos.length; q3++) g.geos[q3].dispose();
          made++;
        });

        var meshN = 0, matN = {};
        scene.traverse(function (x) { if (x.isMesh) { meshN++; if (x.material && x.material.uuid) matN[x.material.uuid] = 1; } });
        O.stats = {
          before: list.length, split: splitMade, merged: made, removed: killed, dyn: dyncount, dynSkip: dynSkip,
          meshes: meshN, mats: Object.keys(matN).length, ms: Math.round(performance.now() - t0)
        };
        try { console.log('[optimize]', JSON.stringify(O.stats)); } catch (e) { }
      } catch (eAll) { try { console.warn('[optimize] skip:', eAll); } catch (e2) { } }
    }, 700);
  };

  (function arm() {
    if (/[?&]nomerge=1/.test(location.search)) return;
    var t = 0, timer = setInterval(function () {
      t += 400;
      var E = XF.engine, W = XF.world || {};
      var built = W.city && W.city.ready && W.interiors && W.interiors.list && Object.keys(W.interiors.list).length >= 10 &&
        W.traffic && (W.traffic.cars || []).length > 10;
      if (E && E.running && E._frame > 2 && built) { clearInterval(timer); setTimeout(O.run, 250); }
      else if (t > 240000) clearInterval(timer);
    }, 400);
  })();
})();
