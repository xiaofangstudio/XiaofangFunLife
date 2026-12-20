/* 小方趣生活 · 写实材质包（一）：程序化 PBR 风格细节贴图库
 * 全部由 Canvas 2D 在运行时逐像素绘制（零外部素材），每张都可无缝平铺；
 * 贴图是「灰度高度/明度细节」：均值 0.5，材质着色器里用 (tex/0.5) 乘以原底色，
 * 所以不会覆盖各地块的配色，只负责在近处补上砖缝、木纹、瓦片、抹灰颗粒、金属拉丝等真实细节。
 * 由 realism_mat.js 统一挂到场景材质上（世界空间三平面采样，无需每个网格自带 UV）。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var RT = { tex: {}, size: {} };
  XF.realismTex = RT;
  if (!XF.util || !THREE) return;

  // ---------- 周期值噪声（可无缝平铺） ----------
  function ih(x, y, px, py, seed) {
    x = ((x % px) + px) % px; y = ((y % py) + py) % py;
    var n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177); n = n ^ (n >>> 16);
    return (n >>> 0) / 4294967296;
  }
  function pn(x, y, px, py, seed) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = ih(xi, yi, px, py, seed), b = ih(xi + 1, yi, px, py, seed);
    var c = ih(xi, yi + 1, px, py, seed), d = ih(xi + 1, yi + 1, px, py, seed);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function pfbm(x, y, px, py, seed, oct) {
    var s = 0, a = 0.5, n = 0, f = 1;
    for (var i = 0; i < (oct || 4); i++) { s += a * pn(x * f, y * f, px * f, py * f, seed + i * 31); n += a; a *= 0.5; f *= 2; }
    return s / n;
  }
  var cl = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var sm = function (a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  function paint(size, fn) {
    var c = document.createElement('canvas'); c.width = size; c.height = size;
    var ctx = c.getContext('2d'), img = ctx.createImageData(size, size), d = img.data, k = 0;
    for (var j = 0; j < size; j++) {
      var v = (j + 0.5) / size;
      for (var i = 0; i < size; i++) {
        var u = (i + 0.5) / size;
        var g = fn(u, v);            // 灰度 0..1
        var val = Math.round(cl(g, 0, 1) * 255);
        d[k++] = val; d[k++] = val; d[k++] = val; d[k++] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  var GEN = {
    // 1) 红砖/混凝土砖墙：错缝砌法 + 砖面颗粒 + 倒角阴影 + 砂浆缝
    brick: function (u, v) {
      var rows = 16, cols = 8;
      var row = Math.floor(v * rows), off = (row & 1) ? 0.5 : 0;
      var bx = u * cols + off, col = Math.floor(bx) % cols, fx = bx - Math.floor(bx), fy = v * rows - row;
      var id = ih(col, row, cols, rows, 3), id2 = ih(col, row, cols, rows, 97);
      var ex = Math.min(fx, 1 - fx) * (512 / cols), ey = Math.min(fy, 1 - fy) * (512 / rows); // 到砖边的像素距离
      var md = Math.min(ex, ey), mw = 2.8;
      var mortar = 1 - sm(mw * 0.35, mw, md);          // 1 = 砂浆缝，0 = 砖面
      var g = pfbm(u * 4, v * 4, 4, 4, 11, 3);         // 大尺度
      var grain = pfbm(u * 32, v * 32, 32, 32, 23, 2);
      var base = 0.42 + (id - 0.5) * 0.20 + (g - 0.5) * 0.14 + (grain - 0.5) * 0.09;
      if (id2 > 0.84) base -= 0.09;                    // 少量过火深色砖
      base *= 0.86 + 0.14 * sm(0, 5, md);              // 砖面倒角
      var mg = 0.60 + (pfbm(u * 24, v * 24, 24, 24, 51, 2) - 0.5) * 0.16;
      return mix(base, mg, mortar);
    },
    // 2) 石砌墙（方整石/毛面石）：错缝 + 凿痕 + 深色石缝
    stone: function (u, v) {
      var rows = 6, cols = 4;
      var row = Math.floor(v * rows), rv = v * rows - row;
      var off = ih(row, 7, rows, 9, 5);
      var bx = u * cols + off, col = Math.floor(bx), fx = bx - col;
      var id = ih(((col % cols) + cols) % cols, row, cols, rows, 17);
      var wx = (512 / cols), hy = (512 / rows);
      var de = Math.min(fx, 1 - fx) * wx, de2 = Math.min(rv, 1 - rv) * hy;
      var joint = sm(2.2, 4.8, Math.min(de, de2));
      var n1 = pfbm(u * 6, v * 6, 6, 6, 31, 4);
      var chisel = pfbm(u * 20, v * 20, 20, 20, 43, 3);
      var base = 0.47 + (id - 0.5) * 0.16 + (n1 - 0.5) * 0.22 + (chisel - 0.5) * 0.12;
      base *= 0.9 + 0.1 * sm(0, 7, Math.min(de, de2));
      var jm = 0.30 + (pfbm(u * 16, v * 16, 16, 16, 61, 2) - 0.5) * 0.08;
      return mix(jm, base, joint);
    },
    // 3) 屋面瓦：一排排搭接的筒瓦/板瓦，行间带阴影，瓦片错缝
    rooftile: function (u, v) {
      var rows = 10, cols = 8;
      var row = Math.floor(v * rows), rv = v * rows - row;
      var off = (row & 1) ? 0.5 : 0;
      var bx = u * cols + off, col = Math.floor(bx) % cols, fx = bx - Math.floor(bx);
      var id = ih(col, row, cols, rows, 7);
      // 每片瓦:上缘亮(受光),下缘暗(搭接阴影)
      var shade = 0.74 + 0.26 * sm(0.0, 0.72, rv) - 0.22 * sm(0.72, 1.0, rv);
      var arch = Math.cos((fx - 0.5) * Math.PI) * 0.5 + 0.5;       // 中间略鼓
      var seam = sm(0.02, 0.07, Math.min(fx, 1 - fx));
      var grain = pfbm(u * 24, v * 24, 24, 24, 19, 2);
      var g = (0.44 + (id - 0.5) * 0.16) * shade * (0.86 + 0.14 * arch) * (0.72 + 0.28 * seam) + (grain - 0.5) * 0.08;
      // 行底阴影缝
      g *= 0.80 + 0.20 * sm(0.0, 0.10, rv);
      return g;
    },
    // 4) 木材（竖向木板）：板缝 + 年轮木纹 + 节疤
    wood: function (u, v) {
      var planks = 6;
      var bx = u * planks, pi = Math.floor(bx), fx = bx - pi;
      var id = ih(pi, 0, planks, 4, 13);
      var seam = sm(0.015, 0.05, Math.min(fx, 1 - fx)) * sm(0.0, 0.015, Math.min(fx, 1 - fx) + 0.0);
      seam = sm(0.01, 0.045, Math.min(fx, 1 - fx));
      // 木纹：沿 v 拉长的波状条纹
      var warp = pfbm(u * 8, v * 2, 8, 2, 29, 2) * 0.9;
      var rings = Math.sin((fx * 7.0 + warp * 5.0 + id * 9.0) * Math.PI * 2) * 0.5 + 0.5;
      var fine = pfbm(u * 48, v * 6, 48, 6, 37, 2);
      var streak = pfbm(u * 24, v * 3, 24, 3, 71, 2);
      var g = 0.44 + (id - 0.5) * 0.10 + (rings - 0.5) * 0.13 + (fine - 0.5) * 0.10 + (streak - 0.5) * 0.12;
      // 节疤
      var kx = ih(pi, 3, planks, 5, 5) * 0.6 + 0.2, ky = ih(pi, 4, planks, 5, 9);
      var kd = Math.sqrt(Math.pow((fx - kx) * 3.0, 2) + Math.pow(((v - ky + 0.5) % 1) - 0.5, 2) * 9.0);
      g -= sm(0.07, 0.0, kd) * 0.16 * (id > 0.45 ? 1 : 0.3);
      return mix(0.20, g, seam);
    },
    // 5) 抹灰/涂料墙面：细腻灰泥颗粒 + 抹刀痕 + 淡淡水渍
    plaster: function (u, v) {
      var n1 = pfbm(u * 4, v * 4, 4, 4, 101, 4);
      var n2 = pfbm(u * 32, v * 32, 32, 32, 113, 2);
      // 抹刀痕：斜向拉长噪声
      var t = pfbm((u * 3 + v * 1.2), v * 12, 3, 12, 127, 2);
      // 雨水流痕/水渍：竖向拉长的低频斑
      var stain = pfbm(u * 6, v * 2, 6, 2, 131, 3);
      // 局部起皮/修补块
      var patch = pfbm(u * 3, v * 3, 3, 3, 137, 2);
      var g = 0.5 + (n1 - 0.5) * 0.26 + (n2 - 0.5) * 0.11 + (t - 0.5) * 0.16 + (stain - 0.5) * 0.22;
      g -= sm(0.58, 0.70, patch) * 0.15;               // 零星暗色修补/剥落块
      // 细小白噪点
      g += (ih(Math.floor(u * 512), Math.floor(v * 512), 512, 512, 151) - 0.5) * 0.05;
      return g;
    },
    // 6) 混凝土：模板缝 + 气孔 + 色差
    concrete: function (u, v) {
      var n1 = pfbm(u * 4, v * 4, 4, 4, 201, 4);
      var n2 = pfbm(u * 16, v * 16, 16, 16, 211, 3);
      var g = 0.5 + (n1 - 0.5) * 0.22 + (n2 - 0.5) * 0.15;
      // 雨水垂流痕
      g -= sm(0.55, 0.72, pfbm(u * 8, v * 2, 8, 2, 217, 2)) * 0.10;
      // 模板接缝（每半张贴图一条横缝）
      var sd = Math.min(Math.abs(v - 0.5), Math.abs(v - 0.0), Math.abs(v - 1.0), Math.abs(u - 0.5), Math.abs(u)) * 256;
      g *= 1 - 0.16 * sm(4.0, 0.0, sd);
      // 气孔
      var px = Math.floor(u * 128), py = Math.floor(v * 128);
      if (ih(px, py, 128, 128, 223) > 0.975) g -= 0.12;
      return g;
    },
    // 7) 广场砖/地砖：方砖 + 细缝 + 颗粒
    paving: function (u, v) {
      var n = 8, bx = u * n, by = v * n, ix = Math.floor(bx), iy = Math.floor(by), fx = bx - ix, fy = by - iy;
      var id = ih(ix, iy, n, n, 301), id2 = ih(ix, iy, n, n, 307);
      var de = Math.min(fx, 1 - fx) * (512 / n), de2 = Math.min(fy, 1 - fy) * (512 / n);
      var joint = sm(1.2, 3.0, Math.min(de, de2));
      var grain = pfbm(u * 24, v * 24, 24, 24, 311, 3);
      var g = 0.48 + (id - 0.5) * 0.14 + ((id2 > 0.9 ? -0.07 : 0)) + (grain - 0.5) * 0.12;
      g *= 0.94 + 0.06 * sm(0, 6, Math.min(de, de2));
      return mix(0.30, g, joint);
    },
    // 8) 金属板：拉丝纹 + 板缝 + 铆钉
    metal: function (u, v) {
      var streak = pfbm(u * 3, v * 96, 3, 96, 401, 2);
      var streak2 = pfbm(u * 6, v * 192, 6, 192, 409, 2);
      var n1 = pfbm(u * 4, v * 4, 4, 4, 419, 2);
      var g = 0.5 + (streak - 0.5) * 0.14 + (streak2 - 0.5) * 0.08 + (n1 - 0.5) * 0.07;
      // 板缝（每半张一条）
      var su = Math.abs(((u * 2) % 1) - 0.5), sv = Math.abs(((v * 2) % 1) - 0.5);
      var seam = Math.min(Math.abs(u - 0.0), Math.abs(u - 0.5), Math.abs(u - 1.0)) * 512;
      g -= sm(2.4, 0.0, Math.min(Math.abs(u - 0.5) * 512, Math.abs(u - 0.0) * 512, Math.abs(u - 1.0) * 512)) * 0.14;
      g -= sm(2.4, 0.0, Math.min(Math.abs(v - 0.5) * 512, Math.abs(v - 0.0) * 512, Math.abs(v - 1.0) * 512)) * 0.10;
      // 铆钉（缝旁的点）
      var rx1 = ((u * 8) % 1) - 0.5, ry1 = ((v * 8) % 1) - 0.5, rd = Math.sqrt(rx1 * rx1 + ry1 * ry1);
      g += sm(0.16, 0.05, rd) * 0.08;
      return g;
    },
    // 9) 草地/苔地
    grass: function (u, v) {
      var n1 = pfbm(u * 4, v * 4, 4, 4, 501, 3);
      var blades = pfbm(u * 96, v * 24, 96, 24, 509, 2);
      var blades2 = pfbm(u * 24, v * 96, 24, 96, 521, 2);
      var g = 0.46 + (n1 - 0.5) * 0.22 + (blades - 0.5) * 0.22 + (blades2 - 0.5) * 0.14;
      g += (ih(Math.floor(u * 512), Math.floor(v * 512), 512, 512, 531) - 0.5) * 0.07;
      return g;
    },
    // 10) 树冠/灌木叶片：深色缝隙里一簇簇亮叶
    foliage: function (u, v) {
      var n1 = pfbm(u * 4, v * 4, 4, 4, 601, 3);
      var n2 = pfbm(u * 12, v * 12, 12, 12, 607, 3);
      var leaf = pfbm(u * 28, v * 28, 28, 28, 613, 2);
      var g = 0.30 + n1 * 0.16 + (n2 > 0.5 ? 0.20 : 0.04) + (leaf - 0.5) * 0.20;
      return g;
    },
    // 11) 沙地：细颗粒 + 浅波纹
    sand: function (u, v) {
      var rip = Math.sin((v * 6 + pfbm(u * 4, v * 4, 4, 4, 701, 2) * 1.2) * Math.PI * 2) * 0.5 + 0.5;
      var gr = pfbm(u * 64, v * 64, 64, 64, 709, 2);
      var n1 = pfbm(u * 6, v * 6, 6, 6, 719, 2);
      return 0.5 + (rip - 0.5) * 0.09 + (gr - 0.5) * 0.10 + (n1 - 0.5) * 0.08;
    },
    // 12) 岩石：脊状噪声裂纹
    rock: function (u, v) {
      var a = pfbm(u * 4, v * 4, 4, 4, 801, 4);
      var b = pfbm(u * 8, v * 8, 8, 8, 809, 3);
      var ridge = 1 - Math.abs(b * 2 - 1);
      var c = pfbm(u * 20, v * 20, 20, 20, 811, 2);
      return 0.44 + (a - 0.5) * 0.22 + (ridge - 0.6) * 0.20 + (c - 0.5) * 0.10;
    },
    // 13) 织物/布篷：经纬编织
    fabric: function (u, v) {
      var w1 = Math.sin(u * Math.PI * 2 * 32) * Math.sin(v * Math.PI * 2 * 32);
      var w2 = Math.sin((u + v) * Math.PI * 2 * 16) * 0.5;
      var n1 = pfbm(u * 8, v * 8, 8, 8, 901, 2);
      return 0.5 + w1 * 0.06 + w2 * 0.04 + (n1 - 0.5) * 0.08;
    },
    // 14) 沥青路面
    asphalt: function (u, v) {
      var n1 = pfbm(u * 6, v * 6, 6, 6, 1001, 3);
      var grain = pfbm(u * 64, v * 64, 64, 64, 1009, 2);
      var px = Math.floor(u * 256), py = Math.floor(v * 256);
      var agg = ih(px, py, 256, 256, 1013);
      return 0.44 + (n1 - 0.5) * 0.12 + (grain - 0.5) * 0.14 + (agg > 0.86 ? 0.12 : (agg < 0.2 ? -0.07 : 0));
    }
  };

  var SIZES = { brick: 512, stone: 512, rooftile: 512, wood: 512, plaster: 512, paving: 512, concrete: 256, metal: 256, grass: 256, foliage: 256, sand: 256, rock: 256, fabric: 256, asphalt: 256 };

  RT.build = function (maxAniso) {
    var aniso = Math.min(8, maxAniso || 4);
    for (var k in GEN) {
      if (RT.tex[k]) continue;
      var cv = paint(SIZES[k] || 256, GEN[k]);
      var t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      t.generateMipmaps = true;
      t.anisotropy = aniso;
      t.encoding = THREE.LinearEncoding;      // 当灰度数据用，不做 sRGB 解码
      t.needsUpdate = true;
      RT.tex[k] = t; RT.size[k] = SIZES[k] || 256;
    }
    return RT.tex;
  };
})();