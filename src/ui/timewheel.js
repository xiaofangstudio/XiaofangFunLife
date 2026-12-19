/* 小方趣生活 · R13：时间加速双轮盘（季节 春/夏/秋/冬 + 0–23 时）
 * 点 HUD 的时间 / 方币 chip 打开；滚轮、拖拽、点上下箭头选目标，点「加速」后两个轮盘飞速滚动，
 * 世界时间随之飞逝直到目标时刻；落到冬天会平滑转雪。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var TW = { isOpen: false, mask: null, _raf: 0, spinning: false };
  XF.ui.timewheel = TW;

  var ITEM = 88, DRUM_H = 264, PAD_I = 1;
  var SEASONS = [
    { key: 'spring', name: '春', icon: '🌸', sub: '3–5月', month: 4 },
    { key: 'summer', name: '夏', icon: '☀', sub: '6–8月', month: 7 },
    { key: 'autumn', name: '秋', icon: '🍂', sub: '9–11月', month: 10 },
    { key: 'winter', name: '冬', icon: '❄', sub: '12–2月', month: 1 }
  ];
  var HOURS = [];
  for (var hi = 0; hi < 24; hi++) HOURS.push({ main: (hi < 10 ? '0' : '') + hi + ':00', sub: hi < 6 ? '凌晨' : hi < 9 ? '清晨' : hi < 12 ? '上午' : hi < 14 ? '中午' : hi < 17 ? '下午' : hi < 19 ? '傍晚' : hi < 22 ? '晚上' : '深夜' });

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function mod(n, m) { return ((n % m) + m) % m; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  // 一个可无限循环的滚轮；items: [{main, sub, icon}]；返回 {pos, vel, target, snapTarget, dragging, ...}
  function makeDrum(host, items, onSel) {
    var N = items.length;
    var d = { N: N, items: items, host: host, pos: 0, vel: 0, dragging: false, snap: null, lastY: 0, _acc: 0 };
    var reel = el('div', 'tw-reel');
    for (var c = 0; c < 3; c++) {
      for (var i = 0; i < N; i++) {
        var it = items[i];
        var row = el('div', 'tw-item' + (it.icon ? ' tw-item-sea' : ' tw-item-hr'),
          (it.icon ? '<span class="tw-ic">' + it.icon + '</span><b>' + it.name + '</b><i>' + it.sub + '</i>' : '<b>' + it.main + '</b><i>' + it.sub + '</i>'));
        reel.appendChild(row);
      }
    }
    reel = d.reel = reel;
    host.appendChild(el('div', 'tw-fade tw-fade-top'));
    host.appendChild(reel);
    host.appendChild(el('div', 'tw-band'));
    host.appendChild(el('div', 'tw-fade tw-fade-bot'));
    var up = el('button', 'tw-arrow tw-up', '▴'), dn = el('button', 'tw-arrow tw-dn', '▾');
    host.appendChild(up); host.appendChild(dn);
    d.apply = function () {
      var y = -(PAD_I * N + d.pos) * ITEM + (DRUM_H - ITEM) / 2;
      reel.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0)';
      // 中央高亮
      var centerIdx = mod(Math.round(d.pos), N);
      var rows = reel.children;
      for (var k = 0; k < rows.length; k++) rows[k].classList.remove('on');
      var ci = (PAD_I + mod(Math.round(d.pos), N));
      // pos 可能是任意实数：找到离中心最近的 item 元素（PAD_I*N + round(pos) 不越界）
      var near = mod(PAD_I * N + Math.round(d.pos), N * 3);
      if (rows[near]) rows[near].classList.add('on');
      d.sel = centerIdx;
    };
    d.setPos = function (p, silent) { d.pos = p; d.apply(); if (!silent && onSel) onSel(mod(Math.round(p), N)); };
    d.step = function (dir) {
      if (TW.spinning) return;
      var t = Math.round(d.pos) + dir;
      d.pos = Math.round(d.pos); d.snap = t; d.vel = 0;
      if (onSel) onSel(mod(t, N));
    };
    // 滚轮
    host.addEventListener('wheel', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (TW.spinning) return;
      d.snap = null;
      var delta = e.deltaY > 0 ? 1 : -1;
      d.vel += delta * 0.55;
      if (Math.abs(d.vel) > 5.5) d.vel = Math.sign(d.vel) * 5.5;
      if (onSel) onSel(mod(Math.round(d.pos + Math.sign(d.vel) * 1), N));
    }, { passive: false });
    // 拖拽 / 触摸滑动
    host.addEventListener('pointerdown', function (e) {
      if (TW.spinning || e.target.closest('.tw-arrow')) return;
      d.dragging = true; d.snap = null; d.vel = 0; d.lastY = e.clientY;
      try { host.setPointerCapture(e.pointerId); } catch (er) { }
      e.preventDefault();
    });
    host.addEventListener('pointermove', function (e) {
      if (!d.dragging) return;
      var dy = e.clientY - d.lastY; d.lastY = e.clientY;
      d.pos -= dy / ITEM; d.vel = -(dy / ITEM) * 60 * 0.016 * 8;
      d.apply(); if (onSel) onSel(mod(Math.round(d.pos), N));
    });
    function endDrag(e) { if (!d.dragging) return; d.dragging = false; d.snap = Math.round(d.pos + d.vel * 6 / ITEM * 3); }
    host.addEventListener('pointerup', endDrag);
    host.addEventListener('pointercancel', endDrag);
    up.addEventListener('click', function (e) { e.stopPropagation(); d.step(-1); });
    dn.addEventListener('click', function (e) { e.stopPropagation(); d.step(1); });
    // 点上下露出的行也可选
    host.addEventListener('click', function (e) {
      if (TW.spinning || d.dragging) return;
      if (e.target.closest('.tw-arrow')) return;
      var r = host.getBoundingClientRect();
      var rel = e.clientY - r.top;
      if (rel < DRUM_H / 2 - ITEM / 2) d.step(-1);
      else if (rel > DRUM_H / 2 + ITEM / 2) d.step(1);
    });
    d.apply();
    return d;
  }

  TW.open = function (opts) {
    if (TW.isOpen) return;
    var C = XF.clock;
    TW.isOpen = true;
    TW.spinning = false;
    var mask = el('div'); mask.id = 'twMask';
    var card = el('div'); card.id = 'timeWheel';
    card.innerHTML =
      '<div class="tw-head">' +
      '  <div class="tw-title"><span class="tw-dot"></span><div><b>时间加速</b><i>选好季节与时刻，时间会飞速流逝到那里</i></div></div>' +
      '  <button class="tw-close" title="关闭 (Esc)">✕</button>' +
      '</div>' +
      '<div class="tw-money"><span>方币</span><b id="twMoney">' + ((XF.game && XF.game.state) ? XF.game.state.money : 0) + '</b><i id="twNow"></i></div>' +
      '<div class="tw-stage">' +
      '  <div class="tw-col"><div class="tw-cap">季节</div><div class="tw-drum" id="twDrumSeason"></div></div>' +
      '  <div class="tw-col"><div class="tw-cap">时刻（0–24 时）</div><div class="tw-drum" id="twDrumHour"></div></div>' +
      '</div>' +
      '<div class="tw-foot"><button class="btn primary tw-go" id="twGo"></button><button class="btn small tw-cancel">取消</button></div>';
    mask.appendChild(card);
    document.getElementById('ui').appendChild(mask);
    TW.mask = mask; TW.card = card;

    var seasonIdx = 0;
    for (var i = 0; i < SEASONS.length; i++) if (SEASONS[i].key === C.season()) seasonIdx = i;
    var hourIdx = C.hour();
    var minuteNow = Math.floor(C.minutes % 60);

    var sel = { season: seasonIdx, hour: hourIdx };
    var labs = card.querySelector('#twNow');
    function refresh() {
      lab('twNow', '现在是 ' + C.seasonName() + ' · ' + C.timeStr());
      var go = card.querySelector('#twGo');
      go.innerHTML = '加速到 ' + SEASONS[sel.season].icon + ' ' + SEASONS[sel.season].name + ' · ' + HOURS[sel.hour].main;
    }
    function lab(id, txt) { var n = card.querySelector('#' + id); if (n) n.textContent = txt; }

    var dS = makeDrum(card.querySelector('#twDrumSeason'), SEASONS, function (idx) { sel.season = idx; refresh(); });
    var dH = makeDrum(card.querySelector('#twDrumHour'), HOURS, function (idx) { sel.hour = idx; refresh(); });
    dS.setPos(seasonIdx, true);
    dH.setPos(hourIdx, true);
    sel.season = seasonIdx; sel.hour = hourIdx;
    refresh();
    TW.dS = dS; TW.dH = dH;

    function closeT() { TW.close(); }
    card.querySelector('.tw-close').addEventListener('click', closeT);
    card.querySelector('.tw-cancel').addEventListener('click', closeT);
    mask.addEventListener('pointerdown', function (e) { if (e.target === mask && !TW.spinning) closeT(); });
    card.querySelector('#twGo').addEventListener('click', function () { TW.accelerate(sel.season, sel.hour); });
    card.classList.add('in');

    // 平滑循环
    var last = performance.now();
    function loop(now) {
      if (!TW.isOpen) return;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!TW.spinning) {
        [dS, dH].forEach(function (d) {
          if (d.dragging) return;
          if (d.snap !== null && d.snap !== undefined) {
            // 吸附动画
            var diff = d.snap - d.pos;
            d.pos += diff * Math.min(1, dt * 14);
            if (Math.abs(diff) < 0.004) { d.pos = d.snap; d.snap = null; d.vel = 0; }
            // 步进出界归位（视觉无缝）
            if (d.snap === null && !d.dragging) { d.pos = mod(d.pos, d.N); if (d.host === card.querySelector('#twDrumSeason')) sel.season = mod(Math.round(d.pos), d.N); else sel.hour = mod(Math.round(d.pos), d.N); refresh(); }
            d.apply();
          } else if (Math.abs(d.vel) > 0.002) {
            d.pos += d.vel;
            d.vel *= Math.pow(0.92, dt * 60);
            if (Math.abs(d.vel) < 0.012) { d.vel = 0; d.snap = Math.round(d.pos); }
            d.apply();
          }
        });
      }
      TW._raf = requestAnimationFrame(loop);
    }
    TW._raf = requestAnimationFrame(loop);
  };

  TW.close = function () {
    if (!TW.isOpen) return;
    if (TW.spinning) { TW.spinning = false; var C0 = XF.clock; if (TW._wasPaused !== undefined) { C0.paused = TW._wasPaused; TW._wasPaused = undefined; } }
    TW.isOpen = false;
    cancelAnimationFrame(TW._raf);
    if (TW.mask && TW.mask.parentNode) TW.mask.parentNode.removeChild(TW.mask);
    TW.mask = null; TW.card = null;
  };

  // 加速：轮盘飞速滚动到目标，世界时间同步飞逝（不触发 dayPass，避免剧情日事件）
  TW.accelerate = function (seasonIdx, hourIdx) {
    if (TW.spinning || !TW.isOpen) return;
    var C = XF.clock, dS = TW.dS, dH = TW.dH;
    TW.spinning = true;
    var startSeason = mod(Math.round(dS.pos), SEASONS.length);
    var startHour = mod(Math.round(dH.pos), 24);
    var startMin = C.minutes;
    // 目标时刻
    var endMin = hourIdx * 60;
    var fwdMin = endMin - startMin; if (fwdMin < 0) fwdMin += 1440;
    if (fwdMin < 1 && seasonIdx === startSeason) fwdMin = 1440; // 同季同时刻也至少前进一天，有“流逝”感
    // 季节索引差（往一个方向滚过去，带 2 圈）
    var sDelta = mod(seasonIdx - startSeason, SEASONS.length);
    var sTotal = sDelta + SEASONS.length * 2;
    // 小时：滚若干整圈 + 到达目标小时
    var hDelta = mod(hourIdx - startHour, 24);
    var hTotal = hDelta + 24 * 3 + (fwdMin / 60);
    var s0 = dS.pos, h0 = dH.pos;
    var dur = 1.45, t0 = performance.now();
    TW._wasPaused = C.paused;
    C.paused = true;
    var goBtn = TW.card && TW.card.querySelector('#twGo');
    if (goBtn) { goBtn.disabled = true; goBtn.innerHTML = '<span class="tw-spin"></span>时间飞速流逝中…'; }
    var revealed = false;
    function step(now) {
      if (!TW.isOpen) return;
      var t = Math.min(1, (now - t0) / (dur * 1000));
      var e = 1 - Math.pow(1 - t, 4); // 先快后慢
      dS.pos = s0 + sTotal * e; dS.apply();
      dH.pos = h0 + hTotal * e; dH.apply();
      C.minutes = (startMin + fwdMin * e) % 1440;
      if (t >= 1) {
        // 落定
        dS.pos = mod(seasonIdx, SEASONS.length); dH.pos = mod(hourIdx, 24);
        dS.apply(); dH.apply();
        C.paused = TW._wasPaused; TW._wasPaused = undefined;
        C.setDateTime(hourIdx, 0, SEASONS[seasonIdx].key);
        // 天气/提示由轮盘这里统一处理，避免 seasons.update 再弹一次
        if (XF.world && XF.world.seasons) XF.world.seasons._lastSeason = SEASONS[seasonIdx].key;
        // 天气跟季节联动
        if (SEASONS[seasonIdx].key === 'winter') { if (C.weatherTo !== 'snow') C.setWeather('snow', true); }
        else if (C.weatherTo === 'snow') { C.setWeather('sunny', true); }
        if (XF.game && XF.game.flag) XF.game.flag('last_timewarp', C.month + '-' + hourIdx);
        TW.spinning = false;
        var H = XF.ui.hud;
        if (H) {
          var si = SEASONS[seasonIdx];
          var msg = si.icon + ' ' + (si.key === 'winter' ? '冬天到了，方岛开始下雪——按 <b>R</b> 可以团雪球、滚雪球、堆雪人！' : '时间来到 ' + C.dateStr() + ' ' + pad2(hourIdx) + ':00');
          H.toast(msg, true);
        }
        if (XF.audio && XF.audio.sfx) { try { XF.audio.sfx('confirm'); } catch (e2) { } }
        var H2 = XF.ui.hud;
        refreshAfter();
        setTimeout(function () { TW.close(); }, 620);
        return;
      }
      TW._raf2 = requestAnimationFrame(step);
    }
    function refreshAfter() {
      if (!TW.card) return;
      var go = TW.card.querySelector('#twGo');
      if (go) { go.disabled = false; go.innerHTML = '<span class="tw-done">✓</span> 已到达 ' + SEASONS[seasonIdx].icon + ' ' + SEASONS[seasonIdx].name + ' · ' + HOURS[hourIdx].main; go.classList.add('done'); }
      var now = TW.card.querySelector('#twNow');
      if (now) now.textContent = '现在是 ' + C.seasonName() + ' · ' + C.timeStr();
    }
    TW._raf2 = requestAnimationFrame(step);
  };
})();