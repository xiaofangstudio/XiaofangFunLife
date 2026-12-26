/* 小方趣生活 · R22 真实楼宇 · 楼内室内 API + 默认程序化室内（未指定专属室内的楼栋兜底）
 * 子代理写 interior.build(spec, api) 时可用：
 *   api.room(w, d, h, {floor, wall, ceil, label})      铺地板/天花/四面墙（含碰撞），房间居中 x∈[-w/2,w/2] z∈[-d/2,d/2]，地面顶 y=0.02
 *   api.box(w,h,d, x,y,z, color, {ry, basic, rough, metal, noCast})    盒（y 为中心高度）
 *   api.cyl(rt, rb, h, x,y,z, color, {seg, ry, rx, rz, basic})          圆柱/圆台
 *   api.sph(r, x,y,z, color, {sx,sy,sz})                                球
 *   api.text(str, w, h, x, y, z, ry, {fg, bg, basic})                   文字牌（canvas 贴图，自动双面）
 *   api.light(x,y,z, color?, intensity?, dist?)                         点光源（不投影）
 *   api.collide(x, z, w, d, y0?, y1?)                                   碰撞盒（默认 y0=-0.2,y1=2.4）
 *   api.spot(id, lx, lz, r, label, action)                              室内交互点（x,z 为室内局部坐标；action 可以是函数或字符串）
 *   api.talk(str)                                                       返回一个“弹提示”的 action 函数
 *   api.exitSpot(lx, lz, label?)                                        出口交互点（默认在 (0, d/2-1.0)）→ 回到这栋楼门外
 *   api.origin / api.seed / api.rec                                     原点坐标 / 楼栋种子 / 楼栋记录
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var RB = XF.bld; if (!RB) return;

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }
  function rr(rng, a, b) { return a + (b - a) * rng(); }
  function shade(hex, f) { return RB.shade(hex, f); }

  // ---------- 文字贴图 ----------
  var _texCache = {};
  function textTex(str, fg, bg) {
    var key = str + '|' + fg + '|' + bg;
    if (_texCache[key]) return _texCache[key];
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    var g = cv.getContext('2d');
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 512, 128); } else { g.clearRect(0, 0, 512, 128); }
    g.fillStyle = fg || '#2a2e33'; g.font = 'bold 64px "Microsoft YaHei","PingFang SC",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    var fs = 64; while (g.measureText(str).width > 484 && fs > 18) { fs -= 4; g.font = 'bold ' + fs + 'px "Microsoft YaHei","PingFang SC",sans-serif'; }
    g.fillText(str, 256, 68);
    var tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    _texCache[key] = tex;
    return tex;
  }

  // ---------- 室内 API ----------
  function IApi(g, origin, def) {
    this.g = g; this.ox = origin.x; this.oz = origin.z; this.origin = origin;
    this._mats = {}; this.spots = []; this.def = def || null;
    this.seed = 12345;
  }
  IApi.prototype._std = function (col, opt) {
    opt = opt || {};
    if (opt.basic) return new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    var k = col + '|' + (opt.rough === undefined ? 0.82 : opt.rough) + '|' + (opt.metal || 0) + '|' + (opt.emissive || 0);
    var m = this._mats[k];
    if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: opt.rough === undefined ? 0.82 : opt.rough, metalness: opt.metal || 0, emissive: opt.emissive ? col : 0x000000, emissiveIntensity: opt.emissive || 0 }); this._mats[k] = m; }
    return m;
  };
  IApi.prototype.box = function (w, h, d, x, y, z, col, opt) {
    opt = opt || {};
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this._std(col, opt));
    m.position.set(x, y, z);
    if (opt.ry) m.rotation.y = opt.ry;
    if (opt.rx) m.rotation.x = opt.rx;
    if (opt.rz) m.rotation.z = opt.rz;
    if (!opt.noCast) m.castShadow = false;
    m.receiveShadow = true;
    this.g.add(m);
    return m;
  };
  IApi.prototype.cyl = function (rt, rb, h, x, y, z, col, opt) {
    opt = opt || {};
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb === undefined ? rt : rb, h, opt.seg || 14), this._std(col, opt));
    m.position.set(x, y, z);
    if (opt.ry) m.rotation.y = opt.ry; if (opt.rx) m.rotation.x = opt.rx; if (opt.rz) m.rotation.z = opt.rz;
    m.receiveShadow = true;
    this.g.add(m);
    return m;
  };
  IApi.prototype.sph = function (r, x, y, z, col, opt) {
    opt = opt || {};
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, opt.seg || 12, 10), this._std(col, opt));
    m.position.set(x, y, z);
    if (opt.sx || opt.sy || opt.sz) m.scale.set(opt.sx || 1, opt.sy || 1, opt.sz || 1);
    this.g.add(m);
    return m;
  };
  IApi.prototype.text = function (str, w, h, x, y, z, ry, opt) {
    opt = opt || {};
    var tex = textTex(str, opt.fg, opt.bg);
    var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: !opt.bg, side: THREE.DoubleSide, toneMapped: false });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.y = ry || 0;
    this.g.add(m);
    return m;
  };
  IApi.prototype.light = function (x, y, z, color, intensity, dist) {
    var l = new THREE.PointLight(color === undefined ? 0xfff1d8 : color, intensity === undefined ? 1.0 : intensity, dist === undefined ? 24 : dist, 1.6);
    l.position.set(x, y, z); this.g.add(l);
    return l;
  };
  IApi.prototype.collide = function (x, z, w, d, y0, y1) {
    if (XF.world && XF.world.addBox) XF.world.addBox(this.ox + x, this.oz + z, w, d, y0 === undefined ? -0.2 : y0, y1 === undefined ? 2.4 : y1, 'rb_int');
  };
  IApi.prototype.spot = function (id, lx, lz, r, label, action) {
    var s = { id: 'rb_' + id, x: this.ox + lx, z: this.oz + lz, r: r || 2.0, label: label, lx: lx, lz: lz };
    if (typeof action === 'function') s.action = action;
    else if (typeof action === 'string') s.action = this.talk(action);
    this.spots.push(s);
    return s;
  };
  IApi.prototype.talk = function (msg) {
    return function () {
      if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg);
      else if (XF.ui && XF.ui.toast) XF.ui.toast(msg);
      else console.log('[rb]', msg);
    };
  };
  IApi.prototype.exitSpot = function (lx, lz, label) {
    var s = this.spot('exit', lx === undefined ? 0 : lx, lz === undefined ? 2.4 : lz, 1.6, label || '推门出去', function () {
      if (XF.world && XF.world.interiors) XF.world.interiors.exit();
    });
    return s;
  };
  // 常规房间壳：地板/天花/四面墙 + 碰撞 + 灯光
  // R74b：南墙真开门洞（doorW，默认 2.2）+ 实体门框 + 玻璃自动门扇——之前四面全是实墙，出口只是贴墙交互点
  IApi.prototype.room = function (w, d, h, opt) {
    opt = opt || {};
    var fc = opt.floor === undefined ? 0xcfc8b8 : opt.floor, wc = opt.wall === undefined ? 0xeee8da : opt.wall, cc = opt.ceil === undefined ? 0xf7f5ef : opt.ceil;
    // 地板（顶面 0.02）
    this.box(w + 1.0, 0.6, d + 1.0, 0, -0.28, 0, fc);
    this.collide(0, 0, w + 1.0, d + 1.0, -1.0, 0.02);
    // 天花
    this.box(w + 1.0, 0.3, d + 1.0, 0, h + 0.15, 0, cc);
    // 四面墙（厚 0.3，放在地板范围外侧）
    var t = 0.3;
    this.box(w + 1.2, h + 0.5, t, 0, h / 2 + 0.1, -d / 2 - 0.2, wc); this.collide(0, -d / 2 - 0.2, w + 1.2, t, 0, h + 1);
    this.box(t, h + 0.5, d + 0.2, -w / 2 - 0.2, h / 2 + 0.1, 0, wc); this.collide(-w / 2 - 0.2, 0, t, d + 0.2, 0, h + 1);
    this.box(t, h + 0.5, d + 0.2, w / 2 + 0.2, h / 2 + 0.1, 0, wc); this.collide(w / 2 + 0.2, 0, t, d + 0.2, 0, h + 1);
    // 南墙：R74b 开门洞 + 门框 + 玻璃门扇
    var doorW = opt.doorW === undefined ? 2.2 : opt.doorW, doorX = opt.doorX || 0, doorH = opt.doorH || 2.3;
    if (doorW > 0.05 && doorW < w - 0.4) {
      var lLen = (doorX - doorW / 2) - (-w / 2 - 0.6), rLen = (w / 2 + 0.6) - (doorX + doorW / 2), wz = d / 2 + 0.2;
      if (lLen > 0.05) { this.box(lLen, h + 0.5, t, (-w / 2 - 0.6) + lLen / 2, h / 2 + 0.1, wz, wc); this.collide((-w / 2 - 0.6) + lLen / 2, wz, lLen, t, 0, h + 1); }
      if (rLen > 0.05) { this.box(rLen, h + 0.5, t, (w / 2 + 0.6) - rLen / 2, h / 2 + 0.1, wz, wc); this.collide((w / 2 + 0.6) - rLen / 2, wz, rLen, t, 0, h + 1); }
      if (h + 0.5 > doorH) { this.box(doorW, h + 0.5 - doorH, t, doorX, doorH + (h + 0.5 - doorH) / 2, wz, wc); }
      var frameC = opt.doorFrame === undefined ? 0x6a7a84 : opt.doorFrame;
      this.box(0.14, doorH + 0.14, 0.42, doorX - doorW / 2 - 0.07, (doorH + 0.14) / 2, d / 2 + 0.03, frameC, { metal: 0.25, rough: 0.5 });
      this.box(0.14, doorH + 0.14, 0.42, doorX + doorW / 2 + 0.07, (doorH + 0.14) / 2, d / 2 + 0.03, frameC, { metal: 0.25, rough: 0.5 });
      this.box(doorW + 0.3, 0.16, 0.42, doorX, doorH + 0.08, d / 2 + 0.03, frameC, { metal: 0.25, rough: 0.5 });
      // 玻璃自动门两扇（中缝微开，看得出是门）
      var pw = doorW / 2 - 0.08, gc = 0x9fd0dc;
      this.box(pw, doorH - 0.1, 0.05, doorX - pw / 2 - 0.1, (doorH - 0.1) / 2 + 0.02, d / 2 + 0.02, gc, { rough: 0.15, metal: 0.1 });
      this.box(pw, doorH - 0.1, 0.05, doorX + pw / 2 + 0.1, (doorH - 0.1) / 2 + 0.02, d / 2 + 0.02, gc, { rough: 0.15, metal: 0.1 });
      // 中缝把手（两扇相邻边）
      this.box(0.05, 0.5, 0.08, doorX - 0.06, 1.05, d / 2 + 0.06, 0xd0b070, { metal: 0.6, rough: 0.3 });
      this.box(0.05, 0.5, 0.08, doorX + 0.06, 1.05, d / 2 + 0.06, 0xd0b070, { metal: 0.6, rough: 0.3 });
      // 门槛条
      this.box(doorW, 0.04, 0.3, doorX, 0.05, d / 2 + 0.0, shade(frameC, 0.8));
      this.collide(doorX, d / 2 + 0.02, doorW, 0.16, 0, doorH);
    } else {
      this.box(w + 1.2, h + 0.5, t, 0, h / 2 + 0.1, d / 2 + 0.2, wc); this.collide(0, d / 2 + 0.2, w + 1.2, t, 0, h + 1);
    }
    // 踢脚线
    var sk = opt.skirt === undefined ? shade(wc, 0.72) : opt.skirt;
    this.box(w - 0.02, 0.14, 0.04, 0, 0.09, -d / 2 + 0.03, sk); this.box(w - 0.02, 0.14, 0.04, 0, 0.09, d / 2 - 0.03, sk);
    this.box(0.04, 0.14, d - 0.02, -w / 2 + 0.03, 0.09, 0, sk); this.box(0.04, 0.14, d - 0.02, w / 2 - 0.03, 0.09, 0, sk);
    // 顶灯（发光板 + 光源）
    if (!opt.noLamp) {
      var lx = (opt.lampX === undefined ? 0 : opt.lampX), lz = (opt.lampZ === undefined ? 0 : opt.lampZ);
      this.box(1.1, 0.06, 0.5, lx, h - 0.05, lz, 0xfff6e0, { basic: true });
      this.light(lx, h - 0.7, lz, 0xfff0d6, 1.0, Math.max(w, d) * 1.5 + 8);
    }
    return this;
  };

  RB.makeApi = function (g, origin, def) {
    var api = new IApi(g, origin, def);
    if (def && def._spec && def._spec.seed) api.seed = def._spec.seed;
    return api;
  };
  RB.IApi = IApi;

  // ================= 默认室内（没指定专属室内的楼栋兜底；按楼栋种子唯一布置） =================
  var TIPS = {
    mail: ['信箱里塞着一张物业通知：本周六停水检修。', '你家信箱里躺着一张快递取件码：8 栋菜鸟柜 3-2-1104。', '信箱上贴着搬家启事：402 室的老周搬去东边了。', '信箱里有一封手写的感谢信，字迹歪歪扭扭。'],
    board: ['公告栏：社区周末在方岛书城有旧书交换活动。', '公告栏：下周三片区电路巡检，请各户留人。', '公告栏贴着寻猫启事：一只橘猫，左耳有缺口。', '公告栏：楼下花坛新种了月季，请勿采摘。'],
    lift: ['电梯正在维保，状态灯一闪一闪的。', '电梯显示屏滚动着：请文明乘梯，先下后上。'],
    sofa: ['大堂的沙发软乎乎的，坐一会儿再走吧。'],
    desk: ['前台的小方工作人员正忙着整理访客登记。'],
    rack: ['货架上码着一箱箱贴着封条的货物。'],
    sign: ['导视牌写着各楼层指引。'],
    disp: ['饮水机咕噜咕噜地冒着泡。']
  };
  function pickTip(rng, key) { return pick(rng, TIPS[key]); }

  // ---- 居民 / 商住楼 单元门厅 ----
  function buildUnitLobby(api, rec, rng, old) {
    var w = old ? 7.4 : 9.0, d = old ? 5.8 : 7.2, h = old ? 3.2 : 3.6;
    var wallC = old ? pick(rng, [0xe6dcc6, 0xe2d6be, 0xeadfc8]) : pick(rng, [0xefe8d8, 0xece6dc, 0xf1eadc, 0xe8e8e0]);
    var floorC = old ? pick(rng, [0xa88a64, 0x9e8660, 0xb09068]) : pick(rng, [0xcdd3d3, 0xc8c2b4, 0xd4cec2, 0xc2cace]);
    api.room(w, d, h, { floor: floorC, wall: wallC, ceil: 0xf8f6f0 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    if (old) {
      // 老楼：木信箱、木楼梯、自行车、煤炉水壶、老吊灯
      var mc = pick(rng, [0x8a6238, 0x7a5430, 0x966c3e]);
      api.box(0.34, 1.25, 2.0, -w / 2 + 0.24, 1.45, -d / 2 + 1.5, mc); api.collide(-w / 2 + 0.24, -d / 2 + 1.5, 0.4, 2.1);
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
        api.box(0.05, 0.3, 0.5, -w / 2 + 0.43, 1.0 + r * 0.38, -d / 2 + 0.82 + c * 0.62, shade(mc, 1.15));
        api.box(0.03, 0.05, 0.32, -w / 2 + 0.46, 1.07 + r * 0.38, -d / 2 + 0.82 + c * 0.62, 0xd8b46a);
      }
      // 木楼梯
      for (var st = 0; st < 6; st++) api.box(1.1, 0.2, 0.34, w / 2 - 0.78, 0.16 + st * 0.19, -d / 2 + 0.32 + st * 0.32, shade(mc, 1.06));
      api.box(0.07, 1.15, 0.07, w / 2 - 0.26, 0.58, -d / 2 + 0.34, 0x6a4a2a); api.collide(w / 2 - 0.72, -d / 2 + 1.3, 1.2, 2.0);
      // 自行车
      var bx = -w / 2 + 1.4, bz = d / 2 - 1.3;
      api.cyl(0.32, 0.32, 0.05, bx - 0.52, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 }); api.cyl(0.32, 0.32, 0.05, bx + 0.52, 0.33, bz, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
      api.box(0.9, 0.05, 0.05, bx, 0.62, bz, pick(rng, [0xc23a32, 0x2f5a8a, 0x3a6a4a]));
      api.box(0.05, 0.5, 0.05, bx - 0.42, 0.55, bz, 0xc23a32); api.box(0.05, 0.5, 0.05, bx + 0.46, 0.62, bz, 0xc23a32);
      api.box(0.06, 0.05, 0.46, bx + 0.46, 0.9, bz, 0x2a2a2a);
      api.collide(bx, bz, 1.3, 0.5);
      // 蜂窝煤炉 + 水壶（老楼味道）
      api.cyl(0.22, 0.24, 0.55, w / 2 - 1.6, 0.28, d / 2 - 1.2, 0x4a4a4a, { seg: 12 });
      api.cyl(0.16, 0.18, 0.26, w / 2 - 1.6, 0.68, d / 2 - 1.2, 0xc8a83a, { seg: 12 }); api.box(0.04, 0.04, 0.24, w / 2 - 1.42, 0.74, d / 2 - 1.2, 0x6a6a6a);
      api.collide(w / 2 - 1.6, d / 2 - 1.2, 0.5, 0.5);
      // 老式吊灯
      api.box(0.36, 0.14, 0.36, 0, h - 0.6, 0, 0xfff0c0, { basic: true }); api.light(0, h - 1.0, 0, 0xffe8c0, 0.9, 18);
      api.spot('mail', -w / 2 + 0.9, -d / 2 + 1.5, 1.9, '看看木信箱', api.talk(pickTip(rng, 'mail')));
    } else {
      // 信箱墙（左墙）
      var mcol = pick(rng, [0x7a8a94, 0x8a9a8a, 0x9a8a7a, 0x5f7a8a]);
      api.box(0.34, 1.2, 2.2, -w / 2 + 0.24, 1.45, -d / 2 + 1.6, mcol); api.collide(-w / 2 + 0.24, -d / 2 + 1.6, 0.4, 2.3);
      api.text('信 报 箱', 1.0, 0.24, -w / 2 + 0.44, 2.2, -d / 2 + 1.6, Math.PI / 2, { fg: '#3a3a3a', bg: '#e8e2d0' });
      for (var rr2 = 0; rr2 < 3; rr2++) for (var cc = 0; cc < 4; cc++) {
        api.box(0.05, 0.3, 0.46, -w / 2 + 0.43, 1.0 + rr2 * 0.38, -d / 2 + 0.8 + cc * 0.53, shade(mcol, 1.15));
        api.box(0.03, 0.06, 0.28, -w / 2 + 0.465, 1.07 + rr2 * 0.38, -d / 2 + 0.8 + cc * 0.53, 0xd8b46a);
      }
      api.spot('mail', -w / 2 + 1.0, -d / 2 + 1.6, 2.0, '看看信箱', api.talk(pickTip(rng, 'mail')));
      // 电梯（后墙）
      api.box(1.2, 2.3, 0.16, 0, 1.15, -d / 2 + 0.1, 0x8a949c);
      api.box(0.98, 2.1, 0.06, -0.26, 1.1, -d / 2 + 0.2, pick(rng, [0xb8c2c8, 0xc8d0d4, 0xa8b4ba])); api.box(0.98, 2.1, 0.06, 0.26, 1.1, -d / 2 + 0.2, pick(rng, [0xb4bec4, 0xc0c8cc]));
      api.box(0.34, 0.16, 0.04, 0, 2.5, -d / 2 + 0.22, 0x1e282e); api.box(0.16, 0.09, 0.02, 0, 2.5, -d / 2 + 0.25, 0xffb04a, { basic: true });
      api.text('住 户 电 梯', 1.1, 0.24, 0, 2.76, -d / 2 + 0.03, 0, { fg: '#f0f0ea', bg: '#3a444c' });
      api.spot('lift', 0, -d / 2 + 1.2, 1.9, '按电梯', api.talk(pickTip(rng, 'lift')));
      // 楼梯（右后，向后上方）
      for (var st2 = 0; st2 < 6; st2++) api.box(1.0, 0.2, 0.34, w / 2 - 0.7, 0.16 + st2 * 0.19, -d / 2 + 0.36 + st2 * 0.32, pick(rng, [0xc8c2b4, 0xbdb6a8, 0xd2ccbe]));
      api.box(0.07, 1.2, 0.07, w / 2 - 0.18, 0.6, -d / 2 + 0.36, 0x5a646c); api.collide(w / 2 - 0.66, -d / 2 + 1.35, 1.14, 2.1);
      api.text('2F–6F', 0.7, 0.22, w / 2 - 0.7, 2.2, -d / 2 + 0.08, 0, { fg: '#3a444c', bg: '#e8e8e0' });
      // 公告栏（右墙靠前）
      api.box(0.07, 0.8, 1.3, w / 2 - 0.05, 1.55, d / 2 - 2.3, 0x6a8a9a); api.box(0.03, 0.64, 1.12, w / 2 - 0.1, 1.55, d / 2 - 2.3, 0xf4f0e0);
      for (var pp = 0; pp < 4; pp++) api.box(0.02, 0.24, 0.22, w / 2 - 0.12, 1.66 - (pp % 2) * 0.3, d / 2 - 2.72 + pp * 0.26, pick(rng, [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2]));
      api.spot('board', w / 2 - 0.9, d / 2 - 2.3, 1.9, '看公告栏', api.talk(pickTip(rng, 'board')));
      // 盆栽 + 雨伞架 + 消防箱 + 快递柜/电动车（按种子）
      var px = -w / 2 + 0.55, pz = d / 2 - 0.7;
      api.cyl(0.22, 0.17, 0.42, px, 0.23, pz, pick(rng, [0x8a6a52, 0x6a7a80, 0xb0694a]), { seg: 12 });
      api.cyl(0.04, 0.05, 0.5, px, 0.68, pz, 0x4a7a3e, { seg: 8 });
      api.sph(0.36, px, 1.25, pz, 0x5a9a50, { sy: 1.25 }); api.sph(0.26, px + 0.12, 1.62, pz - 0.05, 0x6cae5a, { sy: 1.1 });
      api.collide(px, pz, 0.6, 0.6);
      api.cyl(0.14, 0.14, 0.5, w / 2 - 0.4, 0.27, d / 2 - 0.8, 0x4a6a8a, { seg: 10 });
      api.box(0.08, 0.85, 0.3, w / 2 - 0.08, 1.55, d / 2 - 4.0, 0xc23a32); api.collide(w / 2 - 0.1, d / 2 - 4.0, 0.2, 0.4);
      var extra = Math.floor(rng() * 3);
      if (extra === 0) {   // 快递柜一排
        var kx = w / 2 - 1.2, kz = -d / 2 + 0.45;
        api.box(0.7, 1.9, 1.6, kx, 0.95, kz + 1.3, pick(rng, [0x2f6ab0, 0x2f8a6a, 0xd08a2a])); api.collide(kx, kz + 1.3, 0.8, 1.7);
        for (var ck = 0; ck < 3; ck++) for (var ck2 = 0; ck2 < 3; ck2++) api.box(0.02, 0.42, 0.4, kx - 0.36, 0.5 + ck2 * 0.55, kz + 0.85 + ck * 0.5, 0xd8e0e6);
        api.text('快 递 柜', 0.9, 0.2, kx - 0.37, 1.82, kz + 1.3, -Math.PI / 2, { fg: '#ffffff', bg: null });
      } else if (extra === 1) {   // 电动车 + 纸箱
        var ex = 0.8, ez = -d / 2 + 1.1;
        api.box(1.3, 0.42, 0.42, ex, 0.6, ez, pick(rng, [0xd05a3a, 0x3a6a9a, 0x5a5a5a])); api.box(0.42, 0.62, 0.36, ex + 0.52, 0.95, ez, 0xd05a3a);
        api.cyl(0.26, 0.26, 0.09, ex - 0.55, 0.28, ez, 0x222222, { seg: 14, rx: Math.PI / 2 }); api.cyl(0.26, 0.26, 0.09, ex + 0.55, 0.28, ez, 0x222222, { seg: 14, rx: Math.PI / 2 });
        api.box(0.06, 0.05, 0.52, ex + 0.62, 1.32, ez, 0x2a2a2a); api.collide(ex, ez, 1.5, 0.6);
        api.box(0.5, 0.4, 0.5, -0.6, 0.2, -d / 2 + 0.6, 0xc2a172); api.box(0.42, 0.34, 0.42, -0.56, 0.57, -d / 2 + 0.62, 0xd0b284);
      } else {   // 小区长椅 + 绿植角
        api.box(1.5, 0.08, 0.46, 0.4, 0.46, d / 2 - 0.85, 0xa87a52); api.box(1.5, 0.42, 0.07, 0.4, 0.76, d / 2 - 1.06, 0xa87a52);
        api.box(0.09, 0.46, 0.42, -0.28, 0.23, d / 2 - 0.85, 0x4a4a4a); api.box(0.09, 0.46, 0.42, 1.08, 0.23, d / 2 - 0.85, 0x4a4a4a);
        api.collide(0.4, d / 2 - 0.95, 1.6, 0.5);
      }
    }
    return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
  }

  // ---- 写字楼 大堂 ----
  function buildOfficeLobby(api, rec, rng) {
    var w = 13, d = 9, h = 4.4;
    var wallC = pick(rng, [0xd8dde0, 0xd2d6d8, 0xdde0dc]), floorC = pick(rng, [0x8f9aa2, 0x9aa2a6, 0x8a9098]);
    api.room(w, d, h, { floor: floorC, wall: wallC, ceil: 0xf2f4f6 });
    // 大理石地砖缝
    for (var gx = -w / 2 + 1.4; gx < w / 2; gx += 1.4) api.box(0.03, 0.012, d - 0.1, gx, 0.026, 0, shade(floorC, 0.8));
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    // 前台（左侧）+ 背景墙
    api.box(3.2, 1.05, 0.8, -w / 2 + 2.8, 0.53, -d / 2 + 1.5, pick(rng, [0x5a646c, 0xc8c2b4, 0x8a6a4a]));
    api.box(3.3, 0.08, 0.9, -w / 2 + 2.8, 1.08, -d / 2 + 1.5, 0xe8e4dc);
    api.collide(-w / 2 + 2.8, -d / 2 + 1.5, 3.3, 0.95);
    api.box(3.6, 2.6, 0.12, -w / 2 + 2.8, 2.1, -d / 2 + 0.1, pick(rng, [0x3f5a6a, 0x4a5a4a, 0x6a4a3a]));
    api.text('方 岛 创 新 大 厦', 3.0, 0.5, -w / 2 + 2.8, 2.5, -d / 2 + 0.18, 0, { fg: '#f4f0e0' });
    api.box(0.5, 0.36, 0.06, -w / 2 + 2.0, 1.28, -d / 2 + 1.5, 0x2a3036); api.box(0.42, 0.28, 0.02, -w / 2 + 2.0, 1.28, -d / 2 + 1.46, 0x6fc09a);
    api.spot('desk', -w / 2 + 2.8, -d / 2 + 2.3, 2.2, '前台', api.talk(pickTip(rng, 'desk')));
    // 电梯墙（后墙 2 部）
    for (var e = 0; e < 2; e++) {
      var ex = -0.4 + e * 1.9;
      api.box(1.5, 2.5, 0.16, ex, 1.25, -d / 2 + 0.1, 0x4f5a62);
      api.box(1.26, 2.3, 0.06, ex - 0.32, 1.2, -d / 2 + 0.2, 0xa8b4bc); api.box(1.26, 2.3, 0.06, ex + 0.32, 1.2, -d / 2 + 0.2, 0xb4c0c6);
      api.box(0.4, 0.18, 0.04, ex, 2.75, -d / 2 + 0.22, 0x1e282e); api.box(0.2, 0.1, 0.02, ex, 2.75, -d / 2 + 0.25, 0xffb04a, { basic: true });
    }
    api.spot('lift', 0.5, -d / 2 + 1.3, 2.2, '电梯厅', api.talk(pickTip(rng, 'lift')));
    // 闸机三道
    for (var t = 0; t < 3; t++) { api.box(0.28, 1.05, 1.5, -1.2 + t * 1.25, 0.54, 1.0, 0x9aa4ac); api.box(0.3, 0.06, 1.5, -1.2 + t * 1.25, 1.1, 1.0, 0x3a444c); api.box(0.04, 0.3, 0.18, -1.2 + t * 1.25, 1.2, 0.4, 0x6fd0a0, { basic: true }); }
    api.collide(-1.2, 1.0, 0.4, 1.6); api.collide(0.05, 1.0, 0.4, 1.6); api.collide(1.3, 1.0, 0.4, 1.6);
    // 沙发区（右侧）+ 茶几 + 绿植
    var sx = w / 2 - 2.4, sz = -d / 2 + 2.4;
    api.box(2.2, 0.42, 0.85, sx, 0.23, sz, 0x7a8a9a); api.box(2.2, 0.62, 0.18, sx, 0.66, sz - 0.36, 0x6a7a8a); api.box(0.2, 0.54, 0.85, sx - 1.05, 0.48, sz, 0x6f7f8f); api.box(0.2, 0.54, 0.85, sx + 1.05, 0.48, sz, 0x6f7f8f);
    api.collide(sx, sz, 2.3, 0.9);
    api.box(1.1, 0.08, 0.6, sx, 0.42, sz + 1.15, 0xb08a5e); api.box(0.9, 0.38, 0.4, sx, 0.19, sz + 1.15, 0x8a6a44);
    api.cyl(0.14, 0.12, 0.3, sx + 0.45, 0.62, sz + 1.05, 0xb0694a, { seg: 12 }); api.sph(0.24, sx + 0.45, 0.98, sz + 1.05, 0x5a9a50, { sy: 1.2 });
    api.spot('sofa', sx, sz + 1.5, 2.0, '沙发区', api.talk(pickTip(rng, 'sofa')));
    api.cyl(0.3, 0.24, 0.5, w / 2 - 0.6, 0.27, d / 2 - 0.7, 0x707a80, { seg: 14 }); api.sph(0.5, w / 2 - 0.6, 1.35, d / 2 - 0.7, 0x4f8c46, { sy: 1.3 }); api.collide(w / 2 - 0.6, d / 2 - 0.7, 0.7, 0.7);
    // 导视牌
    api.box(0.1, 1.9, 0.8, -w / 2 + 0.5, 1.0, 1.5, 0x2f3a42); api.collide(-w / 2 + 0.5, 1.5, 0.3, 0.9);
    api.text('楼层导视', 0.72, 0.2, -w / 2 + 0.57, 1.72, 1.5, Math.PI / 2, { fg: '#f0f0ea', bg: null });
    for (var f = 0; f < 5; f++) api.box(0.02, 0.06, 0.5, -w / 2 + 0.57, 1.45 - f * 0.18, 1.5, pick(rng, [0x8fd0ff, 0xf4f4f4, 0xf4f4f4]));
    api.spot('sign', -w / 2 + 1.2, 1.5, 1.9, '导视牌', api.talk(pickTip(rng, 'sign')));
    // 吊顶灯带
    for (var l = 0; l < 4; l++) { api.box(2.4, 0.06, 0.36, -4.2 + l * 2.8, h - 0.05, 0, 0xfff8ea, { basic: true }); api.light(-4.2 + l * 2.8, h - 0.8, 0.5, 0xfff4e2, 0.55, 14); }
    return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
  }

  // ---- 厂房/仓库 入口 ----
  function buildIndustrialLobby(api, rec, rng) {
    var w = 14, d = 10, h = 5.2;
    var wallC = pick(rng, [0xcfd0c8, 0xc8c6ba, 0xd6d2c4]), floorC = pick(rng, [0x9a978c, 0x8e8c82, 0xa09c90]);
    api.room(w, d, h, { floor: floorC, wall: wallC, ceil: 0xdcddd4, skirt: 0x6a6e70 });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    // 地面黄色警戒线
    api.box(w - 0.6, 0.015, 0.12, 0, 0.03, 1.8, 0xd9b23a);
    // 托盘货架两排
    for (var r = 0; r < 2; r++) {
      var rx = -w / 2 + 2.0 + r * 2.6, rz = -d / 2 + 2.6;
      for (var lv = 0; lv < 3; lv++) api.box(2.1, 0.08, 1.0, rx, 0.55 + lv * 1.05, rz, 0x5a6a74);
      api.box(0.08, 3.4, 0.08, rx - 1.0, 1.7, rz - 0.45, 0x44525c); api.box(0.08, 3.4, 0.08, rx + 1.0, 1.7, rz - 0.45, 0x44525c);
      api.box(0.08, 3.4, 0.08, rx - 1.0, 1.7, rz + 0.45, 0x44525c); api.box(0.08, 3.4, 0.08, rx + 1.0, 1.7, rz + 0.45, 0x44525c);
      for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 3; k++) {
        if (rng() < 0.2) continue;
        var s = 0.62 + rng() * 0.14;
        api.box(s, s * 0.72, 0.8, rx - 0.66 + k * 0.66, 0.59 + lv2 * 1.05 + s * 0.36, rz, pick(rng, [0xc2a172, 0xb99462, 0xd0b284, 0xa98a5c, 0xc8b898]));
      }
      api.collide(rx, rz, 2.2, 1.1);
    }
    api.spot('rack', -w / 2 + 3.3, -d / 2 + 3.6, 2.4, '货架', api.talk(pickTip(rng, 'rack')));
    // 木托盘堆 + 叉车
    for (var p = 0; p < 4; p++) api.box(1.2, 0.14, 1.0, w / 2 - 1.8, 0.09 + p * 0.15, -d / 2 + 1.2, p % 2 ? 0xb89a6a : 0xa88a5c);
    api.collide(w / 2 - 1.8, -d / 2 + 1.2, 1.3, 1.1);
    var fx = 1.6, fz = -0.4;
    api.box(1.1, 0.9, 1.6, fx, 0.55, fz, pick(rng, [0xd9a23a, 0xc8702a, 0x4a8a5a]));
    api.box(0.9, 0.6, 0.5, fx, 0.55, fz - 1.0, 0x3a4046); api.box(0.08, 2.0, 0.08, fx - 0.32, 1.0, fz - 1.0, 0x4a5058); api.box(0.08, 2.0, 0.08, fx + 0.32, 1.0, fz - 1.0, 0x4a5058);
    api.box(0.06, 0.06, 1.1, fx - 0.28, 0.16, fz - 1.5, 0x2a2e32); api.box(0.06, 0.06, 1.1, fx + 0.28, 0.16, fz - 1.5, 0x2a2e32);
    api.box(0.7, 0.5, 0.5, fx, 1.15, fz + 0.2, 0x2a3036); api.collide(fx, fz - 0.5, 1.3, 2.4);
    // 工作台 + 工具墙 + 吊灯 + 安全标语
    api.box(2.2, 0.09, 0.8, -1.0, 0.9, d / 2 - 1.5, 0x8a7256); api.box(0.1, 0.88, 0.74, -1.9, 0.44, d / 2 - 1.5, 0x5a5a58); api.box(0.1, 0.88, 0.74, -0.1, 0.44, d / 2 - 1.5, 0x5a5a58);
    api.collide(-1.0, d / 2 - 1.5, 2.3, 0.9);
    for (var t = 0; t < 3; t++) { api.box(1.6, 0.08, 0.3, -4.4 + t * 4.4, h - 0.6, 0, 0xf4f0dc, { basic: true }); api.light(-4.4 + t * 4.4, h - 1.2, 0.5, 0xfff0d0, 0.85, 20); }
    api.text('安全生产 · 人人有责', 3.2, 0.5, 0, 3.4, -d / 2 + 0.06, 0, { fg: '#d92b2b', bg: '#f4f0e0' });
    api.spot('board', 0, d / 2 - 2.6, 2.2, '告示牌', api.talk('告示牌：今日出货 3 车，叉车限速 5 码。'));
    return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
  }

  // ---- 学校 教学楼门厅 ----
  function buildSchoolLobby(api, rec, rng) {
    var w = 11, d = 8, h = 3.8;
    var wallC = pick(rng, [0xf0e8d0, 0xefe4c8, 0xf2ecd8]), floorC = pick(rng, [0xc8b088, 0xbfa678, 0xd0b890]);
    api.room(w, d, h, { floor: floorC, wall: wallC, ceil: 0xfaf6ea });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    // 公告栏 + 荣誉墙（后墙）
    api.box(3.0, 1.5, 0.08, -2.2, 2.0, -d / 2 + 0.08, 0x3a6a4a);
    for (var p = 0; p < 6; p++) api.box(0.5 + (p % 2) * 0.1, 0.56, 0.03, -3.2 + (p % 3) * 0.95, 2.3 - Math.floor(p / 3) * 0.72, -d / 2 + 0.14, pick(rng, [0xf4f0e0, 0xf0d8a8, 0xd0e0f0, 0xf0c8c8, 0xd8f0c8]));
    api.box(3.2, 1.9, 0.08, 2.4, 2.1, -d / 2 + 0.08, 0xb8864a);
    api.text('光 荣 榜', 1.4, 0.34, 2.4, 2.86, -d / 2 + 0.14, 0, { fg: '#f8e8b0', bg: null });
    for (var s = 0; s < 6; s++) api.box(0.6, 0.46, 0.04, 1.4 + (s % 3) * 1.0, 2.3 - Math.floor(s / 3) * 0.62, -d / 2 + 0.14, pick(rng, [0xd9a83a, 0xf4f0e0, 0xe8d27a]));
    api.spot('board', -2.2, -d / 2 + 1.3, 2.3, '看公告栏', api.talk(pickTip(rng, 'board')));
    // 楼梯（右侧）
    for (var st = 0; st < 7; st++) api.box(1.4, 0.2, 0.34, w / 2 - 1.0, 0.16 + st * 0.19, -d / 2 + 0.3 + st * 0.32, pick(rng, [0xc8b898, 0xc0b090, 0xd0c0a0]));
    api.box(0.07, 1.2, 0.07, w / 2 - 0.32, 0.6, -d / 2 + 0.34, 0x7a5a3a); api.collide(w / 2 - 1.0, -d / 2 + 1.5, 1.5, 2.3);
    // 长椅 + 绿植 + 垃圾桶
    api.box(2.2, 0.09, 0.5, -2.8, 0.46, d / 2 - 1.1, 0xb08a5e); api.box(0.12, 0.45, 0.46, -3.8, 0.23, d / 2 - 1.1, 0x4a4a4a); api.box(0.12, 0.45, 0.46, -1.8, 0.23, d / 2 - 1.1, 0x4a4a4a);
    api.collide(-2.8, d / 2 - 1.1, 2.3, 0.6);
    api.cyl(0.3, 0.24, 0.5, w / 2 - 0.6, 0.27, d / 2 - 0.7, 0x8a6a52, { seg: 14 }); api.sph(0.5, w / 2 - 0.6, 1.35, d / 2 - 0.7, 0x4f8c46, { sy: 1.3 }); api.collide(w / 2 - 0.6, d / 2 - 0.7, 0.7, 0.7);
    for (var l = 0; l < 2; l++) { api.box(2.2, 0.06, 0.34, -2.2 + l * 4.4, h - 0.05, 0, 0xfff8ec, { basic: true }); api.light(-2.2 + l * 4.4, h - 0.8, 0.5, 0xfff4e0, 0.8, 16); }
    api.spot('sign', 0, 1.2, 2.0, '楼层指引', api.talk('1F 一年级办公室 · 2F 二年级教室 · 3F 实验室 · 4F 图书馆'));
    return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
  }

  // ---- 医院 门诊大厅 ----
  function buildHospitalLobby(api, rec, rng) {
    var w = 12, d = 8, h = 3.8;
    var wallC = pick(rng, [0xe9f1f2, 0xe4eef0, 0xf0f4f2]), floorC = pick(rng, [0xc8d2d4, 0xbfcacc, 0xd0dadc]);
    api.room(w, d, h, { floor: floorC, wall: wallC, ceil: 0xf8fbfb, skirt: 0x8aa4ac });
    api.exitSpot(0, d / 2 - 1.0, '推门出去');
    // 导诊台
    api.box(2.8, 0.98, 0.78, -1.6, 0.5, -1.2, 0xdfe8ea); api.box(2.9, 0.08, 0.86, -1.6, 1.02, -1.2, 0x8fb4bc);
    api.collide(-1.6, -1.2, 2.9, 0.9);
    api.box(0.56, 0.4, 0.06, -2.2, 1.3, -1.2, 0x2a3036); api.box(0.48, 0.3, 0.02, -2.2, 1.3, -1.16, 0x6fc0d8);
    api.text('导 诊 台', 1.6, 0.34, -1.6, 2.55, -d / 2 + 0.06, 0, { fg: '#2f6a8a', bg: '#eef6f8' });
    api.spot('desk', -1.6, -0.2, 2.1, '导诊台', api.talk('导诊护士提醒：内科在 2 楼，取药在 1 楼右侧药房。'));
    // 候诊椅两排
    for (var row = 0; row < 2; row++) for (var c = 0; c < 4; c++) {
      var cx = w / 2 - 1.4 - c * 0.66, cz = -1.4 + row * 1.5;
      api.box(0.58, 0.07, 0.52, cx, 0.46, cz, 0x5a9ab0); api.box(0.58, 0.5, 0.07, cx, 0.74, cz - 0.26, 0x4a8aa0);
      api.box(0.06, 0.44, 0.06, cx - 0.26, 0.23, cz + 0.22, 0x6a747c); api.box(0.06, 0.44, 0.06, cx + 0.26, 0.23, cz + 0.22, 0x6a747c);
    }
    api.collide(w / 2 - 2.4, -0.65, 2.8, 2.1);
    // 科室指示牌
    api.box(0.1, 1.9, 0.7, -w / 2 + 0.5, 1.0, -2.0, 0x2f5a6a); api.text('科室指引', 0.64, 0.2, -w / 2 + 0.57, 1.72, -2.0, Math.PI / 2, { fg: '#ffffff', bg: null });
    for (var f = 0; f < 5; f++) api.box(0.02, 0.06, 0.46, -w / 2 + 0.57, 1.45 - f * 0.18, -2.0, pick(rng, [0x8fd0ff, 0xf4f4f4, 0xf4f4f4]));
    api.spot('sign', -w / 2 + 1.2, -2.0, 1.9, '科室指引', api.talk(pickTip(rng, 'sign')));
    // 饮水机 + 绿植 + 轮椅
    api.box(0.5, 1.15, 0.46, w / 2 - 0.5, 0.58, d / 2 - 0.7, 0xe8eaec); api.cyl(0.2, 0.2, 0.46, w / 2 - 0.5, 1.38, d / 2 - 0.7, 0x8fd0e8, { seg: 12 }); api.collide(w / 2 - 0.5, d / 2 - 0.7, 0.6, 0.6);
    api.spot('disp', w / 2 - 1.2, d / 2 - 0.7, 1.8, '饮水机', api.talk(pickTip(rng, 'disp')));
    api.cyl(0.3, 0.24, 0.5, -w / 2 + 0.6, 0.27, d / 2 - 0.7, 0xbfc6ca, { seg: 14 }); api.sph(0.48, -w / 2 + 0.6, 1.3, d / 2 - 0.7, 0x5a9a50, { sy: 1.2 }); api.collide(-w / 2 + 0.6, d / 2 - 0.7, 0.7, 0.7);
    // 轮椅
    api.box(0.56, 0.07, 0.5, 0.6, 0.5, d / 2 - 1.2, 0x2f5a7a); api.box(0.56, 0.5, 0.07, 0.6, 0.78, d / 2 - 1.42, 0x2f5a7a);
    api.cyl(0.28, 0.28, 0.06, 0.3, 0.3, d / 2 - 1.2, 0x222222, { seg: 16, rx: Math.PI / 2 }); api.cyl(0.28, 0.28, 0.06, 0.9, 0.3, d / 2 - 1.2, 0x222222, { seg: 16, rx: Math.PI / 2 });
    for (var l = 0; l < 3; l++) { api.box(2.6, 0.06, 0.4, -3.6 + l * 3.6, h - 0.05, 0, 0xfffaf0, { basic: true }); api.light(-3.6 + l * 3.6, h - 0.8, 0.5, 0xfff6e8, 0.8, 18); }
    return { entry: { x: 0, z: d / 2 - 1.4, y: 0.1, ry: Math.PI } };
  }

  RB.defaultSpec = function (rec) {
    var rng = XF.util.rng(rec.seed * 13 + 7);
    var style = rec.style;
    var nm = { residential: '居民楼门厅', shop: '商住楼门厅', old: '老楼门厅', office: '写字楼大堂', school: '教学楼门厅', hospital: '门诊大厅', industrial: '厂房仓库门厅' }[style] || '楼内门厅';
    var spec = {
      name: nm, seed: rec.seed, rec: rec, _rbDefault: true,
      build: function (sp, api) {
        var r2 = XF.util.rng(rec.seed * 13 + 7);
        var res;
        if (style === 'office') res = buildOfficeLobby(api, rec, r2);
        else if (style === 'industrial') res = buildIndustrialLobby(api, rec, r2);
        else if (style === 'school') res = buildSchoolLobby(api, rec, r2);
        else if (style === 'hospital') res = buildHospitalLobby(api, rec, r2);
        else res = buildUnitLobby(api, rec, r2, style === 'old');
        if (res && res.entry && api.def) api.def.entry = res.entry;
      }
    };
    return spec;
  };
})();