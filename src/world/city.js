/* 小方趣生活 · 城市：路网 / 人行道 / 街区楼群 / 店铺门脸 / 地标 / 公园 / 老城区 / 跨海大桥
 * 楼群逐栋生成（随机宽度、进深、层数、立面风格、屋顶设备、招牌），绝不复制粘贴。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util, P = XF.world.props, M = XF.world.mats;
  var _SC = null;   // C.init 注入的 scene，供 buildSpecial 等模块级函数直接挂独立网格

  var C = {
    excl: [], groups: {}, signAtlas: null, signCanvas: null, signCount: 0,
    shopFrontNames: [], landmarks: {}, parks: [], lawns: []
  };
  XF.world.city = C;

  // ---------- 街区排除区 ----------
  C.exclRect = function (x0, x1, z0, z1) { C.excl.push({ x0: x0, x1: x1, z0: z0, z1: z1 }); };
  function isExcluded(cx, cz, w, d) {
    var x0 = cx - w / 2 - 1.5, x1 = cx + w / 2 + 1.5, z0 = cz - d / 2 - 1.5, z1 = cz + d / 2 + 1.5;
    for (var i = 0; i < C.excl.length; i++) {
      var e = C.excl[i];
      if (x1 > e.x0 && x0 < e.x1 && z1 > e.z0 && z0 < e.z1) return true;
    }
    return false;
  }

  // ---------- 招牌图集（R72：多页图集，彻底消灭 3400+ 独立 CanvasTexture / draw call） ----------
  // 旧版只有 8×32=256 格，全城 3400 多块门牌/店招溢出后每块都画一张独立贴图 + 独立 Mesh，
  // 实测核显 ultra 下 tex 5336 / draw 13000+ / 3fps。改为 16×32=512 格/页、按需开页（2048×2048/页），
  // 每页的招牌四边形合并成单个网格 → 3400 次 draw / 3400 张贴图压到 ~7 次 draw / ~7 张贴图。
  // R72d：128×32/格、16×64=1024 格/页（2048×2048 仅 16MB/页），配合文字去重后总贴图内存降到 ~1/6，
  // 避免云主机/核显因为数千张 512×320 独立贴图 OOM。
  var SIGN_COLS = 16, SIGN_ROWS = 64, SIGN_W = 128, SIGN_H = 32;
  var SIGN_PER_PAGE = SIGN_COLS * SIGN_ROWS, SIGN_MAX_PAGES = 10;
  var signPages = [], signTextSlot = {};
  function makeSignAtlas() {
    signPages = []; signTextSlot = {};
    C.signCanvas = null; C.signAtlas = null;
    C.signCount = 0;
    C.shopFrontNames = [];
  }
  function signPage(pi) {
    var pg = signPages[pi];
    if (pg) return pg;
    var cv = U.canvas(SIGN_COLS * SIGN_W, SIGN_ROWS * SIGN_H, function (ctx, w, h) {
      ctx.fillStyle = '#0d1620'; ctx.fillRect(0, 0, w, h);
    }, false); // 每页必须是独立 canvas，不能命中按 draw 源码哈希的缓存
    var tex = U.tex(cv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    tex.anisotropy = 4;
    pg = { cv: cv, tex: tex, quads: [] };
    signPages[pi] = pg;
    if (pi === 0) { C.signCanvas = cv; C.signAtlas = tex; }
    return pg;
  }
  function addSignToAtlas(text, kx) {
    kx = kx || 1;
    // R72c：相同文字 + 相同宽高比复用同一图集格，减少重复绘制与图集页数（云主机内存更省）
    var tkey = text + '|' + Math.round(kx * 4);
    if (signTextSlot[tkey] !== undefined) return signTextSlot[tkey];
    if (C.signCount >= SIGN_PER_PAGE * SIGN_MAX_PAGES) {
      return (U.hash(text) % (SIGN_PER_PAGE * SIGN_MAX_PAGES));
    }
    var idx = C.signCount++;
    signTextSlot[tkey] = idx;
    var pg = signPage(Math.floor(idx / SIGN_PER_PAGE));
    var loc = idx % SIGN_PER_PAGE;
    var ctx = pg.cv.getContext('2d');
    var col = loc % SIGN_COLS, row = Math.floor(loc / SIGN_COLS);
    var x = col * SIGN_W, y = row * SIGN_H;
    var r = U.rng(500 + U.hash(text) % 9999);
    var bgs = ['#12283a', '#3a1717', '#173a2a', '#3c2f10', '#261a3c', '#0d2c34', '#43220d', '#26282e', '#1a2f4a', '#4a2c14'];
    var fgs = ['#ffe9a8', '#ffffff', '#ffd6a0', '#9fe8ff', '#ffc0cb', '#c8ffb0', '#ffbe6b'];
    var bg = bgs[Math.floor(r() * bgs.length)], fg = fgs[Math.floor(r() * fgs.length)];
    var g = ctx.createLinearGradient(x, y, x, y + SIGN_H);
    g.addColorStop(0, bg); g.addColorStop(1, '#0a121a');
    ctx.fillStyle = g; ctx.fillRect(x, y, SIGN_W, SIGN_H);
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 1, y + 1, SIGN_W - 2, SIGN_H - 2);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var fs = 20;
    ctx.font = 'bold ' + fs + 'px "Microsoft YaHei", sans-serif';
    var tw = ctx.measureText(text).width, avail = (SIGN_W - 13) * kx;
    if (tw > avail) { fs = Math.max(7, Math.floor(fs * avail / tw)); ctx.font = 'bold ' + fs + 'px "Microsoft YaHei", sans-serif'; }
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 2;
    ctx.save();
    ctx.translate(x + SIGN_W / 2, y + SIGN_H / 2 + 1.5);
    if (kx !== 1) ctx.scale(1 / kx, 1);
    ctx.fillText(text, 0, 0);
    ctx.restore();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.fillRect(x + 5, y + 7, 2.5, 2.5); ctx.fillRect(x + SIGN_W - 8, y + 7, 2.5, 2.5);
    pg.tex.needsUpdate = true;
    return idx;
  }
  function signUVRect(idx) {
    var loc = idx % SIGN_PER_PAGE, col = loc % SIGN_COLS, row = Math.floor(loc / SIGN_COLS);
    var u0 = col / SIGN_COLS, v1 = 1 - row / SIGN_ROWS, v0 = 1 - (row + 1) / SIGN_ROWS;
    return [u0, v0, u0 + 1 / SIGN_COLS, v1];
  }

  // ---------- 几何批处理容器 ----------
  var B = {}; // 批 -> {geoms: []}
  function batch(key) { if (!B[key]) B[key] = []; return B[key]; }
  // R62：分批合并状态。阈值内的源几何暂存，超过阈值立即合并成 city_<key> 网格并原地清空数组。
  var _flushScene = null, _flushFn = null;

  function boxGeoWithUV(w, h, d, floors, uw, ud) {
    var g = new THREE.BoxGeometry(w, h, d);
    var uv = g.attributes.uv;
    // 面顺序：+x, -x, +y, -y, +z, -z（每面 4 个顶点）
    for (var i = 0; i < uv.count; i++) {
      var face = Math.floor(i / 4);
      var u = uv.getX(i), v = uv.getY(i);
      if (face === 0 || face === 1) uv.setXY(i, u * ud, v * floors);
      else if (face === 4 || face === 5) uv.setXY(i, u * uw, v * floors);
      else uv.setXY(i, 0.002, 0.002);
    }
    return g;
  }
  function colorBox(w, h, d, x, y, z, col, ry) {
    var g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { arr[i * 3] = col[0]; arr[i * 3 + 1] = col[1]; arr[i * 3 + 2] = col[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }

  // ---------- 建筑 ----------
  var STYLE_MAT = {}; // key -> material
  function styleMaterial(style, tone) {
    var key = style + '_' + tone;
    if (STYLE_MAT[key]) return STYLE_MAT[key];
    var tex = M.facade(style, tone, 0);
    var mat = new THREE.MeshStandardMaterial({ map: tex, roughness: style === 'office' ? 0.35 : 0.82, metalness: style === 'office' ? 0.35 : 0.04 });
    STYLE_MAT[key] = mat;
    return mat;
  }

  var vertSignTex = {}; // 竖招牌贴图按文字+尺寸复用
  function addSignQuad(cx, cy, cz, w, h, side, text) {
    // 竖招牌：4:1 图集塞不下，单独画一条竖排字的贴图（按文字复用，避免重复贴图）
    if (h > w * 1.5) {
      var chars = text.replace(/[·\s]/g, '').split('');
      var cw = 160, chh = Math.min(2048, Math.max(160, Math.round(cw * (h / w))));
      var vkey = text + '|' + cw + 'x' + chh;
      var vtex = vertSignTex[vkey];
      if (!vtex) {
        var cvv = U.canvas(cw, chh, function (ctx) {
          var g0 = ctx.createLinearGradient(0, 0, cw, 0);
          g0.addColorStop(0, '#0d2130'); g0.addColorStop(0.5, '#1d3c50'); g0.addColorStop(1, '#0d2130');
          ctx.fillStyle = g0; ctx.fillRect(0, 0, cw, chh);
          ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 5; ctx.strokeRect(4, 4, cw - 8, chh - 8);
          ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          var fs2 = Math.min(cw * 0.66, chh / Math.max(1, chars.length) * 0.74);
          ctx.font = 'bold ' + Math.floor(fs2) + 'px "Microsoft YaHei", sans-serif';
          for (var ci = 0; ci < chars.length; ci++) ctx.fillText(chars[ci], cw / 2, chh * (ci + 0.5) / chars.length);
        }, false);
        vtex = U.tex(cvv); vtex.anisotropy = 4;
        vertSignTex[vkey] = vtex;
      }
      var vg = new THREE.PlaneGeometry(w, h);
      var vry = side === 'S' ? 0 : side === 'N' ? Math.PI : side === 'E' ? Math.PI / 2 : -Math.PI / 2;
      vg.rotateY(vry); vg.translate(cx, cy, cz);
      var vmesh = new THREE.Mesh(vg, new THREE.MeshBasicMaterial({ map: vtex, toneMapped: false }));
      if (_SC) _SC.add(vmesh);
      return;
    }
    if (w > h * 5.4) w = h * 5.4;              // 牌面不做超宽，避免文字被横向拉扁
    var idx = addSignToAtlas(text, Math.max(1, (w / h) / 4));
    var pg = signPage(Math.floor(idx / SIGN_PER_PAGE));
    var uv = signUVRect(idx);
    var g = new THREE.PlaneGeometry(w, h);
    var uvs = g.attributes.uv;
    for (var i = 0; i < uvs.count; i++) {
      var u = uvs.getX(i), v = uvs.getY(i);
      uvs.setXY(i, uv[0] + u * (uv[2] - uv[0]), uv[1] + v * (uv[3] - uv[1]));
    }
    var ry = side === 'S' ? 0 : side === 'N' ? Math.PI : side === 'E' ? Math.PI / 2 : -Math.PI / 2;
    g.rotateY(ry); g.translate(cx, cy, cz);
    pg.quads.push(g);
  }
  function faceOffset(side, d) { return side === 'S' ? d / 2 : side === 'N' ? -d / 2 : 0; }
  function faceNormal(side) { return side === 'S' ? [0, 1] : side === 'N' ? [0, -1] : side === 'E' ? [1, 0] : [-1, 0]; }

  var SHOP_NAMES = [
    '方记面馆', '阿婆早点', '栖霞便利店', '小满奶茶', '海风理发', '巷口烤肠', '大榕树文具', '老街烧烤',
    '碧波鱼丸', '方岛糖水', '如意水果', '福来杂货铺', '三只脚宠物', '廿七猫屋', '隔壁咖啡', '七号面包房',
    '桥头肠粉', '夕阳照相馆', '五金电料', '修表配钥匙', '方岛眼镜', '晨光自习室', '海鲜大排档', '阿公开锁',
    '小方手机维修', '青禾花店', '方岛药房', '甜心蛋糕', '老陈裁缝铺', '阿强拉面', '海盐冰淇淋', '云朵寿司',
    '栖霞五金', '碧波书店', '方岛文具', '青柠茶饮', '小鹿手作', '暖阳干洗', '安居窗帘', '叮当零食',
    '海味干货', '阿明烧烤', '桂香馄饨', '方岛啤酒屋', '旧时光唱片', '小城故事', '山丘露营', '听海民宿'
  ];
  var nameCursor = 0;
  function nextShopName() {
    if (C.shopFrontNames.length < SHOP_NAMES.length) {
      var n = SHOP_NAMES[nameCursor % SHOP_NAMES.length]; nameCursor++;
      C.shopFrontNames.push(n); return n;
    }
    // 随机拼新名字
    var a = ['阿', '小', '老', '方', '海', '林', '周', '陈', '好', '乐', '福', '金', '顺', '壹', '贰', '叁'];
    var b = ['记', '家', '氏', '仔', '姐', '叔', '哥', '婆', '爷'];
    var c = ['面馆', '便利店', '奶茶', '烧烤', '杂货', '早点', '水果', '理发', '糖水', '小吃', '书屋', '花店', '照相', '茶舍'];
    var name = a[Math.floor(Math.random() * a.length)] + b[Math.floor(Math.random() * b.length)] + '·' + c[Math.floor(Math.random() * c.length)];
    return name;
  }

  // 道路走廊（车行道 + 人行道 + 0.9m 退距）：建筑红线判定，禁止楼体压到马路/人行道
  var ROAD_SW = 4.2, ROAD_MARGIN = 0.9;
  function roadHalf(r) { return r.hw + ROAD_SW + ROAD_MARGIN; }
  function roadRectOverlap(x, z, w, d) {
    var roads = XF.data.roads || [];
    for (var i = 0; i < roads.length; i++) {
      var r = roads[i], half = roadHalf(r);
      var a0 = r.from - 1, a1 = r.to + 1;
      if (r.dir === 'ew') {
        if (x + w / 2 < a0 || x - w / 2 > a1) continue;
        if (z + d / 2 > r.pos - half && z - d / 2 < r.pos + half) return r;
      } else {
        if (z + d / 2 < a0 || z - d / 2 > a1) continue;
        if (x + w / 2 > r.pos - half && x - w / 2 < r.pos + half) return r;
      }
    }
    return null;
  }
  // 将误压道路的楼体推到道路红线外（返回修正后的中心；推不出去则 null）
  function pushOffRoad(x, z, w, d) {
    for (var pass = 0; pass < 4; pass++) {
      var r = roadRectOverlap(x, z, w, d);
      if (!r) return { x: x, z: z };
      var half = roadHalf(r);
      if (r.dir === 'ew') {
        var up = (r.pos + half) - (z - d / 2) + 0.02;      // 推到北侧
        var dn = (z + d / 2) - (r.pos - half) + 0.02;      // 推到南侧
        if (up <= dn) z += up; else z -= dn;
      } else {
        var rt = (r.pos + half) - (x - w / 2) + 0.02;
        var lf = (x + w / 2) - (r.pos - half) + 0.02;
        if (rt <= lf) x += rt; else x -= lf;
      }
    }
    return roadRectOverlap(x, z, w, d) ? null : { x: x, z: z };
  }
  C.roadRectOverlap = roadRectOverlap;

  // 街区四条边按道路红线内缩（街区坐标原本取的是道路中心线，直接盖楼会压到马路上）
  function snapBlockToRoads(x0, x1, z0, z1) {
    var roads = XF.data.roads || [];
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < roads.length; i++) {
        var r = roads[i], half = roadHalf(r), lo = r.pos - half, hi = r.pos + half;
        if (r.dir === 'ns') {
          if (r.to < z0 - 2 || r.from > z1 + 2) continue;
          if (x0 > lo && x0 < hi) x0 = hi;
          if (x1 > lo && x1 < hi) x1 = lo;
          // 道路中心恰好落在街区内部：把街区在该方向削到道路一侧（保留更宽的一侧）
          if (r.pos > x0 && r.pos < x1) { if (r.pos - x0 >= x1 - r.pos) x1 = lo; else x0 = hi; }
        } else {
          if (r.to < x0 - 2 || r.from > x1 + 2) continue;
          if (z0 > lo && z0 < hi) z0 = hi;
          if (z1 > lo && z1 < hi) z1 = lo;
          if (r.pos > z0 && r.pos < z1) { if (r.pos - z0 >= z1 - r.pos) z1 = lo; else z0 = hi; }
        }
      }
    }
    return { x0: x0, x1: x1, z0: z0, z1: z1 };
  }

  // R12-4：楼体互不穿模 —— 落位前用 24m 空间哈希检查并与最近的重叠楼推开（留 0.6m 间距）
  var FOOT_CELL = 24, footGrid = {};
  function footKeys(x, z, w, d) {
    var x0 = Math.floor((x - w / 2) / FOOT_CELL), x1 = Math.floor((x + w / 2) / FOOT_CELL);
    var z0 = Math.floor((z - d / 2) / FOOT_CELL), z1 = Math.floor((z + d / 2) / FOOT_CELL);
    return [x0, x1, z0, z1];
  }
  function footNear(x, z, w, d) {
    var b = footKeys(x, z, w, d), res = [], seen = {};
    for (var ix = b[0]; ix <= b[1]; ix++) for (var iz = b[2]; iz <= b[3]; iz++) {
      var arr = footGrid[ix + ',' + iz]; if (!arr) continue;
      for (var i = 0; i < arr.length; i++) { var f = arr[i]; if (!seen[f.id]) { seen[f.id] = 1; res.push(f); } }
    }
    return res;
  }
  function footAdd(f) {
    f.id = 'f' + (C.foot.length);
    var b = footKeys(f.x, f.z, f.w, f.d);
    for (var ix = b[0]; ix <= b[1]; ix++) for (var iz = b[2]; iz <= b[3]; iz++) {
      var k = ix + ',' + iz; (footGrid[k] = footGrid[k] || []).push(f);
    }
  }
  function pushOffBld(x, z, w, d) {
    for (var pass = 0; pass < 8; pass++) {
      var near = footNear(x, z, w + 0.6, d + 0.6), hit = null, best = 1e9;
      for (var i = 0; i < near.length; i++) {
        var f = near[i];
        var ox = (w + f.w) / 2 + 0.6 - Math.abs(x - f.x); if (ox <= 0) continue;
        var oz = (d + f.d) / 2 + 0.6 - Math.abs(z - f.z); if (oz <= 0) continue;
        if (ox <= oz) { if (ox < best) { best = ox; hit = { a: 'x', s: (x >= f.x ? 1 : -1), m: ox }; } }
        else { if (oz < best) { best = oz; hit = { a: 'z', s: (z >= f.z ? 1 : -1), m: oz }; } }
      }
      if (!hit) return { x: x, z: z };
      if (hit.a === 'x') x += hit.s * (hit.m + 0.01); else z += hit.s * (hit.m + 0.01);
    }
    return null;
  }
  function footPointBlocked(px, pz) {
    var near = footNear(px, pz, 0.1, 0.1);
    for (var i = 0; i < near.length; i++) { var f = near[i]; if (Math.abs(px - f.x) < f.w / 2 + 0.05 && Math.abs(pz - f.z) < f.d / 2 + 0.05) return true; }
    return false;
  }
  function roadPointBlocked(px, pz) {
    var roads = XF.data.roads || [];
    for (var i = 0; i < roads.length; i++) {
      var r = roads[i];
      if (r.dir === 'ew') { if (px > r.from - 1 && px < r.to + 1 && Math.abs(pz - r.pos) < r.hw + 0.35) return true; }
      else if (pz > r.from - 1 && pz < r.to + 1 && Math.abs(px - r.pos) < r.hw + 0.35) return true;
    }
    return false;
  }

  // ---------- 立面细节：转角壁柱 / 楼层腰线 / 阳台栏杆 / 空调外机 / 落水管 / 雨棚 / 消防梯 / 屋顶楼梯间 ----------
  // 全部几何并入已有批次（不新增 draw call）；每栋楼按坐标哈希取值，相邻两栋长得都不一样。
  function facadeDetails(spec, x, z, w, d, h, floors, style, tone) {
    var dr = U.rng((U.hash('fd' + Math.round(x * 2) + ',' + Math.round(z * 2)) % 89989) + 11);
    var fh = h / floors;
    var face = spec.doorSide || spec.shop || 'S';
    var fn = faceNormal(face);
    var fo = faceOffset(face, d) + (face === 'E' || face === 'W' ? w / 2 : 0);
    var alongX = (face === 'S' || face === 'N');
    var fW = alongX ? w : d;                 // 主立面面宽
    var trim = tone % 2 ? 'trim1' : 'trim0';

    // 通用：在任意立面（sf）上按“沿面偏移 u / 离中心 off”摆一个盒子
    function putFace(sf, key, aw, ah, ad, u, y, off) {
      var n = faceNormal(sf), ax = (sf === 'S' || sf === 'N');
      var g = new THREE.BoxGeometry(aw, ah, ad);
      if (!ax) g.rotateY(Math.PI / 2);
      g.translate(x + n[0] * off + (ax ? u : 0), y, z + n[1] * off + (ax ? 0 : u));
      batch(key).push(g);
    }
    function put(key, aw, ah, ad, u, y, off) { putFace(face, key, aw, ah, ad, u, y, off); }

    // 1) 四角壁柱：给每栋楼一个“骨架”，一眼能看出这栋从头到脚是独立设计的
    var pw = Math.min(0.95, Math.min(w, d) * 0.11);
    if (pw > 0.3) {
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
        var g = new THREE.BoxGeometry(pw, h - 0.3, pw);
        g.translate(x + q[0] * (w / 2 - pw * 0.32), (h - 0.3) / 2 + 0.12, z + q[1] * (d / 2 - pw * 0.32));
        batch(trim).push(g);
      });
    }
    // 2) 楼层腰线（正面 + 背面），高层每 2~3 层一条，避免线脚比窗还密
    var fstep = floors > 12 ? 4 : (floors > 7 ? 3 : (floors > 4 ? 2 : 1));
    for (var f = 1; f < floors; f += fstep) {
      var yy = f * fh;
      if (yy > h - 0.55) break;
      put(trim, fW - 0.5, 0.18, 0.24, 0, yy, fo + 0.04);
      put(trim, fW - 0.5, 0.18, 0.24, 0, yy, -fo - 0.04);
    }

    // 3) 阳台 + 铁栏杆 + 晾衣杆 + 花盆（住宅/老城/沿街商住）
    var canBal = (style === 'residential' || style === 'old' || style === 'shop');
    if (canBal && fW > 7.5 && floors >= 2) {
      var bw = Math.min(fW - 1.8, 3.0 + dr() * 1.8);
      var nBal = Math.min(floors - 1, 5);
      for (var b = 1; b <= nBal; b++) {
        if (dr() < 0.4) continue;
        var bu = (dr() - 0.5) * (fW - bw - 1.0);
        var by = b * fh;
        if (spec.shop && by < 6.6) continue;      // 一层是店面（6m 橱窗），阳台从二层以上才开始
        var bo = fo + 0.44;
        put('balcony', bw, 0.16, 0.92, bu, by + 0.08, bo);                  // 板
        put('railMetal', bw - 0.06, 0.05, 0.05, bu, by + 0.98, bo + 0.42);   // 上扶手
        put('railMetal', 0.05, 0.9, 0.86, bu - bw / 2 + 0.04, by + 0.55, bo + 0.02); // 左侧栏
        put('railMetal', 0.05, 0.9, 0.86, bu + bw / 2 - 0.04, by + 0.55, bo + 0.02); // 右侧栏
        put('railMetal', 0.04, 0.86, 0.04, bu + (dr() - 0.5) * bw * 0.5, by + 0.55, bo + 0.42); // 一根立杆
        if (dr() < 0.36) {  // 晾衣杆 + 衣物
          put('rope', bw - 0.25, 0.035, 0.035, bu, by + 1.55, bo + 0.3);
          var ncl = 2 + Math.floor(dr() * 3);
          for (var c2 = 0; c2 < ncl; c2++) {
            var cu = bu + (dr() - 0.5) * (bw - 0.75);
            put(['clothA', 'clothB', 'clothC', 'clothD'][Math.floor(dr() * 4)], 0.32, 0.46 + dr() * 0.34, 0.03, cu, by + 1.28, bo + 0.3);
          }
        }
        if (dr() < 0.5) put('hedge', 0.42, 0.4, 0.42, bu + bw * (dr() - 0.5) * 0.7, by + 0.42, bo + 0.2);
      }
    }

    // 4) 侧面空调外机 + 支架（每栋 1~3 台，位置按哈希散开）
    var sideFaces = alongX ? ['E', 'W'] : ['S', 'N'];
    for (var si = 0; si < 2; si++) {
      var sf = sideFaces[si];
      var sW = (sf === 'E' || sf === 'W') ? d : w;
      var so = sf === 'E' ? w / 2 : sf === 'W' ? -w / 2 : sf === 'S' ? d / 2 : -d / 2;
      if (sW < 4.2) continue;
      var nAC = dr() < 0.25 ? 2 : 1;
      for (var ai = 0; ai < nAC; ai++) {
        var fl2 = 1 + Math.floor(dr() * Math.max(1, floors - 1));
        var ay = fl2 * fh - 1.05;
        if (ay < 2.4) ay = 2.4;
        if (ay > h - 1.0) continue;
        var au = (dr() - 0.5) * (sW - 2.0);
        putFace(sf, 'acUnit', 0.8, 0.56, 0.4, au, ay, so + Math.sign(so) * 0.2);
        putFace(sf, 'railMetal', 0.94, 0.06, 0.46, au, ay - 0.31, so + Math.sign(so) * 0.22);
      }
    }

    // 5) 落水管：背面两角从檐口通到地面（有楼必有管，不再是一块光板）
    for (var qi = 0; qi < 2; qi++) {
      var qs = qi === 0 ? -1 : 1;
      var g4 = new THREE.BoxGeometry(0.17, h, 0.17);
      g4.translate(
        x - fn[0] * (fo + 0.1) + (alongX ? qs * (w / 2 - 0.55) : 0),
        h / 2,
        z - fn[1] * (fo + 0.1) + (alongX ? 0 : qs * (d / 2 - 0.55))
      );
      batch(tone % 2 ? 'pipeA' : 'pipeB').push(g4);
    }

    // 6) 入口雨棚（无店铺的住宅门洞上方）
    if (!spec.shop && spec.door !== false) {
      put(trim, Math.min(3.4, fW * 0.4), 0.15, 1.5, 0, 3.55, fo + 0.72);
      put('railMetal', 0.1, 0.1, 1.2, -Math.min(1.5, fW * 0.18), 3.62, fo + 0.62);
      put('railMetal', 0.1, 0.1, 1.2, Math.min(1.5, fW * 0.18), 3.62, fo + 0.62);
    }

    // 7) 消防梯（老城/工业风，背面：平台 + 斜梯）
    if ((style === 'old' || style === 'industrial') && h > 6.5 && dr() < 0.55) {
      var nfe = Math.min(floors, 4);
      var fx = (dr() - 0.5) * Math.max(0, fW - 4.2);
      for (var fe = 1; fe < nfe; fe++) {
        putFace(face, 'railMetal', 3.4, 0.09, 0.92, fx, fe * fh, -fo - 0.48);
        putFace(face, 'railMetal', 3.4, 0.05, 0.05, fx, fe * fh + 0.92, -fo - 0.9);
        for (var vr = 0; vr < 2; vr++) putFace(face, 'railMetal', 0.04, 0.9, 0.04, fx + (vr ? 1.55 : -1.55), fe * fh + 0.48, -fo - 0.9);
        // 斜梯（把盒子在立面平面内斜过来）
        var lgy = new THREE.BoxGeometry(0.62, fh * 1.35, 0.09);
        if (alongX) lgy.rotateZ(0.62); else lgy.rotateX(-0.62);
        lgy.translate(
          x - fn[0] * (fo + 0.55) + (alongX ? fx + 1.9 : 0),
          fe * fh + fh * 0.45,
          z - fn[1] * (fo + 0.55) + (alongX ? 0 : fx + 1.9)
        );
        batch('railMetal').push(lgy);
      }
    }

    // 8) 屋顶楼梯间（几乎每栋都有出屋面小房，天际线不再是清一色平顶）
    if (h > 7.5 && Math.min(w, d) > 8) {
      var sw2 = Math.min(3.4, w * 0.3), sd2 = Math.min(3.0, d * 0.34);
      var sxx = x + (dr() - 0.5) * (w - sw2 - 1.4), szz = z + (dr() - 0.5) * (d - sd2 - 1.4);
      var gsh = new THREE.BoxGeometry(sw2, 2.5, sd2); gsh.translate(sxx, h + 1.25, szz); batch(trim).push(gsh);
      var gro = new THREE.BoxGeometry(sw2 + 0.44, 0.24, sd2 + 0.44); gro.translate(sxx, h + 2.6, szz); batch('roofStuff').push(gro);
      var gdr = new THREE.BoxGeometry(0.9, 1.9, 0.06); gdr.translate(sxx, h + 0.95, szz + sd2 / 2 + 0.03); batch('door').push(gdr);
    }
  }

  // addBuilding：把一栋楼放进批次里
  // spec: {x,z,w,d,h,style,tone, shop: side|null, shopName, roofType}
  C.addBuilding = function (spec) {
    var sx0 = spec.x, sz0 = spec.z, fixed = null;
    for (var it = 0; it < 6; it++) {
      var r1 = pushOffRoad(spec.x, spec.z, spec.w, spec.d);
      if (!r1) break;
      var r2 = pushOffBld(r1.x, r1.z, spec.w, spec.d);
      if (!r2) break;
      if (Math.abs(r2.x - r1.x) < 0.02 && Math.abs(r2.z - r1.z) < 0.02) { fixed = r2; break; }
      spec.x = r2.x; spec.z = r2.z;
    }
    if (!fixed) return null; // 落不进道路红线 / 推不开其它楼体的楼直接不生成，绝不压路、绝不穿模
    if (Math.abs(fixed.x - sx0) + Math.abs(fixed.z - sz0) > 30) return null; // 被挤飞太远的楼宁可不生成
    spec.x = fixed.x; spec.z = fixed.z;
    // 小说设定：岛的外圈是没开发的荒岛海岸——离水线 78m 内不长楼，只留礁石、荒草和海鸟
    var TR = XF.world.terrain;
    if (TR && TR.sd && TR.sd(spec.x, spec.z) > -78) return null;
    var x = spec.x, z = spec.z, w = spec.w, d = spec.d;
    // R14：整体挑高 ×1.42（每层净高 3.4→4.83m，不再压抑）
    var h = spec.h * 1.42;
    // 小说：全岛大部分建筑只有三五层，只有中心区才有超高层（第1、2、39章）
    var distC = Math.sqrt(x * x + z * z);
    var capF = distC < 300 ? 26 : (distC < 600 ? 10 : 5);
    var maxH = capF * 4.6;
    if (!spec.noCap && h > maxH) h = maxH;
    // 供小地图/大地图使用的楼块轮廓（只存数据，不额外建 mesh）
    C.foot = C.foot || [];
    if (C.foot.length < 9000) { var footRec = { x: x, z: z, w: w, d: d, h: h }; C.foot.push(footRec); footAdd(footRec); }
    var tone = spec.tone === undefined ? (Math.floor(U.hash(spec.style + x + '_')) % 3) : spec.tone;
    var floors = Math.max(1, Math.round(h / 4.6));
    // R22 真实楼宇：不再往全局批次塞贴图假窗盒子，登记楼栋记录，由 XF.bld.finish 统一按分块 LOD 生成
    //（近处 = 真墙洞 + 3D 窗框 + 玻璃 + 窗内真实房间陈设 + 真门洞门厅；远处 = 原来的贴图立面 LOD）
    C.blds = C.blds || [];
    if (C.blds.length < 9000) {
      var rec = {
        idx: C.blds.length, id: 'b' + C.blds.length, x: x, z: z, w: w, d: d, h: h, floors: floors, tone: tone,
        style: spec.style, shop: spec.shop || null, shopName: spec.shopName || null,
        doorSide: spec.doorSide || null, hasDoor: spec.door !== false,
        seed: (U.hash(Math.round(x * 3) + ',' + Math.round(z * 3) + ':' + spec.style + ':R22') % 99991) + 7
      };
      C.blds.push(rec);
    }

    // 屋顶（平屋顶 + 檐口；老城加四坡瓦顶，普通楼随机冷暖灰）
    var roofKey = spec.style === 'old' ? ('roofOld' + (tone % 3)) : (tone % 3 === 1 ? 'roofB' : tone % 3 === 2 ? 'roofC' : 'roof');
    var rg = new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5); rg.translate(x, h + 0.27, z); batch(roofKey).push(rg);
    if (spec.style === 'old') {
      var rh = 1.5 + Math.min(1.9, Math.min(w, d) * 0.13);
      var hip = new THREE.ConeGeometry(0.7071, 1, 4); hip.rotateY(Math.PI / 4); hip.scale(w + 1.4, rh, d + 1.4); hip.translate(x, h + 0.55 + rh / 2, z);
      batch(roofKey).push(hip);
    }
    // R15：约 1/4 的楼在背面接一间低矮翼房 → 占地变成 L 形，俯视不再全是方块
    var wr = U.rng((U.hash('wing' + Math.round(x) + ',' + Math.round(z)) % 90000) + 5);
    if (wr() < 0.26 && w > 13 && d > 9) {
      var ww = Math.round(w * (0.34 + wr() * 0.24) * 10) / 10;
      var wd = Math.round(d * (0.4 + wr() * 0.28) * 10) / 10;
      var ws = spec.doorSide || 'S';
      var wdx = ws === 'E' ? -1 : ws === 'W' ? 1 : 0;
      var wdz = ws === 'S' ? -1 : ws === 'N' ? 1 : 0;
      var wx = x + wdx * (w / 2 + ww / 2 - 0.05);
      var wz = z + wdz * (d / 2 + wd / 2 - 0.05);
      var wh = h * (0.5 + wr() * 0.28);
      var okW = !roadRectOverlap(wx, wz, ww, wd) && !rectHitsExcl(wx - ww / 2, wx + ww / 2, wz - wd / 2, wz + wd / 2);
      if (okW) {
        var nbw = footNear(wx, wz, ww, wd);
        for (var qi = 0; qi < nbw.length; qi++) {
          var fw = nbw[qi];
          if (Math.abs(wx - fw.x) < (ww + fw.w) / 2 + 0.4 && Math.abs(wz - fw.z) < (wd + fw.d) / 2 + 0.4) { okW = false; break; }
        }
      }
      if (okW) {
        var wgeo = boxGeoWithUV(ww, wh, wd, Math.max(1, Math.round(wh / 4.6)), Math.max(1, Math.round(ww / 3.6)), Math.max(1, Math.round(wd / 3.6)));
        wgeo.translate(wx, wh / 2, wz);
        batch('f_' + spec.style + '_' + tone).push(wgeo);
        var wroof = new THREE.BoxGeometry(ww + 0.4, 0.5, wd + 0.4); wroof.translate(wx, wh + 0.25, wz); batch(roofKey).push(wroof);
        XF.world.addBox(wx, wz, ww + 0.1, wd + 0.1, -2, wh + 0.4, 'building');
        var wf = { x: wx, z: wz, w: ww, d: wd, h: wh, id: 'wg' + Math.round(wx) + '_' + Math.round(wz) + '_' + Math.round(ww * 10) };
        var wk = footKeys(wx, wz, ww, wd);
        for (var ixw = wk[0]; ixw <= wk[1]; ixw++) for (var izw = wk[2]; izw <= wk[3]; izw++) { var kkw = ixw + ',' + izw; (footGrid[kkw] = footGrid[kkw] || []).push(wf); }
      }
    }
    if (h > 10) {
      // 女儿墙
      var pw = 0.3, ph = 0.9;
      var b = batch(roofKey);
      // 四边矮墙
      [[w + 0.5, pw, 0, d / 2 + 0.1], [w + 0.5, pw, 0, -d / 2 - 0.1]].forEach(function (q) { var gg = new THREE.BoxGeometry(q[0], ph, q[1] + pw); gg.translate(x + q[2], h + 0.55 + ph / 2, z + q[3]); b.push(gg); });
      [[pw + 0.1, d + 0.5, w / 2 + 0.1, 0], [pw + 0.1, d + 0.5, -w / 2 - 0.1, 0]].forEach(function (q) { var gg = new THREE.BoxGeometry(q[0], ph, q[1]); gg.translate(x + q[2], h + 0.55 + ph / 2, z + q[3]); b.push(gg); });
    }
    // 屋顶设备（水箱 / 空调机 / 天线）——随机但有确定性
    var r = U.rng((U.hash(x + ',' + z) % 90000) + 17);
    if (r() < 0.75 && w > 9 && d > 9) {
      var tank = new THREE.CylinderGeometry(1.1, 1.1, 1.8, 10); tank.translate(x + (r() - 0.5) * (w - 4), h + 0.9 + 0.9, z + (r() - 0.5) * (d - 4)); batch('roofStuff').push(tank);
      if (r() < 0.6) { var ac = new THREE.BoxGeometry(1.6, 1.0, 1.2); ac.translate(x + (r() - 0.5) * (w - 5), h + 0.55 + 0.5, z + (r() - 0.5) * (d - 5)); batch('roofStuff').push(ac); }
      if (h > 18 && r() < 0.5) { var ant = new THREE.CylinderGeometry(0.05, 0.07, 4, 4); ant.translate(x + (r() - 0.5) * (w - 4), h + 2.4, z + (r() - 0.5) * (d - 4)); batch('roofStuff').push(ant); }
    }

    // 一层门脸与招牌
    var side = spec.shop;
    if (side) {
      var n = faceNormal(side);
      var off = faceOffset(side, d) + (side === 'E' || side === 'W' ? w / 2 : 0);
      // 门脸面宽
      var faceW = (side === 'E' || side === 'W') ? d : w;
      var cx = x + n[0] * (off + 0.06), cz = z + n[1] * (off + 0.06);
      // 底层门脸贴图（R22 起由 XF.bld 在真实立面里做成真玻璃橱窗+真门，这里不再叠假贴图）
      // 招牌
      var sw = Math.min(faceW - 1.2, 9.5), sh = 1.25;
      var sn = spec.shopName || nextShopName();
      addSignQuad(x + n[0] * (off + 0.14), 6.9, z + n[1] * (off + 0.14), sw, sh, side, sn);
      // R10：每个门面店都登记可进入的门口（之后由 ST.init 注册成交互点，进入通用店铺室内）
      if (C.shopDoors) {
        var dCand = [3.0, 2.5, 2.0, 1.6], doorOut = 3.0;
        for (var di = 0; di < dCand.length; di++) {
          doorOut = dCand[di];
          if (!footPointBlocked(x + n[0] * (off + doorOut), z + n[1] * (off + doorOut)) && !roadPointBlocked(x + n[0] * (off + doorOut), z + n[1] * (off + doorOut))) break;
        }
        var dk = (XF.world.interiors && XF.world.interiors.genericKind) ? XF.world.interiors.genericKind(sn) : 'retail';
        C.shopDoors.push({
          id: 'shop_' + C.shopDoors.length, kind: dk, name: sn, side: side, x: x, z: z, w: w, d: d,
          doorX: x + n[0] * (off + doorOut), doorZ: z + n[1] * (off + doorOut),
          ry: Math.atan2(n[0], n[1])
        });
      }
      // 雨棚
      var aw = faceW - 0.6;
      var ag = new THREE.BoxGeometry(side === 'E' || side === 'W' ? 1.25 : aw, 0.1, side === 'E' || side === 'W' ? aw : 1.25);
      ag.translate(x + n[0] * (off + 0.68), 5.25, z + n[1] * (off + 0.68));
      var acol = U.pick(['awningRed', 'awningGreen', 'awningBlue', 'awningYellow'], r());
      batch(acol).push(ag);
      // 门口地垫（小块深色）
      var dg = new THREE.BoxGeometry(side === 'E' || side === 'W' ? 1.0 : 2.2, 0.04, side === 'E' || side === 'W' ? 2.2 : 1.0);
      dg.translate(x + n[0] * (off + 1.2), 0.17, z + n[1] * (off + 1.2));
      batch('mat').push(dg);
    } else if (spec.door !== false) {
      // 居民楼入口门洞（R22 起由 XF.bld 做成真门洞 + 门套 + 门扇 + 门后门厅，这里不再贴假门片）
      var dside = spec.doorSide || 'S';
      var dn = faceNormal(dside);
      var doff = faceOffset(dside, d) + (dside === 'E' || dside === 'W' ? w / 2 : 0);
      // 门牌
      var distName = x < -420 ? '栖霞里' : (z > 900 ? '望海路' : (x > 520 ? '学府街' : '中央街')); addSignQuad(x + dn[0] * (doff + 0.12), 4.9, z + dn[1] * (doff + 0.12), 2.0, 0.5, dside, distName + ' ' + (Math.abs(Math.floor(x * 3 + z * 7)) % 99 + 1) + ' 号');
    }

    XF.world.addBox(x, z, w + 0.1, d + 0.1, -2, h + 0.4, 'building');
    // 立面细节（阳台/腰线/空调/落水管/消防梯/屋顶楼梯间）
    facadeDetails(spec, x, z, w, d, h, floors, spec.style, tone);
    return spec;
  };

  // ---------- 街区填充 ----------
  // cfg: {styles, hMin,hMax, dMin,dMax, wMin,wMax, shop: 0..1, seed, edges:'nsew'}
  // ---------- 街区内院（让每个街区不再是光秃秃的灰底板）----------
  function fillCourtyard(ix0, ix1, iz0, iz1, cfg, rng, styles, fp) {
    var w = ix1 - ix0, d = iz1 - iz0;
    if (w < 10 || d < 10) return;
    function free(x, z, pad) {
      pad = pad || 2.2;
      for (var i = 0; i < fp.length; i++) {
        var b = fp[i];
        if (Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad) return false;
      }
      for (var j = 0; j < C.excl.length; j++) {
        var e = C.excl[j];
        if (x > e.x0 - 1 && x < e.x1 + 1 && z > e.z0 - 1 && z < e.z1 + 1) return false;
      }
      return true;
    }
    var has = function (s) { return styles.indexOf(s) >= 0; };
    var roll = rng();
    var kind = 'pave';
    if (has('office') && roll < 0.62) kind = 'plaza';
    else if (has('residential') && roll < 0.6) kind = 'garden';
    else if (has('industrial') && roll < 0.7) kind = 'yard';
    else if (has('shop') && roll < 0.45) kind = 'parking';
    else if (has('old') && roll < 0.75) kind = 'oldYard';
    else if (roll < 0.35) kind = 'garden';
    var cx = (ix0 + ix1) / 2, cz = (iz0 + iz1) / 2;
    var y = 0.055;

    if (kind === 'plaza') {
      var pg = new THREE.PlaneGeometry(w, d); var pguv = pg.attributes.uv; for (var pi = 0; pi < pguv.count; pi++) pguv.setXY(pi, pguv.getX(pi) * w / 9, pguv.getY(pi) * d / 9);
      pg.rotateX(-Math.PI / 2); pg.translate(cx, y, cz); batch('courtPave').push(pg);
      // 中央水景 / 花坛
      var r0 = Math.min(w, d) * 0.22;
      var rim = new THREE.CylinderGeometry(r0 + 0.7, r0 + 0.85, 0.5, 20); rim.translate(cx, 0.25, cz); batch('stoneWall').push(rim);
      var wat = new THREE.CylinderGeometry(r0, r0, 0.52, 20); wat.translate(cx, 0.27, cz); batch('pond').push(wat);
      var tree = new THREE.CylinderGeometry(0.28, 0.34, 0.7, 8); tree.translate(cx, 0.6, cz); batch('stoneWall').push(tree);
      // 四角树阵 + 长椅
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * Math.PI * 2 + 0.3, rr = Math.min(w, d) * 0.36;
        var tx = cx + Math.cos(a) * rr * (w / Math.min(w, d)), tz = cz + Math.sin(a) * rr * (d / Math.min(w, d));
        if (free(tx, tz, 2.0)) P.addTree(tx, tz, 0.9 + rng() * 0.3);
      }
      for (var b = 0; b < 4; b++) {
        var bxp = cx + (b % 2 ? 1 : -1) * (w * 0.24), bzp = cz + (b < 2 ? 1 : -1) * (d * 0.24);
        if (free(bxp, bzp, 1.4)) P.addBench(bxp, bzp, b < 2 ? 0 : Math.PI);
      }
    } else if (kind === 'garden') {
      var gg = new THREE.PlaneGeometry(w, d); var gguv = gg.attributes.uv; for (var gi = 0; gi < gguv.count; gi++) gguv.setXY(gi, gguv.getX(gi) * w / 8, gguv.getY(gi) * d / 8); gg.rotateX(-Math.PI / 2); gg.translate(cx, 0.1, cz); batch('parkGrass').push(gg);
      // R89：街区内部小花园接入草叶系统（此前只有绿色贴图、没有真草），十字小径登记为禁草区
      if (C.lawns) C.lawns.push({ x0: ix0, x1: ix1, z0: iz0, z1: iz1, y: 0.11, kind: 'garden' });
      if (XF.world.grass && XF.world.grass.addBlock) {
        XF.world.grass.addBlock(cx - 1.35, cx + 1.35, iz0, iz1);
        XF.world.grass.addBlock(ix0, ix1, cz - 1.35, cz + 1.35);
      }
      // 十字小径
      var p1 = new THREE.PlaneGeometry(2.6, d); p1.rotateX(-Math.PI / 2); p1.translate(cx, 0.17, cz); batch('parkPath').push(p1);
      var p2 = new THREE.PlaneGeometry(w, 2.6); p2.rotateX(-Math.PI / 2); p2.translate(cx, 0.17, cz); batch('parkPath').push(p2);
      var nt = 4 + Math.floor(rng() * 5);
      for (var t = 0; t < nt; t++) {
        var gx = ix0 + 3 + rng() * (w - 6), gz = iz0 + 3 + rng() * (d - 6);
        if (free(gx, gz, 2.2)) P.addTree(gx, gz, 0.85 + rng() * 0.45);
      }
      // 沙坑 / 小秋千
      if (w > 19 && d > 19 && rng() < 0.6) {
        var sx = ix0 + 5 + rng() * (w - 14), sz = iz0 + 5 + rng() * (d - 14);
        if (free(sx, sz, 5)) {
          var sb = new THREE.BoxGeometry(5.4, 0.28, 3.6); sb.translate(sx, 0.2, sz); batch('sand').push(sb);
          if (XF.world.grass && XF.world.grass.addBlock) XF.world.grass.addBlock(sx - 2.8, sx + 2.8, sz - 1.9, sz + 1.9);
        }
      }
      if (rng() < 0.5) { var bx2 = ix0 + 3.5 + rng() * (w - 8), bz2 = iz0 + 3.5; if (free(bx2, bz2, 1.5)) P.addBench(bx2, bz2, rng() < 0.5 ? 0 : Math.PI / 2); }
    } else if (kind === 'parking') {
      var ag = new THREE.PlaneGeometry(w, d); ag.rotateX(-Math.PI / 2); ag.translate(cx, y, cz); batch('asphaltLight').push(ag);
      // 车位白线 + 一排停车
      var rows = Math.floor(d / 6.2) >= 2 ? 2 : 1;
      for (var rw = 0; rw < rows; rw++) {
        var lz = rw === 0 ? iz0 + 3.2 : iz1 - 3.2;
        for (var sl = ix0 + 2.6; sl < ix1 - 2.6; sl += 3.1) {
          var ln = new THREE.PlaneGeometry(0.12, 5.2); ln.rotateX(-Math.PI / 2); ln.translate(sl, y + 0.02, lz); batch('lineWhite').push(ln);
          if (rng() < 0.55) {
            var px = sl + 1.55; if (px > ix1 - 2.2 || !free(px, lz, 2.6)) continue;
            var cols = [[0.92, 0.93, 0.94], [0.82, 0.84, 0.86], [0.16, 0.18, 0.22], [0.32, 0.44, 0.58], [0.62, 0.2, 0.18], [0.5, 0.52, 0.48], [0.9, 0.78, 0.3]];
            var cc = cols[Math.floor(rng() * cols.length)];
            var facing = rw === 0 ? 0 : Math.PI;
            batch('parkCars').push(colorBox(1.78, 0.62, 4.3, px, 0.62, lz, cc, facing));
            batch('parkCars').push(colorBox(1.6, 0.52, 2.3, px, 1.16, lz - (rw === 0 ? 0.2 : -0.2), [0.1, 0.15, 0.22], facing));
            batch('parkCars').push(colorBox(1.84, 0.2, 0.2, px, 0.36, lz + (rw === 0 ? -1.5 : 1.5), [0.07, 0.07, 0.08], facing));
            batch('parkCars').push(colorBox(1.84, 0.2, 0.2, px, 0.36, lz + (rw === 0 ? 1.5 : -1.5), [0.07, 0.07, 0.08], facing));
            XF.world.addBox(px, lz, 1.95, 4.45, 0, 1.7, 'parked_car');
          }
        }
      }
    } else if (kind === 'oldYard') {
      var og = new THREE.PlaneGeometry(w, d); og.rotateX(-Math.PI / 2); og.translate(cx, 0.06, cz); batch('alley').push(og);
      var nt2 = 2 + Math.floor(rng() * 3);
      for (var t2 = 0; t2 < nt2; t2++) { var ox = ix0 + 3 + rng() * (w - 6), oz = iz0 + 3 + rng() * (d - 6); if (free(ox, oz, 2.0)) P.addTree(ox, oz, 0.8 + rng() * 0.35); }
      // 水缸 / 花盆
      for (var jp = 0; jp < 3; jp++) {
        var jx = ix0 + 2 + rng() * (w - 4), jz = iz0 + 2 + rng() * (d - 4);
        if (free(jx, jz, 1.2)) { var jg = new THREE.CylinderGeometry(0.55, 0.42, 0.9, 10); jg.translate(jx, 0.45, jz); batch('stoneWall').push(jg); }
      }
    } else if (kind === 'yard') {
      var yg = new THREE.PlaneGeometry(w, d); yg.rotateX(-Math.PI / 2); yg.translate(cx, y, cz); batch('asphaltLight').push(yg);
      var ccols = [[0.75, 0.32, 0.24], [0.22, 0.42, 0.62], [0.78, 0.62, 0.24], [0.3, 0.52, 0.44]];
      var nc = 2 + Math.floor(rng() * 3);
      for (var ci = 0; ci < nc; ci++) {
        var qx = ix0 + 5 + rng() * Math.max(1, w - 12), qz = iz0 + 5 + rng() * Math.max(1, d - 10);
        if (!free(qx, qz, 5.2)) continue;
        var cc2 = ccols[Math.floor(rng() * ccols.length)];
        var toy = rng() < 0.5 ? 0 : Math.PI / 2;
        batch('parkCars').push(colorBox(5.8, 2.5, 2.4, qx, 1.25, qz, cc2, toy));
        XF.world.addObb(qx, qz, 5.9, 2.5, -toy, 0, 2.7, 'truck');
      }
    } else {
      var cg = new THREE.PlaneGeometry(w, d); var cguv = cg.attributes.uv; for (var ci2 = 0; ci2 < cguv.count; ci2++) cguv.setXY(ci2, cguv.getX(ci2) * w / 9, cguv.getY(ci2) * d / 9);
      cg.rotateX(-Math.PI / 2); cg.translate(cx, y, cz); batch('courtPave').push(cg);
      for (var t3 = 0; t3 < 3; t3++) { var tx3 = ix0 + 3 + rng() * (w - 6), tz3 = iz0 + 3 + rng() * (d - 6); if (free(tx3, tz3, 2.0)) P.addTree(tx3, tz3, 0.85 + rng() * 0.3); }
    }
  }

  // 在一条边上放一排楼（用于街区内部小地块）
  function rowBuildings(a0, a1, fixed, dir, ax, o, rng, styles, shopProb, fp) {
    var cur = a0 + 1.0;
    while (cur < a1 - 6.5) {
      var w = o.wMin + rng() * (o.wMax - o.wMin);
      if (cur + w > a1 - 0.8) w = a1 - 0.8 - cur;
      if (w < 5.5) break;
      var d = Math.min(o.dMin + rng() * (o.dMax - o.dMin), o.maxDepth || 999);
      if (rng() < 0.07) { cur += w * 0.35 + 1.6; continue; }
      var mid = cur + w / 2;
      var setback = rng() < 0.2 ? rng() * 0.9 : 0;
      var bx, bz;
      if (ax === 'x') { bx = mid; bz = fixed + dir * (d / 2 + setback); }
      else { bz = mid; bx = fixed + dir * (d / 2 + setback); }
      cur += w + (rng() < 0.3 ? 0.9 + rng() * 0.9 : 0.3);
      if (isExcluded(bx, bz, w, d)) continue;
      var style = styles[Math.floor(rng() * styles.length)];
      var hh = o.hMin + rng() * (o.hMax - o.hMin);
      if (style === 'office') hh *= (1.2 + rng() * 0.45);
      var face = ax === 'x' ? (dir > 0 ? 'N' : 'S') : (dir > 0 ? 'W' : 'E');
      var shop = shopProb > 0 && rng() < shopProb ? face : null;
      C.addBuilding({ x: bx, z: bz, w: w, d: d, h: hh, style: style, tone: Math.floor(rng() * 6), shop: shop, doorSide: face });
      fp.push({ x: bx, z: bz, w: w, d: d });
    }
  }
  function rectHitsExcl(x0, x1, z0, z1) {
    for (var i = 0; i < C.excl.length; i++) {
      var e = C.excl[i];
      if (x1 > e.x0 && x0 < e.x1 && z1 > e.z0 && z0 < e.z1) return true;
    }
    return false;
  }
  function ptExcl(x, z) {
    for (var i = 0; i < C.excl.length; i++) { var e = C.excl[i]; if (x > e.x0 && x < e.x1 && z > e.z0 && z < e.z1) return true; }
    return false;
  }
  // 街区内部细分：切成若干小地块（中间留巷子），每块四周盖房、中心成院
  function subdivideInterior(x0, x1, z0, z1, cfg, rng, styles, fp) {
    var dMax = cfg.dMax || 18;
    var inset = dMax + 2.6;
    var ix0 = x0 + inset, ix1 = x1 - inset, iz0 = z0 + inset, iz1 = z1 - inset;
    var iw = ix1 - ix0, id = iz1 - iz0;
    if (iw < 26 || id < 26) return false;
    var isOld = styles.indexOf('old') >= 0 && styles.indexOf('residential') < 0 && styles.indexOf('office') < 0 && styles.indexOf('shop') < 0;
    var isOffice = styles.indexOf('office') >= 0;
    var laneW = isOld ? 4.2 : 5.6;
    var target = isOld ? 44 : (isOffice ? 66 : 62);
    var nx = Math.max(1, Math.min(7, Math.round((iw + laneW) / (target + laneW))));
    var nz = Math.max(1, Math.min(5, Math.round((id + laneW) / (target + laneW))));
    var cellW = (iw - (nx - 1) * laneW) / nx, cellD = (id - (nz - 1) * laneW) / nz;
    while (cellW < 24 && nx > 1) { nx--; cellW = (iw - (nx - 1) * laneW) / nx; }
    while (cellD < 24 && nz > 1) { nz--; cellD = (id - (nz - 1) * laneW) / nz; }
    if (cellW < 24 && cellD < 24) return false;
    // 内部小巷铺地（按 8m 分段避开排除区）
    function laneStrip(ax, fixed, from, to) {
      var seg = 8;
      for (var p = from; p < to; p += seg) {
        var q = Math.min(to, p + seg); var m = (p + q) / 2;
        var mx = ax === 'z' ? fixed : m, mz = ax === 'z' ? m : fixed;
        if (ptExcl(mx, mz)) continue;
        var lg = new THREE.PlaneGeometry(ax === 'z' ? laneW : (q - p), ax === 'z' ? (q - p) : laneW);
        lg.rotateX(-Math.PI / 2); lg.translate(mx, 0.045, mz);
        batch('alley').push(lg);
      }
    }
    for (var gx = 1; gx < nx; gx++) laneStrip('z', ix0 + gx * cellW + (gx - 0.5) * laneW, iz0, iz1);
    for (var gz = 1; gz < nz; gz++) laneStrip('x', iz0 + gz * cellD + (gz - 0.5) * laneW, ix0, ix1);
    var placed = 0;
    for (var gxi = 0; gxi < nx; gxi++) for (var gzi = 0; gzi < nz; gzi++) {
      var px0 = ix0 + gxi * (cellW + laneW), px1 = px0 + cellW;
      var pz0 = iz0 + gzi * (cellD + laneW), pz1 = pz0 + cellD;
      var pw = cellW, pd = cellD;
      var dep = Math.max(7, Math.min(dMax, Math.min(pw, pd) * (isOld ? 0.32 : 0.27)));
      var o = { wMin: Math.min(cfg.wMin || 12, isOld ? 8 : 12), wMax: Math.min(cfg.wMax || 22, isOld ? 14 : 21), dMin: dep, dMax: dep, hMin: (cfg.hMin || 9) * 0.92, hMax: cfg.hMax || 22, maxDepth: dep };
      var sp = (cfg.shop || 0) * (isOld ? 0.8 : 0.35);
      if (pd >= 22) {
        rowBuildings(px0 + 0.3, px1 - 0.3, pz0, 1, 'x', o, rng, styles, sp * 0.5, fp);
        rowBuildings(px0 + 0.3, px1 - 0.3, pz1, -1, 'x', o, rng, styles, sp * 0.5, fp);
        placed += 2;
      }
      var innerZ0 = pz0 + dep + 1.0, innerZ1 = pz1 - dep - 1.0;
      if (pw >= 26 && innerZ1 - innerZ0 >= 7) {
        var o2 = { wMin: o.wMin, wMax: o.wMax, dMin: dep, dMax: dep, hMin: o.hMin, hMax: o.hMax, maxDepth: dep };
        rowBuildings(innerZ0, innerZ1, px0, 1, 'z', o2, rng, styles, sp * 0.4, fp);
        rowBuildings(innerZ0, innerZ1, px1, -1, 'z', o2, rng, styles, 0, fp);
        placed += 2;
      }
      var cx0 = px0 + dep + 1.6, cx1 = px1 - dep - 1.6, cz0 = pz0 + dep + 1.6, cz1 = pz1 - dep - 1.6;
      // R46：城区内院不再大多留成绿地/广场——方岛是高密度城区，内芯 84% 补成方正贴合的小高层/住宅楼，
      // 楼与楼只留 1.2~2m 巷缝，俯视地图几乎看不到成片空绿地。少数（16%）仍留小院/停车作透气。
      if (cx1 - cx0 >= 11 && cz1 - cz0 >= 11 && !rectHitsExcl(cx0, cx1, cz0, cz1)) {
        var iw2 = cx1 - cx0, id2 = cz1 - cz0;
        if (rng() < 0.84) {
          var splits = [];
          if (iw2 >= id2 && iw2 >= 27) {
            var halfW = (iw2 - 1.6) / 2;
            splits.push({ x: cx0 + halfW / 2, z: (cz0 + cz1) / 2, w: halfW, d: id2 - 1.0 });
            splits.push({ x: cx1 - halfW / 2, z: (cz0 + cz1) / 2, w: halfW, d: id2 - 1.0 });
          } else if (id2 > iw2 && id2 >= 27) {
            var halfD = (id2 - 1.6) / 2;
            splits.push({ x: (cx0 + cx1) / 2, z: cz0 + halfD / 2, w: iw2 - 1.0, d: halfD });
            splits.push({ x: (cx0 + cx1) / 2, z: cz1 - halfD / 2, w: iw2 - 1.0, d: halfD });
          } else {
            splits.push({ x: (cx0 + cx1) / 2, z: (cz0 + cz1) / 2, w: iw2 - 1.0, d: id2 - 1.0 });
          }
          for (var spI = 0; spI < splits.length; spI++) {
            var spB = splits[spI];
            if (isExcluded(spB.x, spB.z, spB.w, spB.d)) continue;
            var spStyle = styles[Math.floor(rng() * styles.length)];
            var spH = (cfg.hMin || 9) + rng() * ((cfg.hMax || 22) - (cfg.hMin || 9));
            if (spStyle === 'office') spH *= (1.15 + rng() * 0.35);
            var face = spB.w >= spB.d ? (rng() < 0.5 ? 'N' : 'S') : (rng() < 0.5 ? 'W' : 'E');
            C.addBuilding({ x: spB.x, z: spB.z, w: spB.w, d: spB.d, h: spH, style: spStyle, tone: Math.floor(rng() * 6), shop: (rng() < sp * 0.5) ? face : null, doorSide: face });
            fp.push({ x: spB.x, z: spB.z, w: spB.w, d: spB.d });
          }
          placed += 2;
        } else {
          fillCourtyard(cx0, cx1, cz0, cz1, cfg, rng, styles, fp);
        }
      }
    }
    return placed > 0;
  }

  // R15：街区若被道路从中间穿过，先在道路两侧切开，再逐块填充
  // （旧逻辑只保留面积大的一侧，另一侧整片空着 → 俯视时是大块灰色空地）
  function fillBlock(x0, x1, z0, z1, cfg) {
    var parts = [{ x0: x0, x1: x1, z0: z0, z1: z1 }];
    var roads = XF.data.roads || [];
    for (var ri = 0; ri < roads.length; ri++) {
      var r = roads[ri], half = roadHalf(r), next = [];
      for (var pi = 0; pi < parts.length; pi++) {
        var p = parts[pi];
        if (r.dir === 'ew') {
          if (r.to < p.x0 - 2 || r.from > p.x1 + 2) { next.push(p); continue; }
          if (r.pos > p.z0 + 1 && r.pos < p.z1 - 1) {
            next.push({ x0: p.x0, x1: p.x1, z0: p.z0, z1: r.pos - half });
            next.push({ x0: p.x0, x1: p.x1, z0: r.pos + half, z1: p.z1 });
          } else next.push(p);
        } else {
          if (r.to < p.z0 - 2 || r.from > p.z1 + 2) { next.push(p); continue; }
          if (r.pos > p.x0 + 1 && r.pos < p.x1 - 1) {
            next.push({ x0: p.x0, x1: r.pos - half, z0: p.z0, z1: p.z1 });
            next.push({ x0: r.pos + half, x1: p.x1, z0: p.z0, z1: p.z1 });
          } else next.push(p);
        }
      }
      parts = next;
    }
    parts.forEach(function (p) { _fillBlock(p.x0, p.x1, p.z0, p.z1, cfg); });
    if (_flushFn) _flushFn(false);
  }
  function _fillBlock(x0, x1, z0, z1, cfg) {
    var sb0 = snapBlockToRoads(x0, x1, z0, z1); x0 = sb0.x0; x1 = sb0.x1; z0 = sb0.z0; z1 = sb0.z1;
    if (x1 - x0 < 18 || z1 - z0 < 18) return;
    var rng = U.rng(cfg.seed || 1234);
    var fp = [];
    var styles = cfg.styles || ['residential'];
    var dMin = cfg.dMin || 12, dMax = cfg.dMax || 18;
    var wMin = cfg.wMin || 12, wMax = cfg.wMax || 24;
    var hMin = cfg.hMin || 9, hMax = cfg.hMax || 24;
    var shopProb = cfg.shop === undefined ? 0 : cfg.shop;
    var bw = x1 - x0, bd = z1 - z0;
    var edges = cfg.edges || 'nsew';
    var sides = [];
    if (edges.indexOf('n') >= 0) sides.push({ s: 'N', ax: 'x', a0: x0, a1: x1, fixed: z0, dir: 1 });
    if (edges.indexOf('s') >= 0) sides.push({ s: 'S', ax: 'x', a0: x0, a1: x1, fixed: z1, dir: -1 });
    if (edges.indexOf('w') >= 0) sides.push({ s: 'W', ax: 'z', a0: z0, a1: z1, fixed: x0, dir: 1 });
    if (edges.indexOf('e') >= 0) sides.push({ s: 'E', ax: 'z', a0: z0, a1: z1, fixed: x1, dir: -1 });

    sides.forEach(function (sd) {
      var len = sd.a1 - sd.a0;
      var cur = sd.a0 + 1.5;
      while (cur < sd.a1 - 8) {
        var w = wMin + rng() * (wMax - wMin);
        if (cur + w > sd.a1 - 1.5) w = sd.a1 - 1.5 - cur;
        if (w < 6) break;
        var d = dMin + rng() * (dMax - dMin);
        var h = hMin + rng() * (hMax - hMin);
        // 偶尔留个人行过道 / 小块空地
        if (rng() < 0.08) { cur += w * 0.4 + 2; continue; }
        var mid = cur + w / 2;
        var setback = rng() < 0.25 ? rng() * 1.6 : 0;
        var bx, bz;
        if (sd.ax === 'x') { bx = mid; bz = sd.fixed + sd.dir * (d / 2 + setback); }
        else { bz = mid; bx = sd.fixed + sd.dir * (d / 2 + setback); }
        cur += w + (rng() < 0.3 ? 1.2 + rng() * 1.2 : 0.35);
        if (isExcluded(bx, bz, w, d)) continue;
        var style = styles[Math.floor(rng() * styles.length)];
        var shop = null;
        if (shopProb > 0 && rng() < shopProb) shop = sd.s;
        var hh = h;
        if (style === 'office') hh = h * (1.25 + rng() * 0.5);
        C.addBuilding({ x: bx, z: bz, w: w, d: d, h: hh, style: style, tone: Math.floor(rng() * 6), shop: shop, doorSide: sd.s });
        fp.push({ x: bx, z: bz, w: w, d: d });
      }
    });

    // 内芯高楼（大气层：让天际线有起伏）—— 内部细分模式下改由小地块高楼自然形成
    if (cfg.inner === false && cfg.core !== false && bw > 60 && bd > 60) {
      var cx0 = x0 + 20, cx1 = x1 - 20, cz0 = z0 + 20, cz1 = z1 - 20;
      var towers = cfg.towers === undefined ? 2 : cfg.towers;
      for (var t = 0; t < towers; t++) {
        var tw = 16 + rng() * 14, td = 16 + rng() * 14;
        var tx = cx0 + tw / 2 + rng() * Math.max(1, cx1 - cx0 - tw);
        var tz = cz0 + td / 2 + rng() * Math.max(1, cz1 - cz0 - td);
        if (isExcluded(tx, tz, tw, td)) continue;
        var th = (hMax * 1.1) + rng() * hMax * 0.9;
        var st = cfg.coreStyle || (styles.indexOf('office') >= 0 ? 'office' : styles[0]);
        C.addBuilding({ x: tx, z: tz, w: tw, d: td, h: th, style: st, tone: Math.floor(rng() * 3), shop: cfg.coreShop && rng() < 0.5 ? (rng() < 0.5 ? 'S' : 'N') : null, door: false });
        fp.push({ x: tx, z: tz, w: tw, d: td });
      }
    }

    // 街区内部：小地块（巷子 + 四周楼 + 小院）
    var didSub = false;
    if (cfg.inner !== false) didSub = subdivideInterior(x0, x1, z0, z1, cfg, rng, styles, fp);
    if (!didSub && bw > 42 && bd > 42) {
      var m = 13;
      if (x1 - x0 > 2 * m + 12 && z1 - z0 > 2 * m + 12 && !rectHitsExcl(x0 + m, x1 - m, z0 + m, z1 - m)) { fillCourtyard(x0 + m, x1 - m, z0 + m, z1 - m, cfg, rng, styles, fp); }
    }
  }

  // ---------- 路网 ----------
  C.intersections = [];
  function roadCrossings(road) {
    // 返回这条路上与它相交的另向道路的坐标（沿路方向）
    var out = [];
    var roads = XF.data.roads;
    for (var i = 0; i < roads.length; i++) {
      var o = roads[i];
      if (o.dir === road.dir) continue;
      if (o.dir === 'ns') {
        if (road.dir === 'ew' && o.pos > road.from + 2 && o.pos < road.to - 2 && road.pos > o.from - 2 && road.pos < o.to + 2) out.push({ pos: o.pos, other: o });
      } else {
        if (o.pos > road.from + 2 && o.pos < road.to - 2 && road.pos > o.from - 2 && road.pos < o.to + 2) out.push({ pos: o.pos, other: o });
      }
    }
    out.sort(function (a, b) { return a.pos - b.pos; });
    return out;
  }

  function buildRoad(road) {
    var isEW = road.dir === 'ew';
    var len = road.to - road.from, hw = road.hw, W = hw * 2;
    var cx = isEW ? (road.from + road.to) / 2 : road.pos;
    var cz = isEW ? road.pos : (road.from + road.to) / 2;
    var y = isEW ? 0.02 : 0.026;

    // 沥青路面
    var g = new THREE.PlaneGeometry(len, W, 1, 1);
    var uv = g.attributes.uv;
    for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 7, uv.getY(i) * W / 7);
    g.rotateX(-Math.PI / 2);
    if (!isEW) g.rotateY(Math.PI / 2); // 平面转过来后原本的 x 长度方向变成了 z？rotateY(PI/2) 会把 x 变成 -z
    g.translate(cx, y, cz);
    batch('asphalt').push(g);

    var crosses = roadCrossings(road);
    var isMain = !!road.main;
    var laneW = (hw - 1.6) / Math.max(1, road.lanes / 2);
    // 边线（白色实线）
    var lineGeoms = batch('lineWhite');
    // R38：路口分段——边线/人行道/路沿草带不再横穿十字路口（以前草带直接叠在相交道路的沥青上）
    var bandSegs = [];
    var prevB = road.from;
    for (var cb = 0; cb < crosses.length; cb++) {
      var xb = crosses[cb].pos, gb = crosses[cb].other.hw + 0.4;
      if (xb - gb > prevB) bandSegs.push([prevB, xb - gb]);
      prevB = Math.max(prevB, xb + gb);
    }
    if (road.to > prevB) bandSegs.push([prevB, road.to]);
    [-1, 1].forEach(function (sgn) {
      var lw = 0.16;
      var off = sgn * (hw - 0.45);
      bandSegs.forEach(function (sg2) {
        var L2 = sg2[1] - sg2[0]; if (L2 < 1) return;
        var mid2 = (sg2[0] + sg2[1]) / 2;
        var lg = new THREE.PlaneGeometry(L2, lw);
        lg.rotateX(-Math.PI / 2);
        if (!isEW) lg.rotateY(Math.PI / 2);
        lg.translate(isEW ? mid2 : road.pos + off, y + 0.012, isEW ? road.pos + off : mid2);
        lineGeoms.push(lg);
      });
    });

    // 中央隔离带 / 双黄线（分段，避开路口）
    var segs = [];
    var prev = road.from + 0.5;
    for (var c = 0; c < crosses.length; c++) {
      var xs = crosses[c].pos;
      var gap = crosses[c].other.hw + 7.5;
      if (xs - gap > prev) segs.push([prev, xs - gap]);
      prev = xs + gap;
    }
    if (road.to - 0.5 > prev) segs.push([prev, road.to - 0.5]);

    var yel = batch('lineYellow'), green = batch('medianGreen'), curb = batch('curb');
    segs.forEach(function (sg) {
      var a = sg[0], b = sg[1], L = b - a, mid = (a + b) / 2;
      if (L < 3) return;
      if (isMain) {
        // 中央隔离带：路缘石 + 绿篱
        var mw = road.lanes >= 8 ? 1.5 : 1.2;
        var mg = new THREE.BoxGeometry(isEW ? L : mw, 0.26, isEW ? mw : L);
        mg.translate(isEW ? mid : road.pos, y + 0.13, isEW ? road.pos : mid);
        curb.push(mg);
        var hg = new THREE.BoxGeometry(isEW ? L - 0.4 : mw - 0.4, 0.5, isEW ? mw - 0.4 : L - 0.4);
        hg.translate(isEW ? mid : road.pos, y + 0.4, isEW ? road.pos : mid);
        green.push(hg);
        // 中央绿化带碰撞：0.65m 高的绿篱挡住行人与相机，不再穿进绿化带里
        try { if (XF.world && XF.world.addBox) { if (isEW) XF.world.addBox(mid, road.pos, L, mw, 0, 0.64, 'median'); else XF.world.addBox(road.pos, mid, mw, L, 0, 0.64, 'median'); } } catch (e) { }
      } else {
        // 双黄线
        [-0.18, 0.18].forEach(function (o) {
          var lg2 = new THREE.PlaneGeometry(L, 0.13);
          lg2.rotateX(-Math.PI / 2);
          if (!isEW) lg2.rotateY(Math.PI / 2);
          lg2.translate(isEW ? mid : road.pos + o, y + 0.012, isEW ? road.pos + o : mid);
          yel.push(lg2);
        });
      }
      // 车道虚线（白色）
      var bounds = Math.floor(road.lanes / 2) - 1; // 每方向车道分界线数
      for (var k = 0; k < bounds; k++) {
        [-1, 1].forEach(function (sgn) {
          var off = sgn * (1.5 + (k + 1) * laneW - laneW * 0.5 + laneW * 0.5 - 0.0); // 车道边界
          // 简化：边界在 1.4 + (k+1)*laneW（从中心向外）
          off = sgn * (1.45 + (k + 1) * laneW);
          var dashL = 2.6, gapL = 5.4, p = a + 2;
          while (p + dashL < b - 2) {
            var dg = new THREE.PlaneGeometry(dashL, 0.12);
            dg.rotateX(-Math.PI / 2);
            if (!isEW) dg.rotateY(Math.PI / 2);
            dg.translate(isEW ? p + dashL / 2 : road.pos + off, y + 0.011, isEW ? road.pos + off : p + dashL / 2);
            lineGeoms.push(dg);
            p += dashL + gapL;
          }
        });
      }
    });

    // 斑马线与停止线（在每个路口）
    crosses.forEach(function (cr) {
      var x = cr.pos, z = road.pos;
      var ohw = cr.other.hw;
      // 这条路方向上的两处斑马线：沿路方向距离路口 ohw+3
      [-1, 1].forEach(function (sgn) {
        var cpos = (road.pos, (isEW ? x : z)) + sgn * (ohw + 4.2);
        if (cpos < road.from + 2 || cpos > road.to - 2) return;
        // 条纹：宽 0.55 × 长 3.6，沿道路横向排布
        var n = Math.floor((hw * 2 - 1.2) / 1.25);
        for (var q = 0; q < n; q++) {
          var o = -hw + 0.9 + q * 1.25;
          var zg = new THREE.PlaneGeometry(isEW ? 3.8 : 0.6, isEW ? 0.6 : 3.8);
          zg.rotateX(-Math.PI / 2);
          zg.translate(isEW ? cpos : road.pos + o, y + 0.013, isEW ? road.pos + o : cpos);
          lineGeoms.push(zg);
        }
        // 停止线
        var sl = new THREE.PlaneGeometry(isEW ? 0.3 : hw - 1.4, isEW ? hw - 1.4 : 0.3);
        sl.rotateX(-Math.PI / 2);
        sl.translate(isEW ? cpos + sgn * 2.6 : road.pos + sgn * (hw * 0.5 + 0.4), y + 0.013, isEW ? road.pos + sgn * (hw * 0.5 + 0.4) : cpos + sgn * 2.6);
        lineGeoms.push(sl);
      });
    });

    // 人行道（两侧）：宽 4.2m
    var swW = 4.2;
    var swG = batch('sidewalk'), curbG = batch('curb'), grassG = batch('roadGrass'), edgeG = batch('edgeBlend');
    [-1, 1].forEach(function (sgn) {
      var off = sgn * (hw + swW / 2);
      bandSegs.forEach(function (sg2) {
        var L2 = sg2[1] - sg2[0]; if (L2 < 1.2) return;
        var mid2 = (sg2[0] + sg2[1]) / 2;
        var sg = new THREE.PlaneGeometry(L2, swW);
        var suv = sg.attributes.uv;
        for (var u = 0; u < suv.count; u++) suv.setXY(u, suv.getX(u) * L2 / 3.2, suv.getY(u) * swW / 3.2);
        sg.rotateX(-Math.PI / 2);
        if (!isEW) sg.rotateY(Math.PI / 2);
        sg.translate(isEW ? mid2 : road.pos + off, 0.14, isEW ? road.pos + off : mid2);
        swG.push(sg);
        // 路缘石（高出人行道一点点）
        var cg = new THREE.BoxGeometry(isEW ? L2 : 0.24, 0.18, isEW ? 0.24 : L2);
        cg.translate(isEW ? mid2 : road.pos + sgn * (hw + 0.12), 0.1, isEW ? road.pos + sgn * (hw + 0.12) : mid2);
        curbG.push(cg);
        // 路沿绿化带（外侧 1.1m 宽的窄绿化带）
        var goff = sgn * (hw + swW - 0.55);
        var gg = new THREE.PlaneGeometry(L2, 1.1);
        var guv = gg.attributes.uv;
        for (var v2 = 0; v2 < guv.count; v2++) guv.setXY(v2, guv.getX(v2) * L2 / 2.2, guv.getY(v2) * 0.5);
        gg.rotateX(-Math.PI / 2);
        if (!isEW) gg.rotateY(Math.PI / 2);
        gg.translate(isEW ? mid2 : road.pos + goff, 0.195, isEW ? road.pos + goff : mid2);
        grassG.push(gg);
        // R66：把绿化带登记为草叶生成区（路沿 1.1m 窄草带）
        if (C.lawns) {
          // R98：路沿草带收窄到 0.34m 半宽（草叶本身会外倾 ~0.3m，放宽了就会长到人行道上，
          // 用户截图「草会蔓延到街上」）——视觉草带仍 1.1m 宽，但生成区只占中间 0.68m。
          var vw = 0.34;
          if (isEW) C.lawns.push({ x0: mid2 - L2 / 2, x1: mid2 + L2 / 2, z0: road.pos + goff - vw, z1: road.pos + goff + vw, y: 0.2, kind: 'verge' });
          else C.lawns.push({ x0: road.pos + goff - vw, x1: road.pos + goff + vw, z0: mid2 - L2 / 2, z1: mid2 + L2 / 2, y: 0.2, kind: 'verge' });
        }
        // R50：人行道↔草带、草带↔外侧地面的柔和过渡带（土色/阴影渐隐0.2m，不再一刀切）
        [[hw + swW - 1.1, 0.56, 0.201], [hw + swW, 0.82, 0.2005]].forEach(function (eb) {
          var bg = new THREE.PlaneGeometry(L2, eb[1]);
          bg.rotateX(-Math.PI / 2);
          if (!isEW) bg.rotateY(Math.PI / 2);
          var bo = sgn * eb[0];
          bg.translate(isEW ? mid2 : road.pos + bo, eb[2], isEW ? road.pos + bo : mid2);
          edgeG.push(bg);
        });
      });
    });

    // 行道树与路灯（沿人行道，避开路口与特殊区）
    var step = road.lanes >= 6 ? 16 : 22;
    var side = 1;
    for (var p2 = road.from + 14; p2 < road.to - 12; p2 += step) {
      var nearCross = false;
      for (var cc = 0; cc < crosses.length; cc++) if (Math.abs(p2 - crosses[cc].pos) < crosses[cc].other.hw + 9) { nearCross = true; break; }
      if (nearCross) continue;
      var tx = isEW ? p2 : road.pos + side * (hw + 1.25);
      var tz = isEW ? road.pos + side * (hw + 1.25) : p2;
      if (isExcluded(tx, tz, 2, 2)) { side = -side; continue; }
      if ((Math.round(p2 / step) % 2) === 0) {
        P.addTree(tx, tz, 0.9 + ((Math.abs(Math.floor(p2 * 7 + road.pos)) % 5) * 0.06));
      } else {
        // 路灯：R96 与行道树同一条人行道中线（hw + 1.25），不再插进车行道边
        // （原来写 hw + 0.85，杆子落在路缘石内侧 = 车道上，用户截图「电线杆子插车道上」）
        var rot = isEW ? (side > 0 ? Math.PI : 0) : (side > 0 ? Math.PI / 2 : -Math.PI / 2);
        P.addLamp(tx, tz, rot);
      }
      // 偶发垃圾桶/消防栓
      var hsh = U.hash(road.id + p2);
      if (hsh % 11 === 0) P.addBin(isEW ? p2 + 3 : road.pos + side * (hw + 2.9), isEW ? road.pos + side * (hw + 2.9) : p2 + 3);
      if (hsh % 23 === 0) P.addHydrant(isEW ? p2 - 2 : road.pos + side * (hw + 0.6), isEW ? road.pos + side * (hw + 0.6) : p2 - 2);
      side = -side;
    }
  }

  // ---------- 地标建筑 ----------
  C.addLandmark = function (b) { C.landmarks[b.id] = b; };

  function buildSpecial() {
    // R80：环岛线 8 座车站 + 方岛中央真空站，站前清出 26m 广场并铺装——
    // 之前居民楼直接贴着站台盖，坐在车里/站在站台上看过去全是楼，车站像不存在
    [[-790, 250], [-620, 700], [20, 1100], [600, 1000], [930, 300], [620, -490], [250, -60], [-60, 30], [-7, -250]].forEach(function (st) {
      C.exclRect(st[0] - 26, st[0] + 26, st[1] - 26, st[1] + 26);
      var cg0 = new THREE.CircleGeometry(24, 36);
      (function () {
        var u0 = cg0.attributes.uv;
        for (var ui = 0; ui < u0.count; ui++) u0.setXY(ui, u0.getX(ui) * 24 / 5.5, u0.getY(ui) * 24 / 5.5);
      })();
      batch('courtPave').push(cg0.rotateX(-Math.PI / 2).translate(st[0], 0.055, st[1]));
      batch('fStone').push(new THREE.RingGeometry(24, 24.7, 40).rotateX(-Math.PI / 2).translate(st[0], 0.06, st[1]));
      // R97：R80 把这 9 个站前广场清出了 26m 的大块地，但排除区以外一圈（半径 24.7~25.5m 的
      // 绿化环带）没有任何草坪登记 → 站前看起来是一整片光秃秃的灰地皮（用户截图「真空管道列车站
      // 前面有一片地完全不会长草」）。这里在石环外补一圈草坪环带（32 段，每段一个草坪矩形）。
      if (C.lawns) {
        var RING_IN = 24.9, RING_OUT = 25.9, SEG = 36;
        for (var sgi = 0; sgi < SEG; sgi++) {
          var a0 = sgi / SEG * Math.PI * 2, a1 = (sgi + 1) / SEG * Math.PI * 2;
          var mx0 = st[0] + Math.cos(a0) * RING_OUT, mz0 = st[1] + Math.sin(a0) * RING_OUT;
          var mx1 = st[0] + Math.cos(a1) * RING_OUT, mz1 = st[1] + Math.sin(a1) * RING_OUT;
          // 用外接矩形近似（36 段足够小，边角落在铺装外也能接受；草坪矩形精度≤2%）
          C.lawns.push({
            x0: Math.min(mx0, mx1) - 1.0, x1: Math.max(mx0, mx1) + 1.0,
            z0: Math.min(mz0, mz1) - 1.0, z1: Math.max(mz0, mz1) + 1.0,
            y: 0.062, kind: 'lawn'
          });
        }
        // 补一块圆心绿岛（广场正中央圆形花坛外圈），让站前不全是光板
        C.lawns.push({ x0: st[0] - 3.2, x1: st[0] + 3.2, z0: st[1] - 3.2, z1: st[1] + 3.2, y: 0.066, kind: 'lawn' });
      }
    });
    // 便利店（-945, 345）
    C.exclRect(-990, -900, 300, 380);
    C.addBuilding({ x: -945, z: 345, w: 17, d: 18, h: 5.0, style: 'shop', tone: 0, shop: 'S', shopName: '便利店' });
    addSignQuad(-945, 5.6, 354.4, 8, 1.0, 'S', '便利方 · 24H');
    C.addLandmark({ id: 'convenience', x: -945, z: 345, door: [-945, 355.2] });

    // 比多饭（-902, 345）
    C.exclRect(-935, -862, 305, 380);
    C.addBuilding({ x: -898, z: 345, w: 17, d: 18, h: 5.2, style: 'shop', tone: 1, shop: 'S' });
    addSignQuad(-898, 5.8, 354.4, 9, 1.1, 'S', '比多饭·咖喱炸鸡');
    C.addLandmark({ id: 'biduofan', x: -898, z: 345, door: [-898, 355.2] });

    // 方岛学院（620, -640 以北）
    C.exclRect(535, 900, -800, -606);
    var sb = { b: new THREE.Group() };
    // 主教学楼：正面朝南（校门在南）；R22 真门 + 专属室内（rb_c02.js 注册）
    C.addBuilding({ x: 620, z: -725, w: 96, d: 26, h: 17.5, style: 'school', tone: 0, door: true });
    addSignQuad(620, 15.2, -712.0, 26, 2.4, 'S', '方岛学院 · 小学部');
    C.addBuilding({ x: 620, z: -725, w: 36, d: 30, h: 22, style: 'school', tone: 1, door: true });
    // 侧翼楼（图书馆/食堂）
    C.addBuilding({ x: 720, z: -680, w: 20, d: 46, h: 12, style: 'school', tone: 2, door: true });
    C.addBuilding({ x: 540, z: -700, w: 18, d: 30, h: 10, style: 'school', tone: 2, door: true });
    // 校门（拱门柱）
    var gateB = new XF.world.Builder();
    gateB.box(1.4, 6.5, 1.4, 596, 3.25, -606); gateB.box(1.4, 6.5, 1.4, 644, 3.25, -606); gateB.box(50, 1.4, 1.6, 620, 6.9, -606);
    batch('gateWhite').push(gateB.geoms[0], gateB.geoms[1], gateB.geoms[2]);
    XF.world.addBox(596, -606, 1.5, 1.5, 0, 6.5, 'col');
    XF.world.addBox(644, -606, 1.5, 1.5, 0, 6.5, 'col');
    addSignQuad(620, 6.9, -605.1, 14, 1.2, 'S', '方岛学院');
    // 教学楼入口门廊（雨棚 + 立柱 + 台阶；R22 真门洞/门扇/门厅由核心真实立面与 rb_c02 专属室内提供，不再叠假门框假门片）
    var entB = new XF.world.Builder();
    entB.box(12.4, 0.4, 3.4, 620, 4.7, -709.7);           // 雨棚
    entB.box(0.5, 4.6, 0.5, 614.4, 2.3, -708.6);         // 立柱
    entB.box(0.5, 4.6, 0.5, 625.6, 2.3, -708.6);
    entB.box(11, 0.22, 1.5, 620, 0.11, -708.9);          // 台阶
    batch('gateWhite').push(entB.geoms[0], entB.geoms[1], entB.geoms[2], entB.geoms[3]);
    addSignQuad(620, 3.95, -711.2, 7.6, 0.75, 'S', '教学楼 · 五（3）班');
    addSignQuad(620, 5.0, -707.94, 3.2, 0.5, 'S', '博学楼');
    // 校园边界：小说里学院是开放式的、像小城镇，没有围墙——改成一道齐腰绿篱 + 行道树，
    // 视线能直接看进校园里，只有低矮的绿化带做边界（不再是 1.8m 的水泥墙）。
    batch('hedge').push(new THREE.BoxGeometry(60, 0.95, 0.9).translate(570, 0.48, -606.5));
    batch('hedge').push(new THREE.BoxGeometry(60, 0.95, 0.9).translate(670, 0.48, -606.5));
    for (var hgx = 543; hgx <= 697; hgx += 7.6) if (Math.abs(hgx - 620) > 4) P.addTree(hgx, -604.2, 0.86 + (hgx % 5) * 0.02);
    XF.world.addBox(570, -606.5, 60, 1.0, -1, 0.95); XF.world.addBox(670, -606.5, 60, 1.0, -1, 0.95);
    // R101：学校原来只有 0.95m 的绿篱，一抬腿就翻出去（用户：「所有学校都没有护栏，是想让学生逃课吗？」）。
    // 沿校园南侧（校门两侧）加 1.8m 铁艺护栏：横梁 + 竖栅 + 立柱，校门两侧各留门洞（进出走校门）。
    (function () {
      var railMat = batch('metal'), FZ = -606.0, H = 1.85;
      var spans = [[540, 595.2], [644.8, 700]];
      spans.forEach(function (sp) {
        var x0 = sp[0], x1 = sp[1], len = x1 - x0, mid = (x0 + x1) / 2;
        // 上下横梁
        railMat.push(new THREE.BoxGeometry(len, 0.09, 0.09).translate(mid, 1.78, FZ));
        railMat.push(new THREE.BoxGeometry(len, 0.07, 0.07).translate(mid, 0.95, FZ));
        // 竖栅（间距 0.35m，细杆）
        var n = Math.max(2, Math.round(len / 0.35));
        for (var r = 0; r <= n; r++) {
          var rx = x0 + (len * r) / n;
          railMat.push(new THREE.BoxGeometry(0.045, H - 0.95, 0.045).translate(rx, 0.95 + (H - 0.95) / 2, FZ));
        }
        // 立柱（间距 4m）
        var np = Math.max(1, Math.round(len / 4));
        for (var p = 0; p <= np; p++) {
          var px = x0 + (len * p) / np;
          railMat.push(new THREE.BoxGeometry(0.12, H + 0.12, 0.12).translate(px, (H + 0.12) / 2, FZ));
          railMat.push(new THREE.BoxGeometry(0.2, 0.14, 0.2).translate(px, H + 0.08, FZ));
        }
        XF.world.addBox(mid, FZ, len, 0.3, -1, H, 'school_fence');
      });
      // 东侧（沿操场）与北侧同样加护栏，别从侧面包抄
      var sideLen = 100, sideX = 700;
      railMat.push(new THREE.BoxGeometry(0.09, 0.09, sideLen).translate(sideX, 1.78, -656));
      railMat.push(new THREE.BoxGeometry(0.07, 0.07, sideLen).translate(sideX, 0.95, -656));
      for (var sz = 0; sz <= Math.round(sideLen / 0.35); sz++) railMat.push(new THREE.BoxGeometry(0.045, H - 0.95, 0.045).translate(sideX, 0.95 + (H - 0.95) / 2, -606 - sz * 0.35));
      XF.world.addBox(sideX, -656, 0.3, sideLen, -1, H, 'school_fence');
      var backLen = 160, backZ = -706;
      railMat.push(new THREE.BoxGeometry(backLen, 0.09, 0.09).translate(620, 1.78, backZ));
      railMat.push(new THREE.BoxGeometry(backLen, 0.07, 0.07).translate(620, 0.95, backZ));
      for (var bx2 = 0; bx2 <= Math.round(backLen / 0.35); bx2++) railMat.push(new THREE.BoxGeometry(0.045, H - 0.95, 0.045).translate(540 + bx2 * 0.35, 0.95 + (H - 0.95) / 2, backZ));
      XF.world.addBox(620, backZ, backLen, 0.3, -1, H, 'school_fence');
      // 侧门（保留人行出入口，从校门进）
      railMat.push(new THREE.BoxGeometry(0.12, H + 0.12, 0.12).translate(540, (H + 0.12) / 2, FZ));
      railMat.push(new THREE.BoxGeometry(0.12, H + 0.12, 0.12).translate(700, (H + 0.12) / 2, FZ));
    })();
    // 操场（东侧）
    var track = new THREE.PlaneGeometry(120, 70); track.rotateX(-Math.PI / 2); track.translate(770, 0.03, -650); batch('track').push(track);
    var field = new THREE.PlaneGeometry(84, 42); field.rotateX(-Math.PI / 2); field.translate(770, 0.05, -650); batch('field').push(field);
    // R89：操场草坪也接入草叶系统（修剪短草）
    if (C.lawns) C.lawns.push({ x0: 728, x1: 812, z0: -671, z1: -629, y: 0.06, kind: 'field' });
    // 旗杆
    batch('gateWhite').push(new THREE.CylinderGeometry(0.1, 0.14, 12, 6).translate(770, 6, -690));
    // 体育馆群：R22 真玻璃环带（透明玻璃 + 一圈真立柱分格 + 上下横梁），玻璃后可见馆内实景；朝南真门厅可走进
    (function () {
      var gyms = [
        [664, -772, 15.5, 0, '篮球馆'],
        [868, -706, 12.5, 1, '游泳馆'],
        [880, -770, 10.0, 2, '羽排馆']
      ];
      var st = batch('stStone'), dkg = batch('stDarkGray'), mt = batch('metal'), gl = batch('tunnelGlass'), wd = batch('wood'), wh = batch('gateWhite'), pd = batch('pond');
      gyms.forEach(function (q) {
        var gx = q[0], gz = q[1], gr = q[2], gtype = q[3], gname = q[4];
        // 基座 / 穹顶 / 顶帽
        var base = new THREE.CylinderGeometry(gr + 1.1, gr + 1.5, 1.5, 26); base.translate(gx, 0.75, gz); st.push(base);
        var dome = new THREE.SphereGeometry(gr, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2);
        dome.scale(1, 0.82, 1); dome.translate(gx, 2.35, gz); st.push(dome);
        var cap = new THREE.CylinderGeometry(1.1, 1.5, 0.9, 10); cap.translate(gx, 2.35 + gr * 0.82 + 0.3, gz); mt.push(cap);
        // 真实玻璃环带：透明玻璃筒壁 + 一圈真立柱分格 + 上下横梁
        var band = new THREE.CylinderGeometry(gr, gr, 1.05, 26, 1, true); band.translate(gx, 1.85, gz); gl.push(band);
        var nPost = Math.max(10, Math.round(gr));
        for (var p = 0; p < nPost; p++) {
          var a = p / nPost * Math.PI * 2;
          var px = gx + Math.cos(a) * gr, pz = gz + Math.sin(a) * gr;
          var post = new THREE.BoxGeometry(0.16, 1.1, 0.16); post.rotateY(-a); post.translate(px, 1.85, pz); mt.push(post);
        }
        var railT = new THREE.CylinderGeometry(gr + 0.02, gr + 0.02, 0.09, 26, 1, true); railT.translate(gx, 2.38, gz); mt.push(railT);
        var railB = new THREE.CylinderGeometry(gr + 0.02, gr + 0.02, 0.09, 26, 1, true); railB.translate(gx, 1.32, gz); mt.push(railB);

        // 馆内实景（透过玻璃环带可见；三馆不同）
        if (gtype === 0) {
          // 篮球馆：木地板 + 南北两篮架 + 东侧看台
          var fl = new THREE.CylinderGeometry(gr * 0.9, gr * 0.9, 0.06, 24); fl.translate(gx, 0.03, gz); wd.push(fl);
          [-1, 1].forEach(function (sd) {
            var hx = gx + sd * gr * 0.55, hz = gz;
            var pole = new THREE.CylinderGeometry(0.11, 0.13, 3.1, 8); pole.translate(hx, 1.55, hz); mt.push(pole);
            var bb = new THREE.BoxGeometry(1.7, 1.05, 0.1); bb.translate(hx - sd * 0.35, 2.65, hz); wh.push(bb);
            var rim = new THREE.BoxGeometry(0.5, 0.06, 0.35); rim.translate(hx - sd * 0.7, 2.35, hz); mt.push(rim);
          });
          for (var bk = 0; bk < 3; bk++) {
            var bl = new THREE.BoxGeometry(1.2, 0.28, 2.6); bl.translate(gx + gr * 0.62, 0.14 + bk * 0.26, gz); dkg.push(bl);
          }
        } else if (gtype === 1) {
          // 游泳馆：池水 + 泳道绳 + 西跳台
          var water = new THREE.CylinderGeometry(gr * 0.82, gr * 0.82, 0.05, 24); water.translate(gx, 0.06, gz); pd.push(water);
          for (var ln = -1; ln <= 1; ln++) {
            var rope = new THREE.BoxGeometry(0.06, 0.06, gr * 1.3); rope.translate(gx + ln * gr * 0.28, 0.22, gz); mt.push(rope);
          }
          var dive = new THREE.BoxGeometry(1.5, 0.85, 1.5); dive.translate(gx - gr * 0.6, 0.43, gz); dkg.push(dive);
          var diveRail = new THREE.BoxGeometry(1.5, 0.1, 0.1); diveRail.translate(gx - gr * 0.6, 1.1, gz - 0.7); mt.push(diveRail);
        } else {
          // 羽排馆：地胶 + 两张网 + 两侧长椅
          var fl2 = new THREE.CylinderGeometry(gr * 0.9, gr * 0.9, 0.06, 24); fl2.translate(gx, 0.03, gz); dkg.push(fl2);
          for (var nt = -1; nt <= 1; nt += 2) {
            var net = new THREE.BoxGeometry(gr * 0.9, 1.25, 0.08); net.translate(gx, 1.05, gz + nt * gr * 0.25); wh.push(net);
          }
          for (var bn = 0; bn < 2; bn++) {
            var bench = new THREE.BoxGeometry(2.2, 0.42, 0.7); bench.translate(gx + (bn ? 1 : -1) * gr * 0.6, 0.21, gz); wd.push(bench);
          }
        }

        // 朝南真入口门厅（前开敞可走进，侧/后墙与门柱碰撞）
        var vw = 4.2, vd = 2.6, vh = 3.1;
        var zF = gz + gr + 1.55;
        var vb = new XF.world.Builder();
        vb.box(vw, 0.12, vd, gx, 0.06, zF - vd / 2);            // 地坪
        vb.box(vw + 0.4, 0.18, vd + 0.2, gx, vh, zF - vd / 2);  // 屋顶
        vb.box(0.18, vh, vd, gx - vw / 2, vh / 2, zF - vd / 2); // 左墙
        vb.box(0.18, vh, vd, gx + vw / 2, vh / 2, zF - vd / 2); // 右墙
        vb.box(vw, vh, 0.18, gx, vh / 2, zF - vd);              // 后墙
        vb.box(0.2, vh, 0.24, gx - vw / 2, vh / 2, zF);         // 前门左柱
        vb.box(0.2, vh, 0.24, gx + vw / 2, vh / 2, zF);         // 前门右柱
        vb.box(vw + 0.2, 0.4, 0.24, gx, vh - 0.2, zF);          // 门楣
        wh.push.apply(wh, vb.geoms);
        // 门厅内：长凳 + 前台
        var vbench = new THREE.BoxGeometry(2.2, 0.42, 0.7); vbench.translate(gx, 0.21, zF - vd + 0.7); wd.push(vbench);
        var vdesk = new THREE.BoxGeometry(1.4, 0.95, 0.6); vdesk.translate(gx + vw / 2 - 1.1, 0.48, zF - vd + 0.7); dkg.push(vdesk);
        // 碰撞：侧墙/后墙/门柱（前门不挡）
        XF.world.addBox(gx - vw / 2, zF - vd / 2, 0.2, vd, -1, vh);
        XF.world.addBox(gx + vw / 2, zF - vd / 2, 0.2, vd, -1, vh);
        XF.world.addBox(gx, zF - vd, vw, 0.2, -1, vh);
        XF.world.addBox(gx - vw / 2, zF, 0.2, 0.24, -1, vh);
        XF.world.addBox(gx + vw / 2, zF, 0.2, 0.24, -1, vh);
        // 穹顶内部围合（场地/看台不进入）
        XF.world.addCircle(gx, gz, gr + 0.3, -1, 2.4, 'gym');
        addSignQuad(gx, 2.9, zF + 0.14, 3.2, 0.6, 'S', gname);
      });
    })();
    // 入口大门（校门交互点）
    C.addLandmark({ id: 'school', x: 620, z: -640, door: [620, -606] });
    // 训练场（820, -400）
    C.exclRect(745, 900, -470, -330);
    var pad = new THREE.PlaneGeometry(130, 90); pad.rotateX(-Math.PI / 2); pad.translate(825, 0.035, -400); batch('asphaltLight').push(pad);
    // 休息棚
    var shed = new XF.world.Builder();
    shed.box(9, 0.25, 5, 790, 3.0, -372); shed.box(0.3, 3.0, 0.3, 786, 1.5, -370); shed.box(0.3, 3.0, 0.3, 794, 1.5, -370);
    shed.box(0.3, 3.0, 0.3, 786, 1.5, -374); shed.box(0.3, 3.0, 0.3, 794, 1.5, -374);
    batch('shedRoof').push.apply(batch('shedRoof'), shed.geoms);
    // 护栏 / 矮堤
    batch('fence').push(new THREE.BoxGeometry(130, 0.9, 0.4).translate(825, 0.5, -456));
    batch('fence').push(new THREE.BoxGeometry(0.4, 0.9, 90).translate(890, 0.5, -400));
    // 考据：小方趣生活1 第5章、小方趣生活2 第73章 驾考训练场 —— 铁丝网围栏、区域标线、白色教练车、休息棚桌椅、隔离墩、石头矮堤（含斜栽彩蛋车）
    (function () {
      var fn = batch('fence'), mt = batch('metal'), wd = batch('wood'), cv = batch('parkCars'), rock = batch('rock');
      // 铁丝网围栏：西墙 + 北墙（既有南墙/东墙保留）
      for (var wp = 0; wp <= 9; wp++) {
        var wz2 = -454 + wp * 13.5;
        mt.push(new THREE.BoxGeometry(0.12, 1.6, 0.12).translate(750, 0.8, wz2));
      }
      fn.push(new THREE.BoxGeometry(0.14, 1.2, 122).translate(750, 0.7, -394));
      for (var np = 0; np <= 10; np++) {
        var nx2 = 752 + np * 13.8;
        mt.push(new THREE.BoxGeometry(0.12, 1.6, 0.12).translate(nx2, 0.8, -334));
      }
      fn.push(new THREE.BoxGeometry(140, 1.2, 0.14).translate(822, 0.7, -334));
      // 区域标线：斑马线（南北向条纹）+ 倒车入库框 + 弯道弧线
      var lw = batch('lineWhite'), ly = batch('lineYellow');
      for (var zp = 0; zp < 6; zp++) {
        lw.push(new THREE.BoxGeometry(4.4, 0.04, 0.7).translate(825, 0.05, -396 + zp * 1.3));
      }
      ly.push(new THREE.BoxGeometry(6.0, 0.04, 0.16).translate(798, 0.05, -424));
      ly.push(new THREE.BoxGeometry(6.0, 0.04, 0.16).translate(798, 0.05, -414));
      ly.push(new THREE.BoxGeometry(0.16, 0.04, 10).translate(795, 0.05, -419));
      var arc = new THREE.TorusGeometry(9, 0.12, 6, 20, Math.PI * 0.8); arc.rotateX(Math.PI / 2); arc.translate(858, 0.06, -376); ly.push(arc);
      // 白色教练车 1 辆（有轮）+ 车顶「教练车」牌
      (function car(cx3, cz3) {
        cv.push(colorBox(1.8, 0.62, 4.2, cx3, 0.62, cz3, [0.94, 0.95, 0.96]));
        cv.push(colorBox(1.5, 0.55, 2.0, cx3, 1.15, cz3 - 0.2, [0.86, 0.92, 0.96]));
        [[-0.9, 1.5], [0.9, 1.5], [-0.9, -1.5], [0.9, -1.5]].forEach(function (wh) {
          var whg = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 10); whg.rotateZ(Math.PI / 2); whg.translate(cx3 + wh[0], 0.32, cz3 + wh[1]); cv.push(whg);
        });
        wd.push(new THREE.BoxGeometry(1.6, 0.22, 0.5).translate(cx3, 1.55, cz3 - 0.2));
        var ctex = M.textTexture('教练车', { w: 384, h: 128, bg: '#f2c230', fg: '#3a2c08', size: 44 });
        var cpl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.46), new THREE.MeshBasicMaterial({ map: ctex, toneMapped: false }));
        cpl.position.set(cx3, 1.55, cz3 + 0.08); _SC.add(cpl);
      })(815, -420);
      // 休息棚折叠桌 + 水杯
      wd.push(new THREE.BoxGeometry(2.2, 0.08, 1.2).translate(790, 0.72, -372));
      [[-0.8, -0.3], [0.8, 0.3]].forEach(function (tg) {
        wd.push(new THREE.BoxGeometry(0.08, 0.7, 0.08).translate(790 + tg[0], 0.36, -372 + tg[1]));
      });
      [[-0.6, -0.2], [0.5, 0.2]].forEach(function (cp) {
        cv.push(colorBox(0.16, 0.3, 0.16, 790 + cp[0], 0.92, -372 + cp[1], [0.3, 0.56, 0.72]));
      });
      // 彩色塑料隔离墩金字塔（棚边）
      var dockCols = [[0.9, 0.35, 0.3], [0.95, 0.72, 0.3], [0.35, 0.62, 0.86]];
      for (var di2 = 0; di2 < 3; di2++) {
        cv.push(colorBox(1.0 - di2 * 0.25, 0.4, 1.0 - di2 * 0.25, 778, 0.2 + di2 * 0.38, -368, dockCols[di2]));
      }
      // 石头矮堤（西缘一排）
      for (var ri = 0; ri < 7; ri++) {
        rock.push(new THREE.IcosahedronGeometry(0.5 + (ri % 3) * 0.15, 0).translate(756, 0.3, -448 + ri * 15));
      }
      // 彩蛋：一辆斜栽在远角石堆边的教练车（不挡主路）
      (function () {
        var ex = 764, ez = -450;
        var body = new THREE.BoxGeometry(1.8, 0.62, 4.2); body.rotateZ(0.28); body.rotateY(0.5); body.translate(ex, 0.5, ez); cv.push(body);
        var cab = new THREE.BoxGeometry(1.5, 0.55, 2.0); cab.rotateZ(0.28); cab.rotateY(0.5); cab.translate(ex, 1.0, ez - 0.2); cv.push(cab);
      })();
    })();
    C.addLandmark({ id: 'training', x: 825, z: -400 });

// ============ 方岛中央车站（R66 高铁站级重建：真可走的一层候车厅 + 二层环廊商铺 + 扶梯/大楼梯）============
    // 原型：高铁站。站前广场 → 室外台阶 → 主入口 → 服务台/售票机/寄存柜 → 安检 → 候车座椅 → 检票闸机 → 站台候车廊；
    // 两侧自动扶梯与两座大楼梯上到二层环廊（三面挑空、玻璃栏杆、6 间可走进去的商铺）。所有地面/楼梯/楼板都有碰撞与支撑。
    (function () {
      var SX = 0, SZ = -880;
      C.exclRect(-112, 112, -1000, -760);
      var FL1 = 1.5, FL2 = 10.4, ROOF = 18.8;
      var st = batch('stStone'), dk = batch('stDarkGray'), gl2 = batch('tunnelGlass'), mt2 = batch('metal'), wd2 = batch('wood'), cv2 = batch('parkCars'), holo = batch('holo');
      var stRoof = batch('stRoof'), floor1 = batch('stFloor1'), floor2 = batch('stFloor2'), white = batch('stWhite');
      var swd = batch('stWood'), swdD = batch('stWoodD'), seatB = batch('stSeat'), seatP = batch('stSeatPad'), steel = batch('stSteel');
      var warmL = batch('stWarmLight'), coolL = batch('stCoolLight'), redB = batch('stRed'), greenB = batch('stGreen'), tealB = batch('stTeal');
      var creamB = batch('stCream'), tileB = batch('stTile'), blackB = batch('stBlack'), yellowB = batch('fitYellow');
      var leafB = batch('leafA'), leaf2 = batch('leafB'), trunkB = batch('stWoodD'), flowerB = batch('flowerY');
      function G(w, h, d, x, y, z, b) { b.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z)); }
      function Cyl(rt, rb, h, x, y, z, b, seg) { b.push(new THREE.CylinderGeometry(rt, rb, h, seg || 12).translate(x, y, z)); }
      function col(x, z, w, d, y0, y1, tag) { XF.world.addBox(x, z, w, d, y0, y1, tag || 'st_col'); }
      function pad(x0, x1, z0, z1, y, tag) { XF.world.addPad(x0, x1, z0, z1, y, tag || 'st_pad'); }
      function inter(id, x, z, y, r, label, fn) {
        if (XF.game && XF.game.registerInteractable) XF.game.registerInteractable({ id: id, x: x, z: z, y: y, r: r, label: label, action: fn });
      }
      function toast(msg) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(msg, 3200); }
      // R66：文字牌做正反两面（各自正面朝外），从站厅南北两侧看都不会出现镜像反字
      function texPlane(tex, w, h, x, y, z, ry) {
        var mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.FrontSide });
        var g = new THREE.Group(); g.position.set(x, y, z); if (ry) g.rotation.y = ry;
        g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat));
        var back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); back.rotation.y = Math.PI; g.add(back);
        _SC.add(g); return g;
      }
      function canvasSign(w, h, x, y, z, ry, draw) {
        var cw = 1024, ch = Math.max(128, Math.min(1024, Math.round(cw * h / w)));
        var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        draw(cv.getContext('2d'), cw, ch);
        var tx = new THREE.CanvasTexture(cv); if ('colorSpace' in tx && THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
        tx.anisotropy = 4; return texPlane(tx, w, h, x, y, z, ry);
      }
      function textSign(text, w, h, x, y, z, ry, bg, fg, fs) {
        return canvasSign(w, h, x, y, z, ry, function (c, cw, ch) {
          c.fillStyle = bg || '#0c3b5a'; c.fillRect(0, 0, cw, ch);
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; c.strokeRect(5, 5, cw - 10, ch - 10);
          c.fillStyle = fg || '#eef8ff'; c.textAlign = 'center'; c.textBaseline = 'middle';
          var f = fs || Math.round(ch * 0.48); c.font = 'bold ' + f + 'px "Microsoft YaHei","PingFang SC",sans-serif';
          var tw = c.measureText(text).width; if (tw > cw - 48) { f = Math.max(18, Math.floor(f * (cw - 48) / tw)); c.font = 'bold ' + f + 'px "Microsoft YaHei","PingFang SC",sans-serif'; }
          c.fillText(text, cw / 2, ch / 2 + 3);
        });
      }
      function light(x, y, z, c, i, d) { var l = new THREE.PointLight(c || 0xfff0d8, i || 1.25, d || 62, 1.6); l.position.set(x, y, z); _SC.add(l); return l; }

      // ---------- 1. 台基、站厅地板、站前大台阶 ----------
      G(164, 1.2, 78, SX, 0.6, SZ, st);                 // 台基顶面 y=1.2
      G(152, 0.3, 69, SX, 1.35, SZ, floor1);            // 一层石材地坪顶面 y=1.5
      G(4.2, 0.03, 64, SX, 1.515, SZ - 1, swdD);        // 入口到闸机的深色石材引导带
      G(32, 0.02, 0.35, SX, 1.514, -868, swdD);
      G(134, 0.025, 0.28, SX, 1.513, -897.5, swdD);
      pad(-74.6, 74.6, -913.5, -846, FL1, 'st_floor1');
      // 室外台阶：站前广场 y=0.16 → 平台 y=1.5，每级 0.335m（低于步高上限 0.42，走近自动踏上）
      var stepDefs = [
        [30, 1.42, 4.2, -844.0, 1.50, -847.0, -842.0],
        [30, 1.00, 3.0, -840.5, 1.165, -842.0, -839.0],
        [30, 0.68, 3.0, -837.5, 0.83, -839.0, -836.0],
        [30, 0.34, 3.0, -834.5, 0.495, -836.0, -833.0]
      ];
      stepDefs.forEach(function (sd) {
        // 平台/踏步实体从地面向上砌到对应踏面高度
        G(sd[0], sd[4] - 0.10, sd[2], SX, (sd[4] + 0.10) / 2, sd[3], st);
        pad(-sd[0] / 2, sd[0] / 2, sd[5], sd[6], sd[4], 'st_step');
      });
      // 大台阶两侧的花岗岩坡道压顶与花箱
      [-1, 1].forEach(function (sg) {
        G(1.1, 1.0, 11.6, SX + sg * 15.9, 0.62, -840.4, st);
        col(SX + sg * 15.9, -840.4, 1.2, 11.7, 0.1, 1.12, 'st_cheek');
        G(2.2, 0.9, 3.2, SX + sg * 19.0, 0.62, -837.6, creamB);
        col(SX + sg * 19.0, -837.6, 2.2, 3.2, 0.1, 1.1, 'st_planter');
        for (var q = 0; q < 3; q++) Cyl(0.55, 0.62, 0.68, SX + sg * 19.0 + (q - 1) * 0.55, 1.34, -837.6, leafB, 8);
      });

      // ---------- 2. 四面幕墙 + 穹顶 ----------
      var W = 152, D = 68;
      var wallTop = ROOF - FL1, wallMid = FL1 + wallTop / 2;
      // 南立面：中间留 18m × 3.6m 主入口洞，其余玻璃幕墙
      [[-42.5, 67], [42.5, 67]].forEach(function (sw) {
        G(sw[1], wallTop, 0.08, SX + sw[0], wallMid, SZ + D / 2, gl2);
        for (var i = 0; i <= 15; i++) {
          var mx = SX + sw[0] - sw[1] / 2 + i * sw[1] / 15;
          G(0.18, wallTop, 0.24, mx, wallMid, SZ + D / 2, mt2);
        }
      });
      G(18, wallTop - 3.6, 0.08, SX, FL1 + 3.6 + (wallTop - 3.6) / 2, SZ + D / 2, gl2); // 门楣上玻璃
      [-9.15, 9.15].forEach(function (mx) { G(0.34, 4.2, 0.42, SX + mx, FL1 + 2.1, SZ + D / 2, mt2); });
      G(18.8, 0.36, 0.46, SX, FL1 + 4.25, SZ + D / 2, mt2);
      // 北立面（R107：二层留两个 6.8m 宽「北出站口」→ 连廊 A/B 通往真空管道 1/2 站台）
      [[-44.85, 62.3], [44.85, 62.3]].forEach(function (sw) {
        G(sw[1], wallTop, 0.08, SX + sw[0], wallMid, SZ - D / 2, gl2);
        for (var ni = 0; ni <= 14; ni++) G(0.16, wallTop, 0.24, SX + sw[0] - sw[1] / 2 + ni * sw[1] / 14, wallMid, SZ - D / 2, mt2);
      });
      G(13.8, wallTop, 0.08, SX, wallMid, SZ - D / 2, gl2);
      for (var ni2 = 1; ni2 <= 3; ni2++) G(0.16, wallTop, 0.24, SX - 6.9 + ni2 * 3.45, wallMid, SZ - D / 2, mt2);
      [-10.3, 10.3].forEach(function (qx) {
        G(6.8, wallTop - 3.5, 0.08, SX + qx, FL2 + 3.5 + (wallTop - 3.5) / 2, SZ - D / 2, gl2);
        [-3.4, 3.4].forEach(function (dx) { G(0.38, 3.8, 0.44, SX + qx + dx, FL2 + 1.9, SZ - D / 2, mt2); });
        G(7.3, 0.38, 0.48, SX + qx, FL2 + 3.62, SZ - D / 2, mt2);
      });
      // 东/西立面
      [-1, 1].forEach(function (sg) {
        G(0.08, wallTop, D, SX + sg * W / 2, wallMid, SZ, gl2);
        for (var j = 0; j <= 8; j++) G(0.22, wallTop, 0.16, SX + sg * W / 2, wallMid, SZ - D / 2 + j * D / 8, mt2);
      });
      // 环梁（一层顶 / 二层顶）
      G(W + 0.8, 0.5, 0.5, SX, FL2, SZ - D / 2, mt2); G(W + 0.8, 0.5, 0.5, SX, FL2, SZ + D / 2, mt2);
      G(W + 0.8, 0.55, 0.6, SX, ROOF + 0.2, SZ - D / 2, stRoof); G(W + 0.8, 0.55, 0.6, SX, ROOF + 0.2, SZ + D / 2, stRoof);
      [-1, 1].forEach(function (sg) {
        G(0.5, 0.5, D + 0.4, SX + sg * W / 2, FL2, SZ, mt2);
        G(0.6, 0.55, D + 0.4, SX + sg * W / 2, ROOF + 0.2, SZ, stRoof);
      });
      // 水晶穹顶（倒扣分瓣球壳 + 经线肋 + 节点灯）
      (function () {
        var dome = new THREE.Mesh(new THREE.SphereGeometry(90, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: 0xdff2ff, roughness: 0.16, metalness: 0.14, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
        dome.position.set(SX, ROOF - 0.2, SZ); dome.scale.set(1, 0.48, 0.62); dome.name = 'st_dome'; _SC.add(dome);
        for (var r = 0; r < 12; r++) {
          var a = r / 12 * Math.PI * 2, pg = [];
          for (var k = 0; k <= 10; k++) { var t = k / 10 * Math.PI / 2, rho = 90 * Math.sin(t), yy = 90 * 0.48 * Math.cos(t); pg.push(new THREE.Vector3(SX + Math.cos(a) * rho, ROOF - 0.2 + yy, SZ + Math.sin(a) * rho * 0.62)); }
          var rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pg), 12, 0.2, 6, false), new THREE.MeshStandardMaterial({ color: 0xbcd8e6, roughness: 0.4, metalness: 0.5 }));
          _SC.add(rib);
        }
        var ring = new THREE.Mesh(new THREE.TorusGeometry(90, 0.35, 8, 48), new THREE.MeshStandardMaterial({ color: 0xcfe2ec, roughness: 0.36, metalness: 0.55 }));
        ring.rotation.x = Math.PI / 2; ring.scale.set(1, 0.62, 1); ring.position.set(SX, ROOF - 0.2, SZ); _SC.add(ring);
      })();
      // 墙体碰撞：南墙留主入口 x∈[-9,9]，其余三面全封
      col(-42.5, SZ + D / 2 - 0.15, 67, 0.5, 0, 22, 'st_wall');
      col(42.5, SZ + D / 2 - 0.15, 67, 0.5, 0, 22, 'st_wall');
      col(0, SZ - D / 2 + 0.2, 152, 0.5, 0, 10.2, 'st_wall');
      col(-44.85, SZ - D / 2 + 0.2, 62.3, 0.5, 10.2, 22, 'st_wall');
      col(44.85, SZ - D / 2 + 0.2, 62.3, 0.5, 10.2, 22, 'st_wall');
      col(0, SZ - D / 2 + 0.2, 13.8, 0.5, 10.2, 22, 'st_wall');
      [-10.3, 10.3].forEach(function (qx) { col(qx, SZ - D / 2 + 0.2, 6.8, 0.5, 13.9, 22, 'st_wall'); });
      col(-W / 2 + 0.2, SZ, 0.5, 69, 0, 22, 'st_wall');
      col(W / 2 - 0.2, SZ, 0.5, 69, 0, 22, 'st_wall');

      // ---------- 3. 二层楼板（中央 40×40 挑空；西侧留大楼梯洞；南北环廊 + 东侧大楼梯洞）----------
      var slabs = [
        [-74.6, -43.6, -913.5, -846.6],   // 西外翼
        [-30.4, -20.0, -913.5, -846.6],   // 西内环廊
        [-43.6, -30.4, -913.5, -892.1],   // 西楼梯洞北侧
        [-43.6, -30.4, -856.5, -846.6],   // 西楼梯洞南侧
        [20.0, 30.4, -913.5, -846.6],     // 东内环廊
        [43.6, 74.6, -913.5, -846.6],     // 东外翼
        [30.4, 43.6, -913.5, -892.1],     // 东楼梯洞北侧
        [30.4, 43.6, -856.5, -846.6],     // 东楼梯洞南侧
        [-20.0, 20.0, -860.0, -846.6],    // 南环廊（入口上方）
        [-20.0, 20.0, -913.5, -900.0],    // 北环廊
        [-11.2, 11.2, -902.0, -885.5]     // 自动扶梯到站天桥/平台
      ];
      slabs.forEach(function (s) {
        var x0 = s[0], x1 = s[1], z0 = s[2], z1 = s[3], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
        G(w, 0.45, d, cx, FL2 - 0.225, cz, floor2);
        col(cx, cz, w, d, FL2 - 0.45, FL2, 'mezz');
        pad(x0, x1, z0, z1, FL2, 'st_2f');
        // 楼板临挑空侧收边
        G(w, 0.18, 0.1, cx, FL2 - 0.55, z0 + 0.05, dk); G(w, 0.18, 0.1, cx, FL2 - 0.55, z1 - 0.05, dk);
        G(0.1, 0.18, d, x0 + 0.05, FL2 - 0.55, cz, dk); G(0.1, 0.18, d, x1 - 0.05, FL2 - 0.55, cz, dk);
      });
      // 顶棚灯带（一层楼板下沿）
      for (var lz = -906; lz <= -852; lz += 9) {
        [-32, 32].forEach(function (lx) { G(14, 0.07, 0.42, lx, FL2 - 0.5, lz, coolL); });
      }
      for (var lx2 = -52; lx2 <= 52; lx2 += 13) G(0.36, 0.07, 26, lx2, ROOF + 0.72, SZ, coolL);

      // 2F 玻璃栏杆（挑空边 + 楼梯洞边 + 天桥边）
      function railX(x, z0, z1, y) {
        var len = Math.abs(z1 - z0), cz = (z0 + z1) / 2;
        if (len < 0.05) return;
        col(x, cz, 0.16, len, y, y + 1.12, 'st_rail');
        G(0.08, 1.0, len, x, y + 0.53, cz, gl2);
        G(0.15, 0.07, len, x, y + 1.1, cz, steel);
        G(0.1, 0.1, len, x, y + 0.08, cz, steel);
        for (var z = Math.min(z0, z1); z <= Math.max(z0, z1) + 0.01; z += 3.6) G(0.11, 1.08, 0.11, x, y + 0.54, z, steel);
      }
      function railZ(z, x0, x1, y) {
        var len = Math.abs(x1 - x0), cx = (x0 + x1) / 2;
        if (len < 0.05) return;
        col(cx, z, len, 0.16, y, y + 1.12, 'st_rail');
        G(len, 1.0, 0.08, cx, y + 0.53, z, gl2);
        G(len, 0.07, 0.15, cx, y + 1.1, z, steel);
        G(len, 0.1, 0.1, cx, y + 0.08, z, steel);
        for (var x = Math.min(x0, x1); x <= Math.max(x0, x1) + 0.01; x += 3.6) G(0.11, 1.08, 0.11, x, y + 0.54, z, steel);
      }
      // 中央挑空四边
      railX(-20.0, -900, -860, FL2); railX(20.0, -900, -860, FL2);
      railZ(-860, -20, 20, FL2);
      railZ(-900, -20, -11.25, FL2); railZ(-900, 11.25, 20, FL2);
      // 天桥两侧与前端（给两部扶梯留 3.8m 宽的出口）
      railX(-11.25, -900, -885.5, FL2); railX(11.25, -900, -885.5, FL2);
      railZ(-885.5, -11.25, -8.35, FL2); railZ(-885.5, -4.75, 4.75, FL2); railZ(-885.5, 8.35, 11.25, FL2);
      // 西/东大楼梯洞护栏（北侧留楼梯出口 x[-42,-32] / [32,42]）
      railX(-43.6, -892.1, -856.5, FL2); railX(-30.4, -892.1, -856.5, FL2);
      railZ(-856.5, -43.6, -30.4, FL2);
      railZ(-892.1, -43.6, -42.0, FL2); railZ(-892.1, -32.0, -30.4, FL2);
      railX(30.4, -892.1, -856.5, FL2); railX(43.6, -892.1, -856.5, FL2);
      railZ(-856.5, 30.4, 43.6, FL2);
      railZ(-892.1, 30.4, 32.0, FL2); railZ(-892.1, 42.0, 43.6, FL2);

      // ---------- 4. 竖向交通：两座大楼梯 + 两部自动扶梯（全部有逐级碰撞，可真正走上去）----------
      function buildStairs(cx, zBottom, zTop, width, y0, y1, N, mat, stepTag) {
        var tread = (zBottom - zTop) / N, rise = (y1 - y0) / N;
        for (var i = 0; i < N; i++) {
          var top = y0 + (i + 1) * rise;
          var zNear = zBottom - i * tread, zFar = zNear - tread, zc = (zNear + zFar) / 2;
          G(width, top - y0 + 0.2, tread + 0.02, cx, (top + y0 - 0.2) / 2, zc, mat);
          col(cx, zc, width, tread + 0.04, y0 - 0.1, top, stepTag);
          if (i % 2 === 0) G(width - 0.3, 0.03, 0.1, cx, top + 0.015, zFar + 0.11, yellowB);
        }
        // 两侧扶手（视觉）
        [cx - width / 2 + 0.18, cx + width / 2 - 0.18].forEach(function (rx) {
          for (var p = 0; p <= 8; p++) {
            var f = p / 8, zz = zBottom - f * (zBottom - zTop), yy = y0 + f * (y1 - y0);
            G(0.1, 1.02, 0.1, rx, yy + 0.51, zz, steel);
            if (p < 8) G(0.09, 0.09, (zBottom - zTop) / 8, rx, yy + 0.98, zz - (zBottom - zTop) / 16, steel);
          }
        });
      }
      buildStairs(SX - 37, -858, -892, 10, FL1, FL2, 25, st, 'stair');
      buildStairs(SX + 37, -858, -892, 10, FL1, FL2, 25, st, 'stair');

      function buildEscalator(cx, zBottom, zTop, width, y0, y1, N) {
        var tread = (zBottom - zTop) / N, rise = (y1 - y0) / N;
        for (var i = 0; i < N; i++) {
          var top = y0 + (i + 1) * rise, zNear = zBottom - i * tread, zFar = zNear - tread, zc = (zNear + zFar) / 2;
          G(width - 0.28, 0.09, tread + 0.015, cx, top - 0.045, zc, steel);
          G(width - 0.36, 0.022, 0.1, cx, top + 0.005, zFar + 0.11, yellowB);
          col(cx, zc, width - 0.24, tread + 0.02, top - rise - 0.05, top, 'esc');
        }
        // 斜向玻璃栏板 + 扶手带
        var run = zBottom - zTop, ang = Math.atan2(y1 - y0, run), len = Math.sqrt(run * run + (y1 - y0) * (y1 - y0)) + 0.6;
        var ym = (y0 + y1) / 2, zm = (zBottom + zTop) / 2;
        var bm = new THREE.MeshStandardMaterial({ color: 0x2a3b46, roughness: 0.42, metalness: 0.45 });
        var gm = new THREE.MeshStandardMaterial({ color: 0x9fd8ea, roughness: 0.12, metalness: 0.12, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
        [-1, 1].forEach(function (s) {
          var bx = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.12, len), bm); bx.position.set(cx + s * (width / 2 + 0.03), ym + 0.64, zm); bx.rotation.x = ang; _SC.add(bx);
          var gl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, len - 0.4), gm); gl.position.set(cx + s * (width / 2 - 0.04), ym + 0.6, zm); gl.rotation.x = ang; _SC.add(gl);
          var hr = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, len + 0.3), bm); hr.position.set(cx + s * (width / 2 + 0.03), ym + 1.26, zm); hr.rotation.x = ang; _SC.add(hr);
        });
        // 上下端梳齿平台
        G(width + 0.5, 0.1, 1.3, cx, y0 - 0.02, zBottom + 0.5, steel); col(cx, zBottom + 0.5, width + 0.3, 1.2, y0 - 0.2, y0 + 0.03, 'esc');
        G(width + 0.5, 0.1, 1.5, cx, y1 - 0.02, zTop - 0.55, steel);
      }
      buildEscalator(SX - 6.5, -854, -886, 3.4, FL1, FL2, 24);
      buildEscalator(SX + 6.5, -854, -886, 3.4, FL1, FL2, 24);
      // 扶梯入口导视牌
      [-6.5, 6.5].forEach(function (ex) {
        G(2.8, 0.16, 0.16, SX + ex, FL1 + 2.55, -853.1, mt2); G(0.14, 2.5, 0.14, SX + ex - 1.3, FL1 + 1.28, -853.1, mt2); G(0.14, 2.5, 0.14, SX + ex + 1.3, FL1 + 1.28, -853.1, mt2);
        textSign('二楼 · 餐饮 / 商铺', 2.7, 0.55, SX + ex, FL1 + 2.25, -853.02, 0, '#0d4e6a', '#eaf7ff', 40);
      });
      // 楼梯扶手起步柱与“二楼候车环廊”标识
      [-37, 37].forEach(function (sx) {
        G(0.24, 1.15, 0.24, SX + sx - 4.9, FL1 + 0.58, -857.7, steel); G(0.24, 1.15, 0.24, SX + sx + 4.9, FL1 + 0.58, -857.7, steel);
        textSign('↑ 二楼环廊 · 商铺', 3.8, 0.62, SX + sx, FL1 + 2.5, -856.9, 0, '#0d4e6a', '#eaf7ff', 42);
      });

      // ---------- 5. 一层：售票机、服务台、行李寄存、安检、候车区、检票闸机、站台候车廊 ----------
      // 自动售票机（西墙靠入口）
      var tvZ = [-858.6, -856.1, -853.6, -851.1];
      tvZ.forEach(function (tz, ti) {
        G(0.82, 2.15, 1.65, -72.7, FL1 + 1.075, tz, white);
        G(0.06, 0.52, 0.9, -72.25, FL1 + 1.46, tz, coolL);
        G(0.05, 0.3, 0.55, -72.25, FL1 + 0.92, tz, blackB);
        G(0.82, 0.34, 1.7, -72.7, FL1 + 2.32, tz, tealB);
        col(-72.55, tz, 0.95, 1.72, FL1, FL1 + 2.3, 'st_tvm');
        textSign(ti % 2 ? '自动取票' : '自动售票', 1.4, 0.26, -72.27, FL1 + 2.32, tz, Math.PI / 2, '#0c3b5a', '#ffffff', 48);
      });
      inter('st_tvm', -70.6, -853.6, FL1 + 0.9, 2.8, '自动售票机 · 购票 / 取票', function () {
        toast('自动售票机：G101 方岛→天空王国 09:20 · C201 环岛线 09:40 · 可刷卡或扫码');
      });

      // 行李寄存柜（东墙靠入口，12 格带编号灯）
      G(0.7, 2.3, 8.0, 72.5, FL1 + 1.15, -854.8, creamB);
      for (var lk = 0; lk < 12; lk++) {
        var lz = -858.4 + lk * 0.66;
        G(0.08, 1.0, 0.58, 72.11, FL1 + 1.55, lz, lk % 3 === 0 ? tealB : (lk % 3 === 1 ? white : dk));
        G(0.1, 0.07, 0.12, 72.06, FL1 + 1.55, lz + 0.18, lk % 2 ? warmL : coolL);
      }
      G(0.74, 0.28, 8.1, 72.5, FL1 + 2.42, -854.8, tealB);
      col(72.4, -854.8, 0.95, 8.1, FL1, FL1 + 2.45, 'st_locker');
      textSign('行李寄存 · 智能柜', 3.8, 0.8, 72.02, FL1 + 3.25, -854.8, -Math.PI / 2, '#0d4e6a', '#eaf7ff', 46);
      inter('st_locker', 70.4, -854.8, FL1 + 0.9, 2.6, '行李寄存柜 · 存 / 取行李', function () {
        toast('智能寄存柜：小件 10 方币 / 4 小时，大件 18 方币 / 4 小时 · 扫码即开');
      });

      // 服务台（进站左侧）：弧形木台 + 背墙 + 屏幕 + 轮椅/母婴标识
      G(9.2, 1.0, 1.15, -30, FL1 + 0.5, -857.6, creamB);
      G(9.6, 0.1, 1.4, -30, FL1 + 1.05, -857.6, swdD);
      G(9.2, 0.14, 0.1, -30, FL1 + 0.18, -857.0, tealB);
      col(-30, -857.6, 9.6, 1.3, FL1, FL1 + 1.1, 'st_desk');
      G(9.4, 3.3, 0.22, -30, FL1 + 1.65, -858.9, swd);
      G(9.6, 0.28, 0.36, -30, FL1 + 3.36, -858.9, swdD);
      col(-30, -858.9, 9.6, 0.4, FL1, FL1 + 3.4, 'st_desk');
      textSign('服务台 · 问询 / 改签 / 重点旅客', 8.6, 0.8, -30, FL1 + 2.75, -858.72, 0, '#0c3b5a', '#ffe9a8', 44);
      G(2.6, 0.42, 0.12, -30, FL1 + 1.95, -858.66, blackB);
      G(2.4, 0.32, 0.06, -30, FL1 + 1.95, -858.58, coolL);
      [-33.2, -26.8].forEach(function (mx) { G(0.55, 0.42, 0.5, mx, FL1 + 1.21, -857.7, blackB); G(0.06, 0.32, 0.42, mx, FL1 + 1.32, -857.3, coolL); });
      textSign('♿ 重点旅客服务', 2.2, 0.42, -24.0, FL1 + 1.65, -857.4, 0, '#2c6f85', '#ffffff', 40);
      inter('st_service', -30, -855.9, FL1 + 0.9, 3.2, '车站服务台 · 问询 / 改签', function () {
        toast('服务台：G101 往天空王国 09:20 于 1A 检票口；C201 环岛线 09:40 于 3A。二楼有咖啡、面包与伴手礼。');
      });

      // 安检区 z=-870.4：四道安检门 + 三台 X 光机。
      // R66：避开两部中央扶梯（x=±6.5、宽 3.4，占 x±[4.8,8.2]），安检门改到 ±11 / ±16.5，
      // X 光机改到 -13.8 / 0 / 13.8，标牌缩到中间 8m——彻底消除扶梯斜穿安检门/标牌的穿模。
      var secZ = -870.4;
      [-16.5, -11.0, 11.0, 16.5].forEach(function (ax, ai) {
        [-0.95, 0.95].forEach(function (dx) {
          G(0.18, 2.35, 0.42, SX + ax + dx, FL1 + 1.175, secZ, white);
          col(SX + ax + dx, secZ, 0.22, 0.44, FL1, FL1 + 2.4, 'st_secpost');
        });
        G(2.12, 0.24, 0.44, SX + ax, FL1 + 2.46, secZ, white);
        G(1.65, 0.1, 0.46, SX + ax, FL1 + 2.32, secZ, greenB);
        G(0.06, 0.12, 0.46, SX + ax - 0.86, FL1 + 1.5, secZ, coolL);
        G(0.06, 0.12, 0.46, SX + ax + 0.86, FL1 + 1.5, secZ, coolL);
        textSign(ai === 0 ? '1 号安检' : ai === 1 ? '2 号安检' : ai === 2 ? '3 号安检' : '4 号安检', 1.5, 0.34, SX + ax, FL1 + 2.72, secZ + 0.01, 0, '#0d4e6a', '#eaf7ff', 42);
      });
      [-13.8, 0, 13.8].forEach(function (xx) {
        G(2.6, 1.35, 2.15, SX + xx, FL1 + 0.72, secZ, steel);
        G(2.72, 0.18, 2.25, SX + xx, FL1 + 1.44, secZ, dk);
        G(1.4, 0.18, 2.2, SX + xx, FL1 + 0.26, secZ, blackB);
        for (var rb = 0; rb < 5; rb++) G(0.72, 0.04, 2.1, SX + xx - 1.0 + rb * 0.5, FL1 + 1.56, secZ, rb % 2 ? dk : steel);
        // 铅帘
        for (var cb = 0; cb < 4; cb++) G(0.42, 0.95, 0.06, SX + xx - 0.3 + cb * 0.2, FL1 + 0.92, secZ + 1.12, blackB);
        col(SX + xx, secZ, 2.75, 2.3, FL1, FL1 + 1.55, 'st_xray');
        // 置物筐
        G(0.52, 0.24, 0.36, SX + xx + 1.7, FL1 + 0.12, secZ + 1.2, tealB);
        G(0.52, 0.24, 0.36, SX + xx + 1.7, FL1 + 0.38, secZ + 1.2, tealB);
      });
      textSign('安全检查 · 请将行李放上 X 光机', 8.0, 0.72, 0, FL1 + 2.85, secZ + 0.05, 0, '#0c3b5a', '#eef8ff', 34);

      // 候车区：大厅两侧共 10 排 × 10 座（蓝色软垫排椅 + 钢梁扶手 + 每排碰撞），中间主通道 40m 宽
      function seatRow(cx, z, n) {
        var total = n * 1.12;
        G(total + 0.5, 0.12, 0.7, cx, FL1 + 0.1, z, steel);                 // 底梁
        for (var i = 0; i < n; i++) {
          var sx = cx - total / 2 + 0.56 + i * 1.12;
          G(0.96, 0.11, 0.82, sx, FL1 + 0.47, z, seatP);
          G(0.96, 0.66, 0.11, sx, FL1 + 0.79, z + 0.33, seatB);
          G(0.06, 0.42, 0.5, sx + 0.53, FL1 + 0.3, z, steel);
          if (i % 2 === 0) G(0.15, 0.28, 0.12, sx - 0.56, FL1 + 0.28, z - 0.34, steel);
        }
        G(total + 0.5, 0.34, 0.1, cx, FL1 + 0.29, z + 0.36, steel);
        col(cx, z, total + 0.4, 1.05, FL1, FL1 + 1.14, 'st_seatrow');
      }
      var seatZ = [-895.6, -890.4, -885.2, -880.0, -874.8];
      seatZ.forEach(function (sz2) {
        seatRow(-48, sz2, 10); seatRow(48, sz2, 10);
      });
      // 排椅中间的小茶几/充电台 + 垃圾桶 + 绿植
      [-48, 48].forEach(function (bx) {
        G(3.2, 0.08, 1.1, bx, FL1 + 0.78, -892.2, swdD);
        G(0.3, 0.74, 0.3, bx - 1.3, FL1 + 0.37, -892.2, steel); G(0.3, 0.74, 0.3, bx + 1.3, FL1 + 0.37, -892.2, steel);
        col(bx, -892.2, 3.3, 1.2, FL1, FL1 + 0.85, 'st_table');
        [0, 1, 2].forEach(function (ci) { G(0.12, 0.24, 0.12, bx - 1.0 + ci * 1.0, FL1 + 0.95, -892.2, coolL); });
      });
      inter('st_wait_seat', -48, -890.4, FL1 + 0.9, 2.8, '候车区座椅 · 坐下休息', function () {
        toast('候车区座椅：已坐好。G101 往天空王国 09:20 在 1A 检票口，请留意广播。');
      });
      // R66：室内绿植改为贴墙矮花箱（原 6 棵 5m 高大树挡死候车区/闸机/发车大屏，还和扶梯视觉打架）
      [[-67, -872], [67, -872], [-67, -899], [67, -899], [-58, -861], [58, -861]].forEach(function (pp) {
        G(2.4, 0.56, 0.9, pp[0], FL1 + 0.28, pp[1], creamB);
        G(2.5, 0.08, 1.0, pp[0], FL1 + 0.6, pp[1], swdD);
        col(pp[0], pp[1], 2.5, 1.0, FL1, FL1 + 0.64, 'st_planter');
        for (var k = 0; k < 3; k++) {
          var lx = pp[0] + (k - 1) * 0.72;
          Cyl(0.05, 0.06, 0.34, lx, FL1 + 0.78, pp[1], trunkB, 6);
          Cyl(0.34, 0.26, 0.46, lx, FL1 + 1.16, pp[1], k % 2 ? leafB : leaf2, 8);
        }
      });
      // 垃圾桶、饮水处
      [[-22, -868], [22, -868], [-22, -901], [22, -901]].forEach(function (tp) {
        G(0.62, 0.95, 0.62, tp[0], FL1 + 0.475, tp[1], dk);
        G(0.7, 0.12, 0.7, tp[0], FL1 + 1.0, tp[1], steel);
        col(tp[0], tp[1], 0.7, 0.7, FL1, FL1 + 1.05, 'st_trash');
      });
      G(1.2, 1.25, 0.6, 63.2, FL1 + 0.63, -905.0, white);
      G(0.8, 0.34, 0.08, 63.2, FL1 + 0.82, -904.66, coolL);
      col(63.2, -905.0, 1.3, 0.7, FL1, FL1 + 1.3, 'st_water');
      textSign('直饮水', 1.4, 0.32, 63.2, FL1 + 1.55, -904.68, 0, '#2c6f85', '#ffffff', 44);

      // 检票闸机 z=-902：9 个闸机墩 → 8 条 5.5m 宽检票通道
      for (var gi = 0; gi < 9; gi++) {
        var gx = SX - 24 + gi * 6;
        G(0.5, 1.02, 1.6, gx, FL1 + 0.51, -902, steel);
        G(0.62, 0.12, 1.72, gx, FL1 + 1.06, -902, tealB);
        G(0.32, 0.1, 0.55, gx, FL1 + 1.14, -901.5, coolL);
        G(0.16, 0.82, 0.52, gx + 0.28, FL1 + 1.28, -902.45, gl2);
        G(0.22, 0.26, 0.36, gx, FL1 + 1.5, -902, blackB);
        col(gx, -902, 0.65, 1.75, FL1, FL1 + 1.12, 'st_gate');
      }
      // R84：安检区封闭——z=-870.4 除 4 道安检门（±11 / ±16.5）外，两侧与中段全部玻璃隔断封到侧墙，不能再绕行
      [[-74.6, -17.45], [-10.05, -1.375], [1.375, 10.05], [17.45, 74.6]].forEach(function (gp) {
        var len = gp[1] - gp[0], mid = (gp[0] + gp[1]) / 2;
        G(len, 2.35, 0.1, mid, FL1 + 1.18, secZ, gl2);
        G(len, 0.1, 0.16, mid, FL1 + 2.4, secZ, white);
        G(len, 0.12, 0.16, mid, FL1 + 0.08, secZ, white);
        var npost = Math.max(2, Math.round(len / 3.2));
        for (var pk = 0; pk <= npost; pk++) G(0.14, 2.4, 0.18, gp[0] + len * pk / npost, FL1 + 1.2, secZ, white);
        col(mid, secZ, len, 0.28, FL1, FL1 + 2.45, 'st_secwall');
      });
      inter('st_security', 0, -867.9, FL1 + 0.9, 3.2, '安检 · 请把行李放上 X 光机', function () {
        if (XF.game && XF.game.setFlag) XF.game.setFlag('st_security', true);
        toast('安检通过：请拿好随身物品，前往候车区等候');
      });

      // R84：检票线封闭——两侧封到侧墙，8 条通道只留 1A~4A 四条并装真实闸翼；未检票过不去候车廊
      var _ticketOpen = false, _ticketFlaps = [], _ticketCols = [];
      function openTickets() {
        if (_ticketOpen) return false;
        _ticketOpen = true;
        for (var fi2 = 0; fi2 < _ticketCols.length; fi2++) _ticketCols[fi2].maxY = -5;
        for (var fj = 0; fj < _ticketFlaps.length; fj++) {
          var ch2 = _ticketFlaps[fj].children;
          for (var fk = 0; fk < ch2.length; fk++) { ch2[fk].scale.x = 0.18; ch2[fk].position.x = (fk ? 1 : -1) * 0.58; }
        }
        return true;
      }
      [[-74.6, -24.4], [24.4, 74.6]].forEach(function (gp) {
        var len = gp[1] - gp[0], mid = (gp[0] + gp[1]) / 2;
        G(len, 1.3, 0.1, mid, FL1 + 0.66, -902, gl2);
        G(len, 0.1, 0.16, mid, FL1 + 1.34, -902, white);
        var npost = Math.max(2, Math.round(len / 3.4));
        for (var pk = 0; pk <= npost; pk++) G(0.14, 1.38, 0.18, gp[0] + len * pk / npost, FL1 + 0.69, -902, white);
        col(mid, -902, len, 0.28, FL1, FL1 + 1.42, 'st_gatewall');
      });
      [-15, -3, 3, 15].forEach(function (lx) {
        G(5.2, 1.3, 0.1, lx, FL1 + 0.66, -902, gl2);
        G(5.2, 0.1, 0.16, lx, FL1 + 1.34, -902, white);
        G(0.14, 1.38, 0.18, lx, FL1 + 0.69, -902, white);
        col(lx, -902, 5.3, 0.28, FL1, FL1 + 1.42, 'st_gatewall');
      });
      var _flapMat = new THREE.MeshStandardMaterial({ color: 0xbfe6f5, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.9 });
      [['1A', -21], ['2A', -9], ['3A', 9], ['4A', 21]].forEach(function (gl) {
        var cx2 = gl[1];
        [-1, 1].forEach(function (sd2) {
          var bx = cx2 + sd2 * 2.0;
          G(1.3, 1.25, 0.1, bx, FL1 + 0.64, -902, gl2);
          G(1.3, 0.1, 0.16, bx, FL1 + 1.3, -902, white);
          G(0.14, 1.38, 0.18, bx + sd2 * 0.65, FL1 + 0.69, -902, white);
          col(bx, -902, 1.32, 0.28, FL1, FL1 + 1.34, 'st_gatewall');
        });
        var fg = new THREE.Group(); fg.position.set(cx2, FL1, -902);
        [-1, 1].forEach(function (sd3) {
          var leaf = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.95, 0.08), _flapMat);
          leaf.position.set(sd3 * 0.33, 0.52, 0); fg.add(leaf);
        });
        _SC.add(fg); _ticketFlaps.push(fg);
        _ticketCols.push({ type: 'box', minX: cx2 - 0.7, maxX: cx2 + 0.7, minZ: -902.3, maxZ: -901.7, minY: FL1, maxY: FL1 + 1.2, tag: 'st_ticketflap' });
        XF.world.colliders.push(_ticketCols[_ticketCols.length - 1]);
        inter('st_ticket_' + gl[0], cx2, -900.1, FL1 + 0.9, 3.4, '检票口 ' + gl[0] + ' · 刷身份证 / 车票进站', function () {
          if (_ticketOpen) { toast('检票口已开，请进站候车'); return; }
          openTickets();
          toast('嘀——检票通过，请前往站台候车廊');
        });
      });

      // 检票口上方标牌 + 悬挂方向牌
      [['1A', -21], ['2A', -9], ['3A', 9], ['4A', 21]].forEach(function (gl) {
        textSign('检票口 ' + gl[0] + ' ↓', 7.0, 0.7, gl[1], FL1 + 2.65, -901.6, 0, '#0d4e6a', '#ffe9a8', 48);
        G(7.2, 0.82, 0.12, gl[1], FL1 + 2.65, -901.7, dk);
      });
      textSign('检票口 1A · 2A · 3A · 4A  ·  请刷身份证 / 车票进站', 30, 0.9, 0, FL1 + 3.85, -901.9, 0, '#0c3b5a', '#eef8ff', 46);
      // 站台候车廊（闸机北侧 z -912..-904）：落地玻璃隔断 + 站台引导 + 长凳
      [-39, 39].forEach(function (lx) {
        for (var lr = 0; lr < 2; lr++) {
          var rz = -910.2 + lr * 2.2;
          G(14, 0.1, 0.85, lx, FL1 + 0.46, rz, swd); col(lx, rz, 14, 0.95, FL1, FL1 + 0.52, 'st_bench');
          G(14, 0.1, 0.1, lx, FL1 + 1.02, rz - 0.38, swdD);
          [-6.2, 0, 6.2].forEach(function (lg) { G(0.16, 0.48, 0.72, lx + lg, FL1 + 0.24, rz, steel); });
        }
      });
      G(20, 3.18, 0.3, 0, FL1 + 1.59, -912.8, gl2);
      [-10.1, 10.1].forEach(function (dx) { G(0.34, 3.3, 0.42, dx, FL1 + 1.65, -912.7, mt2); });
      textSign('站台候车廊 · 列车停靠后由此检票登车', 20, 0.82, 0, FL1 + 2.98, -912.52, 0, '#0d4e6a', '#ffe9a8', 46);

      // 发车大屏（北墙上方，超大高可读；不会二层楼板遮住：位于 y 4.7–9.1）
      G(27.4, 5.0, 0.2, 0, 6.9, -913.55, blackB);
      canvasSign(26.2, 4.4, 0, 6.9, -913.4, 0, function (c, cw, ch) {
        var bg = c.createLinearGradient(0, 0, 0, ch); bg.addColorStop(0, '#0a2944'); bg.addColorStop(1, '#061a2c'); c.fillStyle = bg; c.fillRect(0, 0, cw, ch);
        c.fillStyle = '#0e4567'; c.fillRect(0, 0, cw, 92);
        c.fillStyle = '#ffe9a8'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = 'bold 44px "Microsoft YaHei",sans-serif';
        c.fillText('方岛中央车站  ·  出发列车 DEPARTURES', 28, 48);
        c.textAlign = 'right'; c.fillStyle = '#9fe8ff'; c.fillText('09:12', cw - 28, 48);
        c.fillStyle = '#7fc2da'; c.fillRect(0, 92, cw, 3);
        var cols = [28, 172, 452, 696, 900];
        c.textAlign = 'left'; c.font = 'bold 30px "Microsoft YaHei",sans-serif'; c.fillStyle = '#8fd4ea';
        ['车次', '目的地', '发车', '检票口', '状态'].forEach(function (h, i) { c.fillText(h, cols[i], 124); });
        var rows = [
          ['G101', '天空王国 · 云巅站', '09:20', '1A', '正在检票', '#7dffb0'],
          ['G108', '康岛 · 度假区', '09:35', '2A', '候车', '#eaf7ff'],
          ['C201', '环岛线 · 珊瑚湾', '09:40', '3A', '候车', '#eaf7ff'],
          ['D305', '方岛学院专线', '09:55', '4A', '候车', '#eaf7ff'],
          ['G112', '天空王国 · 云巅站', '10:10', '1A', '晚点 10 分', '#ffd75e'],
          ['C208', '环岛线 · 碧波湾', '10:25', '3A', '候车', '#eaf7ff'],
          ['K066', '老城 · 海滨', '10:40', '4A', '停止检票', '#ff826e']
        ];
        c.font = 'bold 36px "Microsoft YaHei",sans-serif';
        rows.forEach(function (r, i) {
          var y = 186 + i * 54;
          if (i % 2 === 0) { c.fillStyle = 'rgba(255,255,255,.055)'; c.fillRect(16, y - 26, cw - 32, 50); }
          c.fillStyle = '#eaf7ff'; c.fillText(r[0], cols[0], y); c.fillText(r[1], cols[1], y); c.fillText(r[2], cols[2], y); c.fillText(r[3], cols[3], y);
          c.fillStyle = r[5]; c.fillText(r[4], cols[4], y);
        });
        c.fillStyle = '#0e4567'; c.fillRect(0, ch - 52, cw, 52);
        c.fillStyle = '#bfe8ff'; c.font = '26px "Microsoft YaHei",sans-serif'; c.textAlign = 'center';
        c.fillText('请提前 15 分钟到检票口排队 · 严禁携带易燃易爆物品进站 · 服务热线 400-880-1700', cw / 2, ch - 25);
      });
      inter('st_depboard', 0, -904.5, FL1 + 0.9, 4.2, '看发车大屏', function () {
        toast('发车大屏：G101 天空王国 09:20 正在检票（1A）；G108 康岛 09:35（2A）；C201 环岛线 09:40（3A）。');
      });

      // 导览 + 悬挂方向牌
      G(4.6, 2.2, 0.16, 30, FL1 + 1.55, -853.6, blackB);
      col(30, -853.6, 4.7, 0.25, FL1, FL1 + 2.7, 'st_kiosk');
      [30 - 1.9, 30 + 1.9].forEach(function (kx) { G(0.18, 1.3, 0.2, kx, FL1 + 0.65, -853.6, steel); });
      textSign('站内导览：1F 候车厅 / 便利店 / 卫生间  ·  2F 咖啡 / 面包 / 便当 / 伴手礼', 4.4, 1.45, 30, FL1 + 1.95, -853.5, 0, '#0d4e6a', '#eaf7ff', 36);
      textSign('候车厅 · 请往安检 →', 11, 0.72, 0, FL1 + 3.95, -848.2, 0, '#0c3b5a', '#eaf7ff', 48);
      textSign('← 候车区 / 卫生间     二楼餐饮 ↗', 16, 0.68, 0, FL1 + 3.75, -875.0, 0, '#0c3b5a', '#eaf7ff', 44);
      G(16.2, 0.8, 0.12, 0, FL1 + 3.75, -875.1, dk);
      G(11.2, 0.84, 0.12, 0, FL1 + 3.95, -848.3, dk);

      // ---------- 6. 一层两侧商铺与卫生间（可走进店内，柜台/货架/暖光/可交互）----------
      var KINDS = {
        coffee: { sub: '现磨咖啡 · 云朵拿铁 · 手冲', c1: tealB, c2: creamB, items: ['云朵拿铁', '海盐焦糖拿铁', '手冲耶加雪菲', '热可可'], hue: ['#2f7c8c', '#e9d8b8', '#f5efe2', '#d9a35a'], say: '咖啡师把咖啡递给你：“小心烫，二楼靠栏杆的位置能看到整个候车大厅。”' },
        bakery: { sub: '现烤面包 · 海盐卷 · 吐司', c1: creamB, c2: swdD, items: ['海盐黄油卷', '椰蓉吐司', '蓝莓贝果', '蛋挞'], hue: ['#e7c58e', '#f2d9a8', '#9fb7d8', '#f0d27a'], say: '刚出炉的面包香扑面而来，纸袋还是热的。' },
        book: { sub: '书报 · 地图 · 明信片', c1: tealB, c2: creamB, items: ['方岛手绘地图', '旅行杂志', '明信片', '儿童绘本'], hue: ['#5c93b8', '#e7a65c', '#d96b6b', '#69a878'], say: '你在书报架前翻了翻，方岛手绘地图上还标着五座附属岛。' },
        bento: { sub: '热便当 · 饭团 · 汤面', c1: redB, c2: creamB, items: ['照烧鸡排便当', '海苔饭团', '鲜虾云吞面', '味增汤'], hue: ['#d97a4a', '#3e5c4a', '#e7b15c', '#b8864c'], say: '加热柜里的便当冒着热气，阿姨手脚麻利地替你装好。' },
        snack: { sub: '站台小食 · 鱼丸 · 柠檬茶', c1: tealB, c2: yellowB, items: ['咖喱鱼丸', '手打柠檬茶', '鸡蛋仔', '烤肠'], hue: ['#e0a33e', '#d7d65a', '#e8c077', '#c9694d'], say: '小食窗口的咖喱鱼丸咕嘟咕嘟冒着泡，柠檬茶里加了满满的冰。' },
        gift: { sub: '方岛伴手礼 · 海盐曲奇 · 文创', c1: tealB, c2: creamB, items: ['海盐曲奇礼盒', '灯塔冰箱贴', '方岛之眼模型', '平安符'], hue: ['#e7c787', '#5d97ba', '#d9dde2', '#c94c45'], say: '伴手礼架上摆满了印着方岛之眼的铁盒与灯塔冰箱贴。' }
      };
      function makeShop(sg, zc, widthZ, xFrontAbs, yF, h, name, key) {
        var kd = KINDS[key] || KINDS.gift;
        var xF = sg * xFrontAbs, xB = sg * 73.4;
        var depth = Math.abs(xB - xF), wxd = Math.abs(xF - xB), cx = (xB + xF) / 2;
        // 侧墙 / 背墙 / 顶板 / 门楣
        [-1, 1].forEach(function (zs) {
          G(wxd, h, 0.2, cx, yF + h / 2, zc + zs * (widthZ / 2), swd);
          col(cx, zc + zs * (widthZ / 2), wxd + 0.2, 0.24, yF, yF + h, 'st_shopwall');
        });
        G(0.24, h, widthZ, xB, yF + h / 2, zc, swdD);
        col(xB, zc, 0.3, widthZ, yF, yF + h, 'st_shopwall');
        G(wxd + 0.3, 0.22, widthZ + 0.25, cx, yF + h + 0.08, zc, swdD);
        G(0.42, 0.66, widthZ + 0.3, xF, yF + h - 0.08, zc, dk);
        // 店招（朝向大厅）
        var ry = sg < 0 ? Math.PI / 2 : -Math.PI / 2;
        textSign(name, widthZ - 1.2, 0.72, xF - sg * 0.24, yF + h + 0.05, zc, ry, '#0c3b5a', '#ffe9a8', 58);
        textSign(kd.sub, widthZ - 4.2, 0.36, xF - sg * 0.24, yF + h - 0.42, zc, ry, '#134f6c', '#d8f1ff', 34);
        // 木地板贴面
        G(wxd - 0.5, 0.035, widthZ - 0.45, cx, yF + 0.018, zc, swd);
        // 背墙货架（含柜体与 4 层货品）
        var shelfLen = widthZ - 2.4, xShelf = xB - sg * 0.72;
        G(0.68, 2.25, shelfLen, xShelf, yF + 1.125, zc, swdD);
        col(xShelf, zc, 0.78, shelfLen + 0.1, yF, yF + 2.28, 'st_shelf');
        for (var lv = 0; lv < 4; lv++) G(0.64, 0.06, shelfLen, xShelf, yF + 0.62 + lv * 0.48, zc, swd);
        var nItem = Math.floor((shelfLen - 0.8) / 0.98);
        for (var lv2 = 0; lv2 < 4; lv2++) for (var it = 0; it < nItem; it++) {
          var iz = zc - shelfLen / 2 + 0.65 + it * 0.98, ix = xShelf - sg * 0.12;
          var arr = [creamB, redB, greenB, tealB, yellowB, white][(it + lv2 * 2) % 6];
          G(0.46, 0.3 + ((it + lv2) % 3) * 0.04, 0.54, ix, yF + 0.82 + lv2 * 0.48, iz, arr);
        }
        // 货架上方小黑板菜单
        canvasSign(widthZ - 5.2, 0.85, xB - sg * 0.36, yF + 2.65, zc, ry, function (c, cw, ch) {
          c.fillStyle = '#20363f'; c.fillRect(0, 0, cw, ch);
          c.strokeStyle = '#c9a063'; c.lineWidth = 10; c.strokeRect(6, 6, cw - 12, ch - 12);
          c.fillStyle = '#ffe9a8'; c.font = 'bold 42px "Microsoft YaHei",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
          c.fillText('今日推荐', 34, 42);
          c.fillStyle = '#f3f8ee'; c.font = '32px "Microsoft YaHei",sans-serif';
          if (key === 'coffee') { c.fillText('云朵拿铁 18  ·  手冲 22  ·  热可可 16', 34, 96); c.fillText('二楼观景位可看全站穹顶', 34, 142); }
          else if (key === 'bakery') { c.fillText('海盐卷 8  ·  椰蓉吐司 14  ·  蛋挞 6', 34, 96); c.fillText('每日 07:30 / 11:30 两批现烤', 34, 142); }
          else if (key === 'book') { c.fillText('方岛手绘地图 12  ·  明信片 5', 34, 96); c.fillText('集章处：服务台旁 · 可盖车站纪念章', 34, 142); }
          else if (key === 'bento') { c.fillText('照烧鸡排便当 22  ·  饭团 6  ·  云吞面 16', 34, 96); c.fillText('可免费加热 · 汤品自助', 34, 142); }
          else if (key === 'snack') { c.fillText('咖喱鱼丸 12  ·  柠檬茶 10  ·  鸡蛋仔 12', 34, 96); c.fillText('现做现卖，请稍候 3 分钟', 34, 142); }
          else { c.fillText('海盐曲奇 26  ·  灯塔冰箱贴 15  ·  之眼模型 48', 34, 96); c.fillText('方岛特色伴手礼 · 可礼盒包装', 34, 142); }
        });
        // 柜台（前方留 3.5m 购物区，+z 侧留 3m 进店口）
        var lenZ = Math.min(7.2, widthZ - 5.2), zC = zc - 0.6;
        var xC = xF + sg * 3.3;
        G(1.15, 1.0, lenZ, xC, yF + 0.5, zC, kd.c1);
        G(0.98, 0.16, lenZ - 0.1, xC, yF + 0.09, zC, blackB);
        G(1.4, 0.1, lenZ + 0.25, xC, yF + 1.05, zC, swdD);
        G(0.06, 0.26, lenZ - 0.2, xC - sg * 0.6, yF + 0.72, zC, kd.c2);
        col(xC, zC, 1.28, lenZ + 0.1, yF, yF + 1.1, 'st_counter');
        // 展示柜/设备
        if (key === 'coffee') {
          G(0.72, 0.62, 1.0, xC - sg * 0.05, yF + 1.42, zC + lenZ / 2 - 1.1, steel);
          G(0.56, 0.28, 0.72, xC - sg * 0.05, yF + 1.38, zC + lenZ / 2 - 1.1, blackB);
          for (var cup = 0; cup < 5; cup++) Cyl(0.08, 0.06, 0.13, xC - sg * 0.3, yF + 1.17, zC - lenZ / 2 + 0.7 + cup * 0.45, white, 8);
        } else {
          var caseLen = Math.min(4.2, lenZ - 1.4);
          G(0.8, 0.58, caseLen, xC - sg * 0.05, yF + 1.38, zC - 0.3, gl2);
          [-1, 1].forEach(function (zs2) { G(0.86, 0.06, 0.06, xC - sg * 0.05, yF + 1.67, zC - 0.3 + zs2 * caseLen / 2, steel); });
          for (var fd = 0; fd < 5; fd++) {
            var fz = zC - 0.3 - caseLen / 2 + 0.5 + fd * (caseLen - 1.0) / 4;
            G(0.5, 0.22, 0.42, xC - sg * 0.05, yF + 1.25, fz, [creamB, yellowB, redB, swd, greenB][fd % 5]);
            G(0.52, 0.05, 0.44, xC - sg * 0.05, yF + 1.37, fz, white);
          }
          G(0.56, 0.38, 0.54, xC - sg * 0.05, yF + 1.3, zC + lenZ / 2 - 0.7, blackB);
          G(0.06, 0.2, 0.4, xC - sg * 0.35, yF + 1.34, zC + lenZ / 2 - 0.7, coolL);
        }
        // 咖啡店/书店的堂食小桌
        if (key === 'coffee' || key === 'book' || key === 'snack') {
          var xT = xB - sg * (depth - 2.6), zT = zc + widthZ / 2 - 2.2;
          Cyl(0.62, 0.62, 0.07, xT, yF + 0.76, zT, swdD, 16); Cyl(0.08, 0.12, 0.74, xT, yF + 0.37, zT, steel, 8);
          col(xT, zT, 1.2, 1.2, yF, yF + 0.82, 'st_table');
          [[-0.95, 0], [0.95, 0]].forEach(function (st2) {
            Cyl(0.26, 0.3, 0.48, xT + st2[0], yF + 0.24, zT, kd.c1, 10); Cyl(0.28, 0.28, 0.07, xT + st2[0], yF + 0.5, zT, kd.c2, 10);
          });
          G(0.3, 0.08, 0.22, xT - 0.15, yF + 0.84, zT, white);
        }
        // 店内暖光条
        G(3.8, 0.06, 0.34, xB - sg * (depth * 0.48), yF + h - 0.16, zc - widthZ * 0.22, warmL);
        G(3.8, 0.06, 0.34, xB - sg * (depth * 0.48), yF + h - 0.16, zc + widthZ * 0.22, warmL);
        // 入口地垫 + 交互点
        G(1.8, 0.03, 2.2, xF + sg * 1.1, yF + 0.035, zc + widthZ / 2 - 2.0, kd.c1);
        var ix = xF - sg * 0.6, iz = zc + widthZ / 2 - 2.0;
        inter('st_shop_' + (sg < 0 ? 'w' : 'e') + '_' + Math.round(yF * 10) + '_' + Math.round(Math.abs(zc)), ix, iz, yF + 0.9, 3.2, '「' + name + '」点单 / 选购', function () {
          toast(kd.say + ' 推荐：' + kd.items[Math.floor(Math.random() * kd.items.length)] + '。');
        });
      }
      makeShop(-1, -902.8, 11.2, 62.4, FL1, 3.4, '方岛便利店', 'bakery');
      makeShop(-1, -891.2, 11.2, 62.4, FL1, 3.4, '云海咖啡 · 站厅店', 'coffee');
      makeShop(-1, -879.6, 11.2, 62.4, FL1, 3.4, '旅途书报', 'book');
      makeShop(1, -902.8, 11.2, 62.4, FL1, 3.4, '海风便当', 'bento');
      makeShop(1, -891.2, 11.2, 62.4, FL1, 3.4, '方岛伴手礼', 'gift');

      // 一层卫生间（东侧 z -885..-874.8，与伴手礼店留出 0.4m 隔墙，可从西面门洞走进去）
      (function () {
        var xB = 74.6, z0 = -885.0, z1 = -874.8, zc = (z0 + z1) / 2, wZ = z1 - z0;
        var dc = -880.2, dw = 2.4, dz0 = dc - dw / 2, dz1 = dc + dw / 2;
        G(1.0, 3.4, 0.2, 62.9, FL1 + 1.7, z0, tileB); G(1.0, 3.4, 0.2, 62.9, FL1 + 1.7, z1, tileB);
        G(0.2, 3.4, wZ, xB, FL1 + 1.7, zc, tileB);
        G(12.2, 0.22, wZ + 0.2, 68.6, FL1 + 3.5, zc, tileB);
        G(12.2, 0.04, wZ - 0.2, 68.6, FL1 + 0.02, zc, tileB);
        // 前墙：留 2.4m 门洞
        var nLen = dz0 - z0, sLen = z1 - dz1;
        G(0.2, 3.4, nLen, 62.5, FL1 + 1.7, (z0 + dz0) / 2, tileB);
        G(0.2, 3.4, sLen, 62.5, FL1 + 1.7, (dz1 + z1) / 2, tileB);
        G(0.2, 1.0, dw, 62.5, FL1 + 2.9, dc, tileB);
        col(62.5, (z0 + dz0) / 2, 0.24, nLen, FL1, FL1 + 3.4, 'st_wcwall');
        col(62.5, (dz1 + z1) / 2, 0.24, sLen, FL1, FL1 + 3.4, 'st_wcwall');
        col(62.5, dc, 0.24, dw, FL1 + 2.4, FL1 + 3.4, 'st_wcwall');
        col(xB, zc, 0.24, wZ, FL1, FL1 + 3.4, 'st_wcwall');
        // 洗手台（东墙靠北）+ 三只龙头 + 镜子
        G(0.72, 0.22, 3.6, 73.9, FL1 + 0.86, -883.0, white); G(0.64, 0.86, 3.4, 74.05, FL1 + 0.43, -883.0, swd);
        col(73.85, -883.0, 0.9, 3.6, FL1, FL1 + 1.0, 'st_sink');
        [-884.0, -883.0, -882.0].forEach(function (sinkZ) { Cyl(0.26, 0.22, 0.12, 73.85, FL1 + 0.99, sinkZ, tileB, 12); G(0.08, 0.28, 0.06, 74.16, FL1 + 1.14, sinkZ, steel); });
        G(0.06, 1.15, 3.4, 74.44, FL1 + 2.05, -883.0, holo);
        textSign('卫生间 · 洗手台 / 无障碍', 4.6, 0.62, 62.38, FL1 + 2.9, dc, -Math.PI / 2, '#2c6f85', '#ffffff', 44);
        // 三个厕位隔间（靠南端）：隔板 + 门 + 指示灯
        var sb = [-879.7, -878.16, -876.62, -875.08];
        for (var ci = 0; ci < 3; ci++) {
          var c0 = sb[ci], c1 = sb[ci + 1], cm = (c0 + c1) / 2;
          G(2.6, 2.2, 0.1, 72.9, FL1 + 1.1, c0, tileB);
          if (ci === 2) G(2.6, 2.2, 0.1, 72.9, FL1 + 1.1, c1, tileB);
          G(0.1, 2.15, 1.35, 71.65, FL1 + 1.07, cm, swd);
          G(0.06, 0.38, 0.2, 71.58, FL1 + 1.08, cm + 0.45, white);
          G(0.08, 0.1, 0.1, 71.58, FL1 + 1.55, cm, ci === 0 ? greenB : redB);
          col(72.9, cm, 2.7, c1 - c0, FL1, FL1 + 2.2, 'st_wcstall');
          Cyl(0.3, 0.26, 0.42, 73.5, FL1 + 0.21, cm, white, 10);
        }
        col(72.9, sb[0], 2.7, 0.12, FL1, FL1 + 2.2, 'st_wcstall');
        col(72.9, sb[3], 2.7, 0.12, FL1, FL1 + 2.2, 'st_wcstall');
      })();

      // ---------- 7. 二层环廊：6 间可走进去的商铺 + 观景台 + 休息座 ----------
      makeShop(-1, -903.0, 14.0, 59.5, FL2, 3.4, '云海咖啡', 'coffee');
      makeShop(-1, -883.0, 14.0, 59.5, FL2, 3.4, '方岛面包', 'bakery');
      makeShop(-1, -863.0, 14.0, 59.5, FL2, 3.4, '旅途书报', 'book');
      makeShop(1, -903.0, 14.0, 59.5, FL2, 3.4, '海风便当', 'bento');
      makeShop(1, -883.0, 14.0, 59.5, FL2, 3.4, '站台小食', 'snack');
      makeShop(1, -863.0, 14.0, 59.5, FL2, 3.4, '伴手礼', 'gift');

      // 二层北侧观景台（北环廊 z -913..-900）：长椅、望远镜、绿植、打卡牌
      [-30, 30].forEach(function (bx) {   // R107：长椅让开 ±10.3 的北出站口通道
        G(10, 0.1, 0.9, bx, FL2 + 0.46, -908.6, swd); col(bx, -908.6, 10.1, 1.0, FL2, FL2 + 0.5, 'st_bench');
        G(10, 0.65, 0.1, bx, FL2 + 0.82, -909.0, swdD);
        [-4.4, 0, 4.4].forEach(function (lg) { G(0.16, 0.46, 0.74, bx + lg, FL2 + 0.23, -908.6, steel); });
      });
      [-24, 24].forEach(function (kx) {
        G(0.26, 1.35, 0.26, kx, FL2 + 0.68, -909.4, blackB); G(0.36, 0.26, 0.72, kx, FL2 + 1.45, -909.2, steel);
        Cyl(0.18, 0.22, 0.95, kx, FL2 + 0.48, -909.4, blackB, 10);
      });
      textSign('方岛中央车站 · 二层观景台', 12.4, 1.0, 0, FL2 + 2.2, -913.2, 0, '#0c3b5a', '#ffe9a8', 54);
      textSign('从这里看见整个水晶穹顶与候车大厅', 11, 0.5, 0, FL2 + 1.35, -913.2, 0, '#134f6c', '#d8f1ff', 38);
      [[-28, -856], [28, -856], [-56, -905], [56, -905]].forEach(function (pp) {
        G(2.0, 0.56, 0.9, pp[0], FL2 + 0.28, pp[1], creamB);
        G(2.1, 0.08, 1.0, pp[0], FL2 + 0.6, pp[1], swdD);
        col(pp[0], pp[1], 2.1, 1.0, FL2, FL2 + 0.64, 'st_planter');
        for (var k = 0; k < 3; k++) {
          var lx2 = pp[0] + (k - 1) * 0.6;
          Cyl(0.05, 0.06, 0.3, lx2, FL2 + 0.76, pp[1], trunkB, 6);
          Cyl(0.3, 0.24, 0.42, lx2, FL2 + 1.1, pp[1], k % 2 ? leafB : leaf2, 8);
        }
      });
      // 二层南侧栏杆边休息卡座
      [[-13, -850.5], [13, -850.5]].forEach(function (bb) {
        G(5.2, 0.44, 1.1, bb[0], FL2 + 0.22, bb[1], seatB); col(bb[0], bb[1], 5.3, 1.2, FL2, FL2 + 0.9, 'st_sofa');
        G(5.2, 0.64, 0.16, bb[0], FL2 + 0.72, bb[1] + 0.52, seatB);
        G(5.6, 0.08, 1.4, bb[0], FL2 + 0.47, bb[1], swdD);
      });

      // ---------- 8. 室内灯光（暖白主光 + 闸机区冷光补光）----------
      light(-38, 7.4, -878, 0xfff1dc, 1.55, 62);
      light(38, 7.4, -878, 0xfff1dc, 1.55, 62);
      light(0, 8.2, -892, 0xfff6e8, 1.3, 55);
      light(0, 7.0, -858, 0xeaf6ff, 1.15, 46);
      light(-64, 13.2, -884, 0xffe9c8, 1.0, 36);
      light(64, 13.2, -884, 0xffe9c8, 1.0, 36);

      // ---------- 9. 主入口雨棚、站名、八个开放出入口亭、站前广场 ----------
      (function () {
        // 入口大雨棚：钢柱 + 玻璃雨棚 + 正面站名
        var cy = FL1 + 4.95;
        G(27, 0.34, 14, SX, cy, -839.8, mt2);
        G(25.6, 0.1, 12.6, SX, cy - 0.22, -839.8, gl2);
        [-11.8, 11.8].forEach(function (px) {
          [-835.2, -844.2].forEach(function (pz) { G(0.52, 4.75, 0.52, px, FL1 + 2.38, pz, mt2); col(px, pz, 0.62, 0.62, 1.2, cy, 'st_col'); });
        });
        textSign('方岛中央车站', 18, 2.0, SX, cy + 1.45, -832.78, 0, '#f7fbfd', '#0d4e6a', 92);
        G(18.8, 2.36, 0.22, SX, cy + 1.45, -832.95, tealB);
        // 雨棚下暖光筒灯
        for (var dl = -4; dl <= 4; dl++) G(0.65, 0.08, 0.65, dl * 2.8, cy - 0.36, -840, warmL);
      })();

      // 站前广场铺装
      G(150, 0.16, 46, SX, 0.08, SZ + D / 2 + 22, st);
      G(152, 0.06, 1.2, SX, 0.18, SZ + D / 2 + 45, dk);
      [-1, 1].forEach(function (sg) { G(1.2, 0.06, 46, SX + sg * 75, 0.18, SZ + D / 2 + 22, dk); });
      pad(-75, 75, SZ + D / 2 - 1, SZ + D / 2 + 45, 0.16, 'st_plaza');
      // 广场花坛 / 长椅（避开主入口中轴与八个出入口亭）
      [[-33, -826], [33, -826], [-56, -812], [56, -812], [-28, -806], [28, -806]].forEach(function (pf) {
        G(4.4, 0.65, 2.2, pf[0], 0.48, pf[1], creamB); col(pf[0], pf[1], 4.5, 2.3, 0.1, 0.7, 'st_planter');
        for (var k = 0; k < 4; k++) Cyl(0.55, 0.62, 0.85, pf[0] - 1.5 + k * 1.0, 1.02, pf[1] + (k % 2 ? 0.22 : -0.2), k % 2 ? leaf2 : leafB, 8);
        for (var k2 = 0; k2 < 3; k2++) Cyl(0.18, 0.18, 0.26, pf[0] - 1.2 + k2 * 1.2, 1.52, pf[1], flowerB, 8);
      });
      [[-44, -817], [44, -817]].forEach(function (bn) {
        G(3.6, 0.1, 0.9, bn[0], 0.56, bn[1], swd); col(bn[0], bn[1], 3.7, 1.0, 0.16, 0.62, 'st_bench');
        G(3.6, 0.62, 0.1, bn[0], 0.92, bn[1] - 0.42, swdD);
        [-1.4, 1.4].forEach(function (lg) { G(0.14, 0.42, 0.76, bn[0] + lg, 0.34, bn[1], steel); });
      });

      // 八个开放出入口亭（A–D 西侧 / E–H 东侧）：四柱雨棚 + 玻璃挡风墙 + 长椅 + 导视，全都可以走进去，不再用实心盒子挡路
      var EXL = ['A', 'B', 'C', 'D'], EXR = ['E', 'F', 'G', 'H'];
      var EXSUB = ['出租车 · 公交', '出租车 · 网约车', '停车场 · 接驳车', '海滨步道 · 自行车'];
      [-1, 1].forEach(function (sg) {
        for (var i = 0; i < 4; i++) {
          var ex = SX + sg * (22 + i * 25), ez = SZ + D / 2 + 18 + i * 2;
          var letter = (sg < 0 ? EXL : EXR)[i];
          // 顶棚 + 玻璃雨棚
          G(9.0, 0.4, 5.6, ex, 4.05, ez, tealB);
          G(8.2, 0.1, 4.9, ex, 3.82, ez, gl2);
          // 四根钢柱
          [[-3.8, -2.2], [3.8, -2.2], [-3.8, 2.2], [3.8, 2.2]].forEach(function (c2) {
            G(0.28, 3.7, 0.28, ex + c2[0], 1.85, ez + c2[1], mt2);
            col(ex + c2[0], ez + c2[1], 0.36, 0.36, 0.16, 3.8, 'st_exitcol');
          });
          // 北侧挡风玻璃（贴车站一侧），南侧开放
          G(7.7, 3.4, 0.08, ex, 1.88, ez - 2.2, gl2);
          col(ex, ez - 2.2, 7.8, 0.16, 0.16, 3.65, 'st_exitwall');
          // 长椅（亭内北侧）
          G(4.2, 0.1, 0.9, ex, 0.62, ez - 1.25, swd); G(4.2, 0.55, 0.1, ex, 0.95, ez - 1.68, swdD);
          col(ex, ez - 1.25, 4.3, 1.0, 0.16, 0.7, 'st_bench');
          // 灯箱
          var et = textSign(letter + ' 口  ·  出站', 6.6, 1.25, ex, 4.32, ez + 2.83, 0, '#0c3b5a', '#ffe9a8', 66);
          textSign(EXSUB[i], 5.2, 0.45, ex, 3.35, ez + 2.62, 0, '#134f6c', '#d8f1ff', 36);
          // 出口编号立柱
          G(0.6, 1.9, 0.6, ex - 4.4, 0.98, ez + 2.15, tealB);
          textSign(letter, 0.52, 0.62, ex - 4.4, 1.35, ez + 2.47, 0, '#0d4e6a', '#ffffff', 78);
        }
      });

      // ---------- 10. 站后崖壁停车场（保留并补足细节，平台顶面 y=7.7）----------
      (function () {
        var pz = SZ - D / 2 - 12;
        G(120, 1.4, 44, SX, 7, pz, st);
        G(122, 0.8, 1.6, SX, 6.2, pz + 22, dk);
        for (var c = 0; c < 7; c++) {
          var cx = SX - 54 + c * 18;
          G(1.8, 14, 1.8, cx, 0, pz + 16, mt2);
          G(1.2, 16, 1.2, cx, -1, pz - 18, dk);
        }
        G(120, 1.1, 0.2, SX, 8.2, pz - 22, mt2);
        col(SX, pz - 22, 120, 0.4, 7, 9, 'lot_rail');
        var cars = [[-48, -8], [-28, -8], [-8, -8], [12, -8], [32, -8], [48, -8], [-48, 8], [-28, 8], [-8, 8], [12, 8], [32, 8], [48, 8]];
        cars.forEach(function (c, ci) {
          var x = SX + c[0], z = pz + c[1];
          var bodyCol = [0xf2f4f6, 0xd7dde2, 0x5b7f9c, 0xc9d4dc][ci % 4];
          var cb = new THREE.Color(bodyCol).toArray ? null : null;
          // 用独立网格上色，不再是清一色白盒
          var bmat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.42, metalness: 0.25 });
          var body = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, 2.15), bmat); body.position.set(x, 8.25, z); _SC.add(body);
          var cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 1.95), bmat); cab.position.set(x + 0.25, 9.05, z); _SC.add(cab);
          var glw = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 1.98), new THREE.MeshStandardMaterial({ color: 0x7fb6d0, roughness: 0.12, metalness: 0.35 })); glw.position.set(x + 0.25, 9.08, z); _SC.add(glw);
          [[-1.45, -1.05], [-1.45, 1.05], [1.45, -1.05], [1.45, 1.05]].forEach(function (w) {
            var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0x1c2228, roughness: 0.85 })); wh.rotation.x = Math.PI / 2; wh.position.set(x + w[0], 7.86, z + w[1]); _SC.add(wh);
          });
          col(x, z, 4.5, 2.25, 7, 9.6, 'parked_car');
        });
        for (var l = 0; l < 13; l++) G(0.12, 0.04, 30, SX - 58 + l * 9.6, 7.72, pz + 4, dk);
        // 停车场电梯厅/楼梯间外观 + 标牌（面向站后）
        G(6, 6.2, 5, SX + 56, 10.8, pz + 10, st); G(6.4, 0.4, 5.4, SX + 56, 14.1, pz + 10, dk);
        textSign('崖壁停车场 P', 6.4, 1.0, SX + 56, 13.0, pz + 7.42, 0, '#0c3b5a', '#ffe9a8', 56);
      })();

      // ---------- 11. 站后货运小路（第47/48章道具保留）----------
      (function () {
        var mt = batch('metal'), dkg = batch('stDarkGray'), wd = batch('wood'), cv = batch('parkCars');
        var bx = -60, bz = SZ - 72;
        G(2.2, 2.8, 0.16, bx, 1.4, bz, dkg);
        G(2.4, 0.16, 0.2, bx, 2.8, bz, mt);
        G(0.16, 2.8, 0.2, bx - 1.1, 1.4, bz, mt);
        G(0.16, 2.8, 0.2, bx + 1.1, 1.4, bz, mt);
        for (var vg = 0; vg < 5; vg++) G(1.6, 0.08, 0.1, -46, 1.0 + vg * 0.3, bz, mt);
        for (var pk = 0; pk < 2; pk++) G(2.0, 0.12, 1.4, -66, 0.1 + pk * 0.18, SZ - 82, wd);
        G(0.9, 0.7, 0.9, -64, 0.35, SZ - 92, cv);
        G(0.7, 0.55, 0.7, -62.5, 0.28, SZ - 90.5, cv);
      })();

      // ---------- R107：二层北出站口 → 真空管道站台 玻璃连廊 A/B（跨站后停车场上空）----------
      (function () {
        var HW = batch('hospWhite'), HT = batch('hospTeal'), HGl = batch('hospGlass'), HWa = batch('hospWarm');
        function B(b, w, h, d, x, y, z) { b.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z)); }
        [-10.3, 10.3].forEach(function (bx, bi) {
          // 廊桥地面（z -914..-944 平段 y=10.4）+ 12 级台阶（z -944..-954.8 升到 12.3）+ 平台（到 z -958）
          B(HGl, 6.4, 0.3, 30, bx, 10.25, -929);
          pad(bx - 3.2, bx + 3.2, -944, -914, 10.4, 'st_bridge');
          for (var s = 0; s < 12; s++) {
            var sy = 10.4 + (s + 1) * 0.1583, sz0 = -944 - (s + 1) * 0.9, sz1 = -944 - s * 0.9;
            B(HW, 6.4, sy - 10.05, 0.92, bx, (sy + 10.05) / 2, (sz0 + sz1) / 2);
            pad(bx - 3.2, bx + 3.2, sz0, sz1, sy, 'st_step');
          }
          B(HW, 6.4, 0.55, 3.2, bx, 12.02, -956.4);
          pad(bx - 3.2, bx + 3.2, -958, -954.8, 12.3, 'st_bridge');
          // 两侧玻璃 + 白框 + 顶棚 + 青色檐口 + 暖光灯带
          [-3.24, 3.24].forEach(function (dx) {
            B(HGl, 0.1, 2.95, 44.2, bx + dx, 11.86, -936);
            col(bx + dx, -936, 0.22, 44.4, 10.4, 13.5, 'st_bridge_rail');
            for (var pz = -914.4; pz >= -957.8; pz -= 4.8) B(mt2, 0.24, 3.0, 0.24, bx + dx, 11.9, pz);
          });
          B(HW, 7.1, 0.3, 44.8, bx, 13.72, -936);
          B(HT, 7.2, 0.3, 0.34, bx, 13.72, -913.7); B(HT, 7.2, 0.3, 0.34, bx, 13.72, -958.3);
          B(HT, 0.34, 0.3, 44.8, bx - 3.53, 13.72, -936); B(HT, 0.34, 0.3, 44.8, bx + 3.53, 13.72, -936);
          [-1.35, 1.35].forEach(function (lx2) { B(HWa, 0.5, 0.07, 40, bx + lx2, 13.54, -936); });
          // 廊桥立柱（落在停车场平台上）
          [-920, -930, -940].forEach(function (pz2) {
            [-2.55, 2.55].forEach(function (dx2) {
              B(HW, 0.46, 2.3, 0.46, bx + dx2, 8.85, pz2);
              col(bx + dx2, pz2, 0.55, 0.55, 7.7, 10.0, 'st_bridge_col');
            });
          });
          // 入口两侧引导牌（二层站厅内朝南）
          textSign(bi === 0 ? '← 1 站台 · 天空王国（信风号）' : '2 站台 · 康岛（信天翁号）→', 11, 0.95, bx, FL2 + 4.55, -912.86, 0, '#0d4e6a', '#ffe9a8', 50);
        });
        textSign('北出站口 NORTH EXIT · 真空管道站台 VACUUM PLATFORM', 26, 1.0, 0, FL2 + 6.25, -912.86, 0, '#0c3b5a', '#9fe8ff', 48);
        C.exclRect(-30, 30, -1064, -944);
      })();

      C.addLandmark({ id: 'central_station', x: SX, z: SZ, door: [SX, SZ + D / 2 + 2] });
    })();

    // 站前广场喷泉
    batch('plazaStone').push(new THREE.CylinderGeometry(9, 9.6, 0.55, 28).translate(0, 0.28, -52));
    batch('holo').push(new THREE.CylinderGeometry(0.5, 0.9, 4.2, 12).translate(0, 2.4, -52));
    batch('plazaStone').push(new THREE.CylinderGeometry(6.2, 6.4, 0.42, 24).translate(0, 0.5, -52));
    XF.world.addCircle(0, -52, 9.4, -1, 1.0, 'fountain');

    // 考据：小方趣生活1 第1/32/47/48章 站前广场 —— 鸽子群低模、街头艺人小提琴盒、导览图立牌
    (function () {
      var cv = batch('parkCars'), mt = batch('metal'), wd = batch('wood');
      // 鸽子群低模（喷泉周边，少量停在台沿）
      var doveCols = [[0.92, 0.93, 0.94], [0.78, 0.8, 0.82], [0.88, 0.86, 0.84]];
      for (var dv = 0; dv < 10; dv++) {
        var ang = dv / 10 * Math.PI * 2, dr = 10.5 + (dv % 3) * 1.4;
        var dx = Math.cos(ang) * dr, dz = -52 + Math.sin(ang) * dr;
        var dy = dv < 3 ? 0.55 : 0.22;
        cv.push(colorBox(0.28, 0.2, 0.36, dx, dy, dz, doveCols[dv % 3]));
        cv.push(colorBox(0.16, 0.16, 0.16, dx, dy + 0.18, dz + 0.12, doveCols[dv % 3]));
      }
      // 街头艺人小提琴盒（开盒 + 支架），喷泉西南侧
      var vx = -32, vz = -60;
      wd.push(new THREE.BoxGeometry(1.5, 0.1, 0.9).translate(vx, 0.12, vz));
      var lid = new THREE.BoxGeometry(1.5, 0.08, 0.9); lid.rotateX(-0.7); lid.translate(vx, 0.5, vz - 0.4); wd.push(lid);
      mt.push(new THREE.BoxGeometry(0.08, 0.5, 0.08).translate(vx - 0.6, 0.25, vz));
      mt.push(new THREE.BoxGeometry(0.08, 0.5, 0.08).translate(vx + 0.6, 0.25, vz));
      // 导览图立牌（喷泉东北侧）
      var gx = 32, gz = -60;
      mt.push(new THREE.BoxGeometry(0.16, 1.7, 0.16).translate(gx, 0.85, gz));
      var gtex = M.textTexture('方岛导览图', { w: 512, h: 320, bg: '#eef4f0', fg: '#2b5a42', size: 44 });
      var gpl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.25), new THREE.MeshBasicMaterial({ map: gtex, toneMapped: false }));
      gpl.position.set(gx, 1.8, gz); _SC.add(gpl);
    })();

    // 方岛中心商场（-200, 190）
    C.exclRect(-256, -144, 150, 232);
    C.addBuilding({ x: -200, z: 190, w: 108, d: 70, h: 26, style: 'office', tone: 0, door: false });
    addSignQuad(-200, 25.6, 225.3, 46, 3.2, 'S', '方岛中心商场 · CENTRAL MALL');
    addSignQuad(-229, 21.2, 225.3, 16, 2.5, 'S', '河马先生 · 4F');
    addSignQuad(-171, 21.2, 225.3, 16, 2.5, 'S', '千达影城 · 5F');
    addSignQuad(-200, 16.6, 225.3, 22, 2.2, 'S', '海中捞火锅 · 3F 美食天地');
    // 彩色竖招
    addSignQuad(-252.2, 14, 190, 3.2, 20, 'W', '方岛中心商场');
    addSignQuad(-147.8, 16, 190, 3.2, 22, 'E', '3F 美食广场');
    C.addLandmark({ id: 'mall', x: -200, z: 190, door: [-200, 225.6] });

    // 数码港（240, -150）
    C.exclRect(196, 286, -186, -114);
    C.addBuilding({ x: 240, z: -150, w: 84, d: 58, h: 19, style: 'office', tone: 2, door: true });
    addSignQuad(240, 18.6, -120.7, 38, 2.8, 'S', '数码港 · DIGITAL PORT');
    addSignQuad(196.8, 11, -150, 2.6, 14, 'W', '方芯 Z50');
    addSignQuad(283.2, 13, -150, 2.6, 16, 'E', '装机 · 回收');
    // 考据：小方趣生活1 第9/14章、小方趣生活2 第93章 数码港分区店招与橱窗陈列 —— CYPHER Core / Aethelgard / 方芯直营 / 大米之家
    (function () {
      var mt = batch('metal'), wd = batch('wood'), cv = batch('parkCars');
      // 一层门面分区店招（图集合并，不增 draw call）
      addSignQuad(210, 6.4, -120.5, 13, 2.2, 'S', 'CYPHER Core');
      addSignQuad(236, 6.4, -120.5, 13, 2.2, 'S', 'Aethelgard');
      addSignQuad(262, 6.4, -120.5, 11, 2.2, 'S', '方芯直营');
      addSignQuad(279, 6.4, -120.5, 9, 2.2, 'S', '大米之家');
      // 分区吊牌（门头下方小挂牌）
      addSignQuad(210, 4.2, -120.4, 6.4, 0.9, 'S', '机箱电源');
      addSignQuad(236, 4.2, -120.4, 6.4, 0.9, 'S', '存储配件');
      addSignQuad(262, 4.2, -120.4, 6.4, 0.9, 'S', '外设区');
      // 橱窗陈列：侧透 RGB 机箱 ×3、双风扇显卡、显示器阵列（玻璃内侧低模）
      var shelfZ = -123.6;
      wd.push(new THREE.BoxGeometry(30, 0.1, 0.6).translate(238, 0.9, shelfZ));
      for (var ci = 0; ci < 3; ci++) {
        var ix = 206 + ci * 11;
        cv.push(colorBox(1.5, 2.0, 0.9, ix, 1.9, shelfZ, [0.16, 0.18, 0.22]));
        cv.push(colorBox(0.16, 1.8, 0.92, ix - 0.6, 1.9, shelfZ, ci % 2 ? [0.2, 0.8, 0.9] : [0.9, 0.5, 0.8]));
        mt.push(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10).rotateX(Math.PI / 2).translate(ix, 1.7, shelfZ + 0.46));
        mt.push(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 10).rotateX(Math.PI / 2).translate(ix, 2.2, shelfZ + 0.46));
      }
      // 双风扇显卡（板卡 + 双扇）
      cv.push(colorBox(3.4, 0.16, 1.4, 238, 1.2, shelfZ + 0.2, [0.14, 0.16, 0.2]));
      [-0.9, 0.9].forEach(function (gx3) {
        mt.push(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12).rotateX(Math.PI / 2).translate(238 + gx3, 1.32, shelfZ + 0.2));
      });
      // 显示器阵列（三台小屏）
      for (var di = 0; di < 3; di++) {
        var dx = 258 + di * 6;
        cv.push(colorBox(1.6, 1.1, 0.1, dx, 1.9, shelfZ, [0.1, 0.14, 0.18]));
        mt.push(new THREE.BoxGeometry(0.14, 0.5, 0.14).translate(dx, 1.25, shelfZ));
      }
      // 大米之家：橙色门头灯箱 + 玻璃小海报（仅文字，不贴真实商标）
      var riceTex = M.textTexture('大米之家', { w: 512, h: 256, bg: '#e8862e', fg: '#fff7e8', size: 64 });
      var ricePl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: riceTex, toneMapped: false }));
      ricePl.position.set(279, 1.9, -120.4); _SC.add(ricePl);
    })();
    C.addLandmark({ id: 'digital', x: 240, z: -150, door: [240, -120.6] });

    // 方岛书城（-250, -190）—— R21 第 1 栋精修：门廊柱廊 + 整面玻璃橱窗 + 二层阅读区玻璃带 + 屋顶天窗 + 巨型书雕塑广场
    C.exclRect(-280, -220, -216, -164);
    C.addBuilding({ x: -250, z: -190, w: 46, d: 40, h: 17, style: 'shop', tone: 2, door: false });
    addSignQuad(-250, 16.4, -169.6, 24, 2.0, 'S', '方岛书城');
    (function () {
      var x0 = -250, zF = -170;                       // 南立面基准线
      var st = batch('stStone'), dkg = batch('stDarkGray'), ps = batch('plazaStone');
      var wd = batch('wood'), gl = batch('tunnelGlass'), mt = batch('metal'), rw = batch('shedRoof');
      var cv = batch('parkCars');
      // 1) 入口三级大台阶 + 无障碍坡道（广场侧）
      st.push(new THREE.BoxGeometry(22.6, 0.15, 1.0).translate(x0, 0.075, -165.7));
      st.push(new THREE.BoxGeometry(21.4, 0.30, 1.0).translate(x0, 0.15, -166.5));
      st.push(new THREE.BoxGeometry(20.2, 0.45, 2.2).translate(x0, 0.225, -167.9));
      dkg.push(new THREE.BoxGeometry(22.8, 0.05, 0.14).translate(x0, 0.155, -165.24));
      dkg.push(new THREE.BoxGeometry(21.6, 0.05, 0.14).translate(x0, 0.305, -166.04));
      XF.world.addBox(x0, -167.9, 20.2, 2.2, -1, 0.45, 'bk_step');
      XF.world.addBox(x0, -166.5, 21.4, 1.0, -1, 0.30, 'bk_step');
      XF.world.addBox(x0, -165.7, 22.6, 1.0, -1, 0.15, 'bk_step');
      // 入口广场铺装（暖色石材地砖）
      ps.push(new THREE.BoxGeometry(48, 0.06, 16).translate(x0, 0.03, -158.6));
      // 2) 主入口柱廊：4 根木饰圆柱 + 深铜色雨棚 + 暖色檐口灯带
      [-259.2, -240.8].forEach(function (cx) {
        st.push(new THREE.CylinderGeometry(0.34, 0.4, 5.0, 10).translate(cx, 2.95, -164.7));
        st.push(new THREE.CylinderGeometry(0.52, 0.56, 0.35, 10).translate(cx, 0.62, -164.7));
        dkg.push(new THREE.CylinderGeometry(0.44, 0.44, 0.32, 10).translate(cx, 5.35, -164.7));
        XF.world.addCircle(cx, -164.7, 0.5, -1, 5.2, 'bk_col');
      });
      rw.push(new THREE.BoxGeometry(21.6, 0.42, 6.2).translate(x0, 5.72, -166.9));
      dkg.push(new THREE.BoxGeometry(21.9, 0.34, 0.5).translate(x0, 5.72, -163.85));  // 雨棚沿口
      dkg.push(new THREE.BoxGeometry(21.9, 0.1, 0.16).translate(x0, 5.49, -163.62));
      addSignQuad(x0, 5.78, -163.58, 15.5, 0.92, 'S', '方岛书城 · 阅读 咖啡 文创');
      // 3) 一层整面落地玻璃橱窗 + 金属窗棂 + 木门套
      gl.push(new THREE.BoxGeometry(15.2, 4.5, 0.12).translate(x0, 2.7, zF + 0.1));
      for (var mi = -3; mi <= 3; mi++) mt.push(new THREE.BoxGeometry(0.13, 4.5, 0.18).translate(x0 + mi * 2.5, 2.7, zF + 0.14));
      mt.push(new THREE.BoxGeometry(15.3, 0.16, 0.2).translate(x0, 4.95, zF + 0.14));
      wd.push(new THREE.BoxGeometry(15.8, 0.55, 0.34).translate(x0, 5.24, zF + 0.2));
      wd.push(new THREE.BoxGeometry(0.5, 4.6, 0.34).translate(x0 - 7.9, 2.75, zF + 0.2));
      wd.push(new THREE.BoxGeometry(0.5, 4.6, 0.34).translate(x0 + 7.9, 2.75, zF + 0.2));
      // 橱窗里的书架陈列（木色层板 + 彩色书脊小盒子，隔着玻璃能看见）
      wd.push(new THREE.BoxGeometry(13.6, 0.09, 0.5).translate(x0, 1.55, zF - 0.18));
      wd.push(new THREE.BoxGeometry(13.6, 0.09, 0.5).translate(x0, 2.75, zF - 0.18));
      wd.push(new THREE.BoxGeometry(13.6, 0.09, 0.5).translate(x0, 3.95, zF - 0.18));
      var bkCols = [[0.86, 0.36, 0.32], [0.95, 0.78, 0.36], [0.32, 0.56, 0.74], [0.42, 0.66, 0.46], [0.72, 0.5, 0.78], [0.93, 0.9, 0.84], [0.9, 0.56, 0.3]];
      for (var bi2 = 0; bi2 < 46; bi2++) {
        var bx = x0 - 6.5 + (bi2 % 23) * 0.59, by = (bi2 < 23 ? 1.88 : 3.08) + ((bi2 * 7) % 3) * 0.02;
        var bwd = 0.11 + ((bi2 * 13) % 4) * 0.025, bh = 0.34 + ((bi2 * 5) % 4) * 0.06;
        cv.push(colorBox(bwd, bh, 0.32, bx, by + bh / 2 - 0.16, zF - 0.16, bkCols[bi2 % bkCols.length]));
      }
      // 4) 二、三层阅读区通长玻璃带 + 暖木窗台 + 竖向遮阳翼
      [9.1, 12.9].forEach(function (gy) {
        gl.push(new THREE.BoxGeometry(36, 2.3, 0.12).translate(x0, gy, zF + 0.08));
        wd.push(new THREE.BoxGeometry(37, 0.42, 0.42).translate(x0, gy - 1.36, zF + 0.14));
        for (var fi2 = -8; fi2 <= 8; fi2++) mt.push(new THREE.BoxGeometry(0.14, 2.34, 0.2).translate(x0 + fi2 * 2.25, gy, zF + 0.14));
        mt.push(new THREE.BoxGeometry(36.2, 0.14, 0.2).translate(x0, gy + 1.18, zF + 0.14));
        mt.push(new THREE.BoxGeometry(36.2, 0.14, 0.2).translate(x0, gy - 1.18, zF + 0.14));
      });
      // 两侧实墙上的暖木竖向格栅
      [-268.5, -264.4, -235.6, -231.5].forEach(function (fx) {
        wd.push(new THREE.BoxGeometry(0.42, 16.4, 0.55).translate(fx, 8.4, zF + 0.22));
      });
      // 5) 屋顶：两条长天窗（阅读中庭采光顶）+ 边框 + 屋顶书页造型女儿墙
      [-184.5, -195.5].forEach(function (rz) {
        gl.push(new THREE.BoxGeometry(15, 0.55, 5.2).translate(x0, 17.35, rz));
        mt.push(new THREE.BoxGeometry(15.8, 0.22, 0.3).translate(x0, 17.26, rz - 2.8));
        mt.push(new THREE.BoxGeometry(15.8, 0.22, 0.3).translate(x0, 17.26, rz + 2.8));
        for (var sk = -2; sk <= 2; sk++) mt.push(new THREE.BoxGeometry(0.18, 0.5, 5.4).translate(x0 + sk * 3.6, 17.42, rz));
      });
      // 6) 入口广场地标：巨型三本叠放书雕塑 + 翻开的书页
      var sx = -235.2, sz = -163.6;
      cv.push(colorBox(3.5, 0.5, 2.4, sx, 0.25, sz, [0.16, 0.42, 0.6], 0.22));
      cv.push(colorBox(3.1, 0.42, 2.15, sx - 0.15, 0.71, sz + 0.12, [0.84, 0.36, 0.3], -0.18));
      cv.push(colorBox(2.6, 0.4, 1.85, sx + 0.2, 1.12, sz - 0.05, [0.94, 0.76, 0.32], 0.34));
      cv.push(colorBox(2.3, 0.1, 1.6, sx + 0.16, 1.36, sz - 0.04, [0.96, 0.94, 0.88], 0.34));
      XF.world.addCircle(sx, sz, 2.1, -1, 1.5, 'bk_sculpt');
      // 翻开的书（两片斜插的白色书页）
      var pgL = new THREE.BoxGeometry(1.7, 0.12, 2.1); pgL.rotateZ(0.42); pgL.translate(sx + 6.2, 0.86, sz + 0.2); cv.push(pgL);
      var pgR = new THREE.BoxGeometry(1.7, 0.12, 2.1); pgR.rotateZ(-0.42); pgR.translate(sx + 7.6, 0.86, sz + 0.2); cv.push(pgR);
      cv.push(colorBox(3.2, 0.32, 2.3, sx + 6.9, 0.26, sz + 0.2, [0.22, 0.5, 0.66]));
      XF.world.addCircle(sx + 6.9, sz + 0.2, 1.9, -1, 1.2, 'bk_sculpt');
      // 7) 广场阅读长椅 + 花池 + 书报亭小推车
      [[-262.5, -161.6, 0.12], [-244.5, -161.0, -0.1]].forEach(function (bn) {
        var bg = new THREE.BoxGeometry(3.4, 0.14, 0.7); bg.rotateY(bn[2]); bg.translate(bn[0], 0.52, bn[1]); wd.push(bg);
        var bs = new THREE.BoxGeometry(3.4, 0.62, 0.12); bs.rotateY(bn[2]); bs.translate(bn[0], 0.86, bn[1] - 0.32); wd.push(bs);
        dkg.push(new THREE.BoxGeometry(0.14, 0.46, 0.6).translate(bn[0] - 1.3, 0.23, bn[1]));
        dkg.push(new THREE.BoxGeometry(0.14, 0.46, 0.6).translate(bn[0] + 1.3, 0.23, bn[1]));
        XF.world.addBox(bn[0], bn[1], 3.4, 0.8, -1, 0.56, 'bk_bench');
      });
      // 两个石材花池（前两棵小树由 P.addTree 种下）
      [[-270, -160.5], [-229.5, -160.5]].forEach(function (pl) {
        st.push(new THREE.BoxGeometry(4.2, 0.62, 2.4).translate(pl[0], 0.31, pl[1]));
        batch('hedge').push(new THREE.BoxGeometry(3.6, 0.5, 1.8).translate(pl[0], 0.86, pl[1]));
        XF.world.addBox(pl[0], pl[1], 4.2, 2.4, -1, 0.9, 'bk_planter');
        P.addTree(pl[0], pl[1], 0.95);
      });
      // 门口“今日推荐 / 新书上架”立牌（贴图小牌）
      dkg.push(new THREE.BoxGeometry(0.12, 1.5, 0.12).translate(x0 + 9.6, 0.75, -161.4));
      dkg.push(new THREE.BoxGeometry(1.7, 1.05, 0.12).translate(x0 + 9.6, 1.9, -161.4));
      addSignQuad(x0 + 9.6, 1.9, -161.32, 1.55, 0.9, 'S', '本周新书 · 榜单 TOP10');

      // 考据：小方趣生活1 第13章 书城一层漫画卡通专区；第43章 阅读咖啡陈列 —— 漫画橱窗贴图 + 人物立牌 + 专区吊牌 + 楼层窗贴 + 咖啡伞座 + 书报推车
      // 1F 漫画橱窗贴图（彩色漫画封面阵列，挂在落地玻璃内侧，不另加碰撞）
      (function () {
        var cvTex = U.canvas(1024, 320, function (ctx, w, h) {
          ctx.fillStyle = '#1d2226'; ctx.fillRect(0, 0, w, h);
          var cols = ['#e8564a', '#f2b13c', '#4a90c8', '#56a862', '#9a6ac8', '#e88a5a', '#62b8c8', '#d86a9a'];
          for (var i = 0; i < 8; i++) {
            var px = 18 + i * 124, pw = 108, ph = 280;
            ctx.fillStyle = cols[i]; ctx.fillRect(px, 18, pw, ph);
            ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(px, ph - 46, pw, 30);
            ctx.fillStyle = 'rgba(40,40,40,.8)'; ctx.fillRect(px + 10, ph - 38, pw - 20, 8);
            ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(px + pw / 2, 110, 34, 0, Math.PI * 2); ctx.fill();
          }
        });
        var tex = U.tex(cvTex);
        var pl = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 3.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        pl.position.set(x0, 2.7, zF + 0.18); _SC.add(pl);
      })();
      // 两个漫画人物立牌（低模板身 + 胶囊黑眼睛，路人不穿衣）
      [[x0 - 13.5, -164.6, 0.86, 0.34, 0.72], [x0 + 13.5, -164.6, 0.34, 0.62, 0.86]].forEach(function (q) {
        var bx = q[0], bz = q[1], c1 = [q[2], q[3], q[4]];
        dkg.push(new THREE.BoxGeometry(0.1, 1.7, 0.1).translate(bx, 0.85, bz));
        cv.push(colorBox(1.1, 1.5, 0.12, bx, 1.05, bz, [0.96, 0.96, 0.93]));
        cv.push(colorBox(0.62, 0.62, 0.14, bx, 1.55, bz, c1));
        cv.push(colorBox(0.16, 0.08, 0.05, bx - 0.14, 1.56, bz + 0.08, [0.05, 0.05, 0.06]));
        cv.push(colorBox(0.16, 0.08, 0.05, bx + 0.14, 1.56, bz + 0.08, [0.05, 0.05, 0.06]));
      });
      // 「漫画卡通专区」小吊牌（檐口下方）
      addSignQuad(x0 - 4, 4.6, -163.7, 3.4, 0.7, 'S', '漫画卡通专区');
      // 2F 窗贴「青少年读物 · 科普世界」；4F 窗贴「专业教材」（保持四层结构，不加楼层）
      var tex2 = M.textTexture('青少年读物 · 科普世界', { w: 768, h: 160, bg: '#eef4f6', fg: '#2b5a72', size: 44 });
      var pl2 = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.9), new THREE.MeshBasicMaterial({ map: tex2, toneMapped: false }));
      pl2.position.set(x0 - 10, 9.1, zF + 0.16); _SC.add(pl2);
      var tex4 = M.textTexture('专业教材', { w: 512, h: 160, bg: '#f3efe6', fg: '#6a5236', size: 48 });
      var pl4 = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.9), new THREE.MeshBasicMaterial({ map: tex4, toneMapped: false }));
      pl4.position.set(x0 + 10, 12.9, zF + 0.16); _SC.add(pl4);
      // 咖啡遮阳伞座 2 组（伞 + 圆桌 + 两凳），广场前缘、避开台阶与既有座椅
      [[x0 - 18, -152.4], [x0 + 18, -152.4]].forEach(function (u, ui) {
        var ux = u[0], uz = u[1];
        mt.push(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6).translate(ux, 1.3, uz));
        batch(ui % 2 ? 'awningRed' : 'awningYellow').push(new THREE.ConeGeometry(1.9, 0.8, 10).translate(ux, 2.75, uz));
        wd.push(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 12).translate(ux, 0.72, uz));
        wd.push(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6).translate(ux, 0.36, uz));
        [[-0.9, 0.2], [0.9, -0.2]].forEach(function (st) {
          wd.push(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 8).translate(ux + st[0], 0.16, uz + st[1]));
        });
      });
      // 书报小推车（车身 + 轮 + 叠放书刊）
      (function () {
        var cx2 = x0 - 8.5, cz2 = -153.6;
        wd.push(new THREE.BoxGeometry(1.4, 0.8, 0.8).translate(cx2, 0.6, cz2));
        cv.push(colorBox(1.2, 0.3, 0.6, cx2, 1.15, cz2, [0.36, 0.56, 0.74]));
        cv.push(colorBox(1.0, 0.26, 0.5, cx2 + 0.1, 1.48, cz2, [0.86, 0.36, 0.32]));
        mt.push(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8).rotateZ(Math.PI / 2).translate(cx2 - 0.6, 0.2, cz2 + 0.3));
        mt.push(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8).rotateZ(Math.PI / 2).translate(cx2 - 0.6, 0.2, cz2 - 0.3));
      })();
    })();
    C.addLandmark({ id: 'bookstore', x: -250, z: -190, door: [-250, -169.8] });

    // 医疗中心（1060, 180）—— R22 第 2 栋：素墙 + 真实 3D 凸窗（每扇窗内是真实小房间陈设）+ 真实玻璃门厅（可走进去）
    C.exclRect(1008, 1112, 140, 222);
    C.addBuilding({ x: 1060, z: 180, w: 94, d: 70, h: 31, style: 'blank', tone: 0, door: false });
    addSignQuad(1060, 30.4, 215.4, 40, 2.8, 'S', '东岸社区医疗中心');
    (function () {
      var hx = 1060, zF = 215, wh = 31;
      var st = batch('stStone'), wh2 = batch('gateWhite'), gl = batch('tunnelGlass'), mt = batch('metal'), wd = batch('wood'), cv = batch('parkCars'), lg = batch('lampGlow'), dkg = batch('stDarkGray'), hn = batch('hedge');
      // ---- A. 真实凸窗：12 列 × 8 层，每扇窗 3.0×2.0×0.55 带窗内真实小房间（病房 / 诊室 / 休息区 / 检查室轮换）----
      var WW = 3.0, WH = 2.0, WD = 0.55, cols = 12, rows = 8;
      function gbox(w, h, d, x, y, z, col, ry) { if (col) cv.push(colorBox(w, h, d, x, y, z, col, ry)); }
      for (var r = 0; r < rows; r++) {
        var cy = 5.4 + r * 3.3;
        for (var c = 0; c < cols; c++) {
          var cx = hx - 38.5 + c * 7.0;
          if (r === 0 && (c === 5 || c === 6)) continue;   // 底层正中留给玻璃门厅
          var k = (r * 31 + c * 17 + 5) % 4, z0 = zF, zm = zF + WD * 0.5;
          // 窗洞内胆：后墙 / 顶 / 底 / 两侧
          st.push(new THREE.BoxGeometry(WW - 0.1, WH - 0.06, 0.05).translate(cx, cy, z0 + 0.03));
          gbox(WW, 0.05, WD, cx, cy - WH / 2 + 0.03, zm, [0.72, 0.78, 0.8]);
          gbox(WW, 0.05, WD, cx, cy + WH / 2 - 0.03, zm, [0.97, 0.97, 0.95]);
          gbox(0.05, WH, WD, cx - WW / 2 + 0.03, cy, zm, [0.9, 0.92, 0.93]);
          gbox(0.05, WH, WD, cx + WW / 2 - 0.03, cy, zm, [0.9, 0.92, 0.93]);
          lg.push(new THREE.BoxGeometry(0.7, 0.04, 0.16).translate(cx, cy + WH / 2 - 0.09, zm));
          if (k === 0) {            // 病房：病床 + 枕头 + 输液架 + 隔帘
            wh2.push(new THREE.BoxGeometry(1.5, 0.34, 0.42).translate(cx - 0.35, cy - 0.62, zm + 0.02));
            gbox(1.5, 0.1, 0.42, cx - 0.35, cy - 0.42, zm + 0.02, [0.86, 0.92, 0.96]);
            gbox(0.38, 0.14, 0.34, cx - 0.88, cy - 0.32, zm + 0.02, [0.98, 0.98, 0.96]);
            mt.push(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 5).translate(cx + 0.75, cy - 0.25, zm + 0.12));
            gbox(0.2, 0.3, 0.06, cx + 0.75, cy + 0.42, zm + 0.12, [0.82, 0.94, 1.0]);
            gbox(0.06, 1.75, 0.3, cx + 1.25, cy, zm + 0.12, c % 2 ? [0.62, 0.82, 0.9] : [0.88, 0.92, 0.86]);
          } else if (k === 1) {     // 诊室：办公桌 + 电脑 + 文件柜 + 诊床
            wd.push(new THREE.BoxGeometry(1.25, 0.08, 0.36).translate(cx - 0.45, cy - 0.28, zm + 0.08));
            dkg.push(new THREE.BoxGeometry(0.08, 0.58, 0.32).translate(cx - 1.03, cy - 0.58, zm + 0.08));
            dkg.push(new THREE.BoxGeometry(0.08, 0.58, 0.32).translate(cx + 0.13, cy - 0.58, zm + 0.08));
            gbox(0.46, 0.34, 0.04, cx - 0.5, cy - 0.06, zm - 0.02, [0.16, 0.22, 0.28]);
            st.push(new THREE.BoxGeometry(0.5, 1.45, 0.24).translate(cx + 0.92, cy - 0.22, zm - 0.08));
            wh2.push(new THREE.BoxGeometry(1.2, 0.3, 0.4).translate(cx + 0.2, cy - 0.7, zm + 0.06));
          } else if (k === 2) {     // 护士站 / 休息区：沙发 + 茶几 + 绿植
            gbox(1.05, 0.36, 0.36, cx - 0.55, cy - 0.58, zm + 0.04, [0.3, 0.56, 0.72]);
            gbox(1.05, 0.28, 0.08, cx - 0.55, cy - 0.36, zm - 0.12, [0.3, 0.56, 0.72]);
            gbox(0.55, 0.05, 0.26, cx + 0.42, cy - 0.52, zm + 0.02, [0.84, 0.72, 0.52]);
            hn.push(new THREE.BoxGeometry(0.3, 0.42, 0.3).translate(cx + 1.1, cy - 0.62, zm + 0.02));
            gbox(0.32, 0.14, 0.32, cx + 1.1, cy - 0.36, zm + 0.02, [0.34, 0.62, 0.42]);
          } else {                  // 检查室：检查床 + 设备推车 + 观片灯
            wh2.push(new THREE.BoxGeometry(1.55, 0.28, 0.42).translate(cx, cy - 0.64, zm + 0.02));
            gbox(0.3, 0.12, 0.36, cx - 0.62, cy - 0.42, zm + 0.02, [0.98, 0.98, 0.96]);
            gbox(0.42, 0.72, 0.2, cx + 0.85, cy - 0.42, zm - 0.06, [0.82, 0.86, 0.88]);
            gbox(0.32, 0.24, 0.03, cx + 0.85, cy + 0.06, zm - 0.14, [0.1, 0.16, 0.2]);
            gbox(0.34, 0.5, 0.04, cx - 1.05, cy + 0.22, zm - 0.16, [0.96, 0.97, 0.92]);
          }
          // 外框：窗台 + 上框 + 左右框 + 中挺 + 上亮子 + 玻璃
          wh2.push(new THREE.BoxGeometry(WW + 0.28, 0.16, 0.66).translate(cx, cy - WH / 2 - 0.02, zF + 0.28));
          wh2.push(new THREE.BoxGeometry(WW + 0.24, 0.14, 0.14).translate(cx, cy + WH / 2 + 0.04, zF + WD));
          wh2.push(new THREE.BoxGeometry(0.14, WH + 0.12, 0.14).translate(cx - WW / 2 - 0.04, cy, zF + WD));
          wh2.push(new THREE.BoxGeometry(0.14, WH + 0.12, 0.14).translate(cx + WW / 2 + 0.04, cy, zF + WD));
          mt.push(new THREE.BoxGeometry(0.06, WH, 0.08).translate(cx, cy, zF + WD));
          mt.push(new THREE.BoxGeometry(WW, 0.06, 0.08).translate(cx, cy + WH * 0.22, zF + WD));
          gl.push(new THREE.BoxGeometry(WW - 0.08, WH - 0.04, 0.03).translate(cx, cy, zF + WD + 0.02));
        }
      }
      // ---- B. 底层正中玻璃门厅（真实可走进：分诊挂号台 / 候诊椅 / 绿植 / 指示牌 / 自动感应门）----
      var L0 = 1055.8, L1 = 1064.2, Z0 = zF, Z1 = zF + 4.3, LH = 4.5;
      st.push(new THREE.BoxGeometry(8.8, 0.14, 4.7).translate(hx, 0.07, (Z0 + Z1) / 2 + 0.15));
      wh2.push(new THREE.BoxGeometry(8.8, 0.24, 4.7).translate(hx, LH + 0.1, (Z0 + Z1) / 2 + 0.15));
      lg.push(new THREE.BoxGeometry(5.6, 0.05, 0.34).translate(hx, LH - 0.03, Z1 - 1.2));
      lg.push(new THREE.BoxGeometry(5.6, 0.05, 0.34).translate(hx, LH - 0.03, Z0 + 1.5));
      [L0, L1].forEach(function (sx) {
        gl.push(new THREE.BoxGeometry(0.08, LH, Z1 - Z0).translate(sx, LH / 2, (Z0 + Z1) / 2));
        for (var sz = 0; sz <= 3; sz++) mt.push(new THREE.BoxGeometry(0.12, LH, 0.12).translate(sx, LH / 2, Z0 + sz * (Z1 - Z0) / 3));
        XF.world.addBox(sx, (Z0 + Z1) / 2, 0.28, Z1 - Z0, -1, LH, 'hosp_lobby');
        st.push(new THREE.BoxGeometry(0.5, 0.5, Z1 - Z0).translate(sx, 0.25, (Z0 + Z1) / 2));
      });
      [[L0, hx - 1.65], [hx + 1.65, L1]].forEach(function (seg) {
        var sw = seg[1] - seg[0], mid = (seg[0] + seg[1]) / 2;
        gl.push(new THREE.BoxGeometry(sw, LH - 0.5, 0.08).translate(mid, 0.3 + (LH - 0.5) / 2, Z1));
        mt.push(new THREE.BoxGeometry(sw, 0.14, 0.16).translate(mid, 0.25, Z1));
        mt.push(new THREE.BoxGeometry(0.14, LH, 0.16).translate(mid - sw / 2 + 0.07, LH / 2, Z1));
        mt.push(new THREE.BoxGeometry(0.14, LH, 0.16).translate(mid + sw / 2 - 0.07, LH / 2, Z1));
        XF.world.addBox(mid, Z1, sw, 0.25, -1, LH, 'hosp_lobby');
      });
      // 医院主体围护墙（南立面门厅两侧 + 北墙 + 东西山墙）
      XF.world.addBox(hx - 21.5, zF, 34, 0.6, -1, 27, 'building');
      XF.world.addBox(hx + 21.5, zF, 34, 0.6, -1, 27, 'building');
      XF.world.addBox(hx, zF - 18, 84, 0.6, -1, 27, 'building');
      XF.world.addBox(hx - 38.5, zF - 9, 0.6, 18, -1, 27, 'building');
      XF.world.addBox(hx + 38.5, zF - 9, 0.6, 18, -1, 27, 'building');
      mt.push(new THREE.BoxGeometry(3.5, 0.38, 0.34).translate(hx, 3.05, Z1 + 0.02));
      gl.push(new THREE.BoxGeometry(3.4, 1.15, 0.06).translate(hx, 3.9, Z1 + 0.02));
      wh2.push(new THREE.BoxGeometry(3.4, 0.14, 0.22).translate(hx, LH + 0.02, Z1 + 0.02));
      [hx - 2.3, hx + 2.3].forEach(function (dx) {
        mt.push(new THREE.BoxGeometry(1.3, 2.72, 0.08).translate(dx, 1.6, Z1 - 0.14));
        mt.push(new THREE.BoxGeometry(1.36, 0.1, 0.12).translate(dx, 0.27, Z1 - 0.14));
        mt.push(new THREE.BoxGeometry(1.36, 0.1, 0.12).translate(dx, 2.93, Z1 - 0.14));
      });
      addSignQuad(hx, 4.95, Z1 + 0.28, 9.2, 0.86, 'S', '门诊大厅 · 入口 ENTRANCE');
      // 门厅内左侧：分诊挂号台 + 台面 + 玻璃隔断 + 电脑
      wd.push(new THREE.BoxGeometry(4.4, 1.08, 0.72).translate(hx - 1.5, 0.54, Z0 + 1.55));
      st.push(new THREE.BoxGeometry(4.6, 0.08, 0.86).translate(hx - 1.5, 1.12, Z0 + 1.55));
      gl.push(new THREE.BoxGeometry(2.6, 0.62, 0.05).translate(hx - 2.2, 1.46, Z0 + 1.55));
      gbox(0.5, 0.34, 0.05, hx - 0.3, 1.42, Z0 + 1.5, [0.12, 0.16, 0.2]);
      XF.world.addBox(hx - 1.5, Z0 + 1.55, 4.5, 0.86, -1, 1.16, 'hosp_desk');
      // 后墙白墙 + 指示牌 + 科室导览
      wh2.push(new THREE.BoxGeometry(8.0, LH - 0.1, 0.12).translate(hx, LH / 2, Z0 + 0.12));
      addSignQuad(hx, 3.35, Z0 + 0.22, 6.6, 0.7, 'S', '挂号 · 收费 · 取药 · 医保结算');
      addSignQuad(hx + 2.4, 1.95, Z0 + 0.22, 2.3, 1.25, 'S', '门诊科室导览');
      // 右侧候诊区：4 联排蓝色候诊椅 + 两个盆栽
      for (var ch = 0; ch < 4; ch++) {
        gbox(0.58, 0.09, 0.52, hx + 1.7 + ch * 0.62, 0.48, Z0 + 2.5, [0.24, 0.52, 0.72]);
        gbox(0.58, 0.46, 0.09, hx + 1.7 + ch * 0.62, 0.78, Z0 + 2.26, [0.24, 0.52, 0.72]);
        mt.push(new THREE.BoxGeometry(0.06, 0.44, 0.06).translate(hx + 1.7 + ch * 0.62, 0.22, Z0 + 2.5));
      }
      XF.world.addBox(hx + 2.65, Z0 + 2.45, 2.7, 0.6, -1, 0.95, 'hosp_seat');
      st.push(new THREE.BoxGeometry(0.7, 0.42, 0.7).translate(hx - 3.3, 0.21, Z0 + 3.5));
      hn.push(new THREE.CylinderGeometry(0.34, 0.42, 0.9, 8).translate(hx - 3.3, 1.05, Z0 + 3.5));
      st.push(new THREE.BoxGeometry(0.7, 0.42, 0.7).translate(hx + 3.35, 0.21, Z0 + 1.2));
      hn.push(new THREE.CylinderGeometry(0.34, 0.42, 0.9, 8).translate(hx + 3.35, 1.05, Z0 + 1.2));
      // 门口两侧急救灯箱 + 红字“急诊 24H”
      [-1, 1].forEach(function (sd) {
        dkg.push(new THREE.BoxGeometry(0.34, 1.6, 0.34).translate(hx + sd * 4.35, 0.8, Z1 - 0.25));
        lg.push(new THREE.BoxGeometry(0.26, 0.4, 0.26).translate(hx + sd * 4.35, 1.9, Z1 - 0.25));
      });
      addSignQuad(hx - 4.35, 2.55, Z1 - 0.06, 1.05, 1.0, 'S', '急诊 24H');
      // 考据：小方趣生活1 第10章、小方趣生活2 第72章 医疗中心入口导视 —— 急诊导视牌、无障碍坡道、急救车位标线、门外长椅盆栽、导诊台灯箱
      // 门外急诊导视立牌（门左侧，距门 ≥2m）
      (function () {
        var sx = hx - 7.2, sz = Z1 + 0.9;
        mt.push(new THREE.BoxGeometry(0.16, 1.6, 0.16).translate(sx, 0.8, sz));
        wh2.push(new THREE.BoxGeometry(1.7, 1.1, 0.12).translate(sx, 1.7, sz));
        var etex = M.textTexture('急诊 → 24H', { w: 512, h: 192, bg: '#f7fbfd', fg: '#c4271f', size: 48 });
        var epl = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.95), new THREE.MeshBasicMaterial({ map: etex, toneMapped: false }));
        epl.position.set(sx, 1.7, sz + 0.08); _SC.add(epl);
        // 无障碍坡道（门左外侧低矮斜坡板）+ 标识
        st.push(new THREE.BoxGeometry(2.6, 0.16, 2.4).translate(hx - 4.6, 0.08, Z1 + 0.6));
        var atex = M.textTexture('无障碍', { w: 384, h: 160, bg: '#eef4f6', fg: '#2b5a72', size: 40 });
        var apl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.54), new THREE.MeshBasicMaterial({ map: atex, toneMapped: false }));
        apl.position.set(hx - 4.6, 0.4, Z1 + 1.85); _SC.add(apl);
      })();
      // 急救车位地面标线（门右侧空地，白线框 + 黄十字）
      batch('lineWhite').push(new THREE.BoxGeometry(5.2, 0.04, 2.8).translate(hx + 8.5, 0.045, Z1 + 2.6));
      batch('lineYellow').push(new THREE.BoxGeometry(0.3, 0.05, 2.2).translate(hx + 8.5, 0.06, Z1 + 2.6));
      batch('lineYellow').push(new THREE.BoxGeometry(2.6, 0.05, 0.3).translate(hx + 8.5, 0.06, Z1 + 2.6));
      // 门外长椅 + 盆栽（门厅两侧外缘）
      wd.push(new THREE.BoxGeometry(2.4, 0.12, 0.7).translate(hx + 8.5, 0.5, Z1 - 0.2));
      wd.push(new THREE.BoxGeometry(2.4, 0.55, 0.1).translate(hx + 8.5, 0.8, Z1 - 0.5));
      [[hx - 8.6, Z1 - 0.2], [hx + 11.5, Z1 - 0.2]].forEach(function (pt) {
        st.push(new THREE.CylinderGeometry(0.36, 0.44, 0.5, 8).translate(pt[0], 0.25, pt[1]));
        hn.push(new THREE.CylinderGeometry(0.3, 0.38, 0.8, 8).translate(pt[0], 0.9, pt[1]));
      });
      // 门厅内导诊台灯箱（外观可见）
      lg.push(new THREE.BoxGeometry(1.6, 0.7, 0.12).translate(hx + 3.6, 2.6, Z0 + 0.2));
      var dtex = M.textTexture('导诊台 · 咨询', { w: 512, h: 160, bg: '#16324a', fg: '#f4f8ff', size: 40 });
      var dpl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), new THREE.MeshBasicMaterial({ map: dtex, toneMapped: false }));
      dpl.position.set(hx + 3.6, 2.6, Z0 + 0.28); _SC.add(dpl);
    })();
    C.addLandmark({ id: 'hospital_east', x: 1060, z: 180, door: [1060, 219.8] });

    // 能源中心（1060, -640）
    C.exclRect(1010, 1112, -690, -596);
    C.addBuilding({ x: 1060, z: -640, w: 82, d: 62, h: 13, style: 'industrial', tone: 1, door: true });
    addSignQuad(1060, 12.2, -608.8, 34, 2.2, 'S', '方岛能源中心');
    // 冷却塔
    batch('roofStuff').push(new THREE.CylinderGeometry(5, 7, 24, 16, 1, true).translate(1040, 12, -660));
    batch('roofStuff').push(new THREE.CylinderGeometry(5.4, 7.4, 2, 16).translate(1040, 25, -660));
    // 考据：小方趣生活1 第12章 能源中心地面 —— 不起眼白建筑；围栏警示牌、管廊标识、检修门与黄色警示柱（不加新冷却塔/高烟囱）
    (function () {
      var en = batch('fence'), mt = batch('metal'), dkg = batch('stDarkGray'), yb = batch('awningYellow');
      // 南侧低矮围栏（立柱 + 栏板），门前留出通道
      for (var fp = 0; fp <= 10; fp++) {
        var fx = 1014 + fp * 9;
        mt.push(new THREE.BoxGeometry(0.14, 1.1, 0.14).translate(fx, 0.55, -599.5));
      }
      en.push(new THREE.BoxGeometry(92, 0.5, 0.14).translate(1060, 0.7, -599.5));
      // 警示牌「能源重地」（立柱 + 牌面贴图）
      var wx = 1024, wz = -601.5;
      mt.push(new THREE.BoxGeometry(0.16, 1.5, 0.16).translate(wx, 0.75, wz));
      var wtex = M.textTexture('能源重地 请勿靠近', { w: 512, h: 192, bg: '#f2c230', fg: '#3a2c08', size: 40 });
      var wpl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.85), new THREE.MeshBasicMaterial({ map: wtex, toneMapped: false }));
      wpl.position.set(wx, 1.7, wz); _SC.add(wpl);
      // 检修门（南立面偏西）+ 两侧黄色警示柱
      dkg.push(new THREE.BoxGeometry(1.8, 2.6, 0.14).translate(1032, 1.3, -608.6));
      [[1029.5, -607.8], [1034.5, -607.8]].forEach(function (bp) {
        yb.push(new THREE.CylinderGeometry(0.14, 0.16, 0.9, 8).translate(bp[0], 0.45, bp[1]));
      });
      // 管廊标识（墙面小牌）
      addSignQuad(1086, 3.2, -608.6, 8, 1.0, 'S', '管廊 · 检修通道');
    })();
    C.addLandmark({ id: 'energy', x: 1060, z: -640 });

    // 轨道食堂 · 碧波湾店（640, 975）
    C.exclRect(600, 680, 940, 1010);
    C.addBuilding({ x: 640, z: 975, w: 52, d: 30, h: 9, style: 'shop', tone: 1, door: true });
    // R83h：贝壳屋顶（几个弧面）——原三个大球壳 x 范围 596..673.5，西端直接压到碧波湾站站台
    // （站台中心 596，z 995±20），从站台看是一颗土黄色大土包堵住视线 + 堵住去食堂的路。
    // 改为贴在食堂楼顶上的小贝壳：半径缩到 10/8/6，水平缩放 1.5/0.55/1.0，整体收进楼体范围 (614..666) 之内。
    var ROOF_Y = 9 * 1.42 + 0.3;   // 楼高 h = spec.h*1.42 = 12.78，壳底坐在楼顶
    for (var sh = 0; sh < 3; sh++) {
      var sg2 = new THREE.SphereGeometry(10 - sh * 2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      sg2.scale(1.5, 0.55, 1.0); sg2.translate(640 + (sh - 1) * 15, ROOF_Y, 975);
      batch('shellRoof').push(sg2);
    }
    addSignQuad(640, 10.5, 990.2, 22, 1.8, 'S', '轨道食堂 · 碧波湾店');
    C.addLandmark({ id: 'trackcanteen', x: 640, z: 975, door: [640, 990.4] });

    // 海鲜排档摊位（380, 1150）
    C.exclRect(340, 430, 1120, 1185);
    for (var st = 0; st < 3; st++) {
      var stx = 356 + st * 26;
      C.addBuilding({ x: stx, z: 1150, w: 18, d: 14, h: 4.2, style: 'shop', tone: st % 3, shop: 'S' });
    }
    addSignQuad(382, 5.4, 1157.3, 12, 1.2, 'S', '海鲜排档 · 炭火');
    addSignQuad(356, 5.4, 1157.3, 9, 1.1, 'S', '王大爷臭豆腐');
    C.addLandmark({ id: 'seafood', x: 380, z: 1150, door: [382, 1157.4] });

    // 渔人码头（470, 1240）：木栈桥收窄成真正的栈桥，不再是 76×150m 的大木板
    var deck = new THREE.BoxGeometry(34, 0.5, 86); deck.translate(470, 0.35, 1276); batch('wood').push(deck);
    var deckHead = new THREE.BoxGeometry(52, 0.5, 34); deckHead.translate(470, 0.35, 1318); batch('wood').push(deckHead);
    for (var pier = 0; pier < 4; pier++) { batch('wood').push(new THREE.CylinderGeometry(0.4, 0.4, 6, 6).translate(436 + pier * 22, -1.5, 1270)); batch('wood').push(new THREE.CylinderGeometry(0.4, 0.4, 6, 6).translate(436 + pier * 22, -1.5, 1325)); }
    // 码头棚
    C.addBuilding({ x: 430, z: 1215, w: 20, d: 24, h: 5, style: 'shop', tone: 0, shop: 'S' });
    addSignQuad(430, 6.2, 1227.2, 12, 1.2, 'S', '渔人码头·海鲜市场');
    // 小渔船
    var boatPos = [[455, 1310], [488, 1290], [510, 1320]];
    boatPos.forEach(function (bp, bi) {
      var hull = new THREE.BoxGeometry(3.4, 1.0, 8.5); hull.translate(bp[0], 0.15, bp[1]); batch('boat' + (bi % 2)).push(hull);
      var cabin = new THREE.BoxGeometry(2.2, 1.3, 2.6); cabin.translate(bp[0], 1.2, bp[1] - 1); batch('gateWhite').push(cabin);
      batch('wood').push(new THREE.CylinderGeometry(0.09, 0.09, 7, 5).translate(bp[0], 3.6, bp[1] + 2));
    });
    C.addLandmark({ id: 'pier', x: 470, z: 1240 });

    // 海底隧道观景段（-400, 1190）：透明拱廊
    for (var arc = 0; arc < 7; arc++) {
      var ag = new THREE.TorusGeometry(4.4, 0.28, 6, 14, Math.PI); ag.translate(-400, 0.2, 1150 + arc * 22);
      batch('tunnelFrame').push(ag);
      var gg3 = new THREE.CylinderGeometry(4.4, 4.4, 22, 14, 1, true, -Math.PI / 2 - Math.PI / 2, Math.PI);
      gg3.rotateZ(Math.PI / 2); gg3.rotateY(Math.PI / 2); gg3.translate(-400, 0.2, 1150 + arc * 22 + 11);
      batch('tunnelGlass').push(gg3);
    }
    C.addLandmark({ id: 'tunnel', x: -400, z: 1190 });

// ================= 栖霞海岸绿道 + 一条窄沙带（R14 重构）=================
    // 原超大沙滩平板已拆除：z 1060..岸线 改为沿海草坪绿道（树、灌木、长椅、路灯、木栈道），
    // 真正的沙滩只剩贴着水线的一条天然沙坡（westBeachSand 沿地形起伏铺设）
    (function () {
      var T = XF.world.terrain; if (!T || !T.sd) return;
      var rb = U.rng(707), rnd2 = function (a, b) { return a + rb() * (b - a); };
      var XS = -1004, XE = -256, DX = 4, COLS = Math.round((XE - XS) / DX) + 1;
      var shoreZ = [], waterZ = [];
      for (var ci = 0; ci < COLS; ci++) {
        var cxx = XS + ci * DX, z = 1150;
        while (z < 1430 && !(T.sd(cxx, z) > 0)) z += 1;
        shoreZ.push(z);
        var zw = z; while (zw < 1460 && T.heightAt(cxx, zw) > -1.36) zw += 1;
        waterZ.push(zw + 2.5);
      }
      function szAt(x) { var fi = (x - XS) / DX, i0 = Math.floor(U.clamp(fi, 0, COLS - 1)), i1 = Math.min(COLS - 1, i0 + 1), f = U.clamp(fi - i0, 0, 1); return shoreZ[i0] * (1 - f) + shoreZ[i1] * f; }
      function wzAt(x) { var fi = (x - XS) / DX, i0 = Math.floor(U.clamp(fi, 0, COLS - 1)), i1 = Math.min(COLS - 1, i0 + 1), f = U.clamp(fi - i0, 0, 1); return waterZ[i0] * (1 - f) + waterZ[i1] * f; }
      // 沿 x 扫出的带状网格：zA(x)..zB(x)，rows 行细分，yFn 求高度，uv 按世界米
      function makeGeo(zAFn, zBFn, rows, yFn, uvS) {
        var pos = [], uv = [], idx = [], stride = rows + 1;
        for (var c = 0; c < COLS; c++) {
          var x = XS + c * DX, a = zAFn(x), b = zBFn(x);
          for (var r = 0; r <= rows; r++) {
            var t = r / rows, z = a + (b - a) * t;
            pos.push(x, yFn(x, z, t), z);
            uv.push(x * uvS, z * uvS);
          }
        }
        for (var c2 = 0; c2 < COLS - 1; c2++) for (var r2 = 0; r2 < rows; r2++) {
          var a0 = c2 * stride + r2, a1 = a0 + stride;
          idx.push(a0, a0 + 1, a1, a1, a0 + 1, a1 + 1);
        }
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        return geo;
      }

      // ---- 1) 绿道草坪（顶点色两级绿 + 轻微起伏）----
      var lawnGeo = makeGeo(function () { return 1059.5; }, function (x) { return szAt(x) - 4.0; }, 7,
        function (x, z) { return 0.055 + U.noise2(x * 0.05, z * 0.05) * 0.025; }, 0.1);
      (function () {
        var p = lawnGeo.attributes.position, cols = new Float32Array(p.count * 3);
        for (var i = 0; i < p.count; i++) {
          var n = U.fbm(U.noise2, p.getX(i) * 0.035 + 2.1, p.getZ(i) * 0.035 + 6.4, 2);
          var k = U.clamp(0.5 + n * 0.9, 0, 1);
          cols[i * 3] = 0.40 + k * 0.14; cols[i * 3 + 1] = 0.60 + k * 0.10; cols[i * 3 + 2] = 0.32 + k * 0.08;
        }
        lawnGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      })();
      var lawnMesh = new THREE.Mesh(lawnGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
      lawnMesh.name = 'westCoastLawn'; lawnMesh.receiveShadow = true; _SC.add(lawnMesh);
      // 海岸绿道草坪接入草叶系统（一撮一撮的 3D 草叶），按 x 分条近似弯曲岸线，避开外侧步道与沙带
      if (C.lawns) for (var gi = 0; gi + 4 < COLS; gi += 4) {
        var gx0 = XS + gi * DX, gx1 = XS + Math.min(COLS - 1, gi + 4) * DX;
        var gz1 = Math.min(shoreZ[gi], shoreZ[Math.min(COLS - 1, gi + 4)]) - 4.6;
        // R89：绿道草坪贴地高度 0.055~0.08，草叶基部改到 0.085（原 0.165 会浮空 10cm，0.065 会被草皮埋住）
        if (gz1 > 1062) C.lawns.push({ x0: gx0, x1: gx1, z0: 1060.5, z1: gz1, y: 0.085, kind: 'greenway' });
      }

      // ---- 2) 沿海步道（紧贴沙带内侧的浅色海堤步道）----
      var promGeo = makeGeo(function (x) { return szAt(x) - 5.4; }, function (x) { return szAt(x) - 1.0; }, 1,
        function () { return 0.105; }, 0.1);
      batch('parkPath').push(promGeo);

      // ---- 3) 一条窄沙带：westBeachSand（沿水线，贴合地形；保留名字兼容 seasons.js）----
      (function () {
        var cv = U.canvas(256, 256, function (ctx, w, h) {
          ctx.fillStyle = '#c9a875'; ctx.fillRect(0, 0, w, h);
          var r = U.rng(791);
          for (var i = 0; i < 14; i++) {
            var y0 = i * 18 + r() * 8;
            ctx.strokeStyle = 'rgba(162,130,88,' + (0.16 + r() * 0.14) + ')'; ctx.lineWidth = 2.4;
            ctx.beginPath();
            for (var xx = 0; xx <= w; xx += 8) { var yy = y0 + Math.sin(xx * 0.055 + i * 1.7) * 3.2; if (xx === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
            ctx.stroke();
            ctx.strokeStyle = 'rgba(236,214,174,' + (0.14 + r() * 0.12) + ')'; ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (var x2 = 0; x2 <= w; x2 += 8) { var y2 = y0 + 3 + Math.sin(x2 * 0.055 + i * 1.7 + 0.4) * 3.2; if (x2 === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2); }
            ctx.stroke();
          }
          for (var n = 0; n < 2200; n++) {
            ctx.fillStyle = n % 3 === 0 ? 'rgba(120,94,60,0.22)' : (n % 3 === 1 ? 'rgba(246,228,190,0.22)' : 'rgba(170,138,92,0.2)');
            ctx.fillRect(r() * w, r() * h, 1.6 + r() * 1.6, 1.2 + r());
          }
        });
        var stex = U.tex(cv, { repeat: [1, 1], wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
        var sgeo = makeGeo(function (x) { return szAt(x) - 1.4; }, function (x) { return wzAt(x); }, 12,
          function (x, z, t) { return T.heightAt(x, z) + 0.05 + 0.02 * U.noise2(x * 0.09, z * 0.09); }, 0.07);
        // 近水湿沙渐深（顶点色）
        var sp = sgeo.attributes.position, rows = 12, sc = new Float32Array(sp.count * 3);
        for (var i2 = 0; i2 < sp.count; i2++) {
          var rr = (i2 % (rows + 1)) / rows;
          var wv = 1 - rr * 0.28 - (U.noise2(sp.getX(i2) * 0.06, sp.getZ(i2) * 0.06) * 0.5 + 0.5) * 0.06;
          sc[i2 * 3] = wv; sc[i2 * 3 + 1] = wv * 0.97; sc[i2 * 3 + 2] = wv * 0.93;
        }
        sgeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
        var smesh = new THREE.Mesh(sgeo, new THREE.MeshStandardMaterial({ map: stex, vertexColors: true, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
        smesh.name = 'westBeachSand'; smesh.receiveShadow = true; _SC.add(smesh);
      })();

      // ---- 4) 木栈道入口：从海滨路垂直穿过绿道直达步道 ----
      var walkXs = [-968, -882, -796, -710, -624, -538, -452, -366, -290];
      walkXs.forEach(function (wx) {
        var za = 1099.6, zb = szAt(wx) - 4.6, L = Math.max(zb - za, 4);
        var g = new THREE.PlaneGeometry(3.8, L);
        var uv = g.attributes.uv; for (var i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * L / 4);
        g.rotateX(-Math.PI / 2); g.translate(wx, 0.115, (za + zb) / 2);
        batch('boardwalk').push(g);
        // 两侧低木栏
        [-1.78, 1.78].forEach(function (ox) {
          batch('wood').push(new THREE.BoxGeometry(0.16, 0.16, L).translate(wx + ox, 0.12, (za + zb) / 2));
        });
      });

      // ---- 5) 绿道树（海风斜松）+ 灌木 ----
      for (var ti = 0; ti < 46; ti++) {
        var tx = rnd2(-994, -266), tz = rnd2(1072, Math.max(1076, szAt(tx) - 9));
        var bad = false;
        for (var wk = 0; wk < walkXs.length; wk++) if (Math.abs(tx - walkXs[wk]) < 4.6) { bad = true; break; }
        if (bad || (tx > -426 && tx < -374)) continue; // 避开木栈道与海底隧道观景廊
        if (Math.hypot(tx + 570, tz - 1118) < 8) continue; // 避开渔具屋
        var lean = rnd2(-0.16, 0.16);
        var tr = new THREE.CylinderGeometry(0.13, 0.26, 2.9, 6); tr.rotateZ(lean); tr.translate(tx, 1.42, tz);
        batch('wood').push(tr);
        var c1 = new THREE.ConeGeometry(1.9, 2.7, 7); c1.translate(tx - lean * 1.4, 3.45 + rnd2(-0.2, 0.2), tz); batch(ti % 2 ? 'leafA' : 'leafB').push(c1);
        var c2 = new THREE.ConeGeometry(1.25, 2.0, 7); c2.translate(tx - lean * 2.2, 5.15 + rnd2(-0.15, 0.15), tz); batch(ti % 2 ? 'leafB' : 'leafA').push(c2);
        XF.world.addCircle(tx, tz, 0.42, 0, 2.6, 'coast_tree');
      }
      for (var bi2 = 0; bi2 < 34; bi2++) {
        var bx2 = rnd2(-992, -268), bz2 = rnd2(1068, Math.max(1072, szAt(bx2) - 8)), bs = rnd2(0.55, 1.05);
        var bg2 = new THREE.IcosahedronGeometry(bs, 0); bg2.scale(1.25, 0.72, 1.1); bg2.translate(bx2, bs * 0.5, bz2);
        batch('hedge').push(bg2);
      }

      // ---- 6) 长椅 + 路灯（沿步道布置）----
      for (var li2 = 0; li2 < 11; li2++) {
        var lx = -978 + li2 * 68 + (li2 % 2) * 9, lz = szAt(lx) - 6.7;
        batch('wood').push(new THREE.BoxGeometry(2.0, 0.1, 0.55).translate(lx, 0.52, lz));
        batch('wood').push(new THREE.BoxGeometry(2.0, 0.52, 0.09).translate(lx, 0.9, lz - 0.3));
        [-0.78, 0.78].forEach(function (ox) { batch('metal').push(new THREE.BoxGeometry(0.08, 0.5, 0.5).translate(lx + ox, 0.27, lz - 0.02)); });
        var pxx = lx + 30, pzz = szAt(pxx) - 5.75;
        batch('metal').push(new THREE.CylinderGeometry(0.055, 0.08, 3.1, 6).translate(pxx, 1.55, pzz));
        var globe = new THREE.SphereGeometry(0.24, 10, 8); globe.translate(pxx, 3.2, pzz); batch('lampGlow').push(globe);
      }

      // ---- 7) 沙带上的点缀：少量遮阳伞/浴巾/冲浪板 + 岸边礁石 ----
      var acols = ['awningRed', 'awningBlue', 'awningYellow', 'awningGreen'];
      [[-936, 0], [-822, 1], [-704, 2], [-590, 3], [-470, 0], [-336, 1]].forEach(function (u, ui) {
        var ux = u[0], uz = szAt(ux) + (wzAt(ux) - szAt(ux)) * 0.44, uy = T.heightAt(ux, uz);
        batch('wood').push(new THREE.CylinderGeometry(0.06, 0.07, 2.5, 6).translate(ux, uy + 1.25, uz));
        batch(acols[u[1]]).push(new THREE.ConeGeometry(2.0, 0.8, 10).translate(ux, uy + 2.7, uz));
        var ty2 = T.heightAt(ux + 2.5, uz - 0.7);
        batch(acols[(u[1] + 1) % 4]).push(new THREE.BoxGeometry(1.1, 0.05, 1.9).rotateY(0.4 + ui * 0.3).translate(ux + 2.5, ty2 + 0.1, uz - 0.7));
      });
      [[-664, 0.16, 0], [-660, -0.1, 1], [-548, 0.12, 2], [-420, -0.08, 3], [-760, 0.1, 1]].forEach(function (bd) {
        var bz3 = szAt(bd[0]) + (wzAt(bd[0]) - szAt(bd[0])) * 0.72, by3 = T.heightAt(bd[0], bz3);
        batch(acols[bd[2]]).push(new THREE.BoxGeometry(0.56, 0.07, 2.1).rotateX(-0.25).rotateY(bd[1]).translate(bd[0], by3 + 0.85, bz3));
      });
      for (var ri2 = 0; ri2 < 18; ri2++) {
        var rx = rnd2(-990, -268), rz = wzAt(rx) - rnd2(0.5, 5.5), ry2 = T.heightAt(rx, rz);
        var rs = rnd2(0.7, 1.5), rg = new THREE.IcosahedronGeometry(rs, 0); rg.scale(1.25, 0.6, 1.0); rg.rotateY(rb() * 3); rg.translate(rx, ry2 + rs * 0.22, rz);
        batch('rock').push(rg);
      }
    })();

    // 跨海大桥（东侧，通往 3 号附属岛）
    var bridge = new THREE.BoxGeometry(760, 1.1, 26); bridge.translate(1720, 5.5, 250); batch('bridgeDeck').push(bridge);
    // R46 第52/53章「海上公路」：桥面双向四车道标线、护栏、路灯与观景带外挑平台（可站立、可看海拍照）
    for (var bl = 0; bl < 42; bl++) {
      var bxp = 1346 + bl * 18;
      batch('lineWhite').push(new THREE.PlaneGeometry(6.5, 0.14).rotateX(-Math.PI / 2).translate(bxp, 6.08, 244.2));
      batch('lineWhite').push(new THREE.PlaneGeometry(6.5, 0.14).rotateX(-Math.PI / 2).translate(bxp, 6.08, 255.8));
    }
    batch('lineYellow').push(new THREE.PlaneGeometry(756, 0.16).rotateX(-Math.PI / 2).translate(1720, 6.085, 249.85));
    batch('lineYellow').push(new THREE.PlaneGeometry(756, 0.16).rotateX(-Math.PI / 2).translate(1720, 6.085, 250.15));
    for (var brl = 0; brl < 76; brl++) {
      var brx = 1342 + brl * 10;
      batch('fence').push(new THREE.BoxGeometry(10.2, 0.16, 0.16).translate(brx + 5, 7.05, 237.04));
      batch('fence').push(new THREE.BoxGeometry(10.2, 0.16, 0.16).translate(brx + 5, 7.05, 262.96));
      if (brl % 2 === 0) {
        batch('fence').push(new THREE.BoxGeometry(0.14, 1.1, 0.14).translate(brx, 6.55, 237.04));
        batch('fence').push(new THREE.BoxGeometry(0.14, 1.1, 0.14).translate(brx, 6.55, 262.96));
      }
    }
    for (var blp = 0; blp < 19; blp++) {
      var blx = 1352 + blp * 40;
      [237.1, 262.9].forEach(function (blz) {
        batch('stLamp').push(new THREE.CylinderGeometry(0.09, 0.12, 6.2, 6).translate(blx, 9.1, blz));
        batch('stLamp').push(new THREE.BoxGeometry(0.9, 0.14, 0.34).translate(blx + (blz < 250 ? 0.35 : -0.35), 12.15, blz));
      });
    }
    // 观景带平台（北侧外挑 9m，x 1372~1472）：第 53 章下车看海、拍合影的地方
    batch('promPave').push(new THREE.BoxGeometry(100, 0.5, 9.5).translate(1422, 5.95, 232.1));
    batch('fence').push(new THREE.BoxGeometry(100, 0.18, 0.18).translate(1422, 7.0, 227.45));
    for (var bpost = 0; bpost <= 10; bpost++) batch('fence').push(new THREE.BoxGeometry(0.16, 1.2, 0.16).translate(1372 + bpost * 10, 6.6, 227.45));
    // 观景带入口开口处的护栏断开由模型层处理；整体平台给可站立地面 + 小摊/里程牌
    batch('billboardBoard').push(new THREE.BoxGeometry(5.2, 1.5, 0.18).translate(1394, 7.3, 229.2));
    batch('billboardBoard').push(new THREE.BoxGeometry(4.2, 1.25, 1.1).translate(1452, 6.85, 230.4));
    batch('billboardBoard').push(new THREE.BoxGeometry(4.6, 0.16, 1.5).translate(1452, 7.55, 230.4));
    for (var pier2 = 0; pier2 < 8; pier2++) { batch('bridgePillar').push(new THREE.BoxGeometry(3.2, 14, 4).translate(1380 + pier2 * 96, 0, 250)); }
    batch('bridgePillar').push(new THREE.BoxGeometry(1, 46, 1).translate(1520, 28, 238)); batch('bridgePillar').push(new THREE.BoxGeometry(1, 46, 1).translate(1520, 28, 262));
    // 斜拉索
    for (var cable = 0; cable < 6; cable++) {
      var cg = new THREE.CylinderGeometry(0.08, 0.08, 38, 4);
      cg.rotateZ(0.95); cg.translate(1500 - cable * 9 + 6, 24, 250);
      batch('cable').push(cg);
    }
    XF.world.addBox(1350, 250, 1.2, 26, -1, 6.4, 'bridge_end');
    // 3 号附属岛剪影（远景楼群）
    var r3 = U.rng(909);
    for (var b3 = 0; b3 < 46; b3++) {
      var bx3 = 2150 + r3() * 520 - 100, bz3 = 250 + (r3() - 0.5) * 460;
      var bh3 = 10 + r3() * 46;
      var bg3 = new THREE.BoxGeometry(12 + r3() * 16, bh3, 12 + r3() * 16); bg3.translate(bx3, bh3 / 2, bz3);
      batch('distant').push(bg3);
    }
    C.addLandmark({ id: 'bridge', x: 1420, z: 250 });

    // 老城区的三处隐藏点（交互物，在 props/buildOldTown 里放模型）
    C.secretSpots = [
      { id: 'old_well', x: -150, z: 420, name: '老城巷的老井' },
      { id: 'old_sign', x: 22, z: 330, name: '叠压招牌下的暗号' },
      { id: 'old_rope', x: 95, z: 520, name: '横街的晾衣绳' }
    ];
  }

  // ---------- 城市客厅：站前广场 / 空铁站小广场 / 方岛之眼广场 / 数字港门前 / 栖霞里巷弄 ----------
  function buildCivicPlazas() {
    var rng = U.rng(881);
    // 1) 站前广场（0,-52）：x -78..78, z -232..-92
    paveRect(-78, 78, -232, -92, 'promPave', 5.5, 0.05);
    paveRect(-40, 40, -146, -92, 'courtPave', 7, 0.056);
    batch('plazaStone').push(new THREE.RingGeometry(11.6, 15.2, 36).rotateX(-Math.PI / 2).translate(0, 0.068, -52));
    batch('stoneWall').push(new THREE.CylinderGeometry(9.7, 10.1, 0.3, 32).translate(0, 0.16, -52));
    // R23 美化：喷泉补水面圆盘 + 中心石基座 + 金属喷嘴（面数可控，不增删建筑调用）
    batch('pond').push(new THREE.CircleGeometry(9.45, 32).rotateX(-Math.PI / 2).translate(0, 0.26, -52));
    batch('stoneWall').push(new THREE.CylinderGeometry(0.55, 0.7, 0.5, 10).translate(0, 0.46, -52));
    batch('metal').push(new THREE.CylinderGeometry(0.15, 0.18, 0.5, 8).translate(0, 0.9, -52));
    [[-64, -212], [-64, -182], [-64, -152], [-64, -122], [64, -212], [64, -182], [64, -152], [64, -122], [-30, -104], [30, -104]].forEach(function (q) { P.addTree(q[0], q[1], 1.25); batch('stoneWall').push(new THREE.BoxGeometry(2.6, 0.42, 2.6).translate(q[0], 0.21, q[1])); });
    flowerBed(-50, -112, 12, 2.6, rng, 0); flowerBed(50, -112, 12, 2.6, rng, 0);
    flowerBed(-50, -218, 12, 2.6, rng, 0); flowerBed(50, -218, 12, 2.6, rng, 0);
    [[-72, -100], [-72, -160], [-72, -224], [72, -100], [72, -160], [72, -224], [-8, -90], [8, -90], [-30, -234], [30, -234]].forEach(function (q) { P.addLamp(q[0], q[1], 0); });
    P.addBench(-19, -60, Math.PI / 2); P.addBench(19, -60, -Math.PI / 2); P.addBench(-19, -44, Math.PI / 2); P.addBench(19, -44, -Math.PI / 2);
    P.addBench(-34, -96, 0); P.addBench(34, -96, 0); P.addBench(-22, -130, Math.PI / 2); P.addBench(22, -130, -Math.PI / 2); P.addBench(-22, -170, Math.PI / 2); P.addBench(22, -170, -Math.PI / 2);
    P.addBin(-21, -96); P.addBin(21, -96); P.addBin(-24, -228); P.addBin(24, -228);

    // 2) 8 座空铁站小广场（环形广场 + 四角花坛 + 树 + 长椅 + 灯）
    [[-790, 250], [-620, 700], [20, 1100], [600, 1000], [930, 300], [620, -490], [250, -60], [-60, 30]].forEach(function (s) {
      var x = s[0], z = s[1];
      paveRect(x - 21, x + 21, z - 17, z + 17, 'promPave', 5, 0.052);
      var cg0 = new THREE.CircleGeometry(9.8, 26); (function () { var u0 = cg0.attributes.uv; for (var ui = 0; ui < u0.count; ui++) u0.setXY(ui, u0.getX(ui) * 19.6 / 5.5, u0.getY(ui) * 19.6 / 5.5); })(); batch('courtPave').push(cg0.rotateX(-Math.PI / 2).translate(x, 0.06, z));
      flowerBed(x - 17, z - 13.5, 6, 2.2, rng, 0); flowerBed(x + 17, z - 13.5, 6, 2.2, rng, 0);
      flowerBed(x - 17, z + 13.5, 6, 2.2, rng, 0); flowerBed(x + 17, z + 13.5, 6, 2.2, rng, 0);
      [[-15, -14.5], [15, -14.5], [-15, 14.5], [15, 14.5]].forEach(function (q) { P.addTree(x + q[0], z + q[1], 1.05); });
      P.addBench(x - 13, z, Math.PI / 2); P.addBench(x + 13, z, -Math.PI / 2);
      P.addLamp(x - 19, z + 15.5, 0); P.addLamp(x + 19, z - 15.5, 0); P.addBin(x + 17, z + 15.5);
    });

    // 3) 方岛之眼广场（R64 广州塔式观景广场：中心大圆广场 + 环塔绿化带 + 商业小街 + 充足座椅路灯）
    paveRect(110, 200, 216, 310, 'promPave', 5.5, 0.046);
    // 中心圆形铺装以塔基（150,255）为圆心，半径 31m，外圈石圈收边
    var cgEye = new THREE.CircleGeometry(31, 48); (function () { var u0 = cgEye.attributes.uv; for (var ui = 0; ui < u0.count; ui++) u0.setXY(ui, u0.getX(ui) * 62 / 5.5, u0.getY(ui) * 62 / 5.5); })(); batch('courtPave').push(cgEye.rotateX(-Math.PI / 2).translate(150, 0.058, 255));
    batch('plazaStone').push(new THREE.RingGeometry(31, 33.2, 56).rotateX(-Math.PI / 2).translate(150, 0.062, 255));
    batch('fStone').push(new THREE.RingGeometry(33.2, 33.8, 56).rotateX(-Math.PI / 2).translate(150, 0.064, 255));
    // 环塔绿化：外圈四段弧形花坛 + 独立花箱（避开南侧正门 280..308 的迎宾步道）
    function eyeBed(cx, cz, w, d) {
      flowerBed(cx, cz, w, d, rng, 0);
      XF.world.addBox(cx, cz, w, d, 0, 0.45, 'eyebed');
    }
    eyeBed(124, 234, 9, 3.2); eyeBed(176, 234, 9, 3.2);
    eyeBed(120, 252, 3.2, 11); eyeBed(180, 252, 3.2, 11);
    eyeBed(122, 274, 7, 3); eyeBed(178, 274, 7, 3);
    eyeBed(132, 298, 8, 2.6); eyeBed(168, 298, 8, 2.6);
    // 绿化带乔木（成排但不挡塔身、入口与店铺门脸）
    [[119, 230, 1.25], [181, 230, 1.25], [128, 222, 1.0], [172, 222, 1.0], [150, 220.5, 1.15],
     [123, 240, 1.1], [123, 266, 1.1], [177, 240, 1.1], [177, 266, 1.1],
     [120, 286, 1.2], [180, 286, 1.2]].forEach(function (t) { P.addTree(t[0], t[1], t[2]); });
    // 路灯：环广场 10 盏 + 南入口 2 盏
    [[124, 228], [150, 222], [176, 228], [116, 244], [116, 266], [184, 244], [184, 266],
     [124, 286], [176, 286], [138, 300], [162, 300], [150, 306]].forEach(function (q) { P.addLamp(q[0], q[1], 0); });
    // 座椅：面朝塔身的花坛边座椅 + 入口两侧长椅
    [[128, 237, 0], [172, 237, 0], [126, 250, -Math.PI / 2], [174, 250, Math.PI / 2],
     [126, 270, -Math.PI / 2], [174, 270, Math.PI / 2], [130, 291, 0.25], [170, 291, -0.25],
     [142, 302, Math.PI], [158, 302, Math.PI]].forEach(function (q) { P.addBench(q[0], q[1], q[2]); });
    // 商业小街：东侧两间、西侧一间、南入口两侧两间（全部带招牌/雨棚/橱窗/碰撞）
    function eyeKiosk(cx, cz, w, d, face, title, awnKey, bodyKey) {
      batch(bodyKey || 'stStone').push(new THREE.BoxGeometry(w, 4.4, d).translate(cx, 2.2, cz));
      // 屋顶挑檐
      batch('stDarkGray').push(new THREE.BoxGeometry(w + 0.9, 0.28, d + 0.9).translate(cx, 4.55, cz));
      var sx = face === 'W' ? -1 : face === 'E' ? 1 : 0;
      var sz = face === 'N' ? -1 : face === 'S' ? 1 : 0;
      // R64：门脸改用与沿街店铺一致的「橱窗 + 门 + 暖光」店面贴图（原先透明玻璃后面是白墙，看起来像一块空白塑料）
      var fw = sx ? d * 0.86 : w * 0.86;
      var fh = 3.85;
      var fg = new THREE.PlaneGeometry(fw, fh);
      if (face === 'W') fg.rotateY(-Math.PI / 2); else if (face === 'E') fg.rotateY(Math.PI / 2); else if (face === 'N') fg.rotateY(Math.PI);
      fg.translate(cx + sx * (w / 2 + 0.04), 2.0, cz + sz * (d / 2 + 0.04));
      batch('shopfront').push(fg);
      // 门脸两侧的深色门窗框，让店面有立体收口
      [-1, 1].forEach(function (sgn) {
        var fx2 = sx ? cx + sx * (w / 2 + 0.12) : cx + sgn * (w / 2 - 0.1);
        var fz2 = sx ? cz + sgn * (d / 2 - 0.1) : cz + sz * (d / 2 + 0.12);
        batch('stDarkGray').push(new THREE.BoxGeometry(sx ? 0.22 : 0.28, 4.0, sx ? 0.28 : 0.22).translate(fx2, 2.0, fz2));
      });
      // 门脸上沿横梁
      batch('stDarkGray').push(new THREE.BoxGeometry(sx ? 0.24 : fw + 0.3, 0.24, sx ? fw + 0.3 : 0.24).translate(cx + sx * (w / 2 + 0.1), 3.98, cz + sz * (d / 2 + 0.1)));
      // 雨棚
      var aw = sx ? 1.8 : w * 0.9, ad = sx ? d * 0.92 : 1.8;
      batch(awnKey).push(new THREE.BoxGeometry(aw, 0.22, ad).translate(cx + sx * (w / 2 + 0.75), 3.25, cz + sz * (d / 2 + 0.75)));
      // 招牌（4:1 横匾）
      var signW = Math.min(sx ? d * 0.86 : w * 0.86, 9.2);
      addSignQuad(cx + sx * (w / 2 + 0.22), 4.0, cz + sz * (d / 2 + 0.22), signW, 1.35, face, title);
      XF.world.addBox(cx, cz, w, d, 0, 4.5, 'eye_shop');
    }
    eyeKiosk(190.8, 240, 9.4, 11, 'W', '云端咖啡 Cloud Café', 'awningGreen', 'gateWhite');
    eyeKiosk(190.8, 269, 9.4, 11, 'W', '方岛手信 · 观光纪念', 'awningRed', 'stStone');
    // R98：售票厅原来 face='E'（门朝塔心）→ 门脸正卡在石圈上、从广场内看是背面（单面材质=看不到门），
    // 用户说「这个店门是反着的」。改成朝西（面向广场外圈行人动线）。
    eyeKiosk(114.6, 252, 6.4, 11, 'W', '方岛之眼 · 售票厅', 'awningBlue', 'gateWhite');
    eyeKiosk(131, 301, 8, 5.4, 'N', '滨海茶饮', 'awningYellow', 'gateWhite');
    eyeKiosk(169, 301, 8, 5.4, 'N', '云端冰淇淋', 'awningGreen', 'stStone');
    // 入口导览牌 + 垃圾桶
    addSignQuad(158, 3.2, 288.5, 6.4, 1.2, 'S', '方岛之眼 · 观光层入口');
    P.addBin(127, 288); P.addBin(173, 288); P.addBin(122, 232); P.addBin(178, 232);

    // 4) 数码港门前人行道 + 树 + 灯
    paveRect(198.5, 281.5, -121.2, -114, 'sidewalk', 4, 0.05);
    [[205, -117.2], [240, -117.2], [275, -117.2]].forEach(function (q) { P.addTree(q[0], q[1], 0.85); });
    [[222, -115.2], [258, -115.2]].forEach(function (q) { P.addLamp(q[0], q[1], Math.PI); P.addBench(q[0] + 4, -115.6, Math.PI); });

    // 5) 栖霞里 · 海滨段：16–22 号独立院落（小方家 17 号 / 方方家 18 号）门前滨海步道与行道树（院子在 z 956..1039，后院外即海滨路人行道与沙滩）
    paveRect(-1000, -440, 934, 955.6, 'promPave', 4.5, 0.046);
    paveRect(-1000, -440, 924, 934, 'sidewalk', 4, 0.043);
    [[-892, 944], [-858, 944], [-820, 944], [-784, 944], [-748, 944], [-712, 944], [-676, 944], [-640, 944], [-604, 944], [-540, 944], [-512, 944], [-466, 944]].forEach(function (q) { P.addTree(q[0], q[1], 1.0 + Math.abs(Math.sin(q[0] * 0.7 + q[1])) * 0.3); });
    [[-874, 940], [-802, 940], [-730, 940], [-658, 940], [-586, 940], [-500, 940], [-452, 940]].forEach(function (q) { P.addLamp(q[0], q[1], 0); });
    P.addBench(-577, 949.5, Math.PI); P.addBench(-648, 949.5, 0); P.addBench(-502, 949.5, Math.PI);
    flowerBed(-530, 929.5, 9, 1.8, rng, 0); flowerBed(-790, 929.5, 9, 1.8, rng, 0);
    P.addBin(-580, 946); P.addBin(-470, 946); P.addBin(-846, 946);
  }

  // ---------- 社区公园 / 海滨公园 / 老城区 ----------
// 铺装切片（带 UV 缩放，避免贴图拉伸）
  function paveRect(x0, x1, z0, z1, key, tile, y) {
    tile = tile || 7;
    var w = x1 - x0, d = z1 - z0;
    var g = new THREE.PlaneGeometry(w, d);
    if (tile > 0) { var uv = g.attributes.uv; for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * d / tile); }
    var py0 = y === undefined ? 0.05 : y;
    g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, py0, (z0 + z1) / 2);
    batch(key).push(g);
    // R59：所有铺装/广场/步道四周加 2.4m 宽双向渐隐过渡带（砂土→铺装自然晕开，不再一刀切硬边）
    if (key !== 'parkPath' && key !== 'sand' && key !== 'plazaStone') {
      var eb2 = batch('edgeBlend'), cxm2 = (x0 + x1) / 2, czm2 = (z0 + z1) / 2, bw2 = 2.4, ey = py0 + 0.018;
      [[cxm2, z0, true], [cxm2, z1, true], [x0, czm2, false], [x1, czm2, false]].forEach(function (e) {
        var eg = new THREE.PlaneGeometry(e[2] ? (w + bw2) : bw2, e[2] ? bw2 : (d + bw2));
        eg.rotateX(-Math.PI / 2); if (!e[2]) eg.rotateY(Math.PI / 2);
        var euv = eg.attributes.uv; for (var eu = 0; eu < euv.count; eu++) euv.setXY(eu, euv.getX(eu) * (e[2] ? w / 5 : d / 5), euv.getY(eu));
        eg.translate(e[0], ey, e[1]); eb2.push(eg);
      });
    }
    // R31：铺装薄板登记成可行走 pad（栈道 0.178 / 步道 0.18 这类高于地形的路面，角色要踩在板面上）
    if (XF.world.addPad) XF.world.addPad(x0, x1, z0, z1, py0, 'pave');
  }
  function lawnRect(x0, x1, z0, z1) {
    var lw = x1 - x0, ld = z1 - z0;
    C.lawns.push({ x0: x0, x1: x1, z0: z0, z1: z1, y: 0.165, kind: 'lawn' });
    var lg = new THREE.PlaneGeometry(lw, ld);
    var luv = lg.attributes.uv;
    for (var li = 0; li < luv.count; li++) luv.setXY(li, luv.getX(li) * lw / 6, luv.getY(li) * ld / 6);
    lg.rotateX(-Math.PI / 2); lg.translate((x0 + x1) / 2, 0.165, (z0 + z1) / 2);
    batch('parkGrass').push(lg);
    // R50：草坪四边加一圈渐隐土色/阴影过渡带，草地↔铺装不再一条硬线切过去
    var eb = batch('edgeBlend'), cxm = (x0 + x1) / 2, czm = (z0 + z1) / 2, bw = 0.78;
    [[cxm, z0, true], [cxm, z1, true], [x0, czm, false], [x1, czm, false]].forEach(function (e) {
      var g = new THREE.PlaneGeometry(e[2] ? (x1 - x0) : bw, e[2] ? bw : (z1 - z0));
      g.rotateX(-Math.PI / 2); if (!e[2]) g.rotateY(Math.PI / 2);
      g.translate(e[0], 0.168, e[1]); eb.push(g);
    });
    if (XF.world.addPad) XF.world.addPad(x0, x1, z0, z1, 0.165, 'lawn');
  }
  function flowerBed(cx, cz, w, d, rng, rot) {
    // 花坛：石沿 + 绿篱底 + 彩色花簇
    var rim = new THREE.BoxGeometry(w, 0.42, d); if (rot) rim.rotateY(rot); rim.translate(cx, 0.21, cz); batch('stoneWall').push(rim);
    var soil = new THREE.BoxGeometry(w - 0.5, 0.1, d - 0.5); if (rot) soil.rotateY(rot); soil.translate(cx, 0.46, cz); batch('medianGreen').push(soil);
    var n = Math.max(6, Math.floor(w * d * 1.3));
    var fk = ['flowerR', 'flowerY', 'flowerP', 'flowerW', 'flowerR', 'flowerY'];
    for (var i = 0; i < n; i++) {
      var lx = (rng() - 0.5) * (w - 1.0), lz = (rng() - 0.5) * (d - 1.0);
      var fx = cx + lx, fz = cz + lz;
      if (rot) { var t = lx * Math.cos(rot) - lz * Math.sin(rot), t2 = lx * Math.sin(rot) + lz * Math.cos(rot); fx = cx + t; fz = cz + t2; }
      var fg = new THREE.BoxGeometry(0.34, 0.22 + rng() * 0.2, 0.34); fg.translate(fx, 0.62 + rng() * 0.12, fz);
      batch(fk[Math.floor(rng() * fk.length)]).push(fg);
      if (i % 3 === 0) { var lg2 = new THREE.BoxGeometry(0.5, 0.34, 0.5); lg2.translate(fx + 0.2, 0.58, fz - 0.15); batch('medianGreen').push(lg2); }
    }
  }
  function lampRow(x0, x1, z, n) { for (var i = 0; i < n; i++) { P.addLamp(x0 + (x1 - x0) * (n === 1 ? 0.5 : i / (n - 1)), z, Math.PI / 2); } }

  // ================= R51：方岛医院（三甲，学院站对面/大学旁）+ 警察总局 + 消防支队 =================
  function buildCivicR51() {
    var st = batch('stStone'), wh = batch('gateWhite'), gl = batch('tunnelGlass'), mt = batch('metal'), rs = batch('roofStuff');
    var red = batch('awningRed'), blue = batch('awningBlue'), yl = batch('awningYellow'), lnW = batch('lineWhite'), lnY = batch('lineYellow');
    var dkg = batch('stDarkGray'), roof = batch('stRoof'), stone = batch('stoneWall');

    function bx(key, w, h, d, x, y, z, ry) { var g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); batch(key).push(g); }
    function wheel(x, z, y, r) { var g = new THREE.CylinderGeometry(r, r, 0.32, 12); g.rotateZ(Math.PI / 2); g.translate(x, y, z); dkg.push(g); }

    // ---------- 1) 方岛医院（三甲）----------
    C.exclRect(536, 786, -596, -524);
    // R101：医院前广场被一整块 promPave 铺满 → 医院旁「一大片草地没有草」（用户实拍）。
    // 改为：门前中轴硬地落客区 + 西侧草坪 + 东侧急诊/救护车落客车道（原东侧草坪让位）。
    paveRect(600, 704, -560, -527.5, 'promPave', 4.5, 0.16);
    paveRect(704, 774, -560, -530, 'promPave', 4.0, 0.18);
    lawnRect(548, 598, -558, -528);
    lawnRect(548, 764, -524, -520.5);
    // 落客环道标线、斑马线
    lnY.push(new THREE.BoxGeometry(26, 0.02, 0.3).translate(616, 0.2, -542)); lnY.push(new THREE.BoxGeometry(26, 0.02, 0.3).translate(684, 0.2, -542));
    lnY.push(new THREE.BoxGeometry(14, 0.02, 0.3).translate(650, 0.2, -533)); lnY.push(new THREE.BoxGeometry(14, 0.02, 0.3).translate(650, 0.2, -551));
    for (var zi = 0; zi < 5; zi++) lnW.push(new THREE.BoxGeometry(0.55, 0.02, 4.6).translate(620 + zi * 15, 0.2, -531.2));
    // R102：旧版 addBuilding 生成的 148×28 方盒子像宿舍楼（用户实拍差评）。
    // 重做成三甲医院组成式体量：5 层门诊医技裙楼（白铝板 + 横向玻璃带 + 竖向遮阳肋）
    // + 通高玻璃门诊大厅 + 钢结构大雨棚 + 后部 10 层住院部塔楼（屋顶十字灯箱 + 停机坪）
    // + 东端急诊部（红雨棚 / 24H / 红十字）+ 西端住院部入口。
    (function () {
      var HW = batch('hospWhite'), HG = batch('hospGray'), HT = batch('hospTeal'), HR = batch('hospRed'), HGl = batch('hospGlass'), HGlT = batch('hospGlassT'), HWa = batch('hospWarm');
      var FX = 650, ZF = -556.4;
      function put(b, w, h, d, x, y, z) { b.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z)); }
      function signPlane(tex, w, h, x, y, z, ry, both) {
        var mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
        var g = new THREE.Group(); g.position.set(x, y, z); if (ry) g.rotation.y = ry;
        g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat));
        if (both) { var bk = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); bk.rotation.y = Math.PI; g.add(bk); }
        _SC.add(g); return g;
      }
      // ===== A. 门诊医技裙楼两翼（x 576..617 / 683..724，z -584..-556.4，顶 23.4）=====
      put(HW, 41, 23.4, 27.6, 596.5, 11.7, -570.2);
      put(HW, 41, 23.4, 27.6, 703.5, 11.7, -570.2);
      put(HG, 40.4, 0.16, 27.0, 596.5, 23.48, -570.2);
      put(HG, 40.4, 0.16, 27.0, 703.5, 23.48, -570.2);
      function wingFacade(x0, x1) {
        var w = x1 - x0, cx = (x0 + x1) / 2;
        put(HGl, w - 1.6, 3.9, 0.2, cx, 2.55, ZF + 0.05);          // 底层通透诊室玻璃带
        put(HW, w, 1.15, 0.95, cx, 5.0, ZF + 0.02);                // 一层顶白色腰带（挑出）
        put(HT, w, 0.26, 1.0, cx, 5.02, ZF + 0.02);                // 腰带青色线
        var nBay = Math.max(2, Math.round(w / 6.6));
        for (var bi = 0; bi <= nBay; bi++) put(HW, 0.95, 5.42, 0.75, x0 + w * bi / nBay, 2.71, ZF + 0.12);
        for (var fi = 0; fi < 4; fi++) {
          var yb = 5.6 + fi * 4.25;
          put(HGl, w - 0.3, 2.55, 0.2, cx, yb + 1.78, ZF + 0.05);
          put(HW, w + 0.1, 0.6, 1.0, cx, yb + 0.15, ZF + 0.28);    // 层间白色挑板（挑出 0.8m）
          put(HG, w - 0.5, 0.46, 0.14, cx, yb + 3.32, ZF + 0.06);
        }
        put(HW, w + 0.6, 1.55, 1.7, cx, 22.62, ZF + 0.1);          // 女儿墙挑檐
        put(HT, w + 0.6, 0.3, 1.76, cx, 23.42, ZF + 0.1);          // 青色压顶线
        var nFin = Math.round((w - 2.4) / 4.4);
        for (var gi = 0; gi <= nFin; gi++) put(HW, 0.42, 17.3, 0.66, x0 + 1.2 + (w - 2.4) * gi / nFin, 13.95, ZF + 0.2);
      }
      wingFacade(576, 617); wingFacade(683, 724);
      // 东西山墙收口（玻璃带 + 白柱墩 + 挑檐，避免两侧是大白板）
      [[575.95, -1], [724.05, 1]].forEach(function (sf2) {
        var xf = sf2[0], dr = sf2[1];
        put(HGl, 0.2, 3.9, 24, xf, 2.55, -570.5);
        for (var lv = 0; lv < 4; lv++) { var yb2 = 5.6 + lv * 4.25; put(HGl, 0.2, 2.55, 24, xf, yb2 + 1.78, -570.5); put(HW, 1.0, 0.6, 27.7, xf + dr * 0.2, yb2 + 0.15, -570.2); }
        for (var pb = 0; pb < 5; pb++) put(HW, 0.75, 22.9, 0.95, xf + dr * 0.1, 11.65, -582.6 + pb * 6.1);
        put(HW, 1.7, 1.55, 27.9, xf + dr * 0.1, 22.62, -570.2);
        put(HT, 1.76, 0.3, 27.9, xf + dr * 0.1, 23.42, -570.2);
      });
      // ===== B. 通高玻璃门诊大厅（x 617..683，z -568..-553.4，挑高 17.6）=====
      (function () {
        var AX0 = 617, AX1 = 683, ACX = 650, AW = 66;
        put(HW, 0.5, 21.4, 14.6, AX0 + 0.25, 10.7, -560.7);
        put(HW, 0.5, 21.4, 14.6, AX1 - 0.25, 10.7, -560.7);
        put(HG, AW, 0.3, 14.8, ACX, 0.16, -560.6);
        put(HW, AW, 0.5, 14.8, ACX, 17.85, -560.6);                 // 大厅顶板（17.6）
        put(HW, AW, 3.6, 14.4, ACX, 19.9, -560.6);                  // 顶板上白色封板（到门楣底）
        put(HG, AW, 0.4, 0.5, ACX, 21.6, -553.9);
        var lob = U.canvas(1024, 256, function (c, w, h) {
          var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff7e6'); g.addColorStop(0.55, '#f2e8d4'); g.addColorStop(1, '#cfc6b3');
          c.fillStyle = g; c.fillRect(0, 0, w, h);
          c.fillStyle = '#fff3d0'; c.fillRect(0, 0, w, 24);
          for (var i = 0; i < 22; i++) { c.fillStyle = '#ffe9b0'; c.fillRect(18 + i * 46, 28, 22, 5); }
          c.fillStyle = '#1e7f93'; c.fillRect(52, 66, 360, 32);
          c.fillStyle = '#ffffff'; c.font = 'bold 22px "Microsoft YaHei"'; c.textAlign = 'center';
          c.fillText('门诊大厅 · 挂号 / 收费 / 取药', 232, 90);
          for (var k = 0; k < 6; k++) { c.fillStyle = k % 2 ? '#c9b998' : '#d8c9a8'; c.fillRect(60 + k * 58, 150, 50, 58); c.fillStyle = '#8a7a5c'; c.fillRect(60 + k * 58, 144, 50, 8); }
          c.fillStyle = '#3a6a7c'; c.fillRect(560, 128, 300, 78);
          for (var j = 0; j < 8; j++) { c.fillStyle = '#4f8ba0'; c.fillRect(568 + j * 36, 108, 28, 36); }
          c.save(); c.translate(910, 200); c.rotate(-0.62); c.fillStyle = '#98a8b2'; c.fillRect(-10, -140, 20, 210); c.restore();
          // R111b：照着小方（FangActor）的建模画——正方形身体（圆角仅 7.5% 边长的微圆角，不是胶囊/人形）、
          // 正面一对竖胶囊黑眼（宽 0.114、高 0.262 边长，±0.18 居中偏上 0.675）、额头右上白色高光小方块；
          // 无腿无臂，方族蓝配色（小方本人 #18c4e8）
          function rr2(x, y, w2, h2, r2) { c.beginPath(); c.moveTo(x + r2, y); c.lineTo(x + w2 - r2, y); c.quadraticCurveTo(x + w2, y, x + w2, y + r2); c.lineTo(x + w2, y + h2 - r2); c.quadraticCurveTo(x + w2, y + h2, x + w2 - r2, y + h2); c.lineTo(x + r2, y + h2); c.quadraticCurveTo(x, y + h2, x, y + h2 - r2); c.lineTo(x, y + r2); c.quadraticCurveTo(x, y, x + r2, y); c.closePath(); }
          // [中心x, 底边y, 边长, 身体色]（站在大厅地面上，候诊/排队）
          [[298, 224, 48, '#1fa6d4'], [360, 223, 56, '#18c4e8'], [422, 224, 52, '#2bb5e0'], [470, 223, 60, '#1e93c2'],
           [528, 224, 46, '#3cc6ea'], [612, 224, 52, '#18c4e8'], [674, 223, 48, '#2aaedb'], [736, 224, 54, '#1fa6d4']].forEach(function (p) {
            var fx = p[0], by = p[1], s = p[2], R2 = s * 0.075, bx = fx - s / 2, ty = by - s;
            // 身体：正方形微圆角方块（= FangActor body 0.86³ 圆角 0.075）
            c.fillStyle = p[3];
            rr2(bx, ty, s, s, R2); c.fill();
            // 额头右上白色高光小方块（x -0.24s，底起 0.84s，0.1s × 0.045s）
            c.fillStyle = 'rgba(255,255,255,.34)';
            rr2(fx - s * 0.29, by - s * 0.885, s * 0.116, s * 0.052, s * 0.02); c.fill();
            // 一对竖胶囊黑眼（宽 0.114s 高 0.262s，中心 x ±0.18s，中心距底 0.675s）
            var ew = s * 0.114, eh = s * 0.262, ey = by - s * 0.675 - eh / 2;
            [-1, 1].forEach(function (sg) {
              var ex = fx + sg * s * 0.18 - ew / 2;
              c.fillStyle = '#1b2531';
              rr2(ex, ey, ew, eh, ew * 0.5); c.fill();
              // 眼内高光点（右上）
              c.fillStyle = 'rgba(234,247,255,.88)';
              rr2(ex + ew * 0.52, ey + eh * 0.12, ew * 0.34, eh * 0.22, ew * 0.16); c.fill();
            });
          });
        }, false);
        signPlane(U.tex(lob, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), AW - 2, 16.8, ACX, 8.9, -567.9, 0, false);
        [-3.6, -7.2, -10.8].forEach(function (lz) { put(HWa, 46, 0.1, 0.42, ACX, 17.5, lz); });
        signPlane(M.textTexture('门诊大厅  OUTPATIENT HALL', { w: 1024, h: 112, bg: '#0d5a72', fg: '#ffffff', size: 62, border: false }), 22, 2.4, ACX, 12.5, -562.4, 0, false);
        // 玻璃幕墙（透明，能看到里面的暖光门诊大厅）+ 白色竖梃 / 横梃
        put(HGlT, AW - 0.8, 19.6, 0.16, ACX, 9.82, -553.42);
        for (var gx = AX0 + 3.1; gx < AX1 - 1; gx += 2.35) put(HW, 0.17, 19.6, 0.34, gx, 9.82, -553.38);
        for (var gy = 2.5; gy < 19.4; gy += 2.42) put(HW, AW - 0.6, 0.17, 0.34, ACX, gy, -553.38);
        // 入口玻璃门（中轴 15m）+ 门套 + 门楣灯带
        put(HG, 15.2, 0.36, 0.5, ACX, 4.3, -553.3);
        [-7.4, -3.7, 0, 3.7, 7.4].forEach(function (dx) { put(HW, 0.22, 3.9, 0.4, ACX + dx, 1.95, -553.28); });
        put(HWa, 11, 0.1, 0.12, ACX, 4.05, -553.1);
        // 白色门廊巨框：两侧巨柱 + 3.3m 高门楣（挂医院大字招牌）
        [AX0 - 0.1, AX1 + 0.1].forEach(function (px) {
          put(HW, 2.8, 22.8, 2.6, px, 11.4, -553.2);
          put(HT, 3.0, 1.1, 2.8, px, 17.2, -553.2);
        });
        put(HW, 74.4, 3.3, 2.6, ACX, 21.15, -553.2);
        put(HT, 74.8, 0.3, 2.7, ACX, 19.62, -553.2);
        var sgn = U.canvas(2048, 176, function (c, w, h) {
          var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#12566f'); g.addColorStop(1, '#0b3c50');
          c.fillStyle = g; c.fillRect(0, 0, w, h);
          c.fillStyle = '#ffffff'; c.beginPath(); c.arc(140, h / 2, 54, 0, 6.3); c.fill();
          c.fillStyle = '#d2352a'; c.fillRect(140 - 33, h / 2 - 10, 66, 20); c.fillRect(140 - 10, h / 2 - 33, 20, 66);
          c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.textBaseline = 'middle';
          c.font = '900 132px "Microsoft YaHei", "PingFang SC", sans-serif'; c.fillText('方岛医院', 232, h / 2 - 4);
          c.fillStyle = '#9fe8ff'; c.font = '700 44px "Microsoft YaHei", sans-serif'; c.fillText('FANGDAO HOSPITAL', 830, 56);
          c.fillStyle = '#e8f4f8'; c.font = '600 40px "Microsoft YaHei", sans-serif'; c.fillText('三级甲等综合医院 · 门诊 / 急诊 / 住院部', 830, 122);
        }, false);
        signPlane(U.tex(sgn, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), 38, 3.266, ACX, 21.15, -551.88, 0, false);
      })();
      // ===== C. 门诊钢结构大雨棚（42×13.4m）+ 4 根白圆柱 + 顶部采光带 + 暖光筒灯 =====
      (function () {
        var CW = 42, CD = 13.4, CY = 8.0, CZ = -549.3;
        put(HW, CW, 0.42, CD, FX, CY, CZ);
        put(HT, CW + 0.2, 0.72, 0.3, FX, CY + 0.08, CZ + CD / 2 - 0.15);
        put(HT, CW + 0.2, 0.72, 0.3, FX, CY + 0.08, CZ - CD / 2 + 0.15);
        put(HT, 0.3, 0.72, CD, FX - CW / 2 + 0.15, CY + 0.08, CZ);
        put(HT, 0.3, 0.72, CD, FX + CW / 2 - 0.15, CY + 0.08, CZ);
        for (var ri = -4; ri <= 4; ri++) put(HW, 0.2, 0.3, CD - 0.6, FX + ri * 4.6, CY + 0.34, CZ);
        put(HGl, 36, 0.12, 2.6, FX, CY + 0.3, CZ - 2.6);
        put(HGl, 36, 0.12, 2.6, FX, CY + 0.3, CZ + 2.6);
        for (var li = -4; li <= 4; li++) {
          put(HWa, 0.55, 0.08, 0.55, FX + li * 4.3, CY - 0.24, CZ - 2.6);
          put(HWa, 0.55, 0.08, 0.55, FX + li * 4.3, CY - 0.24, CZ + 2.6);
        }
        [[631.5, -545.4], [668.5, -545.4], [631.5, -552.6], [668.5, -552.6]].forEach(function (q) {
          HW.push(new THREE.CylinderGeometry(0.42, 0.5, CY - 0.2, 14).translate(q[0], (CY - 0.2) / 2, q[1]));
          HT.push(new THREE.CylinderGeometry(0.52, 0.52, 0.5, 14).translate(q[0], 1.1, q[1]));
          XF.world.addBox(q[0], q[1], 1.0, 1.0, -1, CY - 0.2, 'hosp_col');
        });
        signPlane(M.textTexture('门诊 · 急诊 · 住院部  OUTPATIENT / EMERGENCY / INPATIENT', { w: 1536, h: 80, bg: '#1c7e92', fg: '#ffffff', size: 40, border: false }), 15, 0.78, FX, CY + 0.08, CZ + CD / 2 + 0.02, 0, false);
      })();
      // ===== D. 西端 住院部·出入院入口（青色雨棚 + 标识）=====
      (function () {
        var PX = 596.5, PW = 13, PD = 5.4, PY = 5.35, PZ = -553.4;
        put(HW, PW, 0.34, PD, PX, PY, PZ);
        put(HT, PW + 0.16, 0.95, 0.28, PX, PY + 0.12, PZ + PD / 2 - 0.14);
        put(HT, 0.28, 0.95, PD, PX - PW / 2 + 0.14, PY + 0.12, PZ);
        put(HT, 0.28, 0.95, PD, PX + PW / 2 - 0.14, PY + 0.12, PZ);
        [PX - PW / 2 + 0.5, PX + PW / 2 - 0.5].forEach(function (px) {
          HW.push(new THREE.CylinderGeometry(0.16, 0.16, PY - 0.2, 10).translate(px, (PY - 0.2) / 2, PZ + PD / 2 - 0.5));
          XF.world.addBox(px, PZ + PD / 2 - 0.5, 0.4, 0.4, -1, PY, 'hosp_col');
        });
        signPlane(M.textTexture('住院部 · 出入院办理  INPATIENT', { w: 1024, h: 80, bg: '#1c7e92', fg: '#ffffff', size: 42, border: false }), 11.2, 0.875, PX, PY + 0.12, PZ + PD / 2 + 0.02, 0, false);
        put(HWa, 9.6, 0.07, 0.3, PX, PY - 0.2, PZ + 1.4); put(HWa, 9.6, 0.07, 0.3, PX, PY - 0.2, PZ - 1.4);
      })();
      // ===== E. 东端 急诊部（红色雨棚 + 24H + 立面红十字灯箱）=====
      (function () {
        var EX = 703.5, EW = 15, ED = 6.0, EY = 5.2, EZ = -553.2;
        put(HW, EW, 0.34, ED, EX, EY, EZ);
        put(HR, EW + 0.2, 0.95, 0.3, EX, EY + 0.12, EZ + ED / 2 - 0.15);
        put(HR, 0.3, 0.95, ED, EX - EW / 2 + 0.15, EY + 0.12, EZ);
        put(HR, 0.3, 0.95, ED, EX + EW / 2 - 0.15, EY + 0.12, EZ);
        signPlane(M.textTexture('急诊 · EMERGENCY · 24H', { w: 1024, h: 80, bg: '#c2352b', fg: '#ffffff', size: 44, border: false }), 12.8, 1.0, EX, EY + 0.12, EZ + ED / 2 + 0.02, 0, false);
        [EX - EW / 2 + 0.7, EX + EW / 2 - 0.7].forEach(function (px) { put(HR, 0.5, EY, 0.55, px, EY / 2, EZ + ED / 2 - 0.4); XF.world.addBox(px, EZ + ED / 2 - 0.4, 0.6, 0.6, -1, EY, 'hosp_col'); });
        var disc = new THREE.CylinderGeometry(1.75, 1.75, 0.22, 26); disc.rotateX(Math.PI / 2); disc.translate(EX, 9.6, ZF + 0.85); HW.push(disc);
        put(HR, 2.3, 0.7, 0.3, EX, 9.6, ZF + 0.98); put(HR, 0.7, 2.3, 0.3, EX, 9.6, ZF + 0.98);
        put(HWa, 0.5, 0.24, 0.2, EX - EW / 2 + 0.35, 4.0, ZF + 0.5); put(HWa, 0.5, 0.24, 0.2, EX + EW / 2 - 0.35, 4.0, ZF + 0.5);
        put(HR, EW - 1.2, 0.04, 0.42, EX, 0.2, -547.6);            // 急诊门前红色引导带
      })();
      // ===== F. 住院部塔楼（x 604..696，z -594..-562，顶 67m；竖向白肋 + 玻璃带 + 腰线）=====
      (function () {
        var TX0 = 604, TX1 = 696, TZ0 = -594, TZ1 = -562, TY0 = 23.4, TY1 = 67.0, TH = TY1 - TY0, TMY = (TY0 + TY1) / 2;
        put(HW, TX1 - TX0, TH, TZ1 - TZ0, 650, TMY, (TZ0 + TZ1) / 2);
        put(HG, TX1 - TX0 - 1.0, 0.18, TZ1 - TZ0 - 1.0, 650, TY1 + 0.1, (TZ0 + TZ1) / 2);
        var gy0 = TY0 + 0.7, gh = TH - 2.2;
        var nS = 20, SW = (TX1 - TX0 - 1.6) / nS;
        for (var si = 0; si <= nS; si++) put(HW, 0.72, TH - 0.6, 0.72, TX0 + 0.8 + SW * si, TMY, TZ1 + 0.1);
        for (var sj = 0; sj < nS; sj++) put(HGl, SW - 0.72, gh, 0.22, TX0 + 0.8 + SW * (sj + 0.5), gy0 + gh / 2, TZ1 + 0.02);
        for (var sb = 0; sb < 9; sb++) put(HW, TX1 - TX0, 0.5, 0.3, 650, TY0 + 2.0 + sb * 4.65, TZ1 + 0.16);
        [TX0, TX1].forEach(function (fxm, fi2) {
          var dir = fi2 === 0 ? -1 : 1, nS2 = 7, SW2 = (TZ1 - TZ0 - 2.0) / nS2;
          for (var ei = 0; ei <= nS2; ei++) put(HW, 0.72, TH - 0.6, 0.72, fxm + dir * 0.1, TMY, TZ0 + 1.0 + SW2 * ei);
          for (var ej = 0; ej < nS2; ej++) put(HGl, 0.22, gh, SW2 - 0.72, fxm + dir * 0.02, gy0 + gh / 2, TZ0 + 1.0 + SW2 * (ej + 0.5));
          for (var eb = 0; eb < 9; eb++) put(HW, 0.3, 0.5, TZ1 - TZ0, fxm + dir * 0.16, TY0 + 2.0 + eb * 4.65, (TZ0 + TZ1) / 2);
        });
        put(HT, TX1 - TX0 + 0.5, 1.3, 0.42, 650, TY1 - 2.4, TZ1 + 0.12);
        put(HW, TX1 - TX0 + 0.7, 1.0, 1.0, 650, TY1 - 0.2, TZ1 + 0.05);
        put(HW, 1.0, 1.0, TZ1 - TZ0 + 0.4, TX0 - 0.1, TY1 - 0.2, (TZ0 + TZ1) / 2);
        put(HW, 1.0, 1.0, TZ1 - TZ0 + 0.4, TX1 + 0.1, TY1 - 0.2, (TZ0 + TZ1) / 2);
        put(HW, TX1 - TX0 + 0.6, 0.9, 0.9, 650, TY1 - 0.2, TZ0 - 0.05);
        signPlane(M.textTexture('住院部 · INPATIENT CENTER', { w: 1024, h: 96, bg: '#f5f8f9', fg: '#0e4a63', size: 52, border: false }), 21, 1.97, 650, TY1 - 6.2, TZ1 + 0.36, 0, false);
        put(HR, 0.85, 1.9, 0.24, 638.4, TY1 - 6.2, TZ1 + 0.34); put(HR, 1.9, 0.85, 0.24, 638.4, TY1 - 6.2, TZ1 + 0.34);
        // 屋顶：停机坪（圆盘 + 红 H + 红环）+ 巨型红十字灯箱
        var hp = new THREE.CylinderGeometry(11.2, 11.2, 0.22, 32); hp.translate(650, TY1 + 0.42, -578); HG.push(hp);
        var hp2 = new THREE.CylinderGeometry(8.9, 8.9, 0.08, 32); hp2.translate(650, TY1 + 0.56, -578); HW.push(hp2);
        put(HR, 0.85, 6.4, 0.1, 647.3, TY1 + 0.62, -578); put(HR, 0.85, 6.4, 0.1, 652.7, TY1 + 0.62, -578); put(HR, 5.4, 0.85, 0.1, 650, TY1 + 0.62, -578);
        var ringH = new THREE.TorusGeometry(10.1, 0.28, 6, 34); ringH.rotateX(Math.PI / 2); ringH.translate(650, TY1 + 0.58, -578); HR.push(ringH);
        put(HW, 3.4, 1.1, 1.6, 650, TY1 + 0.9, -564.6);
        put(HR, 10.4, 2.9, 0.7, 650, TY1 + 7.6, -563.6);
        put(HR, 2.9, 10.4, 0.7, 650, TY1 + 7.6, -563.6);
        [-4.4, 4.4].forEach(function (dx) { put(HW, 0.8, 3.0, 0.8, 650 + dx, TY1 + 1.5, -563.6); });
      })();
      // ===== G. 碰撞 + 小地图楼块 =====
      XF.world.addBox(650, -570.2, 148.2, 27.8, -2, 23.5, 'building');
      XF.world.addBox(650, -555.5, 62, 4.4, -2, 22.6, 'building');
      XF.world.addBox(616.9, -553.2, 2.9, 2.7, -1, 22.8, 'hosp_pier');
      XF.world.addBox(683.1, -553.2, 2.9, 2.7, -1, 22.8, 'hosp_pier');
      XF.world.addBox(650, -578, 92.2, 32.2, 20, 67.2, 'building');
      C.foot = C.foot || [];
      [{ x: 650, z: -570.2, w: 148, d: 27.8, h: 23.4 }, { x: 650, z: -578, w: 92, d: 32, h: 67 }].forEach(function (fr) { if (C.foot.length < 9000) { C.foot.push(fr); footAdd(fr); } });
    })();
    // 救护车 ×2
    // R101：用户「你他二大爷奶奶的管这叫救护车」——旧版是白石头方盒 + 红条，没有车头/玻璃/灯。
    // 重做成：方正厢式救护车（白色货箱 + 驾驶室 + 深色挡风玻璃 + 蓝色警灯 + 红十字 + 后门双开门缝 + 侧裙 + 轮眉）。
    // 朝向：车头朝 +z（停在医院东侧，出车朝北/南都顺）。
    function amb(x, z) {
      var W = 2.32, L = 5.6, H = 2.15;   // 货箱尺寸
      // 货箱（白色，顶略圆角用双层板做出层次）
      bx('gateWhite', W, H, L * 0.72, x, 0.62 + H / 2, z - L * 0.14);
      bx('gateWhite', W + 0.05, 0.16, L * 0.74, x, 0.62 + H + 0.08, z - L * 0.14);   // 顶盖
      // 驾驶室（更矮更窄，车头朝 +z）
      bx('gateWhite', W - 0.16, 1.55, 1.85, x, 0.62 + 0.78, z + L * 0.36);
      // 前挡风玻璃（深色，略后仰）+ 侧窗
      bx('stDarkGray', W - 0.42, 0.72, 0.06, x, 2.05, z + L * 0.36 + 0.93);
      bx('stDarkGray', 0.05, 0.62, 0.9, x - (W - 0.16) / 2 - 0.01, 2.0, z + L * 0.36 + 0.2);
      bx('stDarkGray', 0.05, 0.62, 0.9, x + (W - 0.16) / 2 + 0.01, 2.0, z + L * 0.36 + 0.2);
      // 引擎盖 + 前格栅 + 前大灯
      bx('gateWhite', W - 0.3, 0.34, 0.5, x, 1.0, z + L * 0.36 + 1.05);
      bx('stDarkGray', 1.1, 0.26, 0.06, x, 0.86, z + L * 0.36 + 1.31);
      bx('metal', 0.34, 0.2, 0.05, x - 0.78, 1.12, z + L * 0.36 + 1.3);
      bx('metal', 0.34, 0.2, 0.05, x + 0.78, 1.12, z + L * 0.36 + 1.3);
      // 前保险杠
      bx('stDarkGray', W - 0.12, 0.22, 0.16, x, 0.66, z + L * 0.36 + 1.28);
      // 侧面红色腰线（两道，车身视觉识别）
      bx('awningRed', 0.05, 0.22, L * 0.7, x - W / 2 - 0.01, 1.5, z - L * 0.14);
      bx('awningRed', 0.05, 0.22, L * 0.7, x + W / 2 + 0.01, 1.5, z - L * 0.14);
      // 车厢侧面的红十字（白底红十）
      bx('gateWhite', 0.05, 0.62, 0.62, x - W / 2 - 0.02, 1.9, z - 0.55);
      bx('awningRed', 0.06, 0.16, 0.56, x - W / 2 - 0.03, 1.9, z - 0.55);
      bx('awningRed', 0.06, 0.56, 0.16, x - W / 2 - 0.03, 1.9, z - 0.55);
      // 车尾：双开后门缝 + 后窗 + 尾灯 + 后杠
      bx('stDarkGray', 0.74, 0.5, 0.06, x - 0.42, 1.95, z - L * 0.5);
      bx('stDarkGray', 0.74, 0.5, 0.06, x + 0.42, 1.95, z - L * 0.5);
      bx('stDarkGray', 0.04, 1.5, 0.05, x, 1.6, z - L * 0.5 - 0.01);        // 中缝
      bx('awningRed', 0.26, 0.14, 0.05, x - 0.86, 1.05, z - L * 0.5);        // 尾灯
      bx('awningRed', 0.26, 0.14, 0.05, x + 0.86, 1.05, z - L * 0.5);
      bx('stDarkGray', W - 0.1, 0.2, 0.14, x, 0.66, z - L * 0.5 - 0.04);
      // 蓝色警灯（车头 + 货箱前后各一组小方灯，做成红蓝双色交替）
      bx('awningBlue', 0.78, 0.16, 0.3, x, 0.62 + H + 0.24, z + L * 0.36 - 0.1);
      bx('awningRed', 0.34, 0.17, 0.26, x - 0.42, 0.62 + H + 0.24, z + L * 0.36 - 0.1);
      bx('awningBlue', 0.34, 0.17, 0.26, x + 0.42, 0.62 + H + 0.24, z + L * 0.36 - 0.1);
      bx('awningBlue', 0.5, 0.14, 0.24, x, 0.62 + H + 0.2, z - L * 0.36);
      // 侧裙 + 轮眉
      bx('stDarkGray', 0.08, 0.24, L * 0.6, x - W / 2 - 0.02, 0.78, z - L * 0.14);
      bx('stDarkGray', 0.08, 0.24, L * 0.6, x + W / 2 + 0.02, 0.78, z - L * 0.14);
      // 后视镜
      bx('stDarkGray', 0.13, 0.22, 0.06, x - W / 2 - 0.12, 2.05, z + L * 0.36 + 0.55);
      bx('stDarkGray', 0.13, 0.22, 0.06, x + W / 2 + 0.12, 2.05, z + L * 0.36 + 0.55);
      // 四个轮子（带轮眉）
      wheel(x - 1.12, z - 1.9, 0.48, 0.48); wheel(x + 1.12, z - 1.9, 0.48, 0.48);
      wheel(x - 1.12, z + 2.0, 0.48, 0.48); wheel(x + 1.12, z + 2.0, 0.48, 0.48);
      XF.world.addBox(x, z, 2.6, 7.2, -1, 3.2, 'ambulance');
    }
    amb(738, -539); amb(738, -548.6);
    // 门前绿化、长椅、路灯、指示牌（西侧草坪保留乔木，东侧让位给急诊/救护车落客湾）
    [[556, -534], [562, -551], [764, -526]].forEach(function (q) { P.addTree(q[0], q[1], 0.95); });
    P.addBench(586, -552, 0); P.addBench(598, -552, 0); P.addBench(700, -552, 0);
    P.addLamp(582, -531, 0); P.addLamp(712, -526, 0); P.addBin(590, -530);
    // 急诊落客湾地面红色标线（救护车泊位）
    for (var ebi = 0; ebi < 3; ebi++) lnY.push(new THREE.BoxGeometry(7.4, 0.02, 0.26).translate(739, 0.21, -533.4 - ebi * 6.4));
    addSignQuad(574, 3.2, -530.2, 7.6, 1.0, 'S', '方岛医院 · 院区导览');
    C.addLandmark({ id: 'hospital', x: 650, z: -566, door: [650, -554.4] });

    // ---------- 2) 方岛警察总局（老城西侧，与医院、消防分散）----------
    C.exclRect(-402, -256, 52, 198);
    paveRect(-388, -272, 100, 160, 'promPave', 4, 0.16);
    var PB = C.addBuilding({ x: -330, z: 84, w: 60, d: 26, h: 11, style: 'office', tone: 1, door: true });
    var pbH = PB && PB.h ? PB.h : 15.6;
    bx('awningBlue', 60.6, 0.9, 0.4, -330, pbH - 1.5, 97.35);
    bx('awningBlue', 0.9, pbH - 0.2, 0.45, -359.7, (pbH - 0.2) / 2 + 0.1, 97.35);
    bx('awningBlue', 0.9, pbH - 0.2, 0.45, -300.3, (pbH - 0.2) / 2 + 0.1, 97.35);
    addSignQuad(-330, pbH - 3.2, 97.62, 22, 1.9, 'S', '方岛警察总局');
    addSignQuad(-330, 4.3, 97.62, 16, 1.0, 'S', 'POLICE · 110 接处警中心');
    // 警徽（圆盘 + 五角星）
    var bg = new THREE.CylinderGeometry(1.5, 1.5, 0.16, 20); bg.rotateX(Math.PI / 2); bg.translate(-330, pbH - 6.4, 97.55); blue.push(bg);
    var sg = new THREE.CylinderGeometry(0.78, 0.78, 0.18, 5); sg.rotateX(Math.PI / 2); sg.translate(-330, pbH - 6.4, 97.7); yl.push(sg);
    // 警车 ×2（蓝白涂装）
    function pcar(x, z) {
      bx('gateWhite', 1.9, 0.62, 4.4, x, 0.82, z); bx('awningBlue', 1.94, 0.42, 4.44, x, 1.28, z);
      bx('gateWhite', 1.72, 0.72, 2.15, x, 1.82, z - 0.15); bx('stDarkGray', 1.74, 0.42, 0.08, x, 1.8, z + 0.94);
      bx('awningBlue', 0.62, 0.16, 0.32, x - 0.34, 2.28, z - 0.05); bx('awningRed', 0.62, 0.16, 0.32, x + 0.34, 2.28, z - 0.05);
      wheel(x - 0.92, z - 1.35, 0.38, 0.38); wheel(x + 0.92, z - 1.35, 0.38, 0.38); wheel(x - 0.92, z + 1.4, 0.38, 0.38); wheel(x + 0.92, z + 1.4, 0.38, 0.38);
      XF.world.addBox(x, z, 2.1, 4.8, -1, 2.4, 'police_car');
    }
    pcar(-356, 118); pcar(-344, 118);
    // 旗杆 / 石狮墩 / 花池
    mt.push(new THREE.CylinderGeometry(0.12, 0.16, 11, 8).translate(-330, 5.5, 140));
    bx('awningRed', 2.6, 1.6, 0.08, -328.7, 9.8, 140);
    stone.push(new THREE.BoxGeometry(7, 0.5, 3).translate(-330, 0.25, 106));
    P.addTree(-378, 108, 0.95); P.addTree(-282, 108, 0.95); P.addTree(-378, 148, 0.95); P.addTree(-282, 148, 0.95);
    P.addBench(-368, 150, Math.PI); P.addBench(-292, 150, Math.PI); P.addLamp(-380, 128, 0); P.addLamp(-280, 128, 0); P.addBin(-375, 152);
    addSignQuad(-372, 2.2, 101.2, 5.6, 0.8, 'S', '公安派出所 · 户籍 · 报警求助');
    C.addLandmark({ id: 'police', x: -330, z: 84, door: [-330, 97.4] });

    // ---------- 3) 方岛消防救援支队（社区路北侧）----------
    C.exclRect(-238, -52, 506, 596);
    paveRect(-224, -66, 549, 590, 'promPave', 4, 0.16);
    var FB = C.addBuilding({ x: -145, z: 534, w: 70, d: 26, h: 10.5, style: 'industrial', tone: 2, door: true });
    var fbH = FB && FB.h ? FB.h : 15;
    // 4 个红色车库门 + 门楣
    [-24, -8, 8, 24].forEach(function (dx) {
      bx('awningRed', 11.5, 4.6, 0.3, -145 + dx, 2.4, 547.25);
      bx('stDarkGray', 12.1, 0.3, 0.38, -145 + dx, 4.85, 547.3);
      for (var k = 0; k < 4; k++) bx('awningYellow', 11.2, 0.08, 0.34, -145 + dx, 0.8 + k * 1.05, 547.42);
    });
    addSignQuad(-145, fbH - 2.2, 547.55, 38, 2.1, 'S', '方岛消防救援支队');
    addSignQuad(-145, 6.1, 547.55, 14, 1.0, 'S', '119 · 火警 · 应急救援');
    // 训练瞭望塔 + 训练场旗
    wh.push(new THREE.BoxGeometry(10, 25, 10).translate(-186, 12.5, 530));
    bx('awningRed', 11.4, 1.0, 11.4, -186, 25.5, 530); roof.push(new THREE.ConeGeometry(7.6, 3.2, 4).rotateY(Math.PI / 4).translate(-186, 27.6, 530));
    [[-188.4, 526.4], [-183.6, 526.4], [-188.4, 533.6], [-183.6, 533.6]].forEach(function (q, qi) { wh.push(new THREE.BoxGeometry(2.2, 1.5, 0.2).translate(q[0], 7 + (qi % 2) * 6, 524.9)); });
    XF.world.addBox(-186, 530, 10.4, 10.4, -1, 25, 'fire_tower');
    // 消防车 ×2（红色车身 + 银色云梯）
    function ftruck(x, z) {
      bx('awningRed', 2.55, 2.35, 7.2, x, 2.0, z); bx('awningRed', 2.45, 1.0, 1.6, x, 3.0, z + 3.0);
      bx('gateWhite', 0.06, 0.42, 6.8, x - 1.29, 2.15, z); bx('gateWhite', 0.06, 0.42, 6.8, x + 1.29, 2.15, z);
      bx('stDarkGray', 2.3, 0.8, 0.08, x, 2.55, z + 3.82);
      bx('metal', 1.0, 0.22, 6.6, x, 3.75, z - 0.2); bx('metal', 0.08, 0.5, 6.2, x - 0.42, 3.55, z - 0.2); bx('metal', 0.08, 0.5, 6.2, x + 0.42, 3.55, z - 0.2);
      bx('awningBlue', 0.55, 0.2, 0.32, x - 0.5, 3.62, z + 2.8); bx('awningYellow', 0.55, 0.2, 0.32, x + 0.5, 3.62, z + 2.8);
      wheel(x - 1.22, z - 2.3, 0.55, 0.55); wheel(x + 1.22, z - 2.3, 0.55, 0.55); wheel(x - 1.22, z + 2.2, 0.55, 0.55); wheel(x + 1.22, z + 2.2, 0.55, 0.55);
      XF.world.addBox(x, z, 2.8, 7.8, -1, 4.4, 'fire_truck');
    }
    ftruck(-178, 570); ftruck(-130, 570);
    // 消防通道黄色网格 + 警示牌
    for (var gi = 0; gi < 7; gi++) lnY.push(new THREE.BoxGeometry(74, 0.02, 0.28).translate(-145, 0.19, 552 + gi * 4.6));
    lnY.push(new THREE.BoxGeometry(0.28, 0.02, 32).translate(-184, 0.2, 568)); lnY.push(new THREE.BoxGeometry(0.28, 0.02, 32).translate(-106, 0.2, 568));
    addSignQuad(-208, 2.8, 556, 4.6, 1.0, 'S', '消防通道 禁止占用');
    P.addTree(-214, 552, 0.9); P.addTree(-78, 552, 0.9); P.addTree(-214, 584, 0.9); P.addTree(-78, 584, 0.9);
    P.addLamp(-212, 568, 0); P.addLamp(-80, 568, 0);
    C.addLandmark({ id: 'fire_station', x: -145, z: 534, door: [-145, 547.2] });
  }

  // ================= R56：小说里提到的方岛地标补全 =================
  // 考据：小方趣生活2「方岛一体化粮食产业基地」（黑色哑光蜂巢网格立方体、无窗宽大门、四层垂直农业、大厅发光沙盘）
  //       小方趣生活1 第18/44章「方岛青少年创新中心」「中心图书馆」「全息生态互动馆」
  function buildCivicR53() {
    var wh = batch('gateWhite'), gl = batch('tunnelGlass'), mt = batch('metal'), rs = batch('roofStuff');
    var red = batch('awningRed'), blue = batch('awningBlue'), yl = batch('awningYellow'), lnW = batch('lineWhite'), lnY = batch('lineYellow');
    var dkg = batch('stDarkGray'), roof = batch('stRoof'), stone = batch('stoneWall'), gold = batch('stGold') || dkg;
    function bx(key, w, h, d, x, y, z) { var g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); batch(key).push(g); }
    function wheel(x, z, y, r) { var g = new THREE.CylinderGeometry(r, r, 0.32, 12); g.rotateZ(Math.PI / 2); g.translate(x, y, z); dkg.push(g); }

    // ---------- 1) 方岛黑盒 · 农业中心 / 一体化粮食产业基地（西北工业区）----------
    C.exclRect(-946, -798, -496, -288);
    var AB = C.addBuilding({ x: -872, z: -452, w: 124, d: 60, h: 30, style: 'industrial', tone: 2, door: true, noCap: true });
    // R58：地标完全自主建模——不再沿用模板楼高度/立面，黑匣子整体包住模板体量到 62m
    var abH = 62.0;
    // 黑色哑光蜂巢网格外壳（南立面 14 列 × 11 行 + 侧墙主筋；网格加粗提亮成暖白蜂巢）
    bx('stDarkGray', 127, abH + 0.8, 63, -872, abH / 2, -452);
    bx('stDarkGray', 130, 1.2, 66, -872, abH + 0.6, -452);
    for (var gx = -7; gx <= 7; gx++) bx('gateWhite', 0.72, abH - 2.6, 0.6, -872 + gx * 8.6, abH / 2, -420.55);
    for (var gy = 0; gy < 11; gy++) bx('gateWhite', 124, 0.62, 0.6, -872, 4.4 + gy * 5.4, -420.55);
    for (var hx = -5; hx <= 5; hx++) bx('stDarkGray', 0.7, abH, 0.7, -872 + hx * 11.6, abH / 2, -420.3);
    // 正门：28m 宽玻璃闸口 + 金黄色门楣 + 8m 深雨棚 + 台阶 + 发光导流柱（真正能看出来的入口）
    gl.push(new THREE.BoxGeometry(28, 11.5, 0.8).translate(-872, 5.75, -420.0));
    bx('awningYellow', 32, 1.1, 1.2, -872, 12.3, -419.8);
    bx('metal', 31, 0.5, 9.0, -872, 13.2, -416.0);
    bx('awningYellow', 31.2, 0.28, 9.2, -872, 13.6, -416.0);
    for (var dp = -2; dp <= 2; dp++) bx('stDarkGray', 0.55, 13.0, 0.8, -872 + dp * 6.8, 6.5, -415.3);
    for (var dr = 0; dr < 2; dr++) bx('metal', 0.35, 11.2, 0.95, -872 - 3.4 + dr * 6.8, 5.6, -419.6);
    // R63：入口平台与广场齐平（旧的 4 级台阶朝外越走越高，反而把正门堵住了）
    bx('stoneWall', 36, 0.16, 8.8, -872, 0.08, -415.2);
    bx('stDarkGray', 23, 0.035, 0.42, -872, 0.175, -410.6);
    bx('gateWhite', 2.2, 1.1, 2.2, -857, 0.55, -409.0); bx('gateWhite', 2.2, 1.1, 2.2, -887, 0.55, -409.0);
    // 楼顶玻璃温室 + 四层垂直种植架
    gl.push(new THREE.BoxGeometry(92, 5.6, 30).translate(-872, abH + 3.8, -452));
    bx('metal', 96, 0.5, 34, -872, abH + 1.1, -452);
    bx('awningYellow', 94, 0.45, 0.5, -872, abH + 6.6, -436.8);
    for (var vr = 0; vr < 5; vr++) bx('hedge', 84, 1.2, 2.2, -872, abH + 1.9 + (vr % 3) * 0.2, -463 + vr * 5.2);
    // 主招牌
    addSignQuad(-872, 20.0, -419.2, 58, 4.6, 'S', '方岛黑盒 · 农业中心');
    addSignQuad(-872, 15.0, -419.2, 58, 2.4, 'S', '方岛一体化粮食产业基地 · 四层垂直农业');
    
    // R63：方岛黑盒前区景观 —— 前庭铺装、中央圆形喷泉广场、两侧绿地花园、冷链装卸位
    (function () {
      function truck(x, z, bodyKey) {
        bx(bodyKey, 2.5, 2.9, 6.4, x, 2.1, z); bx('gateWhite', 2.4, 1.9, 1.9, x, 2.0, z + 4.1);
        bx('stDarkGray', 2.42, 0.9, 0.08, x, 2.5, z + 5.06);
        wheel(x - 1.2, z - 2.0, 0.52, 0.52); wheel(x + 1.2, z - 2.0, 0.52, 0.52); wheel(x - 1.2, z + 3.2, 0.52, 0.52); wheel(x + 1.2, z + 3.2, 0.52, 0.52);
        XF.world.addBox(x, z + 1, 2.8, 9.5, -1, 3.6, 'agri_truck');
      }
      function hedgeRow(x, z, w, d) {
        bx('hedge', w, 0.68, d, x, 0.505, z);
        XF.world.addBox(x, z, w, d, 0, 0.88, 'hedge_heige');
      }
      function planterBox(cx, cz, w, d) {
        bx('stoneWall', w, 0.72, d, cx, 0.52, cz);
        bx('medianGreen', w - 0.4, 0.12, d - 0.4, cx, 0.92, cz);
        bx('hedge', w - 1.0, 0.5, d - 0.75, cx, 1.14, cz);
        [[-w / 2 + 0.55, -d / 2 + 0.26], [w / 2 - 0.55, -d / 2 + 0.26], [-w / 2 + 0.55, d / 2 - 0.26], [w / 2 - 0.55, d / 2 - 0.26]].forEach(function (q, qi) {
          bx(['flowerR', 'flowerY', 'flowerW', 'flowerP'][qi], 0.5, 0.3, 0.42, cx + q[0], 1.13, cz + q[1]);
        });
        XF.world.addBox(cx, cz, w, d, 0, 1.2, 'planter_heige');
      }
      function drop(x, y, z, r) {
        batch('fountainJet').push(new THREE.SphereGeometry(r, 8, 6).translate(x, y, z));
      }
      function floorRing(key, r0, r1, x, y, z, seg) {
        var g = new THREE.RingGeometry(r0, r1, seg || 40); g.rotateX(-Math.PI / 2); g.translate(x, y, z); batch(key).push(g);
      }

      // 1) 铺装：建筑前通长前庭 + 中央大广场（浅灰暖调铺装，中央轴线用灰石板分区）
      paveRect(-942, -802, -420, -402, 'promPave', 4.2, 0.16);
      paveRect(-908, -836, -402, -288, 'promPave', 4.2, 0.16);
      paveRect(-897, -847, -402, -292, 'plazaStone', 3.8, 0.174);
      var inlay = batch('stDarkGray');
      [-897.4, -846.6].forEach(function (ix) { inlay.push(new THREE.BoxGeometry(0.55, 0.025, 108).translate(ix, 0.186, -347)); });
      [-398, -382, -306, -294].forEach(function (iz) { inlay.push(new THREE.BoxGeometry(51.4, 0.025, 0.55).translate(-872, 0.1865, iz)); });

      // 2) 中央圆形喷泉广场
      var FX = -872, FZ = -352;
      batch('plazaStone').push(new THREE.CylinderGeometry(13.4, 13.6, 0.09, 48).translate(FX, 0.195, FZ));
      floorRing('stDarkGray', 15.6, 16.5, FX, 0.181, FZ, 48);
      floorRing('stDarkGray', 12.3, 13.0, FX, 0.252, FZ, 44);
      floorRing('fStone', 8.6, 9.4, FX, 0.252, FZ, 40);
      // 外池 + 浅色花岗岩压顶 + 池水
      batch('fStone').push(new THREE.CylinderGeometry(7.25, 7.55, 0.98, 44).translate(FX, 0.65, FZ));
      batch('stDarkGray').push(new THREE.CylinderGeometry(7.82, 7.92, 0.2, 44).translate(FX, 0.26, FZ));
      batch('gateWhite').push(new THREE.TorusGeometry(7.35, 0.3, 10, 48).rotateX(Math.PI / 2).translate(FX, 1.22, FZ));
      batch('pond').push(new THREE.CylinderGeometry(6.95, 6.95, 0.16, 40).translate(FX, 1.1, FZ));
      floorRing('fountainJet', 2.72, 3.16, FX, 1.185, FZ, 24);
      // 中央基座、两级水盘（总高约 8m，比例与 30m 主楼协调）
      batch('fStone').push(new THREE.CylinderGeometry(2.55, 2.85, 0.72, 28).translate(FX, 1.5, FZ));
      batch('fStone').push(new THREE.CylinderGeometry(1.0, 1.35, 1.18, 20).translate(FX, 2.35, FZ));
      batch('gateWhite').push(new THREE.CylinderGeometry(2.4, 0.9, 0.55, 28).translate(FX, 3.0, FZ));
      batch('gateWhite').push(new THREE.TorusGeometry(2.34, 0.12, 8, 32).rotateX(Math.PI / 2).translate(FX, 3.23, FZ));
      batch('fStone').push(new THREE.CylinderGeometry(2.16, 2.16, 0.1, 28).translate(FX, 3.2, FZ));
      batch('fStone').push(new THREE.CylinderGeometry(0.34, 0.55, 1.18, 16).translate(FX, 3.86, FZ));
      batch('gateWhite').push(new THREE.CylinderGeometry(1.35, 0.5, 0.42, 24).translate(FX, 4.6, FZ));
      batch('gateWhite').push(new THREE.TorusGeometry(1.3, 0.09, 8, 26).rotateX(Math.PI / 2).translate(FX, 4.77, FZ));
      floorRing('pond', 0.06, 1.16, FX, 4.74, FZ, 22);
      batch('fStone').push(new THREE.CylinderGeometry(0.16, 0.3, 0.85, 12).translate(FX, 5.2, FZ));
      // 中央水柱 + 顶部散开的水花
      batch('fountainJet').push(new THREE.CylinderGeometry(0.14, 0.42, 2.75, 14).translate(FX, 6.55, FZ));
      [[0, 8.05, 0, 0.24], [0.26, 7.92, 0.16, 0.16], [-0.28, 7.9, -0.12, 0.15], [0.09, 7.82, -0.27, 0.14], [-0.14, 7.86, 0.28, 0.13]].forEach(function (d) { drop(FX + d[0], d[1], FZ + d[2], d[3]); });
      // 8 道抛物线水弧（外池沿 → 中央上层水盘）
      for (var j = 0; j < 8; j++) {
        var ja = j * Math.PI / 4 + Math.PI / 8;
        for (var t = 0; t < 9; t++) {
          var tt = 0.1 + t * 0.1, rr = 6.55 - 2.8 * tt;
          var yy = 1.2 + 2.55 * Math.sin(Math.PI * tt * 0.92);
          drop(FX + Math.cos(ja) * rr, yy, FZ + Math.sin(ja) * rr, 0.075 + 0.04 * Math.sin(Math.PI * tt));
        }
      }
      // 上层水盘外沿 12 股细水柱
      for (var j2 = 0; j2 < 12; j2++) {
        var a2 = j2 * Math.PI / 6;
        batch('fountainJet').push(new THREE.CylinderGeometry(0.04, 0.075, 0.85, 6).translate(FX + Math.cos(a2) * 2.14, 3.72, FZ + Math.sin(a2) * 2.14));
      }
      XF.world.addCircle(FX, FZ, 7.95, -1, 1.4, 'fountain_heige');

      // 3) 两侧绿地花园（草坪 + 绿篱边框 + 花坛 + 乔木 + 横穿园路）
      lawnRect(-942, -908, -392, -352); lawnRect(-942, -908, -346, -290);
      lawnRect(-836, -802, -392, -352); lawnRect(-836, -802, -346, -290);
      paveRect(-942, -908, -352, -346, 'parkPath', 4, 0.17);
      paveRect(-836, -802, -352, -346, 'parkPath', 4, 0.17);
      // 绿篱：西/东花园的内外两侧 + 南侧收边
      hedgeRow(-909.4, -372, 0.8, 37.4); hedgeRow(-909.4, -323, 0.8, 43.4);
      hedgeRow(-940.6, -372, 0.8, 37.4); hedgeRow(-940.6, -323, 0.8, 43.4);
      hedgeRow(-834.6, -372, 0.8, 37.4); hedgeRow(-834.6, -323, 0.8, 43.4);
      hedgeRow(-803.4, -372, 0.8, 37.4); hedgeRow(-803.4, -323, 0.8, 43.4);
      hedgeRow(-924, -291.2, 18, 0.7); hedgeRow(-820, -291.2, 18, 0.7);
      var grng = U.rng(7623);
      [[-934, -384, 1.02], [-916, -381, 0.92], [-929, -359, 0.9], [-934, -334, 0.96], [-916, -326, 1.0], [-929, -308, 0.9],
       [-810, -384, 1.02], [-828, -381, 0.92], [-815, -359, 0.9], [-810, -334, 0.96], [-828, -326, 1.0], [-815, -308, 0.9]].forEach(function (tr) { P.addTree(tr[0], tr[1], tr[2]); });
      P.addTree(-940, -486, 0.95); P.addTree(-802, -486, 0.95);
      flowerBed(-921, -369, 9.2, 3.0, grng, 0); flowerBed(-921, -319, 9.6, 3.2, grng, 0);
      flowerBed(-823, -369, 9.2, 3.0, grng, 0); flowerBed(-823, -319, 9.6, 3.2, grng, 0);

      // 4) 冷链装卸位：两辆冷链卡车停在两端专用泊位，正门中轴完全留空
      paveRect(-942, -906, -402, -392, 'alley', 3.0, 0.168);
      paveRect(-838, -802, -402, -392, 'alley', 3.0, 0.168);
      truck(-928, -397.6, 'gateWhite'); truck(-816, -397.6, 'roofStuff');
      bx('lineYellow', 31, 0.02, 0.16, -924, 0.185, -402.2);
      bx('lineYellow', 31, 0.02, 0.16, -820, 0.185, -402.2);

      // 5) 入口两侧花箱、旗杆、广场园灯、长椅、垃圾桶
      planterBox(-897.5, -405.6, 3.4, 1.5); planterBox(-846.5, -405.6, 3.4, 1.5);
      [[-902, -397, 'awningBlue', 1], [-842, -397, 'awningYellow', -1]].forEach(function (fl) {
        batch('metal').push(new THREE.CylinderGeometry(0.1, 0.14, 8.8, 8).translate(fl[0], 4.56, fl[1]));
        bx(fl[2], 2.1, 1.25, 0.08, fl[0] + fl[3] * 1.08, 8.35, fl[1]);
        XF.world.addCircle(fl[0], fl[1], 0.28, 0, 1.5, 'flagpole_heige');
      });
      [[-905, -396], [-839, -396], [-905, -349], [-839, -349], [-905, -294], [-839, -294], [-890, -388], [-854, -388], [-890, -316], [-854, -316]].forEach(function (lp) { P.addLamp(lp[0], lp[1], 0); });
      P.addBench(-896, -369, Math.PI / 2); P.addBench(-848, -369, -Math.PI / 2);
      P.addBench(-896, -335, Math.PI / 2); P.addBench(-848, -335, -Math.PI / 2);
      P.addBench(-872, -331, Math.PI); P.addBench(-872, -374, 0);
      P.addBench(-904, -371, Math.PI / 2); P.addBench(-840, -371, -Math.PI / 2);
      P.addBench(-904, -326, Math.PI / 2); P.addBench(-840, -326, -Math.PI / 2);
      P.addBin(-899, -368); P.addBin(-845, -368); P.addBin(-870, -329); P.addBin(-899, -326); P.addBin(-845, -326);

      // 6) 南入口导视（面向来车/行人）
      addSignQuad(-893, 2.35, -295.0, 7.0, 1.0, 'S', '方岛黑盒 · 农业中心  ← 正门');
      bx('stDarkGray', 0.16, 1.9, 0.16, -896.2, 0.95, -295.2); bx('stDarkGray', 0.16, 1.9, 0.16, -889.8, 0.95, -295.2);
    })();
    C.addLandmark({ id: 'agri_center', x: -872, z: -448, door: [-872, -420.2] });

    // ---------- 2) 方岛中心图书馆（市中心东侧）----------
    C.exclRect(376, 456, -112, -21);
    paveRect(374, 458, -108, -24, 'promPave', 3.8, 0.16);
    var LB = C.addBuilding({ x: 415, z: -86, w: 64, d: 38, h: 16, style: 'office', tone: 0, door: true, noCap: true });
    var lbH = 25.5;
    // R59：完全自主建模外壳——先把模板楼整体包成“石头基座 + 通高玻璃阅览厅 + 白色书脊”，不再露模板立面
    bx('stoneWall', 67, 6.0, 41, 415, 3.0, -86);
    bx('gateWhite', 65, 19.5, 40, 415, 15.6, -86);
    gl.push(new THREE.BoxGeometry(60.5, 17.5, 0.7).translate(415, 15.2, -65.7));
    for (var mm = -9; mm <= 9; mm++) bx('gateWhite', 0.24, 17.5, 0.9, 415 + mm * 3.15, 15.2, -65.2);
    for (var mh = 0; mh < 4; mh++) bx('gateWhite', 60.5, 0.22, 0.9, 415, 8.2 + mh * 4.4, -65.2);
    bx('gateWhite', 68, 1.3, 43, 415, 26.0, -86);
    bx('awningBlue', 68.4, 0.45, 43.4, 415, 25.3, -86);
    // 通长玻璃幕墙 + 白色竖向书脊立柱 + 层层挑檐（叠在新外壳前）
    gl.push(new THREE.BoxGeometry(34, lbH - 11, 0.5).translate(415, lbH / 2 - 1.2, -65.0));
    for (var lc = -4; lc <= 4; lc++) bx('gateWhite', 1.3, lbH - 1, 1.6, 415 + lc * 6.6, lbH / 2 - 0.4, -64.5);
    [8.0, 12.2, 16.4].forEach(function (ly) { bx('gateWhite', 66, 0.5, 3.0, 415, ly, -64.2); });
    // 正门：22m 宽落地玻璃 + 深蓝雨棚 + 台阶
    gl.push(new THREE.BoxGeometry(22, 8.8, 0.7).translate(415, 4.8, -63.9));
    for (var ld = -2; ld <= 2; ld++) bx('stDarkGray', 0.35, 8.8, 0.9, 415 + ld * 5.2, 4.8, -63.6);
    bx('awningBlue', 26, 0.65, 7.2, 415, 9.9, -61.0);
    bx('gateWhite', 26.2, 0.24, 7.4, 415, 10.28, -61.0);
    // 屋顶“翻开的书”造型（抬到新外壳顶）
    bx('gateWhite', 16, 0.9, 10, 405.5, 29.2, -86); bx('gateWhite', 16, 0.9, 10, 424.5, 29.2, -86);
    bx('gateWhite', 0.9, 4.4, 10, 415, 28.0, -86);
    bx('awningBlue', 9, 0.4, 7, 415, 27.2, -86);
    addSignQuad(415, 23.2, -64.2, 36, 2.6, 'S', '方岛中心图书馆');
    addSignQuad(415, 20.4, -64.2, 30, 1.25, 'S', '阅读 · 科普 · 自习 · 数字资源');
    // 门前台阶、书本雕塑、长椅
    for (var ls = 0; ls < 4; ls++) stone.push(new THREE.BoxGeometry(30, 0.28, 2.2).translate(415, 0.14 + ls * 0.26, -61 + ls * 1.4));
    bx('awningBlue', 3.4, 0.5, 2.4, 392, 1.9, -58.5); bx('gateWhite', 3.2, 0.42, 2.2, 392.1, 2.35, -58.6);
    bx('awningRed', 2.8, 0.4, 2.0, 392.2, 2.78, -58.7);
    P.addBench(436, -58, Math.PI); P.addBench(444, -58, Math.PI); P.addTree(386, -98, 0.95); P.addTree(444, -98, 0.95);
    P.addLamp(382, -56, 0); P.addLamp(448, -56, 0); P.addBin(430, -57);
    addSignQuad(453, 2.0, -66, 4.8, 0.8, 'S', '中心图书馆站 →');
    C.addLandmark({ id: 'library', x: 415, z: -84, door: [415, -64.4] });

    // ---------- 3) 方岛青少年创新中心（学城大道西侧）----------
    C.exclRect(340, 438, -386, -240);
    paveRect(334, 444, -382, -244, 'promPave', 4.0, 0.16);
    var IB = C.addBuilding({ x: 388, z: -360, w: 80, d: 42, h: 17, style: 'school', tone: 0, door: true, noCap: true });
    var ibH = 25.0;
    // R59：自主建模外壳——蓝色玻璃科技楼包住模板，白色折线檐口
    bx('gateWhite', 81, 24.5, 43, 388, 12.25, -360);
    gl.push(new THREE.BoxGeometry(73, 20.5, 0.7).translate(388, 12.2, -338.2));
    for (var im = -7; im <= 7; im++) bx('gateWhite', 0.28, 20.5, 0.9, 388 + im * 4.9, 12.2, -337.7);
    for (var ih = 0; ih < 4; ih++) bx('awningBlue', 73, 0.36, 0.9, 388, 4.4 + ih * 5.1, -337.6);
    bx('gateWhite', 83, 1.4, 45, 388, 25.1, -360);
    bx('awningBlue', 83.4, 0.5, 45.4, 388, 24.3, -360);
    // 正门：24m 宽玻璃门厅 + 蓝色雨棚
    gl.push(new THREE.BoxGeometry(24, 9.5, 0.8).translate(388, 5.0, -337.1));
    for (var idr = -2; idr <= 2; idr++) bx('awningBlue', 0.55, 9.5, 1.0, 388 + idr * 6, 5.0, -336.7);
    bx('awningBlue', 28, 0.7, 8, 388, 10.5, -334.2);
    bx('gateWhite', 28.2, 0.3, 8.2, 388, 10.96, -334.2);
    // 通高蓝色立柱 + 顶檐
    gl.push(new THREE.BoxGeometry(64, 6.0, 0.5).translate(388, 5.2, -336.4));
    for (var ic = -3; ic <= 3; ic++) bx('awningBlue', 1.6, 10.5, 1.6, 388 + ic * 10, 5.25, -335.6);
    bx('awningBlue', 82, 0.85, 0.7, 388, 22.2, -337.1);
    bx('gateWhite', 82, 0.55, 2.6, 388, 21.3, -336.6);
    // 屋顶半球天文台 + 小天线
    var domeG = new THREE.SphereGeometry(8.5, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    domeG.translate(388, ibH + 1.0, -360); batch('gateWhite').push(domeG);
    var slit = new THREE.CylinderGeometry(8.65, 8.65, 1.1, 18, 1, true, 0, 0.7); slit.rotateY(0.4); slit.translate(388, ibH + 6.2, -360); dkg.push(slit);
    bx('metal', 0.28, 11, 0.28, 414, ibH + 5.8, -370); bx('awningRed', 1.0, 1.0, 1.0, 414, ibH + 11.5, -370);
    addSignQuad(388, 17.8, -336.8, 48, 3.4, 'S', '方岛青少年创新中心');
    addSignQuad(388, 14.6, -336.8, 42, 1.5, 'S', '未来之光 · 发明创造展 · 青少年科普');
    // 广场 KOS 小火箭模型 + 发射架 + 长椅
    var rk = new THREE.CylinderGeometry(1.5, 1.9, 10, 14); rk.translate(358, 6.6, -332); wh.push(rk);
    var rc = new THREE.ConeGeometry(1.6, 4.2, 14); rc.translate(358, 13.8, -332); red.push(rc);
    [-1, 1].forEach(function (sd) { var fin = new THREE.BoxGeometry(0.3, 3.2, 2.2); fin.translate(358 + sd * 1.9, 3.0, -332); blue.push(fin); });
    bx('stDarkGray', 2.6, 1.2, 2.6, 358, 0.6, -332);
    addSignQuad(358, 2.4, -329.4, 4.6, 0.9, 'S', 'KOS 火箭模型');
    P.addTree(352, -374, 0.9); P.addTree(424, -374, 0.9); P.addBench(408, -330, Math.PI); P.addLamp(348, -328, 0); P.addLamp(428, -328, 0);
    C.addLandmark({ id: 'youth_innovation', x: 388, z: -358, door: [388, -336.4] });

    // ---------- 4) 全息生态互动馆（城东社区北侧）----------
    C.exclRect(1000, 1106, 424, 588);
    paveRect(996, 1110, 430, 584, 'promPave', 4.0, 0.16);
    var EB = C.addBuilding({ x: 1052, z: 452, w: 100, d: 46, h: 16, style: 'shop', tone: 2, door: true, noCap: true });
    var ebH = 23.5;
    // R59：自主建模外壳——白色生态方舟体型 + 正面圆形全息主厅（包住模板楼）
    bx('gateWhite', 101, 23, 47, 1052, 11.5, 452);
    bx('stoneWall', 102, 3.2, 48, 1052, 1.6, 452);
    gl.push(new THREE.BoxGeometry(90, 14, 0.7).translate(1052, 11.5, 428.0));
    for (var em = -6; em <= 6; em++) bx('gateWhite', 1.0, 23.4, 2.0, 1052 + em * 7.7, 11.7, 427.6);
    bx('awningGreen', 30, 8.4, 0.8, 1018, 6.3, 427.2); bx('awningBlue', 30, 8.4, 0.8, 1086, 6.3, 427.2);
    // 正门：圆形主厅前的玻璃闸口 + 绿色雨棚
    gl.push(new THREE.BoxGeometry(20, 9.5, 0.8).translate(1052, 4.9, 427.0));
    for (var ed = -1; ed <= 1; ed++) bx('stDarkGray', 0.45, 9.5, 0.9, 1052 + ed * 6.2, 4.9, 426.6);
    bx('awningGreen', 25, 0.7, 7.4, 1052, 10.4, 423.6);
    bx('gateWhite', 25.2, 0.28, 7.6, 1052, 10.86, 423.6);
    // 圆形主厅 + 环形全息光带 + 半球玻璃穹顶
    var hall = new THREE.CylinderGeometry(26, 26, ebH + 2, 30); hall.translate(1052, (ebH + 2) / 2, 452); wh.push(hall);
    var hdome = new THREE.SphereGeometry(25.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); hdome.translate(1052, ebH + 2, 452); gl.push(hdome);
    var tr = new THREE.TorusGeometry(27.4, 0.55, 8, 40); tr.rotateX(Math.PI / 2); tr.translate(1052, ebH * 0.55, 452); blue.push(tr);
    var tr2 = new THREE.TorusGeometry(27.4, 0.42, 8, 40); tr2.rotateX(Math.PI / 2); tr2.translate(1052, ebH * 0.9, 452); blue.push(tr2);
    // 门口两翼（生态雨林 / 海洋剖面橱窗）
    bx('gateWhite', 24, ebH - 2, 40, 1016, (ebH - 2) / 2, 452); bx('gateWhite', 24, ebH - 2, 40, 1088, (ebH - 2) / 2, 452);
    bx('awningGreen', 24, 9, 0.5, 1016, 7, 431.7); bx('awningBlue', 24, 9, 0.5, 1088, 7, 431.7);
    bx('awningYellow', 22, 2.0, 4.0, 1052, 8.4, 432.5);
    addSignQuad(1052, ebH + 8.5, 437, 42, 3.4, 'S', '全息生态互动馆');
    addSignQuad(1052, 7.4, 430.3, 28, 1.2, 'S', '方岛生态恢复区 · 沉浸式科普');
    P.addTree(1002, 438, 0.9); P.addTree(1102, 438, 0.9); P.addTree(1004, 486, 0.9); P.addTree(1100, 486, 0.9);
    P.addBench(1028, 486, 0); P.addBench(1076, 486, 0); P.addLamp(1008, 490, 0); P.addLamp(1096, 490, 0);
    C.addLandmark({ id: 'eco_hall', x: 1052, z: 450, door: [1052, 432] });
  }

  function buildParks() {
    // ================= 社区公园（-900..-670, 400..580）=================
    var x0 = -900, x1 = -670, z0 = 400, z1 = 580;
    C.exclRect(x0, x1, z0, z1);
    var rp = U.rng(431);
    paveRect(x0, x1, z0, z1, 'promPave', 6, 0.14);
    // 四块草坪
    lawnRect(x0 + 6, -812, z0 + 6, 480);
    lawnRect(x0 + 6, -812, 502, z1 - 6);
    lawnRect(-758, x1 - 6, z0 + 6, 480);
    lawnRect(-758, x1 - 6, 502, z1 - 6);
    // 十字主路 + 圆形广场
    paveRect(x0 + 2, x1 - 2, 484, 496, 'parkPath', 0, 0.175);
    paveRect(-791, -779, z0 + 2, z1 - 2, 'parkPath', 0, 0.176);
    var cgPk = new THREE.CircleGeometry(15, 28); (function () { var u0 = cgPk.attributes.uv; for (var ui = 0; ui < u0.count; ui++) u0.setXY(ui, u0.getX(ui) * 30 / 5, u0.getY(ui) * 30 / 5); })(); batch('parkPath').push(cgPk.rotateX(-Math.PI / 2).translate(-785, 0.25, 490));
    batch('plazaStone').push(new THREE.CircleGeometry(7.5, 24).rotateX(-Math.PI / 2).translate(-785, 0.24, 490));
    // 中心花坛喷泉小景
    batch('stoneWall').push(new THREE.CylinderGeometry(2.6, 2.8, 0.9, 16).translate(-785, 0.6, 490));
    batch('pond').push(new THREE.CylinderGeometry(2.1, 2.1, 0.92, 16).translate(-785, 0.62, 490));
    // 池塘 + 石沿
    batch('stoneWall').push(new THREE.TorusGeometry(8.8, 0.55, 6, 26).rotateX(Math.PI / 2).translate(-845, 0.3, 535));
    batch('pond').push(new THREE.CircleGeometry(8.6, 26).rotateX(-Math.PI / 2).translate(-845, 0.22, 535));
    // 凉亭（在广场东北，铺装台基）
    batch('plazaStone').push(new THREE.CylinderGeometry(5.2, 5.5, 0.3, 10).translate(-785, 0.3, 522));
    for (var pp = 0; pp < 6; pp++) { var ang = pp * Math.PI / 3; batch('wood').push(new THREE.CylinderGeometry(0.16, 0.16, 3.0, 6).translate(-785 + Math.cos(ang) * 3.6, 1.85, 522 + Math.sin(ang) * 3.6)); }
    batch('wood').push(new THREE.CylinderGeometry(4.4, 4.4, 0.18, 10).translate(-785, 3.4, 522));
    batch('roofRed').push(new THREE.ConeGeometry(5.2, 2.1, 10).translate(-785, 4.55, 522));
    batch('roofRed').push(new THREE.SphereGeometry(0.4, 8, 6).translate(-785, 5.75, 522));
    XF.world.addCircle(-785, 522, 4.4, -1, 3.4, 'pavilion');
    // 儿童游乐角（西南草坪边）
    paveRect(-895, -858, 500, 545, 'sand', 0, 0.17);
    batch('metal').push(new THREE.BoxGeometry(4.6, 0.12, 0.12).translate(-876, 3.1, 512));
    batch('metal').push(new THREE.BoxGeometry(0.12, 3.1, 0.12).translate(-878.3, 1.55, 512)); batch('metal').push(new THREE.BoxGeometry(0.12, 3.1, 0.12).translate(-873.7, 1.55, 512));
    batch('wood').push(new THREE.BoxGeometry(1.1, 0.08, 0.45).translate(-876, 0.62, 512));
    // 滑梯组合（红顶小塔 + 滑道）
    batch('awningRed').push(new THREE.BoxGeometry(2.2, 2.2, 2.2).translate(-888, 1.25, 530));
    batch('awningYellow').push(new THREE.BoxGeometry(2.6, 0.24, 2.6).translate(-888, 2.5, 530));
    var slide = new THREE.BoxGeometry(1.0, 0.14, 4.6); slide.rotateX(0.55); slide.translate(-884.2, 1.35, 533.6); batch('awningGreen').push(slide);
    XF.world.addBox(-888, 530, 2.4, 2.4, -1, 2.6, 'slide');
    // ================= R51-R52：社区健身区（东北草坪临主路，亮蓝器材 + 蓝黄跷跷板）=================
    (function () {
      var blue = batch('fitBlue'), yellow = batch('fitYellow');
      // 蓝色塑胶地垫 + 白色边线（紧挨主路北侧绿篱，从主路一眼看见）
      batch('fitMat').push(new THREE.BoxGeometry(52, 0.06, 42).translate(-726, 0.2, 459));
      batch('lineWhite').push(new THREE.BoxGeometry(48, 0.02, 0.24).translate(-726, 0.24, 438.2));
      batch('lineWhite').push(new THREE.BoxGeometry(48, 0.02, 0.24).translate(-726, 0.24, 479.4));
      batch('lineWhite').push(new THREE.BoxGeometry(0.24, 0.02, 41).translate(-749.6, 0.24, 459));
      batch('lineWhite').push(new THREE.BoxGeometry(0.24, 0.02, 41).translate(-702.4, 0.24, 459));
      function post(x, z, h, r) { blue.push(new THREE.CylinderGeometry(r || 0.09, r || 0.09, h, 10).translate(x, 0.2 + h / 2, z)); }
      function barX(x1, x2, y, z, r) { var g = new THREE.CylinderGeometry(r || 0.055, r || 0.055, x2 - x1, 10); g.rotateZ(Math.PI / 2); g.translate((x1 + x2) / 2, y, z); blue.push(g); }
      function barZ(x, z1, z2, y, r) { var g = new THREE.CylinderGeometry(r || 0.055, r || 0.055, z2 - z1, 10); g.rotateX(Math.PI / 2); g.translate(x, y, (z1 + z2) / 2); blue.push(g); }
      // 1) 蓝色单杠（高低杠）
      post(-745.4, 448, 2.75, 0.1); post(-742.6, 448, 2.75, 0.1);
      barX(-745.4, -742.6, 2.98, 448, 0.065); barX(-745.4, -742.6, 2.2, 448, 0.055);
      XF.world.addBox(-744, 448, 3.2, 0.9, -1, 3.1, 'fitness');
      // 2) 蓝色太空漫步机 ×2
      [[-731, 444.5], [-731, 451.2]].forEach(function (p) {
        post(p[0], p[1] + 0.42, 1.65, 0.095);
        barX(p[0] - 0.46, p[0] + 0.46, 1.9, p[1] + 0.42, 0.06);
        [-1, 1].forEach(function (sd) {
          var leg = new THREE.BoxGeometry(0.14, 0.12, 1.32); leg.rotateX(0.5); leg.translate(p[0] + sd * 0.24, 0.88, p[1] - 0.06); blue.push(leg);
          var arm = new THREE.BoxGeometry(0.1, 1.25, 0.1); arm.rotateX(-0.15); arm.translate(p[0] + sd * 0.44, 1.16, p[1] + 0.1); blue.push(arm);
          blue.push(new THREE.BoxGeometry(0.4, 0.08, 0.56).translate(p[0] + sd * 0.24, 0.4, p[1] - 0.54));
        });
        XF.world.addBox(p[0], p[1], 1.6, 1.8, -1, 2.0, 'fitness');
      });
      // 3) 蓝黄跷跷板
      post(-717, 454, 0.82, 0.17);
      var beam = new THREE.BoxGeometry(4.1, 0.17, 0.38); beam.rotateZ(0.17); beam.translate(-717, 1.1, 454); blue.push(beam);
      [-1, 1].forEach(function (sd) {
        var seat = new THREE.BoxGeometry(0.55, 0.11, 0.5); seat.translate(-717 + sd * 1.72, 1.1 + sd * 0.3 + 0.12, 454); yellow.push(seat);
        post(-717 + sd * 1.42, 454, 0.12, 0.055);
        var grip = new THREE.BoxGeometry(0.075, 0.7, 0.075); grip.translate(-717 + sd * 1.44, 1.38 + sd * 0.3, 454 - 0.17); blue.push(grip);
        var grip2 = new THREE.BoxGeometry(0.5, 0.075, 0.075); grip2.translate(-717 + sd * 1.44, 1.72 + sd * 0.3, 454 - 0.17); blue.push(grip2);
      });
      XF.world.addBox(-717, 454, 4.3, 0.95, -1, 1.7, 'fitness');
      // 4) 蓝色三人扭腰器
      post(-704, 452, 1.6, 0.1);
      [[-0.52, 0], [0.52, 0], [0, -0.52]].forEach(function (d) {
        blue.push(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 14).translate(-704 + d[0], 0.45, 452 + d[1]));
        barX(-704 + d[0] - 0.14, -704 + d[0] + 0.14, 0.26, 452 + d[1], 0.04);
      });
      var ring = new THREE.TorusGeometry(0.4, 0.055, 8, 18); ring.translate(-704, 1.62, 452.14); blue.push(ring);
      XF.world.addBox(-704, 452, 2.7, 2.7, -1, 1.9, 'fitness');
      // 5) 蓝色双杠
      [-0.48, 0.48].forEach(function (dx) {
        post(-741 + dx, 468.4, 1.45, 0.09); post(-741 + dx, 471.8, 1.45, 0.09);
        barZ(-741 + dx, 468.1, 472.1, 1.68, 0.065);
      });
      XF.world.addBox(-741, 470, 1.7, 4.0, -1, 1.8, 'fitness');
      // 6) 蓝色仰卧起坐板
      var board = new THREE.BoxGeometry(0.82, 0.12, 2.15); board.rotateX(-0.42); board.translate(-703.5, 0.68, 470.2); blue.push(board);
      post(-703.5, 471.2, 0.62, 0.075); post(-703.5, 469.2, 0.34, 0.075);
      barX(-703.92, -703.92 + 0.84, 0.86, 471.35, 0.05);
      XF.world.addBox(-703.5, 470.2, 1.05, 2.35, -1, 1.0, 'fitness');
      // 7) 健身区指示牌（面向主路）+ 休息长椅
      post(-729.4, 477.2, 2.2, 0.07); post(-721.4, 477.2, 2.2, 0.07);
      addSignQuad(-725.4, 2.5, 477.38, 7.4, 1.08, 'S', '社区健身区 · 科学锻炼');
      XF.world.addBox(-725.4, 477.2, 8.2, 0.6, -1, 2.8, 'fit_sign');
      P.addBench(-760, 458, -Math.PI / 2); P.addBench(-692, 458, Math.PI / 2);
      P.addBin(-760, 464);
      P.addLamp(-752, 436, 0);
    })();
    // 长椅 / 垃圾桶 / 路灯 / 花坛 / 树
    P.addBench(-770, 470, Math.PI); P.addBench(-800, 470, Math.PI); P.addBench(-830, 500, -Math.PI / 2); P.addBench(-760, 540, Math.PI / 2);
    P.addBench(-828, 486, Math.PI / 2); P.addBench(-742, 496, Math.PI / 2); P.addBench(-785, 452, 0); P.addBench(-785, 570, Math.PI);
    P.addBin(-780, 474); P.addBin(-808, 502); P.addBin(-760, 550); P.addBin(-800, 458);
    [[-860, 476], [-710, 476], [-860, 508], [-716, 520], [-828, 466], [-742, 470], [-736, 552], [-820, 556]].forEach(function (q) { P.addLamp(q[0], q[1], 0); });
    flowerBed(-838, 484, 9, 2.2, rp, 0); flowerBed(-732, 484, 9, 2.2, rp, 0); flowerBed(-826, 546, 10, 2.4, rp, 0);
    flowerBed(-716, 560, 3, 12, rp, 0); flowerBed(-852, 414, 12, 2.6, rp, 0);
    for (var ti = 0; ti < 46; ti++) {
      var tx = x0 + 7 + rp() * (x1 - x0 - 14), tz = z0 + 7 + rp() * (z1 - z0 - 14);
      if (Math.abs(tz - 490) < 5.2 || Math.abs(tx + 785) < 5.2 || Math.hypot(tx + 845, tz - 535) < 11.5 || Math.hypot(tx + 785, tz - 522) < 8 || Math.hypot(tx + 785, tz - 490) < 17) continue;
      if (tx > -896 && tx < -856 && tz > 498 && tz < 548) continue;
      if (tx > -758 && tx < -696 && tz > 430 && tz < 483) continue;
      if (Math.abs(tx + 838) < 5 && Math.abs(tz - 484) < 2 || Math.abs(tx + 732) < 5 && Math.abs(tz - 484) < 2 || Math.abs(tx + 826) < 5.5 && Math.abs(tz - 546) < 2.2 || Math.abs(tx + 852) < 6.5 && Math.abs(tz - 414) < 2) continue;
      P.addTree(tx, tz, 0.95 + rp() * 0.5);
    }
    // —— 社区公园升级：绿篱、木花架廊、成片花境与树丛 ——
    [[-808, -797], [-773, -763], [-748, -692]].forEach(function (sg) {
      [481.0, 501.0].forEach(function (hz) {
        batch('hedge').push(new THREE.BoxGeometry(sg[1] - sg[0], 0.85, 0.9).translate((sg[0] + sg[1]) / 2, 0.6, hz));
      });
    });
    batch('hedge').push(new THREE.BoxGeometry(0.9, 0.8, 18).translate(-808.5, 0.58, 514));
    batch('hedge').push(new THREE.BoxGeometry(0.9, 0.8, 18).translate(-761.5, 0.58, 514));
    // 木花架廊（跨在南北主路上，z 504..536）
    for (var pgz = 504; pgz <= 536; pgz += 8) {
      batch('wood').push(new THREE.CylinderGeometry(0.14, 0.16, 3.3, 6).translate(-795.5, 1.8, pgz));
      batch('wood').push(new THREE.CylinderGeometry(0.14, 0.16, 3.3, 6).translate(-774.5, 1.8, pgz));
      batch('wood').push(new THREE.BoxGeometry(22, 0.18, 0.2).translate(-785, 3.48, pgz));
    }
    batch('wood').push(new THREE.BoxGeometry(0.2, 0.22, 33).translate(-795.5, 3.42, 520));
    batch('wood').push(new THREE.BoxGeometry(0.2, 0.22, 33).translate(-774.5, 3.42, 520));
    for (var pg2 = 0; pg2 < 16; pg2++) batch('wood').push(new THREE.BoxGeometry(22, 0.1, 0.16).translate(-785, 3.64, 504.5 + pg2 * 2.05));
    for (var pg3 = 0; pg3 < 6; pg3++) {
      batch('flowerP').push(new THREE.IcosahedronGeometry(0.5, 0).translate(-794.6 - (pg3 % 2) * 0.5, 3.9, 507 + pg3 * 5.2));
      batch('flowerW').push(new THREE.IcosahedronGeometry(0.44, 0).translate(-775.4 + (pg3 % 2) * 0.5, 3.88, 509.6 + pg3 * 5.2));
    }
    // 花境带：沿东西主路两侧
    flowerBed(-870, 484.6, 16, 1.6, rp, 0); flowerBed(-690, 484.6, 16, 1.6, rp, 0);
    flowerBed(-866, 501.4, 14, 1.6, rp, 0); flowerBed(-694, 501.4, 14, 1.6, rp, 0);
    // 树丛（3~4 棵一丛，加厚公园林荫）
    var clumps = [[-868, 440], [-830, 432], [-700, 436], [-688, 470], [-700, 534], [-716, 546], [-862, 560], [-836, 566], [-804, 556], [-764, 556], [-690, 560], [-722, 420]];
    clumps.forEach(function (cl) {
      for (var ct = 0; ct < 4; ct++) {
        var tx2 = cl[0] + (rp() - 0.5) * 11, tz2 = cl[1] + (rp() - 0.5) * 9;
        if (Math.abs(tz2 - 490) < 5.5 || Math.abs(tx2 + 785) < 5.5 || Math.hypot(tx2 + 845, tz2 - 535) < 11.5 || Math.hypot(tx2 + 785, tz2 - 522) < 8.5 || Math.hypot(tx2 + 785, tz2 - 490) < 16.5) continue;
        if (tx2 > -898 && tx2 < -854 && tz2 > 497 && tz2 < 548) continue;
        if (tx2 > -758 && tx2 < -696 && tz2 > 430 && tz2 < 483) continue;
        P.addTree(tx2, tz2, 1.15 + rp() * 0.6);
      }
    });
    // 考据：小方趣生活1 第16/48章 社区公园旧货市集 —— 三角旗串、分类立牌、长桌陈列（书摊/童趣角/绿植角）
    (function () {
      var wd = batch('wood'), mt = batch('metal'), cv = batch('parkCars');
      var flagCols = ['flowerR', 'flowerY', 'flowerP', 'flowerW', 'flowerR', 'flowerY'];
      // 三角旗串：凉亭两侧立柱之间拉绳，小三角片交替
      var fx0 = -785, fz0 = 522;
      for (var fl = 0; fl < 8; fl++) {
        var fxx = fx0 - 3.4 + fl * 0.97;
        var tri = new THREE.BufferGeometry();
        tri.setAttribute('position', new THREE.Float32BufferAttribute([fxx, 3.1, fz0, fxx + 0.45, 3.1, fz0, fxx + 0.22, 2.55, fz0], 3));
        tri.computeVertexNormals();
        batch(flagCols[fl % flagCols.length]).push(tri);
      }
      // 分类立牌（游乐角旁）
      var px2 = -852, pz2 = 470;
      mt.push(new THREE.BoxGeometry(0.14, 1.5, 0.14).translate(px2, 0.75, pz2));
      var ptex = M.textTexture('垃圾分类 · 回收', { w: 512, h: 160, bg: '#eef4f0', fg: '#2b5a42', size: 38 });
      var ppl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.56), new THREE.MeshBasicMaterial({ map: ptex, toneMapped: false }));
      ppl.position.set(px2, 1.6, pz2); _SC.add(ppl);
      // 长桌陈列：书摊 / 童趣角 / 绿植角（三张长桌 + 分类陈列小件）
      [[-742, 472, '书摊'], [-720, 472, '童趣角'], [-742, 556, '绿植角']].forEach(function (tb) {
        var tx3 = tb[0], tz3 = tb[1];
        wd.push(new THREE.BoxGeometry(2.6, 0.1, 1.2).translate(tx3, 0.72, tz3));
        [[-1.0, -0.3], [1.0, 0.3]].forEach(function (lg3) {
          wd.push(new THREE.BoxGeometry(0.08, 0.7, 0.08).translate(tx3 + lg3[0], 0.36, tz3 + lg3[1]));
        });
        if (tb[2] === '书摊') {
          for (var bk = 0; bk < 6; bk++) cv.push(colorBox(0.16, 0.3, 0.22, tx3 - 0.9 + bk * 0.36, 0.95, tz3, [[0.86, 0.36, 0.32], [0.32, 0.56, 0.74], [0.42, 0.66, 0.46]][bk % 3]));
        } else if (tb[2] === '童趣角') {
          cv.push(colorBox(0.5, 0.4, 0.5, tx3 - 0.5, 0.95, tz3, [0.95, 0.72, 0.3]));
          cv.push(colorBox(0.4, 0.3, 0.4, tx3 + 0.5, 0.9, tz3 + 0.2, [0.35, 0.62, 0.86]));
        } else {
          for (var pt2 = 0; pt2 < 3; pt2++) {
            batch('hedge').push(new THREE.CylinderGeometry(0.2, 0.26, 0.4, 8).translate(tx3 - 0.7 + pt2 * 0.7, 0.9, tz3));
          }
        }
      });
    })();
    C.parks.push({ id: 'community_park', x0: x0, x1: x1, z0: z0, z1: z1 });

    // ================= 海滨公园（-260..300, 1096..1306）=================
    var bx0 = -260, bx1 = 300, bz0 = 1096, bz1 = 1306;
    C.exclRect(bx0, bx1, bz0, bz1);
    var rs = U.rng(533);
    // 草坪打底（原来是一整块 560×210m 浅色铺装，俯视像一块巨大灰板）
    lawnRect(bx0 + 4, bx1 - 4, bz0 + 5, bz1 - 6);

    // —— 西段：林荫野餐草坪（-260..-140）——
    lawnRect(-254, -196, 1110, 1218); lawnRect(-190, -144, 1108, 1150);
    lawnRect(-144, -96, 1140, 1218);
    // —— 中段草坪：美食节广场两侧绿地 ——
    lawnRect(-90, -52, 1108, 1170);
    lawnRect(92, 160, 1108, 1138); lawnRect(92, 118, 1138, 1218);
    lawnRect(160, 178, 1108, 1218);
    // —— 东段：海滨草坪 ——
    lawnRect(186, 252, 1108, 1176); lawnRect(258, 294, 1108, 1196);
    // 沙滩不再铺大块矩形沙板：贴水线的一圈交给地形自带的沙带，避免出现方方正正的沙块
    // 木栈道：沿防波堤上方 + 东段沙滩观景平台
    paveRect(186, 300, 1226, 1238, 'boardwalk', 4, 0.178);
    paveRect(196, 264, 1238, 1262, 'boardwalk', 4, 0.176);
    paveRect(-130, -30, 1226, 1238, 'boardwalk', 4, 0.178);
    // 主步道：横贯东西（z=1225，宽 6）
    paveRect(bx0 + 2, bx1 - 2, 1222, 1228, 'parkPath', 0, 0.182);
    // 南北入口步道（x=20）+ 各次入口
    paveRect(15, 25, bz0 + 2, 1222, 'parkPath', 0, 0.181);
    paveRect(-196, -184, bz0 + 2, 1222, 'parkPath', 0, 0.18);
    paveRect(222, 234, 1120, 1228, 'parkPath', 0, 0.18);

    // —— 中心：美食节广场（x -50..92, z 1150..1216）——
    paveRect(-50, 92, 1150, 1216, 'courtPave', 8, 0.186);
    // 广场水景拼花（广场西侧，避开美食节摊位区 x 1..55 / z 1186..1196）
    batch('plazaStone').push(new THREE.CircleGeometry(10.5, 30).rotateX(-Math.PI / 2).translate(-32, 0.192, 1183));
    batch('pond').push(new THREE.CircleGeometry(2.8, 20).rotateX(-Math.PI / 2).translate(-32, 0.198, 1183));
    batch('stoneWall').push(new THREE.TorusGeometry(3.0, 0.32, 6, 22).rotateX(Math.PI / 2).translate(-32, 0.38, 1183));
    batch('stoneWall').push(new THREE.CylinderGeometry(3.0, 3.2, 0.5, 16).translate(-32, 0.25, 1183));
    // 广场树阵（六棵大树 + 树池）、灯、长椅、花坛
    [[-46, 1158], [78, 1158], [-46, 1208], [78, 1208], [21, 1156], [21, 1210]].forEach(function (q) { P.addTree(q[0], q[1], 1.3); batch('stoneWall').push(new THREE.BoxGeometry(2.5, 0.42, 2.5).translate(q[0], 0.21, q[1])); });
    [[-20, 1172, 0], [-20, 1194, Math.PI], [-44, 1170, 0], [-44, 1196, Math.PI], [14, 1218, Math.PI], [36, 1218, Math.PI], [14, 1148, 0], [36, 1148, 0]].forEach(function (q) { P.addBench(q[0], q[1], q[2]); });
    [[-48, 1160], [-48, 1206], [90, 1160], [90, 1206], [-46, 1183], [2, 1152], [54, 1152], [2, 1214], [54, 1214], [72, 1183]].forEach(function (q) { P.addLamp(q[0], q[1], 0); });
    flowerBed(-42, 1153, 9, 2.2, rs, 0); flowerBed(84, 1153, 9, 2.2, rs, 0);
    flowerBed(-42, 1213, 9, 2.2, rs, 0); flowerBed(84, 1213, 9, 2.2, rs, 0);
    P.addBin(-46, 1174); P.addBin(88, 1172); P.addBin(80, 1200);
    // 考据：小方趣生活1 第48章 中心花园广场露天集市 —— 三角旗串 + 分区牌（书摊/童趣/家居/绿植/自然科学）
    (function () {
      var mt = batch('metal');
      var zones = ['书摊', '童趣', '家居', '绿植', '自然科学'];
      zones.forEach(function (zn, zi) {
        var zx = -40 + zi * 32, zz = 1148;
        mt.push(new THREE.BoxGeometry(0.14, 1.7, 0.14).translate(zx, 0.85, zz));
        var ztex = M.textTexture(zn, { w: 384, h: 160, bg: '#f7f2e4', fg: '#6a5236', size: 42 });
        var zpl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.7), new THREE.MeshBasicMaterial({ map: ztex, toneMapped: false }));
        zpl.position.set(zx, 1.7, zz); _SC.add(zpl);
      });
      // 摊位上方三角旗串（两排立柱之间）
      var flagCols2 = ['flowerR', 'flowerY', 'flowerP', 'flowerW'];
      for (var fb = 0; fb < 12; fb++) {
        var fbx = -44 + fb * 12;
        var tri2 = new THREE.BufferGeometry();
        tri2.setAttribute('position', new THREE.Float32BufferAttribute([fbx, 3.0, 1190, fbx + 1.1, 3.0, 1190, fbx + 0.55, 2.45, 1190], 3));
        tri2.computeVertexNormals();
        batch(flagCols2[fb % 4]).push(tri2);
      }
    })();

    // —— 观景亭区（-80, 1190）——
    batch('plazaStone').push(new THREE.CylinderGeometry(11, 11.5, 0.26, 22).translate(-80, 0.3, 1190));
    for (var p2 = 0; p2 < 8; p2++) { var a2 = p2 / 8 * Math.PI * 2; batch('wood').push(new THREE.CylinderGeometry(0.2, 0.2, 3.4, 6).translate(-80 + Math.cos(a2) * 4.8, 1.9, 1190 + Math.sin(a2) * 4.8)); }
    batch('wood').push(new THREE.TorusGeometry(5.1, 0.12, 6, 24).rotateX(Math.PI / 2).translate(-80, 3.35, 1190));
    batch('roofRed').push(new THREE.ConeGeometry(7.0, 2.8, 12).translate(-80, 5.05, 1190));
    batch('roofRed').push(new THREE.SphereGeometry(0.45, 8, 6).translate(-80, 6.65, 1190));
    XF.world.addCircle(-80, 1190, 4.9, -1, 3.6, 'pavilion');
    P.addBench(-92, 1180, Math.PI / 2); P.addBench(-68, 1180, -Math.PI / 2); P.addBench(-92, 1200, Math.PI / 2); P.addBench(-68, 1200, -Math.PI / 2);
    flowerBed(-101, 1190, 2.6, 10, rs, 0); flowerBed(-59, 1190, 2.6, 10, rs, 0);

    // —— 游乐区（80..170, 1140..1216）：彩色安全地垫 + 沙坑 + 组合滑梯 + 秋千 + 摇摇马 ——
    batch('safeMat').push(new THREE.PlaneGeometry(60, 52).rotateX(-Math.PI / 2).translate(125, 0.184, 1176));
    batch('sand').push(new THREE.CircleGeometry(8.5, 20).rotateX(-Math.PI / 2).translate(140, 0.19, 1196));
    // 组合滑梯（塔 + 顶篷 + 滑道 + 梯子）
    batch('awningBlue').push(new THREE.BoxGeometry(2.6, 2.6, 2.6).translate(106, 1.5, 1164));
    batch('awningYellow').push(new THREE.ConeGeometry(2.2, 1.5, 4).rotateY(Math.PI / 4).translate(106, 3.55, 1164));
    var sl2 = new THREE.BoxGeometry(1.1, 0.14, 5.2); sl2.rotateX(0.6); sl2.translate(110.6, 1.35, 1167.2); batch('awningRed').push(sl2);
    batch('metal').push(new THREE.BoxGeometry(0.1, 2.4, 0.1).translate(103.2, 1.2, 1166.4)); batch('metal').push(new THREE.BoxGeometry(0.1, 2.4, 0.1).translate(104.6, 1.2, 1166.4));
    XF.world.addBox(106, 1164, 2.8, 2.8, -1, 3.2, 'slide');
    // 秋千（双位）
    batch('metal').push(new THREE.BoxGeometry(7.4, 0.14, 0.14).translate(124, 3.3, 1158));
    batch('metal').push(new THREE.BoxGeometry(0.14, 3.3, 0.14).translate(120.4, 1.65, 1158)); batch('metal').push(new THREE.BoxGeometry(0.14, 3.3, 0.14).translate(127.6, 1.65, 1158));
    batch('awningRed').push(new THREE.BoxGeometry(1.2, 0.08, 0.5).translate(122, 0.9, 1158)); batch('awningGreen').push(new THREE.BoxGeometry(1.2, 0.08, 0.5).translate(126, 0.9, 1158));
    // 旋转转盘 + 摇摇马
    batch('awningGreen').push(new THREE.CylinderGeometry(2.2, 2.2, 0.22, 18).translate(150, 0.36, 1164));
    batch('metal').push(new THREE.CylinderGeometry(0.18, 0.18, 0.7, 8).translate(150, 0.7, 1164));
    batch('awningYellow').push(new THREE.CylinderGeometry(0.65, 0.55, 0.7, 10).translate(158, 0.62, 1170));
    batch('awningBlue').push(new THREE.CylinderGeometry(0.65, 0.55, 0.7, 10).translate(154, 0.62, 1176));
    // 游乐区围栏（矮木栏）
    for (var fg2 = 0; fg2 < 14; fg2++) { batch('wood').push(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6).translate(96 + fg2 * 4.3, 0.45, 1148)); }
    batch('wood').push(new THREE.BoxGeometry(60, 0.1, 0.1).translate(124, 0.78, 1148));
    // 游乐区入口花架拱门
    batch('wood').push(new THREE.BoxGeometry(0.22, 3.2, 0.22).translate(122, 1.6, 1214)); batch('wood').push(new THREE.BoxGeometry(0.22, 3.2, 0.22).translate(138, 1.6, 1214));
    batch('wood').push(new THREE.BoxGeometry(17, 0.2, 0.3).translate(130, 3.2, 1214));
    P.addBench(100, 1142, 0); P.addBench(160, 1142, 0); P.addBin(94, 1144); P.addLamp(98, 1150, 0); P.addLamp(172, 1150, 0);
    // 风筝摊位旁野餐区（-190, 1120）：野餐垫 + 长椅
    batch('picnicCloth').push(new THREE.PlaneGeometry(5, 4).rotateX(-Math.PI / 2).translate(-172, 0.172, 1132));
    batch('picnicCloth2').push(new THREE.PlaneGeometry(5, 4).rotateX(-Math.PI / 2).translate(-170, 0.172, 1148));
    P.addTree(-176, 1138, 1.2); P.addTree(-160, 1124, 1.05); P.addBench(-190, 1138, 0);

    // —— 东段：海滨雕塑 + 沙滩伞 + 躺椅 + 排球场 ——
    // 海浪雕塑（白色双弧）
    var arc1 = new THREE.TorusGeometry(4.2, 0.42, 8, 18, Math.PI * 0.95); arc1.rotateY(Math.PI / 2); arc1.translate(228, 4.6, 1186); batch('gateWhite').push(arc1);
    var arc2 = new THREE.TorusGeometry(3.0, 0.34, 8, 16, Math.PI * 0.9); arc2.rotateY(Math.PI / 2); arc2.rotateZ(-0.25); arc2.translate(230, 3.6, 1190); batch('stationRib').push(arc2);
    batch('plazaStone').push(new THREE.CylinderGeometry(4.6, 5.0, 0.5, 18).translate(229, 0.3, 1188));
    batch('stoneWall').push(new THREE.BoxGeometry(1.2, 0.9, 3.6).translate(228, 0.75, 1184));
    XF.world.addCircle(229, 1188, 4.8, -1, 1.2, 'sculpt');
    P.addBench(215, 1196, Math.PI / 2); P.addBench(243, 1196, -Math.PI / 2); P.addLamp(212, 1180, 0); P.addLamp(246, 1180, 0);
    // 沙滩伞（条纹伞面：用平面色块）与躺椅
    [[200, 1248], [222, 1256], [246, 1246], [268, 1254], [286, 1244]].forEach(function (u, ui) {
      batch('wood').push(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 6).translate(u[0], 1.5, u[1]));
      batch(ui % 2 ? 'awningRed' : 'awningYellow').push(new THREE.ConeGeometry(2.1, 0.85, 10).translate(u[0], 2.95, u[1]));
      batch('gateWhite').push(new THREE.BoxGeometry(0.75, 0.1, 2.0).rotateY(0.3 + ui * 0.2).translate(u[0] - 2.0, 0.42, u[1] + 0.6));
      batch('gateWhite').push(new THREE.BoxGeometry(0.75, 0.55, 0.12).rotateY(0.3 + ui * 0.2).translate(u[0] - 2.32, 0.72, u[1] + 0.36));
    });
    // 沙滩排球场（白色边线 + 球网）
    var vx0 = 200, vx1 = 246, vz0 = 1268, vz1 = 1296;
    batch('lineWhite').push(new THREE.PlaneGeometry(vx1 - vx0, 0.12).rotateX(-Math.PI / 2).translate((vx0 + vx1) / 2, 0.18, vz0));
    batch('lineWhite').push(new THREE.PlaneGeometry(vx1 - vx0, 0.12).rotateX(-Math.PI / 2).translate((vx0 + vx1) / 2, 0.18, vz1));
    batch('lineWhite').push(new THREE.PlaneGeometry(0.12, vz1 - vz0).rotateX(-Math.PI / 2).translate(vx0, 0.18, (vz0 + vz1) / 2));
    batch('lineWhite').push(new THREE.PlaneGeometry(0.12, vz1 - vz0).rotateX(-Math.PI / 2).translate(vx1, 0.18, (vz0 + vz1) / 2));
    batch('metal').push(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6).translate(215, 1.3, 1282)); batch('metal').push(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6).translate(231, 1.3, 1282));
    batch('gateWhite').push(new THREE.PlaneGeometry(14, 0.9).translate(223, 2.1, 1282));
    batch('rope').push(new THREE.BoxGeometry(14, 0.07, 0.07).translate(223, 2.55, 1282));

    // —— 西段：林间步道 + 大树 + 花境 + 长椅 ——
    paveRect(-236, -228, 1108, 1222, 'parkPath', 0, 0.18);
    paveRect(-252, -150, 1146, 1152, 'parkPath', 0, 0.179);
    [[-244, 1120, 1.5], [-212, 1132, 1.35], [-246, 1168, 1.45], [-216, 1188, 1.55], [-248, 1204, 1.3], [-198, 1200, 1.4], [-232, 1190, 1.25], [-180, 1168, 1.0], [-124, 1160, 1.2], [-104, 1118, 1.05], [-70, 1130, 1.0], [-104, 1200, 1.1], [-8, 1130, 1.0], [140, 1124, 1.05], [196, 1140, 1.0], [240, 1150, 1.15], [280, 1132, 1.0], [284, 1180, 1.05], [70, 1126, 1.0], [-150, 1120, 0.95], [-36, 1136, 1.0], [-20, 1208, 0.95], [176, 1200, 1.0]].forEach(function (t) { P.addTree(t[0], t[1], t[2]); });
    P.addBench(-224, 1220, 0); P.addBench(-176, 1220, 0); P.addBench(-120, 1220, 0); P.addBench(-50, 1220, 0); P.addBench(58, 1220, 0); P.addBench(108, 1220, 0); P.addBench(176, 1220, 0); P.addBench(244, 1220, 0); P.addBench(284, 1220, 0);
    P.addBench(-214, 1150, Math.PI); P.addBench(-242, 1160, -Math.PI / 2); P.addBench(196, 1178, Math.PI / 2); P.addBench(262, 1188, -Math.PI / 2);
    P.addBin(-216, 1222); P.addBin(-100, 1222); P.addBin(76, 1222); P.addBin(202, 1222); P.addBin(268, 1222); P.addBin(-190, 1116);
    for (var lx = -240; lx <= 290; lx += 34) { P.addLamp(lx, 1230, Math.PI); P.addLamp(lx + 10, 1220, 0); }
    P.addLamp(18, 1160, 0); P.addLamp(22, 1110, 0); P.addLamp(-186, 1160, 0); P.addLamp(228, 1130, 0);
    flowerBed(-246, 1128, 12, 2.6, rs, 0); flowerBed(-170, 1210, 14, 2.4, rs, 0); flowerBed(-60, 1140, 12, 2.6, rs, 0);
    flowerBed(96, 1130, 2.6, 12, rs, 0); flowerBed(178, 1146, 10, 2.4, rs, 0); flowerBed(262, 1134, 12, 2.4, rs, 0);
    flowerBed(120, 1206, 14, 2.2, rs, 0); flowerBed(254, 1204, 12, 2.2, rs, 0);
    // 零星小树（补充气氛，避开道路/设施）
    for (var tj = 0; tj < 26; tj++) {
      var tx2 = bx0 + 12 + rs() * (bx1 - bx0 - 24), tz2 = bz0 + 12 + rs() * (bz1 - bz0 - 24);
      if (Math.abs(tz2 - 1225) < 6 || Math.abs(tx2 - 20) < 6 || Math.hypot(tx2 + 80, tz2 - 1190) < 13 || (tx2 > -54 && tx2 < 96 && tz2 > 1146 && tz2 < 1220) || (tx2 > 92 && tx2 < 176 && tz2 > 1144 && tz2 < 1216) || Math.hypot(tx2 - 229, tz2 - 1188) < 8 || tz2 > 1220) continue;
      if (tx2 > -256 && tx2 < -144 && tz2 > 1108 && tz2 < 1218 && rs() < 0.6) continue;
      P.addTree(tx2, tz2, 0.9 + rs() * 0.35);
    }

    // 防波堤（石堤加宽 + 压顶）
    batch('stoneWall').push(new THREE.BoxGeometry(bx1 - bx0, 1.5, 2.6).translate((bx0 + bx1) / 2, 0.7, 1306));
    batch('plazaStone').push(new THREE.BoxGeometry(bx1 - bx0, 0.18, 2.9).translate((bx0 + bx1) / 2, 1.52, 1306));
    XF.world.addBox((bx0 + bx1) / 2, 1306, bx1 - bx0, 3.0, -1, 1.62);
    // 堤上路灯
    for (var bl = bx0 + 20; bl < bx1; bl += 56) { batch('metal').push(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6).translate(bl, 3.1, 1306)); batch('ledCyan').push(new THREE.BoxGeometry(0.5, 0.12, 0.3).translate(bl, 4.7, 1306)); }
    // 风筝摊位
    C.addBuilding({ x: -190, z: 1120, w: 12, d: 9, h: 3.8, style: 'shop', tone: 3, shop: 'S' });
    addSignQuad(-190, 5.0, 1124.7, 8, 1.0, 'S', '风筝 · 野餐垫');
    C.parks.push({ id: 'seaside_park', x0: bx0, x1: bx1, z0: bz0, z1: bz1 });

    // 老城区（x -260..320, z 255..595，避开 eye 与 old_lane 60）
    buildOldTown();
  }

  function buildOldTown() {
    var rng = U.rng(777);
    // 老城区填充：低矮、密集、窄巷、老立面（临时去掉老城区整体排除区，让老房子真的建出来）
    var _savedExcl = C.excl.slice();
    C.excl = C.excl.filter(function (e) { return !(e.x0 === -260 && e.x1 === 320 && e.z0 === 250 && e.z1 === 600); });
    // 老城两条窄巷的走廊（避免房屋压住巷子）
    C.exclRect(-104, -96, 250, 600); C.exclRect(146, 154, 250, 600); C.exclRect(92, 98, 480, 560);
    C.exclRect(29, 91, 476, 524);      // R74 老街菜市场新址（civic.js 建）——老城填充前先让出整块地
    fillBlock(-260, -66, 260, 595, { styles: ['old'], hMin: 6, hMax: 13, dMin: 8, dMax: 12, wMin: 7, wMax: 13, shop: 0.85, seed: 311, edges: 'ew', towers: 0, core: false });
    fillBlock(-74, 45, 260, 595, { styles: ['old'], hMin: 6, hMax: 13, dMin: 8, dMax: 12, wMin: 7, wMax: 13, shop: 0.85, seed: 313, edges: 'w', towers: 0, core: false });
    fillBlock(75, 142, 260, 595, { styles: ['old'], hMin: 6, hMax: 13, dMin: 8, dMax: 12, wMin: 7, wMax: 13, shop: 0.85, seed: 312, edges: 'ew', towers: 0, core: false });
    fillBlock(162, 320, 260, 595, { styles: ['old'], hMin: 6, hMax: 13, dMin: 8, dMax: 12, wMin: 7, wMax: 13, shop: 0.85, seed: 314, edges: 'ew', towers: 0, core: false });
    C.excl = _savedExcl;
    // 老城自建的两条窄巷：南北向
    for (var lane = 0; lane < 2; lane++) {
      var lx = lane === 0 ? -100 : 220;
      batch('alley').push(new THREE.PlaneGeometry(4.5, 150).rotateX(-Math.PI / 2).translate(lx, 0.05, 425));
    }
    // 横街晾衣绳（隐藏点 old_rope 95, 520）
    for (var lr = 0; lr < 5; lr++) {
      var rz = 500 + lr * 14;
      batch('rope').push(new THREE.BoxGeometry(0.05, 0.05, 16).translate(95, 5.2 + (lr % 2) * 0.4, rz));
      for (var cl2 = 0; cl2 < 5; cl2++) {
        var cc = ['clothA', 'clothB', 'clothC', 'clothD'][(cl2 + lr) % 4];
        batch(cc).push(new THREE.PlaneGeometry(1.2, 1.6).translate(95 - 6 + cl2 * 2.6, 4.3, rz));
      }
    }
    // 叠招牌柱（old_sign 22, 330）
    addSignQuad(22.4, 7.4, 330, 3.4, 1.0, 'E', '老城茶铺');
    addSignQuad(22.4, 6.2, 330, 3.4, 1.0, 'E', '修表·配钥匙');
    addSignQuad(22.4, 5.0, 330, 3.4, 1.0, 'E', '回收旧家电');
    addSignQuad(21.6, 7.4, 330, 3.4, 1.0, 'W', '棋牌');
    addSignQuad(21.6, 6.2, 330, 3.4, 1.0, 'W', '老酒馆');
    addSignQuad(22, 8.7, 330, 3.0, 0.9, 'S', '巷口杂货');
    // 老井（old_well -150, 420）
    batch('stoneWall').push(new THREE.CylinderGeometry(1.5, 1.7, 1.0, 10).translate(-150, 0.5, 420));
    batch('wood').push(new THREE.BoxGeometry(0.15, 2.6, 0.15).translate(-152, 1.3, 420)); batch('wood').push(new THREE.BoxGeometry(0.15, 2.6, 0.15).translate(-148, 1.3, 420)); batch('wood').push(new THREE.BoxGeometry(4.4, 0.16, 0.16).translate(-150, 2.5, 420));
    XF.world.addCircle(-150, 420, 1.9, -1, 1.2, 'well');
    // 老城巷口牌局桌椅
    batch('wood').push(new THREE.BoxGeometry(1.3, 0.08, 1.3).translate(-20, 0.78, 350));
    batch('wood').push(new THREE.BoxGeometry(0.1, 0.78, 0.1).translate(-20, 0.39, 350));
    P.addBench(-24, 350, Math.PI / 2); P.addBench(-16, 350, -Math.PI / 2); P.addBench(-20, 345, 0); P.addBench(-20, 355, Math.PI);
    // 考据：小方趣生活1 第16/48章 老城巷口 —— 棋牌桌四凳、花盆水桶、自行车棚、补叠压招牌
    (function () {
      var wd = batch('wood'), mt = batch('metal'), st = batch('stoneWall'), hn = batch('hedge');
      // 棋牌桌四凳 + 旁侧花盆、水桶
      for (var oc = 0; oc < 4; oc++) {
        var ang2 = oc / 4 * Math.PI * 2 + Math.PI / 4;
        wd.push(new THREE.BoxGeometry(0.5, 0.08, 0.5).translate(-20 + Math.cos(ang2) * 1.3, 0.45, 350 + Math.sin(ang2) * 1.3));
      }
      st.push(new THREE.CylinderGeometry(0.26, 0.32, 0.5, 8).translate(-23.5, 0.25, 355));
      hn.push(new THREE.CylinderGeometry(0.22, 0.28, 0.6, 8).translate(-23.5, 0.75, 355));
      st.push(new THREE.CylinderGeometry(0.24, 0.2, 0.4, 8).translate(-16.5, 0.2, 354));
      // 自行车棚（窄巷边：双立柱 + 坡顶 + 两辆自行车）
      var sx2 = -100, sz2 = 384;
      mt.push(new THREE.BoxGeometry(0.14, 2.2, 0.14).translate(sx2 - 1.4, 1.1, sz2));
      mt.push(new THREE.BoxGeometry(0.14, 2.2, 0.14).translate(sx2 + 1.4, 1.1, sz2));
      var roof = new THREE.BoxGeometry(3.4, 0.12, 2.4); roof.rotateZ(0.12); roof.translate(sx2, 2.25, sz2); wd.push(roof);
      for (var bi3 = 0; bi3 < 2; bi3++) {
        var bx3 = sx2 - 0.8 + bi3 * 1.6;
        var whA = new THREE.TorusGeometry(0.3, 0.05, 6, 12); whA.rotateY(Math.PI / 2); whA.translate(bx3, 0.32, sz2 - 0.5); mt.push(whA);
        var whB = whA.clone(); whB.translate(0, 0, 1.0); mt.push(whB);
        mt.push(new THREE.BoxGeometry(0.06, 0.5, 0.06).translate(bx3, 0.6, sz2));
      }
      // 补两块叠压招牌
      addSignQuad(22.4, 3.8, 330, 3.4, 1.0, 'E', '旧书摊');
      addSignQuad(21.6, 3.8, 330, 3.4, 1.0, 'W', '麻将室');
    })();
  }

  // ---------- 街区总装 ----------
  C.init = function (scene) {
    _SC = scene;
    _flushScene = scene;
    _flushFn = flushCityBatches;
    makeSignAtlas();

    // R62：材质表提前到建路/街区之前，便于边生成边分批合并、及时释放源几何
    var sceneMats = {
      asphalt: function () { return M.asphalt; },
      asphaltLight: function () { return new THREE.MeshStandardMaterial({ color: 0x6e6a60, roughness: 0.9 }); },
      sidewalk: function () { return M.sidewalk; },
      curb: function () { return new THREE.MeshStandardMaterial({ color: 0x9c968a, roughness: 0.85 }); },
      lineWhite: function () { return new THREE.MeshBasicMaterial({ color: 0xdfe3e6 }); },
      lineYellow: function () { return new THREE.MeshBasicMaterial({ color: 0xd7b23a }); },
      medianGreen: function () { return new THREE.MeshStandardMaterial({ color: 0x5f8a3a, roughness: 0.95 }); },
      roadGrass: function () { return M.grassFlat; },
      edgeBlend: function () { return M._edgeBlendMat || (M._edgeBlendMat = makeEdgeBlendMat()); },
      // 屋顶（小说 65 章碧波苑「深蓝色的屋顶」+ 52 章「色彩斑斓的积木模型」）：住宅深蓝系为主，老房子保留暖棕/赭红
      roof: function () { return new THREE.MeshStandardMaterial({ color: 0x4a6285, roughness: 0.88 }); },
      roofB: function () { return new THREE.MeshStandardMaterial({ color: 0x8b7f70, roughness: 0.9 }); },
      roofC: function () { return new THREE.MeshStandardMaterial({ color: 0x39506b, roughness: 0.86 }); },
      roofOld0: function () { return new THREE.MeshStandardMaterial({ color: 0x8a5848, roughness: 0.9 }); },
      roofOld1: function () { return new THREE.MeshStandardMaterial({ color: 0x556575, roughness: 0.88 }); },
      roofOld2: function () { return new THREE.MeshStandardMaterial({ color: 0x74604f, roughness: 0.9 }); },
      roofStuff: function () { return new THREE.MeshStandardMaterial({ color: 0x9aa1a6, roughness: 0.7, metalness: 0.3 }); },
      // 立面细节（壁柱/腰线/阳台板/栏杆/空调/落水管/楼梯间）
      trim0: function () { return new THREE.MeshStandardMaterial({ color: 0xe6e0d2, roughness: 0.88 }); },
      trim1: function () { return new THREE.MeshStandardMaterial({ color: 0xd2d5d0, roughness: 0.86 }); },
      balcony: function () { return new THREE.MeshStandardMaterial({ color: 0xd8d3c6, roughness: 0.9 }); },
      railMetal: function () { return new THREE.MeshStandardMaterial({ color: 0x59636c, roughness: 0.48, metalness: 0.5 }); },
      acUnit: function () { return new THREE.MeshStandardMaterial({ color: 0xd7dad9, roughness: 0.55, metalness: 0.22 }); },
      pipeA: function () { return new THREE.MeshStandardMaterial({ color: 0x707a80, roughness: 0.72 }); },
      pipeB: function () { return new THREE.MeshStandardMaterial({ color: 0x8d7f6e, roughness: 0.78 }); },
      shopfront: function () { return M._shopfrontMat || (M._shopfrontMat = makeShopfrontMat()); },
      awningRed: function () { return new THREE.MeshStandardMaterial({ color: 0xb84a3e, roughness: 0.8 }); },
      awningGreen: function () { return new THREE.MeshStandardMaterial({ color: 0x3f7a55, roughness: 0.8 }); },
      awningBlue: function () { return new THREE.MeshStandardMaterial({ color: 0x3c6482, roughness: 0.8 }); },
      awningYellow: function () { return new THREE.MeshStandardMaterial({ color: 0xc99b3a, roughness: 0.8 }); },
      fitBlue: function () { return new THREE.MeshStandardMaterial({ color: 0x1976d2, roughness: 0.42, metalness: 0.28 }); },
      fitYellow: function () { return new THREE.MeshStandardMaterial({ color: 0xf0b41a, roughness: 0.42, metalness: 0.2 }); },
      fitMat: function () { return new THREE.MeshStandardMaterial({ color: 0x3b4d5a, roughness: 0.96 }); },
      mat: function () { return new THREE.MeshStandardMaterial({ color: 0x2f3438, roughness: 1 }); },
      door: function () { return new THREE.MeshBasicMaterial({ color: 0x1d2a33 }); },
      gateWhite: function () { return M.white; },
      fence: function () { return new THREE.MeshStandardMaterial({ color: 0xcfd6da, roughness: 0.75 }); },
      track: function () { return new THREE.MeshStandardMaterial({ color: 0xa8483c, roughness: 0.9 }); },
      field: function () { return new THREE.MeshStandardMaterial({ color: 0x5f9c42, roughness: 0.95 }); },
      shedRoof: function () { return new THREE.MeshStandardMaterial({ color: 0x8b5a3c, roughness: 0.8 }); },
      stationDome: function () { return new THREE.MeshStandardMaterial({ color: 0x6aa8cc, roughness: 0.15, metalness: 0.6, transparent: true, opacity: 0.78 }); },
      stationRib: function () { return new THREE.MeshStandardMaterial({ color: 0xd7e2ea, roughness: 0.35, metalness: 0.55 }); },
      stStone: function () { return new THREE.MeshStandardMaterial({ color: 0xdad4c5, roughness: 0.82, metalness: 0.04 }); },
      stDarkGray: function () { return new THREE.MeshStandardMaterial({ color: 0x5b6773, roughness: 0.62, metalness: 0.14 }); },
      stFloor1: function () { return new THREE.MeshStandardMaterial({ color: 0xc8c2b4, roughness: 0.7, metalness: 0.04 }); },
      stFloor2: function () { return new THREE.MeshStandardMaterial({ color: 0xb7a88f, roughness: 0.76, metalness: 0.02 }); },
      stWhite: function () { return new THREE.MeshStandardMaterial({ color: 0xeef1f2, roughness: 0.68, metalness: 0.02 }); },
      stWood: function () { return new THREE.MeshStandardMaterial({ color: 0xb98f62, roughness: 0.78, metalness: 0.02 }); },
      stWoodD: function () { return new THREE.MeshStandardMaterial({ color: 0x704f34, roughness: 0.8, metalness: 0.02 }); },
      stSeat: function () { return new THREE.MeshStandardMaterial({ color: 0x2e6f9a, roughness: 0.82, metalness: 0.02 }); },
      stSeatPad: function () { return new THREE.MeshStandardMaterial({ color: 0x3a87b8, roughness: 0.9, metalness: 0.0 }); },
      stSteel: function () { return new THREE.MeshStandardMaterial({ color: 0xaab4ba, roughness: 0.5, metalness: 0.45 }); },
      stWarmLight: function () { return new THREE.MeshStandardMaterial({ color: 0xfff2d8, emissive: 0xffd58a, emissiveIntensity: 0.9, roughness: 0.5 }); },
      stCoolLight: function () { return new THREE.MeshStandardMaterial({ color: 0xeaf8ff, emissive: 0x9fe0ff, emissiveIntensity: 0.75, roughness: 0.5 }); },
      stRed: function () { return new THREE.MeshStandardMaterial({ color: 0xb64436, roughness: 0.7, metalness: 0.02 }); },
      stGreen: function () { return new THREE.MeshStandardMaterial({ color: 0x3a8a63, roughness: 0.75, metalness: 0.02 }); },
      stTeal: function () { return new THREE.MeshStandardMaterial({ color: 0x2a7080, roughness: 0.7, metalness: 0.02 }); },
      stCream: function () { return new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.82, metalness: 0.02 }); },
      stTile: function () { return new THREE.MeshStandardMaterial({ color: 0xd7dde0, roughness: 0.55, metalness: 0.02 }); },
      stBlack: function () { return new THREE.MeshStandardMaterial({ color: 0x25303a, roughness: 0.55, metalness: 0.18 }); },
      stRoof: function () { return new THREE.MeshStandardMaterial({ color: 0x4a5763, roughness: 0.58, metalness: 0.22, side: THREE.DoubleSide }); },
      holo: function () { return new THREE.MeshBasicMaterial({ color: 0x66e0ff, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }); },
      plazaStone: function () { return new THREE.MeshStandardMaterial({ color: 0xb0a898, roughness: 0.75 }); },
      shellRoof: function () { return new THREE.MeshStandardMaterial({ color: 0xd9c9a8, roughness: 0.7 }); },
      wood: function () { return M.wood; },
      boat0: function () { return new THREE.MeshStandardMaterial({ color: 0x2f5c7a, roughness: 0.7 }); },
      boat1: function () { return new THREE.MeshStandardMaterial({ color: 0x8a3f35, roughness: 0.7 }); },
      tunnelFrame: function () { return new THREE.MeshStandardMaterial({ color: 0x9fc7d8, roughness: 0.3, metalness: 0.4 }); },
      tunnelGlass: function () { return XF.world.glass.mat('pane'); },
      bridgeDeck: function () { return new THREE.MeshStandardMaterial({ color: 0x9ba2a8, roughness: 0.8 }); },
      stLamp: function () { return new THREE.MeshStandardMaterial({ color: 0x5e6870, roughness: 0.5, metalness: 0.45 }); },
      billboardBoard: function () { return new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.8 }); },
      bridgePillar: function () { return new THREE.MeshStandardMaterial({ color: 0x8a9298, roughness: 0.8 }); },
      cable: function () { return new THREE.MeshStandardMaterial({ color: 0xd8dee2, roughness: 0.5, metalness: 0.4 }); },
      distant: function () { return new THREE.MeshStandardMaterial({ color: 0x9fb0bd, roughness: 0.9 }); },
      parkGrass: function () { return M.grassFlat; },
      hedge: function () { return new THREE.MeshStandardMaterial({ color: 0x4f7c3a, roughness: 0.95 }); },
      parkPath: function () { return new THREE.MeshStandardMaterial({ color: 0xb5ac98, roughness: 0.92 }); },
      pond: function () { return new THREE.MeshStandardMaterial({ color: 0x2a6a80, roughness: 0.15, metalness: 0.4 }); },
      fountainJet: function () { return new THREE.MeshStandardMaterial({ color: 0xd6f1ff, emissive: 0x5aa8d8, emissiveIntensity: 0.26, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.5, depthWrite: false }); },
      fStone: function () { return new THREE.MeshStandardMaterial({ color: 0xd9d2c3, roughness: 0.58, metalness: 0.06 }); },
      stoneWall: function () { return new THREE.MeshStandardMaterial({ color: 0x948e80, roughness: 0.95 }); },
      hospWhite: function () { return new THREE.MeshStandardMaterial({ color: 0xeef0ec, roughness: 0.62, metalness: 0.05 }); },
      hospGray: function () { return new THREE.MeshStandardMaterial({ color: 0xb9c3c8, roughness: 0.72, metalness: 0.08 }); },
      hospTeal: function () { return new THREE.MeshStandardMaterial({ color: 0x1c7e92, roughness: 0.42, metalness: 0.22, emissive: 0x08262e, emissiveIntensity: 0.4 }); },
      hospRed: function () { return new THREE.MeshStandardMaterial({ color: 0xc63a2e, roughness: 0.45, metalness: 0.12, emissive: 0x4a0d08, emissiveIntensity: 0.55 }); },
      hospGlass: function () { return new THREE.MeshStandardMaterial({ color: 0x2f6480, roughness: 0.14, metalness: 0.62 }); },
      hospGlassT: function () { return new THREE.MeshStandardMaterial({ color: 0x9fd0e6, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }); },
      hospWarm: function () { return new THREE.MeshBasicMaterial({ color: 0xfff0cf, toneMapped: false }); },
      sand: function () { return new THREE.MeshStandardMaterial({ color: 0xd9c8a0, roughness: 1 }); },
      metal: function () { return M.metal; },
      alley: function () { return new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 0.95 }); },
      rope: function () { return new THREE.MeshBasicMaterial({ color: 0xd8d2c4 }); },
      clothA: function () { return new THREE.MeshBasicMaterial({ color: 0xe8a1b4, side: THREE.DoubleSide }); },
      clothB: function () { return new THREE.MeshBasicMaterial({ color: 0x9fc7e8, side: THREE.DoubleSide }); },
      clothC: function () { return new THREE.MeshBasicMaterial({ color: 0xf0e0a0, side: THREE.DoubleSide }); },
      clothD: function () { return new THREE.MeshBasicMaterial({ color: 0xbfe0c0, side: THREE.DoubleSide }); },
      courtPave: function () { return M._courtPave || (M._courtPave = (function () { var tex = M.facade ? makeCourtPave() : null; return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 }); })()); },
      parkCars: function () { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.25 }); },
      promPave: function () { return M._promPave || (M._promPave = new THREE.MeshStandardMaterial({ map: makePromPave(), roughness: 0.88 })); },
      boardwalk: function () { return M._boardwalk || (M._boardwalk = new THREE.MeshStandardMaterial({ map: makeBoardwalk(), roughness: 0.82 })); },
      safeMat: function () { return M._safeMat || (M._safeMat = new THREE.MeshStandardMaterial({ map: makeSafeMat(), roughness: 0.9 })); },
      flowerR: function () { return new THREE.MeshStandardMaterial({ color: 0xd9646a, roughness: 0.8 }); },
      flowerY: function () { return new THREE.MeshStandardMaterial({ color: 0xe8c25a, roughness: 0.8 }); },
      flowerP: function () { return new THREE.MeshStandardMaterial({ color: 0xa978c8, roughness: 0.8 }); },
      flowerW: function () { return new THREE.MeshStandardMaterial({ color: 0xf2eee2, roughness: 0.8 }); },
      picnicCloth: function () { return new THREE.MeshStandardMaterial({ color: 0xd9776b, roughness: 0.9 }); },
      picnicCloth2: function () { return new THREE.MeshStandardMaterial({ color: 0x6f9fbf, roughness: 0.9 }); },
      ledCyan: function () { return M.ledCyan; },
      leafA: function () { return new THREE.MeshStandardMaterial({ color: 0x4c8a52, roughness: 0.92, flatShading: true }); },
      leafB: function () { return new THREE.MeshStandardMaterial({ color: 0x6aa25c, roughness: 0.92, flatShading: true }); },
      rock: function () { return new THREE.MeshStandardMaterial({ color: 0x8b867a, roughness: 0.95, flatShading: true }); },
      lampGlow: function () { return new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd98a, emissiveIntensity: 0.85, roughness: 0.4 }); }
    };

    // R62：分批合并。每次把某批里攒够 FLUSH_AT 的几何立即合并成一个网格并原地清空源数组，
    // 不再把整城几万个小盒子源几何一直攒到构建结束（峰值内存长期高位）。
    // 同名网格（city_<key>）可能有多块，材质/阴影规则与原一次性合并完全一致。
    var FLUSH_AT = 1600;
    var castSet = { roof: 0, roofB: 0, roofC: 0, roofOld0: 0, roofOld1: 0, roofOld2: 0, roofStuff: 1, gateWhite: 1, fence: 1, shellRoof: 1, stationRib: 1, bridgePillar: 1, stRoof: 1, stStone: 1, stDarkGray: 1, hospWhite: 1, hospGray: 1, hospTeal: 1, hospRed: 1 };
    var noShadow = { lineWhite: 1, lineYellow: 1, curb: 1, pond: 1, fountainJet: 1, shopfront: 1, door: 1, holo: 1, tunnelGlass: 1, mat: 1, parkCars: 1, water: 1, edgeBlend: 1, hospWarm: 1, hospGlassT: 1 };
    function cityMatFor(k) {
      if (k.indexOf('f_') === 0) {
        var parts = k.split('_');
        return styleMaterial(parts[1], parts[2]);
      } else if (k.indexOf('awning') === 0) {
        return sceneMats[k]();
      } else if (sceneMats[k]) return sceneMats[k]();
      return new THREE.MeshStandardMaterial({ color: 0x888888 });
    }
    function flushCityBatches(force) {
      if (!_flushScene) return;
      var keys = Object.keys(B);
      for (var ki = 0; ki < keys.length; ki++) {
        var k = keys[ki], geoms = B[k];
        if (!geoms || !geoms.length) continue;
        if (!force && geoms.length < FLUSH_AT) continue;
        var mesh = new THREE.Mesh(U.mergeGeoms(geoms), cityMatFor(k));
        mesh.receiveShadow = !noShadow[k];
        mesh.castShadow = !!castSet[k] || k.indexOf('f_') === 0 || k.indexOf('awning') === 0;
        mesh.name = 'city_' + k;
        _flushScene.add(mesh);
        if (!C.groups) C.groups = {};
        C.groups[k] = mesh;
        // 原地清空：batch(k) 返回的数组引用保持有效，源几何立刻可被 GC 回收
        geoms.length = 0;
      }
    }

    // 先登记所有特殊地标的排除区（在 fillBlock 之前）
    // 栖霞里 16–22 号：海滨独立院落区（小方家 17 号 / 方方家 18 号，home.js 会建）：房屋 + 前后院 + 门前步道
    C.exclRect(-1000, -438, 934, 1044);
    C.exclRect(-1000, -660, 395, 590);  // 社区公园
    C.exclRect(-260, 320, 250, 600);    // 老城区
    C.exclRect(110, 200, 215, 310);     // 方岛之眼广场
    C.exclRect(-118, -22, 155, 240);    // R66 方岛全民游泳馆（waterplay.js 建）
    C.exclRect(-332, -252, 648, 728);   // R66 方岛市民服务中心（civic.js 建）
    C.exclRect(1078, 1172, -732, -658);// R66 方岛食品厂（civic.js 建）
    C.exclRect(29, 91, 476, 524);      // R74 老街菜市场（civic.js 建 · 从 (183,328) 搬到老城区 (60,500)，旧址压塔基广场与老城巷红线）
    C.exclRect(158, 218, 298, 358);    // R74 方岛之眼观光广场南延伸（老菜市场旧址，civic.js buildEyePlaza 建）
    C.exclRect(328, 398, 636, 700);     // R66 方岛大饭店（civic.js 建）
    C.exclRect(-1500, 1200, 1090, 1310); // 海滨公园 + 码头 + 排档
    C.exclRect(-240, -110, 1090, 1310);
    C.exclRect(330, 700, 1090, 1340);
    C.exclRect(1300, 2800, 100, 400);   // 跨海大桥
    // 空铁环线走廊 + 8 座车站用地（避免楼房压到轨道、站台与站厅）
    (function () {
      var sp = [[-790, 250], [-620, 700], [20, 1100], [600, 1000], [930, 300], [620, -490], [250, -60], [-60, 30]];
      var pts = sp.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); });
      var cv = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.35);
      for (var ri = 0; ri < 300; ri++) { var rp = cv.getPointAt(ri / 300); C.exclRect(rp.x - 6.8, rp.x + 6.8, rp.z - 6.8, rp.z + 6.8); }
      sp.forEach(function (s) { C.exclRect(s[0] - 17, s[0] + 17, s[1] - 17, s[1] + 17); });
    })();
    // 方岛中央真空站（transit.js 建）旋转 96m 站台西端 + 出站真空管道走廊：避免高楼压在站台、站厅与导轨/管道上
    C.exclRect(-36, -17, -315, -257);
    C.exclRect(-42, -17, -392, -318);
    // R85：康岛线方岛站（kangdao_play.js 建，站前广场 52..76 / -166..-150、电梯塔 64,-176、高架站台 x 0..40 / z -238..-172）
    // 原来整站被 6 栋 26~85m 高楼压住，站前广场与进站交互点 (64,-146.5) 落在写字楼实心盒里根本走不到——清出站区用地
    C.exclRect(44, 84, -186, -134);
    C.exclRect(-6, 44, -244, -168);

    // 建路（先把每条路裁到城区内：城区外是荒岛荒野/海滩和海，路不能悬在荒野与海面上）
    (function () {
      var T = XF.world.terrain, pad = 10;
      if (!T || !T.sd) return;
      var inUrb = T.urban ? T.urban : function () { return 1; };
      XF.data.roads.forEach(function (r) {
        var a = r.from, b = r.to, guard = 0;
        if (r.dir === 'ew') {
          while (a < b - 24 && !(T.sd(a + 5, r.pos) < -pad && inUrb(a + 5, r.pos)) && guard++ < 400) a += 8;
          while (b > a + 24 && !(T.sd(b - 5, r.pos) < -pad && inUrb(b - 5, r.pos)) && guard++ < 800) b -= 8;
        } else {
          while (a < b - 24 && !(T.sd(r.pos, a + 5) < -pad && inUrb(r.pos, a + 5)) && guard++ < 400) a += 8;
          while (b > a + 24 && !(T.sd(r.pos, b - 5) < -pad && inUrb(r.pos, b - 5)) && guard++ < 800) b -= 8;
        }
        var a0 = r.from, b0 = r.to;
        r.from = a; r.to = b;
        // R98：路面到头直接消失——道路被裁到城区边界后是一个硬切口（尽头是悬空断面）。
        // 给两端各补一块 16m 的沥青「收尾段」+ 端头圆角，让路在视野里自然收住而不是凭空断掉。
        if (a > a0 + 1 || b < b0 - 1) { r._capA = (a > a0 + 1) ? a : 0; r._capB = (b < b0 - 1) ? b : 0; }
      });
    })();
    XF.data.roads.forEach(function (r) {
      buildRoad(r); flushCityBatches(false);
      // 收尾段：把沥青面再往外延 14m 并在末端做半圆收边（视觉上「路到头」而不是被切掉）
      if (r._capA || r._capB) {
        var isEW = r.dir === 'ew';
        var capY = isEW ? 0.018 : 0.024;
        function capAt(end) {
          var dirS = end === 'a' ? -1 : 1, c = (end === 'a' ? r.from : r.to);
          var g = new THREE.PlaneGeometry(14, r.hw * 2);
          g.rotateX(-Math.PI / 2);
          if (!isEW) g.rotateY(Math.PI / 2);
          g.translate(isEW ? c + dirS * 7 : r.pos, capY, isEW ? r.pos : c + dirS * 7);
          batch('asphalt').push(g);
          // 端头半圆
          var cn = new THREE.CircleGeometry(r.hw, 18, 0, Math.PI);
          cn.rotateX(-Math.PI / 2);
          if (isEW) cn.rotateY(dirS > 0 ? -Math.PI / 2 : Math.PI / 2);
          else cn.rotateY(dirS > 0 ? 0 : Math.PI);
          cn.translate(isEW ? c + dirS * 14 : r.pos, capY, isEW ? r.pos : c + dirS * 14);
          batch('asphalt').push(cn);
        }
        if (r._capA) capAt('a');
        if (r._capB) capAt('b');
      }
    });

    // 交叉口列表
    C.intersections = [];
    var roads = XF.data.roads;
    for (var i = 0; i < roads.length; i++) {
      if (roads[i].dir !== 'ew') continue;
      for (var j = 0; j < roads.length; j++) {
        if (roads[j].dir !== 'ns') continue;
        var ew = roads[i], ns = roads[j];
        if (ns.pos > ew.from && ns.pos < ew.to && ew.pos > ns.from && ew.pos < ns.to) {
          C.intersections.push({ x: ns.pos, z: ew.pos, ew: ew, ns: ns });
        }
      }
    }

    C.shopDoors = [];
    C.shopFrontNames = [];
    // 特殊地标自带专属入口，稍后过滤掉重合的通用店门（避免同一扇门弹两个交互提示）
    buildSpecial();
    flushCityBatches(false);
    buildCivicR51();
    flushCityBatches(false);
    buildCivicR53();
    flushCityBatches(false);
    buildCivicPlazas();
    flushCityBatches(false);

    // ---------- 通用街区填充 ----------
    // 栖霞社区周边
    fillBlock(-960, -420, 390, 595, { styles: ['residential'], hMin: 8, hMax: 15, dMin: 11, dMax: 16, wMin: 11, wMax: 19, shop: 0.12, seed: 11, edges: 'nse' });
    fillBlock(-950, -430, -590, -10, { styles: ['residential', 'shop'], hMin: 9, hMax: 19, dMin: 12, dMax: 17, wMin: 12, wMax: 20, shop: 0.38, seed: 12 });
    fillBlock(-950, -430, 10, 375, { styles: ['residential', 'shop'], hMin: 8, hMax: 16, dMin: 11, dMax: 16, wMin: 11, wMax: 18, shop: 0.3, seed: 13 });
    fillBlock(-950, -430, 610, 1040, { styles: ['residential'], hMin: 10, hMax: 22, dMin: 12, dMax: 18, wMin: 12, wMax: 22, shop: 0.14, seed: 14 });
    // 老城以北 / 市中心西侧
    fillBlock(-415, -15, -590, -10, { styles: ['office', 'shop'], hMin: 18, hMax: 42, dMin: 14, dMax: 20, wMin: 14, wMax: 26, shop: 0.55, seed: 21, coreStyle: 'office', towers: 3 });
    fillBlock(-415, -100, 10, 245, { styles: ['shop', 'office'], hMin: 14, hMax: 30, dMin: 13, dMax: 18, wMin: 13, wMax: 22, shop: 0.55, seed: 22, towers: 1 });
    // 市中心东侧（数码港所在街区，已排除）
    fillBlock(15, 515, -590, -10, { styles: ['office', 'shop'], hMin: 20, hMax: 46, dMin: 14, dMax: 20, wMin: 14, wMax: 26, shop: 0.5, seed: 23, coreStyle: 'office', towers: 4 });
    fillBlock(15, 50, 10, 245, { styles: ['shop'], hMin: 10, hMax: 18, dMin: 10, dMax: 14, wMin: 10, wMax: 16, shop: 0.6, seed: 24, towers: 0, core: false });
    fillBlock(55, 320, 10, 245, { styles: ['shop', 'office'], hMin: 12, hMax: 26, dMin: 12, dMax: 18, wMin: 12, wMax: 20, shop: 0.5, seed: 240, towers: 2 });
    fillBlock(-415, -262, 260, 595, { styles: ['residential', 'shop'], hMin: 8, hMax: 18, dMin: 11, dMax: 16, wMin: 11, wMax: 18, shop: 0.32, seed: 242 });
    fillBlock(322, 515, 245, 610, { styles: ['residential', 'shop'], hMin: 10, hMax: 20, dMin: 12, dMax: 17, wMin: 12, wMax: 20, shop: 0.35, seed: 243, towers: 1 });
    fillBlock(15, 515, 610, 1040, { styles: ['residential', 'shop'], hMin: 11, hMax: 26, dMin: 13, dMax: 18, wMin: 13, wMax: 22, shop: 0.28, seed: 25 });
    fillBlock(-415, -15, 610, 1040, { styles: ['residential', 'shop'], hMin: 10, hMax: 24, dMin: 12, dMax: 17, wMin: 12, wMax: 20, shop: 0.22, seed: 26 });
    // 学城
    fillBlock(527, 895, -512, -10, { styles: ['shop', 'residential'], hMin: 10, hMax: 22, dMin: 12, dMax: 17, wMin: 12, wMax: 20, shop: 0.45, seed: 31 });
    fillBlock(527, 895, 10, 1040, { styles: ['residential'], hMin: 10, hMax: 24, dMin: 12, dMax: 18, wMin: 12, wMax: 22, shop: 0.15, seed: 32 });
    fillBlock(330, 510, 10, 245, { styles: ['shop', 'old'], hMin: 8, hMax: 16, dMin: 10, dMax: 14, wMin: 10, wMax: 16, shop: 0.6, seed: 33, towers: 0 });
    // 医疗区 / 东岸
    fillBlock(905, 1280, 10, 1040, { styles: ['residential', 'shop'], hMin: 12, hMax: 30, dMin: 13, dMax: 19, wMin: 13, wMax: 24, shop: 0.25, seed: 41, towers: 2 });
    fillBlock(905, 1280, -590, -10, { styles: ['residential', 'industrial'], hMin: 10, hMax: 22, dMin: 13, dMax: 18, wMin: 13, wMax: 22, shop: 0.15, seed: 42, towers: 1 });
    // 北环外低密住宅（山脚）
    fillBlock(-420, 120, -760, -610, { styles: ['residential'], hMin: 7, hMax: 13, dMin: 10, dMax: 14, wMin: 10, wMax: 18, shop: 0, seed: 51, edges: 's', towers: 0, core: false });
    fillBlock(130, 900, -760, -610, { styles: ['residential'], hMin: 7, hMax: 13, dMin: 10, dMax: 14, wMin: 10, wMax: 18, shop: 0, seed: 52, edges: 's', towers: 0, core: false });
    fillBlock(905, 1250, -755, -610, { styles: ['industrial'], hMin: 9, hMax: 16, dMin: 14, dMax: 20, wMin: 16, wMax: 26, shop: 0, seed: 53, edges: 's', towers: 0, core: false });
    // 海滨路南侧：西段是栖霞海滩（不再盖楼），只在最西头留一排小店
    fillBlock(-1085, -1010, 1060, 1088, { styles: ['shop'], hMin: 7, hMax: 12, dMin: 9, dMax: 12, wMin: 10, wMax: 16, shop: 0.4, seed: 61, edges: 'n', towers: 0, core: false, dMin: 8, dMax: 10 });
    fillBlock(700, 1250, 1060, 1088, { styles: ['shop', 'residential'], hMin: 8, hMax: 16, dMin: 8, dMax: 11, wMin: 10, wMax: 18, shop: 0.3, seed: 62, edges: 'n', towers: 0, core: false });

    buildParks();
    flushCityBatches(false);

    // ---------- 合并批次为网格 ----------
    function makeEdgeBlendMat() {
      if (C._edgeBlendTex) return new THREE.MeshStandardMaterial({ map: C._edgeBlendTex, transparent: true, depthWrite: false, roughness: 1.0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      // 中间深、两头完全透明：横跨两种材质边界时像泥土/潮痕/阴影一样自然晕开
      var cv = U.canvas(32, 64, function (ctx, w, h) {
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0.00, 'rgba(96,90,76,0)');
        g.addColorStop(0.28, 'rgba(96,90,76,0.07)');
        g.addColorStop(0.50, 'rgba(84,79,66,0.26)');
        g.addColorStop(0.72, 'rgba(96,90,76,0.07)');
        g.addColorStop(1.00, 'rgba(96,90,76,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        var r = U.rng(795);
        for (var i = 0; i < 180; i++) {
          ctx.fillStyle = 'rgba(86,80,64,' + (0.04 + r() * 0.08) + ')';
          ctx.fillRect(r() * w, h * (0.3 + r() * 0.4), 1 + r() * 2, 1 + r() * 1.5);
        }
      });
      C._edgeBlendTex = U.tex(cv, { repeat: [1, 1] });
      return new THREE.MeshStandardMaterial({ map: C._edgeBlendTex, transparent: true, depthWrite: false, roughness: 1.0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    }
    function makePromPave() {
      if (C._promPaveTex) return C._promPaveTex;
      var cv = U.canvas(256, 256, function (ctx, w, h) {
        var r = U.rng(741), n = 2, s = w / n;
        for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
          var v = 172 + Math.floor(r() * 18);
          ctx.fillStyle = 'rgb(' + (v + 3) + ',' + (v - 5) + ',' + (v - 16) + ')';
          ctx.fillRect(i * s, j * s, s, s);
          for (var k = 0; k < 40; k++) { ctx.fillStyle = 'rgba(110,100,86,' + (r() * 0.13) + ')'; ctx.fillRect(i * s + r() * s, j * s + r() * s, 2 + r() * 3, 2); }
        }
        ctx.strokeStyle = 'rgba(92,84,72,.8)'; ctx.lineWidth = 3;
        for (var q = 0; q <= n; q++) { ctx.beginPath(); ctx.moveTo(q * s, 0); ctx.lineTo(q * s, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, q * s); ctx.lineTo(w, q * s); ctx.stroke(); }
      });
      C._promPaveTex = U.tex(cv, { repeat: [1, 1] });
      return C._promPaveTex;
    }
    function makeBoardwalk() {
      if (C._boardwalkTex) return C._boardwalkTex;
      var cv = U.canvas(256, 256, function (ctx, w, h) {
        var r = U.rng(752), n = 8, sw = w / n;
        for (var i = 0; i < n; i++) {
          var v = 128 + Math.floor(r() * 28);
          ctx.fillStyle = 'rgb(' + (v + 34) + ',' + (v - 6) + ',' + (v - 44) + ')';
          ctx.fillRect(i * sw, 0, sw, h);
          ctx.fillStyle = 'rgba(70,44,22,.55)'; ctx.fillRect(i * sw, 0, 2.5, h);
          for (var k = 0; k < 22; k++) { ctx.fillStyle = 'rgba(60,38,18,' + (0.08 + r() * 0.12) + ')'; ctx.fillRect(i * sw + 3 + r() * (sw - 5), r() * h, 1.5, 8 + r() * 30); }
          ctx.fillStyle = 'rgba(40,28,16,.6)'; ctx.fillRect(i * sw + 4, 12 + r() * 40, 2.5, 2.5); ctx.fillRect(i * sw + 4, 150 + r() * 60, 2.5, 2.5);
        }
      });
      C._boardwalkTex = U.tex(cv, { repeat: [1, 1] });
      return C._boardwalkTex;
    }
    function makeSafeMat() {
      if (C._safeMatTex) return C._safeMatTex;
      var cv = U.canvas(256, 256, function (ctx, w, h) {
        var r = U.rng(763), s = 64;
        ctx.fillStyle = '#a85a48'; ctx.fillRect(0, 0, w, h);
        for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
          var v = 150 + Math.floor(r() * 16);
          ctx.fillStyle = 'rgb(' + (v + 22) + ',' + (v - 42) + ',' + (v - 56) + ')';
          ctx.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
          for (var k = 0; k < 20; k++) { ctx.fillStyle = 'rgba(60,36,26,' + (r() * 0.16) + ')'; ctx.fillRect(i * s + r() * s, j * s + r() * s, 2, 2); }
        }
        ctx.strokeStyle = 'rgba(70,44,32,.7)'; ctx.lineWidth = 3;
        for (var q = 0; q <= 4; q++) { ctx.beginPath(); ctx.moveTo(q * s, 0); ctx.lineTo(q * s, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, q * s); ctx.lineTo(w, q * s); ctx.stroke(); }
      });
      C._safeMatTex = U.tex(cv, { repeat: [9, 8] });
      return C._safeMatTex;
    }
    function makeCourtPave() {
      if (C._courtPaveTex) return C._courtPaveTex;
      var cv = U.canvas(256, 256, function (ctx, w, h) {
        ctx.fillStyle = '#a89f90'; ctx.fillRect(0, 0, w, h);
        var r = U.rng(717), n = 4, s = w / n;
        for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
          var v = 158 + Math.floor(r() * 22);
          ctx.fillStyle = 'rgb(' + (v + 6) + ',' + (v - 2) + ',' + (v - 14) + ')';
          ctx.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3);
          for (var k = 0; k < 26; k++) { ctx.fillStyle = 'rgba(90,80,66,' + (r() * 0.14) + ')'; ctx.fillRect(i * s + r() * s, j * s + r() * s, 2, 2); }
        }
        ctx.strokeStyle = 'rgba(96,88,76,.7)'; ctx.lineWidth = 2;
        for (var q = 0; q <= n; q++) { ctx.beginPath(); ctx.moveTo(q * s, 0); ctx.lineTo(q * s, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, q * s); ctx.lineTo(w, q * s); ctx.stroke(); }
      });
      C._courtPaveTex = U.tex(cv, { repeat: [1, 1] });
      return C._courtPaveTex;
    }

    // R62：兜底合并剩余未达阈值的批次，然后把 B 里的空数组引用也释放掉
    flushCityBatches(true);
    Object.keys(B).forEach(function (k) { B[k].length = 0; delete B[k]; });
    _flushFn = null;

    // R72：每页招牌图集合并为一个网格（总 3400+ 招牌 → 个位数 draw call），合并后立刻清空源四边形
    C.groups.signs = [];
    for (var spi = 0; spi < signPages.length; spi++) {
      var spg = signPages[spi];
      if (!spg || !spg.quads.length) continue;
      var signMesh = new THREE.Mesh(U.mergeGeoms(spg.quads), new THREE.MeshBasicMaterial({ map: spg.tex, toneMapped: false }));
      signMesh.name = 'city_signs_p' + spi;
      scene.add(signMesh);
      C.groups.signs.push(signMesh);
      spg.quads.length = 0;
    }

    // R14：原 westBeachSand 大沙板已移除，改由 buildSpecial 里的贴地窄沙带生成（仍命名 westBeachSand）

    // R22：真实楼宇系统统一收尾（真实立面分块 LOD / 真窗真门 / 可进室内）
    if (XF.bld && XF.bld.finish) {
      try { XF.bld.finish(scene, C); } catch (e) { console.error('REALBLD finish failed', e); }
    }
    // 街道家具
    P.init(scene);

    // 天空盒 / 海 由 boot 统一初始化
    C.ready = true;
  };

  function makeShopfrontMat() {
    // 4m × 4.2m 的门脸贴图：大玻璃橱窗 + 门 + 暖色灯光 + 雨棚阴影
    var cv = U.canvas(512, 512, function (ctx, w, h) {
      // 墙面基色
      ctx.fillStyle = '#cfc9bd'; ctx.fillRect(0, 0, w, h);
      var r = U.rng(888);
      // 大橱窗
      var g = ctx.createLinearGradient(0, 120, 0, 380);
      g.addColorStop(0, '#ffe9b0'); g.addColorStop(0.5, '#f4c979'); g.addColorStop(1, '#8a6a44');
      ctx.fillStyle = '#2b2a28'; ctx.fillRect(24, 100, 280, 300);
      ctx.fillStyle = g; ctx.fillRect(34, 110, 260, 280);
      // 橱窗里的货架剪影
      ctx.fillStyle = 'rgba(60,40,20,.55)';
      for (var s = 0; s < 3; s++) { ctx.fillRect(44, 170 + s * 70, 240, 8); for (var b = 0; b < 9; b++) { ctx.fillStyle = 'rgba(' + (60 + r() * 100) + ',' + (40 + r() * 60) + ',' + (30 + r() * 40) + ',.7)'; ctx.fillRect(50 + b * 26, 138 + s * 70 + r() * 8, 16, 26); } }
      // 门
      ctx.fillStyle = '#3a2e24'; ctx.fillRect(330, 90, 150, 340);
      ctx.fillStyle = '#7fb0c4'; ctx.fillRect(344, 108, 122, 250);
      ctx.fillStyle = '#e8c060'; ctx.fillRect(452, 250, 8, 30);
      ctx.fillStyle = '#2b2a28'; ctx.fillRect(330, 372, 150, 58);
      // 橱窗玻璃反光
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath(); ctx.moveTo(60, 110); ctx.lineTo(130, 110); ctx.lineTo(60, 270); ctx.lineTo(60, 110); ctx.fill();
      // 顶部门头底板
      ctx.fillStyle = '#262d33'; ctx.fillRect(0, 0, w, 92);
    });
    var tex = U.tex(cv);
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: 0x33280f, emissiveIntensity: 0.55, emissiveMap: tex });
  }

  // ---------- 地面高度（人行道 / 公园 / 广场抬高）----------
  C.groundHeight = function (x, z) {
    // R46：跨海大桥桥面 + 观景带外挑平台
    if (x >= 1340 && x <= 2100 && Math.abs(z - 250) <= 13.2) return 6.06;
    // R75：桥东端下桥引道（全桥宽）与 3 号岛衔接，不能再落回海床
    if (x > 2100 && x <= 2220 && Math.abs(z - 250) <= 13.2) return 6.06 - ((x - 2100) / 120) * 5.4;
    if (x >= 1372 && x <= 1472 && z >= 227.4 && z <= 237.2) return 6.2;
    var roads = XF.data.roads;
    // 先判车行道：只要在任一条路的车行道内（含十字路口），就是沥青路面 0 高度，不会被另一条路的人行道带抬高
    for (var i = 0; i < roads.length; i++) {
      var r0 = roads[i];
      if (r0.dir === 'ew') {
        if (x >= r0.from && x <= r0.to && Math.abs(z - r0.pos) <= r0.hw) return 0;
      } else {
        if (z >= r0.from && z <= r0.to && Math.abs(x - r0.pos) <= r0.hw) return 0;
      }
    }
    for (var j = 0; j < roads.length; j++) {
      var r = roads[j];
      if (r.dir === 'ew') {
        if (x >= r.from && x <= r.to) {
          var d = Math.abs(z - r.pos);
          if (d > r.hw && d <= r.hw + 4.3) return 0.14;
        }
      } else {
        if (z >= r.from && z <= r.to) {
          var d2 = Math.abs(x - r.pos);
          if (d2 > r.hw && d2 <= r.hw + 4.3) return 0.14;
        }
      }
    }
    for (var p = 0; p < C.parks.length; p++) {
      var pk = C.parks[p];
      if (x > pk.x0 && x < pk.x1 && z > pk.z0 && z < pk.z1) return 0.16;
    }
    var gh = XF.world.terrain.heightAt(x, z);
    // R31：铺装/草坪/栈道等薄板顶面（高于地形时以板面为准）
    if (XF.world.padAt) { var ph = XF.world.padAt(x, z, null, 0.5); if (ph !== null && ph > gh) gh = ph; }
    return gh;
  };
})();
