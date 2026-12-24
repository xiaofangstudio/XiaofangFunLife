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
    M.grassFlat = new THREE.MeshStandardMaterial({ map: U.tex(gs), roughness: 0.95, color: 0xa8bd90 });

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
    _poolLights: [], _lampMesh: null, _bulbMat: null, _treeMesh: null, _trunkMesh: null
  };
  XF.world.props = P;

  P.addTree = function (x, z, s) { P.trees.push({ x: x, z: z, s: s || 1 }); };
  P.addLamp = function (x, z, rot) { P.lamps.push({ x: x, z: z, rot: rot || 0 }); };
  P.addBin = function (x, z) { P.bins.push({ x: x, z: z }); };
  P.addHydrant = function (x, z) { P.hydrants.push({ x: x, z: z }); };
  P.addBench = function (x, z, rot) { P.benches.push({ x: x, z: z, rot: rot || 0 }); };

  P.init = function (scene) {
    M.build();

    // 行道树（树冠 + 树干，实例化）
    if (P.trees.length) {
      var canopyGeo = new THREE.IcosahedronGeometry(1.0, 1);
      // 把球揉成团状
      var cp = canopyGeo.attributes.position;
      var rr = U.rng(55);
      for (var i = 0; i < cp.count; i++) {
        var k = 0.82 + rr() * 0.36;
        cp.setXYZ(i, cp.getX(i) * k, cp.getY(i) * k * 0.92, cp.getZ(i) * k);
      }
      canopyGeo.computeVertexNormals();
      var canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, flatShading: true });
      var canopy = new THREE.InstancedMesh(canopyGeo, canopyMat, P.trees.length);
      canopy.castShadow = false; canopy.receiveShadow = true;
      var trunkGeo = new THREE.CylinderGeometry(0.13, 0.2, 1, 6); trunkGeo.translate(0, 0.5, 0);
      var trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.9 });
      var trunk = new THREE.InstancedMesh(trunkGeo, trunkMat, P.trees.length);
      trunk.castShadow = false;
      var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), e = new THREE.Euler();
      var col = new THREE.Color();
      for (var t = 0; t < P.trees.length; t++) {
        var tr = P.trees[t], sc = tr.s;
        var th = 3.15 * sc;
        e.set(0, (t * 1.7) % 6.28, 0); q.setFromEuler(e);
        m4.compose(p3.set(tr.x, th * 0.96, tr.z), q, s3.set(1.9 * sc, 1.55 * sc, 1.9 * sc));
        canopy.setMatrixAt(t, m4);
        var g = 0.36 + ((t * 37) % 10) / 40;
        col.setRGB(0.16 + 0.08 * g, 0.34 + 0.16 * g, 0.14 + 0.05 * g);
        canopy.setColorAt(t, col);
        m4.compose(p3.set(tr.x, 0, tr.z), q, s3.set(sc, th, sc));
        trunk.setMatrixAt(t, m4);
      }
      canopy.instanceMatrix.needsUpdate = true; if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
      trunk.instanceMatrix.needsUpdate = true;
      scene.add(canopy); scene.add(trunk);
      P._treeMesh = canopy;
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
      scene.add(poleMesh);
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
      scene.add(bulbMesh);
      P._bulbMat = bulbMat; P._lampMesh = bulbMesh;
      // 点光源池（夜间跟随玩家）
      for (var pl = 0; pl < 4; pl++) {
        var light = new THREE.PointLight(0xffd9a0, 0, 22, 2);
        light.visible = false;
        scene.add(light); P._poolLights.push(light);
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
      scene.add(bb.mesh(new THREE.MeshStandardMaterial({ color: 0x3f6f57, roughness: 0.7 }), true, false));
    }
    if (P.hydrants.length) {
      var hb = new Builder();
      for (var hi = 0; hi < P.hydrants.length; hi++) {
        var hy = P.hydrants[hi];
        hb.cyl(0.11, 0.13, 0.62, 8, hy.x, 0.46, hy.z);
        hb.box(0.34, 0.1, 0.1, hy.x, 0.56, hy.z);
      }
      scene.add(hb.mesh(M.red, true, false));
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
      scene.add(bn2.mesh(M.wood, true, false));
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
    if (!P._poolLights.length) return;
    var night = XF.sky && XF.sky.state ? XF.sky.state.night : 0;
    var lights = P._poolLights, lps = P.lamps;
    if (night < 0.25) { for (var i = 0; i < lights.length; i++) lights[i].intensity = 0; return; }
    // R70：白天直接早退，夜里也只按 4Hz 重选最近灯位（原来每帧全灯位距离排序）
    P._lampT = (P._lampT || 0) + dt;
    if (P._lampT < 0.25) return;
    P._lampT = 0;
    // 找最近的 4 盏灯
    var best = [];
    for (var j = 0; j < lps.length; j++) {
      var d = U.dist2(lps[j].x, lps[j].z, playerPos.x, playerPos.z);
      if (d < 900) best.push({ d: d, l: lps[j] });
    }
    best.sort(function (a, b) { return a.d - b.d; });
    for (var k = 0; k < lights.length; k++) {
      if (k < best.length) {
        lights[k].position.set(best[k].l.x, 6.0, best[k].l.z);
        lights[k].intensity = 18 * night;
        lights[k].distance = 20;
      } else lights[k].intensity = 0;
    }
    if (P._bulbMat) {
      var c = 0.55 + night * 0.45;
      P._bulbMat.color.setRGB(c, c * 0.94, c * 0.8);
    }
  };
})();