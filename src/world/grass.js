/* 小方趣生活 · 草叶系统（grass.js）
 * R89：重写为「程序化几何草叶」+ 全域覆盖采样。
 *  · 外观：每丛 6 片细长草叶（根部深绿→梢部浅黄绿，顶点色渐变），叶高 0.18~0.30m、自然外倾，
 *    不再是「把草贴图拉长的竖条」；整丛随风摆动，被小方/NPC 踩倒后回弹。
 *  · 覆盖：0.5m 网格统一采样，凡「草地」（注册草坪矩形 / 草坪 pad / 主岛荒野草丘 /
 *    康岛各绿地岛屿 / 天空王国地台与绿带）都长草；车道、人行道、铺装 pad、建筑碰撞体、
 *    水面、康岛步道全部不长。
 *  · 性能：全场景仍只有 1 个 InstancedMesh（1 个 draw call），按画质档位限制半径与株数；
 *    低画质 / 移动端自动降密度，?grass=0 可关。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var G = { rects: [], blocks: [], mesh: null, mat: null, max: 0, _lx: 1e9, _lz: 1e9, _built: false, count: 0, on: true };
  XF.world.grass = G;

  G.addRect = function (r) {
    if (!r || !(r.x1 > r.x0) || !(r.z1 > r.z0)) return;
    if (G.rects.length < 26000) { G.rects.push(r); G._built = false; G._needBuild = true; }
  };
  // 禁止长草的区域（车行道 / 铺装 / 水池 / 建筑散水）：草地矩形常常压到路面上，
  // 这里用「负空间」二次剔除，保证草永远不侵入硬质地面。
  G.addBlock = function (x0, x1, z0, z1, sid) {
    if (!(x1 > x0) || !(z1 > z0)) return;
    if (G.blocks.length < 4000) G.blocks.push({ x0: x0, x1: x1, z0: z0, z1: z1, sid: !!sid });
  };

  // 车行道 + 人行道 + 水池 一次性登记为禁草区
  // 车道 block 保持 hw+1.0（路沿绿化带 verge 在 hw..hw+1.1 不能被吃掉）；
  // 人行道带（hw..hw+4.6）单独登记为 sid 类 block，只在「全局自动草地」模式里排除。
  function buildBlocks() {
    if (G._blocksBuilt) return;
    if (!(XF.data && XF.data.roads)) return;
    var roads = XF.data.roads;
    for (var i = 0; i < roads.length; i++) {
      var r = roads[i];
      if (r.dir === 'ew') {
        G.addBlock(r.from, r.to, r.pos - r.hw - 1.0, r.pos + r.hw + 1.0);
        G.addBlock(r.from, r.to, r.pos - r.hw - 4.6, r.pos + r.hw + 4.6, true);
      } else {
        G.addBlock(r.pos - r.hw - 1.0, r.pos + r.hw + 1.0, r.from, r.to);
        G.addBlock(r.pos - r.hw - 4.6, r.pos + r.hw + 4.6, r.from, r.to, true);
      }
    }
    G._blocksBuilt = true;
  }

  // ---------- R95 草叶几何：一丛 10 片弯曲细叶（单位：米）----------
  // 根部在丛心周围 1.5~7cm 分散、叶尖外倾展开，让相邻草丛互相交叠成连片草皮，
  // 不再像旧版「6 片叶全从一点长出来」那样一簇一簇带空隙。
  // 每片：根部左右 → 中段左右 → 尖梢，3 个三角形；顶点色 根深→梢浅。
  function tuftGeo() {
    var pos = [], col = [], nor = [], idx = [];
    var seed = 9173;
    function rr() { seed = (seed * 1664525 + 1013904223) & 0x7fffffff; return seed / 0x7fffffff; }
    var NB = 10;
    for (var b = 0; b < NB; b++) {
      var ang = (b / NB) * Math.PI * 2 + (rr() - 0.5) * 1.2;
      var lean = 0.08 + rr() * 0.18;          // 外倾水平位移（米）
      var h = 0.18 + rr() * 0.15;             // 叶高 0.18~0.33m，高低参差、近中景都看得清
      var w0 = 0.018 + rr() * 0.010;          // 根部半宽（远看不因亚像素消失）
      var dx = Math.cos(ang), dz = Math.sin(ang);
      var sx = -dz, sz = dx;                  // 叶宽方向
      var r0 = 0.015 + rr() * 0.055;          // 根部离丛心分散，不聚成一个黑点
      var bx = dx * r0, bz = dz * r0;
      var mx = bx + dx * lean * 0.42, mz = bz + dz * lean * 0.42;
      var tx = bx + dx * lean, tz = bz + dz * lean;
      var ym = h * 0.56;
      var base = pos.length / 3;
      pos.push(
        bx - sx * w0, 0, bz - sz * w0,
        bx + sx * w0, 0, bz + sz * w0,
        mx - sx * w0 * 0.62, ym, mz - sz * w0 * 0.62,
        mx + sx * w0 * 0.62, ym, mz + sz * w0 * 0.62,
        tx, h, tz
      );
      // 线性空间顶点色：根部深绿、中段草绿、梢部黄绿（受光后接近真实草叶的通透感）
      var c0r = 0.070 + rr() * 0.018, c0g = 0.165 + rr() * 0.03, c0b = 0.040 + rr() * 0.012;
      var c1r = 0.132 + rr() * 0.028, c1g = 0.300 + rr() * 0.05, c1b = 0.068 + rr() * 0.02;
      var c2r = 0.285 + rr() * 0.05, c2g = 0.490 + rr() * 0.07, c2b = 0.122 + rr() * 0.03;
      col.push(
        c0r, c0g, c0b, c0r, c0g, c0b,
        c1r, c1g, c1b, c1r, c1g, c1b,
        c2r, c2g, c2b
      );
      // 法线统一朝上：草叶像地毯一样受天光/太阳光照，不出现背面发黑
      for (var n = 0; n < 5; n++) nor.push(0, 1, 0);
      idx.push(base, base + 1, base + 3, base, base + 3, base + 2, base + 2, base + 3, base + 4);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }

  // R96：远景低模草丛几何——每丛 5 片宽叶、单个三角/双三角交叉面，三角数只有近景草的 1/3，
  // 用来在 20~90m 之间接替真草，避免「远处一根根糊成黑点/像垃圾草」，同时整片看起来仍是绿油油草地。
  function liteTuftGeo() {
    var pos = [], col = [], nor = [], idx = [];
    var seed = 5521;
    function rr() { seed = (seed * 1664525 + 1013904223) & 0x7fffffff; return seed / 0x7fffffff; }
    var NB = 5;
    for (var b = 0; b < NB; b++) {
      var ang = (b / NB) * Math.PI * 2 + (rr() - 0.5) * 1.0;
      var lean = 0.10 + rr() * 0.16, h = 0.22 + rr() * 0.16;
      var w0 = 0.045 + rr() * 0.022;
      var dx = Math.cos(ang), dz = Math.sin(ang), sx = -dz, sz = dx;
      var r0 = 0.03 + rr() * 0.05, bx = dx * r0, bz = dz * r0;
      var tx = bx + dx * lean, tz = bz + dz * lean;
      var base = pos.length / 3;
      pos.push(bx - sx * w0, 0, bz - sz * w0, bx + sx * w0, 0, bz + sz * w0, tx, h, tz);
      var c0r = 0.085 + rr() * 0.02, c0g = 0.20 + rr() * 0.03, c0b = 0.04 + rr() * 0.02;
      var c2r = 0.26 + rr() * 0.05, c2g = 0.47 + rr() * 0.07, c2b = 0.11 + rr() * 0.03;
      col.push(c0r, c0g, c0b, c0r, c0g, c0b, c2r, c2g, c2b);
      for (var n = 0; n < 3; n++) nor.push(0, 1, 0);
      idx.push(base, base + 1, base + 2);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }

  function init(scene) {
    if (G.mesh) return;
    var low = false, mob = false;
    try { low = !!(XF.core.optimize && XF.core.optimize.lowSpec); mob = matchMedia('(pointer: coarse)').matches; } catch (e) { }
    G.max = low ? 5000 : (mob ? 10000 : 36000);
    G.liteMax = low ? 2200 : (mob ? 3600 : 12000);
    var mat = new THREE.MeshStandardMaterial({
      vertexColors: true, side: THREE.DoubleSide,
      roughness: 0.82, metalness: 0.0
    });
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uWet = G.uWet = (G.uWet || { value: 0 });
      sh.uniforms.uTime = G.uTime = (G.uTime || { value: 0 });
      sh.uniforms.uTramp = G.uTramp = (G.uTramp || { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] });
      sh.vertexShader = 'uniform float uTime;\nuniform vec4 uTramp[4];\n' + sh.vertexShader.replace(
        '#include <begin_vertex>',
        [
          '#include <begin_vertex>',
          '#ifdef USE_INSTANCING',
          '  {',
          '    vec3 ip = (instanceMatrix * vec4(0.0,0.0,0.0,1.0)).xyz;',
          '    float h01 = clamp(transformed.y / 0.30, 0.0, 1.0);',
          '    float w1 = sin(uTime * 1.55 + ip.x * 0.42 + ip.z * 0.31);',
          '    float w2 = sin(uTime * 2.9 + ip.z * 0.72 - ip.x * 0.2) * 0.32;',
          '    float sw = 0.036 * h01 * h01;',
          '    transformed.x += (w1 + w2) * sw;',
          '    transformed.z += (w1 * 0.72 - w2) * sw;',
          '    for (int i = 0; i < 4; i++) {',
          '      vec2 dd = ip.xz - uTramp[i].xz;',
          '      float rr = uTramp[i].w;',
          '      float d2 = length(dd);',
          '      if (rr > 0.01 && d2 < rr) {',
          '        float f = (1.0 - d2 / rr);',
          '        transformed.xz += (dd / (d2 + 0.001)) * f * 0.20 * h01;',
          '        transformed.y -= f * 0.16 * h01;',
          '      }',
          '    }',
          '  }',
          '#endif'
        ].join('\n')
      );
      // 双面草叶：禁用背面法线翻转，保证两面都按朝上的法线受光（不出现半丛发黑）
      // R89：雨天草叶同步打湿（压暗 + 略降粗糙度，叶尖带一点水光）
      sh.fragmentShader = 'uniform float uWet;\n' + sh.fragmentShader
        .replace(
          'normal = normal * ( float( gl_FrontFacing ) * 2.0 - 1.0 );',
          'normal = normal;'
        )
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\n  diffuseColor.rgb *= mix(1.0, 0.72, uWet);'
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.45, uWet * 0.85);'
        );
    };
    var mesh = new THREE.InstancedMesh(tuftGeo(), mat, G.max);
    mesh.name = 'grass_tufts';
    mesh.frustumCulled = false;
    mesh.castShadow = false; mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    // 每株的明暗/冷暖随机（只分配一次）
    var col = new Float32Array(G.max * 3);
    for (var i = 0; i < G.max; i++) {
      var v = 0.78 + Math.random() * 0.46;
      col[i * 3] = v * (0.94 + Math.random() * 0.14);
      col[i * 3 + 1] = v * (0.96 + Math.random() * 0.08);
      col[i * 3 + 2] = v * (0.80 + Math.random() * 0.18);
    }
    mesh.instanceColor = new THREE.InstancedBufferAttribute(col, 3);
    scene.add(mesh);
    G.mesh = mesh; G.mat = mat;

    // R96：远景低模草（第二层 InstancedMesh，共享同一套摆动/踩踏 shader，但几何只有 3 三角/片）
    var liteMat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.86, metalness: 0.0 });
    liteMat.onBeforeCompile = mat.onBeforeCompile;
    var lmesh = new THREE.InstancedMesh(liteTuftGeo(), liteMat, G.liteMax);
    lmesh.name = 'grass_lite';
    lmesh.frustumCulled = false;
    lmesh.castShadow = false; lmesh.receiveShadow = true;
    lmesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    lmesh.count = 0;
    var lcol = new Float32Array(G.liteMax * 3);
    for (var j = 0; j < G.liteMax; j++) {
      var lv = 0.82 + Math.random() * 0.34;
      lcol[j * 3] = lv * 0.96; lcol[j * 3 + 1] = lv * 1.0; lcol[j * 3 + 2] = lv * 0.78;
    }
    lmesh.instanceColor = new THREE.InstancedBufferAttribute(lcol, 3);
    scene.add(lmesh);
    G.lmesh = lmesh; G.liteMat = liteMat;

    // R96：远景草皮毯（第三层）——8m 以上的草叶全部收成低模草皮地块，
    // 地块网格复用城市 parkGrass 材质，颜色是绿油油的草坪，不再是光秃秃的深绿地皮。
    var bedMat = (XF.world.mats && XF.world.mats.grassFlat) ? XF.world.mats.grassFlat : null;
    if (bedMat) {
      var bed = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), bedMat, 4000);
      bed.name = 'grass_bed';
      bed.frustumCulled = false; bed.castShadow = false; bed.receiveShadow = true;
      bed.count = 0;
      scene.add(bed);
      G.bed = bed;
      G.bedMax = 4000;
    }
  }

  var dummy = null;
  // 全局自动草地兜底：主岛荒野草丘 / 康岛绿地 / 天空王国地台
  G.auto = true;

  function qualityCfg() {
    var q = (XF.engine && XF.engine.quality) || 'high';
    var lowSpec = false, mob = false;
    try { lowSpec = !!(XF.core.optimize && XF.core.optimize.lowSpec); mob = matchMedia('(pointer: coarse)').matches; } catch (e) { }
    // R101：用户「很多草特别卡」——ultra 36000 实例每走 10m 重建一次（约 40ms 冻帧）。
    // 把预算降到 26000、半径 24m，密度不变（k 微调补回），远圈低模草多补一档，
    // 视觉上仍是满屏绿，但重建次数与三角数都降下来了。
    if (lowSpec) return { R: 15, max: 5000, k: 0.55 };
    if (q === 'ultra') return { R: 24, max: 26000, k: 1.9 };
    if (q === 'high') return { R: 21, max: 20000, k: 1.45 };
    if (q === 'medium') return { R: 18, max: 12000, k: 1.1 };
    return { R: 15, max: 5000, k: 0.55 };
  }

  // ---------- 主岛（方岛）地表判定 ----------
  function mainGround(cx, cz, ctx) {
    var i, b;

    var bs = ctx.blocks;
    for (i = 0; i < bs.length; i++) { b = bs[i]; if (cx > b.x0 && cx < b.x1 && cz > b.z0 && cz < b.z1) return null; }
    var wb = ctx.water;
    for (i = 0; i < wb.length; i++) { b = wb[i]; if (cx > b.x0 - 0.6 && cx < b.x1 + 0.6 && cz > b.z0 - 0.6 && cz < b.z1 + 0.6) return null; }
    // 同一位置可能同时压着「草坪 pad / 草坪矩形」与「铺装 pad」（如公园整体铺装 + 草坪）：
    // 取更高的那一层；路沿绿化带（verge）是贴地覆盖层，优先级高于普通铺装 pad。
    var lawnY = -1e9, hardY = -1e9, strong = false, lawnKind = '', pd;
    var ps = ctx.pads;
    for (i = 0; i < ps.length; i++) {
      pd = ps[i];
      if (cx >= pd.x0 && cx <= pd.x1 && cz >= pd.z0 && cz <= pd.z1) {
        var tg = pd.tag || '';
        if (tg === 'lawn' || tg === 'grass' || tg === 'park' || tg === 'homeLawn') { if (pd.y > lawnY) lawnY = pd.y; }
        else if (pd.y > hardY) hardY = pd.y;
      }
    }
    var rs = ctx.rects;
    for (i = 0; i < rs.length; i++) {
      b = rs[i];
      if (cx > b.x0 && cx < b.x1 && cz > b.z0 && cz < b.z1) {
        var ry = (b.y === undefined ? 0.165 : b.y);
        // R97：草坪矩形的 kind 必须无条件记录（旧版只在 ry>lawnY 时才记，
        // pad 的 laY 先把 lawnY 抬到 0.09 后，0.1 的矩形 kind 就永远记不上 → 草坪被判成硬铺装）
        if (ry > lawnY) lawnY = ry;
        if (b.kind) lawnKind = b.kind;
        if (b.kind === 'verge' || b.kind === 'home' || b.kind === 'lawn' || b.kind === 'garden' || b.kind === 'greenway') strong = true;
      }
    }
    // 人行道禁草带（sid）：只在没有路沿绿化带（verge）覆盖时生效，
    // 保证「城区平地补真草」不会长到水泥人行道上。
    if (!strong) {
      var sbs = ctx.sidBlocks || [];
      for (i = 0; i < sbs.length; i++) {
        b = sbs[i];
        if (cx > b.x0 && cx < b.x1 && cz > b.z0 && cz < b.z1) return null;
      }
    }
    // R97：住宅/公园的草坪矩形（home / lawn / garden / verge）是明确种草的绿地，
    // 即使 terrain 基底（h≈0）比 lawnY(0.1) 低，也要按草坪表面长草；
    // 只有真正压在上面的硬铺装 pad（y 更高）才盖掉。
    var lawnKinds = { home: 1, lawn: 1, garden: 1, verge: 1, greenway: 1 };
    var isLawnRect = !!(lawnKind && lawnKinds[lawnKind]);

    if (lawnY > -1e8 && (strong || isLawnRect || lawnY >= hardY - 0.001)) {
      // 海岸绿道：地形起伏处草皮会被地形盖住，草叶改贴真实地形高度
      if (lawnKind === 'greenway' && ctx.hAt) {
        var th = ctx.hAt(cx, cz);
        if (th > lawnY + 0.03 && th < 5.4) lawnY = th + 0.01;
      }
      if (ctx.hAt && ctx.hAt(cx, cz) > lawnY + 0.02) {
        // 地形比草坪矩形还高（住宅草坪是薄板贴在地形 0 上）：用地形高度
        lawnY = ctx.hAt(cx, cz) + 0.012;
      }
      if (ctx.solid(cx, lawnY + 0.35, cz)) return null;
      return lawnY;
    }
    if (hardY > -1e8) return null;   // 铺装 / 沙地 / 栈道 pad：不长草
    var T = ctx.T;
    var h = ctx.hAt(cx, cz);
    if (T.urban && T.urban(cx, cz) === 1) {
      // R96：城区原地形（terrain 0m）在视觉上是灰色水泥地皮，**不是**草地；
      // R95 曾在这里「城区平坦就补草」，把车站前广场/人行道也长满了草，属误伤。
      // 现在城区只有显式登记过的草坪（city.lawns / 草坪 pad，前面已处理）才长草，
      // 交通枢纽/站前广场等未登记绿地的灰地皮保持干净。
      return null;
    }
    // 荒野草丘（非城区、非沙滩、非水域的起伏草地）
    if (T.westBeach && T.westBeach(cx, cz)) return null;
    if (T.eastBeach && T.eastBeach(cx, cz)) return null;
    if (!(h > 0.55) || h > 5.4) return null;
    if (ctx.solid(cx, h + 0.35, cz)) return null;
    return h + 0.01;
  }

  // ---------- 康岛：所有绿地岛屿（避开铺装台地 / 步道 / 建筑）----------
  var GREEN_REST = [[-14, 34, 3.4], [10, 30, 3.4], [-6, 20, 3.4], [18, 40, 3.4], [-20, 14, 3.6], [22, 22, 3.6], [6, 12, 3.6]];
  function kangGround(wx, wz, ctx) {
    var K = ctx.K;
    var lx = wx - K.x, lz = wz - K.z;
    var isl = K.islAt(lx, lz);
    if (!isl) return null;
    var id = isl.id;
    if (id === 'aurora' || id === 'hub') return null;
    var ox = lx - isl.cx, oz = lz - isl.cz;
    var rn = K.normR(isl, ox, oz);
    if (rn > 0.9) return null;
    var fl = isl.flats;
    if (fl) for (var i = 0; i < fl.length; i++) {
      var f = fl[i], dx = ox - f[0], dz = oz - f[1];
      if (dx * dx + dz * dz < f[3] * f[3] * 0.86) return null;
    }
    var pv = K._paved;
    if (pv) for (var p = 0; p < pv.length; p++) {
      var s = pv[p], ax = wx - s.x, az = wz - s.z;
      if (ax * ax + az * az < s.r * s.r) return null;
    }
    var pb = K._pavedBox;
    if (pb) for (var q = 0; q < pb.length; q++) {
      var bx = pb[q];
      if (wx > bx.x0 && wx < bx.x1 && wz > bx.z0 && wz < bx.z1) return null;
    }
    if (id === 'green') {
      if (Math.hypot(ox, oz - 50) < 10.8) return null;   // 缆车木平台
      for (var r = 0; r < GREEN_REST.length; r++) {
        var g = GREEN_REST[r];
        if (Math.hypot(ox - g[0], oz - g[1]) < g[2]) return null;   // 野餐垫 / 帐篷
      }
    }
    var h = ctx.khAt(wx, wz);
    if (h === null || h < 0.25) return null;
    if (id === 'volcano' && h > 12) return null;
    if (ctx.solid(wx, h + 0.35, wz)) return null;
    return h + 0.02;
  }

  // ---------- 天空王国：新城绿带 + 云上台地（避开道路 / 机场 / 农田 / 湿地 / 建筑）----------
  function skyGround(wx, wz, ctx) {
    var S = ctx.S, E = ctx.E, i, b;
    var rs = ctx.rects;
    for (i = 0; i < rs.length; i++) {
      b = rs[i];
      if (wx > b.x0 && wx < b.x1 && wz > b.z0 && wz < b.z1) {
        var y = (b.y === undefined ? S.y + 0.05 : b.y);
        if (ctx.solid(wx, y + 0.35, wz)) return null;
        return y;
      }
    }
    if (!E || !E.built) return null;
    if (wx < E.x0 + 60 || wx > E.x1 - 60 || wz < E.z0 + 60 || wz > E.z1 - 60) return null;
    if (Math.abs(wx - S.x) < 285 && Math.abs(wz - S.z) < 420) return null;   // 新城核心交给上面的绿带
    var rd = E.roads || [];
    for (i = 0; i < rd.length; i++) {
      var r = rd[i];
      var hw = (r.main ? 39 : (r.id === 'sky_village' ? 15 : 25)) + 1.2;
      if (r.dir === 'ew') { if (wz > r.pos - hw && wz < r.pos + hw && wx > r.from && wx < r.to) return null; }
      else { if (wx > r.pos - hw && wx < r.pos + hw && wz > r.from && wz < r.to) return null; }
    }
    if (E.airport && Math.abs(wx - E.airport.x - 100) < 790 && Math.abs(wz - E.airport.z - 40) < 310) return null;
    if (E.farm && Math.abs(wx - E.farm.x) < 770 && wz > E.farm.z - 190 && wz < E.farm.z + 850) return null;
    if (E.wetland) {
      var ex = (wx - E.wetland.x) / E.wetland.rx, ez = (wz - E.wetland.z) / E.wetland.rz;
      if (ex * ex + ez * ez < 1.12) return null;
    }
    var y2 = S.y + 0.065;
    if (ctx.solid(wx, y2 + 0.35, wz)) return null;
    return y2;
  }

  function build(px, pz, dom) {
    var t0 = performance.now();
    G._built = true; G._lx = px; G._lz = pz;
    if (!G.mesh) { G.count = 0; return; }
    var seasonW = 0;
    try { seasonW = XF.world.seasons ? (XF.world.seasons.winter || 0) : 0; } catch (e) { }
    if (seasonW > 0.55) { G.mesh.count = 0; G.count = 0; if (G.lmesh) G.lmesh.count = 0; if (G.bed) G.bed.count = 0; return; }
    if (!dummy) dummy = new THREE.Object3D();
    buildBlocks();
    var q = qualityCfg();
    var R = q.R, max = Math.min(q.max, G.max);
    var P = XF.player;
    var solid = (P && P.solidAt) ? P.solidAt : function () { return false; };
    var rad = R + 1.2;
    var i, b;

    // 预筛玩家附近的禁草区 / 人行道禁草带 / 铺装 pad / 草坪矩形
    var blocksL = [], sidL = [], bs = G.blocks;
    for (i = 0; i < bs.length; i++) {
      b = bs[i];
      if (b.x1 > px - rad && b.x0 < px + rad && b.z1 > pz - rad && b.z0 < pz + rad) {
        if (b.sid) sidL.push(b); else blocksL.push(b);
      }
    }
    var padsL = [], padsAll = XF.world.pads || [];
    for (i = 0; i < padsAll.length; i++) { var p0 = padsAll[i]; if (p0.x1 > px - rad && p0.x0 < px + rad && p0.z1 > pz - rad && p0.z0 < pz + rad) padsL.push(p0); }
    var rectsL = [], rects = G.rects;
    for (i = 0; i < rects.length; i++) { var r0 = rects[i]; if (r0.x1 > px - rad && r0.x0 < px + rad && r0.z1 > pz - rad && r0.z0 < pz + rad) rectsL.push(r0); }
    var waterL = [], wb = (XF.world.water && XF.world.water.bodies) || [];
    for (i = 0; i < wb.length; i++) { var w0 = wb[i]; if (!w0.sea && w0.x1 > px - rad && w0.x0 < px + rad && w0.z1 > pz - rad && w0.z0 < pz + rad) waterL.push(w0); }

    var ctx = {
      blocks: blocksL, sidBlocks: sidL, pads: padsL, rects: rectsL, water: waterL, solid: solid,
      T: XF.world.terrain || {}, K: XF.world.kangdao || null, S: XF.world.skycity || null, E: XF.world.skyExpanse || null
    };

    // 高度缓存（1.4m 网格复用），避免每 0.5m 单元重复算 fbm 地形
    if (dom === 'main') {
      var T = ctx.T, H = {};
      if (!T.heightAt) { G.mesh.count = 0; G.count = 0; return; }
      ctx.hAt = function (x, z) {
        var k = Math.round(x / 1.4) * 10007 + Math.round(z / 1.4);
        var v = H[k];
        if (v === undefined) { v = T.heightAt(x, z); if ((H.__n = (H.__n || 0) + 1) < 1400) H[k] = v; }
        return v;
      };
    } else if (dom === 'kang') {
      var K = ctx.K, HK = {};
      if (!K || !K.groundLocal) { G.mesh.count = 0; G.count = 0; return; }
      ctx.khAt = function (wx, wz) {
        var lx = wx - K.x, lz = wz - K.z;
        var k = Math.round(lx / 1.2) * 10007 + Math.round(lz / 1.2);
        var v = HK[k];
        if (v === undefined) { v = K.groundLocal(lx, lz); if (v === null) v = -99; if ((HK.__n = (HK.__n || 0) + 1) < 1400) HK[k] = v; }
        return v < -50 ? null : v;
      };
    }
    var groundFn = dom === 'kang' ? kangGround : (dom === 'sky' ? skyGround : mainGround);


    // R95：0.40m 网格扫描 + 近处高密度，按「距离 + 抖动」升序撒草，预算满只裁最外圈，
    // 彻底去掉旧版「全图随机抽稀」造成的稀疏空洞（视觉上就是一簇一簇的草坨）。
    var CELL = 0.40, half = Math.ceil(R / CELL);
    var cells = [];
    for (var ix = -half; ix < half; ix++) {
      for (var iz = -half; iz < half; iz++) {
        var cx = px + (ix + 0.5) * CELL, cz = pz + (iz + 0.5) * CELL;
        var dx = cx - px, dz = cz - pz, d2 = dx * dx + dz * dz;
        if (d2 > R * R) continue;
        var y = groundFn(cx, cz, ctx);
        if (y === null) continue;
        var d = Math.sqrt(d2);
        // 近处更密，远处稍疏（每格 0.16㎡ 的株数）
        var dens = d < 6 ? 6.0 : (d < 12 ? 5.0 : (d < 20 ? 4.0 : 2.6));
        cells.push({ x: cx, z: cz, y: y, n: dens * q.k, d: d, jit: Math.random() * 3.0 });
      }
    }
    cells.sort(function (a, b) { return (a.d + a.jit) - (b.d + b.jit); });

    // 撒草：每格按密度取整+小数概率，格内随机抖动
    // R96：距离分层——< NEAR(14m) 用完整 10 叶真草；14~R 用 5 叶低模草丛；更远（>8m 的格子）额外铺草皮地块，
    // 既让近处有真实草叶层次，也保证远处是「绿油油一片」而不是稀疏黑点/光秃地皮。
    var NEAR = 14, LITE_D = Math.min(R, 46);
    var pts = [], lpts = [], bpts = [], bedSeen = {};
    for (var c = 0; c < cells.length; c++) {
      var cl = cells[c];
      var n = cl.n;
      var cnt = Math.floor(n) + (Math.random() < (n - Math.floor(n)) ? 1 : 0);
      if (cl.d <= NEAR) {
        for (var k = 0; k < cnt && pts.length < max; k++) {
          pts.push({
            x: cl.x + (Math.random() - 0.5) * CELL, y: cl.y, z: cl.z + (Math.random() - 0.5) * CELL,
            rot: Math.random() * 6.283,
            sx: 0.85 + Math.random() * 0.36, sy: 0.85 + Math.random() * 0.36
          });
        }
      } else if (cl.d <= LITE_D) {
        // 远景低模草：每格 1~2 丛（密度随距离递减），预算单独给到 G.liteMax
        var lcnt = cl.d < 26 ? 2 : 1;
        for (var k2 = 0; k2 < lcnt && lpts.length < G.liteMax; k2++) {
          lpts.push({
            x: cl.x + (Math.random() - 0.5) * CELL, y: cl.y, z: cl.z + (Math.random() - 0.5) * CELL,
            rot: Math.random() * 6.283,
            sx: 1.1 + Math.random() * 0.5, sy: 0.9 + Math.random() * 0.4
          });
        }
      }
      // 草皮地块：18m 外按粗网格（1.5m）铺草皮块——比逐 0.4m 格省一大半实例
      // R101：用户「走着走着这种素草皮还是会出现」——之前 8m 外就铺绿板，近处只有稀疏草叶，
      // 绿板边缘裸露成一块光秃秃的素草皮。推到 18m（此时低模草已经很密），近中景都是真草叶。
      if (cl.d > 18 && bpts.length < (G.bedMax || 4000)) {
        var gx = Math.round(cl.x / 1.5), gz = Math.round(cl.z / 1.5);
        var kkey = 'b' + gx + '_' + gz;
        if (!bedSeen[kkey]) {
          bedSeen[kkey] = 1;
          bpts.push({ x: (gx + 0.5) * 1.5, y: cl.y + 0.004, z: (gz + 0.5) * 1.5, rot: 0, sx: 1.62, sy: 1.62 });
        }
      }
    }
    for (var m = 0; m < pts.length; m++) {
      var p = pts[m];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.set(p.sx, p.sy, p.sx);
      dummy.updateMatrix();
      G.mesh.setMatrixAt(m, dummy.matrix);
    }
    G.mesh.count = pts.length; G.count = pts.length;
    G.mesh.instanceMatrix.needsUpdate = true;
    if (G.lmesh) {
      for (var m2 = 0; m2 < lpts.length; m2++) {
        var q = lpts[m2];
        dummy.position.set(q.x, q.y, q.z);
        dummy.rotation.set(0, q.rot, 0);
        dummy.scale.set(q.sx, q.sy, q.sx);
        dummy.updateMatrix();
        G.lmesh.setMatrixAt(m2, dummy.matrix);
      }
      G.lmesh.count = lpts.length;
      G.lmesh.instanceMatrix.needsUpdate = true;
      // 低模草用同一份摆动/踩踏 shader（共享 uniforms），不会静止发死
      if (G.liteMat && G.liteMat.onBeforeCompile === G.mat.onBeforeCompile) { /* noop: 共享 */ }
    }
    if (G.bed) {
      for (var m3 = 0; m3 < bpts.length; m3++) {
        var bq = bpts[m3];
        dummy.position.set(bq.x, bq.y, bq.z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);   // 贴地平面
        dummy.rotation.z = bq.rot;
        dummy.scale.set(bq.sx, bq.sy, 1);
        dummy.updateMatrix();
        G.bed.setMatrixAt(m3, dummy.matrix);
      }
      G.bed.count = bpts.length;
      G.bed.instanceMatrix.needsUpdate = true;
    }
    G._cells = cells.length; G._lite = lpts.length; G._bed = bpts.length;
    G._ms = performance.now() - t0;
  }

  G.build = function (px, pz) {
    // 兼容旧接口：不传 dom 时按位置自动判断
    var P = XF.player, dom = 'main';
    var K = XF.world.kangdao, S = XF.world.skycity;
    if (K && K.contains && K.contains(px, pz)) dom = 'kang';
    else if (S && S.contains && S.contains(px, pz) && P && P.y > 150) dom = 'sky';
    build(px, pz, dom);
  };

  G.update = function (dt, elapsed) {
    var E = XF.engine, P = XF.player;
    if (!E || !E.scene || !P) return;
    if (!G.on) return;
    if (G.uTime) G.uTime.value = elapsed || 0;
    if (G.uWet) G.uWet.value = Math.min(1, Math.max(0, (XF.clock && XF.clock.wet) || 0));
    if (!G.mesh) init(E.scene);
    if (!G.mesh) return;
    // 城市草坪 / 路沿绿化带在 city 建完后统一接入（只接一次）
    if (!G._linked && XF.world.city && XF.world.city.lawns) {
      for (var li = 0; li < XF.world.city.lawns.length; li++) G.addRect(XF.world.city.lawns[li]);
      // R97：住宅/公园草坪矩形（home.js 建的，早于 grass 接线，所以先排进 homeLawns 队列）
      if (XF.world.homeLawns) { for (var hj = 0; hj < XF.world.homeLawns.length; hj++) G.addRect(XF.world.homeLawns[hj]); XF.world.homeLawns.length = 0; }
      G._needBuild = true;
      // R89：parks 是大范围区域矩形（含铺装/广场/水池），不再整块登记为草坪；
      // 真实草坪来自 lawnRect() 写入 city.lawns 的矩形 + 草坪 pad，避免草长到铺装上。
      G._linked = true;
    }
    // 天空王国新城两侧绿带
    if (!G._linkedSky && XF.world.skycity && XF.world.skycity.x) {
      var SK = XF.world.skycity;
      [-1, 1].forEach(function (sd) {
        G.addRect({ x0: SK.x + sd * 30 - 12.6, x1: SK.x + sd * 30 + 12.6, z0: SK.z + 92, z1: SK.z + 318, y: SK.y + 0.045, kind: 'sky' });
      });
      G._linkedSky = true;
    }
    var px = P.x, pz = P.z;
    if (XF.world.interiors && XF.world.interiors.current) { G.mesh.visible = false; if (G.lmesh) G.lmesh.visible = false; if (G.bed) G.bed.visible = false; return; }
    var inMain = !(px < -1500 || px > 1500 || pz < -1050 || pz > 1500);
    var K = XF.world.kangdao, S = XF.world.skycity;
    var inK = !!(K && K.contains && K.contains(px, pz));
    var inS = !!(S && S.contains && S.contains(px, pz) && P.y > 150 && P.y < 4000);
    if (!inMain && !inK && !inS) { G.mesh.visible = false; if (G.lmesh) G.lmesh.visible = false; if (G.bed) G.bed.visible = false; return; }
    G.mesh.visible = true; if (G.lmesh) G.lmesh.visible = true; if (G.bed) G.bed.visible = true;
    var dom = inK ? 'kang' : (inS ? 'sky' : 'main');
    // 走动 14m 重建一次；切域（主岛↔康岛↔天空）立即重建
    // R101：阈值 10m→14m（用户「很多草特别卡」），重建频率降 30%，草范围边缘仍被低模草/草皮毯盖住
    var dx = px - G._lx, dz = pz - G._lz;
    if (!G._built || G._needBuild || G._dom !== dom || dx * dx + dz * dz > 196) { G._needBuild = false; G._dom = dom; build(px, pz, dom); }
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
