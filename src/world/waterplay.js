/* 小方趣生活 · 水域系统（waterplay.js）
 * 1) 真泳池：池壁 / 池底 / 池边压顶 / 不锈钢扶梯 / 泳道线 / 深水标尺 —— 全部真挖坑（坑底参与碰撞支撑）
 * 2) 游泳状态：入水自动切换、浮力上浮、空格下潜、扶梯边空格上岸（player.js 调用 probe/floorAt）
 * 3) 海水：近岸浅海可下海游泳（离岸太远仍会被浪推回）
 * 4) 方岛全民游泳馆（R67 改为室内恒温馆：屋面天窗 + 通长玻璃带 + 刷卡闸机 + 更衣室，深水区/浅水区/看台）
 * 5) 浪花粒子池：游泳、船只尾迹共用（单 draw call）
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;
  var W = {
    bodies: [], waters: [], swimmers: [], parts: null, partData: [], _seaCache: null,
    stats: { pools: 0, bodies: 0 }
  };
  XF.world.water = W;

  function std(c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.7 : r, metalness: m || 0 }); }
  function bx(g, w, h, d, x, y, z, mat) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z); m.castShadow = false; m.receiveShadow = true; g.add(m); return m;
  }

  // ---------- 水体登记 ----------
  W.add = function (b) {
    b.x0 = Math.min(b.x0, b.x1); b.z0 = Math.min(b.z0, b.z1);
    W.bodies.push(b); W.stats.bodies++;
    return b;
  };
  W.floorAt = function (x, z) {
    for (var i = 0; i < W.bodies.length; i++) {
      var b = W.bodies[i];
      if (b.sea) continue;
      if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return b.frozen ? b.surface + 0.05 : b.floor;
    }
    return null;
  };
  W.iceAt = function (x, z) {
    for (var i = 0; i < W.bodies.length; i++) {
      var b = W.bodies[i];
      if (b.frozen && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return true;
    }
    return false;
  };
  W.probe = function (x, z, y) {
    for (var i = 0; i < W.bodies.length; i++) {
      var b = W.bodies[i];
      if (b.sea || b.frozen) continue;
      if (x > b.x0 - 0.1 && x < b.x1 + 0.1 && z > b.z0 - 0.1 && z < b.z1 + 0.1) {
        if (y < b.surface + 0.06 && y > b.floor - 0.9) return b;
      }
    }
    // 近岸浅海：离岸 60m 内、海床 -0.5 ~ -6m 可游泳
    var T = XF.world.terrain;
    if (T && T.heightAt && x > -1500 && x < 1500 && z > -1100 && z < 1500) {
      var h = T.heightAt(x, z), sea = (T.SEA_Y === undefined ? -1.05 : T.SEA_Y);
      if (h < sea - 0.28 && h > sea - 6.0 && y < sea + 0.02 && y > h - 0.9) {
        var c = W._seaCache;
        if (!c) c = W._seaCache = { sea: true };
        c.surface = sea; c.floor = h;
        return c;
      }
    }
    return null;
  };

  // ---------- 水面材质 ----------
  function waterMat() {
    var mat = new THREE.ShaderMaterial({
      transparent: true, fog: false, side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uSun: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, uNight: { value: 0 } },
      vertexShader: [
        '#include <common>',
        '#include <logdepthbuf_pars_vertex>',
        'uniform float uTime; varying vec3 vW; varying vec2 vUv;',
        'void main(){ vUv=uv; vec3 p=position;',
        ' p.y += sin(p.x*1.7+uTime*1.3)*0.018 + cos(p.z*2.3+uTime*1.05)*0.016;',
        ' vec4 wp=modelMatrix*vec4(p,1.0); vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp;',
        '#include <logdepthbuf_vertex>',
        '}'
      ].join('\n'),
      fragmentShader: [
        '#include <common>',
        '#include <logdepthbuf_pars_fragment>',
        'uniform float uTime; uniform vec3 uSun; uniform float uNight; varying vec3 vW; varying vec2 vUv;',
        'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
        'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
        'void main(){',
        '#include <logdepthbuf_fragment>',
        ' float t=uTime*0.5; vec2 p=vW.xz*0.5;',
        ' float ca=noise(p*1.4+vec2(t,0.7*t))-0.5; float cb=noise(p*1.4+vec2(-0.6*t,t)+9.0)-0.5;',
        ' vec3 n=normalize(vec3(ca*0.8,1.0,cb*0.8));',
        ' vec3 V=normalize(cameraPosition-vW);',
        ' float fres=pow(1.0-max(dot(n,V),0.0),2.6);',
        ' float caust=noise(vW.xz*1.05+vec2(t*0.6,-t*0.5)+ca*1.6);',
        ' caust=smoothstep(0.56,0.92,caust);',
        ' vec3 deep=vec3(0.02,0.30,0.48), shallow=vec3(0.16,0.66,0.82);',
        ' vec3 col=mix(deep,shallow,0.5+0.3*ca)+caust*vec3(0.22,0.38,0.36)*(0.35+0.65*(1.0-uNight));',
        ' vec3 H=normalize(V+normalize(uSun)); float spec=pow(max(dot(n,H),0.0),160.0);',
        ' col+=spec*vec3(1.0,0.96,0.86)*1.5*(1.0-uNight);',
        ' col=mix(col,vec3(0.62,0.8,0.92),fres*0.55);',
        ' col+=uNight*vec3(0.07,0.13,0.2);',
        ' gl_FragColor=vec4(col,0.84);',
        '}'
      ].join('\n')
    });
    W.waters.push(mat);
    return mat;
  }

  // ---------- 泳池建造 ----------
  // opts: {cx,cz,w,d,surface,deck,depth,ox,oz,ladders:[{side,off}], private:bool, name}
  W.buildPool = function (parent, o) {
    o = o || {};
    var ox = o.ox || 0, oz = o.oz || 0;
    var w = o.w, d = o.d, cx = o.cx, cz = o.cz;
    var surface = o.surface === undefined ? 0.32 : o.surface;
    var deck = o.deck === undefined ? surface + 0.16 : o.deck;
    var floor = surface - (o.depth === undefined ? 1.6 : o.depth);
    var g = new THREE.Group(); g.name = o.name || 'pool'; parent.add(g);
    var tile = o.tile || std(0xd8eef3, 0.22, 0.05);
    var tileDeep = o.tileDeep || std(0xb9dce6, 0.26, 0.08);
    var coping = o.copingMat || std(0xf2f1ea, 0.55, 0.04);
    var x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    // 池底（带一点池底马赛克色差）
    bx(g, w, 0.16, d, cx, floor - 0.16, cz, tileDeep);
    // 池壁（内侧四片，从池底到压顶下沿）
    var wallH = (deck - 0.06) - floor;
    bx(g, 0.28, wallH, d, x0 + 0.14, floor, cz, tile);
    bx(g, 0.28, wallH, d, x1 - 0.14, floor, cz, tile);
    bx(g, w - 0.56, wallH, 0.28, cx, floor, z0 + 0.14, tile);
    bx(g, w - 0.56, wallH, 0.28, cx, floor, z1 - 0.14, tile);
    // 压顶（真正高出台面的池边石）
    var cpW = 0.52, cpH = 0.16;
    bx(g, w + cpW * 2, cpH, cpW, cx, deck - 0.05, z0 - cpW / 2, coping);
    bx(g, w + cpW * 2, cpH, cpW, cx, deck - 0.05, z1 + cpW / 2, coping);
    bx(g, cpW, cpH, d, x0 - cpW / 2, deck - 0.05, cz, coping);
    bx(g, cpW, cpH, d, x1 + cpW / 2, deck - 0.05, cz, coping);
    // 池壁马赛克腰线（水下 0.5m 一圈深色线，泳池辨识度）
    var lineMat = std(0x2f7f96, 0.3);
    bx(g, w - 0.3, 0.1, 0.1, cx, surface - 0.55, z0 + 0.3, lineMat);
    bx(g, w - 0.3, 0.1, 0.1, cx, surface - 0.55, z1 - 0.3, lineMat);
    bx(g, 0.1, 0.1, d - 0.3, x0 + 0.3, surface - 0.55, cz, lineMat);
    bx(g, 0.1, 0.1, d - 0.3, x1 - 0.3, surface - 0.55, cz, lineMat);
    // 水面
    var geo = new THREE.PlaneGeometry(w - 0.24, d - 0.24, Math.min(40, Math.max(8, Math.round(w / 2))), Math.min(30, Math.max(6, Math.round(d / 2))));
    geo.rotateX(-Math.PI / 2);
    var mat = waterMat();
    var water = new THREE.Mesh(geo, mat);
    water.position.set(cx, surface, cz); water.renderOrder = 2; g.add(water);
    // 池壁碰撞（水下挡人，水面上不挡——保证能直接跳进池）
    var colMax = surface + 0.04;
    XF.world.addBox(x0 + 0.15 + ox, cz + oz, 0.3, d, floor - 0.2, colMax, 'pool_wall');
    XF.world.addBox(x1 - 0.15 + ox, cz + oz, 0.3, d, floor - 0.2, colMax, 'pool_wall');
    XF.world.addBox(cx + ox, z0 + 0.15 + oz, w, 0.3, floor - 0.2, colMax, 'pool_wall');
    XF.world.addBox(cx + ox, z1 - 0.15 + oz, w, 0.3, floor - 0.2, colMax, 'pool_wall');
    // 登记水体 + 支撑坑底
    var body = W.add({
      pool: true, name: o.name || '泳池', x0: x0 + ox, x1: x1 + ox, z0: z0 + oz, z1: z1 + oz,
      surface: surface, floor: floor, mat: mat, ladder: null, world: { ox: ox, oz: oz }
    });
    // 扶梯（真实可爬：空格上岸）
    var lads = o.ladders || [{ side: 'S', off: 0 }];
    lads.forEach(function (L, li) {
      var side = L.side || 'S', off = L.off || 0;
      var lx, lz, outX = 0, outZ = 0.95;
      if (side === 'S') { lx = cx + off; lz = z1 + 0.05; outZ = 0.95; }
      else if (side === 'N') { lx = cx + off; lz = z0 - 0.05; outZ = -0.95; }
      else if (side === 'E') { lx = x1 + 0.05; lz = cz + off; outX = 0.95; outZ = 0; }
      else { lx = x0 - 0.05; lz = cz + off; outX = -0.95; outZ = 0; }
      var rail = std(0xdfe6ea, 0.25, 0.85);
      var ry = (side === 'S' || side === 'N') ? 0 : Math.PI / 2;
      var odir = outZ !== 0 ? outZ : outX;
      var lg = new THREE.Group(); lg.position.set(lx, 0, lz); lg.rotation.y = ry; g.add(lg);
      [-0.42, 0.42].forEach(function (rx) {
        // 立柱：从池底一直伸到压顶上方
        var h = deck + 0.95 - floor;
        var m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, h, 8), rail);
        m.position.set(rx, floor + h / 2, 0); lg.add(m);
        // 顶部弯把
        var top = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 8), rail);
        top.rotation.x = Math.PI / 2; top.position.set(rx, deck + 0.92, (odir > 0 ? 0.2 : -0.2)); lg.add(top);
      });
      // 水下踏步（三级，看得见也踩得住）
      for (var st = 0; st < 3; st++) {
        var sy = surface - 0.28 - st * 0.34;
        bx(lg, 0.86, 0.09, 0.34, 0, sy, (odir > 0 ? -0.18 : 0.18) - st * 0.12, std(0xeef3f5, 0.4, 0.2));
      }
      var lad = { x: lx + ox, z: lz + oz, y: deck + 0.06, outX: outX, outZ: outZ };
      if (!body.ladder) body.ladder = lad;
    });
    // 池边平台（可选）
    if (o.deckSlab !== false) {
      var padW = o.deckW || (w + 10), padD = o.deckD || (d + 10);
      var padX0 = cx - padW / 2 + ox, padX1 = cx + padW / 2 + ox, padZ0 = cz - padD / 2 + oz, padZ1 = cz + padD / 2 + oz;
      if (o.deckSlab === true) {
        bx(g, padW, 0.3, padD, cx, 0.02, cz, o.deckMat || std(0xe4e0d6, 0.8));
      }
      XF.world.addPad(padX0, padX1, padZ0, padZ1, o.deckPadY === undefined ? deck : o.deckPadY, 'pool_deck');
    }
    W.stats.pools++;
    return { group: g, mat: mat, body: body };
  };

  // 圆形平台中间挖出矩形洞（康岛中央泳池用）：ExtrudeGeometry 一次成型
  W.ringDeck = function (parent, o) {
    var sh = new THREE.Shape();
    sh.absarc(0, 0, o.r, 0, Math.PI * 2, false);
    var h = new THREE.Path();
    var x0 = o.hole.x0 - o.cx, x1 = o.hole.x1 - o.cx, z0 = o.hole.z0 - o.cz, z1 = o.hole.z1 - o.cz;
    h.moveTo(x0, -z0); h.lineTo(x1, -z0); h.lineTo(x1, -z1); h.lineTo(x0, -z1); h.closePath();
    sh.holes.push(h);
    var geo = new THREE.ExtrudeGeometry(sh, { depth: o.thickness || 0.24, bevelEnabled: false, curveSegments: 56 });
    geo.rotateX(-Math.PI / 2);
    var m = new THREE.Mesh(geo, o.mat || std(0xe9e2d2, 0.7));
    m.position.set(o.cx, (o.top || 1.06) - (o.thickness || 0.24), o.cz);
    m.receiveShadow = true; parent.add(m);
    return m;
  };

  // ---------- 结冰（冬季）：水面换成带裂纹的冰面，可在上面走、会打滑 ----------
  var ICE_TEX = null;
  function iceTex() {
    if (ICE_TEX) return ICE_TEX;
    ICE_TEX = U.tex(U.canvas(256, 256, function (c) {
      var g = c.createLinearGradient(0, 0, 256, 256);
      g.addColorStop(0, '#e8f4fb'); g.addColorStop(0.5, '#cfe6f2'); g.addColorStop(1, '#e4f1f8');
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
      c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2;
      var sd = 4321;
      function rr() { sd = (sd * 1664525 + 1013904223) & 0x7fffffff; return sd / 0x7fffffff; }
      for (var i = 0; i < 18; i++) {
        var x = rr() * 256, y = rr() * 256;
        c.beginPath(); c.moveTo(x, y);
        for (var k = 0; k < 4; k++) { x += (rr() - 0.5) * 90; y += (rr() - 0.5) * 90; c.lineTo(x, y); }
        c.strokeStyle = 'rgba(150,190,215,' + (0.25 + rr() * 0.35).toFixed(2) + ')'; c.stroke();
      }
      c.fillStyle = 'rgba(255,255,255,0.18)';
      for (var s = 0; s < 40; s++) c.fillRect(rr() * 256, rr() * 256, 12 + rr() * 30, 3 + rr() * 6);
    }));
    ICE_TEX.wrapS = ICE_TEX.wrapT = THREE.RepeatWrapping;
    return ICE_TEX;
  }
  W.setFrozen = function (f) {
    for (var i = 0; i < W.bodies.length; i++) {
      var b = W.bodies[i];
      if (b.sea || !b.pool) continue;
      b.frozen = !!f;
      if (!f) { if (b.ice) b.ice.visible = false; continue; }
      if (!b.ice) {
        var w = b.x1 - b.x0, d = b.z1 - b.z0;
        var g = new THREE.PlaneGeometry(w - 0.3, d - 0.3);
        g.rotateX(-Math.PI / 2);
        var uv = g.attributes.uv;
        for (var u = 0; u < uv.count; u++) uv.setXY(u, uv.getX(u) * w / 3.2, uv.getY(u) * d / 3.2);
        var mat = new THREE.MeshStandardMaterial({
          map: iceTex(), color: 0xeaf6ff, roughness: 0.14, metalness: 0.06,
          transparent: true, opacity: 0.94, envMapIntensity: 1.6
        });
        var m = new THREE.Mesh(g, mat);
        m.position.set((b.x0 + b.x1) / 2, b.surface + 0.035, (b.z0 + b.z1) / 2);
        m.renderOrder = 3;
        if (XF.engine && XF.engine.scene) XF.engine.scene.add(m);
        b.ice = m;
      }
      b.ice.visible = true;
    }
  };

  // ---------- 浪花粒子（单 Points） ----------
  W.initParts = function (scene) {
    if (W.parts) return;
    var N = 260;
    var pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N);
    for (var i = 0; i < N; i++) { pos[i * 3 + 1] = -999; siz[i] = 0; }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('psize', new THREE.BufferAttribute(siz, 1));
    var cv = U.canvas(32, 32, function (ctx) {
      var g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(226,246,255,0.65)'); g.addColorStop(1, 'rgba(200,236,250,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(16, 16, 15, 0, Math.PI * 2); ctx.fill();
    });
    var mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uMap: { value: U.tex(cv) } },
      vertexShader: 'attribute float psize; varying vec3 vC; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=psize*300.0/max(1.0,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D uMap; varying vec3 vC; void main(){ vec4 t=texture2D(uMap,gl_PointCoord); if(t.a<0.02) discard; gl_FragColor=vec4(vC,t.a); }',
      vertexColors: true
    });
    var pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false; pts.renderOrder = 6;
    scene.add(pts);
    W.parts = { mesh: pts, geo: geo, N: N, cursor: 0, vel: new Float32Array(N * 3), life: new Float32Array(N) };
    for (var j = 0; j < N; j++) W.partData.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 0.1 });
  };
  W.splash = function (x, y, z, n, power) {
    if (!W.parts) return;
    power = power || 1;
    for (var k = 0; k < n; k++) {
      var i = W.parts.cursor++ % W.parts.N;
      var p = W.partData[i];
      p.x = x + (Math.random() - 0.5) * 0.5 * power;
      p.y = y + Math.random() * 0.12;
      p.z = z + (Math.random() - 0.5) * 0.5 * power;
      p.vx = (Math.random() - 0.5) * 1.8 * power;
      p.vy = (1.0 + Math.random() * 1.8) * power;
      p.vz = (Math.random() - 0.5) * 1.8 * power;
      p.max = p.life = 0.45 + Math.random() * 0.45;
      p.size = (0.045 + Math.random() * 0.075) * (0.7 + power * 0.4);
    }
  };
  function updateParts(dt) {
    if (!W.parts) return;
    var pos = W.parts.geo.attributes.position.array, col = W.parts.geo.attributes.color.array, siz = W.parts.geo.attributes.psize.array;
    for (var i = 0; i < W.parts.N; i++) {
      var p = W.partData[i];
      if (p.life > 0) {
        p.life -= dt;
        p.vy -= 9.8 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < -2) p.life = 0;
      }
      var a = p.life > 0 ? Math.min(1, p.life / (p.max * 0.6)) : 0;
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.life > 0 ? p.y : -999; pos[i * 3 + 2] = p.z;
      col[i * 3] = 0.86; col[i * 3 + 1] = 0.95; col[i * 3 + 2] = 1.0;
      siz[i] = p.size * a;
    }
    W.parts.geo.attributes.position.needsUpdate = true;
    W.parts.geo.attributes.color.needsUpdate = true;
    W.parts.geo.attributes.psize.needsUpdate = true;
  }

  // ---------- 泳客 NPC ----------
  var SWIM_COLORS = [0x18c4e8, 0xf0a35e, 0x7fd6a8, 0xe27a9a, 0x8fa8f0, 0xf3d06a, 0x6fd0c0, 0xe08a6a];
  var _swId = 0;
  function addSwimmer(scene, body, laneZ, speed, phase, scale) {
    try {
      var col = SWIM_COLORS[_swId % SWIM_COLORS.length];
      var a = new XF.actors.FangActor({ name: '泳客', color: col, scale: scale || (0.9 + Math.random() * 0.18) });
      var cx = (body.x0 + body.x1) / 2;
      var rec = XF.actors.npc.spawn(scene, 'wp_sw_' + (_swId++), cx, laneZ, {
        actor: a, y: body.surface - 0.66, noLabel: true, hidden: false
      });
      rec.manual = true; rec.followY = false; rec.swim = true;
      rec._sw = { body: body, laneZ: laneZ, speed: speed, t: phase, dir: Math.random() > 0.5 ? 1 : -1 };
      W.swimmers.push(rec);
    } catch (e) { console.warn('[waterplay] swimmer', e); }
  }

  function buildAquaticCenter(scene) {
    var M = XF.world.mats;
    var cx = -70, cz = 197;
    var root = new THREE.Group(); root.name = 'waterplay'; scene.add(root);
    var deckTop = 0.34;
    var deckMat = std(0xe9e5d9, 0.78, 0.03);
    var edgeMat = std(0xcfc9bb, 0.7);
    // 主平台：中间真挖洞（主池 50×21 + 儿童池 12×8），不再是整块水泥板盖在水上
    var DX0 = cx - 39, DX1 = cx + 39, DZ0 = cz - 29, DZ1 = cz + 29;
    var PX0 = (cx - 6) - 25, PX1 = (cx - 6) + 25, PZ0 = (cz + 2) - 10.5, PZ1 = (cz + 2) + 10.5;
    var KX0 = cx + 19, KX1 = cx + 31, KZ0 = cz + 17, KZ1 = cz + 25;
    function deckBox(x0, x1, z0, z1) {
      var w = x1 - x0, d = z1 - z0;
      if (w <= 0.05 || d <= 0.05) return;
      bx(root, w, 0.34, d, (x0 + x1) / 2, 0, (z0 + z1) / 2, deckMat);
    }
    deckBox(DX0, PX0, DZ0, DZ1);            // 西
    deckBox(PX1, DX1, DZ0, DZ1);            // 东（儿童池再切洞）
    deckBox(PX0, PX1, DZ0, PZ0);            // 北
    deckBox(PX0, PX1, PZ1, DZ1);            // 南
    // 东块被儿童池占用：拆成四块
    deckBox(PX1, KX0, DZ0, DZ1);
    deckBox(KX1, DX1, DZ0, DZ1);
    deckBox(KX0, KX1, DZ0, KZ0);
    deckBox(KX0, KX1, KZ1, DZ1);
    XF.world.addPad(cx - 39, cx + 39, cz - 29, cz + 29, deckTop, 'aquatic_deck');
    // 外围矮墙 + 绿篱（留南侧入口）
    var hedge = std(0x4e7c3c, 0.95);
    bx(root, 78, 0.55, 0.5, cx, deckTop, cz - 29, edgeMat);
    bx(root, 78, 0.55, 0.5, cx, deckTop, cz + 29, edgeMat);
    bx(root, 0.5, 0.55, 58, cx - 39, deckTop, cz, edgeMat);
    bx(root, 0.5, 0.55, 58, cx + 39, deckTop, cz, edgeMat);
    bx(root, 70, 0.75, 1.1, cx, deckTop + 0.4, cz + 29.6, hedge);
    bx(root, 1.1, 0.75, 56, cx - 39.6, deckTop + 0.4, cz, hedge);
    bx(root, 1.1, 0.75, 56, cx + 39.6, deckTop + 0.4, cz, hedge);
    XF.world.addBox(cx, cz + 29.2, 78, 0.8, 0, deckTop + 1.2, 'aquatic_wall');
    XF.world.addBox(cx - 39.2, cz, 0.8, 58, 0, deckTop + 1.2, 'aquatic_wall');
    XF.world.addBox(cx + 39.2, cz, 0.8, 58, 0, deckTop + 1.2, 'aquatic_wall');
    // 主池 50 × 21（8 泳道）
    var main = W.buildPool(root, {
      cx: cx - 6, cz: cz + 2, w: 50, d: 21, surface: 0.44, deck: 0.36, depth: 2.05,
      deckSlab: false, deckPadY: 0.34,
      ladders: [{ side: 'S', off: -20 }, { side: 'S', off: 20 }, { side: 'N', off: -20 }, { side: 'N', off: 20 }],
      name: 'aquatic_main'
    });
    // 儿童池
    var kids = W.buildPool(root, {
      cx: cx + 25, cz: cz + 21, w: 12, d: 8, surface: 0.42, deck: 0.36, depth: 0.72,
      deckSlab: false, ladders: [{ side: 'W', off: 0 }], name: 'aquatic_kids'
    });
    // 泳道线（7 条分隔 8 道）
    (function () {
      var geos = [], x0 = (cx - 6) - 25, x1 = (cx - 6) + 25;
      var z0 = (cz + 2) - 10.5;
      var cols = [0x2f7f96, 0xf2f4f0, 0xe0584c, 0xf3c34e];
      for (var l = 1; l < 8; l++) {
        var lz = z0 + l * (21 / 8);
        for (var s = 0; s < 25; s++) {
          var seg = (x1 - x0) / 25, gx = x0 + seg * (s + 0.5);
          var g = new THREE.BoxGeometry(seg - 0.06, 0.09, 0.09);
          g.translate(gx, 0.47, lz);
          var c = new THREE.Color(cols[(s + l) % cols.length]);
          var n = g.attributes.position.count, arr = new Float32Array(n * 3);
          for (var vi = 0; vi < n; vi++) { arr[vi * 3] = c.r; arr[vi * 3 + 1] = c.g; arr[vi * 3 + 2] = c.b; }
          g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
          geos.push(g);
        }
      }
      if (geos.length) {
        var mesh = new THREE.Mesh(U.mergeGeoms(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
        root.add(mesh); geos.forEach(function (gg) { gg.dispose(); });
      }
    })();
    // 出发台（池西端 8 个）
    var blockMat = std(0xf4f4f0, 0.5);
    for (var b = 0; b < 8; b++) {
      var bz = (cz + 2) - 10.5 + (b + 0.5) * (21 / 8);
      bx(root, 1.1, 0.42, 0.9, (cx - 6) - 26.1, 0.42, bz, blockMat);
      bx(root, 0.9, 0.06, 0.7, (cx - 6) - 26.1, 0.84, bz, std(0x2f7f96, 0.5));
    }
    // 看台（北侧 5 级）
    for (var s2 = 0; s2 < 5; s2++) {
      var sh2 = 0.42 + s2 * 0.34;
      bx(root, 34, 0.34, 1.5, cx - 6, sh2 - 0.34, cz - 23.2 - s2 * 1.5, std(0xd8d3c8, 0.8));
      XF.world.addBox(cx - 6, cz - 23.2 - s2 * 1.5, 34, 1.5, 0, sh2, 'aquatic_step');
      // 座垫
      bx(root, 33, 0.06, 0.5, cx - 6, sh2, cz - 23.5 - s2 * 1.5, std(0x5b8fa8, 0.7));
    }
    // 更衣室 / 售票（东南角小屋）—— R71：改为可推门进入的实体房间（门朝南，正对入口闸机）
    var house = std(0xf2efe6, 0.85);
    var hx0 = cx + 20, hx1 = cx + 36, hz0 = cz - 27, hz1 = cz - 17; // 16 × 10
    var hh = 3.2, hxM = cx + 28, hzM = cz - 22;
    var doorL = hxM - 1.4, doorR = hxM + 1.4, doorH = 2.35;
    var paneMat2 = XF.world.glass.mat('pane');
    bx(root, 16.6, 0.24, 10.6, hxM, deckTop + hh, hzM, std(0xd9d2c4, 0.7));
    bx(root, 16, hh, 0.36, hxM, deckTop, hz0 + 0.18, house);
    bx(root, 0.36, hh, 10, hx0 + 0.18, deckTop, hzM, house);
    bx(root, 0.36, hh, 10, hx1 - 0.18, deckTop, hzM, house);
    bx(root, doorL - hx0, hh, 0.36, (hx0 + doorL) / 2, deckTop, hz1 - 0.18, house);
    bx(root, hx1 - doorR, hh, 0.36, (doorR + hx1) / 2, deckTop, hz1 - 0.18, house);
    bx(root, doorR - doorL, hh - doorH, 0.36, hxM, deckTop + doorH, hz1 - 0.18, house);
    bx(root, 5.4, 1.1, 0.08, (hx0 + doorL) / 2, deckTop + 1.55, hz1 - 0.02, paneMat2);
    bx(root, 5.4, 1.1, 0.08, (doorR + hx1) / 2, deckTop + 1.55, hz1 - 0.02, paneMat2);
    XF.world.addBox(hxM, hz0 + 0.18, 16, 0.36, deckTop, deckTop + hh, 'aquatic_house');
    XF.world.addBox(hx0 + 0.18, hzM, 0.36, 10, deckTop, deckTop + hh, 'aquatic_house');
    XF.world.addBox(hx1 - 0.18, hzM, 0.36, 10, deckTop, deckTop + hh, 'aquatic_house');
    XF.world.addBox((hx0 + doorL) / 2, hz1 - 0.18, doorL - hx0, 0.36, deckTop, deckTop + hh, 'aquatic_house');
    XF.world.addBox((doorR + hx1) / 2, hz1 - 0.18, hx1 - doorR, 0.36, deckTop, deckTop + hh, 'aquatic_house');
    var t1 = M.textTexture('更衣室 · 淋浴 · 寄存', { w: 512, h: 96, bg: '#1d4a5e', fg: '#eaf7ff', size: 46 });
    var sm = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 0.8), new THREE.MeshBasicMaterial({ map: t1, toneMapped: false }));
    sm.position.set(hxM, deckTop + 2.82, hz1 + 0.02); root.add(sm);
    // 遮阳棚（儿童池边）
    var pole = std(0xcfd6db, 0.4, 0.6);
    [[cx + 16, cz + 21], [cx + 32, cz + 21], [cx + 16, cz + 26], [cx + 32, cz + 26]].forEach(function (p) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 8), pole);
      m.position.set(p[0], deckTop + 1.5, p[1]); root.add(m);
    });
    bx(root, 17.5, 0.12, 6.2, cx + 24, deckTop + 3.0, cz + 23.5, std(0xf4f1e8, 0.6));
    // 救生员椅（2 座）
    [[cx - 31, cz + 2], [cx + 17, cz + 2]].forEach(function (p) {
      bx(root, 1.4, 2.2, 1.4, p[0], 0.34, p[1], std(0xf2e6cf, 0.8));
      bx(root, 1.5, 0.5, 1.5, p[0], 2.54, p[1], std(0xf2e6cf, 0.8));
      XF.world.addBox(p[0], p[1], 1.4, 1.4, 0, 2.6, 'aquatic_chair');
    });
    // 招牌（南入口）
    var t2 = M.textTexture('方岛全民游泳馆 · 50m 标准池', { w: 1024, h: 128, bg: '#14506a', fg: '#f2fbff', size: 58, border: true, borderColor: 'rgba(255,255,255,.7)' });
    var sm2 = new THREE.Mesh(new THREE.PlaneGeometry(22, 2.75), new THREE.MeshBasicMaterial({ map: t2, toneMapped: false }));
    sm2.position.set(cx, 3.8, cz + 29.75); sm2.rotation.y = 0; root.add(sm2);
    var back = new THREE.Mesh(new THREE.PlaneGeometry(22, 2.75), new THREE.MeshBasicMaterial({ map: t2, toneMapped: false }));
    back.position.set(cx, 3.8, cz + 29.7); back.rotation.y = Math.PI; root.add(back);
    // 入口门柱
    [[cx - 11.4], [cx + 11.4]].forEach(function (p) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 3.2, 12), std(0xe6e0d2, 0.6));
      m.position.set(p[0], 1.6, cz + 29.7); root.add(m);
    });
    // 深水标尺（池边）
    for (var dm = 0; dm < 3; dm++) {
      var dt = M.textTexture((1.2 + dm * 0.3).toFixed(1) + 'm', { w: 128, h: 64, bg: '#0f3c50', fg: '#ffffff', size: 40 });
      var dmm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), new THREE.MeshBasicMaterial({ map: dt, toneMapped: false }));
      dmm.position.set(cx - 31.2, 0.7, cz + 4 + dm * 3); dmm.rotation.y = Math.PI / 2; root.add(dmm);
    }
    // ================= R67：室内恒温游泳馆 =================
    // 围护结构：实心底座 + 通长玻璃带 + 上部保温板 + 竖梃；屋顶留 3 道通长天窗；
    // 南侧 22m 宽玻璃门厅 + 5 台刷卡闸机；顶部灯带补光（不投影，室内依旧明亮）。
    var HX0 = DX0 - 0.4, HX1 = DX1 + 0.4, HZ0 = DZ0 - 0.4, HZ1 = DZ1 + 0.4;
    var wallTop = 14.0;
    var wallMat = std(0xe7e3d7, 0.86, 0.02);
    var bandMat = std(0xd3cec1, 0.8, 0.05);
    var tealMat = std(0x2b6b83, 0.62, 0.12);
    var steelMat = std(0x8f989e, 0.5, 0.5);
    var paneMat = (XF.world.glass && XF.world.glass.mat) ? XF.world.glass.mat('thick') : std(0xdfeef4, 0.12, 0.3);
    var lampMat = new THREE.MeshBasicMaterial({ color: 0xfff5e0, toneMapped: false });
    // 一面墙：基座 / 玻璃带 / 横梃 / 上部墙板 / 竖梃，最后整面加碰撞
    function hallWall(x0, x1, z0, z1, alongX) {
      var w = x1 - x0, d = z1 - z0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      bx(root, w, 0.9, d, mx, deckTop, mz, tealMat);
      bx(root, w, 0.16, d, mx, deckTop + 0.9, mz, steelMat);
      bx(root, w, 5.4, d, mx, deckTop + 1.06, mz, paneMat);
      bx(root, w, 0.2, d, mx, deckTop + 6.46, mz, steelMat);
      bx(root, w, 0.42, d, mx, deckTop + 6.66, mz, tealMat);          // 幕墙上方一道深青色饰带
      bx(root, w, wallTop - deckTop - 7.08, d, mx, deckTop + 7.08, mz, wallMat);
      var len = alongX ? w : d, n = Math.max(2, Math.round(len / 4.6));
      for (var mi = 0; mi <= n; mi++) {
        var t = mi / n;
        var lx = alongX ? x0 + w * t : mx, lz = alongX ? mz : z0 + d * t;
        bx(root, alongX ? 0.22 : w + 0.18, 5.5, alongX ? d + 0.18 : 0.22, lx, deckTop + 1.0, lz, steelMat);
      }
      XF.world.addBox(mx, mz, w, d, deckTop, wallTop, 'aquatic_hall');
    }
    hallWall(HX0, HX1, HZ0, HZ0 + 0.6, true);           // 北
    hallWall(HX0, HX0 + 0.6, HZ0, HZ1, false);          // 西
    hallWall(HX1 - 0.6, HX1, HZ0, HZ1, false);          // 东
    // 南墙：中间留 22m 大门，两侧各一段
    hallWall(HX0, cx - 11, HZ1 - 0.6, HZ1, true);
    hallWall(cx + 11, HX1, HZ1 - 0.6, HZ1, true);
    // 门上过梁 + 通高玻璃横窗
    bx(root, 22, wallTop - deckTop - 6.2, 0.6, cx, deckTop + 6.2, HZ1 - 0.3, wallMat);
    bx(root, 20, 0.2, 0.5, cx, deckTop + 5.6, HZ1 - 0.3, steelMat);
    bx(root, 20, 4.2, 0.22, cx, deckTop + 1.2, HZ1 - 0.3, paneMat);
    for (var mg = -10; mg <= 10; mg += 4) bx(root, 0.2, 4.3, 0.3, cx + mg, deckTop + 1.15, HZ1 - 0.3, steelMat);
    // 立面竖向壁柱（每 8m 一根）：把 78m 长的大白墙切成有节奏的板面，不再是一整块哑光色块
    (function () {
      var pilMat = std(0xdfded6, 0.82, 0.06);
      var hP = wallTop - deckTop;
      for (var px4 = HX0 + 4; px4 < HX1; px4 += 8) {
        bx(root, 0.9, hP, 0.55, px4, deckTop, HZ1 + 0.28, pilMat);
      }
      for (var pz4 = HZ0 + 4; pz4 < HZ1; pz4 += 8) {
        bx(root, 0.55, hP, 0.9, HX0 - 0.28, deckTop, pz4, pilMat);
        bx(root, 0.55, hP, 0.9, HX1 + 0.28, deckTop, pz4, pilMat);
      }
      // 檐口压顶
      bx(root, HX1 - HX0 + 1.6, 0.55, 1.0, (HX0 + HX1) / 2, wallTop - 0.2, HZ1 + 0.3, std(0xf1efe8, 0.7));
    })();
    // 屋面（留 3 道天窗）+ 女儿墙
    var skZ = [cz - 19, cz, cz + 19], skW = 4.4;
    var roofMat = std(0xd9dcdb, 0.78, 0.12);
    var zcuts = [[HZ0, skZ[0] - skW / 2]];
    for (var zi = 0; zi < skZ.length - 1; zi++) zcuts.push([skZ[zi] + skW / 2, skZ[zi + 1] - skW / 2]);
    zcuts.push([skZ[2] + skW / 2, HZ1]);
    zcuts.forEach(function (zz) {
      if (zz[1] - zz[0] < 0.2) return;
      bx(root, HX1 - HX0, 0.46, zz[1] - zz[0], (HX0 + HX1) / 2, wallTop, (zz[0] + zz[1]) / 2, roofMat);
    });
    skZ.forEach(function (sz) {
      bx(root, HX1 - HX0 - 2, 0.1, skW, (HX0 + HX1) / 2, wallTop + 0.12, sz, paneMat);
      bx(root, HX1 - HX0 - 2, 0.34, 0.28, (HX0 + HX1) / 2, wallTop + 0.02, sz - skW / 2, steelMat);
      bx(root, HX1 - HX0 - 2, 0.34, 0.28, (HX0 + HX1) / 2, wallTop + 0.02, sz + skW / 2, steelMat);
    });
    // 屋架（看不到外面，但仰头能看到钢梁）
    for (var tz = HZ0 + 3; tz < HZ1; tz += 6.2) {
      bx(root, HX1 - HX0 - 1.2, 0.34, 0.26, (HX0 + HX1) / 2, wallTop - 0.5, tz, steelMat);
    }
    // 室内灯带（自发光，不参与光照计算）
    [-0.4, 0, 0.4].forEach(function (f) {
      bx(root, HX1 - HX0 - 8, 0.16, 0.5, (HX0 + HX1) / 2, wallTop - 1.2, cz + f * 26, lampMat);
    });
    bx(root, 0.5, 0.16, HZ1 - HZ0 - 12, HX0 + 4.5, wallTop - 1.2, cz, lampMat);
    bx(root, 0.5, 0.16, HZ1 - HZ0 - 12, HX1 - 4.5, wallTop - 1.2, cz, lampMat);
    // 入口雨棚 + 门柱
    bx(root, 26, 0.4, 6.2, cx, deckTop + 6.0, HZ1 + 3.0, std(0xe4e0d4, 0.7));
    bx(root, 26.4, 0.18, 6.4, cx, deckTop + 5.84, HZ1 + 3.0, lampMat);
    [-10.5, 10.5].forEach(function (dx2) {
      bx(root, 0.6, 6.0, 0.6, cx + dx2, deckTop, HZ1 + 5.4, std(0xd8d3c6, 0.7));
      XF.world.addBox(cx + dx2, HZ1 + 5.4, 0.6, 0.6, deckTop, deckTop + 6.2, 'aquatic_col');
    });
    // 刷卡闸机（5 台，玻璃挡板 + 绿色读卡灯）
    var gateMat = std(0xc9d1d6, 0.42, 0.55);
    var ledMat = new THREE.MeshBasicMaterial({ color: 0x3ef08e, toneMapped: false });
    for (var gi = 0; gi < 5; gi++) {
      var gx = cx - 8 + gi * 4;
      bx(root, 0.42, 1.1, 1.5, gx, deckTop, HZ1 - 2.4, gateMat);
      bx(root, 0.06, 0.5, 1.2, gx + 0.5, deckTop + 0.55, HZ1 - 2.4, paneMat);
      bx(root, 0.16, 0.1, 0.16, gx, deckTop + 1.12, HZ1 - 1.9, ledMat);
      XF.world.addBox(gx, HZ1 - 2.4, 0.5, 1.5, deckTop, deckTop + 1.15, 'aquatic_gate');
    }
    // 门厅地面 + 门口招牌
    bx(root, 26, 0.06, 6.4, cx, deckTop + 0.02, HZ1 + 3.0, std(0xdcd8cc, 0.7));
    var t3 = M.textTexture('方岛全民游泳馆 · 室内恒温 26℃ · 浅水区 / 深水区', { w: 1024, h: 128, bg: '#0f4055', fg: '#eaf9ff', size: 48, border: true, borderColor: 'rgba(255,255,255,.55)' });
    var sm3 = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.0), new THREE.MeshBasicMaterial({ map: t3, toneMapped: false }));
    sm3.position.set(cx, deckTop + 7.9, HZ1 + 0.32); root.add(sm3);
    // 更衣室内部（储物柜 / 淋浴隔断 / 长凳）—— 刷卡进来先换衣服
    var lockerMat = std(0x9fb2bd, 0.55, 0.35);
    for (var lk = 0; lk < 10; lk++) {
      bx(root, 0.9, 1.9, 0.55, hx0 + 2.2 + lk * 0.95, deckTop, hz0 + 0.72, lockerMat);
    }
    for (var sh3 = 0; sh3 < 4; sh3++) {
      var shz = hz0 + 1.5 + sh3 * 1.55;
      bx(root, 2.2, 2.3, 0.09, hx1 - 1.6, deckTop, shz, std(0xd8e4e9, 0.3, 0.2));
      bx(root, 0.14, 0.12, 0.34, hx1 - 0.85, deckTop + 2.02, shz + 0.775, std(0xaebfc7, 0.4, 0.4));
    }
    bx(root, 6, 0.12, 0.9, hxM - 1.9, deckTop + 0.42, hzM + 0.8, std(0xbfa887, 0.8));
    bx(root, 0.16, 0.42, 0.7, hxM - 4.4, deckTop, hzM + 0.8, std(0x8f989e, 0.5, 0.4));
    bx(root, 0.16, 0.42, 0.7, hxM + 0.6, deckTop, hzM + 0.8, std(0x8f989e, 0.5, 0.4));
    // 池边「浅水区 / 深水区」标识（儿童池 = 浅水区）
    var t4 = M.textTexture('浅水区 0.85m', { w: 512, h: 128, bg: '#1a6f8e', fg: '#ffffff', size: 56 });
    var sm4 = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: t4, toneMapped: false }));
    sm4.position.set(cx + 25, 2.4, cz + 14.9); root.add(sm4);
    var t5 = M.textTexture('深水区 2.05m · 请勿跳水', { w: 512, h: 128, bg: '#a63b2c', fg: '#fff6e8', size: 44 });
    var sm5 = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.6), new THREE.MeshBasicMaterial({ map: t5, toneMapped: false }));
    sm5.position.set(cx - 6, 2.4, cz + 13.4); root.add(sm5);
    // POI + 泳客
    try {
      if (XF.data && XF.data.pois) {
        var has = false;
        for (var pi = 0; pi < XF.data.pois.length; pi++) if (XF.data.pois[pi].id === 'aquatic') has = true;
        if (!has) XF.data.pois.push({
          id: 'aquatic', name: '方岛全民游泳馆', sub: '室内恒温 · 50m 深水区 · 浅水区 · 看台', area: '市中心', x: cx, z: cz, r: 46, kind: 'landmark',
          desc: '八泳道恒温标准池，池边有不锈钢扶梯，池水清得能看到池底马赛克；看台上常有家长和泳客，救生员坐在高椅上。'
        });
      }
    } catch (eP) { }
    var lanes = 8;
    for (var i = 0; i < lanes; i++) {
      var lz = (cz + 2) - 10.5 + (i + 0.5) * (21 / 8);
      addSwimmer(scene, main.body, lz, 0.42 + Math.random() * 0.3, Math.random() * 6.28, 0.95);
    }
    for (var k2 = 0; k2 < 2; k2++) addSwimmer(scene, kids.body, cz + 21 - 2.5 + k2 * 5, 0.3, Math.random() * 6.28, 0.78);
    // 救生员
    try {
      var lg = new XF.actors.FangActor({ name: '救生员', color: 0xe0584c, scale: 1.06 });
      XF.actors.npc.spawn(scene, 'wp_life_1', cx - 31, cz + 2, { actor: lg, y: 2.94, noLabel: false, label: '救生员' });
      var lg2 = new XF.actors.FangActor({ name: '救生员', color: 0xe0584c, scale: 1.02 });
      XF.actors.npc.spawn(scene, 'wp_life_2', cx + 17, cz + 2, { actor: lg2, y: 2.94, noLabel: false, label: '救生员' });
    } catch (eL) { }
    W.aquatic = { x: cx, z: cz, main: main.body, kids: kids.body };
    // 运行时挂载的场馆同样标记 noCull，避免远景剔除重建列表时把隐藏中的网格永久漏掉
    root.traverse(function (o) { o.userData.noCull = true; });
    // R71：场馆交互点 —— 刷卡闸机 / 更衣室 / 深水区 / 浅水区 / 看台
    try {
      var G = XF.game, toast = function (m) { if (XF.ui && XF.ui.hud) XF.ui.hud.toast(m); };
      if (G && G.registerInteractable && G.getInteractable) {
        var aqSpot = function (id, x, z, r, label, act) {
          if (G.getInteractable(id)) return;
          G.registerInteractable({ id: id, x: x, z: z, r: r, label: label, action: act });
        };
        aqSpot('r71_aq_gate', cx - 6, cz + 26.4, 2.3, '刷卡闸机 · 买票刷卡进场（15 元）', function () {
          if (G.flag('r71_aq_ticket')) { toast('滴——泳卡已刷，闸门打开，请进（更衣室在池区东北角）'); return; }
          if (!G.spend(15)) { toast('单次泳票 15 方币，余额不足——先去打份零工吧'); return; }
          G.setFlag('r71_aq_ticket', true);
          toast('滴——购票成功（15 方币），闸门打开。进来先去更衣室换泳衣');
        });
        aqSpot('r71_aq_change', hxM, hz1 + 1.0, 2.0, '更衣室 · 换泳衣 / 存包 / 淋浴', function () {
          if (!G.flag('r71_aq_ticket')) { toast('还没买票呢——先到南门刷卡闸机购票进场（15 方币）'); return; }
          G.setFlag('r71_aq_changed', true);
          toast('换好泳衣、存好包：深水区 2.05m 八泳道，浅水区儿童池 0.72m，池边不锈钢扶梯可上下水');
        });
        aqSpot('r71_aq_deep', cx - 6, cz + 12.6, 2.2, '深水区 · 沿扶梯下水（2.05m · 八泳道）', function () {
          toast('深水区 2.05m · 水温 26℃：沿不锈钢扶梯下水，水中按空格下潜，在扶梯边按空格上岸');
        });
        aqSpot('r71_aq_shallow', cx + 25, cz + 25.6, 2.2, '浅水区 · 儿童池（0.72m）', function () {
          toast('浅水区儿童池 0.72m，遮阳棚下水温 28℃，适合小朋友练换气；家长请在池边看护');
        });
        aqSpot('r71_aq_stand', cx - 6, cz - 21.4, 2.2, '看台 · 坐下看一会儿泳训', function () {
          G.setFlag('r71_aq_stand', true);
          toast('坐在看台上看了一会儿泳训；救生员吹哨提醒：深水区请勿跳水，泳道内靠右游');
        });
      }
    } catch (eAq) { }
  }

  // ---------- 康岛中央泳池：把平铺水面改成真坑（在 kangdao_main.js 里调用） ----------
  W.upgradeKangdaoPool = function (parent, K) {
    // 由 kangdao_main.js 完成几何替换，这里只登记水体（世界坐标 = 本地 + 康岛偏移）
    var ox = K.x || 0, oz = K.z || 0, D = 1.06;
    var b = W.add({
      pool: true, name: '康岛中央泳池', x0: -59.2 + ox, x1: -16.8 + ox, z0: -24.6 + oz, z1: -3.4 + oz,
      surface: D + 0.04, floor: D - 1.55, mat: null, ladder: { x: -52 + ox, z: -3.0 + oz, y: D + 0.12, out: 0.95 }, world: { ox: ox, oz: oz }
    });
    return b;
  };

  // ---------- 更新 ----------
  W.update = function (dt, elapsed) {
    var E = XF.engine;
    if (!E || !E.scene) return;
    if (!W._built) {
      W._built = true;
      try { W.initParts(E.scene); } catch (e0) { }
      try { buildAquaticCenter(E.scene); } catch (e1) { console.error('[waterplay] aquatic', e1); }
    }
    // 康岛中央泳池的泳客（康岛是懒加载，建好后补上）
    try {
      var K = XF.world.kangdao;
      if (!W._kdSwim && K && K.parts && K.parts.mainPool) {
        W._kdSwim = true;
        var kb = K.parts.mainPool;
        for (var ks = 0; ks < 4; ks++) {
          var lz2 = kb.z0 + 3 + ks * 5;
          addSwimmer(E.scene, kb, lz2, 0.34 + Math.random() * 0.24, Math.random() * 6.28, 0.94);
        }
      }
    } catch (eK) { }
    var night = 0, sun = null;
    try { if (XF.sky && XF.sky.state) { night = XF.sky.state.night || 0; sun = XF.sky.state.sunDir; } } catch (eN) { }
    for (var i = 0; i < W.waters.length; i++) {
      var u = W.waters[i].uniforms;
      u.uTime.value = elapsed || 0; u.uNight.value = night;
      if (sun) u.uSun.value.copy(sun).normalize();
    }
    updateParts(dt);
    // 泳客：在各自泳道里往返（匀速、自动转身）
    for (var s = 0; s < W.swimmers.length; s++) {
      var r = W.swimmers[s], sw = r._sw;
      if (!sw || !r.group) continue;
      var b = sw.body;
      var half = Math.max(1, (b.x1 - b.x0) / 2 - 1.2);
      var cx = (b.x0 + b.x1) / 2;
      sw.t += dt * sw.speed;
      var x = cx + Math.sin(sw.t) * half;
      var dir = Math.cos(sw.t) >= 0 ? 1 : -1;
      r.x = x; r.z = sw.laneZ;
      r.y = b.surface - 0.66 + Math.sin(sw.t * 3.1) * 0.03;
      r.ry = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      // 划水溅花（低频）
      if (Math.random() < dt * 1.2) W.splash(x, b.surface + 0.02, sw.laneZ, 2, 0.55);
    }
    // 玩家游泳时的手脚浪花
    var P = XF.player;
    if (P && P.swim && P.speed > 0.8 && Math.random() < dt * 9) {
      W.splash(P.x, P.swim.surface + 0.03, P.z, 2, 0.5 + Math.min(0.6, P.speed / 5));
    }
    // 出水甩水花
    if (P && P._wasSwim && !P.swim) {
      W.splash(P.x, (P._wasSurface || 0) + 0.05, P.z, 10, 1.0);
    }
    if (P) { P._wasSwim = !!P.swim; P._wasSurface = P.swim ? P.swim.surface : (P._wasSurface || 0); }
  };

  if (XF.engine && XF.engine.register) XF.engine.register(function (dt, el) { W.update(dt, el); });
  else setTimeout(function () { if (XF.engine && XF.engine.register) XF.engine.register(function (dt, el) { W.update(dt, el); }); }, 0);
})();
