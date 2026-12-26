/* 小方趣生活 · R42 CC0 写实 PBR 材质包
 * 把 ambientCG CC0 贴图（Asphalt033 / PavingStones153 / Grass001 / Ground048 / Rock064 / WoodFloor051 / Plaster001）
 * 接到路面、人行道、路缘、草带、泥土、屋顶、室内木地板与墙面。
 * 贴图内嵌在 pbr_tex_data.js（512px JPEG data URI），file:// 双击与手机端都能离线加载，不走 CORS。
 * 标记约定：
 *   mat.userData.pbrRole / pbrTint / pbrRepeat  → 材质级指定
 *   tex.userData.pbrRole / pbrRepeat / pbrTint  → 贴图级指定（由 pbr_pack 替换该材质的 map 并补齐 normal/rough）
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var P = XF.pbr = { ready: false, pending: 0, applied: 0, sets: {}, tex: {}, _queue: [] };

  var SET_INFO = {
    asphalt:  { s: 1.0, normal: 1.15, tint: 0xa8a8ac, rough: 1.0 },
    paving:   { s: 1.0, normal: 1.1,  tint: 0xece8df, rough: 1.0 },
    grass:    { s: 1.0, normal: 1.0,  tint: 0xd8e8c8, rough: 1.0 },
    dirt:     { s: 1.0, normal: 1.15, tint: 0xd0c0a8, rough: 1.0 },
    rock:     { s: 1.0, normal: 1.2,  tint: 0xe6e2da, rough: 1.0 },
    woodfloor:{ s: 1.0, normal: 0.9,  tint: 0xffffff, rough: 1.0 },
    plaster:  { s: 1.0, normal: 0.75, tint: 0xf0ede6, rough: 1.0 }
  };

  function loadImage(src) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error('pbr image failed')); };
      im.src = src;
    });
  }

  // R63：PavingStones153 原图是长着青苔的暗黄绿碎石，平均色只有 (126,113,73)；
  // 以前再叠加 [620,620] 级 repeat 后直接退化成一片纯“橄榄泥地”，整城人行道和广场看起来像没铺装。
  // 这里在加载阶段把它提亮、去绿苔，调成干净的浅暖灰铺地石；纹理细节和法线/粗糙度保持不变。
  function tonePavingImage(im) {
    try {
      var cv = document.createElement('canvas'); cv.width = im.width || 512; cv.height = im.height || 512;
      var ctx = cv.getContext('2d'); ctx.drawImage(im, 0, 0, cv.width, cv.height);
      var id = ctx.getImageData(0, 0, cv.width, cv.height), d = id.data;
      for (var i = 0; i < d.length; i += 4) {
        var l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        var v = 182 + (l - 116) * 0.78;
        v = v < 96 ? 96 : (v > 236 ? 236 : v);
        d[i] = Math.min(255, v + 5); d[i + 1] = Math.min(255, v + 3); d[i + 2] = Math.max(0, v - 3);
      }
      ctx.putImageData(id, 0, 0);
      return cv;
    } catch (e) { return im; }
  }
  // R64：原 roughness 贴图数值偏亮（草 0.54、石 0.55、木地板 0.36），乘上粗糙度 1.0 后仍像抛光塑料。
  // 统一做一次下限重映射：保留原贴图的脏污起伏，但把整体推到真正哑光区间，杜绝大块高光。
  var ROUGH_TONE = {
    asphalt: [0.76, 0.55], paving: [0.76, 0.55], grass: [0.88, 0.5], dirt: [0.82, 0.55],
    rock: [0.76, 0.6], woodfloor: [0.62, 0.7], plaster: [0.82, 0.6]
  };
  function toneRoughImage(im, floor, gamma) {
    try {
      var cv = document.createElement('canvas'); cv.width = im.width || 512; cv.height = im.height || 512;
      var ctx = cv.getContext('2d'); ctx.drawImage(im, 0, 0, cv.width, cv.height);
      var id = ctx.getImageData(0, 0, cv.width, cv.height), d = id.data;
      for (var i = 0; i < d.length; i += 4) {
        var l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
        var v = floor + (1 - floor) * Math.pow(l, gamma);
        var b = Math.max(0, Math.min(255, Math.round(v * 255)));
        d[i] = b; d[i + 1] = b; d[i + 2] = b;
      }
      ctx.putImageData(id, 0, 0);
      return cv;
    } catch (e) { return im; }
  }

  function mkTex(im, srgb, repeat) {
    var t = new THREE.Texture(im);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding;
    t.anisotropy = 4;
    if (repeat) t.repeat.set(repeat[0], repeat[1]);
    t.needsUpdate = true;
    return t;
  }

  P.load = function () {
    var D = window.XF_PBR_DATA;
    if (!D || !THREE) return Promise.resolve();
    var jobs = Object.keys(D).map(function (set) {
      var d = D[set], out = {};
      var tasks = [];
      ['color', 'normal', 'rough', 'ao'].forEach(function (k) {
        if (!d[k]) return;
        tasks.push(loadImage(d[k]).then(function (im) { out[k] = im; }).catch(function () {}));
      });
      return Promise.all(tasks).then(function () {
        if (set === 'paving' && out.color) out.color = tonePavingImage(out.color);
        if (out.rough && ROUGH_TONE[set]) out.rough = toneRoughImage(out.rough, ROUGH_TONE[set][0], ROUGH_TONE[set][1]);
        P.sets[set] = out;
        P.tex[set] = out.color ? mkTex(out.color, true) : null;
      });
    });
    return Promise.all(jobs).then(function () { P.ready = true; P.applyAll(); });
  };

  // 取一张带独立 repeat 的贴图（按 set/kind/repeat 缓存，不跨材质共享 repeat 状态）
  P.get = function (set, kind, rx, ry) {
    var bank = P.sets && P.sets[set];
    if (!bank || !bank[kind]) return null;
    rx = rx === undefined ? 1 : rx; ry = ry === undefined ? rx : ry;
    var key = set + ':' + kind + ':' + rx + ':' + ry;
    if (P.tex[key]) return P.tex[key];
    var t = mkTex(bank[kind], kind === 'color', [rx, ry]);
    P.tex[key] = t;
    return t;
  };

  function copyRepeatFrom(oldMap, dst) {
    if (!oldMap || !dst) return;
    var rx = oldMap.repeat ? oldMap.repeat.x : 1, ry = oldMap.repeat ? oldMap.repeat.y : 1;
    dst.repeat.set(rx || 1, ry || 1);
    if (oldMap.offset) dst.offset.copy(oldMap.offset);
    dst.center.copy(oldMap.center);
    dst.rotation = oldMap.rotation || 0;
  }

  P.applyMaterial = function (mat, set, opt) {
    if (!mat || !P.sets[set]) return false;
    var info = SET_INFO[set] || SET_INFO.paving;
    opt = opt || {};
    var rep = opt.repeat;
    var rx = rep ? rep[0] : 1, ry = rep ? rep[1] : rx;
    var oldMap = mat.map && mat.map.isTexture ? mat.map : null;
    if (!rep && oldMap) { rx = oldMap.repeat.x || 1; ry = oldMap.repeat.y || 1; }
    var ct = P.get(set, 'color', rx, ry);
    var nt = P.get(set, 'normal', rx, ry);
    var rt = P.get(set, 'rough', rx, ry);
    if (!ct) return false;
    mat.userData = mat.userData || {};
    if (!mat.userData._pbrOrig) mat.userData._pbrOrig = { map: mat.map || null, normalMap: mat.normalMap || null, roughnessMap: mat.roughnessMap || null, normalScale: mat.normalScale ? mat.normalScale.clone() : null, roughness: mat.roughness, color: mat.color ? mat.color.getHex() : undefined };
    P._mats = P._mats || []; if (P._mats.indexOf(mat) < 0) P._mats.push(mat);
    if (P._enabled === false) { mat.needsUpdate = true; return true; }
    // 保留原贴图/UV 的重复方式（部分几何体用 uv 缩放而不是 texture.repeat）
    mat.map = ct;
    // R43 纯 CPU：默认低画质只保留颜色贴图，省掉每像素法线/粗糙度两次采样；手动切高画质仍完整 PBR
    var softLow = !!(XF.engine && XF.engine.profile && XF.engine.profile.software && XF.engine.quality === 'low');
    if (nt && !softLow) { mat.normalMap = nt; mat.normalScale = new THREE.Vector2(info.normal, info.normal); }
    else if (softLow) { mat.normalMap = null; }
    if (rt && !softLow) { mat.roughnessMap = rt; } else if (softLow) { mat.roughnessMap = null; }
    mat.roughness = opt.roughness !== undefined ? opt.roughness : info.rough;
    mat.metalness = opt.metalness !== undefined ? opt.metalness : 0;
    if (opt.color !== undefined) mat.color.set(opt.color);
    else if (mat.color) mat.color.set(info.tint);
    if (mat.isMeshLambertMaterial) { mat.aoMap = null; }
    mat.userData = mat.userData || {};
    mat.userData.pbrSet = set;
    mat.userData._pbrReal = { map: ct, normalMap: mat.normalMap || null, roughnessMap: mat.roughnessMap || null, normalScale: mat.normalScale ? mat.normalScale.clone() : null, roughness: mat.roughness, color: mat.color ? mat.color.getHex() : undefined };
    mat.needsUpdate = true;
    P.applied++;
    return true;
  };

  // 路面标线：合并批用受光 PBR 标线材质（不再是自发光 MeshBasic，黄昏/夜晚会正确变暗，不再"发光漂浮"）
  function makeRoadPaint(base) {
    if (P._paint && P._paint[base]) return P._paint[base];
    P._paint = P._paint || {};
    // 程序化磨损 / 粗糙度贴图，保持单批标线网格只用一个 shader
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var x = cv.getContext('2d');
    x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 128, 128);
    var seed = 1337;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 500; i++) {
      var v = 120 + Math.floor(rnd() * 110);
      x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',.35)';
      x.fillRect(rnd() * 128, rnd() * 128, 1 + rnd() * 5, 1 + rnd() * 2);
    }
    var roughTex = new THREE.CanvasTexture(cv);
    roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;
    roughTex.repeat.set(3, 3);
    var mat = new THREE.MeshStandardMaterial({
      color: base, roughness: 0.78, metalness: 0.0, roughnessMap: roughTex,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
    });
    mat.userData.pbrPaint = true;
    P._paint[base] = mat;
    return mat;
  }

  // 遍历所有已注册场景：替换合并城市网格、带标记材质
  P.applyAll = function () {
    P.tex.asphalt = P.tex.asphalt || null;
    var E = XF.engine;
    if (E && E.settings && E.settings.textures === false) { P._enabled = false; return 0; }
    var scenes = [];
    function add(s) { if (s && scenes.indexOf(s) < 0) scenes.push(s); }
    if (E) { add(E.activeScene); add(E.scene); if (E.scenes) E.scenes.forEach(add); }
    var seenMats = [];
    function mark(m) { if (m && seenMats.indexOf(m) < 0) { seenMats.push(m); applyToMaterial(m); } }
    function applyToMaterial(m) {
      if (!m || m.userData && m.userData.pbrPaint) return;
      var ud = m.userData || {};
      if (ud.pbrRole) {
        if (m.userData._pbrDone === ud.pbrRole + ':' + P.applied) return;
        var ok = P.applyMaterial(m, ud.pbrRole, { repeat: ud.pbrRepeat, color: ud.pbrTint, roughness: ud.pbrRoughness, metalness: ud.pbrMetalness });
        if (ok) m.userData._pbrDone = ud.pbrRole + ':' + P.applied;
        return;
      }
      // 贴图级标记：如小方家木地板 pave/tile/roof
      if (m.map && m.map.userData && m.map.userData.pbrRole) {
        var role = m.map.userData.pbrRole;
        if (role === 'keepRepeat') return;
        var mtint = m.map.userData.pbrTint;
        var repeat = m.map.userData.pbrRepeat || null;
        var rx, ry;
        if (repeat) { rx = repeat[0]; ry = repeat[1]; }
        else if (m.map.repeat) { rx = m.map.repeat.x || 1; ry = m.map.repeat.y || 1; }
        var ok2 = P.applyMaterial(m, role, { repeat: [rx || 1, ry || rx || 1], color: mtint });
        if (ok2) m.userData._pbrDone = role;
      }
    }

    scenes.forEach(function (scene) {
      scene.traverse(function (o) {
        if (!o.isMesh && !o.isInstancedMesh) return;
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        var nm = o.name || '';
        // 地形与郊野草地（vertex color 地形用草地贴图叠加，repeat 按 4km 地貌给足）
        if (nm === 'terrain' || nm === 'westCoastLawn') {
          var tm = o.material;
          if (tm && !tm.userData._pbrDone) {
            var trep = nm === 'terrain' ? [900, 900] : [140, 140];
            var tx0 = P.get('grass', 'color', trep[0], trep[1]), tn0 = P.get('grass', 'normal', trep[0], trep[1]), tr0 = P.get('grass', 'rough', trep[0], trep[1]);
            if (tx0) {
              tm.map = tx0;
              var softLowT = !!(XF.engine && XF.engine.profile && XF.engine.profile.software && XF.engine.quality === 'low');
              if (tn0 && !softLowT) { tm.normalMap = tn0; tm.normalScale = new THREE.Vector2(0.85, 0.85); }
              if (tr0 && !softLowT) tm.roughnessMap = tr0;
              tm.roughness = 1.0; tm.metalness = 0;
              if (tm.color) tm.color.set(0xffffff);
              tm.userData = tm.userData || {}; tm.userData._pbrDone = 'terrain'; tm.userData.pbrSet = 'grass'; tm.needsUpdate = true; P.applied++;
            }
          }
          return;
        }
        if (nm.indexOf('city_') === 0) {
          var key = nm.slice(5);
          // R42：合并后的城市网格 UV 是 0..1 全域归一化，必须按世界尺度给足 repeat，否则一张 512 贴图被拉成 1.5km 的纯色块
          // 复用同一份材质时通过 userData._pbrRep 避免重复改 repeat
          // R63：这些几何的 UV 已经在建路 / paveRect / lawnRect 里按世界米数缩放过，
          // 再乘数百倍 repeat 会把贴图压成亚像素纯色。这里只负责给静态合并网格换 PBR 贴图，不再叠 repeat。
          var map = {
            asphalt: ['asphalt', { color: 0xa6a6ac }],
            asphaltLight: ['asphalt', { color: 0xc4c2bc }],
            sidewalk: ['paving', { color: 0xeef0ef }],
            curb: ['paving', { color: 0xe2e2dd, repeat: [8, 2] }],
            medianGreen: ['grass', { color: 0x93a184, repeat: [2, 2] }],
            roadGrass: ['grass', { color: 0x96a488 }],
            parkGrass: ['grass', { color: 0x93a183 }],
            promPave: ['paving', { color: 0xf0f0ee }],
            courtPave: ['paving', { color: 0xe9e7e2 }],
            boardwalk: ['woodfloor', { color: 0xcbb59a }],
            stoneWall: ['rock', { color: 0xcfc9bd, repeat: [160, 160] }],
            rock: ['rock', { color: 0xc9c4b8, repeat: [160, 160] }],
            alley: ['asphalt', { color: 0xb6b2aa }],
            parkPath: ['paving', { color: 0xe6e4df }]
          };
          // R96：路面批次的 UV 是米制世界坐标（buildRoad 里 uv = len/7、W/7），
          // 以前直接 applyMaterial 拿 0..1 的贴图 → 沥青/人行道出现「一块块错位 + 像被拉成纯色」。
          // 这里按「一片 7m 贴图」对贴图做 repeat，角度正确；注意贴图对象按 set+repeat 缓存，不会污染别的网格。
          // 注意：这些批次几何的 UV 已经是「米 / 瓦片尺寸」的世界尺度（见 city.js buildRoad / paveRect / lawnRect），
          // 贴图本身 repeat 必须保持 1；之前压成 1/7 把贴图又放大 7 倍，沥青被拉成灰白色大块（用户：
          // 「沥青没有了」），同时法线/粗糙度也一起被拉平。
          var UVW = { asphalt: 1, asphaltLight: 1, alley: 1, sidewalk: 1, promPave: 1, courtPave: 1, parkPath: 1, parkGrass: 1, roadGrass: 1, medianGreen: 1 };
          if (UVW[key] && map[key]) {
            var uvm = 1 / UVW[key];
            var um = P.get(map[key][0], 'color', uvm, uvm);
            var un = P.get(map[key][0], 'normal', uvm, uvm);
            var ur = P.get(map[key][0], 'rough', uvm, uvm);
            var dynMat2 = o.material;
            if (um) {
              dynMat2.map = um;
              if (un) { dynMat2.normalMap = un; dynMat2.normalScale = new THREE.Vector2(1.0, 1.0); }
              if (ur) dynMat2.roughnessMap = ur;
              dynMat2.roughness = 1.0; dynMat2.metalness = 0;
              if (dynMat2.color) dynMat2.color.set(map[key][1].color || 0xffffff);
              dynMat2.userData = dynMat2.userData || {};
              dynMat2.userData._pbrDone = key;
              dynMat2.needsUpdate = true;
              P.applied++;
              return;
            }
          }
          if (key === 'lineWhite') {
            o.material = makeRoadPaint(0xe8ebec);
            o.receiveShadow = true;
            return;
          }
          if (key === 'lineYellow') {
            o.material = makeRoadPaint(0xd8b23a);
            o.receiveShadow = true;
            return;
          }
          if (map[key]) {
            var dynMat = o.material;
            var okc = P.applyMaterial(dynMat, map[key][0], map[key][1]);
            if (okc) { dynMat.userData._pbrDone = key; o.material = dynMat; }
            return;
          }
        }
        mats.forEach(mark);
      });
    });
    // 兜底：城市材质库里还会被零散构件直接引用的路面/人行道/草地材质
    var M = XF.world && XF.world.mats;
    if (M) {
      if (M.asphalt) P.applyMaterial(M.asphalt, 'asphalt', { color: 0xa2a2a8 });
      if (M.asphaltWet) P.applyMaterial(M.asphaltWet, 'asphalt', { color: 0x7f838c, roughness: 0.5 });
      if (M.sidewalk) P.applyMaterial(M.sidewalk, 'paving', { color: 0xeceeed });
      if (M.grass) P.applyMaterial(M.grass, 'grass', { color: 0xd8e8c8, repeat: [3, 3] });
      // R64：city_parkGrass / city_roadGrass 与它共用同一个材质，几何 UV 已按 6m 缩放过，不能再乘 26 倍 repeat
      if (M.grassFlat) P.applyMaterial(M.grassFlat, 'grass', { color: 0xc4d2b4 });
    }
    return P.applied;
  };

  // R46：设置页「PBR 写实贴图」开关，实时在写实贴图与原始纯色之间切换
  P.setEnabled = function (on) {
    P._enabled = !!on;
    (P._mats || []).forEach(function (m) {
      var u = m.userData || {}, src = on ? u._pbrReal : u._pbrOrig;
      if (!src) return;
      m.map = src.map; m.normalMap = src.normalMap; m.roughnessMap = src.roughnessMap;
      if (src.normalScale && THREE.Vector2) m.normalScale = src.normalScale.clone();
      if (src.roughness !== undefined) m.roughness = src.roughness;
      if (src.color !== undefined && m.color) m.color.setHex(src.color);
      m.needsUpdate = true;
    });
    if (XF.world && XF.world.realmat && XF.world.realmat.refresh) { try { XF.world.realmat.refresh(); } catch (e) { } }
    if (on && P.ready && (!P._mats || !P._mats.length)) setTimeout(function () { P.applyAll(); }, 30);
    return P._mats ? P._mats.length : 0;
  };
  P.init = function () {
    if (P._started) return;
    P._started = true;
    var run = function () {
      // 等 boot 把城市/家建好（异步分段建造，可能晚于 load 事件十几秒）
      var tries = 0;
      (function wait() {
        if (XF.engine && (XF.engine.activeScene || XF.engine.scene)) {
          P.load().then(function () {
            var n = 0;
            (function again() {
              var S = XF.engine && (XF.engine.activeScene || XF.engine.scene);
              var hasCity = false;
              if (S && S.traverse) S.traverse(function (o) { if (o.isMesh && o.name === 'city_asphalt') hasCity = true; });
              if (hasCity) { P.applyAll(); }
              // 世界可能分多批继续构建，多补几刀确保新加入的构件也套上 PBR
              if (n++ < 14) setTimeout(again, 900);
            })();
          });
          return;
        }
        if (tries++ < 120) setTimeout(wait, 150);
      })();
    };
    if (document.readyState === 'complete') setTimeout(run, 350);
    else window.addEventListener('load', function () { setTimeout(run, 350); });
  };
  P.init();
})();