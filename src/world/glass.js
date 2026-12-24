/* 小方趣生活 · 玻璃系统（glass.js）
 * 全场景玻璃统一为「无色镜面」：颜色中性近白、粗糙度极低、双面可见、带 PMREM 环境反射，
 * 朝向相机越斜反射越强（Fresnel 近似），正视时几乎全透 —— 内外都能互相看到。
 * 之前各模块各自 new 的浅蓝/深蓝色块（tunnelGlass、matGlass、glassDark…）全部收敛到这里，
 * 只保留 2–3 个共享材质实例，不增加 draw call。
 * 用法：XF.world.glass.mat('pane' | 'thick' | 'frost' | 'tint', {...})
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var G = { mats: {}, made: [], _q: [] };
  XF.world.glass = G;

  function reg(m) {
    var FX = XF.realismFX;
    if (FX && FX.registerEnv) { FX.registerEnv(m, m.userData.gEnv || 1.5); return; }
    G._q.push(m);
  }
  // 所有脚本加载完成后（realism_fx 已在末尾）补登记
  setTimeout(function () {
    for (var i = 0; i < G._q.length; i++) {
      var m = G._q[i], FX = XF.realismFX;
      if (FX && FX.registerEnv) FX.registerEnv(m, m.userData.gEnv || 1.5);
    }
    G._q.length = 0;
  }, 0);

  function make(o) {
    o = o || {};
    var minA = o.minAlpha === undefined ? 0.055 : o.minAlpha;
    var maxA = o.maxAlpha === undefined ? 0.66 : o.maxAlpha;
    var m = new THREE.MeshStandardMaterial({
      color: o.color === undefined ? 0xffffff : o.color,
      metalness: o.metalness === undefined ? 0.32 : o.metalness,
      roughness: o.roughness === undefined ? 0.035 : o.roughness,
      transparent: true,
      opacity: o.opacity === undefined ? 0.2 : o.opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: o.env === undefined ? 1.5 : o.env
    });
    m.userData.glass = true;
    m.userData.gEnv = o.env === undefined ? 1.5 : o.env;
    m.userData.noMerge = false;
    m.renderOrder = o.renderOrder === undefined ? 4 : o.renderOrder;
    // Fresnel：正视透明、掠射反光（玻璃最有辨识度的物理表现）
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uGMin = { value: minA };
      sh.uniforms.uGMax = { value: maxA };
      sh.fragmentShader = 'uniform float uGMin;\nuniform float uGMax;\n' + sh.fragmentShader.replace(
        '#include <color_fragment>',
        [
          '#include <color_fragment>',
          '#ifndef FLAT_SHADED',
          '  {',
          '    float gFres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0);',
          '    diffuseColor.a = mix(uGMin, uGMax, gFres);',
          '  }',
          '#endif'
        ].join('\n')
      );
    };
    G.made.push(m);
    reg(m);
    return m;
  }

  // pane：建筑幕墙 / 橱窗 / 阳台栏板（最常用）
  // thick：厚玻璃隔断、门扇（反射略强）
  // frost：磨砂（卫生间、室内窗，仍是无色，靠粗糙度散开反射）
  // tint：极淡青（只允许一点点，用于水下观察窗）
  var DEF = {
    pane: { minAlpha: 0.05, maxAlpha: 0.64, metalness: 0.22, roughness: 0.05, env: 1.5 },
    thick: { minAlpha: 0.07, maxAlpha: 0.72, metalness: 0.24, roughness: 0.045, env: 1.6 },
    frost: { minAlpha: 0.12, maxAlpha: 0.5, metalness: 0.08, roughness: 0.38, env: 0.85 },
    tint: { color: 0xeaf7ff, minAlpha: 0.08, maxAlpha: 0.6, metalness: 0.2, roughness: 0.06, env: 1.35 }
  };
  G.mat = function (name, over) {
    name = name || 'pane';
    if (!over && G.mats[name]) return G.mats[name];
    var o = {};
    var d = DEF[name] || DEF.pane;
    for (var k in d) o[k] = d[k];
    if (over) for (var k2 in over) o[k2] = over[k2];
    if (!over) { G.mats[name] = make(o); return G.mats[name]; }
    return make(o);
  };
  G.isGlass = function (m) { return !!(m && m.userData && m.userData.glass); };
})();
