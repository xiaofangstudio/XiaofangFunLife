/* 小方趣生活 · 天空与光照：大气渐变、太阳/月亮、程序化云层、星空、雨、闪电、雾
 * 时间由 XF.clock 驱动；输出 XF.sky.state 供海面等共享。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;

  var S = {
    sun: null, moon: null, hemi: null, dome: null, domeMat: null, rain: null, rainPos: null,
    flash: 0, flashTimer: 20, flashLight: null,
    state: {
      sunDir: new THREE.Vector3(0.4, 0.7, 0.3), sunColor: new THREE.Color(0xfff2d6),
      topColor: new THREE.Color(0x2a6cc0), horizonColor: new THREE.Color(0xa9d7f4),
      fogColor: new THREE.Color(0xc6e2f4), fogDensity: 0.00018, sunIntensity: 1.1,
      day: 1, night: 0, dusk: 0, sunVis: 1
    }
  };
  window.XF.sky = S;

  var C = {
    dayTop: new THREE.Color(0x2168c8), dayHor: new THREE.Color(0x8fcbf2), daySun: new THREE.Color(0xfff0d0), dayFog: new THREE.Color(0xbfe0f5),
    duskTop: new THREE.Color(0x2f3f7c), duskHor: new THREE.Color(0xff9b63), duskSun: new THREE.Color(0xffb272), duskFog: new THREE.Color(0xe8a283),
    nightTop: new THREE.Color(0x050a19), nightHor: new THREE.Color(0x0d1c32), nightSun: new THREE.Color(0x8fa8de), nightFog: new THREE.Color(0x0b1626),
    greyTop: new THREE.Color(0x69798a), greyHor: new THREE.Color(0xb7c4cf), greyFog: new THREE.Color(0xb3c1cc),
    stormTop: new THREE.Color(0x39424e), stormHor: new THREE.Color(0x6c7883), stormFog: new THREE.Color(0x66727d),
    top: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), fog: new THREE.Color(),
    ground: new THREE.Color(0x5b6168)
  };

  S.init = function (scene) {
    // ---------- 天穹 ----------
    var geo = new THREE.SphereGeometry(4200, 40, 24);
    var mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x2764b8) }, uHor: { value: new THREE.Color(0xa9d7f4) },
        uSunColor: { value: new THREE.Color(0xfff3d9) }, uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.3) },
        uMoonDir: { value: new THREE.Vector3(-0.4, -0.7, -0.3) },
        uTime: { value: 0 }, uCloud: { value: 0.2 }, uOvercast: { value: 0 }, uNight: { value: 0 }, uDusk: { value: 0 }, uSunVis: { value: 1 }
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; }',
      fragmentShader: [
        'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSunColor; uniform vec3 uSunDir; uniform vec3 uMoonDir;',
        'uniform float uTime; uniform float uCloud; uniform float uOvercast; uniform float uNight; uniform float uDusk; uniform float uSunVis;',
        'varying vec3 vDir;',
        'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
        '  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }',
        'float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<5;i++){ s += a*noise(p); p = p*2.03 + vec2(3.1,1.7); a *= 0.5; } return s; }',
        'void main(){',
        '  vec3 dir = normalize(vDir);',
        '  float y = clamp(dir.y, -0.05, 1.0);',
        '  float h = pow(1.0 - max(y, 0.0), 2.6);',
        '  vec3 col = mix(uTop, uHor, h);',
        '  // 太阳与霞光',
        '  float sd = max(dot(dir, normalize(uSunDir)), 0.0);',
        '  col += uSunColor * (pow(sd, 1200.0) * 10.0 + pow(sd, 32.0) * 0.28 + pow(sd, 4.0) * 0.09) * uSunVis;',
        '  // 程序化云层（平面投影）',
        '  if (dir.y > 0.008) {',
        '    vec2 p = dir.xz / (dir.y + 0.14) * 1.05 + vec2(uTime * 0.0045, uTime * 0.0018);',
        '    float f = fbm(p * 1.15);',
        '    float f2 = fbm(p * 2.7 + 7.3);',
        '    float cov = clamp(uCloud * 1.05 + 0.08, 0.0, 1.0);',
        '    float c = smoothstep(0.62 - cov * 0.42, 0.86, f * 0.72 + f2 * 0.28);',
        '    c *= smoothstep(0.008, 0.16, dir.y);',
        '    vec3 cloudCol = mix(vec3(1.0, 0.975, 0.94), vec3(0.56, 0.62, 0.70), uOvercast);',
        '    cloudCol *= mix(0.30, 1.0, clamp(uSunVis + 0.25, 0.0, 1.0));',
        '    cloudCol += uSunColor * pow(sd, 6.0) * 0.35 * uSunVis;',
        '    cloudCol = mix(cloudCol, vec3(1.0, 0.60, 0.40), uDusk * 0.55);',
        '    col = mix(col, cloudCol, c * smoothstep(0.05, 0.5, uCloud + 0.25));',
        '  }',
        '  // 星空',
        '  if (uNight > 0.02 && dir.y > 0.0) {',
        '    vec3 q = dir * 190.0;',
        '    vec3 cell = floor(q);',
        '    float rnd = hash(cell.xy + cell.z * 13.7);',
        '    if (rnd > 0.9945) {',
        '      float tw = 0.65 + 0.35 * sin(uTime * (1.5 + rnd * 4.0) + rnd * 40.0);',
        '      float star = smoothstep(0.55, 0.0, length(fract(q) - 0.5));',
        '      col += vec3(0.85, 0.92, 1.0) * star * tw * uNight * smoothstep(0.0, 0.15, dir.y) * 1.5;',
        '    }',
        '  }',
        '  // 月亮',
        '  float md = max(dot(dir, normalize(uMoonDir)), 0.0);',
        '  col += vec3(0.82, 0.90, 1.0) * (smoothstep(0.9993, 0.99965, md) * 1.8 + pow(md, 160.0) * 0.22) * uNight;',
        '  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), 1.0);',
        '}'
      ].join('\n')
    });
    var dome = new THREE.Mesh(geo, mat);
    dome.frustumCulled = false;
    dome.renderOrder = -10;
    dome.name = 'skydome';
    scene.add(dome);
    S.dome = dome; S.domeMat = mat;

    // ---------- 光照 ----------
    var sun = new THREE.DirectionalLight(0xfff2d6, 1.15);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 420;
    sun.shadow.camera.left = -58; sun.shadow.camera.right = 58; sun.shadow.camera.top = 58; sun.shadow.camera.bottom = -58;
    sun.shadow.bias = -0.0016; sun.shadow.normalBias = 0.12;
    scene.add(sun); scene.add(sun.target);
    S.sun = sun;

    var moon = new THREE.DirectionalLight(0x8fa8ff, 0.0);
    scene.add(moon); scene.add(moon.target);
    S.moon = moon;

    var hemi = new THREE.HemisphereLight(0xcfe4ff, 0x4a5560, 0.42);
    scene.add(hemi);
    S.hemi = hemi;

    // 闪电用的瞬时方向光
    var fl = new THREE.DirectionalLight(0xd6e6ff, 0); fl.position.set(80, 300, -120); scene.add(fl); S.flashLight = fl;

    // ---------- 雨 ----------
    var N = 2200;
    var rg = new THREE.BufferGeometry();
    var arr = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) { arr[i * 3] = (Math.random() - 0.5) * 46; arr[i * 3 + 1] = Math.random() * 26; arr[i * 3 + 2] = (Math.random() - 0.5) * 46; }
    rg.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    var rm = new THREE.PointsMaterial({ color: 0xbcd8f0, size: 0.085, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true });
    var rain = new THREE.Points(rg, rm);
    rain.frustumCulled = false; rain.visible = false;
    scene.add(rain);
    S.rain = rain; S.rainPos = arr;

    // ---------- 云海（开场专用，悬在天空中转站所在高度）----------
    S.buildCloudSea(scene);
  };

  S.buildCloudSea = function (scene) {
    // R18：云海铺满整片天空王国脚下（原 7000×7000 只够盖住新城西边，往东 300m 就露边）
    var geo = new THREE.PlaneGeometry(14000, 14000, 110, 110);
    geo.rotateX(-Math.PI / 2);
    var mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uHor: { value: new THREE.Color(0xffd9b8) } },
      transparent: false,
      vertexShader: [
        'uniform float uTime; varying vec3 vW;',
        'void main(){ vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  wp.y += sin(wp.x * 0.01 + uTime * 0.25) * 6.0 + sin(wp.z * 0.013 - uTime * 0.2) * 5.0;',
        '  vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime; uniform vec3 uHor; varying vec3 vW;',
        'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
        '  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }',
        'float fbm(vec2 p){ float s = 0.0, a = 0.5; for(int i=0;i<5;i++){ s += a*noise(p); p = p*2.02 + vec2(1.7,9.2); a *= 0.5; } return s; }',
        'void main(){',
        '  vec2 p = vW.xz * 0.0042 + vec2(uTime * 0.006, uTime * 0.0035);',
        '  float f = fbm(p * 2.2);',
        '  float f2 = fbm(p * 5.5 + 3.0 + f * 1.4);',
        '  float d = f * 0.68 + f2 * 0.32;',
        '  float body = smoothstep(0.26, 0.66, d);',
        '  vec3 deep = vec3(0.44, 0.55, 0.74);',
        '  vec3 topc = vec3(1.0, 0.98, 0.96);',
        '  vec3 col = mix(deep, topc, smoothstep(0.38, 0.78, d));',
        '  col = mix(col, uHor, 0.28 * (1.0 - body));',
        '  float dist = length(cameraPosition - vW);',
        '  col = mix(col, uHor, smoothstep(900.0, 3200.0, dist));',
        '  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(2.2)), 1.0);',
        '}'
      ].join('\n')
    });
    var m = new THREE.Mesh(geo, mat);
    m.position.set(3000, 302, 3000);
    m.name = 'cloudsea';
    m.visible = false;
    scene.add(m);
    S.cloudSea = m; S.cloudSeaMat = mat;
  };

  S.applyQuality = function (q) {
    if (!S.sun) return;
    var sz = q === 'high' ? 2048 : (q === 'medium' ? 1024 : 512);
    S.sun.shadow.mapSize.set(sz, sz);
    if (S.sun.shadow.map) { S.sun.shadow.map.dispose(); S.sun.shadow.map = null; }
    S.sun.castShadow = q !== 'low';
  };

  var _v = new THREE.Vector3(), _t = new THREE.Color();
  S.update = function (dt, camera, playerPos, forceDay) {
    var c = XF.clock, st = S.state;
    // 太阳方向
    var t = ((c.minutes - 360) / 720) * Math.PI;
    var y = Math.sin(t), x = Math.cos(t);
    _v.set(x, y, 0.36 * Math.max(0.15, y) + 0.1).normalize();
    st.sunDir.copy(_v);
    var sunY = _v.y;
    var day = U.smooth((sunY + 0.06) / 0.30);
    var dusk = Math.max(0, 1 - Math.abs(sunY) / 0.34) * Math.pow(day, 0.45);
    var night = 1 - day;
    var overcast = U.clamp(c.cloud * 1.1, 0, 1);
    var storm = U.clamp(c.storm, 0, 1);

    // 颜色：夜 → 昼 → 黄昏
    C.top.copy(C.nightTop).lerp(C.dayTop, day);
    C.hor.copy(C.nightHor).lerp(C.dayHor, day);
    C.sun.copy(C.nightSun).lerp(C.daySun, day);
    C.fog.copy(C.nightFog).lerp(C.dayFog, day);
    C.top.lerp(C.duskTop, dusk * 0.8); C.hor.lerp(C.duskHor, dusk * 0.85); C.sun.lerp(C.duskSun, dusk * 0.85); C.fog.lerp(C.duskFog, dusk * 0.7);
    // 阴天/雨天
    var grey = U.clamp(overcast * 0.78 + c.rain * 0.25, 0, 0.92) * (0.25 + 0.75 * day);
    C.top.lerp(C.greyTop, grey * 0.85); C.hor.lerp(C.greyHor, grey * 0.85); C.fog.lerp(C.greyFog, grey * 0.85);
    C.top.lerp(C.stormTop, storm * 0.6); C.hor.lerp(C.stormHor, storm * 0.6); C.fog.lerp(C.stormFog, storm * 0.6);

    st.topColor.copy(C.top); st.horizonColor.copy(C.hor); st.sunColor.copy(C.sun); st.fogColor.copy(C.fog);
    st.day = day; st.night = night; st.dusk = dusk;
    // 镜头光斑 / 丁达尔可见度：白天 × 天气（阴云/雨/雾会压掉太阳） × 太阳高度
    st.sunVis = day * U.clamp(1 - overcast * 0.85 - c.rain * 0.55 - storm * 0.5 - c.fog * 0.35, 0, 1) * U.smooth((sunY - 0.015) / 0.09);

    // 雾
    var fogD = 0.00016 + c.fog * 0.00075 + c.rain * 0.00028 + c.cloud * 0.00007 + night * 0.00012;
    st.fogDensity = fogD;
    if (!XF.engine.scene.fog) XF.engine.scene.fog = new THREE.FogExp2(C.fog.getHex(), fogD);
    var scFog = XF.engine.scene.fog;
    scFog.color.copy(C.fog); scFog.density = fogD;

    // 天穹 uniforms
    var u = S.domeMat.uniforms;
    u.uTop.value.copy(C.top); u.uHor.value.copy(C.hor); u.uSunColor.value.copy(C.sun);
    u.uSunDir.value.copy(st.sunDir);
    u.uMoonDir.value.set(-st.sunDir.x * 0.6, Math.abs(st.sunDir.y) * 0.8 + 0.15, -st.sunDir.z * 0.6).normalize();
    u.uTime.value += dt;
    u.uCloud.value = U.clamp(c.cloud + c.rain * 0.3, 0, 1.2);
    u.uOvercast.value = U.clamp(overcast + storm * 0.4, 0, 1);
    u.uNight.value = night * (1 - U.clamp(dusk * 1.2, 0, 1));
    u.uDusk.value = dusk;
    u.uSunVis.value = U.clamp(0.25 + day * 0.95, 0, 1.2) * (1 - overcast * 0.55);
    S.dome.position.copy(camera.position);
    if (S.cloudSeaMat) { S.cloudSeaMat.uniforms.uTime.value += dt; S.cloudSeaMat.uniforms.uHor.value.copy(C.hor); }

    // 光照
    var sunI = (0.12 + 1.04 * day) * (1 - overcast * 0.55 - storm * 0.25) * (1 - c.fog * 0.35);
    st.sunIntensity = Math.max(0.08, sunI);
    var px = playerPos ? playerPos.x : 0, pz = playerPos ? playerPos.z : 0, py = playerPos ? playerPos.y : 0;
    // 阴影相机跟随玩家高度（云上中转站在 y≈320，固定在 y=0 会导致高处完全没有阴影）
    S.sun.position.set(px + st.sunDir.x * 150, py + Math.max(28, st.sunDir.y * 150 + 12), pz + st.sunDir.z * 150);
    S.sun.target.position.set(px, py, pz);
    S.sun.target.updateMatrixWorld();
    S.sun.color.copy(C.sun);
    S.sun.intensity = st.sunIntensity;
    S.sun.visible = st.sunIntensity > 0.05;
    S.moon.position.set(px - st.sunDir.x * 150, py + Math.abs(st.sunDir.y) * 160 + 60, pz - st.sunDir.z * 120);
    S.moon.target.position.set(px, py, pz);
    S.moon.target.updateMatrixWorld();
    S.moon.intensity = night * 0.36 * (1 - overcast * 0.5);
    S.hemi.color.copy(C.top).lerp(C.hor, 0.5);
    S.hemi.groundColor.copy(C.ground).lerp(C.fog, 0.35 * night);
    S.hemi.intensity = 0.22 + day * 0.36 + overcast * 0.12 + dusk * 0.05 + night * 0.10 * (1 - overcast * 0.4);
    S.hemi.color.r += night * 0.05; S.hemi.color.g += night * 0.06; S.hemi.color.b += night * 0.10;
    XF.engine.renderer.toneMappingExposure = 0.88 + dusk * 0.06 + night * 0.05;

    // 雨
    var rainOn = c.rain > 0.06;
    if (S.rain) {
      S.rain.visible = rainOn;
      if (rainOn) {
        var arr = S.rainPos, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
        var speed = 24 + c.storm * 8;
        S.rain.material.opacity = 0.28 + c.rain * 0.35;
        for (var i = 0; i < arr.length; i += 3) {
          arr[i + 1] -= speed * dt;
          arr[i] -= 2.6 * dt * c.wind;
          if (arr[i + 1] < -3) {
            arr[i] = cx + (Math.random() - 0.5) * 46; arr[i + 1] = cy + 12 + Math.random() * 14; arr[i + 2] = cz + (Math.random() - 0.5) * 46;
          }
        }
        S.rain.geometry.attributes.position.needsUpdate = true;
      }
    }
    // 雷雨闪电
    if (c.storm > 0.4) {
      S.flashTimer -= dt;
      if (S.flashTimer <= 0) {
        S.flashTimer = 5 + Math.random() * 10;
        S.flash = 1;
        if (XF.audio && XF.audio.ready) XF.audio.sfx('thunder');
      }
    }
    if (S.flash > 0) { S.flash = Math.max(0, S.flash - dt * 2.8); }
    S.flashLight.intensity = S.flash * S.flash * 4.5;
  };
})();