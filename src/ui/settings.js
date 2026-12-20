/* 小方趣生活 · 设置（ESC：画面/操作/声音/游戏）/ 存档读档弹窗 / 关于 / 背包(B) / 商店 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};

  // ---------- 数字拖拽输入框（禁用滑块：按住左右拖拽调整，单击直接输入） ----------
  function numDrag(parent, opt) {
    // opt: {value, min, max, step, fmt, onChange}
    var wrap = document.createElement('span'); wrap.className = 'numdrag';
    var inp = document.createElement('input'); inp.type = 'text'; inp.value = opt.fmt ? opt.fmt(opt.value) : String(opt.value);
    wrap.appendChild(inp);
    var val = opt.value, dragging = false, moved = false, sx = 0, sv = 0;
    function set(v, fire) {
      v = Math.max(opt.min, Math.min(opt.max, v));
      if (opt.step) v = Math.round(v / opt.step) * opt.step;
      v = Math.round(v * 1000) / 1000;
      val = v; inp.value = opt.fmt ? opt.fmt(v) : String(v);
      if (fire && opt.onChange) opt.onChange(v);
    }
    inp.addEventListener('mousedown', function (e) { dragging = true; moved = false; sx = e.clientX; sv = val; e.preventDefault(); });
    window.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 3) moved = true;
      if (moved) { var span = (opt.max - opt.min) / 220; set(sv + dx * span * (opt.step ? Math.max(1, Math.round(0.1 / span)) : 1), true); }
    });
    window.addEventListener('mouseup', function () {
      if (!dragging) return; dragging = false;
      if (!moved) { inp.focus(); inp.select(); }
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { var v = parseFloat(inp.value); if (!isNaN(v)) set(v, true); else set(val, false); inp.blur(); e.stopPropagation(); }
      e.stopPropagation();
    });
    inp.addEventListener('blur', function () { var v = parseFloat(inp.value); if (!isNaN(v)) set(v, true); else set(val, false); });
    parent.appendChild(wrap);
    return { el: wrap, input: inp, set: set, get: function () { return val; } };
  }
  XF.ui.numDrag = numDrag;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  // =====================================================================
  var S = { open: false, tab: 'video', tabEls: {}, paneEls: {}, mask: null };
  XF.ui.settings = S;

  var TABS = [
    { id: 'video', name: '画面' }, { id: 'control', name: '操作' }, { id: 'audio', name: '声音' }, { id: 'game', name: '游戏' }
  ];

  S.build = function () {
    if (this.mask) return;
    var mask = el('div', 'modal-mask hidden'); mask.id = 'settingsMask';
    mask.innerHTML = '<div class="modal panel in" id="settingsModal"><div class="mhead"><h2>设置</h2><div class="close" id="setClose">✕</div></div><div class="settings-body"><div class="settings-tabs" id="setTabs"></div><div class="settings-pane scroll" id="setPane"></div></div><div class="mfoot"><button class="btn small" id="setReset">恢复默认</button><button class="btn small primary" id="setDone">完成 (Esc)</button></div></div>';
    document.getElementById('ui').appendChild(mask);
    this.mask = mask;
    var tabsEl = mask.querySelector('#setTabs'); this.paneEl = mask.querySelector('#setPane');
    var self = this;
    TABS.forEach(function (t) {
      var e = el('div', 'tab', t.name);
      e.addEventListener('click', function () { self.selectTab(t.id); });
      tabsEl.appendChild(e); self.tabEls[t.id] = e;
    });
    mask.querySelector('#setClose').addEventListener('click', function () { self.close(); });
    mask.querySelector('#setDone').addEventListener('click', function () { self.close(); });
    mask.querySelector('#setReset').addEventListener('click', function () { self.resetDefaults(); });
    mask.addEventListener('click', function (e) { if (e.target === mask) self.close(); });
  };

  S.resetDefaults = function () {
    var E = XF.engine, s = E.settings;
    s.post = true; s.bloom = 0.7; s.resScale = 1; s.shadows = true; s.sens = 1; s.fov = 62;
    E.setQuality('high');
    if (XF.player) XF.player.fovBase = 62;
    E.renderer.shadowMap.enabled = true;
    if (XF.sky && XF.sky.sun) XF.sky.sun.castShadow = true;
    if (XF.input) { XF.input.lockEnabled = true; XF.input.releaseLock(); }
    if (XF.audio) { XF.audio.vol.master = 0.7; XF.audio.vol.music = 0.35; XF.audio.vol.sfx = 0.7; XF.audio.vol.amb = 0.5; XF.audio.setVolumes(XF.audio.vol); }
    XF.game.saveSettings();
    this.selectTab(this.tab);
    if (XF.ui.hud) XF.ui.hud.toast('已恢复默认设置');
  };

  S.selectTab = function (id) {
    this.tab = id;
    for (var k in this.tabEls) this.tabEls[k].classList.toggle('on', k === id);
    this.paneEl.innerHTML = '';
    this['pane_' + id](this.paneEl);
  };

  function srow(parent, label, sub, ctrlEl) {
    var r = el('div', 'srow');
    var l = el('div', 'lbl', label + (sub ? '<small>' + sub + '</small>' : ''));
    r.appendChild(l); if (ctrlEl && ctrlEl.el) ctrlEl = ctrlEl.el; if (ctrlEl) r.appendChild(ctrlEl);
    // 整行可点：开关行点整行也能切、分段行点标签也能选
    if (ctrlEl && ctrlEl.classList && ctrlEl.classList.contains('switch')) {
      r.classList.add('clickrow');
      r.addEventListener('click', function (e) { if (e.target.closest('.switch')) return; ctrlEl.click(); });
    }
    parent.appendChild(r); return r;
  }
  function seg(opts, cur, cb) {
    var s = el('div', 'seg');
    opts.forEach(function (o) {
      var b = document.createElement('button'); b.textContent = o.t; if (o.v === cur) b.className = 'on';
      b.addEventListener('click', function () { s.querySelectorAll('button').forEach(function (x) { x.className = ''; }); b.className = 'on'; cb(o.v); });
      s.appendChild(b);
    });
    return s;
  }
  function toggle(on, cb) {
    var b = el('button', 'switch' + (on ? ' on' : ''));
    b.addEventListener('click', function () { on = !on; b.classList.toggle('on', on); cb(on); });
    return b;
  }
  function grp(parent, t) { parent.appendChild(el('div', 'grp', t)); }

  // —— 画面 ——
  S.pane_video = function (p) {
    var E = XF.engine, st = E.settings;
    grp(p, '画质与性能');
    srow(p, '画质预设', '「低」适合老旧电脑，关闭后处理与阴影', seg([{ t: '高', v: 'high' }, { t: '中', v: 'medium' }, { t: '低', v: 'low' }], E.quality, function (v) { E.setQuality(v); XF.game.saveSettings(); }));
    srow(p, '后期处理', '泛光 / 太阳六边形光斑 / 丁达尔光柱 / 暗角 / 色散 / 胶片颗粒', toggle(st.post, function (on) { st.post = on; XF.game.saveSettings(); }));
    srow(p, '泛光强度', '夜间霓虹与灯光的光晕', numDrag(p, { value: st.bloom, min: 0, max: 2, step: 0.05, onChange: function (v) { st.bloom = v; XF.game.saveSettings(); } }));
    srow(p, '渲染分辨率', '低于 1 可提高帧率（偏糊）', numDrag(p, { value: st.resScale, min: 0.5, max: 1.0, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.resScale = v; E.resize(); XF.game.saveSettings(); } }));
    srow(p, '阴影', '建筑与树的实时影子', toggle(st.shadows !== false, function (on) { st.shadows = on; E.renderer.shadowMap.enabled = on; if (XF.sky && XF.sky.sun) XF.sky.sun.castShadow = on; XF.game.saveSettings(); }));
    // R29：本地缓存用量 + 一键清除（IndexedDB，硬上限 1GB，超限自动 LRU 淘汰）
    if (XF.cache) {
      var cbtn = document.createElement('button');
      cbtn.className = 'btn small';
      function fmtB(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB'; }
      function refreshC() { cbtn.textContent = fmtB(XF.cache.usage()) + ' · ' + XF.cache.count() + ' 条 · 清除'; }
      refreshC();
      cbtn.addEventListener('click', function () { XF.cache.clear().then(refreshC); if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast('本地缓存已清除'); });
      srow(p, '本地缓存', '程序化贴图跨会话复用，硬上限 1GB，超了自动清最旧的', cbtn);
    }
    grp(p, '镜头');
    srow(p, '视野 FOV', '默认 62', numDrag(p, { value: st.fov || 62, min: 50, max: 85, step: 1, onChange: function (v) { st.fov = v; if (XF.player) XF.player.fovBase = v; XF.game.saveSettings(); } }));
    srow(p, '视距（米）', '近处薄雾、超视距的景物直接不渲染；调低更流畅，调高看得更远', numDrag(p, { value: st.viewDist || 720, min: 220, max: 1600, step: 20, onChange: function (v) { st.viewDist = v; XF.game.saveSettings(); } }));
  };
  // —— 操作 ——
  S.pane_control = function (p) {
    var st = XF.engine.settings;
    grp(p, '鼠标 / 触屏');
    srow(p, '锁定鼠标视角', '默认开启：点击画面后隐藏光标、直接转视角；打开手机/电脑时自动恢复鼠标', toggle(!!XF.input.lockEnabled, function (on) { XF.input.lockEnabled = on; if (!on) XF.input.releaseLock(); XF.game.saveSettings(); }));
    srow(p, '视角灵敏度', '拖拽数值框左右滑，或单击输入', numDrag(p, { value: st.sens || 1, min: 0.3, max: 2.5, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.sens = v; XF.game.saveSettings(); } }));
    grp(p, '键位');
    var keys = [['W A S D / 方向键', '移动（相对镜头四向）'], ['Shift', '奔跑'], ['空格', '跳跃'], ['E', '互动 / 对话继续'], ['P', '手机（Nexus OS 26 Mobile）'], ['M', '大地图与导航'], ['B', '背包'], ['F', '拍照（存入手机相册）'], ['V', '第一人称 / 第三人称切换'], ['Esc', '设置 / 关闭界面'], ['鼠标左键', '点击画面锁定视角，滚轮缩放']];
    keys.forEach(function (k) { srow(p, k[0], k[1], null); });
  };
  // —— 声音 ——
  S.pane_audio = function (p) {
    var A = XF.audio;
    grp(p, '音量（0 ~ 1）');
    [['master', '主音量'], ['music', '音乐'], ['sfx', '音效'], ['amb', '环境声（风/海浪/雨）']].forEach(function (k) {
      srow(p, k[1], '', numDrag(p, { value: A.vol[k[0]], min: 0, max: 1, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { A.vol[k[0]] = v; A.setVolumes(A.vol); XF.game.saveSettings(); } }));
    });
    grp(p, '说明');
    srow(p, '全部声音为程序化合成', 'WebAudio 实时生成，没有音频文件', null);
  };
  // —— 游戏 ——
  S.pane_game = function (p) {
    grp(p, '存档');
    var row = el('div', 'srow'); row.innerHTML = '<div class="lbl">手动存档 / 读档<small>5 个手动槽位 + 1 个自动槽</small></div>';
    var b1 = el('button', 'btn small primary', '打开存档'); b1.addEventListener('click', function () { S.close(); XF.ui.saves.open('both'); });
    row.appendChild(b1); p.appendChild(row);
    var row2 = el('div', 'srow'); row2.innerHTML = '<div class="lbl">回到标题画面<small>当前进度会自动存入自动槽</small></div>';
    var b2 = el('button', 'btn small', '回到标题'); b2.addEventListener('click', function () { S.close(); XF.game.toTitle(); });
    row2.appendChild(b2); p.appendChild(row2);
    grp(p, '时间流逝');
    var row3 = el('div', 'srow'); row3.innerHTML = '<div class="lbl">游戏时间倍率<small>1 现实秒 = 0.5 游戏分钟（1.0 为默认）</small></div>';
    row3.appendChild(numDrag(p, { value: XF.clock.timeScale || 1, min: 0.25, max: 4, step: 0.25, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { XF.clock.timeScale = v; } }).el);
    p.appendChild(row3);
    grp(p, '操作帮助');
    var row4 = el('div', 'srow'); row4.innerHTML = '<div class="lbl">怎么玩？<small>跟着右上角任务追踪走；打不开局面时按 M 看地图选目的地导航</small></div>';
    var b4 = el('button', 'btn small', '关于本作'); b4.addEventListener('click', function () { S.close(); XF.ui.saves.about(); });
    row4.appendChild(b4); p.appendChild(row4);
  };

  S.open = function () {
    this.build();
    if (this.vis) return;
    this.vis = true; this.mask.classList.remove('hidden');
    if (XF.player) { XF.player.inputLocked = true; XF.player.vx = XF.player.vz = 0; }
    if (XF.input) XF.input.releaseLock();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    this.selectTab(this.tab || 'video');
  };
  S.close = function () {
    if (!this.vis) return;
    this.vis = false; this.mask.classList.add('hidden');
    if (XF.player) { XF.player.inputLocked = false; XF.player.camSnap = true; }
    if (XF.audio && XF.audio.ready) XF.audio.sfx('uiBack');
  };
  S.toggle = function () { this.vis ? this.close() : this.open(); };

  // =====================================================================
  // 存档弹窗
  var Sv = { vis: false, mode: 'both', mask: null };
  XF.ui.saves = Sv;
  Sv.open = function (mode) {
    this.mode = mode || 'both';
    var self = this;
    if (this.mask) { this.mask.parentNode.removeChild(this.mask); this.mask = null; }
    var mask = el('div', 'modal-mask'); mask.id = 'saveMask';
    var m = el('div', 'modal panel in'); m.id = 'saveModal';
    m.innerHTML = '<div class="mhead"><h2>' + (this.mode === 'load' ? '读取存档' : (this.mode === 'save' ? '保存游戏' : '存档 / 读档')) + '</h2><div class="close" id="saveClose">✕</div></div><div class="save-list scroll" style="max-height:60vh"></div>';
    mask.appendChild(m); document.getElementById('ui').appendChild(mask);
    this.mask = mask; this.vis = true;
    var list = m.querySelector('.save-list');
    XF.save.list().forEach(function (s) {
      var it = el('div', 'save-item' + (s.slot === 'auto' ? ' auto' : ''));
      var d = s.wrap ? s.wrap.data : null;
      var when = s.wrap ? new Date(s.wrap.t).toLocaleString('zh-CN', { hour12: false }) : '';
      var info = d ? (d.area || '方岛') + ' · 第 ' + (d.chapter || 1) + ' 章 ' + (d.chapterTitle || '') + ' · 方币 ' + (d.money || 0) : '（空）';
      it.innerHTML = '<div class="slot">' + (s.slot === 'auto' ? '自动' : '存档 ' + s.slot) + '</div><div class="info"><b>' + info + '</b><small>' + (when || '尚未使用') + '</small></div>';
      it.addEventListener('click', function () {
        if (self.mode === 'load') { if (!d) return; self.close(); XF.game.loadFrom(s.slot); }
        else if (self.mode === 'save') {
          if (s.slot === 'auto') { if (XF.ui.hud) XF.ui.hud.toast('自动槽由游戏自动写入'); return; }
          if (XF.game.saveTo(s.slot)) { if (XF.ui.hud) XF.ui.hud.toast('已保存到 存档 ' + s.slot); self.close(); }
        } else {
          if (d) { self.close(); XF.game.loadFrom(s.slot); }
          else if (s.slot !== 'auto') { if (XF.game.saveTo(s.slot)) { if (XF.ui.hud) XF.ui.hud.toast('已保存到 存档 ' + s.slot); self.close(); } }
        }
      });
      list.appendChild(it);
    });
    mask.querySelector('#saveClose').addEventListener('click', function () { self.close(); });
    mask.addEventListener('click', function (e) { if (e.target === mask) self.close(); });
  };
  Sv.close = function () { this.vis = false; if (this.mask) { this.mask.parentNode.removeChild(this.mask); this.mask = null; } };

  Sv.about = function () {
    var mask = el('div', 'modal-mask');
    var m = el('div', 'modal panel in'); m.style.width = 'min(560px,92vw)';
    m.innerHTML = '<div class="mhead"><h2>关于《小方趣生活 · 方岛篇》</h2><div class="close">✕</div></div><div style="padding:18px 24px 24px;font-size:14px;line-height:1.85;color:var(--sub)"><p style="margin-top:0;color:var(--text)"><b>小方工作室</b> · 纯 AI 制作的 3D 开放世界生活模拟游戏。</p><p>依据《小方趣生活》小说四部（方岛篇）原文改编，地点、角色、台词与章节均取材自原文。</p><p>零外部素材：所有模型、贴图、天空、海面、声音（WebAudio）全部由代码程序化生成；仅使用本地 Three.js 渲染库。</p><p>操作：WASD 移动 · Shift 奔跑 · 空格跳跃 · E 互动 · P 手机 · M 地图 · B 背包 · F 拍照 · Esc 设置</p><p style="color:var(--gold)">来了，就是方岛方。</p></div>';
    mask.appendChild(m); document.getElementById('ui').appendChild(mask);
    mask.querySelector('.close').addEventListener('click', function () { mask.parentNode.removeChild(mask); });
    mask.addEventListener('click', function (e) { if (e.target === mask) mask.parentNode.removeChild(mask); });
  };

  // =====================================================================
  // 背包
  var B = { open: false, mask: null, sel: -1 };
  XF.ui.bag = B;
  B.openModal = function () {
    if (this.open) return;
    this.open = true;
    var G = XF.game, self = this;
    var mask = el('div', 'modal-mask'); this.mask = mask;
    var m = el('div', 'modal panel in'); m.id = 'bagModal';
    m.innerHTML = '<div class="mhead"><h2>背包</h2><div class="close" id="bagClose">✕</div></div><div class="bag-body"><div class="bag-left"><div class="bag-grid" id="bagGrid"></div><div style="font-size:12px;color:var(--sub);margin-top:8px" id="bagCap"></div></div><div class="bag-right" id="bagRight"></div></div>';
    mask.appendChild(m); document.getElementById('ui').appendChild(mask);
    if (XF.player) { XF.player.inputLocked = true; XF.player.vx = XF.player.vz = 0; }
    if (XF.input) XF.input.releaseLock();
    mask.querySelector('#bagClose').addEventListener('click', function () { self.closeModal(); });
    mask.addEventListener('click', function (e) { if (e.target === mask) self.closeModal(); });
    this.render();
  };
  B.closeModal = function () { if (!this.open) return; this.open = false; if (this.mask) { this.mask.parentNode.removeChild(this.mask); this.mask = null; } if (XF.player) XF.player.inputLocked = false; };
  B.toggle = function () { this.open ? this.closeModal() : this.openModal(); };
  B.render = function () {
    if (!this.mask) return;
    var G = XF.game, bag = G.state.bag || [], self = this;
    var grid = this.mask.querySelector('#bagGrid');
    var cap = 24 + (G.hasItem('backpack') ? 3 : 0);
    grid.innerHTML = '';
    for (var i = 0; i < cap; i++) {
      var cell = el('div', 'bag-cell'); var it = bag[i];
      if (it) { var def = XF.data.items[it.id] || { name: it.id }; cell.classList.add('filled'); if (def.kind === '猫用品') cell.classList.add('cat'); cell.textContent = def.name.slice(0, 3); cell.title = def.name + ' ×' + it.count; if (it.count > 1) cell.innerHTML = def.name.slice(0, 2) + '<sub style="position:absolute;right:2px;bottom:0;font-size:10px;color:var(--gold)">' + it.count + '</sub>'; }
      (function (idx) { cell.addEventListener('click', function () { B.sel = idx; B.render(); }); })(i);
      grid.appendChild(cell);
    }
    this.mask.querySelector('#bagCap').textContent = '容量 ' + bag.length + ' / ' + cap + ' · 点击物品查看';
    var right = this.mask.querySelector('#bagRight');
    var sel = bag[this.sel];
    function rows() {
      return bag.map(function (it, idx) { var d = XF.data.items[it.id] || { name: it.id, kind: '', desc: '' }; return '<div class="bag-item"><div><b>' + d.name + '</b> ×' + it.count + '<small>' + (d.kind || '') + ' · ' + (d.desc || '') + '</small></div>' + (d.kind === '食物' ? '<button class="btn small" data-eat="' + idx + '">食用</button>' : '') + '</div>'; }).join('');
    }
    right.innerHTML = '<div style="font-size:13px;color:var(--sub);margin-bottom:8px">物品列表（' + bag.length + ' 件）</div>' + (bag.length ? rows() : '<div style="color:var(--sub);font-size:14px">背包空空的。去便利店买点东西吧。</div>');
    right.querySelectorAll('[data-eat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-eat'), 10); var it = bag[idx]; if (!it) return;
        var d = XF.data.items[it.id];
        G.removeItem(it.id, 1); G.state.satiety = Math.min(100, (G.state.satiety || 60) + (d.satiety || 10));
        if (XF.audio && XF.audio.ready) XF.audio.sfx('eat');
        if (XF.ui.hud) XF.ui.hud.toast('吃了 <b>' + d.name + '</b>，饱腹 +' + (d.satiety || 10));
        B.render();
      });
    });
  };

  // =====================================================================
  // 商店弹窗
  var Sh = { open: false, mask: null, shopId: null, cb: null };
  XF.ui.shop = Sh;
  Sh.openShop = function (shopId, cb, opts) {
    var shop = XF.data.shops[shopId]; if (!shop) return;
    this.shopId = shopId; this.cb = cb || null; this.opts = opts || {};
    if (this.mask) { this.mask.parentNode.removeChild(this.mask); this.mask = null; }
    var self = this, G = XF.game;
    var mask = el('div', 'modal-mask shop-mask'); this.mask = mask; this.open = true;
    var title = this.opts.title || shop.name;
    var line = this.opts.clerkLine || '';
    var m = el('div', 'modal panel in'); m.id = 'shopModal';
    m.innerHTML = '<div class="mhead"><h2>' + title + ' <span class="tag" style="margin-left:8px">方币 ' + G.state.money + '</span></h2><div class="close" id="shopClose">✕</div></div>'
      + (line ? '<div style="display:flex;align-items:center;gap:10px;margin:0 18px 6px;padding:9px 12px;border-radius:12px;background:rgba(62,147,189,0.10);font-size:13px;line-height:1.55"><span style="font-size:20px">🙂</span><span><b>' + (this.opts.clerkName || '店员') + '</b>：' + line + '</span></div>' : '')
      + '<div class="shop-list scroll" id="shopList"></div>';
    mask.appendChild(m); document.getElementById('ui').appendChild(mask);
    if (XF.player) { XF.player.inputLocked = true; XF.player.vx = XF.player.vz = 0; }
    if (XF.input) XF.input.releaseLock();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    mask.querySelector('#shopClose').addEventListener('click', function () { self.close(); });
    mask.addEventListener('click', function (e) { if (e.target === mask) self.close(); });
    this.renderList();
  };
  Sh.renderList = function () {
    var shop = XF.data.shops[this.shopId], self = this, G = XF.game, list = this.mask.querySelector('#shopList');
    list.innerHTML = '';
    shop.stock.forEach(function (itemId) {
      var d = XF.data.items[itemId]; if (!d) return;
      var it = el('div', 'shop-item');
      it.innerHTML = '<div class="si-main"><b>' + d.name + '</b><small>' + (d.desc || '') + '</small></div><span class="price">' + d.price + '</span><button class="btn small primary">购买</button>';
      it.querySelector('button').addEventListener('click', function () {
        var label0 = (self.opts && self.opts.title) || shop.name;
        if (d.price > 0 && G.state.money < d.price) {
          if (XF.audio && XF.audio.ready) XF.audio.sfx('fail');
          if (XF.ui.hud) XF.ui.hud.toast('方币不够…（还差 ' + (d.price - G.state.money) + '）');
          return;
        }
        if (!G.addItem(itemId, 1)) { if (XF.audio && XF.audio.ready) XF.audio.sfx('fail'); return; }
        if (d.price > 0) G.spend(d.price);
        if (shop.hold && XF.player && XF.player.holdItem) XF.player.holdItem(itemId, d.name);
        if (XF.audio && XF.audio.ready) XF.audio.sfx('buy');
        if (d.price > 0) {
          if (XF.ui.hud) XF.ui.hud.toast('在「' + label0 + '」购买 <b>' + d.name + '</b>，花费 ' + d.price + ' 方币', true);
          if (self.opts && self.opts.onBuy) { try { self.opts.onBuy(itemId, d); } catch (e) { } }
        } else if (XF.ui.hud) XF.ui.hud.toast('领取了 <b>' + d.name + '</b>');
        self.renderList();
      });
      list.appendChild(it);
    });
    var h = this.mask.querySelector('.mhead h2');
    h.innerHTML = ((this.opts && this.opts.title) || shop.name) + ' <span class="tag" style="margin-left:8px">方币 ' + G.state.money + '</span>';
  };
  Sh.close = function () {
    if (!this.open) return;
    this.open = false;
    if (this.mask) { this.mask.parentNode.removeChild(this.mask); this.mask = null; }
    if (XF.player) XF.player.inputLocked = false;
    if (XF.audio && XF.audio.ready) XF.audio.sfx('uiBack');
    var cb = this.cb; this.cb = null; if (cb) cb();
  };
})();