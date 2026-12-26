/* 小方趣生活 · 引擎：渲染器 / 相机 / 主循环 / 后处理（泛光 + 暗角 + 轻微色散 + 胶片颗粒） */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};

  var E = {
    renderer: null, camera: null, scene: null, activeScene: null,
    updaters: [], dt: 0, elapsed: 0, running: false, quality: 'high', paused: false,
    _last: 0, _width: 1, _height: 1, _dpr: 1,
    // R35 设备画像：无独显/软件渲染（SwiftShader、llvmpipe、Microsoft Basic Render 等）与移动端自动走对应档位，目标稳在 30~45fps
    profile: { software: false, mobile: false, gpu: '' }
  };
  window.XF.engine = E;

  E.settings = {
    quality: 'high', fov: 62, bloom: 0.7, post: true, resScale: 1.0, viewDist: 720,
    // R37 高级画质（设置 → 高级画质 独立页）：抗锯齿 / 超采样 / 锐化 / 丁达尔 / 镜头光斑 / SSAO / 电影调色 / 色散 / 暗角 / 颗粒 / 饱和度
    aa: 'fxaa', ssaa: 1.0, sharp: 0.55, god: 1.0, flare: 1.0, ssao: 0.45, film: 0.35, ca: 0.25, vig: 0.32, grain: 0.3, sat: 1.08,
    autoPerf: true, horizon: true, horizonDist: 3200,
    textures: true, hiWater: true, rainbow: true, hex: true, shadows: true,
    // R93 写实增强全栈（A~E）：0=关 / 1=标准 / 2=极致；细项可单独关
    realism: 0, realismLight: true, realismShadow: true, realismDof: true, realismAerial: true,
    realismDetail: true, realismAtmos: true, realismMat: true
  };

  E.init = function () {
    try { if (/[?&]autoperf=0/.test(location.search)) E.settings.autoPerf = false; } catch (eAP) { }
    var canvas = document.getElementById('gl');
    // 性能：关掉 antialias（有后处理时 MSAA 本来就用不上，低画质直出也能省一大截带宽）、
    // 关掉 logarithmicDepthBuffer（它会在每个片元里写 gl_FragDepth，直接禁用 early-Z，是 3A 级场景最贵的开关之一）。
    // 用更紧的 near/far（0.5 / 4200）保证深度精度，雾气在 720m 外就把远景糊掉了，不需要更远。
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance', stencil: false, logarithmicDepthBuffer: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
    // 大屏/高分屏默认走「均衡」档，先保证能玩；设置里可以手动调回高清
    var bigScreen = false;
    try {
      if (window.innerWidth * window.innerHeight > 2050000) { bigScreen = true; E.quality = 'medium'; E.settings.quality = 'medium'; }
    } catch (e1) { }
    // R35 硬件探测：没有 GPU（软件光栅）→ 直接低负载档；手机/平板 → 中画质保帧率
    try {
      var glP = renderer.getContext();
      var dbgP = glP.getExtension('WEBGL_debug_renderer_info');
      var rName = dbgP ? String(glP.getParameter(dbgP.UNMASKED_RENDERER_WEBGL) || '') : String(glP.getParameter(glP.RENDERER) || '');
      E.profile.gpu = rName; E._gpuName = rName || 'unknown';
      var softGpu = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|mesa offscreen/i.test(rName);
      var weakGpu = softGpu || /intel.*(hd|uhd) graphics|radeon.*(610m|620m|660m|680m|740m|780m|vega \d|\(tm\) graphics)|mali|adreno|powervr|videocore/i.test(rName);
      var isMobile = false;
      try {
        isMobile = !!(navigator.userAgentData && navigator.userAgentData.mobile) || /android|iphone|ipad|ipod|mobile|harmonyos/i.test(navigator.userAgent || '')
          || (window.matchMedia && window.matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900);
      } catch (e3) { }
      E.profile.software = softGpu; E.profile.mobile = isMobile; E.profile.weak = !!(weakGpu || isMobile);
      if (softGpu) {
        // R43 纯 CPU 可玩基线：关后处理/阴影/丁达尔，半分辨率直出 + 简化天空 + 减半行人；仍可在设置里手动开高档，自适应阶梯兜底 30 帧
        E.quality = 'low'; E.settings.quality = 'low'; E.settings.post = false; E.settings.resScale = 0.5; E.settings.ssaa = 1.0;
        E.settings.viewDist = Math.min(E.settings.viewDist || 720, 300);
        E.settings.bloom = 0; E.settings.god = 0; E.settings.flare = 0; E.settings.ssao = 0; E.settings.sharp = 0; E.settings.ca = 0; E.settings.grain = 0.15;
        renderer.shadowMap.enabled = false;
        try { document.documentElement.classList.add('low-spec', 'no-gpu'); } catch (e4) { }
      } else if (isMobile) {
        E.quality = 'medium'; E.settings.quality = 'medium'; E.settings.post = false; E.settings.resScale = 0.8;
        E.settings.viewDist = Math.min(E.settings.viewDist || 720, 460);
        renderer.shadowMap.enabled = false;
        try { document.documentElement.classList.add('low-spec', 'is-mobile'); } catch (e5) { }
      } else if (E.profile.weak) {
        // R63：核显/云主机默认「均衡」而非「高」——R59 给弱 GPU 默认 high（PCFSoft 阴影 + 720m 视距 + 全后期）
        // 在云主机/低端核显上实测仍然拖垮（用户被迫手动关全部实体/光影/材质）。
        // R70：R63 的一刀切 post=false 把丁达尔光柱 / 六边形鬼影 / 镜头光斑一起关没了（它们都在后处理里），
        // 用户最看重的光影直接不可见。改为「保留后处理里的光影、压其它开销」：降分辨率 + 关 SSAO/色散/颗粒 +
        // 缩视距 460m；帧率不够时由自适应阶梯逐级让路（最低两级才会关后期）。
        E.quality = 'medium'; E.settings.quality = 'medium';
        E.settings.post = true;
        E.settings.resScale = 0.75;
        E.settings.ssao = 0;
        E.settings.ca = 0;
        E.settings.grain = 0.16;
        E.settings.film = 0.2;
        E.settings.viewDist = Math.min(E.settings.viewDist || 720, 460);
        try { document.documentElement.classList.add('is-weakgpu'); } catch (e7) { }
      } else if (!bigScreen) {
        // R36：电脑端（独显/核显）默认直接开「超高画质」——性能不够时由自适应阶梯逐级让路，保证弱机也能开
        E.quality = 'ultra'; E.settings.quality = 'ultra';
        E.settings.viewDist = Math.max(E.settings.viewDist || 720, 1400);
        try { document.documentElement.classList.add('is-ultra'); } catch (e6) { }
      }
    } catch (e2) { }
    // R93：写实增强默认档——独显高/超高直上「极致」，核显/移动端给「标准」，低画质/软件渲染关闭
    E.settings.realism = ((E.quality === 'ultra' || E.quality === 'high') && !(E.profile && (E.profile.weak || E.profile.software || E.profile.mobile))) ? 2
      : ((E.quality === 'ultra' || E.quality === 'high' || E.quality === 'medium') && !(E.profile && (E.profile.software || E.profile.mobile)) ? 1 : 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    // R42：超高/高画质用 PCFSoft 过滤（阴影边缘柔和不锯齿），中低档保留 PCF 省性能
    renderer.shadowMap.type = (E.quality === 'ultra' || E.quality === 'high') ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    renderer.autoClear = true;
    renderer.shadowMap.autoUpdate = false; // 阴影贴图每 3 帧刷新一次（20fps），肉眼流畅、帧率大幅提升
    if (E.profile.software || E.profile.mobile) renderer.shadowMap.enabled = false;
    E._frame = 0;
    E.renderer = renderer;

    // R93[B] 软阴影半影：Three r128 的 PCF_SOFT 固定 1 纹素滤波、无视 shadow.radius。
    // 仅把该分支的 texelSize 改成 max(1.0, shadowRadius) 倍，不增加任何采样次数，
    // 让 sky.applyQuality 里的 radius（超高 2.2 / 高 1.7 / 中 1.2）真正柔化阴影边缘。
    try {
      var _sc = THREE.ShaderChunk && THREE.ShaderChunk.shadowmap_pars_fragment;
      if (_sc && _sc.indexOf('R93_PCF_SOFT') < 0) {
        THREE.ShaderChunk.shadowmap_pars_fragment = _sc.replace(
          /(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)\s*vec2 texelSize = vec2\( )1\.0( \) \/ shadowMapSize;)/,
          '$1max( 1.0, shadowRadius )$2 // R93_PCF_SOFT'
        );
      }
    } catch (eSh) { }

    E.camera = new THREE.PerspectiveCamera(E.settings.fov, 16 / 9, 0.5, 4200);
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
    // R37：为 SSAO 挂深度纹理（WebGL2）；没有深度纹理时用 1×1 占位并把 uSSAO 归零
    post.hasDepth = false;
    post.dummyDepth = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
    post.dummyDepth.needsUpdate = true;
    if (isGL2 && THREE.DepthTexture) {
      try {
        var dTex = new THREE.DepthTexture(4, 4);
        dTex.format = THREE.DepthFormat; dTex.type = THREE.UnsignedIntType;
        post.rtScene.depthTexture = dTex; post.depthTex = dTex; post.hasDepth = true;
      } catch (eD) { post.hasDepth = false; post.rtScene.depthTexture = null; }
    }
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
        tScene: { value: null }, tBloom: { value: null }, tDepth: { value: null }, bloom: { value: 0.85 }, time: { value: 0 }, fade: { value: 1.0 },
        uSun: { value: new THREE.Vector2(0.5, 0.5) }, uSunVis: { value: 0 }, uSunColor: { value: new THREE.Color(1, 0.95, 0.84) },
        uAspect: { value: 16 / 9 }, uGod: { value: 1.0 }, uFlare: { value: 1.0 }, uRainbow: { value: 1.0 }, uHex: { value: 1.0 },
        uCloudOcc: { value: 0 }, uGap: { value: new Float32Array(16).fill(1) },
        uSharp: { value: 0.0 }, uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) }, uSat: { value: 1.0 },
        uAA: { value: 1.0 }, uSSAO: { value: 0.0 }, uNear: { value: 0.5 }, uFar: { value: 4200.0 },
        uCA: { value: 0.5 }, uVig: { value: 0.34 }, uGrain: { value: 0.5 }, uFilm: { value: 0.35 }, uExposure: { value: 1.0 },
        uUnder: { value: 0 }, uUnderDepth: { value: 0 }, uCamDir: { value: new THREE.Vector3(0, 0, -1) }, uWaterCol: { value: new THREE.Color(0.05, 0.28, 0.36) },
        // R93 写实增强全栈：B 接触阴影 + C 景深/空气透视/局部对比/高光溢色
        uContact: { value: 0 }, uDof: { value: 0 }, uDofNear: { value: 11.0 }, uDofRange: { value: 9.0 },
        uAerial: { value: 0 }, uClarity: { value: 0 }, uHalation: { value: 0 },
        uCamPos: { value: new THREE.Vector3() }, uFogCol: { value: new THREE.Color(0.7, 0.8, 0.9) }, uHorCol: { value: new THREE.Color(0.85, 0.9, 0.95) }
      },
      vertexShader: vs,
      fragmentShader: [
        'uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tDepth; uniform float bloom; uniform float time;',
        'uniform vec2 uSun; uniform float uSunVis; uniform vec3 uSunColor; uniform float uAspect; uniform float uGod; uniform float uFlare; uniform float uRainbow; uniform float uHex;',
        'uniform float uCloudOcc; uniform float uGap[16];',
        'uniform float uSharp; uniform vec2 uTexel; uniform float uSat;',
        'uniform float uAA; uniform float uSSAO; uniform float uNear; uniform float uFar; uniform float uCA; uniform float uVig; uniform float uGrain; uniform float uFilm; uniform float uExposure;',
        'uniform float uUnder; uniform float uUnderDepth; uniform vec3 uCamDir; uniform vec3 uWaterCol;',
        'uniform float uContact; uniform float uDof; uniform float uDofNear; uniform float uDofRange; uniform float uAerial; uniform float uClarity; uniform float uHalation;',
        'uniform vec3 uCamPos; uniform vec3 uFogCol; uniform vec3 uHorCol;',
        'varying vec2 vUv;',
        'float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }',
        'float hexSDF(vec2 p, float s){ p = abs(p); return max(dot(p, vec2(0.8660254, 0.5)), p.y) - s; }',
        'float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }',
        'float linD(float d){ float z = d * 2.0 - 1.0; return (2.0 * uNear * uFar) / max(uFar + uNear - z * (uFar - uNear), 0.0001); }',
        // FXAA 精简版：检测亮度边缘并沿边方向做 2 次采样混合，保留锐度的同时把阶梯锯齿压平
        'vec3 sceneAA(vec2 uv){',
        '  // R82：水下折射抖动——没入水中时画面像隔着水一样轻微起伏',
        '  if (uUnder > 0.001) { uv += vec2(sin(uv.y * 24.0 + time * 1.9), cos(uv.x * 19.0 + time * 1.5)) * 0.0022 * uUnder; }',
        '  vec3 c = texture2D(tScene, uv).rgb;',
        '  if (uAA > 0.5) {',
        '    float lM = luma(c);',
        '    float lN = luma(texture2D(tScene, uv + vec2(0.0, uTexel.y)).rgb);',
        '    float lS = luma(texture2D(tScene, uv - vec2(0.0, uTexel.y)).rgb);',
        '    float lE = luma(texture2D(tScene, uv + vec2(uTexel.x, 0.0)).rgb);',
        '    float lW = luma(texture2D(tScene, uv - vec2(uTexel.x, 0.0)).rgb);',
        '    float mn = min(lM, min(min(lN, lS), min(lE, lW)));',
        '    float mx = max(lM, max(max(lN, lS), max(lE, lW)));',
        '    if (mx - mn > max(0.032, mx * 0.09)) {',
        '      vec2 dir = vec2(-(lN - lS), (lE - lW));',
        '      float dl = length(dir);',
        '      dir = dl > 0.0001 ? dir / dl : vec2(0.0);',
        '      vec2 off = dir * uTexel * 0.86;',
        '      vec3 a = texture2D(tScene, uv + off).rgb; vec3 b = texture2D(tScene, uv - off).rgb;',
        '      c = mix(c, (a + b) * 0.5, 0.62);',
        '    }',
        '  }',
        '  return c;',
        '}',
        // 屏幕空间环境光遮蔽（SSAO）：12 采样黄金角螺旋，比较深度差 → 墙角/桌底/台阶/人物脚边自然变暗
        'float ssaoAt(vec2 uv, float dC){',
        '  if (uSSAO <= 0.001) return 1.0;',
        '  float linC = linD(dC);',
        '  if (linC > 190.0) return 1.0;',
        '  float ang0 = hash12(floor(uv / max(uTexel, vec2(0.0001)))) * 6.28318;',
        '  float radius = 0.012 + 0.022 * clamp(10.0 / max(linC, 1.5), 0.2, 1.0);',
        '  float occ = 0.0; float wsum = 0.0;',
        '  for (int i = 0; i < 12; i++) {',
        '    float fi = float(i);',
        '    float ang = ang0 + fi * 2.39996;',
        '    float rr = 0.3 + 0.7 * ((fi + 0.5) / 12.0);',
        '    vec2 o = vec2(cos(ang), sin(ang) * uAspect) * radius * rr;',
        '    vec2 suv = clamp(uv + o, vec2(0.002), vec2(0.998));',
        '    float sD = texture2D(tDepth, suv).x;',
        '    if (sD >= 0.9999) { wsum += 1.0; continue; }',
        '    float linS = linD(sD);',
        '    float diff = linC - linS;',
        '    if (diff > 0.16 && diff < 5.5) { occ += smoothstep(0.16, 0.85, diff) * (1.0 - smoothstep(2.4, 5.5, diff)); }',
        '    wsum += 1.0;',
        '  }',
        '  float ao = 1.0 - (occ / max(wsum, 1.0)) * 2.15;',
        '  ao = mix(1.0, ao, smoothstep(0.0, 0.9, linC - 0.3));',
        '  return clamp(ao, 0.32, 1.0);',
        '}',
        // R93[B] 接触阴影：短半径、近距、细深度差——让脚边/台阶/墙脚/物件落地处有扎实暗部，
        // 与大范围 SSAO（0.16~5.5m）互补，8 采样黄金角螺旋且只对 28m 内像素生效。
        'float contactAt(vec2 uv, float dC){',
        '  if (uContact <= 0.001) return 1.0;',
        '  float linC = linD(dC);',
        '  if (linC > 20.0) return 1.0;',
        '  float rad = 0.0012 + 0.0038 * clamp(6.0 / max(linC, 1.2), 0.15, 1.0);',
        '  float ang0 = hash12(floor(uv / max(uTexel, vec2(0.0001)))) * 6.28318;',
        '  float occ = 0.0;',
        '  for (int i = 0; i < 8; i++) {',
        '    float fi = float(i);',
        '    float ang = ang0 + fi * 2.39996;',
        '    vec2 o = vec2(cos(ang), sin(ang) * uAspect) * rad * (0.35 + 0.65 * (fi + 0.5) / 8.0);',
        '    float sD = texture2D(tDepth, clamp(uv + o, vec2(0.002), vec2(0.998))).x;',
        '    if (sD >= 0.9999) continue;',
        '    float diff = linC - linD(sD);',
        '    if (diff > 0.02 && diff < 0.55) occ += smoothstep(0.02, 0.09, diff) * (1.0 - smoothstep(0.22, 0.55, diff));',
        '  }',
        '  float ao = 1.0 - (occ / 8.0) * 1.30;',
        '  return clamp(ao, 0.56, 1.0);',
        '}',
        // R93[C] 景深：只对 35~220m 远景做 2 采样柔焦，并用「色差上限」把邻域色渗限制在 ±14%，
        // 避免窗框/屋檐被邻近草地染绿、近景地面被压黑（同时把合成 pass 的采样开销砍到近乎为零）
        'vec3 dofAt(vec2 uv, float coc, float lin){',
        '  if (uDof <= 0.001 || coc < 0.55 || lin < 35.0 || lin > 220.0) return texture2D(tScene, uv).rgb;',
        '  vec3 c0 = texture2D(tScene, uv).rgb;',
        '  float rad = min(coc, 0.7) * uDof * 0.0018;',
        '  vec2 o1 = vec2(rad, rad * 0.6) * uAspect;',
        '  vec2 o2 = vec2(-rad, rad * 0.6) * uAspect;',
        '  vec3 avg = (texture2D(tScene, clamp(uv + o1, vec2(0.002), vec2(0.998))).rgb +',
        '              texture2D(tScene, clamp(uv + o2, vec2(0.002), vec2(0.998))).rgb) * 0.5;',
        '  vec3 dd = clamp(avg - c0, -c0 * 0.14 - 0.01, c0 * 0.14 + 0.01);',
        '  return c0 + dd * 0.55;',
        '}',
        'void main(){',
        '  vec2 uv = vUv; vec2 d = uv - 0.5;',
        '  float r2 = dot(d, d);',
        '  float dC0 = texture2D(tDepth, uv).x;',
        '  float lin0 = linD(dC0);',
        '  float cocN = clamp((uDofNear - lin0) / max(uDofNear * 0.48, 2.0), 0.0, 1.0);',
        '  float cocF = clamp((lin0 - (uDofNear + uDofRange)) / max(uDofNear + uDofRange, 12.0), 0.0, 1.0);',
        '  vec3 col = dofAt(uv, max(cocN, cocF), lin0);',
        // 轻微色散（镜头边缘红蓝错位），强度由高级画质控制
        '  if (uCA > 0.01) {',
        '    float ca = 0.0006 * r2 * 4.0 * uCA;',
        '    col.r = mix(col.r, texture2D(tScene, uv + d * ca).r, 0.85);',
        '    col.b = mix(col.b, texture2D(tScene, uv - d * ca).b, 0.85);',
        '  }',
        // 环境光遮蔽
        '  if (uSSAO > 0.001) {',
        '    float ao = ssaoAt(uv, dC0);',
        '    col *= mix(1.0, ao, clamp(uSSAO, 0.0, 1.0));',
        '  }',
        // R93[B] 接触阴影（近距精细深度差，和 SSAO 叠乘）
        '  if (uContact > 0.001) {',
        '    col *= mix(1.0, contactAt(uv, dC0), uContact);',
        '  }',
        '  vec3 bl = texture2D(tBloom, uv).rgb;',
        '  col += bl * bloom;',
        // R93[C] 高光 halation（暖色溢光）与空气透视（远景色彩向大气色靠拢，与 scene.fog 协同）
        '  if (uHalation > 0.001) {',
        '    float hl = max(0.0, luma(bl) - 0.14);',
        '    col += vec3(1.0, 0.64, 0.38) * hl * 0.34 * uHalation;',
        '  }',
        '  if (uAerial > 0.001 && lin0 > 45.0) {',
        '    float tA = clamp((lin0 - 45.0) / 420.0, 0.0, 1.0);',
        '    float hA = clamp((uCamPos.y - 3.0) / 80.0, 0.0, 1.0);',
        '    vec3 airCol = mix(uFogCol, uHorCol, 0.45 + 0.35 * hA);',
        '    float kA = tA * tA * (0.22 - 0.08 * hA) * uAerial * (1.0 - uUnder);',
        '    col = mix(col, mix(vec3(luma(col)), airCol, 0.72), kA);',
        '  }',
        '  // ---------- R82：水下质感（Complementary 风格）：按深度吸收 + 水体散射雾 + 焦散 + Snell 亮窗 + 悬浮微粒 ----------',
        '  if (uUnder > 0.001) {',
        '    float dSu = texture2D(tDepth, uv).x;',
        '    float linU = linD(dSu);',
        '    float distU = clamp(linU, 0.0, 120.0);',
        '    vec3 absorb = exp(-distU * vec3(0.140, 0.040, 0.026));',
        '    col *= mix(vec3(1.0), absorb, uUnder);',
        '    float fogU = 1.0 - exp(-distU * (0.070 + 0.030 * clamp(linU * 0.1, 0.0, 2.0)));',
        '    vec3 wc = uWaterCol * (1.0 - 0.45 * smoothstep(0.0, 28.0, uUnderDepth));',
        '    col = mix(col, wc, fogU * uUnder * 0.94);',
        // R89：焦散从「全屏大块白斑」改成「低头看近处沙底时的细碎光纹」（旧版 7.5 频率 + 0.30 强度，水下满屏糊白）
        '    vec2 cpU = uv * vec2(uAspect, 1.0) * 15.0 + vec2(time * 0.20, -time * 0.15);',
        '    float cU = sin(cpU.x + sin(cpU.y * 1.3 + time * 0.9) * 1.6) * sin(cpU.y * 1.2 + sin(cpU.x * 1.1 - time * 0.7) * 1.7);',
        '    cU = pow(clamp(cU * 0.5 + 0.5, 0.0, 1.0), 6.0);',
        '    float cFade = (1.0 - smoothstep(5.0, 26.0, distU)) * (1.0 - 0.8 * smoothstep(0.0, 14.0, uUnderDepth));',
        '    float downU = smoothstep(0.05, 0.42, -uCamDir.y);',
        '    col += uSunColor * cU * 0.11 * cFade * downU * uUnder * clamp(uWaterCol.g * 5.0, 0.15, 1.0);',
        '    float upU = clamp(uCamDir.y, 0.0, 1.0);',
        '    col += vec3(0.55, 0.86, 0.96) * pow(upU, 5.0) * 0.22 * uUnder;',
        '    vec2 mu = (uv + vec2(time * 0.011, -time * 0.008)) * 90.0;',
        '    float mote = step(0.994, hash12(floor(mu))) * smoothstep(0.5, 1.0, 1.0 - length(fract(mu) - 0.5) * 2.0);',
        '    col += vec3(0.45, 0.72, 0.78) * mote * 0.35 * uUnder * max(uSunVis, 0.25);',
        '    col = mix(col, col * vec3(0.90, 0.99, 1.06), uUnder);',
        // R88：水下气泡（按列上升的亮环）+ 近水面时的波浪水线（镜头刚没入 / 快浮出时横贯视野）
        '    {',
        '      vec2 bp = uv * vec2(uAspect, 1.0);',
        '      float bxi = floor(bp.x * 22.0);',
        '      float bh = hash12(vec2(bxi, 3.7));',
        '      float bph = fract(bh + time * (0.045 + 0.05 * bh));',
        '      float by = bph * 1.25 - 0.12;',
        '      float bx = (bxi + 0.5 + 0.34 * sin(bh * 37.0 + time * 1.3 + bph * 9.0)) / 22.0;',
        '      float bd = length(vec2(bp.x - bx, bp.y - by));',
        '      float br = 0.006 + 0.008 * fract(bh * 7.31);',
        '      float bub = smoothstep(br, br * 0.5, bd) * (0.25 + 0.75 * smoothstep(0.0, br * 0.8, bd)) * step(0.58, fract(bh * 13.7));',
        '      col += vec3(0.62, 0.86, 0.94) * bub * 0.34 * uUnder * max(uSunVis, 0.3);',
        '    }',
        '    float wlK = smoothstep(0.62, 0.02, uUnderDepth) * uUnder;',
        '    if (wlK > 0.001) {',
        '      float wlY = 0.5 + uCamDir.y * 0.85 + sin(uv.x * 17.0 + time * 2.1) * 0.014 + sin(uv.x * 33.0 - time * 1.6) * 0.006;',
        '      float wlD = abs(uv.y - wlY);',
        '      float wl = (smoothstep(0.016, 0.0, wlD) * 0.75 + smoothstep(0.11, 0.0, wlD) * 0.25) * wlK;',
        '      col = mix(col, vec3(0.72, 0.90, 0.95), wl * 0.55);',
        '    }',
        '  }',
        // ---------- 丁达尔效应：屏幕空间径向体积光（朝太阳方向累积被遮挡的亮部 → 建筑/树/云间自然漏出光柱） ----------
        '  float lum0 = luma(col);',
        '  float godStrong = clamp(uGod * 1.15 - 1.0, 0.0, 0.95);',
        '  if (uGod > 0.001 && (uSunVis > 0.001 || uCloudOcc > 0.03 || godStrong > 0.001)) {',
        '    vec2 ds = (uv - uSun) * vec2(uAspect, 1.0);',
        '    float distS = length(ds);',
        '    vec2 dirS = ds / max(distS, 1e-4);',
        // R73：云隙光柱——真正由「云缝」驱动：天空层在太阳周围 16 个方位实时算出云隙开度 uGap[]（1=缝，0=云挡死），
        // 这里按像素相对太阳的方位插值出该方向的缝开度：有缝的方向光柱才透出来，被云挡住的方向没有光柱。
        '    float angG = atan(dirS.y, dirS.x);',
        '    float fa = (angG + 3.14159265) * 2.54647909;',   // *16/(2π)
        '    float f0 = floor(fa); float ff = fract(fa); ff = ff * ff * (3.0 - 2.0 * ff);',
        '    int i0 = int(mod(f0, 16.0)); int i1 = int(mod(f0 + 1.0, 16.0));',
        '    float g0 = 1.0; float g1 = 1.0;',
        '    for (int k = 0; k < 16; k++) { if (k == i0) g0 = uGap[k]; if (k == i1) g1 = uGap[k]; }',
        '    float gap = mix(g0, g1, ff);',
        // 角向 1D 细束噪声：让一条云缝里再分出几根细光柱
        '    float na = angG * 9.5 + time * 0.035; float ia = floor(na); float ffa = fract(na); ffa = ffa * ffa * (3.0 - 2.0 * ffa);',
        '    float sn = mix(hash12(vec2(ia, 1.7)), hash12(vec2(ia + 1.0, 1.7)), ffa) * 0.72',
        '             + mix(hash12(vec2(ia * 2.1, 4.1)), hash12(vec2((ia + 1.0) * 2.1, 4.1)), ffa) * 0.28;',
        '    float streak = 0.50 + 0.74 * sn;',
        // 前景遮挡：楼/树/近景云块在「像素→太阳」连线上挡住光线的一段段减光（13 步抖动采样）
        '    float jit = fract(sin(dot(uv * vec2(uAspect, 1.0), vec2(12.9898, 78.233))) * 43758.5453);',
        // R74：光柱遮挡采样分级——太阳附近（distS ≤ 0.9，真正看得出光柱的区域）保持原 13 步；外圈降到 6 步；
        // 更远处 reach < 0.035 光柱本身已衰减到看不见，整段 13 次纹理采样直接跳过（多数像素不再采样）
        '    float reach = exp(-distS * 1.65) * smoothstep(0.004, 0.05, distS);',
        '    float occ = 0.0;',
        '    if (reach > 0.035) {',
        '      float nS = distS > 0.9 ? 6.0 : 13.0;',
        '      for (int i = 0; i < 13; i++) {',
        '        float fi = float(i);',
        '        if (fi >= nS) break;',
        '        vec2 sp = mix(uv, uSun, (fi + jit) / nS);',
        '        float li = luma(texture2D(tScene, clamp(sp, vec2(0.004), vec2(0.996))).rgb);',
        '        occ += max(0.46 - li, 0.0) * (1.0 - fi * 0.045);',
        '      }',
        '      occ *= 13.0 / nS;',
        '    }',
        '    float openF = clamp(1.0 - occ * 2.2, 0.08, 1.0);',
        '    float haze = exp(-distS * 0.55);',
        '    float cloudBoost = 0.24 + 0.85 * clamp(uCloudOcc, 0.0, 1.0);',
        '    float visG = clamp(uSunVis * 0.70 + uCloudOcc * 0.70 + godStrong * 0.4, 0.0, 1.0);',
        '    float shaft = gap * streak * openF * reach * cloudBoost * visG;',
        '    shaft *= (1.0 - 0.62 * smoothstep(0.80, 0.99, lum0));',
        '    float beamNoise = fract(sin(dot(uv * vec2(uAspect, 1.0) * 731.0, vec2(12.9898, 78.233))) * 43758.5453);',
        '    col += uSunColor * shaft * (0.46 + 0.14 * beamNoise) * uGod;',
        // 太阳周围的大气散射辉光（云挡日时柔和的光雾，不产生硬边）
        '    float ambient = (0.08 + uCloudOcc * 0.20 + godStrong * 0.25) * exp(-distS * 1.2) * (0.35 + 0.65 * gap) * visG * haze * 0.075;',
        '    col += uSunColor * ambient * uGod;',
        '  }',
        // ---------- 镜头光斑：六向星芒 + 彩虹光扇（可单独关）+ 六边形光圈鬼影（可单独关） ----------
        '  if ((uFlare > 0.001 || uHex > 0.001 || uRainbow > 0.001) && uSunVis > 0.001) {',
        '    vec2 ps = (uv - uSun) * vec2(uAspect, 1.0);',
        '    float rr = length(ps);',
        '    if (uFlare > 0.001) {',
        '      float halo = exp(-rr * 7.0) * 0.050 + exp(-rr * 22.0) * 0.125;',
        '      col += uSunColor * halo * uSunVis * uFlare;',
        '      float ang = atan(ps.y, ps.x);',
        '      float spikes = pow(abs(cos(ang * 3.0)), 44.0);',
        '      col += uSunColor * spikes * (exp(-rr * 5.0) * 0.44 + exp(-rr * 2.2) * 0.05) * uSunVis * uFlare;',
        '      col += uSunColor * exp(-abs(ps.y) * 150.0) * exp(-abs(ps.x) * 3.2) * 0.14 * uSunVis * uFlare;',
        '    }',
        // 彩虹色散光扇：正对太阳时模拟人眼/镜头衍射的虹彩光晕，关闭后完全消失
        '  if (uRainbow > 0.001) {',
        '    float rAng = atan(ps.y, ps.x);',
        '    float ring = exp(-rr * 12.0) * 0.16 + exp(-rr * 4.2) * 0.035;',
        '    vec3 rb = 0.5 + 0.5 * cos(rr * 52.0 + rAng * 0.6 + vec3(0.0, 2.094, 4.188));',
        '    float fan = pow(abs(cos(rAng * 3.0 + 0.3)), 2.2);',
        '    col += rb * ring * (0.35 + 0.65 * fan) * uSunVis * uRainbow * 1.55;',
        '    float wedge = exp(-abs(sin(rAng * 6.0)) * 5.0) * exp(-rr * 5.5) * 0.10;',
        '    vec3 wb = 0.55 + 0.45 * cos(rr * 38.0 + vec3(0.2, 2.2, 4.2));',
        '    col += wb * wedge * uSunVis * uRainbow;',
        '  }',
        '  if (uHex > 0.001) {',
        '    vec2 axis = vec2(0.5) - uSun;',
        '    float gv = smoothstep(0.0, 0.12, uv.x) * smoothstep(0.0, 0.12, 1.0 - uv.x) * smoothstep(0.0, 0.12, uv.y) * smoothstep(0.0, 0.12, 1.0 - uv.y);',
        // R74 性能：12 个鬼影全部落在「太阳 → 屏幕中心 → 对侧延伸 6 倍」这条线上（半宽 ≤ 0.075 的带状区）。
        // 先算像素到这条线段的距离，带外像素直接跳过整套鬼影计算；带内把场景亮度采样提到循环外（原来 9 个鬼影各采一次）。
        '    vec2 pAs = vec2(uv.x * uAspect, uv.y);',
        '    vec2 sAs = vec2(uSun.x * uAspect, uSun.y);',
        '    vec2 cAs = vec2(0.5 * uAspect, 0.5);',
        '    vec2 aAx = cAs - sAs;',
        '    float aT = clamp(dot(pAs - sAs, aAx) / max(dot(aAx, aAx), 1e-5), 0.92, 6.05);',
        '    float aD = length(pAs - (sAs + aAx * aT));',
        '    if (aD < 0.095) {',
        '      float bright = 1.0 - smoothstep(0.0, 0.55, luma(texture2D(tScene, clamp(uv, vec2(0.002), vec2(0.998))).rgb));',
        '      for (int i = 0; i < 9; i++) {',
        '        float fi = float(i);',
        '        float k = 0.5 + fi * 0.31;',
        '        vec2 g = uSun + axis * (k * 2.0);',
        '        float sz = 0.013 + fi * 0.0050 + 0.0028 * mod(fi, 2.0);',
        '        vec2 gp = (uv - g) * vec2(uAspect, 1.0);',
        '        float hd = hexSDF(gp, sz);',
        '        float fill = smoothstep(0.008, -0.008, hd);',
        '        float ring = smoothstep(0.0062, 0.0, abs(hd + 0.004));',
        '        float rim = smoothstep(-0.015, 0.0, hd) * (1.0 - smoothstep(0.0, 0.010, hd));',
        '        vec3 pal = 0.5 + 0.5 * cos(fi * 1.45 + vec3(0.0, 2.094, 4.188));',
        '        pal = mix(pal, vec3(1.0, 0.86, 0.6), 0.35);',
        '        float alpha = (fill * 0.085 + ring * 0.42 + rim * 0.16) * (1.0 - fi * 0.072) * (0.68 + 0.32 * bright);',
        '        vec3 gc = mix(pal, uSunColor, 0.25);',
        '        col += gc * alpha * gv * uSunVis * uHex;',
        '      }',
        '      for (int j = 0; j < 3; j++) {',
        '        float fj = float(j);',
        '        vec2 g2 = uSun + axis * (1.25 + fj * 0.62);',
        '        vec2 q = (uv - g2) * vec2(uAspect, 1.0);',
        '        float hd2 = hexSDF(q, 0.011 + fj * 0.004);',
        '        float a2 = smoothstep(0.005, -0.005, hd2) * 0.24;',
        '        vec3 p2 = 0.5 + 0.5 * cos(fj * 2.2 + vec3(0.0, 2.094, 4.188));',
        '        col += mix(p2, vec3(1.0, 0.9, 0.72), 0.5) * a2 * gv * uSunVis * uHex;',
        '      }',
        '    }',
        '  }',
        '  }',
        // ---------- 锐化（超高画质）：4 邻域反遮罩，把超采样后的细节再提一档 ----------
        '  if (uSharp > 0.001) {',
        '    vec3 nb = texture2D(tScene, uv + vec2(uTexel.x, 0.0)).rgb + texture2D(tScene, uv - vec2(uTexel.x, 0.0)).rgb + texture2D(tScene, uv + vec2(0.0, uTexel.y)).rgb + texture2D(tScene, uv - vec2(0.0, uTexel.y)).rgb;',
        '    col += (col - nb * 0.25) * uSharp;',
        '  }',
        '  if (abs(uSat - 1.0) > 0.001) { float lg = luma(col); col = mix(vec3(lg), col, uSat); }',
        // R42 光影修复：后处理通路与直出通路统一——先套真实曝光（sky.js 每帧写的 renderer.toneMappingExposure），再走完整 ACES，再精确 sRGB OETF。
        // 旧实现只混了 ~25% 的 ACES（mix 0.72*film）且完全忽略曝光，导致后处理开/关亮度不一致、高光提前死白、黄昏夜晚曝光不生效。
        '  col *= max(uExposure, 0.05);',
        // 电影调色：冷阴影 + 暖高光分离色调（在曝光后的线性域做，不篡改 ACES 曲线）
        '  if (uFilm > 0.001) {',
        '    float lg = luma(col);',
        '    vec3 warm = col * vec3(1.06, 1.0, 0.93);',
        '    vec3 cool = col * vec3(0.93, 0.99, 1.08);',
        '    col = mix(col, mix(cool, warm, smoothstep(0.10, 0.78, lg)), 0.55 * uFilm);',
        '  }',
        '  col = max(col, 0.0);',
        '  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);',
        '  col = clamp(col, 0.0, 1.0);',
        '  vec3 loS = col * 12.92;',
        '  vec3 hiS = 1.055 * pow(max(col, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;',
        '  col = mix(loS, hiS, step(vec3(0.0031308), col));',
        // R93[C] 电影 S 曲线：温和拉开明暗层次，保留高光细节不死白
        '  if (uClarity > 0.001) {',
        '    col = mix(col, smoothstep(0.0, 1.0, col), 0.26 * uClarity);',
        '  }',
        '  col *= 1.0 - uVig * smoothstep(0.26, 0.92, length(d * vec2(1.12, 1.0)));',
        '  float g = fract(sin(dot(uv * vec2(1234.5, 5678.9), vec2(12.9898, 78.233))) * 43758.5453);',
        '  col += (g - 0.5) * 0.005 * uGrain * 2.0;',
        '  gl_FragColor = vec4(col, 1.0);',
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
    var prR = E.profile || {};
    // 高 1.0；中 0.85；低 0.62（偏糊，省性能）
    // R74 性能：超高不再在 dpr 里叠 1.25× 超采样——那等于凭空多烧 56% 像素（1080p 下场景/合成 RT 都到 2400×1350，
    // 2K/4K 屏更是 3200×1800 起），独显在 2K/4K 屏上会被填充率直接拖到 50 帧上下。
    // 改回原生分辨率渲染 + FXAA + 锐化（观感几乎无损）；要更锐利的用户仍可在 设置→高级画质 手动开 SSAA 1.5×。
    var qK = E.quality === 'medium' ? 0.85 : (E.quality === 'low' ? 0.62 : 1.0);
    // R37：无 GPU / 手机端也能开任意档位（含超高），内部像素预算按设备缩放，并交给自适应阶梯保帧率
    // R59：核显轻薄本（weak）按 0.85 缩放像素预算——UHD 630 这类核显填充率撑不起全分辨率超高/高画质
    // R83b：核显（weak）跑超高/高时再压一档像素预算——610M 级核显填充率撑不起 0.85×全分辨率后处理，
    // 实测 9~18fps；0.72×0.85 后处理 RT 有效像素约 ×0.68，观感仍明显强于均衡档（0.82×0.85 直出无后期细节损失）
    var devK = prR.software ? 0.62 : (prR.mobile ? 0.82 : (prR.weak ? ((E.quality === 'ultra' || E.quality === 'high') ? 0.72 : 0.85) : 1.0));
    var dpr = Math.min(window.devicePixelRatio || 1, wCap) * qK * (E.settings.resScale || 1.0) * devK;
    // R74：像素预算——超高在独显上最多渲染 3.7M 像素/帧（≈2560×1440 原生）。2K 以上/超宽屏/4K 超出时按比例收内部比例，
    // 宁可轻微上采样也不让帧率掉出 60（UI 是 DOM，不受影响）。
    if (!prR.weak && !prR.software && !prR.mobile && E.quality === 'ultra') {
      var px0 = w * h * dpr * dpr;
      var PXBUDGET = 3.7e6;
      if (px0 > PXBUDGET) dpr *= Math.sqrt(PXBUDGET / px0);
    }
    E._dpr = dpr;
    E.renderer.setPixelRatio(dpr);
    E.renderer.setSize(w, h, false);
    if (E.camera) { E.camera.aspect = w / h; E.camera.updateProjectionMatrix(); }
    if (E.post && E.post.ready) {
      var pw = Math.max(4, Math.floor(w * dpr)), ph = Math.max(4, Math.floor(h * dpr));
      // 场景 RT：超高 1.0x 原生（锐利）、高 0.92x、中 0.85x；核显超高压到 0.85x 省填充率；高级画质里的「超采样倍率」再乘进来（相当于 SSAA）
      var rtK = E.quality === 'ultra' ? (prR.weak ? 0.85 : 1.0) : (E.quality === 'high' ? 0.92 : 0.85);
      var ssK = (E.quality === 'low' || !E.settings.post) ? 1.0 : Math.max(1.0, Math.min(1.5, E.settings.ssaa || 1.0));
      var sw = Math.max(4, Math.floor(pw * rtK * ssK)), sh2 = Math.max(4, Math.floor(ph * rtK * ssK));
      E.post.rtScene.setSize(sw, sh2);
      if (E.post.depthTex) { E.post.depthTex.image.width = sw; E.post.depthTex.image.height = sh2; E.post.depthTex.needsUpdate = true; }
      if (E.post.matComposite && E.post.matComposite.uniforms.uTexel) E.post.matComposite.uniforms.uTexel.value.set(1 / sw, 1 / sh2);
      var bw = Math.max(4, Math.floor(pw / 4)), bh = Math.max(4, Math.floor(ph / 4));
      E.post.rtA.setSize(bw, bh); E.post.rtB.setSize(bw, bh); E.post.rtC.setSize(bw, bh);
      E.post.matBlur.uniforms.texel.value.set(1 / bw, 1 / bh);
    }
  };

  var _potKeys = ['post', 'ssaa', 'resScale', 'viewDist', 'bloom', 'god', 'flare', 'ssao', 'sharp', 'ca', 'vig', 'film', 'grain', 'textures', 'hiWater', 'shadows', 'realism'];
  var _potForced = { post: false, ssaa: 1.0, resScale: 0.5, viewDist: 350, bloom: 0, god: 0, flare: 0, ssao: 0, sharp: 0, ca: 0, vig: 0, film: 0, grain: 0.12, textures: false, hiWater: false, shadows: false, realism: 0 };
  // R83：画质预设真正下发全套开关。R82 以前 setQuality 只改 E.quality 字符串，
  // 不碰 post / shadows / hiWater / textures / resScale / viewDist 等设置，
  // 于是「手动全关后点超高」几乎什么都没打开，最低/最高画质帧率几乎一样。
  // 仅在设置页主动点预设时 applyPreset=true；启动读档与自动降档都传 false，保留玩家微调。
  var _qPresets = {
    low:    { post: false, resScale: 0.65, viewDist: 350,  shadows: false, hiWater: false, textures: true, horizon: true, horizonDist: 2200, bloom: 0.35, god: 0.45, flare: 0.4, ssao: 0,    ca: 0,    grain: 0.12, sharp: 0,    ssaa: 1.0, aa: 'fxaa', rainbow: false, hex: false, film: 0.2,  sat: 1.0,  realism: 0 },
    medium: { post: true,  resScale: 0.82, viewDist: 720,  shadows: true,  hiWater: true,  textures: true, horizon: true, horizonDist: 3200, bloom: 0.5,  god: 0.7,  flare: 0.7, ssao: 0,    ca: 0.15, grain: 0.16, sharp: 0.3,  ssaa: 1.0, aa: 'fxaa', rainbow: true,  hex: true,  film: 0.3,  sat: 1.04, realism: 1 },
    high:   { post: true,  resScale: 1.0,  viewDist: 720,  shadows: true,  hiWater: true,  textures: true, horizon: true, horizonDist: 3200, bloom: 0.7,  god: 1.0,  flare: 1.0, ssao: 0.45, ca: 0.25, grain: 0.3,  sharp: 0.55, ssaa: 1.0, aa: 'fxaa', rainbow: true,  hex: true,  film: 0.35, sat: 1.08, realism: 2 },
    ultra:  { post: true,  resScale: 1.0,  viewDist: 1400, shadows: true,  hiWater: true,  textures: true, horizon: true, horizonDist: 4200, bloom: 0.7,  god: 1.0,  flare: 1.0, ssao: 0.65, ca: 0.25, grain: 0.3,  sharp: 0.55, ssaa: 1.0, aa: 'fxaa', rainbow: true,  hex: true,  film: 0.35, sat: 1.08, realism: 2 }
  };
  E.setQuality = function (q, applyPreset) {
    // R37：允许任意设备手动选任意画质（含无 GPU 开超高）；卡顿时自适应阶梯会自动保帧率，不再强制锁死档位
    try {
      if (E.profile && E.profile.software && q === 'ultra' && XF.ui && XF.ui.hud) XF.ui.hud.toast('已尝试超高画质：无独显时帧率不足会自动逐级降档保 30 帧');
    } catch (eQ) { }
    E.quality = q; E.settings.quality = q;
    // R63：「极简」一键档——弱机/云主机救急，等于把用户手动关十几个开关的结果一次做到位
    if (q === 'potato') {
      var stP = E.settings;
      if (!E._potatoPrev) { var _pv0 = E._potatoPrev = {}; for (var _pi = 0; _pi < _potKeys.length; _pi++) _pv0[_potKeys[_pi]] = stP[_potKeys[_pi]]; }
      // R82：resScale 0.9 让极简档内部像素比高画质（0.85×0.92）还高、还关着后期，越省越慢——改为 0.5
      for (var _pj = 0; _pj < _potKeys.length; _pj++) { var _pk = _potKeys[_pj]; stP[_pk] = _potForced[_pk]; }
      E.renderer.shadowMap.enabled = false;
      if (XF.sky && XF.sky.sun) XF.sky.sun.castShadow = false;
      try { if (XF.pbr && XF.pbr.setEnabled) XF.pbr.setEnabled(false); else if (XF.world && XF.world.pbr && XF.world.pbr.setEnabled) XF.world.pbr.setEnabled(false); } catch (eP) { }
      if (E._perf) { E._perf.acc = 0; E._perf.n = 0; E._perf.good = 0; E._perf.cool = 0; E._perf.level = 0; }
      E._perfBase = { post: false, sh: false, rs: 0.5, q: 'potato', vd: 350, ssaa: 1.0, hiW: false };
      E._potatoOn = true;
      if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast('已切到极简档：阴影/后期/写实材质全部关闭、低分辨率 + 350m 视距（手动锁定，可在设置改回）');
    } else if (E._potatoOn) {
      // R82：从极简档切回别的档位时，把极简档强改的设置 / 阴影 / PBR 恢复回来（以前切回高画质阴影还是关的）
      E._potatoOn = false;
      var stR = E.settings, _pv = E._potatoPrev; E._potatoPrev = null;
      if (_pv) { for (var _pr = 0; _pr < _potKeys.length; _pr++) { var _rk = _potKeys[_pr]; if (stR[_rk] === _potForced[_rk]) stR[_rk] = _pv[_rk]; } }
      E._perfBase = null;
      if (stR.shadows !== false && !(E.profile && (E.profile.software || E.profile.mobile))) E.renderer.shadowMap.enabled = true;
      if (stR.textures !== false) { try { if (XF.pbr && XF.pbr.setEnabled && XF.pbr._enabled === false) XF.pbr.setEnabled(true); } catch (ePr) { } }
    }
    if (applyPreset && _qPresets[q]) {
      var stP2 = E.settings, pr2 = _qPresets[q];
      for (var _pk2 in pr2) if (Object.prototype.hasOwnProperty.call(pr2, _pk2)) stP2[_pk2] = pr2[_pk2];
      E.renderer.shadowMap.enabled = !!stP2.shadows;
      E.renderer.shadowMap.type = (q === 'ultra' || q === 'high') ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
      if (XF.sky && XF.sky.sun) XF.sky.sun.castShadow = !!stP2.shadows;
      try { if (XF.pbr && XF.pbr.setEnabled) XF.pbr.setEnabled(stP2.textures !== false); } catch (eP2) { }
      // R83b：核显（含 610M 级）超高/高关 SSAO（12 采样全屏深度采样是合成 pass 最贵的一项），超高视距 1400→1000
      if (E.profile && E.profile.weak && (q === 'ultra' || q === 'high')) { stP2.ssao = 0; if (q === 'ultra') stP2.viewDist = Math.min(stP2.viewDist, 1000); }
      // R93：核显/移动端写实增强上限降到「标准」档，避免 DoF + 接触阴影 + 微观材质叠满拖垮
      if (E.profile && (E.profile.weak || E.profile.mobile || E.profile.software)) stP2.realism = Math.min(stP2.realism || 0, E.profile.software ? 0 : 1);
      if (E._perf) { E._perf.acc = 0; E._perf.n = 0; E._perf.good = 0; E._perf.cool = 0; E._perf.level = 0; }
      E._perfBase = null; E._perfFx = 1; E._perfShCad = 1;
    }
    if (E._perf && E._perfBase) E._perfBase.q = q;
    var _dd = document.documentElement; if (_dd && _dd.classList) _dd.classList[q === 'ultra' ? 'add' : 'remove']('is-ultra');
    E.resize();
    if (XF.sky && XF.sky.applyQuality) XF.sky.applyQuality(q);
    if (XF.realism && XF.realism.applyQuality) XF.realism.applyQuality(q);
    if (XF.realismPro && XF.realismPro.applyQuality) XF.realismPro.applyQuality(q);
    // R82：画质切换立即重算视距剔除（farcull 平时 4 帧一跑且靠相机移动判定）
    try { var _Fc = XF.core && XF.core.farcull; if (_Fc) _Fc._lx = undefined; } catch (eFc) { }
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
    var sd = S.state.sunDir; if (!sd || sd.y < -0.03) return;   // R69：日出/日落低角度太阳也能出光斑
    var sv = S.state.sunVis || 0; if (sv <= 0.002) return;
    cam.getWorldDirection(_camV);
    if (_camV.dot(sd) < -0.02) return;                           // 太阳刚出画外时鬼影链仍能延伸进画面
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
    // R69：太阳被建筑/树挡住时不再完全归零——保留一层 0.22 的鬼影与光晕，云遮时保留 0.2
    o.vis = sv * edge * Math.max(o.occ, 0.22) * (1 - cs * 0.80);
  };

  E.renderFrame = function (dt) {
    var r = E.renderer, post = E.post;
    // R29：开场过场相机扫全城，是最重的时刻——后处理直接关掉，进 play 再恢复
    var opening = !!(XF.game && XF.game.mode === 'opening');
    // R70：低画质/低档位也保留后处理管线——丁达尔光柱、六边形鬼影、镜头光斑都在这里，关掉等于没有光影；
    // 软件渲染/手机/极简档已在初始化里把 settings.post 置 false，不受影响。
    var usePost = post.ready && E.settings.post && !opening;
    var HZ = window.XF && XF.horizon;
    if (!usePost) {
      r.setRenderTarget(null);
      r.render(E.activeScene, E.camera);
      if (HZ && HZ.render) { try { HZ.render(r); } catch (eH) { } }
      return;
    }
    // 1) 场景 → rtScene（含遥远地平线远景层，复用深度）
    // R68 关键修复（R70 恢复）：场景这一遍必须用「线性 HDR」输出，ACES 只在最后合成时做一次。
    // 旧写法材质先各自套一遍 ACES（renderer.toneMapping），合成里再套一遍 → 双重压缩，
    // 天空/云/远景全被压成一片发白的灰雾（用户反馈「开了极高反而雾蒙蒙」的根因）。
    var _tmSave = r.toneMapping;
    r.toneMapping = THREE.NoToneMapping;
    r.setRenderTarget(post.rtScene);
    r.clear();
    r.render(E.activeScene, E.camera);
    if (HZ && HZ.render) { try { HZ.render(r); } catch (eH2) { } }
    r.toneMapping = _tmSave;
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
    var st = E.settings, prf = E.profile || {}, q = E.quality;
    // ---------- R82：水下检测（泳池 / 近岸海水 / 海面以下）→ 驱动水下后处理 + 海面仰视 ----------
    var cpos = E.camera.position, _sub = 0, _depth = 0;
    var _wb = null;
    try { if (XF.world && XF.world.water && XF.world.water.probe) _wb = XF.world.water.probe(cpos.x, cpos.z, cpos.y); } catch (eW) { _wb = null; }
    if (_wb && cpos.y < _wb.surface - 0.08) { _sub = 1; _depth = _wb.surface - cpos.y; }
    else if (!_wb) {
      var _T = XF.world && XF.world.terrain;
      if (_T && _T.SEA_Y !== undefined && cpos.y < _T.SEA_Y - 0.12) {
        var _th = _T.heightAt ? _T.heightAt(cpos.x, cpos.z) : 99;
        if (_th < cpos.y) { _sub = 1; _depth = _T.SEA_Y - cpos.y; }
      }
    }
    E._underK = (E._underK || 0) + (_sub - (E._underK || 0)) * Math.min(1, (dt || 0.016) * 9);
    if (E._underK < 0.002) E._underK = 0;
    var _uk = E._underK;
    cu.uUnder.value = _uk;
    cu.uUnderDepth.value = _depth;
    var _ud = E._uDir || (E._uDir = new THREE.Vector3());
    E.camera.getWorldDirection(_ud);
    cu.uCamDir.value.copy(_ud);
    if (_uk > 0.001) {
      var _sk = XF.sky && XF.sky.state, _fc = _sk && _sk.fogColor;
      var _dayU = _sk ? XF.util.clamp((_sk.sunIntensity === undefined ? 1 : _sk.sunIntensity) * 0.8 + 0.15, 0.12, 1.2) : 0.9;
      // R89：水体散射色压暗成深海青蓝（旧版接近亮天蓝，水下像泡在泳池里）
      if (_fc) cu.uWaterCol.value.setRGB((0.010 + _fc.r * 0.045) * _dayU, (0.048 + _fc.g * 0.105) * _dayU, (0.075 + _fc.b * 0.135) * _dayU);
    }
    var _air = 1 - _uk;   // 水下没有空气里的丁达尔/星芒/光斑
    var svOn = so.vis > 0.004 ? 1 : 0;
    cu.uGod.value = svOn * (st.god !== undefined ? st.god : 1.0) * (E._perfFx === undefined ? 1 : E._perfFx) * _air;
    cu.uFlare.value = svOn * (st.flare !== undefined ? st.flare : 1.0) * (E._perfFx === undefined ? 1 : E._perfFx) * _air;
    cu.uRainbow.value = svOn * (st.rainbow !== false ? 1.0 : 0.0) * (E._perfFx === undefined ? 1 : E._perfFx) * _air;
    cu.uHex.value = svOn * (st.hex !== false ? 1.0 : 0.0) * (E._perfFx === undefined ? 1 : E._perfFx) * _air;
    // R73：云隙光柱输入——太阳被云遮挡程度 + 太阳周围 16 方位云隙开度
    cu.uCloudOcc.value = (XF.sky && XF.sky.state && XF.sky.state.cloudSun) || 0;
    if (XF.sky && XF.sky.gapMask) cu.uGap.value = XF.sky.gapMask;
    // R37 高级画质：所有后期参数都实时读设置页（抗锯齿 / SSAA / 锐化 / SSAO / 电影调色 / 色散 / 暗角 / 颗粒 / 饱和度）
    cu.uAA.value = (st.aa !== 'off') ? 1.0 : 0.0;
    var shQ = q === 'ultra' ? 1.0 : (q === 'high' ? 0.22 : 0.0);
    var fxQ = (E._perfFx === undefined ? 1 : E._perfFx);
    cu.uSharp.value = (st.sharp !== undefined ? st.sharp : 0.55) * 0.55 * shQ * (0.35 + 0.65 * fxQ);
    var sat0 = st.sat !== undefined ? st.sat : 1.08;
    cu.uSat.value = 1.0 + (sat0 - 1.0) * (q === 'ultra' ? 1.0 : (q === 'high' ? 0.6 : (q === 'medium' ? 0.3 : 0.0)));
    cu.uCA.value = (st.ca !== undefined ? st.ca : 0.5) * 0.35 * fxQ;
    cu.uVig.value = (st.vig !== undefined ? st.vig : 0.34) * 0.8;
    cu.uGrain.value = (st.grain !== undefined ? st.grain : 0.5) * 0.14;
    cu.uFilm.value = st.film !== undefined ? st.film : 0.35;
    // R42：把 sky.js 每帧计算的曝光同步进后处理，直出/后处理两条通路共用同一条曝光-ACES-sRGB 管线
    cu.uExposure.value = r.toneMappingExposure || 1.0;
    // 深度 AO：只有 WebGL2 深度纹理存在才开；低/中档按比例减弱，保证性能
    var aoQ = q === 'ultra' ? 1.0 : (q === 'high' ? 0.72 : (q === 'medium' ? 0.34 : 0.0));
    cu.uSSAO.value = post.hasDepth ? (st.ssao !== undefined ? st.ssao : 0.65) * aoQ * fxQ : 0.0;
    cu.tDepth.value = post.hasDepth ? post.rtScene.depthTexture : post.dummyDepth;
    cu.uNear.value = E.camera.near || 0.5; cu.uFar.value = E.camera.far || 4200;
    // R93[B/C] 写实增强参数下发（独立细项开关，全部随 _perfFx 与自适应降档收敛）
    var rk = st.realism || 0;
    var rkf = (rk >= 2 ? 1.0 : (rk === 1 ? 0.62 : 0)) * fxQ;
    cu.uContact.value = post.hasDepth ? (st.realismShadow === false ? 0 : 0.62 * rkf) : 0;
    cu.uDof.value = (st.realismDof === false ? 0 : (rk >= 2 ? 0.85 : 0.55)) * rkf;
    cu.uAerial.value = (st.realismAerial === false ? 0 : (rk >= 2 ? 0.85 : 0.55)) * rkf;
    cu.uClarity.value = (rk >= 2 ? 0.85 : 0.45) * rkf;
    cu.uHalation.value = (rk >= 2 ? 0.72 : 0.38) * rkf;
    var _foc = 11.0;
    if (XF.player) {
      var _p0 = XF.player;
      if (_p0.firstPerson) _foc = 28.0;
      else {
        var _pd = Math.hypot(E.camera.position.x - _p0.x, E.camera.position.y - (_p0.y || 0) - 1.2, E.camera.position.z - _p0.z);
        _foc = Math.max(7.5, Math.min(18.0, _pd + 4.0));
      }
    }
    cu.uDofNear.value = _foc; cu.uDofRange.value = _foc * 1.10;
    cu.uCamPos.value.copy(E.camera.position);
    if (XF.sky && XF.sky.state && XF.sky.state.fogColor) {
      var _fc3 = XF.sky.state.fogColor, _hc3 = XF.sky.state.horizonColor || _fc3;
      cu.uFogCol.value.setRGB(Math.pow(_fc3.r, 2.2), Math.pow(_fc3.g, 2.2), Math.pow(_fc3.b, 2.2));
      cu.uHorCol.value.setRGB(Math.pow(_hc3.r, 2.2), Math.pow(_hc3.g, 2.2), Math.pow(_hc3.b, 2.2));
    }
    r.setRenderTarget(null);
    r.render(post.quadScene, post.quadCam);
  };

  E.start = function () {
    if (E.running) return;
    E.running = true;
    E._last = performance.now();
    // ---------- 自适应画质：卡就自动降档，保证能玩 ----------
    E._perf = { acc: 0, n: 0, cool: 0, level: 0, good: 0, degraded: 0 };
    // R29：?perf=1 性能 HUD——帧时间 / draw call / 三角形 / 着色器程序数 / JS 堆，抓"两分钟一帧"级卡死用
    try {
      if (/[?&]perf=1/.test(location.search) && !E._perfHud) {
        var ph = document.createElement('div');
        ph.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;background:rgba(2,8,16,.78);color:#9fe8ff;font:11px/1.55 Consolas,monospace;padding:7px 11px;border-radius:8px;pointer-events:none;white-space:pre;';
        ph.textContent = 'perf loading…';
        document.body.appendChild(ph);
        E._perfHud = ph;
        E._perfAvg = 0;
      }
    } catch (e0) { }
    // R70：?prof=1 逐系统 CPU 剖析——每个 updater 的毫秒开销直接显示在 perf HUD 里，
    // 不用再靠猜「到底是谁卡」。与 ?perf=1 同开效果最好。
    try {
      if (/[?&]prof=1/.test(location.search)) {
        E._prof = {};          // idx -> 累计 ms
        E._profWin = 0;        // 窗口帧数
      }
    } catch (eP0) { }
    // R35 自适应画质（目标 30~45fps）：按帧时间分 11 级从轻到重逐级让路，低于 30fps 立刻降档（极卡时一窗口降两级），
    // 连续 8 个窗口稳定 >45fps 才升一档，避免来回抖。
    E._perfBase = null;
    E._perf = { acc: 0, n: 0, cool: 0, level: 0, good: 0 };
    E._perfFx = 1.0; // R45：自适应阶梯的轻量后期系数（1=全量，0=关 SSAO/丁达尔/光斑/色散）
    E._perfShCad = 1; // R45：自适应阴影刷新间隔倍率
    E._perfSteps = [
      null,
      { hiWater: 0, rs: 0.82, ss: 1.0, fx: 0.72, say: '帧率偏紧：关闭 FFT 高级海浪 + 动态分辨率（画质档位不变）' },
      { rs: 0.70, fx: 0.52, say: '动态分辨率 70%，收敛部分后期开销' },
      { rs: 0.60, fx: 0.34, say: '动态分辨率 60%，保留材质与光影' },
      { rs: 0.52, fx: 0.18, shcad: 4, say: '动态分辨率 52%，降低阴影刷新频率' },
      { rs: 0.45, fx: 0.22, say: '动态分辨率 45%，压缩重后期（核心光束/光斑保留 22%）' },
      { rs: 0.42, sh: 0, say: '动态分辨率 42%，关闭实时阴影保帧率（保留天空/材质/后处理）' },
      { rs: 0.36, say: '动态分辨率 36%，保留后处理核心光影（光束/光斑/鬼影）' },
      { q: 'high', rs: 0.5, say: '超高压力过大，切到高画质并提高动态分辨率' },
      { rs: 0.42, say: '动态分辨率 42%' },
      { q: 'medium', say: '已切到均衡画质' },
      { rs: 0.36, say: '动态分辨率 36%' },
      { q: 'low', rs: 0.34, say: '已切到流畅画质' },
      { post: 0, rs: 0.3, say: '压力过大：关闭后期处理保帧率' }
    ];
    E._perfApply = function (L) {
      var b = E._perfBase || (E._perfBase = { post: E.settings.post, sh: E.renderer.shadowMap.enabled, rs: E.settings.resScale || 1, q: E.quality, vd: E.settings.viewDist || 720, ssaa: E.settings.ssaa || 1, hiW: E.settings.hiWater !== false, rk: E.settings.realism || 0 });
      var post = b.post, sh = b.sh, rs = b.rs, q = b.q, vd = b.vd, fx = 1.0, cad = 1, ssaa = b.ssaa, hiW = b.hiW, rk = b.rk || 0;
      for (var i = 1; i <= L; i++) {
        var s = E._perfSteps[i]; if (!s) continue;
        if (s.post === 0) post = false;
        if (s.hiWater === 0) hiW = false;
        if (s.sh === 0) sh = false;
        if (s.rs !== undefined) rs = Math.min(rs, s.rs);
        if (s.ss !== undefined) ssaa = Math.min(ssaa, s.ss);
        if (s.fx !== undefined) fx = Math.min(fx, s.fx);
        if (s.shcad !== undefined) cad = Math.max(cad, s.shcad);
        if (s.q) { if (q === 'ultra') q = 'high'; else if (q === 'high') q = 'medium'; else if (q === 'medium') q = 'low'; }
        if (s.vd !== undefined) vd = Math.min(vd, s.vd);
      }
      // R93：保帧阶梯优先让出写实增强（先降极致→标准，再关全套），不动玩家选的画质档位
      if (L >= 1) rk = Math.min(rk, 1);
      if (L >= 3) rk = 0;
      E.settings.post = post; E.settings.viewDist = vd; E.settings.resScale = rs; E.settings.ssaa = ssaa; E.settings.hiWater = hiW; E.settings.realism = rk;
      E._perfFx = fx; E._perfShCad = cad;
      try { E.renderer.shadowMap.enabled = sh; if (XF.sky && XF.sky.sun) XF.sky.sun.castShadow = sh; } catch (eS) { }
      if (E.quality !== q) E.setQuality(q); else E.resize();
      try { console.log('[perf] level=' + L + ' q=' + E.quality + ' res=' + E.settings.resScale + ' fx=' + fx + ' post=' + E.settings.post + ' vd=' + E.settings.viewDist + ' profile=' + JSON.stringify(E.profile)); } catch (eL) { }
    };
    E._perfDown = function (toast) {
      var p = E._perf; if (p.level >= E._perfSteps.length - 1) return false;
      p.level++; E._perfApply(p.level);
      var s = E._perfSteps[p.level]; if (s && s.say && toast) toast(s.say);
      return true;
    };
    E._perfUp = function (toast) {
      var p = E._perf; if (p.level <= 0) return;
      p.level--; E._perfApply(p.level);
      if (toast) toast('帧率稳定，画质回升一档');
    };
    // 兼容旧读取点
    E._autoQuality = function (dt) {
      // 真实经过秒数：不用 E.elapsed（它被 dtmax 压缩，3fps 时走 1 秒真实时间只涨 0.15）
      E._perfReal = (E._perfReal || 0) + dt;
      if (E.settings.autoPerf === false) {
        // R62 手动挡：画质完全锁定、绝不自动改动（用户要求"调好之后不会蹦回去"）。
        // 只在帧率极低时提示一次自救方法，绝不动任何设置。
        var p2 = E._perf;
        if (!p2) return;
        p2.acc += dt; p2.n++;
        if (p2.acc >= 2.5 && p2.n >= 8) {
          var avgM = p2.acc / p2.n;
          p2.acc = 0; p2.n = 0;
          if (avgM > 0.075 && !E._manHintShown && XF.ui && XF.ui.hud && XF.ui.hud.toast) {
            E._manHintShown = true;
            XF.ui.hud.toast('帧率较低（画质已按你的设定锁定）：可在 设置 → 画质与性能 调低「渲染清晰度」换流畅，或切回自动保帧', true);
          }
        }
        return;
      }
      var p = E._perf;
      // R70 的 _frame < 300 门控在 3fps 的机器上要等约 100 秒才开始降档，期间一直 3~5 帧。
      // R81 改时间制：跳过开局 5 秒，之后开局 20 秒内只忽略 >0.6s 的着色器编译/建场景长帧（不清空已累计窗口）。
      if (E._perfReal < 5) { p.acc = 0; p.n = 0; return; }
      if (E._perfReal < 20 && dt > 0.6) return;
      if (p.cool > 0) { p.cool--; return; }
      p.acc += dt; p.n++;
      if (p.acc < 1.6 && p.n < 24) return;
      if (p.n < 4) { p.acc = 0; p.n = 0; return; }
      var avg = p.acc / p.n;
      p.acc = 0; p.n = 0; p.cool = 1;
      var toast = function (t) { if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast(t); };
      if (avg > 0.034) {            // 低于约 30fps → 必须让路
        var n = avg > 0.2 ? 3 : (avg > 0.07 ? 2 : 1);  // 极卡（<5fps）一窗口降三级，<15fps 降两级
        for (var i = 0; i < n; i++) E._perfDown(toast);
        p.good = 0;
      } else if (avg < 0.022 && p.level > 0) { // 稳定超过约 45fps 持续 8 个窗口才回升
        p.good++;
        if (p.good >= 8) { p.good = 0; E._perfUp(toast); p.cool = 6; }
      } else if (avg >= 0.027) { p.good = 0; }
    };
    // R32：远岛显隐必须每帧执行——_autoQuality 有 early-return（cool 2 帧 + 2.5s 窗口），
    // 放在里面切换会迟到 2.5 秒，列车/飞行高速接近时岛会"还没出现"。康岛自管显隐（kangdao.js K.update），
    // 这里只管天空新城。
    E._farRoots = null;      // [{o, cx, cz, r}] 缓存；静态 root 的包围盒只算一次
    E._farVis = function () {
      try {
        var P2 = XF.player, SC = XF.world && XF.world.skycity;
        if (P2 && SC && SC.group) {
          SC.group.visible = Math.abs(P2.x - 6200) < 1900 && Math.abs(P2.z - 2400) < 1300;
        }
        // R34b：静态远景 root 距离剔除。r23_mall 248 mesh + story_places 38 在家（900m 外）仍整组绘制。
        // 用包围球（中心+半径）判断整个 root 是否在视距外——只切"肯定看不见"的，避免误切廊桥/延伸体。
        // R68（R70 恢复）：天空浮岛（skyExpanse）只有进天空王国才画——地面视角下它离玩家 1000m 以上、
        // 早被雾吃掉，却常驻每帧 65 万 tri（实例化 200+ 组），是核显最亏的一笔开销。
        if (P2) {
          var EXG = XF.world && XF.world.skyExpanse;
          if (EXG && EXG.group) {
            var showEX = (P2.y > 90) || !!(XF.game && XF.game._skyZone);
            if (EXG.group.visible !== showEX) EXG.group.visible = showEX;
          }
        }
        if (!P2 || E._frame % 12 !== 0 || (XF.game && XF.game._skyZone)) return;
        if (!E._farRoots) {
          E._farRoots = [];
          var NAMES = /^(r23_mall|r23_scifi|r23_scifi_sky|decoWest|story_places|mall|mallb|scifi|westCoastDetail|cityDeco_)/;
          E.scene.children.forEach(function (o) {
            if (!o.isGroup || !NAMES.test(o.name || '')) return;
            var bx = new THREE.Box3().setFromObject(o);
            if (bx.isEmpty()) return;
            var c = bx.getCenter(new THREE.Vector3()), sz = bx.getSize(new THREE.Vector3());
            E._farRoots.push({ o: o, cx: c.x, cz: c.z, r: Math.sqrt(sz.x * sz.x + sz.z * sz.z) / 2, farHidden: false });
          });
        }
        var VR = (E.settings.viewDist || 720) * 0.92;   // 与相机裁剪距离一致：包围盒整体超出就不画
        E._farRoots.forEach(function (e) {
          var d = Math.hypot(P2.x - e.cx, P2.z - e.cz) - e.r;
          var far = d > VR;
          if (far && !e.farHidden) { e.farHidden = true; e.o.visible = false; }
          else if (!far && e.farHidden) { e.farHidden = false; e.o.visible = true; }
        });
      } catch (e0) { }
    };
    // UI 主题氛围联动（theme.css）：body.night + data-mood（fang/sky/kang）——主循环每 20 帧同步一次
    // 注意：不能放进 _autoQuality（它有 early-return，会永远错过 frame%20 的窗口）
    E._moodSync = function () {
      if (E._frame % 20 !== 0 || typeof document === 'undefined' || !document.body) return;
      try {
        var P2 = XF.player, K2 = XF.world && XF.world.kangdao;
        var mood = 'fang';
        if (P2) {
          if (K2 && P2.x > K2.x + K2.bounds.x0 - 400 && P2.x < K2.x + K2.bounds.x1 + 400 && P2.z > K2.z + K2.bounds.z0 - 400 && P2.z < K2.z + K2.bounds.z1 + 400) mood = 'kang';
          else if (P2.y > 140 && Math.abs(P2.x - 6200) < 2200 && Math.abs(P2.z - 2400) < 1500) mood = 'sky';
        }
        if (document.body.getAttribute('data-mood') !== mood) document.body.setAttribute('data-mood', mood);
        var night = !!(XF.clock && XF.clock.isNight && XF.clock.isNight());
        document.body.classList[night ? 'add' : 'remove']('night');
      } catch (eMood) { }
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
        var _prof = E._prof, _tProf = _prof ? performance.now() : 0;
        for (var i = 0; i < E.updaters.length; i++) {
          var _p0 = _prof ? performance.now() : 0;
          try { E.updaters[i](dt, E.elapsed); } catch (err) { if (!E._errShown) { E._errShown = true; console.error('update error:', err); } }
          if (_prof) _prof[i] = (_prof[i] || 0) + (performance.now() - _p0);
        }
        if (_prof) { E._profWin++; _tProf = 0; }
      }
      // 阴影节流：R74 超高改为 2 帧一刷（4096² 阴影贴图连同全部投影物每帧重画一遍，等于每帧多跑一次全场渲染；
      // 30Hz 以上的阴影刷新在 60 帧下肉眼无感，太阳和建筑本来就静止，只有移动物差 1 帧=16ms）。
      // 高 3 帧、中 4 帧、低 6 帧；开场过场每 12 帧一次
      var shCad = (XF.game && XF.game.mode === 'opening') ? 12 : (E.quality === 'ultra' ? 2 : (E.quality === 'high' ? 3 : (E.quality === 'medium' ? 4 : 6)));
      if (E._perfShCad) shCad *= E._perfShCad;
      if (E.profile && E.profile.weak && shCad < 2) shCad = 2;
      try { E._frame++; if (E._frame % shCad === 0 || E._forceShadow) { E.renderer.shadowMap.needsUpdate = true; E._forceShadow = false; } E.renderFrame(dt); } catch (e2) { if (!E._rerr) { E._rerr = true; console.error('render error:', e2); } }
      E._autoQuality(Math.min(1.5, rawDt));
      try { E._farVis(); } catch (eFv) { }
      try { E._moodSync(); } catch (eMs) { }
      // 性能 HUD：每 15 帧刷新一次（programs 数持续增长 = 着色器重编译风暴；geo/tex 增长 = 每帧分配泄漏）
      if (E._perfHud) {
        E._perfAvg = E._perfAvg ? E._perfAvg * 0.9 + rawDt * 0.1 : rawDt;
        if (!E._gpuName) {
          try {
            var gl = E.renderer.getContext();
            var dbg = gl.getExtension('WEBGL_debug_renderer_info');
            E._gpuName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : 'hidden';
          } catch (e3) { E._gpuName = 'unknown'; }
        }
        if (E._frame % 15 === 0) {
          var inf = E.renderer.info;
          var heap = (performance && performance.memory) ? (performance.memory.usedJSHeapSize / 1048576).toFixed(0) + ' MB' : 'n/a';
          E._perfHud.textContent = 'frame ' + (rawDt * 1000).toFixed(0) + ' ms · ' + (1 / Math.max(0.001, E._perfAvg)).toFixed(1) + ' fps'
            + '\ndraw ' + inf.render.calls + '   tris ' + inf.render.triangles
            + '\ngeo ' + inf.memory.geometries + '   tex ' + inf.memory.textures + '   prog ' + (inf.programs ? inf.programs.length : '?')
            + '\njs heap ' + heap + '   q ' + E.quality + '   res ' + (E.settings.resScale || 1) + '   post ' + (E.settings.post ? 'on' : 'off')
            + '\nperf lv ' + E._perf.level + '/' + (E._perfSteps.length - 1) + '   profile ' + (E.profile.software ? 'software(no-gpu)' : (E.profile.mobile ? 'mobile' : 'gpu'))
            + '\ngpu ' + E._gpuName;
          // R70：?prof=1 时附带「最耗 CPU 的 6 个系统」排行（窗口平均值）
          if (E._prof && E._profWin >= 15) {
            var rows = [];
            for (var pi = 0; pi < E.updaters.length; pi++) {
              if (E._prof[pi] === undefined) continue;
              rows.push({ i: pi, ms: E._prof[pi] / E._profWin, src: String(E.updaters[pi]).slice(0, 60).replace(/\s+/g, ' ') });
            }
            rows.sort(function (a, b) { return b.ms - a.ms; });
            var out2 = '\n— CPU top6 (ms/f) —';
            for (var pr = 0; pr < Math.min(6, rows.length); pr++) out2 += '\n#' + rows[pr].i + ' ' + rows[pr].ms.toFixed(2) + '  ' + rows[pr].src;
            E._perfHud.textContent += out2;
            E._prof = {}; E._profWin = 0;
          }
        }
      }
    }
    requestAnimationFrame(loop);
  };
})();
