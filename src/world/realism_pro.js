/* 小方趣生活 · 写实增强 D 层：近景地面微细节 + 逆光空气浮尘（R93）
 *  - 地面碎屑：1 个 InstancedMesh 在玩家周围 ±26m 贴地散布落叶 / 细石 / 草屑，
 *    随季节换色、随湿度压暗，玩家跨过 8m 网格才重建一次（含地形高度与建筑碰撞过滤）。
 *  - 逆光浮尘：1 组 Points 跟随相机缓慢漂浮，只在白天有阳光（尤其丁达尔光柱）时显现，
 *    让空气有厚度、光束里能看到悬浮微粒；阴雨 / 夜晚自动隐藏。
 *  与 seasons.js 的空中飘瓣/落叶互补：这是"贴地不飞"的静态微细节，不重复。
 *  全部受 E.settings.realism 与 realismDetail 开关控制，低画质 / 极简档零开销。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var RP = { debris: null, motes: null, maxDebris: 0, ready: false, _gx: 1e9, _gz: 1e9 };
  XF.realismPro = RP;

  function debrisTexture() {
    var S = 64, cv = document.createElement('canvas'); cv.width = cv.height = S;
    var c = cv.getContext('2d');
    c.clearRect(0, 0, S, S);
    // 不规则小叶片轮廓（带一点叶脉明暗），alphaTest 裁出自然碎边
    c.fillStyle = 'rgba(255,255,255,0.96)';
    c.beginPath();
    c.moveTo(32, 7);
    c.bezierCurveTo(51, 13, 57, 34, 43, 51);
    c.bezierCurveTo(34, 59, 19, 56, 13, 42);
    c.bezierCurveTo(7, 28, 16, 12, 32, 7);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(120,110,90,0.35)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(32, 10); c.lineTo(31, 53); c.stroke();
    c.beginPath(); c.moveTo(31, 26); c.lineTo(43, 22); c.moveTo(30, 38); c.lineTo(19, 34); c.stroke();
    var t = new THREE.CanvasTexture(cv);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }
  function moteTexture() {
    var S = 32, cv = document.createElement('canvas'); cv.width = cv.height = S;
    var c = cv.getContext('2d');
    var g = c.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(255,252,235,0.48)');
    g.addColorStop(1, 'rgba(255,250,225,0)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    var t = new THREE.CanvasTexture(cv);
    t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  }

  function seasonPalette() {
    var sk = (XF.clock && XF.clock.season && XF.clock.season()) || 'summer';
    if (sk === 'autumn') return [[0.72, 0.44, 0.18], [0.85, 0.60, 0.22], [0.55, 0.36, 0.17], [0.48, 0.46, 0.40]];
    if (sk === 'spring') return [[0.42, 0.58, 0.28], [0.80, 0.68, 0.62], [0.55, 0.62, 0.34], [0.50, 0.48, 0.44]];
    if (sk === 'winter') return [[0.62, 0.60, 0.55], [0.52, 0.50, 0.46], [0.72, 0.70, 0.66], [0.44, 0.45, 0.42]];
    return [[0.46, 0.56, 0.28], [0.60, 0.54, 0.34], [0.48, 0.47, 0.42], [0.36, 0.46, 0.26]];
  }

  RP.init = function () {
    if (RP.ready) return;
    var E = XF.engine;
    if (!E || !E.scene) return;
    RP.ready = true;
    var dTex = debrisTexture(), mTex = moteTexture();

    var geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.MeshLambertMaterial({ map: dTex, transparent: false, alphaTest: 0.42, side: THREE.DoubleSide });
    var MAX = 900;
    var debris = new THREE.InstancedMesh(geo, mat, MAX);
    debris.name = 'rl_pro_debris';
    debris.frustumCulled = false;
    debris.castShadow = false;
    debris.receiveShadow = true;
    debris.count = 0;
    E.scene.add(debris);
    RP.debris = debris; RP._debrisMat = mat;

    var N = 420, arr = new Float32Array(N * 3), seed = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 40;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 16;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 40;
      seed[i * 3] = 0.25 + Math.random() * 0.85;
      seed[i * 3 + 1] = Math.random() * 6.283;
      seed[i * 3 + 2] = 0.6 + Math.random() * 0.9;
    }
    var mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    var mm = new THREE.PointsMaterial({
      color: 0xfff1d6, map: mTex, size: 0.20, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    });
    var motes = new THREE.Points(mg, mm);
    motes.name = 'rl_pro_motes';
    motes.frustumCulled = false;
    motes.visible = false;
    E.scene.add(motes);
    RP.motes = motes; RP._motesMat = mm; RP._motePos = arr; RP._moteSeed = seed; RP._moteN = N;

    RP.applyQuality(E.quality || 'high');
  };

  RP.applyQuality = function (q) {
    RP.maxDebris = q === 'ultra' ? 900 : (q === 'high' ? 620 : (q === 'medium' ? 280 : 0));
    RP._gx = 1e9;
    if (RP.debris) RP.debris.count = 0;
  };

  var _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _e4 = new THREE.Euler();
  var _pos = new THREE.Vector3(), _scl = new THREE.Vector3(), _col = new THREE.Color();
  function rebuildDebris(px, pz) {
    var RP2 = RP, E = XF.engine, T = XF.world && XF.world.terrain, P = XF.player;
    if (!T || !T.heightAt || !RP2.debris) return;
    var N = Math.min(RP2.maxDebris, RP2.debris.instanceMatrix.count);
    if (N <= 0) { RP2.debris.count = 0; return; }
    var pal = seasonPalette(), wet = (XF.clock && XF.clock.wet) || 0;
    var wetK = 1 - wet * 0.34;
    var R = 26, k = 0, tries = 0, maxTries = N * 3;
    var sea = T.SEA_Y === undefined ? -1.05 : T.SEA_Y;
    while (k < N && tries < maxTries) {
      tries++;
      var a = Math.random() * 6.2831853, rad = Math.sqrt(Math.random()) * R;
      var x = px + Math.cos(a) * rad, z = pz + Math.sin(a) * rad;
      var h = T.heightAt(x, z);
      if (!isFinite(h) || h < sea + 0.35 || h > 90) continue;
      // 坡度太陡（崖壁）不贴；建筑内部不长
      if (Math.abs(T.heightAt(x + 0.8, z) - h) > 0.45 || Math.abs(T.heightAt(x, z + 0.8) - h) > 0.45) continue;
      if (P && P.solidAt && P.solidAt(x, h + 0.45, z, 0)) continue;
      var sz = 0.10 + Math.random() * 0.19;
      _pos.set(x, h + 0.032, z);
      _e4.set(0, Math.random() * 6.2831853, 0);
      _q4.setFromEuler(_e4);
      _scl.set(sz, 1, sz * (0.72 + Math.random() * 0.56));
      _m4.compose(_pos, _q4, _scl);
      RP2.debris.setMatrixAt(k, _m4);
      var pc = pal[(Math.random() * pal.length) | 0];
      var v = (0.78 + Math.random() * 0.42) * wetK;
      _col.setRGB(pc[0] * v, pc[1] * v, pc[2] * v);
      RP2.debris.setColorAt(k, _col);
      k++;
    }
    RP2.debris.count = k;
    RP2.debris.instanceMatrix.needsUpdate = true;
    if (RP2.debris.instanceColor) RP2.debris.instanceColor.needsUpdate = true;
  }

  RP.update = function (dt, elapsed) {
    var E = XF.engine, P = XF.player;
    if (!RP.ready || !E) return;
    var st = E.settings || {}, rk = st.realism || 0;
    var on = rk > 0 && st.realismDetail !== false && RP.maxDebris > 0 &&
      (E.activeScene === E.scene) && !(XF.game && XF.game.mode === 'opening');
    if (!on) {
      if (RP.debris) RP.debris.visible = false;
      if (RP.motes) RP.motes.visible = false;
      return;
    }
    var px = P ? P.x : 0, pz = P ? P.z : 0;
    var gx = Math.round(px / 8), gz = Math.round(pz / 8);
    if (gx !== RP._gx || gz !== RP._gz) {
      RP._gx = gx; RP._gz = gz;
      try { rebuildDebris(px, pz); } catch (eD) { }
    }
    if (RP.debris) RP.debris.visible = RP.debris.count > 0;

    // 逆光浮尘：只在阳光可见、非雨天出现；黄昏染暖金色，与丁达尔光柱呼应
    var sk = XF.sky && XF.sky.state, day = sk && sk.day !== undefined ? sk.day : 1;
    var dusk = sk && sk.dusk !== undefined ? sk.dusk : 0;
    var wet = (XF.clock && XF.clock.wet) || 0;
    var sunVis = E._sun ? E._sun.vis : 0;
    var vis = (st.realismAtmos === false ? 0 : 1) * Math.max(0, day) * (1 - wet * 0.9) * (0.25 + 0.75 * sunVis) * (rk >= 2 ? 1 : 0.6);
    if (RP.motes) {
      RP.motes.visible = vis > 0.05;
      if (RP.motes.visible) {
        RP.motes.position.copy(E.camera.position);
        RP._motesMat.opacity = Math.min(0.42, vis * 0.36);
        RP._motesMat.color.setRGB(1.0, 0.95 - dusk * 0.10, 0.85 - dusk * 0.22);
        RP._motesMat.size = 0.16 + dusk * 0.05;
        var arr = RP._motePos, sd = RP._moteSeed, t = elapsed || 0;
        for (var i = 0; i < RP._moteN; i++) {
          var j = i * 3;
          arr[j] += Math.sin(t * 0.22 * sd[j] + sd[j + 1]) * dt * 0.24;
          arr[j + 1] += dt * 0.16 * sd[j + 2];
          arr[j + 2] += Math.cos(t * 0.19 * sd[j] + sd[j + 1]) * dt * 0.20;
          if (arr[j + 1] > 9) arr[j + 1] = -9;
          if (arr[j] > 20) arr[j] = -20; else if (arr[j] < -20) arr[j] = 20;
          if (arr[j + 2] > 20) arr[j + 2] = -20; else if (arr[j + 2] < -20) arr[j + 2] = 20;
        }
        RP.motes.geometry.attributes.position.needsUpdate = true;
      }
    }
  };

  // 懒初始化：世界建好（terrain / sky / player 就绪）后首帧自动创建，无需改 boot.js
  var _E0 = XF.engine;
  if (_E0 && _E0.register) {
    _E0.register(function (dt, elapsed) {
      if (!RP.ready) { try { RP.init(); } catch (eI) { return; } }
      RP.update(dt, elapsed);
    });
  }
})();
