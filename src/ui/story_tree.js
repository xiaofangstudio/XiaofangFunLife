/* 小方趣生活 · 剧情树 UI（R11）：查看已完成章节，点击回到当时的地点与任务重玩，不影响当前进度/时间 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var T = { vis: false, modal: null, activeVol: 0, modalOpen: false };
  XF.ui.storyTree = T;
  var VOLS = [
    { name: '第一卷', sub: '初见方岛', from: 0, to: 9, tint: '#4f8fd6' },
    { name: '第二卷', sub: '新爱好与新朋友', from: 10, to: 19, tint: '#e08a4a' },
    { name: '第三卷', sub: '云端之上', from: 20, to: 29, tint: '#6aa9e8' },
    { name: '第四卷', sub: '回家的路', from: 30, to: 39, tint: '#5fae8a' },
    { name: '第五卷', sub: '方岛的四季', from: 40, to: 49, tint: '#d9776a' }
  ];
  function $(id) { return document.getElementById(id); }
  function ST() { return XF.ui.story; }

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
      '<div class="stm-panel" role="dialog" aria-label="剧情树">' +
      '<div class="stm-head">' +
      '  <div class="stm-title"><span class="stm-logo">🌳</span><div><h2>剧情树 <small>小方趣生活 1</small></h2><p id="stmSub">按《小方趣生活1》50 章主线归档 · 点击已完成的章节可回到当时的地点与任务重玩</p></div></div>' +
      '  <button class="stm-close" id="stmClose" type="button" aria-label="关闭">✕</button>' +
      '</div>' +
      '<div class="stm-progress"><div class="stm-pbar"><i id="stmPbar"></i></div><div class="stm-pinfo"><b id="stmPCount">0 / 50</b><span id="stmPDesc">尚未开始</span></div></div>' +
      '<div class="stm-vols" id="stmVols"></div>' +
      '<div class="stm-body" id="stmBody"></div>' +
      '<div class="stm-foot"><div class="stm-legend"><span><i class="lg done"></i>已完成 · 可回顾</span><span><i class="lg cur"></i>当前主线</span><span><i class="lg lock"></i>未解锁</span></div><div class="stm-foot-btns"><button class="btn ghost" id="stmResumeBtn" type="button">关闭</button></div></div>' +
      '</div>';
    ui.appendChild(m);
    T.modal = m;
    m.querySelector('#stmClose').addEventListener('click', function () { T.closeModal(); });
    m.querySelector('#stmResumeBtn').addEventListener('click', function () { T.closeModal(); });
    m.addEventListener('click', function (e) { if (e.target === m) T.closeModal(); });
    // 4) 回顾完成弹窗
    var rdm = document.createElement('div'); rdm.id = 'replayDoneModal'; rdm.className = 'rdm-mask';
    rdm.innerHTML = '<div class="rdm-card"><div class="rdm-badge">✓</div><h3 id="rdmTitle">回顾完成</h3><p id="rdmSub">这一章的故事已经重新经历了一遍。</p><div class="rdm-btns"><button class="btn primary" id="rdmBack" type="button">退出回顾 · 回到当前进度</button><button class="btn ghost" id="rdmAgain" type="button">再回顾一遍</button></div></div>';
    ui.appendChild(rdm);
    var doneIdx = 0;
    rdm.querySelector('#rdmBack').addEventListener('click', function () { rdm.classList.remove('on'); if (ST()) ST().exitReplay(); });
    rdm.querySelector('#rdmAgain').addEventListener('click', function () {
      rdm.classList.remove('on');
      var s = ST(); if (!s || !s.replay) return;
      var cur = s.chapterIdx; s.replay = null; s._startInternal(cur, true);
    });
    T._rdm = rdm;
    // 5) 键盘
    if (XF.game && XF.game.registerKey) { /* key handled in ST.update for T; Esc here */ }
    document.addEventListener('keydown', function (e) {
      if (!T.vis) return;
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); T.closeModal(); }
      if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4' || e.code === 'Digit5') { var v = parseInt(e.code.slice(5), 10) - 1; if (VOLS[v]) { T.activeVol = v; T.render(); } }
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
    T.vis = true; T.render();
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
  T.render = function () {
    var S = XF.data.story, chapters = S.chapters, st = ST();
    var done = st ? st.doneCount() : 0;
    var cur = st && !st.replay ? st.chapterIdx : -1;
    var free = st && st.freeRoam;
    T._volsEl = document.getElementById('stmVols');
    T._volsEl.innerHTML = VOLS.map(function (v, i) {
      var d = 0; for (var k = v.from; k <= v.to; k++) if (st && st.isDone(k)) d++;
      return '<button type="button" class="stm-vol' + (i === T.activeVol ? ' on' : '') + '" data-v="' + i + '" style="--vol:' + v.tint + '"><b>' + v.name + '</b><small>' + v.sub + '</small><em>' + d + ' / ' + (v.to - v.from + 1) + '</em></button>';
    }).join('');
    Array.prototype.forEach.call(T._volsEl.querySelectorAll('.stm-vol'), function (b) {
      b.addEventListener('click', function () { T.activeVol = parseInt(b.getAttribute('data-v'), 10); T.render(); });
    });
    document.getElementById('stmPbar').style.width = Math.round(done / chapters.length * 100) + '%';
    document.getElementById('stmPCount').textContent = done + ' / ' + chapters.length;
    document.getElementById('stmPDesc').textContent = done === 0 ? '尚未开始 · 完成章节后会归档到这里' : (done >= chapters.length ? '全部 50 章已完成！可任意回顾' : (free ? '主线完结' : '当前主线：第 ' + (cur + 1) + ' 章'));
    var v = VOLS[T.activeVol];
    var html = '';
    for (var i = v.from; i <= v.to; i++) {
      var ch = chapters[i]; if (!ch) continue;
      var isDone = st && st.isDone(i), isCur = (cur === i && !isDone), locked = !isDone && !isCur;
      html += '<div class="stm-card ' + (isDone ? 'done' : isCur ? 'cur' : 'lock') + '" data-i="' + i + '" tabindex="' + (isDone ? '0' : '-1') + '" role="' + (isDone ? 'button' : 'group') + '" style="--tint:' + v.tint + '">' +
        '<div class="stm-no">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</div>' +
        '<div class="stm-info"><div class="stm-ct"><b>' + ch.title + '</b><span class="stm-tag">' + (isDone ? '已完成' : isCur ? '进行中' : '未解锁') + '</span></div>' +
        '<p>' + (ch.sub || '') + '</p>' +
        '<div class="stm-meta"><span>' + ch.num + '</span><span>' + (ch.objCount || ch.objectives.length) + ' 个目标</span><span>' + (ch.reward || 0) + ' 方币</span></div></div>' +
        '<div class="stm-act">' + (isDone ? '<span class="stm-go">回顾 ▸</span><small>回到当时地点与任务</small>' : isCur ? '<span class="stm-cur">当前</span>' : '<span class="stm-lock">🔒</span>') + '</div>' +
        '</div>';
    }
    var body = document.getElementById('stmBody');
    body.innerHTML = html;
    body.scrollTop = 0;
    Array.prototype.forEach.call(body.querySelectorAll('.stm-card.done'), function (card) {
      var pick = function () {
        var idx = parseInt(card.getAttribute('data-i'), 10);
        if (ST() && ST().enterReplay(idx)) { T.closeModal(true); }
      };
      card.addEventListener('click', pick);
      card.addEventListener('keydown', function (e) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); pick(); } });
    });
    T.refreshBadge();
  };
})();