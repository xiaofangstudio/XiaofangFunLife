/* 小方趣生活 · 输入：键盘 / 鼠标 / 手柄（零外部依赖，file:// 可直接使用） */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};

  var I = {
    keys: {}, just: {}, mouse: { dx: 0, dy: 0, wheel: 0, locked: false, dragging: false, lx: 0, ly: 0 },
    lockEnabled: true, anyKeyCb: null, gamepad: null, usingGamepad: false, _unlockAt: 0,
    // 动作 → 键盘码
    map: {
      forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
      run: ['ShiftLeft', 'ShiftRight'], jump: ['Space'], interact: ['KeyE'], phone: ['KeyP'], map: ['KeyM'], bag: ['KeyB'],
      settings: ['Escape'], confirm: ['Enter', 'KeyE', 'Space'], skip: ['Space', 'Escape'], photo: ['KeyF'], gift: ['KeyG']
    }
  };
  window.XF.input = I;

  I.init = function () {
    var canvas = document.getElementById('gl');
    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      // R9：鼠标锁定时按 Esc 只用来退出锁定，不算“打开设置”的按键（否则一退锁就误弹设置面板）
      if (e.code === 'Escape' && (I.mouse.locked || document.pointerLockElement)) {
        I._unlockAt = performance.now();
        I.keys[e.code] = true;
        return;
      }
      if (!I.keys[e.code]) I.just[e.code] = true;
      I.keys[e.code] = true;
      if (I.anyKeyCb) { try { I.anyKeyCb(e.code, e); } catch (err) { console.error(err); } }
      // 防止空格/方向键滚动页面
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { I.keys[e.code] = false; });
    window.addEventListener('blur', function () { I.keys = {}; I.mouse.dragging = false; });

    function modalBlocking() {
      var ui = window.XF && XF.ui;
      if (!ui) return false;
      if (ui.os && ui.os.vis) return true;
      if (ui.phone && ui.phone.open) return true;
      if (ui.settings && ui.settings.vis) return true;
      if (ui.map && ui.map.vis) return true;
      if (ui.bag && ui.bag.open) return true;
      if (ui.saves && ui.saves.vis) return true;
      if (ui.shop && ui.shop.open) return true;
      if (ui.dialogue && ui.dialogue.isOpen && ui.dialogue.isOpen()) return true;
      if (ui.cutscene && ui.cutscene.active) return true;
      return false;
    }
    I.applyLockStyle = function () { document.body.classList.toggle('plocked', !!I.mouse.locked); };
    canvas.addEventListener('mousedown', function (e) {
      var ui = window.XF && XF.ui;
      var picking = !!(ui && ui.map && ui.map.vis); // 俯瞰地图点选时不锁鼠标；相机模式仍可点击画面锁定鼠标来转视角
      if (modalBlocking()) return; // 手机 / 电脑 / 设置等面板打开时不抢鼠标，保持鼠标可见可点击
      if (e.button === 0 && I.lockEnabled && !I.mouse.locked && canvas.requestPointerLock) {
        I.requestLock();
      }
      if (picking) return; // 俯瞰地图/相机界面里拖动是点选/转视角，不触发拖拽旋转
      I.mouse.dragging = true; I.mouse.lx = e.clientX; I.mouse.ly = e.clientY;
    });
    window.addEventListener('mouseup', function () { I.mouse.dragging = false; });
    window.addEventListener('mousemove', function (e) {
      if (I.mouse.locked) {
        I.mouse.dx += (e.movementX || 0); I.mouse.dy += (e.movementY || 0);
      } else if (I.mouse.dragging) {
        I.mouse.dx += (e.clientX - I.mouse.lx); I.mouse.dy += (e.clientY - I.mouse.ly);
        I.mouse.lx = e.clientX; I.mouse.ly = e.clientY;
      }
    });
    document.addEventListener('pointerlockchange', function () {
      I.mouse.locked = (document.pointerLockElement === canvas);
      if (!I.mouse.locked) { I.mouse.dragging = false; I._unlockAt = performance.now(); }
      I.applyLockStyle();
    });
    document.addEventListener('pointerlockerror', function () { I.mouse.locked = false; I.applyLockStyle(); });
    canvas.addEventListener('wheel', function (e) { I.mouse.wheel += e.deltaY; e.preventDefault(); }, { passive: false });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // 触屏：单指拖动转视角，双指…（手机端可玩）
    var touchId = null, tx = 0, ty = 0;
    canvas.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) { touchId = e.touches[0].identifier; tx = e.touches[0].clientX; ty = e.touches[0].clientY; }
    }, { passive: true });
    canvas.addEventListener('touchmove', function (e) {
      if (e.touches.length === 1 && touchId !== null) {
        var t = e.touches[0];
        I.mouse.dx += (t.clientX - tx) * 1.2; I.mouse.dy += (t.clientY - ty) * 1.2;
        tx = t.clientX; ty = t.clientY;
      }
    }, { passive: true });
    canvas.addEventListener('touchend', function () { touchId = null; }, { passive: true });
  };

  I.isDown = function (action) {
    var codes = I.map[action] || [action];
    for (var i = 0; i < codes.length; i++) if (I.keys[codes[i]]) return true;
    if (I.usingGamepad && I.gamepad) {
      var gp = I.gamepad, b = gp.buttons;
      if (action === 'jump' && b[0] && b[0].pressed) return true;
      if (action === 'interact' && b[2] && b[2].pressed) return true;
      if (action === 'run' && b[7] && b[7].pressed) return true;
    }
    return false;
  };
  I.wasPressed = function (action) {
    var codes = I.map[action] || [action];
    for (var i = 0; i < codes.length; i++) if (I.just[codes[i]]) return true;
    return false;
  };
  I.keyWas = function (code) { return !!I.just[code]; };
  I.keyDown = function (code) { return !!I.keys[code]; };

  // 手柄轴值（用于移动/视角）
  I.axis = function (which) {
    if (!I.usingGamepad || !I.gamepad) return 0;
    var a = I.gamepad.axes;
    if (which === 'lx') return Math.abs(a[0]) > 0.18 ? a[0] : 0;
    if (which === 'ly') return Math.abs(a[1]) > 0.18 ? a[1] : 0;
    if (which === 'rx') return Math.abs(a[2]) > 0.18 ? a[2] : 0;
    if (which === 'ry') return Math.abs(a[3]) > 0.18 ? a[3] : 0;
    return 0;
  };

  I.update = function () {
    // 清空上一帧的 just（由主循环在每帧末尾统一调用 flush）
    if (navigator.getGamepads) {
      var pads = navigator.getGamepads(), p = null;
      for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { p = pads[i]; break; }
      I.gamepad = p; I.usingGamepad = !!p;
    }
  };
  I.flush = function () {
    I.just = {};
    I.mouse.dx = 0; I.mouse.dy = 0; I.mouse.wheel = 0;
  };
  I.requestLock = function () {
    var canvas = document.getElementById('gl');
    if (!I.lockEnabled || !canvas || !canvas.requestPointerLock || document.pointerLockElement === canvas) return;
    try {
      var p = canvas.requestPointerLock();
      if (p && p.catch) p.catch(function () { });
    } catch (e) { }
  };
  I.releaseLock = function () {
    if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) { } }
    I.mouse.locked = false; I.mouse.dragging = false; I._unlockAt = performance.now(); I.applyLockStyle && I.applyLockStyle();
  };
})();