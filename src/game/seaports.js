/* 小方趣生活 · 海上运动（seaports.js）
 * 东滩 / 康岛金沙海滩两处自助水上运动站：摩托艇、帆船、冲浪板（康岛另有气垫船）。
 * 租船后小方站上载具，海上自由驾驶（限定海域，越界自动刹住），尾迹实时溅浪花、可漂移。
 * 东滩外海有持续涌来的大浪，冲浪板在浪区会被浪推着加速。海面上还有 AI 摩托艇巡游。
 * 性能：载具只在租用时创建；停泊展示艇各 1 个网格；浪 4 片；AI 艇 3 条。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var SP = { docks: [], built: false, ride: null, lastSafe: { x: 0, z: 0 }, waves: [], bots: [], parked: [] };
  XF.world.seaports = SP;

  function M(c, r, m, e) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.5 : r, metalness: m || 0, emissive: e || 0x000000 }); }
  function bx(g, w, h, d, x, y, z, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; }
  function cyl(g, rt, rb, h, x, y, z, mat, seg) { var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat); m.position.set(x, y, z); g.add(m); return m; }

  function buildJetski(color) {
    var g = new THREE.Group();
    var body = M(color || 0xf3f6f5, 0.35, 0.25), dark = M(0x20262b, 0.7), seat = M(0x2a3238, 0.8);
    bx(g, 0.86, 0.34, 2.5, 0, 0.22, 0, body);
    bx(g, 0.66, 0.24, 1.4, 0, 0.46, 0.25, body);
    bx(g, 0.5, 0.16, 0.7, 0, 0.56, -0.16, seat);
    bx(g, 0.34, 0.2, 0.5, 0, 0.5, 0.65, M(0x2f7f96, 0.3, 0.3));
    bx(g, 0.5, 0.05, 0.06, 0, 0.72, 0.9, dark);
    var ws = bx(g, 0.58, 0.42, 0.05, 0, 0.72, 0.74, XF.world.glass.mat('thick'));
    ws.rotation.x = -0.35;
    bx(g, 0.9, 0.1, 0.7, 0, 0.05, -0.3, dark);
    cyl(g, 0.1, 0.12, 0.3, 0, 0.22, -1.28, dark, 8);
    return g;
  }
  function buildSail(color) {
    var g = new THREE.Group();
    var hull = M(color || 0xf7f4ec, 0.45, 0.1), wood = M(0xa9783e, 0.7), white = M(0xf6f8f6, 0.75);
    bx(g, 1.5, 0.45, 3.6, 0, 0.25, 0, hull);
    bx(g, 1.1, 0.3, 1.8, 0, 0.56, -0.6, M(0xe8e2d2, 0.6));
    bx(g, 1.55, 0.08, 3.5, 0, 0.5, 0, wood);
    cyl(g, 0.055, 0.07, 4.2, 0, 2.55, 0.3, M(0xcfd6da, 0.4, 0.5), 8);
    // 主帆（三角面片）
    var sg = new THREE.BufferGeometry();
    var verts = new Float32Array([0, 0.35, 0.34, 0, 4.35, 0.34, 0, 0.55, -1.55]);
    sg.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    sg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0], 2));
    sg.computeVertexNormals();
    var sail = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0xf7fbfa, roughness: 0.85, side: THREE.DoubleSide }));
    g.add(sail);
    bx(g, 0.08, 0.08, 2.1, 0, 0.8, -0.6, white);
    return g;
  }
  function buildSurf(color) {
    var g = new THREE.Group();
    var board = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 2.5), M(color || 0x19b6d8, 0.35, 0.1));
    board.position.y = 0.06; g.add(board);
    bx(g, 0.64, 0.02, 0.5, 0, 0.115, 0.55, M(0xf5d34e, 0.4));
    bx(g, 0.1, 0.22, 0.28, 0, -0.08, -0.95, M(0x2a3238, 0.7));
    return g;
  }
  function buildHover(color) {
    var g = new THREE.Group();
    var skirt = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.42, 8, 18), M(0x2b3238, 0.85));
    skirt.rotation.x = Math.PI / 2; skirt.scale.set(1, 1.25, 1); skirt.position.y = 0.3; g.add(skirt);
    bx(g, 2.5, 0.6, 3.2, 0, 0.72, 0, M(color || 0xe8edf0, 0.5, 0.15));
    bx(g, 1.6, 0.5, 1.0, 0, 1.12, -0.3, M(0x2a6f86, 0.6));
    bx(g, 1.3, 0.08, 1.6, 0, 1.08, 0.6, M(0x8fd3e0, 0.4));
    var fan = cyl(g, 0.55, 0.55, 0.22, 0, 0.9, -1.7, M(0x3a4248, 0.6), 14);
    fan.rotation.x = Math.PI / 2;
    return g;
  }
  var BUILDERS = { jetski: buildJetski, sail: buildSail, surf: buildSurf, hover: buildHover };
  var SPEED = { jetski: 20, sail: 7.5, surf: 11.5, hover: 16 };
  var NAMES = { jetski: '摩托艇', sail: '小帆船', surf: '冲浪板', hover: '气垫船' };

  function seaY() { var T = XF.world.terrain; return (T && T.SEA_Y !== undefined) ? T.SEA_Y : -1.05; }
  SP.seaY = seaY;
  SP.seaYAt = function (x, z) {
    var K = XF.world.kangdao;
    if (K && K.contains && K.contains(x, z) && K.SEA !== undefined) return K.SEA;
    return seaY();
  };
  SP.rideY = function () {
    var P = XF.player;
    var base = P ? SP.seaYAt(P.x, P.z) : seaY();
    return base + 0.18 + Math.sin(performance.now() * 0.0022) * 0.05;
  };

  function shoreEast() {
    var T = XF.world.terrain; if (!T || !T.heightAt) return null;
    var sea = seaY();
    var x = 1400, z = 150;
    for (var i = 0; i < 120; i++) {
      if (T.heightAt(x, z) < sea - 2.4) return { x: x + 14, z: z, sea: true }; // 再往外挪一段，确保在水里
      x += 2;
    }
    return { x: 1550, z: 150, sea: true };
  }
  function shoreKang() {
    var K = XF.world.kangdao; if (!K) return null;
    // 金沙海滩站平台附近的沙地就是陆地锚点（K.floorAt 为正说明是实土）
    var bs = K.parts && K.parts.beachStation;
    var base = bs ? { x: K.x + 85, z: K.z + 262 } : { x: K.x + 92, z: K.z + 268 };
    var baseH = K.floorAt ? K.floorAt(base.x, base.z) : null;
    var landY = (baseH !== null && baseH !== -99) ? baseH : (K.SEA === undefined ? -0.55 : K.SEA) + 2;
    var sea = K.SEA === undefined ? -0.55 : K.SEA;
    // 从沙滩向外找最近的海面（金沙海滩很宽，栈桥可以长一点）
    var best = null;
    for (var a = 0; a < 32; a++) {
      var ang = a / 32 * Math.PI * 2;
      for (var d = 14; d < 150; d += 3) {
        var x = base.x + Math.cos(ang) * d, z = base.z + Math.sin(ang) * d;
        var h = K.floorAt ? K.floorAt(x, z) : null;
        if (h === -99) { if (!best || d < best.d) best = { x: x, z: z, d: d, ang: ang }; break; }
      }
    }
    if (!best) best = { x: base.x + 30, z: base.z + 30, d: 30, ang: 0.8 };
    return { x: best.x, z: best.z, landX: base.x, landZ: base.z, landY: landY, sea: true, seaY: sea };
  }

  function kioskTex(title, sub) {
    return XF.util.tex(XF.util.canvas(512, 192, function (c) {
      var g = c.createLinearGradient(0, 0, 0, 192);
      g.addColorStop(0, '#0c5468'); g.addColorStop(1, '#062f3d');
      c.fillStyle = g; c.fillRect(0, 0, 512, 192);
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 4; c.strokeRect(4, 4, 504, 184);
      c.fillStyle = '#f2fdff'; c.textAlign = 'center';
      c.font = 'bold 52px "Microsoft YaHei", sans-serif'; c.fillText(title, 256, 74);
      c.fillStyle = '#9fe6f0'; c.font = '26px "Microsoft YaHei", sans-serif'; c.fillText(sub, 256, 124);
      c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '22px "Microsoft YaHei", sans-serif'; c.fillText('自助租赁 · 归还在任意水上运动站', 256, 162);
    }));
  }

  function addDock(o) {
    var scene = XF.engine.scene;
    var root = new THREE.Group(); root.name = 'seaport_' + o.id; scene.add(root);
    var y = seaY();
    var landY = o.landY !== undefined ? o.landY : y + 0.25;
    try {
      if (o.landY === undefined) {
        var T = XF.world.terrain, K = XF.world.kangdao;
        if (o.kang && K && K.floorAt) landY = K.floorAt(o.landX, o.landZ);
        else if (T && T.heightAt) landY = T.heightAt(o.landX, o.landZ);
        if (!isFinite(landY) || landY < y - 0.3) landY = y + 0.25;
      }
    } catch (e) { }
    var seaBase = o.seaY !== undefined ? o.seaY : y;
    // 木栈桥：从岸上伸到海面
    var dx = o.x - o.landX, dz = o.z - o.landZ, dl = Math.sqrt(dx * dx + dz * dz) || 1;
    var ux = dx / dl, uz = dz / dl;
    var pierLen = Math.max(8, Math.min(86, dl + 6));
    var ang = Math.atan2(ux, uz);
    var pier = new THREE.Group(); pier.position.set(o.landX, 0, o.landZ); pier.rotation.y = ang; root.add(pier);
    for (var s = 0; s < pierLen; s += 1.8) {
      var py = Math.max(landY, seaBase + 0.55);
      bx(pier, 2.6, 0.12, 1.7, 0, py, s, M(0xb08a57, 0.8));
      [[-1.15, s], [1.15, s]].forEach(function (p) {
        cyl(pier, 0.1, 0.1, py - seaBase + 1.2, p[0], (py - seaBase + 1.2) / 2 + seaBase, p[1], M(0x8a6a44, 0.85), 6);
      });
    }
    XF.world.addBox(o.landX, o.landZ, 3, 3, 0, landY + 0.1, 'pier_root');
    // 遮阳棚 + 招牌
    var kx = o.landX, kz = o.landZ;
    var hut = M(0xf4f0e6, 0.8);
    bx(root, 4.2, 2.6, 3.0, kx - ux * 5, landY + 1.3, kz - uz * 5, hut);
    bx(root, 4.8, 0.16, 3.6, kx - ux * 5, landY + 2.68, kz - uz * 5, M(0x1f6f86, 0.5));
    var bt = kioskTex(o.name, o.sub || '摩托艇 · 帆船 · 冲浪板');
    var bm = new THREE.MeshBasicMaterial({ map: bt, toneMapped: false });
    var sd = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.5), bm);
    sd.position.set(kx - ux * 5, landY + 2.0, kz - uz * 5 + 1.52); root.add(sd);
    XF.world.addBox(kx - ux * 5, kz - uz * 5, 4.4, 3.2, 0, landY + 2.8, 'seaport_hut');
    // 停泊展示艇
    o.parked = [];
    o.kinds.forEach(function (k, i) {
      var mesh = BUILDERS[k]();
      var side = (i % 2 ? 1 : -1) * 2.8;
      var px = o.x + ux * (6 + i * 5) - uz * side;
      var pz = o.z + uz * (6 + i * 5) + ux * side;
      mesh.position.set(px, seaBase + 0.16, pz);
      mesh.rotation.y = ang + Math.PI / 2 + (i - 1) * 0.2;
      root.add(mesh);
      o.parked.push({ mesh: mesh, kind: k, x: px, z: pz });
    });
    // 交互点：靠近栈桥根按 E 下水
    var dock = o;
    if (XF.game && XF.game.registerInteractable) {
      XF.game.registerInteractable({
        id: 'seaport_' + o.id, x: kx, z: kz, r: 7.0,
        label: '水上运动站 · 租艇出海 (E)',
        action: function () { rent(dock); }
      });
    }
    // 地图 POI
    try {
      if (XF.data && XF.data.pois) XF.data.pois.push({
        id: 'seaport_' + o.id, name: o.name, sub: o.sub, area: o.kang ? '康岛' : '东岸',
        x: kx, z: kz, r: 34, kind: 'park',
        desc: '自助水上运动站：摩托艇、帆船、冲浪板' + (o.kang ? '、气垫船' : '') + '，押金免，回栈桥按 E 归还。东滩外海有大浪，冲浪板进浪区会被推着走。'
      });
    } catch (eP) { }
    // 浪区（仅东滩）
    if (o.waves) {
      for (var w = 0; w < 4; w++) {
        var wg = new THREE.PlaneGeometry(46, 7, 12, 2);
        var wa = wg.attributes.position;
        for (var vi = 0; vi < wa.count; vi++) {
          var vx = wa.getX(vi), vy = wa.getY(vi);
          wa.setZ(vi, Math.cos(vx / 46 * Math.PI) * 1.8 + (vy > 0 ? 0.2 : 0));
        }
        wg.computeVertexNormals();
        var wm = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({
          color: 0xdff6ff, transparent: true, opacity: 0.56, roughness: 0.2,
          side: THREE.DoubleSide, depthWrite: false, emissive: 0x1a4a5e, emissiveIntensity: 0.1
        }));
        wm.rotation.x = -Math.PI / 2;
        wm.position.set(o.x + 40 + w * 16, y + 0.55, o.z - 20 + w * 11);
        root.add(wm);
        SP.waves.push({ mesh: wm, baseX: wm.position.x, baseZ: wm.position.z, t: w * 2.4, x0: o.x + 130, z0: o.z - 20 + w * 11 });
      }
    }
    SP.docks.push(o);
  }

  // ---------- 海面泳客（真游泳动作，手动驱动） ----------
  var SEA_SW = [];
  function addSeaSwimmer(scene, cx, cz, color, rad, sp) {
    try {
      var a = new XF.actors.FangActor({ name: '泳客', color: color, scale: 0.92 + Math.random() * 0.16 });
      var rec = XF.actors.npc.spawn(scene, 'sea_sw_' + SEA_SW.length, cx, cz, { actor: a, y: seaY() - 0.66, noLabel: true });
      rec.manual = true; rec.followY = false; rec.swim = true;
      SEA_SW.push({ rec: rec, cx: cx, cz: cz, r: rad, sp: sp, t: Math.random() * 6.28 });
    } catch (e) { }
  }

  function build(scene) {
    if (SP.built || !scene) return;
    SP.built = true;
    var east = shoreEast();
    if (east) addDock({
      id: 'east', name: '东滩水上运动站', sub: '摩托艇 · 帆船 · 冲浪板',
      x: east.x, z: east.z, landX: east.x - 34, landZ: east.z, kinds: ['jetski', 'sail', 'surf'], waves: true
    });
    var kang = shoreKang();
    if (kang) addDock({
      id: 'kang', name: '金沙海滩水上运动站', sub: '摩托艇 · 帆船 · 冲浪板 · 气垫船',
      x: kang.x, z: kang.z, landX: kang.landX, landZ: kang.landZ, landY: kang.landY, seaY: kang.seaY,
      kinds: ['jetski', 'sail', 'surf', 'hover'], kang: true, waves: false
    });
    // 海面泳客
    var cols = [0x18c4e8, 0xf0a35e, 0x7fd6a8, 0xe27a9a, 0x8fa8f0];
    if (east) for (var si = 0; si < 3; si++) addSeaSwimmer(scene, east.x - 10 + si * 7, east.z + 12 + si * 5, cols[si], 6 + si * 2, 0.18 + si * 0.04);
    if (kang) for (var sj = 0; sj < 2; sj++) addSeaSwimmer(scene, kang.x + sj * 8, kang.z - 8 - sj * 6, cols[(sj + 3) % 5], 5 + sj * 2, 0.2);
    // AI 摩托艇
    for (var i = 0; i < 3; i++) {
      var b = buildJetski([0xf2f2f2, 0xe0584c, 0x2f7f96][i]);
      var cx = (east ? east.x : 1480) + 30 + i * 18, cz = (east ? east.z : 150) - 30 + i * 22;
      b.position.set(cx, seaY() + 0.18, cz); scene.add(b);
      SP.bots.push({ mesh: b, cx: cx, cz: cz, r: 34 + i * 12, t: i * 2.1, sp: 0.22 + i * 0.04 });
    }
  }

  function findDock(id) {
    for (var i = 0; i < SP.docks.length; i++) if (SP.docks[i].id === id) return SP.docks[i];
    return null;
  }

  function rent(dock) {
    var P = XF.player;
    if (SP.ride) { return_(); return; }
    if (P.bike) { toast('先把电驴还了再下海吧'); return; }
    if (P.swim) { toast('先上岸再租船'); return; }
    var kind = dock.kinds[0];
    // 简单选择：按住数字键 1/2/3/4 选艇型（提示里写清楚）
    var I = XF.input;
    if (I && I.isDown && I.isDown('Digit3')) kind = dock.kinds[Math.min(2, dock.kinds.length - 1)];
    else if (I && I.isDown && I.isDown('Digit2')) kind = dock.kinds[Math.min(1, dock.kinds.length - 1)];
    else if (I && I.isDown && I.isDown('Digit4') && dock.kinds.length > 3) kind = dock.kinds[3];
    var mesh = BUILDERS[kind]();
    var holder = new THREE.Group();
    holder.add(mesh);
    if (P.actor && P.actor.group) P.actor.group.add(holder);
    else XF.engine.scene.add(holder);
    holder.position.y = -0.06;
    SP.ride = { kind: kind, dock: dock, mesh: holder, surf: kind === 'surf' };
    P.sea = { kind: kind, max: SPEED[kind] * (kind === 'surf' ? 1.15 : 1) };
    P.x = dock.x; P.z = dock.z; P.y = SP.rideY();
    SP.lastSafe.x = P.x; SP.lastSafe.z = P.z;
    SP._justRented = 0.9;
    var names = dock.kinds.map(function (k, i) { return (i + 1) + '.' + NAMES[k]; }).join('  ');
    toast('已租 <b>' + NAMES[kind] + '</b> · 按数字键可换艇型（' + names + '）<br>WASD 驾驶 · Shift 加速 · 回到栈桥附近按 <b>E</b> 归还', true);
  }
  function return_() {
    var P = XF.player;
    if (!SP.ride) return;
    if (SP.ride.mesh && SP.ride.mesh.parent) SP.ride.mesh.parent.remove(SP.ride.mesh);
    var d = SP.ride.dock;
    SP.ride = null; P.sea = null;
    P.x = d.landX; P.z = d.landZ; P.y = SP.rideY() + 0.9;
    toast('已归还载具 · 欢迎下次再来');
  }

  var TIP = null;
  function toast(msg, html) {
    if (XF.ui && XF.ui.hud && XF.ui.hud.toast) { XF.ui.hud.toast(msg, html); return; }
    if (!TIP) {
      TIP = document.createElement('div');
      TIP.style.cssText = 'position:fixed;left:50%;bottom:20%;transform:translateX(-50%);background:rgba(8,30,40,.94);color:#eafcff;padding:12px 18px;border-radius:12px;font:14px/1.6 "Microsoft YaHei",sans-serif;z-index:9999;max-width:76vw;text-align:center';
      document.body.appendChild(TIP);
    }
    TIP.innerHTML = msg; TIP.style.display = 'block';
    clearTimeout(TIP._t); TIP._t = setTimeout(function () { TIP.style.display = 'none'; }, 4600);
  }

  function canGo(x, z) {
    var T = XF.world.terrain, K = XF.world.kangdao;
    if (K && K.contains && K.contains(x, z)) {
      if (K.floorAt) { var h = K.floorAt(x, z); if (h !== -99 && h > (K.SEA === undefined ? -0.55 : K.SEA) + 0.05) return false; }
      return true;
    }
    if (!T || !T.heightAt) return true;
    var sea = seaY();
    return T.heightAt(x, z) < sea - 0.75;
  }
  SP.canGo = canGo;

  SP.update = function (dt, elapsed) {
    var E = XF.engine, P = XF.player;
    if (!E || !E.scene || !P) return;
    if (!SP.built) build(E.scene);
    // 浪
    var t = elapsed || performance.now() / 1000;
    for (var i = 0; i < SP.waves.length; i++) {
      var w = SP.waves[i];
      w.t += dt;
      var cyc = 13;
      var k = (w.t % cyc) / cyc;
      var x = w.x0 - k * 95;
      w.mesh.position.x = x;
      w.mesh.position.y = seaY() + 0.5 + Math.sin(k * 6.28) * 0.25;
      w.mesh.position.z = w.baseZ + Math.sin(k * 6.28 + i) * 2.0;
      w.mesh.material.opacity = 0.16 + (1 - Math.abs(k - 0.5) * 2) * 0.5;
      w.mesh.visible = Math.abs(x - P.x) < 220 && Math.abs(w.baseZ - P.z) < 160;
    }
    // AI 摩托艇
    for (var b = 0; b < SP.bots.length; b++) {
      var bot = SP.bots[b];
      bot.t += dt * bot.sp;
      var bx2 = bot.cx + Math.cos(bot.t) * bot.r, bz2 = bot.cz + Math.sin(bot.t) * bot.r;
      bot.mesh.position.set(bx2, seaY() + 0.18 + Math.sin(bot.t * 2.3) * 0.06, bz2);
      bot.mesh.rotation.y = -bot.t + Math.PI / 2;
      if (Math.random() < dt * 3) XF.world.water && XF.world.water.splash(bx2 - Math.cos(bot.t) * 1.2, seaY() + 0.06, bz2 - Math.sin(bot.t) * 1.2, 1, 0.7);
    }
    // 海面泳客
    for (var sw = 0; sw < SEA_SW.length; sw++) {
      var s2 = SEA_SW[sw], rec = s2.rec;
      if (!rec || !rec.group) continue;
      s2.t += dt * s2.sp;
      var sx = s2.cx + Math.cos(s2.t) * s2.r, sz = s2.cz + Math.sin(s2.t) * s2.r;
      rec.x = sx; rec.z = sz;
      rec.y = SP.seaYAt(sx, sz) - 0.66 + Math.sin(s2.t * 3) * 0.03;
      rec.ry = -s2.t + Math.PI / 2;
      if (Math.random() < dt * 2) XF.world.water && XF.world.water.splash(sx, SP.seaYAt(sx, sz) + 0.02, sz, 1, 0.4);
    }
    // 换艇型
    if (SP.ride && XF.input && XF.input.isDown) {
      var I = XF.input, kinds = SP.ride.dock.kinds, want = null;
      if (I.isDown('2') && kinds[1]) want = kinds[1];
      else if (I.isDown('3') && kinds[2]) want = kinds[2];
      else if (I.isDown('4') && kinds[3]) want = kinds[3];
      if (want && want !== SP.ride.kind) {
        var nm = BUILDERS[want]();
        SP.ride.mesh.remove(SP.ride.mesh.children[0]);
        SP.ride.mesh.add(nm);
        SP.ride.kind = want; SP.ride.surf = want === 'surf';
        P.sea.kind = want; P.sea.max = SPEED[want] * (want === 'surf' ? 1.15 : 1);
        toast('换乘 <b>' + NAMES[want] + '</b>');
      }
    }
    if (!SP.ride) return;
    if (SP._justRented > 0) SP._justRented -= dt;
    // 越界保护
    if (!canGo(P.x, P.z)) {
      P.x = SP.lastSafe.x; P.z = SP.lastSafe.z;
      P.vx = 0; P.vz = 0;
    } else { SP.lastSafe.x = P.x; SP.lastSafe.z = P.z; }
    // 离码头太远自动提醒（限定海域）
    var d = Math.hypot(P.x - SP.ride.dock.x, P.z - SP.ride.dock.z);
    if (d > 240) {
      P.x = SP.ride.dock.x + (P.x - SP.ride.dock.x) * 0.96;
      P.z = SP.ride.dock.z + (P.z - SP.ride.dock.z) * 0.96;
      if (!SP._farTip) { SP._farTip = 1; toast('前面是航道/外海，别开太远——回码头方向吧'); setTimeout(function () { SP._farTip = 0; }, 9000); }
    }
    // 水花与尾迹
    var sp = Math.sqrt(P.vx * P.vx + P.vz * P.vz);
    var wy = SP.seaYAt(P.x, P.z);
    var fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    if (sp > 1.5) {
      var sternX = P.x - fx * 1.35, sternZ = P.z - fz * 1.35;
      var n = SP.ride.kind === 'surf' ? 1 : (sp > 12 ? 3 : 2);
      XF.world.water && XF.world.water.splash(sternX, wy + 0.05, sternZ, n, 0.5 + Math.min(1.1, sp / 16));
      // 漂移：横向速度大时侧向更大浪
      if (Math.abs(P.vx * fz - P.vz * fx) > 3) XF.world.water && XF.world.water.splash(P.x, wy + 0.05, P.z, 2, 1.2);
    }
    // 浪区加速（东滩冲浪）
    if (SP.ride.surf) {
      for (var w2 = 0; w2 < SP.waves.length; w2++) {
        var ww = SP.waves[w2];
        if (Math.abs(P.x - ww.mesh.position.x) < 20 && Math.abs(P.z - ww.mesh.position.z) < 9) {
          P.vx += (P.vx * 0.9 - P.vz * 0.2) * dt * 1.2;
          P.vz += (P.vz * 0.9 + P.vx * 0.2) * dt * 1.2;
          break;
        }
      }
    }
    // 归还：靠近码头栈桥按 E
    if (XF.input && XF.input.wasPressed && XF.input.wasPressed('interact') && SP._justRented <= 0) {
      if (d < 16) return_();
      else toast('把船开回栈桥附近（' + Math.round(d) + 'm）再按 E 归还');
    }
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function (dt, el) { SP.update(dt, el); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function (dt, el) { SP.update(dt, el); }); }, 0);
})();
