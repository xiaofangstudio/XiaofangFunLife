/* 小方趣生活 · 远景距离剔除（farcull.js）
 * 问题：方岛/西岛/天空王国的静态网格里有一大批「远到根本看不见」的东西照样进管线：
 *       室内商城一块合并网格 45 万 tri（离玩家 9km）、天空浮岛实例化 50 万 tri、
 *       租车点自行车 13 万 tri、远处楼块分块几十万 tri……雾在 viewDist 处已经吃掉 90% 对比度，
 *       这些三角形纯属白烧 GPU。核显（Radeon 610M 级）实测：5.5M tri / 2900 draw → 18fps。
 * 做法：静态网格（含实例化）建一次世界包围球，每 6 帧按「球心距 - 球半径 > 视距」判定，
 *       整块切显隐。实测同机位 18fps → 46fps，画面在雾里看不出差别。
 * 自控显隐的东西（室内 / NPC / 车 / 草 / 天空罩 / 海面 / 地形）一律不碰；玩家附近的 220m 内绝不剔除。
 * 关闭方式：URL 加 ?nocull=1
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};
  var F = { list: [], on: true, ready: false, _n: 0, _sceneKids: -1, stats: { n: 0, hid: 0, tris: 0 }, _hidSet: new Set() };
  XF.core.farcull = F;

  // 这些名字（自身或祖先）由别的系统管显隐/每帧跟随玩家，绝不插手
  var SKIP = /^(sky|skydome|skybox|cloud|clouds|sun|moon|ocean|sea|water|terrain|worldGround|ground|rain|snow|hz_|hzcell|mist|morningMist|fog|player|npc|actor|cat|bus|train|car|carriage|door|lift|elev|escalat|anim|ride|kart|balloon|ferris|wheel|wind|flag|sprite|fx|godray|grass|interior|interiors|merged_home_lot|fangdaoEye)/i;

  function worldScale(o) {
    var e = o.matrixWorld.elements;
    var sx = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]);
    var sy = Math.sqrt(e[4] * e[4] + e[5] * e[5] + e[6] * e[6]);
    var sz = Math.sqrt(e[8] * e[8] + e[9] * e[9] + e[10] * e[10]);
    return Math.max(sx, sy, sz) || 1;
  }

  // 实例化网格：把所有实例的世界中心扩成一个球（three 默认只用原始几何的球，等于不做剔除）
  function instSphere(o, out) {
    var im = o.instanceMatrix && o.instanceMatrix.array;
    var g = o.geometry, bs = g.boundingSphere;
    if (!bs) { try { g.computeBoundingSphere(); bs = g.boundingSphere; } catch (e) { return false; } }
    if (!im || !o.count) return false;
    var mw = o.matrixWorld.elements;
    var minx = 1e9, miny = 1e9, minz = 1e9, maxx = -1e9, maxy = -1e9, maxz = -1e9;
    var gr = bs.radius || 1;
    var cen = new THREE.Vector3(), im4 = new THREE.Matrix4();
    for (var i = 0; i < o.count; i++) {
      var b = i * 16;
      // 实例矩阵 * 几何包围球中心 → 世界心（中心偏移不能忽略）
      im4.fromArray(im, b);
      cen.copy(bs.center).applyMatrix4(im4);
      // 世界位置 = matrixWorld * 实例空间点
      var lx = cen.x, ly = cen.y, lz = cen.z;
      var wx = mw[0] * lx + mw[4] * ly + mw[8] * lz + mw[12];
      var wy = mw[1] * lx + mw[5] * ly + mw[9] * lz + mw[13];
      var wz = mw[2] * lx + mw[6] * ly + mw[10] * lz + mw[14];
      // 实例缩放
      var sx = Math.sqrt(im[b] * im[b] + im[b + 1] * im[b + 1] + im[b + 2] * im[b + 2]);
      var sy = Math.sqrt(im[b + 4] * im[b + 4] + im[b + 5] * im[b + 5] + im[b + 6] * im[b + 6]);
      var sz = Math.sqrt(im[b + 8] * im[b + 8] + im[b + 9] * im[b + 9] + im[b + 10] * im[b + 10]);
      var r = gr * (Math.max(sx, sy, sz) || 1) * worldScale(o);
      if (wx - r < minx) minx = wx - r; if (wx + r > maxx) maxx = wx + r;
      if (wy - r < miny) miny = wy - r; if (wy + r > maxy) maxy = wy + r;
      if (wz - r < minz) minz = wz - r; if (wz + r > maxz) maxz = wz + r;
    }
    if (minx > maxx) return false;
    out.x = (minx + maxx) / 2; out.y = (miny + maxy) / 2; out.z = (minz + maxz) / 2;
    out.r = Math.sqrt((maxx - minx) * (maxx - minx) + (maxy - miny) * (maxy - miny) + (maxz - minz) * (maxz - minz)) / 2;
    return true;
  }

  F.build = function () {
    var E = XF.engine, sc = E && E.scene;
    if (!sc) return;
    sc.updateMatrixWorld(true);
    var list = [];
    var v = new THREE.Vector3();
    var sph = { x: 0, y: 0, z: 0, r: 0 };
    sc.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.userData && (o.userData.noCull || o.userData.noMerge)) return;
      if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
      if (o.material && (o.material.isShaderMaterial || o.material.isRawShaderMaterial)) return;
      // 祖先里凡是「自管显隐」的一律跳过
      var p = o, bad = false;
      while (p && p !== sc) {
        if (p.name && SKIP.test(p.name)) { bad = true; break; }
        p = p.parent;
      }
      if (bad) return;
      // 只跳过被别的系统藏起来的网格；自己上一轮隐藏的必须继续留在列表里，否则重建后永远恢复不了
      // 带 ownerHidden 标记的季节性网格（覆雪/枯枝）即使当前隐藏也要入表，冬夏切换后仍受视距管理
      var ownerTag = !!(o.userData && o.userData.ownerHidden !== undefined);
      if (!o.visible && !F._hidSet.has(o) && !ownerTag) return;
      var r = 0, x = 0, y = 0, z = 0;
      if (o.isInstancedMesh) {
        if (!instSphere(o, sph)) return;
        x = sph.x; y = sph.y; z = sph.z; r = sph.r;
      } else {
        var bs = o.geometry.boundingSphere;
        if (!bs) { try { o.geometry.computeBoundingSphere(); bs = o.geometry.boundingSphere; } catch (e) { return; } }
        // 包围球中心是「几何局部坐标」里的，必须过一遍世界矩阵——合批后的分块几何
        // 中心往往离物体原点几百米，用原点算距离会漏剔（远处整块照画）
        v.copy(bs.center).applyMatrix4(o.matrixWorld);
        x = v.x; y = v.y; z = v.z;
        r = (bs.radius || 1) * worldScale(o);
      }
      if (!(r >= 0)) return;
      // 三角形数（仅用于 HUD 统计）
      var t = o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3;
      if (o.isInstancedMesh) t *= o.count;
      // 「只在近处才有意义」的细节层：realbld 的室内底衬 room（每块 2.5 万 tri，
      // 隔着窗才看得到）与玻璃幕墙内侧，远处一律不画——单这一项每帧省约 85 万 tri。
      var nm2 = o.name || '';
      var cutK = 1;
      if (nm2 === 'room') cutK = 0.22;
      else if (nm2 === 'glass') cutK = 0.62;
      list.push({ o: o, x: x, y: y, z: z, r: r, hid: !o.visible, t: t, k: cutK });
    });
    F.list = list;
    F.ready = true;
    F._sceneKids = sc.children.length;
  };

  // 视距：与雾浓度同源。远处已被雾吃掉 90% 对比度，多画无益
  // R82：低画质不再沿用 0.86×视距——画质预设必须真正减少 CPU 提交（draw call）与三角面，否则最高/最低画质帧率一样
  F.cutFor = function () {
    var E = XF.engine;
    var vd = (E && E.settings && E.settings.viewDist) || 720;
    var q = (E && E.quality) || 'high';
    var k = q === 'ultra' ? 0.92 : (q === 'high' ? 0.84 : (q === 'medium' ? 0.68 : (q === 'low' ? 0.52 : 0.38)));
    var floor = q === 'ultra' ? 280 : (q === 'high' ? 240 : (q === 'medium' ? 210 : (q === 'low' ? 170 : 130)));
    return Math.max(floor, vd * k * (F.cutMul || 1));
  };
  // 小物体按画质提前剔除：包围球半径 r 的物体在距离 > r*Kq 时已不足 ~1 像素（Kq 越大保留越远）
  F.sizeK = function (q) {
    return q === 'ultra' ? 2400 : (q === 'high' ? 1200 : (q === 'medium' ? 640 : (q === 'low' ? 360 : 230)));
  };

  F.update = function () {
    if (!F.on) return;
    var E = XF.engine, sc = E && E.scene;
    if (!sc || !E.camera) return;
    F._n++;
    // 世界是分帧搭起来的：开场 20 秒内每秒重建一次列表，之后只在
    // 「scene 直接子节点数量变了」或「玩家瞬移/换区了」时重建。
    var px = E.camera.position.x, pz = E.camera.position.z;
    var teleport = (F._px === undefined) ? false : (Math.abs(px - F._px) + Math.abs(pz - F._pz) > 600);
    if (!F.ready) { F.build(); F._px = px; F._pz = pz; return; }
    // R72：世界是分帧搭起来的，前 240 帧每 15 帧重建一次（旧的每 60 帧在核显 3fps 下要等 20 秒）
    // R74 性能：只有场景根节点数量真的变了才重建——否则每次白扫 1.5 万个网格（单次实测 12~16ms 冻帧，
    // 前 20 秒每秒来一次、瞬移也来一次）。根节点数没变说明世界没加新东西，列表照用。
    if (F._n < 1200) {
      if (teleport || (F._n % (F._n < 240 ? 20 : 90) === 0 && sc.children.length !== F._sceneKids)) { F.build(); F._px = px; F._pz = pz; return; }
    } else if (teleport || (F._n % 180 === 0 && sc.children.length !== F._sceneKids)) {
      F.build(); F._px = px; F._pz = pz; return;
    }
    var cam = E.camera.position;
    // 镜头瞬移/过场切换时立即更新，否则要等 4 帧节流，画面会有一帧整片空白
    var camJump = F._lx === undefined || (Math.abs(cam.x - F._lx) + Math.abs(cam.z - F._lz) > 60);
    if (!camJump && F._n % 4 !== 0) return;
    F._lx = cam.x; F._lz = cam.z;
    var q = (E.quality) || 'high';
    var cut = F.cutFor(), nearGuard = 100, hid = 0;
    var Kq = F.sizeK(q);
    var list = F.list;
    for (var i = 0; i < list.length; i++) {
      var e = list[i], o = e.o;
      if (!o.parent) continue;
      var dx = e.x - cam.x, dy = e.y - cam.y, dz = e.z - cam.z;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz) - e.r;
      var cutE = e.k && e.k < 1 ? cut * e.k : cut;
      var ownHid = !!(o.userData && o.userData.ownerHidden);
      if (ownHid) { e.hid = !o.visible; continue; }
      var want = d <= cutE || d < nearGuard;
      if (want && !(e.k && e.k < 1) && d > 22 && e.r * Kq < d) want = false;
      if (want) {
        if (!o.visible) { o.visible = true; F._hidSet.delete(o); }
        e.hid = false;
      } else if (o.visible) {
        o.visible = false; e.hid = true; F._hidSet.add(o); hid++;
      }
    }
    F.stats.n = list.length; F.stats.hid = hid;
  };

  if (/[?&]nocull=1/.test(location.search)) F.on = false;

  if (XF.engine && XF.engine.register) XF.engine.register(function () { F.update(); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function () { F.update(); }); }, 0);
})();
