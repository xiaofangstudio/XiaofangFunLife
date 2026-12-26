/* 小方趣生活 · 输入：键盘 / 鼠标 / 手柄（零外部依赖，file:// 可直接使用） */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};

  var I = {
    keys: {}, just: {}, mouse: { dx: 0, dy: 0, wheel: 0, locked: false, dragging: false, lx: 0, ly: 0 },
    lockEnabled: true, anyKeyCb: null, gamepad: null, usingGamepad: false, _unlockAt: 0,
    // R75：Shift 改为粘滞切换（按一下在跑步/走路间切换，不需要按住）
    runToggle: false,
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
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (!e.repeat) I.setRun(!I.runToggle);
        if (I.anyKeyCb) { try { I.anyKeyCb(e.code, e); } catch (err) { console.error(err); } }
        return;
      }
      if (!I.keys[e.code]) I.just[e.code] = true;
      I.keys[e.code] = true;
      if (I.anyKeyCb) { try { I.anyKeyCb(e.code, e); } catch (err) { console.error(err); } }
      // 防止空格/方向键滚动页面
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) {
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { I.setRun(I.runToggle); return; }
      I.keys[e.code] = false;
    });
    window.addEventListener('blur', function () { I.keys = {}; I.setRun(I.runToggle); I.mouse.dragging = false; });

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
      var keys = ['duo', 'duo_ui', 'freechat', 'rides', 'kart', 'skyplay', 'mallshop', 'catSystem', 'catMenu', 'storyTree', 'ac', 'reader'];
      for (var i = 0; i < keys.length; i++) {
        var o = ui[keys[i]]; if (!o || typeof o !== 'object') continue;
        try {
          if (o.vis === true || o.active === true || (typeof o.isOpen === 'function' && o.isOpen())) return true;
          if (typeof o.open === 'boolean' && o.open) return true;
          if (o.panel && o.panel.classList && !o.panel.classList.contains('hidden') && o.panel.offsetParent !== null) return true;
          if (o.wheelOpen === true) return true;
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

  I.setRun = function (on) {
    I.runToggle = !!on;
    I.keys['ShiftLeft'] = !!on; I.keys['ShiftRight'] = !!on;
  };
  I.isDown = function (action) {
    if (action === 'run') {
      if (I.runToggle) return true;
      if (I.keys['ShiftLeft'] || I.keys['ShiftRight']) return true;
      if (I.usingGamepad && I.gamepad && I.gamepad.buttons[7] && I.gamepad.buttons[7].pressed) return true;
      return false;
    }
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

  // ===== R104：完整手柄支持（XInput 标准布局）=====
  // 主流动作游戏约定（GTA / 塞尔达 / 3A 通用）：
  //   左摇杆 = 移动          右摇杆 = 视角
  //   A(0) = 确认 / 跳跃      B(1) = 返回 / 取消（长按 = 手机）
  //   X(2) = 互动(E)          Y(3) = 切换主角(Tab)
  //   LB(4) = 切换视角(V)     RB(5) = 背包(B)
  //   LT(6) = 相机(F)         RT(7) = 奔跑（按住）
  //   Back(8) = 聊天(T)       Start(9) = 菜单/暂停(Esc)
  //   L3(10) = 切换视角(同LB) R3(11) = 缩放/低视角
  //   十字键(12-15)：游戏内 = 上地图 / 下手机 / 左相机 / 右视角；菜单内 = 上下左右导航
  // 按钮边沿会写进 I.just[键盘码]，所以 boot/tick 里的 just['KeyE']、just['KeyP'] 等全部自动生效。
  I.gpMap = {
    0: 'Space',      // A → 跳/确认/对话推进
    1: 'Escape',     // B → 返回/取消（短按）；长按另处理为手机
    2: 'KeyE',       // X → 交互
    3: 'Tab',        // Y → 切换主角
    4: 'KeyV',       // LB → 第一/第三人称
    5: 'KeyB',       // RB → 背包
    6: 'KeyF',       // LT → 相机/拍照
    7: '',           // RT → 奔跑（isDown('run') 单独处理）
    8: 'KeyT',       // Back → 聊天
    9: 'Escape',     // Start → 菜单/暂停
    10: 'KeyV',      // L3（左摇杆按下）→ 视角
    11: 'KeyG',      // R3（右摇杆按下）→ 递东西/交互备选
    12: 'ArrowUp',   // 十字键上（菜单导航用；游戏内另映射）
    13: 'ArrowDown',
    14: 'ArrowLeft',
    15: 'ArrowRight'
  };
  // 十字键在「游戏内（非菜单）」时映射到的功能键（菜单打开时保持方向键给 kbFocus）
  I.gpDpadGame = { 12: 'KeyM', 13: 'KeyP', 14: 'KeyF', 15: 'KeyV' };
  I._gpPrev = [];          // 上一帧按钮状态（做边沿检测）
  I._gpNavCd = 0;          // 菜单摇杆导航节流计时
  I.gpNavigate = true;     // 菜单显示时是否用方向键导航焦点
  I.gpVibrate = true;      // 开启手柄震动
  // R104：震动反馈（Gamepad Haptic Actuator，Xbox/PS5 都支持）
  I._gpRumble = [0, 0, 0]; // 当前强度 + 剩余时间（l/r 强度, 时长）
  I.vibrate = function (strong, weak, dur) {
    if (!I.gpVibrate || !I.usingGamepad || !I.gamepad) return;
    var a = I.gamepad.vibrationActuator;
    if (!a || !a.playEffect) return;
    try {
      a.playEffect('dual-rumble', {
        startDelay: 0, duration: Math.max(30, Math.round((dur || 0.12) * 1000)),
        strongMagnitude: Math.max(0, Math.min(1, strong === undefined ? 0.35 : strong)),
        weakMagnitude: Math.max(0, Math.min(1, weak === undefined ? 0.25 : weak))
      }).catch(function () { });
    } catch (e) { }
  };

  // R104：长按 B（1）600ms → 手机开关（手机是高频功能，短按仍返回）
  I._gpBHold = 0; I._gpBUsed = false;
  I._gpWheelCd = 0;

  I.update = function (dt) {
    if (navigator.getGamepads) {
      var pads = navigator.getGamepads(), p = null;
      for (var i = 0; i < pads.length; i++) if (pads[i] && pads[i].connected) { p = pads[i]; break; }
      // 手柄连接/断开提示（只在状态变化时弹一次，不打扰界面）
      if (!!p !== !!I._gpWasConn) {
        I._gpWasConn = !!p;
        try {
          var hud = XF.ui && XF.ui.hud;
          if (hud && hud.toast && (XF.game && (XF.game.mode === 'play' || XF.game.mode === 'opening'))) {
            hud.toast(p ? ('🎮 手柄已连接 · ' + (p.id || 'Gamepad') + '（A 跳/确认 · X 交互 · Y 切主角 · LB 视角 · RB 背包 · RT 跑 · Start 菜单）') : '🎮 手柄已断开', true);
          }
        } catch (eGp) { }
      }
      I.gamepad = p; I.usingGamepad = !!p;
      if (p) {
        var b = p.buttons || [];
        var modal = I.modalBlocking ? I.modalBlocking() : false;
        // 按钮边沿：按下 → 写入 I.just[键盘码]
        for (var bi = 0; bi < b.length; bi++) {
          var now = b[bi] && b[bi].pressed;
          var was = !!I._gpPrev[bi];
          if (now && !was) {
            // 十字键：游戏内走功能键，菜单内保持方向键导航
            var code = (bi >= 12 && bi <= 15 && !modal) ? (I.gpDpadGame[bi] || I.gpMap[bi]) : I.gpMap[bi];
            // B（返回）：游戏内短按 = Escape（长按 = 手机）；菜单里 = 各面板自己的关闭键
            if (bi === 1 && !modal) { I._gpBHold = 0; I._gpBUsed = false; }   // 交给下面长按计时，短按在松开时发
            else if (bi === 1 && modal) {
              // 面板各自用不同的键关：手机 KeyP · 背包 KeyB · 地图 KeyM · 设置直接调 close()（它听 window keydown）
              var ui2 = XF.ui || {};
              if (ui2.settings && ui2.settings.vis && ui2.settings.close) { try { ui2.settings.close(); } catch (eSt) { } }
              else if (ui2.phone && ui2.phone.open) I.just['KeyP'] = true;
              else if (ui2.bag && ui2.bag.open) I.just['KeyB'] = true;
              else if (ui2.map && ui2.map.vis) I.just['KeyM'] = true;
              else I.just['Escape'] = true;
            }
            else if (code) {
              I.just[code] = true;
              if (I.anyKeyCb) { try { I.anyKeyCb(code, null); } catch (e0) { } }
            }
            // 震感：确认/交互的轻反馈
            if (bi === 0 || bi === 2) I.vibrate(0.18, 0.12, 0.08);
            // R104：Y（Tab）→ 切换主角轮盘（duo_ui 用的是 window keydown 监听，不走 just，这里直接调）
            if (bi === 3 && !modal) {
              try { if (XF.duo && XF.duo.ui && XF.duo.ui.openWheel) XF.duo.ui.openWheel(); } catch (eTb) { }
              I.just['Tab'] = false;
            }
          }
          I._gpPrev[bi] = !!now;
        }
        // 长按 B（游戏内）：600ms 触发手机开关；松开时若未触发则按返回（Escape）
        if (!modal) {
          if (b[1] && b[1].pressed) {
            I._gpBHold += (dt || 0.016);
            if (I._gpBHold >= 0.45 && !I._gpBUsed) {
              I._gpBUsed = true;
              I.just['KeyP'] = true;            // 手机开关
              I.vibrate(0.22, 0.22, 0.1);
            }
          } else if (I._gpPrev[1] === false && I._gpBHold > 0) {
            // 松开：没达到长按 → 当返回（Escape）
            if (!I._gpBUsed) I.just['Escape'] = true;
            I._gpBHold = 0; I._gpBUsed = false;
          }
        } else { I._gpBHold = 0; I._gpBUsed = false; }
        // R104：双人轮盘打开时的手柄操作（上下切换、A 确认、B 关闭）
        try {
          var DQ = XF.duo && XF.duo.ui;
          if (DQ && DQ.wheelOpen) {
            if (I._gpWheelCd > 0) I._gpWheelCd -= (dt || 0.016);
            else {
              var wy = I.axis('ly');
              if (wy < -0.55) { DQ.movePick(-1); I._gpWheelCd = 0.22; }
              else if (wy > 0.55) { DQ.movePick(1); I._gpWheelCd = 0.22; }
            }
            if (I.just['Space'] && DQ.confirmPick) { DQ.confirmPick(); I.just['Space'] = false; }
            if (I.just['Escape']) { DQ.closeWheel(); I.just['Escape'] = false; }
            if (I.just['Tab']) { DQ.closeWheel(); I.just['Tab'] = false; }
          }
        } catch (eWh) { }
        // 菜单导航（有 UI 焦点时，方向键走 kbFocus）
        if (modal && I.gpNavigate) {
          if (I._gpNavCd > 0) I._gpNavCd -= (dt || 0.016);
          else {
            var ax = I.axis('lx'), ay = I.axis('ly');
            var dir = 0;
            if (ay < -0.55) dir = -1; else if (ay > 0.55) dir = 1;
            if (dir) {
              var l2 = I.kbFocusables();
              if (l2.length) {
                var c2 = l2.indexOf(I._kbEl); c2 = c2 < 0 ? 0 : (c2 + dir + l2.length) % l2.length;
                I.kbFocus(l2[c2]);
              }
              I._gpNavCd = 0.20;
            }
          }
          // 对话选项（.opt）/ 一般可点元素：进入模态且还没有焦点时自动聚焦第一个
          if (!I._gpWasModal || !I._kbEl || !document.body.contains(I._kbEl)) {
            var kbList = I.kbFocusables();
            if (kbList.length) I.kbFocus(kbList[0]);
          }
          I._gpWasModal = true;
          // 对话选项（.opt）不是原生 button：A 键（写成 Space）按下时直接点它
          if (I.just['Space'] && I._kbEl && I._kbEl.classList && I._kbEl.classList.contains('opt')) {
            try { I._kbEl.click(); } catch (eOpt) { }
          }
          // 菜单里有 focus 按钮时，B（Escape）由上层关闭面板；同时清掉内部 kb 焦点
          if (I.just['Escape'] && I._kbEl) { try { I._kbEl.classList.remove('kb-focus'); } catch (eEb) { } }
        } else { I._gpWasModal = false; }
        // R3（右摇杆按下）→ 低视角/缩放：直接改 camDistTarget
        if (b[11] && b[11].pressed && XF.player && XF.player.camDistTarget !== undefined) {
          XF.player.camDistTarget = 2.2;
        }
      }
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
    var modal = I.modalBlocking ? I.modalBlocking() : false;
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