/* 小方趣生活 · 海面：程序化波浪 + 菲涅尔反射天空色 + 太阳高光 + 岸线浪花 + 雾混合 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};

  var O = { mesh: null, mat: null };
  // 把地形岛岸有向距离烘成一张贴图，海面着色器直接采样——保证浪花 / 浅水带严丝合缝跟着不规则海岸线走
  O.buildCoastTex = function () {
    var Tn = XF.world.terrain; if (!Tn || !Tn.sd) return null;
    var N = 1024, X0 = -1600, Z0 = -1500, W = 3500, H = 3500;
    var data = new Uint8Array(N * N * 4);
    for (var j = 0; j < N; j++) {
      var z = Z0 + (j + 0.5) / N * H;
      for (var i = 0; i < N; i++) {
        var x = X0 + (i + 0.5) / N * W;
        var d = Tn.sd(x, z);
        var v = Math.round(((d / 120 + 1) * 0.5) * 255);
        v = v < 0 ? 0 : (v > 255 ? 255 : v);
        var o = (j * N + i) * 4;
        data[o] = v; data[o + 1] = v; data[o + 2] = v; data[o + 3] = 255;
      }
    }
    var tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    O.coastOrigin = new THREE.Vector2(X0, Z0); O.coastSize = new THREE.Vector2(W, H);
    return tex;
  };
  O.init = function (scene) {
    var geo = new THREE.PlaneGeometry(9000, 9000, 200, 200);
    geo.rotateX(-Math.PI / 2);
    var coastTex = O.buildCoastTex();
    var mat = new THREE.ShaderMaterial({
      // 深度偏移：远距离深度精度有限，把海面稍微推远，避免和沙滩/地形互相穿透出现条纹
      polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 16,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(0.5, 0.6, 0.2) },
        uSunColor: { value: new THREE.Color(0xfff2d0) },
        uSkyTop: { value: new THREE.Color(0x2c6fbb) },
        uSkyHorizon: { value: new THREE.Color(0xa9d7f0) },
        // 果冻海（对齐小说封面）：浅青碧透明，近岸薄荷绿，外海蒂芙尼蓝
        uDeep: { value: new THREE.Color(0x17a6b8) },
        uShallow: { value: new THREE.Color(0x7ff0dc) },
        uMid: { value: new THREE.Color(0x37cfd0) },
        uFogColor: { value: new THREE.Color(0xbfe0f0) },
        uFogDensity: { value: 0.00022 },
        uRain: { value: 0 },
        uSunI: { value: 1.0 },
        uCoast: { value: coastTex },
        uCoastOrigin: { value: O.coastOrigin || new THREE.Vector2(-1600, -1500) },
        uCoastSize: { value: O.coastSize || new THREE.Vector2(3500, 3500) }
      },
      vertexShader: [
        'uniform float uTime;',
        'uniform sampler2D uCoast;',
        'uniform vec2 uCoastOrigin; uniform vec2 uCoastSize;',
        'varying vec3 vWorld;',
        'void main(){',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  float w = sin(wp.x * 0.045 + uTime * 0.8) * 0.35 + sin(wp.z * 0.06 - uTime * 0.65) * 0.3 + sin((wp.x + wp.z) * 0.028 + uTime * 0.45) * 0.4;',
        '  // 靠岸 / 陆地上方浪高衰减到 0（避免浪峰盖到沙滩和城区），外海正常起伏',
        '  vec2 cuv = (wp.xz - uCoastOrigin) / uCoastSize;',
        '  float sdv = texture2D(uCoast, clamp(cuv, 0.001, 0.999)).r * 240.0 - 120.0;',
        '  float calm = smoothstep(14.0, 150.0, sdv);',
        '  wp.y += w * (0.02 + 0.48 * calm);',
        '  vWorld = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime; uniform vec3 uSunDir; uniform vec3 uSunColor; uniform vec3 uSkyTop; uniform vec3 uSkyHorizon;',
        'uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uMid; uniform vec3 uFogColor; uniform float uFogDensity; uniform float uRain; uniform float uSunI;',
        'uniform sampler2D uCoast; uniform vec2 uCoastOrigin; uniform vec2 uCoastSize;',
        'varying vec3 vWorld;',
        'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
        '  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }',
        'float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<4;i++){ s += a*noise(p); p*=2.03; a*=0.5; } return s; }',
        'void main(){',
        '  vec2 p = vWorld.xz;',
        '  // 岛岸有向距离：采样地形烘焙的不规则海岸线（凹凹凸凸，不再是一条方块边）',
        '  vec2 cuv = (p - uCoastOrigin) / uCoastSize;',
        '  float sd = texture2D(uCoast, clamp(cuv, 0.001, 0.999)).r * 240.0 - 120.0;',
        '  float t = uTime;',
        '  // 解析法线（多组行波叠加）',
        '  float nx = 0.0, nz = 0.0;',
        '  nx += cos(p.x*0.09 + t*1.1) * 0.10; nz += cos(p.y*0.11 - t*0.9) * 0.10;',
        '  nx += cos((p.x+p.y)*0.17 + t*1.6) * 0.06; nz += cos((p.x-p.y)*0.19 - t*1.3) * 0.06;',
        '  vec2 np = p * 0.35 + vec2(t*0.2, -t*0.15);',
        '  float e = 0.35;',
        '  float n0 = fbm(np); float nX = fbm(np + vec2(e,0.0)); float nY = fbm(np + vec2(0.0,e));',
        '  nx += (n0 - nX) * (0.8 + uRain*1.5); nz += (n0 - nY) * (0.8 + uRain*1.5);',
        '  vec3 N = normalize(vec3(nx, 1.0, nz));',
        '  vec3 V = normalize(cameraPosition - vWorld);',
        '  float fres = 0.025 + 0.975 * pow(1.0 - max(dot(N, V), 0.0), 5.0);',
        '  vec3 R = reflect(-V, N);',
        '  vec3 skyRef = mix(uSkyHorizon, uSkyTop, clamp(R.y * 1.4, 0.0, 1.0));',
        '  // 岛岸浅水、拍岸浪花（跟着沙滩水线 sd≈34m 走）',
        '  // 果冻海：近岸薄荷绿浅滩 → 蒂芙尼蓝中层 → 外海青碧，天空反射压低，整体像透明果冻',
        '  float shallow = 1.0 - smoothstep(30.0, 235.0, sd);',
        '  float midT = 1.0 - smoothstep(110.0, 640.0, sd);',
        '  vec3 waterCol = mix(uDeep, uMid, midT * 0.88);',
        '  waterCol = mix(waterCol, uShallow, shallow * 0.9);',
        '  waterCol += vec3(0.06, 0.11, 0.09) * (1.0 - smoothstep(0.0, 55.0, sd));',
        '  vec3 col = mix(waterCol, skyRef * vec3(0.72, 0.96, 0.96), fres * 0.40);',
        '  // 太阳高光',
        '  float sunD = max(dot(R, normalize(uSunDir)), 0.0);',
        '  col += uSunColor * (pow(sunD, 260.0) * 4.0 + pow(sunD, 24.0) * 0.35) * uSunI;',
        '  // 岸线浪花：只在贴岸的浅水带出现，由噪声打散成不规则白沫（不再出现一圈圈等距泡沫带）',
        '  float lipN = fbm(p * 0.35 + vec2(t * 0.22, -t * 0.16));',
        '  float lipN2 = fbm(p * 0.11 - vec2(t * 0.08, t * 0.05));',
        '  float shore = (1.0 - smoothstep(26.0, 54.0, sd)) * smoothstep(3.0, 20.0, sd);',
        '  float lipW = 0.5 + 0.5 * sin(sd * 0.62 - t * 2.1 + lipN * 6.5);',
        '  float foam = shore * smoothstep(0.42, 0.86, lipW * (0.35 + 0.85 * lipN) + lipN2 * 0.25 - 0.12);',
        '  float foam2 = shore * smoothstep(0.62, 0.9, lipN2 + 0.35 * sin(sd * 1.4 - t * 3.2 + lipN * 4.0)) * 0.55;',
        '  foam = clamp(foam + foam2, 0.0, 1.0);',
        '  col = mix(col, vec3(0.93, 0.97, 1.0), clamp(foam, 0.0, 1.0) * 0.85);',
        '  // 雾',
        '  float d = length(cameraPosition - vWorld);',
        '  float fogF = 1.0 - exp(-d * uFogDensity);',
        '  col = mix(col, uFogColor, fogF);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = XF.world.terrain.SEA_Y;
    mesh.name = 'ocean';
    mesh.frustumCulled = false;
    scene.add(mesh);
    O.mesh = mesh; O.mat = mat;
    return mesh;
  };

  O.update = function (dt, skyState) {
    if (!O.mat) return;
    var u = O.mat.uniforms;
    u.uTime.value += dt;
    if (skyState) {
      u.uSunDir.value.copy(skyState.sunDir);
      u.uSunColor.value.copy(skyState.sunColor);
      u.uSkyTop.value.copy(skyState.topColor);
      u.uSkyHorizon.value.copy(skyState.horizonColor);
      u.uFogColor.value.copy(skyState.fogColor);
      u.uFogDensity.value = skyState.fogDensity;
      u.uSunI.value = skyState.sunIntensity;
    }
    u.uRain.value = XF.clock.rain;
  };
  XF.world.ocean = O;
})();