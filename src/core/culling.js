/* 小方趣生活 · R38 视距分级 + 遮挡剔除（culling.js）
 * 1) 主城 LOD 分界：100m 内保留主场景细模 city_* 分块；100m 外的分块隐藏，交给 horizon.js 的多档 LOD（100–300/300–600/600–1000/1000+）。
 * 2) 遮挡剔除：从相机向待测模型的世界包围盒采样点（中心 + 8 角 + 6 面心）发射线段，
 *    对 9 千栋楼宇的 AABB 空间网格做精确线段求交；若所有采样点都被别的建筑挡住，则本帧不渲染该模型。
 *    自身所在建筑的 AABB 与待测模型包围盒重叠时会被排除，避免"自己挡住自己"。
 *    只处理静态物体（合批后的 merged / 实景楼宇 / 道具），角色、车辆、门、水、天空等动态件一律跳过。
 *    每 0.3s 抽样最近的一批静态模型（按距离优先），成本可控；回到室内自动全部恢复。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};
  var CU = {
    enabled: true, occ: true, mainCut: 100, ready: false,
    chunks: [], cands: [], occList: null, buckets: null, OCELL: 96,
    _t: 0, _stamp: 0, _stats: { chunks: 0, hidChunks: 0, cands: 0, hidCands: 0, tested: 0 }
  };
  XF.core.culling = CU;
  CU.cutFor = function () { return 100; };

  var SKIP_NAME = /^(sky|skydome|skybox|cloud|clouds|sun|moon|ocean|sea|water|terrain|ground|worldGround|rain|snow|hz_|hzcell|player|npc|actor|cat|bus|train|car|carriage|door|lift|elev|escalat|anim|ride|kart|balloon|ferris|wheel|wind|flag|sprite|fx|godray|mist)/i;
  var SKIP_RE = /(npc|actor|door|lift|elev|escalat|ferris|wheel|balloon|carriage|sprite|skybox|skydome)/i;

  function mat4Box(geo, mw) {
    if (!geo.boundingBox) { try { geo.computeBoundingBox(); } catch (e) { return null; } }
    if (!geo.boundingBox) return null;
    var b = geo.boundingBox, mn = new THREE.Vector3(b.min.x, b.min.y, b.min.z), mx = new THREE.Vector3(b.max.x, b.max.y, b.max.z);
    var out = new THREE.Box3();
    var v = new THREE.Vector3();
    for (var i = 0; i < 8; i++) {
      v.set(i & 1 ? mx.x : mn.x, i & 2 ? mx.y : mn.y, i & 4 ? mx.z : mn.z).applyMatrix4(mw);
      out.expandByPoint(v);
    }
    return out;
  }
  function makeCand(o, box) {
    var c = {
      m: o, minx: box.min.x, maxx: box.max.x, miny: box.min.y, maxy: box.max.y, minz: box.min.z, maxz: box.max.z,
      hidden: false, baseVis: o.visible, skip: false, d: 0, pts: null
    };
    var cx = (c.minx + c.maxx) / 2, cy = (c.miny + c.maxy) / 2, cz = (c.minz + c.maxz) / 2;
    var p = [cx, cy, cz];
    for (var ix = 0; ix < 2; ix++) for (var iy = 0; iy < 2; iy++) for (var iz = 0; iz < 2; iz++) {
      p.push(ix ? c.maxx : c.minx, iy ? c.maxy : c.miny, iz ? c.maxz : c.minz);
    }
    p.push(cx, c.maxy, cz, cx, c.miny, cz, c.minx, cy, cz, c.maxx, cy, cz, cx, cy, c.minz, cx, cy, c.maxz);
    c.pts = p;
    return c;
  }

  // ---------- 建筑遮挡体网格 ----------
  function buildOccluders() {
    var C = XF.world && XF.world.city;
    if (!C || !C.blds) return false;
    var OCELL = CU.OCELL, buckets = new Map(), list = [];
    function addBox(x0, x1, y0, y1, z0, z1) {
      var o = { x0: x0, x1: x1, y0: y0, y1: y1, z0: z0, z1: z1, stamp: 0 };
      var id = list.length; list.push(o);
      var ix0 = Math.floor(x0 / OCELL), ix1 = Math.floor(x1 / OCELL), iz0 = Math.floor(z0 / OCELL), iz1 = Math.floor(z1 / OCELL);
      for (var ix = ix0; ix <= ix1; ix++) for (var iz = iz0; iz <= iz1; iz++) {
        var k = ix + '|' + iz, arr = buckets.get(k);
        if (!arr) { arr = []; buckets.set(k, arr); }
        arr.push(o);
      }
    }
    for (var i = 0; i < C.blds.length; i++) {
      var b = C.blds[i]; if (!b || b.w < 1.2 || b.d < 1.2 || b.h < 1.5) continue;
      addBox(b.x - b.w / 2 - 0.35, b.x + b.w / 2 + 0.35, 0.25, b.h + 0.8, b.z - b.d / 2 - 0.35, b.z + b.d / 2 + 0.35);
    }
    // 方岛之眼塔基/塔身也作为遮挡体
    addBox(121, 179, 0.25, 300, 226, 284);
    CU.occList = list; CU.buckets = buckets; CU._occCount = list.length;
    return true;
  }

  function rayBox(ox, oy, oz, dx, dy, dz, o) {
    if (ox > o.x0 && ox < o.x1 && oy > o.y0 && oy < o.y1 && oz > o.z0 && oz < o.z1) return -1; // 相机在盒内（室内/贴墙）不挡
    var tmin = 0, tmax = 1, t1, t2, tmp;
    if (Math.abs(dx) < 1e-7) { if (ox < o.x0 || ox > o.x1) return -1; }
    else { t1 = (o.x0 - ox) / dx; t2 = (o.x1 - ox) / dx; if (t1 > t2) { tmp = t1; t1 = t2; t2 = tmp; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return -1; }
    if (Math.abs(dy) < 1e-7) { if (oy < o.y0 || oy > o.y1) return -1; }
    else { t1 = (o.y0 - oy) / dy; t2 = (o.y1 - oy) / dy; if (t1 > t2) { tmp = t1; t1 = t2; t2 = tmp; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return -1; }
    if (Math.abs(dz) < 1e-7) { if (oz < o.z0 || oz > o.z1) return -1; }
    else { t1 = (o.z0 - oz) / dz; t2 = (o.z1 - oz) / dz; if (t1 > t2) { tmp = t1; t1 = t2; t2 = tmp; } if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2; if (tmin > tmax) return -1; }
    return tmin;
  }

  // 线段是否被任意遮挡体挡住（排除与待测模型 bbox 重叠的"自己"）
  function segBlocked(ox, oy, oz, tx, ty, tz, ex, buckets) {
    var dx = tx - ox, dy = ty - oy, dz = tz - oz, dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist < 14) return false;
    var OCELL = CU.OCELL, steps = Math.min(64, Math.max(1, Math.ceil(dist / (OCELL * 0.65))));
    var stamp = ++CU._stamp; if (stamp > 1e9) { stamp = 1; CU._stamp = 1; }
    for (var s = 0; s <= steps; s++) {
      var t = s / steps, px = ox + dx * t, pz = oz + dz * t;
      var arr = buckets.get(Math.floor(px / OCELL) + '|' + Math.floor(pz / OCELL));
      if (!arr) continue;
      for (var i = 0; i < arr.length; i++) {
        var o = arr[i]; if (o.stamp === stamp) continue; o.stamp = stamp;
        // 排除与待测物体包围盒重叠的建筑（自身/邻居，避免误杀贴在楼上的店招、室内物）
        if (o.x0 < ex.maxx + 0.5 && o.x1 > ex.minx - 0.5 && o.z0 < ex.maxz + 0.5 && o.z1 > ex.minz - 0.5 && o.y1 > ex.miny - 1 && o.y0 < ex.maxy + 1) continue;
        var th = rayBox(ox, oy, oz, dx, dy, dz, o);
        if (th >= 0 && th < 0.985 && th * dist < dist - 0.8) return true;
      }
    }
    return false;
  }

  function testCand(c, ox, oy, oz) {
    var pts = c.pts, ex = c;
    var n = pts.length / 3;
    var vis = 0;
    for (var i = 0; i < n; i++) {
      if (!segBlocked(ox, oy, oz, pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], ex, CU.buckets)) { vis++; if (vis >= 1) return false; }
    }
    return true; // 全部采样点被挡
  }

  // ---------- 收集场景静态物体 ----------
  function collect() {
    var E = XF.engine, scene = E && E.scene; if (!scene) return;
    scene.updateMatrixWorld(true);
    CU.chunks.length = 0; CU.cands.length = 0;
    var seen = 0;
    scene.traverse(function (o) {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      if (o.isInstancedMesh || o.isSkinnedMesh) return;
      var geo = o.geometry, ud = o.userData || {};
      if (ud.monoChunk && ud.cityMain) {
        var box = mat4Box(geo, o.matrixWorld);
        if (box) {
          CU.chunks.push({ m: o, minx: box.min.x, maxx: box.max.x, minz: box.min.z, maxz: box.max.z, d: 0, hidden: false });
        }
        return;
      }
      if (ud.monoChunk) return; // 非城市巨型分块不参与遮挡
      if (ud.noOcc) return;
      if (!o.visible) return;
      var nm = o.name || ''; if (SKIP_NAME.test(nm) || SKIP_RE.test(nm)) return;
      var mat = o.material; if (!mat || Array.isArray(mat)) return;
      if (mat.isShaderMaterial || mat.isRawShaderMaterial || mat.transparent || mat.depthWrite === false) return;
      if (mat.opacity !== undefined && mat.opacity < 0.9) return;
      // 需要是静态的：合批网格、楼宇网格或名字带 static / merged
      var isStatic = (nm === 'merged' || ud.static || ud.bld || nm.indexOf('bld') === 0 || nm.indexOf('rb_') === 0 || nm.indexOf('prop') === 0 || nm.indexOf('tree') === 0 || (nm === '' && o.parent === scene));
      if (!isStatic) return;
      var box2 = mat4Box(geo, o.matrixWorld); if (!box2) return;
      var sx = box2.max.x - box2.min.x, sy = box2.max.y - box2.min.y, sz = box2.max.z - box2.min.z;
      var r2 = Math.sqrt(sx * sx + sy * sy + sz * sz) / 2;
      if (r2 < 0.7 || r2 > 165) return;
      if (box2.max.y < 0.2) return;
      CU.cands.push(makeCand(o, box2));
      seen++;
      if (CU.cands.length > 4200) return;
    });
    CU.ready = true;
    CU._stats.chunks = CU.chunks.length; CU._stats.cands = CU.cands.length;
    try { console.log('[culling] chunks=' + CU.chunks.length + ' cands=' + CU.cands.length + ' occ=' + (CU._occCount || 0)); } catch (e) { }
  }

  function restoreAll() {
    var i;
    for (i = 0; i < CU.chunks.length; i++) { var ch = CU.chunks[i]; if (ch.hidden) { ch.hidden = false; ch.m.visible = true; } }
    for (i = 0; i < CU.cands.length; i++) {
      var c = CU.cands[i];
      if (c.hidden) { c.hidden = false; if (c.m.userData._occHidden) { c.m.userData._occHidden = false; c.m.visible = c.baseVis; } }
    }
    CU._stats.hidChunks = 0; CU._stats.hidCands = 0;
  }

  CU.tick = function () {
    var E = XF.engine, P = XF.player; if (!E || !P) return;
    if (!CU.ready) return;
    var A = E.activeScene, scene = E.scene;
    var outdoor = A === scene && P.y < 160;
    if (!CU.enabled || !outdoor) { restoreAll(); return; }
    var cam = E.camera && E.camera.position ? E.camera.position : P;
    var ox = cam.x, oy = cam.y, oz = cam.z;
    var HZZ = XF.horizon, ES = E.settings || {};
    var cut = (HZZ && HZZ.near > 0 && ES.horizon !== false) ? HZZ.near : Math.max(120, (ES.viewDist || 720) * 0.95);
    CU.mainCut = cut;
    var i;
    // 1) 主城巨型分块：包围盒最近点 > 100m 就隐藏，由 horizon 接管
    var hidC = 0, nearC = 0;
    for (i = 0; i < CU.chunks.length; i++) {
      var ch = CU.chunks[i];
      var nx = Math.max(ch.minx, Math.min(ox, ch.maxx)), nz = Math.max(ch.minz, Math.min(oz, ch.maxz));
      var d = Math.hypot(ox - nx, oz - nz);
      var hid = d > cut;
      if (hid !== ch.hidden) {
        ch.hidden = hid;
        ch.m.visible = !hid;
      }
      if (hid) hidC++; else nearC++;
    }
    CU._stats.hidChunks = hidC;
    // 2) 遮挡剔除：每 0.3s 对最近的静态模型做射线采样
    var hidP = 0, tested = 0;
    if (CU.occ && CU.buckets) {
      var list = [];
      for (i = 0; i < CU.cands.length; i++) {
        var c = CU.cands[i];
        var cx = (c.minx + c.maxx) / 2, cz = (c.minz + c.maxz) / 2;
        c.d = Math.hypot(ox - cx, oz - cz);
        if (c.d > 230) { if (c.hidden) { c.hidden = false; c.m.userData._occHidden = false; c.m.visible = c.baseVis; } continue; }
        if (c.d < 12) { if (c.hidden) { c.hidden = false; c.m.userData._occHidden = false; c.m.visible = c.baseVis; } continue; }
        list.push(c);
      }
      list.sort(function (a, b) { return a.d - b.d; });
      var budget = CU.budget || 34;
      for (i = 0; i < list.length && tested < budget; i++) {
        var q = list[i];
        // 若被别的系统隐藏了（比如剧情临时隐藏道具），不要覆盖它
        if (q.m.visible === false && !q.hidden) continue;
        var occ = testCand(q, ox, oy, oz);
        tested++;
        if (occ && !q.hidden) {
          q.hidden = true; q.m.userData._occHidden = true; q.m.visible = false;
        } else if (!occ && q.hidden) {
          q.hidden = false; q.m.userData._occHidden = false; q.m.visible = q.baseVis;
        }
        if (q.hidden) hidP++;
      }
      // 未被本轮抽样到的 hidden 也计入统计
      for (i = 0; i < list.length; i++) if (list[i].hidden) hidP++;
    }
    CU._stats.hidCands = hidP; CU._stats.tested = tested;
  };

  CU.stats = function () {
    return {
      ready: CU.ready, mainCut: CU.mainCut, chunks: CU.chunks.length, hidChunks: CU._stats.hidChunks,
      cands: CU.cands.length, hidCands: CU._stats.hidCands, tested: CU._stats.tested,
      occ: CU._occCount || 0, occOn: CU.occ, enabled: CU.enabled
    };
  };
  CU.setOcc = function (b) { CU.occ = !!b; if (!b) { for (var i = 0; i < CU.cands.length; i++) { var c = CU.cands[i]; if (c.hidden) { c.hidden = false; c.m.userData._occHidden = false; c.m.visible = c.baseVis; } } } };

  // 注册进主循环 + 等 optimize 完成后收集
  (function arm() {
    var registered = false;
    var timer = setInterval(function () {
      var E = XF.engine, O = XF.core && XF.core.optimize;
      if (!E || !E.running) return;
      if (!registered && E.register) {
        registered = true;
        E.register(function (dt) { CU._t += dt || 0.016; if (CU._t < 0.3) return; CU._t = 0; try { CU.tick(); } catch (e) { } });
      }
      if (CU.ready) { clearInterval(timer); return; }
      var W = XF.world || {};
      if (O && O.done && O.stats && W.city && W.city.blds && W.city.blds.length) {
        if (!CU.occList) buildOccluders();
        if (CU.occList) { collect(); clearInterval(timer); }
      }
    }, 600);
  })();
  // 暴露给设置页：改变高级画质时开关遮挡剔除
  XF.core.culling.setOcc = CU.setOcc;
  XF.core.culling.setEnabled = function (b) { CU.enabled = !!b; if (!b) restoreAll(); };
})();