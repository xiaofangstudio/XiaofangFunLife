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
  Mp.sx = function (x) { var v = Mp.view; return cssW() / 2 + (x - v.cx) * v.s + (Mp.sideOpen ? 130 : 0); };
  Mp.sy = function (z) { var v = Mp.view; return cssH() / 2 + (z - v.cz) * v.s; };
  Mp.wx = function (px) { var v = Mp.view; return v.cx + (px - cssW() / 2 - (Mp.sideOpen ? 130 : 0)) / v.s; };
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
    bar.innerHTML = '<div class="mtop"><b id="mapTitle">方岛地图</b><select id="mapRegion" title="切换地图"><option value="fang">方岛</option><option value="kangdao">康岛</option><option value="sky">天空王国</option></select><span class="mhint" id="mapHint">拖动平移 · 滚轮缩放 · 点地图设目的地</span><span class="mhint" id="mapSelHint"></span><button class="mexit ghost" id="mapClearBtn">清除导航</button><button class="mexit ghost" id="mapFitBtn">全图</button><button class="mexit" id="mapCloseBtn">退出地图 (M)</button></div>';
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
    var rgSel = bar.querySelector('#mapRegion');
    if (rgSel) rgSel.addEventListener('change', function () { self.setRegion(rgSel.value, true); });
    // R46：屏幕导航航标（黄色小标，永远渲染：视野内钉在目的地，视野外贴屏幕边缘指方向 + 距离）
    var wp = document.createElement('div'); wp.id = 'navWaypoint'; wp.innerHTML = '<div class="nw-arrow"></div><div class="nw-dot"></div><div class="nw-info"><b></b><span></span></div>';
    ui.appendChild(wp);
    this.wpEl = wp; this.wpName = wp.querySelector('b'); this.wpDist = wp.querySelector('span'); this.wpArrow = wp.querySelector('.nw-arrow');

    var side = document.createElement('div'); side.id = 'mapSide';
    side.innerHTML = '<div class="ms-head"><b>去哪儿</b><span>站点 / 公园 / 地标优先</span></div><div class="ms-search"><input id="mapSearch" type="text" placeholder="搜索地点 / 车站 / 店铺…" autocomplete="off"></div><div class="ms-tabs" id="mapTabs"><i class="on" data-k="key">常用</i><i data-k="all">全部</i><i data-k="home">回家</i><i data-k="park">公园</i><i data-k="station">交通</i><i data-k="landmark">地标</i><i data-k="shop">商店</i><i data-k="school">学校</i><i data-k="people">人物</i></div><div class="ms-list" id="mapList"></div>';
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
  var MAP_HINT = '拖动平移 · 滚轮缩放 · 点地图设目的地';
  Mp.REGION = {
    fang: { title: '方岛地图', sub: MAP_HINT, b: [-1265, 5660, -1010, 2450] },
    kangdao: { title: '康岛地图', sub: MAP_HINT, b: [-9760, -7690, 2020, 3230] },
    sky: { title: '天空王国地图', sub: MAP_HINT, b: [3990, 19010, -3340, 7350] }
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
    this.view.cx = wx - (px - w / 2 - (this.sideOpen ? 130 : 0)) / this.view.s;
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
    var selR = this.bar && this.bar.querySelector('#mapRegion'); if (selR) selR.value = this.region;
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
      var np = nav.npcId ? Mp._findPerson(nav.npcId) : null, nd = 1e9;
      if (!np) this._poisOfRegion().forEach(function (p) { var dd = Math.hypot(p.x - nav.x, p.z - nav.z); if (dd < nd) { nd = dd; np = p; } });
      var nm = (np && (nav.npcId || nd < 18)) ? np.name : (nav.name && nav.name.length <= 12 ? nav.name : '目的地');
      this.picked = { x: nav.x, z: nav.z, name: nm, npcId: nav.npcId || null };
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
  Mp.setRegion = function (rg, user) {
    if (!Mp.REGION[rg]) rg = 'fang';
    this.region = rg;
    var R = Mp.REGION[rg];
    var ttl = this.bar && this.bar.querySelector('#mapTitle'); if (ttl) ttl.textContent = R.title;
    var hnt = this.bar && this.bar.querySelector('#mapHint'); if (hnt) hnt.textContent = R.sub;
    var sel = this.bar && this.bar.querySelector('#mapRegion'); if (sel) sel.value = rg;
    this._anim = null; this._fly = null;
    // 刚打开就立刻换区域时，_fly 会被取消，画布还停在 opacity:0，这里把它拉回来
    if (this.vis) { this.canvas.classList.add('on'); this.canvas.style.opacity = ''; }
    this.fitAll();
    var v = this.view;
    if (this.picked && XF.player) {
      this.picked = null; this.path = null; this.pathLen = 0; this._setHint('');
    }
    this.renderList(); this.rebuild3D();
    if (user && XF.ui.hud) XF.ui.hud.toast('已切换到 <b>' + R.title + '</b>');
  };

  // ---------- 选点 ----------
  // R52：地图上的关键人物——只显示已认识的，点击后导航终点跟随人物实时移动
  var PEOPLE = [
    { id: 'mom', npcId: 'mom', name: '妈妈', sub: '家人 · 工作日白天多在方岛之眼', min: 0 },
    { id: 'dad', npcId: 'dad', name: '爸爸', sub: '家人 · 方岛之眼 / 家里', min: 0 },
    { id: 'fangjia', npcId: 'fangjia', name: '方佳姐姐', sub: '家人 · 大学部', min: 0 },
    { id: 'fangqi', npcId: 'fangqi', name: '方琪', sub: '妹妹 · 家里 / 学校', min: 0 },
    { id: 'lingyue', npcId: 'lingyue', name: '玲阅姐姐', sub: '邻居 · 大学部', min: 0 },
    { id: 'fangfang', npcId: 'fangfang', name: '方方', sub: '死党 · 栖霞社区 18 号', min: 0 },
    { id: 'wangtao', npcId: 'wangtao', name: '王涛', sub: '后期伙伴 · 方岛之眼一带', min: 19 },
    { id: 'cat_q', npcId: 'cat_q', name: '廿七', sub: '三脚橘猫 · 小区附近', min: 26 },
    { id: 'cat_tiger', npcId: 'cat_tiger', name: '小老虎', sub: '狸花猫 · 方方家附近', min: 60 }
  ];
  function knownChapter() {
    var G = XF.game, st = G && G.state, done = (st && st.storyDone) || [];
    var max = 0;
    for (var i = 0; i < done.length; i++) if (done[i] > max) max = done[i];
    if (G && (G.testMode || (st && st.flags && st.flags.freeRoam))) return 999;
    return max;
  }
  Mp._regionAt = function (x, z) {
    var SK = XF.world && XF.world.skycity, KD = XF.world && XF.world.kangdao;
    if (SK && SK.contains && SK.contains(x, z)) return 'sky';
    if (KD && KD.contains && KD.contains(x, z)) return 'kangdao';
    return 'fang';
  };
  Mp._peopleOfRegion = function (rg) {
    var N = XF.actors && XF.actors.npc, know = knownChapter(), out = [];
    if (!N || !N.get) return out;
    PEOPLE.forEach(function (cfg) {
      if (know < cfg.min) return;
      var rec = N.get(cfg.npcId);
      if (!rec || rec.hidden || (rec.group && !rec.group.visible)) return;
      if (!isFinite(rec.x) || !isFinite(rec.z)) return;
      if (Mp._regionAt(rec.x, rec.z) !== rg) return;
      out.push({ id: 'person_' + cfg.id, npcId: cfg.npcId, name: cfg.name, kind: 'person', sub: cfg.sub, area: '人物', x: rec.x, z: rec.z, person: true });
    });
    return out;
  };
  Mp._findPerson = function (npcId) {
    var regions = ['fang', 'sky', 'kangdao'], here = Mp._regionAt(XF.player ? XF.player.x : 0, XF.player ? XF.player.z : 0);
    regions.sort(function (a) { return a === here ? -1 : 0; });
    for (var r = 0; r < regions.length; r++) {
      var list = Mp._peopleOfRegion(regions[r]);
      for (var i = 0; i < list.length; i++) if (list[i].npcId === npcId) return list[i];
    }
    return null;
  };
  Mp._poisOfRegion = function () {
    var rg = this.region || 'fang';
    var base = rg === 'fang' ? ((XF.data && XF.data.pois) || []) : (Mp._REGION_POIS[rg] || []);
    base = base.slice();
    if (rg === 'sky' && Mp.view.s < 0.16) {
      // 全图尺度只把核心区（枢纽/广场/酒店/纪念馆/观云台）那二十多个挤在一起的 POI 收起来，
      // 学院、农场、牧场、湿地、森林、机场、云边新家等全图级地标必须照常显示。
      base = base.filter(function (p) { return !(Math.abs(p.x - SKX) < 260 && p.z > SKZ - 200 && p.z < SKZ + 380); });
      var EX0 = XF.world && XF.world.skyExpanse, names0 = {};
      base.forEach(function (p) { names0[p.name] = 1; });
      if (EX0 && EX0.pois) EX0.pois.forEach(function (p) { if (p && !names0[p.name]) { names0[p.name] = 1; base.push(p); } });
    }
    if (rg === 'sky') {
      var EX = XF.world && XF.world.skyExpanse, names = {};
      base.forEach(function (p) { names[p.name] = 1; });
      if (EX && EX.pois) EX.pois.forEach(function (p) { if (p && !names[p.name]) { names[p.name] = 1; base.push(p); } });
    }
    // R98：导航能导到电驴租还点（用户：「导航什么的也能导航到各地的电驴点之类的」）——
    // 把方岛/康岛的 rental.stations 以「电驴点」形式并入地图 POI（kind='rental'，可点击导航）。
    var RL = XF.world && XF.world.rental;
    if (RL && RL.stations && RL.stations.length) {
      var m2 = [];
      for (var rsi = 0; rsi < RL.stations.length; rsi++) {
        var rs = RL.stations[rsi];
        if (Math.abs(rs.x) < 1500 && rs.z > -1100 && rs.z < 1400) {
          m2.push({ id: 'eg_' + rsi, name: '小方电驴 · 租还点', x: rs.x, z: rs.z, kind: 'rental', area: '电驴', sub: '共享电驴' });
        }
      }
      base = base.concat(m2);
    }
    return base.concat(Mp._peopleOfRegion(rg));
  };
  Mp.pickAt = function (wx, wz) {
    var near = null, nd = 1e9;
    this._poisOfRegion().forEach(function (p) { var d = Math.hypot(p.x - wx, p.z - wz); if (d < nd) { nd = d; near = p; } });
    // R46：吸附只在点击位置真的贴着 POI（屏幕 22px 内且世界距离 ≤14m）才吸附，
    // 不再因为缩得远（1px 几十米）把整片点击都吸到很远的点。
    var thresh = Math.min(14, 22 / this.view.s);
    var snap = (near && nd < thresh) ? near : null;
    if (snap) this.choose(snap);
    else this.choose({ x: wx, z: wz, name: '地图标记点' });
  };

  // R98：导航到海里——用户点地图时点到海面/水里，导航目标就是海里的坐标（路线冲进海）。
  // 这里做一个"落点吸附陆地"：若目标点在水里（地形高度低于海平面或 pad 为空），
  // 就把目标吸附到最近的路网节点/POI，保证导航永远落在地面上。
  Mp._landSnap = function (p) {
    try {
      var T = XF.world && XF.world.terrain, P0 = XF.player;
      var x = p.x, z = p.z;
      var inWater = false;
      if (T && T.heightAt) {
        var h = T.heightAt(x, z);
        var seaY = (T.SEA_Y !== undefined) ? T.SEA_Y : -1.05;
        inWater = h < seaY + 0.05;
        // 方岛主城区方框之外的海域也算水域（主城 x -1000..1312, z -775..1092）
        if (!inWater && (x < -1050 || x > 1350 || z < -820 || z > 1180)) inWater = true;
      }
      if (!inWater) return p;
      // 找最近的路网节点（路网 = 陆地）
      var g = Mp.graph || (Mp.buildGraph(), Mp.graph);
      var best = null, bd = 1e18;
      for (var i = 0; i < g.nodes.length; i++) {
        var nd = g.nodes[i], d = (nd.x - x) * (nd.x - x) + (nd.z - z) * (nd.z - z);
        if (d < bd) { bd = d; best = nd; }
      }
      if (best) { p = { x: best.x, z: best.z, name: p.name || '地图标记点', npcId: p.npcId || null }; }
      return p;
    } catch (e) { return p; }
  };
  Mp.choose = function (p) {
    p = Mp._landSnap(p);
    this.picked = { x: p.x, z: p.z, name: p.name, npcId: p.npcId || null };
    this._recalcPreview();
    if (XF.game) XF.game.setNav({ x: p.x, z: p.z, name: p.name, npcId: p.npcId || null, chapter: !!p.person });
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
    var tab = this.tab || 'key';
    var mapKind = { home: ['home'], shop: ['shop'], park: ['park'], station: ['station'], school: ['school'], tower: ['tower'], plaza: ['plaza'], landmark: ['landmark', 'tower', 'plaza', 'school'], people: ['person'] };
    var KEY_IDS = { mall: 1, digital: 1, bookstore: 1, fengnian_market: 1, hospital: 1, energy: 1, training: 1, pier: 1, tunnel: 1, oldtown: 1, bridge_head: 1, trackcanteen: 1, seaside_park: 1, eye: 1, central_station: 1, plaza: 1, school: 1 };
    var items = this._poisOfRegion().filter(function (p) { return !!p.kind; }).slice();
    if (tab === 'key') items = items.filter(function (p) { return p.kind === 'person' || p.kind === 'station' || p.kind === 'park' || p.kind === 'landmark' || p.kind === 'school' || p.kind === 'tower' || p.kind === 'plaza' || p.kind === 'home' || KEY_IDS[p.id]; });
    else if (tab !== 'all') items = items.filter(function (p) { return (mapKind[tab] || [tab]).indexOf(p.kind) >= 0; });
    if (this.q) { var q = this.q.toLowerCase(); items = items.filter(function (p) { return (p.name + ' ' + (p.sub || '') + ' ' + (p.area || '')).toLowerCase().indexOf(q) >= 0; }); }
    items.forEach(function (p) { p._d = Math.hypot(p.x - P.x, p.z - P.z); });
    items.sort(function (a, b) { return a._d - b._d; });
    if (tab === 'key') {
      // 站点/公园/地标/学校永远全部列出来（不截断、不按距离把远处的挤掉）
      var imp = items.filter(function (p) { return p.kind !== 'home'; });
      items = imp.concat(items.filter(function (p) { return p.kind === 'home'; }));
      items = items.slice(0, 80);
    } else items = items.slice(0, 80);
    var self = this, html = '';
    items.forEach(function (p, i) {
      var col = POI_COL[p.kind] || '#2aa7d4';
      var mins = Math.max(1, Math.round(p._d / 1.35 / 60));
      var on = self.picked && ((self.picked.npcId && self.picked.npcId === p.npcId) || (Math.abs(self.picked.x - p.x) < 1 && Math.abs(self.picked.z - p.z) < 1));
      var kindTxt = p.kind === 'person' ? '人物' : p.kind === 'home' ? '住宅' : p.kind === 'shop' ? '店铺' : p.kind === 'park' ? '公园' : p.kind === 'station' ? '车站' : p.kind === 'school' ? '学校' : p.kind === 'tower' ? '观光塔' : p.kind === 'plaza' ? '广场' : '地标';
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
  var POI_COL = { home: '#e8a23a', shop: '#2aa7d4', park: '#3fae74', station: '#69737c', school: '#e08a2c', tower: '#d46aa8', plaza: '#4cb6d8', landmark: '#8a97a3', person: '#d4548f', road: '#9aa7af' };

  // ---------- R51：方岛 1–5 号附属岛（东侧群岛） ----------
  var SAT_ISLES = [
    { id: 1, cx: 1930, cz: 1060, rx: 182, rz: 132, name: '1号岛 · 游乐园', kind: 'fun', seed: 1.7 },
    { id: 2, cx: 1830, cz: -420, rx: 165, rz: 124, name: '2号岛 · 山姆会员商店', kind: 'sams', seed: 2.6 },
    { id: 3, cx: 2360, cz: 235, rx: 318, rz: 232, name: '3号岛 · 警校', kind: 'school', seed: 3.9 },
    { id: 4, cx: 2500, cz: 900, rx: 198, rz: 142, name: '4号岛 · 科学园', kind: 'sci', seed: 4.4 },
    { id: 5, cx: 2200, cz: -690, rx: 208, rz: 146, name: '5号岛 · 人民公园', kind: 'park', seed: 5.3 },
    { id: 6, cx: 3800, cz: 1600, rx: 1700, rz: 800, name: '6号岛 · 方岛国际机场', kind: 'airport', seed: 6.2 }
  ];
  // [主岛起点的 z, 终点 x, 终点 z, 桥宽(px)]
  var SAT_BRIDGES = [
    [-420, 1690, -420, 3.2],
    [-790, 2010, -710, 3.0],
    [250, 2070, 240, 7.0],
    [1270, 1785, 1095, 3.2],
    [1020, 2335, 950, 2.8],
    [1050, 3020, 1995, 12]
  ];
  function satPoly(cx, cz, rx, rz, seed, sc, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var a = Math.PI * 2 * i / n;
      var m = 1 + 0.095 * Math.sin(3 * a + seed) + 0.06 * Math.sin(5 * a + seed * 1.7) + 0.035 * Math.cos(7 * a + seed * 0.6);
      out.push([cx + Math.cos(a) * rx * m * sc, cz + Math.sin(a) * rz * m * sc]);
    }
    return out;
  }
  function satPath(ctx, pts) {
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var x = Mp.sx(pts[i][0]), y = Mp.sy(pts[i][1]);
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  Mp._drawSatellites = function (ctx) {
    var v = this.view, s = v.s, coast = this._coast && this._coast[0];
    function eastX(z) {
      if (!coast) return 1480;
      var best = -1e9;
      for (var i = 0; i < coast.length; i++) {
        var a = coast[i], b = coast[(i + 1) % coast.length];
        if ((a[1] > z) !== (b[1] > z)) {
          var x = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
          if (x > best) best = x;
        }
      }
      return best > -1e8 ? best : 1480;
    }
    // 跨海大桥 / 海上管廊（先画桥，岛屿盖住两端）
    SAT_BRIDGES.forEach(function (br) {
      var x0 = eastX(br[0]) - 12, x1 = br[1], z0 = br[0], z1 = br[2];
      var ax = Mp.sx(x0), ay = Mp.sy(z0), bx = Mp.sx(x1), by = Mp.sy(z1);
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,.96)'; ctx.lineWidth = br[3] + 2.8;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.strokeStyle = br[3] > 5 ? '#9fb7c7' : '#b6c8d4'; ctx.lineWidth = br[3];
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      if (br[3] > 5) {
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.1; ctx.setLineDash([7, 7]);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
      }
    });
    SAT_ISLES.forEach(function (I) {
      // 沙滩外圈 + 岛体
      satPath(ctx, satPoly(I.cx, I.cz, I.rx, I.rz, I.seed, 1, 72));
      ctx.fillStyle = '#f3e5c4'; ctx.fill();
      ctx.strokeStyle = 'rgba(206,190,150,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      satPath(ctx, satPoly(I.cx, I.cz, I.rx, I.rz, I.seed, 0.84, 72));
      ctx.fillStyle = I.kind === 'park' || I.kind === 'fun' ? '#cfe3b2' : (I.kind === 'airport' ? '#e1e6e9' : '#e9eeee'); ctx.fill();
      ctx.strokeStyle = 'rgba(154,190,158,.5)'; ctx.lineWidth = 1.1; ctx.stroke();

      // 岛内极简但可识别的地标 / 地块（大块面，不铺碎楼）
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (I.kind === 'school') {
        // 椭圆操场 + 警校/灰白色教学楼群
        function ell(cx, cz, rx, rz, fill, stroke, lw) {
          ctx.beginPath(); ctx.ellipse(Mp.sx(cx), Mp.sy(cz), rx * s, rz * s, 0.08, 0, Math.PI * 2);
          if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
        }
        ell(I.cx - 55, I.cz + 8, 86, 54, '#cfe3bd', '#d6bda7', 3.2);
        ell(I.cx - 55, I.cz + 8, 60, 34, '#dceccb', 'rgba(255,255,255,.85)', 1.6);
        [[62, -68, 78, 28, -0.14], [96, 8, 56, 40, 0.1], [24, 68, 112, 24, 0.04], [-96, -72, 52, 22, -0.08], [122, -92, 42, 30, 0.2]].forEach(function (B) {
          ctx.save(); ctx.translate(Mp.sx(I.cx + B[0]), Mp.sy(I.cz + B[1])); ctx.rotate(B[4]);
          var pw = B[2] * s, ph = B[3] * s;
          ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-pw / 2 - 1.5, -ph / 2 - 1.5, pw + 3, ph + 3, 2.5) : ctx.rect(-pw / 2 - 1.5, -ph / 2 - 1.5, pw + 3, ph + 3); ctx.fill();
          ctx.fillStyle = 'rgba(178,194,207,.96)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-pw / 2, -ph / 2, pw, ph, 2) : ctx.rect(-pw / 2, -ph / 2, pw, ph); ctx.fill();
          ctx.restore();
        });
      } else if (I.kind === 'sams') {
        // 大型仓储超市 + 停车场
        ctx.fillStyle = 'rgba(212,222,230,.95)'; ctx.fillRect(Mp.sx(I.cx + 8), Mp.sy(I.cz + 36), 104 * s, 44 * s);
        ctx.save(); ctx.translate(Mp.sx(I.cx - 18), Mp.sy(I.cz - 22)); ctx.rotate(-0.06);
        var sw = 98 * s, sh = 54 * s;
        ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(-sw / 2 - 2, -sh / 2 - 2, sw + 4, sh + 4);
        ctx.fillStyle = 'rgba(169,193,211,.97)'; ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
        ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-sw / 2 + 4, -sh / 2 + 5, sw - 8, 4);
        ctx.restore();
        [[48, -56, 36, 26, 0.14], [-78, 38, 30, 22, -0.1]].forEach(function (B) {
          ctx.save(); ctx.translate(Mp.sx(I.cx + B[0]), Mp.sy(I.cz + B[1])); ctx.rotate(B[4]);
          ctx.fillStyle = 'rgba(190,206,219,.96)'; ctx.fillRect(-B[2] * s / 2, -B[3] * s / 2, B[2] * s, B[3] * s); ctx.restore();
        });
      } else if (I.kind === 'fun') {
        // 摩天轮 + 环路 + 几个小游乐棚
        var fx = I.cx - 42, fz = I.cz - 4, fr = 38 * s;
        ctx.beginPath(); ctx.arc(Mp.sx(fx), Mp.sy(fz), fr, 0, Math.PI * 2); ctx.strokeStyle = '#8eb5c9'; ctx.lineWidth = Math.max(1.8, 2.6 * s * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(Mp.sx(fx), Mp.sy(fz), fr * 0.55, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(142,181,201,.75)'; ctx.lineWidth = 1.2; ctx.stroke();
        for (var sp = 0; sp < 8; sp++) {
          var sa = sp * Math.PI / 4;
          ctx.beginPath(); ctx.moveTo(Mp.sx(fx), Mp.sy(fz)); ctx.lineTo(Mp.sx(fx) + Math.cos(sa) * fr, Mp.sy(fz) + Math.sin(sa) * fr);
          ctx.strokeStyle = 'rgba(142,181,201,.65)'; ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.fillStyle = '#8eb5c9'; ctx.beginPath(); ctx.arc(Mp.sx(fx), Mp.sy(fz), 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#eadfbe'; ctx.lineWidth = Math.max(2.4, 5 * s * 2);
        ctx.beginPath(); ctx.moveTo(Mp.sx(I.cx - 95), Mp.sy(I.cz + 52)); ctx.quadraticCurveTo(Mp.sx(I.cx + 10), Mp.sy(I.cz + 94), Mp.sx(I.cx + 104), Mp.sy(I.cz + 30)); ctx.stroke();
        [[34, -30, 34, 24, -0.1], [62, 30, 28, 22, 0.15], [14, 52, 26, 18, 0]].forEach(function (B) {
          ctx.save(); ctx.translate(Mp.sx(I.cx + B[0]), Mp.sy(I.cz + B[1])); ctx.rotate(B[4]);
          ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(-B[2] * s / 2 - 1, -B[3] * s / 2 - 1, B[2] * s + 2, B[3] * s + 2);
          ctx.fillStyle = 'rgba(214,197,167,.95)'; ctx.fillRect(-B[2] * s / 2, -B[3] * s / 2, B[2] * s, B[3] * s); ctx.restore();
        });
      } else if (I.kind === 'sci') {
        // 中央草坪环 + 四栋科研楼
        ctx.beginPath(); ctx.arc(Mp.sx(I.cx + 4), Mp.sy(I.cz + 2), 34 * s, 0, Math.PI * 2); ctx.fillStyle = '#d1e6c1'; ctx.fill();
        ctx.beginPath(); ctx.arc(Mp.sx(I.cx + 4), Mp.sy(I.cz + 2), 42 * s, 0, Math.PI * 2); ctx.strokeStyle = '#e9dfc6'; ctx.lineWidth = Math.max(1.8, 4.4 * s * 2); ctx.stroke();
        [[-58, -30, 48, 32, -0.08], [50, -40, 56, 28, 0.1], [-12, 50, 52, 26, 0.03], [72, 38, 34, 36, 0.18]].forEach(function (B) {
          ctx.save(); ctx.translate(Mp.sx(I.cx + B[0]), Mp.sy(I.cz + B[1])); ctx.rotate(B[4]);
          ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(-B[2] * s / 2 - 1.5, -B[3] * s / 2 - 1.5, B[2] * s + 3, B[3] * s + 3);
          ctx.fillStyle = 'rgba(183,202,216,.96)'; ctx.fillRect(-B[2] * s / 2, -B[3] * s / 2, B[2] * s, B[3] * s); ctx.restore();
        });
      } else if (I.kind === 'park') {
        // 湖泊 + 曲径 + 稀疏大树
        ctx.beginPath(); ctx.ellipse(Mp.sx(I.cx + 48), Mp.sy(I.cz - 24), 72 * s, 40 * s, -0.18, 0, Math.PI * 2);
        ctx.fillStyle = '#bfe0ee'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = Math.max(2.2, 5 * s * 2);
        ctx.beginPath(); ctx.moveTo(Mp.sx(I.cx - 140), Mp.sy(I.cz + 20)); ctx.quadraticCurveTo(Mp.sx(I.cx - 30), Mp.sy(I.cz - 92), Mp.sx(I.cx + 42), Mp.sy(I.cz + 20)); ctx.quadraticCurveTo(Mp.sx(I.cx + 100), Mp.sy(I.cz + 92), Mp.sx(I.cx + 150), Mp.sy(I.cz + 34)); ctx.stroke();
        [[-96, -44], [-52, 48], [-8, -36], [22, 58], [100, 58], [132, 4], [-128, 24], [72, -68]].forEach(function (T) {
          var tx = Mp.sx(I.cx + T[0]), ty = Mp.sy(I.cz + T[1]), rr = Math.max(2.4, 3.4 * Math.max(0.7, s * 3.4));
          ctx.beginPath(); ctx.arc(tx, ty, rr + 1.2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(158,201,148,.7)'; ctx.fill();
          ctx.beginPath(); ctx.arc(tx, ty, rr, 0, Math.PI * 2); ctx.fillStyle = 'rgba(91,153,104,.9)'; ctx.fill();
        });
      } else if (I.kind === 'airport') {
        // 6号岛 · 方岛国际机场（深圳宝安 T3 风格）：双跑道 / 滑行道 / 机坪 / 流线航站楼 / 塔台 / 停车
        var AX = I.cx, AZ = I.cz;
        function rectW(x0, z0, x1, z1, fill, stroke, lw) {
          var px = Mp.sx(x0), py = Mp.sy(z0), pw = (x1 - x0) * s, ph = (z1 - z0) * s;
          if (fill) { ctx.fillStyle = fill; ctx.fillRect(px, py, pw, ph); }
          if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.strokeRect(px, py, pw, ph); }
        }
        // 机坪
        rectW(AX - 1000, AZ - 90, AX + 600, AZ + 230, 'rgba(214,220,224,.95)');
        // 滑行道
        ctx.strokeStyle = '#b9c2c9'; ctx.lineWidth = Math.max(2.2, 23 * s); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(Mp.sx(AX - 1100), Mp.sy(AZ - 330)); ctx.lineTo(Mp.sx(AX + 1100), Mp.sy(AZ - 330)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(Mp.sx(AX - 1080), Mp.sy(AZ - 105)); ctx.lineTo(Mp.sx(AX + 920), Mp.sy(AZ - 105)); ctx.stroke();
        [-1000, -520, -60, 420, 880].forEach(function (dx) {
          ctx.beginPath(); ctx.moveTo(Mp.sx(AX + dx), Mp.sy(AZ - 330)); ctx.lineTo(Mp.sx(AX + dx), Mp.sy(AZ - 105)); ctx.stroke();
        });
        // 双跑道
        [[AZ - 430, 1250, 120], [AZ - 230, 1200, 120]].forEach(function (r) {
          var rw = r[1], wpx = Math.max(4.5, 45 * s);
          rectW(AX - rw, r[0] - 22.5, AX + rw, r[0] + 22.5, '#4c545c', 'rgba(255,255,255,.55)', 1);
          ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1.2, 2.2); ctx.setLineDash([8, 8]);
          ctx.beginPath(); ctx.moveTo(Mp.sx(AX - rw + 90), Mp.sy(r[0])); ctx.lineTo(Mp.sx(AX + rw - 90), Mp.sy(r[0])); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#f4f6f7'; ctx.font = '700 ' + Math.max(8, Math.min(12, 26 * s * 0.42)) + 'px "Arial Black",sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('09', Mp.sx(AX - r[1] + 190), Mp.sy(r[0]));
          ctx.fillText('27', Mp.sx(AX + r[1] - 190), Mp.sy(r[0]));
          ctx.strokeStyle = 'rgba(240,198,60,.9)'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(Mp.sx(AX - r[1] + 40), Mp.sy(r[0] + 24)); ctx.lineTo(Mp.sx(AX + r[1] - 40), Mp.sy(r[0] + 24)); ctx.stroke();
        });
        // 航站楼（流线拱顶）+ 廊桥
        var tx = AX - 180, tz = AZ + 300;
        ctx.fillStyle = '#f3f6f8'; ctx.strokeStyle = '#7f98a8'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        if (ctx.roundRect) ctx.rect(Mp.sx(tx - 320), Mp.sy(tz - 80), 640 * s, 160 * s); else ctx.rect(Mp.sx(tx - 320), Mp.sy(tz - 80), 640 * s, 160 * s);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(94,160,196,.85)';
        ctx.fillRect(Mp.sx(tx - 292), Mp.sy(tz + 58), 584 * s, Math.max(2, 10 * s));
        ctx.fillRect(Mp.sx(tx - 292), Mp.sy(tz - 62) - Math.max(2, 8 * s), 584 * s, Math.max(2, 8 * s));
        ctx.strokeStyle = '#7f98a8'; ctx.lineWidth = 1.2;
        [-180, -60, 60, 180].forEach(function (g) {
          ctx.beginPath(); ctx.moveTo(Mp.sx(tx + g), Mp.sy(tz - 62)); ctx.lineTo(Mp.sx(tx + g), Mp.sy(tz - 105)); ctx.stroke();
        });
        // 两架停靠飞机
        [[tx - 60, tz - 134], [tx + 180, tz - 134]].forEach(function (p) {
          var px = Mp.sx(p[0]), py = Mp.sy(p[1]), ws = 46 * s;
          ctx.fillStyle = '#fbfdfe'; ctx.strokeStyle = '#8ba0ae'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(px, py, Math.max(2.2, 5 * s), Math.max(6, ws * 0.44), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#fbfdfe'; ctx.lineWidth = Math.max(1.8, 3.4 * s);
          ctx.beginPath(); ctx.moveTo(px - ws * 0.30, py + ws * 0.06); ctx.lineTo(px + ws * 0.30, py + ws * 0.06); ctx.stroke();
        });
        // 塔台
        var twx = AX + 210, twz = AZ + 310;
        ctx.beginPath(); ctx.arc(Mp.sx(twx), Mp.sy(twz), Math.max(3.2, 17 * s), 0, Math.PI * 2);
        ctx.fillStyle = '#f3f6f8'; ctx.fill(); ctx.strokeStyle = '#7f98a8'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.beginPath(); ctx.arc(Mp.sx(twx), Mp.sy(twz), Math.max(1.8, 8 * s), 0, Math.PI * 2);
        ctx.fillStyle = '#4f9cc4'; ctx.fill();
        // 停车楼 + 落客广场
        rectW(tx - 430, tz + 145, tx + 430, tz + 335, 'rgba(186,194,200,.95)', 'rgba(130,144,154,.7)', 1);
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1;
        for (var pr = 0; pr < 4; pr++) {
          var pz = tz + 165 + pr * 46 + 10;
          ctx.beginPath(); ctx.moveTo(Mp.sx(tx - 400), Mp.sy(pz)); ctx.lineTo(Mp.sx(tx + 400), Mp.sy(pz)); ctx.stroke();
        }
        rectW(tx - 380, tz + 66, tx + 380, tz + 134, 'rgba(232,237,240,.9)');
        // R93：航站楼前多层立交（主高架 / 出发落客平台 / 地面到达环线 / 货运匝道）+ 方岛航空物流园
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = '#5d6a75'; ctx.lineWidth = Math.max(1.6, 8 * s);
        ctx.beginPath(); ctx.moveTo(Mp.sx(tx - 530), Mp.sy(tz + 119)); ctx.lineTo(Mp.sx(tx + 460), Mp.sy(tz + 119)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(Mp.sx(tx + 460), Mp.sy(tz + 119)); ctx.lineTo(Mp.sx(tx + 460), Mp.sy(tz + 332)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(Mp.sx(tx - 530), Mp.sy(tz + 119)); ctx.lineTo(Mp.sx(tx - 530), Mp.sy(tz + 332)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(Mp.sx(tx - 530), Mp.sy(tz + 332)); ctx.lineTo(Mp.sx(4640), Mp.sy(tz + 332)); ctx.stroke();
        ctx.strokeStyle = '#8a97a3'; ctx.lineWidth = Math.max(2.4, 11 * s);
        ctx.beginPath(); ctx.moveTo(Mp.sx(1500), Mp.sy(1000)); ctx.lineTo(Mp.sx(tx - 360), Mp.sy(tz + 62)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(Mp.sx(tx - 360), Mp.sy(tz + 62)); ctx.lineTo(Mp.sx(tx - 275), Mp.sy(tz + 88)); ctx.stroke();
        ctx.strokeStyle = '#9aa6b0'; ctx.lineWidth = Math.max(1.8, 7 * s);
        ctx.beginPath(); ctx.moveTo(Mp.sx(2802), Mp.sy(1712)); ctx.lineTo(Mp.sx(2930), Mp.sy(1950)); ctx.lineTo(Mp.sx(3040), Mp.sy(2172)); ctx.stroke();
        ctx.strokeStyle = '#f6f9fb'; ctx.lineWidth = Math.max(2.2, 16 * s); ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.moveTo(Mp.sx(tx - 275), Mp.sy(tz + 88)); ctx.lineTo(Mp.sx(tx + 295), Mp.sy(tz + 88)); ctx.stroke();
        // 物流园
        rectW(4150, 1975, 4700, 2195, 'rgba(222,228,233,.95)', 'rgba(126,146,160,.8)', 1);
        rectW(4227, 2016, 4463, 2108, '#f3f6f8', '#7f98a8', 1.2);
        rectW(4142, 1976, 4218, 2014, '#f3f6f8', '#7f98a8', 1.2);
        rectW(4514, 2014, 4626, 2082, '#e6f2f5', '#4f9cc4', 1.2);
        rectW(4640, 2000, 4698, 2092, '#c9d6df', '#7f98a8', 1);
        rectW(4305, 1828, 4415, 1884, '#f3f6f8', '#7f98a8', 1);
        ctx.fillStyle = '#25505f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '700 ' + Math.max(8, Math.min(11, 9 * Math.max(0.7, s * 3))) + 'px "Microsoft YaHei",sans-serif';
        ctx.fillText('方岛航空物流园', Mp.sx(4430), Mp.sy(2162));
        // 机库 / 货运 / 油库 / 雷达
        rectW(AX - 1365, AZ + 265, AX - 1195, AZ + 375, 'rgba(214,224,232,.96)', 'rgba(126,146,160,.8)', 1);
        rectW(AX - 1000, AZ + 530, AX - 880, AZ + 590, 'rgba(214,224,232,.96)', 'rgba(126,146,160,.8)', 1);
        [[-22, 0, 22]].forEach(function (q) {
          q.forEach(function (dx) {
            ctx.beginPath(); ctx.arc(Mp.sx(AX - 1300 + dx), Mp.sy(AZ + 200), Math.max(2, 9 * s), 0, Math.PI * 2);
            ctx.fillStyle = '#eef2f4'; ctx.fill(); ctx.strokeStyle = '#8ba0ae'; ctx.lineWidth = 1; ctx.stroke();
          });
        });
        ctx.beginPath(); ctx.arc(Mp.sx(AX - 1420), Mp.sy(AZ - 40), Math.max(2, 6 * s), 0, Math.PI * 2);
        ctx.fillStyle = '#eef2f4'; ctx.fill(); ctx.strokeStyle = '#8ba0ae'; ctx.lineWidth = 1; ctx.stroke();
      }

      // 岛名标签
      var lx = Mp.sx(I.cx), ly = Mp.sy(I.cz) + (I.rz * 0.96 * s) + 12;
      ctx.font = '600 11.5px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var tw = ctx.measureText(I.name).width;
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = 'rgba(20,120,160,.16)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(lx - tw / 2 - 8, ly - 10, tw + 16, 20, 7) : ctx.rect(lx - tw / 2 - 8, ly - 10, tw + 16, 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#25505f'; ctx.fillText(I.name, lx, ly + 0.5);
    });
  };

  // R104：手柄光标十字准星
  Mp._drawGpCursor = function (ctx) {
    var c = this._gpCursor; if (!c) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(15,60,90,.85)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(c.x, c.y, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(c.x, c.y, 15.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(c.x - 6, c.y); ctx.lineTo(c.x + 6, c.y);
    ctx.moveTo(c.x, c.y - 6); ctx.lineTo(c.x, c.y + 6);
    ctx.stroke();
    ctx.restore();
  };
  Mp.draw = function (now) {
    Mp._drawRaw(now);
    if (this._gpCursor && XF.input && XF.input.usingGamepad) { try { this._drawGpCursor(this.ctx); } catch (e) { } }
  };
  Mp._drawRaw = function (now) {
    var ctx = this.ctx, w = cssW(), h = cssH(), v = this.view;
    if (this.region === 'kangdao') { Mp.drawKangdao(ctx, w, h, now); return; }
    if (this.region === 'sky') { Mp.drawSky(ctx, w, h, now); return; }
    ctx.fillStyle = '#d7ebf6'; ctx.fillRect(0, 0, w, h);
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(150,205,230,.22)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    // R51：东侧 1–5 号附属岛（主岛绘制前先铺桥与群岛）
    if (this._coast) Mp._drawSatellites(ctx);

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
      // 城区（建成区）不再用矩形硬切，而是按海岸线内缩 11% 生成贴合岛形的可建区轮廓
      ctx.save();
      ctx.beginPath();
      this._coast[1].forEach(function (p, i) {
        var ux = 155 + (p[0] - 155) * 0.948, uz = 215 + (p[1] - 215) * 0.948;
        var px = Mp.sx(ux), py = Mp.sy(uz);
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = '#edf0f0'; ctx.fill();
      ctx.strokeStyle = 'rgba(154,190,158,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.restore();
      this._urbanPts = this._coast[1].map(function (p) { return [155 + (p[0] - 155) * 0.948, 215 + (p[1] - 215) * 0.948]; });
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
    // 主次干道两侧绿化带（先铺浅绿宽底，再盖白边道路）
    for (var gi = 0; gi < roads.length; gi++) {
      var gr = roads[gi];
      var gw = Math.max(1.7, (gr.hw * 2) * v.s * (gr.main ? 0.85 : 1.0));
      if (gw < 2 && !gr.main) continue;
      ctx.strokeStyle = 'rgba(201,226,184,.95)';
      ctx.lineWidth = gw + Math.max(3.6, 5.5 * Math.min(1, v.s * 2));
      ctx.beginPath();
      if (gr.dir === 'ew') { ctx.moveTo(Mp.sx(gr.from), Mp.sy(gr.pos)); ctx.lineTo(Mp.sx(gr.to), Mp.sy(gr.pos)); }
      else { ctx.moveTo(Mp.sx(gr.pos), Mp.sy(gr.from)); ctx.lineTo(Mp.sx(gr.pos), Mp.sy(gr.to)); }
      ctx.stroke();
    }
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
      ctx.save();
      if (this._urbanPts) {
        ctx.beginPath();
        for (var ui = 0; ui < this._urbanPts.length; ui++) {
          var up = this._urbanPts[ui], upx = Mp.sx(up[0]), upy = Mp.sy(up[1]);
          if (ui) ctx.lineTo(upx, upy); else ctx.moveTo(upx, upy);
        }
        ctx.closePath(); ctx.clip();
      }
      for (var b = 0; b < foot.length; b++) {
        var bb = foot[b];
        // R51：城市底图只画大体量建筑，7 千多个 10–18 米的小底印不再铺成密集疹子
        if (Math.min(bb.w, bb.d) < 18) continue;
        var bx = Mp.sx(bb.x - bb.w / 2), bz = Mp.sy(bb.z - bb.d / 2);
        var bw = bb.w * v.s, bd = bb.d * v.s;
        if (bx + bw < 0 || bz + bd < 0 || bx > w || bz > h) continue;
        ctx.fillStyle = bb.h > 22 ? 'rgba(166,186,203,.94)' : 'rgba(188,204,217,.94)';
        if (Math.min(bw, bd) >= 6.5) {
          var ch = Math.min(2.2, Math.min(bw, bd) * 0.28);
          ctx.beginPath();
          ctx.moveTo(bx + ch, bz); ctx.lineTo(bx + bw - ch, bz); ctx.lineTo(bx + bw, bz + ch);
          ctx.lineTo(bx + bw, bz + bd - ch); ctx.lineTo(bx + bw - ch, bz + bd); ctx.lineTo(bx + ch, bz + bd);
          ctx.lineTo(bx, bz + bd - ch); ctx.lineTo(bx, bz + ch); ctx.closePath(); ctx.fill();
        } else {
          ctx.fillRect(bx, bz, Math.max(1.4, bw), Math.max(1.4, bd));
        }
      }
      ctx.restore();

      // 全岛行道树 / 公园树阵 / 海岸绿带（不再是只有小方家有绿化）
      var tr = Math.max(1.15, 2.2 * v.s + 0.55);
      function treeDot(tx, tz, rr) {
        var px = Mp.sx(tx), py = Mp.sy(tz);
        if (px < -6 || px > w + 6 || py < 58 || py > h - 2) return;
        ctx.beginPath(); ctx.arc(px, py, (rr || tr) + 0.85, 0, Math.PI * 2); ctx.fillStyle = 'rgba(158,201,148,.72)'; ctx.fill();
        ctx.beginPath(); ctx.arc(px, py, rr || tr, 0, Math.PI * 2); ctx.fillStyle = 'rgba(91,153,104,.88)'; ctx.fill();
      }
      // 海岸绿带环树
      if (this._coast && this._coast[1]) {
        var cpts = this._coast[1];
        for (var ci = 0; ci < cpts.length; ci += 5) {
          var cp = cpts[ci];
          treeDot(155 + (cp[0] - 155) * 0.978, 215 + (cp[1] - 215) * 0.978, tr * 0.85);
        }
      }
      // 公园树阵
      var parks = (XF.world.city && XF.world.city.parks) || [];
      for (var pi = 0; pi < parks.length; pi++) {
        var pk = parks[pi];
        for (var gx2 = pk.x0 + 11; gx2 < pk.x1 - 8; gx2 += 26) {
          for (var gz2 = pk.z0 + 11; gz2 < pk.z1 - 8; gz2 += 26) {
            var ph = Math.abs(((gx2 * 3.1 + gz2 * 5.3) | 0)) % 10;
            if (ph < 6) treeDot(gx2 + ((ph * 1.7) % 6), gz2 + ((ph * 2.3) % 6), tr * (0.85 + (ph % 3) * 0.1));
          }
        }
      }
      // 道路行道树（主次干道两侧）
      for (var ti = 0; ti < roads.length; ti++) {
        var rt = roads[ti]; if (!rt.hw || rt.to - rt.from < 70) continue;
        if (!rt.main && rt.hw < 6) continue;
        for (var tt = rt.from + 16; tt < rt.to - 12; tt += 42) {
          [-1, 1].forEach(function (side, si) {
            var jit = ((tt * 7 + rt.pos * 3 + si * 11) % 9) - 4;
            var off = rt.hw + 3.2 + ((tt + si * 5) % 3) * 0.4;
            var tx = rt.dir === 'ew' ? tt + jit : rt.pos + side * off;
            var tz = rt.dir === 'ew' ? rt.pos + side * off : tt + jit;
            treeDot(tx, tz, tr);
          });
        }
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
  // R45：路线一旦规划就固定下来，不再每 0.45s 从玩家当前位置重算整条点阵（那是「导航乱晃」的根源）。
  // 只有换目的地、或玩家明显偏离路线 > 26m 才重新规划；走过/没走过的光点只做显隐，不重排位置。
  Mp._routeDist = function (P, path) {
    var best = 1e9;
    for (var i = 0; i < path.length - 1; i++) {
      var a = path[i], b = path[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
      if (l2 < 0.0001) continue;
      var t = ((P.x - a.x) * dx + (P.z - a.z) * dz) / l2; t = Math.max(0, Math.min(1, t));
      var qx = a.x + dx * t, qz = a.z + dz * t, d = Math.hypot(P.x - qx, P.z - qz);
      if (d < best) best = d;
    }
    return best;
  };
  Mp._ensureRoute = function (nav, P) {
    var key = nav.x.toFixed(1) + ',' + nav.z.toFixed(1);
    if (!this._route || this._route.key !== key) {
      this._route = { key: key, path: this.findPath(P.x, P.z, nav.x, nav.z) };
    }
    return this._route;
  };
  Mp.rebuild3D = function () {
    if (!this.pathGroup) return;
    var nav = XF.game && XF.game.nav, P = XF.player;
    var kids = this.pathGroup.children;
    while (kids.length) { var c = kids.pop(); if (c.geometry) c.geometry.dispose(); }
    if (!nav || !P) { this._route = null; this.navKey = ''; return; }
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
    var path = this._ensureRoute(nav, P).path;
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
        m.userData.baseY = m.position.y; m.userData.d = idx; m.userData.rx = x; m.userData.rz = z;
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

  // R46：常驻屏幕黄色目的地航标（视野内钉在目的地，视野外贴屏幕边缘指方向 + 实时距离）
  Mp.updateWaypoint = function () {
    var el = this.wpEl; if (!el) return;
    var nav = XF.game && XF.game.nav, P = XF.player, E = XF.engine;
    var cam = E && E.camera;
    var hide = !nav || !P || !cam || this.vis || (XF.ui.os && XF.ui.os.vis) || (XF.ui.phone && XF.ui.phone.open);
    if (hide) { if (el._on) { el.classList.remove('on'); el._on = false; } return; }
    if (!el._on) { el.classList.add('on'); el._on = true; }
    var W = window.innerWidth, H = window.innerHeight;
    var dist = Math.hypot(nav.x - P.x, nav.z - P.z);
    var v = new THREE.Vector3(nav.x, ((P.y || 0) + 2.4), nav.z);
    // 目的地与玩家同高附近，避免抬头低头导致航标乱跑
    v.y = Math.max(nav.y !== undefined ? nav.y : 0, 0) + 2.4;
    if (dist < 160) v.y = Math.max(P.y + 1.8, v.y);
    v.project(cam);
    var behind = v.z > 1;
    var sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
    if (behind) { sx = W - sx; sy = H - 40; }
    var m = 56, mx0 = m, mx1 = W - m, my0 = m + 40, my1 = H - m - 40;
    var off = behind || sx < mx0 || sx > mx1 || sy < my0 || sy > my1;
    if (off) {
      // 从屏幕中心指向目标的射线，夹到安全矩形边缘
      var dx = sx - W / 2, dy = sy - H / 2;
      if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) dy = -1;
      var k = 1;
      if (dx > 0) k = Math.min(k, (W / 2 - m) / dx); else if (dx < 0) k = Math.min(k, -(W / 2 - m) / dx);
      if (dy > 0) k = Math.min(k, (H / 2 - m - 30) / dy); else if (dy < 0) k = Math.min(k, -(H / 2 - m - 30) / dy);
      sx = W / 2 + dx * k; sy = H / 2 + dy * k;
    }
    el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px)';
    el.classList.toggle('edge', off);
    el.classList.toggle('left', sx > W - 190);
    var ang = Math.atan2(sy - H / 2, sx - W / 2);
    this.wpArrow.style.transform = 'rotate(' + ang.toFixed(3) + 'rad)';
    var np = nav.npcId ? null : (XF.data.pois || []).reduce(function (b, q) { var d = Math.hypot(q.x - nav.x, q.z - nav.z); return d < b.d ? { d: d, p: q } : b; }, { d: 1e9, p: null });
    var nm = nav.npcId ? nav.name : ((np && np.p && np.d < 18) ? np.p.name : (nav.name && nav.name.length <= 12 ? nav.name : '目的地'));
    this.wpName.textContent = nm;
    this.wpDist.textContent = dist < 1000 ? Math.round(dist) + ' m' : (dist / 1000).toFixed(1) + ' km';
  };
  // R104：手柄地图光标——右摇杆移动准星、A 选点、LB/RB 缩放、B 关闭
  Mp._gpCursor = null;
  Mp.updateGpCursor = function (dt) {
    var I = XF.input; if (!I || !I.usingGamepad) { this._gpCursor = null; return; }
    var cx = this._gpCursor || (this._gpCursor = { x: cssW() / 2, y: cssH() / 2 });
    // 右摇杆（用于普通转视角的轴）；摇杆地图里也用于移动光标
    var rx = I.axis('rx'), ry = I.axis('ry');
    cx.x += rx * dt * 720; cx.y += ry * dt * 720;
    cx.x = Math.max(8, Math.min(cssW() - 8, cx.x)); cx.y = Math.max(8, Math.min(cssH() - 8, cx.y));
    // A 确认选点
    if (I.just['Space']) {
      I.just['Space'] = false;
      var wx = Mp.wx(cx.x), wz = Mp.wz(cx.y);
      this.pickAt(wx, wz);
    }
    // LB/RB 缩放（按住连续缩）
    var b = I.gamepad.buttons;
    if (b[4] && b[4].pressed) this.zoomAt(cx.x, cx.y, 1 + dt * 1.4);
    if (b[5] && b[5].pressed) this.zoomAt(cx.x, cx.y, 1 - dt * 1.2);
    // 右摇杆按下 R3 → 回到自己位置
    if (I.just['KeyG']) { try { this.focusMe && this.focusMe(); } catch (e) { } }
  };
  Mp.update = function (dt) {
    if (!XF.game) return;
    if (this.vis) { try { this.updateGpCursor(dt); } catch (eGpC) { } }
    this.updateWaypoint();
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
    if (!nav) { if (this.pathGroup && this.pathGroup.children.length) this.rebuild3D(); this.navKey = ''; this._route = null; return; }
    // 人物导航：终点跟随人物的当前位置，而不是点击瞬间钉死
    if (nav.npcId) {
      var pp = Mp._findPerson(nav.npcId);
      if (pp && Math.hypot(pp.x - nav.x, pp.z - nav.z) > 2) {
        nav.x = pp.x; nav.z = pp.z; nav.name = pp.name;
        if (this.picked && this.picked.npcId === nav.npcId) { this.picked.x = pp.x; this.picked.z = pp.z; this.picked.name = pp.name; }
        if (XF.game.setNav) XF.game.setNav(nav);
        this._recalcPreview();
      }
    }
    this._t += dt;
    if (this._t > 0.5) {
      this._t = 0;
      var P2 = XF.player;
      var key = nav.x.toFixed(1) + ',' + nav.z.toFixed(1);
      var need = key !== this.navKey;
      if (!need && P2 && this._route && Mp._routeDist(P2, this._route.path) > 26) need = true; // 偏离太久才重算
      if (need) { this.navKey = key; this._route = null; this.rebuild3D(); }
    }
    var P3 = XF.player;
    if (this.pathGroup) {
      var ch = this.pathGroup.children, tt = performance.now() * 0.0016;
      for (var i = 0; i < ch.length; i++) {
        var m = ch[i];
        if (m.userData && m.userData.baseY !== undefined) {
          // 走过的光点淡出隐藏，未走到的不改坐标——整条路不会闪、不会晃
          var dd = P3 ? Math.hypot(P3.x - m.userData.rx, P3.z - m.userData.rz) : 99;
          var vis = dd > 2.8;
          if (m.visible !== vis) m.visible = vis;
          if (vis) m.position.y = m.userData.baseY + (0.5 + 0.5 * Math.sin(tt - m.userData.d * 0.55)) * 0.06;
        }
      }
    }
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
      { x: SKX + 160, z: SKZ + 180, name: '云端天地 · 云塔群', kind: 'landmark', sub: '8 座现代云塔 · 空中玻璃连廊', area: '东区' },
      { x: SKX + 175, z: SKZ + 245, name: '云端花园', kind: 'park', sub: '悬空花园 · 云海观景', area: '东区' },
      { x: SKX - 198, z: SKZ + 352, name: '飞艇码头', kind: 'station', sub: '停泊飞艇 · 云海观光', area: '北端' },
      { x: SKX - 185, z: SKZ + 62, name: '未来规划馆', kind: 'landmark', sub: '未来城市沙盘', area: '西区' },
      { x: SKX + 0, z: SKZ + 330, name: '观云台', kind: 'tower', sub: '海拔 400 米 · 球形观景层', area: '北端' },
      { x: SKX - 16, z: SKZ + 286, name: 'B1 云巅之光北站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX + 16, z: SKZ + 226, name: 'B1 云上街道中站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX - 16, z: SKZ + 168, name: 'B1 观云台北站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX + 16, z: SKZ + 104, name: 'B1 新城市集站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX + 44, z: SKZ + 46, name: 'B1 新城广场东站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX - 44, z: SKZ + 46, name: 'B1 新城广场西站', kind: 'station', sub: '环新城线', area: 'B1 环线' },
      { x: SKX + 2600, z: SKZ + 1200, name: '云脊路 · 南北主干道', kind: 'road', sub: '贯穿全城的宽阔大道', area: '主干道' },
      { x: SKX + 7000, z: SKZ + 2600, name: '天光坛', kind: 'plaza', sub: '中央广场 · 音乐矩阵喷泉 · 全息雕塑', area: '城心' },
      { x: SKX + 4200, z: SKZ + 4100, name: '天空学院', kind: 'school', sub: '主塔 · 教学楼 · 图书馆', area: '文教区' },
      { x: SKX + 10100, z: SKZ + 3800, name: '云栖老年社区', kind: 'home', sub: '低层住宅 · 花园 · 棋室', area: '西区' },
      { x: SKX + 10500, z: SKZ - 900, name: '新城生态农场', kind: 'park', sub: '实验田 · 生态公园', area: '东郊' },
      { x: SKX + 2600, z: SKZ + 4240, name: '清洁能源区', kind: 'landmark', sub: '雪山脚下 · 干净能源', area: '北缘' },
      { x: SKX + 1500, z: SKZ - 2000, name: '云栖住宅区', kind: 'home', sub: '低层住宅 · 街心花园', area: '西南' },
      { x: SKX + 9800, z: SKZ + 1200, name: '新城商业街', kind: 'shop', sub: '店铺 · 餐饮 · 云上生活', area: '东区' }
    ]
  };
  var MAP_FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';

  // R48：康岛 / 天空王国 与方岛共用同一套浅色地图底图语言（不再单画卡通风）
  // —— 浅蓝海面（与方岛同色）
  function stdSeaBg(ctx, w, h) {
    ctx.fillStyle = '#d7ebf6'; ctx.fillRect(0, 0, w, h);
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,.55)');
    g.addColorStop(0.55, 'rgba(255,255,255,.14)');
    g.addColorStop(1, 'rgba(150,205,230,.25)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }

  // —— 建筑底印（直接用碰撞体 footprint，与方岛 city.foot 同色 #bccdd9）
  function stdFoot(ctx, filter) {
    var cols = (XF.world && XF.world.colliders) || [];
    ctx.fillStyle = 'rgba(188,204,217,.95)';
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      if (c.type !== 'box' || !filter(c)) continue;
      var x = Mp.sx(c.minX), y = Mp.sy(c.minZ);
      var bw = (c.maxX - c.minX) * Mp.view.s, bd = (c.maxZ - c.minZ) * Mp.view.s;
      if (bw < 1.3 || bd < 1.3) continue;
      ctx.fillRect(x, y, bw, bd);
    }
  }

  // —— 双层描边标准道路（白边 + 灰芯，与方岛一致）
  function stdRoad(ctx, wpts, width, main) {
    var s = Mp.view.s, wpx = Math.max(1.7, width * s);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    wpts.forEach(function (p, i) { var px = Mp.sx(p[0]), py = Mp.sy(p[1]); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = wpx + 2.2; ctx.stroke();
    ctx.strokeStyle = main ? '#b3c4d0' : '#cfdae2'; ctx.lineWidth = wpx; ctx.stroke();
    ctx.restore();
  }

  // —— 标准 POI 圆点 + 白底标签（带避让，避免密集处叠字）
  function stdPois(ctx, w, h, pois) {
    var s = Mp.view.s;
    var prio = { person: 0, home: 0, tower: 0, plaza: 0, landmark: 1, school: 2, station: 2, park: 3, shop: 4 };
    var major = { person: 1, home: 1, station: 1, school: 1, tower: 1, plaza: 1, landmark: 1 };
    // R67：poi.major / poi.prio 可以让「玩家常去的大商场」这类 shop 也始终带名字显示
    var list = pois.slice().sort(function (a, b) {
      var pa = a.prio !== undefined ? a.prio : (prio[a.kind] || 5);
      var pb = b.prio !== undefined ? b.prio : (prio[b.kind] || 5);
      return (pa - pb) || (a.z - b.z);
    });
    var boxes = [];
    for (var k = 0; k < list.length; k++) {
      var p = list[k], px = Mp.sx(p.x), py = Mp.sy(p.z);
      if (px < -40 || px > w + 40 || py < -40 || py > h + 40) continue;
      var big = s > 0.3 || major[p.kind] || !!p.major;
      ctx.fillStyle = '#fff';
      if (p.kind === 'station') {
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
        ctx.font = '600 12px ' + MAP_FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        var tw = ctx.measureText(p.name).width + 8;
        var lx = px + 9, ly = py;
        if (lx + tw > w - 8) lx = px - 9 - tw;
        if (lx < 8) lx = 8;
        if (ly - 9 < 66) ly = py + 13;
        var rect = { x: lx - 3, y: ly - 11, w: tw + 6, h: 22 };
        if (Mp.sideOpen && rect.x < 306) continue;
        var hit = false;
        for (var i = 0; i < boxes.length; i++) {
          var b = boxes[i];
          if (rect.x < b.x + b.w && rect.x + rect.w > b.x && rect.y < b.y + b.h && rect.y + rect.h > b.y) { hit = true; break; }
        }
        if (hit) continue;
        boxes.push(rect);
        ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fillRect(lx, ly - 9, tw, 18);
        ctx.fillStyle = '#25505f'; ctx.fillText(p.name, lx + 4, ly + 0.5);
      }
    }
  }

  // —— 玩家标记（与方岛同款：青圆白边 + 朝向光锥 + 小方标签）
  function stdPlayer(ctx, P, now) {
    if (!P) return;
    var mx = Mp.sx(P.x), my = Mp.sy(P.z);
    ctx.save(); ctx.translate(mx, my); ctx.rotate(-(P.yaw || 0));
    var grd = ctx.createRadialGradient(0, 0, 1, 0, 0, 26);
    grd.addColorStop(0, 'rgba(20,196,238,.45)'); grd.addColorStop(1, 'rgba(20,196,238,0)');
    ctx.fillStyle = grd; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 26, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#14c4ee'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(mx, my, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '700 12px ' + MAP_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tw2 = ctx.measureText('小方').width;
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(mx - tw2 / 2 - 5, my + 12, tw2 + 10, 18);
    ctx.fillStyle = '#0f6f8c'; ctx.fillText('小方', mx, my + 21.5);
  }

  // —— 导航虚线 + 目的地标记（与方岛同风格）
  function stdNav(ctx, w, h, now, b) {
    var target = Mp.picked || (XF.game && XF.game.nav);
    if (!target) return;
    var gx = Mp.sx(target.x), gy = Mp.sy(target.z);
    if (gx < -60 || gx > w + 60 || gy < -60 || gy > h + 60) return;
    var P = XF.player;
    var pIn = P && P.x > b[0] - 300 && P.x < b[1] + 300 && P.z > b[2] - 300 && P.z < b[3] + 300;
    if (pIn) {
      var ax = Mp.sx(P.x), ay = Mp.sy(P.z);
      ctx.save(); ctx.setLineDash([9, 7]); ctx.lineDashOffset = -(now * 0.02) % 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(gx, gy);
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,122,0,.95)'; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.restore();
    }
    var pulse = 0.5 + 0.5 * Math.sin(now * 0.004);
    ctx.strokeStyle = 'rgba(255,154,26,' + (0.5 - pulse * 0.28) + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(gx, gy, 12 + pulse * 8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ff9a1a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(gx, gy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(gx, gy, 3, 0, Math.PI * 2); ctx.fill();
    if (Mp.picked && P) {
      var txt = target.name + ' · ' + Math.round(Math.hypot(target.x - P.x, target.z - P.z)) + 'm';
      ctx.font = '600 12px ' + MAP_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var tw = ctx.measureText(txt).width + 16;
      var lx = Math.min(w - tw / 2 - 8, Math.max(tw / 2 + 8, gx)), ly = Math.max(84, gy - 28);
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(lx - tw / 2, ly - 11, tw, 22, 6); else ctx.rect(lx - tw / 2, ly - 11, tw, 22); ctx.fill();
      ctx.fillStyle = '#9a4b00'; ctx.fillText(txt, lx, ly + 0.5);
    }
  }

  // —— 左下角白底图例（与方岛完全一致）
  function stdLegend(ctx, w, h) {
    var lg = [['home', '住宅'], ['shop', '商店'], ['park', '公园'], ['station', '车站'], ['school', '学校'], ['tower', '观光塔'], ['landmark', '地标']];
    var x0 = 24, y0 = h - 78;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.strokeStyle = 'rgba(20,120,160,.18)'; ctx.lineWidth = 1;
    var lw = 0; ctx.font = '600 11px ' + MAP_FONT;
    lg.forEach(function (it) { lw += ctx.measureText(it[1]).width + 26; });
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y0, lw + 14, 26, 8) : ctx.rect(x0, y0, lw + 14, 26); ctx.fill(); ctx.stroke();
    var cur = x0 + 10; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    lg.forEach(function (it) {
      ctx.fillStyle = POI_COL[it[0]] || '#2aa7d4'; ctx.beginPath(); ctx.arc(cur + 4, y0 + 13, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a586c'; ctx.fillText(it[1], cur + 12, y0 + 13.5);
      cur += ctx.measureText(it[1]).width + 26;
    });
    ctx.restore();
  }

  // —— 右上角指北针（与方岛完全一致）
  function stdCompass(ctx, w, h) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = 'rgba(20,120,160,.22)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(w - 46, 96, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b6a86'; ctx.font = '700 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', w - 46, 92); ctx.fillRect(w - 47, 98, 2, 9);
    ctx.restore();
  }

  // —— 左下角比例尺（同方岛配色，按区域缩放自动选整十刻度）
  function stdScale(ctx, w, h) {
    var s = Mp.view.s, steps = [10, 20, 50, 100, 200, 500, 1000, 2000], pick = steps[0];
    for (var i = 0; i < steps.length; i++) { pick = steps[i]; if (steps[i] * s >= 46) break; }
    var len = pick * s;
    ctx.save();
    ctx.fillStyle = 'rgba(18,74,104,.6)'; ctx.fillRect(30, h - 34, len, 3);
    ctx.font = '600 11px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(18,74,104,.8)';
    ctx.fillText(pick >= 1000 ? (pick / 1000) + 'km' : pick + 'm', 30, h - 40);
    ctx.restore();
  }

  // —— 右下角小图例胶囊（白底，与左下角图例同一材质）
  function stdMiniLegend(ctx, w, h, items) {
    ctx.save(); ctx.font = '600 11px ' + MAP_FONT;
    var tw = 0; items.forEach(function (it) { tw = Math.max(tw, ctx.measureText(it.label).width); });
    var bw = 48 + tw + 12, bh = 12 + items.length * 20;
    var x0 = w - bw - 20, y0 = h - bh - 18;
    ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.strokeStyle = 'rgba(20,120,160,.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y0, bw, bh, 8) : ctx.rect(x0, y0, bw, bh); ctx.fill(); ctx.stroke();
    items.forEach(function (it, i) {
      var yy = y0 + 16 + i * 20;
      ctx.strokeStyle = it.col; ctx.lineWidth = 2.4; ctx.setLineDash(it.dash || []);
      ctx.beginPath(); ctx.moveTo(x0 + 10, yy); ctx.lineTo(x0 + 36, yy); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#2a586c'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(it.label, x0 + 42, yy + 0.5);
    });
    ctx.restore();
  }

  // =====================================================================
  // 康岛地图（真实岛形几何 + 方岛同款浅色海面/沙/绿/建筑底印/POI）
  // =====================================================================
  var KD_BLK = {
    kd_hotel: 1, kd_shoprow: 1, kd_divehut: 1, kd_shop: 1, kd_porch: 1, kd_castle: 1, kd_bumper: 1,
    kd_restaurant: 1, kd_station: 1, kd_hub: 1, kd_rv: 1, kd_lotus_desk: 1, kd_lotus_pylon: 1,
    kd_hs: 1, kd_aurora: 1, kd_aurora_st: 1, kd_museum: 1, kd_hs2: 1, kd_activity: 1,
    kd_happy_st: 1, kd_bouncy: 1, kd_snack: 1, kd_kiosk: 1, kd_stall: 1, kd_arch: 1,
    kd_ride: 1, kd_booth: 1, kd_a_kiosk: 1, platform: 1
  };
  var KD_GREEN = { main: '#cfe3b2', hotspring: '#cfe3b2', aurora: '#d8e9ee', volcano: '#e3dcc9', green: '#cfe3b2', food: '#d3e6b8', happy: '#cfe3b2', explore: '#cfe3b2', lotus: '#d6e8c0' };

  function kdTrace(ctx, KD, isl, scale) {
    var N = 84; ctx.beginPath();
    for (var k = 0; k <= N; k++) {
      var a = k / N * Math.PI * 2, e = KD.edgeOf ? KD.edgeOf(isl, a) : 1;
      var lx = isl.cx + Math.cos(a) * isl.rx * e * scale, lz = isl.cz + Math.sin(a) * isl.rz * e * scale;
      var px = Mp.sx(KDX + lx), py = Mp.sy(KDZ + lz);
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  Mp.drawKangdao = function (ctx, w, h, now) {
    var KD = XF.world && XF.world.kangdao, P = XF.player;
    stdSeaBg(ctx, w, h);
    var s = Mp.view.s;
    var ids = (KD && KD.order && KD.isl) ? KD.order.slice() : [];
    ids.sort(function (a, b) { return ((KD.isl[a].rx * KD.isl[a].rz) - (KD.isl[b].rx * KD.isl[b].rz)); });

    // 1) 岛屿：沙滩外环 + 草地内芯（与方岛海岸同色同描边）
    ids.forEach(function (id) {
      var isl = KD.isl[id]; if (!isl || !isl.rx) return;
      var cx = Mp.sx(KDX + isl.cx), cy = Mp.sy(KDZ + isl.cz);
      if (id === 'hub') {
        // 中转枢纽：人工平台 → 浅色城市底
        var x0 = Mp.sx(KDX + isl.cx - isl.rx), x1 = Mp.sx(KDX + isl.cx + isl.rx);
        var y0 = Mp.sy(KDZ + isl.cz - isl.rz), y1 = Mp.sy(KDZ + isl.cz + isl.rz);
        ctx.save();
        ctx.fillStyle = '#f3e5c4'; ctx.strokeStyle = 'rgba(196,178,138,.75)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y0, x1 - x0, y1 - y0, Math.max(8, 24 * s)); else ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.fill(); ctx.stroke();
        var ins = Math.max(3, 6 * s);
        ctx.fillStyle = '#edf0f0';
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0 + ins, y0 + ins, x1 - x0 - ins * 2, y1 - y0 - ins * 2, Math.max(5, 18 * s)); else ctx.rect(x0 + ins, y0 + ins, x1 - x0 - ins * 2, y1 - y0 - ins * 2); ctx.fill();
        ctx.restore();
      } else {
        kdTrace(ctx, KD, isl, 1.0); ctx.fillStyle = '#f3e5c4'; ctx.fill();
        ctx.strokeStyle = 'rgba(196,178,138,.75)'; ctx.lineWidth = 1.2; ctx.stroke();
        kdTrace(ctx, KD, isl, 0.86); ctx.fillStyle = KD_GREEN[id] || '#cfe3b2'; ctx.fill();
      }
      // 岛名（同方岛分区标签的淡青字；避开岛心 POI 标签）
      var nm = KD_NAMES[id] || id, fs = id === 'main' ? 24 : 15;
      ctx.font = '800 ' + fs + 'px ' + MAP_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(38,86,108,.26)';
      var ly;
      if (id === 'hub') ly = Mp.sy(KDZ + isl.cz + isl.rz) + 14;
      else if (id === 'main' || id === 'aurora') ly = cy - isl.rz * 0.52 * s;
      else ly = cy + isl.rz * 0.48 * s;
      ctx.fillText(nm, cx, ly);
    });

    // 1.5) 康岛绿化带 + 环岛椰林（沿每座岛内缘成带，酒店/海滩/步道周边加密）
    function kdPalm(wx, wz, rr) {
      var px = Mp.sx(wx), py = Mp.sy(wz);
      if (px < 290 || px > w - 12 || py < 70 || py > h - 80) return;
      ctx.strokeStyle = 'rgba(126,104,70,.85)'; ctx.lineWidth = Math.max(0.9, 1.1 * s);
      ctx.beginPath(); ctx.moveTo(px, py + 2.2); ctx.lineTo(px, py - 0.6); ctx.stroke();
      ctx.fillStyle = 'rgba(72,146,96,.92)'; ctx.beginPath(); ctx.arc(px, py - 1.2, rr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(112,180,114,.9)'; ctx.beginPath(); ctx.arc(px - rr * 0.35, py - 1.7, rr * 0.55, 0, Math.PI * 2); ctx.fill();
    }
    ids.forEach(function (id) {
      var isl = KD.isl[id]; if (!isl || !isl.rx || id === 'hub') return;
      // 浅绿腰带：沿岛内缘描一圈
      kdTrace(ctx, KD, isl, 0.86);
      ctx.strokeStyle = 'rgba(166,205,132,.9)'; ctx.lineWidth = Math.max(2.2, 8 * s); ctx.lineJoin = 'round'; ctx.stroke();
      kdTrace(ctx, KD, isl, 0.82);
      ctx.strokeStyle = 'rgba(196,224,160,.75)'; ctx.lineWidth = Math.max(1.2, 3.5 * s); ctx.stroke();
      // 椰林：沿腰带均匀种一圈
      var np = id === 'main' ? 26 : 12;
      for (var pi = 0; pi < np; pi++) {
        var pa = pi / np * Math.PI * 2 + (id.length * 0.37);
        var pe = KD.edgeOf ? KD.edgeOf(isl, pa) : 1;
        var plx = isl.cx + Math.cos(pa) * isl.rx * pe * 0.825;
        var plz = isl.cz + Math.sin(pa) * isl.rz * pe * 0.825;
        kdPalm(KDX + plx, KDZ + plz, Math.max(1.7, 2.5 * s + 0.8));
      }
    });

    // 2) 缆车线 / 接驳船线（细白边 + 浅灰蓝虚线，与道路同一套色）
    function kdLine(pts, col, dash) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); pts.forEach(function (p, i) { var px = Mp.sx(KDX + p[0]), py = Mp.sy(KDZ + p[1]); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
      ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 4.8; ctx.stroke();
      ctx.setLineDash(dash || [7, 6]); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.restore();
    }
    var hm = [-40, -93];
    [[-290, -340], [161, -400], [372, -352], [-426, 367], [85, 270], [370, 257], [510, -96]].forEach(function (p) { kdLine([hm, p], '#8fb2c6', [7, 6]); });
    kdLine([[-1000, 112], [-503, 167]], '#8fb2c6', [7, 6]);
    kdLine([[-503, 167], [46, -9]], '#8fb2c6', [7, 6]);
    kdLine([[-150, 294], [30, 337]], '#6faec9', [10, 5]);

    // 3) 建筑底印（来自真实碰撞体，颜色与方岛楼块 #bccdd9 一致）
    stdFoot(ctx, function (c) { return !!KD_BLK[c.tag]; });

    // 4) POI / 导航 / 玩家 / 图例 / 指北针 / 比例尺
    stdPois(ctx, w, h, Mp._poisOfRegion());
    stdNav(ctx, w, h, now, Mp.REGION.kangdao.b);
    if (P && P.x > -9900 && P.x < -7500 && P.z > 1950 && P.z < 3350) stdPlayer(ctx, P, now);
    stdLegend(ctx, w, h);
    stdCompass(ctx, w, h);
    stdScale(ctx, w, h);
    stdMiniLegend(ctx, w, h, [
      { col: '#8fb2c6', dash: [7, 6], label: '环岛缆车' },
      { col: '#6faec9', dash: [10, 5], label: '风味岛接驳船' }
    ]);
  };

  // =====================================================================
  // 天空王国地图（同一套方岛底图，只是海面背景换成浅色云海）
  // =====================================================================
  function skyClouds(ctx, w, h, now) {
    for (var i = 0; i < 22; i++) {
      var cx = ((i * 211.7 + now * 0.006 * (6 + i % 4)) % (w + 440)) - 220;
      var cy = 60 + ((i * 137.3) % Math.max(140, h - 130));
      var rx = 130 + (i * 53) % 150, ry = 38 + (i * 29) % 44;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
      var cg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      cg.addColorStop(0, 'rgba(255,255,255,.62)'); cg.addColorStop(0.55, 'rgba(255,255,255,.32)'); cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  Mp.drawSky = function (ctx, w, h, now) {
    var S = (XF.world && XF.world.skycity) || { x: SKX, y: 320, z: SKZ };
    var EX = XF.world && XF.world.skyExpanse;
    var P = XF.player, s = Mp.view.s;
    stdSeaBg(ctx, w, h);
    skyClouds(ctx, w, h, now);

    // 1) 浮空台地：160km² 外沿 → 浅绿带 → 城市浅灰（与方岛岛屿同层次）
    var BX0 = EX ? EX.x0 : S.x - 250, BX1 = EX ? EX.x1 : S.x + 250;
    var BZ0 = EX ? EX.z0 : S.z - 215, BZ1 = EX ? EX.z1 : S.z + 375;
    var x0 = Mp.sx(BX0), x1 = Mp.sx(BX1);
    var y0 = Mp.sy(BZ0), y1 = Mp.sy(BZ1);
    function plate(inset, fill, rad) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x0 + inset, y0 + inset, x1 - x0 - inset * 2, y1 - y0 - inset * 2, Math.max(4, rad));
      else ctx.rect(x0 + inset, y0 + inset, x1 - x0 - inset * 2, y1 - y0 - inset * 2);
      ctx.fillStyle = fill; ctx.fill();
    }
    ctx.save();
    ctx.shadowColor = 'rgba(80,130,160,.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    plate(0, '#f3e5c4', Math.max(4, 42 * s));
    ctx.restore();
    plate(7 * s, '#d5ebd2', Math.max(4, 36 * s));
    plate(14 * s, '#edf0f0', Math.max(4, 30 * s));
    ctx.strokeStyle = 'rgba(196,178,138,.75)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y0, x1 - x0, y1 - y0, Math.max(4, 42 * s)); else ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.stroke();

    // 2) 核心区详图底印（精细化的一小块）
    stdFoot(ctx, function (c) { return c.tag === 'building' && Math.abs(c.minX - S.x) < 300; });

    // 2.5) R56：160km² 国土分区底色——森林/湿地/牧场/农场/温室 + 全岛楼群底印（之前只画了核心区 300m，才显得像只有空街道）
    if (EX) {
      function useEll(c, fill, stroke, lbl, sub, col) {
        if (!c) return;
        var cx0 = Mp.sx(c.x), cy0 = Mp.sy(c.z), rrx = c.rx * s, rry = c.rz * s;
        if (rrx < 2 || rry < 2) return;
        ctx.save(); ctx.beginPath(); ctx.ellipse(cx0, cy0, rrx, rry, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
        ctx.restore();
        if (lbl && rrx > 22) {
          ctx.font = '700 ' + Math.max(8, Math.min(12, 8 + rrx * 0.04)) + 'px ' + MAP_FONT;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col || 'rgba(32,86,64,.72)';
          ctx.fillText(lbl, cx0, cy0 - (sub ? 6 : 0));
          if (sub) ctx.fillText(sub, cx0, cy0 + 7);
        }
      }
      useEll(EX.forest, 'rgba(150,196,146,.72)', 'rgba(86,142,102,.7)', '云岭森林', '自然栖息地', 'rgba(28,82,52,.82)');
      useEll(EX.wetland, 'rgba(154,214,222,.72)', 'rgba(88,160,176,.75)', '云海湿地', '生态观测站', 'rgba(24,82,100,.82)');
      useEll(EX.innovation, 'rgba(190,226,168,.7)', 'rgba(104,156,92,.6)', '农业科创', '立体森林温室', 'rgba(38,92,48,.78)');
      if (EX.ranch) {
        var rcx = Mp.sx(EX.ranch.x), rcy = Mp.sy(EX.ranch.z), rrw = EX.ranch.rx * s, rrh = EX.ranch.rz * s;
        ctx.fillStyle = 'rgba(196,222,150,.78)'; ctx.fillRect(rcx - rrw, rcy - rrh, rrw * 2, rrh * 2);
        ctx.strokeStyle = 'rgba(150,122,72,.85)'; ctx.lineWidth = 1.2; ctx.strokeRect(rcx - rrw, rcy - rrh, rrw * 2, rrh * 2);
        if (rrw > 18) {
          ctx.font = '700 10px ' + MAP_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(92,52,28,.85)';
          ctx.fillText('云顶生态牧场', rcx, rcy - 5); ctx.fillText('养殖场 · 雪花牛', rcx, rcy + 8);
        }
      }
      // 云上机场跑道/航站楼示意
      if (EX.airport) {
        var apx = Mp.sx(EX.airport.x), apy = Mp.sy(EX.airport.z);
        ctx.fillStyle = 'rgba(176,196,208,.9)';
        ctx.fillRect(apx - 380 * s, apy + 112 * s, 1200 * s, 76 * s);
        ctx.fillStyle = '#bccdd9';
        ctx.fillRect(apx - 260 * s, apy - 160 * s, 520 * s, 180 * s);
        if (s > 0.035) {
          ctx.font = '700 10px ' + MAP_FONT; ctx.fillStyle = 'rgba(38,74,96,.82)'; ctx.textAlign = 'center';
          ctx.fillText('云上机场', apx, apy - 180 * s);
        }
      }
      // 全岛真实楼群底印：碰撞盒遍历整块台地，太小的楼在缩小时也至少画 1.3px，避免“只有街道没有楼”
      var cols0 = (XF.world && XF.world.colliders) || [];
      ctx.fillStyle = 'rgba(150,174,196,.95)';
      for (var bi0 = 0; bi0 < cols0.length; bi0++) {
        var cc = cols0[bi0];
        if (cc.type !== 'box' || (cc.tag !== 'building' && cc.tag !== 'barn')) continue;
        if (cc.minX < EX.x0 || cc.maxX > EX.x1 || cc.minZ < EX.z0 || cc.maxZ > EX.z1) continue;
        var bx0 = Mp.sx(cc.minX), by0 = Mp.sy(cc.minZ);
        var bw0 = (cc.maxX - cc.minX) * s, bd0 = (cc.maxZ - cc.minZ) * s;
        var rw0 = Math.max(1.5, bw0), rh0 = Math.max(1.5, bd0);
        ctx.fillRect(bx0 + (bw0 - rw0) / 2, by0 + (bd0 - rh0) / 2, rw0, rh0);
      }
    }

    // 3) 160km² 路网：云脊路纵贯南北 + 东西向宽街 + 南北向大道
    if (EX) {
      var ridgeX = S.x + 2600;
      stdRoad(ctx, [[ridgeX, EX.z0 + 200], [ridgeX, EX.z1 - 200]], 76, true);
      [S.x + 1500, S.x + 4200, S.x + 7000, S.x + 9800].forEach(function (rx) {
        stdRoad(ctx, [[rx, EX.z0 + 200], [rx, EX.z1 - 200]], 46, false);
      });
      for (var rz = EX.z0 + 900; rz < EX.z1; rz += 820) {
        stdRoad(ctx, [[EX.x0 + 200, rz], [EX.x1 - 200, rz]], 40, false);
      }
      // 天光坛
      var tx = Mp.sx(S.x + 7000), ty = Mp.sy(S.z + 2600), tr = Math.max(5, 260 * s);
      ctx.beginPath(); ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fillStyle = '#dfe9ea'; ctx.fill();
      ctx.strokeStyle = '#9dc8cf'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(tx, ty, Math.max(2, 72 * s), 0, Math.PI * 2);
      ctx.fillStyle = '#8fd4e0'; ctx.fill();
      // 生态农场田垄
      var fx = Mp.sx(S.x + 10500), fz = Mp.sy(S.z - 900);
      ctx.fillStyle = 'rgba(157,189,120,.5)';
      for (var f = 0; f < 9; f++) ctx.fillRect(fx - Math.max(6, 700 * s), fz + f * Math.max(3, 92 * s), Math.max(12, 1400 * s), Math.max(2, 62 * s));
    }
    function road(pts, width, main) { stdRoad(ctx, pts.map(function (p) { return [S.x + p[0], S.z + p[1]]; }), width, main); }
    road([[0, -137], [0, 58], [0, 290]], 20, true);
    road([[-120, 58], [0, 58], [120, 58]], 16, false);
    road([[-19, 58], [-19, 110], [-70, 140], [-130, 152]], 12, false);
    road([[19, 104], [70, 120], [120, 150]], 12, false);
    road([[0, 290], [0, 330]], 10, false);

    // 4) B1 环新城线（细虚线）
    var BUS_ROUTE = [[-9, 300], [-9, 76], [-38, 54], [-70, 26], [-44, -4], [0, -22], [44, -4], [70, 26], [38, 54], [9, 76], [9, 300], [0, 307]];
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function busPath() { ctx.beginPath(); BUS_ROUTE.forEach(function (p, i) { var px = Mp.sx(S.x + p[0]), py = Mp.sy(S.z + p[1]); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.closePath(); }
    busPath(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4.8; ctx.stroke();
    ctx.setLineDash([6, 5]); busPath(); ctx.strokeStyle = '#8fb2c6'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();

    // 5) S1 云海快线：机场 ↔ 天光坛 ↔ 云边新家（和打车一样是天空王国主流交通）
    var SB = XF.world && XF.world.skyBus;
    if (SB && SB.stops && SB.stops.length) {
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      function s1Path() {
        ctx.beginPath();
        SB.stops.forEach(function (st, i) {
          var px = Mp.sx(st.x), py = Mp.sy(st.z);
          if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        });
        ctx.closePath();
      }
      s1Path(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4.8; ctx.stroke();
      ctx.setLineDash([7, 5]); s1Path(); ctx.strokeStyle = '#168aa8'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.restore();
    }

    // 6) POI / 人物 / 导航 / 玩家 / 图例 / 指北针 / 比例尺
    stdPois(ctx, w, h, Mp._poisOfRegion());
    stdNav(ctx, w, h, now, Mp.REGION.sky.b);
    if (P && P.x > BX0 && P.x < BX1 && P.z > BZ0 && P.z < BZ1) stdPlayer(ctx, P, now);
    stdLegend(ctx, w, h);
    stdCompass(ctx, w, h);
    stdScale(ctx, w, h);
    stdMiniLegend(ctx, w, h, [
      { col: '#168aa8', dash: [6, 5], label: 'S1 云海快线（无人巴士）' },
      { col: '#8fb2c6', dash: [6, 5], label: 'B1 环新城线（核心区巴士）' },
      { col: '#b3c4d0', dash: [], label: '云脊路 / 宽街' },
      { col: '#d4548f', dash: [], label: '关键人物' }
    ]);
  };
})();
