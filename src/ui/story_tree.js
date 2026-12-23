/* 小方趣生活 · 剧情树 UI（R29）：树状结构图 —— 一根主干自下而上（第 1 章 → 第 100 章），九卷大枝左右交替斜向上攀爬；第一部（1–50 章）与第二部（51–100 章）在主干中部插桩首尾相连；点任意节点回顾章节 */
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
  // 树状结构图骨架：一根主干自下而上（x=600），九卷大枝左右交替斜向上攀爬
  var TR_X = 600, BAND_H = 52, BAND_BOT = 524, REACH = 334;
  var VOL_R = { 8: 11.2, 10: 10.4, 12: 9.6, 15: 8.4 };
  function branchOf(vi) {
    var side = (vi % 2 === 0) ? -1 : 1;
    var yBot = BAND_BOT - vi * BAND_H, yTop = yBot - BAND_H;
    return {
      side: side, yBot: yBot, yTop: yTop,
      p0: [TR_X + side * 7, yBot - 9], c: [TR_X + side * 82, yBot - 5], p1: [TR_X + side * REACH, yTop + 8],
      chip: { x: side < 0 ? TR_X - REACH - 10 - 144 : TR_X + REACH + 10, y: yTop - 9, w: 144 }
    };
  }

  function $(id) { return document.getElementById(id); }
  function ST() { return XF.ui.story; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function f1(n) { return Math.round(n * 10) / 10; }
  function bz(p0, c, p1, t) { var u = 1 - t; return { x: u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], y: u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1] }; }
  function bzd(p0, c, p1, t) { return { x: 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]), y: 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]) }; }
  // 带锥度的枝干轮廓（填充多边形，根粗梢细）
  function taper(p0, c, p1, w0, w1, steps) {
    steps = steps || 16;
    var L = [], R = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps, p = bz(p0, c, p1, t), d = bzd(p0, c, p1, t), l = Math.hypot(d.x, d.y) || 1;
      var nx = -d.y / l, ny = d.x / l, hw = (w0 + (w1 - w0) * t) / 2;
      L.push([p.x + nx * hw, p.y + ny * hw]); R.push([p.x - nx * hw, p.y - ny * hw]);
    }
    var s = 'M' + L.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join(' L');
    for (var j = R.length - 1; j >= 0; j--) s += ' L' + f1(R[j][0]) + ' ' + f1(R[j][1]);
    return s + ' Z';
  }
  function centerD(p0, c, p1) { return 'M' + p0[0] + ' ' + p0[1] + ' Q' + c[0] + ' ' + c[1] + ' ' + p1[0] + ' ' + p1[1]; }
  // 每章在枝干中心线上的落点：从靠近主干的枝根一路排到枝梢
  function nodePos(b, k, n) {
    var t = n <= 1 ? 0.5 : 0.135 + 0.815 * (k / (n - 1));
    return bz(b.p0, b.c, b.p1, t);
  }
  function stateOf(i) {
    var st = ST();
    if (!st) return 'lock';
    if (st.isDone && st.isDone(i)) return 'done';
    if (!st.replay && st.chapterIdx === i) return 'cur';
    return 'lock';
  }
  function volOf(i) { for (var v = 0; v < VOLS.length; v++) if (i >= VOLS[v].from && i <= VOLS[v].to) return v; return 0; }

  T.init = function () {
    if (T._inited) return; T._inited = true;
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
      '  <div class="stm-title"><span class="stm-logo">🌳</span><div><h2>剧情树 <small>小方趣生活 1 &amp; 2</small></h2><p id="stmSub">树状结构图：一根主干从第 1 章爬到第 100 章 · 九卷大枝左右交替 · 第 50 章 ⇢ 第 51 章在主干中部插桩首尾相连 · 点击任意已完成节点回顾</p></div></div>' +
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
      '<div class="stm-foot"><div class="stm-legend"><span><i class="lg done"></i>已完成节点 · 点一下回顾</span><span><i class="lg cur"></i>正在生长的新芽</span><span><i class="lg lock"></i>未解锁节点</span><span><i class="lg graft"></i>插桩嫁接点（50 ⇢ 51）</span></div><div class="stm-foot-btns"><button class="btn ghost" id="stmResumeBtn" type="button">关闭</button></div></div>' +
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
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        var dir = e.code === 'ArrowRight' ? 1 : -1, n = (XF.data.story && XF.data.story.chapters.length) || 100;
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
    T.render();
  };
  T.selectChapter = function (i, noRender) {
    var n = (XF.data.story && XF.data.story.chapters.length) || 100;
    if (i < 0 || i >= n) return;
    T.selected = i; T.activeVol = volOf(i);
    if (noRender) { T._paintDetail(i); return; }
    T.render();
  };
  T._tryReplay = function (idx) {
    if (idx < 0) return false;
    if (ST() && ST().enterReplay && ST().enterReplay(idx)) { T.closeModal(true); return true; }
    return false;
  };

  // ============ SVG 真树绘制 ============
