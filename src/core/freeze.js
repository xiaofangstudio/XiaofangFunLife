/* 小方趣生活 · R59 静态矩阵冻结（freeze.js）
 * 问题：全场景 ~3 万 Mesh + ~1 万 Group，每帧 renderer.render 内部的 updateMatrixWorld
 *       会遍历整棵场景树，对每个 matrixAutoUpdate=true 的节点做矩阵合成 + 父子相乘——
 *       实测核显机上这一步 ~6ms/帧，纯属浪费：世界搭好之后 99% 的节点永远不动。
 * 做法：等 optimize（合批）+ culling（剔除收集）都完成后，对全场景拍两次世界矩阵快照
 *       （间隔 1.5s）：两次不一致 = 会动的（连续动画/物理），跳过；一致且名字/祖先
 *       都不在动态名单里的 → matrixAutoUpdate=false，从此每帧跳过矩阵合成。
 * 动态豁免（三重保险）：
 *   1) 名字命中动态正则（门/电梯/扶梯/车/旗/水/云/太阳月亮…）；
 *   2) 祖先链上有动态根（玩家 / NPC / 猫 / 车辆的 group）；
 *   3) userData.noFreeze / noMerge 标记（可开关门扇等）。
 *   灯光与相机一律不冻结（太阳每天移动，强度变化虽然不动矩阵，但不冒任何险）。
 *   冻结之后新创建的对象默认 matrixAutoUpdate=true，天然不受影响。
 * 关闭方式：URL 加 ?nofreeze=1；运行时可调 XF.core.freeze.restore() 全部解冻。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};
  var F = { done: false, frozen: 0, kept: 0, total: 0 };
  XF.core.freeze = F;

  // 名字以这些词开头的，即使快照期内没动也绝不冻结（保险起见覆盖所有已知动态头缀）
  // R59b：补 kd_ 游乐园设施（kd_ferris/kd_coaster/kd_carousel/kd_cups/kd_pirate/kd_dropring）
  var DYN_HEAD = /^(bus|train|carriage|npc|actor|door|lift|elev|escalat|anim|ride|kart|cart|player|duo|fang|cat|balloon|ferris|wheel|wind|flag|water|rain|snow|sprite|fx|sun|moon|sky|cloud|ocean|sea|godray|mist|hz_|bird|drone|fish|boat|ship|swim|float|pendul|rock|swing|spin|rotat|drift|bob|wave|fire|smoke|steam|particle|glow|arrow|compass|pointer|marker|indicator|cam|camera|holo|proj|screen_on|tv|pc_monitor|kd_ferris|kd_coaster|kd_carousel|kd_cups|kd_pirate|kd_dropring|kd_cable|kd_gondola|kang_ferry|vac_train|star_pick)/i;
  // 名字中段包含也算动态（兜底；vac_train 靠 'train' 命中）
  var DYN_ANY = /(bus|train|carriage|npc|actor|door|lift|elev|escalat|anim|ride|kart|player|cat_|balloon|ferris|wheel|wind|flag|water|rain|snow|sprite|fx|ferry|boat|gondola)/i;

  function dynRoots() {
    var s = new Set();
    try { ((XF.actors && XF.actors.npc && XF.actors.npc.all) || []).forEach(function (r) { if (r.group) s.add(r.group); }); } catch (e) { }
    try { ((XF.world.traffic && XF.world.traffic.cars) || []).forEach(function (c) { if (c.mesh) s.add(c.mesh); }); } catch (e) { }
    try {
      var C = XF.actors && XF.actors.cat;
      if (C) { (C.all || []).forEach(function (r) { if (r.group) s.add(r.group); }); }
    } catch (e) { }
    // 玩家：正确路径是 player.actor.group（player.group 不存在）；duo 双身体（小方/方方）也各自持有 actor group
    try { var P = XF.player; if (P) { if (P.group) s.add(P.group); if (P.actor && P.actor.group) s.add(P.actor.group); } } catch (e) { }
    try {
      var B = XF.duo && XF.duo.bodies;
      if (B) for (var k in B) { var b = B[k]; if (b && b.actor && b.actor.group) s.add(b.actor.group); }
    } catch (e) { }
    return s;
  }

  // 各系统手里握着的「平时静止、用时才动」的对象句柄——快照比对抓不到它们，必须显式豁免：
  //   天空新城/车站电梯轿厢（skycity.elev.car、transit.elevators[].car）、
  //   车站闸机门翼（transit.stations[].gateFlapG）、真空列车（vac_train）、
  //   康岛动画件（蒸汽/旗幡/缆车轿厢，K.animated[].m）、
  //   天空王国玩法件（云端光轨飞车 cart、捞星星体）。
  function extraMovers(add) {
    try { var W = XF.world || {}, T = W.transit;
      if (T) {
        (T.elevators || []).forEach(function (e) { add(e && e.car); });
        (T.stations || []).forEach(function (sd) { add(sd && sd.gateFlapG); });
        add(T.vacTrain);
      }
    } catch (e) { }
    try { var SC = XF.world && XF.world.skycity; if (SC && SC.elev) add(SC.elev.car); } catch (e) { }
    try { var K = XF.world && XF.world.kangdao; if (K) (K.animated || []).forEach(function (a) { add(a && a.m); }); } catch (e) { }
    try { var SP = XF.game && XF.game.skyPlay;
      if (SP) { add(SP.kart && SP.kart.cart); (SP.star && SP.star.meshes || []).forEach(function (m) { add(m); }); }
    } catch (e) { }
    try { var TR = XF.transport; if (TR) { (TR.routes ? Object.keys(TR.routes) : []).forEach(function (k) { var r = TR.routes[k]; add(r && r.cabin); }); } } catch (e) { }
    // R67：出租车在开局 1.5s 冻结快照窗口内叫车时，车/副驾车门/司机可能被当成静态物冻住，
    // 之后一路行驶都停在原地。显式豁免。
    try { var TX = XF.game && XF.game.taxi; if (TX) { add(TX.car); add(TX.door); } } catch (e) { }
    // R75：B1 滨海环线与 S1 云海快线大巴在开局停站窗口内静止，曾被冻结矩阵，之后只改 position 不生效（车看不见）。
    try { var BL = XF.world && XF.world.busline; if (BL) (BL.buses || []).forEach(function (b) { add(b && b.obj); }); } catch (e) { }
    try { var SB = XF.world && XF.world.skyBus; if (SB) (SB.buses || []).forEach(function (b) { add(b && b.obj); }); } catch (e) { }
  }

  function inDyn(o, dyn) { var p = o; while (p) { if (dyn.has(p)) return true; p = p.parent; } return false; }

  F.run = function () {
    if (F.done) return;
    F.done = true;
    var E = XF.engine, scene = E && E.scene;
    if (!scene) return;
    var dyn = dynRoots();
    extraMovers(function (o) { if (o) dyn.add(o); });
    var list = [];
    scene.traverse(function (o) { list.push(o); });
    var N = list.length;
    F.total = N;
    var snap = new Float32Array(N * 16);
    // 快照必须用原版 updateMatrixWorld（定制版会跳过隐藏子树，隐藏对象的 matrixWorld 需要真实值）
    if (F._origMW) F._origMW.call(scene, true); else scene.updateMatrixWorld(true);
    for (var i = 0; i < N; i++) {
      var el0 = list[i].matrixWorld.elements, b0 = i * 16;
      for (var k0 = 0; k0 < 16; k0++) snap[b0 + k0] = el0[k0];
    }
    setTimeout(function () {
      try {
        if (F._origMW) F._origMW.call(scene, true); else scene.updateMatrixWorld(true);
        var frozen = 0, kept = 0;
        for (var i2 = 0; i2 < N; i2++) {
          var o = list[i2];
          var el = o.matrixWorld.elements, base = i2 * 16, moved = false;
          for (var k = 0; k < 16; k++) { if (Math.abs(el[k] - snap[base + k]) > 1e-4) { moved = true; break; } }
          var nm = o.name || '';
          if (moved || o.isLight || o.isCamera || o === scene || inDyn(o, dyn) ||
            DYN_HEAD.test(nm) || DYN_ANY.test((o.parent && o.parent.name) || '') ||
            (o.userData && (o.userData.noFreeze || o.userData.noMerge))) { kept++; continue; }
          o.matrixAutoUpdate = false;
          o.updateMatrix();
          o.matrixWorldNeedsUpdate = false;
          o.userData.frozen = 1;
          if (o.isMesh && o.geometry) hookMesh(o);
          frozen++;
        }
        F.frozen = frozen; F.kept = kept;
        try { console.log('[freeze] frozen=' + frozen + ' kept=' + kept + ' total=' + N); } catch (eF) { }
      } catch (eAll) { try { console.warn('[freeze] skip:', eAll); } catch (e2) { } }
    }, 1500);
  };

  // 全部解冻（调试 / 出问题时的后悔药）
  F.restore = function () {
    var E = XF.engine, scene = E && E.scene;
    if (!scene) return 0;
    var n = 0;
    scene.traverse(function (o) {
      if (o.userData && o.userData.frozen) { o.matrixAutoUpdate = true; o.matrixWorldNeedsUpdate = true; delete o.userData.frozen; n++; }
    });
    return n;
  };

  // ---------- R59c：静态几何体 CPU 副本释放 ----------
  // ⚠ R63 默认禁用（?geofree=1 才开启）：实测引发开局"闪几下→越降越卡到 2-3 帧"——
  //   1) 一次性释放 1.3GB 触发连环 major GC 风暴；2) sweep 每帧 250 个 mesh 渲染 +
  //      每帧 250 个 setTimeout 定时器风暴；3) 未渲染过包围球的几何体释放后 NaN 剔除闪烁。
  //   收益（内存/GC）远不抵稳定性风险，matrix 冻结 + updateMatrixWorld 早退（无此风险）
  //   保留。后续若重做：分摊到分钟级、只在标题界面做、且补齐包围球。
  var GEOFREE = /[?&]geofree=1/.test(location.search);
  F._freedGeo = 0;
  function freeGeo(geo) {
    if (!GEOFREE) return;
    if (!geo || (geo.userData && geo.userData._frzFreed)) return;
    if (!geo.userData) geo.userData = {};
    geo.userData._frzFreed = 1;
    for (var k in geo.attributes) {
      var a = geo.attributes[k];
      if (a && a.array) a.array = null;
    }
    if (geo.index && geo.index.array) geo.index.array = null;
    F._freedGeo++;
  }
  var _noop = function () { };
  function hookMesh(o) {
    if (!GEOFREE) return;   // R63：默认禁用（见 freeGeo 注释）
    if (o._frzHook) return;
    o._frzHook = 1;
    var geo = o.geometry;
    if (!geo) return;
    // 包围球不用在这里算：任何会被渲染的几何体，首帧 projectObject 的视锥测试
    // （Frustum.intersectsObject）必然把 boundingSphere 算好缓存，而释放发生在绘制之后。
    // 注意两点：r128 里 onBeforeRender 在 renderBufferDirect 之前调用——首绘当帧不能
    // 释放（createBuffer 要读 array.BYTES_PER_ELEMENT），延迟 50ms 等本帧画完；
    // 且 r128 调用它时不判空——释放后必须替换成共享空函数而不是 null。
    o.onBeforeRender = function () {
      o.onBeforeRender = _noop;
      setTimeout(function () { freeGeo(geo); }, 50);
    };
    // 记入预热扫描队列（R59c）：从未渲染过的隐藏室内几何体不会触发 onBeforeRender，
    // CPU 副本会一直占着 ~1GB 活堆——由 sweepTick 分批逼它们上传 GPU 后再释放
    if (o.isMesh) F._sweepQ.push(o);
  }

  // ---------- R59c：后台预热扫描 ----------
  // 每帧挑 250 个未释放的冻结网格临时塞进 4×4 离屏场景渲染一次：GPU 侧建好顶点缓冲，
  // onBeforeRender 触发 → 50ms 后 CPU 副本释放。全部扫完约 60~80 帧（2~3 秒），
  // 每帧多花 2~4ms，换来活堆再降 ~1GB（隐藏室内是几何体内存的大头）。
  // 顺带把隐藏房间的着色器程序/材质也预热了，第一次进室内不再卡。
  F._sweepQ = [];
  var _sweepScene = null, _sweepCam = null, _sweepRT = null;
  F._sweepDone = 0;
  function sweepTick() {
    if (!GEOFREE) return;
    if (!F._sweepQ.length) return;
    var E = XF.engine, r = E && E.renderer;
    if (!r) return;
    if (!_sweepScene) {
      _sweepScene = new THREE.Scene();
      _sweepCam = new THREE.PerspectiveCamera(60, 1, 0.1, 10);
      _sweepCam.position.set(0, 0, 1);
      _sweepRT = new THREE.WebGLRenderTarget(4, 4);
    }
    var batch = [];
    while (batch.length < 250 && F._sweepQ.length) {
      var m = F._sweepQ.shift();
      if (!m.parent || (m.geometry && m.geometry.userData && m.geometry.userData._frzFreed)) continue;
      batch.push(m);
    }
    if (!batch.length) return;
    try {
      for (var i = 0; i < batch.length; i++) {
        var mm = batch[i];
        mm.userData._sweepBack = mm.parent;
        mm.userData._sweepVis = mm.visible;
        mm.visible = true;
        mm.frustumCulled = false;
        _sweepScene.add(mm);
      }
      r.setRenderTarget(_sweepRT);
      r.render(_sweepScene, _sweepCam);
      r.setRenderTarget(null);
    } catch (eS) { }
    for (var j = 0; j < batch.length; j++) {
      var m2 = batch[j];
      _sweepScene.remove(m2);
      if (m2.userData._sweepBack) m2.userData._sweepBack.add(m2);
      m2.visible = m2.userData._sweepVis;
      m2.frustumCulled = true;
      m2.userData._sweepBack = null;
      F._sweepDone++;
    }
  }

  // ---------- R59b：渲染同款早退的 updateMatrixWorld ----------
  // three r128 的 updateMatrixWorld 不检查 visible——藏起来的室内房间/远景分块/天空王国
  // （通常占场景一大半）每帧照样整棵递归。而渲染器 projectObject 是 visible=false 直接
  // return 的，两者行为不一致：隐藏子树的矩阵更新纯属浪费。
  // 本定制版：不可见子树整棵跳过。安全性：
  //   · 冻结节点矩阵永不变化，隐藏期间 matrixWorld 恒等于快照值，重新可见即正确；
  //   · 动态节点（NPC/车/门）隐藏期间由各自系统停止更新；若隐藏时改了位置、随后同帧
  //     置 visible=true，本函数在 render 内部运行，可见节点当帧就会重算，无陈旧一帧。
  // 快照仍走原版（隐藏对象也要有正确 matrixWorld 供冻结比对），原版引用保存在 _origMW。
  F._origMW = null;
  function updateMW(node, force) {
    if (node.matrixAutoUpdate) node.updateMatrix();
    if (node.matrixWorldNeedsUpdate || force) {
      if (node.parent === null) node.matrixWorld.copy(node.matrix);
      else node.matrixWorld.multiplyMatrices(node.parent.matrixWorld, node.matrix);
      node.matrixWorldNeedsUpdate = false;
      force = true;
    }
    var ch = node.children;
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i];
      if (!c.visible) continue;   // 与 projectObject 行为对齐：不可见 → 整棵子树跳过
      updateMW(c, force);
    }
  }

  // 启动：等 optimize 合批完成 + culling 收集完成（世界彻底稳定），再等 2s 拍快照
  (function arm() {
    if (/[?&]nofreeze=1/.test(location.search)) return;
    var t = 0, timer = setInterval(function () {
      t += 500;
      var E = XF.engine, O = XF.core && XF.core.optimize, CU = XF.core && XF.core.culling;
      if (E && E.running && O && O.done && O.stats && CU && CU.ready) {
        clearInterval(timer);
        var scene = E.scene;
        if (scene && !F._origMW) {
          F._origMW = scene.updateMatrixWorld;
          scene.updateMatrixWorld = function (force) { updateMW(scene, force === true); };
        }
        setTimeout(function () {
          F.run();
          // 预热扫描挂进主循环：每帧 250 个，扫完自动空转
          try {
            var t0 = 0;
            E.register(function () { sweepTick(); });
          } catch (eR) { }
        }, 2000);
      }
      else if (t > 240000) clearInterval(timer);
    }, 500);
  })();
})();
