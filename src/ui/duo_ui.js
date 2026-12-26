/* 小方趣生活 · 双主角 UI：GTA 风格主角卡片轮盘 + 转场闪屏 + 电话面板 + 同伴跟随面板 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var duo = XF.duo;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  var ui = {
    root: null, cards: {}, cardsWrap: null, wheelLayer: null, wheelOpen: false, pickId: 'fang',
    flash: null, phonePanel: null, companionPanel: null,
    phoneReply: null, phoneStatus: null, compRows: {}
  };
  ui.openCompanion = openCompanion;
  duo.ui = ui;

  // 小方浅青蓝、方方稍深蓝；都是方块身的方族人，黑眼睛，不加荧光
  var CARD_COLORS = { fang: '#86d9e8', fangfang: '#4b86b0' };

  function build() {
    var root = document.getElementById('ui');
    if (!root || ui.root) return;
    ui.root = root;

    // ---- GTA5 式主角轮盘：默认完全隐藏，按 Tab 才压暗全屏、正中间呼出；小方在上、方方在下 ----
    var layer = el('div', 'duo-wheel-layer hidden');
    var wheel = el('div', 'duo-wheel');
    wheel.appendChild(el('div', 'duo-wheel-ring'));
    ['fang', 'fangfang'].forEach(function (id) {
      var c = el('div', 'duo-card ' + (id === 'fang' ? 'slot-top' : 'slot-bottom'));
      c.dataset.id = id;
      var av = el('div', 'duo-avatar');
      av.style.setProperty('--av', CARD_COLORS[id]);
      av.appendChild(el('i', 'duo-av-eye l'));
      av.appendChild(el('i', 'duo-av-eye r'));
      c.appendChild(av);
      c.appendChild(el('div', 'duo-name', id === 'fang' ? '小方' : '方方'));
      c.appendChild(el('div', 'duo-status', '…'));
      c.addEventListener('click', function () { ui.pickId = id; confirmPick(); });
      wheel.appendChild(c);
      ui.cards[id] = c;
    });
    var core = el('div', 'duo-wheel-core');
    core.innerHTML = '<b>TAB</b><span>↑↓ Enter</span>';
    wheel.appendChild(core);
    layer.appendChild(wheel);
    root.appendChild(layer);
    ui.wheelLayer = layer;

    // ---- 转场闪屏覆盖层 ----
    var flash = el('div', 'duo-flash');
    flash.style.opacity = '0';
    root.appendChild(flash); ui.flash = flash;

    // ---- 电话面板 ----
    var phone = el('div', 'modal-mask duo-panel-mask hidden');
    var pModal = el('div', 'modal panel in duo-modal');
    var pHead = el('div', 'mhead');
    pHead.appendChild(el('h2', '', '电话'));
    var pClose = el('div', 'close', '✕'); pClose.style.cursor = 'pointer';
    pClose.addEventListener('click', function () { duo.closePhone(); });
    pHead.appendChild(pClose); pModal.appendChild(pHead);
    var pBody = el('div', 'duo-body');
    ui.phoneStatus = el('div', 'duo-phone-status');
    pBody.appendChild(ui.phoneStatus);
    ui.phoneReply = el('div', 'duo-phone-reply');
    pBody.appendChild(ui.phoneReply);
    var pBtns = el('div', 'duo-btns');
    var phoneOpts = [
      { t: '在哪儿呢？', fn: 'replyWhere' },
      { t: '约个地方碰面', fn: 'replyMeet' },
      { t: '过来找我', fn: 'replyCome' },
      { t: '随便聊聊', fn: 'replyChat' },
      { t: '挂断', fn: null }
    ];
    phoneOpts.forEach(function (o) {
      var b = el('button', 'btn small duo-btn' + (o.fn ? '' : ' danger'), o.t);
      b.addEventListener('click', function () {
        if (!o.fn) { duo.closePhone(); return; }
        var bdy = duo.other();
        var reply = duo[o.fn](bdy);
        ui.phoneReply.textContent = reply;
        ui.refresh();
      });
      pBtns.appendChild(b);
    });
    pBody.appendChild(pBtns);
    pModal.appendChild(pBody);
    phone.appendChild(pModal);
    root.appendChild(phone); ui.phonePanel = phone;
    // R42：旧版独立来电弹窗永久下线（来电改在手机 UI 里接听/挂断），DOM 仅保留作隐藏占位，绝不显示
    phone.classList.add('hidden'); phone.style.display = 'none';

    // ---- 同伴跟随面板 ----
    var comp = el('div', 'modal-mask duo-panel-mask hidden');
    var cModal = el('div', 'modal panel in duo-modal');
    var cHead = el('div', 'mhead');
    cHead.appendChild(el('h2', '', '同伴'));
    var cClose = el('div', 'close', '✕'); cClose.style.cursor = 'pointer';
    cClose.addEventListener('click', function () { closeCompanion(); });
    cHead.appendChild(cClose); cModal.appendChild(cHead);
    var cBody = el('div', 'duo-body');
    var rows = [
      { npcId: 'fangfang', label: '方方' },
      { npcId: 'fangjia', label: '方佳' },
      { npcId: 'fangqi', label: '方琪' }
    ];
    rows.forEach(function (r) {
      var row = el('div', 'duo-comp-row');
      var left = el('div', 'duo-comp-left');
      left.appendChild(el('div', 'duo-name', r.label));
      var st = el('div', 'duo-status', '…'); left.appendChild(st);
      var btns = el('div', 'duo-comp-btns');
      [['follow', '跟随'], ['wait', '等待'], ['off', '停下']].forEach(function (m) {
        var mb = el('button', 'btn small duo-comp-btn', m[1]);
        mb.dataset.mode = m[0];
        mb.addEventListener('click', function () { setCompanion(r.npcId, m[0]); });
        btns.appendChild(mb);
      });
      row.appendChild(left); row.appendChild(btns);
      cBody.appendChild(row);
      ui.compRows[r.npcId] = { row: row, status: st, btns: btns };
    });
    cModal.appendChild(cBody);
    comp.appendChild(cModal);
    root.appendChild(comp); ui.companionPanel = comp;

    // 点遮罩关闭
    [phone, comp].forEach(function (m) {
      m.addEventListener('click', function (e) { if (e.target === m) { duo.closePhone(); closeCompanion(); } });
    });

    // HUD 圆形快捷按钮：电话 / 同伴
    var br = root.querySelector('.hud-br');
    if (br) {
      var bPhone = el('div', 'roundbtn pe', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>');
      bPhone.title = '电话 (R)';
      bPhone.addEventListener('click', function () { duo.openPhone(); });
      br.appendChild(bPhone);
      var bComp = el('div', 'roundbtn pe', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>');
      bComp.title = '同伴';
      bComp.addEventListener('click', function () { openCompanion(); });
      br.appendChild(bComp);
    }

    bindKeys();
    // Esc 关闭 duo 面板
    window.addEventListener('keydown', function (e) {
      if (e.code !== 'Escape') return;
      if (ui.phonePanel && !ui.phonePanel.classList.contains('hidden')) duo.closePhone();
      if (ui.companionPanel && !ui.companionPanel.classList.contains('hidden')) closeCompanion();
    });
  }

  function setCompanion(npcId, mode) {
    if (npcId === 'fangfang') {
      var bdy = duo.other();
      if (bdy.id !== 'fangfang') bdy = duo.body('fangfang');
      bdy.mode = mode === 'follow' ? 'follow' : mode === 'wait' ? 'wait' : 'wander';
      bdy._manualCompanion = mode === 'follow'; bdy._followT = 0;
      if (mode === 'follow') { bdy._waitToast = false; bdy.moving = false; bdy.waitT = 0.3; }
    } else {
      duo.setFollowerMode(npcId, mode);
    }
    ui.refresh();
  }

  function openCompanion(npcId) {
    if (ui.companionPanel) ui.companionPanel.classList.remove('hidden');
    ui.refresh();
  }
  function closeCompanion() { if (ui.companionPanel) ui.companionPanel.classList.add('hidden'); }

  ui.openPhone = function () {
    // 旧弹窗不再使用：统一改走手机里的「电话」App / 来电页
    if (ui.phonePanel) { ui.phonePanel.classList.add('hidden'); ui.phonePanel.style.display = 'none'; }
    var Ph = XF.ui && XF.ui.phone;
    if (Ph) { Ph.openPhone(); Ph.openApp('phone'); }
  };
  ui.closePhone = function () {
    duo.phone.active = false;
    if (ui.phonePanel) { ui.phonePanel.classList.add('hidden'); ui.phonePanel.style.display = 'none'; }
  };

  // ---- 闪屏 ----
  var FLASH_COUNT = 6;
  ui.flashReset = function () {
    if (ui.flash) { ui.flash.style.opacity = '0'; ui.flash.style.background = '#000'; }
  };
  ui.flashHide = function () {
    if (ui.flash) ui.flash.style.opacity = '0';
  };
  ui.flashShow = function () {
    if (ui.flash) { ui.flash.style.background = '#000'; ui.flash.style.opacity = '1'; }
  };
  ui.flashTick = function (t, dur) {
    if (!ui.flash) return;
    var seg = dur / FLASH_COUNT;
    var idx = Math.min(FLASH_COUNT - 1, Math.floor(t / seg));
    var on = (t % seg) < seg * 0.55;
    ui.flash.style.background = idx % 2 === 0 ? '#000' : '#eef7ff';
    ui.flash.style.opacity = on ? '1' : '0';
  };

  // ---- 轮盘开关：默认隐藏，只有按键才呼出，不常驻 HUD ----
  function inPlay() { return !!(XF.game && (XF.game.mode === 'play' || XF.game.mode === 'opening')); }
  function openWheel() {
    if (!inPlay() || !ui.wheelLayer) return;
    ui.wheelOpen = true;
    ui.pickId = duo.activeId;
    ui.wheelLayer.classList.remove('hidden');
    ui.refresh();
  }
  function closeWheel() {
    ui.wheelOpen = false;
    if (ui.wheelLayer) ui.wheelLayer.classList.add('hidden');
  }
  function movePick(d) {
    var ids = ['fang', 'fangfang'];
    var i = ids.indexOf(ui.pickId);
    if (i < 0) i = 0;
    ui.pickId = ids[(i + d + ids.length) % ids.length];
    ui.refresh();
  }
  function confirmPick() {
    var id = ui.pickId;
    closeWheel();
    if (id && id !== duo.activeId) duo.requestSwitch(id);
  }
  ui.openWheel = openWheel;
  ui.closeWheel = closeWheel;
  ui.movePick = movePick;
  ui.confirmPick = confirmPick;   // R104：手柄在轮盘里选中/确认用

  // ---- 刷新卡片 / 面板状态 ----
  function modeText(mode) {
    return mode === 'follow' ? '跟着你' : mode === 'arrive' ? '正赶过来' : mode === 'wait' ? '在原地等你' : '在散步';
  }
  function followerMode(npcId) {
    for (var i = 0; i < duo.followers.length; i++) if (duo.followers[i].npcId === npcId) return duo.followers[i].mode;
    return 'off';
  }

  ui.refresh = function () {
    if (!ui.root) return;
    if (ui.wheelLayer) ui.wheelLayer.classList.toggle('hidden', !ui.wheelOpen || !inPlay());
    var st = duo.otherStatus();
    var activeId = duo.activeId;
    var dn = document.getElementById('duoHintName');
    if (dn) dn.textContent = activeId === 'fangfang' ? '方方' : '小方';
    Object.keys(ui.cards).forEach(function (id) {
      var c = ui.cards[id];
      c.classList.toggle('active', id === ui.pickId);
      c.classList.toggle('current', id === activeId);
      if (id === activeId) c.querySelector('.duo-status').textContent = '当前操控';
      else c.querySelector('.duo-status').textContent = st.text + ' · ' + st.dist;
    });
    // 同伴面板
    Object.keys(ui.compRows).forEach(function (npcId) {
      var row = ui.compRows[npcId];
      var mode, statusText;
      if (npcId === 'fangfang') {
        mode = st.mode;
        statusText = st.text + ' · ' + st.dist;
      } else {
        mode = followerMode(npcId);
        statusText = mode === 'off' ? '自由活动' : mode === 'wait' ? '在原地等你' : '跟着你';
      }
      row.status.textContent = statusText;
      Array.prototype.forEach.call(row.btns.children, function (mb) {
        mb.classList.toggle('on', mb.dataset.mode === mode);
      });
    });
    // 旧电话弹窗永远隐藏，防止任何路径把它重新弹出来
    if (ui.phonePanel) { ui.phonePanel.classList.add('hidden'); ui.phonePanel.style.display = 'none'; }
    // 电话状态行（旧弹窗里的，隐藏占位也同步文本）
    if (ui.phoneStatus) ui.phoneStatus.textContent = st.label + ' · ' + st.text + ' · ' + st.dist;
  };

  // ---- 键位：Tab 呼出/收起轮盘，↑↓ 选择，Enter 确认，R 打电话 ----
  function bindKeys() {
    window.addEventListener('keydown', function (e) {
      if (ui.wheelOpen) {
        if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
          e.preventDefault(); e.stopImmediatePropagation(); movePick(e.code === 'ArrowUp' ? -1 : 1); return;
        }
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault(); e.stopImmediatePropagation(); confirmPick(); return;
        }
        if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeWheel(); return; }
        if (e.code === 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); closeWheel(); return; }
      }
      if (e.code === 'Tab') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (ui.wheelOpen) closeWheel(); else openWheel();
        return;
      }
      if (e.code === 'KeyR') {
        if (XF.game && XF.game.mode === 'play' && !duo.trans.active) duo.openPhone();
      }
    }, true);
  }

  // boot 场景就绪后由 duo.init 触发一次
  ui.bootstrap = function () { build(); try { ui.refresh(); } catch (eR) { } };
})();
