/* shopcart.js —— R87 推车购物系统（山姆会员商店真购物）
 * 流程：入口推一辆实体购物车（推杆 / 车篮 / 儿童座 / 四轮，跟玩家走并避开货架碰撞）
 *      → 推着车到货架 / 冷柜 / 烘焙区按 E 把真实商品（XF.data.items）放进车里（车篮可见 + HUD 清单与合计）
 *      → 到收银台按 E 逐件结算：真扣方币、真进背包、打小票
 *      → 离店 / 还车自动清空购物车并归位。
 * 只由 r72_civic.js 的 sams_club 交互点调用；不改任何既有文件逻辑。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  if (XF.shopcart) return;

  var C = { id: null, cfg: null };
  var K = {
    active: false, items: [], group: null, basket: null, origin: { x: 0, z: 0 },
    lx: 0, lz: 0, ry: 0, hud: null, els: null, geo: null, mats: {}, visible: false
  };
  var STACKABLE = ['食物', '零食', '饮料', '食材', '猫用品', '杂物', '关键', '零件', '电子', '日用品', '文具', '书'];
  var PALETTE = [0xe0574a, 0x2f8fc4, 0xe8b23a, 0x4fa56a, 0xd77fb0, 0x8a6fd0, 0xf2f2ee, 0x3f6f96];

  function toast(m, gold) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(m, gold); }
  function say(lines) { if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.start) XF.ui.dialogue.start(lines); }
  function sfx(n) { if (XF.audio && XF.audio.ready) { try { XF.audio.sfx(n); } catch (e) { } } }
  function itemDef(id) { return (XF.data && XF.data.items && XF.data.items[id]) || null; }
  function curDef() { return XF.world && XF.world.interiors && XF.world.interiors.list && XF.world.interiors.list[C.id]; }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h; }
  function total() { var t = 0; K.items.forEach(function (id) { var d = itemDef(id); if (d) t += d.price || 0; }); return t; }
  function mat(c) {
    if (!K.mats[c]) K.mats[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.68, metalness: 0.02 });
    return K.mats[c];
  }
  function addBox(parent, w, h, d, x, y, z, material) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z); parent.add(m); return m;
  }

  // ---------- 购物车模型（车头朝 -z，推杆在 +z 靠玩家一侧） ----------
  function buildGroup() {
    var g = new THREE.Group(); g.name = 'shopcart';
    var silver = new THREE.MeshStandardMaterial({ color: 0xc4ced6, roughness: 0.35, metalness: 0.55 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x232b32, roughness: 0.72 });
    var blue = new THREE.MeshStandardMaterial({ color: 0x1c5f9e, roughness: 0.5 });
    var red = new THREE.MeshStandardMaterial({ color: 0xd9412f, roughness: 0.5 });
    addBox(g, 0.58, 0.04, 0.9, 0, 0.62, 0, silver);
    addBox(g, 0.04, 0.42, 0.9, -0.29, 0.84, 0, silver);
    addBox(g, 0.04, 0.42, 0.9, 0.29, 0.84, 0, silver);
    addBox(g, 0.58, 0.42, 0.04, 0, 0.84, -0.45, silver);
    addBox(g, 0.58, 0.28, 0.04, 0, 0.78, 0.45, silver);
    [0.72, 0.96].forEach(function (yy) {
      addBox(g, 0.62, 0.03, 0.03, 0, yy, -0.47, silver);
      addBox(g, 0.03, 0.03, 0.92, -0.31, yy, 0, silver);
      addBox(g, 0.03, 0.03, 0.92, 0.31, yy, 0, silver);
    });
    addBox(g, 0.46, 0.3, 0.04, 0, 0.96, 0.3, blue);
    addBox(g, 0.56, 0.05, 0.74, 0, 0.24, 0, silver);
    addBox(g, 0.66, 0.055, 0.055, 0, 1.02, 0.62, red);
    [-0.3, 0.3].forEach(function (wx) {
      addBox(g, 0.04, 0.44, 0.04, wx, 0.82, 0.54, silver);
      [-0.38, 0.38].forEach(function (wz) {
        var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.055, 12), dark);
        wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.105, wz); g.add(wh);
      });
    });
    addBox(g, 0.3, 0.12, 0.02, 0, 0.82, -0.475, blue);
    var basket = new THREE.Group(); basket.position.set(0, 0.64, 0); g.add(basket);
    K.basket = basket;
    K.geo = new THREE.BoxGeometry(0.115, 0.16, 0.175);
    return g;
  }
  function addItemMesh(id, idx) {
    if (!K.basket) return;
    var col = (C.cfg && C.cfg.colors && C.cfg.colors[id] !== undefined) ? C.cfg.colors[id] : PALETTE[hash(id) % PALETTE.length];
    var m = new THREE.Mesh(K.geo, mat(col));
    var row = Math.floor(idx / 4), ci = idx % 4;
    m.position.set(-0.195 + ci * 0.13, 0.085 + (row % 2) * 0.015, -0.32 + row * 0.215);
    m.rotation.y = ((idx * 37) % 7 - 3) * 0.06;
    K.basket.add(m);
  }
  function clearItemMeshes() {
    if (!K.basket) return;
    while (K.basket.children.length) K.basket.remove(K.basket.children[0]);
  }

  // 只判齐腰高度的障碍（室内墙、货架、柜台）；地板（maxY<0.4）跳过
  function blocked(wx, wz) {
    var cols = (XF.world && XF.world.colliders) || [], r = 0.36;
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      if (c.minY === undefined || c.maxY === undefined) continue;
      if (c.minY > 0.6 || c.maxY < 0.4) continue;
      if (c.type === 'box') {
        var nx = Math.max(c.minX, Math.min(wx, c.maxX)), nz = Math.max(c.minZ, Math.min(wz, c.maxZ));
        var dx = wx - nx, dz = wz - nz;
        if (dx * dx + dz * dz < r * r) return true;
      } else if (c.type === 'circle') {
        var ddx = wx - c.x, ddz = wz - c.z, rr = (c.r || 0) + r;
        if (ddx * ddx + ddz * ddz < rr * rr) return true;
      }
    }
    return false;
  }

  // ---------- HUD ----------
  function ensureHud() {
    if (K.hud) return;
    var h = document.createElement('div'); h.id = 'shopCartHud';
    h.style.cssText = 'position:fixed;left:16px;top:150px;z-index:120;width:232px;display:none;pointer-events:none;' +
      'background:rgba(255,255,255,.94);border:1px solid rgba(28,95,158,.3);border-radius:14px;' +
      'box-shadow:0 6px 18px rgba(15,50,80,.18);padding:10px 12px 9px;color:#154b62;' +
      'font-family:"Microsoft YaHei",system-ui,sans-serif;font-size:13px;line-height:1.5;';
    h.innerHTML = '<div style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:14px;">' +
      '<span style="font-size:15px;">🛒</span><span>购物车</span>' +
      '<span id="schCount" style="margin-left:auto;color:#0f8fb4;font-weight:700;">0 件</span></div>' +
      '<div id="schList" style="margin-top:6px;max-height:132px;overflow:hidden;color:#33566a;font-size:12px;"></div>' +
      '<div style="margin-top:7px;padding-top:6px;border-top:1px dashed rgba(28,95,158,.25);display:flex;justify-content:space-between;">' +
      '<span style="color:#5d7180;">合计</span><b id="schTotal" style="color:#c9522b;">¥0</b></div>' +
      '<div style="margin-top:5px;font-size:11px;color:#7d8f9c;">E 拿商品 · 收银台结账 · 入口还车</div>';
    document.body.appendChild(h); K.hud = h;
    K.els = { count: h.querySelector('#schCount'), list: h.querySelector('#schList'), total: h.querySelector('#schTotal') };
  }
  function refreshHud() {
    if (!K.hud) return;
    if (!K.active) { K.hud.style.display = 'none'; return; }
    K.hud.style.display = 'block';
    var agg = {}, order = [];
    K.items.forEach(function (id) { if (!agg[id]) { agg[id] = 0; order.push(id); } agg[id]++; });
    K.els.count.textContent = K.items.length + ' 件';
    K.els.total.textContent = '¥' + total();
    if (!order.length) { K.els.list.innerHTML = '<span style="color:#8fa2ae;">还是空的——去货架前按 E 拿商品</span>'; return; }
    K.els.list.innerHTML = order.slice(-6).map(function (id) {
      var d = itemDef(id) || { name: id, price: 0 };
      return '<div style="display:flex;justify-content:space-between;gap:8px;"><span>' + d.name + ' ×' + agg[id] + '</span><span style="color:#0f8fb4;">¥' + (d.price * agg[id]) + '</span></div>';
    }).join('') + (order.length > 6 ? '<div style="color:#8fa2ae;">…还有 ' + (order.length - 6) + ' 种</div>' : '');
  }

  function syncLabel() {
    var G = XF.game; if (!G || !G.getInteractable || !C.cfg) return;
    var it = G.getInteractable(C.cfg.pickupId); if (!it) return;
    var want = K.active ? ('还回购物车' + (K.items.length ? '（车内 ' + K.items.length + ' 件放回货架）' : '')) : '推一辆购物车';
    if (it.label !== want) it.label = want;
  }

  // ---------- 动作 ----------
  function toggle() {
    if (K.active) { returnCart(); return; }
    var P = XF.player, df = curDef(); if (!P || !df) return;
    K.active = true; K.origin = df.origin;
    var yaw = P.yaw || 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    var tx = P.x - df.origin.x + fx * 1.3, tz = P.z - df.origin.z + fz * 1.3;
    if (blocked(df.origin.x + tx, df.origin.z + tz)) { tx = P.x - df.origin.x + fx * 0.95; tz = P.z - df.origin.z + fz * 0.95; }
    if (blocked(df.origin.x + tx, df.origin.z + tz)) { tx = P.x - df.origin.x; tz = P.z - df.origin.z; }
    K.lx = tx; K.lz = tz; K.ry = yaw;
    if (K.group) { K.group.position.set(df.origin.x + K.lx, 0.03, df.origin.z + K.lz); K.group.rotation.y = K.ry; }
    ensureHud(); refreshHud(); syncLabel(); sfx('ui');
    toast('推上一辆购物车 · 走到货架 / 冷柜 / 烘焙区按 E 拿商品，到收银台结账', true);
  }
  function returnCart() {
    var n = K.items.length;
    K.active = false; K.items = []; clearItemMeshes();
    var df = curDef();
    if (df && C.cfg) {
      K.origin = df.origin;
      K.lx = C.cfg.home.x; K.lz = C.cfg.home.z; K.ry = C.cfg.home.ry || 0;
      if (K.group) { K.group.position.set(K.origin.x + K.lx, 0.03, K.origin.z + K.lz); K.group.rotation.y = K.ry; }
    }
    refreshHud(); syncLabel(); sfx('uiBack');
    toast(n ? ('把购物车推回入口 · 车里的 ' + n + ' 件商品放回了货架') : '购物车已归位');
  }
  function pick(id) {
    var d = itemDef(id); if (!d) return false;
    if (!K.active) { toast('先去入口推一辆购物车，再回来拿商品'); sfx('fail'); return false; }
    var cap = (C.cfg && C.cfg.capacity) || 18;
    if (K.items.length >= cap) { toast('购物车已经装满了（' + cap + ' 件），先去收银台结账吧'); sfx('fail'); return false; }
    K.items.push(id);
    addItemMesh(id, K.items.length - 1);
    refreshHud(); syncLabel(); sfx('ui');
    toast('放进购物车：<b>' + d.name + '</b> ¥' + d.price + '（车内 ' + K.items.length + ' 件 · 合计 ' + total() + ' 方币）', true);
    return true;
  }
  function checkout() {
    var G = XF.game;
    if (!K.active || !K.items.length) { toast('购物车还是空的——先去货架、冷柜或烘焙区拿点东西吧'); sfx('fail'); return false; }
    var tot = total(), money = (G.state && G.state.money) || 0;
    if (money < tot) { toast('方币不够：合计 ' + tot + ' 方币，还差 ' + (tot - money) + ' 方币'); sfx('fail'); return false; }
    var agg = {}, order = [];
    K.items.forEach(function (id) { if (!agg[id]) { agg[id] = 0; order.push(id); } agg[id]++; });
    var needNew = 0;
    order.forEach(function (id) {
      var d = itemDef(id); if (!d) return;
      if (!G.hasItem(id) && STACKABLE.indexOf(d.kind) < 0) needNew += agg[id];
    });
    if (G.bagTotal() + needNew > G.bagCap()) { toast('背包快满了（' + G.bagTotal() + '/' + G.bagCap() + '），先清理一下背包再来结账'); sfx('fail'); return false; }
    if (!G.spend(tot)) { toast('方币不够：合计 ' + tot + ' 方币'); sfx('fail'); return false; }
    var lines = [];
    order.forEach(function (id) {
      var d = itemDef(id); if (!d) return;
      for (var i = 0; i < agg[id]; i++) { if (!G.addItem(id, 1)) G.addMoney(d.price || 0, '退款'); }
      lines.push(d.name + ' ×' + agg[id] + '　¥' + (d.price || 0) * agg[id]);
    });
    G.setFlag('sams_bought', true);
    var cnt = K.items.length;
    K.items = []; clearItemMeshes(); refreshHud(); syncLabel(); sfx('register');
    say([
      { name: '收银员', text: '您好，一共 ' + cnt + ' 件，合计 ' + tot + ' 方币，会员码已扫——「滴」。' },
      { name: '旁白', text: '小票打出来了：' + lines.join('；') + '。东西一件件装进背包，购物车空了。' },
      { name: '小方', text: '（钱花得明明白白，推着空车往门口走。）', role: 'thought' }
    ]);
    return true;
  }

  // ---------- 每帧：推车跟随 / 离店清车 ----------
  function updateFollow(dt) {
    var P = XF.player, df = curDef(); if (!P || !K.group || !df) return;
    K.origin = df.origin;
    var yaw = P.yaw || 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    var lim = (C.cfg && C.cfg.bounds) || { x: 16.0, z: 12.0 };
    var tx = P.x + fx * 1.3 - K.origin.x, tz = P.z + fz * 1.3 - K.origin.z;
    tx = Math.max(-lim.x, Math.min(lim.x, tx)); tz = Math.max(-lim.z, Math.min(lim.z, tz));
    if (!blocked(K.origin.x + tx, K.origin.z + tz)) {
      var k = Math.min(1, dt * 10);
      K.lx += (tx - K.lx) * k; K.lz += (tz - K.lz) * k;
    } else {
      var bx = P.x - K.origin.x + fx * 0.9, bz = P.z - K.origin.z + fz * 0.9;
      if (!blocked(K.origin.x + bx, K.origin.z + bz)) {
        var k2 = Math.min(1, dt * 10);
        K.lx += (bx - K.lx) * k2; K.lz += (bz - K.lz) * k2;
      }
    }
    var dw = yaw - K.ry; while (dw > Math.PI) dw -= Math.PI * 2; while (dw < -Math.PI) dw += Math.PI * 2;
    K.ry += dw * Math.min(1, dt * 9);
    K.group.position.set(K.origin.x + K.lx, 0.03, K.origin.z + K.lz);
    K.group.rotation.y = K.ry;
  }
  function loop(dt) {
    if (!C.id || !C.cfg) return;
    var I = XF.world && XF.world.interiors; if (!I) return;
    var df = I.list && I.list[C.id]; if (!df) return;
    var inside = !!(I.current && I.current.id === C.id);
    if (inside) {
      if (!K.group) {
        K.group = buildGroup(); K.group.visible = false;
        (I.root || XF.engine.scene).add(K.group);
      }
      K.origin = df.origin;
      if (!K.visible) {
        K.visible = true; K.group.visible = true; K.active = false; K.items = []; clearItemMeshes();
        K.lx = C.cfg.home.x; K.lz = C.cfg.home.z; K.ry = C.cfg.home.ry || 0;
        K.group.position.set(K.origin.x + K.lx, 0.03, K.origin.z + K.lz); K.group.rotation.y = K.ry;
        refreshHud(); syncLabel();
      }
      if (K.active) updateFollow(dt);
      syncLabel();
    } else if (K.visible) {
      var had = K.active || K.items.length > 0;
      K.visible = false; K.active = false; K.items = []; clearItemMeshes();
      if (K.group) K.group.visible = false;
      refreshHud(); syncLabel();
      if (had) toast('离开了山姆会员商店 · 购物车已归还，车内商品放回货架');
    }
  }

  XF.shopcart = {
    define: function (id, cfg) { C.id = id; C.cfg = cfg || {}; },
    toggle: toggle, take: toggle, returnCart: returnCart, pick: pick, checkout: checkout,
    state: function () { return { active: K.active, items: K.items.slice(), count: K.items.length, total: total() }; },
    _K: K, _C: C
  };
  XF.shopcart.define('sams_club', {
    capacity: 18,
    home: { x: -3.9, z: 9.3, ry: 0.2 },
    pickupId: 'sams_cart',
    bounds: { x: 16.0, z: 12.1 }
  });
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function (dt) {
      try { loop(dt); } catch (e) { if (window.console && !XF._scErr) { XF._scErr = 1; console.error('[shopcart]', e); } }
    });
  }
})();
