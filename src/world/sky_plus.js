/* 小方趣生活 · R66 天空王国「云端天地」扩建
 * 东侧新增 6 座现代云塔 + 西侧 2 座，配两条空中玻璃连廊、飞艇码头、
 * 云端花园与林荫步道，把原本空旷的平台填成真正的城市。
 * 几何全部按材质合并，尽量少的 draw call。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var SK = XF.world.skycity;
  var SP = XF.world.skyPlus = XF.world.skyPlus || { built: false, towers: [] };
  if (!SK) return;

  function std(c, o) {
    var p = { color: c, roughness: 0.62, metalness: 0.08 };
    if (o) for (var k in o) p[k] = o[k];
    return new THREE.MeshStandardMaterial(p);
  }

  function build() {
    if (!SK.group) return false;
    var Y = SK.y + 0.06;
    var root = new THREE.Group(); root.name = 'sky_plus'; SK.group.add(root);
    var glass = new THREE.MeshStandardMaterial({
      color: 0x6895ab, metalness: 0.55, roughness: 0.07, transparent: true, opacity: 0.9,
      side: THREE.DoubleSide, envMapIntensity: 1.9
    });
    var MAT = {
      white: std(0xeef3f6), white2: std(0xdde6ec), stone: std(0xc2cdd5),
      metal: std(0xaebbc5, { metalness: 0.62, roughness: 0.3 }),
      gold: std(0xdec48c, { metalness: 0.55, roughness: 0.3 }),
      teal: std(0x7fd6d2, { metalness: 0.25, roughness: 0.3 }),
      green: std(0x5f9a63, { roughness: 0.9 }), green2: std(0x74b070, { roughness: 0.9 }),
      trunk: std(0x7d5c40, { roughness: 0.9 }),
      glow: new THREE.MeshBasicMaterial({ color: 0xa8ecff }),
      glowWarm: new THREE.MeshBasicMaterial({ color: 0xffd9a0 })
    };
    var G = { glass: [], white: [], white2: [], stone: [], metal: [], gold: [], teal: [], green: [], green2: [], trunk: [], glow: [], glowWarm: [] };
    function put(key, w, h, d, x, y, z) {
      if (w <= 0 || h <= 0 || d <= 0) return;
      var g = new THREE.BoxGeometry(w, h, d);
      g.translate(x, y + h / 2, z);
      G[key].push(g);
    }

    // 云端天地铺装（浅色云石广场）
    var pave = new THREE.Mesh(new THREE.PlaneGeometry(158, 296), std(0xd6dee4, { roughness: 0.86 }));
    pave.rotation.x = -Math.PI / 2;
    pave.position.set(SK.x + 160, Y, SK.z + 177);
    root.add(pave);
    var pave2 = new THREE.Mesh(new THREE.PlaneGeometry(64, 250), std(0xcdd7de, { roughness: 0.86 }));
    pave2.rotation.x = -Math.PI / 2;
    pave2.position.set(SK.x - 210, Y, SK.z + 165);
    root.add(pave2);

    // 现代云塔
    function tower(lx, lz, w, d, h, accent) {
      var x = SK.x + lx, z = SK.z + lz, y = Y;
      put('stone', w + 11, 1.35, d + 11, x, y, z);                       // 基座
      put('white', w + 8, 0.35, d + 8, x, y + 1.35, z);
      put('glass', w, h, d, x, y + 1.5, z);                              // 玻璃体
      put('white2', w * 0.46, h - 1.2, d * 0.44, x, y + 1.5, z);         // 核心筒
      // 细白色水平线（每 8.4m，保持简洁）
      for (var fy = 8.4; fy < h - 2.5; fy += 8.4) {
        put('white', w + 0.8, 0.22, d + 0.8, x, y + 1.5 + fy, z);
      }
      // 竖向遮阳鳍 + 转角收边
      var nx = Math.max(3, Math.min(9, Math.round(w / 6))), nz = Math.max(3, Math.min(9, Math.round(d / 6)));
      for (var i = 0; i < nx; i++) {
        var fx = x - w / 2 + 1.6 + i * ((w - 3.2) / Math.max(1, nx - 1));
        put(accent, 0.22, h - 4, 0.46, fx, y + 4.2, z + d / 2 + 0.18);
        put(accent, 0.22, h - 4, 0.46, fx, y + 4.2, z - d / 2 - 0.18);
      }
      for (var j = 0; j < nz; j++) {
        var fz = z - d / 2 + 1.6 + j * ((d - 3.2) / Math.max(1, nz - 1));
        put(accent, 0.46, h - 4, 0.22, x + w / 2 + 0.18, y + 4.2, fz);
        put(accent, 0.46, h - 4, 0.22, x - w / 2 - 0.18, y + 4.2, fz);
      }
      // 顶冠 + 发光环 + 屋顶花园
      put('white', w + 4.2, 0.55, d + 4.2, x, y + h + 0.4, z);
      put(accent, w + 4.8, 0.5, d + 4.8, x, y + h + 0.95, z);
      put('glow', w + 4.9, 0.14, d + 4.9, x, y + h + 1.5, z);
      put('white2', w - 5, 0.5, d - 5, x, y + h + 1.6, z);
      put('green', w - 9, 0.55, d - 9, x, y + h + 2.1, z);
      put('green2', 3.2, 1.1, 3.2, x - w * 0.2, y + h + 2.6, z + d * 0.16);
      put('metal', 0.2, 5.2, 0.2, x + w * 0.3, y + h + 2.2, z - d * 0.28);
      XF.world.addBox(x, z, w, d, Y - 0.4, Y + h + 1, 'sky_tower');
      SP.towers.push({ x: x, z: z, h: h });
    }
    tower(110, 55, 28, 24, 62, 'gold');
    tower(175, 65, 32, 28, 96, 'metal');
    tower(215, 130, 30, 30, 72, 'teal');
    tower(110, 210, 30, 28, 84, 'metal');
    tower(175, 245, 34, 30, 104, 'gold');
    tower(215, 300, 28, 26, 66, 'teal');
    tower(-210, 80, 30, 26, 56, 'teal');
    tower(-205, 250, 30, 28, 88, 'gold');

    // 空中玻璃连廊
    function bridge(ax, az, bx, bz, by, w) {
      var x1 = SK.x + ax, z1 = SK.z + az, x2 = SK.x + bx, z2 = SK.z + bz;
      var dx = x2 - x1, dz = z2 - z1, len = Math.sqrt(dx * dx + dz * dz) - 8;
      var grp = new THREE.Group();
      grp.position.set((x1 + x2) / 2, SK.y + by, (z1 + z2) / 2);
      grp.rotation.y = -Math.atan2(dz, dx);
      var tube = new THREE.Mesh(new THREE.BoxGeometry(len, 4.6, w), glass);
      grp.add(tube);
      var top = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, w + 0.5), MAT.white);
      top.position.y = 2.55; grp.add(top);
      var bot = new THREE.Mesh(new THREE.BoxGeometry(len, 0.5, w + 0.5), MAT.white);
      bot.position.y = -2.55; grp.add(bot);
      for (var k = 0; k <= 8; k++) {
        var rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.2, w + 0.7), MAT.metal);
        rib.position.x = -len / 2 + k * (len / 8); grp.add(rib);
      }
      var led = new THREE.Mesh(new THREE.BoxGeometry(len, 0.1, 0.12), MAT.glow);
      led.position.set(0, 2.72, w / 2 + 0.2); grp.add(led);
      root.add(grp);
    }
    bridge(175, 65, 215, 130, 38, 5.4);
    bridge(110, 210, 175, 245, 44, 5.4);

    // 飞艇码头 + 停泊飞艇
    (function airship() {
      var ax = SK.x - 198, az = SK.z + 352, ay = SK.y;
      put('stone', 26, 0.5, 20, ax, ay, az);
      put('metal', 1.1, 26, 1.1, ax, ay, az);
      put('gold', 12, 0.5, 0.5, ax + 5, ay + 25.2, az);
      var body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), MAT.white);
      body.scale.set(26, 8, 8); body.position.set(ax + 20, ay + 34, az); root.add(body);
      var stripe = new THREE.Mesh(new THREE.BoxGeometry(38, 0.9, 0.9), MAT.teal);
      stripe.position.set(ax + 20, ay + 34, az + 7.4); root.add(stripe);
      var gon = new THREE.Mesh(new THREE.BoxGeometry(9, 3.4, 4.4), MAT.white2);
      gon.position.set(ax + 20, ay + 24.6, az); root.add(gon);
      for (var f = 0; f < 4; f++) {
        var fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4, 6.5), MAT.gold);
        fin.position.set(ax + 20 + (f < 2 ? -19 : 19), ay + 34, az + (f % 2 ? 4.4 : -4.4));
        fin.rotation.z = f % 2 ? 0.4 : -0.4;
        root.add(fin);
      }
      var lights = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, 1.2), MAT.glowWarm);
      lights.position.set(ax + 20, ay + 26.6, az + 2.6); root.add(lights);
    })();

    // 林荫步道：行道树 + 云石长椅 + 灯柱
    for (var t = 0; t < 11; t++) {
      var tz = SK.z + 45 + t * 25;
      [SK.x + 88, SK.x + 236].forEach(function (tx) {
        put('trunk', 0.5, 4.4, 0.5, tx, Y, tz);
        var can = new THREE.IcosahedronGeometry(2.5, 1);
        can.translate(tx, Y + 6.2, tz);
        G.green.push(can);
        var can2 = new THREE.IcosahedronGeometry(1.7, 1);
        can2.translate(tx + 1.8, Y + 5.4, tz - 1.2);
        G.green2.push(can2);
        XF.world.addBox(tx, tz, 0.7, 0.7, Y, Y + 4, 'sky_tree');
      });
    }
    for (var b = 0; b < 8; b++) {
      var bz = SK.z + 60 + b * 30;
      put('white2', 3.2, 0.45, 1.1, SK.x + 82, Y + 0.4, bz);
      put('metal', 0.35, 0.5, 0.9, SK.x + 82, Y, bz);
    }
    for (var l = 0; l < 9; l++) {
      var lz = SK.z + 50 + l * 31;
      put('metal', 0.13, 5.4, 0.13, SK.x + 242, Y, lz);
      put('glowWarm', 0.7, 0.16, 0.32, SK.x + 241.7, Y + 5.4, lz);
    }

    function commit(key, mat, shadow) {
      if (!G[key].length) return;
      var merged = null;
      try { merged = XF.util.mergeGeoms(G[key]); } catch (e) { merged = null; }
      if (!merged) return;
      var m = new THREE.Mesh(merged, mat);
      m.castShadow = !!shadow; m.receiveShadow = false;
      m.matrixAutoUpdate = false; m.updateMatrix();
      root.add(m);
    }
    commit('glass', glass, false);
    commit('white', MAT.white, true);
    commit('white2', MAT.white2, false);
    commit('stone', MAT.stone, false);
    commit('metal', MAT.metal, true);
    commit('gold', MAT.gold, false);
    commit('teal', MAT.teal, false);
    commit('green', MAT.green, false);
    commit('green2', MAT.green2, false);
    commit('trunk', MAT.trunk, false);
    commit('glow', MAT.glow, false);
    commit('glowWarm', MAT.glowWarm, false);
    // 地图区域标签
    try {
      if (XF.data && XF.data.areas) {
        XF.data.areas.push({ name: '云端天地', x: SK.x + 160, z: SK.z + 180 });
        XF.data.areas.push({ name: '飞艇码头', x: SK.x - 198, z: SK.z + 352 });
      }
    } catch (eA) { }
    return true;
  }

  SP.update = function () {
    if (SP.built) return;
    try { if (build()) SP.built = true; } catch (e) { console.error('[skyplus] build', e); SP.built = true; }
  };
  if (XF.engine && XF.engine.register) XF.engine.register(function () { SP.update(); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function () { SP.update(); }); }, 0);
})();
