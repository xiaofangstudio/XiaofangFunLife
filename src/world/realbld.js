/* 小方趣生活 · R22 真实楼宇系统 XF.bld（核心）
 * 用户原话：窗户全是贴图假窗、门里还是窗贴图 → 每扇窗都要有真东西（不同的东西），门要是真门洞、门后是真空间，每栋楼都能走进去。
 *
 * 本文件负责（全部楼栋，6953 栋）：
 *   1) 贴图假窗盒子 → 分块 LOD：近处按真实墙洞重构立面（墙板围着窗洞/门洞切；每扇窗 = 3D 窗框 + 窗台 + 玻璃 + 窗内凹进的真实小房间，房间陈设来自房间原型库，按楼栋种子+层+列+朝向决定，栋栋不同）；
 *      远处 = 素墙盒子 + 每扇窗一块玻璃色片（不再有任何画出来的假窗假门）。
 *   2) 真门：门套 + 凹进门洞（真实墙厚侧壁）+ 半开的真门扇（带门把手/门芯板）+ 门后门厅实景盒（信箱/楼梯/电梯/公告栏/盆栽…按风格与种子布置）。
 *   3) 店面（shop）：真玻璃橱窗（竖梃+踢脚板+玻璃）+ 真玻璃门 + 窗内整间店铺陈列实景盒（按店名行业分主题：面馆/咖啡馆/水果店/花店/文具书屋/药房/理发/修理/杂货）。
 *   4) 可进入：XF.bld.mods 里子代理为指定楼栋注册的专属室内（def.interior）；没注册的楼由 realbld_int.js 的内置程序化室内兜底（按种子唯一布置）；统一通过 XF.world.interiors 的 enter/exit 机制进出（出口回到各自门口）。
 *
 * 子代理模块契约（src/world/rb_<批次>.js）：
 *   XF.bld.register({ id:'W01', buildings:[ {
 *     x, z,                      // 楼栋世界坐标（必须是分派清单里的坐标）
 *     name: '栖霞里 3 号 · 退休教师住宅楼',
 *     wall: 0xe9dfcc, trim: 0xcfc5b0, frame: 0x5c6b74, door: 0x7a5236,   // 可选：立面/窗框/门配色
 *     rooms: ['bedA', 'studyB', ...],    // 可选：窗内房间候选池（键 = XF.bld 内置房间或本模块 XF.bld.room() 注册的新房间）
 *     roomPick: function(rec, c){ return 'xxx'; },  // 可选：按 层/列/朝向 精确指定每扇窗
 *     interior: { name:'…', entry:{x:0,z:2,y:0.1,ry:Math.PI}, build:function(spec, api){ ... } }  // 必填：可走进去的专属室内（api 见 realbld_int.js）
 *   } ] });
 *   XF.bld.room('myRoomKey', function(W, rng, c){ ... });   // 注册新窗内房间原型（W.box/W.quad/W.cyl/W.cell，局部坐标见 realbld_rooms.js 顶部说明）
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;

  var RB = XF.bld = XF.bld || {};
  RB.mods = [];
  RB.rooms = {};          // 房间原型库 key -> fn(W, rng, c)
  RB.recs = [];
  RB.chunks = {};
  RB.chunkList = [];
  RB.entered = 0;
  RB.stats = { lo: 0, hiBuilt: 0, windows: 0, doors: 0 };

  // ================= 颜色工具 =================
  var _cvCache = {};
  function CV(hex) {
    var c = _cvCache[hex];
    if (!c) { var t = new THREE.Color(hex); t.convertSRGBToLinear(); c = [t.r, t.g, t.b]; _cvCache[hex] = c; }
    return c;
  }
  function shade(hex, f) {
    var r = Math.min(255, Math.max(0, Math.round(((hex >> 16) & 255) * f)));
    var g = Math.min(255, Math.max(0, Math.round(((hex >> 8) & 255) * f)));
    var b = Math.min(255, Math.max(0, Math.round((hex & 255) * f)));
    return (r << 16) | (g << 8) | b;
  }
  function mix(a, b, t) {
    var ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
    var br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
  }
  RB.CV = CV; RB.shade = shade; RB.mix = mix;

  // ================= 顶点色几何缓冲（Float32 直写，无中间数组，建块快） =================
  function VBuf(cap) { cap = cap || 12288; this.p = new Float32Array(cap); this.n = new Float32Array(cap); this.c = new Float32Array(cap); this.nv = 0; this.minx = 1e9; this.miny = 1e9; this.minz = 1e9; this.maxx = -1e9; this.maxy = -1e9; this.maxz = -1e9; }
  VBuf.prototype._grow = function () {
    // 上限保护：单块顶点数封顶 8M float（约 270 万顶点）。超过一定是有 bug 的无限写入，
    // 报错交给 RB.update 捕获 —— 那块退化成低模，绝不能每帧重试把内存吃干。
    if (this.p.length >= 8388608) throw new Error('VBuf too large: ' + this.p.length);
    var cap = this.p.length * 2, a = new Float32Array(cap), b = new Float32Array(cap), c = new Float32Array(cap), m = this.nv * 3;
    a.set(this.p.subarray(0, m)); b.set(this.n.subarray(0, m)); c.set(this.c.subarray(0, m));
    this.p = a; this.n = b; this.c = c;
  };
  VBuf.prototype._v3 = function (x, y, z, nx, ny, nz, r, g, b) {
    var i = this.nv * 3;
    if (i + 3 > this.p.length) this._grow();
    this.p[i] = x; this.p[i + 1] = y; this.p[i + 2] = z;
    this.n[i] = nx; this.n[i + 1] = ny; this.n[i + 2] = nz;
    this.c[i] = r; this.c[i + 1] = g; this.c[i + 2] = b;
    // R74：顺手累计包围盒——geo() 里不再对几十万顶点跑一遍 computeBoundingSphere（单次 8~15ms 冻帧）
    if (x < this.minx) this.minx = x; if (x > this.maxx) this.maxx = x;
    if (y < this.miny) this.miny = y; if (y > this.maxy) this.maxy = y;
    if (z < this.minz) this.minz = z; if (z > this.maxz) this.maxz = z;
    this.nv++;
  };
  VBuf.prototype.quadRaw = function (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, hx, hy, hz, c) {
    var ax = x1 - x0, ay = y1 - y0, az = z1 - z0, bx = x2 - x0, by = y2 - y0, bz = z2 - z0;
    var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    var l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-8) { bx = x3 - x0; by = y3 - y0; bz = z3 - z0; nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx; l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; }
    if (nx * hx + ny * hy + nz * hz < 0) { nx = -nx; ny = -ny; nz = -nz; var t = x1; x1 = x3; x3 = t; t = y1; y1 = y3; y3 = t; t = z1; z1 = z3; z3 = t; }
    nx /= l; ny /= l; nz /= l;
    var r = c[0], g = c[1], b = c[2];
    this._v3(x0, y0, z0, nx, ny, nz, r, g, b); this._v3(x1, y1, z1, nx, ny, nz, r, g, b); this._v3(x2, y2, z2, nx, ny, nz, r, g, b);
    this._v3(x0, y0, z0, nx, ny, nz, r, g, b); this._v3(x2, y2, z2, nx, ny, nz, r, g, b); this._v3(x3, y3, z3, nx, ny, nz, r, g, b);
  };
  VBuf.prototype.quadW = function (p0, p1, p2, p3, hint, col) {
    this.quadRaw(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2], hint[0], hint[1], hint[2], CV(col));
  };
  // R50：上下渐变面片（墙脚接触阴影 / 墙顶压顶过渡）—— 同一面片上由 cB 平滑过渡到 cT，让两种材质/明暗自然拼接
  VBuf.prototype.quadGradW = function (p0, p1, p2, p3, hint, cB, cT) {
    var pts = [p0, p1, p2, p3], cls = [cB, cB, cT, cT];
    var ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
    var bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
    var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { pts.reverse(); cls.reverse(); }
    ax = pts[1][0] - pts[0][0]; ay = pts[1][1] - pts[0][1]; az = pts[1][2] - pts[0][2];
    bx = pts[2][0] - pts[0][0]; by = pts[2][1] - pts[0][1]; bz = pts[2][2] - pts[0][2];
    nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx;
    var n0 = pts[3][0] - pts[0][0], n1 = pts[3][1] - pts[0][1], n2 = pts[3][2] - pts[0][2];
    if (Math.sqrt(nx * nx + ny * ny + nz * nz) < 1e-8) { nx = n1 * n2 - n2 * n1; ny = n2 * n0 - n0 * n2; nz = n0 * n1 - n1 * n0; }
    var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    var a = pts[0], b = pts[1], c = pts[2], d = pts[3], ca = cls[0], cb = cls[1], cc = cls[2], cd = cls[3];
    this._v3(a[0], a[1], a[2], nx, ny, nz, ca[0], ca[1], ca[2]);
    this._v3(b[0], b[1], b[2], nx, ny, nz, cb[0], cb[1], cb[2]);
    this._v3(c[0], c[1], c[2], nx, ny, nz, cc[0], cc[1], cc[2]);
    this._v3(a[0], a[1], a[2], nx, ny, nz, ca[0], ca[1], ca[2]);
    this._v3(c[0], c[1], c[2], nx, ny, nz, cc[0], cc[1], cc[2]);
    this._v3(d[0], d[1], d[2], nx, ny, nz, cd[0], cd[1], cd[2]);
  };
  VBuf.prototype.quadIdx = function (P, i0, i1, i2, i3, hx, hy, hz, c) {
    var a = i0 * 3, b = i1 * 3, d = i2 * 3, e = i3 * 3;
    this.quadRaw(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[d], P[d + 1], P[d + 2], P[e], P[e + 1], P[e + 2], hx, hy, hz, c);
  };
  VBuf.prototype.triCount = function () { return this.nv / 3; };
  VBuf.prototype.reset = function () { this.nv = 0; this.minx = 1e9; this.miny = 1e9; this.minz = 1e9; this.maxx = -1e9; this.maxy = -1e9; this.maxz = -1e9; };
  VBuf.prototype.geo = function () {
    var m = this.nv * 3, cap = this.p.length;
    var g = new THREE.BufferGeometry();
    // R74：大块（用量 ≥ 容量一半）把底层大数组以 subarray 视图直接交给几何体（零拷贝），池里换一块同容量新数组
    // （ArrayBuffer 延迟零初始化，成本≈0）；小块才 slice 到精确长度（否则复用的超大池缓冲会被小块长期占住）。
    // 精装块收尾不再有 3×30MB 整块复制（原来单帧 20~90ms 冻帧 + 大量 GC 垃圾）。
    var big = m * 2 >= cap;
    g.setAttribute('position', new THREE.BufferAttribute(big ? this.p.subarray(0, m) : this.p.slice(0, m), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(big ? this.n.subarray(0, m) : this.n.slice(0, m), 3));
    g.setAttribute('color', new THREE.BufferAttribute(big ? this.c.subarray(0, m) : this.c.slice(0, m), 3));
    // R74：包围球用 _v3 里累计的包围盒直接算（外接球 = 盒半对角线，略保守但足以用于视锥/远裁判定），
    // 省掉对 2~7M 个顶点再扫一遍的 computeBoundingSphere
    if (this.nv > 0) {
      var cx = (this.minx + this.maxx) * 0.5, cy = (this.miny + this.maxy) * 0.5, cz = (this.minz + this.maxz) * 0.5;
      var hx = (this.maxx - this.minx) * 0.5, hy = (this.maxy - this.miny) * 0.5, hz = (this.maxz - this.minz) * 0.5;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), Math.sqrt(hx * hx + hy * hy + hz * hz));
    } else {
      g.computeBoundingSphere();
    }
    if (big) { this.p = new Float32Array(cap); this.n = new Float32Array(cap); this.c = new Float32Array(cap); }
    this.reset();
    return g;
  };

  // 局部坐标系写入器：世界点 = base + ex*lx + ez*lz + (0,ly,0)
  function Sink(buf, bx, by, bz, ex, ez) { this.b = buf; this.bx = bx; this.by = by; this.bz = bz; this.ex = ex; this.ez = ez; }
  Sink.prototype.W = function (lx, ly, lz) { return [this.bx + this.ex[0] * lx + this.ez[0] * lz, this.by + ly, this.bz + this.ex[1] * lx + this.ez[1] * lz]; };
  Sink.prototype.H = function (hx, hy, hz) {
    var x = this.ex[0] * hx + this.ez[0] * hz, y = hy, z = this.ex[1] * hx + this.ez[1] * hz;
    var l = Math.sqrt(x * x + y * y + z * z) || 1;
    return [x / l, y / l, z / l];
  };
  Sink.prototype.quadGrad = function (p0, p1, p2, p3, hint, cB, cT) {
    var e0 = this.ex[0], e1 = this.ex[1], z0 = this.ez[0], z1 = this.ez[1], bx = this.bx, by = this.by, bz = this.bz;
    var W = function (p) { return [bx + e0 * p[0] + z0 * p[2], by + p[1], bz + e1 * p[0] + z1 * p[2]]; };
    this.b.quadGradW(W(p0), W(p1), W(p2), W(p3), [e0 * hint[0] + z0 * hint[2], hint[1], e1 * hint[0] + z1 * hint[2]], CV(cB), CV(cT));
  };
  Sink.prototype.quad = function (p0, p1, p2, p3, hint, col) {
    if (p3 === undefined && col === undefined) { col = p2; hint = p1; var pts = p0; p0 = pts[0]; p1 = pts[1]; p2 = pts[2]; p3 = pts[3]; }
    var e0 = this.ex[0], e1 = this.ex[1], z0 = this.ez[0], z1 = this.ez[1], bx = this.bx, by = this.by, bz = this.bz;
    this.b.quadRaw(
      bx + e0 * p0[0] + z0 * p0[2], by + p0[1], bz + e1 * p0[0] + z1 * p0[2],
      bx + e0 * p1[0] + z0 * p1[2], by + p1[1], bz + e1 * p1[0] + z1 * p1[2],
      bx + e0 * p2[0] + z0 * p2[2], by + p2[1], bz + e1 * p2[0] + z1 * p2[2],
      bx + e0 * p3[0] + z0 * p3[2], by + p3[1], bz + e1 * p3[0] + z1 * p3[2],
      e0 * hint[0] + z0 * hint[2], hint[1], e1 * hint[0] + z1 * hint[2], CV(col));
  };
  var _boxP = new Float64Array(24);
  // 盒：中心 (lx,ly,lz)，绕 y 轴 ry
  Sink.prototype.box = function (w, h, d, lx, ly, lz, col, ry) {
    if (this.boxLimit !== undefined) { if (this.boxLimit <= 0) return; this.boxLimit--; }
    ry = ry || 0;
    var cr = Math.cos(ry), sr = Math.sin(ry), hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
    var e0 = this.ex[0], e1 = this.ex[1], z0 = this.ez[0], z1 = this.ez[1], bx = this.bx, by = this.by, bz = this.bz;
    var P = _boxP, i, xx, yy, zz, rx, rz, i3;
    for (i = 0; i < 8; i++) {
      xx = (i & 1) ? hw : -hw; yy = (i & 2) ? hh : -hh; zz = (i & 4) ? hd : -hd;
      rx = lx + xx * cr + zz * sr; rz = lz - xx * sr + zz * cr;
      i3 = i * 3;
      P[i3] = bx + e0 * rx + z0 * rz; P[i3 + 1] = by + ly + yy; P[i3 + 2] = bz + e1 * rx + z1 * rz;
    }
    var c = CV(col), b = this.b, ux = cr, uz = -sr, vx = sr, vz = cr;
    b.quadIdx(P, 1, 3, 7, 5, e0 * ux + z0 * uz, 0, e1 * ux + z1 * uz, c);          // +x
    b.quadIdx(P, 0, 4, 6, 2, e0 * -ux + z0 * -uz, 0, e1 * -ux + z1 * -uz, c);     // -x
    b.quadIdx(P, 2, 6, 7, 3, 0, 1, 0, c);                                        // +y
    b.quadIdx(P, 0, 1, 5, 4, 0, -1, 0, c);                                       // -y
    b.quadIdx(P, 4, 5, 7, 6, e0 * vx + z0 * vz, 0, e1 * vx + z1 * vz, c);          // +z
    b.quadIdx(P, 0, 2, 3, 1, e0 * -vx + z0 * -vz, 0, e1 * -vx + z1 * -vz, c);     // -z
  };
  // 竖直多边形柱（棱柱）：底在 ly，高 h，底半径 r，顶半径 rt
  Sink.prototype.cyl = function (r, h, lx, ly, lz, col, seg, rt) {
    seg = seg || 8; if (rt === undefined) rt = r;
    for (var i = 0; i < seg; i++) {
      var a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      var x0 = Math.cos(a0), z0 = Math.sin(a0), x1 = Math.cos(a1), z1 = Math.sin(a1);
      var hint = [lx + (x0 + x1) * 0.5, 0, lz + (z0 + z1) * 0.5];
      this.quad([lx + x0 * r, ly, lz + z0 * r], [lx + x1 * r, ly, lz + z1 * r], [lx + x1 * rt, ly + h, lz + z1 * rt], [lx + x0 * rt, ly + h, lz + z0 * rt], hint, col);
      this.quad([lx + x0 * rt, ly + h, lz + z0 * rt], [lx + x1 * rt, ly + h, lz + z1 * rt], [lx, ly + h, lz], [lx, ly + h, lz], [0, 1, 0], col);
    }
  };
  // 房间（窗内实景盒）写入器：局部 x ∈ [-w/2,w/2]  y ∈ [0,h]（0=地面） z ∈ [0(窗玻璃面),d(后墙)]
  Sink.prototype.cell = function (wallCol, floorCol, ceilCol, opt) {
    opt = opt || {};
    var w = this.w, h = this.h, d = this.d, hw = w / 2;
    this.quad([-hw, 0, 0], [hw, 0, 0], [hw, 0, d], [-hw, 0, d], [0, 1, 0], floorCol);
    this.quad([-hw, h, d], [hw, h, d], [hw, h, 0], [-hw, h, 0], [0, -1, 0], ceilCol);
    this.quad([-hw, 0, d], [hw, 0, d], [hw, h, d], [-hw, h, d], [0, 0, -1], wallCol);
    this.quad([-hw, 0, 0], [-hw, 0, d], [-hw, h, d], [-hw, h, 0], [1, 0, 0], opt.sideCol || shade(wallCol, 0.94));
    this.quad([hw, 0, d], [hw, 0, 0], [hw, h, 0], [hw, h, d], [-1, 0, 0], opt.sideCol || shade(wallCol, 0.94));
    if (!opt.noSkirt) {
      var sc = opt.skirt || shade(wallCol, 0.72);
      this.quad([-hw, 0, d - 0.02], [hw, 0, d - 0.02], [hw, 0.14, d - 0.02], [-hw, 0.14, d - 0.02], [0, 0, -1], sc);
    }
    if (!opt.noLamp) {
      var lc = opt.lamp || 0xfff3d0;
      this.box(Math.min(0.5, w * 0.3), 0.05, Math.min(0.5, d * 0.35), 0, h - 0.06, d * 0.45, lc);
    }
  };
  RB.Sink = Sink; RB.VBuf = VBuf;

  // ================= 风格配色 =================
  var STYLE = {
    residential: { walls: [0xece5d6, 0xe9dcc8, 0xe3e8e2, 0xf0e4d2, 0xe6d9d2, 0xdde3e8], trims: [0xcfc7b6, 0xbfb7a6, 0xd9d3c6], frames: [0x5d6a74, 0x7b5a3d, 0x50585f, 0x8d9194], doors: [0x7a5236, 0x5c6e5a, 0x6d4a3c, 0x3f5b6e], roofs: 0x7a8086 },
    shop: { walls: [0xefe6d4, 0xe7d2c2, 0xdbe6df, 0xf2e6cc, 0xd6dee4, 0xe8d8c0], trims: [0xd2c8b4, 0xc4b8a4, 0xdad2c0], frames: [0x4a545c, 0x7a5a3d, 0x3c464e, 0x8a8d8c], doors: [0x6e4a30, 0x3f5b6e, 0x556b5a, 0x7a5236], roofs: 0x737a80 },
    old: { walls: [0xd9cdb8, 0xcdbfa8, 0xdcc4b0, 0xbfc0b6, 0xe3d6bd, 0xc2b3a0], trims: [0xb8a98e, 0xa89a80, 0xc4b69c], frames: [0x4d3b2c, 0x5c5148, 0x3e4a4f], doors: [0x6e4326, 0x4f3d30, 0x5a4a3a], roofs: 0x8a5848 },
    office: { walls: [0xa9bcc9, 0x8fa6b5, 0xb7c6cf, 0x98b0a8, 0xc2bfb4, 0x7e95a5], trims: [0x6f818c, 0x7d8e98, 0x8b9aa3], frames: [0x39444c, 0x4a555e, 0x2f3a42], doors: [0x3a464e, 0x4c3a2c, 0x2f3a42], roofs: 0x5d686f },
    school: { walls: [0xefe2c4, 0xe6d6b2, 0xf2e8d2, 0xe9dcc0], trims: [0xd4c4a2, 0xc8b692, 0xdccbaa], frames: [0x7c5a3e, 0x5b6a72], doors: [0x7a5236, 0x5c6e5a], roofs: 0x8b7f70 },
    hospital: { walls: [0xeef2f3, 0xe2eaee, 0xf2f1ea], trims: [0xc8d4d8, 0xbfc9ce, 0xd2dcde], frames: [0x5f7f8a, 0x7c8f96], doors: [0x5f7f8a, 0x6e8a94], roofs: 0x7a8086 },
    industrial: { walls: [0xb5babd, 0x9ba6ab, 0xc2b6a2, 0x8f9aa2, 0xb59b88, 0xa7ada8], trims: [0x848e94, 0x768086, 0x8f979b], frames: [0x3f4a50, 0x53606a, 0x6b5a48], doors: [0x4a5560, 0x5a4a3a, 0x3f4a50], roofs: 0x737a80 }
  };
  function recStyle(rec) { return STYLE[rec.style] || STYLE.residential; }
  function recPal(rec) {
    var st = recStyle(rec), m = rec.mod || {};
    var pal = {
      wall: m.wall !== undefined ? m.wall : st.walls[(rec.seed + rec.tone) % st.walls.length],
      trim: m.trim !== undefined ? m.trim : st.trims[(rec.seed >> 3) % st.trims.length],
      frame: m.frame !== undefined ? m.frame : st.frames[(rec.seed >> 5) % st.frames.length],
      door: m.door !== undefined ? m.door : st.doors[(rec.seed >> 7) % st.doors.length]
    };
    return pal;
  }

  // ================= 朝向 =================
  var SIDES = ['S', 'N', 'E', 'W'];
  function faceFrame(rec, side) {
    if (side === 'S') return { nx: 0, nz: 1, tx: 1, tz: 0, fw: rec.w, half: rec.d / 2 };
    if (side === 'N') return { nx: 0, nz: -1, tx: 1, tz: 0, fw: rec.w, half: rec.d / 2 };
    if (side === 'E') return { nx: 1, nz: 0, tx: 0, tz: 1, fw: rec.d, half: rec.w / 2 };
    return { nx: -1, nz: 0, tx: 0, tz: 1, fw: rec.d, half: rec.w / 2 };
  }
  // 楼栋主入口（门外 2.8m 处，返回 {x,z,ry, side}）
  function doorInfo(rec) {
    var side = rec.shop || rec.doorSide || 'S';
    var ff = faceFrame(rec, side);
    var out = ff.half + 2.8;
    return { x: rec.x + ff.nx * out, z: rec.z + ff.nz * out, ry: Math.atan2(ff.nx, ff.nz), side: side };
  }
  RB.doorInfo = doorInfo;

  // ================= 立面开洞布局 =================
  function layoutOps(rec, side, fw, floors, fh, rng) {
    var ops = [];
    var isShop = rec.shop === side;
    var isDoor = !rec.shop && rec.hasDoor && (rec.doorSide || 'S') === side;
    var office = rec.style === 'office';
    var nCols = Math.max(1, Math.floor((fw - 0.9) / (office ? 2.8 : 3.4)));
    var step = fw / nCols;
    var winW = Math.min(office ? 2.35 : 2.0, step * (office ? 0.76 : 0.52));
    var doorW = office ? 2.3 : 1.8, doorH = Math.min(fh - 0.95, office ? 3.0 : 2.8);
    var winH = Math.min(office ? 2.7 : 2.15, fh - 1.6);
    var shopDoorW = 1.9, shopTop = Math.min(fh - 0.6, 3.5);
    var sw = Math.min(fw - 1.2, 9.5);
    for (var f = 0; f < floors; f++) {
      var yBase = f * fh;
      var sill = yBase + Math.max(0.95, fh * 0.24);
      var hUse = Math.min(winH, yBase + fh - 0.6 - sill);
      if (hUse < 1.0) continue;
      for (var c = 0; c < nCols; c++) {
        var u = -fw / 2 + step * (c + 0.5);
        if (f === 0 && isShop) continue;
        if (f === 0 && isDoor && Math.abs(u) < doorW / 2 + winW / 2 + 0.35) continue;
        if (f === 1 && isShop && Math.abs(u) < sw / 2 + winW / 2 + 0.3) continue;   // 招牌带/雨棚位置不压窗
        ops.push({ kind: 'win', f: f, c: c, u: u, u0: u - winW / 2, u1: u + winW / 2, y0: sill, y1: sill + hUse });
      }
    }
    if (isShop) {
      ops.push({ kind: 'shopdoor', f: 0, c: -1, u: 0, u0: -shopDoorW / 2, u1: shopDoorW / 2, y0: 0.02, y1: 0.02 + shopTop });
      var gTop = 0.02 + shopTop - 0.12;
      var sideW = (fw - shopDoorW - 1.6) / 2;
      if (sideW > 0.9) {
        ops.push({ kind: 'shopwin', f: 0, c: 0, u: -(shopDoorW / 2 + 0.45 + sideW / 2), u0: -(shopDoorW / 2 + 0.45 + sideW), u1: -(shopDoorW / 2 + 0.45), y0: 0.52, y1: gTop });
        ops.push({ kind: 'shopwin', f: 0, c: 1, u: (shopDoorW / 2 + 0.45 + sideW / 2), u0: (shopDoorW / 2 + 0.45), u1: (shopDoorW / 2 + 0.45 + sideW), y0: 0.52, y1: gTop });
      }
    }
    if (isDoor) ops.push({ kind: 'door', f: 0, c: -2, u: 0, u0: -doorW / 2, u1: doorW / 2, y0: 0.02, y1: 0.02 + doorH });
    return ops;
  }
  RB.layoutOps = layoutOps;

  // 默认房间池（按风格；低层/高层略有差别）
  var DEF_POOL = {
    residential: ['livingSofa', 'bedroom', 'kitchen', 'dining', 'study', 'kidRoom', 'bathroom', 'storage', 'laundry', 'wardrobe', 'elderRoom', 'homeOffice', 'livingTV', 'petRoom', 'teaRoom', 'musicRoom'],
    old: ['livingTV', 'bedroom', 'kitchen', 'storage', 'laundry', 'elderRoom', 'wardrobe', 'dining', 'study'],
    shop: ['livingSofa', 'bedroom', 'kitchen', 'study', 'storage', 'homeOffice', 'dining', 'laundry', 'kidRoom'],
    office: ['officeDesk', 'meeting', 'serverRoom', 'pantry', 'studio', 'officeBoss', 'printRoom', 'restLounge'],
    school: ['classRoom', 'libraryRoom', 'dutyRoom', 'officeDesk', 'musicRoom', 'serverRoom'],
    hospital: ['clinicRoom', 'wardRoom', 'dutyRoom', 'pantry', 'officeDesk'],
    industrial: ['warehouse', 'workshop', 'pantryRoom', 'officeDesk']
  };
  function styleRoomPick(rec, side, f, c, rng) {
    var pool = DEF_POOL[rec.style] || DEF_POOL.residential;
    if (f === 0 && rec.style === 'residential') {
      // 一层靠街：多店面/起居室/储物
      var gpool = ['livingSofa', 'teaRoom', 'storage', 'study', 'dining', 'livingTV'];
      return gpool[Math.floor(rng() * gpool.length)];
    }
    return pool[Math.floor(rng() * pool.length)];
  }
  function pickRoomKey(rec, side, f, c, rng) {
    if (rec.mod) {
      if (typeof rec.mod.roomPick === 'function') {
        try { var k = rec.mod.roomPick(rec, { side: side, floor: f, col: c, rng: rng }); if (k) return k; } catch (e) { }
      }
      if (rec.mod.rooms && rec.mod.rooms.length) return rec.mod.rooms[Math.floor(rng() * rec.mod.rooms.length)];
    }
    return styleRoomPick(rec, side, f, c, rng);
  }

  // ================= 近景立面构建（单栋） =================
  var _curRecH = 0;
  function wallQuad(FS, u0, u1, y0, y1, col) {
    // R50：墙脚 0→0.95m 由地面接触阴影色渐变回墙色；墙顶 0.38m 向压顶色渐变，消除墙/地面与墙/屋顶的生硬切线
    if (y0 < 0.08 && y1 > 0.35) {
      var gh = Math.min(y1, 0.95);
      FS.quadGrad([u0, y0, 0], [u1, y0, 0], [u1, gh, 0], [u0, gh, 0], [0, 0, 1], shade(col, 0.62), col);
      if (y1 > gh + 0.05) FS.quad([[u0, gh, 0], [u1, gh, 0], [u1, y1, 0], [u0, y1, 0]], [0, 0, 1], col);
      return;
    }
    if (_curRecH && y1 > _curRecH - 0.06 && y1 - y0 > 0.5) {
      var tb = Math.max(y0, y1 - 0.38);
      if (tb > y0 + 0.04) FS.quad([[u0, y0, 0], [u1, y0, 0], [u1, tb, 0], [u0, tb, 0]], [0, 0, 1], col);
      FS.quadGrad([u0, tb, 0], [u1, tb, 0], [u1, y1, 0], [u0, y1, 0], [0, 0, 1], col, shade(col, 0.84));
      return;
    }
    FS.quad([[u0, y0, 0], [u1, y0, 0], [u1, y1, 0], [u0, y1, 0]], [0, 0, 1], col);
  }
  function reveal(FS, o, zIn, col) {
    // 洞口内侧四面（墙厚 zIn→0）
    FS.quad([[o.u0, o.y0, zIn], [o.u0, o.y1, zIn], [o.u0, o.y1, 0], [o.u0, o.y0, 0]], [1, 0, 0], col);
    FS.quad([[o.u1, o.y0, 0], [o.u1, o.y1, 0], [o.u1, o.y1, zIn], [o.u1, o.y0, zIn]], [-1, 0, 0], col);
    FS.quad([[o.u0, o.y1, 0], [o.u1, o.y1, 0], [o.u1, o.y1, zIn], [o.u0, o.y1, zIn]], [0, -1, 0], col);
    FS.quad([[o.u0, o.y0, zIn], [o.u1, o.y0, zIn], [o.u1, o.y0, 0], [o.u0, o.y0, 0]], [0, 1, 0], col);
  }

  function buildSideHi(rec, side, ff, pal, wB, rB, gB) {
    var fw = ff.fw, nx = ff.nx, nz = ff.nz, tx = ff.tx, tz = ff.tz;
    var offOut = ff.half + 0.04, offIn = ff.half - 0.18, zIn = offIn - offOut; // -0.22
    var cx = rec.x + nx * offOut, cz = rec.z + nz * offOut;
    var FS = new Sink(wB, cx, 0, cz, [tx, tz], [nx, nz]);
    var GS = new Sink(gB, cx, 0, cz, [tx, tz], [nx, nz]);
    var rng = U.rng(rec.seed * 7 + side.charCodeAt(0) * 131 + 17);
    var floors = rec.floors, fh = rec.h / floors;
    var ops = layoutOps(rec, side, fw, floors, fh, rng);
    var st = STYLE[rec.style] || STYLE.residential;
    var office = rec.style === 'office';
    // ---- 墙板：逐层带按洞口切分 ----
    for (var f = 0; f < floors; f++) {
      var ys = f * fh, ye = (f === floors - 1) ? rec.h : (f + 1) * fh;
      var list = [];
      for (var q = 0; q < ops.length; q++) if (ops[q].f === f) list.push(ops[q]);
      list.sort(function (a, b) { return a.u0 - b.u0; });
      var cur = -fw / 2;
      for (var i = 0; i < list.length; i++) {
        var o = list[i];
        if (o.u0 > cur + 0.002) wallQuad(FS, cur, o.u0, ys, ye, pal.wall);
        if (o.y0 > ys + 0.02) wallQuad(FS, o.u0, o.u1, ys, o.y0, pal.wall);
        if (o.y1 < ye - 0.02) wallQuad(FS, o.u0, o.u1, o.y1, ye, shade(pal.wall, 0.97));
        cur = o.u1;
      }
      if (cur < fw / 2 - 0.002) wallQuad(FS, cur, fw / 2, ys, ye, pal.wall);
    }
    // 楼板压顶小檐（层间线条，仅高亮一档，增加层次）
    if (floors > 1) FS.box(fw, 0.1, 0.1, 0, rec.h - 0.05, 0.06, pal.trim);
    // ---- 逐洞口 ----
    var shopDone = false;
    for (var k = 0; k < ops.length; k++) {
      var op = ops[k];
      var uc = (op.u0 + op.u1) / 2, ow = op.u1 - op.u0, oh = op.y1 - op.y0;
      if (op.kind === 'win') {
        if (_hiRich) { reveal(FS, op, zIn, shade(pal.wall, 0.78)); drawWindowHi(rec, side, op, FS, GS, pal, rB, rng, st, office, offIn, nx, nz, tx, tz, true); }
        else {
          // R45 中距 70–350m 省面数：窗不做 4 边框/窗台/窗梃/窗帘小盒（单块曾 12 万三角 → 现在约 1 万），
          // 只保留一片玻璃 + 窗内缩量小房间，外观仍是完整墙面+玻璃+真实室内。
          GS.quad([[op.u0 + 0.05, op.y0 + 0.05, -0.055], [op.u1 - 0.05, op.y0 + 0.05, -0.055], [op.u1 - 0.05, op.y1 - 0.05, -0.055], [op.u0 + 0.05, op.y1 - 0.05, -0.055]], [0, 0, 1], 0xffffff);
          drawWindowHi(rec, side, op, FS, GS, pal, rB, rng, st, office, offIn, nx, nz, tx, tz, false);
        }
        RB.stats.windows++;
      } else if (op.kind === 'door') {
        reveal(FS, op, zIn, shade(pal.wall, 0.74));
        drawDoorHi(rec, side, op, FS, GS, pal, rB, rng, st, offIn, nx, nz, tx, tz);
        RB.stats.doors++;
      } else if (op.kind === 'shopdoor') {
        reveal(FS, op, zIn, shade(pal.wall, 0.7));
        drawShopDoorHi(FS, GS, op, pal);
      } else if (op.kind === 'shopwin') {
        reveal(FS, op, zIn, shade(pal.wall, 0.78));
        drawShopWinHi(FS, GS, op, pal);
      }
      if ((op.kind === 'shopdoor' || op.kind === 'shopwin') && !shopDone) {
        shopDone = true;
        var cellW = Math.max(3, fw - 0.9), cellH = Math.min(fh - 0.25, 3.95), cellD = 2.7;
        var bp = [rec.x + nx * offIn, 0.02, rec.z + nz * offIn];
        var RS = new Sink(rB, bp[0], bp[1], bp[2], [tx, tz], [-nx, -nz]);
        RS.w = cellW; RS.h = cellH; RS.d = cellD; RS.ctx = { rec: rec, side: side, w: cellW, h: cellH, d: cellD, shop: true };
        var fnS = RB.rooms['shopDisplay'];
        if (fnS) fnS(RS, rng, RS.ctx);
      }
    }
  }

  function drawWindowHi(rec, side, o, FS, GS, pal, rB, rng, st, office, offIn, nx, nz, tx, tz, rich) {
    var uc = (o.u0 + o.u1) / 2, ww = o.u1 - o.u0, wh = o.y1 - o.y0, ym = (o.y0 + o.y1) / 2;
    // lite 分支提前到最前：跳过窗框/窗台/窗梃/窗帘所有小盒，直接落窗内缩量房间
    if (!rich) {
      // R101：用户「房子的窗户框没有渲染」——lite 分支原来把窗框/窗台/窗梃全跳过，
      // 玩家走动时（fastMove=true 不建精装）看到的楼全是「光洞 + 玻璃片」，没有窗框。
      // 补上：4 边外框 + 窗台 + 窗梃（每窗 6 个盒，约 72 三角，代价可以接受）。
      var fcL = pal.frame, frL = office ? 0.07 : 0.09;
      FS.box(frL, wh + frL, 0.26, o.u0 + frL / 2 - 0.01, ym, -0.02, fcL);
      FS.box(frL, wh + frL, 0.26, o.u1 - frL / 2 + 0.01, ym, -0.02, fcL);
      FS.box(ww + frL * 2, frL, 0.26, uc, o.y1 - frL / 2 + 0.01, -0.02, fcL);
      FS.box(ww + frL * 2, frL, 0.26, uc, o.y0 + frL / 2 - 0.01, -0.02, fcL);
      FS.box(ww + 0.34, 0.08, 0.26, uc, o.y0 - 0.04, 0.08, pal.trim);
      if (ww > 1.2) FS.box(0.055, wh - 0.1, 0.08, uc, ym, -0.07, fcL);
      var floorYl = o.y0 - 0.15;
      var bpl = [rec.x + nx * offIn + tx * uc, floorYl, rec.z + nz * offIn + tz * uc];
      var RS = new Sink(rB, bpl[0], bpl[1], bpl[2], [tx, tz], [-nx, -nz]);
      var liteW = ww + 0.14, liteH = wh + 0.38, liteD = 0.86, hwL = liteW / 2;
      var wcList = [0xf1e6d0, 0xe9dfce, 0xdfe7ee, 0xf3ead8, 0xe8d9c6, 0xeddfd5];
      var fcList = [0xb08455, 0x9b744f, 0xc59a6a, 0xa98565];
      var wallC = wcList[Math.floor(rng() * wcList.length)], floorC = fcList[Math.floor(rng() * fcList.length)];
      var hsh = (rec.seed + o.f * 17 + o.c * 5 + side.charCodeAt(0)) % 4;
      // 后墙 + 地板（4 三角）
      RS.quad([-hwL, 0, liteD], [hwL, 0, liteD], [hwL, liteH, liteD], [-hwL, liteH, liteD], [0, 0, -1], wallC);
      RS.quad([-hwL, 0, 0], [hwL, 0, 0], [hwL, 0, liteD], [-hwL, 0, liteD], [0, 1, 0], floorC);
      // 一件家具剪影（只画 1 个盒）
      RS.boxLimit = 1;
      if (hsh === 0) RS.box(liteW * 0.52, Math.min(0.46, liteH * 0.3), 0.5, -liteW * 0.14, Math.min(0.23, liteH * 0.15), liteD * 0.56, [0xd9e4f2, 0xf0d9d2, 0xdfe8d6][rec.seed % 3]);
      else if (hsh === 1) RS.box(liteW * 0.34, liteH * 0.72, 0.36, -liteW * 0.24, liteH * 0.36, liteD - 0.26, 0xd7c4a8);
      else if (hsh === 2) RS.box(liteW * 0.6, Math.min(0.4, liteH * 0.28), 0.46, -liteW * 0.04, Math.min(0.2, liteH * 0.14), liteD * 0.52, [0x9fb7cf, 0xc7b299, 0xb9c9b4][rec.seed % 3]);
      else RS.box(liteW * 0.46, liteH * 0.58, 0.2, 0, liteH * 0.29, liteD - 0.18, 0xb38c62);
      // 墙上挂画（2 三角）
      RS.quad([[hwL * 0.4, liteH * 0.52, liteD - 0.02], [hwL * 0.76, liteH * 0.52, liteD - 0.02], [hwL * 0.76, liteH * 0.84, liteD - 0.02], [hwL * 0.4, liteH * 0.84, liteD - 0.02]], [0, 0, -1], [0xe0b36a, 0x8fb3cf, 0xd08e86][rec.seed % 3]);
      return;
    }
    var fc = pal.frame;
    var fr = office ? 0.07 : 0.09;
    // 外框 4 边
    FS.box(fr, wh + fr, 0.26, o.u0 + fr / 2 - 0.01, ym, -0.02, fc);
    FS.box(fr, wh + fr, 0.26, o.u1 - fr / 2 + 0.01, ym, -0.02, fc);
    FS.box(ww + fr * 2, fr, 0.26, uc, o.y1 - fr / 2 + 0.01, -0.02, fc);
    FS.box(ww + fr * 2, fr, 0.26, uc, o.y0 + fr / 2 - 0.01, -0.02, fc);
    // 窗台（外挑）
    FS.box(ww + 0.34, 0.08, 0.2 + 0.06, uc, o.y0 - 0.04, 0.08, pal.trim);
    // 窗梃
    if (ww > 1.2) FS.box(0.055, wh - 0.1, 0.08, uc, ym, -0.07, fc);
    // 玻璃
    GS.quad([[o.u0 + 0.05, o.y0 + 0.05, -0.055], [o.u1 - 0.05, o.y0 + 0.05, -0.055], [o.u1 - 0.05, o.y1 - 0.05, -0.055], [o.u0 + 0.05, o.y1 - 0.05, -0.055]], [0, 0, 1], 0xffffff);
    // 窗帘（贴在窗内两侧，可选）
    if (rng() < 0.42) {
      var cc = [0xd9a7a0, 0x9fb7cf, 0xd8c48a, 0x9dbfa6, 0xc9b3d6, 0xe8e2d0][Math.floor(rng() * 6)];
      var cw = ww * (0.14 + rng() * 0.1);
      FS.box(cw, wh - 0.08, 0.05, o.u0 + cw / 2 + 0.05, ym, -0.13, cc);
      if (rng() < 0.7) FS.box(cw * 0.9, wh - 0.08, 0.05, o.u1 - cw * 0.45 - 0.05, ym, -0.13, cc);
    }
    // ---- 窗内小房间（凹进楼体）----
    var cellW = ww + 0.55, cellH = wh + 1.25, cellD = 1.35 + rng() * 0.55;
    var floorY = o.y0 - 0.95;
    var bp = [rec.x + nx * offIn + tx * uc, floorY, rec.z + nz * offIn + tz * uc];
    var RS = new Sink(rB, bp[0], bp[1], bp[2], [tx, tz], [-nx, -nz]);
    var key = pickRoomKey(rec, side, o.f, o.c, rng);
    if (!rich) {
      // R45 中距离（约 70–350m）：不做高面数精装房（单块 30-40 万三角会拖垮帧率），
      // 但每扇窗仍是一个有后墙/地板/天花/床或衣柜或沙发的真实小房间缩量版，不再出现黑窗/黄窗贴片。
      var liteW = ww + 0.5, liteH = wh + 0.9, liteD = 1.05;
      RS.w = liteW; RS.h = liteH; RS.d = liteD;
      var wcList = [0xf1e6d0, 0xe9dfce, 0xdfe7ee, 0xf3ead8, 0xe8d9c6, 0xeddfd5];
      var fcList = [0xb08455, 0x9b744f, 0xc59a6a, 0xa98565];
      var wallC = wcList[Math.floor(rng() * wcList.length)], floorC = fcList[Math.floor(rng() * fcList.length)];
      RS.boxLimit = 5;
      RS.cell(wallC, floorC, 0xfbf6ea, { noLamp: true, noSkirt: true });
      var hsh = (rec.seed + o.f * 17 + o.c * 5 + side.charCodeAt(0)) % 4;
      var zBack = liteD - 0.16;
      if (hsh === 0) { // 床 + 床头板
        RS.box(liteW * 0.56, 0.42, 0.72, -liteW * 0.14, 0.21, liteD * 0.5, [0xd9e4f2, 0xf0d9d2, 0xdfe8d6][rec.seed % 3]);
        RS.box(liteW * 0.56, 0.62, 0.07, -liteW * 0.14, 0.31, zBack, 0x9a7a58);
      } else if (hsh === 1) { // 衣柜 + 小桌
        RS.box(liteW * 0.34, liteH * 0.66, 0.42, -liteW * 0.24, liteH * 0.33, zBack, 0xd7c4a8);
        RS.box(liteW * 0.3, 0.05, 0.42, liteW * 0.24, liteH * 0.44, liteD * 0.52, 0xb58c5e);
        RS.box(0.05, liteH * 0.44, 0.05, liteW * 0.24, liteH * 0.22, liteD * 0.52, 0x8d6b45);
      } else if (hsh === 2) { // 沙发 + 茶几
        RS.box(liteW * 0.58, 0.38, 0.5, -liteW * 0.06, 0.19, liteD * 0.45, [0x9fb7cf, 0xc7b299, 0xb9c9b4][rec.seed % 3]);
        RS.box(liteW * 0.58, 0.36, 0.1, -liteW * 0.06, 0.34, liteD * 0.22, [0x8ba6c2, 0xb59f84, 0xa3b79c][rec.seed % 3]);
        RS.box(liteW * 0.32, 0.32, 0.36, liteW * 0.02, 0.16, liteD * 0.7, 0xb58c5e);
      } else { // 书架 + 椅子
        RS.box(liteW * 0.5, liteH * 0.62, 0.24, 0, liteH * 0.31, zBack, 0xb38c62);
        RS.box(liteW * 0.26, 0.42, 0.34, liteW * 0.12, 0.21, liteD * 0.5, 0x7f9eb8);
      }
      // 墙上挂画（纯色小方块）
      RS.box(liteW * 0.24, 0.34, 0.03, liteW * 0.26, liteH * 0.64, zBack, [0xe0b36a, 0x8fb3cf, 0xd08e86][rec.seed % 3]);
      return;
    }
    RS.w = cellW; RS.h = cellH; RS.d = cellD;
    RS.ctx = { rec: rec, side: side, floor: o.f, col: o.c, key: key, w: cellW, h: cellH, d: cellD, winY0: 0.95, winY1: 0.95 + wh };
    RS.boxLimit = (o.y0 > 22 ? 3 : 6) + Math.floor(rng() * 2);
    var fn = RB.rooms[key] || RB.rooms.livingSofa;
    if (fn) fn(RS, rng, RS.ctx); else RS.cell(0xf2ead9, 0xc9a878, 0xf7f5ef);
  }

  function drawDoorHi(rec, side, o, FS, GS, pal, rB, rng, st, offIn, nx, nz, tx, tz) {
    var uc = (o.u0 + o.u1) / 2, dw = o.u1 - o.u0, dh = o.y1 - o.y0, ym = (o.y0 + o.y1) / 2;
    var fc = pal.trim, zIn = -0.22;
    // 门套（外挑 0.06）
    FS.box(0.2, dh + 0.22, 0.34, o.u0 - 0.07, ym + 0.06, 0.05, fc);
    FS.box(0.2, dh + 0.22, 0.34, o.u1 + 0.07, ym + 0.06, 0.05, fc);
    FS.box(dw + 0.44, 0.22, 0.34, uc, o.y1 + 0.12, 0.05, fc);
    // 门槛石
    FS.box(dw + 0.34, 0.07, 0.56, uc, o.y0 + 0.035, 0.14, shade(fc, 0.82));
    // 门扇：从左侧铰链向内半开（真门扇，带门芯板与把手）
    var leafW = dw - 0.1, leafH = dh - 0.06;
    var th = 1.12 + rng() * 0.28;                       // 内开角 ~64°~80°
    var hx = o.u0 + 0.05, hz = zIn + 0.02;
    var dx = Math.cos(th), dz = -Math.sin(th);
    var dcol = pal.door;
    FS.box(leafW, leafH, 0.06, hx + dx * leafW / 2, o.y0 + leafH / 2 + 0.01, hz + dz * leafW / 2, dcol, th);
    FS.box(leafW * 0.56, leafH * 0.34, 0.075, hx + dx * leafW * 0.5, o.y0 + leafH * 0.66, hz + dz * leafW * 0.5, shade(dcol, 1.16), th);
    FS.box(leafW * 0.56, leafH * 0.28, 0.075, hx + dx * leafW * 0.5, o.y0 + leafH * 0.24, hz + dz * leafW * 0.5, shade(dcol, 1.16), th);
    // 把手（两面）
    FS.box(0.06, 0.26, 0.1, hx + dx * leafW * 0.9, o.y0 + 1.02, hz + dz * leafW * 0.9, 0xc9a54a, th);
    // ---- 门后真实门厅（信箱/楼梯/电梯…）----
    var cellW = Math.max(dw + 2.0, 3.2), cellH = Math.min(rec.h / rec.floors - 0.35, 3.7), cellD = 3.5;
    var bp = [rec.x + nx * offIn + tx * uc, 0.02, rec.z + nz * offIn + tz * uc];
    var RS = new Sink(rB, bp[0], bp[1], bp[2], [tx, tz], [-nx, -nz]);
    RS.w = cellW; RS.h = cellH; RS.d = cellD;
    RS.ctx = { rec: rec, side: side, lobby: true, style: rec.style, w: cellW, h: cellH, d: cellD };
    var fnL = RB.rooms['lobby'];
    if (fnL) fnL(RS, rng, RS.ctx); else RS.cell(0xf0eadc, 0xcfcabd, 0xf7f5ef);
  }

  function drawShopDoorHi(FS, GS, o, pal) {
    var uc = (o.u0 + o.u1) / 2, dw = o.u1 - o.u0, dh = o.y1 - o.y0, ym = (o.y0 + o.y1) / 2;
    var metal = 0x2d373d;
    FS.box(0.14, dh + 0.12, 0.3, o.u0 - 0.02, ym + 0.04, 0.03, metal);
    FS.box(0.14, dh + 0.12, 0.3, o.u1 + 0.02, ym + 0.04, 0.03, metal);
    FS.box(dw + 0.3, 0.16, 0.3, uc, o.y1 + 0.06, 0.03, metal);
    FS.box(dw + 0.2, 0.1, 0.26, uc, o.y0 + 0.05, 0.02, metal);
    // 双扇玻璃门：中缝竖框 + 玻璃 + 拉手
    FS.box(0.07, dh - 0.14, 0.1, uc, ym, -0.05, metal);
    GS.quad([[o.u0 + 0.08, o.y0 + 0.12, -0.06], [uc - 0.05, o.y0 + 0.12, -0.06], [uc - 0.05, o.y1 - 0.03, -0.06], [o.u0 + 0.08, o.y1 - 0.03, -0.06]], [0, 0, 1], 0xffffff);
    GS.quad([[uc + 0.05, o.y0 + 0.12, -0.06], [o.u1 - 0.08, o.y0 + 0.12, -0.06], [o.u1 - 0.08, o.y1 - 0.03, -0.06], [uc + 0.05, o.y1 - 0.03, -0.06]], [0, 0, 1], 0xffffff);
    FS.box(0.05, 0.5, 0.07, uc - 0.14, 1.15, -0.02, 0xc9a54a);
    FS.box(0.05, 0.5, 0.07, uc + 0.14, 1.15, -0.02, 0xc9a54a);
  }
  function drawShopWinHi(FS, GS, o, pal) {
    var uc = (o.u0 + o.u1) / 2, ww = o.u1 - o.u0, wh = o.y1 - o.y0, ym = (o.y0 + o.y1) / 2;
    var metal = 0x2d373d;
    // 踢脚板
    FS.box(ww, o.y0 - 0.02, 0.16, uc, (o.y0 + 0.02) / 2, 0.0, shade(pal.wall, 0.62));
    // 上梁
    FS.box(ww + 0.06, 0.14, 0.22, uc, o.y1 + 0.05, 0.02, metal);
    // 竖梃
    var nm = Math.max(1, Math.round(ww / 2.2));
    for (var i = 1; i < nm; i++) FS.box(0.07, wh, 0.14, o.u0 + ww * i / nm, ym, -0.01, metal);
    FS.box(0.08, wh, 0.18, o.u0 + 0.03, ym, 0.0, metal);
    FS.box(0.08, wh, 0.18, o.u1 - 0.03, ym, 0.0, metal);
    GS.quad([[o.u0 + 0.05, o.y0 + 0.02, -0.055], [o.u1 - 0.05, o.y0 + 0.02, -0.055], [o.u1 - 0.05, o.y1 - 0.02, -0.055], [o.u0 + 0.05, o.y1 - 0.02, -0.055]], [0, 0, 1], 0xffffff);
  }

  function buildBuildingHi(rec, wB, rB, gB) {
    if (rec.custom) return;
    var pal = recPal(rec);
    _curRecH = rec.h;
    for (var si = 0; si < 4; si++) {
      var side = SIDES[si];
      buildSideHi(rec, side, faceFrame(rec, side), pal, wB, rB, gB);
    }
    _curRecH = 0;
  }

  // ================= 远景 LOD（素墙盒 + 玻璃色片，无假窗贴图） =================
  var _loMats = {}, matWall, matRoom, matGlass, matLoWin = null, _hiRich = false;
  function loMat(tone) {
    tone = ((tone % 6) + 6) % 6;
    if (!_loMats[tone]) _loMats[tone] = new THREE.MeshStandardMaterial({ map: XF.world.mats.facade('blank', tone, 0), roughness: 0.86, metalness: 0.02 });
    return _loMats[tone];
  }
  function ensureMats() {
    if (matWall) return;
    matWall = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.03 });
    matRoom = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    matGlass = XF.world.glass.mat('pane');
    matLoWin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 });
  }
  function boxGeoWithUV(w, h, d, floors, uw, ud) {
    var g = new THREE.BoxGeometry(w, h, d);
    var uv = g.attributes.uv;
    for (var i = 0; i < uv.count; i++) {
      var face = Math.floor(i / 4), u = uv.getX(i), v = uv.getY(i);
      if (face === 0 || face === 1) uv.setXY(i, u * ud, v * floors);
      else if (face === 4 || face === 5) uv.setXY(i, u * uw, v * floors);
      else uv.setXY(i, 0.002, 0.002);
    }
    return g;
  }

  function buildLo(ck) {
    ensureMats();
    var grp = new THREE.Group(); grp.name = 'rb_lo_' + ck.key;
    var byTone = {};
    var winBuf = new VBuf();
    for (var i = 0; i < ck.recs.length; i++) {
      var rec = ck.recs[i];
      var g = boxGeoWithUV(rec.w, rec.h, rec.d, rec.floors, Math.max(1, Math.round(rec.w / 3.6)), Math.max(1, Math.round(rec.d / 3.6)));
      g.translate(rec.x, rec.h / 2, rec.z);
      (byTone[rec.tone % 6] = byTone[rec.tone % 6] || []).push(g);
      // 玻璃色片（每扇窗 1 块双三角，门 1 块）
      for (var si = 0; si < 4; si++) {
        var side = SIDES[si], ff = faceFrame(rec, side);
        var rng = U.rng(rec.seed * 7 + side.charCodeAt(0) * 131 + 17);
        var fh = rec.h / rec.floors;
        var ops = layoutOps(rec, side, ff.fw, rec.floors, fh, rng);
        var cx = rec.x + ff.nx * (ff.half + 0.035), cz = rec.z + ff.nz * (ff.half + 0.035);
        var WS = new Sink(winBuf, cx, 0, cz, [ff.tx, ff.tz], [ff.nx, ff.nz]);
        for (var k = 0; k < ops.length; k++) {
          var o = ops[k], col;
          if (o.kind === 'win') {
            var hsh = (rec.seed + o.f * 31 + o.c * 7 + si * 13) % 7;
            col = hsh === 0 ? 0xe6cf98 : (hsh === 1 ? 0xbfd6e2 : (hsh < 4 ? 0x4f7591 : 0x35516b));    // 少数亮灯/反光，多数蓝灰玻璃
          } else if (o.kind === 'door') col = shade(recPal(rec).door, 0.9);
          else if (o.kind === 'shopdoor') col = 0x7a5c38;
          else col = 0xf0c97a;                                                      // 店面橱窗暖光
          WS.quad([[o.u0 + 0.05, o.y0 + 0.05, 0], [o.u1 - 0.05, o.y0 + 0.05, 0], [o.u1 - 0.05, o.y1 - 0.05, 0], [o.u0 + 0.05, o.y1 - 0.05, 0]], [0, 0, 1], col);
        }
      }
    }
    for (var t in byTone) {
      var mesh = new THREE.Mesh(U.mergeGeoms(byTone[t]), loMat(+t));
      mesh.castShadow = true; mesh.receiveShadow = true;
      grp.add(mesh);
      for (var d = 0; d < byTone[t].length; d++) byTone[t][d].dispose();
    }
    if (winBuf.p.length) {
      var wm = new THREE.Mesh(winBuf.geo(), matLoWin);
      wm.castShadow = false; wm.receiveShadow = false;
      grp.add(wm);
    }
    RB.scene.add(grp);
    ck.lo = grp;
    RB.stats.lo++;
  }

  // ================= 分块 LOD 管理 =================
  // R45 分档：0–350m 正常画质（近处 < ROOM_R 为精装窗内房间，70–350m 用缩量真实小房间）；350m 外交给遥远地平线纯色 LOD
  var CK = 76, HI_R = 350, DROP_R = 392, ROOM_R = 72;
  var _rebuildCount = 0;
  // R72：核显 / 云主机 / 手机 / 低画质收紧高模与精装房半径（350m→210m、72m→42m），
  // 远景交给低模与地平线 LOD，实景楼宇三角形负载直接砍半以上，近处观感不变。
  function radiiFor() {
    var E = XF.engine, pr = (E && E.profile) || {}, q = E && E.quality;
    if (pr.weak || pr.mobile || pr.software || q === 'low' || q === 'potato') return { hi: 210, drop: 248, room: 42 };
    return { hi: 350, drop: 392, room: 72 };
  }

  var _vbPool = [null, null, null];
  // R74 性能：分帧建块。rich（精装房）整块一次建模实测 loop 51~86ms + 成网格 15~22ms = 单次冻帧 70~110ms（造 30~76 万三角）。
  // 改为按楼栋分帧推进：每次调用最多花 budgetMs（至少完成 1 栋），进度挂在 ck._bld 上，整块建完才一次性成网格并切换 low→hi。
  // 建块期间旧高模（或 low 模）照常显示，没有空档；一帧只承担 1 栋楼的建模（约 3~10ms），不再整块冻帧。
  function buildHiStep(ck, rich, budgetMs) {
    var want = !!rich;
    if (ck.hiBuilt && ck.hiRich === want && !ck._bld) return true;
    var job = ck._bld;
    if (!job || job.rich !== want) {
      ensureMats();
      // R74：建块缓冲全局复用（同一时刻只有一个建块任务）——每次新建 3 个 65536 浮点 VBuf 是 2.4MB 垃圾，
      // 走一圈建几十块会触发 V8 大 GC 停顿（实测单帧 150~160ms）。复用后稳态零分配（成网格那次 copy 除外）。
      var wB0 = _vbPool[0] || (_vbPool[0] = new VBuf(65536)); wB0.reset();
      var rB0 = _vbPool[1] || (_vbPool[1] = new VBuf(65536)); rB0.reset();
      var gB0 = _vbPool[2] || (_vbPool[2] = new VBuf(4096)); gB0.reset();
      job = ck._bld = { rich: want, i: 0, wB: wB0, rB: rB0, gB: gB0, loopMs: 0, steps: 0 };
    }
    _hiRich = want;
    var t0 = performance.now();
    var bad = null;
    while (job.i < ck.recs.length) {
      var _rec = ck.recs[job.i], _bt = performance.now();
      try { buildBuildingHi(_rec, job.wB, job.rB, job.gB); } catch (eB) { bad = eB; break; }
      job.i++;
      var _bd = performance.now() - _bt;
      if (_bd > (job.maxB || 0)) { job.maxB = _bd; job.maxRec = { style: _rec.style, w: Math.round(_rec.w || 0), d: Math.round(_rec.d || 0), h: Math.round(_rec.h || 0), fl: _rec.floors, mod: _rec.modId || '', custom: !!_rec.custom, seed: _rec.seed }; }
      if (performance.now() - t0 >= budgetMs) break;
    }
    _hiRich = false;
    job.loopMs += performance.now() - t0; job.steps++;
    if (bad) {
      ck._bld = null; ck.hiFail = true;
      try { console.warn('[realbld] chunk build failed', ck.key, bad && bad.message); } catch (e2) { }
      return true;
    }
    if (job.i < ck.recs.length) return false;      // 余下几栋下一帧继续
    var t1 = performance.now();
    var wB = job.wB, rB = job.rB, gB = job.gB, loopMs = job.loopMs, steps = job.steps;
    var wN = wB.triCount(), rN = rB.triCount(), gN = gB.triCount(), maxB = job.maxB || 0, maxRec = job.maxRec || null;
    // 整块建完：换下旧高模（若有），挂新网格（geo() 会把 VBuf 重置并交还池，三角数先记下来）
    ck._bld = null;
    if (ck.hiBuilt) disposeHi(ck);
    var grp = new THREE.Group(); grp.name = 'rb_hi_' + ck.key;
    if (wN > 0) { var wm = new THREE.Mesh(wB.geo(), matWall); wm.castShadow = true; wm.receiveShadow = true; wm.name = 'wall'; grp.add(wm); }
    if (rN > 0) { var rm = new THREE.Mesh(rB.geo(), matRoom); rm.name = 'room'; rm.castShadow = false; rm.receiveShadow = false; grp.add(rm); ck.room = rm; }
    if (gN > 0) { var gm = new THREE.Mesh(gB.geo(), matGlass); gm.name = 'glass'; gm.castShadow = false; gm.renderOrder = 3; grp.add(gm); }
    RB.scene.add(grp);
    ck.hi = grp; ck.hiBuilt = true; ck.hiRich = want; ck.hiFail = false;
    if (ck.lo) ck.lo.visible = false;
    RB.stats.hiBuilt++; _rebuildCount++;
    RB.prof = { key: ck.key, n: ck.recs.length, rich: want, wTri: wN, rTri: rN, gTri: gN, loop: Math.round(loopMs), mesh: Math.round(performance.now() - t1), steps: steps, maxB: Math.round(maxB), maxRec: maxRec };
    return true;
  }
  function disposeHi(ck) {
    ck._bld = null;
    if (RB._job && RB._job.ck === ck) RB._job = null;
    if (!ck.hiBuilt) return;
    if (ck.hi) {
      ck.hi.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
      RB.scene.remove(ck.hi);
    }
    ck.hi = null; ck.room = null; ck.hiBuilt = false; ck.hiRich = false;
    if (ck.lo) ck.lo.visible = true;
  }

  var _rbLastPx = 1e9, _rbLastPz = 1e9, _rbLastT = 0;
  var _RB_FRAME_BUDGET = 6.0;   // 每帧建块总预算（ms）。稳态只建 1 块（3~6ms）；开局一次补建几十块时也封顶在这个量级
  RB.update = function (dt) {
    var cam = XF.engine && XF.engine.camera;
    if (!cam || !RB.chunkList.length) return;
    var tStart = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    // R74：进行中的分帧建块每帧推进一小步（≤2.5ms，至少 1 栋楼），整块建完才切 low→hi
    if (RB._job) {
      var jb = RB._job;
      try { if (buildHiStep(jb.ck, jb.rich, 2.5)) RB._job = null; }
      catch (eJ) { try { console.warn('[realbld] chunk build failed', jb.ck.key, eJ && eJ.message); } catch (e2) { } jb.ck._bld = null; jb.ck.hiFail = true; RB._job = null; }
    }
    var px = cam.position.x, pz = cam.position.z;
    // R74：移动中（步行以上 / 坐车 / 传送）先建简版高模，精装房等停下来再补——
    // 原来每进一个 76m 块就重建一次精装房（整块 70~110ms），是走路/坐车顿挫的主因。
    var moved = Math.abs(px - _rbLastPx) + Math.abs(pz - _rbLastPz);
    var elap = Math.max(0.004, (tStart - _rbLastT) / 1000);
    var fastMove = (moved / elap) > 2.4;
    _rbLastPx = px; _rbLastPz = pz; _rbLastT = tStart;
    // 扫描 674 块只做距离计算（~0.03ms），每帧扫一次即可：建完一块下一帧立刻接最近的下一个，
    // 不再按 0.14s 节流（否则开局补建 250 块高低模要等几十秒）
    // R34b：低模距离剔除——676 块 × 3985 个 mesh 常驻是家里 6fps 的主因。
    // 高模建好后 ck.lo 已隐藏；没建高模的远处低模也不用画（视距外）。留出 1.25 倍余量防转身露空。
    var LO_R = (XF.horizon && XF.horizon.near > 0) ? (XF.horizon.near + 12) : (Math.min(420, (XF.engine && XF.engine.settings && XF.engine.settings.viewDist) || 420) * 0.95);
    var RD = radiiFor(), HI_R2 = RD.hi * RD.hi, DROP_R2 = RD.drop * RD.drop, ROOM_R2 = RD.room * RD.room;
    var LO_R2 = LO_R * LO_R;
    var ROOM_IN2 = (RD.room - 4) * (RD.room - 4), ROOM_OUT2 = (RD.room + 16) * (RD.room + 16);
    var best = null, bestD = 1e18, bestReb = null, bestRebD = 1e18;
    for (var i = 0; i < RB.chunkList.length; i++) {
      var ck = RB.chunkList[i];
      var dx = Math.max(0, Math.abs(px - ck.x) - ck.hw), dz = Math.max(0, Math.abs(pz - ck.z) - ck.hd);
      var d = dx * dx + dz * dz;
      var wantRich = d < ROOM_R2 && !fastMove;
      // 近处/高模已建的低模交给 hi/lo 自己的可见性；只切远处低模
      if (ck.lo && !ck.hiBuilt) {
        var vis = d < LO_R2;
        if (ck.lo.visible !== vis) ck.lo.visible = vis;
      }
      if (d < HI_R2) {
        if (!ck.hiBuilt && !ck._bld && !ck.hiFail) {
          if (d < bestD) { bestD = d; best = { ck: ck, rich: wantRich }; }
        } else if (!ck._bld && ck.hiRich !== wantRich && ((wantRich && d < ROOM_IN2) || (!wantRich && d > ROOM_OUT2))) {
          // 进/出精装房半径：重建该块（带滞回，避免边界反复重建）
          if (d < bestRebD) { bestRebD = d; bestReb = { ck: ck, rich: wantRich }; }
        }
      }
      else if (d > DROP_R2) {
        if (ck._bld) { ck._bld = null; if (RB._job && RB._job.ck === ck) RB._job = null; }
        else if (ck.hiBuilt) disposeHi(ck);
        else if (ck.hiFail) ck.hiFail = false;
      }
    }
    // 没有进行中的任务就接下一块：未建块优先（最近的），其次精装/简装切换重建。
    // 每帧总预算 6ms：轻块（非精装，2 帧建完）可以连续接；重块（精装，一栋就 5~14ms）一帧只推进一栋。
    var guard = 0;
    while (!RB._job && guard++ < 3 && (typeof performance !== 'undefined' ? performance.now() : Date.now()) - tStart < _RB_FRAME_BUDGET - 2.5) {
      var next = best || bestReb;
      if (!next) break;
      if (next === best) best = null; else bestReb = null;
      RB._job = { ck: next.ck, rich: next.rich };
      try { if (buildHiStep(next.ck, next.rich, 2.5)) RB._job = null; }
      catch (eS) {
        try { console.warn('[realbld] chunk build failed', next.ck.key, eS && eS.message); } catch (e2) { }
        next.ck._bld = null; next.ck.hiFail = true; RB._job = null;
      }
      if (RB._job) break;   // 这帧已经用掉时间片，余下留到下帧
    }
  };

  // ================= 模块注册与匹配 =================
  RB.register = function (mod) { if (mod) RB.mods.push(mod); };
  RB.room = function (key, fn) { if (key && typeof fn === 'function') RB.rooms[key] = fn; };

  function applyMods() {
    var recs = RB.recs, matched = 0, missed = [];
    for (var m = 0; m < RB.mods.length; m++) {
      var mod = RB.mods[m]; if (!mod || !mod.buildings) continue;
      for (var b = 0; b < mod.buildings.length; b++) {
        var bd = mod.buildings[b];
        var best = null, bd2 = 9e9;
        for (var i = 0; i < recs.length; i++) {
          var r = recs[i];
          var dx = r.x - bd.x, dz = r.z - bd.z, d2 = dx * dx + dz * dz;
          if (d2 < bd2) { bd2 = d2; best = r; }
        }
        if (best && bd2 <= 9) { best.mod = bd; best.modId = mod.id || ('m' + m); matched++; }
        else missed.push((mod.id || '?') + ':' + bd.x + ',' + bd.z + '(' + (bd.name || '') + ') d=' + Math.sqrt(bd2).toFixed(1));
      }
    }
    RB.matched = matched; RB.missed = missed;
    if (missed.length) console.warn('[realbld] 未匹配到楼栋的模块条目:', missed.slice(0, 20));
  }

  // ================= 收尾：C.init 末尾调用 =================
  RB.finish = function (scene, C) {
    RB.scene = scene; RB.C = C;
    RB.recs = C.blds || [];
    applyMods();
    RB.chunks = {}; RB.chunkList = [];
    for (var i = 0; i < RB.recs.length; i++) {
      var rec = RB.recs[i];
      if (rec.style === 'blank') { rec.custom = true; continue; }   // MainAgent 范例等自建真实立面：不重复生成
      if (rec.id === 'b1922' || rec.id === 'b1924') { rec.custom = true; rec._r23Cleared = true; continue; } // R23：B 馆占位清场（mall2.js 建 B 馆，碰撞也由它清）
      var kx = Math.floor(rec.x / CK), kz = Math.floor(rec.z / CK), key = kx + '_' + kz;
      var ck = RB.chunks[key];
      if (!ck) { ck = RB.chunks[key] = { key: key, x: (kx + 0.5) * CK, z: (kz + 0.5) * CK, hw: CK / 2, hd: CK / 2, recs: [], lo: null, hi: null, hiBuilt: false }; RB.chunkList.push(ck); }
      ck.recs.push(rec);
    }
    for (var j = 0; j < RB.chunkList.length; j++) buildLo(RB.chunkList[j]);
    RB.ready = true;
    if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { RB.update(dt); });
  };

  // ================= 可进入的楼内（挂到 XF.world.interiors） =================
  var _I = XF.world.interiors;
  function bldStyleName(style) {
    return { residential: '居民楼', shop: '商住楼', old: '老楼', office: '写字楼', school: '教学楼', hospital: '医疗楼', industrial: '厂房仓库' }[style] || '大楼';
  }
  RB.bldName = function (rec) {
    if (rec.mod && rec.mod.name) return rec.mod.name;
    return bldStyleName(rec.style);
  };
  RB.defaultSpec = null;  // realbld_int.js 注入：function(rec) -> spec

  function rbEnsureBuilt(def) {
    if (def._rbBuilt || !_I || !_I.root) return;
    var g = new THREE.Group(); g.name = 'interior_' + def.id;
    g.position.set(def.origin.x, 0, def.origin.z);
    _I.root.add(g); def.group = g;
    var api = RB.makeApi ? RB.makeApi(g, def.origin, def) : null;
    if (api && def._spec && def._spec.build) def._spec.build(def._spec, api);
    if (api && api.spots && api.spots.length) def.spots = api.spots;
    def.spots.forEach(function (s) {
      if (XF.game && XF.game.registerInteractable) XF.game.registerInteractable(Object.assign({ interior: def.id }, s));
    });
    def._rbBuilt = true;
  }

  RB.enter = function (recIdx) {
    if (!_I) return false;
    var rec = RB.recs[recIdx]; if (!rec) return false;
    var defId = 'rb_' + rec.id;
    var def = _I.list[defId];
    if (!def) {
      var idx = RB.entered++;
      var origin = { x: 15000 + (idx % 48) * 130, z: 15000 + Math.floor(idx / 48) * 130 };
      var spec = (rec.mod && rec.mod.interior) || (RB.defaultSpec ? RB.defaultSpec(rec) : null);
      if (!spec) return false;
      def = {
        id: defId, name: spec.name || RB.bldName(rec), origin: origin,
        entry: spec.entry || { x: 0, z: 2.4, y: 0.1, ry: Math.PI },
        spots: [], _rbLazy: true, _spec: spec, build: function () { }
      };
      _I.list[defId] = def;
    }
    var di = doorInfo(rec);
    var gy = 0.2;
    try { gy = (XF.world.city && XF.world.city.groundHeight) ? XF.world.city.groundHeight(di.x, di.z) + 0.08 : 0.2; } catch (e) { }
    def.exitPos = { x: di.x, z: di.z, y: gy, ry: di.ry };
    rbEnsureBuilt(def);
    return _I.enter(defId);
  };

  // 拦截 I.buildAll / I.enter（interiors.js 先于本文件加载）
  if (_I) {
    var origBuildAll = _I.buildAll;
    _I.buildAll = function (scene) {
      origBuildAll.call(_I, scene);
      try { RB.afterInteriors(scene); } catch (e) { console.error('[realbld] afterInteriors failed', e); }
    };
    var origEnter = _I.enter;
    _I.enter = function (id, spotId) {
      var def = _I.list[id];
      if (def && def._rbLazy && !def._rbBuilt) {
        try { rbEnsureBuilt(def); } catch (e) { console.error('[realbld] 构建楼内失败', id, e); }
      }
      return origEnter.call(_I, id, spotId);
    };
  }

  RB.afterInteriors = function (scene) {
    if (!XF.game || !XF.game.registerInteractable) return;
    var n = 0;
    for (var i = 0; i < RB.recs.length; i++) {
      var rec = RB.recs[i];
      if (rec.custom) continue;
      var hasModInterior = !!(rec.mod && rec.mod.interior);
      if (rec.shop && !hasModInterior) continue;        // 店铺保留既有 enterGenericShop 交互（story_runner 注册）
      if (!rec.shop && !rec.hasDoor) continue;
      var di = doorInfo(rec);
      var nm = hasModInterior ? (rec.mod.interior.name || rec.mod.name || RB.bldName(rec)) : RB.bldName(rec);
      (function (rc, d, label) {
        XF.game.registerInteractable({ id: 'bld_' + rc.id, x: d.x, z: d.z, r: 3.4, label: '进入 · ' + label, action: function () { RB.enter(rc.idx); } });
      })(rec, di, nm);
      n++;
    }
    RB.interactables = n;
  };

  // 调试/验证辅助：返回某栋楼当前 LOD 状态
  RB.debugInfo = function (x, z, r) {
    r = r || 30; var out = { hi: 0, lo: 0, recs: [] };
    RB.chunkList.forEach(function (ck) {
      if (ck.hiBuilt) out.hi++; else out.lo++;
    });
    RB.recs.forEach(function (rec) {
      if (Math.abs(rec.x - x) < r && Math.abs(rec.z - z) < r) out.recs.push({ idx: rec.idx, id: rec.id, x: rec.x, z: rec.z, w: rec.w, d: rec.d, h: rec.h, style: rec.style, shop: rec.shop, shopName: rec.shopName, mod: rec.mod ? rec.mod.name : null, hi: (RB.chunks[Math.floor(rec.x / CK) + '_' + Math.floor(rec.z / CK)] || {}).hiBuilt });
    });
    return out;
  };
})();
