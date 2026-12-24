/* 小方趣生活 · 剧情地点实体补齐
 * 依据《小方趣生活》第一部第 4 / 7 / 25 / 27 章：
 *   - 榕树湾站：栖霞社区外的市内线车站（不是环岛线珊瑚湾站）
 *   - 丰年惠市：方岛中心商场 B1 地下超市入口
 *   - 宠宠欲动：城东社区商业中心地下一层的宠物用品超市
 *   - 新春焰火：环岛南路官方指定零售点
 * 只挂静态几何 + 交互点，不改既有交通 / 室内系统。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};

  var G = null, inited = false;
  var DONE = {};

  function std(col, r, m, e) {
    return new THREE.MeshStandardMaterial({
      color: col, roughness: r === undefined ? 0.78 : r,
      metalness: m || 0, emissive: e || 0x000000
    });
  }
  function box(g, w, h, d, x, y, z, col, cast) {
    var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(col));
    o.position.set(x, y, z); o.castShadow = !!cast; o.receiveShadow = true; g.add(o); return o;
  }
  function cyl(g, rt, rb, h, x, y, z, col, seg) {
    var o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), std(col));
    o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o;
  }
  function sign(g, text, x, y, z, ry, w, h, bg, fg) {
    var M = XF.world.mats;
    if (!M || !M.textTexture) return;
    var tex = M.textTexture(text, { w: 1024, h: 160, bg: bg || '#123c54', fg: fg || '#eaf8ff', size: 68 });
    if (!tex) return;
    var o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
      map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false
    }));
    o.position.set(x, y, z); o.rotation.y = ry || 0; g.add(o);
  }
  function toast(msg) {
    if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg);
    else if (XF.ui && XF.ui.toast) XF.ui.toast(msg);
  }
  function groundY(x, z) {
    return (XF.world.terrain && XF.world.terrain.heightAt) ? XF.world.terrain.heightAt(x, z) : 0;
  }
  function solid(x, z, w, d, y0, y1, tag) {
    if (XF.world.addBox) XF.world.addBox(x, z, w, d, y0, y1, tag || 'story_place');
  }
  function interact(id, x, z, y, r, label, action, ry) {
    if (!XF.game || !XF.game.registerInteractable) return;
    if (XF.game.getInteractable && XF.game.getInteractable(id)) return;
    if (DONE[id]) return;
    DONE[id] = true;
    XF.game.registerInteractable({ id: id, x: x, z: z, y: y, r: r, ry: ry || 0, label: label, action: action });
  }

  // ---------- 榕树湾站：市内线 · 社区外那座小巧车站 ----------
  function buildBanyan() {
    var X = -760, Z = 780, gy = groundY(X, Z);
    var O = new THREE.Group(); O.position.set(X, gy, Z); O.name = 'story_banyan_station'; G.add(O);

    // 站房：银灰外壳 + 玻璃门面 + 发光站名
    box(O, 13, 5, 9, 0, 2.5, 0, 0xa8b3bc, true);
    box(O, 13.6, 0.4, 9.6, 0, 5.1, 0, 0xeef2f5, true);
    box(O, 8.4, 3.3, 0.14, 0, 1.75, 4.55, 0xaad8ee);
    sign(O, '榕树湾站  BANYAN BAY  ·  市内线', 0, 4.25, 4.68, 0, 9.2, 0.92, '#123c54', '#bff0ff');
    // 闸机
    for (var i = -1; i <= 1; i++) {
      box(O, 0.5, 1.05, 1.8, i * 1.7, 0.52, 5.7, 0x2b343c, true);
      box(O, 0.36, 0.08, 0.36, i * 1.7, 1.08, 6.3, 0x35d0e6);
    }
    // 透明电梯井 + 高架站台（站台比环岛线更紧凑，轨道更纤细）
    // 电梯井放在站房外侧，保证玩家能走到交互点
    box(O, 3.2, 12.6, 3.2, 8.2, 6.3, 0, 0xaad8ee);
    box(O, 8.6, 0.6, 22, 8.2, 12.0, 0, 0xeef2f5, true);
    box(O, 8.6, 0.3, 0.26, 8.2, 12.42, 10.8, 0x18b4dd);
    box(O, 8.6, 0.3, 0.26, 8.2, 12.42, -10.8, 0x18b4dd);
    // 支柱
    for (var p = -1; p <= 1; p++) cyl(O, 0.4, 0.5, 11.6, 8.2, 5.8, p * 8, 0x9aa4ac, 10);
    // 市内线轨道梁（直线；比环岛线细）
    box(O, 1.15, 0.55, 58, 11.6, 16.6, 0, 0xa8b3bc, true);
    box(O, 0.1, 0.08, 58, 11.6, 16.28, 0, 0x66e4ff);
    sign(O, '榕树湾站 · 市内线站台', 8.2, 14.6, 3.2, 0, 6.6, 0.7, '#123c54', '#bff0ff');
    // 考据：小方趣生活1 第4章 榕树湾站线路牌：市内线 · 栖霞社区
    sign(O, '市内线 · 栖霞社区', -8.2, 2.2, 3.0, Math.PI / 2, 3.4, 0.6, '#123c54', '#bff0ff');

    solid(X, Z, 13.6, 9.6, gy, gy + 5.2, 'banyan_station');
    solid(X + 8.2, Z, 8.6, 22, gy + 11.7, gy + 12.3, 'banyan_platform');
    interact('story_banyan_gate', X, Z + 5.8, gy + 0.4, 2.8,
      '榕树湾站 · 闸机', function () { toast('刷卡进站。电梯直达市内线站台，远处那条分支是去学院区的专线。'); });
    interact('story_banyan_lift', X + 8.2, Z, gy + 0.4, 2.6,
      '榕树湾站 · 透明电梯', function () {
        var P = XF.player;
        if (P && P.teleport) { P.teleport(X + 8.2, gy + 12.35, Z, 0, true); if (P.snapCamera) P.snapCamera(); }
        toast('电梯升到站台层。纵横交错的银色轨道在阳光下泛着冷光。');
      });
    interact('story_banyan_plat', X + 8.2, Z, gy + 12.35, 3.2,
      '榕树湾站 · 站台出口', function () {
        var P = XF.player;
        if (P && P.teleport) { P.teleport(X, gy + 0.26, Z + 6.5, 0, true); if (P.snapCamera) P.snapCamera(); }
        toast('回到榕树湾站站厅。');
      });
  }

  // ---------- 丰年惠市：商场 B1 地下超市入口 ----------
  function buildMallB1() {
    var X = -196, Z = 233, gy = groundY(X, Z);
    var O = new THREE.Group(); O.position.set(X, gy, Z); O.name = 'story_fengnian_market'; G.add(O);
    // 下沉式扶梯口（入口朝北）
    box(O, 6.4, 0.2, 5.2, 0, -0.05, 0, 0x8a939c);
    box(O, 0.22, 1.05, 5.2, -3.2, 0.52, 0, 0xd9b25f);
    box(O, 0.22, 1.05, 5.2, 3.2, 0.52, 0, 0xd9b25f);
    box(O, 5.8, 0.08, 0.2, 0, 0.02, 2.4, 0x18b4dd);
    sign(O, '丰年惠市 · B1 超市  ↓', 0, 2.9, 2.65, 0, 6.8, 0.82, '#8a1f1f', '#ffe9b8');
    // 考据：小方趣生活1 第25章 丰年惠市入口：购物车列 + 年货堆头一隅
    function cart(cx, cz) {
      box(O, 0.9, 0.5, 0.6, cx, 0.65, cz, 0x8a9299, true); // 车筐
      box(O, 0.06, 0.5, 0.06, cx - 0.42, 0.95, cz - 0.2, 0x4d5962, true); // 扶手
      box(O, 0.06, 0.5, 0.06, cx - 0.42, 0.95, cz + 0.2, 0x4d5962, true);
      [-0.32, 0.32].forEach(function (wx) { [-0.2, 0.2].forEach(function (wz) {
        cyl(O, 0.09, 0.09, 0.06, cx + wx, 0.1, cz + wz, 0x2c3238, 8);
      }); });
    }
    cart(-1.6, 1.4); cart(0, 1.4); cart(1.6, 1.4);
    box(O, 1.6, 0.5, 1.0, 4.6, 0.25, 1.6, 0x9a6a45, true); // 年货堆头木台
    for (var fi = 0; fi < 8; fi++) {
      var fr = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), std(fi % 2 ? 0xd8402f : 0xe8b93a, 0.7));
      fr.position.set(4.1 + (fi % 4) * 0.32, 0.6 + Math.floor(fi / 4) * 0.22, 1.45 + (fi % 2) * 0.3); O.add(fr);
    }
    interact('story_mallb1_entry', X, Z + 2.6, gy + 0.3, 3,
      '乘扶梯下到 B1 丰年惠市', function () {
        var IW = XF.world.interiors;
        toast('扶梯向下。“丰年惠市”四个金红大字亮起来，智能购物车排成一列——年货采购开始了。');
        if (IW && IW.list && IW.list.fengnian_b1) IW.enter('fengnian_b1');
      });
  }

  // ---------- 宠宠欲动：城东社区商业中心地下一层 ----------
  function buildPetmart() {
    var X = 820, Z = 520, gy = groundY(X, Z);
    var O = new THREE.Group(); O.position.set(X, gy, Z); O.name = 'story_petmart'; G.add(O);
    box(O, 14, 6, 10, 0, 3, 0, 0xe4d8c4, true);
    box(O, 14.6, 0.4, 10.6, 0, 6.15, 0, 0xc2b494, true);
    box(O, 8.4, 3.5, 0.14, 0, 1.9, 5.06, 0xaad8ee);
    sign(O, '宠宠欲动  PET PARADISE  ·  B1', 0, 4.65, 5.16, 0, 9.4, 0.92, '#1d5f7a', '#eaf8ff');
    // 门头小猫爪
    cyl(O, 0.5, 0.5, 0.16, -2.2, 2.9, 5.2, 0xf0b6c8, 12).rotation.x = Math.PI / 2;
    for (var k = 0; k < 3; k++) cyl(O, 0.16, 0.16, 0.16, -2.7 + k * 0.5, 3.45, 5.2, 0xf0b6c8, 8).rotation.x = Math.PI / 2;
    // 考据：小方趣生活3 第108章 橱窗猫爬架 / 猫窝 / 猫砂盆 / 食盆展示
    var ctX = -3.4, ctZ = 3.6;
    cyl(O, 0.08, 0.09, 1.7, ctX, 0.85, ctZ, 0x8a5a3a, 8);              // 猫爬架主柱
    box(O, 0.8, 0.07, 0.55, ctX, 1.15, ctZ, 0xc98a5a, true);             // 下层跳台
    box(O, 0.7, 0.07, 0.5, ctX, 1.6, ctZ, 0xc98a5a, true);              // 中层跳台
    box(O, 0.55, 0.45, 0.55, ctX, 1.95, ctZ, 0xa86a42, true);            // 顶层猫窝筒
    cyl(O, 0.06, 0.07, 1.3, ctX + 0.55, 0.65, ctZ - 0.2, 0x8a5a3a, 8); // 副柱
    box(O, 1.1, 0.18, 0.85, 3.2, 0.14, 3.8, 0xf0b6c8, true);            // 猫窝软垫
    box(O, 0.7, 0.32, 0.5, 1.9, 0.16, 4.3, 0xe8e2d4, true);              // 猫砂盆
    cyl(O, 0.16, 0.13, 0.14, 2.9, 0.07, 4.3, 0xd8b03c, 10);              // 食盆
    sign(O, '猫粮 · 猫砂 · 玩具 · 领养', 3.6, 1.1, 5.4, 0, 2.6, 0.6, '#1d5f7a', '#eaf8ff');
    solid(X, Z, 14, 10, gy, gy + 6.2, 'petmart');
    interact('story_petmart', X, Z + 6, gy + 0.3, 3.6,
      '走进宠宠欲动用品超市', function () {
        toast('暖风裹着宠物沐浴露、粮食和动物皮毛的气味扑面而来。货架整齐，从猫粮到豪华猫爬架应有尽有。');
      });
  }

  // ---------- 新春焰火：环岛南路官方指定零售点 ----------
  function buildFireworks() {
    var X = 700, Z = 1120, gy = groundY(X, Z);
    var O = new THREE.Group(); O.position.set(X, gy, Z); O.name = 'story_fireworks'; G.add(O);
    // 红色棚子
    box(O, 22, 0.3, 10, 0, 3.2, 0, 0xc8342b, true);
    for (var a = -2; a <= 2; a++) {
      cyl(O, 0.12, 0.12, 3.2, a * 5, 1.6, -4.7, 0xc8342b, 8);
      cyl(O, 0.12, 0.12, 3.2, a * 5, 1.6, 4.7, 0xc8342b, 8);
    }
    // 烟花箱堆
    var cols = [0xe8c66a, 0xd94f3d, 0x3a8fd0];
    for (var n = 0; n < 12; n++) {
      box(O, 0.9, 0.65, 0.65, -9 + (n % 6) * 3.5, 0.33, -2.4 + Math.floor(n / 6) * 4.6, cols[n % 3], true);
    }
    // 考据：小方趣生活1 第27章 焰火零售点：红灯笼 / 鞭炮圆饼 / 礼盒堆 / 安全线
    [-8.2, -2.8, 2.8, 8.2].forEach(function (lx) {
      cyl(O, 0.02, 0.02, 0.4, lx, 3.0, 4.6, 0x6e3a2a, 5); // 挂绳
      var lg = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), std(0xd8342b, 0.6)); lg.scale.y = 1.15; lg.position.set(lx, 2.7, 4.6); O.add(lg);
      cyl(O, 0.09, 0.09, 0.06, lx, 2.93, 4.6, 0xe8c66a, 8); // 灯口金环
      cyl(O, 0.05, 0.02, 0.22, lx, 2.42, 4.6, 0xd8342b, 6); // 流苏
    });
    [[-6, 4.4], [0, 4.4], [6, 4.4]].forEach(function (sd) {
      var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.07, 14), std(0xc82820, 0.6));
      disc.rotation.x = Math.PI / 2; disc.position.set(sd[0], 1.6, sd[1]); O.add(disc);
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 18), std(0xe8c66a, 0.5));
      band.position.set(sd[0], 1.6, sd[1] + 0.04); O.add(band);
    });
    var giftCols = [0xe8c66a, 0xd94f3d, 0x3a8fd0, 0xf08fb0];
    for (var gi = 0; gi < 6; gi++) {
      box(O, 0.6, 0.5, 0.6, -9 + (gi % 3) * 0.9, 0.25 + Math.floor(gi / 3) * 0.5, 2.6, giftCols[gi % 4], true);
    }
    box(O, 18, 0.03, 0.12, 0, 0.03, 5.0, 0xe8c66a, false); // 地面安全线
    sign(O, '新春焰火 · 官方指定零售点', 0, 4.1, 5.15, 0, 10.4, 0.92, '#8a1f1f', '#ffe9b8');
    interact('story_fireworks', X, Z + 6, gy + 0.3, 4,
      '逛新春焰火零售点', function () {
        toast('红棚子里烟花堆成小山，火药味混着喧哗和扩音器吆喝——认准带“方岛安监”防伪标的摊位。');
      });
  }

  function init() {
    if (inited) return;
    var scene = (XF.engine && XF.engine.scene) || XF.world.scene;
    if (!scene) return;
    G = new THREE.Group(); G.name = 'story_places';
    try { buildBanyan(); } catch (e) { console.warn('story_places: banyan', e); }
    try { buildMallB1(); } catch (e) { console.warn('story_places: mallB1', e); }
    try { buildPetmart(); } catch (e) { console.warn('story_places: petmart', e); }
    try { buildFireworks(); } catch (e) { console.warn('story_places: fireworks', e); }
    scene.add(G);
    inited = true;
  }

  XF.engine = XF.engine || {};
  if (XF.engine.register) {
    XF.engine.register(function () {
      if (!(XF.world && XF.world.city && XF.world.city.ready)) return;
      if (XF.game && XF.game.mode && XF.game.mode !== 'play' && XF.game.mode !== 'explore') return;
      if (XF.ui && XF.ui.cutscene && XF.ui.cutscene.active) return;
      if (XF.ui && XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) return;
      init();
    });
  } else init();
})();
