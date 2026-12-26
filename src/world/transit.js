/* 小方趣生活 · 轨道交通与地标： *   - 环岛线：倒挂式磁悬浮（固定永磁梁 + 支撑柱 + 车顶钩爪 + 流线银白车厢，离地 17 米） *   - 方岛之眼：318 米螺旋观光塔 + 圆环观景舱 *   - 真空管道：通往远方的透明管道与信风号 *   - 云上中转站与信风号（开场专用场景，位于 (3000, 320, 3000) 的云海之上） */(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.world = XF.world || {};
  var U = XF.util, M = XF.world.mats;
  var T = {
    BEAM_Y: 17, PLAT_Y: 12.3,
    stations: [], curve: null, length: 0, train: null, riding: false,
    trainState: { s: 0, speed: 0, dwell: 0, next: 0, doorsOpen: 0 },
    ride: { view: 0, boardStation: 0, targetStation: 3, doneCb: null },
    trainMesh: null, cars: []
  };
  XF.world.transit = T;
  var STATION_DEFS = [
    { id: 'community_station', name: '珊瑚湾站', x: -790, z: 250 },
    { id: 'west_shore', name: '西岸站', x: -620, z: 700 },
    // R98：用户要求「打车常用地铁还需要增加更多空铁站」——在三条弧线中段各插 1 站（共 11 站），
    // 顺序沿环线插入，曲线仍是平滑闭合环；坐标选空旷路段（避开建筑与广场）。
    { id: 'qixia_community', name: '栖霞社区站', x: -300, z: 900 },
    { id: 'seaside_park', name: '海滨公园站', x: 20, z: 1100 },
    { id: 'biwowan', name: '碧波湾站', x: 600, z: 1000 },
    { id: 'beiyuan', name: '碧园站', x: 765, z: 650 },
    { id: 'east_shore', name: '东岸站', x: 930, z: 300 },
    { id: 'college', name: '学院站', x: 620, z: -490 },
    // R107：市区不该有真空管！原「方岛中央真空站」搬去方岛中央车站北站台；此处恢复为环岛线空铁站「方岛中央站」
    { id: 'fangcentral', name: '方岛中央站', x: -10, z: -250 },
    { id: 'cyberport', name: '数码港站', x: 250, z: -60 },
    { id: 'central', name: '中心区站', x: -60, z: 30 },
    { id: 'eye_station', name: '方岛之眼站', x: -425, z: 140 }
  ];
  function colorBox(w, h, d, x, y, z, col, ry) {
    var g = new THREE.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { arr[i * 3] = col[0]; arr[i * 3 + 1] = col[1]; arr[i * 3 + 2] = col[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  function cylC(rt, rb, h, seg, x, y, z, col) {
    var g = new THREE.CylinderGeometry(rt, rb, h, seg || 10); g.translate(x, y, z);
    var n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { arr[i * 3] = col[0]; arr[i * 3 + 1] = col[1]; arr[i * 3 + 2] = col[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  }
  var silver = [0.82, 0.86, 0.9], dark = [0.14, 0.17, 0.2], glass = [0.08, 0.16, 0.24], cyan = [0.35, 0.85, 1.0], white = [0.95, 0.96, 0.97], deco = [0.18, 0.45, 0.62];
  // ================= R33 双塔地铁站体 =================
  // 用户定稿：两根房间大小的柱体，柱内中间电梯、旁边楼梯；
  // 电梯 A：地面 ↔ 1F 站厅（询问中心/购票中心/闸机）；电梯 B：1F ↔ 2F 站台（两梯不连通）；
  // 楼梯同段可爬。R63 修正：obb 碰撞 rot 必须取 -rotation.y（props.js addObb 约定、player.js
  // resolveXZ/supportHeight 按 R(rot) 提局部坐标，视觉旋转 ang 时只有传 -ang 才与视觉盒子重合）。
  // 此前传 +ang，碰撞盒整体镜像——楼梯台阶碰撞落在视觉台阶的镜像位置，表现为"楼梯没碰撞/封死/踩站台掉下去"。
  T.elevators = [];
  // ================= R87 空铁 8 站：站务员 / 自动售货机（真购买）/ 站色识别 =================
  // 站厅坐标与 buildTowers 的 hall 组一致（局部 x -4.2..10.4, z -9.4..9.4，地面 y=6.2）。
  // 每站差异：站色（吊旗 / 柜台腰线 / 地贴导视 / 线路图灯箱）、站务员制服、售货机灯箱。
  var ST_STYLE = {
    community_station: { c: 0x1f86b8, bg: '#1f86b8' },
    west_shore: { c: 0xc07a2e, bg: '#b06a22' },
    seaside_park: { c: 0x2b9a78, bg: '#1f8a68' },
    biwowan: { c: 0x2a6fc4, bg: '#1f5db0' },
    east_shore: { c: 0xc85f4e, bg: '#b44a3a' },
    college: { c: 0x338a86, bg: '#237874' },
    fangcentral: { c: 0x2b6fa8, bg: '#1f5c92' },
    cyberport: { c: 0x5560c8, bg: '#4450b4' },
    central: { c: 0xb8902f, bg: '#a07a1e' },
    qixia_community: { c: 0x3f8e6a, bg: '#2f7a58' },
    beiyuan: { c: 0x8a5fc0, bg: '#7048a8' },
    eye_station: { c: 0xc86a8a, bg: '#a84a6a' }
  };
  var ST_ORDER = ['community_station', 'west_shore', 'seaside_park', 'biwowan', 'east_shore', 'college', 'cyberport', 'central'];
  var ST_SHORT = { community_station: '珊瑚湾', west_shore: '西岸', seaside_park: '海滨公园', biwowan: '碧波湾', east_shore: '东岸', college: '学院', fangcentral: '方岛中央', cyberport: '数码港', central: '中心区' };
  var ST_VEND = [['soda', 4, '方岛汽水（冰镇）'], ['water', 3, '矿泉水'], ['iced_tea', 5, '冰红茶'], ['chips', 6, '海盐薯片']];
  function decorateRailStation(sd, idx, ang, px, pz, scene) {
    var st = ST_STYLE[sd.id] || ST_STYLE.central;
    var grp = new THREE.Group(); grp.position.set(px, 0, pz); grp.rotation.y = ang; grp.name = 'rail_r87_' + sd.id;
    scene.add(grp);
    var colMat = new THREE.MeshStandardMaterial({ color: st.c, roughness: 0.5, metalness: 0.2 });
    var darkMat = new THREE.MeshStandardMaterial({ color: 0x22303a, roughness: 0.55, metalness: 0.3 });
    var steelMat = new THREE.MeshStandardMaterial({ color: 0x9fb0ba, roughness: 0.4, metalness: 0.5 });
    var whiteMat = new THREE.MeshStandardMaterial({ color: 0xeef2f5, roughness: 0.72 });
    var seatMat = new THREE.MeshStandardMaterial({ color: 0x3a6f86, roughness: 0.6 });
    function bx2(w, h, d, x, y, z, mat, cast) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z);
      if (cast) m.castShadow = true; m.receiveShadow = true; grp.add(m); return m;
    }
    function wcol(lx, lz, w, d, y0, y1, tag) { var p = sd.l2w(lx, lz); XF.world.addObb(p[0], p[1], w, d, -ang, y0, y1, tag || 'rail_r87'); }
    // 1) 站色吊旗 ×2（内厅中段，入口与闸机都能看到）
    var flagTex = M.textTexture(sd.name + ' · 环岛空铁', { w: 768, h: 160, bg: st.bg, fg: '#ffffff', size: 62 });
    [4.8, -4.8].forEach(function (fz) {
      var fm = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.92), new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide, toneMapped: false }));
      fm.position.set(0.2, 9.35, fz); grp.add(fm);
      [-1.7, 1.7].forEach(function (rx) { bx2(0.05, 1.2, 0.05, 0.2 + rx, 10.4, fz, steelMat); });
      bx2(3.6, 0.08, 0.08, 0.2, 9.85, fz, colMat);
    });
    // 2) 站色腰线（询问中心柜台正面 + 背板顶）+ 闸机内地贴导视
    bx2(2.62, 0.18, 0.06, -2.75, 7.16, 7.97, colMat);
    bx2(2.82, 0.14, 0.08, -2.75, 7.64, 9.2, colMat);
    var matM = new THREE.MeshBasicMaterial({ color: st.c, transparent: true, opacity: 0.5, depthWrite: false });
    var mat1 = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.3), matM); mat1.rotation.x = -Math.PI / 2; mat1.position.set(0, 6.214, 6.55); grp.add(mat1);
    var mat2 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 3.2), matM); mat2.rotation.x = -Math.PI / 2; mat2.position.set(3.0, 6.214, 5.0); grp.add(mat2);
    // 3) 站务员（实体方族人物，站在询问中心左侧，面向进站口）
    var FA = XF.actors && XF.actors.FangActor;
    if (FA) {
      try {
        var a = new FA({ name: '站务员', color: 0x2fbce8, scale: 1.02, outfit: st.c, outfitStyle: 'uniform', acc: 'cap', accColor: st.c });
        a.group.position.set(-2.6, 6.2, 6.9); a.group.rotation.y = 2.0;
        a.group.traverse(function (o) { o.name = 'npc'; });
        grp.add(a.group);
      } catch (e) { }
    }
    // 4) 自动售货机 ×2（付费区卫生间外墙旁，面向大楼梯一侧，真扣方币 + 真入背包）
    var vendCv = U.canvas(256, 512, function (ctx, w, h) {
      ctx.fillStyle = '#eef3f6'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = st.bg; ctx.fillRect(0, 0, w, 82);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 40px "Microsoft YaHei"'; ctx.textAlign = 'center'; ctx.fillText('自动售货机', w / 2, 56);
      ctx.fillStyle = '#16303f'; ctx.fillRect(18, 96, w - 36, 292);
      var cols = ['#e0574a', '#2f8fc4', '#e8b23a', '#4fa56a', '#d77fb0', '#f2f2ee', '#3f6f96', '#e07a3a'];
      for (var r2 = 0; r2 < 4; r2++) for (var c2 = 0; c2 < 6; c2++) {
        ctx.fillStyle = cols[(r2 * 3 + c2) % cols.length];
        ctx.fillRect(30 + c2 * 34, 112 + r2 * 68, 24, 48);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(33 + c2 * 34, 116 + r2 * 68, 5, 38);
        ctx.fillStyle = '#7fe8b0'; ctx.fillRect(30 + c2 * 34, 166 + r2 * 68, 24, 6);
      }
      ctx.fillStyle = '#1b2a33'; ctx.fillRect(18, 400, w - 36, 92);
      ctx.fillStyle = '#6fe0ff'; ctx.font = '700 26px "Microsoft YaHei"'; ctx.fillText('扫码 / 投币', w / 2, 434);
      ctx.fillStyle = '#ffd66b'; ctx.font = '700 22px "Microsoft YaHei"'; ctx.fillText('冷饮 ¥3 起', w / 2, 470);
    });
    var vendTex = U.tex(vendCv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    [8.95, 9.9].forEach(function (vx) {
      bx2(0.95, 1.95, 0.8, vx, 7.18, -6.22, whiteMat, true);
      bx2(0.99, 0.14, 0.84, vx, 8.2, -6.22, colMat);
      bx2(0.9, 0.42, 0.86, vx, 6.43, -6.22, darkMat);
      var face = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.64), new THREE.MeshBasicMaterial({ map: vendTex, toneMapped: false }));
      face.position.set(vx, 7.42, -5.81); grp.add(face);
      wcol(vx, -6.22, 1.0, 0.86, 6.2, 8.3, 'rail_vend');
    });
    if (XF.game && XF.game.registerInteractable) {
      var vw = sd.l2w(9.4, -5.15);
      XF.game.registerInteractable({
        id: 'railvend_' + idx, x: vw[0], z: vw[1], y: 6.2, r: 2.8, label: '自动售货机 · 买瓶喝的',
        action: function () {
          var H = XF.ui.hud, Gm = XF.game;
          if (!H || !H.stationPanel) { if (H) H.toast('自动售货机：冷饮 ¥3 起，投币/扫码'); return; }
          var money = Gm.state.money | 0;
          H.stationPanel({
            title: sd.name + ' · 自动售货机',
            sub: '冷柜灯亮着，玻璃上凝了一层水汽。余额 ' + money + ' 方币。',
            rows: ST_VEND.map(function (g2) {
              var d = XF.data.items[g2[0]];
              return {
                label: g2[2], desc: d ? d.desc : '', value: '¥' + g2[1], active: money >= g2[1],
                onClick: function () {
                  if (!Gm.spend(g2[1])) { if (H) H.toast('方币不够…（需要 ' + g2[1] + ' 方币）'); if (XF.audio && XF.audio.ready) XF.audio.sfx('fail'); return; }
                  Gm.addItem(g2[0], 1);
                  if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
                  if (H) H.toast('哐当——<b>' + (d ? d.name : g2[2]) + '</b> 掉进出口，已放进背包（-' + g2[1] + ' 方币）', true);
                  if (H.closeStationPanel) H.closeStationPanel();
                }
              };
            })
          });
        }
      });
    }
    // 5) 线路图灯箱（-x 幕墙内侧）+ 付费区加座两张
    var mapCv = U.canvas(1024, 384, function (ctx, w, h) {
      ctx.fillStyle = '#dbe8ef'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = st.bg; ctx.fillRect(0, 0, w, 82);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 52px "Microsoft YaHei"'; ctx.textAlign = 'left'; ctx.fillText('环岛空铁 · 线路图', 34, 60);
      ctx.textAlign = 'right'; ctx.font = '700 36px "Microsoft YaHei"'; ctx.fillText('当前站：' + sd.name, w - 30, 58);
      ctx.strokeStyle = '#4f7a90'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(96, 206); ctx.lineTo(w - 96, 206); ctx.stroke();
      for (var i = 0; i < ST_ORDER.length; i++) {
        var cx = 96 + i * (w - 192) / (ST_ORDER.length - 1);
        var cur = ST_ORDER[i] === sd.id;
        ctx.beginPath(); ctx.arc(cx, 206, cur ? 24 : 15, 0, 6.283);
        ctx.fillStyle = cur ? st.bg : '#ffffff'; ctx.fill();
        ctx.lineWidth = 6; ctx.strokeStyle = cur ? '#12303f' : '#4f7a90'; ctx.stroke();
        ctx.fillStyle = cur ? '#0c2533' : '#2f4b5a'; ctx.font = (cur ? '900 38px' : '700 34px') + ' "Microsoft YaHei"'; ctx.textAlign = 'center';
        ctx.fillText(ST_SHORT[ST_ORDER[i]], cx, 280);
        if (cur) { ctx.fillStyle = st.bg; ctx.font = '900 28px "Microsoft YaHei"'; ctx.fillText('▼ 您在此', cx, 324); }
      }
      ctx.fillStyle = '#2f4b5a'; ctx.font = '700 26px "Microsoft YaHei"'; ctx.textAlign = 'left';
      ctx.fillText('运营 06:00–23:30 · 环行 8 站 · 约 34 分钟 · 下一站 ' + (ST_SHORT[ST_ORDER[(ST_ORDER.indexOf(sd.id) + 1) % 8]] || '') + '站', 34, 364);
    });
    var mapTex = U.tex(mapCv, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    bx2(0.14, 1.9, 4.9, -4.02, 8.3, -5.6, colMat);
    var mapMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 1.76), new THREE.MeshBasicMaterial({ map: mapTex, toneMapped: false }));
    mapMesh.position.set(-3.93, 8.3, -5.6); mapMesh.rotation.y = Math.PI / 2; grp.add(mapMesh);
    [-6.55, -4.65].forEach(function (bz) {
      bx2(0.56, 0.14, 2.2, 3.55, 6.33, bz, seatMat, true);
      bx2(0.14, 0.56, 2.2, 3.86, 6.62, bz, seatMat);
      [bz - 0.9, bz + 0.9].forEach(function (lz) { bx2(0.5, 0.13, 0.1, 3.55, 6.265, lz, steelMat); });
      wcol(3.68, bz, 0.7, 2.3, 6.2, 6.46, 'rail_bench');
    });
  }
  T.decorateRailStation = decorateRailStation;
  function buildTowers(sd, idx, ang, px, pz, scene) {
    var sa = Math.sin(ang), ca = Math.cos(ang);
    var G = T.PLAT_Y - 0.6;                    // 平台甲板底面 11.7
    var L1 = 6.2;                              // 1F 站厅地板顶面
    var railMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.35, metalness: 0.55 });
    var wallMat = new THREE.MeshStandardMaterial({ color: 0xe4ebf0, roughness: 0.5, metalness: 0.15 });
    var glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd8ee, transparent: true, opacity: 0.3, roughness: 0.12, metalness: 0.2, depthWrite: false });
    var trimMat = new THREE.MeshStandardMaterial({ color: 0x8fb6c9, roughness: 0.4, metalness: 0.5 });
    var kioskMat = new THREE.MeshStandardMaterial({ color: 0x2a9cc8, roughness: 0.35, metalness: 0.3 });
    var glowMat = new THREE.MeshBasicMaterial({ color: 0xfff4dc });

    function twWorld(base, tx, tz) { return [base[0] + tx * ca + tz * sa, base[1] - tx * sa + tz * ca]; }
    function col(base, tx, tz, w, d, y0, y1, tag) {
      var wp = twWorld(base, tx, tz);
      XF.world.addObb(wp[0], wp[1], w, d, -ang, y0, y1, tag);
    }

    // ---------- R69 站厅全面重做：挑高站厅（净高 5.25m）+ 通高采光中庭（10.2m）+ 大楼梯直上站台 ----------
    (function () {
      var hall = new THREE.Group(); hall.position.set(px, 0, pz); hall.rotation.y = ang;
      var H1 = 11.45;                 // 站台板底 11.7 下的内厅吊顶（原 8.7 仅剩 2.4m 净高）
      var RY = 16.4;                  // 中庭屋面 → 净高 10.2m
      var AX = 10.4;                  // 中庭 +x 幕墙位置
      var hb = [], gGlass = [];
      // 地板：内厅 8.4 + 中庭 6.2 = 14.6 宽 × 18.8 长
      hb.push(colorBox(14.6, 0.2, 18.8, 3.1, 6.1, 0, [0.72, 0.77, 0.82]));
      // 内厅吊顶（5.25m 净高）
      hb.push(colorBox(8.3, 0.16, 18.6, 0, H1 + 0.08, 0, [0.87, 0.9, 0.93]));
      // 内厅 -x 侧幕墙竖梃 + 横梃 + 整面玻璃
      for (var mz = -8.4; mz <= 8.4; mz += 2.1) hb.push(colorBox(0.16, 5.25, 0.14, -4.16, 8.82, mz, [0.74, 0.79, 0.85]));
      for (var my = 6.2; my <= 11.4; my += 1.3) hb.push(colorBox(0.14, 0.12, 18.8, -4.16, my, 0, [0.74, 0.79, 0.85]));
      gGlass.push(new THREE.BoxGeometry(0.08, 5.25, 18.8).translate(-4.2, 8.82, 0));
      // 中庭屋面：两侧实板 + 中央天窗带（x 5.9..8.7）
      hb.push(colorBox(1.7, 0.36, 18.8, 5.05, RY - 0.18, 0, [0.86, 0.89, 0.92]));
      hb.push(colorBox(1.7, 0.36, 18.8, 9.55, RY - 0.18, 0, [0.86, 0.89, 0.92]));
      // 屋面钢桁架（每 2.1m 一道，横跨整个中庭）
      for (var tz = -8.4; tz <= 8.4; tz += 2.1) hb.push(colorBox(6.5, 0.28, 0.18, 7.3, RY - 0.52, tz, [0.72, 0.77, 0.83]));
      // 天窗玻璃带 + 两侧边梁
      gGlass.push(new THREE.BoxGeometry(2.8, 0.1, 18.8).translate(7.3, RY - 0.34, 0));
      hb.push(colorBox(0.22, 0.24, 18.8, 5.9, RY - 0.34, 0, [0.72, 0.77, 0.83]));
      hb.push(colorBox(0.22, 0.24, 18.8, 8.7, RY - 0.34, 0, [0.72, 0.77, 0.83]));
      // 中庭 +x 幕墙：横梃 + 竖梃 + 整面玻璃
      for (var cw = 6.2; cw <= RY; cw += 2.55) hb.push(colorBox(0.16, 0.16, 18.8, AX, cw, 0, [0.74, 0.79, 0.85]));
      for (var cm = -8.4; cm <= 8.4; cm += 2.1) hb.push(colorBox(0.22, RY - 6.2, 0.2, AX, 6.2 + (RY - 6.2) / 2, cm, [0.74, 0.79, 0.85]));
      gGlass.push(new THREE.BoxGeometry(0.08, RY - 6.2, 18.8).translate(AX, 6.2 + (RY - 6.2) / 2, 0));
      // 中庭两端（z=±9.4）玻璃幕墙（x 4.2..10.4）
      [-9.4, 9.4].forEach(function (zw) {
        hb.push(colorBox(6.2, 0.26, 0.26, 7.3, RY - 0.13, zw, [0.74, 0.79, 0.85]));
        for (var xm = 4.5; xm <= 10.4; xm += 1.95) hb.push(colorBox(0.18, RY - 6.2, 0.24, xm, 6.2 + (RY - 6.2) / 2, zw, [0.74, 0.79, 0.85]));
        for (var wy = 6.2; wy <= RY; wy += 2.55) hb.push(colorBox(6.2, 0.16, 0.18, 7.3, wy, zw, [0.74, 0.79, 0.85]));
        gGlass.push(new THREE.BoxGeometry(6.2, RY - 6.2, 0.08).translate(7.3, 6.2 + (RY - 6.2) / 2, zw));
      });
      // 钢柱柱网（中庭两列：站台边 x=4.5 与幕墙边 x=10.0，每 4.2m 一根）
      [4.5, 10.0].forEach(function (cx) {
        [-8.4, -4.2, 0, 4.2, 8.4].forEach(function (cz) {
          hb.push(colorBox(0.44, RY - 6.2, 0.44, cx, 6.2 + (RY - 6.2) / 2, cz, [0.84, 0.88, 0.92]));
          hb.push(colorBox(0.47, 1.05, 0.47, cx, 7.65, cz, [0.14, 0.58, 0.68]));   // 站体青蓝腰线
          hb.push(colorBox(0.56, 0.22, 0.56, cx, 6.36, cz, [0.42, 0.5, 0.56]));
          var cp = sd.l2w(cx, cz); XF.world.addObb(cp[0], cp[1], 0.46, 0.46, -ang, 6.2, RY, 'twall');
        });
      });
      // 内厅线性灯带（吊顶下沿）
      for (var lz = -7.2; lz <= 7.2; lz += 3.6) hb.push(colorBox(5.2, 0.05, 0.32, 0, H1 - 0.05, lz, [1, 0.97, 0.88]));
      // 中庭悬挂线性吊灯
      [2.0, -1.5].forEach(function (lz2) {
        hb.push(colorBox(0.05, 1.5, 0.05, 7.3, RY - 1.5, lz2, [0.55, 0.6, 0.66]));
        hb.push(colorBox(2.6, 0.1, 0.24, 7.3, RY - 2.3, lz2, [1, 0.96, 0.85]));
      });
      // 垃圾桶 / 出口指示（内厅）
      [-3.0, 3.6].forEach(function (tz2) { hb.push(colorBox(0.5, 0.85, 0.5, -3.6, 6.63, tz2, [0.55, 0.62, 0.68])); });
      // 询问中心（柜台 + 背板，非付费区 -x 侧靠入口墙）
      hb.push(colorBox(2.6, 1.1, 0.9, -2.75, 6.75, 8.45, [0.62, 0.85, 0.93]));
      hb.push(colorBox(2.8, 0.1, 1.1, -2.75, 7.35, 8.45, [0.85, 0.9, 0.94]));
      hb.push(colorBox(2.8, 1.5, 0.12, -2.75, 7.0, 9.15, [0.85, 0.9, 0.94]));
      // 购票中心（三台售票机，非付费区 +x 侧靠端墙，面向闸机方向）
      [8.15, 9.05, 9.95].forEach(function (kx) {
        hb.push(colorBox(0.85, 1.9, 0.8, kx, 7.15, 8.95, [0.35, 0.62, 0.78]));
        hb.push(colorBox(0.66, 0.55, 0.1, kx, 7.5, 8.52, [0.87, 0.96, 1]));
        hb.push(colorBox(0.9, 0.14, 0.86, kx, 8.17, 8.95, [0.92, 0.95, 0.97]));
      });
      // 候车长椅（-x 侧两只）
      [1.2, -1.2].forEach(function (bz) { hb.push(colorBox(0.55, 0.14, 2.4, -3.5, 6.32, bz, [0.37, 0.71, 0.85])); hb.push(colorBox(0.55, 0.5, 0.14, -3.5, 6.6, bz - 1.1, [0.37, 0.71, 0.85])); });
      // 一层闸机（移到站厅入口 z=7.6，4 条通道；两侧玻璃隔断封到墙 → 付费区只有刷卡过闸才能进）
      var GZ = 7.6;
      [-1.25, -0.42, 0.42, 1.25].forEach(function (gx) { hb.push(colorBox(0.2, 1.02, 1.3, gx, 6.81, GZ, [0.9, 0.93, 0.95])); });
      [-1.95, 1.95].forEach(function (gx) { hb.push(colorBox(0.3, 1.05, 1.3, gx, 6.83, GZ, [0.9, 0.93, 0.95])); });
      // 闸机两侧玻璃隔断（左段 -4.2..-2.1，右段 2.1..10.4）：钢梁 + 立柱 + 玻璃 + 碰撞
      [[-3.15, 2.1], [6.25, 8.3]].forEach(function (sgm) {
        var cxm = sgm[0], lenm = sgm[1];
        gGlass.push(new THREE.BoxGeometry(lenm, 2.0, 0.07).translate(cxm, 7.2, GZ));
        hb.push(colorBox(lenm, 0.1, 0.16, cxm, 8.25, GZ, [0.74, 0.79, 0.85]));
        hb.push(colorBox(lenm, 0.12, 0.14, cxm, 6.26, GZ, [0.74, 0.79, 0.85]));
        var nP = Math.max(2, Math.round(lenm / 2.1));
        for (var pm = 0; pm <= nP; pm++) {
          hb.push(colorBox(0.12, 2.05, 0.14, cxm - lenm / 2 + (lenm * pm / nP), 7.22, GZ, [0.74, 0.79, 0.85]));
        }
        var bwp = sd.l2w(cxm, GZ);
        XF.world.addObb(bwp[0], bwp[1], lenm, 0.24, -ang, 6.2, 8.4, 'hall_glass');
      });
      var flapMat = new THREE.MeshStandardMaterial({ color: 0xbfe6f5, roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.9 });
      var flapG = new THREE.Group(); flapG.position.set(px, 6.82, pz); flapG.rotation.y = ang;
      [-0.835, 0, 0.835].forEach(function (fxc) {
        [-0.2, 0.2].forEach(function (fo) {
          var fl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.06), flapMat);
          fl.position.set(fxc + fo, 0, GZ); flapG.add(fl);
        });
      });
      scene.add(flapG);
      sd.gateFlapG = flapG;
      var gw = sd.l2w(0, GZ);
      sd.gateCol = { type: 'obb', x: gw[0], z: gw[1], w: 4.4, d: 1.4, rot: -ang, minY: 6.0, maxY: 7.4, tag: 'railgate', minX: gw[0] - 4, maxX: gw[0] + 4, minZ: gw[1] - 4, maxZ: gw[1] + 4 };
      XF.world.colliders.push(sd.gateCol);
      sd.gateOpen = false;
      sd.gateGate = { x: gw[0], z: gw[1] };
      // ---------- 大楼梯：1F 站厅 6.2 → 2F 站台 12.3（34 级，踏面 0.30 / 踢面 0.179，宽 3.4m）----------
      var SX0 = 6.6, SW = 3.4, SZ0 = 6.6, NRISE = 34, SRISE = (12.3 - 6.2) / NRISE, RUN = 0.30;
      var stairGs = [];
      for (var q = 0; q < NRISE; q++) {
        var topY = 6.2 + (q + 1) * SRISE, zz = SZ0 - (q + 0.5) * RUN;
        var sg = new THREE.BoxGeometry(SW, SRISE, RUN + 0.02); sg.translate(SX0, topY - SRISE / 2, zz);
        stairGs.push(sg);
        var sw = sd.l2w(SX0, zz);
        XF.world.addObb(sw[0], sw[1], SW + 0.04, RUN + 0.04, -ang, topY - SRISE - 0.02, topY, 'stair');
      }
      // 梯段斜梁（两侧）+ 玻璃栏板 + 扶手
      var stairSlope = Math.atan2(6.1, NRISE * RUN);
      var stairLen = Math.sqrt(6.1 * 6.1 + (NRISE * RUN) * (NRISE * RUN));
      [-1, 1].forEach(function (sd2) {
        var bx = SX0 + sd2 * (SW / 2 + 0.02);
        stairGs.push(new THREE.BoxGeometry(0.1, 0.55, stairLen).rotateX(stairSlope).translate(bx, 9.25 + 0.15, 1.5));
        gGlass.push(new THREE.BoxGeometry(0.05, 0.95, stairLen).rotateX(stairSlope).translate(bx, 9.25 + 0.92, 1.5));
        stairGs.push(new THREE.BoxGeometry(0.11, 0.09, stairLen).rotateX(stairSlope).translate(bx, 9.25 + 1.44, 1.5));
      });
      // 楼梯顶平台 12.3（x 4.0..9.4，z -6.5..-3.6），站台外栏对应留 2.9m 开口
      hb.push(colorBox(5.4, 0.22, 2.9, 6.7, 12.19, -5.05, [0.88, 0.91, 0.94]));
      var landW = sd.l2w(6.7, -5.05);
      XF.world.addObb(landW[0], landW[1], 5.4, 2.9, -ang, 12.05, 12.3, 'floor2');
      // 平台玻璃栏板（+x 侧与 -z 侧）
      gGlass.push(new THREE.BoxGeometry(0.06, 0.95, 2.9).translate(9.38, 12.78, -5.05));
      gGlass.push(new THREE.BoxGeometry(5.4, 0.95, 0.06).translate(6.7, 12.78, -6.49));
      hb.push(colorBox(0.14, 0.1, 3.0, 9.38, 13.3, -5.05, [0.74, 0.79, 0.85]));
      hb.push(colorBox(5.5, 0.1, 0.14, 6.7, 13.3, -6.49, [0.74, 0.79, 0.85]));
      var lg1 = sd.l2w(9.38, -5.05); XF.world.addObb(lg1[0], lg1[1], 0.24, 2.9, -ang, 12.3, 13.45, 'rail_land');
      var lg2 = sd.l2w(6.7, -6.49); XF.world.addObb(lg2[0], lg2[1], 5.4, 0.24, -ang, 12.3, 13.45, 'rail_land');
      // R83h：平台通往站台（-z 方向 x 4.4..8.8 之间）——原两段玻璃栏板 + 碰撞把楼梯顶出口封死。
      // 用户截图「楼梯顶部被封死」= 爬到大楼梯顶（12.3）被这两段玻璃挡在平台里，进不了站台。
      // 现在只保留扶手柱（不拦碰撞），出口完全敞开。
      gGlass.push(new THREE.BoxGeometry(0.88, 0.95, 0.06).translate(4.44, 12.78, -3.61));
      gGlass.push(new THREE.BoxGeometry(1.08, 0.95, 0.06).translate(8.86, 12.78, -3.61));
      hb.push(colorBox(0.98, 0.1, 0.14, 4.44, 13.3, -3.61, [0.74, 0.79, 0.85]));
      hb.push(colorBox(1.18, 0.1, 0.14, 8.86, 13.3, -3.61, [0.74, 0.79, 0.85]));
      var lg3 = sd.l2w(4.44, -3.61); XF.world.addObb(lg3[0], lg3[1], 0.88, 0.24, -ang, 12.3, 13.45, 'rail_land');
      var lg4 = sd.l2w(8.86, -3.61); XF.world.addObb(lg4[0], lg4[1], 1.08, 0.24, -ang, 12.3, 13.45, 'rail_land');
      // ---------- 卫生间（中庭 -z 角，带门洞与隔间）----------
      (function () {
        var wcMat = [0.86, 0.9, 0.93];
        hb.push(colorBox(4.9, 3.0, 0.16, 7.85, 7.7, -9.25, wcMat));          // -z 背墙
        hb.push(colorBox(0.16, 3.0, 2.5, 5.4, 7.7, -8.0, wcMat));            // -x 侧墙
        hb.push(colorBox(1.1, 3.0, 0.16, 5.95, 7.7, -6.85, wcMat));          // +z 墙左段
        hb.push(colorBox(2.5, 3.0, 0.16, 9.3, 7.7, -6.85, wcMat));           // +z 墙右段（门洞 x 6.5..8.05）
        hb.push(colorBox(4.9, 0.16, 2.5, 7.85, 9.12, -8.0, wcMat));          // 顶板
        hb.push(colorBox(1.55, 0.8, 0.16, 7.28, 11.0, -6.85, wcMat));        // 门洞过梁
        hb.push(colorBox(1.8, 0.12, 0.5, 6.3, 7.0, -9.0, [0.72, 0.78, 0.84])); // 洗手台
        [7.6, 8.4].forEach(function (pz2) { hb.push(colorBox(0.08, 2.1, 1.6, pz2, 7.25, -8.4, [0.78, 0.83, 0.88])); }); // 隔间立板
        [[7.85, -9.25, 4.9, 0.22], [5.4, -8.0, 0.22, 2.5], [7.28, -6.85, 1.55, 0.22], [9.3, -6.85, 2.5, 0.22]].forEach(function (c2) {
          var cw2 = sd.l2w(c2[0], c2[1]); XF.world.addObb(cw2[0], cw2[1], c2[2], c2[3], -ang, 6.2, 9.2, 'twall');
        });
        var wcTex = M.textTexture('卫生间 · WC', { w: 512, h: 128, bg: '#f4fbff', fg: '#1b6f95', size: 56 });
        var wcSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: wcTex, side: THREE.DoubleSide, toneMapped: false }));
        wcSign.position.set(7.28, 8.6, -6.74); hall.add(wcSign);
      })();
      // 站厅吊招牌（朝塔 A 入口）+ 大楼梯导向牌
      var hSign = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.3), new THREE.MeshBasicMaterial({ map: M.textTexture('站厅层 CONCOURSE · 问询 / 购票 / 进站', { w: 720, h: 128, bg: '#f7fbfd', fg: '#0d5d7a', size: 46 }), side: THREE.FrontSide, toneMapped: false }));
      hSign.position.set(0.6, 10.2, 8.6); hall.add(hSign);
      var sSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.15), new THREE.MeshBasicMaterial({ map: M.textTexture('↑ 2F 站台 · 大楼梯', { w: 640, h: 128, bg: '#f7fbfd', fg: '#0d5d7a', size: 48 }), side: THREE.FrontSide, toneMapped: false }));
      sSign.position.set(6.6, 9.6, 7.4); hall.add(sSign);
      // 报时屏（站厅侧，与站台共用 sd.etaTex）
      if (sd.etaTex) {
        var hb2 = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.36), new THREE.MeshBasicMaterial({ map: sd.etaTex, toneMapped: false }));
        hb2.position.set(0.6, 9.4, 8.86); hall.add(hb2);
      }
      var hm = new THREE.Mesh(U.mergeGeoms(hb), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.12 }));
      hm.name = 'metro_hall'; hall.add(hm);
      // 透明玻璃（幕墙 / 栏板 / 天窗）：合并 1 个网格
      var gm = new THREE.Mesh(U.mergeGeoms(gGlass), glassMat); gm.name = 'metro_hall_glass'; hall.add(gm);
      // 大楼梯踏步（独立网格）
      var sm = new THREE.Mesh(U.mergeGeoms(stairGs), new THREE.MeshStandardMaterial({ color: 0xb4c2cc, roughness: 0.62 }));
      sm.name = 'metro_grand_stair'; hall.add(sm);
      // ★ 此前 hall 组从未 scene.add，吊招牌与报时屏两台平面一直不可见
      scene.add(hall);
      // 碰撞：楼板 / 幕墙 / 端墙
      var flW = sd.l2w(3.1, 0);
      XF.world.addObb(flW[0], flW[1], 14.6, 18.8, -ang, 5.95, 6.2, 'hall_floor');
      var gwA = sd.l2w(-4.2, 0), gwB = sd.l2w(AX, 0);
      XF.world.addObb(gwA[0], gwA[1], 0.24, 18.8, -ang, 6.2, H1, 'hall_glass');
      XF.world.addObb(gwB[0], gwB[1], 0.24, 18.8, -ang, 6.2, RY, 'hall_glass');
      [-1, 1].forEach(function (sgn) {
        var e1 = sd.l2w(3.9, sgn * 9.4), e2 = sd.l2w(-3.9, sgn * 9.4), e3 = sd.l2w(7.3, sgn * 9.4);
        XF.world.addObb(e1[0], e1[1], 0.6, 0.24, -ang, 6.2, RY, 'hall_glass');
        XF.world.addObb(e2[0], e2[1], 0.6, 0.24, -ang, 6.2, H1, 'hall_glass');
        XF.world.addObb(e3[0], e3[1], 6.4, 0.24, -ang, 6.2, RY, 'hall_glass');
      });
      // 站厅交互：询问中心 + 购票中心（真的能买交通卡）
      if (XF.game && XF.game.registerInteractable) {
        var iw = sd.l2w(-2.75, 8.0);
        XF.game.registerInteractable({
          id: 'metro_info_' + idx, x: iw[0], z: iw[1], y: 6.2, r: 3.0, label: '询问中心 · 站务员',
          action: function () {
            if (!XF.ui.hud.stationPanel) { if (XF.ui.hud) XF.ui.hud.toast('环岛空铁：单向环线，约 2-4 分钟一班；1F 购票刷卡，2F 站台候车。'); return; }
            var sty = ST_STYLE[sd.id] || ST_STYLE.central;
            XF.ui.hud.stationPanel({
              title: sd.name + ' · 询问中心',
              sub: '站务员（' + sty.bg + ' 制服）：「你好，这里是' + sd.name + '，请问需要帮助吗？」',
              rows: [
                { label: '怎么坐车？', desc: '1F 购票/刷卡过闸 → 大楼梯或 B 塔电梯上 2F 站台 → 闸门开后上车', value: '指引', active: true },
                { label: '首末班车', desc: '运营 06:00–23:30；环岛线 3 列车环行，平均 2-4 分钟一班，停靠约 30 秒', value: '06:00–23:30' },
                { label: '多久一班？', desc: '下一站 ' + ST_SHORT[ST_ORDER[(ST_ORDER.indexOf(sd.id) + 1) % 8]] + '站；全程 8 站约 34 分钟', value: '2-4 分钟' },
                { label: '无障碍引导', desc: '轮椅/大件行李请走 B 塔 1F 电梯直达 2F 站台；站务员可协助开闸', value: '电梯' },
                { label: '失物招领', desc: '落在车上的物品会送到中心区站总站服务台，凭交通卡登记认领', value: '登记' },
                { label: '卡丢了怎么办？', desc: '售票机再买一张就行，20 方币', value: '补办' }
              ]
            });
          }
        });
        var kw = sd.l2w(9.05, 8.2);
        XF.game.registerInteractable({
          id: 'metro_ticket_' + idx, x: kw[0], z: kw[1], y: 6.2, r: 2.6, label: '购票中心 · 自动售票机',
          action: function () {
            var H = XF.ui.hud, Gm = XF.game;
            if (Gm.hasItem('trafficcard')) { if (H) H.toast('终端里已经有交通卡了，直接刷卡进站'); return; }
            if (!Gm.spend || !Gm.spend(20)) { if (H) H.toast('余额不足 20 方币——先去赚点零花钱'); return; }
            Gm.addItem('trafficcard', 1);
            if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
            if (H) H.toast('滴——交通卡买入成功（-20 方币），去闸机刷卡进站');
          }
        });
      }
    })();

    // ---------- 双塔 ----------
    [{ sgn: 1, groundDoor: true }, { sgn: -1, groundDoor: false }].forEach(function (tw) {
      var tzL = tw.sgn * 13;                                   // 塔中心的平台局部 z
      var base = [px + tzL * sa, pz + tzL * ca];
      var tg = new THREE.Group(); tg.position.set(base[0], 0, base[1]); tg.rotation.y = ang;
      var g2 = [];
      var TOP = tw.groundDoor ? 12.3 : 15.2;                   // A 塔顶与甲板面齐平；B 塔二层出站口留 2.9m 净高
      var H1 = L1, H2 = 12.3;
      // 竖向壁柱凹槽（立面节奏）
      [-2.4, 0, 2.4].forEach(function (px2) { g2.push(colorBox(0.5, TOP, 0.14, px2, TOP / 2, tw.sgn * 3.62, [0.82, 0.87, 0.9])); });
      // A 塔：地面门在 +z（迎街面），1F 门在 -z（站厅面）；B 塔：1F 门在 +z（站厅面），站台门在 -z 与 +z
      var zP = 3.45, zN = -3.45;
      if (tw.groundDoor) {
        // A 塔 +z 墙：地面门 x ±1.2
        [-2.325, 2.325].forEach(function (wx2) { g2.push(colorBox(2.25, 2.4, 0.3, wx2, 1.2, zP, [0.89, 0.92, 0.95])); col(base, wx2, zP, 2.25, 0.3, 0, 2.4, 'twall'); });
        g2.push(colorBox(7.2, TOP - 2.4, 0.3, 0, 2.4 + (TOP - 2.4) / 2, zP, [0.89, 0.92, 0.95]));
        // A 塔 -z 墙（朝站厅）：1F 留两个真正敞开的门洞——中间电梯（±1.1）+ 左侧楼梯（-2.9..-1.5）
        g2.push(colorBox(7.2, 6.2, 0.3, 0, 3.1, zN, [0.89, 0.92, 0.95])); col(base, 0, zN, 7.2, 0.3, 0, 6.2, 'twall');
        // R83h：A 塔 -z 墙 6.2~8.6 段必须给「电梯门洞（x ±1.1）+ 双梯道末端缺口（±2.9..±1.55）」全部留洞。
        // 原墙这段只覆盖 [-3.6,-2.9]+[-2.55,-0.05]+[1.1,3.6]，两侧 x ±(0.05..1.1) 与 ±(1.55..2.9) 缺墙 → 一直靠
        // 楼梯顶部 0.3m 缝处没有墙；实测玩家在 1F 站厅（y=6.2）走到 A 塔楼梯顶部（x -2.85..-1.55）被
        // 原本这堵实墙/或扶手挡住。修正：6.2~8.6 段只留 电梯口(±1.1) 与 两侧梯道口(±2.9..±1.55) 的洞，
        // 其余补实墙：[-3.6,-2.9]、[-1.55,-1.1]、[1.1,1.55]、[2.9,3.6]。
        [[-3.25, 0.7], [-1.325, 0.45], [1.325, 0.45], [3.25, 0.7]].forEach(function (wp2) {
          g2.push(colorBox(wp2[1], 2.4, 0.3, wp2[0], 7.4, zN, [0.89, 0.92, 0.95])); col(base, wp2[0], zN, wp2[1], 0.3, 6.2, 8.6, 'twall');
        });
        // 8.6 以上实墙封到顶（电梯口/楼梯口上方净空仅 2.4m）
        g2.push(colorBox(7.2, TOP - 8.6, 0.3, 0, 8.6 + (TOP - 8.6) / 2, zN, [0.89, 0.92, 0.95])); col(base, 0, zN, 7.2, 0.3, 8.6, TOP, 'twall');
        // 塔顶封板：与站台甲板顶面 12.3 齐平，可直接从甲板走到塔顶
        g2.push(colorBox(7.2, 0.6, 7.2, 0, TOP - 0.3, 0, [0.87, 0.9, 0.93]));
      } else {
        // B 塔 +z 墙：1F 门 + 站台门（对着站台方向）
        g2.push(colorBox(7.2, 6.2, 0.3, 0, 3.1, zP, [0.89, 0.92, 0.95])); col(base, 0, zP, 7.2, 0.3, 0, 6.2, 'twall');
        // 1F 朝站厅一侧：中间电梯门洞（±1.1）+ 右侧楼梯入口（1.5..2.9）都留开
        [[-2.35, 2.5], [1.3, 0.4], [3.25, 0.7]].forEach(function (wp2) {
          g2.push(colorBox(wp2[1], 2.4, 0.3, wp2[0], 7.4, zP, [0.89, 0.92, 0.95])); col(base, wp2[0], zP, wp2[1], 0.3, 6.2, 8.6, 'twall');
        });
        g2.push(colorBox(7.2, 3.7, 0.3, 0, 8.6 + 1.85, zP, [0.89, 0.92, 0.95])); col(base, 0, zP, 7.2, 0.3, 8.6, 12.3, 'twall');
        [-2.4, 2.4].forEach(function (wx2) { g2.push(colorBox(2.4, TOP - 12.3, 0.3, wx2, 12.3 + (TOP - 12.3) / 2, zP, [0.89, 0.92, 0.95])); col(base, wx2, zP, 2.4, 0.3, 12.3, TOP, 'twall'); });
        // B 塔 -z 墙：站台门 + 2F 出口。
        // R83h：B 塔 1F→2F 楼梯在 x +2.2（z 3.1→-3.3 爬到 12.3），顶部出口在 -z 墙 x 1.55..2.85。
        // 原墙 12.3 以上只在 x -3.6..-1.2 留空（那块 2.4 宽在 -2.4），x +1.55..+2.85 被实墙封死 → 爬上来撞墙。
        // 修正：12.3 以上只在 x -3.6..-1.2（电梯侧留空）外，把 +x 侧也让开：改为只在 x -3.6..-2.4 留一块短墙，
        // 其余（含 x 1.55..2.85 楼梯出口）全部敞开。
        g2.push(colorBox(7.2, 12.3, 0.3, 0, 6.15, zN, [0.89, 0.92, 0.95])); col(base, 0, zN, 7.2, 0.3, 0, 12.3, 'twall');
        g2.push(colorBox(1.2, TOP - 12.3, 0.3, -3.0, 12.3 + (TOP - 12.3) / 2, zN, [0.89, 0.92, 0.95])); col(base, -3.0, zN, 1.2, 0.3, 12.3, TOP, 'twall');
        // 电梯出口段（x -1.2..1.2）与楼梯出口段（x 1.55..2.85）保持敞开
      }
      // ±x 实墙
      [-3.45, 3.45].forEach(function (wx2) {
        g2.push(colorBox(0.3, TOP, 6.6, wx2, TOP / 2, 0, [0.89, 0.92, 0.95]));
        col(base, wx2, 0, 0.3, 6.6, 0, TOP, 'twall');
      });
      // 1F 楼板（井道留洞：中段 2.6×2.6）
      // R61：A 塔楼梯顶部（x -2.2, z -3.14）上方必须开洞，否则爬上去被楼板封死
      if (tw.groundDoor) {
        // R83h：A 塔楼梯顶（x -2.85..-1.55, z -3.3..-2.5）是地面→1F 的出口，楼板必须留洞。
        // 原「左侧楼板铺到 z -2.95」已正确，但 -z 墙 6.2~8.6 段是实墙把出口封死了（见上面 -z 墙修复）；保留原楼板方案。
        g2.push(colorBox(2.0, 0.2, 6.9, 2.3, 6.1, 0, [0.86, 0.9, 0.93])); col(base, 2.3, 0, 2.0, 6.9, 5.95, 6.2, 'hall_floor');
        g2.push(colorBox(2.0, 0.2, 6.4, -2.3, 6.1, 0.25, [0.86, 0.9, 0.93])); col(base, -2.3, 0.25, 2.0, 6.4, 5.95, 6.2, 'hall_floor');
        // 楼梯口与 1F 站厅之间的过渡平台（补齐塔体与站厅 0.3m 的缝，正对站厅门洞）
        g2.push(colorBox(4.2, 0.2, 0.78, -1.0, 6.1, -3.24, [0.86, 0.9, 0.93])); col(base, -1.0, -3.24, 4.2, 0.78, 5.95, 6.2, 'hall_floor');
        // R83h：A 塔楼梯顶部出口前的小平台（x -2.85..-1.55, z -3.35..-2.7），让玩家从楼梯顶能走到 -z 墙门洞
        g2.push(colorBox(1.5, 0.2, 0.65, -2.2, 6.1, -3.02, [0.86, 0.9, 0.93])); col(base, -2.2, -3.02, 1.5, 0.65, 5.95, 6.2, 'hall_floor');
      } else {
        // R83h：B 塔楼梯（+x 侧）楼梯顶（x 1.55..2.85, z -3.4..-2.4）不能盖楼板——右半边铺到 z -1.6，左半边铺满
        g2.push(colorBox(2.0, 0.2, 6.9, -2.3, 6.1, 0, [0.86, 0.9, 0.93])); col(base, -2.3, 0, 2.0, 6.9, 5.95, 6.2, 'hall_floor');
        g2.push(colorBox(2.0, 0.2, 5.05, 2.3, 6.1, 0.95, [0.86, 0.9, 0.93])); col(base, 2.3, 0.95, 2.0, 5.05, 5.95, 6.2, 'hall_floor');
        g2.push(colorBox(1.6, 0.2, 0.9, 2.2, 6.1, -3.12, [0.86, 0.9, 0.93])); col(base, 2.2, -3.12, 1.6, 0.9, 5.95, 6.2, 'hall_floor');
      }
      [-2.4, 2.4].forEach(function (sz2) { g2.push(colorBox(2.6, 0.2, 2.2, 0, 6.1, sz2, [0.86, 0.9, 0.93])); col(base, 0, sz2, 2.6, 2.2, 5.95, 6.2, 'hall_floor'); });
      // R63：电梯门前平台与 B 塔 2F 楼板（每块可见地板都配真实碰撞，井道保持真正的空洞）
      if (tw.groundDoor) {
        g2.push(colorBox(2.7, 0.2, 2.25, 0, 6.1, -2.27, [0.86, 0.9, 0.93])); col(base, 0, -2.27, 2.7, 2.25, 5.95, 6.2, 'hall_floor');
        col(base, 0, 0, 7.2, 7.2, TOP - 0.6, TOP, 'floor2');   // 塔顶与甲板齐平，可站立有碰撞
      } else {
        g2.push(colorBox(2.7, 0.2, 2.25, 0, 6.1, 2.27, [0.86, 0.9, 0.93])); col(base, 0, 2.27, 2.7, 2.25, 5.95, 6.2, 'hall_floor');
        // 2F：电梯与楼梯出口楼板，绕开中间 2.7×2.7 的井道（轿厢地板自带碰撞补齐井道口）
        // R83h：B 塔 2F 楼板必须给楼梯顶（x 1.55..2.85, z -3.3..-2.5）留洞。
        // 原 fx2=+2.475 的整块楼板（x 1.35..3.6, z -3.6..3.6）把楼梯顶盖住 → 爬到最后一级顶头。
        // 改为：+x 楼板拆成「楼梯口前方 z -2.5..3.6」+「楼梯口后方 z -3.6..-3.3 窄条」，x 1.55..2.85, z -3.3..-2.5 敞开。
        g2.push(colorBox(2.25, 0.2, 6.2, -2.475, 12.2, 0.5, [0.86, 0.9, 0.93])); col(base, -2.475, 0.5, 2.25, 6.2, 12.1, 12.3, 'floor2');
        g2.push(colorBox(2.25, 0.2, 5.4, 2.475, 12.2, 0.9, [0.86, 0.9, 0.93])); col(base, 2.475, 0.9, 2.25, 5.4, 12.1, 12.3, 'floor2');
        g2.push(colorBox(2.25, 0.2, 0.3, 2.475, 12.2, -3.45, [0.86, 0.9, 0.93])); col(base, 2.475, -3.45, 2.25, 0.3, 12.1, 12.3, 'floor2');
        [-2.475, 2.475].forEach(function (fz2) { g2.push(colorBox(2.7, 0.2, 2.25, 0, 12.2, fz2, [0.86, 0.9, 0.93])); col(base, 0, fz2, 2.7, 2.25, 12.1, 12.3, 'floor2'); });
      }
      // 门头雨棚 + 站名
      var canZ = tw.groundDoor ? 3.9 : (tw.sgn > 0 ? 3.9 : 3.9);
      var can = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 1.8), trimMat); can.position.set(0, tw.groundDoor ? 2.7 : 8.9, tw.sgn * 3.9); tg.add(can);
      var nameTex = M.textTexture((idx === 8 ? '真空管道线 · ' : '环岛空铁 · ') + sd.name + (tw.groundDoor ? '（地面入口）' : (tw.sgn > 0 ? '（1F 站厅）' : '（2F 站台）')), { w: 640, h: 128, bg: '#f4fbff', fg: '#0a6f95', size: 46 });
      var nameP = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.15), new THREE.MeshBasicMaterial({ map: nameTex, side: THREE.DoubleSide, toneMapped: false }));
      nameP.position.set(0, (tw.groundDoor ? 3.35 : 9.6), tw.sgn * 4.05); tg.add(nameP);
      // ---------- 楼梯（直跑，靠一侧；A 塔 -x 侧地面→1F，B 塔 +x 侧 1F→站台）----------
      (function () {
        var baseY = tw.groundDoor ? 0 : L1;
        var rise = (tw.groundDoor ? L1 : H2 - L1);
        var n = 20, sr = rise / n, rn = 0.32;
        var sxSide = tw.groundDoor ? -2.2 : 2.2;
        var gs = [];
        for (var q2 = 0; q2 < n; q2++) {
          var topY = baseY + (q2 + 1) * sr;
          var zz = 3.1 - (q2 + 0.5) * rn;
          var gg2 = new THREE.BoxGeometry(1.3, sr, rn + 0.03);
          gg2.translate(sxSide, topY - sr / 2, zz);
          gs.push(gg2);
          var wp = twWorld(base, sxSide, zz);
          XF.world.addObb(wp[0], wp[1], 1.32, rn + 0.05, -ang, topY - sr - 0.02, topY, 'stair');
        }
        var sm = new THREE.Mesh(U.mergeGeoms(gs), new THREE.MeshStandardMaterial({ color: 0xdde5eb, roughness: 0.6 }));
        tg.add(sm);
        // 楼梯扶手（沿坡度）
        var slope = Math.atan2(rise, n * rn);
        var hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, n * rn + 0.4), railMat);
        hand.rotateX(slope * (tw.groundDoor ? 1 : -1) * (tw.groundDoor ? 1 : 1));
        hand.position.set(sxSide - 0.72, baseY + rise / 2 + 0.95, 3.1 - (n * rn) / 2);
        tg.add(hand);
        // 楼梯口指示牌
        var sTex = M.textTexture(tw.groundDoor ? '楼梯 ↑ 1F 站厅' : '楼梯 ↑ 2F 站台', { w: 320, h: 96, bg: '#f7fbfd', fg: '#0d5d7a', size: 40 });
        var sP = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.6), new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide, toneMapped: false }));
        sP.position.set(sxSide, baseY + 2.5, tw.sgn * 3.0); tg.add(sP);
      })();
      // ---------- 电梯（中段井道；A 塔 地面↔1F，B 塔 1F↔站台）----------
      (function () {
        var y0 = tw.groundDoor ? 0 : L1, y1 = tw.groundDoor ? L1 : H2;
        var shTop = y1 + (tw.groundDoor ? 2.7 : 2.8);
        var shBot = tw.groundDoor ? 0 : 5.95;
        var shH = shTop - shBot, shC = (shTop + shBot) / 2;
        // 井道玻璃（±x 与 -z 整面；+z 为两根柱 + 门洞）
        // R83h：±x 井道壁只从「站台层」起（shBot 本来对 B 塔是 5.95，A 塔是 0）。
        // A 塔 1F 层：井道壁若从 0 起，整段 0~8.6 把 1F 层分成左右两半——门口在中间(±1.2)，
        // 玩家一进门就被 ±1.35 玻璃挡住，去不了 -2.2 的楼梯（实测卡在 x=-1.2）。
        // 改成 A 塔井道壁只从 y=2.6 起（留 2.6m 净高的底层通道），1F 人可以从井道两侧通行去楼梯。
        [-1.35, 1.35].forEach(function (sx2) {
          var wallB = tw.groundDoor ? 2.6 : shBot;
          var gl2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, shTop - wallB, 2.7), glassMat);
          gl2.position.set(sx2, (shTop + wallB) / 2, 0); tg.add(gl2);
          col(base, sx2, 0, 0.12, 2.7, wallB, shTop, 'shaft');
        });
        // R63：-z（出梯方向）不再封玻璃——此前玻璃墙连碰撞一起挡在轿厢门口，门开了也走不出去
        // R83h：+z 两片（x ±1.0, z 1.35）同样只从 wallB 起——A 塔若从 0 起，把 1F 层中段整块封死
        // （与 ±x 井道壁组成方框，把玩家困在电梯口），到不了 -2.2 楼梯。实测卡在 x=-1.2。
        [-1.0, 1.0].forEach(function (sx2) {
          var wallBz = tw.groundDoor ? 2.6 : shBot;
          var cp2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, shTop - wallBz, 0.06), glassMat);
          cp2.position.set(sx2, (shTop + wallBz) / 2, 1.35); tg.add(cp2);
          col(base, sx2, 1.35, 0.7, 0.12, wallBz, shTop, 'shaft');
        });
        // 轿厢（原点=地板顶面；A 塔两侧都有门，B 塔只 +z）
        var car = new THREE.Group(); car.position.set(0, y0, 0); tg.add(car);
        var carMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ec, roughness: 0.35, metalness: 0.25 });
        var cf2 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 2.5), carMat); cf2.position.y = -0.06; car.add(cf2);
        var cc2 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.1, 2.5), carMat); cc2.position.y = 2.42; car.add(cc2);
        [[-1.22, 0, 0], [1.22, 0, 0]].forEach(function (w2) { var wl2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 2.5), carMat); wl2.position.set(w2[0], 1.2, w2[2]); car.add(wl2); });
                var lgt2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.4), glowMat); lgt2.position.set(0, 2.36, 0); car.add(lgt2);
        // R61：轿厢两端都是门洞（不再用 backW 封死 -z 侧；1F 站厅 / 2F 站台均从 -z 或 +z 出梯）
        // 操纵面板（+x 内壁）：深色面板 + 发光楼层按钮
        var panel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.5), new THREE.MeshStandardMaterial({ color: 0x2a3b45, roughness: 0.4, metalness: 0.5 }));
        panel.position.set(1.19, 1.3, -0.25); car.add(panel);
        var pbtn = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.2), new THREE.MeshBasicMaterial({ color: 0xffd36a, toneMapped: false })); pbtn.position.set(1.16, 1.36, 0.02); car.add(pbtn);
        // 滑门（两端 ±z 各两扇）
        var doorMat = new THREE.MeshStandardMaterial({ color: 0xc3d3da, roughness: 0.22, metalness: 0.55 });
        var sides = {};
        ['p', 'n'].forEach(function (sdName) {
          var zD = sdName === 'p' ? 1.22 : -1.22;
          var dL2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.3, 0.07), doorMat); dL2.position.set(-0.33, 1.18, zD); car.add(dL2);
          var dR2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 2.3, 0.07), doorMat); dR2.position.set(0.33, 1.18, zD); car.add(dR2);
          sides[sdName] = [{ m: dL2, bx: -0.33, dir: -1 }, { m: dR2, bx: 0.33, dir: 1 }];
        });
        var e = { car: car, sides: sides, y0: y0, y1: y1, y: y0, from: y0, target: y0, state: 'idle', t: 0, openSide: tw.groundDoor ? 'p' : 'p', base: base, tower: tw.groundDoor ? 'A' : 'B', idx: idx };
        // 轿厢地板碰撞（跟随移动）：不然玩家在轿厢里没有立足面，开门就掉井道
        var fw = twWorld(base, 0, 0);
        e.floorCol = { type: 'obb', x: fw[0], z: fw[1], w: 2.5, d: 2.5, rot: -ang, minY: y0 - 0.14, maxY: y0 + 0.02, tag: 'liftfloor', minX: fw[0] - 2, maxX: fw[0] + 2, minZ: fw[1] - 2, maxZ: fw[1] + 2 };
        XF.world.colliders.push(e.floorCol);
        T.elevators.push(e);
        // R61：真实电梯逻辑 —— 门外按按钮呼梯/开门 → 走进轿厢 → 按轿厢面板选层 → 关门运行 → 到层开门
        var flNames = [tw.groundDoor ? '地面' : '1F 站厅', tw.groundDoor ? '1F 站厅' : '2F 站台'];
        var flYs = [y0, y1];
        e.floors = flYs; e.atFloor = 0; e.openSide = 'p'; e.rider = false; e.wasRider = false; e.movingForCall = false;
        e.sideOf = function (fi) { return fi === 0 ? 'p' : 'n'; }; // 0 层从 +z 进，1 层从 -z 出（A 塔 1F/ B 塔 2F 均朝站厅/站台）
        e.floorIndexAt = function (yy) { return Math.abs(yy - y0) < Math.abs(yy - y1) ? 0 : 1; };
        e.call = function (fi) {
          var H = XF.ui.hud;
          if (e.state === 'moving' || e.state === 'closing') { if (H) H.toast('电梯正在运行，请稍候'); return; }
          if (e.state === 'opening') { if (H) H.toast('电梯正在开门，请稍候'); return; }
          if (e.state === 'waiting') {
            if (e.atFloor === fi) { if (H) H.toast('电梯门已打开，请走进轿厢'); return; }
            // 轿厢停在另一层：先关门，再把轿厢呼到本层
            e.movingForCall = true; e.rider = false; e.wasRider = false; e.atFloor = fi; e.openSide = e.sideOf(fi);
            e.from = e.y; e.target = flYs[fi]; e.state = 'closing'; e.t = 0;
            if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
            if (H) H.toast('已呼梯：轿厢正在' + (flYs[fi] > e.y ? '上行' : '下行') + '到 ' + flNames[fi] + '，请稍候', 2200);
            return;
          }
          if (Math.abs(e.y - flYs[fi]) < 0.25) {
            e.atFloor = fi; e.openSide = e.sideOf(fi); e.state = 'opening'; e.t = 0; e.movingForCall = false; e.rider = false; e.wasRider = false;
            if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
            if (H) H.toast('叮——电梯门打开，请走进轿厢再按面板选层', 2200);
          } else {
            // 从另一层把轿厢呼过来：先关门 → 运行到本层 → 开门等待
            e.movingForCall = true; e.rider = false; e.wasRider = false; e.atFloor = fi; e.openSide = e.sideOf(fi);
            e.from = e.y; e.target = flYs[fi]; e.state = 'moving'; e.t = 0; e.moveDur = 0.65 + 0.42 * Math.abs(e.target - e.from);
            if (H) H.toast('已呼梯：轿厢正在' + (flYs[fi] > e.y ? '上行' : '下行') + '到 ' + flNames[fi] + '，请稍候', 2200);
          }
        };
        e.go = function (fi, fromFi) {
          var H = XF.ui.hud, P2 = XF.player;
          if (e.state !== 'waiting' || e.atFloor !== fromFi) { if (H) H.toast('电梯门没开——先到门外按呼梯按钮'); return; }
          var dx = P2 ? P2.x - fw[0] : 99, dz = P2 ? P2.z - fw[1] : 99;
          if (!P2 || !isFinite(dx) || !isFinite(dz) || Math.abs(dx) > 1.12 || Math.abs(dz) > 1.12 || Math.abs(P2.y - (e.y + 0.03)) > 1.2) { if (H) H.toast('请先走进轿厢，站到里面再按面板'); return; }
          var tgt = flYs[fi];
          if (Math.abs(tgt - e.y) < 0.1) { if (H) H.toast('已经在这一层了'); return; }
          e.from = e.y; e.target = tgt; e.destFloor = fi; e.openSide = e.sideOf(fi);
          e.rider = true; e.wasRider = true; e.movingForCall = false; e.offX = dx; e.offZ = dz;
          e.state = 'closing'; e.t = 0;
          P2.inputLocked = true; P2.vx = P2.vz = 0;
          if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
          if (H) H.toast('轿厢门关闭 · 电梯' + (tgt > e.from ? '上行' : '下行') + '至 ' + flNames[fi], 1800);
        };
        // ① 每层门外呼梯按钮（在轿厢门外两侧，而不是井道正中）
        if (XF.game && XF.game.registerInteractable) {
          [0, 1].forEach(function (fi) {
            var side = fi === 0 ? 1 : -1; // +z / -z
            var cpos = twWorld(base, 1.35, side * 2.35);
            XF.game.registerInteractable({
              id: 'liftcall_' + idx + '_' + e.tower + '_' + fi, x: cpos[0], z: cpos[1], y: flYs[fi] + 1.15, r: 2.2,
              label: '电梯 ' + e.tower + ' · ' + flNames[fi] + ' · 按按钮呼梯',
              action: function () { e.call(fi); }
            });
            // ② 轿厢内操纵面板（只有走进轿厢、门开着才生效）
            XF.game.registerInteractable({
              id: 'liftcar_' + idx + '_' + e.tower + '_' + fi, x: fw[0], z: fw[1], y: flYs[fi] + 1.25, r: 1.75,
              label: '轿厢面板 · 去 ' + flNames[1 - fi] + '（先进入轿厢）',
              action: function () { e.go(1 - fi, fi); }
            });
          });
        }
      })();
      var tm = new THREE.Mesh(U.mergeGeoms(g2), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 }));
      tm.name = 'metro_tower' + (tw.groundDoor ? 'A' : 'B'); tm.castShadow = true;
      tg.add(tm);
      scene.add(tg);

      // ===== R98：B 塔「开放侧」——朝另一个上去口打开：三角平台 + 双对向自动扶梯 + 玻璃雨棚 =====
      // 用户要求：「往另一边也是往另一个上去的口那里，往空旷那边打开；留出空隙、不穿模；
      //   打开之后是一个三角，三角上搞两个对向的自动扶梯，顶上架一个玻璃的雨棚，
      //   上去之后没有门，直接进空铁站。」
      if (!tw.groundDoor) {
        var OG = new THREE.Group(); OG.position.set(base[0], 0, base[1]); OG.rotation.y = ang; OG.name = 'metro_openB';
        var mSteelO = new THREE.MeshStandardMaterial({ color: 0x9fb0ba, roughness: 0.35, metalness: 0.6 });
        var mGlassO = new THREE.MeshStandardMaterial({ color: 0xa8dcee, roughness: 0.1, metalness: 0.15, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });
        var mStepO = new THREE.MeshStandardMaterial({ color: 0x6a7782, roughness: 0.5, metalness: 0.35 });
        // 三角平台：从塔的 -x 侧（开放边）向 -x 伸出，底部宽 9m、尖端 2m，位于 1F 站厅→2F 站台之间
        var triA = [-3.45, 3.2], triB = [-3.45, -3.2], triC = [-12.0, 0];   // 局部 x,z 三角顶点
        var triY1 = L1, triY2 = H2;                                     // 底 6.2 → 顶 12.3
        // 三角斜板（斜坡面）+ 侧壁
        (function () {
          var gg = new THREE.BufferGeometry();
          var y0 = triY1 + 0.24, y1 = triY2 + 0.24;
          // 三角底板：三点 (triA, triB, triC) 位于 y0
          var v = new Float32Array([
            triA[0], y0, triA[1], triB[0], y0, triB[1], triC[0], y0, triC[1],
            triA[0], y0, triA[1], triB[0], y0, triB[1], triC[0], y0, triC[1]
          ]);
          gg.setAttribute('position', new THREE.BufferAttribute(v, 3));
          gg.computeVertexNormals();
          var tm2 = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.55, side: THREE.DoubleSide }));
          tm2.name = 'openB_tri'; tm2.receiveShadow = true; OG.add(tm2);
        })();
        // 三角底板碰撞（可行走平台，随 1F 站厅面）
        XF.world.addObb(base[0] + (-7.0 * ca), base[1] - (-7.0 * sa), 9.0, 6.4, -ang, triY1 - 0.1, triY1 + 0.25, 'platform');
        // 两条对向自动扶梯：一条 1F→2F（-z 侧），一条 2F→1F（+z 侧），沿 -x 斜上
        function addOpenEsc(zOff, up) {
          var n = 26, run = 7.4, rise = triY2 - triY1;
          var x0 = -3.9, x1 = -11.3;
          for (var i = 0; i < n; i++) {
            var t0 = i / n, t1 = (i + 1) / n;
            var yy = triY1 + rise * (up ? t0 : t1);
            var xc = x0 + (x1 - x0) * ((t0 + t1) / 2), zz = zOff;
            var step = new THREE.Mesh(new THREE.BoxGeometry(run / n + 0.02, 0.09, 1.5), mStepO);
            step.position.set(xc, yy + 0.06, zz); OG.add(step);
            // 碰撞（逐级，按台阶顶面）
            var wp2 = twWorld(base, xc, zz);
            XF.world.addObb(wp2[0], wp2[1], run / n + 0.04, 1.52, -ang, yy - 0.02, yy + 0.1, 'esc');
          }
          // 两侧玻璃扶手
          [-1, 1].forEach(function (sg) {
            var gl = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0) + 0.4, 0.9, 0.06), mGlassO);
            gl.position.set((x0 + x1) / 2, (triY1 + triY2) / 2 + 0.75, zOff + sg * 0.78);
            gl.rotation.z = Math.atan2(triY2 - triY1, Math.abs(x1 - x0)) * (up ? -1 : 1);
            OG.add(gl);
            var hr = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0) + 0.4, 0.1, 0.12), mSteelO);
            hr.position.set((x0 + x1) / 2, (triY1 + triY2) / 2 + 1.25, zOff + sg * 0.78);
            hr.rotation.z = gl.rotation.z; OG.add(hr);
          });
        }
        addOpenEsc(-1.9, true);   // 1F → 2F
        addOpenEsc(1.9, false);   // 2F → 1F（对向）
        // 玻璃雨棚：三角上方架一整片透明玻璃顶（从塔边倾斜到三角尖端）
        (function () {
          var roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 3), mGlassO); // 占位
          roof.visible = false; OG.add(roof);
          // 用三角板：顶点在塔侧上方 14.8，尖端上方 11.6
          var gg2 = new THREE.BufferGeometry();
          var pts = [
            -3.6, 14.9, 3.6,  -3.6, 14.9, -3.6,  -12.4, 11.9, 0,
            -3.6, 14.9, 3.6,  -12.4, 11.9, 0,  -3.6, 14.9, -3.6
          ];
          gg2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3));
          gg2.computeVertexNormals();
          var rf = new THREE.Mesh(gg2, new THREE.MeshStandardMaterial({ color: 0xbfe8f5, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
          rf.name = 'openB_roof'; OG.add(rf);
          // 雨棚钢架
          [[-3.6, 14.9, 3.6], [-3.6, 14.9, -3.6], [-12.4, 11.9, 0]].forEach(function (pp) {
            var colp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.001, 6), mSteelO); // 占位
            colp.visible = false; OG.add(colp);
          });
        })();
        // 开放侧 1F 入口面：直接敞开（无门），从站厅三角平台走进扶梯底
        scene.add(OG);
        T.openB = OG;
      }
    });
  }

  T.init = function (scene) {
    // ---------- 环岛线曲线 ----------
    // R98：空铁轨道不一定要同一高度（用户：「空铁轨道不一定都要一个高度」）——
    // 警察总局 (=-330,84) 楼高 15.6m 而轨道 BEAM_Y=12.3m，环线从那过就"从楼里穿过去"。
    // 做法：在相邻站之间遇到高楼时插一个抬高的控制点（y + 8），让轨道从楼顶上方跨过去。
    var POLICE = { x: -330, z: 84, h: 17.5 };
    // R101：环线不再「烤肉串」——旧版只靠 11 个站点直接连，Catmull-Rom 插值出来的线
    // 会从一片居民楼中间直穿过去（用户：「从他妈一堆房子里穿过去你搁那烤肉串呢？」）。
    // 新增：每两站之间按 8m 步长采样，命中的建筑碰撞体（tag='building'，高过轨道净空）
    // 就抬升该段或整体外移绕行。做法：
    //   a) 把该段按「门」拆成若干段，遇到楼就沿垂直于线路的方向挪开（左/右取离站近的一侧）；
    //   b) 挪不开（两侧都是楼）就抬高到楼顶 +10m 跨过去——轨道不一定要同一高度。
    var _blds = [];
    try {
      var _cs = XF.world.colliders || [];
      for (var ci0 = 0; ci0 < _cs.length; ci0++) {
        var cc = _cs[ci0];
        if (cc.type === 'box' && cc.tag === 'building') _blds.push(cc);
      }
    } catch (eB0) { }
    function _bldHit(x, z, pad) {
      for (var i = 0; i < _blds.length; i++) {
        var b = _blds[i];
        if (b.maxY !== undefined && b.maxY < T.BEAM_Y - 2.2) continue;      // 楼比轨道矮很多，直接跨过去看不见
        if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) return b;
      }
      return null;
    }
    function _segClear(x0, z0, x1, z1, pad) {
      var len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.ceil(len / 8));
      for (var i = 0; i <= n; i++) {
        var tt = i / n, x = x0 + (x1 - x0) * tt, z = z0 + (z1 - z0) * tt;
        if (_bldHit(x, z, pad)) return false;
      }
      return true;
    }
    var pts = [];
    for (var si0 = 0; si0 < STATION_DEFS.length; si0++) {
      var sA = STATION_DEFS[si0], sB = STATION_DEFS[(si0 + 1) % STATION_DEFS.length];
      pts.push(new THREE.Vector3(sA.x, T.BEAM_Y, sA.z));
      // 该段线是否靠近警察局（中点到楼距离 < 70m）→ 中途插一个抬高控制点
      var abx = sB.x - sA.x, abz = sB.z - sA.z, ab2 = abx * abx + abz * abz || 1;
      var tt2 = Math.max(0, Math.min(1, ((POLICE.x - sA.x) * abx + (POLICE.z - sA.z) * abz) / ab2));
      var cxp = sA.x + abx * tt2, czp = sA.z + abz * tt2;
      if (Math.hypot(cxp - POLICE.x, czp - POLICE.z) < 70) {
        pts.push(new THREE.Vector3(cxp, T.BEAM_Y + 9, czp));   // 抬高 9m 从楼顶跨过
      }
      // 绕楼：沿线段采样，遇到楼就插入绕行控制点（最多 6 个），直到整段净空
      if (_blds.length && !_segClear(sA.x, sA.z, sB.x, sB.z, 2.4)) {
        var seglen = Math.sqrt(ab2) || 1;
        var nx = -abz / seglen, nz = abx / seglen;      // 垂直于线路
        var tries = 0, curX = sA.x, curZ = sA.z;
        var sub = Math.max(2, Math.ceil(seglen / 14));
        var placed = 0;
        for (var qi = 1; qi < sub && placed < 6; qi++) {
          var u = qi / sub, px1 = sA.x + abx * u, pz1 = sA.z + abz * u;
          var hit = _bldHit(px1, pz1, 2.4);
          if (!hit) continue;
          // 该点处线路被楼挡住：沿法向两侧试挪（先试 +，不行再试 -，再不行抬高）
          var moved = false;
          for (var sgn = 0; sgn < 2 && !moved; sgn++) {
            var dirn = sgn === 0 ? 1 : -1;
            for (var off = 12; off <= 46 && !moved; off += 8) {
              var ox = px1 + nx * dirn * off, oz = pz1 + nz * dirn * off;
              if (!_bldHit(ox, oz, 2.4)) {
                // 还要保证挪过去之后前后都净空
                if (_segClear(curX, curZ, ox, oz, 2.0) || off >= 30) {
                  pts.push(new THREE.Vector3(ox, T.BEAM_Y, oz));
                  curX = ox; curZ = oz; placed++; moved = true;
                }
              }
            }
          }
          if (!moved) {
            // 两侧都挤：抬高到楼顶上方跨过去
            var lift = Math.max(T.BEAM_Y + 9, (hit.maxY || 20) + 8);
            pts.push(new THREE.Vector3(px1, lift, pz1));
            curX = px1; curZ = pz1; placed++;
          }
        }
      }
    }
    var curve = T.curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.35);
    curve.arcLengthDivisions = 800;
    T.length = curve.getLength();
    // 计算每个站的弧长位置
    var N = 1600, samples = [];
    for (var i = 0; i < N; i++) samples.push(curve.getPointAt(i / N));
    STATION_DEFS.forEach(function (sd, idx) {
      var best = 0, bd = 1e18;
      for (var k = 0; k < N; k++) { var d = U.dist2(samples[k].x, samples[k].z, sd.x, sd.z); if (d < bd) { bd = d; best = k; } }
      // H6：在粗采样点附近用黄金分割精确求曲线上离站心最近的点，避免停靠位置偏移
      var lo = (best - 1) / N, hi = (best + 1) / N, gr = 0.6180339887;
      var f = function (u) { var uu = ((u % 1) + 1) % 1; var p = curve.getPointAt(uu); return U.dist2(p.x, p.z, sd.x, sd.z); };
      var c1 = hi - gr * (hi - lo), c2 = lo + gr * (hi - lo), f1 = f(c1), f2 = f(c2);
      for (var it2 = 0; it2 < 28; it2++) {
        if (f1 < f2) { hi = c2; c2 = c1; f2 = f1; c1 = hi - gr * (hi - lo); f1 = f(c1); }
        else { lo = c1; c1 = c2; f1 = f2; c2 = lo + gr * (hi - lo); f2 = f(c2); }
      }
      var bu = (((lo + hi) / 2) % 1 + 1) % 1;
      sd.u = bu; sd.s = sd.u * T.length; sd.idx = idx;
      sd.pos = new THREE.Vector3(sd.x, T.BEAM_Y, sd.z);
      var tan = curve.getTangentAt(sd.u);
      sd.tangent = tan; sd.angle = Math.atan2(tan.x, tan.z);
      T.stations.push(sd);
    });
    T.stations.sort(function (a, b) { return a.s - b.s; });
    T.stations.forEach(function (s, i) { s.idx = i; });
    // ---------- 双线轨道梁（TubeGeometry）+ 发光缝隙 ----------
    // R63：下行线在站台反方向外移 5.0m，独立成环；对向列车各走各的梁，不再共用一根梁迎面相撞
    var SEP = T.SEP = 5.0;
    var ptsB = [];
    for (var bi2 = 0; bi2 < 240; bi2++) {
      var ub = bi2 / 240, pb0 = curve.getPointAt(ub), tb0 = curve.getTangentAt(ub), ab0 = Math.atan2(tb0.x, tb0.z);
      ptsB.push(new THREE.Vector3(pb0.x - Math.cos(ab0) * SEP, pb0.y, pb0.z + Math.sin(ab0) * SEP));
    }
    var curveB = T.curveB = new THREE.CatmullRomCurve3(ptsB, true, 'catmullrom', 0.35);
    curveB.arcLengthDivisions = 800;
    T.lengthB = curveB.getLength();
    var beamMat = new THREE.MeshStandardMaterial({ color: 0xa8b3bc, roughness: 0.32, metalness: 0.8 });
    var glowMat = new THREE.MeshBasicMaterial({ color: 0x66e4ff });
    [curve, curveB].forEach(function (cv2, ci2) {
      var beamGeo = new THREE.TubeGeometry(cv2, 520, 0.62, 8, true);
      var beam = new THREE.Mesh(beamGeo, beamMat);
      beam.castShadow = true; beam.name = ci2 ? 'ring_beam_down' : 'ring_beam_up';
      scene.add(beam);
      var glowPts = [];
      for (var g = 0; g <= 520; g++) { var p = cv2.getPointAt(g / 520); glowPts.push(new THREE.Vector3(p.x, p.y - 0.68, p.z)); }
      var glowCurve = new THREE.CatmullRomCurve3(glowPts, true);
      var glow = new THREE.Mesh(new THREE.TubeGeometry(glowCurve, 520, 0.1, 4, true), glowMat);
      scene.add(glow);
    });
    // ---------- 支撑柱（单根中柱 + 顶部横担向左右挑出吊挂两根永磁管，列车从吊架之间净空通过）----------
    var pillarsB = new XF.world.Builder();
    var nPil = Math.round(T.length / 34);
    for (var pi = 0; pi < nPil; pi++) {
      var u = pi / nPil;
      var pp = curve.getPointAt(u), tp = curve.getTangentAt(u), ap = Math.atan2(tp.x, tp.z);
      var nearStation = false;
      for (var si = 0; si < T.stations.length; si++) {
        if (Math.abs(T.stations[si].s - u * T.length) < 12) { nearStation = true; break; }
      }
      if (nearStation) continue;
      var ca2 = Math.cos(ap), sa2 = Math.sin(ap);
      // 中柱落点在两条轨道正中（距上行线法向 -SEP/2）
      var pxp = pp.x - ca2 * SEP / 2, pzp = pp.z + sa2 * SEP / 2;
      // R98：立柱不许落在车行道上（用户：「马路上立着一堆柱子」）——命中任一条道路车行道就跳过该根，
      // 相邻的立柱仍能拉住横担（nPil 间距 34m，跳过一两根不影响承重观感）。
      if (XF.data && XF.data.roads) {
        var onRoad = false;
        for (var rci = 0; rci < XF.data.roads.length; rci++) {
          var rcd = XF.data.roads[rci];
          if (rcd.dir === 'ew') { if (pxp > rcd.from && pxp < rcd.to && Math.abs(pzp - rcd.pos) < rcd.hw + 1.2) { onRoad = true; break; } }
          else { if (pzp > rcd.from && pzp < rcd.to && Math.abs(pxp - rcd.pos) < rcd.hw + 1.2) { onRoad = true; break; } }
        }
        // 站前广场/方岛之眼广场等专用铺装区也跳过（避免柱子插进广场人群动线）
        if (onRoad) continue;
      }
      // R101：轨道在绕楼处会抬高（见 curve 控制点），立柱必须跟着该点的实际高度走，
      // 否则横担/吊杆还钉在 BEAM_Y 就会悬在半空、和梁脱节。
      var beamY = pp.y !== undefined ? pp.y : T.BEAM_Y;
      var pb = function (lx, y, w, h, d, lz) { pillarsB.box(w, h, d, pxp + ca2 * lx + sa2 * (lz || 0), y, pzp - sa2 * lx + ca2 * (lz || 0), ap); };
      pillarsB.cyl(0.42, 0.5, beamY + 2.05, 10, pxp, (beamY + 2.05) / 2, pzp);
      pillarsB.cyl(0.95, 1.05, 0.5, 10, pxp, 0.25, pzp);
      // 顶部横担：从中柱向两侧挑出，左右各覆盖一根管梁
      pb(-SEP / 2, beamY + 1.95, 9.2, 0.45, 0.55, 0);
      // 两根管梁各由前后两根吊杆吊挂，吊杆落在管梁两侧（车体宽 ±1.55，吊杆在 ±1.75 净空外）
      [0, -SEP].forEach(function (tcx) {
        [-1.75, 1.75].forEach(function (hx) {
          pb(tcx + hx, beamY + 1.02, 0.14, 1.5, 0.14, 0);
          pb(tcx + hx * 0.64, beamY + 0.31, 1.26, 0.16, 0.18, 0);   // 抱梁夹臂
        });
      });
      XF.world.addCircle(pxp, pzp, 0.95, 0, 2.5, 'rail_column');
    }
    var pillarMesh = pillarsB.mesh(new THREE.MeshStandardMaterial({ color: 0x9aa4ac, roughness: 0.42, metalness: 0.65 }), true, false);
    pillarMesh.name = 'ring_pillars';
    scene.add(pillarMesh);
    // ---------- 站台（R33 第四轮：地铁站化——40m 大平台，两端留双塔洞口；轨道侧全封闭站台闸门；报时大屏）----------
    T.stations.forEach(function (sd, idx) {
      var ang = Math.atan2(sd.tangent.x, sd.tangent.z); // 沿切线
      var nx = Math.cos(ang), nz = -Math.sin(ang);
      var sa = Math.sin(ang), ca = Math.cos(ang);
      // 指向站台一侧的法线
      var POFF = 5.9;
                                    // 站台中心距轨道中心 5.9m，近轨边缘正好贴着车门
      var px = sd.x + nx * POFF, pz = sd.z + nz * POFF;
      sd.px = px; sd.pz = pz;
      // H5：1F 站厅地面出口（A 塔地面门外）：剧情 jumpTo(...,'lobby') 的落点
      sd.lobby = { x: px + 17 * sa, z: pz + 17 * ca };
      // 本地→世界（与 boot.js 站台人群同一套约定）
      sd.l2w = function (lx, lz) { return [px + lx * ca + lz * sa, pz - lx * sa + lz * ca]; };
      var plat = new THREE.Group();
      plat.position.set(px, T.PLAT_Y - 0.3, pz);
      plat.rotation.y = ang;
      var deckMat = new THREE.MeshStandardMaterial({ color: 0xeef2f5, roughness: 0.55 });
      // 平台甲板 8.4×40：中段 18.8 + 两端 3.4 + 双塔两侧窄条（双塔 z ±9.4..16.6 处留洞，塔顶与平台齐平）
      var deckMid = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.6, 18.8), deckMat);
      deckMid.receiveShadow = true; plat.add(deckMid);
      [-18.3, 18.3].forEach(function (dz2) { var de = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.6, 3.4), deckMat); de.position.z = dz2; de.receiveShadow = true; plat.add(de); });
      [-13, 13].forEach(function (tz2) { [-3.9, 3.9].forEach(function (tx2) { var st2 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 7.2), deckMat); st2.position.set(tx2, 0, tz2); plat.add(st2); }); });
      // 站台地砖线 + 近轨侧安全黄线
      var strip = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 39), new THREE.MeshBasicMaterial({ color: 0x18b4dd }));
      strip.rotation.x = -Math.PI / 2; strip.position.set(-3.0, 0.315, 0); plat.add(strip);
      var yellow = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 39), new THREE.MeshBasicMaterial({ color: 0xffc43a }));
      yellow.rotation.x = -Math.PI / 2; yellow.position.set(-4.0, 0.318, 0); plat.add(yellow);
      // 外侧玻璃安全门/栏（+x 侧为远离轨道侧）
      var railMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.35, metalness: 0.55 });
      var glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd8ee, transparent: true, opacity: 0.3, roughness: 0.12, metalness: 0.2, depthWrite: false });
      // R83h：站台外栏（x=4.05）在 z -6.5..-3.6 保持开口（对应大楼梯顶平台），但平台出口(-z 边)的
      // 两段玻璃栏板已删除碰撞 → 从楼梯顶平台能直接走进站台。此处补一条防侧漏护栏：平台左右两侧
      // （z -6.5..-3.6 的 x<4.0 区域）仍由 rail_out 覆盖（gap -6.5..-3.6 内本来就没有 rail_out）。
      [[-19.6, -6.5], [-3.6, 19.6]].forEach(function (seg) {
        var sl = seg[1] - seg[0], sm = (seg[0] + seg[1]) / 2;
        var g2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, sl), glassMat); g2.position.set(4.05, 0.95, sm); plat.add(g2);
        var r2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, sl + 0.2), railMat); r2.position.set(4.05, 1.55, sm); plat.add(r2);
        var rw = sd.l2w(4.05, sm);
        XF.world.addObb(rw[0], rw[1], 0.3, sl, -ang, T.PLAT_Y, T.PLAT_Y + 1.5, 'rail_out');
      });
      // R80：整幅雨棚（白色顶板 + 中央采光带 + 轨道侧蓝底站名檐口），从列车里也能一眼看到车站
      var roofMat = new THREE.MeshStandardMaterial({ color: 0xf3f7f9, roughness: 0.62, metalness: 0.08 });
      var roof = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.12, 39), roofMat); roof.position.set(0.15, 3.62, 0); plat.add(roof);
      var skyBand = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 38.4), new THREE.MeshStandardMaterial({ color: 0xbfe6f5, transparent: true, opacity: 0.5, roughness: 0.1, metalness: 0.1, depthWrite: false }));
      skyBand.position.set(0.15, 3.69, 0); plat.add(skyBand);
      var fasciaMat = new THREE.MeshStandardMaterial({ color: 0x0f3f57, roughness: 0.5, metalness: 0.2 });
      [-3.78, 4.08].forEach(function (fx) { var fa = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 39), fasciaMat); fa.position.set(fx, 3.9, 0); plat.add(fa); });
      var fasciaTex = M.textTexture(sd.name + '  ·  环岛空铁', { w: 768, h: 96, bg: '#0f3f57', fg: '#eaf8ff', size: 44 });
      [-12, 0, 12].forEach(function (nz) {
        var nm2 = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.5), new THREE.MeshBasicMaterial({ map: fasciaTex, side: THREE.DoubleSide, toneMapped: false }));
        nm2.rotation.y = -Math.PI / 2; nm2.position.set(-3.86, 3.9, nz); plat.add(nm2);
      });
      [1.0, 3.7].forEach(function (cx) { [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5].forEach(function (cz) { var col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.55, 8), railMat); col.position.set(cx, 1.9, cz); plat.add(col); }); });
      // 站名牌（立在外侧玻璃上方，不挡列车）
      var signTex = M.textTexture('环岛空铁 · ' + sd.name, { w: 640, h: 128, bg: '#f4fbff', fg: '#0a6f95', size: 54 });
      [-18.8, 18.8].forEach(function (sz, si) {
        var sign = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.45), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide, toneMapped: false }));
        // R80c：端头牌必须朝站台内侧，否则站台上看到的是镜像字（+z 端翻面朝 -z）
        if (sz > 0) sign.rotation.y = Math.PI;
        sign.position.set(0.4, 2.6, sz); plat.add(sign);
      });
      // 站台长椅 + 线路牌
      for (var bch = -1; bch <= 1; bch++) { var seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 2.6), new THREE.MeshStandardMaterial({ color: 0x5fb6d8 })); seat.position.set(3.0, 0.62, bch * 7.5 + 4); plat.add(seat); }
      // 考据：小方趣生活1 第2章 环岛线站台：顶棚拉索 / 立柱检修标牌 / 线路图灯箱（合批，不挡车门与楼梯）
      (function () {
        var deco = new XF.world.Builder();
        // 顶棚拉索（细斜索，柱顶 ↔ 雨棚外缘）
        [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5].forEach(function (cz) {
          [1.0, 3.7].forEach(function (cx) {
            var cab = new THREE.CylinderGeometry(0.025, 0.025, 1.6, 5);
            cab.rotateZ(0.55); cab.translate(cx + 0.5, 3.1, cz); deco.add(cab);
          });
        });
        // 立柱检修标牌（金属牌 + 顶边高光）
        [-17.5, 17.5].forEach(function (cz) {
          [1.0, 3.7].forEach(function (cx) {
            var pl = new THREE.BoxGeometry(0.14, 0.5, 0.3); pl.translate(cx, 2.0, cz); deco.add(pl);
            var hl = new THREE.BoxGeometry(0.16, 0.06, 0.32); hl.translate(cx, 2.26, cz); deco.add(hl);
          });
        });
        // 灯箱框（外侧玻璃，朝站台）
        var fb = new THREE.BoxGeometry(0.16, 1.5, 2.6); fb.translate(3.92, 2.1, -7.6); deco.add(fb);
        var dm = deco.mesh(railMat, true, false); plat.add(dm);
        var mapTex = M.textTexture('环岛线 · 环线站点图', { w: 512, h: 256, bg: '#f4fbff', fg: '#0a6f95', size: 34 });
        var fp = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.22), new THREE.MeshBasicMaterial({ map: mapTex, side: THREE.DoubleSide, toneMapped: false }));
        fp.rotation.y = Math.PI / 2; fp.position.set(3.83, 2.1, -7.6); plat.add(fp);
      })();
      // R77：站台便民细节——盲道（主线 + 长椅支线）、垃圾桶、雨棚灯带、卫生间导视
      // 用户反馈：车站/机场不能没有盲道、垃圾桶和顶上灯；这里全部补到每个站台
      (function () {
        var tcv = U.canvas(96, 96, function (c, w, h) {
          c.fillStyle = '#e0b241'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#c2922a';
          for (var yy = 0; yy < 3; yy++) for (var xx = 0; xx < 3; xx++) { c.beginPath(); c.arc(16 + xx * 32, 16 + yy * 32, 8, 0, Math.PI * 2); c.fill(); }
        });
        var tbase = U.tex(tcv, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
        function tactile(w, d, lx, lz) {
          var t = tbase.clone(); t.needsUpdate = true; t.repeat.set(w / 0.45, d / 0.45);
          var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }));
          m.rotation.x = -Math.PI / 2; m.position.set(lx, 0.324, lz); plat.add(m);
        }
        tactile(0.45, 38, 1.9, 0);                       // 主线：沿站台全长（远离轨道的安全侧）
        tactile(0.45, 36, 0.2, 0);                       // R80：中央导盲主线，站台中间不再空
        [-14, -5, 4, 13].forEach(function (dz7) { tactile(1.1, 0.45, -1.4, dz7); }); // 车门候车区支线
        [-3.5, 4, 11.5].forEach(function (bz2) { tactile(1.7, 0.45, 2.9, bz2); }); // 长椅支线
        tactile(1.2, 0.45, 2.8, -5);                    // 大楼梯出口支线
        [-7.5, 7.5].forEach(function (bz6) { tactile(1.4, 0.45, -2.2, bz6); }); // 内侧长椅支线
        // R80：轨道侧也补长椅 / 垃圾桶 / 售货机 / 端头护栏，站台不再是一整片白板
        var fur = [];
        var steelC = [0.62, 0.68, 0.72], seatC2 = [0.32, 0.52, 0.64], darkC2 = [0.16, 0.22, 0.26];
        [-7.5, 7.5].forEach(function (bz4) {
          fur.push(colorBox(0.66, 0.1, 2.4, -2.5, 0.64, bz4, seatC2));
          fur.push(colorBox(0.1, 0.62, 2.4, -2.82, 0.95, bz4, seatC2));
          [-1, 1].forEach(function (lz3) { fur.push(colorBox(0.08, 0.55, 0.5, -2.5, 0.3, bz4 + lz3 * 1.0, steelC)); });
        });
        [-12, 0, 12].forEach(function (bz5) {
          fur.push(colorBox(0.42, 0.74, 0.42, -3.25, 0.68, bz5, [0.62, 0.68, 0.72]));
          fur.push(colorBox(0.48, 0.08, 0.48, -3.25, 1.08, bz5, darkC2));
        });
        // 自动售货机（暖光面板）
        fur.push(colorBox(0.82, 1.9, 0.9, -2.9, 1.28, 15.2, [0.84, 0.88, 0.9]));
        fur.push(colorBox(0.06, 1.2, 0.56, -2.47, 1.52, 15.2, [0.98, 0.84, 0.56]));
        // 站台两端护栏
        [-19.6, 19.6].forEach(function (ez) {
          fur.push(colorBox(7.6, 0.06, 0.06, 0.2, 1.55, ez, steelC));
          fur.push(colorBox(7.6, 0.85, 0.04, 0.2, 1.08, ez, [0.72, 0.86, 0.9]));
        });
        // R80：两端站名立柱，站台尽头也不再是白板
        var pylonTex = M.textTexture(sd.name, { w: 192, h: 512, bg: '#0f3f57', fg: '#eaf8ff', size: 58 });
        [-18.6, 18.6].forEach(function (pz2) {
          fur.push(colorBox(0.92, 2.55, 0.24, 3.3, 1.56, pz2, [0.06, 0.25, 0.34]));
          var pn = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 2.1), new THREE.MeshBasicMaterial({ map: pylonTex, side: THREE.DoubleSide, toneMapped: false }));
          // R80c：站名面统一朝站台内侧（+z 端翻面，-z 端面朝 +z），避免镜像字
          if (pz2 > 0) { pn.rotation.y = Math.PI; pn.position.set(3.3, 1.6, pz2 - 0.13); }
          else { pn.position.set(3.3, 1.6, pz2 + 0.13); }
          plat.add(pn);
        });
        // R80：地面候车区标识
        if (!T._waitTex) {
          T._waitTex = M.textTexture('候车区 · 请站在黄线内', { w: 384, h: 192, bg: '#eaf5f9', fg: '#0a6f95', size: 40 });
        }
        [-14, -5, 4, 13].forEach(function (wz2) {
          var wm = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), new THREE.MeshBasicMaterial({ map: T._waitTex, toneMapped: false }));
          wm.rotation.x = -Math.PI / 2; wm.position.set(-2.1, 0.33, wz2); plat.add(wm);
        });
        var furMesh = new THREE.Mesh(U.mergeGeoms(fur), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.15 }));
        plat.add(furMesh);
        // 内侧雨棚立柱
        [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5].forEach(function (cz2) {
          var col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.55, 8), railMat);
          col2.position.set(-2.9, 1.9, cz2); plat.add(col2);
        });
        // 吊挂导视（复用站名檐口贴图）
        [-14, 0, 14].forEach(function (hz2) {
          [-1.4, 1.4].forEach(function (rx3) {
            var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), railMat);
            rod.position.set(0.2 + rx3, 3.35, hz2); plat.add(rod);
          });
          var hs = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.62), new THREE.MeshBasicMaterial({ map: fasciaTex, side: THREE.DoubleSide, toneMapped: false }));
          hs.rotation.y = Math.PI / 2; hs.position.set(0.2, 2.96, hz2); plat.add(hs);
        });
        // 垃圾桶（桶身 + 深色投口），立在立柱旁，不挡黄线和车门
        var binMat = new THREE.MeshStandardMaterial({ color: 0x9fb0ba, roughness: 0.38, metalness: 0.55 });
        var binDark = new THREE.MeshStandardMaterial({ color: 0x2b3a45, roughness: 0.55, metalness: 0.3 });
        [-14, -7, 0, 7, 14].forEach(function (bz3) {
          var body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.78, 0.44), binMat);
          body.position.set(3.55, 0.72, bz3); body.castShadow = true; plat.add(body);
          var lid = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.5), binDark);
          lid.position.set(3.55, 1.13, bz3); plat.add(lid);
          var slot = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.2), binDark);
          slot.position.set(3.55, 1.19, bz3 - 0.09); plat.add(slot);
        });
        // 雨棚灯带：三排贯通暖白灯槽 + 筒灯，整条站台都在灯下
        var lampMat = new THREE.MeshBasicMaterial({ color: 0xffeccb });
        [-2.4, 0.2, 2.8].forEach(function (lx2) {
          var trough = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 38), lampMat);
          trough.position.set(lx2, 3.5, 0); plat.add(trough);
        });
        for (var lz2 = -15; lz2 <= 15; lz2 += 5) {
          [-2.4, 0.2, 2.8].forEach(function (lx3) {
            var dl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 10), lampMat);
            dl2.position.set(lx3, 3.47, lz2); plat.add(dl2);
          });
        }
        // 卫生间导视：站台本身不设隔间，指向 1F 站厅的卫生间（1F 站厅已有实体卫生间）
        var wcTex = M.textTexture('卫生间 · 1F 站厅', { w: 512, h: 160, bg: '#0f3f57', fg: '#eaf8ff', size: 54 });
        var wcSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshBasicMaterial({ map: wcTex, toneMapped: false }));
        wcSign.rotation.y = -Math.PI / 2; wcSign.position.set(3.9, 2.55, 10.5); plat.add(wcSign);
        var wcArrow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.7), new THREE.MeshBasicMaterial({ map: M.textTexture('出口 ↓ 卫生间', { w: 512, h: 160, bg: '#0f3f57', fg: '#eaf8ff', size: 52 }), toneMapped: false }));
        wcArrow.rotation.y = -Math.PI / 2; wcArrow.position.set(3.9, 2.55, -10.5); plat.add(wcArrow);
      })();
      // ---------- 报时大屏（动态：下一班 X 秒后进站 / 列车已进站）----------
      (function () {
        var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
        var tex = new THREE.CanvasTexture(cv);
        if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        sd.etaCv = cv; sd.etaTex = tex; sd.etaTxt = '';
        var frame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.7, 5.4), railMat);
        frame.position.set(2.6, 2.9, 14.8); plat.add(frame);
        var board = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.42), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        // R80c：报时大屏原先 rotation.y=π，屏面横切整个站台、背面还是一片黑板；改为朝站台内侧（-x）与边框同向
        board.rotation.y = -Math.PI / 2; board.position.set(2.48, 2.9, 14.8); plat.add(board);
      })();
      // ---------- 站台闸门（全封闭玻璃护栏 + 三处列车门对位滑门，车停稳才开）----------
      (function () {
        var gFix = [], gSlide = [];
        var GATE_Z = [-1.4, -9.8, -18.2], GW = 1.15;   // 与车厢门对位（车门 car 局部 z=±1.4；乘降用 -1.4）
        // 固定护栏段：从 -20 到 +20，扣除三个门口
        var segs = [], zc = -20;
        GATE_Z.concat([20.1]).forEach(function (gz2) {
          var a = zc, b = gz2 - GW; if (b - a > 0.4) segs.push([a, b]);
          zc = gz2 + GW;
        });
        segs.forEach(function (sg2) {
          var len = sg2[1] - sg2[0], mid = (sg2[0] + sg2[1]) / 2;
          var panel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.45, len), glassMat); panel.position.set(-4.15, 0.98, mid); plat.add(panel);
          var cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, len), railMat); cap2.position.set(-4.15, 1.75, mid); plat.add(cap2);
        });
        // 滑门（每处两扇，向两侧滑开）——存到 sd 上由 T.update 驱动
        var leafMat = new THREE.MeshStandardMaterial({ color: 0xbfe8f5, transparent: true, opacity: 0.5, roughness: 0.15, metalness: 0.2, depthWrite: false });
        sd.psdLeaves = [];
        GATE_Z.forEach(function (gz2) {
          [-1, 1].forEach(function (s2) {
            var leaf = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.45, GW), leafMat);
            leaf.position.set(-4.15, 0.98, gz2 + s2 * GW / 2);
            leaf.userData.baseZ = gz2 + s2 * GW / 2; leaf.userData.dir = s2;
            plat.add(leaf); sd.psdLeaves.push(leaf);
          });
        });
        sd.psdOpen = false;
        // PSD 拆分：固定护栏段永久碰撞（不随开门放行），只有 3 处列车门对位门口在停靠时放行
        sd.psdDoors = []; sd.psdCols = [];
        var fixedSegs = [], zc2 = -20;
        GATE_Z.slice().sort(function (a, b) { return a - b; }).concat([20.1]).forEach(function (gz2) { var a = zc2, b = gz2 - GW; if (b - a > 0.4) fixedSegs.push([a, b]); zc2 = gz2 + GW; });
        fixedSegs.forEach(function (sg2) {
          var len2 = sg2[1] - sg2[0], mid2 = (sg2[0] + sg2[1]) / 2, w2 = sd.l2w(-4.15, mid2);
          var cf = { type: 'obb', x: w2[0], z: w2[1], w: 0.6, d: len2, rot: -ang, minY: 12.3, maxY: 13.9, tag: 'psd', minX: w2[0] - len2 / 2 - 1, maxX: w2[0] + len2 / 2 + 1, minZ: w2[1] - len2 / 2 - 1, maxZ: w2[1] + len2 / 2 + 1 };
          XF.world.colliders.push(cf); sd.psdCols.push(cf);
        });
        GATE_Z.forEach(function (gz2) {
          var wd2 = sd.l2w(-4.15, gz2);
          var cd = { type: 'obb', x: wd2[0], z: wd2[1], w: 0.6, d: GW * 2, rot: -ang, minY: 12.3, maxY: 13.9, tag: 'psd_door', minX: wd2[0] - GW - 1, maxX: wd2[0] + GW + 1, minZ: wd2[1] - GW - 1, maxZ: wd2[1] + GW + 1 };
          XF.world.colliders.push(cd); sd.psdCols.push(cd); sd.psdDoors.push(cd);
        });
      })();
      scene.add(plat);
      sd.platGroup = plat;
      sd.platY = T.PLAT_Y;
      // 站台碰撞（分段登记：甲板中段 + 两端 + 塔侧窄条；塔内 B 塔二层楼板/井道口单独处理，不再铺一层隐形大板）
      sd.platColliderIndex = XF.world.colliders.length;
      var platCols = [[0, 0, 8.4, 18.8], [0, 18.3, 8.4, 3.4], [0, -18.3, 8.4, 3.4],
        [-3.9, 13, 0.6, 7.2], [3.9, 13, 0.6, 7.2], [-3.9, -13, 0.6, 7.2], [3.9, -13, 0.6, 7.2]];
      platCols.forEach(function (pc) {
        var pw = sd.l2w(pc[0], pc[1]);
        XF.world.addObb(pw[0], pw[1], pc[2], pc[3], -ang, T.PLAT_Y - 0.6, T.PLAT_Y, 'platform');
      });
      // 平台下方：双塔即支撑，中段补两根 V 形柱 + 横梁（底下通透）
      var below = new THREE.Group(); below.position.set(px, 0, pz); below.rotation.y = ang;
      [-5.6, 5.6].forEach(function (cz) {
        [2.6, 3.4].forEach(function (cx) {
          var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, T.PLAT_Y - 0.6, 10), new THREE.MeshStandardMaterial({ color: 0xc9d5dd, roughness: 0.5, metalness: 0.4 }));
          leg.position.set(cx, (T.PLAT_Y - 0.6) / 2, cz); leg.castShadow = true; below.add(leg);
        });
        var cross = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.42, 0.5), new THREE.MeshStandardMaterial({ color: 0xbccad4, roughness: 0.5, metalness: 0.4 }));
        cross.position.set(0, T.PLAT_Y - 0.85, cz); below.add(cross);
      });
      scene.add(below);
      buildTowers(sd, idx, ang, px, pz, scene);
      decorateRailStation(sd, idx, ang, px, pz, scene);   // R87：站务员 / 自动售货机 / 站色识别 / 线路图灯箱 / 加座
      // 交互：一层闸机刷卡 + 站台站次表（问询/购票/电梯在 buildTowers 里注册）
      if (XF.game && XF.game.registerInteractable) {
        var nx2 = T.stations[(idx + 1) % T.stations.length], pv2 = T.stations[(idx - 1 + T.stations.length) % T.stations.length];
        // 一层站厅闸机：真的要刷卡，闸翼才抬起来
        XF.game.registerInteractable({
          id: 'railgate_' + idx, x: sd.gateGate.x, z: sd.gateGate.z, y: 6.2, r: 3.4, label: '刷卡进站 · ' + sd.name,
          action: function () {
            var H = XF.ui.hud;
            if (sd.gateOpen) { if (H) H.toast('闸机已经开了，进去后左转上大楼梯，或直走去 B 塔电梯到 2F 站台'); return; }
            if (!XF.game.hasItem('trafficcard')) { if (H) H.toast('终端里没有交通卡——去购票中心买一张'); return; }
            T.openGate(sd);
            if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
            if (H) H.toast('滴——绿灯，闸翼抬起，请进站');
          }
        });
        XF.game.registerInteractable({
          id: 'skystation_' + idx, x: px, z: pz, y: T.PLAT_Y, r: 8.0, label: '站台服务 · 站次表',
          action: function () {
            if (!XF.ui.hud.stationPanel) return;
            var etaRaw = T.etaAt ? T.etaAt(sd) : -1;
            var etaDocked = T.trainDockedAt(sd);
            var etaNow = etaRaw > 0 ? Math.max(1, Math.ceil(etaRaw)) : etaRaw;
            XF.ui.hud.stationPanel({
              title: sd.name + ' · 站台服务',
              sub: '环岛线为双线双向运行：本站台停靠上行方向列车，到站停稳约 30 秒，闸门与车门同步开启；对向列车走外侧下行线。',
              rows: [
                { label: '下一班进站', desc: '环岛线上行 · 下一站 ' + (nx2 ? nx2.name : ''), value: etaDocked ? '已进站' : (etaNow > 0 ? '约 ' + etaNow + ' 秒' : '—'), active: true },
                { label: '反方向 ← ' + (pv2 ? pv2.name : ''), desc: '下行线在外侧独立轨道通过，本站台不上下客', value: '不停靠' },
                { label: '服务中心', desc: '问询 / 失物招领 / 无障碍引导', value: '1F 站厅', onClick: function () { XF.ui.hud.closeStationPanel(); XF.ui.hud.toast('服务中心在 1F 站厅，售票机和闸机都在那边'); } }
              ]
            });
          }
        });
      }
    });
    // ---------- 列车（3 节，倒挂）----------
    T.buildTrain(scene);
    // ---------- 方岛之眼 ----------
    T.buildEye(scene);
    // ---------- 真空管道 ----------
    T.buildVacuum(scene);
    // ---------- 云上中转站（开场）----------
    T.buildSkySet(scene);
    // ---------- 信风号车厢内景（开场过场专用，藏在云海另一侧）----------
    T.buildCarriage(scene);
  };
  T.buildTrain = function (scene) {
    // R33：车队化——3 列车环行（站距 L/3），等待时间从最长一整圈降到约 1/3；
    // 列车结构与乘坐适配（METRO_ROUTE）不变，上车时按停靠列车动态挂 cabin
    function makeCars() {
      var cars = [];
      var paint = [0.91, 0.94, 0.96];
      var ringGlassM = new THREE.MeshStandardMaterial({ color: 0xaed6ec, transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.18, depthWrite: false, side: THREE.DoubleSide });
      ringGlassM.name = 'ring_train_glass_mat';
      for (var c = 0; c < 3; c++) {
      // R111：空铁车厢按现实地铁重做——侧墙留真窗洞 + 真透明玻璃、双扇玻璃车门、精细客室（吊环/扶手/座椅/报站屏/司机室）
      var grp = new THREE.Group();
      var geoms = [], glassGeoms = [];
      var W2 = 1.55, WIN_B = -0.05, WIN_T = 0.95, DZ = -1.4, DW = 0.66;
      // 底架
      geoms.push(colorBox(3.1, 0.13, 7.4, 0, -1.31, 0, [0.52, 0.56, 0.6]));
      // 两侧：下墙板（窗台以下）+ 上墙板（窗顶以上）+ 竖梃，中间整条是真窗洞
      [-1, 1].forEach(function (sx) {
        geoms.push(colorBox(0.1, WIN_B - (-1.375), 7.4, sx * (W2 - 0.05), (WIN_B - 1.375) / 2, 0, paint));
        geoms.push(colorBox(0.1, 1.375 - WIN_T, 7.4, sx * (W2 - 0.05), (WIN_T + 1.375) / 2, 0, paint));
        [-3.63, -2.9, -2.14, -0.66, 0.08, 0.8, 1.52, 2.24, 2.96, 3.63].forEach(function (pz) {
          var pw = (Math.abs(pz + 2.14) < 0.01 || Math.abs(pz + 0.66) < 0.01) ? 0.16 : 0.12;
          geoms.push(colorBox(0.12, WIN_T - WIN_B, pw, sx * (W2 - 0.06), (WIN_B + WIN_T) / 2, pz, paint));
        });
        // 门楣
        geoms.push(colorBox(0.12, 0.12, DW * 2 + 0.24, sx * (W2 - 0.06), WIN_T + 0.02, DZ, [0.82, 0.86, 0.9]));
        // 腰线（只贴两侧外墙，避开门口；不能横贯车体，否则会穿进客室形成蓝色横板）
        geoms.push(colorBox(0.05, 0.22, 1.55, sx * (W2 + 0.005), -0.45, -2.925, [0.18, 0.52, 0.72]));
        geoms.push(colorBox(0.05, 0.22, 4.4, sx * (W2 + 0.005), -0.45, 1.5, [0.18, 0.52, 0.72]));
        // 真玻璃窗带（门前后两整段）
        glassGeoms.push(colorBox(0.03, WIN_T - WIN_B, 1.42, sx * (W2 - 0.055), (WIN_B + WIN_T) / 2, -2.9, [1, 1, 1]));
        glassGeoms.push(colorBox(0.03, WIN_T - WIN_B, 4.3, sx * (W2 - 0.055), (WIN_B + WIN_T) / 2, 1.5, [1, 1, 1]));
        // 双扇推拉车门：下半门板 / 门梃 / 上沿 / 蓝带 / 透明门玻璃 / 门把手
        [-1, 1].forEach(function (ds) {
          var lz = DZ + ds * (DW / 2 + 0.005);
          geoms.push(colorBox(0.07, 0.62, DW - 0.06, sx * (W2 - 0.02), -0.9, lz, [0.86, 0.9, 0.93]));
          geoms.push(colorBox(0.07, 0.2, DW - 0.06, sx * (W2 - 0.02), 0.86, lz, [0.86, 0.9, 0.93]));
          geoms.push(colorBox(0.07, 0.92, 0.09, sx * (W2 - 0.02), 0.37, lz - DW / 2 + 0.07, [0.78, 0.83, 0.88]));
          geoms.push(colorBox(0.07, 0.92, 0.09, sx * (W2 - 0.02), 0.37, lz + DW / 2 - 0.07, [0.78, 0.83, 0.88]));
          geoms.push(colorBox(0.075, 0.2, DW - 0.06, sx * (W2 - 0.02), -0.45, lz, [0.18, 0.52, 0.72]));
          glassGeoms.push(colorBox(0.025, 0.86, DW - 0.24, sx * (W2 - 0.015), 0.4, lz, [1, 1, 1]));
          geoms.push(colorBox(0.05, 0.26, 0.05, sx * (W2 + 0.01), -0.02, lz - ds * 0.26, [0.4, 0.46, 0.52]));
        });
      });
      // 车顶板
      geoms.push(colorBox(3.1, 0.1, 7.4, 0, 1.325, 0, paint));
      // 车头 / 车尾：空心流线端（顶盖+底兜+侧板+前脸上下板+立柱），中间是真挡风玻璃，可看穿到车头外
      [-1, 1].forEach(function (ez) {
        geoms.push(colorBox(2.7, 0.34, 0.8, 0, 0.9, ez * 4.0, paint));
        geoms.push(colorBox(2.7, 0.62, 0.8, 0, -1.06, ez * 4.0, paint));
        geoms.push(colorBox(0.22, 1.32, 0.8, 1.24, 0.22, ez * 4.0, paint));
        geoms.push(colorBox(0.22, 1.32, 0.8, -1.24, 0.22, ez * 4.0, paint));
        geoms.push(colorBox(2.7, 0.6, 0.12, 0, -0.68, ez * 4.36, paint));
        geoms.push(colorBox(2.7, 0.34, 0.12, 0, 0.9, ez * 4.36, paint));
        geoms.push(colorBox(0.3, 0.98, 0.12, 1.2, 0.45, ez * 4.36, paint));
        geoms.push(colorBox(0.3, 0.98, 0.12, -1.2, 0.45, ez * 4.36, paint));
        glassGeoms.push(colorBox(2.1, 0.94, 0.03, 0, 0.45, ez * 4.385, [1, 1, 1]));
        // 车灯：车头白、车尾红
        geoms.push(colorBox(0.5, 0.18, 0.1, 0.8, -0.7, ez * 4.43, ez > 0 ? [1, 0.95, 0.8] : [0.95, 0.18, 0.14]));
        geoms.push(colorBox(0.5, 0.18, 0.1, -0.8, -0.7, ez * 4.43, ez > 0 ? [1, 0.95, 0.8] : [0.95, 0.18, 0.14]));
      });
      // 底部设备箱 / 车顶连接座 / 钩爪（向上卡进梁底）
      geoms.push(colorBox(2.4, 0.35, 6.2, 0, -1.5, 0, dark));
      geoms.push(colorBox(1.4, 0.5, 1.6, 0, 1.58, 0, [0.3, 0.36, 0.42]));
      geoms.push(colorBox(0.7, 1.9, 0.9, 0, 2.7, 0, [0.42, 0.48, 0.55]));
      geoms.push(colorBox(1.15, 0.5, 1.15, 0, 3.65, 0, [0.55, 0.62, 0.7]));
      geoms.push(colorBox(0.2, 0.5, 0.28, 0, 3.98, 0, cyan));
      var shell = new THREE.Mesh(U.mergeGeoms(geoms), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.5 }));
      shell.castShadow = true;
      shell.name = 'ring_train_shell' + c;
      grp.add(shell);
      // ---------- 内饰（52 章考据「银色大鲸鱼」流线公共空铁：浅色客室 + 蓝色座椅 + 暖白灯带）----------
      var ig = [];
      var floorC = [0.80, 0.84, 0.88], floorD = [0.6, 0.66, 0.72], seatC = [0.16, 0.42, 0.62], seatHi = [0.24, 0.54, 0.74], seatDk = [0.1, 0.28, 0.44];
      var darkC = [0.22, 0.27, 0.32], lampC = [1.0, 0.97, 0.88], grabC = [0.78, 0.83, 0.88], wallC = [0.86, 0.89, 0.92], steelC = [0.58, 0.64, 0.7], yelC = [0.95, 0.78, 0.18], trimC = [0.7, 0.75, 0.8];
      // 地板 + 中央过道胶垫 + 门口警示带
      ig.push(colorBox(2.9, 0.05, 6.95, 0, -1.215, 0, floorC));
      ig.push(colorBox(0.92, 0.012, 6.7, 0, -1.186, 0, floorD));
      [-1, 1].forEach(function (sx) {
        ig.push(colorBox(0.5, 0.014, 1.32, sx * 1.18, -1.186, DZ, [0.72, 0.76, 0.8]));
        ig.push(colorBox(0.08, 0.016, 1.32, sx * 0.94, -1.185, DZ, yelC));
      });
      // 侧墙内衬：下墙裙（避开门洞）+ 窗台线 + 窗上檐 + 窗间柱饰条（中间留出真窗）
      [-1, 1].forEach(function (sx) {
        ig.push(colorBox(0.06, 1.14, 1.5, sx * 1.45, -0.62, -2.85, wallC));
        ig.push(colorBox(0.06, 1.14, 4.3, sx * 1.45, -0.62, 1.45, wallC));
        ig.push(colorBox(0.1, 0.05, 1.5, sx * 1.43, -0.03, -2.85, trimC));
        ig.push(colorBox(0.1, 0.05, 4.3, sx * 1.43, -0.03, 1.45, trimC));
        ig.push(colorBox(0.06, 0.27, 6.95, sx * 1.45, 1.085, 0, wallC));
        [-3.6, -2.9, -2.14, -0.66, 0.08, 0.8, 1.52, 2.24, 2.96, 3.6].forEach(function (pz) {
          ig.push(colorBox(0.07, 1.0, 0.14, sx * 1.44, 0.45, pz, trimC));
        });
        // 门套 + 门楣 + 门上方 LED 报站屏
        ig.push(colorBox(0.07, 2.16, 0.09, sx * 1.44, -0.11, DZ - DW - 0.04, steelC));
        ig.push(colorBox(0.07, 2.16, 0.09, sx * 1.44, -0.11, DZ + DW + 0.04, steelC));
        ig.push(colorBox(0.07, 0.1, 1.5, sx * 1.44, 1.0, DZ, steelC));
        ig.push(colorBox(0.03, 0.2, 1.12, sx * 1.42, 1.085, DZ, [0.05, 0.09, 0.12]));
        ig.push(colorBox(0.02, 0.11, 0.95, sx * 1.405, 1.085, DZ, [0.55, 0.85, 1.0]));
      });
      // 顶棚 + 中央空调风口格栅 + 两侧暖白灯带
      ig.push(colorBox(2.86, 0.05, 6.95, 0, 1.195, 0, [0.88, 0.9, 0.92]));
      ig.push(colorBox(0.42, 0.03, 5.6, 0, 1.168, 0, [0.52, 0.57, 0.62]));
      for (var vs = 0; vs < 11; vs++) ig.push(colorBox(0.34, 0.02, 0.05, 0, 1.154, -2.6 + vs * 0.52, [0.3, 0.35, 0.4]));
      ig.push(colorBox(0.5, 0.03, 5.8, 0.92, 1.16, 0, lampC));
      ig.push(colorBox(0.5, 0.03, 5.8, -0.92, 1.16, 0, lampC));
      // 顶部通长扶手 + 吊杆 + 吊环
      [-1, 1].forEach(function (sx) {
        ig.push(colorBox(0.045, 0.045, 6.2, sx * 0.92, 0.99, 0, grabC));
        [-2.8, -1.4, 0, 1.4, 2.8].forEach(function (sz) { ig.push(colorBox(0.035, 0.18, 0.035, sx * 0.92, 1.09, sz, grabC)); });
        for (var sz2 = -2.6; sz2 <= 2.61; sz2 += 0.65) {
          ig.push(colorBox(0.035, 0.14, 0.035, sx * 0.92, 0.9, sz2, [0.3, 0.34, 0.38]));
          ig.push(colorBox(0.02, 0.13, 0.02, sx * 0.92 - 0.055, 0.77, sz2, [0.9, 0.92, 0.94]));
          ig.push(colorBox(0.02, 0.13, 0.02, sx * 0.92 + 0.055, 0.77, sz2, [0.9, 0.92, 0.94]));
          ig.push(colorBox(0.13, 0.02, 0.02, sx * 0.92, 0.835, sz2, [0.9, 0.92, 0.94]));
          ig.push(colorBox(0.13, 0.02, 0.02, sx * 0.92, 0.705, sz2, [0.9, 0.92, 0.94]));
        }
        // 门两侧立杆（带黄色防滑握套）
        [DZ - DW - 0.1, DZ + DW + 0.1].forEach(function (pz) {
          ig.push(colorBox(0.055, 2.36, 0.055, sx * 0.86, 0, pz, steelC));
          ig.push(colorBox(0.062, 0.3, 0.062, sx * 0.86, 0.25, pz, yelC));
        });
      });
      // 座椅 2+2 共 8 座（避开门洞：z = -3.05 / -0.35 / 0.75 / 1.85）
      [-3.05, -0.35, 0.75, 1.85].forEach(function (rz) {
        [-1, 1].forEach(function (sx) {
          ig.push(colorBox(0.1, 0.34, 0.5, sx * 1.02, -1.02, rz, darkC));           // 座腿
          ig.push(colorBox(0.54, 0.08, 0.56, sx * 1.02, -0.86, rz, seatDk));         // 座盆
          ig.push(colorBox(0.52, 0.1, 0.54, sx * 1.02, -0.79, rz, seatC));           // 坐垫
          ig.push(colorBox(0.48, 0.03, 0.46, sx * 1.02, -0.725, rz, seatHi));        // 坐垫亮面
          ig.push(colorBox(0.54, 0.62, 0.08, sx * 1.02, -0.56, rz - 0.3, seatDk));   // 靠背壳
          ig.push(colorBox(0.46, 0.5, 0.06, sx * 1.02, -0.54, rz - 0.255, seatC));   // 靠背垫
          ig.push(colorBox(0.34, 0.16, 0.08, sx * 1.02, -0.2, rz - 0.27, seatHi));   // 头枕
          ig.push(colorBox(0.08, 0.06, 0.42, sx * 0.74, -0.64, rz - 0.02, darkC));   // 过道侧扶手
          ig.push(colorBox(0.04, 0.3, 0.04, sx * 0.74, -0.8, rz - 0.2, darkC));      // 扶手支撑
          ig.push(colorBox(0.04, 0.2, 0.04, sx * 0.8, -0.24, rz - 0.31, grabC));     // 靠背顶把手
          ig.push(colorBox(0.4, 0.06, 0.05, sx * 1.02, -1.12, rz + 0.2, [0.35, 0.4, 0.45])); // 椅下暖风口
        });
      });
      // 司机室（车头 +z 端）：隔墙 + 玻璃门 + 仪表台 + 驾驶座 + 前挡风（真玻璃，可看穿车头）
      ig.push(colorBox(1.0, 2.38, 0.08, -0.93, 0, 2.55, wallC));
      ig.push(colorBox(1.0, 2.38, 0.08, 0.93, 0, 2.55, wallC));
      ig.push(colorBox(0.86, 0.62, 0.08, 0, 0.88, 2.55, wallC));
      ig.push(colorBox(0.86, 0.9, 0.08, 0, -0.73, 2.55, wallC));
      ig.push(colorBox(0.06, 2.3, 0.06, -0.42, 0, 2.56, steelC));
      ig.push(colorBox(0.06, 2.3, 0.06, 0.42, 0, 2.56, steelC));
      ig.push(colorBox(0.05, 0.24, 0.05, -0.34, -0.02, 2.6, darkC));
      glassGeoms.push(colorBox(0.8, 0.86, 0.025, 0, 0.15, 2.55, [1, 1, 1]));
      ig.push(colorBox(2.8, 0.05, 1.1, 0, -1.19, 3.1, floorD));
      ig.push(colorBox(2.2, 0.16, 0.5, 0, -0.62, 3.95, darkC));
      ig.push(colorBox(0.55, 0.24, 0.05, 0.35, -0.46, 3.72, [0.25, 0.8, 0.92]));
      ig.push(colorBox(0.3, 0.3, 0.3, -0.35, -0.82, 2.95, darkC));
      ig.push(colorBox(0.56, 0.1, 0.54, -0.35, -0.78, 2.95, seatC));
      ig.push(colorBox(0.56, 0.66, 0.1, -0.35, -0.45, 2.66, seatC));
      var inner = new THREE.Mesh(U.mergeGeoms(ig), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.12 }));
      inner.name = 'ring_train_inner' + c;
      grp.add(inner);
      var gmesh = new THREE.Mesh(U.mergeGeoms(glassGeoms), ringGlassM);
      gmesh.name = 'ring_train_glass' + c;
      gmesh.renderOrder = 2;
      grp.add(gmesh);
      grp.name = 'ring_train_car' + c;
      scene.add(grp);
      cars.push(grp);
    }
      return cars;
    }
    // 3 列车队：站距 L/3 环行；next = 前方最近车站
    T.fleet = [];
    var L0 = T.length;
    for (var k = 0; k < 3; k++) {
      var s0 = T.stations[0].s - 12 - k * L0 / 3;
      var sM = ((s0 % L0) + L0) % L0, next = 0;
      for (var q3 = 0; q3 < T.stations.length; q3++) { var dd3 = T.stations[q3].s - sM; if (dd3 >= 0.8) { next = q3; break; } }
      T.fleet.push({ cars: makeCars(), st: { s: s0, speed: 0, dwell: 0, next: next, doorsOpen: 0 } });
    }
    // 下行线对向列车（独立曲线、不停站，双向同时运行互不穿模）
    T.fleetB = [];
    for (var kb = 0; kb < 2; kb++) {
      T.fleetB.push({ cars: makeCars(), st: { s: kb * T.lengthB / 2, speed: 16, dwell: 0, next: 0, doorsOpen: 0 } });
    }
    T.cars = T.fleet[0].cars;
    T.trainState = T.fleet[0].st;
    T.ridingTrain = null;
    // R32：空铁乘坐路线适配对象——玩家上车后由 XF.transport.rideUpdate 贴进首节车厢
    // 高度基准：车厢 Group 原点=车身中心，客室地板顶面局部 y≈-1.19
    // cabin 在 T.board 时按停靠列车动态挂接（对象身份保持不变，boot.js 的 route===METRO_ROUTE 判断不受影响）
    T.METRO_ROUTE = {
      id: 'fang_metro', name: '环岛线', kind: 'train', floorY: -1.17, doorLz: -1.4,
      cabin: T.cars[0],       seats: [
        { x: -1.02, z: -3.05, y: -1.30, yaw: 0 }, { x: 1.02, z: -3.05, y: -1.30, yaw: 0 },
        { x: -1.02, z: -0.35, y: -1.30, yaw: 0 }, { x: 1.02, z: -0.35, y: -1.30, yaw: 0 },
        { x: -1.02, z: 0.75, y: -1.30, yaw: 0 }, { x: 1.02, z: 0.75, y: -1.30, yaw: 0 },
        { x: -1.02, z: 1.85, y: -1.30, yaw: 0 }, { x: 1.02, z: 1.85, y: -1.30, yaw: 0 }
      ],
      bw: 1.15, bl: 3.1
    };
  };
  T.updateTrain = function (dt) {
    if (!T.fleet || !T.fleet.length) return;
    var L = T.length, CAR_GAP = 8.4;
    T.fleet.forEach(function (tr) {
      var st = tr.st;
      var ns = T.stations[st.next % T.stations.length];
      if (st.dwell > 0) {
        st.dwell -= dt; st.speed = U.damp(st.speed, 0, 6, dt);
        st.doorsOpen = Math.min(1, st.doorsOpen + dt * 2.5);
        if (st.dwell <= 0) {
          st.next = (st.next + 1) % T.stations.length;
          if (T.riding && T.ridingTrain === tr && T.ride.doneCb && T.ride.alightNow) { T.alightNow(); }
        }
      } else {
        st.doorsOpen = 0;
        // 距下一站距离
        var sMod = ((st.s % L) + L) % L;
        var distNext = ns.s - sMod; if (distNext < -1) distNext += L;
        var targetV = 21;
        if (distNext < 40) targetV = Math.max(2.5, distNext * 0.6);
        st.speed = U.damp(st.speed, targetV, distNext < 30 ? 2.2 : 0.9, dt);
        st.s += st.speed * dt;
        if (distNext < 0.8 && st.speed < 4) {
          st.s = sMod + distNext; st.dwell = 30; st.speed = 0;   // R33：停靠 30 秒（用户定稿）
          if (XF.audio && XF.audio.ready && XF.player) {
            var pd = XF.player ? Math.hypot(XF.player.x - ns.px, XF.player.z - ns.pz) : 1e9;
            if (pd < 60) XF.audio.sfx('chime');
          }
        }
      }
      // 摆放三节车厢
      for (var c = 0; c < tr.cars.length; c++) {
        var s = st.s - c * CAR_GAP;
        var u = ((s / L) % 1 + 1) % 1;
        var p = T.curve.getPointAt(u);
        var tan = T.curve.getTangentAt(u);
        var m = tr.cars[c];
        m.position.set(p.x, T.BEAM_Y - 3.0, p.z);
        m.rotation.y = Math.atan2(tan.x, tan.z);
      }
    });
    // 下行线：逆时针沿 curveB 行驶（参数递减，车头朝 -切线，尾车排在 s 递增方向）
    if (T.fleetB && T.curveB) {
      var LB = T.lengthB;
      T.fleetB.forEach(function (tr) {
        var st = tr.st;
        st.speed = 16; st.s -= st.speed * dt;
        for (var c = 0; c < tr.cars.length; c++) {
          var s = st.s + c * CAR_GAP;
          var u = ((s / LB) % 1 + 1) % 1;
          var p = T.curveB.getPointAt(u);
          var tan = T.curveB.getTangentAt(u);
          var m = tr.cars[c];
          m.position.set(p.x, T.BEAM_Y - 3.0, p.z);
          m.rotation.y = Math.atan2(-tan.x, -tan.z);
        }
      });
    }
  };
  T.stationAt = function (s) {
    var L = T.length; s = ((s % L) + L) % L;
    for (var i = 0; i < T.stations.length; i++) {
      var a = T.stations[i].s;
      var d = Math.abs(s - a); d = Math.min(d, L - d);
      if (d < 2) return T.stations[i];
    }
    return null;
  };
  // 玩家在站台上按 E 上下车（R33：任一列车停靠即可上，上的是那列车）
  T.dockedTrainAt = function (station) {
    if (!station) return null;
    var L = T.length;
    for (var i = 0; i < T.fleet.length; i++) {
      var tr = T.fleet[i];
      if (tr.st.dwell <= 0) continue;
      var dockS = T.stations[tr.st.next % T.stations.length].s;
      var d = Math.abs(((tr.st.s % L) + L) % L - dockS);
      if (d < 3 && Math.abs(station.s - dockS) < 2) return tr;
    }
    return null;
  };
  T.trainDockedAt = function (station) { return !!T.dockedTrainAt(station); };
  // R33：报时——任一列车到本站的预计秒数（0 = 已进站）
  T.etaAt = function (station) {
    if (!station || !T.fleet) return -1;
    if (T.dockedTrainAt(station)) return 0;   // R33b：已进站就是 0，别算下一班
    var L = T.length, best = 1e9;
    T.fleet.forEach(function (tr) {
      var st = tr.st;
      var sMod = ((st.s % L) + L) % L;
      var d = station.s - sMod; if (d < 0.5) d += L;
      if (st.dwell > 0 && d < 3) { best = 0; return; }
      var t = d / 20.0 + (st.dwell > 0 ? st.dwell : 0);
      for (var i = 0; i < T.stations.length; i++) {
        var dd = T.stations[i].s - sMod; if (dd < 0.5) dd += L;
        if (dd > 0.8 && dd < d - 0.5) t += 30.5;   // 中途站停靠
      }
      best = Math.min(best, t);
    });
    return best;
  };
  // R32：真实乘坐——上车后玩家留在首节车厢里（WASD 走动、靠近座位按 E 坐），
  // 不再是隐藏玩家的车头第一视角；到站停稳后走到车门按 E 下车
  T.board = function (station) {
    var P = XF.player; if (!P || P.riding) return false;
    var r = T.METRO_ROUTE;
    if (!r || !T.fleet || !T.fleet.length) return false;
    var tr = T.dockedTrainAt(station) || T.fleet[0];
    r.cabin = tr.cars[0];           // R33：动态挂接停靠列车首节车厢（对象身份不变）
    T.ridingTrain = tr;
    T.riding = true;
    T.ride.boardStation = station ? station.idx : 0;
    T.ride.view = 0;
    T.ride.doneCb = null; T.ride.alightNow = false;
    var Ir = XF.world && XF.world.interiors;
    if (Ir && Ir.current) Ir.exitTo(P.x, P.z, P.y + 0.05, P.yaw);
    P.riding = { route: r, lx: 0, lz: 2.55, ly: -1.17, seated: null };
    P.vx = P.vz = P.vy = 0; P.onGround = true; P.hidden = false;
    P.inputLocked = false; P.cameraLocked = false;
    P.firstPerson = true;   // R32：车厢狭长，第三人称相机会穿出车身——车厢内用第一人称
    P.eyeBoost = 0.38;      // 第一人称眼高加成（车厢里 1.02 的方块小人视线会被座椅挡死）
    // 面向车头（座椅朝向一致，看得到整节客室纵深）
    if (r.cabin) P.yaw = r.cabin.rotation.y;
    P.camSnap = true;
    if (P.actor) P.actor.group.visible = false;
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
    if (XF.ui && XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast('🚝 已上「环岛线」· WASD 在车厢里走动，靠近座位按 E 坐；到站停稳后走到车门按 E 下车（停靠约 30 秒）');
    if (XF.game && XF.game.rideNotify) XF.game.rideNotify('已上空铁 · 环岛线', '车厢内可自由走动挑座，到站停稳后走到车门按 E 下车', { app: 'taxi', icon: '🚝' });
    return true;
  };
  T.alight = function () {
    var wasRiding = T.riding;
    T.riding = false; T.ridingTrain = null;
    var P = XF.player;
    if (P && P.riding) {
      P.riding = null;
      if (wasRiding) {
        // 被对话/进室内打断：安全放到最近的站台（不然会悬在 14m 空中）
        var best = null, bd = 1e9;
        for (var i = 0; i < T.stations.length; i++) {
          var sd = T.stations[i];
          var d = (sd.px !== undefined ? Math.hypot(sd.px - P.x, sd.pz - P.z) : Math.hypot(sd.x - P.x, sd.z - P.z));
          if (d < bd) { bd = d; best = sd; }
        }
        if (best) {
          var bx = best.px !== undefined ? best.px : best.x, bz = best.pz !== undefined ? best.pz : best.z;
          P.teleport(bx, T.PLAT_Y + 0.06, bz, best.angle !== undefined ? best.angle + Math.PI : 0, true);
        }
      }
      P.hidden = false; P.camSnap = true;
    }
    if (P) { P.firstPerson = false; P.eyeBoost = 0; }
  };
  // ---------- 方岛之眼（R91 原创重设计：海翎 / 风梭）----------
  // 设计依据（方岛常年台风+海啸）：
  //   ① 流线梭形塔身：下宽上收、中段微鼓的纺锤曲线，迎风面圆顺、背部脱离点靠后，降低风压与横风涡激；
  //   ② 三片螺旋鳍翼（风翎）：沿塔身盘旋上升并在塔冠外张成尾翼，兼作扰流板打散卡门涡街、削弱涡激振动，
  //      同时是遮阳翼+夜景螺旋灯带（灯带越夜越亮）；
  //   ③ 椭圆"眼"形观景舱收在 252m 塔顶附近，双唇金属压顶抗强风掀翻；
  //   ④ 防洪防浪基座：底部 2.4m 架空导流缝（海啸浪可穿过卸压，减少正面冲击）+ 外圈 1.3m 消浪弧堤
  //      分段留导流口（北/东/西侧，南侧正门留大开口不挡人流动线）+ 环形排水槽灯带；
  //   ⑤ 塔冠风切桅杆+三翼尾舵，取代旧式尖针。
  T.buildEye = function (scene) {
    var EX = 150, EZ = 255;
    var g = new THREE.Group(); g.name = 'fangdaoEye'; g.position.set(EX, 0, EZ);
    function std(c, r, m) { return new THREE.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.35 : r, metalness: m || 0 }); }
    var matGlass = std(0x6ea6c6, 0.15, 0.64);
    var matGlassDark = std(0x2e5873, 0.12, 0.58);
    var matSilver = std(0xdce7ed, 0.24, 0.84);
    var matFin = std(0xf4efe4, 0.16, 0.5); matFin.side = THREE.DoubleSide;
    var matConcrete = std(0xb7c1c6, 0.86, 0.03); matConcrete.side = THREE.DoubleSide;
    var matWarm = new THREE.MeshBasicMaterial({ color: 0xffe7b4 });
    var matGlow = new THREE.MeshBasicMaterial({ color: 0x8fe8ff });
    var matPlaza = std(0xc7d0d4, 0.82, 0.05);
    var matPlaza2 = std(0x9fb5c2, 0.6, 0.22);
    var EA = 1.16, EB = 0.90;                     // 塔身椭圆截面比（横椭 1.16:0.90，像鱼身/梭体，正对主风向更顺）
    var Y_B = 15.2, Y_T = 280.0, RING_Y = 252.0;

    // 纺锤收分曲线：底 22.8 → 中段微鼓 → 顶 13.2
    function radAt(y) {
      var t = Math.max(0, Math.min(1, (y - Y_B) / (Y_T - Y_B)));
      return 13.2 + 9.6 * Math.pow(1 - t, 1.5) + 1.3 * Math.sin(Math.PI * t);
    }
    function ep(ang, rad, y) { return new THREE.Vector3(Math.cos(ang) * rad * EA, y, Math.sin(ang) * rad * EB); }

    // 1) 基座广场：内圆铺装 + 外圈环形导流排水槽灯带
    var plaza = new THREE.Mesh(new THREE.CylinderGeometry(39, 39.6, 0.3, 64), matPlaza); plaza.position.y = 0.15; plaza.receiveShadow = true; g.add(plaza);
    var plaza2 = new THREE.Mesh(new THREE.CylinderGeometry(29, 29.6, 0.36, 56), matPlaza2); plaza2.position.y = 0.33; g.add(plaza2);
    for (var pr = 0; pr < 4; pr++) {
      var prm = new THREE.Mesh(new THREE.TorusGeometry(31 + pr * 1.25, 0.12, 4, 72), matGlow);
      prm.rotation.x = Math.PI / 2; prm.position.y = 0.4; g.add(prm);
    }
    // 消浪弧堤（防洪：分段留导流口，南侧留大开口接正门人流）
    (function () {
      var walls = [], R0 = 38.1, R1 = 38.9, H = 1.35;
      for (var wi = 0; wi < 7; wi++) {
        var a0 = -2.86 + wi * 0.56;               // 从西北绕到东侧（南侧 π/2 不带）
        if (a0 > 0.28) break;
        var wall = new THREE.CylinderGeometry(R1, R1 + 0.55, H, 6, 1, true, a0, 0.42);
        wall.translate(0, H / 2, 0);
        walls.push(wall);
        var capW = new THREE.CylinderGeometry(R1 + 0.12, R1 + 0.12, 0.16, 6, 1, false, a0, 0.42);
        capW.translate(0, H + 0.06, 0);
        walls.push(capW);
      }
      g.add(new THREE.Mesh(U.mergeGeoms(walls), matConcrete));
    })();

    // 2) 裙楼：椭圆流线玻璃大厅（底 26.9 → 顶 24.4，底部 2.4m 内凹架空导流缝）
    var podium = new THREE.Mesh(new THREE.CylinderGeometry(24.4, 26.9, 13.2, 48, 1, true), matGlassDark);
    podium.scale.set(EA, 1, EB); podium.position.y = 9.0; podium.castShadow = true; g.add(podium);
    // 架空导流缝（内凹深色底座 + 8 个流线导流墩）：海啸浪头可穿缝卸压
    var under = new THREE.Mesh(new THREE.CylinderGeometry(23.2, 23.8, 2.5, 40, 1, true), std(0x1f2b33, 0.5, 0.3));
    under.scale.set(EA, 1, EB); under.position.y = 1.35; g.add(under);
    var feed = new THREE.Mesh(new THREE.CylinderGeometry(24.4, 24.6, 0.5, 40), matSilver);
    feed.scale.set(EA, 1, EB); feed.position.y = 2.62; g.add(feed);
    for (var fd = 0; fd < 8; fd++) {
      var fa2 = fd / 8 * Math.PI * 2 + Math.PI / 8;
      var fpillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 3.2), matSilver);
      fpillar.position.set(Math.cos(fa2) * 23.9 * EA, 1.3, Math.sin(fa2) * 23.9 * EB);
      fpillar.rotation.y = -fa2 + Math.PI / 2; g.add(fpillar);
    }
    // 裙楼横向遮阳环带（银色，2 道）+ 竖向玻璃肋
    [6.2, 11.4].forEach(function (ry) {
      var t0 = (ry - 2.4) / 13.2, rr = 26.9 + (24.4 - 26.9) * t0 + 0.1;
      var band = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.5, 48, 1, true), matSilver);
      band.scale.set(EA, 1, EB); band.position.y = ry; g.add(band);
    });
    var podRibs = [];
    for (var pm = 0; pm < 24; pm++) {
      var pa = pm / 24 * Math.PI * 2, ppts = [];
      for (var pu = 0; pu <= 6; pu++) { var py = 2.7 + 12.9 * pu / 6; var pr2 = 26.9 + (24.4 - 26.9) * (py - 2.4) / 13.2 + 0.16; ppts.push(ep(pa, pr2, py)); }
      podRibs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ppts), 8, 0.17, 4, false));
    }
    g.add(new THREE.Mesh(U.mergeGeoms(podRibs), matSilver));
    // 裙楼顶流线檐环（鳍翼从这圈起势）
    var capRing = new THREE.Mesh(new THREE.CylinderGeometry(25.4, 24.9, 1.15, 48), matSilver);
    capRing.scale.set(EA, 1, EB); capRing.position.y = 16.05; g.add(capRing);
    var capGlow = new THREE.Mesh(new THREE.TorusGeometry(1, 0.0062, 4, 8), matGlow); // 占位保持引用
    capGlow.visible = false; g.add(capGlow);

    // 正门玻璃幕墙 + 门框 + 金色雨檐（位置与原入口/交互点一致）
    var doorGlass = new THREE.Mesh(new THREE.BoxGeometry(21, 12.2, 0.7), matGlass); doorGlass.position.set(0, 6.8, 26.35); g.add(doorGlass);
    var doorMull = new XF.world.Builder();
    for (var dm = -3; dm <= 3; dm++) doorMull.box(0.5, 12.2, 0.85, dm * 3.3, 6.8, 26.45);
    doorMull.box(22, 0.6, 0.85, 0, 12.9, 26.45); doorMull.box(22, 0.6, 0.85, 0, 0.5, 26.45);
    doorMull.box(22.6, 0.55, 1.0, 0, 13.25, 26.6);
    g.add(doorMull.mesh(std(0x46545f, 0.36, 0.55), false, false));
    // 流线翼形雨棚：三层叠翼 + 暖光底条
    var canLower = new THREE.Mesh(new THREE.BoxGeometry(34, 0.34, 9.6), matSilver); canLower.position.set(0, 15.5, 29.7); g.add(canLower);
    var canMid = new THREE.Mesh(new THREE.BoxGeometry(26, 0.42, 7.2), matSilver); canMid.position.set(0, 16.05, 28.9); g.add(canMid);
    var canTop = new THREE.Mesh(new THREE.BoxGeometry(15, 0.4, 4.6), matSilver); canTop.position.set(0, 16.55, 28.0); g.add(canTop);
    var canEdge = new THREE.Mesh(new THREE.BoxGeometry(34.3, 0.18, 9.85), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); canEdge.position.set(0, 15.28, 29.7); g.add(canEdge);
    [-14.5, 14.5].forEach(function (cx) {
      var col = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.72, 15.2, 10), matSilver); col.position.set(cx, 7.6, 33.4); g.add(col);
      var colBase = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.5, 12), matSilver); colBase.position.set(cx, 0.25, 33.4); g.add(colBase);
    });
    var esign = new THREE.Mesh(new THREE.PlaneGeometry(17, 1.15), new THREE.MeshBasicMaterial({ map: M.textTexture('方岛之眼 · 塔高 318m', { w: 1024, h: 140, bg: '#eef8fc', fg: '#0d5d7a', size: 58 }), toneMapped: false }));
    esign.position.set(0, 15.64, 34.58); g.add(esign);

    // 3) 塔身：椭圆纺锤玻璃幕墙（20 段）+ 细肋 + 设备层暗带
    var SEGS = 20, SH = (Y_T - Y_B) / SEGS;
    var segGeos = [], ribGeos = [];
    for (var si = 0; si < SEGS; si++) {
      var y0 = Y_B + si * SH, y1 = y0 + SH;
      var r0 = radAt(y0), r1 = radAt(y1);
      var seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, SH + 0.04, 36, 1, true), (si % 5 === 4) ? matGlassDark : matGlass);
      seg.scale.set(EA, 1, EB); seg.position.y = (y0 + y1) / 2; g.add(seg);
      if (si % 5 === 4) {
        var belt = new THREE.Mesh(new THREE.CylinderGeometry(r1 + 0.14, r1 + 0.14, 0.44, 36, 1, true), matSilver);
        belt.scale.set(EA, 1, EB); belt.position.y = y1; g.add(belt);
      }
    }
    for (var rb = 0; rb < 28; rb++) {
      var ra2 = rb / 28 * Math.PI * 2, rpts = [];
      for (var rt = 0; rt <= 10; rt++) { var ry2 = Y_B + (Y_T - Y_B) * rt / 10; rpts.push(ep(ra2, radAt(ry2) + 0.1, ry2)); }
      ribGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rpts), 12, 0.16, 4, false));
    }
    g.add(new THREE.Mesh(U.mergeGeoms(ribGeos), matSilver));
    // 塔身竖向暖白灯带 ×6（夹在鳍翼之间，夜间像流线光纤，白天近乎隐形）
    (function () {
      var matV = new THREE.MeshBasicMaterial({ color: 0xffe9c2, transparent: true, opacity: 0.5 }); matV.userData._noFog = true;
      var vg = [];
      for (var vi = 0; vi < 6; vi++) {
        var va = vi / 6 * Math.PI * 2 + 0.26, vpts = [];
        for (var vt = 0; vt <= 12; vt++) { var vy = Y_B + 2 + (RING_Y - 12 - Y_B) * vt / 12; vpts.push(ep(va, radAt(vy) + 0.24, vy)); }
        vg.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vpts), 14, 0.1, 4, false));
      }
      var vm = new THREE.Mesh(U.mergeGeoms(vg), matV); g.add(vm); T.eyeVertGlow = matV;
    })();
    // 塔身设备层暖光带（防台设备层：阻尼器/水箱层，兼作夜间横向灯带）
    for (var lv = 0; lv < SEGS; lv += 5) {
      var ly = Y_B + lv * SH + 0.8, lr = radAt(ly) + 0.2;
      var lring = new THREE.Mesh(new THREE.CylinderGeometry(lr, lr, 0.26, 36, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.62 }));
      lring.scale.set(EA, 1, EB); lring.position.y = ly; g.add(lring);
    }

    // 4) 三片螺旋鳍翼（风翎）+ 翼缘灯带：盘旋上升、塔冠外张成尾翼
    (function () {
      var NF = 3, US = 46, VS = 3, RN = US + 1, CN = VS + 1;
      var finPos = [], finIdx = [], bandPos = [], bandIdx = [];
      function finRadius(u, y) {
        var flare = Math.pow(Math.max(0, (u - 0.82) / 0.18), 1.7) * 8.0;   // 塔冠外张成三片尾翎
        var eyeHug = 13.2 * Math.exp(-Math.pow((y - 252) / 9.5, 2));        // 绕过"眼"舱外圈，像风翎环抱
        var gap = 2.8 * Math.pow(1 - Math.min(1, u / 0.22), 1.6);           // 底部离塔面留缝再收贴
        return radAt(y) + 0.42 + flare + eyeHug + gap;
      }
      function finHalfW(u) {
        var base = 10.8 + 3.0 * Math.sin(Math.PI * Math.min(1, u / 0.84));
        var tail = u > 0.84 ? Math.pow(Math.max(0, 1 - (u - 0.84) / 0.16), 0.72) : 1;
        return Math.max(0.26, base * (0.26 + 0.74 * tail));
      }
      function finAng(k, u) { return k / NF * Math.PI * 2 + 0.5 + u * Math.PI * 2 * 0.52; }  // 同向 0.52 圈螺旋
      for (var k = 0; k < NF; k++) {
        var baseV = finPos.length / 3, bBase = bandPos.length / 3;
        for (var i = 0; i <= US; i++) {
          var u = i / US, y = 13.6 + (300 - 13.6) * u;
          var ang = finAng(k, u), rf = finRadius(u, y), hw = finHalfW(u);
          for (var j = 0; j <= VS; j++) {
            var v = j / VS, yy = y + (v - 0.5) * 2 * hw;
            var bulge = Math.sin(Math.PI * v) * 0.95 * (1 - u * 0.7);
            var p = ep(ang, rf + bulge, yy);
            finPos.push(p.x, p.y, p.z);
          }
          // 翼缘灯带（螺旋外缘，贴在上缘稍外）
          var pA = ep(ang + 0.012, rf + 0.12, y + hw - 0.02), pB = ep(ang - 0.012, rf + 0.12, y + hw + 0.3);
          bandPos.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
        }
        for (var ii = 0; ii < US; ii++) for (var jj = 0; jj < VS; jj++) {
          var a = baseV + ii * CN + jj, b = a + CN, c = a + 1, d = b + 1;
          finIdx.push(a, b, c, c, b, d);
        }
        for (var bi = 0; bi < US; bi++) {
          var q = bBase + bi * 2;
          bandIdx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3);
        }
      }
      function mk(pos, idx) { var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals(); return bg; }
      var finMesh = new THREE.Mesh(mk(finPos, finIdx), matFin); g.add(finMesh);
      var matBand = new THREE.MeshBasicMaterial({ color: 0xffe6b8 }); matBand.userData._noFog = true;
      g.add(new THREE.Mesh(mk(bandPos, bandIdx), matBand)); T.eyeRibbonGlow = matBand;
    })();

    // 5) "眼"形高空观景舱（252m：横卧椭圆环舱，上下金属唇缘 + 暖窗 + 双圈灯环）
    var BX = 1.24, BZ = 1.07, BR = 20.2;
    var eyeGlass = new THREE.Mesh(new THREE.CylinderGeometry(BR - 0.4, BR, 8.0, 56, 1, true), matGlassDark);
    eyeGlass.scale.set(EA * BX, 1, EB * BZ); eyeGlass.position.y = RING_Y; g.add(eyeGlass);
    var eyeLow = new THREE.Mesh(new THREE.CylinderGeometry(BR + 0.7, BR - 0.6, 1.6, 56), matSilver);
    eyeLow.scale.set(EA * (BX + 0.02), 1, EB * (BZ + 0.02)); eyeLow.position.y = RING_Y - 4.65; g.add(eyeLow);
    var eyeUp = new THREE.Mesh(new THREE.CylinderGeometry(BR - 0.2, BR + 0.9, 1.7, 56), matSilver);
    eyeUp.scale.set(EA * (BX + 0.02), 1, EB * (BZ + 0.02)); eyeUp.position.y = RING_Y + 4.7; g.add(eyeUp);
    var EW = 48;
    for (var rw = 0; rw < EW; rw++) {
      var rwa = rw / EW * Math.PI * 2;
      var win = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.85, 0.26), matWarm);
      win.position.set(Math.cos(rwa) * (BR + 0.55) * EA * BX, RING_Y + 0.45, Math.sin(rwa) * (BR + 0.55) * EB * BZ);
      win.lookAt(0, RING_Y + 0.45, 0); g.add(win);
    }
    var ringGlow = new THREE.Mesh(new THREE.TorusGeometry(1, 0.014, 6, 72), matGlow); ringGlow.rotation.x = Math.PI / 2; ringGlow.scale.set((BR + 1.15) * EA * BX, (BR + 1.15) * EB * BZ, 1); ringGlow.position.y = RING_Y + 5.6; g.add(ringGlow);
    var ringGlow2 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.014, 6, 72), matGlow); ringGlow2.rotation.x = Math.PI / 2; ringGlow2.scale.set((BR + 0.8) * EA * BX, (BR + 0.8) * EB * BZ, 1); ringGlow2.position.y = RING_Y - 5.5; g.add(ringGlow2);
    T.eyeRingGlow = ringGlow;

    // 6) 塔冠：风切冠座 + 三段流线桅杆（取代旧尖针）+ 航空障碍灯
    var crownBase = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 13.3, 9.5, 36, 1, true), matGlass); crownBase.scale.set(EA, 1, EB); crownBase.position.y = Y_T + 4.6; g.add(crownBase);
    var crownCap = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 10.8, 1.0, 36), matSilver); crownCap.scale.set(EA, 1, EB); crownCap.position.y = Y_T + 9.6; g.add(crownCap);
    var mast1 = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 3.3, 14, 20), matSilver); mast1.position.y = Y_T + 17.0; g.add(mast1);
    var mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.8, 16, 16), matSilver); mast2.position.y = Y_T + 31.5; g.add(mast2);
    var mast3 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.8, 12, 12), matSilver); mast3.position.y = Y_T + 44.5; g.add(mast3);
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff6a6a })); beacon.position.y = Y_T + 51.2; g.add(beacon);
    T.eyeBeacon = beacon;
    var beacon2 = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff6a6a })); beacon2.position.set(0, Y_T + 24.5, 0); g.add(beacon2);

    // 7) 裙楼两侧：纪念品店门头 + VIP 侧门（保留原有交互点位）
    var brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a45c, roughness: 0.32, metalness: 0.75 });
    var vipDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.6, 0.3), std(0x546b78, 0.3, 0.7)); vipDoor.position.set(9.6, 2.0, 25.95); g.add(vipDoor);
    [[-1.6, 2.0], [1.6, 2.0]].forEach(function (fp) { var fpM = new THREE.Mesh(new THREE.BoxGeometry(0.26, 4.0, 0.34), brassMat); fpM.position.set(9.6 + fp[0], fp[1], 26.0); g.add(fpM); });
    var topM = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.28, 0.34), brassMat); topM.position.set(9.6, 4.05, 26.0); g.add(topM);
    var shopAwn = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.34, 2.0), std(0xead9bd, 0.7)); shopAwn.position.set(-10.6, 4.3, 26.6); g.add(shopAwn);
    var shopSign = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.3), new THREE.MeshBasicMaterial({ map: M.textTexture('纪念品 · 方岛之眼', { w: 512, h: 128, bg: '#fff6e6', fg: '#8a5a2b', size: 52 }), toneMapped: false }));
    shopSign.position.set(-10.6, 5.3, 27.65); g.add(shopSign);
    // 导览立牌 + 排队护栏
    var guide = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.9, 1.2), std(0x2f6b86, 0.5, 0.3)); guide.position.set(-5.6, 1.25, 32.0); g.add(guide);
    var guideFace = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.45), new THREE.MeshBasicMaterial({ map: M.textTexture('导览 · 观光层 315m', { w: 384, h: 256, bg: '#eef8fc', fg: '#0d5d7a', size: 34 }), toneMapped: false }));
    guideFace.position.set(-5.6, 1.3, 31.4); guideFace.rotation.y = Math.PI; g.add(guideFace);
    var railB = new XF.world.Builder();
    for (var rx = -9.5; rx <= 9.5; rx += 1.9) { if (Math.abs(rx) < 2.4) continue; railB.box(0.12, 1.05, 0.12, rx, 0.55, 33.0); }
    railB.box(7.5, 0.1, 0.12, -6.1, 1.05, 33.0); railB.box(7.5, 0.1, 0.12, 6.1, 1.05, 33.0);
    g.add(railB.mesh(matSilver, true, false));

    // 塔体不吃 scene.fog：在 update 里按相机距离手工混入雾色
    g.traverse(function (o) { if (o.isMesh) { o.userData.noCull = true; if (o.material) { o.material.fog = false; o.material.needsUpdate = true; } } });
    T.eyeMats = [];
    g.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      var ms = Array.isArray(o.material) ? o.material : [o.material];
      for (var mi = 0; mi < ms.length; mi++) {
        var mm = ms[mi];
        if (!mm || mm.userData._eyeFog || mm.userData._noFog) continue;
        mm.userData._eyeFog = { baseColor: mm.color ? mm.color.clone() : null, baseEmissive: mm.emissive ? mm.emissive.clone() : null, baseOpacity: mm.opacity === undefined ? 1 : mm.opacity };
        T.eyeMats.push(mm);
      }
    });
    scene.add(g);
    T.eye = g;
    XF.world.addCircle(EX, EZ, 29.4, -1, 330, 'eye_tower');
    XF.world.addCircle(EX - 14.5, EZ + 33.4, 1.0, 0, 16, 'eye_pylon');
    XF.world.addCircle(EX + 14.5, EZ + 33.4, 1.0, 0, 16, 'eye_pylon');
    XF.world.addBox(EX - 5.6, EZ + 32.0, 0.6, 1.2, 0, 2.2, 'eye_guide');
    T.eyeEntrance = { x: EX, z: EZ + 35.5 };
    // R98：方岛之眼基座补可行走 pad + 入口交互——
    //   ① 基座广场 plaza 顶面 0.3 / 内圈 0.51 都没登记 pad，角色踩到 0.05 的铺装上而视觉板高 0.3+ →
    //      看起来「塔底没贴地、小方一半陷下去」；这里按圆半径登记 4 个方形 pad 拼成近圆基座（可站立）。
    //   ② 入口一直只有一个导览牌、没有 registerInteractable → 「方岛之眼进都进不去」。
    (function () {
      if (!XF.world.addPad) return;
      var R0 = 39.6;                      // plaza 外半径
      // 用 3 层同心方形 pad 近似圆：半径 39.6 → 39.6*0.72 → 39.6*0.46
      [[R0, 0.30], [R0 * 0.72, 0.30], [R0 * 0.46, 0.30]].forEach(function (p) {
        var r = p[0]; XF.world.addPad(EX - r, EX + r, EZ - r, EZ + r, p[1], 'eye_pad');
      });
      // 内圈 29.6 顶面 0.51
      [[29.6, 0.51], [29.6 * 0.72, 0.51]].forEach(function (p) {
        var r = p[0]; XF.world.addPad(EX - r, EX + r, EZ - r, EZ + r, p[1], 'eye_pad');
      });
    })();
    // 入口交互：南侧正门（EX, EZ+34.5 的门廊处）→ 传送到 252m 观景舱，可看整个方岛
    if (XF.game && XF.game.registerInteractable) {
      XF.game.registerInteractable({
        id: 'eye_obs_enter', x: EX, z: EZ + 34.6, y: 0.4, r: 4.2,
        label: '乘观景电梯 · 上方岛之眼观景层（252m）',
        action: function () {
          var P0 = XF.player; if (!P0) return;
          if (T._eyeInObs) {
            // 出来：回到塔下入口
            P0.teleport(EX, 0.62, EZ + 35.5, Math.PI, true); P0.snapCamera();
            T._eyeInObs = false;
            if (XF.ui && XF.ui.hud) XF.ui.hud.toast('已乘观景电梯回到地面 · 方岛之眼入口');
            return;
          }
          T._eyeInObs = true;
          // 观景舱在 RING_Y=252 的椭圆环上，站到南侧舱缘内看风景
          var ox = EX, oz = EZ, oy = 252 + 4.4;
          P0.teleport(ox, oy, oz + 4.2, Math.PI, true); P0.snapCamera();
          if (XF.ui && XF.ui.hud) XF.ui.hud.toast('🚠 已抵达 <b>方岛之眼 · 252m 观景层</b> · 按 <b>E</b> 返回地面');
        }
      });
    }
  };

  // ============================================================
  // 真空管道 · 磁悬浮「信风号」II（R34 重设计）
  //   原型：磁悬浮——无轮无钩爪，悬浮裙板 + 导向翼，车底青色悬浮光缝
  //   尺寸：高铁级编组（车头 + 两节中层 + 车尾），总长 104m，宽 4.4，高 4.5
  //   乘降：每节两侧 2 组门共 16 组；方岛端 8 组全 PSD 对位，
  //        云上端 6 组对位（旧登车台 2 + 新廊桥 4）
  //   线路：方岛中央真空站 (0,·,-252) ⇄ 云上中转站·三号站台 (3000,·,3000)
  // ============================================================
  T.VAC = { HALF: 52, FLOOR: 2.25, DOOR_D: [-43, -31, -18, -6, 6, 18, 31, 43], V1_D: [-43, -31, -18, -6, 6, 18] };
  T.vacDoorK = 0;

  T.buildVacuum = function (scene) {
    var SKY = T.SKY;
    // ---------- 线路轨迹（u=0 停方岛端，u=1 停云上端；y=管轴 = 车地板 + 2.25）----------
    // R107：按小说设定——真空管道不进市区！从「方岛中央车站」北侧海崖站台出发，直行入海（海底隧道），
    // 沿岛外海面下绕到东南，再上浮爬升入云海，抵达云上中转站三号站台。
    var pts = [
      [0, 14.55, -1006], [0, 14.55, -1076], [0, 11.5, -1150], [4, -1, -1240], [40, -5.2, -1340],
      [200, -5.4, -1450], [620, -5.4, -1470], [1150, -5.4, -1260], [1620, -5.2, -820], [1980, -5.2, -240],
      [2150, -3, 360], [2320, 14, 880], [2500, 120, 1480], [2640, 230, 2020], [2740, 300, 2520],
      [2740, 328.85, 2985], [2810, 328.85, 3038], [2900, 328.85, 3040], [3000, 328.85, 3040], [3096, 328.85, 3040]
    ];
    T.vacCurve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    // 康岛线（信天翁号）过海镜头轨迹：从 2 站台（x=20.6 管道）出发入海，往东南远海
    T.kangCurve = new THREE.CatmullRomCurve3([
      [20.6, 14.55, -1006], [20.6, 14.55, -1076], [24, 9, -1160], [60, -5, -1270], [220, -5.4, -1400],
      [700, -5.4, -1500], [1300, -5.4, -1380], [1900, -5.4, -1000], [2500, -5.2, -300], [3000, -5.2, 500],
      [3300, -4, 1300], [3500, 30, 1900], [3600, 120, 2400]
    ].map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    T.tubeA = T.kangCurve;   // 康岛篇真空管道骑乘（kangdao_play FANGV）沿康岛线取样
    T.tubeB = T.kangCurve;
    var tan0 = T.vacCurve.getTangentAt(0);
    var ang0 = Math.atan2(tan0.x, tan0.z);
    // ---------- 管道（分段：跳过方岛站台区弧长 <56m 与云上站区 x>2845）----------
    var tubeMat = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
    var N = 420, sp = [], sl = [], acc = 0, prev = null;
    for (var i = 0; i <= N; i++) {
      var pv = T.vacCurve.getPointAt(i / N);
      if (prev) acc += pv.distanceTo(prev);
      prev = pv; sp.push(pv); sl.push(acc);
    }
    var seg = [];
    for (var i2 = 0; i2 <= N; i2++) {
      if (sl[i2] < 56) continue;
      if (sp[i2].x > 2845) break;
      seg.push(sp[i2]);
    }
    var sub = new THREE.CatmullRomCurve3(seg);
    // R96：管径与站内玻璃管统一（4.7）+ 管壁 4 根通长白肋（远处也看得出是一根玻璃真空管）；
    // 接缝环/状态灯按切线方向真正摆正（旧版只绕 Y 转 → 管道爬升段整圈歪成过山车）。
    var VR = 4.7;
    var tube = new THREE.Mesh(new THREE.TubeGeometry(sub, 360, VR, 16, false), tubeMat);
    tube.name = 'vac_tube'; tube.castShadow = false;
    scene.add(tube);
    var ribGeoms = [], lampGeoms = [], railGeoms = [];
    var ZAX = new THREE.Vector3(0, 0, 1), UPV = new THREE.Vector3(0, 1, 0);
    var subLen = sub.getLength();
    var RN = Math.max(10, Math.floor(subLen / 24));
    for (var ri = 0; ri <= RN; ri++) {
      var rp = sub.getPointAt(ri / RN), rt = sub.getTangentAt(ri / RN).normalize();
      var rq = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(ZAX, rt));
      var rib = new THREE.TorusGeometry(VR + 0.16, 0.2, 5, 16);
      rib.applyMatrix4(rq); rib.translate(rp.x, rp.y, rp.z);
      ribGeoms.push(rib);
      if (ri % 2 === 0) {
        var upv = UPV.clone().addScaledVector(rt, -UPV.dot(rt)).normalize();
        var lb = new THREE.BoxGeometry(0.24, 0.24, 0.7);
        lb.applyMatrix4(rq);
        lb.translate(rp.x + upv.x * (VR + 0.34), rp.y + upv.y * (VR + 0.34), rp.z + upv.z * (VR + 0.34));
        lampGeoms.push(lb);
      }
    }
    [45, 135, 225, 315].forEach(function (deg) {
      var a = deg * Math.PI / 180, ca2 = Math.cos(a), sa2 = Math.sin(a), rp2 = [];
      var M2 = Math.max(40, Math.floor(subLen / 10));
      for (var qi = 0; qi <= M2; qi++) {
        var p = sub.getPointAt(qi / M2), t = sub.getTangentAt(qi / M2).normalize();
        var right = new THREE.Vector3().crossVectors(UPV, t).normalize();
        var up2 = new THREE.Vector3().crossVectors(t, right).normalize();
        rp2.push(new THREE.Vector3(p.x + (right.x * ca2 + up2.x * sa2) * (VR + 0.12), p.y + (right.y * ca2 + up2.y * sa2) * (VR + 0.12), p.z + (right.z * ca2 + up2.z * sa2) * (VR + 0.12)));
      }
      railGeoms.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp2), 200, 0.13, 5, false));
    });
    var ribMesh = new THREE.Mesh(U.mergeGeoms(ribGeoms.concat(railGeoms)), new THREE.MeshStandardMaterial({ color: 0xe4f2fa, roughness: 0.35, metalness: 0.5 }));
    ribMesh.name = 'vac_ribs'; scene.add(ribMesh);
    var lampMesh = new THREE.Mesh(U.mergeGeoms(lampGeoms), new THREE.MeshBasicMaterial({ color: 0x7fe3ff }));
    lampMesh.name = 'vac_lamps'; scene.add(lampMesh);

    // ---------- 方岛中央真空站 ----------
    var sd0 = T.vacSd0 = { id: 'vac_fangdao', name: '方岛中央车站 · 真空管道站台', idx: 12, ang: ang0 };
    // R95：平台中心距管轴 7.8→10.3——玻璃真空管（半径 4.7）正好在站台近轨缘（PSD 线 x=-5.9）处落到地面，
    // 管道从站台旁整根穿过：车在玻璃管里，人在管外站台，隔着 PSD 玻璃门对位上下车。
    var POFF = 10.3;
    var px0 = 0 + Math.cos(ang0) * POFF, pz0 = -1006 - Math.sin(ang0) * POFF;
    sd0.px = px0; sd0.pz = pz0;
    sd0.l2w = function (lx, lz) { var sa = Math.sin(ang0), ca = Math.cos(ang0); return [px0 + lx * ca + lz * sa, pz0 - lx * sa + lz * ca]; };
    // 报时屏画布（站台 + 站厅共用）
    var cv0 = document.createElement('canvas'); cv0.width = 512; cv0.height = 128;
    sd0.etaCv = cv0; sd0.etaTex = new THREE.CanvasTexture(cv0);
    if ('colorSpace' in sd0.etaTex && THREE.SRGBColorSpace) sd0.etaTex.colorSpace = THREE.SRGBColorSpace;
    sd0.etaTxt = '';
    // --- 平台（12×96 大平台，磁悬浮导轨梁穿过站台区，车停稳 PSD 才开）---
    var railMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.35, metalness: 0.55 });
    var deckMat = new THREE.MeshStandardMaterial({ color: 0xeef2f5, roughness: 0.55 });
    var glassMat = new THREE.MeshStandardMaterial({ color: 0x9fd8ee, transparent: true, opacity: 0.3, roughness: 0.12, metalness: 0.2, depthWrite: false });
    var plat = new THREE.Group();
    plat.position.set(px0, T.PLAT_Y - 0.3, pz0); plat.rotation.y = ang0;
    plat.name = 'vac_plat';
    var PL = 96;                                     // 平台全长（车 104m，门位 ±43）
    [-16.6, 16.6].forEach(function (hz) {            // 双塔洞两侧：中段 17.8 + 塔边窄条 + 两端长甲板
      var dz0 = hz < 0 ? -48 : 16.6, dz1 = hz < 0 ? -16.6 : 48;
      var len = dz1 - dz0, mid = (dz0 + dz1) / 2;
      var dd = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, len), deckMat); dd.position.z = mid; dd.receiveShadow = true; plat.add(dd);
    });
    var deckMid = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, 17.8), deckMat); deckMid.receiveShadow = true; plat.add(deckMid);
    [-13, 13].forEach(function (tz) { [-1, 1].forEach(function (sx) { var st2 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 7.2), deckMat); st2.position.set(sx * 4.8, 0, tz); st2.receiveShadow = true; plat.add(st2); }); });
    [-9.15, 9.15].forEach(function (tz) { var gapD = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, 0.55), deckMat); gapD.position.z = tz; gapD.receiveShadow = true; plat.add(gapD); });
    // 安全线（近轨侧蓝条 + 黄线）
    var strip = new THREE.Mesh(new THREE.PlaneGeometry(0.35, PL - 2), new THREE.MeshBasicMaterial({ color: 0x18b4dd }));
    strip.rotation.x = -Math.PI / 2; strip.position.set(-4.2, 0.315, 0); plat.add(strip);
    var yellow = new THREE.Mesh(new THREE.PlaneGeometry(0.28, PL - 2), new THREE.MeshBasicMaterial({ color: 0xffc43a }));
    yellow.rotation.x = -Math.PI / 2; yellow.position.set(-5.0, 0.318, 0); plat.add(yellow);
    // 外侧玻璃栏 + 雨棚 + 柱
    [[-48, -6.55], [-3.55, 48]].forEach(function (sg3) {
      var rl = sg3[1] - sg3[0], rm = (sg3[0] + sg3[1]) / 2;
      var gr = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, rl), glassMat); gr.position.set(5.85, 0.95, rm); plat.add(gr);
      var rt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, rl), railMat); rt.position.set(5.85, 1.55, rm); plat.add(rt);
      var rw = sd0.l2w(5.85, rm);
      XF.world.addObb(rw[0], rw[1], 0.28, rl, -ang0, T.PLAT_Y, T.PLAT_Y + 1.62, 'rail_out');
    });
    [-47.9, 47.9].forEach(function (rz) {
      var eg = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.15, 0.08), glassMat); eg.position.set(0.05, 0.95, rz); plat.add(eg);
      var et = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.1, 0.14), railMat); et.position.set(0.05, 1.55, rz); plat.add(et);
      var ew = sd0.l2w(0.05, rz);
      XF.world.addObb(ew[0], ew[1], 11.8, 0.28, -ang0, T.PLAT_Y, T.PLAT_Y + 1.62, 'rail_out');
    });
    var pw = sd0.l2w(-5.9, 0);
    XF.world.addObb(pw[0], pw[1], 0.2, PL, -ang0, T.PLAT_Y, T.PLAT_Y + 1.7, 'rail_psd');
    // ---------- R95 站内真空玻璃管：r=4.7 直圆管沿轨道穿过站台（z -74..+56），与区间 TubeGeometry（sl≥56）无缝相接 ----------
    (function () {
      var TX = -POFF, TY = 2.55, R2 = 4.7, z0 = -74, z1 = 56, L = z1 - z0, cz = (z0 + z1) / 2;
      var mTube2 = new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
      var cyl = new THREE.CylinderGeometry(R2, R2, L, 40, 1, true); cyl.rotateX(Math.PI / 2); cyl.translate(TX, TY, cz);
      var tm = new THREE.Mesh(cyl, mTube2); tm.name = 'vac_station_tube'; tm.renderOrder = 2; plat.add(tm);
      var rg = [];
      for (var z = z0 + 2; z <= z1 - 1; z += 6) { var tr = new THREE.TorusGeometry(4.84, 0.17, 5, 28); tr.translate(TX, TY, z); rg.push(tr); }
      [z0, z1].forEach(function (ze) { var er = new THREE.TorusGeometry(4.86, 0.3, 6, 28); er.translate(TX, TY, ze); rg.push(er); });
      // 四根纵向压条（与区间管道同款玻璃管骨架）
      [56, 124, 236, 304].forEach(function (deg) {
        var a = deg * Math.PI / 180, ox = TX + Math.cos(a) * 4.72, oy = TY + Math.sin(a) * 4.72;
        var bar = new THREE.BoxGeometry(0.16, 0.16, L); bar.translate(ox, oy, cz); rg.push(bar);
      });
      var ribs = new THREE.Mesh(U.mergeGeoms(rg), new THREE.MeshStandardMaterial({ color: 0xe4f2fa, roughness: 0.35, metalness: 0.5 }));
      ribs.name = 'vac_station_tube_ribs'; plat.add(ribs);
      // 管—棚连接件：每 12m 一根短梁把雨棚左檐和管肋拉在一起
      var tie = new XF.world.Builder();
      for (var z2 = -42; z2 <= 42; z2 += 12) tie.box(0.62, 0.18, 0.2, -6.12, 5.02, z2);
      plat.add(tie.mesh(new THREE.MeshStandardMaterial({ color: 0xe7edf0, roughness: 0.5, metalness: 0.3 }), false, false));
      // 管内顶部灯带（站台段）
      var tg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, L - 6), new THREE.MeshBasicMaterial({ color: 0xdff6ff, toneMapped: false }));
      tg.position.set(TX, TY + 4.5, cz); plat.add(tg);
    })();
    // ---------- R94 高铁站级站台改造：整片白色筒拱雨棚（中央单排圆柱 + Y 形分叉撑 + 拱肋 + 檐口青色带 + 三条暖光灯槽）
    (function () {
      var mRoof = new THREE.MeshStandardMaterial({ color: 0xe7edf0, roughness: 0.55, metalness: 0.12, side: THREE.DoubleSide });
      var mRib = new THREE.MeshStandardMaterial({ color: 0x4d5a63, roughness: 0.45, metalness: 0.5 });
      var mCol = new THREE.MeshStandardMaterial({ color: 0xf1f4f5, roughness: 0.42, metalness: 0.2 });
      var mBand = new THREE.MeshStandardMaterial({ color: 0x1d7f9c, roughness: 0.42, metalness: 0.2, emissive: 0x0a2e3c, emissiveIntensity: 0.35 });
      var mWarm = new THREE.MeshBasicMaterial({ color: 0xfff0cf, toneMapped: false });
      var mTeak = new THREE.MeshStandardMaterial({ color: 0xa9773f, roughness: 0.78 });
      var span = 12.4, rise = 2.35, base = 4.95, cx0 = 0.2;
      // 拱面（自定义放样：x 向拱起、z 向拉长）
      (function () {
        var n = 28, len = PL - 2, pos = [], uv = [], idx = [];
        for (var i = 0; i <= n; i++) {
          var t = i / n, x = cx0 + (t - 0.5) * span, k = 1 - Math.pow((t - 0.5) * 2, 2), y = base + rise * k;
          pos.push(x, y, -len / 2, x, y, len / 2); uv.push(t * 6, 0, t * 6, len / 22);
        }
        for (var j = 0; j < n; j++) { var a = j * 2, b = a + 1, c2 = a + 2, d = a + 3; idx.push(a, c2, b, b, c2, d); }
        var gRoof = new THREE.BufferGeometry();
        gRoof.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        gRoof.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        gRoof.setIndex(idx); gRoof.computeVertexNormals();
        var rm = new THREE.Mesh(gRoof, mRoof); rm.castShadow = true; rm.receiveShadow = true; plat.add(rm);
      })();
      // 拱肋（每 6m 一道，深钢色圆弧）
      var Rb = (span * span / 4 + rise * rise) / (2 * rise), cyB = base + rise - Rb, halfA = Math.asin(span / 2 / Rb);
      for (var rz2 = -45; rz2 <= 45; rz2 += 6) {
        var tor = new THREE.TorusGeometry(Rb, 0.105, 5, 26, halfA * 2);
        tor.rotateZ(Math.PI / 2 - halfA);
        var rm2 = new THREE.Mesh(tor, mRib); rm2.position.set(cx0, cyB, rz2); plat.add(rm2);
      }
      // 檐口：两侧通长青色饰带 + 白色封边 + 暖光灯槽（拱内三条）
      [-1, 1].forEach(function (sd4) {
        var ex = cx0 + sd4 * (span / 2 + 0.06);
        var band = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, PL - 1.6), mBand); band.position.set(ex, base - 0.1, 0); band.castShadow = true; plat.add(band);
        var fascia = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, PL - 1.6), mRoof); fascia.position.set(ex + sd4 * 0.04, base + 0.14, 0); plat.add(fascia);
        var gut = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, PL - 1.6), railMat); gut.position.set(ex - sd4 * 0.24, base + 0.04, 0); plat.add(gut);
      });
      [-3.5, 0.2, 4.0].forEach(function (lxr) {
        var tx = (lxr - cx0) / span + 0.5, ky = 1 - Math.pow((tx - 0.5) * 2, 2);
        var st3 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, PL - 6), mWarm); st3.position.set(lxr, base + rise * ky - 0.24, 0); plat.add(st3);
      });
      // 中央单排柱：圆柱 + 青色腰环 + Y 形分叉撑臂（避开双塔区 |z|<17）
      [-43, -34.5, -25.5, -17.5, 17.5, 25.5, 34.5, 43].forEach(function (cz3) {
        var col3 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 4.32, 12), mCol); col3.position.set(cx0, 2.46, cz3); col3.castShadow = true; plat.add(col3);
        var baseP = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.36, 12), mRib); baseP.position.set(cx0, 0.48, cz3); plat.add(baseP);
        var ring = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.55, 12), mBand); ring.position.set(cx0, 1.55, cz3); plat.add(ring);
        var cap3 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.5, 12), mRib); cap3.position.set(cx0, 4.55, cz3); plat.add(cap3);
        [-1, 1].forEach(function (sd5) {
          var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 3.75, 8), mCol);
          arm.position.set(cx0 + sd5 * 1.45, 5.6, cz3); arm.rotation.z = sd5 * -0.94; arm.castShadow = true; plat.add(arm);
        });
        // 柱身站台号
        var noTex = M.textTexture('2F', { w: 128, h: 96, bg: '#1d7f9c', fg: '#ffffff', size: 60 });
        var noP = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.4), new THREE.MeshBasicMaterial({ map: noTex, toneMapped: false }));
        noP.position.set(cx0 + 0.33, 2.25, cz3); noP.rotation.y = Math.PI / 2; plat.add(noP);
        var noP2 = noP.clone(); noP2.position.x = cx0 - 0.33; noP2.rotation.y = -Math.PI / 2; plat.add(noP2);
      });
      // 地面：暖灰花岗岩分格铺装（换掉大片惨白）
      var flCv = U.canvas(256, 256, function (c, w, h) {
        c.fillStyle = '#8d9599'; c.fillRect(0, 0, w, h);
        for (var ii = 0; ii < 2; ii++) for (var jj = 0; jj < 2; jj++) { c.fillStyle = (ii + jj) % 2 ? '#99a1a5' : '#858d92'; c.fillRect(ii * 128 + 2, jj * 128 + 2, 123, 123); }
        for (var kk = 0; kk < 500; kk++) { c.fillStyle = 'rgba(255,255,255,' + (0.03 + Math.random() * 0.06).toFixed(3) + ')'; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        for (var ll = 0; ll < 260; ll++) { c.fillStyle = 'rgba(20,26,30,' + (0.04 + Math.random() * 0.06).toFixed(3) + ')'; c.fillRect(Math.random() * w, Math.random() * h, 3, 2); }
      }, false);
      var flTex = U.tex(flCv, { repeat: [3, 24] });
      var flMat = new THREE.MeshStandardMaterial({ map: flTex, roughness: 0.82, metalness: 0.04 });
      var floorP = new THREE.Mesh(new THREE.PlaneGeometry(11.4, PL - 0.8), flMat); floorP.rotation.x = -Math.PI / 2; floorP.position.set(0.05, 0.308, 0); floorP.receiveShadow = true; plat.add(floorP);
      // 檐下通长站名带（朝轨道侧 + 朝外侧，两面都是正字）
      var nameT = M.textTexture('方岛中央车站 · 真空管道站台  ·  VACUUM PLATFORM', { w: 1536, h: 96, bg: '#0e4a63', fg: '#eaf7ff', size: 44 });
      [-28, 0, 28].forEach(function (nz) {
        var nb = new THREE.Mesh(new THREE.PlaneGeometry(16, 0.86), new THREE.MeshBasicMaterial({ map: nameT, toneMapped: false }));
        nb.position.set(cx0 - span / 2 - 0.16, base - 0.1, nz); nb.rotation.y = -Math.PI / 2; plat.add(nb);
        var nb2 = new THREE.Mesh(new THREE.PlaneGeometry(16, 0.86), new THREE.MeshBasicMaterial({ map: nameT, toneMapped: false }));
        nb2.position.set(cx0 + span / 2 + 0.16, base - 0.1, nz); nb2.rotation.y = Math.PI / 2; plat.add(nb2);
      });
      // 站台候车长椅（木条 + 钢脚 + 靠背，沿外侧栏排）+ 垃圾桶
      [-40, -32, 26, 34, 42].forEach(function (bz) {
        var seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 3.2), mTeak); seat.position.set(4.55, 0.74, bz); seat.castShadow = true; plat.add(seat);
        var back = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 3.2), mTeak); back.position.set(4.87, 1.06, bz); plat.add(back);
        [-1.35, 1.35].forEach(function (lz) { var lg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.1), railMat); lg.position.set(4.6, 0.52, bz + lz); plat.add(lg); });
        // 长椅上方小吊牌
        var bt = M.textTexture('候车区 · 请勿倚靠站台门', { w: 512, h: 80, bg: '#123c52', fg: '#eaf7ff', size: 38 });
        var bp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false }));
        bp.position.set(4.3, 3.0, bz); bp.rotation.y = -Math.PI / 2; plat.add(bp);
      });
      [-36, 24, 40].forEach(function (tbz) {
        var bin = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.82, 10), mRib); bin.position.set(5.15, 0.72, tbz); bin.castShadow = true; plat.add(bin);
        var binT = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.1, 10), mBand); binT.position.set(5.15, 1.16, tbz); plat.add(binT);
      });
      // R110：拱顶木格栅吊顶——沿拱面铺暖橡木条（间隔露白），和白拱/钢肋/青檐一起营造木质候车厅的暖意
      (function () {
        var slats = [], nS = 10, sw = span / nS;
        for (var sz3 = -PL / 2 + 1.4; sz3 <= PL / 2 - 1.4; sz3 += 1.5) {
          for (var si = 0; si < nS; si++) {
            var tx2 = (si + 0.5) / nS, kx2 = 1 - Math.pow((tx2 - 0.5) * 2, 2);
            var gs2 = new THREE.BoxGeometry(sw * 0.95, 0.055, 1.1);
            gs2.translate(cx0 + (tx2 - 0.5) * span, base + rise * kx2 - 0.115, sz3);
            slats.push(gs2);
          }
        }
        var slM = new THREE.Mesh(U.mergeGeoms(slats), mTeak);
        slM.receiveShadow = true; plat.add(slM);
      })();
    })();
    // 站名牌（两端）
    var signTex0 = M.textTexture('真空管道线 · ' + sd0.name, { w: 768, h: 128, bg: '#f4fbff', fg: '#0a5f95', size: 52 });
    [-44.8, 44.8].forEach(function (sz) {
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.4), new THREE.MeshBasicMaterial({ map: signTex0, side: THREE.DoubleSide, toneMapped: false }));
      sign.position.set(sz > 0 ? -0.4 : 0.4, 2.7, sz);
      sign.rotation.y = sz > 0 ? Math.PI : 0;   // 两端都朝站台内，文字正读
      plat.add(sign);
    });
    // 线路图灯箱
    var mapTex0 = M.textTexture('真空管道线 · 方岛中央车站 ⇄ 云上中转站', { w: 1024, h: 256, bg: '#f4fbff', fg: '#0a5f95', size: 40 });
    var fp0 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.0), new THREE.MeshBasicMaterial({ map: mapTex0, side: THREE.DoubleSide, toneMapped: false }));
    fp0.rotation.y = Math.PI / 2; fp0.position.set(5.72, 2.2, -10); plat.add(fp0);
    // 报时大屏（吊挂在雨棚下，双面可见）
    (function () {
      var frame = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.7, 0.16), railMat);
      frame.position.set(2.9, 2.95, 30); plat.add(frame);
      var bm = new THREE.MeshBasicMaterial({ map: sd0.etaTex, toneMapped: false });
      var board = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.45), bm);
      board.rotation.y = Math.PI; board.position.set(2.9, 2.95, 29.9); plat.add(board);
      var board2 = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.45), bm);
      board2.position.set(2.9, 2.95, 30.1); plat.add(board2);
      [1.0, 4.8].forEach(function (hx) { var rod = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.06), railMat); rod.position.set(hx, 3.75, 30); plat.add(rod); });
    })();
    // 站台自助售票机（信风号 II · 云上方向，屏幕朝站台内侧）
    (function () {
      var tvm = new THREE.Group(); tvm.position.set(5.32, 0.3, 31.2); tvm.rotation.y = -Math.PI / 2; tvm.name = 'vac_plat_tvm'; plat.add(tvm);
      var twMat = new THREE.MeshStandardMaterial({ color: 0xc6d4dc, roughness: 0.6 });
      var tkMat = new THREE.MeshStandardMaterial({ color: 0x1d6f8c, roughness: 0.4, metalness: 0.3 });
      var body = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.05, 0.66), twMat); body.position.y = 0.54; body.castShadow = true; tvm.add(body);
      var plinth = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.74), new THREE.MeshStandardMaterial({ color: 0x26323a, roughness: 0.7 })); plinth.position.y = 0.06; tvm.add(plinth);
      var head = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.94, 0.26), twMat); head.position.set(0, 1.78, 0.06); head.rotation.x = -0.18; head.castShadow = true; tvm.add(head);
      var trim = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.1, 0.3), tkMat); trim.position.set(0, 1.31, 0.06); tvm.add(trim);
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 352;
      var tc = cv.getContext('2d');
      tc.fillStyle = '#0b2f43'; tc.fillRect(0, 0, 512, 352);
      tc.fillStyle = '#12455f'; tc.fillRect(0, 0, 512, 64);
      tc.fillStyle = '#9ff0ff'; tc.font = 'bold 34px "Microsoft YaHei", sans-serif'; tc.textAlign = 'center';
      tc.fillText('售 票 · 云上方向', 256, 44);
      tc.fillStyle = '#ffffff'; tc.font = 'bold 40px "Microsoft YaHei", sans-serif';
      tc.fillText('信风号 II', 256, 132);
      tc.fillStyle = '#8fe6ff'; tc.font = '28px "Microsoft YaHei", sans-serif';
      tc.fillText('方岛中央车站 → 云上中转站', 256, 184);
      tc.strokeStyle = '#7fe3ff'; tc.lineWidth = 3; tc.strokeRect(56, 210, 400, 52);
      tc.fillStyle = '#7fe3ff'; tc.font = 'bold 28px "Microsoft YaHei", sans-serif';
      tc.fillText('单程 20 方币 · 2F 站台', 256, 246);
      tc.fillStyle = '#ffd166'; tc.font = '26px "Microsoft YaHei", sans-serif';
      tc.fillText('请点击取票', 256, 306);
      var ttex = new THREE.CanvasTexture(cv);
      if (THREE.sRGBEncoding !== undefined) ttex.encoding = THREE.sRGBEncoding;
      if ('colorSpace' in ttex && THREE.SRGBColorSpace) ttex.colorSpace = THREE.SRGBColorSpace;
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.78), new THREE.MeshBasicMaterial({ map: ttex, toneMapped: false }));
      scr.position.set(0, 1.79, 0.2); scr.rotation.x = -0.18; tvm.add(scr);
      var slot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.1), tkMat); slot.position.set(0, 1.2, 0.34); tvm.add(slot);
      var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0x6fffa8 })); lamp.position.set(0.6, 1.2, 0.3); tvm.add(lamp);
      var tw = sd0.l2w(5.32, 31.2);
      XF.world.addObb(tw[0], tw[1], 0.86, 1.54, -ang0, T.PLAT_Y, T.PLAT_Y + 2.2, 'tvm');
    })();
    // --- 站台闸门（8 组车门对位滑门，车停稳才开）---
    (function () {
      var gFix = [], GATE_D = T.VAC.DOOR_D, GW = 1.15;
      var ends = GATE_D.map(function (d) { return d - GW; }).concat([48.2]);
      var zc = -48.2, segs = [];
      GATE_D.forEach(function (gz) {
        var a = zc, b = gz - GW; if (b - a > 0.4) segs.push([a, b]); zc = gz + GW;
      });
      segs.push([zc, 48.2]);
      segs.forEach(function (sg2) {
        var len = sg2[1] - sg2[0], mid = (sg2[0] + sg2[1]) / 2;
        var panel = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.5, len), glassMat); panel.position.set(-5.55, 1.0, mid); plat.add(panel);
        var cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, len), railMat); cap2.position.set(-5.55, 1.8, mid); plat.add(cap2);
      });
      var leafMat = new THREE.MeshStandardMaterial({ color: 0xbfe8f5, transparent: true, opacity: 0.5, roughness: 0.15, metalness: 0.2, depthWrite: false });
      sd0.psdLeaves = [];
      GATE_D.forEach(function (gz2) {
        [-1, 1].forEach(function (s2) {
          var leaf = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.5, GW), leafMat);
          leaf.position.set(-5.55, 1.0, gz2 + s2 * GW / 2);
          leaf.userData.baseZ = gz2 + s2 * GW / 2; leaf.userData.dir = s2;
          leaf.name = 'vac_psd_leaf';
          plat.add(leaf); sd0.psdLeaves.push(leaf);
        });
      });
      var pe = sd0.l2w(-5.55, 0);
      sd0.psdCol = { type: 'obb', x: pe[0], z: pe[1], w: 0.6, d: PL, rot: -ang0, minY: T.PLAT_Y, maxY: T.PLAT_Y + 1.6, tag: 'vacpsd', minX: pe[0] - 48, maxX: pe[0] + 48, minZ: pe[1] - 48, maxZ: pe[1] + 48 };
      XF.world.colliders.push(sd0.psdCol);
    })();
    // ---------- R96：真空站外观补完（两端巨型门楼 + 天际线站名 + 南端管道封头 + 尾管支撑门架） ----------
    (function () {
      var mWhite = new THREE.MeshStandardMaterial({ color: 0xeef2f4, roughness: 0.42, metalness: 0.18 });
      var mDeep = new THREE.MeshStandardMaterial({ color: 0x0e4a63, roughness: 0.4, metalness: 0.25, emissive: 0x06202b, emissiveIntensity: 0.45 });
      var mCyan = new THREE.MeshStandardMaterial({ color: 0x1d9cbc, roughness: 0.35, metalness: 0.3, emissive: 0x0b3644, emissiveIntensity: 0.6 });
      function add3(geo, mat) { var m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; plat.add(m); return m; }
      function vacSign(w, h, title, sub, fs) {
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        var c = cv.getContext('2d');
        var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#125873'); g.addColorStop(1, '#0a3648');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#7fe3ff'; c.lineWidth = h * 0.05; c.beginPath(); c.arc(h * 0.48, h / 2, h * 0.32, 0, 6.3); c.stroke();
        c.fillStyle = '#7fe3ff'; c.beginPath(); c.arc(h * 0.48, h / 2, h * 0.17, 0, 6.3); c.fill();
        c.fillStyle = '#0a3648'; c.beginPath(); c.arc(h * 0.48, h / 2, h * 0.1, 0, 6.3); c.fill();
        c.fillStyle = '#ffffff'; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.font = '900 ' + Math.round(fs) + 'px "Microsoft YaHei", "PingFang SC", sans-serif';
        c.fillText(title, h * 1.0, sub ? h * 0.42 : h / 2);
        if (sub) { c.fillStyle = '#9fe8ff'; c.font = '600 ' + Math.round(fs * 0.34) + 'px "Microsoft YaHei", sans-serif'; c.fillText(sub, h * 1.0, h * 0.79); }
        var tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
        if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      }
      function signMesh(tex, w, h, x, y, z, ry) {
        var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        m.position.set(x, y, z); if (ry) m.rotation.y = ry; plat.add(m); return m;
      }
      var gTex = vacSign(1536, 288, '方岛中央车站', '真空管道站台 · 1站台 天空王国 / 2站台 康岛 · VACUUM LINE', 140);
      var rTex = vacSign(2048, 200, '方岛中央车站 · 真空管道站台', '', 118);
      [-48.8, 48.8].forEach(function (pz) {
        var dir = pz < 0 ? -1 : 1;
        [-26.3, 8.2].forEach(function (pxx) {
          add3(new THREE.BoxGeometry(2.8, 30.6, 2.8).translate(pxx, 3.3, pz), mWhite);
          add3(new THREE.BoxGeometry(3.4, 1.1, 3.4).translate(pxx, -11.4, pz), mDeep);
          add3(new THREE.BoxGeometry(0.22, 19, 0.9).translate(pxx + (pxx < 0 ? -1.45 : 1.45), 4.0, pz), mCyan);
          var pw2 = sd0.l2w(pxx, pz);
          XF.world.addObb(pw2[0], pw2[1], 3.0, 3.0, -ang0, 0, 25.9, 'vac_gate');
        });
        add3(new THREE.BoxGeometry(37.3, 4.8, 2.8).translate(-9.05, 15.8, pz), mDeep);
        add3(new THREE.BoxGeometry(37.6, 0.34, 2.95).translate(-9.05, 18.15, pz), mCyan);
        add3(new THREE.BoxGeometry(37.6, 0.3, 2.95).translate(-9.05, 13.42, pz), mCyan);
        signMesh(gTex, 26, 4.875, -9.05, 15.8, pz + dir * 1.42, dir < 0 ? Math.PI : 0);
        signMesh(gTex, 26, 4.875, -9.05, 15.8, pz - dir * 1.42, dir < 0 ? 0 : Math.PI);
        [-24.2, -9.05, 6.1].forEach(function (fx) { add3(new THREE.BoxGeometry(0.34, 2.6, 0.34).translate(fx, 19.6, pz), mWhite); });
        add3(new THREE.BoxGeometry(35.6, 3.7, 0.42).translate(-9.05, 21.85, pz), mDeep);
        signMesh(rTex, 32, 3.125, -9.05, 21.85, pz + 0.23, 0);
        signMesh(rTex, 32, 3.125, -9.05, 21.85, pz - 0.23, Math.PI);
      });
      // 双塔落海基座（站台区在北岸海崖外，塔脚补到水面以下）
      [-13, 13].forEach(function (tz) { add3(new THREE.BoxGeometry(9.5, 9.5, 9.5).translate(0, -15.9, tz), mWhite); });
      // 南端管道封头（真空管端板 + 白套筒 + 徽标）+ 尾管支撑门架
      (function () {
        var ex = -10.3, ey = 2.55, ez = -76.8;
        var collar = new THREE.CylinderGeometry(4.92, 4.92, 5.2, 28, 1, true); collar.rotateX(Math.PI / 2); collar.translate(ex, ey, ez + 2.6);
        add3(collar, new THREE.MeshStandardMaterial({ color: 0xeef2f4, roughness: 0.4, metalness: 0.25, side: THREE.DoubleSide }));
        add3(new THREE.TorusGeometry(4.9, 0.36, 10, 30).translate(ex, ey, ez), mWhite);
        add3(new THREE.TorusGeometry(3.1, 0.2, 8, 26).translate(ex, ey, ez - 0.08), mCyan);
        var cap = new THREE.CircleGeometry(4.8, 30); cap.rotateY(Math.PI); cap.translate(ex, ey, ez - 0.02);
        add3(cap, new THREE.MeshStandardMaterial({ color: 0x0e4a63, roughness: 0.42, metalness: 0.3, emissive: 0x072430, emissiveIntensity: 0.5 }));
        var cvE = document.createElement('canvas'); cvE.width = 512; cvE.height = 512;
        var ce = cvE.getContext('2d');
        ce.clearRect(0, 0, 512, 512);
        ce.strokeStyle = '#7fe3ff'; ce.lineWidth = 14; ce.beginPath(); ce.arc(256, 256, 214, 0, 6.3); ce.stroke();
        ce.fillStyle = '#ffffff'; ce.textAlign = 'center'; ce.textBaseline = 'middle';
        ce.font = '900 116px "Microsoft YaHei", sans-serif'; ce.fillText('真空', 256, 186);
        ce.font = '900 92px "Microsoft YaHei", sans-serif'; ce.fillText('管道线', 256, 306);
        ce.fillStyle = '#9fe8ff'; ce.font = '700 36px "Microsoft YaHei", sans-serif'; ce.fillText('VACUUM LINE', 256, 408);
        var eTex = new THREE.CanvasTexture(cvE); eTex.anisotropy = 4;
        if ('colorSpace' in eTex && THREE.SRGBColorSpace) eTex.colorSpace = THREE.SRGBColorSpace;
        var em = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), new THREE.MeshBasicMaterial({ map: eTex, transparent: true, toneMapped: false }));
        em.position.set(ex, ey, ez - 0.1); em.rotation.y = Math.PI; plat.add(em);
        [-63.2, -72.4].forEach(function (sz) {
          add3(new THREE.BoxGeometry(11.8, 0.55, 0.62).translate(ex, -2.78, sz), mWhite);
          [ex - 3.0, ex + 3.0].forEach(function (sx3) { add3(new THREE.BoxGeometry(0.5, 0.5, 0.8).translate(sx3, -2.4, sz), mWhite); });
          [-15.9, -4.7].forEach(function (cx3) {
            add3(new THREE.CylinderGeometry(0.3, 0.42, 1.7, 12).translate(cx3, -3.45, sz), mWhite);
            var cw3 = sd0.l2w(cx3, sz);
            XF.world.addObb(cw3[0], cw3[1], 0.85, 0.85, -ang0, 7.6, T.PLAT_Y - 3.0, 'vac_tube_col');
          });
        });
      })();
    })();
    scene.add(plat);
    sd0.platGroup = plat;
    // 平台碰撞（12×96 甲板可站立）
    XF.world.colliders.push({
      type: 'obb', x: px0, z: pz0, w: 12, d: PL, rot: -ang0, tag: 'platform',
      minY: T.PLAT_Y - 0.6, maxY: T.PLAT_Y, y0: T.PLAT_Y - 0.6, y1: T.PLAT_Y,
      minX: px0 - 48, maxX: px0 + 48, minZ: pz0 - 48, maxZ: pz0 + 48
    });
    // 平台下：V 形支撑柱 + 横梁（跳过双塔位置）
    (function () {
      var below = new THREE.Group(); below.position.set(px0, 0, pz0); below.rotation.y = ang0; below.name = 'vac_below';
      [-44, -34, -24, 24, 34, 44].forEach(function (cz) {
        [4.6, 5.4].forEach(function (cx) {
          var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, T.PLAT_Y + 5.4, 10), new THREE.MeshStandardMaterial({ color: 0xc9d5dd, roughness: 0.5, metalness: 0.4 }));
          leg.position.set(cx, (T.PLAT_Y - 6.6) / 2, cz); leg.castShadow = true; below.add(leg);
        });
        var cross = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.42, 0.5), new THREE.MeshStandardMaterial({ color: 0xbccad4, roughness: 0.5, metalness: 0.4 }));
        cross.position.set(0, T.PLAT_Y - 0.85, cz); below.add(cross);
      });
      scene.add(below);
    })();
    // 站台区磁悬浮导轨梁（站台区无管道，列车悬在导轨梁上——梁顶发光缝隙即悬浮面）
    (function () {
      var gw2 = new THREE.Group(); gw2.name = 'vac_guideway';
      var sa = Math.sin(ang0), ca = Math.cos(ang0);
      var cA = sd0.l2w(0, 0);
      var beam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.8, 112), new THREE.MeshStandardMaterial({ color: 0x9aa8b2, roughness: 0.4, metalness: 0.6 }));
      beam.position.set(cA[0], 9.45, cA[1]); beam.rotation.y = ang0; scene.add(beam);
      [-55.8, 55.8].forEach(function (dz) { var g2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 111), new THREE.MeshBasicMaterial({ color: 0x66e4ff })); g2.position.set(cA[0] + dz * sa, 9.88, cA[1] + dz * ca); g2.rotation.y = ang0; gw2.add(g2); });
      [-40, -20, 20, 40].forEach(function (dz) {
        var w = sd0.l2w(-2.6, dz), w2 = sd0.l2w(2.6, dz);
        [[w, 0], [w2, 0]].forEach(function (wp) {
          var pil = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 15.05, 10), new THREE.MeshStandardMaterial({ color: 0xb7c3cc, roughness: 0.5, metalness: 0.4 }));
          pil.position.set(wp[0][0], 1.52, wp[0][1]); pil.castShadow = true; gw2.add(pil);
        });
      });
      scene.add(gw2);
    })();
    // 双塔 + 1F 站厅（询问 / 购票 / 闸机 / 电梯 / 楼梯——与空铁站同一套；idx=12 避开环岛线 0..11）
    buildTowers(sd0, 12, ang0, px0, pz0, scene);
    // 交互：闸机刷卡 + 站台站次表
    if (XF.game && XF.game.registerInteractable) {
      XF.game.registerInteractable({
        id: 'railgate_12', x: sd0.gateGate.x, z: sd0.gateGate.z, y: 6.2, r: 3.4, label: '刷卡进站 · ' + sd0.name,
        action: function () {
          var H = XF.ui.hud;
          if (sd0.gateOpen) { if (H) H.toast('闸机已经开了，上去吧'); return; }
          if (!XF.game.hasItem('trafficcard') && !XF.player.vacTicket) { if (H) H.toast('终端里没有交通卡——去购票中心买一张，或在 2F 站台自助售票机买信风号车票'); return; }
          sd0.gateOpen = true;
          sd0.gateCol.maxY = -5;
          [-0.835, 0, 0.835].forEach(function (fxc, ai) {
            sd0.gateFlapG.children[ai * 2].position.x = fxc - 0.62;
            sd0.gateFlapG.children[ai * 2 + 1].position.x = fxc + 0.62;
          });
          if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
          if (H) H.toast('滴——绿灯，闸翼抬起，请进站');
        }
      });
      XF.game.registerInteractable({
        id: 'vacstation_0', x: px0, z: pz0, y: T.PLAT_Y, r: 10.0, label: '站台服务 · 线路信息',
        action: function () {
          if (!XF.ui.hud.stationPanel) return;
          var etaNow = T.vacEta0();
          XF.ui.hud.stationPanel({
            title: sd0.name + ' · 站台服务',
            sub: '真空管道线：方岛 ⇄ 云上中转站。磁悬浮信风号停站约 22 秒，闸门与车门同步开启；列车运行中车厢为真空环境，请勿倚靠管壁。',
            rows: [
              { label: '下一班进站', desc: '真空管道线 · 开往 云上中转站', value: etaNow === 0 ? '已进站' : (etaNow > 0 ? '约 ' + etaNow + ' 秒' : '—'), active: true },
              { label: ' 信风号', desc: '全程约 34 秒 · 最高时速 360km/h', value: '磁悬浮' },
              { label: '服务中心', desc: '问询 / 购票 / 无障碍引导', value: '1F 站厅', onClick: function () { XF.ui.hud.closeStationPanel(); XF.ui.hud.toast('服务中心在 1F 站厅，售票机和闸机都在那边'); } }
            ]
          });
        }
      });
    }

    // ---------- 磁悬浮信风号（高铁级编组）----------
    // R95：抽成可复用工厂——方岛的真实信风号与云上中转站开场的教程信风号共用同一套真车（真实车窗/内饰/可走动）
    T._buildVacTrain = function (opts) {
      opts = opts || {};
      var NM = opts.name || '信风号 II', GN = opts.groupName || 'vac_train';
      var body = [0.95, 0.97, 0.99], glassC = [0.10, 0.22, 0.36], blue = [0.16, 0.45, 0.68], darkC = [0.22, 0.27, 0.32], cyan = [0.4, 0.92, 1];
      function cb(w, h, d, x, y, z, c) { return c ? colorBox(w, h, d, x, y, z, c) : colorBox(w, h, d, x, y, z, [1, 1, 1]); }
      function colorPlane(w, h, col) {
        var g = new THREE.PlaneGeometry(w, h), n = g.attributes.position.count, arr = new Float32Array(n * 3);
        for (var ci = 0; ci < n; ci++) { arr[ci * 3] = col[0]; arr[ci * 3 + 1] = col[1]; arr[ci * 3 + 2] = col[2]; }
        g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
        return g;
      }
      function sidePlane(sx, y0, y1, z0, z1, col) {
        var g = colorPlane(z1 - z0, y1 - y0, col);
        g.rotateY(sx > 0 ? Math.PI / 2 : -Math.PI / 2);
        g.translate(sx * 2.2, (y0 + y1) / 2, (z0 + z1) / 2);
        return g;
      }
      var DOOR_D = T.VAC.DOOR_D, DOOR_HW = 0.72;
      function segsNoDoor(a, b, pad) {
        var list = [], cur = a + 0.45, hi = b - 0.45;
        DOOR_D.forEach(function (d) {
          var g0 = d - DOOR_HW - pad, g1 = d + DOOR_HW + pad;
          if (g1 <= cur || g0 >= hi) return;
          if (Math.min(g0, hi) - cur > 0.5) list.push([cur, Math.min(g0, hi)]);
          cur = Math.max(cur, g1);
        });
        if (hi - cur > 0.5) list.push([cur, hi]);
        return list;
      }
      var geoms = [];
      // 车体四节：鼻 z 24..52 / 中1 2..26 / 中2 -22..2 / 尾 -46..-53.4；y 以车内地面为 0
      // 客室段只做单面外壳板（外侧可见、内侧剔除），车内才不会出现封堵黑板
      geoms.push(cb(4.2, 4.2, 3.5, 0, 0.95, 45.75, body));      // 鼻部一收
      geoms.push(cb(3.6, 3.7, 2.5, 0, 0.85, 48.75, body));      // 鼻部二收
      geoms.push(cb(2.6, 3.0, 2.0, 0, 0.6, 51, body));          // 鼻尖
      geoms.push(cb(4.2, 4.2, 3.5, 0, 0.95, -47.75, body));
      geoms.push(cb(3.6, 3.7, 2.5, 0, 0.85, -50.75, body));
      geoms.push(cb(2.8, 3.0, 1.5, 0, 0.6, -52.6, body));
      // R95：四节编组铰接位（-22 / 2 / 26）——外壳与玻璃带在这里断开，插入深色风挡（手风琴褶）
      var JOINTS = [-22, 2, 26];
      function cutJoints(list, j, hw) {
        var out = [];
        list.forEach(function (sg) {
          var cur = sg[0];
          for (var q = 0; q < j.length; q++) {
            var a = j[q] - hw, b = j[q] + hw;
            if (b <= cur || a >= sg[1]) continue;
            if (a - cur > 0.3) out.push([cur, a]);
            cur = Math.max(cur, b);
          }
          if (sg[1] - cur > 0.3) out.push([cur, sg[1]]);
        });
        return out;
      }
      // 观景玻璃带（在每扇门处断开，车门才看得见）+ 蓝腰线 + 窗间竖梃 + 窗上饰条 + 门框
      // R110：侧窗上下沿对齐车内窗洞（y 1.22..2.22），玻璃改成真透明清玻璃——从车里能直接看到玻璃管与海/云
      var WIN_B = 1.22, WIN_T = 2.22, WIN_H = WIN_T - WIN_B, WIN_C = (WIN_B + WIN_T) / 2;
      var sideSegs = cutJoints(segsNoDoor(-46, 44, 0), JOINTS, 0.78);
      var glassGeoms = [];
      [-1, 1].forEach(function (sx) {
        sideSegs.forEach(function (sg) {
          var len = sg[1] - sg[0], mid = (sg[0] + sg[1]) / 2;
          geoms.push(sidePlane(sx, -0.9, WIN_B, sg[0], sg[1], body));           // 窗下外蒙皮
          geoms.push(sidePlane(sx, WIN_T, 3.2, sg[0], sg[1], body));            // 窗上外蒙皮
          glassGeoms.push(cb(0.05, WIN_H, len, sx * 2.2, WIN_C, mid, [1, 1, 1])); // 侧窗玻璃（真透明）
          geoms.push(cb(0.10, 0.08, len, sx * 2.225, WIN_B, mid, body));        // 窗下饰条
          geoms.push(cb(0.10, 0.07, len, sx * 2.225, WIN_T, mid, body));        // 窗上饰条
          geoms.push(cb(0.05, 0.09, len, sx * 2.225, WIN_B - 0.11, mid, blue)); // 窗下蓝线
          var nW = Math.max(1, Math.round(len / 2.0));
          for (var wi = 1; wi < nW; wi++) {
            geoms.push(cb(0.10, WIN_H, 0.10, sx * 2.225, WIN_C, sg[0] + 0.06 + (len - 0.12) * (wi / nW), body));
          }
        });
        // 车窗上沿蓝线：按车厢分段（在铰接位断开）
        [[-46, -22.78], [-21.22, 1.22], [2.78, 25.22], [26.78, 44]].forEach(function (cs) {
          geoms.push(cb(0.05, 0.06, cs[1] - cs[0], sx * 2.225, WIN_T + 0.16, (cs[0] + cs[1]) / 2, blue));
        });
        geoms.push(sidePlane(sx, -0.9, 3.2, -46, -45.55, body));               // 尾端补面
        geoms.push(sidePlane(sx, -0.9, 3.2, 43.55, 44, body));                 // 鼻端补面
      });
      // 车厢铰接风挡：深色手风琴褶 + 两端车体端框（白色）
      JOINTS.forEach(function (jz) {
        geoms.push(cb(4.28, 4.42, 1.58, 0, 1.01, jz, darkC));
        [-0.56, -0.28, 0, 0.28, 0.56].forEach(function (o) { geoms.push(cb(4.38, 4.34, 0.13, 0, 1.01, jz + o, [0.12, 0.15, 0.18])); });
        [-0.82, 0.82].forEach(function (o) { geoms.push(cb(4.48, 4.46, 0.14, 0, 0.99, jz + o, body)); });
        // 风挡内侧挡板（从车内透过被断开的窗带看出去是深色风挡，而不是直接漏景；中间过道不挡）
        [-1, 1].forEach(function (sx) { geoms.push(cb(0.07, 4.3, 1.58, sx * 2.12, 1.01, jz, [0.10, 0.13, 0.16])); });
        geoms.push(cb(4.3, 0.1, 1.58, 0, 0.28, jz, [0.10, 0.13, 0.16]));
      });
      // 前后挡风
      geoms.push(cb(3.2, 1.4, 0.3, 0, 2.3, 50.6, glassC));
      geoms.push(cb(3.0, 1.4, 0.3, 0, 2.3, -53, glassC));
      // 蓝腰线 + 车顶分缝 + 悬浮裙板 + 导向翼
      [[-46, -22.78], [-21.22, 1.22], [2.78, 25.22], [26.78, 44]].forEach(function (cs) {  // 蓝腰线按车厢分段
        geoms.push(cb(4.44, 0.44, cs[1] - cs[0], 0, -0.50, (cs[0] + cs[1]) / 2, blue));
      });
      geoms.push(cb(4.3, 0.06, 90, 0, 3.23, -1, body));
      geoms.push(cb(4.46, 0.50, 98, 0, -1.10, 0, darkC));
      geoms.push(cb(3.4, 0.55, 6, 0, -1.0, 48.5, darkC));
      geoms.push(cb(3.4, 0.55, 6, 0, -1.0, -50.5, darkC));
      [[1, 49.5], [-1, 49.5], [1, -51.5], [-1, -51.5]].forEach(function (wf) {
        var wing = cb(1.1, 0.09, 3.2, wf[0] * 2.0, -0.7, wf[1], darkC);
        wing.rotateZ(wf[0] * 0.38); geoms.push(wing);
      });
      // 门框（固定框，门叶滑开时露出；门楣一直封到车顶）
      DOOR_D.forEach(function (dz) {
        [-1, 1].forEach(function (sx) {
          [-1, 1].forEach(function (s2) { geoms.push(cb(0.16, 2.66, 0.10, sx * 2.2, 1.33, dz + s2 * 0.73, [0.62, 0.7, 0.76])); });
          geoms.push(cb(0.16, 0.14, 1.66, sx * 2.2, 2.73, dz, [0.62, 0.7, 0.76]));
          geoms.push(cb(0.10, 0.44, 1.48, sx * 2.2, 3.0, dz, body));
          // 门洞侧衬与门楣衬（填掉内壁到外蒙皮之间的夹层）
          [-1, 1].forEach(function (s2) { geoms.push(cb(0.26, 2.66, 0.10, sx * 2.04, 1.33, dz + s2 * 0.73, [0.62, 0.7, 0.76])); });
          geoms.push(cb(0.26, 0.12, 1.56, sx * 2.04, 2.67, dz, [0.62, 0.7, 0.76]));
          geoms.push(cb(0.34, 0.06, 1.44, sx * 2.05, 0.13, dz, [0.62, 0.7, 0.76]));
        });
      });
      var shell = new THREE.Mesh(U.mergeGeoms(geoms), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.55 }));
      shell.castShadow = true; shell.name = GN + '_shell';
      var grp = new THREE.Group(); grp.name = GN;
      grp.add(shell);
      // 侧窗玻璃（R110：真透明清玻璃，里外都能看穿玻璃管和外面的海/云）
      var vacGlassMat = new THREE.MeshStandardMaterial({ color: 0xaed6ec, transparent: true, opacity: 0.13, roughness: 0.04, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
      var glassBand = new THREE.Mesh(U.mergeGeoms(glassGeoms), vacGlassMat);
      glassBand.name = GN + '_glass'; glassBand.renderOrder = 2; grp.add(glassBand);
      // 悬浮光缝 + 头尾灯（青色光缝在车底两侧，头灯暖白、尾灯红）
      var glowGeoms = [
        cb(0.22, 0.06, 98, 2.28, -1.32, 0, cyan), cb(0.22, 0.06, 98, -2.28, -1.32, 0, cyan),
        cb(0.44, 0.15, 0.06, 0.8, 0.12, 52.03, [1, 0.95, 0.8]), cb(0.44, 0.15, 0.06, -0.8, 0.12, 52.03, [1, 0.95, 0.8]),
        cb(0.4, 0.13, 0.06, 0.8, 0.12, -53.38, [1, 0.25, 0.18]), cb(0.4, 0.13, 0.06, -0.8, 0.12, -53.38, [1, 0.25, 0.18])
      ];
      var glowM = new THREE.Mesh(U.mergeGeoms(glowGeoms), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
      glowM.name = GN + '_glow'; grp.add(glowM);
      // 车门（每节两侧 2 组；门叶动画：向两侧滑开）
      var leaves = [];
      function buildLeafGeom(sx) {
        // R110：门叶挖出真窗洞（上下板 + 两侧门梃），窗里嵌透明玻璃（单独网格作为门叶子物体）
        var gs = [];
        gs.push(cb(0.09, 1.50, 0.66, 0, -0.53, 0, [0.86, 0.9, 0.94]));       // 窗下门板
        gs.push(cb(0.09, 0.40, 0.66, 0, 1.08, 0, [0.86, 0.9, 0.94]));        // 窗上门板
        gs.push(cb(0.09, 0.66, 0.12, 0, 0.55, 0.27, [0.82, 0.87, 0.92]));    // 左门梃
        gs.push(cb(0.09, 0.66, 0.12, 0, 0.55, -0.27, [0.82, 0.87, 0.92]));   // 右门梃
        gs.push(cb(0.02, 0.20, 0.66, sx * 0.05, -0.86, 0, blue));            // 门板蓝带
        gs.push(cb(0.03, 0.04, 0.5, sx * 0.06, 0.90, 0, [0.78, 0.84, 0.9])); // 门窗上沿
        return U.mergeGeoms(gs);
      }
      var leafGeoR = buildLeafGeom(1), leafGeoL = buildLeafGeom(-1);
      var leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.4 });
      var leafGlassGeo = new THREE.BoxGeometry(0.018, 0.64, 0.40);
      DOOR_D.forEach(function (dz) {
        [-1, 1].forEach(function (sx) {
          [-1, 1].forEach(function (ld) {
            var leaf = new THREE.Mesh(sx > 0 ? leafGeoR : leafGeoL, leafMat);
            leaf.position.set(sx * 2.21, 1.38, dz + ld * 0.34);
            leaf.userData.bz = dz + ld * 0.34; leaf.userData.dir = ld; leaf.userData.side = sx;
            leaf.name = GN + '_door_leaf';
            var lg = new THREE.Mesh(leafGlassGeo, vacGlassMat); lg.position.set(0, 0.55, 0); lg.renderOrder = 2;
            leaf.add(lg);
            grp.add(leaf); leaves.push(leaf);
          });
        });
      });

      // ---------- 内饰（可走动客室）----------
      var ig = [];
      // R110：木质内饰——橡木地板/墙裙/窗框/吊顶木梁 + 米白墙面 + 焦糖棕座椅（告别塑料蓝白）
      var floorC = [0.40, 0.27, 0.15], aisleC = [0.30, 0.20, 0.12], seatC = [0.33, 0.21, 0.13], seatHi = [0.47, 0.30, 0.17],
        dark2 = [0.24, 0.16, 0.10], grabC = [0.62, 0.44, 0.26], wallC = [0.94, 0.90, 0.82], ceilC = [0.76, 0.58, 0.37], trimC = [0.47, 0.30, 0.16], blue2 = [0.82, 0.64, 0.34];
      var woodC = [0.62, 0.42, 0.24], woodHi = [0.76, 0.54, 0.32], benchC = [0.24, 0.33, 0.25];
      var IX = 1.96, Z0 = -46.1, Z1 = 44.1, IN_LEN = Z1 - Z0, IN_MID = (Z0 + Z1) / 2;
      // 程序化木纹贴图（竖向木纹 + 板缝）+ 按米缩放 UV 的木纹盒工具
      function woodTexture(base, dark, light, seam) {
        var cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
        var cx2 = cv.getContext('2d');
        cx2.fillStyle = base; cx2.fillRect(0, 0, 256, 256);
        var rr = U.rng(7311), i, yy, xx;
        for (i = 0; i < 110; i++) {
          cx2.strokeStyle = (rr() < 0.55) ? dark : light;
          cx2.globalAlpha = 0.05 + rr() * 0.13;
          cx2.lineWidth = 0.6 + rr() * 2.4;
          cx2.beginPath();
          xx = rr() * 256; yy = 0; cx2.moveTo(xx, yy);
          while (yy < 256) { yy += 14 + rr() * 10; xx += (rr() - 0.5) * 4; cx2.lineTo(xx, yy); }
          cx2.stroke();
        }
        cx2.globalAlpha = 1;
        if (seam) { cx2.fillStyle = 'rgba(28,14,4,0.34)'; for (var s = 0; s < 256; s += seam) cx2.fillRect(s, 0, 1.6, 256); }
        var t = U.tex(cv); t.anisotropy = 8; return t;
      }
      var woodT = woodTexture('#a9763f', '#6d4620', '#c9975c', 64);
      function wuv(g, w, h, d) {
        var uv = g.attributes.uv, sc = 1 / 0.9;
        for (var ui = 0; ui < uv.count; ui++) {
          var face = Math.floor(ui / 4), u = uv.getX(ui), v = uv.getY(ui);
          if (face === 2 || face === 3) uv.setXY(ui, u * w * sc, v * d * sc);
          else if (face === 0 || face === 1) uv.setXY(ui, u * d * sc, v * h * sc);
          else uv.setXY(ui, u * w * sc, v * h * sc);
        }
        return g;
      }
      var woodGeoms = [];
      function wb(w, h, d, x, y, z) {
        var g = wuv(new THREE.BoxGeometry(w, h, d), w, h, d);
        g.translate(x, y, z); woodGeoms.push(g); return g;
      }
      // 地板（顶面 y=0.10）+ 中央过道 + 门前金属门槛
      ig.push(cb(4.0, 0.1, IN_LEN + 1.0, 0, 0.05, IN_MID, floorC));
      ig.push(cb(1.5, 0.014, IN_LEN - 2.4, 0, 0.107, IN_MID, aisleC));
      [-0.78, 0.78].forEach(function (ex) { ig.push(cb(0.05, 0.016, IN_LEN - 2.4, ex, 0.108, IN_MID, trimC)); });
      wb(3.90, 0.012, IN_LEN - 0.1, 0, 0.104, IN_MID);   // 木地板（沿车长方向的拼花橡木）
      DOOR_D.forEach(function (dz) {
        [-1, 1].forEach(function (sx) { ig.push(cb(0.42, 0.02, 1.42, sx * 1.93, 0.11, dz, trimC)); });
      });
      // 侧墙：下段墙裙（门洞处断开）+ 窗台 + 窗上墙 + 窗间立柱 + 门套
      [-1, 1].forEach(function (sx) {
        segsNoDoor(Z0, Z1, 0.06).forEach(function (sg) {
          var len = sg[1] - sg[0], mid = (sg[0] + sg[1]) / 2;
          ig.push(cb(0.09, 1.02, len, sx * IX, 0.61, mid, wallC));            // 墙裙 0.10..1.12
          wb(0.024, 1.0, len - 0.04, sx * 1.902, 0.62, mid);                  // 橡木护墙板（真木纹）
          ig.push(cb(0.102, 0.06, len, sx * (IX - 0.01), 1.13, mid, seatC));  // 墙裙压条
          ig.push(cb(0.016, 0.1, len, sx * (IX - 0.056), 0.42, mid, blue2));  // 黄铜饰带
          wb(0.03, 0.10, len - 0.04, sx * 1.898, 2.56, mid);                  // 窗上木饰条（檐口）
          ig.push(cb(0.13, 0.1, len, sx * 1.93, 1.17, mid, trimC));           // 窗台 1.12..1.22
          ig.push(cb(0.09, 0.50, len, sx * IX, 2.47, mid, wallC));            // 窗上墙 2.22..2.72
          ig.push(cb(0.102, 0.05, len, sx * (IX - 0.01), 2.245, mid, trimC)); // 窗楣压条
          // 窗间立柱
          var nP = Math.max(1, Math.round(len / 2.0));
          for (var pi = 0; pi <= nP; pi++) {
            var mz = sg[0] + 0.06 + (len - 0.12) * (pi / nP);
            ig.push(cb(0.11, 1.0, pi === 0 || pi === nP ? 0.12 : 0.09, sx * 1.92, 1.73, mz, trimC));
          }
        });
        DOOR_D.forEach(function (dz) {
          [-1, 1].forEach(function (s2) { ig.push(cb(0.12, 2.6, 0.12, sx * 1.90, 1.4, dz + s2 * 0.78, trimC)); });
          ig.push(cb(0.12, 0.1, 1.7, sx * 1.90, 2.67, dz, dark2));
          [-1, 1].forEach(function (s2) { ig.push(cylC(0.028, 0.028, 2.4, 8, sx * 1.70, 1.35, dz + s2 * 0.97, grabC)); });
        });
      });
      // 内顶（底面 y=2.72）+ 跌级 + 行李架 + 扶手
      ig.push(cb(4.0, 0.08, IN_LEN + 1.0, 0, 2.76, IN_MID, ceilC));
      ig.push(cb(0.42, 0.1, IN_LEN - 2.0, 0, 2.67, IN_MID, [0.64, 0.46, 0.28]));
      [-1, 1].forEach(function (sx) {
        ig.push(cb(0.34, 0.12, IN_LEN - 2.0, sx * 1.80, 2.66, IN_MID, [0.72, 0.53, 0.33]));
        segsNoDoor(Z0, Z1, 0.5).forEach(function (sg) {
          var len = sg[1] - sg[0], mid = (sg[0] + sg[1]) / 2;
          ig.push(cb(0.56, 0.05, len, sx * 1.66, 2.30, mid, grabC));       // 行李架板
          ig.push(cb(0.05, 0.12, len, sx * 1.38, 2.35, mid, grabC));       // 前沿挡条
          ig.push(cb(0.06, 0.04, len, sx * 1.36, 2.14, mid, grabC));       // 下方扶手横杆
        });
        for (var bz = -42; bz <= 42; bz += 6) ig.push(cb(0.5, 0.06, 0.08, sx * 1.7, 2.26, bz, trimC));
      });
      // 车顶横向木梁（每 4.5m 一道）+ 纵向木压条，强化木质车厢顶
      for (var tb = -43.5; tb <= 43.5; tb += 4.5) ig.push(cb(2.96, 0.08, 0.14, 0, 2.66, tb, trimC));
      [-1, 1].forEach(function (sx) { ig.push(cb(0.10, 0.09, IN_LEN - 2.0, sx * 1.52, 2.66, IN_MID, trimC)); });
      // 座椅排（每 2m 一排，2+2；靠近车门的排位让开；中段朝车头，尾节反向）
      // R107：编组功能化——头节+1 节为普通客室，第 3 节=游戏车（街机/抓娃娃），第 4 节=餐车（云海小厨）
      var rows = [];
      [34, 36, 38, 40].forEach(function (z) { rows.push([z, 1]); });
      for (var rz = 5; rz <= 23; rz += 2) rows.push([rz, 1]);
      rows = rows.filter(function (row) { return !DOOR_D.some(function (d) { return Math.abs(row[0] - d) < 2.1; }); });
      var seats = [];
      rows.forEach(function (row) {
        var zz = row[0], f = row[1];
        [-1.05, 1.05].forEach(function (sx) {
          [-0.52, 0.52].forEach(function (oz) {
            var sz2 = zz + oz, bz2 = sz2 - f * 0.27;
            ig.push(cb(0.46, 0.30, 0.42, sx, 0.25, sz2, darkC));                   // 座盆底架
            ig.push(cb(0.52, 0.10, 0.54, sx, 0.44, sz2, seatC));                   // 座垫下沿
            ig.push(cb(0.54, 0.09, 0.54, sx, 0.53, sz2, seatHi));                  // 座垫
            ig.push(cb(0.52, 0.64, 0.10, sx, 0.86, bz2, seatC));                   // 靠背
            ig.push(cb(0.54, 0.50, 0.06, sx, 0.83, bz2 - f * 0.06, seatHi));       // 靠背壳
            ig.push(cb(0.42, 0.16, 0.08, sx, 1.22, bz2 - f * 0.02, [0.95, 0.91, 0.82])); // 头枕（米白布套）
            // 小桌板（收起贴在前排椅背，木纹色）+ 椅背袋 + 杂志/安全须知
            ig.push(cb(0.40, 0.30, 0.03, sx, 0.93, bz2 - f * 0.12, woodHi));
            ig.push(cb(0.42, 0.04, 0.05, sx, 1.10, bz2 - f * 0.12, trimC));
            ig.push(cb(0.34, 0.17, 0.035, sx, 0.62, bz2 - f * 0.105, [0.28, 0.22, 0.17]));
            ig.push(cb(0.24, 0.11, 0.02, sx, 0.68, bz2 - f * 0.13, [0.93, 0.92, 0.86]));
            [-1, 1].forEach(function (ax) {
              ig.push(cb(0.07, 0.06, 0.42, sx + ax * 0.29, 0.66, sz2, dark2));     // 扶手
              ig.push(cb(0.05, 0.30, 0.08, sx + ax * 0.29, 0.50, sz2 - f * 0.14, dark2));
            });
            seats.push({ x: sx, z: sz2, y: 0.54, yaw: f > 0 ? 0 : Math.PI });
          });
        });
      });
      // ===== 餐车（第 4 节 z -46..-22）：卡座餐桌 + 吧台 + 暖光 =====
      [-40, -36, -32, -28].forEach(function (tz) {
        [-1.28, 1.28].forEach(function (tx) {
          ig.push(cb(0.92, 0.07, 1.12, tx, 0.80, tz, woodHi));               // 餐桌
          ig.push(cb(0.14, 0.66, 0.14, tx, 0.40, tz, dark2));                // 桌腿
          ig.push(cb(0.80, 0.14, 0.90, tx, 0.88, tz, [0.96, 0.93, 0.86]));   // 桌布/餐垫
          ig.push(cb(0.24, 0.2, 0.24, tx - 0.18, 0.98, tz - 0.22, [0.85, 0.9, 0.95])); // 餐具/杯
          ig.push(cb(0.16, 0.12, 0.16, tx + 0.2, 0.94, tz + 0.2, [0.95, 0.72, 0.32]));
          [-0.86, 0.86].forEach(function (dz) {
            ig.push(cb(0.86, 0.12, 0.52, tx, 0.50, tz + dz, benchC));        // 卡座坐垫
            ig.push(cb(0.86, 0.34, 0.10, tx, 0.50, tz + dz + (dz < 0 ? -0.24 : 0.24), benchC));
            ig.push(cb(0.86, 0.60, 0.10, tx, 0.86, tz + dz + (dz < 0 ? -0.26 : 0.26), benchC));
            seats.push({ x: tx, z: tz + dz, y: 0.54, yaw: dz < 0 ? 0 : Math.PI });
          });
        });
      });
      // 餐车吧台（靠 z=-44 端）：柜台 + 咖啡机 + 保温柜 + 菜单灯箱
      ig.push(cb(2.6, 0.95, 0.6, 0, 0.48, -44.2, woodC));
      ig.push(cb(2.72, 0.08, 0.72, 0, 0.99, -44.2, [0.94, 0.9, 0.82]));
      wb(2.6, 0.74, 0.025, 0, 0.47, -43.885);   // 吧台正面木饰板（真木纹）
      wb(2.74, 0.03, 0.74, 0, 1.035, -44.2);    // 吧台台面木纹
      ig.push(cb(0.5, 0.62, 0.42, -0.8, 1.34, -44.2, [0.2, 0.22, 0.26]));    // 咖啡机
      ig.push(cb(0.9, 0.5, 0.42, 0.55, 1.28, -44.2, [0.95, 0.82, 0.55]));    // 保温餐柜
      // ===== 游戏车（第 3 节 z -22..2）：街机柜 ×4 + 抓娃娃机 ×2 + 圆凳 =====
      [-18.2, -13.6, -8.4, -3.8].forEach(function (az, ai) {
        [-1, 1].forEach(function (sg) {
          var cx5 = sg * 1.52, scr = ai % 2 ? [1.0, 0.36, 0.72] : [0.32, 0.86, 1.0];
          ig.push(cb(0.64, 1.72, 0.86, cx5, 0.86, az, [0.16, 0.18, 0.26]));   // 机柜
          ig.push(cb(0.66, 0.28, 0.88, cx5, 1.80, az, scr));                 // 顶灯箱
          ig.push(cb(0.05, 0.42, 0.62, cx5 - sg * 0.33, 1.34, az, scr));     // 屏幕（朝过道）
          ig.push(cb(0.34, 0.07, 0.62, cx5 - sg * 0.46, 1.0, az, [0.9, 0.9, 0.95])); // 操作台
          ig.push(cb(0.08, 0.16, 0.08, cx5 - sg * 0.48, 1.1, az - 0.14, [1, 0.3, 0.3])); // 摇杆
          ig.push(cb(0.08, 0.08, 0.08, cx5 - sg * 0.48, 1.07, az + 0.16, [1, 0.86, 0.3]));
          ig.push(cb(0.46, 0.08, 0.46, cx5 - sg * 0.72, 0.5, az, [0.82, 0.3, 0.42]));    // 圆凳
          ig.push(cb(0.12, 0.46, 0.12, cx5 - sg * 0.72, 0.24, az, dark2));
          seats.push({ x: cx5 - sg * 0.72, z: az, y: 0.54, yaw: sg > 0 ? Math.PI / 2 : -Math.PI / 2 });
        });
      });
      [-20.4, -0.8].forEach(function (cz4) {
        ig.push(cb(0.82, 1.85, 0.72, -1.4, 0.92, cz4, [0.94, 0.55, 0.72]));     // 抓娃娃机
        ig.push(cb(0.5, 0.74, 0.06, -1.4, 1.28, cz4 + 0.37, [0.72, 0.9, 1.0]));
        ig.push(cb(0.84, 0.22, 0.74, -1.4, 1.9, cz4, [1, 0.86, 0.3]));
        ig.push(cb(0.5, 1.7, 0.5, 1.5, 0.85, cz4, [0.24, 0.6, 0.9]));           // 饮料/周边柜
        ig.push(cb(0.46, 0.5, 0.06, 1.5, 1.2, cz4 - 0.26, [0.9, 0.95, 1.0]));
      });
      // 节间过道门拱（三处，接到内壁与内顶）
      var archC = [0.42, 0.48, 0.56], archHi = [0.56, 0.62, 0.69];
      [26, 2, -22].forEach(function (gz) {
        ig.push(cb(0.18, 2.6, 0.42, 1.86, 1.4, gz, archC));
        ig.push(cb(0.18, 2.6, 0.42, -1.86, 1.4, gz, archC));
        ig.push(cb(3.88, 0.30, 0.42, 0, 2.57, gz, archC));
        ig.push(cb(3.6, 0.08, 0.46, 0, 2.71, gz, archHi));
      });
      // 驾驶区隔断（车头 z=44 / 车尾 z=-46）：两侧壁板 + 门楣 + 驾驶室门
      [44, -46].forEach(function (pz4) {
        var f = pz4 > 0 ? -1 : 1;
        [-1, 1].forEach(function (sx) { ig.push(cb(1.56, 2.6, 0.12, sx * 1.16, 1.4, pz4, wallC)); });
        ig.push(cb(0.86, 0.62, 0.12, 0, 2.39, pz4, wallC));
        ig.push(cb(0.84, 1.98, 0.06, 0, 1.09, pz4 + f * 0.05, trimC));
        ig.push(cb(0.5, 0.42, 0.03, 0, 1.55, pz4 + f * 0.09, glassC));
        ig.push(cb(0.98, 0.06, 0.16, 0, 2.72, pz4, dark2));
      });
      // 吊挂电子屏外壳（屏幕贴图在灯带之后贴）
      var hangSigns = [[33, 'B'], [12, 'A'], [-10, 'G'], [-35, 'D']];
      hangSigns.forEach(function (hs) {
        ig.push(cb(1.36, 0.28, 0.08, 0, 2.46, hs[0], dark2));
        [-0.52, 0.52].forEach(function (hx) { ig.push(cb(0.04, 0.14, 0.04, hx, 2.66, hs[0], dark2)); });
      });
      var inner = new THREE.Mesh(U.mergeGeoms(ig), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08 }));
      inner.name = GN + '_inner';
      grp.add(inner);
      // 真木纹层（地板 / 护墙板 / 檐口 / 吧台）——独立贴图网格，比纯色更暖更有木质感
      var woodMesh = new THREE.Mesh(U.mergeGeoms(woodGeoms), new THREE.MeshStandardMaterial({ map: woodT, roughness: 0.56, metalness: 0.04 }));
      woodMesh.name = GN + '_wood'; grp.add(woodMesh);
      // 车内灯带 + 氛围灯（自发光，不参与光照）
      var lightGeoms = [];
      [-1, 1].forEach(function (sx) {
        lightGeoms.push(cb(0.26, 0.02, IN_LEN - 3, sx * 1.05, 2.705, IN_MID, [1, 0.96, 0.86]));
        lightGeoms.push(cb(0.03, 0.04, IN_LEN - 2, sx * 1.9, 2.63, IN_MID, [0.5, 0.9, 1]));
      });
      [-35, -23, -11, 1, 13, 25, 37].forEach(function (lz) { lightGeoms.push(cb(0.9, 0.02, 0.5, 0, 2.695, lz, [1, 0.97, 0.9])); });
      // 餐车暖光带 / 游戏车霓虹灯带（自发光）
      [-1, 1].forEach(function (sx2) {
        lightGeoms.push(cb(0.04, 0.04, 18, sx2 * 1.86, 2.56, -34, [1, 0.72, 0.36]));
        lightGeoms.push(cb(0.04, 0.04, 18, sx2 * 1.86, 2.56, -10, sx2 > 0 ? [1, 0.36, 0.8] : [0.36, 0.88, 1]));
      });
      lightGeoms.push(cb(0.04, 0.04, 17, 0, 2.6, -34, [1, 0.8, 0.5]));
      lightGeoms.push(cb(0.04, 0.04, 17, 0, 2.6, -10, [0.7, 0.5, 1]));
      var lightM = new THREE.Mesh(U.mergeGeoms(lightGeoms), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
      lightM.name = GN + '_light'; grp.add(lightM);
      // 车内外铭牌 / 车内吊挂电子屏 / 车头尾铭牌
      var npTex0 = M.textTexture(NM + ' · 真空管道列车', { w: 768, h: 112, bg: '#f7fbfd', fg: '#1d6f8c', size: 46 });
      var hATex = M.textTexture(NM + ' · 真空管道线　方岛 ⇄ 云上', { w: 768, h: 128, bg: '#0d3550', fg: '#eaf8ff', size: 42 });
      var hBTex = M.textTexture('下一站 · 云上中转站', { w: 768, h: 128, bg: '#0d3550', fg: '#eaf8ff', size: 48 });
      var hCTex = M.textTexture('下一站 · 方岛中央车站', { w: 768, h: 128, bg: '#0d3550', fg: '#eaf8ff', size: 44 });
      var hGTex = M.textTexture('游戏车 · GAME CAR　街机 / 抓娃娃', { w: 768, h: 128, bg: '#3a1048', fg: '#ffd8f4', size: 44 });
      var hDTex = M.textTexture('餐车 · DINING CAR　云海小厨 · 咖啡 / 便当', { w: 768, h: 128, bg: '#4a2a10', fg: '#ffe9c2', size: 42 });
      function addPlane(w, h, x, y, z, ry, tex) {
        var p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        p.position.set(x, y, z); p.rotation.y = ry; grp.add(p); return p;
      }
      [[38, 0], [14, 0], [-10, 0], [-34, 0]].forEach(function (np) {
        addPlane(3.4, 0.5, 2.207, 0.78, np[0], Math.PI / 2, npTex0);
        addPlane(3.4, 0.5, -2.207, 0.78, np[0], -Math.PI / 2, npTex0);
      });
      addPlane(1.6, 0.42, 0, 0.78, 52.03, 0, npTex0);
      addPlane(1.6, 0.42, 0, 0.78, -53.39, Math.PI, npTex0);
      var hTexMap = { A: hATex, B: hBTex, C: hCTex, G: hGTex, D: hDTex };
      hangSigns.forEach(function (hs) {
        var tx = hTexMap[hs[1]];
        addPlane(1.24, 0.21, 0, 2.46, hs[0] + 0.043, 0, tx);
        addPlane(1.24, 0.21, 0, 2.46, hs[0] - 0.043, Math.PI, tx);
      });
      return { group: grp, leaves: leaves, seats: seats };
    };
    (function () {
      var mt = T._buildVacTrain();
      T.vacTrain = mt.group; T.vacLeaves = mt.leaves; T.vacSeats = mt.seats;
      T.vacTrain.rotation.order = 'YXZ';
      scene.add(T.vacTrain);
      // 停在方岛端发车
      T.vacTrain.position.set(pts[0][0], pts[0][1] - T.VAC.FLOOR, pts[0][2]);
      T.vacTrain.rotation.y = ang0;
    })();

    // ---------- 云上端报时屏（挂 skyset）----------
    var cv1 = document.createElement('canvas'); cv1.width = 512; cv1.height = 128;
    T.vacEta1Cv = cv1; T.vacEta1Tex = new THREE.CanvasTexture(cv1);
    if ('colorSpace' in T.vacEta1Tex && THREE.SRGBColorSpace) T.vacEta1Tex.colorSpace = THREE.SRGBColorSpace;
    T.vacEta1Txt = '';

    // ---------- 注册 transport 线路（真实乘坐）----------
    var RT = XF.transport;
    if (RT && RT.routes) {
      T.vacRoute = {
        id: 'vac', kind: 'vac', name: '信风号', nameA: '方岛中央车站·真空管道站台', nameB: '云上中转站',
        A: { x: px0, y: T.PLAT_Y, z: pz0, wx: px0, wy: T.PLAT_Y, wz: pz0 },
        B: { x: SKY.x + 90, y: SKY.y + 6.6, z: SKY.z + 35.5, wx: SKY.x + 90, wy: SKY.y + 6.6, wz: SKY.z + 35.5 },
        // R76：全程 68s + 停 30s 太长，等一趟车像卡死；收到 34s 跑完、停 22s，站台等车期间门保持开启（见 transport.js waitHere）
        dur: 34, dwellDur: 22, state: 'dwell', at: 0, dir: 1, dwellT: 10, moveT: 0, waitT: 0, t: 0,
        cabin: T.vacTrain, bl: 46, bw: 1.6, floorY: 0.1, yaw: ang0,
        doorZones: (function () {
          function mk(ds, lx) { return ds.map(function (d) { return { lz: d, side: lx }; }); }
          return { 0: mk(T.VAC.DOOR_D, 1), 1: mk(T.VAC.V1_D, 1) };
        })(),
        seats: T.vacSeats,
        arrive: {
          0: function () { var P2 = XF.player; if (XF.game && XF.game.setSkyZone) XF.game.setSkyZone(false); if (P2) P2.teleport(px0, T.PLAT_Y + 0.06, pz0 + 1.2, ang0 + Math.PI, true); if (XF.ui.hud) XF.ui.hud.toast('已抵达「' + T.vacRoute.nameA + '」· 走北侧连廊前往方岛中央车站 / 乘电梯下到 1F 站厅'); if (XF.game && XF.game.rideNotify) XF.game.rideNotify('真空管道列车 · 已抵达', '已抵达「' + T.vacRoute.nameA + '」· 走北侧连廊前往方岛中央车站', { app: 'taxi', icon: '🚄' }); },
          1: function () { var P2 = XF.player; if (XF.game && XF.game.setSkyZone) XF.game.setSkyZone(true); if (P2) P2.teleport(SKY.x + 90, SKY.y + 6.66, SKY.z + 35.5, Math.PI / 2, true); if (XF.ui.hud) XF.ui.hud.toast('已抵达「' + T.vacRoute.nameB + '」· 欢迎来到云上中转站'); if (XF.game && XF.game.rideNotify) XF.game.rideNotify('真空管道列车 · 已抵达', '已抵达「' + T.vacRoute.nameB + '」· 欢迎来到云上中转站', { app: 'taxi', icon: '🚄' }); }
        }
      };
      RT.routes.vac = T.vacRoute;
      // R58：信风号正常购票乘车——方岛站台 & 云上中转站各一台自助售票机（20 方币/单程，出站作废）
      if (XF.game && XF.game.registerInteractable) {
        var buyVacTicket = function () {
          var P = XF.player; if (!P) return;
          if (P.vacTicket) { if (XF.ui.hud) XF.ui.hud.toast('已持有信风号车票，直接到站台候车即可（列车停靠约 22 秒）'); return; }
          if (XF.game.spend && !XF.game.spend(20)) { if (XF.ui.hud) XF.ui.hud.toast('方币不够了…信风号车票 20 方币'); return; }
          P.vacTicket = true;
          if (XF.ui.hud) XF.ui.hud.toast('🎫 已购买信风号车票（20 方币 · 方岛 ⇄ 云上中转站）——列车进站停稳后按 E 上车');
          if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
        };
        var twf = T.vacSd0 ? T.vacSd0.l2w(4.55, 31.2) : [px0 + 6, pz0 + 4];
        XF.game.registerInteractable({ id: 'vac_ticket_fang', x: twf[0], z: twf[1], y: T.PLAT_Y, r: 3.0, label: '🎫 自助售票机 · 信风号（20 方币）', action: buyVacTicket });
        XF.game.registerInteractable({ id: 'vac_ticket_sky', x: SKY.x + 80, z: SKY.z + 35.2, y: SKY.y + 6.6, r: 3.0, label: '🎫 自助售票机 · 信风号（20 方币）', action: buyVacTicket });
      }
    }
  };

  // 真空端报时文本
  T.vacEta0 = function () {
    var r = T.vacRoute; if (!r) return -1;
    return Math.round(XF.transport && XF.transport.etaTo ? XF.transport.etaTo(r, 0) : -1);
  };

  T.updateVac = function (dt) {
    var r = T.vacRoute;
    if (!r || !T.vacTrain) return;
    // ---- 门叶动画（停站开门，发车前 2.2s 收门）----
    var want = (r.state === 'dwell' && r.dwellT > 2.2) ? 1 : 0;
    var k0 = T.vacDoorK;
    T.vacDoorK = U.clamp(T.vacDoorK + (want ? dt * 1.3 : -dt * 1.7), 0, 1);
    var k = T.vacDoorK;
    if (k !== k0 || k > 0) {
      var v1 = T.VAC.V1_D;
      for (var li = 0; li < T.vacLeaves.length; li++) {
        var lf = T.vacLeaves[li];
        // 云上中转站只对位 6 组乘降口（V1_D）：其余两扇门（+31/+43）在云上端没有站台，保持关闭
        var dz = Math.round(lf.userData.bz - lf.userData.dir * 0.34);
        var lk = (r.at === 1 && v1.indexOf(dz) < 0) ? 0 : k;
        lf.position.z = lf.userData.bz + lf.userData.dir * lk * 0.78;
      }
    }
    // ---- 方岛端 PSD 联动 ----
    var sd0 = T.vacSd0;
    if (sd0 && sd0.psdLeaves) {
      if ((k > 0.02) !== sd0.psdOpen) {
        sd0.psdOpen = k > 0.02;
        if (sd0.psdCol) sd0.psdCol.maxY = sd0.psdOpen ? -5 : T.PLAT_Y + 1.6;
        if (sd0.psdOpen && XF.player && Math.hypot(XF.player.x - sd0.px, XF.player.z - sd0.pz) < 60 && XF.audio && XF.audio.ready) XF.audio.sfx('door');
      }
      for (var pi = 0; pi < sd0.psdLeaves.length; pi++) {
        var pl = sd0.psdLeaves[pi];
        pl.position.z = pl.userData.baseZ + pl.userData.dir * k * 1.05;
      }
    }
    // ---- 云上端廊桥门联动（T.vacBridgeLeaves / vacBridgeCols 由 buildSkySet 填充）----
    if (T.vacBridgeLeaves) {
      for (var bi = 0; bi < T.vacBridgeLeaves.length; bi++) {
        var bl = T.vacBridgeLeaves[bi];
        bl.position.z = bl.userData.bz + bl.userData.dir * k * 0.9;
      }
      for (var ci = 0; ci < (T.vacBridgeCols || []).length; ci++) {
        var bc = T.vacBridgeCols[ci];
        bc.maxY = (k > 0.3) ? -5 : bc._closedY;
      }
    }
    // ---- R95：三号站台 78 号登车门 PSD + 教程信风号门叶联动 ----
    // 序章里真实信风号不出现，由 prologueTick 的 T.skyPSDK 控制；正常游玩时跟随真实信风号（停靠云上端才开门）
    var proOn = !!(XF.game && XF.game.prologue && (XF.game.prologue.active || XF.game.prologue._riding));
    var kk = proOn ? (T.skyPSDK || 0) : k;
    if (T.skyBoardLeaves) {
      for (var si = 0; si < T.skyBoardLeaves.length; si++) {
        var slf = T.skyBoardLeaves[si];
        slf.position.x = slf.userData.bx + slf.userData.dir * kk * 1.32;
      }
    }
    if (T.skyBoardGate) T.skyBoardGate.maxY = (kk > 0.3) ? -5 : T.skyBoardGate._closedY;
    if (T.skyTrainLeaves && proOn) {
      var v1d = T.VAC.V1_D;
      for (var ti = 0; ti < T.skyTrainLeaves.length; ti++) {
        var tlf = T.skyTrainLeaves[ti];
        var dz2 = Math.round(tlf.userData.bz - tlf.userData.dir * 0.34);
        var lk2 = (v1d.indexOf(dz2) < 0) ? 0 : kk;
        tlf.position.z = tlf.userData.bz + tlf.userData.dir * lk2 * 0.78;
      }
    }
    // ---- 报时屏（0.8s 一次）----
    T._vacEtaT = (T._vacEtaT || 0) - dt;
    if (T._vacEtaT <= 0) {
      T._vacEtaT = 0.8;
      var txt0 = null, txt1 = null;
      if (r.state === 'dwell') {
        var leftS = Math.max(1, Math.ceil(r.dwellT));
        var dest = r.at === 0 ? '云上中转站' : '方岛中央车站';
        txt0 = txt1 = '● 已进站 · 开往 ' + dest + ' · 停靠 ' + leftS + 's';
      } else {
        var etaA = XF.transport && XF.transport.etaTo ? Math.round(XF.transport.etaTo(r, 0)) : -1;
        var etaB = XF.transport && XF.transport.etaTo ? Math.round(XF.transport.etaTo(r, 1)) : -1;
        txt0 = '信风号 · 下一班约 ' + (etaA > 0 ? etaA + ' 秒' : '—') + ' · 开往 云上中转站';
        txt1 = '信风号 · 下一班约 ' + (etaB > 0 ? etaB + ' 秒' : '—') + ' · 开往 方岛中央车站';
      }
      function drawEta(cv, tex, txt, sub) {
        if (!cv) return;
        var cx2 = cv.getContext('2d');
        cx2.fillStyle = '#0a2e40'; cx2.fillRect(0, 0, 512, 128);
        cx2.fillStyle = '#7ef0ff'; cx2.font = 'bold 40px "Microsoft YaHei",sans-serif';
        cx2.textAlign = 'center'; cx2.textBaseline = 'middle';
        cx2.fillText(txt.slice(0, 15), 256, 44);
        cx2.font = '28px "Microsoft YaHei",sans-serif';
        cx2.fillStyle = '#ffe9a8';
        cx2.fillText((txt.slice(15) || sub), 256, 96);
        tex.needsUpdate = true;
      }
      if (txt0 !== T.vacSd0.etaTxt) { T.vacSd0.etaTxt = txt0; drawEta(T.vacSd0.etaCv, T.vacSd0.etaTex, txt0, '真空管道线 · ' + T.vacSd0.name); }
      if (txt1 !== T.vacEta1Txt) { T.vacEta1Txt = txt1; drawEta(T.vacEta1Cv, T.vacEta1Tex, txt1, '真空管道线 · 云上中转站'); }
    }
    // ---- 开场静态信风号避让（正常游玩列车停云上端时藏掉道具车；序章进行中不藏）----
    if (T.skyTrain && T.skyTrain.visible && r.at === 1 && r.state === 'dwell' && !proOn) T.skyTrain.visible = false;
  };
  // ---------- 云上中转站（开场）----------
  // 小说第一章：巨大的水晶碗穹顶下是熙熙攘攘的售票大厅，大厅中央有一根全息投影柱，
  // 头顶纵横着真空管道；买完票过闸机，穿过通道就是候车口——一面巨大的透明弧形墙，
  // 墙外是真空管道、信风号和三号站台。
  T.SKY = { x: 3000, y: 320, z: 3000 };
  T.buildSkySet = function (scene) {
    var S = T.SKY, g = new THREE.Group(); g.name = 'skyset'; g.position.set(S.x, S.y, S.z);
    var local = [];             // 局部坐标下的碰撞盒（[x,z,w,d,minY,maxY,tag]）
    var B = { frame: new XF.world.Builder(), trim: new XF.world.Builder(), rail: new XF.world.Builder(), seat: new XF.world.Builder(), white: new XF.world.Builder(), dark: new XF.world.Builder() };
    function addBox(x, z, w, d, y0, y1, tag) { local.push([x, z, w, d, y0, y1, tag]); }

    // ================= 材质 =================
    function tex(canvas, rep) {
      var t = new THREE.CanvasTexture(canvas);
      if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
      if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
      if (rep) t.repeat.set(rep[0], rep[1]);
      return t;
    }
    // 地面：暖白大理石 + 深青石带，不再是一片惨白
    var floorCv = U.canvas(512, 512, function (ctx, w, h) {
      ctx.fillStyle = '#b8b1a2'; ctx.fillRect(0, 0, w, h);
      var r = U.rng(4211), n = 4, s = w / n;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) {
        var v = 202 + Math.floor(r() * 16);
        ctx.fillStyle = 'rgb(' + v + ',' + (v - 7) + ',' + (v - 20) + ')';
        ctx.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
        // 大理石纹：细、淡，只做一点点肌理
        ctx.strokeStyle = 'rgba(150,142,128,' + (0.16 + r() * 0.1) + ')'; ctx.lineWidth = 1;
        for (var k = 0; k < 3; k++) {
          ctx.beginPath();
          for (var x = 0; x <= s; x += 10) { var y = (k * 21 + x * 0.5 + Math.sin(x * 0.04 + k) * 12) % s; if (x === 0) ctx.moveTo(i * s + x, j * s + y); else ctx.lineTo(i * s + x, j * s + y); }
          ctx.stroke();
        }
      }
      // 深青石镶边
      ctx.strokeStyle = '#2f6b78'; ctx.lineWidth = 7;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.strokeStyle = 'rgba(26,58,68,0.55)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(0, 0, w, h);
    });
    var matFloor = new THREE.MeshStandardMaterial({ map: tex(floorCv, [21, 12]), color: 0x9d978c, roughness: 0.56, metalness: 0.04 });
    var matWall = new THREE.MeshStandardMaterial({ color: 0xd9d0bd, roughness: 0.72, metalness: 0.04, emissive: 0x6e6455, emissiveIntensity: 0.3 });
    var matWall2 = new THREE.MeshStandardMaterial({ color: 0xc6d4dc, roughness: 0.6, emissive: 0x6f8896, emissiveIntensity: 0.34 });
    var matTeal = new THREE.MeshStandardMaterial({ color: 0x1d6f8c, roughness: 0.4, metalness: 0.3, emissive: 0x0b3444, emissiveIntensity: 0.34 });
    var matBrass = new THREE.MeshStandardMaterial({ color: 0xc9a45c, roughness: 0.32, metalness: 0.75 });
    var matSteel = new THREE.MeshStandardMaterial({ color: 0xaebbc4, roughness: 0.35, metalness: 0.55 });
    var matDark = new THREE.MeshStandardMaterial({ color: 0x3b4a54, roughness: 0.55, metalness: 0.4 });
    var matGlass = new THREE.MeshStandardMaterial({ color: 0xbfe6f6, roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false });
    var matGlass2 = new THREE.MeshStandardMaterial({ color: 0x8fd4ec, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false });
    var matGlow = new THREE.MeshBasicMaterial({ color: 0x8fe6ff });
    var matGlowWarm = new THREE.MeshBasicMaterial({ color: 0xfff1cf });

    // ================= 地面 =================
    var floor = new THREE.Mesh(new THREE.BoxGeometry(170, 1.2, 94), matFloor);
    floor.position.y = -0.6; floor.receiveShadow = true; g.add(floor);
    addBox(0, 0, 170, 94, -1.6, 0, 'skyplatform');
    // 站台外缘压顶 + 灯带
    B.trim.box(170, 0.16, 1.2, 0, 0.03, 46.6);
    B.trim.box(170, 0.16, 1.2, 0, 0.03, -46.6);
    var edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(170.6, 0.1, 94.6), matGlow);
    edgeGlow.position.y = -0.18; edgeGlow.scale.z = 1.0; g.add(edgeGlow);

    // 地面导引线：售票 → 闸机 → 候车口 → 登车，一条青色发光线 + 箭头
    function guide(x0, z0, x1, z1, wdt) {
      var dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(L, wdt), new THREE.MeshBasicMaterial({ color: 0x2ec6e8, transparent: true, opacity: 0.55, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(dz, dx);
      m.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); g.add(m);
      for (var a = 3; a < L - 1; a += 7) {
        var ar = new THREE.Mesh(new THREE.CircleGeometry(0.62, 3), new THREE.MeshBasicMaterial({ color: 0x2ec6e8, transparent: true, opacity: 0.5, depthWrite: false }));
        ar.rotation.x = -Math.PI / 2; ar.rotation.z = -Math.atan2(dz, dx) - Math.PI / 2;
        ar.position.set(x0 + dx / L * a, 0.025, z0 + dz / L * a); g.add(ar);
      }
    }
    // 地面导引线：站外自助购票 → 进站口 → 闸机 → 候车口 → 登车
    guide(-30, -110.5, -25, -95, 0.5);
    guide(-25, -95, -21, -72, 0.5);
    guide(-21, -72, -4, -53, 0.5);
    guide(-4, -53, 0, -44, 0.5);
    guide(0, -44, 0, -38, 0.5);
    guide(0, -38, 4, -30, 0.5);
    guide(4, -30, 26, -14, 0.5);
    guide(26, -14, 36, -3.2, 0.5);
    guide(36, -3.2, 40, -1.9, 0.5);
    guide(46, -1.9, 59, 8, 0.5);
    guide(59, 8, 62, 22, 0.5);
    guide(62, 24, 72, 26.5, 0.5);

    // ================= 站外广场（买票在站外）+ 深圳北站式超大弧形屋顶 =================
    // —— 站外地面：z -47 → -151，宽 212（和站厅地面严密拼接，不重叠不闪） ——
    var matForeFloor = new THREE.MeshStandardMaterial({ map: tex(floorCv, [26, 13]), color: 0xb6b0a2, roughness: 0.6, metalness: 0.03 });
    var fore = new THREE.Mesh(new THREE.BoxGeometry(212, 1.2, 104), matForeFloor);
    fore.position.set(2, -0.6, -99); fore.receiveShadow = true; g.add(fore);
    addBox(2, -99, 212, 104, -1.6, 0, 'skyplatform');
    var foreGlow = new THREE.Mesh(new THREE.BoxGeometry(213, 0.1, 104.6), matGlow);
    foreGlow.position.set(2, -0.24, -99); g.add(foreGlow);
    B.trim.box(214, 0.2, 1.4, 2, 0.02, -150.6);
    B.trim.box(1.4, 0.2, 104, -103.6, 0.02, -99);
    B.trim.box(1.4, 0.2, 104, 107.6, 0.02, -99);
    // 广场中轴深色石材带（从入口一直铺到售票处，引导视线）
    var axisMat = new THREE.MeshStandardMaterial({ color: 0x9aa6ad, roughness: 0.62 });
    var axis1 = new THREE.Mesh(new THREE.PlaneGeometry(12, 96), axisMat);
    axis1.rotation.x = -Math.PI / 2; axis1.position.set(0, 0.015, -92); axis1.receiveShadow = true; g.add(axis1);
    var axis2 = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), axisMat);
    axis2.rotation.x = -Math.PI / 2; axis2.position.set(-28, 0.015, -104.6); axis2.receiveShadow = true; g.add(axis2);

    // 玻璃幕墙分格贴图（天空反射 + 白色竖梃横梁）
    var glassCv = U.canvas(512, 512, function (ctx, w, h) {
      var gr = ctx.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#4d8db6'); gr.addColorStop(0.45, '#7cb5d3'); gr.addColorStop(1, '#c6e5f2');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(150, 0); ctx.lineTo(-80, 512); ctx.lineTo(-190, 512); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(320, 0); ctx.lineTo(360, 0); ctx.lineTo(130, 512); ctx.lineTo(90, 512); ctx.closePath(); ctx.fill();
      ctx.restore();
      var rg = U.rng(5521);
      for (var gi = 0; gi < 8; gi++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.05 + (gi % 3) * 0.06) + ')'; ctx.fillRect(gi * 64 + 3, 0, 60, h);
        ctx.fillStyle = 'rgba(248,252,255,0.9)'; ctx.fillRect(gi * 64, 0, 4, h);
      }
      for (var gj = 0; gj < 4; gj++) { ctx.fillStyle = 'rgba(248,252,255,0.85)'; ctx.fillRect(0, gj * 128, w, 4); }
      for (var gk = 0; gk < 22; gk++) { ctx.fillStyle = 'rgba(255,246,224,' + (0.08 + rg() * 0.12) + ')'; ctx.fillRect(Math.floor(rg() * 8) * 64 + 8, 264 + Math.floor(rg() * 2) * 128 + 10, 46, 96); }
    });
    var matGlassFacade = new THREE.MeshStandardMaterial({ map: tex(glassCv), roughness: 0.2, metalness: 0.32, side: THREE.DoubleSide });
    var facadeGeoms = [];
    function glassPanel(cx, cy, cz, w, h, ry) {
      var pg = new THREE.PlaneGeometry(w, h);
      var uv = pg.attributes.uv;
      for (var ui = 0; ui < uv.count; ui++) uv.setXY(ui, uv.getX(ui) * w / 6.4, uv.getY(ui) * h / 7.2);
      if (ry) pg.rotateY(ry);
      pg.translate(cx, cy, cz);
      facadeGeoms.push(pg);
    }
    // 正立面玻璃幕墙（入口两侧 + 门洞上方）与东西两侧幕墙
    glassPanel(-43.5, 14.75, -42.3, 57, 29.5, 0);
    glassPanel(49.5, 14.75, -42.3, 69, 29.5, 0);
    glassPanel(0, 20.4, -42.3, 30, 18.2, 0);
    glassPanel(-66.3, 16.5, -5, 73, 33, -Math.PI / 2);
    glassPanel(80.3, 16.5, -5, 73, 33, Math.PI / 2);
    var facadeMesh = new THREE.Mesh(U.mergeGeoms(facadeGeoms), matGlassFacade);
    facadeMesh.name = 'skyFacade'; facadeMesh.receiveShadow = true; g.add(facadeMesh);
    addBox(-43.5, -42.3, 57, 0.6, 0, 30, 'wall');
    addBox(49.5, -42.3, 69, 0.6, 0, 30, 'wall');
    addBox(-66.5, -5, 0.6, 73, 0, 33, 'wall');
    addBox(80.5, -5, 0.6, 73, 0, 33, 'wall');

    // —— 深圳北站式白色大屋顶：超大弧形悬挑，前沿低、向站厅方向一路拱起 ——
    var roofProf = [[-92, 10.8], [-86, 13.2], [-78, 17.2], [-68, 21.8], [-56, 26.9], [-42, 31.4], [-26, 35.4], [-10, 38.4], [6, 40.2], [22, 39.8], [34, 37.0], [42, 32.2]];
    var rShp = new THREE.Shape();
    rShp.moveTo(-roofProf[0][0], roofProf[0][1] - 1.5);
    for (var ri = 0; ri < roofProf.length; ri++) rShp.lineTo(-roofProf[ri][0], roofProf[ri][1]);
    for (var rj = roofProf.length - 1; rj >= 0; rj--) rShp.lineTo(-roofProf[rj][0], roofProf[rj][1] - 1.5);
    var roofGeo = new THREE.ExtrudeGeometry(rShp, { depth: 192, bevelEnabled: false, steps: 1 });
    roofGeo.rotateY(Math.PI / 2); roofGeo.translate(-95, 0, 0);
    var roofMesh = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({ color: 0xf7f9fb, roughness: 0.5, metalness: 0.08, emissive: 0xb9c6d2, emissiveIntensity: 0.42 }));
    roofMesh.receiveShadow = true; roofMesh.name = 'skyRoof'; g.add(roofMesh);
    // 考据：小方趣生活1 第1章 云上中转站：乳白柔光穹顶面板 + 内侧柔光灯带（半透、不挡视线）
    var domeMat = new THREE.MeshStandardMaterial({ color: 0xf4f1e6, transparent: true, opacity: 0.13, roughness: 0.6, side: THREE.DoubleSide, depthWrite: false, emissive: 0xfff3da, emissiveIntensity: 0.25 });
    var dome = new THREE.Mesh(new THREE.CylinderGeometry(58, 58, 14, 24, 1, true), domeMat);
    dome.position.set(-5, 12, -10); g.add(dome);
    var coveB = new XF.world.Builder();
    [-30, -10, 10].forEach(function (dz) { var cvG = new THREE.BoxGeometry(110, 0.14, 0.34); cvG.translate(-5, 11.2, dz); coveB.add(cvG); });
    g.add(coveB.mesh(matGlowWarm, false, false));
    // 屋檐底面的密排白色格栅肋（悬挑下方，抬头可见）
    (function () {
      var ang = -0.412, len = 49.6, finGeoms = [];
      for (var fx = -92; fx <= 94; fx += 3.1) {
        var fg = new THREE.BoxGeometry(0.34, 0.66, len);
        fg.rotateX(ang); fg.translate(fx, 20.5, -67);
        finGeoms.push(fg);
      }
      var finMesh = new THREE.Mesh(U.mergeGeoms(finGeoms), new THREE.MeshStandardMaterial({ color: 0xeef3f6, roughness: 0.42, metalness: 0.26 }));
      finMesh.name = 'skyRoofFins'; g.add(finMesh);
    })();
    // 透明文字牌（透明底，直接浮在屋顶斜面/门楣上）
    function textPlane(txt, sub, pw, ph, fg, px, py, pz, rx, ry) {
      var cv2 = document.createElement('canvas'); cv2.width = 1024; cv2.height = sub ? 256 : 192;
      var c2 = cv2.getContext('2d');
      c2.clearRect(0, 0, cv2.width, cv2.height);
      c2.textAlign = 'center'; c2.textBaseline = 'middle';
      c2.fillStyle = fg;
      c2.font = '900 ' + (sub ? 138 : 150) + 'px "Microsoft YaHei","PingFang SC",sans-serif';
      c2.fillText(txt, 512, sub ? 102 : 98);
      if (sub) { c2.font = '600 38px "Microsoft YaHei",sans-serif'; c2.fillText(sub, 512, 212); }
      var t2 = new THREE.CanvasTexture(cv2);
      if (THREE.sRGBEncoding !== undefined) t2.encoding = THREE.sRGBEncoding;
      if ('colorSpace' in t2 && THREE.SRGBColorSpace) t2.colorSpace = THREE.SRGBColorSpace;
      var m2 = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: t2, transparent: true, depthWrite: false, toneMapped: false }));
      m2.position.set(px, py, pz);
      if (rx || ry) { m2.rotation.order = 'YXZ'; m2.rotation.set(rx || 0, ry || 0, 0); }
      g.add(m2);
      return m2;
    }
    // 屋顶斜面上的红色站名（像深圳北站那样挂在大屋檐上，从站前广场抬头正读）
    textPlane('天空王国站', 'TIANKONG KINGDOM STATION', 36, 9, '#c4271f', 0, 26.22, -58.5, Math.PI / 2 - 0.402, Math.PI);

    // —— 进站口：两根大门柱 + 门楣 + 玻璃滑门 + 进站口灯牌 ——
    B.white.box(2.4, 12.6, 2.8, -14.6, 6.3, -42.1);
    B.white.box(2.4, 12.6, 2.8, 14.6, 6.3, -42.1);
    B.trim.box(2.7, 0.5, 3.0, -14.6, 0.3, -42.1);
    B.trim.box(2.7, 0.5, 3.0, 14.6, 0.3, -42.1);
    B.white.box(32, 1.9, 2.8, 0, 11.3, -42.1);
    B.trim.box(32.4, 0.24, 3.0, 0, 10.34, -42.1);
    addBox(-14.6, -42.1, 2.5, 2.9, 0, 12.6, 'portal');
    addBox(14.6, -42.1, 2.5, 2.9, 0, 12.6, 'portal');
    var entSign = M.textTexture('进 站 口  ·  ENTRANCE', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 74 });
    var entSignM = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.4), new THREE.MeshBasicMaterial({ map: entSign, toneMapped: false }));
    entSignM.position.set(0, 11.3, -40.66); g.add(entSignM);
    // 半开的玻璃滑门（两侧各一扇，中间留出 12m 通道）
    [-9.8, 9.8].forEach(function (dxx) {
      var gd = new THREE.Mesh(new THREE.BoxGeometry(5.6, 9.8, 0.14), matGlass2);
      gd.position.set(dxx, 4.9, -42.0); g.add(gd);
      B.rail.box(0.16, 9.9, 0.24, dxx - 2.85, 4.95, -42.0);
      B.rail.box(0.16, 9.9, 0.24, dxx + 2.85, 4.95, -42.0);
      B.rail.box(5.8, 0.16, 0.24, dxx, 9.86, -42.0);
    });

    // ================= 外墙（北墙中间留出 26m 进站口 / 西 / 东）=================
    [
      [-39.5, -41.2, 53, 1.0, 12],    // 北墙西段
      [45.5, -41.2, 65, 1.0, 12],     // 北墙东段
      [-65.2, -5, 1.0, 73, 12],       // 西墙
      [79.2, -5, 1.0, 73, 12]         // 东墙
    ].forEach(function (w) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w[2], w[4], w[3]), matWall);
      m.position.set(w[0], w[4] / 2, w[1]); m.castShadow = true; m.receiveShadow = true; g.add(m);
    });
    addBox(-39.5, -41.2, 53, 1.0, 0, 12, 'wall');
    addBox(45.5, -41.2, 65, 1.0, 0, 12, 'wall');
    addBox(-65.2, -5, 1.0, 73, 0, 12, 'wall');
    addBox(79.2, -5, 1.0, 73, 0, 12, 'wall');
    // 墙裙 + 竖向壁柱（用合并网格，省 draw call；进站口中间跳过）
    for (var px = -62; px <= 76; px += 9) {
      if (px > -16 && px < 16) continue;
      B.trim.box(0.9, 11.4, 0.34, px, 5.7, -40.6);
      B.white.box(0.28, 9.4, 0.16, px + 0.55, 4.9, -40.5);
    }
    [-40, -26, -12, 2, 16, 28].forEach(function (pz) {
      B.trim.box(0.34, 11.4, 0.9, -64.6, 5.7, pz);
      B.trim.box(0.34, 11.4, 0.9, 78.6, 5.7, pz);
    });
    B.dark.box(144, 0.5, 1.2, 6, 11.8, -41.2);
    B.dark.box(1.2, 0.5, 73, -65.2, 11.8, -5);
    B.dark.box(1.2, 0.5, 73, 79.2, 11.8, -5);
    // 檐下暖光灯带：让巨大的厅有层次，不再是白茫茫一片
    for (var lg2 = -60; lg2 <= 72; lg2 += 12) {
      var strip = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.12, 0.3), matGlowWarm);
      strip.position.set(lg2, 10.6, -40.4); g.add(strip);
      var strip2 = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.12, 0.3), matGlowWarm);
      strip2.position.set(lg2, 10.6, 29.2); g.add(strip2);
    }
    // 北墙上的候车大厅门洞（装饰性的通勤口，避开中间的进站口）
    [-20, 30].forEach(function (dx0) {
      B.dark.box(9, 7.2, 0.5, dx0, 3.6, -40.7);
      B.trim.box(10.4, 0.5, 1.4, dx0, 7.5, -40.4);
      var gl = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 6.6), matGlass2);
      gl.position.set(dx0, 3.6, -40.42); g.add(gl);
    });

    // ================= 巨大的透明弧形墙（候车口 · 看向真空管道）=================
    var wallPts = [];
    for (var wx = -64; wx <= 68; wx += 12) wallPts.push([wx, 30 + 2.0 * Math.cos((wx - 2) / 46)]);
    for (var wp = 0; wp < wallPts.length - 1; wp++) {
      var p0 = wallPts[wp], p1 = wallPts[wp + 1];
      var dxw = p1[0] - p0[0], dzw = p1[1] - p0[1], len = Math.hypot(dxw, dzw), ang = -Math.atan2(dzw, dxw);
      var pane = new THREE.Mesh(new THREE.BoxGeometry(len + 0.1, 11, 0.16), matGlass);
      pane.position.set((p0[0] + p1[0]) / 2, 5.5, (p0[1] + p1[1]) / 2);
      pane.rotation.y = ang; pane.renderOrder = 1; g.add(pane);
      B.trim.box(len + 0.2, 0.18, 0.24, (p0[0] + p1[0]) / 2, 11.1, (p0[1] + p1[1]) / 2, ang);
      B.trim.box(len + 0.2, 0.14, 0.22, (p0[0] + p1[0]) / 2, 0.14, (p0[1] + p1[1]) / 2, ang);
      B.rail.box(len + 0.2, 0.07, 0.14, (p0[0] + p1[0]) / 2, 4.1, (p0[1] + p1[1]) / 2, ang);
      B.rail.box(len + 0.2, 0.07, 0.14, (p0[0] + p1[0]) / 2, 7.6, (p0[1] + p1[1]) / 2, ang);
      B.trim.box(0.16, 11, 0.34, p0[0], 5.5, p0[1]);
      // 玻璃墙碰撞：实心薄墙
      addBox((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, Math.abs(dxw) + 0.7, 0.7, 0, 11, 'glasswall');
    }
    B.trim.box(0.16, 11, 0.34, 68, 5.5, 30 + 2.0 * Math.cos((68 - 2) / 46));
    // 站台外沿护栏碰撞（北侧云边护栏 + 东侧台下夹道收口，防走出楼板跌入云海）
    addBox(-9, 46.3, 152, 0.35, 0, 2.2, 'skyrail');
    addBox(76, 46.4, 19, 0.35, 0, 2.2, 'skyrail');
    addBox(84.8, 39, 0.35, 16, 0, 2.2, 'skyrail');
    addBox(-84.8, 39, 0.35, 16, 0, 2.2, 'skyrail');
    // 墙上「三号站台 · 候车口」大字
    var wallSignTex = M.textTexture('三号站台 · 候车口', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 78 });
    var wallSign = new THREE.Mesh(new THREE.PlaneGeometry(22, 3.4), new THREE.MeshBasicMaterial({ map: wallSignTex, toneMapped: false }));
    wallSign.position.set(24, 8.4, 27.5); wallSign.rotation.y = Math.PI; g.add(wallSign);
    // 玻璃墙外的站台边缘（真正「漂在云上」的那道边）
    B.frame.box(150, 0.5, 1.4, -8, 0.1, 46.4);
    B.rail.box(150, 0.12, 0.18, -8, 1.35, 46.3);
    for (var rp = -80; rp <= 66; rp += 10) B.rail.box(0.14, 1.35, 0.14, rp, 0.7, 46.3);

    // ================= 售票处（北墙西侧：一整排柜台 + 三扇窗）=================
    (function () {
      var b = new THREE.Group(); b.position.set(0, 0, 0); g.add(b);
      var cx = -48, cz = -37.6;
      B.white.box(21, 1.15, 1.7, cx, 0.6, cz);
      B.trim.box(21.4, 0.14, 1.9, cx, 1.24, cz);
      B.trim.box(21.4, 0.5, 1.9, cx, 0.22, cz);
      // 后墙与顶棚
      B.white.box(21, 4.4, 0.4, cx, 2.2, -39.9);
      B.white.box(0.4, 4.4, 3.0, cx - 10.5, 2.2, -38.4);
      B.white.box(0.4, 4.4, 3.0, cx + 10.5, 2.2, -38.4);
      B.white.box(22, 0.36, 4.2, cx, 4.45, -38.5);
      // 三扇服务窗 + 灯
      [-6.4, 0, 6.4].forEach(function (wx) {
        var gl = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.4), matGlass2);
        gl.position.set(cx + wx, 2.5, cz + 0.9); b.add(gl);
        B.trim.box(4.6, 0.16, 0.24, cx + wx, 3.8, cz + 0.9);
        B.trim.box(4.6, 0.16, 0.24, cx + wx, 1.32, cz + 0.9);
        B.white.box(0.2, 2.6, 0.24, cx + wx - 2.2, 2.5, cz + 0.9);
        B.white.box(0.2, 2.6, 0.24, cx + wx + 2.2, 2.5, cz + 0.9);
        var lamp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.1), matGlowWarm); lamp.position.set(cx + wx, 3.95, cz + 1.0); b.add(lamp);
        var scr = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62), new THREE.MeshBasicMaterial({ color: 0x2b6f52 }));
        scr.position.set(cx + wx + 1.2, 3.65, cz + 0.98); b.add(scr);
        var scr2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.56), new THREE.MeshBasicMaterial({ color: 0x2b6f52 }));
        scr2.position.set(cx + wx - 1.2, 2.0, cz + 0.98); b.add(scr2);
      });
      // 招牌（挂在柜台正上方，不会被柱子挡住）
      var signTex = M.textTexture('行 李 寄 存 · 问 询 处', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 68 });
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.1), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
      sign.position.set(cx, 5.6, cz + 1.6); b.add(sign);
      B.white.box(16.4, 2.5, 0.2, cx, 5.6, cz + 1.4);
      // 一米线 + 排队立牌
      for (var q = -1; q <= 1; q++) {
        B.rail.box(5.4, 0.1, 0.14, cx + q * 6.4, 1.0, -33.2);
        B.rail.box(0.14, 1.0, 0.14, cx + q * 6.4 - 2.6, 0.5, -33.2);
        B.rail.box(0.14, 1.0, 0.14, cx + q * 6.4 + 2.6, 0.5, -33.2);
        var qm = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.16), new THREE.MeshBasicMaterial({ color: 0xffc43a, transparent: true, opacity: 0.75 }));
        qm.rotation.x = -Math.PI / 2; qm.position.set(cx + q * 6.4, 0.03, -31.4); b.add(qm);
      }
      addBox(cx, -38.6, 21.4, 3.4, 0, 4.6, 'booth');
    })();

    // ================= 自助购票终端（三台一排，屏幕朝南）=================
    function buildTVM(x, z, index, flip, baseY) {
      var by = baseY || 0;
      var t = new THREE.Group(); t.position.set(x, by, z); g.add(t);
      var body = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.05, 0.66), matWall2);
      body.position.y = 0.54; body.castShadow = true; body.receiveShadow = true; t.add(body);
      B.dark.box(1.5, 0.12, 0.74, x, by + 0.06, z);
      var head = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.94, 0.26), matWall2);
      head.position.set(0, 1.78, 0.06); head.rotation.x = -0.18; head.castShadow = true; t.add(head);
      B.trim.box(1.44, 0.1, 0.3, x, by + 1.31, z + (flip ? -0.06 : 0.06));
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 352;
      var tc = cv.getContext('2d');
      tc.fillStyle = '#0b2f43'; tc.fillRect(0, 0, 512, 352);
      tc.fillStyle = '#12455f'; tc.fillRect(0, 0, 512, 64);
      tc.fillStyle = '#9ff0ff'; tc.font = 'bold 34px "Microsoft YaHei", sans-serif'; tc.textAlign = 'center';
      tc.fillText('售 票 · 方岛方向', 256, 44);
      tc.fillStyle = '#ffffff'; tc.font = 'bold 40px "Microsoft YaHei", sans-serif';
      tc.fillText('G-7  信风号', 256, 132);
      tc.fillStyle = '#8fe6ff'; tc.font = '30px "Microsoft YaHei", sans-serif';
      tc.fillText('天空王国旧址 → 方岛', 256, 184);
      tc.strokeStyle = '#7fe3ff'; tc.lineWidth = 3; tc.strokeRect(56, 210, 400, 52);
      tc.fillStyle = '#7fe3ff'; tc.font = 'bold 30px "Microsoft YaHei", sans-serif';
      tc.fillText('08:40 开 · 三号站台', 256, 246);
      tc.fillStyle = '#ffd166'; tc.font = '26px "Microsoft YaHei", sans-serif';
      tc.fillText('请点击取票', 256, 306);
      var tx2 = new THREE.CanvasTexture(cv);
      if (THREE.sRGBEncoding !== undefined) tx2.encoding = THREE.sRGBEncoding;
      if ('colorSpace' in tx2 && THREE.SRGBColorSpace) tx2.colorSpace = THREE.SRGBColorSpace;
      var sm = new THREE.MeshBasicMaterial({ map: tx2, toneMapped: false });
      var scr = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.78), sm);
      scr.position.set(0, 1.79, 0.2); scr.rotation.x = -0.18; t.add(scr);
      var slot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.1), matTeal); slot.position.set(0, 1.2, 0.34); t.add(slot);
      var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0x6fffa8 }));
      lamp.position.set(0.6, 1.2, 0.3); t.add(lamp);
      if (flip) { t.rotation.y = Math.PI; }
      addBox(x, z, 1.5, 0.8, by, by + 2.2, 'tvm');
      if (index === 1) { T.tvmScreen = sm; T.tvmBase = sm.color.clone(); T.tvmLamp = lamp; }
      return t;
    }
    // 三号站台自助售票机（旧登车台面 y=6.6，屏幕朝南）
    buildTVM(80, 37.0, 7, true, 6.6);
    // ================= 站外自助购票终端（站外广场 · 五台一排，屏幕朝南）=================
    // （小说里姐姐方佳就是在购票终端前把三张票买好的——买票在车站外面）
    [-36, -32, -28, -24, -20].forEach(function (tx, ti) { buildTVM(tx, -104.2, ti, true); });
    (function () {
      // 售票区小雨棚 + 招牌（朝北，正对从广场走来的小方）+ 排队黄线
      B.white.box(24.4, 0.42, 6.8, -28, 4.42, -105.0);
      B.white.box(24.8, 0.2, 7.15, -28, 4.16, -105.0);
      B.trim.box(24.9, 0.36, 0.18, -28, 4.30, -108.40);
      B.trim.box(0.18, 0.36, 7.0, -40.2, 4.30, -105.0);
      B.trim.box(0.18, 0.36, 7.0, -15.8, 4.30, -105.0);
      [[-39.2, -102.4], [-16.8, -102.4], [-39.2, -107.8], [-16.8, -107.8]].forEach(function (cc) {
        B.frame.cyl(0.22, 0.26, 4.1, 10, cc[0], 2.05, cc[1]);
        addBox(cc[0], cc[1], 0.5, 0.5, 0, 4.1, 'col');
      });
      var tSign = M.textTexture('自助售票 · 开往方岛', { w: 1024, h: 148, bg: '#f7fbfd', fg: '#a3281f', size: 70, border: false, glow: 'rgba(0,0,0,0)' });
      var ts = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.47), new THREE.MeshBasicMaterial({ map: tSign, toneMapped: false }));
      ts.position.set(-28, 5.28, -108.56); ts.rotation.y = Math.PI; g.add(ts);
      B.white.box(10.8, 1.9, 0.26, -28, 5.28, -108.36);
      B.trim.box(11.0, 0.16, 0.34, -28, 6.26, -108.36);
      B.trim.box(11.0, 0.16, 0.34, -28, 4.30, -108.36);
      var qMat = new THREE.MeshBasicMaterial({ color: 0xffc43a });
      [-36, -32, -28, -24, -20].forEach(function (qx) {
        var qm2 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.16), qMat);
        qm2.rotation.x = -Math.PI / 2; qm2.position.set(qx, 0.03, -105.7); g.add(qm2);
      });
      // 售票区两侧的半高护栏（把排队区和走路区分开）
      [-40.8, -15.2].forEach(function (rx2) {
        B.rail.box(0.12, 1.05, 6.4, rx2, 0.55, -104.8);
        B.rail.box(0.2, 0.1, 6.5, rx2, 1.1, -104.8);
        addBox(rx2, -104.8, 0.3, 6.5, 0, 1.15, 'rail');
      });
    })();

    // ================= 检票闸机（x=38，五座岛式 + 四条通道）=================
    var gateZ = [-8.6, -4.1, 0.4, 4.9, 9.4];
    gateZ.forEach(function (gz) {
      B.white.box(1.9, 1.3, 1.5, 38, 0.66, gz);
      B.trim.box(2.0, 0.12, 1.6, 38, 1.36, gz);
      var flap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 1.2), matGlass2);
      flap.position.set(38, 1.5, gz); g.add(flap);
      var led = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.08, 0.1), matGlow);
      led.position.set(38, 1.42, gz + 0.76); g.add(led);
      addBox(38, gz, 2.0, 1.55, 0, 1.45, 'gate');
    });
    var gateSignTex = M.textTexture('检 票 口   →   三号站台', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 74 });
    var gateSign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.4), new THREE.MeshBasicMaterial({ map: gateSignTex, toneMapped: false }));
    gateSign.position.set(37.02, 5.4, 0.4); gateSign.rotation.y = -Math.PI / 2; g.add(gateSign);
    B.white.box(0.26, 2.8, 17, 37.22, 5.4, 0.4);
    [-8, 8].forEach(function (gz2) { B.trim.box(0.3, 6.6, 0.3, 38, 3.3, 0.4 + gz2); });

    // ================= 候车区座椅 + 行李 =================
    var seatZ = [8.5, 12.5, 16.5];
    seatZ.forEach(function (sz) {
      for (var sx = 44; sx <= 56; sx += 4.6) {
        B.seat.box(4.2, 0.16, 1.1, sx, 0.46, sz);
        B.seat.box(4.2, 0.75, 0.14, sx, 0.86, sz + 0.52);
        B.trim.box(0.16, 0.46, 1.0, sx - 2.0, 0.23, sz);
        B.trim.box(0.16, 0.46, 1.0, sx + 2.0, 0.23, sz);
        addBox(sx, sz, 4.3, 1.2, 0, 1.2, 'seat');
      }
    });
    // 行李：几个彩色登机箱
    [[46.5, 20.5, 0xd95f5f], [57.5, 16.8, 0x4f8fbf], [68, 20.5, 0xd9a94f], [44.5, 5.0, 0x6fa87f], [70, 9.5, 0xb56fa8]].forEach(function (lg) {
      var bx = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.05, 0.52), new THREE.MeshStandardMaterial({ color: lg[2], roughness: 0.55 }));
      bx.position.set(lg[0], 0.53, lg[1]); bx.rotation.y = (lg[0] * 0.7) % 1; bx.castShadow = true; g.add(bx);
      B.dark.box(0.1, 0.9, 0.08, lg[0], 1.5, lg[1]);
    });

    // ================= 大厅中央的全息投影柱 =================
    (function () {
      var holo = new THREE.Group(); holo.position.set(6, 0, -3); g.add(holo);
      var base = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 0.7, 36), matDark);
      base.position.y = 0.35; base.castShadow = true; base.receiveShadow = true; holo.add(base);
      var baseGlow = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.08, 8, 56), matGlow);
      baseGlow.rotation.x = Math.PI / 2; baseGlow.position.y = 0.72; holo.add(baseGlow);
      var shell = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 8.4, 24, 1, true), matGlass2);
      shell.position.y = 4.7; holo.add(shell);
      var core = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 8.0, 16), new THREE.MeshBasicMaterial({ color: 0x4fd8ff }));
      core.position.y = 4.4; holo.add(core);
      // 全息路线图（Canvas 贴图卷成圆柱，缓慢旋转）
      var hcv = document.createElement('canvas'); hcv.width = 1024; hcv.height = 384;
      var hx = hcv.getContext('2d');
      hx.fillStyle = 'rgba(6,40,58,0.0)'; hx.clearRect(0, 0, 1024, 384);
      hx.strokeStyle = 'rgba(120,230,255,0.85)'; hx.lineWidth = 3;
      for (var hl = 0; hl < 6; hl++) {
        hx.beginPath();
        for (var hh = 0; hh <= 1024; hh += 16) {
          var hy = 80 + hl * 40 + Math.sin(hh * 0.006 + hl * 1.3) * 22;
          if (hh === 0) hx.moveTo(hh, hy); else hx.lineTo(hh, hy);
        }
        hx.stroke();
      }
      var hr = U.rng(9182);
      for (var hd = 0; hd < 90; hd++) {
        var dx2 = hr() * 1024, dy2 = 60 + hr() * 264;
        hx.fillStyle = 'rgba(180,255,255,' + (0.4 + hr() * 0.6) + ')';
        hx.beginPath(); hx.arc(dx2, dy2, 1.6 + hr() * 2.6, 0, Math.PI * 2); hx.fill();
      }
      hx.fillStyle = 'rgba(140,240,255,0.9)'; hx.font = 'bold 30px "Microsoft YaHei", sans-serif';
      hx.fillText('环岛线 · 实时班次', 24, 44);
      var htex = new THREE.CanvasTexture(hcv);
      if ('colorSpace' in htex && THREE.SRGBColorSpace) htex.colorSpace = THREE.SRGBColorSpace;
      var holoMap = new THREE.Mesh(
        new THREE.CylinderGeometry(4.6, 4.6, 3.4, 48, 1, true),
        new THREE.MeshBasicMaterial({ map: htex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      holoMap.position.y = 10.6; holo.add(holoMap);
      var rings = [];
      [0, 1, 2].forEach(function (ri) {
        var ring = new THREE.Mesh(new THREE.TorusGeometry(4.2 + ri * 1.1, 0.04, 6, 64), new THREE.MeshBasicMaterial({ color: 0x7fe6ff, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
        ring.rotation.x = Math.PI / 2 + (ri - 1) * 0.3; ring.position.y = 9.3 + ri * 1.0; holo.add(ring); rings.push(ring);
      });
      // 考据：小方趣生活1 第1章 全息投影柱：透明管道网络 + 管内疾驰光点
      var tubes = [], dots = [];
      for (var tt = 0; tt < 3; tt++) {
        var tpts = [];
        for (var tp = 0; tp <= 20; tp++) {
          var ta = tp / 20 * Math.PI * 2 * (tt % 2 ? -1 : 1);
          var tr = 3.4 + tt * 0.8;
          var ty = 5.5 + Math.sin(ta + tt) * 1.6;
          tpts.push(new THREE.Vector3(Math.cos(ta) * tr, ty, Math.sin(ta) * tr));
        }
        var tc = new THREE.CatmullRomCurve3(tpts, true);
        var tmesh = new THREE.Mesh(new THREE.TubeGeometry(tc, 40, 0.05, 5, true), new THREE.MeshBasicMaterial({ color: 0x9feaff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
        holo.add(tmesh); tubes.push(tc);
      }
      for (var td = 0; td < 3; td++) {
        var dm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8fbff, transparent: true, opacity: 0.95 }));
        holo.add(dm);
        dots.push({ mesh: dm, curve: tubes[td], phase: td / 3, speed: 0.18 + td * 0.05 });
      }
      // 光柱
      var beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3.4, 12.5, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      beam.position.y = 6.6; holo.add(beam);
      // 地面一圈座位/围栏，提示「这是大厅中心」
      var ringBase = new THREE.Mesh(new THREE.RingGeometry(5.6, 6.0, 56), new THREE.MeshBasicMaterial({ color: 0x2ec6e8, transparent: true, opacity: 0.35 }));
      ringBase.rotation.x = -Math.PI / 2; ringBase.position.y = 0.03; holo.add(ringBase);
      addBox(6, -3, 9.2, 9.2, 0, 3, 'holo');
      T.skyHolo = { group: holo, map: holoMap, rings: rings, beam: beam, base: baseGlow, dots: dots };
    })();

    // ================= 云海：站台外真的漂着云（不要只靠远处一层平面）=================
    (function () {
      var cc = document.createElement('canvas'); cc.width = 192; cc.height = 128;
      var cx2 = cc.getContext('2d');
      var rnd = U.rng(7731);
      for (var ci = 0; ci < 9; ci++) {
        var px2 = 40 + rnd() * 112, py2 = 52 + rnd() * 40, pr = 26 + rnd() * 30;
        var gr2 = cx2.createRadialGradient(px2, py2, 1, px2, py2, pr);
        gr2.addColorStop(0, 'rgba(255,255,255,0.95)');
        gr2.addColorStop(0.5, 'rgba(240,247,255,0.62)');
        gr2.addColorStop(1, 'rgba(226,238,252,0)');
        cx2.fillStyle = gr2; cx2.beginPath(); cx2.arc(px2, py2, pr, 0, Math.PI * 2); cx2.fill();
      }
      var ct = new THREE.CanvasTexture(cc);
      if (THREE.sRGBEncoding !== undefined) ct.encoding = THREE.sRGBEncoding;
      var puffMat = new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: 0.9, depthWrite: false, fog: true });
      var pr2 = U.rng(3312);
      for (var cf = 0; cf < 26; cf++) {
        var sp2 = new THREE.Sprite(puffMat);
        var ang2 = pr2() * Math.PI * 2, rad2 = 60 + pr2() * 190;
        sp2.position.set(Math.cos(ang2) * rad2, -22 + pr2() * 8, Math.min(120, Math.sin(ang2) * rad2));
        var sc2 = 45 + pr2() * 85;
        sp2.scale.set(sc2, sc2 * 0.55, 1);
        g.add(sp2);
      }
      // R95：出站东行沿途的云团（片头发车镜头窗外有云可看）
      for (var cf2 = 0; cf2 < 10; cf2++) {
        var sp3 = new THREE.Sprite(puffMat);
        sp3.position.set(130 + cf2 * 22 + (cf2 % 2) * 9, -26 + (cf2 % 3) * 5, 52 + (cf2 % 4) * 16);
        var sc3 = 55 + (cf2 % 5) * 14;
        sp3.scale.set(sc3, sc3 * 0.55, 1);
        g.add(sp3);
      }
    })();

    // ================= 真空管道 + 信风号（玻璃墙外，z = 40）=================
    var tubeMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(0x9adcff) } },
      vertexShader: [
        'varying vec3 vN; varying vec3 vV;',
        'void main(){',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vN = normalize(mat3(modelMatrix) * normal);',
        '  vV = normalize(cameraPosition - wp.xyz);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor; varying vec3 vN; varying vec3 vV;',
        'void main(){',
        '  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);',
        '  gl_FragColor = vec4(uColor, 0.03 + f * 0.72);',
        '}'
      ].join('\n')
    });
    // R95：站内真空玻璃管重做——管轴 (y 8.85, z 40)、半径 3.5（原 4.7 的管壁会横切三号站台、把 PSD/车门罩在玻璃里）。
    //   三段：站外全圆管（x -155..40 接区间管、x 136..380）+ 站台段切掉朝站台的左下 1/4（θ 270°→540°），
    //   玻璃在站台上方 y≥8.85 处收口，PSD 屏蔽门与 78 号车门正对敞开面，车在玻璃管里、人在管外走进去。
    (function () {
      var mRib = new THREE.MeshStandardMaterial({ color: 0xe6f5ff, roughness: 0.4, metalness: 0.35, transparent: true, opacity: 0.7 });
      function seg(x0, x1, cut) {
        var tg2 = cut ? new THREE.CylinderGeometry(3.5, 3.5, x1 - x0, 26, 1, true, Math.PI * 1.5, Math.PI * 1.5) : new THREE.CylinderGeometry(3.5, 3.5, x1 - x0, 26, 1, true);
        tg2.rotateZ(Math.PI / 2); tg2.translate((x0 + x1) / 2, 8.85, 40);
        g.add(new THREE.Mesh(tg2, tubeMat));
      }
      seg(-155, 40, false); seg(40, 136, true); seg(136, 380, false);
      for (var tr2 = 0; tr2 <= 14; tr2++) {
        var rx = -140 + tr2 * 36, inCut = rx > 40 && rx < 136;
        var rg2 = new THREE.TorusGeometry(3.6, 0.09, 6, 26, inCut ? Math.PI * 1.5 : Math.PI * 2);
        var rib2 = new THREE.Mesh(rg2, mRib);
        rib2.rotation.y = Math.PI / 2; rib2.position.set(rx, 8.85, 40); g.add(rib2);
      }
    })();
    // 考据：小方趣生活1 第1章 候车口外真空管道：循环掠过的银蓝流光
    var streakMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    var streaks = [];
    for (var sk = 0; sk < 3; sk++) {
      var sm = new THREE.Mesh(new THREE.BoxGeometry(6, 0.16, 0.16), streakMat);
      g.add(sm); streaks.push({ mesh: sm, off: sk / 3, spd: 0.05 });
    }
    T.skyTubeStreaks = streaks;
    // 管道支撑墩（管轴抬高后加高）
    [-100, -64, -28, 8].forEach(function (sx2) {
      B.frame.box(1.6, 3.6, 1.6, sx2, 1.8, 44.4);
      B.frame.box(4.2, 0.5, 3.0, sx2, 4.0, 42.6);
    });
    // R95：教程信风号 = 与方岛真实信风号同款的多节高铁编组（4 节 + 铰接风挡 + 真实车窗/内饰/可走入）
    // 停在局部 x=96（与真实信风号停靠云上端同位），车头朝东；站台侧车门 x = 53/65/78/90/102/114
    T.skyTrainLeaves = []; T.skyPSDK = 0; T.skyBoardLeaves = null; T.skyBoardGate = null;
    (function () {
      var mt = T._buildVacTrain({ name: '信风号', groupName: 'sky_train' });
      var xf = mt.group;
      xf.position.set(96, 6.6, 40); xf.rotation.order = 'YXZ'; xf.rotation.y = Math.PI / 2;
      xf.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
      g.add(xf);
      T.skyTrain = xf; T.skyTrainLeaves = mt.leaves; T.skyTrainSeats = mt.seats; T.skyTrainHome = 96;
      // 车内暖光（真实车厢内饰不过黑）
      [-14, 10].forEach(function (lz2) {
        var pl2 = new THREE.PointLight(0xfff1d8, 1.0, 17, 2);
        pl2.position.set(0, 2.42, lz2); xf.add(pl2);
      });
    })();

    // ================= 登车廊桥 + 扶梯（x=74，穿过玻璃墙的登车口）=================
    var deckY = 6.6;
    B.white.box(21, 0.5, 4.0, 74, deckY - 0.25, 35.5);
    B.trim.box(21.2, 0.22, 4.2, 74, deckY - 0.06, 35.5);
    [64.5, 74, 83.5].forEach(function (ppx) { B.frame.cyl(0.3, 0.4, deckY - 0.5, 10, ppx, (deckY - 0.5) / 2, 35.5); });
    [[64.2, 72.1], [75.9, 83.8]].forEach(function (seg) {
      var len = seg[1] - seg[0], cxx = (seg[0] + seg[1]) / 2;
      var gl2 = new THREE.Mesh(new THREE.BoxGeometry(len, 1.1, 0.06), matGlass);
      gl2.position.set(cxx, deckY + 0.62, 33.7); g.add(gl2);
      B.rail.box(len, 0.09, 0.12, cxx, deckY + 1.24, 33.7);
    });
    // 扶梯：站厅 (z≈26.5) → 登车台 (z≈34)
    var escLen = Math.sqrt(7.6 * 7.6 + deckY * deckY);
    var escG = new THREE.Group(); escG.position.set(74, 3.15, 29.63); escG.rotation.x = -Math.atan2(deckY, 7.6); g.add(escG);
    var escBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, escLen), matSteel);
    escBase.position.set(0, -0.18, 0); escBase.castShadow = true; escG.add(escBase);
    var stepGeoms = [];
    for (var stp = 0; stp < 18; stp++) {
      var sg = new THREE.BoxGeometry(3.0, 0.16, 0.34);
      sg.translate(0, 0.06, -escLen / 2 + 0.34 + stp * (escLen - 0.68) / 17);
      stepGeoms.push(sg);
    }
    var stepMesh = new THREE.Mesh(U.mergeGeoms(stepGeoms), new THREE.MeshStandardMaterial({ color: 0xc8d8e2, roughness: 0.5, metalness: 0.3 }));
    escG.add(stepMesh);
    [-1.58, 1.58].forEach(function (sx3) {
      var side = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, escLen), matGlass);
      side.position.set(sx3, 0.5, 0); escG.add(side);
      var hr2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, escLen), matTeal);
      hr2.position.set(sx3, 1.02, 0); escG.add(hr2);
    });
    // 扶梯口地面迎宾垫 + 黄色安全线
    var matGate = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshStandardMaterial({ color: 0x1d6f8c, roughness: 0.8 }));
    matGate.rotation.x = -Math.PI / 2; matGate.position.set(74, 0.03, 24.6); g.add(matGate);
    var safeLine = new THREE.Mesh(new THREE.PlaneGeometry(11, 0.3), new THREE.MeshBasicMaterial({ color: 0xffc43a }));
    safeLine.rotation.x = -Math.PI / 2; safeLine.position.set(74, 0.03, 23.2); g.add(safeLine);
    // 登车口门楣
    var boardSignTex = M.textTexture('三号站台 · 信风号  ↑ 由此登车', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 66 });
    var boardSign = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.1), new THREE.MeshBasicMaterial({ map: boardSignTex, toneMapped: false }));
    boardSign.position.set(74, 8.6, 27.6); boardSign.rotation.y = Math.PI; g.add(boardSign);
    B.white.box(13.4, 2.5, 0.2, 74, 8.6, 27.74);
    [-6, 6].forEach(function (bl) { B.trim.cyl(0.16, 0.16, 7.6, 8, 74 + bl, 3.8, 27.5); });
    [-1, 1].forEach(function (sx) { addBox(74 + sx * 1.72, 29.7, 0.16, 7.6, 0, 7.9, 'escalator'); });
    for (var est = 0; est < 18; est++) {
      var estTop = 0.32 + est * ((6.6 - 0.32) / 17), estZ = 25.9 + (est + 0.5) * ((33.5 - 25.9) / 18);
      addBox(74, estZ, 3.4, 0.46, estTop - 0.45, estTop, 'esc');
    }

    // ================= R34：高铁化乘降——4 座对位廊桥（对准信风号 II 车门），闸门车到才开 =================
    // 信风号 II 停靠中心 = 局部 x 96，车门（站台侧）局部 x = 53/65/78/90/102/114
    // 旧登车台（x 63.5..84.5）对位 65/78；新增廊桥 B1(49..57) B2(86..94) B3(98..118)
    T.vacBridgeLeaves = []; T.vacBridgeCols = [];
    (function () {
      var matRail2 = new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.35, metalness: 0.55 });
      var matGlass2 = new THREE.MeshStandardMaterial({ color: 0x9fd8ee, transparent: true, opacity: 0.3, roughness: 0.12, metalness: 0.2, depthWrite: false });
      var leafMat2 = new THREE.MeshStandardMaterial({ color: 0xbfe8f5, transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0.2, depthWrite: false });
      // 旧登车台（x 63.5..84.5，z 33.5..37.5）补完整地板碰撞，原来只有扶梯那一段
      addBox(74, 35.5, 21, 4, 6.1, 6.6, 'skyplatform');
      // 缺口补板（旧台 x 63.5..84.5 与三座廊桥之间补齐成 x 49..118 连续平台）
      var gapDeckMat = new THREE.MeshStandardMaterial({ color: 0xf2f6f8, roughness: 0.55 });
      [[60.25, 6.5], [85.25, 1.5], [96, 4]].forEach(function (gp) {
        var gm2 = new THREE.Mesh(new THREE.BoxGeometry(gp[1], 0.5, 4.5), gapDeckMat); gm2.position.set(gp[0], 6.35, 35.75); gm2.receiveShadow = true; g.add(gm2);
        addBox(gp[0], 35.75, gp[1], 4.5, 6.1, 6.6, 'skyplatform');
      });
      // 缺口南侧玻璃栏 + 两组端栏
      [[57, 63.5, 33.9], [63.5, 64.2, 33.8], [83.8, 84.5, 33.8], [84.5, 86, 33.9], [94, 98, 33.9]].forEach(function (sg4) {
        var sl = sg4[1] - sg4[0], sm = (sg4[0] + sg4[1]) / 2;
        var sgl = new THREE.Mesh(new THREE.BoxGeometry(sl, 1.15, 0.06), matGlass2); sgl.position.set(sm, 7.2, sg4[2]); g.add(sgl);
        var scap = new THREE.Mesh(new THREE.BoxGeometry(sl, 0.09, 0.14), matRail2); scap.position.set(sm, 7.82, sg4[2]); g.add(scap);
      });
      [49.05, 117.95].forEach(function (ex) {
        var egl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 4.5), matGlass2); egl.position.set(ex, 7.2, 35.75); g.add(egl);
        var ecap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 4.5), matRail2); ecap.position.set(ex, 7.82, 35.75); g.add(ecap);
        addBox(ex, 35.75, 0.24, 4.5, 6.6, 8.0, 'skyrail');
      });
      // 南侧连续护栏（扶梯口 x 72.1..75.9 留空）+ 北侧防跌落护栏（含廊桥门洞，上车仍按 E）
      addBox(60.55, 33.8, 23.1, 0.26, 6.6, 8.0, 'skyrail');
      addBox(96.95, 33.8, 42.1, 0.26, 6.6, 8.0, 'skyrail');
      // R95：北侧防跌落护栏在 78 号登车门（x 76.5..79.5）留 3m 门洞，由 PSD 高站台屏蔽门看守（车到才开）
      addBox(62.75, 37.58, 27.5, 0.24, 6.6, 8.0, 'skyrail');
      addBox(98.75, 37.58, 38.5, 0.24, 6.6, 8.0, 'skyrail');
      var bridges = [[49, 57], [86, 94], [98, 118]];
      bridges.forEach(function (br) {
        var bx = (br[0] + br[1]) / 2, bw2 = br[1] - br[0];
        // 桥面（顶 = 6.6 与车地板平齐）
        var deck3 = new THREE.Mesh(new THREE.BoxGeometry(bw2, 0.5, 4.5), new THREE.MeshStandardMaterial({ color: 0xf2f6f8, roughness: 0.55 }));
        deck3.position.set(bx, 6.35, 35.75); deck3.receiveShadow = true; g.add(deck3);
        addBox(bx, 35.75, bw2, 4.5, 6.1, 6.6, 'skyplatform');
        // 支柱
        [br[0] + 0.6, br[1] - 0.6].forEach(function (px4) { B.frame.cyl(0.3, 0.4, 6.1, 10, px4, 3.05, 37.6); B.frame.cyl(0.3, 0.4, 6.1, 10, px4, 3.05, 34.0); });
        // 两侧玻璃栏
        [33.9, 37.6].forEach(function (gz3) {
          var gl3 = new THREE.Mesh(new THREE.BoxGeometry(bw2, 1.15, 0.06), matGlass2); gl3.position.set(bx, 7.2, gz3); g.add(gl3);
          var cap3 = new THREE.Mesh(new THREE.BoxGeometry(bw2, 0.09, 0.14), matRail2); cap3.position.set(bx, 7.82, gz3); g.add(cap3);
        });
        // 尽端滑门（对着车门；列车停稳才开）——门叶存 T.vacBridgeLeaves
        [-1, 1].forEach(function (s3) {
          var leaf3 = new THREE.Mesh(new THREE.BoxGeometry(bw2 / 2, 1.5, 0.07), leafMat2);
          leaf3.position.set(bx + s3 * bw2 / 4, 7.3, 37.5);
          leaf3.userData.bz = 37.5; leaf3.userData.dir = s3; leaf3.name = 'vac_bridge_leaf';
          g.add(leaf3); T.vacBridgeLeaves.push(leaf3);
        });
        // 门楣 + 编号牌
        var lintel = new THREE.Mesh(new THREE.BoxGeometry(bw2, 0.5, 0.3), matRail2); lintel.position.set(bx, 8.2, 37.5); g.add(lintel);
        var num = (br[0] === 49 ? 1 : br[0] === 86 ? 2 : 3);
        var plate = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshBasicMaterial({ map: M.textTexture('乘降口 ' + num, { w: 256, h: 64, bg: '#0d5d7a', fg: '#eaf7ff', size: 34 }), side: THREE.DoubleSide, toneMapped: false }));
        plate.position.set(bx, 8.2, 37.32); plate.rotation.y = Math.PI; g.add(plate);   // R95：朝站台一侧，正字
        // 关门碰撞（开门时降下）
        var col3 = { type: 'box', minX: S.x + bx - bw2 / 2, maxX: S.x + bx + bw2 / 2, minZ: S.z + 37.4, maxZ: S.z + 37.6, minY: S.y + 6.6, maxY: S.y + 8.1, tag: 'vacbridge', _closedY: S.y + 8.1 };
        XF.world.colliders.push(col3); T.vacBridgeCols.push(col3);
      });
      // 云上端报时大屏（正对站厅）
      if (T.vacEta1Tex) {
        var f1 = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.8, 0.2), matRail2); f1.position.set(74, 10.4, 30.2); g.add(f1);
        var b1 = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.55), new THREE.MeshBasicMaterial({ map: T.vacEta1Tex, toneMapped: false }));
        b1.position.set(74, 10.4, 30.05); g.add(b1);
        var b1b = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.55), new THREE.MeshBasicMaterial({ map: T.vacEta1Tex, toneMapped: false }));
        b1b.position.set(74, 10.4, 30.35); b1b.rotation.y = Math.PI; g.add(b1b);
      }
    })();

    // ================= R95：三号站台升级——整排雨棚灯带 / 候车长椅 / 吊挂导向牌 / 78 号登车门 PSD / 真车可走入碰撞 =================
    (function () {
      var matRoof = new THREE.MeshStandardMaterial({ color: 0xf3f7f9, roughness: 0.42, metalness: 0.18, emissive: 0x5d7484, emissiveIntensity: 0.22, side: THREE.DoubleSide });
      var matRoofTrim = new THREE.MeshStandardMaterial({ color: 0x1d6f8c, roughness: 0.4, metalness: 0.3, emissive: 0x0b3444, emissiveIntensity: 0.35 });
      var matLeaf = new THREE.MeshStandardMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
      // ---- 雨棚：双坡浅拱，覆盖 x 49..118、z 32.9..35.4（避让 z=40 的真空管）----
      var roofS = new THREE.Mesh(new THREE.BoxGeometry(69.6, 0.12, 1.44), matRoof); roofS.position.set(83.5, 10.3, 33.62); roofS.rotation.x = -0.17; g.add(roofS);
      var roofN = new THREE.Mesh(new THREE.BoxGeometry(69.6, 0.12, 1.14), matRoof); roofN.position.set(83.5, 10.3, 34.86); roofN.rotation.x = 0.19; g.add(roofN);
      B.trim.box(69.8, 0.24, 0.1, 83.5, 10.2, 32.9);           // 南侧檐口线
      B.trim.box(69.8, 0.1, 0.16, 83.5, 10.5, 34.34);          // 屋脊压条
      B.frame.box(69.8, 0.16, 0.2, 83.5, 10.06, 32.82);        // 檐口天沟
      [49.1, 117.9].forEach(function (ex2) { B.trim.box(0.16, 0.34, 2.6, ex2, 10.24, 34.16); });
      // ---- 立柱（避开扶梯口 x 72.3..75.7）----
      [52, 61, 69, 80, 88, 97, 106, 116].forEach(function (cx3) {
        B.frame.cyl(0.15, 0.21, 3.66, 10, cx3, 8.43, 34.06);
        B.trim.cyl(0.26, 0.3, 0.16, 10, cx3, 6.68, 34.06);
        B.frame.box(1.9, 0.12, 0.16, cx3, 10.32, 34.06);
        addBox(cx3, 34.06, 0.46, 0.46, 6.6, 10.2, 'post');
      });
      // ---- 整排灯：17 盏暖光筒灯 + 两条连续 LED 灯槽 ----
      var glowB = new XF.world.Builder();
      glowB.box(69.2, 0.05, 0.1, 83.5, 10.11, 32.99);
      glowB.box(69.2, 0.05, 0.1, 83.5, 10.43, 34.34);
      for (var lx2 = 51; lx2 <= 117; lx2 += 4) {
        B.dark.box(1.0, 0.12, 0.4, lx2, 9.99, 34.5);
        B.frame.box(0.05, 0.36, 0.05, lx2, 10.2, 34.5);
        glowB.box(0.84, 0.05, 0.28, lx2, 9.92, 34.5);
      }
      var lampMesh = glowB.mesh(matGlowWarm, false, false); lampMesh.name = 'skyset_canopylamp'; g.add(lampMesh);
      // ---- 候车长椅（靠南侧玻璃栏，面向列车；避开廊桥/立柱/扶梯口，x = 58.9 / 64.8 / 83）----
      [[58.9, 34.1], [64.8, 34.1], [83, 34.1]].forEach(function (bn3) {
        B.seat.box(3.4, 0.12, 0.5, bn3[0], 7.02, bn3[1]);
        B.seat.box(3.4, 0.5, 0.1, bn3[0], 7.34, bn3[1] - 0.26);
        B.frame.box(0.1, 0.42, 0.44, bn3[0] - 1.5, 6.81, bn3[1]);
        B.frame.box(0.1, 0.42, 0.44, bn3[0] + 1.5, 6.81, bn3[1]);
        addBox(bn3[0], bn3[1] - 0.04, 3.5, 0.66, 6.6, 7.6, 'skyseat');
      });
      // ---- 站台吊牌（双面）----
      function hangBoard(bx3, tex, w2, z3, y3) {
        var board = new THREE.Mesh(new THREE.BoxGeometry(w2, 1.05, 0.12), matRoofTrim); board.position.set(bx3, y3, z3); g.add(board);
        var pf = new THREE.Mesh(new THREE.PlaneGeometry(w2 - 0.12, 0.93), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        pf.position.set(bx3, y3, z3 + 0.07); g.add(pf);
        var pb = new THREE.Mesh(new THREE.PlaneGeometry(w2 - 0.12, 0.93), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        pb.position.set(bx3, y3, z3 - 0.07); pb.rotation.y = Math.PI; g.add(pb);
        [-w2 / 2 + 0.8, w2 / 2 - 0.8].forEach(function (rx2) { B.frame.box(0.06, 0.95, 0.06, bx3 + rx2, y3 + 1.0, z3); });
      }
      hangBoard(64, M.textTexture('3 号站台　G-7 次 → 方岛', { w: 1024, h: 128, bg: '#0d4e6b', fg: '#f2fbff', size: 58 }), 9.2, 34.3, 9.28);
      hangBoard(100, M.textTexture('3 号站台　G-8 次 ← 天空王国旧址', { w: 1024, h: 128, bg: '#33414b', fg: '#e8eff3', size: 54 }), 9.2, 34.3, 9.28);
      // ---- 78 号登车门 PSD 高站台屏蔽门（与列车门联动，车到才开）----
      T.skyBoardLeaves = [];
      [-1, 1].forEach(function (sd2) {
        var leaf = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.25, 0.07), matLeaf);
        leaf.position.set(78 + sd2 * 0.71, 6.6 + 1.13, 37.5);
        leaf.userData.bx = 78 + sd2 * 0.71; leaf.userData.dir = sd2; leaf.name = 'sky_psd_leaf';
        g.add(leaf); T.skyBoardLeaves.push(leaf);
        var band = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 0.09), matRoofTrim); band.position.set(0, -0.18, 0); leaf.add(band);
        var dot2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.09), new THREE.MeshBasicMaterial({ color: 0x7ef0ff })); dot2.position.set(0, 0.35, 0); leaf.add(dot2);
      });
      [-1.6, 1.6].forEach(function (px5) { B.trim.box(0.2, 2.6, 0.3, 78 + px5, 6.6 + 1.3, 37.5); addBox(78 + px5, 37.5, 0.24, 0.34, 6.6, 9.2, 'skypsdpost'); });
      B.trim.box(3.4, 0.34, 0.34, 78, 6.6 + 2.46, 37.5);
      var psdGlow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.12), matGlow); psdGlow.position.set(78, 6.6 + 2.28, 37.32); g.add(psdGlow);
      var doorSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.58), new THREE.MeshBasicMaterial({ map: M.textTexture('78 号门 · G-7 → 方岛', { w: 512, h: 112, bg: '#0d5d7a', fg: '#eaf8ff', size: 44 }), toneMapped: false }));
      doorSign.position.set(78, 8.74, 37.28); doorSign.rotation.y = Math.PI; g.add(doorSign);
      var psdCol = { type: 'box', minX: S.x + 76.55, maxX: S.x + 79.45, minZ: S.z + 37.4, maxZ: S.z + 37.6, minY: S.y + 6.6, maxY: S.y + 8.0, tag: 'skypsd', _closedY: S.y + 8.0 };
      XF.world.colliders.push(psdCol); T.skyBoardGate = psdCol;
      // 门槛踏板（补齐旧登车台 z 37.5 → 车地板 z 38.0 的缝）
      var sill = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.12, 0.62), matSteel); sill.position.set(78, 6.56, 37.76); g.add(sill);
      addBox(78, 37.76, 3.0, 0.66, 6.35, 6.62, 'skyplatform');
      // ---- 信风号车厢内部碰撞（教程车与真实车停靠同位共用）：地板 / 两侧壁（车门留洞）/ 端墙 / 车顶 ----
      addBox(95, 40, 90.2, 3.92, 6.4, 6.7, 'skyplatform');
      [[49.9, 52.32], [53.68, 64.32], [65.68, 77.32], [78.68, 89.32], [90.68, 101.32], [102.68, 113.32], [114.68, 126.32], [127.68, 138.32]].forEach(function (sg5) {
        addBox((sg5[0] + sg5[1]) / 2, 38.0, sg5[1] - sg5[0], 0.16, 6.7, 9.5, 'skytrainwall');
      });
      addBox(95, 41.96, 90.2, 0.16, 6.7, 9.5, 'skytrainwall');
      addBox(50.05, 40, 0.22, 3.92, 6.7, 9.5, 'skytrainwall');
      addBox(139.95, 40, 0.22, 3.92, 6.7, 9.5, 'skytrainwall');
      addBox(95, 40, 90.0, 3.9, 9.3, 9.42, 'skytrainroof');
    })();

    // ================= 站厅小景：咖啡亭 / 花箱 / 灯柱 / 时钟 / 信息屏 =================
    (function () {
      var kiosk = new THREE.Group(); kiosk.position.set(-54, 0, 6); g.add(kiosk);
      var kb = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.0, 8.6), new THREE.MeshStandardMaterial({ color: 0xead9bd, roughness: 0.75 }));
      kb.position.y = 1.5; kb.castShadow = true; kb.receiveShadow = true; kiosk.add(kb);
      B.trim.box(5.0, 0.3, 9.2, -54, 3.14, 6);
      var kSignTex = M.textTexture('云朵咖啡 · 热牛奶', { w: 512, h: 128, bg: '#fff6e6', fg: '#8a5a2b', size: 60 });
      var kSign = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.2), new THREE.MeshBasicMaterial({ map: kSignTex, toneMapped: false }));
      kSign.position.set(-51.7, 3.9, 6); kSign.rotation.y = Math.PI / 2; kiosk.add(kSign);
      for (var aw = 0; aw < 5; aw++) {
        var awn = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 1.5), new THREE.MeshStandardMaterial({ color: aw % 2 ? 0xf7fbfd : 0x3fb0d8, roughness: 0.6 }));
        awn.position.set(-51.6, 2.95, 2.4 + aw * 1.7); awn.rotation.z = 0.22; kiosk.add(awn);
      }
      var kWin = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 1.4), matGlass2); kWin.position.set(-51.75, 1.7, 6); kWin.rotation.y = Math.PI / 2; kiosk.add(kWin);
      B.white.box(0.9, 0.16, 7.6, -51.3, 1.12, 6);
      addBox(-54, 6, 5.0, 9.2, 0, 3.4, 'kiosk');
    })();
    // 花箱（沿北墙摆，绝不挡出生视线）
    [[-62, 14, 0.0], [-60, 26, 0.0], [-24, -8, 0.0], [16, -30, 0.0], [52, -30, 0.0]].forEach(function (pl, i) {
      B.white.box(1.8, 0.85, 4.6, pl[0], 0.42, pl[1]);
      B.seat.box(1.5, 0.12, 4.3, pl[0], 0.9, pl[1]);
      var bloomC = [0xff8fa3, 0xffd166, 0xff6f91, 0xf7a8c4];
      for (var fl = 0; fl < 5; fl++) {
        var bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 + (fl % 2) * 0.1, 0), new THREE.MeshStandardMaterial({ color: fl % 2 ? bloomC[(i + fl) % 4] : 0x4f8a5b, roughness: 0.85, flatShading: true }));
        bush.position.set(pl[0] + ((fl % 3) - 1) * 0.3, 1.15, pl[1] - 1.7 + fl * 0.85); bush.castShadow = true; g.add(bush);
      }
      addBox(pl[0], pl[1], 1.9, 4.7, 0, 1.0, 'planter');
    });
    // 靠墙的长椅（大厅里总得有人坐）
    [[-16, -34, 0], [8, -34, 0], [30, -34, 0], [54, -34, 0], [-60, 2, Math.PI / 2], [60, 22, Math.PI]].forEach(function (bn) {
      var bw2 = 5.2, rot = bn[2];
      B.seat.box(bw2, 0.16, 1.0, bn[0], 0.44, bn[1], rot);
      B.seat.box(bw2, 0.72, 0.14, bn[0] - Math.sin(rot) * 0.45, 0.84, bn[1] - Math.cos(rot) * 0.45, rot);
      B.trim.box(0.16, 0.44, 0.9, bn[0] - Math.cos(rot) * 2.4, 0.22, bn[1] + Math.sin(rot) * 2.4, rot);
      B.trim.box(0.16, 0.44, 0.9, bn[0] + Math.cos(rot) * 2.4, 0.22, bn[1] - Math.sin(rot) * 2.4, rot);
      addBox(bn[0], bn[1], rot ? 1.2 : 5.3, rot ? 5.3 : 1.2, 0, 1.2, 'seat');
    });
    // 灯柱
    [[-42, -8], [-14, 12], [22, -14], [54, -8], [70, 6], [-58, 24], [24, 24]].forEach(function (lp) {
      B.frame.cyl(0.12, 0.2, 6.4, 8, lp[0], 3.2, lp[1]);
      var globe = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffe9b8, emissiveIntensity: 0.5, roughness: 0.4 }));
      globe.position.set(lp[0], 6.7, lp[1]); g.add(globe);
      addBox(lp[0], lp[1], 0.5, 0.5, 0, 6.5, 'lamp');
    });
    // 时钟柱（大厅中央偏北）
    B.trim.box(1.1, 7.2, 1.1, -8, 3.6, -18);
    var clockFace = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28), new THREE.MeshBasicMaterial({ color: 0xf4fbff }));
    clockFace.position.set(-8, 7.7, -17.4); g.add(clockFace);
    B.trim.box(3.4, 0.3, 0.5, -8, 9.1, -18);
    addBox(-8, -18, 1.2, 1.2, 0, 8.4, 'clock');
    // 发车信息屏（横挂在大厅中央上空，四面八方都看得到）
    var depTex = M.textTexture('08:40  G-7 信风号 → 方岛   三号站台 检票中', { w: 1024, h: 160, bg: '#eaf6fc', fg: '#0d5d7a', size: 54 });
    var dep = new THREE.Mesh(new THREE.BoxGeometry(20, 1.9, 0.4), matWall2);
    dep.position.set(4, 8.6, 12); g.add(dep);
    var depFace = new THREE.Mesh(new THREE.PlaneGeometry(19.4, 1.65), new THREE.MeshBasicMaterial({ map: depTex, toneMapped: false }));
    depFace.position.set(4, 8.6, 12.22); g.add(depFace);
    var depFace2 = new THREE.Mesh(new THREE.PlaneGeometry(19.4, 1.65), new THREE.MeshBasicMaterial({ map: depTex, toneMapped: false }));
    depFace2.position.set(4, 8.6, 11.78); depFace2.rotation.y = Math.PI; g.add(depFace2);
    B.trim.cyl(0.1, 0.1, 7.6, 6, -4, 4.2, 12);
    B.trim.cyl(0.1, 0.1, 7.6, 6, 12, 4.2, 12);
    // 站名牌（挂在北墙上，正对出生点）
    var signTex = M.textTexture('天空王国 · 云上中转站', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 72 });
    var sgn = new THREE.Mesh(new THREE.PlaneGeometry(30, 4.2), new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false }));
    sgn.position.set(44, 9.0, -40.4); g.add(sgn);
    B.white.box(31, 4.8, 0.24, 44, 9.0, -40.55);

    // ================= 二层换乘夹层（真楼梯 / 真扶梯 / 真电梯上去）=================
    (function () {
      var MZ = 6.6;                     // 夹层地面高度
      // 楼板（中间留出楼梯与扶梯的中庭）
      var slabA = new THREE.Mesh(new THREE.BoxGeometry(79, 0.7, 20), matWall2);
      slabA.position.set(-24.5, MZ - 0.35, -30); slabA.receiveShadow = true; slabA.castShadow = true; g.add(slabA);
      // 东侧楼板一直伸到电梯门口（否则出电梯会踩空）
      var slabB = new THREE.Mesh(new THREE.BoxGeometry(9, 0.7, 14.4), matWall2);
      slabB.position.set(19.5, MZ - 0.35, -27.2); slabB.receiveShadow = true; slabB.castShadow = true; g.add(slabB);
      addBox(-24.5, -30, 79, 20, MZ - 0.7, MZ, 'mezz');
      addBox(19.5, -27.2, 9, 14.4, MZ - 0.7, MZ, 'mezz');
      // 夹层的暖色地面
      var mzFloor = new THREE.Mesh(new THREE.BoxGeometry(78.6, 0.06, 19.6), new THREE.MeshStandardMaterial({ map: matFloor.map, color: 0x9d978c, roughness: 0.6 }));
      mzFloor.position.set(-24.5, MZ + 0.01, -30); g.add(mzFloor);
      var mzFloor2 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.06, 14.0), mzFloor.material);
      mzFloor2.position.set(19.5, MZ + 0.01, -27.2); g.add(mzFloor2);
      // 支撑柱
      [-60, -30, 0, 12].forEach(function (cx) {
        B.white.cyl(0.55, 0.62, MZ, 12, cx, MZ / 2, -22);
        B.trim.box(1.3, 0.3, 1.3, cx, MZ - 0.8, -22);
        addBox(cx, -22, 1.3, 1.3, 0, MZ, 'column');
      });
      // 夹层边缘护栏（楼梯口、扶梯口留空）
      function rail(x0, x1, z) {
        var L = x1 - x0, cx = (x0 + x1) / 2;
        B.rail.box(L, 0.1, 0.14, cx, MZ + 1.15, z);
        B.rail.box(L, 0.08, 0.12, cx, MZ + 0.55, z);
        for (var rx = x0; rx <= x1 + 0.01; rx += 2.2) B.rail.box(0.1, 1.1, 0.1, Math.min(rx, x1), MZ + 0.55, z);
        addBox(cx, z, L, 0.4, MZ, MZ + 1.25, 'rail');
      }
      rail(-64, -45, -20.2); rail(-33, -5, -20.2); rail(5, 15, -20.2); rail(15.2, 24, -20.2);

      // —— 真楼梯：33 级，从大厅 z=-9 走到夹层 z=-20 ——
      var steps = 33, rise = MZ / steps, run = 10.6 / steps;
      // 台阶下的斜梁（看起来是实心楼梯，不是悬空踏板）
      var stringer = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.5, Math.sqrt(10.6 * 10.6 + MZ * MZ)), matWall2);
      stringer.position.set(-39, MZ / 2 - 0.35, -14.85);
      stringer.rotation.x = Math.atan2(MZ, 10.6); g.add(stringer);
      for (var si2 = 0; si2 < steps; si2++) {
        var sz = -9.2 - si2 * run, sy2 = (si2 + 1) * rise;
        // 每一级都是「从地面长上来」的实体，不是悬空踏板
        B.white.box(10.4, sy2, run + 0.02, -39, sy2 / 2, sz - run / 2);
        B.trim.box(10.5, 0.05, 0.06, -39, sy2, sz - run);
        addBox(-39, sz - run / 2, 10.4, run + 0.04, 0, sy2, 'stair');
      }
      // 楼梯扶手
      [-44.2, -33.8].forEach(function (sxr) {
        for (var qi = 0; qi < steps; qi += 2) {
          var qz = -9.2 - qi * run, qy = (qi + 1) * rise;
          B.rail.box(0.1, 1.0, 0.1, sxr, qy + 0.5, qz);
        }
        B.rail.box(0.12, 0.12, 11.6, sxr, 0.35, -14.8);
      });

      // —— 真扶梯：从大厅 z=-9 上行到夹层 z=-19 ——
      (function () {
        var escLen2 = Math.sqrt(10.4 * 10.4 + MZ * MZ);
        var grp = new THREE.Group(); grp.position.set(0, 0, -9.0); grp.rotation.x = Math.atan2(MZ, 10.4); g.add(grp);
        var base = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.5, escLen2), matSteel);
        base.position.set(0, -0.22, -escLen2 / 2 + 0.2); grp.add(base);
        var stepG = new THREE.Group(); grp.add(stepG);
        var stepGeo = new THREE.BoxGeometry(7.4, 0.18, 0.42);
        var stepMat2 = new THREE.MeshStandardMaterial({ color: 0xb9c6ce, roughness: 0.45, metalness: 0.35 });
        for (var ei = 0; ei < 24; ei++) {
          var st2 = new THREE.Mesh(stepGeo, stepMat2);
          st2.position.set(0, 0.08, -0.2 - ei * 0.44); stepG.add(st2);
        }
        T.skyEscStep = stepG;
        [-3.85, 3.85].forEach(function (sx4) {
          var side2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, escLen2), matGlass);
          side2.position.set(sx4, 0.55, -escLen2 / 2 + 0.2); grp.add(side2);
          var hand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, escLen2), matTeal);
          hand.position.set(sx4, 1.12, -escLen2 / 2 + 0.2); grp.add(hand);
        });
        // 扶手两端立牌
        B.trim.box(0.2, 3.2, 0.2, -4.1, 1.6, -8.7); B.trim.box(0.2, 3.2, 0.2, 4.1, 1.6, -8.7);
        // 隐形台阶碰撞：可以真的走上去
        var nes = 32, nrise = MZ / nes, nrun = 10.4 / nes;
        for (var ni = 0; ni < nes; ni++) addBox(0, -9.2 - ni * nrun - nrun / 2, 7.8, nrun + 0.04, 0, (ni + 1) * nrise, 'esc');
      })();

      // —— 真电梯：轿厢 + 滑门 + 面板（T.skyElevator）——
      (function () {
        var EX = 19, EZ = -36.5;          // 轿厢中心
        var shaftMat = new THREE.MeshStandardMaterial({ color: 0xa9b7c0, roughness: 0.4, metalness: 0.5 });
        // 井道三面
        B.white.box(0.4, 13.0, 7.4, EX - 3.4, 6.4, EZ);
        B.white.box(0.4, 13.0, 7.4, EX + 3.4, 6.4, EZ);
        B.white.box(7.2, 13.0, 0.4, EX, 6.4, EZ - 3.4);
        addBox(EX - 3.4, EZ, 0.5, 7.4, 0, 13, 'shaft');
        addBox(EX + 3.4, EZ, 0.5, 7.4, 0, 13, 'shaft');
        addBox(EX, EZ - 3.4, 7.4, 0.5, 0, 13, 'shaft');
        // 门框
        B.trim.box(0.3, 3.4, 0.3, EX - 2.0, 1.6, EZ + 3.2);
        B.trim.box(0.3, 3.4, 0.3, EX + 2.0, 1.6, EZ + 3.2);
        B.trim.box(4.4, 0.35, 0.34, EX, 3.3, EZ + 3.2);
        // 轿厢
        var car = new THREE.Group(); car.position.set(EX, 0, EZ); g.add(car);
        var carMat = new THREE.MeshStandardMaterial({ color: 0xdfe8ec, roughness: 0.35, metalness: 0.25 });
        var floor2 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 5.6), carMat); floor2.position.y = 0.09; car.add(floor2);
        var ceil2 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 5.6), carMat); ceil2.position.y = 2.75; car.add(ceil2);
        B.trim.box(5.4, 0.2, 5.4, EX, 0.02, EZ);
        [[-2.7, 0, 0], [2.7, 0, 0], [0, 0, -2.7]].forEach(function (w2) {
          var wall2 = new THREE.Mesh(new THREE.BoxGeometry(w2[0] ? 0.16 : 5.5, 2.6, w2[0] ? 5.5 : 0.16), carMat);
          wall2.position.set(w2[0], 1.4, w2[2]); car.add(wall2);
        });
        var lgt = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.06, 0.5), matGlowWarm); lgt.position.set(0, 2.68, 0); car.add(lgt);
        // 两扇滑门（沿 x 滑开）——空闲时是开着的，等人进来
        var doorMat = new THREE.MeshStandardMaterial({ color: 0xc3d3da, roughness: 0.22, metalness: 0.55 });
        var dL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 0.1), doorMat); dL.position.set(-2.16, 1.3, 2.68); car.add(dL);
        var dR = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 0.1), doorMat); dR.position.set(2.16, 1.3, 2.68); car.add(dR);
        // 轿厢内的楼层按钮面板（E 打开）
        var panel = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.05), new THREE.MeshStandardMaterial({ color: 0x2a3b45, roughness: 0.4, metalness: 0.5 }));
        panel.position.set(2.45, 1.3, 2.6); panel.rotation.y = -0.25; car.add(panel);
        var pf = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.72), new THREE.MeshBasicMaterial({ map: (function () {
          var cv = document.createElement('canvas'); cv.width = 128; cv.height = 160; var x2 = cv.getContext('2d');
          x2.fillStyle = '#eef7fb'; x2.fillRect(0, 0, 128, 160);
          x2.fillStyle = '#0d5d7a'; x2.font = 'bold 26px "Microsoft YaHei",sans-serif'; x2.textAlign = 'center';
          x2.fillText('2F', 64, 48); x2.fillText('1F', 64, 108);
          var t2 = new THREE.CanvasTexture(cv); if (THREE.sRGBEncoding !== undefined) t2.encoding = THREE.sRGBEncoding; return t2;
        })(), toneMapped: false }));
        pf.position.set(2.44, 1.3, 2.63); pf.rotation.y = -0.25; car.add(pf);
        T.skyElevator = { car: car, dL: dL, dR: dR, x: EX, z: EZ, y: 0, target: 0, state: 'idle', t: 0 };
        // R61：天空王国站电梯 —— 轿厢内操纵面板（两层各一个），必须先走进轿厢再选层
        if (XF.game && XF.game.registerInteractable) {
          [[1, 0, '2F 换乘夹层'], [2, 6.6, '1F 站厅层']].forEach(function (lf) {
            XF.game.registerInteractable({
              id: 'sky_lift_panel_' + lf[0], x: EX, z: EZ, y: lf[1] + 1.25, r: 2.35,
              label: '电梯轿厢面板 · 去 ' + lf[2] + '（须站在轿厢内）',
              action: function () { T.callElevator(lf[0] === 1 ? 2 : 1); }
            });
          });
        }
        // 电梯口地面标识
        var eVest = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.6), new THREE.MeshStandardMaterial({ color: 0x1d6f8c, roughness: 0.8 }));
        eVest.rotation.x = -Math.PI / 2; eVest.position.set(EX, 0.02, EZ + 4.2); g.add(eVest);
        var eSign = M.textTexture('电梯 · ELEVATOR', { w: 512, h: 128, bg: '#f7fbfd', fg: '#0d5d7a', size: 64 });
        var es = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshBasicMaterial({ map: eSign, toneMapped: false }));
        es.position.set(EX, 4.0, EZ + 3.25); g.add(es);
      })();

      // ================= 夹层：服务中心 / 换乘口 / 站次表 =================
      // 服务中心（柜台朝南）
      var scx = -24, scz = -36.6;
      B.white.box(20, 1.15, 1.7, scx, MZ + 0.6, scz);
      B.trim.box(20.4, 0.14, 1.9, scx, MZ + 1.24, scz);
      B.trim.box(20.4, 0.45, 1.9, scx, MZ + 0.22, scz);
      B.white.box(20, 3.6, 0.4, scx, MZ + 1.8, -39.7);
      B.white.box(0.36, 4.2, 3.4, scx - 10.2, MZ + 2.1, -38.2);
      B.white.box(0.36, 4.2, 3.4, scx + 10.2, MZ + 2.1, -38.2);
      B.white.box(21, 0.34, 4.4, scx, MZ + 4.25, -38.4);
      [-6.2, 0, 6.2].forEach(function (wx2) {
        var gl3 = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.0), matGlass2);
        gl3.position.set(scx + wx2, MZ + 2.3, scz + 0.9); g.add(gl3);
        B.trim.box(4.4, 0.14, 0.22, scx + wx2, MZ + 3.4, scz + 0.9);
        B.trim.box(4.4, 0.14, 0.22, scx + wx2, MZ + 1.32, scz + 0.9);
        var lamp2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), matGlowWarm);
        lamp2.position.set(scx + wx2, MZ + 3.55, scz + 1.0); g.add(lamp2);
      });
      addBox(scx, scz - 1.4, 20.4, 3.4, MZ, MZ + 4.4, 'counter');
      var scSign = M.textTexture('服务中心 · 问询 / 改签 / 失物招领 / 无障碍', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 58 });
      var scs = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.0), new THREE.MeshBasicMaterial({ map: scSign, toneMapped: false }));
      scs.position.set(scx, MZ + 5.0, scz + 1.7); g.add(scs);
      B.white.box(16.4, 2.4, 0.2, scx, MZ + 5.0, scz + 1.5);

      // 换乘口（岛式闸机 + 门楣）—— 放在夹层楼板上，扶梯上来正对着
      [-12, -7.5, -3.0, 1.5].forEach(function (gx2) {
        B.white.box(1.8, 1.25, 1.4, gx2, MZ + 0.63, -28.0);
        B.trim.box(1.9, 0.1, 1.5, gx2, MZ + 1.3, -28.0);
        addBox(gx2, -28.0, 1.9, 1.45, MZ, MZ + 1.35, 'xgate');
      });
      var trSignTex = M.textTexture('换乘口  TRANSFER  →  环岛线 / 云上快线', { w: 1024, h: 160, bg: '#f7fbfd', fg: '#0d5d7a', size: 56 });
      var trSign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.2), new THREE.MeshBasicMaterial({ map: trSignTex, toneMapped: false }));
      trSign.position.set(-5.25, MZ + 3.0, -25.6); g.add(trSign);
      B.trim.box(0.28, 4.2, 0.3, -13.5, MZ + 2.1, -25.9);
      B.trim.box(0.28, 4.2, 0.3, 3.0, MZ + 2.1, -25.9);

      // 站次表（北墙大屏，可走近看详细）
      var depRows = [
        ['08:40', 'G-7', '方岛', '三号站台', '检票中', '#0d7ea8'],
        ['08:52', 'G-8', '天空王国旧址', '三号站台', '正点', '#1c6b4a'],
        ['09:06', 'C-2', '珊瑚湾', '四号站台', '正点', '#1c6b4a'],
        ['09:18', 'C-5', '学院区', '四号站台', '正点', '#1c6b4a'],
        ['09:30', 'G-9', '方岛', '三号站台', '正点', '#1c6b4a']
      ];
      var depCv = document.createElement('canvas'); depCv.width = 1024; depCv.height = 512;
      var dc = depCv.getContext('2d');
      dc.fillStyle = '#eef7fb'; dc.fillRect(0, 0, 1024, 512);
      dc.fillStyle = '#d3ebf6'; dc.fillRect(0, 0, 1024, 76);
      dc.fillStyle = '#0d4a63'; dc.font = 'bold 40px "Microsoft YaHei",sans-serif';
      dc.fillText('站次表 · 云上中转站', 34, 52);
      dc.font = '24px "Microsoft YaHei",sans-serif'; dc.fillStyle = '#3d6d82';
      dc.fillText('发车时间', 40, 118); dc.fillText('车次', 250, 118); dc.fillText('终到站', 400, 118); dc.fillText('站台', 700, 118); dc.fillText('状态', 860, 118);
      depRows.forEach(function (row, i) {
        var y = 176 + i * 62;
        if (i % 2 === 0) { dc.fillStyle = 'rgba(13,74,99,0.07)'; dc.fillRect(24, y - 34, 976, 54); }
        dc.fillStyle = row[5]; dc.font = (i === 0 ? 'bold ' : '') + '28px "Microsoft YaHei",sans-serif';
        dc.fillText(row[0], 40, y); dc.fillText(row[1], 250, y); dc.fillText(row[2], 400, y);
        dc.fillText(row[3], 700, y); dc.fillText(row[4], 860, y);
      });
      var depT = new THREE.CanvasTexture(depCv); if (THREE.sRGBEncoding !== undefined) depT.encoding = THREE.sRGBEncoding;
      var bigDep = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: depT, toneMapped: false }));
      bigDep.position.set(-46, MZ + 4.1, -39.4); g.add(bigDep);
      B.white.box(14.6, 3.9, 0.3, -46, MZ + 4.1, -39.6);

      // 夹层长椅、绿植、吸顶灯
      [-52, -44, -12, 4].forEach(function (bx) {
        B.seat.box(4.6, 0.16, 1.0, bx, MZ + 0.44, -22.4);
        B.seat.box(4.6, 0.7, 0.14, bx, MZ + 0.83, -22.9);
        B.trim.box(0.16, 0.44, 0.9, bx - 2.2, MZ + 0.22, -22.4);
        B.trim.box(0.16, 0.44, 0.9, bx + 2.2, MZ + 0.22, -22.4);
        addBox(bx, -22.6, 4.7, 1.1, MZ, MZ + 1.2, 'seat');
      });
      for (var mzLx = -56; mzLx <= 12; mzLx += 12) {
        var mzLamp = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.5), matGlowWarm);
        mzLamp.position.set(mzLx, MZ + 3.6, -30); g.add(mzLamp);
      }
      // 夹层底下（1F 售票厅）的补光：买票的地方别黑着
      for (var uLx = -56; uLx <= 8; uLx += 16) {
        var uLamp = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 0.42), matGlowWarm);
        uLamp.position.set(uLx, MZ - 0.12, -30.5); g.add(uLamp);
      }
      // 2F 电梯口灯箱
      B.trim.box(0.16, 3.0, 0.16, 16.9, MZ + 1.5, -33.0);
      B.trim.box(0.16, 3.0, 0.16, 21.1, MZ + 1.5, -33.0);
      var eSign2 = M.textTexture('电梯 · 2F 换乘夹层', { w: 640, h: 128, bg: '#f7fbfd', fg: '#0d5d7a', size: 56 });
      var es2 = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.76), new THREE.MeshBasicMaterial({ map: eSign2, toneMapped: false }));
      es2.position.set(19, MZ + 2.75, -33.0); g.add(es2);
    })();

    // ================= 站外广场小景：灯柱 / 花箱 / 旗杆 / 长椅 =================
    (function () {
      [[-54, -66], [-54, -120], [58, -66], [58, -120], [-86, -92], [90, -92]].forEach(function (lp2) {
        B.frame.cyl(0.14, 0.24, 7.6, 8, lp2[0], 3.8, lp2[1]);
        var globe2 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffe9b8, emissiveIntensity: 0.55, roughness: 0.4 }));
        globe2.position.set(lp2[0], 7.9, lp2[1]); g.add(globe2);
        B.trim.box(0.7, 0.3, 0.7, lp2[0], 0.18, lp2[1]);
        addBox(lp2[0], lp2[1], 0.55, 0.55, 0, 7.6, 'lamp');
      });
      [[-56, -92], [56, -92], [-56, -134], [56, -134]].forEach(function (pl2, pi) {
        B.white.box(3.4, 0.9, 3.4, pl2[0], 0.45, pl2[1]);
        B.seat.box(3.0, 0.14, 3.0, pl2[0], 0.94, pl2[1]);
        var bloomC2 = [0xff8fa3, 0xffd166, 0xff6f91, 0xf7a8c4];
        for (var fl2 = 0; fl2 < 6; fl2++) {
          var bush2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46 + (fl2 % 2) * 0.12, 0), new THREE.MeshStandardMaterial({ color: fl2 % 2 ? bloomC2[(pi + fl2) % 4] : 0x4f8a5b, roughness: 0.85, flatShading: true }));
          bush2.position.set(pl2[0] + ((fl2 % 3) - 1) * 0.78, 1.28, pl2[1] + (Math.floor(fl2 / 3) - 0.5) * 1.6); bush2.castShadow = true; g.add(bush2);
        }
        addBox(pl2[0], pl2[1], 3.5, 3.5, 0, 1.25, 'planter');
      });
      [-40, -26, 26, 40].forEach(function (fx2) {
        B.frame.cyl(0.1, 0.14, 17, 8, fx2, 8.5, -57);
        var flag = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.9, 6, 1), new THREE.MeshStandardMaterial({ color: 0xd8352a, roughness: 0.8, side: THREE.DoubleSide }));
        flag.position.set(fx2 + 1.55, 15.8, -57); flag.rotation.y = 0.35; g.add(flag);
        addBox(fx2, -57, 0.4, 0.4, 0, 17, 'flag');
      });
      [[-46, -78], [50, -78]].forEach(function (bn2) {
        B.seat.box(5.2, 0.16, 1.0, bn2[0], 0.46, bn2[1]);
        B.seat.box(5.2, 0.72, 0.14, bn2[0], 0.86, bn2[1] - 0.45);
        B.trim.box(0.16, 0.46, 0.9, bn2[0] - 2.4, 0.23, bn2[1]);
        B.trim.box(0.16, 0.46, 0.9, bn2[0] + 2.4, 0.23, bn2[1]);
        addBox(bn2[0], bn2[1], 5.3, 1.2, 0, 1.2, 'seat');
      });
    })();

    // ================= 合并重复构件，压低 draw call =================
    var bmat = {
      frame: matSteel, trim: matTeal, rail: matSteel, seat: new THREE.MeshStandardMaterial({ color: 0x2f6b86, roughness: 0.75 }),
      white: matWall, dark: matDark
    };
    Object.keys(B).forEach(function (k) {
      if (!B[k].geoms.length) return;
      var m = B[k].mesh(bmat[k], true, true);
      m.name = 'skyset_' + k; g.add(m);
    });

    scene.add(g);
    T.skySet = g;
    // 局部碰撞 → 世界坐标
    local.forEach(function (b) {
      if (b[6] === 'skyplatform') return XF.world.addBox(S.x + b[0], S.z + b[1], b[2], b[3], S.y + b[4], S.y + b[5], 'skyplatform');
      XF.world.addBox(S.x + b[0], S.z + b[1], b[2], b[3], S.y + b[4], S.y + b[5], b[6]);
    });
  };

  // 电梯：关门 → 升降 → 开门；玩家锁在轿厢里跟着一起走
  T.elevatorFloorY = function (floor) { return floor === 2 ? 6.6 : 0; };
  T.callElevator = function (floor) {
    var e = T.skyElevator;
    if (!e || XF.ui.dialogue.isOpen()) return false;
    var P2 = XF.player, H = XF.ui.hud, S2 = T.SKY;
    // R61：必须先走进轿厢并站在里面，电梯才会关门运行（不再把站厅外的玩家直接吸上去）
    if (!P2 || Math.abs(P2.x - e.x) > 2.45 || Math.abs(P2.z - e.z) > 2.45 || Math.abs(P2.y - ((S2 ? S2.y : 0) + e.y + 0.02)) > 1.5) {
      if (H) H.toast('请先走进电梯轿厢（一楼大厅东侧），站在轿厢里再按面板选层');
      return false;
    }
    if (e.state !== 'idle') { if (H) H.toast('电梯正在运行，请稍候'); return false; }
    e.from = e.y; e.target = T.elevatorFloorY(floor);
    if (Math.abs(e.target - e.from) < 0.05) { if (H) H.toast('已经在这一层了'); return false; }
    e.state = 'closing'; e.t = 0;
    P2.inputLocked = true; P2.vx = P2.vz = 0;
    if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
    if (H) H.toast('轿厢门关闭 · 电梯' + (floor === 2 ? '上行 · 2F 换乘夹层' : '下行 · 1F 站厅层'), 1800);
    return true;
  };
  T.updateElevator = function (dt) {
    var e = T.skyElevator; if (!e || e.state === 'idle') return;
    var S = T.SKY, P = XF.player;
    e.t += dt;
    if (e.state === 'closing' || e.state === 'opening') {
      var k = Math.min(1, e.t / 0.9);
      // 关门：从两侧滑回中间（±2.16 → ±1.1）；开门反过来
      var slide = (e.state === 'closing' ? 1 - k : k) * 1.06;
      e.dL.position.x = -1.1 - slide; e.dR.position.x = 1.1 + slide;
      if (k >= 1) {
        if (e.state === 'closing') { e.state = 'moving'; e.t = 0; }
        else {
          e.state = 'idle';
          if (P) { P.inputLocked = false; P.y = S.y + e.y + 0.02; P.vy = 0; P.onGround = true; }
          if (XF.audio && XF.audio.ready) XF.audio.sfx('chime');
        }
      }
    } else if (e.state === 'moving') {
      var k2 = Math.min(1, e.t / 2.4);
      var ee = k2 < 0.5 ? 2 * k2 * k2 : 1 - Math.pow(-2 * k2 + 2, 2) / 2;
      e.y = e.from + (e.target - e.from) * ee;
      e.car.position.y = e.y;
      if (P) { P.y = S.y + e.y + 0.02; P.vy = 0; P.onGround = true; }
      if (k2 >= 1) { e.state = 'opening'; e.t = 0; if (XF.audio && XF.audio.ready) XF.audio.sfx('door'); }
    }
  };
  // ---------- 信风号车厢内景（开场过场专用）----------
  // [场景] 信风号车厢 · 靠窗三连座
  T.CAR = { x: 2600, y: 620, z: -900 };
  T.buildCarriage = function (scene) {
    var C0 = T.CAR, g = new THREE.Group(); g.position.set(C0.x, C0.y, C0.z); g.name = 'carriage';
    var wallMat = new THREE.MeshStandardMaterial({ color: 0xeff4f8, roughness: 0.58, metalness: 0.04 });
    var floorMat = new THREE.MeshStandardMaterial({ color: 0xb6c3cc, roughness: 0.72 });
    var seatMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe7, roughness: 0.9 });
    var seatMat2 = new THREE.MeshStandardMaterial({ color: 0x92a9bb, roughness: 0.78 });
    var steelMat = new THREE.MeshStandardMaterial({ color: 0x9fb2c0, roughness: 0.4, metalness: 0.35 });
    // 地板 / 天花板 / 灯带
    var floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 3.9), floorMat); floor.position.set(0, -0.1, 0); floor.receiveShadow = true; g.add(floor);
    var ceil = new THREE.Mesh(new THREE.BoxGeometry(16, 0.16, 3.9), wallMat); ceil.position.set(0, 2.64, 0); g.add(ceil);
    [-1.25, 1.25].forEach(function (lz) { var lt = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.06, 0.2), new THREE.MeshBasicMaterial({ color: 0xfff4dc })); lt.position.set(0, 2.54, lz); g.add(lt); });
    // 窗侧外墙：上下墙板 + 立柱，中间整条窗
    var lower = new THREE.Mesh(new THREE.BoxGeometry(16, 0.95, 0.14), wallMat); lower.position.set(0, 0.47, -1.9); g.add(lower);
    var upper = new THREE.Mesh(new THREE.BoxGeometry(16, 0.46, 0.14), wallMat); upper.position.set(0, 2.42, -1.9); g.add(upper);
    for (var px = -8; px <= 8; px += 2.6) { var pil = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.52, 0.17), wallMat); pil.position.set(px, 2.17, -1.9); g.add(pil); }
    var sill = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.08, 0.26), seatMat2); sill.position.set(0, 0.97, -1.86); g.add(sill);
    // 走廊侧墙（机位背后，防止看到虚空）
    var aisle = new THREE.Mesh(new THREE.BoxGeometry(16, 2.8, 0.14), wallMat); aisle.position.set(0, 1.4, 1.95); g.add(aisle);
    // 两端封头（车厢尽头，别让镜头看穿到天空）
    [-8.0, 8.0].forEach(function (ex) {
      var cap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.8, 3.9), wallMat); cap.position.set(ex, 1.4, 0); g.add(cap);
      var dr = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 1.0), new THREE.MeshStandardMaterial({ color: 0x9fb2c0, roughness: 0.5 })); dr.position.set(ex + (ex > 0 ? -0.1 : 0.1), 0.95, 0); g.add(dr);
    });
    // 行李架
    var rack = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.12, 0.42), steelMat); rack.position.set(0, 2.12, -1.62); g.add(rack);
    // 窗外云海（一张会缓慢飘动的画布）
    var cc = document.createElement('canvas'); cc.width = 512; cc.height = 256; var cx2 = cc.getContext('2d');
    var grd = cx2.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#1f6aa8'); grd.addColorStop(0.55, '#6fb2dc'); grd.addColorStop(1, '#c9e6f6');
    cx2.fillStyle = grd; cx2.fillRect(0, 0, 512, 256);
    for (var cb = 0; cb < 26; cb++) {
      var bx2 = (cb * 97) % 512, by2 = 90 + ((cb * 53) % 130), br2 = 26 + ((cb * 37) % 46);
      var rg2 = cx2.createRadialGradient(bx2, by2, 2, bx2, by2, br2);
      rg2.addColorStop(0, 'rgba(255,255,255,0.96)'); rg2.addColorStop(0.6, 'rgba(255,255,255,0.72)'); rg2.addColorStop(1, 'rgba(255,255,255,0)');
      cx2.fillStyle = rg2; cx2.beginPath(); cx2.arc(bx2, by2, br2, 0, Math.PI * 2); cx2.fill();
    }
    var cloudTex = new THREE.CanvasTexture(cc);
    if ('colorSpace' in cloudTex && THREE.SRGBColorSpace) cloudTex.colorSpace = THREE.SRGBColorSpace;
    cloudTex.wrapS = cloudTex.wrapT = THREE.RepeatWrapping; cloudTex.repeat.set(2, 1);
    var cloud = new THREE.Mesh(new THREE.PlaneGeometry(80, 30), new THREE.MeshBasicMaterial({ map: cloudTex, color: 0x9ec4dc, toneMapped: false }));
    cloud.position.set(0, 5.2, -11.5); g.add(cloud);
    T.carCloud = cloudTex;
    // 三连座（朝 +z，靠背贴着窗）
    var seatsX = [-2.7, -1.3, 0.1];
    seatsX.forEach(function (sx3) {
      var base = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.16, 0.86), seatMat); base.position.set(sx3, 0.42, -1.24); base.castShadow = true; g.add(base);
      var cush = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 0.8), new THREE.MeshStandardMaterial({ color: 0xe6ebf0, roughness: 0.92 })); cush.position.set(sx3, 0.5, -1.24); g.add(cush);
      var back = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.98, 0.16), seatMat); back.position.set(sx3, 0.86, -1.62); back.castShadow = true; g.add(back);
      var head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 0.14), new THREE.MeshStandardMaterial({ color: 0xf3f7fa, roughness: 0.92 })); head.position.set(sx3, 1.24, -1.6); g.add(head);
      var leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.5), steelMat); leg.position.set(sx3, 0.18, -1.24); g.add(leg);
      // 扶手
      [-0.64, 0.64].forEach(function (ox) { var arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.62), seatMat2); arm.position.set(sx3 + ox, 0.62, -1.24); g.add(arm); });
    });
    // 对面一排：只留远端两个座位当纵深，靠近机位的一律不做（会怼镜头）
    // 考据：小方趣生活1 第1章 信风号车厢：靠背上方宣传屏 / 配送机器人与地面轨道 / 叠放薄毯
    // 宣传屏（Canvas「来了就是方岛方！」）
    var adCv = document.createElement('canvas'); adCv.width = 512; adCv.height = 256;
    var adx = adCv.getContext('2d');
    adx.fillStyle = '#0e3a52'; adx.fillRect(0, 0, 512, 256);
    adx.fillStyle = '#9feaff'; adx.font = 'bold 44px "Microsoft YaHei",sans-serif'; adx.textAlign = 'center';
    adx.fillText('来了就是方岛方！', 256, 110);
    adx.fillStyle = '#ffd166'; adx.font = '28px "Microsoft YaHei",sans-serif';
    adx.fillText('信风号 · 欢迎登岛', 256, 178);
    var adTex = new THREE.CanvasTexture(adCv);
    if ('colorSpace' in adTex && THREE.SRGBColorSpace) adTex.colorSpace = THREE.SRGBColorSpace;
    var ad = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: adTex, toneMapped: false }));
    ad.position.set(-1.3, 1.85, -1.78); g.add(ad);
    // 配送机器人（合批）+ 地面细轨道
    var robotB = new XF.world.Builder();
    var rbin = new THREE.BoxGeometry(0.62, 0.7, 0.5); rbin.translate(4.6, 0.55, 1.15); robotB.add(rbin);
    var rdome = new THREE.SphereGeometry(0.22, 10, 8); rdome.translate(4.6, 1.0, 1.15); robotB.add(rdome);
    [-0.2, 0.2].forEach(function (wx) { [-0.18, 0.18].forEach(function (wz) { var rw = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 8); rw.rotateZ(Math.PI / 2); rw.translate(4.6 + wx, 0.12, 1.15 + wz); robotB.add(rw); }); });
    g.add(robotB.mesh(steelMat, true, false));
    var track = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.04, 0.18), steelMat); track.position.set(0, 0.03, 1.15); g.add(track);
    // 叠放薄毯
    var blB = new XF.world.Builder();
    [[2.6, 0.62], [3.8, 0.62]].forEach(function (bl) {
      var b1 = new THREE.BoxGeometry(0.9, 0.12, 0.7); b1.translate(bl[0], bl[1], -1.24); blB.add(b1);
      var b2 = new THREE.BoxGeometry(0.8, 0.1, 0.6); b2.translate(bl[0], bl[1] + 0.12, -1.24); blB.add(b2);
    });
    g.add(blB.mesh(new THREE.MeshStandardMaterial({ color: 0xb9d4e2, roughness: 0.95 }), true, false));
    [[-6.2, 0.3]].forEach(function (p2) {
      var b2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 0.84), seatMat); b2.position.set(p2[0], 0.42, 1.2); g.add(b2);
      var bk2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.96, 0.16), seatMat); bk2.position.set(p2[0], 0.86, 1.58); g.add(bk2);
    });
    // 车厢内部光：顶部面光 + 两盏点光，避免车体孤立在世界外时一片死灰
    var amb = new THREE.HemisphereLight(0xeaf6ff, 0x9aa8b4, 0.55); amb.position.set(0, 2.4, 0); g.add(amb);
    T.carriageAmb = amb; // R90：半球光无距离衰减，原本常亮 0.55 把整片天空王国夜景照成了白天，改为只在贴近车厢时生效
    var p1 = new THREE.PointLight(0xfff2dc, 0.62, 12, 2); p1.position.set(0.2, 2.35, 0); g.add(p1);
    var p2 = new THREE.PointLight(0xd9ecff, 0.38, 10, 2); p2.position.set(-4.6, 2.3, 0.4); g.add(p2);
    var p3 = new THREE.PointLight(0xd9ecff, 0.34, 10, 2); p3.position.set(5.2, 2.3, 0.4); g.add(p3);
    // 小桌板 + 一杯水
    var table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.6), new THREE.MeshStandardMaterial({ color: 0xdde5ec, roughness: 0.5 })); table.position.set(2.4, 0.72, -0.6); g.add(table);
    var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); cup.position.set(2.0, 0.83, -0.6); g.add(cup);
    scene.add(g); T.carriage = g;
  };
  // 每帧更新
  // R33：站内电梯（关门→升降→开门；玩家锁在轿厢里跟着走）
  T.updateElevators = function (dt) {
    var P = XF.player;
    T.elevators.forEach(function (e) {
      if (e.floorCol) { e.floorCol.minY = e.y - 0.14; e.floorCol.maxY = e.y + 0.02; }
      var k, sn, lf, active = e.openSide || 'p';
      function applyDoors(openK) {
        for (var sn2 in e.sides) {
          var act = (sn2 === active);
          e.sides[sn2].forEach(function (d2) {
            d2.m.position.x = d2.bx + (act ? d2.dir * openK * 1.04 : 0);
          });
        }
      }
      if (e.state === 'waiting' || e.state === 'idle') { applyDoors(e.state === 'waiting' ? 1 : 0); return; }
      e.t += dt;
      if (e.state === 'opening') {
        k = Math.min(1, e.t / 0.9); applyDoors(k);
        if (k >= 1) {
          e.state = 'waiting'; e.t = 0;
          if (e.wasRider && P) { P.inputLocked = false; P.y = e.y + 0.02; P.vy = 0; P.onGround = true; e.wasRider = false; e.rider = false; }
          if (XF.audio && XF.audio.ready) XF.audio.sfx('chime');
        }
      } else if (e.state === 'closing') {
        k = Math.min(1, e.t / 0.9); applyDoors(1 - k);
        if (k >= 1) {
          e.from = e.y; e.state = 'moving'; e.t = 0;
          e.moveDur = 0.65 + 0.42 * Math.abs(e.target - e.from);
          if (!e.movingForCall && P) { e.rider = true; if (!e._riderSet) { e.offX = P.x - e.floorCol.x; e.offZ = P.z - e.floorCol.z; e._riderSet = true; } P.inputLocked = true; }
        }
      } else if (e.state === 'moving') {
        k = Math.min(1, e.t / (e.moveDur || 2.4));
        var ee = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        e.y = e.from + (e.target - e.from) * ee;
        e.car.position.y = e.y;
        if (e.floorCol) { e.floorCol.minY = e.y - 0.14; e.floorCol.maxY = e.y + 0.02; }
        // 只带轿厢里的乘客移动；站在门外的玩家不会被拽进井道
        if (e.rider && !e.movingForCall && P) {
          P.x = e.floorCol.x + (e.offX || 0); P.z = e.floorCol.z + (e.offZ || 0);
          P.y = e.y + 0.02; P.vy = 0; P.onGround = true;
        }
        if (k >= 1) {
          e.y = e.target; e.car.position.y = e.y;
          e.state = 'opening'; e.t = 0; e.atFloor = e.floorIndexAt(e.y);
          if (XF.audio && XF.audio.ready) XF.audio.sfx('door');
          // R98：电梯打磨——到站给「叮」+ 楼层提示条（原来只有开门音，乘客不知道到了几层）
          if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('chime'); } catch (eC) { } }
          if (e.rider && XF.ui && XF.ui.hud) {
            var flName = (e.floors && e.floors.length > 1 && Math.abs(e.y - e.floors[0]) < 0.3) ? (e.tower === 'A' ? '地面' : '1F 站厅') : (e.tower === 'A' ? '1F 站厅' : '2F 站台');
            XF.ui.hud.toast('🛗 电梯 ' + e.tower + ' 已到达 <b>' + flName + '</b>', 1600);
          }
          e.movingForCall = false; e._riderSet = false;
        }
      }
    });
  };
  // R33：站台闸门开合 + 报时大屏（只刷新玩家附近车站，省 canvas 开销）
  T._etaT = 0;
  T.updateStations = function (dt) {
    var P = XF.player;
    T.stations.forEach(function (sd) {
      var open = T.trainDockedAt(sd);
      if (open !== sd.psdOpen) {
        sd.psdOpen = open;
        if (sd.psdDoors) { for (var pd = 0; pd < sd.psdDoors.length; pd++) sd.psdDoors[pd].maxY = open ? 11.0 : 13.9; }
        else if (sd.psdCol) sd.psdCol.maxY = open ? 11.0 : 13.9;
        if (open && P && Math.hypot(P.x - sd.px, P.z - sd.pz) < 50 && XF.audio && XF.audio.ready) XF.audio.sfx('door');
      }
      // 付费区出站感应：人已在付费区（z<7.6）走到闸机附近 → 自动开闸放行（出站不拦）
      if (!sd.gateOpen && P && P.y > 5.6 && P.y < 7.6) {
        var dxp = P.x - sd.px, dzp = P.z - sd.pz;
        var lzp = dxp * Math.sin(sd.angle) + dzp * Math.cos(sd.angle);
        var lxp = dxp * Math.cos(sd.angle) - dzp * Math.sin(sd.angle);
        if (lzp > 3.0 && lzp < 7.2 && Math.abs(lxp) < 6.5) T.openGate(sd);
      }
      var target = open ? 1 : 0;
      if (sd.psdK === undefined) sd.psdK = 0;
      if (sd.psdK !== target && sd.psdLeaves) {
        sd.psdK = U.clamp(sd.psdK + (target ? dt * 1.6 : -dt * 1.6), 0, 1);
        for (var li = 0; li < sd.psdLeaves.length; li++) {
          var lf = sd.psdLeaves[li];
          lf.position.z = lf.userData.baseZ + lf.userData.dir * sd.psdK * 1.05;
        }
      }
    });
    // 报时屏：0.8s 一次，只刷最近车站
    T._etaT -= dt;
    if (T._etaT <= 0 && P) {
      T._etaT = 0.8;
      var best = null, bd = 1e9;
      T.stations.forEach(function (sd) {
        var d = Math.hypot(P.x - sd.px, P.z - sd.pz);
        if (d < bd) { bd = d; best = sd; }
      });
      if (best && bd < 110 && best.etaCv) {
        var dockedNow = T.trainDockedAt(best);
        var etaRaw = T.etaAt(best);
        var eta = Math.max(1, Math.ceil(etaRaw));
        var nx2 = T.stations[(best.idx + 1) % T.stations.length];
        var txt = dockedNow ? ('● 列车已进站 · 开往 ' + (nx2 ? nx2.name : '') + ' · 闸门开启')
          : ('下一班 约 ' + eta + ' 秒 · 开往 ' + (nx2 ? nx2.name : ''));
        if (txt !== best.etaTxt) {
          best.etaTxt = txt;
          var cx2 = best.etaCv.getContext('2d');
          cx2.fillStyle = '#0a2e40'; cx2.fillRect(0, 0, 512, 128);
          cx2.fillStyle = '#7ef0ff'; cx2.font = 'bold 40px "Microsoft YaHei",sans-serif';
          cx2.textAlign = 'center'; cx2.textBaseline = 'middle';
          cx2.fillText(txt.slice(0, 15), 256, 44);
          cx2.font = '30px "Microsoft YaHei",sans-serif';
          cx2.fillStyle = '#ffe9a8';
          cx2.fillText(txt.slice(15) || '环岛空铁 · ' + best.name, 256, 96);
          best.etaTex.needsUpdate = true;
        }
      }
    }
  };
  T.update = function (dt) {
    T.updateTrain(dt);
    // R90：车厢那盏 0.55 的半球光只照车厢本身——离得远就关掉，否则它会把云上新城整片夜景提亮成黄昏
    if (T.carriageAmb && T.carriage) {
      try {
        var camP = XF.engine.camera.position;
        var cdx = T.carriage.position.x - camP.x, cdy = T.carriage.position.y - camP.y, cdz = T.carriage.position.z - camP.z;
        var cd = Math.sqrt(cdx * cdx + cdy * cdy + cdz * cdz);
        T.carriageAmb.intensity = 0.55 * Math.max(0, Math.min(1, 1 - (cd - 16) / 24));
      } catch (e) { }
    }
    // R75：空铁呼啸经过（列车靠近玩家时播放一次列车掠过声）
    try {
      T._passCd = (T._passCd || 0) - dt;
      var PP = XF.player;
      if (PP && !PP.riding && XF.audio && XF.audio.ready && T.fleet) {
        for (var pi = 0; pi < T.fleet.length; pi++) {
          var trp = T.fleet[pi], nd = 1e9;
          for (var ci = 0; ci < trp.cars.length; ci++) {
            var cc = trp.cars[ci], dxp = cc.position.x - PP.x, dzp = cc.position.z - PP.z, dp = dxp * dxp + dzp * dzp;
            if (dp < nd) nd = dp;
          }
          nd = Math.sqrt(nd);
          if (nd < 22 && !trp._near && T._passCd <= 0) { try { XF.audio.sfx('trainPass'); } catch (e) { } T._passCd = 16; }
          trp._near = nd < 34;
        }
      }
    } catch (e) { }
    T.updateVac(dt);
    T.updateElevators(dt);
    T.updateStations(dt);
    // 电梯：即使全息柱被收起也要继续跑（开门/升降/关门）
    if (T.skyElevator) T.updateElevator(dt);
    // 云上中转站：大厅中央的全息投影柱缓缓旋转
    if (T.skyHolo && T.skySet && T.skySet.visible) {
      var ht = performance.now() * 0.001, hh = T.skyHolo;
      hh.map.rotation.y = ht * 0.22;
      for (var hi = 0; hi < hh.rings.length; hi++) {
        hh.rings[hi].rotation.z = ht * (0.35 + hi * 0.2) * (hi % 2 ? -1 : 1);
        hh.rings[hi].rotation.x = Math.PI / 2 + (hi - 1) * 0.3 + Math.sin(ht * 0.6 + hi) * 0.12;
      }
      hh.beam.material.opacity = 0.07 + 0.04 * Math.abs(Math.sin(ht * 1.4));
      hh.base.material.color.setRGB(0.45 + 0.2 * Math.abs(Math.sin(ht)), 0.9, 1.0);
      // 全息管内疾驰光点
      if (hh.dots) hh.dots.forEach(function (d) {
        var du = (ht * d.speed + d.phase) % 1;
        d.mesh.position.copy(d.curve.getPointAt(du));
      });
      // 扶梯踏板在动
      if (T.skyEscStep) T.skyEscStep.position.z = ((ht * 0.45) % 0.44);
    }
    // 候车口外真空管道：循环掠过的银蓝流光
    if (T.skyTubeStreaks && T.skySet && T.skySet.visible) {
      var stt = performance.now() * 0.001;
      T.skyTubeStreaks.forEach(function (s) {
        var su = (stt * s.spd + s.off) % 1;
        s.mesh.position.set(-155 + su * 535, 8.85, 40);
      });
    }
    // 方岛之眼：夜间灯光
    if (T.eyeBeacon) {
      var night = XF.sky && XF.sky.state ? XF.sky.state.night : 0;
      var t = performance.now() * 0.002;
      T.eyeBeacon.material.color.setRGB(0.4 + 0.6 * Math.abs(Math.sin(t)), 0.25 + 0.25 * night, 0.25);
      if (T.eyeRingGlow) T.eyeRingGlow.material.color.setRGB(0.45 + 0.4 * night, 0.85, 1.0);
      if (T.eyeRibbonGlow) T.eyeRibbonGlow.color.setRGB(0.72 + 0.28 * night, 0.82 + 0.08 * night, 0.86 - 0.24 * night);
      if (T.eyeVertGlow) T.eyeVertGlow.opacity = 0.3 + 0.42 * night;
    }
    // R77b：方岛之眼按距离手工雾化（不吃 scene.fog → 远处不被糊没，但也不能没有薄雾）
    if (T.eyeMats && T.eyeMats.length && XF.engine && XF.engine.camera && XF.engine.scene.fog) {
      var fc = XF.engine.scene.fog.color, fd = XF.engine.scene.fog.density || 0.0008;
      var cd = XF.engine.camera.position.distanceTo(T.eye.position);
      // 近处（<150m）几乎透明可见；越远越接近雾色；上限 0.72 防止彻底消失成一团雾
      var fmix = Math.min(0.72, 1 - Math.exp(-cd * fd * 1.25));
      for (var ei = 0; ei < T.eyeMats.length; ei++) {
        var em = T.eyeMats[ei]; if (!em) continue;
        var eops = (em.userData._eyeFog && em.userData._eyeFog.baseOpacity !== undefined) ? em.userData._eyeFog.baseOpacity : 1;
        var eb = em.userData && em.userData._eyeFog;
        if (!eb) continue;
        if (eb.baseColor) em.color.setRGB(eb.baseColor.r + (fc.r - eb.baseColor.r) * fmix, eb.baseColor.g + (fc.g - eb.baseColor.g) * fmix, eb.baseColor.b + (fc.b - eb.baseColor.b) * fmix);
        if (eb.baseEmissive && em.emissive) em.emissive.setRGB(eb.baseEmissive.r + (fc.r - eb.baseEmissive.r) * fmix, eb.baseEmissive.g + (fc.g - eb.baseEmissive.g) * fmix, eb.baseEmissive.b + (fc.b - eb.baseEmissive.b) * fmix);
        if (em.transparent) em.opacity = eops * (1 - 0.35 * fmix);
      }
    }
  };})();
