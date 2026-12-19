/* 小方趣生活 · 屋内电脑 R9：真实桌面场景（非全屏）
 * - Nexus OS 26 真源码（nexus/nexus26/NexusOS26.html?embed=1）嵌在房间 3D 显示器里
 * - 小方坐在椅子上，键盘/鼠标事件同步到小方双手；鼠标可见可直接点电脑
 * - 点击机箱（或按 Esc）起身退出
 * 入口：XF.ui.os.open('pc') / XF.ui.os.close() / XF.ui.os.openApp(id) / XF.ui.os.tick(dt)
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};

  var OS = {
    vis: false, root: null, frame: null, ready: false, pendingApp: null,
    _msgWired: false, _fallbackTimer: null, _t: 0, dom: null, input: null,
    saved: null, seatFrom: null, camFromPos: null, camFromLook: null, savedFov: 62
  };
  XF.ui.os = OS;

  var SRC = 'nexus/nexus26/NexusOS26.html?embed=1';
  var BASE = 4.5;
  // 3D 桌面显示器屏幕（世界坐标）：16:9 1.90×1.07，面朝北
  var SCREEN = { x0: -570.50, x1: -568.60, y0: BASE + 1.02, y1: BASE + 2.09, z: 1009.465 };
  // 机箱前面板（可点击退出）
  var TOWER = { x0: -568.48, x1: -568.18, y0: BASE + 0.78, y1: BASE + 1.56, z: 1009.325 };
  // 小方坐姿位置（椅子在显示器前偏西，第三人称时小方落在画面右下角不挡屏幕）
  var SEAT = { x: -570.7, y: BASE + 0.485, z: 1008.42, ry: 0.45 };
  // 过肩机位：镜头在小方左后方，小方位于画面右下、显示器居中偏右、机箱在左
  var CAM = {
    pos: new THREE.Vector3(-570.60, BASE + 1.84, 1006.15),
    look: new THREE.Vector3(-569.40, BASE + 1.40, 1009.47),
    fov: 40
  };
  var VIEW_W = 1280, VIEW_H = 720, BEZEL = 10;

  function sfx(n) { if (XF.audio && XF.audio.ready) { try { XF.audio.sfx(n); } catch (e) { } } }
  function post(msg) { try { if (OS.frame && OS.frame.contentWindow) OS.frame.contentWindow.postMessage(msg, '*'); } catch (e) { } }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function angLerp(a, b, t) { var d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

  function markReady() {
    if (OS.ready) return;
    OS.ready = true;
    if (OS.root) OS.root.classList.add('ready');
    clearTimeout(OS._fallbackTimer);
    setTimeout(focusFrame, 120);
    flushPending();
  }
  function focusFrame() { try { if (OS.frame) { OS.frame.focus(); if (OS.frame.contentWindow) OS.frame.contentWindow.focus(); } } catch (e) { } }
  function flushPending() {
    if (!OS.vis || !OS.ready) return;
    if (OS.pendingApp) { var id = OS.pendingApp; OS.pendingApp = null; post({ type: 'nexus-open-app', id: id }); }
  }

  function onMessage(ev) {
    var d = ev && ev.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'nexus-ready') { markReady(); }
    else if (d.type === 'nexus-close') { if (OS.vis) OS.close(); }
    else if (d.type === 'nexus-input' && OS.input) {
      var inp = OS.input, now = performance.now();
      if (d.kind === 'key') { inp.lastKey = now; }
      else if (d.kind === 'move') {
        inp.mx = Math.max(-1, Math.min(1, +d.x || 0)); inp.my = Math.max(-1, Math.min(1, +d.y || 0)); inp.lastMove = now;
      } else if (d.kind === 'down') {
        inp.down = true; inp.lastDown = now;
        inp.mx = Math.max(-1, Math.min(1, +d.x || 0)); inp.my = Math.max(-1, Math.min(1, +d.y || 0));
      } else if (d.kind === 'up') { inp.down = false; }
    }
  }

  function buildDom() {
    var root = document.createElement('div');
    root.id = 'osRoot';
    root.innerHTML = [
      '<div id="osTowerHit" class="os-tower-hit" title="点击机箱退出电脑"><span>机箱</span><em>点击退出</em></div>',
      '<div id="osMonitor" class="os-monitor">',
      '  <iframe id="osFrame" class="os-frame" src="' + SRC + '" title="Nexus OS 26" allow="autoplay; fullscreen" scrolling="no"></iframe>',
      '  <div class="os-boot" id="osBoot"><div class="os-boot-logo">N</div><div class="os-boot-t">Nexus OS 26</div><div class="os-boot-s">小方的书桌电脑 · 正在开机…</div></div>',
      '  <div class="os-glare"></div>',
      '</div>',
      '<div id="osHint" class="os-hint">小方正在操作电脑 · 点击机箱 或 按 Esc 起身</div>'
    ].join('');
    (document.getElementById('ui') || document.body).appendChild(root);
    OS.root = root;
    OS.frame = root.querySelector('#osFrame');
    OS.dom = {
      monitor: root.querySelector('#osMonitor'), tower: root.querySelector('#osTowerHit'),
      boot: root.querySelector('#osBoot'), hint: root.querySelector('#osHint')
    };
    root.querySelector('#osTowerHit').addEventListener('click', function (e) { e.stopPropagation(); OS.close(); });
    OS.frame.addEventListener('load', function () { setTimeout(function () { if (OS.vis) focusFrame(); }, 260); setTimeout(function () { if (OS.vis) focusFrame(); }, 900); });
  }

  OS.open = function (arg) {
    if (arg && arg !== 'pc') OS.pendingApp = arg;
    if (OS.vis) { flushPending(); return; }
    var P = XF.player; if (!P) return;
    var cam = XF.engine && XF.engine.camera;
    OS.vis = true; OS._t = 0; OS.input = { lastKey: 0, lastDown: 0, lastMove: 0, mx: 0, my: 0, down: false };
    OS.saved = { x: P.x, y: P.y, z: P.z, ry: P.actor ? P.actor.group.rotation.y : P.yaw + Math.PI };
    OS.savedFov = cam ? cam.fov : P.fovBase;
    OS.camFromPos = cam ? cam.position.clone() : CAM.pos.clone();
    var dir = new THREE.Vector3(0, 0, -1);
    if (cam) dir.applyQuaternion(cam.quaternion);
    OS.camFromLook = cam ? cam.position.clone().add(dir.multiplyScalar(3)) : CAM.look.clone();
    OS.seatFrom = { x: P.x, y: P.y, z: P.z, ry: OS.saved.ry };
    P.inputLocked = true; P.cameraLocked = true; P.firstPerson = false; P.vx = P.vz = 0;
    if (XF.input && XF.input.releaseLock) { try { XF.input.releaseLock(); } catch (e) { } }
    document.body.classList.add('os-open');
    if (P.actor) {
      P.actor.setPose('sit');
      P.actor.deskType = 0; P.actor.mouseX = 0; P.actor.mouseDown = false;
      P.actor.group.visible = true;
      P.actor.group.position.set(P.x, P.y, P.z);
    }
    if (!OS._msgWired) { OS._msgWired = true; window.addEventListener('message', onMessage); }
    if (!OS.root) buildDom();
    OS.root.style.display = 'block';
    OS.root.classList.remove('os-show');
    if (OS.ready) OS.root.classList.add('ready'); else OS.root.classList.remove('ready');
    clearTimeout(OS._fallbackTimer);
    OS._fallbackTimer = setTimeout(function () { if (OS.vis && !OS.ready) markReady(); }, 15000);
    if (OS.ready) setTimeout(focusFrame, 120); else setTimeout(function () { if (OS.vis) focusFrame(); }, 260);
    if (OS.ready) flushPending();
    if (cam) { cam.position.copy(OS.camFromPos); cam.lookAt(OS.camFromLook); }
    sfx('ui');
  };

  OS.tick = function (dt) {
    if (!OS.vis) return;
    var P = XF.player, cam = XF.engine && XF.engine.camera;
    if (!P || !cam) return;
    OS._t += dt;
    var now = performance.now(), inp = OS.input || {};
    var typing = (inp.lastKey && now - inp.lastKey < 430) ? 1 : 0;
    var act = P.actor;
    if (act) {
      act.deskType = typing;
      act.mouseX = inp.mx || 0;
      act.mouseDown = !!(inp.down && now - (inp.lastDown || -9999) < 180);
      // 起身→坐下的过渡：0.46s 内从原来站的位置滑到椅子坐姿
      var sk = ease(Math.min(1, OS._t / 0.46));
      var fr = OS.seatFrom || OS.saved;
      act.group.position.set(lerp(fr.x, SEAT.x, sk), lerp(fr.y, SEAT.y, sk), lerp(fr.z, SEAT.z, sk));
      act.group.rotation.y = angLerp(fr.ry, SEAT.ry, sk);
      act.group.visible = true;
    }
    // 镜头：从当前机位平滑推到过肩电脑机位；到位后轻微呼吸晃动
    var ck = ease(Math.min(1, OS._t / 0.55));
    var pos = OS.camFromPos.clone().lerp(CAM.pos, ck);
    var look = OS.camFromLook.clone().lerp(CAM.look, ck);
    if (ck >= 1) {
      pos.x += Math.sin(OS._t * 0.72) * 0.008; pos.y += Math.sin(OS._t * 1.23) * 0.007; pos.z += Math.sin(OS._t * 0.51) * 0.006;
    }
    cam.position.copy(pos); cam.lookAt(look);
    cam.fov = lerp(OS.savedFov, CAM.fov, ck); cam.updateProjectionMatrix();
    // 立刻同步相机矩阵，保证接下来的屏幕坐标投影用的是这一帧的机位
    try { cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); } catch (e) { }
    if (ck > 0.34 && OS.root) OS.root.classList.add('os-show');
    OS.layout();
  };

  OS.layout = function () {
    var cam = XF.engine && XF.engine.camera; if (!cam || !OS.dom) return;
    var W = window.innerWidth || 1366, H = window.innerHeight || 768;
    function proj(x, y, z) {
      var v = new THREE.Vector3(x, y, z).project(cam);
      return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H];
    }
    // 显示器屏幕四角投影 → DOM 显示器正好贴在 3D 屏幕上
    var pts = [proj(SCREEN.x0, SCREEN.y0, SCREEN.z), proj(SCREEN.x1, SCREEN.y0, SCREEN.z), proj(SCREEN.x0, SCREEN.y1, SCREEN.z), proj(SCREEN.x1, SCREEN.y1, SCREEN.z)];
    var minX = Math.min(pts[0][0], pts[1][0], pts[2][0], pts[3][0]);
    var maxX = Math.max(pts[0][0], pts[1][0], pts[2][0], pts[3][0]);
    var minY = Math.min(pts[0][1], pts[1][1], pts[2][1], pts[3][1]);
    var maxY = Math.max(pts[0][1], pts[1][1], pts[2][1], pts[3][1]);
    var w = maxX - minX, cy = (minY + maxY) / 2;
    var mon = OS.dom.monitor;
    if (isFinite(w) && w > 80) {
      // 保持严格 16:9（和 3D 屏幕、Nexus OS 画面一致），垂直居中对齐投影屏幕中心
      var h = w * VIEW_H / VIEW_W;
      mon.style.left = (minX - BEZEL) + 'px'; mon.style.top = (cy - h / 2 - BEZEL) + 'px';
      mon.style.width = w + 'px'; mon.style.height = h + 'px';
      var sc = w / VIEW_W;
      if (OS.frame) OS.frame.style.transform = 'scale(' + sc + ')';
    }
    // 机箱点击热区（投影 3D 机箱前面板）
    var tp = [proj(TOWER.x0, TOWER.y0, TOWER.z), proj(TOWER.x1, TOWER.y0, TOWER.z), proj(TOWER.x0, TOWER.y1, TOWER.z), proj(TOWER.x1, TOWER.y1, TOWER.z)];
    var tx0 = Math.min(tp[0][0], tp[1][0], tp[2][0], tp[3][0]), tx1 = Math.max(tp[0][0], tp[1][0], tp[2][0], tp[3][0]);
    var ty0 = Math.min(tp[0][1], tp[1][1], tp[2][1], tp[3][1]), ty1 = Math.max(tp[0][1], tp[1][1], tp[2][1], tp[3][1]);
    var tw = Math.max(56, tx1 - tx0), th = Math.max(78, ty1 - ty0);
    var cx = (tx0 + tx1) / 2, cy = (ty0 + ty1) / 2;
    var lx = Math.max(6, Math.min(W - tw - 6, cx - tw / 2)), ly = Math.max(6, Math.min(H - th - 6, cy - th / 2));
    var thEl = OS.dom.tower;
    thEl.style.left = lx + 'px'; thEl.style.top = ly + 'px'; thEl.style.width = tw + 'px'; thEl.style.height = th + 'px';
  };

  OS.close = function () {
    if (!OS.vis) return;
    if (OS.root) { OS.root.style.display = 'none'; OS.root.classList.remove('os-show'); }
    document.body.classList.remove('os-open');
    var P = XF.player, cam = XF.engine && XF.engine.camera;
    if (P) {
      if (P.actor) {
        P.actor.setPose('idle'); P.actor.handsOut = false; P.actor.handsAmt = 0;
        P.actor.deskType = 0; P.actor.mouseX = 0; P.actor.mouseDown = false;
        if (P.actor.body) P.actor.body.rotation.y = 0;
        P.actor.group.visible = true;
        if (OS.saved) { P.actor.group.position.set(OS.saved.x, OS.saved.y, OS.saved.z); P.actor.group.rotation.y = OS.saved.ry; }
      }
      P.cameraLocked = false; P.firstPerson = false; P.camSnap = true;
      if (OS.saved) {
        // 起身时若原来就站在椅子/桌边，自动退到桌旁空地，避免第三人称镜头卡进椅子
        var ex = OS.saved.x, ey = OS.saved.y, ez = OS.saved.z;
        if (Math.hypot(ex - SEAT.x, ez - SEAT.z) < 1.45) { ex = -569.30; ey = BASE; ez = 1006.85; }
        if (P.teleport) P.teleport(ex, ey, ez, null, true);
        else { P.x = ex; P.y = ey; P.z = ez; P.vx = P.vy = P.vz = 0; }
        if (P.actor) { P.actor.group.position.set(ex, ey, ez); P.actor.group.rotation.y = OS.saved.ry; }
      }
      if (cam) { cam.fov = P.fovBase; cam.updateProjectionMatrix(); }
      var busy = (XF.ui.settings && XF.ui.settings.vis) || (XF.ui.phone && XF.ui.phone.open) || (XF.ui.dialogue && XF.ui.dialogue.isOpen());
      if (!busy) P.inputLocked = false;
    }
    // 关闭时让桌面内所有媒体声音停掉（下次打开保持安静）
    try {
      post({ type: 'nexus-blur' });
      var cw = OS.frame && OS.frame.contentWindow;
      if (cw && cw.document) { var ms = cw.document.querySelectorAll('audio,video'); for (var i = 0; i < ms.length; i++) { try { ms[i].pause(); } catch (e) { } } }
    } catch (e) { }
    OS.vis = false;
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) { }
    sfx('uiBack');
  };

  OS.openApp = function (id) {
    if (!id) return;
    if (!OS.vis) { OS.open(id); return; }
    if (!OS.ready) { OS.pendingApp = id; return; }
    post({ type: 'nexus-open-app', id: id });
  };
  OS.toggle = function () { OS.vis ? OS.close() : OS.open('pc'); };
  OS.applyTheme = function () { };
})();