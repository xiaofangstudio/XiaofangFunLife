/* 小方趣生活 · 手机系统 Nexus OS 26 Mobile
 * 桌面 5 列图标 + Dock + 状态栏；应用：方聊 / 地图 / 外卖 / 相机 / 相册 / 钱包 / 课表 / 音乐 / 天气 / 备忘录 / 方岛冲浪 / 应用商店 / 设置 / 时钟
 * 可在应用商店下载：计算器、文件、消消方、打小方、记忆闪烁、数字顺序、时机把握
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var IC = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5h16v11H9l-5 4z"/><circle cx="9" cy="10.5" r="1" fill="currentColor"/><circle cx="12" cy="10.5" r="1" fill="currentColor"/><circle cx="15" cy="10.5" r="1" fill="currentColor"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><line x1="9" y1="4" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="20"/></svg>',
    delivery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="17" r="2.2"/><circle cx="18" cy="17" r="2.2"/><path d="M8 17h8M4 17V9h9l3 5h4v3"/><path d="M13 9V6h4"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.6"/><path d="M8 7l1.5-2.5h5L16 7"/></svg>',
    album: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.1" fill="currentColor"/></svg>',
    schedule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="5" width="16" height="16" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4"/><path d="M8 14h3M13 14h3M8 17h3"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.6"/><circle cx="16.5" cy="16" r="2.6"/></svg>',
    weather: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="9" r="3.2"/><path d="M9 2.5v1.5M9 14v1.5M2.5 9H4M14 9h1.5M4.5 4.5l1 1M12.5 12.5l1 1M13.5 4.5l-1 1"/><path d="M8 19h10a3 3 0 0 0 0-6 4.5 4.5 0 0 0-8.6 1.2A2.6 2.6 0 0 0 8 19z"/></svg>',
    notes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4.5"/></svg>',
    browser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>',
    store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9l1.5-4.5h13L20 9"/><path d="M4 9h16v10a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M9 12.5a3 3 0 0 0 6 0"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2.1 2.1M16.9 16.9L19 19M19 5l-2.1 2.1M7.1 16.9L5 19"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
    calculator: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8 12h1.5M11.2 12h1.5M14.5 12h1.5M8 16h1.5M11.2 16h1.5M14.5 16h1.5"/></svg>',
    files: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6.5h6l2 2.5h10v11H3z"/></svg>',
    game: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2.5" y="7" width="19" height="10" rx="4.5"/><path d="M7 10v4M5 12h4"/><circle cx="15.5" cy="11" r="1" fill="currentColor"/><circle cx="18" cy="13" r="1" fill="currentColor"/></svg>',
    fml: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M8 3l4 3 4-3"/><path d="M10.5 10l4 2.5-4 2.5z" fill="currentColor"/></svg>',
    taxi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l1.6-4.2A2 2 0 0 1 8.5 6.5h7a2 2 0 0 1 1.9 1.3L19 12"/><rect x="3" y="12" width="18" height="6" rx="2"/><path d="M3 15h2M19 15h2"/><circle cx="7.5" cy="18" r="1.6"/><circle cx="16.5" cy="18" r="1.6"/><path d="M10 9.5h4"/></svg>',
    metro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 11h14M8.5 15h.01M15.5 15h.01M8 18l-2 3M16 18l2 3"/><circle cx="9" cy="7.5" r="1"/><circle cx="15" cy="7.5" r="1"/></svg>',
    bus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="14" rx="3"/><path d="M3 12h18M7 18v2M17 18v2"/><circle cx="7.5" cy="15" r="1"/><circle cx="16.5" cy="15" r="1"/><path d="M6 7h12"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    sms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2.2-3.1A8 8 0 1 1 21 12z"/><path d="M8.5 10.5h7M8.5 14h4.5"/></svg>',
    contacts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10 20a2.2 2.2 0 0 0 4 0"/></svg>',
    fyi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 12.3l-8.3 8.3a2 2 0 0 1-2.8 0L3 14.1V3h11.1l6.5 6.5a2 2 0 0 1 0 2.8z"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/></svg>'
  };
  XF.ui.phoneIcons = IC;

  var APPS = {
    phone: { name: '电话', ic: IC.phone, bg: 'linear-gradient(135deg,#57e08a,#1b9e5a)', pre: true },
    sms: { name: '短信', ic: IC.sms, bg: 'linear-gradient(135deg,#6bd0ff,#2b86e0)', pre: true },
    contacts: { name: '联系人', ic: IC.contacts, bg: 'linear-gradient(135deg,#9a9ff0,#5b62c8)', pre: true },
    chat: { name: '方聊', ic: IC.chat, bg: 'linear-gradient(135deg,#2fe0c8,#1b9bd8)', pre: true, dock: true },
    map: { name: '地图', ic: IC.map, bg: 'linear-gradient(135deg,#4fb8ff,#2b6ee0)', pre: true, dock: true },
    camera: { name: '相机', ic: IC.camera, bg: 'linear-gradient(135deg,#9fd4ea,#5aa6cf)', pre: true, dock: true },
    store: { name: '应用商店', ic: IC.store, bg: 'linear-gradient(135deg,#ffb347,#ff6a88)', pre: true, dock: true },
    delivery: { name: '外卖', ic: IC.delivery, bg: 'linear-gradient(135deg,#ffd23f,#ff8a3c)', pre: true },
    taxi: { name: '飞驰出行', ic: IC.taxi, bg: 'linear-gradient(135deg,#ffd94a,#f7960f)', pre: true, compact: '出行' },
    metro: { name: '方岛空铁', ic: IC.metro, bg: 'linear-gradient(135deg,#6bd0ff,#2b6ee0)', pre: true, compact: '空铁' },
    bus: { name: '方岛公交', ic: IC.bus, bg: 'linear-gradient(135deg,#7de3a8,#2f9e6a)', pre: true, compact: '公交' },
    album: { name: '相册', ic: IC.album, bg: 'linear-gradient(135deg,#ff9ad8,#b06cff)', pre: true },
    wallet: { name: '钱包', ic: IC.wallet, bg: 'linear-gradient(135deg,#ffd86b,#e0a020)', pre: true },
    schedule: { name: '课表', ic: IC.schedule, bg: 'linear-gradient(135deg,#7de3a8,#2f9e6a)', pre: true },
    music: { name: '音乐', ic: IC.music, bg: 'linear-gradient(135deg,#ff7b9a,#c04ad8)', pre: true },
    weather: { name: '天气', ic: IC.weather, bg: 'linear-gradient(135deg,#62c8ff,#3a7bd5)', pre: true },
    notes: { name: '备忘录', ic: IC.notes, bg: 'linear-gradient(135deg,#ffe27a,#d8a83a)', pre: true },
    browser: { name: '方岛冲浪', ic: IC.browser, bg: 'linear-gradient(135deg,#4ad8e8,#2a7ac8)', pre: true },
    settings: { name: '设置', ic: IC.settings, bg: 'linear-gradient(135deg,#b3c6d4,#8199ab)', pre: true },
    clock: { name: '时钟', ic: IC.clock, bg: 'linear-gradient(140deg,#7fd6f5,#4a9fd8)', pre: true },
    fml: { name: '方哩方哩', ic: IC.fml, bg: 'linear-gradient(140deg,#ff86bd,#ff5fa2)', pre: true, dock: true, compact: '方哩' },
    fyi: { name: '方一', ic: IC.fyi, bg: 'linear-gradient(140deg,#ffd84a,#ffb300)', pre: true, compact: '方一', desc: '二手闲置 · 同城面交 · 海鲜直送' },
    games: { name: '游戏中心', ic: IC.game, bg: 'linear-gradient(140deg,#ffa25a,#f0607a)', pre: true, dock: true, compact: '游戏' },
    calculator: { name: '计算器', ic: IC.calculator, bg: 'linear-gradient(135deg,#5a6a80,#2a3444)', pre: true },
    files: { name: '文件', ic: IC.files, bg: 'linear-gradient(135deg,#7aa8e8,#3a66a8)', pre: true }
  };
  XF.ui.phoneApps = APPS;

  var Ph = { open: false, wrap: null, appEl: null, curApp: null, chatWith: null, calcExpr: '0', _acc: 0 };
  XF.ui.phone = Ph;

  // 手机壁纸：直接用 Nexus OS 26 真壁纸库（与屋内电脑同源）
  Ph.WALLPAPERS = [
    { name: '碧湾', url: 'nexus/Wallpaper/海岛/b4894ab54d56d2895e07c5e50a8b5a31.jpg' },
    { name: '礁屿', url: 'nexus/Wallpaper/海岛/6997a88c052b06296eed17792f882d5d.jpg' },
    { name: '断崖', url: 'nexus/Wallpaper/海岛/33628cd5f836dd191e9cd7ed6f85f001.jpeg' },
    { name: '白沙', url: 'nexus/Wallpaper/海岛/e48b317703435c6567463262c16cbcd8.jpg' },
    { name: '晴湾', url: 'nexus/Wallpaper/海岛/b8a9b3ddac7b23ecfef0798539f1e6ad.jpeg' },
    { name: '晨礁', url: 'nexus/Wallpaper/海岛/e1f19a82e7d1db8ab98353cbf0f27d7a.jpeg' },
    { name: '光廊', url: 'nexus/Wallpaper/清新光影/cleanlight-02.jpg' },
    { name: '草原', url: 'nexus/Wallpaper/我的世界/meadow-tree.jpg' }
  ];
  Ph.wpIndex = function (i) { var n = Ph.WALLPAPERS.length; i = parseInt(i, 10) || 0; return ((i % n) + n) % n; };
  Ph.wpCss = function (i) {
    var w = Ph.WALLPAPERS[Ph.wpIndex(i)];
    return "linear-gradient(180deg, rgba(238,249,255,.20) 0%, rgba(238,249,255,.10) 45%, rgba(232,246,255,.22) 100%), url('" + w.url + "') center / cover no-repeat, #9fd8ef";
  };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function st() { return XF.game && XF.game.state; }
  var DEFAULT_CONTACTS = [
    { id: 'fangfang', name: '方方', num: '138-0000-0018', color: '#4b86b0', tag: '隔壁 18 号' },
    { id: 'mom', name: '妈妈', num: '138-0000-0001', color: '#e6a0b4', tag: '家人' },
    { id: 'dad', name: '爸爸', num: '138-0000-0002', color: '#7094ac', tag: '家人' },
    { id: 'fangqi', name: '方琪', num: '138-0000-0017', color: '#e0a27a', tag: '妹妹' },
    { id: 'fangjia', name: '方佳', num: '138-0000-0019', color: '#7fae86', tag: '姐姐' },
    { id: 'lingyue', name: '玲阅', num: '138-0000-0020', color: '#a978c8', tag: '同学' },
    { id: 'teacher', name: '林老师', num: '138-0000-0520', color: '#5b8fb0', tag: '五（2）班班主任' },
    { id: 'delivery', name: '方岛外卖', num: '95188', color: '#ff9a3c', tag: '配送通知' }
  ];
  function pstate() {
    var s = st();
    if (!s) return { installed: Object.keys(APPS).filter(function (k) { return APPS[k].pre; }), unread: {}, theme: 0, call: null, sms: null, calls: [], notifs: [], contacts: DEFAULT_CONTACTS.slice() };
    if (!s.phone) s.phone = { installed: [], unread: {}, theme: 0 };
    var ps = s.phone;
    if (!ps.contacts || !ps.contacts.length) ps.contacts = DEFAULT_CONTACTS.slice();
    if (ps.call === undefined) ps.call = null;
    if (!ps.calls) ps.calls = [];
    if (!ps.notifs) ps.notifs = [];
    if (!ps.sms) ps.sms = {
      fangfang: [{ me: false, t: '到方岛了不告诉我？！一小时后你家门口见，带你去坐环岛线！', time: '08:05', read: true }],
      mom: [{ me: false, t: '冰箱里有菜，晚上别乱跑。', time: '07:40', read: true }],
      teacher: [{ me: false, t: '明天研学集合别迟到，手机保持畅通。', time: '昨天', read: true }]
    };
    if (!ps.callAuto) ps.callAuto = { inT: 80 };
    return ps;
  }

  Ph.init = function () {
    var s = st(); if (!s) return; // 还没进入游戏：等 openPhone 时再补齐
    var ps = pstate();
    if (!ps.installed) ps.installed = [];
    Object.keys(APPS).forEach(function (k) { if (APPS[k].pre && ps.installed.indexOf(k) < 0) ps.installed.push(k); });
    if (!ps.unread) ps.unread = {};
  };

  Ph.toggle = function () { this.open ? this.close() : this.openPhone(); };
  Ph.openPhone = function () {
    if (this.open) return;
    if (XF.ui.cutscene && XF.ui.cutscene.active) return;
    this.open = true;
    this._t = 0;
    this.init();
    var P0 = XF.player;
    if (P0) {
      P0.inputLocked = true; P0.cameraLocked = true; P0.firstPerson = false;
      P0.vx = P0.vz = 0;
      if (P0.actor) P0.actor.group.visible = false; // 切到小方第一人称真视角
    }
    document.body.classList.add('phone-open');
    if (XF.input) XF.input.releaseLock();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    var self = this, ps = pstate();
    var wrap = el('div'); wrap.id = 'phoneWrap';
    wrap.innerHTML = [
      '<div class="ph-stage">',
      '  <div class="ph-arm"></div>',
      '  <div class="phone"><div class="notch"></div><div class="screen" style="background:' + this.wpCss(ps.theme || 0) + '">',
      '    <div class="statusbar"><span id="phTime">08:00</span><div class="right"><span id="phBell" class="ph-bell" title="通知栏">' + IC.bell + '<i id="phBellDot"></i></span><span id="phSignal">▂▄▆█</span><span>5G</span><span id="phBattery">🔋 86%</span></div></div>',
      '    <div class="home" id="phHome"></div>',
      '    <div class="dock" id="phDock"></div>',
      '    <div id="phNotifyShade" class="ph-shade" style="display:none"></div>',
      '    <div id="phCall" class="ph-call" style="display:none"></div>',
      '    <div id="phHeadsup" class="ph-headsup" style="display:none"></div>',
      '  </div></div>',
      '</div>'
    ].join('');
    document.getElementById('ui').appendChild(wrap);
    this.wrap = wrap;
    wrap.addEventListener('click', function (e) { if (e.target === wrap) self.close(); });
    // R13：点手机以外的任意空白区域都能收起手机（桌面/手机端通用）；R42 来电/通话中不允许把手机收走
    this._blankFn = function (e) {
      if (!self.open) return;
      if (self._inCall()) return;
      var t = e.target;
      if (t && t.closest && (t.closest('.phone') || t.closest('.ph-arm'))) return;
      self.close();
    };
    clearTimeout(this._blankT);
    this._blankT = setTimeout(function () { if (self.open && self._blankFn) document.addEventListener('pointerdown', self._blankFn, true); }, 180);
    this.renderHome();
    this._updateBell();
    var bell = wrap.querySelector('#phBell');
    if (bell) bell.addEventListener('click', function (e) { e.stopPropagation(); self.openNotifyShade(); });
    // 正处于来电/通话中：重开手机后立刻恢复通话界面
    if (ps.call) this.renderCall();
    clearInterval(this._clockTimer);
    this._clockTimer = setInterval(function () {
      var t = wrap.querySelector('#phTime'); if (t && XF.clock) t.textContent = XF.clock.timeStr();
      if (ps.call && ps.call.state === 'active') self._tickCallUI();
    }, 500);
  };

  // 手机打开时：小方第一人称真视角（眼睛高度、轻微呼吸晃动，固定看向前方）
  Ph.tick = function (dt) {
    if (!this.open) return;
    this._t = (this._t || 0) + dt;
    var P = XF.player, cam = XF.engine && XF.engine.camera;
    if (!P || !cam) return;
    if (P.actor) P.actor.group.visible = false;
    var t = this._t, rise = Math.min(1, t / 0.34), ease = 1 - Math.pow(1 - rise, 3);
    var yaw = P.yaw;
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    var rx = Math.cos(yaw), rz = -Math.sin(yaw);
    var sway = Math.sin(t * 0.9) * 0.007;
    var eyeY = P.y + 0.72 - (1 - ease) * 0.11 + Math.sin(t * 1.8) * 0.006;
    cam.position.set(P.x + fx * 0.05 + rx * sway, eyeY, P.z + fz * 0.05 + rz * sway);
    cam.lookAt(P.x + fx * 4 + rx * 0.18, eyeY - 0.14 - (1 - ease) * 0.08, P.z + fz * 4 + rz * 0.18);
    if (Math.abs(cam.fov - (P.fovBase + 4)) > 0.08) { cam.fov += (P.fovBase + 4 - cam.fov) * Math.min(1, dt * 9); cam.updateProjectionMatrix(); }
  };

  Ph.close = function () {
    if (!this.open) return;
    if (this._inCall()) return; // 来电/通话必须在手机里接听或挂断，不能把手机收走
    this.closeApp(true);
    this.open = false;
    clearInterval(this._clockTimer);
    clearTimeout(this._blankT);
    if (this._blankFn) { document.removeEventListener('pointerdown', this._blankFn, true); this._blankFn = null; }
    if (this.wrap && this.wrap.parentNode) this.wrap.parentNode.removeChild(this.wrap);
    this.wrap = null;
    document.body.classList.remove('phone-open');
    var P = XF.player;
    if (P) {
      P.cameraLocked = false; P.firstPerson = false; P.camSnap = true;
      if (P.actor) P.actor.group.visible = true;
      if (XF.engine && XF.engine.camera) { XF.engine.camera.fov = P.fovBase; XF.engine.camera.updateProjectionMatrix(); }
      if (!(XF.ui.settings && XF.ui.settings.vis) && !(XF.ui.saves && XF.ui.saves.vis)) P.inputLocked = false;
    }
    if (XF.audio && XF.audio.ready) XF.audio.sfx('uiBack');
  };

  Ph.renderHome = function () {
    if (!this.wrap) return;
    var ps = pstate(), self = this, home = this.wrap.querySelector('#phHome'), dock = this.wrap.querySelector('#phDock');
    home.innerHTML = ''; dock.innerHTML = '';
    function icon(k, inDock) {
      var a = APPS[k]; if (!a) return null;
      var ic = el('div', 'appicon'); ic.style.position = 'relative';
      ic.innerHTML = '<div class="ic" style="background:' + a.bg + '">' + a.ic + '</div><span>' + a.name + '</span>';
      var badge = ps.unread[k] || 0;
      if (k === 'chat') { var total = 0; for (var c in ps.unread) total += (typeof ps.unread[c] === 'number' ? ps.unread[c] : 0); badge = total; }
      if (k === 'sms') {
        var su = 0; Object.keys(ps.sms || {}).forEach(function (sid) { (ps.sms[sid] || []).forEach(function (m) { if (!m.read) su++; }); });
        badge = su;
      }
      if (k === 'phone') {
        var miss = 0; (ps.calls || []).slice(0, 6).forEach(function (r) { if (r.status === 'missed' && !r.seen) miss++; });
        badge = miss;
      }
      if (badge > 0) { var b = el('span', 'badge', String(badge)); ic.appendChild(b); }
      ic.addEventListener('click', function (e) { e.stopPropagation(); self.openApp(k); });
      return ic;
    }
    ps.installed.forEach(function (k) { if (APPS[k] && !APPS[k].dock) { var ic = icon(k); if (ic) home.appendChild(ic); } });
    Object.keys(APPS).forEach(function (k) { if (APPS[k].dock && ps.installed.indexOf(k) >= 0) { var ic = icon(k, true); if (ic) dock.appendChild(ic); } });

    // 桌面首屏小组件：问候 / 天气 / 当前任务
    var C = XF.clock, G = XF.game, P = XF.player;
    var hh = (C && typeof C.hour === 'function') ? C.hour() : 8, greet = hh < 11 ? '早上好' : hh < 14 ? '中午好' : hh < 18 ? '下午好' : '晚上好';
    var wx = { sunny: '☀ 晴', cloudy: '⛅ 多云', rain: '🌧 雨', storm: '⛈ 雷雨', fog: '🌫 雾' }[C ? C.weather : 'sunny'] || '☀ 晴';
    var qq = XF.ui.hud && XF.ui.hud.quest;
    var task = qq && qq.title ? qq.title : '在方岛随便逛逛';
    var money = G && G.state ? G.state.money : 200;
    var wd = el('div', 'ph-widget');
    wd.innerHTML = [
      '<div class="pw-hello"><b>小方，' + greet + '</b><span>' + (C ? C.dateStr() : '') + '</span></div>',
      '<div class="pw-row"><span class="pw-pill">' + wx + ' 26°</span><span class="pw-pill">' + (P && P.y > 150 ? '天空王国' : ((XF.world && XF.world.kangdao && XF.world.kangdao.contains && XF.world.kangdao.contains(P.x, P.z)) ? '康岛' : '方岛')) + '</span></div>',
      '<div class="pw-task" id="phTask"><i></i><span>' + task + '</span><em>去 ›</em></div>'
    ].join('');
    home.insertBefore(wd, home.firstChild);
    var tk = wd.querySelector('#phTask');
    if (tk) tk.addEventListener('click', function (e) { e.stopPropagation(); self.close(); if (XF.ui.map) XF.ui.map.open(); });
    // 长按桌面空白处 = 换壁纸（每次下一张，免进设置）
    try {
      var sc = this.wrap.querySelector('.phone .screen');
      if (sc && !sc._wpBound) {
        sc._wpBound = true;
        var wt = null;
        sc.addEventListener('pointerdown', function (e) {
          if (e.target.closest && e.target.closest('.appicon,input,button,.pw-task,.ph-widget')) return;
          wt = setTimeout(function () {
            var ps2 = pstate();
            ps2.theme = Ph.wpIndex((ps2.theme || 0) + 1);
            if (XF.game.saveSettings) XF.game.saveSettings();
            self.close(); self.openPhone(); self.openApp('settings');
            if (XF.ui.hud) XF.ui.hud.toast('壁纸已换成「' + Ph.WALLPAPERS[Ph.wpIndex(ps2.theme)].name + '」');
          }, 650);
        });
        ['pointerup', 'pointercancel', 'pointermove'].forEach(function (ev) { sc.addEventListener(ev, function () { if (wt) { clearTimeout(wt); wt = null; } }); });
      }
    } catch (eW) { }

    // 相册回忆条：拍照系统入口
    var album = (G && G.state && G.state.album) || [];
    var ab = el('div', 'ph-album');
    var thumbs = '';
    for (var ai = album.length - 1; ai >= 0 && ai >= album.length - 3; ai--) {
      thumbs += '<div class="pa-thumb" style="background-image:url(\'' + album[ai].url + '\')"></div>';
    }
    ab.innerHTML = album.length
      ? '<div class="pa-head"><b>相册回忆</b><span>' + album.length + ' 张 · 点击查看</span></div><div class="pa-row">' + thumbs + '</div>'
      : '<div class="pa-empty"><b>还没有照片</b><span>按 F 打开相机，拍下方岛的风景或自拍</span></div>';
    home.insertBefore(ab, wd.nextSibling);
    ab.addEventListener('click', function (e) {
      e.stopPropagation();
      if (album.length) self.openApp('album'); else { self.close(); if (XF.ui.cam) XF.ui.cam.open('back'); }
    });

    // 底部提示卡：把桌面余下的空间填满，顺手教一点操作
    var tips = (P && P.y > 150)
      ? ['站台很大，跟着地面的蓝色光圈走', '走到家人身边按 E 说话', '找不到路就按 M 看地图']
      : ['按 M 打开方岛地图，点目的地自动规划最短路线', '按 F 用手机相机拍一张自拍', '按 Shift 可以在街上跑起来'];
    var tp = el('div', 'ph-tip');
    tp.innerHTML = '<b>小方提示</b><span>' + tips[Math.floor(Math.random() * tips.length)] + '</span>';
    home.appendChild(tp);
  };

  Ph.closeApp = function (silent) {
    if (this.appEl && this.appEl.parentNode) this.appEl.parentNode.removeChild(this.appEl);
    this.appEl = null; this.curApp = null; this.chatWith = null; this.smsWith = null;
    if (this.wrap && !silent) { /* 回到桌面 */ }
  };

  // =====================================================================
  // R42 通信中心：来电/拨号/通话记录/短信/联系人/通知栏（全部在手机 UI 里完成）
  // =====================================================================
  Ph._inCall = function () { try { var c = pstate().call; return !!(c && (c.state === 'incoming' || c.state === 'active' || c.state === 'dialing')); } catch (e) { return false; } };
  function contactOf(ps, idOrName) {
    var c = ps.contacts || [];
    for (var i = 0; i < c.length; i++) if (c[i].id === idOrName || c[i].name === idOrName) return c[i];
    if (idOrName && typeof idOrName === 'object') return idOrName;
    var nm = String(idOrName || '方方');
    return { id: nm, name: nm, num: '138-0000-0000', color: '#4b86b0' };
  }
  Ph._avColor = function (name) { var map = { '方方': '#4b86b0', '妈妈': '#e6a0b4', '爸爸': '#7094ac', '方琪': '#e0a27a', '方佳': '#7fae86', '玲阅': '#a978c8', '林老师': '#5b8fb0' }; return map[name] || '#3a8fb0'; };
  Ph._updateBell = function () {
    if (!this.wrap) return;
    var ps = pstate(), dot = this.wrap.querySelector('#phBellDot'), bell = this.wrap.querySelector('#phBell');
    if (!dot) return;
    var unread = 0; (ps.notifs || []).forEach(function (n) { if (!n.read) unread++; });
    if (unread > 0) { dot.style.display = 'block'; dot.textContent = unread > 9 ? '9+' : String(unread); } else dot.style.display = 'none';
    if (bell) bell.classList.toggle('ringing', !!(ps.call && ps.call.state === 'incoming'));
  };

  // 统一的手机通知入口：剧情消息 / 外卖进度 / 乘车提醒 / 来电 都走这里
  Ph.notify = function (o) {
    o = o || {};
    try {
      var ps = pstate(), C = XF.clock;
      var item = {
        id: 'n' + Date.now() + Math.floor(Math.random() * 999), app: o.app || 'system', icon: o.icon || '🔔',
        title: o.title || '通知', body: o.body || '', time: C ? C.timeStr() : '', read: false,
        action: o.action || null, target: o.target || null
      };
      ps.notifs.unshift(item);
      if (ps.notifs.length > 80) ps.notifs.length = 80;
      // 手机开着：状态栏亮角标 + 顶部弹条；手机收着：走极简 toast，不抢屏不挡路
      if (this.open && this.wrap) {
        this._updateBell();
        this.showHeadsup(item);
        if (this._shadeOpen) this.renderNotifyShade();
      } else if (XF.ui.hud && XF.ui.hud.toast && o.toast !== false) {
        XF.ui.hud.toast('🔔 ' + item.title + (item.body ? '：' + String(item.body).slice(0, 26) : ''));
      }
      return item;
    } catch (e) { return null; }
  };
  Ph.showHeadsup = function (item) {
    if (!this.wrap) return;
    var h = this.wrap.querySelector('#phHeadsup'); if (!h) return;
    h.innerHTML = '<i class="hi">' + (item.icon || '🔔') + '</i><div><b>' + item.title + '</b><small>' + item.body + '</small></div>';
    h.style.display = 'flex'; h.classList.remove('in'); void h.offsetWidth; h.classList.add('in');
    var self = this;
    h.onclick = function (e) { e.stopPropagation(); h.style.display = 'none'; self._notifTap(item); };
    clearTimeout(this._hsT);
    this._hsT = setTimeout(function () { h.style.display = 'none'; }, 3200);
  };
  Ph._notifTap = function (item) {
    if (!item) return;
    item.read = true; this._updateBell();
    if (item.action && typeof item.action === 'function') { try { item.action(); return; } catch (e) { } }
    if (item.action && APPS[item.action]) { this.openApp(item.action, item.target || undefined); return; }
    if (item.action === 'notify') this.openNotifyShade();
  };
  Ph.openNotifyShade = function () {
    if (!this.wrap) return;
    this._shadeOpen = true;
    pstate(); // 确保通知数组存在
    this.renderNotifyShade();
    var sh = this.wrap.querySelector('#phNotifyShade'); if (sh) sh.style.display = 'flex';
  };
  Ph.closeNotifyShade = function () {
    this._shadeOpen = false;
    if (!this.wrap) return;
    var sh = this.wrap.querySelector('#phNotifyShade'); if (sh) sh.style.display = 'none';
  };
  Ph.renderNotifyShade = function () {
    if (!this.wrap) return;
    var sh = this.wrap.querySelector('#phNotifyShade'); if (!sh) return;
    var ps = pstate(), self = this, list = ps.notifs || [];
    var html = '<div class="sh-head"><b>通知中心</b><div><button class="sh-clear" id="phNtClear">全部已读</button><button class="sh-close" id="phNtClose">✕</button></div></div><div class="sh-list">';
    if (!list.length) html += '<div class="sh-empty">暂无通知<br><small>剧情消息、外卖进度、乘车提醒都会出现在这里</small></div>';
    list.forEach(function (n) {
      html += '<div class="sh-item' + (n.read ? '' : ' unread') + '" data-nid="' + n.id + '"><i>' + (n.icon || '🔔') + '</i><div class="sh-main"><b>' + n.title + '</b><small>' + n.body + '</small></div><time>' + n.time + '</time></div>';
    });
    html += '</div>';
    sh.innerHTML = html;
    sh.querySelector('#phNtClose').onclick = function (e) { e.stopPropagation(); self.closeNotifyShade(); };
    sh.querySelector('#phNtClear').onclick = function (e) { e.stopPropagation(); list.forEach(function (n) { n.read = true; }); self.renderNotifyShade(); self._updateBell(); };
    sh.querySelectorAll('[data-nid]').forEach(function (d) {
      d.onclick = function (e) { e.stopPropagation(); var id = d.getAttribute('data-nid'); var item = null; list.forEach(function (n) { if (n.id === id) item = n; }); self.closeNotifyShade(); self._notifTap(item); };
    });
  };

  // 短信 / 方聊剧情消息：存进「短信」线程并推通知
  Ph.pushMessage = function (fromId, text, opts) {
    opts = opts || {};
    var ps = pstate(), c = contactOf(ps, fromId), C = XF.clock;
    if (!ps.sms) ps.sms = {};
    if (!ps.sms[c.id]) ps.sms[c.id] = [];
    ps.sms[c.id].push({ me: !!opts.me, t: text, time: C ? C.timeStr() : '', read: !!(Ph.open && Ph.curApp === 'sms' && Ph.smsWith === c.id) });
    if (!(Ph.open && Ph.curApp === 'sms' && Ph.smsWith === c.id)) {
      ps.unread['sms'] = (ps.unread['sms'] || 0) + 1;
    }
    this.notify({ app: 'sms', icon: '💬', title: (opts.title || '短信') + ' · ' + c.name, body: text, target: c.id, toast: opts.toast });
    if (this.open && this.curApp === 'sms' && this.smsWith === c.id && this.appEl) {
      try { this.app_sms(this.appEl.querySelector('.abody'), this.appEl, c.id); } catch (e) { }
    }
  };

  // ---- 来电 / 通话 ----
  Ph.incomingCall = function (who, opts) {
    var ps = pstate();
    if (ps.call) return false; // 已有通话/来电，绝不叠弹、绝不重弹
    var c = contactOf(ps, typeof who === 'string' ? who : (who && (who.id || who.name)) || 'fangfang');
    if (who && typeof who === 'object') { if (who.name) c = { id: c.id, name: who.name, num: who.num || c.num, color: who.color || c.color }; }
    ps.call = { state: 'incoming', dir: 'in', id: c.id, name: c.name, num: c.num || '', color: c.color || Ph._avColor(c.name), t0: Date.now(), startedAt: 0, muted: false, speaker: false };
    this._callCb = opts || {};
    if (XF.duo && XF.duo.phone) XF.duo.phone.active = true;
    if (XF.audio && XF.audio.ready) XF.audio.sfx('chime');
    clearInterval(this._ringTimer);
    this._ringTimer = setInterval(function () { if (pstate().call && pstate().call.state === 'incoming') { if (XF.audio && XF.audio.ready) XF.audio.sfx('chime'); } else clearInterval(Ph._ringTimer); }, 1700);
    clearTimeout(this._missT);
    this._missT = setTimeout(function () { var cc = pstate().call; if (cc && cc.state === 'incoming') Ph.endCall('missed'); }, 24000);
    if (!this.open) this.openPhone();
    this.renderCall();
    return true;
  };
  Ph.startOutgoing = function (who, opts) {
    var ps = pstate();
    if (ps.call || !this.open) { if (!this.open) this.openPhone(); }
    if (ps.call && ps.call.state !== 'incoming') { /* 允许重拨：先结束旧通话 */ Ph.endCall('hangup'); }
    if (pstate().call) return false;
    var c = contactOf(pstate(), typeof who === 'string' ? who : (who && (who.id || who.name)) || 'fangfang');
    var ps2 = pstate();
    ps2.call = { state: 'dialing', dir: 'out', id: c.id, name: c.name, num: c.num || '', color: c.color || Ph._avColor(c.name), t0: Date.now(), startedAt: 0, muted: false, speaker: false };
    this._callCb = opts || { onReply: function (k) { return Ph._duoReply(k); } };
    if (XF.duo && XF.duo.phone) XF.duo.phone.active = true;
    this.closeApp(true);
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    this.renderCall();
    var self = this;
    clearTimeout(this._dialT);
    this._dialT = setTimeout(function () {
      var cc = pstate().call; if (!cc || cc.state !== 'dialing') return;
      cc.state = 'active'; cc.startedAt = Date.now();
      if (XF.audio && XF.audio.ready) XF.audio.sfx('confirm');
      self.renderCall();
    }, 1400);
    return true;
  };
  Ph._duoReply = function (k) {
    var D = XF.duo; if (!D || !D.other) return '';
    var b = D.other();
    if (k === 'where' && D.replyWhere) return D.replyWhere(b);
    if (k === 'meet' && D.replyMeet) return D.replyMeet(b);
    if (k === 'come' && D.replyCome) return D.replyCome(b);
    if (k === 'chat' && D.replyChat) return D.replyChat(b);
    return '';
  };
  Ph.answerCall = function () {
    var ps = pstate(), c = ps.call; if (!c || c.state !== 'incoming') return;
    clearInterval(this._ringTimer); clearTimeout(this._missT);
    c.state = 'active'; c.startedAt = Date.now(); c.t0 = Date.now();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('confirm');
    if (this._callCb && this._callCb.onAnswer) { try { this._callCb.onAnswer(c); } catch (e) { } }
    this.renderCall();
  };
  Ph.endCall = function (reason) {
    var ps = pstate(), c = ps.call; if (!c) return;
    clearInterval(this._ringTimer); clearTimeout(this._missT); clearTimeout(this._dialT);
    var dur = c.state === 'active' ? Math.max(0, Math.round((Date.now() - c.startedAt) / 1000)) : 0;
    var status = c.state === 'incoming' ? (reason === 'missed' ? 'missed' : 'declined') : (dur > 0 ? 'answered' : (reason === 'cancel' ? 'canceled' : 'answered'));
    if (!(c.dir === 'out' && c.state === 'dialing' && reason === 'cancel')) {
      ps.calls.unshift({ id: c.id, name: c.name, num: c.num || '', dir: c.dir || 'in', status: status, time: XF.clock ? XF.clock.timeStr() : '', dur: dur });
      if (ps.calls.length > 40) ps.calls.length = 40;
    }
    ps.call = null;
    if (XF.duo && XF.duo.phone) { XF.duo.phone.active = false; XF.duo.phone.inT = 190 + Math.random() * 140; }
    var cb = this._callCb; this._callCb = null;
    if (cb) {
      try { if (reason === 'missed' || reason === 'declined') { if (cb.onDecline) cb.onDecline(c); } else if (cb.onEnd) cb.onEnd(c); } catch (e) { }
    }
    if (this.wrap) { var elc = this.wrap.querySelector('#phCall'); if (elc) { elc.style.display = 'none'; elc.innerHTML = ''; } }
    if (this.open) { this.renderHome(); this._updateBell(); }
  };
  Ph._callTimeStr = function () {
    var c = pstate().call; if (!c || !c.startedAt) return '00:00';
    var s = Math.max(0, Math.floor((Date.now() - c.startedAt) / 1000));
    return (s < 600 ? '0' + Math.floor(s / 60) : String(Math.floor(s / 60))) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  };
  Ph._tickCallUI = function () {
    if (!this.wrap) return;
    var t = this.wrap.querySelector('#phCallTime'); if (t) t.textContent = this._callTimeStr();
    var c = pstate().call; if (c && c.state === 'incoming') { var tt = this.wrap.querySelector('#phCallRing'); if (tt) tt.textContent = '来电响铃中'; }
  };
  Ph.renderCall = function () {
    if (!this.wrap) return;
    var ps = pstate(), c = ps.call, box = this.wrap.querySelector('#phCall');
    if (!box) return;
    if (!c) { box.style.display = 'none'; box.innerHTML = ''; return; }
    var self = this, av = c.color || this._avColor(c.name), initial = String(c.name || '?').slice(0, 1);
    var html = '';
    if (c.state === 'incoming') {
      html = '<div class="pc-top"><span class="pc-net">方岛电信</span><span class="pc-ring" id="phCallRing">来电响铃中</span></div>' +
        '<div class="pc-mid"><div class="pc-avatar pulse" style="background:' + av + '"><span>' + initial + '</span></div><div class="pc-name">' + c.name + '来电</div><div class="pc-num">' + (c.num || '') + '</div></div>' +
        '<div class="pc-actions"><div class="pc-act"><button class="pc-round red" id="phDecline" title="挂断">✕</button><span>挂断</span></div><div class="pc-act"><button class="pc-round green" id="phAnswer" title="接听">✆</button><span>接听</span></div></div>';
    } else if (c.state === 'dialing') {
      html = '<div class="pc-top"><span class="pc-net">方岛电信 · 5G</span><span>正在呼叫…</span></div>' +
        '<div class="pc-mid"><div class="pc-avatar pulse" style="background:' + av + '"><span>' + initial + '</span></div><div class="pc-name">' + c.name + '</div><div class="pc-num">' + (c.num || '') + ' · 拨号中</div></div>' +
        '<div class="pc-actions"><div class="pc-act"><button class="pc-round red" id="phHangup" title="取消">✕</button><span>取消</span></div></div>';
    } else {
      var replyHtml = '';
      if (c.id === 'fangfang' || c.id === 'mom' || c.id === 'dad' || c.id === 'fangqi' || c.id === 'fangjia' || c.id === 'lingyue') {
        replyHtml = '<div class="pc-replies" id="pcReplies"><button data-r="where">在哪儿呢？</button><button data-r="meet">约个地方碰面</button><button data-r="come">过来找我</button><button data-r="chat">随便聊聊</button></div><div class="pc-replyline" id="pcReplyLine">' + (this._lastReply || '') + '</div>';
      }
      html = '<div class="pc-top"><span class="pc-net">方岛电信 · 5G</span><span class="pc-timer" id="phCallTime">' + this._callTimeStr() + '</span></div>' +
        '<div class="pc-mid"><div class="pc-avatar" style="background:' + av + '"><span>' + initial + '</span></div><div class="pc-name">' + c.name + '</div><div class="pc-num">通话中 · ' + (c.num || '') + '</div>' + replyHtml + '</div>' +
        '<div class="pc-controls"><button class="pc-ctl' + (c.muted ? ' on' : '') + '" data-ctl="mute">静音</button><button class="pc-ctl" data-ctl="keypad">键盘</button><button class="pc-ctl' + (c.speaker ? ' on' : '') + '" data-ctl="speaker">免提</button></div>' +
        '<div class="pc-actions"><div class="pc-act"><button class="pc-round red" id="phHangup" title="挂断">✕</button><span>挂断</span></div></div>';
    }
    box.innerHTML = html; box.style.display = 'flex';
    var q = function (s) { return box.querySelector(s); };
    var ab = q('#phAnswer'); if (ab) ab.addEventListener('click', function (e) { e.stopPropagation(); self.answerCall(); });
    var dc = q('#phDecline'); if (dc) dc.addEventListener('click', function (e) { e.stopPropagation(); self.endCall('declined'); });
    var hg = q('#phHangup'); if (hg) hg.addEventListener('click', function (e) { e.stopPropagation(); self.endCall(c.state === 'dialing' ? 'cancel' : 'hangup'); });
    box.querySelectorAll('[data-r]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var k = b.getAttribute('data-r'), txt = '';
        if (self._callCb && self._callCb.onReply) { try { txt = self._callCb.onReply(k) || ''; } catch (er) { } }
        if (!txt) txt = Ph._duoReply(k);
        self._lastReply = txt;
        var line = box.querySelector('#pcReplyLine'); if (line) line.textContent = txt;
        if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
      });
    });
    box.querySelectorAll('[data-ctl]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var k = b.getAttribute('data-ctl'); if (k === 'mute') c.muted = !c.muted; else if (k === 'speaker') c.speaker = !c.speaker;
        if (k !== 'keypad') b.classList.toggle('on', k === 'mute' ? !!c.muted : !!c.speaker);
        if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
      });
    });
    box.addEventListener('click', function (e) { e.stopPropagation(); });
  };

  // ---------- 电话 App：联系人快捷拨号 + 拨号盘 + 通话记录 ----------
  Ph.app_phone = function (body, app, arg) {
    var self = this, ps = pstate();
    function render() {
      var ps2 = pstate();
      var html = '<div class="pcard" style="background:linear-gradient(135deg,rgba(87,224,138,.22),rgba(27,158,90,.12))"><h4>方岛电信 · 5G</h4><small>本机 138-0000-0017 · 方芯 Z50 · 余额充足</small></div>';
      html += '<div class="pcard"><h4>快速拨号</h4><div class="ph-quick">';
      (ps2.contacts || []).slice(0, 6).forEach(function (c) {
        html += '<div class="ph-qc" data-call="' + c.id + '"><div class="pc-avatar mini" style="background:' + (c.color || self._avColor(c.name)) + '"><span>' + c.name.slice(0, 1) + '</span></div><b>' + c.name + '</b><small>' + (c.tag || '') + '</small></div>';
      });
      html += '</div></div>';
      html += '<div class="pcard"><h4>拨号盘</h4><div class="ph-dial-num" id="phDialNum">138-0000-0018</div><div class="ph-dial-grid">';
      ['1','2','3','4','5','6','7','8','9','*','0','#'].forEach(function (d) { html += '<button data-d="' + d + '">' + d + '</button>'; });
      html += '</div><div class="prow" style="margin-top:8px"><button class="pbtn ghost grow" id="phDialDel">⌫</button><button class="pbtn grow" id="phDialCall" style="background:#39c878;color:#04220f;font-weight:700">拨打</button></div></div>';
      html += '<div class="pcard"><h4>通话记录</h4>';
      if (!ps2.calls.length) html += '<small>还没有通话记录</small>';
      ps2.calls.slice(0, 12).forEach(function (r, i) {
        var icon = r.status === 'missed' || r.status === 'declined' ? '📵' : (r.dir === 'out' ? '📞' : '📲');
        var stxt = r.status === 'missed' ? '未接来电' : r.status === 'declined' ? '已拒接' : (r.dur ? '通话 ' + r.dur + ' 秒' : '已接通');
        html += '<div class="prow ph-recent" data-redial="' + i + '"><div class="grow" style="font-size:13px">' + icon + ' <b>' + r.name + '</b> <small style="color:var(--sub)">' + stxt + '</small></div><small style="color:var(--sub)">' + r.time + '</small></div>';
      });
      html += '</div>';
      body.innerHTML = html;
      body.querySelectorAll('[data-call]').forEach(function (d) {
        d.addEventListener('click', function (e) { e.stopPropagation(); self.startOutgoing(d.getAttribute('data-call')); });
      });
      var dial = body.querySelector('#phDialNum'), cur = dial.textContent;
      body.querySelectorAll('[data-d]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); if (dial.textContent === '138-0000-0018') cur = ''; else cur = dial.textContent; cur += b.getAttribute('data-d'); dial.textContent = cur.slice(0, 14); if (XF.audio && XF.audio.ready) XF.audio.sfx('ui'); }); });
      body.querySelector('#phDialDel').addEventListener('click', function (e) { e.stopPropagation(); cur = dial.textContent === '138-0000-0018' ? '' : dial.textContent.slice(0, -1); dial.textContent = cur || '138-0000-0018'; });
      body.querySelector('#phDialCall').addEventListener('click', function (e) {
        e.stopPropagation(); var num = dial.textContent; var hit = null;
        (pstate().contacts || []).forEach(function (c) { if (c.num === num) hit = c; });
        self.startOutgoing(hit || { id: 'num_' + num, name: num, num: num, color: '#3a8fb0' });
      });
      body.querySelectorAll('[data-redial]').forEach(function (d) {
        d.addEventListener('click', function (e) { e.stopPropagation(); var r = pstate().calls[parseInt(d.getAttribute('data-redial'), 10)]; if (r) self.startOutgoing(r.id || r.name); });
      });
    }
    render();
    this._phoneRerender = render;
  };

  // ---------- 短信 App ----------
  Ph.app_sms = function (body, app, arg) {
    var self = this, ps = pstate();
    if (arg) this.smsWith = arg;
    if (this.smsWith) { this.renderSmsThread(body, app); return; }
    var html = '<div class="pcard"><h4>短信</h4><small>方岛电信 · 5G 消息</small></div><div class="plist">';
    var ids = Object.keys(ps.sms || {});
    if (!ids.length) html += '<div class="pcard"><small>暂无短信</small></div>';
    ids.forEach(function (id) {
      var c = contactOf(ps, id), list = ps.sms[id], last = list[list.length - 1], un = 0;
      list.forEach(function (m) { if (!m.read) un++; });
      html += '<div class="pitem" data-sms="' + id + '"><div class="avatar" style="background:' + (c.color || self._avColor(c.name)) + ';color:#fff">' + c.name.slice(0, 1) + '</div><div class="pi-main"><b>' + c.name + '</b><small>' + last.t + '</small></div><div class="pi-tail">' + last.time + (un ? '<br><span class="badge">' + un + '</span>' : '') + '</div></div>';
    });
    html += '</div>';
    body.innerHTML = html;
    ps.unread['sms'] = 0;
    body.querySelectorAll('[data-sms]').forEach(function (d) { d.addEventListener('click', function (e) { e.stopPropagation(); self.smsWith = d.getAttribute('data-sms'); self.renderSmsThread(body, app); }); });
    this.renderHome && this._deferHomeRefresh && 0;
  };
  Ph.renderSmsThread = function (body, app) {
    var self = this, ps = pstate(), c = contactOf(ps, this.smsWith), cid = c.id;
    if (!ps.sms[cid]) ps.sms[cid] = [];
    var list = ps.sms[cid];
    list.forEach(function (m) { m.read = true; });
    var head = app.querySelector('.ahead h3'); if (head) head.textContent = '短信 · ' + c.name;
    var oldB = app.querySelector('.abody'); var nb = document.createElement('div'); nb.className = 'abody'; nb.style.padding = '10px 10px 6px'; oldB.parentNode.replaceChild(nb, oldB); body = nb;
    var chatBody = el('div', 'chat-body');
    list.forEach(function (m) { chatBody.appendChild(el('div', 'msg ' + (m.me ? 'me' : 'them'), m.t + '<span class="meta">' + (m.time || '') + '</span>')); });
    if (!list.length) chatBody.innerHTML = '<div class="sh-empty">和 ' + c.name + ' 还没有短信</div>';
    body.appendChild(chatBody); body.scrollTop = body.scrollHeight;
    var inp = el('div', 'chat-input');
    inp.innerHTML = '<input type="text" placeholder="发短信给 ' + c.name + '…" id="smsInput"><button id="smsSend">发送</button>';
    var oldIn = app.querySelector('.chat-input'); if (oldIn) oldIn.parentNode.removeChild(oldIn);
    app.appendChild(inp);
    var input = inp.querySelector('input');
    function send() {
      var text = (input.value || '').trim(); if (!text) return;
      var tm = XF.clock ? XF.clock.timeStr() : '';
      list.push({ me: true, t: text, time: tm, read: true });
      chatBody.appendChild(el('div', 'msg me', text + '<span class="meta">' + tm + '</span>'));
      input.value = ''; body.scrollTop = body.scrollHeight;
      if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
      if (XF.game && XF.game.onChatSend) { try { XF.game.onChatSend(cid, text); } catch (e) { } }
      setTimeout(function () {
        if (!pstate().sms[cid]) return;
        var reps = { fangfang: ['收到！门口见！', '等我一下，马上到。', '哈哈行，听你的。'], mom: ['好，路上注意安全。', '早点回来吃饭。'], dad: ['知道了，钱省着点花。', '好，有事打电话。'], fangqi: ['好耶！', '哥哥最好了！'], fangjia: ['好，我看看时间。'], lingyue: ['嗯，收到。'], teacher: ['收到，记得准时。'] };
        var arr = reps[cid] || ['收到。'];
        var reply = arr[Math.floor(Math.random() * arr.length)];
        Ph.pushMessage(cid, reply, { title: '短信回复', toast: false });
      }, 900 + Math.random() * 700);
    }
    inp.querySelector('#smsSend').addEventListener('click', function (e) { e.stopPropagation(); send(); });
    input.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') send(); });
    inp.addEventListener('click', function (e) { e.stopPropagation(); });
    ps.unread['sms'] = 0;
  };

  // ---------- 联系人 App ----------
  Ph.app_contacts = function (body) {
    var self = this, ps = pstate();
    var html = '<div class="pcard"><h4>联系人</h4><small>共 ' + ps.contacts.length + ' 位 · 方岛电信</small></div><div class="plist">';
    ps.contacts.forEach(function (c) {
      html += '<div class="pitem"><div class="avatar" style="background:' + (c.color || self._avColor(c.name)) + ';color:#fff">' + c.name.slice(0, 1) + '</div><div class="pi-main"><b>' + c.name + ' <small style="color:var(--sub);font-weight:400">' + (c.tag || '') + '</small></b><small>' + c.num + '</small></div><div class="pi-tail"><button class="pbtn small" data-ccall="' + c.id + '">拨打</button></div></div>';
    });
    html += '</div>';
    body.innerHTML = html;
    body.querySelectorAll('[data-ccall]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); self.startOutgoing(b.getAttribute('data-ccall')); }); });
  };

  Ph.openApp = function (id, arg) {
    var a = APPS[id]; if (!a) return;
    if (!this.open || !this.wrap) { this.closeApp(true); this.open = false; this.openPhone(); }
    if (pstate().installed.indexOf(id) < 0) { if (XF.ui.hud) XF.ui.hud.toast('还没安装这个应用，去应用商店下载吧'); return; }
    if (this.curApp === id && !arg) { this.closeApp(); return; }
    this.closeApp(true);
    this.curApp = id;
    if (id === 'map') { this.close(); if (XF.ui.map) XF.ui.map.open(); return; }
    if (id === 'camera') { this.close(); if (XF.ui.cam) XF.ui.cam.open('front'); return; }
    if (id === 'chat' && arg) this.chatWith = arg;
    var app = el('div', 'app');
    this.appEl = app;
    this.wrap.querySelector('.phone .screen').appendChild(app);
    var self = this;
    // 顶栏
    var head = el('div', 'ahead');
    head.innerHTML = '<div class="aback" id="phBack">‹</div><h3>' + a.name + '</h3>';
    app.appendChild(head);
    head.querySelector('#phBack').addEventListener('click', function (e) { e.stopPropagation(); if (id === 'chat' && self.chatWith) { self.chatWith = null; self.renderChatList(app); } else if (id === 'sms' && self.smsWith) { self.smsWith = null; self.app_sms(app.querySelector('.abody'), app); app.querySelector('.ahead h3').textContent = '短信'; var oldI = app.querySelector('.chat-input'); if (oldI) oldI.parentNode.removeChild(oldI); } else self.closeApp(); });
    var body = el('div', 'abody'); app.appendChild(body);
    var fn = this['app_' + id];
    if (fn) fn.call(this, body, app, arg);
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
  };

  // ============ 方聊 ============
  Ph.app_chat = function (body, app, arg) {
    if (arg || this.chatWith) { this.chatWith = arg || this.chatWith; this.renderChatView(app); }
    else this.renderChatList(app);
  };
  Ph.renderChatList = function (app) {
    var body = app.querySelector('.abody'), head = app.querySelector('.ahead h3');
    head.textContent = '方聊'; body.className = 'abody';
    if (!app._chatDOM) { app._chatDOM = true; }
    // 重建 body 内部
    var oldBody = app.querySelector('.abody'); var nb = document.createElement('div'); nb.className = 'abody'; oldBody.parentNode.replaceChild(nb, oldBody); body = nb;
    body.innerHTML = '';
    var chat = XF.data.npc.chat, ps = pstate(), self = this;
    var list = el('div', 'plist');
    Object.keys(chat).forEach(function (cid) {
      var c = chat[cid];
      var last = (st().chatLog && st().chatLog[cid]) ? st().chatLog[cid][st().chatLog[cid].length - 1] : null;
      var it = el('div', 'pitem');
      var badge = ps.unread[cid] || 0;
      it.innerHTML = '<div class="avatar">' + c.name.slice(0, 1) + '</div><div class="pi-main"><b>' + c.name + ' <span class="tag" style="font-size:10px">' + c.tag + '</span></b><small>' + (last ? (last.me ? '我：' : '') + last.t : '打个招呼吧') + '</small></div><div class="pi-tail">' + (last ? last.time : '') + (badge ? '<br><span class="badge">' + badge + '</span>' : '') + '</div>';
      it.addEventListener('click', function () { self.chatWith = cid; self.renderChatView(app); });
      list.appendChild(it);
    });
    body.appendChild(list);
  };
  Ph.renderChatView = function (app) {
    var cid = this.chatWith, c = XF.data.npc.chat[cid]; if (!c) return;
    var self = this, ps = pstate();
    var oldBody = app.querySelector('.abody'); var body = document.createElement('div'); body.className = 'abody'; body.style.padding = '12px 12px 6px'; oldBody.parentNode.replaceChild(body, oldBody);
    app.querySelector('.ahead h3').textContent = c.name;
    // 消息记录
    if (!st().chatLog) st().chatLog = {};
    if (!st().chatLog[cid]) st().chatLog[cid] = [];
    var log = st().chatLog[cid];
    var chatBody = el('div', 'chat-body'); body.appendChild(chatBody);
    function bubble(m) { var b = el('div', 'msg ' + (m.me ? 'me' : 'them'), m.t + '<span class="meta">' + (m.time || '') + '</span>'); chatBody.appendChild(b); }
    log.forEach(bubble);
    body.scrollTop = body.scrollHeight;
    // 输入栏（挂在 app 上）
    var oldIn = app.querySelector('.chat-input'); if (oldIn) oldIn.parentNode.removeChild(oldIn);
    var inp = el('div', 'chat-input');
    inp.innerHTML = '<input type="text" placeholder="发消息给 ' + c.name + '…" id="phChatInput"><button id="phSend">发送</button>';
    app.appendChild(inp);
    var input = inp.querySelector('input');
    function send(text) {
      text = (text || input.value || '').trim(); if (!text) return;
      var time = XF.clock ? XF.clock.timeStr() : '';
      var m = { me: true, t: text, time: time }; log.push(m); bubble(m); input.value = '';
      body.scrollTop = body.scrollHeight;
      if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
      if (XF.game && XF.game.onChatSend) { try { XF.game.onChatSend(cid, text); } catch (e) { console.error(e); } }
      // 回复
      setTimeout(function () {
        if (!Ph.open) return;
        var reply = c.replies[Math.floor(Math.random() * c.replies.length)];
        if (XF.game && XF.game.chatReplyHook) { var r = XF.game.chatReplyHook(cid, text); if (r) reply = r; }
        var rm = { me: false, t: reply, time: XF.clock ? XF.clock.timeStr() : '' };
        log.push(rm);
        if (Ph.curApp === 'chat' && Ph.chatWith === cid && Ph.appEl === app) { bubble(rm); body.scrollTop = body.scrollHeight; if (XF.audio && XF.audio.ready) XF.audio.sfx('chime'); }
        else { ps.unread[cid] = (ps.unread[cid] || 0) + 1; }
      }, 900 + Math.random() * 600);
    }
    inp.querySelector('#phSend').addEventListener('click', function (e) { e.stopPropagation(); send(); });
    input.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') send(); });
    inp.addEventListener('click', function (e) { e.stopPropagation(); });
    // 快捷回复
    var quick = el('div', 'prow'); quick.style.flexWrap = 'wrap';
    ['在吗？', '好！马上来', '我在路上了', '晚点聊', '哈哈'].forEach(function (q) {
      var b = el('button', 'pbtn small ghost', q); b.addEventListener('click', function (e) { e.stopPropagation(); send(q); }); quick.appendChild(b);
    });
    body.appendChild(quick);
    // 标记已读
    ps.unread[cid] = 0;
    if (cid === 'fangfang' && XF.game && XF.game.onOpenChat) { try { XF.game.onOpenChat(cid); } catch (e) { console.error(e); } }
    if (cid === 'fangqi' && XF.game && XF.game.onOpenChat) { try { XF.game.onOpenChat(cid); } catch (e) { console.error(e); } }
    this.renderHome();
  };

  // ============ 外卖 ============
  Ph.app_delivery = function (body, app) {
    var self = this, G = XF.game;
    function render() {
      var d = G.state.delivery;
      body.innerHTML = '';
      if (d) {
        var card = el('div', 'pcard');
        card.innerHTML = '<h4>配送中 · ' + d.shopName + '</h4><small>' + d.items.map(function (i) { return (XF.data.items[i] || { name: i }).name; }).join('、') + '</small><div class="prow"><div class="grow"><div class="progress"><i style="width:' + Math.round(Math.min(1, d.p) * 100) + '%"></i></div></div><b style="color:var(--gold)">' + (d.done ? '已送达' : (d.left > 0 ? Math.ceil(d.left) + ' 分钟' : '快到了')) + '</b></div>';
        body.appendChild(card);
      }
      XF.data.delivery.forEach(function (shop, si) {
        var card = el('div', 'pcard');
        card.innerHTML = '<h4>' + shop.name + ' <span class="tag">约 ' + shop.eta + ' 分钟 · 配送费 ' + shop.fee + '</span></h4>';
        var menu = el('div'); menu.style.marginTop = '6px';
        shop.menu.forEach(function (mid) {
          var it = XF.data.items[mid];
          var row = el('div', 'prow');
          row.innerHTML = '<div class="grow" style="font-size:13px">' + it.name + ' <span style="color:var(--gold)">' + it.price + '</span></div><button class="pbtn small" data-add="' + si + ':' + mid + '">下单</button>';
          menu.appendChild(row);
        });
        card.appendChild(menu);
        body.appendChild(card);
      });
      body.querySelectorAll('[data-add]').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          var parts = b.getAttribute('data-add').split(':');
          var shop = XF.data.delivery[parseInt(parts[0], 10)], mid = parts[1], it = XF.data.items[mid];
          if (G.state.delivery) { if (XF.ui.hud) XF.ui.hud.toast('已经有一单在路上了'); return; }
          if (!G.spend(it.price + shop.fee)) { if (XF.audio && XF.audio.ready) XF.audio.sfx('fail'); if (XF.ui.hud) XF.ui.hud.toast('方币不够'); return; }
          G.orderDelivery(shop.id, [mid]);
          if (XF.audio && XF.audio.ready) XF.audio.sfx('confirm');
          if (XF.ui.hud) XF.ui.hud.toast('已下单：<b>' + shop.name + ' · ' + it.name + '</b>', true);
          render();
        });
      });
    }
    render();
    this._deliveryRerender = render;
  };

  // ============ 飞驰出行（出租车） ============
  // R65 交互大修：① 手机内嵌小地图，点哪叫哪（自选点自动吸附到最近道路）
  // ② 常用地点按距离排序 + 车费/里程 ③ 行程实时进度条 ④ 有单在身时地图上显示车与路线
  Ph.app_taxi = function (body, app) {
    var TX = XF.game && XF.game.taxi, G = XF.game, P = XF.player;
    var tab = 'map';           // 'map' 地图选点（默认，点一下就完事）| 'list' 常用地点
    var picked = null;         // {x, z, name, poi?}
    var SK = XF.world && XF.world.skycity, EX = XF.world && XF.world.skyExpanse;
    function dests() { return TX ? TX.destList() : []; }
    function inSky() { return !!(SK && SK.contains && P && SK.contains(P.x, P.z)); }
    function roadsNow() {
      var rs = (XF.data.roads || []).slice();
      if (inSky() && EX && EX.roads) rs = rs.concat(EX.roads);
      return rs;
    }
    // 小地图覆盖框：路网 + 目的地 + 玩家 + 车（天空王国自动换云基路网）
    function mbounds() {
      var xs = [], zs = [], rs = roadsNow();
      rs.forEach(function (r) { if (r.dir === 'ew') { xs.push(r.from, r.to); zs.push(r.pos); } else { xs.push(r.pos); zs.push(r.from, r.to); } });
      dests().forEach(function (p) { xs.push(p.x); zs.push(p.z); });
      if (P) { xs.push(P.x); zs.push(P.z); }
      if (TX && TX.car && TX.car.visible) { xs.push(TX.car.position.x); zs.push(TX.car.position.z); }
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs);
      var padX = (x1 - x0) * 0.06 + 80, padZ = (z1 - z0) * 0.06 + 80;
      return { x0: x0 - padX, x1: x1 + padX, z0: z0 - padZ, z1: z1 + padZ };
    }
    function xform(W, H) {
      var B = mbounds(), s = Math.min(W / (B.x1 - B.x0), H / (B.z1 - B.z0));
      return { B: B, s: s, ox: (W - (B.x1 - B.x0) * s) / 2, oy: (H - (B.z1 - B.z0) * s) / 2 };
    }
    function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    // 轻量示意地图：海 / 陆 / 路网 / 路线虚线 / 车 / POI 金点 / 选点十字 / 玩家蓝点
    function drawMap(cv) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var W = cv.clientWidth, H = cv.clientHeight;
      if (!W || !H) return;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      var ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var t = xform(W, H), B = t.B, s = t.s;
      function px(x) { return t.ox + (x - B.x0) * s; }
      function py(z) { return t.oy + (z - B.z0) * s; }
      ctx.fillStyle = '#b7dcef'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f4f9fb';
      rr(ctx, px(B.x0) + 4, py(B.z0) + 4, (B.x1 - B.x0) * s - 8, (B.z1 - B.z0) * s - 8, 16); ctx.fill();
      ctx.strokeStyle = 'rgba(120,160,190,.4)'; ctx.lineWidth = 1.5; ctx.stroke();
      roadsNow().forEach(function (r) {
        ctx.strokeStyle = r.main ? '#a9bccb' : '#c6d5e0';
        ctx.lineWidth = r.main ? Math.max(3, (r.hw || 6) * s) : Math.max(1.4, Math.min(3.5, (r.hw || 3) * s));
        ctx.beginPath();
        if (r.dir === 'ew') { ctx.moveTo(px(r.from), py(r.pos)); ctx.lineTo(px(r.to), py(r.pos)); }
        else { ctx.moveTo(px(r.pos), py(r.from)); ctx.lineTo(px(r.pos), py(r.to)); }
        ctx.stroke();
      });
      if (TX && TX.car && TX.car.visible && TX.path && TX.path.length > 1) {
        ctx.strokeStyle = 'rgba(240,164,26,.65)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]);
        ctx.beginPath();
        TX.path.forEach(function (p, i) { i ? ctx.lineTo(px(p.x), py(p.z)) : ctx.moveTo(px(p.x), py(p.z)); });
        ctx.stroke(); ctx.setLineDash([]);
        var c = TX.car.position;
        ctx.fillStyle = '#f0a41a'; ctx.beginPath(); ctx.arc(px(c.x), py(c.z), 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      }
      dests().forEach(function (p) {
        var on = picked && picked.poi === p;
        ctx.fillStyle = on ? '#f0a41a' : '#e8b64a';
        ctx.beginPath(); ctx.arc(px(p.x), py(p.z), on ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
      });
      if (picked && !picked.poi) {
        var gx = px(picked.x), gy = py(picked.z);
        ctx.strokeStyle = '#f0a41a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(gx - 9, gy); ctx.lineTo(gx + 9, gy); ctx.moveTo(gx, gy - 9); ctx.lineTo(gx, gy + 9); ctx.stroke();
        ctx.beginPath(); ctx.arc(gx, gy, 5, 0, Math.PI * 2); ctx.stroke();
      }
      if (P) {
        var mx = px(P.x), my = py(P.z);
        if (P.yaw !== undefined) {
          ctx.strokeStyle = 'rgba(14,168,207,.7)'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + Math.sin(P.yaw) * 14, my + Math.cos(P.yaw) * 14); ctx.stroke();
        }
        ctx.fillStyle = '#0ea8cf'; ctx.beginPath(); ctx.arc(mx, my, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
    // 点击地图 → 世界坐标 → 近处 POI 吸附，其余吸附到最近道路
    function tapMap(cv, e) {
      var rect = cv.getBoundingClientRect();
      var t = xform(rect.width, rect.height), B = t.B, s = t.s;
      var mx = (e.clientX - rect.left - t.ox) / s + B.x0;
      var mz = (e.clientY - rect.top - t.oy) / s + B.z0;
      var best = null, bd = 18 / s;
      dests().forEach(function (p) { var d = Math.hypot(p.x - mx, p.z - mz); if (d < bd) { bd = d; best = p; } });
      if (best) picked = { x: best.x, z: best.z, name: best.name, poi: best };
      else {
        var sn = TX && TX._snap ? TX._snap(mx, mz) : { x: mx, z: mz };
        picked = { x: sn.x, z: sn.z, name: '地图选点' };
      }
      render();
    }
    function rideProgress() {
      if (!TX || !TX.path || TX.path.length < 2) return null;
      var rem = 0, total = 0;
      for (var i = 0; i < TX.path.length - 1; i++) {
        var d = Math.hypot(TX.path[i + 1].x - TX.path[i].x, TX.path[i + 1].z - TX.path[i].z);
        total += d;
        if (i >= TX.wp) rem += d;
      }
      return total > 0 ? { p: Math.max(0, Math.min(1, 1 - rem / total)) } : null;
    }
    function bar(pc) {
      return '<div style="height:6px;border-radius:4px;background:rgba(14,168,207,.18);overflow:hidden;margin-top:8px"><div style="height:100%;width:' + Math.round(pc * 100) + '%;background:linear-gradient(90deg,#22c6ea,#f0a41a);transition:width .5s"></div></div>';
    }
    function render() {
      body.innerHTML = '';
      if (!TX) { body.innerHTML = '<div class="pcard"><small>系统升级中…</small></div>'; return; }
      var s = TX.status();
      var head = el('div', 'pcard');
      head.style.background = 'linear-gradient(135deg,rgba(255,217,74,.22),rgba(247,150,15,.12))';
      var priceLine = inSky()
        ? '起步 12 方币（2 公里）· 之后 1.6 方币/公里 · 天空王国无人驾驶出租车常态'
        : '起步 8 方币（2 公里）· 之后 1.8 方币/公里 · 师傅沿真实道路行驶';
      head.innerHTML = '<h4>🚕 飞驰出行 <span class="tag">方币 ' + s.money + '</span></h4><small>' + priceLine + '</small>';
      body.appendChild(head);
      if (s.state === 'idle') {
        var seg = el('div', 'prow'); seg.style.marginTop = '2px';
        [['map', '📍 地图选点'], ['list', '📋 常用地点']].forEach(function (tt) {
          var b = el('button', 'pbtn grow' + (tab === tt[0] ? '' : ' ghost'), tt[1]);
          b.addEventListener('click', function (e) { e.stopPropagation(); tab = tt[0]; picked = null; render(); });
          seg.appendChild(b);
        });
        body.appendChild(seg);
        if (tab === 'map') {
          var cvw = el('div', 'pcard'); cvw.style.padding = '8px';
          var cv = document.createElement('canvas');
          cv.style.cssText = 'width:100%;height:230px;display:block;border-radius:10px;cursor:crosshair';
          cvw.appendChild(cv); body.appendChild(cvw);
          cv.addEventListener('click', function (e) { e.stopPropagation(); tapMap(cv, e); });
          var hint = el('div', 'pcard');
          hint.innerHTML = '<small>在地图上<b>点一下</b>就能叫车到那儿（自动吸附到最近道路）；金色圆点是常用地点，蓝色圆点是你。</small>';
          body.appendChild(hint);
          if (picked) {
            var q = P ? TX.quote(P.x, P.z, picked.x, picked.z) : { dist: 0, fare: 8 };
            var pc = el('div', 'pcard');
            pc.innerHTML = '<h4>📍 ' + picked.name + (picked.poi ? '' : ' <span class="tag">自选点 · 已吸附道路</span>') + '</h4><small>' + (q.dist / 1000).toFixed(1) + ' 公里 · 预计 <b style="color:var(--gold)">' + q.fare + '</b> 方币</small><div class="prow"><button class="pbtn grow" id="txGo">确认叫车</button><button class="pbtn ghost" id="txUnpick">重选</button></div>';
            body.appendChild(pc);
            pc.querySelector('#txGo').addEventListener('click', function (e) {
              e.stopPropagation();
              if (TX.hail(picked)) { if (XF.audio && XF.audio.ready) XF.audio.sfx('confirm'); picked = null; render(); }
            });
            pc.querySelector('#txUnpick').addEventListener('click', function (e) { e.stopPropagation(); picked = null; render(); });
          }
          requestAnimationFrame(function () { drawMap(cv); });
        } else {
          // 常用地点：按距离从近到远
          var lw = el('div', 'pcard'), list = el('div', 'plist');
          var arr = dests().slice();
          arr.sort(function (a, b) { return (P ? Math.hypot(a.x - P.x, a.z - P.z) : 0) - (P ? Math.hypot(b.x - P.x, b.z - P.z) : 0); });
          arr.forEach(function (poi) {
            var q = P ? TX.quote(P.x, P.z, poi.x, poi.z) : { dist: 0, fare: 8 };
            var row = el('div', 'prow');
            row.innerHTML = '<div class="grow" style="font-size:13px"><b>' + poi.name + '</b> <span class="tag">' + (poi.area || poi.sub || '') + '</span><br><small style="color:var(--sub)">' + (q.dist / 1000).toFixed(1) + ' 公里 · 约 ' + q.fare + ' 方币</small></div><button class="pbtn small" data-call="' + poi.id + '">叫车</button>';
            list.appendChild(row);
          });
          lw.appendChild(list); body.appendChild(lw);
          body.querySelectorAll('[data-call]').forEach(function (b) {
            b.addEventListener('click', function (e) {
              e.stopPropagation();
              var poi = null;
              dests().forEach(function (p2) { if (p2.id === b.getAttribute('data-call')) poi = p2; });
              if (poi && TX.hail(poi)) { if (XF.audio && XF.audio.ready) XF.audio.sfx('confirm'); render(); }
            });
          });
        }
      } else {
        // 有单在身：状态卡 + 实时进度 + 行程地图
        var prog = rideProgress();
        var card = el('div', 'pcard');
        if (s.state === 'coming') {
          card.innerHTML = '<h4>🚕 师傅正在赶来</h4><small>预计 <b>' + s.eta + '</b> 秒到达上车点 · 车费约 <b style="color:var(--gold)">' + s.fare + '</b> 方币</small>' + bar(prog ? prog.p : 0) + '<div class="prow"><button class="pbtn ghost grow" id="txCancel">取消订单</button></div>';
        } else if (s.state === 'waiting') {
          card.innerHTML = '<h4>🚕 车已到达上车点</h4><small>回到游戏，走到黄色出租车旁按 <b>E</b> 上车（等太久师傅会走）</small><div class="prow"><button class="pbtn ghost grow" id="txCancel">取消订单</button></div>';
        } else if (s.state === 'riding') {
          card.innerHTML = '<h4>行驶中 → ' + (s.dest ? s.dest.name : '') + '</h4><small>剩余约 <b>' + s.eta + '</b> 秒 · 到站车费约 <b style="color:var(--gold)">' + s.fare + '</b> 方币</small>' + bar(prog ? prog.p : 0) + '<small style="display:block;margin-top:6px;color:var(--sub)">车里可以走动、坐下（E 起身/坐下）；靠车门按 E 可中途下车（按已行驶里程计费）</small>';
        }
        body.appendChild(card);
        var cb = card.querySelector('#txCancel');
        if (cb) cb.addEventListener('click', function (e) { e.stopPropagation(); TX.cancel(); render(); });
        var mv = el('div', 'pcard'); mv.style.padding = '8px';
        var cv2 = document.createElement('canvas');
        cv2.style.cssText = 'width:100%;height:180px;display:block;border-radius:10px';
        mv.appendChild(cv2); body.appendChild(mv);
        requestAnimationFrame(function () { drawMap(cv2); });
      }
    }
    render();
    this._taxiRerender = render;
    if (app._taxiTimer) clearInterval(app._taxiTimer);
    app._taxiTimer = setInterval(function () {
      if (Ph.curApp !== 'taxi' || !Ph.appEl || Ph.appEl !== app) { clearInterval(app._taxiTimer); app._taxiTimer = null; return; }
      var s2 = TX ? TX.status() : null;
      if (s2 && s2.state !== 'idle') render(); // R65：riding 态也每秒刷新进度条与车位置
    }, 1000);
  };

  // ============ 方岛空铁（环岛线线路 + 实时列车） ============
  Ph.app_metro = function (body, app) {
    var T = XF.world && XF.world.transit, P = XF.player;
    function render() {
      body.innerHTML = '';
      if (!T || !T.stations || !T.stations.length) { body.innerHTML = '<div class="pcard"><small>空铁线路加载中…</small></div>'; return; }
      var head = el('div', 'pcard');
      head.style.background = 'linear-gradient(135deg,rgba(107,208,255,.24),rgba(43,110,224,.14))';
      head.innerHTML = '<h4>🚝 方岛空铁 · 环岛线 <span class="tag">倒挂式磁悬浮</span></h4><small>全线 ' + T.stations.length + ' 站 · 环线双向运行 · 站台实时到站预测</small>';
      body.appendChild(head);
      // 实时列车卡
      var cars = el('div', 'pcard'), html = '<h4>实时列车</h4>';
      (T.fleet || []).forEach(function (tr, i) {
        var s = tr.st, L = T.length || 1, sMod = ((s.s % L) + L) % L;
        var next = T.stations[s.next % T.stations.length];
        var prev = T.stations[(s.next - 1 + T.stations.length) % T.stations.length];
        var dNext = ((next.s - sMod) + L) % L;
        html += '<div class="prow"><div class="grow" style="font-size:13px"><b>' + (i + 1) + ' 号列车</b> <span class="tag">' + (s.dwell > 0 ? '停靠中' : (s.speed > 0.5 ? '行驶中' : '待发')) + '</span><br><small style="color:var(--sub)">刚过 ' + prev.name + ' → ' + next.name + ' · 距下一站 ' + Math.round(dNext) + ' m</small></div></div>';
      });
      cars.innerHTML = html;
      body.appendChild(cars);
      // 线路站点图
      var map = el('div', 'pcard'), line = '<h4>线路图 · 点站点看下一班</h4>';
      T.stations.forEach(function (st, i) {
        var sx = st.px !== undefined ? st.px : st.x, sz = st.pz !== undefined ? st.pz : st.z;
        var d = P ? Math.hypot(sx - P.x, sz - P.z) : 1e9;
        var eta = Math.round(T.etaAt ? T.etaAt(st) : -1);
        var etaTxt = eta < 0 ? '—' : (eta === 0 ? '已进站' : '约 ' + eta + ' 秒');
        line += '<div class="prow" data-mst="' + i + '" style="cursor:pointer"><div style="width:18px;text-align:center"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + (d < 90 ? '#0ea8cf' : '#8fc6ff') + ';border:2px solid #fff"></span></div><div class="grow" style="font-size:13px"><b>' + st.name + '</b>' + (d < 90 ? ' <span class="tag">离你最近</span>' : '') + '<br><small style="color:var(--sub)">' + Math.round(d) + ' m · 下一班 ' + etaTxt + '</small></div></div>';
      });
      map.innerHTML = line;
      body.appendChild(map);
      map.querySelectorAll('[data-mst]').forEach(function (row) {
        row.addEventListener('click', function (e) {
          e.stopPropagation();
          var st = T.stations[parseInt(row.getAttribute('data-mst'), 10)];
          if (XF.ui.hud) XF.ui.hud.toast('🚝 ' + st.name + ' · 下一班约 ' + Math.max(0, Math.round(T.etaAt ? T.etaAt(st) : 0)) + ' 秒 · 到站台按 E 上车');
        });
      });
    }
    render();
    app._metroTimer = setInterval(function () {
      if (Ph.curApp !== 'metro' || Ph.appEl !== app) { clearInterval(app._metroTimer); app._metroTimer = null; return; }
      render();
    }, 1000);
  };

  // ============ 方岛公交（B1 滨海环线 · 实时车辆位置） ============
  Ph.app_bus = function (body, app) {
    var B = XF.world && XF.world.busline, P = XF.player;
    function nextStop(s) {
      if (!B || !B.stops || !B.stops.length) return null;
      var L = B.loopLen || 1e9, best = null, bd = 1e9;
      B.stops.forEach(function (st) { var d = ((st.s - s) % L + L) % L; if (d > 3 && d < bd) { bd = d; best = { st: st, d: d }; } });
      return best;
    }
    function render() {
      body.innerHTML = '';
      if (!B || !B.stops || !B.stops.length) { body.innerHTML = '<div class="pcard"><small>公交信息加载中…</small></div>'; return; }
      var head = el('div', 'pcard');
      head.style.background = 'linear-gradient(135deg,rgba(125,227,168,.24),rgba(47,158,106,.14))';
      head.innerHTML = '<h4>🚌 B1 滨海环线 <span class="tag">实时位置</span></h4><small>' + B.stops.length + ' 站环线 · 共 ' + B.buses.length + ' 辆在跑 · ' + Math.round(B.loopLen || 0) + ' m 全程</small>';
      body.appendChild(head);
      // 实时车辆
      var cars = el('div', 'pcard'), html = '<h4>当前车辆到哪了</h4>';
      B.buses.forEach(function (b, i) {
        var ns = nextStop(b.s), stopped = b.wait > 0 && B.stops[b.atStop];
        var dist = P ? Math.round(Math.hypot(b.obj.position.x - P.x, b.obj.position.z - P.z)) : 0;
        html += '<div class="prow"><div class="grow" style="font-size:13px"><b>' + (i + 1) + ' 号车</b> <span class="tag">' + (stopped ? '停靠 · ' + B.stops[b.atStop].name : '行驶中') + '</span><br><small style="color:var(--sub)">' + (stopped ? '正在上下客' : ('下一站 ' + (ns ? ns.st.name : '—') + ' · 还有 ' + (ns ? Math.round(ns.d) : '—') + ' m')) + ' · 离你 ' + dist + ' m</small></div></div>';
      });
      cars.innerHTML = html;
      body.appendChild(cars);
      // 站点列表 + 最近到站预测
      var L = B.loopLen || 1e9, map = el('div', 'pcard'), line = '<h4>站点 · 到站预测</h4>';
      B.stops.forEach(function (st, i) {
        var d = P ? Math.hypot(st.x - P.x, st.z - P.z) : 1e9;
        var eta = 1e9;
        B.buses.forEach(function (b) { var dd = ((st.s - b.s) % L + L) % L; if (dd < eta) eta = dd; });
        var sec = Math.max(0, Math.round((eta - 40) / 7.5)); // 7.5 m/s，停靠约 40m 等效减速
        line += '<div class="prow" style="cursor:pointer" data-bst="' + i + '"><div style="width:18px;text-align:center"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + (d < 90 ? '#0ea8cf' : '#66c99b') + ';border:2px solid #fff"></span></div><div class="grow" style="font-size:13px"><b>' + st.name + '</b>' + (d < 90 ? ' <span class="tag">离你最近</span>' : '') + '<br><small style="color:var(--sub)">' + Math.round(d) + ' m · 最近一班约 ' + sec + ' 秒</small></div></div>';
      });
      map.innerHTML = line;
      body.appendChild(map);
      map.querySelectorAll('[data-bst]').forEach(function (row) {
        row.addEventListener('click', function (e) {
          e.stopPropagation();
          var st = B.stops[parseInt(row.getAttribute('data-bst'), 10)];
          if (XF.ui.hud) XF.ui.hud.toast('🚌 ' + st.name + ' · B1 滨海环线 · 到站后靠近车门按 E 上车');
        });
      });
    }
    render();
    app._busTimer = setInterval(function () {
      if (Ph.curApp !== 'bus' || Ph.appEl !== app) { clearInterval(app._busTimer); app._busTimer = null; return; }
      render();
    }, 1000);
  };

  // ============ 相机 ============
  Ph.app_camera = function (body, app) {
    var self = this;
    body.innerHTML = '<div class="cam-view" id="camView"><span style="color:var(--sub);font-size:13px">点下方按钮拍照</span></div><div class="prow"><button class="pbtn grow" id="camShot" style="padding:12px">📷 拍一张</button><button class="pbtn ghost" id="camAlbum">相册 (' + (st().album ? st().album.length : 0) + ')</button></div><div class="pcard" style="margin-top:10px"><small>拍下的照片会存进「相册」。海边的夕阳、方岛之眼的夜景、后院泳池、廿七打盹……都值得拍一张。</small></div>';
    body.querySelector('#camAlbum').addEventListener('click', function (e) { e.stopPropagation(); self.openApp('album'); });
    body.querySelector('#camShot').addEventListener('click', function (e) {
      e.stopPropagation();
      var url = XF.game.takePhoto ? XF.game.takePhoto() : null;
      if (url) {
        body.querySelector('#camView').innerHTML = '<img src="' + url + '">';
        if (XF.audio && XF.audio.ready) XF.audio.sfx('camera');
        if (XF.ui.hud) XF.ui.hud.toast('已存入相册');
        body.querySelector('#camAlbum').textContent = '相册 (' + st().album.length + ')';
      } else { body.querySelector('#camView').innerHTML = '<span style="color:var(--sub);font-size:13px">取景失败，稍后再试</span>'; }
    });
  };

  // ============ 相册 ============
  Ph.app_album = function (body) {
    var album = st().album || [];
    if (!album.length) { body.innerHTML = '<div class="pcard"><h4>相册还是空的</h4><small>去「相机」拍第一张照片吧，或者在路上按 F 键随手拍。</small></div>'; return; }
    var grid = el('div', 'album-grid');
    album.slice().reverse().forEach(function (p) {
      var d = el('div', 'ph', '<img src="' + p.url + '">'); d.title = p.title || '方岛照片';
      d.addEventListener('click', function () {
        body.innerHTML = '<div class="cam-view"><img src="' + p.url + '"></div><div style="font-size:13px;color:var(--sub);text-align:center">' + (p.title || '方岛') + ' · ' + (p.date || '') + '</div>';
      });
      grid.appendChild(d);
    });
    body.appendChild(grid);
  };

  // ============ 钱包 ============
  Ph.app_wallet = function (body) {
    var G = XF.game;
    var html = '<div class="pcard" style="background:linear-gradient(135deg,rgba(255,210,63,.22),rgba(255,138,60,.14))"><small>方币余额</small><h4 style="font-size:30px;color:var(--gold);margin:4px 0">' + G.state.money + ' <span style="font-size:14px">方币</span></h4><small>来了就是方岛方 · 方岛一卡通</small></div>';
    html += '<div class="pcard"><h4>最近收支</h4>';
    var led = (G.state.ledger || []).slice(-10).reverse();
    if (!led.length) html += '<small>还没有记录。</small>';
    led.forEach(function (r) { html += '<div class="prow"><div class="grow" style="font-size:13px">' + r.note + '</div><b style="color:' + (r.delta > 0 ? '#6fe3a8' : '#ffb0a0') + '">' + (r.delta > 0 ? '+' : '') + r.delta + '</b></div>'; });
    html += '</div><div class="pcard"><h4>赚钱的路子</h4><small>比多饭洗碗（12 方币/次）、码头搬鱼筐（15 方币/次）、便利店看店（10 方币/次）。每天还有零花钱自动到账。</small></div>';
    body.innerHTML = html;
  };

  // ============ 课表 ============
  Ph.app_schedule = function (body) {
    var days = ['周一', '周二', '周三', '周四', '周五'];
    var subjects = [['语文', '数学', '英语', '课间操', '科学', '体育'], ['数学', '语文', '英语', '课间操', '编程', '美术'], ['语文', '英语', '数学', '课间操', '音乐', '科学'], ['数学', '语文', '英语', '课间操', '体育', '编程'], ['语文', '数学', '科学', '课间操', '美术', '班会']];
    var html = '<div class="pcard"><h4>五年级（2）班 · 课程表</h4><small>班主任：林老师 · 上学时间 8:00 前到校</small></div>';
    days.forEach(function (d, i) {
      html += '<div class="pcard"><h4>' + d + '</h4><small style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">';
      subjects[i].forEach(function (s, k) { html += '<span class="tag" style="background:rgba(34,211,240,.1)">' + (k < 4 ? '上午' : '下午') + ' ' + s + '</span>'; });
      html += '</small></div>';
    });
    body.innerHTML = html;
  };

  // ============ 音乐 ============
  Ph.app_music = function (body) {
    var moods = [['explore', '方岛漫步', '白天的方岛，风声与轻快的节拍'], ['night', '夜色方岛', '慢下来的旋律，霓虹和星光'], ['rain', '雨后栖霞', '淅淅沥沥的午后'], ['title', '来了就是方岛方', '主菜单主题曲']];
    var html = '<div class="pcard"><h4>方岛电台</h4><small>全部由 WebAudio 实时合成 · 当前：' + XF.audio.mood + '</small></div>';
    moods.forEach(function (m) {
      html += '<div class="pcard"><h4>' + m[1] + '</h4><small>' + m[2] + '</small><div class="prow"><div class="grow"></div><button class="pbtn small" data-mood="' + m[0] + '">播放</button></div></div>';
    });
    body.innerHTML = html;
    body.querySelectorAll('[data-mood]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); XF.audio.setMood(b.getAttribute('data-mood')); if (XF.ui.hud) XF.ui.hud.toast('正在播放：方岛电台'); });
    });
  };

  // ============ 天气 ============
  Ph.app_weather = function (body) {
    var C = XF.clock;
    var wm = { sunny: '晴', cloudy: '多云', rain: '小雨', storm: '雷阵雨', fog: '雾' };
    var temp = C.weather === 'sunny' ? 29 : C.weather === 'cloudy' ? 26 : 23;
    var html = '<div class="pcard" style="background:linear-gradient(135deg,rgba(98,200,255,.25),rgba(58,123,213,.18))"><small>方岛 · 今日天气</small><h4 style="font-size:26px;margin:6px 0">' + (wm[C.weather] || '晴') + ' · ' + temp + '°C</h4><small>体感舒适，海风 3 级。' + (C.weather === 'rain' ? '出门记得带伞。' : C.weather === 'storm' ? '雷雨天气，尽量待在室内。' : '适合出门逛逛。') + '</small></div>';
    html += '<div class="pcard"><h4>未来三天</h4><small>明天：多云转晴 28°C<br>后天：晴 30°C<br>大后天：阵雨 24°C</small></div>';
    html += '<div class="pcard"><h4>方岛气候小贴士</h4><small>方岛四面环海，傍晚海风转凉。方岛之眼 315 米观景层风大，记得带件外套。</small></div>';
    body.innerHTML = html;
  };

  // ============ 备忘录 ============
  Ph.app_notes = function (body) {
    var G = XF.game;
    if (!G.state.notes) G.state.notes = [{ t: '搬家第一天', c: '今天从天空王国搬到了方岛。栖霞社区 17 号，后院有泳池，还有一棵好大的榕树。' }, { t: '待办', c: '① 熟悉社区 ② 去珊瑚湾站坐环岛线 ③ 找方方玩' }];
    function render() {
      var html = '<div class="prow" style="margin-top:0;margin-bottom:10px"><input id="ntTitle" placeholder="标题" style="flex:1;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:10px;color:#fff;padding:8px;font-family:var(--font)"><button class="pbtn" id="ntAdd">新建</button></div>';
      G.state.notes.forEach(function (n, i) { html += '<div class="pcard"><h4>' + n.t + '</h4><small>' + n.c + '</small></div>'; });
      body.innerHTML = html;
      var ti = body.querySelector('#ntTitle');
      ti.addEventListener('keydown', function (e) { e.stopPropagation(); });
      body.querySelector('#ntAdd').addEventListener('click', function (e) {
        e.stopPropagation();
        var t = ti.value.trim(); if (!t) t = '新备忘';
        G.state.notes.unshift({ t: t, c: '（空）' }); render();
      });
    }
    render();
  };

  // ============ 方岛冲浪（浏览器） ============
  Ph.app_browser = function (body) {
    var pages = [['方岛之眼开放夜间专场', '方岛文旅：即日起，方岛之眼观光层延长开放至 22:00，俯瞰全岛夜景。'], ['环岛线增设碧波湾站夜市专列', '方岛交通：周末晚间加开两班倒挂式磁悬浮，方便市民去轨道食堂吃海藻煎饼。'], ['方岛学院编程课报名开始', '方岛学院：新一期 CW Script 兴趣班开始报名，名额有限。'], ['海滨公园风筝节预告', '海滨公园：本月底举办沙滩风筝节，欢迎全家参加。']];
    var html = '<div class="pcard"><h4>方岛网 · 首页</h4><small>fangdao.fang</small></div>';
    pages.forEach(function (p) { html += '<div class="pcard"><h4>' + p[0] + '</h4><small>' + p[1] + '</small></div>'; });
    body.innerHTML = html;
  };

  // ============ 应用商店 ============
  Ph.app_store = function (body, app) {
    var self = this;
    function render() {
      var ps = pstate();
      body.innerHTML = '<div class="pcard"><h4>方岛应用商店</h4><small>存储空间充足 · 已安装 ' + ps.installed.length + ' 个应用</small></div>';
      var list = el('div', 'plist');
      Object.keys(APPS).forEach(function (k) {
        var a = APPS[k]; if (a.pre) return;
        var installed = ps.installed.indexOf(k) >= 0;
        var it = el('div', 'pitem store-app');
        it.innerHTML = '<div class="ic" style="background:' + a.bg + '">' + a.ic + '</div><div class="pi-main"><b>' + a.name + '</b><small>' + (a.desc || '') + '</small><div class="progress" style="display:none"><i></i></div></div><button class="pbtn small' + (installed ? ' ghost' : '') + '">' + (installed ? '打开' : '下载') + '</button>';
        var bar = it.querySelector('.progress'), fill = bar.querySelector('i'), btn = it.querySelector('button');
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          if (installed) { self.openApp(k); return; }
          if (btn.dataset.busy) return; btn.dataset.busy = '1'; btn.textContent = '下载中';
          bar.style.display = 'block'; var p = 0;
          var t = setInterval(function () {
            p += 0.12 + Math.random() * 0.15; fill.style.width = Math.min(100, p * 100) + '%';
            if (p >= 1) {
              clearInterval(t); ps.installed.push(k);
              btn.dataset.busy = ''; btn.textContent = '打开'; btn.className = 'pbtn small ghost';
              if (XF.audio && XF.audio.ready) XF.audio.sfx('ok');
              if (XF.ui.hud) XF.ui.hud.toast('已安装：<b>' + a.name + '</b>');
              self.renderHome(); render();
            }
          }, 140);
        });
        list.appendChild(it);
      });
      body.appendChild(list);
    }
    render();
  };

  // ============ 手机设置 ============
  Ph.app_settings = function (body) {
    var ps = pstate(), self = this;
    var cur = Ph.wpIndex(ps.theme || 0);
    var html = '<div class="pcard"><h4>壁纸 · Nexus OS 26 壁纸库</h4><small style="display:block;margin-bottom:8px">当前：' + Ph.WALLPAPERS[cur].name + ' · 与屋内电脑同一套真壁纸</small><div class="prow" style="flex-wrap:wrap;gap:8px">';
    Ph.WALLPAPERS.forEach(function (w, i) {
      html += '<div class="theme-dot photo' + (cur === i ? ' on' : '') + '" data-th="' + i + '" style="background-image:url(\'' + w.url + '\')" title="' + w.name + '"></div>';
    });
    html += '</div></div><div class="pcard"><h4>Nexus OS 26 Mobile</h4><small>版本 26.7 · 设备：方芯 Z50 · 电池 86% · 方岛电信 5G</small></div><div class="pcard"><h4>存储</h4><small>已用 ' + (2 + (ps.installed.length - 14) * 0.3).toFixed(1) + ' GB / 128 GB</small></div>';
    body.innerHTML = html;
    body.querySelectorAll('[data-th]').forEach(function (d) {
      d.addEventListener('click', function (e) { e.stopPropagation(); ps.theme = parseInt(d.getAttribute('data-th'), 10); XF.game.saveSettings(); self.close(); self.openPhone(); self.openApp('settings'); });
    });
  };

  // ============ 时钟 ============
  Ph.app_clock = function (body) {
    var C = XF.clock, self = this;
    body.innerHTML = '<div class="pcard" style="text-align:center;padding:22px 12px"><small>' + C.dateStr() + '</small><h4 style="font-size:44px;margin:10px 0;font-variant-numeric:tabular-nums">' + C.timeStr() + '</h4><small>' + C.weatherName() + ' · 方岛时间</small></div><div class="pcard"><h4>今日提示</h4><small>' + (C.weekEvent ? C.weekEvent() : '') + '</small></div><div class="pcard"><h4>时间与天气</h4><small>HUD 上的时钟/天气/方币已收进手机：时间看状态栏与桌面小组件，方币在「钱包」，天气在「天气」App。</small><div class="prow" style="margin-top:8px"><button class="pbtn grow" id="phTimewheel">调整时间 / 时间加速</button></div></div>';
    var tw = body.querySelector('#phTimewheel');
    if (tw) tw.addEventListener('click', function (e) { e.stopPropagation(); if (XF.ui.timewheel) { self.close(); XF.ui.timewheel.open(); } });
  };

  // ============ 计算器 ============
  Ph.app_calculator = function (body) {
    var expr = '0';
    function render() {
      body.innerHTML = '<div class="calc-screen" id="calcScr">' + expr + '</div><div class="calc-grid">' + ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '='].map(function (k) { return '<button data-k="' + k + '" class="' + ('÷×-+'.indexOf(k) >= 0 && k !== '⌫' ? 'op' : '') + (k === '=' ? ' eq' : '') + '">' + k + '</button>'; }).join('') + '</div>';
      body.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          var k = b.getAttribute('data-k');
          if (k === 'C') expr = '0';
          else if (k === '⌫') expr = expr.length > 1 ? expr.slice(0, -1) : '0';
          else if (k === '=') {
            try { var e2 = expr.replace(/÷/g, '/').replace(/×/g, '*'); if (!/^[0-9+\-*/(). ]+$/.test(e2)) throw 0; var v = Function('"use strict";return (' + e2 + ')')(); expr = String(Math.round(v * 1e10) / 1e10); }
            catch (err) { expr = '错误'; }
          } else if (k === '(' || k === ')') { expr = (expr === '0' ? '' : expr) + k; }
          else if ('÷×-+.'.indexOf(k) >= 0) { expr = (expr === '0' && k !== '.' ? '' : (expr === '错误' ? '' : expr)) + k; }
          else { expr = (expr === '0' || expr === '错误') ? k : expr + k; }
          render();
        });
      });
    }
    render();
  };

  // ============ 文件 ============
  Ph.app_files = function (body) {
    var files = [['📄 转学证明.txt', '学生姓名：刘小方。原学校：天空王国第一小学。转入学校：方岛学院小学部五年级（2）班。'], ['🖼 方岛地图.png', '（一张从网上下载的方岛地图，标注了环岛线各站与主要地标——在「地图」应用里可以看真地图。）'], ['📄 装机清单.txt', 'CPU: F21-1635 / 散热器: 风冷四热管 / 显卡: 方芯 RX-680 / 内存: 16G / 硬盘: 1TB 固态 / 显示器: 27 寸 2K'], ['📄 秘密基地守则.txt', '第一条：秘密基地的事，不能告诉大人。第二条：方佳的漫画随便看，但要放回原位。第三条：楼梯下的小门要轻轻关。']];
    var html = '<div class="pcard"><h4>手机存储 / 文件</h4><small>' + files.length + ' 个文件</small></div>';
    files.forEach(function (f, i) { html += '<div class="pcard" data-f="' + i + '" style="cursor:pointer"><h4>' + f[0] + '</h4><small>' + f[1].slice(0, 26) + '…</small></div>'; });
    body.innerHTML = html;
    body.querySelectorAll('[data-f]').forEach(function (c) {
      c.addEventListener('click', function (e) { e.stopPropagation(); var f = files[parseInt(c.getAttribute('data-f'), 10)]; body.innerHTML = '<div class="pcard"><h4>' + f[0] + '</h4><small style="color:var(--text);font-size:13px;line-height:1.7">' + f[1] + '</small></div>'; });
    });
  };

  // ============ 游戏中心（与电脑端同一批小游戏） ============
  Ph.app_games = function (body) {
    var GAMES = [
      ['match', '消消方', '三消小游戏', { target: 450, moves: 12 }, 'linear-gradient(140deg,#22c8ef,#3d7fd4)'],
      ['whack', '打小方', '手快有奖', { dur: 14, need: 8 }, 'linear-gradient(140deg,#ff8a5a,#e0507a)'],
      ['memory', '记忆闪烁', '记住亮起的顺序', { length: 4 }, 'linear-gradient(140deg,#9a7cff,#6246d8)'],
      ['order', '数字顺序', '从 1 按顺序点', { n: 9 }, 'linear-gradient(140deg,#5fd8a0,#2a9a68)'],
      ['timing', '时机把握', '看准再按空格', { rounds: 3, need: 2 }, 'linear-gradient(140deg,#ffcf4a,#e88a2a)']
    ];
    var g = XF.game; if (!g.state.os2) g.state.os2 = { best: {} };
    body.innerHTML = '';
    GAMES.forEach(function (gm) {
      var c = el('div', 'ph-gcard'); c.style.background = gm[4];
      c.innerHTML = '<b>' + gm[1] + '</b><small>' + gm[2] + ' · 最高分 ' + (g.state.os2.best[gm[0]] || 0) + '</small><button>开始玩</button>';
      c.querySelector('button').addEventListener('click', function (e) {
        e.stopPropagation();
        XF.ui.minigames.run(gm[0], gm[3], function (ok, score) {
          var sc = Math.max(0, Math.floor(score || 0)); if (sc > (g.state.os2.best[gm[0]] || 0)) g.state.os2.best[gm[0]] = sc;
          if (XF.ui.hud) XF.ui.hud.toast(ok ? gm[1] + ' 胜利！得分 ' + sc : gm[1] + ' 失败，再来一局');
          if (ok && g.addMoney) g.addMoney(Math.max(2, Math.floor(sc / 10)), '小游戏奖励');
          Ph.openApp('games');
        });
      });
      body.appendChild(c);
    });
  };

  // ============ 方哩方哩（手机端） ============
  Ph.app_fml = function (body, app) {
    var VIDS = [
      ['后院出门就是海！搬进栖霞 17 号的第一天', '小方工作室', '12.8万', 'linear-gradient(135deg,#ff86bd,#7ab8ff)', '栖霞社区 17 号'],
      ['方岛之眼夜间专场：318 米看全岛夜景', '方岛文旅', '8.6万', 'linear-gradient(135deg,#3a4a8e,#8a6cff)', '方岛之眼'],
      ['用 Copper 写的小游戏：方块跳跳乐', '方方拆装屋', '5.2万', 'linear-gradient(135deg,#5fd8a0,#2a9a8a)', 'CW Script'],
      ['方岛电台 · 夜色方岛（循环）', '方岛电台', '21.4万', 'linear-gradient(135deg,#5a5ad8,#b06cff)', '夜色方岛'],
      ['栖霞海滩捡贝壳 · 退潮后的宝藏', '小方工作室', '6.1万', 'linear-gradient(135deg,#ffd27a,#5ab8e8)', '栖霞海滩'],
      ['来了就是方岛方 · 主题曲', '方岛电台', '16.7万', 'linear-gradient(135deg,#ff8a6a,#ffc27a)', '来了就是方岛方']
    ];
    function list() {
      var h = '<div class="pcard" style="background:linear-gradient(120deg,rgba(255,134,189,.25),rgba(255,154,200,.14))"><h4>方哩方哩</h4><small>推荐 · 生活 · 游戏 · 音乐</small></div><div class="ph-fml-grid">';
      VIDS.forEach(function (v, i) { h += '<div class="ph-fml-card" data-v="' + i + '"><div class="th" style="background:' + v[3] + '">' + v[4] + '</div><div class="tb">' + v[0] + '<small>' + v[1] + ' · ' + v[2] + ' 赞</small></div></div>'; });
      body.innerHTML = h + '</div>';
      body.querySelectorAll('[data-v]').forEach(function (c) { c.addEventListener('click', function (e) { e.stopPropagation(); play(VIDS[parseInt(c.getAttribute('data-v'), 10)]); }); });
    }
    function play(v) {
      var playing = true, p = 0, dmk = ['来了来了！', '小方好可爱', '这海也太蓝了吧', '方哩方哩干杯', '一键三连', '打卡'];
      body.innerHTML = '<div class="ph-screen-mini" id="phScr" style="background:' + v[3] + '"><span>' + v[4] + '</span></div><div class="pcard"><h4>' + v[0] + '</h4><small>' + v[1] + ' · ' + v[2] + ' 赞</small><div class="prow"><button class="pbtn small ghost" id="phFmlBack">‹ 返回</button><div class="grow" style="height:6px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden"><i id="phFmlBar" style="display:block;height:100%;width:0;background:#ff8fb8"></i></div><button class="pbtn small" id="phFmlPlay">暂停</button></div></div><div class="pcard"><div class="prow" style="margin-top:0"><input id="phFmlDmk" placeholder="发一条弹幕…" style="flex:1;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);border-radius:10px;color:#fff;padding:7px;font-family:var(--font)"><button class="pbtn small" id="phFmlSend">发送</button></div></div>';
      var bar = body.querySelector('#phFmlBar'), pb = body.querySelector('#phFmlPlay'), scr = body.querySelector('#phScr');
      var tm = setInterval(function () { if (Ph.curApp !== 'fml') { clearInterval(tm); return; } if (!playing) return; p += 0.01; if (p > 1) p = 0; bar.style.width = (p * 100) + '%'; }, 250);
      var dm = setInterval(function () { if (Ph.curApp !== 'fml') { clearInterval(dm); return; } if (!playing || !scr) return; var d = el('div', 'os-dmk', dmk[Math.floor(Math.random() * dmk.length)]); d.style.top = (68 + Math.random() * 58) + 'px'; d.style.animationDuration = (4.5 + Math.random() * 2) + 's'; scr.appendChild(d); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 7000); }, 1100);
      function send() { var inp = body.querySelector('#phFmlDmk'); var t = inp.value.trim(); if (!t) return; inp.value = ''; var d = el('div', 'os-dmk', t); d.style.top = (68 + Math.random() * 58) + 'px'; d.style.animationDuration = '5s'; scr.appendChild(d); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 5200); }
      body.querySelector('#phFmlBack').addEventListener('click', function (e) { e.stopPropagation(); clearInterval(tm); clearInterval(dm); list(); });
      pb.addEventListener('click', function (e) { e.stopPropagation(); playing = !playing; pb.textContent = playing ? '暂停' : '播放'; });
      body.querySelector('#phFmlSend').addEventListener('click', function (e) { e.stopPropagation(); send(); });
      var inp2 = body.querySelector('#phFmlDmk'); inp2.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') send(); });
    }
    list();
  };

  // ============ 方一（二手闲置 / 同城） ============
  Ph.app_fyi = function (body, app) {
    var ps = pstate(), self = this;
    var DEF = [
      { t: '九成新山地车 · 26 寸', p: 180, s: '阿强', d: '栖霞社区', ic: '🚲', n: '骑了半年，链条刚上过油，送车锁。', tag: '自提' },
      { t: '方岛学院 · 高等数学笔记（手写）', p: 25, s: '小雨', d: '学城', ic: '📒', n: '期末 92 分，重点都画了。', tag: '包邮' },
      { t: '海钓竿 + 轮子一套', p: 120, s: '老陈', d: '渔人码头', ic: '🎣', n: '用了两次，海边自提，可以教绑钩。', tag: '自提' },
      { t: '小方同款渔夫帽', p: 18, s: '阿婆', d: '老城区', ic: '🧢', n: '全新，买大了。', tag: '面交' },
      { t: 'Switch 游戏卡 · 方块跳跳乐', p: 95, s: '方方', d: '数码港', ic: '🎮', n: '通关了，卡带完好。', tag: '包邮' },
      { t: '多肉盆栽（三盆）', p: 30, s: '青禾', d: '青禾花店', ic: '🪴', n: '好养活，带盆。', tag: '自提' },
      { t: '考研英语真题 2020–2025', p: 40, s: '阿明', d: '学院站', ic: '📚', n: '有少量笔记，不影响使用。', tag: '包邮' },
      { t: '机械键盘 · 青轴', p: 140, s: '阿杰', d: '数码港', ic: '⌨️', n: '手感很好，就是有点吵，换了静音轴。', tag: '面交' },
      { t: '海边冲浪板 7 尺', p: 260, s: '浪人', d: '东滩', ic: '🏄', n: '板面有点划痕，打过蜡，适合新手。', tag: '自提' },
      { t: '方岛之眼夜场票 ×2', p: 60, s: '小鹿', d: '方岛之眼', ic: '🎡', n: '周六晚的票，去不了了。', tag: '电子票' }
    ];
    if (!ps.fyi || !ps.fyi.length) ps.fyi = DEF.slice();
    var tab = 'near';
    function render() {
      var h = '<div class="pcard" style="background:linear-gradient(120deg,rgba(255,210,60,.22),rgba(255,180,40,.12))"><h4>方一 · 闲置换闲</h4><small>附近 ' + ps.fyi.length + ' 件闲置 · 同城面交更放心</small><div class="prow" style="margin-top:8px"><button class="pbtn small' + (tab === 'near' ? '' : ' ghost') + '" data-tab="near">附近</button><button class="pbtn small' + (tab === 'pub' ? '' : ' ghost') + '" data-tab="pub">发布</button><button class="pbtn small' + (tab === 'mine' ? '' : ' ghost') + '" data-tab="mine">我的</button></div></div>';
      if (tab === 'pub') {
        h += '<div class="pcard"><h4>发布闲置</h4><small>写个标题和价格，同城的人就能看到（会存进手机）</small><div class="prow" style="margin-top:8px;flex-direction:column;align-items:stretch;gap:8px"><input id="fyiT" placeholder="宝贝标题，比如：九成新台灯" style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:10px;color:#fff;padding:8px;font-family:var(--font)"><input id="fyiP" placeholder="价格（方币）" inputmode="numeric" style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:10px;color:#fff;padding:8px;font-family:var(--font)"><input id="fyiD" placeholder="描述（可选）" style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:10px;color:#fff;padding:8px;font-family:var(--font)"><button class="pbtn" id="fyiPub">发布</button></div></div>';
      } else {
        h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:2px 0 8px">';
        ps.fyi.forEach(function (it, i) {
          if (tab === 'mine' && it.s !== '我') return;
          h += '<div class="pcard" data-it="' + i + '" style="margin:0;padding:8px;cursor:pointer"><div style="font-size:34px;text-align:center;line-height:1.2">' + (it.ic || '📦') + '</div><div style="font-size:12px;line-height:1.35;height:34px;overflow:hidden;margin-top:4px">' + it.t + '</div><div style="color:#ffd76a;font-weight:700;font-size:15px;margin-top:2px">¥' + it.p + '</div><small style="font-size:10px;color:#9fb4c2">' + (it.sold ? '已拍下' : it.s + ' · ' + it.d) + '</small></div>';
        });
        h += '</div>';
      }
      body.innerHTML = h;
      body.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); tab = b.getAttribute('data-tab'); render(); }); });
      body.querySelectorAll('[data-it]').forEach(function (c) {
        c.addEventListener('click', function (e) { e.stopPropagation(); var it = ps.fyi[parseInt(c.getAttribute('data-it'), 10)]; if (it) detail(it); });
      });
      var pb = body.querySelector('#fyiPub');
      if (pb) pb.addEventListener('click', function (e) {
        e.stopPropagation();
        var t = body.querySelector('#fyiT').value.trim(), p = parseInt(body.querySelector('#fyiP').value, 10), d = body.querySelector('#fyiD').value.trim();
        if (!t) { if (XF.ui.hud) XF.ui.hud.toast('先写个标题吧'); return; }
        if (!(p > 0)) { if (XF.ui.hud) XF.ui.hud.toast('价格要大于 0'); return; }
        ps.fyi.unshift({ t: t, p: p, s: '我', d: '方岛', ic: '📦', n: d || '闲置转让，同城自提。', tag: '面交' });
        if (XF.game.saveSettings) XF.game.saveSettings();
        tab = 'near'; render();
        if (XF.ui.hud) XF.ui.hud.toast('已发布到方一 · 等有缘人');
      });
    }
    function detail(it) {
      body.innerHTML = '<div class="pcard" style="text-align:center;padding:18px 10px"><div style="font-size:64px">' + (it.ic || '📦') + '</div><h4 style="margin:8px 0 2px">' + it.t + '</h4><div style="font-size:22px;color:#ffd76a;font-weight:800">¥' + it.p + '</div><small>' + it.s + ' · ' + it.d + ' · ' + it.tag + '</small></div><div class="pcard"><h4>描述</h4><small>' + it.n + '</small></div><div class="prow"><button class="pbtn small ghost" id="fyiBack">‹ 返回</button><button class="pbtn grow" id="fyiBuy">' + (it.sold ? '已拍下' : '拍下 · 面交') + '</button></div>';
      body.querySelector('#fyiBack').addEventListener('click', function (e) { e.stopPropagation(); render(); });
      var b = body.querySelector('#fyiBuy');
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (it.sold) { if (XF.ui.hud) XF.ui.hud.toast('这件已经卖掉啦'); return; }
        if (it.s === '我') { if (XF.ui.hud) XF.ui.hud.toast('这是你自己发布的呀'); return; }
        if (!XF.game.spend(it.p)) { if (XF.ui.hud) XF.ui.hud.toast('方币不够，先去打点工吧'); return; }
        it.sold = true;
        ps.installed = ps.installed; // 保持结构
        if (XF.game.saveSettings) XF.game.saveSettings();
        if (XF.audio && XF.audio.ready) XF.audio.sfx('coin');
        if (XF.ui.hud) XF.ui.hud.toast('已拍下「' + it.t + '」 · 约好在 <b>' + it.d + '</b> 面交');
        render();
        setTimeout(function () { if (self.open && self.curApp === 'fyi') detail(it); }, 300);
      });
    }
    render();
  };

  // 状态栏 & 外部触发
  Ph.update = function (dt) { };
  Ph.addUnread = function (cid) { var ps = pstate(); ps.unread[cid] = (ps.unread[cid] || 0) + 1; if (this.open) this.renderHome(); if (XF.ui.hud) XF.ui.hud.toast('方聊有新消息：<b>' + ((XF.data.npc.chat[cid] || {}).name || cid) + '</b>'); if (XF.audio && XF.audio.ready) XF.audio.sfx('chime'); };
})();
