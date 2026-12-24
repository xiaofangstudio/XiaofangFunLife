/* 小方趣生活 · 共享电驴（rental.js）
 * 70+ 处自助租还点（方岛主城 / 康岛 / 天空王国都有），扫码即走、任意点归还。
 * 速度约为小方跑步的 3 倍（≈25 m/s），骑行时右下角显示车速与里程。
 * 性能：全城停放的电动车合成 1 个 InstancedMesh；租车点牌匾共用 1 张贴图，静态件由 optimize 合批。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  var R = { stations: [], bikes: null, bikeGeo: null, bikeMat: null, riding: null, km: 0, built: false, hud: null };
  XF.world.rental = R;
  var MAX = 260;

  // ---------- 自行车/电驴模型（顶点色合并成 1 个几何） ----------
  function cbox(w, h, d, x, y, z, c, rx, ry, rz) {
    var g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    var col = new THREE.Color(c);
    for (var i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  function ccyl(rr, h, x, y, z, c, rx, ry, rz, seg) {
    var g = new THREE.CylinderGeometry(rr, rr, h, seg || 8);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    var col = new THREE.Color(c);
    for (var i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  function torus(r, tube, x, y, z, c, ry) {
    var g = new THREE.TorusGeometry(r, tube, 6, 14);
    g.rotateY(Math.PI / 2);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    var col = new THREE.Color(c);
    for (var i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  function buildBikeGeo() {
    // R68：重做成「国标踏板电驴」——低踏板 + 前围护板 + 长条坐垫 + 后尾箱/牌照 + 前后挡泥板。
    // 旧版是几根斜管拼的自行车，从背后看只剩一块青色方盒，用户一眼就看出不对。
    var body = 0xf4f7f3;       // 车壳米白
    var frame = 0x2f9e8f;      // 品牌青绿
    var dark = 0x181d22;       // 坐垫 / 轮胎
    var chrome = 0xc9d4d8;     // 铝件
    var glass = 0xdfeef2;      // 灯罩
    var gs = [];
    // ---- 车轮（前 +0.6 / 后 -0.62，半径 0.26）----
    gs.push(torus(0.255, 0.072, 0, 0.27, 0.60, dark));          // 前胎
    gs.push(torus(0.255, 0.072, 0, 0.27, -0.60, dark));         // 后胎
    gs.push(ccyl(0.17, 0.055, 0, 0.27, 0.60, chrome, 0, 0, Math.PI / 2, 12));  // 前轮毂
    gs.push(ccyl(0.17, 0.09, 0, 0.27, -0.60, chrome, 0, 0, Math.PI / 2, 12));  // 后轮毂（轮毂电机）
    gs.push(ccyl(0.045, 0.30, 0, 0.27, 0.60, chrome, 0, 0, Math.PI / 2, 6));   // 前轴
    gs.push(ccyl(0.045, 0.30, 0, 0.27, -0.60, chrome, 0, 0, Math.PI / 2, 6));  // 后轴
    // ---- 挡泥板（浅色弧形，用扁盒近似）----
    gs.push(cbox(0.20, 0.05, 0.44, 0, 0.56, 0.60, body, 0.06));
    gs.push(cbox(0.20, 0.05, 0.44, 0, 0.56, -0.60, body, -0.06));
    // ---- 踏板（低平脚踏板 + 防滑条）----
    gs.push(cbox(0.34, 0.07, 0.60, 0, 0.30, 0.02, frame));
    gs.push(cbox(0.28, 0.02, 0.10, 0, 0.345, 0.16, dark));
    gs.push(cbox(0.28, 0.02, 0.10, 0, 0.345, -0.10, dark));
    // ---- 前围护板 / 车头立柱 ----
    gs.push(cbox(0.32, 0.62, 0.11, 0, 0.60, 0.40, body, 0.14));   // 腿挡板
    gs.push(cbox(0.10, 0.34, 0.10, 0, 0.72, 0.45, chrome, 0.10)); // 转向立管
    gs.push(cbox(0.24, 0.10, 0.16, 0, 0.90, 0.44, body));         // 车头仪表台
    // ---- 车把 / 握把 / 后视镜 ----
    gs.push(cbox(0.56, 0.05, 0.05, 0, 0.96, 0.44, dark));
    gs.push(cbox(0.09, 0.06, 0.06, 0.25, 0.96, 0.44, dark));
    gs.push(cbox(0.09, 0.06, 0.06, -0.25, 0.96, 0.44, dark));
    gs.push(ccyl(0.014, 0.20, 0.24, 1.06, 0.42, chrome, 0, 0, 0.55, 5));
    gs.push(ccyl(0.014, 0.20, -0.24, 1.06, 0.42, chrome, 0, 0, -0.55, 5));
    gs.push(cbox(0.10, 0.07, 0.03, 0.28, 1.15, 0.42, dark, 0, -0.25));
    gs.push(cbox(0.10, 0.07, 0.03, -0.28, 1.15, 0.42, dark, 0, 0.25));
    // ---- 前灯 / 车头小筐 ----
    gs.push(cbox(0.17, 0.12, 0.09, 0, 0.83, 0.47, glass));
    gs.push(cbox(0.30, 0.22, 0.26, 0, 0.74, 0.62, 0x9fb8b4));     // 前筐
    gs.push(cbox(0.26, 0.03, 0.22, 0, 0.63, 0.62, chrome));
    // ---- 电池仓 / 座桶 / 长坐垫 ----
    gs.push(cbox(0.30, 0.24, 0.46, 0, 0.44, -0.28, frame));        // 座桶侧板
    gs.push(cbox(0.32, 0.10, 0.54, 0, 0.66, -0.26, dark));         // 坐垫
    gs.push(cbox(0.30, 0.05, 0.20, 0, 0.72, -0.50, dark, -0.16));  // 坐垫后翘
    // ---- 后尾箱 / 尾灯 / 牌照 ----
    gs.push(cbox(0.28, 0.16, 0.20, 0, 0.80, -0.56, frame));
    gs.push(cbox(0.16, 0.09, 0.05, 0, 0.62, -0.60, 0xd6342f));     // 尾灯
    gs.push(cbox(0.18, 0.11, 0.02, 0, 0.50, -0.63, 0xf1f4ef));     // 牌照
    // ---- 侧撑 + 后视镜杆固定 ----
    gs.push(ccyl(0.022, 0.36, 0.17, 0.16, -0.16, chrome, 0.35, 0, 0.45, 5));
    return U.mergeGeoms(gs);
  }

  function kioskTexture() {
    return U.tex(U.canvas(256, 320, function (c) {
      var g = c.createLinearGradient(0, 0, 0, 320);
      g.addColorStop(0, '#0f5f6e'); g.addColorStop(1, '#0a3a46');
      c.fillStyle = g; c.fillRect(0, 0, 256, 320);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 308);
      c.fillStyle = '#eafcff'; c.textAlign = 'center';
      c.font = 'bold 48px "Microsoft YaHei", sans-serif'; c.fillText('小方电驴', 128, 76);
      c.font = 'bold 24px "Microsoft YaHei", sans-serif'; c.fillStyle = '#9fe8ef'; c.fillText('扫码租车 · 自助归还', 128, 118);
      // 二维码示意
      c.fillStyle = '#ffffff'; c.fillRect(60, 142, 136, 136);
      c.fillStyle = '#123'; var rnd = 7717;
      for (var y = 0; y < 13; y++) for (var x = 0; x < 13; x++) {
        rnd = (rnd * 1103515245 + 12345) & 0x7fffffff;
        if ((rnd >> 7) % 3 === 0 || (x < 3 && y < 3) || (x > 9 && y < 3) || (x < 3 && y > 9)) c.fillRect(64 + x * 10, 146 + y * 10, 9, 9);
      }
    }));
  }

  // ---------- 租车点生成 ----------
  function addStation(x, z, region) {
    if (R.stations.length >= 80) return;
    var R2 = R.stations;
    for (var i = 0; i < R2.length; i++) {
      var dx = R2[i].x - x, dz = R2[i].z - z;
      if (dx * dx + dz * dz < 30 * 30) return; // 同点不重复
    }
    R2.push({ x: x, z: z, region: region || '方岛', ground: null });
  }
  function generateStations() {
    var roads = (XF.data && XF.data.roads) || [];
    var main = roads.filter(function (r) { return !r.kangdao && !r.sky; });
    var all = main.length ? main : roads;
    for (var ri = 0; ri < all.length; ri++) {
      var r = all[ri], isEW = r.dir === 'ew';
      var len = r.to - r.from;
      if (len < 24) continue;
      var step = 62;
      var n = Math.floor(len / step);
      for (var k = 0; k < n; k++) {
        var t = r.from + step * (k + 1.15);
        if (t > r.to - 4) continue;
        if (R.stations.length >= 62) break;
        var side = (k % 2 === 0) ? 1 : -1;
        var off = r.hw + 3.55;
        var x = isEW ? t : r.pos + side * off;
        var z = isEW ? r.pos + side * off : t;
        // 离路口太近不设点（避免挡住斑马线）
        var near = false;
        for (var j = 0; j < roads.length; j++) {
          var q = roads[j]; if (q === r) continue;
          if (q.dir === r.dir) continue;
          if (Math.abs(x - q.pos) < 9 || Math.abs(z - q.pos) < 9) { near = true; break; }
        }
        if (near) continue;
        addStation(x, z, '方岛');
      }
      if (R.stations.length >= 62) break;
    }
    // 康岛度假区（世界坐标 -8600/2600 附近）
    [[-8600, 2600], [-8568, 2618], [-8640, 2585], [-8590, 2665], [-8556, 2726]].forEach(function (p) { addStation(p[0], p[1], '康岛'); });
    // 天空王国（高空平台，坐标由 skycity 提供）
    try {
      var SK = XF.world.skycity;
      if (SK && isFinite(SK.x)) {
        addStation(SK.x - 44, SK.z + 46, '天空王国');
        addStation(SK.x + 44, SK.z + 46, '天空王国');
      }
    } catch (e) { }
    // 兜底：数量不足 70 时沿主干道补
    var extra = 0;
    while (R.stations.length < 70 && extra < 40) {
      var rr = all[extra % all.length]; if (!rr) break;
      var tt = rr.from + (rr.to - rr.from) * (0.2 + 0.6 * Math.random());
      var isEW2 = rr.dir === 'ew';
      addStation(isEW2 ? tt : rr.pos + 7.6, isEW2 ? rr.pos + 7.6 : tt, '方岛');
      extra++;
    }
  }

  function build(scene) {
    if (R.built || !scene) return;
    R.built = true;
    generateStations();
    if (!R.stations.length) return;
    var root = new THREE.Group(); root.name = 'rental'; scene.add(root);
    R.bikeGeo = buildBikeGeo();
    R.bikeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
    // 停放车：一个 InstancedMesh
    var inst = new THREE.InstancedMesh(R.bikeGeo, R.bikeMat, MAX);
    inst.name = 'rental_bikes'; inst.castShadow = false; inst.receiveShadow = false;
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(inst);
    R.bikes = inst;
    var dummy = new THREE.Object3D();
    var slot = 0, nB = 0;
    var boardTex = kioskTexture();
    var boardMat = new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false });
    var postMat = new THREE.MeshStandardMaterial({ color: 0x44525a, roughness: 0.5, metalness: 0.5 });
    R.stations.forEach(function (s, si) {
      // 站位地面高度（人行道/沙滩/康岛平台各自取实际支撑面）
      var gy = 0.16;
      try {
        var SKY = XF.world.skycity;
        if (SKY && SKY.contains && SKY.contains(s.x, s.z) && SKY.floorAt) gy = SKY.floorAt(s.x, s.z) + 0.1;
        else if (XF.world.kangdao && XF.world.kangdao.contains && XF.world.kangdao.contains(s.x, s.z) && XF.world.kangdao.floorAt) gy = XF.world.kangdao.floorAt(s.x, s.z);
        else {
          var ph = XF.world.padAt ? XF.world.padAt(s.x, s.z, 12, 12) : null;
          if (ph !== null && ph !== undefined) gy = ph;
        }
      } catch (eY) { }
      s.ground = gy;
      // 3 辆一排
      s.base = slot;
      s.bikes = [];
      for (var b = 0; b < 3; b++) {
        var bx = s.x + (b - 1) * 0.62, bz = s.z + (b - 1) * 0.06;
        dummy.position.set(bx, gy, bz);
        dummy.rotation.set(0, 1.35 + (b - 1) * 0.06, 0);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        inst.setMatrixAt(slot, dummy.matrix);
        s.bikes.push({ idx: slot, x: bx, z: bz, gy: gy, hidden: false, base: dummy.matrix.clone() });
        slot++;
      }
      nB = slot;
      // 立牌（每个点两面，远景也能认出来）
      var g = new THREE.Group(); g.position.set(s.x + 0.9, gy, s.z + 0.55); g.rotation.y = -0.5; root.add(g);
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6), postMat);
      post.position.y = 1.0; g.add(post);
      var bd = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.9), boardMat);
      bd.position.set(0, 1.55, 0.03); g.add(bd);
      var bk = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.9), boardMat);
      bk.position.set(0, 1.55, -0.03); bk.rotation.y = Math.PI; g.add(bk);
      XF.world.addBox(s.x + 0.9, s.z + 0.55, 0.16, 0.16, gy, gy + 1.9, 'rental_post');
      // 交互点
      if (XF.game && XF.game.registerInteractable) {
        var st = R.stations[si];
        st.it = XF.game.registerInteractable({
          id: 'rental_' + si, x: st.x, z: st.z, r: 3.6,
          label: '小方电驴 · 租车 / 还车 (E)',
          action: function () { toggle(st); }
        });
      }
    });
    inst.count = nB;
    inst.instanceMatrix.needsUpdate = true;
    // 地图 POI：每个区域挑一个代表站点（避免 70 个点把地图挤爆）
    try {
      if (XF.data && XF.data.pois) {
        var picked = {};
        R.stations.forEach(function (s) {
          var key = s.region;
          if (picked[key]) return;
          picked[key] = 1;
          XF.data.pois.push({
            id: 'rental_' + key, name: '小方电驴 · ' + key + '租还点', sub: '共享电驴 · 3km 内任意还车',
            area: key, x: s.x, z: s.z, r: 24, kind: 'shop',
            desc: '扫码租一辆小方电驴，速度约是跑步的 3 倍；全城 70+ 个租还点，骑到哪还到哪。'
          });
        });
      }
    } catch (eP) { }
    // 站牌下的地面标线（共享材质，静待合批）
    var lineMat = new THREE.MeshBasicMaterial({ color: 0x2f9e8f, transparent: true, opacity: 0.5 });
    R.stations.forEach(function (s) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.8), lineMat);
      m.rotation.x = -Math.PI / 2; m.position.set(s.x, (s.ground || 0.16) + 0.02, s.z);
      root.add(m);
    });
  }

  function hideBike(s, on) {
    if (!R.bikes) return;
    var dummy = new THREE.Object3D();
    for (var i = 0; i < s.bikes.length; i++) {
      var b = s.bikes[i];
      if (b.hidden === on) continue;
      // 只藏/显一辆
      if (on) {
        b.hidden = true;
        dummy.position.set(b.x, -5, b.z); dummy.scale.set(0.001, 0.001, 0.001); dummy.updateMatrix();
        R.bikes.setMatrixAt(b.idx, dummy.matrix);
      } else {
        b.hidden = false;
        dummy.position.set(b.x, b.gy || 0.16, b.z); dummy.rotation.set(0, 1.35, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        R.bikes.setMatrixAt(b.idx, dummy.matrix);
      }
      R.bikes.instanceMatrix.needsUpdate = true;
      return b;
    }
    return null;
  }

  function nearestStation(maxD) {
    var P = XF.player, best = null, bd = maxD * maxD;
    for (var i = 0; i < R.stations.length; i++) {
      var s = R.stations[i], dx = s.x - P.x, dz = s.z - P.z, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  function toggle(s) {
    var P = XF.player;
    if (P.swim) { tip('水里没法骑电驴，先上岸吧'); return; }
    if (R.riding) {
      // 归还
      var st = nearestStation(6.5);
      if (!st) { tip('还车请回到任意「小方电驴」租还点（地图上青色圆点）'); return; }
      var slot = hideBike(st, false);
      var rd = R.riding;
      if (rd.mesh && rd.mesh.parent) rd.mesh.parent.remove(rd.mesh);
      R.riding = null;
      P.bike = null;
      if (P.actor && P.actor.setPose) P.actor.setPose('idle');
      if (P.actor) { P.actor.rideLean = 0; P.actor.ridePitch = 0; }
      R.lean = 0; R._pyaw = undefined;
      var km = R.km;
      tip('已还车 · 本次骑行 ' + km.toFixed(2) + ' km');
      if (XF.game && XF.game.addMoney) XF.game.addMoney(-Math.max(1, Math.round(km * 0.5)), '共享电驴');
      R.km = 0;
      return;
    }
    // 借车
    var st2 = nearestStation(4.2);
    if (!st2) { tip('走近「小方电驴」站牌（3 米内）再按 E'); return; }
    var b = hideBike(st2, true);
    if (!b) { tip('这个点的车都被骑走了，换个站点试试'); return; }
    var mesh = new THREE.Mesh(R.bikeGeo, R.bikeMat);
    mesh.castShadow = false;
    var holder = new THREE.Group();
    holder.position.y = -0.02;
    holder.add(mesh);
    if (P.actor && P.actor.group) P.actor.group.add(holder);
    else if (XF.engine.scene) XF.engine.scene.add(holder);
    R.riding = { from: st2, mesh: holder };
    P.bike = R.riding;
    R.km = 0; R.lean = 0; R._pyaw = undefined;
    if (P.actor && P.actor.setPose) P.actor.setPose('ride');
    tip('扫码成功 · 小方电驴已解锁。<b>Shift</b> 全速（约 25m/s），<b>空格</b> 翘头耍帅，到任意租还点按 <b>E</b> 还车');
  }

  var TIP = null;
  function tip(msg) {
    if (XF.ui && XF.ui.hud && XF.ui.hud.toast) { XF.ui.hud.toast(msg, true); return; }
    if (!TIP) {
      TIP = document.createElement('div');
      TIP.style.cssText = 'position:fixed;left:50%;bottom:22%;transform:translateX(-50%);background:rgba(10,24,32,.92);color:#eafcff;padding:10px 16px;border-radius:10px;font:14px/1.5 "Microsoft YaHei",sans-serif;z-index:9999;max-width:70vw';
      document.body.appendChild(TIP);
    }
    TIP.textContent = String(msg).replace(/<[^>]+>/g, '');
    TIP.style.display = 'block';
    clearTimeout(TIP._t);
    TIP._t = setTimeout(function () { TIP.style.display = 'none'; }, 3200);
  }

  function hud() {
    if (R.hud) return R.hud;
    var d = document.createElement('div');
    d.id = 'ebikeHud';
    // R69：HUD 统一浅色玻璃（原来这块是深青底，和其余浅色 UI 打架）
    d.style.cssText = 'position:fixed;right:18px;bottom:84px;display:none;background:linear-gradient(160deg,rgba(250,253,255,.94),rgba(238,248,251,.95));border:1px solid rgba(47,196,201,.45);border-radius:14px;padding:10px 14px;color:#23404e;font-family:"Microsoft YaHei",sans-serif;z-index:9000;min-width:132px;box-shadow:0 6px 20px rgba(46,84,104,.18)';
    d.innerHTML = '<div style="font-size:11px;letter-spacing:1px;color:#14798c">小方电驴</div>' +
      '<div style="display:flex;align-items:baseline;gap:6px;margin-top:2px"><span id="ebSpeed" style="font-size:30px;font-weight:700;line-height:1;color:#23404e">0</span><span style="font-size:12px;color:#6b8394">km/h</span></div>' +
      '<div style="font-size:12px;color:#6b8394;margin-top:4px">里程 <b id="ebKm">0.00</b> km</div>';
    document.body.appendChild(d);
    R.hud = d;
    return d;
  }

  R.update = function (dt) {
    var E = XF.engine, P = XF.player;
    if (!E || !E.scene || !P) return;
    if (!R.built) build(E.scene);
    if (R.riding) {
      // 骑进水里自动还车
      if (P.swim) {
        var st = nearestStation(8);
        if (st) { hideBike(st, false); }
        if (R.riding.mesh && R.riding.mesh.parent) R.riding.mesh.parent.remove(R.riding.mesh);
        R.riding = null; P.bike = null;
        if (P.actor && P.actor.setPose) P.actor.setPose('idle');
        if (P.actor) { P.actor.rideLean = 0; P.actor.ridePitch = 0; }
        R.lean = 0; R._pyaw = undefined;
        tip('扑通！电驴不能下水，已自动锁车');
      } else {
        var d2 = (P.vx * P.vx + P.vz * P.vz);
        R.km += Math.sqrt(d2) * dt / 1000;
        var h = hud(); h.style.display = 'block';
        var kmh = Math.sqrt(d2) * 3.6;
        h.querySelector('#ebSpeed').textContent = kmh.toFixed(0);
        h.querySelector('#ebKm').textContent = R.km.toFixed(2);
        // R69：压弯——按转向角速度 × 车速给出明显侧倾（±0.45 rad ≈ 26°），车身与骑手一起倾
        // R72：NaN 防护——一旦 dt / 速度为非有限值，lean 会变 NaN 并污染整棵车身矩阵导致电驴凭空消失
        var sp3 = Math.sqrt(d2);
        var yawNow = Math.atan2(P.vx, P.vz);
        if (!isFinite(yawNow)) yawNow = isFinite(P.vehYaw) ? P.vehYaw : 0;
        if (R._pyaw === undefined || !isFinite(R._pyaw)) R._pyaw = yawNow;
        var dyaw = yawNow - R._pyaw;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        R._pyaw = yawNow;
        var wTurn = (dt > 0.0001 && isFinite(dyaw)) ? dyaw / dt : 0;
        var tgtLean = Math.max(-0.45, Math.min(0.45, -wTurn * sp3 * 0.12)) * (sp3 > 1 ? 1 : sp3);
        if (!isFinite(tgtLean)) tgtLean = 0;
        R.lean = (isFinite(R.lean) ? R.lean : 0) + (tgtLean - (isFinite(R.lean) ? R.lean : 0)) * Math.min(1, dt * 9);
        if (!isFinite(R.lean)) R.lean = 0;
        if (P.actor) { P.actor.rideLean = R.lean; P.actor.ridePitch = P.bikePitch || 0; }
        if (R.riding.mesh) {
          R.riding.mesh.rotation.z = R.lean;
          // R70：空格翘头——前轮抬起（近似绕后轮轴心转），松开弹性落地；保留怠速微颤
          var wp = P.bikePitch || 0;
          R.riding.mesh.rotation.x = -wp + Math.sin(performance.now() * 0.004) * 0.008;
          R.riding.mesh.position.y = -0.02 + Math.sin(wp) * 0.60;
        }
        if (XF.ui && XF.ui.hud && XF.ui.hud.setRide) { try { XF.ui.hud.setRide(kmh, R.km); } catch (e) { } }
      }
    }
    if (!R.riding && R.hud) R.hud.style.display = 'none';
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { R.update(dt); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { R.update(dt); }); }, 0);
})();
