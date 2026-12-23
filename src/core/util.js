/* 小方趣生活 · 基础工具 —— 随机数 / 数学 / 画布贴图 / 几何合并
 * 说明：全项目零外部素材，所有贴图均由 Canvas 2D 在运行时绘制生成。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var U = {
    clamp: function (v, a, b) { return v < a ? a : (v > b ? b : v); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    // 帧率无关的指数平滑
    damp: function (cur, target, lambda, dt) { return U.lerp(cur, target, 1 - Math.exp(-lambda * dt)); },
    smooth: function (t) { t = U.clamp(t, 0, 1); return t * t * (3 - 2 * t); },
    ease: function (t) { t = U.clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    rng: mulberry32,
    // 字符串哈希（用于给不同店名取确定性随机）
    hash: function (str) {
      var h = 2166136261;
      for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      return (h >>> 0);
    },
    pick: function (arr, r) { return arr[Math.floor((r || Math.random()) * arr.length) % arr.length]; },
    dist2: function (ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; },
    fmtMoney: function (n) { return '¥' + Math.round(n); },

    // ---------- DOM ----------
    el: function (tag, cls, html) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (html !== undefined && html !== null) e.innerHTML = html;
      return e;
    },
    $(sel) { return document.querySelector(sel); },
    on(e, ev, fn, opt) { e.addEventListener(ev, fn, opt || false); return fn; },

    // ---------- Canvas 贴图 ----------
    // r56：程序化纹理统一持久缓存入口。
    // key = 尺寸 + draw 函数源码哈希：代码升级后源码变 → key 变 → 旧缓存自动失效重建。
    // 第 4 参传 false 可显式跳过缓存（给真正依赖会话动态状态的绘制留逃生口）。
    // cache.init() 没完成前（首次启动）照常生成并写回，下次启动起生效。
    canvas: function (w, h, draw, opt) {
      var C = XF.cache;
      if (opt !== false && C && C.isReady && C.isReady() && C.restore && typeof draw === 'function' && w > 0 && h > 0) {
        try {
          var key = 'ucv_' + w + 'x' + h + '_' + C.hashFn(draw);
          var hit = C.restore(key);
          if (hit) return hit;
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          draw(c.getContext('2d'), w, h);
          C.put(key, c);
          return c;
        } catch (e) { /* 缓存层任何异常都不影响生成 */ }
      }
      var c2 = document.createElement('canvas');
      c2.width = w; c2.height = h;
      if (draw) draw(c2.getContext('2d'), w, h);
      return c2;
    },
    tex: function (canvas, opts) {
      opts = opts || {};
      var t = new THREE.CanvasTexture(canvas);
      t.encoding = THREE.sRGBEncoding;
      t.wrapS = opts.wrapS || THREE.RepeatWrapping;
      t.wrapT = opts.wrapT || THREE.RepeatWrapping;
      t.anisotropy = 4;
      if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
      t.needsUpdate = true;
      return t;
    },
    // 3D 噪声用（值噪声）
    noise2: (function () {
      var perm = new Uint8Array(512);
      var r = mulberry32(20260718);
      var i;
      for (i = 0; i < 256; i++) perm[i] = Math.floor(r() * 256);
      for (i = 0; i < 256; i++) perm[256 + i] = perm[i];
      function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
      function grad(h, x, y) { var a = h & 7; var u = a < 4 ? x : y; var v = a < 4 ? y : x; return ((a & 1) ? -u : u) + ((a & 2) ? -2 * v : 2 * v); }
      return function (x, y) {
        var X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
        x -= Math.floor(x); y -= Math.floor(y);
        var u = fade(x), v = fade(y);
        var aa = perm[perm[X] + Y], ab = perm[perm[X] + Y + 1], ba = perm[perm[X + 1] + Y], bb = perm[perm[X + 1] + Y + 1];
        return (U.lerp(U.lerp(grad(aa, x, y), grad(ba, x - 1, y), u), U.lerp(grad(ab, x, y - 1), grad(bb, x - 1, y - 1), u), v)) * 0.5 + 0.5;
      };
    })(),
    fbm: function (n, x, y, oct) {
      var s = 0, a = 0.5, f = 1;
      for (var i = 0; i < (oct || 4); i++) { s += a * n(x * f, y * f); a *= 0.5; f *= 2; }
      return s;
    },

    // ---------- 几何合并 ----------
    // 把若干 BufferGeometry 合并为一个（仅 position/normal/uv/index），减少 draw call
    mergeGeoms: function (geoms) {
      // R62 内存优化：两遍法预分配 typed array，不再把几百万个浮点数逐个 push 进普通数组。
      // 旧写法峰值内存约为结果的 4 倍（普通数组扩容 + 装箱 + 最终 TypedArray 拷贝），
      // 这里第一遍只统计顶点/索引数量，第二遍用 .set() 直接拷贝到精确大小的 BufferAttribute。
      var nGeoms = geoms.length, i, g, p, n, u, ix, ca;
      var totalVerts = 0, totalIdx = 0, hasColor = false;
      for (i = 0; i < nGeoms; i++) {
        g = geoms[i];
        if (!g || !g.attributes || !g.attributes.position) continue;
        p = g.attributes.position;
        var vc = (p.count !== undefined) ? p.count : (p.array.length / 3);
        totalVerts += vc;
        if (g.index) totalIdx += g.index.count !== undefined ? g.index.count : g.index.array.length;
        else totalIdx += vc;
        if (!hasColor && g.attributes.color) hasColor = true;
      }
      var pos = new Float32Array(totalVerts * 3);
      var nor = new Float32Array(totalVerts * 3);
      var uv = new Float32Array(totalVerts * 2);
      var cols = hasColor ? new Float32Array(totalVerts * 3) : null;
      var idx = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);
      var vo = 0, io = 0;
      for (i = 0; i < nGeoms; i++) {
        g = geoms[i];
        if (!g || !g.attributes || !g.attributes.position) continue;
        p = g.attributes.position.array;
        var vCount = (g.attributes.position.count !== undefined) ? g.attributes.position.count : (p.length / 3);
        // 注意：非索引几何不能调用 toNonIndexed（会触发 three 警告并多分配一份内存）；
        // 下面的代码同时兼容索引/非索引，直接拷贝即可。
        pos.set(p.subarray ? p.subarray(0, vCount * 3) : p, vo * 3);
        var nAttr = g.attributes.normal ? g.attributes.normal.array : null;
        if (nAttr) nor.set(nAttr.subarray ? nAttr.subarray(0, vCount * 3) : nAttr, vo * 3);
        else { for (var k = 0; k < vCount; k++) nor[(vo + k) * 3 + 2] = 1; }
        var uAttr = g.attributes.uv ? g.attributes.uv.array : null;
        if (uAttr) uv.set(uAttr.subarray ? uAttr.subarray(0, vCount * 2) : uAttr, vo * 2);
        // 没有 uv 的顶点保持 0（Float32Array 初始即 0），不再逐顶点写入。
        if (hasColor) {
          ca = g.attributes.color ? g.attributes.color.array : null;
          if (ca) {
            for (var c = 0; c < vCount; c++) {
              cols[(vo + c) * 3] = ca[c * 3]; cols[(vo + c) * 3 + 1] = ca[c * 3 + 1]; cols[(vo + c) * 3 + 2] = ca[c * 3 + 2];
            }
          } else {
            cols.fill(1, vo * 3, (vo + vCount) * 3);
          }
        }
        if (g.index) {
          ix = g.index.array;
          var ic = (g.index.count !== undefined) ? g.index.count : ix.length;
          for (var q = 0; q < ic; q++) idx[io + q] = ix[q] + vo;
          io += ic;
        } else {
          for (var q2 = 0; q2 < vCount; q2++) idx[io + q2] = vo + q2;
          io += vCount;
        }
        vo += vCount;
      }
      var out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (hasColor) out.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      return out;
    },

    // ---------- 旧版 three 的颜色空间修正 ----------
    // 这个 three 版本没有 ColorManagement：作者按 sRGB 写的十六进制颜色会被直接当成线性值，
    // 输出时再编码一次 sRGB，于是整个画面发白、发灰、低对比。这里在构建完成后统一转成线性。
    fixColorSpace: function (root) {
      var scene = root || (XF.engine && XF.engine.scene);
      if (!scene) return 0;
      var seenMat = new Set(), seenGeo = new Set(), n = 0;
      function conv(c) { if (c && c.isColor && !c.__lin) { c.convertSRGBToLinear(); c.__lin = true; n++; } }
      scene.traverse(function (o) {
        var mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : null;
        if (mats) for (var i = 0; i < mats.length; i++) {
          var m = mats[i];
          if (!m || seenMat.has(m)) continue;
          seenMat.add(m);
          if (m.isShaderMaterial || m.isRawShaderMaterial || m.isSpriteMaterial) continue;
          conv(m.color); conv(m.emissive); conv(m.specular); conv(m.sheenColor);
        }
        var g = o.geometry;
        if (g && g.attributes && g.attributes.color && !seenGeo.has(g)) {
          seenGeo.add(g);
          var arr = g.attributes.color.array;
          if (arr && arr.length > 4) {
            for (var k = 0; k < arr.length; k++) arr[k] = Math.pow(arr[k], 2.2);
            g.attributes.color.needsUpdate = true; n++;
          }
        }
      });
      return n;
    },

    // ---------- 静态合并 ----------
    // 把一大批静态小网格按「材质签名 + 投影属性 + 空间分块」合并成少数网格，draw call 直接降一个数量级。
    // 只处理不透明、单材质、非 Shader 的普通网格；跳过 InstancedMesh / 透明 / 顶点动画对象。
    mergeStatic: function (root, opts) {
      if (!root) return 0;
      opts = opts || {};
      var cell = opts.cell || 48;
      root.updateMatrixWorld(true);
      var inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      var buckets = {}, m4 = new THREE.Matrix4(), pv = new THREE.Vector3();
      function matKey(m) {
        return [m.type, m.color ? m.color.getHexString() : '', m.emissive ? m.emissive.getHexString() : '',
          m.roughness, m.metalness, m.opacity, m.side, m.flatShading ? 1 : 0, m.vertexColors ? 1 : 0,
          m.map ? m.map.uuid : '', m.emissiveIntensity, m.depthWrite === false ? 0 : 1, m.toneMapped === false ? 0 : 1,
          m.envMapIntensity].join('|');
      }
      root.traverse(function (o) {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
        if (o.userData && o.userData.noMerge) return;
        var g = o.geometry;
        if (!g || !g.attributes || !g.attributes.position || !g.attributes.normal) return;
        if (g.morphAttributes && Object.keys(g.morphAttributes).length) return;
        if (Array.isArray(o.material) || !o.material) return;
        var m = o.material;
        if (!m.isMeshStandardMaterial && !m.isMeshLambertMaterial && !m.isMeshPhongMaterial && !m.isMeshBasicMaterial) return;
        if (m.transparent || m.alphaTest > 0) return;
        pv.setFromMatrixPosition(o.matrixWorld);
        var key = matKey(m) + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' +
          Math.floor(pv.x / cell) + '_' + Math.floor(pv.z / cell) + '|' +
          (g.attributes.uv ? 'u' : '') + (g.attributes.color ? 'c' : '');
        var b = buckets[key];
        if (!b) { b = buckets[key] = { mat: m, cast: o.castShadow, recv: o.receiveShadow, geoms: [], meshes: [] }; }
        var gg = g.index ? g.toNonIndexed() : g.clone();
        m4.multiplyMatrices(inv, o.matrixWorld);
        gg.applyMatrix4(m4);
        b.geoms.push(gg); b.meshes.push(o);
      });
      var group = new THREE.Group();
      group.name = 'merged_' + (root.name || 'static');
      var made = 0, removed = 0;
      for (var k in buckets) {
        var b = buckets[k];
        if (b.geoms.length < 2) { b.geoms.forEach(function (g2) { g2.dispose(); }); continue; }
        var geo;
        try { geo = U.mergeGeoms(b.geoms); } catch (e) { continue; }
        for (var q = 0; q < b.geoms.length; q++) b.geoms[q].dispose();
        var mesh = new THREE.Mesh(geo, b.mat);
        mesh.castShadow = b.cast; mesh.receiveShadow = b.recv;
        mesh.matrixAutoUpdate = false;
        group.add(mesh); made++;
        for (var j = 0; j < b.meshes.length; j++) {
          var om = b.meshes[j];
          if (om.parent) om.parent.remove(om);
          removed++;
        }
      }
      if (made) root.add(group);
      return { meshes: made, removed: removed };
    },

    // 圆角方块（方族角色的身体/头，圆角半径取边长比例）
    roundedBox: function (w, h, d, r, seg) {
      // 用 ExtrudeGeometry 的圆角矩形拉伸，再居中
      seg = seg || 3;
      var shape = new THREE.Shape();
      var x = -w / 2, y = -h / 2, rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
      shape.moveTo(x + rr, y);
      shape.lineTo(x + w - rr, y); shape.quadraticCurveTo(x + w, y, x + w, y + rr);
      shape.lineTo(x + w, y + h - rr); shape.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      shape.lineTo(x + rr, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - rr);
      shape.lineTo(x, y + rr); shape.quadraticCurveTo(x, y, x + rr, y);
      var g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: seg });
      g.translate(0, 0, -d / 2);
      // 补个近似的法线（Extrude 自带法线可用），统一重算以消除接缝
      g.computeVertexNormals();
      return g;
    }
  };

  XF.util = U;
})();