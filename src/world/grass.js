/* 小方趣生活 · 草叶系统（grass.js）
 * 目标：约小方 1/3 高的真草叶，随风摆动；小方和 NPC 走过时被压倒、离开后回弹。
 * 性能：全场景只有 1 个 InstancedMesh（1 个 draw call），只在小方周围 26m 内生成，
 *       按地块矩形采样，走远 7m 才重建；低画质/移动端自动降密度，?grass=0 可关。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var G = { rects: [], blocks: [], mesh: null, mat: null, max: 0, _lx: 1e9, _lz: 1e9, _built: false, count: 0, on: true };
  XF.world.grass = G;

  G.addRect = function (r) {
    if (!r || !(r.x1 > r.x0) || !(r.z1 > r.z0)) return;
    if (G.rects.length < 26000) { G.rects.push(r); G._built = false; }
  };
  // 禁止长草的区域（车行道 / 铺装 / 水池 / 建筑散水）：草地矩形常常压到路面上，
  // 这里用「负空间」二次剔除，保证草永远不侵入硬质地面。
  G.addBlock = function (x0, x1, z0, z1) {
    if (!(x1 > x0) || !(z1 > z0)) return;
    if (G.blocks.length < 4000) G.blocks.push({ x0: x0, x1: x1, z0: z0, z1: z1 });
  };

  // 车行道 + 水池 一次性登记为禁草区
  function buildBlocks() {
    if (G._blocksBuilt) return;
    if (!(XF.data && XF.data.roads)) return;
    var roads = XF.data.roads;
    for (var i = 0; i < roads.length; i++) {
      var r = roads[i], pad = 1.0;
      if (r.dir === 'ew') G.addBlock(r.from, r.to, r.pos - r.hw - pad, r.pos + r.hw + pad);
      else G.addBlock(r.pos - r.hw - pad, r.pos + r.hw + pad, r.from, r.to);
    }
    G._blocksBuilt = true;
  }
  function isBlocked(x, z) {
    var bs = G.blocks, i, b;
    for (i = 0; i < bs.length; i++) {
      b = bs[i];
      if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return true;
    }
    var W = XF.world.water;
    if (W && W.bodies) {
      var arr = W.bodies;
      for (i = 0; i < arr.length; i++) {
        b = arr[i];
        if (b.sea) continue;
        if (x > b.x0 - 0.6 && x < b.x1 + 0.6 && z > b.z0 - 0.6 && z < b.z1 + 0.6) return true;
      }
    }
    return false;
  }

  function tex() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var c = cv.getContext('2d');
    var rnd = 3391;
    function rr() { rnd = (rnd * 1664525 + 1013904223) & 0x7fffffff; return rnd / 0x7fffffff; }
    for (var i = 0; i < 16; i++) {
      var x0 = 6 + rr() * 52, w = 2.2 + rr() * 2.6, h = 34 + rr() * 28;
      var bend = (rr() - 0.5) * 18;
      var g = c.createLinearGradient(0, 64, 0, 64 - h);
      g.addColorStop(0, 'rgba(38,74,28,0.98)');
      g.addColorStop(0.55, 'rgba(74,124,46,0.96)');
      g.addColorStop(1, 'rgba(146,190,92,0.92)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x0, 64);
      c.quadraticCurveTo(x0 + bend * 0.45, 64 - h * 0.55, x0 + bend, 64 - h);
      c.quadraticCurveTo(x0 + bend * 0.45 + w, 64 - h * 0.55, x0 + w, 64);
      c.closePath(); c.fill();
    }
    var t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 2;
    return t;
  }

  function bladeGeo() {
    // 交叉两片，每片 2 个三角形；uv.y 就是“离地高度”，用于风摆与倒伏权重
    var g = new THREE.BufferGeometry();
    var pos = [], uv = [], nor = [], idx = [];
    function quad(ang) {
      var c = Math.cos(ang), s = Math.sin(ang), hw = 0.5, h = 1;
      var base = pos.length / 3;
      pos.push(-hw * c, 0, -hw * s, hw * c, 0, hw * s, hw * c, h, hw * s, -hw * c, h, -hw * s);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    quad(0); quad(Math.PI / 2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }

  function init(scene) {
    if (G.mesh) return;
    var low = false, mob = false;
    try { low = !!(XF.core.optimize && XF.core.optimize.lowSpec); mob = matchMedia('(pointer: coarse)').matches; } catch (e) { }
    G.max = low ? 2400 : (mob ? 6000 : 13000);
    var mat = new THREE.MeshStandardMaterial({
      map: tex(), alphaTest: 0.36, side: THREE.DoubleSide,
      roughness: 0.92, metalness: 0.0
    });
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = G.uTime = (G.uTime || { value: 0 });
      sh.uniforms.uTramp = G.uTramp = (G.uTramp || { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] });
      sh.vertexShader = 'uniform float uTime;\nuniform vec4 uTramp[4];\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        [
          '#include <begin_vertex>',
          '#ifdef USE_INSTANCING',
          '  {',
          '    vec3 ip = (instanceMatrix * vec4(0.0,0.0,0.0,1.0)).xyz;',
          '    float h01 = clamp(transformed.y, 0.0, 1.0);',
          '    float w1 = sin(uTime * 1.65 + ip.x * 0.42 + ip.z * 0.31);',
          '    float w2 = sin(uTime * 3.1 + ip.z * 0.72 - ip.x * 0.2) * 0.34;',
          '    transformed.x += (w1 + w2) * 0.10 * h01 * h01;',
          '    transformed.z += (w1 * 0.72 - w2) * 0.10 * h01 * h01;',
          '    for (int i = 0; i < 4; i++) {',
          '      vec2 dd = ip.xz - uTramp[i].xz;',
          '      float rr = uTramp[i].w;',
          '      float d2 = length(dd);',
          '      if (rr > 0.01 && d2 < rr) {',
          '        float f = (1.0 - d2 / rr);',
          '        transformed.xz += (dd / (d2 + 0.001)) * f * 0.62 * h01;',
          '        transformed.y -= f * 0.34 * h01;',
          '      }',
          '    }',
          '  }',
          '#endif'
        ].join('\n')
      );
    };
    var mesh = new THREE.InstancedMesh(bladeGeo(), mat, G.max);
    mesh.name = 'grass_tufts';
    mesh.frustumCulled = false;
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    // 每株的颜色（深浅随机）—— 只分配一次
    var col = new Float32Array(G.max * 3);
    for (var i = 0; i < G.max; i++) {
      var v = 0.72 + Math.random() * 0.42;
      col[i * 3] = 0.62 * v; col[i * 3 + 1] = 0.92 * v; col[i * 3 + 2] = 0.5 * v;
    }
    mesh.instanceColor = new THREE.InstancedBufferAttribute(col, 3);
    scene.add(mesh);
    G.mesh = mesh; G.mat = mat;
  }

  var dummy = null;
  G.build = function (px, pz) {
    // 无论建出几株，都记下「这次已经建过」：站在没有草坪的地方（马路/广场/室内）
    // 时不能再每帧重建，否则每帧 2 万次采样 + 水体/禁草区遍历，最低画质也会卡死。
    G._built = true; G._lx = px; G._lz = pz;
    if (!G.mesh || !G.rects.length) { if (G.mesh) G.mesh.count = 0; G.count = 0; return; }
    if (!dummy) dummy = new THREE.Object3D();
    buildBlocks();
    var R = 28, max = G.max, n = 0, tries = 0;
    var rects = G.rects;
    var pts = [];
    var seasonW = 0;
    try { seasonW = XF.world.seasons ? (XF.world.seasons.winter || 0) : 0; } catch (e) { }
    if (seasonW > 0.55) { G.mesh.count = 0; G.count = 0; return; }
    // 先便宜地判断附近到底有没有草坪矩形；一块都没有就直接清空返回
    var near = 0;
    for (var ni = 0; ni < rects.length; ni++) {
      var rn = rects[ni];
      if (rn.x0 > px + R || rn.x1 < px - R || rn.z0 > pz + R || rn.z1 < pz - R) continue;
      near++;
    }
    if (!near) { G.mesh.count = 0; G.count = 0; return; }
    // 按矩形采样（泊松感抖动），只用玩家附近的矩形
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (r.x0 > px + R || r.x1 < px - R || r.z0 > pz + R || r.z1 < pz - R) continue;
      var sp = 0.26;
      var x0 = Math.max(r.x0, px - R), x1 = Math.min(r.x1, px + R);
      var z0 = Math.max(r.z0, pz - R), z1 = Math.min(r.z1, pz + R);
      for (var x = x0; x < x1; x += sp) {
        for (var z = z0; z < z1; z += sp) {
          tries++;
          var jx = x + (Math.random() - 0.5) * sp * 0.95;
          var jz = z + (Math.random() - 0.5) * sp * 0.95;
          var dx = jx - px, dz = jz - pz;
          var d2 = dx * dx + dz * dz;
          if (d2 > R * R) continue;
          // 近处满密度、远处略疏（视觉密度更自然，也省实例）
          var keep = d2 < 121 ? 0.97 : (d2 < 324 ? 0.8 : 0.46);
          if (Math.random() > keep) continue;
          // 硬质地面（车道 / 铺装 / 水池）不长草
          if (isBlocked(jx, jz)) continue;
          var p = { x: jx, y: (r.y === undefined ? 0.165 : r.y) + Math.random() * 0.02, z: jz, rot: Math.random() * 6.283, sx: 0.8 + Math.random() * 0.7, sy: 0.78 + Math.random() * 0.55 };
          if (pts.length < max) pts.push(p);
          else {
            var j = (Math.random() * tries) | 0;
            if (j < max) pts[j] = p;
          }
        }
      }
      if (pts.length >= max && tries > max * 6) break;
    }
    for (var k = 0; k < pts.length; k++) {
      var q = pts[k];
      dummy.position.set(q.x, q.y, q.z);
      dummy.rotation.set(0, q.rot, 0);
      dummy.scale.set(0.40 * q.sx, 0.52 * q.sy, 0.40 * q.sx);
      dummy.updateMatrix();
      G.mesh.setMatrixAt(k, dummy.matrix);
    }
    G.mesh.count = pts.length; G.count = pts.length;
    G.mesh.instanceMatrix.needsUpdate = true;
    G._lx = px; G._lz = pz;
  };

  G.update = function (dt, elapsed) {
    var E = XF.engine, P = XF.player;
    if (!E || !E.scene || !P) return;
    if (!G.on) return;
    if (G.uTime) G.uTime.value = elapsed || 0;
    if (!G.mesh) init(E.scene);
    if (!G.mesh) return;
    // 城市草坪 / 路沿绿化带在 city 建完后统一接入（只接一次）
    if (!G._linked && XF.world.city && XF.world.city.lawns) {
      for (var li = 0; li < XF.world.city.lawns.length; li++) G.addRect(XF.world.city.lawns[li]);
      G._linked = true;
    }
    var px = P.x, pz = P.z;
    var outside = (px < -1500 || px > 1500 || pz < -1050 || pz > 1500);
    if (XF.world.interiors && XF.world.interiors.current) { G.mesh.visible = false; return; }
    if (XF.world.skycity && XF.world.kangdao) {
      try {
        var KD = XF.world.kangdao;
        if (KD.contains && KD.contains(px, pz)) { G.mesh.visible = false; return; }
      } catch (eK) { }
    }
    if (XF.player.y > 4000) { G.mesh.visible = false; return; }
    G.mesh.visible = !outside;
    if (outside) return;
    // 走动 10m 重建一次；首次一定建（哪怕没有草也要建一次，之后靠距离判断）
    var dx = px - G._lx, dz = pz - G._lz;
    if (!G._built || dx * dx + dz * dz > 100) G.build(px, pz);
    // 踩踏点：小方 + 最近的 3 个 NPC
    if (G.uTramp) {
      var tr = G.uTramp.value;
      tr[0].set(px, 0, pz, 1.0);
      var npc = XF.actors && XF.actors.npc && XF.actors.npc.all;
      var best = [null, null, null], bd = [1e9, 1e9, 1e9];
      if (npc) {
        for (var i = 0; i < npc.length; i++) {
          var r = npc[i];
          if (!r || r.hidden || r._sw) continue;
          var ax = r.x - px, az = r.z - pz;
          var ad = ax * ax + az * az;
          if (ad < 160) {
            for (var s = 0; s < 3; s++) {
              if (ad < bd[s]) {
                for (var t = 2; t > s; t--) { bd[t] = bd[t - 1]; best[t] = best[t - 1]; }
                bd[s] = ad; best[s] = r; break;
              }
            }
          }
        }
      }
      for (var k = 0; k < 3; k++) {
        var rr = best[k];
        if (rr) tr[k + 1].set(rr.x, 0, rr.z, 0.8);
        else tr[k + 1].set(0, 0, 0, 0);
      }
    }
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function (dt, el) { G.update(dt, el); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function (dt, el) { G.update(dt, el); }); }, 0);
})();
