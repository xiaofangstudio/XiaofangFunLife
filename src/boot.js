/* 小方趣生活 · 启动与总装：加载世界 → 标题 → 新游戏（开场 8 镜）→ 主线 / 自由探索；交互路由、经济背包、存档、外卖、拍照、NPC 调度、空铁乘坐 */
(function () {
  'use strict';
  var XF = window.XF;
  var E = XF.engine, U = XF.util, I = XF.input, C = XF.clock, A = XF.audio, S = XF.save, P = XF.player;
  var UI = XF.ui;
  var scene = null, mode = 'loading'; // loading | title | opening | play
  var _autoT = 0, _tipT = 0, _curIt = null, _photoPend = false, _titleT = 0;
  var $ = function (id) { return document.getElementById(id); };

  // ===================== XF.game 核心 =====================
  var G = (XF.game = {
    mode: 'loading', state: null, nav: null, interactables: [], discovered: {}, _chip: {},
    curNavNode: null
  });

  function defaultState() {
    return {
      money: 200, satiety: 78,
      bag: [{ id: 'key', count: 1 }, { id: 'trafficcard', count: 1 }, { id: 'fandao_card', count: 1 }],
      flags: {}, chapterIdx: 0, objIdx: 0, storyBook: 1, storyDone: [],
      phone: { installed: [], unread: { fangfang: 1 }, theme: 0 },
      album: [], chatLog: {}, notes: null, ledger: [], delivery: null, fishCaught: {}, skills: { cook: 1, code: 1, body: 1, social: 1 }, playSec: 0, day: 1, homeItems: [],
      beach: { hasTools: false, activeTool: 'none', bucketEquipped: false, catches: [], caught: {}, best: {}, exp: 0, sold: 0 }
    };
  }
  G.state = defaultState();

  G.flag = function (k) { return !!this.state.flags[k]; };
  G.setFlag = function (k, v) { this.state.flags[k] = v === undefined ? true : v; };
  G.addMoney = function (n, note) {
    this.state.money = Math.max(0, Math.round(this.state.money + n));
    if (!this.state.ledger) this.state.ledger = [];
    this.state.ledger.push({ note: note || (n >= 0 ? '收入' : '支出'), delta: n, d: C.dateStr() + ' ' + C.timeStr() });
    if (this.state.ledger.length > 60) this.state.ledger.shift();
  };
  G.spend = function (n) { if (this.state.money < n) return false; this.addMoney(-n, '消费'); return true; };

  // ---- 背包 ----
  G.bagCap = function () { return 24 + (this.hasItem('backpack') ? 3 : 0); };
  G.bagTotal = function () { var t = 0; this.state.bag.forEach(function (b) { t += b.count; }); return t; };
  G.addItem = function (id, n) {
    n = n || 1;
    if (!XF.data.items[id]) return false;
    var bag = this.state.bag, e = null;
    for (var i = 0; i < bag.length; i++) if (bag[i].id === id) { e = bag[i]; break; }
    var stackable = ['食物', '零食', '饮料', '食材', '猫用品', '杂物', '关键', '零件', '电子', '日用品', '文具', '书'].indexOf((XF.data.items[id] || {}).kind) >= 0;
    if (e && stackable) e.count += n;
    else if (this.bagTotal() + n > this.bagCap() && !e) { if (UI.hud) UI.hud.toast('背包满了（' + this.bagTotal() + '/' + this.bagCap() + '）'); return false; }
    else if (e) e.count += n;
    else bag.push({ id: id, count: n });
    return true;
  };
  G.hasItem = function (id) { for (var i = 0; i < this.state.bag.length; i++) if (this.state.bag[i].id === id && this.state.bag[i].count > 0) return true; return false; };
  G.removeItem = function (id, n) {
    n = n || 1; var bag = this.state.bag;
    for (var i = 0; i < bag.length; i++) if (bag[i].id === id) { bag[i].count -= n; if (bag[i].count <= 0) bag.splice(i, 1); return true; }
    return false;
  };

  // 交互点 ----
  G.registerInteractable = function (it) { this.interactables.push(it); return it; };
  // 室内点位以 action 字符串注册（spot() 的原始 action 不是函数）：统一用这里包装。
  // 启动期由 wrapInteriorSpots 批量包装；懒建室内在进门构建后才拿到 spots，由 interiors.js 调这里。
  G.wrapSpot = function (it) {
    if (it && typeof it.action === 'string' && !it._spotWrapped) {
      it._spotWrapped = true;
      it._spotAct = it.action;
      it.action = function () { onSpot(it); };
    }
    return it;
  };
  G.removeInteractable = function (id) { this.interactables = this.interactables.filter(function (x) { return x.id !== id; }); };
  G.getInteractable = function (id) { for (var i = 0; i < this.interactables.length; i++) if (this.interactables[i].id === id) return this.interactables[i]; return null; };
  G.matchInterior = function (it, cur) {
    if (it.interior === 'any') return true;
    if (it.interior === 'home') return !!cur && cur.indexOf('home') === 0;
    if (it.interior) return cur === it.interior;
    return !cur;
  };
  G.nearestInteractable = function () {
    if (!P) return null;
    var cur = XF.world.interiors.current ? XF.world.interiors.current.id : null;
    var best = null, bd = 1e9, list = this.interactables;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (!this.matchInterior(it, cur)) continue;
      if (it.enabled === false) continue;
      var x, z, y;
      if (it.getPos) { var p = it.getPos(); if (!p) continue; x = p.x; z = p.z; y = p.y; }
      else { x = it.x; z = it.z; y = it.y; }
      if (y !== undefined && y !== null && Math.abs((P.y + 0.9) - y) > 2.6) continue;
      if (it.npcId) { var rec = XF.actors.npc.get(it.npcId); if (!rec || rec.hidden) continue; if (Math.abs(rec.y - P.y) > 2.8) continue; }
      var dx = P.x - x, dz = P.z - z, d = Math.sqrt(dx * dx + dz * dz), r = it.r || 2.6;
      if (d < r && d < bd) { bd = d; best = it; }
    }
    return best;
  };

  // ---- 导航 ----
  G.setNav = function (nav) {
    this.nav = nav; this._navKey = nav ? (nav.x + ',' + nav.z + ',' + (nav.chapter ? 'c' : 'n')) : '';
  };
  G.discover = function (id, name) {
    if (this.discovered[id]) return;
    this.discovered[id] = true;
  };

  // ---- 对话/聊天钩子 ----
  G.onOpenChat = function (cid) {
    if (cid === 'fangfang') {
      var o = ST().currentObjective && ST().currentObjective();
      if (!this.flag('read_fangfang_msg')) {
        this.setFlag('read_fangfang_msg', true);
        // 把方方发来的两条消息写进聊天记录
        if (!this.state.chatLog.fangfang) this.state.chatLog.fangfang = [];
        var log = this.state.chatLog.fangfang;
        if (!log.length) {
          log.push({ me: false, t: '到方岛了不告诉我？！要不是我妈碰到你妈聊天，我还不知道！', time: C.timeStr() });
          log.push({ me: false, t: '今天有空没？带你去转转！一小时后你家门口见，带你去坐环岛线！超——酷！', time: C.timeStr() });
        }
      }
    }
  };
  G.onChatSend = function (cid, text) {
    this.state.flags['chat_' + cid] = (this.state.flags['chat_' + cid] || 0) + 1;
  };
  G.chatReplyHook = function (cid, text) {
    if (cid === 'fangfang' && text.indexOf('来了') >= 0) return '快快快！我在你家栅栏外边等你，带你去坐环岛线！';
    if (cid === 'fangqi' && text.indexOf('椰子') >= 0) return '好耶！哥哥最好了！🥥';
    if (cid === 'mom' && text.indexOf('回家') >= 0) return '饭快好了，路上慢点。';
    return null;
  };

  // ---- R42 统一手机通知（剧情消息 / 外卖进度 / 乘车提醒 / 来电未接） ----
  G.notify = function (title, body, opts) {
    try {
      var Ph = XF.ui && XF.ui.phone;
      if (Ph && Ph.notify) return Ph.notify(Object.assign({ app: 'delivery', icon: '🔔', title: title, body: body }, opts || {}));
    } catch (e) { }
    if (UI.hud) UI.hud.toast('<b>' + title + '</b> · ' + body);
  };
  G.rideNotify = function (title, body, opts) {
    return G.notify(title, body, Object.assign({ app: 'taxi', icon: '🚌' }, opts || {}));
  };
  G.smsStory = function (fromId, text, title) {
    var Ph = XF.ui && XF.ui.phone;
    if (Ph && Ph.pushMessage) Ph.pushMessage(fromId, text, { title: title || '新短信' });
  };

  // ---- 外卖 ----
  G.orderDelivery = function (shopId, items) {
    var shop = null;
    for (var i = 0; i < XF.data.delivery.length; i++) if (XF.data.delivery[i].shop === shopId) shop = XF.data.delivery[i];
    if (!shop) return false;
    this.state.delivery = { shopId: shop.shop, shopName: shop.name, items: items.slice(), eta: shop.eta, left: shop.eta, p: 0, done: false, story: false, fee: shop.fee, _n2: false, _n3: false };
    G.notify('外卖已下单', shop.name + ' 预计 ' + shop.eta + ' 分钟后送达', { icon: '🛵' });
    return true;
  };
  // 第 3 章：剧情外卖（方佳点的四份咖喱炸鸡饭），等待时间压缩到 22 游戏分钟，不扣钱
  G.startStoryDelivery = function () {
    this.state.delivery = { shopId: 'biduofan', shopName: '比多饭', items: ['curryrice'], eta: 20, left: 20, p: 0, done: false, story: true, fee: 0, _n2: false, _n3: false };
    if (UI.hud) UI.hud.tip('方佳点了比多饭咖喱炸鸡饭，约 20 分钟后送到家门口。在门口附近等一等吧。', 5200);
    G.notify('外卖已下单', '比多饭 · 咖喱炸鸡饭 ×4，约 20 分钟后送达家门口', { icon: '🛵' });
  };
  function updateDelivery(dt) {
    var d = G.state.delivery; if (!d || d.done) return;
    d.left -= dt * (C.speed * C.timeScale || 0.5);
    d.p = Math.min(1, 1 - Math.max(0, d.left) / (d.eta || 20));
    // 外卖进度走手机通知：取餐 → 配送中 → 已送达
    if (!d._n2 && d.p >= 0.28) {
      d._n2 = true;
      G.notify('骑手已取餐', d.shopName + ' · 正火速赶往你所在的位置', { icon: '🛵' });
    }
    if (!d._n3 && d.p >= 0.72) {
      d._n3 = true;
      G.notify('外卖配送中', d.shopName + ' · 骑手距离你不到 1 公里，马上就到', { icon: '🛵' });
    }
    if (d.left <= 0) {
      d.done = true; d.p = 1;
      d.items.forEach(function (id) { G.addItem(id, 1); });
      var _names = d.items.map(function (id) { return XF.data.items[id] ? XF.data.items[id].name : id; }).join('、');
      if (UI.hud) { UI.hud.tip('已自动放进背包（按 B 查看）。', 4200); }
      G.notify('外卖已送达', d.shopName + ' · ' + _names + ' 已放进背包', { icon: '✅', toast: UI.hud ? true : false });
      if (A.ready) A.sfx('door');
      if (XF.ui.phone && XF.ui.phone.open && XF.ui.phone.curApp === 'delivery' && XF.ui.phone._deliveryRerender) { try { XF.ui.phone._deliveryRerender(); } catch (e) { } }
      if (!d.story) { setTimeout(function () { if (G.state.delivery === d) G.state.delivery = null; }, 60000); }
    }
  }

  // ---- 拍照 ----
  G.takePhoto = function () {
    try {
      E.renderFrame(0.0001);
      var cv = E.renderer.domElement;
      var url = cv.toDataURL('image/jpeg', 0.82);
      // A2/C4：同时生成小缩略图（存档只单独存缩略图）；相册上限与相机统一为 24 张
      var th = url;
      try {
        var tc = document.createElement('canvas'), tw = 320, tht = Math.max(1, Math.round(tw * cv.height / cv.width));
        tc.width = tw; tc.height = tht; tc.getContext('2d').drawImage(cv, 0, 0, tw, tht);
        th = tc.toDataURL('image/jpeg', 0.6);
      } catch (eT) { }
      if (!this.state.album) this.state.album = [];
      this.state.album.push({ url: url, thumb: th, title: '方岛留影', date: C.dateStr() + ' ' + C.timeStr() });
      if (this.state.album.length > 24) this.state.album.shift();
      if (S.writeAlbum) S.writeAlbum(this.state.album);
      if (A.ready) A.sfx('camera');
      if (UI.hud) UI.hud.toast('📷 已存入手机相册（共 ' + this.state.album.length + ' 张）');
      return url;
    } catch (e) { console.error('photo failed', e); return null; }
  };
  G.photo = function () { return this.takePhoto(); };

  // ---- 存档 ----
  G.snapshot = function () {
    var cur = XF.world.interiors.current;
    var st = JSON.parse(JSON.stringify(this.state));
    delete st.album;   // A2：相册单独存缩略图，不随每个存档槽重复存整张原图
    var ch = (XF.data.story && XF.data.story.chapters && XF.data.story.chapters[this.state.chapterIdx || 0]) || null;
    return {
      v: 1, ts: Date.now(),
      area: '方岛', chapter: ch ? ch.num : '', chapterTitle: ch ? ch.title : '', money: this.state.money || 0,
      state: st,
      riding: !!(XF.world && XF.world.transit && XF.world.transit.riding),
      pos: { x: P.x, y: P.y, z: P.z, yaw: P.yaw, interior: cur ? cur.id : null },
      clock: { minutes: C.minutes, year: C.year, month: C.month, day: C.day, weather: C.weather },
      discovered: Object.keys(this.discovered)
    };
  };
  G.saveTo = function (slot) {
    if (G.testMode) return false;   // 测试版本：不入任何存档槽
    try {
      var snap = this.snapshot();
      var ok = S.write(slot, snap);
      if (ok && S.writeAlbum) S.writeAlbum(this.state.album || []);
      return ok;
    } catch (e) { console.error('save failed', e); return false; }
  };
  G.autoSave = function () { if (G.testMode) { saveTestPos(); return; } if (UI.story && UI.story.replay) return; if (mode === 'play' || mode === 'opening') { try { this.saveTo('auto'); } catch (e) { } } };
  G.applySnapshot = function (snap) {
    if (!snap || !snap.state) return false;
    var ds = defaultState();
    // 合并默认字段
    this.state = Object.assign(ds, snap.state);
    this.state.phone = Object.assign(ds.phone, snap.state.phone || {});
    if (!this.state.bag) this.state.bag = ds.bag;
    if (!this.state.chatLog) this.state.chatLog = {};
    // R11：旧版（13章压缩剧情）存档清空主线进度，按《小方趣生活1》50章重新开始；金钱/背包/设置保留
    if (!snap.state || snap.state.storyBook !== 1) {
      this.state.storyBook = 1; this.state.storyDone = []; this.state.chapterIdx = 0; this.state.objIdx = 0;
      this.state.flags = {};
      if (UI.hud) UI.hud.toast('主线已按《小方趣生活1》全 50 章重制，旧主线进度已清空');
    }
    if (!Array.isArray(this.state.storyDone)) this.state.storyDone = [];
    // A2：相册从独立 key 回读缩略图
    if (S.readAlbum) { var alb = S.readAlbum(); if (alb && alb.length) this.state.album = alb; }
    if (!this.state.album) this.state.album = [];
    if (snap.discovered) { var self = this; snap.discovered.forEach(function (k) { self.discovered[k] = true; }); }
    var c = snap.clock || {};
    C.year = c.year || 2026; C.month = c.month || 7; C.day = c.day || 18; C.minutes = c.minutes !== undefined ? c.minutes : 480;
    C.setWeather(c.weather || 'sunny', false);
    // 退出室内 → 世界位置
    XF.world.interiors.current = null;
    if (snap.pos) {
      if (snap.pos.interior) { XF.world.interiors.enter(snap.pos.interior); P.teleport(snap.pos.x, snap.pos.y, snap.pos.z, snap.pos.yaw, true); }
      else P.teleport(snap.pos.x, snap.pos.y, snap.pos.z, snap.pos.yaw, true);
    }
    // A3：存档时正在坐车 → 落到最近站台，避免读档卡在车厢/轨道上
    if (snap.riding) {
      var T = XF.world.transit;
      if (T && T.stations && T.stations.length) {
        var bx = snap.pos ? snap.pos.x : 0, bz = snap.pos ? snap.pos.z : 0, bestS = T.stations[0], bdS = 1e18;
        for (var si = 0; si < T.stations.length; si++) {
          var ss = T.stations[si], dd = (ss.px - bx) * (ss.px - bx) + (ss.pz - bz) * (ss.pz - bz);
          if (dd < bdS) { bdS = dd; bestS = ss; }
        }
        if (T.riding && T.alight) { try { T.alight(); } catch (eR) { } }
        P.hidden = false; P.cameraLocked = false;
        P.teleport(bestS.px, T.PLAT_Y + 0.06, bestS.pz, (bestS.angle || 0) + Math.PI, true);
      }
    }
    if (XF.ui && XF.ui.homePlace && XF.ui.homePlace.sync) { try { XF.ui.homePlace.sync(); } catch (eH) { } }
    return true;
  };
  G.loadFrom = function (slot) {
    var w = S.read(slot); if (!w || !w.data) { if (UI.hud) UI.hud.toast('这个存档是空的'); return false; }
    if (mode === 'title') enterGameFromTitle();
    if (!this.applySnapshot(w.data)) return false;
    G.setNav(null);
    if (XF.world.transit.riding) XF.world.transit.alight();
    P.hidden = false; P.inputLocked = false; P.cameraLocked = false;
    if (UI.hud) { UI.hud.setVisible(true); UI.hud.toast('已读取存档：' + (w.data.state && w.data.state.chapterIdx !== undefined ? ('第 ' + (XF.data.story.chapters[w.data.state.chapterIdx] ? XF.data.story.chapters[w.data.state.chapterIdx].num : '') + ' · ' + XF.data.story.chapters[w.data.state.chapterIdx].title) : '方岛')); }
    // 恢复主线进度
    var st = ST();
    st.resume(this.state.chapterIdx || 0, this.state.objIdx || 0, this.flag('freeRoam'));
    if (A.ready) { A.setMood('explore'); }
    return true;
  };

  // ---- 设置 ----
  G.saveSettings = function () {
    var es = E.settings;
    S.writeSettings({
      quality: E.quality, fov: es.fov, bloom: es.bloom, post: es.post, resScale: es.resScale, viewDist: es.viewDist,
      aa: es.aa, ssaa: es.ssaa, sharp: es.sharp, god: es.god, flare: es.flare, ssao: es.ssao, film: es.film, ca: es.ca, vig: es.vig, grain: es.grain, sat: es.sat, autoPerf: es.autoPerf,
      sens: es.sens, audio: A.vol, timeScale: C.timeScale, lock: !!(XF.input && XF.input.lockEnabled), lockV2: true, qv: 38, occ: es.occ !== false,
      horizon: es.horizon !== false, horizonDist: es.horizonDist || 3200,
      textures: es.textures !== false, hiWater: es.hiWater !== false, rainbow: es.rainbow !== false, hex: es.hex !== false, shadows: es.shadows !== false,
      uiHud: es.uiHud || 'standard', uiMotion: es.uiMotion !== false, uiKeyHints: es.uiKeyHints !== false,
      uiDialogue: es.uiDialogue || 'normal', uiStyle: es.uiStyle || 'glass'
    });
  };
  // R74：后处理开关 + 按设备内存自动分档
  //   ?nopost        强制关后处理（泛光/云隙光柱都在后处理里；光照、阴影、PBR、玻璃、颜色不变）
  //   deviceMemory≤4 低内存设备自动走「后处理关 + 视距缩到 360m」；室内懒建对所有设备默认开启
  //   ?mem=4         调试用，手动模拟设备内存（GB）
  G.perfAuto = function () {
    var E = XF.engine, s = E && E.settings; if (!s) return;
    var qs = '';
    try { qs = location.search || ''; } catch (eQ) { }
    var nopost = /[?&]nopost($|&|=1)/.test(qs);
    var mem = NaN;
    try { if (navigator.deviceMemory !== undefined) mem = Number(navigator.deviceMemory); } catch (eM) { }
    var mm = /[?&]mem=([\d.]+)/.exec(qs); if (mm) mem = parseFloat(mm[1]);
    var lowMem = isFinite(mem) && mem > 0 && mem <= 4;
    G.perfTier = lowMem ? 'lowmem' : 'auto';
    G.perfFlags = { nopost: nopost, lowMem: lowMem, mem: isFinite(mem) ? mem : null };
    if (nopost || lowMem) {
      s.post = false;
      if (lowMem) {
        s.viewDist = Math.min(s.viewDist || 720, 360);
        try { document.documentElement.classList.add('low-mem'); } catch (eD) { }
      }
      if (nopost) { try { document.documentElement.classList.add('nopost'); } catch (eD2) { } }
      try { if (E.resize) E.resize(); } catch (eR) { }
      try { if (window.console) console.info('[perf] tier=' + G.perfTier + ' post=' + s.post + ' viewDist=' + s.viewDist + ' mem=' + (isFinite(mem) ? mem + 'GB' : 'unknown')); } catch (eL) { }
    }
  };

  G.applySettings = function () {
    var s = S.readSettings() || {};
    // R37：不再强制覆盖玩家的画质选择（无 GPU / 手机也能手动开超高，由引擎内部像素预算 + 自适应降档保帧率）
    // 只在「没有任何画质存档」时按设备给默认档
    var _pr = E.profile || {};
    if (!s.quality) {
      if (_pr.software) { s.quality = 'low'; s.post = false; s.resScale = 0.55; s.viewDist = 380; }
      else if (_pr.mobile) { s.quality = 'medium'; s.post = false; s.resScale = 0.8; s.viewDist = 460; }
      else if (_pr.weak) { s.quality = 'high'; s.post = true; s.viewDist = 720; }
      else { s.quality = 'ultra'; s.post = true; s.viewDist = 1400; }
    }
    // R36/R37：电脑端旧存档一次性升级到「超高画质 + 1400m 远视距 + 高级后期」
    // R59：核显轻薄本升级到「高画质 + 720m」——UHD/610M 级核显跑不动 1.25x 超采样 + 1400m
    if (!_pr.software && !_pr.mobile && !s.qv) {
      s.quality = _pr.weak ? 'high' : 'ultra'; s.post = true; s.viewDist = Math.max(s.viewDist || 720, _pr.weak ? 720 : 1400); s.qv = 37;
      try { S.writeSettings(s); } catch (eM) { }
    }
    if (s.quality) { E.setQuality(s.quality); }
    if (s.fov) { E.settings.fov = s.fov; P.fovBase = s.fov; }
    if (s.bloom !== undefined) E.settings.bloom = s.bloom;
    if (s.post !== undefined) E.settings.post = s.post;
    // 高级画质参数（旧存档没有这些字段时保留引擎默认值）
    ['aa', 'ssaa', 'sharp', 'god', 'flare', 'ssao', 'film', 'ca', 'vig', 'grain', 'sat', 'autoPerf', 'occ', 'horizon', 'horizonDist', 'textures', 'hiWater', 'rainbow', 'hex', 'shadows'].forEach(function (k) { if (s[k] !== undefined) E.settings[k] = s[k]; });
    if (E.settings.shadows === false && E.renderer) { E.renderer.shadowMap.enabled = false; if (XF.sky && XF.sky.sun) XF.sky.sun.castShadow = false; }
    if (XF.core && XF.core.culling) XF.core.culling.setOcc(E.settings.occ !== false);
    if (s.resScale) { E.settings.resScale = s.resScale; E.resize(); }
    else if (E.post && E.post.ready) E.resize();
    if (s.viewDist) E.settings.viewDist = s.viewDist;
    if (s.sens) E.settings.sens = s.sens;
    if (s.audio && A.setVolumes) A.setVolumes(s.audio);
    if (s.timeScale) C.timeScale = s.timeScale;
    if (XF.input) {
      // 旧版设置默认是"不锁定鼠标"（按住拖拽转视角很难受）：没有 lockV2 标记的旧存档一律升级为默认开启指针锁定
      var lockOn = s.lockV2 ? !!s.lock : true;
      XF.input.lockEnabled = lockOn; if (!lockOn) XF.input.releaseLock();
    }
    if (XF.ui && XF.ui.settings && XF.ui.settings.applyUI) XF.ui.settings.applyUI(s);
  };

  // ---- 标题 / 新游戏 / 继续 ----
  G.toTitle = function () {
    mode = 'title'; G.mode = 'title';
    if (UI.phone && UI.phone.open) UI.phone.close();
    if (UI.map && UI.map.vis) UI.map.close();
    if (mode === 'title') { /* noop */ }
    if (XF.ui.settings && XF.ui.settings.vis) XF.ui.settings.close();
    if (XF.ui.bag && XF.ui.bag.open) XF.ui.bag.closeModal();
    if (XF.ui.shop) XF.ui.shop.close && XF.ui.shop.close();
    if (XF.world.transit.riding) XF.world.transit.alight();
    P.hidden = true; P.inputLocked = true; P.cameraLocked = true; P.actor.group.visible = false;
    if (XF.world.interiors.current) XF.world.interiors.current = null;
    if (UI.hud) UI.hud.setVisible(false);
    if (XF.ui.cutscene && XF.ui.cutscene.active) { try { XF.ui.cutscene.skip(); } catch (e) { } }
    if (XF.ui.dialogue && XF.ui.dialogue.isOpen()) XF.ui.dialogue.close();
    if (XF.ui.minigames && XF.ui.minigames.open) XF.ui.minigames.close(false, 0);
    showTitle(true);
    if (A.ready) A.setMood('title');
  };
  G.continueGame = function () {
    // 找最近的一个存档（优先 auto）
    var slots = ['auto', 1, 2, 3, 4, 5], best = null, bestT = 0;
    slots.forEach(function (sl) { var w = S.read(sl); if (w && w.data && (w.t || 0) >= bestT) { bestT = w.t || 0; best = sl; } });
    if (best === null) { if (UI.hud) UI.hud.toast('还没有存档'); return; }
    G.loadFrom(best);
  };

  function showTitle(on) {
    var t = $('title');
    if (on) { t.classList.remove('hidden'); $('btnContinue').classList.toggle('disabled', !S.hasAny()); }
    else t.classList.add('hidden');
  }

  function enterGameFromTitle() {
    showTitle(false);
    mode = 'play'; G.mode = 'play';
    P.inputLocked = false; P.cameraLocked = false;
    if (UI.hud) UI.hud.setVisible(true);
    if (A.ready) { A.setMood('explore'); }
  }

  // ===================== 第四轮 · 开场：小说第一章前半（云上中转站 · 售票大厅 → 候车口 → 信风号 → 方岛）=====================
  var TUT = null;
  G.showTut = function (step, title, desc, keys, autoHide) {
    var b = document.getElementById('tutBanner');
    if (!b) {
      b = document.createElement('div'); b.id = 'tutBanner';
      var ui = document.getElementById('ui'); if (ui) ui.appendChild(b);
    }
    var m = /(\d+)\s*\/\s*(\d+)/.exec(step || '');
    var dots = '';
    if (m) {
      var cur = parseInt(m[1], 10), tot = parseInt(m[2], 10);
      for (var di = 1; di <= tot; di++) dots += '<i class="' + (di < cur ? 'done' : di === cur ? 'now' : '') + '"></i>';
      dots = '<div class="tdots">' + dots + '</div>';
    }
    b.innerHTML = '<div class="tstep">' + step + dots + '</div><div class="ttitle">' + title + '</div><div class="tdesc">' + desc + '</div>' + (keys && keys.length ? '<div class="tkeys">' + keys.map(function (k) { return '<b>' + k + '</b>'; }).join('') + '</div>' : '');
    b.classList.add('on');
    clearTimeout(b._t);
    if (autoHide) b._t = setTimeout(function () { b.classList.remove('on'); }, autoHide);
  };
  G.hideTut = function () { var b = document.getElementById('tutBanner'); if (b) { b.classList.remove('on'); clearTimeout(b._t); } };

  function prologueTargets(lx, lz) { var S = XF.world.transit.SKY; return { x: S.x + lx, z: S.z + lz }; }
  // 小说第一章：天空王国云上车站 · 站外广场自助售票机前，姐姐方佳买三张票 → 跟着进站 → 过闸机 → 候车口看真空管道 → 信风号进站 → 上车去方岛
  var PRO_STEPS = [
    { id: 'move', title: '先熟悉一下走路', desc: '用 <b>W A S D</b> 走动，<b>直接移动鼠标</b>转动视角（点一下画面可重新锁定光标，按 Esc 恢复鼠标），滚轮可以拉近拉远。', keys: ['W', 'A', 'S', 'D', '鼠标'], r: 0 },
    { id: 'ticket', title: '到售票机前 · 看姐姐买票', desc: '买票在<b>车站外面</b>。走到广场上的自助售票机旁，按 <b>E</b>，看方佳姐姐把三张票买好。', keys: ['E'], lx: -32, lz: -107.4, r: 3.9, label: '走到姐姐身边' },
    { id: 'gate', title: '跟着姐姐进站检票', desc: '拿好票，从进站口进站，往东走到检票口，站到闸机通道前，按 <b>E</b> 刷票通过。', keys: ['E'], lx: 38, lz: -1.9, r: 6.2, label: '刷票过闸机' },
    { id: 'wait', title: '去候车口等「信风号」', desc: '检票后往东南走到候车区，站到弧形玻璃墙前——墙那边就是真空管道。走进光圈里等车。', keys: ['W'], lx: 62, lz: 24, r: 6.5, auto: true },
    { id: 'board', title: '走上三号站台 · 登上「信风号」', desc: '信风号进站了，车门和屏蔽门都开了。沿着登车口的扶梯<b>自己走上三号站台</b>，走到 <b>78 号车门</b>前看清方向（同一个站台发两个方向的车），再<b>走进车厢</b>——去方岛。', keys: ['W', 'E'], _walk: 1 }
  ];

  // 云上站和方岛相隔 3000 米：在站里时把整座岛（含 600 万三角面的地形和两万多个装饰）收起来，
  // 在岛上时把云海和站台收起来。否则每帧都在给看不见的东西排序、画阴影——这就是最卡的根源。
  G.setSkyZone = function (on) {
    if (G._skyZone === on) return;
    G._skyZone = on;
    var tr2 = XF.world.transit;
    var keep = new Set();
    [tr2.skySet, tr2.skyTrain, tr2.carriage, tr2.vacTrain, G._proRing, G._proBeam, G._proArrow].forEach(function (o) { if (o) keep.add(o); });
    if (P.actor) keep.add(P.actor.group);
    if (XF.actors.npc) XF.actors.npc.all.forEach(function (r) { if (r.group) keep.add(r.group); });
    E.scene.children.forEach(function (o) {
      if (o.isLight || o.isCamera || o === E.scene) return;
      if (XF.sky && (o === XF.sky.dome || o === XF.sky.cloudSea)) return;
      if (keep.has(o)) return;
      if (o.userData.s2Keep) return;   // R95：S2 空港快线（站前巴士湾/跨云海高架/巴士）在天空区也保持可见
      if (o.userData._zoneVis === undefined) o.userData._zoneVis = o.visible;
      o.visible = on ? false : o.userData._zoneVis;
    });
    if (tr2.skySet) tr2.skySet.visible = on;
    if (XF.sky && XF.sky.cloudSea) XF.sky.cloudSea.visible = on;
    if (tr2.skyTrain) tr2.skyTrain.visible = on && !tr2.skyTrain.userData._gone;
    XF.player.rebuildGrid();
  };

  // 云上站的三条线路：只有共用「云上中转站」的线路才能在本站换乘
  var SKY_LINES = [
    { name: '云上快线', color: '#2ec6e8', stations: ['云上中转站', '方岛'], note: 'G-7 / G-8 次 · 三号站台' },
    { name: '旧址线', color: '#c9a45c', stations: ['云上中转站', '天空王国旧址', '旧都'], note: '每小时一班 · 三号站台' },
    { name: '环岛线', color: '#7fb2d8', stations: ['珊瑚湾', '西岸', '海滨公园', '碧波湾', '东岸', '学院', '数码港', '中心区'], note: '方岛市内线路 · 本站不停靠' }
  ];
  G.installSkyInteractables = function () {
    var S = XF.world.transit.SKY, MZ = 6.6, T = XF.world.transit, H = XF.ui.hud;
    if (G.getInteractable('sky_elevator')) return;
    function dialog(nodes) { XF.ui.dialogue.start(nodes, null, null); }
    function panel(kind) {
      if (!H.stationPanel) return;
      if (kind === 'elevator') {
        var e = T.skyElevator; if (!e) return;
        var P0 = XF.player;
        if (!P0 || Math.abs(P0.x - (S.x + e.x)) > 2.75 || Math.abs(P0.z - (S.z + e.z)) > 2.85) { H.toast('请先走进电梯轿厢，再按面板'); return; }
        var at = Math.abs(e.y - 6.6) < 0.3 ? 2 : 1;
        H.stationPanel({
          title: '电梯 · 选择楼层', sub: '云上中转站 · 站内垂直交通　<span style="color:#0f8fb4">当前：' + (at === 2 ? '2F 换乘夹层' : '1F 站厅层') + '</span>',
          rows: [
            { label: '1F　站厅层', desc: '售票处 · 自助购票终端 · 检票口 · 候车区', value: at === 1 ? '当前楼层' : '下行', active: at === 1, disabled: at === 1, onClick: function () { H.closeStationPanel(); T.callElevator(1); } },
            { label: '2F　换乘夹层', desc: '服务中心 · 换乘口 · 站次表 · 商业', value: at === 2 ? '当前楼层' : '上行', active: at === 2, disabled: at === 2, onClick: function () { H.closeStationPanel(); T.callElevator(2); } }
          ]
        });
      } else if (kind === 'service') {
        H.stationPanel({
          title: '服务中心', sub: '工作人员：您好，这里是云上中转站服务中心，问询、改签、失物招领都可以办理。',
          rows: [
            { label: '问询 · 换乘怎么走', desc: '2F 换乘夹层，只有在本站停靠的线路才能换乘', value: '2F', onClick: function () {
              H.closeStationPanel();
              dialog([{ name: '服务中心', role: '工作人员', text: '换乘口在 2F。云上快线和旧址线都在本站停靠，刷票就能进换乘通道。' },
                { name: '服务中心', role: '工作人员', text: '环岛线是方岛市内线路，本站不停靠——站次表上没写本站的，都换不了。' },
                { name: '小方', role: '心想', text: '原来要看清线路是不是经过这里。' }]);
            } },
            { label: '改签 · G-7 次', desc: '把三张票改到下一班往方岛的列车', value: '免费', onClick: function () {
              H.closeStationPanel();
              dialog([{ name: '服务中心', role: '工作人员', text: 'G-7 次 08:40 开，往方岛，三号站台。要改签的话下一班是 09:30 的 G-9。' },
                { name: '方佳', role: '姐姐', text: '不用改了，我们赶这班。' }]);
            } },
            { label: '失物招领', desc: '今天捡到：一把透明伞、一只方形手套', value: '3 件', onClick: function () {
              H.closeStationPanel();
              dialog([{ name: '服务中心', role: '工作人员', text: '今天捡到一把透明伞和一只方形手套，失主可以凭票来认领。' }]);
            } },
            { label: '无障碍服务', desc: '轮椅坡道 · 电梯优先 · 人工引导', value: '可预约', onClick: function () {
              H.closeStationPanel();
              dialog([{ name: '服务中心', role: '工作人员', text: '西侧电梯直达 2F，扶梯和楼梯也都可以走，需要人工引导随时说。' }]);
            } }
          ]
        });
      } else if (kind === 'transfer') {
        var rows = SKY_LINES.map(function (L) {
          var ok = L.stations.indexOf('云上中转站') >= 0;
          var isSkyLine = L.name === '云上快线';
          return {
            label: '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + L.color + ';margin-right:8px"></span>' + L.name,
            // R76：云上快线是真的可以换乘到天空王国新城站 2F 站台的（之前只弹一句文案，等于去不了）
            desc: isSkyLine ? '本站停靠 · G-8 次换乘「云上快线」→ 天空王国新城站 2F 站台（新生号 1 站台）' : (ok ? '本站停靠 · 共用「云上中转站」，可站内换乘' : '线路不经过本站，无法换乘'),
            value: isSkyLine ? '立即换乘 →' : (ok ? '可换乘' : '不经过本站'), disabled: !ok, active: isSkyLine,
            onClick: function () {
              H.closeStationPanel();
              if (isSkyLine) { if (G.travelToSky) G.travelToSky(); return; }
              dialog([{ name: '换乘口', role: '广播', text: '换乘' + L.name + '的旅客，请沿换乘通道前往对应站台。' },
                { name: '小方', role: '心想', text: L.name + '和云上中转站是同一个站，刷票就能过去。' }]);
            }
          };
        });
        H.stationPanel({ title: '换乘口 · 线路查询', sub: '规则：只有在本站停靠（线路站表包含「云上中转站」）的线路才可以站内换乘。', rows: rows });
      } else if (kind === 'board') {
        var dep = [['08:40', 'G-7', '方岛', '三号站台', '检票中'], ['08:52', 'G-8', '天空王国旧址', '三号站台', '正点'], ['09:06', 'C-2', '珊瑚湾', '四号站台', '正点'], ['09:18', 'C-5', '学院区', '四号站台', '正点'], ['09:30', 'G-9', '方岛', '三号站台', '正点']];
        H.stationPanel({
          title: '站次表 · 云上中转站', sub: '看清终到站和站台再上车：同一条站台会发不同方向的列车。',
          rows: dep.map(function (d, i) {
            return {
              label: d[0] + '　' + d[1] + '　→　' + d[2], desc: d[3] + ' · ' + d[4], value: i === 0 ? '下一班' : '', active: i === 0,
              onClick: function () {
                H.closeStationPanel();
                if (i === 0) XF.ui.hud.toast('G-7 次 08:40 开往<b>方岛</b>，三号站台正在检票', 3600);
                else XF.ui.hud.toast(d[1] + ' 次开往<b>' + d[2] + '</b>，' + d[3] + ' ' + d[4], 3000);
              }
            };
          })
        });
      } else if (kind === 'ticket') {
        H.stationPanel({
          title: '售票窗口', sub: '窗口只办理当日票；自助终端可以买 G-7 次。',
          rows: [
            { label: '买票 · 三张到方岛', desc: 'G-7 次 08:40，三号站台', value: '¥ 36', onClick: function () { H.closeStationPanel(); dialog([{ name: '售票员', text: '往方岛的三张票，08:40 的 G-7 次，三号站台，靠窗。' }]); } },
            { label: '退票 / 改签', desc: '开车前 15 分钟可办理', value: '窗口', onClick: function () { H.closeStationPanel(); dialog([{ name: '售票员', text: '改签请到 2F 服务中心，或者在自助终端上操作。' }]); } }
          ]
        });
      }
    }
    // 电梯（轿厢内的面板）
    G.registerInteractable({
      id: 'sky_elevator', getPos: function () { var e = T.skyElevator; return e ? { x: S.x + e.x, z: S.z + e.z, y: S.y + e.y + 0.9 } : null; },
      r: 3.6, label: '按下电梯面板', action: function () { panel('elevator'); }
    });
    // 2F 服务中心
    G.registerInteractable({ id: 'sky_service', x: S.x - 24, z: S.z - 34.4, y: S.y + MZ + 0.9, r: 3.4, label: '服务中心 · 问询', action: function () { panel('service'); } });
    // 2F 换乘口
    G.registerInteractable({ id: 'sky_transfer', x: S.x - 5.25, z: S.z - 25.0, y: S.y + MZ + 0.9, r: 4.4, label: '换乘口 · 查询换乘', action: function () { panel('transfer'); } });
    // 2F 站次表
    G.registerInteractable({ id: 'sky_board', x: S.x - 46, z: S.z - 37.6, y: S.y + MZ + 0.9, r: 4.8, label: '查看站次表', action: function () { panel('board'); } });
    // 1F 售票窗口
    G.registerInteractable({ id: 'sky_ticket', x: S.x - 48, z: S.z - 34.0, y: S.y + 0.9, r: 3.0, label: '售票窗口', action: function () { panel('ticket'); } });
    // 检票员
    G.registerInteractable({
      id: 'sky_inspector', npcId: 'open_inspector', r: 3.6, label: '和检票员说话',
      action: function () {
        dialog([{ name: '检票员', role: '车站', text: '票拿好，站进黄线里刷一下就行。看清楚是 G-7 次——同一条站台还会发反方向的 G-8。' },
          { name: '小方', role: '心想', text: '同一个站台，方向不一样……得看站次表。' }]);
      }
    });
  };

  // R76：天空王国 ⇄ 云上中转站 / 方岛 的真实乘降（补全「真空管道列车 → 天空王国」的最后一环）
  G.travelToSky = function () {
    var P0 = XF.player, SK = XF.world.skycity, H2 = XF.ui.hud;
    if (!P0 || !SK) return;
    if (!G.getInteractable('sky_transfer')) { try { G.installSkyInteractables(); } catch (eIS) { } }
    SK.wasIn = false;   // 防止「掉下云端」保护把刚上车的玩家拽回广场
    if (G.setSkyZone) G.setSkyZone(false);
    P0.teleport(SK.x - 10, SK.y + 9.06, SK.z - 178, -Math.PI / 2, true);
    if (P0.snapCamera) P0.snapCamera();
    if (H2 && H2.toast) H2.toast('🚄 云上快线 G-8 次已抵达「天空王国 · 新城站」2F 站台（新生号 1 站台就在前面）', 4200);
    if (XF.audio && XF.audio.ready) XF.audio.sfx('chime');
  };
  G.rideSkyTrain = function (to) {
    var VAC = XF.transport && XF.transport.routes ? XF.transport.routes.vac : null;
    var P0 = XF.player, H2 = XF.ui.hud, SK = XF.world.skycity;
    if (!VAC || !VAC.arrive) return;
    // 关键：清掉天空王国的「掉下云端」标记——否则列车刚把玩家送回方岛/云上站（y<280），
    // 天空王国的保护逻辑会误判为踩空掉下云端，又把玩家瞬移回天空王国广场
    if (SK) SK.wasIn = false;
    if (to === 'fang') {
      if (G.setSkyZone) G.setSkyZone(false);
      VAC.arrive[0]();
    } else {
      if (!G.getInteractable('sky_transfer')) { try { G.installSkyInteractables(); } catch (eIS2) { } }
      VAC.arrive[1]();   // 云上中转站 2F 站台（旁边就是信风号登车口 / 换乘口）
    }
    if (P0 && P0.snapCamera) P0.snapCamera();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('chime');
  };

  G.startPrologue = function () {
    var tr = XF.world.transit, N = XF.actors.npc, S = tr.SKY, sky = XF.sky;
    G.setSkyZone(true);
    // 开场只留教程用的「信风号」外观车；真实的真空管道列车收起来，别和教程车叠在一起
    if (tr.vacTrain) tr.vacTrain.visible = false;
    mode = 'opening'; G.mode = 'opening';
    document.body.classList.add('prologue');
    G.state = defaultState(); G.state.flags = G.state.flags || {};
    G.discovered = {}; G.setNav(null);
    C.setDate(2026, 7, 18, 8, 20); C.setWeather('sunny', false);
    if (sky && sky.cloudSea) sky.cloudSea.visible = true;
    if (XF.world.interiors.current) XF.world.interiors.current = null;
    if (XF.ui.hud) { XF.ui.hud.setVisible(true); XF.ui.hud.hideInteract(); }
    G._proActors = G._proActors || [];
    // 站外自助售票机前：只有方佳（姐姐）和小方、方琪三兄妹——按小说原文，爸妈是在方岛出站口接站的
    var cast = [
      ['fangjia', -30.4, -105.3, 0.32],
      ['fangqi', -30.3, -112.3, 3.35]
    ];
    cast.forEach(function (c) {
      var id = 'open_' + c[0];
      if (!N.get(id)) N.spawn(E.scene, id, S.x + c[1], S.z + c[2], { ry: c[3], y: S.y + 0.02, actor: XF.actors.createFromProfile(c[0]), noLabel: true });
      else { N.place(id, S.x + c[1], S.z + c[2], c[3], S.y + 0.02); N.setVisible(id, true); }
      var rc = N.get(id); if (rc && rc.sprite) rc.sprite.visible = false;
      if (G._proActors.indexOf(id) < 0) G._proActors.push(id);
    });
    // 爸妈（刘方伟 / 周方零）不在云上站——按小说原文他们在方岛中央车站出站口接站：先建好、藏到方岛出站口，到站时再亮相
    [['mom', 10.2, -99.6, 0.08], ['dad', 13.4, -100.0, -0.1]].forEach(function (c) {
      var id = 'open_' + c[0];
      if (!N.get(id)) N.spawn(E.scene, id, c[1], c[2], { ry: c[3], y: 0.2, actor: XF.actors.createFromProfile(c[0]), noLabel: true, hidden: true });
      var rcq = N.get(id); if (rcq) { rcq.hidden = true; rcq.group.visible = false; if (rcq.sprite) rcq.sprite.visible = false; }
      if (G._proActors.indexOf(id) < 0) G._proActors.push(id);
    });
    // 站外广场 + 站内 + 候车口等车的商务方：全部是随机生成的「方族方块」路人（蓝白色系），
    // 不拿小说里有名有姓的角色去套路，头顶一律不挂名牌
    var DN = XF.data.npc;
    var extras = [
      ['open_biz', 58, 19.5, 0.35],
      // R95：三号站台上候车的旅客（第 6 位 = 站台面高 6.6；车停稳后会真的走到各车门口上车）
      ['open_pass0', 57.6, 35.4, 0.6, 6.6], ['open_pass1', 66.3, 35.9, 0.35, 6.6], ['open_pass2', 70.2, 35.1, -0.25, 6.6], ['open_pass3', 82.6, 35.7, 0.25, 6.6],
      ['open_pass4', -18, 4, 1.2], ['open_pass5', 86.4, 36.2, 0.15, 6.6], ['open_pass6', 93.2, 35.3, -0.3, 6.6], ['open_pass7', 22, -24, 1.5],
      ['open_pass8', -44, 10, 0.9], ['open_pass9', 100.5, 35.8, 0.3, 6.6], ['open_pass10', -8, -30, 0.2], ['open_pass11', 12, 12, 3.0],
      ['open_pass12', 44, -20, 1.1], ['open_pass13', 106.2, 34.9, -0.15, 6.6],
      // 站外广场：买票、进站、等人
      ['open_pass14', -47, -95, 0.8], ['open_pass15', -39.2, -107.2, 2.6], ['open_pass16', -23.8, -107.4, 2.9], ['open_pass17', -4, -88, 0.3],
      ['open_pass18', 18, -74, 1.2], ['open_pass19', -22, -72, 2.2], ['open_pass20', 34, -96, 3.4], ['open_pass21', 6, -122, 0.5],
      ['open_pass22', -10, -76, 1.0], ['open_pass23', 42, -70, 2.4]
    ];
    extras.forEach(function (c, pidx) {
      var id = c[0];
      if (!N.get(id)) {
        var pp = DN.randomPasser(100 + pidx);
        if (id === 'open_biz') { pp.accessories = ['cap_grey']; pp.height = 1.12; pp.hair = 'short'; pp.idle = 'phone'; }
        DN.npcs[pp.id] = pp;
        N.spawn(E.scene, id, S.x + c[2], S.z + c[3], { ry: c[4], y: S.y + (c[5] || 0) + 0.02, actor: XF.actors.createFromProfile(pp.id), noLabel: true });
      } else { N.place(id, S.x + c[2], S.z + c[3], c[4], S.y + (c[5] || 0) + 0.02); N.setVisible(id, true); }
      var rc2 = N.get(id); if (rc2 && rc2.sprite) rc2.sprite.visible = false;
      if (G._proActors.indexOf(id) < 0) G._proActors.push(id);
    });
    // 站务人员：闸机口的检票员、2F 服务中心站务员、夹层上的旅客
    var staff = [
      ['open_inspector', { name: '检票员', color: 0x1f5f8a, scale: 1.06, acc: 'cap', accColor: 0x0d3a58 }, 40.0, -6.3, -1.57, 0],
      ['open_service', { name: '站务员', color: 0x2a7fa0, scale: 1.0, acc: 'ribbon', accColor: 0xbfe9f7 }, -24, -38.4, 0.05, 6.62],
      ['open_mztraveler0', { name: '旅客', color: 0x5cb8e4, scale: 0.98, acc: 'cap', accColor: 0x5d6b78 }, -10.5, -24.6, 0.4, 6.62],
      ['open_mztraveler1', { name: '旅客', color: 0x6cc6ea, scale: 0.94, acc: 'hairpin', accColor: 0xd8b0c0 }, -1.5, -33.4, 2.7, 6.62],
      ['open_mztraveler2', { name: '旅客', color: 0x45a8dc, scale: 1.02, acc: 'glasses', accColor: 0x33484f }, -34, -33.6, 1.5, 6.62]
    ];
    staff.forEach(function (c) {
      var id = c[0];
      if (!N.get(id)) N.spawn(E.scene, id, S.x + c[2], S.z + c[3], { ry: c[4], y: S.y + c[5] + 0.02, actor: new XF.actors.FangActor(c[1]), noLabel: true });
      else { N.place(id, S.x + c[2], S.z + c[3], c[4], S.y + c[5] + 0.02); N.setVisible(id, true); }
      var rc3 = N.get(id); if (rc3 && rc3.sprite) rc3.sprite.visible = false;
      if (G._proActors.indexOf(id) < 0) G._proActors.push(id);
    });
    try { G.installSkyInteractables(); } catch (eIS) { console.error('[prologue] installSkyInteractables', eIS); }
    N.all.forEach(function (r) {
      if (r.id.indexOf('open_') !== 0 && !r.hidden) { r._openHide = true; r._wasHidden = r.hidden; r.group.visible = false; r.hidden = true; }
    });
    // R95：信风号先停在管道西端（x=-24，车头朝东正对站台），候车口看到它从西边滑进站
    if (tr.skyTrain) tr.skyTrain.position.x = -24;
    tr.skyPSDK = 0;
    // 玩家站在售票机北侧的广场上、背对方岛方向：正对着「自助售票处」和远处的大屋顶车站
    P.hidden = false; P.inputLocked = false; P.cameraLocked = false; P.firstPerson = false;
    P.teleport(S.x - 33.4, S.y + 0.06, S.z - 114.8, 3.56, true);
    P.pitch = 0.12;
    P.snapCamera();
    // 地面目标光环 + 竖直光柱 + 头顶指路箭头
    if (!G._proRing) {
      var ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.55, 36), new THREE.MeshBasicMaterial({ color: 0x17b3dc, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.visible = false; E.scene.add(ring); G._proRing = ring;
      var beam = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x35d6ff, transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      beam.visible = false; E.scene.add(beam); G._proBeam = beam;
      var arrow = new THREE.Group();
      var cone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 4), new THREE.MeshBasicMaterial({ color: 0x2fd4ff, transparent: true, opacity: 0.92, depthWrite: false }));
      cone.rotation.x = Math.PI / 2; arrow.add(cone);
      var tail = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.19, 0.19), new THREE.MeshBasicMaterial({ color: 0x2fd4ff, transparent: true, opacity: 0.9, depthWrite: false }));
      tail.position.z = -0.22; arrow.add(tail);
      arrow.visible = false; E.scene.add(arrow); G._proArrow = arrow;
    }
    G._proRing.visible = false; G._proBeam.visible = false; G._proArrow.visible = false;
    G.prologue = { active: true, step: 0, startX: P.x, startZ: P.z, t: 0, moved: 0, stage: '', stageT: 0, trainT: 0 };
    G.showTut('新手教学 1 / 5', PRO_STEPS[0].title, PRO_STEPS[0].desc, PRO_STEPS[0].keys);
    if (A.ready) { A.setMood('explore'); }
  };

  // 把一个目标点标记出来：地面脉冲光环 + 竖直光柱
  function placeMarker(x, z, vis) {
    var S = XF.world.transit.SKY;
    if (!G._proRing) return;
    G._proRing.visible = vis;
    if (G._proBeam) G._proBeam.visible = false;      // 不再竖一根通天光柱挡镜头
    if (G._proArrow) G._proArrow.visible = false;    // 也去掉头顶悬浮的那个菱形箭头
    G._proRing.position.set(x, S.y + 0.08, z);
    G._proRing.scale.setScalar(1 + Math.sin(performance.now() * 0.005) * 0.12);
    G._proTarget = { x: x, z: z };
  }
  // 头顶指路箭头已取消（改用地面光圈 + 屏幕指引），保留函数空跑避免旧调用报错
  function updateArrow() {
    if (G._proArrow) G._proArrow.visible = false;
  }

  // R95：车停稳后，站台上候车的旅客真的走到各自车门口上车；站厅里的商务方走到玻璃墙前目送
  function boardCrowd() {
    var S = XF.world.transit.SKY, N = XF.actors.npc;
    var doors = [53, 65, 78, 90, 102, 114];
    ['open_pass0', 'open_pass1', 'open_pass2', 'open_pass3', 'open_pass5', 'open_pass6', 'open_pass9', 'open_pass13'].forEach(function (id, i) {
      var r = N.get(id); if (!r || r.hidden || r.y < S.y + 5) return;
      r.wanderR = 0; r.wanderT = 0; r.faceT = 99;
      r.tx = S.x + doors[i % doors.length] - 0.36;
      r.tz = S.z + 39.1;
      r.moving = true; r._board = true; r._boardT = 0;
    });
    var bz = N.get('open_biz');
    if (bz && !bz.hidden && bz.y < S.y + 5) {
      bz.wanderR = 0; bz.wanderT = 0; bz.faceT = 99;
      bz.tx = S.x + 74.8; bz.tz = S.z + 29.2; bz.moving = true; bz._board = true; bz._boardT = 0; bz._boardStay = true;
    }
  }
  function updateCrowd(dt) {
    var N = XF.actors.npc;
    for (var i = 0; i < N.all.length; i++) {
      var r = N.all[i];
      if (!r._board || r.hidden) continue;
      var d = Math.hypot(r.tx - r.x, r.tz - r.z);
      if (d < (r._boardStay ? 1.6 : 0.55)) {
        r.moving = false;
        if (r._boardStay) { r._board = false; continue; }
        r._boardT = (r._boardT || 0) + dt;
        if (r._boardT > 0.35) { r._board = false; r.hidden = true; r.group.visible = false; }
      } else if (!r.moving) r.moving = true;
    }
  }

  // R95：玩家真的走进「信风号」车厢后触发过场（不再按 E 瞬移进车）
  function startRideCine() {
    var pro = G.prologue, P0 = P;
    if (!pro || !pro.active || pro._riding) return;
    pro._riding = true;
    pro.active = false;
    if (G._proRing) G._proRing.visible = false;
    if (G._proArrow) G._proArrow.visible = false;
    if (G._proBeam) G._proBeam.visible = false;
    G.hideTut(); if (UI.hud) UI.hud.hideInteract();
    G.state.flags.boughtTicket = true;
    P0.hidden = true; P0.inputLocked = true; P0.vx = P0.vz = 0;
    if (A.ready) A.sfx('train');
    var finish = function () {
      G.prologue = null;
      document.body.classList.remove('prologue');
      mode = 'play'; G.mode = 'play';
      P0.hidden = false; P0.inputLocked = false; P0.cameraLocked = false;
      if (XF.world.interiors.current) XF.world.interiors.current = null;
      P.teleport(11.0, 0.2, -92, 0.2, true);
      P.pitch = 0.2;
      P0.snapCamera();
      if (UI.hud) UI.hud.setVisible(true);
      if (A.ready) A.setMood('explore');
      // 方岛中央车站出站口：按小说原文——爸妈（刘方伟、周方零）等在接站人群最前面；姐姐、妹妹走在小方身边
      var N2 = XF.actors.npc;
      var arr = [['open_mom', 10.2, -99.6, 0.08], ['open_dad', 13.4, -100.0, -0.1], ['open_fangjia', 7.2, -95.2, 0.45], ['open_fangqi', 14.4, -94.6, -0.45]];
      arr.forEach(function (c) { if (N2.get(c[0])) { N2.place(c[0], c[1], c[2], c[3], 0.2); N2.setVisible(c[0], true); } });
      // 云上站的其他旅客留在云上（但岛上的居民要恢复，否则整个方岛会空无一人）；留在方岛的爸妈姐妹不隐藏
      G._proActors.forEach(function (id) {
        if (id.indexOf('open_') !== 0 || !N2.get(id)) return;
        for (var ci = 0; ci < arr.length; ci++) if (arr[ci][0] === id) return;
        N2.setVisible(id, false);
      });
      N2.all.forEach(function (r) { if (r._openHide) { r._openHide = false; r.hidden = !!r._wasHidden; r.group.visible = !r.hidden; } });
      // 离开云上站：把云海和站台收起来，站内设施的交互点也一起撤掉
      var tr2 = XF.world.transit;
      if (tr2.skySet) tr2.skySet.visible = false;
      // 教程专用的信风号退休；真实信风号恢复（之后在方岛/云上站正常乘降）
      if (tr2.skyTrain) { tr2.skyTrain.userData._gone = true; tr2.skyTrain.visible = false; }
      tr2.skyPSDK = 0;
      if (tr2.vacTrain) tr2.vacTrain.visible = true;
      if (XF.sky && XF.sky.cloudSea) XF.sky.cloudSea.visible = false;
      G.interactables = G.interactables.filter(function (it) { return it.id.indexOf('sky_') !== 0; });
      if (UI.hud) UI.hud.closeStationPanel();
      G.setSkyZone(false);
      G._familyWait = { t: 0 };
      var st2 = ST();
      st2.startChapter(0);
      G.showTut('新手教学 5 / 5 · 方岛到了', '爸妈在接站口等你', '还没走到闸机，小方就一眼看到了等在接站人群最前面的那两个身影。走过去和爸妈说句话吧！<br><b>Shift</b> 跑/走切换 · <b>空格</b> 跳跃 · <b>E</b> 互动 · <b>M</b> 地图 · <b>P</b> 手机 · <b>F</b> 相机 · <b>Esc</b> 设置', ['Shift', '空格', 'E', 'M', 'P', 'F', 'Esc'], 14000);
      G.autoSave();
    };
    var st = ST();
    try { st.playRide(finish); } catch (e) { console.error('ride cine error', e); finish(); }
  }

  function prologueTick(dt, just) {
    var pro = G.prologue, tr = XF.world.transit, S = tr.SKY, P0 = P;
    if (!pro || !pro.active) return false;
    pro.t += dt;
    updateArrow();
    updateCrowd(dt);
    // 教程期间真实信风号保持隐藏（它的停靠点和教程登车口几乎重合，露出来会叠车）
    if (tr.vacTrain && tr.vacTrain.visible) tr.vacTrain.visible = false;
    // R95：信风号停稳后，三号站台 78 号门 PSD 屏蔽门与列车门一起滑开（updateVac 里按 tr.skyPSDK 驱动门叶/碰撞）
    if (pro.arrived) tr.skyPSDK = Math.min(1, (tr.skyPSDK || 0) + dt * 1.15);
    // 救援：误上了真实信风号（真空管道线）→ 接回三号站台登车口（扶梯口），继续教程第 5 步，别把第一章卡死
    function proRescue(txt) {
      pro.step = 4; pro.stage = ''; pro._deckTip = false; pro._inT = 0;
      if (!pro.arrived) {
        pro.arrived = true; tr.skyPSDK = 1;
        if (tr.skyTrain) tr.skyTrain.position.x = tr.skyTrainHome || 96;
        boardCrowd();
        var fjR = XF.actors.npc && XF.actors.npc.get('open_fangjia');
        if (fjR) XF.actors.npc.place('open_fangjia', S.x + 80.6, S.z + 35.4, -1.05, S.y + 6.62);
      }
      var rb = prologueTargets(74, 25.6);
      P0.teleport(rb.x, S.y + 0.08, rb.z, Math.PI, true);
      if (UI.hud) { UI.hud.hideInteract(); UI.hud.toast(txt || '已回到三号站台登车口 · 沿扶梯走上站台，走进「信风号」'); }
      G.showTut('新手教学 5 / 5', PRO_STEPS[4].title, PRO_STEPS[4].desc, PRO_STEPS[4].keys);
      if (G._proRing) { G._proRing.visible = true; G._proRing.position.set(rb.x, S.y + 0.08, rb.z - 0.4); }
    }
    if (P0.riding && P0.riding.route && P0.riding.route.kind === 'vac') {
      try { XF.transport.alight(P0.riding.route); } catch (eR) { console.error('[prologue] 救援下车失败', eR); }
      if (P0.riding) P0.riding = null;
      proRescue('已回到三号站台登车口 · 沿扶梯走上站台，走进「信风号」');
    }
    // 兜底：教程期间人被带到云上站范围外（岛/半空），直接接回登车口，避免第一章永久卡住
    if (!P0.riding && Math.hypot(P0.x - S.x, P0.z - S.z) > 420) {
      proRescue('已把你接回云上中转站 · 扶梯口，沿扶梯走上三号站台');
    }
    // —— 站内设施：电梯面板 / 服务中心 / 换乘口 / 站次表 / 售票窗口 / 检票员 ——
    if (UI.hud.stationOpen) {
      P0.vx = P0.vz = 0;
      if (just['Escape'] || just['KeyE']) UI.hud.closeStationPanel();
      return true;
    }
    if (tr.skyElevator && tr.skyElevator.state !== 'idle') { UI.hud.hideInteract(); return true; }
    // ===== R95 第 5 步：真实走上三号站台 → 走到 78 号车门 → 走进「信风号」车厢（不瞬移）=====
    if (PRO_STEPS[pro.step] && PRO_STEPS[pro.step].id === 'board') {
      var onDeck = P0.y > S.y + 6.1 && P0.z > S.z + 33.0;
      var mkX = onDeck ? S.x + 77.3 : S.x + 74, mkZ = onDeck ? S.z + 36.2 : S.z + 25.4;
      if (G._proRing) {
        G._proRing.visible = true;
        G._proRing.position.set(mkX, S.y + (onDeck ? 6.69 : 0.09), mkZ);
        G._proRing.scale.setScalar(1 + Math.sin(performance.now() * 0.005) * 0.12);
        G._proTarget = { x: mkX, z: mkZ };
      }
      // 第一次走上站台：提示 + 把妹妹放到站台上
      if (onDeck && !pro._deckTip) {
        pro._deckTip = true;
        if (UI.hud) UI.hud.toast('三号站台到了 · 往东几步就是 <b>78 号车门</b>（G-7 次 → 方岛）；同一站台还发反方向的 G-8，别上错车', 4800);
        var fq2 = XF.actors.npc && XF.actors.npc.get('open_fangqi');
        if (fq2 && !fq2.hidden && fq2.y < S.y + 5) XF.actors.npc.place('open_fangqi', S.x + 76.2, S.z + 35.0, 0.62, S.y + 6.62);
      }
      // 站台上走到 78 号车门前 → 可（不强制）按 E 看方向牌；直接走进车厢也行
      var nearDoor = onDeck && Math.abs(P0.x - (S.x + 78)) < 2.6 && P0.z > S.z + 34.0 && P0.z < S.z + 37.35;
      // 走进车厢（越过门线、踩进车内过道）
      var inside = P0.y > S.y + 6.35 && P0.z > S.z + 38.5 && Math.abs(P0.x - (S.x + 78)) < 1.3;
      if (inside) {
        pro._inT = (pro._inT || 0) + dt;
        if (pro._inT > 0.22) { startRideCine(); return true; }
      } else pro._inT = 0;
      if (!nearDoor) { UI.hud.hideInteract(); return true; }
      UI.hud.showInteract(pro.boardOk ? '走进「信风号」车厢 →' : '看清方向：G-7 次「信风号」· 方岛（E）');
      if (just['KeyE'] || (I.wasPressed && I.wasPressed('interact'))) {
        UI.hud.hideInteract();
        if (A.ready) A.sfx('ui');
        if (UI.hud.stationPanel) {
          UI.hud.stationPanel({
            title: '三号站台 · 78 号车门',
            sub: '同一个站台会发两个方向的车。看清终到站再上车——这列车头朝东，开往方岛。',
            rows: [
              { label: '→ 方岛　G-7 次', desc: '08:40 发车 · 三号站台 78 号门 · 屏蔽门与车门已开', value: '往方岛', active: true, onClick: function () {
                UI.hud.closeStationPanel(); pro.boardOk = true;
                if (A.ready) A.sfx('chime');
                if (UI.hud) UI.hud.toast('就是这班——<b>走进车厢</b>，找个靠窗的位置', 3600);
              } },
              { label: '← 天空王国旧址　G-8 次', desc: '08:52 发车 · 反方向 · 这列车不到', value: '别上错', onClick: function () {
                UI.hud.closeStationPanel();
                if (UI.hud) UI.hud.tip('这是反方向的 G-8 次——去方岛要坐 <b>G-7</b>，站台吊牌和车门上都写着呢。', 3400);
              } }
            ]
          });
        }
        if (I.flush) I.flush();
        return true;
      }
      return true;
    }
    var stepNow = PRO_STEPS[pro.step], stepTg = null, inStepRange = false;
    if (stepNow && stepNow.lx !== undefined) {
      stepTg = prologueTargets(stepNow.lx, stepNow.lz);
      inStepRange = Math.hypot(P0.x - stepTg.x, P0.z - stepTg.z) < stepNow.r;
    }
    var stnIt = inStepRange ? null : G.nearestInteractable();
    // 教程期间不闲聊：闲聊面板会暂停教程，还会把 E 抢走，导致第一章永远开不了
    if (stnIt && String(stnIt.id || '').indexOf('fc_talk') === 0) stnIt = null;
    // 没站在步骤目标里时，站内设施提示优先（否则每帧被教程的 hideInteract 抹掉）
    function hideI() { if (!stnIt) UI.hud.hideInteract(); }
    if (stnIt) {
      UI.hud.showInteract(stnIt.label + '（E）');
      if (just['KeyE'] || (I.wasPressed && I.wasPressed('interact'))) {
        UI.hud.hideInteract();
        P0.vx = P0.vz = 0;
        if (A.ready) A.sfx('ui');
        stnIt.action();
        if (I.flush) I.flush();
        return true;
      }
    }
    // 掉下云海 → 拉回安全位置
    if (P0.y < S.y - 7) {
      var back = G._proLast ? { x: S.x - 32, z: S.z - 107 } : { x: S.x - 32, z: S.z - 108 };
      P0.teleport(back.x, S.y + 0.08, back.z, P0.yaw, true);
      if (UI.hud) UI.hud.tip('小心，别掉下云海——已把你送回站前广场。', 2600);
    }
    // 妹妹方琪：一直跟在哥哥身后半步（不穿模、不挡视线）
    (function () {
      var fq = XF.actors.npc && XF.actors.npc.get('open_fangqi');
      if (!fq || fq.hidden || fq.y > S.y + 5) return;   // 已经站到三号站台上了（第 5 步接管站位）
      if (P0.y > S.y + 1.2) { fq.ry = Math.PI; return; } // 哥哥正在爬扶梯：妹妹在扶梯口下面等
      var sy = Math.sin(P0.yaw), cy = Math.cos(P0.yaw);
      var fx2 = P0.x + 1.35 * sy + 0.95 * cy, fz2 = P0.z + 1.35 * cy - 0.95 * sy;
      var near = Math.hypot(fx2 - fq.x, fz2 - fq.z) < 9;
      var kf = near ? Math.min(1, dt * 4.5) : 1;
      fq.x += (fx2 - fq.x) * kf; fq.z += (fz2 - fq.z) * kf;
      var wantRy = P0.yaw + Math.PI, dry = wantRy - fq.ry;
      while (dry > Math.PI) dry -= Math.PI * 2; while (dry < -Math.PI) dry += Math.PI * 2;
      fq.ry += dry * Math.min(1, dt * 8);
    })();
    // 购票终端在姐姐操作时闪一下
    if (tr.tvmScreen) {
      var glow = pro.step === 1 ? (0.55 + 0.45 * Math.abs(Math.sin(pro.t * 2.2))) : 1;
      tr.tvmScreen.color.setRGB(glow, glow, glow);
    }
    // 信风号进站动画
    if (pro.stage === 'arrive') {
      pro.trainT += dt;
      if (pro.trainFrom === undefined) pro.trainFrom = tr.skyTrain ? tr.skyTrain.position.x : 300;
      var k = Math.min(1, pro.trainT / 6.2), e = 1 - Math.pow(1 - k, 3);
      if (tr.skyTrain) tr.skyTrain.position.x = pro.trainFrom + ((tr.skyTrainHome || 90) - pro.trainFrom) * e;
      if (k >= 1) {
        pro.stage = 'arrived'; pro.arrived = true;
        if (A.ready) A.sfx('chime');
        if (UI.hud) UI.hud.toast('「信风号」稳稳停靠在三号站台，<b>78 号车门</b>屏蔽门正在打开');
        // 站台上候车的旅客真的走向各自车门上车
        boardCrowd();
      }
    }
    var step = PRO_STEPS[pro.step];
    if (!step) return true;
    if (step.id === 'move') {
      var d = Math.hypot(P0.x - pro.startX, P0.z - pro.startZ);
      if (d > pro.moved) pro.moved = d;
      var tgt0 = prologueTargets(-32, -107.4);
      placeMarker(tgt0.x, tgt0.z, true);
      if (pro.moved > 3.4 || pro.t > 16) {
        pro.step = 1; var s1 = PRO_STEPS[1];
        G.showTut('新手教学 2 / 5', s1.title, s1.desc, s1.keys);
        var tg = prologueTargets(s1.lx, s1.lz); placeMarker(tg.x, tg.z, true);
        if (UI.hud) UI.hud.toast('走得很稳！去<b>自助售票机</b>找姐姐');
      }
      if (UI.hud) hideI();
      return true;
    }
    // 候车：走到光圈自动触发对话 + 广播 + 进站
    if (step.id === 'wait') {
      var tw = prologueTargets(step.lx, step.lz);
      placeMarker(tw.x, tw.z, pro.stage === '');
      var dw = Math.hypot(P0.x - tw.x, P0.z - tw.z);
      if (pro.stage === '' && dw < step.r) {
        pro.stage = 'talk';
        UI.hud.hideInteract();
        var nodes = [
          { name: '小方', role: '心想', text: '弧形玻璃墙的另一边，是一条向前延伸、渐渐没入远处明亮光线的真空管道。' },
          { name: '商务方', role: '也在等车', text: '小朋友第一次坐？全程真空环境，超导磁悬浮推进，从天空王国旧址到方岛，十个小时左右，安稳得很。' },
          { name: '小方', text: '……十个小时？' },
          { name: '商务方', role: '也在等车', text: '放松，跟坐在家里沙发上差不多。就是风景特别好——云海就在你脚底下。' },
          { name: '方琪', role: '妹妹', text: '哥哥快看！管道里有银蓝色的光跑过去了！好快好快！' }
        ];
        XF.ui.dialogue.start(nodes, function () {
          pro.stage = 'bcast'; pro.stageT = 0;
          if (UI.hud) UI.hud.toast('广播：<b>前往方岛的 G-7 次「信风号」列车即将进站，请前往三号站台的旅客做好准备。</b>', 5200);
          if (A.ready) { A.sfx('chime'); }
        }, null);
        return true;
      }
      if (pro.stage === 'bcast') {
        pro.stageT += dt;
        if (pro.stageT > 3.4) { pro.stage = 'arrive'; pro.trainT = 0; if (A.ready) A.sfx('train'); }
        return true;
      }
      if (pro.stage === 'arrived') {
        pro.step = 4; pro.stage = ''; pro._deckTip = false; pro._inT = 0;
        var s5 = PRO_STEPS[4];
        G.showTut('新手教学 5 / 5', s5.title, s5.desc, s5.keys);
        if (UI.hud) UI.hud.toast('车门开了——从背后<b>登车口的扶梯走上去</b>，上三号站台，走进「信风号」', 4200);
        // 姐姐已经先上了三号站台，在 78 号车门旁等我们
        var fjA = XF.actors.npc && XF.actors.npc.get('open_fangjia');
        if (fjA) XF.actors.npc.place('open_fangjia', S.x + 80.6, S.z + 35.4, -1.05, S.y + 6.62);
        if (A.ready) A.sfx('door');
        return true;
      }
      if (UI.hud) hideI();
      return true;
    }
    var tgt = prologueTargets(step.lx, step.lz);
    G._proLast = { x: tgt.x, z: tgt.z };
    placeMarker(tgt.x, tgt.z, true);
    var dist = Math.hypot(P0.x - tgt.x, P0.z - tgt.z);
    if (dist < step.r) {
      UI.hud.showInteract(step.label + '（E）');
      if (just['KeyE'] || (I.wasPressed && I.wasPressed('interact'))) {
        UI.hud.hideInteract();
        if (step.id === 'ticket') {
          G.state.flags.boughtTicket = true;
          if (A.ready) A.sfx('ui');
          var nodes2 = [
            { name: '小方', text: '姐，这车站也太大了吧？光是大屋顶就比我们整个街区还高……' },
            { name: '方佳', role: '姐姐', text: '那当然。方岛是现在最主要的聚居地和开发中心，每天来往的人流和物资吞吐量都很惊人。' },
            { name: '方佳', role: '姐姐', text: '三张票，买好了——G-7 次，二十分钟后发车，都是靠窗的。' },
            { name: '小方', role: '心想', text: '三张薄如蝉翼、泛着珍珠光泽的透明卡片，被姐姐一人一张塞到手里。' },
            { name: '方琪', role: '妹妹', text: '谢谢姐姐！哥哥你看，这票像小冰块一样，凉凉的、亮亮的！' },
            { name: '方佳', role: '姐姐', text: '票收好，一人一张。琪琪跟紧哥哥，别走散——走，从进站口进去，去三号站台。' }
          ];
          XF.ui.dialogue.start(nodes2, function () {
            pro.step = 2; var s2 = PRO_STEPS[2];
            G.showTut('新手教学 3 / 5', s2.title, s2.desc, s2.keys);
            var tg2 = prologueTargets(s2.lx, s2.lz); if (G._proRing) placeMarker(tg2.x, tg2.z, true);
            // 姐姐先走一步，在进站口里面等我们
            var fj = XF.actors.npc.get('open_fangjia');
            if (fj) { XF.actors.npc.place('open_fangjia', S.x + 2.4, S.z - 35.2, 0.12, S.y + 0.02); }
            if (UI.hud) UI.hud.toast('车票到手！跟姐姐从<b>进站口</b>进站 → 去检票口');
          }, null);
        } else if (step.id === 'gate') {
          if (A.ready) { A.sfx('ui'); A.sfx('chime'); }
          if (UI.hud) { UI.hud.toast('「嘀——」检票通过！'); }
          pro.step = 3; pro.stage = ''; var s3 = PRO_STEPS[3];
          G.showTut('新手教学 4 / 5', s3.title, s3.desc, s3.keys);
          var tg3 = prologueTargets(s3.lx, s3.lz); placeMarker(tg3.x, tg3.z, true);
          // 姐姐已先到候车区等着
          if (XF.actors.npc.get('open_fangjia')) XF.actors.npc.place('open_fangjia', S.x + 47.5, S.z + 5.4, 2.5, S.y + 0.02);
        }
      }
    } else {
      hideI();
      if (dist > 9 && !pro._nearTipT) { pro._nearTipT = 8; if (UI.hud) UI.hud.tip('跟着地面的蓝色光圈走 · 还有 ' + Math.round(dist) + ' 米', 2400); }
      if (pro._nearTipT) pro._nearTipT = Math.max(0, pro._nearTipT - dt);
    }
    return true;
  }

  G.newGame = function () {
    G.testMode = false;
    if (mode === 'opening') return;
    if (XF.input && XF.input.requestLock) XF.input.requestLock(); // 在点击手势内直接锁定鼠标，进游戏立刻可转视角
    showTitle(false);
    mode = 'opening'; G.mode = 'opening';
    G.state = defaultState();
    G.discovered = {};
    G.setNav(null);
    G._proActors = [];
    if (UI.hud) UI.hud.setVisible(false);
    // R77d：音频在点击手势内再兜底初始化一次（wake 可能因异常/已解绑而没建起 AudioContext，BGM 会整场静音）
    try { if (!A.ready) A.init(); A.resume(); if (A.ready && A.setMood) A.setMood('explore'); } catch (eNA) { console.error('[newGame] audio init failed', eNA); }
    // 淡出 → 直接进入可玩的开场：云上中转站买票 → 过闸机 → 上信风号 → 穿云到方岛
    fade(true, 450, function () {
      // R77c：try-catch 兜底——startPrologue 若抛错，不能把玩家困在 fade 黑屏里
      try { G.startPrologue(); } catch (ePG) { console.error('[newGame] startPrologue failed', ePG); mode = 'play'; G.mode = 'play'; if (UI.hud) UI.hud.setVisible(true); }
      fade(false, 450);
    });
  };

  // ===================== 测试版本（全解锁 · 不入档 · 只记上次离开的位置） =====================
  var TEST_POS_KEY = 'xf_test_lastpos_v1';
  function saveTestPos() {
    if (!G.testMode || !XF.player) return;
    try {
      var cur = XF.world.interiors && XF.world.interiors.current;
      // 不记室内坐标（免得卡在门里），只记室外落脚点；室内时退回最近一次室外记录
      if (cur) return;
      if (!isFinite(P.x) || !isFinite(P.z)) return;
      localStorage.setItem(TEST_POS_KEY, JSON.stringify({ x: P.x, y: P.y + 0.05, z: P.z, yaw: P.yaw }));
    } catch (e) { }
  }
  try { window.addEventListener('pagehide', saveTestPos); window.addEventListener('beforeunload', saveTestPos); } catch (e) { }
  G.newTestGame = function (opts) {
    opts = opts || {};
    if (mode === 'opening') return;
    if (XF.input && XF.input.requestLock) XF.input.requestLock();
    showTitle(false);
    if (XF.world.transit && XF.world.transit.riding) XF.world.transit.alight();
    if (XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) XF.ui.dialogue.close();
    G.testMode = true;
    mode = 'play'; G.mode = 'play';
    var ds = defaultState();
    G.state = ds; G.discovered = {};
    G.setNav(null); G._proActors = [];
    var st0 = G.state;
    st0.money = 990000;                                 // 99 万方币，基本用不完
    var CHS = (XF.data.story && XF.data.story.chapters) || [];
    st0.storyDone = []; for (var i = 1; i <= CHS.length; i++) st0.storyDone.push(i);  // 全章节解锁，剧情树随便回顾
    st0.flags = st0.flags || {};
    st0.flags.freeRoam = true; st0.flags.cat = true; st0.flags.catTiger = true;
    st0.chapterIdx = Math.max(0, CHS.length - 1); st0.objIdx = 0;
    st0.phone = { installed: [], unread: {}, theme: 0 };
    if (P.actor && P.actor.group) P.actor.group.visible = true;
    P.hidden = false; P.inputLocked = false; P.cameraLocked = false;
    if (A.ready) { if (A.init) A.init(); if (A.resume) A.resume(); if (A.setMood) A.setMood('explore'); }
    if (UI.hud) { UI.hud.setVisible(true); }
    // 测试版本是全解锁后期存档：两只猫按后期状态现身；正常新游戏由剧情章节控制显隐
    try {
      var Na = XF.actors && XF.actors.npc;
      if (Na && Na.get && Na.get('cat_q')) { Na.setVisible('cat_q', true); if (Na.place) Na.place('cat_q', -548, 1014, 2.4, 1.16); }
      if (Na && Na.get && Na.get('cat_tiger')) { Na.setVisible('cat_tiger', true); if (Na.place) Na.place('cat_tiger', -488, 979, 2.6, 0.14); }
    } catch (e) { }
    // 自由探索（全解锁）
    try { var STt = ST(); if (STt && STt.resume) STt.resume(st0.chapterIdx, 0, true); } catch (e) { console.error('[test] story', e); }
    // 地点：URL 指定 > 上一次离开的地点 > 小方家一楼客厅
    var last = null;
    if (!opts.ignoreSaved) { try { last = JSON.parse(localStorage.getItem(TEST_POS_KEY) || 'null'); } catch (e) { } }
    if (opts.pos) P.teleport(opts.pos[0], opts.pos[1], opts.pos[2], opts.pos[3] || 0, true);
    else if (last && isFinite(last.x) && isFinite(last.z)) P.teleport(last.x, last.y, last.z, last.yaw || 0, true);
    else P.teleport(-560.8, 0.1, 1001.2, Math.PI, true);   // 首次进入：小方家（客厅）
    if (XF.duo && XF.duo.activeId === 'fangfang') P.teleport(-492, 0.06, 982, Math.PI, true);
    P.snapCamera();
    if (UI.hud && UI.hud.toast) UI.hud.toast('🧪 测试版本 · 全解锁 · 方币 <b>990000</b> · 不保存进度（只记上次离开的地点）', true);
  };

  function fade(dark, ms, cb) {
    var f = $('fade'); if (!f) { if (cb) cb(); return; }
    f.style.transition = 'opacity ' + (ms || 400) + 'ms ease';
    f.style.opacity = dark ? '1' : '0';
    if (cb) setTimeout(cb, (ms || 400) + 30);
  }

  function ST() { return XF.ui.story; }

  // 站台上等车的旅客：车停稳就走向车门上车，车走了再回到站台
  function stationCrowdTick(dt) {
    var T = XF.world.transit, N = XF.actors.npc;
    var psd = platformStation(), curIdx = psd ? psd.idx : -1;
    // 进站广播：车停稳时报一次
    if (psd) {
      if (!G._stnAnn) G._stnAnn = {};
      var docked = T.trainDockedAt(psd);
      if (docked && !G._stnAnn[curIdx]) {
        G._stnAnn[curIdx] = true;
        var nxt = T.stations[(curIdx + 1) % T.stations.length];
        if (UI.hud) UI.hud.toast('广播：开往' + (nxt ? nxt.name : '下一站') + '的环岛线列车已进站，请站在黄线以内候车');
      } else if (!docked && G._stnAnn[curIdx]) G._stnAnn[curIdx] = false;
    }
    for (var i = 0; i < T.stations.length; i++) {
      var sd = T.stations[i], near = (i === curIdx);
      var sa = Math.sin(sd.angle), ca = Math.cos(sd.angle);
      for (var n = 0; n < 3; n++) {
        var id = 'crowd_' + i + '_' + n, r = N.get(id);
        if (!near) { if (r && !r.hidden) N.setVisible(id, false); continue; }
        var lx = [-1.6, 1.9, 3.0][n], lz = [-6.0, -1.2, 5.0][n];
        var wx = sd.px + lx * ca + lz * sa, wz = sd.pz - lx * sa + lz * ca;
        if (!r) {
          var prof = XF.data.npc.randomPasser(300 + i * 3 + n);
          XF.data.npc.npcs[prof.id] = prof;
          r = N.spawn(E.scene, id, wx, wz, { ry: sd.angle + Math.PI, y: T.PLAT_Y + 0.02, actor: XF.actors.createFromProfile(prof.id), noLabel: true });
        }
        if (r.hidden) {
          N.place(id, wx, wz, sd.angle + Math.PI, T.PLAT_Y + 0.02);
          N.setVisible(id, true);
          r.wanderR = 0; r._board = false; r._boardT = 0;
        }
        if (!r._board && T.trainDockedAt(sd)) {
          r.wanderR = 1.5; r.wanderT = 60; r.faceT = 0;
          r.tx = sd.px - 3.1 * ca + lz * 0.3 * sa;
          r.tz = sd.pz + 3.1 * sa + lz * 0.3 * ca;
          r.moving = true; r._board = true; r._boardT = 0;
        }
        if (r._board) {
          var d = Math.hypot(r.tx - r.x, r.tz - r.z);
          if (d < 1.0) { r.wanderR = 0; r._boardT += dt; if (r._boardT > 0.5) { r._board = false; N.setVisible(id, false); } }
          else if (!r.moving) r.moving = true;
        }
      }
    }
  }

  // ===================== 乘空铁 =====================
  function platformStation() {
    if (XF.world.interiors.current) return null;
    if (P.y < XF.world.transit.PLAT_Y - 3) return null;
    var sts = XF.world.transit.stations, best = null, bd = 1e9;
    for (var i = 0; i < sts.length; i++) { var d = U.dist2(P.x, P.z, sts[i].x, sts[i].z); if (d < bd) { bd = d; best = sts[i]; } }
    return bd < 45 * 45 ? best : null;
  }
  function alightAt(sd) {
    var T = XF.world.transit, cam = E.camera;
    // H6：落点对齐车门（站台本地 0,-1.4），不再沿切线随意偏移
    var dl = sd.l2w ? sd.l2w(0, -1.4) : [sd.px + 2 * Math.sin(sd.angle), sd.pz + 2 * Math.cos(sd.angle)];
    var px = dl[0], pz = dl[1];
    T.alight();
    P.hidden = false; P.cameraLocked = false;
    P.teleport(px, T.PLAT_Y + 0.06, pz, sd.angle + Math.PI, true);
    P.actor.group.visible = true;
    cam.fov = P.fovBase; cam.updateProjectionMatrix();
    if (UI.hud) UI.hud.toast('到达：<b>' + sd.name + '</b> · 电梯或楼梯下到 1F 站厅出站');
    if (A.ready) A.sfx('chime');
    var st = ST(), o = st.currentObjective && st.currentObjective();
    if (o && o.type === 'custom' && o.id === 'ride_train' && sd.name.indexOf('碧波湾') >= 0) { st.notifyCustom('ride_train'); }
  }
  function rideCamera() {
    var T = XF.world.transit, cam = E.camera;
    var car = T.cars[0] || T.cars[1]; if (!car) return;
    var ry = car.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
    // 车头第一视角：坐在首节车厢最前排，越过车头看轨道与城市
    cam.position.set(car.position.x + fx * 5.2, car.position.y + 0.42, car.position.z + fz * 5.2);
    cam.lookAt(car.position.x + fx * 46, car.position.y - 1.05, car.position.z + fz * 46);
    if (Math.abs(cam.fov - 72) > 0.1) { cam.fov = 72; cam.updateProjectionMatrix(); }
    P.x = car.position.x + fx * 4.0; P.z = car.position.z + fz * 4.0; P.y = car.position.y;
    if (P.actor) P.actor.group.visible = false;
  }

  // ===================== 室内点位动作 =====================
  function onSpot(sp) {
    var IW = XF.world.interiors, cur = IW.current ? IW.current.id : null, st = ST();
    var act = sp._spotAct || sp.action;
    if (A.ready) A.sfx('ui');
    switch (act) {
      case 'exit': {
        var cdef = IW.current;
        if (cdef && cdef._door && !cdef._door.open) { IW.doorToggle(cdef); break; }
        IW.exit(); break;
      }
      // R17：商场观光电梯 —— 弹出楼层选择面板
      case 'mall_lift': openLiftPanel(); break;
      // 小方家 17 号已改为真实同场景建筑：楼梯直接走、不再传送
      case 'stairs_up': case 'stairs_down': break;
      // 从秘密基地出来：回到 17 号一楼方佳房间那扇小木门前（面朝西）
      case 'base_exit': IW.exitTo(-563.9, 1001.5, 0.05, -Math.PI / 2); break;
      // 一楼餐厅的玻璃移门：直接走到后院（同场景，无加载）
      case 'backdoor': IW.exitTo(-549.0, 1010.9, 0.14, Math.PI); break;
      case 'secret_door':
        G.setFlag('base_open', true);
        IW.enter('base');
        st.notifyInteract('secret_door');
        break;
      case 'fridge': {
        G.state.satiety = Math.min(100, (G.state.satiety || 60) + 30);
        st.smallTalk('fridge', ['打开冰箱——里面有妈妈冰好的椰子水和切好的西瓜。吃了一点，饱腹感 +30。']);
        if (!G.hasItem('coconut')) G.addItem('coconut', 1);
        break;
      }
      case 'pc': {
        var pcIt = G.getInteractable('xiaofang_pc');
        if (pcIt && pcIt.action) pcIt.action();
        break;
      }
      case 'talk_shop': {
        if (cur === 'convenience') XF.ui.shop.openShop('convenience', null, { title: '便利店', clerkName: '店员小岚', clerkLine: '欢迎光临！关东煮刚出锅，面包也是今天的，随便挑～' });
        else if (cur === 'biduofan') XF.ui.shop.openShop('biduofan', null, { title: '比多饭', clerkName: '比多饭老板', clerkLine: '「今天咖喱熬得特别浓，炸鸡刚出锅！吃点啥？」' });
        else if (cur === 'digital') {
          var o = st.currentObjective();
          if (o && o.type === 'interact' && o.id === 'phone_z50') {
            st.say('ch9_shop', function () { st.notifyInteract('phone_z50'); }, 'shopkeeper');
          } else XF.ui.shop.openShop('digital_phone', null, { title: '数码港 · 手机店', clerkName: '手机店老板', clerkLine: '「方芯 Z50 刚到货，要不要上手看看？」' });
        } else if (cur === 'canteen') {
          var o2 = st.currentObjective();
          if (o2 && o2.type === 'interact' && o2.id === 'track_window') {
            if (!G.spend(8)) { if (UI.hud) UI.hud.toast('方币不够（需要 8 方币）'); if (A.ready) A.sfx('fail'); break; }
            G.addItem('seaweedpancake', 1);
            G.state.satiety = Math.min(100, (G.state.satiety || 60) + 30);
            st.completeObjective(o2);
            st.smallTalk('canteen_buy', ['「一份海藻煎饼，刷特制酱！」热气腾腾的煎饼到手了，咬一口——外脆里糯，酱香里带着一点海的味道。']);
          } else XF.ui.shop.openShop('trackcanteen', null, { title: '轨道食堂 · 碧波湾店', clerkName: '食堂阿姨', clerkLine: '「今天有海藻煎饼、贝类汤面、渔家套餐，想吃哪个？」' });
        }
        break;
      }
      case 'shop': XF.ui.shop.openShop('convenience', null, { title: '便利店 · 货架', clerkName: '店员小岚', clerkLine: '「货架上的都能买，挑好来收银台结账就行～」' }); break;
      case 'oden': {
        if (!G.spend(8)) { if (UI.hud) UI.hud.toast('方币不够'); break; }
        G.addItem('oden', 1); G.state.satiety = Math.min(100, (G.state.satiety || 60) + 30);
        if (UI.hud) UI.hud.toast('关东煮到手：萝卜、鱼丸、昆布结。饱腹感 +30');
        break;
      }
      case 'talk_teacher': {
        var o3 = st.currentObjective();
        if (o3 && o3.id === 'class_seat') st.smallTalk('teacher', ['林老师推了推眼镜：「刘小方，先回座位坐好，马上上课了。」']);
        else st.smallTalk('teacher', ['林老师：「这篇课文要用心读。方岛的孩子，要多看看海。」']);
        break;
      }
      case 'sit_seat': {
        var o4 = st.currentObjective();
        if (cur === 'classroom' && o4 && o4.type === 'interact' && o4.id === 'class_seat') {
          st.notifyInteract('class_seat');
        } else st.smallTalk('seat', ['课桌左上角刻着一个小小的「方」字——上一届学长留下的。']);
        break;
      }
      case 'look_view': st.smallTalk('view', ['整座方岛在脚下铺开：海是蓝的，方岛之眼投下一圈淡淡的影子，环岛线像一条银色的项链绕着城。']); break;
      case 'talk_info': st.smallTalk('info', ['服务台的小姐姐递来一张导览图：「1F 数码区，2F 服饰，3F 美食广场，4F 超市。电梯在您右手边。」']); break;
      default: break;
    }
  }
  // R17：商场电梯楼层选择面板
  var _liftEl = null;
  function closeLiftPanel() {
    if (_liftEl && _liftEl.parentNode) _liftEl.parentNode.removeChild(_liftEl);
    _liftEl = null;
    var P = XF.player; if (P) { P.inputLocked = false; P.camSnap = true; }
  }
  function openLiftPanel() {
    var IW = XF.world.interiors, def = IW.current;
    if (!def || !def._mallLift) return;
    if (_liftEl) closeLiftPanel();
    if (XF.input && XF.input.releaseLock) XF.input.releaseLock();
    var P = XF.player; if (P) { P.inputLocked = true; P.vx = P.vz = 0; }
    var cur = def._curFloor || 0;
    var el = document.createElement('div');
    el.id = 'liftPanel';
    el.innerHTML = '<div class="lift-card"><div class="lift-head"><div class="lift-title">方岛中心商场 · 观光电梯</div><div class="lift-sub">当前位于 ' + (cur + 1) + 'F · 请选择目标楼层</div></div><div class="lift-list"></div><button class="lift-cancel">关闭</button></div>';
    var list = el.querySelector('.lift-list');
    for (var i = def._mallLift.length - 1; i >= 0; i--) {
      (function (fi) {
        var d = def._mallLift[fi], fl = def._mallFloors[fi];
        var b = document.createElement('button');
        b.className = 'lift-floor' + (fi === cur ? ' cur' : '');
        b.innerHTML = '<span class="lf-num">' + (fi + 1) + 'F</span><span class="lf-info"><span class="lf-name">' + fl.name + '</span><span class="lf-desc">' + fl.sub + '</span></span>' + (fi === cur ? '<span class="lf-here">当前层</span>' : '<span class="lf-go">前往 ›</span>');
        b.onclick = function () {
          closeLiftPanel();
          if (fi !== cur) { if (XF.audio && XF.audio.sfx) { try { XF.audio.sfx('door'); } catch (e) { } } IW.mallGoFloor(fi); }
        };
        list.appendChild(b);
      })(i);
    }
    el.querySelector('.lift-cancel').onclick = closeLiftPanel;
    el.addEventListener('click', function (e) { if (e.target === el) closeLiftPanel(); });
    document.body.appendChild(el);
    _liftEl = el;
    if (A.ready) A.sfx('ui');
  }
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && _liftEl) closeLiftPanel(); });

  // 室内点位以 action 字符串注册（spot() 的原始 action 不是函数，这里包装）
  function wrapInteriorSpots() {
    var list = G.interactables;
    for (var i = 0; i < list.length; i++) G.wrapSpot(list[i]);
    // R17：商场室外大门交互（城市大楼门在 (-200, 225.6)）
    if (XF.world.interiors.list.mall_1f && !G.getInteractable('mall_entrance')) {
      G.registerInteractable({ id: 'mall_entrance', x: -200, z: 225.6, r: 4.6, label: '进入 · 方岛中心商场', action: function () { XF.world.interiors.enter('mall_1f'); } });
    }
    // R36：楼梯下暗门——小说第 6 章的小门，按 E 进入秘密基地（楼梯腹内是实心的，物理上走不进去）
    if (XF.world.interiors.list.base && !G.getInteractable('h17_secret_door')) {
      G.registerInteractable({ id: 'h17_secret_door', x: -569.5, z: 998.4, r: 2.4, label: '拉开楼梯下的暗门 · 秘密基地', action: function () { XF.world.interiors.enter('base'); } });
    }
    // R70：方岛医院门诊 / 社区医疗中心 / 丰年惠市 B1 / 方岛书城 的入口交互点
    if (XF.world.civicInt && XF.world.civicInt.attach) XF.world.civicInt.attach();
    // R70：世界可交互补全（海底隧道 / 跨海大桥 / 方岛之眼观光层 / 云上街道…）+ 睡觉 / 小憩 / 洗澡
    if (XF.lifeFill && XF.lifeFill.attach) XF.lifeFill.attach();
  }

  // ===================== NPC 生成 =====================
  function groundY(x, z) {
    try { return XF.world.city.groundHeight(x, z); } catch (e) { return 0.14; }
  }
  function spawnNPCs() {
    var N = XF.actors.npc, IW = XF.world.interiors.list, D = XF.data.npc;
    var base = IW.base.origin;
    var cv = IW.convenience.origin, bd = IW.biduofan.origin, cr = IW.classroom.origin, dg = IW.digital.origin;
    // 家人与主要角色 —— 都住在海边栖霞 17 / 18 号（真实同场景房屋）
    N.spawn(scene, 'fangqi', -563.2, 1005.4, { y: 4.54, wanderR: 1.2, ry: 0.6 });    // 妹妹：二楼 小方 & 方琪 上下铺房（下铺）
    N.spawn(scene, 'mom', -551.8, 995.3, { y: 0.06, wanderR: 1.4, ry: Math.PI });    // 妈妈：一楼厨房
    N.spawn(scene, 'dad', -562.4, 1001.6, { y: 0.06, wanderR: 1.4, ry: 0.6 });       // 爸爸：一楼客厅
    N.spawn(scene, 'fangjia', -568.5, 1006.5, { y: 0.06, wanderR: 1.2, ry: 1.2 });   // 姐姐：楼梯下那扇门里的房间
    // R47：方方家 18 号也有人生活——陈叔叔、周阿姨、姐姐玲阅全部常驻在 18 号一楼，按日程出门/回家
    N.spawn(scene, 'fangfang_dad', -494.2, 1005.6, { y: 0.06, wanderR: 0.8, ry: Math.PI * 0.5 }); // 陈叔叔：客厅
    N.spawn(scene, 'fangfang_mom', -488.8, 1001.2, { y: 0.06, wanderR: 0.8, ry: Math.PI });        // 周阿姨：客厅/餐区
    N.spawn(scene, 'lingyue', -491.6, 1003.2, { y: 0.06, wanderR: 0.9, ry: 0.3 });                // 玲阅：客厅
    N.spawn(scene, 'fangfang', -492, 982, { y: 0.06, wanderR: 1.2, ry: Math.PI });   // 方方：18 号前院（实际画面由 duo 的方方身体接管）
    // 店内 / 教室
    N.spawn(scene, 'clerk', cv.x + 1.7, cv.z + 1.15, { y: 0.05, ry: -0.7, label: '店员小岚' });
    N.spawn(scene, 'biduoboss', bd.x - 0.6, bd.z - 2.05, { y: 0.05, ry: -0.12, label: '比多饭老板' });
    N.spawn(scene, 'teacher', cr.x, cr.z - 3.6, { y: 0.05, ry: 0, label: '林老师' });
    N.spawn(scene, 'shopkeeper', dg.x + 3.4, dg.z + 2.3, { y: 0.05, ry: Math.PI, label: '手机店老板' });
    // R70：三位在角色档案里有、但主世界从未落位的角色——苏明医生（东岸社区医疗中心门诊大厅）、王大爷（海鲜排档臭豆腐摊前）、小雅（社区公园）
    var R70_TALK = {
      doctor: { label: '和苏明医生说话', lines: [['苏明医生', '（抬头笑了笑）来复查，还是哪里不舒服？周三我全天在门诊。'], ['小方', '……我陪家里人来的。', 'thought'], ['苏明医生', '嗯。别怕，这里的每一台机器，都是用来帮人的。']] },
      wang: { label: '和王大爷聊两句', lines: [['王大爷', '（乐呵呵地翻着油锅）刚炸好的臭豆腐，外焦里嫩，来一份不？'], ['小方', '闻着……好像没有想象中那么臭。'], ['王大爷', '嘿，香就行！']] },
      xiaoya: { label: '和小雅说说话', lines: [['小雅', '（晃着手里的贴纸本）方琪呢？我们说好今天一起去公园玩的！'], ['小方', '她在家，估计正在挑裙子。'], ['小雅', '那我去找她！']] }
    };
    [['doctor', 1060.9, 218.3, 3.1, '苏明医生'], ['wang', 357.2, 1159.4, 0.4, '王大爷'], ['xiaoya', -838, 502, 1.0, '小雅']].forEach(function (q) {
      var id = q[0], x = q[1], z = q[2], ry = q[3], lb = q[4];
      N.spawn(scene, id, x, z, { y: groundY(x, z), ry: ry, wanderR: 0.6, label: lb });
      var tk = R70_TALK[id];
      G.registerInteractable({
        id: 'npc_' + id, npcId: id, x: x, z: z, r: 2.7, label: tk.label,
        getPos: function () { var rr = N.get(id); return rr ? { x: rr.x, z: rr.z, y: (rr.y || 0) + 0.6 } : null; },
        action: function () { dialog(tk.lines.map(function (l) { return { name: l[0], role: '', text: l[1] }; })); }
      });
    });
    // 廿七（第 12 章出场）：蹲在小方家后院矮花墙上（x -548, 1014, 墙顶 y≈1.16）
    N.spawn(scene, 'cat_q', -548, 1014, { cat: true, label: '廿七', y: 1.16, ry: 2.4, hidden: true, noLabel: true });
    // 街上的路人（蓝白色系，按小说世界观的方岛居民）
    var spots = [[30, -62], [-14, -68], [16, -48], [-34, -60], [26, -78], [-8, 34], [12, 20], [-210, 214], [238, -126], [268, -158],
      [-44, 424], [56, 398], [-110, 424], [-770, 494], [-826, 516], [-752, 556], [16, 1166], [66, 1186], [-46, 1168], [398, 1156],
      [462, 1222], [614, -588], [566, -566], [638, -546], [-300, 338], [-540, 948], [-436, 434], [-902, 340], [96, 250], [-150, 300],
      [40, 460], [-60, 520], [120, 560], [-360, 250], [430, 620], [-640, 620], [700, 600], [880, 200], [-880, -200], [-380, -300],
      [-620, 947], [-704, 947], [-812, 947], [-520, 947], [-640, 1026], [-900, 948],
      // R51：方岛医院门前落客区与学院站一侧、警察总局、消防支队门口人流
      [600, -532], [702, -534], [612, -546], [690, -548], [575, -542], [726, -530], [620, -506], [662, -504], [634, -536], [668, -533],
      [-368, 126], [-296, 120], [-330, 145], [-362, 108], [-300, 148],
      [-162, 554], [-108, 554], [-210, 560], [-88, 558], [-148, 556]];
    for (var i = 0; i < spots.length; i++) {
      var p = D.randomPasser(i);
      D.npcs[p.id] = p;
      var a = XF.actors.createFromProfile(p.id);
      var sp = spots[i];
      N.spawn(scene, p.id, sp[0], sp[1], { actor: a, y: groundY(sp[0], sp[1]), ry: (i * 1.7) % 6.28, wanderR: 7, noLabel: true });
    }
    // R51：方岛医院门诊大厅里的候诊/住院病人（新三甲医院门厅内，隔着玻璃能看到人影）
    [[628, -560, 0.2], [638, -558, -0.4], [664, -560, -2.2], [674, -557, 2.6], [650, -562, 0.9]].forEach(function (q, qi) {
      var hp = D.randomPasser(900 + qi);
      D.npcs[hp.id] = hp;
      N.spawn(scene, hp.id, q[0], q[1], { actor: XF.actors.createFromProfile(hp.id), y: 0.05, ry: q[2], wanderR: 0.6, noLabel: true });
    });
  }

  // ===================== R10：方琪自由活动（下楼玩 → 时不时自己上楼坐到自己上铺床上）=====================
  var FQ = { state: '', active: false, wp: [], idx: 0, t: 0, sitT: 0, waitT: 0 };
  (function () {
    var W = function (x, z, y) { return { x: x, z: z, y: y }; };
    // R11：方琪睡下铺——直接走到自己下铺床边坐上床，不再爬梯子上铺
    FQ.BED_SIT = W(-561.62, 1004.72, 4.89);
    FQ.UP_WP = [
      W(-571.5, 995.75, 0.07), W(-571.5, 997.0, 0.07),             // 1F 客厅走到楼梯口
      W(-571.5, 1001.18, 4.54),                                    // 沿 14 级楼梯上到 2F
      W(-570.0, 1001.72, 4.54), W(-568.1, 1001.25, 4.54),          // 楼梯口落脚平台 → 走廊
      W(-565.4, 1001.6, 4.54), W(-565.4, 1003.2, 4.54),            // 过走廊房门（门洞 -566.2..-564.6）
      W(-565.6, 1004.9, 4.54), W(-563.4, 1004.8, 4.54),            // 进房间走向左侧上下铺
      W(-562.35, 1004.74, 4.54),                                   // 下铺床边
      W(-561.62, 1004.72, 4.89)                                    // 坐上自己的下铺
    ];    function ang(a, b, t) { var d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
    FQ.walk = function (r, dt, speed) {
      if (FQ.idx >= FQ.wp.length) return true;
      var w = FQ.wp[FQ.idx];
      var dx = w.x - r.x, dz = w.z - r.z, dy = w.y - r.y, dh = Math.sqrt(dx * dx + dz * dz), dist = Math.sqrt(dh * dh + dy * dy);
      if (dist < 0.12) { r.x = w.x; r.z = w.z; r.y = w.y; FQ.idx++; return FQ.idx >= FQ.wp.length; }
      var stp = Math.min(dist, (speed || 1.55) * dt);
      r.x += dx / dist * stp; r.z += dz / dist * stp; r.y += dy / dist * stp;
      if (dh > 0.005) r.ry = ang(r.ry, Math.atan2(dx, dz), 1 - Math.exp(-9 * dt));
      r.faceT = 0; r.moving = true; r.speed = speed || 1.55; r.followY = false;
      r.group.position.set(r.x, r.y, r.z); r.group.rotation.y = r.ry;
      return false;
    };
    FQ.setPath = function (list) { FQ.wp = list.slice(); FQ.idx = 0; };
    FQ.beginUp = function () { FQ.state = 'up'; FQ.setPath(FQ.UP_WP); };
    FQ.beginDown = function () { FQ.state = 'down'; FQ.setPath(FQ.UP_WP.slice().reverse()); };
    FQ.disable = function (r) {
      if (FQ.active && r) { r.moving = false; r.speed = 0; r.followY = true; r.manual = false; r.wanderR = 1.2; if (r.actor && r.actor.setPose) r.actor.setPose('idle'); }
      FQ.active = false; FQ.state = '';
    };
    FQ.tick = function (dt) {
      var N = XF.actors.npc, r = N && N.get ? N.get('fangqi') : null;
      if (!r) return;
      var ST0 = UI.story || {};
      if (r.hidden) { if (FQ.active) { r.manual = false; FQ.active = false; FQ.state = ''; } return; }
      var allow = ST0.freeRoam || !!ST0.active || !!ST0.replay;
      if (!allow || G._familyWait || G._fqHold) { FQ.disable(r); return; }
      var curO = ST0.currentObjective && ST0.currentObjective();
      if (curO && curO.type === 'talk' && curO.npc === 'fangqi') { FQ.disable(r); return; }
      if (!FQ.active) {
        // 只在方琪在小方家范围内时启动；一旦启动就由本状态机接管
        var nearHome = Math.abs(r.x + 560) < 24 && Math.abs(r.z - 1000) < 22;
        if (!nearHome) return;
        FQ.active = true; r.manual = true; r.followY = false; r.faceT = 0;
        if (r.y > 3.0) {
          // 默认在 2F 房间：走到左侧下铺坐好
          FQ.state = 'up'; FQ.setPath([
            W(r.x, r.z, 4.54), W(-563.4, 1004.8, 4.54), W(-562.35, 1004.74, 4.54), FQ.BED_SIT
          ]);
        } else {
          FQ.state = 'downIdle'; FQ.waitT = 5 + Math.random() * 6; r.actor.setPose('idle');
        }
      }
      // 对话/过场/进室内/打开手机等只是暂停（保持她当前姿态和位置，不瞬移）
      if (ST0.openingActive || mode !== 'play' || XF.world.interiors.current) return;
      if (FQ.state === 'up') {
        r.actor.setPose('idle');
        if (FQ.walk(r, dt, 1.6)) {
          FQ.state = 'sit'; FQ.sitT = 11 + Math.random() * 8;
          r.x = FQ.BED_SIT.x; r.z = FQ.BED_SIT.z; r.y = FQ.BED_SIT.y; r.ry = -Math.PI / 2;
          r.moving = false; r.speed = 0; r.followY = false; r.group.position.set(r.x, r.y, r.z); r.group.rotation.y = r.ry;
          r.actor.setPose('sit');
        }
      } else if (FQ.state === 'sit') {
        r.x = FQ.BED_SIT.x; r.z = FQ.BED_SIT.z; r.y = FQ.BED_SIT.y; r.ry = -Math.PI / 2;
        r.moving = false; r.speed = 0; r.followY = false; r.group.position.set(r.x, r.y, r.z); r.group.rotation.y = r.ry;
        FQ.sitT -= dt;
        if (FQ.sitT <= 0) { r.actor.setPose('idle'); FQ.beginDown(); }
      } else if (FQ.state === 'down') {
        r.actor.setPose('idle');
        if (FQ.walk(r, dt, 1.55)) {
          FQ.state = 'downIdle'; FQ.waitT = 10 + Math.random() * 8;
          r.moving = false; r.speed = 0; r.ry = Math.PI; r.group.rotation.y = r.ry;
        }
      } else if (FQ.state === 'downIdle') {
        r.moving = false; r.speed = 0; r.followY = false;
        FQ.waitT -= dt;
        if (FQ.waitT <= 0) {
          // 从客厅位置直接开始上楼路径（第一站先走回楼梯口）
          FQ.beginUp();
        }
      }
    };
  })();

  // ===================== 标题镜头 =====================
  function titleCamera(dt) {
    _titleT += dt;
    var cam = E.camera, t = _titleT * 0.045;
    var rad = 150, cx = 0, cz = 100;
    var x = cx + Math.sin(t) * rad, z = cz + Math.cos(t) * rad;
    cam.position.set(x, 44 + Math.sin(_titleT * 0.13) * 6, z);
    cam.lookAt(30, 26, 70);
    if (Math.abs(cam.fov - 50) > 0.1) { cam.fov = 50; cam.updateProjectionMatrix(); }
  }

  // 手上拿着东西时，按 G 递给附近的人
  function giveHeldToNearby() {
    var P = XF.player, H = UI.hud;
    if (!P || !P.held) { if (H) H.toast('手上没有可以送的东西——去便利店或纪念品店买一个吧'); return; }
    var N = XF.actors && XF.actors.npc, best = null, bd = 4.2;
    (N && N.all || []).forEach(function (r) {
      if (!r || r.hidden || !r.group || !r.group.visible) return;
      if (Math.abs(r.y - P.y) > 3.2) return;
      var d = Math.hypot(r.x - P.x, r.z - P.z);
      if (d < bd) { bd = d; best = r; }
    });
    if (!best) { if (H) H.toast('附近好像没有人可以递'); return; }
    var itemName = P.held.name, itemId = P.held.id;
    var def = (XF.data.items && XF.data.items[itemId]) || { kind: '' };
    P.takeHeld();
    // B3：送出的物品真的从背包扣掉，并写入正确的礼物标记（原来调了只读的 G.flag）
    G.removeItem(itemId, 1);
    var nm = (best.actor && best.actor.name) || (best.sprite ? '' : '') || '对方';
    if (best.id === 'fangqi') nm = '方琪';
    var react = '拿着这个干吗？……谢谢啦！';
    if (def.kind === '食物') react = '给我的？嘿嘿，那我就不客气了。';
    else if (def.kind === '关键') react = '这个你自己收好，别弄丢了。';
    else if (def.kind === '书') react = '我先翻翻目录——这个我要看很久。';
    else if (def.kind === '杂物') react = '这个好，我摆在床头。';
    if (best.id === 'fangqi') react = '哇——给我的吗？我要给妈妈看！';
    XF.ui.dialogue.start([
      { name: '小方', text: '这个给你。' },
      { name: nm, text: react },
      { name: '旁白', text: '你把「' + itemName + '」递了过去。对方小心地收好了。' }
    ], null, null);
    G.setFlag('gift_' + itemId, 1);
    if (H) H.toast('把 <b>' + itemName + '</b> 送给了 ' + nm, true);
    if (A.ready) A.sfx('confirm');
  }
  G.giveHeldToNearby = giveHeldToNearby;

  // ===================== 主更新 tick =====================
  function tick(dt) {
    G._tick = (G._tick || 0) + 1;
    // 1) 全局键位路由
    var just = I.just;
    for (var _k in just) if (just[_k]) { G._lastJust = _k; break; }
    if (mode === 'title') {
      // R63：设置/存档面板在标题界面打开时不抢键盘——Esc 关面板，Enter 不再误触"新游戏"
      if (XF.ui.settings && XF.ui.settings.vis) {
        if (just['Escape']) XF.ui.settings.close();
        return;
      }
      // 标题界面：Enter 新游戏
      if (just['Enter'] && !$('title').classList.contains('hidden')) { $('btnNew').click(); }
      return;
    }
    var cs = UI.cutscene, dlg = UI.dialogue, mg = UI.minigames;
    var modalUI = (UI.phone && UI.phone.open) || (UI.map && UI.map.vis) || (UI.settings && UI.settings.vis) || (UI.bag && UI.bag.open) || (UI.shop && UI.shop.open) || (UI.saves && UI.saves.vis) || mg.open || dlg.isOpen() || (UI.freechat && UI.freechat.isOpen) || cs.active || (ST().openingActive) || (UI.os && UI.os.vis);
    if (UI.os && UI.os.vis) { if (UI.os.tick) UI.os.tick(dt, just); if (just['Escape'] && !(XF.input && performance.now() - (XF.input._unlockAt || 0) < 220)) UI.os.close(); return; }
    // 时间加速双轮盘：Esc 关闭（地图/手机/正常光标态之上均可打开）
    if (UI.timewheel && UI.timewheel.isOpen) { if (just['Escape'] && !UI.timewheel.spinning) UI.timewheel.close(); return; }
    if (cs.active) {
      if (just['Space'] || just['Enter'] || just['Escape'] || just['KeyE']) cs.skip();
      return;
    }
    if (UI.freechat && UI.freechat.isOpen) {
      // 开场教程期间：闲聊面板不许卡住流程（否则教程暂停、E 也被吃掉，第一章永远开始不了）
      if (G.prologue && G.prologue.active) { try { UI.freechat.close(); } catch (eFC) { } return; }
      if (just['Escape']) UI.freechat.close();
      return;
    }
    if (dlg.isOpen()) {
      for (var k in just) { if (just[k]) dlg.key(k); }
      return;
    }
    if (mg.open) return;
    // 站内面板（电梯/服务中心/换乘口/站次表/上车方向）：Esc 或 E 关闭
    if (UI.hud && UI.hud.stationOpen) {
      if (just['Escape'] || just['KeyE']) UI.hud.closeStationPanel();
      return;
    }
    // 开场新手教程：在云上中转站买票 → 过闸机 → 上车
    if (G.prologue && G.prologue.active) {
      // 站点面板 / 电梯运行时不要把输入锁强制放开
      var _el = XF.world.transit.skyElevator;
      if (!(UI.hud && UI.hud.stationOpen) && (!_el || _el.state === 'idle')) P.inputLocked = false;
      if (just['Escape']) { UI.settings.open(); return; }
      // 开场也能随时打开手机 / 地图 / 背包 / 相机（面板打开时暂停教程推进）
      if (UI.phone && UI.phone.open) { if (UI.phone.tick) UI.phone.tick(dt, just); if (just['KeyP']) UI.phone.close(); return; }
      if (UI.map && UI.map.vis) { if (just['KeyM']) UI.map.close(); else UI.map.update(dt); return; }
      if (UI.settings && UI.settings.vis) return;
      if (UI.cam && UI.cam.active) { UI.cam.tick(dt, just); return; }
      if (UI.bag && UI.bag.open) { if (just['KeyB']) UI.bag.closeModal(); return; }
      if (just['KeyP']) { UI.phone.openPhone(); return; }
      if (just['KeyM']) { UI.map.open(); return; }
      if (just['KeyB']) { UI.bag.toggle(); return; }
      if (just['KeyF']) { if (UI.cam) UI.cam.open('back'); return; }
      prologueTick(dt, just);
      return;
    }
    // R95：开场接站是一次性剧情演出，不是"全家跟着主角"。问候结束立刻退场，
    // 之后由 familyLife 日程里的真家人（mom/dad/fangjia/fangqi…）在各自家里/岗位上过自己的生活。
    if (G._familyWait) {
      G._familyWait.t += dt;
      var dlgOpen = XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen();
      var distFam = Math.hypot(P.x - 11.8, P.z + 100.2);
      var dismissFam = function () {
        ['open_mom', 'open_dad', 'open_fangjia', 'open_fangqi'].forEach(function (id) {
          if (XF.actors.npc.get(id)) XF.actors.npc.setVisible(id, false);
        });
        G._familyWait = null;
      };
      if (!G._familyWait.talk && !dlgOpen && distFam < 5.4) {
        G._familyWait.talk = true; G._familyWait.dlg = false;
        XF.actors.npc.facePlayer('open_mom'); XF.actors.npc.facePlayer('open_dad');
        XF.ui.dialogue.start([
          { name: '小方', text: '爸！妈！我们在这儿！' },
          { name: '妈妈', role: '周方零', text: '到了就好……到了就好……路上累不累？' },
          { name: '方琪', role: '妹妹', text: '妈妈！我们坐了十个小时的车！还从海底隧道钻过来，窗外有好多好大的鱼！' },
          { name: '方佳', role: '姐姐', text: '不辛苦，车很稳。' },
          { name: '爸爸', role: '刘方伟', text: '佳佳，辛苦了。走，车停在停车场，咱们回家。' }
        ], null, null);
      }
      if (G._familyWait.talk) {
        if (dlgOpen) G._familyWait.dlg = true;
        else if (G._familyWait.dlg) { dismissFam(); }
      }
      if (G._familyWait && (distFam > 22 || G._familyWait.t > 12)) dismissFam();
    }
    // 手机相机模式（第一人称拍风景 / 前置自拍摆动作）
    if (UI.cam && UI.cam.active) { UI.cam.tick(dt, just); return; }
    // —— 已打开面板的键位路由：同键关闭、面板之间互切、Esc 关最上层 ——
    var isOpen = {
      saves: !!(UI.saves && UI.saves.vis), set: !!(UI.settings && UI.settings.vis),
      shop: !!(UI.shop && UI.shop.open), bag: !!(UI.bag && UI.bag.open),
      phone: !!(UI.phone && UI.phone.open), map: !!(UI.map && UI.map.vis),
      beach: !!(XF.world.beach && XF.world.beach.panelOpen)
    };
    function closePanels() {
      if (XF.world.beach && XF.world.beach.panelOpen) { XF.world.beach.closePanel(); return; }
      if (UI.minigames && UI.minigames.open) return;
      if (UI.shop && UI.shop.open) { UI.shop.close(); return; }
      if (UI.bag && UI.bag.open) { UI.bag.closeModal(); return; }
      if (UI.phone && UI.phone.open) { UI.phone.close(); return; }
      if (UI.saves && UI.saves.vis) { UI.saves.close(); return; }
      if (UI.map && UI.map.vis) { UI.map.close(); return; }
      if (UI.settings && UI.settings.vis) { UI.settings.close(); return; }
    }
    if (just['Escape']) {
      if (XF.duo && XF.duo.ui && XF.duo.ui.wheelOpen) return;
      if (isOpen.saves || isOpen.set || isOpen.shop || isOpen.bag || isOpen.phone || isOpen.map || isOpen.beach) { closePanels(); return; }
      if (XF.input && performance.now() - (XF.input._unlockAt || 0) < 220) return; // 刚退出指针锁定的那下 Esc 不弹设置
      UI.settings.open(); return;
    }
    if (isOpen.saves) return;
    if (isOpen.set) return;
    if (isOpen.shop) { if (just['KeyB']) UI.shop.close(); return; }
    if (isOpen.bag) {
      if (just['KeyB']) { UI.bag.closeModal(); return; }
      if (just['KeyP']) { UI.bag.closeModal(); UI.phone.openPhone(); return; }
      if (just['KeyM']) { UI.bag.closeModal(); UI.map.open(); return; }
      if (just['KeyF']) { UI.bag.closeModal(); if (UI.cam) UI.cam.open('back'); return; }
      return;
    }
    if (isOpen.phone) {
      if (UI.phone.tick) UI.phone.tick(dt, just);
      if (just['KeyP']) { UI.phone.close(); return; }
      if (just['KeyM']) { UI.phone.close(); UI.map.open(); return; }
      if (just['KeyB']) { UI.phone.close(); UI.bag.toggle(); return; }
      if (just['KeyF']) { UI.phone.close(); if (UI.cam) UI.cam.open('back'); return; }
      return;
    }
    if (isOpen.map) {
      if (just['KeyM']) { UI.map.close(); return; }
      if (just['KeyP']) { UI.map.close(); UI.phone.openPhone(); return; }
      if (just['KeyB']) { UI.map.close(); UI.bag.toggle(); return; }
      if (just['KeyF']) { UI.map.close(); if (UI.cam) UI.cam.open('back'); return; }
      return;
    }
    if (isOpen.beach) {
      if (just['KeyG'] || just['Enter']) XF.world.beach.closePanel();
      return;
    }
    if (XF.world.beach && XF.world.beach.handleKeys && XF.world.beach.handleKeys(just)) return;
    // 打开类按键
    if (just['KeyP']) { UI.phone.openPhone(); return; }
    if (just['KeyM']) { UI.map.open(); return; }
    if (just['KeyB']) { UI.bag.toggle(); return; }
    if (just['KeyF']) { if (UI.cam) UI.cam.open('back'); else G.takePhoto(); return; }
    if (just['KeyG']) { giveHeldToNearby(); return; }
    if (just['KeyT']) { if (XF.actors.talk) XF.actors.talk.begin(); return; }
    if (just['KeyV']) { P.firstPerson = !P.firstPerson; P.camSnap = true; if (UI.hud && UI.hud.toast) UI.hud.toast(P.firstPerson ? '第一人称视角（按 V 切回）' : '第三人称视角（按 V 切换）', true); return; }
    // Tab 交给 duo_ui：呼出 GTA 式轮盘，不再直接切换
    if (just['KeyR']) { if (XF.duo && !XF.duo.trans.active) XF.duo.openPhone(); return; }

    var T = XF.world.transit;
    // 2) 空铁乘坐状态（R33 车队化：读所乘列车 T.ridingTrain.st）
    if (T.riding && P.riding && P.riding.route === T.METRO_ROUTE) {
      var rdM = P.riding, TR2 = XF.transport;
      var rSt = T.ridingTrain ? T.ridingTrain.st : T.trainState;
      var nextSd = T.stations[rSt.next % T.stations.length];
      var docked = rSt.dwell > 0;
      var nearDoorM = Math.abs(rdM.lz - (T.METRO_ROUTE.doorLz || -1.4)) < 0.85;
      if (docked) {
        var leftS = Math.ceil(rSt.dwell);
        if (nearDoorM || rdM.seated) XF.transport._extPrompt = '已到站 <b>' + nextSd.name + '</b> · 约 ' + leftS + ' 秒后发车 · <span class="k">E</span> 下车' + (rdM.seated ? '（先起身再下车）' : '');
        else XF.transport._extPrompt = '已到站 <b>' + nextSd.name + '</b>（' + leftS + 's）· 走到车门旁 <span class="k">E</span> 下车 · <span class="k">E</span> 坐/起身';
        if (just['KeyE'] && !(XF.ui.dialogue && XF.ui.dialogue.active)) {
          if (rdM.seated) { TR2.toggleSeat(rdM); }
          else if (nearDoorM) { alightAt(nextSd); UI.hud.hideInteract(); return; }
          else { TR2.toggleSeat(rdM); }
        }
      } else {
        var ahead = nextSd;
        XF.transport._extPrompt = '下一站 <b>' + ahead.name + '</b> · WASD 车厢走动 · <span class="k">E</span> 坐/起身';
        if (just['KeyE'] && !(XF.ui.dialogue && XF.ui.dialogue.active)) TR2.toggleSeat(rdM);
      }
      return;
    }
    P.cameraLocked = false;
    stationCrowdTick(dt);
    if (XF.world.beach && XF.world.beach.tick) XF.world.beach.tick(dt);
    // R52：只有云上中转站（x≈3000）才做岛/云互斥；160km² 天空王国在 x>4000，
    // 旧判定 P.x>2000 会把整座新城一起隐藏，导致云基道路上什么都没有。
    // 6号岛机场（x≈3620, z≈1940, y≈0）也在旧 x 区间里，必须再限定云上站的高度/纵深，否则一到机场整座方岛被收起
    var inCloudStation = P.x > 2200 && P.x < 3800 && P.y > 180 && Math.abs(P.z - 3000) < 600;
    if (G.setSkyZone && G._skyZone !== inCloudStation) G.setSkyZone(inCloudStation);

    // 2b) 真空管道列车（信风号 II）：乘坐中报站与下车
    var VAC = XF.transport && XF.transport.routes ? XF.transport.routes.vac : null;
    if (VAC && P.riding && P.riding.route === VAC) {
      var dockedV = VAC.state === 'dwell';
      var nearV = XF.transport.nearDoor(P.riding);
      if (dockedV) {
        var leftV = Math.ceil(VAC.dwellT);
        var stV = VAC.at === 0 ? VAC.nameA : VAC.nameB;
        XF.transport._extPrompt = (nearV || P.riding.seated)
          ? '已到站 <b>' + stV + '</b> · 约 ' + leftV + ' 秒后发车 · <span class="k">E</span> 下车' + (P.riding.seated ? '（先起身再下车）' : '')
          : '已到站 <b>' + stV + '</b>（' + leftV + 's）· 走到亮灯车门旁 <span class="k">E</span> 下车 · <span class="k">E</span> 坐/起身';
      } else {
        XF.transport._extPrompt = '真空管道巡航中 · 下一站 <b>' + (VAC.at === 0 ? VAC.nameB : VAC.nameA) + '</b> · WASD 车厢走动 · <span class="k">E</span> 坐/起身';
      }
      return;
    }
    if (XF.world.transit.riding) { return; }

    // 3) 空铁站台：候车报时 / 上车提示
    // 3a) 真空管道：信风号已进站且闸门开启 → 上车
    if (!P.riding && VAC && VAC.state === 'dwell' && (XF.world.transit.vacDoorK || 0) > 0.5 && XF.transport.atStop) {
      var vacStop = (performance.now() - (XF.world.transit._lastAlightT || 0) < 300) ? -1 : (XF.transport.atStop(VAC, VAC.at, P) ? VAC.at : -1);
      if (vacStop >= 0 && P.vacTicket) {
        UI.hud.showInteract('上车 · 信风号 → ' + (vacStop === 0 ? '云上中转站' : '方岛中央真空站') + '（E）');
        if (just['KeyE'] && !(XF.ui.dialogue && XF.ui.dialogue.active)) {
          XF.transport.board(VAC);
          _curIt = null; UI.hud.hideInteract();
          if (A.ready) A.sfx('door');
          return;
        }
        return;
      }
    }
    var psd = platformStation();
    var interactTarget = null;
    if (psd && T.trainDockedAt(psd)) {
      UI.hud.showInteract('上车 · 环岛空铁（E）');
      interactTarget = { _train: 'board', sd: psd };
      if (just['KeyE']) {
        T.board(psd);
        _curIt = null; UI.hud.hideInteract();
        if (A.ready) A.sfx('door');
        return;
      }
    } else if (psd && P.y > XF.world.transit.PLAT_Y - 1.5) {
      // R81：未停稳就绝不喊"已进站"；真实剩余秒数向上取整，至少显示 1 秒
      var etaS = T.etaAt(psd);
      etaS = etaS > 0 ? Math.max(1, Math.ceil(etaS)) : etaS;
      UI.hud.showInteract('候车 · 下一班约 ' + etaS + ' 秒（E 站次表）');
      if (just['KeyE']) {
        var itSS = null;
        var _all = XF.game.interactables || [];
        for (var si2 = 0; si2 < _all.length; si2++) { if (_all[si2].id === 'skystation_' + psd.idx) { itSS = _all[si2]; break; } }
        if (itSS) { try { itSS.action(); } catch (eSS) { } }
        I.flush && I.flush();
        return;
      }
    } else {
      // 4) 一般交互物
      var it = G.nearestInteractable();
      _curIt = it;
      if (it) {
        UI.hud.showInteract(it.label + '（E）');
        if (jsPressE()) {
          try { it.action(); } catch (e) { console.error('interact error', e); }
          I.flush && I.flush();
          return;
        }
      } else UI.hud.hideInteract();
    }

    // 5) 头目键 E 触发 onSpot 已经通过 action 包装；track 最新任务目标导航
    P.inputLocked = !!(XF.world.beach && XF.world.beach.busy);
    // 6) 自动存档
    _autoT += dt; G.state.playSec = (G.state.playSec || 0) + dt;
    if (_autoT > 75) { _autoT = 0; G.autoSave(); }
    updateDelivery(dt);
    FQ.tick(dt); // R10：方琪自主活动（只在正常可操作状态跑）
    if (XF.world.familyLife && XF.world.familyLife.tick) XF.world.familyLife.tick(dt); // R47：一家人的自主日程
    // 7) 饥饿缓慢下降
    G.state.satiety = Math.max(0, (G.state.satiety === undefined ? 78 : G.state.satiety) - dt * 0.018);
  }
  function jsPressE() { return I.wasPressed ? I.wasPressed('interact') : !!I.just['KeyE']; }

  // ===================== 加载 =====================
  var STEPS = [
    ['正在唤醒本地缓存…', function () { return (XF.cache && XF.cache.init) ? XF.cache.init() : null; }],
    ['正在铺开方岛的天空与海面…', function () {
      E.init(); scene = E.scene;
      XF.world.terrain.init(scene);
      XF.sky.init(scene);
      XF.world.ocean.init(scene);
    }],
    ['正在搭建城市路网与楼群…', function () { XF.world.mats.build(); XF.world.city.init(scene); }],
    ['正在让车流与行人动起来…', function () { XF.world.traffic.init(scene); }],
    ['正在架设倒挂环岛线与方岛之眼…', function () { XF.world.transit.init(scene); }],
    ['正在建造栖霞 17 号和小方的家…', function () { XF.world.home.init(scene); }],
    ['正在给街道添上生活气息…', function () { if (XF.world.life) XF.world.life.build(scene); }],
    ['正在摆放街头的细节与道具…', function () { XF.world.props.init(scene); }],
    ['正在把新城托上云海…', function () { if (XF.world.skycity) XF.world.skycity.init(scene); }],
    ['正在布置栖霞海滩的渔具屋与赶海点…', function () { if (XF.world.beach) XF.world.beach.init(scene); }],
    ['正在准备四季、积雪与海滩的金色光…', function () { if (XF.world.seasons) XF.world.seasons.init(scene); }],
    ['正在布置家里、教室、商场与便利店…', function () { XF.world.interiors.buildAll(scene); wrapInteriorSpots(); }],
    ['正在为绿道、街道与每个房间添上花草与灯饰…', function () { if (XF.world.detail) XF.world.detail.init(scene); }],
    ['正在给城外的荒岛种上野树、乱石与荒草…', function () { if (XF.world.wild) XF.world.wild.init(scene); }],
    ['正在压缩阴影与绘制开销，保证帧率…', function () {
      // 屋顶设备、地形、海面、街道小品、室内、远景天际城不参与投影：阴影 pass 的 draw call 直接砍掉一半以上
      var noShadow = /^(terrain|ocean|streetLife|interiors|skycity|skyset|westCoastDetail|city_roof|city_roofStuff|city_rail|city_wire)/;
      // R34b：家里 6fps 的真凶——6681 个 castShadow 网格让阴影 pass 每 3 帧重画整城。
      // 小件阈值 0.75→2.2m（家具、栅栏叶片、书本、杯子都不投影），远景 root 直接排除。
      var noShadowRoot = /^(kangdao|r23_|skycity|skyset|cat_grey|cat_orange|catProps_|wild|streetLife|fang_vac)/;
      scene.traverse(function (o) {
        if (!o.isMesh) return;
        var nm = o.name || (o.parent && o.parent.name) || '';
        if (noShadow.test(nm)) { o.castShadow = false; return; }
        var rp = o.parent && o.parent.name || '';
        if (noShadowRoot.test(nm) || noShadowRoot.test(rp)) { o.castShadow = false; return; }
        if (o.geometry) {
          if (!o.geometry.boundingSphere) { try { o.geometry.computeBoundingSphere(); } catch (e0) { } }
          var bs = o.geometry.boundingSphere;
          if (bs && bs.radius < 2.2) o.castShadow = false;   // 小件（把手、灯泡、家具细件）不投影
        }
      });
    }],
    // R43 纯 CPU 可玩：软件光栅下把所有 Standard/Physical PBR 材质换成 Lambert（只留颜色贴图），
    // 片元开销大降且不损失贴图观感；有 GPU 的机器完全不走这里。
    ['正在切换纯 CPU 轻量材质…', function () {
      if (!E.profile || !E.profile.software) return;
      var cache = new WeakMap();
      function toLambert(m) {
        if (!m || !m.isMeshStandardMaterial) return m;
        if (cache.has(m)) return cache.get(m);
        var nm = new THREE.MeshLambertMaterial({
          color: m.color ? m.color.clone() : 0xffffff,
          map: m.map || null,
          emissive: m.emissive ? m.emissive.clone() : 0x000000,
          emissiveIntensity: m.emissiveIntensity !== undefined ? m.emissiveIntensity : 1,
          emissiveMap: m.emissiveMap || null,
          transparent: !!m.transparent, opacity: m.opacity !== undefined ? m.opacity : 1,
          side: m.side, depthWrite: m.depthWrite, alphaTest: m.alphaTest || 0,
          alphaMap: m.alphaMap || null,   // R111：保留 alphaMap，软件渲染下树冠阴影仍按叶簇镂空
          vertexColors: !!m.vertexColors
        });
        nm.name = m.name || ''; nm.userData = m.userData || {};
        cache.set(m, nm); return nm;
      }
      [scene, E.activeScene].forEach(function (sc) {
        if (!sc) return;
        sc.traverse(function (o) {
          if (!o.isMesh || !o.material) return;
          if (Array.isArray(o.material)) o.material = o.material.map(toLambert);
          else o.material = toLambert(o.material);
        });
      });
    }],
    // R29：着色器预热——把几千个材质的 GLSL 编译挪进进度条，第一次进游戏不再原地冻结十几秒
    ['正在预热着色器与渲染管线…', function () {
      return new Promise(function (res) {
        setTimeout(function () {
          try { E.renderer.compile(scene, E.camera); } catch (e0) { console.warn('shader warmup failed', e0); }
          res();
        }, 30);
      });
    }],
    ['正在请出方岛的角色们…', function () { spawnNPCs(); if (XF.world.skycity && XF.world.skycity.populate) XF.world.skycity.populate(scene); }],
    ['小方，登场。', function () {
      P.init(scene);
      I.init();
      UI.hud.init(); UI.dialogue.init(); UI.cutscene.init(); UI.phone.init();
      UI.map.init(scene); UI.settings.build(); if (UI.cam && UI.cam.init) UI.cam.init();
      // 注册故事交互点（依赖城市地标与室内）
      UI.story.init(scene);
      if (UI.freechat) { UI.freechat.init(); UI.freechat.attachAll(); }
      wrapInteriorSpots();
      if (XF.catSystem && XF.catSystem.init) XF.catSystem.init(scene); // CATSYS
      if (XF.duo && XF.duo.init) { XF.duo.init(scene); if (XF.duo.ui && XF.duo.ui.bootstrap) XF.duo.ui.bootstrap(); }
    }],
    ['正在接入手机、导航与方岛电台…', function () {
      // 注册引擎更新循环
      E.register(function (dt) { I.update(dt); });
      E.register(function (dt) { if (mode !== 'title') C.update(dt); else C.minutes = 8 * 60 + 40 + (_titleT * 0.4) % 600; });
      E.register(function (dt) { XF.sky.update(dt, E.camera, P, mode === 'title' ? false : undefined); });
      E.register(function (dt) { if (XF.sky && XF.sky.state) XF.world.ocean.update(dt, XF.sky.state); });
      E.register(function (dt) { XF.world.traffic.update(dt); });
      E.register(function (dt) { XF.world.transit.update(dt); });
      E.register(function (dt) { if (XF.transport) XF.transport.update(dt); }); // R31 真实缆车/交通
      E.register(function (dt) { if (XF.game.taxi) XF.game.taxi.update(dt); }); // R37 飞驰出行·出租车
      E.register(function (dt) { if (XF.world.busline) XF.world.busline.update(dt); }); // R37 方岛 B1 滨海环线大巴
      E.register(function (dt) { XF.world.home.update(dt); });
      E.register(function (dt) { if (XF.world.skycity) XF.world.skycity.update(dt); });
      E.register(function (dt) { XF.world.props.update(dt, P); });
    E.register(function (dt) { if (XF.world.detail && XF.world.detail.update) XF.world.detail.update(dt); });
      E.register(function (dt) { if (XF.world.interiors && XF.world.interiors.update) XF.world.interiors.update(dt); });
      E.register(function (dt) { if (XF.world.seasons && XF.world.seasons.update) XF.world.seasons.update(dt); });
      E.register(function (dt) {
        if (mode === 'title') { titleCamera(dt); return; }
        if (XF.world.transit.riding) { return; }
        if (ST().openingActive) { P.update(dt); return; }
        P.update(dt);
      });
      E.register(function (dt) { if (mode === 'play' || mode === 'opening') XF.actors.npc.update(dt); });
      E.register(function (dt) { if (XF.catSystem && XF.catSystem.update) XF.catSystem.update(dt); }); // CATSYS
      E.register(function (dt) { if (mode === 'play' && XF.catSystem && XF.catSystem.tick) XF.catSystem.tick(dt); }); // CATSYS
      E.register(function (dt) { if ((mode === 'play' || mode === 'opening') && XF.duo && XF.duo.tick) XF.duo.tick(dt); });
      E.register(function (dt) { if (XF.actors.talk && XF.actors.talk.update) XF.actors.talk.update(dt); });
      E.register(function (dt) { if (mode === 'title') return; tick(dt); });
      E.register(function (dt) { UI.hud.update(dt); });
      E.register(function (dt) { if (!(UI.os && UI.os.vis)) UI.dialogue.update(dt); });
      E.register(function (dt) { if (!(UI.os && UI.os.vis)) UI.cutscene.update(dt); });
      E.register(function (dt) { if (UI.map && UI.map.update) UI.map.update(dt); });
      E.register(function (dt) { if (mode === 'play' && UI.story && !(UI.os && UI.os.vis)) UI.story.update(dt); });
      E.register(function (dt) { A.updateAmbient(dt); A.updateMusic(dt); });
      E.register(function (dt) { I.flush(); });
      G.applySettings();
      try { G.perfAuto(); } catch (ePA) { }
      // 调试/低配加速：?fast=1 关阴影 + 低像素比（无头测试用）
      try {
        if (/[?&]fast=1/.test(location.search)) {
          E.renderer.shadowMap.enabled = false;
          E.setQuality('low');
          E.resize();
          E.renderer.setPixelRatio(0.55);
        }
      } catch (e) { }
      // 音频在首次交互时唤醒（R77d：catch 不再静默吞错——音频建不起来要能看见，并尝试用 resume 兜底）
      var wake = function () {
        try { A.init(); A.resume(); A.setMood(A.mood || 'title'); }
        catch (eAW) { console.error('[audio] wake failed', eAW); try { if (A.ctx && A.ctx.resume) A.ctx.resume(); } catch (e2) { } }
        window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake);
      };
      window.addEventListener('pointerdown', wake); window.addEventListener('keydown', wake);
      // 标题按钮
      $('btnNew').addEventListener('click', function () { G.newGame(); });
      if ($('btnTest')) $('btnTest').addEventListener('click', function () { G.newTestGame(); });
      $('btnContinue').addEventListener('click', function () { G.continueGame(); });
      $('btnSettings').addEventListener('click', function () { UI.settings.open(); });
      $('btnAbout').addEventListener('click', function () { UI.saves.about(); });
      // 标题镜头初始
      _titleT = 0;
      // ---- 构建收尾：静态合并 + 颜色空间修正 ----
      // 1) 小方家那一片 1900 多个小网格合并成几十个，draw call 直接降一个数量级（卡顿的主因）
      try {
        var lot = E.scene.getObjectByName('home_lot');
        if (lot) { var mr = U.mergeStatic(lot, { cell: 64 }); window.__XF_MERGE = mr; }
      } catch (e3) { console.error('merge failed', e3); }
      // 2) 旧版 three 没有颜色管理，统一把材质色/顶点色转线性，画面才不会再惨白发灰
      try { window.__XF_COLORS = U.fixColorSpace(E.scene); } catch (e4) { console.error('color fix failed', e4); }
      if (UI.hud) UI.hud.setVisible(false);
      P.hidden = true; P.inputLocked = true; P.cameraLocked = true;
      if (A.ready) A.setMood('title');
    }]
  ];

  function runSteps() {
    var i = 0, bar = $('loadbar'), tip = $('loadtip'), loading = $('loading');
    function next() {
      if (i >= STEPS.length) {
        loading.classList.add('done'); setTimeout(function () { loading.style.display = 'none'; }, 700);
        mode = 'title'; G.mode = 'title';
        showTitle(true);
        E.start();
        // URL 调试参数：?skip=1 直接开始新游戏并跳过开场；?chapter=N 直接进入第 N 章
        var q = {};
        try { location.search.replace(/[?&]([^=&]+)=?([^&]*)/g, function (m, k, v) { q[k] = decodeURIComponent(v || '1'); }); } catch (e) { }
        window.__XF_DEBUG = q;
        if (q.test) {
          // ?test=1：直接进测试版本（可配合 tx/ty/tz/tr 指定临时落脚点、ignoreLast=1 忽略上次位置）
          try {
            var tp = q.tx ? [parseFloat(q.tx), parseFloat(q.ty || 0.5), parseFloat(q.tz || 0), parseFloat(q.tr || 0)] : null;
            G.newTestGame({ pos: tp, ignoreSaved: !!q.ignoreLast });
            if (q.catcam) {
              // 调试机位：直接看小方家后院的廿七
              XF.engine.register(function () { var cam = XF.engine.camera; cam.position.set(-543.4, 2.25, 1018.6); cam.lookAt(-548, 1.45, 1014); });
            }
          } catch (e5) { console.error('[test]', e5); }
          if (q.hud === '0' && UI.hud) UI.hud.setVisible(false);
          // 截图/调试：&wheel=1 启动时直接呼出主角轮盘
          if (q.wheel && XF.duo && XF.duo.ui && XF.duo.ui.openWheel) XF.duo.ui.openWheel();
          return;
        }
        if (q.skip || q.chapter) {
          // 跳过开场：直接进入
          showTitle(false); mode = 'play'; G.mode = 'play';
          P.hidden = false; P.inputLocked = false; P.cameraLocked = false;
          if (UI.hud) UI.hud.setVisible(true);
          P.teleport(q.x ? parseFloat(q.x) : 14.6, q.y ? parseFloat(q.y) : 0.2, q.z ? parseFloat(q.z) : -84, q.ry ? parseFloat(q.ry) : 2.71, true);
          P.snapCamera();
          var idx = q.chapter ? parseInt(q.chapter, 10) - 1 : 0;
          if (!q.nostory) UI.story.startChapter(Math.max(0, Math.min(XF.data.story.chapters.length - 1, idx)));
          if (q.cam) P.camDist = parseFloat(q.cam);
          if (q.hud === '0' && UI.hud) UI.hud.setVisible(false);
        }
        return;
      }
      var step = STEPS[i];
      var pct = Math.round(i / STEPS.length * 100);
      tip.textContent = step[0] + '（' + pct + '%）';
      bar.style.width = pct + '%';
      setTimeout(function () {
        var r = null;
        try { r = step[1](); }
        catch (err) { console.error('BOOT STEP FAILED [' + i + ']', step[0], err); tip.textContent = '加载出错：' + (err && err.message ? err.message : err); window.__XF_BOOT_ERR = String(err && err.stack || err); return; }
        // R29：步骤可返回 Promise（如缓存读取），进度条等它完成再走，不再跳变
        Promise.resolve(r && r.then ? r : null).then(function () {
          i++;
          bar.style.width = Math.round(i / STEPS.length * 100) + '%';
          next();
        }, function (err) {
          console.error('BOOT STEP ASYNC FAILED [' + i + ']', step[0], err);
          tip.textContent = '加载出错：' + (err && err.message ? err.message : err);
          window.__XF_BOOT_ERR = String(err && err.stack || err);
        });
      }, 30);
    }
    next();
  }

  // 启动（脚本位于 body 末尾，DOM 已就绪）
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runSteps); else runSteps();
})();
