/* 小方趣生活 · 过场动画播放器（通用）：分镜镜头位移动画 + 景别 FOV + 音效 + 字幕 + 电影黑边 + 章节卡
 * 分镜数据写在 story.js（每章 endCine.shots，≥2 镜、有景别变化、有动作、音效同步、可跳过）。
 * 镜头属性：from/to（机位）、lookFrom/lookTo（看向）、fov、dur、ease、sub（字幕）、sfx、onStart、onUpdate(p)
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var C = { active: false, shots: [], idx: 0, t: 0, onDone: null, skippable: true, cam: null, look: null, subs: [], shot: null };
  XF.ui.cutscene = C;

  C.init = function () {
    var ui = document.getElementById('ui');
    var c = document.createElement('div'); c.id = 'cine';
    c.innerHTML = '<div class="bar top"></div><div class="bar bot"></div><div class="skip">跳过 ▸ (空格)</div><div id="subtitle"><div class="spk"></div><div class="line"></div></div><div id="chapterCard"><div class="kicker"></div><h2></h2><div class="line"></div><div class="sub"></div></div>';
    ui.appendChild(c);
    this.el = c;
    this.subEl = c.querySelector('#subtitle'); this.subSpk = this.subEl.querySelector('.spk'); this.subLine = this.subEl.querySelector('.line');
    this.cardEl = c.querySelector('#chapterCard');
    this.skipEl = c.querySelector('.skip');
    var self = this;
    this.skipEl.addEventListener('click', function (e) { e.stopPropagation(); self.skip(); });
  };

  C.play = function (shots, opts) {
    opts = opts || {};
    this.shots = shots || []; this.idx = 0; this.t = 0; this.onDone = opts.onDone || null;
    this.skippable = opts.skippable !== false;
    this._clearSubTimers();
    if (!opts.keepTimeline) { this.tlSubs = []; this._clock = 0; }
    if (opts.timeline) { this.tlSubs = opts.timeline.map(function (s) { var o = Object.assign({}, s); o.shown = false; return o; }); this._clock = 0; }
    this.active = true;
    this.el.classList.add('on');
    this.skipEl.style.display = this.skippable ? '' : 'none';
    if (XF.player) { XF.player.inputLocked = true; XF.player.cameraLocked = true; XF.player.vx = P0(); XF.player.vz = 0; }
    if (XF.input) XF.input.releaseLock();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('whoosh');
    this._beginShot();
  };
  function P0() { return 0; }

  C._beginShot = function () {
    var s = this.shots[this.idx]; if (!s) return this._finish();
    this.shot = s; this.t = 0;
    var cam = XF.engine.camera;
    if (s.fov && cam.fov !== s.fov) { cam.fov = s.fov; cam.updateProjectionMatrix(); }
    this.from = s.from || (s.camFrom) || [cam.position.x, cam.position.y, cam.position.z];
    this.to = s.to || (s.camTo) || this.from;
    this.lookFrom = s.lookFrom || s.look || this.to;
    this.lookTo = s.lookTo || this.lookFrom;
    if (s.onStart) { try { s.onStart(); } catch (e) { console.error(e); } }
    if (s.sfx && XF.audio && XF.audio.ready) XF.audio.sfx(s.sfx);
    if (s.sub || s.subs) { var arr = Array.isArray(s.subs || s.sub) ? (s.subs || s.sub) : [s.subs || s.sub]; for (var k = 0; k < arr.length; k++) this._scheduleSub(arr[k]); }
    this._applyCam(0);
    if (s.dur <= 0) this._next();
  };

  C._scheduleSub = function (sub) {
    var self = this, delay = ((sub.delay !== undefined ? sub.delay : (sub.t || 0))) * 1000;
    this._subTimers = this._subTimers || [];
    var t = setTimeout(function () {
      if (!self.active) return;
      self._showSub(sub, sub.d && sub.d > 0 ? Math.max(1800, (sub.d) * 1000) : undefined);
    }, delay);
    this._subTimers.push(t);
  };
  C._clearSubTimers = function () { (this._subTimers || []).forEach(clearTimeout); this._subTimers = []; };

  C._applyCam = function (p) {
    var cam = XF.engine.camera, s = this.shot;
    var e = s.ease === 'linear' ? p : (s.ease === 'out' ? 1 - Math.pow(1 - p, 3) : (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2));
    var x = this.from[0] + (this.to[0] - this.from[0]) * e, y = this.from[1] + (this.to[1] - this.from[1]) * e, z = this.from[2] + (this.to[2] - this.from[2]) * e;
    var lx = this.lookFrom[0] + (this.lookTo[0] - this.lookFrom[0]) * e, ly = this.lookFrom[1] + (this.lookTo[1] - this.lookFrom[1]) * e, lz = this.lookFrom[2] + (this.lookTo[2] - this.lookFrom[2]) * e;
    cam.position.set(x, y, z);
    cam.lookAt(lx, ly, lz);
    if (s.fov) { cam.fov = s.fov + (s.fovTo ? (s.fovTo - s.fov) * e : 0); cam.updateProjectionMatrix(); }
    if (s.onUpdate) { try { s.onUpdate(p, e); } catch (err) { console.error(err); } }
  };

  C.update = function (dt) {
    if (!this.active) return;
    var s = this.shot; if (!s) return;
    this.t += dt;
    // 时间轴字幕（相对于整段过场）
    this._clock = (this._clock || 0) + dt;
    if (this.tlSubs) {
      for (var k = 0; k < this.tlSubs.length; k++) {
        var ts = this.tlSubs[k];
        if (!ts.shown && this._clock >= ts.at) { ts.shown = true; this._showSub(ts.sub, ts.d != null ? ts.d * 1000 : undefined); }
      }
    }
    if (s.dur > 0 && this.t >= s.dur) { this._next(); return; }
    this._applyCam(Math.min(1, Math.max(0, this.t / (s.dur || 1))));
  };

  // 播放字幕（独立 API，自动隐藏）
  C._showSub = function (sub, dur) {
    if (!sub) return;
    clearTimeout(this._subTimer);
    var spk = sub.spk || sub.name || '';
    var text = sub.text || '';
    var cls = sub.kind === 'narr' ? ' narr' : (sub.kind === 'thought' ? ' thought' : '');
    this.subSpk.textContent = spk;
    this.subLine.className = 'line' + cls;
    this.subLine.textContent = text;
    this.subEl.classList.add('on');
    var d = dur || sub.d || Math.max(2200, text.length * 140);
    var self = this;
    this._subTimer = setTimeout(function () { self.subEl.classList.remove('on'); }, d);
  };
  C.sub = function (spk, text, dur, kind) { this._showSub({ spk: spk, text: text, kind: kind }, dur); };

  C._next = function () {
    var s = this.shot;
    if (s && s.onEnd) { try { s.onEnd(); } catch (e) { console.error(e); } }
    this._clearSubTimers(); clearTimeout(this._subTimer); this.subEl.classList.remove('on');
    this.idx++;
    if (this.idx >= this.shots.length) return this._finish();
    this.t = 0;
    this._beginShot();
  };

  C.skip = function () {
    if (!this.active || !this.skippable) return;
    // 先把当前及剩余镜头的 onStart 都执行一遍，保证状态完整
    for (var i = this.idx; i < this.shots.length; i++) {
      var s = this.shots[i];
      if (s && s.onStart && i !== this.idx) { try { s.onStart(); } catch (e) { console.error(e); } }
      if (s && s.onEnd) { try { s.onEnd(); } catch (e) { console.error(e); } }
    }
    this._finish();
  };

  C._finish = function () {
    this.active = false; this.shot = null;
    clearTimeout(this._subTimer); this._clearSubTimers();
    this.tlSubs = [];
    this.subEl.classList.remove('on');
    this.el.classList.remove('on');
    if (XF.audio && XF.audio.ready) XF.audio.setMood('explore');
    var cb = this.onDone; this.onDone = null;
    // 恢复 FOV
    if (XF.engine && XF.engine.camera) { XF.engine.camera.fov = (XF.engine.settings && XF.engine.settings.fov) || 62; XF.engine.camera.updateProjectionMatrix(); }
    if (XF.player) { XF.player.inputLocked = false; XF.player.cameraLocked = false; XF.player.camSnap = true; }
    if (cb) { try { cb(); } catch (e) { console.error(e); } }
  };

  // 章节卡
  C.chapterCard = function (title, kicker, sub, dur, cb) {
    var self = this;
    this.cardEl.querySelector('.kicker').textContent = kicker || '第 1 章';
    this.cardEl.querySelector('h2').textContent = title || '';
    this.cardEl.querySelector('.sub').textContent = sub || '';
    this.cardEl.classList.add('on');
    if (XF.audio && XF.audio.ready) XF.audio.sfx('chime');
    setTimeout(function () {
      self.cardEl.classList.remove('on');
      setTimeout(function () { if (cb) cb(); }, 450);
    }, (dur || 2.6) * 1000);
  };

  // 过场时间轴字幕（一次性使用）
  C.setTimelineSubs = function (subs) {
    this.tlSubs = (subs || []).map(function (s) { var o = Object.assign({}, s); o.shown = false; return o; });
    this._clock = 0;
  };
  C.clearTimelineSubs = function () { this.tlSubs = []; for (var i = 0; i < this.subs.length; i++) this.subs[i].done = true; };
  C.reset = function () { this.subs = []; this.tlSubs = []; this._clock = 0; this.idx = 0; };
})();