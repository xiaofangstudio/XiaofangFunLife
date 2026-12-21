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
      // R35 扩展：其余浮层（双人面板/聊天/租车/摩天轮/飞车/商店等）只要打开也归为“需要鼠标”
      var keys = ['duo', 'duo_ui', 'freechat', 'rides', 'kart', 'skyplay', 'mallshop', 'catSystem', 'catMenu', 'storyTree'];
      for (var i = 0; i < keys.length; i++) {
        var o = ui[keys[i]]; if (!o || typeof o !== 'object') continue;
        try {
          if (o.vis === true || o.active === true || (typeof o.isOpen === 'function' && o.isOpen())) return true;
          if (typeof o.open === 'boolean' && o.open) return true;
          if (o.panel && o.panel.classList && !o.panel.classList.contains('hidden') && o.panel.offsetParent !== null) return true;
        } catch (eK) { }
      }
      return false;
    }
    I.modalBlocking = modalBlocking;
    // R35：DOM 扫描——只要画面上出现任何可点击控件（排除 HUD 常驻按钮），指针锁定就必须自动让出鼠标，显示光标
    I.clickableUI = function () {
      try {
        var els = document.querySelectorAll('button, input, select, textarea, [onclick], [role="button"], .pcard, .clickable, .cs-row, .opt');
        for (var i = 0; i < els.length; i++) {
          var el = els[i];
          if (el.closest && (el.closest('#hud') || el.closest('#mobCtrl'))) continue;
          if (el.disabled || el.tabIndex < 0 && el.tagName === 'DIV' && !el.hasAttribute('onclick')) continue;
          var cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0' || cs.pointerEvents === 'none') continue;
          var r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) continue;
          var p = el, vis = true;
          while (p && p !== document.body) { var pc = getComputedStyle(p); if (pc.display === 'none' || pc.visibility === 'hidden' || pc.opacity === '0') { vis = false; break; } p = p.parentElement; }
          if (vis) return true;
        }
      } catch (e) { }
      return false;
    };
    // 每 150ms 检查：指针锁着但有可点击界面 → 立刻释放锁定并显示鼠标
    setInterval(function () {
      try { if (I.mouse.locked && (modalBlocking() || I.clickableUI())) I.releaseLock(); } catch (eW) { }
    }, 150);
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

  // ===== R35 全局键盘操作：所有界面都能用 Tab / 方向键移动焦点，Enter / 空格确认 =====
  I._kbEl = null;
  function kbFocusables() {
    var sel = 'button, a[href], input, select, textarea, [tabindex], [onclick], [role="button"], .pcard, .clickable, .cs-row, .opt, .hud-click, .roundbtn';
    var out = [], els;
    try { els = document.querySelectorAll(sel); } catch (e) { return out; }
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.disabled) continue;
      if (el !== document.body && el.tagName === 'CANVAS') continue;
      var cs; try { cs = getComputedStyle(el); } catch (e2) { continue; }
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0' || cs.pointerEvents === 'none') continue;
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      var p = el, vis = true;
      while (p && p !== document.body) { var pc = getComputedStyle(p); if (pc.display === 'none' || pc.visibility === 'hidden' || pc.opacity === '0') { vis = false; break; } p = p.parentElement; }
      if (vis) out.push(el);
    }
    return out;
  }
  function kbFocus(el) {
    if (!el) return;
    if (!/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e1) { } }
    var olds = document.querySelectorAll('.kb-focus');
    for (var i = 0; i < olds.length; i++) olds[i].classList.remove('kb-focus');
    el.classList.add('kb-focus'); I._kbEl = el;
  }
  I.kbFocus = kbFocus;
  I.kbFocusables = kbFocusables;
  window.addEventListener('keydown', function (e) {
    var t = e.target;
    var typing = t && (t.tagName === 'INPUT' && !/^(range|checkbox|radio|button|submit)$/i.test(t.type || '') || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (typing) { if (e.code === 'Escape') { try { t.blur(); } catch (eB) { } } return; }
    var modal = modalBlocking();
    if (e.code === 'Tab') {
      var list = kbFocusables(); if (!list.length) return;
      e.preventDefault();
      var cur = list.indexOf(I._kbEl || document.activeElement);
      var d = e.shiftKey ? -1 : 1;
      cur = cur < 0 ? (d > 0 ? 0 : list.length - 1) : (cur + d + list.length) % list.length;
      kbFocus(list[cur]);
      return;
    }
    var hasFocus = I._kbEl && document.body.contains(I._kbEl) && I._kbEl.classList.contains('kb-focus');
    if (!modal && !hasFocus) {
      // 游戏进行中：如果前面点过 HUD 按钮留下焦点，按任意方向键就取消焦点，把方向键还给移动
      if (hasFocus && document.activeElement === I._kbEl && I._kbEl !== document.body) { try { I._kbEl.blur(); } catch (eC) { } I._kbEl.classList.remove('kb-focus'); I._kbEl = null; }
      return;
    }
    if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) && e.code.indexOf('Arrow') === 0) return; // 输入框自己处理方向键
    if (e.code === 'ArrowDown' || e.code === 'ArrowRight') {
      var l2 = kbFocusables(); if (!l2.length) return;
      e.preventDefault(); e.stopPropagation();
      var c2 = l2.indexOf(I._kbEl); c2 = c2 < 0 ? 0 : (c2 + 1) % l2.length; kbFocus(l2[c2]);
      return;
    }
    if (e.code === 'ArrowUp' || e.code === 'ArrowLeft') {
      var l3 = kbFocusables(); if (!l3.length) return;
      e.preventDefault(); e.stopPropagation();
      var c3 = l3.indexOf(I._kbEl); c3 = c3 < 0 ? 0 : (c3 - 1 + l3.length) % l3.length; kbFocus(l3[c3]);
      return;
    }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && hasFocus && I._kbEl) {
      var tg = I._kbEl;
      if (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT') return;
      if (tg.tagName === 'BUTTON' || tg.tagName === 'A') return; // 原生按钮 / 链接让浏览器自己触发，避免双触发
      e.preventDefault(); e.stopPropagation();
      try { tg.click(); } catch (eD) { }
    }
  }, true);
})();