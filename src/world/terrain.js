/* 小方趣生活 · 地形：方岛主岛——不规则的圆润海岛（外凸海角 + 内凹海湾），不是方方正正一块。
 * R18 按小说重做：岛比城区大一圈。城区只是岛中部靠海的一块（高楼、街道、公园），
 * 城区外是荒岛荒野（起伏草丘、灌木、乱石、土坡），再往外才是海岸：
 *   · 西侧栖霞海岸：一条窄沙滩（小方家后院外，赶海、钓鱼）
 *   · 东侧东滩：小说里的赶海沙滩（东面一片平缓、沙质细腻的海滩）
 *   · 其余岸线：礁石/碎石岸，间或几段小沙滩
 * 海岸线 = 圆角矩形基底 + 低频角度瓣（3/5/2/7 阶）+ 分形噪声扰动：凹凹凸凸，像一座真的岛。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util;

  // R18：岛向外扩一圈（北/西/东），南岸维持原状（海滨公园、码头、排档还在老位置）
  var CX = 155, CZ = 215, BX = 1460, BZ = 1260, CR = 420;

  function boxSD(x, z, x0, x1, z0, z1) {
    var dx = Math.max(x0 - x, x - x1), dz = Math.max(z0 - z, z - z1);
    var ox = Math.max(dx, 0), oz = Math.max(dz, 0);
    return Math.min(Math.max(dx, dz), 0) + Math.sqrt(ox * ox + oz * oz);
  }

  var T = {
    SEA_Y: -1.05,
    CX: CX, CZ: CZ, BX: BX, BZ: BZ, CR: CR,
    // 海岸扰动：给 <base> 加一层“瓣”（-1..1），再叠一点噪声；外凸可达 300m，内凹软限 -100m（不吃掉城区）
    coastOff: function (x, z) {
      var ang = Math.atan2(z - CZ, x - CX);
      var lobe = Math.sin(ang * 3 + 0.9) * 1.00 + Math.sin(ang * 5 - 2.1) * 0.55 +
                 Math.sin(ang * 2 + 2.3) * 0.80 + Math.sin(ang * 7 + 0.4) * 0.28;
      var n = (U.fbm(U.noise2, x * 0.0017 + 11.3, z * 0.0017 + 3.7, 3) - 0.5) * 1.7;
      var off = 30 + lobe * 140 + n * 55;
      if (off < -100) off = -100 + (off + 100) * 0.25;
      return off;
    },
    // 岛屿有向距离（米）：<0 在陆地上，0 海岸线，>0 在海里（离岸距离）
    sd: function (x, z) {
      var qx = Math.abs(x - CX) - (BX - CR), qz = Math.abs(z - CZ) - (BZ - CR);
      var ax = Math.max(qx, 0), az = Math.max(qz, 0);
      var base = Math.sqrt(ax * ax + az * az) + Math.min(Math.max(qx, qz), 0) - CR;
      return base + T.coastOff(x, z);
    },
    // 城区（建成区）有向距离：<0 在城区内，>0 在荒野里（米）；城区 = 主城区方框 + 南侧海滨带
    urbanDist: function (x, z) {
      var a = boxSD(x, z, -1000, 1312, -775, 1092);          // 主城区（贴着路网外缘）
      var p1 = boxSD(x, z, -1110, -1000, 1030, 1092);       // 海滨路西端小商铺条
      var b = boxSD(x, z, -250, 760, 1090, 1342);           // 南侧海滨带（公园/码头/排档）
      return Math.min(a, Math.min(p1, b));
    },
    // 是否在城区（建成区）里：边缘用噪声弄得起伏，不是一条直线
    urban: function (x, z) {
      if (z >= 1090) {
        // 南侧海滨带（西侧 x<-250 的 1090~1158 改成沿海绿岸，1158 以后是栖霞海滩）
        if (x >= -250 && x < 760 && z < 1342) return 1;
        return 0;
      }
      if (x >= -1110 && x <= -1000 && z >= 1030) return 1;
      var n = (U.fbm(U.noise2, x * 0.006 + 2.2, z * 0.006 + 9.4, 2) - 0.5) * 40;
      if (x > -1000 - n && x < 1312 + n && z > -775 - n && z < 1092) return 1;
      return 0;
    },
    // 西侧栖霞海岸（小方家后院外的沙滩，赶海/钓鱼在这里）
    westBeach: function (x, z) { return z > 1158 && x > -1012 && x < -250; },
    // 东侧东滩（小说里的赶海沙滩：岛东面一片平缓沙质海滩）
    eastBeach: function (x, z) { return x > 1312 && x < 1760 && z > -330 && z < 640; },
    // 东滩平地权重 0..1（边缘 60~70m 渐变，避免和荒野丘陵之间出现陡坎）
    eastK: function (x, z) {
      var kx = U.clamp((x - 1312) / 60, 0, 1) * U.clamp((1760 - x) / 60, 0, 1);
      var kz = U.clamp((z + 330) / 70, 0, 1) * U.clamp((640 - z) / 70, 0, 1);
      return kx * kz;
    },
    // 兼容旧接口：归一化径向（城市核心 0，海岸 1，海 >1）
    radial: function (x, z) { return 1 + T.sd(x, z) / 260; },
    heightAt: function (x, z) {
      var d = T.sd(x, z);
      var wb = T.westBeach(x, z);
      if (d <= 0) {
        if (wb || T.urban(x, z)) return 0;
        // 荒野丘陵：从城区边缘 70m 内缓缓抬升、到海岸 40m 内回落到 0；高不过 ~6m
        var ud = T.urbanDist(x, z);
        var k = U.clamp(ud / 70, 0, 1) * U.clamp(-d / 40, 0, 1);
        if (k <= 0) return 0;
        var hn = U.fbm(U.noise2, x * 0.0031 + 9.1, z * 0.0031 + 2.4, 3);
        var hn2 = U.fbm(U.noise2, x * 0.012 + 1.5, z * 0.012 + 6.2, 2);
        var h01 = U.clamp(hn * 0.85 + 0.5, 0, 1);
        var hh = Math.pow(h01, 1.35) * 7.6 + hn2 * 1.4;
        // 西侧沿海绿岸（海滨路与栖霞海滩之间）压成缓坡草堤，不挡海景
        if (x < -250 && z > 1085) k *= 0.28;
        var h = Math.max(0, hh) * k * (1 - 0.95 * T.eastK(x, z));
        // R66：方岛中央车站台基 + 站前大台阶（x∈[-84,84], z∈[-918,-824]）内把北岸丘陵压平到 0，
        // 外扩 18m 平滑过渡。此前这里地形高达 3.9~4.4m，比 1.5m 站厅地板还高 2.4m，
        // 把整个高铁站一层（安检/候车椅/闸机/大屏）和站前台阶全埋进土里，人进去下半身也被地形切掉。
        var fx = Math.max(0, 1 - Math.max(0, Math.abs(x) - 84) / 18);
        var fz = Math.max(0, 1 - Math.max(0, Math.max(-918 - z, z + 824)) / 18);
        var flat = fx * fz;
        if (flat > 0) h *= (1 - flat);
        return h;
      }
      // R14：西侧栖霞海岸把水下坡压窄（水平距离 ×2.1），沙滩收成一条窄海岸带
      if (wb) d *= 2.1;
      var n = U.fbm(U.noise2, x * 0.004 + 5.2, z * 0.004 + 1.8, 3);
      var bw = 54 + n * 38;
      if (d <= bw) { var t = d / bw; return 0.05 - Math.pow(t, 1.9) * 1.46; }
      var s = (d - bw) / 78;
      return -1.66 - Math.min(1, Math.pow(Math.max(s, 0), 0.8)) * 7.9;
    },
    groundAt: function (x, z) { return T.heightAt(x, z); },
    init: function (scene) {
      var W = 5200, D = 4800, sx = 470, sz = 430;
      var geo = new THREE.PlaneGeometry(W, D, sx, sz);
      geo.rotateX(-Math.PI / 2);
      geo.translate(CX, 0, CZ);
      var pos = geo.attributes.position;
      var colors = new Float32Array(pos.count * 3);
      // r56：地形高度/颜色场持久缓存——20 万顶点 × 多层 fbm 每次启动重算要好几秒，缓存后直接回填
      var C = XF.cache, TKEY = 'terrain_grid_v2';
      var saved = (C && C.isReady && C.isReady()) ? C.getData(TKEY) : null;
      if (saved && saved.h && saved.c && saved.h.length === pos.count && saved.c.length === colors.length) {
        for (var wi = 0; wi < pos.count; wi++) pos.setY(wi, saved.h[wi]);
        colors.set(saved.c);
      } else {
        var cA = new THREE.Color(), cCity = new THREE.Color(0x7d786e), cConcrete = new THREE.Color(0x9a948a);
        var cSand = new THREE.Color(0xb68a50), cWet = new THREE.Color(0x96784d);
        var cGrass = new THREE.Color(0x55792f), cGrass2 = new THREE.Color(0x7d9c42);
        var cDry = new THREE.Color(0x7d773c), cDirt = new THREE.Color(0x6c5a40);
        var cRock = new THREE.Color(0x7a766e), cRockD = new THREE.Color(0x524f49), cPeb = new THREE.Color(0x93886f);
        var cDeep = new THREE.Color(0x1d3d4a), cShallowBed = new THREE.Color(0x3b6c70);
        for (var i = 0; i < pos.count; i++) {
          var x = pos.getX(i), z = pos.getZ(i);
          var d = T.sd(x, z);
          var h = T.heightAt(x, z);
          pos.setY(i, h);
          var n = U.fbm(U.noise2, x * 0.012 + 3.7, z * 0.012 + 8.1, 3);
          var n2 = U.fbm(U.noise2, x * 0.05 + 1.2, z * 0.05 + 4.4, 2);
          var n3 = U.fbm(U.noise2, x * 0.035 + 7.7, z * 0.035 + 2.9, 2);   // 细碎斑驳
          var cl = U.fbm(U.noise2, x * 0.0042 + 21.3, z * 0.0042 + 5.1, 2); // 林地块（成片深色）
          var inCity = T.urban(x, z) === 1;
          var inWestBeach = T.westBeach(x, z) && d < 40;
          var inEastBeach = T.eastBeach(x, z) && !inCity;
          if (h < -0.34) {
            // 浅滩沙底 → 海床 → 深海
            var dt = U.clamp((-h - 0.34) / 2.2, 0, 1), dd = U.clamp((-h - 1.5) / 6.5, 0, 1);
            cA.copy(cWet).lerp(cShallowBed, dt).lerp(cDeep, dd);
          } else if (inWestBeach || inEastBeach) {
            var wetW = U.clamp((n - 0.45) * 0.9, 0, 0.5);
            var ripW = 0.5 + 0.5 * Math.sin(x * 0.18 + z * 0.11 + n * 8.0 + n2 * 4.0);
            cA.copy(cSand).lerp(cWet, U.clamp(wetW + n2 * 0.14 + ripW * 0.1, 0, 1));
            // 东滩内陆一侧往碎石岸/草地渐变，别是一块剃刀边的大沙砖
            if (inEastBeach) { var ek = T.eastK(x, z); cA.lerp(cPeb, (1 - ek) * 0.75 * U.clamp((x - 1300) / 80, 0, 1)); cA.lerp(cGrass2, (1 - ek) * 0.35 * U.clamp((x - 1300) / 80, 0, 1)); }
          } else if (inCity) {
            // 城区：灰色街区地面（粗糙沥青/水泥变化）
            cA.copy(cCity).lerp(cConcrete, U.clamp(n * 0.7 + n2 * 0.25, 0, 1));
          } else {
            // —— R18 荒野：草丘 → 枯草 → 露土/岩石（越高越秃）——
            // 噪声是带符号的（约 ±0.6），先归一化到 0..1 再用，不然颜色几乎没起伏
            var nn = U.clamp(n * 0.85 + 0.5, 0, 1), nn2 = U.clamp(n2 * 1.1 + 0.5, 0, 1), nn3 = U.clamp(n3 * 1.1 + 0.5, 0, 1);
            var clN = U.clamp(cl * 0.85 + 0.5, 0, 1);
            var nv = U.clamp(U.noise2(x * 0.09 + 4.4, z * 0.09 + 1.3) * 1.1 + 0.5, 0, 1); // 每顶点细碎草纹
            cA.copy(cGrass).lerp(cGrass2, U.clamp(nn * 0.95 + nn2 * 0.3, 0, 1));
            cA.lerp(cDry, U.clamp((nn2 - 0.63) * 2.4 + (nn3 - 0.5) * 0.4, 0, 0.5));
            cA.lerp(cDirt, U.clamp((nn - 0.68) * 2.4, 0, 0.6));
            cA.lerp(cGrass, U.clamp((clN - 0.56) * 3.4, 0, 0.85));          // 林地块压深
            cA.multiplyScalar(0.76 + nn3 * 0.2 + nv * 0.26);                 // 中+细碎明暗
            if (h > 2.6) cA.lerp(cRock, U.clamp((h - 2.6) / 3.2, 0, 0.75));
            // 靠海一圈：碎石/礁石岸带往内陆 30m 平滑渐变成草（不留方格花边）
            var shoreK = U.clamp((-d - 2) / 34, 0, 1);          // 0 水线 → 1 内陆
            cA.lerp(cPeb, (1 - shoreK) * (1 - shoreK) * 0.9);
            cA.lerp(cRockD, (1 - shoreK) * 0.35);
            // 凹湾里间或露出一小段沙湾（平滑过渡）
            var sandK = (nn > 0.56 && d > -80) ? U.clamp((26 + nn2 * 44 + d) / 24, 0, 1) : 0;
            cA.lerp(cSand, sandK * 0.9);
            cA.lerp(cWet, sandK * U.clamp((0.12 - h) / 0.5, 0, 1) * 0.65);
            // 靠城区边缘过渡一点水泥色
            cA.lerp(cConcrete, U.clamp(1 - T.urbanDist(x, z) / 16, 0, 1) * 0.5);
          }
          colors[i * 3] = cA.r; colors[i * 3 + 1] = cA.g; colors[i * 3 + 2] = cA.b;
        }
        // 回写缓存：高度数组 + 颜色数组（约 1.6MB，走结构化克隆零损耗）
        if (C && C.isReady && C.isReady() && C.putData) {
          var hArr = new Float32Array(pos.count);
          for (var wi2 = 0; wi2 < pos.count; wi2++) hArr[wi2] = pos.getY(wi2);
          try { C.putData(TKEY, { h: hArr, c: colors }); } catch (eTC) { }
        }
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      var mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.0 });
      var mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = -0.02;
      mesh.receiveShadow = true;
      mesh.name = 'terrain';
      scene.add(mesh);
      T.mesh = mesh;
      return mesh;
    }
  };
  XF.world.terrain = T;
})();