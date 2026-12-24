/* 小方趣生活 · 剧情树 UI（R71 改版）：竖向长卷树状图 —— 主干自上而下蜿蜒生长（第 1 章 → 第 100 章），九卷大枝左右交替垂落；可上下滚动，已解锁章节清晰可点，未解锁章节被迷雾笼罩；点击任意已完成节点回顾该章剧情 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var T = { vis: false, modal: null, activeVol: 0, modalOpen: false, selected: -1, _hover: -1 };
  XF.ui.storyTree = T;
  var VOLS = [
    { book: 1, name: '第一卷', sub: '初见方岛', from: 0, to: 9, tint: '#4f8fd6' },
    { book: 1, name: '第二卷', sub: '新爱好与新朋友', from: 10, to: 19, tint: '#e08a4a' },
    { book: 1, name: '第三卷', sub: '云端之上', from: 20, to: 29, tint: '#55a4e8' },
    { book: 1, name: '第四卷', sub: '回家的路', from: 30, to: 39, tint: '#4ea680' },
    { book: 1, name: '第五卷', sub: '方岛的四季', from: 40, to: 49, tint: '#d9776a' },
    { book: 2, name: '第六卷', sub: '康岛旅行 · 快乐假期', from: 50, to: 64, tint: '#e39a34' },
    { book: 2, name: '第七卷', sub: '方岛炎炎 · 奇幻夏日', from: 65, to: 79, tint: '#3fa98b' },
    { book: 2, name: '第八卷', sub: '长夏未央 · 日月无歇', from: 80, to: 91, tint: '#e06a54' },
    { book: 2, name: '第九卷', sub: '暑气渐收 · 假日方长', from: 92, to: 99, tint: '#8f70cf' }
  ];
  // 竖向树状长卷布局：主干 x=CX 自上而下，每卷自成一枝，左右交替，章节从枝根一路垂到枝梢
  var VBW = 880, CX = 440, ROW = 86;
  function layoutTree() {
    var vols = [], pos = [], y = 96;
    for (var vi = 0; vi < VOLS.length; vi++) {
      var v = VOLS[vi], n = v.to - v.from + 1, side = (vi % 2 === 0) ? -1 : 1;
      var bx = CX + side * 156, y0 = y, row0 = y + 66, yEnd = row0 + (n - 1) * ROW;
      for (var k = 0; k < n; k++) pos[v.from + k] = { x: bx, y: row0 + k * ROW, side: side, vi: vi };
      vols.push({ vi: vi, v: v, side: side, bx: bx, y0: y0, row0: row0, yEnd: yEnd, chipY: y + 4 });
      y = yEnd + 88;
    }
    return { vols: vols, pos: pos, H: y + 14 };
  }

  function $(id) { return document.getElementById(id); }
  function ST() { return XF.ui.story; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function stateOf(i) {
    var st = ST();
    if (!st) return 'lock';
    if (st.isDone && st.isDone(i)) return 'done';
    if (!st.replay && st.chapterIdx === i) return 'cur';
    return 'lock';
  }
  function volOf(i) { for (var v = 0; v < VOLS.length; v++) if (i >= VOLS[v].from && i <= VOLS[v].to) return v; return 0; }

  function injectCss() {
    if ($('storyTreeR71Css')) return;
    var css = document.createElement('style'); css.id = 'storyTreeR71Css';
    css.textContent = [
      '#storyTreeModal .stm-body.stm-stage{display:block!important;overflow-y:auto!important;overflow-x:hidden!important;padding:0 10px 12px!important;align-items:stretch!important;justify-content:flex-start!important;scrollbar-width:thin;scrollbar-color:rgba(31,52,68,.28) transparent}',
      '#storyTreeModal .stm-body.stm-stage::-webkit-scrollbar{width:9px}',
      '#storyTreeModal .stm-body.stm-stage::-webkit-scrollbar-thumb{background:rgba(31,52,68,.22);border-radius:9px}',
      '.stm-svg-tree{width:100%!important;height:auto!important;max-height:none!important;display:block;user-select:none;-webkit-user-select:none}',
      '.stn-title{font-size:13.5px;font-weight:600;fill:#36506a;pointer-events:none;font-family:inherit}',
      '.stn.done .stn-title{fill:#1d3242;font-weight:800}',
      '.stn.cur .stn-title{fill:#8a5417;font-weight:800}',
      '.stn.lock .stn-title{fill:#9db0be}',
      '.stn.sel .stn-title{text-decoration:underline;text-decoration-color:rgba(31,59,43,.55);text-decoration-thickness:1.6px}',
      '.stn .stn-dot{stroke:#fff;stroke-width:2}',
      '.stn.lock .stn-dot{fill:#e4ebf0;stroke:#c8d3db}',
      '.stn.lock .stn-num{fill:#8a99a5}',
      '.stn-vt{font-size:12.5px;font-weight:800;fill:#40301f;pointer-events:none;font-family:inherit}',
      '.stn-vs{font-size:10.5px;font-weight:600;fill:#7a6a55;pointer-events:none;font-family:inherit}',
      '.stn-vr{font-size:11px;font-weight:800;pointer-events:none;font-family:inherit}',
      '.stfog-t{font-size:13px;font-weight:800;fill:#6c8193;letter-spacing:1px;text-anchor:middle;font-family:inherit}',
      '.stfog-s{font-size:11px;font-weight:600;fill:#8396a5;text-anchor:middle;font-family:inherit}',
      '.stn.lock{cursor:pointer}'
    ].join('\n');
    document.head.appendChild(css);
  }

  T.init = function () {
    if (T._inited) return; T._inited = true;
    injectCss();
    var ui = document.getElementById('ui');
    // 1) HUD 按钮（挂在左上角 hud-tl 内）
    var tl = document.querySelector('#hud .hud-tl');
    if (tl) {
      var chip = document.createElement('button');
      chip.id = 'storyTreeBtn'; chip.className = 'hud-chip tree-chip pe'; chip.type = 'button';
      chip.innerHTML = '<span class="tree-ico">🌳</span><span>剧情树</span><span class="tree-key">T</span><span class="tree-badge" id="treeBadge">0</span>';
      chip.addEventListener('click', function (e) { e.stopPropagation(); T.open(); });
      tl.appendChild(chip);
    }
    // 2) 回顾模式顶部条
    var bar = document.createElement('div'); bar.id = 'replayBar';
    bar.innerHTML = '<span class="rb-dot"></span><div class="rb-txt"><b id="replayBarTitle">剧情回顾</b><small>回顾模式 · 不会改变当前进度、时间与存档</small></div><button class="rb-exit" id="replayExitBtn" type="button">退出回顾 · 回到当前进度</button>';
    ui.appendChild(bar);
    bar.querySelector('#replayExitBtn').addEventListener('click', function () { if (ST() && ST().exitReplay) ST().exitReplay(); });

    // 3) 剧情树主面板
    var m = document.createElement('div'); m.id = 'storyTreeModal'; m.className = 'stm-mask';
    m.innerHTML =
      '<div class="stm-panel stm-panel-tree" role="dialog" aria-label="剧情树">' +
      '<div class="stm-head">' +
      '  <div class="stm-title"><span class="stm-logo">🌳</span><div><h2>剧情树 <small>小方趣生活 1 &amp; 2</small></h2><p id="stmSub">竖向树状长卷：主干自第 1 章一路垂到第 100 章 · 九卷大枝左右交替 · 上下滚动浏览，未解锁的章节藏在迷雾里 · 点已完成节点回顾该章剧情</p></div></div>' +
      '  <button class="stm-close" id="stmClose" type="button" aria-label="关闭">✕</button>' +
      '</div>' +
      '<div class="stm-progress"><div class="stm-pbar"><i id="stmPbar"></i></div><div class="stm-pinfo"><b id="stmPCount">0 / 100</b><span id="stmPDesc">尚未开始</span></div></div>' +
      '<div class="stm-vols" id="stmVols"></div>' +
      '<div class="stm-body stm-stage" id="stmBody"></div>' +
      '<div class="stm-detail" id="stmDetail">' +
      '  <div class="std-no" id="stdNo">01</div>' +
      '  <div class="std-info"><div class="std-top"><b id="stdTitle">—</b><span class="std-tag" id="stdTag">未解锁</span></div><p id="stdSub"></p><div class="std-meta" id="stdMeta"></div></div>' +
      '  <button class="std-btn" id="stdBtn" type="button">回顾这一章 ▸</button>' +
      '</div>' +
      '<div class="stm-foot"><div class="stm-legend"><span><i class="lg done"></i>已完成 · 点一下选中，双击直接回顾</span><span><i class="lg cur"></i>当前主线</span><span><i class="lg lock"></i>未解锁（迷雾）</span></div><div class="stm-foot-btns"><button class="btn ghost" id="stmResumeBtn" type="button">关闭</button></div></div>' +
      '</div>';
    ui.appendChild(m);
    T.modal = m;
    m.querySelector('#stmClose').addEventListener('click', function () { T.closeModal(); });
    m.querySelector('#stmResumeBtn').addEventListener('click', function () { T.closeModal(); });
    m.addEventListener('click', function (e) { if (e.target === m) T.closeModal(); });
    T._stage = m.querySelector('#stmBody');
    // 舞台事件委托：点叶片选章 / 双击直接回顾；点卷名牌切卷
    T._stage.addEventListener('click', function (e) {
      var vg = e.target.closest ? e.target.closest('[data-vol]') : null;
      if (vg) { T.setVol(parseInt(vg.getAttribute('data-vol'), 10)); return; }
      var ng = e.target.closest ? e.target.closest('.stn') : null;
      if (ng) { T.selectChapter(parseInt(ng.getAttribute('data-i'), 10)); }
    });
    T._stage.addEventListener('dblclick', function (e) {
      var ng = e.target.closest ? e.target.closest('.stn') : null;
      if (!ng) return;
      var idx = parseInt(ng.getAttribute('data-i'), 10);
      if (T._tryReplay(idx)) { if (XF.audio && XF.audio.ready) try { XF.audio.sfx('confirm'); } catch (er) { } }
    });
    T._stage.addEventListener('mouseover', function (e) {
      var ng = e.target.closest ? e.target.closest('.stn') : null;
      if (ng) T._hover = parseInt(ng.getAttribute('data-i'), 10);
      T._paintDetail(T._hover >= 0 ? T._hover : T.selected);
    });
    T._stage.addEventListener('mouseout', function (e) {
      var ng = e.target.closest ? e.target.closest('.stn') : null;
      if (ng) { T._hover = -1; T._paintDetail(T.selected); }
    });
    m.querySelector('#stdBtn').addEventListener('click', function () {
      if (T.selected >= 0) T._tryReplay(T.selected);
    });
    // 4) 回顾完成弹窗
    var rdm = document.createElement('div'); rdm.id = 'replayDoneModal'; rdm.className = 'rdm-mask';
    rdm.innerHTML = '<div class="rdm-card"><div class="rdm-badge">✓</div><h3 id="rdmTitle">回顾完成</h3><p id="rdmSub">这一章的故事已经重新经历了一遍。</p><div class="rdm-btns"><button class="btn primary" id="rdmBack" type="button">退出回顾 · 回到当前进度</button><button class="btn ghost" id="rdmAgain" type="button">再回顾一遍</button></div></div>';
    ui.appendChild(rdm);
    rdm.querySelector('#rdmBack').addEventListener('click', function () { rdm.classList.remove('on'); if (ST()) ST().exitReplay(); });
    rdm.querySelector('#rdmAgain').addEventListener('click', function () {
      rdm.classList.remove('on');
      var s = ST(); if (!s || !s.replay) return;
      // 保留回顾快照（snap）与 replay 状态，只重开本章，退出回顾仍能回到原进度
      var cur = s.chapterIdx; if (s.replay) s.replay.chapterIdx = cur;
      s._startInternal(cur, true);
    });
    T._rdm = rdm;
    // 5) 键盘：Esc 关，1–9 切卷，←/→ 选章，回车回顾
    document.addEventListener('keydown', function (e) {
      if (!T.vis) return;
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); T.closeModal(); return; }
      var dm = /^Digit([1-9])$/.exec(e.code || '');
      if (dm) { var v = parseInt(dm[1], 10) - 1; if (VOLS[v]) { T.setVol(v); e.preventDefault(); } return; }
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        var dir = (e.code === 'ArrowRight' || e.code === 'ArrowDown') ? 1 : -1, n = (XF.data.story && XF.data.story.chapters.length) || 100;
        var ni = Math.max(0, Math.min(n - 1, (T.selected < 0 ? 0 : T.selected) + dir));
        T.selectChapter(ni); e.preventDefault(); return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        if (T.selected >= 0 && document.activeElement === document.body) { e.preventDefault(); T._tryReplay(T.selected); }
      }
    }, true);
    T.refreshBadge();
  };

  T.refreshBadge = function () {
    var b = document.getElementById('treeBadge'); if (!b) return;
    var n = ST() && ST().doneCount ? ST().doneCount() : 0;
    b.textContent = n;
  };
  T._scrollTo = function (idx, smooth) {
    var body = T._stage; if (!body || idx < 0) return;
    var el = body.querySelector('.stn[data-i="' + idx + '"]'); if (!el) return;
    var cr = body.getBoundingClientRect(), er = el.getBoundingClientRect();
    var top = body.scrollTop + (er.top - cr.top) - body.clientHeight * 0.42;
    if (smooth && body.scrollTo) { try { body.scrollTo({ top: top, behavior: 'smooth' }); return; } catch (e) { } }
    body.scrollTop = Math.max(0, top);
  };
  T.open = function () {
    if (T.vis) return;
    var D = XF.ui.dialogue, MG = XF.ui.minigames, CS = XF.ui.cutscene, OS = XF.ui.os;
    if ((D && D.isOpen()) || (MG && MG.open) || (CS && CS.active) || (OS && OS.vis)) return;
    T.vis = true;
    T._hover = -1;
    var st = ST(), n = (XF.data.story && XF.data.story.chapters.length) || 100;
    if (T.selected < 0 || T.selected >= n) {
      if (st && !st.replay && st.chapterIdx >= 0 && !(st.isDone && st.isDone(st.chapterIdx))) T.selected = st.chapterIdx;
      else {
        var last = -1; for (var i = 0; i < n; i++) if (st && st.isDone && st.isDone(i)) last = i;
        T.selected = last >= 0 ? last : 0;
      }
    }
    T.activeVol = volOf(T.selected);
    T.render();
    T.modal.classList.add('on');
    var sel = T.selected;
    if (window.requestAnimationFrame) requestAnimationFrame(function () { T._scrollTo(sel, false); });
    else setTimeout(function () { T._scrollTo(sel, false); }, 0);
    if (XF.input && XF.input.releaseLock) XF.input.releaseLock();
    if (XF.player) { XF.player.inputLocked = true; XF.player.vx = 0; XF.player.vz = 0; }
    if (XF.audio && XF.audio.ready) try { XF.audio.sfx('ui'); } catch (e) { }
  };
  T.closeModal = function (keepLock) {
    if (!T.vis) return;
    T.vis = false; T.modal.classList.remove('on');
    if (!keepLock && !(ST() && ST().replay) && XF.player) XF.player.inputLocked = false;
    if (XF.audio && XF.audio.ready) try { XF.audio.sfx('ui'); } catch (e) { }
  };
  T.close = T.closeModal;
  T.showReplayBar = function (idx) {
    var bar = document.getElementById('replayBar'); if (!bar) return;
    var ch = XF.data.story.chapters[idx];
    document.getElementById('replayBarTitle').textContent = '剧情回顾 · ' + ch.num + ' ' + ch.title;
    bar.classList.add('on');
  };
  T.hideReplayBar = function () { var bar = document.getElementById('replayBar'); if (bar) bar.classList.remove('on'); };
  T.showReplayDone = function (idx) {
    var ch = XF.data.story.chapters[idx];
    T._rdmIdx = idx;
    document.getElementById('rdmTitle').textContent = '回顾完成 · ' + ch.num;
    document.getElementById('rdmSub').textContent = '「' + ch.title + '」已经重新经历了一遍。当前主线进度、时间与存档没有任何变化。';
    T._rdm.classList.add('on');
  };
  T.setVol = function (v) {
    if (!VOLS[v]) return;
    T.activeVol = v;
    var st = ST(), cur = st ? st.chapterIdx : -1;
    var pick = (cur >= VOLS[v].from && cur <= VOLS[v].to && stateOf(cur) === 'cur') ? cur : VOLS[v].from;
    T.selected = pick;
    T.render(true);
  };
  T.selectChapter = function (i, noRender) {
    var n = (XF.data.story && XF.data.story.chapters.length) || 100;
    if (i < 0 || i >= n) return;
    T.selected = i; T.activeVol = volOf(i);
    if (noRender) { T._paintDetail(i); return; }
    T.render(true);
  };
  T._tryReplay = function (idx) {
    if (idx < 0) return false;
    if (ST() && ST().enterReplay && ST().enterReplay(idx)) { T.closeModal(true); return true; }
    return false;
  };

  // ============ 竖向长卷 SVG 绘制 ============
  T._svg = function () {
    var S = XF.data.story, chapters = S.chapters, st = ST();
    var L = layoutTree(), H = L.H, o = [];
    // 背景 / 渐变 / 迷雾
    o.push('<defs>' +
      '<linearGradient id="tsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef6fb"/><stop offset=".5" stop-color="#f4f8f3"/><stop offset="1" stop-color="#f1ecdf"/></linearGradient>' +
      '<linearGradient id="tspine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6a4a2c"/><stop offset=".5" stop-color="#a07a4e"/><stop offset="1" stop-color="#694a2e"/></linearGradient>' +
      '<linearGradient id="tfog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6fafc" stop-opacity=".42"/><stop offset=".14" stop-color="#eef5f9" stop-opacity=".62"/><stop offset="1" stop-color="#e4edf3" stop-opacity=".8"/></linearGradient>' +
      '<filter id="tfogBlur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.8"/></filter>' +
      '</defs>');
    o.push('<rect x="0" y="0" width="' + VBW + '" height="' + H + '" fill="url(#tsky)"/>');
    // 底部沙地与海面装饰（长卷末端）
    o.push('<g opacity=".75"><path d="M0 ' + (H - 26) + ' C160 ' + (H - 40) + ' 300 ' + (H - 38) + ' 440 ' + (H - 26) + ' L440 ' + H + ' L0 ' + H + ' Z" fill="#e3d5b8"/>' +
      '<path d="M440 ' + (H - 30) + ' C600 ' + (H - 52) + ' 760 ' + (H - 54) + ' 880 ' + (H - 44) + ' L880 ' + H + ' L440 ' + H + ' Z" fill="#b9dceb"/></g>');
    // 主干（竖向）
    o.push('<rect x="' + (CX - 7) + '" y="36" width="14" height="' + (H - 84) + '" rx="7" fill="url(#tspine)"/>');
    o.push('<path d="M' + (CX - 2) + ' 60 C' + (CX - 3) + ' ' + Math.round(H * 0.35) + ' ' + (CX - 2) + ' ' + Math.round(H * 0.7) + ' ' + (CX - 1) + ' ' + (H - 62) + '" fill="none" stroke="rgba(255,236,205,.3)" stroke-width="2.4" stroke-linecap="round"/>');
    // 树梢新芽（长卷起点 = 第 1 章）
    o.push('<g><path d="M' + CX + ' 36 C' + (CX - 18) + ' 28 ' + (CX - 34) + ' 18 ' + (CX - 48) + ' 6 C' + (CX - 24) + ' 2 ' + (CX - 6) + ' 16 ' + CX + ' 30 Z" fill="#6fae6a"/>' +
      '<path d="M' + CX + ' 36 C' + (CX + 18) + ' 28 ' + (CX + 34) + ' 18 ' + (CX + 48) + ' 6 C' + (CX + 24) + ' 2 ' + (CX + 6) + ' 16 ' + CX + ' 30 Z" fill="#5fa97a"/>' +
      '<circle cx="' + CX + '" cy="30" r="5" fill="#ffd166" stroke="#fff" stroke-width="1.8"/></g>');
    // 九卷大枝：左右交替垂落 + 卷名牌
    L.vols.forEach(function (lv) {
      var v = lv.v, on = (lv.vi === T.activeVol), side = lv.side, bx = lv.bx;
      var c1y = lv.y0 + 22, c2y = lv.row0 - 30;
      var d = 'M' + CX + ' ' + (lv.y0 + 6) + ' C' + (CX + side * 26) + ' ' + (lv.y0 + 20) + ' ' + (bx - side * 16) + ' ' + (lv.row0 - 62) + ' ' + bx + ' ' + (lv.row0 - 26) + ' L' + bx + ' ' + (lv.yEnd + 30);
      if (on) o.push('<path d="' + d + '" fill="none" stroke="#ffcf66" stroke-width="20" stroke-linecap="round" opacity=".34"/>');
      o.push('<path d="' + d + '" fill="none" stroke="' + (v.book === 2 ? '#6d4f33' : '#7c5a3b') + '" stroke-width="9" stroke-linecap="round"/>');
      o.push('<path d="' + d + '" fill="none" stroke="rgba(255,236,205,.22)" stroke-width="1.6" stroke-linecap="round"/>');
      // 枝梢叶片
      o.push('<g fill="' + v.tint + '" opacity=".85"><ellipse cx="' + (bx - 9) + '" cy="' + (lv.yEnd + 40) + '" rx="9" ry="5" transform="rotate(-32 ' + (bx - 9) + ' ' + (lv.yEnd + 40) + ')"/>' +
        '<ellipse cx="' + (bx + 9) + '" cy="' + (lv.yEnd + 40) + '" rx="9" ry="5" transform="rotate(32 ' + (bx + 9) + ' ' + (lv.yEnd + 40) + ')"/></g>');
      // 卷名牌（横跨主干）
      var dDone = 0; for (var k = v.from; k <= v.to; k++) if (st && st.isDone && st.isDone(k)) dDone++;
      var tot = v.to - v.from + 1, full = dDone >= tot, cw = 332, cx0 = CX - cw / 2;
      o.push('<g class="stnv' + (on ? ' on' : '') + (full ? ' full' : '') + '" data-vol="' + lv.vi + '" style="--tint:' + v.tint + ';cursor:pointer">' +
        '<rect x="' + cx0 + '" y="' + lv.chipY + '" width="' + cw + '" height="38" rx="12" fill="rgba(255,255,255,.92)" stroke="' + (on ? v.tint : 'rgba(31,52,68,.14)') + '" stroke-width="' + (on ? 2 : 1) + '"/>' +
        '<rect x="' + cx0 + '" y="' + lv.chipY + '" width="6" height="38" rx="3" fill="' + v.tint + '"/>' +
        '<text class="stn-vt" x="' + (cx0 + 16) + '" y="' + (lv.chipY + 17) + '">' + esc(v.name + ' · ' + v.sub.split(' · ')[0]) + '</text>' +
        '<text class="stn-vs" x="' + (cx0 + 16) + '" y="' + (lv.chipY + 31) + '">' + esc((v.book === 2 ? '第二部 康岛篇' : '第一部 方岛篇') + ' · 第 ' + (v.from + 1) + '–' + (v.to + 1) + ' 章') + '</text>' +
        '<text class="stn-vr" x="' + (cx0 + cw - 12) + '" y="' + (lv.chipY + 24) + '" text-anchor="end" fill="' + (full ? v.tint : '#7c8d99') + '">' + dDone + ' / ' + tot + (full ? ' ✓' : '') + '</text>' +
        '</g>');
    });
    // 章节节点：沿本卷枝条自上而下排列
    for (var idx = 0; idx < chapters.length; idx++) {
      var ch = chapters[idx], p = L.pos[idx]; if (!ch || !p) continue;
      var v = VOLS[p.vi], stt = stateOf(idx), sel = (idx === T.selected);
      var txt = ch.title || '';
      var tx = p.x + (p.side < 0 ? 34 : -34), anch = p.side < 0 ? 'start' : 'end';
      var lockFilter = stt === 'lock' ? ' filter="url(#tfogBlur)"' : '';
      o.push('<g class="stn ' + stt + (sel ? ' selected sel' : '') + '" data-i="' + idx + '" style="--tint:' + v.tint + '"' + lockFilter + '>' +
        '<title>' + esc(ch.num + ' ' + ch.title + ' · ' + (stt === 'done' ? '已完成，双击或点右侧按钮回顾' : stt === 'cur' ? '当前主线' : '未解锁 · 迷雾中')) + '</title>' +
        '<line x1="' + (p.x + (p.side < 0 ? 22 : -22)) + '" y1="' + p.y + '" x2="' + (p.x + (p.side < 0 ? 30 : -30)) + '" y2="' + p.y + '" stroke="' + v.tint + '" stroke-width="2" opacity=".55"/>' +
        '<circle class="stn-hit" r="26" cx="' + p.x + '" cy="' + p.y + '"/>' +
        '<circle class="stn-ring" r="24.5" cx="' + p.x + '" cy="' + p.y + '"/>' +
        '<circle class="stn-dot" r="21" cx="' + p.x + '" cy="' + p.y + '"/>' +
        '<text class="stn-num" x="' + p.x + '" y="' + (p.y + 4.6) + '"' + (idx + 1 >= 100 ? ' style="font-size:11px"' : '') + ' text-anchor="middle">' + ch.num + '</text>' +
        '<text class="stn-title" x="' + tx + '" y="' + (p.y + 5) + '" text-anchor="' + anch + '">' + esc(txt) + '</text>' +
        '</g>');
    }
    // 迷雾：未解锁章节整体被雾覆盖（从第一章未解锁起一路向下）
    var firstLock = -1;
    for (var q = 0; q < chapters.length; q++) { if (stateOf(q) === 'lock' && L.pos[q]) { firstLock = q; break; } }
    // 注意：若中间存在 cur 之后全部是 lock，firstLock 即为迷雾起点；选中的未解锁章不特殊开洞，靠详情条提示
    if (firstLock >= 0 && L.pos[firstLock]) {
      var fy = L.pos[firstLock].y - 54;
      o.push('<g class="stfog" pointer-events="none">');
      o.push('<rect x="0" y="' + fy + '" width="' + VBW + '" height="' + (H - fy) + '" fill="url(#tfog)"/>');
      // 雾沿边界的一串云团
      var clouds = '';
      for (var cx = -20; cx < VBW + 60; cx += 86) {
        var r = 42 + ((cx * 7) % 21);
        clouds += '<ellipse cx="' + cx + '" cy="' + (fy + 4 + ((cx * 3) % 8)) + '" rx="' + r + '" ry="' + Math.round(r * 0.36) + '" fill="#f9fcfd" opacity=".9"/>';
      }
      o.push(clouds);
      var fh = H - fy;
      // 迷雾区提示：边界处一条 + 深处每隔一段重复一条，避免长雾区一路空白
      var reps = [fy + 86];
      if (fh > 1400) { reps.push(fy + Math.round(fh * 0.42)); reps.push(fy + Math.round(fh * 0.78)); }
      for (var ri = 0; ri < reps.length; ri++) {
        var ry0 = reps[ri];
        o.push('<rect x="' + (CX - 150) + '" y="' + (ry0 - 20) + '" width="300" height="46" rx="14" fill="rgba(250,253,255,.78)"/>');
        o.push('<text class="stfog-t" x="' + CX + '" y="' + (ry0 + 1) + '">🌫 迷雾区 · 未解锁</text>');
        o.push('<text class="stfog-s" x="' + CX + '" y="' + (ry0 + 18) + '">完成前面的章节后，这里的树梢会从雾里显现</text>');
      }
      // 稀疏雾团（轻）
      for (var k2 = 0; k2 < 14; k2++) {
        var yy = fy + 170 + k2 * 96, xx = (k2 % 2 === 0) ? 200 : 680;
        o.push('<ellipse cx="' + xx + '" cy="' + yy + '" rx="130" ry="24" fill="#ffffff" opacity=".3"/>');
      }
      o.push('</g>');
    }
    return '<svg class="stm-svg stm-svg-tree" viewBox="0 0 ' + VBW + ' ' + H + '" preserveAspectRatio="xMidYMin meet" role="img" aria-label="剧情树：竖向长卷，第 1 章到第 100 章自上而下">' + o.join('') + '</svg>';
  };
  // ============ 详情条 ============
  T._paintDetail = function (idx) {
    var S = XF.data.story, chapters = S.chapters, ch = chapters[idx]; if (!ch) return;
    var stt = stateOf(idx), isDone = stt === 'done', isCur = stt === 'cur';
    var no = $('stdNo'), title = $('stdTitle'), tag = $('stdTag'), sub = $('stdSub'), meta = $('stdMeta'), btn = $('stdBtn');
    if (!no) return;
    var v = VOLS[volOf(idx)] || VOLS[0];
    no.textContent = (idx + 1 < 10 ? '0' : '') + (idx + 1);
    no.style.background = isDone ? v.tint : (isCur ? '#e6a63f' : '');
    no.style.color = isDone ? '#fff' : '';
    title.textContent = ch.num + ' · ' + ch.title;
    tag.textContent = isDone ? '已完成 · 可回顾' : isCur ? '当前主线' : '未解锁 · 迷雾中';
    tag.className = 'std-tag ' + (isDone ? 'done' : isCur ? 'cur' : 'lock');
    tag.style.setProperty('--tint', v.tint);
    sub.textContent = (ch.sub || '') + (ch.region ? '　·　' + ch.region : '');
    meta.textContent = (ch.book === 2 ? '第二部 康岛篇' : '第一部 方岛篇') + ' · ' + String(ch.kicker || '').replace(/^BOOK \d+ · /, '') + ' · ' + (ch.objCount || ch.objectives.length) + ' 个目标 · ' + (ch.reward || 0) + ' 方币';
    btn.className = 'std-btn' + (isDone ? ' on' : '');
    btn.disabled = !isDone;
    btn.textContent = isDone ? '回顾这一章 ▸' : (isCur ? '正在主线里进行' : '完成前置章节后解锁');
  };

  T.render = function (scroll) {
    var S = XF.data.story, chapters = S.chapters, st = ST();
    var done = st && st.doneCount ? st.doneCount() : 0;
    var cur = st && !st.replay ? st.chapterIdx : -1;
    var free = st && st.freeRoam;
    // 卷按钮
    T._volsEl = document.getElementById('stmVols');
    var vh = '';
    VOLS.forEach(function (v, i) {
      var d = 0; for (var k = v.from; k <= v.to; k++) if (st && st.isDone && st.isDone(k)) d++;
      vh += '<button type="button" class="stm-vol bk' + v.book + (i === T.activeVol ? ' on' : '') + '" data-v="' + i + '" style="--vol:' + v.tint + '" title="' + esc(v.sub) + '"><b>' + v.name + '</b><small>' + esc(v.sub) + '</small><em>' + d + ' / ' + (v.to - v.from + 1) + '</em></button>';
    });
    T._volsEl.innerHTML = vh;
    Array.prototype.forEach.call(T._volsEl.querySelectorAll('.stm-vol'), function (b) {
      b.addEventListener('click', function () { T.setVol(parseInt(b.getAttribute('data-v'), 10)); });
    });
    document.getElementById('stmPbar').style.width = Math.round(done / chapters.length * 100) + '%';
    document.getElementById('stmPCount').textContent = done + ' / ' + chapters.length;
    var bookNo = cur >= 50 ? '第二部' : '第一部';
    document.getElementById('stmPDesc').textContent = done === 0 ? '尚未开始 · 完成章节后树干会从雾里长出来' : (done >= chapters.length ? '两部 ' + chapters.length + ' 章全部完成！可任意回顾' : (free ? '主线完结' : '当前主线：第 ' + (cur + 1) + ' 章（' + bookNo + '）'));
    T._stage.innerHTML = T._svg();
    T._paintDetail(T.selected >= 0 ? T.selected : 0);
    T.refreshBadge();
    if (scroll) {
      var sel = T.selected >= 0 ? T.selected : 0;
      if (window.requestAnimationFrame) requestAnimationFrame(function () { T._scrollTo(sel, false); });
      else setTimeout(function () { T._scrollTo(sel, false); }, 0);
    }
  };
})();
