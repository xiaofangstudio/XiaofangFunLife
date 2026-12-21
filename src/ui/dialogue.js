/* 小方趣生活 · 对话系统：打字机 + 头像点 + 分支选项 + 对话运镜（锁玩家输入，镜头拉到两人侧前方） */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var D = { open: false, nodes: [], idx: 0, typing: false, shown: 0, full: '', cb: null, opts: null, cam: null, _acc: 0, typeSpeed: 34, autoCb: null };
  XF.ui.dialogue = D;

  D.init = function () {
    var ui = document.getElementById('ui');
    var d = document.createElement('div'); d.id = 'dialogue';
    d.innerHTML = '<div class="box"><div class="who"><span class="dot"></span><span class="name"></span><span class="role"></span></div><div class="say"></div><div class="opts"></div><div class="next">点击 / 按 E 继续 ▸</div></div>';
    ui.appendChild(d);
    this.el = d; this.nameEl = d.querySelector('.name'); this.roleEl = d.querySelector('.role');
    this.sayEl = d.querySelector('.say'); this.optsEl = d.querySelector('.opts'); this.nextEl = d.querySelector('.next');
    var self = this;
    d.addEventListener('click', function (e) {
      if (e.target.closest('.opt')) return;
      self.advance();
    });
  };

  D.isOpen = function () { return this.open; };

  // script: [{name, role, text, opts:[{t, cb, goto, end}], cb, spk}], opts:{cam:{x,z}, cb}
  D.start = function (script, cb, opt) {
    opt = opt || {};
    if (this.open) { // 直接切换
      this.nodes = script; this.idx = 0; this.cb = cb || null; this.cam = opt.cam || null; this._render(); return;
    }
    this.open = true;
    this.nodes = script || [{ name: '', text: '……' }];
    this.idx = 0; this.cb = cb || null; this.cam = opt.cam || null;
    if (opt.cam) { this.camFrom = { pos: XF.engine.camera.position.clone(), look: (XF.player && XF.player.camLook) ? XF.player.camLook.clone() : new THREE.Vector3() }; }
    this.el.classList.add('on');
    if (XF.player) { XF.player.inputLocked = true; XF.player.cameraLocked = !!opt.cam; XF.player.vx = XF.player.vz = 0; }
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    this._render();
  };

  D._render = function () {
    var n = this.nodes[this.idx]; if (!n) return this.close();
    var C = XF.data.npc && XF.data.npc.byId ? null : null;
    var prof = n.spk && XF.data.npc && XF.data.npc.byId ? XF.data.npc.byId(n.spk) : null;
    var nm = n.name || (prof && prof.name) || '';
    var role = n.role || (prof && prof.voice) || '';
    this.nameEl.textContent = nm || '旁白';
    this.roleEl.textContent = role ? ('· ' + role) : '';
    this.sayEl.innerHTML = '';
    this.full = n.text || '';
    this.shown = 0; this.typing = true;
    this.optsEl.innerHTML = '';
    this.nextEl.style.visibility = (n.opts && n.opts.length) ? 'hidden' : 'visible';
    // 说话人动作：转身面向玩家 + 说话弹跳 + 情绪/姿态/小跳（小方自己的演员也会开口）
    var act = null;
    if (n.spk && XF.actors.npc) {
      var rec = XF.actors.npc.get(n.spk);
      if (rec) { XF.actors.npc.facePlayer(n.spk); act = rec.actor; }
    } else if (n.name === '小方' && XF.player && XF.player.actor) {
      act = XF.player.actor;
    }
    if (act) {
      try {
        if (act.say) act.say();
        if (act.setEmotion) act.setEmotion(n.emo || 'normal');
        if (n.pose && act.setPose) act.setPose(n.pose);
        if (n.hop && act.hop) act.hop(n.hop === true ? 1 : n.hop);
      } catch (e) { }
    }
    if (n.sfx && XF.audio && XF.audio.ready) XF.audio.sfx(n.sfx);
  };

  D.update = function (dt) {
    if (!this.open) return;
    var n = this.nodes[this.idx];
    // 打字机
    if (this.typing) {
      this._acc += dt * this.typeSpeed;
      if (this._acc > 1) {
        var add = Math.floor(this._acc); this._acc -= add;
        this.shown = Math.min(this.full.length, this.shown + add);
        this._drawText();
        if (this.shown >= this.full.length) { this.typing = false; this._showOpts(); }
        else if (XF.audio && XF.audio.ready && this.shown % 3 === 0) XF.audio.sfx('type');
      }
    }
    // 对话运镜
    if (this.cam && XF.engine && XF.player) {
      var P = XF.player, cam = XF.engine.camera;
      var mx = (P.x + this.cam.x) / 2, mz = (P.z + this.cam.z) / 2;
      var dx = this.cam.x - P.x, dz = this.cam.z - P.z, L = Math.sqrt(dx * dx + dz * dz) || 1;
      var nx = -dz / L, nz = dx / L;
      var wantPos = new THREE.Vector3(mx + nx * 4.2, Math.max(P.y, 0.3) + 1.9, mz + nz * 4.2);
      var wantLook = new THREE.Vector3(mx, Math.max(P.y, 0.3) + 1.15, mz);
      var k = 1 - Math.exp(-4.5 * dt);
      cam.position.lerp(wantPos, k);
      P.camLook.lerp(wantLook, k);
      cam.lookAt(P.camLook);
    }
  };

  D._drawText = function () {
    var t = this.full.slice(0, this.shown);
    this.sayEl.innerHTML = '';
    // 支持「动作」描写（用（）括起来的自动变淡）
    this.sayEl.appendChild(document.createTextNode(t));
    if (this.typing) { var c = document.createElement('span'); c.className = 'cursor'; this.sayEl.appendChild(c); }
  };

  D._showOpts = function () {
    var n = this.nodes[this.idx]; if (!n || !n.opts || !n.opts.length) return;
    var self = this;
    this.opts = n.opts;
    this.optsEl.innerHTML = '';
    n.opts.forEach(function (o, i) {
      var b = document.createElement('div'); b.className = 'opt'; b.textContent = (i + 1) + '. ' + o.t;
      b.addEventListener('click', function (e) { e.stopPropagation(); self.choose(i); });
      self.optsEl.appendChild(b);
    });
    this.nextEl.style.visibility = 'hidden';
  };

  D.choose = function (i) {
    var n = this.nodes[this.idx]; if (!n || !n.opts) return;
    var o = n.opts[i]; if (!o) return;
    if (XF.audio && XF.audio.ready) XF.audio.sfx('confirm');
    this.opts = null; this.optsEl.innerHTML = '';
    if (o.cb) { try { o.cb(); } catch (e) { console.error(e); } }
    if (o.end) { return this.close(); }
    if (o.goto !== undefined) { this.idx = o.goto; this._render(); return; }
    // 默认：可选继续节点
    this.idx++; this._render();
  };

  D.advance = function () {
    if (!this.open) return;
    if (this.typing) { this.shown = this.full.length; this.typing = false; this._drawText(); this._showOpts(); return; }
    var n = this.nodes[this.idx];
    if (n && n.opts && n.opts.length) return; // 等选择
    if (n && n.cb) { try { n.cb(); } catch (e) { console.error(e); } }
    var nxt = (n && n.next !== undefined) ? n.next : this.idx + 1;
    this.idx = nxt;
    if (this.idx >= this.nodes.length) return this.close();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    this._render();
  };

  D.key = function (code) {
    if (!this.open) return false;
    if (code === 'KeyE' || code === 'Space' || code === 'Enter' || code === 'KeyF') { this.advance(); return true; }
    if (code === 'Escape') { this.close(); return true; }
    if (/^Digit[1-4]$/.test(code) && this.opts) { this.choose(parseInt(code.slice(5), 10) - 1); return true; }
    return false;
  };

  D.close = function () {
    if (!this.open) return;
    this.open = false; this.opts = null; this.cam = null;
    this.el.classList.remove('on');
    if (XF.player) { XF.player.inputLocked = false; XF.player.cameraLocked = false; XF.player.camSnap = true; }
    var cb = this.cb; this.cb = null;
    if (cb) { try { cb(); } catch (e) { console.error(e); } }
  };
})();