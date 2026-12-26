/* 小方趣生活 · 天空王国新城（云巅之上）
 * 一座漂在云海上的新岛：新城枢纽站（售票厅 / 闸机 / 扶梯 / 站台 / 新生号）、
 * 云巅之光酒店（大堂 / 504）、新生纪纪念馆、观云台与透明观光电梯、站前广场与云上街道。
 * 全部几何/贴图程序化生成；站内商店可直接进菜单买东西，买完拿在手上，按 G 递给别人。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util, W = XF.world;

  var S = {
    x: 6200, y: 320, z: 2400, name: '天空王国 · 新城',
    group: null, animated: [], gateOpen: false, elev: null, wasIn: false,
    dog: null, flags: {}
  };
  XF.world.skycity = S;

  // ---------- 局部坐标 → 世界坐标 ----------
  function wx(lx) { return S.x + lx; }
  function wz(lz) { return S.z + lz; }
  function wy(ly) { return S.y + (ly || 0); }
  function cbox(lx, lz, w, d, y0, y1, tag) { W.addBox(wx(lx), wz(lz), w, d, wy(y0), wy(y1), tag || 'sky'); }
  function ccircle(lx, lz, r, y0, y1, tag) { W.addCircle(wx(lx), wz(lz), r, wy(y0), wy(y1), tag || 'sky'); }

  S.contains = function (x, z) {
    var lx = x - S.x, lz = z - S.z;
    return lx > -255 && lx < 255 && lz > -222 && lz < 382;
  };
  // 剧情/玩家落位用：新城地台高度（台外返回很低，让重力把人送回广场）
  S.floorAt = function (x, z) {
    if (!S.contains(x, z)) return -80;
    return S.y + 0.06;
  };

  // ---------- 材质 ----------
  var MAT;
  function buildMats() {
    MAT = {
      white: new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.6, metalness: 0.06 }),
      white2: new THREE.MeshStandardMaterial({ color: 0xd8e0e6, roughness: 0.7, metalness: 0.04 }),
      gray: new THREE.MeshStandardMaterial({ color: 0xaeb8c1, roughness: 0.62, metalness: 0.18 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x2b3a45, roughness: 0.5, metalness: 0.3 }),
      glass: XF.world.glass.mat('pane'),
      glassDark: XF.world.glass.mat('thick'),
      gold: new THREE.MeshStandardMaterial({ color: 0xc9a45c, roughness: 0.3, metalness: 0.78 }),
      steel: new THREE.MeshStandardMaterial({ color: 0x9fb0ba, roughness: 0.34, metalness: 0.62 }),
      blue: new THREE.MeshStandardMaterial({ color: 0x2f7ea8, roughness: 0.45, metalness: 0.2 }),
      blueDeep: new THREE.MeshStandardMaterial({ color: 0x1d4f6b, roughness: 0.5, metalness: 0.2 }),
      wood: new THREE.MeshStandardMaterial({ color: 0xb08a5e, roughness: 0.8 }),
      green: new THREE.MeshStandardMaterial({ color: 0x4d7a4a, roughness: 0.9, flatShading: true }),
      green2: new THREE.MeshStandardMaterial({ color: 0x6a9a62, roughness: 0.9, flatShading: true }),
      cloud: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.72, depthWrite: false }),
      crystal: new THREE.MeshStandardMaterial({ color: 0x123a6b, roughness: 0.25, metalness: 0.4, emissive: 0x2a6cff, emissiveIntensity: 0.9, flatShading: true }),
      glowCyan: new THREE.MeshBasicMaterial({ color: 0x8fe9ff }),
      glowWarm: new THREE.MeshBasicMaterial({ color: 0xffeccb }),
      glowRed: new THREE.MeshBasicMaterial({ color: 0xff6a5a }),
      water: new THREE.MeshStandardMaterial({ color: 0x58b6d8, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.8 }),
      cloudStone: new THREE.MeshStandardMaterial({ color: 0xdde3e6, roughness: 0.96, metalness: 0.0, flatShading: true }),
      cloudStone2: new THREE.MeshStandardMaterial({ color: 0xbcc7cf, roughness: 0.97, metalness: 0.0, flatShading: true })
    };
  }

  // ---------- 小工具 ----------
  function addMesh(geo, mat, cast, recv) {
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = !!cast; m.receiveShadow = recv !== false;
    S.group.add(m); return m;
  }
  function box(lx, ly, lz, w, h, d, mat, ry) {
    var g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(wx(lx), wy(ly), wz(lz));
    return addMesh(g, mat, true, true);
  }
  function cyl(lx, ly, lz, rt, rb, h, seg, mat) {
    var g = new THREE.CylinderGeometry(rt, rb, h, seg || 16);
    g.translate(wx(lx), wy(ly), wz(lz));
    return addMesh(g, mat, true, true);
  }
  function sign(text, w, h, lx, ly, lz, ry, opt) {
    opt = opt || {};
    var cw = 1024, chh = opt.h2 || 256;
    var cv = U.canvas(cw, chh, function (ctx, cw2, chh2) {
      if (opt.bg !== 'none') {
        var gr = ctx.createLinearGradient(0, 0, 0, chh2);
        gr.addColorStop(0, opt.bg || '#f7fbfd');
        gr.addColorStop(1, opt.bg2 || opt.bg || '#e8f1f6');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, cw2, chh2);
        ctx.strokeStyle = opt.border || 'rgba(30,90,120,.35)'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, cw2 - 8, chh2 - 8);
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = opt.fg || '#0d5d7a';
      ctx.font = '900 ' + (opt.size || 96) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      ctx.fillText(text, cw2 / 2, opt.sub ? chh2 * 0.40 : chh2 * 0.52);
      if (opt.sub) {
        ctx.font = '600 ' + (opt.subSize || 38) + 'px "Microsoft YaHei",sans-serif';
        ctx.fillStyle = opt.subFg || 'rgba(20,70,95,.72)';
        ctx.fillText(opt.sub, cw2 / 2, chh2 * 0.78);
      }
    });
    var tex = U.tex(cv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: opt.bg === 'none', depthWrite: opt.bg !== 'none', toneMapped: false }));
    m.position.set(wx(lx), wy(ly), wz(lz)); m.rotation.order = 'YXZ';
    m.rotation.y = ry || 0; if (opt.rx) m.rotation.x = opt.rx;
    S.group.add(m); return m;
  }
  // 玻璃幕墙分格（程序化）
  function glassTexture() {
    var cv = U.canvas(512, 512, function (ctx, w, h) {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#6ea7c8'); g.addColorStop(0.45, '#9fc9dd'); g.addColorStop(1, '#dceef7');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.20)';
      ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(140, 0); ctx.lineTo(-70, h); ctx.lineTo(-170, h); ctx.closePath(); ctx.fill();
      for (var i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(250,253,255,.85)'; ctx.fillRect(i * 64, 0, 4, h); }
      for (var j = 0; j < 4; j++) { ctx.fillStyle = 'rgba(250,253,255,.8)'; ctx.fillRect(0, j * 128, w, 4); }
    });
    var t = U.tex(cv); t.repeat.set(8, 3); return t;
  }
  function paveTexture(base, line, n) {
    // R29：本地缓存命中就同步还原，不再每次启动重画
    var ck = 'sky_pave|' + base + '|' + line + '|' + (n || 4);
    if (XF.cache && XF.cache.restore) {
      var hit = XF.cache.restore(ck);
      if (hit) return U.tex(hit);
    }
    var cv = U.canvas(512, 512, function (ctx, w, h) {
      ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
      var r = U.rng(7311), s = w / (n || 4);
      // 仿古石板：奇数行错缝半块 + 每块独立明暗面差 + 倒角高光，不再是对齐的瓷砖网格
      for (var j = 0; j < (n || 4); j++) {
        var off = (j & 1) ? s * 0.5 : 0;
        for (var i = -1; i < (n || 4) + 1; i++) {
          var v = 186 + Math.floor(r() * 40);
          var x0 = i * s + off + 2, y0 = j * s + 2;
          ctx.fillStyle = 'rgb(' + v + ',' + (v + 1) + ',' + (v + 2) + ')';
          ctx.fillRect(x0, y0, s - 4, s - 4);
          ctx.fillStyle = 'rgba(255,255,255,.10)';
          ctx.fillRect(x0, y0, s - 4, 3);
          ctx.fillStyle = 'rgba(0,0,0,.08)';
          ctx.fillRect(x0, y0 + s - 7, s - 4, 3);
        }
      }
      ctx.strokeStyle = line; ctx.lineWidth = 2.4;
      for (var q = 0; q <= (n || 4); q++) {
        ctx.beginPath(); ctx.moveTo(0, q * s); ctx.lineTo(w, q * s); ctx.stroke();
      }
      for (var q2 = 0; q2 <= (n || 4) * 2; q2++) {
        var vx = q2 * s * 0.5; ctx.beginPath(); ctx.moveTo(vx, 0); ctx.lineTo(vx, h); ctx.stroke();
      }
    });
    if (XF.cache && XF.cache.put) XF.cache.put(ck, cv);
    return U.tex(cv);
  }

  // =====================================================================
  // 地台 + 云海边缘
  // =====================================================================
  function buildGround() {
    var t = paveTexture('#c9d3da', 'rgba(150,164,174,.55)', 4);
    t.repeat.set(40, 48);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 590), new THREE.MeshStandardMaterial({ map: t, roughness: 0.72, metalness: 0.03 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(wx(0), wy(0.02), wz(80)); floor.receiveShadow = true;
    S.group.add(floor);
    // 台体 + 底部岩体
    box(0, -1.5, 80, 500, 3, 590, MAT.white2);
    box(0, -9, 80, 470, 14, 560, new THREE.MeshStandardMaterial({ color: 0x6f7c86, roughness: 0.95 }));
    var rockMat = new THREE.MeshStandardMaterial({ color: 0x5b6873, roughness: 1, flatShading: true });
    [[0, -40, 80, 110], [-170, -34, -40, 78], [160, -36, 210, 86]].forEach(function (r) {
      var g = new THREE.ConeGeometry(r[3], 60, 9);
      g.rotateX(Math.PI); g.translate(wx(r[0]), wy(r[1]), wz(r[2]));
      addMesh(g, rockMat, false, false);
    });
    // 云海：台体下面铺一层云的海洋，站在边缘往下看是云，而不是石头
    var clMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.78, depthWrite: false });
    var clBase = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200), clMat);
    clBase.rotation.x = -Math.PI / 2; clBase.position.set(wx(0), wy(-17), wz(80)); S.group.add(clBase);
    // 云裙改成 34 团互相重叠的扁平云枕，边缘连成连续云海，而不是 14 颗看得见缝的白色鼓包
    for (var ci = 0; ci < 34; ci++) {
      var ang0 = ci / 34 * Math.PI * 2, rr = 270 + (ci % 5) * 22;
      var puff = new THREE.Mesh(new THREE.SphereGeometry(96 + (ci % 4) * 14, 12, 6), clMat);
      puff.scale.y = 0.16;
      puff.position.set(wx(Math.cos(ang0) * rr), wy(-12 - (ci % 3) * 2), wz(80 + Math.sin(ang0) * rr * 1.2));
      S.group.add(puff);
    }
    // 台缘压顶 + 青色灯带（夜里像一只发光的托盘）
    var rimB = new W.Builder();
    [[0, 297.5, 500, 5], [0, -137.5, 500, 5], [-252.5, 80, 5, 590], [252.5, 80, 5, 590]].forEach(function (e) {
      rimB.box(e[2], 0.7, e[3], wx(e[0]), wy(0.1), wz(e[1]));
    });
    var rim = rimB.mesh(MAT.white, true, true); S.group.add(rim);
    var glow = new W.Builder();
    [[0, 300, 500.8, 0.35], [0, -140, 500.8, 0.35], [-255, 80, 0.35, 590], [255, 80, 0.35, 590]].forEach(function (e) {
      glow.box(e[2], 0.16, e[3], wx(e[0]), wy(-0.22), wz(e[1]));
    });
    S.group.add(glow.mesh(MAT.glowCyan, false, false));
    // 地面碰撞（整块台面）
    cbox(0, 80, 500, 590, -2, 0, 'skyplatform');
  }

  // =====================================================================
  // 新城枢纽站
  // =====================================================================
  function buildStation() {
    // —— 站厅地面 ——
    var ft = paveTexture('#c1cbd3', 'rgba(120,140,152,.5)', 6); ft.repeat.set(14, 8);
    var hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(152, 86), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.55, metalness: 0.08 }));
    hallFloor.rotation.x = -Math.PI / 2; hallFloor.position.set(wx(0), wy(0.04), wz(-103)); hallFloor.receiveShadow = true;
    S.group.add(hallFloor);
    // 导视发光带：入口 → 闸机 → 扶梯
    [[0, -62, 0, -100], [0, -108, 0, -112]].forEach(function (g) {
      var len = Math.abs(g[3] - g[1]);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, len), new THREE.MeshBasicMaterial({ color: 0x37c8e8, transparent: true, opacity: 0.5, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(wx(g[0]), wy(0.06), wz((g[1] + g[3]) / 2)); S.group.add(m);
    });

    // —— 墙与屋盖 ——
    var walls = new W.Builder();
    walls.box(152, 16, 0.5, wx(0), wy(8), wz(-146));                 // 北墙
    walls.box(0.5, 16, 86, wx(-76), wy(8), wz(-103));                // 西墙
    walls.box(0.5, 16, 86, wx(76), wy(8), wz(-103));                 // 东墙
    walls.box(152, 6.2, 0.6, wx(0), wy(13.2), wz(-60));              // 南侧上部幕墙横梁
    walls.box(152, 1.2, 0.9, wx(0), wy(16.2), wz(-60));              // 檐口
    S.group.add(walls.mesh(MAT.white, true, true));
    // 站房三面墙体碰撞（南立面为玻璃幕墙+门洞，不封）
    cbox(0, -146, 152, 0.8, 0, 16, 'wall');
    cbox(-76, -103, 0.8, 86, 0, 16, 'wall');
    cbox(76, -103, 0.8, 86, 0, 16, 'wall');
    // 正立面：真实分格幕墙（背后是真实候车大厅，透过玻璃可见售票/闸机/候车陈设）
    var C01 = XF.world.skyC01;
    (function stationCurtain() {
      if (!C01) return;
      var F = new C01.Facade({ bx: wx(0), bz: wz(-60), ex: [1, 0], nx: [0, 1], seed: 11, frameCol: 0x9fb0ba });
      F.curtain({ u0: -75, u1: -13, y0: 0.4, y1: 15, cols: 10, rows: 3 });
      F.curtain({ u0: 13, u1: 75, y0: 0.4, y1: 15, cols: 10, rows: 3 });
      F.curtain({ u0: -13, u1: 13, y0: 5.4, y1: 15, cols: 2, rows: 2 });
      var FL = new C01.Facade({ bx: wx(-75.7), bz: wz(-103), ex: [0, 1], nx: [-1, 0], seed: 12, frameCol: 0x9fb0ba });
      FL.curtain({ u0: -42, u1: 42, y0: 0.4, y1: 15, cols: 7, rows: 3 });
      var FR = new C01.Facade({ bx: wx(75.7), bz: wz(-103), ex: [0, 1], nx: [1, 0], seed: 13, frameCol: 0x9fb0ba });
      FR.curtain({ u0: -42, u1: 42, y0: 0.4, y1: 15, cols: 7, rows: 3 });
      F.commit(S.group); FL.commit(S.group); FR.commit(S.group);
    })();
    // 蓝色发光檐带
    var fascia = new THREE.Mesh(new THREE.BoxGeometry(152.4, 0.22, 0.34), new THREE.MeshBasicMaterial({ color: 0x49c8ea }));
    fascia.position.set(wx(0), wy(15.8), wz(-59.86)); S.group.add(fascia);
    // 入口雨棚
    box(0, 10.6, -56.2, 42, 0.4, 9, MAT.white);
    box(-20, 5.4, -52.4, 0.5, 10.4, 0.5, MAT.steel);
    box(20, 5.4, -52.4, 0.5, 10.4, 0.5, MAT.steel);
    var canopyLight = new THREE.Mesh(new THREE.BoxGeometry(40, 0.06, 8.4), MAT.glowWarm);
    canopyLight.position.set(wx(0), wy(10.36), wz(-56.4)); S.group.add(canopyLight);
    // 站房时钟
    (function () {
      var cv = U.canvas(256, 256, function (ctx, w, h) {
        ctx.fillStyle = '#0d2b3a'; ctx.beginPath(); ctx.arc(128, 128, 118, 0, 6.3); ctx.fill();
        ctx.strokeStyle = '#e8f7ff'; ctx.lineWidth = 8; ctx.stroke();
        ctx.fillStyle = '#e8f7ff'; ctx.font = '900 30px "Microsoft YaHei"'; ctx.textAlign = 'center';
        ctx.fillText('新 城', 128, 240);
        ctx.strokeStyle = '#e8f7ff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128, 66); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(174, 150); ctx.stroke();
        ctx.fillStyle = '#49c8ea'; ctx.beginPath(); ctx.arc(128, 128, 8, 0, 6.3); ctx.fill();
      });
      var cl = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32), new THREE.MeshBasicMaterial({ map: U.tex(cv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }) }));
      cl.position.set(wx(0), wy(20.6), wz(-59.2)); S.group.add(cl);
      box(0, 20.6, -59.5, 7.4, 7.4, 0.4, MAT.white);
    })();
    // 立面两块信息屏
    [-40, 40].forEach(function (sx3) {
      box(sx3, 8.6, -59.9, 9.2, 5.0, 0.3, MAT.dark);
      var cv2 = U.canvas(512, 280, function (ctx, w, h) {
        ctx.fillStyle = '#082431'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#8fe9ff'; ctx.font = '900 46px "Microsoft YaHei"'; ctx.textAlign = 'center';
        ctx.fillText('新生纪 · 新城欢迎你', w / 2, 80);
        ctx.fillStyle = '#dff6ff'; ctx.font = '600 30px "Microsoft YaHei"';
        ctx.fillText('云海之上　海拔 320 米', w / 2, 150);
        ctx.fillStyle = '#7ef0b0'; ctx.font = '700 26px "Microsoft YaHei"';
        ctx.fillText('今日列车 12 班 · 全部正点', w / 2, 210);
      });
      var im = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.5), new THREE.MeshBasicMaterial({ map: U.tex(cv2, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }) }));
      im.position.set(wx(sx3), wy(8.6), wz(-59.72)); S.group.add(im);
    });
    // 入口两侧花池
    [-26, 26].forEach(function (px) {
      box(px, 0.45, -55, 6, 0.9, 4, MAT.white2);
      var g3 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 1), MAT.green);
      g3.position.set(wx(px), wy(2.4), wz(-55)); g3.scale.set(1.2, 0.9, 1.2); g3.castShadow = true; S.group.add(g3);
      ccircle(px, -55, 1.5, 0, 3.4, 'planter');
    });
    // 屋面：拱形白色壳体（沿街方向）
    var prof = [[-44, 16], [-38, 20.5], [-28, 24.2], [-15, 26.6], [0, 27.4], [15, 26.6], [28, 24.2], [38, 20.5], [44, 16]];
    var shape = new THREE.Shape();
    shape.moveTo(prof[0][0], prof[0][1]);
    for (var pi = 1; pi < prof.length; pi++) shape.lineTo(prof[pi][0], prof[pi][1]);
    shape.lineTo(44, 15.4); shape.lineTo(-44, 15.4); shape.closePath();
    var roofGeo = new THREE.ExtrudeGeometry(shape, { depth: 152, bevelEnabled: false, steps: 1 });
    roofGeo.rotateY(Math.PI / 2); roofGeo.translate(wx(-76), wy(0), wz(-103));
    var roof = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ color: 0xfbfcfd, roughness: 0.55, metalness: 0.12, emissive: 0xaebfca, emissiveIntensity: 0.28 }));
    roof.receiveShadow = true; S.group.add(roof);
    // 屋盖横向肋
    (function () {
      var b = new W.Builder(), ribMat = MAT.white2;
      for (var x = -72; x <= 72; x += 8) {
        for (var k = 0; k < prof.length - 1; k++) {
          var p0 = prof[k], p1 = prof[k + 1];
          var mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
          var len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
          var ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
          var g = new THREE.BoxGeometry(0.34, 0.34, len);
          g.rotateX(-0 + 0); g.rotateZ(0);
          g.rotateY(0); g.rotateX(ang);
          g.translate(wx(x), wy(my + 0.3), wz(-103 - mx));
          b.geoms.push(g);
        }
      }
      S.group.add(b.mesh(ribMat, true, false));
    })();

    // —— 进站门洞 + 站名牌 + 门柱 ——
    box(0, 0.35, -60, 52, 0.7, 2.4, MAT.white);
    box(-25, 6.5, -60, 2.4, 13, 2.2, MAT.white);
    box(25, 6.5, -60, 2.4, 13, 2.2, MAT.white);
    cbox(-25, -60, 2.4, 2.4, 0, 13, 'col');
    cbox(25, -60, 2.4, 2.4, 0, 13, 'col');
    sign('天空王国新城枢纽站', 34, 4.2, 0, 17.6, -59.4, 0, { size: 116, sub: 'TIANKONG NEW CITY HUB STATION', subSize: 40, subFg: 'rgba(20,70,95,.7)' });
    // 进站真门洞：门套 + 两侧贴墙门扇，直通站厅
    (function stationEntrance() {
      if (!C01) return;
      var FE = new C01.Facade({ bx: wx(0), bz: wz(-60), ex: [1, 0], nx: [0, 1], seed: 14, frameCol: 0x9fb0ba });
      FE.openDoor({ u: 0, dw: 12, dh: 5.0, doorCol: 0x3f5b6e });
      FE.commit(S.group);
    })();

    // —— 售票机（左侧）——
    var tmB = new W.Builder();
    for (var ti = 0; ti < 4; ti++) {
      var tx = -36 + ti * 7;
      tmB.box(2.2, 2.4, 1.3, wx(tx), wy(1.2), wz(-66));
      tmB.box(2.4, 0.18, 1.5, wx(tx), wy(2.5), wz(-66));
    }
    S.group.add(tmB.mesh(MAT.white2, true, true));
    cbox(-25.5, -66, 23, 1.7, 0, 2.5, 'counter');
    for (var tj = 0; tj < 4; tj++) {
      var sx = -36 + tj * 7;
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshBasicMaterial({ color: 0x9ef0ff }));
      scr.position.set(wx(sx), wy(1.65), wz(-65.32)); S.group.add(scr);
      box(sx, 0.95, -65.3, 1.1, 0.5, 0.18, MAT.dark);
    }
    sign('自动售票机 · TICKETS', 10, 0.9, -25.5, 3.2, -66, 0, { size: 62, bg: '#0f4f6b', fg: '#dff6ff', sub: '', border: 'rgba(255,255,255,.3)' });

    // —— 服务台 ——
    cyl(0, 0.62, -74, 6.4, 6.4, 1.2, 28, MAT.blueDeep);
    cyl(0, 1.25, -74, 6.6, 6.6, 0.12, 28, MAT.white);
    ccircle(0, -74, 6.5, 0, 1.3, 'counter');
    sign('服务台 · 问询 / 改签 / 失物招领', 12, 1.1, 0, 2.6, -69.6, 0, { size: 52, bg: '#123f57', fg: '#e6f8ff' });

    // —— 吊挂站次表 ——
    var board = sign('', 18, 5.2, 0, 9.4, -88, 0,
      { size: 44, bg: '#071a26', fg: '#eaf8ff', border: 'rgba(120,220,255,.45)' });
    // 在牌面上加车次行（第二块透明面）
    var cvb = U.canvas(1024, 340, function (ctx, w, h) {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#dff6ff'; ctx.font = '900 66px "Microsoft YaHei"'; ctx.textAlign = 'left'; ctx.fillText('站次表 · 新城枢纽', 40, 74);
      var rows = [['05:02', '新生号', '方岛', '2F · 1 站台', '到达'], ['05:40', '云上快线', '云上中转站', '2F · 2 站台', '正点'], ['06:15', '环城线', '观云台', '1F · 观光站', '正点'], ['06:52', '新生号', '方岛', '2F · 1 站台', '正点']];
      rows.forEach(function (r, i) {
        var y = 148 + i * 46;
        ctx.fillStyle = i % 2 ? 'rgba(140,220,255,.10)' : 'rgba(140,220,255,.05)'; ctx.fillRect(30, y - 30, 964, 42);
        ctx.fillStyle = '#8fe9ff'; ctx.font = '700 30px "Microsoft YaHei"'; ctx.fillText(r[0], 44, y);
        ctx.fillStyle = '#ffffff'; ctx.font = '700 30px "Microsoft YaHei"'; ctx.fillText(r[1], 140, y);
        ctx.fillStyle = '#cfe9f5'; ctx.font = '600 28px "Microsoft YaHei"'; ctx.fillText(r[2], 320, y);
        ctx.fillStyle = '#9fd0e3'; ctx.font = '600 26px "Microsoft YaHei"'; ctx.fillText(r[3], 560, y);
        ctx.fillStyle = i === 0 ? '#ffd66b' : '#7ef0b0'; ctx.font = '700 28px "Microsoft YaHei"'; ctx.fillText(r[4], 840, y);
      });
    });
    var bt = U.tex(cvb, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    var bm = new THREE.Mesh(new THREE.PlaneGeometry(17.4, 4.6), new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, toneMapped: false }));
    bm.position.set(wx(0), wy(9.4), wz(-87.8)); S.group.add(bm);
    box(0, 12.4, -88, 18.4, 0.3, 0.4, MAT.steel);

    // —— 闸机 ——
    var gpB = new W.Builder();
    for (var gi = 0; gi <= 14; gi++) gpB.box(0.5, 1.25, 1.1, wx(-28 + gi * 4), wy(0.62), wz(-104));
    S.group.add(gpB.mesh(MAT.white2, true, true));
    S.gateFlaps = [];
    for (var gf = 0; gf < 14; gf++) {
      if (gf === 6 || gf === 7) continue; // 中间留一条无障碍宽通道
      var flap = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.9, 0.12), MAT.glassDark);
      flap.position.set(wx(-26 + gf * 4), wy(0.9), wz(-104));
      S.group.add(flap); S.gateFlaps.push(flap);
    }
    // 闸机指示绿灯
    for (var gl2 = 0; gl2 < 8; gl2++) {
      var led = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.5), MAT.glowCyan);
      led.position.set(wx(-26 + gl2 * 8 + 2), wy(1.28), wz(-104)); S.group.add(led);
    }
    var gateCollider = { type: 'box', minX: wx(-29), maxX: wx(29), minZ: wz(-104.9), maxZ: wz(-103.1), minY: wy(0), maxY: wy(1.6), tag: 'skygate' };
    W.colliders.push(gateCollider);
    S.gateCollider = gateCollider;
    // 闸机两侧玻璃隔断封到侧墙（原来 x ±29..±76 完全敞开，可绕过闸机直接进站）
    [-1, 1].forEach(function (gs) {
      var x0 = gs * 29, x1 = gs * 75.6, xm = (x0 + x1) / 2, len = Math.abs(x1 - x0);
      var gls = new THREE.Mesh(new THREE.BoxGeometry(len, 2.2, 0.08), MAT.glass);
      gls.position.set(wx(xm), wy(1.3), wz(-104)); S.group.add(gls);
      box(xm, 2.48, -104, len, 0.12, 0.16, MAT.white2);
      box(xm, 0.1, -104, len, 0.14, 0.18, MAT.white2);
      for (var pi = 0; pi <= 6; pi++) box(x0 + gs * (len * pi / 6), 1.3, -104, 0.12, 2.2, 0.16, MAT.white2);
      cbox(xm, -104, len, 0.26, 0, 2.6, 'skygate_side');
    });
    sign('闸机 · 请刷票进站　　　GATES', 16, 1.0, 0, 3.4, -104, 0, { size: 52, bg: '#0f4f6b', fg: '#dff6ff' });

    // —— 站内便利店（西侧）——
    buildShopBay(-63, -88, 1);
    // —— 纪念品店（东侧）——
    buildShopBay(63, -88, -1);
    // —— 自动贩卖机 ——
    box(34, 1.1, -64.6, 2.4, 2.2, 1.0, MAT.white2);
    box(34, 1.35, -64.05, 2.0, 1.2, 0.1, MAT.dark);
    var vGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.0), new THREE.MeshBasicMaterial({ color: 0xbdf3ff }));
    vGlow.position.set(wx(34), wy(1.4), wz(-63.98)); S.group.add(vGlow);
    cbox(34, -64.6, 2.6, 1.2, 0, 2.3, 'counter');

    // —— 楼梯 / 扶梯（三条通道，全部可以真的走上去）——
    buildStairs();

    // —— 2F 站台 ——
    buildPlatform();

    // —— 站厅里的小细节：柱子、吊灯、座椅 ——
    var colB = new W.Builder();
    [-60, -20, 20, 60].forEach(function (cx) {
      [-70, -120].forEach(function (cz) { colB.cyl(0.32, 0.4, 15.6, 10, wx(cx), wy(7.8), wz(cz)); });
    });
    S.group.add(colB.mesh(MAT.white2, true, true));
    [-60, -20, 20, 60].forEach(function (cx2) { [-70, -120].forEach(function (cz2) { ccircle(cx2, cz2, 0.45, 0, 15.6, 'col'); }); });
    for (var li = -2; li <= 2; li++) {
      var lmp = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.12, 0.8), MAT.glowWarm);
      lmp.position.set(wx(li * 26), wy(14.4), wz(-80)); S.group.add(lmp);
    }
    [[-30, -70], [-34, -70], [28, -96], [32, -96]].forEach(function (p) {
      box(p[0], 0.42, p[1], 2.4, 0.1, 0.6, MAT.steel);
      box(p[0] - 1.0, 0.22, p[1], 0.12, 0.44, 0.5, MAT.steel);
      box(p[0] + 1.0, 0.22, p[1], 0.12, 0.44, 0.5, MAT.steel);
    });
    buildHallDetails();
  }

  // 站厅里的“火车站该有的东西”：导向牌、排队栏、长椅、灯箱、吊顶
  function buildHallDetails() {
    // 中央深色步道 + 黄色盲道
    var runner = new THREE.Mesh(new THREE.PlaneGeometry(22, 84), new THREE.MeshStandardMaterial({ color: 0x8f9aa3, roughness: 0.6, metalness: 0.12 }));
    runner.rotation.x = -Math.PI / 2; runner.position.set(wx(0), wy(0.05), wz(-103)); S.group.add(runner);
    var tact = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 84), new THREE.MeshStandardMaterial({ color: 0xe8c14a, roughness: 0.9 }));
    tact.rotation.x = -Math.PI / 2; tact.position.set(wx(0), wy(0.07), wz(-103)); S.group.add(tact);
    // 拱顶下的悬吊灯带（保留 20m+ 的高空间，不再压吊顶）
    for (var ix = -3; ix <= 3; ix++) {
      var ln = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 76), MAT.glowWarm);
      ln.position.set(wx(ix * 20), wy(20.2), wz(-103)); S.group.add(ln);
      for (var hz = -2; hz <= 2; hz++) box(ix * 20, 23.4, -103 + hz * 18, 0.06, 6.4, 0.06, MAT.steel);
    }
    // 考据：小方趣生活1 第21章 穹顶星点灯（拱顶下散布的冷暖星点小灯）
    (function () {
      var sr = U.rng(3141);
      for (var st = 0; st < 26; st++) {
        var sx3 = -70 + sr() * 140, sz3 = -135 + sr() * 65;
        var dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), st % 3 ? MAT.glowWarm : MAT.glowCyan);
        dot.position.set(wx(sx3), wy(22.6), wz(sz3)); dot.castShadow = false; S.group.add(dot);
      }
    })();
    // 吊挂导向牌
    var dirs = [
      ['← 售票 / 便利店', -50, -70, Math.PI * 0.5],
      ['2F 站台 / 新生号 →', 50, -70, -Math.PI * 0.5],
      ['← 纪念品 / 服务台', -50, -96, Math.PI * 0.5],
      ['闸机 / GATES →', 50, -96, -Math.PI * 0.5]
    ];
    dirs.forEach(function (d) {
      box(d[1], 6.4, d[2], 0.12, 0.12, 0.12, MAT.steel);
      sign(d[0], 9, 1.5, d[1], 5.6, d[2], d[3], { size: 60, bg: '#0f3f57', fg: '#e8f8ff' });
    });
    // 排队栏（售票机前）
    for (var q = 0; q < 3; q++) {
      var qz = -72 + q * 4;
      box(-30, 0.5, qz, 0.08, 1.0, 0.08, MAT.steel);
      box(-22, 0.5, qz, 0.08, 1.0, 0.08, MAT.steel);
      var belt = new THREE.Mesh(new THREE.BoxGeometry(8, 0.06, 0.04), MAT.blue);
      belt.position.set(wx(-26), wy(0.95), wz(qz)); S.group.add(belt);
    }
    // 候车长椅
    [[-56, -92], [-56, -100], [56, -92], [56, -100]].forEach(function (b) {
      box(b[0], 0.46, b[1], 3.0, 0.1, 0.65, MAT.blue);
      box(b[0], 0.8, b[1] - 0.28, 3.0, 0.5, 0.1, MAT.blue);
      box(b[0] - 1.3, 0.23, b[1], 0.1, 0.46, 0.55, MAT.steel);
      box(b[0] + 1.3, 0.23, b[1], 0.1, 0.46, 0.55, MAT.steel);
      cbox(b[0], b[1], 3.1, 0.8, 0, 0.85, 'bench');
    });
    // 柱子灯箱（广告）
    [[-60, -80], [60, -80], [-60, -108], [60, -108]].forEach(function (p, pi) {
      box(p[0], 4.2, p[1], 1.6, 5.2, 0.5, MAT.white2);
      var cv = U.canvas(256, 512, function (ctx, w, h) {
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#123f57'); g.addColorStop(1, '#2f7ea8');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ffe9b0'; ctx.font = '900 44px "Microsoft YaHei"'; ctx.textAlign = 'center';
        ctx.fillText(pi % 2 ? '观云台' : '云巅之光', w / 2, 150);
        ctx.fillStyle = '#dff6ff'; ctx.font = '700 30px "Microsoft YaHei"';
        ctx.fillText(pi % 2 ? '透明电梯 · 400m' : '今夜有房', w / 2, 230);
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(30, 300, w - 60, 3);
        ctx.fillStyle = '#9fd0e3'; ctx.font = '600 24px "Microsoft YaHei"';
        ctx.fillText('NEW CITY · 新城', w / 2, 360);
      });
      var ad = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.2), new THREE.MeshBasicMaterial({ map: U.tex(cv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }) }));
      ad.position.set(wx(p[0] - 1.2), wy(4.2), wz(p[1])); ad.rotation.y = -Math.PI / 2; S.group.add(ad);
      var ad2 = ad.clone(); ad2.position.x = wx(p[0] + 1.2); ad2.rotation.y = Math.PI / 2; S.group.add(ad2);
      cbox(p[0], p[1], 1.7, 0.6, 0, 6.8, 'col');
    });
    // 站厅里的时钟与站台方向指示（高处）
    sign('↑ 2F　站台 / 新生号', 12, 1.4, 0, 8.4, -112, 0, { size: 64, bg: '#0f3f57', fg: '#eaf8ff' });
  }

  // 站内小店：三面货架 + 一条柜台，店门朝站厅
  function buildShopBay(cx, cz, dir) {
    var b = new W.Builder();
    b.box(26, 0.16, 22, wx(cx), wy(0.1), wz(cz));
    // 背板 / 侧板（半高，能看见里面）
    b.box(26, 3.4, 0.4, wx(cx), wy(1.7), wz(cz - 11 * 1));
    b.box(0.4, 3.4, 22, wx(cx + 13 * dir), wy(1.7), wz(cz));
    S.group.add(b.mesh(MAT.white2, true, true));
    cbox(cx, cz - 11, 26, 0.8, 0, 3.4, 'wall');
    cbox(cx + 13 * dir, cz, 0.8, 22, 0, 3.4, 'wall');
    // 招牌横梁
    box(cx, 4.6, cz - 10.8, 26, 0.5, 0.6, MAT.gold);
    var title = dir > 0 ? '新城站 · 便利店' : '新生纪 · 纪念品';
    var sub = dir > 0 ? '24H CONVENIENCE' : 'SOUVENIRS';
    sign(title, 18, 2.4, cx, 5.6, cz - 10.7, 0, { size: 88, sub: sub, subSize: 30, bg: '#0f3f56', fg: '#f2fbff' });
    // 货架两排
    for (var r = 0; r < 2; r++) {
      var rx = cx + (dir > 0 ? -4 : 4) + r * 7 * dir;
      box(rx, 0.85, cz, 1.2, 1.7, 12, MAT.white, false);
      for (var s2 = 0; s2 < 4; s2++) for (var k = 0; k < 12; k++) {
        var cc = [0xe06a55, 0x3e93bd, 0xe0b34a, 0x5aa86a, 0xc87ad0, 0xf0f0f0][(k + s2 + r) % 6];
        var p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.34), new THREE.MeshStandardMaterial({ color: cc, roughness: 0.7 }));
        p.position.set(wx(rx + (dir > 0 ? 0.66 : -0.66)), wy(0.4 + s2 * 0.38), wz(cz - 5.4 + k * 0.9));
        S.group.add(p);
      }
      cbox(rx, cz, 1.4, 12.4, 0, 1.75, 'shell');
    }
    // 柜台（朝站厅一侧）
    var qx = cx + (dir > 0 ? 9.6 : -9.6);
    box(qx, 0.55, cz, 2.6, 1.1, 7.0, MAT.blueDeep);
    box(qx, 1.14, cz, 2.8, 0.08, 7.2, MAT.white);
    cbox(qx, cz, 2.7, 7.1, 0, 1.15, 'counter');
    // 收银机 + 热气
    box(qx, 1.32, cz + 2.2, 0.6, 0.36, 0.5, MAT.dark);
    var steam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.7, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }));
    steam.position.set(wx(qx), wy(1.6), wz(cz - 1.8)); S.group.add(steam);
    // 真玻璃橱窗 + 玻璃门：透过玻璃可见货架与收银台
    var C01b = XF.world.skyC01;
    if (C01b) {
      var inner = dir > 0 ? 1 : -1;
      var fb = new C01b.Facade({ bx: wx(cx + inner * 13), bz: wz(cz), ex: [0, 1], nx: [inner, 0], seed: dir > 0 ? 21 : 22, frameCol: 0x3c464e });
      var sName = dir > 0 ? '新城站 · 便利店' : '新生纪 · 纪念品';
      fb.shopWin({ u: -6.5, w: 9.0, yc: 1.85, h: 2.7, roomKey: 'c01_mart', room: { theme: dir > 0 ? 'mart' : 'gift', shopName: sName } });
      fb.shopWin({ u: 6.5, w: 9.0, yc: 1.85, h: 2.7, roomKey: 'c01_mart', room: { theme: dir > 0 ? 'mart' : 'gift', shopName: sName } });
      fb.shopDoor({ u: 0, dw: 4.0, dh: 2.9 });
      fb.commit(S.group);
    }
  }

  // 三条通道：中间楼梯、两侧扶梯（台阶式碰撞，玩家可以真的走上去）
  function buildStairs() {
    var n = 45, run = 0.712, z0 = -113;
    var stoneB = new W.Builder(), metalB = new W.Builder();
    for (var i = 0; i < n; i++) {
      var h = (i + 1) * 0.2;
      var z = z0 - (i + 0.5) * run;
      // 中间楼梯（宽 11）
      stoneB.box(11, h, run + 0.02, wx(0), wy(h / 2), wz(z));
      cbox(0, z, 11.2, run + 0.05, -1, h, 'stair');
      // 两侧扶梯（宽 6.4）
      [-15, 15].forEach(function (ex) {
        metalB.box(6.4, h, run + 0.02, wx(ex), wy(h / 2), wz(z));
        cbox(ex, z, 6.5, run + 0.05, -1, h, 'esc');
      });
    }
    S.group.add(stoneB.mesh(MAT.white2, true, true));
    S.group.add(metalB.mesh(MAT.steel, true, true));
    // 扶梯踏步条
    for (var s = 0; s < n; s += 1) {
      [-15, 15].forEach(function (ex) {
        var y = (s + 1) * 0.2 + 0.01;
        var z = z0 - (s + 0.5) * run;
        var st = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.04, 0.5), MAT.dark);
        st.position.set(wx(ex), wy(y), wz(z)); S.group.add(st);
      });
    }
    // 扶手 / 玻璃挡板（顺坡的长条，不是一截截的方盒）
    var slope = Math.atan2(9, n * run), slen = Math.hypot(9, n * run) + 0.6;
    [-18.4, -11.6, -5.9, 5.9, 11.6, 18.4].forEach(function (rx) {
      var gg = new THREE.BoxGeometry(0.06, 1.0, slen);
      gg.rotateX(slope); gg.translate(wx(rx), wy(4.6), wz(z0 - n * run / 2));
      addMesh(gg, MAT.glass, false, false);
      var hb2 = new THREE.BoxGeometry(0.14, 0.14, slen);
      hb2.rotateX(slope); hb2.translate(wx(rx), wy(5.2), wz(z0 - n * run / 2));
      addMesh(hb2, MAT.steel, true, false);
    });
    for (var pk = 0; pk <= 9; pk++) {
      var pz2 = z0 - pk * (n * run / 9);
      var py2 = pk * 1.0;
      [-18.4, -11.6, -5.9, 5.9, 11.6, 18.4].forEach(function (rx) {
        box(rx, py2 + 0.55, pz2, 0.1, 1.1, 0.1, MAT.steel);
      });
    }
    // 楼梯踏步鼻线（让台阶看得出来）
    for (var nz = 0; nz < n; nz++) {
      var zz2 = z0 - (nz + 0.9) * run, yy3 = (nz + 1) * 0.2;
      var nose = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.05, 0.09), new THREE.MeshStandardMaterial({ color: 0x6f7d88, roughness: 0.7 }));
      nose.position.set(wx(0), wy(yy3 + 0.03), wz(zz2)); S.group.add(nose);
    }
    // 顶部平台 + 楼层提示
    box(0, 8.8, -150, 44, 0.4, 5, MAT.white);
    cbox(0, -150, 44.2, 5, 8.5, 9, 'skyplatform');
    sign('2F　站台　PLATFORM', 12, 1.4, 0, 11.8, -149.6, Math.PI, { size: 68, bg: '#0f4f6b', fg: '#dff6ff' });
    // 扶梯口地面提示
    sign('扶梯 · 上行', 4.4, 0.9, -15, 0.06, -111.5, 0, { size: 52, bg: '#123f57', fg: '#e6f8ff', rx: -Math.PI / 2 });
    sign('扶梯 · 上行', 4.4, 0.9, 15, 0.06, -111.5, 0, { size: 52, bg: '#123f57', fg: '#e6f8ff', rx: -Math.PI / 2 });
  }

  // 2F 站台 + 新生号
  function buildPlatform() {
    var deck = box(0, 8.75, -170, 196, 0.5, 43, MAT.white2);
    deck.receiveShadow = true;
    cbox(0, -170, 196, 43, 8.5, 9, 'skyplatform');
    // 黄色安全线 + 蓝色导视
    var yl = new THREE.Mesh(new THREE.PlaneGeometry(194, 0.36), new THREE.MeshBasicMaterial({ color: 0xffc43a }));
    yl.rotation.x = -Math.PI / 2; yl.position.set(wx(0), wy(9.02), wz(-188.6)); S.group.add(yl);
    var bl = new THREE.Mesh(new THREE.PlaneGeometry(194, 0.22), new THREE.MeshBasicMaterial({ color: 0x18b4dd }));
    bl.rotation.x = -Math.PI / 2; bl.position.set(wx(0), wy(9.02), wz(-183)); S.group.add(bl);
    // 屏蔽门
    for (var g = 0; g < 14; g++) {
      var gx = -88 + g * 13;
      box(gx, 10.2, -189.4, 12, 2.4, 0.1, MAT.glass);
      box(gx - 6.1, 10.4, -189.4, 0.35, 2.8, 0.28, MAT.steel);
      box(gx, 11.6, -189.4, 12.4, 0.16, 0.3, MAT.steel);
    }
    // 长椅、柱子、吊牌
    [-70, -30, 30, 70].forEach(function (bx) {
      box(bx, 9.42, -160, 2.6, 0.1, 0.7, MAT.blue);
      box(bx, 9.22, -160, 2.4, 0.42, 0.14, MAT.steel);
      box(bx - 1.1, 9.2, -160, 0.1, 0.44, 0.6, MAT.steel);
      box(bx + 1.1, 9.2, -160, 0.1, 0.44, 0.6, MAT.steel);
    });
    // 考据：小方趣生活1 第21章 站台行李（长椅旁成排登机箱，不压黄线与上车口）
    (function () {
      var lugCols = [0xe06a55, 0x3e93bd, 0xe0b34a, 0x5aa86a, 0xc87ad0];
      [-70, -30, 30, 70].forEach(function (bx, i) {
        for (var l = 0; l < 2; l++) {
          var lx2 = bx - 0.8 + l * 1.6, lz2 = -153.5;
          var lmat = new THREE.MeshStandardMaterial({ color: lugCols[(i + l) % 5], roughness: 0.6 });
          var bag = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.55), lmat);
          bag.position.set(wx(lx2), wy(9.55), wz(lz2)); bag.castShadow = true; S.group.add(bag);
          var handle = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.06), MAT.dark);
          handle.position.set(wx(lx2), wy(10.12), wz(lz2)); S.group.add(handle);
        }
      });
    })();
    [-60, 0, 60].forEach(function (cx) {
      box(cx, 14.2, -170, 0.5, 10.4, 0.5, MAT.white);
      var s = sign('新生号 · 1 站台', 9, 1.5, cx, 12.4, -171.2, 0, { size: 62, bg: '#0f3f57', fg: '#eaf8ff' });
      s.rotation.y = Math.PI;
    });
    // 站台小卖部（可买东西）：真玻璃橱窗 + 店内货架 + 收银台
    box(-86, 9.55, -160, 5.2, 0.9, 3.4, MAT.white2);
    cbox(-86, -160, 5.4, 3.6, 9.05, 10.5, 'counter');
    box(-86, 10.6, -162.6, 5.0, 2.6, 0.5, MAT.white2);
    box(-86, 11.5, -162.3, 4.6, 0.06, 0.3, MAT.wood);
    var C01k = XF.world.skyC01;
    if (C01k) {
      var FK = new C01k.Facade({ bx: wx(-86), bz: wz(-158.5), ex: [1, 0], nx: [0, 1], seed: 23, frameCol: 0x3c464e });
      FK.shopWin({ u: 0, w: 4.6, yc: 10.9, h: 2.5, roomKey: 'c01_mart', room: { floorY: 9.05, shopName: '站台小卖部' } });
      FK.commit(S.group);
    }
    sign('站台小卖部', 4.6, 0.8, -86, 11.9, -158.2, 0, { size: 58, bg: '#123f57', fg: '#eaf8ff' });
    // 站台自动贩卖机
    box(86, 10.1, -160, 2.4, 2.2, 1.0, MAT.white2);
    cbox(86, -160, 2.6, 1.2, 9.05, 11.3, 'counter');
    var vg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1), new THREE.MeshBasicMaterial({ color: 0xcff6ff }));
    vg.position.set(wx(86), wy(10.42), wz(-159.45)); S.group.add(vg);

    // —— 站台雨棚（真实的站台顶，不再是露天一块板）——
    var cnp = new W.Builder();
    cnp.box(196, 0.4, 34, wx(0), wy(14.2), wz(-170));
    cnp.box(196, 0.9, 0.5, wx(0), wy(13.9), wz(-187.2));
    cnp.box(196, 0.9, 0.5, wx(0), wy(13.9), wz(-152.8));
    S.group.add(cnp.mesh(MAT.white, true, true));
    for (var pc = -4; pc <= 4; pc++) {
      var pcx = pc * 22;
      box(pcx, 11.6, -156, 0.45, 5.2, 0.45, MAT.steel);
      cbox(pcx, -156, 0.55, 0.55, 9, 14.2, 'col');
      var lampP = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 0.3), MAT.glowWarm);
      lampP.position.set(wx(pcx), wy(13.94), wz(-168)); S.group.add(lampP);
    }
    // 雨棚下的站台吊牌
    [-44, 0, 44].forEach(function (sx2) {
      var sg2 = sign('1 站台 · 新生号', 8, 1.2, sx2, 12.6, -168, 0, { size: 56, bg: '#0f3f57', fg: '#eaf8ff' });
      sg2.rotation.y = 0;
    });
    // 站台信息屏
    box(-50, 10.6, -158, 6.0, 2.6, 0.22, MAT.dark);
    var pscreen = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.2), new THREE.MeshBasicMaterial({ color: 0x9fe6ff }));
    pscreen.position.set(wx(-50), wy(10.6), wz(-157.86)); S.group.add(pscreen);
    sign('05:02  新生号 → 方岛   7 号包间', 5.2, 0.5, -50, 10.2, -157.84, 0, { size: 40, bg: 'none', fg: '#0b3c52' });
    // R77：站台便民设施全面补齐——盲道 / 快速通道 / 垃圾桶 / 卫生间 / 顶部灯带 / 导视
    (function () {
      // 1) 地面分区：中间一条暖灰行走带，压住「一整片惨白」，让黄线和盲道跳出来
      var wt = paveTexture('#c9bfa9', 'rgba(102,88,68,.38)', 4); wt.repeat.set(22, 3.4);
      var band = new THREE.Mesh(new THREE.PlaneGeometry(192, 25), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9 }));
      band.rotation.x = -Math.PI / 2; band.position.set(wx(0), wy(9.012), wz(-169)); band.receiveShadow = true; S.group.add(band);
      // 行走带两侧的深色收边 + 每 6m 一道伸缩缝，给巨大站台一点尺度参照（不然远看就是一块白板）
      [-181.6, -156.4].forEach(function (bz) {
        var bd = new THREE.Mesh(new THREE.PlaneGeometry(192, 0.18), new THREE.MeshStandardMaterial({ color: 0xb3a791, roughness: 0.9 }));
        bd.rotation.x = -Math.PI / 2; bd.position.set(wx(0), wy(9.014), wz(bz)); S.group.add(bd);
      });
      for (var jx = -90; jx <= 90; jx += 6) {
        var jt = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 25), new THREE.MeshStandardMaterial({ color: 0xb8ac96, roughness: 0.92 }));
        jt.rotation.x = -Math.PI / 2; jt.position.set(wx(jx), wy(9.016), wz(-169)); S.group.add(jt);
      }
      // 2) 盲道（带凸点的黄色导盲砖，主线 + 支线）
      var tcv = U.canvas(96, 96, function (c, w, h) {
        c.fillStyle = '#e0b241'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#c2922a';
        for (var yy = 0; yy < 3; yy++) for (var xx = 0; xx < 3; xx++) { c.beginPath(); c.arc(16 + xx * 32, 16 + yy * 32, 8, 0, Math.PI * 2); c.fill(); }
      });
      var tbase = U.tex(tcv, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
      function tactile(w, d, lx, lz) {
        var t = tbase.clone(); t.needsUpdate = true; t.repeat.set(w / 0.45, d / 0.45);
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }));
        m.rotation.x = -Math.PI / 2; m.position.set(wx(lx), wy(9.03), wz(lz)); m.receiveShadow = true; S.group.add(m);
      }
      tactile(190, 0.45, 0, -172);                                   // 主线：沿站台全长
      [-70, -30, 30, 70].forEach(function (bx) { tactile(0.45, 11, bx, -166.5); }); // 长椅支线
      tactile(0.45, 8, -86, -164); tactile(0.45, 8, 86, -164);        // 小卖部 / 贩卖机
      tactile(0.45, 16, 50, -163.5);                                  // 卫生间支线
      tactile(1.9, 0.45, -88, -171.2);                                // 快速通道衔接
      // 3) 快速通道（无行李旅客专用登乘通道）：绿色地面 + 两侧扶手 + 门柱 + 吊牌
      var fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 17.4), new THREE.MeshStandardMaterial({ color: 0x4f8f63, roughness: 0.72 }));
      fl.rotation.x = -Math.PI / 2; fl.position.set(wx(-88.5), wy(9.022), wz(-178.1)); S.group.add(fl);
      [-89.8, -87.2].forEach(function (rx2) {
        // 手扶栏杆：压低、做细、深色，别像两道墙把通道围成水槽
        box(rx2, 9.28, -178.1, 0.07, 0.58, 17.2, MAT.dark);
        box(rx2, 9.56, -178.1, 0.11, 0.06, 17.2, MAT.steel);
      });
      // 通道两侧白色边线
      [-90.0, -87.0].forEach(function (ex2) {
        var el2 = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 17.2), new THREE.MeshBasicMaterial({ color: 0xeef7ee }));
        el2.rotation.x = -Math.PI / 2; el2.position.set(wx(ex2), wy(9.026), wz(-178.1)); S.group.add(el2);
      });
      [-89.8, -87.2].forEach(function (gx2) {
        box(gx2, 10.55, -187.2, 0.18, 3.1, 0.18, MAT.steel);
        box(gx2, 12.15, -187.2, 0.5, 0.16, 0.3, MAT.glowWarm);
      });
      sign('快速通道 · 无行李旅客', 4.2, 0.8, -88.5, 12.15, -187.25, 0, { size: 58, bg: '#0f3f57', fg: '#dff6e4' });
      // 挂在雨棚下的中途吊牌（从站台中部也能一眼看到）
      sign('快速通道 · 无行李旅客', 3.8, 0.7, -88.5, 11.7, -180, 0, { size: 54, bg: '#0f3f57', fg: '#dff6e4' });
      sign('快速通道', 2.0, 0.34, -88.5, 9.06, -171.6, 0, { size: 46, bg: 'none', fg: '#eaf6ea', rx: -Math.PI / 2 });
      // 地面白色导向箭头（几何图形，远看也清楚；不再用一张会压扁的贴图箭头）
      (function () {
        var arrowMat = new THREE.MeshBasicMaterial({ color: 0xf2fbf2 });
        [-178.4, -183.6].forEach(function (az) {
          [-1, 1].forEach(function (sgn2) {
            var stroke = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.02, 0.16), arrowMat);
            stroke.position.set(wx(-88.5 + sgn2 * 0.26), wy(9.035), wz(az + 0.26));
            stroke.rotation.y = sgn2 * -0.62;
            S.group.add(stroke);
          });
        });
      })();
      // 4) 垃圾桶：不锈钢桶身 + 深色投口，成对布置在长椅和立柱旁
      (function () {
        var binB = new W.Builder(), lidB = new W.Builder();
        var bins = [[-66.6, -158.2], [-33.4, -158.2], [26.6, -158.2], [33.4, -158.2], [66.6, -158.2], [73.4, -158.2], [-82.2, -157.4], [82.2, -157.4], [10, -182.4], [-10, -182.4]];
        bins.forEach(function (bp) {
          binB.box(0.52, 0.86, 0.52, wx(bp[0]), wy(9.43), wz(bp[1]));
          lidB.box(0.56, 0.1, 0.56, wx(bp[0]), wy(9.9), wz(bp[1]));
          lidB.box(0.34, 0.06, 0.24, wx(bp[0]), wy(9.96), wz(bp[1] - 0.1));
        });
        S.group.add(binB.mesh(MAT.steel, true, true));
        S.group.add(lidB.mesh(MAT.dark, true, false));
        sign('可回收', 0.34, 0.14, -66.6, 9.62, -158.47, Math.PI, { size: 40, bg: 'none', fg: '#2f5a3a' });
        sign('其他垃圾', 0.34, 0.14, -33.4, 9.62, -158.47, Math.PI, { size: 36, bg: 'none', fg: '#3c3c3c' });
        sign('可回收', 0.34, 0.14, 66.6, 9.62, -158.47, Math.PI, { size: 40, bg: 'none', fg: '#2f5a3a' });
        sign('其他垃圾', 0.34, 0.14, 33.4, 9.62, -158.47, Math.PI, { size: 36, bg: 'none', fg: '#3c3c3c' });
      })();
      // 5) 卫生间：站台北侧实体隔间（男 / 无障碍 / 女），有门、有灯、有吊牌、有碰撞
      (function () {
        var wcMat = new THREE.MeshStandardMaterial({ color: 0xd9cebb, roughness: 0.78, metalness: 0.02 });
        var wcTrim = new THREE.MeshStandardMaterial({ color: 0x8a7b66, roughness: 0.7, metalness: 0.12 });
        box(50, 10.6, -154.7, 13, 3.2, 3.8, wcMat);
        box(50, 12.26, -154.7, 13.3, 0.18, 4.1, wcTrim);
        cbox(50, -154.7, 13.2, 4.0, 9.0, 12.2, 'wc');
        // 门框与门（朝站台 +z）
        [45.2, 50, 54.8].forEach(function (dx) {
          box(dx, 10.14, -156.64, 1.6, 2.28, 0.1, MAT.dark);
          box(dx, 10.1, -156.6, 1.4, 2.14, 0.08, MAT.wood);
          box(dx + 0.55, 10.15, -156.53, 0.08, 0.24, 0.06, MAT.steel);
          box(dx, 11.5, -156.56, 1.25, 0.06, 0.28, MAT.glowWarm);
        });
        sign('男', 0.85, 0.6, 45.2, 11.85, -156.72, Math.PI, { size: 92, bg: '#f4f9f7', fg: '#0f3f57' });
        sign('无障碍', 1.15, 0.5, 50, 11.85, -156.72, Math.PI, { size: 50, bg: '#f4f9f7', fg: '#0f3f57' });
        sign('女', 0.85, 0.6, 54.8, 11.85, -156.72, Math.PI, { size: 92, bg: '#f4f9f7', fg: '#0f3f57' });
        sign('卫生间 · 洗手间', 6.6, 0.72, 50, 12.72, -156.74, Math.PI, { size: 60, bg: '#f4f9f7', fg: '#0f3f57' });
        // 主吊牌：挂在雨棚下、正对站台人流，比贴在墙上的大牌更容易看到
        sign('卫生间 · 洗手间  →', 4.6, 0.78, 50, 11.95, -158.4, Math.PI, { size: 60, bg: '#f4f9f7', fg: '#0f3f57' });
        // 侧边立牌（在长椅方向也能看到）
        sign('WC', 0.75, 1.25, 42.6, 10.6, -156.7, Math.PI, { size: 86, bg: '#f4f9f7', fg: '#0f3f57' });
        // 门前地垫
        box(50, 9.03, -158.2, 9.5, 0.02, 1.4, MAT.gray);
        // 门前立式导视（放在门左侧，不挡视线）
        box(41.2, 10.3, -158.6, 1.2, 2.7, 0.24, MAT.dark);
        sign('卫生间', 0.95, 0.6, 41.2, 11.15, -158.75, Math.PI, { size: 96, bg: '#f4f9f7', fg: '#0f3f57' });
        sign('WC', 0.9, 0.5, 41.2, 10.5, -158.75, Math.PI, { size: 76, bg: 'none', fg: '#cfe9f3' });
      })();
      // 站台吊牌：沿站台重复悬挂，给巨大的空间一点尺度和方向感
      [-60, 40].forEach(function (hx) {
        box(hx, 12.55, -170, 0.16, 0.55, 0.16, MAT.steel);
        sign('1 站台 · 新生号', 4.6, 0.8, hx, 12.5, -170, Math.PI / 2, { size: 52, bg: '#0f3f57', fg: '#eaf8ff' });
        sign('1 站台 · 新生号', 4.6, 0.8, hx + 0.03, 12.5, -170, -Math.PI / 2, { size: 52, bg: '#0f3f57', fg: '#eaf8ff' });
        sign('往 方岛 →', 3.4, 0.5, hx, 11.72, -170, Math.PI / 2, { size: 44, bg: '#f4f9f7', fg: '#0f3f57' });
        sign('往 方岛 →', 3.4, 0.5, hx + 0.03, 11.72, -170, -Math.PI / 2, { size: 44, bg: '#f4f9f7', fg: '#0f3f57' });
      });
      // 6) 顶部灯带：五条贯通的暖白灯槽 + 长椅上方筒灯（把「顶上没灯」补上）
      (function () {
        var lampB = new W.Builder();
        [-182, -176, -170, -164, -158].forEach(function (lz) {
          lampB.box(188, 0.1, 0.26, wx(0), wy(13.82), wz(lz));
        });
        S.group.add(lampB.mesh(MAT.glowWarm, false, false));
        [-70, -30, 30, 70].forEach(function (bx) {
          for (var k = 0; k < 2; k++) {
            var dl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 12), MAT.glowWarm);
            dl.position.set(wx(bx - 0.8 + k * 1.6), wy(13.72), wz(-160)); S.group.add(dl);
          }
        });
      })();
      // 7) 站台导视立柱（卫生间 / 快速通道 / 出站）
      box(-95.5, 10.4, -166, 1.5, 2.9, 0.26, MAT.dark);
      sign('站台导视', 1.3, 0.42, -95.5, 11.4, -165.86, 0, { size: 52, bg: '#0f3f57', fg: '#eaf8ff' });
      sign('卫生间 →', 1.3, 0.3, -95.5, 10.9, -165.86, 0, { size: 44, bg: 'none', fg: '#cfe9f3' });
      sign('快速通道 ↓', 1.3, 0.3, -95.5, 10.45, -165.86, 0, { size: 44, bg: 'none', fg: '#cfe9f3' });
      sign('2F 站台 · 新生号', 1.3, 0.3, -95.5, 10.0, -165.86, 0, { size: 40, bg: 'none', fg: '#cfe9f3' });
    })();

    // —— 新生号列车 ——
    var carB = new W.Builder(), darkB = new W.Builder(), blueB = new W.Builder(), lightB = new W.Builder();
    for (var c = 0; c < 7; c++) {
      var cxx = -63 + c * 21;
      carB.box(19.6, 3.4, 3.2, wx(cxx), wy(11.3), wz(-194));
      carB.box(19.0, 0.5, 2.5, wx(cxx), wy(13.35), wz(-194));
      // 车窗
      for (var wq = 0; wq < 6; wq++) {
        darkB.box(2.2, 1.05, 0.06, wx(cxx - 7.6 + wq * 3.0), wy(11.75), wz(-192.36));
      }
      // 蓝色腰线
      blueB.box(19.7, 0.22, 3.24, wx(cxx), wy(10.9), wz(-194));
      lightB.box(1.6, 0.12, 0.12, wx(cxx), wy(10.4), wz(-192.3));
      // 车门缝隙
      darkB.box(0.1, 2.6, 0.06, wx(cxx - 2.0), wy(11.4), wz(-192.34));
      darkB.box(0.1, 2.6, 0.06, wx(cxx + 2.0), wy(11.4), wz(-192.34));
    }
    // 车头（东端）
    var nose = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3.4, 16, 1, false, 0, Math.PI), MAT.steel);
    nose.rotation.x = Math.PI / 2; nose.rotation.z = Math.PI / 2;
    nose.position.set(wx(73.8), wy(11.3), wz(-194)); S.group.add(nose);
    S.group.add(carB.mesh(MAT.steel, true, true));
    S.group.add(darkB.mesh(MAT.glassDark, false, false));
    S.group.add(blueB.mesh(MAT.blue, false, false));
    S.group.add(lightB.mesh(MAT.glowWarm, false, false));
    // 车身字样
    sign('新生号', 8, 1.4, 0, 11.6, -192.3, 0, { size: 92, bg: 'none', fg: '#1b4f6b' });
    sign('方岛 —— 天空王国新城', 14, 0.9, 0, 10.5, -192.33, 0, { size: 46, bg: 'none', fg: '#2f7ea8' });
    // 轨道
    box(0, 9.1, -197.6, 200, 0.3, 1.2, MAT.dark);
    box(0, 9.3, -197.6, 200, 0.2, 0.3, MAT.steel);
    // 站台提示：上车口
    sign('上车口 · 请站在黄线后', 6.4, 0.7, 0, 9.05, -186, 0, { size: 44, bg: '#123f57', fg: '#ffe9b0', rx: -Math.PI / 2 });
  }

  // =====================================================================
  // 站前广场
  // =====================================================================
  function buildPlaza() {
    // 广场铺装 + 中央喷泉
    var pt = paveTexture('#c6d0d7', 'rgba(130,150,162,.45)', 5); pt.repeat.set(18, 12);
    var pfloor = new THREE.Mesh(new THREE.PlaneGeometry(224, 152), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.74 }));
    pfloor.rotation.x = -Math.PI / 2; pfloor.position.set(wx(0), wy(0.03), wz(16)); pfloor.receiveShadow = true; S.group.add(pfloor);
    cyl(0, 0.35, 14, 9.2, 9.6, 0.7, 32, MAT.white2);
    var pool = new THREE.Mesh(new THREE.CylinderGeometry(8.7, 8.7, 0.12, 32), MAT.water);
    pool.position.set(wx(0), wy(0.72), wz(14)); S.group.add(pool);
    cyl(0, 1.2, 14, 1.0, 1.4, 1.6, 16, MAT.white);
    var jet = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.4, 5.2, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.35, depthWrite: false }));
    jet.position.set(wx(0), wy(3.1), wz(14)); S.group.add(jet);
    ccircle(0, 14, 9.6, 0, 1.1, 'fountain');
    // 广场环形导视线
    for (var r = 0; r < 2; r++) {
      var ring = new THREE.Mesh(new THREE.RingGeometry(16 + r * 10, 16.4 + r * 10, 48), new THREE.MeshBasicMaterial({ color: 0x7fe0f4, transparent: true, opacity: 0.4, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(wx(0), wy(0.05), wz(14)); S.group.add(ring);
    }
    // 广场树池：树冠抬到 7m 左右，并向广场两翼补种，避免一大片空地
    var plazaTrees = [[-80, -20], [80, -20], [-92, 50], [92, 50], [-46, 72], [46, 72],
      [-58, -6], [58, -6], [-58, 26], [58, 26], [-58, 58], [58, 58],
      [-24, 46], [24, 46], [-24, 70], [24, 70], [-24, 90], [24, 90],
      [-24, -32], [24, -32], [-40, -50], [40, -50]];
    var trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.9 });
    plazaTrees.forEach(function (p, pi) {
      cyl(p[0], 0.22, p[1], 2.0, 2.2, 0.5, 14, MAT.white2);
      cyl(p[0], 3.0, p[1], 0.18, 0.26, 4.8, 8, trunkMat);
      var can = new THREE.Mesh(new THREE.IcosahedronGeometry(3.0, 1), pi % 2 ? MAT.green : MAT.green2);
      can.position.set(wx(p[0]), wy(7.1), wz(p[1])); can.scale.set(1.15, 0.95, 1.15); can.castShadow = true; S.group.add(can);
      ccircle(p[0], p[1], 0.6, 0, 5.4, 'tree');
    });
    // 花坛：连续绿带 + 花色点缀，把大片铺装切碎
    var flowerA = new THREE.MeshStandardMaterial({ color: 0xf28ca2, roughness: 0.85 });
    var flowerB = new THREE.MeshStandardMaterial({ color: 0xf5d166, roughness: 0.85 });
    [[-104, 8], [104, 8], [-104, 74], [104, 74], [-40, 58], [40, 58], [-40, -30], [40, -30]].forEach(function (b) {
      box(b[0], 0.28, b[1], 3.2, 0.5, 18, MAT.white2);
      box(b[0], 0.56, b[1], 2.8, 0.14, 17.5, MAT.green);
      for (var fi = 0; fi < 7; fi++) {
        var f = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), fi % 2 ? flowerA : flowerB);
        f.position.set(wx(b[0] + (fi % 2 ? 0.7 : -0.7)), wy(0.85), wz(b[1] - 7 + fi * 2.3));
        S.group.add(f);
      }
    });
    [[-34, 34, 0], [34, 34, Math.PI], [-56, 68, 0.5], [56, 68, -0.5]].forEach(function (b) {
      box(b[0], 0.46, b[1], 1.9, 0.1, 0.6, MAT.wood, b[2]);
      box(b[0], 0.7, b[1] + 0.24, 1.9, 0.42, 0.08, MAT.wood, b[2]);
      box(b[0] - 0.7, 0.24, b[1], 0.1, 0.46, 0.5, MAT.steel);
      box(b[0] + 0.7, 0.24, b[1], 0.1, 0.46, 0.5, MAT.steel);
      ccircle(b[0], b[1], 0.9, 0, 0.8, 'bench');
    });
    for (var lp = 0; lp < 6; lp++) {
      var lx = [-96, -48, 48, 96][lp % 4], lz = 92 + Math.floor(lp / 4) * 1;
      if (lp >= 4) { lx = lp % 2 ? 30 : -30; lz = 84; }
      cyl(lx, 3.2, lz, 0.1, 0.14, 6.4, 8, MAT.steel);
      var head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.9), MAT.glowWarm);
      head.position.set(wx(lx), wy(6.3), wz(lz)); S.group.add(head);
      ccircle(lx, lz, 0.3, 0, 6.4, 'lamp');
    }
    // 广场立牌（放在广场侧边，别挡住站房）
    sign('新城广场 · 欢迎回来', 11, 2.8, -52, 6.4, 58, 0.5, { size: 92, sub: 'WELCOME BACK TO THE NEW CITY', subSize: 32, bg: '#0f3f56', fg: '#f2fbff' });
    cyl(-52, 3.2, 58, 0.32, 0.4, 6.4, 8, MAT.steel);
    cyl(-52, 0.4, 58, 1.0, 1.2, 0.8, 12, MAT.white2);

    // —— 接驳大巴（去云巅之光酒店）——
    buildBus(-76, 48);
    // —— 观光车（环城精华线）——
    buildTram(66, 52);
  }

  function buildBus(lx, lz) {
    var b = new W.Builder(), g = new W.Builder();
    b.box(3.2, 3.2, 11.4, wx(lx), wy(2.0), wz(lz));
    b.box(3.0, 0.4, 11.0, wx(lx), wy(3.8), wz(lz));
    S.group.add(b.mesh(MAT.white, true, true));
    for (var w = 0; w < 5; w++) {
      g.box(0.06, 1.2, 1.7, wx(lx - 1.62), wy(2.35), wz(lz - 4.2 + w * 2.1));
      g.box(0.06, 1.2, 1.7, wx(lx + 1.62), wy(2.35), wz(lz - 4.2 + w * 2.1));
    }
    g.box(2.4, 1.0, 0.06, wx(lx), wy(2.5), wz(lz + 5.72));
    S.group.add(g.mesh(MAT.glassDark, false, false));
    // 蓝色腰线 + 车轮 + 站牌
    box(lx, 1.4, lz, 3.24, 0.22, 11.3, MAT.blue);
    [[-3.8], [3.6]].forEach(function (z2) {
      cyl(lx - 1.5, 0.55, lz + z2[0], 0.55, 0.55, 0.3, 14, MAT.dark);
      cyl(lx + 1.5, 0.55, lz + z2[0], 0.55, 0.55, 0.3, 14, MAT.dark);
    });
    sign('云巅之光酒店 · 接驳车', 6.4, 0.8, lx, 3.1, lz - 5.75, Math.PI, { size: 46, bg: 'none', fg: '#1b4f6b' });
    sign('接驳大巴 · 去酒店', 4.6, 0.9, lx + 3.4, 2.6, lz + 5.0, 0, { size: 46, bg: '#123f57', fg: '#eaf8ff' });
    cyl(lx + 3.4, 1.3, lz + 5.0, 0.12, 0.14, 2.6, 8, MAT.steel);
    cbox(lx, lz, 3.6, 11.8, 0, 3.9, 'bus');
  }

  function buildTram(lx, lz) {
    var b = new W.Builder();
    b.box(2.6, 1.6, 5.2, wx(lx), wy(1.0), wz(lz));
    b.box(2.3, 0.8, 4.6, wx(lx), wy(2.0), wz(lz));
    S.group.add(b.mesh(MAT.white, true, true));
    var g = new W.Builder();
    g.box(2.32, 0.62, 4.4, wx(lx), wy(2.1), wz(lz));
    S.group.add(g.mesh(MAT.glassDark, false, false));
    box(lx, 1.6, lz, 2.66, 0.14, 5.24, MAT.blue);
    [[-1.6], [1.6]].forEach(function (z2) { cyl(lx - 1.1, 0.4, lz + z2[0], 0.4, 0.4, 0.22, 10, MAT.dark); cyl(lx + 1.1, 0.4, lz + z2[0], 0.4, 0.4, 0.22, 10, MAT.dark); });
    sign('观云台 · 环城精华线', 5.2, 0.9, lx, 2.6, lz - 2.62, Math.PI, { size: 42, bg: 'none', fg: '#1b4f6b' });
    cbox(lx, lz, 2.9, 5.4, 0, 2.4, 'tram');
  }

  // =====================================================================
  // 云上街道 → 观云台
  // =====================================================================
  function buildStreet() {
    var t = paveTexture('#c6d0d7', 'rgba(140,158,170,.45)', 5); t.repeat.set(8, 40);
    var walk = new THREE.Mesh(new THREE.PlaneGeometry(34, 226), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }));
    walk.rotation.x = -Math.PI / 2; walk.position.set(wx(0), wy(0.035), wz(205)); walk.receiveShadow = true; S.group.add(walk);
    // 35 章考据：「主干道彻夜不灭的景观灯带勾出城市流畅的骨骼」——沿街两侧各一条嵌入式暖光带
    (function () {
      var stripB = new W.Builder();
      [-13.6, 13.6].forEach(function (sx) {
        stripB.box(0.55, 0.06, 226, wx(sx), wy(0.075), wz(205));
      });
      S.group.add(stripB.mesh(MAT.glowWarm, false, false));
    })();
    // 两侧绿化带 + 行道树
    var trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.9 });
    [-1, 1].forEach(function (sd) {
      var gr = new THREE.Mesh(new THREE.PlaneGeometry(26, 226), new THREE.MeshStandardMaterial({ color: 0x6f9a6a, roughness: 0.95 }));
      gr.rotation.x = -Math.PI / 2; gr.position.set(wx(sd * 30), wy(0.03), wz(205)); gr.receiveShadow = true; S.group.add(gr);
      for (var i = 0; i < 8; i++) {
        var lx = sd * 30, lz = 110 + i * 26;
        cyl(lx, 2.4, lz, 0.18, 0.26, 4.8, 8, trunkMat);
        var can = new THREE.Mesh(new THREE.IcosahedronGeometry(2.8, 1), i % 2 ? MAT.green : MAT.green2);
        can.position.set(wx(lx), wy(6.1), wz(lz)); can.castShadow = true; S.group.add(can);
        ccircle(lx, lz, 0.55, 0, 4.8, 'tree');
      }
      for (var j = 0; j < 5; j++) {
        var lz2 = 100 + j * 44;
        cyl(sd * 16, 3.0, lz2, 0.09, 0.13, 6.0, 8, MAT.steel);
        var hd = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.7), MAT.glowWarm);
        hd.position.set(wx(sd * 16), wy(5.9), wz(lz2)); S.group.add(hd);
        ccircle(sd * 16, lz2, 0.26, 0, 6.0, 'lamp');
      }
    });
    // 街道两侧建筑（白盒 + 玻璃横带 + 招牌）
    var bA = new W.Builder(), bB = new W.Builder(), bC = new W.Builder();
    // R18 按小说：天空王国的楼"方方正正、更矮一点"——一水儿 ~32m 见方的云石方盒，2~3 层（6.4~8.8m）
    var blocks = [[-50, 130, 32, 32, 7.2], [-50, 190, 32, 32, 8.8], [-50, 250, 32, 32, 6.4],
                  [50, 136, 32, 32, 7.6], [50, 194, 32, 32, 8.8], [50, 254, 32, 32, 6.6]];
    var facades = [];
    var UPPER_KEYS = ['livingSofa', 'bedroom', 'study', 'dorm', 'kitchen', 'musicRoom'];
    blocks.forEach(function (bk, i) {
      bA.box(bk[2], bk[4], bk[3], wx(bk[0]), wy(bk[4] / 2), wz(bk[1]));
      // 方方正正的云石盒子：厚压顶 + 基座 + 转角壁柱，压低高度、强调体块
      bA.box(bk[2] + 1.5, 0.9, bk[3] + 1.5, wx(bk[0]), wy(bk[4] + 0.45), wz(bk[1]));
      bA.box(bk[2] + 1.0, 0.8, bk[3] + 1.0, wx(bk[0]), wy(0.4), wz(bk[1]));
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (cg) {
        bA.box(1.1, bk[4] + 0.9, 1.1, wx(bk[0] + cg[0] * (bk[2] / 2 - 0.3)), wy(bk[4] / 2), wz(bk[1] + cg[1] * (bk[3] / 2 - 0.3)));
      });
      // R19：屋顶云上花园（种植池 + 灌木球 + 暖灯）
      bA.box(bk[2] * 0.44, 0.55, bk[3] * 0.44, wx(bk[0]), wy(bk[4] + 1.15), wz(bk[1]));
      bA.box(bk[2] * 0.36, 0.12, bk[3] * 0.36, wx(bk[0]), wy(bk[4] + 1.48), wz(bk[1]));
      for (var rg2 = 0; rg2 < 4; rg2++) {
        bA.box(3.2, 1.0, 3.2, wx(bk[0] - 5 + (rg2 % 2) * 10), wy(bk[4] + 1.9 + (rg2 > 1 ? 0.0 : 0.0)), wz(bk[1] - 5 + Math.floor(rg2 / 2) * 10));
      }
      var sx0 = bk[0] < 0 ? 1 : -1;
      // 沿街立面：真实 3D 窗框 + 窗内房间（C01 立面批次）
      var C01s = XF.world.skyC01;
      if (C01s) {
        var Fs = new C01s.Facade({
          bx: wx(bk[0] + sx0 * (bk[2] / 2)), bz: wz(bk[1]),
          ex: [0, 1], nx: [sx0, 0], seed: 30 + i, frameCol: 0x9fb0ba
        });
        var floors = Math.floor((bk[4] - 1.3) / 3.1);
        for (var f = 1; f <= floors; f++) {
          var fy = f * 3.1;
          var k = UPPER_KEYS[(i + f) % UPPER_KEYS.length];
          Fs.win({ u: -7.4, yc: fy + 1.5, w: 8.6, h: 1.9, roomKey: k, room: { floorY: fy, rw: 9.6, rh: 2.9, rd: 2.2 } });
          Fs.win({ u: 7.4, yc: fy + 1.5, w: 8.6, h: 1.9, roomKey: k, room: { floorY: fy, rw: 9.6, rh: 2.9, rd: 2.2 } });
        }
        facades.push(Fs);
      }
      cbox(bk[0], bk[1], bk[2] + 0.4, bk[3] + 0.4, 0, bk[4], 'building');
    });
    S.group.add(bA.mesh(MAT.white, true, true));
    S.group.add(bB.mesh(MAT.glassDark, false, false));
    S.group.add(bC.mesh(MAT.glowCyan, false, false));
    facades.forEach(function (f) { f.commit(S.group); });
    // —— 沿街底商：真玻璃橱窗 + 真玻璃门 + 店内主题陈列（不再是六个白盒子）——
    var AW_COL = [MAT.white2, MAT.blue, MAT.green, MAT.glowCyan];
    var SHOP_SIGNS = [
      '云上食堂', '新生纪书店', '蓝石茶馆', '云海面包房', '观云杂货', '云顶衣铺',
      '天空邮局', '云端药房', '蓝石咖啡馆', '云雀花店', '新城五金', '云海照相馆'
    ];
    var SHOP_THEME = {
      '云上食堂': { key: 'c01_cafe' }, '新生纪书店': { key: 'c01_book' },
      '蓝石茶馆': { key: 'c01_tea' }, '云海面包房': { key: 'c01_bakery' },
      '观云杂货': { key: 'c01_mart' }, '云顶衣铺': { key: 'c01_mart' },
      '天空邮局': { key: 'dutyRoom' }, '云端药房': { key: 'clinicRoom' },
      '蓝石咖啡馆': { key: 'c01_cafe' }, '云雀花店': { key: 'c01_flower' },
      '新城五金': { key: 'workshop' }, '云海照相馆': { key: 'homeOffice' }
    };
    blocks.forEach(function (bk, bi) {
      var sideX = bk[0] < 0 ? 1 : -1;           // 朝向街道的一侧
      var fx = bk[0] + sideX * (bk[2] / 2 + 0.06);
      var z0 = bk[1] - bk[3] / 2, z1 = bk[1] + bk[3] / 2;
      var len = z1 - z0 - 3;
      var nm = SHOP_SIGNS[(bi * 2) % SHOP_SIGNS.length], nm2 = SHOP_SIGNS[(bi * 2 + 1) % SHOP_SIGNS.length];
      // 真橱窗 + 真店门（C01 立面批次）
      var C01s2 = XF.world.skyC01;
      if (C01s2) {
        var Fsh = new C01s2.Facade({ bx: wx(bk[0] + sideX * (bk[2] / 2)), bz: wz(bk[1]), ex: [0, 1], nx: [sideX, 0], seed: 40 + bi, frameCol: 0x3c464e });
        var w1 = SHOP_THEME[nm] || SHOP_THEME['观云杂货'];
        var w2 = SHOP_THEME[nm2] || SHOP_THEME['观云杂货'];
        Fsh.shopWin({ u: -len * 0.25, w: len * 0.42, yc: 1.75, h: 2.7, roomKey: w1.key, room: { shopName: nm } });
        Fsh.shopWin({ u: len * 0.25, w: len * 0.42, yc: 1.75, h: 2.7, roomKey: w2.key, room: { shopName: nm2 } });
        Fsh.shopDoor({ u: 0, dw: 3.2, dh: 2.8 });
        facades.push(Fsh);
      }
      // 雨棚（沿街挑出 1.9m）
      box(fx + sideX * 1.0, 3.5, bk[1], 0.06, 0.16, len + 0.4, AW_COL[bi % AW_COL.length]);
      box(fx + sideX * 1.9, 3.32, bk[1], 0.9, 0.1, len + 0.4, MAT.white2);
      // 店招（两块）
      sign(nm, Math.min(6.4, len * 0.42), 0.95, fx + sideX * 0.12, 4.15, bk[1] - len * 0.25, sideX > 0 ? Math.PI / 2 : -Math.PI / 2, { size: 46, bg: '#123f57', fg: '#ffe9b8' });
      sign(nm2, Math.min(6.4, len * 0.42), 0.95, fx + sideX * 0.12, 4.15, bk[1] + len * 0.25, sideX > 0 ? Math.PI / 2 : -Math.PI / 2, { size: 46, bg: '#0f3f56', fg: '#eaf8ff' });
      // 门口：花箱 / 长椅 / 小黑板
      for (var k3 = 0; k3 < 4; k3++) {
        var pz2 = z0 + 2.4 + k3 * (len / 4);
        cyl(fx + sideX * 1.5, 0.32, pz2, 0.34, 0.28, 0.62, 10, MAT.white2);
        var lv3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), k3 % 2 ? MAT.green : MAT.green2);
        lv3.position.set(wx(fx + sideX * 1.5), wy(0.92), wz(pz2)); lv3.castShadow = true; S.group.add(lv3);
        ccircle(fx + sideX * 1.5, pz2, 0.4, 0, 1.1, 'skypot');
      }
      box(fx + sideX * 2.2, 0.48, bk[1] + len * 0.36, 0.5, 0.08, 1.9, MAT.wood);
      box(fx + sideX * 2.5, 0.72, bk[1] + len * 0.36, 0.08, 0.42, 1.9, MAT.wood);
      ccircle(fx + sideX * 2.2, bk[1] + len * 0.36, 0.9, 0, 0.8, 'skybench');
    });
    // —— 斑马线（4 处过街）+ 街名路牌 ——
    [104, 160, 216, 272].forEach(function (cz2) {
      for (var q = 0; q < 12; q++) {
        box(-15 + q * 2.7, 0.045, cz2, 1.5, 0.02, 3.6, MAT.white2);
      }
    });
    sign('云上街道 · YUNSHANG ST', 7.2, 0.8, -19, 4.0, 104, Math.PI / 2, { size: 40, bg: '#123f57', fg: '#eaf8ff' });
    sign('B1 新城环线 · 站台 →', 5.4, 0.72, 19, 4.0, 160, -Math.PI / 2, { size: 38, bg: '#0f3f56', fg: '#ffe9b8' });

    sign('新生纪 · 云上生活馆', 12, 2.4, -50, 8.9, 113.8, 0, { size: 60, bg: '#0f3f56', fg: '#f2fbff' });
    sign('方岛特产 · 云海茶', 10, 2.2, 50, 8.9, 119.8, 0, { size: 58, bg: '#123f57', fg: '#eaf8ff' });
    sign('观云台 →', 7.6, 1.9, 0, 5.6, 100, 0, { size: 76, bg: '#0f4f6b', fg: '#dff6ff' });
    // 街道中央的云纹地标
    for (var k = 0; k < 5; k++) {
      var ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 24), new THREE.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.35, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(wx(0), wy(0.06), wz(108 + k * 44)); S.group.add(ring);
    }
  }

  // =====================================================================
  // 云巅之光酒店（大堂 + 504）
  // =====================================================================
  function buildHotel() {
    var cx = -130, cz = 152;
    // 建筑外壳：白色壳体 + 四面薄墙（大堂/客房都在里面，不能是实心盒子）
    var hb = new W.Builder();
    hb.box(86, 26, 0.7, wx(cx), wy(13), wz(cz - 29));
    hb.box(0.7, 26, 58, wx(cx - 43), wy(13), wz(cz));
    hb.box(0.7, 26, 58, wx(cx + 43), wy(13), wz(cz));
    hb.box(30, 26, 0.7, wx(cx - 28), wy(13), wz(cz + 29));
    hb.box(30, 26, 0.7, wx(cx + 28), wy(13), wz(cz + 29));
    hb.box(86, 0.6, 58, wx(cx), wy(26), wz(cz));
    hb.box(86, 0.4, 58, wx(cx), wy(15.4), wz(cz));  // 大堂吊顶（挑高 15m）
    S.group.add(hb.mesh(MAT.white, true, true));
    cbox(cx, cz - 29, 86, 1.2, 0, 26, 'building');
    cbox(cx - 43, cz, 1.2, 58, 0, 26, 'building');
    cbox(cx + 43, cz, 1.2, 58, 0, 26, 'building');
    cbox(cx - 28, cz + 29, 30, 1.2, 0, 26, 'building');
    cbox(cx + 28, cz + 29, 30, 1.2, 0, 26, 'building');
    var shellMat = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.42, metalness: 0.06 });
    [[-152, 28.6, 146, 24, 10, 19], [-130, 31.6, 152, 27, 11, 21], [-108, 27.6, 147, 22, 9, 18]].forEach(function (s) {
      var sp = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 18), shellMat);
      sp.scale.set(s[3], s[4], s[5]); sp.position.set(wx(s[0]), wy(s[1]), wz(s[2]));
      sp.castShadow = true; S.group.add(sp);
    });
    // 考据：小方趣生活1 第21章 傍晚金色反光——檐口暖金泛光条（不改主灯，仅沿壳体檐口勾边）
    [[cx, cz + 29.2, 86, 0.3, 0.18], [cx, cz - 29.2, 86, 0.3, 0.18], [cx - 43.2, cz, 0.3, 58, 0.18], [cx + 43.2, cz, 0.3, 58, 0.18]].forEach(function (e) {
      var eave = new THREE.Mesh(new THREE.BoxGeometry(e[2], e[4], e[3]), MAT.glowWarm);
      eave.position.set(wx(e[0]), wy(25.6), wz(e[1])); eave.castShadow = false; S.group.add(eave);
      var eave2 = eave.clone(); eave2.position.y = wy(15.6); S.group.add(eave2);
    });
    // 真实客房窗：四面 3D 窗框 + 玻璃 + 窗内不同房型陈设（六层，六大房型轮换）
    var HOTEL_KEYS = ['c01_hotelA', 'c01_hotelB', 'c01_hotelC', 'c01_hotelD', 'c01_hotelE', 'c01_hotelF'];
    var hotelFas = [];
    var C01h = XF.world.skyC01;
    if (C01h) {
      var sides = [
        { bx: wx(cx), bz: wz(cz + 29), ex: [1, 0], nx: [0, 1], us: [-32, -16, 0, 16, 32] },
        { bx: wx(cx), bz: wz(cz - 29), ex: [1, 0], nx: [0, -1], us: [-32, -16, 0, 16, 32] },
        { bx: wx(cx + 43), bz: wz(cz), ex: [0, 1], nx: [1, 0], us: [-20, -7, 7, 20] },
        { bx: wx(cx - 43), bz: wz(cz), ex: [0, 1], nx: [-1, 0], us: [-20, -7, 7, 20] }
      ];
      sides.forEach(function (sd, si) {
        var Fh = new C01h.Facade({ bx: sd.bx, bz: sd.bz, ex: sd.ex, nx: sd.nx, seed: 50 + si, frameCol: 0x9fb0ba });
        for (var f = 0; f < 6; f++) {
          var by = 4.2 + f * 4.2;
          var k = f === 0 ? 'c01_lobbySky' : HOTEL_KEYS[(f - 1) % 6];
          sd.us.forEach(function (u) {
            Fh.win({ u: u, yc: by, w: 12, h: 2.0, roomKey: k, room: { floorY: by - 2.0, rw: 12.6, rh: 3.0, rd: 2.2 } });
          });
        }
        hotelFas.push(Fh);
      });
    }
    // 入口雨棚 + 招牌
    box(cx, 3.2, cz + 30, 26, 0.5, 8, MAT.white);
    if (C01h) {
      var FEh = new C01h.Facade({ bx: wx(cx), bz: wz(cz + 29), ex: [1, 0], nx: [0, 1], seed: 59, frameCol: 0x9fb0ba });
      FEh.openDoor({ u: 0, dw: 10, dh: 3.6, doorCol: 0x7a5236 });
      hotelFas.push(FEh);
    }
    sign('云巅之光酒店', 22, 3.4, cx, 8.4, cz + 29.6, 0, { size: 108, sub: 'CLOUDTOP LIGHT HOTEL', subSize: 34, bg: '#0f3f56', fg: '#ffe9b0' });
    cyl(cx - 15, 2.6, cz + 31, 0.16, 0.2, 5.2, 8, MAT.gold);
    cyl(cx + 15, 2.6, cz + 31, 0.16, 0.2, 5.2, 8, MAT.gold);
    // 大堂（真实可行走）
    buildHotelLobby(cx, cz);
    hotelFas.forEach(function (f) { f.commit(S.group); });
    // 5F 504 房间
    buildRoom504(cx, cz);
  }

  function buildHotelLobby(cx, cz) {
    var ft = paveTexture('#d8c9b4', 'rgba(160,130,90,.4)', 5); ft.repeat.set(6, 4);
    var fl = new THREE.Mesh(new THREE.PlaneGeometry(84, 56), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.45, metalness: 0.05 }));
    fl.rotation.x = -Math.PI / 2; fl.position.set(wx(cx), wy(0.05), wz(cz)); fl.receiveShadow = true; S.group.add(fl);
    // 内墙（南面留门）
    var wb = new W.Builder();
    wb.box(84, 15.4, 0.4, wx(cx), wy(7.7), wz(cz - 28));
    wb.box(0.4, 15.4, 56, wx(cx - 42), wy(7.7), wz(cz));
    wb.box(0.4, 15.4, 56, wx(cx + 42), wy(7.7), wz(cz));
    wb.box(28, 15.4, 0.4, wx(cx - 27), wy(7.7), wz(cz + 28));
    wb.box(28, 15.4, 0.4, wx(cx + 27), wy(7.7), wz(cz + 28));
    wb.box(26, 9.2, 0.4, wx(cx), wy(10.8), wz(cz + 28));
    S.group.add(wb.mesh(MAT.white, false, true));
    cbox(cx, cz - 28, 84, 0.8, 0, 6, 'wall');
    cbox(cx - 42, cz, 0.8, 56, 0, 6, 'wall');
    cbox(cx + 42, cz, 0.8, 56, 0, 6, 'wall');
    cbox(cx - 27, cz + 28, 28, 0.8, 0, 15.4, 'wall');
    cbox(cx + 27, cz + 28, 28, 0.8, 0, 15.4, 'wall');
    cbox(cx, cz + 28, 26, 0.8, 3.6, 9.2, 'wall');
    // 前台
    box(cx, 0.6, cz - 16, 18, 1.2, 1.2, MAT.white2);
    box(cx, 1.24, cz - 16, 18.4, 0.08, 1.4, MAT.gold);
    cbox(cx, cz - 16, 18, 1.4, 0, 1.3, 'counter');
    sign('前台 · RECEPTION', 10, 0.9, cx, 2.6, cz - 15.4, 0, { size: 48, bg: '#123f57', fg: '#eaf8ff' });
    // 沙发组 + 茶几
    [[-14, 8, 0], [14, 8, Math.PI], [0, 18, 0]].forEach(function (s) {
      box(cx + s[0], 0.42, cz + s[1], 5, 0.7, 2.0, MAT.blue, s[2]);
      box(cx + s[0], 0.85, cz + s[1] - 0.9, 5, 0.9, 0.3, MAT.blue, s[2]);
      cbox(cx + s[0], cz + s[1], 5.2, 2.2, 0, 0.9, 'sofa');
    });
    box(cx, 0.4, cz + 13, 4.0, 0.5, 2.2, MAT.wood);
    // 电梯（发光门）
    box(cx + 30, 2.0, cz - 12, 4.2, 4.0, 0.4, MAT.steel);
    box(cx + 28.8, 2.0, cz - 11.76, 1.6, 3.6, 0.1, MAT.glowCyan);
    box(cx + 31.2, 2.0, cz - 11.76, 1.6, 3.6, 0.1, MAT.glowCyan);
    sign('客房电梯 · 5F → 504', 6, 0.8, cx + 30, 4.5, cz - 11.6, 0, { size: 42, bg: '#0f3f57', fg: '#eaf8ff' });
    // 大堂吊灯 + 地毯
    var ch = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), MAT.glowWarm);
    ch.position.set(wx(cx), wy(10.4), wz(cz)); S.group.add(ch);
    cyl(cx, 12.9, cz, 0.06, 0.06, 5.0, 6, MAT.steel);
    var ll = new THREE.PointLight(0xffe3bb, 0.9, 46, 2);
    ll.position.set(wx(cx), wy(9.8), wz(cz)); S.group.add(ll);
    var carpet = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), new THREE.MeshStandardMaterial({ color: 0x244a63, roughness: 0.9 }));
    carpet.rotation.x = -Math.PI / 2; carpet.position.set(wx(cx), wy(0.07), wz(cz + 6)); S.group.add(carpet);
    // 考据：小方趣生活1 第21章 大堂水晶吊灯（主灯球体保留，周围垂一圈多面水晶吊坠）
    (function () {
      var crystalMat = new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85, emissive: 0x9fd8ee, emissiveIntensity: 0.25 });
      for (var k = 0; k < 6; k++) {
        var a = k / 6 * Math.PI * 2;
        var wire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.8, 6), MAT.steel);
        wire.position.set(wx(cx + Math.cos(a) * 1.2), wy(10.0), wz(cz + Math.sin(a) * 1.2)); S.group.add(wire);
        var cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), crystalMat);
        cr.position.set(wx(cx + Math.cos(a) * 1.2), wy(9.45), wz(cz + Math.sin(a) * 1.2)); cr.castShadow = false; S.group.add(cr);
      }
      var halo = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 6, 32), MAT.glowWarm);
      halo.rotation.x = Math.PI / 2; halo.position.set(wx(cx), wy(10.3), wz(cz)); S.group.add(halo);
    })();
    // 考据：小方趣生活1 第21章 大理石地面拼花（中央圆形大理石镶花）
    (function () {
      var md = U.canvas(512, 512, function (ctx, w, h) {
        ctx.fillStyle = '#e9e2d4'; ctx.fillRect(0, 0, w, h);
        var rg = ctx.createRadialGradient(256, 256, 30, 256, 256, 250);
        rg.addColorStop(0, '#f6f1e6'); rg.addColorStop(0.7, '#ddd3c1'); rg.addColorStop(1, '#c9bda7');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(120,100,70,.55)'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(256, 256, 210, 0, 6.3); ctx.stroke();
        ctx.beginPath(); ctx.arc(256, 256, 120, 0, 6.3); ctx.stroke();
        ctx.fillStyle = 'rgba(150,128,88,.5)';
        for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(256 + Math.cos(a) * 165, 256 + Math.sin(a) * 165, 40, 16, a, 0, 6.3); ctx.fill(); }
      });
      var med = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshStandardMaterial({ map: U.tex(md, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), roughness: 0.4, metalness: 0.05 }));
      med.rotation.x = -Math.PI / 2; med.position.set(wx(cx), wy(0.08), wz(cz - 4)); med.receiveShadow = true; S.group.add(med);
    })();
    // 考据：小方趣生活1 第21章 大堂热带盆栽（棕榈 ×2 + 龟背竹，贴墙不堵通道）
    (function () {
      var potMat = MAT.white2, leafA = MAT.green, leafB = MAT.green2;
      [[cx - 37, cz - 21, 1], [cx + 37, cz - 21, 1]].forEach(function (p, pi) {
        cyl(p[0], 0.35, p[1], 0.5, 0.62, 0.7, 10, potMat);
        var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.9 }));
        trunk.position.set(wx(p[0]), wy(1.9), wz(p[1])); trunk.castShadow = true; S.group.add(trunk);
        for (var k = 0; k < 5; k++) {
          var la = k / 5 * Math.PI * 2;
          var lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), k % 2 ? leafA : leafB);
          lf.position.set(wx(p[0] + Math.cos(la) * 0.7), wy(3.2 + (k % 2) * 0.3), wz(p[1] + Math.sin(la) * 0.7));
          lf.scale.set(1.3, 0.55, 1.3); lf.castShadow = true; S.group.add(lf);
        }
      });
      // 龟背竹（沙发旁）
      cyl(cx - 15, 0.3, cz + 19, 0.45, 0.55, 0.6, 10, potMat);
      for (var b = 0; b < 4; b++) {
        var ba = b / 4 * Math.PI * 2 + 0.5;
        var bl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), b % 2 ? leafB : leafA);
        bl.position.set(wx(cx - 15 + Math.cos(ba) * 0.5), wy(1.35 + (b % 2) * 0.35), wz(cz + 19 + Math.sin(ba) * 0.5));
        bl.scale.set(1.15, 0.7, 1.15); bl.castShadow = true; S.group.add(bl);
      }
    })();
    // 自动门（贴着外墙）
    cbox(cx, cz + 28, 9, 1.2, 0, 3.4, 'door');
  }

  function buildRoom504(cx, cz) {
    var y0 = 20.6;
    var RX = cx - 34, RZ = cz - 22, RW = 28, RD = 18; // 504 套间：28m × 18m
    // 地毯 + 地板
    var fl = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), new THREE.MeshStandardMaterial({ color: 0x3b4652, roughness: 0.55, metalness: 0.12 }));
    fl.rotation.x = -Math.PI / 2; fl.position.set(wx(RX + RW / 2), wy(y0 + 0.04), wz(RZ + RD / 2)); fl.receiveShadow = true; S.group.add(fl);
    cbox(RX + RW / 2, RZ + RD / 2, RW, RD, y0 - 0.2, y0 + 0.06, 'skyplatform');
    var rug = new THREE.Mesh(new THREE.PlaneGeometry(12, 7), new THREE.MeshStandardMaterial({ color: 0x2a4a60, roughness: 0.95 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(wx(RX + 13), wy(y0 + 0.06), wz(RZ + 7)); S.group.add(rug);
    // 墙体
    var wb = new W.Builder();
    wb.box(RW, 4.4, 0.4, wx(RX + RW / 2), wy(y0 + 2.2), wz(RZ));
    wb.box(0.4, 4.4, RD, wx(RX), wy(y0 + 2.2), wz(RZ + RD / 2));
    wb.box(0.4, 4.4, RD, wx(RX + RW), wy(y0 + 2.2), wz(RZ + RD / 2));
    wb.box(12, 4.4, 0.4, wx(RX + 6), wy(y0 + 2.2), wz(RZ + RD));
    wb.box(8, 4.4, 0.4, wx(RX + 24), wy(y0 + 2.2), wz(RZ + RD));
    wb.box(RW, 0.24, RD, wx(RX + RW / 2), wy(y0 + 4.52), wz(RZ + RD / 2));
    S.group.add(wb.mesh(MAT.white, false, true));
    cbox(RX + RW / 2, RZ, RW, 0.8, y0, y0 + 4.4, 'wall');
    cbox(RX, RZ + RD / 2, 0.8, RD, y0, y0 + 4.4, 'wall');
    cbox(RX + 6, RZ + RD, 12, 0.8, y0, y0 + 4.4, 'wall');
    cbox(RX + 24, RZ + RD, 8, 0.8, y0, y0 + 4.4, 'wall');
    cbox(RX + 16, RZ + RD, 8.4, 0.8, y0, y0 + 4.4, 'door');
    // 东侧落地窗（看新城）
    var gw = new W.Builder();
    gw.box(0.1, 3.4, 10, wx(RX + RW), wy(y0 + 1.9), wz(RZ + 14));
    S.group.add(gw.mesh(MAT.glass, false, false));
    box(RX + RW, y0 + 1.9, RZ + 9, 0.12, 3.4, 0.2, MAT.steel);
    box(RX + RW, y0 + 1.9, RZ + 19, 0.12, 3.4, 0.2, MAT.steel);
    box(RX + RW, y0 + 0.36, RZ + 14, 0.5, 0.24, 10.4, MAT.white2);
    var viewCv = U.canvas(1024, 512, function (ctx, w, h) {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#a9d8ee'); g.addColorStop(0.55, '#e6f2f8'); g.addColorStop(1, '#fdf6ea');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(130,152,170,.5)';
      ctx.beginPath(); ctx.moveTo(0, 380); ctx.lineTo(110, 290); ctx.lineTo(210, 340); ctx.lineTo(330, 250); ctx.lineTo(470, 330); ctx.lineTo(620, 270); ctx.lineTo(780, 340); ctx.lineTo(900, 290); ctx.lineTo(1024, 350); ctx.lineTo(1024, 512); ctx.lineTo(0, 512); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      for (var i = 0; i < 7; i++) { ctx.beginPath(); ctx.ellipse(100 + i * 150, 400 + (i % 2) * 22, 90, 16, 0, 0, 6.3); ctx.fill(); }
    });
    var view = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), new THREE.MeshBasicMaterial({ map: U.tex(viewCv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), transparent: true, depthWrite: false }));
    view.rotation.y = -Math.PI / 2; view.position.set(wx(RX + RW + 0.5), wy(y0 + 7.4), wz(RZ + 12)); S.group.add(view);

    // 双层睡眠舱（西墙）
    var podMat = new THREE.MeshStandardMaterial({ color: 0xf3f5f7, roughness: 0.4, metalness: 0.1 });
    var matMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ef, roughness: 0.9 });
    var podX = RX + 2.1, podZ = RZ + 8.4;
    box(podX, y0 + 0.5, podZ, 3.4, 1.0, 8.6, podMat);
    box(podX, y0 + 1.08, podZ, 2.9, 0.2, 7.6, matMat);
    box(podX, y0 + 2.36, podZ, 3.4, 0.22, 8.6, podMat);
    box(podX, y0 + 2.56, podZ, 2.9, 0.2, 7.6, matMat);
    box(podX, y0 + 3.16, podZ, 3.4, 0.2, 8.8, podMat);
    [[podZ - 4.2], [podZ + 4.2]].forEach(function (pz) {
      box(podX - 1.5, y0 + 1.7, pz[0], 0.14, 3.0, 0.14, MAT.steel);
      box(podX + 1.5, y0 + 1.7, pz[0], 0.14, 3.0, 0.14, MAT.steel);
    });
    [1.0, 2.5].forEach(function (yy) {
      var strip = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.08), new THREE.MeshBasicMaterial({ color: 0x5fc8ff }));
      strip.position.set(wx(podX), wy(y0 + yy), wz(podZ + 4.36)); S.group.add(strip);
      // 考据：小方趣生活1 第21章 舱壁呼吸灯带（幽蓝 + 暖黄两条，内侧壁对称）
      var stripW = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.08), MAT.glowWarm);
      stripW.position.set(wx(podX), wy(y0 + yy), wz(podZ - 4.36)); S.group.add(stripW);
    });
    // 考据：小方趣生活1 第21章 上铺弧形楼梯：踏板自带柔和感应夜灯（踏面边暖黄细条）+ 隐藏扶手
    (function () {
      var stairX = podX - 2.5;
      for (var i = 0; i < 5; i++) {
        var sy = 0.23 + i * 0.46, sz = podZ - 3.4 + i * 0.55;
        box(stairX, y0 + sy, sz, 1.1, 0.46, 0.55, podMat);
        var edge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.06), MAT.glowWarm);
        edge.position.set(wx(stairX), wy(y0 + sy + 0.2), wz(sz + 0.26)); edge.castShadow = false; S.group.add(edge);
      }
      var hand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.0, 6), MAT.steel);
      hand.rotation.x = Math.atan2(2.3, 2.2); hand.position.set(wx(stairX - 0.5), wy(y0 + 2.2), wz(podZ - 2.2)); S.group.add(hand);
    })();
    // 考据：小方趣生活1 第21章 下铺舱门口豆袋懒人沙发 + 固定式小边桌
    (function () {
      var bag = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 10), new THREE.MeshStandardMaterial({ color: 0x5a6b7a, roughness: 0.95 }));
      bag.position.set(wx(RX + 9), wy(y0 + 0.45), wz(RZ + 3.5)); bag.scale.set(1, 0.72, 1); bag.castShadow = true; S.group.add(bag);
      box(RX + 11.6, y0 + 0.24, RZ + 3.2, 0.8, 0.48, 0.8, MAT.wood);
      box(RX + 11.6, y0 + 0.5, RZ + 3.2, 0.9, 0.06, 0.9, MAT.white2);
    })();
    // 考据：小方趣生活1 第21章 书桌上的无线充电板（圆盘 + 充电指示灯）
    (function () {
      var pad = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 18), MAT.dark);
      pad.position.set(wx(RX + 12.4), wy(y0 + 0.84), wz(RZ + 2.4)); S.group.add(pad);
      var padRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 6, 18), MAT.glowCyan);
      padRing.rotation.x = Math.PI / 2; padRing.position.set(wx(RX + 12.4), wy(y0 + 0.87), wz(RZ + 2.4)); S.group.add(padRing);
    })();
    // 舱帘
    box(podX + 1.76, y0 + 1.1, podZ, 0.08, 1.8, 7.4, new THREE.MeshStandardMaterial({ color: 0x4c5560, roughness: 0.95 }));
    box(podX + 1.76, y0 + 2.7, podZ, 0.08, 1.5, 7.4, new THREE.MeshStandardMaterial({ color: 0x4c5560, roughness: 0.95 }));
    cbox(podX, podZ, 3.6, 8.8, y0, y0 + 3.2, 'bed');

    // 书桌 + 双曲面屏
    box(RX + 15, y0 + 0.74, RZ + 1.8, 10, 0.12, 2.2, MAT.white);
    box(RX + 15, y0 + 0.36, RZ + 1.8, 0.2, 0.7, 1.9, MAT.steel);
    var scrMat = new THREE.MeshStandardMaterial({ color: 0x0d2230, roughness: 0.25, metalness: 0.4, emissive: 0x1b5a78, emissiveIntensity: 0.9 });
    var scr1 = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.2, 24, 1, true, -0.65, 1.3), scrMat);
    scr1.rotation.x = Math.PI / 2; scr1.rotation.z = Math.PI;
    scr1.position.set(wx(RX + 13.4), wy(y0 + 1.55), wz(RZ + 2.0)); S.group.add(scr1);
    var scr2 = scr1.clone(); scr2.position.x = wx(RX + 17.4); S.group.add(scr2);
    box(RX + 15, y0 + 0.84, RZ + 2.6, 4.4, 0.06, 0.5, MAT.dark);
    cyl(RX + 15, y0 + 0.5, RZ + 4.2, 0.42, 0.42, 0.1, 14, MAT.dark);
    box(RX + 15, y0 + 0.9, RZ + 4.6, 0.6, 0.9, 0.12, MAT.dark);

    // 卫生间（玻璃隔断 + 浴缸）
    var bathGlass = new W.Builder();
    bathGlass.box(0.1, 3.6, 6.2, wx(RX + 21), wy(y0 + 1.8), wz(RZ + 3.4));
    bathGlass.box(6.2, 3.6, 0.1, wx(RX + 24), wy(y0 + 1.8), wz(RZ + 6.5));
    S.group.add(bathGlass.mesh(MAT.glass, false, false));
    box(RX + 24.4, y0 + 0.5, RZ + 2.4, 5.2, 0.9, 3.0, MAT.white);
    box(RX + 24.4, y0 + 0.92, RZ + 2.4, 4.6, 0.34, 2.4, MAT.water);
    box(RX + 26.2, y0 + 1.1, RZ + 1.0, 0.3, 2.0, 0.3, MAT.steel);
    box(RX + 25.6, y0 + 2.0, RZ + 1.0, 1.2, 0.12, 0.3, MAT.steel);
    // 房门（南墙）
    box(RX + 17, y0 + 1.55, RZ + RD, 1.9, 3.1, 0.2, MAT.wood);
    box(RX + 17, y0 + 1.9, RZ + RD - 0.1, 0.14, 0.24, 0.08, MAT.gold);
    // 房卡槽 + 控制面板
    box(RX + 13.6, y0 + 1.5, RZ + RD - 0.12, 1.6, 1.1, 0.12, MAT.dark);
    var panel = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), new THREE.MeshBasicMaterial({ color: 0x8fe9ff }));
    panel.position.set(wx(RX + 13.6), wy(y0 + 1.5), wz(RZ + RD - 0.2)); panel.rotation.y = Math.PI; S.group.add(panel);
    // 行李架 + 小沙发
    box(RX + 9, y0 + 0.36, RZ + RD - 1.6, 2.6, 0.4, 1.0, MAT.steel);
    box(RX + 9, y0 + 0.85, RZ + RD - 1.6, 2.2, 0.5, 0.7, MAT.blueDeep);
    // 顶灯 + 室内补光
    for (var cl = -1; cl <= 1; cl++) {
      var lamp2 = new THREE.Mesh(new THREE.BoxGeometry(8, 0.06, 0.4), MAT.glowWarm);
      lamp2.position.set(wx(RX + 14 + cl * 6), wy(y0 + 4.36), wz(RZ + 9)); S.group.add(lamp2);
    }
    var rl = new THREE.PointLight(0xffe6c4, 0.9, 30, 2);
    rl.position.set(wx(RX + 14), wy(y0 + 4.0), wz(RZ + 9)); S.group.add(rl);
    var rl2 = new THREE.PointLight(0x8fd8ff, 0.35, 14, 2);
    rl2.position.set(wx(RX + 23), wy(y0 + 2.4), wz(RZ + 14)); S.group.add(rl2);
    sign('504 · 云巅之光', 4.6, 0.8, RX + 17, y0 + 3.7, RZ + RD - 0.22, Math.PI, { size: 46, bg: '#0f3f57', fg: '#ffe9b0' });
  }

  // =====================================================================
  // 新生纪纪念馆
  // =====================================================================
  function buildMemorial() {
    var cx = 120, cz = 150;
    // 建筑：薄外墙 + 屋面（内厅可以走进去）
    var mb = new W.Builder();
    mb.box(78, 20, 0.8, wx(cx), wy(10), wz(cz - 27));
    mb.box(0.8, 20, 54, wx(cx - 39), wy(10), wz(cz));
    mb.box(0.8, 20, 54, wx(cx + 39), wy(10), wz(cz));
    mb.box(28, 20, 0.8, wx(cx - 25), wy(10), wz(cz + 27));
    mb.box(28, 20, 0.8, wx(cx + 25), wy(10), wz(cz + 27));
    mb.box(78, 0.6, 54, wx(cx), wy(20.1), wz(cz));
    S.group.add(mb.mesh(MAT.white2, true, true));
    cbox(cx, cz - 27, 78, 1.2, 0, 20, 'wall');
    cbox(cx - 39, cz, 1.2, 54, 0, 20, 'wall');
    cbox(cx + 39, cz, 1.2, 54, 0, 20, 'wall');
    cbox(cx - 25, cz + 27, 28, 1.2, 0, 20, 'wall');
    cbox(cx + 25, cz + 27, 28, 1.2, 0, 20, 'wall');
    box(cx, 20.2, cz, 82, 0.6, 58, MAT.white2);
    // 竖向石缝
    for (var i = -3; i <= 3; i++) box(cx + i * 11, 10, cz + 27.2, 0.5, 20, 0.2, MAT.gray);
    // 入口（真门洞，直通门厅展厅）
    box(cx, 5.6, cz + 27.2, 18, 0.5, 0.8, MAT.white);
    sign('新生纪纪念馆', 20, 3.0, cx, 8.4, cz + 27.4, 0, { size: 104, sub: 'THE REBIRTH MEMORIAL', subSize: 32, bg: '#2a3a44', fg: '#f2f8fb' });
    // 内厅
    var ft = paveTexture('#bcc4c9', 'rgba(120,134,146,.45)', 5); ft.repeat.set(8, 5);
    var fl = new THREE.Mesh(new THREE.PlaneGeometry(74, 50), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.5 }));
    fl.rotation.x = -Math.PI / 2; fl.position.set(wx(cx), wy(0.06), wz(cz)); fl.receiveShadow = true; S.group.add(fl);
    var wb = new W.Builder();
    wb.box(74, 19, 0.4, wx(cx), wy(9.5), wz(cz - 25));
    wb.box(0.4, 19, 50, wx(cx - 37), wy(9.5), wz(cz));
    wb.box(0.4, 19, 50, wx(cx + 37), wy(9.5), wz(cz));
    wb.box(28, 19, 0.4, wx(cx - 22), wy(9.5), wz(cz + 25));
    wb.box(28, 19, 0.4, wx(cx + 22), wy(9.5), wz(cz + 25));
    S.group.add(wb.mesh(MAT.white2, false, true));
    cbox(cx, cz - 25, 74, 0.8, 0, 19, 'wall');
    cbox(cx - 37, cz, 0.8, 50, 0, 19, 'wall');
    cbox(cx + 37, cz, 0.8, 50, 0, 19, 'wall');
    cbox(cx - 22, cz + 25, 28, 0.8, 0, 19, 'wall');
    cbox(cx + 22, cz + 25, 28, 0.8, 0, 19, 'wall');
    // 展墙（时间轴）
    var panels = ['天空王国 · 建立', '蓝石时代 · 辉煌', '第一次危机', '坠落之夜', '方岛 · 重生'];
    panels.forEach(function (t, k) {
      var sx = cx - 28 + k * 14;
      box(sx, 2.6, cz - 24.6, 11.6, 4.0, 0.2, new THREE.MeshStandardMaterial({ color: 0x33424c, roughness: 0.8 }));
      sign(t, 10.2, 1.3, sx, 3.5, cz - 24.4, 0, { size: 46, bg: 'none', fg: '#dff6ff' });
      var cv2 = U.canvas(512, 256, function (ctx, w, h) {
        ctx.fillStyle = '#1a2b36'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(120,200,240,.18)';
        for (var q = 0; q < 60; q++) ctx.fillRect((q * 37) % w, (q * 53) % h, 6 + (q % 5) * 4, 4);
        ctx.fillStyle = 'rgba(140,220,255,.5)'; ctx.font = '900 60px "Microsoft YaHei"'; ctx.textAlign = 'center'; ctx.fillText('0' + (k + 1), w / 2, h / 2);
      });
      var pm = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.2), new THREE.MeshBasicMaterial({ map: U.tex(cv2, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }) }));
      pm.position.set(wx(sx), wy(1.5), wz(cz - 24.38)); S.group.add(pm);
    });
    // 中央：蓝石生物模型
    var pedestal = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 1.2, 24), MAT.white2);
    pedestal.position.set(wx(cx), wy(0.6), wz(cz - 2)); S.group.add(pedestal);
    ccircle(cx, cz - 2, 4.5, 0, 1.3, 'expo');
    var ringG = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.08, 6, 40), MAT.glowCyan);
    ringG.rotation.x = Math.PI / 2; ringG.position.set(wx(cx), wy(1.22), wz(cz - 2)); S.group.add(ringG);
    var model = new THREE.Group();
    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 0), MAT.crystal); model.add(core);
    for (var s = 0; s < 7; s++) {
      var spike = new THREE.Mesh(new THREE.ConeGeometry(0.36, 2.2 + (s % 3) * 0.5, 4), MAT.crystal);
      var a = s / 7 * Math.PI * 2;
      spike.position.set(Math.cos(a) * 1.2, 0.5 + (s % 2) * 0.4, Math.sin(a) * 1.2);
      spike.rotation.z = Math.cos(a) * 0.9; spike.rotation.x = Math.sin(a) * 0.9;
      model.add(spike);
    }
    model.position.set(wx(cx), wy(3.3), wz(cz - 2));
    S.group.add(model); S.animated.push({ type: 'spin', obj: model, speed: 0.25 });
    var coreLight = new THREE.PointLight(0x3f7cff, 1.2, 22, 2);
    coreLight.position.set(wx(cx), wy(3.2), wz(cz - 2)); S.group.add(coreLight);
    sign('蓝石生物 · 灾难的象征', 10, 1.2, cx, 6.4, cz - 2, 0, { size: 52, bg: '#101c26', fg: '#9fd0ff' });
    // 考据：小方趣生活1 第21章 地缝游走动态影像幕（发光长条屏：雪山地缝游走/扑击姿态，内部幽光缓动）
    S.memorialScreens = S.memorialScreens || [];
    (function () {
      var rng = U.rng(2021);
      var rc = U.canvas(1024, 256, function (ctx, w, h) {
        ctx.fillStyle = '#0a1622'; ctx.fillRect(0, 0, w, h);
        // 地裂缝隙
        ctx.strokeStyle = 'rgba(90,180,255,.5)'; ctx.lineWidth = 3;
        for (var c = 0; c < 5; c++) {
          var y = 40 + c * 44;
          ctx.beginPath(); ctx.moveTo(0, y);
          for (var x = 0; x <= w; x += 60) ctx.lineTo(x, y + (rng() - 0.5) * 30);
          ctx.stroke();
        }
        // 游走生物剪影（节肢轮廓 + 幽光眼）
        for (var k = 0; k < 3; k++) {
          var bx = 160 + k * 320, by = 120 + (k % 2) * 40;
          ctx.fillStyle = 'rgba(20,40,60,.9)';
          ctx.beginPath(); ctx.ellipse(bx, by, 46, 22, 0, 0, 6.3); ctx.fill();
          ctx.strokeStyle = 'rgba(60,120,160,.8)'; ctx.lineWidth = 3;
          for (var l = -2; l <= 2; l++) { ctx.beginPath(); ctx.moveTo(bx + l * 14, by); ctx.lineTo(bx + l * 22, by + 22); ctx.stroke(); }
          ctx.fillStyle = '#7fd8ff'; ctx.beginPath(); ctx.arc(bx + 30, by - 4, 5, 0, 6.3); ctx.fill();
        }
        ctx.fillStyle = 'rgba(150,220,255,.7)'; ctx.font = '600 30px "Microsoft YaHei"'; ctx.textAlign = 'center';
        ctx.fillText('地缝游走 · 蓝石生物复原影像', w / 2, 40);
      });
      var rm = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.4), new THREE.MeshBasicMaterial({ map: U.tex(rc, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), transparent: true, depthWrite: false, toneMapped: false }));
      rm.position.set(wx(cx + 36.6), wy(3.2), wz(cz + 2)); rm.rotation.y = -Math.PI / 2; S.group.add(rm);
      S.memorialScreens.push(rm);
    })();
    // 全息投影柱
    cyl(cx - 22, 2.4, cz + 2, 2.2, 2.6, 4.6, 20, new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.18, depthWrite: false }));
    ccircle(cx - 22, cz + 2, 2.4, 0, 4.6, 'expo');
    for (var hh = 0; hh < 5; hh++) {
      var ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.05, 6, 30), MAT.glowCyan);
      ring2.rotation.x = Math.PI / 2; ring2.position.set(wx(cx - 22), wy(1.2 + hh * 0.8), wz(cz + 2)); S.group.add(ring2);
    }
    sign('重建 · 新城规划', 9, 1.2, cx - 22, 5.6, cz + 2, 0, { size: 50, bg: '#0f3f56', fg: '#eaf8ff' });
    // 规划沙盘
    box(cx + 20, 0.7, cz + 2, 14, 0.9, 8, MAT.white2);
    cbox(cx + 20, cz + 2, 14, 8, 0, 1.0, 'expo');
    for (var b2 = 0; b2 < 30; b2++) {
      var bx2 = cx + 15 + (b2 % 10) * 1.2, bz2 = cz - 1.4 + Math.floor(b2 / 10) * 2.2;
      box(bx2, 0.98 + (b2 % 4) * 0.18, bz2, 0.7, 0.3 + (b2 % 4) * 0.36, 0.7, MAT.gold);
    }
    sign('新城规划沙盘 · 一比两千', 11, 1.2, cx + 20, 5.4, cz + 2, 0, { size: 48, bg: '#0f3f56', fg: '#eaf8ff' });
    // 真实落地窗：展柜 / 展板 / 沙盘（C01 立面批次）
    var C01m = XF.world.skyC01;
    if (C01m) {
      var memFas = [];
      var mSides = [
        { bx: wx(cx + 39), bz: wz(cz), ex: [0, 1], nx: [1, 0], us: [-16, 0, 16] },
        { bx: wx(cx - 39), bz: wz(cz), ex: [0, 1], nx: [-1, 0], us: [-16, 0, 16] },
        { bx: wx(cx), bz: wz(cz - 27), ex: [1, 0], nx: [0, -1], us: [-24, -12, 0, 12, 24] }
      ];
      mSides.forEach(function (sd, si) {
        var Fm = new C01m.Facade({ bx: sd.bx, bz: sd.bz, ex: sd.ex, nx: sd.nx, seed: 60 + si, frameCol: 0x9fb0ba });
        sd.us.forEach(function (u) { Fm.win({ u: u, yc: 5.4, w: 11, h: 6.4, roomKey: 'c01_memorial', room: { floorY: 0, rw: 12, rh: 4.2, rd: 2.4 } }); });
        memFas.push(Fm);
      });
      var Fme = new C01m.Facade({ bx: wx(cx), bz: wz(cz + 27), ex: [1, 0], nx: [0, 1], seed: 66, frameCol: 0x9fb0ba });
      Fme.openDoor({ u: 0, dw: 16, dh: 5.2, doorCol: 0x5a6a74 });
      memFas.push(Fme);
      memFas.forEach(function (f) { f.commit(S.group); });
    }
  }

  // =====================================================================
  // 观云台（透明观光电梯 + 球形观景层）
  // =====================================================================
  // =====================================================================
  // 未来规划馆（未来城市沙盘 / 生态农场 / 3D 打印工坊 / 留言墙）
  // =====================================================================
  function buildExpo() {
    var cx = -185, cz = 62, RW = 96, RD = 76;
    var x0 = cx - RW / 2, x1 = cx + RW / 2, z0 = cz - RD / 2, z1 = cz + RD / 2;
    // —— 地面 ——
    var ft = paveTexture('#e2e6e9', 'rgba(152,162,170,.38)', 5); ft.repeat.set(12, 9);
    var fl = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.42, metalness: 0.05 }));
    fl.rotation.x = -Math.PI / 2; fl.position.set(wx(cx), wy(0.07), wz(cz)); fl.receiveShadow = true; S.group.add(fl);

    // —— 外墙（北面留 18m 门洞）——
    var wb = new W.Builder();
    wb.box(RW, 24, 0.6, wx(cx), wy(12), wz(z1));
    wb.box(0.6, 24, RD, wx(x0), wy(12), wz(cz));
    wb.box(0.6, 24, RD, wx(x1), wy(12), wz(cz));
    wb.box(39, 24, 0.6, wx(cx - 28.5), wy(12), wz(z0));
    wb.box(39, 24, 0.6, wx(cx + 28.5), wy(12), wz(z0));
    wb.box(18, 14.6, 0.6, wx(cx), wy(16.7), wz(z0));
    S.group.add(wb.mesh(MAT.white, true, true));
    cbox(cx, z1, RW, 1.4, 0, 24, 'wall');
    cbox(x0, cz, 1.4, RD, 0, 24, 'wall');
    cbox(x1, cz, 1.4, RD, 0, 24, 'wall');
    cbox(cx - 28.5, z0, 39, 1.4, 0, 24, 'wall');
    cbox(cx + 28.5, z0, 39, 1.4, 0, 24, 'wall');

    // —— 入口真门洞、雨棚、招牌 ——
    var expoFas = [];
    var C01e = XF.world.skyC01;
    if (C01e) {
      var Fed = new C01e.Facade({ bx: wx(cx), bz: wz(z0), ex: [1, 0], nx: [0, -1], seed: 70, frameCol: 0x9fb0ba });
      Fed.openDoor({ u: 0, dw: 18, dh: 5.4, doorCol: 0x3f5b6e });
      expoFas.push(Fed);
    }
    var cn = new THREE.Mesh(new THREE.BoxGeometry(32, 0.42, 13), MAT.white);
    cn.position.set(wx(cx), wy(9.7), wz(z0 - 6)); cn.rotation.x = -0.07; cn.castShadow = true; S.group.add(cn);
    sign('未来规划馆', 24, 3.2, cx, 12.0, z0 - 0.34, 0, { size: 116, sub: 'FUTURE PLANNING HALL', subSize: 36, bg: '#123f57', fg: '#eaf8ff' });
    // 入口两侧花池
    [-13, 13].forEach(function (px) {
      box(cx + px, 0.35, z0 - 3, 5, 0.7, 5, MAT.white2);
      var can = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 1), MAT.green);
      can.position.set(wx(cx + px), wy(2.0), wz(z0 - 3)); can.scale.set(1.1, 0.8, 1.1); can.castShadow = true; S.group.add(can);
      cbox(cx + px, z0 - 3, 5, 5, 0, 0.8, 'plant');
    });

    // —— 屋面 + 斜插的叶片 + 高窗 ——
    box(cx, 24.35, cz, RW + 2, 0.5, RD + 2, MAT.white2);
    var leafMat = new THREE.MeshStandardMaterial({ color: 0xeef4f7, roughness: 0.32, metalness: 0.12, transparent: true, opacity: 0.95 });
    var leaf = new THREE.Mesh(new THREE.BoxGeometry(106, 0.5, 40), leafMat);
    leaf.position.set(wx(cx), wy(28.0), wz(cz - 16)); leaf.rotation.x = 0.24; leaf.castShadow = true; S.group.add(leaf);
    var cle = new W.Builder();
    cle.box(RW - 8, 3.2, 0.1, wx(cx), wy(21.4), wz(z1 - 0.5));
    cle.box(0.1, 3.2, RD - 10, wx(x0 + 0.5), wy(21.4), wz(cz));
    cle.box(0.1, 3.2, RD - 10, wx(x1 - 0.5), wy(21.4), wz(cz));
    S.group.add(cle.mesh(MAT.glass, false, false));

    // —— 序厅：服务台 + 环形吊屏 + 导览牌 ——
    box(cx + 26, 0.6, z0 + 9, 13, 1.2, 1.2, MAT.white2);
    box(cx + 26, 1.24, z0 + 9, 13.4, 0.08, 1.4, MAT.gold);
    cbox(cx + 26, z0 + 9, 13, 1.4, 0, 1.3, 'counter');
    sign('服务台 · 讲解器租借', 8, 0.7, cx + 26, 2.6, z0 + 9.7, 0, { size: 46, bg: '#0f3f57', fg: '#eaf8ff' });
    var ring = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.2, 8, 40), MAT.glowCyan);
    ring.rotation.x = Math.PI / 2; ring.position.set(wx(cx), wy(15.4), wz(z0 + 15)); S.group.add(ring);
    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.12, 8, 36), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.55 }));
    ring2.rotation.x = Math.PI / 2; ring2.position.set(wx(cx), wy(14.2), wz(z0 + 15)); S.group.add(ring2);
    sign('未来城市沙盘 · 向前', 5.4, 0.8, cx - 11, 3.0, z0 + 7, 0, { size: 44, bg: '#123f57', fg: '#dff6ff' });

    // —— 中央：未来城市沙盘（直径 17m）——
    var sx = cx, sz = cz + 4;
    cyl(sx, 0.5, sz, 8.4, 9.0, 1.0, 44, MAT.white2);
    var tbl = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.8, 0.18, 44), new THREE.MeshStandardMaterial({ color: 0x18323f, roughness: 0.45, metalness: 0.2 }));
    tbl.position.set(wx(sx), wy(1.08), wz(sz)); tbl.receiveShadow = true; S.group.add(tbl);
    ccircle(sx, sz, 9.0, 0, 1.2, 'expo');
    var rr = U.rng(9137), bMat = new THREE.MeshStandardMaterial({ color: 0xf4f7f9, roughness: 0.5 });
    for (var b = 0; b < 56; b++) {
      var ang = rr() * 6.283, rad = 1.3 + rr() * 5.9;
      var bx = sx + Math.cos(ang) * rad, bz = sz + Math.sin(ang) * rad;
      var hh = 0.3 + rr() * 1.7;
      box(bx, 1.18 + hh / 2, bz, 0.24 + rr() * 0.32, hh, 0.24 + rr() * 0.32, rr() > 0.45 ? MAT.white : MAT.blueDeep);
    }
    // 沙盘上的海与云
    var sea = new THREE.Mesh(new THREE.RingGeometry(5.2, 6.6, 40), new THREE.MeshBasicMaterial({ color: 0x2f8fb8, transparent: true, opacity: 0.5 }));
    sea.rotation.x = -Math.PI / 2; sea.position.set(wx(sx), wy(1.2), wz(sz)); S.group.add(sea);
    for (var cl2 = 0; cl2 < 9; cl2++) {
      var ca = cl2 / 9 * 6.283;
      var puffy = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
      puffy.position.set(wx(sx + Math.cos(ca) * (2 + (cl2 % 3))), wy(1.32), wz(sz + Math.sin(ca) * (2 + (cl2 % 3))));
      puffy.scale.set(1.6, 0.4, 1.2); S.group.add(puffy);
    }
    // 四根按键柱
    [[0, 10.6], [10.6, 0], [0, -10.6], [-10.6, 0]].forEach(function (d) {
      cyl(sx + d[0], 0.55, sz + d[1], 0.35, 0.42, 1.1, 12, MAT.steel);
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 14), MAT.glowCyan);
      cap.position.set(wx(sx + d[0]), wy(1.16), wz(sz + d[1])); S.group.add(cap);
    });

    // —— 东侧：生态农场 ——
    var fx = cx + 40;
    for (var t2 = 0; t2 < 3; t2++) {
      box(fx, 0.95 + t2 * 1.55, cz + 6, 3.6, 0.22, 30, MAT.white2);
      box(fx, 1.08 + t2 * 1.55, cz + 6, 3.0, 0.16, 28, new THREE.MeshStandardMaterial({ color: 0x3f6b3a, roughness: 0.95 }));
      for (var pl = 0; pl < 13; pl++) {
        var pz2 = cz - 7.6 + pl * 2.3;
        var lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.44, 0), MAT.green);
        lf.position.set(wx(fx - 0.5 + (pl % 2) * 0.9), wy(1.38 + t2 * 1.55), wz(pz2));
        lf.scale.set(1, 0.65, 1); S.group.add(lf);
      }
    }
    cbox(fx, cz + 6, 4.2, 31, 0, 4.7, 'expo');
    sign('生态农场 · 立体栽培', 9, 1.2, fx - 3.2, 5.6, cz - 8, 0, { size: 52, bg: '#20503f', fg: '#e8fff2' });
    // 草莓槽
    box(fx - 6.4, 0.62, cz - 10, 6.4, 1.24, 2.0, MAT.white2);
    for (var sb = 0; sb < 12; sb++) {
      var berry = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd83a4a, roughness: 0.6 }));
      berry.position.set(wx(fx - 9.2 + sb * 0.52), wy(1.34), wz(cz - 10 + (sb % 3) * 0.55)); S.group.add(berry);
    }
    cbox(fx - 6.4, cz - 10, 6.6, 2.2, 0, 1.3, 'expo');
    // 机器羊
    (function () {
      var mx = fx - 7.4, mz = cz + 20;
      box(mx, 0.72, mz, 1.6, 0.72, 0.86, MAT.white2, 0.35);
      box(mx - 1.0, 0.98, mz, 0.56, 0.52, 0.52, MAT.white, 0.35);
      box(mx - 1.3, 0.92, mz, 0.18, 0.1, 0.42, MAT.glowCyan);
      [[-0.5, -0.3], [-0.5, 0.3], [0.5, -0.3], [0.5, 0.3]].forEach(function (l) {
        box(mx + l[0], 0.2, mz + l[1], 0.12, 0.42, 0.12, MAT.steel);
      });
      cbox(mx, mz, 2.2, 1.4, 0, 1.1, 'expo');
    })();
    // 授粉无人机
    (function () {
      var dg = new THREE.Group();
      var body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), MAT.white);
      dg.add(body);
      for (var q = 0; q < 4; q++) {
        var armM = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.05), MAT.steel);
        armM.rotation.y = q * Math.PI / 2; dg.add(armM);
        var rot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 12), new THREE.MeshBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.5 }));
        rot.position.set(Math.cos(q * Math.PI / 2) * 0.6, 0.05, Math.sin(q * Math.PI / 2) * 0.6); dg.add(rot);
      }
      dg.position.set(wx(fx - 4), wy(4.6), wz(cz + 2)); S.group.add(dg);
    })();

    // —— 西侧：3D 打印工坊 ——
    var px = x0 + 9;
    for (var p3 = 0; p3 < 3; p3++) {
      var pz3 = cz - 10 + p3 * 10;
      box(px, 0.85, pz3, 5.0, 1.7, 5.0, MAT.white2);
      box(px, 1.78, pz3, 4.2, 0.14, 4.2, MAT.glassDark);
      box(px, 2.12, pz3, 0.3, 0.5, 0.3, MAT.steel);
      box(px, 1.92, pz3, 0.8, 0.5, 0.8, MAT.glowCyan);
      sign('3D 打印 · ' + (p3 + 1) + ' 号机', 3.4, 0.6, px, 3.0, pz3, 0, { size: 40, bg: '#1c3a52', fg: '#dff6ff' });
    }
    cbox(px, cz, 5.4, 32, 0, 3.4, 'expo');
    // 工作台 + 成品架
    box(cx - 30, 0.78, cz + 26, 14, 0.14, 3.4, MAT.wood);
    box(cx - 30, 0.36, cz + 26, 13, 0.7, 2.4, MAT.steel);
    for (var md = 0; md < 7; md++) {
      var hm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6 + (md % 3) * 0.3, 0.5), MAT.white);
      hm.position.set(wx(cx - 35 + md * 2.2), wy(1.18), wz(cz + 26)); hm.rotation.y = md * 0.6; S.group.add(hm);
    }
    sign('3D 打印工坊 · 打印笔自由创作', 10, 1.2, px + 6.4, 4.4, cz + 2, 0, { size: 50, bg: '#1c3a52', fg: '#dff6ff' });

    // —— 南侧：留言墙 + 纪念品台 ——
    box(cx - 4, 3.4, z1 - 0.95, 34, 6.4, 0.24, new THREE.MeshStandardMaterial({ color: 0x2c3b45, roughness: 0.86 }));
    for (var st = 0; st < 26; st++) {
      var nx = cx - 18 + (st % 13) * 2.4, ny = 2.0 + Math.floor(st / 13) * 2.1;
      var note = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.15), new THREE.MeshBasicMaterial({ color: [0xffd76e, 0x8fe3ff, 0xffb2c6, 0xbdf5c8][st % 4] }));
      note.position.set(wx(nx), wy(ny), wz(z1 - 1.12)); note.rotation.y = Math.PI; S.group.add(note);
    }
    sign('留言墙 · 写一句留在这里', 11, 1.0, cx - 4, 7.0, z1 - 1.1, Math.PI, { size: 54, bg: '#123f57', fg: '#eaf8ff' });
    box(cx + 34, 0.6, z1 - 6, 9, 1.2, 1.2, MAT.white2);
    cbox(cx + 34, z1 - 6, 9, 1.4, 0, 1.3, 'counter');
    sign('纪念品 · 云上的小东西', 7, 0.7, cx + 34, 2.4, z1 - 6.7, 0, { size: 44, bg: '#123f57', fg: '#dff6ff' });

    // —— 灯 ——
    [[cx - 26, cz - 4], [cx + 26, cz - 4], [cx, cz + 26]].forEach(function (lp) {
      var pl2 = new THREE.PointLight(0xfff0d8, 0.85, 62, 2);
      pl2.position.set(wx(lp[0]), wy(17.6), wz(lp[1])); S.group.add(pl2);
      var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), MAT.glowWarm);
      lamp.position.set(wx(lp[0]), wy(17.4), wz(lp[1])); S.group.add(lamp);
    });
    // 真实幕墙窗：未来沙盘 / 生态农场 / 3D 打印工坊（C01 立面批次）
    if (C01e) {
      var eSides = [
        { bx: wx(x1), bz: wz(cz), ex: [0, 1], nx: [1, 0], us: [-24, -12, 0, 12, 24] },
        { bx: wx(x0), bz: wz(cz), ex: [0, 1], nx: [-1, 0], us: [-24, -12, 0, 12, 24] },
        { bx: wx(cx), bz: wz(z1), ex: [1, 0], nx: [0, 1], us: [-30, -15, 0, 15, 30] }
      ];
      eSides.forEach(function (sd, si) {
        var Fe = new C01e.Facade({ bx: sd.bx, bz: sd.bz, ex: sd.ex, nx: sd.nx, seed: 71 + si, frameCol: 0x9fb0ba });
        sd.us.forEach(function (u) { Fe.win({ u: u, yc: 6.5, w: 13, h: 5.2, roomKey: 'c01_expo', room: { floorY: 0, rw: 13.6, rh: 4.6, rd: 2.6 } }); });
        expoFas.push(Fe);
      });
      expoFas.forEach(function (f) { f.commit(S.group); });
    }
  }

  function buildTower() {
    var cx = 0, cz = 330;
    // 广场
    var pt = paveTexture('#c8d2d9', 'rgba(130,150,162,.4)', 6); pt.repeat.set(8, 8);
    var pf = new THREE.Mesh(new THREE.CircleGeometry(46, 48), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.7 }));
    pf.rotation.x = -Math.PI / 2; pf.position.set(wx(cx), wy(0.03), wz(cz)); S.group.add(pf);
    for (var r = 0; r < 3; r++) {
      var ring = new THREE.Mesh(new THREE.RingGeometry(20 + r * 8, 20.4 + r * 8, 60), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.35, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(wx(cx), wy(0.05), wz(cz)); S.group.add(ring);
    }
    // 考据：小方趣生活1 第22章 步行道两侧开满不知名小花（沿塔基广场外圈花簇，避开南门通道）
    (function () {
      var flowerCols = [0xf28ca2, 0xf5d166, 0xc8a8e0, 0xffffff];
      for (var i = 0; i < 12; i++) {
        var fa = i / 12 * Math.PI * 2;
        if (Math.abs(fa - Math.PI / 2) < 0.55) continue; // 南门留出通道
        var fr = 34 + (i % 3) * 3;
        var fx2 = cx + Math.cos(fa) * fr, fz2 = cz + Math.sin(fa) * fr;
        var bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.7, 1), MAT.green2);
        bush.position.set(wx(fx2), wy(0.35), wz(fz2)); bush.scale.set(1.2, 0.6, 1.2); bush.castShadow = true; S.group.add(bush);
        for (var f = 0; f < 4; f++) {
          var fl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), new THREE.MeshStandardMaterial({ color: flowerCols[(i + f) % 4], roughness: 0.85 }));
          fl.position.set(wx(fx2 + (f - 1.5) * 0.3), wy(0.85), wz(fz2 + ((f % 2) - 0.5) * 0.5)); S.group.add(fl);
        }
      }
    })();
    // 塔基（可走进的观光大厅）
    cyl(cx, 5, cz, 13, 14, 10, 32, MAT.white2);
    cyl(cx, 10.1, cz, 13.4, 13.4, 0.5, 32, MAT.gold);
    // 塔基大厅墙体碰撞（南门留门洞）
    cbox(cx, cz - 12.5, 26, 1.2, 0, 10, 'wall');
    cbox(cx - 12.5, cz, 1.2, 21, 0, 10, 'wall');
    cbox(cx + 12.5, cz, 1.2, 21, 0, 10, 'wall');
    cbox(cx - 9.25, cz + 12.5, 7.5, 1.2, 0, 10, 'wall');
    cbox(cx + 9.25, cz + 12.5, 7.5, 1.2, 0, 10, 'wall');
    // 真门洞（直通塔基观光大厅）
    box(cx, 4.9, cz + 13.0, 11, 0.4, 0.8, MAT.gold);
    sign('观云台', 16, 3.0, cx, 8.0, cz + 13.1, 0, { size: 120, sub: 'SKY OBSERVATORY · 400M', subSize: 34, bg: '#123f57', fg: '#ffe9b0' });
    // 考据：小方趣生活1 第22章 入口票价电子屏（票价场次：30方币双人套餐，限时半小时）
    (function () {
      var fc = U.canvas(512, 256, function (ctx, w, h) {
        ctx.fillStyle = '#0d2f42'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(140,220,255,.4)'; ctx.lineWidth = 6; ctx.strokeRect(6, 6, w - 12, h - 12);
        ctx.fillStyle = '#ffe9b0'; ctx.font = '900 52px "Microsoft YaHei"'; ctx.textAlign = 'center';
        ctx.fillText('30 方币 · 双人套餐', w / 2, 100);
        ctx.fillStyle = '#dff6ff'; ctx.font = '600 32px "Microsoft YaHei"';
        ctx.fillText('限时半小时 · 当日场次', w / 2, 168);
      });
      var fscreen = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.0), new THREE.MeshBasicMaterial({ map: U.tex(fc, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), toneMapped: false }));
      fscreen.position.set(wx(cx + 15), wy(5.4), wz(cz + 13.0)); S.group.add(fscreen);
    })();
    // 塔身
    cyl(cx, 42, cz, 4.6, 8.0, 64, 24, MAT.gold);
    for (var k = 0; k < 10; k++) {
      var tr = new THREE.Mesh(new THREE.TorusGeometry(6.2 - k * 0.18, 0.12, 6, 28), new THREE.MeshStandardMaterial({ color: 0xe8d6a8, roughness: 0.3, metalness: 0.7 }));
      tr.rotation.x = Math.PI / 2; tr.position.set(wx(cx), wy(12 + k * 6.2), wz(cz)); S.group.add(tr);
    }
    // 考据：小方趣生活1 第22章 塔身竖向暖金灯带（顺塔身上下的暖金竖条）
    for (var v = 0; v < 8; v++) {
      var va = v / 8 * Math.PI * 2;
      var vstrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 62, 0.18), MAT.glowWarm);
      vstrip.position.set(wx(cx + Math.cos(va) * 6.4), wy(42), wz(cz + Math.sin(va) * 6.4));
      vstrip.castShadow = false; S.group.add(vstrip);
    }
    // 观景球顶（只在头顶，不挡视线）
    var sph = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18), new THREE.MeshStandardMaterial({ color: 0xcfd8de, roughness: 0.28, metalness: 0.72 }));
    sph.scale.set(12.4, 6.2, 12.4); sph.position.set(wx(cx), wy(94), wz(cz)); S.group.add(sph);
    var under = new THREE.Mesh(new THREE.CylinderGeometry(12.0, 12.0, 0.4, 32), new THREE.MeshStandardMaterial({ color: 0xb9c3ca, roughness: 0.4, metalness: 0.5 }));
    under.position.set(wx(cx), wy(87.8), wz(cz)); S.group.add(under);
    // 考据：小方趣生活1 第22章 球体夜间轮廓灯（赤道环 + 两条子午弧，夜里如温暖气泡）
    var sphEq = new THREE.Mesh(new THREE.TorusGeometry(12.3, 0.09, 6, 48), MAT.glowWarm);
    sphEq.rotation.x = Math.PI / 2; sphEq.position.set(wx(cx), wy(94), wz(cz)); S.group.add(sphEq);
    [0, Math.PI / 2].forEach(function (ma) {
      var mer = new THREE.Mesh(new THREE.TorusGeometry(12.3, 0.07, 6, 40), MAT.glowCyan);
      mer.rotation.y = ma; mer.scale.set(1, 0.5, 1); mer.position.set(wx(cx), wy(94), wz(cz)); S.group.add(mer);
    });
    // 观景层地板 + 栏杆
    cyl(cx, 80, cz, 12.2, 12.2, 0.5, 40, MAT.white2);
    ccircle(cx, cz, 12.1, 79.4, 80.26, 'skyplatform');
    var ringIn = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.0, 40), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.6, depthWrite: false }));
    ringIn.rotation.x = -Math.PI / 2; ringIn.position.set(wx(cx), wy(80.3), wz(cz)); S.group.add(ringIn);
    for (var g2 = 0; g2 < 24; g2++) {
      var a2 = g2 / 24 * Math.PI * 2;
      box(cx + Math.cos(a2) * 11.9, 81.2, cz + Math.sin(a2) * 11.9, 0.14, 2.2, 0.14, MAT.steel);
    }
    var railTop = new THREE.Mesh(new THREE.TorusGeometry(11.9, 0.09, 6, 48), MAT.steel);
    railTop.rotation.x = Math.PI / 2; railTop.position.set(wx(cx), wy(82.3), wz(cz)); S.group.add(railTop);
    var glassRail = new THREE.Mesh(new THREE.CylinderGeometry(11.9, 11.9, 1.6, 40, 1, true), MAT.glass);
    glassRail.position.set(wx(cx), wy(81.2), wz(cz)); S.group.add(glassRail);
    var railLight = new THREE.Mesh(new THREE.TorusGeometry(11.86, 0.05, 6, 48), MAT.glowCyan);
    railLight.rotation.x = Math.PI / 2; railLight.position.set(wx(cx), wy(80.35), wz(cz)); S.group.add(railLight);
    // 观景台陈设：望远镜、长椅、牌子
    [0, 2.1, 4.2].forEach(function (ang) {
      var tx2 = Math.cos(ang) * 8.2, tz2 = Math.sin(ang) * 8.2;
      box(cx + tx2, 80.9, cz + tz2, 0.18, 1.2, 0.18, MAT.steel);
      cyl(cx + tx2, 81.7, cz + tz2, 0.22, 0.28, 0.7, 12, MAT.dark);
      cyl(cx + tx2, 81.75, cz + tz2, 0.34, 0.34, 0.6, 12, MAT.steel);
    });
    sign('云海 · 360°', 8, 1.4, cx - 6, 81.9, cz - 2, 0.5, { size: 52, bg: 'none', fg: '#ffffff' });
    sign('观云台 · 海拔 400 米', 10, 1.2, cx + 7, 81.6, cz + 8.2, -0.6, { size: 46, bg: 'none', fg: '#ffffff' });
    box(cx - 7, 80.95, cz + 2, 3.2, 0.12, 1.0, MAT.blue);
    // 透明电梯（挂在塔的南侧）
    var ex = 0, ez = 344.5;
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 80, 16, 1, true), MAT.glass);
    shaft.position.set(wx(ex), wy(40), wz(ez)); S.group.add(shaft);
    for (var sy = 0; sy < 8; sy++) {
      var ringS = new THREE.Mesh(new THREE.TorusGeometry(2.86, 0.07, 6, 24), MAT.steel);
      ringS.rotation.x = Math.PI / 2; ringS.position.set(wx(ex), wy(sy * 10), wz(ez)); S.group.add(ringS);
    }
    cyl(ex, 0.4, ez, 3.4, 3.4, 0.8, 20, MAT.white2);
    cbox(ex, ez, 5.6, 5.6, 0, 0.8, 'platform');
    var car = new THREE.Group();
    var carBody = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.6, 4.4), MAT.glass);
    carBody.position.y = 1.8; car.add(carBody);
    var carFrame = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.16, 4.5), MAT.steel); carFrame.position.y = 0.06; car.add(carFrame);
    var carRoof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 4.6), MAT.steel); carRoof.position.y = 3.62; car.add(carRoof);
    for (var cq = -1; cq <= 1; cq += 2) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 0.12), MAT.steel); post.position.set(cq * 2.2, 1.8, 2.2); car.add(post);
      var post2 = post.clone(); post2.position.z = -2.2; car.add(post2);
    }
    var carLight = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.06, 4.0), MAT.glowCyan); carLight.position.y = 3.5; car.add(carLight);
    // 考据：小方趣生活1 第22章 三面透明轿厢内环形扶手（悬空水晶盒里的一圈扶手）
    var carRail = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.05, 6, 28), MAT.steel);
    carRail.rotation.x = Math.PI / 2; carRail.position.y = 1.55; car.add(carRail);
    car.position.set(wx(ex), wy(0.8), wz(ez));
    S.group.add(car);
    S.elev = { car: car, y: 0.8, state: 'idle', target: 0.8, riding: false, x: ex, z: ez };
    // 电梯门提示
    sign('透明观光电梯', 6, 1.2, cx + 6, 3.2, cz + 12.6, 0, { size: 48, bg: '#0f3f57', fg: '#eaf8ff' });
    // 塔基真实窗：望远镜 / 观景座椅 / 云海标识（C01 立面批次）
    var C01t = XF.world.skyC01;
    if (C01t) {
      var towFas = [];
      var tSides = [
        { bx: wx(cx), bz: wz(cz - 13), ex: [1, 0], nx: [0, -1] },
        { bx: wx(cx + 13), bz: wz(cz), ex: [0, 1], nx: [1, 0] },
        { bx: wx(cx - 13), bz: wz(cz), ex: [0, 1], nx: [-1, 0] }
      ];
      tSides.forEach(function (sd, si) {
        var Ft = new C01t.Facade({ bx: sd.bx, bz: sd.bz, ex: sd.ex, nx: sd.nx, seed: 80 + si, frameCol: 0x9fb0ba });
        Ft.win({ u: 0, yc: 4.2, w: 6.4, h: 5.0, roomKey: 'c01_tower', room: { floorY: 0, rw: 7, rh: 3.6, rd: 2.2 } });
        towFas.push(Ft);
      });
      var Ftd = new C01t.Facade({ bx: wx(cx), bz: wz(cz + 13), ex: [1, 0], nx: [0, 1], seed: 85, frameCol: 0x9fb0ba });
      Ftd.openDoor({ u: 0, dw: 9, dh: 4.8, doorCol: 0x5a6a74 });
      towFas.push(Ftd);
      towFas.forEach(function (f) { f.commit(S.group); });
    }
  }

  // =====================================================================
  // 云与远景
  // =====================================================================
  function buildClouds() {
    var puff = new THREE.SphereGeometry(1, 10, 8);
    var cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.86, depthWrite: false });
    var cloudMat2 = new THREE.MeshStandardMaterial({ color: 0xe6f1fa, roughness: 1, transparent: true, opacity: 0.74, depthWrite: false });
    var rnd = U.rng(5521);
    var clusters = [];
    // R18：天空王国建在云层之上——平台外圈（平台半宽 255，云团半径都 ≥330，不压进城里）先围一圈低低贴着崖脚的云，
    // 再往外铺到 800m 以外的高大云山，站在观景台/街口都能看到脚下翻涌的云海
    for (var i = 0; i < 48; i++) {
      var a = (i / 48) * Math.PI * 2 + rnd() * 0.1, rad = 335 + rnd() * 115;
      clusters.push({ x: Math.cos(a) * rad * 1.06, z: 80 + Math.sin(a) * rad, y: -18 + rnd() * 14, s: 15 + rnd() * 20 });
    }
    for (var i2 = 0; i2 < 40; i2++) {
      var a2 = rnd() * Math.PI * 2, rad2 = 470 + rnd() * 380;
      clusters.push({ x: Math.cos(a2) * rad2 * 1.08, z: 80 + Math.sin(a2) * rad2, y: -6 + rnd() * 44, s: 24 + rnd() * 38 });
    }
    clusters.push({ x: -120, z: 560, y: 26, s: 34 }, { x: 170, z: 540, y: 10, s: 28 }, { x: 0, z: -340, y: 6, s: 32 });
    clusters.forEach(function (c, ci) {
      for (var k = 0; k < 5; k++) {
        var m = new THREE.Mesh(puff, k % 2 ? cloudMat : cloudMat2);
        var ox = (rnd() - 0.5) * c.s * 1.6, oz = (rnd() - 0.5) * c.s * 1.3, oy = (rnd() - 0.5) * c.s * 0.32;
        m.position.set(wx(c.x + ox), wy(c.y + oy), wz(c.z + oz));
        m.scale.set(c.s * (0.6 + rnd() * 0.5), c.s * (0.32 + rnd() * 0.22), c.s * (0.6 + rnd() * 0.5));
        m.castShadow = false; m.receiveShadow = false;
        S.group.add(m);
      }
    });
    // —— 云石崖壁：平台四周一圈粗粝的压缩固化云石岩层（顶面与平台齐平，往下扎进云里 ~50m）——
    // 小说：天空王国特有的"由云层压缩固化而成的粗粝云石"砌成。沿平台四边错落堆叠，外凸 3~9m。
    (function () {
      var b1 = new W.Builder(), b2 = new W.Builder();
      var X0 = -255, X1 = 255, Z0 = -222, Z1 = 382;
      function slab(b, cx, cz, sx, sz, ang, h, top) {
        var g = new THREE.BoxGeometry(sx, h, sz);
        g.rotateY(ang || 0); g.rotateZ((rnd() - 0.5) * 0.05); g.rotateX((rnd() - 0.5) * 0.05);
        g.translate(wx(cx), wy(top - h / 2), wz(cz));
        b.geoms.push(g);
      }
      var side;
      // 四条边：每段 24~30m 一块，两层（上层贴平台、下层外扩），随机高低错落
      for (side = 0; side < 4; side++) {
        var alongX = side < 2;                         // 0 北(z=Z0) 1 南(z=Z1) 2 西(x=X0) 3 东(x=X1)
        var lo = alongX ? X0 : Z0, hi = alongX ? X1 : Z1;
        var fix = side === 0 ? Z0 : side === 1 ? Z1 : side === 2 ? X0 : X1;
        var dirOut = side === 2 ? -1 : side === 3 ? 1 : side === 1 ? 1 : -1;
        for (var p = lo - 6; p < hi + 6; p += 22 + rnd() * 8) {
          var w = 24 + rnd() * 8, h1 = 34 + rnd() * 20, h2 = 46 + rnd() * 24;
          var o1 = dirOut * (3 + rnd() * 4), o2 = dirOut * (9 + rnd() * 6);
          var top1 = (rnd() < 0.14 ? 0.55 + rnd() * 0.5 : -0.15 - rnd() * 0.5);
          var bld = rnd() < 0.5 ? b1 : b2;
          if (alongX) {
            slab(bld, p + (rnd() - 0.5) * 4, fix + o1, w, 12, 0, h1, top1);
            slab(bld === b1 ? b2 : b1, p + (rnd() - 0.5) * 6, fix + o2, w + 4, 14, 0, h2, -8 - rnd() * 6);
          } else {
            slab(bld, fix + o1, p + (rnd() - 0.5) * 4, 12, w, 0, h1, top1);
            slab(bld === b1 ? b2 : b1, fix + o2, p + (rnd() - 0.5) * 6, 14, w + 4, 0, h2, -8 - rnd() * 6);
          }
        }
      }
      // 四个转角的大块云石墩 + 少量探出来的尖岩
      [[X0, Z0], [X0, Z1], [X1, Z0], [X1, Z1]].forEach(function (c, ci) {
        var b = ci % 2 ? b1 : b2;
        slab(b, c[0], c[1], 26, 26, 0.2, 52 + rnd() * 10, 0.9);
        slab(ci % 2 ? b2 : b1, c[0] + (c[0] < 0 ? -7 : 7), c[1] + (c[1] < 0 ? -7 : 7), 16, 16, 0.5, 44, -3);
      });
      for (var j = 0; j < 14; j++) {
        var sd2 = Math.floor(rnd() * 4), t = 0.12 + rnd() * 0.76, out = 12 + rnd() * 10;
        var px = sd2 === 2 ? X0 - out : sd2 === 3 ? X1 + out : X0 + t * (X1 - X0);
        var pz = sd2 === 0 ? Z0 - out : sd2 === 1 ? Z1 + out : Z0 + t * (Z1 - Z0);
        slab(rnd() < 0.5 ? b1 : b2, px, pz, 10 + rnd() * 8, 10 + rnd() * 8, rnd() * 1.5, 40 + rnd() * 26, -6 - rnd() * 10);
      }
      var m1 = b1.mesh(MAT.cloudStone, true, true); m1.name = 'skyCliffA'; S.group.add(m1);
      var m2 = b2.mesh(MAT.cloudStone2, true, true); m2.name = 'skyCliffB'; S.group.add(m2);
    })();
    // 远处浮岛
    [[-210, 8, 210, 26, 34], [230, 26, 300, 20, 26], [-260, 38, 430, 30, 40]].forEach(function (is) {
      cyl(is[0], is[1], is[2], is[3], is[4], 3, 22, MAT.white2);
      var g2 = new THREE.ConeGeometry(is[3] * 0.9, 18, 9);
      g2.rotateX(Math.PI); g2.translate(wx(is[0]), wy(is[1] - 10), wz(is[2]));
      addMesh(g2, new THREE.MeshStandardMaterial({ color: 0x5b6873, roughness: 1, flatShading: true }), false, false);
      for (var b = 0; b < 3; b++) {
        var bw = 3 + (b % 2) * 3;
        box(is[0] - 6 + b * 6, is[1] + 2 + b, is[2] - 4 + b * 4, bw, 4 + b * 2, bw, MAT.white);
      }
    });
  }

  // =====================================================================
  // 剧情/场景用的小道具：机器狗小铁
  // =====================================================================
  function buildDog() {
    // 考据：小方趣生活1 第22章 机器狗「小铁」：哑光深灰机身、蓝色关节呼吸灯、黑色镜头眼、金属摇尾、背储物箱
    var g = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b444c, roughness: 0.45, metalness: 0.5 });
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.6), bodyMat); body.position.y = 0.55; body.castShadow = true; g.add(body);
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.5), bodyMat); head.position.set(0.62, 0.7, 0); g.add(head);
    // 黑色光学镜头眼（镜面黑瞳 + 一点冷光反射）
    var lensMat = new THREE.MeshStandardMaterial({ color: 0x0a0e12, roughness: 0.15, metalness: 0.6 });
    [-0.2, 0.2].forEach(function (z) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lensMat);
      eye.position.set(0.89, 0.72, z); g.add(eye);
      var glint = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0x9fe8ff }));
      glint.position.set(0.96, 0.76, z + 0.03); g.add(glint);
    });
    // 金属摇尾（挂在尾枢上，便于缓慢左右摆动）
    var tailPivot = new THREE.Group(); tailPivot.position.set(-0.6, 0.72, 0); g.add(tailPivot);
    var tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.6, 6), new THREE.MeshStandardMaterial({ color: 0x8a949c, roughness: 0.4, metalness: 0.6 }));
    tail.position.set(-0.28, 0.1, 0); tail.rotation.z = 0.9; tailPivot.add(tail);
    S.dogTail = tailPivot;
    [[0.4, 0.2], [0.4, -0.2], [-0.4, 0.2], [-0.4, -0.2]].forEach(function (p) {
      var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), bodyMat);
      leg.position.set(p[0], 0.25, p[1]); g.add(leg);
      // 关节处蓝色呼吸灯条
      var joint = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0x5fc8ff }));
      joint.position.set(p[0], 0.42, p[1]); g.add(joint);
    });
    // 背部可开合储物箱
    var boxMat = new THREE.MeshStandardMaterial({ color: 0x2c343b, roughness: 0.5, metalness: 0.45 });
    var pack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.45), boxMat);
    pack.position.set(-0.1, 0.95, 0); pack.castShadow = true; g.add(pack);
    var packLid = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.49), boxMat);
    packLid.position.set(-0.1, 1.12, 0); g.add(packLid);
    var glow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0x5fc8ff }));
    glow.position.set(0, 0.4, 0.31); g.add(glow);
    S.dogGlow = glow;
    g.position.set(wx(-116), wy(0.12), wz(158)); g.visible = false;
    S.group.add(g); S.dog = g;
    ccircle(-116, 158, 0.8, 0, 1.2, 'dog');
  }

  // =====================================================================
  // 英雄故居保护区（小方1 第34–38章）：小院栅栏/老树/立牌/展板/石板路/仿古路灯，
  // 一楼客厅陈列 + 二楼旧房复原；纯装饰，不加碰撞盒、不堵通道。
  // =====================================================================
  function buildHeroResidence() {
    var HX = 205, HZ = 270;
    // —— 仿古石板路（南门 → 院门）——
    var st = paveTexture('#c7c0b2', 'rgba(130,118,96,.5)', 5); st.repeat.set(3, 10);
    var path = new THREE.Mesh(new THREE.PlaneGeometry(6, 58), new THREE.MeshStandardMaterial({ map: st, roughness: 0.8 }));
    path.rotation.x = -Math.PI / 2; path.position.set(wx(HX), wy(0.04), wz(227)); path.receiveShadow = true; S.group.add(path);
    // 考据：小方趣生活1 第34章 单行线箭头地贴（石板路上的参观方向箭头）
    [[216], [232], [248]].forEach(function (az) {
      var ac = U.canvas(128, 256, function (ctx, w, h) {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.beginPath(); ctx.moveTo(64, 20); ctx.lineTo(108, 110); ctx.lineTo(76, 110);
        ctx.lineTo(76, 236); ctx.lineTo(52, 236); ctx.lineTo(52, 110); ctx.lineTo(20, 110); ctx.closePath(); ctx.fill();
      });
      var arrow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), new THREE.MeshBasicMaterial({ map: U.tex(ac, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), transparent: true, depthWrite: false }));
      arrow.rotation.x = -Math.PI / 2; arrow.position.set(wx(HX), wy(0.07), wz(az[0])); S.group.add(arrow);
    });

    // —— 优雅金属栅栏 + 墙脚景观灯带（围合小院，南面留院门）——
    var fx0 = HX - 17, fx1 = HX + 17, fz0 = HZ - 13, fz1 = HZ + 13;
    var fenceB = new W.Builder();
    for (var px = fx0; px <= fx1; px += 4) {
      fenceB.box(0.18, 1.7, 0.18, wx(px), wy(0.85), wz(fz0));
      fenceB.box(0.18, 1.7, 0.18, wx(px), wy(0.85), wz(fz1));
    }
    for (var pz = fz0 + 4; pz < fz1; pz += 4) {
      fenceB.box(0.18, 1.7, 0.18, wx(fx0), wy(0.85), wz(pz));
      fenceB.box(0.18, 1.7, 0.18, wx(fx1), wy(0.85), wz(pz));
    }
    // 横向栏杆（四面两段高）
    [[fz0, fx0, fx1], [fz1, fx0, fx1]].forEach(function (side) {
      fenceB.box(side[2] - side[1], 0.1, 0.1, wx((side[1] + side[2]) / 2), wy(0.6), wz(side[0]));
      fenceB.box(side[2] - side[1], 0.1, 0.1, wx((side[1] + side[2]) / 2), wy(1.3), wz(side[0]));
    });
    [[fx0, fz0, fz1], [fx1, fz0, fz1]].forEach(function (side) {
      fenceB.box(0.1, 0.1, side[2] - side[1], wx(side[0]), wy(0.6), wz((side[1] + side[2]) / 2));
      fenceB.box(0.1, 0.1, side[2] - side[1], wx(side[0]), wy(1.3), wz((side[1] + side[2]) / 2));
    });
    S.group.add(fenceB.mesh(MAT.steel, true, false));
    // 墙脚景观暖灯带
    var landB = new W.Builder();
    [[fz0, fx0, fx1], [fz1, fx0, fx1], [fx0, fz0, fz1], [fx1, fz0, fz1]].forEach(function (side) {
      if (side[0] === fz0 || side[0] === fz1) landB.box(side[2] - side[1], 0.08, 0.1, wx((side[1] + side[2]) / 2), wy(0.1), wz(side[0]));
      else landB.box(0.1, 0.08, side[2] - side[1], wx(side[0]), wy(0.1), wz((side[1] + side[2]) / 2));
    });
    S.group.add(landB.mesh(MAT.glowWarm, false, false));

    // —— 二层朴素小楼（墙面 + 压顶 + 木门 + 窗）——
    // 34 章考据：老城区「暖木+旧砖」气质——专用暖旧墙材质，不共用新城的冷白 white2
    var oldWallMat = new THREE.MeshStandardMaterial({ color: 0xcdb9a2, roughness: 0.94, metalness: 0.0 });
    var houseB = new W.Builder();
    houseB.box(18, 6.4, 0.4, wx(HX), wy(3.2), wz(HZ - 9));
    houseB.box(0.4, 6.4, 12, wx(HX - 9), wy(3.2), wz(HZ - 3));
    houseB.box(0.4, 6.4, 12, wx(HX + 9), wy(3.2), wz(HZ - 3));
    houseB.box(18, 6.4, 0.4, wx(HX), wy(3.2), wz(HZ + 3));
    houseB.box(19, 0.5, 13, wx(HX), wy(6.65), wz(HZ - 3));
    S.group.add(houseB.mesh(oldWallMat, true, true));
    // 木门 + 门槛台阶
    box(HX, 1.35, HZ + 3.1, 2.0, 2.7, 0.18, MAT.wood);
    box(HX, 0.12, HZ + 3.6, 2.6, 0.24, 1.0, MAT.white2);
    // 窗户（深色玻璃分格）
    [[HX - 5, HZ - 8.7], [HX + 5, HZ - 8.7], [HX - 8.7, HZ - 3], [HX + 8.7, HZ - 3]].forEach(function (w, i) {
      var wg = new THREE.Mesh(new THREE.BoxGeometry(i < 2 ? 2.2 : 0.12, 1.8, i < 2 ? 0.12 : 2.2), MAT.glassDark);
      wg.position.set(wx(w[0]), wy(3.6), wz(w[1])); S.group.add(wg);
    });

    // —— 歪脖子老树 + 树下保护围栏 + 介绍牌 ——
    (function () {
      var tx = HX - 10, tz = HZ - 6;
      var trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.9 });
      var t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 3.2, 8), trunkMat);
      t1.position.set(wx(tx), wy(1.6), wz(tz)); t1.rotation.z = 0.18; t1.castShadow = true; S.group.add(t1);
      var t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.2, 8), trunkMat);
      t2.position.set(wx(tx - 0.5), wy(3.6), wz(tz)); t2.rotation.z = -0.35; t2.castShadow = true; S.group.add(t2);
      var c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), MAT.green);
      c1.position.set(wx(tx - 0.7), wy(4.8), wz(tz)); c1.scale.set(1.2, 0.9, 1.2); c1.castShadow = true; S.group.add(c1);
      var c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 1), MAT.green2);
      c2.position.set(wx(tx + 1.2), wy(4.2), wz(tz + 0.6)); c2.castShadow = true; S.group.add(c2);
      // 树下一圈低矮保护围栏
      var ringF = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.07, 6, 24), MAT.wood);
      ringF.rotation.x = Math.PI / 2; ringF.position.set(wx(tx), wy(0.5), wz(tz)); S.group.add(ringF);
      // 介绍牌
      sign('歪脖子老树 · 小英雄儿时常在此玩耍', 7, 1.0, tx + 3.2, 1.2, tz + 1.6, 0.3, { size: 40, bg: '#3a3226', fg: '#f2e8d0' });
    })();

    // —— 前言区立牌（院门内）——
    sign('二次危机英雄刘小方家庭原址', 10, 1.6, HX, 1.6, HZ + 9.6, 0, { size: 56, sub: 'HERO RESIDENCE · 保护院落', subSize: 28, bg: '#2a3a44', fg: '#f2f8fb' });
    cyl(HX, 0.8, HZ + 9.6, 0.12, 0.16, 1.6, 8, MAT.steel);

    // —— 历史照片展板（沿东栅栏内侧）——
    (function () {
      var board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 5.2), MAT.dark);
      board.position.set(wx(HX + 15.6), wy(1.2), wz(HZ - 2)); S.group.add(board);
      for (var p = 0; p < 3; p++) {
        var pc = U.canvas(256, 192, function (ctx, w, h) {
          ctx.fillStyle = '#d8cdb6'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(90,70,45,.5)'; ctx.beginPath(); ctx.arc(w / 2, h / 2 - 10, 44, 0, 6.3); ctx.fill();
          ctx.fillStyle = 'rgba(60,48,30,.6)'; ctx.fillRect(40, h - 44, w - 80, 10);
        });
        var pm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: U.tex(pc, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }) }));
        pm.position.set(wx(HX + 15.45), wy(1.5), wz(HZ - 3.6 + p * 1.6)); pm.rotation.y = -Math.PI / 2; S.group.add(pm);
      }
    })();

    // —— 仿古路灯 ×2（昏黄光晕）——
    [[HX - 6, HZ + 12], [HX + 6, HZ + 12]].forEach(function (lp) {
      cyl(lp[0], 1.6, lp[1], 0.1, 0.14, 3.2, 8, MAT.steel);
      var head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.9), MAT.glowWarm);
      head.position.set(wx(lp[0]), wy(3.1), wz(lp[1])); S.group.add(head);
      var halo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.25, depthWrite: false }));
      halo.position.set(wx(lp[0]), wy(2.9), wz(lp[1])); S.group.add(halo);
    });

    // —— 一楼客厅：防尘罩旧沙发 / 茶几亚克力立牌 / 老照片 / 参观边界 / 玻璃罩旧电视 / 收音机 / 相框 ——
    (function () {
      // 旧沙发（罩着防尘罩）
      var clothMat = new THREE.MeshStandardMaterial({ color: 0xcfd4d8, roughness: 0.95 });
      box(HX - 4, 0.42, HZ - 4, 4.0, 0.7, 1.8, clothMat);
      box(HX - 4, 0.85, HZ - 5.0, 4.0, 0.9, 0.25, clothMat);
      // 茶几 + 亚克力立牌
      box(HX - 4, 0.36, HZ - 1.4, 2.6, 0.5, 1.4, MAT.wood);
      var placard = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: 0xe8f4f8, roughness: 0.2, transparent: true, opacity: 0.7 }));
      placard.position.set(wx(HX - 4), wy(1.0), wz(HZ - 1.4)); S.group.add(placard);
      sign('故居陈列 · 危机时期旧物', 1.6, 0.5, HX - 4, 1.0, HZ - 1.34, 0, { size: 30, bg: 'none', fg: '#33424c' });
      // 北墙放大老照片（两幅）
      [[HX - 3, HZ - 8.7], [HX + 3, HZ - 8.7]].forEach(function (ph) {
        var pc = U.canvas(256, 192, function (ctx, w, h) {
          ctx.fillStyle = '#cdbfa0'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(80,60,38,.45)'; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, 60, 44, 0, 0, 6.3); ctx.fill();
          ctx.fillStyle = 'rgba(50,40,25,.55)'; ctx.fillRect(30, h - 40, w - 60, 8);
        });
        var pm = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.5), new THREE.MeshBasicMaterial({ map: U.tex(pc, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }) }));
        pm.position.set(wx(ph[0]), wy(2.6), wz(ph[1])); S.group.add(pm);
      });
      // 细线参观边界（地面白细线框出"请勿越过"）
      var lineB = new W.Builder();
      lineB.box(7.0, 0.02, 0.08, wx(HX + 4), wy(0.06), wz(HZ - 1.2));
      lineB.box(0.08, 0.02, 3.6, wx(HX + 7.4), wy(0.06), wz(HZ - 3.0));
      lineB.box(0.08, 0.02, 3.6, wx(HX + 0.6), wy(0.06), wz(HZ - 3.0));
      S.group.add(lineB.mesh(new THREE.MeshBasicMaterial({ color: 0xeeeeee, transparent: true, opacity: 0.6 }), false, false));
      // 玻璃罩旧电视（木柜 + 罩内老电视）
      box(HX + 5, 0.35, HZ - 6.6, 2.2, 0.7, 1.4, MAT.wood);
      box(HX + 5, 1.05, HZ - 6.6, 1.5, 1.0, 0.9, MAT.dark);
      var tvGlass = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 1.2), MAT.glass);
      tvGlass.position.set(wx(HX + 5), wy(1.1), wz(HZ - 6.6)); S.group.add(tvGlass);
      // 旧收音机（标签注明）
      box(HX + 7.2, 0.3, HZ - 6.4, 0.9, 0.6, 0.7, MAT.wood);
      sign('收音机 · 危机时期信息源', 1.6, 0.45, HX + 7.2, 0.9, HZ - 6.0, 0, { size: 26, bg: 'none', fg: '#33424c' });
      // 老相框（茶几上）
      var frame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.05), MAT.wood);
      frame.position.set(wx(HX - 5.2), wy(0.85), wz(HZ - 1.6)); frame.rotation.y = 0.2; S.group.add(frame);
    })();

    // —— 二楼旧房：小床 / 书桌 / 书架 / 摊开旧课本 / 铅笔 / 亚克力保护小飞船涂鸦 / 参观隔断 ——
    (function () {
      var LY = 3.3; // 二层视觉标高
      // 小床
      box(HX - 5, LY + 0.25, HZ - 2, 2.4, 0.5, 1.4, MAT.white);
      box(HX - 5, LY + 0.55, HZ - 2.4, 2.2, 0.2, 0.6, MAT.blueDeep);
      // 书桌
      box(HX + 4, LY + 0.55, HZ - 2, 2.6, 0.1, 1.3, MAT.white);
      box(HX + 2.9, LY + 0.3, HZ - 2, 0.12, 0.6, 1.1, MAT.steel);
      box(HX + 5.1, LY + 0.3, HZ - 2, 0.12, 0.6, 1.1, MAT.steel);
      // 书架（西墙）
      box(HX - 8.4, LY + 1.1, HZ - 3, 0.5, 2.2, 2.6, MAT.wood);
      for (var bk = 0; bk < 6; bk++) {
        var bcol = [0xe06a55, 0x3e93bd, 0xe0b34a, 0x5aa86a, 0xc87ad0, 0xf0f0f0][bk];
        var book = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.16), new THREE.MeshStandardMaterial({ color: bcol, roughness: 0.7 }));
        book.position.set(wx(HX - 8.1), wy(LY + 0.6 + (bk % 3) * 0.6), wz(HZ - 3.9 + Math.floor(bk / 3) * 1.2)); S.group.add(book);
      }
      // 摊开旧课本 + 铅笔
      var bookOpen = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.7), new THREE.MeshStandardMaterial({ color: 0xf2ecd8, roughness: 0.9 }));
      bookOpen.position.set(wx(HX + 4), wy(LY + 0.62), wz(HZ - 2)); S.group.add(bookOpen);
      var pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0xe0b34a, roughness: 0.6 }));
      pencil.rotation.z = Math.PI / 2; pencil.position.set(wx(HX + 4.7), wy(LY + 0.66), wz(HZ - 1.8)); S.group.add(pencil);
      // 方形亚克力保护的铅笔小飞船涂鸦板（南墙）
      var dc = U.canvas(256, 256, function (ctx, w, h) {
        ctx.fillStyle = '#f6f1e2'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(60,60,60,.85)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(128, 120, 52, 26, 0, 0, 6.3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(96, 132); ctx.lineTo(70, 168); ctx.lineTo(104, 150); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(160, 132); ctx.lineTo(186, 168); ctx.lineTo(152, 150); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(128, 116, 12, 0, 6.3); ctx.stroke();
        ctx.fillStyle = 'rgba(80,70,50,.8)'; ctx.font = '600 22px "Microsoft YaHei"'; ctx.textAlign = 'center';
        ctx.fillText('童年涂鸦 · 梦想的起点', w / 2, 226);
      });
      var doodle = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: U.tex(dc, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }), transparent: true, depthWrite: false }));
      doodle.position.set(wx(HX + 4), wy(LY + 1.6), wz(HZ + 2.85)); S.group.add(doodle);
      // 门上参观隔断（二层入口低矮隔离栏）
      box(HX, LY + 0.4, HZ + 2.4, 3.0, 0.8, 0.1, MAT.wood);
      sign('童年学习场景复原 · 请勿触摸', 3.2, 0.5, HX, LY + 1.1, HZ + 2.4, 0, { size: 30, bg: '#3a3226', fg: '#f2e8d0' });
    })();
  }

  // =====================================================================
  // 交互点
  // =====================================================================
  function reg(it) { if (XF.game && XF.game.registerInteractable) XF.game.registerInteractable(it); return it; }
  function interactionSetup() {
    // 售票机：真的进菜单买票
    reg({ id: 'sky_ticket', x: wx(-36), z: wz(-63.4), r: 3.4, label: '自动售票机 · 买去方岛的车票', action: function () { XF.ui.shop.openShop('sky_ticket'); } });
    // 闸机
    reg({
      id: 'sky_gate', x: wx(0), z: wz(-104.6), r: 4.6, label: '闸机 · 刷票进站', y: wy(1.2),
      action: function () {
        if (S.gateOpen) return;
        var G = XF.game;
        if (!G.hasItem('skyticket')) { XF.ui.hud.toast('闸机亮着红灯：请先在自动售票机买票'); return; }
        openGate();
      }
    });
    // 站内便利店 / 纪念品店
    reg({ id: 'sky_mart', x: wx(-52), z: wz(-88), r: 3.2, label: '新城站便利店 · 看看货架', action: function () { XF.ui.shop.openShop('sky_mart'); } });
    reg({ id: 'sky_gift', x: wx(52), z: wz(-88), r: 3.2, label: '新生纪纪念品 · 挑点东西', action: function () { XF.ui.shop.openShop('sky_gift'); } });
    // 站台小卖部 / 贩卖机
    reg({ id: 'sky_kiosk', x: wx(-86), z: wz(-160), r: 3.0, label: '站台小卖部', y: wy(9.9), action: function () { XF.ui.shop.openShop('sky_mart'); } });
    reg({ id: 'sky_vending', x: wx(34), z: wz(-63.6), r: 2.8, label: '自动贩卖机', action: function () { XF.ui.shop.openShop('sky_vending'); } });
    // R76：2F 站台真实乘降——新生号 → 方岛中央真空站；2 站台云上快线 → 云上中转站（之前站台只是布景，没有任何交互）
    reg({
      id: 'sky_train_fang', x: wx(0), z: wz(-185.2), r: 5.4, label: '🚄 登乘「新生号」→ 方岛中央真空站', y: wy(9.95),
      action: function () {
        var G = XF.game, H = XF.ui && XF.ui.hud;
        if (!G.hasItem('skyticket')) { if (H) H.toast('检票口红灯：请先在 1F 自动售票机买「新城—方岛」车票'); return; }
        if (!S.gateOpen) { if (H) H.toast('检票口红灯：请先在 1F 闸机刷票进站，再从扶梯上 2F 站台'); return; }
        if (G.rideSkyTrain) G.rideSkyTrain('fang');
      }
    });
    reg({
      id: 'sky_train_cloud', x: wx(-50), z: wz(-170), r: 4.8, label: '🚄 2 站台「云上快线」→ 云上中转站（换乘信风号）', y: wy(9.95),
      action: function () {
        var G = XF.game, H = XF.ui && XF.ui.hud;
        if (!G.hasItem('skyticket')) { if (H) H.toast('检票口红灯：请先在 1F 自动售票机买「新城—方岛」车票'); return; }
        if (!S.gateOpen) { if (H) H.toast('检票口红灯：请先在 1F 闸机刷票进站，再从扶梯上 2F 站台'); return; }
        if (G.rideSkyTrain) G.rideSkyTrain('cloud');
      }
    });
    // 服务台
    reg({
      id: 'sky_info', x: wx(0), z: wz(-71.5), r: 4.2, label: '服务台 · 问一下换乘', action: function () {
        XF.ui.dialogue.start([
          { name: '服务中心', role: '工作人员', text: '同学，你的研学团在 2F 站台集合。扶梯在闸机后面，两条上行，中间楼梯也可以。' },
          { name: '小方', text: '（心想）这里比中央车站还大。', kind: 'thought' },
          { name: '服务中心', role: '工作人员', text: '便利店和纪念品店都在 1F 大厅两侧，闸机外面，买完再进站也来得及。' }
        ], null, null);
      }
    });
    // 广场：大巴
    function skyGoNearestBus(lx, lz) {
        if (!S.busStops || !S.busStops.length) return;
        var best = null, bd = 1e9;
        S.busStops.forEach(function (s) { var d = Math.hypot(s.x - wx(lx), s.z - wz(lz)); if (d < bd) { bd = d; best = s; } });
        if (best) skyBoard(best);
      }
      reg({
        id: 'sky_bus', x: wx(-70), z: wz(44), r: 4.2, label: 'B1 环新城线 · 去云巅之光酒店', action: function () { skyGoNearestBus(-70, 44); }
      });
      // 广场：观光车（R31 改为真实观光巴士，同样要等车）
      reg({
        id: 'sky_tram', x: wx(66), z: wz(56), r: 4.0, label: '观光巴士 · 环城精华线（往观云台）', action: function () { skyGoNearestBus(66, 56); }
      });
      // 酒店门口：接驳站
      reg({
        id: 'sky_hotel_bus', x: wx(-130), z: wz(196), r: 4.2, label: '酒店门口 · 等 B1 大巴', action: function () { skyGoNearestBus(-130, 196); }
      });
    // 酒店：电梯上 504 / 504 房门下楼
    reg({
      id: 'sky_hotel_lift', x: wx(-100), z: wz(140), r: 3.2, label: '客房电梯 · 上 5 楼', y: wy(1.4), action: function () {
        var P = XF.player;
        if (XF.ui.hud) XF.ui.hud.toast('电梯 “叮” 的一声，5 楼。504 在走廊尽头', true);
        P.teleport(wx(-147), wy(20.9), wz(147), Math.PI, true);
        if (P.snapCamera) P.snapCamera();
      }
    });
    reg({
      id: 'sky_room_door', x: wx(-147), z: wz(152.4), r: 1.8, label: '房门 · 回大堂', y: wy(21.8), action: function () {
        var P = XF.player;
        P.teleport(wx(-130), wy(0.12), wz(172), 0, true);
        if (P.snapCamera) P.snapCamera();
      }
    });
    // 未来规划馆
    reg({
      id: 'plan_sand', x: wx(-171), z: wz(66), r: 4.2, label: '未来城市沙盘 · 按一下', action: function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '沙盘上的新城被压缩在一张圆桌上。按下去，整座城市换了一层颜色。' },
          { name: '旁白', text: '绿色是生态层，蓝色是交通层，金色是能源层。三层叠起来，才是完整的城市。' },
          { name: '方方', text: '（在另一头喊）我找到咱们酒店了！就那几个贝壳！' },
          { name: '小方', text: '（心想）原来一座城市，可以这样被拆开看。', kind: 'thought' }
        ], null, null);
      }
    });
    reg({
      id: 'plan_farm', x: wx(-152), z: wz(74), r: 4.0, label: '生态农场 · 看看立体栽培', action: function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '三排立体栽培架一直顶到天花板。生菜、番茄、草莓，一层一层往上长。' },
          { name: '旁白', text: '架子底下是循环的水管，水在管子里走，根就泡在雾里。' },
          { name: '方方', text: '这草莓是空中长出来的？那我吃一颗不算偷吧？' },
          { name: '小方', text: '（心想）新城的蔬菜，有一半是在楼里长的。', kind: 'thought' }
        ], null, null);
      }
    });
    reg({
      id: 'plan_sheep', x: wx(-152.4), z: wz(82), r: 3.2, label: '机器羊 · 摸一下', action: function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '一只白色的机器羊站在过道里，四条腿细得像筷子。' },
          { name: '旁白', text: '你伸手摸了摸它的背，它抬起头发出一声很短的电子音：「咩。」' },
          { name: '方方', text: '（笑得蹲下去）它说咩！它居然说咩！' }
        ], null, null);
      }
    });
    reg({
      id: 'plan_print', x: wx(-216), z: wz(62), r: 4.2, label: '3D 打印工坊 · 看机器干活', action: function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '三台打印机并排站着，玻璃罩里的喷头正一层一层往上堆东西。' },
          { name: '旁白', text: '旁边的工作台上摆着别人打出来的成品：歪的塔、塌了一半的桥、一只勉强像狗的狗。' },
          { name: '方方', text: '（凑到玻璃前）它在打什么？房子？' },
          { name: '小方', text: '（看了看标签）……「悬浮公园」。看着像个蘑菇。' }
        ], null, null);
      }
    });
    reg({
      id: 'plan_wall', x: wx(-185), z: wz(96), r: 3.6, label: '留言墙 · 看看别人写了什么', action: function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '整面墙贴满了便利贴，五颜六色，像一片长在室内的花。' },
          { name: '旁白', text: '「新城的第一场雪，我在廊桥上看的。」' },
          { name: '旁白', text: '「爷爷说旧王国也有这样的桥。他不肯多说。」' },
          { name: '方方', text: '（抽了一张空白贴纸）你要写吗？' }
        ], null, null);
      }
    });
    reg({ id: 'plan_gift', x: wx(-151), z: wz(94), r: 3.4, label: '纪念品台 · 云上的小东西', action: function () { XF.ui.shop.openShop('sky_gift'); } });
    reg({
      id: 'plan_info', x: wx(-159), z: wz(33), r: 3.6, label: '服务台 · 借一副讲解器', action: function () {
        XF.ui.dialogue.start([
          { name: '服务中心', role: '工作人员', text: '同学，讲解器在这边。调到「中文 · 少儿版」，走到哪讲到哪。' },
          { name: '小方', text: '（接过讲解器，戴上）……还挺轻。' },
          { name: '服务中心', role: '工作人员', text: '中间那个大沙盘，记得按一下。三层都能看。' }
        ], null, null);
      }
    });
    // 纪念馆展品
    reg({
      id: 'sky_blue_model', x: wx(120), z: wz(140), r: 4.2, label: '走近蓝石生物模型', y: wy(1.2), action: function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '深蓝近黑的晶体结构，狰狞的口器，锋利的节肢。灯光在它内部缓缓流动，像还有能量没散尽。' },
          { name: '小方', text: '（呼吸滞了一下）……', kind: 'thought' },
          { name: '方方', text: '（用身体轻轻碰了碰你，声音压得很低）假的，模型而已。都过去了。' }
        ], null, null);
      }
    });
    reg({
      id: 'sky_memorial_wall', x: wx(120), z: wz(127), r: 4.0, label: '看时间轴展墙', action: function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '从建立、辉煌、危机、坠落，到救援、方岛的建设，再到新城的规划与重生——一条时间轴走完了一个时代。' },
          { name: '小方', text: '（一张张看过去）原来我们那一晚，只是这条线上的一个小点。', kind: 'thought' }
        ], null, null);
      }
    });
    reg({
      id: 'sky_memorial_model', x: wx(140), z: wz(152), r: 3.6, label: '看新城规划沙盘', action: function () {
        XF.ui.dialogue.start([
          { name: '旁白', text: '沙盘上的新城会随着按钮变换：生态层、云里的学校、楼宇间的飞行器。' },
          { name: '方方', text: '咱们酒店在哪儿？我要找咱们酒店！' }
        ], null, null);
      }
    });
    // 观云台电梯
    reg({
      id: 'sky_tower_lift', x: wx(0), z: wz(343), r: 3.6, label: '透明观光电梯 · 上观景层', y: wy(1.4), action: function () { rideTower('up'); }
    });
    reg({
      id: 'sky_tower_down', x: wx(0), z: wz(341.5), r: 3.4, label: '透明观光电梯 · 下行', y: wy(81.0), action: function () { rideTower('down'); }
    });
  }

  function openGate() {
    if (S.gateOpen) return;
    S.gateOpen = true;
    // 不再删除整条闸机碰撞（原 splice 会把闸机口也变成可随意穿行）；改为降到地面以下，两侧隔断保持封死
    if (S.gateCollider) { S.gateCollider.minY = wy(-3); S.gateCollider.maxY = wy(-2); }
    (S.gateFlaps || []).forEach(function (f, i) {
      f.rotation.y = (i % 2 ? -1 : 1) * 1.1;
      f.position.z += (i % 2 ? -0.3 : 0.3);
    });
    if (XF.player && XF.player.rebuildGrid) XF.player.rebuildGrid();
    if (XF.audio && XF.audio.ready) XF.audio.sfx('confirm');
    if (XF.ui.hud) XF.ui.hud.toast('“嘀——” 闸机亮起绿灯，闸翼抬起', true);
  }

  // 透明电梯：真的把人载上去
  function rideTower(dir) {
    var E = S.elev; if (!E || E.state !== 'idle') return;
    var P = XF.player;
    E.state = dir; E.riding = true; E.target = dir === 'up' ? 80.4 : 0.8;
    if (P) { P.inputLocked = true; P.vx = P.vz = 0; P.vy = 0; P.x = wx(0); P.z = wz(344.5); P.y = wy(E.y) + 0.2; if (P.snapCamera) P.snapCamera(); }
    if (XF.ui.hud) XF.ui.hud.toast(dir === 'up' ? '轿厢三面透明，城市在脚下迅速展开……' : '电梯下行，云海慢慢抬起来', true);
  }
  function finishRide(dir) {
    var E = S.elev, P = XF.player;
    E.state = 'idle'; E.riding = false;
    if (P) {
      P.inputLocked = false;
      if (dir === 'up') P.teleport(wx(0), wy(80.4), wz(336), Math.PI, true);
      else P.teleport(wx(0), wy(0.2), wz(340.5), 0, true);
      if (P.snapCamera) P.snapCamera();
    }
  }
  S.revealDog = function (on) { if (S.dog) S.dog.visible = !!on; };
  S.placeDog = function (lx, ly, lz) { if (S.dog) S.dog.position.set(wx(lx), wy(ly), wz(lz)); };
  S.openGate = openGate;

  // =====================================================================
  // NPC
  // =====================================================================
  S.populate = function (scene) {
    var N = XF.actors && XF.actors.npc; if (!N || S.npcsSpawned) return;
    S.npcsSpawned = true;
    var list = [
      ['teacher', 14, 30, 0.2, '林老师'],
      ['fangfang', 22, 36, -0.4, '方方'],
      ['wangtao', -8, 38, 0.8, '王涛'],
      ['xiaozhang', 34, 24, -0.8, '小张'],
      ['clerk', -54, -86, -1.57, '店员小岚'],
      ['giftclerk', 54, -86, 1.57, '纪念品店员'],
      ['hotelclerk', -130, 137.2, 0, '前台'],
      ['guide', 120, 134, 0, '讲解员'],
      ['skystaff', -32, -94, 0, '站务员']
    ];
    list.forEach(function (a) {
      if (N.get(a[0])) { N.place(a[0], wx(a[1]), wz(a[2]), a[3], wy(0.06)); N.setVisible(a[0], true); return; }
      try { N.spawn(scene, a[0], wx(a[1]), wz(a[2]), { y: wy(0.06), ry: a[3], label: a[4], wanderR: 0, noLabel: false }); } catch (e) { }
    });
    // 站台/街道上的旅客与同学
    var D = XF.data.npc;
    for (var i = 0; i < 8; i++) {
      var p = D.randomPasser(100 + i);
      var pid = 'skypasser' + i;
      D.npcs[pid] = p;
      var x = [wx(-60 + (i % 4) * 40), wz(-150 - Math.floor(i / 4) * 14)];
      var px = i < 4 ? wx(-60 + i * 40) : wx(-40 + (i - 4) * 26);
      var pz = i < 4 ? wz(-152) : wz(-40 + (i - 4) * 14);
      var actor = XF.actors.createFromProfile(pid);
      N.spawn(scene, pid, px, pz, { actor: actor, y: wy(i < 4 ? 9.06 : 0.06), ry: (i * 1.3) % 6.28, wanderR: 3, noLabel: true });
    }
    // 机器狗小铁（第 22 章才出现）
    S.revealDog(false);
  };

  // =====================================================================
  // 构建入口
  // =====================================================================
  // =====================================================================
  // 新城环线大巴：真实运行的公交线（站台 / 车辆 / 乘坐 / 到站自动下车）
  // 天空王国的市内交通是大巴，不是空铁。
  // =====================================================================
  var BUS_ROUTE = [
    [-9, 300], [-9, 76], [-38, 54], [-70, 26], [-44, -4], [0, -22], [44, -4], [70, 26], [38, 54], [9, 76], [9, 300], [0, 307]
  ];
  var BUS_STOPS = [
    { lx: -16, lz: 286, name: '云巅之光北站' },
    { lx: 16, lz: 226, name: '云上街道中站' },
    { lx: -16, lz: 168, name: '观云台北站' },
    { lx: 16, lz: 104, name: '新城市集站' },
    { lx: 44, lz: 46, name: '新城广场东站' },
    { lx: -44, lz: 46, name: '新城广场西站' }
  ];
  var busRoutePts = null, busRouteLen = 0;

  function busRouteInit() {
    if (busRoutePts) return;
    busRoutePts = [];
    busRouteLen = 0;
    for (var i = 0; i < BUS_ROUTE.length; i++) {
      var a = BUS_ROUTE[i], b = BUS_ROUTE[(i + 1) % BUS_ROUTE.length];
      var dx = b[0] - a[0], dz = b[1] - a[1], len = Math.sqrt(dx * dx + dz * dz);
      busRoutePts.push({ x: a[0], z: a[1], dx: dx / (len || 1), dz: dz / (len || 1), s0: busRouteLen, len: len });
      busRouteLen += len;
    }
    BUS_STOPS.forEach(function (st) {
      var best = 1e9;
      for (var k = 0; k < busRoutePts.length; k++) {
        var seg = busRoutePts[k];
        var px = st.lx - seg.x, pz = st.lz - seg.z;
        var t = U.clamp(px * seg.dx + pz * seg.dz, 0, seg.len);
        var qx = seg.x + seg.dx * t, qz = seg.z + seg.dz * t;
        var dd = (qx - st.lx) * (qx - st.lx) + (qz - st.lz) * (qz - st.lz);
        if (dd < best) { best = dd; st.s = seg.s0 + t; }
      }
    });
  }
  function busPointAt(s) {
    s = ((s % busRouteLen) + busRouteLen) % busRouteLen;
    for (var i = 0; i < busRoutePts.length; i++) {
      var seg = busRoutePts[i];
      if (s <= seg.s0 + seg.len) {
        var t = s - seg.s0;
        return { x: seg.x + seg.dx * t, z: seg.z + seg.dz * t, dx: seg.dx, dz: seg.dz };
      }
    }
    var last = busRoutePts[0];
    return { x: last.x, z: last.z, dx: last.dx, dz: last.dz };
  }

  // R31 真车厢：可进入、可走动、可挑座的大巴（空心中巴，透明车窗，两列 6 排座椅，尾部双开门）
  var BUS_SEATS = [];
  (function () {
    for (var rz = -3.4; rz <= 2.6; rz += 1.2) {
      BUS_SEATS.push({ x: -0.95, z: rz, y: 0.9, yaw: Math.PI });
      BUS_SEATS.push({ x: 0.95, z: rz, y: 0.9, yaw: Math.PI });
    }
  })();
  function makeBusMesh() {
    var g = new THREE.Group();
    function sb(w, h, d, x, y, z, mat, cast) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (cast) m.castShadow = true; g.add(m); return m; }
    var whiteM = MAT.white, blueM = MAT.blue;
    var floorM = new THREE.MeshStandardMaterial({ color: 0x49535c, roughness: 0.82 });
    var ceilM = new THREE.MeshStandardMaterial({ color: 0xf3f7fa, roughness: 0.9 });
    var seatM = new THREE.MeshStandardMaterial({ color: 0x2f7fa8, roughness: 0.62 });
    var seatHi = new THREE.MeshStandardMaterial({ color: 0x56b1da, roughness: 0.58 });
    var glassWin = XF.world.glass.mat('pane');
    var darkM = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.8 });
    var steelM = new THREE.MeshStandardMaterial({ color: 0xcbd6dd, roughness: 0.3, metalness: 0.8 });
    var lightM = new THREE.MeshBasicMaterial({ color: 0xfff6dd });
    // 底盘 + 地板 + 车顶 + 顶灯带
    sb(3.0, 0.22, 10.6, 0, 0.72, 0, whiteM, true);
    sb(2.84, 0.05, 10.5, 0, 0.855, 0, floorM);
    sb(3.0, 0.26, 10.6, 0, 3.56, 0, whiteM, true);
    sb(2.9, 0.05, 10.4, 0, 3.405, 0, ceilM);
    [-0.62, 0.62].forEach(function (lx2) { sb(0.34, 0.05, 8.6, lx2, 3.36, -0.3, lightM); });
    // 两侧：下部围板 + 腰线 + 上窗框 + 立柱 + 透明车窗
    [-1, 1].forEach(function (sx) {
      sb(0.1, 1.06, 10.6, sx * 1.45, 1.38, 0, whiteM, true);
      sb(0.11, 0.16, 10.6, sx * 1.45, 1.95, 0, blueM);
      sb(0.1, 0.5, 10.6, sx * 1.45, 3.2, 0, whiteM);
      for (var z = -5.1; z <= 5.11; z += 1.7) sb(0.12, 1.26, 0.14, sx * 1.45, 2.42, z, whiteM);
      sb(0.025, 1.24, 10.0, sx * 1.45, 2.42, 0, glassWin);
    });
    // 前后挡风玻璃 + 车头车尾下围
    sb(2.8, 1.26, 0.03, 0, 2.42, 5.28, glassWin); sb(2.8, 1.26, 0.03, 0, 2.42, -5.28, glassWin);
    sb(3.0, 0.68, 0.16, 0, 1.12, 5.27, blueM, true); sb(3.0, 0.68, 0.16, 0, 1.12, -5.27, blueM, true);
    sb(3.0, 0.32, 0.16, 0, 3.28, 5.27, whiteM); sb(3.0, 0.32, 0.16, 0, 3.28, -5.27, whiteM);
    // 车尾双开门（天蓝门框，中间留 1.2m 上下车通道）
    [-0.76, 0.76].forEach(function (dx) { sb(0.09, 2.5, 0.1, dx, 2.1, -5.3, blueM); });
    sb(1.62, 0.1, 0.1, 0, 3.34, -5.3, blueM);
    // 座椅：两列 × 6 排（带靠背、坐垫、椅腿）
    BUS_SEATS.forEach(function (s) {
      sb(0.76, 0.12, 0.6, s.x, 1.1, s.z, seatM);
      sb(0.76, 0.09, 0.6, s.x, 1.185, s.z, seatHi);
      sb(0.76, 0.6, 0.1, s.x, 1.5, s.z - 0.3, seatM);
      sb(0.1, 0.24, 0.32, s.x, 0.98, s.z, darkM);
    });
    // 中央扶手杆 + 顶部横杆 + 吊环
    sb(0.05, 0.05, 9.4, 0, 3.22, -0.5, steelM);
    [-1.6, 0, 1.6].forEach(function (z) { sb(0.05, 0.5, 0.05, 0, 2.95, z, steelM); });
    for (var hz = -3.8; hz <= 3.4; hz += 0.9) { var hr = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 12), steelM); hr.position.set(0, 2.96, hz); g.add(hr); }
    // 驾驶区（车头右侧仪表台 + 方向盘）
    sb(1.1, 0.72, 0.42, 0.95, 1.22, 4.55, darkM, true);
    sb(1.0, 0.08, 0.34, 0.95, 1.6, 4.52, seatM);
    var wh = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 16), darkM); wh.position.set(0.95, 1.5, 4.22); wh.rotation.x = 0.55; g.add(wh);
    // 车轮
    var wheelMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.8 });
    [-3.6, 3.4].forEach(function (wz) {
      [-1.52, 1.52].forEach(function (wxx) {
        var wm = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.26, 14), wheelMat);
        wm.rotation.z = Math.PI / 2; wm.position.set(wxx, 0.5, wz); g.add(wm);
        var hub2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 10), steelM);
        hub2.rotation.z = Math.PI / 2; hub2.position.set(wxx, 0.5, wz); g.add(hub2);
      });
    });
    // 车顶空调 + 前后线路牌
    sb(1.6, 0.3, 3.2, 0, 3.86, -0.6, whiteM);
    var tex = XF.world.mats.textTexture('B1 新城环线', { w: 384, h: 96, bg: '#123f57', fg: '#ffe9b8', size: 40 });
    var pl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.42), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    pl.position.set(0, 3.28, 5.355); g.add(pl);
    var tex2 = XF.world.mats.textTexture('新城环线 · 大巴', { w: 384, h: 96, bg: '#123f57', fg: '#eaf8ff', size: 36 });
    var pl2 = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.36), new THREE.MeshBasicMaterial({ map: tex2, toneMapped: false }));
    pl2.position.set(0, 1.18, -5.36); pl2.rotation.y = Math.PI; g.add(pl2);
    return g;
  }

  function buildBusNetwork() {
    busRouteInit();
    S.buses = [];
    for (var i = 0; i < 3; i++) {
      var m = makeBusMesh(); S.group.add(m);
      var si0 = [1, 3, 5][i], busRec = { obj: m, s: BUS_STOPS[si0].s, px: 0, pz: 0, ang: 0, wait: [9, 6, 4][i], atStop: si0, justLeft: 0, route: null };
      busRec.route = { id: 'sky_b1', kind: 'bus', cabin: m, bw: 1.05, bl: 4.7, floorY: 0.9, seats: BUS_SEATS, name: 'B1 环新城线', bus: busRec };
      S.buses.push(busRec);
    }
    // 站台
    S.busStops = [];
    S._etaScreens = [];
    BUS_STOPS.forEach(function (st, si) {
      var sx = st.lx, sz = st.lz;
      // 雨棚
      box(sx, 3.0, sz, 4.2, 0.12, 1.7, MAT.white2);
      box(sx, 3.12, sz, 4.4, 0.06, 1.5, MAT.glowCyan);
      [-1.9, 1.9].forEach(function (o) {
        cyl(sx + o, 1.5, sz + 0.7, 0.06, 0.05, 3.0, 8, MAT.steel);
        cyl(sx + o, 1.5, sz - 0.7, 0.06, 0.05, 3.0, 8, MAT.steel);
      });
      // 长椅
      box(sx, 0.48, sz, 3.0, 0.08, 0.42, MAT.wood);
      box(sx, 0.72, sz - 0.22, 3.0, 0.4, 0.07, MAT.wood);
      // 站牌杆 + 牌
      cyl(sx + 2.9, 1.3, sz + 0.4, 0.05, 0.06, 2.6, 8, MAT.steel);
      sign(st.name + ' · B1', 2.4, 0.5, sx + 2.9, 2.45, sz + 0.4, si % 2 ? Math.PI / 2 : -Math.PI / 2, { size: 40, bg: '#123f57', fg: '#ffe9b8' });
      // 线路图（下移一点，给上方报时屏让位）
      sign('B1 环新城 · 云巅之光 ↔ 新城广场', 3.2, 0.5, sx, 1.98, sz + 0.86, 0, { size: 30, bg: '#0f3f56', fg: '#dff6ff' });
      // R42：站台报时大屏——照搬方岛 B1 滨海环线 makeEtaScreen 的样式（512×128、黑底蓝框、黄色 ETA、右侧下一站）
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
      var tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter;
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      scr.position.set(wx(sx), wy(2.62), wz(sz + 0.87));
      scr.userData = { cv: cv, tex: tex, si: si };
      S.group.add(scr); S._etaScreens.push(scr);
      cbox(sx, sz, 4.6, 1.8, 0, 3.1, 'bus_stop');
      S.busStops.push({ x: wx(sx), z: wz(sz), name: st.name, si: si });
    });
    // 交互：在站台按 E 上车
    if (XF.game && XF.game.registerInteractable) {
      S.busStops.forEach(function (st) {
        reg({
          id: 'sky_bus_' + st.si, x: st.x, z: st.z, r: 4.6, label: '上大巴（B1 环新城线）',
          action: function () { skyBoard(st); }
        });
      });
    }
  }

  // R31：真实等车——车不在站台上就直接按 E，不会再瞬移一辆车过来，只会告诉你下一班几分钟到
  function skyBoard(st) {
    var P = XF.player; if (!P) return;
    if (P.riding || S.busRide) return;
    var si = st ? st.si : -1, stLocal = BUS_STOPS[si];
    if (!stLocal) return;
    for (var i = 0; i < S.buses.length; i++) {
      var b = S.buses[i];
      if (b.wait > 0 && b.atStop === si) { boardBus(b); return; }
    }
    var eta = 999;
    for (var j = 0; j < S.buses.length; j++) {
      var b2 = S.buses[j];
      var d = (stLocal.s - b2.s + busRouteLen) % busRouteLen;
      var tt = d / 7.2 + (b2.wait > 0 ? b2.wait : 0);
      if (tt < eta) eta = tt;
    }
    if (XF.ui.hud) XF.ui.hud.toast('🚌 B1 环新城线 · 最近一班约 ' + Math.max(1, Math.ceil(eta)) + ' 秒后进站，请站台稍候');
    if (XF.game && XF.game.rideNotify) XF.game.rideNotify('乘车提醒 · B1 环新城线', stLocal.name + ' 最近一班约 ' + Math.max(1, Math.ceil(eta)) + ' 秒后进站', { target: 'sky_b1' });
  }
  function boardBus(b) {
    var P = XF.player; if (!P || P.riding) return;
    P.riding = { route: b.route, lx: 0, lz: 2.2, ly: 0.9, seated: null };
    P.vx = P.vz = P.vy = 0; P.onGround = true; P.inputLocked = false; P.hidden = false;
    if (XF.ui.hud) XF.ui.hud.toast('🚌 已上「B1 环新城线」· 用 WASD 在车厢里走动，靠近座位按 E 坐');
    if (XF.game && XF.game.rideNotify) XF.game.rideNotify('已上 B1 环新城线', '车厢内可自由走动，到站停稳后走到车尾门按 E 下车', { target: 'sky_b1' });
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
    if (b.wait < 1.6) b.wait = 1.6;
  }
  function busAlight(b) {
    var P = XF.player, st = BUS_STOPS[b.atStop]; if (!st) return;
    var dx = st.lx < 0 ? -1.6 : 1.6, dz = 2.9;
    P.riding = null; P.camSnap = true;
    P.teleport(wx(st.lx + dx), wy(0.14), wz(st.lz + dz), Math.PI, true);
    if (XF.ui.hud) XF.ui.hud.toast('“' + st.name + '”到了，车门打开');
    if (XF.game && XF.game.rideNotify) XF.game.rideNotify('B1 环新城线 · 到站', '“' + st.name + '”到了，车门已打开', { target: 'sky_b1' });
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
  }

  // R42：站台报时屏刷新（与方岛 B1 同款版式）
  S._drawBusEtas = function () {
    if (!S._etaScreens || !S.buses || !busRouteLen) return;
    for (var q = 0; q < S._etaScreens.length; q++) {
      var scr = S._etaScreens[q], st = BUS_STOPS[scr.userData.si]; if (!st) continue;
      var eta = 999, dest = '—', bestB = null, bestD = 1e18;
      for (var i = 0; i < S.buses.length; i++) {
        var b = S.buses[i], d = (st.s - b.s + busRouteLen) % busRouteLen;
        if (b.wait > 0 && b.atStop === scr.userData.si) { bestD = -1; bestB = b; break; }
        if (d < bestD) { bestD = d; bestB = b; }
      }
      if (bestB) {
        if (bestD < 0) { eta = 0; dest = '正在进站'; }
        else {
          eta = Math.max(1, Math.ceil(bestD / 7.2 + (bestB.wait > 0 ? bestB.wait : 0)));
          var nxt = null, nd = 1e18;
          for (var k = 0; k < BUS_STOPS.length; k++) { var dn = (BUS_STOPS[k].s - bestB.s + busRouteLen) % busRouteLen; if (dn > 3 && dn < nd) { nd = dn; nxt = BUS_STOPS[k]; } }
          dest = '下一站 ' + (nxt ? nxt.name : '—');
        }
      }
      var cv = scr.userData.cv, ctx = cv.getContext('2d'), tex = scr.userData.tex;
      ctx.fillStyle = '#06131c'; ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#1e4a60'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 506, 122);
      ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 54px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(eta === 0 ? '进站' : eta + ' 秒', 22, 82);
      ctx.fillStyle = '#bfe6f7'; ctx.font = '30px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(dest, 492, 80);
      tex.needsUpdate = true;
    }
  };

  function updateBuses(dt) {
    if (!S.buses) return;
    S._etaT = (S._etaT || 0) - dt;
    if (S._etaT <= 0) { S._etaT = 0.5; S._drawBusEtas(); }
    var P = XF.player, I = XF.input;
    var prom = '';
    var KE = '<span class="k">E</span>';
    var pressE = !!(P && !P.inputLocked && I && I.keyWas && I.keyWas('KeyE') && !(XF.ui && XF.ui.dialogue && XF.ui.dialogue.active));
    for (var i = 0; i < S.buses.length; i++) {
      var b = S.buses[i];
      if (b.wait > 0) {
        b.wait -= dt;
        if (b.wait <= 0) { b.wait = 0; b.atStop = -1; b.justLeft = 0.6; }
      } else {
        var ds = (S.busRide && S.busRide.bus === b ? 6.4 : 7.2) * dt;
        var prev = b.s;
        b.s = (b.s + ds) % busRouteLen;
        if (b.justLeft > 0) b.justLeft -= dt;
        if (b.atStop < 0) {
          for (var k = 0; k < BUS_STOPS.length; k++) {
            var dStop = (BUS_STOPS[k].s - prev + busRouteLen) % busRouteLen;
            if (dStop > 0.0005 && dStop <= ds + 0.02) { b.atStop = k; b.wait = 2.8; b.s = BUS_STOPS[k].s; break; }
          }
        }
      }
      var pt = busPointAt(b.s);
      b.px = pt.x; b.pz = pt.z;
      b.obj.position.set(wx(pt.x), wy(0.1), wz(pt.z));
      var ang = Math.atan2(pt.dx, pt.dz);
      b.obj.rotation.y = ang;
      b.ang = ang;
      b.obj.visible = true;
    }
    // 车上的玩家：车厢内走动 / 挑座 / 到站自己下车
    var rd = P && P.riding && P.riding.route && P.riding.route.id === 'sky_b1' ? P.riding : null;
    if (rd) {
      var bb = rd.route.bus, T = XF.transport;
      if (bb.atStop >= 0 && bb.wait > 0) {
        var stName = BUS_STOPS[bb.atStop].name;
        var near = T ? T.nearDoor(rd) : rd.lz < -4.2;
        if (near || rd.seated) prom = '已到站 <b>' + stName + '</b> · ' + KE + '下车' + (rd.seated ? '（先起身再下车）' : '');
        else prom = '已到站 <b>' + stName + '</b> · 走到车尾门边 ' + KE + '下车 · ' + KE + '坐/起身';
        if (pressE && T) {
          if (rd.seated) { T.toggleSeat(rd); pressE = false; }
          else if (near) { busAlight(bb); pressE = false; }
        }
      } else if (bb.atStop < 0) {
        var bestD = 1e9, nextS = null;
        for (var n = 0; n < BUS_STOPS.length; n++) {
          var dn = (BUS_STOPS[n].s - bb.s + busRouteLen) % busRouteLen;
          if (dn > 3 && dn < bestD) { bestD = dn; nextS = BUS_STOPS[n]; }
        }
        if (nextS) prom = '下一站 <b>' + nextS.name + '</b> · 约 ' + Math.max(1, Math.ceil(bestD / 7.2)) + ' 秒 · WASD 走动 · ' + KE + '坐/起身';
        if (pressE && T) {
          if (rd.seated) { T.toggleSeat(rd); pressE = false; }
          else if (Math.min.apply(null, BUS_SEATS.map(function (s) { return Math.hypot(rd.lx - s.x, rd.lz - s.z); })) < 0.46) { T.toggleSeat(rd); pressE = false; }
        }
      }
    }
    if (prom && XF.transport) XF.transport._extPrompt = prom;
    var R = S.busRide;
    if (R) {
      var bb = R.bus; bb.s = (bb.s + 6.4 * dt) % busRouteLen;
      var pp = busPointAt(bb.s);
      bb.px = pp.x; bb.pz = pp.z;
      bb.obj.position.set(wx(pp.x), wy(0.1), wz(pp.z));
      bb.obj.rotation.y = Math.atan2(pp.dx, pp.dz);
      if (P) P.teleport(wx(pp.x), wy(0.16), wz(pp.z), Math.atan2(pp.dx, pp.dz), true);
      R.t += dt;
      var dTo = (R.target.s - bb.s + busRouteLen) % busRouteLen;
      if (dTo < 4 || R.t > 60) {
        var tgt = R.target;
        S.busRide = null;
        if (P) { P.inputLocked = false; P.teleport(wx(tgt.lx), wy(0.2), wz(tgt.lz), P.yaw || 0, true); if (P.snapCamera) P.snapCamera(); }
        if (XF.ui.hud) XF.ui.hud.toast('“' + tgt.name + '”到了，车门打开');
      }
    }
  }
  S.skyBoard = skyBoard;
  S.updateBuses = updateBuses;

  S.init = function (scene) {
    buildMats();
    S.group = new THREE.Group(); S.group.name = 'skycity'; S.group.position.set(0, 0, 0);
    scene.add(S.group);
    buildGround();
    buildStation();
    buildPlaza();
    buildStreet();
    buildBusNetwork();
    buildHotel();
    buildMemorial();
    buildExpo();
    buildTower();
    buildClouds();
    buildDog();
    buildHeroResidence();
    interactionSetup();
    // 云海（开场那块 7000×7000 的云海正好铺到新城脚下）
    if (XF.sky && XF.sky.cloudSea) XF.sky.cloudSea.visible = true;
    // 酒店/纪念馆入口的自动感应提示（走近门口亮一下）
    if (XF.game && XF.game.registerInteractable) {
      reg({ id: 'sky_hotel_door', x: wx(-130), z: wz(184), r: 3.2, label: '走进云巅之光酒店大堂', action: function () { XF.ui.hud.toast('自动门滑开，雪松和臭氧的清新香气扑面而来'); } });
      reg({ id: 'sky_memorial_door', x: wx(120), z: wz(181), r: 3.2, label: '走进新生纪纪念馆', action: function () { XF.ui.hud.toast('展厅里很安静，只有全息投影低低的嗡鸣'); } });
    }
    // R31 自测钩子：?trtest=b1 —— 3s 后在最近站台按 E 等车/上车，定时打印状态
    if (/[?&]trtest=b1/.test(location.search || '')) {
      var tlog = function (tag) {
        try {
          var P = XF.player, bs = (S.buses || []).map(function (b) { return b.atStop + ':' + b.wait.toFixed(1); }).join('|');
          console.log('[B1TEST]', tag, 'ply', P.x.toFixed(1), P.y.toFixed(2), P.z.toFixed(1), 'riding', P.riding ? P.riding.route.id : 'no', 'seated', P.riding && P.riding.seated ? 'y' : 'n', 'buses', bs);
        } catch (e) { console.log('[B1TEST] err', e && e.message); }
      };
      setTimeout(function () { try { var P = XF.player, best = null, bd = 1e9; S.busStops.forEach(function (s) { var d = Math.hypot(s.x - P.x, s.z - P.z); if (d < bd) { bd = d; best = s; } }); console.log('[B1TEST] press at', best && best.name, bd.toFixed(1)); if (best) S.skyBoard(best); } catch (e) { console.log('[B1TEST] call err', e && e.message); } }, 3000);
      [5000, 8000, 11000, 14000, 18000, 22000].forEach(function (d) { setTimeout(function () { tlog('t' + d); if (d === 14000 || d === 22000) { try { var P = XF.player; var best = null, bd = 1e9; S.busStops.forEach(function (s) { var dd = Math.hypot(s.x - P.x, s.z - P.z); if (dd < bd) { bd = dd; best = s; } }); if (!P.riding && best) S.skyBoard(best); } catch (e2) { } } }, d); });
    }
  };

  // =====================================================================
  // 每帧
  // =====================================================================
  S.update = function (dt) {
    if (S.updateBuses) S.updateBuses(dt);
    var P = XF.player;
    if (P && XF.sky && XF.sky.cloudSea) {
      // R95：云海不只是云上中转站脚下——整个天空王国（含 160km² 台地、云上机场、云海缺口）都铺着云海
      var near = (Math.abs(P.x - S.x) < 900 && Math.abs(P.z - S.z) < 900) || (P.x > 3350 && P.x < 19500 && P.z > -3850 && P.z < 7500);
      XF.sky.cloudSea.visible = !!(near && P.y > 150);
    }
    // 扶梯：站在两侧扶梯上会被带着往上走
    if (P && !P.hidden && !P.inputLocked && P.onGround) {
      var lx = P.x - S.x, lz = P.z - S.z;
      if (P.y > S.y - 1 && P.y < S.y + 9.4 && ((lx > -18.6 && lx < -11.4) || (lx > 11.4 && lx < 18.6)) && lz > -148 && lz < -112) {
        P.z -= 1.25 * dt;
      }
    }
    // 透明电梯
    var E = S.elev;
    if (E) {
      // 玩家被剧情/传送带走时，自动结束电梯乘坐
      if (E.riding && P && Math.hypot(P.x - wx(0), P.z - wz(344.5)) > 5.5) {
        E.state = 'idle'; E.riding = false; if (P) P.inputLocked = false;
      }
      if (E.state === 'up' || E.state === 'down') {
        var sp = 16 * dt;
        if (E.state === 'up') E.y = Math.min(E.target, E.y + sp); else E.y = Math.max(E.target, E.y - sp);
        E.car.position.y = wy(E.y);
        if (E.riding && P) { P.x = wx(0); P.z = wz(344.5); P.y = wy(E.y) + 0.2; }
        if ((E.state === 'up' && E.y >= E.target) || (E.state === 'down' && E.y <= E.target)) finishRide(E.state);
      }
    }
    // 模型旋转 / 机器狗呼吸灯
    for (var i = 0; i < S.animated.length; i++) {
      var a = S.animated[i];
      if (a.type === 'spin') a.obj.rotation.y += a.speed * dt;
    }
    if (S.dog && S.dog.visible) {
      var tnow = performance.now() || 0;
      S.dog.position.y = wy(0.12) + Math.sin(tnow * 0.002) * 0.03;
      // 考据：小方趣生活1 第22章 金属尾巴慢悠悠左右晃动 + 蓝色关节灯呼吸
      if (S.dogTail) S.dogTail.rotation.y = Math.sin(tnow * 0.003) * 0.5;
      if (S.dogGlow) S.dogGlow.material.color.setHSL(0.55, 0.9, 0.55 + Math.sin(tnow * 0.004) * 0.12);
    }
    // 考据：小方趣生活1 第21章 纪念馆影像幕幽光缓动（透明度呼吸）
    if (S.memorialScreens) S.memorialScreens.forEach(function (scr, i) {
      if (scr.material) scr.material.opacity = 0.82 + 0.18 * Math.sin((performance.now() || 0) * 0.002 + i);
    });
    // 掉下云端：被云托回广场
    if (P && !P.hidden) {
      var inCity = Math.abs(P.x - S.x) < 400 && Math.abs(P.z - S.z) < 600;
      if (inCity && P.y > 150 && !P.riding) S.wasIn = true;   // R107：乘飞机/列车途中不算「进过天空王国」，免得飞行中被托回广场
      if (S.wasIn && P.y < S.y - 40 && !S.elev.riding && !P.riding) {
        S.wasIn = false;
        P.teleport(wx(0), wy(0.2), wz(30), Math.PI, true);
        if (P.snapCamera) P.snapCamera();
        if (XF.ui.hud) XF.ui.hud.toast('一脚踩空——云海把你轻轻托回了广场');
      }
    }
  };
})();
