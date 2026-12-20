/* 小方趣生活 · 引擎：渲染器 / 相机 / 主循环 / 后处理（泛光 + 暗角 + 轻微色散 + 胶片颗粒） */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};

  var E = {
    renderer: null, camera: null, scene: null, activeScene: null,
    updaters: [], dt: 0, elapsed: 0, running: false, quality: 'high', paused: false,
    _last: 0, _width: 1, _height: 1, _dpr: 1
  };
  window.XF.engine = E;

  E.settings = { quality: 'high', fov: 62, bloom: 0.7, post: true, resScale: 1.0, viewDist: 720 };

  E.init = function () {
    var canvas = document.getElementById('gl');
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance', stencil: false, logarithmicDepthBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
    // 大屏/高分屏默认走「均衡」档，先保证能玩；设置里可以手动调回高清
    try {
      if (window.innerWidth * window.innerHeight > 2050000) { E.quality = 'medium'; E.settings.quality = 'medium'; }
    } catch (e1) { }
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.autoClear = true;
    renderer.shadowMap.autoUpdate = false; // 阴影贴图每 3 帧刷新一次（20fps），肉眼流畅、帧率大幅提升
    E._frame = 0;
    E.renderer = renderer;

    E.camera = new THREE.PerspectiveCamera(E.settings.fov, 16 / 9, 0.3, 5200);
    E.camera.position.set(0, 20, 30);
    E.scene = new THREE.Scene();
    E.activeScene = E.scene;

    // ---------- 后处理管线 ----------
    var post = E.post = { enabled: true, ready: false, rtScene: null, rtA: null, rtB: null, rtC: null, strength: 1.0, threshold: 1.12 };
    var isGL2 = renderer.capabilities.isWebGL2;
    var hf = isGL2 ? THREE.HalfFloatType : (renderer.extensions.get('OES_texture_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType);
    function mkRT() {
      var rt = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: hf, depthBuffer: true, stencilBuffer: false });
      rt.texture.encoding = THREE.LinearEncoding;
      return rt;
    }
    post.rtScene = mkRT();
    post.rtA = mkRT(); post.rtB = mkRT(); post.rtC = mkRT();
    // 后处理尺寸 RT 不需要深度
    post.rtA.depthBuffer = false; post.rtB.depthBuffer = false; post.rtC.depthBuffer = false;

    var quadGeo = new THREE.PlaneGeometry(2, 2);
    post.quadScene = new THREE.Scene();
    post.quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    post.quadMesh = new THREE.Mesh(quadGeo, null);
    post.quadMesh.frustumCulled = false;
    post.quadScene.add(post.quadMesh);

    var vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    post.matBright = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, threshold: { value: post.threshold } },
      vertexShader: vs,
      fragmentShader: 'uniform sampler2D tDiffuse; uniform float threshold; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float k = max(0.0, l - threshold) / max(l, 0.0001); gl_FragColor = vec4(c * k, 1.0); }',
      depthTest: false, depthWrite: false
    });
    post.matBlur = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2(1, 0) }, texel: { value: new THREE.Vector2(1 / 512, 1 / 512) } },
      vertexShader: vs,
      fragmentShader: 'uniform sampler2D tDiffuse; uniform vec2 dir; uniform vec2 texel; varying vec2 vUv; void main(){ vec2 o = dir * texel; vec3 c = texture2D(tDiffuse, vUv).rgb * 0.2270; c += texture2D(tDiffuse, vUv + o * 1.3846).rgb * 0.3162; c += texture2D(tDiffuse, vUv - o * 1.3846).rgb * 0.3162; c += texture2D(tDiffuse, vUv + o * 3.2308).rgb * 0.0702; c += texture2D(tDiffuse, vUv - o * 3.2308).rgb * 0.0702; gl_FragColor = vec4(c, 1.0); }',
      depthTest: false, depthWrite: false
    });
    post.matComposite = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null }, tBloom: { value: null }, bloom: { value: 0.85 }, time: { value: 0 }, fade: { value: 1.0 },
        uSun: { value: new THREE.Vector2(0.5, 0.5) }, uSunVis: { value: 0 }, uSunColor: { value: new THREE.Color(1, 0.95, 0.84) },
        uAspect: { value: 16 / 9 }, uGod: { value: 1.0 }, uFlare: { value: 1.0 }
      },
      vertexShader: vs,
      fragmentShader: [
        'uniform sampler2D tScene; uniform sampler2D tBloom; uniform float bloom; uniform float time;',
        'uniform vec2 uSun; uniform float uSunVis; uniform vec3 uSunColor; uniform float uAspect; uniform float uGod; uniform float uFlare;',
        'varying vec2 vUv;',
        'float hexSDF(vec2 p, float s){ p = abs(p); return max(dot(p, vec2(0.8660254, 0.5)), p.y) - s; }',
        'void main(){',
        '  vec2 uv = vUv; vec2 d = uv - 0.5;',
        '  float r2 = dot(d, d);',
        '  float ca = 0.0006 * r2 * 4.0;',
        '  vec3 col;',
        '  col.r = texture2D(tScene, uv + d * ca).r;',
        '  col.g = texture2D(tScene, uv).g;',
        '  col.b = texture2D(tScene, uv - d * ca).b;',
        '  vec3 bl = texture2D(tBloom, uv).rgb;',
        '  col += bl * bloom;',
        // ---------- 丁达尔效应：屏幕空间径向体积光（朝太阳方向累积被遮挡的亮部 → 建筑/树/云间自然漏出光柱） ----------
        '  float lum0 = dot(col, vec3(0.299, 0.587, 0.114));',
        '  if (uGod > 0.001 && uSunVis > 0.001) {',
        '    vec2 delta = (uSun - uv) * (0.9 / 18.0);',
        '    vec2 sp = uv; float acc = 0.0; float wsum = 0.0;',
        '    for (int i = 0; i < 18; i++) {',
        '      sp += delta;',
        '      vec2 cp = clamp(sp, vec2(0.002), vec2(0.998));',
        '      vec3 sc = texture2D(tScene, cp).rgb;',
        '      float l = dot(sc, vec3(0.299, 0.587, 0.114));',
        '      float w = 1.0 - float(i) / 20.0;',
        '      acc += max(l - 1.02, 0.0) * w; wsum += w;',
        '    }',
        '    acc /= wsum;',
        '    float sunProx = exp(-length((uv - uSun) * vec2(uAspect, 1.0)) * 1.7);',
        '    // 被亮部照亮的区域（暗处、剪影边缘）更容易看到光柱；本身已很亮的天空只轻微叠加',
        '    float shaft = min(acc * (0.9 + 2.6 * sunProx), 0.9) * (1.0 - 0.75 * smoothstep(0.72, 0.98, lum0));',
        '    col += uSunColor * shaft * 0.20 * uGod * uSunVis;',
        '  }',
        // ---------- 六边形镜头光斑：正对太阳时出现六向星芒 + 一串六边形光圈鬼影 + 小六边形散景 ----------
        '  if (uFlare > 0.001 && uSunVis > 0.001) {',
        '    vec2 ps = (uv - uSun) * vec2(uAspect, 1.0);',
        '    float rr = length(ps);',
        '    float halo = exp(-rr * 7.0) * 0.035 + exp(-rr * 22.0) * 0.085;',
        '    col += uSunColor * halo * uSunVis * uFlare;',
        '    float ang = atan(ps.y, ps.x);',
        '    float spikes = pow(abs(cos(ang * 3.0)), 44.0);',
        '    col += uSunColor * spikes * (exp(-rr * 5.0) * 0.30 + exp(-rr * 2.2) * 0.035) * uSunVis * uFlare;',
        '    col += uSunColor * exp(-abs(ps.y) * 150.0) * exp(-abs(ps.x) * 3.2) * 0.14 * uSunVis * uFlare;',
        '    vec2 axis = vec2(0.5) - uSun;',
        '    float gv = smoothstep(0.0, 0.12, uv.x) * smoothstep(0.0, 0.12, 1.0 - uv.x) * smoothstep(0.0, 0.12, uv.y) * smoothstep(0.0, 0.12, 1.0 - uv.y);',
        '    for (int i = 0; i < 7; i++) {',
        '      float fi = float(i);',
        '      float k = 0.5 + fi * 0.31;',
        '      vec2 g = uSun + axis * (k * 2.0);',
        '      float sz = 0.019 + fi * 0.0125 + 0.007 * mod(fi, 2.0);',
        '      vec2 gp = (uv - g) * vec2(uAspect, 1.0);',
        '      float hd = hexSDF(gp, sz);',
        '      float fill = smoothstep(0.010, -0.010, hd);',
        '      float ring = smoothstep(0.0075, 0.0, abs(hd + 0.005));',
        '      float rim = smoothstep(-0.018, 0.0, hd) * (1.0 - smoothstep(0.0, 0.012, hd));',
        '      vec3 pal = 0.5 + 0.5 * cos(fi * 1.45 + vec3(0.0, 2.094, 4.188));',
        '      pal = mix(pal, vec3(1.0, 0.86, 0.6), 0.35);',
        '      float bright = (1.0 - smoothstep(0.0, 0.55, dot(texture2D(tScene, clamp(uv, vec2(0.002), vec2(0.998))).rgb, vec3(0.299, 0.587, 0.114))));',
        '      float alpha = (fill * 0.055 + ring * 0.30 + rim * 0.10) * (1.0 - fi * 0.085) * (0.45 + 0.55 * bright);',
        '      vec3 gc = mix(pal, uSunColor, 0.25);',
        '      col += gc * alpha * gv * uSunVis * uFlare;',
        '    }',
        '    for (int j = 0; j < 3; j++) {',
        '      float fj = float(j);',
        '      vec2 g2 = uSun + axis * (1.25 + fj * 0.62);',
        '      vec2 q = (uv - g2) * vec2(uAspect, 1.0);',
        '      float hd2 = hexSDF(q, 0.011 + fj * 0.004);',
        '      float a2 = smoothstep(0.005, -0.005, hd2) * 0.14;',
        '      vec3 p2 = 0.5 + 0.5 * cos(fj * 2.2 + vec3(0.0, 2.094, 4.188));',
        '      col += mix(p2, vec3(1.0, 0.9, 0.72), 0.5) * a2 * gv * uSunVis * uFlare;',
        '    }',
        '  }',
        '  col *= 1.0 - 0.34 * smoothstep(0.26, 0.92, length(d * vec2(1.12, 1.0)));',
        '  float g = fract(sin(dot(uv * vec2(1234.5, 5678.9), vec2(12.9898, 78.233))) * 43758.5453);',
        '  col += (g - 0.5) * 0.005;',
        '  gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);',
        '}'
      ].join('\n'),
      depthTest: false, depthWrite: false
    });

    post.ready = true;
    E.resize();
    window.addEventListener('resize', E.resize);
  };

  E.resize = function () {
    if (!E.renderer) return;
    var w = window.innerWidth, h = window.innerHeight;
    E._width = w; E._height = h;
    // 4K/超宽屏把 3D 画布上限压到 2560 宽（UI 是 DOM 不受影响），像素量直接砍一半以上
    var wCap = Math.min(1, 2560 / Math.max(1, w));
    var dpr = Math.min(window.devicePixelRatio || 1, wCap) * (E.quality === 'high' ? 1.0 : (E.quality === 'medium' ? 0.85 : 0.7)) * (E.settings.resScale || 1.0);
    E._dpr = dpr;
    E.renderer.setPixelRatio(dpr);
    E.renderer.setSize(w, h, false);
    if (E.camera) { E.camera.aspect = w / h; E.camera.updateProjectionMatrix(); }
    if (E.post && E.post.ready) {
      var pw = Math.max(4, Math.floor(w * dpr)), ph = Math.max(4, Math.floor(h * dpr));
      // 场景 RT 略低于输出分辨率（0.9x），肉眼几乎无差，像素填充量省约 20%
      var sw = Math.max(4, Math.floor(pw * 0.9)), sh2 = Math.max(4, Math.floor(ph * 0.9));
      E.post.rtScene.setSize(sw, sh2);
      var bw = Math.max(4, Math.floor(pw / 4)), bh = Math.max(4, Math.floor(ph / 4));
      E.post.rtA.setSize(bw, bh); E.post.rtB.setSize(bw, bh); E.post.rtC.setSize(bw, bh);
      E.post.matBlur.uniforms.texel.value.set(1 / bw, 1 / bh);
    }
  };

  E.setQuality = function (q) {
    E.quality = q; E.settings.quality = q;
    E.resize();
    if (XF.sky && XF.sky.applyQuality) XF.sky.applyQuality(q);
  };

  E.register = function (fn) { E.updaters.push(fn); };

  // 切换场景（室外 / 室内），相机共用
  E.setScene = function (scene) { E.activeScene = scene; };

  // ---------- 太阳屏幕位置 / 可见度（供丁达尔光柱 + 六边形光斑使用） ----------
  var _sunV = new THREE.Vector3(), _camV = new THREE.Vector3();
  var _occSkip = 0, _occHit = 1, _occP = { x: 1e9, y: 1e9, z: 1e9 };
  E._sun = { x: 0.5, y: 0.5, vis: 0, occ: 1 };
  E.computeSun = function () {
    var o = E._sun, S = XF.sky, cam = E.camera;
    o.vis = 0;
    if (!S || !S.state || E.activeScene !== E.scene) { o.occ = 1; return; }
    var sd = S.state.sunDir; if (!sd || sd.y < 0.018) return;
    var sv = S.state.sunVis || 0; if (sv <= 0.002) return;
    cam.getWorldDirection(_camV);
    if (_camV.dot(sd) < 0.04) return;
    _sunV.copy(cam.position).addScaledVector(sd, 800);
    _sunV.project(cam);
    if (_sunV.z > 1) return;
    var sx = _sunV.x * 0.5 + 0.5, sy = _sunV.y * 0.5 + 0.5;
    o.x = sx; o.y = sy;
    // 屏幕边缘淡出
    var edge = 1 - Math.max(0, (Math.max(Math.abs(sx - 0.5), Math.abs(sy - 0.5)) - 0.5) / 0.6);
    edge = XF.util.clamp(edge, 0, 1); edge = edge * edge * (3 - 2 * edge);
    // 遮挡检测：沿视线向太阳采样（走空间哈希，O(1) 每步；建筑/树/围墙会挡住太阳）
    // R29 优化：遮挡结果每 4 帧（或相机移动 >0.35m）才重新步进，平时复用缓存，省下每帧 ~36 次 solidAt
    var occ = 1, cols = XF.world && XF.world.colliders, P = XF.player;
    if (cols && cols.length && P && P.solidAt) {
      var px = cam.position.x, py = cam.position.y, pz = cam.position.z;
      var moved = Math.abs(px - _occP.x) + Math.abs(py - _occP.y) + Math.abs(pz - _occP.z) > 0.35;
      if (moved || ++_occSkip >= 4) {
        _occSkip = 0; _occP.x = px; _occP.y = py; _occP.z = pz;
        var hit = false;
        for (var st = 3.0; st <= 150 && !hit; st += 4.2) {
          var qx = px + sd.x * st, qy = py + sd.y * st, qz = pz + sd.z * st;
          if (qy > 52) break;
          if (P.solidAt(qx, qy, qz, 0)) hit = true;
        }
        _occHit = hit ? 0 : 1;
      }
      occ = _occHit;
    }
    o.occ = XF.util.damp(o.occ, occ, 9, E.dt || 0.016);
    // 实时云遮挡：太阳被程序化云层挡住时，屏幕空间丁达尔光柱 + 六边形光斑一起淡出，云移开即恢复
    var cs = (S.state.cloudSun || 0);
    o.vis = sv * edge * o.occ * (1 - cs * 0.88);
  };

  E.renderFrame = function (dt) {
    var r = E.renderer, post = E.post;
    var usePost = post.ready && E.settings.post && E.quality !== 'low';
    if (!usePost) {
      r.setRenderTarget(null);
      r.render(E.activeScene, E.camera);
      return;
    }
    // 1) 场景 → rtScene
    r.setRenderTarget(post.rtScene);
    r.clear();
    r.render(E.activeScene, E.camera);
    // 2) 亮部提取 → rtA
    post.quadMesh.material = post.matBright;
    post.matBright.uniforms.tDiffuse.value = post.rtScene.texture;
    post.matBright.uniforms.threshold.value = post.threshold;
    r.setRenderTarget(post.rtA); r.render(post.quadScene, post.quadCam);
    // 3) 水平模糊 A → B
    post.quadMesh.material = post.matBlur;
    post.matBlur.uniforms.tDiffuse.value = post.rtA.texture;
    post.matBlur.uniforms.dir.value.set(1, 0);
    r.setRenderTarget(post.rtB); r.render(post.quadScene, post.quadCam);
    // 4) 垂直模糊 B → C
    post.matBlur.uniforms.tDiffuse.value = post.rtB.texture;
    post.matBlur.uniforms.dir.value.set(0, 1);
    r.setRenderTarget(post.rtC); r.render(post.quadScene, post.quadCam);
    // 5) 二次模糊（更宽的泛光）C → A → B
    post.matBlur.uniforms.tDiffuse.value = post.rtC.texture;
    post.matBlur.uniforms.dir.value.set(2.2, 0);
    r.setRenderTarget(post.rtA); r.render(post.quadScene, post.quadCam);
    post.matBlur.uniforms.tDiffuse.value = post.rtA.texture;
    post.matBlur.uniforms.dir.value.set(0, 2.2);
    r.setRenderTarget(post.rtB); r.render(post.quadScene, post.quadCam);
    // 6) 合成到屏幕
    post.quadMesh.material = post.matComposite;
    post.matComposite.uniforms.tScene.value = post.rtScene.texture;
    post.matComposite.uniforms.tBloom.value = post.rtB.texture;
    post.matComposite.uniforms.bloom.value = (E.settings.bloom !== undefined ? E.settings.bloom : 1.0) * (post.strength || 1.0) * 0.28;
    post.matComposite.uniforms.time.value = E.elapsed;
    // 太阳光斑 / 丁达尔：每帧更新太阳屏幕位置与遮挡
    E.computeSun();
    var cu = post.matComposite.uniforms, so = E._sun;
    cu.uSun.value.set(so.x, so.y);
    cu.uSunVis.value = so.vis;
    if (XF.sky && XF.sky.state) cu.uSunColor.value.copy(XF.sky.state.sunColor);
    cu.uAspect.value = E.camera.aspect || (16 / 9);
    // R29：太阳不在画面/被云挡/被建筑挡时，uGod 与 uFlare 直接归零，合成 shader 整段跳过 18 步体积光与 10 个光斑
    var svOn = so.vis > 0.004 ? 1 : 0;
    cu.uGod.value = svOn; cu.uFlare.value = svOn;
    r.setRenderTarget(null);
    r.render(post.quadScene, post.quadCam);
  };

  E.start = function () {
    if (E.running) return;
    E.running = true;
    E._last = performance.now();
    // ---------- 自适应画质：卡就自动降档，保证能玩 ----------
    E._perf = { acc: 0, n: 0, cool: 0, degraded: 0 };
    E._autoQuality = function (dt) {
      var p = E._perf;
      if (p.cool > 0) { p.cool--; return; }
      p.acc += dt; p.n++;
      // R29：按时间出手，不再按帧数——卡死在 2fps 时攒 75 帧要等一分钟，玩家早就摔键盘了
      if (p.acc < 2.5 && p.n < 30) return;
      if (p.n < 6) return;
      var avg = p.acc / p.n;
      p.acc = 0; p.n = 0; p.cool = 2;
      var toast = function (t) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(t); };
      // 降档阶梯：关后处理 → 降渲染分辨率 → 降画质 → 再降分辨率 → 流畅档 → 最低分辨率
      if (avg > 0.035 && E.settings.post) { E.settings.post = false; p.degraded++; toast('检测到掉帧，已关闭泛光以提升流畅度'); }
      else if (avg > 0.045 && E.settings.resScale > 0.75) { E.settings.resScale = 0.75; E.resize(); p.degraded++; toast('已降低渲染分辨率保帧率'); }
      else if (avg > 0.055 && E.quality === 'high') { E.setQuality('medium'); p.degraded++; }
      else if (avg > 0.065 && E.settings.resScale > 0.55) { E.settings.resScale = 0.55; E.resize(); p.degraded++; toast('渲染分辨率已降到 55%'); }
      else if (avg > 0.075 && E.quality !== 'low') { E.setQuality('low'); E.renderer.shadowMap.enabled = false; p.degraded++; toast('已切到流畅画质'); }
      else if (avg > 0.100 && E.settings.resScale > 0.42) { E.settings.resScale = 0.42; E.resize(); p.degraded++; toast('已启用最低渲染分辨率'); }
      // 远处的天空新城在方岛时完全隐藏，省下上千个物体的遍历与剔除
      try {
        var SC = XF.world && XF.world.skycity;
        if (SC && SC.group && XF.player) {
          var nearSky = Math.abs(XF.player.x - 6200) < 1900 && Math.abs(XF.player.z - 2400) < 1300;
          SC.group.visible = nearSky;
        }
      } catch (e0) { }
    };
    var _dtMax = 0.05;
    try { var _m = /[?&]dtmax=([\d.]+)/.exec(location.search); if (_m) _dtMax = Math.max(0.02, Math.min(0.4, parseFloat(_m[1]))); } catch (e0) { }
    function loop(now) {
      requestAnimationFrame(loop);
      var rawDt = (now - E._last) / 1000;                 // 真实帧时间：自适应画质要用它，卡得越久越要快点降档
      var dt = Math.min(_dtMax, Math.max(0.0001, rawDt));
      E._last = now;
      E.dt = dt;
      // 屋内电脑（真 Nexus OS 26 iframe）打开时：游戏场景被全屏遮住，暂停更新与渲染，把 CPU 让给桌面系统
      // R9：电脑改为房间内真实桌面场景，游戏世界继续渲染（不再暂停 rAF）
      if (!E.paused) {
        E.elapsed += dt;
        for (var i = 0; i < E.updaters.length; i++) {
          try { E.updaters[i](dt, E.elapsed); } catch (err) { if (!E._errShown) { E._errShown = true; console.error('update error:', err); } }
        }
      }
      try { E._frame++; if (E._frame % 4 === 0 || E._forceShadow) { E.renderer.shadowMap.needsUpdate = true; E._forceShadow = false; } E.renderFrame(dt); } catch (e2) { if (!E._rerr) { E._rerr = true; console.error('render error:', e2); } }
      E._autoQuality(Math.min(1.5, rawDt));
    }
    requestAnimationFrame(loop);
  };
})();
