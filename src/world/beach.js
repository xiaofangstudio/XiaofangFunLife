/* 小方趣生活 · 栖霞海滩生活玩法：赶海夹海货、钓鱼、水桶容量、稀有度图鉴、渔具屋
 * 设计目标：玩法入口就在小方家后院外的栖霞海滩；所有模型程序化认真建模；
 * 手持最多 3 只，拿水桶最多 50 只；夹取/咬钩/收线都有明确提示；海货分 普通/稀有/史诗/传说 四级。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  var B = (XF.world.beach = {});

  function G() { return XF.game; }
  function P() { return XF.player; }
  function terrainH(x, z) { return XF.world.terrain && XF.world.terrain.heightAt ? XF.world.terrain.heightAt(x, z) : 0; }
  function toast(html, gold) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(html, gold); }
  function tip(txt, ms) { if (XF.ui && XF.ui.hud && XF.ui.hud.tip) XF.ui.hud.tip(txt, ms || 4200); }
  function sfx(n) { try { if (XF.audio && XF.audio.ready && XF.audio.sfx) XF.audio.sfx(n); } catch (e) { } }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  var RARITY = {
    '普通': { key: 'common', color: '#5d7a8c', tint: 'rgba(93,122,140,.16)', exp: 8, star: 1 },
    '稀有': { key: 'rare', color: '#1687c9', tint: 'rgba(22,135,201,.14)', exp: 18, star: 2 },
    '史诗': { key: 'epic', color: '#7748d0', tint: 'rgba(119,72,208,.14)', exp: 38, star: 3 },
    '传说': { key: 'legend', color: '#c47a08', tint: 'rgba(196,122,8,.16)', exp: 80, star: 4 }
  };
  var RARITY_ORDER = ['传说', '史诗', '稀有', '普通'];
  B.RARITY = RARITY;

  var FORAGE_IDS = ['clam', 'crab', 'mussel', 'whelk', 'shell', 'oyster', 'abalone', 'seahorse', 'pearl'];
  var KINDS = {
    sand_hole: { name: '沙洞', verb: '夹沙洞', bonus: 0, desc: '沙洞冒泡泡，底下藏着花蛤', table: ['clam', 'clam', 'clam', 'mussel', 'whelk', 'shell'] },
    crab_rock: { name: '礁石缝', verb: '夹礁石缝', bonus: 0.5, desc: '小螃蟹举着钳子躲在石缝边', table: ['crab', 'crab', 'mussel', 'oyster', 'whelk', 'abalone'] },
    tide_pool: { name: '潮池', verb: '夹潮池', bonus: 1.2, desc: '退潮留下的小水洼，常有稀客', table: ['starfish', 'shell', 'whelk', 'crab', 'oyster', 'abalone', 'seahorse'] },
    pearl_rock: { name: '蛎礁', verb: '撬蛎礁', bonus: 2.0, desc: '牡蛎和鲍鱼附着的深色礁石', table: ['oyster', 'oyster', 'mussel', 'whelk', 'abalone', 'abalone', 'pearl'] },
    shell_patch: { name: '贝壳滩', verb: '夹贝壳', bonus: 0.4, desc: '湿沙上散落着漂亮贝壳', table: ['shell', 'shell', 'whelk', 'clam'] }
  };
  // 把潮池表里的占位符换成真实贝壳（不引入新 id）
  KINDS.tide_pool.table = ['shell', 'whelk', 'crab', 'oyster', 'abalone', 'seahorse', 'shell'];

  // ===================== 状态 =====================
  B.state = function () {
    var g = G(); if (!g || !g.state) return { hasTools: false, activeTool: 'none', bucketEquipped: false, catches: [], caught: {}, best: {}, exp: 0, sold: 0 };
    var s = g.state.beach;
    if (!s || typeof s !== 'object') {
      s = g.state.beach = { hasTools: false, activeTool: 'none', bucketEquipped: false, catches: [], caught: {}, best: {}, exp: 0, sold: 0 };
    }
    if (!s.catches) s.catches = [];
    if (!s.caught) s.caught = {};
    if (!s.best) s.best = {};
    if (s.exp === undefined) s.exp = 0;
    if (s.sold === undefined) s.sold = 0;
    if (!s.activeTool) s.activeTool = 'none';
    if (s.hasTools === undefined) s.hasTools = false;
    if (s.bucketEquipped === undefined) s.bucketEquipped = false;
    return s;
  };
  B.levelInfo = function (exp) {
    var lv = 1, need = 80, rem = exp || 0;
    while (rem >= need) { rem -= need; lv++; need = Math.round(need * 1.38); }
    return { lv: lv, cur: rem, need: need };
  };
  B.capacity = function () { return B.state().bucketEquipped ? 50 : 3; };

  // ===================== 材质与工具函数 =====================
  var M = null;
  function initMats() {
    if (M) return;
    function sm(c, r, e, ei, extra) { var p = { color: c, roughness: r === undefined ? 0.8 : r, metalness: 0.02 }; if (e) { p.emissive = e; p.emissiveIntensity = ei || 0.4; } if (extra) for (var k in extra) p[k] = extra[k]; return new THREE.MeshStandardMaterial(p); }
    M = {
      sand: sm(0xc8a468, 0.96), sandDark: sm(0x9a7748, 0.95), sandWet: sm(0x8d6f47, 0.9),
      rock: sm(0x68737b, 0.92), rockDark: sm(0x4c565e, 0.94), rockLight: sm(0x8b959b, 0.9),
      hole: sm(0x2f261b, 1.0), water: new THREE.MeshStandardMaterial({ color: 0x43b9db, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.68 }),
      bubble: new THREE.MeshBasicMaterial({ color: 0xd9f6ff, transparent: true, opacity: 0.58, depthWrite: false }),
      shellPink: sm(0xf4b6c2, 0.7), shellCream: sm(0xf3e6cc, 0.72), shellBlue: sm(0x8bc9e6, 0.68), shellPurple: sm(0xb59ad8, 0.68),
      crab: sm(0xe9693e, 0.62), crabDark: sm(0xbf4a26, 0.66), eye: new THREE.MeshBasicMaterial({ color: 0x12161c }),
      algae: sm(0x3f8d5b, 0.88), star: sm(0xf28a54, 0.7), pearl: sm(0xf3f6ff, 0.25, 0x9fc6ff, 0.45),
      wood: sm(0x9a6d42, 0.88), woodDark: sm(0x6e4b2d, 0.9), woodLight: sm(0xc59764, 0.85),
      metal: sm(0xaeb8c0, 0.35, null, 0, { metalness: 0.6 }), metalDark: sm(0x4d5962, 0.4, null, 0, { metalness: 0.55 }),
      orange: sm(0xf07b2f, 0.55), blue: sm(0x2b93d6, 0.5, 0x0b385c, 0.25), blueLight: sm(0x69c9ef, 0.5),
      white: sm(0xf4f8fb, 0.62), rope: sm(0xbfa982, 0.9), red: sm(0xe85a4f, 0.6),
      glass: new THREE.MeshStandardMaterial({ color: 0xcdeeff, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.42 })
    };
  }
  function RB(w, h, d, r, mat) { var m = new THREE.Mesh(XF.actors.roundedBox(w, h, d, r || Math.min(w, h, d) * 0.18, 2), mat); m.castShadow = true; m.receiveShadow = true; return m; }
  function box(w, h, d, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = true; m.receiveShadow = true; return m; }
  function cyl(rt, rb, h, seg, mat) { var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat); m.castShadow = true; m.receiveShadow = true; return m; }
  function sphere(r, mat, sx, sy, sz, seg) { var m = new THREE.Mesh(new THREE.SphereGeometry(r, seg || 12, Math.max(6, Math.round((seg || 12) * 0.7))), mat); m.scale.set(sx || 1, sy || 1, sz || 1); m.castShadow = true; return m; }
  function addAt(parent, m, x, y, z) { m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m; }
  function makeLabelTexture(lines, w, h, bg, fg, accent) {
    var cv = document.createElement('canvas'); cv.width = w || 512; cv.height = h || 128;
    var c = cv.getContext('2d');
    c.fillStyle = bg || '#123a54'; c.fillRect(0, 0, cv.width, cv.height);
    c.strokeStyle = accent || '#55d3f2'; c.lineWidth = 8; c.strokeRect(8, 8, cv.width - 16, cv.height - 16);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    var arr = Array.isArray(lines) ? lines : [lines];
    arr.forEach(function (t, i) {
      c.fillStyle = i === 0 ? (fg || '#ffffff') : '#a7e6f7';
      c.font = (i === 0 ? 'bold ' : '') + Math.round(cv.height * (arr.length > 1 ? (i === 0 ? 0.42 : 0.22) : 0.5)) + 'px "Microsoft YaHei", sans-serif';
      c.fillText(t, cv.width / 2, cv.height * (arr.length > 1 ? (i === 0 ? 0.38 : 0.73) : 0.52));
    });
    var tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
    return tex;
  }

  // ===================== 场景与全局变量 =====================
  var scene = null, spots = [], fishingSpots = [], jumps = [], kioskPos = { x: -570, z: 1118 };
  var bobber = null, lineMesh = null, ripples = [], fishJumpMesh = null, splashParts = [];
  var actorTools = null, rigTongs = null, rigRod = null, rigBucket = null, rigHands = null;
  var viewRig = null, viewTongs = null, viewRod = null, viewBucket = null;
  var tongsTipL = null, tongsTipR = null, rodTipWorldObj = null, rodTipViewObj = null;
  var ringGeoCache = null;

  B.debug = { spots: spots, fishingSpots: fishingSpots };

  // 沿着沙滩找地形高度约等于 target 的 z
  function shoreZAt(x, target) {
    var best = 1280, bd = 1e9;
    for (var z = 1225; z <= 1420; z += 1.25) {
      var d = Math.abs(terrainH(x, z) - target);
      if (d < bd) { bd = d; best = z; }
    }
    return best;
  }

  // ===================== 赶海点建模 =====================
  function makeBubble(spot, vis, x, y, z) {
    var m = sphere(0.055, M.bubble, 1, 1, 1, 8); m.castShadow = false; m.position.set(x, y, z); vis.add(m);
    spot.bubbles.push({ m: m, base: y, ph: Math.random(), sp: rnd(0.45, 0.85) });
  }
  function makeShell(vis, x, z, s, mat, ry) {
    var g = new THREE.Group();
    var d = sphere(0.17 * s, mat, 1, 0.5, 0.86, 12); d.position.y = 0.055 * s; g.add(d);
    var hinge = RB(0.1 * s, 0.07 * s, 0.07 * s, 0.025 * s, mat); hinge.position.set(0, 0.04 * s, -0.14 * s); g.add(hinge);
    var rib1 = box(0.018 * s, 0.045 * s, 0.26 * s, mat); rib1.position.y = 0.13 * s; rib1.castShadow = false; g.add(rib1);
    g.position.set(x, 0.03, z); g.rotation.y = ry || 0; vis.add(g); return g;
  }
  function makeStarfish(vis, x, z, s) {
    var g = new THREE.Group();
    for (var i = 0; i < 5; i++) {
      var arm = RB(0.13 * s, 0.06 * s, 0.42 * s, 0.04 * s, M.star);
      var a = i / 5 * Math.PI * 2;
      arm.position.set(Math.sin(a) * 0.16 * s, 0.035 * s, Math.cos(a) * 0.16 * s); arm.rotation.y = a; g.add(arm);
    }
    var c = sphere(0.11 * s, M.star, 1, 0.5, 1, 10); c.position.y = 0.055 * s; g.add(c);
    g.position.set(x, 0.03, z); vis.add(g); return g;
  }
  function makeCrab(vis, x, z, s) {
    var g = new THREE.Group(); g.position.set(x, 0.04, z); vis.add(g);
    var body = RB(0.34 * s, 0.2 * s, 0.26 * s, 0.08 * s, M.crab); body.position.y = 0.14 * s; g.add(body);
    var under = sphere(0.19 * s, M.crabDark, 1.1, 0.35, 0.9, 10); under.position.y = 0.06 * s; g.add(under);
    [-1, 1].forEach(function (sg) {
      var stalk = cyl(0.018 * s, 0.018 * s, 0.12 * s, 6, M.crabDark); stalk.position.set(sg * 0.09 * s, 0.27 * s, 0.06 * s); g.add(stalk);
      var eye = sphere(0.042 * s, M.eye, 1, 1, 1, 8); eye.position.set(sg * 0.09 * s, 0.34 * s, 0.07 * s); eye.castShadow = false; g.add(eye);
    });
    var claws = [];
    [-1, 1].forEach(function (sg) {
      var cg = new THREE.Group(); cg.position.set(sg * 0.19 * s, 0.13 * s, 0.12 * s); g.add(cg);
      var arm = cyl(0.045 * s, 0.05 * s, 0.2 * s, 6, M.crab); arm.rotation.z = sg * 1.0; arm.rotation.x = -0.3; arm.position.set(sg * 0.08 * s, 0.04 * s, 0.09 * s); cg.add(arm);
      var p1 = RB(0.13 * s, 0.09 * s, 0.16 * s, 0.04 * s, M.crab); p1.position.set(sg * 0.16 * s, 0.175 * s, 0.22 * s); cg.add(p1);
      var p2 = RB(0.06 * s, 0.05 * s, 0.13 * s, 0.02 * s, M.crabDark); p2.position.set(sg * 0.12 * s, 0.22 * s, 0.3 * s); p2.rotation.y = -sg * 0.45; cg.add(p2);
      claws.push(cg);
    });
    g.userData.claws = claws; g.userData.body = body;
    [-1, 1].forEach(function (sg) {
      [-0.06, 0.05].forEach(function (zz, i) {
        var leg = cyl(0.022 * s, 0.016 * s, 0.2 * s, 5, M.crabDark); leg.rotation.z = sg * 1.15; leg.rotation.y = i ? 0.3 : -0.3; leg.position.set(sg * 0.22 * s, 0.08 * s, zz * s); g.add(leg);
      });
    });
    return g;
  }

  function newForageSpot(i, x, z, kind) {
    initMats();
    var gy = Math.max(terrainH(x, z), -0.86);
    var grp = new THREE.Group(); grp.position.set(x, gy, z); grp.rotation.y = rnd(0, 6.28); scene.add(grp);
    var meta = KINDS[kind];
    var spot = { id: i, kind: kind, x: x, z: z, y: gy, alive: true, respawn: 0, group: grp, vis: null, bubbles: [], jets: [], targets: [], ring: null, meta: meta, bonus: meta.bonus, crabRig: null, ph: rnd(0, 6) };
    var vis = new THREE.Group(); grp.add(vis); spot.vis = vis;
    var ringMat = new THREE.MeshBasicMaterial({ color: 0x35d4f5, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.005, 40), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.075; grp.add(ring); spot.ring = ring;
    var ring2Mat = new THREE.MeshBasicMaterial({ color: 0xb8f1ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    var ring2 = new THREE.Mesh(new THREE.RingGeometry(0.60, 0.645, 32), ring2Mat); ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.072; grp.add(ring2); spot.ring2 = ring2;

    if (kind === 'sand_hole') {
      var mound = sphere(1, M.sand, 1.18, 0.24, 0.94, 14); mound.position.y = 0.015; vis.add(mound);
      var rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.06, 6, 16), M.sandDark); rim.rotation.x = Math.PI / 2; rim.position.y = 0.15; rim.castShadow = false; vis.add(rim);
      var hole = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), M.hole); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.155; vis.add(hole);
      // 洞里探出的蛤蜊水管 / 小贝壳尖
      var sip = cyl(0.04, 0.055, 0.13, 6, M.crab); sip.position.set(0.06, 0.2, 0.02); sip.rotation.z = -0.25; vis.add(sip);
      spot.targets.push(sip);
      // 考据：小方趣生活1 第41章 / 小方趣生活2 第99章 / 小方趣生活3 第122章 蛏子洞喷水柱
      var jet = cyl(0.028, 0.05, 0.34, 6, M.bubble); jet.position.set(-0.09, 0.32, -0.05); jet.castShadow = false; vis.add(jet);
      var jetTop = sphere(0.07, M.bubble, 1, 0.7, 1, 8); jetTop.position.set(-0.09, 0.52, -0.05); vis.add(jetTop);
      spot.jets.push({ m: jet, top: jetTop, base: 0.32, ph: Math.random() });
      makeBubble(spot, vis, -0.05, 0.24, 0.06); makeBubble(spot, vis, 0.09, 0.27, -0.03); makeBubble(spot, vis, 0.01, 0.3, 0.08);
    } else if (kind === 'crab_rock') {
      var r1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), M.rock); r1.scale.set(1.05, 0.72, 0.95); r1.position.set(-0.42, 0.23, -0.24); r1.rotation.y = 0.5; r1.castShadow = true; r1.receiveShadow = true; vis.add(r1);
      var r2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), M.rockDark); r2.scale.set(0.9, 0.8, 1.0); r2.position.set(-0.92, 0.16, 0.08); r2.rotation.y = 1.1; r2.castShadow = true; vis.add(r2);
      var r3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), M.rockLight); r3.scale.set(1.1, 0.65, 0.9); r3.position.set(-0.36, 0.12, 0.36); r3.rotation.y = 2.2; r3.castShadow = true; vis.add(r3);
      for (var a = 0; a < 3; a++) { var al = cyl(0.03, 0.012, rnd(0.4, 0.62), 5, M.algae); al.position.set(-0.7 + a * 0.13, 0.34, -0.32 + a * 0.08); al.rotation.z = rnd(-0.3, 0.3); al.rotation.x = rnd(-0.25, 0.25); vis.add(al); }
      var cr = makeCrab(vis, 0.30, 0.44, 1.28); spot.crabRig = cr; spot.targets.push(cr);
      makeBubble(spot, vis, 0.12, 0.30, 0.42); makeBubble(spot, vis, -0.05, 0.34, 0.34);
    } else if (kind === 'tide_pool') {
      var base = new THREE.Mesh(new THREE.CircleGeometry(1.1, 28), M.sandWet); base.rotation.x = -Math.PI / 2; base.position.y = 0.028; base.receiveShadow = true; vis.add(base);
      var pool = new THREE.Mesh(new THREE.CircleGeometry(0.92, 28), M.water); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.05; vis.add(pool);
      for (var st = 0; st < 11; st++) {
        var ang = st / 11 * Math.PI * 2 + 0.2;
        var rad = 0.98 + (st % 2) * 0.1;
        var stone = new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(0.16, 0.25), 0), st % 3 ? M.rock : M.rockDark);
        stone.position.set(Math.cos(ang) * rad, 0.09, Math.sin(ang) * rad); stone.scale.y = rnd(0.55, 0.85); stone.rotation.y = ang * 2; stone.castShadow = true; vis.add(stone);
      }
      var sf = makeStarfish(vis, -0.18, 0.12, 0.95); sf.position.y = 0.055; vis.add(sf);
      var sh1 = makeShell(vis, 0.36, -0.2, 0.85, M.shellPink, 0.4); sh1.position.y = 0.055; spot.targets.push(sh1);
      makeBubble(spot, vis, 0.1, 0.08, 0.3); makeBubble(spot, vis, -0.35, 0.09, -0.22); makeBubble(spot, vis, 0.28, 0.08, -0.32);
    } else if (kind === 'pearl_rock') {
      var big = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), M.rock); big.scale.set(1.1, 0.86, 0.95); big.position.set(0, 0.36, -0.06); big.rotation.y = 0.35; big.castShadow = true; big.receiveShadow = true; vis.add(big);
      var s1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), M.rockDark); s1.position.set(-0.74, 0.2, 0.26); s1.scale.y = 0.72; s1.rotation.y = 0.9; s1.castShadow = true; vis.add(s1);
      var s2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), M.rockLight); s2.position.set(0.66, 0.16, 0.35); s2.scale.set(1.15, 0.65, 0.9); s2.rotation.y = 2.1; s2.castShadow = true; vis.add(s2);
      [[0.18, 0.58, 0.52, 1], [-0.34, 0.5, 0.42, 0.8], [0.1, 0.8, 0.16, 0.72], [0.42, 0.38, 0.5, 0.7]].forEach(function (o, oi) {
        var os = sphere(0.2 * o[3], oi === 0 ? M.shellCream : M.shellBlue, 1, 0.42, 0.9, 10);
        os.position.set(o[0], o[1], o[2]); os.rotation.set(0.6, oi * 0.7, 0.2); vis.add(os);
      });
      var pr = sphere(0.09, M.pearl, 1, 1, 1, 12); pr.position.set(0.18, 0.66, 0.57); vis.add(pr); spot.targets.push(pr);
      [[-0.2, 0.44, 0.52], [0.5, 0.3, 0.52], [0.04, 0.66, 0.42]].forEach(function (p) { makeBubble(spot, vis, p[0], p[1], p[2]); });
    } else { // shell_patch
      var patch = sphere(1, M.sandWet, 1.05, 0.13, 0.88, 14); patch.position.y = 0.015; vis.add(patch);
      var tsh = makeShell(vis, 0.08, 0.02, 1.25, M.shellPurple, 0.35); spot.targets.push(tsh);
      makeShell(vis, -0.55, 0.26, 0.8, M.shellCream, 1.4); makeShell(vis, 0.62, -0.3, 0.72, M.shellPink, -0.7);
      var mini = makeStarfish(vis, -0.3, -0.42, 0.55); mini.position.y = 0.03;
      makeBubble(spot, vis, 0.12, 0.16, 0.0);
    }

    // 登记交互点
    spot.it = G().registerInteractable({
      id: 'forage_' + i, getPos: function () { return { x: spot.x, y: spot.y + 0.4, z: spot.z }; }, r: 2.6, label: '赶海点', enabled: true,
      action: function () { B.spotAction(spot); }
    });
    spots.push(spot);
    return spot;
  }

  function spawnForage() {
    var xs = [-952, -922, -893, -864, -835, -806, -777, -748, -719, -690, -662, -636, -610, -584, -558, -532,
              -506, -480, -454, -428, -352, -326, -300];
    var kinds = ['sand_hole', 'crab_rock', 'sand_hole', 'shell_patch', 'tide_pool', 'crab_rock', 'sand_hole',
                 'pearl_rock', 'shell_patch', 'sand_hole', 'tide_pool', 'crab_rock', 'sand_hole'];
    var idx = 0, ci = 0;
    // 第一排：靠水线（h≈-0.42）
    xs.forEach(function (x, k) {
      if (x > -418 && x < -382) return; // 避开海底隧道观景廊
      var z = shoreZAt(x, -0.42) + rnd(-4, 4);
      var kind = kinds[ci++ % kinds.length];
      // 避开钓鱼平台
      if (fishingSpots.some(function (fs) { return Math.hypot(fs.x - x, fs.z - z) < 7.5; })) return;
      newForageSpot(idx++, x + rnd(-3, 3), z, kind);
    });
    // 第二排：稍靠岸（h≈-0.12），与第一排错开
    [-936, -878, -820, -762, -704, -648, -596, -543, -492, -360, -313].forEach(function (x) {
      var z = shoreZAt(x, -0.12) + rnd(-3, 3);
      var kind = kinds[(ci++ * 3) % kinds.length];
      if (fishingSpots.some(function (fs) { return Math.hypot(fs.x - x, fs.z - z) < 7.5; })) return;
      var tooClose = spots.some(function (s) { return Math.hypot(s.x - x, s.z - z) < 4.6; });
      if (tooClose) return;
      newForageSpot(idx++, x, z, kind);
    });
  }

  // ===================== R18：东滩赶海点（小说：岛东面一片平缓、沙质细腻的赶海沙滩）=====================
  function spawnEastForage() {
    var kinds = ['sand_hole', 'shell_patch', 'tide_pool', 'sand_hole', 'crab_rock', 'sand_hole', 'shell_patch', 'pearl_rock', 'tide_pool'];
    var ci = 0, idx = spots.length, added = 0;
    function shoreXAt(z, target) {   // 从城区东缘往东扫：陆地在左、海在右
      var x = 1338;
      while (x < 1720 && terrainH(x, z) > target) x += 1.5;
      return x;
    }
    for (var row = 0; row < 2; row++) {
      var target = row === 0 ? -0.44 : -0.14;
      for (var z = -170 + row * 9; z <= 600; z += 21) {
        if (z > 210 && z < 292) continue;             // 避开跨海大桥桥墩走廊
        var x = shoreXAt(z, target) - (row === 0 ? 2.5 : 3.5) + rnd(-1.5, 1.5);
        if (x < 1340 || x > 1700) continue;
        var h = terrainH(x, z);
        if (h > 0.05 || h < -0.9) continue;           // 只落在干沙到浅水之间
        var kind = kinds[ci++ % kinds.length];
        if (row === 1 && kind === 'tide_pool') kind = 'sand_hole';
        var tooClose = false;
        for (var q = 0; q < spots.length; q++) if (Math.hypot(spots[q].x - x, spots[q].z - z) < 5.5) { tooClose = true; break; }
        if (tooClose) continue;
        newForageSpot(idx++, x, z, kind); added++;
      }
    }
    B.eastForageCount = added;
    return added;
  }

  // ===================== 东滩 / 栖霞海岸 静态场景装饰 =====================
  // 考据：小方趣生活1 第41章、小方趣生活2 第99章、小方趣生活3 第122章
  var sceneryBuckets = null;
  function sPut(mat, geo) { if (!sceneryBuckets) sceneryBuckets = {}; (sceneryBuckets[mat] || (sceneryBuckets[mat] = [])).push(geo); }
  function sFlush(group, prefix) {
    for (var k in sceneryBuckets) {
      var arr = sceneryBuckets[k]; if (!arr || !arr.length) continue;
      var m = new THREE.Mesh(U.mergeGeoms(arr), M[k]);
      m.castShadow = true; m.receiveShadow = true; m.name = prefix + '_' + k;
      group.add(m);
    }
    sceneryBuckets = {};
  }
  function buildBeachScenery() {
    initMats(); // 修复：boot 步骤 9 可能先于其他 initMats 入口执行，M 为 null 会崩
    var T = XF.world.terrain; if (!T) return;
    var grp = new THREE.Group(); grp.name = 'beachScenery'; scene.add(grp);
    var sr = U.rng(20261221);
    function eastOK(x, z, pad) {
      if (!T.eastBeach(x, z) || T.urban(x, z)) return false;
      if (T.sd(x, z) > -3.5) return false; // 不入水，留在内侧干沙/滩上
      for (var i = 0; i < spots.length; i++) if (Math.hypot(spots[i].x - x, spots[i].z - z) < (pad || 2.2)) return false;
      return true;
    }
    // 东滩赶海遮阳伞 2–3 把（干沙内侧）
    [[1352, -120], [1364, 180], [1358, 470]].forEach(function (sd) {
      if (!eastOK(sd[0], sd[1], 2.4)) return;
      var gy = Math.max(T.heightAt(sd[0], sd[1]), 0.02);
      sPut('metal', new THREE.CylinderGeometry(0.05, 0.06, 2.3, 6).translate(sd[0], gy + 1.15, sd[1]));
      sPut('blueLight', new THREE.ConeGeometry(1.18, 0.56, 8).translate(sd[0], gy + 2.36, sd[1]));
      sPut('white', new THREE.ConeGeometry(0.5, 0.42, 8).translate(sd[0], gy + 2.46, sd[1]));
    });
    // 海鸥群 ×8（静态低模，落在干沙/礁石边）
    for (var g0 = 0; g0 < 8; g0++) {
      var gx = 1340 + sr() * 90, gz = -160 + sr() * 620;
      if (!eastOK(gx, gz, 1.6)) continue;
      var gy = T.heightAt(gx, gz), rot = sr() * 6.28;
      var body = new THREE.SphereGeometry(0.16, 8, 6); body.scale(1.5, 0.7, 0.9); body.rotateY(rot); body.translate(gx, gy + 0.12, gz); sPut('white', body);
      var head = new THREE.SphereGeometry(0.08, 8, 6); head.translate(gx + Math.cos(rot) * 0.16, gy + 0.26, gz + Math.sin(rot) * 0.16); sPut('white', head);
      [-1, 1].forEach(function (sg) {
        var wing = new THREE.BoxGeometry(0.3, 0.03, 0.16); wing.rotateY(rot); wing.translate(gx + sg * 0.14, gy + 0.14, gz); sPut('rockLight', wing);
      });
      var beak = new THREE.ConeGeometry(0.03, 0.08, 5); beak.rotateX(Math.PI / 2); beak.translate(gx + Math.cos(rot) * 0.23, gy + 0.25, gz + Math.sin(rot) * 0.23); sPut('orange', beak);
    }
    // 海豹晒太阳石 ×2（低模静态，中立远景）
    [[1346, -40], [1360, 320]].forEach(function (sd) {
      if (!eastOK(sd[0], sd[1], 2.0)) return;
      var gy = T.heightAt(sd[0], sd[1]);
      var body = new THREE.SphereGeometry(0.34, 10, 7); body.scale(1.6, 0.72, 1.0); body.translate(sd[0], gy + 0.22, sd[1]); sPut('rock', body);
      var head = new THREE.SphereGeometry(0.19, 10, 7); head.translate(sd[0] - 0.45, gy + 0.3, sd[1]); sPut('rockLight', head);
      [-1, 1].forEach(function (sg) {
        var flip = new THREE.BoxGeometry(0.3, 0.06, 0.16); flip.translate(sd[0] + 0.3, gy + 0.08, sd[1] + sg * 0.3); sPut('rockDark', flip);
      });
    });
    // 海胆刺球 ×5
    for (var u = 0; u < 5; u++) {
      var ux = 1345 + sr() * 80, uz = -140 + sr() * 600;
      if (!eastOK(ux, uz, 1.4)) continue;
      var uy = T.heightAt(ux, uz);
      var core = new THREE.SphereGeometry(0.12, 8, 6); core.translate(ux, uy + 0.09, uz); sPut('hole', core);
      for (var sp = 0; sp < 8; sp++) {
        var a = sp / 8 * 6.28, rr = 0.13;
        var spk = new THREE.ConeGeometry(0.02, 0.1, 4); spk.rotateZ(Math.PI / 2 - 0.5); spk.rotateY(a); spk.translate(ux + Math.cos(a) * rr, uy + 0.1, uz + Math.sin(a) * rr); sPut('rockDark', spk);
      }
    }
    // 猫眼螺 ×5
    for (var sn = 0; sn < 5; sn++) {
      var nx = 1345 + sr() * 80, nz = -140 + sr() * 600; if (!eastOK(nx, nz, 1.4)) continue;
      var ny = T.heightAt(nx, nz);
      var sh = new THREE.SphereGeometry(0.13, 8, 6); sh.scale(1, 0.7, 0.85); sh.translate(nx, ny + 0.07, nz); sPut('shellCream', sh);
      var tip = new THREE.ConeGeometry(0.07, 0.16, 7); tip.rotateZ(1.2); tip.translate(nx + 0.08, ny + 0.1, nz); sPut('shellBlue', tip);
    }
    // 海参 ×4
    for (var sc = 0; sc < 4; sc++) {
      var cx = 1345 + sr() * 80, cz = -140 + sr() * 600; if (!eastOK(cx, cz, 1.4)) continue;
      var cy = T.heightAt(cx, cz);
      var hb = new THREE.SphereGeometry(0.14, 8, 6); hb.scale(1.6, 0.55, 0.8); hb.rotateY(sr() * 6.28); hb.translate(cx, cy + 0.08, cz); sPut('rockDark', hb);
    }
    // 蓝环章鱼（金底蓝环贴图小道具，非可抓）×2
    var octoTex = (function () {
      var cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
      var c2 = cv.getContext('2d');
      c2.fillStyle = '#e8a838'; c2.fillRect(0, 0, 128, 128);
      c2.strokeStyle = '#1b6fe0'; c2.lineWidth = 5;
      for (var i = 0; i < 7; i++) { c2.beginPath(); c2.arc(18 + ((i * 37) % 92), 18 + ((i * 53) % 92), 7 + (i % 3) * 3, 0, 6.28); c2.stroke(); }
      return new THREE.CanvasTexture(cv);
    })();
    var octoMat = new THREE.MeshStandardMaterial({ map: octoTex, roughness: 0.6 });
    for (var oc = 0; oc < 2; oc++) {
      var ox = 1345 + sr() * 80, oz = -140 + sr() * 600; if (!eastOK(ox, oz, 1.4)) continue;
      var oy = T.heightAt(ox, oz);
      var og = new THREE.Group(); og.position.set(ox, oy, oz); grp.add(og);
      var ob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 7), octoMat); ob.scale.y = 0.85; ob.position.y = 0.14; og.add(ob);
      for (var t = 0; t < 6; t++) {
        var ta = t / 6 * 6.28;
        var tent = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.2, 5), octoMat);
        tent.position.set(Math.cos(ta) * 0.14, 0.06, Math.sin(ta) * 0.14);
        tent.rotation.z = Math.cos(ta) * 0.9; tent.rotation.x = -Math.sin(ta) * 0.9; og.add(tent);
      }
    }
    // 远景低模帆船 ×2（西海面上）
    [[-900, -1.3], [-560, -1.3]].forEach(function (sd) {
      var sx = sd[0], sz = shoreZAt(sx, sd[1]) + 8;
      var hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.5), M.woodDark); hull.position.set(sx, -1.15, sz); grp.add(hull);
      var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.4, 6), M.wood); mast.position.set(sx, -0.95, sz); grp.add(mast);
      var sail = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.8), M.white); sail.position.set(sx + 0.25, 0.25, sz); sail.rotation.y = Math.PI / 2; grp.add(sail);
    });
    sFlush(grp, 'scenery');
  }

  // ===================== 钓鱼点建模 =====================
  function buildFishingSpot(i, x) {
    initMats();
    var zWater = shoreZAt(x, -1.3);
    var zPlat = zWater - 7.6;
    var gy = Math.max(terrainH(x, zPlat), -0.98);
    var grp = new THREE.Group(); grp.position.set(x, gy, zPlat); scene.add(grp);
    // 木栈台
    for (var p = 0; p < 6; p++) { var pl = box(0.48, 0.1, 2.9, p % 2 ? M.wood : M.woodLight); pl.position.set(-1.25 + p * 0.5, 0.2, 0.15 + (p % 2 ? 0.03 : 0)); grp.add(pl); }
    [-1.25, 1.25].forEach(function (px) { [0.55, -0.5].forEach(function (pz) { var post = cyl(0.07, 0.085, 0.7, 7, M.woodDark); post.position.set(px, -0.14, pz); grp.add(post); }); });
    // 钓凳 + 鱼竿架 + 小桶
    var bench = box(0.9, 0.1, 0.55, M.wood); bench.position.set(-0.45, 0.62, -0.72); grp.add(bench);
    [-0.7, -0.2].forEach(function (bx) { [-0.9, -0.54].forEach(function (bz) { var leg = cyl(0.04, 0.045, 0.42, 6, M.woodDark); leg.position.set(bx, 0.42, bz); grp.add(leg); }); });
    var back = box(0.9, 0.5, 0.08, M.wood); back.position.set(-0.45, 0.86, -0.98); grp.add(back);
    // 竿架上的备用鱼竿
    [0, 1].forEach(function (r) {
      var rg = new THREE.Group(); rg.position.set(1.0 + r * 0.2, 0.28, -0.82); rg.rotation.x = -0.3; rg.rotation.z = -0.32; grp.add(rg);
      var h = cyl(0.032, 0.038, 0.6, 7, M.woodDark); h.position.y = 0.25; rg.add(h);
      var s = cyl(0.014, 0.03, 1.35, 6, M.metalDark); s.position.y = 1.2; rg.add(s);
    });
    // 小水桶
    var bk = new THREE.Group(); bk.position.set(0.62, 0.27, 0.42); bk.scale.setScalar(0.62); grp.add(bk);
    bk.add(addAt(bk, cyl(0.27, 0.21, 0.36, 14, M.blue), 0, 0.18, 0));
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.022, 6, 18), M.blueLight); rim.rotation.x = Math.PI / 2; rim.position.y = 0.36; bk.add(rim);
    var water = new THREE.Mesh(new THREE.CircleGeometry(0.23, 14), M.water); water.rotation.x = -Math.PI / 2; water.position.y = 0.33; bk.add(water);
    // 木牌
    var signPost = cyl(0.05, 0.06, 1.9, 6, M.woodDark); signPost.position.set(-1.62, 0.95, -1.45); grp.add(signPost);
    var tex = makeLabelTexture(['栖霞钓鱼点', '鱼竿 · 按住 E 收线'], 384, 128, '#103a55', '#ffffff', '#66d8f5');
    var sign = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.52), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: 0x18384a, emissiveIntensity: 0.35, emissiveMap: tex, side: THREE.DoubleSide }));
    sign.position.set(-1.55, 1.72, -1.38); sign.rotation.y = Math.PI - 0.35; grp.add(sign); // R40：牌面朝北侧入口，文字不再左右镜像

    var target = { x: x, z: zWater + 1.6, y: Math.max(terrainH(x, zWater + 1.6) + 0.06, -1.035) };
    var fs = { id: i, x: x, z: zPlat, y: gy, group: grp, target: target, label: '' };
    fs.it = G().registerInteractable({
      id: 'fishspot_' + i, getPos: function () { return { x: fs.x + 0.1, y: fs.y + 0.5, z: fs.z + 0.15 }; }, r: 3.3, label: '钓鱼点 · 抛竿（E）', enabled: true,
      action: function () { B.onRodAction(fs); }
    });
    fishingSpots.push(fs);
    return fs;
  }

  function spawnFishingSpots() {
    [-905, -760, -628, -556, -470, -342].forEach(function (x, i) { buildFishingSpot(i, x); });
  }

  // ===================== 渔具屋 =====================
  function buildKiosk() {
    initMats();
    var kx = kioskPos.x, kz = kioskPos.z, gy = Math.max(terrainH(kx, kz), 0.0);
    var grp = new THREE.Group(); grp.position.set(kx, gy, kz); grp.rotation.y = Math.PI; scene.add(grp);
    // 木地板
    var deck = box(5.8, 0.24, 3.5, M.woodLight); deck.position.set(0, 0.12, 0.25); grp.add(deck);
    for (var d = 0; d < 8; d++) { var dk = box(0.1, 0.045, 3.5, M.woodDark); dk.position.set(-2.45 + d * 0.7, 0.255, 0.25); dk.castShadow = false; grp.add(dk); }
    // 后墙 + 侧墙
    var backWall = box(5.1, 2.55, 0.2, M.wood); backWall.position.set(0, 1.5, -1.35); grp.add(backWall);
    [-2.5, 2.5].forEach(function (sx) { var sw = box(0.2, 2.55, 2.7, M.wood); sw.position.set(sx, 1.5, -0.05); grp.add(sw); });
    // 屋顶 + 条纹遮阳棚
    var roof = box(5.7, 0.2, 3.5, M.blue); roof.position.set(0, 2.95, 0.1); grp.add(roof);
    for (var s = 0; s < 8; s++) {
      var stripe = box(0.72, 0.09, 2.3, s % 2 ? M.white : M.blueLight);
      stripe.position.set(-2.52 + s * 0.72, 2.72, 1.9); stripe.rotation.x = 0.22; grp.add(stripe);
    }
    // 立柱
    [-2.62, 2.62].forEach(function (px) { var post = box(0.16, 2.8, 0.16, M.woodDark); post.position.set(px, 1.45, 1.45); grp.add(post); });
    // 柜台
    var counter = box(4.7, 1.0, 0.9, M.wood); counter.position.set(0, 0.74, 0.95); grp.add(counter);
    var ctop = box(5.0, 0.12, 1.06, M.woodLight); ctop.position.set(0, 1.3, 0.94); grp.add(ctop);
    // 内部货架
    [1.55, 2.1].forEach(function (sy) { var sh = box(4.4, 0.1, 0.36, M.woodLight); sh.position.set(0, sy, -1.16); grp.add(sh); });
    // 墙上挂着的样品：夹子、桶、浮漂、救生圈
    for (var tg = 0; tg < 4; tg++) {
      var tng = new THREE.Group(); tng.position.set(-1.75 + tg * 0.36, 1.72, -1.22); tng.rotation.z = 0.08; grp.add(tng);
      tng.add(addAt(tng, box(0.035, 0.48, 0.04, M.metal), 0, 0.2, 0));
      tng.add(addAt(tng, box(0.035, 0.48, 0.04, M.metal), 0.08, 0.2, 0));
      tng.add(addAt(tng, box(0.09, 0.16, 0.05, M.orange), 0.04, -0.06, 0));
    }
    var wallBucket = new THREE.Group(); wallBucket.position.set(0.42, 1.63, -1.18); wallBucket.scale.setScalar(0.62); grp.add(wallBucket);
    wallBucket.add(addAt(wallBucket, cyl(0.27, 0.21, 0.36, 14, M.blue), 0, 0, 0));
    var life = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.12, 8, 22), M.orange); life.position.set(1.72, 1.92, -1.2); grp.add(life);
    [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(function (a) { var band = box(0.14, 0.075, 0.07, M.white); band.position.set(1.72 + Math.cos(a) * 0.34, 1.92 + Math.sin(a) * 0.34, -1.13); band.rotation.z = a + Math.PI / 2; grp.add(band); });
    // 考据：小方趣生活1 第2/41章 渔具屋墙上挂渔网与浮漂串
    var netFrame = box(1.5, 0.95, 0.05, M.woodDark); netFrame.position.set(-1.15, 1.86, -1.24); grp.add(netFrame);
    for (var nl = -2; nl <= 2; nl++) {
      var nlineV = box(0.02, 0.9, 0.02, M.rope); nlineV.position.set(-1.15 + nl * 0.28, 1.86, -1.2); grp.add(nlineV);
      var nlineH = box(1.4, 0.02, 0.02, M.rope); nlineH.position.set(-1.15, 1.86 + nl * 0.18, -1.2); grp.add(nlineH);
    }
    for (var fl = 0; fl < 5; fl++) {
      var flt = cyl(0.07, 0.07, 0.1, 8, fl % 2 ? M.red : M.white); flt.rotation.x = Math.PI / 2; flt.position.set(-1.75 + fl * 0.3, 2.36, -1.18); grp.add(flt);
    }
    // 柜台上的样品：水桶 + 鱼竿 + 夹子
    var cb = new THREE.Group(); cb.position.set(-1.65, 1.56, 0.94); cb.scale.setScalar(0.72); grp.add(cb);
    cb.add(addAt(cb, cyl(0.27, 0.21, 0.36, 14, M.blue), 0, 0, 0));
    var cbRim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.022, 6, 18), M.blueLight); cbRim.rotation.x = Math.PI / 2; cbRim.position.y = 0.18; cb.add(cbRim);
    var cr = new THREE.Group(); cr.position.set(1.55, 1.45, 0.92); cr.rotation.z = -0.28; cr.rotation.x = -0.25; grp.add(cr);
    cr.add(addAt(cr, cyl(0.03, 0.036, 0.52, 7, M.woodDark), 0, 0.26, 0));
    cr.add(addAt(cr, cyl(0.013, 0.028, 1.15, 6, M.metalDark), 0, 1.08, 0));
    var reel = cyl(0.09, 0.09, 0.06, 12, M.metal); reel.rotation.z = Math.PI / 2; reel.position.set(0.08, 0.42, 0.04); cr.add(reel);
    // 柜台小铃铛
    var bell = sphere(0.08, M.metal, 1, 1, 1, 10); bell.position.set(0.9, 1.42, 0.95); grp.add(bell);
    // 大招牌
    var stex = makeLabelTexture(['栖霞赶海渔具', '赶海夹 · 钓鱼竿 · 水桶 · 海货回收'], 768, 180, '#0e3a58', '#ffffff', '#69dcf7');
    var board = box(4.9, 1.08, 0.12, M.woodDark); board.position.set(0, 3.55, 0.85); grp.add(board);
    var sign = new THREE.Mesh(new THREE.PlaneGeometry(4.65, 0.98), new THREE.MeshStandardMaterial({ map: stex, roughness: 0.62, emissive: 0x1a4258, emissiveIntensity: 0.5, emissiveMap: stex }));
    sign.position.set(0, 3.55, 0.92); grp.add(sign);
    // 门口地垫
    var mat = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), new THREE.MeshStandardMaterial({ color: 0x1c6f96, roughness: 0.9 })); mat.rotation.x = -Math.PI / 2; mat.position.set(0, 0.26, 1.75); grp.add(mat);
    // 碰撞
    if (XF.world.addBox) XF.world.addBox(kx, kz + 0.1, 5.5, 3.3, -2, 5, 'beach_kiosk');
    // 交互点（柜台外）
    B.kioskIt = G().registerInteractable({
      id: 'beach_kiosk', x: kx, z: kz - 2.15, y: gy + 0.6, r: 3.8, label: '渔具屋 · 领取装备 / 结算海货（E）',
      action: function () { B.openPanel('gear'); }
    });
  }

  // ===================== 工具与角色手持建模 =====================
  function buildTongsModel(scale) {
    var g = new THREE.Group();
    var pivot = sphere(0.055, M.metalDark, 1, 1, 1, 10); pivot.position.y = 0.05; g.add(pivot);
    function arm(sign) {
      var ag = new THREE.Group(); ag.position.set(0, 0.05, 0); g.add(ag);
      var bar = box(0.055, 0.5, 0.06, M.metal); bar.position.set(sign * 0.065, 0.28, 0); bar.rotation.z = -sign * 0.13; ag.add(bar);
      var grip = box(0.07, 0.22, 0.085, M.orange); grip.position.set(sign * 0.03, 0.13, 0); ag.add(grip);
      var tip = box(0.048, 0.3, 0.055, M.metalDark); tip.position.set(sign * 0.03, 0.63, 0); tip.rotation.z = sign * 0.11; ag.add(tip);
      var pad = box(0.058, 0.12, 0.07, M.orange); pad.position.set(sign * 0.012, 0.75, 0); ag.add(pad);
      return ag;
    }
    var aL = arm(-1), aR = arm(1);
    g.userData.armL = aL; g.userData.armR = aR; g.userData.open = 1; g.userData.anim = 0;
    g.scale.setScalar(scale || 1);
    return g;
  }
  function buildRodModel(scale) {
    var g = new THREE.Group();
    var grip = cyl(0.042, 0.048, 0.46, 8, M.woodDark); grip.position.y = 0.18; g.add(grip);
    var grip2 = cyl(0.048, 0.042, 0.16, 8, M.blue); grip2.position.y = 0.47; g.add(grip2);
    var shaft1 = cyl(0.02, 0.034, 0.72, 7, M.metalDark); shaft1.position.y = 0.9; g.add(shaft1);
    var shaft2 = cyl(0.01, 0.02, 0.62, 7, M.metalDark); shaft2.position.y = 1.56; shaft2.rotation.x = 0.12; g.add(shaft2);
    var tipG = new THREE.Group(); tipG.position.set(0, 1.86, -0.07); g.add(tipG);
    // 绕线轮
    var reel = cyl(0.1, 0.1, 0.07, 14, M.metal); reel.rotation.z = Math.PI / 2; reel.position.set(0.09, 0.58, 0.02); g.add(reel);
    var reelHub = cyl(0.045, 0.045, 0.12, 10, M.orange); reelHub.rotation.z = Math.PI / 2; reelHub.position.set(0.09, 0.58, 0.02); g.add(reelHub);
    var crank = box(0.03, 0.16, 0.035, M.metal); crank.position.set(0.16, 0.52, 0.08); crank.rotation.x = 0.4; g.add(crank);
    var knob = sphere(0.04, M.orange, 1, 1, 1, 8); knob.position.set(0.16, 0.44, 0.12); g.add(knob);
    // 导环
    for (var r = 0; r < 4; r++) {
      var rg = new THREE.Mesh(new THREE.TorusGeometry(0.045 - r * 0.007, 0.01, 5, 10), M.metal);
      rg.position.set(0, 0.86 + r * 0.26, 0.035 + r * 0.011); rg.rotation.x = r * 0.07; g.add(rg);
    }
    g.userData.tip = tipG; g.scale.setScalar(scale || 1);
    return g;
  }
  function buildBucketModel(scale) {
    var g = new THREE.Group();
    var body = cyl(0.27, 0.2, 0.36, 18, M.blue); body.position.y = 0.18; g.add(body);
    var bottom = cyl(0.21, 0.21, 0.03, 18, M.metalDark); bottom.position.y = 0.015; g.add(bottom);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.024, 7, 20), M.blueLight); rim.rotation.x = Math.PI / 2; rim.position.y = 0.36; g.add(rim);
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.015, 6, 20), M.white); band.rotation.x = Math.PI / 2; band.position.y = 0.24; g.add(band);
    // 提手
    var hMat = M.metalDark;
    var handle = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.016, 6, 20, Math.PI), hMat); handle.position.y = 0.36; handle.rotation.x = 0.12; g.add(handle);
    [-1, 1].forEach(function (sx) { var lug = sphere(0.035, M.metalDark, 1, 1, 1, 8); lug.position.set(sx * 0.27, 0.36, 0); g.add(lug); });
    // 桶内水面
    var w = new THREE.Mesh(new THREE.CircleGeometry(0.235, 18), new THREE.MeshStandardMaterial({ color: 0x4cc3e4, roughness: 0.15, transparent: true, opacity: 0.72 }));
    w.rotation.x = -Math.PI / 2; w.position.y = 0.325; g.add(w);
    // 桶里露出的渔获（有货时显示）
    var peek = new THREE.Group(); peek.position.y = 0.3; g.add(peek); g.userData.peek = peek;
    var pf = sphere(0.11, M.shellPink, 1.3, 0.6, 0.7, 10); pf.position.set(0.06, 0.07, 0.02); pf.rotation.y = 0.5; peek.add(pf);
    var pt = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), M.shellBlue); pt.position.set(-0.09, 0.1, -0.04); pt.rotation.z = 1.0; peek.add(pt);
    var pc = sphere(0.075, M.crab, 1, 0.85, 1, 8); pc.position.set(-0.03, 0.06, 0.12); peek.add(pc);
    peek.visible = false;
    g.scale.setScalar(scale || 1);
    return g;
  }
  function buildMiniCatch(id, rarity) {
    var g = new THREE.Group(); initMats();
    var rc = RARITY[rarity] || RARITY['普通'];
    var mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(rc.color), roughness: 0.5, emissive: new THREE.Color(rc.color), emissiveIntensity: 0.25 });
    if (id === 'shell' || id === 'pearl') { var m1 = makeShell(g, 0, 0, 1.5, id === 'pearl' ? M.pearl : M.shellPink, 0); g.children.slice(-1); }
    else if (id === 'crab') { makeCrab(g, 0, 0, 0.62); }
    else if (id === 'seahorse') { var b = RB(0.1, 0.26, 0.12, 0.045, mat); b.position.y = 0.16; g.add(b); var h = RB(0.16, 0.13, 0.13, 0.05, mat); h.position.set(0.05, 0.32, 0); g.add(h); var t = RB(0.06, 0.2, 0.07, 0.02, mat); t.position.set(-0.06, 0.12, 0); t.rotation.z = 0.8; g.add(t); }
    else if (id === 'clam' || id === 'mussel' || id === 'oyster' || id === 'abalone') { var cl = sphere(0.16, mat, 1.2, 0.65, 0.9, 10); cl.position.y = 0.14; g.add(cl); var st = RB(0.16, 0.05, 0.14, 0.02, mat); st.position.y = 0.07; g.add(st); }
    else { // fish / whelk
      var fb = sphere(0.2, mat, 1.25, 0.78, 0.55, 10); fb.position.y = 0.16; g.add(fb);
      var ft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 4), mat); ft.rotation.z = Math.PI / 2; ft.position.set(-0.26, 0.16, 0); ft.scale.z = 0.5; g.add(ft);
      var fe = sphere(0.028, M.eye, 1, 1, 1, 8); fe.position.set(0.15, 0.19, 0.1); g.add(fe);
    }
    return g;
  }
  function buildWorldToolVisuals() {
    initMats();
    var p = P(); if (!p || !p.actor || !p.actor.root) return;
    actorTools = new THREE.Group(); p.actor.root.add(actorTools);
    rigTongs = buildTongsModel(0.72);
    rigTongs.position.set(0.62, 0.16, 0.34); rigTongs.rotation.set(-0.55, -0.1, -0.35); actorTools.add(rigTongs);
    rigRod = buildRodModel(0.7);
    rigRod.position.set(0.66, 0.14, 0.28); rigRod.rotation.set(-0.98, 0.12, -0.2); actorTools.add(rigRod);
    rigBucket = buildBucketModel(0.72);
    // 提手顶点正好落在左手手心（handL ≈ x -0.53, y 0.45, z 0.08），桶底贴近地面，像真提着走
    rigBucket.position.set(-0.54, 0.0, 0.10); rigBucket.rotation.y = 0.25; actorTools.add(rigBucket);
    rigHands = new THREE.Group(); rigHands.position.set(-0.68, 0.7, 0.36); actorTools.add(rigHands);
    // R37：工具组默认全部隐藏——只有真的在海滩且装备了对应工具时才显示，杜绝回城还提着鱼竿水桶
    actorTools.visible = false; rigTongs.visible = false; rigRod.visible = false; rigBucket.visible = false; rigHands.visible = false;
    if (rigRod.userData.tip) rodTipWorldObj = rigRod.userData.tip;

    // 第一人称视角模型（挂在相机空间）
    viewRig = new THREE.Group(); scene.add(viewRig);
    viewTongs = buildTongsModel(0.95); viewTongs.position.set(0.44, -0.52, -0.62); viewTongs.rotation.set(-0.72, -0.2, -0.34); viewRig.add(viewTongs);
    viewRod = buildRodModel(0.95); viewRod.position.set(0.45, -0.48, -0.42); viewRod.rotation.set(-1.02, -0.12, -0.2); viewRig.add(viewRod);
    viewBucket = buildBucketModel(0.95); viewBucket.position.set(-0.52, -0.52, -0.72); viewBucket.rotation.y = 0.25; viewRig.add(viewBucket);
    viewRig.visible = false; viewTongs.visible = false; viewRod.visible = false; viewBucket.visible = false;
    if (viewRod.userData.tip) rodTipViewObj = viewRod.userData.tip;
  }
  function activeRodTip() {
    var p = P();
    var fp = p && (p.firstPerson || p.camDist <= 2.1);
    if (fp && rodTipViewObj) return rodTipViewObj;
    if (rodTipWorldObj) return rodTipWorldObj;
    return null;
  }
  function syncToolVisuals() {
    var s = B.state(), p = P(); if (!actorTools) return;
    // R31：切主角（小方↔方方）后工具组跟着当前操控者走，不再留在旧角色身上错位穿插
    if (p && p.actor && p.actor.root && actorTools.parent !== p.actor.root) p.actor.root.add(actorTools);
    // R31：赶海工具只在海滩区域（z>1120）才拿在手上；回城里/社区里自动收起，避免提着桶拿着网穿模
    var onBeach = !!(p && p.z > 1120);
    var tongsOn = onBeach && s.hasTools && s.activeTool === 'tongs';
    var rodOn = onBeach && s.hasTools && s.activeTool === 'rod';
    var bucketOn = onBeach && s.hasTools && s.bucketEquipped;
    rigTongs.visible = tongsOn; rigRod.visible = rodOn; rigBucket.visible = bucketOn;
    // 没拿桶时，手上最多 3 只海货直接拿着；拿桶后放进桶里
    rigHands.visible = onBeach && !bucketOn && s.catches.length > 0;
    if (rigHands.visible) {
      while (rigHands.children.length) rigHands.remove(rigHands.children[0]);
      s.catches.slice(0, 3).forEach(function (c, i) {
        var mm = buildMiniCatch(c.id, c.rarity); mm.scale.setScalar(0.95); mm.position.set(0, -i * 0.22, 0); mm.rotation.y = i * 0.5; rigHands.add(mm);
      });
    }
    if (rigBucket && rigBucket.userData.peek) rigBucket.userData.peek.visible = s.catches.length > 0;
    if (viewBucket && viewBucket.userData.peek) viewBucket.userData.peek.visible = s.catches.length > 0;
    // 离开海滩 / 没工具：两个工具组一起藏死，第一人称和第三人称都不会再拿鱼竿或桶
    if (!onBeach || !s.hasTools) {
      if (viewRig) viewRig.visible = false;
      if (viewTongs) viewTongs.visible = false; if (viewRod) viewRod.visible = false; if (viewBucket) viewBucket.visible = false;
    }
    if (p.actor && p.actor.setHands) p.actor.setHands(tongsOn || rodOn || bucketOn);
  }

  // ===================== 世界动态物件：浮漂 / 鱼线 / 水波 / 鱼跃 =====================
  function buildFishingFx() {
    initMats();
    bobber = new THREE.Group();
    var top = sphere(0.075, M.red, 1, 0.8, 1, 10); top.position.y = 0.05; bobber.add(top);
    var bot = sphere(0.07, M.white, 1, 0.8, 1, 10); bot.position.y = -0.01; bobber.add(bot);
    var ant = cyl(0.012, 0.012, 0.22, 5, M.red); ant.position.y = 0.19; bobber.add(ant);
    var bead = sphere(0.032, M.orange, 1, 1, 1, 6); bead.position.y = 0.31; bobber.add(bead);
    bobber.scale.setScalar(1.75);
    bobber.visible = false; scene.add(bobber);

    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    lineMesh = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.85 }));
    lineMesh.frustumCulled = false; lineMesh.visible = false; scene.add(lineMesh);

    for (var i = 0; i < 3; i++) {
      var rg = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 28), new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      rg.rotation.x = -Math.PI / 2; rg.visible = false; scene.add(rg); ripples.push({ m: rg, ph: i * 0.33 });
    }
    // 鱼跃模型
    fishJumpMesh = new THREE.Group();
    var fb = sphere(0.36, new THREE.MeshStandardMaterial({ color: 0x8fd3ee, roughness: 0.32, metalness: 0.2 }), 1.25, 0.78, 0.5, 14); fb.position.y = 0; fishJumpMesh.add(fb);
    var tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 4), M.blue); tail.rotation.z = Math.PI / 2; tail.position.x = -0.55; tail.scale.z = 0.35; fishJumpMesh.add(tail);
    var dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 4), M.blue); dorsal.position.set(0.02, 0.26, 0); dorsal.scale.z = 0.3; fishJumpMesh.add(dorsal);
    var fe1 = sphere(0.055, M.eye, 1, 1, 1, 8); fe1.position.set(0.3, 0.08, 0.17); fishJumpMesh.add(fe1);
    var fe2 = sphere(0.055, M.eye, 1, 1, 1, 8); fe2.position.set(0.3, 0.08, -0.17); fishJumpMesh.add(fe2);
    fishJumpMesh.visible = false; scene.add(fishJumpMesh);
    // 水花粒子
    for (var j = 0; j < 10; j++) {
      var sp = sphere(0.06, M.bubble, 1, 1, 1, 6); sp.visible = false; scene.add(sp);
      splashParts.push({ m: sp, vx: 0, vy: 0, vz: 0, t: 0, active: false });
    }
  }
  function splashAt(x, y, z, n) {
    var count = 0;
    splashParts.forEach(function (p) {
      if (p.active || count >= (n || 8)) return; count++;
      p.active = true; p.t = 0; p.m.visible = true; p.m.position.set(x + rnd(-0.15, 0.15), y, z + rnd(-0.15, 0.15));
      p.vx = rnd(-1.2, 1.2); p.vy = rnd(1.8, 3.2); p.vz = rnd(-1.2, 1.2);
    });
  }

  // ===================== 选择海货 =====================
  function currentPeriod() {
    var h = XF.clock ? (XF.clock.minutes / 60) : 10;
    if (h >= 5 && h < 8) return '清晨'; if (h >= 8 && h < 17) return '白天'; if (h >= 17 && h < 20) return '傍晚'; return '深夜';
  }
  function currentWeather() { var w = XF.clock ? XF.clock.weather : 'sunny'; return (w === 'rain' || w === 'storm') ? '雨' : w; }
  function itemMeta(id) { return (XF.data.items && XF.data.items[id]) || { id: id, name: id, price: 10, desc: '' }; }
  function rarityOf(id) { var f = (XF.data.fish || []).filter(function (x) { return x.id === id; })[0]; if (f) return f.rarity; if (id === 'pearl' || id === 'koi' || id === 'moonfish') return '传说'; if (id === 'abalone' || id === 'seahorse' || id === 'cod' || id === 'lobster') return '史诗'; if (id === 'whelk' || id === 'shell' || id === 'oyster') return '稀有'; return '普通'; }
  function rollRarity(bonus, lv) {
    var b = bonus || 0; lv = lv || 1;
    var w = { '普通': Math.max(22, 64 - b * 11 - (lv - 1) * 1.4), '稀有': 26 + b * 2.5, '史诗': 8 + b * 3.0 + (lv - 1) * 0.9, '传说': 2 + b * 1.85 + (lv - 1) * 0.45 };
    var total = 0; for (var k in w) total += w[k];
    var r = Math.random() * total;
    for (var k2 in w) { r -= w[k2]; if (r <= 0) return k2; }
    return '普通';
  }
  B.pickForage = function (spot) {
    var lv = B.levelInfo(B.state().exp).lv;
    var rarity = rollRarity(spot.bonus, lv);
    var table = spot.meta.table;
    var tryR = ['传说', '史诗', '稀有', '普通'];
    var start = tryR.indexOf(rarity);
    for (var ri = start; ri < tryR.length; ri++) {
      var cands = table.filter(function (id) { return rarityOf(id) === tryR[ri]; });
      if (cands.length) return { id: cands[Math.floor(Math.random() * cands.length)], rarity: tryR[ri] };
    }
    return { id: 'clam', rarity: '普通' };
  };
  B.pickFish = function () {
    var s = B.state(), lv = B.levelInfo(s.exp).lv;
    var rarity = rollRarity(0.35, lv);
    var period = currentPeriod(), wx = currentWeather();
    var all = (XF.data.fish || []).filter(function (f) { return f.time !== '赶海'; });
    var tryR = ['传说', '史诗', '稀有', '普通'];
    for (var ri = tryR.indexOf(rarity); ri < tryR.length; ri++) {
      var cands = all.filter(function (f) { return f.rarity === tryR[ri]; });
      if (!cands.length) continue;
      // 时段 / 天气匹配的鱼权重更高，但不强制
      var weights = cands.map(function (f) {
        var w = 1;
        if (f.time === period) w *= 3.2; else if (f.time === '任意') w *= 1.3;
        if (f.weather === wx) w *= 2.4; else if (f.weather === '任意') w *= 1.1;
        return w;
      });
      var tot = weights.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * tot;
      for (var ci = 0; ci < cands.length; ci++) { r -= weights[ci]; if (r <= 0) return { id: cands[ci].id, rarity: tryR[ri] }; }
      return { id: cands[0].id, rarity: tryR[ri] };
    }
    return { id: 'smallcroaker', rarity: '普通' };
  };

  // ===================== 入篓 / 结算 =====================
  function sizeWord(sz) { return sz >= 1.25 ? '大个头' : (sz <= 0.9 ? '小个头' : '标准个头'); }
  B.addCatch = function (id, rarity) {
    var s = B.state(), cap = B.capacity();
    if (s.catches.length >= cap) {
      toast(s.bucketEquipped ? '水桶满了（50/50），去渔具屋结算海货吧' : '手上拿不下了（3/3）！按 <b>3</b> 拿出水桶可装 50 只');
      sfx('fail'); return false;
    }
    var it = itemMeta(id); rarity = rarity || rarityOf(id);
    var sz = +(0.72 + Math.random() * 0.68).toFixed(2);
    if (rarity !== '普通') sz = +(sz + 0.08).toFixed(2);
    s.catches.push({ id: id, rarity: rarity, size: sz, where: s.bucketEquipped ? 'bucket' : 'hand' });
    s.caught[id] = (s.caught[id] || 0) + 1;
    if (!s.best[id] || sz > s.best[id]) s.best[id] = sz;
    var beforeLv = B.levelInfo(s.exp).lv;
    s.exp += (RARITY[rarity] || RARITY['普通']).exp + Math.floor(Math.random() * 4);
    var afterLv = B.levelInfo(s.exp).lv;
    showCatchPop(id, rarity, sz, s.bucketEquipped);
    syncToolVisuals(); updateQuick(); if (B.panelOpen) renderPanel();
    if (afterLv > beforeLv) { setTimeout(function () { toast('赶海等级提升到 <b>Lv.' + afterLv + '</b>！稀有海货概率提升', true); sfx('chime'); }, 650); }
    return true;
  };
  B.sellAll = function () {
    var s = B.state(); if (!s.catches.length) { toast('渔获篓是空的，先去赶海或钓鱼吧'); return 0; }
    var total = 0, counts = s.catches.length;
    s.catches.forEach(function (c) { var p = itemMeta(c.id).price || 10; total += Math.round(p * (0.7 + c.size * 0.5) * ((RARITY[c.rarity] || {}).key === 'legend' ? 1.15 : 1)); });
    s.catches = []; s.sold += counts;
    var g = G(); if (g && g.addMoney) g.addMoney(total, '渔具屋回收海货 ×' + counts);
    toast('回收了 <b>' + counts + '</b> 只海货，收入 <b>+¥' + total + '</b>', true); sfx('coin');
    syncToolVisuals(); updateQuick(); renderPanel();
    return total;
  };

  // ===================== 赶海动作 =====================
  B.busy = null;
  B.setTool = function (tool, silent) {
    var s = B.state(); if (!s.hasTools) { toast('先去木板路旁的<b>栖霞赶海渔具屋</b>领取装备（就在这片海滩入口）'); return false; }
    if (B.busy) { toast('先忙完手上的动作'); return false; }
    if (B.fish) B.cancelFish(true);
    if (tool === 'bucket') {
      if (s.bucketEquipped && s.catches.length > 3) { toast('水桶里还有 <b>' + s.catches.length + '</b> 只海货，先去渔具屋结算（手持最多只能拿 3 只）'); return false; }
      s.bucketEquipped = !s.bucketEquipped;
      if (!silent) { toast(s.bucketEquipped ? '拿出水桶：最多能装 <b>50</b> 只海货，手上的海货已放进桶里' : '收起水桶：现在手上最多拿 <b>3</b> 只'); sfx(s.bucketEquipped ? 'buy' : 'uiBack'); }
    } else {
      if (s.activeTool === tool) { s.activeTool = 'none'; if (!silent) { toast(tool === 'tongs' ? '收起了赶海夹' : '收起了钓鱼竿'); sfx('uiBack'); } }
      else { s.activeTool = tool; if (!silent) { toast(tool === 'tongs' ? '拿出<b>赶海夹</b>：靠近冒泡的沙洞、礁石、潮池按 E 夹取' : '拿出<b>钓鱼竿</b>：走到海滩边的钓鱼点按 E 抛竿'); sfx('ui'); } }
    }
    syncToolVisuals(); updateQuick();
    return true;
  };
  B.spotAction = function (spot) {
    var s = B.state();
    if (B.fish) { toast('先把鱼竿收起来，再赶海'); return; }
    if (B.busy) return;
    if (!spot.alive) { toast('这里刚刚被翻过，过一会儿再来看看'); return; }
    if (!s.hasTools) { toast('先去木板路旁的<b>栖霞赶海渔具屋</b>领取赶海夹和鱼竿'); tip('渔具屋就在海滩入口的木板路旁，柜台处按 E 领取。', 4600); return; }
    if (s.activeTool !== 'tongs') B.setTool('tongs', true);
    if (s.catches.length >= B.capacity()) {
      toast(s.bucketEquipped ? '水桶满了（50/50），去渔具屋结算海货吧' : '手上拿不下了（3/3）！按 <b>3</b> 拿出水桶可装 50 只'); sfx('fail'); return;
    }
    // 面向赶海点
    var p = P(); if (p) { var dx = spot.x - p.x, dz = spot.z - p.z; p.yaw = Math.atan2(-dx, -dz); p.vx = p.vz = 0; if (p.actor) p.actor.group.rotation.y = p.yaw + Math.PI; }
    B.busy = { type: 'forage', t: 0, dur: 0.74, spot: spot, hit: false };
    p.inputLocked = true; p.vx = 0; p.vz = 0;
    sfx('whoosh');
    if (rigTongs) rigTongs.userData.anim = 1; if (viewTongs) viewTongs.userData.anim = 1;
  };
  function finishForage() {
    var b = B.busy; if (!b || b.type !== 'forage') return;
    var spot = b.spot, p = P(); B.busy = null; if (p) p.inputLocked = false;
    if (rigTongs) rigTongs.userData.anim = 0; if (viewTongs) viewTongs.userData.anim = 0;
    if (!spot.alive) return;
    var res = B.pickForage(spot);
    if (B.addCatch(res.id, res.rarity)) {
      sfx(res.rarity === '传说' || res.rarity === '史诗' ? 'chime' : 'ok');
      spot.alive = false; spot.respawn = rnd(22, 38);
      spot.targets.forEach(function (m) { m.visible = false; });
      spot.bubbles.forEach(function (b2) { b2.m.visible = false; });
      if (spot.ring) spot.ring.material.opacity = 0;
      splashAt(spot.x, spot.y + 0.2, spot.z, 4);
    }
  }

  // ===================== 钓鱼 =====================
  B.fish = null;
  B.onRodAction = function (fs) {
    var s = B.state(), f = B.fish;
    if (f && f.spot === fs) {
      if (f.phase === 'wait') { B.failFish('收竿太早了，鱼被吓跑了…'); }
      else if (f.phase === 'bite') { hookFish(); }
      return;
    }
    if (f) { toast('正在钓鱼中…先专心理好这一竿'); return; }
    if (B.busy) return;
    if (!s.hasTools) { toast('先去木板路旁的<b>栖霞赶海渔具屋</b>领取钓鱼竿和水桶'); tip('渔具屋就在海滩入口的木板路旁，柜台处按 E 领取。', 4600); return; }
    if (s.activeTool !== 'rod') B.setTool('rod', true);
    if (s.catches.length >= B.capacity()) {
      toast(s.bucketEquipped ? '水桶满了（50/50），去渔具屋结算海货吧' : '手上拿不下了（3/3）！按 <b>3</b> 拿出水桶可装 50 只'); sfx('fail'); return;
    }
    startFish(fs);
  };
  function startFish(fs) {
    var p = P(); if (!p) return;
    // 面向海面（+z）
    p.yaw = Math.PI; p.vx = 0; p.vz = 0; if (p.actor) p.actor.group.rotation.y = 0;
    var tip = activeRodTip(); var start = new THREE.Vector3();
    if (tip) tip.getWorldPosition(start); else start.set(p.x + 0.4, p.y + 1.5, p.z + 0.4);
    var end = new THREE.Vector3(fs.target.x, fs.target.y, fs.target.z);
    B.fish = { spot: fs, phase: 'cast', t: 0, dur: 0.62, wait: 0, window: 1.35, progress: 0, tension: 0.22, start: start.clone(), end: end, fish: null, reelHold: false, lineOut: 0 };
    bobber.visible = true; lineMesh.visible = true;
    ripples.forEach(function (r) { r.m.visible = false; });
    sfx('whoosh');
    fishHudShow('cast');
  }
  function hookFish() {
    var f = B.fish; if (!f || f.phase !== 'bite') return;
    f.phase = 'reel'; f.t = 0; f.progress = 0; f.tension = 0.22; f.fish = B.pickFish();
    splashAt(f.end.x, f.end.y + 0.05, f.end.z, 10); sfx('confirm'); fishHudShow('reel');
  }
  B.failFish = function (msg) {
    if (!B.fish) return;
    if (msg) { toast(msg); sfx('fail'); }
    B.fish = null; bobber.visible = false; lineMesh.visible = false; ripples.forEach(function (r) { r.m.visible = false; });
    fishHudShow(null);
  };
  B.cancelFish = function (quiet) { if (!B.fish) return; if (!quiet) toast('收起了鱼竿'); B.fish = null; bobber.visible = false; lineMesh.visible = false; ripples.forEach(function (r) { r.m.visible = false; }); fishHudShow(null); };
  function landFish() {
    var f = B.fish; if (!f) return;
    var res = f.fish, end = f.end.clone();
    B.fish = null; bobber.visible = false; lineMesh.visible = false; ripples.forEach(function (r) { r.m.visible = false; }); fishHudShow(null);
    if (!B.addCatch(res.id, res.rarity)) { return; }
    splashAt(end.x, end.y + 0.1, end.z, 12);
    sfx(res.rarity === '传说' || res.rarity === '史诗' ? 'chime' : 'ok');
    // 鱼跃出水动画
    jumps.push({ t: 0, dur: 1.05, x: end.x, y: end.y, z: end.z, rarity: res.rarity, id: res.id });
    var fm = fishJumpMesh.userData; fm.baseColor = (RARITY[res.rarity] || RARITY['普通']).color;
  }

  // ===================== 更新循环 =====================
  B.tick = function (dt) {
    if (!actorTools && P() && P().actor) buildWorldToolVisuals();
    var s = B.state(), p = P(), t = performance.now() * 0.001;
    // 赶海动作推进
    if (B.busy && B.busy.type === 'forage') {
      B.busy.t += dt;
      var k = clamp(B.busy.t / B.busy.dur, 0, 1);
      // 夹子开合动画：张开 → 夹紧
      var open = k < 0.55 ? 1 : Math.max(0, 1 - (k - 0.55) / 0.3);
      if (rigTongs && rigTongs.userData.armL) { rigTongs.userData.armL.rotation.z = -open * 0.12; rigTongs.userData.armR.rotation.z = open * 0.12; }
      if (viewTongs && viewTongs.userData.armL) { viewTongs.userData.armL.rotation.z = -open * 0.12; viewTongs.userData.armR.rotation.z = open * 0.12; }
      if (B.busy.t >= B.busy.dur) finishForage();
    } else {
      [rigTongs, viewTongs].forEach(function (rg) {
        if (rg && rg.userData.armL) { rg.userData.armL.rotation.z = -(rg.userData.open || 1) * 0.11; rg.userData.armR.rotation.z = (rg.userData.open || 1) * 0.11; }
      });
    }

    // 赶海点气泡 / 螃蟹 / 高亮圈 / 重生
    var playerNear = p && Math.abs(p.x + 560) < 480 && p.z > 1190;
    spots.forEach(function (sp) {
      if (!sp.alive) {
        sp.respawn -= dt;
        if (sp.respawn <= 0) {
          sp.alive = true;
          sp.targets.forEach(function (m) { m.visible = true; });
          sp.bubbles.forEach(function (b) { b.m.visible = true; });
        }
      } else {
        sp.bubbles.forEach(function (b) {
          if (!b.m.visible) return;
          var ph = (t * b.sp + b.ph) % 1;
          b.m.position.y = b.base + ph * 0.46; var sc = Math.sin(ph * Math.PI); b.m.scale.setScalar(0.35 + sc * 0.95);
        });
        // 蛏子洞喷水柱脉冲（考据：小方趣生活1 第41章）
        sp.jets.forEach(function (j) {
          var ph = (t * 0.5 + j.ph) % 1;
          j.m.scale.y = 0.6 + ph * 0.7;
          j.top.position.y = j.base + 0.16 + ph * 0.22;
          j.top.scale.setScalar(0.4 + Math.sin(ph * Math.PI) * 0.7);
        });
        if (sp.crabRig) {
          sp.crabRig.userData.claws.forEach(function (c, i) { c.rotation.x = Math.sin(t * 2.4 + i * 1.7 + sp.ph) * 0.25; c.position.y = 0.13 + Math.sin(t * 2.4 + i) * 0.025; });
          sp.crabRig.rotation.y = Math.sin(t * 0.9 + sp.ph) * 0.3;
          sp.crabRig.position.x = 0.36 + Math.sin(t * 0.5 + sp.ph) * 0.04;
        }
      }
      if (sp.ring) {
        var d = p ? Math.hypot(p.x - sp.x, p.z - sp.z) : 99;
        var show = sp.alive && s.hasTools && s.activeTool === 'tongs' && !B.fish && d < 5.5;
        sp.ring.material.opacity = show ? 0.55 + Math.sin(t * 4 + sp.ph) * 0.22 : 0;
        sp.ring.scale.setScalar(show ? 1 + Math.sin(t * 4 + sp.ph) * 0.04 : 1);
        sp.ring.rotation.z = t * 0.4;
        if (sp.ring2) { sp.ring2.material.opacity = show ? 0.5 + Math.sin(t * 4 + sp.ph + 1.2) * 0.25 : 0; sp.ring2.scale.setScalar(show ? 1 + Math.sin(t * 3 + sp.ph) * 0.12 : 1); }
      }
      // 动态交互标签
      if (sp.it) {
        sp.it.enabled = sp.alive && !B.busy && !(B.fish && B.fish.phase !== 'cast');
        sp.it.label = !s.hasTools ? '赶海点 · ' + sp.meta.name + '（先去领工具）' : (s.activeTool === 'tongs' ? '赶海夹 · ' + sp.meta.verb + '（E）' : '赶海点 · ' + sp.meta.name + '（E 换夹子）');
      }
    });

    // 钓鱼点交互标签
    var f = B.fish;
    fishingSpots.forEach(function (fs) {
      if (!fs.it) return;
      fs.it.enabled = !B.busy;
      if (f && f.spot === fs) {
        fs.it.label = f.phase === 'wait' ? '钓鱼 · 静候咬钩（E 提竿）' : f.phase === 'bite' ? '咬钩了！按 E 提竿' : f.phase === 'reel' ? '收线中 · 按住 E' : '钓鱼 · 抛竿中…';
      } else if (!s.hasTools) fs.it.label = '钓鱼点（先去渔具屋领鱼竿）';
      else fs.it.label = s.activeTool === 'rod' ? '钓鱼点 · 抛竿（E）' : '钓鱼点 · 抛竿（E 换鱼竿）';
    });

    // 钓鱼状态机
    if (f) {
      f.t += dt;
      var tip = activeRodTip(), tipPos = new THREE.Vector3();
      if (tip) tip.getWorldPosition(tipPos); else if (p) tipPos.set(p.x + 0.3, p.y + 1.4, p.z + 0.3);
      var end = f.end;
      if (f.phase === 'cast') {
        var k2 = clamp(f.t / f.dur, 0, 1);
        var bx = f.start.x + (end.x - f.start.x) * k2, bz = f.start.z + (end.z - f.start.z) * k2;
        var by = f.start.y + (end.y - f.start.y) * k2 + Math.sin(k2 * Math.PI) * 2.1;
        bobber.position.set(bx, by, bz);
        updateLine(tipPos, bobber.position);
        if (k2 >= 1) {
          f.phase = 'wait'; f.t = 0; f.wait = rnd(2.0, 4.2);
          splashAt(end.x, end.y + 0.02, end.z, 5); sfx('step');
          ripples.forEach(function (r) { r.m.visible = true; }); fishHudShow('wait');
        }
      } else if (f.phase === 'wait') {
        bobber.position.set(end.x + Math.sin(t * 1.3) * 0.05, end.y + Math.sin(t * 2.6) * 0.035, end.z + Math.cos(t * 1.1) * 0.05);
        updateLine(tipPos, bobber.position);
        if (f.t >= f.wait) { f.phase = 'bite'; f.t = 0; f.window = 1.4; splashAt(end.x, end.y, end.z, 6); sfx('ui'); fishHudShow('bite'); }
      } else if (f.phase === 'bite') {
        bobber.position.set(end.x + Math.sin(t * 24) * 0.05, end.y - 0.16 + Math.sin(t * 18) * 0.045, end.z + Math.cos(t * 22) * 0.05);
        updateLine(tipPos, bobber.position);
        if (f.t >= f.window) B.failFish('鱼跑掉了…下次浮漂下沉时要快点按 E 提竿');
      } else if (f.phase === 'reel') {
        var inp = XF.input, down = !!(inp && ((inp.isDown && inp.isDown('interact')) || (inp.keys && inp.keys['KeyE'])));
        if (down) { f.progress += dt * 0.62; f.tension += dt * 0.56; } else { f.progress -= dt * 0.09; f.tension -= dt * 0.62; }
        f.tension = clamp(f.tension, 0, 1); f.progress = clamp(f.progress, 0, 1);
        if (f.tension > 0.93) { f.progress = Math.max(0, f.progress - dt * 0.34); splashAt(end.x, end.y, end.z, 3); }
        // 浮漂被鱼拖着左右游动
        bobber.position.set(end.x + Math.sin(t * 3.4) * 0.65, end.y - 0.14 + Math.sin(t * 9) * 0.04, end.z + Math.cos(t * 2.7) * 0.45);
        updateLine(tipPos, bobber.position);
        ripples.forEach(function (r) { r.m.position.set(bobber.position.x, end.y - 0.01, bobber.position.z); });
        updateFishHudReel(f.progress, f.tension);
        if (f.progress >= 1) landFish();
        else if (f.t > 9.5 || (p && Math.hypot(p.x - f.spot.x, p.z - f.spot.z) > 9)) B.failFish('离钓鱼点太远，鱼儿挣脱了');
      }
    }

    // 水波纹
    if (f && (f.phase === 'wait' || f.phase === 'cast')) {
      ripples.forEach(function (r) {
        r.m.position.set(bobber.position.x, f.end.y - 0.01, bobber.position.z);
        var ph = (t * 0.55 + r.ph) % 1; r.m.scale.setScalar(0.5 + ph * 2.4); r.m.material.opacity = (1 - ph) * 0.55;
      });
    }
    // 粒子
    splashParts.forEach(function (sp) {
      if (!sp.active) return;
      sp.t += dt; sp.vy -= 9.8 * dt;
      sp.m.position.x += sp.vx * dt; sp.m.position.y += sp.vy * dt; sp.m.position.z += sp.vz * dt;
      sp.m.scale.setScalar(Math.max(0.05, 1 - sp.t * 1.6));
      if (sp.t > 0.7) { sp.active = false; sp.m.visible = false; }
    });
    // 鱼跃
    jumps = jumps.filter(function (j) {
      j.t += dt; var k3 = clamp(j.t / j.dur, 0, 1);
      if (j.t <= dt) {
        fishJumpMesh.visible = true;
        var col = new THREE.Color((RARITY[j.rarity] || RARITY['普通']).color).lerp(new THREE.Color(0xd6f2ff), 0.55);
        fishJumpMesh.children[0].material.color.copy(col);
      }
      var arc = Math.sin(k3 * Math.PI) * 1.55;
      fishJumpMesh.position.set(j.x + (k3 - 0.5) * 1.3, j.y + 0.1 + arc, j.z - 0.5);
      fishJumpMesh.rotation.set(0.2, 0.4 + k3 * 1.2, -0.9 + k3 * 1.6);
      if (k3 >= 1) { fishJumpMesh.visible = false; splashAt(j.x + 0.5, j.y, j.z - 0.5, 6); return false; }
      return true;
    });

    // 工具视觉同步（相机空间 viewRig）——R37：仅在真实海滩区域（z>1120）且已拿到赶海工具时才显示
    var fp = p && (p.firstPerson || p.camDist <= 2.1);
    var onBeachNow = !!(p && p.z > 1120);
    if (B._onBeach === undefined) B._onBeach = onBeachNow;
    if (B._onBeach !== onBeachNow) { B._onBeach = onBeachNow; syncToolVisuals(); }
    if (viewRig && XF.engine && XF.engine.camera) {
      var cam = XF.engine.camera;
      var showView = fp && onBeachNow && s.hasTools && !(XF.ui.cam && XF.ui.cam.active) && !(XF.ui.hud && XF.ui.hud.vis === false);
      // 若处于回顾/对话/面板，收起视角模型
      if (XF.ui.dialogue && XF.ui.dialogue.isOpen && XF.ui.dialogue.isOpen()) showView = false;
      if (XF.ui.phone && XF.ui.phone.open) showView = false;
      if (XF.ui.map && XF.ui.map.vis) showView = false;
      if (B.panelOpen) showView = false;
      viewRig.visible = !!showView;
      if (showView) {
        viewRig.position.copy(cam.position); viewRig.quaternion.copy(cam.quaternion);
        // 走路轻微晃动
        var bobX = Math.sin(P().speed * 1.6 + t * 6.5) * 0.012 * Math.min(1, P().speed / 5);
        var bobY = Math.abs(Math.sin(t * 7.2)) * 0.018 * Math.min(1, P().speed / 5);
        viewRig.translateX(bobX); viewRig.translateY(bobY);
        viewTongs.visible = onBeachNow && s.activeTool === 'tongs'; viewRod.visible = onBeachNow && s.activeTool === 'rod'; viewBucket.visible = onBeachNow && s.bucketEquipped;
        // 收线时鱼竿轻抖
        if (f && f.phase === 'reel') { viewRod.position.y = -0.48 + Math.sin(t * 20) * 0.015; viewRod.rotation.x = -1.02 + Math.sin(t * 15) * 0.035; }
        else { viewRod.position.y = -0.48; viewRod.rotation.x = -1.02; }
        if (f && (f.phase === 'bite' || f.phase === 'wait')) viewRod.rotation.x = -1.02 - (f.phase === 'bite' ? 0.06 : 0);
      }
    }
    // 第三人称手持工具跟随角色；桶口渔获可见
    if (actorTools) {
      var camDist = p ? p.camDist : 3;
      actorTools.visible = onBeachNow && !(p && (p.firstPerson || camDist <= 2.1));
      if (!onBeachNow) { if (rigTongs) rigTongs.visible = false; if (rigRod) rigRod.visible = false; if (rigBucket) rigBucket.visible = false; if (rigHands) rigHands.visible = false; }
      if (rigRod && rigRod.visible) { rigRod.rotation.x = -0.98 + (f && f.phase === 'reel' ? Math.sin(t * 16) * 0.05 : 0); }
    }
    // 快捷栏容量刷新（避免每帧写 DOM）
    var quickKey = s.catches.length + '/' + B.capacity() + '/' + s.activeTool + '/' + (s.bucketEquipped ? 1 : 0) + '/' + s.hasTools;
    if (quickKey !== B._quickKey) updateQuick();
  };
  function updateLine(a, b) {
    if (!lineMesh) return;
    var pos = lineMesh.geometry.attributes.position;
    pos.setXYZ(0, a.x, a.y, a.z); pos.setXYZ(1, b.x, b.y, b.z); pos.needsUpdate = true;
    lineMesh.geometry.computeBoundingSphere();
  }

  // ===================== 热键 =====================
  B.handleKeys = function (just) {
    if (!just) return false;
    if (B.panelOpen) {
      if (just['KeyG'] || just['Escape'] || just['Enter']) { closePanel(); return true; }
      return true;
    }
    if (just['KeyG']) { B.openPanel('book'); return true; }
    if (just['Digit1']) { B.setTool('tongs'); return true; }
    if (just['Digit2']) { B.setTool('rod'); return true; }
    if (just['Digit3']) { B.setTool('bucket'); return true; }
    return false;
  };

  // ===================== UI 注入 =====================
  var UI_READY = false, quickEl, fishHud, catchPop, modalRoot, modalMask, bookTab = 'book', popTimer = 0;
  function $(id) { return document.getElementById(id); }
  function svgIcon(kind) {
    if (kind === 'tongs') return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4l3 10-2 6 2 7"/><path d="M21 4l-3 10 2 6-2 7"/><circle cx="16" cy="14" r="1.6" fill="currentColor"/><path d="M12 22h8"/></svg>';
    if (kind === 'rod') return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 27C12 21 19 13 26 4"/><path d="M26 4v13"/><circle cx="26" cy="18" r="2.2"/><path d="M9 24l-3 4 5-2"/></svg>';
    if (kind === 'bucket') return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11h18l-2 15H9z"/><path d="M10 11c0-5 12-5 12 0"/><path d="M8 16h16"/></svg>';
    if (kind === 'book') return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6c4-1 8 0 11 2 3-2 7-3 11-2v19c-4-1-8 0-11 2-3-2-7-3-11-2z"/><path d="M16 8v19"/></svg>';
    if (kind === 'fish') return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16c4-7 12-7 17 0-5 7-13 7-17 0z"/><path d="M21 16l7-5v10z"/><circle cx="9.5" cy="14.5" r="1.2" fill="currentColor"/></svg>';
    return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19c4-8 12-8 16 0-4 5-12 5-16 0z"/><path d="M20 19c2 4 5 6 8 6"/><path d="M8 16c1.5-4 5-6 8-5"/></svg>';
  }
  function injectUI() {
    if (UI_READY) return; UI_READY = true;
    var ui = $('ui'); if (!ui) return;
    // 快捷工具条
    quickEl = document.createElement('div'); quickEl.id = 'beachQuick'; quickEl.className = 'hidden';
    quickEl.innerHTML =
      '<div class="bq-cap"><span id="bqCapTxt">手持 0/3</span><i id="bqCapBar"><b></b></i></div>' +
      '<div class="bq-row">' +
      '  <button class="bq-slot" data-tool="tongs" title="赶海夹 (1)"><span class="bq-k">1</span><span class="bq-ic">' + svgIcon('tongs') + '</span><span class="bq-n">赶海夹</span></button>' +
      '  <button class="bq-slot" data-tool="rod" title="钓鱼竿 (2)"><span class="bq-k">2</span><span class="bq-ic">' + svgIcon('rod') + '</span><span class="bq-n">钓鱼竿</span></button>' +
      '  <button class="bq-slot" data-tool="bucket" title="水桶 (3)"><span class="bq-k">3</span><span class="bq-ic">' + svgIcon('bucket') + '</span><span class="bq-n">水桶</span></button>' +
      '  <button class="bq-slot bq-book" id="bqBook" title="海货图鉴 (G)"><span class="bq-k">G</span><span class="bq-ic">' + svgIcon('book') + '</span><span class="bq-n">图鉴</span></button>' +
      '</div>';
    var hudRoot = $('hud') || ui;
    hudRoot.appendChild(quickEl);
    quickEl.querySelectorAll('.bq-slot[data-tool]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); B.setTool(b.getAttribute('data-tool')); });
    });
    var bk = $('bqBook'); if (bk) bk.addEventListener('click', function (e) { e.stopPropagation(); B.openPanel('book'); });

    // 钓鱼 HUD
    fishHud = document.createElement('div'); fishHud.id = 'fishHud'; fishHud.className = 'hidden';
    fishHud.innerHTML =
      '<div class="fh-top"><span class="fh-badge" id="fhBadge">' + svgIcon('rod') + '</span><div><div class="fh-title" id="fhTitle">抛竿中…</div><div class="fh-sub" id="fhSub">看准浮漂落水的位置</div></div></div>' +
      '<div class="fh-bars" id="fhBars"><div class="fh-barline"><span>收线</span><div class="fh-bar"><i id="fhProg"></i></div></div><div class="fh-barline tension"><span>鱼线张力</span><div class="fh-bar"><i id="fhTens"></i></div></div></div>' +
      '<div class="fh-timer" id="fhTimer"><i id="fhTimerBar"></i></div>';
    hudRoot.appendChild(fishHud);

    // 收获横幅
    catchPop = document.createElement('div'); catchPop.id = 'catchPop'; catchPop.className = 'hidden';
    hudRoot.appendChild(catchPop);

    // 弹窗
    modalRoot = document.createElement('div'); modalRoot.id = 'beachModal'; modalRoot.className = 'beach-mask hidden';
    modalRoot.innerHTML = '<div class="beach-card panel in" id="beachCard"></div>';
    ui.appendChild(modalRoot);
    modalRoot.addEventListener('click', function (e) { if (e.target === modalRoot) closePanel(); });
    modalMask = modalRoot;
    updateQuick();
  }
  function updateQuick() {
    if (!quickEl) return;
    var s = B.state();
    B._quickKey = s.catches.length + '/' + B.capacity() + '/' + s.activeTool + '/' + (s.bucketEquipped ? 1 : 0) + '/' + s.hasTools;
    quickEl.classList.toggle('hidden', !s.hasTools);
    var cap = B.capacity(), n = s.catches.length;
    var txt = $('bqCapTxt'); if (txt) txt.textContent = (s.bucketEquipped ? '水桶 ' : '手持 ') + n + '/' + cap;
    var bar = quickEl.querySelector('#bqCapBar b'); if (bar) bar.style.width = Math.min(100, n / cap * 100) + '%';
    quickEl.classList.toggle('full', n >= cap);
    quickEl.querySelectorAll('.bq-slot[data-tool]').forEach(function (b) {
      var tl = b.getAttribute('data-tool');
      var on = tl === 'bucket' ? s.bucketEquipped : s.activeTool === tl;
      b.classList.toggle('on', on);
      if (tl === 'bucket' && s.bucketEquipped) b.querySelector('.bq-n').textContent = '水桶 ' + n + '/50';
      if (tl === 'bucket' && !s.bucketEquipped) b.querySelector('.bq-n').textContent = '水桶';
    });
  }
  function showCatchPop(id, rarity, sz, inBucket) {
    if (!catchPop) return;
    var rc = RARITY[rarity] || RARITY['普通']; var it = itemMeta(id); var s = B.state();
    catchPop.innerHTML =
      '<div class="cp-icon" style="color:' + rc.color + ';background:' + rc.tint + '">' + svgIcon(FORAGE_IDS.indexOf(id) >= 0 ? 'shell' : 'fish') + '</div>' +
      '<div class="cp-main"><div class="cp-name">' + it.name + ' <span class="cp-rar" style="color:' + rc.color + ';background:' + rc.tint + '">' + rarity + '</span></div>' +
      '<div class="cp-sub">' + sz + ' 斤 · ' + sizeWord(sz) + ' · ' + (inBucket ? '已放进水桶 ' + s.catches.length + '/50' : '拿在手上 ' + s.catches.length + '/3') + '</div></div>' +
      '<div class="cp-star" style="color:' + rc.color + '">' + '★★★★'.slice(0, rc.star) + '</div>';
    catchPop.className = 'show';
    clearTimeout(popTimer);
    popTimer = setTimeout(function () { catchPop.className = 'out'; setTimeout(function () { if (catchPop.className === 'out') catchPop.className = 'hidden'; }, 280); }, 2300);
  }
  function fishHudShow(phase) {
    if (!fishHud) return;
    if (!phase) { fishHud.className = 'hidden'; return; }
    fishHud.className = 'on ' + phase;
    var title = $('fhTitle'), sub = $('fhSub'), bars = $('fhBars'), timer = $('fhTimer');
    bars.style.display = phase === 'reel' ? 'flex' : 'none';
    timer.style.display = phase === 'bite' ? 'block' : 'none';
    if (phase === 'cast') { title.textContent = '抛竿中…'; sub.textContent = '看准浮漂落水的位置'; }
    else if (phase === 'wait') { title.textContent = '静候鱼儿咬钩…'; sub.textContent = '浮漂突然下沉时，立刻按 E 提竿'; }
    else if (phase === 'bite') { title.textContent = '咬钩了！快按 E 提竿！'; sub.textContent = '时机只有一秒多，别犹豫'; }
    else if (phase === 'reel') { title.textContent = '中鱼了！按住 E 收线'; sub.textContent = '张力快满时松一下手，别把鱼线绷断'; }
  }
  function updateFishHudReel(prog, tens) {
    var pEl = $('fhProg'), tEl = $('fhTens'); if (!pEl) return;
    pEl.style.width = (prog * 100).toFixed(1) + '%';
    tEl.style.width = (tens * 100).toFixed(1) + '%';
    tEl.style.background = tens > 0.86 ? 'linear-gradient(90deg,#ff9c5a,#e8524a)' : 'linear-gradient(90deg,#43c9e8,#2a8fd0)';
    var tElParent = tEl.parentElement; if (tElParent) tElParent.classList.toggle('hot', tens > 0.86);
  }

  // ===================== 图鉴 / 装备面板 =====================
  B.panelOpen = false;
  B.openPanel = function (tab) {
    var s = B.state();
    if (!s.hasTools) {
      s.hasTools = true; s.activeTool = 'tongs';
      toast('领到了栖霞赶海装备：<b>赶海夹</b>、<b>钓鱼竿</b>、<b>水桶</b>', true);
      tip('按 1 换赶海夹 · 2 换钓鱼竿 · 3 拿/收水桶 · G 打开海货图鉴。先找冒泡的沙洞或礁石缝试试手！', 6200);
      sfx('chime'); syncToolVisuals(); updateQuick();
    }
    bookTab = tab || 'book';
    B.panelOpen = true;
    if (modalMask) modalMask.classList.remove('hidden');
    var p = P(); if (p) { p.inputLocked = true; p.vx = p.vz = 0; }
    renderPanel();
  };
  function closePanel() {
    if (!B.panelOpen) return;
    B.panelOpen = false;
    if (modalMask) modalMask.classList.add('hidden');
    var p = P(); if (p) p.inputLocked = false;
    sfx('uiBack');
  }
  B.closePanel = closePanel;
  function findFishMeta(id) { return (XF.data.fish || []).filter(function (f) { return f.id === id; })[0] || { id: id, rarity: rarityOf(id), time: '', weather: '' }; }
  function renderPanel() {
    var card = $('beachCard'); if (!card) return;
    var s = B.state(), li = B.levelInfo(s.exp), cap = B.capacity(), n = s.catches.length;
    var totalDistinct = (XF.data.fish || []).length, found = 0;
    (XF.data.fish || []).forEach(function (f) { if (s.caught[f.id] > 0) found++; });
    var head =
      '<div class="bm-head">' +
      '  <div class="bm-title"><span class="bm-ic">' + svgIcon('book') + '</span><div><h2>栖霞海滩 · 赶海手册</h2><p>赶海等级 <b>Lv.' + li.lv + '</b> · 已发现海货 <b>' + found + '/' + totalDistinct + '</b></p></div></div>' +
      '  <button class="bm-close" id="bmClose" title="关闭 (Esc / G)">✕</button>' +
      '</div>' +
      '<div class="bm-tabs"><button class="bm-tab' + (bookTab === 'book' ? ' on' : '') + '" data-tab="book">海货图鉴</button><button class="bm-tab' + (bookTab === 'gear' ? ' on' : '') + '" data-tab="gear">装备与渔获</button>' +
      '  <div class="bm-lv"><span>Lv.' + li.lv + '</span><div class="bm-lvbar"><i style="width:' + Math.round(li.cur / li.need * 100) + '%"></i></div></div>' +
      '</div>';
    var body = '';
    if (bookTab === 'book') {
      body += '<div class="bm-book scroll">';
      var groups = RARITY_ORDER.map(function (rar) {
        var list = (XF.data.fish || []).filter(function (f) { return f.rarity === rar; });
        var rc = RARITY[rar] || RARITY['普通'];
        var cards = list.map(function (f) {
          var cnt = s.caught[f.id] || 0, it = itemMeta(f.id), isForage = FORAGE_IDS.indexOf(f.id) >= 0;
          return '<div class="hk-card' + (cnt > 0 ? ' got' : '') + '" style="--rc:' + rc.color + '">' +
            '<div class="hk-top"><span class="hk-ic" style="color:' + rc.color + ';background:' + rc.tint + '">' + svgIcon(isForage ? 'shell' : 'fish') + '</span>' +
            '<div><div class="hk-name">' + (cnt > 0 ? f.name : '？？？') + '</div><div class="hk-rar" style="color:' + rc.color + '">' + rar + '</div></div>' +
            '<span class="hk-cnt">' + (cnt > 0 ? '×' + cnt : '未发现') + '</span></div>' +
            '<div class="hk-desc">' + (cnt > 0 ? it.desc : '在栖霞海滩' + (isForage ? '用赶海夹找找看' : '用钓鱼竿试试看') + '。') + '</div>' +
            '<div class="hk-meta">' + (isForage ? '赶海' : '钓鱼') + ' · ' + f.time + ' · ' + f.weather + (cnt > 0 ? ' · 最大 ' + (s.best[f.id] || 1) + ' 斤' : '') + '</div>' +
            '</div>';
        }).join('');
        return '<div class="hk-group"><div class="hk-gtitle" style="color:' + rc.color + '"><b>' + rar + '</b><span>' + rc.star + ' 星稀有度</span><i></i></div><div class="hk-grid">' + cards + '</div></div>';
      }).join('');
      body += groups + '</div>';
    } else {
      // 装备 tab
      var tools = [
        { id: 'tongs', name: '赶海夹', key: '1', desc: '夹沙洞、礁石缝和潮池里的海货。靠近赶海点按 E，夹子会自动伸过去。', on: s.activeTool === 'tongs' },
        { id: 'rod', name: '钓鱼竿', key: '2', desc: '在钓鱼点按 E 抛竿；浮漂下沉时按 E 提竿，中鱼后按住 E 收线、张力高时松手。', on: s.activeTool === 'rod' },
        { id: 'bucket', name: '水桶', key: '3', desc: '拿在手上容量从 3 只提升到 50 只；把海货带回渔具屋柜台结算换方币。', on: s.bucketEquipped }
      ];
      body += '<div class="bm-gear scroll">' +
        '<div class="bm-tools">' + tools.map(function (t) {
          return '<div class="bmt-card' + (t.on ? ' on' : '') + '"><div class="bmt-ic">' + svgIcon(t.id) + '</div><div class="bmt-main"><div class="bmt-name">' + t.name + ' <span class="bmt-key">' + t.key + '</span></div><div class="bmt-desc">' + t.desc + '</div></div><button class="btn small ' + (t.on ? 'primary' : '') + ' bmt-btn" data-tool="' + t.id + '">' + (t.on ? '收起' : '拿出') + '</button></div>';
        }).join('') + '</div>' +
        '<div class="bm-catch-head"><div><b>当前渔获</b><span>' + (s.bucketEquipped ? '水桶 ' : '手持 ') + n + '/' + cap + ' · 价值约 ¥' + s.catches.reduce(function (a, c) { return a + Math.round((itemMeta(c.id).price || 10) * (0.7 + c.size * 0.5)); }, 0) + '</span></div>' +
        '<button class="btn small primary" id="bmSell"' + (n ? '' : ' disabled') + '>全部结算回收</button></div>';
      if (!n) body += '<div class="bm-empty">篓子还是空的。去沙滩上找冒泡的沙洞、礁石边的螃蟹，或者到钓鱼点抛一竿吧。</div>';
      else {
        body += '<div class="bm-catches">' + s.catches.map(function (c, ci) {
          var rc = RARITY[c.rarity] || RARITY['普通'], it = itemMeta(c.id);
          return '<div class="bc-item" style="--rc:' + rc.color + '"><span class="bc-ic" style="color:' + rc.color + ';background:' + rc.tint + '">' + svgIcon(FORAGE_IDS.indexOf(c.id) >= 0 ? 'shell' : 'fish') + '</span><div class="bc-main"><b>' + it.name + '</b><span style="color:' + rc.color + '">' + c.rarity + ' · ' + c.size + ' 斤</span></div><button class="bc-drop" data-drop="' + ci + '" title="放生">放生</button></div>';
        }).join('') + '</div>';
      }
      body += '<div class="bm-tip">提示：不拿水桶时手上最多拿 3 只；按 3 拿出水桶后容量变为 50 只。在渔具屋柜台可以一键结算全部渔获。</div></div>';
    }
    card.innerHTML = head + body;
    var cl = $('bmClose'); if (cl) cl.addEventListener('click', closePanel);
    card.querySelectorAll('.bm-tab').forEach(function (b) { b.addEventListener('click', function () { bookTab = b.getAttribute('data-tab'); renderPanel(); }); });
    card.querySelectorAll('.bmt-btn').forEach(function (b) { b.addEventListener('click', function () { B.setTool(b.getAttribute('data-tool')); renderPanel(); }); });
    card.querySelectorAll('.bc-drop').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = parseInt(b.getAttribute('data-drop'), 10); var ss = B.state();
        if (ss.catches[idx]) { var c = ss.catches[idx]; ss.catches.splice(idx, 1); toast('放生了 ' + itemMeta(c.id).name); syncToolVisuals(); updateQuick(); renderPanel(); }
      });
    });
    var sellBtn = $('bmSell'); if (sellBtn) sellBtn.addEventListener('click', function () { B.sellAll(); });
  }

  // ===================== 初始化入口 =====================
  B.init = function (sc) {
    scene = sc; initMats();
    spawnFishingSpots();   // 先生成钓鱼点，赶海点自动避开
    spawnForage();
    spawnEastForage();     // R18：东滩（小说里岛东面的赶海沙滩）也撒一片赶海点
    buildKiosk();
    buildBeachScenery();   // 东滩/栖霞海岸静态装饰：遮阳伞、海鸥、海豹石、海货道具、远帆
    buildFishingFx();
    buildWorldToolVisuals();
    injectUI();
    syncToolVisuals();
    updateQuick();
  };

  B.giveToolsForTest = function () {
    var s = B.state(); s.hasTools = true; s.activeTool = 'tongs'; syncToolVisuals(); updateQuick();
  };
})();