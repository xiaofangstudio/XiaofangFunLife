/* 小方趣生活 · R23 压路排查（roadfix.js）
 * 独占模块：XF.world.roadFix = { scan, report, fix }
 * 在 city.ready 后的首帧自动 scan：遍历 XF.world.colliders 与 XF.data.roads 比对，
 * 分类 road / vehicle / legit / offender，产出 report；对可挪的软设施（小尺寸、带
 * mesh/_node/_group 引用或登记为街道家具标签）执行 fix()：沿路法向推到路缘外并同步 mesh。
 * 建筑类只报告不硬挪。不修改其他世界文件。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var RF = (XF.world.roadFix = {});

  var MARGIN = 1.5;          // 道路带判定余量（米）
  var SOFT_MAX = 3.0;        // 软设施最大外接边长（米），超过只报告不挪

  // 道路自身的分带 / 中央隔离 / 台阶类
  var ROAD_TAGS = { median: 1, st_step: 1, st_plinth: 1 };
  // 车辆（静态停放/占道）
  var VEHICLE_TAGS = { parked_car: 1, truck: 1, bus: 1, van: 1, taxi: 1, sedan: 1, suv: 1 };
  // 建筑 / 院落（前缀匹配 nb_）
  var BUILD_PREFIX = ['building', 'neighbor', 'nb_'];
  // 可挪的软街道家具标签（小尺寸才判 offender）
  var SOFT_TAGS = {
    tree: 1, lamp: 1, bin: 1, hydrant: 1, bench: 1, planter: 1, pot: 1, board: 1,
    bikes: 1, bus_shelter: 1, stall: 1, bollard: 1, umbrella: 1, picnic: 1,
    beachumbrella: 1, lifering: 1, shower: 1, coast_tree: 1, bush: 1, int_plant: 1,
    flowerbed: 1, swing: 1, monument: 1, gazebo: 1, windmill: 1, crate: 1, well: 1
  };

  // 标签 → 来源猜测（文件），便于汇报定位
  function sourceOf(tag) {
    if (!tag) return 'unknown';
    if (tag === 'tree' || tag === 'lamp' || tag === 'bin' || tag === 'hydrant' || tag === 'bench') return 'props.js';
    if (tag === 'planter' || tag === 'flowerbed' || tag === 'swing' || tag === 'monument' || tag === 'gazebo' || tag === 'windmill') return 'detail.js';
    if (tag === 'bus_shelter' || tag === 'stall' || tag === 'bikes' || tag === 'picnic' || tag === 'court' || tag === 'playground' || tag === 'pierdeck' || tag === 'umbrella' || tag === 'beachumbrella' || tag === 'lifering' || tag === 'shower') return 'life.js';
    if (tag === 'parked_car' || tag === 'truck') return 'city.js';
    if (tag.indexOf('nb_') === 0 || tag === 'building' || tag === 'neighbor') return 'city.js/home.js';
    return 'unknown';
  }

  // 取碰撞体外接矩形（中心 + 半宽半深）
  function geom(c) {
    if (c.type === 'circle') {
      return { cx: c.x, cz: c.z, hw: c.r, hd: c.r, w: c.r * 2, d: c.r * 2 };
    }
    if (c.type === 'obb') {
      return { cx: c.x, cz: c.z, hw: c.w / 2, hd: c.d / 2, w: c.w, d: c.d };
    }
    // box
    var cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
    return { cx: cx, cz: cz, hw: (c.maxX - c.minX) / 2, hd: (c.maxZ - c.minZ) / 2, w: c.maxX - c.minX, d: c.maxZ - c.minZ };
  }

  // 碰撞体中心是否落在某条路的带内（含余量 1.5m）；返回命中道路
  function hitRoad(g, road) {
    if (road.dir === 'ew') {
      if (g.cx < road.from - 1 || g.cx > road.to + 1) return null;
      if (Math.abs(g.cz - road.pos) < road.hw + MARGIN) return road;
      return null;
    }
    if (g.cz < road.from - 1 || g.cz > road.to + 1) return null;
    if (Math.abs(g.cx - road.pos) < road.hw + MARGIN) return road;
    return null;
  }

  function isBuilding(tag) {
    for (var i = 0; i < BUILD_PREFIX.length; i++) if (tag.indexOf(BUILD_PREFIX[i]) === 0) return true;
    return false;
  }

  // 分类单条碰撞体
  function classify(c, road) {
    var tag = c.tag || '';
    if (ROAD_TAGS[tag]) return 'road';
    if (VEHICLE_TAGS[tag]) return 'vehicle';
    if (isBuilding(tag)) return 'legit';
    var g = geom(c);
    var movable = !!(c._soft || c.mesh || c._node || c._group);
    if (SOFT_TAGS[tag] && Math.max(g.w, g.d) <= SOFT_MAX) {
      return movable ? 'offender' : 'offender'; // 登记为软家具即视为可挪；mesh 引用缺失时 fix 只改碰撞体
    }
    return 'legit';
  }

  RF.scan = function () {
    var cols = (XF.world && XF.world.colliders) || [];
    var roads = (XF.data && XF.data.roads) || [];
    var report = { n: 0, byKind: { road: 0, vehicle: 0, legit: 0, offender: 0 }, list: [], offenders: [] };

    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      var g = geom(c);
      var road = null;
      for (var r = 0; r < roads.length; r++) { road = hitRoad(g, roads[r]); if (road) break; }
      if (!road) continue;

      var kind = classify(c, road);
      var entry = {
        idx: i, tag: c.tag || '', kind: kind,
        x: Math.round(g.cx * 100) / 100, z: Math.round(g.cz * 100) / 100,
        size: [Math.round(g.w * 100) / 100, Math.round(g.d * 100) / 100],
        road: road.id, source: sourceOf(c.tag), movable: kind === 'offender'
      };
      report.list.push(entry);
      report.byKind[kind]++;
      report.n++;
      if (kind === 'offender') report.offenders.push(entry);
    }

    RF.report = report;
    try {
      if (window.console) console.warn('[roadfix] scan n=' + report.n + ' offender=' + report.offenders.length +
        ' road=' + report.byKind.road + ' vehicle=' + report.byKind.vehicle + ' legit=' + report.byKind.legit);
    } catch (e) { }
    if (XF.game && XF.game.setFlag) XF.game.setFlag('r23_roadfix', { n: report.n, list: report.list });
    return report;
  };

  // 把单个碰撞体沿道路法向推到路缘外（余量 1.5m + 自身半宽 + 0.35m 安全距）
  function pushOut(c, road) {
    var g = geom(c);
    var dx = 0, dz = 0;
    if (road.dir === 'ew') {
      var sideZ = g.cz >= road.pos ? 1 : -1;
      dz = road.pos + sideZ * (road.hw + MARGIN + g.hd + 0.35) - g.cz;
    } else {
      var sideX = g.cx >= road.pos ? 1 : -1;
      dx = road.pos + sideX * (road.hw + MARGIN + g.hw + 0.35) - g.cx;
    }
    if (c.type === 'circle') { c.x += dx; c.z += dz; }
    else if (c.type === 'obb') { c.x += dx; c.z += dz; }
    else { c.minX += dx; c.maxX += dx; c.minZ += dz; c.maxZ += dz; }

    // 同步挂载的 mesh / 节点 / 组（若有）
    var refs = [c.mesh, c._node, c._group];
    for (var i = 0; i < refs.length; i++) {
      if (refs[i] && refs[i].position) { refs[i].position.x += dx; refs[i].position.z += dz; }
    }
    c._fixed = true;
  }

  RF.fix = function () {
    var report = RF.report || RF.scan();
    var fixed = 0;
    var cols = (XF.world && XF.world.colliders) || [];
    for (var i = 0; i < report.offenders.length; i++) {
      var off = report.offenders[i];
      var c = cols[off.idx];
      if (!c) continue;
      var road = null;
      var roads = (XF.data && XF.data.roads) || [];
      for (var r = 0; r < roads.length; r++) if (roads[r].id === off.road) { road = roads[r]; break; }
      if (!road) continue;
      pushOut(c, road);
      off.x = Math.round(geom(c).cx * 100) / 100;
      off.z = Math.round(geom(c).cz * 100) / 100;
      fixed++;
    }
    // 复核：重新扫描，软设施 offender 应为 0
    var after = RF.scan();
    RF.fixedCount = fixed;
    return { fixed: fixed, offendersAfter: after.offenders.length };
  };

  // city.ready 后首帧自动 scan（只跑一次）
  var _scanned = false;
  function auto() {
    if (_scanned) return;
    if (!XF.world || !XF.world.city || !XF.world.city.ready) return;
    _scanned = true;
    try { RF.scan(); } catch (e) { if (window.console) console.warn('[roadfix] scan:', e.message); }
  }
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function () { auto(); });
  }
})();
