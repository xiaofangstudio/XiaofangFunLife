/* 小方趣生活 · 程序化材质、街道家具（行道树 / 路灯 / 垃圾桶 / 消防栓 / 长椅）、碰撞体登记 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;

  // ---------- 碰撞体 ----------
  XF.world.colliders = [];
  XF.world.addBox = function (cx, cz, w, d, minY, maxY, tag) {
    XF.world.colliders.push({ type: 'box', minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, minY: minY === undefined ? -2 : minY, maxY: maxY === undefined ? 100 : maxY, tag: tag || '' });
  };
  XF.world.addCircle = function (x, z, r, minY, maxY, tag) {
    XF.world.colliders.push({ type: 'circle', x: x, z: z, r: r, minY: minY === undefined ? -2 : minY, maxY: maxY === undefined ? 100 : maxY, tag: tag || '' });
  };
  // 旋转盒（rot 取 -rotation.y，与 P.resolveXZ 的局部坐标一致）
  XF.world.addObb = function (cx, cz, w, d, rot, minY, maxY, tag) {
    XF.world.colliders.push({ type: 'obb', x: cx, z: cz, w: w, d: d, rot: rot, minY: minY === undefined ? -2 : minY, maxY: maxY === undefined ? 100 : maxY, tag: tag || '' });
  };

  // ---------- 几何批处理 ----------
  function Builder() { this.geoms = []; }
  Builder.prototype.box = function (w, h, d, x, y, z, rotY) {
    var g = new THREE.BoxGeometry(w, h, d);
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z); this.geoms.push(g); return this;
  };
  Builder.prototype.cyl = function (rt, rb, h, seg, x, y, z) {
    var g = new THREE.CylinderGeometry(rt, rb, h, seg || 8);
    g.translate(x, y, z); this.geoms.push(g); return this;
  };
  Builder.prototype.add = function (g, x, y, z, ry) { if (ry) g.rotateY(ry); g.translate(x || 0, y || 0, z || 0); this.geoms.push(g); return this; };
  Builder.prototype.mesh = function (mat, cast, receive) {
    var m = new THREE.Mesh(U.mergeGeoms(this.geoms), mat);
    m.castShadow = !!cast; m.receiveShadow = receive !== false;
    return m;
  };

  // ---------- 材质与贴图 ----------
  var M = {};
  M.build = function () {
    // 沥青
    var c = U.canvas(256, 256, function (ctx, w, h) {
      ctx.fillStyle = '#4d4a44'; ctx.fillRect(0, 0, w, h);
      var r = U.rng(101);
      for (var i = 0; i < 5200; i++) {
        var g = 52 + Math.floor(r() * 42);
        ctx.fillStyle = 'rgba(' + g + ',' + (g + 2) + ',' + (g + 5) + ',' + (0.25 + r() * 0.4) + ')';
        ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
      // 修补裂缝
      ctx.strokeStyle = 'rgba(20,22,25,.35)'; ctx.lineWidth = 1.4;
      for (var k = 0; k < 5; k++) { ctx.beginPath(); var x = r() * w, y = r() * h; ctx.moveTo(x, y); for (var j = 0; j < 6; j++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; ctx.lineTo(x, y); } ctx.stroke(); }
    });
    M.asphalt = new THREE.MeshStandardMaterial({ map: U.tex(c, { repeat: [1, 1] }), roughness: 0.92, metalness: 0.0 });
    M.asphaltWet = new THREE.MeshStandardMaterial({ map: U.tex(c), roughness: 0.35, metalness: 0.15, color: 0x8f98a2 });

    // 人行道地砖
    var sw = U.canvas(256, 256, function (ctx, w, h) {
      ctx.fillStyle = '#a8a294'; ctx.fillRect(0, 0, w, h);
      var r = U.rng(202); var n = 4, s = w / n;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
        var v = 158 + Math.floor(r() * 26);
        ctx.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 10) + ')';
        ctx.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3);
        for (var k = 0; k < 30; k++) { ctx.fillStyle = 'rgba(60,60,60,' + (r() * 0.12) + ')'; ctx.fillRect(i * s + r() * s, j * s + r() * s, 2, 2); }
      }
      ctx.strokeStyle = 'rgba(88,82,72,.65)'; ctx.lineWidth = 2;
      for (var q = 0; q <= n; q++) { ctx.beginPath(); ctx.moveTo(q * s, 0); ctx.lineTo(q * s, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, q * s); ctx.lineTo(w, q * s); ctx.stroke(); }
    });
    M.sidewalk = new THREE.MeshStandardMaterial({ map: U.tex(sw), roughness: 0.88, metalness: 0.0 });

    // 草地（山坡 / 路沿绿化带 / 公园）
    var gs = U.canvas(256, 256, function (ctx, w, h) {
      ctx.fillStyle = '#4a733d'; ctx.fillRect(0, 0, w, h);
      var r = U.rng(303);
      for (var i = 0; i < 6000; i++) {
        var g = 90 + Math.floor(r() * 70);
        ctx.fillStyle = 'rgba(' + Math.floor(g * 0.55) + ',' + g + ',' + Math.floor(g * 0.42) + ',' + (0.3 + r() * 0.4) + ')';
        ctx.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
      }
    });
    M.grass = new THREE.MeshStandardMaterial({ map: U.tex(gs), roughness: 0.95 });
    // R96：远景草皮——与真草同色系的「绿油油」低模草皮（草叶 mesh 在远处降级为它），
    // 不再是发灰的 0xa8bd90 旧底色
    var gs2 = U.canvas(256, 256, function (ctx, w, h) {
      ctx.fillStyle = '#4f8b33'; ctx.fillRect(0, 0, w, h);
      var r = U.rng(311);
      for (var i = 0; i < 7500; i++) {
        var g = 100 + Math.floor(r() * 78);
        ctx.fillStyle = 'rgba(' + Math.floor(g * 0.50) + ',' + g + ',' + Math.floor(g * 0.34) + ',' + (0.30 + r() * 0.42) + ')';
        var bw = 1 + r() * 2.2, bh = 2 + r() * 4.2;
        ctx.fillRect(r() * w, r() * h, bw, bh);
      }
    });
    M.grassFlat = new THREE.MeshStandardMaterial({ map: U.tex(gs2), roughness: 0.95, color: 0x9cc47f });

    // 通用金属 / 深色
    M.metal = new THREE.MeshStandardMaterial({ color: 0x8a9299, roughness: 0.45, metalness: 0.65 });
    M.darkMetal = new THREE.MeshStandardMaterial({ color: 0x2c3238, roughness: 0.5, metalness: 0.5 });
    M.white = new THREE.MeshStandardMaterial({ color: 0xeef1f3, roughness: 0.6 });
    M.red = new THREE.MeshStandardMaterial({ color: 0xc9453c, roughness: 0.6 });
    M.yellow = new THREE.MeshStandardMaterial({ color: 0xe8b93a, roughness: 0.6 });
    M.wood = new THREE.MeshStandardMaterial({ color: 0x9a6a45, roughness: 0.8 });
    M.roofRed = new THREE.MeshStandardMaterial({ color: 0x9c4438, roughness: 0.75 });
    M.roofGrey = new THREE.MeshStandardMaterial({ color: 0x6a7076, roughness: 0.8 });

    // 发光材质
    M.lampOn = new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffe8b8, emissiveIntensity: 2.2, roughness: 0.4 });
    M.signGlow = new THREE.MeshBasicMaterial({ color: 0xffffff });
    M.ledCyan = new THREE.MeshBasicMaterial({ color: 0x7fe9ff });
    M.windowLit = new THREE.MeshBasicMaterial({ color: 0xffdf9a });
  };
  XF.world.mats = M;
  XF.world.Builder = Builder;

  // ---------- 招牌 / 文字贴图 ----------
  M.textTexture = function (text, opts) {
    opts = opts || {};
    var w = opts.w || 512, h = opts.h || 128;
    var c = U.canvas(w, h, function (ctx) {
      var bg = opts.bg || '#1c2833';
      if (opts.bgGrad) { var gr = ctx.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, opts.bgGrad[0]); gr.addColorStop(1, opts.bgGrad[1]); ctx.fillStyle = gr; } else ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      if (opts.border !== false) { ctx.strokeStyle = opts.borderColor || 'rgba(255,255,255,.25)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6); }
      ctx.fillStyle = opts.fg || '#ffffff';
      var fsz = opts.size || 72, fwt = opts.weight || 'bold', fnt = '"Microsoft YaHei", sans-serif';
      ctx.font = fwt + ' ' + fsz + 'px ' + fnt;
      if (opts.fit !== false) { // 自动缩字：文字过长时按宽度等比缩小，避免被纹理裁切
        var tw = ctx.measureText(text).width, maxW = w - 44;
        if (tw > maxW) { fsz = Math.max(12, Math.floor(fsz * maxW / tw)); ctx.font = fwt + ' ' + fsz + 'px ' + fnt; }
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = opts.glow || 'rgba(0,0,0,.55)'; ctx.shadowBlur = opts.glowBlur === undefined ? 10 : opts.glowBlur;
      ctx.fillText(text, w / 2, h / 2 + 4);
    }, false); // R61：文本/配色是闭包变量，不能按函数源码哈希缓存，否则同尺寸招牌全被第一块缓存串字
    return U.tex(c, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
  };

  M.facade = function (key, tone, seed) {
    // 立面贴图工厂（key: residential / office / shop / old / school / hospital / industrial）
    var cacheKey = key + '_' + tone + '_' + (seed || 0);
    if (!M._facadeCache) M._facadeCache = {};
    if (M._facadeCache[cacheKey]) return M._facadeCache[cacheKey];
    var r = U.rng(700 + (seed || 0) + U.hash(cacheKey) % 9000);
    var w = 256, h = 256;
    var PALETTES = {
      residential: [[214, 208, 196], [198, 180, 158], [188, 146, 124], [176, 188, 196], [224, 214, 190], [152, 158, 152]],
      office: [[122, 150, 170], [96, 116, 132], [150, 166, 176], [108, 134, 128], [166, 160, 150], [80, 98, 116]],
      shop: [[196, 190, 180], [176, 122, 106], [140, 160, 150], [206, 196, 170], [120, 130, 140], [168, 150, 130]],
      old: [[176, 164, 146], [150, 140, 128], [160, 122, 106], [132, 136, 132], [190, 178, 152], [122, 112, 102]],
      school: [[226, 214, 190], [212, 198, 170], [236, 224, 204], [220, 206, 182]],
      hospital: [[232, 236, 238], [220, 228, 232], [238, 238, 234]],
      industrial: [[176, 180, 184], [150, 160, 166], [190, 178, 160], [140, 150, 158], [172, 140, 120], [160, 164, 158]],
      // R22：素墙（不画假窗假门）—— 真实 3D 窗框/门洞专用，由 realfacade 另行加真窗真门
      blank: [[234, 236, 238], [224, 228, 232], [240, 234, 222], [214, 220, 224], [198, 204, 208], [228, 212, 196]]
    };
    var pal = PALETTES[key] || [[200, 200, 200]];
    var base = pal[((tone || 0) % pal.length + pal.length) % pal.length];
    var c = U.canvas(w, h, function (ctx) {
      // 底色
      ctx.fillStyle = 'rgb(' + base[0] + ',' + base[1] + ',' + base[2] + ')'; ctx.fillRect(0, 0, w, h);
      // 立面污渍
      for (var i = 0; i < 30; i++) {
        ctx.fillStyle = 'rgba(40,40,40,' + (0.02 + r() * 0.05) + ')';
        var x = r() * w; ctx.fillRect(x, r() * h * 0.4, 1 + r() * 5, 20 + r() * 90);
      }
      if (key === 'blank') {
        // 素墙：只有底色 + 污渍 + 楼层线，绝不画假窗假门（真窗真门由 realfacade 3D 构件负责）
        ctx.fillStyle = 'rgba(60,60,60,.10)'; ctx.fillRect(0, 0, w, 5);
      } else if (key === 'office') {
        // 玻璃幕墙：3x3 玻璃格
        for (var gx = 0; gx < 3; gx++) for (var gy = 0; gy < 3; gy++) {
          var x0 = 8 + gx * 82, y0 = 10 + gy * 82;
          var gr = ctx.createLinearGradient(x0, y0, x0 + 70, y0 + 70);
          var l = 0.55 + r() * 0.35;
          gr.addColorStop(0, 'rgba(' + Math.floor(120 * l) + ',' + Math.floor(170 * l) + ',' + Math.floor(205 * l) + ',1)');
          gr.addColorStop(0.55, 'rgba(' + Math.floor(60 * l) + ',' + Math.floor(102 * l) + ',' + Math.floor(135 * l) + ',1)');
          gr.addColorStop(1, 'rgba(' + Math.floor(38 * l) + ',' + Math.floor(66 * l) + ',' + Math.floor(90 * l) + ',1)');
          ctx.fillStyle = gr; ctx.fillRect(x0, y0, 70, 70);
          ctx.strokeStyle = 'rgba(24,32,40,.85)'; ctx.lineWidth = 3; ctx.strokeRect(x0, y0, 70, 70);
          ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x0 + 6, y0 + 6, 10, 58);
        }
      } else {
        // 每层一扇窗（1 层 = 1 张 tile，平铺）
        var margin = 30, winW = 92, winH = 108, wy = 52;
        var wx = margin + Math.floor(r() * 6);
        // 窗框
        ctx.fillStyle = 'rgba(240,242,244,.9)'; ctx.fillRect(wx - 6, wy - 6, winW + 12, winH + 12);
        var gr2 = ctx.createLinearGradient(wx, wy, wx + winW, wy + winH);
        gr2.addColorStop(0, 'rgba(150,186,210,1)'); gr2.addColorStop(0.5, 'rgba(74,112,140,1)'); gr2.addColorStop(1, 'rgba(44,68,90,1)');
        ctx.fillStyle = gr2; ctx.fillRect(wx, wy, winW, winH);
        ctx.strokeStyle = 'rgba(240,242,244,.92)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(wx + winW / 2, wy); ctx.lineTo(wx + winW / 2, wy + winH); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(wx, wy + winH * 0.42); ctx.lineTo(wx + winW, wy + winH * 0.42); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(wx + 4, wy + 4, 12, winH - 8);
        // 注意：空调外机 / 晾衣杆 / 阳台栏杆曾经画在贴图里，结果每一层、每一栋都一模一样地重复。
        // 现在这些细节全部改成 3D 立面上的独立构件（city.js facadeDetails 按坐标哈希生成），贴图只留干净的墙与窗。
        if (key === 'school') { ctx.fillStyle = 'rgba(200,80,70,.85)'; ctx.fillRect(0, 0, w, 12); }
        if (key === 'hospital') { ctx.fillStyle = 'rgba(70,170,140,.85)'; ctx.fillRect(0, 0, w, 12); }
        if (key === 'industrial') { ctx.strokeStyle = 'rgba(90,96,100,.4)'; for (var l2 = 0; l2 < 12; l2++) { ctx.beginPath(); ctx.moveTo(0, l2 * 22); ctx.lineTo(w, l2 * 22); ctx.stroke(); } }
      }
      // 顶部层线
      ctx.fillStyle = 'rgba(60,60,60,.18)'; ctx.fillRect(0, h - 4, w, 4);
    });
    var tex = U.tex(c);
    M._facadeCache[cacheKey] = tex;
    return tex;
  };

  // ---------- 街道家具（实例化） ----------
  var P = {
    trees: [], lamps: [], bins: [], hydrants: [], benches: [], poles: [],
    _poolLights: [], _lampMesh: null, _bulbMat: null, _treeMesh: null, _trunkMesh: null,
    _treeVis: [], _winterApplied: -1
  };
  XF.world.props = P;

  P.addTree = function (x, z, s, kind) { P.trees.push({ x: x, z: z, s: s || 1, kind: kind || null }); };
  // R96：路灯落位兜底——任何来源的路灯若落在车行道内（|坐标 - 路中心线| < hw），
  // 一律平移到人行道中线（hw + 1.25），杜绝「电线杆子插车道上」。
  P.addLamp = function (x, z, rot) {
    if (XF.data && XF.data.roads) {
      for (var i = 0; i < XF.data.roads.length; i++) {
        var rd = XF.data.roads[i];
        if (rd.dir === 'ew') {
          if (x > rd.from && x < rd.to && Math.abs(z - rd.pos) < rd.hw) z = rd.pos + (z >= rd.pos ? 1 : -1) * (rd.hw + 1.25);
        } else {
          if (z > rd.from && z < rd.to && Math.abs(x - rd.pos) < rd.hw) x = rd.pos + (x >= rd.pos ? 1 : -1) * (rd.hw + 1.25);
        }
      }
    }
    P.lamps.push({ x: x, z: z, rot: rot || 0 });
  };
  P.addBin = function (x, z) { P.bins.push({ x: x, z: z }); };
  P.addHydrant = function (x, z) { P.hydrants.push({ x: x, z: z }); };
  P.addBench = function (x, z, rot) { P.benches.push({ x: x, z: z, rot: rot || 0 }); };

  // ---------- R78：方岛特色树种（榕/樟/松/椰/银杏/红枫/樱花/垂柳）+ 冬季覆雪 / 落叶枯枝 ----------
  function limbG(ax, ay, az, bx, by, bz, r1, r2, seg) {
    var dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.001;
    var g = new THREE.CylinderGeometry(r2, r1, len, seg || 6);
    g.translate(0, len / 2, 0);
    // three r128 的 BufferGeometry 没有 applyQuaternion，直接调会抛
    // TypeError: g.applyQuaternion is not a function 并让整步建城失败（整条街直接不生成）。
    // 这里统一走 Matrix4 旋转，r128 与新版都能用。
    var q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
    g.translate(ax, ay, az);
    return g;
  }
  function blobG(r, x, y, z, sx, sy, sz, seed) {
    var g = new THREE.IcosahedronGeometry(r, 1);
    var p = g.attributes.position, rr = U.rng(seed || 7);
    for (var i = 0; i < p.count; i++) { var k = 0.86 + rr() * 0.28; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    g.computeVertexNormals();
    g.scale(sx || 1, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
    g.translate(x, y, z);
    return g;
  }
  // ---------- R111：高模树工具 ----------
  // 叶簇卡片（整张 UV 铺满一张叶簇贴图）：每簇 2~3 片交叉，团与团之间留缝 → 阳光/天空从缝隙里漏下来
  function leafCardG(w, h, x, y, z, ry, rx) {
    var g = new THREE.PlaneGeometry(w, h);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return g;
  }
  function clusterG(list, w, h, x, y, z, seed, tri) {
    var rr = U.rng(seed || 3);
    var ry = rr() * 6.283, tilt = (rr() - 0.5) * 0.5;
    list.push(leafCardG(w, h, x, y, z, ry, tilt));
    list.push(leafCardG(w, h, x, y, z, ry + 1.57, tilt * 0.5 + (rr() - 0.5) * 0.35));
    if (tri) list.push(leafCardG(w * 0.92, h * 0.92, x, y, z, ry + 0.8, 1.25 + (rr() - 0.5) * 0.3));
  }
  // 在椭球壳上撒叶簇：内圈留空、外缘成团，自然形成透光缝隙
  function canopyG(list, o) {
    var rr = U.rng(o.seed || 1), i;
    var inner = o.inner === undefined ? 0.62 : o.inner;
    for (i = 0; i < o.n; i++) {
      var u = rr() * 2 - 1, a = rr() * 6.283, s = Math.sqrt(Math.max(0, 1 - u * u));
      var k = inner + rr() * (1.06 - inner);
      var px = Math.cos(a) * s * o.rx * k, py = u * o.ry * k, pz = Math.sin(a) * s * o.rz * k;
      var sz = o.w0 + rr() * (o.w1 - o.w0);
      clusterG(list, sz, sz * (o.hRatio || 0.95), o.cx + px, o.cy + py, o.cz + pz, (o.seed || 1) * 97 + i, o.tri !== false);
    }
  }
  // 棕榈羽状叶：底在原点朝 +Y 伸展，rotateX 后向 +Z 垂落
  function frondCardG(len, w, bx, by, bz, ang, droop) {
    var g = new THREE.PlaneGeometry(w, len);
    g.translate(0, len / 2, 0);
    g.rotateX(Math.PI * 0.5 + droop);
    g.rotateY(ang);
    g.translate(bx, by, bz);
    return g;
  }
  // 垂柳丝：从 (x,yTop,z) 垂下一条长叶帘（双面）
  function strandG(w, h, x, yTop, z, ry, lean) {
    var g = new THREE.PlaneGeometry(w, h);
    g.translate(0, -h / 2, 0);
    if (lean) g.rotateX(lean);
    if (ry) g.rotateY(ry);
    g.translate(x, yTop, z);
    return g;
  }
  // —— 叶簇贴图（灰度 + 透明通道：主渲染用 map 的 alpha，阴影深度用 alphaMap 的绿通道，做镂空树影）——
  function leafTex(draw) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 256;
    var c = cv.getContext('2d'); c.clearRect(0, 0, 256, 256);
    draw(c);
    var t = new THREE.CanvasTexture(cv);
    t.anisotropy = 4; t.needsUpdate = true;
    return t;
  }
  function gs(v) { v = Math.round(v); return 'rgb(' + v + ',' + v + ',' + v + ')'; }
  function ovalLeaf(c, x, y, ang, len, wid, v) {
    c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = gs(v);
    c.beginPath(); c.ellipse(0, 0, len, wid, 0, 0, 6.283); c.fill(); c.restore();
  }
  function texBroad(n, len, wid, seed, twigs) {
    return leafTex(function (c) {
      var rr = U.rng(seed);
      if (twigs) {
        c.strokeStyle = gs(140); c.lineWidth = 3; c.lineCap = 'round';
        for (var t = 0; t < 4; t++) { var a0 = t / 4 * 6.283 + rr(); c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(a0) * 86, 128 + Math.sin(a0) * 86); c.stroke(); }
      }
      for (var i = 0; i < n; i++) {
        var a = rr() * 6.283, d = Math.sqrt(rr()) * 102, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
        ovalLeaf(c, x, y, rr() * 6.283, len * (0.8 + rr() * 0.45), wid * (0.8 + rr() * 0.45), 172 + rr() * 83);
      }
    });
  }
  function texGinkgo() {
    return leafTex(function (c) {
      var rr = U.rng(503);
      for (var i = 0; i < 22; i++) {
        var a = rr() * 6.283, d = Math.sqrt(rr()) * 96, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = 15 + rr() * 10, v = 185 + rr() * 70;
        c.save(); c.translate(x, y); c.rotate(rr() * 6.283); c.fillStyle = gs(v);
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -0.74, -0.05); c.arc(0, 0, r, 0.05, 0.74); c.closePath(); c.fill();
        c.strokeStyle = gs(v - 45); c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, r * 0.3); c.stroke();
        c.restore();
      }
    });
  }
  function texMaple() {
    return leafTex(function (c) {
      var rr = U.rng(504);
      for (var i = 0; i < 20; i++) {
        var a = rr() * 6.283, d = Math.sqrt(rr()) * 94, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = 17 + rr() * 10, v = 175 + rr() * 80;
        c.save(); c.translate(x, y); c.rotate(rr() * 6.283); c.fillStyle = gs(v);
        c.beginPath();
        for (var k = 0; k < 5; k++) {
          var a2 = -Math.PI / 2 + (k - 2) * 0.84, a3 = a2 + 0.38, l = k === 2 ? r : (k === 1 || k === 3 ? r * 0.86 : r * 0.62);
          c.lineTo(Math.cos(a2 - 0.3) * r * 0.3, Math.sin(a2 - 0.3) * r * 0.3);
          c.lineTo(Math.cos(a2) * l, Math.sin(a2) * l);
          c.lineTo(Math.cos(a3) * r * 0.34, Math.sin(a3) * r * 0.34);
        }
        c.closePath(); c.fill(); c.restore();
      }
    });
  }
  function texSakura() {
    return leafTex(function (c) {
      var rr = U.rng(505);
      for (var i = 0; i < 10; i++) { var a = rr() * 6.283, d = Math.sqrt(rr()) * 88; ovalLeaf(c, 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, rr() * 6.283, 15, 6, 118 + rr() * 40); }
      for (var j = 0; j < 40; j++) {
        var a2 = rr() * 6.283, d2 = Math.sqrt(rr()) * 102, x = 128 + Math.cos(a2) * d2, y = 128 + Math.sin(a2) * d2, r = 9.5 + rr() * 6.5, v = 205 + rr() * 50;
        c.save(); c.translate(x, y); c.rotate(rr() * 6.283);
        for (var p = 0; p < 5; p++) { c.save(); c.rotate(p / 5 * 6.283); c.fillStyle = gs(v); c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.34, r * 0.52, 0, 0, 6.283); c.fill(); c.restore(); }
        c.fillStyle = gs(138); c.beginPath(); c.arc(0, 0, r * 0.16, 0, 6.283); c.fill(); c.restore();
      }
    });
  }
  function texPine() {
    return leafTex(function (c) {
      var rr = U.rng(506); c.lineCap = 'round';
      for (var f = 0; f < 5; f++) {
        var bx = 68 + (f % 2) * 118 + (rr() - 0.5) * 22, by = 148 + (f >= 2 ? 62 : 0) + (rr() - 0.5) * 22;
        var base = -Math.PI / 2 + (rr() - 0.5) * 1.5;
        for (var n = 0; n < 36; n++) {
          var a = base + (n / 35 - 0.5) * 1.9 + (rr() - 0.5) * 0.12, len = 52 + rr() * 46;
          c.strokeStyle = gs(165 + rr() * 88); c.lineWidth = 3.8 + rr() * 1.6;
          c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(a) * len, by + Math.sin(a) * len); c.stroke();
        }
      }
    });
  }
  function texPalm() {
    return leafTex(function (c) {
      c.lineCap = 'round';
      c.strokeStyle = gs(150); c.lineWidth = 7; c.beginPath(); c.moveTo(128, 252); c.quadraticCurveTo(132, 130, 124, 12); c.stroke();
      for (var i = 0; i < 18; i++) {
        var t = i / 17, y = 246 - t * 230, x = 128 + Math.sin(t * 2.4) * 5;
        var len = 106 * Math.sin(Math.PI * (0.1 + t * 0.88)) + 20, v = 160 + (i % 3) * 20 + t * 28;
        [-1, 1].forEach(function (sg) {
          c.fillStyle = gs(v);
          c.beginPath();
          c.moveTo(x, y - 11);
          c.quadraticCurveTo(x + sg * len * 0.5, y - 3, x + sg * len, y + 30 + len * 0.32);
          c.quadraticCurveTo(x + sg * len * 0.55, y + 32, x + sg * 4, y + 14);
          c.closePath(); c.fill();
        });
      }
    });
  }
  function texWillow() {
    return leafTex(function (c) {
      c.lineCap = 'round';
      c.strokeStyle = gs(150); c.lineWidth = 3; c.beginPath(); c.moveTo(128, 0); c.quadraticCurveTo(118, 128, 132, 252); c.stroke();
      var rr = U.rng(508);
      for (var i = 0; i < 56; i++) {
        var t = i / 55, y = 6 + t * 242, x = 128 - Math.sin(t * 3.1) * 10 + (i % 2 ? 1 : -1) * 6;
        var sg = i % 2 ? 1 : -1, len = 26 + rr() * 14, ang = Math.PI / 2 + sg * (0.5 + rr() * 0.32);
        ovalLeaf(c, x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5, ang, len * 0.5, 6.2, 180 + rr() * 72);
      }
    });
  }
  function pickTreeKind(x, z, s) {
    var h = Math.abs(Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453) % 1;
    var rr = Math.sqrt(Math.pow(x / 1020, 2) + Math.pow((z - 340) / 880, 2));
    if (rr > 0.82) {
      if (h < 0.36) return 'pine';
      if (h < 0.68) return 'palm';
      if (h < 0.93) return 'camphor';
      return 'maple';
    }
    if (s >= 1.3) { if (h < 0.42) return 'banyan'; if (h < 0.78) return 'camphor'; if (h < 0.9) return 'ginkgo'; return 'maple'; }
    if (h < 0.36) return 'camphor';
    if (h < 0.44) return 'banyan';
    if (h < 0.60) return 'ginkgo';
    if (h < 0.75) return 'maple';
    if (h < 0.89) return 'sakura';
    return 'willow';
  }
  var TREE_KINDS = {
    camphor: { decid: false, c0: [0.13, 0.31, 0.13], c1: [0.30, 0.53, 0.23], bark: [[0.24, 0.19, 0.14], [0.34, 0.27, 0.19]], texFn: function () { return texBroad(34, 17, 7.5, 501, true); }, build: function (p) {
      // 香樟：直主干 + 根盘 + 6 主枝 12 侧枝，圆冠分团留缝
      p.trunk.push(limbG(0, 0, 0, 0.06, 3.2, 0.04, 0.28, 0.19, 10));
      p.trunk.push(limbG(0.06, 3.2, 0.04, 0, 4.35, 0, 0.19, 0.11, 9));
      [[1, 0.2], [-1, -0.3], [0.3, 1], [-0.4, -0.9]].forEach(function (d) {
        p.trunk.push(limbG(0, 0.55, 0, d[0] * 0.62, 0.02, d[1] * 0.62, 0.1, 0.15, 6));
      });
      for (var i = 0; i < 6; i++) {
        var a = i / 6 * 6.283 + 0.35, ex = Math.cos(a) * 2.05, ez = Math.sin(a) * 2.05, ey = 4.35 + (i % 2) * 0.5, sy = 3.15 + (i % 3) * 0.3;
        p.trunk.push(limbG(0, sy, 0, ex, ey, ez, 0.11, 0.04, 7));
        p.trunk.push(limbG(ex * 0.55, sy + (ey - sy) * 0.55, ez * 0.55, ex * 1.28 + Math.cos(a + 1.1) * 0.5, ey + 0.55, ez * 1.28 + Math.sin(a + 1.1) * 0.5, 0.045, 0.018, 5));
        p.trunk.push(limbG(ex * 0.6, sy + (ey - sy) * 0.6, ez * 0.6, ex * 1.2 + Math.cos(a - 1.0) * 0.55, ey + 0.4, ez * 1.2 + Math.sin(a - 1.0) * 0.55, 0.04, 0.016, 5));
      }
      canopyG(p.leaf, { cx: 0, cy: 5.05, cz: 0, rx: 2.55, ry: 1.22, rz: 2.55, n: 30, w0: 1.55, w1: 2.05, seed: 111, tri: true });
      [[0, 5.95, 0, 1.5], [1.3, 5.6, 0.5, 1.1], [-1.3, 5.65, -0.5, 1.1], [0.3, 5.55, 1.3, 1.0], [-0.4, 5.6, -1.3, 1.0]].forEach(function (q, i) {
        p.snow.push(blobG(q[3], q[0], q[1], q[2], 1.05, 0.32, 1.05, 120 + i));
      });
    } },
    banyan: { decid: false, c0: [0.10, 0.30, 0.12], c1: [0.25, 0.47, 0.19], bark: [[0.22, 0.18, 0.13], [0.33, 0.27, 0.19]], texFn: function () { return texBroad(52, 12, 5.2, 502, true); }, build: function (p) {
      // 榕树：粗壮主干 + 板根 + 宽大伞形冠 + 垂生气根
      p.trunk.push(limbG(0, 0, 0, 0, 2.9, 0, 0.52, 0.34, 12));
      p.trunk.push(limbG(0, 2.9, 0, 0.05, 3.9, 0.05, 0.34, 0.2, 10));
      for (var r0 = 0; r0 < 5; r0++) { var ra = r0 / 5 * 6.283 + 0.3; p.trunk.push(limbG(0, 1.0, 0, Math.cos(ra) * 1.05, 0.02, Math.sin(ra) * 1.05, 0.2, 0.26, 7)); }
      for (var i = 0; i < 6; i++) {
        var a = i / 6 * 6.283 + 0.2, ex = Math.cos(a) * 3.1, ez = Math.sin(a) * 3.1, ey = 4.35 + (i % 2) * 0.35, sy = 3.0 + (i % 3) * 0.25;
        p.trunk.push(limbG(0, sy, 0, ex, ey, ez, 0.2, 0.06, 8));
        p.trunk.push(limbG(ex * 0.55, sy + (ey - sy) * 0.55, ez * 0.55, ex * 1.34, ey + 0.32, ez * 1.34, 0.07, 0.025, 6));
        p.trunk.push(limbG(ex * 0.6, sy + (ey - sy) * 0.6, ez * 0.6, ex * 1.15 + Math.cos(a + 1.2) * 0.8, ey + 0.2, ez * 1.15 + Math.sin(a + 1.2) * 0.8, 0.06, 0.022, 6));
      }
      var rr = U.rng(131);
      for (var k = 0; k < 18; k++) {
        var ka = rr() * 6.283, kd = 1.5 + rr() * 2.3, sx = Math.cos(ka) * kd, sz = Math.sin(ka) * kd, sy2 = 4.5 - rr() * 0.25;
        var ey2 = rr() < 0.55 ? 0.03 : (0.7 + rr() * 1.5);
        p.trunk.push(limbG(sx, sy2, sz, sx + (rr() - 0.5) * 0.25, ey2, sz + (rr() - 0.5) * 0.25, 0.035, 0.02, 5));
      }
      canopyG(p.leaf, { cx: 0, cy: 5.0, cz: 0, rx: 4.0, ry: 0.92, rz: 4.0, n: 38, w0: 1.75, w1: 2.35, seed: 132, tri: true });
      [[0, 5.85, 0, 1.9], [2.2, 5.62, 1.0, 1.4], [-2.3, 5.6, 0.8, 1.4], [0.8, 5.62, -2.2, 1.3], [-1.0, 5.6, 2.2, 1.3]].forEach(function (q, i) {
        p.snow.push(blobG(q[3], q[0], q[1], q[2], 1.05, 0.28, 1.05, 140 + i));
      });
    } },
    pine: { decid: false, c0: [0.08, 0.26, 0.15], c1: [0.19, 0.42, 0.22], bark: [[0.25, 0.16, 0.11], [0.37, 0.25, 0.17]], texFn: function () { return texPine(); }, build: function (p) {
      // 松树：高直主干 + 5 层轮生枝 + 松针簇（针叶卡之间透光）
      p.trunk.push(limbG(0, 0, 0, 0.05, 3.3, 0.02, 0.25, 0.16, 10));
      p.trunk.push(limbG(0.05, 3.3, 0.02, 0.02, 6.5, -0.03, 0.16, 0.06, 9));
      [[1, 0.1], [-0.9, -0.3], [0.2, 0.9]].forEach(function (d) { p.trunk.push(limbG(0, 0.4, 0, d[0] * 0.5, 0.02, d[1] * 0.5, 0.08, 0.13, 6)); });
      var rr = U.rng(151);
      var tiers = [[2.55, 1.85, 6], [3.45, 1.7, 6], [4.35, 1.45, 5], [5.2, 1.15, 5], [5.95, 0.82, 4]];
      tiers.forEach(function (t, ti) {
        var n = t[2];
        for (var i = 0; i < n; i++) {
          var a = i / n * 6.283 + ti * 0.55 + rr() * 0.15, L = t[1] * (0.86 + rr() * 0.28);
          var ex = Math.cos(a) * L, ez = Math.sin(a) * L, ey = t[0] + 0.18 + rr() * 0.15;
          p.trunk.push(limbG(0.02, t[0], -0.01, ex, ey, ez, 0.065, 0.022, 5));
          clusterG(p.leaf, 1.15, 0.95, ex * 0.96, ey + 0.12, ez * 0.96, 160 + ti * 13 + i, true);
          clusterG(p.leaf, 0.95, 0.8, ex * 0.62, ey - 0.02, ez * 0.62, 260 + ti * 13 + i, false);
        }
        p.snow.push(blobG(t[1] * 0.52, 0, t[0] + 0.34, 0, 1.1, 0.26, 1.1, 170 + ti));
      });
      clusterG(p.leaf, 0.95, 0.85, 0.02, 6.62, -0.02, 169, true);
      p.snow.push(blobG(0.55, 0.02, 6.82, -0.02, 1, 0.32, 1, 179));
    } },
    palm: { decid: false, c0: [0.17, 0.41, 0.15], c1: [0.34, 0.58, 0.24], bark: [[0.36, 0.30, 0.22], [0.48, 0.40, 0.30]], texFn: function () { return texPalm(); }, build: function (p) {
      // 椰子树：弯曲带节环纹的树干 + 12 片羽状大叶（双层卡片）+ 椰果
      var bx = 0, by = 0, seg = 8;
      for (var i = 0; i < seg; i++) {
        var t0 = i / seg, t1 = (i + 1) / seg;
        var nx = 0.85 * Math.pow(t1, 1.75), ny = 6.5 * t1;
        var cx0 = 0.85 * Math.pow(t0, 1.75), cy0 = 6.5 * t0;
        var rA = 0.25 - i * 0.011, rB = 0.24 - i * 0.011;
        p.trunk.push(limbG(cx0, cy0, 0, nx, ny, 0, i % 2 ? rA * 0.93 : rA, i % 2 ? rB : rB * 1.06, 9));
        bx = nx; by = ny;
      }
      for (var f = 0; f < 14; f++) {
        var ang = f / 14 * 6.283 + (f % 2) * 0.22, droop = 0.05 + (f % 3) * 0.17 + (f >= 9 ? 0.14 : 0);
        var len = 2.85 + (f % 2) * 0.3, w = 1.4 + (f % 3) * 0.1;
        p.leaf.push(frondCardG(len, w, bx, by, 0, ang, droop));
        p.leaf.push(frondCardG(len * 0.94, w * 0.8, bx, by, 0, ang + 0.3, droop + 0.12));
      }
      for (var f2 = 0; f2 < 3; f2++) p.leaf.push(frondCardG(1.5, 0.62, bx, by, 0, f2 / 3 * 6.283 + 0.6, -0.42));
      p.trunk.push(blobG(0.18, bx + 0.2, by - 0.32, 0.08, 1, 1, 1, 181));
      p.trunk.push(blobG(0.16, bx - 0.18, by - 0.34, -0.1, 1, 1, 1, 182));
      p.trunk.push(blobG(0.15, bx - 0.02, by - 0.36, 0.2, 1, 1, 1, 183));
      p.snow.push(blobG(0.95, bx, by + 0.34, 0, 1.05, 0.3, 1.05, 184));
    } },
    ginkgo: { decid: true, c0: [0.60, 0.43, 0.10], c1: [0.82, 0.64, 0.19], bark: [[0.30, 0.25, 0.18], [0.42, 0.35, 0.25]], texFn: function () { return texGinkgo(); }, build: function (p) {
      // 银杏：直主干 + 上扬枝 + 柱状卵形金黄冠（扇形叶簇）；冬季露出细枝
      p.trunk.push(limbG(0, 0, 0, 0.04, 4.6, 0.02, 0.22, 0.11, 10));
      [[1, 0.2], [-0.9, -0.3], [0.1, -1]].forEach(function (d) { p.trunk.push(limbG(0, 0.4, 0, d[0] * 0.45, 0.02, d[1] * 0.45, 0.08, 0.12, 6)); });
      for (var i = 0; i < 8; i++) {
        var a = i / 8 * 6.283 + 0.4, ex = Math.cos(a) * 1.32, ez = Math.sin(a) * 1.32, sy = 2.4 + i * 0.28, ey = 4.9 + (i % 3) * 0.5;
        p.trunk.push(limbG(0.03, sy, 0.01, ex, ey, ez, 0.08, 0.03, 6));
        p.bare.push(limbG(ex * 0.6, sy + (ey - sy) * 0.6, ez * 0.6, ex * 1.25 + Math.cos(a + 1) * 0.35, ey + 0.5, ez * 1.25 + Math.sin(a + 1) * 0.35, 0.032, 0.012, 5));
        p.bare.push(limbG(ex * 0.65, sy + (ey - sy) * 0.65, ez * 0.65, ex * 1.15 + Math.cos(a - 0.9) * 0.4, ey + 0.35, ez * 1.15 + Math.sin(a - 0.9) * 0.4, 0.028, 0.01, 5));
      }
      canopyG(p.leaf, { cx: 0, cy: 5.15, cz: 0, rx: 1.5, ry: 1.9, rz: 1.5, n: 32, w0: 1.35, w1: 1.75, seed: 191, tri: true });
      [[0, 6.85, 0, 1.15], [0.7, 5.9, 0.4, 0.9], [-0.7, 5.95, -0.4, 0.9]].forEach(function (q, i) { p.snow.push(blobG(q[3], q[0], q[1], q[2], 1.05, 0.3, 1.05, 192 + i)); });
    } },
    maple: { decid: true, c0: [0.48, 0.11, 0.08], c1: [0.80, 0.27, 0.14], bark: [[0.26, 0.22, 0.17], [0.38, 0.32, 0.24]], texFn: function () { return texMaple(); }, build: function (p) {
      // 红枫：短主干分 4 枝、层叠宽冠、掌状红叶簇
      p.trunk.push(limbG(0, 0, 0, 0.08, 2.3, 0, 0.2, 0.13, 10));
      [[1.35, 3.85, 0.4], [-1.25, 3.95, -0.35], [0.25, 4.0, 1.3], [-0.3, 3.75, -1.25]].forEach(function (q, i) {
        var sy = 2.2 + i * 0.06;
        p.trunk.push(limbG(0.08, sy, 0, q[0], q[1], q[2], 0.1, 0.04, 7));
        p.trunk.push(limbG(q[0] * 0.5, sy + (q[1] - sy) * 0.5, q[2] * 0.5, q[0] * 1.3 + (i % 2 ? 0.4 : -0.4), q[1] + 0.42, q[2] * 1.3 + (i % 2 ? -0.35 : 0.35), 0.045, 0.018, 5));
        p.bare.push(limbG(q[0] * 0.6, sy + (q[1] - sy) * 0.55, q[2] * 0.6, q[0] * 1.25, q[1] + 0.55, q[2] * 1.25, 0.035, 0.012, 5));
        p.bare.push(limbG(q[0] * 0.66, sy + (q[1] - sy) * 0.6, q[2] * 0.66, q[0] * 1.1 + 0.45, q[1] + 0.35, q[2] * 1.1 - 0.4, 0.03, 0.01, 5));
      });
      canopyG(p.leaf, { cx: 0.05, cy: 4.25, cz: 0, rx: 2.35, ry: 1.0, rz: 2.35, n: 34, w0: 1.4, w1: 1.85, seed: 201, tri: true });
      [[0.1, 5.2, 0, 1.3], [1.3, 4.8, 0.4, 1.0], [-1.25, 4.85, -0.35, 1.0], [0.25, 4.75, 1.25, 0.95]].forEach(function (q, i) { p.snow.push(blobG(q[3], q[0], q[1], q[2], 1.05, 0.3, 1.05, 202 + i)); });
    } },
    sakura: { decid: true, c0: [0.76, 0.38, 0.48], c1: [0.96, 0.66, 0.74], bark: [[0.24, 0.18, 0.17], [0.36, 0.28, 0.26]], texFn: function () { return texSakura(); }, build: function (p) {
      // 樱花：矮干 5 大枝横展，宽而扁的粉色花云（五瓣花簇卡）
      p.trunk.push(limbG(0, 0, 0, 0.05, 2.1, 0, 0.19, 0.13, 10));
      for (var i = 0; i < 5; i++) {
        var a = i / 5 * 6.283 + 0.3, ex = Math.cos(a) * 2.05, ez = Math.sin(a) * 2.05, ey = 3.25 + (i % 2) * 0.42, sy = 1.75 + (i % 2) * 0.2;
        p.trunk.push(limbG(0.05, sy, 0, ex, ey, ez, 0.095, 0.035, 7));
        p.trunk.push(limbG(ex * 0.55, sy + (ey - sy) * 0.55, ez * 0.55, ex * 1.25 + Math.cos(a + 1.1) * 0.45, ey + 0.35, ez * 1.25 + Math.sin(a + 1.1) * 0.45, 0.042, 0.016, 5));
        p.bare.push(limbG(ex * 0.6, sy + (ey - sy) * 0.55, ez * 0.6, ex * 1.22, ey + 0.5, ez * 1.22, 0.032, 0.012, 5));
        p.bare.push(limbG(ex * 0.62, sy + (ey - sy) * 0.6, ez * 0.62, ex * 1.05 + 0.4, ey + 0.32, ez * 1.05 - 0.4, 0.028, 0.01, 5));
      }
      canopyG(p.leaf, { cx: 0, cy: 3.72, cz: 0, rx: 2.6, ry: 0.92, rz: 2.6, n: 36, w0: 1.4, w1: 1.85, seed: 211, tri: true });
      [[0, 4.5, 0, 1.45], [1.4, 4.2, 0.5, 1.05], [-1.4, 4.25, -0.5, 1.05], [0.3, 4.15, 1.4, 0.95]].forEach(function (q, i) { p.snow.push(blobG(q[3], q[0], q[1], q[2], 1.05, 0.3, 1.05, 212 + i)); });
    } },
    willow: { decid: true, c0: [0.27, 0.47, 0.19], c1: [0.48, 0.66, 0.30], bark: [[0.26, 0.23, 0.16], [0.38, 0.34, 0.24]], texFn: function () { return texWillow(); }, build: function (p) {
      // 垂柳：斜干 + 拱枝 + 顶部小冠 + 24 条垂挂叶帘（帘间透光）
      p.trunk.push(limbG(0, 0, 0, 0.32, 3.3, 0.1, 0.25, 0.15, 10));
      p.trunk.push(limbG(0.32, 3.3, 0.1, 0.3, 4.3, 0.1, 0.15, 0.08, 9));
      for (var i = 0; i < 6; i++) {
        var a = i / 6 * 6.283 + 0.25, ex = 0.3 + Math.cos(a) * 1.65, ez = 0.1 + Math.sin(a) * 1.65, ey = 4.35 + (i % 2) * 0.28, sy = 3.3 + (i % 3) * 0.25;
        p.trunk.push(limbG(0.3, sy, 0.1, ex, ey, ez, 0.08, 0.03, 6));
        p.bare.push(limbG(ex * 0.72, sy + (ey - sy) * 0.72, ez * 0.72, ex + Math.cos(a) * 0.35, ey + 0.15, ez + Math.sin(a) * 0.35, 0.028, 0.01, 5));
      }
      canopyG(p.leaf, { cx: 0.3, cy: 4.55, cz: 0.1, rx: 1.75, ry: 0.46, rz: 1.75, n: 22, w0: 1.35, w1: 1.75, seed: 221, tri: false });
      var rr = U.rng(222);
      for (var s = 0; s < 28; s++) {
        var sa = s / 28 * 6.283 + rr() * 0.2, sr = 0.75 + rr() * 1.45;
        var sx = 0.3 + Math.cos(sa) * sr, sz = 0.1 + Math.sin(sa) * sr, sy2 = 4.35 - (sr - 0.75) * 0.28;
        p.leaf.push(strandG(0.86, 2.6 + rr() * 0.6, sx, sy2, sz, rr() * 6.283, (rr() - 0.5) * 0.16));
      }
      p.snow.push(blobG(1.3, 0.3, 4.98, 0.1, 1.05, 0.3, 1.05, 223));
    } }
  };

  // R111：高模树模板外供（卫星岛/其它模块复用同一套分树种高模树；按树种缓存模板再 clone + 缩放）
  P._treeTpl = {};
  P.makeTreeMesh = function (kind, s) {
    var kd = TREE_KINDS[kind] ? kind : 'camphor';
    var def = TREE_KINDS[kd], tpl = P._treeTpl[kd];
    if (!tpl) {
      var parts = { trunk: [], leaf: [], snow: [], bare: [] };
      def.build(parts);
      tpl = new THREE.Group();
      var bark = def.bark || [[0.24, 0.19, 0.14], [0.36, 0.28, 0.2]];
      if (parts.trunk.length) {
        var tm = new THREE.Mesh(U.mergeGeoms(parts.trunk), new THREE.MeshStandardMaterial({ color: new THREE.Color((bark[0][0] + bark[1][0]) / 2, (bark[0][1] + bark[1][1]) / 2, (bark[0][2] + bark[1][2]) / 2), roughness: 0.92 }));
        tm.castShadow = true; tm.receiveShadow = true; tpl.add(tm);
      }
      if (parts.leaf.length) {
        var ltex = def.texFn ? def.texFn() : null;
        var lm = new THREE.MeshStandardMaterial({ color: new THREE.Color((def.c0[0] + def.c1[0]) / 2, (def.c0[1] + def.c1[1]) / 2, (def.c0[2] + def.c1[2]) / 2), roughness: 0.88, metalness: 0, side: THREE.DoubleSide, map: ltex, alphaMap: ltex, alphaTest: 0.42 });
        lm.name = 'tree_leaf_' + kd;
        var lmesh = new THREE.Mesh(U.mergeGeoms(parts.leaf), lm);
        lmesh.castShadow = true; lmesh.receiveShadow = true; tpl.add(lmesh);
      }
      P._treeTpl[kd] = tpl;
    }
    var g = tpl.clone();
    g.scale.setScalar(s || 1);
    return g;
  };

  P._applyTreeWinter = function (w) {
    var snowy = (w || 0) >= 0.32, vis = P._treeVis;
    for (var i = 0; i < vis.length; i++) {
      var v = vis[i];
      if (v.decid) {
        if (v.leaf) { v.leaf.visible = !snowy; v.leaf.userData.ownerHidden = snowy; }
        if (v.bare) { v.bare.visible = snowy; v.bare.userData.ownerHidden = !snowy; }
        if (v.snow) { v.snow.visible = snowy; v.snow.userData.ownerHidden = !snowy; }
      } else {
        if (v.leaf) { v.leaf.userData.ownerHidden = false; }
        if (v.snow) { v.snow.visible = snowy; v.snow.userData.ownerHidden = !snowy; }
      }
    }
  };

  P.init = function (scene) {
    M.build();
    if (P._initObjs && P._initObjs.length) {
      for (var oi = 0; oi < P._initObjs.length; oi++) {
        var oo = P._initObjs[oi];
        if (oo.parent) oo.parent.remove(oo);
        if (oo.dispose) { try { oo.dispose(); } catch (e0) {} }
        if (oo.geometry && oo.geometry.dispose) { try { oo.geometry.dispose(); } catch (e1) {} }
      }
    }
    P._initObjs = [];
    P._poolLights = [];
    P._treeMesh = null;
    function addKeep(o) { if (o) { scene.add(o); P._initObjs.push(o); } return o; }

    // R78：分树种实例化（树干 / 叶冠 / 覆雪 / 冬季枯枝）
    if (P.trees.length) {
      var grouped = {}, order = [], t, tr;
      for (t = 0; t < P.trees.length; t++) {
        tr = P.trees[t];
        var kd = (tr.kind && TREE_KINDS[tr.kind]) ? tr.kind : pickTreeKind(tr.x, tr.z, tr.s || 1);
        tr.kind = kd;
        if (!grouped[kd]) { grouped[kd] = []; order.push(kd); }
        grouped[kd].push(tr);
      }
      // R111：树干按树种上色（instanceColor），叶冠改用各树种的灰度叶簇贴图（alphaTest 镂空，透光 + 镂空树影）
      var trunkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
      var snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f6fb, roughness: 0.82 });
      var bareMat = new THREE.MeshStandardMaterial({ color: 0x5a4332, roughness: 0.92 });
      var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), e = new THREE.Euler();
      var col = new THREE.Color();
      P._treeVis = [];
      order.forEach(function (key) {
        var def = TREE_KINDS[key], list = grouped[key];
        var parts = { trunk: [], leaf: [], snow: [], bare: [] };
        def.build(parts);
        function inst(geoms, mat, useColor, c0, c1, cast) {
          if (!geoms.length) return null;
          var geo = U.mergeGeoms(geoms);
          for (var g = 0; g < geoms.length; g++) { if (geoms[g].dispose) geoms[g].dispose(); }
          var im = new THREE.InstancedMesh(geo, mat, list.length);
          im.castShadow = !!cast; im.receiveShadow = true;
          for (var i = 0; i < list.length; i++) {
            var tt = list[i], sc = tt.s || 1;
            var h = Math.abs(Math.sin(tt.x * 12.9898 + tt.z * 78.233 + sc * 37.719) * 43758.5453) % 1;
            e.set(0, h * 6.283, 0); q.setFromEuler(e);
            m4.compose(p3.set(tt.x, 0, tt.z), q, s3.set(sc, sc, sc));
            im.setMatrixAt(i, m4);
            if (useColor) {
              var u = ((h * 97.13) % 1 + 1) % 1;
              col.setRGB(c0[0] + (c1[0] - c0[0]) * u, c0[1] + (c1[1] - c0[1]) * u, c0[2] + (c1[2] - c0[2]) * u);
              im.setColorAt(i, col);
            }
          }
          im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
          addKeep(im);
          return im;
        }
        var bark = def.bark || [[0.24, 0.19, 0.14], [0.36, 0.28, 0.2]];
        var trunkMesh = inst(parts.trunk, trunkMat, true, bark[0], bark[1], true);
        var leafMesh = null;
        if (parts.leaf.length) {
          var ltex = def.texFn ? def.texFn() : null;
          var leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0, side: THREE.DoubleSide, map: ltex, alphaMap: ltex, alphaTest: 0.42 });
          leafMat.name = 'tree_leaf_' + key;
          leafMesh = inst(parts.leaf, leafMat, true, def.c0, def.c1, true);
        }
        var snowMesh = inst(parts.snow, snowMat, false, null, null, false);
        var bareMesh = inst(parts.bare, bareMat, false, null, null, false);
        if (snowMesh) snowMesh.visible = false;
        if (bareMesh) bareMesh.visible = false;
        P._treeVis.push({ decid: def.decid, leaf: leafMesh, snow: snowMesh, bare: bareMesh });
        if (!P._treeMesh) P._treeMesh = leafMesh;
      });
      P._winterApplied = -1;
      var S0 = XF.world.seasons;
      P._winterApplied = S0 ? (S0.winter || 0) : 0;
      P._applyTreeWinter(P._winterApplied);
    }

    // 路灯：灯杆合并 + 灯头实例化发光
    if (P.lamps.length) {
      var b = new Builder(), bulbs = [], n = P.lamps.length;
      for (var l = 0; l < n; l++) {
        var lp = P.lamps[l];
        // 灯杆（竖直）、横臂、底座
        b.cyl(0.07, 0.11, 6.4, 6, lp.x, 3.2, lp.z);
        b.box(0.09, 0.09, 1.5, lp.x, 6.35, lp.z, lp.rot);
        var ox = Math.sin(lp.rot || 0) * 0, oz = 0;
        // 灯头位置（沿朝向偏 0.7m）
        var hx = lp.x + Math.sin(lp.rot || 0) * 0.72, hz = lp.z + Math.cos(lp.rot || 0) * 0.72;
        bulbs.push({ x: hx, z: hz, y: 6.26 });
      }
      var poleMesh = b.mesh(M.darkMetal, true, false);
      addKeep(poleMesh);
      var bulbGeo = new THREE.BoxGeometry(0.34, 0.12, 0.62);
      var bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff1cc });
      var bulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, n);
      var mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ss = new THREE.Vector3(1, 1, 1), pp = new THREE.Vector3();
      var ee = new THREE.Euler();
      for (var k2 = 0; k2 < n; k2++) {
        ee.set(0, P.lamps[k2].rot || 0, 0); qq.setFromEuler(ee);
        mm.compose(pp.set(bulbs[k2].x, bulbs[k2].y, bulbs[k2].z), qq, ss);
        bulbMesh.setMatrixAt(k2, mm);
      }
      bulbMesh.instanceMatrix.needsUpdate = true;
      addKeep(bulbMesh);
      P._bulbMat = bulbMat; P._lampMesh = bulbMesh;
      // R90c：路灯地面光斑（实例化加色贴地光晕，全城路灯都有暖黄光影，不依赖点光上限）
      (function () {
        var cv = document.createElement('canvas'); cv.width = cv.height = 128;
        var cx = cv.getContext('2d');
        var gr = cx.createRadialGradient(64, 64, 2, 64, 64, 62);
        gr.addColorStop(0, 'rgba(255,244,214,0.95)');
        gr.addColorStop(0.22, 'rgba(255,226,170,0.62)');
        gr.addColorStop(0.55, 'rgba(255,205,140,0.24)');
        gr.addColorStop(1, 'rgba(255,190,120,0)');
        cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
        var gtex = new THREE.CanvasTexture(cv);
        gtex.encoding = THREE.sRGBEncoding;
        var glowMat = new THREE.MeshBasicMaterial({ map: gtex, color: 0xffd7a2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        var gg = new THREE.PlaneGeometry(1, 1); gg.rotateX(-Math.PI / 2);
        var glowMesh = new THREE.InstancedMesh(gg, glowMat, n);
        glowMesh.frustumCulled = false; glowMesh.renderOrder = 3; glowMesh.visible = false;
        var gm = new THREE.Matrix4(), gq = new THREE.Quaternion(), gp = new THREE.Vector3(), gs = new THREE.Vector3();
        var T = XF.world && XF.world.terrain;
        for (var gi = 0; gi < n; gi++) {
          var gl = P.lamps[gi];
          var ox2 = Math.sin(gl.rot || 0) * 0.55, oz2 = Math.cos(gl.rot || 0) * 0.55;
          var gy2 = (T && T.heightAt) ? T.heightAt(gl.x + ox2, gl.z + oz2) : 0;
          // 路面/人行道铺装抬在地形之上（约 0.2），光斑要贴在铺装表面而不是沉在底下
          gm.compose(gp.set(gl.x + ox2, gy2 + 0.27, gl.z + oz2), gq, gs.set(15.0, 1, 15.0));
          glowMesh.setMatrixAt(gi, gm);
        }
        glowMesh.instanceMatrix.needsUpdate = true;
        addKeep(glowMesh);
        P._lampGlow = glowMesh; P._lampGlowMat = glowMat;
      })();
      // 点光源池（夜间跟随玩家）
      for (var pl = 0; pl < 4; pl++) {
        var light = new THREE.PointLight(0xffd39a, 0, 26, 1.8);
        light.visible = false;
        addKeep(light); P._poolLights.push(light);
      }
    }

    // 垃圾桶 / 消防栓（简单合并）
    if (P.bins.length) {
      var bb = new Builder();
      for (var bi = 0; bi < P.bins.length; bi++) {
        var bn = P.bins[bi];
        bb.cyl(0.28, 0.24, 0.82, 8, bn.x, 0.56, bn.z);
        bb.cyl(0.31, 0.31, 0.06, 8, bn.x, 1.0, bn.z);
      }
      addKeep(bb.mesh(new THREE.MeshStandardMaterial({ color: 0x3f6f57, roughness: 0.7 }), true, false));
    }
    if (P.hydrants.length) {
      var hb = new Builder();
      for (var hi = 0; hi < P.hydrants.length; hi++) {
        var hy = P.hydrants[hi];
        hb.cyl(0.11, 0.13, 0.62, 8, hy.x, 0.46, hy.z);
        hb.box(0.34, 0.1, 0.1, hy.x, 0.56, hy.z);
      }
      addKeep(hb.mesh(M.red, true, false));
    }
    if (P.benches.length) {
      var bn2 = new Builder();
      for (var bj = 0; bj < P.benches.length; bj++) {
        var be = P.benches[bj];
        bn2.box(1.7, 0.08, 0.46, be.x, 0.46, be.z, be.rot);
        bn2.box(1.7, 0.42, 0.07, be.x + Math.sin(be.rot || 0) * 0.22, 0.72, be.z + Math.cos(be.rot || 0) * 0.22, be.rot);
        bn2.box(0.08, 0.44, 0.4, be.x + Math.cos(be.rot || 0) * 0.7, 0.22, be.z - Math.sin(be.rot || 0) * 0.7, be.rot);
        bn2.box(0.08, 0.44, 0.4, be.x - Math.cos(be.rot || 0) * 0.7, 0.22, be.z + Math.sin(be.rot || 0) * 0.7, be.rot);
      }
      addKeep(bn2.mesh(M.wood, true, false));
    }

    // R10：街道家具补全碰撞体（树 / 路灯 / 垃圾桶 / 消防栓 / 长椅），不再能穿过去
    var W = XF.world;
    for (var ct = 0; ct < P.trees.length; ct++) { var tt = P.trees[ct]; W.addCircle(tt.x, tt.z, Math.max(0.28, 0.34 * (tt.s || 1)), 0, 4.6, 'tree'); }
    for (var cl = 0; cl < P.lamps.length; cl++) { var ll = P.lamps[cl]; W.addCircle(ll.x, ll.z, 0.2, 0, 6.4, 'lamp'); }
    for (var cb = 0; cb < P.bins.length; cb++) { var bnn = P.bins[cb]; W.addCircle(bnn.x, bnn.z, 0.33, 0, 1.1, 'bin'); }
    for (var ch = 0; ch < P.hydrants.length; ch++) { var hy2 = P.hydrants[ch]; W.addCircle(hy2.x, hy2.z, 0.2, 0, 0.9, 'hydrant'); }
    for (var cbe = 0; cbe < P.benches.length; cbe++) { var be2 = P.benches[cbe]; W.addObb(be2.x, be2.z, 1.75, 0.55, -(be2.rot || 0), 0, 1.0, 'bench'); }
  };

  // 每帧：夜间点光源跟随最近路灯
  P.update = function (dt, playerPos) {
    var S = XF.world.seasons, w = S ? (S.winter || 0) : 0;
    if (w !== P._winterApplied) { P._winterApplied = w; P._applyTreeWinter(w); }
    if (!P._poolLights.length) return;
    var night = XF.sky && XF.sky.state ? XF.sky.state.night : 0;
    var lights = P._poolLights, lps = P.lamps;
    if (P._lampGlowMat) {
      var gv = night > 0.22;
      P._lampGlow.visible = gv;
      if (gv) P._lampGlowMat.opacity = Math.min(1, (night - 0.18) * 0.92);
    }
    if (night < 0.25) { for (var i = 0; i < lights.length; i++) { lights[i].intensity = 0; lights[i].visible = false; } return; }
    // R70：白天直接早退，夜里也只按 4Hz 重选最近灯位（原来每帧全灯位距离排序）
    P._lampT = (P._lampT || 0) + dt;
    if (P._lampT < 0.25) return;
    P._lampT = 0;
    // 找最近的 4 盏灯
    var best = [];
    for (var j = 0; j < lps.length; j++) {
      var d = U.dist2(lps[j].x, lps[j].z, playerPos.x, playerPos.z);
      if (d < 1296) best.push({ d: d, l: lps[j] });
    }
    best.sort(function (a, b) { return a.d - b.d; });
    for (var k = 0; k < lights.length; k++) {
      if (k < best.length) {
        // R90c：修复池灯 visible 一直为 false 从未生效的 bug；强度/半径按「路灯暖黄光池」调（旧 R89 把 0.55 误写进衰减注释）
        var lox = Math.sin(best[k].l.rot || 0) * 0.55, loz = Math.cos(best[k].l.rot || 0) * 0.55;
        lights[k].position.set(best[k].l.x + lox, 6.0, best[k].l.z + loz);
        lights[k].intensity = 3.0 * night;
        lights[k].distance = 28;
        lights[k].visible = true;
      } else { lights[k].intensity = 0; lights[k].visible = false; }
    }
    if (P._bulbMat) {
      var c = 0.55 + night * 0.45;
      P._bulbMat.color.setRGB(c, c * 0.94, c * 0.8);
    }
  };
})();