T._svg = function () {
    var S = XF.data.story, chapters = S.chapters, st = ST();
    var o = [];
    // 背景 / 渐变
    o.push('<defs>' +
      '<linearGradient id="tsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f3fb"/><stop offset=".6" stop-color="#f3f7f2"/><stop offset="1" stop-color="#f5efe2"/></linearGradient>' +
      '<linearGradient id="tspine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5c4128"/><stop offset=".5" stop-color="#8a6640"/><stop offset="1" stop-color="#5e4329"/></linearGradient>' +
      '<linearGradient id="tsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d6e8"/><stop offset="1" stop-color="#d9eef3"/></linearGradient>' +
      '<radialGradient id="tsun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d8" stop-opacity=".95"/><stop offset=".55" stop-color="#ffe9a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>' +
      '</defs>');
    o.push('<rect width="1200" height="560" fill="url(#tsky)"/>');
    o.push('<circle cx="1076" cy="86" r="80" fill="url(#tsun)"/><circle cx="1076" cy="86" r="24" fill="#fff3c4" opacity=".85"/>');
    o.push('<g fill="#fff" opacity=".6"><ellipse cx="150" cy="96" rx="58" ry="17"/><ellipse cx="188" cy="86" rx="36" ry="15"/><ellipse cx="540" cy="50" rx="46" ry="13"/><ellipse cx="570" cy="42" rx="26" ry="11"/><ellipse cx="990" cy="140" rx="52" ry="15"/><ellipse cx="1024" cy="132" rx="30" ry="12"/></g>');
    // 底部：左边方岛沙地 / 右边康岛海面
    o.push('<path d="M0 536 C180 520 420 522 620 536 L600 560 L0 560 Z" fill="#e3d5b8" opacity=".8"/>');
    o.push('<path d="M600 530 C760 506 1010 500 1200 512 L1200 560 L600 560 Z" fill="url(#tsea)" opacity=".8"/>');
    o.push('<g stroke="#fff" stroke-width="2" opacity=".55" stroke-linecap="round" fill="none"><path d="M980 530 q10 -5 20 0 q10 5 20 0"/><path d="M1080 540 q10 -5 20 0 q10 5 20 0"/><path d="M720 534 q9 -4 18 0"/></g>');
    // 树根阴影 + 板根
    o.push('<ellipse cx="600" cy="539" rx="70" ry="9" fill="rgba(60,40,20,.16)"/>');
    o.push('<g fill="none" stroke="#6a4c30" stroke-linecap="round"><path d="M590 534 C574 538 558 543 540 550" stroke-width="6"/><path d="M594 534 C584 541 574 546 562 552" stroke-width="4"/><path d="M610 534 C626 538 642 543 660 550" stroke-width="6"/><path d="M606 534 C616 541 626 546 638 552" stroke-width="4"/></g>');
    // 主干（唯一一根，自下而上渐细；第 1 章 → 第 100 章都在它分出的枝上）
    o.push('<path d="M588 534 C590 430 594 330 594.5 230 C595 150 596 80 598.5 26 L601.5 26 C604 80 605 150 605.5 230 C606 330 610 430 612 534 Z" fill="url(#tspine)"/>');
    o.push('<path d="M596.5 524 C597 420 598.5 310 598.5 210 C598.5 130 599 74 599.5 40" fill="none" stroke="rgba(255,235,200,.28)" stroke-width="2.4" stroke-linecap="round"/>');
    // 树梢新芽（爬到顶就是大结局）
    o.push('<g><path d="M600 28 C584 22 572 14 562 4 C580 2 596 10 600 24 Z" fill="#6fae6a"/><path d="M600 28 C616 20 630 12 642 4 C622 2 606 10 600 24 Z" fill="#5fa97a"/><circle cx="600" cy="20" r="4.2" fill="#ffd166" stroke="#fff" stroke-width="1.6"/></g>');
    // 九卷大枝：左右交替、斜向上攀爬
    VOLS.forEach(function (v, vi) {
      var b = branchOf(vi), on = (vi === T.activeVol);
      if (on) o.push('<path d="' + centerD(b.p0, b.c, b.p1) + '" fill="none" stroke="#ffcf66" stroke-width="18" stroke-linecap="round" opacity=".4"/>');
      o.push('<path d="' + taper(b.p0, b.c, b.p1, v.book === 2 ? 8.2 : 7.6, 2.4, 20) + '" fill="' + (v.book === 2 ? '#6d4f33' : '#7c5a3b') + '"/>');
      o.push('<path d="' + centerD(b.p0, b.c, b.p1) + '" fill="none" stroke="rgba(255,236,205,.22)" stroke-width="1.2"/>');
    });
    // 主干插桩接口 + 卷名铭牌
    VOLS.forEach(function (v, vi) {
      var b = branchOf(vi);
      o.push('<circle cx="' + TR_X + '" cy="' + (b.yBot - 9) + '" r="8.6" fill="#4a311b"/><circle cx="' + TR_X + '" cy="' + (b.yBot - 9) + '" r="4.2" fill="#e7bd6d"/>');
      var L = b.chip, d = 0;
      for (var k = v.from; k <= v.to; k++) if (st && st.isDone && st.isDone(k)) d++;
      var tot = v.to - v.from + 1, full = d >= tot, isOn = (vi === T.activeVol);
      o.push('<g class="stn-vol' + (isOn ? ' on' : '') + (full ? ' full' : '') + '" data-vol="' + vi + '" style="--tint:' + v.tint + '">' +
        '<rect x="' + L.x + '" y="' + L.y + '" width="' + L.w + '" height="36" rx="10"/>' +
        '<rect class="lv-bar" x="' + L.x + '" y="' + L.y + '" width="5" height="36" rx="2.5"/>' +
        '<text class="lv-t" x="' + (L.x + 12) + '" y="' + (L.y + 15.5) + '">' + esc(v.name + ' · ' + v.sub.split(' · ')[0]) + '</text>' +
        '<text class="lv-s" x="' + (L.x + 12) + '" y="' + (L.y + 29.5) + '">' + d + ' / ' + tot + (full ? ' · 已读' : '') + '</text>' +
        '<text class="lv-c" x="' + (L.x + L.w - 9) + '" y="' + (L.y + 23) + '" text-anchor="end">' + (full ? '✓' : '') + '</text>' +
        '</g>');
    });
    // 章节节点（沿大枝从枝根爬到枝梢）
    VOLS.forEach(function (v, vi) {
      var b = branchOf(vi), n = v.to - v.from + 1, r = VOL_R[n] || 10;
      for (var k = 0; k < n; k++) {
        var idx = v.from + k, ch = chapters[idx]; if (!ch) continue;
        var p = nodePos(b, k, n), stt = stateOf(idx), sel = (idx === T.selected);
        o.push('<g class="stn ' + stt + (sel ? ' selected' : '') + '" data-i="' + idx + '" style="--tint:' + v.tint + '">' +
          '<title>' + esc(ch.num + ' ' + ch.title + ' · ' + (stt === 'done' ? '已完成，点击回顾' : stt === 'cur' ? '当前主线' : '未解锁')) + '</title>' +
          '<circle class="stn-hit" r="' + (r + 4.5) + '" cx="' + f1(p.x) + '" cy="' + f1(p.y) + '"/>' +
          '<circle class="stn-ring" r="' + (r + 3.8) + '" cx="' + f1(p.x) + '" cy="' + f1(p.y) + '"/>' +
          '<circle class="stn-dot" r="' + r + '" cx="' + f1(p.x) + '" cy="' + f1(p.y) + '"/>' +
          '<text class="stn-num" x="' + f1(p.x) + '" y="' + f1(p.y + r * 0.36) + '"' + (idx + 1 >= 100 ? ' style="font-size:8.1px"' : '') + ' text-anchor="middle">' + (idx + 1) + '</text>' +
          '</g>');
      }
    });
    // 第一部 / 第二部 侧边竖牌
    o.push('<g class="stn-band b1"><rect x="27" y="264" width="48" height="270" rx="15"/>' +
      '<text transform="translate(53 399) rotate(-90)" text-anchor="middle"><tspan x="0" y="-5" class="bd-t">第一部 · 方岛篇</tspan><tspan x="0" y="11" class="bd-s">《小方趣生活 1》第 1–50 章 · 5 卷</tspan></text></g>');
    o.push('<g class="stn-band b2"><rect x="1125" y="22" width="48" height="242" rx="15"/>' +
      '<text transform="translate(1151 143) rotate(-90)" text-anchor="middle"><tspan x="0" y="-5" class="bd-t">第二部 · 康岛篇</tspan><tspan x="0" y="11" class="bd-s">《小方趣生活 2》第 51–100 章 · 4 卷</tspan></text></g>');
    // 插桩嫁接点（主干中部：第 50 章 ⇢ 第 51 章）
    o.push('<g class="stn-graft">' +
      '<rect x="586" y="258" width="28" height="20" rx="7" fill="#4a311b"/><rect x="590" y="261.5" width="20" height="13" rx="4.5" fill="#e0be80"/>' +
      '<path d="M590 265.5 h20 M590 270.5 h20" stroke="#8a693c" stroke-width="1.6" fill="none"/>' +
      '<path d="M574 257 C580 260 588 264 596 267" fill="none" stroke="#a9834f" stroke-width="2" stroke-dasharray="4 4"/>' +
      '<rect x="352" y="243" width="222" height="28" rx="14"/>' +
      '<circle cx="368" cy="257" r="6"/>' +
      '<text x="380" y="261">首尾相连 · 第 50 章 ⇢ 第 51 章</text>' +
      '</g>');
    return '<svg class="stm-svg" viewBox="0 0 1200 560" preserveAspectRatio="xMidYMid meet" role="img" aria-label="剧情树：第 1 章到第 100 章首尾相连的树状结构图">' + o.join('') + '</svg>';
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
    title.textContent = ch.num + ' · ' + ch.title;
    tag.textContent = isDone ? '已完成 · 可回顾' : isCur ? '当前主线' : '未解锁';
    tag.className = 'std-tag ' + (isDone ? 'done' : isCur ? 'cur' : 'lock');
    tag.style.setProperty('--tint', v.tint);
    sub.textContent = (ch.sub || '') + (ch.region ? '　·　' + ch.region : '');
    meta.textContent = (ch.book === 2 ? '第二部 康岛篇' : '第一部 方岛篇') + ' · ' + ch.kicker.replace(/^BOOK \d+ · /, '') + ' · ' + (ch.objCount || ch.objectives.length) + ' 个目标 · ' + (ch.reward || 0) + ' 方币';
    btn.className = 'std-btn' + (isDone ? ' on' : '');
    btn.disabled = !isDone;
    btn.textContent = isDone ? '回顾这一章 ▸' : (isCur ? '正在主线里进行' : '完成前置章节后解锁');
  };

  T.render = function () {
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
    document.getElementById('stmPDesc').textContent = done === 0 ? '尚未开始 · 完成章节后会在这里长出叶片' : (done >= chapters.length ? '两部 ' + chapters.length + ' 章全部完成！可任意回顾' : (free ? '主线完结' : '当前主线：第 ' + (cur + 1) + ' 章（' + bookNo + '）'));
    T._stage.innerHTML = T._svg();
    T._paintDetail(T.selected >= 0 ? T.selected : 0);
    T.refreshBadge();
  };
})();
