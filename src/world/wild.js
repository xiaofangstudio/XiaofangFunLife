/* 小方趣生活 · R18 荒岛荒野（wild.js）
 * 小说里的方岛：城区只是岛中部一块现代化街区，城区之外是大片生机勃勃的绿色覆盖的丘陵与海岸线。
 * 本文件在城区以外、沙滩以内的一整圈荒岛上撒野树/松树/灌木/乱石/荒草/野花/枯木/废弃石屋残墙，
 * 并有东滩（平缓沙质赶海沙滩）的漂木与滨海荒草；全部按高度贴地、确定性随机、按材质合并成少数网格。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  var W = (XF.world.wild = { stats: {} });

  function std(c, r) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.93 : r, metalness: 0 }); }
  var MAT = null, buckets = null;
  function initMats() {
    if (MAT) return;
    MAT = {
      trunk: std(0x6b5238, 0.95), trunkD: std(0x4f3d2b, 0.95),
      leafA: std(0x3a6a2e, 0.92), leafB: std(0x53803a, 0.92), leafC: std(0x7c7834, 0.92), leafD: std(0x33603a, 0.92),
      bushA: std(0x467235, 0.95), bushB: std(0x64883f, 0.95), bushDry: std(0x87803f, 0.95),
      rockA: std(0x8d8981, 0.96), rockB: std(0x6d6962, 0.96), rockC: std(0xa39c8f, 0.96),
      tuftA: std(0x78914a, 0.96), tuftB: std(0xa09555, 0.96),
      flY: std(0xffd84a, 0.7), flW: std(0xf6f1de, 0.7), flP: std(0xf08fb0, 0.7),
      dead: std(0x7d6a55, 0.95), drift: std(0xbaa98c, 0.95),
      ruinA: std(0x9c958a, 0.96), ruinB: std(0x7e786e, 0.96), soil: std(0x7a6449, 0.98)
    };
    buckets = {};
  }
  function put(matName, geo) { (buckets[matName] || (buckets[matName] = [])).push(geo); }
  function flush(parent, prefix) {
    var n = 0;
    for (var k in buckets) {
      var arr = buckets[k]; if (!arr || !arr.length) continue;
      var merged = U.mergeGeoms(arr);
      var m = new THREE.Mesh(merged, MAT[k]);
      m.castShadow = (k !== 'tuftA' && k !== 'tuftB' && k !== 'flY' && k !== 'flW' && k !== 'flP');
      m.receiveShadow = true;
      m.name = prefix + '_' + k;
      parent.add(m); n += arr.length;
    }
    buckets = {};
    return n;
  }

  // ---------- 单个植株/石头（都把几何体直接平移到世界坐标后丢进桶里）----------
  function tree(x, y, z, s, kind, r) {
    var ang = r() * 6.283;
    if (kind === 'pine') {
      var th = 2.6 * s;
      var tr = new THREE.CylinderGeometry(0.14 * s, 0.26 * s, th, 6); tr.translate(x, y + th / 2 - 0.1, z); put('trunkD', tr);
      var lm = r() < 0.5 ? 'leafD' : 'leafA';
      [[1.55, 2.3, 2.95], [1.15, 1.9, 4.35], [0.72, 1.5, 5.55]].forEach(function (c, i) {
        var cg = new THREE.ConeGeometry(c[0] * s * (0.92 + r() * 0.16), c[1] * s, 7);
        cg.rotateY(ang + i * 0.6); cg.translate(x + (r() - 0.5) * 0.15, y + c[2] * s, z + (r() - 0.5) * 0.15);
        put(lm, cg);
      });
      return;
    }
    // 阔叶/野树：歪一点更有野气
    var h = (2.3 + r() * 1.2) * s;
    var trunk = new THREE.CylinderGeometry(0.16 * s, 0.3 * s, h, 6);
    trunk.rotateZ((r() - 0.5) * 0.22); trunk.rotateX((r() - 0.5) * 0.18); trunk.translate(x, y + h / 2 - 0.1, z);
    put('trunk', trunk);
    var pal = ['leafA', 'leafB', 'leafA', 'leafC'];
    var lm2 = pal[Math.floor(r() * pal.length)];
    var k = 2 + (r() < 0.5 ? 1 : 0);
    for (var i = 0; i < k; i++) {
      var rad = (1.35 + r() * 0.75) * s;
      var g = new THREE.IcosahedronGeometry(rad, 0);
      g.scale(1.05 + r() * 0.3, 0.82 + r() * 0.22, 1.05 + r() * 0.3);
      g.rotateY(r() * 6.28);
      g.translate(x + (i === 0 ? 0 : (r() - 0.5) * 1.9 * s), y + h + (i === 0 ? 0.5 * s : (r() - 0.2) * 0.8 * s), z + (i === 0 ? 0 : (r() - 0.5) * 1.9 * s));
      put(lm2, g);
    }
  }
  function bush(x, y, z, s, r) {
    var m = ['bushA', 'bushB', 'bushA', 'bushDry'][Math.floor(r() * 4)];
    var n = 1 + (r() < 0.45 ? 1 : 0);
    for (var i = 0; i < n; i++) {
      var g = new THREE.IcosahedronGeometry((0.7 + r() * 0.55) * s, 0);
      g.scale(1.15 + r() * 0.35, 0.72 + r() * 0.2, 1.15 + r() * 0.35); g.rotateY(r() * 6.28);
      g.translate(x + (i ? (r() - 0.5) * 1.1 * s : 0), y + 0.42 * s + (i ? 0.12 : 0), z + (i ? (r() - 0.5) * 1.1 * s : 0));
      put(m, g);
    }
  }
  function rock(x, y, z, s, r) {
    var m = ['rockA', 'rockB', 'rockC'][Math.floor(r() * 3)];
    var g = new THREE.IcosahedronGeometry(s, 0);
    g.scale(1.0 + r() * 0.5, 0.62 + r() * 0.4, 0.9 + r() * 0.5);
    g.rotateX((r() - 0.5) * 0.7); g.rotateY(r() * 6.28);
    g.translate(x, y + s * 0.3, z); put(m, g);
  }
  function tuft(x, y, z, s, r) {
    var m = r() < 0.62 ? 'tuftA' : 'tuftB';
    for (var i = 0; i < 3; i++) {
      var g = new THREE.ConeGeometry(0.2 * s, (0.55 + r() * 0.35) * s, 4);
      g.rotateZ((r() - 0.5) * 0.5); g.rotateX((r() - 0.5) * 0.4); g.rotateY(r() * 6.28);
      g.translate(x + (r() - 0.5) * 0.42 * s, y + 0.26 * s, z + (r() - 0.5) * 0.42 * s);
      put(m, g);
    }
  }
  function flower(x, y, z, s, r) {
    var m = ['flY', 'flW', 'flP', 'flY'][Math.floor(r() * 4)];
    for (var i = 0; i < 2; i++) {
      var fx = x + (r() - 0.5) * 0.5, fz = z + (r() - 0.5) * 0.5;
      var st = new THREE.CylinderGeometry(0.025, 0.03, 0.34, 4); st.translate(fx, y + 0.17, fz); put('tuftA', st);
      var hd = new THREE.IcosahedronGeometry(0.11 + r() * 0.05, 0); hd.translate(fx, y + 0.36, fz); put(m, hd);
    }
  }
  function deadTree(x, y, z, s, r) {
    var h = (2.2 + r() * 1.1) * s;
    var t = new THREE.CylinderGeometry(0.1 * s, 0.24 * s, h, 5); t.rotateZ((r() - 0.5) * 0.3); t.translate(x, y + h / 2, z); put('dead', t);
    for (var i = 0; i < 2; i++) {
      var b = new THREE.CylinderGeometry(0.045 * s, 0.09 * s, 1.3 * s, 4);
      b.rotateZ(0.7 + r() * 0.5); b.rotateY(r() * 6.28); b.translate(x, y + h * (0.68 + i * 0.18), z); put('dead', b);
    }
  }
  function ruin(x, y, z, r) {
    // 废弃石屋残墙：一段半塌的矮墙 + 散落石块
    var ang = r() * 3.14, w = 5 + r() * 2.2;
    var wall = new THREE.BoxGeometry(w, 1.5, 0.6); wall.rotateY(ang); wall.translate(x, y + 0.7, z); put('ruinA', wall);
    var wall2 = new THREE.BoxGeometry(2.4, 1.05, 0.6); wall2.rotateY(ang + 1.57); wall2.translate(x + Math.cos(ang) * w * 0.42, y + 0.5, z - Math.sin(ang) * w * 0.42); put('ruinB', wall2);
    var gap = new THREE.BoxGeometry(1.5, 0.85, 0.62); gap.rotateY(ang); gap.translate(x - Math.cos(ang) * w * 0.42, y + 0.42, z + Math.sin(ang) * w * 0.42); put('ruinB', gap);
    for (var i = 0; i < 5; i++) {
      var g = new THREE.BoxGeometry(0.5 + r() * 0.6, 0.3 + r() * 0.3, 0.4 + r() * 0.5);
      g.rotateY(r() * 6.28); g.rotateX(r() * 0.5);
      g.translate(x + Math.cos(ang) * (r() - 0.5) * w * 1.3 + (r() - 0.5) * 2.5, y + 0.16, z - Math.sin(ang) * (r() - 0.5) * w * 1.3 + (r() - 0.5) * 2.5);
      put('ruinA', g);
    }
  }

  W.init = function (scene) {
    initMats();
    var T = XF.world.terrain; if (!T || !T.urban) return null;
    var grp = new THREE.Group(); grp.name = 'wildRing'; scene.add(grp);
    var r = U.rng(20261219), rnd = function (a, b) { return a + r() * (b - a); };
    var st = { trees: 0, pines: 0, bushes: 0, rocks: 0, tufts: 0, flowers: 0, dead: 0, drift: 0, ruins: 0 };
    // 1) 荒野环：城区外、离水线 >14m 的荒岛陆地
    for (var i = 0; i < 34000; i++) {
      var x = rnd(-1560, 1800), z = rnd(-1320, 1700);
      var d = T.sd(x, z); if (d > -13) continue;
      if (T.urban(x, z) || T.westBeach(x, z) || T.eastBeach(x, z)) continue;
      // R66：中央车站位于城区边界外的北岸丘陵，荒野环此前会把野生乔木/灌木/岩石直接种进站厅和站前台阶
      if (x > -110 && x < 110 && z > -950 && z < -800) continue;
      var h = T.heightAt(x, z);
      var k = r();
      var nearCoast = d > -45;
      if (nearCoast && k > 0.3) k = 0.05 + k * 0.2; // 靠海岸植被稀疏一点
      if (z > 130 && z < 370 && x > 1280 && k > 0.22) k = 0.05; // 跨海大桥走廊：只留草
      // 林地成片（和地形着色的林地块用同一噪声）：林地树密、开阔草坡多草丛少树
      var cl = U.fbm(U.noise2, x * 0.0042 + 21.3, z * 0.0042 + 5.1, 2);
      var clN = U.clamp(cl * 0.85 + 0.5, 0, 1);
      if (clN > 0.58 && k < 0.6) k *= 0.6;                 // 林地：乔木/灌木成片变密
      else if (clN < 0.45) k = 0.34 + k * 0.55;           // 开阔草坡：多灌木/乱石/草丛，几乎不长乔木
      if (k < 0.15) { tree(x, h, z, 0.95 + r() * 0.65, 'broad', r); st.trees++; }
      else if (k < 0.24) { tree(x, h, z, 0.9 + r() * 0.6, 'pine', r); st.pines++; }
      else if (k < 0.45) { bush(x, h, z, 0.85 + r() * 0.65, r); st.bushes++; }
      else if (k < 0.56) { rock(x, h, z, 0.55 + r() * (r() < 0.18 ? 1.9 : 0.75), r); st.rocks++; }
      else if (k < 0.60) { deadTree(x, h, z, 0.85 + r() * 0.5, r); st.dead++; }
      else if (k < 0.78) { tuft(x, h, z, 0.85 + r() * 0.7, r); st.tufts++; }
      else if (k < 0.82) { flower(x, h, z, 1, r); st.flowers++; }
    }
    // 2) 废弃石屋残墙（荒岛故事感）：在荒野里挑 3 处高一点的草丘
    (function () {
      var picks = 0;
      for (var i = 0; i < 600 && picks < 3; i++) {
        var px = rnd(-1420, 1660), pz = rnd(-1150, 1560);
        var pd = T.sd(px, pz); if (pd > -70) continue;
        if (T.urban(px, pz) || T.westBeach(px, pz) || T.eastBeach(px, pz)) continue;
        if (px > -110 && px < 110 && pz > -950 && pz < -800) continue;
        var ph = T.heightAt(px, pz); if (ph < 1.2) continue;
        if (st.ruinPts && st.ruinPts.some(function (q) { return Math.hypot(q[0] - px, q[1] - pz) < 260; })) continue;
        (st.ruinPts = st.ruinPts || []).push([px, pz]);
        ruin(px, ph, pz, r); st.ruins++; picks++;
        for (var j = 0; j < 5; j++) { var bx = px + (r() - 0.5) * 9, bz = pz + (r() - 0.5) * 9; bush(bx, T.heightAt(bx, bz), bz, 0.75 + r() * 0.5, r); }
      }
      delete st.ruinPts;
    })();
    // 3) 东滩（平缓沙质海滩）：漂木 + 滨海荒草 + 卵石 + 海崖灌木，不种树
    for (var j = 0; j < 520; j++) {
      var ex = rnd(1320, 1600), ez = rnd(-320, 630);
      if (!T.eastBeach(ex, ez) || T.urban(ex, ez)) continue;
      var ed = T.sd(ex, ez); if (ed > -5) continue;
      var eh = T.heightAt(ex, ez);
      var q = r();
      if (q < 0.28) {
        var lg = new THREE.CylinderGeometry(0.11 + r() * 0.06, 0.14 + r() * 0.07, 1.6 + r() * 1.8, 6);
        lg.rotateZ(1.57 + (r() - 0.5) * 0.2); lg.rotateY(r() * 6.28); lg.translate(ex, eh + 0.14, ez); put('drift', lg); st.drift++;
      } else if (q < 0.50 && Math.abs(ez - 250) > 70) {
        bush(ex, eh, ez, 0.6 + r() * 0.45, r); st.bushes++;
      } else if (q < 0.80) { tuft(ex, eh, ez, 0.8 + r() * 0.6, r); st.tufts++; }
      else if (q < 0.92) {
        // 考据：小方趣生活2 第99章 / 小方趣生活3 第122章 东滩卵石簇
        var pg = new THREE.IcosahedronGeometry(0.07 + r() * 0.09, 0); pg.scale(1.1, 0.6, 0.9); pg.rotateY(r() * 6.28);
        pg.translate(ex, eh + 0.05, ez); put('rockC', pg); st.rocks++;
      } else { rock(ex, eh, ez, 0.3 + r() * 0.55, r); st.rocks++; }
    }
    var total = flush(grp, 'wild');
    W.stats = st; W.stats.meshes = total; W.group = grp;
    return grp;
  };
})();