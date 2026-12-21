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
    { id: 'video', name: '画面' }, { id: 'gfx', name: '高级画质' }, { id: 'control', name: '操作' }, { id: 'audio', name: '声音' }, { id: 'game', name: '游戏' }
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
    var pr = E.profile || {};
    s.post = !(pr.software || pr.mobile); s.bloom = 0.7; s.resScale = pr.software ? 0.55 : (pr.mobile ? 0.8 : 1); s.shadows = !(pr.software || pr.mobile); s.sens = 1; s.fov = 62;
    // R37 高级画质默认值
    s.aa = 'fxaa'; s.ssaa = 1.0; s.sharp = 0.55; s.god = 1.0; s.flare = 1.0; s.ssao = 0.65; s.film = 0.35; s.ca = 0.5; s.vig = 0.34; s.grain = 0.5; s.sat = 1.08; s.autoPerf = true; s.occ = true;
    s.viewDist = pr.software ? 380 : (pr.mobile ? 460 : 1400);
    E.setQuality(pr.software ? 'low' : (pr.mobile ? 'medium' : 'ultra'));
    if (XF.player) XF.player.fovBase = 62;
    E.renderer.shadowMap.enabled = s.shadows;
    if (XF.sky && XF.sky.sun) XF.sky.sun.castShadow = s.shadows;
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
    var _pr = E.profile || {};
    var _gpuTxt = _pr.software ? ('未检测到独立显卡 · 软件渲染（' + (_pr.gpu || '未知') + '）· 默认流畅档，也可手动开超高（自动降档保帧率）') : (_pr.mobile ? '移动端设备 · 默认均衡档，自动显示虚拟摇杆与触屏按钮' : ('显卡：' + (_pr.gpu || '未知') + ' · 超高画质默认开启'));
    var gRow = el('div', 'srow'); gRow.appendChild(el('div', 'lbl', '当前设备<small>' + _gpuTxt + '</small>')); p.appendChild(gRow);
    srow(p, '画质预设', '超高 = 超采样锐化 + 法线材质增强 + 厚积云云影 + 远视距；低 = 偏糊省电', seg([{ t: '超高', v: 'ultra' }, { t: '高', v: 'high' }, { t: '中', v: 'medium' }, { t: '低', v: 'low' }], E.quality, function (v) { E.setQuality(v); XF.game.saveSettings(); }));
    // R37：所有后期/抗锯齿开关集中到独立的「高级画质」页，这里只留画质预设与分辨率
    var _advRow = el('div', 'srow'); _advRow.innerHTML = '<div class="lbl">抗锯齿 / 后期处理 / 电影调色<small>已在顶部「高级画质」独立页统一调节：FXAA、SSAA、锐化、SSAO、丁达尔、光斑、色散、暗角、颗粒、ACES</small></div>';
    var _advBtn = el('button', 'btn small', '打开高级画质'); _advBtn.addEventListener('click', function () { S.selectTab('gfx'); });
    _advRow.appendChild(_advBtn); p.appendChild(_advRow);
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
    srow(p, '视距（米）', '近处薄雾、超视距的景物直接不渲染；超高画质默认 1400m，最远 2400m', numDrag(p, { value: st.viewDist || 720, min: 220, max: 2400, step: 20, onChange: function (v) { st.viewDist = v; XF.game.saveSettings(); } }));
  };
  // —— 高级画质（R37 独立页：抗锯齿 / 超采样 / 后期处理 / 电影调色 / 性能）——
  S.pane_gfx = function (p) {
    var E = XF.engine, st = E.settings, pr = E.profile || {};
    function save() { if (XF.game && XF.game.saveSettings) XF.game.saveSettings(); }
    grp(p, '总开关 · 抗锯齿');
    var note = el('div', 'srow'); note.style.display = 'block';
    note.innerHTML = '<div class="lbl" style="max-width:100%">高级画质体验区<small>「超高」画质下启用：FXAA 边缘抗锯齿 + 可选 1.5× 超采样（SSAA）+ 4 邻域锐化 + SSAO 环境光遮蔽 + ACES 电影调色 + 丁达尔光柱 + 六边形镜头光斑；高/中档会按比例减弱，低档自动关闭后期以保帧率。</small></div>';
    p.appendChild(note);
    srow(p, '后期处理', '关闭后画面直出（无泛光/丁达尔/光斑/SSAO/调色），最省性能', toggle(!!st.post, function (on) { st.post = on; E.resize(); save(); }));
    srow(p, '抗锯齿 FXAA', '在边缘方向做定向混合，压平建筑/树叶/人物轮廓的阶梯锯齿', seg([{ t: '关闭', v: 'off' }, { t: 'FXAA', v: 'on' }], st.aa === 'off' ? 'off' : 'on', function (v) { st.aa = v === 'on' ? 'fxaa' : 'off'; save(); }));
    srow(p, '超采样倍率 SSAA', '以更高分辨率渲染场景再缩放回屏幕（1.5× 最锐利，显卡压力也最大）', seg([{ t: '1.0×', v: 1.0 }, { t: '1.25×', v: 1.25 }, { t: '1.5×', v: 1.5 }], Math.round((st.ssaa || 1) * 100) / 100, function (v) { st.ssaa = v; E.resize(); save(); }));
    srow(p, '锐化强度', '0 = 关闭；0.55 为超高默认，更高更「刀锐」', numDrag(p, { value: st.sharp !== undefined ? st.sharp : 0.55, min: 0, max: 1.5, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.sharp = v; save(); } }));
    grp(p, '光影后期');
    srow(p, '泛光强度', '太阳、霓虹、路灯、水面高光的柔光光晕', numDrag(p, { value: st.bloom !== undefined ? st.bloom : 0.7, min: 0, max: 2, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.bloom = v; save(); } }));
    srow(p, '丁达尔光束', '体积光柱强度：阳光穿过树冠/云层/建筑缝隙的晨光与夕照', numDrag(p, { value: st.god !== undefined ? st.god : 1.0, min: 0, max: 2, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.god = v; save(); } }));
    srow(p, '镜头光斑', '正对太阳时的六向星芒 + 六边形光圈鬼影 + 小六边形散景', numDrag(p, { value: st.flare !== undefined ? st.flare : 1.0, min: 0, max: 2, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.flare = v; save(); } }));
    srow(p, '环境光遮蔽 SSAO', '墙角/桌底/台阶/脚边接触阴影（需要 WebGL2 深度纹理，不支持时自动跳过）', numDrag(p, { value: st.ssao !== undefined ? st.ssao : 0.65, min: 0, max: 1, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.ssao = v; save(); } }));
    srow(p, '电影调色 ACES', '冷阴影 + 暖高光分离色调 + 温和 ACES 胶片曲线；0 = 关闭', numDrag(p, { value: st.film !== undefined ? st.film : 0.35, min: 0, max: 1, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.film = v; save(); } }));
    srow(p, '饱和度', '1.00 原始；超高默认 1.08 稍提通透感', numDrag(p, { value: st.sat !== undefined ? st.sat : 1.08, min: 0.6, max: 1.4, step: 0.02, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.sat = v; save(); } }));
    srow(p, '镜头色散', '画面边缘轻微红蓝错位，模拟真实镜头；0 = 关闭', numDrag(p, { value: st.ca !== undefined ? st.ca : 0.5, min: 0, max: 1, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.ca = v; save(); } }));
    srow(p, '暗角', '画面四周压暗，聚焦中心；0 = 关闭', numDrag(p, { value: st.vig !== undefined ? st.vig : 0.34, min: 0, max: 1, step: 0.02, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.vig = v; save(); } }));
    srow(p, '胶片颗粒', '暗部细腻噪点，避免色带；0 = 关闭', numDrag(p, { value: st.grain !== undefined ? st.grain : 0.5, min: 0, max: 1, step: 0.05, fmt: function (v) { return v.toFixed(2); }, onChange: function (v) { st.grain = v; save(); } }));
    grp(p, '性能 · 全平台适配');
    srow(p, '自动降档保帧率', '帧率掉到 30 以下自动逐级降后期/分辨率/画质，回暖后自动升回；关掉则强制锁定当前档位', toggle(st.autoPerf !== false, function (on) { st.autoPerf = on; save(); }));
    srow(p, '遮挡剔除（射线）', '从相机向模型采样点发射射线，被建筑/墙完全挡住的静态模型不渲染；100m 外自动切遥远地平线多档 LOD（100–300/300–600/600–1000/1000m+ 纯色块，地标永不降成方块）', toggle(st.occ !== false, function (on) { st.occ = on; if (XF.core.culling) XF.core.culling.setOcc(on); save(); }));
    var info = el('div', 'srow'); info.style.display = 'block';
    info.innerHTML = '<div class="lbl" style="max-width:100%">设备自适应<small>' + (pr.software ? '无 GPU 软件渲染：默认流畅档；可在「画面」手动切超高，引擎会自动降低内部像素预算并逐级保帧。' : (pr.mobile ? '移动端：默认均衡档，自动开启左下虚拟摇杆 + 右下交互/跳跃/奔跑/手机/地图按钮；可手动切高档。' : '电脑端：默认超高画质（超高 1.25× 像素 + 4096 阴影 + 厚积云 + 云影 + 地平线远景缓存）。')) + '</small></div>';
    p.appendChild(info);
    srow(p, '重置高级画质', '恢复上述全部后期/抗锯齿参数为推荐值', (function () { var b = el('button', 'btn small', '恢复推荐'); b.addEventListener('click', function () { var s = E.settings; s.aa = 'fxaa'; s.ssaa = 1.0; s.sharp = 0.55; s.god = 1.0; s.flare = 1.0; s.ssao = 0.65; s.film = 0.35; s.ca = 0.5; s.vig = 0.34; s.grain = 0.5; s.sat = 1.08; s.post = true; s.bloom = 0.7; s.autoPerf = true; s.occ = true; E.resize(); if (XF.core.culling) XF.core.culling.setOcc(true); save(); S.selectTab('gfx'); if (XF.ui.hud) XF.ui.hud.toast('高级画质已恢复推荐值'); }); return b; })());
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