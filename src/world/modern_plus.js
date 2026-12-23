/* 小方趣生活 · R66 现代立面升级
 * 给方岛“非居民楼”统一补现代化建筑语汇：竖向遮阳鳍、发光冠框、悬浮入口雨棚、
 * 基座石材带、屋顶设备与天线。全部按材质合并成极少的 draw call，不改动原有真实楼宇系统。
 * 地标建筑（POI landmark / 商场 / 车站附近）自动跳过，避免和手工精修体量打架。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var MP = XF.world.modern = XF.world.modern || { built: false };

  function build() {
    var E = XF.engine, C = XF.world.city;
    if (!E || !E.scene || !C || !C.blds || !C.blds.length) return false;

    var root = new THREE.Group(); root.name = 'modern_plus'; E.scene.add(root);

    var MAT = {
      finWarm: new THREE.MeshStandardMaterial({ color: 0xcbb27c, metalness: 0.62, roughness: 0.34 }),
      finCool: new THREE.MeshStandardMaterial({ color: 0xb9c6d2, metalness: 0.6, roughness: 0.3 }),
      white: new THREE.MeshStandardMaterial({ color: 0xeceae2, roughness: 0.62, metalness: 0.06 }),
      stone: new THREE.MeshStandardMaterial({ color: 0x5e666e, roughness: 0.78 }),
      glass: XF.world.glass ? XF.world.glass.mat('pane') : new THREE.MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.35 }),
      glow: new THREE.MeshBasicMaterial({ color: 0xffd9a2 })
    };

    // 地标/商场/车站附近不叠装饰
    var skip = [];
    try {
      (XF.data.pois || []).forEach(function (p) {
        if (!p) return;
        if (p.kind === 'landmark' || p.kind === 'mall' || p.kind === 'station' || p.kind === 'park') {
          skip.push({ x: p.x, z: p.z, r: Math.max(26, (p.r || 32) + 12) });
        }
      });
    } catch (e0) { }
    function nearSkip(x, z, rad) {
      for (var i = 0; i < skip.length; i++) {
        var s = skip[i], dx = x - s.x, dz = z - s.z;
        if (dx * dx + dz * dz < (s.r + rad) * (s.r + rad)) return true;
      }
      return false;
    }

    var geos = { fin: [], fin2: [], white: [], stone: [], glass: [], glow: [] };
    function put(key, w, h, d, x, y, z) {
      if (w <= 0 || h <= 0 || d <= 0) return;
      var g = new THREE.BoxGeometry(w, h, d);
      g.translate(x, y + h / 2, z);
      geos[key].push(g);
    }

    var list = C.blds.filter(function (r) {
      if (!r || r.custom) return false;
      var st = r.style;
      if (st === 'residential' || st === 'old' || st === 'blank') return false;
      if (r.h < 14 || r.w < 11 || r.d < 9) return false;
      return !nearSkip(r.x, r.z, Math.max(r.w, r.d) * 0.5);
    }).sort(function (a, b) { return b.h - a.h; }).slice(0, 260);

    list.forEach(function (r, idx) {
      var x = r.x, z = r.z, w = r.w, d = r.d, h = r.h;
      var base = 0.16;
      try { if (C.groundHeight) base = C.groundHeight(x, z) - 0.36; } catch (e1) { }
      if (!isFinite(base) || base < -2) base = 0.16;
      var warm = (idx % 3) !== 1;
      var finKey = warm ? 'fin' : 'fin2';
      // 基座深色石材带（把楼“压”在地上）
      put('stone', w + 0.6, 0.9, 0.28, x, base, z + d / 2 + 0.13);
      put('stone', w + 0.6, 0.9, 0.28, x, base, z - d / 2 - 0.13);
      put('stone', 0.28, 0.9, d + 0.6, x + w / 2 + 0.13, base, z);
      put('stone', 0.28, 0.9, d + 0.6, x - w / 2 - 0.13, base, z);
      // 屋顶冠框 + 发光带
      // 屋顶冠框 + 发光带（抬到原屋面之上，顺便盖住老式蓝色瓦面）
      var cy = h + 0.75;
      put('white', w + 1.3, 0.42, 0.38, x, cy, z + d / 2 + 0.2);
      put('white', w + 1.3, 0.42, 0.38, x, cy, z - d / 2 - 0.2);
      put('white', 0.38, 0.42, d + 1.3, x + w / 2 + 0.2, cy, z);
      put('white', 0.38, 0.42, d + 1.3, x - w / 2 - 0.2, cy, z);
      put('glow', w + 0.2, 0.1, 0.14, x, h + 1.2, z + d / 2 + 0.3);
      put('glow', w + 0.2, 0.1, 0.14, x, h + 1.2, z - d / 2 - 0.3);
      put('glow', 0.14, 0.1, d + 0.2, x + w / 2 + 0.3, h + 1.2, z);
      put('glow', 0.14, 0.1, d + 0.2, x - w / 2 - 0.3, h + 1.2, z);

      // 南/北立面竖向鳍
      var n = Math.max(3, Math.min(10, Math.round(w / 6.4)));
      var finH = Math.max(3, h - base - 5.2);
      for (var i = 0; i < n; i++) {
        var fx = x - w / 2 + 2.2 + i * ((w - 4.4) / Math.max(1, n - 1));
        put(finKey, 0.2, finH, 0.4, fx, base + 4.6, z + d / 2 + 0.2);
        put(finKey, 0.2, finH, 0.4, fx, base + 4.6, z - d / 2 - 0.2);
      }
      // 两端竖向金属收边
      put(finKey, 0.55, h - base - 0.8, 0.55, x - w / 2 - 0.1, base + 0.4, z + d / 2 - 0.6);
      put(finKey, 0.55, h - base - 0.8, 0.55, x + w / 2 + 0.1, base + 0.4, z + d / 2 - 0.6);

      // 入口悬浮雨棚（按门朝向）
      var side = r.doorSide || 'S';
      var cw = Math.min(9.2, Math.max(6.2, w * 0.42));
      if (side === 'S' || side === 'N') {
        var cz = z + (side === 'S' ? d / 2 + 1.55 : -d / 2 - 1.55);
        put('white', cw, 0.26, 3.1, x, base + 4.45, cz);
        put('glow', cw - 0.5, 0.08, 2.4, x, base + 4.4, cz);
        put(finKey, 0.24, 0.9, 0.24, x - cw / 2 + 0.4, base + 3.7, cz);
        put(finKey, 0.24, 0.9, 0.24, x + cw / 2 - 0.4, base + 3.7, cz);
      } else {
        var cx = x + (side === 'E' ? w / 2 + 1.55 : -w / 2 - 1.55);
        put('white', 3.1, 0.26, cw, cx, base + 4.45, z);
        put('glow', 2.4, 0.08, cw - 0.5, cx, base + 4.4, z);
        put(finKey, 0.24, 0.9, 0.24, cx, base + 3.7, z - cw / 2 + 0.4);
        put(finKey, 0.24, 0.9, 0.24, cx, base + 3.7, z + cw / 2 - 0.4);
      }

      // 屋顶设备房 + 天线（错开中心，形成真实天际线）
      var rr = (r.seed || idx) % 7;
      put('white', 3.4 + rr * 0.3, 1.6, 2.6, x - w * 0.22, h + 0.75, z - d * 0.18);
      put('white', 2.4, 1.2, 3.0, x + w * 0.24, h + 0.75, z + d * 0.14);
      put('stone', 0.16, 3.2 + rr * 0.4, 0.16, x + w * 0.32, h + 0.75, z - d * 0.3);

      // 高层：外挂一层通高隐框玻璃幕墙（保留内部真实窗，但整体变成现代玻璃塔）
      if (h >= 26) {
        put('glass', w + 0.55, h - 10, d + 0.55, x, base + 8, z);
        for (var mf = 12; mf < h - 4; mf += 4.2) put('white', w + 0.62, 0.12, d + 0.62, x, base + mf, z);
      }
      // 浅灰屋面盖板：抬高到原蓝色瓦面之上，从空中看是现代平屋面
      put('white', w + 1.7, 0.18, d + 1.7, x, h + 0.55, z);
    });

    function commit(key, mat, shadow) {
      if (!geos[key].length) return;
      var merged = null;
      try { merged = XF.util.mergeGeoms(geos[key]); } catch (e) { merged = null; }
      if (!merged) return;
      var m = new THREE.Mesh(merged, mat);
      m.castShadow = !!shadow; m.receiveShadow = false;
      m.matrixAutoUpdate = false; m.updateMatrix();
      root.add(m);
    }
    commit('fin', MAT.finWarm, true);
    commit('fin2', MAT.finCool, true);
    commit('white', MAT.white, false);
    commit('stone', MAT.stone, false);
    commit('glass', MAT.glass, false);
    commit('glow', MAT.glow, false);

    MP.count = list.length;
    return true;
  }

  MP.update = function () {
    if (MP.built) return;
    try { if (build()) MP.built = true; } catch (e) { console.error('[modern] build', e); MP.built = true; }
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function () { MP.update(); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function () { MP.update(); }); }, 0);
})();
