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
    // 电梯口放在站前可站立的街面（z=+6.5），电梯落到高架站台 z=+6（楼间通道上方，可站）
    interact('story_banyan_lift', X + 7.5, Z + 6.5, gy + 0.4, 3.0,
      '榕树湾站 · 透明电梯', function () {
        var P = XF.player;
        if (P && P.teleport) { P.teleport(X + 9.0, gy + 12.4, Z + 6.0, Math.PI, true); if (P.snapCamera) P.snapCamera(); }
        toast('电梯升到站台层。纵横交错的银色轨道在阳光下泛着冷光。');
      });
    interact('story_banyan_plat', X + 9.0, Z + 6.0, gy + 12.4, 3.4,
      '榕树湾站 · 站台出口', function () {
        var P = XF.player;
        if (P && P.teleport) { P.teleport(X, gy + 0.26, Z + 7.2, 0, true); if (P.snapCamera) P.snapCamera(); }
        toast('回到榕树湾站站厅。');
      });
  }

  // ---------- 丰年惠市：方岛中心商场 B1 地下超市入口（贴着商场南立面、正门东侧的玻璃下沉扶梯厅） ----------
  // R90b：旧版把 B1 入口做成商场前草坪上的孤亭（露天小平台）；R90 第一版又做成 27m 宽白棚，
  // 挡了 A 馆正门/霓虹喷泉/广场拱门。现在收窄成 12.5×5.4m 的玻璃下沉扶梯厅，紧贴商场南墙
  // （A 馆正门东侧、广场喷泉北侧），一进门就是往地下走的自动扶梯，厅内暖光 + 灯箱橱窗 + 年货堆头。
  function buildMallB1() {
    var X = -188, Z = 228.7, gy = groundY(X, Z);
    var O = new THREE.Group(); O.position.set(X, gy, Z); O.name = 'story_fengnian_market'; G.add(O);
    var W = 12.5, D = 5.4, HW = W / 2, HD = D / 2, RH = 5.35, fh = 0.19;
    var matDark = std(0x2a3138, 0.5, 0.4);
    var matGlass = new THREE.MeshStandardMaterial({ color: 0x9ec9df, roughness: 0.05, metalness: 0.12, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    function gb(w, h, d, x, y, z, col, cast) { return box(O, w, h, d, x, y, z, col, cast); }
    function ms(w, h, d, x, y, z, mat, cast) { var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.castShadow = !!cast; o.receiveShadow = true; O.add(o); return o; }
    function glow(w, h, d, x, y, z, col) { var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); o.position.set(x, y, z); O.add(o); return o; }
    // 地台（顶面 gy+0.19；中央给扶梯留洞：x ±2.45，z -1.75..前缘）
    var holeX = 2.45, holeZb = -1.75, slabZ0 = -HD - 0.3, slabZ1 = HD + 0.3;
    var wingW = HW + 0.3 - holeX, wingCx = holeX + wingW / 2;
    gb(wingW, fh, slabZ1 - slabZ0, -wingCx, fh / 2 - 0.02, 0, 0xb6afa2);
    gb(wingW, fh, slabZ1 - slabZ0, wingCx, fh / 2 - 0.02, 0, 0xb6afa2);
    var backD = holeZb - slabZ0, backCz = (slabZ0 + holeZb) / 2;
    gb(holeX * 2, fh, backD, 0, fh / 2 - 0.02, backCz, 0xb6afa2);
    var tileW = HW - 0.2 - holeX, tileCx = holeX + tileW / 2, tileD = D - 0.5;
    gb(tileW, 0.03, tileD, -tileCx, fh + 0.005, -0.15, 0xd6d0c3);
    gb(tileW, 0.03, tileD, tileCx, fh + 0.005, -0.15, 0xd6d0c3);
    gb(holeX * 2, 0.03, backD - 0.3, 0, fh + 0.005, backCz - 0.15, 0xd6d0c3);
    // 门口红毯（金边）
    gb(4.8, 0.03, 1.45, 0, fh + 0.01, HD + 0.92, 0x9a2a24);
    gb(4.9, 0.02, 0.1, 0, fh + 0.02, HD + 1.67, 0xd9b25f);
    gb(4.9, 0.02, 0.1, 0, fh + 0.02, HD + 0.2, 0xd9b25f);
    // 玻璃幕墙：门洞两侧 + 门洞上方横窗（开口 x ±2.9，高 2.75m）
    var sideW = HW - 2.95, sideCx = 2.95 + sideW / 2;
    ms(sideW, 4.85, 0.08, -sideCx, 2.62, HD, matGlass);
    ms(sideW, 4.85, 0.08, sideCx, 2.62, HD, matGlass);
    ms(5.8, 2.1, 0.08, 0, 4.0, HD, matGlass);
    // 侧墙玻璃（西/东）
    ms(0.08, 4.85, D - 0.3, -HW, 2.62, 0, matGlass);
    ms(0.08, 4.85, D - 0.3, HW, 2.62, 0, matGlass);
    // 背墙（贴商场南立面）
    gb(W, RH + 0.2, 0.3, 0, RH / 2, -HD, 0x39424a);
    // 竖框（深色铝框）+ 横梁
    [-HW + 0.1, -2.95, 2.95, HW - 0.1].forEach(function (px) { ms(0.2, RH, 0.2, px, RH / 2, HD, matDark, true); });
    [-2.6, -0.9, 0.9, 2.6].forEach(function (pz) { [-HW, HW].forEach(function (px) { ms(0.2, RH, 0.2, px, RH / 2, pz, matDark, true); }); });
    ms(W + 0.1, 0.2, 0.22, 0, RH - 0.08, HD, matDark, true);
    ms(0.22, 0.2, D + 0.1, -HW, RH - 0.08, 0, matDark, true);
    ms(0.22, 0.2, D + 0.1, HW, RH - 0.08, 0, matDark, true);
    ms(5.9, 0.16, 0.2, 0, 2.98, HD, matDark, true);
    // 顶棚 + 金边 + 金红门楣 + 檐下灯带
    gb(W + 0.7, 0.32, D + 0.8, 0, RH + 0.12, 0.05, 0x232a31, true);
    gb(W + 0.76, 0.1, D + 0.86, 0, RH + 0.31, 0.05, 0x39434c);
    gb(W + 0.4, 1.05, 0.34, 0, 5.02, HD + 0.22, 0x8a1f1f, true);
    gb(W + 0.46, 0.12, 0.42, 0, 5.6, HD + 0.22, 0xd9b25f);
    glow(W, 0.07, 0.12, 0, 4.44, HD + 0.37, 0xffe6b4);
    // 门楣大字 + 西侧面竖招
    sign(O, '丰年惠市 · B1 地下超市  ↓', 0, 5.02, HD + 0.40, 0, 10.6, 0.9, '#8a1f1f', '#ffe9b8');
    sign(O, '丰年惠市 · B1 地下超市', -HW - 0.16, 3.8, 0, -Math.PI / 2, 4.8, 0.56, '#8a1f1f', '#ffe9b8');
    sign(O, '自动扶梯直达  ↓', -HW - 0.16, 3.15, 0, -Math.PI / 2, 2.9, 0.36, '#123c54', '#ffe9b8');
    // 厅内吊顶灯板 + 暖光点光源
    [[-4.5, -1.35], [4.5, -1.35], [-4.5, 1.25], [4.5, 1.25]].forEach(function (p) {
      glow(1.5, 0.07, 1.0, p[0], RH - 0.16, p[1], 0xfff0d0);
    });
    var pl = new THREE.PointLight(0xffe8c2, 1.55, 22, 2); pl.position.set(0, 4.5, 0.7); O.add(pl);
    // 灯箱海报（左右墙内侧，夜里像橱窗一样亮；比例贴合 1024×160 文本贴图）
    function lightbox(x, z, side, text) {
      glow(0.1, 0.92, 3.0, x - side * 0.02, 2.72, z, 0xfff3da);
      sign(O, text, x + side * 0.05, 2.72, z, side > 0 ? Math.PI / 2 : -Math.PI / 2, 2.86, 0.45, '#f7e6c2', '#8a1f1f');
    }
    lightbox(-HW + 0.2, -1.05, 1, '年货大街 · 坚果炒货 · 糖果礼盒');
    lightbox(-HW + 0.2, 1.2, 1, '生鲜果蔬 · 肉蛋水产 · 烘焙熟食');
    lightbox(HW - 0.2, -1.05, -1, '会员日 · 每周三 8.8 折');
    lightbox(HW - 0.2, 1.2, -1, '智能购物车 · 扫码即走');
    // 自动扶梯：地面 → B1（朝北下行，11 级，梯级+黄边+玻璃护栏+橡胶扶手，梯底没入黑暗）
    var nStep = 11, rise = 0.185, run = 0.30, topZ = HD - 0.22, topY = fh + 0.02;
    var botY = topY - nStep * rise, botZ = topZ - nStep * run;
    for (var si = 0; si < nStep; si++) {
      var sz = topZ - si * run - run / 2, sy = topY - si * rise;
      ms(3.7, 0.12, run - 0.04, 0, sy - 0.06, sz, std(0x8b959d, 0.32, 0.65), false);
      gb(3.7, 0.04, 0.06, 0, sy + 0.006, sz - run / 2 + 0.03, 0xe8c24a);
    }
    // 梯井暗腔：梯口前压边 + 梯底暗箱 + 底部黑垫（把地台洞遮成「往地下走」的纯黑）
    ms(holeX * 2, 0.08, (slabZ1 - topZ) + 0.06, 0, 0.14, (slabZ1 + topZ) / 2, std(0x14181d, 0.8, 0.3), false);
    ms(holeX * 2, 0.06, topZ - botZ + 0.6, 0, botY - 0.28, (topZ + botZ) / 2, std(0x06080b, 1.0, 0.0), false);
    var vZ0 = botZ - 0.15, vZ1 = holeZb + 0.05, vD = vZ1 - vZ0;
    ms(holeX * 2, 3.4, vD, 0, botY + 0.1 - 1.7, (vZ0 + vZ1) / 2, std(0x06080b, 1.0, 0.0), false);
    // 护栏（金属裙板 + 玻璃 + 橡胶扶手），沿坡度倾斜
    var bzTop = HD + 0.1, bzBot = botZ - 0.2, byTop = topY, byBot = botY;
    var bLen = Math.sqrt((bzTop - bzBot) * (bzTop - bzBot) + (byTop - byBot) * (byTop - byBot)) + 0.4;
    var bAng = Math.atan2(byTop - byBot, bzTop - bzBot);
    var bmz = (bzTop + bzBot) / 2, bmy = (byTop + byBot) / 2;
    [-2.08, 2.08].forEach(function (sx) {
      var skirt = ms(0.26, 0.9, bLen, sx, bmy + 0.36, bmz, matDark, true); skirt.rotation.x = -bAng;
      var pan = ms(0.1, 0.82, bLen, sx, bmy + 1.02, bmz, matGlass, false); pan.rotation.x = -bAng;
      var rail = ms(0.3, 0.13, bLen + 0.1, sx, bmy + 1.46, bmz, std(0x15191e, 0.6, 0.1), true); rail.rotation.x = -bAng;
    });
    // 梯口吊牌
    sign(O, '↓  B1 地下超市', 0, 3.88, topZ + 0.1, 0, 3.0, 0.7, '#123c54', '#ffe9b8');
    ms(0.05, 1.3, 0.05, -1.25, 4.6, topZ + 0.1, matDark);
    ms(0.05, 1.3, 0.05, 1.25, 4.6, topZ + 0.1, matDark);
    // 厅内年货堆头（右前）+ 小红灯笼
    box(O, 1.9, 0.55, 1.15, 4.2, fh + 0.29, 1.55, 0x9a6a45, true);
    [[3.65, 0.84, 1.33, 0xd8402f], [4.2, 0.84, 1.33, 0xe8b93a], [4.75, 0.84, 1.33, 0xd8402f], [3.95, 1.14, 1.63, 0xe8b93a], [4.5, 1.14, 1.63, 0xd8402f]].forEach(function (b) {
      gb(0.46, 0.34, 0.46, b[0], b[1], b[2], b[3], true);
    });
    [-4.7, 4.7].forEach(function (lx) {
      cyl(O, 0.02, 0.02, 0.5, lx, 4.72, 2.0, 0x6e3a2a, 5);
      var lg = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), std(0xd8342b, 0.55)); lg.scale.y = 1.12; lg.position.set(lx, 4.36, 2.0); O.add(lg);
      cyl(O, 0.07, 0.07, 0.05, lx, 4.61, 2.0, 0xe8c66a, 8);
      cyl(O, 0.04, 0.02, 0.18, lx, 4.08, 2.0, 0xd8342b, 6);
    });
    // 门口购物车列（左前广场上）
    function cart(cx, cz) {
      box(O, 0.9, 0.5, 0.6, cx, fh + 0.55, cz, 0x8a9299, true);
      box(O, 0.06, 0.5, 0.06, cx - 0.42, fh + 0.85, cz - 0.2, 0x4d5962, true);
      box(O, 0.06, 0.5, 0.06, cx - 0.42, fh + 0.85, cz + 0.2, 0x4d5962, true);
      [-0.32, 0.32].forEach(function (wx) { [-0.2, 0.2].forEach(function (wz) {
        cyl(O, 0.09, 0.09, 0.06, cx + wx, fh + 0.09, cz + wz, 0x2c3238, 8);
      }); });
    }
    cart(-5.6, 3.85); cart(-4.4, 3.85); cart(-3.2, 3.85);
    // 草坪禁长区：门厅占地（含台边）
    if (XF.world.grass && XF.world.grass.addBlock) {
      XF.world.grass.addBlock(X - 7.0, X + 7.0, Z - 3.3, Z + 3.7);
      XF.world.grass._built = false;
    }
    // 碰撞：左右侧墙 / 背墙 / 正面两片玻璃 / 扶梯口（防掉入梯井）
    solid(X - HW, Z, 0.7, D + 0.5, gy, gy + 5.8, 'fengnian_wall');
    solid(X + HW, Z, 0.7, D + 0.5, gy, gy + 5.8, 'fengnian_wall');
    solid(X, Z - HD, W + 0.6, 0.7, gy, gy + 5.8, 'fengnian_wall');
    solid(X - sideCx, Z + HD, sideW + 0.3, 0.4, gy, gy + 5.8, 'fengnian_glass');
    solid(X + sideCx, Z + HD, sideW + 0.3, 0.4, gy, gy + 5.8, 'fengnian_glass');
    solid(X, Z + 0.6, 5.2, 4.0, gy, gy + 1.5, 'fengnian_esc');
    interact('story_mallb1_entry', X, Z + HD + 1.9, gy + 0.3, 3.4,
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
