/* R23 · 河马先生 4F 超市购物（E03 独占）
 * 场地：方岛中心商场 4F 河马先生仓储主卖场（interior 'mall_1f'，theme 'samclub'）。
 * 玩法：货架 / 堆头 / 档口共 14 个可买商品点，按 E 加入「购物车清单」；面板实时显示件数 / 合计，
 * 可移除最后一件。到自助收银台按 E 结账：余额够则逐件入背包、清空清单并出小票；余额不足 toast。
 * 满 100 元送 5 元券（记入 state.r23.shop.coupon）。
 * 商品优先复用 XF.data.items（mall_samclub 系列）；新增日用品在 init 时补进 items 表，不改共享文件。
 * 持久化：XF.game.state.r23.shop = { totalSpent, totalItems, coupon }；flag 'r23_shop_done'。
 * 只读共享文件：interiors.js / items.js / props.js；本文件为唯一可写。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};

  // 4F 卖场地面高度（mallSurf(4) = (4-1)*4.6+0.02）
  var FLOOR_Y = 13.82;
  // samclub 房间局部 → 商场局部坐标变换（face 'E'，见 interiors.js makeRig.tx）
  var ROOM_CX = -22, ROOM_CZ = 0;

  function roomToMallLocal(lx, lz) {
    return { x: ROOM_CX + lz, z: ROOM_CZ - lx };
  }

  // ---- 商品目录：{ id, lx, lz, name, price, kind } ----
  // lx/lz 为 samclub 房间局部坐标（贴货架 / 堆头 / 档口，不压既有店员与收银线）。
  var CATALOG = [
    { id: 'sam_roast_chicken', lx: 10.6, lz: -8.7, name: '河马烤鸡',     price: 39, kind: '食物' },
    { id: 'sam_milk',          lx: 4.2,  lz: -3.0, name: '河马先生纯牛奶', price: 22, kind: '食物' },
    { id: 'sam_muffin',        lx: 9.3,  lz: 4.6,  name: '河马麻薯面包',   price: 26, kind: '食物' },
    { id: 'bread',             lx: -7.6, lz: -3.0, name: '面包',         price: 5,  kind: '食物' },
    { id: 'water',             lx: 2.1,  lz: 1.4,  name: '矿泉水',       price: 3,  kind: '食物' },
    { id: 'chips',             lx: 0.2,  lz: 5.6,  name: '海盐薯片',     price: 6,  kind: '食物' },
    { id: 'soda',              lx: -4.0, lz: -5.0, name: '方岛汽水',     price: 4,  kind: '食物' },
    { id: 'tissue',            lx: 4.2,  lz: 5.6,  name: '抽纸',         price: 4,  kind: '杂物' },
    { id: 'catfood',           lx: 7.8,  lz: -3.0, name: '猫粮',         price: 15, kind: '猫用品' },
    { id: 'coconut',           lx: 11.4, lz: -3.0, name: '椰子水',       price: 12, kind: '食物' },
    { id: 'apple',             lx: -9.9, lz: 4.4,  name: '红富士苹果',   price: 3,  kind: '食物' },
    { id: 'snackbox',          lx: -7.6, lz: 0.5,  name: '零食大礼包',   price: 20, kind: '食物' },
    { id: 'r23_honeybread',    lx: 10.6, lz: -6.5, name: '河马蜂蜜全麦包', price: 12, kind: '食物' },
    { id: 'r23_laundry',       lx: -13.6, lz: 5.8, name: '河马洗衣液',   price: 18, kind: '杂物' }
  ];

  // 新增日用 / 食品：补进物品表（运行时注册，不修改 items.js 文件）
  var NEW_ITEMS = {
    r23_honeybread: { id: 'r23_honeybread', name: '河马蜂蜜全麦包', kind: '食物', price: 12, satiety: 24, desc: '全麦面皮裹蜂蜜馅，河马先生现烤。' },
    r23_laundry:    { id: 'r23_laundry',    name: '河马洗衣液',     kind: '杂物', price: 18, desc: '低泡易漂，一大瓶够用一整个月。' }
  };

  // 自助收银台（房间局部：两台自助机之间靠前通道）
  var CHECKOUT = { lx: 0.3, lz: 8.5 };

  var S = {
    ready: false, cart: [], itIds: [], panel: null,
    totalSpent: 0, totalItems: 0, coupon: 0
  };

  function toast(msg, gold) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg, gold || false); }
  function def() { var L = XF.world.interiors && XF.world.interiors.list; return L && L.mall_1f; }

  function toWorld(lx, lz) {
    var d = def(); var o = (d && d.origin) || { x: 0, z: 0 };
    var m = roomToMallLocal(lx, lz);
    return { x: o.x + m.x, z: o.z + m.z };
  }

  function loadState() {
    var st = (XF.game && XF.game.state) || {};
    st.r23 = st.r23 || {};
    if (!st.r23.shop) st.r23.shop = { totalSpent: 0, totalItems: 0, coupon: 0 };
    S.totalSpent = st.r23.shop.totalSpent || 0;
    S.totalItems = st.r23.shop.totalItems || 0;
    S.coupon = st.r23.shop.coupon || 0;
  }
  function saveState() {
    var st = (XF.game && XF.game.state) || {};
    if (!st.r23) st.r23 = {};
    st.r23.shop = { totalSpent: S.totalSpent, totalItems: S.totalItems, coupon: S.coupon };
  }

  // ===================== 物品表补齐 =====================
  function ensureItems() {
    if (!XF.data || !XF.data.items) return;
    for (var id in NEW_ITEMS) {
      if (!XF.data.items[id]) XF.data.items[id] = NEW_ITEMS[id];
    }
  }

  // ===================== 交互点注册 =====================
  function registerSpots() {
    if (!XF.game || !XF.game.registerInteractable) return;
    ensureItems();

    CATALOG.forEach(function (it, idx) {
      var id = 'r23_shop_item_' + (idx + 1);
      if (XF.game.getInteractable && XF.game.getInteractable(id)) return;
      var p = toWorld(it.lx, it.lz);
      XF.game.registerInteractable({
        id: id, interior: 'mall_1f',
        x: p.x, z: p.z, y: FLOOR_Y + 0.9, r: 2.4,
        label: '拿一件 ' + it.name + ' ¥' + it.price + '（E）',
        action: function () { addToCart(it); }
      });
      S.itIds.push(id);
    });

    var co = toWorld(CHECKOUT.lx, CHECKOUT.lz);
    var coId = 'r23_shop_checkout';
    if (!(XF.game.getInteractable && XF.game.getInteractable(coId))) {
      XF.game.registerInteractable({
        id: coId, interior: 'mall_1f',
        x: co.x, z: co.z, y: FLOOR_Y + 0.9, r: 2.6,
        label: '自助收银 · 结账（E）',
        action: checkout
      });
      S.itIds.push(coId);
    }
  }

  // ===================== 购物清单 =====================
  function cartTotal() {
    var t = 0;
    S.cart.forEach(function (c) { t += c.price; });
    return t;
  }

  function addToCart(it) {
    var entry = { id: it.id, name: it.name, price: it.price, kind: it.kind };
    S.cart.push(entry);
    refreshPanel();
    toast('已放入购物车：' + it.name + ' · ¥' + it.price, false);
  }

  function removeLast() {
    if (!S.cart.length) return;
    var back = S.cart.pop();
    refreshPanel();
    toast('已移除：' + back.name, false);
  }

  function checkout() {
    if (!S.cart.length) { toast('购物车还空着，先去货架挑几件吧'); return; }
    var total = cartTotal();
    if (!XF.game.spend(total)) {
      var lack = total - (XF.game.state.money || 0);
      toast('余额不足…（还差 ¥' + Math.max(0, lack) + '）');
      return;
    }
    // 逐件入背包
    var added = 0, failed = 0;
    S.cart.forEach(function (c) {
      var ok = XF.game.addItem(c.id, 1);
      if (ok) added++; else failed++;
    });
    // 满 100 送 5 元券
    var promo = 0;
    if (total >= 100) { promo = 5; S.coupon += promo; }
    S.totalSpent += total; S.totalItems += added;
    var balance = XF.game.state.money || 0;
    var note = '共 ' + added + ' 件 · 合计 ¥' + total + ' · 余额 ¥' + balance;
    if (promo) note += ' · 送 ¥' + promo + ' 券';
    if (failed) note += '（' + failed + ' 件背包已满）';
    toast(note, true);
    S.cart = [];
    saveState();
    refreshPanel();
    if (XF.game) XF.game.setFlag('r23_shop_done', true);
  }

  // ===================== 清单面板 =====================
  function ensurePanel() {
    if (S.panel) return;
    var panel = document.createElement('div');
    panel.id = 'r23_shop_cart';
    panel.style.cssText = 'position:fixed;top:14px;right:14px;z-index:900;width:230px;' +
      'background:rgba(20,34,44,.88);border:1px solid rgba(80,200,255,.35);border-radius:12px;' +
      'padding:10px 12px;font-family:"Microsoft YaHei",system-ui,sans-serif;color:#e8f2f6;display:none;';
    panel.innerHTML =
      '<div style="font-weight:700;font-size:15px;margin-bottom:6px;">河马先生 · 购物清单</div>' +
      '<div id="r23_shop_list" style="font-size:13px;line-height:1.6;max-height:180px;overflow:auto;"></div>' +
      '<div style="margin-top:8px;font-size:14px;">合计：<b id="r23_shop_total">¥0</b></div>' +
      '<button id="r23_shop_remove" style="pointer-events:auto;margin-top:8px;width:100%;padding:7px 0;border:0;border-radius:8px;background:rgba(255,120,120,.22);color:#ffd9d9;cursor:pointer;font-size:13px;">移除最后一件</button>';
    document.body.appendChild(panel);
    S.panel = panel;
    var rm = document.getElementById('r23_shop_remove');
    if (rm) rm.addEventListener('click', removeLast);
  }

  function refreshPanel() {
    ensurePanel();
    var listEl = document.getElementById('r23_shop_list');
    var totalEl = document.getElementById('r23_shop_total');
    if (!listEl || !totalEl) return;
    if (!S.cart.length) {
      listEl.innerHTML = '<div style="opacity:.7;">还没挑商品，去货架 / 堆头看看吧</div>';
    } else {
      listEl.innerHTML = S.cart.map(function (c, i) {
        return '<div>' + (i + 1) + '. ' + c.name + ' <span style="opacity:.75;">¥' + c.price + '</span></div>';
      }).join('');
    }
    totalEl.textContent = '¥' + cartTotal();
    S.panel.style.display = 'block';
  }

  function hidePanel() { if (S.panel) S.panel.style.display = 'none'; }

  // ===================== 主循环（自挂号） =====================
  function ready() {
    if (!XF.game || (XF.game.mode !== 'play' && XF.game.mode !== 'explore')) return false;
    if (!XF.world || !XF.world.city || !XF.world.city.ready) return false;
    if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return false;
    if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return false;
    return true;
  }

  function inMall() {
    var cur = XF.world.interiors && XF.world.interiors.current;
    return !!cur && cur.id === 'mall_1f';
  }

  loadState();
  if (XF.engine && XF.engine.register) {
    XF.engine.register(function (dt) {
      try {
        if (!ready()) return;
        if (!S.ready) { registerSpots(); S.ready = true; }
        if (inMall()) {
          // 在卖场内：有清单就常显面板
          if (S.cart.length) refreshPanel();
        } else {
          hidePanel();
        }
      } catch (e) {
        if (XF.world && XF.world._r23shopErr === undefined) XF.world._r23shopErr = String(e && e.stack || e);
      }
    });
  }

  // ---- 静态桩 harness / 调试钩子 ----
  XF.__r23shop = {
    CATALOG: CATALOG, NEW_ITEMS: NEW_ITEMS, CHECKOUT: CHECKOUT, FLOOR_Y: FLOOR_Y,
    state: S, loadState: loadState, saveState: saveState,
    addToCart: addToCart, removeLast: removeLast, checkout: checkout,
    cartTotal: cartTotal, refreshPanel: refreshPanel, hidePanel: hidePanel,
    registerSpots: registerSpots, toWorld: toWorld, roomToMallLocal: roomToMallLocal
  };
})();
