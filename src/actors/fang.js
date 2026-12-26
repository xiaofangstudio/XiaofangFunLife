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

  // R98：眼睛颜色在 fixColorSpace 里被 sRGB→线性转换后几乎变成纯黑（010202），在亮蓝脸上对比很低、
  // 远看像「只剩白色高光」；改用中性深蓝灰并略提亮，保证黑眼睛在亮色身体上始终看得清。
  var EYE_MAT = new THREE.MeshBasicMaterial({ color: 0x2a3242 });
  // 方方是深色小方：深色身体上用亮色胶囊眼，才看得清表情
  var DARK_BODY_EYE_MAT = new THREE.MeshBasicMaterial({ color: 0x141a26 }); // R45/R98：方方（深蓝身体）用黑眼睛（提亮一档避免死黑）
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

  // ===== R20 硬规矩（写进 README 4.2 铁律一）：所有方族人身体永远是浅蓝色，只允许深浅微差；
  //       会变的只有制服/衣服颜色（outfit）。非蓝色输入一律当制服颜色穿到身上，身体仍保持浅蓝。 =====
  var R20_BLUE_DEFAULT = 0x3cdbf5;
  function r20BlueInfo(hex) {
    var c = new THREE.Color(hex), hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    var hd = hsl.h * 360;
    return { h: hd, s: hsl.s, l: hsl.l, blue: (hd >= 172 && hd <= 222 && hsl.s >= 0.24) };
  }
  function r20BodyBlue(hex) {
    if (hex === undefined || hex === null) return R20_BLUE_DEFAULT;
    var q = r20BlueInfo(hex);
    if (!q.blue) return R20_BLUE_DEFAULT;
    if (q.h >= 184 && q.h <= 206 && q.s >= 0.45 && q.l >= 0.46 && q.l <= 0.66) return hex; // 已是规范浅蓝，原样保留
    var l = Math.max(0.48, Math.min(0.65, 0.52 + (q.l - 0.45) * 0.45));
    var s = Math.max(0.58, Math.min(0.9, q.s));
    var h = 186 + ((q.h - 185) % 8 + 8) % 8; // 锁在 186°~193° 青蓝区间
    var o = new THREE.Color(); o.setHSL(h / 360, s, l);
    return o.getHex();
  }

  function FangActor(opts) {
    opts = opts || {};
    if (opts.darkBody) {
      // 方方：深色小方，R20 全员浅蓝铁律的唯一例外；不自动换衣服、不补头发
      opts.outfit = undefined; opts.hair = 'none';
    } else if (opts.color !== undefined && opts.color !== null && !r20BlueInfo(opts.color).blue) {
      if (opts.outfit === undefined || opts.outfit === null) { opts.outfit = opts.color; opts.outfitStyle = opts.outfitStyle || 'uniform'; }
      opts.color = undefined;
    }
    var scale = opts.scale || 1;
    var color = opts.darkBody ? (opts.color !== undefined && opts.color !== null ? opts.color : 0x1a5f8c) : r20BodyBlue(opts.color);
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
    // R35: face parts must ride on the body. Formerly they were root children, so walking lean / breathing scale moved the body but not the eyes -> clipping.
    // The -baseY offset keeps every child in the original root-local coordinates.
    var face = new THREE.Group(); face.position.y = -baseY; body.add(face); this.face = face;
    // 高光小方块（额头右上，和封面一样的一点点反光）
    var shine = new THREE.Mesh(roundedBox(0.1, 0.045, 0.02, 0.022, 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.26, depthWrite: false }));
    shine.position.set(-bw * 0.24, LIFT + bh * 0.84, bd / 2 + 0.008); face.add(shine);
    // R95：按封面铁律——干净方块脸 + 一对黑色竖胶囊眼，去掉旧版眼睛外圈那层深蓝「眼窝凹槽」
    // （远看像蓝眼袋），黑眼直接贴在正面，不额外加任何外框。
    var eyeW = bw * 0.114, eyeH = bh * 0.262;
    var eyeGeo = roundedBox(eyeW, eyeH, 0.03, eyeW * 0.5, 3);
    var eyeX = bw * 0.18, eyeY = LIFT + bh * 0.675;
    var eyeMat = opts.darkBody ? DARK_BODY_EYE_MAT : EYE_MAT;
    var eyeL = new THREE.Mesh(eyeGeo, eyeMat), eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-eyeX, eyeY, bd / 2 + 0.008); eyeR.position.set(eyeX, eyeY, bd / 2 + 0.008);
    eyeL.castShadow = false; eyeR.castShadow = false;
    face.add(eyeL); face.add(eyeR);
    this.eyes = [eyeL, eyeR];
    // 眼里的高光点：让黑眼睛有神（带一点微蓝反光，不是红色）
    var glintMat = new THREE.MeshBasicMaterial({ color: opts.darkBody ? 0xbfe4ff : 0xeaf7ff, transparent: true, opacity: 0.86, depthWrite: false });
    var glintGeo = roundedBox(eyeW * 0.34, eyeH * 0.22, 0.008, 0.012, 1);
    this._glints = [];
    var self2 = this;
    [-eyeX, eyeX].forEach(function (ex) {
      var q = new THREE.Mesh(glintGeo, glintMat); q.position.set(ex + eyeW * 0.2, eyeY + eyeH * 0.22, bd / 2 + 0.021); face.add(q); self2._glints.push(q);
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
      var og = new THREE.Group(); face.add(og); this.outfitG = og;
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
      } else if (style === 'police') {
        // R101 警员制服：藏蓝上衣 + 深色肩章 + 白衬衫领口 + 胸前银色警徽 + 黑腰带 + 反光条
        // （用户：「这群警察的建模你觉得对？」——之前警员只是蓝方块 + 一顶帽子）
        cm(roundedBox(bw * 0.30, 0.09, 0.03, 0.02, 2), lightMat, 0, bandTop - bandH * 0.05, fz + 0.012);      // 衬衫领口
        [-bw * 0.42, bw * 0.42].forEach(function (ex) { cm(roundedBox(0.2, 0.075, 0.04, 0.02, 2), darkMat, ex, bandTop + 0.01, fz + 0.005); }); // 肩章
        cm(roundedBox(0.12, 0.14, 0.03, 0.02, 2), lightMat, -bw * 0.26, bandTop - bandH * 0.44, fz + 0.02);       // 警徽
        cm(roundedBox(0.05, 0.05, 0.02, 0.01, 2), accentMat, -bw * 0.26, bandTop - bandH * 0.44, fz + 0.032);
        cm(roundedBox(bw * 1.03, 0.075, bd * 1.03, 0.025, 2), new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.6 }), 0, bandTop - bandH * 0.93, 0); // 腰带
        cm(roundedBox(bw * 0.9, 0.035, 0.02, 0.01, 2), lightMat, 0, bandTop - bandH * 0.5, fz + 0.008);          // 反光条
        [-bw * 0.3, bw * 0.3].forEach(function (px2) { cm(roundedBox(0.16, 0.14, 0.02, 0.012, 2), darkMat, px2, bandTop - bandH * 0.74, fz + 0.014); }); // 胸袋
        cm(roundedBox(0.045, bandH * 0.5, 0.02, 0.01, 2), darkMat, 0, bandTop - bandH * 0.56, fz + 0.012);        // 门襟
      } else if (style === 'fire') {
        // R101 消防员战斗服：橙黄上衣 + 银灰反光条（胸前/袖口/下摆）+ 深色腰带 + 领口
        cm(roundedBox(bw * 1.03, 0.06, bd * 1.03, 0.02, 2), lightMat, 0, bandTop - bandH * 0.16, 0);
        cm(roundedBox(bw * 1.03, 0.06, bd * 1.03, 0.02, 2), lightMat, 0, bandTop - bandH * 0.86, 0);
        cm(roundedBox(0.05, bandH * 0.9, 0.02, 0.01, 2), darkMat, 0, bandTop - bandH * 0.52, fz + 0.012);
        cm(roundedBox(bw * 0.30, 0.1, 0.03, 0.02, 2), darkMat, 0, bandTop - bandH * 0.05, fz + 0.012);
        cm(roundedBox(bw * 1.03, 0.08, bd * 1.03, 0.025, 2), new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.6 }), 0, bandTop - bandH * 0.58, 0);
        cm(roundedBox(0.14, 0.14, 0.03, 0.02, 2), lightMat, -bw * 0.26, bandTop - bandH * 0.34, fz + 0.02);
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
    var hairG = new THREE.Group(); face.add(hairG); this.hairG = hairG;
    function addMesh(parent, geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
    function addHR(parent, geo, mat, x, y, z, rx, ry, rz) { var m = addMesh(parent, geo, mat, x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); return m; }
    // 头顶发帽：比方块头略大，前沿压过额头，正面能看到一圈厚实的头发
    function hairDome(h, lift, wm, dm, mat) { return addMesh(hairG, roundedBox(bw * (wm || 1.05), h || 0.26, bd * (dm || 1.045), 0.125, 2), mat || hMat, 0, top + (lift === undefined ? 0.075 : lift), -bd * 0.012); }
    // 额前刘海
    // R63 修复：刘海默认抬高到眼睛上缘（eyeY+bh*0.131）以上——此前 top-0.005 的刘海底边压到 0.797h，
    // 和眼睛上缘(0.805h)重叠，肉眼就是"刘海糊住眼睛/一片黑"。所有发型统一：任何头发零件底边不得低于 0.83h。
    function hairFringe(mat, y, z, w, h, d, r) { return addMesh(hairG, roundedBox(w || bw * 0.84, h || 0.155, d || 0.13, r || 0.055, 2), mat || hMat, 0, y === undefined ? top + 0.025 : y, z === undefined ? bd / 2 + 0.032 : z); }
    // 侧面鬓发 / 长发
    function hairSide(sg, w, h, d, mat, x, y, z) { return addHR(hairG, roundedBox(w, h, d, Math.min(w, h, d) * 0.36, 2), mat || hMat, sg * (x === undefined ? bw / 2 + 0.022 : x), y, z === undefined ? bd * 0.32 : z, 0, 0, sg * -0.03); }

    // R15：把一束发尾用「分段圆台 + 关节圆球」拼成光滑的一束（curve: [x,y,z] 点列，radii 对应半径）
    function buildTailGroup(bx0, by0, bz0, curve, radii) {
      var g = new THREE.Group(); g.position.set(bx0, by0, bz0); face.add(g);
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
      // 方佳：浅棕高马尾——厚实的一整束从后脑扎起，垂到背中，发尾微微翘起（R77f 加粗加厚）
      var longHair = opts.hairLong !== false;
      hairDome(0.13, 0.035, 0.58, 0.60);
      hairFringe(hMatHi, top - 0.008, bd / 2 + 0.03, bw * 0.42, 0.095, 0.09, 0.042).position.x = -bw * 0.06;
      // 马尾：更粗更厚的束+发尾向上翘（末端往上弯）
      var curveL = [[0, 0.00, 0.00], [0, 0.15, -0.09], [0, 0.17, -0.22], [0, 0.06, -0.34], [0, -0.13, -0.38], [0, -0.33, -0.37], [0, -0.50, -0.33], [0, -0.60, -0.27], [0, -0.63, -0.19]];
      var curveS = [[0, 0.00, 0.00], [0, 0.13, -0.08], [0, 0.14, -0.20], [0, 0.03, -0.31], [0, -0.14, -0.34], [0, -0.27, -0.31], [0, -0.33, -0.25]];
      var radL = [0.062, 0.082, 0.086, 0.080, 0.072, 0.062, 0.050, 0.036, 0.020];
      var radS = [0.060, 0.076, 0.076, 0.068, 0.056, 0.040, 0.020];
      var tail = buildTailGroup(0, top + 0.05, -bd * 0.44, longHair ? curveL : curveS, longHair ? radL : radS);
      this.tail = tail;
      var tieMat = new THREE.MeshStandardMaterial({ color: 0x173f63, roughness: 0.5 });
      var tieRing = addMesh(tail, new THREE.TorusGeometry(0.072, 0.030, 8, 16), tieMat, 0, 0.02, -0.012);
      tieRing.rotation.x = 0.5;
      if (opts.hairBow) {
        var hbMat = new THREE.MeshStandardMaterial({ color: opts.accColor || 0x2a8fe0, roughness: 0.38, emissive: 0x0c3d7c, emissiveIntensity: 0.35 });
        var hb = new THREE.Group(); hb.position.set(0, 0.075, 0.02); hb.scale.setScalar(1.45); tail.add(hb);
        var wL = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.27, 4), hbMat); wL.rotation.z = Math.PI / 2; wL.position.x = 0.135; wL.scale.z = 0.5; hb.add(wL);
        var wR = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.27, 4), hbMat); wR.rotation.z = -Math.PI / 2; wR.position.x = -0.135; wR.scale.z = 0.5; hb.add(wR);
        var hk = new THREE.Mesh(roundedBox(0.085, 0.085, 0.075, 0.022, 2), hbMat); hb.add(hk);
        this.hairBow = hb;
      }
    } else if (hairStyle === 'braid') {
      // 玲阅等双马尾：顶发 + 两侧包脸鬓发（头发包住左右两边）+ 左右两束下垂的双马尾
      hairDome(0.16, 0.05, 0.95, 0.96);
      hairFringe(hMatHi, top + 0.01, bd / 2 + 0.032, bw * 0.76, 0.105, 0.10, 0.048);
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
      hairDome(0.24, 0.10);
      hairFringe(hMat, top + 0.02, bd / 2 + 0.04, bw * 0.8, 0.12, 0.12);
      // 妈妈：蓬松卷发——额前、头顶、两鬓、后脑一圈高低错落的发卷
      // R63：前排发卷整体上抬收小（此前 y 0.17/z 0.34/r 0.15 的两颗正压在双眼上，
      // 深色发卷+眼窝连成"一大块黑色正方形"，像给脸打了码）
      var curls = [
        [0, 0.24, 0.30, 0.14], [-0.23, 0.26, 0.28, 0.12], [0.23, 0.26, 0.28, 0.12],
        [-0.41, 0.12, 0.25, 0.13], [0.41, 0.12, 0.25, 0.13],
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
      hairDome(0.25, 0.08);
      hairFringe(hMatHi, top + 0.02, bd / 2 + 0.04, bw * 0.66, 0.15, 0.12);
    } else if (hairStyle === 'bun') {
      hairDome(0.25, 0.08);
      hairFringe();
      var bun = addMesh(hairG, new THREE.SphereGeometry(0.16, 12, 9), hMat, 0, top + 0.22, -bd * 0.22);
      bun.scale.y = 0.86;
      addMesh(hairG, new THREE.TorusGeometry(0.105, 0.026, 6, 14), hMatLo, 0, top + 0.155, -bd * 0.20);
    } else if (hairStyle === 'sidepart') {
      hairDome(0.25, 0.08);
      addHR(hairG, roundedBox(bw * 0.62, 0.14, 0.13, 0.05, 2), hMatHi, -bw * 0.13, top + 0.01, bd / 2 + 0.042, 0, 0, 0.14);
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
      face.add(bow); this.bow = bow;
    } else if (acc === 'hairpin') {
      var pinMat = new THREE.MeshStandardMaterial({ color: opts.accColor || 0xffd23f, roughness: 0.4, emissive: 0x403000, emissiveIntensity: 0.5 });
      var pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.105), pinMat);
      pin.position.set(-bw * 0.30, top + 0.115, bd * 0.50 + 0.02); pin.scale.set(1.35, 0.85, 0.55); pin.rotation.z = 0.2; face.add(pin);
      var pinBar = new THREE.Mesh(roundedBox(0.17, 0.045, 0.045, 0.02, 2), pinMat);
      pinBar.position.set(-bw * 0.34, top + 0.055, bd * 0.50 + 0.02); pinBar.rotation.z = -0.35; face.add(pinBar);
    } else if (acc === 'cap') {
      var capMat = new THREE.MeshStandardMaterial({ color: opts.accColor || 0x2c4f7a, roughness: 0.72 });
      var cap = new THREE.Mesh(roundedBox(bw * 1.04, 0.17, bd * 1.06, 0.07, 2), capMat); cap.position.y = top - 0.02; face.add(cap);
      var brim = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.92, 0.045, 0.24), capMat); brim.position.set(0, top - 0.05, bd / 2 + 0.1); face.add(brim);
    } else if (acc === 'bun') {
      var bun2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 9), hMat); bun2.position.set(0, top + 0.04, -bd * 0.18); bun2.scale.y = 0.78; bun2.castShadow = true; face.add(bun2);
    } else if (acc === 'headband') {
      var hb = new THREE.Mesh(roundedBox(bw * 1.02, 0.11, bd * 1.02, 0.045, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })); hb.position.y = top - 0.12; face.add(hb);
    } else if (acc === 'ribbon') {
      var rb = new THREE.Mesh(roundedBox(bw * 1.03, 0.14, bd * 1.03, 0.05, 2), new THREE.MeshStandardMaterial({ color: opts.accColor || 0x8a6ad0, roughness: 0.6 })); rb.position.y = top - 0.1; face.add(rb);
    }
    // —— 眼镜独立于头发：可叠加在卷发/马尾/寸头上 ——
    if (wantGlasses) {
      var gG = new THREE.Group(); face.add(gG); this.glasses = gG;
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
    this._walkAmt = 0; this._step = Math.random() * 6;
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
    var swim = !!st.swim;
    this.moveAmt = XF.util.damp(this.moveAmt, sp > 0.3 ? 1 : 0, 8, dt);
    var mv = this.moveAmt, pose = this.pose || 'idle';
    var bw = this._bw || BODY_W;
    // —— 步态节奏：步频 8~10 rad/s；静止时相位自然衰减，不再继续走 ——
    this._step += dt * (8 + mv * 2);
    var ph = this._step;
    // 贴地小幅呼吸起伏（不再上下悬浮）
    var bob = Math.sin(t * (2.2 + mv * 5)) * (0.012 + mv * 0.014);
    // 走路时的上下颠 + 左右轻晃，幅度随 mv 变化
    var gaitBob = Math.abs(Math.sin(ph)) * 0.022 * mv;
    var gaitSway = Math.sin(ph) * 0.026 * mv;
    var py = baseY + bob + gaitBob, rx = 0.02 + mv * 0.16, rz = Math.sin(t * 2.2 + mv * 4) * 0.018 * (1 - mv) + Math.sin(t * 11) * 0.05 * mv + gaitSway, ry = 0;
    if (pose === 'wave') { py += Math.abs(Math.sin(this.poseT * 4.2)) * 0.06; rz = Math.sin(t * 2.6) * 0.08; }
    else if (pose === 'cheer') { py += Math.abs(Math.sin(this.poseT * 6.0)) * 0.22; rz = Math.sin(this.poseT * 6.0) * 0.06; }
    else if (pose === 'tilt') { rz = 0.24 + Math.sin(t * 1.6) * 0.03; }
    else if (pose === 'cool') { rx = -0.18; ry = Math.sin(t * 0.9) * 0.25; }
    else if (pose === 'shy') { rz = -0.1 + Math.sin(t * 1.8) * 0.03; py -= 0.03; }
    else if (pose === 'spin') { ry = this.poseT * 3.2; py += 0.05 + Math.sin(this.poseT * 5) * 0.04; }
    // R69：骑电驴姿态——身体坐落到坐垫上（抬高到坐垫面）、略前倾、随车压弯侧倾
    // R70：翘头时骑手随车后仰（ridePitch 由 rental/玩家控制器写入），松开回落
    else if (pose === 'ride') {
      var rp = this.ridePitch || 0;
      rx = 0.22 + Math.min(0.10, sp * 0.008) - rp * 0.85;
      rz = this.rideLean || 0;
      py = baseY + 0.62 + Math.sin(t * 13) * 0.006 * Math.min(1, sp / 6) + rp * 0.10;
      ry = 0;
    }
    // R75：躺床姿态——正面朝上平躺（头朝 -z 枕头一侧），被子里安静呼吸
    else if (pose === 'lie') {
      rx = -Math.PI / 2; rz = 0; ry = 0;
      py = baseY + Math.sin(t * 1.3) * 0.004;
    }
    // R66：游泳姿态——身体放平趴在水面，随水波轻微起伏
    if (swim) {
      rx = -1.16;
      rz = 0;
      py = baseY - 0.02 + Math.sin(t * 3.1) * 0.014;
    }
    // 呼吸：静止时胸口约 1.5%~2.5% 的细微缩放（跳跃挤压阶段由 hop 覆盖）
    var breath = 1 + Math.sin(t * (Math.PI * 2 / 3.5)) * 0.02 * (1 - mv);
    // 待机左右看：body.rotation.y 极小角度；spin/cool 已有自身朝向，不被覆盖
    var idleRy = pose === 'lie' ? 0 : Math.sin(t * 0.7) * 0.06 * (1 - mv);
    this.body.position.y = py;
    this.body.position.z = XF.util.damp(this.body.position.z || 0, pose === 'ride' ? -0.22 : 0, 8, dt);
    // 前倾 / 倾斜
    this.body.rotation.x = XF.util.damp(this.body.rotation.x, rx, 8, dt);
    this.body.rotation.z = XF.util.damp(this.body.rotation.z, rz, 10, dt);
    if (this.root && pose === 'spin') this.root.rotation.y = ry; // 其余情况朝向由玩家/NPC 控制器决定，不再被动画重置成 0
    if (pose !== 'spin' && pose !== 'cool') this.body.rotation.y = XF.util.damp(this.body.rotation.y, idleRy, 6, dt);
    // 高马尾随走动/转身轻摆
    if (this.tail) {
      this.tail.rotation.x = XF.util.damp(this.tail.rotation.x, Math.sin(t * 1.9) * 0.045 + mv * 0.14, 6, dt);
      this.tail.rotation.z = XF.util.damp(this.tail.rotation.z, Math.sin(t * 1.45 + 0.6) * 0.03 - rz * 0.55, 6, dt);
    }
    // 手：平常完全收在身体最内部；只有拍照摆动作（wave/cheer/cool）或手里拿东西才从体内滑出
    var ho = XF.util.damp(this.handsAmt || 0, this.handsOut ? 1 : 0, 12, dt);
    this.handsAmt = ho;
    // 走路摆臂：仅空闲姿态、未持物/未摆 pose 时，手臂从身体两侧平滑伸出，停下平滑收回
    var walkTarget = (!this.handsOut && pose === 'idle') ? mv : 0;
    var wa = XF.util.damp(this._walkAmt || 0, walkTarget, 10, dt);
    this._walkAmt = wa;
    var sw = Math.sin(t * (9 + mv * 2)) * (0.05 + mv * 0.16);
    var outLX = -bw / 2 - 0.15 - mv * 0.04, outRX = bw / 2 + 0.15 + mv * 0.04;
    var swL = -0.03 + sw + Math.sin(t * 3.1) * 0.03, swR = -0.03 - sw + Math.sin(t * 3.3 + 1) * 0.03;
    var hLy = swL, hRy = swR, hRz = 0;
    // 手里拿东西（提桶/抄网/鱼竿）：手臂抬到身侧握持高度，工具把手正好落在手里
    if (this.handsOut) { hLy += 0.43; hRy += 0.43; outLX = -bw / 2 - 0.10; outRX = bw / 2 + 0.10; }
    if (pose === 'wave') { hRy = 0.24 + Math.sin(t * 12) * 0.08; hRz = -0.25; outRX = bw / 2 + 0.12; }
    else if (pose === 'cheer') { hLy = 0.28; hRy = 0.28; outLX = -bw / 2 - 0.12; outRX = bw / 2 + 0.12; }
    else if (pose === 'cool') { outRX = bw / 2 + 0.1; hRy = 0.12; }
    // R101：手臂回归「走路摆动、停下收回」——
    //   用户：「小芳的手会一直在这里晃，不缩回去」——R98 把手臂改成常驻悬空，结果站着也一直在晃。
    //   现在：走动时手臂从身体两侧探出（保留 0.14m 悬空缝，不贴身子），停下时按 wa→0 平滑收回身侧内部。
    var wAmp = 0.10 + mv * 0.14;
    var wLZ = Math.sin(ph) * wAmp, wRZ = -Math.sin(ph) * wAmp;
    var HAND_GAP = 0.14;                       // 手臂与身体侧面的悬空缝（m）
    var wLX = -bw / 2 - HAND_GAP, wRX = bw / 2 + HAND_GAP;
    var wLy = 0.06 + Math.abs(Math.sin(ph)) * 0.015, wRy = 0.06 + Math.abs(Math.sin(ph)) * 0.015;
    var reveal = swim ? 1 : 1;
    var useWalk = !swim && wa > ho;
    this.handL.visible = reveal > 0.02; this.handR.visible = reveal > 0.02;
    if (useWalk) {
      // 悬空位 × 走路混入系数 wa：停下时 wa→0 自动收回身侧，不再一直悬着晃
      var kx = Math.max(0, Math.min(1, wa));
      var ix = -bw / 2 + 0.02, ix2 = bw / 2 - 0.02;      // 收回后的位置（贴身体里侧）
      this.handL.position.set(ix + (wLX - ix) * kx, wLy * kx, wLZ * kx);
      this.handR.position.set(ix2 + (wRX - ix2) * kx, wRy * kx, wRZ * kx);
      this.handL.rotation.set(Math.sin(ph) * 0.18 * kx, 0, 0.10 * kx);
      this.handR.rotation.set(-Math.sin(ph) * 0.18 * kx, 0, -0.10 * kx);
    } else if (swim) {
      // 自由泳划水：左右手反相前后抡
      var s1 = Math.sin(t * 5.0), s2 = Math.sin(t * 5.0 + Math.PI);
      this.handL.position.set(-bw / 2 - 0.05, 0.16 + s1 * 0.08, 0.26 + s1 * 0.24);
      this.handR.position.set(bw / 2 + 0.05, 0.16 + s2 * 0.08, 0.26 + s2 * 0.24);
      this.handL.rotation.set(0.5 + s1 * 0.5, 0, 0);
      this.handR.rotation.set(0.5 + s2 * 0.5, 0, 0);
    } else if (pose === 'idle' && !this.handsOut) {
      // R101：站立待机——手臂收回身侧（用户：「手会一直在这晃，不缩回去」）。
      // 只有在走路（useWalk 分支）或举手/拿东西时才露出；这里把手藏回身体最内部。
      this.handL.position.set(-bw / 2 + 0.02, -0.06, 0);
      this.handR.position.set(bw / 2 - 0.02, -0.06, 0);
      this.handL.rotation.set(0, 0, 0);
      this.handR.rotation.set(0, 0, 0);
    } else {
      this.handL.position.set(-0.02 + (outLX + 0.02) * ho, hLy * ho, (0.08 + Math.cos(t * 2.7) * 0.04) * ho);
      this.handR.position.set(0.02 + (outRX - 0.02) * ho, hRy * ho, (0.08 + Math.cos(t * 2.9 + 1) * 0.04) * ho);
      this.handL.rotation.set(Math.sin(t * 2.1) * 0.25, 0, Math.sin(t * 3.4) * 0.2);
      this.handR.rotation.set(Math.cos(t * 2.3) * 0.25, 0, hRz || Math.cos(t * 3.1) * 0.2);
    }
    // R9 坐姿操作电脑：双手伸到身前桌面，键盘敲击左/右手抖动 + 右手随鼠标移动/点击
    if (this.armL) { this.armL.visible = false; this.armR.visible = false; }
    var isSitPose = pose === 'sit' || pose === 'sit_chair' || pose === 'sitGround';
    if (!isSitPose) { this.handL.scale.setScalar(1); this.handR.scale.setScalar(1); }
    if (isSitPose) {
      // 电脑桌坐姿：actor 上存在 deskType/mouseX/mouseDown 任一字段（OS 桌面模式），行为原样保留
      var isDesk = this.deskType !== undefined || this.mouseX !== undefined || this.mouseDown !== undefined;
      if (isDesk) {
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
      } else {
        // 通用坐姿（坐床/椅子/地上，无电脑桌）：身体下沉约 0.20、微后仰，双手自然垂放在身侧腿上；腿部无几何故不做
        this.body.position.y = baseY - 0.20 + Math.sin(t * 1.9) * 0.005;
        this.body.rotation.x = XF.util.damp(this.body.rotation.x, -0.06 + Math.sin(t * 1.55) * 0.01, 6, dt);
        this.body.rotation.z = XF.util.damp(this.body.rotation.z, Math.sin(t * 1.25) * 0.012, 6, dt);
        this.body.rotation.y = XF.util.damp(this.body.rotation.y, 0, 8, dt);
        this.handL.scale.setScalar(1); this.handR.scale.setScalar(1);
        this.handL.position.set(-bw / 2 + 0.06, -0.18, 0.06);
        this.handR.position.set(bw / 2 - 0.06, -0.18, 0.06);
        this.handL.rotation.set(0.1, 0, 0.12);
        this.handR.rotation.set(0.1, 0, -0.12);
        this.handL.visible = true; this.handR.visible = true;
      }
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
    // R101：「坐完车之后是个白眼」——眼睛若被缩放/旋转算成 0 或 NaN（换乘/上下车那几帧），
    // 黑色胶囊会被压扁到看不见，只剩白色高光 = 白眼。兜底：eyeY 非法就复位成 1。
    if (!(eyeY > 0.02) || !isFinite(eyeY)) eyeY = 1;
    this.eyes[0].scale.y = eyeY; this.eyes[1].scale.y = eyeY;
    if (this.eyes) { for (var eI = 0; eI < 2; eI++) { var ech = this.eyes[eI]; if (ech && (!isFinite(ech.scale.x) || ech.scale.x < 0.01)) ech.scale.x = 1; } }
    // R31：高光点跟着眼睛一起眨/一起转/一起缩放
    if (this._glints) { for (var gi = 0; gi < this._glints.length; gi++) { this._glints[gi].scale.y = eyeY; this._glints[gi].rotation.z = this.eyes[gi].rotation.z; this._glints[gi].visible = eyeY > 0.42; } }
    // 起跳挤压
    if (this.hopT > 0) {
      this.hopT -= dt;
      var k = Math.max(0, this.hopT / 0.42);
      var yy = Math.sin(k * Math.PI) * 0.34;
      this.body.position.y += yy;
      var sq = 1 + Math.sin(k * Math.PI * 2) * 0.08;
      this.body.scale.set(2 - sq, sq, 2 - sq);
    } else { this.body.scale.set(breath, breath, breath); }
    // 影子随高度缩小、变淡
    var alt = Math.max(0, this.body.position.y - baseY);
    var sc = 1 - Math.min(0.45, alt * 0.9);
    this.shadow.scale.set(sc, sc, 1);
    this.shadow.material.opacity = 0.55 * (1 - Math.min(0.7, alt * 1.6));
  };
  XF.actors.FangActor = FangActor;

  // ---------- 廿七：体素风橘色虎斑三脚猫（方块猫，参考体素橘猫：橘底+深橘条纹+白围兜白爪+粉耳粉鼻） ----------
  function CatActor(opts) {
    opts = opts || {};
    var self = this; this.kind = 'cat'; this.name = opts.name || '廿七';
    var g = new THREE.Group(); this.group = g;
    var s = opts.scale || 1.0; var root = new THREE.Group(); root.scale.setScalar(s); g.add(root); this.root = root;
    var M_or = new THREE.MeshStandardMaterial({ color: 0xf0933f, roughness: 0.82 });
    var M_lt = new THREE.MeshStandardMaterial({ color: 0xf8ab5c, roughness: 0.82 });
    var M_dk = new THREE.MeshStandardMaterial({ color: 0xc9661f, roughness: 0.86 });
    var M_wh = new THREE.MeshStandardMaterial({ color: 0xfbf5e8, roughness: 0.86 });
    var M_pk = new THREE.MeshStandardMaterial({ color: 0xf5a3ad, roughness: 0.8 });
    var M_ey = new THREE.MeshBasicMaterial({ color: 0x2a1e17 });
    var M_hl = new THREE.MeshBasicMaterial({ color: 0xffffff });
    function bx(parent, w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }
    this._mats = [M_or, M_lt, M_dk, M_wh, M_pk, M_ey, M_hl];

    // ===== 躯干（长方体，橘色 + 白肚皮 + 白围兜胸毛 + 4 道深橘虎斑绕身条纹）=====
    var body = new THREE.Group(); body.position.set(0, 0.47, -0.02); root.add(body); this.body = body;
    bx(body, 0.36, 0.32, 0.62, 0, 0, 0, M_or);                       // 躯干本体
    bx(body, 0.30, 0.05, 0.56, 0, 0.168, 0, M_lt);                  // 背脊浅橘高光
    bx(body, 0.34, 0.07, 0.585, 0, -0.135, 0.005, M_wh);            // 白肚皮
    bx(body, 0.235, 0.25, 0.06, 0, -0.025, 0.305, M_wh);            // 白围兜（胸口毛）
    [-0.205, -0.085, 0.035, 0.155].forEach(function (z) {           // 虎斑条纹：绕背/两侧一圈
      bx(body, 0.372, 0.235, 0.05, 0, 0.045, z, M_dk);
      bx(body, 0.05, 0.02, 0.045, 0, 0.175, z, M_dk);
    });

    // ===== 头（大方块 + 白嘴套 + 粉鼻 + 眼睛带高光 + 额纹 + 腮纹 + 粉内耳）=====
    var head = new THREE.Group(); head.position.set(0, 0.80, 0.30); root.add(head); this.head = head;
    this._headBaseY = 0.80;
    bx(head, 0.40, 0.34, 0.34, 0, 0, 0, M_or);                      // 头本体
    bx(head, 0.37, 0.035, 0.31, 0, 0.174, 0, M_lt);                 // 头顶浅橘
    // 额纹三条
    bx(head, 0.05, 0.022, 0.13, 0, 0.176, 0.02, M_dk);
    bx(head, 0.05, 0.022, 0.10, -0.095, 0.176, 0.03, M_dk);
    bx(head, 0.05, 0.022, 0.10, 0.095, 0.176, 0.03, M_dk);
    // 腮纹（两侧各两道）
    [-1, 1].forEach(function (sx) {
      bx(head, 0.022, 0.04, 0.13, sx * 0.204, 0.045, -0.01, M_dk);
      bx(head, 0.022, 0.04, 0.11, sx * 0.204, -0.035, -0.02, M_dk);
    });
    // 白嘴套（下脸）+ 粉鼻 + 小嘴
    bx(head, 0.21, 0.115, 0.055, 0, -0.062, 0.178, M_wh);
    bx(head, 0.065, 0.042, 0.03, 0, -0.022, 0.222, M_pk);
    bx(head, 0.055, 0.032, 0.022, 0, -0.078, 0.212, M_pk);
    // 眼睛（大而圆润的方眼 + 白色高光点；blink 时压扁 scale.y）
    var eyeL = new THREE.Group(), eyeR = new THREE.Group();
    eyeL.position.set(-0.098, 0.052, 0.176); eyeR.position.set(0.098, 0.052, 0.176);
    bx(eyeL, 0.072, 0.096, 0.03, 0, 0, 0, M_ey); bx(eyeL, 0.026, 0.03, 0.016, -0.014, 0.022, 0.014, M_hl);
    bx(eyeR, 0.072, 0.096, 0.03, 0, 0, 0, M_ey); bx(eyeR, 0.026, 0.03, 0.016, -0.014, 0.022, 0.014, M_hl);
    head.add(eyeL); head.add(eyeR);
    this.eyes = [eyeL, eyeR];
    // 耳朵：方块四棱锥 + 粉色内耳
    [-1, 1].forEach(function (sx) {
      var ear = new THREE.Group(); ear.position.set(sx * 0.135, 0.205, -0.02); ear.rotation.z = -sx * 0.10;
      var eo = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 4), M_or); eo.rotation.y = Math.PI / 4; eo.castShadow = true; ear.add(eo);
      var ei = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.09, 4), M_pk); ei.rotation.y = Math.PI / 4; ei.position.set(0, -0.012, 0.028); ear.add(ei);
      head.add(ear);
    });

    // ===== 腿：方块腿 + 白爪套（三脚猫：少的是左前腿）=====
    function leg(x, z, stub) {
      var h = stub ? 0.09 : 0.27;
      bx(root, 0.11, h, 0.115, x, 0.045 + h / 2, z, M_or);
      bx(root, 0.122, 0.085, 0.132, x, 0.045, z + 0.006, M_wh);      // 白爪
    }
    leg(0.115, 0.205);            // 右前
    leg(0.115, -0.235, true);     // 右后：只剩一小截（廿七是右后腿断了的三脚猫）
    leg(-0.115, -0.235);          // 左后
    leg(-0.115, 0.205);           // 左前

    // ===== 尾巴：体素环节柱，交替橘/深橘，向上翘起再回勾 =====
    var tail = new THREE.Group(); tail.position.set(0, 0.50, -0.33); root.add(tail); this.tail = tail;
    var tp = [[0, 0.02, -0.035], [0, 0.105, -0.065], [0, 0.195, -0.08], [0, 0.285, -0.075], [0, 0.365, -0.05], [0, 0.435, -0.012], [0, 0.49, 0.03]];
    tp.forEach(function (p, i) {
      var sz = 0.085 - Math.min(0.02, i * 0.002);
      bx(tail, sz, 0.088, sz, p[0], p[1], p[2], i % 2 ? M_dk : M_or);
    });
    bx(tail, 0.075, 0.07, 0.075, 0, 0.525, 0.07, M_lt);             // 尾尖小勾

    var sh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.05), new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, opacity: 0.5, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(0.02, 0.014, 0.02); root.add(sh);
    this.shadow = sh;
    this.t = Math.random() * 8; this.purrT = 0; this.talkT = 0; this.moveAmt = 0;
  }
  CatActor.prototype.say = function () { this.talkT = 0.7; };
  CatActor.prototype.purr = function () { this.purrT = 1.2; };
  CatActor.prototype.update = function (dt, st) {
    st = st || {}; this.t += dt; var t = this.t;
    var sp = st.speed || 0;
    this.moveAmt = XF.util.damp(this.moveAmt, sp > 0.2 ? 1 : 0, 8, dt);
    var mv = this.moveAmt;
    // 呼吸
    var br = Math.sin(t * 2.4) * 0.016;
    this.body.scale.set(1 + br * 0.4, 1 + br, 1);
    // 走路时躯干小跳
    this.body.position.y = 0.47 + Math.abs(Math.sin(t * 10)) * 0.022 * mv;
    // 尾巴摇：向上翘的尾柱左右摆 + 前后轻甩
    this.tail.rotation.z = Math.sin(t * (2.2 + mv * 5)) * (0.22 + mv * 0.12) + (this.purrT > 0 ? Math.sin(t * 34) * 0.12 : 0);
    this.tail.rotation.x = 0.12 + Math.sin(t * (1.7 + mv * 4)) * 0.10;
    // 头看来看去 + 走路点头
    this.head.rotation.y = Math.sin(t * 0.9) * 0.32 * (1 - mv);
    this.head.rotation.x = Math.sin(t * 1.3) * 0.035 * (1 - mv);
    this.head.position.y = this._headBaseY + (mv > 0.2 ? Math.abs(Math.sin(t * 10)) * 0.022 : 0);
    // 眨眼 / 舒服眯眼 / 说话
    var ey = 1;
    if (this.purrT > 0) { this.purrT -= dt; ey = 0.30 + Math.sin(t * 20) * 0.05; }
    if (this.talkT > 0) { this.talkT -= dt; this.head.scale.setScalar(1 + Math.sin(t * 22) * 0.035); } else this.head.scale.setScalar(1);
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
    opt.darkBody = !!prof.darkBody;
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
    // R101：警员 / 消防员穿制服（用户：「这群警察的建模你觉得对？」）。
    // npc_life 的角色表在运行时才知道谁是警察，这里按 passer 编号匹配 ROLE 表（编号固定）。
    try {
      var NL = XF.npcLife;
      if (NL && NL.ROLE && NL.ROLE[id.replace('passer', '')]) {
        var rl0 = NL.ROLE[id.replace('passer', '')].role;
        if (rl0 === 'police') { opt.outfit = 0x1e3a5f; opt.outfitStyle = 'police'; }
        else if (rl0 === 'fire') { opt.outfit = 0xc9691f; opt.outfitStyle = 'fire'; }
      }
    } catch (eRl) { }
    return new FangActor(opt);
  };
})();

