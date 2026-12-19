/* 小方趣生活 · 方族角色生成器（FangActor）与廿七（猫）
 * 外观依据封面与小说：亮青蓝圆角方块身体、正面一对竖胶囊黑眼睛、没有腿脚（方形底部直接坐在地上）、
 * 身侧藏着一对悬浮小方块手；方琪：同款 + 头顶一只大粉蝴蝶结；其余角色通过配色与小配件区分。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.actors = XF.actors || {};

  function roundedBox(w, h, d, r, seg) {
    r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
    seg = seg || 3;
    var shape = new THREE.Shape();
    var hw = w / 2 - r, hh = h / 2 - r;
    shape.moveTo(-hw, -h / 2);
    shape.lineTo(hw, -h / 2);
    shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -hh);
    shape.lineTo(w / 2, hh);
    shape.quadraticCurveTo(w / 2, h / 2, hw, h / 2);
    shape.lineTo(-hw, h / 2);
    shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, hh);
    shape.lineTo(-w / 2, -hh);
    shape.quadraticCurveTo(-w / 2, -h / 2, -hw, -h / 2);
    var bevel = Math.min(0.05, d * 0.22);
    var g = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: seg, curveSegments: seg + 1 });
    g.translate(0, 0, -(d - bevel * 2) / 2);
    return g;
  }
  XF.actors.roundedBox = roundedBox;

  var EYE_MAT = new THREE.MeshBasicMaterial({ color: 0x12161c });
  // 贴地软阴影：黑色径向渐变，只留 alpha。没有腿脚的角色靠它「压」在地面上，避免看着像悬空。
  var SHADOW_TEX = (function () {
    var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d');
    var gr = x.createRadialGradient(32, 32, 1, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.30)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(c);
    return t;
  })();
  XF.actors.shadowTex = SHADOW_TEX;

  var BODY_W = 0.86, BODY_H = 0.86, BODY_D = 0.86, LIFT = 0.02;

  function FangActor(opts) {
    opts = opts || {};
    var scale = opts.scale || 1;
    var color = opts.color !== undefined ? opts.color : 0x00c8f0;
    var self = this;
    this.kind = 'fang';
    this.name = opts.name || '方族';
    var g = new THREE.Group(); this.group = g;
    var root = new THREE.Group(); root.scale.setScalar(scale); g.add(root);
    this.root = root;

    var bodyMat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.44, metalness: 0.03, emissive: color, emissiveIntensity: 0.05 });
    // 主身体：一个圆角立方体。底部直接坐在地上（y = LIFT），正面是脸——这就是方族。
    var bw = opts.w || BODY_W, bh = opts.h || BODY_H, bd = opts.d || BODY_D;
    var baseY = LIFT + bh / 2;
    var body = new THREE.Mesh(roundedBox(bw, bh, bd, Math.min(bw, bh) * 0.075, 2), bodyMat);
    body.castShadow = true; body.receiveShadow = true;
    body.position.y = baseY;
    root.add(body); this.body = body;
    // 高光小方块（额头右上，和封面一样的一点点反光）
    var shine = new THREE.Mesh(roundedBox(0.1, 0.045, 0.02, 0.022, 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.26, depthWrite: false }));
    shine.position.set(-bw * 0.24, LIFT + bh * 0.84, bd / 2 + 0.008); root.add(shine);
    // 眼睛：竖胶囊黑眼 ×2，贴在正面（不再浮在身体外，也不会被身体吞掉）
    var eyeGeo = roundedBox(0.085, 0.2, 0.03, 0.04, 2);
    var eyeX = bw * 0.19, eyeY = LIFT + bh * 0.68;
    var eyeL = new THREE.Mesh(eyeGeo, EYE_MAT), eyeR = new THREE.Mesh(eyeGeo, EYE_MAT);
    eyeL.position.set(-eyeX, eyeY, bd / 2 + 0.012); eyeR.position.set(eyeX, eyeY, bd / 2 + 0.012);
    root.add(eyeL); root.add(eyeR);
    this.eyes = [eyeL, eyeR];
    // 眼里的高光点：让黑眼睛有神
    var glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false });
    var glintGeo = roundedBox(0.03, 0.045, 0.01, 0.012, 1);
    [-eyeX, eyeX].forEach(function (ex) {
      var q = new THREE.Mesh(glintGeo, glintMat); q.position.set(ex + 0.018, eyeY + 0.045, bd / 2 + 0.026); root.add(q);
    });
    // 手：两只小方块。平常收在身体最内部，只有挥手/庆祝时才从体内平滑伸出来。
    var handGeo = roundedBox(0.17, 0.17, 0.17, 0.05, 2);
    var handMat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.44, emissive: color, emissiveIntensity: 0.06 });
    var handL = new THREE.Mesh(handGeo, handMat), handR = new THREE.Mesh(handGeo, handMat);
    handL.position.set(-0.02, 0, 0); handR.position.set(0.02, 0, 0);
    handL.castShadow = false; handR.castShadow = false; handL.visible = false; handR.visible = false;
    body.add(handL); body.add(handR);
    this.handL = handL; this.handR = handR;
    // R9：坐姿操作电脑时露出的两条小手臂（平日隐藏，不影响其他姿势）
    var armGeo = roundedBox(0.30, 0.11, 0.12, 0.045, 2);
    var armMat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.42, emissive: color, emissiveIntensity: 0.12 });
    var armL = new THREE.Mesh(armGeo, armMat), armR = new THREE.Mesh(armGeo, armMat);
    armL.visible = false; armR.visible = false; armL.castShadow = false; armR.castShadow = false;
    body.add(armL); body.add(armR); this.armL = armL; this.armR = armR;
    this._bw = bw; this._bd = bd;
    this.handsOut = false; this.handsAmt = 0;
    // —— R13：衣服（上衣 + 下装 + 领口/纽扣/拉链/围裙/背带等，按档案 outfitStyle 区分）——
    if (opts.outfit !== undefined && opts.outfit !== null) {
      var style = opts.outfitStyle || 'casual';
      var og = new THREE.Group(); root.add(og); this.outfitG = og;
      var topMat = new THREE.MeshStandardMaterial({ color: opts.outfit, roughness: 0.84, metalness: 0.0 });
      var topBase = new THREE.Color(opts.outfit);
      var darkMat = new THREE.MeshStandardMaterial({ color: topBase.clone().offsetHSL(0, 0.03, -0.34), roughness: 0.86 });
      var midMat = new THREE.MeshStandardMaterial({ color: topBase.clone().offsetHSL(0, 0.05, -0.16), roughness: 0.82 });
      var lightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
      var creamMat = new THREE.MeshStandardMaterial({ color: 0xf6ecd9, roughness: 0.9 });
      var accentCol = style === 'child' ? 0xf08fb0 : (style === 'tee' ? 0xe8674f : (style === 'sweater' ? 0x4f8f7a : 0x3a6ea8));
      var accentMat = new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.78 });
      function cm(geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = true; og.add(m); return m; }
      function cylGeoSm(r, h) { var cg = new THREE.CylinderGeometry(r, r, h, 14); cg.rotateX(Math.PI / 2); return cg; }
      var fz = bd / 2 * 1.018 + 0.008;
      var isDress = style === 'child';
      // 上衣主体（盖住下半张脸以下直到腰，领口露出身体本色当“脖子”）
      var bandTop = LIFT + bh * 0.50;
      var bandH = bh * 0.42;
      cm(roundedBox(bw * 1.018, bandH, bd * 1.018, Math.min(bw, bh) * 0.07, 2), topMat, 0, bandTop - bandH / 2, 0);
      // 下装
      var botH = bh * 0.205, botY = LIFT + bh * 0.1;
      if (isDress) {
        // 背带裙：裙摆略向外扩
        cm(roundedBox(bw * 1.045, botH, bd * 1.045, 0.05, 2), accentMat, 0, botY - 0.01, 0);
        // 两条背带（正面，到肩线以下不遮眼）
        cm(roundedBox(0.09, bh * 0.34, 0.025, 0.02, 2), accentMat, -bw * 0.24, bandTop + bh * 0.075, fz);
        cm(roundedBox(0.09, bh * 0.34, 0.025, 0.02, 2), accentMat, bw * 0.24, bandTop + bh * 0.075, fz);
        cm(cylGeoSm(0.036, 0.022), lightMat, -bw * 0.24, bandTop - 0.035, fz + 0.018);
        cm(cylGeoSm(0.036, 0.022), lightMat, bw * 0.24, bandTop - 0.035, fz + 0.018);
        // 小口袋
        cm(roundedBox(bw * 0.26, bh * 0.11, 0.02, 0.015, 2), midMat, 0, bandTop - bandH * 0.55, fz + 0.014);
      } else {
        cm(roundedBox(bw * 1.022, botH, bd * 1.022, 0.055, 2), darkMat, 0, botY, 0);
      }
      if (style === 'casual') {
        // 围裙 + 颈带 + 口袋
        cm(roundedBox(bw * 0.56, bandH * 0.95, 0.03, 0.03, 2), creamMat, 0, bandTop - bandH * 0.56, fz + 0.018);
        cm(roundedBox(0.05, bh * 0.2, 0.025, 0.015, 2), creamMat, -bw * 0.16, bandTop + 0.03, fz + 0.012);
        cm(roundedBox(0.05, bh * 0.2, 0.025, 0.015, 2), creamMat, bw * 0.16, bandTop + 0.03, fz + 0.012);
        cm(roundedBox(bw * 0.34, bh * 0.1, 0.02, 0.015, 2), midMat, 0, bandTop - bandH * 0.72, fz + 0.032);
        // 围裙腰带
        cm(roundedBox(bw * 1.03, 0.05, bd * 1.03, 0.015, 2), creamMat, 0, bandTop - bandH * 0.08, 0);
      } else if (style === 'labcoat') {
        // 白大褂/工程师外套：翻领 + 内搭 + 纽扣 + 胸袋
        cm(roundedBox(0.045, bandH * 0.88, 0.02, 0.012, 2), midMat, 0, bandTop - bandH * 0.52, fz + 0.012);
        cm(roundedBox(bw * 0.2, 0.11, 0.025, 0.015, 2), accentMat, 0, bandTop - 0.02, fz + 0.006);
        [[-0.09, 0.42], [0.09, -0.42]].forEach(function (c) { var c1 = cm(roundedBox(0.17, 0.055, 0.03, 0.02, 2), lightMat, c[0] * bw * 1.6, bandTop - 0.005, fz + 0.022); c1.rotation.z = c[1]; });
        cm(cylGeoSm(0.03, 0.02), midMat, 0.12, bandTop - bandH * 0.42, fz + 0.022);
        cm(cylGeoSm(0.03, 0.02), midMat, 0.12, bandTop - bandH * 0.66, fz + 0.022);
        cm(roundedBox(0.2, 0.14, 0.02, 0.012, 2), midMat, -bw * 0.28, bandTop - bandH * 0.42, fz + 0.018);
        // 下摆中线
        cm(roundedBox(0.04, botH * 0.86, 0.02, 0.01, 2), lightMat, 0, botY, bd / 2 * 1.022 + 0.008);
      } else if (style === 'jacket') {
        // 夹克：拉链 + 翻领 + 口袋
        cm(roundedBox(0.035, bandH * 0.92, 0.02, 0.01, 2), darkMat, 0, bandTop - bandH * 0.52, fz + 0.012);
        [[-0.08, 0.5], [0.08, -0.5]].forEach(function (c) { var c1 = cm(roundedBox(0.19, 0.06, 0.03, 0.02, 2), midMat, c[0] * bw * 1.6, bandTop - 0.005, fz + 0.02); c1.rotation.z = c[1]; });
        cm(roundedBox(0.2, 0.03, 0.02, 0.01, 2), darkMat, -bw * 0.27, bandTop - bandH * 0.72, fz + 0.014);
        cm(roundedBox(0.2, 0.03, 0.02, 0.01, 2), darkMat, bw * 0.27, bandTop - bandH * 0.72, fz + 0.014);
        cm(roundedBox(bw * 1.03, 0.05, bd * 1.03, 0.02, 2), darkMat, 0, bandTop - bandH * 0.96, 0);
      } else if (style === 'sweater') {
        // 针织衫：领口条纹 + 胸前横条
        cm(roundedBox(bw * 0.32, 0.06, 0.025, 0.02, 2), accentMat, 0, bandTop - 0.035, fz + 0.01);
        cm(roundedBox(bw * 0.94, 0.055, 0.02, 0.01, 2), accentMat, 0, bandTop - bandH * 0.52, fz + 0.008);
        cm(roundedBox(bw * 0.94, 0.03, 0.02, 0.01, 2), accentMat, 0, bandTop - bandH * 0.68, fz + 0.008);
        cm(roundedBox(bw * 1.028, 0.06, bd * 1.028, 0.02, 2), midMat, 0, bandTop - bandH * 0.98, 0);
      } else if (style === 'tee') {
        // T 恤：圆领 + 胸口图案
        cm(roundedBox(bw * 0.36, 0.07, 0.03, 0.025, 2), midMat, 0, bandTop - 0.03, fz + 0.01);
        cm(roundedBox(bw * 0.32, bh * 0.19, 0.025, 0.02, 2), accentMat, 0, bandTop - bandH * 0.56, fz + 0.012);
        cm(roundedBox(bw * 0.14, bh * 0.07, 0.02, 0.01, 2), lightMat, 0, bandTop - bandH * 0.56, fz + 0.026);
      }
    }
    // 贴地软阴影（真实太阳阴影由 shadowMap 负责，这里只是让方块脚底有接触感）
    var sh = new THREE.Mesh(new THREE.PlaneGeometry(bw * 1.5, bd * 1.6), new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, opacity: 0.55, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; sh.renderOrder = 1;
    root.add(sh); this.shadow = sh;

    // —— 头发 + 配饰：包住头顶与额前，正面/侧面/背面都能一眼认出 ——
    var top = LIFT + bh;
    var acc = opts.acc || 'none';
    var hairStyle = opts.hair || 'none';
    var wantGlasses = !!opts.glasses || acc === 'glasses';
    var hairCol = opts.hairColor !== undefined ? opts.hairColor : 0x123b5c;
    var hMat = new THREE.MeshStandardMaterial({ color: hairCol, roughness: 0.74, metalness: 0.02 });
    var hMatHi = new THREE.MeshStandardMaterial({ color: new THREE.Color(hairCol).offsetHSL(0, 0, 0.07), roughness: 0.68, metalness: 0.02 });
    var hMatLo = new THREE.MeshStandardMaterial({ color: new THREE.Color(hairCol).offsetHSL(0, 0, -0.045), roughness: 0.8, metalness: 0.02 });
    var hairG = new THREE.Group(); root.add(hairG); this.hairG = hairG;
    function addMesh(parent, geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
    function addHR(parent, geo, mat, x, y, z, rx, ry, rz) { var m = addMesh(parent, geo, mat, x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); return m; }
    // 头顶发帽：比方块头略大，前沿压过额头，正面能看到一圈厚实的头发
    function hairDome(h, lift, wm, dm, mat) { return addMesh(hairG, roundedBox(bw * (wm || 1.05), h || 0.26, bd * (dm || 1.045), 0.125, 2), mat || hMat, 0, top + (lift === undefined ? 0.055 : lift), -bd * 0.012); }
    // 额前刘海
    function hairFringe(mat, y, z, w, h, d, r) { return addMesh(hairG, roundedBox(w || bw * 0.84, h || 0.155, d || 0.13, r || 0.055, 2), mat || hMat, 0, y === undefined ? top - 0.005 : y, z === undefined ? bd / 2 + 0.032 : z); }
    // 侧面鬓发 / 长发
    function hairSide(sg, w, h, d, mat, x, y, z) { return addHR(hairG, roundedBox(w, h, d, Math.min(w, h, d) * 0.36, 2), mat || hMat, sg * (x === undefined ? bw / 2 + 0.022 : x), y, z === undefined ? bd * 0.32 : z, 0, 0, sg * -0.03); }

    // R15：把一束发尾用「分段圆台 + 关节圆球」拼成光滑的一束（curve: [x,y,z] 点列，radii 对应半径）
    function buildTailGroup(bx0, by0, bz0, curve, radii) {
      var g = new THREE.Group(); g.position.set(bx0, by0, bz0); root.add(g);
      var upV = new THREE.Vector3(0, 1, 0), pA = new THREE.Vector3(), pB = new THREE.Vector3(), dirV = new THREE.Vector3();
      for (var ci = 0; ci < curve.length; ci++) {
        var cp = curve[ci], rr2 = radii[ci];
        var jm = addMesh(g, new THREE.SphereGeometry(rr2, 10, 8), hMatHi, cp[0], cp[1], cp[2]);
        jm.scale.set(0.92, 1.0, 0.95);
        if (ci < curve.length - 1) {
          var cn = curve[ci + 1], rn = radii[ci + 1];
          pA.set(cp[0], cp[1], cp[2]); pB.set(cn[0], cn[1], cn[2]);
          dirV.copy(pB).sub(pA); var segL = dirV.length(); dirV.normalize();
          var cg = new THREE.CylinderGeometry(rn, rr2, segL, 10, 1, false);
          var cm = addMesh(g, cg, ci % 2 ? hMat : hMatHi, (pA.x + pB.x) / 2, (pA.y + pB.y) / 2, (pA.z + pB.z) / 2);
          cm.quaternion.setFromUnitVectors(upV, dirV);
          cm.scale.set(0.92, 1, 0.95);
        }
      }
      var last = curve[curve.length - 1], lastR = radii[radii.length - 1];
      var tipm = addMesh(g, new THREE.ConeGeometry(lastR * 0.95, 0.20, 10), hMat, last[0], last[1] - 0.135, last[2] + 0.012);
      tipm.rotation.x = Math.PI; tipm.scale.set(0.92, 1, 0.95);
      return g;
    }
    if (hairStyle === 'ponytail') {
      // 方佳：头顶一小片顶发 + 一撮刘海 + 一束细长高马尾（蓝蝴蝶结系在发根）
      var longHair = opts.hairLong !== false;
      hairDome(0.13, 0.035, 0.58, 0.60);
      hairFringe(hMatHi, top - 0.008, bd / 2 + 0.03, bw * 0.42, 0.095, 0.09, 0.042).position.x = -bw * 0.06;
      var curveL = [[0, 0.00, 0.00], [0, 0.115, -0.075], [0, 0.128, -0.185], [0, 0.035, -0.275], [0, -0.13, -0.305], [0, -0.31, -0.305], [0, -0.50, -0.275]];
      var curveS = [[0, 0.00, 0.00], [0, 0.10, -0.07], [0, 0.10, -0.17], [0, 0.02, -0.245], [0, -0.115, -0.265]];
      var radL = [0.052, 0.066, 0.064, 0.058, 0.050, 0.040, 0.026], radS = [0.050, 0.064, 0.058, 0.048, 0.028];
      var tail = buildTailGroup(0, top + 0.05, -bd * 0.44, longHair ? curveL : curveS, longHair ? radL : radS);
      this.tail = tail;
      var tieMat = new THREE.MeshStandardMaterial({ color: 0x173f63, roughness: 0.5 });
      var tieRing = addMesh(tail, new THREE.TorusGeometry(0.062, 0.026, 8, 16), tieMat, 0, 0.02, -0.012);
      tieRing.rotation.x = 0.5;
      if (opts.hairBow) {
        var hbMat = new THREE.MeshStandardMaterial({ color: opts.accColor || 0x2a8fe0, roughness: 0.38, emissive: 0x0c3d7c, emissiveIntensity: 0.35 });
        var hb = new THREE.Group(); hb.position.set(0, 0.075, 0.02); hb.scale.setScalar(1.45); tail.add(hb);
        var wL = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.27, 4), hbMat); wL.rotation.z = Math.PI / 2; wL.position.x = 0.135; wL.scale.z = 0.5; hb.add(wL);
        var wR = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.27, 4), hbMat); wR.rotation.z = -Math.PI / 2; wR.position.x = -0.135; wR.scale.z = 0.5; hb.add(wR);
        var hk = new THREE.Mesh(roundedBox(0.085, 0.085, 0.075, 0.022, 2), hbMat); hb.add(hk);
        this.hairBow = hb;
      }
    } else if (hairStyle === 'twintails') {
      // 玲阅等双马尾：顶发 + 两侧包脸鬓发（头发包住左右两边）+ 左右两束下垂的双马尾
      hairDome(0.16, 0.05, 0.95, 0.96);
      hairFringe(hMatHi, top - 0.012, bd / 2 + 0.032, bw * 0.76, 0.115, 0.10, 0.048);
      var tieMat2 = new THREE.MeshStandardMaterial({ color: 0x173f63, roughness: 0.5 });
      [-1, 1].forEach(function (sg) {
        var sw = Math.max(0.12, bw * 0.155), sh = bh * 0.62;
        var sp = addMesh(hairG, roundedBox(sw, sh, bd * 0.80, Math.min(sw, bd * 0.80) * 0.30, 2), hMat, sg * (bw / 2 + sw * 0.30), top - sh / 2 + 0.06, -bd * 0.02);
        // 侧发包发的发丝高光条
        addMesh(hairG, roundedBox(sw * 0.34, sh * 0.62, bd * 0.82, sw * 0.1, 1), hMatHi, sg * (bw / 2 + sw * 0.40), top - sh / 2 + 0.04, -bd * 0.02).castShadow = false;
        // 双马尾：从两侧后上方扎起，先外翘再自然垂到肩下（挂在身体两侧外，正面背面都看得见两束）
        var cDef = [[0, 0.00, 0.00], [0.080, 0.065, -0.020], [0.150, 0.005, -0.030], [0.175, -0.125, -0.030], [0.170, -0.280, -0.024], [0.150, -0.410, -0.016]];
        var cR = [0.046, 0.060, 0.056, 0.048, 0.038, 0.024];
        var crv = cDef.map(function (p) { return [p[0] * sg, p[1], p[2]]; });
        var tg = buildTailGroup(sg * (bw * 0.455), top + 0.0, -bd * 0.44, crv, cR);
        var tr = addMesh(tg, new THREE.TorusGeometry(0.056, 0.022, 8, 14), tieMat2, 0, 0.025, 0.0);
        tr.rotation.x = 0.45; tr.rotation.z = -sg * 0.5;
      });
    } else if (hairStyle === 'curly') {
      hairDome(0.27, 0.07);
      hairFringe(hMat, top - 0.02, bd / 2 + 0.04, bw * 0.8, 0.14, 0.12);
      // 妈妈：蓬松卷发——额前、头顶、两鬓、后脑一圈高低错落的发卷
      var curls = [
        [0, 0.20, 0.32, 0.155], [-0.23, 0.17, 0.34, 0.15], [0.23, 0.17, 0.34, 0.15],
        [-0.41, 0.10, 0.25, 0.135], [0.41, 0.10, 0.25, 0.135],
        [-0.13, 0.25, 0.12, 0.15], [0.13, 0.25, 0.12, 0.15],
        [-0.31, 0.23, -0.08, 0.15], [0.31, 0.23, -0.08, 0.15],
        [-0.49, -0.03, 0.25, 0.12], [0.49, -0.03, 0.25, 0.12],
        [-0.48, -0.16, 0.13, 0.118], [0.48, -0.16, 0.13, 0.118],
        [-0.47, -0.04, -0.12, 0.13], [0.47, -0.04, -0.12, 0.13],
        [-0.39, -0.14, -0.30, 0.135], [0.39, -0.14, -0.30, 0.135],
        [0, -0.02, -0.47, 0.15], [-0.21, -0.10, -0.41, 0.14], [0.21, -0.10, -0.41, 0.14],
        [-0.23, 0.17, -0.32, 0.15], [0.23, 0.17, -0.32, 0.15], [0, 0.23, -0.22, 0.15]
      ];
      this.curls = [];
      curls.forEach(function (c, i) {
        var m = addMesh(hairG, new THREE.SphereGeometry(c[3], 10, 8), i % 3 === 0 ? hMatHi : hMat, c[0], top + c[1], c[2]);
        m.scale.y = 0.92; m.castShadow = false; this.curls.push(m);
      }, this);
    } else if (hairStyle === 'buzz') {
      // 爸爸：寸头——贴头皮的一层深色短青皮 + 额前发际线 + 细密发茬 + 鬓角
      hairDome(0.16, 0.03, 1.035, 1.035);
      addMesh(hairG, roundedBox(bw * 0.90, 0.105, 0.10, 0.04, 2), hMat, 0, top + 0.02, bd / 2 + 0.022);
      var rows = [0.24, 0.08, -0.08, -0.24], cols = [-0.27, -0.09, 0.09, 0.27];
      for (var r = 0; r < rows.length; r++) for (var c = 0; c < cols.length; c++) {
        var bx2 = addMesh(hairG, roundedBox(0.08, 0.036, 0.08, 0.014, 1), (r + c) % 2 ? hMatHi : hMat, cols[c], top + 0.115 - Math.abs(rows[r]) * 0.05, rows[r]);
        bx2.castShadow = false;
      }
      addMesh(hairG, roundedBox(0.055, 0.24, 0.18, 0.024, 2), hMat, -(bw / 2 + 0.014), top - 0.12, bd * 0.24);
      addMesh(hairG, roundedBox(0.055, 0.24, 0.18, 0.024, 2), hMat, (bw / 2 + 0.014), top - 0.12, bd * 0.24);
      addMesh(hairG, roundedBox(bw * 0.94, 0.30, 0.09, 0.035, 2), hMatLo, 0, top - 0.13, -bd / 2 - 0.02);
    } else if (hairStyle === 'short') {
      hairDome(0.25, 0.05);
      hairFringe(hMatHi, top - 0.04, bd / 2 + 0.04, bw * 0.66, 0.15, 0.12);
    } else if (hairStyle === 'bun') {
      hairDome(0.25, 0.05);
      hairFringe();
      var bun = addMesh(hairG, new THREE.SphereGeometry(0.16, 12, 9), hMat, 0, top + 0.22, -bd * 0.22);
      bun.scale.y = 0.86;
      addMesh(hairG, new THREE.TorusGeometry(0.105, 0.026, 6, 14), hMatLo, 0, top + 0.155, -bd * 0.20);
    } else if (hairStyle === 'sidepart') {
      hairDome(0.25, 0.05);
      addHR(hairG, roundedBox(bw * 0.62, 0.14, 0.13, 0.05, 2), hMatHi, -bw * 0.13, top - 0.045, bd / 2 + 0.042, 0, 0, 0.14);
    }
    if (acc === 'bow') {
      // R15：方琪的蝴蝶结放大到「和头差不多大」，端端正正戴在头顶正上方，正面/背面/侧面都抢眼
      var bowMat = new THREE.MeshStandardMaterial({ color: opts.accColor || 0xff6f9a, roughness: 0.45, emissive: new THREE.Color(opts.accColor || 0xff6f9a).multiplyScalar(0.18) });
      var bw2 = bw;
      var bow = new THREE.Group(); bow.position.set(0, top + bw2 * 0.22, 0.03); bow.rotation.z = -0.08;
      var wr = bw2 * 0.34, wl = bw2 * 0.72;
      var wingL = new THREE.Mesh(new THREE.ConeGeometry(wr, wl, 4), bowMat); wingL.rotation.z = Math.PI / 2; wingL.position.x = wl * 0.50 + 0.02; wingL.scale.z = 0.34;
      var wingR = new THREE.Mesh(new THREE.ConeGeometry(wr, wl, 4), bowMat); wingR.rotation.z = -Math.PI / 2; wingR.position.x = -(wl * 0.50 + 0.02); wingR.scale.z = 0.34;
      // 内层浅色小翼：做出蝴蝶结的双层立体感
      var hiMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(opts.accColor || 0xff6f9a).offsetHSL(0, -0.08, 0.16), roughness: 0.4, emissive: 0x4a1a28, emissiveIntensity: 0.25 });
      var wingL2 = new THREE.Mesh(new THREE.ConeGeometry(wr * 0.62, wl * 0.56, 4), hiMat); wingL2.rotation.z = Math.PI / 2; wingL2.position.set(wl * 0.34, 0, 0.045); wingL2.scale.z = 0.30;
      var wingR2 = new THREE.Mesh(new THREE.ConeGeometry(wr * 0.62, wl * 0.56, 4), hiMat); wingR2.rotation.z = -Math.PI / 2; wingR2.position.set(-wl * 0.34, 0, 0.045); wingR2.scale.z = 0.30;
      var knot = new THREE.Mesh(roundedBox(bw2 * 0.24, bw2 * 0.26, bw2 * 0.22, bw2 * 0.07, 2), hiMat);
      // 两条下垂的飘带
      var tl = new THREE.Mesh(roundedBox(bw2 * 0.16, bw2 * 0.50, 0.055, 0.022, 2), bowMat); tl.position.set(bw2 * 0.20, -bw2 * 0.36, 0); tl.rotation.z = 0.32;
      var tr = new THREE.Mesh(roundedBox(bw2 * 0.16, bw2 * 0.50, 0.055, 0.022, 2), bowMat); tr.position.set(-bw2 * 0.20, -bw2 * 0.36, 0); tr.rotation.z = -0.32;
      bow.add(wingL); bow.add(wingR); bow.add(wingL2); bow.add(wingR2); bow.add(knot); bow.add(tl); bow.add(tr);
      root.add(bow); this.bow = bow;
    } else if (acc === 'hairpin') {
      var pinMat = new THREE.MeshStandardMaterial({ color: opts.accColor || 0xffd23f, roughness: 0.4, emissive: 0x403000, emissiveIntensity: 0.5 });
      var pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.105), pinMat);
      pin.position.set(-bw * 0.30, top + 0.115, bd * 0.50 + 0.02); pin.scale.set(1.35, 0.85, 0.55); pin.rotation.z = 0.2; root.add(pin);
      var pinBar = new THREE.Mesh(roundedBox(0.17, 0.045, 0.045, 0.02, 2), pinMat);
      pinBar.position.set(-bw * 0.34, top + 0.055, bd * 0.50 + 0.02); pinBar.rotation.z = -0.35; root.add(pinBar);
    } else if (acc === 'cap') {
      var capMat = new THREE.MeshStandardMaterial({ color: opts.accColor || 0x2c4f7a, roughness: 0.72 });
      var cap = new THREE.Mesh(roundedBox(bw * 1.04, 0.17, bd * 1.06, 0.07, 2), capMat); cap.position.y = top - 0.02; root.add(cap);
      var brim = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.92, 0.045, 0.24), capMat); brim.position.set(0, top - 0.05, bd / 2 + 0.1); root.add(brim);
    } else if (acc === 'bun') {
      var bun2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 9), hMat); bun2.position.set(0, top + 0.04, -bd * 0.18); bun2.scale.y = 0.78; bun2.castShadow = true; root.add(bun2);
    } else if (acc === 'headband') {
      var hb = new THREE.Mesh(roundedBox(bw * 1.02, 0.11, bd * 1.02, 0.045, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })); hb.position.y = top - 0.12; root.add(hb);
    } else if (acc === 'ribbon') {
      var rb = new THREE.Mesh(roundedBox(bw * 1.03, 0.14, bd * 1.03, 0.05, 2), new THREE.MeshStandardMaterial({ color: opts.accColor || 0x8a6ad0, roughness: 0.6 })); rb.position.y = top - 0.1; root.add(rb);
    }
    // —— 眼镜独立于头发：可叠加在卷发/马尾/寸头上 ——
    if (wantGlasses) {
      var gG = new THREE.Group(); root.add(gG); this.glasses = gG;
      var gMat = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.35, metalness: 0.55 });
      var lensMat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.16, depthWrite: false });
      [-eyeX, eyeX].forEach(function (ex) {
        var rim = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.015, 6, 20), gMat); rim.position.set(ex, eyeY, bd / 2 + 0.038); gG.add(rim);
        var lens = new THREE.Mesh(new THREE.CircleGeometry(0.097, 20), lensMat); lens.position.set(ex, eyeY, bd / 2 + 0.036); gG.add(lens);
        var temple = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.4), gMat); temple.position.set(Math.sign(ex) * (bw / 2 + 0.012), eyeY + 0.045, bd / 2 - 0.16); gG.add(temple);
      });
      var bridge = new THREE.Mesh(new THREE.BoxGeometry(eyeX * 2 - 0.17, 0.02, 0.02), gMat); bridge.position.set(0, eyeY + 0.025, bd / 2 + 0.038); gG.add(bridge);
    }
    // 状态
    this.t = Math.random() * 10;
    this.blinkT = 2 + Math.random() * 4;
    this.emotion = 'normal';
    this.moveAmt = 0; this.squash = 0; this.talkT = 0; this.hopT = 0;
    this.idleBob = true;
    this.pose = 'idle'; this.poseT = 0;
    this._baseY = baseY;
    this._top = top;
  }
  FangActor.prototype.setEmotion = function (e) { this.emotion = e; };
  FangActor.prototype.say = function () { this.talkT = 0.6; };
  FangActor.prototype.hop = function () { this.hopT = 0.42; };
  FangActor.prototype.setHands = function (out) { this.handsOut = !!out; };
  FangActor.prototype.setPose = function (p) { this.pose = p || 'idle'; this.poseT = 0; this.handsOut = (this.pose === 'wave' || this.pose === 'cheer' || this.pose === 'cool' || this.pose === 'sit'); };
  // st: {speed, vy, onGround}
  FangActor.prototype.update = function (dt, st) {
    st = st || {};
    this.t += dt; this.poseT += dt;
    var t = this.t, baseY = this._baseY || (LIFT + BODY_H / 2);
    var sp = st.speed || 0;
    this.moveAmt = XF.util.damp(this.moveAmt, sp > 0.3 ? 1 : 0, 8, dt);
    var mv = this.moveAmt, pose = this.pose || 'idle';
    // 贴地小幅呼吸起伏（不再上下悬浮）
    var bob = Math.sin(t * (2.2 + mv * 5)) * (0.012 + mv * 0.014);
    var py = baseY + bob, rx = 0.02 + mv * 0.16, rz = Math.sin(t * 2.2 + mv * 4) * 0.018 * (1 - mv) + Math.sin(t * 11) * 0.05 * mv, ry = 0;
    if (pose === 'wave') { py += Math.abs(Math.sin(this.poseT * 4.2)) * 0.06; rz = Math.sin(t * 2.6) * 0.08; }
    else if (pose === 'cheer') { py += Math.abs(Math.sin(this.poseT * 6.0)) * 0.22; rz = Math.sin(this.poseT * 6.0) * 0.06; }
    else if (pose === 'tilt') { rz = 0.24 + Math.sin(t * 1.6) * 0.03; }
    else if (pose === 'cool') { rx = -0.18; ry = Math.sin(t * 0.9) * 0.25; }
    else if (pose === 'shy') { rz = -0.1 + Math.sin(t * 1.8) * 0.03; py -= 0.03; }
    else if (pose === 'spin') { ry = this.poseT * 3.2; py += 0.05 + Math.sin(this.poseT * 5) * 0.04; }
    this.body.position.y = py;
    // 前倾 / 倾斜
    this.body.rotation.x = XF.util.damp(this.body.rotation.x, rx, 8, dt);
    this.body.rotation.z = XF.util.damp(this.body.rotation.z, rz, 10, dt);
    if (this.root && pose === 'spin') this.root.rotation.y = ry; // 其余情况朝向由玩家/NPC 控制器决定，不再被动画重置成 0
    // 高马尾随走动/转身轻摆
    if (this.tail) {
      this.tail.rotation.x = XF.util.damp(this.tail.rotation.x, Math.sin(t * 1.9) * 0.045 + mv * 0.14, 6, dt);
      this.tail.rotation.z = XF.util.damp(this.tail.rotation.z, Math.sin(t * 1.45 + 0.6) * 0.03 - rz * 0.55, 6, dt);
    }
    // 手：平常完全收在身体最内部；只有拍照摆动作（wave/cheer/cool）才从体内滑出
    var ho = XF.util.damp(this.handsAmt || 0, this.handsOut ? 1 : 0, 12, dt);
    this.handsAmt = ho;
    var sw = Math.sin(t * (9 + mv * 2)) * (0.05 + mv * 0.16);
    var bw = this._bw || BODY_W;
    var outLX = -bw / 2 - 0.15 - mv * 0.04, outRX = bw / 2 + 0.15 + mv * 0.04;
    var swL = -0.03 + sw + Math.sin(t * 3.1) * 0.03, swR = -0.03 - sw + Math.sin(t * 3.3 + 1) * 0.03;
    var hLy = swL, hRy = swR, hRz = 0;
    if (pose === 'wave') { hRy = 0.24 + Math.sin(t * 12) * 0.08; hRz = -0.25; outRX = bw / 2 + 0.12; }
    else if (pose === 'cheer') { hLy = 0.28; hRy = 0.28; outLX = -bw / 2 - 0.12; outRX = bw / 2 + 0.12; }
    else if (pose === 'cool') { outRX = bw / 2 + 0.1; hRy = 0.12; }
    this.handL.position.set(-0.02 + (outLX + 0.02) * ho, hLy * ho, (0.08 + Math.cos(t * 2.7) * 0.04) * ho);
    this.handR.position.set(0.02 + (outRX - 0.02) * ho, hRy * ho, (0.08 + Math.cos(t * 2.9 + 1) * 0.04) * ho);
    this.handL.rotation.set(Math.sin(t * 2.1) * 0.25, 0, Math.sin(t * 3.4) * 0.2);
    this.handR.rotation.set(Math.cos(t * 2.3) * 0.25, 0, hRz || Math.cos(t * 3.1) * 0.2);
    this.handL.visible = ho > 0.02; this.handR.visible = ho > 0.02;
    // R9 坐姿操作电脑：双手伸到身前桌面，键盘敲击左/右手抖动 + 右手随鼠标移动/点击
    if (this.armL) { this.armL.visible = false; this.armR.visible = false; }
    if (pose !== 'sit') { this.handL.scale.setScalar(1); this.handR.scale.setScalar(1); }
    if (pose === 'sit') {
      var typing = this.deskType || 0, mx = this.mouseX || 0, dn = !!this.mouseDown;
      var tick = Math.sin(t * 27) * 0.022 * typing + Math.sin(t * 3.1) * 0.008;
      var lx2 = -0.56, ly2 = -0.13 + tick, lz2 = 0.50 + Math.abs(tick) * 0.8;
      var rx2 = 0.56 + mx * 0.115, ry2 = -0.135 + Math.sin(t * 2.3) * 0.010 - (dn ? 0.016 : 0), rz2 = 0.50 + Math.cos(t * 2.2) * 0.008;
      this.handL.position.set(lx2, ly2, lz2); this.handR.position.set(rx2, ry2, rz2);
      this.handL.scale.setScalar(1.28); this.handR.scale.setScalar(1.28);
      this.handL.rotation.set(0.15 + (typing ? Math.sin(t * 27) * 0.06 : 0), 0, 0.18);
      this.handR.rotation.set(0.16 + (dn ? 0.08 : 0), 0, -0.12);
      this.handL.visible = true; this.handR.visible = true;
      this.armL.visible = true; this.armR.visible = true;
      this.armL.position.set(-0.30, -0.10, 0.34); this.armR.position.set(0.30, -0.10, 0.34);
      this.armL.rotation.set(0.12, 0.58, 0); this.armR.rotation.set(0.12, -0.58, 0);
      var aR = (rx2 - 0.56) * 0.45;
      this.armR.position.x = 0.30 + aR; this.armR.rotation.y = -0.58 - aR * 1.2;
      this.body.position.y = baseY - 0.02 + Math.sin(t * 1.9) * 0.005;
      this.body.rotation.x = XF.util.damp(this.body.rotation.x, 0.07 + Math.sin(t * 1.55) * 0.012, 6, dt);
      this.body.rotation.z = XF.util.damp(this.body.rotation.z, Math.sin(t * 1.25) * 0.012, 6, dt);
      this.body.rotation.y = XF.util.damp(this.body.rotation.y, mx * 0.10, 8, dt);
    }
    // 眨眼
    this.blinkT -= dt;
    var eyeY = 1;
    if (this.blinkT < 0) { var bt = -this.blinkT; eyeY = bt < 0.1 ? 0.15 : 1; if (bt > 0.16) { this.blinkT = 2.2 + Math.random() * 4; eyeY = 1; } }
    var emo = pose === 'shy' ? 'happy' : this.emotion;
    if (emo === 'happy' || ((pose === 'wave' || pose === 'cheer') && !st.noHappyEyes)) { eyeY *= 0.78; this.eyes[0].rotation.z = 0.14 + Math.sin(t * 4) * 0.05; this.eyes[1].rotation.z = -0.14 - Math.sin(t * 4) * 0.05; }
    else if (emo === 'surprised') { eyeY *= 1.22; this.eyes[0].rotation.z = 0; this.eyes[1].rotation.z = 0; }
    else if (emo === 'angry') { this.eyes[0].rotation.z = -0.35; this.eyes[1].rotation.z = 0.35; eyeY *= 0.9; }
    else { this.eyes[0].rotation.z = XF.util.damp(this.eyes[0].rotation.z, 0, 8, dt); this.eyes[1].rotation.z = XF.util.damp(this.eyes[1].rotation.z, 0, 8, dt); }
    // 说话时眼睛缩放
    if (this.talkT > 0) { this.talkT -= dt; eyeY *= 0.85 + 0.2 * Math.abs(Math.sin(t * 16)); }
    this.eyes[0].scale.y = eyeY; this.eyes[1].scale.y = eyeY;
    // 起跳挤压
    if (this.hopT > 0) {
      this.hopT -= dt;
      var k = Math.max(0, this.hopT / 0.42);
      var yy = Math.sin(k * Math.PI) * 0.34;
      this.body.position.y += yy;
      var sq = 1 + Math.sin(k * Math.PI * 2) * 0.08;
      this.body.scale.set(2 - sq, sq, 2 - sq);
    } else { this.body.scale.set(1, 1, 1); }
    // 影子随高度缩小、变淡
    var alt = Math.max(0, this.body.position.y - baseY);
    var sc = 1 - Math.min(0.45, alt * 0.9);
    this.shadow.scale.set(sc, sc, 1);
    this.shadow.material.opacity = 0.55 * (1 - Math.min(0.7, alt * 1.6));
  };
  XF.actors.FangActor = FangActor;

  // ---------- 廿七：方块三脚姜黄猫 ----------
  function CatActor(opts) {
    opts = opts || {};
    var self = this; this.kind = 'cat'; this.name = opts.name || '廿七';
    var g = new THREE.Group(); this.group = g;
    var s = opts.scale || 1.0; var root = new THREE.Group(); root.scale.setScalar(s); g.add(root); this.root = root;
    var fur = new THREE.MeshStandardMaterial({ color: 0xd98a32, roughness: 0.8 });
    var furDark = new THREE.MeshStandardMaterial({ color: 0xb56a20, roughness: 0.85 });
    var body = new THREE.Mesh(roundedBox(0.52, 0.36, 0.34, 0.08, 2), fur); body.position.set(0, 0.36, 0); body.castShadow = true; root.add(body); this.body = body;
    var head = new THREE.Mesh(roundedBox(0.36, 0.32, 0.32, 0.08, 2), fur); head.position.set(0.03, 0.66, 0.26); head.castShadow = true; root.add(head); this.head = head;
    // 耳朵（四棱锥）
    var earGeo = new THREE.ConeGeometry(0.09, 0.14, 4);
    var eL = new THREE.Mesh(earGeo, furDark); eL.position.set(-0.07, 0.86, 0.22); eL.rotation.y = Math.PI / 4; root.add(eL);
    var eR = new THREE.Mesh(earGeo, furDark); eR.position.set(0.15, 0.86, 0.22); eR.rotation.y = Math.PI / 4; root.add(eR);
    // 眼睛（一大一小更俏皮）
    var eyeGeo = roundedBox(0.045, 0.1, 0.03, 0.02, 1);
    var eyeL = new THREE.Mesh(eyeGeo, EYE_MAT); eyeL.position.set(-0.05, 0.68, 0.425); root.add(eyeL);
    var eyeR = new THREE.Mesh(eyeGeo, EYE_MAT); eyeR.position.set(0.13, 0.68, 0.425); root.add(eyeR);
    this.eyes = [eyeL, eyeR];
    // 鼻子
    var nose = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.04, 4), new THREE.MeshBasicMaterial({ color: 0xe86a7a })); nose.position.set(0.04, 0.61, 0.43); nose.rotation.x = Math.PI / 2; root.add(nose);
    // 三条腿（少一条的前左腿！）
    var legGeo = new THREE.CylinderGeometry(0.055, 0.06, 0.24, 6);
    [[-0.17, 0.29], [0.17, 0.29], [0.17, -0.12]].forEach(function (p) { var l = new THREE.Mesh(legGeo, furDark); l.position.set(p[0], 0.12, p[1]); root.add(l); });
    // 尾巴（上翘）
    var tail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.5, 6), furDark); tail.position.set(-0.02, 0.56, -0.36); tail.rotation.x = -0.7; tail.rotation.z = 0.2; root.add(tail); this.tail = tail;
    var sh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.0), new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, opacity: 0.5, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(0.02, 0.014, 0.08); root.add(sh);
    this.shadow = sh;
    this.t = Math.random() * 8; this.purrT = 0; this.talkT = 0; this.moveAmt = 0;
  }
  CatActor.prototype.say = function () { this.talkT = 0.7; };
  CatActor.prototype.purr = function () { this.purrT = 1.2; };
  CatActor.prototype.update = function (dt, st) {
    st = st || {}; this.t += dt; var t = this.t;
    var sp = st.speed || 0;
    this.moveAmt = XF.util.damp(this.moveAmt, sp > 0.2 ? 1 : 0, 8, dt);
    // 呼吸
    var br = Math.sin(t * 2.4) * 0.02;
    this.body.scale.set(1 + br * 0.5, 1 + br, 1);
    // 尾巴摇
    this.tail.rotation.z = 0.2 + Math.sin(t * (2.5 + this.moveAmt * 6)) * 0.35 + (this.purrT > 0 ? Math.sin(t * 30) * 0.1 : 0);
    // 头看来看去
    this.head.rotation.y = Math.sin(t * 0.9) * 0.35 * (1 - this.moveAmt);
    if (this.moveAmt > 0.2) { this.head.position.y = 0.66 + Math.abs(Math.sin(t * 10)) * 0.03; }
    // 眨眼 / 说话
    var ey = 1;
    if (this.purrT > 0) { this.purrT -= dt; ey = 0.35 + Math.sin(t * 20) * 0.05; }
    if (this.talkT > 0) { this.talkT -= dt; this.head.scale.setScalar(1 + Math.sin(t * 22) * 0.04); } else this.head.scale.setScalar(1);
    this.eyes[0].scale.y = ey; this.eyes[1].scale.y = ey;
  };
  XF.actors.CatActor = CatActor;

  // R15 提亮后：头发颜色比身体深一档，保证蓝方族身上头发轮廓清晰
  var HAIR_BY_BODY = { 0x3cdbf5: 0x1a5a74, 0x58b6e6: 0x1a5273, 0x3f92cc: 0x164563, 0x3379b0: 0x123b56, 0x22d3f0: 0x14607d, 0x3d9fd4: 0x154b70, 0x1f6fa8: 0x113a5a, 0x14557f: 0x0c2d46, 0x0f4467: 0x0b2b42 };
  // 根据 XF.data.npc 档案创建角色（头发几何 + 眼镜可叠加；配饰独立）
  XF.actors.createFromProfile = function (id) {
    var prof = (XF.data.npc && XF.data.npc.byId && XF.data.npc.byId(id)) || {};
    var accs = prof.accessories || [];
    var opt = { name: prof.name || id, scale: (prof.height || 1.0) * 1.02 };
    opt.color = prof.color !== undefined ? prof.color : 0x3cdbf5;
    opt.hair = prof.hair || 'none';
    opt.hairColor = HAIR_BY_BODY[prof.hairColor] !== undefined ? HAIR_BY_BODY[prof.hairColor] : (prof.hairColor !== undefined ? prof.hairColor : 0x123b5c);
    opt.glasses = accs.indexOf('glasses') >= 0;
    opt.hairBow = accs.indexOf('ribbon_darkblue') >= 0;
    if (opt.hairBow) opt.accColor = 0x2a8fe0;
    if (accs.indexOf('bow_pink') >= 0) { opt.acc = 'bow'; opt.accColor = 0xff6f9a; }
    else if (accs.indexOf('bow_blue') >= 0) { opt.acc = 'bow'; opt.accColor = 0x3aa0ef; }
    else if (accs.indexOf('hairpin_green') >= 0) { opt.acc = 'hairpin'; opt.accColor = 0x3fd68a; }
    else if (accs.indexOf('hairpin_yellow') >= 0) { opt.acc = 'hairpin'; opt.accColor = 0xffd23f; }
    else if (accs.indexOf('cap_grey') >= 0) { opt.acc = 'cap'; opt.accColor = 0x5f6a73; }
    // R14：只有小方爸妈穿衣服（围裙/白大褂）；其余 NPC 一律保持纯蓝方块，醒目好认
    if (prof.outfit !== undefined && prof.outfit !== null && (id === 'mom' || id === 'dad')) {
      opt.outfit = prof.outfit; opt.outfitStyle = prof.outfitStyle || 'casual';
    }
    return new FangActor(opt);
  };
})();

