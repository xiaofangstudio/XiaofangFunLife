/* rb_c01.js —— R22 批次 C01：天空王国（skycity.js）真实楼宇改造
 * 工具层：真实 3D 窗框 + 窗台 + 玻璃 + 窗内实景房间；真门洞 + 门套 + 半开门扇 + 门后门厅；
 * 真实玻璃橱窗 + 店内陈列。所有几何经 Sink/VBuf 合并成少量合并网格，控制面数。
 * 本模块在 realbld.js 之后加载；skycity.js 的 S.init 运行时 RB 已就绪。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var RB = XF.bld; if (!RB) return;
  var Sink = RB.Sink, VBuf = RB.VBuf;
  if (!Sink || !VBuf) return;

  function rngSeed(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function shade(hex, f) { return RB.shade(hex, f); }

  var ROOM_MAT = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  var FRAME_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.18 });
  var GLASS_MAT = new THREE.MeshStandardMaterial({ color: 0xbfe4f4, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });

  // ------------------------------------------------------------------
  // 立面批次构建器：在一个世界坐标系里累积 窗框/房间/玻璃 三类缓冲
  //  o.bx/o.bz 基点世界坐标；o.ex 切向；o.nx 外法线；o.seed 随机种子
  // ------------------------------------------------------------------
  function Facade(o) {
    o = o || {};
    this.bx = o.bx || 0; this.bz = o.bz || 0;
    this.ex = o.ex || [1, 0]; this.nx = o.nx || [0, 1];
    this.in = [-this.nx[0], -this.nx[1]];
    this.rng = rngSeed(o.seed || 7);
    this.frame = new VBuf(); this.room = new VBuf(); this.glass = new VBuf();
    this.frameCol = o.frameCol || 0x5c6b74;
    this.trimCol = o.trimCol || 0xcfc5b0;
  }
  Facade.prototype._frameSink = function () { return new Sink(this.frame, this.bx, 0, this.bz, this.ex, this.in); };
  Facade.prototype._glassSink = function () { return new Sink(this.glass, this.bx, 0, this.bz, this.ex, this.in); };
  Facade.prototype._roomSink = function (u, floorY, rw, rh, rd) {
    var bp = [this.bx + this.ex[0] * u + this.nx[0] * (-0.06), floorY, this.bz + this.ex[1] * u + this.nx[1] * (-0.06)];
    var RS = new Sink(this.room, bp[0], bp[1], bp[2], this.ex, this.in);
    RS.w = rw; RS.h = rh; RS.d = rd; RS.boxLimit = 16;
    return RS;
  };

  // 真窗：框 4 边 + 窗台 + 窗梃 + 玻璃 + 窗内实景（roomKey 可省略，省略则只开窗洞不写假房间）
  Facade.prototype.win = function (o) {
    var u = o.u, yc = o.yc, w = o.w, h = o.h;
    var fr = o.frameR || 0.09;
    var fcol = o.frameCol || this.frameCol;
    var FS = this._frameSink();
    var u0 = u - w / 2, u1 = u + w / 2, y0 = yc - h / 2, y1 = yc + h / 2;
    FS.box(fr, h + fr, 0.26, u0 + fr / 2, yc, -0.02, fcol);
    FS.box(fr, h + fr, 0.26, u1 - fr / 2, yc, -0.02, fcol);
    FS.box(w + fr * 2, fr, 0.26, u, y1 - fr / 2 + 0.01, -0.02, fcol);
    FS.box(w + fr * 2, fr, 0.26, u, y0 + fr / 2 - 0.01, -0.02, fcol);
    FS.box(w + 0.34, 0.08, 0.26, u, y0 - 0.04, 0.08, this.trimCol);          // 窗台
    if (w > 1.2) FS.box(0.055, h - 0.1, 0.08, u, yc, -0.07, fcol);          // 窗梃
    var GS = this._glassSink();
    GS.quad([[u0 + 0.05, y0 + 0.05, -0.055], [u1 - 0.05, y0 + 0.05, -0.055], [u1 - 0.05, y1 - 0.05, -0.055], [u0 + 0.05, y1 - 0.05, -0.055]], [0, 0, 1], 0xffffff);
    if (o.roomKey) {
      var rm = o.room || {};
      var rw = rm.rw || w + 0.55, rh = rm.rh || h + 1.25, rd = rm.rd || 1.5;
      var floorY = rm.floorY !== undefined ? rm.floorY : (y0 - 0.95);
      var RS = this._roomSink(u, floorY, rw, rh, rd);
      RS.ctx = { key: o.roomKey, w: rw, h: rh, d: rd, shopName: rm.shopName, theme: rm.theme, floor: rm.floor };
      var fn = RB.rooms[o.roomKey] || RB.rooms.livingSofa;
      if (fn) fn(RS, this.rng, RS.ctx);
    }
  };

  // 真门：门套 + 门槛 + 内开半开门扇（门芯板 + 把手）+ 门后门厅实景
  Facade.prototype.door = function (o) {
    var u = o.u, dw = o.dw, dh = o.dh;
    var dcol = o.doorCol || 0x7a5236;
    var fcol = o.frameCol || this.frameCol;
    var FS = this._frameSink();
    var u0 = u - dw / 2, u1 = u + dw / 2, y0 = 0.02, y1 = dh;
    FS.box(0.2, dh + 0.22, 0.34, u0 - 0.07, dh / 2 + 0.06, 0.05, fcol);
    FS.box(0.2, dh + 0.22, 0.34, u1 + 0.07, dh / 2 + 0.06, 0.05, fcol);
    FS.box(dw + 0.44, 0.22, 0.34, u, dh + 0.12, 0.05, fcol);
    FS.box(dw + 0.34, 0.07, 0.56, u, 0.05, 0.14, shade(fcol, 0.82));
    // 门扇（左铰链向内半开）
    var leafW = dw - 0.1, leafH = dh - 0.06;
    var th = o.leafAngle || 1.12;
    var hx = u0 + 0.05, hz = -0.02;
    var dx = Math.cos(th), dz = -Math.sin(th);
    FS.box(leafW, leafH, 0.06, hx + dx * leafW / 2, y0 + leafH / 2 + 0.01, hz + dz * leafW / 2, dcol, th);
    FS.box(leafW * 0.56, leafH * 0.34, 0.075, hx + dx * leafW * 0.5, y0 + leafH * 0.66, hz + dz * leafW * 0.5, shade(dcol, 1.16), th);
    FS.box(leafW * 0.56, leafH * 0.28, 0.075, hx + dx * leafW * 0.5, y0 + leafH * 0.24, hz + dz * leafW * 0.5, shade(dcol, 1.16), th);
    FS.box(0.06, 0.26, 0.1, hx + dx * leafW * 0.9, y0 + 1.02, hz + dz * leafW * 0.9, 0xc9a54a, th);
    // 门后门厅
    if (o.roomKey) {
      var rm = o.room || {};
      var rw = rm.rw || Math.max(dw + 2.0, 3.2), rh = rm.rh || 3.7, rd = rm.rd || 3.5;
      var RS = this._roomSink(u, 0.02, rw, rh, rd);
      RS.ctx = { key: o.roomKey, lobby: true, style: o.style || 'residential', w: rw, h: rh, d: rd };
      var fn = RB.rooms[o.roomKey] || RB.rooms.lobby;
      if (fn) fn(RS, this.rng, RS.ctx);
    }
  };

  // 店铺玻璃橱窗（低窗台 + 竖梃 + 店内陈列实景）
  Facade.prototype.shopWin = function (o) {
    var u = o.u, w = o.w, yc = o.yc, h = o.h;
    var FS = this._frameSink();
    var u0 = u - w / 2, u1 = u + w / 2, y0 = yc - h / 2, y1 = yc + h / 2;
    var metal = 0x2d373d;
    FS.box(0.16, h + 0.1, 0.3, u0, yc, 0.03, metal);
    FS.box(0.16, h + 0.1, 0.3, u1, yc, 0.03, metal);
    FS.box(w + 0.16, 0.14, 0.26, u, y1 + 0.05, 0.02, metal);
    FS.box(w, 0.5, 0.16, u, 0.25, 0.0, shade(this.frameCol, 0.62));
    var nm = Math.max(1, Math.round(w / 2.4));
    for (var m = 1; m < nm; m++) FS.box(0.08, h - 0.05, 0.16, u0 + (w / nm) * m, yc, -0.02, metal);
    var GS = this._glassSink();
    GS.quad([[u0 + 0.08, y0 + 0.08, -0.05], [u1 - 0.08, y0 + 0.08, -0.05], [u1 - 0.08, y1 - 0.08, -0.05], [u0 + 0.08, y1 - 0.08, -0.05]], [0, 0, 1], 0xffffff);
    if (o.roomKey) {
      var rm = o.room || {};
      var RS = this._roomSink(u, rm.floorY !== undefined ? rm.floorY : 0.05, rm.rw || w - 0.4, rm.rh || h + 0.6, rm.rd || 2.7);
      RS.ctx = { shopName: rm.shopName, theme: rm.theme, w: RS.w, h: RS.h, d: RS.d };
      var fn = RB.rooms[o.roomKey] || RB.rooms.shopDisplay;
      if (fn) fn(RS, this.rng, RS.ctx);
    }
  };

  // 幕墙：连续分格的竖梃/横梃 + 玻璃格（不写假房间；背后是真实大厅）
  Facade.prototype.curtain = function (o) {
    var FS = this._frameSink(), GS = this._glassSink();
    var u0 = o.u0, u1 = o.u1, y0 = o.y0, y1 = o.y1;
    var cols = o.cols || Math.max(2, Math.round((u1 - u0) / 6));
    var rows = o.rows || Math.max(1, Math.round((y1 - y0) / 5));
    var cw = (u1 - u0) / cols, rh = (y1 - y0) / rows;
    var metal = o.frameCol || this.frameCol;
    for (var c = 0; c <= cols; c++) {
      var cu = u0 + c * cw;
      FS.box(0.16, y1 - y0, 0.24, cu, (y0 + y1) / 2, -0.02, metal);
    }
    for (var r = 0; r <= rows; r++) {
      var ry = y0 + r * rh;
      FS.box(u1 - u0, 0.16, 0.24, (u0 + u1) / 2, ry, -0.02, metal);
    }
    for (var cc = 0; cc < cols; cc++) for (var rr = 0; rr < rows; rr++) {
      var gu0 = u0 + cc * cw + 0.08, gu1 = u0 + (cc + 1) * cw - 0.08;
      var gy0 = y0 + rr * rh + 0.08, gy1 = y0 + (rr + 1) * rh - 0.08;
      GS.quad([[gu0, gy0, -0.05], [gu1, gy0, -0.05], [gu1, gy1, -0.05], [gu0, gy1, -0.05]], [0, 0, 1], 0xffffff);
    }
  };

  // 真·敞开门洞：门套 + 门槛，门扇贴墙停在两侧（进门后是真实大厅，不写假门厅）
  Facade.prototype.openDoor = function (o) {
    var FS = this._frameSink();
    var u = o.u, dw = o.dw, dh = o.dh;
    var u0 = u - dw / 2, u1 = u + dw / 2;
    var fcol = o.frameCol || this.frameCol;
    FS.box(0.24, dh + 0.24, 0.36, u0 - 0.08, dh / 2 + 0.06, 0.05, fcol);
    FS.box(0.24, dh + 0.24, 0.36, u1 + 0.08, dh / 2 + 0.06, 0.05, fcol);
    FS.box(dw + 0.48, 0.24, 0.36, u, dh + 0.12, 0.05, fcol);
    FS.box(dw + 0.34, 0.07, 0.56, u, 0.05, 0.14, shade(fcol, 0.82));
    // 两侧贴墙停住的门扇（半开 parked）
    var leafW = dw * 0.42, leafH = dh - 0.06;
    var dcol = o.doorCol || 0x7a5236;
    FS.box(0.06, leafH, leafW, u0 + 0.12, leafH / 2 + 0.01, 0.05, dcol);
    FS.box(0.06, leafH, leafW, u1 - 0.12, leafH / 2 + 0.01, 0.05, dcol);
  };

  // 双扇玻璃店门（中缝竖梃 + 拉手）
  Facade.prototype.shopDoor = function (o) {
    var u = o.u, dw = o.dw, dh = o.dh;
    var FS = this._frameSink();
    var u0 = u - dw / 2, u1 = u + dw / 2, y0 = 0.06, y1 = dh;
    var metal = 0x2d373d;
    FS.box(0.14, dh + 0.12, 0.3, u0 - 0.02, dh / 2, 0.03, metal);
    FS.box(0.14, dh + 0.12, 0.3, u1 + 0.02, dh / 2, 0.03, metal);
    FS.box(dw + 0.3, 0.16, 0.3, u, dh + 0.06, 0.03, metal);
    FS.box(dw + 0.2, 0.1, 0.26, u, 0.05, 0.02, metal);
    FS.box(0.07, dh - 0.14, 0.1, u, dh / 2, -0.05, metal);
    var GS = this._glassSink();
    GS.quad([[u0 + 0.08, y0 + 0.12, -0.06], [u - 0.05, y0 + 0.12, -0.06], [u - 0.05, y1 - 0.03, -0.06], [u0 + 0.08, y1 - 0.03, -0.06]], [0, 0, 1], 0xffffff);
    GS.quad([[u + 0.05, y0 + 0.12, -0.06], [u1 - 0.08, y0 + 0.12, -0.06], [u1 - 0.08, y1 - 0.03, -0.06], [u + 0.05, y1 - 0.03, -0.06]], [0, 0, 1], 0xffffff);
    FS.box(0.05, 0.5, 0.07, u - 0.14, 1.15, -0.02, 0xc9a54a);
    FS.box(0.05, 0.5, 0.07, u + 0.14, 1.15, -0.02, 0xc9a54a);
  };

  Facade.prototype.commit = function (group) {
    if (!group) return;
    if (this.frame.p.length) { var fm = new THREE.Mesh(this.frame.geo(), FRAME_MAT); fm.castShadow = true; fm.receiveShadow = true; group.add(fm); }
    if (this.room.p.length) { var rm = new THREE.Mesh(this.room.geo(), ROOM_MAT); group.add(rm); }
    if (this.glass.p.length) { var gm = new THREE.Mesh(this.glass.geo(), GLASS_MAT); gm.renderOrder = 3; group.add(gm); }
  };

  // ------------------------------------------------------------------
  // 天空王国专属窗内/店内房间原型
  // ------------------------------------------------------------------
  function box(W, w, h, d, x, y, z, col, ry) { W.box(w, h, d, x, y, z, col, ry); }
  function cyl(W, r, h, x, y, z, col, seg) { W.cyl(r, h, x, y, z, col, seg || 8); }

  // 站内小店：便利店 / 纪念品（theme 区分货架颜色与货品）
  RB.room('c01_mart', function (W, rng, c) {
    var retail = (c && c.theme) === 'gift';
    W.cell(retail ? 0xefe6d4 : 0xe9f0f2, 0xc9b896, 0xf6f4ec);
    var goods = retail ? [0xc86a8a, 0xd9a83a, 0x9a6ab8, 0x4ab0b0, 0xe8a060, 0xf0e4c8] : [0xd05a4a, 0x3f8ac0, 0xd9a83a, 0x5aa86a, 0x9a6ab8, 0xf0e4c8];
    for (var r = 0; r < 2; r++) {
      var rx = -W.w / 2 + 1.0 + r * ((W.w - 2.0) / (1 || 1));
      box(W, 1.3, 0.05, 0.5, rx, 0.55, W.d - 0.5, 0xd8d2c2); box(W, 1.3, 0.05, 0.5, rx, 1.1, W.d - 0.5, 0xd8d2c2); box(W, 1.3, 0.05, 0.5, rx, 1.65, W.d - 0.5, 0xd8d2c2);
      box(W, 0.06, 1.95, 0.5, rx - 0.62, 0.98, W.d - 0.5, 0xb8b0a0); box(W, 0.06, 1.95, 0.5, rx + 0.62, 0.98, W.d - 0.5, 0xb8b0a0);
      for (var lv = 0; lv < 3; lv++) for (var k = 0; k < 4; k++) box(W, 0.22, 0.24 + rng() * 0.08, 0.28, rx - 0.45 + k * 0.3, 0.7 + lv * 0.55, W.d - 0.5, goods[Math.floor(rng() * goods.length)]);
    }
    box(W, 1.5, 0.96, 0.64, 0, 0.48, W.d - 1.5, 0xb89a78); box(W, 1.56, 0.06, 0.7, 0, 0.99, W.d - 1.5, 0xe8e4dc);
    box(W, 0.46, 0.32, 0.4, -0.3, 1.18, W.d - 1.5, 0x30363c);
  });

  // 云海茶：茶叶罐架 + 品茶桌 + 圆凳
  RB.room('c01_tea', function (W, rng, c) {
    W.cell(0xeee7d6, 0xb8a078, 0xf7f3e8);
    // 后墙茶罐架
    for (var s = 0; s < 3; s++) box(W, W.w - 1.4, 0.06, 0.4, 0, 0.7 + s * 0.62, W.d - 0.28, 0x8a6a48);
    var jars = [0x6a8a5a, 0x8a5a3a, 0x4a6a8a, 0xb08a4a, 0x5a5a5a];
    for (var r = 0; r < 3; r++) for (var k = 0; k < 6; k++) cyl(W, 0.13, 0.3, -W.w / 2 + 1.2 + k * ((W.w - 2.4) / 5), 0.86 + r * 0.62, W.d - 0.3, jars[Math.floor(rng() * jars.length)], 8);
    // 品茶桌 + 四凳
    box(W, 1.8, 0.08, 1.1, 0.3, 0.72, W.d - 1.4, 0xb08a5e);
    box(W, 0.12, 0.68, 0.12, -0.4, 0.36, W.d - 1.4, 0x8a6a44); box(W, 0.12, 0.68, 0.12, 1.0, 0.36, W.d - 1.4, 0x8a6a44);
    cyl(W, 0.26, 0.42, -0.7, 0.21, W.d - 0.9, 0x7a5a3c, 10); cyl(W, 0.26, 0.42, 1.3, 0.21, W.d - 0.9, 0x7a5a3c, 10);
    cyl(W, 0.2, 0.16, 0.1, 0.8, W.d - 1.4, 0xd8c08a, 10); cyl(W, 0.09, 0.16, 0.5, 0.84, W.d - 1.4, 0xffffff, 8);
  });

  // 书店：两面书架 + 阅览桌
  RB.room('c01_book', function (W, rng, c) {
    W.cell(0xeef0ea, 0xc2b89c, 0xf7f7f2);
    for (var b = 0; b < 2; b++) {
      var bx = -W.w / 2 + 0.9 + b * 1.7;
      box(W, 1.4, 2.3, 0.28, bx, 1.15, W.d - 0.24, 0x7a5a3a);
      for (var r = 0; r < 3; r++) box(W, 1.26, 0.035, 0.24, bx, 0.3 + r * 0.7, W.d - 0.2, 0x6a4a2e);
      for (var k = 0; k < 8; k++) box(W, 0.16, 0.26, 0.16, bx - 0.5 + (k % 4) * 0.32, 0.44 + Math.floor(k / 4) * 0.7, W.d - 0.18, [0x3a6a9a, 0xd05a4a, 0x3a8a5a, 0xd9a83a, 0x8a6ab8][k % 5]);
    }
    box(W, 1.6, 0.06, 0.8, 0.6, 0.75, W.d - 1.3, 0xb08a5e); box(W, 0.08, 0.7, 0.6, -0.05, 0.37, W.d - 1.3, 0x8a6a44); box(W, 0.08, 0.7, 0.6, 1.25, 0.37, W.d - 1.3, 0x8a6a44);
    box(W, 0.34, 0.05, 0.26, 0.5, 0.78, W.d - 1.3, 0xf4f0e4);
  });

  // 面包房：面包架 + 柜台
  RB.room('c01_bakery', function (W, rng, c) {
    W.cell(0xf4ece0, 0xc9a878, 0xfbf6ee);
    var bread = [0xe8b06a, 0xd89850, 0xc88a48, 0xf0d090];
    for (var r = 0; r < 2; r++) {
      var rx = -W.w / 2 + 1.1 + r * 2.0;
      box(W, 1.5, 0.06, 0.5, rx, 0.6, W.d - 0.4, 0xd8c8a8); box(W, 1.5, 0.06, 0.5, rx, 1.2, W.d - 0.4, 0xd8c8a8);
      for (var k = 0; k < 5; k++) box(W, 0.3, 0.18, 0.2, rx - 0.5 + k * 0.25, 0.72 + r * 0.6, W.d - 0.4, bread[Math.floor(rng() * bread.length)]);
    }
    box(W, 1.8, 0.96, 0.6, 0.2, 0.48, W.d - 1.5, 0xb89a78); box(W, 1.86, 0.06, 0.66, 0.2, 0.99, W.d - 1.5, 0xf4eee2);
  });

  // 咖啡馆：吧台 + 小桌
  RB.room('c01_cafe', function (W, rng, c) {
    W.cell(0xeee3d2, 0xa88a68, 0xf7f1e6);
    box(W, W.w - 1.2, 1.0, 0.5, 0, 0.5, W.d - 0.3, 0x6a4a34); box(W, W.w - 1.1, 0.06, 0.56, 0, 1.03, W.d - 0.3, 0xe8e0d0);
    box(W, 0.5, 0.4, 0.4, -W.w / 2 + 1.0, 1.25, W.d - 0.3, 0x30363c);
    box(W, 0.7, 0.06, 0.7, -0.6, 0.72, W.d - 1.3, 0xb08a5e); cyl(W, 0.24, 0.4, -0.6, 0.2, W.d - 1.3, 0x7a5a3c, 10);
    cyl(W, 0.09, 0.18, -0.6, 0.78, W.d - 1.3, 0xffffff, 8);
  });

  // 花店：花桶 + 花束
  RB.room('c01_flower', function (W, rng, c) {
    W.cell(0xeef2e8, 0xb8c2a8, 0xf6f8f2);
    var cols = [0xff8fb8, 0xffd23f, 0xe86a5a, 0xc89ae8, 0xf4f0e0, 0xf0a0c0];
    for (var k = 0; k < 5; k++) {
      var fx = -W.w / 2 + 0.9 + k * ((W.w - 1.8) / 4);
      cyl(W, 0.22, 0.5, fx, 0.25, W.d - 0.6, 0x8a9a9a, 10);
      for (var j = 0; j < 4; j++) box(W, 0.16, 0.28, 0.16, fx - 0.12 + j * 0.08, 0.72, W.d - 0.6 + (j % 2) * 0.12, cols[Math.floor(rng() * cols.length)]);
    }
    box(W, 1.4, 0.9, 0.5, 0.2, 0.45, W.d - 1.6, 0xb89a78);
  });

  // 酒店六房型（透过高层客房窗看到的陈设）
  function hotelBed(W, x, z, ry, col) {
    var cs = Math.cos(ry || 0), sn = Math.sin(ry || 0);
    function P(lx, lz) { return [x + lx * cs + lz * sn, z - lx * sn + lz * cs]; }
    var p = P(0, 0); box(W, 1.6, 0.26, 2.1, p[0], 0.2, p[1], 0x8a6a4c, ry);
    box(W, 1.54, 0.16, 2.02, p[0], 0.42, p[1], 0xf3eee2, ry);
    box(W, 1.48, 0.14, 1.2, p[0], 0.52, p[1] + 0.2, col, ry);
    p = P(0, -0.95); box(W, 1.7, 0.75, 0.07, p[0], 0.55, p[1], 0x7a5a3c, ry);
  }
  RB.room('c01_hotelA', function (W, rng, c) { // 大床房
    W.cell(0xe9eef2, 0xc8c0b0, 0xf7f8fa);
    hotelBed(W, 0, W.d - 1.0, 0, 0x5a7fa8);
    box(W, 0.46, 0.5, 0.42, -1.2, 0.25, W.d - 1.6, 0x9a7a58); box(W, 0.46, 0.5, 0.42, 1.2, 0.25, W.d - 1.6, 0x9a7a58);
    box(W, 1.2, 0.06, 0.8, 0, 0.4, 0.9, 0x6a8aa8);
  });
  RB.room('c01_hotelB', function (W, rng, c) { // 双床房
    W.cell(0xe9eef2, 0xc8c0b0, 0xf7f8fa);
    hotelBed(W, -0.85, W.d - 1.0, 0, 0x6a8a6a); hotelBed(W, 0.85, W.d - 1.0, 0, 0x6a8a6a);
    box(W, 0.8, 0.06, 0.6, 0, 0.4, 1.0, 0xb08a5e);
  });
  RB.room('c01_hotelC', function (W, rng, c) { // 套房
    W.cell(0xf0ece2, 0xb8a888, 0xf8f5ee);
    box(W, 2.2, 0.4, 0.78, -0.3, 0.22, W.d - 1.2, 0x5a7fa8); box(W, 2.1, 0.14, 0.66, -0.3, 0.49, W.d - 1.2, 0x7a9ac0);
    box(W, 1.6, 0.06, 0.9, 0.4, 0.4, W.d - 0.5, 0xb08a5e);
    box(W, 0.5, 0.9, 0.3, W.w / 2 - 0.5, 0.45, W.d - 0.5, 0x8a6a48);
  });
  RB.room('c01_hotelD', function (W, rng, c) { // 海景房：床 + 临窗书桌
    W.cell(0xe6eef4, 0xc0c8d0, 0xf6f9fc);
    hotelBed(W, -0.6, W.d - 1.0, 0, 0x4a6a8a);
    box(W, 1.3, 0.06, 0.6, 0.9, 0.74, 0.7, 0xb08a5e); box(W, 0.08, 0.7, 0.5, 0.35, 0.37, 0.7, 0x8a6a44);
    cyl(W, 0.1, 0.22, 0.9, 0.78, 0.7, 0xd8c08a, 8);
  });
  RB.room('c01_hotelE', function (W, rng, c) { // 家庭房
    W.cell(0xeeeef0, 0xc8c4b8, 0xf7f7f4);
    hotelBed(W, -0.9, W.d - 1.0, 0, 0xc88a5a);
    box(W, 1.2, 0.24, 1.9, 0.9, 0.18, W.d - 0.8, 0x8a6a4c); box(W, 1.14, 0.16, 1.84, 0.9, 0.4, W.d - 0.8, 0xf3eee2);
    box(W, 1.2, 0.06, 0.8, 0, 0.6, 1.2, 0x7a9ac0);
  });
  RB.room('c01_hotelF', function (W, rng, c) { // 行政房：书桌 + 扶手椅 + 衣柜
    W.cell(0xeaeef0, 0xb8b8b0, 0xf6f7f8);
    box(W, 1.5, 0.06, 0.7, 0.4, 0.75, W.d - 0.4, 0x8a6a48); box(W, 0.08, 0.72, 0.6, -0.15, 0.37, W.d - 0.4, 0x6a4a2e);
    box(W, 0.6, 0.5, 0.6, -0.9, 0.25, W.d - 1.2, 0x5a7fa8); box(W, 0.5, 0.5, 0.14, -0.9, 0.66, W.d - 1.35, 0x5a7fa8);
    box(W, 0.5, 2.0, 0.5, W.w / 2 - 0.4, 1.0, W.d - 0.5, 0x7a6a58);
  });

  // 纪念馆：展柜 + 展板（透过落地窗可见）
  RB.room('c01_memorial', function (W, rng, c) {
    W.cell(0xe8ecec, 0xb8bfc2, 0xf4f6f6);
    box(W, 1.6, 0.9, 0.9, 0, 0.45, W.d - 0.9, 0xd8dde0); box(W, 1.5, 0.3, 0.8, 0, 1.0, W.d - 0.9, 0x2a4a6a);
    for (var k = 0; k < 3; k++) {
      box(W, 1.1, 1.6, 0.1, -W.w / 2 + 0.9 + k * 1.7, 1.3, W.d - 0.2, 0x33424c);
      box(W, 0.9, 0.5, 0.04, -W.w / 2 + 0.9 + k * 1.7, 1.5, W.d - 0.12, 0x9fd0ff);
    }
  });

  // 规划馆：沙盘方块 + 栽培架
  RB.room('c01_expo', function (W, rng, c) {
    W.cell(0xeef2f4, 0xc8d0d4, 0xf7f9fa);
    cyl(W, 1.1, 0.2, 0, 0.1, W.d - 0.8, 0xd8dde0, 16);
    for (var b = 0; b < 10; b++) {
      var ang = rng() * 6.28, rad = 0.2 + rng() * 0.7;
      box(W, 0.2 + rng() * 0.16, 0.3 + rng() * 0.5, 0.2 + rng() * 0.16, Math.cos(ang) * rad, 0.4, W.d - 0.8 + Math.sin(ang) * rad, rng() > 0.5 ? 0xf4f7f9 : 0x2f5a8a);
    }
    box(W, 1.2, 0.06, 0.5, W.w / 2 - 0.8, 0.6, W.d - 0.3, 0xffffff);
  });

  // 观云台：望远镜 + 观景椅
  RB.room('c01_tower', function (W, rng, c) {
    W.cell(0xe9eef2, 0xbcc4ca, 0xf7f9fc);
    cyl(W, 0.18, 1.0, -0.6, 0.5, W.d - 0.6, 0x3a3a3a, 10); cyl(W, 0.26, 0.5, -0.6, 1.2, W.d - 0.6, 0x5a646c, 10);
    box(W, 1.4, 0.12, 0.6, 0.5, 0.5, W.d - 1.2, 0x5a7fa8); box(W, 1.4, 0.4, 0.1, 0.5, 0.72, W.d - 1.4, 0x5a7fa8);
  });

  // 酒店大堂（入口门内可见）
  RB.room('c01_lobbySky', function (W, rng, c) {
    W.cell(0xf0ece2, 0xb8a888, 0xf8f5ee);
    box(W, W.w - 1.6, 1.0, 0.5, 0, 0.5, W.d - 0.3, 0xffffff); box(W, W.w - 1.5, 0.06, 0.56, 0, 1.03, W.d - 0.3, 0xc9a45c);
    box(W, 2.0, 0.4, 0.78, -0.6, 0.22, 0.8, 0x4c7aa0); box(W, 1.9, 0.14, 0.66, -0.6, 0.49, 0.8, 0x6a9ac0);
    box(W, 1.4, 0.06, 0.9, 0.8, 0.4, W.d - 1.2, 0xb08a5e);
  });

  // 暴露给 skycity.js
  XF.world.skyC01 = {
    Facade: Facade,
    rngSeed: rngSeed,
    rooms: RB.rooms
  };
})();
