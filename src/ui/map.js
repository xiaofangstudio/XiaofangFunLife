/* 小方趣生活 · 地图与导航（第五轮重做：全屏 2D 手绘风地图）
 *  - 按 M / 点小地图 / 手机地图：镜头从脚下往上拉开 → 整个方岛的干净地图
 *  - 只画必要信息：海、沙滩、公园、路网、楼块底印、地点点
 *  - 小方是一个点（带朝向），目的地是一个点，自动算最短路网路线
 *  - 拖动平移、滚轮/按钮缩放、左侧「去哪儿」按距离排序，点一下直接导航
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var Mp = {
    vis: false, graph: null, pathGroup: null, _t: 0, picked: null, tab: 'all',
    view: { cx: 155, cz: 275, s: 0.4 }, _coast: null, _ready: false
  };
  XF.ui.map = Mp;

  // ---------- 路网图：节点 + 路段 ----------
  Mp.buildGraph = function () {
    var roads = XF.data.roads;
    var nodes = [], adj = [], segs = [];
    function addNode(x, z) { nodes.push({ x: x, z: z, i: nodes.length }); adj.push([]); return nodes.length - 1; }
    function link(a, b, w) {
      if (a === b) return;
      if (w === undefined) w = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z);
      adj[a].push([b, w]); adj[b].push([a, w]);
    }
    var ew = roads.filter(function (r) { return r.dir === 'ew'; }), ns = roads.filter(function (r) { return r.dir === 'ns'; });
    roads.forEach(function (r) {
      var pts = [r.from, r.to];
      (r.dir === 'ew' ? ns : ew).forEach(function (o) {
        var rlo = Math.min(r.from, r.to), rhi = Math.max(r.from, r.to), olo = Math.min(o.from, o.to), ohi = Math.max(o.from, o.to);
        if (o.pos >= rlo - 1 && o.pos <= rhi + 1 && r.pos >= olo - 1 && r.pos <= ohi + 1) {
          var p = Math.max(rlo, Math.min(rhi, o.pos));
          if (p > rlo + 0.5 && p < rhi - 0.5) pts.push(p);
        }
      });
      pts.sort(function (a, b) { return a - b; });
      var uniq = []; pts.forEach(function (p) { if (!uniq.length || Math.abs(uniq[uniq.length - 1] - p) > 1) uniq.push(p); });
      var ids = uniq.map(function (p) { return r.dir === 'ew' ? addNode(p, r.pos) : addNode(r.cx !== undefined ? r.cx : r.pos, p); });
      for (var i = 0; i < ids.length - 1; i++) {
        link(ids[i], ids[i + 1]);
        var A = nodes[ids[i]], B = nodes[ids[i + 1]];
        segs.push({ a: ids[i], b: ids[i + 1], ax: A.x, az: A.z, bx: B.x, bz: B.z, len: Math.hypot(B.x - A.x, B.z - A.z), main: !!r.main, hw: r.hw });
      }
    });
    for (var i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++) {
      if (Math.abs(nodes[i].x - nodes[j].x) < 0.6 && Math.abs(nodes[i].z - nodes[j].z) < 0.6) { adj[i].push([j, 0.01]); adj[j].push([i, 0.01]); }
    }
    Mp.graph = { nodes: nodes, adj: adj, segs: segs };
  };

  Mp.projectToRoad = function (x, z) {
    if (!Mp.graph) Mp.buildGraph();
    var segs = Mp.graph.segs, best = null, bd = 1e18;
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i], dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz;
      if (l2 < 0.0001) continue;
      var t = ((x - s.ax) * dx + (z - s.az) * dz) / l2; t = Math.max(0, Math.min(1, t));
      var px = s.ax + dx * t, pz = s.az + dz * t;
      var d = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (d < bd) { bd = d; best = { seg: i, t: t, x: px, z: pz, dist: Math.sqrt(d) }; }
    }
    return best;
  };

  Mp.findPath = function (sx, sz, tx, tz) {
    if (!Mp.graph) Mp.buildGraph();
    var g = Mp.graph, N = g.nodes.length, segs = g.segs;
    var ps = Mp.projectToRoad(sx, sz), pt = Mp.projectToRoad(tx, tz);
    if (!ps || !pt) return [{ x: sx, z: sz }, { x: tx, z: tz }];
    if (Math.hypot(tx - sx, tz - sz) < 6) return [{ x: sx, z: sz }, { x: tx, z: tz }];
    var adj = g.adj.map(function (a) { return a.slice(); });
    adj.push([]); adj.push([]);
    var S = N, T = N + 1;
    function hook(id, proj) {
      var s = segs[proj.seg];
      var dA = proj.t * s.len, dB = (1 - proj.t) * s.len;
      adj[id].push([s.a, dA]); adj[s.a].push([id, dA]);
      adj[id].push([s.b, dB]); adj[s.b].push([id, dB]);
    }
    hook(S, ps); hook(T, pt);
    if (ps.seg === pt.seg) {
      var dSeg = Math.abs(ps.t - pt.t) * segs[ps.seg].len;
      adj[S].push([T, dSeg]); adj[T].push([S, dSeg]);
    }
    var dist = new Float64Array(N + 2); for (var i = 0; i < N + 2; i++) dist[i] = 1e18;
    var prev = new Int32Array(N + 2); prev.fill(-1);
    var done = new Uint8Array(N + 2);
    dist[S] = 0;
    for (var iter = 0; iter < N + 2; iter++) {
      var u = -1, bd = 1e18;
      for (var k = 0; k < N + 2; k++) if (!done[k] && dist[k] < bd) { bd = dist[k]; u = k; }
      if (u === -1 || u === T) break;
      done[u] = 1;
      var es = adj[u];
      for (var e = 0; e < es.length; e++) {
        var v = es[e][0], w = es[e][1], nd = dist[u] + w;
        if (nd < dist[v]) { dist[v] = nd; prev[v] = u; }
      }
    }
    function ptOf(id) {
      if (id === S) return { x: ps.x, z: ps.z };
      if (id === T) return { x: pt.x, z: pt.z };
      return { x: g.nodes[id].x, z: g.nodes[id].z };
    }
    var chain = [], cur = T;
    if (dist[T] >= 1e17) return [{ x: sx, z: sz }, { x: tx, z: tz }];
    var guard = 0;
    while (cur !== -1 && guard++ < N + 8) { chain.push(ptOf(cur)); cur = prev[cur]; }
    chain.reverse();
    var out = [{ x: sx, z: sz }];
    function push(q) { var last = out[out.length - 1]; if (Math.hypot(q.x - last.x, q.z - last.z) > 1.2) out.push({ x: q.x, z: q.z }); }
    for (var c = 0; c < chain.length; c++) push(chain[c]);
    push({ x: tx, z: tz });
    if (out.length < 2) out.push({ x: tx, z: tz });
    return out;
  };
  Mp.pathLength = function (path) { var L = 0; for (var i = 0; i < path.length - 1; i++) L += Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z); return L; };

  // ---------- 坐标换算 ----------
  function cssW() { return window.innerWidth; }
  function cssH() { return window.innerHeight; }
  Mp.sx = function (x) { var v = Mp.view; return cssW() / 2 + (x - v.cx) * v.s - (Mp.sideOpen ? 130 : 0); };
  Mp.sy = function (z) { var v = Mp.view; return cssH() / 2 + (z - v.cz) * v.s; };
  Mp.wx = function (px) { var v = Mp.view; return v.cx + (px - cssW() / 2 + (Mp.sideOpen ? 130 : 0)) / v.s; };
  Mp.wz = function (py) { var v = Mp.view; return v.cz + (py - cssH() / 2) / v.s; };

  // ---------- 初始化 ----------
  Mp.init = function (scene) {
    this.scene = scene;
    this.buildGraph();
    var ui = document.getElementById('ui');
    var cv = document.createElement('canvas'); cv.id = 'mapCanvas';
    ui.appendChild(cv);
    this.canvas = cv; this.ctx = cv.getContext('2d');
    var bar = document.createElement('div'); bar.id = 'mapTopBar';
    bar.innerHTML = '<div class="mtop"><b id="mapTitle">方岛地图</b><span class="mhint" id="mapHint">拖动平移 · 滚轮缩放 · 点地图设目的地</span><span class="mhint" id="mapSelHint"></span><button class="mexit ghost" id="mapClearBtn">清除导航</button><button class="mexit ghost" id="mapFitBtn">全图</button><button class="mexit" id="mapCloseBtn">退出地图 (M)</button></div>';
    ui.appendChild(bar);
    this.bar = bar;
    var self = this;
    bar.querySelector('#mapCloseBtn').addEventListener('click', function () { self.close(); });
    bar.querySelector('#mapClearBtn').addEventListener('click', function () {
      if (XF.game) XF.game.setNav(null);
      self.picked = null; self.path = null; self.pathLen = 0;
      self._setHint('');
      self.renderList(); self.rebuild3D();
    });
    bar.querySelector('#mapFitBtn').addEventListener('click', function () { self.fitAll(); });

    var side = document.createElement('div'); side.id = 'mapSide';
    side.innerHTML = '<div class="ms-head"><b>去哪儿</b><span>按距离排序</span></div><div class="ms-search"><input id="mapSearch" type="text" placeholder="搜索地点 / 车站 / 店铺…" autocomplete="off"></div><div class="ms-tabs" id="mapTabs"><i class="on" data-k="all">全部</i><i data-k="home">回家</i><i data-k="shop">商店</i><i data-k="park">公园</i><i data-k="station">交通</i><i data-k="school">学校</i></div><div class="ms-list" id="mapList"></div>';
    ui.appendChild(side);
    this.side = side; this.listEl = side.querySelector('#mapList');
    this.searchEl = side.querySelector('#mapSearch');
    if (this.searchEl) {
      this.searchEl.addEventListener('input', function () { self.q = self.searchEl.value.trim(); self.renderList(); });
      this.searchEl.addEventListener('keydown', function (e) { e.stopPropagation(); });
    }
    side.querySelector('#mapTabs').addEventListener('click', function (e) {
      var t = e.target.closest('i'); if (!t) return;
      side.querySelectorAll('#mapTabs i').forEach(function (n) { n.classList.remove('on'); });
      t.classList.add('on'); self.tab = t.getAttribute('data-k'); self.renderList();
    });

    var zb = document.createElement('div'); zb.id = 'mapZoom';
    zb.innerHTML = '<button id="mzIn" title="放大">＋</button><button id="mzOut" title="缩小">－</button><button id="mzMe" title="回到小方">◎</button>';
    ui.appendChild(zb);
    zb.querySelector('#mzIn').addEventListener('click', function () { self.zoomAt(cssW() / 2, cssH() / 2, 1.35); });
    zb.querySelector('#mzOut').addEventListener('click', function () { self.zoomAt(cssW() / 2, cssH() / 2, 0.74); });
    zb.querySelector('#mzMe').addEventListener('click', function () {
      var P = XF.player; if (!P) return;
      self.view.cx = P.x; self.view.cz = P.z;
      if (self.view.s < 0.9) self.view.s = 0.9;
    });

    // 拖动平移 + 点击选点
    var drag = { on: false, lx: 0, ly: 0, moved: 0 };
    cv.addEventListener('mousedown', function (e) {
      if (!self.vis) return;
      drag.on = true; drag.lx = e.clientX; drag.ly = e.clientY; drag.moved = 0;
    });
    window.addEventListener('mousemove', function (e) {
      if (!self.vis || !drag.on) return;
      var dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
      drag.lx = e.clientX; drag.ly = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      self.view.cx -= dx / self.view.s; self.view.cz -= dy / self.view.s;
    });
    window.addEventListener('mouseup', function (e) {
      if (!self.vis || !drag.on) return;
      drag.on = false;
      if (drag.moved < 7) self.pickAt(self.wx(e.clientX), self.wz(e.clientY));
    });
    cv.addEventListener('wheel', function (e) {
      if (!self.vis) return;
      e.preventDefault();
      self.zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 0.86 : 1.16);
    }, { passive: false });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('resize', function () { if (self.vis) self.resize(); });

    this.pathGroup = new THREE.Group(); this.pathGroup.name = 'navPath'; scene.add(this.pathGroup);
    this.navKey = '';
    this._ready = true;
  };

  Mp.resize = function () {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cv = this.canvas;
    cv.width = Math.round(cssW() * dpr); cv.height = Math.round(cssH() * dpr);
    cv.style.width = cssW() + 'px'; cv.style.height = cssH() + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.dpr = dpr;
  };

  // R31：三张大地图——按玩家当前所在区域自动切到方岛 / 康岛 / 天空王国专属地图
  Mp.detectRegion = function () {
    var P = XF.player; if (!P) return 'fang';
    var KD = XF.world && XF.world.kangdao;
    if (KD && KD.contains && KD.contains(P.x, P.z)) return 'kangdao';
    if (XF.world && XF.world.skycity && XF.world.skycity.contains && XF.world.skycity.contains(P.x, P.z)) return 'sky';
    return 'fang';
  };
  Mp.REGION = {
    fang: { title: '方岛地图', sub: '拖动平移 · 滚轮缩放 · 点地图设目的地', b: [-1265, 1555, -930, 1440] },
    kangdao: { title: '康岛地图', sub: '果冻海十岛 · 缆车 / 接驳船 / 真空管道列车', b: [-9760, -7690, 2020, 3230] },
    sky: { title: '天空王国 · 新城地图', sub: '云海之上 · 环新城线大巴 · 观云台', b: [5950, 6450, 2185, 2775] }
  };
  Mp.fitAll = function () {
    var rg = Mp.REGION[this.region || 'fang'] || Mp.REGION.fang;
    var x0 = rg.b[0], x1 = rg.b[1], z0 = rg.b[2], z1 = rg.b[3];
    var w = cssW() - (this.sideOpen ? 300 : 60), h = cssH() - 150;
    this.view.s = Math.min(w / (x1 - x0), h / (z1 - z0));
    this.view.cx = (x0 + x1) / 2; this.view.cz = (z0 + z1) / 2;
  };

  Mp.zoomAt = function (px, py, f) {
    this._anim = null;
    var wx = this.wx(px), wz = this.wz(py);
    this.view.s = Math.max(0.16, Math.min(3.4, this.view.s * f));
    var w = cssW();
    this.view.cx = wx - (px - w / 2 + (this.sideOpen ? 130 : 0)) / this.view.s;
    this.view.cz = wz - (py - cssH() / 2) / this.view.s;
  };

  Mp.buildCoast = function () {
    var T = XF.world.terrain;
    if (!T || !T.sd) return;
    var rings = [[], []];
    var C0 = { x: 155, z: 215 };
    for (var a = 0; a < 360; a += 1.5) {
      var th = a * Math.PI / 180, dx = Math.cos(th), dz = Math.sin(th);
      [0, -95].forEach(function (lev, ri) {
        var lo = 0, hi = 2700;
        for (var it = 0; it < 22; it++) {
          var mid = (lo + hi) / 2;
          if (T.sd(C0.x + dx * mid, C0.z + dz * mid) > lev) hi = mid; else lo = mid;
        }
        var rr = (lo + hi) / 2; rings[ri].push([C0.x + dx * rr, C0.z + dz * rr]);
      });
    }
    this._coast = rings;
    // R14：西侧栖霞海岸绿道（草坪带）+ 一条窄沙带（真实地形采样，和场景里一致）
    var lawn = [], sand = [];
    if (T.heightAt) {
      for (var wx = -1004; wx <= -256; wx += 16) {
        var sz = 1150; while (sz < 1430 && !(T.sd(wx, sz) > 0)) sz += 1;
        var wz = sz; while (wz < 1460 && T.heightAt(wx, wz) > -1.36) wz += 1;
        lawn.push([wx, sz - 4]); sand.push([wx, sz - 1, wz]);
      }
    }
    this._westLawn = lawn; this._westSand = sand;
  };

  // ---------- 开 / 关 ----------
  Mp.open = function () {
    if (this.vis) return;
    var P = XF.player;
    this.vis = true;
    this.sideOpen = true;
    // R31：根据玩家所在区域切地图（方岛 / 康岛 / 天空王国）
    this.region = this.detectRegion();
    var rg = Mp.REGION[this.region] || Mp.REGION.fang;
    var ttl = this.bar && this.bar.querySelector('#mapTitle'); if (ttl) ttl.textContent = rg.title;
    var hnt = this.bar && this.bar.querySelector('#mapHint'); if (hnt) hnt.textContent = rg.sub;
    this.resize();
    if (!this._coast) this.buildCoast();
    this.fitAll();
    var to = { cx: this.view.cx, cz: this.view.cz, s: this.view.s };
    var from = { cx: P ? P.x : to.cx, cz: P ? P.z : to.cz, s: Math.max(1.7, to.s * 4) };
    this.view.cx = from.cx; this.view.cz = from.cz; this.view.s = from.s;
    this._anim = { t: 0, from: from, to: to };
    this.view.cx = from.cx; this.view.cz = from.cz; this.view.s = from.s;
    // 先让画面里的镜头真的抬起来（像无人机升空），升完后 2D 地图再淡入
    var cam = XF.engine && XF.engine.camera;
    if (P && cam) {
      this._fly = { t: 0, dur: 0.62, p0: cam.position.clone(), q0: cam.quaternion.clone() };
      P.cameraLocked = true; P.firstPerson = false;
      this.canvas.classList.remove('on');
      this.canvas.style.opacity = '0';
    } else {
      this.canvas.classList.add('on');
    }
    this.bar.classList.add('on');
    this.side.classList.add('on');
    var zbEl = document.getElementById('mapZoom'); if (zbEl) zbEl.classList.add('on');
    if (XF.player) { XF.player.inputLocked = true; XF.player.vx = XF.player.vz = 0; }
    if (XF.input) XF.input.releaseLock();
    var hud = document.getElementById('hud'); if (hud) hud.classList.add('mapmode');
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    var nav = XF.game && XF.game.nav;
    if (nav) {
      var np = null, nd = 1e9;
      this._poisOfRegion().forEach(function (p) { var dd = Math.hypot(p.x - nav.x, p.z - nav.z); if (dd < nd) { nd = dd; np = p; } });
      var nm = (np && nd < 80) ? np.name : (nav.name && nav.name.length <= 12 ? nav.name : '目的地');
      this.picked = { x: nav.x, z: nav.z, name: nm };
    } else this.picked = null;
    this._recalcPreview();
    this.renderList();
  };

  Mp.close = function () {
    if (!this.vis) return;
    this.vis = false;
    this.canvas.classList.remove('on');
    this.canvas.style.opacity = '';
    this._fly = null;
    this.bar.classList.remove('on');
    this.side.classList.remove('on');
    var zbEl = document.getElementById('mapZoom'); if (zbEl) zbEl.classList.remove('on');
    var hud = document.getElementById('hud'); if (hud) hud.classList.remove('mapmode');
    if (XF.player && !(XF.ui.dialogue && XF.ui.dialogue.isOpen()) && !(XF.ui.phone && XF.ui.phone.open) && !(XF.ui.settings && XF.ui.settings.vis)) {
      XF.player.inputLocked = false; XF.player.camSnap = true;
    }
    if (XF.audio && XF.audio.ready) XF.audio.sfx('uiBack');
    this.rebuild3D();
  };
  Mp.toggle = function () { this.vis ? this.close() : this.open(); };

  // ---------- 选点 ----------
  Mp._poisOfRegion = function () {
    var rg = this.region || 'fang';
    if (rg === 'fang') return (XF.data.pois || []);
    return Mp._REGION_POIS[rg] || [];
  };
  Mp.pickAt = function (wx, wz) {
    var near = null, nd = 1e9;
    this._poisOfRegion().forEach(function (p) { var d = Math.hypot(p.x - wx, p.z - wz); if (d < nd) { nd = d; near = p; } });
    var thresh = 22 / this.view.s;
    var snap = (near && nd < thresh) ? near : null;
    if (snap) this.choose(snap);
    else this.choose({ x: wx, z: wz, name: '地图标记点' });
  };

  Mp.choose = function (p) {
    this.picked = { x: p.x, z: p.z, name: p.name };
    this._recalcPreview();
    if (XF.game) XF.game.setNav({ x: p.x, z: p.z, name: p.name });
    this.renderList();
    if (XF.ui.hud) XF.ui.hud.toast('导航：<b>' + p.name + '</b> · ' + Math.round(this.pathLen) + ' 米');
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
  };

  Mp._recalcPreview = function () {
    var P = XF.player;
    if (!this.picked || !P) { this.path = null; this.pathLen = 0; this._setHint(''); return; }
    if ((this.region || 'fang') !== 'fang') {
      // 康岛 / 天空王国：不做方岛路网寻路，直接直线距离 + 交通提示
      this.path = null;
      this.pathLen = Math.hypot(this.picked.x - P.x, this.picked.z - P.z);
      var tip = this.region === 'kangdao' ? '直线距离（跨岛请到码头/缆车站）' : '直线距离';
      this._setHint('导航：' + this.picked.name + ' · ' + Math.round(this.pathLen) + ' 米 · ' + tip);
      this.rebuild3D();
      return;
    }
    this.path = Mp.findPath(P.x, P.z, this.picked.x, this.picked.z);
    this.pathLen = Mp.pathLength(this.path);
    var mins = Math.max(1, Math.round(this.pathLen / 1.35 / 60));
    this._setHint('导航：' + this.picked.name + ' · ' + Math.round(this.pathLen) + ' 米 · 步行 ' + mins + ' 分钟');
    this.rebuild3D();
  };
  Mp._setHint = function (t) { var h = this.bar && this.bar.querySelector('#mapSelHint'); if (h) h.textContent = t; };

  Mp.renderList = function () {
    if (!this.listEl) return;
    var P = XF.player; if (!P) return;
    var tab = this.tab || 'all';
    var mapKind = { home: ['home'], shop: ['shop'], park: ['park', 'landmark'], station: ['station', 'tower'], school: ['school'] };
    var items = this._poisOfRegion().filter(function (p) { return !!p.kind; }).slice();
    if (tab !== 'all') items = items.filter(function (p) { return (mapKind[tab] || []).indexOf(p.kind) >= 0; });
    if (this.q) { var q = this.q.toLowerCase(); items = items.filter(function (p) { return (p.name + ' ' + (p.sub || '') + ' ' + (p.area || '')).toLowerCase().indexOf(q) >= 0; }); }
    items.forEach(function (p) { p._d = Math.hypot(p.x - P.x, p.z - P.z); });
    items.sort(function (a, b) { return a._d - b._d; });
    items = items.slice(0, 48);
    var self = this, html = '';
    items.forEach(function (p, i) {
      var col = POI_COL[p.kind] || '#2aa7d4';
      var mins = Math.max(1, Math.round(p._d / 1.35 / 60));
      var on = self.picked && Math.abs(self.picked.x - p.x) < 1 && Math.abs(self.picked.z - p.z) < 1;
      var kindTxt = p.kind === 'home' ? '住宅' : p.kind === 'shop' ? '店铺' : p.kind === 'park' ? '公园' : p.kind === 'station' ? '车站' : p.kind === 'school' ? '学校' : p.kind === 'tower' ? '观光塔' : p.kind === 'plaza' ? '广场' : '地标';
      var subTxt = p.sub ? (' · ' + p.sub) : '';
      html += '<div class="ms-row' + (on ? ' on' : '') + '" data-i="' + i + '"><span class="ms-dot" style="background:' + col + '"></span><div class="ms-main"><b>' + p.name + '</b><small>' + kindTxt + subTxt + '</small></div><div class="ms-tail"><b>' + (p._d > 950 ? (p._d / 1000).toFixed(1) + 'km' : Math.round(p._d) + 'm') + '</b><small>' + mins + ' 分钟</small></div></div>';
    });
    this.listEl.innerHTML = html || '<div class="ms-empty">这一类暂时没有地点</div>';
    this._rows = items;
    this.listEl.querySelectorAll('.ms-row').forEach(function (row) {
      row.addEventListener('click', function (e) {
        e.stopPropagation();
        var p = self._rows[parseInt(row.getAttribute('data-i'), 10)];
        if (!p) return;
        self.choose(p);
        self.view.cx = p.x; self.view.cz = p.z;
        if (self.view.s < 0.5) self.view.s = 1.0;
      });
    });
  };

  // ---------- 画图 ----------
  var POI_COL = { home: '#e8a23a', shop: '#2aa7d4', park: '#3fae74', station: '#69737c', school: '#e08a2c', tower: '#d46aa8', plaza: '#4cb6d8', landmark: '#8a97a3' };

  Mp.draw = function (now) {
    var ctx = this.ctx, w = cssW(), h = cssH(), v = this.view;
    if (this.region === 'kangdao') { Mp.drawKangdao(ctx, w, h, now); return; }
    if (this.region === 'sky') { Mp.drawSky(ctx, w, h, now); return; }
    ctx.fillStyle = '#d7ebf6'; ctx.fillRect(0, 0, w, h);
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(150,205,230,.22)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    if (this._coast) {
      ctx.fillStyle = '#f3e5c4';
      ctx.beginPath();
      this._coast[0].forEach(function (p, i) { i ? ctx.lineTo(Mp.sx(p[0]), Mp.sy(p[1])) : ctx.moveTo(Mp.sx(p[0]), Mp.sy(p[1])); });
      ctx.closePath(); ctx.fill();
      // R18：海岸线以内 95m 是城区外的荒岛荒野（草丘/野林）——地图上也画成荒野绿
      ctx.fillStyle = '#cfe3b2';
      ctx.beginPath();
      this._coast[1].forEach(function (p, i) { i ? ctx.lineTo(Mp.sx(p[0]), Mp.sy(p[1])) : ctx.moveTo(Mp.sx(p[0]), Mp.sy(p[1])); });
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(206,190,150,.75)'; ctx.lineWidth = 1.2; ctx.stroke();
      // 城区（建成区）只在岛中部一块 + 南侧海滨带：裁在荒野环以内再铺城区底色
      ctx.save();
      ctx.beginPath();
      this._coast[1].forEach(function (p, i) { i ? ctx.lineTo(Mp.sx(p[0]), Mp.sy(p[1])) : ctx.moveTo(Mp.sx(p[0]), Mp.sy(p[1])); });
      ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#edf0f0';
      ctx.fillRect(Mp.sx(-1110), Mp.sy(-790), (1312 + 1110) * v.s, (1100 + 790) * v.s);
      ctx.fillRect(Mp.sx(-1012), Mp.sy(1090), (760 + 1012) * v.s, (1342 - 1090) * v.s);
      ctx.restore();
    }

    // 栖霞海岸绿道草坪带 + 一条窄沙带
    var wl = this._westLawn, ws = this._westSand;
    if (wl && wl.length) {
      function band(pzA, pzB, fill) {
        ctx.fillStyle = fill; ctx.beginPath();
        for (var i = 0; i < wl.length; i++) { var px = Mp.sx(wl[i][0]), py = Mp.sy(pzA(wl[i])); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        for (var j = wl.length - 1; j >= 0; j--) ctx.lineTo(Mp.sx(wl[j][0]), Mp.sy(pzB(wl[j])));
        ctx.closePath(); ctx.fill();
      }
      band(function (p) { return 1060; }, function (p) { return p[1]; }, '#d2e9c4');
      band(function (p) { return p[1]; }, function (p) { return ws[wl.indexOf(p)][2]; }, '#f4e3bd');
    }

    var parks = (XF.world.city && XF.world.city.parks) || [];
    ctx.fillStyle = '#d5ebd2';
    parks.forEach(function (pk) {
      var x = Mp.sx(pk.x0), y = Mp.sy(pk.z0), ww = (pk.x1 - pk.x0) * v.s, hh = (pk.z1 - pk.z0) * v.s;
      if (x + ww < 0 || y + hh < 0 || x > w || y > h) return;
      ctx.fillRect(x, y, ww, hh);
    });

    var roads = XF.data.roads || [];
    ctx.lineCap = 'round';
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < roads.length; i++) {
        var r = roads[i];
        var wpx = Math.max(1.7, (r.hw * 2) * v.s * (r.main ? 0.85 : 1.0));
        if (wpx < 2 && !r.main) continue;
        ctx.strokeStyle = pass === 0 ? 'rgba(255,255,255,.95)' : (r.main ? '#b3c4d0' : '#cfdae2');
        ctx.lineWidth = pass === 0 ? wpx + 2.2 : wpx;
        ctx.beginPath();
        if (r.dir === 'ew') { ctx.moveTo(Mp.sx(r.from), Mp.sy(r.pos)); ctx.lineTo(Mp.sx(r.to), Mp.sy(r.pos)); }
        else { ctx.moveTo(Mp.sx(r.pos), Mp.sy(r.from)); ctx.lineTo(Mp.sx(r.pos), Mp.sy(r.to)); }
        ctx.stroke();
      }
    }

    var foot = XF.world.city && XF.world.city.foot;
    if (foot && v.s > 0.2) {
      ctx.fillStyle = 'rgba(188,204,217,.95)';
      for (var b = 0; b < foot.length; b++) {
        var bb = foot[b];
        var bx = Mp.sx(bb.x - bb.w / 2), bz = Mp.sy(bb.z - bb.d / 2);
        var bw = bb.w * v.s, bd = bb.d * v.s;
        if (bx + bw < 0 || bz + bd < 0 || bx > w || bz > h) continue;
        ctx.fillRect(bx, bz, Math.max(1.4, bw), Math.max(1.4, bd));
      }
    }

    // 道路名（放大后显示主要道路名）
    if (v.s > 0.52) {
      ctx.font = '600 11px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var ri = 0; ri < roads.length; ri++) {
        var rr = roads[ri]; if (!rr.name) continue;
        var mid = (rr.from + rr.to) / 2;
        var rx = rr.dir === 'ew' ? mid : rr.pos, rz = rr.dir === 'ew' ? rr.pos : mid;
        var px0 = Mp.sx(rx), py0 = Mp.sy(rz);
        if (px0 < 40 || px0 > w - 40 || py0 < 90 || py0 > h - 60) continue;
        var tw0 = ctx.measureText(rr.name).width;
        ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.fillRect(px0 - tw0 / 2 - 4, py0 - 8, tw0 + 8, 16);
        ctx.fillStyle = rr.main ? '#3a6c84' : '#5d7f92';
        ctx.fillText(rr.name, px0, py0 + 0.5);
      }
    }

    // 区域名（栖霞社区 / 市中心 / 学城 / 海滨 / 老城区 …）
    var areas = XF.data.areas || [];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var ai = 0; ai < areas.length; ai++) {
      var ar = areas[ai], ax = Mp.sx(ar.x), ay = Mp.sy(ar.z);
      if (ax < -80 || ax > w + 80 || ay < 60 || ay > h - 40) continue;
      var ajs = Math.max(18, Math.min(34, 150 * v.s)); ajs = Math.max(13, Math.min(30, 250 * v.s));
      ctx.font = '800 ' + Math.round(ajs) + 'px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
      ctx.fillStyle = 'rgba(38,86,108,.20)';
      ctx.fillText(ar.name, ax, ay);
    }

    if (this.path && this.path.length > 1) {
      var self = this;
      [['rgba(255,255,255,.95)', 9], ['#ff9a1a', 5]].forEach(function (pp) {
        ctx.strokeStyle = pp[0]; ctx.lineWidth = pp[1]; ctx.lineJoin = 'round';
        ctx.beginPath();
        self.path.forEach(function (p, i) { i ? ctx.lineTo(Mp.sx(p.x), Mp.sy(p.z)) : ctx.moveTo(Mp.sx(p.x), Mp.sy(p.z)); });
        ctx.stroke();
      });
    }

    var pois = XF.data.pois || [];
    var labels = v.s > 0.3;
    var major = { home: 1, station: 1, tower: 1, plaza: 1 };
    for (var k = 0; k < pois.length; k++) {
      var p = pois[k], px = Mp.sx(p.x), py = Mp.sy(p.z);
      if (px < -40 || px > w + 40 || py < -40 || py > h + 40) continue;
      var big = labels || major[p.kind];
      ctx.fillStyle = '#fff';
      if (p.kind === 'station') {
        // 车站：圆角方块图标
        var sz0 = big ? 5.2 : 3.8; ctx.beginPath();
        ctx.moveTo(px - sz0 + 1.5, py - sz0); ctx.lineTo(px + sz0 - 1.5, py - sz0); ctx.quadraticCurveTo(px + sz0, py - sz0, px + sz0, py - sz0 + 1.5);
        ctx.lineTo(px + sz0, py + sz0 - 1.5); ctx.quadraticCurveTo(px + sz0, py + sz0, px + sz0 - 1.5, py + sz0);
        ctx.lineTo(px - sz0 + 1.5, py + sz0); ctx.quadraticCurveTo(px - sz0, py + sz0, px - sz0, py + sz0 - 1.5);
        ctx.lineTo(px - sz0, py - sz0 + 1.5); ctx.quadraticCurveTo(px - sz0, py - sz0, px - sz0 + 1.5, py - sz0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = POI_COL[p.kind] || '#69737c';
        ctx.fillRect(px - sz0 + 2.2, py - sz0 + 2.2, (sz0 - 2.2) * 2, (sz0 - 2.2) * 2);
      } else {
        ctx.beginPath(); ctx.arc(px, py, big ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = POI_COL[p.kind] || '#2aa7d4'; ctx.beginPath(); ctx.arc(px, py, big ? 4.2 : 3, 0, Math.PI * 2); ctx.fill();
      }
      if (big) {
        ctx.font = '600 12px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        var tw = ctx.measureText(p.name).width;
        ctx.fillStyle = 'rgba(255,255,255,.86)';
        ctx.fillRect(px + 9, py - 9, tw + 8, 18);
        ctx.fillStyle = '#25505f'; ctx.fillText(p.name, px + 13, py + 0.5);
      }
    }

    if (this.picked) {
      var gx = Mp.sx(this.picked.x), gy = Mp.sy(this.picked.z);
      var pulse = 0.5 + 0.5 * Math.sin(now * 0.004);
      ctx.strokeStyle = 'rgba(255,154,26,' + (0.5 - pulse * 0.28) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(gx, gy, 12 + pulse * 8, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ff9a1a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(gx, gy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(gx, gy, 3, 0, Math.PI * 2); ctx.fill();
    }

    var P = XF.player;
    if (P) {
      var mx = Mp.sx(P.x), my = Mp.sy(P.z);
      // 人在云上中转站（岛外）时，把小方钉在岛的边缘，并标注一句，免得图上找不到自己
      var offIsland = !(P.x > -1480 && P.x < 1800 && P.z > -1300 && P.z < 1720);
      if (offIsland) {
        mx = Math.min(w - 40, Math.max(40, mx));
        my = Math.min(h - 60, Math.max(40, my));
      }
      var yaw = P.yaw || 0;
      ctx.save(); ctx.translate(mx, my); ctx.rotate(-yaw);
      var grd = ctx.createRadialGradient(0, 0, 1, 0, 0, 26);
      grd.addColorStop(0, 'rgba(20,196,238,.45)'); grd.addColorStop(1, 'rgba(20,196,238,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 26, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#14c4ee'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(mx, my, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = '700 12px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var tw2 = ctx.measureText('小方').width;
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(mx - tw2 / 2 - 5, my + 12, tw2 + 10, 18);
      ctx.fillStyle = '#0f6f8c'; ctx.fillText('小方', mx, my + 21.5);
      if (offIsland) {
        var lb = '你还在云上中转站';
        ctx.font = '700 12px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
        var lw = ctx.measureText(lb).width;
        var lx = Math.min(w - 14 - lw / 2, Math.max(14 + lw / 2, mx));
        ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fillRect(lx - lw / 2 - 8, my - 40, lw + 16, 22);
        ctx.fillStyle = '#0f6f8c'; ctx.fillText(lb, lx, my - 29);
      }
    }

    // 图例（左下角）
    (function () {
      var lg = [['home', '住宅'], ['shop', '商店'], ['park', '公园'], ['station', '车站'], ['school', '学校'], ['tower', '观光塔'], ['landmark', '地标']];
      var x0 = 24, y0 = h - 78;
      ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.strokeStyle = 'rgba(20,120,160,.18)'; ctx.lineWidth = 1;
      var lw = 0; ctx.font = '600 11px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
      lg.forEach(function (it) { lw += ctx.measureText(it[1]).width + 26; });
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y0, lw + 14, 26, 8) : ctx.rect(x0, y0, lw + 14, 26); ctx.fill(); ctx.stroke();
      var cur = x0 + 10; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      lg.forEach(function (it) {
        ctx.fillStyle = POI_COL[it[0]] || '#2aa7d4'; ctx.beginPath(); ctx.arc(cur + 4, y0 + 13, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2a586c'; ctx.fillText(it[1], cur + 12, y0 + 13.5);
        cur += ctx.measureText(it[1]).width + 26;
      });
    })();

    // 指北针
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = 'rgba(20,120,160,.22)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(w - 46, 96, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b6a86'; ctx.font = '700 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', w - 46, 92); ctx.fillRect(w - 47, 98, 2, 9);
    ctx.restore();

    var barW = 60 * v.s;
    if (barW > 26) {
      ctx.fillStyle = 'rgba(18,74,104,.6)';
      ctx.fillRect(30, h - 34, barW, 3);
      ctx.font = '600 11px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'rgba(18,74,104,.8)';
      ctx.fillText('60m', 30, h - 40);
    }
  };

  // 世界里的导航光点（正常游玩时）
  Mp.rebuild3D = function () {
    if (!this.pathGroup) return;
    var nav = XF.game && XF.game.nav, P = XF.player;
    var kids = this.pathGroup.children;
    while (kids.length) { var c = kids.pop(); if (c.geometry) c.geometry.dispose(); }
    if (!nav || !P) return;
    if (P.x > 5000 || P.y > 150) return;
    // R31：康岛不做方岛路网寻路，只在目的地打一束光柱 + 落点圈
    if ((this.region || this.detectRegion()) === 'kangdao') {
      var gyK = P.y;
      var beamK = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 10, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }));
      beamK.position.set(nav.x, gyK + 5, nav.z); this.pathGroup.add(beamK);
      var ringK = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.5, 28), new THREE.MeshBasicMaterial({ color: 0xff8a00, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
      ringK.rotation.x = -Math.PI / 2; ringK.position.set(nav.x, gyK + 0.2, nav.z); this.pathGroup.add(ringK);
      return;
    }
    var path = this.findPath(P.x, P.z, nav.x, nav.z);
    function groundAt(x, z) { return (XF.world.city && XF.world.city.groundHeight) ? XF.world.city.groundHeight(x, z) : 0; }
    var dotGeo = new THREE.CircleGeometry(0.34, 12); dotGeo.rotateX(-Math.PI / 2);
    var mat = new THREE.MeshBasicMaterial({ color: 0xff8a00, transparent: true, opacity: 0.95, depthWrite: false });
    var mat2 = new THREE.MeshBasicMaterial({ color: 0xffc247, transparent: true, opacity: 0.95, depthWrite: false });
    var step = 5.5, acc = 0, idx = 0;
    for (var k2 = 0; k2 < path.length - 1; k2++) {
      var a2 = path[k2], b2 = path[k2 + 1], L2 = Math.hypot(b2.x - a2.x, b2.z - a2.z); if (L2 < 0.01) continue;
      for (var t = (step - (acc % step)) % step; t < L2; t += step) {
        var f = t / L2, x = a2.x + (b2.x - a2.x) * f, z = a2.z + (b2.z - a2.z) * f;
        if (Math.hypot(nav.x - x, nav.z - z) < 4) continue;
        if (Math.hypot(P.x - x, P.z - z) < 3.2) continue;
        var m = new THREE.Mesh(dotGeo, (idx % 2 === 0) ? mat2 : mat);
        m.position.set(x, groundAt(x, z) + 0.14, z);
        m.scale.setScalar(1 + (idx % 3 === 0 ? 0.45 : 0));
        m.userData.baseY = m.position.y; m.userData.d = idx;
        this.pathGroup.add(m); idx++;
      }
      acc += L2;
    }
    var gy = groundAt(nav.x, nav.z);
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 9, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.set(nav.x, gy + 4.5, nav.z); this.pathGroup.add(beam);
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.5, 28), new THREE.MeshBasicMaterial({ color: 0xff8a00, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(nav.x, gy + 0.16, nav.z); this.pathGroup.add(ring);
  };

  Mp.update = function (dt) {
    if (!XF.game) return;
    if (this.pathGroup) this.pathGroup.visible = !((XF.ui.os && XF.ui.os.vis) || (XF.ui.phone && XF.ui.phone.open));
    if (this.vis) {
      if (this._fly) {
        var fl = this._fly; fl.t += dt;
        var P0 = XF.player, cm = XF.engine && XF.engine.camera;
        var kk = Math.min(1, fl.t / fl.dur), ee = 1 - Math.pow(1 - kk, 3);
        if (P0 && cm) {
          var tx2 = P0.x, tz2 = P0.z;
          var hx = tx2, hy = P0.y + 6 + 165 * ee, hz = tz2 + 118 * ee;
          cm.position.set(fl.p0.x + (hx - fl.p0.x) * ee, fl.p0.y + (hy - fl.p0.y) * ee, fl.p0.z + (hz - fl.p0.z) * ee);
          cm.lookAt(tx2, P0.y + 1.0 - 1.0 * ee, tz2);
        }
        if (kk >= 1) {
          this._fly = null;
          this.canvas.classList.add('on');
          this.canvas.style.opacity = '';
        } else return;
      }
      if (this._anim) {
        var an = this._anim; an.t += dt;
        var k = Math.min(1, an.t / 0.85), e = 1 - Math.pow(1 - k, 3);
        this.view.cx = an.from.cx + (an.to.cx - an.from.cx) * e;
        this.view.cz = an.from.cz + (an.to.cz - an.from.cz) * e;
        this.view.s = an.from.s + (an.to.s - an.from.s) * e;
        if (k >= 1) this._anim = null;
      }
      this.draw(performance.now());
      return;
    }
    var nav = XF.game.nav;
    if (!nav) { if (this.pathGroup && this.pathGroup.children.length) this.rebuild3D(); this.navKey = ''; return; }
    this._t += dt;
    if (this._t > 0.45) {
      this._t = 0;
      var P2 = XF.player;
      var key = nav.x.toFixed(0) + ',' + nav.z.toFixed(0) + ',' + (P2 ? Math.floor(P2.x / 8) + ',' + Math.floor(P2.z / 8) : '');
      if (key !== this.navKey) { this.navKey = key; this.rebuild3D(); }
    }
    if (this.pathGroup) {
      var ch = this.pathGroup.children, tt = performance.now() * 0.003;
      for (var i = 0; i < ch.length; i++) { var m = ch[i]; if (m.userData && m.userData.baseY !== undefined) m.position.y = m.userData.baseY + Math.abs(Math.sin(tt - m.userData.d * 0.7)) * 0.08; }
    }
    var P3 = XF.player;
    if (P3 && !P3.hidden && !nav.chapter && Math.hypot(P3.x - nav.x, P3.z - nav.z) < 6) {
      XF.ui.hud && XF.ui.hud.toast('已到达：<b>' + nav.name + '</b>');
      XF.game.setNav(null);
    }
  };

  // =====================================================================
  // R31：康岛地图 / 天空王国地图（专属 2D 手绘地图）
  // =====================================================================
  var KDX = -8600, KDZ = 2600, SKX = 6200, SKZ = 2400;
  var KD_NAMES = { main: '康岛主岛', hub: '中转枢纽', lotus: '莲叶国际换乘港', hotspring: '温泉岛', aurora: '极光岛', volcano: '火山岛', green: '绿坪', food: '风味岛', happy: '欢乐岛', explore: '探险岛' };
  var KD_FILL = { main: '#7ed16b', hub: '#cfd8de', lotus: '#b9e8d3', hotspring: '#79c97a', aurora: '#bfe6f2', volcano: '#8f9282', green: '#72d066', food: '#97d67e', happy: '#86d77a', explore: '#6cc48a' };
  Mp._REGION_POIS = {
    kangdao: [
      { x: KDX - 40, z: KDZ - 125, name: '康岛国际大酒店', kind: 'home', sub: '23 层云端酒店 · 3F 缆车站', area: '主岛' },
      { x: KDX + 290, z: KDZ + 42, name: '康岛大马戏团 · 游乐园', kind: 'park', sub: '摩天轮/过山车/大马戏', area: '主岛' },
      { x: KDX + 85, z: KDZ + 274, name: '金沙海滩', kind: 'park', sub: '果冻海 · 沙堡 · 浮潜', area: '主岛' },
      { x: KDX + 46, z: KDZ - 9.6, name: '康岛主岛站 · 环岛缆车', kind: 'station', sub: '环岛观光线', area: '主岛' },
      { x: KDX - 505, z: KDZ + 200, name: '莲叶国际换乘港', kind: 'station', sub: '海上平台 · 贝壳屋顶航站楼', area: '莲叶岛' },
      { x: KDX - 1000, z: KDZ + 140, name: '康岛中转枢纽', kind: 'station', sub: '缆车顶层站 · 真空管道列车', area: '枢纽' },
      { x: KDX - 290, z: KDZ - 430, name: '温泉岛', kind: 'park', sub: '绿荫温泉 · 水上乐园', area: '温泉岛' },
      { x: KDX + 50, z: KDZ - 450, name: '极光穹顶', kind: 'park', sub: '室内滑雪场', area: '极光岛' },
      { x: KDX + 480, z: KDZ - 420, name: '火山岛', kind: 'park', sub: '火山口观景台 · 泥浆池', area: '火山岛' },
      { x: KDX - 420, z: KDZ + 310, name: '绿坪', kind: 'park', sub: '野餐 · 露营', area: '绿坪' },
      { x: KDX + 40, z: KDZ + 440, name: '风味岛', kind: 'shop', sub: '美食岛 · 接驳船码头', area: '风味岛' },
      { x: KDX + 470, z: KDZ + 310, name: '欢乐岛', kind: 'park', sub: '滑水滑梯 · 充气城堡', area: '欢乐岛' },
      { x: KDX + 610, z: KDZ - 115, name: '探险岛', kind: 'park', sub: '高空索道 · 营地篝火', area: '探险岛' },
      { x: KDX - 150, z: KDZ + 294.5, name: '酒店私家码头 · 接驳船', kind: 'station', sub: '往返风味岛', area: '主岛' },
      { x: KDX + 22, z: KDZ + 318, name: '观光游轮码头', kind: 'station', sub: '康岛观光游轮', area: '主岛' }
    ],
    sky: [
      { x: SKX + 0, z: SKZ - 150, name: '天空王国新城枢纽站', kind: 'station', sub: '1F 售票厅 · 2F 站台', area: '枢纽' },
      { x: SKX + 0, z: SKZ - 172, name: '新生号 · 1 站台', kind: 'station', sub: '开往方岛', area: '枢纽' },
      { x: SKX + 0, z: SKZ + 58, name: '新城广场', kind: 'plaza', sub: '站前广场 · 下沉花园', area: '广场' },
      { x: SKX - 19, z: SKZ + 104, name: '云上街道', kind: 'shop', sub: '云上生活馆 · 方岛特产', area: '街道' },
      { x: SKX - 130, z: SKZ + 152, name: '云巅之光酒店', kind: 'home', sub: '大堂 · 504 客房', area: '西区' },
      { x: SKX + 120, z: SKZ + 150, name: '新生纪纪念馆', kind: 'landmark', sub: '天空王国历史', area: '东区' },
      { x: SKX - 185, z: SKZ + 62, name: '未来规划馆', kind: 'landmark', sub: '未来城市沙盘', area: '西区' },
      { x: SKX + 0, z: SKZ + 330, name: '观云台', kind: 'tower', sub: '海拔 400 米 · 球形观景层', area: '北端' },
      { x: SKX - 16, z: SKZ + 286, name: 'B1 云巅之光北站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX + 16, z: SKZ + 226, name: 'B1 云上街道中站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX - 16, z: SKZ + 168, name: 'B1 观云台北站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX + 16, z: SKZ + 104, name: 'B1 新城市集站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX + 44, z: SKZ + 46, name: 'B1 新城广场东站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX - 44, z: SKZ + 46, name: 'B1 新城广场西站', kind: 'station', sub: '环新城线', area: 'B1 环线' }
    ]
  };
  function mapText(ctx, txt, x, y, size, col, halo, weight, align) {
    ctx.font = (weight || 700) + ' ' + size + 'px "Microsoft YaHei","PingFang SC",system-ui,sans-serif';
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (halo !== false) { ctx.lineWidth = Math.max(2.6, size * 0.26); ctx.strokeStyle = halo || 'rgba(255,255,255,.92)'; ctx.lineJoin = 'round'; ctx.strokeText(txt, x, y); }
    ctx.fillStyle = col; ctx.fillText(txt, x, y);
  }
  function mapPoi(ctx, p, s, big) {
    var x = Mp.sx(p.x), y = Mp.sy(p.z), col = POI_COL[p.kind] || '#2aa7d4';
    var r = big ? 7 : 5.5;
    ctx.beginPath(); ctx.arc(x, y, r + 2.6, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
    if (big) { ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill(); }
    if (big) mapText(ctx, p.name, x, y + r + 16, 13.5, '#0e3f5a', 'rgba(255,255,255,.95)', 700);
  }
  function mapPlayer(ctx, P, now) {
    var x = Mp.sx(P.x), y = Mp.sy(P.z);
    var ph = (now * 0.0016) % 1;
    for (var k = 0; k < 2; k++) { var q = (ph + k * 0.5) % 1; ctx.beginPath(); ctx.arc(x, y, 8 + q * 20, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(0,170,255,' + (0.55 * (1 - q)) + ')'; ctx.lineWidth = 2.4; ctx.stroke(); }
    var dx = -Math.sin(P.yaw), dz = -Math.cos(P.yaw);
    var ang = Math.atan2(dz, dx);
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, -8.5); ctx.lineTo(-3.5, 0); ctx.lineTo(-8, 8.5); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f6fa8'; ctx.lineWidth = 3; ctx.stroke(); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fillStyle = '#1fb6ff'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  }
  function mapNavLine(ctx, P, col) {
    if (!P) return;
    var tx = null, ty = null, nm = '';
    if (Mp.picked) { tx = Mp.picked.x; ty = Mp.picked.z; nm = Mp.picked.name; }
    else if (XF.game && XF.game.nav) { tx = XF.game.nav.x; ty = XF.game.nav.z; nm = XF.game.nav.name; }
    if (tx === null) return;
    var ax = Mp.sx(P.x), ay = Mp.sy(P.z), bx = Mp.sx(tx), by = Mp.sy(ty);
    ctx.save(); ctx.setLineDash([9, 7]); ctx.lineDashOffset = -(performance.now() * 0.02) % 16;
    ctx.strokeStyle = col || 'rgba(255,122,0,.92)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fillStyle = '#ff8a00'; ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.stroke();
    var dist = Math.round(Math.hypot(tx - P.x, ty - P.z));
    mapText(ctx, nm + ' · ' + dist + 'm', bx, by - 22, 13.5, '#7a3a00', 'rgba(255,255,255,.96)', 800);
    ctx.restore();
  }
  function mapCompass(ctx, w, h, dark) {
    var x = w - 72, y = 82;
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fillStyle = dark ? 'rgba(12,30,60,.55)' : 'rgba(255,255,255,.78)'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.strokeStyle = dark ? 'rgba(150,220,255,.6)' : 'rgba(30,110,150,.4)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(6.5, 4); ctx.lineTo(0, 0); ctx.lineTo(-6.5, 4); ctx.closePath(); ctx.fillStyle = '#e8563f'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 21); ctx.lineTo(6.5, -4); ctx.lineTo(0, 0); ctx.lineTo(-6.5, -4); ctx.closePath(); ctx.fillStyle = dark ? 'rgba(220,240,255,.8)' : 'rgba(60,90,110,.7)'; ctx.fill();
    mapText(ctx, 'N', 0, -40, 14, dark ? '#eaf7ff' : '#134a63', dark ? false : 'rgba(255,255,255,.9)', 800);
    ctx.restore();
  }
  function mapScaleBar(ctx, w, h, dark) {
    var s = Mp.view.s, len = 100 * s; // 100m
    while (len > 220) { len /= 2; }
    var x = 28, y = h - 34;
    ctx.save(); ctx.lineWidth = 3;
    ctx.strokeStyle = dark ? 'rgba(230,245,255,.9)' : 'rgba(16,66,90,.85)';
    ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x, y); ctx.lineTo(x + len, y); ctx.lineTo(x + len, y - 6); ctx.stroke();
    mapText(ctx, Math.round(len / s) + ' 米', x + len / 2, y + 12, 12, dark ? '#eaf7ff' : '#10425a', dark ? false : 'rgba(255,255,255,.85)', 700);
    ctx.restore();
  }

  Mp.drawKangdao = function (ctx, w, h, now) {
    var KD = XF.world && XF.world.kangdao; var P = XF.player;
    // 果冻海
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1b96d2'); g.addColorStop(0.42, '#2fbfe3'); g.addColorStop(0.78, '#5fdcEC'); g.addColorStop(1, '#8ff0f2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.globalAlpha = 0.12; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4;
    for (var y = -60; y < h + 60; y += 30) {
      ctx.beginPath();
      for (var x = -24; x <= w + 24; x += 26) { var yy = y + Math.sin((x + now * 0.02) / 80) * 5; if (x === -24) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
      ctx.stroke();
    }
    ctx.restore();
    // 浅滩光晕
    for (var i = 0; i < 5; i++) { var gx = (i * 0.23 + 0.08) * w, gy = ((i * 37) % 60 + 18) / 100 * h; var rg = ctx.createRadialGradient(gx, gy, 0, gx, gy, 160); rg.addColorStop(0, 'rgba(210,255,245,.22)'); rg.addColorStop(1, 'rgba(210,255,245,0)'); ctx.fillStyle = rg; ctx.fillRect(gx - 160, gy - 160, 320, 320); }
    // 岛群（用真实岛屿几何：中心/半径/海岸扰动）
    var ids = (KD && KD.order && KD.isl) ? KD.order.slice() : [];
    ids.sort(function (a, b) { return ((KD.isl[a].rx * KD.isl[a].rz) - (KD.isl[b].rx * KD.isl[b].rz)); });
    ids.forEach(function (id) {
      var isl = KD.isl[id]; if (!isl || !isl.rx) return;
      function trace(scale) {
        var N = 84; ctx.beginPath();
        for (var k = 0; k <= N; k++) { var a = k / N * Math.PI * 2, e = KD.edgeOf ? KD.edgeOf(isl, a) : 1; var lx = isl.cx + Math.cos(a) * isl.rx * e * scale, lz = isl.cz + Math.sin(a) * isl.rz * e * scale; var px = Mp.sx(KDX + lx), py = Mp.sy(KDZ + lz); if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.closePath();
      }
      // 沙滩外环
      ctx.save(); ctx.shadowColor = 'rgba(4,58,92,.45)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 9;
      trace(1.0); ctx.fillStyle = '#f8e9bd'; ctx.fill(); ctx.restore();
      trace(1.0); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.2; ctx.stroke();
      // 草地内芯
      trace(0.86);
      var col = KD_FILL[id] || '#7ed16b';
      ctx.fillStyle = col; ctx.fill();
      trace(0.86); ctx.strokeStyle = 'rgba(255,255,255,.30)'; ctx.lineWidth = 2; ctx.stroke();
      // 主岛细节：游乐园彩色区 + 酒店 + 海滩
      if (id === 'main') {
        var pc = { x: KDX + 290, z: KDZ + 42 };
        ctx.save(); ctx.beginPath(); ctx.ellipse(Mp.sx(pc.x), Mp.sy(pc.z), 150 * Mp.view.s, 176 * Mp.view.s, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,214,120,.42)'; ctx.fill(); ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(230,140,40,.85)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
        mapText(ctx, '🎡 游乐园', Mp.sx(pc.x), Mp.sy(pc.z) + 2, 13, '#8a4a00', 'rgba(255,248,225,.95)', 800);
        // 酒店（白色大方块 + 金色屋顶）
        var hx = Mp.sx(KDX - 40), hy = Mp.sy(KDZ - 125), hs = Mp.view.s;
        ctx.save(); ctx.shadowColor = 'rgba(0,50,80,.4)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(hx - 44 * hs, hy - 30 * hs, 88 * hs, 60 * hs);
        ctx.restore();
        ctx.fillStyle = '#e7b64a'; ctx.fillRect(hx - 48 * hs, hy - 36 * hs, 96 * hs, 9 * hs);
        mapText(ctx, '康岛国际大酒店', hx, hy + 2, 13, '#134a63', 'rgba(255,255,255,.95)', 800);
        // 金沙海滩弧线
        ctx.save(); ctx.beginPath(); ctx.arc(Mp.sx(KDX + 85), Mp.sy(KDZ + 274) + 120 * Mp.view.s, 150 * Mp.view.s, Math.PI * 1.18, Math.PI * 1.82); ctx.strokeStyle = 'rgba(255,236,170,.95)'; ctx.lineWidth = 10 * Mp.view.s; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
      }
      // 岛名
      var nm = KD_NAMES[id] || id;
      var cx = Mp.sx(KDX + isl.cx), cy = Mp.sy(KDZ + isl.cz);
      var fs = id === 'main' ? 26 : (id === 'hub' || id === 'lotus' ? 16 : 16);
      if (id === 'main') mapText(ctx, nm, cx, cy - 70 * Mp.view.s - 10, fs, '#0d4f3a', 'rgba(255,255,255,.96)', 900);
      else mapText(ctx, nm, cx, cy - isl.rz * Mp.view.s - 14, fs, '#0b4a63', 'rgba(255,255,255,.96)', 800);
      // 温泉/滑雪/火山 小图标
      if (id === 'hotspring') mapText(ctx, '♨', cx, cy + 4, 18, '#1c6f4a', false, 700);
      if (id === 'aurora') mapText(ctx, '❄', cx, cy + 4, 18, '#1a6ea8', false, 700);
      if (id === 'volcano') mapText(ctx, '🌋', cx, cy + 4, 17, '#5a3a1a', false, 700);
      if (id === 'happy') mapText(ctx, '🏊', cx, cy + 4, 16, '#1a6ea8', false, 700);
      if (id === 'explore') mapText(ctx, '🪢', cx, cy + 4, 16, '#1c6f4a', false, 700);
      if (id === 'food') mapText(ctx, '🍜', cx, cy + 4, 16, '#8a4a00', false, 700);
      if (id === 'green') mapText(ctx, '⛺', cx, cy + 4, 16, '#1c6f4a', false, 700);
    });
    // 缆车线（白色虚线）+ 接驳船线（青蓝虚线）
    function kdLine(pts, col, dash) {
      ctx.save(); ctx.setLineDash(dash || [7, 6]); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach(function (p, i) { var px = Mp.sx(KDX + p[0]), py = Mp.sy(KDZ + p[1]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke(); ctx.restore();
    }
    [[-40, -93], [-290, -340]].forEach(function () { });
    var hm = [-40, -93];
    [[-290, -340], [161, -400], [372, -352], [-426, 367], [85, 270], [370, 257], [510, -96]].forEach(function (p) { kdLine([hm, p], 'rgba(255,255,255,.8)', [6, 6]); });
    kdLine([[-1000, 112], [-503, 167]], 'rgba(255,255,255,.8)', [6, 6]);
    kdLine([[-503, 167], [46, -9]], 'rgba(255,255,255,.8)', [6, 6]);
    kdLine([[-150, 294], [30, 337]], 'rgba(0,230,255,.95)', [10, 6]);
    // 地标 POI
    Mp._poisOfRegion().forEach(function (p) { var big = Mp.view.s > 0.34; mapPoi(ctx, p, Mp.view.s, big); });
    mapNavLine(ctx, P, 'rgba(255,122,0,.92)');
    if (P) mapPlayer(ctx, P, now);
    mapCompass(ctx, w, h, false); mapScaleBar(ctx, w, h, false);
    // 图例
    ctx.save(); ctx.fillStyle = 'rgba(8,52,78,.62)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(w - 208, h - 88, 184, 62, 12) : ctx.rect(w - 208, h - 88, 184, 62); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(w - 194, h - 66); ctx.lineTo(w - 158, h - 66); ctx.stroke();
    ctx.setLineDash([]); mapText(ctx, '云端缆车', w - 150, h - 66, 12.5, '#eaf8ff', false, 600, 'left');
    ctx.strokeStyle = 'rgba(0,230,255,.95)'; ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.moveTo(w - 194, h - 42); ctx.lineTo(w - 158, h - 42); ctx.stroke(); ctx.setLineDash([]);
    mapText(ctx, '风味岛接驳船', w - 150, h - 42, 12.5, '#eaf8ff', false, 600, 'left');
    ctx.restore();
  };

  Mp.drawSky = function (ctx, w, h, now) {
    var P = XF.player;
    // 高空天色
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#123468'); g.addColorStop(0.42, '#2a67b4'); g.addColorStop(0.78, '#7fbdef'); g.addColorStop(1, '#d6edff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // 星点
    for (var i = 0; i < 70; i++) { var sx = (i * 197.3) % w, sy = (i * 83.7) % (h * 0.55); var tw = 0.35 + 0.35 * Math.sin(now * 0.002 + i); ctx.fillStyle = 'rgba(255,255,255,' + tw * 0.7 + ')'; ctx.fillRect(sx, sy, 1.8, 1.8); }
    // 云海（底部 + 四周云团，缓慢飘动）
    ctx.save();
    for (var c = 0; c < 16; c++) {
      var cx = ((c * 173.5 + now * (6 + c % 4 * 2)) % (w + 420)) - 210, cy = h - 70 - (c % 5) * 34 + Math.sin(now * 0.0006 + c) * 6, rw = 190 + (c % 4) * 60, rh = 54 + (c % 3) * 18;
      var cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rw * 0.62); cg.addColorStop(0, 'rgba(255,255,255,.82)'); cg.addColorStop(0.65, 'rgba(240,250,255,.42)'); cg.addColorStop(1, 'rgba(240,250,255,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    var S = (XF.world && XF.world.skycity) || { x: SKX, y: 320, z: SKZ };
    var s = Mp.view.s;
    // 浮空台体（500 × 590，中心在 local (0,80)）
    var x0 = Mp.sx(S.x - 250), x1 = Mp.sx(S.x + 250), y0 = Mp.sy(S.z - 137), y1 = Mp.sy(S.z + 377);
    ctx.save(); ctx.shadowColor = 'rgba(6,26,66,.55)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 16;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 46); else ctx.rect(x0, y0, x1 - x0, y1 - y0);
    var pg = ctx.createLinearGradient(0, y0, 0, y1); pg.addColorStop(0, '#f7fbff'); pg.addColorStop(0.5, '#e4eef6'); pg.addColorStop(1, '#c7d8e5');
    ctx.fillStyle = pg; ctx.fill(); ctx.restore();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 46); else ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.stroke();
    // 青色灯带描边（夜里像发光托盘 → 这里做科技感呼吸边）
    var pulse = 0.55 + 0.35 * Math.sin(now * 0.0024);
    ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(56,214,255,' + pulse + ')'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0 + 5, y0 + 5, x1 - x0 - 10, y1 - y0 - 10, 40); else ctx.rect(x0 + 5, y0 + 5, x1 - x0 - 10, y1 - y0 - 10); ctx.stroke();
    // 地面铺装网格（淡）
    ctx.save(); ctx.globalAlpha = 0.35; ctx.strokeStyle = '#9db3c6'; ctx.lineWidth = 1;
    for (var lx = -220; lx <= 220; lx += 40) { ctx.beginPath(); ctx.moveTo(Mp.sx(S.x + lx), y0 + 14); ctx.lineTo(Mp.sx(S.x + lx), y1 - 14); ctx.stroke(); }
    for (var lz = -110; lz <= 350; lz += 40) { ctx.beginPath(); ctx.moveTo(x0 + 14, Mp.sy(S.z + lz)); ctx.lineTo(x1 - 14, Mp.sy(S.z + lz)); ctx.stroke(); }
    ctx.restore();
    // 主干道：中央大道（南北）+ 广场横街 + 云上街道
    function road(pts, width, col) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.lineWidth = width * s;
      ctx.beginPath(); pts.forEach(function (p, i) { var px = Mp.sx(S.x + p[0]), py = Mp.sy(S.z + p[1]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke(); ctx.restore();
    }
    road([[0, -137], [0, 58], [0, 290]], 20, '#aebfd0');
    road([[-120, 58], [0, 58], [120, 58]], 16, '#b6c6d5');
    road([[-19, 58], [-19, 110], [-70, 140], [-130, 152]], 12, '#b6c6d5');
    road([[19, 104], [70, 120], [120, 150]], 12, '#b6c6d5');
    road([[0, 290], [0, 330]], 10, '#b6c6d5');
    ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.setLineDash([10, 12]);
    ctx.beginPath(); ctx.moveTo(Mp.sx(S.x), Mp.sy(S.z - 137)); ctx.lineTo(Mp.sx(S.x), Mp.sy(S.z + 290)); ctx.stroke(); ctx.restore();
    // B1 环新城线（发光青蓝环线 + 站点圆点）
    var BUS_ROUTE = [[-9, 300], [-9, 76], [-38, 54], [-70, 26], [-44, -4], [0, -22], [44, -4], [70, 26], [38, 54], [9, 76], [9, 300], [0, 307]];
    var BUS_STOPS = [[-16, 286], [16, 226], [-16, 168], [16, 104], [44, 46], [-44, 46]];
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(56,214,255,.35)'; ctx.lineWidth = 11 * s; ctx.beginPath();
    BUS_ROUTE.forEach(function (p, i) { var px = Mp.sx(S.x + p[0]), py = Mp.sy(S.z + p[1]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = '#1fc9ff'; ctx.lineWidth = 4.5 * s; ctx.setLineDash([12 * s, 8 * s]); ctx.lineDashOffset = -(now * 0.02) % 20; ctx.beginPath();
    BUS_ROUTE.forEach(function (p, i) { var px = Mp.sx(S.x + p[0]), py = Mp.sy(S.z + p[1]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); ctx.stroke();
    ctx.setLineDash([]);
    BUS_STOPS.forEach(function (p) { var px = Mp.sx(S.x + p[0]), py = Mp.sy(S.z + p[1]); ctx.beginPath(); ctx.arc(px, py, 6.5 * Math.max(0.75, s), 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#16a8de'; ctx.stroke(); });
    ctx.restore();
    // —— 建筑 / 地标（矢量图标） ——
    function bldg(lx, lz, bw, bd, col, roof, label, fs) {
      var bx = Mp.sx(S.x + lx - bw / 2), by = Mp.sy(S.z + lz - bd / 2), ww = bw * s, hh = bd * s;
      ctx.save(); ctx.shadowColor = 'rgba(8,32,70,.4)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
      ctx.fillStyle = col; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, ww, hh, 7); else ctx.rect(bx, by, ww, hh); ctx.fill(); ctx.restore();
      if (roof) { ctx.fillStyle = roof; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, ww, Math.max(7, hh * 0.22), 6); else ctx.rect(bx, by, ww, hh * 0.22); ctx.fill(); }
      if (label) mapText(ctx, label, bx + ww / 2, by + hh / 2 + (roof ? hh * 0.12 : 0), fs || 13, '#0e3a5c', 'rgba(255,255,255,.95)', 800);
    }
    // 枢纽站（含站台）
    bldg(0, -170, 150, 64, '#eef5fb', '#2f9cd6', '天空王国新城枢纽站', 15);
    // 雨棚线条
    ctx.save(); ctx.strokeStyle = '#2f9cd6'; ctx.lineWidth = 2; ctx.globalAlpha = 0.6;
    for (var rx = -60; rx <= 60; rx += 20) { ctx.beginPath(); ctx.moveTo(Mp.sx(S.x + rx), Mp.sy(S.z - 196)); ctx.lineTo(Mp.sx(S.x + rx), Mp.sy(S.z - 144)); ctx.stroke(); }
    ctx.restore();
    // 酒店
    bldg(-130, 152, 86, 58, '#fff6e2', '#d9a441', '云巅之光酒店', 14);
    // 纪念馆 / 规划馆
    bldg(120, 150, 80, 56, '#e8f2fb', '#5a8fd8', '新生纪纪念馆', 13);
    bldg(-185, 62, 76, 54, '#eaf7f3', '#3ab28e', '未来规划馆', 13);
    // 观云台（塔）
    var tx = Mp.sx(S.x), ty = Mp.sy(S.z + 330);
    ctx.save(); ctx.beginPath(); ctx.ellipse(tx, ty + 14 * s, 26 * s + 14, 10 * s + 6, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(8,40,80,.28)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(tx - 5, ty + 12); ctx.lineTo(tx - 2.2, ty - 34); ctx.lineTo(tx + 2.2, ty - 34); ctx.lineTo(tx + 5, ty + 12); ctx.closePath(); ctx.fillStyle = '#f4f9ff'; ctx.strokeStyle = '#2f7fc4'; ctx.lineWidth = 2; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(tx, ty - 40, 9, 0, Math.PI * 2); ctx.fillStyle = '#ffd86b'; ctx.strokeStyle = '#2f7fc4'; ctx.lineWidth = 2.4; ctx.fill(); ctx.stroke();
    ctx.restore();
    mapText(ctx, '观云台 · 400m', tx, ty - 58, 14, '#0e3a5c', 'rgba(255,255,255,.95)', 800);
    // 新城广场（圆环广场 + 喷泉点）
    var px0 = Mp.sx(S.x), py0 = Mp.sy(S.z + 58);
    ctx.save(); ctx.beginPath(); ctx.ellipse(px0, py0, 26 * s + 8, 16 * s + 6, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(120,205,240,.55)'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
    // 全岛 POI
    Mp._poisOfRegion().forEach(function (p) { mapPoi(ctx, p, s, s > 0.5 && p.kind !== 'station' ? true : (s > 0.72)); });
    // 缆车 / 大巴小图例标注：B1 站名（缩放大时显示）
    if (s > 0.55) { Mp._REGION_POIS.sky.forEach(function (p) { if (p.area === 'B1 环线') mapText(ctx, p.name.replace('B1 ', ''), Mp.sx(p.x), Mp.sy(p.z) + 20, 11.5, '#0c5a7a', 'rgba(255,255,255,.92)', 600); }); }
    mapNavLine(ctx, P, 'rgba(255,122,0,.92)');
    if (P) mapPlayer(ctx, P, now);
    mapCompass(ctx, w, h, false); mapScaleBar(ctx, w, h, false);
    // 右上角小标：云海之上
    ctx.save(); ctx.fillStyle = 'rgba(10,36,74,.55)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(w - 232, h - 86, 208, 58, 12); else ctx.rect(w - 232, h - 86, 208, 58); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#1fc9ff'; ctx.lineWidth = 4; ctx.setLineDash([10, 6]); ctx.beginPath(); ctx.moveTo(w - 218, h - 68); ctx.lineTo(w - 178, h - 68); ctx.stroke(); ctx.setLineDash([]);
    mapText(ctx, 'B1 环新城线', w - 170, h - 68, 12.5, '#eaf8ff', false, 600, 'left');
    ctx.strokeStyle = '#aebfd0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(w - 218, h - 44); ctx.lineTo(w - 178, h - 44); ctx.stroke();
    mapText(ctx, '主干道 / 云上街道', w - 170, h - 44, 12.5, '#eaf8ff', false, 600, 'left');
  };
})();

