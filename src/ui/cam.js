/* 小方趣生活 · 手机相机模式（第三轮重做）
 *  - F / 手机「相机」进入：真实第一人称手机摄像头视角
 *  - 后置（拍风景）：小方眼睛高度第一人称，WASD 走动、鼠标转视角、滚轮变焦、空格/快门拍照
 *  - 前置（自拍）：镜头绕到小方正面，小方入镜并可摆 6 种动作，鼠标拖动转角度、滚轮远近
 *  - C 切换前后摄，Q/E 或 1~6 换动作，F/空格/快门键拍照，Esc 退出
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var Cam = {
    active: false, mode: 'back', poseIdx: 0, elev: 0.16, dist: 2.7, zoom: 1, bounce: 0,
    poses: [
      { id: 'idle', name: '自然站立' }, { id: 'wave', name: '挥手打招呼' }, { id: 'cheer', name: '开心跳起来' },
      { id: 'tilt', name: '歪头卖萌' }, { id: 'cool', name: '酷酷后仰' }, { id: 'shy', name: '害羞低头' }, { id: 'spin', name: '转圈圈' }
    ]
  };
  XF.ui.cam = Cam;

  Cam.init = function () {
    var root = document.getElementById('ui');
    var d = document.createElement('div'); d.id = 'camUI';
    var poseChips = this.poses.map(function (p, i) {
      return '<i data-p="' + i + '">' + (i === 0 ? '🧍 ' : '') + p.name + '</i>';
    }).join('');
    d.innerHTML = [
      '<div class="cam-top">',
      '  <button class="cb" id="camExit" title="退出相机">✕</button>',
      '  <div class="cam-title"><b id="camMode">后置相机</b><span id="camHint">拍风景 · 空格 / 快门拍照</span></div>',
      '  <button class="cb" id="camFlip" title="切换前后摄 (C)">⇄</button>',
      '</div>',
      '<div class="cam-frame"><i></i><i></i><i></i><i></i></div>',
      '<div class="cam-zoom" id="camZoom"><i data-z="1" class="on">1×</i><i data-z="2">2×</i></div>',
      '<div class="cam-pose-strip" id="camPoseStrip">' + poseChips + '</div>',
      '<div class="cam-bottom">',
      '  <div class="cb-thumb" id="camThumb"><span id="camCount">0</span></div>',
      '  <button id="camShutter" title="拍照 (空格 / F)"><i></i></button>',
      '  <div class="cam-side">',
      '    <button class="cb" id="camPoseBtn" title="切换动作 (Q/E)">动作</button>',
      '    <span class="cam-count-lbl" id="camCountLbl">0 张</span>',
      '  </div>',
      '</div>',
      '<div id="camFlash"></div>',
      '<div id="camToast"></div>'
    ].join('');
    root.appendChild(d);
    this.el = d;
    this.modeEl = d.querySelector('#camMode'); this.hintEl = d.querySelector('#camHint');
    this.poseBtn = d.querySelector('#camPoseBtn'); this.poseStrip = d.querySelector('#camPoseStrip');
    this.countEl = d.querySelector('#camCount'); this.countLbl = d.querySelector('#camCountLbl');
    this.thumbEl = d.querySelector('#camThumb'); this.flashEl = d.querySelector('#camFlash');
    this.toastEl = d.querySelector('#camToast');
    var self = this;
    d.querySelector('#camExit').addEventListener('click', function (e) { e.stopPropagation(); self.close(); });
    d.querySelector('#camFlip').addEventListener('click', function (e) { e.stopPropagation(); self.flip(); });
    d.querySelector('#camShutter').addEventListener('click', function (e) { e.stopPropagation(); self.shoot(); });
    this.poseBtn.addEventListener('click', function (e) { e.stopPropagation(); self.nextPose(1); });
    this.poseStrip.addEventListener('click', function (e) {
      var t = e.target.closest('i'); if (!t) return;
      e.stopPropagation(); self.setPose(parseInt(t.getAttribute('data-p'), 10));
    });
    d.querySelector('#camZoom').addEventListener('click', function (e) {
      var t = e.target.closest('i'); if (!t) return;
      e.stopPropagation();
      var z = parseFloat(t.getAttribute('data-z'));
      self.zoom = z;
      d.querySelectorAll('#camZoom i').forEach(function (n) { n.classList.toggle('on', n === t); });
    });
    this.el.style.display = 'none';
  };

  Cam.open = function (mode) {
    if (this.active) return;
    var P = XF.player, UI = XF.ui, G = XF.game;
    if (!P || P.hidden) return;
    if (XF.world.transit && XF.world.transit.riding) return;
    if (UI.phone && UI.phone.open) UI.phone.close();
    if (UI.dialogue && UI.dialogue.isOpen()) return;
    this.active = true;
    this.mode = mode === 'front' ? 'front' : 'back';
    this.elev = 0.2; this.dist = 3.5; this.zoom = 1; this.poseIdx = 0;
    this.el.style.display = '';
    var zEl = this.el.querySelector('#camZoom');
    if (zEl) zEl.querySelectorAll('i').forEach(function (n) { n.classList.toggle('on', n.getAttribute('data-z') === '1'); });
    var hud = document.getElementById('hud'); if (hud) hud.classList.add('cammode'); document.body.classList.add('cam-open');
    if (XF.input) XF.input.flush && XF.input.flush();
    P.noJump = true; P.camSnap = true;
    this.applyMode();
    this.refreshUI();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
  };
  Cam.applyMode = function () {
    var P = XF.player;
    if (this.mode === 'front') {
      P.inputLocked = true; P.cameraLocked = true; P.firstPerson = false;
      if (P.actor) { P.actor.setPose(this.poses[this.poseIdx].id); P.actor.group.rotation.y = P.yaw + Math.PI; }
    } else {
      P.inputLocked = false; P.cameraLocked = false; P.firstPerson = true;
      if (P.actor) { P.actor.setPose('idle'); }
    }
    P.vx = P.vz = 0;
    if (XF.input) { XF.input.mouse.dx = 0; XF.input.mouse.dy = 0; XF.input.mouse.wheel = 0; }
    this.refreshUI();
  };
  Cam.flip = function () {
    this.mode = this.mode === 'back' ? 'front' : 'back';
    this.applyMode();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
  };
  Cam.nextPose = function (dir) {
    this.poseIdx = (this.poseIdx + (dir || 1) + this.poses.length) % this.poses.length;
    var P = XF.player; if (P && P.actor) P.actor.setPose(this.poses[this.poseIdx].id);
    this.refreshUI();
  };
  Cam.setPose = function (i) { this.poseIdx = Math.max(0, Math.min(this.poses.length - 1, i)); var P = XF.player; if (P && P.actor) P.actor.setPose(this.poses[this.poseIdx].id); this.refreshUI(); };
  Cam.refreshUI = function () {
    var front = this.mode === 'front';
    this.modeEl.textContent = front ? '前置 · 自拍' : '后置 · 拍风景';
    this.hintEl.textContent = front ? '拖动转角度 · 滚轮远近 · 换动作 · 空格拍照' : 'WASD 走动 · 拖动转视角 · 滚轮变焦 · 空格拍照';
    this.poseBtn.style.display = 'none';
    this.poseStrip.classList.toggle('on', front);
    this.poseStrip.querySelectorAll('i').forEach(function (n, i) {
      n.classList.toggle('on', i === Cam.poseIdx);
    });
    var pz = this.poses[this.poseIdx].name;
    this.poseBtn.textContent = '动作：' + pz;
    var album = (XF.game && XF.game.state && XF.game.state.album) || [];
    if (this.countEl) this.countEl.textContent = album.length > 99 ? '99+' : album.length;
    if (this.countLbl) this.countLbl.textContent = album.length + ' 张';
    this.thumbEl.style.backgroundImage = album.length ? 'url("' + album[album.length - 1].url + '")' : 'none';
    this.thumbEl.classList.toggle('empty', !album.length);
  };

  Cam.close = function () {
    if (!this.active) return;
    this.active = false;
    this.el.style.display = 'none';
    var hud = document.getElementById('hud'); if (hud) hud.classList.remove('cammode'); document.body.classList.remove('cam-open');
    var P = XF.player;
    if (P) {
      P.inputLocked = false; P.cameraLocked = false; P.firstPerson = false; P.noJump = false;
      P.camSnap = true;
      if (P.actor) { P.actor.setPose('idle'); P.actor.group.visible = true; }
    }
    var cam = XF.engine && XF.engine.camera;
    if (cam) { cam.fov = P.fovBase || 62; cam.updateProjectionMatrix(); }
    if (XF.input) XF.input.releaseLock && XF.input.releaseLock();
  };

  // 每帧（由 boot tick 调用）
  Cam.tick = function (dt, just) {
    if (!this.active) return;
    var P = XF.player, I = XF.input, E = XF.engine, cam = E.camera;
    if (XF.game && XF.game._proArrow) XF.game._proArrow.visible = false;
    if (just['Escape']) { this.close(); return; }
    if (just['KeyC']) this.flip();
    if (just['KeyQ']) this.nextPose(-1);
    if (just['KeyE']) this.nextPose(1);
    for (var n = 1; n <= 7; n++) if (just['Digit' + n]) this.setPose(n - 1);
    if (just['KeyF'] || just['Space'] || just['Enter']) { this.shoot(); return; }
    if (this.mode === 'back') {
      // 第一人称：眼睛高度，跟随小方位置与朝向
      var yaw = P.yaw, pit = P.pitch - 0.28; // 中性视角平视地平线；拖鼠标下=低头看地面
      var cp = Math.cos(pit), fwdX = -Math.sin(yaw) * cp, fwdY = -Math.sin(pit), fwdZ = -Math.cos(yaw) * cp;
      var eyeY = P.y + 0.62 + Math.min(0, P.vy) * 0.02;
      if (Math.abs(P.vy) < 0.01) eyeY += Math.sin(performance.now() * 0.006) * (P.speed > 1 ? 0.014 : 0.004);
      var ex = P.x - Math.sin(yaw) * 0.18, ez = P.z - Math.cos(yaw) * 0.18;
      cam.position.set(ex, eyeY, ez);
      cam.lookAt(ex + fwdX, eyeY + fwdY, ez + fwdZ);
      if (I) {
        if (I.mouse.wheel) this.zoom = Math.max(0.7, Math.min(3.2, this.zoom * (1 - I.mouse.wheel * 0.0012)));
        var tf = (P.fovBase || 62) / this.zoom;
        if (Math.abs(cam.fov - tf) > 0.05) { cam.fov = tf; cam.updateProjectionMatrix(); }
      }
      if (P.actor) P.actor.group.visible = false;
    } else {
      // 前置自拍：镜头绕到小方正面，小方入镜并面向镜头摆动作
      if (I) {
        P.yaw -= I.mouse.dx * 0.0032;
        this.elev = Math.max(-0.2, Math.min(0.85, this.elev + I.mouse.dy * 0.0028));
        if (I.mouse.wheel) this.dist = Math.max(1.35, Math.min(4.8, this.dist * (1 + I.mouse.wheel * 0.0012)));
      }
      var fy = P.yaw;
      var fx = -Math.sin(fy), fz = -Math.cos(fy);
      var tx = P.x, ty = P.y + 0.5, tz = P.z;
      var ce = Math.cos(this.elev), se = Math.sin(this.elev);
      var wantD = this.dist;
      var ox = tx + fx * ce * wantD, oy = ty + se * wantD + 0.12, oz = tz + fz * ce * wantD;
      // 贴墙/贴地保护
      var f2 = P.camSweep ? P.camSweep(tx + fx * 0.4, ty + 0.2, tz + fz * 0.4, ox, oy, oz) : 1;
      if (f2 < 1) { wantD = Math.max(1.1, wantD * f2); ox = tx + fx * ce * wantD; oy = ty + se * wantD + 0.12; oz = tz + fz * ce * wantD; }
      var gy = P.baseGround(ox, oz) + 0.3; if (oy < gy) oy = gy;
      cam.position.set(ox, oy, oz);
      cam.lookAt(tx, ty + 0.06, tz);
      var tf2 = (P.fovBase || 62) * 0.82;
      if (Math.abs(cam.fov - tf2) > 0.05) { cam.fov = tf2; cam.updateProjectionMatrix(); }
      if (P.actor) {
        P.actor.group.visible = true;
        P.actor.group.position.set(P.x, P.y, P.z);
        P.actor.group.rotation.y = P.yaw + Math.PI;
        var pid = this.poses[this.poseIdx].id;
        if (P.actor.pose !== pid) P.actor.setPose(pid); // 仅在切换动作时重置，避免每帧把动作动画钉在第 0 帧
      }
    }
  };

  Cam.shoot = function () {
    if (!this.active) return;
    var E = XF.engine, G = XF.game, P = XF.player;
    try {
      E.renderFrame(0.0001);
      var gl = E.renderer.domElement, url, src = gl;
      if (this.mode === 'front') {
        // 前置镜像自拍
        var oc = document.createElement('canvas'); oc.width = 960; oc.height = Math.round(960 * gl.height / gl.width);
        var c2 = oc.getContext('2d');
        c2.translate(oc.width, 0); c2.scale(-1, 1);
        c2.drawImage(gl, 0, 0, oc.width, oc.height);
        url = oc.toDataURL('image/jpeg', 0.86);
        src = oc;
      } else {
        url = gl.toDataURL('image/jpeg', 0.86);
      }
      // A2：生成小缩略图并同步到独立相册 key
      var th = url;
      try {
        var tc = document.createElement('canvas'), tw = 320, tht = Math.max(1, Math.round(tw * src.height / src.width));
        tc.width = tw; tc.height = tht; tc.getContext('2d').drawImage(src, 0, 0, tw, tht);
        th = tc.toDataURL('image/jpeg', 0.62);
      } catch (eT) { }
      if (!G.state.album) G.state.album = [];
      var title = this.mode === 'front' ? ('自拍 · ' + this.poses[this.poseIdx].name) : '方岛风景';
      G.state.album.push({ url: url, thumb: th, title: title, date: XF.clock.dateStr() + ' ' + XF.clock.timeStr() });
      if (G.state.album.length > 24) G.state.album.shift();
      if (XF.save && XF.save.writeAlbum) XF.save.writeAlbum(G.state.album);
      // 闪光
      var fl = this.flashEl; fl.style.opacity = '0.9'; setTimeout(function () { fl.style.opacity = '0'; }, 90);
      if (XF.audio && XF.audio.ready) { XF.audio.sfx('camera'); XF.audio.sfx('ui'); }
      this.refreshUI();
      if (this.toastEl) {
        this.toastEl.textContent = '✓ 已存入相册 · ' + title;
        this.toastEl.classList.add('on');
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(function () { Cam.toastEl.classList.remove('on'); }, 1400);
      }
      if (XF.ui.hud) XF.ui.hud.toast('📷 ' + title + ' · 已存入手机相册（共 ' + G.state.album.length + ' 张）');
      return url;
    } catch (e) { console.error('cam shoot failed', e); return null; }
  };
})();

