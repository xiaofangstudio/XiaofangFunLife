/* 小方趣生活 · HUD：时间/天气/方币/区域、圆形小地图、任务追踪、交互提示、区域横幅、toast、字幕由过场模块管理 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var H = { el: {}, visible: false, bannerT: 0, curArea: null, _acc: 0, _t2: 0, quest: null };
  XF.ui.hud = H;

  var WEATHER_ICON = { sunny: '☀', cloudy: '⛅', rain: '🌧', storm: '⛈', fog: '🌫', snow: '❄' };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  H.init = function () {
    var root = document.getElementById('ui');
    this.root = root;
    var hud = el('div'); hud.id = 'hud'; hud.className = 'hidden';
    hud.innerHTML = [
      '<div class="hud-tl">',
      '  <div class="hud-chip pe hud-click" id="chipTime" title="点击调整时间 · 时间加速"><span id="hudWeather">☀</span><div><div class="hud-time" id="hudTime">08:00</div><div class="hud-date" id="hudDate">7月18日 周六</div></div><span class="chip-go">▸</span></div>',
      '  <div class="hud-chip pe hud-click" id="chipMoney" title="点击调整时间 · 查看方币"><span style="color:var(--gold)">方币</span><span class="hud-money" id="hudMoney">200</span><span class="chip-go">▸</span></div>',
      '  <div class="hud-chip hud-loc"><b id="hudArea">栖霞社区</b><span id="hudSub">栖霞社区 17 号</span></div>',
      '</div>',
      '<div class="hud-tr">',
      '  <div id="minimapWrap"><canvas id="minimap" width="352" height="352"></canvas><div class="north">N</div><div class="ring"></div></div>',
      '  <div class="quest-box pe" id="questBox"><div class="qh"><span id="questKicker">主线</span><span id="questToggle">▾</span></div><div class="qt" id="questTitle"></div><div class="qd" id="questDesc"></div><div class="qo" id="questObj"></div><div class="qdist" id="questDist"></div></div>',
      '</div>',
      '<div class="hud-bl">',
      '  <span class="keyhint"><b>WASD</b>移动</span><span class="keyhint"><b>Shift</b>奔跑</span><span class="keyhint"><b>空格</b>跳跃</span><span class="keyhint"><b>E</b>互动</span><span class="keyhint"><b>T</b>聊天</span><span class="keyhint"><b>P</b>手机</span><span class="keyhint"><b>M</b>地图</span><span class="keyhint"><b>B</b>背包</span><span class="keyhint"><b>F</b>拍照</span>',
      '</div>',
      '<div class="hud-br">',
      '  <div class="roundbtn pe" id="hbPhone" title="手机 (P)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="2.5" width="12" height="19" rx="3"/><line x1="10" y1="18.5" x2="14" y2="18.5"/></svg></div>',
      '  <div class="roundbtn pe" id="hbMap" title="地图 (M)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><line x1="9" y1="4" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="20"/></svg></div>',
      '  <div class="roundbtn pe" id="hbBag" title="背包 (B)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 8h14l1 12H4z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg></div>',
      '  <div class="roundbtn pe" id="hbSet" title="设置 (Esc)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg></div>',
      '</div>',
      '<div id="navArrow"><div class="na-wrap"><svg viewBox="0 0 24 24"><path d="M12 3l7 16-7-4.4L5 19z" fill="currentColor"/></svg></div><span id="navDist">0m</span></div>',
      '<div id="regionBanner"><h3></h3><p></p></div>',
      '<div id="interact"><span class="key">E</span><span class="txt"><b></b></span></div>',
      '<div id="keyTip"></div>',
      '<div id="toasts"></div>'
    ].join('');
    root.appendChild(hud);
    this.el.hud = hud;
    this.el.time = hud.querySelector('#hudTime'); this.el.date = hud.querySelector('#hudDate'); this.el.weather = hud.querySelector('#hudWeather');
    this.el.money = hud.querySelector('#hudMoney'); this.el.area = hud.querySelector('#hudArea'); this.el.sub = hud.querySelector('#hudSub');
    this.el.minimap = hud.querySelector('#minimap'); this.mm = this.el.minimap.getContext('2d');
    this.el.questBox = hud.querySelector('#questBox'); this.el.qKick = hud.querySelector('#questKicker'); this.el.qTitle = hud.querySelector('#questTitle');
    this.el.qDesc = hud.querySelector('#questDesc'); this.el.qObj = hud.querySelector('#questObj'); this.el.qDist = hud.querySelector('#questDist');
    this.el.banner = hud.querySelector('#regionBanner'); this.el.interact = hud.querySelector('#interact');
    this.el.navArrow = hud.querySelector('#navArrow'); this.el.navDist = hud.querySelector('#navDist');
    this.el.tip = hud.querySelector('#keyTip'); this.el.toasts = hud.querySelector('#toasts');
    this.el.questBox.addEventListener('click', function () { H.el.questBox.classList.toggle('collapsed'); });
    var mmw = hud.querySelector('#minimapWrap');
    if (mmw) { mmw.style.cursor = 'pointer'; mmw.title = '打开方岛地图 (M)'; mmw.addEventListener('click', function (e) { e.stopPropagation(); if (XF.ui.map) XF.ui.map.open(); }); }
    hud.querySelector('#hbPhone').addEventListener('click', function () { if (XF.ui.phone) XF.ui.phone.toggle(); });
    hud.querySelector('#hbMap').addEventListener('click', function () { if (XF.ui.map) XF.ui.map.toggle(); });
    hud.querySelector('#hbBag').addEventListener('click', function () { if (XF.ui.bag) XF.ui.bag.toggle(); else if (XF.ui.phone) XF.ui.phone.openApp('bag'); });
    hud.querySelector('#hbSet').addEventListener('click', function () { if (XF.ui.settings) XF.ui.settings.open(); });
    // R13：点时间 / 方币 → 打开时间加速双轮盘
    var openTW = function (e) { e.stopPropagation(); if (XF.ui.timewheel) XF.ui.timewheel.open(); };
    var ct = hud.querySelector('#chipTime'), cm = hud.querySelector('#chipMoney');
    if (ct) ct.addEventListener('click', openTW);
    if (cm) cm.addEventListener('click', openTW);
  };

  H.setVisible = function (v) { this.visible = v; if (this.el.hud) this.el.hud.classList.toggle('hidden', !v); };

  // 通用站内面板（电梯楼层 / 服务中心 / 换乘口 / 站次表）
  H.stationPanel = function (opts) {
    H.closeStationPanel();
    var mask = el('div', 'modal-mask'); mask.id = 'stnMask';
    var m = el('div', 'modal panel in'); m.id = 'stnModal';
    m.style.width = 'min(540px, 92vw)';
    var head = el('div', 'mhead'); head.innerHTML = '<h2>' + (opts.title || '') + '</h2>';
    var close = el('div', 'close', '✕'); head.appendChild(close); m.appendChild(head);
    var body = el('div'); body.style.cssText = 'padding:16px 22px 8px;max-height:54vh;overflow:auto';
    if (opts.sub) { var sb = el('div', '', opts.sub); sb.style.cssText = 'color:#5d7180;font-size:13px;line-height:1.65;margin-bottom:12px'; body.appendChild(sb); }
    (opts.rows || []).forEach(function (r) {
      var row = el('div');
      var dis = !!r.disabled;
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;margin-bottom:9px;border-radius:13px;background:' +
        (r.active ? 'rgba(24,140,180,.14)' : 'rgba(24,120,160,.055)') + ';border:1px solid ' + (r.active ? 'rgba(24,140,180,.5)' : 'rgba(24,120,160,.16)') + ';cursor:' + (dis ? 'not-allowed' : 'pointer') + ';opacity:' + (dis ? '.5' : '1');
      row.innerHTML = '<div style="min-width:0"><div style="font-weight:700;color:#154b62;font-size:15px">' + r.label + '</div>' +
        (r.desc ? '<div style="font-size:12px;color:#6a7d8a;margin-top:3px;line-height:1.5">' + r.desc + '</div>' : '') + '</div>' +
        (r.value ? '<div style="font-size:12px;color:#0f8fb4;white-space:nowrap;text-align:right">' + r.value + '</div>' : '');
      if (!dis && r.onClick) row.onclick = function () { r.onClick(); };
      body.appendChild(row);
    });
    m.appendChild(body);
    var foot = el('div', 'mfoot');
    var b = el('button', 'btn small', '关闭 (Esc)');
    b.onclick = function () { H.closeStationPanel(); };
    foot.appendChild(b); m.appendChild(foot);
    mask.appendChild(m);
    document.getElementById('ui').appendChild(mask);
    mask.addEventListener('click', function (e) { if (e.target === mask) H.closeStationPanel(); });
    close.onclick = function () { H.closeStationPanel(); };
    H.stationOpen = true;
    if (XF.player) XF.player.inputLocked = true;
  };
  H.closeStationPanel = function () {
    var m = document.getElementById('stnMask');
    if (m) m.remove();
    if (H.stationOpen) {
      H.stationOpen = false;
      var busy = (XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) || (XF.ui.cutscene && XF.ui.cutscene.active);
      if (XF.player && !busy) XF.player.inputLocked = false;
    }
  };

  H.toast = function (msg, gold) {
    if (!this.el.toasts) return;
    var t = el('div', 'toast' + (gold ? ' gold' : ''), msg);
    this.el.toasts.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 240); }, 2600);
    while (this.el.toasts.children.length > 4) this.el.toasts.removeChild(this.el.toasts.firstChild);
  };
  H.tip = function (html, ms) {
    if (!this.el.tip) return;
    this.el.tip.innerHTML = html; this.el.tip.classList.add('on');
    clearTimeout(this._tipTimer);
    this._tipTimer = setTimeout(function () { H.el.tip.classList.remove('on'); }, ms || 3600);
  };
  H.banner = function (name, intro) {
    this.el.banner.querySelector('h3').textContent = name;
    this.el.banner.querySelector('p').textContent = intro || '';
    this.el.banner.classList.add('on'); this.bannerT = 4.2;
  };
  H.showInteract = function (label) {
    if (!this.el.interact) return;
    if (this._iLabel === label) return;
    this._iLabel = label;
    this.el.interact.querySelector('.txt b').textContent = label;
    this.el.interact.classList.add('on');
  };
  H.hideInteract = function () { if (this._iLabel !== null) { this._iLabel = null; if (this.el.interact) this.el.interact.classList.remove('on'); } };

  // 任务追踪
  H.setQuest = function (q) {
    this.quest = q;
    if (!q) { this.el.questBox.style.display = 'none'; return; }
    this.el.questBox.style.display = '';
    this.el.qKick.textContent = q.kicker || '主线';
    this.el.qTitle.textContent = q.title || '';
    this.el.qDesc.textContent = q.desc || '';
    this.el.qObj.innerHTML = q.obj ? ('<i></i>' + q.obj) : '';
    this.el.qDist.textContent = '';
  };

  H.update = function (dt) {
    if (!this.visible) return;
    var C = XF.clock;
    this._t2 += dt;
    if (this._t2 > 0.2) {
      this._t2 = 0;
      if (this.el.time) {
        this.el.time.textContent = C.timeStr();
        var sinfo = C.seasonInfo ? C.seasonInfo() : null;
        this.el.date.textContent = C.dateStr() + (sinfo ? ' · ' + sinfo.icon + sinfo.name : '');
        this.el.weather.textContent = WEATHER_ICON[C.weather] || '☀';
        var G = XF.game;
        if (G) this.el.money.textContent = G.state.money;
      }
      // 区域检测
      var P = XF.player;
      if (P && !P.hidden && !P.interior) {
        var a = XF.data.areaAt(P.x, P.z);
        var sky = XF.world && XF.world.skycity;
        var inNewCity = !!(sky && sky.contains && sky.contains(P.x, P.z) && P.y > 200);
        var name = inNewCity ? (P.y > 380 ? '天空王国 · 观云台' : (P.y > 330 ? '天空王国 · 云巅之光酒店' : '天空王国 · 新城')) : ((P.y > 150 || P.x > 5000) ? '天空王国 · 云上中转站' : (a ? a.name : '方岛'));
        if (name !== this.curArea && !(XF.world.interiors && XF.world.interiors.current)) {
          this.curArea = name;
          this.el.area.textContent = name;
          if (a && a.intro) this.banner(a.name, a.intro);
          if (XF.game && XF.game.discover) XF.game.discover('area_' + (a ? a.id : 'island'), a ? a.name : '方岛');
        }
        // 最近 POI 作为副标题
        var near = null, nd = 1e9;
        for (var i = 0; i < XF.data.pois.length; i++) { var p = XF.data.pois[i]; var d = (p.x - P.x) * (p.x - P.x) + (p.z - P.z) * (p.z - P.z); if (d < nd) { nd = d; near = p; } }
        if (near) this.el.sub.textContent = Math.sqrt(nd) < near.r + 12 ? near.name : '';
      }
      // 任务距离
      if (this.quest && this.quest.target && P) {
        var d2 = Math.sqrt((this.quest.target.x - P.x) * (this.quest.target.x - P.x) + (this.quest.target.z - P.z) * (this.quest.target.z - P.z));
        this.el.qDist.textContent = d2 > 12 ? ('距离 ' + Math.round(d2) + ' 米') : '';
      }
    }
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) this.el.banner.classList.remove('on'); }
    // 小地图
    this._acc += dt;
    if (this._acc > 0.08) { this._acc = 0; this.drawMinimap(); this.updateNavArrow(); }
  };

  // 屏幕边缘的导航指向箭头（目标不在画面里也能找到方向）
  H.updateNavArrow = function () {
    var el2 = this.el.navArrow, P = XF.player, nav = XF.game && XF.game.nav;
    if (!el2) return;
    if (!P || !nav || P.hidden || XF.ui.map && XF.ui.map.vis) { el2.classList.remove('on'); return; }
    var dx = nav.x - P.x, dz = nav.z - P.z, d = Math.hypot(dx, dz);
    if (d < 7) { el2.classList.remove('on'); return; }
    var rel = Math.atan2(dx, dz) - (P.yaw + Math.PI);
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    var R = Math.min(window.innerWidth, window.innerHeight) * 0.29;
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2 - 30;
    el2.style.left = (cx + Math.sin(rel) * R) + 'px';
    el2.style.top = (cy - Math.cos(rel) * R) + 'px';
    el2.querySelector('.na-wrap').style.transform = 'rotate(' + (rel * 180 / Math.PI) + 'deg)';
    this.el.navDist.textContent = d > 950 ? (d / 1000).toFixed(1) + 'km' : Math.round(d) + 'm';
    el2.classList.add('on');
  };

  H.drawMinimap = function () {
    var ctx = this.mm, W = 352, Hh = 352, cx = W / 2, cy = Hh / 2;
    if (!ctx || !XF.player) return;
    var P = XF.player, scale = 1.22; // 像素/米（半径约 144m，街区清晰可读）
    function tx(x) { return cx + (x - P.x) * scale; }
    function ty(z) { return cy + (z - P.z) * scale; }

    ctx.clearRect(0, 0, W, Hh);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, W / 2, 0, Math.PI * 2); ctx.clip();
    // R17：室内小地图 —— 不再显示室外一片空白，改画当前室内平面图
    var IW = XF.world && XF.world.interiors;
    if (IW && IW.current) {
      ctx.fillStyle = '#eef4f2'; ctx.fillRect(0, 0, W, Hh);
      if (IW.current.drawMap) { try { IW.current.drawMap(ctx, { W: W, H: Hh, cx: cx, cy: cy, P: P }); } catch (e) { H._drawInteriorFallback(ctx, W, Hh, cx, cy, IW.current, P); } }
      else H._drawInteriorFallback(ctx, W, Hh, cx, cy, IW.current, P);
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#cbe4f2'; ctx.fillRect(0, 0, W, Hh); // 海

    // —— 海岸线多边形（只算一次） ——
    var T = XF.world.terrain;
    if (!H._coast && T && T.sd) {
      var rings = [[], []];
      var C0 = { x: 155, z: 215 };
      for (var a = 0; a < 360; a += 2) {
        var th = a * Math.PI / 180, dx = Math.cos(th), dz = Math.sin(th);
        [0, -90].forEach(function (lev, ri) {
          var lo = 0, hi = 2600;
          for (var it = 0; it < 24; it++) {
            var mid = (lo + hi) / 2;
            if (T.sd(C0.x + dx * mid, C0.z + dz * mid) > lev) hi = mid; else lo = mid;
          }
          var rr = (lo + hi) / 2; rings[ri].push([C0.x + dx * rr, C0.z + dz * rr]);
        });
      }
      H._coast = rings;
    }
    if (H._coast) {
      // 沙滩
      ctx.fillStyle = '#f2e3c1'; ctx.beginPath();
      H._coast[0].forEach(function (p, i) { i ? ctx.lineTo(tx(p[0]), ty(p[1])) : ctx.moveTo(tx(p[0]), ty(p[1])); });
      ctx.closePath(); ctx.fill();
      // 陆地 = 城区外荒岛荒野（R18）
      ctx.fillStyle = '#d3e5bd'; ctx.beginPath();
      H._coast[1].forEach(function (p, i) { i ? ctx.lineTo(tx(p[0]), ty(p[1])) : ctx.moveTo(tx(p[0]), ty(p[1])); });
      ctx.closePath(); ctx.fill();
      // 城区（建成区）：裁在荒野边界内再铺城区底色
      ctx.save(); ctx.beginPath();
      H._coast[1].forEach(function (p, i) { i ? ctx.lineTo(tx(p[0]), ty(p[1])) : ctx.moveTo(tx(p[0]), ty(p[1])); });
      ctx.closePath(); ctx.clip();
      ctx.fillStyle = '#e8eeec';
      ctx.fillRect(tx(-1110), ty(-790), (1312 + 1110) * scale, (1100 + 790) * scale);
      ctx.fillRect(tx(-1012), ty(1090), (760 + 1012) * scale, (1342 - 1090) * scale);
      ctx.restore();
    }

    var x0 = P.x - W / 2 / scale - 30, x1 = P.x + W / 2 / scale + 30;
    var z0 = P.z - Hh / 2 / scale - 30, z1 = P.z + Hh / 2 / scale + 30;

    // 公园
    if (XF.world.city && XF.world.city.parks) XF.world.city.parks.forEach(function (pk) {
      ctx.fillStyle = '#c9e6c8';
      ctx.fillRect(tx(pk.x0), ty(pk.z0), (pk.x1 - pk.x0) * scale, (pk.z1 - pk.z0) * scale);
    });

    // 道路：先白描边再填色，像真地图
    var roads = XF.data.roads || [];
    function roadPath(r) {
      ctx.beginPath();
      if (r.dir === 'ew') { ctx.moveTo(tx(r.from), ty(r.pos)); ctx.lineTo(tx(r.to), ty(r.pos)); }
      else { ctx.moveTo(tx(r.pos), ty(r.from)); ctx.lineTo(tx(r.pos), ty(r.to)); }
    }
    ctx.lineCap = 'round';
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < roads.length; i++) {
        var r = roads[i];
        if (r.dir === 'ew' ? (r.pos < z0 || r.pos > z1) : (r.pos < x0 || r.pos > x1)) continue;
        var wpx = Math.max(2.2, (r.hw * 2) * scale * (r.main ? 0.8 : 0.9));
        ctx.strokeStyle = pass === 0 ? '#a9c2d2' : '#ffffff';
        ctx.lineWidth = pass === 0 ? wpx + 2.4 : wpx;
        roadPath(r); ctx.stroke();
      }
    }

    // 楼块
    var foot = XF.world.city && XF.world.city.foot;
    if (foot) {
      ctx.fillStyle = '#a3bacd';
      for (var b = 0; b < foot.length; b++) {
        var bb = foot[b];
        if (bb.x + bb.w < x0 || bb.x - bb.w > x1 || bb.z + bb.d < z0 || bb.z - bb.d > z1) continue;
        var bw = Math.max(2, bb.w * scale), bd = Math.max(2, bb.d * scale);
        ctx.fillRect(tx(bb.x - bb.w / 2), ty(bb.z - bb.d / 2), bw, bd);
      }
    }

    // 地点
    var pois = XF.data.pois || [];
    for (var k = 0; k < pois.length; k++) {
      var p = pois[k], px = tx(p.x), py = ty(p.z);
      if (px < -20 || px > W + 20 || py < -20 || py > Hh + 20) continue;
      var col = { home: '#e8a23a', shop: '#2aa7d4', park: '#3fae74', station: '#69737c', school: '#e08a2c', tower: '#d46aa8', plaza: '#4cb6d8', landmark: '#8a97a3' }[p.kind] || '#2aa7d4';
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 5.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
    }

    // 导航点：橙点 + 白圈；超出视野时贴边并加一个指向箭头
    var nav = XF.game && XF.game.nav;
    if (nav) {
      var nx = tx(nav.x), ny = ty(nav.z), dx = nx - cx, dy = ny - cy, dd = Math.hypot(dx, dy), lim = W / 2 - 18;
      if (dd > lim) {
        nx = cx + dx / dd * lim; ny = cy + dy / dd * lim;
        ctx.save(); ctx.translate(nx, ny); ctx.rotate(Math.atan2(dy, dx));
        ctx.fillStyle = '#ff9a1a'; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-4, 6); ctx.lineTo(-4, -6); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.fillStyle = '#ff9a1a';
        ctx.beginPath(); ctx.arc(nx, ny, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }

    // 小方：朝向扇形 + 青蓝点
    var yaw = P.yaw || 0;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-yaw);
    var g = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    g.addColorStop(0, 'rgba(20,196,238,.55)'); g.addColorStop(1, 'rgba(20,196,238,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 34, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#14c4ee'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // 比例尺（1 格 = 50m）
    ctx.setLineDash([]); ctx.strokeStyle = 'rgba(18,74,104,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(24, Hh - 30); ctx.lineTo(24 + 50 * scale, Hh - 30); ctx.stroke();
    ctx.fillStyle = 'rgba(18,74,104,.75)'; ctx.font = '600 11px system-ui,sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('50m', 24, Hh - 36);
    ctx.restore();
  };

  // R17：通用室内平面图（没有专属 drawMap 的室内都用它）
  H._drawInteriorFallback = function (ctx, W, Hh, cx, cy, def, P) {
    var iw = def.w || 16, ih = def.d || 12;
    var sc = Math.min((W - 110) / iw, (Hh - 130) / ih);
    var ox = def.origin ? def.origin.x : 0, oz = def.origin ? def.origin.z : 0;
    var mx = P.x - ox, mz = P.z - oz;
    var x0 = cx - iw * sc / 2, y0 = cy - ih * sc / 2 + 8;
    // 地板 + 墙
    ctx.fillStyle = '#fbf7ee'; ctx.fillRect(x0, y0, iw * sc, ih * sc);
    ctx.strokeStyle = '#9fb8c6'; ctx.lineWidth = 4; ctx.strokeRect(x0, y0, iw * sc, ih * sc);
    ctx.strokeStyle = '#d9c7a6'; ctx.lineWidth = 1;
    for (var i = 1; i < Math.floor(iw / 2); i++) { ctx.beginPath(); ctx.moveTo(x0 + i * 2 * sc, y0); ctx.lineTo(x0 + i * 2 * sc, y0 + ih * sc); ctx.stroke(); }
    for (var j = 1; j < Math.floor(ih / 2); j++) { ctx.beginPath(); ctx.moveTo(x0, y0 + j * 2 * sc); ctx.lineTo(x0 + iw * sc, y0 + j * 2 * sc); ctx.stroke(); }
    // 交互点
    var spots = def.spots || [];
    for (var k = 0; k < spots.length; k++) {
      var sp = spots[k]; if (sp.lx === undefined) continue;
      var sx = x0 + (sp.lx + iw / 2) * sc, sy = y0 + (sp.lz + ih / 2) * sc;
      ctx.fillStyle = '#ffd66b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // 玩家点 + 朝向
    var px = x0 + (mx + iw / 2) * sc, py = y0 + (mz + ih / 2) * sc;
    ctx.save(); ctx.translate(px, py); ctx.rotate(-(P.yaw || 0));
    var g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    g.addColorStop(0, 'rgba(20,196,238,.55)'); g.addColorStop(1, 'rgba(20,196,238,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 30, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#14c4ee'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 标题
    ctx.fillStyle = '#123c54'; ctx.font = '800 14px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(def.name || '室内', cx, y0 - 18);
    ctx.fillStyle = '#5f7f90'; ctx.font = '600 9px system-ui,sans-serif';
    ctx.fillText('室内平面图', cx, y0 - 4);
  };
})();


