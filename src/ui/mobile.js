/* 小方趣生活 · R36 手机端虚拟摇杆 & 触屏按钮
 * 检测到手机/平板（html.is-mobile 或粗指针触屏）自动显示：
 *   · 左下虚拟摇杆：推动 = WASD 移动，推满边缘 = 自动奔跑（Shift）
 *   · 右下按钮：交互(E) / 跳跃(Space) / 奔跑(Shift) / 手机(P) / 地图(M)
 *   · 屏幕右半区拖动仍然转视角（input.js 原有触屏逻辑），摇杆区不会误触转视角
 * 桌面端完全不创建元素。调试可加 ?mobile=1 强制显示。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var M = { el: null, on: false, kx: 0, ky: 0, mag: 0, runHold: false, _t: 0 };
  window.XF.mobile = M;

  function isMobile() {
    if (/[?&]mobile=1/.test(location.search)) return true;
    if (document.documentElement.classList.contains('is-mobile')) return true;
    try { return window.matchMedia && matchMedia('(pointer:coarse)').matches && /Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(navigator.userAgent || ''); } catch (e) { return false; }
  }

  M.init = function () {
    if (M.el || !isMobile()) return;
    M.on = true;
    var root = document.createElement('div');
    root.id = 'mobCtrl';
    root.innerHTML =
      '<div id="mobStick"><div id="mobKnob"></div></div>' +
      '<div id="mobBtns">' +
      '<button class="mob-btn mob-big" data-key="KeyE" data-just="1">交互</button>' +
      '<button class="mob-btn" data-key="Space" data-just="1">跳</button>' +
      '<button class="mob-btn" data-key="ShiftLeft">跑</button>' +
      '<button class="mob-btn mob-sm" data-key="KeyP" data-just="1">手机</button>' +
      '<button class="mob-btn mob-sm" data-key="KeyM" data-just="1">地图</button>' +
      '</div>';
    document.body.appendChild(root);
    M.el = root;
    var I = XF.input || {};
    var stick = root.querySelector('#mobStick'), knob = root.querySelector('#mobKnob');
    var pid = null, cx = 0, cy = 0, R = 46;

    function setKeys(dx, dy) {
      var m = Math.sqrt(dx * dx + dy * dy) / R;
      M.mag = Math.min(1, m);
      M.kx = dx / R; M.ky = dy / R;
      if (!I.keys) return;
      I.keys['KeyW'] = dy < -0.28 * R; I.keys['KeyS'] = dy > 0.28 * R;
      I.keys['KeyA'] = dx < -0.28 * R; I.keys['KeyD'] = dx > 0.28 * R;
      if (M.mag > 0.86 || M.runHold) I.keys['ShiftLeft'] = true; else if (!M.runHold) I.keys['ShiftLeft'] = false;
    }
    function resetStick() {
      pid = null; knob.style.transform = 'translate(-50%,-50%)';
      if (I.keys) { I.keys['KeyW'] = I.keys['KeyA'] = I.keys['KeyS'] = I.keys['KeyD'] = false; if (!M.runHold) I.keys['ShiftLeft'] = false; }
      M.kx = 0; M.ky = 0; M.mag = 0;
    }
    stick.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { stick.setPointerCapture(e.pointerId); } catch (er) { }
      pid = e.pointerId;
      var r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      setKeys(e.clientX - cx, e.clientY - cy);
      knob.style.transform = 'translate(calc(-50% + ' + (e.clientX - cx) + 'px), calc(-50% + ' + (e.clientY - cy) + 'px))';
    });
    stick.addEventListener('pointermove', function (e) {
      if (pid !== e.pointerId) return;
      e.preventDefault();
      var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      setKeys(dx, dy);
      knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
    });
    function endStick(e) { if (pid === e.pointerId) resetStick(); }
    stick.addEventListener('pointerup', endStick);
    stick.addEventListener('pointercancel', endStick);
    stick.addEventListener('pointerleave', function (e) { if (pid === e.pointerId && e.buttons === 0) resetStick(); });

    // 右侧按钮：按下 = keys+just，抬起 = 松开（跑为开关式按住）
    var btns = root.querySelectorAll('.mob-btn');
    for (var i = 0; i < btns.length; i++) {
      (function (b) {
        var code = b.getAttribute('data-key');
        var isRun = code === 'ShiftLeft';
        b.addEventListener('pointerdown', function (e) {
          e.preventDefault(); e.stopPropagation();
          try { b.setPointerCapture(e.pointerId); } catch (er) { }
          b.classList.add('down');
          if (isRun) { M.runHold = !M.runHold; if (!M.runHold && M.mag <= 0.86 && I.keys) I.keys['ShiftLeft'] = false; b.classList.toggle('on', M.runHold); return; }
          if (I.keys) { if (!I.keys[code]) I.just[code] = true; I.keys[code] = true; }
        });
        function up(e) {
          b.classList.remove('down');
          if (isRun) return;
          if (I.keys) I.keys[code] = false;
        }
        b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      })(btns[i]);
    }
    // 显隐：仅游戏进行中显示，任何面板打开时隐藏，避免挡住 UI 按钮
    setInterval(function () {
      try {
        var g = XF.game, ui = XF.ui || {};
        var playing = g && g.mode === 'play' && !(XF.input && XF.input.modalBlocking && XF.input.modalBlocking());
        root.classList.toggle('on', !!playing);
        if (!playing && (I.keys && (I.keys['KeyW'] || I.keys['KeyA'] || I.keys['KeyS'] || I.keys['KeyD']))) resetStick();
      } catch (e) { }
    }, 220);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(M.init, 600); });
  else setTimeout(M.init, 600);
})();