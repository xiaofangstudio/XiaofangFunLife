/* 小方趣生活 · 小游戏合集（全部 DOM/Canvas 实现）
 * 类型：timing 时机把握 / qte 打瞌睡 / memory 记忆闪烁 / match 消消方 / whack 打小方 / order 顺序点击 / swim 划水 / quiz 课堂问答 / sort 垃圾分类
 * API：XF.ui.minigames.run(type, opts, function(success, score){})
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var MG = { open: false, type: null, cb: null, st: null, timer: null, raf: 0, keyHandler: null };
  XF.ui.minigames = MG;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function mkModal(title) {
    var mask = el('div', 'modal-mask'); mask.id = 'mgMask';
    var m = el('div', 'modal panel in'); m.id = 'mgModal';
    m.innerHTML = '<div class="mhead"><h2>' + title + '</h2><div class="close" id="mgClose">✕</div></div><div class="mg-body"></div>';
    mask.appendChild(m);
    document.getElementById('ui').appendChild(mask);
    return mask;
  }

  MG.close = function (success, score) {
    if (!this.open) return;
    this.open = false;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    if (this.keyHandler) { window.removeEventListener('keydown', this.keyHandler, true); this.keyHandler = null; }
    if (this.mask && this.mask.parentNode) this.mask.parentNode.removeChild(this.mask);
    this.mask = null;
    if (XF.player) XF.player.inputLocked = false;
    XF.ui.mgOpen = false;
    var cb = this.cb; this.cb = null;
    if (cb) cb(!!success, score || 0);
  };

  MG.run = function (type, opts, cb) {
    if (this.open) return;
    opts = opts || {};
    this.open = true; this.type = type; this.cb = cb; this.opts = opts;
    XF.ui.mgOpen = true;
    if (XF.player) { XF.player.inputLocked = true; XF.player.vx = XF.player.vz = 0; }
    if (XF.input) XF.input.releaseLock();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    var titles = { timing: '时机把握', qte: '撑住，别打瞌睡！', memory: '记忆闪烁', match: '消消方', whack: '打小方', order: '数字顺序', swim: '泳池划水', quiz: '课堂问答', sort: '垃圾分类', puzzle: '动手装机' };
    this.mask = mkModal(opts.title || titles[type] || '小游戏');
    this.body = this.mask.querySelector('.mg-body');
    this.mask.querySelector('#mgClose').addEventListener('click', function () { MG.close(false, 0); });
    var fn = this['start_' + type];
    if (!fn) { console.error('unknown minigame', type); MG.close(false, 0); return; }
    fn.call(this, opts || {});
  };

  // ============ 1) 时机把握：指针来回扫，在绿色区内按下 ============
  MG.start_timing = function (o) {
    var rounds = o.rounds || 3, need = o.need || Math.ceil(rounds * 0.6), speed = o.speed || 1.0;
    var st = this.st = { round: 0, hits: 0, pos: 0, dir: 1, v: 0.9 * speed, zoneC: 0.5, zoneW: 0.2, running: false, result: '' };
    this.body.innerHTML = '<div class="mg-hud"><span>第 <b id="tgR">1</b> / ' + rounds + ' 次</span><span>成功 <b id="tgH">0</b></span></div><div class="mg-bar"><div class="zone" id="tgZ"></div><div class="mark" id="tgM"></div></div><div class="mg-hint">指针进入绿色区域时按 <b>空格</b> 或点击下方按钮</div><div class="mg-result" id="tgRes"></div><div class="row" style="display:flex;gap:10px"><button class="btn primary" id="tgBtn">就是现在！(空格)</button></div>';
    var self = this;
    var zone = this.body.querySelector('#tgZ'), mark = this.body.querySelector('#tgM'), res = this.body.querySelector('#tgRes');
    function nextRound() {
      st.zoneW = Math.max(0.12, 0.24 - st.round * 0.025) * (o.zone || 1);
      st.zoneC = 0.2 + Math.random() * 0.6;
      st.v = (0.85 + Math.random() * 0.5 + st.round * 0.12) * speed;
      st.dir = Math.random() < 0.5 ? 1 : -1;
      st.pos = Math.random();
      zone.style.left = ((st.zoneC - st.zoneW / 2) * 100) + '%'; zone.style.width = (st.zoneW * 100) + '%';
      self.body.querySelector('#tgR').textContent = st.round + 1;
      st.running = true;
    }
    function attempt() {
      if (!st.running) return;
      st.running = false;
      var ok = Math.abs(st.pos - st.zoneC) <= st.zoneW / 2;
      if (ok) { st.hits++; if (XF.audio && XF.audio.ready) XF.audio.sfx('ok'); res.textContent = '命中！'; res.style.color = 'var(--green,#6fe3a8)'; }
      else { if (XF.audio && XF.audio.ready) XF.audio.sfx('fail'); res.textContent = '早了/晚了…'; res.style.color = '#ff9a9a'; }
      self.body.querySelector('#tgH').textContent = st.hits;
      st.round++;
      setTimeout(function () {
        if (!self.open) return;
        res.textContent = '';
        if (st.round >= rounds) { var success = st.hits >= need; res.textContent = success ? '完美！' : '差一点…'; res.style.color = success ? '#6fe3a8' : '#ff9a9a'; setTimeout(function () { MG.close(success, st.hits); }, 700); }
        else nextRound();
      }, 520);
    }
    this.body.querySelector('#tgBtn').addEventListener('click', attempt);
    this.keyHandler = function (e) { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); attempt(); } else if (e.code === 'Escape') { MG.close(false, 0); } };
    window.addEventListener('keydown', this.keyHandler, true);
    var last = performance.now();
    function tick(now) {
      if (!self.open || self.st !== st) return;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (st.running) {
        st.pos += st.dir * st.v * dt;
        if (st.pos > 1) { st.pos = 1; st.dir = -1; } if (st.pos < 0) { st.pos = 0; st.dir = 1; }
        mark.style.left = 'calc(' + (st.pos * 100) + '% - 3px)';
      }
      self.raf = requestAnimationFrame(tick);
    }
    nextRound(); this.raf = requestAnimationFrame(tick);
  };

  // ============ 2) 上课打瞌睡 QTE：在时间窗内按对键 ============
  MG.start_qte = function (o) {
    var rounds = o.rounds || 5, dur = o.dur || 1.5, keys = o.keys || ['Space'];
    var st = this.st = { round: 0, ok: 0, key: 'Space', t: 0, win: dur, active: false };
    var keyNames = { Space: '空格', KeyE: 'E', KeyW: 'W', KeyA: 'A', KeyS: 'S', KeyD: 'D', KeyQ: 'Q', KeyR: 'R' };
    this.body.innerHTML = '<div class="mg-hud"><span>回合 <b id="qtR">1</b> / ' + rounds + '</span><span>清醒度 <b id="qtO">0</b></span></div><div class="mg-qte" id="qtK">…</div><div class="mg-bar"><div class="mark" id="qtM" style="left:0"></div></div><div class="mg-hint" id="qtH">老师回头了！在进度条走完前按下提示键</div>';
    var self = this, kEl = this.body.querySelector('#qtK'), bar = this.body.querySelector('#qtM'), hint = this.body.querySelector('#qtH');
    function next() {
      if (st.round >= rounds) {
        var success = st.ok >= Math.ceil(rounds * 0.6);
        kEl.textContent = success ? '撑住了！' : '被老师点名了…';
        kEl.style.color = success ? '#6fe3a8' : '#ff9a9a';
        setTimeout(function () { MG.close(success, st.ok); }, 800); return;
      }
      st.key = keys[Math.floor(Math.random() * keys.length)];
      st.win = dur * (1 - st.round * 0.06);
      st.t = 0; st.active = true;
      kEl.textContent = '按 [' + (keyNames[st.key] || st.key) + ']';
      kEl.style.color = 'var(--blue)';
      self.body.querySelector('#qtR').textContent = st.round + 1;
      bar.style.left = '0%';
    }
    this.keyHandler = function (e) {
      if (!st.active) { if (e.code === 'Escape') MG.close(false, 0); return; }
      e.preventDefault(); e.stopPropagation();
      if (e.code === st.key) {
        st.active = false; st.ok++; st.round++;
        if (XF.audio && XF.audio.ready) XF.audio.sfx('ok');
        self.body.querySelector('#qtO').textContent = st.ok;
        kEl.textContent = '好险…'; hint.textContent = ['差点睡着。', '眼皮在打架……', '同桌用胳膊肘捅了你一下。'][st.round % 3];
        setTimeout(next, 480);
      } else if (e.code === 'Escape') { MG.close(false, 0); }
      else { st.active = false; st.round++; if (XF.audio && XF.audio.ready) XF.audio.sfx('fail'); kEl.textContent = '按错了！'; kEl.style.color = '#ff9a9a'; setTimeout(next, 480); }
    };
    window.addEventListener('keydown', this.keyHandler, true);
    var last = performance.now();
    function tick(now) {
      if (!self.open || self.st !== st) return;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (st.active) {
        st.t += dt; var p = st.t / st.win;
        bar.style.left = (Math.min(1, p) * 100) + '%';
        if (p >= 1) {
          st.active = false; st.round++;
          if (XF.audio && XF.audio.ready) XF.audio.sfx('fail');
          kEl.textContent = '……睡着了'; kEl.style.color = '#ff9a9a';
          setTimeout(next, 480);
        }
      }
      self.raf = requestAnimationFrame(tick);
    }
    next(); this.raf = requestAnimationFrame(tick);
  };

  // ============ 3) 记忆闪烁：3×3 顺序亮灯，复现 ============
  MG.start_memory = function (o) {
    var n = o.length || 4;
    var st = this.st = { seq: [], step: 0, seqIdx: 0, input: 0, phase: 'show', err: false };
    var size = 3;
    var html = '<div class="mg-hud"><span>记住顺序</span><span>进度 <b id="mmP">0</b> / ' + n + '</span></div><div class="mg-grid" style="grid-template-columns:repeat(3,58px)" id="mmGrid"></div><div class="mg-hint" id="mmH">看清楚哪几格会依次亮起…</div>';
    this.body.innerHTML = html;
    var grid = this.body.querySelector('#mmGrid'), hint = this.body.querySelector('#mmH');
    var cells = [];
    for (var i = 0; i < 9; i++) { (function (i) { var c = el('div', 'mg-cell'); c.addEventListener('click', function () { press(i); }); grid.appendChild(c); cells.push(c); })(i); }
    // 生成不重复相邻序列
    var last = -1;
    for (var k = 0; k < n; k++) { var v; do { v = Math.floor(Math.random() * 9); } while (v === last || st.seq.indexOf(v) >= 0); st.seq.push(v); last = v; }
    function showSeq() {
      st.phase = 'show'; hint.textContent = '记住顺序…';
      var idx = 0;
      function stepShow() {
        if (!MG.open) return;
        if (idx >= st.seq.length) { st.phase = 'input'; st.seqIdx = 0; hint.textContent = '轮到你了，按顺序点一遍'; return; }
        var c = cells[st.seq[idx]];
        c.classList.add('on'); if (XF.audio && XF.audio.ready) XF.audio.sfx('coin');
        setTimeout(function () { c.classList.remove('on'); idx++; setTimeout(stepShow, 220); }, 520);
      }
      setTimeout(stepShow, 500);
    }
    function press(i) {
      if (st.phase !== 'input') return;
      if (i === st.seq[st.seqIdx]) {
        cells[i].classList.add('good'); if (XF.audio && XF.audio.ready) XF.audio.sfx('ok');
        setTimeout(function () { cells[i].classList.remove('good'); }, 280);
        st.seqIdx++;
        if (st.seqIdx >= st.seq.length) {
          st.phase = 'done'; hint.textContent = '完全正确！'; MG.body.querySelector('#mmP').textContent = n;
          setTimeout(function () { MG.close(true, n); }, 600);
        }
      } else {
        cells[i].classList.add('bad'); if (XF.audio && XF.audio.ready) XF.audio.sfx('fail');
        st.phase = 'done'; hint.textContent = '点错啦…再来一次吧';
        setTimeout(function () { MG.close(false, 0); }, 750);
      }
    }
    showSeq();
  };

  // ============ 4) 消消方：6×6 交换相邻，三消得分 ============
  MG.start_match = function (o) {
    var S = 6, target = o.target || 500, moves = o.moves || 14;
    var cols = ['#22d3f0', '#ff7b9a', '#ffd23f', '#6fe3a8', '#b48cff', '#ff9a5a'];
    var st = this.st = { g: [], sel: -1, score: 0, moves: moves, busy: false };
    this.body.innerHTML = '<div class="mg-hud"><span>得分 <b id="mtS">0</b> / ' + target + '</span><span>步数 <b id="mtM">' + moves + '</b></span></div><div class="mg-grid" style="grid-template-columns:repeat(6,50px)" id="mtGrid"></div><div class="mg-hint">点两个相邻方块交换位置，凑够 3 个同色消除。消到目标分就过关！</div>';
    var grid = this.body.querySelector('#mtGrid'); var cells = [];
    for (var i = 0; i < S * S; i++) { (function (i) { var c = el('div', 'mg-cell'); c.style.width = '50px'; c.style.height = '50px'; c.style.borderRadius = '10px'; c.addEventListener('click', function () { clickCell(i); }); grid.appendChild(c); cells.push(c); })(i); }
    function rnd() { return Math.floor(Math.random() * cols.length); }
    function init() {
      for (var r = 0; r < S; r++) { st.g[r] = []; for (var c = 0; c < S; c++) { var v; var guard = 0; do { v = rnd(); guard++; } while (guard < 20 && ((c >= 2 && st.g[r][c - 1] === v && st.g[r][c - 2] === v) || (r >= 2 && st.g[r - 1][c] === v && st.g[r - 2][c] === v))); st.g[r][c] = v; } }
    }
    function render() {
      for (var r = 0; r < S; r++) for (var c = 0; c < S; c++) {
        var ce = cells[r * S + c], v = st.g[r][c];
        ce.style.background = cols[v]; ce.style.opacity = '1';
        ce.classList.toggle('on', st.sel === r * S + c);
      }
      MG.body.querySelector('#mtS').textContent = st.score; MG.body.querySelector('#mtM').textContent = st.moves;
    }
    function findMatches() {
      var set = {};
      for (var r = 0; r < S; r++) { var run = 1; for (var c = 1; c <= S; c++) { if (c < S && st.g[r][c] === st.g[r][c - 1] && st.g[r][c] >= 0) run++; else { if (run >= 3) for (var k = c - run; k < c; k++) set[r * S + k] = 1; run = 1; } } }
      for (var c2 = 0; c2 < S; c2++) { var run2 = 1; for (var r2 = 1; r2 <= S; r2++) { if (r2 < S && st.g[r2][c2] === st.g[r2 - 1][c2] && st.g[r2][c2] >= 0) run2++; else { if (run2 >= 3) for (var k2 = r2 - run2; k2 < r2; k2++) set[k2 * S + c2] = 1; run2 = 1; } } }
      return set;
    }
    function resolve() {
      var set = findMatches(), cnt = 0;
      for (var k in set) cnt++;
      if (!cnt) { st.busy = false; checkEnd(); return; }
      st.busy = true;
      for (var kk in set) { var idx = parseInt(kk, 10); cells[idx].classList.add('good'); }
      if (XF.audio && XF.audio.ready) XF.audio.sfx('coin');
      setTimeout(function () {
        for (var kk2 in set) { var idx2 = parseInt(kk2, 10), r = Math.floor(idx2 / S), c = idx2 % S; st.g[r][c] = -1; }
        st.score += cnt * 30;
        // 下落
        for (var c3 = 0; c3 < S; c3++) {
          var write = S - 1;
          for (var r3 = S - 1; r3 >= 0; r3--) { if (st.g[r3][c3] >= 0) { st.g[write][c3] = st.g[r3][c3]; write--; } }
          for (var r4 = write; r4 >= 0; r4--) st.g[r4][c3] = rnd();
        }
        render();
        setTimeout(resolve, 160);
      }, 240);
    }
    function checkEnd() {
      if (st.score >= target) { MG.close(true, st.score); return; }
      if (st.moves <= 0) { MG.close(false, st.score); return; }
      if (!hasMove()) { // 洗牌
        init(); render();
      }
    }
    function hasMove() {
      for (var r = 0; r < S; r++) for (var c = 0; c < S; c++) {
        for (var d = 0; d < 2; d++) {
          var r2 = r + (d === 0 ? 0 : 1), c2 = c + (d === 0 ? 1 : 0); if (r2 >= S || c2 >= S) continue;
          var t = st.g[r][c]; st.g[r][c] = st.g[r2][c2]; st.g[r2][c2] = t;
          var set = findMatches(), any = false; for (var kk in set) { any = true; break; }
          t = st.g[r][c]; st.g[r][c] = st.g[r2][c2]; st.g[r2][c2] = t;
          if (any) return true;
        }
      }
      return false;
    }
    function clickCell(i) {
      if (st.busy) return;
      if (st.sel < 0) { st.sel = i; render(); if (XF.audio && XF.audio.ready) XF.audio.sfx('ui'); return; }
      if (st.sel === i) { st.sel = -1; render(); return; }
      var r1 = Math.floor(st.sel / S), c1 = st.sel % S, r2 = Math.floor(i / S), c2 = i % S;
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1) {
        var t = st.g[r1][c1]; st.g[r1][c1] = st.g[r2][c2]; st.g[r2][c2] = t;
        st.sel = -1; st.moves--;
        var set = findMatches(), has = false; for (var kk in set) { has = true; break; }
        if (!has) { // 换回去
          t = st.g[r1][c1]; st.g[r1][c1] = st.g[r2][c2]; st.g[r2][c2] = t; st.moves++;
          if (XF.audio && XF.audio.ready) XF.audio.sfx('fail');
          render(); return;
        }
        st.busy = true; render();
        if (XF.audio && XF.audio.ready) XF.audio.sfx('confirm');
        setTimeout(function () { st.busy = false; resolve(); }, 120);
      } else { st.sel = i; render(); }
    }
    init(); render();
  };

  // ============ 5) 打小方：3×3 地鼠式 ============
  MG.start_whack = function (o) {
    var dur = o.dur || 16, need = o.need || 10;
    var st = this.st = { score: 0, t: dur, active: -1, nextT: 0, left: dur };
    this.body.innerHTML = '<div class="mg-hud"><span>击中 <b id="wkS">0</b> / ' + need + '</span><span>剩余 <b id="wkT">' + dur + '</b> s</span></div><div class="mg-grid" style="grid-template-columns:repeat(3,72px)" id="wkGrid"></div><div class="mg-hint">冒出来的小方头快点击！（别点到炸弹）</div>';
    var grid = this.body.querySelector('#wkGrid'); var cells = [];
    for (var i = 0; i < 9; i++) { (function (i) {
      var c = el('div', 'mg-cell'); c.style.width = '72px'; c.style.height = '72px'; c.style.fontSize = '30px';
      c.addEventListener('click', function () { hit(i); });
      grid.appendChild(c); cells.push(c);
    })(i); }
    var self = this;
    function hit(i) {
      var c = cells[i];
      if (i === st.active) {
        st.score++; st.active = -1;
        c.classList.remove('on'); c.classList.add('good'); c.textContent = '+1';
        if (XF.audio && XF.audio.ready) XF.audio.sfx('coin');
        setTimeout(function () { c.classList.remove('good'); c.textContent = ''; }, 220);
        MG.body.querySelector('#wkS').textContent = st.score;
      } else if (c.classList.contains('bad')) {
        st.score = Math.max(0, st.score - 1); MG.body.querySelector('#wkS').textContent = st.score;
        if (XF.audio && XF.audio.ready) XF.audio.sfx('fail');
      }
    }
    this.timer = setInterval(function () {
      if (!MG.open) return;
      st.left -= 0.1; MG.body.querySelector('#wkT').textContent = Math.max(0, st.left).toFixed(1);
      if (st.left <= 0) { MG.close(st.score >= need, st.score); return; }
      st.nextT -= 0.1;
      if (st.nextT <= 0) {
        if (st.active >= 0) { cells[st.active].classList.remove('on'); cells[st.active].textContent = ''; }
        st.active = Math.floor(Math.random() * 9);
        st.nextT = Math.max(0.42, 0.95 - (dur - st.left) * 0.025);
        var bomb = Math.random() < 0.16;
        var c = cells[st.active];
        c.classList.toggle('bad', bomb); c.classList.add('on'); c.textContent = bomb ? '💣' : '方';
        c.style.fontSize = bomb ? '26px' : '28px'; c.style.color = bomb ? '#fff' : '#05202c'; c.style.fontWeight = '900';
      }
    }, 100);
  };

  // ============ 6) 数字顺序点击 ============
  MG.start_order = function (o) {
    var n = o.n || 9;
    var st = this.st = { next: 1, t: 0, go: false };
    var nums = []; for (var i = 1; i <= n; i++) nums.push(i);
    for (var k = nums.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = nums[k]; nums[k] = nums[j]; nums[j] = t; }
    this.body.innerHTML = '<div class="mg-hud"><span>按 1 → ' + n + ' 依次点击</span><span>下一个 <b id="orN">1</b></span></div><div class="mg-grid" style="grid-template-columns:repeat(3,68px)" id="orGrid"></div><div class="mg-hint" id="orH">别点错～</div>';
    var grid = this.body.querySelector('#orGrid');
    nums.forEach(function (v) {
      var c = el('div', 'mg-cell', String(v)); c.style.width = '68px'; c.style.height = '68px'; c.textContent = v;
      c.addEventListener('click', function () {
        if (v === st.next) { st.next++; c.classList.add('good'); if (XF.audio && XF.audio.ready) XF.audio.sfx('ok'); MG.body.querySelector('#orN').textContent = st.next > n ? '✓' : st.next; if (st.next > n) setTimeout(function () { MG.close(true, n); }, 350); }
        else { c.classList.add('bad'); if (XF.audio && XF.audio.ready) XF.audio.sfx('fail'); MG.body.querySelector('#orH').textContent = '点错啦，要从 1 开始按顺序来'; setTimeout(function () { MG.close(false, st.next - 1); }, 600); }
      });
      grid.appendChild(c);
    });
  };

  // ============ 7) 泳池划水：节奏连按空格 ============
  MG.start_swim = function (o) {
    var need = o.need || 18, time = o.time || 14;
    var st = this.st = { n: 0, left: time, done: false };
    this.body.innerHTML = '<div class="mg-hud"><span>划水 <b id="swN">0</b> / ' + need + '</span><span>剩余 <b id="swT">' + time + '</b> s</span></div><div class="mg-bar"><i id="swBar" style="width:0%;display:block;height:100%;background:linear-gradient(90deg,#22d3f0,#9beaff)"></i></div><div class="mg-hint">有节奏地连按 <b>空格</b> 划水，游到对岸！（别按太慢）</div>';
    var self = this;
    this.keyHandler = function (e) {
      if (e.code === 'Space') {
        e.preventDefault(); e.stopPropagation();
        if (st.done) return;
        st.n++; if (XF.audio && XF.audio.ready) XF.audio.sfx('jump');
        self.body.querySelector('#swN').textContent = st.n;
        self.body.querySelector('#swBar').style.width = Math.min(100, st.n / need * 100) + '%';
        if (st.n >= need) { st.done = true; MG.close(true, st.n); }
      } else if (e.code === 'Escape') MG.close(false, 0);
    };
    window.addEventListener('keydown', this.keyHandler, true);
    this.timer = setInterval(function () {
      if (!MG.open) return;
      st.left -= 0.1; self.body.querySelector('#swT').textContent = Math.max(0, st.left).toFixed(1);
      if (st.left <= 0) { st.done = true; MG.close(false, st.n); }
    }, 100);
  };

  // ============ 8) 课堂问答 quiz ============
  MG.start_quiz = function (o) {
    var qs = o.questions || [{ q: '1 + 1 = ?', a: ['1', '2', '3', '4'], c: 1 }];
    var st = this.st = { i: 0, ok: 0 };
    var self = this;
    function render() {
      if (st.i >= qs.length) { MG.close(st.ok >= Math.ceil(qs.length * 0.6), st.ok); return; }
      var q = qs[st.i];
      self.body.innerHTML = '<div class="mg-hud"><span>第 <b>' + (st.i + 1) + '</b> / ' + qs.length + ' 题</span><span>答对 <b>' + st.ok + '</b></span></div><div style="font-size:19px;font-weight:700;line-height:1.5;text-align:center;padding:10px 4px">' + q.q + '</div><div class="opts" style="display:flex;flex-direction:column;gap:8px;width:100%"></div><div class="mg-hint" id="qzH"></div>';
      var wrap = self.body.querySelector('.opts');
      q.a.forEach(function (a, k) {
        var b = document.createElement('button'); b.className = 'btn'; b.style.textAlign = 'left'; b.textContent = String.fromCharCode(65 + k) + '. ' + a;
        b.addEventListener('click', function () {
          if (k === q.c) { st.ok++; b.style.borderColor = '#6fe3a8'; if (XF.audio && XF.audio.ready) XF.audio.sfx('ok'); }
          else { b.style.borderColor = '#ff8a8a'; self.body.querySelector('#qzH').textContent = '正确答案是 ' + String.fromCharCode(65 + q.c) + '：' + q.a[q.c]; if (XF.audio && XF.audio.ready) XF.audio.sfx('fail'); }
          st.i++; setTimeout(render, 650);
        });
        wrap.appendChild(b);
      });
    }
    render();
  };

  // ============ 9) 装机顺序 puzzle：按正确顺序点击零件 ============
  MG.start_puzzle = function (o) {
    var parts = o.parts || ['CPU', '散热器', '内存条', '显卡', '硬盘', '显示器'];
    var st = this.st = { i: 0, wrong: 0 };
    var self = this;
    var shuffled = parts.slice();
    for (var k = shuffled.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = shuffled[k]; shuffled[k] = shuffled[j]; shuffled[j] = t; }
    function render() {
      if (st.i >= parts.length) { MG.close(st.wrong <= 1, parts.length - st.wrong); return; }
      self.body.innerHTML = '<div class="mg-hud"><span>装机顺序：第 <b>' + (st.i + 1) + '</b> / ' + parts.length + ' 步</span><span>装错 <b>' + st.wrong + '</b></span></div><div class="mg-grid" style="grid-template-columns:repeat(3,1fr);width:100%" id="pzGrid"></div><div class="mg-hint" id="pzH">下一步该装什么？（提示：先核心，后散热，再内存，接着显卡、硬盘，最后接显示器）</div>';
      var g = self.body.querySelector('#pzGrid');
      shuffled.forEach(function (p) {
        var b = el('div', 'mg-cell'); b.style.width = 'auto'; b.style.height = '56px'; b.style.fontSize = '15px'; b.textContent = p;
        b.addEventListener('click', function () {
          if (p === parts[st.i]) { st.i++; b.classList.add('good'); if (XF.audio && XF.audio.ready) XF.audio.sfx('ok'); setTimeout(render, 320); }
          else { st.wrong++; b.classList.add('bad'); if (XF.audio && XF.audio.ready) XF.audio.sfx('fail'); self.body.querySelector('#pzH').textContent = '顺序不对——' + p + ' 还不能装！'; setTimeout(function () { b.classList.remove('bad'); }, 400); }
        });
        g.appendChild(b);
      });
    }
    render();
  };

  // ============ 10) 垃圾分类（按类别点击回收桶） ============
  MG.start_sort = function (o) {
    var items = o.items || [{ n: '矿泉水瓶', c: 0 }];
    var cats = o.cats || ['可回收', '厨余', '有害', '其他'];
    var st = this.st = { i: 0, ok: 0 };
    var self = this;
    function render() {
      if (st.i >= items.length) { MG.close(st.ok >= Math.ceil(items.length * 0.7), st.ok); return; }
      var it = items[st.i];
      self.body.innerHTML = '<div class="mg-hud"><span>第 <b>' + (st.i + 1) + '</b> / ' + items.length + ' 件</span><span>分对 <b>' + st.ok + '</b></span></div><div style="font-size:22px;font-weight:800;padding:14px 0">🗑️ 「' + it.n + '」 该扔哪个桶？</div><div class="mg-grid" style="grid-template-columns:repeat(4,1fr);width:100%" id="stGrid"></div><div class="mg-hint" id="stH">点一下对的桶</div>';
      var g = self.body.querySelector('#stGrid');
      cats.forEach(function (c, k) {
        var b = el('div', 'mg-cell'); b.style.width = 'auto'; b.style.height = '56px'; b.style.fontSize = '14px'; b.textContent = c;
        b.addEventListener('click', function () {
          if (k === it.c) { st.ok++; b.classList.add('good'); if (XF.audio && XF.audio.ready) XF.audio.sfx('ok'); }
          else { b.classList.add('bad'); self.body.querySelector('#stH').textContent = '不对，正确答案：' + cats[it.c]; if (XF.audio && XF.audio.ready) XF.audio.sfx('fail'); }
          st.i++; setTimeout(render, 600);
        });
        g.appendChild(b);
      });
    }
    render();
  };
})();