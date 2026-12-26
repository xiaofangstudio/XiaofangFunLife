/* 小方趣生活 · 猫系统（CATSYS）
 * 两只猫：廿七（小方家 · 橘色虎斑 · 右后腿断了的三脚猫）、小老虎（方方家 · 灰狸花虎斑 · 四腿齐全）
 *  - 体素风可爱猫模型（同一套代码按配色/腿数切换），自带走路/小跑/坐/趴/睡/被抱/上厕所/玩耍/喵叫 动画
 *  - NPC 行为：家里乱逛（客厅/后院/二楼偶发）、固定时间上厕所、被抱（跟手走/跑）、背包、学校课桌、
 *    遛猫（牵引跟随+牵引绳）、带出门在外面来回晃、沙滩梅花爪印、跟着上空铁并在车厢里
 *  - 交互：E 键互动面板（抱/放/摸/喂猫粮/逗猫棒/铲猫砂/进背包/塞课桌/遛猫/回窝/状态），H 键总面板，
 *    背包里可看猫状态并放出，手机「喵星」App、HUD 小宠物条
 *  - 小老虎只跟方方熟：小方要先靠猫粮/逗猫棒把好感刷到 60（切到方方则直接可以抱）
 *  - 对外钩子：XF.catSystem.spots（猫窝/猫砂盆/猫碗/活动点，可覆盖），XF.catSystem.cats（运行时查询）
 *    URL 调试：?catscene=front|side|back|q|sit|sleep|walk|menu|panel|beach|bag|desk|train|tiger
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.actors = XF.actors || {};
  var U = XF.util || {};
  var damp = U.damp || function (a, b, l, dt) { return a + (b - a) * (1 - Math.exp(-l * dt)); };
  var clamp = U.clamp || function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  function lerpAng(a, b, t) { var d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // =====================================================================
  // 一、体素风可爱猫模型（覆盖 XF.actors.CatActor）
  // =====================================================================
  var PAL = {
    orange: { base: 0xf3a24a, light: 0xffc27c, dark: 0xc95d1c, white: 0xfff8ec, pink: 0xffa8b6, eye: 0x261912, band: 0xd6eefb, bandStripe: 0x86c6e8, blush: 0xff9aa4 },
    grey:   { base: 0x9ea8b3, light: 0xc9d0d8, dark: 0x4b5560, white: 0xf7f5ee, pink: 0xf3a5b0, eye: 0x211b16, band: 0xe9eef3, bandStripe: 0xa9b8c6, blush: 0xf59caa }
  };
  var POSES = {
    stand:   { torsoY: 0.40, torsRX: 0.00, headY: 0.17,  headRX: 0.00, headRZ: 0.00, frontLeg: 0.00, backLeg: 0.00, frontSY: 1.00, backSY: 1.00, tailLift: 0.78, tailCurl: 0.20, eye: 1.00, tailSway: 1.0 },
    sit:     { torsoY: 0.27, torsRX: -0.26, headY: 0.165, headRX: 0.22, headRZ: 0.00, frontLeg: 0.00, backLeg: 0.70, frontSY: 1.00, backSY: 0.48, tailLift: 0.30, tailCurl: 0.52, eye: 1.00, tailSway: 0.8 },
    lie:     { torsoY: 0.205, torsRX: 0.00, headY: 0.16,  headRX: -0.05, headRZ: 0.00, frontLeg: -1.30, backLeg: 1.15, frontSY: 0.82, backSY: 0.40, tailLift: 0.22, tailCurl: 0.58, eye: 1.00, tailSway: 0.4 },
    sleep:   { torsoY: 0.185, torsRX: 0.00, headY: 0.125, headRX: 0.14, headRZ: 0.32, frontLeg: -1.30, backLeg: 1.15, frontSY: 0.82, backSY: 0.40, tailLift: 0.18, tailCurl: 0.66, eye: 0.10, tailSway: 0.12 },
    carried: { torsoY: 0.40, torsRX: 0.06, headY: 0.17,  headRX: -0.05, headRZ: 0.00, frontLeg: 0.52, backLeg: 0.30, frontSY: 1.00, backSY: 1.00, tailLift: 0.62, tailCurl: 0.36, eye: 0.36, tailSway: 1.1 },
    toilet:  { torsoY: 0.21, torsRX: -0.24, headY: 0.165, headRX: 0.15, headRZ: 0.00, frontLeg: 0.00, backLeg: 0.72, frontSY: 1.00, backSY: 0.40, tailLift: 1.30, tailCurl: 0.02, eye: 0.80, tailSway: 0.35 },
    play:    { torsoY: 0.35, torsRX: -0.22, headY: 0.17,  headRX: 0.20, headRZ: 0.12, frontLeg: -0.55, backLeg: 0.55, frontSY: 1.00, backSY: 0.88, tailLift: 1.10, tailCurl: 0.18, eye: 0.50, tailSway: 1.6 }
  };
  var _catShadowTex = null;
  function catShadowTex() {
    if (_catShadowTex) return _catShadowTex;
    var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d');
    var gr = x.createRadialGradient(32, 32, 1, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.26)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    _catShadowTex = new THREE.CanvasTexture(c); return _catShadowTex;
  }

  function CatActor(opts) {
    opts = opts || {};
    this.kind = 'cat';
    this.name = opts.name || '廿七';
    this.variant = opts.variant === 'grey' ? 'grey' : 'orange';
    this.isTiger = this.variant === 'grey';
    this.threeLeg = opts.threeLeg !== undefined ? !!opts.threeLeg : !this.isTiger;
    var C = this.isTiger ? PAL.grey : PAL.orange;
    var self = this;
    var g = new THREE.Group(); this.group = g; g.name = 'cat_' + this.variant;
    var s = opts.scale || 1.0; var root = new THREE.Group(); root.scale.setScalar(s); g.add(root); this.root = root;

    function stdm(c, r, extra) { var o = { color: c, roughness: r === undefined ? 0.86 : r, metalness: 0 }; if (extra) for (var k in extra) o[k] = extra[k]; return new THREE.MeshStandardMaterial(o); }
    var M = {
      base: stdm(C.base), light: stdm(C.light), dark: stdm(C.dark), white: stdm(C.white, 0.9),
      pink: stdm(C.pink, 0.75), band: stdm(C.band, 0.7), bandStripe: stdm(C.bandStripe, 0.7),
      eye: new THREE.MeshBasicMaterial({ color: C.eye }), hl: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      mouth: new THREE.MeshBasicMaterial({ color: 0x9a6656 }),
      blush: new THREE.MeshStandardMaterial({ color: C.blush, roughness: 0.9, transparent: true, opacity: 0.55, depthWrite: false })
    };
    this._mats = [M.base, M.light, M.dark, M.white, M.pink, M.band, M.bandStripe, M.eye, M.hl, M.mouth, M.blush];
    // 注意：fang.js 的 roundedBox 会把轮廓向外扩 bevelSize(=min(0.05, d*0.22))，这里先扣掉，保证成品尺寸就是 w×h×d
    function rb(w, h, d, r) {
      if (XF.actors.roundedBox && typeof XF.actors.roundedBox === 'function') {
        try {
          var b = Math.min(0.05, d * 0.22), ww = w - b * 2, hh = h - b * 2;
          // 倒角大于轮廓短边一半时 ExtrudeGeometry 会出 NaN 顶点 → 小件直接退回普通方块
          if (ww > 0.02 && hh > 0.02 && b < Math.min(ww, hh) * 0.45) {
            var g = XF.actors.roundedBox(ww, hh, d, Math.min(r === undefined ? 0.03 : r, ww / 2 - 0.001, hh / 2 - 0.001), 1);
            var pa = g.attributes && g.attributes.position && g.attributes.position.array;
            if (pa) { for (var i = 0; i < pa.length; i += 5) { if (pa[i] !== pa[i]) { try { g.dispose(); } catch (e2) { } return new THREE.BoxGeometry(w, h, d); } } }
            return g;
          }
        } catch (e) { }
      }
      return new THREE.BoxGeometry(w, h, d);
    }
    function bx(parent, geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; parent.add(m); return m; }
    function box(parent, w, h, d, mat, x, y, z) { return bx(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z); }

    // ---------- 躯干（原点在躯干中心：y=0.40） ----------
    var torso = new THREE.Group(); torso.position.set(0, 0.40, -0.02); root.add(torso); this.torso = torso;
    bx(torso, rb(0.30, 0.28, 0.46, 0.055), M.base, 0, 0, 0);
    box(torso, 0.23, 0.028, 0.34, M.light, 0, 0.136, -0.01);                        // 背脊浅色
    box(torso, 0.215, 0.035, 0.33, M.white, 0, -0.136, 0.01);                       // 白肚皮
    bx(torso, rb(0.20, 0.19, 0.035, 0.03), M.white, 0, -0.005, 0.222);              // 白围兜（胸毛）
    bx(torso, rb(0.14, 0.08, 0.03, 0.025), M.white, 0, 0.062, 0.226);
    // 绕身虎斑竖纹（左右对称贴片，不凸出太多）
    [-0.155, -0.065, 0.025, 0.11].forEach(function (z) {
      box(torso, 0.316, 0.20, 0.042, M.dark, 0, 0.045, z);
      box(torso, 0.066, 0.022, 0.042, M.dark, 0, 0.152, z);
    });
    // 臀部小肉垫（后腿收起/坐着时更圆润）
    [-1, 1].forEach(function (sx) { bx(torso, rb(0.10, 0.15, 0.17, 0.04), M.base, sx * 0.105, -0.055, -0.155); });

    // ---------- 头（挂在 torso 上） ----------
    var HY = 0.095;
    var head = new THREE.Group(); head.position.set(0, 0.17, 0.205); torso.add(head); this.head = head;
    this._headBaseY = 0.17;
    bx(head, rb(0.34, 0.28, 0.28, 0.062), M.base, 0, HY, 0.045);
    box(head, 0.27, 0.028, 0.21, M.light, 0, HY + 0.14, 0.03);                      // 头顶浅色
    // 额纹（虎斑 M 纹）
    box(head, 0.046, 0.085, 0.016, M.dark, 0, HY + 0.095, 0.187);
    box(head, 0.036, 0.062, 0.016, M.dark, -0.078, HY + 0.105, 0.187);
    box(head, 0.036, 0.062, 0.016, M.dark, 0.078, HY + 0.105, 0.187);
    box(head, 0.028, 0.042, 0.016, M.dark, -0.136, HY + 0.11, 0.183);
    box(head, 0.028, 0.042, 0.016, M.dark, 0.136, HY + 0.11, 0.183);
    // 腮纹（两侧）
    [-1, 1].forEach(function (sx) {
      box(head, 0.016, 0.036, 0.10, M.dark, sx * 0.170, HY + 0.03, 0.02);
      box(head, 0.016, 0.030, 0.085, M.dark, sx * 0.170, HY - 0.042, 0.0);
    });
    // 白嘴套 + 粉鼻 + 小嘴 + 腮红
    bx(head, rb(0.175, 0.096, 0.04, 0.042), M.white, 0, HY - 0.08, 0.186);
    bx(head, rb(0.06, 0.066, 0.036, 0.026), M.white, -0.104, HY - 0.072, 0.174);
    bx(head, rb(0.06, 0.066, 0.036, 0.026), M.white, 0.104, HY - 0.072, 0.174);
    bx(head, rb(0.056, 0.036, 0.03, 0.014), M.pink, 0, HY - 0.038, 0.206);
    var mouthG = new THREE.Group(); mouthG.position.set(0, HY - 0.086, 0.206); head.add(mouthG); this.mouthG = mouthG;
    box(mouthG, 0.013, 0.02, 0.012, M.mouth, 0, 0.006, 0);
    // 小猫嘴 ω 形：四个小斜杠拼成两道小弧
    var mw1 = box(mouthG, 0.017, 0.010, 0.012, M.mouth, -0.030, 0.006, 0); mw1.rotation.z = -0.48;
    var mw2 = box(mouthG, 0.017, 0.010, 0.012, M.mouth, -0.014, -0.004, 0); mw2.rotation.z = 0.48;
    var mw3 = box(mouthG, 0.017, 0.010, 0.012, M.mouth, 0.014, -0.004, 0); mw3.rotation.z = -0.48;
    var mw4 = box(mouthG, 0.017, 0.010, 0.012, M.mouth, 0.030, 0.006, 0); mw4.rotation.z = 0.48;
    box(head, 0.038, 0.022, 0.01, M.blush, -0.132, HY - 0.03, 0.185);
    box(head, 0.038, 0.022, 0.01, M.blush, 0.132, HY - 0.03, 0.185);
    // 大眼睛 + 白高光（眨眼/眯眼靠 scale.y）
    var eyes = [];
    [-1, 1].forEach(function (sx) {
      var eg = new THREE.Group(); eg.position.set(sx * 0.093, HY + 0.034, 0.188); head.add(eg);
      bx(eg, rb(0.08, 0.10, 0.03, 0.022), M.eye, 0, 0, 0);
      bx(eg, new THREE.BoxGeometry(0.028, 0.034, 0.014), M.hl, -0.017, 0.022, 0.014);
      bx(eg, new THREE.BoxGeometry(0.014, 0.014, 0.014), M.hl, 0.018, -0.022, 0.014);
      eyes.push(eg);
    });
    this.eyes = eyes;
    // 耳朵（四棱锥 + 粉内耳）
    this.ears = [];
    [-1, 1].forEach(function (sx) {
      var ear = new THREE.Group(); ear.position.set(sx * 0.118, HY + 0.168, 0.02); ear.rotation.z = -sx * 0.15; head.add(ear);
      var eo = new THREE.Mesh(new THREE.ConeGeometry(0.108, 0.20, 4), M.base); eo.rotation.y = Math.PI / 4; eo.castShadow = true; ear.add(eo);
      var ei = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.115, 4), M.pink); ei.rotation.y = Math.PI / 4; ei.position.set(0, -0.022, 0.045); ear.add(ei);
      ear.userData.baseZ = ear.rotation.z; this.ears.push(ear);
    }, this);

    // ---------- 四条腿（挂 root，髋部枢轴 y=0.31） ----------
    // 猫面向 +z：猫的右侧是 -x。廿七缺的是【右后腿】→ BR
    var legs = {}; var legStub = {};
    function mkLeg(key, x, z, stub) {
      var lg = new THREE.Group(); lg.position.set(x, 0.31, z); root.add(lg);
      if (stub) {
        // 右后腿在膝盖处断了：只剩到膝盖的半截腿，断口没有脚、没有爪套
        bx(lg, rb(0.088, 0.135, 0.095, 0.028), M.base, 0, -0.0675, 0);       // 半长腿（0.27 的一半，到膝盖）
        bx(lg, rb(0.072, 0.026, 0.078, 0.016), M.base, 0, -0.129, 0);       // 断口收圆，同色
        legStub[key] = true;
      } else {
        bx(lg, rb(0.088, 0.27, 0.095, 0.028), M.base, 0, -0.135, 0);       // 腿
        box(lg, 0.094, 0.085, 0.10, M.white, 0, -0.232, 0.002);            // 白爪套
        bx(lg, rb(0.10, 0.056, 0.125, 0.024), M.white, 0, -0.282, 0.014);  // 小爪爪
      }
      legs[key] = lg;
    }
    mkLeg('FL', 0.093, 0.155, false);                                   // 左前（+x）
    mkLeg('FR', -0.093, 0.155, false);                                  // 右前
    mkLeg('BL', 0.093, -0.170, false);                                  // 左后
    mkLeg('BR', -0.093, -0.170, this.threeLeg);                         // 右后：廿七只有一截短腿+绷带
    this.legs = legs; this.legStub = legStub;

    // ---------- 尾巴：5 节环节，向上翘起再回勾 ----------
    var tailG = new THREE.Group(); tailG.position.set(0, 0.085, -0.215); torso.add(tailG); this.tail = tailG;
    var tsegs = []; var parent = tailG;
    for (var i = 0; i < 5; i++) {
      var sg = new THREE.Group();
      if (i === 0) sg.position.set(0, 0, 0); else sg.position.set(0, 0, -0.082);
      parent.add(sg);
      var sz = 0.084 - i * 0.007;
      bx(sg, rb(sz, sz, 0.102, 0.024), i % 2 ? M.dark : (i === 4 ? M.light : M.base), 0, 0, -0.05);
      parent = sg; tsegs.push(sg);
    }
    this.tailSegs = tsegs;

    // 贴地软阴影
    var sh = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.0), new THREE.MeshBasicMaterial({ map: catShadowTex(), transparent: true, opacity: 0.5, depthWrite: false }));
    // 影子贴地要够高，沙面带比地形高 0.05~0.07，太低会被沙面吞掉造成悬空感
    sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.075, 0.02); root.add(sh); this.shadow = sh;

    // 运行时状态
    this.pose = 'stand'; this.t = Math.random() * 10; this.talkT = 0; this.purrT = 0; this.happy = false; this.hopT = 0;
    this.moveAmt = 0; this.walkPhase = Math.random() * 6.28; this.blinkT = 1.5 + Math.random() * 3; this.blinkHold = 0;
    this.earT = 1 + Math.random() * 3; this.earTwitch = 0;
    this._cur = { torsoY: 0.40, torsRX: 0, headRY: 0, headRX: 0, headRZ: 0, tailLift: 0.78, tailCurl: 0.20, tailSway: 1.0 };
  }
  CatActor.prototype.setPose = function (p) { if (p) this.pose = p; };
  CatActor.prototype.say = function () { this.talkT = 0.75; };
  CatActor.prototype.purr = function () { this.purrT = 1.6; };
  CatActor.prototype.hop = function () { this.hopT = 0.4; };

  CatActor.prototype.update = function (dt, st) {
    st = st || {};
    if (dt > 0.1) dt = 0.1;
    this.t += dt;
    var mode = st.state || this.pose || 'stand';
    var sp = st.speed || 0;
    this.moveAmt = damp(this.moveAmt, (sp > 0.12 && (mode === 'stand')) ? 1 : 0, 9, dt);
    var mv = this.moveAmt;
    if (sp > 0.12 && mode === 'stand') this.walkPhase += dt * (5.0 + Math.min(8.5, sp * 2.1));
    if (this.talkT > 0) this.talkT -= dt;
    if (this.purrT > 0) this.purrT -= dt;
    if (this.hopT > 0) this.hopT -= dt;

    var P = POSES[mode] || POSES.stand;
    var cur = this._cur;
    var k = 1 - Math.exp(-12 * dt);
    cur.torsoY = lerp(cur.torsoY, P.torsoY, k);
    cur.torsRX = lerp(cur.torsRX, P.torsRX, k);
    cur.headRX = lerp(cur.headRX, P.headRX, k);
    cur.headRZ = lerp(cur.headRZ, P.headRZ, k);
    cur.tailLift = lerp(cur.tailLift, P.tailLift, k * 0.8);
    cur.tailCurl = lerp(cur.tailCurl, P.tailCurl, k * 0.8);
    cur.tailSway = lerp(cur.tailSway, P.tailSway, k * 0.8);
    var breathe = Math.sin(this.t * (mode === 'sleep' ? 1.3 : 2.3)) * (mode === 'sleep' ? 0.014 : 0.009);
    var bob = mv * Math.abs(Math.sin(this.walkPhase)) * 0.022;
    var hopY = this.hopT > 0 ? Math.sin((1 - this.hopT / 0.4) * Math.PI) * 0.16 : 0;
    this.torso.position.y = cur.torsoY + bob + breathe * 0.5 + hopY;
    this.torso.rotation.x = cur.torsRX + mv * Math.sin(this.walkPhase * 2) * 0.02;
    this.torso.scale.y = 1 + breathe;
    this.torso.scale.z = 1;


    // ---------- 头：待机左顾右盼 + 走路点头 ----------
    var lookY = (mv < 0.4 && (mode === 'stand' || mode === 'sit' || mode === 'lie')) ? (Math.sin(this.t * 0.55) * 0.40 + Math.sin(this.t * 0.23 + 1.0) * 0.14) : 0;
    var lookX = (mv < 0.4 && mode !== 'sleep') ? Math.sin(this.t * 0.8 + 0.6) * 0.05 : 0;
    cur.headRY = lerp(cur.headRY, lookY, k);
    this.head.rotation.y = cur.headRY;
    this.head.rotation.x = cur.headRX + lookX + mv * Math.abs(Math.sin(this.walkPhase)) * 0.07 + (this.talkT > 0 ? -0.16 : 0);
    this.head.rotation.z = cur.headRZ + (this.purrT > 0 ? Math.sin(this.t * 2.2) * 0.07 : 0);
    this.head.position.y = this._headBaseY + hopY * 0.4;

    // ---------- 腿：走路步态 / 姿势 ----------
    var gait = null;
    if (mode === 'stand' && mv > 0.06) {
      var A = (0.46 + Math.min(0.24, sp * 0.04)) * mv;
      var s = Math.sin(this.walkPhase);
      if (this.threeLeg) gait = { FL: s * A, FR: -s * A, BL: -s * 0.86 * A, BR: s * 0.32 * A };
      else gait = { FL: s * A, BR: s * 0.92 * A, FR: -s * A, BL: -s * 0.92 * A };
    }
    var lk = 1 - Math.exp(-26 * dt);
    for (var key in this.legs) {
      var lg = this.legs[key], isFront = key.charAt(0) === 'F', stub = !!this.legStub[key];
      var rotT, syT;
      if (gait) { rotT = gait[key]; syT = 1; }
      else if (mode === 'carried') {
        var ph = this.t * 4.2 + (isFront ? 0 : 1.3) + (key.charAt(1) === 'L' ? 0 : 0.6);
        rotT = (isFront ? 0.52 : 0.30) + Math.sin(ph) * (isFront ? 0.22 : 0.18);
        syT = 1;
      } else if (mode === 'play') {
        rotT = (isFront ? P.frontLeg : P.backLeg) + Math.sin(this.t * 16 + (isFront ? 0 : 1.6)) * 0.35;
        syT = isFront ? P.frontSY : P.backSY;
      } else { rotT = isFront ? P.frontLeg : P.backLeg; syT = isFront ? P.frontSY : P.backSY; }
      lg.rotation.x = lerp(lg.rotation.x, rotT, lk);
      if (!stub) lg.scale.y = lerp(lg.scale.y, syT, k * 1.3);
    }

    // ---------- 尾巴 ----------
    var sw = cur.tailSway;
    var lat = Math.sin(this.t * (2.1 + mv * 4.2)) * (0.24 + mv * 0.18) * sw + (this.purrT > 0 ? Math.sin(this.t * 30) * 0.10 : 0);
    this.tail.rotation.z = lat;
    for (var i = 0; i < this.tailSegs.length; i++) {
      var sg2 = this.tailSegs[i];
      // 每节弯曲量递增，尾巴才是一道回勾的弧线；同一角度会让五节排成一根「法棍」
      var base = i === 0 ? cur.tailLift : cur.tailCurl * (0.55 + i * 0.16);
      sg2.rotation.x = base + Math.sin(this.t * (1.9 + mv * 3.6) - i * 0.55) * (0.05 + mv * 0.06) * sw;
    }

    // ---------- 眨眼 / 眯眼 / 喵叫张嘴 / 耳朵抖动 ----------
    this.blinkT -= dt; if (this.blinkHold > 0) this.blinkHold -= dt;
    if (this.blinkT <= 0) { this.blinkHold = 0.13; this.blinkT = 2.0 + Math.random() * 3.6; }
    var eye = P.eye;
    if (this.blinkHold > 0 && mode !== 'sleep') eye = Math.min(eye, 0.12);
    if (this.purrT > 0) eye = Math.min(eye, 0.30 + Math.sin(this.t * 22) * 0.03);
    else if (this.happy && mode === 'carried') eye = Math.min(eye, 0.42);
    for (var e = 0; e < this.eyes.length; e++) {
      this.eyes[e].scale.y = lerp(this.eyes[e].scale.y, Math.max(0.06, eye), 1 - Math.exp(-22 * dt));
      this.eyes[e].scale.x = 1 + (1 - Math.min(1, eye)) * 0.10;
    }
    var open = this.talkT > 0 ? 1 : 0;
    this.mouthG.scale.y = lerp(this.mouthG.scale.y, 1 + open * (1.1 + Math.sin(this.t * 26) * 0.35), 1 - Math.exp(-26 * dt));
    this.mouthG.scale.x = 1;
    this.earT -= dt;
    if (this.earT <= 0) { this.earT = 1.6 + Math.random() * 3.2; this.earTwitch = 0.35; }
    if (this.earTwitch > 0) this.earTwitch -= dt;
    for (var r = 0; r < this.ears.length; r++) {
      var ear = this.ears[r], bz = ear.userData.baseZ;
      ear.rotation.z = bz + (this.earTwitch > 0 ? Math.sin(this.earTwitch * 42) * 0.20 : 0);
      ear.rotation.x = (this.talkT > 0 || this.purrT > 0) ? -0.16 : 0;
    }
    // 阴影：趴下/睡觉时更扁
    var flat = (mode === 'lie' || mode === 'sleep') ? 0.62 : (mode === 'sit' || mode === 'toilet') ? 0.82 : 1;
    this.shadow.scale.x = lerp(this.shadow.scale.x, 1, 0.2); this.shadow.scale.y = lerp(this.shadow.scale.y, flat, 1 - Math.exp(-8 * dt));
  };
  XF.actors.CatActor = CatActor;

  // =====================================================================
  // 二、猫 NPC 行为系统
  // =====================================================================
  var CS = {
    inited: false, scene: null, cats: {}, order: ['cat_q', 'cat_tiger'],
    panelOpen: false, panelCat: null, overview: false,
    debugCam: null, debug: {}, _chipT: 0, _prevRiding: false, _hooked: false, _phoneT: 0,
    spots: {} // 可由 home 建筑模块覆盖：{cat_q:{den:{x,z},bowl:{x,z},litter:{x,z},roam:[...]}, cat_tiger:{...}}
  };
  XF.catSystem = CS;

  function anchors() {
    var H = (XF.world && XF.world.home) || {};
    var hx = (typeof H.hx === 'number') ? H.hx : -560, ffx = (typeof H.ffx === 'number') ? H.ffx : -492, ZC = (typeof H.ZC === 'number') ? H.ZC : 1000;
    return { hx: hx, ffx: ffx, ZC: ZC, backGate: H.backGate || { x: hx + 11, z: ZC + 39.2 }, beachZ: H.beachZ || 1061 };
  }
  function buildSpots() {
    var A = anchors(), hx = A.hx, ffx = A.ffx, Z = A.ZC;
    function p(x, z) { return { x: x, z: z }; }
    var base = function (arr) { return arr.map(function (q) { return { x: q[0], z: q[1] }; }); };
    CS.spots = {
      cat_q: Object.assign({
        home: p(hx + 2, Z + 16),
        den: p(hx + 6.2, Z + 16.6), bowl: p(hx + 7.4, Z + 17.1), litter: p(hx + 6.8, Z + 27.2),
        wall: p(hx + 12, Z + 14),
        pool: { x0: hx - 14.7, x1: hx + 1.6, z0: Z + 12.2, z1: Z + 24.8 },
        yard: { x0: hx - 18, x1: hx + 20, z0: Z + 10.5, z1: Z + 39.6 },
        roam: base([[hx + 8, Z + 16.5], [hx + 11, Z + 20.5], [hx + 6.5, Z + 25.5], [hx + 10.5, Z + 31.5], [hx + 15.5, Z + 34.5], [hx + 6.2, Z + 35.0], [hx + 20.0, Z + 30.0], [hx + 20.5, Z + 20.5], [hx + 16.0, Z + 16.2]]),
        doorIn: p(hx + 10.8, Z + 10.6), doorOut: p(hx + 10.8, Z + 12.2),
        roamIndoor: base([[hx + 6.5, Z + 4.5], [hx + 2.5, Z + 2.2], [hx - 1.5, Z + 1.8], [hx + 4.5, Z - 1.5], [hx + 10.6, Z + 5.6], [hx + 11.2, Z + 2.0]])
      }, (CS.spots && CS.spots.cat_q) || {}),
      cat_tiger: Object.assign({
        home: p(ffx + 2, Z + 26), den: p(ffx + 5.0, Z + 28.6), bowl: p(ffx + 6.4, Z + 29.0), litter: p(ffx + 11.4, Z + 32.6),
        wall: p(ffx, Z - 14), pool: { x0: ffx - 11.8, x1: ffx + 0.6, z0: Z + 14.6, z1: Z + 22.2 }, // 18 号后院的泳池
        yard: { x0: ffx - 20, x1: ffx + 20, z0: Z - 42, z1: Z + 39.6 },
        roam: base([[ffx - 8, Z - 28], [ffx, Z - 33], [ffx + 8, Z - 29], [ffx + 10, Z - 22], [ffx + 3, Z - 17], [ffx - 7, Z - 19], [ffx - 12, Z - 24],
          [ffx + 6, Z + 24.6], [ffx + 6, Z + 31], [ffx + 10.5, Z + 33], [ffx - 9.5, Z + 28.6], [ffx - 11.0, Z + 31.5], [ffx + 9, Z + 19.5]])
      }, (CS.spots && CS.spots.cat_tiger) || {})
    };
  }

  function terrain() { return (XF.world && XF.world.terrain) || null; }
  function groundRef(x, z, refY) {
    var P = XF.player;
    try { if (P && P.supportHeight) return P.supportHeight(x, z, refY === undefined ? 0.25 : refY); } catch (e) { }
    try { if (XF.world && XF.world.city && XF.world.city.groundHeight) return XF.world.city.groundHeight(x, z); } catch (e2) { }
    return 0.14;
  }
  function onSand(x, z) {
    var T = terrain(); if (!T) return false;
    if (XF.world && XF.world.interiors && XF.world.interiors.current) return false;
    var wb = T.westBeach && T.westBeach(x, z), eb = T.eastBeach && T.eastBeach(x, z);
    if (!wb && !eb) return false;
    var h = T.heightAt ? T.heightAt(x, z) : 0;
    return h > -0.62 && h < 2.4;
  }
  function isNight() {
    var C = XF.clock; if (!C) return false;
    var h = C.minutes / 60; return h < 5.8 || h >= 22.2;
  }
  // 当前操控的是谁（兼容双主角系统；没有双主角时默认小方）
  function curHero() {
    var P = XF.player;
    if (P) {
      if (P.heroId === 'fangfang' || P.who === 'fangfang' || P.charId === 'fangfang') return 'fangfang';
      if (P.heroId === 'xiaofang') return 'xiaofang';
      if (P.actor && P.actor.name === '方方') return 'fangfang';
    }
    var d = XF.duo || XF.duoSystem || (XF.world && XF.world.duo) || (XF.ui && XF.ui.duo);
    if (d) {
      var c = d.activeId || d.current || d.cur || d.active || d.activeHero || d.hero;
      if (c === 'fang' || c === 'xiaofang') return 'xiaofang';
      if (c === 'fangfang') return 'fangfang';
      if (c && typeof c === 'object') { var id = c.id || c.key || c.heroId; if (id === 'fangfang' || id === 'xiaofang') return id; var nm = c.name || c.title; if (nm === '方方') return 'fangfang'; }
      try { if (typeof d.currentHero === 'function') { var ch = d.currentHero(); if (ch === 'fangfang' || ch === 'xiaofang') return ch; } } catch (e) { }
      try { if (typeof d.getCurrent === 'function') { var cg = d.getCurrent(); if (cg === 'fangfang' || cg === 'xiaofang') return cg; } } catch (e2) { }
    }
    return 'xiaofang';
  }
  function hud() { return XF.ui && XF.ui.hud; }
  function toast(msg, gold) { var H = hud(); if (H && H.toast) H.toast(msg, gold); }
  function tip(msg, ms) { var H = hud(); if (H && H.tip) H.tip(msg, ms || 3600); }
  function sfx(n) { try { if (XF.audio && XF.audio.ready && XF.audio.sfx) XF.audio.sfx(n); } catch (e) { } }
  function meow(c) {
    if (!c) return;
    if (c.actor) c.actor.say();
    sfx(Math.random() < 0.5 ? 'meow2' : 'meow');
    c.meowCd = 1.2;
  }
  function inYard(c, x, z) {
    var y = c.spots.yard;
    return x > y.x0 && x < y.x1 && z > y.z0 && z < y.z1;
  }
  function inHomeArea(c) { return inYard(c, c.x, c.z) || Math.hypot(c.x - c.spots.home.x, c.z - c.spots.home.z) < 26; }
  function inPool(c, x, z) { var p = c.spots.pool; return !!p && x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1; }
  function isInterior() { return !!(XF.world && XF.world.interiors && XF.world.interiors.current); }

  // ---------- 猫实体记录 ----------
  function addCat(id, name, variant, opts) {
    var rec = XF.actors.npc.get(id);
    if (!rec) return null;
    CS.spots[id] = CS.spots[id] || {};
    var c = {
      id: id, name: name, variant: variant, threeLeg: variant !== 'grey', rec: rec, actor: rec.actor, spots: CS.spots[id],
      x: rec.x, y: rec.y, z: rec.z, ry: rec.ry || 0,
      mode: 'init', pose: 'sit', sub: '', target: null, dir: 0,
      tx: 0, tz: 0, moving: false, speed: 0, moveT: 0, stuckT: 0, idleT: 1 + Math.random() * 2, arriveCb: null,
      mood: variant === 'grey' ? 72 : 84, hunger: variant === 'grey' ? 62 : 76, clean: 86, trust: variant === 'grey' ? 22 : 88,
      toiletAt: -1, toiletDoing: 0, toiletPhase: 0, meowT: 5 + Math.random() * 8, meowCd: 0, petCd: 0,
      stepAcc: 0, stepSide: 1, fpX: rec.x, fpZ: rec.z,
      debug: false, anchorMode: 'home', outAnchor: null, waitT: 0, sleepUntil: 0, playT: 0, carriedHappy: variant !== 'grey',
      trainPrev: 'follow', storyHidden: false, inited: false, _wasHidden: !!rec.hidden,
      path: null, pathIdx: 0, pathAbortT: 0,
      nextToiletMin: nextToiletSlot()
    };
    CS.cats[id] = c;
    return c;
  }
  function nextToiletSlot() {
    var C = XF.clock || { minutes: 480 };
    var slots = [450, 720, 1020, 1320]; // 7:30 / 12:00 / 17:00 / 22:00（游戏时间）
    var m = C.minutes % 1440;
    for (var i = 0; i < slots.length; i++) if (slots[i] > m + 1) return C.minutes + (slots[i] - m);
    return C.minutes + (1440 - m) + slots[0];
  }

  // ---------- 提示文字 ----------
  // 状态要跟着场景走：猫被带到沙滩/康岛/天空王国时，不能再写「趴在院子里打盹」
  function whereText(c) {
    var x = c.x || 0, z = c.z || 0;
    if (c.sub === 'upstairs') return '在二楼';
    if (c.sub === 'indoor') return '在客厅';
    if (x > 7000) return '在康岛';
    if (x > 5000) return '在天空王国';
    if (z > 1180 && x > -900 && x < 500) return '在沙滩';
    if (z > 1050) return '在海边';
    if (x > 300 && z < -400) return '在学院';
    return '在院子里';
  }
  CS.statusText = function (c) {
    if (!c) return '';
    switch (c.mode) {
      case 'wander': return c.sub === 'wall' ? '蹲在后院花墙上' : whereText(c) + (c.variant === 'grey' ? '溜达' : '闲逛');
      case 'sit': return whereText(c) + '打盹';
      case 'sleep': return '睡着了 💤';
      case 'toilet': return '在猫砂盆上厕所';
      case 'follow': return '被你牵着遛';
      case 'carried': return '被你抱在怀里';
      case 'bag': return '在背包里探出头';
      case 'desk': return '在课桌抽屉里躲着';
      case 'train': return '在空铁车厢里看风景';
      case 'outWander': return '在外面来回晃悠';
      case 'wait': return '在原地等你';
      case 'play': return '玩逗猫棒玩疯了';
      case 'debug': return '（调试）';
      default: return '发呆中';
    }
  };
  function moodWord(c) { return c.mood >= 80 ? '超开心' : c.mood >= 60 ? '心情不错' : c.mood >= 40 ? '有点无聊' : c.mood >= 20 ? '闷闷不乐' : '需要陪陪'; }

  // ---------- 寻路移动（贴地 + 碰撞 + 避泳池/海水） ----------
  function canStep(c, x, z, fromY) {
    if (inPool(c, x, z)) return false;
    if (isInterior()) return true;
    try { var sy = groundRef(x, z, fromY); if (sy < -1.0) return false; } catch (e) { }
    return true;
  }
  function tryMove(c, nx, nz, dt) {
    var P = XF.player;
    if (P && P.resolveXZ) {
      var res = P.resolveXZ(nx, nz, c.y + 0.35);
      nx = res.x; nz = res.z;
    }
    if (!canStep(c, nx, nz, c.y)) return false;
    c.x = nx; c.z = nz;
    return true;
  }
  function walkTo(c, dt, speed, allowBackOff) {
    var dx = c.tx - c.x, dz = c.tz - c.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.14) { c.moving = false; c.speed = 0; return true; }
    var stp = Math.min(d, speed * dt);
    var nx = c.x + dx / d * stp, nz = c.z + dz / d * stp;
    var ox = c.x, oz = c.z;
    var ok = tryMove(c, nx, nz, dt);
    var moved = Math.hypot(c.x - ox, c.z - oz);
    if (!ok || moved < stp * 0.25) {
      // 被挡住：尝试沿墙侧滑
      var pxn = -dz / d, pzn = dx / d;
      var sx1 = c.x + pxn * stp, sz1 = c.z + pzn * stp;
      var ok2 = tryMove(c, sx1, sz1, dt);
      if (!ok2) { var ok3 = tryMove(c, c.x - pxn * stp, c.z - pzn * stp, dt); if (!ok3) { c.stuckT += dt; } else c.stuckT = 0; }
      else c.stuckT = 0;
    } else c.stuckT = 0;
    c.ry = lerpAng(c.ry, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
    c.moving = true; c.speed = speed;
    return false;
  }
  function updateTransform(c, dt) {
    var rec = c.rec;
    rec.x = c.x; rec.z = c.z; rec.ry = c.ry;
    // 贴地
    if (!c.noGround) {
      var gy = groundRef(c.x, c.z, c.y + 0.3);
      if (Math.abs(gy - c.y) < 1.4) c.y = lerp(c.y, gy, 1 - Math.exp(-14 * dt)); else if (isFinite(gy)) c.y = gy;
      rec.y = c.y;
    }
  }
  function setMovingForNpc(c) { c.rec.moving = c.moving; c.rec.speed = c.speed; }

  // ---------- 模式切换 ----------
  CS.setMode = function (c, mode, opt) {
    opt = opt || {};
    var prev = c.mode;
    c.mode = mode; c.sub = opt.sub || ''; c.path = null; c.pathIdx = 0; c.stuckT = 0; c.moving = false; c.speed = 0; c.arriveCb = null;
    c.noGround = false;
    var rec = c.rec, g = rec.group;
    rec.manual = true;
    switch (mode) {
      case 'wander':
        c.anchorMode = 'home'; rec.hidden = false; g.visible = true; rec.sprite && !rec.noLabel && (rec.sprite.visible = true);
        c.idleT = opt.idle !== undefined ? opt.idle : 0.6 + Math.random() * 2.2;
        if (c.x !== undefined) { rec.x = c.x; rec.z = c.z; }
        break;
      case 'sit':
        rec.hidden = false; g.visible = true; c.pose = 'sit'; c.idleT = opt.time !== undefined ? opt.time : 4 + Math.random() * 5;
        if (opt.sub) c.sub = opt.sub;
        break;
      case 'sleep':
        rec.hidden = false; g.visible = true; c.pose = 'sleep'; c.idleT = opt.time !== undefined ? opt.time : 14 + Math.random() * 10;
        break;
      case 'follow':
        rec.hidden = false; g.visible = true; c.pose = 'stand'; c.anchorMode = 'player'; c.sitWait = false; c.meowWaitT = 0;
        if (opt.snap) snapToPlayer(c);
        break;
      case 'carried':
        rec.hidden = true; g.visible = true; c.pose = 'carried'; c.moving = false;
        break;
      case 'bag':
        rec.hidden = true; g.visible = false;
        break;
      case 'desk':
        rec.hidden = true; g.visible = false; c.deskPos = opt.desk || null;
        break;
      case 'train':
        rec.hidden = true; g.visible = true; c.pose = 'sit'; c.moving = false;
        break;
      case 'outWander':
        rec.hidden = false; g.visible = true; c.anchorMode = 'out'; c.outAnchor = { x: c.x, z: c.z }; c.idleT = 1 + Math.random() * 2.5; c.pose = 'stand';
        break;
      case 'wait':
        rec.hidden = false; g.visible = true; c.waitT = 0; c.pose = 'sit'; c.waitMeowT = 3;
        break;
      case 'toilet':
        c.toiletPhase = 0; rec.hidden = false; g.visible = true; c.pose = 'stand';
        break;
      case 'play':
        c.playT = opt.time || 3.2; rec.hidden = false; g.visible = true; c.pose = 'play';
        break;
      case 'debug':
        rec.hidden = false; g.visible = true; c.pose = opt.pose || 'sit'; c.noGround = true;
        break;
    }
    // 蹲在花墙上的姿势不贴地：否则 supportHeight 会把猫一路拉到地面、卡进花坛里闪烁
    if (c.sub === 'wall') c.noGround = true;
    if (prev === 'train' && mode !== 'train') { /* 已下车 */ }
    if (mode !== 'carried' && mode !== 'train' && mode !== 'bag' && mode !== 'desk' && c.actor) c.actor.pose = c.pose || 'stand';
    return c;
  };
  function snapToPlayer(c) {
    var P = XF.player; if (!P) return;
    var a = (P.actor && P.actor.group ? P.actor.group.rotation.y : P.yaw || 0);
    var side = c.id === 'cat_q' ? -1 : 1;
    var lx = side * 0.95, lz = -0.7;
    var wx = P.x + lx * Math.cos(a) + lz * Math.sin(a), wz = P.z - lx * Math.sin(a) + lz * Math.cos(a);
    if (!canStep(c, wx, wz, P.y)) { wx = P.x + side * 0.9; wz = P.z + 0.2; }
    c.x = wx; c.z = wz; c.y = groundRef(wx, wz, P.y + 0.3); c.ry = a;
  }
  function nearestSpot(c, name) { var s = c.spots[name]; return s || { x: c.x, z: c.z }; }
  function pickRoamTarget(c) {
    var pts = c.sub === 'indoor' ? (c.spots.roamIndoor || []) : (c.spots.roam || []);
    var mode = c.anchorMode;
    for (var tries = 0; tries < 6; tries++) {
      var tx, tz;
      if (mode === 'out' && c.outAnchor) {
        var a = Math.random() * Math.PI * 2, rad = 1.0 + Math.random() * 4.2;
        tx = c.outAnchor.x + Math.cos(a) * rad; tz = c.outAnchor.z + Math.sin(a) * rad;
      } else if (pts.length) {
        var k = (Math.random() * pts.length) | 0; tx = pts[k].x; tz = pts[k].z;
        tx += (Math.random() - 0.5) * 1.6; tz += (Math.random() - 0.5) * 1.6;
      } else { var a2 = Math.random() * 6.283, r2 = 2 + Math.random() * 4; tx = c.x + Math.cos(a2) * r2; tz = c.z + Math.sin(a2) * r2; }
      if (inPool(c, tx, tz)) continue;
      var d = Math.hypot(tx - c.x, tz - c.z);
      if (d < 1.6) continue;
      if (mode === 'out' && !onSand(tx, tz) && onSand(c.x, c.z)) continue; // 沙滩上尽量留在沙面
      c.tx = tx; c.tz = tz; c.target = { x: tx, z: tz };
      return true;
    }
    return false;
  }

  // ---------- 二楼探索（偶发）：用真实楼梯路径，走不上去就放弃 ----------
  var UP_PATH = null, DOWN_PATH = null;
  function upstairsPaths() {
    var A = anchors(), dx = A.hx + 560, dz = A.ZC - 1000;
    function pf(x, z, y) { return { x: x + dx, z: z + dz, y: y }; }
    if (!UP_PATH) {
      UP_PATH = [pf(-571.5, 996.6, 0.07), pf(-571.5, 999.0, 0.07), pf(-571.5, 1001.18, 4.54), pf(-570.0, 1001.72, 4.54), pf(-568.2, 1001.3, 4.54)];
      DOWN_PATH = UP_PATH.slice().reverse();
    }
    return { up: UP_PATH, down: DOWN_PATH };
  }
  function startPath(c, path, onDone, tag) {
    c.path = path; c.pathIdx = 0; c.stuckT = 0; c.pathAbortT = 0; c.arriveCb = onDone; c.pathTag = tag || '';
  }

  // ---------- 互动：按 E 打开猫互动面板 / H 总面板 ----------
  function canHandle(c) {
    if (c.variant !== 'grey') return { ok: true };
    if (curHero() === 'fangfang') return { ok: true };
    if (c.trust >= 60) return { ok: true };
    return { ok: false, why: '小老虎往后缩了缩——它跟方方更熟，还不太让你碰（好感 <b>' + Math.floor(c.trust) + '/60</b>）。用猫粮/逗猫棒刷点好感再试试，或者切到方方来抱它。' };
  }
  function heldOrAttached(c) { return c.mode === 'carried' || c.mode === 'follow' || c.mode === 'bag' || c.mode === 'desk' || c.mode === 'train'; }

  CS.act = {
    hold: function (c) {
      var chk = canHandle(c); if (!chk.ok) { toast(chk.why, true); return; }
      if (c.mode === 'bag') { toast('先把它从背包里放出来吧'); return; }
      CS.setMode(c, 'carried'); c.actor.purr(); meow(c);
      toast('你把 <b>' + c.name + '</b> 抱进了怀里' + (c.variant === 'grey' ? '，小老虎挣扎了一下还是乖乖窝好了' : '，廿七熟练地找了个舒服的位置'));
    },
    putDown: function (c) {
      var home = inHomeArea(c);
      if (home) { CS.setMode(c, 'wander', { idle: 0.4 }); toast('把 ' + c.name + ' 放到了地上，它抖了抖毛自己溜达去了'); }
      else { CS.setMode(c, 'outWander'); toast('把 ' + c.name + ' 放到了地上，它在附近来回晃悠，记得回来找它'); }
    },
    dropLeash: function (c) { CS.act.putDown(c); },
    leash: function (c) {
      var chk = canHandle(c); if (!chk.ok) { toast(chk.why, true); return; }
      if (c.mode === 'bag') { CS.setMode(c, 'carried'); }
      CS.setMode(c, 'follow', { snap: true }); meow(c);
      toast('给 <b>' + c.name + '</b> 系上牵引绳——牵着遛猫啦（走太快它会在原地等你）');
    },
    putInBag: function (c) {
      var chk = canHandle(c); if (!chk.ok) { toast(chk.why, true); return; }
      CS.setMode(c, 'bag'); sfx('ui');
      toast('把 <b>' + c.name + '</b> 塞进了背包（按 <b>B</b> 打开背包可以查看状态、放它出来）', true);
      if (XF.ui.bag && XF.ui.bag.open && XF.ui.bag.render) XF.ui.bag.render();
    },
    releaseBag: function (c) {
      if (c.mode !== 'bag') return;
      snapToPlayer(c);
      if (inHomeArea(c) || isInterior()) CS.setMode(c, 'wander', { idle: 0.4 }); else CS.setMode(c, 'outWander');
      meow(c); toast('你把 <b>' + c.name + '</b> 从背包里放了出来');
      if (XF.ui.bag && XF.ui.bag.open && XF.ui.bag.render) XF.ui.bag.render();
    },
    pet: function (c) {
      if (c.petCd > 0) { toast(c.name + '刚被摸过，正眯着眼回味呢～'); return; }
      c.petCd = 3.5; c.actor.purr(); meow(c);
      c.mood = clamp(c.mood + 7, 0, 100);
      if (c.variant === 'grey') { c.trust = clamp(c.trust + 4, 0, 100); }
      var lines = c.variant === 'grey' ? ['小老虎呼噜了一声，尾巴尖勾了勾你的手', '它不太习惯被小方摸，但没有躲开', '小老虎眯起眼睛，好像没那么警惕了']
        : ['廿七舒服地眯起眼睛，呼噜呼噜～', '廿七把头往你手心里蹭了蹭', '廿七翻了个身，露出白肚皮', '廿七用三条腿踩了踩你的手心'];
      toast(lines[(Math.random() * lines.length) | 0]);
    },
    feed: function (c) {
      var G = XF.game;
      if (!G || !G.hasItem('catfood')) { toast('背包里没有猫粮了——便利店、宠物生活馆都有卖', true); return; }
      G.removeItem('catfood', 1);
      c.hunger = 100; c.mood = clamp(c.mood + 10, 0, 100); c.actor.purr();
      if (c.variant === 'grey') { c.trust = clamp(c.trust + 14, 0, 100); toast('小老虎凑过来小口小口吃起了猫粮（好感 +14，现在 ' + Math.floor(c.trust) + '）'); }
      else toast('廿七埋头吃起了猫粮，满足地舔了舔嘴（饱食度已满）');
      sfx('eat');
    },
    wand: function (c) {
      var G = XF.game;
      if (!G || !G.hasItem('catwand')) { toast('背包里没有逗猫棒——宠物生活馆有卖', true); return; }
      if (c.playT > 0) return;
      var chk = canHandle(c);
      CS.setMode(c, 'play', { time: 3.2 }); c.playFrom = null;
      c.mood = clamp(c.mood + 16, 0, 100); c.hunger = clamp(c.hunger - 3, 0, 100);
      if (c.variant === 'grey') { c.trust = clamp(c.trust + 12, 0, 100); toast('你挥起逗猫棒，小老虎忍不住扑了上来（好感 +12，现在 ' + Math.floor(c.trust) + '）'); }
      else toast('廿七眼睛一亮，三条腿也扑得飞快！');
      c.actor.hop();
    },
    litter: function (c) {
      var G = XF.game;
      if (c.clean >= 70) { toast(c.name + '的猫砂盆还算干净（干净度 ' + Math.floor(c.clean) + '）'); return; }
      if (!G || !G.hasItem('catsand')) { toast('背包里没有猫砂了——便利店、宠物店有卖', true); return; }
      G.removeItem('catsand', 1); c.clean = 100; c.mood = clamp(c.mood + 5, 0, 100);
      toast('你给 ' + c.name + ' 铲了猫砂、添了新猫砂（干净度已满）');
      if (c.id === 'cat_q') CS.spots.cat_q._litterDirty = false;
    },
    toDesk: function (c) {
      var IW = XF.world && XF.world.interiors; var cur = IW && IW.current;
      if (!cur || cur.id !== 'classroom') { toast('要先把猫带到五（3）班教室，走到你的课桌旁才能塞进去', true); return; }
      var desk = deskWorld();
      if (Math.hypot(XF.player.x - desk.x, XF.player.z - desk.z) > 3.4) { toast('走到小方的课桌旁边再塞', true); return; }
      CS.setMode(c, 'desk', { desk: desk }); sfx('ui');
      toast('你把 <b>' + c.name + '</b> 塞进了课桌抽屉里——桌面上只露出一截尾巴尖', true);
    },
    fromDesk: function (c) {
      if (c.mode !== 'desk') return;
      snapToPlayer(c); CS.setMode(c, 'carried'); meow(c);
      toast('你从课桌抽屉里把 <b>' + c.name + '</b> 抱了出来');
      c.actor.purr();
    },
    callBack: function (c) {
      if (c.mode === 'bag') { CS.act.releaseBag(c); return; }
      if (c.mode === 'desk') { CS.act.fromDesk(c); return; }
      var P = XF.player;
      var d = Math.hypot(P.x - c.x, P.z - c.z);
      if (d > 55 || Math.abs(P.y - c.y) > 6) { snapToPlayer(c); CS.setMode(c, 'follow'); toast('你吹了声口哨，' + c.name + '不知从哪儿一路小跑来到你脚边'); }
      else { CS.setMode(c, 'follow'); toast('你叫了一声「' + c.name + '，过来！」，它朝你跑了过来'); }
      meow(c);
    },
    toDen: function (c) {
      var den = nearestSpot(c, 'den');
      CS.setMode(c, 'wander', { idle: 0 }); c.tx = den.x; c.tz = den.z; c.target = { x: den.x, z: den.z }; c.toDen = true; c.sub = 'home';
      toast(c.name + '慢悠悠地回自己的小窝去了');
    }
  };

  // ---------- 面板 UI ----------
  function injectStyle() {
    if (document.getElementById('cs-style')) return;
    var st = document.createElement('style'); st.id = 'cs-style';
    st.textContent = [
      '#cs-mask{position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;background:rgba(10,38,54,.30);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);pointer-events:auto !important;cursor:default;}',
      '#cs-mask.cs-hide{display:none;}',
      '.cs-card{width:min(470px,92vw);max-height:86vh;overflow:auto;background:linear-gradient(160deg,rgba(255,255,255,.95),rgba(232,247,255,.93));border:1px solid rgba(255,255,255,.95);border-radius:24px;box-shadow:0 20px 56px rgba(8,46,74,.30);padding:14px 16px 12px;color:#154b62;box-sizing:border-box;font-family:inherit;}',
      '.cs-card::-webkit-scrollbar{width:5px;} .cs-card::-webkit-scrollbar-thumb{background:rgba(24,120,160,.35);border-radius:99px;}',
      '.cs-head{display:flex;align-items:center;gap:10px;margin-bottom:10px;}',
      '.cs-head h2{margin:0;font-size:19px;font-weight:800;color:#123d52;flex:1;letter-spacing:.5px;}',
      '.cs-close{width:32px;height:32px;border-radius:50%;border:none;background:rgba(24,120,160,.10);color:#1a5c78;font-size:16px;cursor:pointer;}',
      '.cs-sub{font-size:12px;color:#5b7484;margin:-4px 0 10px;line-height:1.5;}',
      '.cs-cat{border-radius:18px;padding:9px 11px 8px;margin-bottom:7px;background:rgba(255,255,255,.72);border:1px solid rgba(24,120,160,.14);}',
      '.cs-cat.cs-orange{background:linear-gradient(140deg,rgba(255,244,228,.92),rgba(255,255,255,.72));}',
      '.cs-cat.cs-grey{background:linear-gradient(140deg,rgba(236,241,246,.95),rgba(255,255,255,.72));}',
      '.cs-cat-top{display:flex;align-items:center;gap:8px;margin-bottom:4px;}',
      '.cs-badge{width:34px;height:34px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;color:#fff;flex:none;}',
      '.cs-orange .cs-badge{background:linear-gradient(140deg,#ffb056,#f08a2e);}',
      '.cs-grey .cs-badge{background:linear-gradient(140deg,#aab6c2,#6f7d8b);}',
      '.cs-cat-name{font-size:16px;font-weight:800;color:#123d52;}',
      '.cs-cat-tag{font-size:11px;color:#6c8494;margin-left:2px;}',
      '.cs-cat-state{margin-left:auto;font-size:12px;font-weight:700;color:#0f8ab0;background:rgba(24,150,190,.10);padding:3px 9px;border-radius:99px;white-space:nowrap;}',
      '.cs-bars{display:grid;grid-template-columns:1fr 1fr;gap:5px 12px;margin:6px 0 8px;}',
      '.cs-bar{font-size:11px;color:#5b7484;}',
      '.cs-bar b{float:right;color:#154b62;font-weight:700;}',
      '.cs-track{height:6px;border-radius:99px;background:rgba(24,120,160,.12);overflow:hidden;margin-top:2px;}',
      '.cs-fill{height:100%;border-radius:99px;background:linear-gradient(90deg,#4fd1c5,#2b9fd8);}',
      '.cs-fill.hot{background:linear-gradient(90deg,#ffb347,#ff7b8a);}',
      '.cs-row{width:100%;display:flex;align-items:center;gap:10px;padding:6px 11px;margin-top:4px;border-radius:13px;border:1px solid rgba(24,120,160,.16);background:rgba(255,255,255,.78);cursor:pointer;text-align:left;color:#154b62;font-family:inherit;font-size:13px;font-weight:700;box-sizing:border-box;}',
      '.cs-row:hover{background:rgba(224,244,255,.95);border-color:rgba(24,140,180,.45);}',
      '.cs-row small{margin-left:auto;font-weight:500;font-size:11px;color:#6c8494;text-align:right;}',
      '.cs-row .cs-ico{font-size:16px;width:22px;text-align:center;}',
      '.cs-tip{font-size:12px;color:#7a5a2e;background:rgba(255,214,120,.30);border:1px solid rgba(230,170,60,.35);border-radius:12px;padding:8px 11px;margin-top:8px;line-height:1.55;}',
      '#cs-chip{position:absolute;left:16px;bottom:88px;display:flex;gap:6px;align-items:center;pointer-events:auto;cursor:pointer;}',
      '#cs-chip .csp{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:#154b62;background:rgba(255,255,255,.72);border:1px solid rgba(255,255,255,.95);border-radius:99px;padding:4px 10px 4px 6px;box-shadow:0 4px 14px rgba(10,60,90,.16);backdrop-filter:blur(8px);}',
      '#cs-chip .csp i{width:18px;height:18px;border-radius:50%;display:inline-block;}',
      '#cs-chip .csp.orange i{background:linear-gradient(140deg,#ffb056,#e87f26);}',
      '#cs-chip .csp.grey i{background:linear-gradient(140deg,#aab6c2,#6f7d8b);}',
      '.cs-phone-note{font-size:12px;color:#5b7484;margin-top:8px;line-height:1.5;}',
      '@media(max-height:700px){.cs-card{max-height:90vh;padding:10px 14px 8px;} .cs-head h2{font-size:16px;} .cs-sub{font-size:11px;margin:-2px 0 6px;} .cs-row{padding:5px 10px;margin-top:3px;font-size:12px;} .cs-row small{font-size:10px;} .cs-cat{padding:7px 10px 6px;margin-bottom:5px;} .cs-bars{margin:3px 0 5px;} .cs-tip{padding:6px 9px;font-size:11px;}}'
    ].join('');
    document.head.appendChild(st);
  }

  function barRow(label, v, hot) {
    v = clamp(v, 0, 100);
    return '<div class="cs-bar">' + label + '<b>' + Math.round(v) + '</b><div class="cs-track"><div class="cs-fill' + (hot ? ' hot' : '') + '" style="width:' + v + '%"></div></div></div>';
  }
  function catCardHTML(c, forPhone) {
    var tag = c.variant === 'grey' ? '灰狸花 · 小老虎' : (c.threeLeg ? '橘猫 · 三脚 · 右后腿' : '橘猫');
    var html = '<div class="cs-cat ' + (c.variant === 'grey' ? 'cs-grey' : 'cs-orange') + '">';
    html += '<div class="cs-cat-top"><span class="cs-badge">' + (c.name.charAt(0)) + '</span><span class="cs-cat-name">' + c.name + '</span><span class="cs-cat-tag">' + tag + '</span><span class="cs-cat-state">' + CS.statusText(c) + '</span></div>';
    html += '<div class="cs-bars">' + barRow('心情 · ' + moodWord(c), c.mood) + barRow('饱食度', c.hunger, c.hunger < 30) + barRow('干净度', c.clean, c.clean < 35) + (c.variant === 'grey' ? barRow('对你的好感' + (curHero() === 'fangfang' ? '（方方）' : '/60'), curHero() === 'fangfang' ? 100 : c.trust) : barRow('和你的亲密度', c.trust)) + '</div>';
    html += '</div>';
    return html;
  }
  function refreshOverview() {
    if (!CS.panelOpen || !CS.overview) return;
    var mask = document.getElementById('cs-mask'); if (!mask) return;
    var scroll = mask.querySelector('.cs-card'); var top = scroll ? scroll.scrollTop : 0;
    mask.innerHTML = overviewHTML(); bindOverview(mask);
    var card = mask.querySelector('.cs-card'); if (card) card.scrollTop = top;
  }
  function catButtonsHTML(c) {
    var btn = [];
    function row(act, ico, label, note) { btn.push('<button class="cs-row" data-act="' + act + '" data-cat="' + c.id + '"><span class="cs-ico">' + ico + '</span><span>' + label + '</span>' + (note ? '<small>' + note + '</small>' : '') + '</button>'); }
    if (c.mode === 'bag') row('releaseBag', '🎒', '从背包放出来', '放到脚边');
    else if (c.mode === 'desk') row('fromDesk', '🏫', '从课桌里抱出来', '');
    else if (c.mode === 'carried') { row('putDown', '🐾', '放下', '放到地上'); row('putInBag', '🎒', '放进背包', '按 B 查看'); }
    else if (c.mode === 'follow') { row('putDown', '✋', '解开牵引绳', '在附近自由活动'); row('hold', '🤲', '抱起来', ''); row('putInBag', '🎒', '放进背包', ''); }
    else if (c.mode === 'train') { /* 车上不可操作 */ }
    else {
      row('hold', '🤲', '抱起来', c.variant === 'grey' && curHero() !== 'fangfang' && c.trust < 60 ? '需好感 60' : '');
      row('leash', '🧵', '牵着遛猫', '跟着你走，太远会等你');
      row('putInBag', '🎒', '放进背包', '');
      var IW = XF.world && XF.world.interiors;
      if (IW && IW.current && IW.current.id === 'classroom') row('toDesk', '🏫', '塞进课桌', '小方的课桌抽屉');
    }
    row('pet', '🖐️', '摸一摸', '心情 +7');
    row('feed', '🍖', '喂猫粮', XF.game && XF.game.hasItem && XF.game.hasItem('catfood') ? '消耗猫粮×1' : '背包里没有猫粮');
    row('wand', '🪶', '逗猫棒陪玩', XF.game && XF.game.hasItem && XF.game.hasItem('catwand') ? '心情++' : '背包里没有逗猫棒');
    if (c.clean < 70) row('litter', '🧹', '铲猫砂', '干净度回满');
    row('callBack', '📣', '叫到身边', '把它唤过来跟着你');
    row('toDen', '🛏️', '回小窝休息', '');
    return btn.join('');
  }
  function overviewHTML() {
    var h = '<div class="cs-card"><div class="cs-head"><h2>🐾 猫咪档案</h2><button class="cs-close" data-close="1">✕</button></div>';
    h += '<div class="cs-sub">按 <b>H</b> 或点左下角小宠物条随时打开 · 靠近猫咪按 <b>E</b> 和它互动</div>';
    for (var i = 0; i < CS.order.length; i++) {
      var c = CS.cats[CS.order[i]]; if (!c) continue;
      h += catCardHTML(c, false);
      h += catButtonsHTML(c);
    }
    h += '</div>';
    return h;
  }
  function menuHTML(c) {
    var h = '<div class="cs-card"><div class="cs-head"><h2>🐾 ' + c.name + '</h2><button class="cs-close" data-close="1">✕</button></div>';
    h += catCardHTML(c, false);
    if (c.variant === 'grey' && curHero() !== 'fangfang' && c.trust < 60) h += '<div class="cs-tip">小老虎是方方家的猫，跟方方最熟。小方想抱它/带它出门，需要先把好感刷到 <b>60</b>（喂猫粮 +14、逗猫棒 +12、摸一摸 +4）；或者切换到方方直接来。</div>';
    if (c.mode === 'train') h += '<div class="cs-tip">' + c.name + '正在空铁车厢里看风景，到站下车后再和它互动吧。</div>';
    else h += catButtonsHTML(c);
    h += '<div class="cs-sub" style="margin:10px 0 0">按 <b>E</b> / <b>Esc</b> 关闭</div></div>';
    return h;
  }
  function bindOverview(mask) {
    mask.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); closePanel(); }); });
    mask.querySelectorAll('.cs-row').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var act = b.getAttribute('data-act'), cid = b.getAttribute('data-cat'), c = CS.cats[cid];
        if (c && act && CS.act[act]) { try { CS.act[act](c); } catch (err) { console.error('[cat]', err); } }
        refreshOverview();
      });
    });
  }
  function ensureMask() {
    ensurePhoneHook();
    var mask = document.getElementById('cs-mask');
    if (!mask) { mask = document.createElement('div'); mask.id = 'cs-mask'; (document.getElementById('ui') || document.body).appendChild(mask); }
    mask.onclick = function (e) { if (e.target === mask) closePanel(); };
    return mask;
  }
  CS.openMenu = function (c) {
    if (!c) return;
    injectStyle();
    CS.panelOpen = true; CS.panelCat = c; CS.overview = false;
    var mask = ensureMask(); mask.classList.remove('cs-hide'); mask.innerHTML = menuHTML(c); bindOverview(mask);
    lockForPanel(true);
    sfx('ui');
  };
  CS.openOverview = function () {
    injectStyle();
    CS.panelOpen = true; CS.panelCat = null; CS.overview = true;
    var mask = ensureMask(); mask.classList.remove('cs-hide'); mask.innerHTML = overviewHTML(); bindOverview(mask);
    lockForPanel(true);
    sfx('ui');
  };
  function lockForPanel(on) {
    var P = XF.player;
    if (on) {
      if (CS._prevLocked === undefined) CS._prevLocked = P ? !!P.inputLocked : false;
      if (XF.input && XF.input.releaseLock) XF.input.releaseLock();
      if (P) { P.vx = 0; P.vz = 0; P.inputLocked = true; }
      if (XF.input && XF.input.keys) { for (var k0 in XF.input.keys) XF.input.keys[k0] = false; }
    } else {
      // 关闭面板时清掉按键状态，避免被面板吞掉的 keyup 造成“粘键”
      if (XF.input && XF.input.keys) { for (var k in XF.input.keys) XF.input.keys[k] = false; }
      if (XF.input && XF.input.just) XF.input.just = {};
      if (P) { P.inputLocked = !!CS._prevLocked; P.camSnap = true; }
      CS._prevLocked = undefined;
    }
  }
  function closePanel() {
    if (!CS.panelOpen) return;
    CS.panelOpen = false; CS.panelCat = null; CS.overview = false;
    var mask = document.getElementById('cs-mask'); if (mask) { mask.classList.add('cs-hide'); mask.innerHTML = ''; }
    lockForPanel(false);
    sfx('uiBack');
  }
  CS.closePanel = closePanel;
  window.addEventListener('keydown', function (e) {
    if (!CS.panelOpen) return;
    var codes = ['Escape', 'KeyE', 'KeyH', 'KeyP', 'KeyB', 'KeyM', 'KeyF', 'KeyV', 'KeyT', 'KeyG', 'Tab', 'Space', 'Enter',
      'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyR', 'KeyX', 'KeyZ', 'KeyJ', 'KeyN', 'KeyQ', 'KeyU', 'KeyI', 'KeyO', 'KeyL', 'KeyK', 'KeyY'];
    if (codes.indexOf(e.code) >= 0) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Escape' || e.code === 'KeyE' || e.code === 'KeyH') closePanel(); }
  }, true);

  // ---------- 背包注入 / 手机「喵星」App ----------
  function injectBag(B) {
    if (!B || !B.mask) return;
    var right = B.mask.querySelector('#bagRight'); if (!right) return;
    var old = right.querySelector('.cs-bagslot'); if (old) old.parentNode.removeChild(old);
    var list = CS.order.map(function (id) { return CS.cats[id]; }).filter(function (c) { return c && c.mode === 'bag'; });
    if (!list.length) return;
    var div = document.createElement('div'); div.className = 'cs-bagslot';
    div.innerHTML = '<div style="font-size:13px;color:var(--sub);margin:12px 0 6px">背包里的猫</div>' + list.map(function (c) {
      return '<div class="cs-cat ' + (c.variant === 'grey' ? 'cs-grey' : 'cs-orange') + '" style="margin-bottom:6px">' + catCardHTMLInner(c) +
        '<button class="cs-row" data-release="' + c.id + '"><span class="cs-ico">🐾</span><span>把' + c.name + '放出来</span><small>放到脚边</small></button></div>';
    }).join('');
    right.appendChild(div);
    div.querySelectorAll('[data-release]').forEach(function (b) {
      b.addEventListener('click', function () { var c = CS.cats[b.getAttribute('data-release')]; if (c) CS.act.releaseBag(c); });
    });
  }
  function catCardHTMLInner(c) {
    var tag = c.variant === 'grey' ? '灰狸花' : '橘猫·三脚';
    return '<div class="cs-cat-top"><span class="cs-badge">' + c.name.charAt(0) + '</span><span class="cs-cat-name">' + c.name + '</span><span class="cs-cat-tag">' + tag + '</span><span class="cs-cat-state">' + CS.statusText(c) + '</span></div>' +
      '<div class="cs-bars">' + barRow('心情', c.mood) + barRow('饱食度', c.hunger, c.hunger < 30) + barRow('干净度', c.clean, c.clean < 35) + (c.variant === 'grey' ? barRow('好感', c.trust) : barRow('亲密度', c.trust)) + '</div>';
  }
  function ensureBagHook() {
    var B = XF.ui && XF.ui.bag; if (!B || B._csHooked || !B.render) return;
    B._csHooked = true;
    var orig = B.render;
    B.render = function () { orig.apply(this, arguments); try { injectBag(this); } catch (e) { console.error('[cat bag]', e); } };
  }
  function ensurePhoneHook() {
    ensureBagHook();
    var Ph = XF.ui && XF.ui.phone, APPS = XF.ui.phoneApps;
    if (Ph && APPS && !APPS.cats) {
      APPS.cats = {
        name: '喵星', pre: true, dock: false,
        ic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="15.5" rx="5" ry="3.8"/><circle cx="5.6" cy="10.6" r="1.7"/><circle cx="9.6" cy="6.8" r="1.7"/><circle cx="14.4" cy="6.8" r="1.7"/><circle cx="18.4" cy="10.6" r="1.7"/></svg>',
        bg: 'linear-gradient(135deg,#ffb36b,#ff7d9c)'
      };
      Ph.app_cats = function (body, app) {
        body.innerHTML = '<div style="padding:10px 12px 16px">' + CS.order.map(function (id) {
          var c = CS.cats[id]; if (!c) return '';
          return '<div class="cs-cat ' + (c.variant === 'grey' ? 'cs-grey' : 'cs-orange') + '">' + catCardHTMLInner(c) +
            '<button class="cs-row" data-phone-more="' + id + '" style="pointer-events:auto"><span class="cs-ico">🐾</span><span>打开' + c.name + '的互动面板</span><small>喂食 · 抚摸 · 抱起</small></button>' +
            (c.mode === 'bag' ? '<button class="cs-row" data-phone-release="' + id + '" style="pointer-events:auto"><span class="cs-ico">🎒</span><span>放' + c.name + '出来</span></button>' : '') +
            '</div>';
        }).join('') + '<div class="cs-phone-note">回到游戏里靠近猫咪按 <b>E</b> 打开更多互动；也可以点上面的按钮直接打开互动面板；H 键随时打开猫咪档案。</div></div>';
        body.querySelectorAll('[data-phone-release]').forEach(function (b) {
          b.addEventListener('click', function (e) { e.stopPropagation(); var c = CS.cats[b.getAttribute('data-phone-release')]; if (c) CS.act.releaseBag(c); CS.openMenu(c); });
        });
        body.querySelectorAll('[data-phone-more]').forEach(function (b) {
          b.addEventListener('click', function (e) { e.stopPropagation(); var c = CS.cats[b.getAttribute('data-phone-more')]; if (c) CS.openMenu(c); });
        });
      };
    }
    var s = XF.game && XF.game.state;
    if (s && s.phone && APPS && APPS.cats) {
      if (!s.phone.installed) s.phone.installed = Object.keys(APPS);
      if (s.phone.installed.indexOf('cats') < 0) s.phone.installed.push('cats');
    }
  }

  // ---------- HUD 小宠物条 ----------
  function buildChip() {
    // R52：玩家不需要「猫在哪里」的常驻指示；猫只通过地图人物页和手机「喵星」查看
    return;
    var hudEl = document.getElementById('hud'); if (!hudEl || document.getElementById('cs-chip')) return;
    var chip = document.createElement('div'); chip.id = 'cs-chip'; chip.className = 'pe';
    chip.title = '猫咪档案 (H)';
    chip.innerHTML = '<span class="csp orange"><i></i><span data-cs="cat_q">廿七</span></span><span class="csp grey"><i></i><span data-cs="cat_tiger">小老虎</span></span>';
    chip.addEventListener('click', function (e) { e.stopPropagation(); if (CS.panelOpen) closePanel(); else CS.openOverview(); });
    hudEl.appendChild(chip);
  }
  function updateChip() {
    var chip = document.getElementById('cs-chip'); if (!chip) return;
    for (var i = 0; i < CS.order.length; i++) {
      var c = CS.cats[CS.order[i]], el = chip.querySelector('[data-cs="' + c.id + '"]');
      if (el) el.textContent = c.name + ' · ' + CS.statusText(c).replace(' 💤', '');
    }
    var chip2 = document.getElementById('cs-chip'); if (chip2) chip2.style.display = (XF.ui.hud && XF.ui.hud.visible) ? 'flex' : 'none';
  }

  // ---------- 猫窝 / 猫砂盆 / 猫碗 道具 ----------
  function mkStd(color, r, m) { return new THREE.MeshStandardMaterial({ color: color, roughness: r === undefined ? 0.85 : r, metalness: m || 0 }); }
  function buildProps(scene) {
    ['cat_q', 'cat_tiger'].forEach(function (id) {
      var c = CS.cats[id]; if (!c) return;
      var sp = c.spots;
      var g = new THREE.Group(); g.name = 'catProps_' + id; scene.add(g); c.propsG = g;
      function add(geo, mat, x, y, z, ry) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
      // 猫窝：奶油粉小圆垫 + 围边 + 小抱枕
      var den = sp.den; var dy = groundRef(den.x, den.z, 0.6);
      var bedCol = id === 'cat_q' ? 0xf7c3cb : 0xb9c7d6, bedRim = id === 'cat_q' ? 0xffe4e8 : 0xdde6ef, bedIn = id === 'cat_q' ? 0xfff1e2 : 0xeef3f8;
      add(new THREE.CylinderGeometry(0.44, 0.40, 0.09, 18), mkStd(bedCol, 0.9), den.x, dy + 0.05, den.z);
      add(new THREE.TorusGeometry(0.38, 0.085, 8, 20).rotateX(Math.PI / 2), mkStd(bedRim, 0.9), den.x, dy + 0.11, den.z);
      add(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 18), mkStd(bedIn, 0.95), den.x, dy + 0.10, den.z);
      add(new THREE.BoxGeometry(0.24, 0.07, 0.16), mkStd(id === 'cat_q' ? 0xffd27a : 0x9fb4c8, 0.9), den.x + 0.02, dy + 0.15, den.z - 0.08, 0.3);
      c.denY = dy;
      // 猫碗：小食盆 + 猫粮
      var bw = sp.bowl; var by = groundRef(bw.x, bw.z, 0.6);
      add(new THREE.CylinderGeometry(0.17, 0.13, 0.10, 14), mkStd(0x5fc3e0, 0.55), bw.x, by + 0.05, bw.z);
      add(new THREE.CylinderGeometry(0.135, 0.135, 0.03, 14), mkStd(0xffffff, 0.6), bw.x, by + 0.095, bw.z);
      add(new THREE.CylinderGeometry(0.10, 0.10, 0.03, 12), mkStd(0xd39a55, 0.95), bw.x, by + 0.11, bw.z);
      c.bowlPile = g.children[g.children.length - 1];
      // 猫砂盆：浅蓝灰方盆 + 猫砂 + 小铲子
      var lt = sp.litter; var ly = groundRef(lt.x, lt.z, 0.6);
      var trayM = mkStd(0xb9dceb, 0.6), sandM = mkStd(0xe9d7ae, 0.95);
      add(new THREE.BoxGeometry(0.62, 0.05, 0.46), trayM, lt.x, ly + 0.03, lt.z);
      add(new THREE.BoxGeometry(0.62, 0.15, 0.04), trayM, lt.x, ly + 0.10, lt.z + 0.21);
      add(new THREE.BoxGeometry(0.62, 0.15, 0.04), trayM, lt.x, ly + 0.10, lt.z - 0.21);
      add(new THREE.BoxGeometry(0.04, 0.15, 0.46), trayM, lt.x + 0.29, ly + 0.10, lt.z);
      add(new THREE.BoxGeometry(0.04, 0.15, 0.46), trayM, lt.x - 0.29, ly + 0.10, lt.z);
      add(new THREE.BoxGeometry(0.54, 0.05, 0.38), sandM, lt.x, ly + 0.075, lt.z);
      add(new THREE.BoxGeometry(0.03, 0.02, 0.26), mkStd(0xf2c24e, 0.6), lt.x + 0.38, ly + 0.16, lt.z - 0.05, 0.2);
      add(new THREE.BoxGeometry(0.03, 0.03, 0.12), mkStd(0xf2c24e, 0.6), lt.x + 0.36, ly + 0.22, lt.z - 0.17, 0.2);
      c.litterY = ly;
      // 猫砂盆上方的小状态牌（盖住/脏了显示）
      var cvs = document.createElement('canvas'); cvs.width = 128; cvs.height = 48; var cx = cvs.getContext('2d');
      cx.fillStyle = 'rgba(255,255,255,.86)'; cx.beginPath(); cx.roundRect ? cx.roundRect(6, 6, 116, 36, 12) : cx.rect(6, 6, 116, 36); cx.fill();
      cx.fillStyle = '#15526e'; cx.font = 'bold 21px "Microsoft YaHei",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('猫砂盆', 64, 25);
      var tex = new THREE.CanvasTexture(cvs);
      var sp2 = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp2.scale.set(0.9, 0.34, 1); sp2.position.set(lt.x, ly + 0.62, lt.z); g.add(sp2); c.litterSign = sp2;
    });
  }

  // ---------- 沙滩梅花爪印 ----------
  var PAW_TEX = null, prints = [], printGroup = null;
  function pawTexture() {
    if (PAW_TEX) return PAW_TEX;
    var cv = document.createElement('canvas'); cv.width = 96; cv.height = 96; var x = cv.getContext('2d');
    x.clearRect(0, 0, 96, 96);
    // 湿沙上的爪印要够深、偏暖棕，不能像灰色碎石斑点
    x.fillStyle = 'rgba(52,31,12,0.98)';
    x.shadowColor = 'rgba(38,22,8,0.75)'; x.shadowBlur = 5;
    // 掌垫（下方大肉垫 + 上方 4 个趾垫）—— 小梅花
    function ell(cx, cy, rx, ry, rot) { x.save(); x.translate(cx, cy); x.rotate(rot || 0); x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
    ell(48, 63, 20, 16, 0);
    ell(24, 38, 9.5, 12, -0.42);
    ell(40, 26, 9.5, 13, -0.12);
    ell(56, 26, 9.5, 13, 0.12);
    ell(72, 38, 9.5, 12, 0.42);
    PAW_TEX = new THREE.CanvasTexture(cv); PAW_TEX.needsUpdate = true;
    return PAW_TEX;
  }
  function spawnPawPrint(x, z, ry, scale) {
    if (!printGroup) return;
    var mat = new THREE.MeshBasicMaterial({ map: pawTexture(), transparent: true, opacity: 0.96, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(0.2 * (scale || 1), 0.24 * (scale || 1)), mat);
    var gy = (XF.world && XF.world.terrain && XF.world.terrain.heightAt) ? XF.world.terrain.heightAt(x, z) : 0;
    m.rotation.order = 'YXZ'; m.rotation.y = ry + Math.PI; m.rotation.x = -Math.PI / 2;
    m.position.set(x, gy + 0.088, z); // 沙面带（westBeachSand）比地形高 0.05~0.07，印子必须压在沙面之上
    m.renderOrder = 2;
    printGroup.add(m);
    prints.push({ m: m, mat: mat, t: 0, life: 24 });
    if (prints.length > 90) { var old = prints.shift(); if (old.m.parent) old.m.parent.remove(old.m); old.mat.dispose(); }
  }
  function updatePrints(dt) {
    for (var i = prints.length - 1; i >= 0; i--) {
      var p = prints[i]; p.t += dt;
      if (p.t > p.life) { if (p.m.parent) p.m.parent.remove(p.m); p.mat.dispose(); prints.splice(i, 1); continue; }
      if (p.t > p.life - 7) p.mat.opacity = 0.96 * Math.max(0, (p.life - p.t) / 7);
    }
  }

  // ---------- 牵引绳 ----------
  var rope = null;
  function ensureRope(scene) {
    if (rope) return;
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    rope = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xff7b9a, transparent: true, opacity: 0.95 }));
    rope.frustumCulled = false; rope.visible = false; rope.name = 'catLeash'; scene.add(rope);
  }
  function updateRope(show, ax, ay, az, bx, by, bz) {
    if (!rope) return;
    if (!show) { rope.visible = false; return; }
    rope.visible = true;
    var pos = rope.geometry.attributes.position;
    pos.setXYZ(0, ax, ay, az); pos.setXYZ(1, bx, by, bz); pos.needsUpdate = true;
  }

  // ---------- 课桌里露出的尾巴 ----------
  var deskTail = null, deskTailSegs = [];
  function deskWorld() {
    var IW = XF.world && XF.world.interiors; var cur = IW && IW.current;
    if (!cur || cur.id !== 'classroom' || !cur.origin) return null;
    var md = cur.myDesk || { x: -1.2, z: 0.9 };
    return { x: cur.origin.x + md.x, y: 0.76, z: cur.origin.z + 0.9, seatZ: cur.origin.z + (md.z || 1.52) };
  }
  function ensureDeskTail(scene) {
    if (deskTail) return;
    deskTail = new THREE.Group(); deskTail.visible = false; deskTail.name = 'catDeskTail'; scene.add(deskTail);
    var C = PAL.orange;
    var mats = [mkStd(C.base, 0.86), mkStd(C.dark, 0.86)];
    var parent = deskTail;
    for (var i = 0; i < 5; i++) {
      var sg = new THREE.Group(); if (i === 0) { sg.position.set(0, 0, 0); sg.rotation.x = -0.9; } else sg.position.set(0, 0, 0.07);
      parent.add(sg);
      var m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.09), mats[i % 2]); m.position.set(0, 0, 0.045); m.castShadow = true; sg.add(m);
      parent = sg; deskTailSegs.push(sg);
    }
  }
  function updateDeskTail(t, visible, which) {
    if (!deskTail) return;
    var cur = XF.world && XF.world.interiors && XF.world.interiors.current;
    var show = visible && cur && cur.id === 'classroom';
    deskTail.visible = !!show;
    if (!show) return;
    var d = deskWorld(); if (!d) return;
    deskTail.position.set(d.x + 0.28, d.y + 0.02, d.z - 0.12);
    for (var i = 0; i < deskTailSegs.length; i++) deskTailSegs[i].rotation.z = Math.sin(t * 3.2 - i * 0.6) * 0.28 + (i === 0 ? 0.4 : 0);
  }

  // ---------- 行为更新 ----------
  function updateCat(c, dt) {
    var P = XF.player, T = XF.world && XF.world.transit, I = XF.input;
    if (!c.rec) return;
    var rec = c.rec, g = rec.group;
    if (c.meowCd > 0) c.meowCd -= dt;
    if (c.petCd > 0) c.petCd -= dt;
    c.toiletMul = c.toiletMul || 1;

    // 被剧情隐藏/显示（story_runner 会调用 N.setVisible / N.place）
    if (c.mode === 'init') {
      c.x = rec.x; c.y = rec.y; c.z = rec.z; c.ry = rec.ry || 0;
      if (!rec.hidden) CS.setMode(c, 'sit', { time: 5 + Math.random() * 4, sub: 'wall' }); // 廿七先蹲在花墙上，过会儿跳下来逛
      else return;
    }
    if (!heldOrAttached(c)) {
      if (rec.hidden && !rec.group.visible && !c.forceShow) { return; } // 被剧情藏起来了（第 26 章之前）
    }
    rec.manual = true;

    // 数值缓慢变化
    c.hunger = clamp(c.hunger - dt * 0.0042 * c.toiletMul, 0, 100);
    c.clean = clamp(c.clean - dt * 0.0026 * c.toiletMul, 0, 100);
    var moodTarget = 58 + (c.hunger > 40 ? 18 : -16) + (c.clean > 40 ? 10 : -12) + (c.moodBoost || 0);
    c.mood = clamp(damp(c.mood, clamp(moodTarget, 5, 95), 0.06, dt) + 0, 0, 100);
    if (c.moodBoost) c.moodBoost = Math.max(0, c.moodBoost - dt * 0.6);
    if (c.mode !== 'carried' && c.mode !== 'train' && c.mode !== 'bag' && c.mode !== 'desk') {
      if (c.variant === 'grey' && curHero() !== 'fangfang') c.trust = clamp(c.trust - dt * 0.0008, 0, 100);
    }

    // 到点上厕所（固定时间：7:30 / 12:00 / 17:00 / 22:00）
    var C = XF.clock;
    if (C && C.minutes >= c.nextToiletMin && c.mode !== 'toilet' && c.mode !== 'carried' && c.mode !== 'bag' && c.mode !== 'desk' && c.mode !== 'train' && c.mode !== 'debug') {
      var homeOk = inHomeArea(c) || Math.hypot(c.x - c.spots.litter.x, c.z - c.spots.litter.z) < 34;
      if (homeOk && !(T && T.riding)) {
        c.returnMode = 'wander';
        CS.setMode(c, 'toilet'); c.toiletPhase = 0;
        c.tx = c.spots.litter.x; c.tz = c.spots.litter.z; c.target = { x: c.tx, z: c.tz };
        if (Math.hypot(P.x - c.x, P.z - c.z) < 14) tip('<b>' + c.name + '</b> 到点上厕所了，正往猫砂盆走去', 3200);
      } else c.nextToiletMin = C.minutes + 20; // 不在家就过一会儿再试
    }

    // ---------------- 各模式 ----------------
    var state = 'stand';
    if (c.debugWalk) { state = 'stand'; c.moving = true; c.speed = 1.8; rec.x = c.x; rec.y = c.y; rec.z = c.z; rec.ry = c.ry; rec.moving = true; rec.speed = 1.8; c.actor.pose = 'stand'; return; }
    switch (c.mode) {
      case 'debug': state = c.pose || 'sit'; rec.hidden = false; g.visible = true; updateTransform(c, dt); break;

      case 'sit': {
        state = c.pose || 'sit';
        c.moving = false; c.speed = 0;
        updateTransform(c, dt);
        c.idleT -= dt;
        var hour = C ? C.minutes / 60 : 12;
        if (c.idleT <= 0) {
          // R66：家猫大部分时间都在窝着睡，不再长时间钉在一处发呆
          if (inHomeArea(c) && (isNight() || Math.random() < 0.66) && c.sub !== 'upstairs') {
            CS.setMode(c, 'sleep', { time: 32 + Math.random() * 28, sub: c.sub });
          } else if ((isNight() || Math.random() < 0.22) && c.sub !== 'upstairs') {
            CS.setMode(c, inHomeArea(c) ? 'sleep' : 'sit', { time: 16 + Math.random() * 14, sub: c.sub });
          } else if (c.sub === 'upstairs') {
            if (Math.random() < 0.45) { CS.setMode(c, 'sleep', { time: 12 + Math.random() * 8, sub: c.sub }); }
            else { gotoDownstairs(c); }
          } else if (inHomeArea(c) && isNight()) {
            CS.setMode(c, 'sleep', { time: 22 + Math.random() * 16, sub: c.sub });
          } else CS.setMode(c, 'wander', { idle: 0.3 });
        }
        break;
      }
      case 'sleep': {
        state = 'sleep';
        c.moving = false; c.speed = 0;
        updateTransform(c, dt);
        c.idleT -= dt;
        if (c.idleT <= 0) {
          if (c.sub === 'upstairs') gotoDownstairs(c);
          else if (inHomeArea(c) && Math.random() < 0.62) c.idleT = 26 + Math.random() * 30;
          else if (isNight() && Math.random() < 0.65) c.idleT = 20 + Math.random() * 22;
          else {
            c.actor.purr();
            CS.setMode(c, 'wander', { idle: 1.2 + Math.random() * 2 });
            if (Math.hypot(P.x - c.x, P.z - c.z) < 12) meow(c);
          }
        }
        break;
      }
      case 'wander': {
        // 路径（二楼探索）
        if (c.path) {
          state = 'stand';
          var wp = c.path[c.pathIdx];
          if (!wp) { var cb = c.arriveCb; c.path = null; if (cb) cb(); break; }
          c.tx = wp.x; c.tz = wp.z;
          var dpx = c.tx - c.x, dpz = c.tz - c.z, dp = Math.hypot(dpx, dpz);
          if (dp < 0.16) { c.pathIdx++; if (wp.y !== undefined) { c.y = wp.y; } c.stuckT = 0; break; }
          var spP = c.variant === 'grey' ? 1.5 : 1.45;
          walkTo(c, dt, spP);
          if (wp.y !== undefined && dp < 1.4) { c.y = lerp(c.y, wp.y, 1 - Math.exp(-8 * dt)); c.rec.y = c.y; c.noGround = true; }
          else c.noGround = false;
          if (c.stuckT > 1.2) { c.pathAbortT += dt; }
          if (c.pathAbortT > 1.5 || c.stuckT > 3.0) {
            c.path = null; c.noGround = false; c.stuckT = 0; c.pathAbortT = 0; c.sub = ''; CS.setMode(c, 'wander', { idle: 0.5 });
          }
          updateTransform(c, dt);
          break;
        }
        if (c.moving) {
          state = 'stand';
          var spW = (c.toDen ? 1.4 : (c.variant === 'grey' ? 1.45 : 1.22)) * (c.mood < 30 ? 0.8 : 1);
          var arrived = walkTo(c, dt, spW);
          updateTransform(c, dt);
          if (arrived) {
            c.moving = false; c.speed = 0;
            if (c.toDen) { c.toDen = false; CS.setMode(c, 'sleep', { time: 12 + Math.random() * 8 }); break; }
            // 刚走到后门口：接着往客厅里走
            if (c.sub === 'indoor' && inYard(c, c.x, c.z) && c.spots.roamIndoor && c.spots.roamIndoor.length) {
              if (pickRoamTarget(c)) { c.moving = true; break; }
              c.sub = ''; CS.setMode(c, 'wander', { idle: 0.5 }); break;
            }
            // 从屋里出来 → 走到院子
            if (c.sub === 'leaving') {
              if (inYard(c, c.x, c.z)) { c.sub = ''; CS.setMode(c, 'wander', { idle: 0.5 }); }
              else { c.tx = c.spots.doorOut.x; c.tz = c.spots.doorOut.z; c.moving = true; }
              break;
            }
            if (c.sub === 'wall') c.sub = '';
            var r = Math.random();
            if (r < 0.42) CS.setMode(c, 'sit', { time: 3.5 + Math.random() * 5 });
            else if (r < 0.55) CS.setMode(c, 'sleep', { time: 9 + Math.random() * 8 });
            else c.idleT = 1 + Math.random() * 2.5;
          } else if (c.stuckT > 2.2) {
            c.moving = false; c.speed = 0; c.target = null; c.stuckT = 0;
            if ((c.sub === 'indoor' || c.sub === 'leaving') && c.spots.doorOut) {
              c.sub = 'leaving'; c.tx = c.spots.doorOut.x; c.tz = c.spots.doorOut.z; c.moving = true;
              if (Math.hypot(c.x - c.tx, c.z - c.tz) < 0.5) { c.sub = ''; CS.setMode(c, 'wander', { idle: 0.4 }); }
            } else CS.setMode(c, 'wander', { idle: 0.4 });
          }
          break;
        }
        state = 'sit';
        c.idleT -= dt;
        if (c.idleT <= 0) {
          if (c.sub === 'indoor') {
            // 已在屋里：继续逛客厅/厨房；偶尔出门回院子
            if (inYard(c, c.x, c.z) && c.spots.doorIn) { c.tx = c.spots.doorIn.x; c.tz = c.spots.doorIn.z; c.moving = true; c.speed = 1.2; updateTransform(c, dt); break; }
            if (Math.random() < 0.22 && c.spots.doorOut) { c.sub = 'leaving'; c.tx = c.spots.doorOut.x; c.tz = c.spots.doorOut.z; c.moving = true; updateTransform(c, dt); break; }
            if (pickRoamTarget(c)) { c.moving = true; updateTransform(c, dt); break; }
            c.sub = ''; c.idleT = 1; updateTransform(c, dt); break;
          }
          // 偶发：廿七溜进客厅 / 上楼巡视
          if (c.id === 'cat_q' && !c.sub && inYard(c, c.x, c.z) && Math.random() < 0.16) {
            if (Math.random() < 0.4) { tryGoUpstairs(c); updateTransform(c, dt); break; }
            if (c.spots.doorIn && c.spots.roamIndoor && c.spots.roamIndoor.length) {
              c.sub = 'indoor'; c.tx = c.spots.doorIn.x; c.tz = c.spots.doorIn.z; c.moving = true; updateTransform(c, dt); break;
            }
          }
          if (pickRoamTarget(c)) { c.moving = true; c.toDen = false; }
          else c.idleT = 1.5;
        }
        updateTransform(c, dt);
        break;
      }
      case 'outWander': {
        if (c.moving) {
          state = 'stand';
          var okArr = walkTo(c, dt, c.variant === 'grey' ? 1.55 : 1.3);
          updateTransform(c, dt);
          if (okArr) {
            c.moving = false; c.speed = 0;
            var rr = Math.random();
            if (rr < 0.4) CS.setMode(c, 'wait'); else c.idleT = 1 + Math.random() * 2.2;
            c.autoWander = true;
            if (c.mode === 'wait') break;
          } else if (c.stuckT > 2.0) { c.moving = false; c.speed = 0; c.target = null; c.idleT = 0.6; }
          break;
        }
        state = 'stand';
        c.idleT -= dt;
        if (c.idleT <= 0) {
          if (Math.hypot(P.x - c.x, P.z - c.z) > 17 && !(T && T.riding)) { CS.setMode(c, 'wait'); break; }
          if (pickRoamTarget(c)) c.moving = true; else c.idleT = 1.2;
        }
        updateTransform(c, dt);
        break;
      }
      case 'wait': {
        // 在外面停着等主人（来回张望 + 偶尔喵一声）
        state = 'sit';
        c.moving = false; c.speed = 0;
        updateTransform(c, dt);
        var dp2 = Math.hypot(P.x - c.x, P.z - c.z);
        var wantRy = dp2 < 40 ? Math.atan2(P.x - c.x, P.z - c.z) : c.ry;
        c.ry = lerpAng(c.ry, wantRy, 1 - Math.exp(-2.5 * dt));
        c.waitMeowT -= dt;
        if (c.waitMeowT <= 0) { c.waitMeowT = 6 + Math.random() * 5; if (dp2 < 38 && dp2 > 4 && !(T && T.riding)) meow(c); }
        c.waitT += dt;
        if (c.anchorMode === 'player') { if (dp2 < 3.0) CS.setMode(c, 'follow'); break; }
        if (dp2 < 22 && c.anchorMode !== 'player' && !(T && T.riding) && c.autoWander) { CS.setMode(c, 'outWander'); c.idleT = 1.5 + Math.random() * 2; }
        else if (dp2 > 40 && c.autoWander) { c.autoWander = false; }
        break;
      }
      case 'follow': {
        // 牵引跟随（遛猫）
        state = 'stand';
        var pAng = (P.actor && P.actor.group) ? P.actor.group.rotation.y : (P.yaw || 0);
        var side2 = c.id === 'cat_q' ? 1 : -1;
        var lx2 = side2 * 0.62, lz2 = -0.95;
        var wantX = P.x + lx2 * Math.cos(pAng) + lz2 * Math.sin(pAng);
        var wantZ = P.z - lx2 * Math.sin(pAng) + lz2 * Math.cos(pAng);
        var ddx = wantX - c.x, ddz = wantZ - c.z, dd = Math.hypot(ddx, ddz);
        var distP = Math.hypot(P.x - c.x, P.z - c.z);
        if (distP > 30 || Math.abs(P.y - c.y) > 8) { snapToPlayer(c); }
        c.tx = wantX; c.tz = wantZ;
        if (dd > 0.55) {
          var spF = dd > 5 ? 5.4 : dd > 2.4 ? 3.6 : 2.0;
          if (c.variant !== 'grey') spF *= 0.93;
          // 离太远（牵引绳绷紧）→ 停下来等 / 喵
          if (distP > 4.6) {
            if (!c.sitWait) { c.sitWait = true; c.meowWaitT = 0; }
            c.moving = false; c.speed = 0;
            c.ry = lerpAng(c.ry, Math.atan2(P.x - c.x, P.z - c.z), 1 - Math.exp(-5 * dt));
            state = 'sit';
            c.meowWaitT += dt;
            if (c.meowWaitT > 2.2 && c.meowCd <= 0) { meow(c); c.meowWaitT = 0; if (distP < 20) tip('<b>' + c.name + '</b> 停下脚步喵了一声，在等你回来牵它', 2600); }
          } else {
            if (c.sitWait && distP < 3.2) c.sitWait = false;
            if (!c.sitWait) { walkTo(c, dt, spF); updateTransform(c, dt); }
          }
        } else { c.moving = false; c.speed = 0; state = 'sit'; c.sitWait = false; }
        if (!c.moving) updateTransform(c, dt);
        // 玩家在空铁里由 train 模式接管，这里不处理
        break;
      }
      case 'carried': {
        state = 'carried';
        c.moving = false; c.speed = 0;
        var pg = P.actor && P.actor.group;
        var ang = pg ? pg.rotation.y : (P.yaw || 0);
        var sideC = c.id === 'cat_q' ? 0.36 : -0.36;
        var lxc = sideC, lyc = 0.44 + Math.sin((P.speed || 0) > 5.2 ? performance.now() * 0.016 : performance.now() * 0.004) * 0.022, lzc = 0.34;
        var wx2 = P.x + lxc * Math.cos(ang) + lzc * Math.sin(ang);
        var wz2 = P.z - lxc * Math.sin(ang) + lzc * Math.cos(ang);
        c.x = wx2; c.z = wz2; c.y = P.y + lyc; c.ry = ang;
        rec.x = c.x; rec.y = c.y; rec.z = c.z; rec.ry = c.ry;
        rec.moving = false; rec.speed = 0;
        c.actor.update(dt, { speed: 0, state: 'carried' });
        rec.group.position.set(c.x, c.y, c.z); rec.group.rotation.y = c.ry;
        if (rec.sprite) rec.sprite.visible = false;
        return;
      }
      case 'toilet': {
        if (c.toiletPhase === 0) {
          state = 'stand';
          var lx3 = c.spots.litter.x, lz3 = c.spots.litter.z + 0.62;
          c.tx = lx3; c.tz = lz3;
          if (walkTo(c, dt, 1.5)) { c.toiletPhase = 1; c.toiletDoing = 4.6; c.speed = 0; c.moving = false; c.ry = Math.PI; }
          else if (c.stuckT > 3.0) { c.nextToiletMin = (C ? C.minutes : 0) + 45; CS.setMode(c, 'wander', { idle: 0.5 }); }
          updateTransform(c, dt);
        } else if (c.toiletPhase === 1) {
          state = 'toilet'; c.moving = false; c.speed = 0;
          updateTransform(c, dt);
          c.toiletDoing -= dt;
          if (c.toiletDoing <= 0) { c.toiletPhase = 2; c.toiletDoing = 1.1; c.actor.purr(); sfx('step'); }
        } else {
          state = 'stand'; c.moving = false; c.speed = 0;
          updateTransform(c, dt);
          c.toiletDoing -= dt;
          if (c.toiletDoing <= 0) {
            c.clean = 100; c.mood = clamp(c.mood + 6, 0, 100);
            c.nextToiletMin = (C ? C.minutes : 0) + 240 + Math.random() * 120;
            if (Math.hypot(P.x - c.x, P.z - c.z) < 16) tip('<b>' + c.name + '</b> 上完厕所，认真地埋好了猫砂', 3000);
            CS.setMode(c, 'wander', { idle: 0.5 });
            if (C && C.minutes >= c.nextToiletMin) c.nextToiletMin = nextToiletSlot();
          }
        }
        break;
      }
      case 'play': {
        state = 'play';
        c.playT -= dt;
        var P2 = XF.player;
        c.ry = lerpAng(c.ry, Math.atan2(P2.x - c.x, P2.z - c.z), 1 - Math.exp(-6 * dt));
        // 原地扑腾上下小跳
        c.x += Math.sin(c.actor.t * 3) * 0.4 * dt; c.z += Math.cos(c.actor.t * 2.4) * 0.4 * dt;
        updateTransform(c, dt);
        if (c.playT <= 0) { c.moodBoost = (c.moodBoost || 0) + 12; CS.setMode(c, 'sit', { time: 2 + Math.random() * 2 }); }
        break;
      }
      case 'bag': case 'desk': {
        // 隐藏状态：不更新场景，仅等背包/课桌事件
        rec.hidden = true; g.visible = false; if (rec.sprite) rec.sprite.visible = false;
        return;
      }
      case 'train': {
        state = 'sit'; c.moving = false; c.speed = 0;
        var car = T && T.cars && (T.cars[0] || T.cars[1]);
        if (car) {
          var ry = car.rotation.y, cs = Math.cos(ry), sn = Math.sin(ry);
          var sideT = c.id === 'cat_q' ? 0.68 : -0.68;
          var lxT = sideT, lyT = 0.26, lzT = 3.55;
          c.x = car.position.x + lxT * cs + lzT * sn; c.z = car.position.z - lxT * sn + lzT * cs; c.y = car.position.y + lyT;
          c.ry = ry + Math.PI;
        }
        rec.x = c.x; rec.y = c.y; rec.z = c.z; rec.ry = c.ry;
        rec.group.position.set(c.x, c.y, c.z); rec.group.rotation.y = c.ry;
        c.actor.update(dt, { speed: 0, state: 'sit' });
        if (rec.sprite) rec.sprite.visible = false;
        return;
      }
    }

    // 同步到 N 记录 + 动画
    rec.x = c.x; rec.y = c.y; rec.z = c.z; rec.ry = c.ry;
    rec.moving = c.moving; rec.speed = c.moving ? c.speed : 0;
    if (!g.visible && (c.mode === 'wander' || c.mode === 'follow' || c.mode === 'outWander' || c.mode === 'sit' || c.mode === 'sleep' || c.mode === 'wait' || c.mode === 'toilet' || c.mode === 'play')) { g.visible = true; rec.hidden = false; }
    c.actor.pose = state; // 动画由 npc.update 统一驱动（每帧只 update 一次）
  }
  function isIndoorPos(c, x, z) { return !inYard(c, x, z) && Math.hypot(x - c.spots.home.x, z - c.spots.home.z) < 30; }

  // 二楼巡视：只有廿七（小方家），沿客厅西侧楼梯真实走一圈
  function tryGoUpstairs(c) {
    if (c.id !== 'cat_q') return;
    var UPs = upstairsPaths();
    // 先走到楼梯口（1F）再沿路径上楼
    CS.setMode(c, 'wander', { idle: 0 });
    c.sub = 'indoor';
    c.tx = UPs.up[0].x; c.tz = UPs.up[0].z; c.moving = true; c.toUpstairs = true;
    c.arriveCb = null;
  }
  function gotoDownstairs(c) {
    var UPs = upstairsPaths();
    CS.setMode(c, 'wander', { idle: 0 }); c.sub = 'upstairs';
    startPath(c, UPs.down, function () { c.sub = ''; CS.setMode(c, 'wander', { idle: 1 + Math.random() * 2 }); }, 'down');
  }

  // 当走到楼梯口且 toUpstairs → 启动路径
  function upstairsHook(c, dt) {
    if (!c.toUpstairs) return false;
    var UPs = upstairsPaths();
    var s0 = UPs.up[0];
    if (Math.hypot(c.x - s0.x, c.z - s0.z) < 0.45 || c.stuckT > 2.5) {
      c.toUpstairs = false;
      if (Math.hypot(c.x - s0.x, c.z - s0.z) >= 0.45) { c.sub = ''; return false; }
      c.sub = 'upstairs'; c.idleT = 0;
      startPath(c, UPs.up, function () {
        // 到二楼走廊 → 进小方/方琪房间附近趴一会儿
        CS.setMode(c, 'sit', { time: 8 + Math.random() * 8, sub: 'upstairs' });
      }, 'up');
      return true;
    }
    return false;
  }

  // ---------- 全局更新 ----------
  CS.init = function (scene) {
    if (CS.inited) return;
    CS.scene = scene; CS.inited = true;
    buildSpots();
    injectStyle();
    // 廿七已由 boot spawnNPCs 生成；小老虎在方方家前院生成
    var A = anchors();
    var tgx = A.ffx + 4.5, tgz = A.ZC - 21;
    if (!XF.actors.npc.get('cat_tiger')) {
      try {
        XF.actors.npc.spawn(scene, 'cat_tiger', tgx, tgz, { cat: true, label: '小老虎', variant: 'grey', threeLeg: false, ry: 2.6, hidden: true, noLabel: true, y: groundRef(tgx, tgz, 0.5) });
      } catch (e) { console.error('[cat] spawn tiger', e); }
    }
    buildSpots();
    var q = addCat('cat_q', '廿七', 'orange');
    var t = addCat('cat_tiger', '小老虎', 'grey');
    // 猫不显示头顶名字牌；显隐完全交给剧情章节（廿七第26章，小老虎第二部后期）
    [q, t].forEach(function (c) {
      if (!c) return;
      c.rec.manual = true; c.rec.noLabel = true;
      if (c.rec.sprite) { c.rec.sprite.position.y = 0.95; c.rec.sprite.visible = false; }
      if (c.rec.actor && c.rec.actor.shadow) c.rec.actor.shadow.material.opacity = 0.62;
      c.x = c.rec.x; c.y = c.rec.y; c.z = c.rec.z; c.ry = c.rec.ry || 0;
    });
    if (q) { q.spots.wall = { x: -548 + (A.hx + 560), z: 1014 + (A.ZC - 1000) }; }
    buildProps(scene);
    printGroup = new THREE.Group(); printGroup.name = 'catPawPrints'; scene.add(printGroup);
    ensureRope(scene); ensureDeskTail(scene);
    ensurePhoneHook(); buildChip();
    // 课桌交互点（把猫从课桌里抱出来）
    try {
      if (XF.game && XF.game.registerInteractable) {
        XF.game.registerInteractable({
          id: 'cat_desk_out', interior: 'classroom', r: 3.0, label: '把猫从课桌里抱出来',
          enabled: false,
          getPos: function () { var d = deskWorld(); return d ? { x: d.x, y: d.y, z: d.z } : null; },
          action: function () {
            for (var i = 0; i < CS.order.length; i++) { var c = CS.cats[CS.order[i]]; if (c && c.mode === 'desk') { CS.act.fromDesk(c); return; } }
          }
        });
      }
    } catch (e2) { console.warn('[cat] desk interactable', e2); }
    // 调试场景
    try { parseDebugScene(); } catch (e3) { console.warn('[cat] debug scene', e3); }
  };

  CS.update = function (dt) {
    if (!CS.inited) return;
    if (dt > 0.1) dt = dt * 0.5; // 卡顿帧别让猫瞬移
    var G = XF.game, mode = G ? G.mode : 'loading';
    if (mode === 'loading' || mode === 'title') return;
    ensurePhoneHook();
    var P = XF.player, T = XF.world && XF.world.transit;
    if (!P) return;
    // 双主角切换：手里抱着的/牵着的猫会留在原来那位主角身边（不跟着瞬移）
    var heroNow = curHero();
    if (CS._lastHero && CS._lastHero !== heroNow) {
      for (var hi = 0; hi < CS.order.length; hi++) {
        var hc = CS.cats[CS.order[hi]]; if (!hc) continue;
        if (hc.mode === 'carried' || hc.mode === 'follow') {
          if (inHomeArea(hc)) CS.setMode(hc, 'wander', { idle: 0.6 }); else CS.setMode(hc, 'outWander');
          meow(hc);
        }
      }
    }
    CS._lastHero = heroNow;
    // 空铁上下车联动
    var riding = !!(T && T.riding);
    if (riding && !CS._prevRiding) {
      for (var i = 0; i < CS.order.length; i++) {
        var c0 = CS.cats[CS.order[i]]; if (!c0) continue;
        if (c0.mode === 'carried' || c0.mode === 'follow' || c0.mode === 'bag') {
          c0.trainPrev = c0.mode;
          yaw_handleTrainBoard(c0);
        }
      }
    } else if (!riding && CS._prevRiding) {
      for (var j = 0; j < CS.order.length; j++) {
        var c1 = CS.cats[CS.order[j]]; if (!c1) continue;
        if (c1.mode === 'train') {
          if (c1.trainPrev === 'bag') { CS.setMode(c1, 'bag'); }
          else { snapToPlayer(c1); CS.setMode(c1, 'follow'); meow(c1); toast('<b>' + c1.name + '</b> 也跟着下车啦'); }
        }
      }
    }
    CS._prevRiding = riding;

    var debugActive = !!CS.debugCam;
    for (var k = 0; k < CS.order.length; k++) {
      var c = CS.cats[CS.order[k]]; if (!c) continue;
      try {
        if (c.mode === 'wander' && c.toUpstairs) { if (upstairsHook(c, dt)) { /* path started */ } }
        updateCat(c, dt);
        // 沙滩脚印
        if (c.moving && c.mode !== 'train' && c.mode !== 'debug') {
          var dsx = c.x - c.fpX, dsz = c.z - c.fpZ, stepD = Math.hypot(dsx, dsz);
          c.stepAcc += stepD; c.fpX = c.x; c.fpZ = c.z;
          var stride = c.threeLeg ? 0.3 : 0.27;
          if (c.stepAcc > stride && onSand(c.x, c.z)) {
            c.stepAcc = 0; c.stepSide = -c.stepSide;
            var px = c.x + Math.cos(c.ry) * 0.075 * c.stepSide, pz = c.z - Math.sin(c.ry) * 0.075 * c.stepSide;
            spawnPawPrint(px, pz, c.ry + (Math.random() - 0.5) * 0.25, c.variant === 'grey' ? 1.12 : 1.0);
          }
        }
      } catch (err) { if (!CS._errShown) { CS._errShown = true; console.error('[cat] update', c.id, err); } }
      // 猫的名字牌按猫的体型缩小（N.update 默认按 NPC 放大）
      var spr = c.rec.sprite;
      if (spr && spr.visible) {
        var sd2 = Math.hypot(P.x - c.x, P.z - c.z);
        var scs = clamp(1.0 - sd2 * 0.018, 0.5, 1.0);
        spr.scale.set(scs * 0.92, scs * 0.24, 1); spr.position.y = 0.97;
      }
    }
    updatePrints(dt);
    // 牵引绳
    var lc = null; for (var m2 = 0; m2 < CS.order.length; m2++) { var cc = CS.cats[CS.order[m2]]; if (cc && cc.mode === 'follow' && !riding) { lc = cc; break; } }
    if (lc) {
      var ang = (P.actor && P.actor.group) ? P.actor.group.rotation.y : (P.yaw || 0);
      var hx2 = P.x + 0.3 * Math.cos(ang) + 0.2 * Math.sin(ang), hz2 = P.z - 0.3 * Math.sin(ang) + 0.2 * Math.cos(ang);
      var taut = Math.hypot(P.x - lc.x, P.z - lc.z) > 3.2;
      updateRope(true, hx2, P.y + 0.52, hz2, lc.x, lc.y + 0.46 - (taut ? 0.05 : 0.13), lc.z);
    } else updateRope(false);
    // 课桌尾巴 + 课桌交互点
    var deskCat = null; for (var d3 = 0; d3 < CS.order.length; d3++) { var dc = CS.cats[CS.order[d3]]; if (dc && dc.mode === 'desk') { deskCat = dc; break; } }
    updateDeskTail(performance.now() * 0.001, !!deskCat, deskCat ? deskCat.id : '');
    var deskIt = XF.game && XF.game.getInteractable && XF.game.getInteractable('cat_desk_out');
    if (deskIt) { deskIt.enabled = !!deskCat && !!(XF.world.interiors && XF.world.interiors.current && XF.world.interiors.current.id === 'classroom'); if (deskCat) deskIt.label = '把' + deskCat.name + '从课桌里抱出来'; }
    // 课桌里偶尔传出一声闷闷的喵
    if (deskCat && XF.world.interiors && XF.world.interiors.current && XF.world.interiors.current.id === 'classroom') {
      deskCat.deskMeowT = (deskCat.deskMeowT || 0) - dt;
      if (deskCat.deskMeowT <= 0) { deskCat.deskMeowT = 5 + Math.random() * 4; var dw = deskWorld(); if (dw && Math.hypot(P.x - dw.x, P.z - dw.z) < 9 && XF.clock && XF.clock.minutes < 1440) meow(deskCat); }
    }
    // HUD 小条
    CS._chipT -= dt; if (CS._chipT <= 0) { CS._chipT = 0.35; try { updateChip(); } catch (e4) { } }
    // 低数值提醒
    for (var q4 = 0; q4 < CS.order.length; q4++) {
      var qc = CS.cats[CS.order[q4]]; if (!qc) continue;
      qc._warnT = (qc._warnT || 0) - dt;
      if (qc._warnT <= 0 && (qc.mode === 'wander' || qc.mode === 'sit' || qc.mode === 'outWander') && Math.hypot(P.x - qc.x, P.z - qc.z) < 10) {
        if (qc.hunger < 22) { qc._warnT = 25; meow(qc); tip('<b>' + qc.name + '</b> 饿得喵喵叫——给它喂点猫粮吧', 3000); }
        else if (qc.clean < 22) { qc._warnT = 30; tip('<b>' + qc.name + '</b> 的猫砂盆该铲了', 3000); }
      }
    }
    // 调试机位（在 tick 里才不会被 P.updateCamera 覆盖，见 CS.tick）
  };
  function yaw_handleTrainBoard(c) {
    CS.setMode(c, 'train');
    if (c.trainPrev === 'bag') { /* 背包里跟着上车 */ }
    else { toast('<b>' + c.name + '</b> 跟着你跳上了空铁，乖乖坐在车厢里看风景'); }
  }

  // 每帧（在 P.update 之后）处理 E 互动提示 + H 面板 + 调试机位
  CS.tick = function (dt) {
    if (!CS.inited) return;
    var P = XF.player, I = XF.input, G = XF.game, H = hud();
    if (!P || !I || !G) return;
    // 调试机位
    if (CS.debugCam) {
      var cam = XF.engine && XF.engine.camera;
      if (cam) {
        cam.position.set(CS.debugCam.pos.x, CS.debugCam.pos.y, CS.debugCam.pos.z);
        cam.lookAt(CS.debugCam.look.x, CS.debugCam.look.y, CS.debugCam.look.z);
        if (Math.abs(cam.fov - (CS.debugCam.fov || 44)) > 0.1) { cam.fov = CS.debugCam.fov || 44; cam.updateProjectionMatrix(); }
      }
      if (CS.debugWalk) {
        var dc = CS.cats[CS.debugWalk.id]; if (dc) {
          var a = (performance.now() * 0.00045) % 6.283;
          dc.x = CS.debugWalk.cx + Math.cos(a) * CS.debugWalk.r; dc.z = CS.debugWalk.cz + Math.sin(a) * CS.debugWalk.r;
          dc.ry = Math.atan2(-Math.sin(a), Math.cos(a));
          dc.y = groundRef(dc.x, dc.z, dc.y + 0.3); dc.rec.x = dc.x; dc.rec.y = dc.y; dc.rec.z = dc.z; dc.rec.ry = dc.ry;
          dc.moving = true; dc.speed = 1.8;
        }
      }
    }
    if (CS.panelOpen) return;
    if (G.mode !== 'play') return;
    if (P.hidden) return;
    if (XF.world && XF.world.interiors && XF.world.interiors.current && XF.world.interiors.current.id === 'classroom') { /* 教室也能互动 */ }
    // H：猫咪档案
    if (I.just && I.just['KeyH']) { I.just['KeyH'] = false; CS.openOverview(); return; }
    // 空铁乘坐中不弹猫互动
    var T = XF.world && XF.world.transit; if (T && T.riding) return;
    // 靠近猫 → E 互动
    var best = null, bd = 1e9;
    for (var i = 0; i < CS.order.length; i++) {
      var c = CS.cats[CS.order[i]]; if (!c) continue;
      if (c.mode === 'carried' || c.mode === 'bag' || c.mode === 'desk' || c.mode === 'train' || c.mode === 'debug') continue;
      if (!c.rec.group.visible) continue;
      var d = Math.hypot(P.x - c.x, P.z - c.z);
      if (d < 2.6 && Math.abs(P.y - c.y) < 2.2 && d < bd) { bd = d; best = c; }
    }
    CS.nearCat = best;
    if (best && H) {
      var lab = H._iLabel, other = null;
      try { other = G.nearestInteractable ? G.nearestInteractable() : null; } catch (e5) { other = null; }
      var otherLab = other ? (other.label || '') : '';
      if (!other) otherLab = '';
      if ((!other || /上车|下车/.test(otherLab)) && !(lab && /上车|下车|站/.test(lab))) {
        H.showInteract('和' + best.name + '互动（E）');
        if (I.just && (I.just['KeyE'] || (I.wasPressed && I.wasPressed('interact')))) {
          I.just['KeyE'] = false;
          CS.openMenu(best);
        }
      }
    }
  };

  // ---------- 调试场景（URL：?test=1&ignoreLast=1&catscene=xxx） ----------
  function parseDebugScene() {
    var q = {};
    try { location.search.replace(/[?&]([^=&]+)=?([^&]*)/g, function (m, k, v) { q[k] = decodeURIComponent(v || '1'); }); } catch (e) { }
    if (!q.catscene) return;
    CS.debug.scene = q.catscene;
    setTimeout(function () { setupDebugScene(q.catscene, q); }, 80);
  }
  function setupDebugScene(sc, q) {
    var P = XF.player, c = CS.cats[q.catwho === 'cat_tiger' ? 'cat_tiger' : 'cat_q'];
    if (!P || !c) return;
    CS.debug.on = true;
    var A = anchors();
    function setCam(cat, ox, oy, oz, fov) {
      CS.debugCam = { pos: { x: cat.x + ox, y: cat.y + oy, z: cat.z + oz }, look: { x: cat.x, y: cat.y + 0.42, z: cat.z }, fov: fov || 42 };
    }
    function stageCat(cat, x, z, ry) {
      CS.setMode(cat, 'debug', { pose: 'stand' }); cat.debug = true;
      cat.x = x; cat.z = z; cat.y = groundRef(x, z, 0.6); cat.ry = ry || 0; cat.rec.x = x; cat.rec.z = z; cat.rec.y = cat.y; cat.rec.ry = cat.ry;
    }
    var stageX = A.hx + 9.5, stageZ = A.ZC + 22.5;
    if (sc === 'front' || sc === 'side' || sc === 'back' || sc === 'q' || sc === 'close' || sc === 'sit' || sc === 'sleep' || sc === 'walk' || sc === 'tiger' || sc === 'tigerfront' || sc === 'tigerside') {
      if (sc.indexOf('tiger') === 0) {
        c = CS.cats['cat_tiger'];
        stageX = A.ffx + 2.5; stageZ = A.ZC - 24; // 方方家前院
      }
      try { var rb0 = document.getElementById('regionBanner'); if (rb0) rb0.style.display = 'none'; var qb0 = document.getElementById('questBox'); if (qb0) qb0.style.display = 'none'; } catch (e0) { }
      stageCat(c, stageX, stageZ, 0);
      P.teleport(stageX - 9, 0.3, stageZ + 9, 0);
      if (sc === 'q') { CS.setMode(c, 'debug', { pose: 'stand' }); c.ry = 0.6; c.rec.ry = 0.6; setCam(c, 1.75, 0.64, 2.25, 36); }
      else if (sc === 'front' || sc === 'tigerfront') setCam(c, 0.26, 0.50, 2.55, 34);
      else if (sc === 'side' || sc === 'tigerside') setCam(c, 2.55, 0.50, 0.38, 34);
      else if (sc === 'back') setCam(c, -0.95, 0.66, -2.35, 36);
      else if (sc === 'close') setCam(c, 0.58, 0.52, 1.45, 34);
      else if (sc === 'sit') { CS.setMode(c, 'debug', { pose: 'sit' }); c.ry = 0.45; c.rec.ry = 0.45; setCam(c, 1.65, 0.58, 2.0, 36); }
      else if (sc === 'sleep') { CS.setMode(c, 'debug', { pose: 'sleep' }); c.ry = 0.7; c.rec.ry = 0.7; setCam(c, 1.7, 0.62, 1.95, 36); }
      else if (sc === 'walk') { CS.setMode(c, 'wander', { idle: 0 }); c.debugWalk = true; CS.debugWalk = { id: c.id, cx: stageX, cz: stageZ, r: 2.4 }; setCam(c, 3.4, 0.8, 3.4, 38); }
      CS.debugCam.look.x = c.x; CS.debugCam.look.z = c.z; CS.debugCam.follow = c.id; CS.debugCam.off = { x: CS.debugCam.pos.x - c.x, y: CS.debugCam.pos.y - c.y, z: CS.debugCam.pos.z - c.z };
      return;
    }
    if (sc === 'menu' || sc === 'panel') {
      // 站在廿七旁边打开面板
      var qc = CS.cats['cat_q'];
      qc.x = A.hx + 11; qc.z = A.ZC + 20; qc.y = groundRef(qc.x, qc.z, 0.5);
      CS.setMode(qc, 'sit', { time: 60 });
      P.teleport(qc.x + 1.1, qc.y + 0.05, qc.z + 1.2, Math.PI, true); P.snapCamera && P.snapCamera();
      setTimeout(function () { if (sc === 'menu') CS.openMenu(qc); else CS.openOverview(); }, 400);
      return;
    }
    if (sc === 'beach') {
      var bx = -560, bz = 1240;
      P.teleport(bx - 8, 0.3, bz - 7, 0.2, true); P.snapCamera && P.snapCamera();
      var qc2 = CS.cats['cat_q'], tc2 = CS.cats['cat_tiger'];
      CS.setMode(qc2, 'outWander'); qc2.x = bx - 1.2; qc2.z = bz; qc2.y = groundRef(qc2.x, qc2.z, 0.3); qc2.outAnchor = { x: bx - 0.5, z: bz }; qc2.idleT = 0.1; qc2.rec.x = qc2.x; qc2.rec.z = qc2.z;
      CS.setMode(tc2, 'outWander'); tc2.x = bx + 1.6; tc2.z = bz + 0.6; tc2.y = groundRef(tc2.x, tc2.z, 0.3); tc2.outAnchor = { x: bx + 1.2, z: bz + 0.3 }; tc2.idleT = 0.1; tc2.rec.x = tc2.x; tc2.rec.z = tc2.z;
      CS.debugCam = { pos: { x: bx + 2.4, y: 1.7, z: bz - 4.4 }, look: { x: bx, y: 0.25, z: bz + 0.3 }, fov: 52 };
      // 布景：用真正运行时同一函数 spawnPawPrint 沿两条弧线铺出刚走过的梅花脚印（无头环境循环帧数少，靠它验收脚印外观）
      (function () {
        for (var ti = 0; ti < 2; ti++) {
          var cc = ti === 0 ? qc2 : tc2, sgn = ti === 0 ? 1 : -1, scale = cc.variant === 'grey' ? 1.12 : 1.0;
          for (var st = 0; st < 15; st++) {
            var f = st / 14, ox = cc.x + sgn * (0.5 + f * -3.0) + Math.sin(f * 3.1) * 0.9, oz = cc.z - 0.5 - f * 2.9;
            var side = (st % 2 === 0 ? 1 : -1);
            spawnPawPrint(ox + 0.07 * side, oz, Math.PI + 0.25 * sgn + (Math.random() - 0.5) * 0.2, scale);
          }
        }
        tc2.ry = Math.PI; tc2.rec.ry = tc2.ry; tc2.rec.y = tc2.y;
      })();
      return;
    }
    if (sc === 'bag') {
      var qc3 = CS.cats['cat_q']; CS.act.putInBag(qc3);
      setTimeout(function () { if (XF.ui.bag && XF.ui.bag.openModal) XF.ui.bag.openModal(); }, 300);
      return;
    }
    if (sc === 'desk') {
      var IW = XF.world && XF.world.interiors;
      if (IW && IW.enter) {
        IW.enter('classroom');
        var qc4 = CS.cats['cat_q']; var d = deskWorld();
        if (d) { qc4.x = P.x; qc4.z = P.z; CS.setMode(qc4, 'desk', { desk: d }); }
        var cur = IW.current; var o = cur.origin;
        P.teleport(o.x + 2.6, 0.1, o.z + 2.9, Math.PI, true);
        CS.debugCam = { pos: { x: o.x - 0.1, y: 1.55, z: o.z + 2.9 }, look: { x: o.x - 1.2, y: 0.72, z: o.z + 0.9 }, fov: 46 };
      }
      return;
    }
    if (sc === 'train') {
      var T = XF.world && XF.world.transit;
      if (T && T.stations && T.stations.length) {
        var sd = T.stations[0];
        P.teleport(sd.x, T.PLAT_Y + 0.06, sd.z, 0, true); P.hidden = false;
        var qc5 = CS.cats['cat_q']; snapToPlayer(qc5); CS.setMode(qc5, 'follow');
        T.board(sd, true); P.cameraLocked = true; P.inputLocked = true;
      }
      return;
    }
  }
  // 调试机位每帧跟随（在 tick 里处理，确保覆盖了 P.updateCamera）
  var _origTick = CS.tick;
  CS.tick = function (dt) {
    _origTick(dt);
    if (CS.debugCam && CS.debugCam.follow) {
      var c = CS.cats[CS.debugCam.follow]; var cam = XF.engine && XF.engine.camera;
      if (c && cam && CS.debugCam.off) {
        cam.position.set(c.x + CS.debugCam.off.x, c.y + CS.debugCam.off.y, c.z + CS.debugCam.off.z);
        cam.lookAt(c.x, c.y + 0.42, c.z);
        if (Math.abs(cam.fov - (CS.debugCam.fov || 42)) > 0.1) { cam.fov = CS.debugCam.fov || 42; cam.updateProjectionMatrix(); }
      }
    }
  };
})();