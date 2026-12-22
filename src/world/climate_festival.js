/* 小方趣生活 · R60：气候 / 冬装 / 固定节日（春节·圣诞·中秋）/ 夜间灯饰与鞭炮
 * —— 康岛纬度低：永远不下雪、不积雪；方岛冬季下雪，小方出门会冻着，需回小方家衣柜穿羽绒服；
 *    冬季方岛所有 NPC 与主角自动穿羽绒服；节日按公历/农历固定日期触发，夜里灯笼与彩灯发光。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var PI = Math.PI;

  // ======================= 气候分区 =======================
  var CL = {
    // 康岛主岛及附属群岛：世界坐标 x -10400..-7400, z 1500..3600
    isKang: function (x, z) {
      var K = XF.world && XF.world.kangdao;
      if (K && K.x !== undefined) { x = x === undefined ? (XF.player ? XF.player.x : 0) : x; z = z === undefined ? (XF.player ? XF.player.z : 0) : z; return x > K.x - 1900 && x < K.x + 1500 && z > K.z - 1200 && z < K.z + 1200; }
      return false;
    },
    isSky: function (x, z) { return x > 5000 && z > -3500 && z < 7600; },
    // 方岛冬季冷空气；康岛永不受影响
    isWinter: function () { var C = XF.clock; if (!C || C.season() !== 'winter') return false; var P = XF.player; return !(P && CL.isKang(P.x, P.z)); },
    isSnowing: function () { var C = XF.clock; return !!C && C.snow > 0.05 && !(XF.player && CL.isKang()); }
  };
  XF.climate = CL;

  // 节日日期表（固定日期；农历节日按 2026–2030 年公历日期固定）
  var FIXED = {
    spring: { '2026': [2, 16, 2, 23], '2027': [2, 5, 2, 12], '2028': [1, 25, 2, 1], '2029': [2, 12, 2, 19], '2030': [2, 2, 2, 9] },
    midautumn: { '2026': [9, 25, 9, 25], '2027': [9, 15, 9, 15], '2028': [10, 3, 10, 3], '2029': [9, 22, 9, 22], '2030': [9, 12, 9, 12] }
  };
  function inRange(md, y, m, d, range) { // md = 1..366 ordinal; range month/day pair
    var a = Date.UTC(2000, range[0] - 1, range[1]), b = Date.UTC(2000, range[2] - 1, range[3]);
    var cur = Date.UTC(2000, m - 1, d);
    return cur >= a && cur <= b;
  }
  CL.festival = function () {
    var C = XF.clock; if (!C) return '';
    var y = C.year || 2026, m = C.month, d = C.day;
    if ((m === 12 && d >= 20) || (m === 1 && d <= 6)) return 'christmas';
    var sp = FIXED.spring[String(y)];
    if (sp && m >= 1 && m <= 2 && inRange(0, y, m, d, sp)) return 'spring';
    var ma = FIXED.midautumn[String(y)];
    if (ma && inRange(0, y, m, d, ma)) return 'midautumn';
    return '';
  };
  CL.festivalName = function (f) { return { spring: '🧧 春节', christmas: '🎄 圣诞节', midautumn: '🥮 中秋节' }[f] || ''; };

  // ======================= 冬装 =======================
  var COAT_COLORS = [0xd94f4f, 0x3f7fb8, 0x7a5bb5, 0x2f8f7a, 0xd98a3a, 0xc85a8a, 0x4a6fa8];
  function boxMesh(w, h, d, mat, x, y, z) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; return m; }
  function buildCoat(actor) {
    if (!actor || !actor.face || actor._winterCoatG) return;
    var rb = XF.actors && XF.actors.roundedBox;
    if (!rb) return;
    var bw = (actor._bw || 0.86), bd = (actor._bd || 0.86), bh = 0.86, LIFT = 0.02;
    var seed = 0; var nm = actor.name || ''; for (var i = 0; i < nm.length; i++) seed = (seed * 31 + nm.charCodeAt(i)) & 0xffff;
    var col = COAT_COLORS[seed % COAT_COLORS.length];
    var g = new THREE.Group();
    var coatMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.78, metalness: 0.02 });
    var darkMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(col).offsetHSL(0, 0.02, -0.16), roughness: 0.82 });
    var trimMat = new THREE.MeshStandardMaterial({ color: 0xf6efe2, roughness: 0.9 });
    var accMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(col).offsetHSL(0.08, 0.15, 0.18), roughness: 0.82 });
    // 羽绒服主体（圆角方块，充绒分格）
    var body = new THREE.Mesh(rb(bw * 1.12, bh * 0.50, bd * 1.14, 0.12, 2), coatMat);
    body.position.y = LIFT + bh * 0.25; body.castShadow = true; body.receiveShadow = true; g.add(body);
    var fz = bd / 2 * 1.14 + 0.008;
    for (var q = 0; q < 3; q++) g.add(boxMesh(bw * 1.03, 0.026, 0.02, darkMat, 0, LIFT + bh * (0.13 + q * 0.12), fz));
    g.add(boxMesh(0.04, bh * 0.46, 0.025, trimMat, 0, LIFT + bh * 0.25, fz + 0.012));
    g.add(boxMesh(bw * 0.26, 0.035, 0.02, darkMat, -bw * 0.28, LIFT + bh * 0.38, fz + 0.012));
    g.add(boxMesh(bw * 0.26, 0.035, 0.02, darkMat, bw * 0.28, LIFT + bh * 0.38, fz + 0.012));
    // 围巾：脖圈 + 前垂带子
    var scf = boxMesh(bw * 1.14, bh * 0.075, bd * 1.16, accMat, 0, LIFT + bh * 0.505, 0);
    g.add(scf);
    g.add(boxMesh(bw * 0.2, bh * 0.26, 0.055, accMat, bw * 0.30, LIFT + bh * 0.34, fz + 0.03));
    for (var t = 0; t < 3; t++) g.add(boxMesh(bw * 0.05, 0.08, 0.04, trimMat, bw * 0.30 + (t - 1) * 0.07, LIFT + bh * 0.20, fz + 0.03));
    // 小手（连指手套）
    g.add(boxMesh(0.16, 0.22, 0.18, accMat, -bw * 0.6, LIFT + bh * 0.28, 0.02));
    g.add(boxMesh(0.16, 0.22, 0.18, accMat, bw * 0.6, LIFT + bh * 0.28, 0.02));
    // 毛线帽 + 绒球（不遮眼睛）
    var hatY = LIFT + bh + 0.105;
    var hat = new THREE.Mesh(rb(bw * 1.06, 0.24, bd * 1.06, 0.105, 2), coatMat);
    hat.position.y = hatY; hat.castShadow = true; g.add(hat);
    var cuff = boxMesh(bw * 1.09, 0.075, bd * 1.09, trimMat, 0, LIFT + bh + 0.01, 0); g.add(cuff);
    var pom = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), trimMat); pom.position.y = hatY + 0.19; g.add(pom);
    g.visible = false;
    actor.face.add(g);
    actor._winterCoatG = g;
  }
  function applyCoats(show, playerShow) {
    var P = XF.player;
    if (P && P.actor) {
      if (show && playerShow) buildCoat(P.actor);
      if (P.actor._winterCoatG) P.actor._winterCoatG.visible = !!(show && playerShow);
    }
    var N = XF.actors && XF.actors.npc;
    if (N && N.all) {
      for (var i = 0; i < N.all.length; i++) {
        var a = N.all[i].actor; if (!a) continue;
        if (show) buildCoat(a);
        if (a._winterCoatG) a._winterCoatG.visible = !!show && !(XF.world.interiors && XF.world.interiors.current && N.all[i].interiorOnly);
      }
    }
    // 家人等非 npc 列表的方族角色：扫描场景中带 face/_bw 的 FangActor
    var sc = XF.engine && XF.engine.scene;
    if (sc && sc.userData._fangActors) {
      sc.userData._fangActors.forEach(function (a) { if (show) buildCoat(a); if (a && a._winterCoatG) a._winterCoatG.visible = !!show; });
    }
  }

  // ======================= 节日灯饰 / 鞭炮 =======================
  var F = { spring: null, christmas: null, midautumn: null, moon: null, sparks: [], lights: [], built: false, _cur: '', _timer: 0, _sparkT: 0 };
  var glowTex = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.65)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); var t = new THREE.CanvasTexture(c); return t;
  })();

  function streetPoints() {
    var pts = [];
    // 方岛大道两侧 z=±17（x -260..260 市中心段，人最多）
    for (var x = -260; x <= 260; x += 26) { pts.push([x, 17.5, 0]); pts.push([x, -17.5, 0]); }
    // 中央大道两侧 x=±14（z -260..260）
    for (var z = -250; z <= 250; z += 28) { pts.push([14.5, z, PI / 2]); pts.push([-14.5, z, PI / 2]); }
    // 老街 z=250（x -200..260）
    for (var x2 = -200; x2 <= 260; x2 += 24) pts.push([x2, 255, 0]);
    // 栖霞街 z=380（x -620..-320）
    for (var x3 = -620; x3 <= -320; x3 += 28) pts.push([x3, 385, 0]);
    // 学院路 z=-520（x 420..820）与校门口
    for (var x4 = 420; x4 <= 820; x4 += 28) pts.push([x4, -525, 0]);
    // 小方家门口 & 社区公园入口
    for (var i = 0; i < 6; i++) pts.push([-590 + i * 12, 988, 0]);
    for (var j = -3; j <= 3; j++) pts.push([-830 + j * 13, 420, 0]);
    return pts;
  }
  function buildLanterns(color, color2, name, scale) {
    var pts = streetPoints();
    var sc = XF.engine.scene;
    var grp = new THREE.Group(); grp.name = 'festival_' + name;
    var bodyGeo = new THREE.SphereGeometry(0.62 * scale, 12, 10); bodyGeo.scale(1, 1.12, 1);
    var capGeo = new THREE.CylinderGeometry(0.24 * scale, 0.24 * scale, 0.14 * scale, 10);
    var tasselGeo = new THREE.CylinderGeometry(0.045 * scale, 0.03 * scale, 0.62 * scale, 6);
    var matA = new THREE.MeshStandardMaterial({ color: color, emissive: color, emissiveIntensity: 0.32, roughness: 0.42 });
    var matB = new THREE.MeshStandardMaterial({ color: color2 || color, emissive: color2 || color, emissiveIntensity: 0.3, roughness: 0.42 });
    var matGold = new THREE.MeshStandardMaterial({ color: 0xf3c650, roughness: 0.4, metalness: 0.5 });
    var matTas = new THREE.MeshStandardMaterial({ color: 0xd9a93a, roughness: 0.6 });
    var bodyA = new THREE.InstancedMesh(bodyGeo, matA, pts.length), bodyB = new THREE.InstancedMesh(bodyGeo, matB, pts.length);
    var caps = new THREE.InstancedMesh(capGeo, matGold, pts.length * 2), tass = new THREE.InstancedMesh(tasselGeo, matTas, pts.length);
    var glows = new THREE.SpriteMaterial({ map: glowTex, color: color, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
    var dummy = new THREE.Object3D(); var countA = 0, countB = 0;
    pts.forEach(function (p, i) {
      var y = (p[0] === -590 + 0 || (p[0] <= -530 && p[1] === 988)) ? 3.05 : 6.4;
      dummy.position.set(p[0], y, p[1]); dummy.rotation.set(0, p[2] || 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      if (i % 2 === 0) bodyA.setMatrixAt(countA++, dummy.matrix); else bodyB.setMatrixAt(countB++, dummy.matrix);
      dummy.position.set(p[0], y + 0.72 * scale, p[1]); dummy.updateMatrix(); caps.setMatrixAt(i * 2, dummy.matrix);
      dummy.position.set(p[0], y - 0.72 * scale, p[1]); dummy.updateMatrix(); caps.setMatrixAt(i * 2 + 1, dummy.matrix);
      dummy.position.set(p[0], y - 1.13 * scale, p[1]); dummy.updateMatrix(); tass.setMatrixAt(i, dummy.matrix);
      var sp = new THREE.Sprite(glows.clone()); sp.position.set(p[0], y, p[1]); sp.scale.set(2.3 * scale, 2.3 * scale, 1); grp.add(sp);
    });
    bodyA.count = countA; bodyB.count = countB;
    grp.add(bodyA); grp.add(bodyB); grp.add(caps); grp.add(tass);
    // 灯杆横线（细红绳）
    var ropeMat = new THREE.MeshStandardMaterial({ color: 0x6a2a22, roughness: 0.8 });
    var rope1 = new THREE.Mesh(new THREE.BoxGeometry(520, 0.07, 0.07), ropeMat); rope1.position.set(0, 7.2, 17.5); grp.add(rope1);
    var rope2 = new THREE.Mesh(new THREE.BoxGeometry(520, 0.07, 0.07), ropeMat); rope2.position.set(0, 7.2, -17.5); grp.add(rope2);
    grp.visible = false; sc.add(grp); return grp;
  }
  function buildChristmas() {
    var sc = XF.engine.scene, grp = new THREE.Group(); grp.name = 'festival_christmas';
    var cols = [0xff4d4d, 0xffd24a, 0x4dd6ff, 0x63e87a, 0xd07cff, 0xffffff];
    var mats = cols.map(function (c) { return new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); });
    var pts = streetPoints();
    var geo = new THREE.SphereGeometry(0.16, 8, 6);
    var inst = mats.map(function (m) { return new THREE.InstancedMesh(geo, m, pts.length); });
    var cnt = [0, 0, 0, 0, 0, 0], dummy = new THREE.Object3D();
    pts.forEach(function (p, i) {
      var tall = (p[0] <= -530 && p[1] === 988);
      var y = (tall ? 4.6 : 5.4) + Math.sin(i * 1.7) * 0.45;
      dummy.position.set(p[0], y, p[1]); dummy.updateMatrix();
      inst[i % 6].setMatrixAt(cnt[i % 6]++, dummy.matrix);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: cols[i % 6], transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.position.set(p[0], y, p[1]); sp.scale.set(1.4, 1.4, 1); grp.add(sp);
    });
    inst.forEach(function (m, i) { m.count = cnt[i]; grp.add(m); });
    // 圣诞树（家门口、中心广场、学校门口、社区公园）
    var spots = [[-560, 982, 1.0], [8, -56, 1.5], [612, -598, 1.2], [-830, 430, 1.1]];
    spots.forEach(function (s, si) {
      var g = new THREE.Group(); g.position.set(s[0], 0.2, s[1]); var k = s[2];
      var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * k, 0.65 * k, 3 * k, 10), new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 0.9 })); trunk.position.y = 1.5 * k; trunk.castShadow = true; g.add(trunk);
      var gm = new THREE.MeshStandardMaterial({ color: 0x2f7a4a, roughness: 0.85 });
      for (var t = 0; t < 4; t++) { var cone = new THREE.Mesh(new THREE.ConeGeometry((7 - t * 1.35) * k, (6.5 - t * 0.4) * k, 14), gm); cone.position.y = (4.6 + t * 3.1) * k; cone.castShadow = true; g.add(cone); }
      for (var b = 0; b < 34; b++) {
        var a = b * 2.4, rr = (6.3 - (b % 4) * 1.2) * k * (0.55 + ((b * 7) % 10) / 22), yy = (3.6 + (b % 4) * 2.8) * k;
        var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.19 * k, 8, 6), mats[b % 6]); bulb.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr); g.add(bulb);
      }
      var star = new THREE.Mesh(new THREE.OctahedronGeometry(0.85 * k, 0), new THREE.MeshBasicMaterial({ color: 0xffe27a, toneMapped: false })); star.position.y = 16.2 * k; g.add(star);
      grp.add(g);
    });
    // 小方家门口花环招牌
    var boardCv = document.createElement('canvas'); boardCv.width = 1024; boardCv.height = 200; var bc = boardCv.getContext('2d');
    bc.fillStyle = '#8a1f2a'; bc.fillRect(0, 0, 1024, 200); bc.fillStyle = '#ffe6a8'; bc.font = '900 108px "Microsoft YaHei",sans-serif'; bc.textAlign = 'center'; bc.textBaseline = 'middle'; bc.fillText('Merry Christmas · 圣诞快乐', 512, 104);
    var btex = new THREE.CanvasTexture(boardCv); btex.colorSpace = THREE.SRGBColorSpace;
    var ban = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.9), new THREE.MeshBasicMaterial({ map: btex, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
    ban.position.set(-560, 5.4, 985); grp.add(ban);
    grp.visible = false; sc.add(grp); return grp;
  }
  function textBoard(text, sub, bg, fg, w, h) {
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w); var c = cv.getContext('2d');
    c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height); c.strokeStyle = '#ffd76a'; c.lineWidth = 10; c.strokeRect(8, 8, cv.width - 16, cv.height - 16);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 ' + Math.round(cv.height * (sub ? 0.42 : 0.55)) + 'px "Microsoft YaHei",sans-serif'; c.fillText(text, 512, sub ? cv.height * 0.38 : cv.height * 0.5);
    if (sub) { c.font = '700 ' + Math.round(cv.height * 0.24) + 'px "Microsoft YaHei",sans-serif'; c.fillStyle = '#ffe8b0'; c.fillText(sub, 512, cv.height * 0.76); }
    var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
  }
  function buildMidautumn() {
    var sc = XF.engine.scene, grp = new THREE.Group(); grp.name = 'festival_midautumn';
    var grpLan = buildLanterns(0xffb347, 0xffd76a, 'midautumn_lanterns', 0.9);
    // 把子灯笼组作为本组子节点，不单独 add
    sc.remove(grpLan); grp.add(grpLan); grpLan.visible = true; grpLan.userData.isSub = true;
    // 月饼标识牌
    var spots = [[-560, 986, 3.4, 5.2, 1.0], [10, -20, 0, 22, 1.8], [610, -592, 0, 9, 1.0], [-830, 448, 0, 8, 1.0]];
    spots.forEach(function (s) {
      var b = textBoard('🥮 中秋快乐', '花好月圆 · 团圆安康', '#7a2a1e', '#fff0c2', s[3], s[4]); b.position.set(s[0], s[2] + 5.6, s[1]); grp.add(b);
    });
    // 大月饼模型（广场）
    var mc = new THREE.Group(); var mm = new THREE.MeshStandardMaterial({ color: 0xd9a24f, roughness: 0.6, emissive: 0x4a2a08, emissiveIntensity: 0.35 });
    var mb = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 1.0, 24), mm); mb.position.y = 0.7; mc.add(mb);
    var mt = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.5, 24), new THREE.MeshStandardMaterial({ color: 0xe8b45c, roughness: 0.55 })); mt.position.y = 1.45; mc.add(mt);
    for (var q = 0; q < 8; q++) { var qa = q / 8 * PI * 2; var qm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.8), mm); qm.position.set(Math.cos(qa) * 1.5, 1.74, Math.sin(qa) * 1.5); qm.rotation.y = -qa; mc.add(qm); }
    mc.position.set(10, 0.2, -14); grp.add(mc);
    // 天上一轮大满月（夜里发光）
    var moonMat = new THREE.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0.95, fog: false, toneMapped: false });
    var moon = new THREE.Mesh(new THREE.CircleGeometry(52, 40), moonMat); moon.position.set(450, 360, -1200); grp.add(moon);
    var halo = new THREE.Mesh(new THREE.CircleGeometry(88, 40), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.18, fog: false, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.set(450, 360, -1205); grp.add(halo);
    grp.visible = false; sc.add(grp); return grp;
  }
  function buildSpring() {
    var sc = XF.engine.scene;
    var grp = buildLanterns(0xd41a12, 0xe42a18, 'spring', 1.12);
    // 春联 & 福字（小方家门口）
    var fu = textBoard('福', '', '#c8281e', '#ffe08a', 2.8, 2.8); fu.position.set(-560, 4.15, 983.2); grp.add(fu);
    var cl = textBoard('春满乾坤福满门', '', '#c8281e', '#ffe08a', 2.2, 7.5); cl.position.set(-569.5, 3.7, 983.2); grp.add(cl);
    var cr = textBoard('天增岁月人增寿', '', '#c8281e', '#ffe08a', 2.2, 7.5); cr.position.set(-550.5, 3.7, 983.2); grp.add(cr);
    // 鞭炮串（家门口 & 广场 & 校门口）
    var firePos = [[-576, 0.2, 985], [-544, 0.2, 985], [-16, 0.2, -28], [22, 0.2, -30], [598, 0.2, -590], [644, 0.2, -592]];
    var fc = new THREE.Group(); fc.name = 'firecrackers';
    var redM = new THREE.MeshStandardMaterial({ color: 0xd8281e, roughness: 0.55, emissive: 0x4a0800, emissiveIntensity: 0.35 });
    var goldM = new THREE.MeshStandardMaterial({ color: 0xf0c24a, roughness: 0.5, metalness: 0.4 });
    firePos.forEach(function (p) {
      for (var i = 0; i < 9; i++) { var c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.52, 8), i % 3 === 1 ? goldM : redM); c.position.set(p[0] + Math.sin(i * 0.6) * 0.25, 4.8 - i * 0.48, p[2]); fc.add(c); }
      var top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.5), goldM); top.position.set(p[0], 5.15, p[2]); fc.add(top);
    });
    grp.add(fc);
    // 广场大灯笼柱
    [[0, -40], [26, -10], [-26, -10]].forEach(function (p) { var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 9, 10), new THREE.MeshStandardMaterial({ color: 0xb08a4a, metalness: 0.4, roughness: 0.5 })); pole.position.set(p[0], 4.6, p[1]); grp.add(pole); });
    grp.visible = false; sc.add(grp);
    F.sparks = [];
    // 鞭炮火花粒子
    var N = 420, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), base = firePos.slice();
    for (var i = 0; i < N; i++) { life[i] = 0; pos[i * 3 + 1] = -999; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var pm = new THREE.PointsMaterial({ map: glowTex, size: 0.55, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    var pts = new THREE.Points(geo, pm); pts.frustumCulled = false; grp.add(pts);
    F.sparks = { pts: pts, pos: pos, col: col, vel: vel, life: life, base: base, N: N, next: 0, fireT: 0 };
    return grp;
  }

  // ======================= 方岛积雪覆盖 + 密集飘雪（康岛永不启用） =======================
  function buildSnowCover() {
    var sc = XF.engine.scene, roads = (XF.data && XF.data.roads) || [];
    var grp = new THREE.Group(); grp.name = 'climate_snow_cover'; grp.visible = false;
    var mat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.96, metalness: 0, emissive: 0x28323e, emissiveIntensity: 0.18, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    var geo = new THREE.BoxGeometry(1, 0.1, 1);
    if (roads.length) {
      var inst = new THREE.InstancedMesh(geo, mat, roads.length), d = new THREE.Object3D();
      roads.forEach(function (r, i) {
        var len = Math.abs(r.to - r.from) + 60, wid = 2 * (r.hw + 4.2 + 1.1) + 2.5;
        if (r.dir === 'ew') { d.position.set((r.from + r.to) / 2, 0.13, r.pos); d.scale.set(len, 1, wid); }
        else { d.position.set(r.pos, 0.13, (r.from + r.to) / 2); d.scale.set(wid, 1, len); }
        d.rotation.set(0, 0, 0); d.updateMatrix(); inst.setMatrixAt(i, d.matrix);
      });
      inst.receiveShadow = true; grp.add(inst);
    }
    sc.add(grp); F.snowCover = grp;
    // 密集雪花：围绕主角 1400 粒，比季节系统自带的更密更明显
    var N = 1400, pos = new Float32Array(N * 3), spd = new Float32Array(N), ph = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 80; pos[i * 3 + 1] = Math.random() * 32; pos[i * 3 + 2] = (Math.random() - 0.5) * 80;
      spd[i] = 4.2 + Math.random() * 4.5; ph[i] = Math.random() * 6.28;
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var pm = new THREE.PointsMaterial({ map: glowTex, color: 0xffffff, size: 0.36, transparent: true, opacity: 0.95, depthWrite: false, sizeAttenuation: true, fog: false });
    var pts = new THREE.Points(g, pm); pts.frustumCulled = false; pts.visible = false; sc.add(pts);
    F.snowData = { pts: pts, pos: pos, spd: spd, ph: ph, N: N };
  }
  function updateSnow(dt, on) {
    if (!F.snowData) return;
    var sd = F.snowData, P = XF.player, C = XF.clock;
    sd.pts.visible = !!on;
    if (F.snowCover) F.snowCover.visible = !!on;
    if (!on || !P) return;
    var pos = sd.pos, N = sd.N, wx = C && C.wind !== undefined ? C.wind : 0.4;
    for (var i = 0; i < N; i++) {
      var i3 = i * 3;
      pos[i3 + 1] -= sd.spd[i] * dt;
      pos[i3] += (wx * 2.2 + Math.sin(F._timer * 1.4 + sd.ph[i]) * 0.9) * dt;
      pos[i3 + 2] += Math.cos(F._timer * 1.1 + sd.ph[i]) * 0.5 * dt;
      var dx = pos[i3] - P.x, dz = pos[i3 + 2] - P.z;
      if (pos[i3 + 1] < 0.1) { pos[i3 + 1] = 24 + Math.random() * 12; }
      if (dx > 40) pos[i3] -= 80; else if (dx < -40) pos[i3] += 80;
      if (dz > 40) pos[i3 + 2] -= 80; else if (dz < -40) pos[i3 + 2] += 80;
    }
    sd.pts.geometry.attributes.position.needsUpdate = true;
  }

  function build() {
    if (F.built || !XF.engine || !XF.engine.scene) return;
    F.built = true;
    try { buildSnowCover(); } catch (e) { console.warn('[climate] snowcover', e); }
    try { F.spring = buildSpring(); } catch (e) { console.warn('[festival] spring', e); }
    try { F.christmas = buildChristmas(); } catch (e) { console.warn('[festival] xmas', e); }
    try { F.midautumn = buildMidautumn(); } catch (e) { console.warn('[festival] midautumn', e); }
    // 夜间点光：小方家门口、中心广场、学校门口各一盏暖光
    [[-560, 997, 0xffc878, 38], [0, -46, 0xffb860, 42], [622, -592, 0xffc878, 34]].forEach(function (l, i) {
      var pl = new THREE.PointLight(l[2], 0, l[3], 1.7); pl.position.set(l[0], 7.5, l[1]); XF.engine.scene.add(pl); F.lights.push(pl);
    });
  }
  function setFestival(name) {
    if (!F.built) build();
    // midautumn 子组灯笼需要跟随
    if (F.midautumn) {
      var sub = F.midautumn.children.filter(function (c) { return c.userData.isSub; });
      sub.forEach(function (s) { s.visible = true; s.children.forEach(function (c) { if (c.isSprite) { c.visible = true; } }); });
    }
    if (F.spring) F.spring.visible = name === 'spring';
    if (F.christmas) F.christmas.visible = name === 'christmas';
    if (F.midautumn) F.midautumn.visible = name === 'midautumn';
    F._cur = name;
  }

  // ======================= 主更新 =======================
  var tAcc = 0, uiAcc = 0, coatAcc = 0, lastTip = -99, lastFest = '', _lastCoat = null;
  function update(dt) {
    var C = XF.clock, P = XF.player;
    if (!C || !P) return;
    if (!F.built) build();
    tAcc += dt; coatAcc += dt; uiAcc += dt;
    var inKang = CL.isKang(P.x, P.z);
    var season = C.season();
    // 康岛永远不下雪：把雪/雨夹雪天气压回多云或晴，并立刻停雪
    if (inKang && (C.weather === 'snow' || C.weatherTo === 'snow' || C.snow > 0.02)) {
      if (C.weatherTo === 'snow' || C.weather === 'snow') { C.setWeather('sunny', true); }
      C.snow = 0;
      if (XF.world.seasons) XF.world.seasons.winter = Math.min(XF.world.seasons.winter, 0.01);
    }
    // 方岛冬季：确保下雪
    if (!inKang && season === 'winter' && C.weatherTo !== 'snow' && C.weather !== 'snow' && !C.forceWeather) C.setWeather('snow', true);
    var winterCold = season === 'winter' && !inKang;
    // 方岛冬季地表积雪 + 密集飘雪（进入室内自动隐藏）
    try { updateSnow(dt, winterCold && !(XF.world.interiors && XF.world.interiors.current)); } catch (e) {}
    // 冬装：所有 NPC + 主角
    if (coatAcc > 0.4) {
      coatAcc = 0;
      var interior = !!(XF.world.interiors && XF.world.interiors.current);
      applyCoats(winterCold && !interior, !!P.winterCoat && winterCold);
    }
    // 小方冻着：冬天在方岛户外没穿羽绒服
    var outside = !(XF.world.interiors && XF.world.interiors.current);
    var cold = winterCold && outside && !P.winterCoat;
    P.cold = cold;
    if (cold && tAcc - lastTip > 9) {
      lastTip = tAcc;
      if (XF.ui && XF.ui.hud && XF.ui.hud.tip) XF.ui.hud.tip('❄ 方岛下雪了，好冷……回小方家<b>玄关衣柜</b>穿上羽绒服再出门（E）', 5200);
      else if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast('❄ 好冷！回小方家玄关衣柜穿羽绒服（E）', true);
    }
    // 节日切换
    if (uiAcc > 0.35) {
      uiAcc = 0;
      var f = CL.festival();
      if (f !== lastFest) {
        lastFest = f; setFestival(f);
        if (f && XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(CL.festivalName(f) + (f === 'spring' ? ' · 方岛街头挂满红灯笼，鞭炮噼里啪啦！' : f === 'christmas' ? ' · 满城圣诞彩灯与圣诞树点亮了' : ' · 灯笼高挂，天上满月，吃月饼啦'), true);
      }
    }
    // 夜间灯饰亮度
    var night = C.isNight ? C.isNight() : false;
    F.lights.forEach(function (l) { l.intensity += ((night && F._cur ? 1.35 : 0) - l.intensity) * Math.min(1, dt * 2); });
    // 春节鞭炮粒子
    if (F.spring && F.spring.visible && F.sparks) {
      var sp = F.sparks, h = (C.minutes || 0) / 60;
      var noon = (h >= 7 && h <= 9) || (h >= 11.5 && h <= 13.5) || (h >= 17.5 && h <= 22.5) || (h >= 23.8 || h <= 0.6);
      sp.fireT -= dt;
      if (noon && sp.fireT <= 0) {
        sp.fireT = 0.35 + Math.random() * 0.6;
        var b = sp.base[Math.floor(Math.random() * sp.base.length)];
        for (var k = 0; k < 14; k++) {
          var idx = sp.next; sp.next = (sp.next + 1) % sp.N; var i3 = idx * 3;
          sp.pos[i3] = b[0] + (Math.random() - 0.5) * 0.8; sp.pos[i3 + 1] = 1.2 + Math.random() * 2.4; sp.pos[i3 + 2] = b[2] + (Math.random() - 0.5) * 0.8;
          var a = Math.random() * PI * 2, r = 1.5 + Math.random() * 5.5;
          sp.vel[i3] = Math.cos(a) * r; sp.vel[i3 + 1] = 2.5 + Math.random() * 5; sp.vel[i3 + 2] = Math.sin(a) * r;
          sp.life[idx] = 0.55 + Math.random() * 0.55;
          var warm = Math.random() < 0.6; sp.col[i3] = 1.0; sp.col[i3 + 1] = warm ? 0.55 + Math.random() * 0.3 : 0.85; sp.col[i3 + 2] = warm ? 0.18 : 0.3;
        }
        if (night && F.lights[0]) F.lights[0].intensity += 2.2;
      }
      var any = false;
      for (var q = 0; q < sp.N; q++) {
        if (sp.life[q] > 0) {
          any = true; var q3 = q * 3; sp.life[q] -= dt;
          sp.pos[q3] += sp.vel[q3] * dt; sp.pos[q3 + 1] += sp.vel[q3 + 1] * dt; sp.pos[q3 + 2] += sp.vel[q3 + 2] * dt; sp.vel[q3 + 1] -= 12 * dt;
          if (sp.life[q] <= 0) sp.pos[q3 + 1] = -999;
        }
      }
      if (any) { sp.pts.geometry.attributes.position.needsUpdate = true; sp.pts.geometry.attributes.color.needsUpdate = true; }
    }
    // 圣诞彩灯闪烁
    if (F.christmas && F.christmas.visible) { var tw = 0.72 + Math.sin(tAcc * 4) * 0.18; F.christmas.children.forEach(function (c) { if (c.isInstancedMesh && c.material) c.material.opacity = 1; }); }
  }

  // ======================= 衣柜交互 =======================
  function registerWardrobe() {
    var G = XF.game;
    if (!G || !G.registerInteractable || G._winterWardrobeRegistered) return;
    G._winterWardrobeRegistered = true;
    G.registerInteractable({
      id: 'home_wardrobe_winter', x: -560.8, z: 1000.2, r: 6.5, label: '玄关衣柜 · 穿/脱羽绒服（E）',
      action: function () {
        var P = XF.player; if (!P) return;
        P.winterCoat = !P.winterCoat;
        lastTip = -99;
        var w = CL.isWinter();
        if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(P.winterCoat ? (w ? '🧥 小方穿上了羽绒服，围巾手套都戴好了，暖暖的！' : '🧥 小方穿上了羽绒服（等冬天到了再出门吧）') : '🧥 小方脱下了羽绒服', true);
        applyCoats(w, !!P.winterCoat && w);
      }
    });
  }
  XF.festival = { update: update, set: setFestival, get current() { return F._cur; }, F: F, toggleCoat: function () { var P = XF.player; if (!P) return; P.winterCoat = !P.winterCoat; applyCoats(CL.isWinter(), !!P.winterCoat && CL.isWinter()); } };

  if (XF.engine && XF.engine.register) XF.engine.register(function (dt) {
    var m = XF.game && XF.game.mode;
    if (m !== 'play' && m !== 'explore') return;
    registerWardrobe();
    update(dt || 0.016);
  });
})();