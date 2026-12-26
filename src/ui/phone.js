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
    fyi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 12.3l-8.3 8.3a2 2 0 0 1-2.8 0L3 14.1V3h11.1l6.5 6.5a2 2 0 0 1 0 2.8z"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/></svg>',
    novel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.2C10.4 4.8 7.9 4.3 4 4.6v14.6c3.9-.3 6.4.2 8 1.6 1.6-1.4 4.1-1.9 8-1.6V4.6c-3.9-.3-6.4.2-8 1.6z"/><path d="M12 6.2v14.6"/></svg>',
    focus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.6 1.8"/><path d="M9 2.5h6"/></svg>'
  };
  XF.ui.phoneIcons = IC;

  /* R77：应用命名与屋里电脑 Nexus OS 对齐（系统设置 / 文件管理 / 天气预报 / 速记本 / 世界时钟 / 浏览器 / 小说阅读器），
     图标全部改成浅色糖果块（零蓝紫），笔画用暖棕 */
  var APPS = {
    phone: { name: '电话', ic: IC.phone, bg: 'linear-gradient(135deg,#e3f0d2,#c3dda8)', pre: true },
    sms: { name: '短信', ic: IC.sms, bg: 'linear-gradient(135deg,#ffe8cc,#f8cfa4)', pre: true },
    contacts: { name: '联系人', ic: IC.contacts, bg: 'linear-gradient(135deg,#fbe3cf,#eec9a8)', pre: true },
    chat: { name: '方聊', ic: IC.chat, bg: 'linear-gradient(135deg,#dff0cf,#b9dc9e)', pre: true, dock: true },
    map: { name: '地图', ic: IC.map, bg: 'linear-gradient(135deg,#f2ecd2,#ddd0a4)', pre: true, dock: true },
    camera: { name: '相机', ic: IC.camera, bg: 'linear-gradient(135deg,#f3e5d4,#ddc4a8)', pre: true, dock: true },
    store: { name: '应用商城', ic: IC.store, bg: 'linear-gradient(135deg,#ffe3b8,#f4b97c)', pre: true, dock: true },
    delivery: { name: '外卖', ic: IC.delivery, bg: 'linear-gradient(135deg,#fff0b8,#f7cf74)', pre: true },
    taxi: { name: '飞驰出行', ic: IC.taxi, bg: 'linear-gradient(135deg,#ffe79a,#f0bb52)', pre: true, compact: '出行' },
    metro: { name: '方岛空铁', ic: IC.metro, bg: 'linear-gradient(135deg,#f4e3c6,#dfbe90)', pre: true, compact: '空铁' },
    bus: { name: '方岛公交', ic: IC.bus, bg: 'linear-gradient(135deg,#e2efcd,#b7d294)', pre: true, compact: '公交' },
    album: { name: '相册', ic: IC.album, bg: 'linear-gradient(135deg,#ffe0d2,#f2b49b)', pre: true },
    wallet: { name: '钱包', ic: IC.wallet, bg: 'linear-gradient(135deg,#ffedb3,#e9c46e)', pre: true },
    schedule: { name: '课表', ic: IC.schedule, bg: 'linear-gradient(135deg,#e2efcd,#b7d294)', pre: true },
    music: { name: '小方音乐', ic: IC.music, bg: 'linear-gradient(135deg,#ffdccd,#efab8f)', pre: true },
    weather: { name: '天气预报', ic: IC.weather, bg: 'linear-gradient(135deg,#ffeec2,#f3cd82)', pre: true },
    notes: { name: '速记本', ic: IC.notes, bg: 'linear-gradient(135deg,#fff3bd,#e9d077)', pre: true },
    browser: { name: '浏览器', ic: IC.browser, bg: 'linear-gradient(135deg,#edf0cf,#cfd69a)', pre: true },
    settings: { name: '系统设置', ic: IC.settings, bg: 'linear-gradient(135deg,#efe9dd,#d4c9b6)', pre: true },
    clock: { name: '世界时钟', ic: IC.clock, bg: 'linear-gradient(135deg,#f4e6cf,#dcc2a0)', pre: true },
    novel: { name: '小说阅读器', ic: IC.novel, bg: 'linear-gradient(135deg,#f7e8d2,#e2c39c)', pre: true },
    fml: { name: '方哩方哩', ic: IC.fml, bg: 'linear-gradient(140deg,#ffd3d9,#f6a0ad)', pre: true, dock: true, compact: '方哩' },
    fyi: { name: '方一', ic: IC.fyi, bg: 'linear-gradient(140deg,#ffeb9e,#f2c24c)', pre: true, compact: '方一', desc: '二手闲置 · 同城面交 · 海鲜直送' },
    games: { name: '游戏中心', ic: IC.game, bg: 'linear-gradient(140deg,#ffd8b0,#f2ac84)', pre: true, dock: true, compact: '游戏' },
    calculator: { name: '计算器', ic: IC.calculator, bg: 'linear-gradient(135deg,#f0e9db,#d3c6b1)', pre: true },
    files: { name: '文件管理', ic: IC.files, bg: 'linear-gradient(135deg,#f2ead6,#d8c9a8)', pre: true },
    focus: { name: '番茄钟', ic: IC.focus, bg: 'linear-gradient(135deg,#ffe4d2,#f0b492)', pre: false, desc: '25 分钟专注 · 和电脑上的专注时刻同一套' }
  };
  XF.ui.phoneApps = APPS;

  var Ph = { open: false, wrap: null, appEl: null, curApp: null, chatWith: null, calcExpr: '0', _acc: 0 };
  XF.ui.phone = Ph;

  // 手机壁纸：与屋内电脑 Nexus OS 26 同一套壁纸库；R77 全部改为浅色暖调（零蓝紫）
  Ph.WALLPAPERS = [
    { name: '奶油', css: 'linear-gradient(168deg,#fffaf2 0%,#fdf0dc 52%,#f8ddbd 100%)' },
    { name: '暖沙', css: 'linear-gradient(165deg,#fdf4e4 0%,#f3dfc0 56%,#e8cba2 100%)' },
    { name: '麦浪', css: 'repeating-linear-gradient(108deg,rgba(255,255,255,.42) 0 2px,rgba(255,255,255,0) 2px 15px),linear-gradient(160deg,#fdf7dd 0%,#f7e7ae 55%,#ead07f 100%)' },
    { name: '蜜桃', css: 'linear-gradient(160deg,#fff3ec 0%,#ffdccc 54%,#f7bda6 100%)' },
    { name: '薄雾', css: 'linear-gradient(165deg,#fbf8f2 0%,#efe8dd 58%,#dfd4c4 100%)' },
    { name: '抹茶', css: 'linear-gradient(162deg,#f5f8ed 0%,#e1eacd 55%,#c6d6a9 100%)' },
    { name: '宣纸', css: 'repeating-linear-gradient(90deg,rgba(186,164,132,.10) 0 1px,rgba(186,164,132,0) 1px 9px),repeating-linear-gradient(0deg,rgba(186,164,132,.08) 0 1px,rgba(186,164,132,0) 1px 11px),linear-gradient(160deg,#fdf8ee,#f4ead9)' },
    { name: '晚风', css: 'linear-gradient(160deg,#fff7e8 0%,#ffe4c4 52%,#f6c79c 100%)' }
  ];
  Ph.wpIndex = function (i) { var n = Ph.WALLPAPERS.length; i = parseInt(i, 10) || 0; return ((i % n) + n) % n; };
  Ph.wpBg = function (i) {
    var w = Ph.WALLPAPERS[Ph.wpIndex(i)];
    return (w && w.css) || 'linear-gradient(170deg,#fff8ec,#f7dcbc)';
  };
  Ph.wpCss = function (i) {
    // 浅色壁纸 + 一层很轻的奶油光，让白色卡片和暖棕文字都读得清（不再是 R76 的深色压光）
    return 'radial-gradient(120% 62% at 84% 0%, rgba(255,255,255,.72) 0%, rgba(255,255,255,0) 62%), radial-gradient(86% 54% at 0% 100%, rgba(255,236,206,.42) 0%, rgba(255,236,206,0) 66%), ' + Ph.wpBg(i);
  };
  // R77：桌面天气和天气 App 共用同一套「游戏环境 → 体感」换算，避免一处实时一处写死
  Ph._envNow = function () {
    var C = XF.clock, P = XF.player;
    var season = C ? C.season() : 'summer';
    var base = { spring: 23, summer: 29, autumn: 24, winter: 14 }[season] || 24;
    // B8：天气过渡中取“实际主导天气”，避免显示滞后
    var wNow = C ? (C.weatherNow ? C.weatherNow() : C.weather) : 'sunny';
    var adj = { sunny: 1.6, cloudy: 0, rain: -2.4, storm: -3.2, fog: -1.2, snow: -7.5 }[wNow] || 0;
    var hour = C && C.hour ? C.hour() : 8;
    var temp = Math.round(base + adj + 4.6 * Math.sin((hour - 9) / 24 * Math.PI * 2));
    var icon = { sunny: '☀', cloudy: '⛅', rain: '🌧', storm: '⛈', fog: '🌫', snow: '🌨' }[wNow] || '☀';
    var name = { sunny: '晴', cloudy: '多云', rain: '小雨', storm: '雷阵雨', fog: '雾', snow: '小雪' }[wNow] || '晴';
    var place = '方岛';
    if (P && P.y > 150) place = '天空王国';
    else if (XF.world && XF.world.kangdao && XF.world.kangdao.contains && XF.world.kangdao.contains(P.x, P.z)) place = '康岛';
    var windLv = Math.max(0, Math.min(8, Math.round(((C && C.wind) || 0) * 6)));
    return { icon: icon, name: name, temp: temp, place: place, wind: windLv };
  };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function st() { return XF.game && XF.game.state; }
  var DEFAULT_CONTACTS = [
    { id: 'fangfang', name: '方方', num: '138-0000-0018', color: '#c98a5a', tag: '隔壁 18 号' },
    { id: 'mom', name: '妈妈', num: '138-0000-0001', color: '#d99aa8', tag: '家人' },
    { id: 'dad', name: '爸爸', num: '138-0000-0002', color: '#a98a62', tag: '家人' },
    { id: 'fangqi', name: '方琪', num: '138-0000-0017', color: '#dda078', tag: '妹妹' },
    { id: 'fangjia', name: '方佳', num: '138-0000-0019', color: '#8aa273', tag: '姐姐' },
    { id: 'lingyue', name: '玲阅', num: '138-0000-0020', color: '#c98484', tag: '同学' },
    { id: 'teacher', name: '林老师', num: '138-0000-0520', color: '#b08a5a', tag: '五（2）班班主任' },
    { id: 'delivery', name: '方岛外卖', num: '95188', color: '#e08a4e', tag: '配送通知' }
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
    // R75：手机不锁输入/不隐藏主角——打开手机时按 WASD 小方照样走路，相机继续第三人称跟随
    if (XF.input) { try { XF.input.releaseLock(); } catch (e) { } }
    document.body.classList.add('phone-open');
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    var self = this, ps = pstate();
    var wrap = el('div'); wrap.id = 'phoneWrap';
    wrap.innerHTML = [
      '<div class="ph-stage">',
      '  <div class="ph-arm"></div>',
      '  <div class="phone"><div class="notch"></div><div class="screen" style="--ph-wp:' + this.wpCss(ps.theme || 0) + '">',
      '    <div class="statusbar"><span id="phTime">08:00</span><span id="phBell" class="ph-bell" title="通知栏">' + IC.bell + '<i id="phBellDot"></i></span><div class="right"><span id="phSignal">▂▄▆█</span><span>5G</span><span id="phBattery">🔋 86%</span></div></div>',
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
    this.applyPrefs();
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

  // 手机打开时：只走计时（角色、相机完全交给 P.update，保证能边走边看手机）
  Ph.tick = function (dt) {
    if (!this.open) return;
    this._t = (this._t || 0) + dt;
    this._tickMedia && this._tickMedia(dt);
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
    this._leaveFs && this._leaveFs();
    if (this._stopMedia) this._stopMedia(true);
    var P = XF.player;
    if (P) {
      if (P.actor) P.actor.group.visible = true;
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
    var wNow0 = C ? (C.weatherNow ? C.weatherNow() : C.weather) : 'sunny';
    var wx = { sunny: '☀ 晴', cloudy: '⛅ 多云', rain: '🌧 雨', storm: '⛈ 雷雨', fog: '🌫 雾', snow: '🌨 雪' }[wNow0] || '☀ 晴';
    var env = Ph._envNow();
    var qq = XF.ui.hud && XF.ui.hud.quest;
    var task = qq && qq.title ? qq.title : '在方岛随便逛逛';
    var money = G && G.state ? G.state.money : 200;
    var wd = el('div', 'ph-widget');
    wd.innerHTML = [
      '<div class="pw-hello"><b>小方，' + greet + '</b><span>' + (C ? C.dateStr() : '') + '</span></div>',
      '<div class="pw-row"><span class="pw-pill">' + wx + ' ' + env.temp + '°</span><span class="pw-pill">' + env.place + '</span></div>',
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
      : ['按 M 打开方岛地图，点目的地自动规划最短路线', '按 F 用手机相机拍一张自拍', '按 Shift 可在跑步/走路间切换'];
    var tp = el('div', 'ph-tip');
    tp.innerHTML = '<b>小方提示</b><span>' + tips[Math.floor(Math.random() * tips.length)] + '</span>';
    home.appendChild(tp);
  };

  Ph.closeApp = function (silent) {
    var prev = this.curApp;
    if (this.appEl && this.appEl.parentNode) this.appEl.parentNode.removeChild(this.appEl);
    this.appEl = null; this.curApp = null; this.chatWith = null; this.smsWith = null;
    if (prev === 'focus' && this._focus && this._focus.timer) { clearInterval(this._focus.timer); this._focus.timer = null; }
    if (prev === 'music' && this._stopMedia) { try { this._stopMedia(true); } catch (e) { } }
    if (prev === 'fml') {
      if (this._leaveFs) { try { this._leaveFs(); } catch (e) { } }
      if (this._fmlMedia) { try { this._fmlMedia(false); } catch (e) { } }
    }
    if (this.wrap && !silent) { /* 回到桌面 */ }
    if (this.curApp !== 'music' && XF.audio && XF.audio.setMusicDuck && !(this.media && this.media.playing)) { try { XF.audio.setMusicDuck(false); } catch (e) { } }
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
    return { id: nm, name: nm, num: '138-0000-0000', color: '#c98a5a' };
  }
  Ph._avColor = function (name) { var map = { '方方': '#c98a5a', '妈妈': '#d99aa8', '爸爸': '#a98a62', '方琪': '#dda078', '方佳': '#8aa273', '玲阅': '#c98484', '林老师': '#b08a5a' }; return map[name] || '#c4814f'; };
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
      var sp = this._sp();
      if (this.open && this.wrap) {
        this._updateBell();
        if (sp.banner) this.showHeadsup(item);
        if (sp.notifSound && XF.audio && XF.audio.ready) XF.audio.sfx('notify');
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
    var unread = 0; list.forEach(function (n) { if (!n.read) unread++; });
    var html = '<div class="sh-head"><div class="sh-title"><b>通知中心</b><small>' + (unread ? unread + ' 条未读' : '全部已读') + '</small></div><div class="sh-tools"><button class="sh-clear" id="phNtClear">' + (unread ? '全部已读' : '清空') + '</button><button class="sh-close" id="phNtClose">✕</button></div></div><div class="sh-list">';
    if (!list.length) html += '<div class="sh-empty"><i>🔕</i><b>暂无通知</b><small>剧情消息、电话、乘车提醒都会出现在这里</small></div>';
    var lastLabel = '';
    list.forEach(function (n) {
      var label = n.read ? '更早' : '未读';
      if (label !== lastLabel) { html += '<div class="sh-group">' + label + '</div>'; lastLabel = label; }
      html += '<div class="sh-item' + (n.read ? '' : ' unread') + '" data-nid="' + n.id + '"><i>' + (n.icon || '🔔') + '</i><div class="sh-main"><b>' + n.title + '</b><small>' + n.body + '</small></div><time>' + n.time + '</time></div>';
    });
    html += '</div>';
    sh.innerHTML = html;
    sh.querySelector('#phNtClose').onclick = function (e) { e.stopPropagation(); self.closeNotifyShade(); };
    sh.querySelector('#phNtClear').onclick = function (e) {
      e.stopPropagation();
      if (unread) list.forEach(function (n) { n.read = true; });
      else { list.length = 0; }
      self.renderNotifyShade(); self._updateBell();
    };
    sh.querySelectorAll('[data-nid]').forEach(function (d) {
      d.onclick = function (e) { e.stopPropagation(); var id = d.getAttribute('data-nid'); var item = null; list.forEach(function (n) { if (n.id === id) item = n; }); self.closeNotifyShade(); self._notifTap(item); };
    });
    sh.onclick = function (e) { e.stopPropagation(); };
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
    this._ringTimer = setInterval(function () { if (pstate().call && pstate().call.state === 'incoming') { if (Ph._sp().ringSound && XF.audio && XF.audio.ready) XF.audio.sfx('chime'); } else clearInterval(Ph._ringTimer); }, 1700);
    clearTimeout(this._missT);
    this._missT = setTimeout(function () { var cc = pstate().call; if (cc && cc.state === 'incoming') Ph.endCall('missed'); }, 24000);
    if (!this.open) this.openPhone();
    this.renderCall();
    return true;
  };
  // R75 紧急号码：110 报警（无论何时/在哪都脱离危险送回栖霞 17 号家）｜119 火警｜120 急救（送到方岛医院）
  Ph.EMERGENCY = {
    '110': { id: 'emerg_110', name: '110 报警中心', num: '110', color: '#d9534f', tag: '紧急 · 警察', emergency: '110' },
    '119': { id: 'emerg_119', name: '119 火警', num: '119', color: '#e0662a', tag: '紧急 · 消防', emergency: '119' },
    '120': { id: 'emerg_120', name: '120 急救中心', num: '120', color: '#6f9e63', tag: '紧急 · 医疗', emergency: '120' },
    '122': { id: 'emerg_122', name: '122 交通事故', num: '122', color: '#b0644a', tag: '紧急 · 交警', emergency: '122' }
  };
  Ph._normNum = function (n) { return String(n == null ? '' : n).replace(/[^0-9]/g, ''); };
  Ph._resolveDial = function (num) {
    var norm = Ph._normNum(num);
    if (Ph.EMERGENCY[norm]) return Ph.EMERGENCY[norm];
    var hit = null;
    (pstate().contacts || []).forEach(function (c) { if (Ph._normNum(c.num) === norm && norm) hit = c; });
    return hit || { id: 'num_' + norm, name: norm || String(num), num: norm, color: '#c4814f' };
  };
  Ph._emergency = function (code, c) {
    var P = XF.player;
    if (code === '110') {
      try {
        if (XF.world && XF.world.interiors && XF.world.interiors.current) XF.world.interiors.exit();
      } catch (e) { }
      try { if (XF.world && XF.world.transit && XF.world.transit.ridingTrain) XF.world.transit.alight(); } catch (e) { }
      if (P) {
        try { P.riding = null; } catch (e) { }
        P.teleport(-560, 0.35, 986.8, Math.PI, true);
      }
      c.note = '警察：别怕，已经把你安全送回栖霞社区 17 号家门口了。';
      if (XF.ui.hud) XF.ui.hud.toast('110 已把小方安全送回家 · 栖霞社区 17 号');
    } else if (code === '119') {
      c.note = '消防队：目前方岛没有接到火情，请不要占用报警线路。';
      if (XF.ui.hud) XF.ui.hud.toast('119 消防：没有火情，请注意用火安全');
    } else if (code === '120') {
      try {
        if (XF.world && XF.world.interiors && XF.world.interiors.current) XF.world.interiors.exit();
      } catch (e) { }
      try { if (XF.world && XF.world.transit && XF.world.transit.ridingTrain) XF.world.transit.alight(); } catch (e) { }
      if (P) {
        try { P.riding = null; } catch (e) { }
        P.teleport(650, 0.35, -544.5, 0, true);
      }
      c.note = '急救中心：已将小方送到方岛医院（门诊大厅 hosp_1f）正门，从入口进去就诊。';
      if (XF.ui.hud) XF.ui.hud.toast('120 已送达方岛医院 · 正门入口可进入门诊大厅');
    } else {
      c.note = '您好，这里是交警指挥中心，请问需要什么帮助？';
    }
    if (XF.audio && XF.audio.ready) XF.audio.sfx('confirm');
  };
  Ph.startOutgoing = function (who, opts) {
    var ps = pstate();
    if (ps.call || !this.open) { if (!this.open) this.openPhone(); }
    if (ps.call && ps.call.state !== 'incoming') { /* 允许重拨：先结束旧通话 */ Ph.endCall('hangup'); }
    if (pstate().call) return false;
    var c = contactOf(pstate(), typeof who === 'string' ? who : (who && (who.id || who.name)) || 'fangfang');
    if (who && typeof who === 'object' && who.emergency) c = who;
    var ps2 = pstate();
    ps2.call = { state: 'dialing', dir: 'out', id: c.id, name: c.name, num: c.num || '', color: c.color || Ph._avColor(c.name), t0: Date.now(), startedAt: 0, muted: false, speaker: false, emergency: c.emergency || null, note: '' };
    this._callCb = opts || (c.emergency ? { onActive: function (cc) { Ph._emergency(c.emergency, cc); } } : { onReply: function (k) { return Ph._duoReply(k); } });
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
      if (self._callCb && self._callCb.onActive) { try { self._callCb.onActive(cc); } catch (e) { } }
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
      if (c.note) {
        replyHtml = '<div class="pc-replyline pc-note" id="pcReplyLine">' + c.note + '</div>';
      } else if (c.id === 'fangfang' || c.id === 'mom' || c.id === 'dad' || c.id === 'fangqi' || c.id === 'fangjia' || c.id === 'lingyue') {
        replyHtml = '<div class="pc-replies" id="pcReplies"><button data-r="where">在哪儿呢？</button><button data-r="meet">约个地方碰面</button><button data-r="come">过来找我</button><button data-r="chat">随便聊聊</button></div><div class="pc-replyline" id="pcReplyLine">' + (this._lastReply || '') + '</div>';
      } else if (c.emergency) {
        replyHtml = '<div class="pc-replyline" id="pcReplyLine">' + (c.note || '接警员正在记录您的位置…') + '</div>';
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
      var html = '<div class="pcard ph-hero ph-hero-tel"><div class="ph-hero-row"><div class="ph-hero-ico">☎</div><div class="grow"><h4>方岛电信 · 5G</h4><small>本机 138-0000-0017 · 方芯 Z50 · 余额充足</small></div><span class="ph-chip">在线</span></div></div>';
      html += '<div class="pcard"><h4>快速拨号</h4><div class="ph-quick">';
      (ps2.contacts || []).slice(0, 6).forEach(function (c) {
        html += '<div class="ph-qc" data-call="' + c.id + '"><div class="pc-avatar mini" style="background:' + (c.color || self._avColor(c.name)) + '"><span>' + c.name.slice(0, 1) + '</span></div><b>' + c.name + '</b><small>' + (c.tag || '') + '</small></div>';
      });
      html += '</div></div>';
      html += '<div class="pcard"><h4>紧急呼叫</h4><div class="ph-emg-row">';
      [['110', '报警'], ['119', '火警'], ['120', '急救']].forEach(function (em) {
        html += '<button class="ph-emg" data-emg="' + em[0] + '"><b>' + em[0] + '</b><span>' + em[1] + '</span></button>';
      });
      html += '</div></div>';
      html += '<div class="pcard"><h4>拨号盘</h4><div class="ph-dial-num" id="phDialNum">138-0000-0018</div><div class="ph-dial-grid">';
      ['1','2','3','4','5','6','7','8','9','*','0','#'].forEach(function (d) { html += '<button data-d="' + d + '">' + d + '</button>'; });
      html += '</div><div class="prow ph-dial-act"><button class="pbtn ghost ph-dial-del" id="phDialDel">⌫</button><button class="pbtn grow ph-dial-call" id="phDialCall">拨出</button></div></div>';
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
      body.querySelectorAll('[data-emg]').forEach(function (b) {
        b.addEventListener('click', function (e) { e.stopPropagation(); self.startOutgoing(Ph.EMERGENCY[b.getAttribute('data-emg')]); });
      });
      body.querySelectorAll('[data-d]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); if (dial.textContent === '138-0000-0018') cur = ''; else cur = dial.textContent; cur += b.getAttribute('data-d'); dial.textContent = cur.slice(0, 14); if (XF.audio && XF.audio.ready) XF.audio.sfx('dial'); }); });
      body.querySelector('#phDialDel').addEventListener('click', function (e) { e.stopPropagation(); cur = dial.textContent === '138-0000-0018' ? '' : dial.textContent.slice(0, -1); dial.textContent = cur || '138-0000-0018'; });
      body.querySelector('#phDialCall').addEventListener('click', function (e) {
        e.stopPropagation(); var num = dial.textContent;
        self.startOutgoing(Ph._resolveDial(num));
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
    var html = '<div class="pcard ph-hero ph-hero-sms"><div class="ph-hero-row"><div class="ph-hero-ico">✉</div><div class="grow"><h4>信息</h4><small>方岛电信 · 5G 消息</small></div></div></div><div class="plist">';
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
    var html = '<div class="pcard ph-hero ph-hero-contacts"><div class="ph-hero-row"><div class="ph-hero-ico">☺</div><div class="grow"><h4>通讯录</h4><small>共 ' + ps.contacts.length + ' 位 · 方岛电信</small></div></div></div><div class="plist">';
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
    var app = el('div', 'app'); app.setAttribute('data-app', id);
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
        var card = el('div', 'pcard dl-shop');
        card.innerHTML = '<div class="dl-shop-head"><div class="dl-shop-ico">' + ['🍜', '🍚', '🥤', '🍱', '🥟'][si % 5] + '</div><div class="grow"><h4>' + shop.name + '</h4><small>约 ' + shop.eta + ' 分钟 · 配送费 ' + shop.fee + '</small></div></div>';
        var menu = el('div'); menu.style.marginTop = '6px';
        shop.menu.forEach(function (mid) {
          var it = XF.data.items[mid];
          var row = el('div', 'prow dl-row');
          row.innerHTML = '<div class="grow" style="font-size:13.5px"><b>' + it.name + '</b> <span class="dl-price">' + it.price + '</span></div><button class="pbtn small" data-add="' + si + ':' + mid + '">下单</button>';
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
      ctx.fillStyle = '#e8e4d6'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fbf7ee';
      rr(ctx, px(B.x0) + 4, py(B.z0) + 4, (B.x1 - B.x0) * s - 8, (B.z1 - B.z0) * s - 8, 16); ctx.fill();
      ctx.strokeStyle = 'rgba(160,140,108,.42)'; ctx.lineWidth = 1.5; ctx.stroke();
      roadsNow().forEach(function (r) {
        ctx.strokeStyle = r.main ? '#d8c9ad' : '#e9dfcc';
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
          ctx.strokeStyle = 'rgba(180,110,60,.7)'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + Math.sin(P.yaw) * 14, my + Math.cos(P.yaw) * 14); ctx.stroke();
        }
        ctx.fillStyle = '#d9814e'; ctx.beginPath(); ctx.arc(mx, my, 5.5, 0, Math.PI * 2); ctx.fill();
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
      return '<div style="height:6px;border-radius:4px;background:rgba(180,120,70,.16);overflow:hidden;margin-top:8px"><div style="height:100%;width:' + Math.round(pc * 100) + '%;background:linear-gradient(90deg,#e08a4e,#f2b370);transition:width .5s"></div></div>';
    }
    function render() {
      body.innerHTML = '';
      if (!TX) { body.innerHTML = '<div class="pcard"><small>系统升级中…</small></div>'; return; }
      var s = TX.status();
      var head = el('div', 'pcard ph-hero ph-hero-taxi');
      var priceLine = inSky()
        ? '起步 12 方币（2 公里）· 之后 1.6 方币/公里 · 天空王国无人驾驶出租车常态'
        : '起步 8 方币（2 公里）· 之后 1.8 方币/公里 · 师傅沿真实道路行驶';
      head.innerHTML = '<div class="ph-hero-row"><div class="ph-hero-ico">🚕</div><div class="grow"><h4>飞驰出行</h4><small>' + priceLine + '</small></div><span class="ph-chip">方币 ' + s.money + '</span></div>';
      body.appendChild(head);
      if (s.state === 'idle') {
        var seg = el('div', 'ph-seg');
        [['map', '📍 地图选点'], ['list', '📋 常用地点']].forEach(function (tt) {
          var b = el('button', 'pbtn grow' + (tab === tt[0] ? '' : ' ghost'), tt[1]);
          b.addEventListener('click', function (e) { e.stopPropagation(); tab = tt[0]; picked = null; render(); });
          seg.appendChild(b);
        });
        body.appendChild(seg);
        if (tab === 'map') {
          var cvw = el('div', 'pcard ph-mapcard');
          var cv = document.createElement('canvas');
          cv.className = 'ph-mapcv'; cv.style.height = '230px';
          cvw.appendChild(cv); body.appendChild(cvw);
          cv.addEventListener('click', function (e) { e.stopPropagation(); tapMap(cv, e); });
          var hint = el('div', 'pcard');
          hint.innerHTML = '<small>在地图上<b>点一下</b>就能叫车到那儿（自动吸附到最近道路）；金色圆点是常用地点，橙色圆点是你。</small>';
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
        var mv = el('div', 'pcard ph-mapcard');
        var cv2 = document.createElement('canvas');
        cv2.className = 'ph-mapcv'; cv2.style.height = '180px';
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
      var head = el('div', 'pcard ph-hero ph-hero-metro');
      head.innerHTML = '<div class="ph-hero-row"><div class="ph-hero-ico">↻</div><div class="grow"><h4>方岛空铁 · 环岛线</h4><small>全线 ' + T.stations.length + ' 站 · 环线双向运行 · 站台实时到站预测</small></div><span class="ph-chip">倒挂磁悬浮</span></div>';
      body.appendChild(head);
      // 实时列车卡
      var cars = el('div', 'pcard'), html = '<h4>实时列车</h4>';
      (T.fleet || []).forEach(function (tr, i) {
        var s = tr.st, L = T.length || 1, sMod = ((s.s % L) + L) % L;
        var next = T.stations[s.next % T.stations.length];
        var prev = T.stations[(s.next - 1 + T.stations.length) % T.stations.length];
        var dNext = ((next.s - sMod) + L) % L;
        html += '<div class="prow ph-lrow"><div class="grow" style="font-size:13px"><b>' + (i + 1) + ' 号列车</b> <span class="tag">' + (s.dwell > 0 ? '停靠中' : (s.speed > 0.5 ? '行驶中' : '待发')) + '</span><br><small style="color:var(--sub)">刚过 ' + prev.name + ' → ' + next.name + ' · 距下一站 ' + Math.round(dNext) + ' m</small></div></div>';
      });
      cars.innerHTML = html;
      body.appendChild(cars);
      // 线路站点图
      var map = el('div', 'pcard'), line = '<h4>线路图 · 点站点看下一班</h4>';
      T.stations.forEach(function (st, i) {
        var sx = st.px !== undefined ? st.px : st.x, sz = st.pz !== undefined ? st.pz : st.z;
        var d = P ? Math.hypot(sx - P.x, sz - P.z) : 1e9;
        var etaRawP = T.etaAt ? T.etaAt(st) : -1;
        var etaDockedP = T.trainDockedAt ? T.trainDockedAt(st) : false;
        var eta = etaRawP > 0 ? Math.max(1, Math.ceil(etaRawP)) : etaRawP;
        var etaTxt = eta < 0 ? '—' : (etaDockedP ? '已进站' : '约 ' + eta + ' 秒');
        line += '<div class="prow ph-strow" data-mst="' + i + '"><div class="ph-dot"><span style="background:' + (d < 90 ? '#d9814e' : '#e5c8a4') + '"></span></div><div class="grow" style="font-size:13px"><b>' + st.name + '</b>' + (d < 90 ? ' <span class="tag">离你最近</span>' : '') + '<br><small style="color:var(--sub)">' + Math.round(d) + ' m · 下一班 ' + etaTxt + '</small></div></div>';
      });
      map.innerHTML = line;
      body.appendChild(map);
      map.querySelectorAll('[data-mst]').forEach(function (row) {
        row.addEventListener('click', function (e) {
          e.stopPropagation();
          var st = T.stations[parseInt(row.getAttribute('data-mst'), 10)];
          if (XF.ui.hud) {
            if (T.trainDockedAt && T.trainDockedAt(st)) XF.ui.hud.toast('🚝 ' + st.name + ' · 列车已进站停稳 · 到站台按 E 上车');
            else XF.ui.hud.toast('🚝 ' + st.name + ' · 下一班约 ' + Math.max(1, Math.ceil(T.etaAt ? T.etaAt(st) : 1)) + ' 秒 · 到站台按 E 上车');
          }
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
      var head = el('div', 'pcard ph-hero ph-hero-bus');
      head.innerHTML = '<div class="ph-hero-row"><div class="ph-hero-ico">⇄</div><div class="grow"><h4>B1 滨海环线</h4><small>' + B.stops.length + ' 站环线 · 共 ' + B.buses.length + ' 辆在跑 · ' + Math.round(B.loopLen || 0) + ' m 全程</small></div><span class="ph-chip">实时位置</span></div>';
      body.appendChild(head);
      // 实时车辆
      var cars = el('div', 'pcard'), html = '<h4>当前车辆到哪了</h4>';
      B.buses.forEach(function (b, i) {
        var ns = nextStop(b.s), stopped = b.wait > 0 && B.stops[b.atStop];
        var dist = P ? Math.round(Math.hypot(b.obj.position.x - P.x, b.obj.position.z - P.z)) : 0;
        html += '<div class="prow ph-lrow"><div class="grow" style="font-size:13px"><b>' + (i + 1) + ' 号车</b> <span class="tag">' + (stopped ? '停靠 · ' + B.stops[b.atStop].name : '行驶中') + '</span><br><small style="color:var(--sub)">' + (stopped ? '正在上下客' : ('下一站 ' + (ns ? ns.st.name : '—') + ' · 还有 ' + (ns ? Math.round(ns.d) : '—') + ' m')) + ' · 离你 ' + dist + ' m</small></div></div>';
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
        line += '<div class="prow ph-strow" data-bst="' + i + '"><div class="ph-dot"><span style="background:' + (d < 90 ? '#d9814e' : '#a9c48a') + '"></span></div><div class="grow" style="font-size:13px"><b>' + st.name + '</b>' + (d < 90 ? ' <span class="tag">离你最近</span>' : '') + '<br><small style="color:var(--sub)">' + Math.round(d) + ' m · 最近一班约 ' + sec + ' 秒</small></div></div>';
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
    var html = '<div class="pcard ph-hero ph-hero-wallet"><div class="w-top"><small>方币余额</small><span class="ph-chip">方岛一卡通</span></div><h4 class="w-bal">' + G.state.money + ' <span>方币</span></h4><small>来了就是方岛方 · 一卡通通用全岛</small></div>';
    html += '<div class="pcard"><h4>最近收支</h4>';
    var led = (G.state.ledger || []).slice(-10).reverse();
    if (!led.length) html += '<small>还没有记录。</small>';
    led.forEach(function (r) { html += '<div class="prow"><div class="grow" style="font-size:13px">' + r.note + '</div><b style="color:' + (r.delta > 0 ? '#8aa273' : '#d9705c') + '">' + (r.delta > 0 ? '+' : '') + r.delta + '</b></div>'; });
    html += '</div><div class="pcard"><h4>赚钱的路子</h4><small>比多饭洗碗（12 方币/次）、码头搬鱼筐（15 方币/次）、便利店看店（10 方币/次）。每天还有零花钱自动到账。</small></div>';
    body.innerHTML = html;
  };

  // ============ 课表 ============
  Ph.app_schedule = function (body) {
    var days = ['周一', '周二', '周三', '周四', '周五'];
    var subjects = [['语文', '数学', '英语', '课间操', '科学', '体育'], ['数学', '语文', '英语', '课间操', '编程', '美术'], ['语文', '英语', '数学', '课间操', '音乐', '科学'], ['数学', '语文', '英语', '课间操', '体育', '编程'], ['语文', '数学', '科学', '课间操', '美术', '班会']];
    var html = '<div class="pcard"><h4>五年级（2）班 · 课程表</h4><small>班主任：林老师 · 上学时间 8:00 前到校</small></div>';
    days.forEach(function (d, i) {
      html += '<div class="pcard sch-day"><div class="sch-day-h"><b>' + d + '</b><small>' + subjects[i].length + ' 节课</small></div><div class="sch-chips">';
      subjects[i].forEach(function (s, k) { html += '<span class="tag subj' + (k < 4 ? '' : ' pm') + '"><i>' + (k < 4 ? '上午' : '下午') + '</i>' + s + '</span>'; });
      html += '</div></div>';
    });
    body.innerHTML = html;
  };

  // ============ 小方音乐（R77：品牌改为小方音乐；底层仍是真实搜索/榜单/播放/歌词，播放时自动静音游戏 BGM，停止后恢复） ============
  Ph.MUSIC_BASE = 'https://ai.fanggame.company';
  Ph.media = { playing: false, loudspeaker: false, src: null, title: '', artist: '' };
  var MEDIA = { el: null, cur: null, list: [], qi: -1, playing: false, lrc: [], lrcIdx: -1, deadUntil: 0, loading: false, view: 'search', board: 'hot', results: [], label: '', q: '', searching: false, failStreak: 0 };
  function hesc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mcover(u) {
    if (!u) return '';
    u = String(u);
    if (u.indexOf('//') === 0) u = 'https:' + u;
    u = u.replace(/^http:\/\//, 'https://');
    if (u.indexOf('music.126.net') >= 0 && u.indexOf('param=') < 0) u += '?param=120y120';
    return u;
  }
  function mfmt(t) { if (!isFinite(t) || t < 0) t = 0; var m = Math.floor(t / 60), ss = Math.floor(t % 60); return m + ':' + (ss < 10 ? '0' : '') + ss; }
  function mParseLrc(txt) {
    var out = [];
    String(txt || '').split(/\r?\n/).forEach(function (line) {
      var ms = line.match(/\[(\d{1,2}):(\d{1,2})(?:\.(\d{1,3}))?\]/g); if (!ms) return;
      var text = line.replace(/\[[^\]]*\]/g, '').trim(); if (!text) return;
      ms.forEach(function (tag) {
        var m = /\[(\d{1,2}):(\d{1,2})(?:\.(\d{1,3}))?\]/.exec(tag);
        var sec = parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + (m[3] ? parseInt(m[3], 10) / Math.pow(10, m[3].length) : 0);
        out.push({ t: sec, text: text });
      });
    });
    out.sort(function (a, b) { return a.t - b.t; });
    return out;
  }
  Ph._mApi = function (path) {
    if (Date.now() < MEDIA.deadUntil) return Promise.reject({ reason: 'offline' });
    var ctl = new AbortController(), tm = setTimeout(function () { ctl.abort(); }, 8000);
    return fetch(Ph.MUSIC_BASE + '/api/music' + path, { signal: ctl.signal }).then(function (r) {
      clearTimeout(tm);
      return r.json().catch(function () { throw new Error('bad json'); });
    }).then(function (j) {
      if (j && j.ok) return j;
      var e = new Error((j && (j.reason || j.error)) || 'api fail'); e.biz = true; e.reason = j && j.reason; throw e;
    }).catch(function (e) {
      clearTimeout(tm);
      if (!e || !e.biz) { MEDIA.deadUntil = Date.now() + 60000; }
      throw e;
    });
  };
  Ph._setMediaState = function (playing) {
    MEDIA.playing = !!playing;
    var m = Ph.media;
    m.playing = !!playing;
    m.src = playing ? 'music' : null;
    m.title = playing && MEDIA.cur ? MEDIA.cur.name : '';
    m.artist = playing && MEDIA.cur ? MEDIA.cur.artist : '';
    try {
      if (XF.audio && XF.audio.setMusicDuck) XF.audio.setMusicDuck(playing);
    } catch (e) { }
  };
  Ph._ensureMusicAudio = function () {
    if (MEDIA.el) return MEDIA.el;
    var a = new Audio(); a.preload = 'auto'; a.volume = 0.85;
    a.addEventListener('play', function () { Ph._setMediaState(true); Ph._mPaint(); });
    a.addEventListener('pause', function () { if (!a.ended) { Ph._setMediaState(false); Ph._mPaint(); } });
    a.addEventListener('ended', function () { Ph._musicNext(true); });
    a.addEventListener('timeupdate', function () { Ph._mSync(); });
    a.addEventListener('error', function () {
      if (MEDIA.cur && MEDIA.playing) {
        MEDIA.failStreak++;
        if (XF.ui.hud) XF.ui.hud.toast('该歌曲暂时无法播放：' + MEDIA.cur.name);
        if (MEDIA.failStreak < 3 && MEDIA.list.length > 1) { Ph._musicNext(true); }
        else { Ph._setMediaState(false); Ph._mPaint(); }
      }
    });
    MEDIA.el = a;
    return a;
  };
  Ph._stopMedia = function (silent) {
    var a = MEDIA.el;
    if (a) { try { a.pause(); } catch (e) { } try { a.removeAttribute('src'); a.load(); } catch (e) { } }
    MEDIA.cur = null; MEDIA.qi = -1; MEDIA.lrc = []; MEDIA.playing = false; MEDIA.loading = false;
    Ph._setMediaState(false);
    Ph.media.src = null;
    if (!silent && Ph.open && Ph.curApp === 'music' && Ph._mRender) { try { Ph._mRender(); } catch (e) { } }
  };
  Ph._tickMedia = function (dt) {
    if (Ph.curApp === 'music' && MEDIA.el) Ph._mSync();
  };
  Ph._mSync = function () {
    if (!Ph.wrap) return;
    var a = MEDIA.el;
    if (!a) return;
    var cur = a.currentTime || 0, dur = a.duration || (MEDIA.cur && MEDIA.cur.dur) || 0;
    var bar = Ph.wrap.querySelector('#mBar'); if (bar) bar.style.width = (dur > 0 ? Math.min(100, cur / dur * 100) : 0) + '%';
    var tm = Ph.wrap.querySelector('#mTime'); if (tm) tm.textContent = mfmt(cur) + ' / ' + mfmt(dur);
    if (MEDIA.lrc.length) {
      var idx = -1;
      for (var i = 0; i < MEDIA.lrc.length; i++) { if (MEDIA.lrc[i].t <= cur + 0.25) idx = i; else break; }
      if (idx !== MEDIA.lrcIdx) {
        MEDIA.lrcIdx = idx;
        var box = Ph.wrap.querySelector('#mLrc');
        if (box) {
          box.querySelectorAll('.m-lrc-line').forEach(function (l, i2) { l.classList.toggle('on', i2 === idx); });
          var act = box.querySelector('.m-lrc-line.on');
          if (act && box.scrollTo) { try { box.scrollTo({ top: act.offsetTop - box.clientHeight / 2 + 16, behavior: 'smooth' }); } catch (e) { box.scrollTop = act.offsetTop - 40; } }
        }
      }
    }
  };
  Ph._mLoadLrc = function (t) {
    MEDIA.lrc = []; MEDIA.lrcIdx = -1;
    if (!t || !t.src || !t.id) { Ph._mLrcPaint(); return; }
    Ph._mApi('/lrc?src=' + encodeURIComponent(t.src) + '&id=' + encodeURIComponent(t.id)).then(function (j) {
      if (MEDIA.cur !== t) return;
      MEDIA.lrc = mParseLrc(j.lrc || ''); Ph._mLrcPaint(); Ph._mSync();
    }).catch(function () { if (MEDIA.cur === t) { MEDIA.lrc = []; Ph._mLrcPaint(); } });
  };
  Ph._mLrcPaint = function () {
    if (!Ph.wrap) return;
    var box = Ph.wrap.querySelector('#mLrc'); if (!box) return;
    if (!MEDIA.lrc.length) { box.innerHTML = '<div class="m-lrc-empty">' + (MEDIA.cur ? '暂无歌词' : '播放歌曲后这里会显示歌词') + '</div>'; return; }
    box.innerHTML = MEDIA.lrc.map(function (l, i) { return '<div class="m-lrc-line' + (i === MEDIA.lrcIdx ? ' on' : '') + '">' + hesc(l.text) + '</div>'; }).join('');
  };
  Ph._musicPlay = function (t, list, idx) {
    if (!t) return;
    var a = Ph._ensureMusicAudio();
    if (list) { MEDIA.list = list.slice(); MEDIA.qi = idx; }
    else if (MEDIA.list.length) { var f = -1; for (var i = 0; i < MEDIA.list.length; i++) if (MEDIA.list[i] === t || (MEDIA.list[i].id === t.id && MEDIA.list[i].src === t.src)) { f = i; break; } if (f >= 0) MEDIA.qi = f; }
    else { MEDIA.list = [t]; MEDIA.qi = 0; }
    MEDIA.cur = t; MEDIA.loading = true; MEDIA.lrc = []; MEDIA.lrcIdx = -1; MEDIA.failStreak = 0;
    Ph._setMediaState(false);
    Ph._mLoadLrc(t);
    Ph._mRender && Ph._mRender();
    if (MEDIA.el && MEDIA.el.src && MEDIA.cur === t && MEDIA.playing && !MEDIA.loading) { }
    Ph._mApi('/url?src=' + encodeURIComponent(t.src || '') + '&id=' + encodeURIComponent(t.id || '') + '&br=128000').then(function (j) {
      if (MEDIA.cur !== t) return;
      if (!j || !j.play) throw { reason: 'nourl' };
      var url = /^https?:\/\//.test(j.play) ? j.play : Ph.MUSIC_BASE + j.play;
      a.src = url;
      return a.play();
    }).then(function () {
      if (MEDIA.cur !== t) return;
      MEDIA.loading = false; MEDIA.failStreak = 0;
      Ph._setMediaState(true); Ph._mPaint();
    }).catch(function (e) {
      if (MEDIA.cur !== t) return;
      MEDIA.loading = false; Ph._setMediaState(false);
      var reason = e && (e.reason || (e.payload && e.payload.reason));
      if (reason === 'vip') { if (XF.ui.hud) XF.ui.hud.toast('「' + t.name + '」是 VIP 歌曲，换一首免费的试试'); }
      else if (reason === 'offline') { if (XF.ui.hud) XF.ui.hud.toast('音乐服务暂时连不上，请稍后再试'); }
      else { if (XF.ui.hud) XF.ui.hud.toast('播放失败：' + t.name + (reason ? '（' + reason + '）' : '')); }
      Ph._mPaint();
    });
  };
  Ph._musicToggle = function () {
    var a = MEDIA.el; if (!a || !MEDIA.cur) return;
    if (MEDIA.playing) { a.pause(); }
    else {
      if (!a.src || a.error) { Ph._musicPlay(MEDIA.cur, null, MEDIA.qi); return; }
      a.play().then(function () { MEDIA.loading = false; Ph._setMediaState(true); Ph._mPaint(); }).catch(function () { });
    }
  };
  Ph._musicNext = function (auto) {
    if (!MEDIA.list.length) return;
    var idx = MEDIA.qi + 1;
    if (idx >= MEDIA.list.length) { if (auto) { MEDIA.loading = false; Ph._setMediaState(false); Ph._mPaint(); return; } idx = 0; }
    Ph._musicPlay(MEDIA.list[idx], null, idx);
  };
  Ph._musicPrev = function () {
    if (!MEDIA.list.length) return;
    var idx = MEDIA.qi - 1; if (idx < 0) idx = MEDIA.list.length - 1;
    Ph._musicPlay(MEDIA.list[idx], null, idx);
  };
  Ph._mPaint = function () {
    if (!Ph.wrap) return;
    var app = Ph.wrap.querySelector('.app'); if (!app || Ph.curApp !== 'music') return;
    var a = MEDIA.el, t = MEDIA.cur, playing = MEDIA.playing, loading = MEDIA.loading;
    var pbtn = app.querySelector('#mPlay'); if (pbtn) pbtn.innerHTML = loading ? '…' : (playing ? '❚❚' : '▶');
    var info = app.querySelector('#mNowInfo');
    if (info) {
      info.innerHTML = t
        ? '<div class="m-now-cover" style="' + (t.cover ? 'background-image:url(&quot;' + mcover(t.cover) + '&quot;)' : '') + '">' + (t.cover ? '' : '♪') + '</div><div class="grow" style="min-width:0"><b>' + hesc(t.name) + '</b><small>' + hesc(t.artist || '') + (t.album ? ' · ' + hesc(t.album) : '') + '</small></div>'
        : '<div class="m-now-cover">♪</div><div class="grow"><b>小方音乐</b><small>选一首歌开始播放 · 播放时游戏 BGM 自动静音</small></div>';
    }
    var spk = app.querySelector('#mSpk'); if (spk) spk.classList.toggle('on', !!Ph.media.loudspeaker);
    app.querySelectorAll('.m-trow').forEach(function (r) {
      var isCur = t && r.getAttribute('data-mid') === String(t.id) && r.getAttribute('data-msrc') === String(t.src);
      r.classList.toggle('cur', !!isCur);
      r.classList.toggle('play', !!(isCur && playing));
    });
    Ph._mSync();
  };
  Ph.app_music = function (body, app) {
    var self = this;
    if (!Ph.media.loudspeaker) {
      // 外放默认开；如果身上有耳机/耳塞则默认用耳机
      var hasHp = false;
      try { hasHp = XF.game.hasItem && (XF.game.hasItem('earbuds') || XF.game.hasItem('earplug')); } catch (e) { }
      Ph.media.loudspeaker = !hasHp;
    }
    function trackRow(t, i) {
      return '<div class="m-trow" data-mi="' + i + '" data-mid="' + hesc(t.id) + '" data-msrc="' + hesc(t.src) + '">' +
        '<div class="m-cover" style="' + (t.cover ? 'background-image:url(&quot;' + mcover(t.cover) + '&quot;)' : '') + '">' + (t.cover ? '' : '♪') + '</div>' +
        '<div class="m-meta"><b>' + hesc(t.name || '未知歌曲') + '</b><small>' + hesc(t.artist || '未知歌手') + (t.album ? ' · ' + hesc(t.album) : '') + '</small></div>' +
        '<span class="m-dur">' + (t.dur ? mfmt(t.dur) : '') + '</span></div>';
    }
    function renderMain() {
      var list = MEDIA.view === 'board' ? MEDIA.results : MEDIA.results;
      var h = '<div class="m-top">' +
        '<div class="m-tabs"><button class="m-tab' + (MEDIA.view === 'search' ? ' on' : '') + '" data-mview="search">搜索</button><button class="m-tab' + (MEDIA.view === 'board' ? ' on' : '') + '" data-mview="board">排行榜</button></div>';
      if (MEDIA.view === 'search') {
        h += '<div class="m-search"><input id="mQ" placeholder="搜索歌曲 / 歌手 / 专辑" value="' + hesc(MEDIA.q) + '"><button id="mGo">搜索</button></div>';
      } else {
        h += '<div class="m-boards">' + [['hot', '热歌榜'], ['new', '新歌榜'], ['up', '飙升榜']].map(function (b) { return '<button class="m-board' + (MEDIA.board === b[0] ? ' on' : '') + '" data-mboard="' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>';
      }
      h += '</div>';
      h += '<div class="m-sub"><span>' + (MEDIA.searching ? '加载中…' : (MEDIA.label || '在搜索框输入歌名，或去排行榜逛逛')) + '</span>' + (MEDIA.results.length ? '<small>' + MEDIA.results.length + ' 首</small>' : '') + '</div>';
      h += '<div class="m-list">';
      if (MEDIA.searching) h += '<div class="m-loading"><i></i><i></i><i></i></div>';
      else if (!MEDIA.results.length) h += '<div class="m-empty"><b>小方音乐</b><small>' + (MEDIA.view === 'search' ? '搜索一首喜欢的歌吧' : '加载排行榜失败，点上方重试') + '</small></div>';
      else MEDIA.results.forEach(function (t, i) { h += trackRow(t, i); });
      h += '</div>';
      h += '<div class="m-lyrics"><div class="m-lyrics-title">歌词</div><div id="mLrc" class="m-lrc-box"></div></div>';
      h += '<div class="m-bar"><div class="m-now" id="mNowInfo"></div><div class="m-prog" id="mProg"><i id="mBar"></i></div><div class="m-ctl"><span class="m-time" id="mTime">0:00 / 0:00</span><div class="grow"></div><button class="m-cbtn" id="mPrev" title="上一首">⏮</button><button class="m-cbtn main" id="mPlay" title="播放/暂停">▶</button><button class="m-cbtn" id="mNext" title="下一首">⏭</button><button class="m-cbtn spk on" id="mSpk" title="外放 / 耳机">🔊</button></div></div>';
      app.querySelector('.ahead h3').textContent = '小方音乐';
      body.innerHTML = h;
      body.querySelectorAll('[data-mview]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); MEDIA.view = b.getAttribute('data-mview'); if (MEDIA.view === 'board' && !MEDIA.results._board) loadBoard(MEDIA.board); else renderMain(); }); });
      body.querySelectorAll('[data-mboard]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); loadBoard(b.getAttribute('data-mboard')); }); });
      var qi = body.querySelector('#mQ');
      if (qi) {
        qi.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { MEDIA.q = qi.value.trim(); doSearch(MEDIA.q); } });
        var tmr = null;
        qi.addEventListener('input', function () { clearTimeout(tmr); var v = qi.value.trim(); if (v.length < 2) return; tmr = setTimeout(function () { MEDIA.q = v; doSearch(v); }, 650); });
      }
      var go = body.querySelector('#mGo'); if (go) go.addEventListener('click', function (e) { e.stopPropagation(); var v = (body.querySelector('#mQ').value || '').trim(); MEDIA.q = v; if (v) doSearch(v); });
      body.querySelectorAll('.m-trow').forEach(function (r) { r.addEventListener('click', function (e) { e.stopPropagation(); var i = parseInt(r.getAttribute('data-mi'), 10); self._musicPlay(MEDIA.results[i], MEDIA.results, i); }); });
      body.querySelector('#mPlay').addEventListener('click', function (e) { e.stopPropagation(); self._musicToggle(); });
      body.querySelector('#mNext').addEventListener('click', function (e) { e.stopPropagation(); self._musicNext(false); });
      body.querySelector('#mPrev').addEventListener('click', function (e) { e.stopPropagation(); self._musicPrev(); });
      body.querySelector('#mSpk').addEventListener('click', function (e) {
        e.stopPropagation(); Ph.media.loudspeaker = !Ph.media.loudspeaker;
        if (XF.ui.hud) XF.ui.hud.toast(Ph.media.loudspeaker ? '已切到外放' : '已切到耳机模式（别人听不到了）');
        self._mPaint();
      });
      body.querySelector('#mProg').addEventListener('click', function (e) {
        e.stopPropagation(); var a = MEDIA.el; if (!a || !isFinite(a.duration)) return;
        var rc = this.getBoundingClientRect(); a.currentTime = Math.max(0, Math.min(1, (e.clientX - rc.left) / rc.width)) * a.duration;
      });
      self._mLrcPaint(); self._mPaint();
    }
    function doSearch(q) {
      if (!q) return;
      MEDIA.view = 'search'; MEDIA.searching = true; MEDIA.results = []; MEDIA.label = '搜索：' + q; renderMain();
      self._mApi('/search?q=' + encodeURIComponent(q) + '&limit=30').then(function (j) {
        MEDIA.searching = false; MEDIA.results = (j.tracks || []); MEDIA.results._board = false; MEDIA.label = '搜索：' + q + ' · 找到 ' + MEDIA.results.length + ' 首';
        if (Ph.curApp === 'music') renderMain();
      }).catch(function () {
        MEDIA.searching = false; MEDIA.results = []; MEDIA.label = '搜索失败（音乐服务暂时不可用）';
        if (Ph.curApp === 'music') renderMain();
      });
    }
    function loadBoard(b) {
      MEDIA.view = 'board'; MEDIA.board = b; MEDIA.searching = true; MEDIA.results = []; MEDIA.label = ({ hot: '热歌榜', new: '新歌榜', up: '飙升榜' }[b] || '排行榜'); renderMain();
      self._mApi('/toplist?board=' + encodeURIComponent(b)).then(function (j) {
        MEDIA.searching = false; MEDIA.results = (j.tracks || []); MEDIA.results._board = true; MEDIA.label = ({ hot: '热歌榜', new: '新歌榜', up: '飙升榜' }[b] || '排行榜') + ' · ' + MEDIA.results.length + ' 首';
        if (Ph.curApp === 'music') renderMain();
      }).catch(function () {
        MEDIA.searching = false; MEDIA.results = []; MEDIA.label = '排行榜加载失败，稍后再试';
        if (Ph.curApp === 'music') renderMain();
      });
    }
    this._mRender = renderMain;
    renderMain();
    if (!MEDIA.results.length && !MEDIA.searching) loadBoard(MEDIA.board);
  };

  // ============ 天气预报（R77：全部读游戏环境——季节 / 天气 / 风 / 雨雪雾 / 时间 / 所在岛屿） ============
  Ph.app_weather = function (body) {
    var C = XF.clock, P = XF.player;
    var wIcon = { sunny: '☀', cloudy: '⛅', rain: '🌧', storm: '⛈', fog: '🌫', snow: '🌨' };
    var wName = { sunny: '晴', cloudy: '多云', rain: '小雨', storm: '雷阵雨', fog: '雾', snow: '小雪' };
    var wCur = C.weatherNow ? C.weatherNow() : C.weather;   // B8：取实际主导天气
    var season = C.season(), sName = C.seasonName(), month = C.month;
    var base = { spring: 23, summer: 29, autumn: 24, winter: 14 }[season] || 24;
    var adj = { sunny: 1.6, cloudy: 0, rain: -2.4, storm: -3.2, fog: -1.2, snow: -7.5 }[wCur] || 0;
    function tempAt(h) { return base + adj + 4.6 * Math.sin((h - 9) / 24 * Math.PI * 2); }
    var hourNow = C.hour(), tNow = Math.round(tempAt(hourNow));
    var tHi = Math.round(tempAt(15)), tLo = Math.round(tempAt(3));
    var humid = wCur === 'rain' || wCur === 'storm' ? 90 : wCur === 'fog' ? 94 : wCur === 'snow' ? 80 : wCur === 'cloudy' ? 68 : 55;
    humid = Math.max(35, Math.min(98, humid + Math.round(Math.sin(hourNow / 24 * Math.PI * 2) * 4)));
    var windLv = Math.max(0, Math.min(8, Math.round((C.wind || 0) * 6)));
    var vis = wCur === 'fog' ? '0.4km' : wCur === 'storm' ? '3km' : wCur === 'rain' ? '4km' : wCur === 'snow' ? '2km' : '16km';
    var place = '方岛';
    if (P && P.y > 150) place = '天空王国';
    else if (XF.world && XF.world.kangdao && XF.world.kangdao.contains && XF.world.kangdao.contains(P.x, P.z)) place = '康岛';
    var advice = wCur === 'rain' ? '出门记得带伞，海边风大。'
      : wCur === 'storm' ? '雷雨天气，尽量待在室内，别在海边久留。'
        : wCur === 'snow' ? '下雪了，路面湿滑，骑车慢一点。'
          : wCur === 'fog' ? '有雾，能见度低，过马路多看一眼。'
            : wCur === 'cloudy' ? '云层不厚，适合出门逛逛。'
              : '阳光正好，适合出门逛逛。';
    // 24 小时温度曲线（每 3 小时一个点，全部由游戏内时间推算）
    var pts = [], labels = [], W = 260, H = 74;
    var minT = 99, maxT = -99, hs = [];
    for (var i = 0; i < 8; i++) { var h = (hourNow + i * 3) % 24; var t = tempAt(h); hs.push({ h: h, t: t }); minT = Math.min(minT, t); maxT = Math.max(maxT, t); }
    hs.forEach(function (p, i2) {
      var x = 10 + i2 * (W - 20) / 7;
      var y = H - 12 - (p.t - minT) / Math.max(1, maxT - minT) * (H - 30);
      pts.push(x.toFixed(1) + ',' + y.toFixed(1));
      labels.push('<text x="' + x.toFixed(1) + '" y="' + (H - 1) + '" font-size="8" fill="#a3937f" text-anchor="middle">' + p.h + ':00</text>');
    });
    var line = pts.join(' ');
    var area = '10,' + (H - 12) + ' ' + line + ' ' + (10 + (W - 20)).toFixed(1) + ',' + (H - 12);
    var svg = '<svg class="wx-chart" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<polygon points="' + area + '" fill="rgba(224,138,78,.14)"/>' +
      '<polyline points="' + line + '" fill="none" stroke="#e08a4e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      labels.join('') + '</svg>';
    var html = '';
    html += '<div class="pcard ph-hero ph-hero-wx wx-hero">' +
      '<div class="prow" style="margin-top:0;align-items:flex-start"><div class="grow"><small>' + place + ' · 游戏内实况 · ' + C.dateStr() + '</small>' +
      '<h4 style="font-size:30px;margin:6px 0 2px">' + (wIcon[wCur] || '☀') + ' ' + (wName[wCur] || '晴') + ' · ' + tNow + '°C</h4>' +
      '<small>体感 ' + (tNow + (humid > 85 ? -2 : 1)) + '°C · 湿度 ' + humid + '% · 海风 ' + windLv + ' 级 · 能见度 ' + vis + '</small></div>' +
      '<div style="text-align:right"><div style="font-size:34px;line-height:1">' + (wIcon[wCur] || '☀') + '</div><small>' + sName + '季</small></div></div></div>';
    html += '<div class="pcard"><h4>今日气温</h4><small>最高 ' + tHi + '°C / 最低 ' + tLo + '°C · 数据随游戏内天气与时段实时变化</small>' + svg + '</div>';
    html += '<div class="pcard"><h4>出行提示</h4><small>' + advice + '</small></div>';
    html += '<div class="pcard"><h4>方岛气候</h4><small>' + (sName === '夏' ? '四面环海，正午晒、傍晚凉，海边风大。' : sName === '冬' ? '冬天湿冷，方岛偶有降雪；康岛纬度低，不会下雪。' : sName === '春' ? '春天多雾，清晨能见度低，出行留意。' : '秋天晴朗日子多，适合去海边和方岛之眼。') + '</small></div>';
    html += '<div class="pcard"><h4>天空王国 / 康岛</h4><small>天空王国在云层之上，气温比方岛低约 6°C；康岛纬度低，常年温暖。天气由游戏内环境实时驱动，不是写死的假数据。</small></div>';
    body.innerHTML = html;
  };

  // ============ 小说阅读器（R77：与电脑上的「小说阅读器」同名同源，读 data/books.js 的真实章节） ============
  Ph.app_novel = function (body, app) {
    var self = this, books = XF.data.books || {}, keys = Object.keys(books);
    if (!this._novel || !books[this._novel.book]) this._novel = { book: keys[0], ch: 0 };
    function render() {
      var b = books[self._novel.book];
      if (!b) { body.innerHTML = '<div class="pcard"><h4>书架是空的</h4><small>去书城或丰年惠市买几本原文书吧。</small></div>'; return; }
      var chs = b.chapters || [];
      var ch = chs[self._novel.ch] || chs[0] || { title: '（空）', text: '' };
      if (self._novel.list) {
        var lh = '<div class="pcard"><h4>书架</h4><small>全部是游戏里能买到的原文书</small></div>';
        keys.forEach(function (k) {
          var bk = books[k];
          lh += '<div class="pcard" data-bk="' + k + '" style="cursor:pointer"><div class="prow" style="margin-top:0"><div class="grow"><h4>' + bk.title + '</h4><small>' + (bk.subtitle || bk.author || '') + ' · ' + ((bk.chapters || []).length) + ' 章</small></div><span class="sp-arrow">›</span></div></div>';
        });
        body.innerHTML = lh;
        body.querySelectorAll('[data-bk]').forEach(function (c) {
          c.addEventListener('click', function (e) { e.stopPropagation(); self._novel.book = c.getAttribute('data-bk'); self._novel.ch = 0; self._novel.list = false; render(); body.scrollTop = 0; });
        });
        return;
      }
      var html = '<div class="pcard"><div class="prow" style="margin-top:0"><div class="grow"><h4>' + b.title + '</h4><small>' + (b.author || '') + ' · 共 ' + chs.length + ' 章</small></div><button class="pbtn small ghost" id="nvList">书架</button></div></div>';
      html += '<div class="pcard nv-paper"><h4>' + ch.title + '</h4><div class="nv-text">' + (ch.text || '').replace(/</g, '&lt;') + '</div></div>';
      html += '<div class="prow"><button class="pbtn small ghost" id="nvPrev"' + (self._novel.ch <= 0 ? ' disabled' : '') + '>上一章</button><div class="grow" style="text-align:center;font-size:11px;color:#a3937f">' + (self._novel.ch + 1) + ' / ' + chs.length + '</div><button class="pbtn small" id="nvNext"' + (self._novel.ch >= chs.length - 1 ? ' disabled' : '') + '>下一章</button></div>';
      body.innerHTML = html;
      var L = body.querySelector('#nvList'); if (L) L.addEventListener('click', function (e) { e.stopPropagation(); self._novel.list = true; render(); });
      var Pv = body.querySelector('#nvPrev'); if (Pv) Pv.addEventListener('click', function (e) { e.stopPropagation(); if (self._novel.ch > 0) { self._novel.ch--; render(); body.scrollTop = 0; } });
      var Nx = body.querySelector('#nvNext'); if (Nx) Nx.addEventListener('click', function (e) { e.stopPropagation(); if (self._novel.ch < chs.length - 1) { self._novel.ch++; render(); body.scrollTop = 0; } });
    }
    render();
  };

  // ============ 番茄钟（与电脑上的专注时刻同一套 25 分钟节奏） ============
  Ph.app_focus = function (body) {
    var f = Ph._focus || (Ph._focus = { left: 25 * 60, running: false, rounds: 0, timer: null });
    function fmt(s) { s = Math.max(0, s); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); }
    function tick() {
      var F = Ph._focus; if (!F || !F.running) { if (F && F.timer) { clearInterval(F.timer); F.timer = null; } return; }
      F.left--;
      if (F.left <= 0) {
        F.running = false; F.rounds++; F.left = 25 * 60;
        if (F.timer) { clearInterval(F.timer); F.timer = null; }
        if (XF.ui.hud) XF.ui.hud.toast('番茄钟：25 分钟到，起来伸个懒腰吧');
      }
      if (Ph.curApp === 'focus') render();
    }
    // C3：重开番茄钟页面时若仍在计时则复用/重建唯一 interval，避免空转与重复计时
    if (f.running && !f.timer) f.timer = setInterval(tick, 1000);
    function render() {
      var F = Ph._focus, total = 25 * 60;
      var pct = F.left < total ? (1 - F.left / total) : 0;
      body.innerHTML = '<div class="pcard fc-hero">' +
        '<small>专注时刻 · 第 ' + (F.rounds + 1) + ' 轮</small>' +
        '<h4 style="font-size:44px;letter-spacing:.04em;margin:8px 0 4px;font-variant-numeric:tabular-nums">' + fmt(F.left) + '</h4>' +
        '<div class="progress" style="margin:8px 0 12px"><i style="width:' + Math.round(pct * 100) + '%"></i></div>' +
        '<div class="prow" style="justify-content:center;gap:10px;margin-top:0">' +
        '<button class="pbtn" id="fcToggle">' + (F.running ? '暂停' : (F.left < total ? '继续' : '开始专注')) + '</button>' +
        '<button class="pbtn ghost" id="fcReset">重置</button></div></div>' +
        '<div class="pcard"><h4>今日专注</h4><small>已完成 ' + F.rounds + ' 轮 · 累计 ' + (F.rounds * 25) + ' 分钟<br>和屋里电脑上的「专注时刻」是同一套 25 分钟节奏。</small></div>';
      body.querySelector('#fcToggle').addEventListener('click', function (e) {
        e.stopPropagation(); var F = Ph._focus; F.running = !F.running;
        if (F.running && !F.timer) F.timer = setInterval(tick, 1000);
        render();
      });
      body.querySelector('#fcReset').addEventListener('click', function (e) {
        e.stopPropagation(); var F = Ph._focus; F.running = false; F.left = 25 * 60;
        if (F.timer) { clearInterval(F.timer); F.timer = null; }
        render();
      });
    }
    render();
  };

  // ============ 备忘录 ============
  Ph.app_notes = function (body) {
    var G = XF.game;
    if (!G.state.notes) G.state.notes = [{ t: '搬家第一天', c: '今天从天空王国搬到了方岛。栖霞社区 17 号，后院有泳池，还有一棵好大的榕树。' }, { t: '待办', c: '① 熟悉社区 ② 去珊瑚湾站坐环岛线 ③ 找方方玩' }];
    function render() {
      var html = '<div class="nt-bar"><input id="ntTitle" class="nt-in" placeholder="写个标题，记一笔…"><button class="pbtn" id="ntAdd">新建</button></div>';
      G.state.notes.forEach(function (n, i) { html += '<div class="pcard nt-card"><h4><span class="nt-dot"></span>' + n.t + '</h4><small>' + n.c + '</small></div>'; });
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
    var html = '<div class="pcard ph-hero ph-hero-web"><div class="ph-hero-row"><div class="ph-hero-ico">◎</div><div class="grow"><h4>方岛网 · 首页</h4><small>fangdao.fang · 方岛本地资讯</small></div></div></div>';
    pages.forEach(function (p) { html += '<div class="pcard web-card"><h4>' + p[0] + '</h4><small>' + p[1] + '</small><div class="web-foot"><span class="tag">方岛网</span><span class="sp-arrow">›</span></div></div>'; });
    body.innerHTML = html;
  };

  // ============ 应用商店 ============
  Ph.app_store = function (body, app) {
    var self = this;
    function render() {
      var ps = pstate();
      body.innerHTML = '<div class="pcard ph-hero ph-hero-store"><div class="ph-hero-row"><div class="ph-hero-ico">▦</div><div class="grow"><h4>方岛应用商店</h4><small>存储空间充足 · 已安装 ' + ps.installed.length + ' 个应用</small></div></div></div>';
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

  // ============ 手机设置（R75 全面重做：显示/声音/通知/壁纸/网络/存储/关于，全部可操作并真实生效） ============
  Ph._sp = function () {
    var ps = pstate();
    if (!ps.settings) ps.settings = {};
    var d = { banner: true, notifSound: true, ringSound: true, wifi: true, fiveg: true, haptic: true, brightness: 1, frame: 'cream' };
    var o = ps.settings;
    for (var k in d) if (o[k] === undefined) o[k] = d[k];
    // R77 旧存档里可能还是 graphite / sea 两种旧机身色，归一化到新的浅色三档
    if (o.frame === 'graphite' || o.frame === 'sea') o.frame = 'cream';
    return o;
  };
  Ph.applyPrefs = function () {
    if (!this.wrap) return;
    var sp = this._sp(), sc = this.wrap.querySelector('.phone .screen'), ph = this.wrap.querySelector('.phone');
    if (sc) sc.style.filter = sp.brightness && sp.brightness !== 1 ? 'brightness(' + sp.brightness + ')' : '';
    if (ph) ph.setAttribute('data-frame', sp.frame || 'cream');
    var sig = this.wrap.querySelector('#phSignal'), wf = this.wrap.querySelector('.ph-wifitag');
    if (sig) sig.textContent = sp.fiveg ? '▂▄▆█' : '▂▄▆░';
  };
  Ph.app_settings = function (body, app) {
    var ps = pstate(), self = this;
    function toggleRow(key, title, sub) {
      return '<div class="srow"><div class="grow"><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div><button class="sw" data-sp="' + key + '"></button></div>';
    }
    function render() {
      var sp = self._sp(), cur = Ph.wpIndex(ps.theme || 0);
      var h = '';
      h += '<div class="pcard sp-hero"><div class="sp-hero-av">方</div><div class="grow"><h4 style="margin:0">方芯 Z50 · 小方的手机</h4><small>Nexus OS 26.7 · 方岛电信 5G · 128 GB</small></div></div>';
      h += '<div class="sect">无线与网络</div><div class="pcard sp-card">' +
        toggleRow('wifi', '无线局域网', sp.wifi ? '已连接 · 栖霞 17 号' : '已关闭') +
        toggleRow('fiveg', '5G 移动数据', sp.fiveg ? '方岛电信 · 信号满格' : '仅 4G') +
        toggleRow('haptic', '触感反馈', '按键轻震（手机内提示）') + '</div>';
      h += '<div class="sect">显示与亮度</div><div class="pcard sp-card"><div class="srow"><div class="grow"><b>屏幕亮度</b><small id="spBrVal">' + Math.round(sp.brightness * 100) + '%</small></div></div><input type="range" id="spBr" min="65" max="115" value="' + Math.round(sp.brightness * 100) + '" class="sp-range"><div class="sp-wp-title"><b>壁纸</b><small>与电脑 Nexus OS 26 共用一套壁纸库 · 当前「' + Ph.WALLPAPERS[cur].name + '」· 点一下立即更换</small></div><div class="wp-grid">';
      Ph.WALLPAPERS.forEach(function (w, i) {
        h += '<div class="wp-card' + (cur === i ? ' on' : '') + '" data-th="' + i + '" style="background:' + w.css + '" title="' + w.name + '"><em>' + w.name + '</em><i>✓</i></div>';
      });
      h += '</div><div class="sp-wp-title"><b>机身配色</b></div><div class="prow" style="gap:8px">' + [['cream', '奶油白'], ['silver', '星光银'], ['rose', '蜜桃粉']].map(function (f) { return '<button class="pbtn small ' + (sp.frame === f[0] ? '' : 'ghost') + '" data-frame="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div></div>';
      h += '<div class="sect">声音与通知</div><div class="pcard sp-card">' +
        toggleRow('banner', '通知横幅', sp.banner ? '新消息在屏幕顶部弹出' : '仅保留角标与通知中心') +
        toggleRow('notifSound', '通知提示音', sp.notifSound ? '开启' : '静音') +
        toggleRow('ringSound', '来电响铃', sp.ringSound ? '开启' : '静音') + '</div>';
      h += '<div class="sect">通用</div><div class="pcard sp-card"><div class="srow" data-act="clearNotif"><div class="grow"><b>清除所有通知</b><small>当前 ' + (ps.notifs || []).length + ' 条</small></div><span class="sp-arrow">›</span></div>' +
        '<div class="srow" data-act="clearCalls"><div class="grow"><b>清空通话记录</b><small>' + (ps.calls || []).length + ' 条记录</small></div><span class="sp-arrow">›</span></div>' +
        '<div class="srow" data-act="reset"><div class="grow"><b>还原所有设置</b><small>壁纸、亮度、通知偏好恢复默认</small></div><span class="sp-arrow">›</span></div></div>';
      h += '<div class="sect">存储与关于</div><div class="pcard sp-card"><div class="srow"><div class="grow"><b>存储空间</b><small>已用 ' + (18.4 + ps.installed.length * 0.36).toFixed(1) + ' GB / 128 GB</small></div></div><div class="sp-bar"><i style="width:' + Math.min(100, (18.4 + ps.installed.length * 0.36) / 128 * 100).toFixed(1) + '%"></i></div><div class="srow"><div class="grow"><b>系统版本</b><small>Nexus OS 26.7（方岛定制）</small></div><span class="sp-val">已是最新</span></div><div class="srow"><div class="grow"><b>关于本机</b><small>方芯 Z50 · 12 GB + 256 GB · 方岛电信 5G · 电池 86%</small></div></div></div>';
      h += '<div class="sp-foot">Nexus OS 26 Mobile · 方岛出品</div>';
      body.innerHTML = h;
      body.querySelectorAll('[data-sp]').forEach(function (b) {
        var on = !!sp[b.getAttribute('data-sp')]; b.classList.toggle('on', on);
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          var k = b.getAttribute('data-sp'); sp[k] = !sp[k]; b.classList.toggle('on', sp[k]);
          if (XF.audio && XF.audio.ready && sp.notifSound === false) { } else if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
          if (XF.game && XF.game.saveSettings) { try { XF.game.saveSettings(); } catch (er) { } }
          render();
        });
      });
      var br = body.querySelector('#spBr');
      if (br) {
        br.addEventListener('input', function (e) {
          e.stopPropagation(); sp.brightness = parseInt(br.value, 10) / 100;
          var v = body.querySelector('#spBrVal'); if (v) v.textContent = Math.round(sp.brightness * 100) + '%';
          self.applyPrefs();
        });
        br.addEventListener('change', function (e) { e.stopPropagation(); if (XF.game && XF.game.saveSettings) { try { XF.game.saveSettings(); } catch (er) { } } });
        br.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
        br.addEventListener('click', function (e) { e.stopPropagation(); });
      }
      body.querySelectorAll('[data-th]').forEach(function (d) {
        d.addEventListener('click', function (e) {
          e.stopPropagation(); ps.theme = parseInt(d.getAttribute('data-th'), 10);
          if (XF.game && XF.game.saveSettings) { try { XF.game.saveSettings(); } catch (er) { } }
          // R77：以前写的是 style.background，被 phone.css 的 background:var(--ph-wp) !important 压掉，点了没反应；改回写 CSS 变量
          var sc = self.wrap.querySelector('.phone .screen'); if (sc) sc.style.setProperty('--ph-wp', self.wpCss(ps.theme));
          render();
          if (XF.ui.hud) XF.ui.hud.toast('壁纸已换成「' + Ph.WALLPAPERS[Ph.wpIndex(ps.theme)].name + '」');
        });
      });
      body.querySelectorAll('[data-frame]').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation(); sp.frame = b.getAttribute('data-frame'); self.applyPrefs();
          if (XF.game && XF.game.saveSettings) { try { XF.game.saveSettings(); } catch (er) { } }
          render();
        });
      });
      body.querySelectorAll('[data-act]').forEach(function (r) {
        r.addEventListener('click', function (e) {
          e.stopPropagation();
          var a = r.getAttribute('data-act');
          if (a === 'clearNotif') { ps.notifs = []; self._updateBell(); if (XF.ui.hud) XF.ui.hud.toast('已清除所有通知'); }
          else if (a === 'clearCalls') { ps.calls = []; if (XF.ui.hud) XF.ui.hud.toast('通话记录已清空'); }
          else if (a === 'reset') { ps.settings = null; self._sp(); ps.theme = 0; var scr = self.wrap.querySelector('.phone .screen'); if (scr) scr.style.setProperty('--ph-wp', self.wpCss(0)); self.applyPrefs(); if (XF.ui.hud) XF.ui.hud.toast('已还原所有设置'); }
          if (XF.game && XF.game.saveSettings) { try { XF.game.saveSettings(); } catch (er) { } }
          render();
        });
      });
    }
    render();
  };

  // ============ 时钟 ============
  Ph.app_clock = function (body) {
    var C = XF.clock, self = this;
    body.innerHTML = '<div class="pcard clk-hero"><div class="clk-date">' + C.dateStr() + '</div><div class="clk-time">' + C.timeStr() + '</div><div class="clk-sub">' + C.weatherName() + ' · 方岛时间</div></div><div class="pcard"><h4>今日提示</h4><small>' + (C.weekEvent ? C.weekEvent() : '') + '</small></div><div class="pcard"><h4>时间与天气</h4><small>HUD 上的时钟/天气/方币已收进手机：时间看状态栏与桌面小组件，方币在「钱包」，天气在「天气」App。</small><div class="prow" style="margin-top:8px"><button class="pbtn grow" id="phTimewheel">调整时间 / 时间加速</button></div></div>';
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
    var html = '<div class="pcard ph-hero ph-hero-files"><div class="ph-hero-row"><div class="ph-hero-ico">▤</div><div class="grow"><h4>文件管理</h4><small>手机存储 · ' + files.length + ' 个文件</small></div></div></div>';
    files.forEach(function (f, i) { html += '<div class="pcard file-card" data-f="' + i + '"><h4>' + f[0] + '</h4><small>' + f[1].slice(0, 26) + '…</small><span class="sp-arrow">›</span></div>'; });
    body.innerHTML = html;
    body.querySelectorAll('[data-f]').forEach(function (c) {
      c.addEventListener('click', function (e) { e.stopPropagation(); var f = files[parseInt(c.getAttribute('data-f'), 10)]; body.innerHTML = '<div class="pcard file-open"><h4>' + f[0] + '</h4><div class="file-text">' + f[1] + '</div></div>'; });
    });
  };

  // ============ 游戏中心（与电脑端同一批小游戏） ============
  Ph.app_games = function (body) {
    var GAMES = [
      ['match', '消消方', '三消小游戏', { target: 450, moves: 12 }, 'linear-gradient(140deg,#f7cf8a,#e5a25c)'],
      ['whack', '打小方', '手快有奖', { dur: 14, need: 8 }, 'linear-gradient(140deg,#ff8a5a,#e0507a)'],
      ['memory', '记忆闪烁', '记住亮起的顺序', { length: 4 }, 'linear-gradient(140deg,#d9c39c,#b3926a)'],
      ['order', '数字顺序', '从 1 按顺序点', { n: 9 }, 'linear-gradient(140deg,#cfe0a8,#94a874)'],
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

  Ph._fmlMedia = function (on) {
    if (on) {
      var hp = false; try { hp = XF.game.hasItem && (XF.game.hasItem('earbuds') || XF.game.hasItem('earplug')); } catch (e) { }
      Ph.media.playing = true; Ph.media.src = 'fml'; Ph.media.title = '方哩方哩视频'; Ph.media.artist = '外放中';
      Ph.media.loudspeaker = Ph.media.src === 'fml' ? (!hp) : Ph.media.loudspeaker;
      try { if (XF.audio && XF.audio.setMusicDuck) XF.audio.setMusicDuck(true); } catch (e) { }
    } else {
      if (Ph.media.src === 'fml' || !Ph.media.src) { Ph.media.playing = false; Ph.media.src = null; Ph.media.title = ''; Ph.media.artist = ''; }
      try { if (XF.audio && XF.audio.setMusicDuck) XF.audio.setMusicDuck(false); } catch (e) { }
    }
  };
  Ph._enterFs = function () {
    if (!this.wrap) return;
    this.wrap.classList.add('fml-fs');
    document.body.classList.add('fml-fs-open');
  };
  Ph._leaveFs = function () {
    if (this.wrap) this.wrap.classList.remove('fml-fs');
    document.body.classList.remove('fml-fs-open');
  };

  // ============ 方哩方哩（手机端） ============
  Ph.app_fml = function (body, app) {
    var self = this;
    // B9：去掉外部网站 iframe 外链（离线/沙箱里加载不出来还会挂 12s 超时），改为本地生成的演示页
    var BILI_HOME = 'local:home';
    var BILI_HOT = 'local:hot';
    var BILI_SEARCH = 'local:search?q=';
    var VIDS = [
      ['后院出门就是海！搬进栖霞 17 号的第一天', '小方工作室', '12.8万', 'linear-gradient(135deg,#ffc9ad,#f2a37e)', '栖霞社区 17 号'],
      ['方岛之眼夜间专场：318 米看全岛夜景', '方岛文旅', '8.6万', 'linear-gradient(135deg,#e5c08e,#a9805a)', '方岛之眼'],
      ['用 Copper 写的小游戏：方块跳跳乐', '方方拆装屋', '5.2万', 'linear-gradient(135deg,#cfe0a8,#94a874)', 'CW Script'],
      ['方岛电台 · 夜色方岛（循环）', '方岛电台', '21.4万', 'linear-gradient(135deg,#f6d49a,#d9a86a)', '夜色方岛']
    ];
    Ph._fmlMedia(true);
    app.querySelector('.ahead h3').textContent = '方哩方哩';
    var html = '<div class="fml-wrap" id="fmlWrap">' +
      '<div class="fml-top">' +
        '<div class="fml-brand"><span class="fml-logo">▷</span><b>方哩方哩</b><small>bilifang</small></div>' +
        '<div class="fml-tabs"><button class="fml-tab on" data-nav="home">首页</button><button class="fml-tab" data-nav="hot">热门</button><button class="fml-tab" data-nav="local">本地</button></div>' +
        '<button class="fml-fsbtn" id="fmlFsBtn" title="全屏横屏">⛶ 全屏</button>' +
      '</div>' +
      '<div class="fml-search"><input id="fmlQ" placeholder="搜索视频、UP主、番剧…"><button id="fmlGo">搜索</button></div>' +
      '<div class="fml-view" id="fmlView">' +
        '<div class="fml-loading" id="fmlLoad"><i></i><span>正在加载方哩方哩…</span></div>' +
        '<iframe id="fmlFrame" class="fml-frame" allow="autoplay; fullscreen" allowfullscreen sandbox="allow-same-origin"></iframe>' +
        '<div class="fml-fallback" id="fmlFallback" style="display:none"><b>方哩方哩加载有点慢</b><small>检查一下网络，或先看本地样例视频</small><div class="prow" style="justify-content:center;gap:8px"><button class="pbtn small" id="fmlRetry">重试</button><button class="pbtn small ghost" id="fmlLocal">看本地样例</button></div></div>' +
      '</div>' +
      '<div class="fml-local" id="fmlLocalBox" style="display:none"></div>' +
      '<div class="fml-fs-exit" id="fmlFsExit" style="display:none"><button id="fmlExitBtn">✕ 退出全屏</button></div>' +
      '</div>';
    body.innerHTML = html;
    body.classList.add('fml-body');
    var frame = body.querySelector('#fmlFrame'), load = body.querySelector('#fmlLoad'), fb = body.querySelector('#fmlFallback');
    var loadedOnce = false, lastUrl = BILI_HOME;
    // R101：用户「方哩方哩也不是真的接了 API，都还是本地演示」——
    // 接入真实接口：Ph.MUSIC_BASE 同源后端 /api/bili（推荐流）与 /api/bili/play?bvid=（播放地址），
    // 连不上才回退本地样例，不再一上来就是假数据。
    var BILI_API = 'https://ai.fanggame.company';
    var _fmlCache = {};
    function escHtml(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
    function fmtNum(n) { n = +n || 0; if (n >= 1e8) return (n / 1e8).toFixed(1) + '亿'; if (n >= 1e4) return (n / 1e4).toFixed(1) + '万'; return String(n); }
    function fmtDur(s) { s = +s || 0; var m = Math.floor(s / 60), ss = Math.floor(s % 60); return m + ':' + (ss < 10 ? '0' : '') + ss; }
    function localPage(kind, q) {
      var list = VIDS.slice();
      if (kind === 'hot') list = list.slice().reverse();
      if (kind === 'search') {
        var kw = (q || '').trim();
        list = VIDS.filter(function (v) { return !kw || (v[0] + v[1] + v[4]).indexOf(kw) >= 0; });
      }
      var h = '<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:10px;font-family:system-ui,"Microsoft YaHei",sans-serif;background:#fffaf2;color:#4a3a2c}h3{margin:4px 0 8px;font-size:15px}.g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.c{border-radius:10px;overflow:hidden;background:#fff;border:1px solid #f0e2cf}.t{height:64px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:700;text-shadow:0 1px 2px rgba(0,0,0,.25)}.b{padding:6px 8px;font-size:11px;line-height:1.4}.b small{display:block;color:#a3937f;margin-top:2px}.e{padding:16px;text-align:center;color:#a3937f;font-size:12px}</style></head><body><h3>' + (kind === 'hot' ? '热门 · 本地演示' : kind === 'search' ? ('搜索：' + escHtml(q || '')) : '首页 · 本地演示') + '</h3>';
      if (!list.length) h += '<div class="e">没有找到相关视频（本地演示库）</div>';
      else {
        h += '<div class="g">';
        list.forEach(function (v) { h += '<div class="c"><div class="t" style="background:' + v[3] + '">' + v[4] + '</div><div class="b">' + v[0] + '<small>' + v[1] + ' · ' + v[2] + ' 赞</small></div></div>'; });
        h += '</div>';
      }
      return h + '</body></html>';
    }
    // 真实数据页：把 /api/bili 的 items 渲染成可点列表（点封面 → 用 /api/bili/play 拿地址播）
    function onlinePage(items, kind, q) {
      var h = '<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:10px;font-family:system-ui,"Microsoft YaHei",sans-serif;background:#fffaf2;color:#4a3a2c}h3{margin:4px 0 8px;font-size:15px}.g{display:grid;grid-template-columns:1fr 1fr;gap:8px}.c{border-radius:10px;overflow:hidden;background:#fff;border:1px solid #f0e2cf;cursor:pointer}.cv{height:70px;background-size:cover;background-position:center;display:flex;align-items:flex-end;justify-content:flex-end;padding:3px}.cv i{font-style:normal;font-size:10px;background:rgba(0,0,0,.55);color:#fff;border-radius:4px;padding:1px 4px}.b{padding:6px 8px;font-size:11px;line-height:1.35}.b small{display:block;color:#a3937f;margin-top:2px}.e{padding:16px;text-align:center;color:#a3937f;font-size:12px}</style></head><body><h3>' + (kind === 'hot' ? '热门' : kind === 'search' ? ('搜索：' + escHtml(q || '')) : '首页 · 方哩方哩') + '</h3>';
      if (!items.length) h += '<div class="e">没有找到相关视频</div>';
      else {
        h += '<div class="g">';
        items.forEach(function (it, i) {
          var cv = it.cover ? ' style="background-image:url(\'' + it.cover + '\')"' : ' style="background:linear-gradient(135deg,#ffc9ad,#f2a37e)"';
          h += '<div class="c" data-i="' + i + '"><div class="cv"' + cv + '><i>' + fmtDur(it.duration) + '</i></div><div class="b">' + escHtml(it.title) + '<small>' + escHtml(it.author || '') + ' · ' + fmtNum(it.view) + ' 播放</small></div></div>';
        });
        h += '</div>';
      }
      h += '<script>document.querySelectorAll(".c").forEach(function(c){c.onclick=function(){parent.postMessage({__fml:"play",bvid:ITEMS[c.dataset.i].bvid},"*")};});</script>';
      h = h.replace('ITEMS', JSON.stringify(items.map(function (it) { return { bvid: it.bvid }; })));
      return h + '</body></html>';
    }
    function playOnline(bvid) {
      // 调真实播放接口拿 durl，然后在本地框里播
      fetch(BILI_API + '/api/bili/play?bvid=' + encodeURIComponent(bvid)).then(function (r) { return r.json(); }).then(function (j) {
        var item = null;
        try { item = (j.data.items && j.data.items[0]) || j.data; } catch (e) { }
        var durl = j && j.data && j.data.durl && j.data.durl[0];
        if (!durl || !durl.url) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast('这条视频暂时播不了'); return; }
        frame.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#000}video{width:100%;height:100%;display:block}</style></head><body><video src="' + escHtml(durl.url) + '" controls autoplay playsinline></video></body></html>';
      }).catch(function () { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast('网络连不上，稍后再试'); });
    }
    window.addEventListener('message', function (ev) {
      var d = ev.data;
      if (d && d.__fml === 'play' && d.bvid) playOnline(d.bvid);
    });
    function fetchOnline(kind, q) {
      // 用 /api/bili 真实推荐流；搜索在本地库里先筛（接口仅推荐流）
      var cacheKey = kind + ':' + (q || '');
      if (_fmlCache[cacheKey]) { frame.srcdoc = onlinePage(_fmlCache[cacheKey], kind, q); load.style.display = 'none'; return; }
      load.style.display = 'flex';
      fetch(BILI_API + '/api/bili?page=1').then(function (r) { return r.json(); }).then(function (j) {
        var items = (j && j.ok && j.data && j.data.items) || [];
        if (!items.length) { frame.srcdoc = localPage(kind, q); load.style.display = 'none'; return; }
        var list = items;
        if (kind === 'search') {
          var kw = (q || '').trim();
          list = items.filter(function (it) { return !kw || ((it.title || '') + ' ' + (it.author || '') + ' ' + (it.tag || '')).indexOf(kw) >= 0; });
          if (!list.length) list = items.slice(0, 4);   // 无命中时仍显示推荐
        } else if (kind === 'hot') list = items.slice().sort(function (a, b) { return (b.view || 0) - (a.view || 0); });
        _fmlCache[cacheKey] = list;
        frame.srcdoc = onlinePage(list, kind, q);
        load.style.display = 'none';
      }).catch(function () {
        frame.srcdoc = localPage(kind, q);
        load.style.display = 'none';
      });
    }
    function setSrc(url) {
      loadedOnce = false; load.style.display = 'flex'; fb.style.display = 'none'; lastUrl = url;
      var kind = 'home', q = '';
      if (url === BILI_HOT) kind = 'hot';
      else if (url.indexOf(BILI_SEARCH) === 0) { kind = 'search'; q = decodeURIComponent(url.slice(BILI_SEARCH.length)); }
      frame.removeAttribute('src');
      fetchOnline(kind, q);   // 真实接口优先，失败回退本地
    }
    frame.addEventListener('load', function () { loadedOnce = true; load.style.display = 'none'; });
    setSrc(BILI_HOME);
    body.querySelector('#fmlRetry').addEventListener('click', function (e) { e.stopPropagation(); setSrc(lastUrl); });
    function showLocal() {
      body.querySelector('#fmlView').style.display = 'none';
      var box = body.querySelector('#fmlLocalBox'); box.style.display = 'block';
      var h = '<div class="fml-local-title"><b>本地样例</b><button class="pbtn small ghost" id="fmlBackOnline">‹ 返回方哩方哩</button></div><div class="ph-fml-grid">';
      VIDS.forEach(function (v, i) { h += '<div class="ph-fml-card" data-v="' + i + '"><div class="th" style="background:' + v[3] + '">' + v[4] + '</div><div class="tb">' + v[0] + '<small>' + v[1] + ' · ' + v[2] + ' 赞</small></div></div>'; });
      box.innerHTML = h + '</div>';
      box.querySelector('#fmlBackOnline').addEventListener('click', function (e) { e.stopPropagation(); box.style.display = 'none'; body.querySelector('#fmlView').style.display = 'block'; if (!frame.srcdoc) setSrc(BILI_HOME); });
      box.querySelectorAll('[data-v]').forEach(function (c) {
        c.addEventListener('click', function (e) { e.stopPropagation(); playLocal(VIDS[parseInt(c.getAttribute('data-v'), 10)]); });
      });
    }
    function playLocal(v) {
      var playing = true, p = 0, dmk = ['来了来了！', '小方好可爱', '这海也太蓝了吧', '方哩方哩干杯', '一键三连', '打卡'];
      var box = body.querySelector('#fmlLocalBox');
      box.innerHTML = '<div class="fml-local-title"><b>' + v[0] + '</b><button class="pbtn small ghost" id="fmlLocalBack">‹ 返回</button></div><div class="ph-screen-mini" id="phScr" style="background:' + v[3] + '"><span>' + v[4] + '</span></div><div class="pcard"><small>' + v[1] + ' · ' + v[2] + ' 赞</small><div class="prow"><div class="grow fml-prog"><i id="phFmlBar"></i></div><button class="pbtn small" id="phFmlPlay">暂停</button></div></div><div class="pcard"><div class="fml-dmk-row"><input id="phFmlDmk" class="fml-dmk" placeholder="发一条弹幕…"><button class="pbtn small" id="phFmlSend">发送</button></div></div>';
      var bar = box.querySelector('#phFmlBar'), pb = box.querySelector('#phFmlPlay'), scr = box.querySelector('#phScr');
      var tm = setInterval(function () { if (Ph.curApp !== 'fml' || !box.isConnected) { clearInterval(tm); return; } if (!playing) return; p += 0.01; if (p > 1) p = 0; if (bar) bar.style.width = (p * 100) + '%'; }, 250);
      var dm = setInterval(function () { if (Ph.curApp !== 'fml' || !scr || !scr.isConnected) { clearInterval(dm); return; } if (!playing) return; var d = el('div', 'os-dmk', dmk[Math.floor(Math.random() * dmk.length)]); d.style.top = (68 + Math.random() * 58) + 'px'; d.style.animationDuration = (4.5 + Math.random() * 2) + 's'; scr.appendChild(d); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 7000); }, 1100);
      box.querySelector('#fmlLocalBack').addEventListener('click', function (e) { e.stopPropagation(); clearInterval(tm); clearInterval(dm); showLocal(); });
      pb.addEventListener('click', function (e) { e.stopPropagation(); playing = !playing; pb.textContent = playing ? '暂停' : '播放'; });
      box.querySelector('#phFmlSend').addEventListener('click', function (e) { e.stopPropagation(); var inp = box.querySelector('#phFmlDmk'); var t = inp.value.trim(); if (!t) return; inp.value = ''; var d = el('div', 'os-dmk', t); d.style.top = (68 + Math.random() * 58) + 'px'; d.style.animationDuration = '5s'; scr.appendChild(d); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 5200); });
      var inp2 = box.querySelector('#phFmlDmk'); inp2.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') box.querySelector('#phFmlSend').click(); });
    }
    body.querySelector('#fmlLocal').addEventListener('click', function (e) { e.stopPropagation(); showLocal(); });
    function nav(k) {
      body.querySelectorAll('.fml-tab').forEach(function (t) { t.classList.toggle('on', t.getAttribute('data-nav') === k); });
      body.querySelector('#fmlLocalBox').style.display = 'none';
      body.querySelector('#fmlView').style.display = 'block';
      if (k === 'home') setSrc(BILI_HOME);
      else if (k === 'hot') setSrc(BILI_HOT);
      else if (k === 'local') { body.querySelector('#fmlView').style.display = 'none'; showLocal(); }
    }
    body.querySelectorAll('[data-nav]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); nav(b.getAttribute('data-nav')); }); });
    function doSearch() {
      var v = (body.querySelector('#fmlQ').value || '').trim(); if (!v) return;
      nav(''); setSrc(BILI_SEARCH + encodeURIComponent(v));
    }
    body.querySelector('#fmlGo').addEventListener('click', function (e) { e.stopPropagation(); doSearch(); });
    var fi = body.querySelector('#fmlQ');
    fi.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') doSearch(); });
    fi.addEventListener('click', function (e) { e.stopPropagation(); });
    // 全屏横屏：手机横过来 + 小方单手拿着，视频区域铺满
    var fsBtn = body.querySelector('#fmlFsBtn'), fsExit = body.querySelector('#fmlFsExit');
    function syncFs() {
      var on = self.wrap && self.wrap.classList.contains('fml-fs');
      fsBtn.textContent = on ? '退出全屏' : '⛶ 全屏';
      fsExit.style.display = on ? 'flex' : 'none';
    }
    fsBtn.addEventListener('click', function (e) { e.stopPropagation(); if (self.wrap.classList.contains('fml-fs')) self._leaveFs(); else self._enterFs(); syncFs(); });
    fsExit.querySelector('#fmlExitBtn').addEventListener('click', function (e) { e.stopPropagation(); self._leaveFs(); syncFs(); });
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
      var h = '<div class="pcard ph-hero ph-hero-fyi"><div class="ph-hero-row"><div class="ph-hero-ico">◈</div><div class="grow"><h4>方一 · 闲置换闲</h4><small>附近 ' + ps.fyi.length + ' 件闲置 · 同城面交更放心</small></div></div><div class="fyi-tabs"><button class="pbtn small' + (tab === 'near' ? '' : ' ghost') + '" data-tab="near">附近</button><button class="pbtn small' + (tab === 'pub' ? '' : ' ghost') + '" data-tab="pub">发布</button><button class="pbtn small' + (tab === 'mine' ? '' : ' ghost') + '" data-tab="mine">我的</button></div></div>';
      if (tab === 'pub') {
        h += '<div class="pcard fyi-pub"><h4>发布闲置</h4><small>写个标题和价格，同城的人就能看到（会存进手机）</small><div class="fyi-form"><input id="fyiT" class="fyi-in" placeholder="宝贝标题，比如：九成新台灯"><input id="fyiP" class="fyi-in" placeholder="价格（方币）" inputmode="numeric"><input id="fyiD" class="fyi-in" placeholder="描述（可选）"><button class="pbtn" id="fyiPub">发布到方一</button></div></div>';
      } else {
        h += '<div class="fyi-grid">';
        ps.fyi.forEach(function (it, i) {
          if (tab === 'mine' && it.s !== '我') return;
          h += '<div class="pcard fyi-card" data-it="' + i + '"><div class="fyi-ico">' + (it.ic || '📦') + '</div><div class="fyi-name">' + it.t + '</div><div class="fyi-price">¥' + it.p + '</div><small class="fyi-meta">' + (it.sold ? '已拍下' : it.s + ' · ' + it.d) + '</small></div>';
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
      body.innerHTML = '<div class="pcard fyi-detail"><div class="fyi-dico">' + (it.ic || '📦') + '</div><h4>' + it.t + '</h4><div class="fyi-dprice">¥' + it.p + '</div><small>' + it.s + ' · ' + it.d + ' · ' + it.tag + '</small></div><div class="pcard"><h4>描述</h4><small>' + it.n + '</small></div><div class="prow"><button class="pbtn small ghost" id="fyiBack">‹ 返回</button><button class="pbtn grow" id="fyiBuy">' + (it.sold ? '已拍下' : '拍下 · 面交') + '</button></div>';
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
