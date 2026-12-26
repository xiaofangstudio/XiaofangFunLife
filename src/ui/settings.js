/* 小方趣生活 · 设置（Esc：画质/界面/操作/声音/游戏）/ 存档读档弹窗 / 关于 / 背包(B) / 商店 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  // =====================================================================
  var S = { open: false, tab: 'video', tabEls: {}, paneEls: {}, mask: null };
  XF.ui.settings = S;

  var TABS = [
    { id: 'video', name: '画质与性能' },
    { id: 'interface', name: '界面' },
    { id: 'control', name: '操作' },
    { id: 'audio', name: '声音' },
    { id: 'game', name: '游戏' }
  ];

  var UI_DEFAULT = { hud: 'standard', motion: true, keyHints: true, dialogue: 'normal', style: 'glass' };

  // ---------- 即时生效状态条 ----------
  function status(msg) {
    var n = document.getElementById('setStatus');
    if (!n) return;
    n.textContent = msg || '已应用 · 已保存';
    n.classList.remove('ok');
    void n.offsetWidth;
    n.classList.add('ok');
    if (status._t) clearTimeout(status._t);
    status._t = setTimeout(function () {
      if (!document.getElementById('setStatus')) return;
      n.textContent = '设置即时生效 · 自动保存';
      n.classList.remove('ok');
    }, 2400);
  }

  function save(msg) {
    if (XF.game && XF.game.saveSettings) XF.game.saveSettings();
    status(msg || '已应用 · 已保存');
  }

  // ---------- R67：实体渲染总开关（云主机 / 手机救急） ----------
  // 独立于阴影/后期/材质：一键隐藏所有 NPC、社会车辆、空铁/公交、出租车与猫，
  // 同时让 NPC.update 直接空转跳过，省掉上千个角色的骨骼与寻路 CPU。
  S.applyEntities = function (on) {
    var C = XF.core = XF.core || {};
    C.entities = on;
    var M = C._entVis || (C._entVis = new Map());
    function reg(o) {
      if (!o) return;
      if (!on) { if (!M.has(o)) M.set(o, !!o.visible); o.visible = false; }
      else if (M.has(o)) { o.visible = M.get(o); M.delete(o); }
    }
    try { ((XF.actors && XF.actors.npc && XF.actors.npc.all) || []).forEach(function (r) { reg(r.group); }); } catch (e) {}
    try { ((XF.world && XF.world.traffic && XF.world.traffic.cars) || []).forEach(function (c) { reg(c.mesh); }); } catch (e) {}
    try { ((XF.world && XF.world.busline && XF.world.busline.buses) || []).forEach(function (b) { reg(b.obj); }); } catch (e) {}
    try { ((XF.world && XF.world.transit && XF.world.transit.fleet) || []).forEach(function (t) { (t.cars || []).forEach(reg); }); } catch (e) {}
    try { ((XF.world && XF.world.transit && XF.world.transit.fleetB) || []).forEach(function (t) { (t.cars || []).forEach(reg); }); } catch (e) {}
    try { if (XF.game && XF.game.taxi) reg(XF.game.taxi.car); } catch (e) {}
    try { ((XF.catSystem && XF.catSystem.all) || []).forEach(function (c) { reg(c.group); }); } catch (e) {}
  };
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function () {
      var E = XF.engine, st = E && E.settings;
      if (st && st.entities === false && XF.core && XF.core.entities !== false) S.applyEntities(false);
      else if (st && st.entities === false && E._frame % 90 === 0) S.applyEntities(false); // 兜住后建的对象
    });
  }

  // ---------- 界面设置：运行时立刻写入 html 属性，CSS 立即响应 ----------
  S.applyUI = function (saved) {
    var es = XF.engine && XF.engine.settings;
    if (!es) return;
    if (saved) {
      if (saved.uiHud) es.uiHud = saved.uiHud;
      if (saved.uiMotion !== undefined) es.uiMotion = saved.uiMotion;
      if (saved.uiKeyHints !== undefined) es.uiKeyHints = saved.uiKeyHints;
      if (saved.uiDialogue) es.uiDialogue = saved.uiDialogue;
      if (saved.uiStyle) es.uiStyle = saved.uiStyle;
    }
    var r = document.documentElement;
    r.setAttribute('data-ui-hud', es.uiHud || UI_DEFAULT.hud);
    r.setAttribute('data-ui-motion', es.uiMotion === false ? 'off' : 'on');
    r.setAttribute('data-ui-dialog', es.uiDialogue || UI_DEFAULT.dialogue);
    r.setAttribute('data-ui-style', es.uiStyle || UI_DEFAULT.style);
    if (document.body) document.body.classList.toggle('no-keyhints', es.uiKeyHints === false);
    r.style.setProperty('--u-dialog-scale', es.uiDialogue === 'large' ? '1.2' : '1');
  };

  S.build = function () {
    if (this.mask) return;
    var mask = el('div', 'modal-mask hidden'); mask.id = 'settingsMask';
    mask.innerHTML = '<div class="modal panel in" id="settingsModal"><div class="mhead"><h2>设置</h2><div class="close" id="setClose">✕</div></div><div class="settings-body"><div class="settings-tabs" id="setTabs"></div><div class="settings-pane scroll" id="setPane"></div></div><div class="mfoot"><span id="setStatus">设置即时生效 · 自动保存</span><span class="mfoot-btns"><button class="btn small" id="setReset">恢复默认</button><button class="btn small primary" id="setDone">完成 (Esc)</button></span></div></div>';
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
    s.post = !(pr.software || pr.mobile); s.bloom = 0.7; s.resScale = pr.software ? 0.5 : (pr.mobile ? 0.8 : 1); s.shadows = !(pr.software || pr.mobile); s.sens = 1; s.fov = 62;
    s.aa = 'fxaa'; s.ssaa = 1.0; s.sharp = 0.55; s.god = pr.software ? 0 : 1.0; s.flare = pr.software ? 0 : 1.0; s.ssao = pr.software ? 0 : 0.45; s.film = 0.35; s.ca = pr.software ? 0 : 0.25; s.vig = 0.32; s.grain = pr.software ? 0.15 : 0.3; s.sat = 1.08; s.autoPerf = true; s.occ = true;
    s.viewDist = pr.software ? 300 : (pr.mobile ? 460 : (pr.weak ? 720 : 1400));
    s.horizon = true; s.horizonDist = 3200;
    s.textures = true; s.hiWater = true; s.rainbow = true; s.hex = true; s.shadows = !(pr.software || pr.mobile);
    s.entities = true; if (S.applyEntities) S.applyEntities(true);
    s.uiHud = UI_DEFAULT.hud; s.uiMotion = UI_DEFAULT.motion; s.uiKeyHints = UI_DEFAULT.keyHints;
    s.uiDialogue = UI_DEFAULT.dialogue; s.uiStyle = UI_DEFAULT.style;
    // R59：核显轻薄本恢复默认 = 高画质（不是超高）——与引擎 weak 默认档一致
    E.setQuality(pr.software ? 'low' : (pr.mobile ? 'medium' : (pr.weak ? 'high' : 'ultra')));
    if (XF.player) XF.player.fovBase = 62;
    E.renderer.shadowMap.enabled = s.shadows;
    if (XF.sky && XF.sky.sun) XF.sky.sun.castShadow = s.shadows;
    if (XF.input) { XF.input.lockEnabled = true; XF.input.releaseLock(); }
    if (XF.audio) { XF.audio.vol.master = 0.7; XF.audio.vol.music = 0.35; XF.audio.vol.sfx = 0.7; XF.audio.vol.amb = 0.5; XF.audio.setVolumes(XF.audio.vol); }
    if (XF.clock) XF.clock.timeScale = 1;
    S.applyUI();
    save('已恢复默认设置');
    this.selectTab(this.tab);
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
      if (o.title) b.title = o.title;
      b.addEventListener('click', function () {
        s.querySelectorAll('button').forEach(function (x) { x.className = ''; });
        b.className = 'on'; cb(o.v);
      });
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

  // —— 画质与性能：全部是开关 / 已调校档位，不提供自由数值 ——
  // R62：画质分「自动挡 / 手动挡」——自动挡帧率不足时自动降档保帧（可能把画质"蹦回去"）；
  // 手动挡完全锁定、绝不自动改动，流畅度自救用「渲染清晰度」。用户改过的设置要同步进
  // 自适应基准（_perfBase），否则切挡恢复时会把我改过的项"蹦"回旧值。
  S.pane_video = function (p) {
    var E = XF.engine, st = E.settings, pr = E.profile || {};
    function syncBase() {
      var b = E._perfBase;
      if (!b) return;
      b.post = st.post; b.rs = st.resScale; b.ssaa = st.ssaa; b.vd = st.viewDist; b.rk = st.realism || 0;
      try { b.sh = E.renderer.shadowMap.enabled; } catch (eB) { }
    }
    function setMode(auto) {
      st.autoPerf = auto;
      if (E._perf) { E._perf.acc = 0; E._perf.n = 0; E._perf.good = 0; E._perf.cool = 0; E._perf.level = 0; }
      if (E._perfApply) E._perfApply(0);   // 切挡先把画质还原到基准（手动挡 = 用户设定的样子）
      syncBase();
      save(auto ? '自动挡：帧率不足时会自动降档保 30 帧' : '手动挡：画质已完全锁定，不会再自动改动');
    }
    grp(p, '画质模式');
    srow(p, '挡位', '自动挡（推荐）= 帧率不足时自动逐级降后期 / 分辨率 / 画质保 30 帧，回暖后自动升回——画质可能被"蹦回去"，这是保帧不是 bug；手动挡 = 所有画质项完全锁定、绝不自动改动，帧率不够时用下面的「渲染清晰度」自救', seg([{ t: '自动保帧', v: true }, { t: '手动锁定', v: false }], st.autoPerf !== false, function (v) { setMode(v); }));
    grp(p, '画质与性能');
    var gRow = el('div', 'srow');
    var _gpuTxt = pr.software ? ('未检测到独显 · 软件 / 核显渲染（' + (pr.gpu || '未知') + '）· 默认自适应保帧，仍可手动开高') : (pr.mobile ? '移动端 · 默认均衡档，自动显示虚拟摇杆与触屏按钮' : ('显卡：' + (pr.gpu || '未知') + ' · 画质由你决定，掉帧时自动逐级保帧'));
    gRow.appendChild(el('div', 'lbl', '当前设备<small>' + _gpuTxt + '</small>')); p.appendChild(gRow);
    srow(p, '画质预设', '极简 = 弱机/云主机救急一键档（阴影/后期/写实材质/高级水面全关 + 350m 视距）；流畅 = 无独显轻薄本；均衡 = 中档特效保 30 帧；高/超高 = 有独显再开。手动挡下选什么就是什么，绝不回弹', seg([{ t: '极简', v: 'potato' }, { t: '流畅', v: 'low' }, { t: '均衡', v: 'medium' }, { t: '高', v: 'high' }, { t: '超高', v: 'ultra' }], E.quality, function (v) { E.setQuality(v, true); save('画质已切换'); }));
    srow(p, '渲染清晰度', '内部渲染分辨率档位，均为调校值。手动挡下调低它是换流畅的首选手段（不动画质只降分辨率）；自动挡下保帧机制可能临时再压低', seg([{ t: '省电', v: 0.65 }, { t: '均衡', v: 0.82 }, { t: '清晰', v: 1.0 }], (st.resScale || 1) >= 0.93 ? 1.0 : ((st.resScale || 1) >= 0.74 ? 0.82 : 0.65), function (v) { st.resScale = v; syncBase(); E.resize(); save('清晰度已切换'); }));
    grp(p, '材质与场景');
    srow(p, 'PBR 写实贴图', '道路 / 人行道 / 路沿草带 / 泥土 / 墙面 / 屋面切换为写实材质；关闭退回纯色省显存', toggle(st.textures !== false, function (on) { st.textures = on; if (XF.pbr && XF.pbr.setEnabled) XF.pbr.setEnabled(on); else if (XF.world && XF.world.pbr && XF.world.pbr.setEnabled) XF.world.pbr.setEnabled(on); save('PBR 贴图已' + (on ? '开启' : '关闭')); }));
    srow(p, '高级水面', 'FFT 海浪 + 白沫 + 浅滩焦散 + 反射；关闭后改为低成本静海面', toggle(st.hiWater !== false, function (on) { st.hiWater = on; save('高级水面已' + (on ? '开启' : '关闭')); }));
    srow(p, '实时阴影', '建筑、树、人物的方向性影子', toggle(st.shadows !== false, function (on) { st.shadows = on; E.renderer.shadowMap.enabled = on; if (XF.sky && XF.sky.sun) XF.sky.sun.castShadow = on; syncBase(); save('阴影已' + (on ? '开启' : '关闭')); }));
    grp(p, '遥远地平线（逛过才缓存）');
    srow(p, '遥远地平线', '350m 内完整材质；350m–1km 完整轮廓纯色；1km 外简单块体；地标任何距离都不简化', toggle(st.horizon !== false, function (on) { st.horizon = on; save('地平线已' + (on ? '开启' : '关闭')); }));
    srow(p, '地平线视距', '已缓存街区最远渲染距离', seg([{ t: '2.2km', v: 2200 }, { t: '3.2km', v: 3200 }, { t: '4.2km', v: 4200 }], st.horizonDist || 3200, function (v) { st.horizonDist = v; save('地平线视距已切换'); }));
    grp(p, '光影 · 后期');
    srow(p, '后期处理总开关', '关闭后直接输出场景（无泛光 / 丁达尔 / 光晕 / 调色），最省性能', toggle(!!st.post, function (on) { st.post = on; syncBase(); E.resize(); save('后期处理已' + (on ? '开启' : '关闭')); }));
    srow(p, '丁达尔光束', '弱 = 微光；中 = 默认；强 = 清晰体积光柱', seg([{ t: '关', v: 0 }, { t: '弱', v: 0.45 }, { t: '中', v: 1.0 }, { t: '强', v: 2.0 }], st.god >= 1.6 ? 2.0 : (st.god >= 0.8 ? 1.0 : (st.god > 0.05 ? 0.45 : 0)), function (v) { st.god = v; save('光束已切换'); }));
    srow(p, '彩虹色散光扇', '正对太阳时的镜头衍射彩扇', toggle(st.rainbow !== false, function (on) { st.rainbow = on; save('彩虹光扇已' + (on ? '开启' : '关闭')); }));
    srow(p, '六边形光晕', '正对太阳时的六边形鬼影与散景', toggle(st.hex !== false, function (on) { st.hex = on; save('光晕已' + (on ? '开启' : '关闭')); }));
    srow(p, '太阳光晕 / 星芒', '太阳周围柔光与六向星芒', toggle((st.flare === undefined ? 1 : st.flare) !== 0, function (on) { st.flare = on ? 1.0 : 0; save('星芒已' + (on ? '开启' : '关闭')); }));
    srow(p, '泛光 Bloom', '高光、霓虹、水面与路灯的柔光溢出', toggle((st.bloom === undefined ? 0.7 : st.bloom) !== 0, function (on) { st.bloom = on ? 0.7 : 0; save('泛光已' + (on ? '开启' : '关闭')); }));
    srow(p, '环境光遮蔽 SSAO', '墙角、桌底、台阶与脚边接触阴影', toggle((st.ssao === undefined ? 0.45 : st.ssao) !== 0, function (on) { st.ssao = on ? 0.45 : 0; save('SSAO 已' + (on ? '开启' : '关闭')); }));
    srow(p, 'ACES 电影调色', '冷阴影 + 暖高光 + 胶片曲线；关闭为原色直出', toggle((st.film === undefined ? 0.35 : st.film) !== 0, function (on) { st.film = on ? 0.35 : 0; save('电影调色已' + (on ? '开启' : '关闭')); }));
    srow(p, '镜头色散', '画面边缘轻微红蓝错位', toggle((st.ca === undefined ? 0.25 : st.ca) !== 0, function (on) { st.ca = on ? 0.25 : 0; save('色散已' + (on ? '开启' : '关闭')); }));
    srow(p, '暗角', '四周轻微压暗，聚焦画面中心', toggle((st.vig === undefined ? 0.32 : st.vig) !== 0, function (on) { st.vig = on ? 0.32 : 0; save('暗角已' + (on ? '开启' : '关闭')); }));
    srow(p, '胶片颗粒', '暗部细微颗粒，避免天空色带', toggle((st.grain === undefined ? 0.3 : st.grain) !== 0, function (on) { st.grain = on ? 0.3 : 0; save('颗粒已' + (on ? '开启' : '关闭')); }));
    srow(p, '色彩通透感', '轻微提亮饱和度，仅两档', toggle((st.sat || 1.08) > 1.01, function (on) { st.sat = on ? 1.08 : 1.0; save('色彩已切换'); }));
    grp(p, '写实增强（A~E 全栈）');
    srow(p, '写实增强强度', 'A~E 五层联调：标准 = 地面反弹光 + 接触阴影 + 景深/空气透视 + 地面碎屑/浮尘 + 材质透射；极致 = 再加高频微观法线、更大柔影半影与电影 S 曲线。掉帧时自动保帧阶梯会先降这一项',
      seg([{ t: '关', v: 0 }, { t: '标准', v: 1 }, { t: '极致', v: 2 }], st.realism || 0, function (v) { st.realism = v; syncBase(); save('写实增强已切换'); }));
    srow(p, 'A · 三点式大气光照', '暖色地面反弹光（假 GI）+ 冷天顶/暖地面色温分离，照亮檐下与暗面', toggle(st.realismLight !== false, function (on) { st.realismLight = on; save('大气光照已' + (on ? '开启' : '关闭')); }));
    srow(p, 'B · 接触阴影与软阴影', '近距短半径接触遮蔽（脚边/台阶/墙脚落地感）+ 软阴影半影', toggle(st.realismShadow !== false, function (on) { st.realismShadow = on; save('接触阴影已' + (on ? '开启' : '关闭')); }));
    srow(p, 'C · 景深与空气透视', '焦点外柔和虚化 + 远景大气散射 + 局部对比与高光暖溢色', toggle(st.realismPost !== false, function (on) {
      st.realismPost = on; st.realismDof = on; st.realismAerial = on; save('景深与空气透视已' + (on ? '开启' : '关闭'));
    }));
    srow(p, 'D · 地面碎屑与浮尘', '近景贴地落叶/碎石（随四季换色）+ 逆光光束里的悬浮微粒', toggle(st.realismDetail !== false, function (on) {
      st.realismDetail = on; st.realismAtmos = on; save('环境细节已' + (on ? '开启' : '关闭'));
    }));
    srow(p, 'E · 材质微观细节', '高频砖石/木纹法线 + 逆光植被透射 + 干地面掠射天空反光 + 墙脚接地脏污', toggle(st.realismMat !== false, function (on) { st.realismMat = on; save('材质细节已' + (on ? '开启' : '关闭')); }));
    grp(p, '抗锯齿与镜头');
    srow(p, '抗锯齿 FXAA', '压平建筑、树叶、人物轮廓的阶梯锯齿', toggle(st.aa !== 'off', function (on) { st.aa = on ? 'fxaa' : 'off'; save('FXAA 已' + (on ? '开启' : '关闭')); }));
    srow(p, '超采样抗锯齿 SSAA', '以 1.5× 分辨率渲染再缩小，边缘最干净、最吃显卡', toggle((st.ssaa || 1) > 1.05, function (on) { st.ssaa = on ? 1.5 : 1.0; syncBase(); E.resize(); save('SSAA 已' + (on ? '开启' : '关闭')); }));
    srow(p, '画面锐化', '把材质细节提一档', toggle((st.sharp === undefined ? 0.55 : st.sharp) !== 0, function (on) { st.sharp = on ? 0.55 : 0; save('锐化已' + (on ? '开启' : '关闭')); }));
    srow(p, '视野 FOV', '近 / 标准 / 广角三档', seg([{ t: '近 55°', v: 55 }, { t: '标准 62°', v: 62 }, { t: '广 70°', v: 70 }], Math.abs((st.fov || 62) - 55) < 3 ? 55 : (Math.abs((st.fov || 62) - 70) < 3 ? 70 : 62), function (v) { st.fov = v; if (XF.player) XF.player.fovBase = v; save('视角已切换'); }));
    srow(p, '视距', '常规建筑可见距离；更远由地平线缓存接管', seg([{ t: '350m', v: 350 }, { t: '700m', v: 720 }, { t: '1400m', v: 1400 }, { t: '2000m', v: 2000 }], (st.viewDist || 720) <= 400 ? 350 : ((st.viewDist || 720) <= 900 ? 720 : ((st.viewDist || 720) <= 1550 ? 1400 : 2000)), function (v) { st.viewDist = v; syncBase(); save('视距已切换'); }));
    grp(p, '性能保护');
    srow(p, '实体渲染（行人 / 车辆 / 猫）', '关掉后所有 NPC、社会车辆、空铁列车、公交、出租车与猫立即隐藏并停止行人更新，云主机 / 手机卡顿时一键救急；不影响建筑、地形和主角', toggle(st.entities !== false, function (on) { st.entities = on; S.applyEntities(on); save('实体渲染已' + (on ? '开启' : '关闭')); }));
    srow(p, '自动降档保 30 帧', '帧率不足时自动逐级降后期 / 分辨率 / 画质，回暖后自动升回；关掉则锁定当前档位。与页首「画质模式」是同一个设置', toggle(st.autoPerf !== false, function (on) { st.autoPerf = on; if (E._perf) { E._perf.acc = 0; E._perf.n = 0; E._perf.good = 0; E._perf.cool = 0; E._perf.level = 0; } if (E._perfApply) E._perfApply(0); save('自动降档已' + (on ? '开启' : '关闭')); }));
    srow(p, '遮挡剔除', '被墙完全挡住的静态模型不渲染', toggle(st.occ !== false, function (on) { st.occ = on; if (XF.core.culling) XF.core.culling.setOcc(on); save('遮挡剔除已' + (on ? '开启' : '关闭')); }));
    if (XF.cache) {
      var cbtn = document.createElement('button'); cbtn.className = 'btn small';
      function fmtB(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB'; }
      function refreshC() { cbtn.textContent = fmtB(XF.cache.usage()) + ' · ' + XF.cache.count() + ' 条 · 清除'; }
      refreshC();
      cbtn.addEventListener('click', function () { XF.cache.clear().then(refreshC); status('本地缓存已清除'); });
      srow(p, '本地缓存', '程序化贴图跨会话复用，硬上限 1GB，超了自动清最旧的', cbtn);
    }
    var info = el('div', 'srow info-row'); info.innerHTML = '<div class="lbl">画质小贴士<small>本页每一项都是经过调校的开关或档位，不会调出阴间配色。轻薄本建议：均衡 / 省电清晰度 / PBR 开 / 高级水面开 / 后期关 / 地平线开。所有改动立即生效并自动保存。</small></div>';
    p.appendChild(info);
  };

  // —— 界面：密度 / 动效 / 提示 / 字号 / 质感 ——
  S.pane_interface = function (p) {
    var es = XF.engine.settings;
    var names = { detailed: '详细', standard: '标准', compact: '紧凑', minimal: '极简' };
    grp(p, '信息密度');
    srow(p, 'HUD 信息密度', '详细 = 全部信息；标准 = 默认；紧凑 = 收起按键提示与任务描述；极简 = 只留任务与小按钮', seg([
      { t: '详细', v: 'detailed' }, { t: '标准', v: 'standard' }, { t: '紧凑', v: 'compact' }, { t: '极简', v: 'minimal' }
    ], es.uiHud || UI_DEFAULT.hud, function (v) { es.uiHud = v; S.applyUI(); save('HUD 已切换为「' + names[v] + '」'); }));
    srow(p, '底部按键提示', '左下角常驻的 W / Shift / E / P 等按键提示', seg([
      { t: '显示', v: true }, { t: '隐藏', v: false }
    ], es.uiKeyHints !== false, function (v) { es.uiKeyHints = v; S.applyUI(); save('按键提示已' + (v ? '显示' : '隐藏')); }));
    grp(p, '观感');
    srow(p, '界面动效', '关闭后所有面板、按钮、提示的过渡动画立即停止（低配或晕动症推荐）', seg([
      { t: '开', v: true }, { t: '关', v: false }
    ], es.uiMotion !== false, function (v) { es.uiMotion = v; S.applyUI(); save('界面动效已' + (v ? '开启' : '关闭')); }));
    srow(p, '界面质感', '精致玻璃 = 毛玻璃与柔和投影；清爽简约 = 实心面板、无模糊、低阴影', seg([
      { t: '精致玻璃', v: 'glass' }, { t: '清爽简约', v: 'flat' }
    ], es.uiStyle || UI_DEFAULT.style, function (v) { es.uiStyle = v; S.applyUI(); save('界面质感已切换'); }));
    srow(p, '对话字号', '只提供标准与大两档，正文区域可滚动，不会挤出屏幕', seg([
      { t: '标准', v: 'normal' }, { t: '大', v: 'large' }
    ], es.uiDialogue || UI_DEFAULT.dialogue, function (v) { es.uiDialogue = v; S.applyUI(); save('对话字号已切换'); }));
    var tip = el('div', 'srow info-row');
    tip.innerHTML = '<div class="lbl">界面说明<small>所有界面选项即时生效，不需要重开游戏。文字一律限制行数并自动换行，小屏会切换成上下排列，避免重叠。</small></div>';
    p.appendChild(tip);
  };

  // —— 操作 ——
  S.pane_control = function (p) {
    var st = XF.engine.settings;
    grp(p, '鼠标 / 触屏');
    srow(p, '锁定鼠标视角', '点击画面后隐藏光标、直接转视角；打开手机 / 电脑时自动恢复鼠标', toggle(!!XF.input.lockEnabled, function (on) { XF.input.lockEnabled = on; if (!on) XF.input.releaseLock(); save('鼠标锁定已' + (on ? '开启' : '关闭')); }));
    srow(p, '视角灵敏度', '四档预设，不用拖数字，避免误调到 unusable 的范围', seg([
      { t: '慢', v: 0.6 }, { t: '标准', v: 1 }, { t: '快', v: 1.6 }, { t: '极快', v: 2.2 }
    ], Math.abs((st.sens || 1) - 0.6) < 0.15 ? 0.6 : (Math.abs((st.sens || 1) - 1.6) < 0.25 ? 1.6 : (Math.abs((st.sens || 1) - 2.2) < 0.25 ? 2.2 : 1)), function (v) { st.sens = v; save('灵敏度已切换'); }));
    grp(p, '键位');
    var keys = [['W A S D / 方向键', '移动（相对镜头四向）'], ['Shift', '切换跑步 / 走路（按一下切换，不用按住）'], ['空格', '跳跃'], ['E', '互动 / 对话继续'], ['P', '手机（Nexus OS 26 Mobile）'], ['M', '大地图与导航'], ['B', '背包'], ['F', '拍照（存入手机相册）'], ['V', '第一人称 / 第三人称切换'], ['Esc', '设置 / 关闭界面'], ['鼠标左键', '点击画面锁定视角，滚轮缩放']];
    keys.forEach(function (k) { srow(p, k[0], k[1], null); });
  };

  // —— 声音 ——
  S.pane_audio = function (p) {
    var A = XF.audio;
    grp(p, '音量');
    var levels = [{ t: '静音', v: 0 }, { t: '低', v: 0.3 }, { t: '标准', v: 0.7 }, { t: '高', v: 1 }];
    function cur(v) { return v <= 0.01 ? 0 : (v <= 0.45 ? 0.3 : (v <= 0.85 ? 0.7 : 1)); }
    [['master', '主音量'], ['music', '音乐'], ['sfx', '音效'], ['amb', '环境声（风 / 海浪 / 雨）']].forEach(function (k) {
      srow(p, k[1], '', seg(levels, cur(A.vol[k[0]]), function (v) { A.vol[k[0]] = v; A.setVolumes(A.vol); save(k[1] + '：' + (v === 0 ? '静音' : (v === 0.3 ? '低' : (v === 0.7 ? '标准' : '高')))); }));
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
    var row3 = el('div', 'srow'); row3.innerHTML = '<div class="lbl">游戏时间倍率<small>1.0 为默认，四档预设</small></div>';
    row3.appendChild(seg([{ t: '0.5×', v: 0.5 }, { t: '1×', v: 1 }, { t: '2×', v: 2 }, { t: '4×', v: 4 }], XF.clock.timeScale || 1, function (v) { XF.clock.timeScale = v; save('时间倍率：' + v + '×'); }));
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
    // C2：记下打开前的输入锁状态，关闭时恢复（避免剧情锁输入时被设置界面解除）
    this._prevLock = !!(XF.player && XF.player.inputLocked);
    if (XF.player) { XF.player.inputLocked = true; XF.player.vx = XF.player.vz = 0; }
    if (XF.input) XF.input.releaseLock();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    S.applyUI();
    this.selectTab(this.tab || 'video');
  };
  S.close = function () {
    if (!this.vis) return;
    this.vis = false; this.mask.classList.add('hidden');
    if (XF.player) { XF.player.inputLocked = !!this._prevLock; XF.player.camSnap = true; }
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
      var chTxt = '';
      if (d) { chTxt = d.chapter ? (String(d.chapter).indexOf('章') >= 0 ? String(d.chapter) : ('第 ' + d.chapter + ' 章')) : ''; if (d.chapterTitle) chTxt += ' ' + d.chapterTitle; }
      var info = d ? (d.area || '方岛') + ' · ' + chTxt + ' · 方币 ' + (d.money || 0) : '（空）';
      it.innerHTML = '<div class="slot">' + (s.slot === 'auto' ? '自动' : '存档 ' + s.slot) + '</div><div class="info"><b>' + info + '</b><small>' + (when || '尚未使用') + '</small></div>';
      it.addEventListener('click', function () {
        if (self.mode === 'load') { if (!d) return; self.close(); XF.game.loadFrom(s.slot); }
        else if (self.mode === 'save') {
          if (s.slot === 'auto') { if (XF.ui.hud) XF.ui.hud.toast('自动槽由游戏自动写入'); return; }
          if (XF.game.saveTo(s.slot)) { if (XF.ui.hud) XF.ui.hud.toast('已保存到 存档 ' + s.slot); self.close(); }
          else if (XF.ui.hud) XF.ui.hud.toast('存档失败：浏览器本地存储空间不足或被禁用');
        } else {
          if (d) { self.close(); XF.game.loadFrom(s.slot); }
          else if (s.slot !== 'auto') {
            if (XF.game.saveTo(s.slot)) { if (XF.ui.hud) XF.ui.hud.toast('已保存到 存档 ' + s.slot); self.close(); }
            else if (XF.ui.hud) XF.ui.hud.toast('存档失败：浏览器本地存储空间不足或被禁用');
          }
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
    m.innerHTML = '<div class="mhead"><h2>关于《小方趣生活 · 方岛篇》</h2><div class="close">✕</div></div><div style="padding:18px 24px 24px;font-size:14px;line-height:1.85;color:var(--sub)"><p style="margin-top:0;color:var(--text)"><b>小方工作室</b> · 纯 AI 制作的 3D 开放世界生活模拟游戏。</p><p>依据《小方趣生活》小说四部（方岛篇）原文改编，地点、角色、台词与章节均取材自原文。</p><p>零外部素材：所有模型、贴图、天空、海面、声音（WebAudio）全部由代码程序化生成；仅使用本地 Three.js 渲染库。</p><p>操作：WASD 移动 · Shift 跑/走切换 · 空格跳跃 · E 互动 · P 手机 · M 地图 · B 背包 · F 拍照 · Esc 设置</p><p style="color:var(--gold)">来了，就是方岛方。</p></div>';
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
    this._prevLock = !!(XF.player && XF.player.inputLocked);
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
  B.closeModal = function () { if (!this.open) return; this.open = false; if (this.mask) { this.mask.parentNode.removeChild(this.mask); this.mask = null; } if (XF.player) XF.player.inputLocked = !!this._prevLock; };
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
    this.mask.querySelector('#bagCap').textContent = '容量 ' + G.bagTotal() + ' / ' + G.bagCap() + ' · 点击物品查看';
    var right = this.mask.querySelector('#bagRight');
    var sel = bag[this.sel];
    function rows() {
      var hp = XF.ui.phone;
      var canHome = !!(XF.ui.homePlace && XF.ui.homePlace.canPlace && XF.ui.homePlace.canPlace());
      return bag.map(function (it, idx) {
        var d = XF.data.items[it.id] || { name: it.id, kind: '', desc: '' };
        var btns = '';
        if (d.satiety > 0) btns += '<button class="btn small" data-eat="' + idx + '">食用</button>';
        if (it.id === 'earbuds' || it.id === 'headset' || it.id === 'earplug') {
          var wearing = hp && hp.media && !hp.media.loudspeaker;
          btns += '<button class="btn small" data-hp="' + idx + '">' + (wearing ? '切回外放' : '戴上耳机') + '</button>';
        }
        if (d.book && XF.data.books && XF.data.books[d.book]) btns += '<button class="btn small primary" data-read="' + idx + '">阅读</button>';
        var placeable = d.kind !== '关键' && d.kind !== '海货';
        if (placeable && XF.ui.homePlace) btns += '<button class="btn small" data-place="' + idx + '"' + (canHome ? '' : ' disabled title="回家后再摆放"') + '>放家里</button>';
        return '<div class="bag-item"><div><b>' + d.name + '</b> ×' + it.count + '<small>' + (d.kind || '') + ' · ' + (d.desc || '') + '</small></div><div class="bag-btns">' + btns + '</div></div>';
      }).join('');
    }
    right.innerHTML = '<div style="font-size:13px;color:var(--sub);margin-bottom:8px">物品列表（' + bag.length + ' 件）' + (XF.ui.homePlace && XF.ui.homePlace.canPlace && XF.ui.homePlace.canPlace() ? ' · 点“放家里”把东西摆到小方家' : '') + '</div>' + (bag.length ? rows() : '<div style="color:var(--sub);font-size:14px">背包空空的。去便利店买点东西吧。</div>');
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
    right.querySelectorAll('[data-hp]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var Ph = XF.ui.phone; if (!Ph || !Ph.media) return;
        Ph.media.loudspeaker = !Ph.media.loudspeaker;
        if (XF.audio && XF.audio.ready) XF.audio.sfx('pluck');
        if (XF.ui.hud) XF.ui.hud.toast(Ph.media.loudspeaker ? '已切回外放' : '戴上了耳机，外放声音只有自己听得见');
        B.render();
      });
    });
    right.querySelectorAll('[data-read]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-read'), 10); var it = bag[idx]; if (!it) return;
        var d = XF.data.items[it.id]; if (!d || !d.book) return;
        if (XF.ui.reader) XF.ui.reader.open(d.book);
      });
    });
    right.querySelectorAll('[data-place]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = parseInt(btn.getAttribute('data-place'), 10); var it = bag[idx]; if (!it) return;
        if (!XF.ui.homePlace) return;
        var res = XF.ui.homePlace.place(it.id);
        if (res && res.ok) { G.removeItem(it.id, 1); B.render(); }
      });
    });
  };

  // =====================================================================
  // 商店弹窗
  var Sh = { open: false, mask: null, shopId: null, cb: null };
  XF.ui.shop = Sh;
  var CAT_ORDER = ['全部', '生鲜食材', '食品', '零食', '饮料', '电子', '书籍', '日用品', '文具', '猫用品', '装备', '零件', '杂物', '海货', '关键'];
  function kindCat(d) {
    var k = d.kind || '杂物';
    if (k === '食材') return '生鲜食材';
    if (k === '食物') return '食品';
    if (k === '书') return '书籍';
    return k;
  }
  Sh.openShop = function (shopId, cb, opts) {
    var shop = XF.data.shops[shopId]; if (!shop) return;
    this._prevLock = !!(XF.player && XF.player.inputLocked);
    this.shopId = shopId; this.cb = cb || null; this.opts = opts || {};
    this._q = ''; this._cat = (this.opts && this.opts.cat) || '全部';
    if (this.mask) { this.mask.parentNode.removeChild(this.mask); this.mask = null; }
    var self = this, G = XF.game;
    var mask = el('div', 'modal-mask shop-mask'); this.mask = mask; this.open = true;
    var title = this.opts.title || shop.name;
    var line = this.opts.clerkLine || '';
    var m = el('div', 'modal panel in'); m.id = 'shopModal';
    m.innerHTML = '<div class="mhead"><h2>' + title + ' <span class="tag" id="shopMoney" style="margin-left:8px">方币 ' + G.state.money + '</span></h2><div class="close" id="shopClose">✕</div></div>'
      + (line ? '<div class="shop-clerk"><span class="sc-ico">🙂</span><span><b>' + (this.opts.clerkName || '店员') + '</b>：' + line + '</span></div>' : '')
      + '<div class="shop-tools"><input id="shopSearch" class="shop-search" type="search" placeholder="搜索商品：牛肉 / 薯片 / 耳机 / 方趣原文…" autocomplete="off"><div class="shop-cats" id="shopCats"></div></div>'
      + '<div class="shop-list scroll" id="shopList"></div>';
    mask.appendChild(m); document.getElementById('ui').appendChild(mask);
    if (XF.player) { XF.player.inputLocked = true; XF.player.vx = XF.player.vz = 0; }
    if (XF.input) XF.input.releaseLock();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    mask.querySelector('#shopClose').addEventListener('click', function () { self.close(); });
    mask.addEventListener('click', function (e) { if (e.target === mask) self.close(); });
    var se = mask.querySelector('#shopSearch');
    se.addEventListener('input', function () { self._q = se.value || ''; self.renderList(); });
    se.addEventListener('keydown', function (e) { e.stopPropagation(); });
    this.renderCats();
    this.renderList();
  };
  Sh.renderCats = function () {
    var shop = XF.data.shops[this.shopId], self = this, wrap = this.mask.querySelector('#shopCats');
    if (!wrap) return;
    var present = {}; (shop.stock || []).forEach(function (id) { var d = XF.data.items[id]; if (d) present[kindCat(d)] = 1; });
    var cats = CAT_ORDER.filter(function (c) { return c === '全部' || present[c]; });
    Object.keys(present).forEach(function (c) { if (cats.indexOf(c) < 0) cats.push(c); });
    if (cats.indexOf(this._cat) < 0) this._cat = '全部';
    wrap.innerHTML = '';
    cats.forEach(function (c) {
      var b = el('button', 'shop-cat' + (c === self._cat ? ' on' : '')); b.type = 'button'; b.textContent = c;
      b.addEventListener('click', function () { self._cat = c; self.renderCats(); self.renderList(); });
      wrap.appendChild(b);
    });
  };
  Sh.renderList = function () {
    var shop = XF.data.shops[this.shopId], self = this, G = XF.game, list = this.mask.querySelector('#shopList');
    if (!shop) return;
    var q = (this._q || '').trim().toLowerCase(), cat = this._cat || '全部';
    var items = [];
    shop.stock.forEach(function (itemId) { var d = XF.data.items[itemId]; if (!d) return; if (cat !== '全部' && kindCat(d) !== cat) return; if (q && (d.name + ' ' + (d.desc || '') + ' ' + (d.kind || '')).toLowerCase().indexOf(q) < 0) return; items.push({ id: itemId, d: d }); });
    list.innerHTML = '';
    if (!items.length) { list.innerHTML = '<div class="shop-empty">没有找到相关商品，换个关键词试试。</div>'; }
    items.forEach(function (row) {
      var itemId = row.id, d = row.d;
      var owned = 0; (G.state.bag || []).forEach(function (b) { if (b.id === itemId) owned += b.count; });
      var it = el('div', 'shop-item');
      it.innerHTML = '<div class="si-main"><b>' + d.name + '</b><small><em class="si-kind">' + kindCat(d) + '</em>' + (owned ? '<em class="si-owned">已有 ' + owned + '</em>' : '') + (d.desc || '') + '</small></div><span class="price">' + d.price + '</span><button class="btn small primary">购买</button>';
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
        if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('register'); } catch (eS) { } }
        if (d.price > 0) {
          if (XF.ui.hud) XF.ui.hud.toast('在「' + label0 + '」购买 <b>' + d.name + '</b>，花费 ' + d.price + ' 方币', true);
          if (self.opts && self.opts.onBuy) { try { self.opts.onBuy(itemId, d); } catch (e) { } }
        } else if (XF.ui.hud) XF.ui.hud.toast('领取了 <b>' + d.name + '</b>');
        self.renderList();
      });
      list.appendChild(it);
    });
    var h = this.mask.querySelector('.mhead h2');
    if (h) h.innerHTML = ((this.opts && this.opts.title) || shop.name) + ' <span class="tag" id="shopMoney" style="margin-left:8px">方币 ' + G.state.money + '</span>';
  };
  Sh.close = function () {
    if (!this.open) return;
    this.open = false;
    if (this.mask) { this.mask.parentNode.removeChild(this.mask); this.mask = null; }
    if (XF.player) XF.player.inputLocked = !!this._prevLock;
    if (XF.audio && XF.audio.ready) XF.audio.sfx('uiBack');
    var cb = this.cb; this.cb = null; if (cb) cb();
  };

  // =====================================================================
  // 阅读器（实体书 / 《方趣原文》《方旅原文》）
  var Rd = { vis: false, mask: null, bookId: null, idx: 0, _key: null };
  XF.ui.reader = Rd;
  Rd.open = function (bookId, chIdx) {
    var books = XF.data.books || {}, b = books[bookId];
    if (!b) { if (XF.ui.hud) XF.ui.hud.toast('这本书暂时没有可读的内容'); return; }
    this.bookId = bookId; this.idx = chIdx || 0;
    if (this.mask) { this.mask.parentNode.removeChild(this.mask); this.mask = null; }
    this.vis = true;
    var self = this;
    var mask = el('div', 'modal-mask reader-mask'); this.mask = mask;
    var m = el('div', 'reader-book');
    m.innerHTML = '<div class="rd-side"><div class="rd-bt">'
      + '<div class="rd-bt-title">《' + b.title + '》</div><div class="rd-bt-sub">' + (b.subtitle || '') + '</div><div class="rd-bt-author">' + (b.author || '') + ' 著</div>'
      + '<div class="rd-toc" id="rdToc"></div></div></div>'
      + '<div class="rd-main"><div class="rd-top"><span class="rd-prog" id="rdProg"></span><button class="rd-x" id="rdClose">收起书本 ✕</button></div>'
      + '<div class="rd-paper" id="rdPaper"></div>'
      + '<div class="rd-nav"><button class="btn small" id="rdPrev">◀ 上一页</button><div class="rd-hint">← → 翻页 · Esc 关闭</div><button class="btn small primary" id="rdNext">下一页 ▶</button></div></div>';
    mask.appendChild(m); document.getElementById('ui').appendChild(mask);
    if (XF.player) { XF.player.inputLocked = true; XF.player.vx = XF.player.vz = 0; }
    if (XF.input) XF.input.releaseLock();
    mask.querySelector('#rdClose').addEventListener('click', function () { self.close(); });
    mask.querySelector('#rdPrev').addEventListener('click', function () { self.flip(-1); });
    mask.querySelector('#rdNext').addEventListener('click', function () { self.flip(1); });
    mask.addEventListener('click', function (e) { if (e.target === mask) self.close(); });
    this._key = function (e) {
      if (!self.vis) return;
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); self.close(); }
      else if (e.code === 'ArrowLeft' || e.code === 'PageUp') { e.preventDefault(); e.stopPropagation(); self.flip(-1); }
      else if (e.code === 'ArrowRight' || e.code === 'PageDown' || e.code === 'Space') { e.preventDefault(); e.stopPropagation(); self.flip(1); }
    };
    window.addEventListener('keydown', this._key, true);
    this.render();
  };
  Rd.render = function () {
    if (!this.mask) return;
    var b = (XF.data.books || {})[this.bookId]; if (!b) return;
    var chs = b.chapters || []; if (this.idx < 0) this.idx = 0; if (this.idx >= chs.length) this.idx = chs.length - 1;
    var toc = this.mask.querySelector('#rdToc');
    toc.innerHTML = chs.map(function (c, i) {
      return '<button type="button" class="rd-toc-item' + (i === Rd.idx ? ' on' : '') + '" data-ch="' + i + '"><b>' + c.title + '</b><em>' + c.text.replace(/\n/g, ' ').slice(0, 26) + '…</em></button>';
    }).join('');
    toc.querySelectorAll('.rd-toc-item').forEach(function (btn) {
      btn.addEventListener('click', function () { Rd.idx = parseInt(btn.getAttribute('data-ch'), 10) || 0; Rd.turnSfx(); Rd.render(); });
    });
    var c = chs[this.idx] || { title: '', text: '' };
    var paras = String(c.text || '').split(/\n+/).filter(function (x) { return x.trim().length; }).map(function (p) { return '<p>' + p.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</p>'; }).join('');
    var paper = this.mask.querySelector('#rdPaper');
    paper.innerHTML = '<div class="rd-fore">' + (b.foreword || '') + '</div><h3>' + c.title + '</h3>' + paras;
    paper.classList.remove('turn'); void paper.offsetWidth; paper.classList.add('turn');
    this.mask.querySelector('#rdProg').textContent = '第 ' + (this.idx + 1) + ' / ' + chs.length + ' 页';
    this.mask.querySelector('#rdPrev').disabled = this.idx <= 0;
    this.mask.querySelector('#rdNext').disabled = this.idx >= chs.length - 1;
    paper.scrollTop = 0;
  };
  Rd.turnSfx = function () { if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('page'); } catch (e) { } } };
  Rd.flip = function (d) {
    var b = (XF.data.books || {})[this.bookId]; if (!b) return;
    var n = this.idx + d; if (n < 0 || n >= b.chapters.length) return;
    this.idx = n; this.turnSfx(); this.render();
  };
  Rd.close = function () {
    if (!this.vis) return;
    this.vis = false;
    if (this._key) { window.removeEventListener('keydown', this._key, true); this._key = null; }
    if (this.mask) { this.mask.parentNode.removeChild(this.mask); this.mask = null; }
    if (XF.input && XF.input.flush) { try { XF.input.flush(); } catch (e) { } }
    if (XF.player) {
      var bagOpen = XF.ui.bag && XF.ui.bag.open, shopOpen = XF.ui.shop && XF.ui.shop.open;
      XF.player.inputLocked = !!(bagOpen || shopOpen);
    }
    if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('uiBack'); } catch (e) { } }
  };

})();
