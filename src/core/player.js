/* 小方趣生活 · 玩家控制：第三人称跟随相机 + 胶囊角色物理 + 空间哈希碰撞（盒/圆柱/旋转盒）
 * 支持 WASD 四向、Shift 奔跑、Space 跳跃、鼠标拖拽/指针锁定转视角、滚轮缩放、FOV 随跑动变化、遮挡自动拉近。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};
  var U = XF.util;

  var P = {
    x: -560, y: 0.3, z: 446, vx: 0, vy: 0, vz: 0,
    yaw: Math.PI, pitch: 0.2, camDist: 4.0, camDistTarget: 4.0,
    onGround: true, speed: 0, hidden: false, inputLocked: false, cameraLocked: false,
    radius: 0.33, height: 1.02, gravity: 25, jumpV: 7.6, walk: 5.0, run: 8.6, firstPerson: false,
    jumpBuf: 0, coyote: 0, landDip: 0,
    camPos: new THREE.Vector3(), camLook: new THREE.Vector3(), camSnap: true,
    stepT: 0, shake: 0, fovBase: 68, baseFov: 68,
    grid: null, gridCell: 26, gridKey: function (ix, iz) { return ix + ',' + iz; },
    actor: null, waterT: 0
  };
  XF.player = P;

  // ---------- R31：可行走薄垫层 ----------
  // 草坪 / 铺装 / 木栈道 / 门廊石台这些“视觉薄板”常常只画了网格、没进碰撞体，
  // 结果角色站在上面时脚底还按地形高度算，整个人半截陷进路面（栖霞社区方方陷地即由此而来）。
  // 统一把这些薄板顶面登记成 pad，supportHeight / groundHeight 都认，角色就踩在看得见的地面上。
  XF.world = XF.world || {};
  if (!XF.world.pads) XF.world.pads = [];
  XF.world.addPad = function (x0, x1, z0, z1, y, tag) {
    // 允许抬高的室内/站厅/夹层地坪（如中央车站一层 1.5m、二层 10.4m），但拒绝明显异常高度
    if (!(x1 > x0) || !(z1 > z0) || !(y >= 0.02 && y <= 24)) return;
    XF.world.pads.push({ x0: x0, x1: x1, z0: z0, z1: z1, y: y, tag: tag || '' });
  };
  XF.world.padAt = function (x, z, py, maxY) {
    var pads = XF.world.pads, best = -Infinity;
    var lim = (py === undefined || py === null) ? (maxY || 1e9) : py + (maxY || 0.45);
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i];
      if (p.y > lim || p.y <= best) continue;
      if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) best = p.y;
    }
    return best === -Infinity ? null : best;
  };

  // ---------- 碰撞网格 ----------
  P.buildGrid = function () {
    var cols = XF.world.colliders || [];
    var cell = P.gridCell, grid = new Map();
    function insert(cb, idx) {
      var minX, maxX, minZ, maxZ;
      if (cb.type === 'box') { minX = cb.minX; maxX = cb.maxX; minZ = cb.minZ; maxZ = cb.maxZ; }
      else if (cb.type === 'circle') { minX = cb.x - cb.r; maxX = cb.x + cb.r; minZ = cb.z - cb.r; maxZ = cb.z + cb.r; }
      else if (cb.type === 'obb') { var e = Math.max(cb.w, cb.d) / 2 + 1; minX = cb.x - e; maxX = cb.x + e; minZ = cb.z - e; maxZ = cb.z + e; }
      else return;
      var ix0 = Math.floor(minX / cell), ix1 = Math.floor(maxX / cell), iz0 = Math.floor(minZ / cell), iz1 = Math.floor(maxZ / cell);
      for (var ix = ix0; ix <= ix1; ix++) for (var iz = iz0; iz <= iz1; iz++) {
        var k = P.gridKey(ix, iz), arr = grid.get(k);
        if (!arr) { arr = []; grid.set(k, arr); }
        arr.push(idx);
      }
    }
    for (var i = 0; i < cols.length; i++) insert(cols[i], i);
    P.grid = grid; P.cols = cols;
    P.gridCount = cols.length;
  };
  P.rebuildGrid = function () { P.grid = null; };

  P.nearColliders = function (x, z, r) {
    var cols = XF.world.colliders || [];
    if (!P.grid || P.gridCount !== cols.length) P.buildGrid();
    // R70：零分配——每帧这里会被调用几十次（移动解算/支撑面/镜头扫掠 × 20 步），
    // 原实现每次都 new 数组 + new 对象，GC 压力肉眼可见。改用代际戳标记的复用缓冲。
    var out = P._ncOut || (P._ncOut = []);
    out.length = 0;
    if (!P._ncSeen || P._ncSeen.length < cols.length) P._ncSeen = new Int32Array(Math.max(4096, cols.length));
    P._ncGen = (P._ncGen || 0) + 1;
    var gen = P._ncGen, seen = P._ncSeen, cell = P.gridCell;
    var ix0 = Math.floor((x - r) / cell), ix1 = Math.floor((x + r) / cell), iz0 = Math.floor((z - r) / cell), iz1 = Math.floor((z + r) / cell);
    for (var ix = ix0; ix <= ix1; ix++) for (var iz = iz0; iz <= iz1; iz++) {
      var arr = P.grid.get(P.gridKey(ix, iz));
      if (!arr) continue;
      for (var k = 0; k < arr.length; k++) { var idx = arr[k]; if (seen[idx] !== gen) { seen[idx] = gen; out.push(P.cols[idx]); } }
    }
    return out;
  };

  // 点是否在实心碰撞里（相机遮挡用，可带安全半径 pad）
  P.solidAt = function (x, y, z, pad) {
    pad = pad || 0;
    var list = P.nearColliders(x, z, 0.5 + pad);
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      // 平台/地面类碰撞（顶面等于脚下地面）不挡相机；楼梯/扶梯/夹层同理，否则上楼时镜头会顶死
      if (c.tag === 'platform' || c.tag === 'skyplatform' || c.tag === 'stair' || c.tag === 'esc' || c.tag === 'mezz') continue;
      if (y < c.minY - pad || y > c.maxY + pad) continue;
      if (c.type === 'box') { if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) return true; }
      else if (c.type === 'circle') { var dx = x - c.x, dz = z - c.z, rr = c.r + pad; if (dx * dx + dz * dz < rr * rr) return true; }
      else if (c.type === 'obb') {
        var cs = Math.cos(-c.rot), sn = Math.sin(-c.rot), lx = x - c.x, lz = z - c.z;
        var rx = lx * cs - lz * sn, rz = lx * sn + lz * cs;
        if (Math.abs(rx) < c.w / 2 + pad && Math.abs(rz) < c.d / 2 + pad) return true;
      }
    }
    return false;
  };
  // 从角色头部到相机位置做连续扫掠，返回不被遮挡的最大比例 [0,1]
  P.camSweep = function (tx, ty, tz, ox, oy, oz) {
    var steps = 20, pad = 0.22;
    var best = 1;
    for (var s = 2; s <= steps; s++) {
      var f = s / steps;
      var px = tx + (ox - tx) * f, py = ty + (oy - ty) * f, pz = tz + (oz - tz) * f;
      if (P.solidAt(px, py, pz, pad)) { best = Math.max(0.12, (s - 1.6) / steps); break; }
    }
    return best;
  };

  // 地形/城市基础地面高度
  P.baseGround = function (x, z) {
    // R66：驾船/冲浪时脚下就是海面
    if (this.sea && XF.world.seaports) return XF.world.seaports.seaYAt ? XF.world.seaports.seaYAt(x, z) : XF.world.seaports.seaY();
    // 云上中转站：站在 320m 高平台上时，地面就是平台面
    var tr = XF.world && XF.world.transit;
    if (P.y > 150 && tr && tr.SKY) {
      var S = tr.SKY, sx = x - S.x, sz = z - S.z;
      // 站厅（±85 × ±47）+ 站前广场（x -104..108，z -151..-47）整块都是可站立的大平台
      if (sx > -106 && sx < 110 && sz > -152 && sz < 48) return S.y;
      if (Math.abs(sx) < 400 && Math.abs(sz) < 400) return -50; // 平台外就是云海：掉下去
    }
    // 天空王国新城：另一块 320m 高的浮空岛
    var SKY2 = XF.world && XF.world.skycity;
    if (P.y > 200 && SKY2 && SKY2.floorAt) return SKY2.floorAt(x, z);
    // 康岛度假群岛（R24）：独立海域，自带地形/平台
    // R66：泳池/泳馆等挖坑水面——坑底高度优先于地形与楼板，进池才踩得到池底
    var wf0 = XF.world.water && XF.world.water.floorAt ? XF.world.water.floorAt(x, z) : null;
    if (wf0 !== null && wf0 !== undefined) return wf0;
    var KD = XF.world && XF.world.kangdao;
    if (KD && KD.floorAt) { var kfy = KD.floorAt(x, z); if (kfy !== null) return kfy; }
    // 1–5 号附属岛：独立椭圆岛台（顶面约 0.66–0.72m），避免按主岛地形/海床算高度
    var SI = XF.world && XF.world.satIslands;
    if (SI && P.y < 40) {
      // R75：跨海大桥与东端下桥坡道（与 city.groundHeight 一致），仅在桥面/坡道高度层优先于椭圆岛面；
      // 站在岛面（y≈0.66）时仍按岛面算，避免桥下岸边被抬到桥面高度。
      if (P.y > 1.5 && x > 2100 && x <= 2220 && Math.abs(z - 250) <= 13.2) return 6.06 - ((x - 2100) / 120) * 5.4;
      if (P.y > 1.5 && x >= 1340 && x <= 2100 && Math.abs(z - 250) <= 13.2) return 6.06;
      for (var si = 0; si < SI.length; si++) {
        var isl = SI[si], ex = (x - isl.x) / (isl.rx * 0.94), ez = (z - isl.z) / (isl.rz * 0.92);
        if (ex * ex + ez * ez < 1) return 0.66;
      }
    }
    if (P.y > 4000) return P.y - 1; // 室内/特殊高处兜底
    if (XF.world.city && XF.world.city.groundHeight) {
      var hh = XF.world.city.groundHeight(x, z);
      return hh;
    }
    if (XF.world.terrain && XF.world.terrain.heightAt) return XF.world.terrain.heightAt(x, z);
    return 0;
  };

  P.init = function (scene) {
    P.scene = scene;
    // 玩家角色：小方（亮青蓝方块，无配饰）
    var actor = new XF.actors.FangActor({ name: '小方', color: 0x18c4e8, scale: 1.0 });
    actor.group.visible = false; // 自己的模型不挡镜头（可选：仅影子）；第三人称下也可显示——见 update 中根据相机距离切换
    scene.add(actor.group);
    P.actor = actor;
    // 先构建碰撞网格（若世界已建好）
    P.buildGrid();
    P.camPos.set(P.x, P.y + 2.5, P.z + 5);
  };

  P.teleport = function (x, y, z, ry, snap) {
    P.riding = null;   // R31：任何传送都会离开真实交通工具车厢
    P.x = x; P.y = y === undefined ? 0.3 : y; P.z = z; P.vx = P.vy = P.vz = 0; P.onGround = false;
    if (ry !== undefined && ry !== null) {
      P.yaw = ry;
      // 角色正面朝向前方（+z 局部面 → 世界前向），静止时镜头看到的是后脑勺而不是正脸
      if (P.actor) P.actor.group.rotation.y = ry + Math.PI;
    }
    if (snap) { P.camSnap = true; }
    P.camSnap = true;
  };

  // 水平碰撞解算：把玩家（半径 r）从重叠碰撞体中推出
  P.resolveXZ = function (px, pz, py) {
    var r = P.radius, stepH = 0.42;
    var list = P.nearColliders(px, pz, r + 0.2);
    var hitWall = false;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.maxY <= py + stepH) continue;         // 可以踩上去的矮物
      if (c.minY >= py + P.height) continue;       // 头顶上方
      if (c.type === 'box') {
        if (px < c.minX - r || px > c.maxX + r || pz < c.minZ - r || pz > c.maxZ + r) continue;
        var cx = U.clamp(px, c.minX, c.maxX), cz = U.clamp(pz, c.minZ, c.maxZ);
        var dx = px - cx, dz = pz - cz, d2 = dx * dx + dz * dz;
        if (d2 < r * r - 1e-6) {
          if (d2 > 1e-8) { var d = Math.sqrt(d2); px = cx + dx / d * r; pz = cz + dz / d * r; }
          else {
            // 圆心在盒内：沿最近边推出
            var l = px - c.minX, rr = c.maxX - px, t = pz - c.minZ, b = c.maxZ - pz;
            var m = Math.min(l, rr, t, b);
            if (m === l) px = c.minX - r; else if (m === rr) px = c.maxX + r; else if (m === t) pz = c.minZ - r; else pz = c.maxZ + r;
          }
          hitWall = true;
        }
      } else if (c.type === 'circle') {
        var ddx = px - c.x, ddz = pz - c.z, dd = Math.sqrt(ddx * ddx + ddz * ddz), rr2 = c.r + r;
        if (dd < rr2 && dd > 1e-5) { px = c.x + ddx / dd * rr2; pz = c.z + ddz / dd * rr2; hitWall = true; }
      } else if (c.type === 'obb') {
        var cs = Math.cos(-c.rot), sn = Math.sin(-c.rot), lx = px - c.x, lz = pz - c.z;
        var ox = lx * cs - lz * sn, oz = lx * sn + lz * cs;
        var hw = c.w / 2, hd = c.d / 2;
        if (Math.abs(ox) > hw + r || Math.abs(oz) > hd + r) continue;
        var qx = U.clamp(ox, -hw, hw), qz = U.clamp(oz, -hd, hd);
        var ex = ox - qx, ez = oz - qz, e2 = ex * ex + ez * ez;
        if (e2 < r * r - 1e-6) {
          if (e2 > 1e-8) { var ed = Math.sqrt(e2); ox = qx + ex / ed * r; oz = qz + ez / ed * r; }
          else { var ml = hw - Math.abs(ox), md = hd - Math.abs(oz); if (ml < md) ox = (ox > 0 ? hw + r : -hw - r); else oz = (oz > 0 ? hd + r : -hd - r); }
          // 转回世界
          var cs2 = Math.cos(c.rot), sn2 = Math.sin(c.rot);
          px = c.x + ox * cs2 - oz * sn2; pz = c.z + ox * sn2 + oz * cs2;
          hitWall = true;
        }
      }
    }
    // 与 NPC 的软碰撞：不许直接穿进别人的身体里（同层才判）
    var npcs = XF.actors && XF.actors.npc && XF.actors.npc.all;
    if (npcs) {
      for (var n = 0; n < npcs.length; n++) {
        var nr = npcs[n];
        if (!nr || nr.hidden || !nr.group || !nr.group.visible) continue;
        if (Math.abs((nr.y || 0) - py) > 1.7) continue;
        var ndx = px - nr.x, ndz = pz - nr.z, nd2 = ndx * ndx + ndz * ndz, rr3 = P.radius + 0.32;
        if (nd2 < rr3 * rr3 && nd2 > 1e-6) {
          var nd = Math.sqrt(nd2);
          px = nr.x + ndx / nd * rr3; pz = nr.z + ndz / nd * rr3;
        }
      }
    }
    return { x: px, z: pz, hit: hitWall };
  };

  // 脚下支撑高度（地形 + 站在其上的碰撞体顶面）
  P.supportHeight = function (px, pz, py) {
    var stepH = 0.45;
    var best = P.baseGround(px, pz);
    // R31：视觉薄板（草坪/铺装/门廊/栈道）顶面——踩在看得见的地面上，别陷进路面
    if (XF.world.padAt) {
      var pad = XF.world.padAt(px, pz, py, stepH + 0.06);
      if (pad !== null && pad > best) best = pad;
    }
    // 电梯轿厢：站在轿厢范围内时，脚下的支撑面就是轿厢地板（轿厢升到二层也踩得住）
    var tr = XF.world && XF.world.transit;
    if (tr && tr.skyElevator && tr.SKY && py > 150) {
      var e = tr.skyElevator, sk = tr.SKY;
      if (Math.abs(px - (sk.x + e.x)) < 2.75 && Math.abs(pz - (sk.z + e.z)) < 2.75) {
        var ey = sk.y + e.y + 0.18;
        if (ey <= py + stepH + 0.06 && ey > best) best = ey;
      }
    }
    var list = P.nearColliders(px, pz, P.radius + 0.05);
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.maxY > py + stepH + 0.06) continue;     // 高过脚太多，不是可站的面
      if (c.maxY <= best) continue;
      if (c.type === 'box') {
        if (px > c.minX - P.radius * 0.6 && px < c.maxX + P.radius * 0.6 && pz > c.minZ - P.radius * 0.6 && pz < c.maxZ + P.radius * 0.6) best = c.maxY;
      } else if (c.type === 'circle') {
        var dx = px - c.x, dz = pz - c.z; if (dx * dx + dz * dz < (c.r + P.radius * 0.4) * (c.r + P.radius * 0.4)) best = Math.max(best, c.maxY);
      } else if (c.type === 'obb') {
        var cs = Math.cos(-c.rot), sn = Math.sin(-c.rot), lx = px - c.x, lz = pz - c.z;
        var ox = lx * cs - lz * sn, oz = lx * sn + lz * cs;
        if (Math.abs(ox) < c.w / 2 + P.radius * 0.4 && Math.abs(oz) < c.d / 2 + P.radius * 0.4) best = c.maxY;
      }
    }
    // R66：泳池坑底——必须盖过楼板/地形的支撑面，否则池里会站在水面高度
    var wf1 = XF.world.water && XF.world.water.floorAt ? XF.world.water.floorAt(px, pz) : null;
    if (wf1 !== null && wf1 !== undefined) return wf1;
    return best;
  };

  P.update = function (dt) {
    if (dt > 0.1) dt = 0.1;
    var I = XF.input;
    // R31：正在乘坐真实交通工具（缆车等）——人在车厢里自己走动/坐着，交给交通系统接管位移
    // R64：乘车时也要能自由转视角（出租车/空铁坐着看窗外 180° 环视），此前这里直接 return 导致视角锁死
    if (P.riding && XF.transport && XF.transport.rideUpdate) {
      if (I && !P.inputLocked && !P.cameraLocked) {
        var rsens = (XF.engine && XF.engine.settings && XF.engine.settings.sens) || 1.0;
        P.yaw -= I.mouse.dx * 0.0025 * rsens;
        P.pitch += I.mouse.dy * 0.0021 * rsens;
        P.pitch = U.clamp(P.pitch, -0.5, 1.0);
        if (I.usingGamepad) {
          P.yaw -= I.axis('rx') * dt * 2.6 * rsens; P.pitch += I.axis('ry') * dt * 1.8 * rsens;
          P.pitch = U.clamp(P.pitch, -0.5, 1.0);
        }
      }
      XF.transport.rideUpdate(dt); return;
    }
    // R67：脚本化动作（如出租车上车：走向副驾→开门→坐入）完整接管位移与行走动画，
    // 相机仍由常规第三人称跟随，避免「按 E 瞬间闪现进车里」
    if (P.animOverride) { P.animOverride(dt); return; }
    if (P.inputLocked || P.hidden) {
      // 对话/过场/坐车：仅更新动画与相机（相机由外部控制时可跳过）
      P.vx = P.vz = 0;
      if (P.actor) { P.actor.update(dt, { speed: 0 }); }
      if (!P.cameraLocked) P.updateCamera(dt, 0);
      return;
    }
    // 视角（鼠标 / 手柄右摇杆）
    if (I) {
      var sens = (XF.engine && XF.engine.settings && XF.engine.settings.sens) || 1.0;
      P.yaw -= I.mouse.dx * 0.0025 * sens;
      P.pitch += I.mouse.dy * 0.0021 * sens;
      P.pitch = U.clamp(P.pitch, -0.32, 1.12);
      if (I.mouse.wheel) { P.camDistTarget = U.clamp(P.camDistTarget + I.mouse.wheel * 0.004, 2.2, 8.0); }
      if (I.usingGamepad) {
        P.yaw -= I.axis('rx') * dt * 2.6 * sens; P.pitch += I.axis('ry') * dt * 1.8 * sens;
        P.pitch = U.clamp(P.pitch, -0.32, 1.12);
      }
    }
    // R83c：旧存档可能存了 <2.05 的缩放距离（该区间角色会被隐藏），启动后自动抬回
    if (P.camDistTarget < 2.2) P.camDistTarget = 2.2;
    P.camDist = U.damp(P.camDist, P.camDistTarget, 10, dt);

    // 移动输入：相对相机朝向
    var ix = 0, iz = 0;
    if (I) {
      if (I.isDown('forward')) iz -= 1;
      if (I.isDown('back')) iz += 1;
      if (I.isDown('left')) ix -= 1;
      if (I.isDown('right')) ix += 1;
      if (I.usingGamepad) { ix += I.axis('lx'); iz += I.axis('ly'); }
    }
    var len = Math.sqrt(ix * ix + iz * iz);
    if (len > 1) { ix /= len; iz /= len; }
    var moving = len > 0.05;
    var running = I && I.isDown('run') && moving;
    // R66：水面判定。脚底低于水面就自动切换游泳状态（池水/海水同一套逻辑）
    var water = (!P.sea && XF.world.water && XF.world.water.probe) ? XF.world.water.probe(P.x, P.z, P.y) : null;
    var swimming = !!water && (P.swim ? P.y < water.surface + 0.12 : P.y < water.surface - 0.2);
    if (swimming && !P.swim) {
      P.swim = water; P.vy = 0; P.diveT = 0;
      if (XF.audio && XF.audio.ready) XF.audio.sfx('splash');
      if (XF.ui && XF.ui.hud && !P._swimTip) {
        P._swimTip = 1;
        XF.ui.hud.toast('扑通入水～ <b>Shift</b> 加速游，<b>空格</b> 下潜（扶梯边按空格上岸）', true);
      }
    }
    if (!swimming) P.swim = null;
    // R66：结冰的泳池面——摩擦极低，会打滑
    var onIce = !swimming && XF.world.water && XF.world.water.iceAt && XF.world.water.iceAt(P.x, P.z);
    P.onIce = !!onIce;
    if (P.diveT > 0) P.diveT -= dt;
    var maxSp = swimming ? (running ? 3.8 : 2.1) : (running ? P.run : P.walk);
    // R66：共享电驴——约跑步的 3 倍，Shift 全速
    // R77：用户要更快——常规 14.5 m/s（≈52 km/h，原来 39 km/h），Shift 全速 30 m/s（≈108 km/h）；
    //      起步加速度一起提上来，不然体感只是「极速数字变大」而起步还是肉
    if (P.bike && !swimming) maxSp = running ? 30.0 : 14.5;
    // R66：海上载具
    if (P.sea) maxSp = P.sea.max * (running ? 1.35 : 1);
    var fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);   // 相机前向（水平）
    var rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);    // 相机右向
    var wx = fx * (-iz) + rx * ix, wz = fz * (-iz) + rz * ix;
    // R70：载具手感统一重做（电驴 / 海上载具）——原来是「全向匀速滑」，没有惯性没有车头，
    // 转向即瞬移。现在改为航向+油门模型：
    //  · 车头/船头是持续状态量，A/D 打方向，转向速率随速度衰减（高速猛打方向会甩，符合载具直觉）
    //  · W 油门 / S 刹车（刹得比油门狠，停住后缓倒车）/ 松开自然滑行减速
    //  · 电驴独占：按住空格翘头，前轮抬起、转向变钝、油门变肉，松开弹性落地
    var vehKind = null;
    if (P.bike && !swimming && !P.sea) vehKind = 'bike';
    else if (P.sea && !swimming) vehKind = 'sea';
    var onBike = vehKind === 'bike';
    if (onBike) {
      var wWant = !!(I && I.isDown('jump') && P.onGround && P.speed > 2.2);
      P.wheelieK = U.damp(P.wheelieK || 0, wWant ? 1 : 0, wWant ? 3.6 : 5.2, dt);
      P.bikePitch = (P.wheelieK || 0) * 0.52 * Math.min(1, P.speed / 8);
    } else { P.wheelieK = 0; P.bikePitch = 0; }
    // 加速度：地面起步跟手、松开即停；空中保留一点惯性
    var acc = onIce ? (moving ? 2.4 : 0.9) : (swimming ? 6.5 : (P.bike ? (P.onGround ? 13 : 8) : (P.onGround ? (moving ? 30 : 24) : 6.5)));
    if (vehKind) {
      var spd0 = Math.sqrt(P.vx * P.vx + P.vz * P.vz);
      if (!P._vehOn) { P._vehOn = true; P.vehYaw = spd0 > 0.5 ? Math.atan2(P.vx, P.vz) : P.yaw + Math.PI; }
      var isBike = vehKind === 'bike';
      var tgtSp;
      if (iz < -0.05) tgtSp = maxSp;                                   // W：油门
      else if (iz > 0.05) tgtSp = spd0 > (isBike ? 1.6 : 1.0) ? 0 : (isBike ? -3.2 : -2.2); // S：刹车 → 停住后缓倒车
      else tgtSp = 0;                                                  // 松开：滑行
      if (isBike && (P.wheelieK || 0) > 0.4) tgtSp *= 0.8;
      var maxTurn = isBike
        ? (2.25 - 1.5 * Math.min(1, spd0 / maxSp)) * (1 - 0.35 * (P.wheelieK || 0))
        : (1.9 - 1.15 * Math.min(1, spd0 / maxSp));                    // 船更钝、更有滑行惯性
      // R76：A/D 方向修正——朝向角 vehYaw 增大 = 车头往左（+X 是面朝 +Z 时的左手方向），
      // 所以按右(D, ix=+1)必须减小 vehYaw；之前写成 += 导致 A/D 完全反了。
      // 转向输入做一点平滑（不是一按就满舵），压弯更线性、高速不突兀。
      P.steerK = U.damp(P.steerK || 0, ix, 10, dt);
      var steer = P.steerK;
      // R96：电驴转弯两处修正——
      //  ① 低速时不再沿旧速度方向「横着滑」：speed 低时把 vehYaw 贴到速度方向，车头跟车走；
      //  ② 转向角速度封顶，高速猛打方向也不会出现整台车像被甩出去。
      var _spdNow = Math.sqrt(P.vx * P.vx + P.vz * P.vz);
      if (isBike && _spdNow > 1.2) {
        var _vy = Math.atan2(P.vx, P.vz);
        if (Math.abs(_vy - P.vehYaw) > Math.PI) { /* 归一化在下面 */ }
        var _dy = _vy - P.vehYaw;
        while (_dy > Math.PI) _dy -= Math.PI * 2;
        while (_dy < -Math.PI) _dy += Math.PI * 2;
        P.vehYaw += _dy * Math.min(1, dt * 9);
      }
      if (Math.abs(steer) > 0.05) {
        P.vehYaw -= steer * maxTurn * dt;
      } else if (moving) {
        var wantYaw = Math.atan2(wx, wz), dYaw = wantYaw - P.vehYaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        // 低速/起步时车头快速对准期望方向（不然停下转个视角，再踩油门会朝老方向蹿出去）
        var yawRate = spd0 > 2 ? maxTurn : 4.5;
        P.vehYaw += Math.max(-yawRate * dt, Math.min(yawRate * dt, dYaw));
      }
      // R76：电驴松开油门自然滑行（2.6/s，不再像急刹），刹车 20/s 很跟手
      // R77：起步 12→16、中段 9→12，配合更高的两档极速，起步推背感更明显
      var accB = isBike
        ? (tgtSp === 0 ? 2.6 : (tgtSp < 0 ? 22 : (spd0 < tgtSp * 0.45 ? 16 : 12)))
        : (tgtSp === 0 ? 2.2 : (tgtSp < 0 ? 12 : (spd0 < tgtSp * 0.4 ? 5.5 : 4.0)));
      var nSp = U.damp(spd0, Math.abs(tgtSp), accB, dt);
      var sgn = tgtSp < 0 ? -1 : 1;
      P.vx = Math.sin(P.vehYaw) * nSp * sgn;
      P.vz = Math.cos(P.vehYaw) * nSp * sgn;
      // R76：骑行时镜头自动跟车头（玩家没在主动转视角时）——转弯时车始终在画面正中，
      // 车头/车身/骑手共用同一个朝向，不会再有「车转了、人/镜头没跟上」的割裂感。
      if (I && Math.abs(I.mouse.dx) < 1.2 && !(I.usingGamepad && Math.abs(I.axis('rx')) > 0.15)) {
        // R96：电驴转弯时镜头要「贴着车走」——原来 4.8/s 太慢，一打把车头瞬间拧过去、
        // 镜头还在旧方向，画面里就成了「车子横着甩」。车越快跟越紧，并且把残差直接吃掉大半。
        var folR = isBike ? (spd0 > 1.2 ? 11.5 : 5.0) : 1.8;
        P.yaw = lerpAngle(P.yaw, P.vehYaw + Math.PI, 1 - Math.exp(-folR * dt));
        // 转弯瞬间把镜头角度额外贴紧一档（不累积，只是补偿）：
        if (isBike && Math.abs(steer) > 0.15) {
          var _dyc = (P.vehYaw + Math.PI) - P.yaw;
          while (_dyc > Math.PI) _dyc -= Math.PI * 2;
          while (_dyc < -Math.PI) _dyc += Math.PI * 2;
          P.yaw += _dyc * Math.min(0.55, dt * 9);
        }
      }
    } else {
      P._vehOn = false;
      P.steerK = 0;
      P.vx = U.damp(P.vx, wx * maxSp, acc, dt);
      P.vz = U.damp(P.vz, wz * maxSp, acc, dt);
    }
    // 跳跃：0.14s 输入缓冲 + 0.12s 郊狼时间，跳起来不“粘手”
    // R66：游泳时空格 = 下潜；在池边扶梯附近空格 = 爬梯上岸
    if (swimming && I && I.wasPressed('jump')) {
      var lad = water.ladder;
      var nearLad = false;
      if (lad) {
        var ldx = P.x - lad.x, ldz = P.z - lad.z;
        if (ldx * ldx + ldz * ldz < 2.4) nearLad = true;
      }
      if (nearLad) {
        P.x = lad.x + (lad.outX || 0); P.z = lad.z + (lad.outZ || 0.9); P.y = lad.y;
        P.vx = P.vy = P.vz = 0; P.onGround = true; P.swim = null;
        if (XF.audio && XF.audio.ready) XF.audio.sfx('step');
      } else {
        P.diveT = 0.85; P.vy = Math.min(P.vy, -2.4);
      }
    }
    // R70：骑电驴时空格 = 翘头，不再起跳（跳键被载具接管）
    if (I && I.wasPressed('jump') && !P.noJump && !swimming && !P.sea && !P.bike) P.jumpBuf = 0.14;
    if (P.jumpBuf > 0) P.jumpBuf -= dt;
    if (P.coyote > 0) P.coyote -= dt;
    if (P.jumpBuf > 0 && (P.onGround || P.coyote > 0) && !P.noJump && !swimming && !P.sea && !P.bike) {
      P.vy = P.jumpV; P.onGround = false; P.jumpBuf = 0; P.coyote = 0;
      if (XF.audio && XF.audio.ready) XF.audio.sfx('jump');
      if (P.actor) P.actor.squash = 1;
    }
    // 松开跳跃键时截断上升，短按小跳 / 长按大跳
    if (!swimming && P.vy > 0 && I && !I.isDown('jump')) P.vy -= P.gravity * 1.15 * dt;
    // 重力 / 浮力
    if (P.sea) {
      P.vy = 0;
    } else if (swimming) {
      var floatY = water.surface - 0.66;
      if (P.diveT > 0) P.vy = Math.max(P.vy - 5.2 * dt, -3.4);
      else P.vy += ((floatY - P.y) * 8.5 - P.vy * 3.4) * dt;
      P.vy = U.clamp(P.vy, -4.2, 3.2);
    } else {
      P.vy -= P.gravity * dt;
    }
    // 水平位移 + 碰撞（分轴）
    var nx = P.x + P.vx * dt, nz = P.z + P.vz * dt;
    var res = P.resolveXZ(nx, nz, P.y);
    nx = res.x; nz = res.z;
    // 防止沿墙抖动：如果被挡住，速度衰减
    if (res.hit) {
      // R104：高速撞墙（骑车/冲刺）给一下震感；走路蹭墙不震
      if (XF.input && XF.input.vibrate && P.speed > 6) { XF.input.vibrate(0.35, 0.2, 0.12); }
      P.vx *= 0.6; P.vz *= 0.6;
    }
    // R66：取消“只许涉水到膝盖”的旧限制——走进深水会自动切换游泳（海面可自由下海）
    P.x = nx; P.z = nz;
    // 垂直
    P.y += P.vy * dt;
    if (P.sea && XF.world.seaports) {
      P.y = XF.world.seaports.rideY();
      P.onGround = false; P.coyote = 0;
    } else if (swimming) {
      // 游泳：不做地面贴合，只在池底/海床上限位，浮力会把身体托回水面
      var wfloor = (water.floor === undefined ? -99 : water.floor) + 0.08;
      if (P.y < wfloor) { P.y = wfloor; if (P.vy < 0) P.vy = 0; }
      P.onGround = false; P.coyote = 0;
      // 贴着水面乱扑腾时也给一点点“可站立”的错觉，避免镜头抖动
      if (P.y > water.surface - 0.05) P.y = water.surface - 0.05;
    } else {
      var sup = P.supportHeight(P.x, P.z, P.y);
      if (P.y <= sup + 0.02) {
        if (!P.onGround) {
          // 落地
          if (P.vy < -3 && XF.audio && XF.audio.ready) XF.audio.sfx('land');
          // R104：落地震感（越重越强）
          if (P.vy < -5 && XF.input && XF.input.vibrate) { var _vk = Math.min(1, (-P.vy - 5) / 10); XF.input.vibrate(0.25 + _vk * 0.45, 0.2 + _vk * 0.3, 0.14); }
          if (P.actor) P.actor.squash = Math.min(1, -P.vy / 14);
          P.landDip = Math.min(0.16, Math.max(0.05, -P.vy * 0.012));
        }
        P.y = sup; P.vy = 0; P.onGround = true; P.coyote = 0.12;
      } else {
        if (P.onGround && P.vy <= 0 && P.y - sup < 0.42) { P.y = sup; P.vy = 0; } // 下小台阶贴合
        else P.onGround = false;
      }
    }
    // R98：自动扶梯——站在 'esc' 碰撞上时被自动输送（用户：「自动扶梯压根儿不自动」）。
    // 扶梯碰撞只是逐级台阶，没有输送逻辑；这里按扶梯段自动向上推。
    if (P.onGround && !P.swim && !P.riding) _escalatorPush(dt);

    // 不掉出世界：落水/边界处理（海面以下）
    var seaY = (XF.world.terrain && XF.world.terrain.SEA_Y !== undefined) ? XF.world.terrain.SEA_Y : -1.05;
    var KDf = XF.world && XF.world.kangdao;
    if (KDf && KDf.contains && KDf.contains(P.x, P.z) && !(XF.world.interiors && XF.world.interiors.current)) {
      if (P.y < -1.05 && !P.swim) KDf.fallRescue(P);
    } else if (!P.swim && !(XF.world.interiors && XF.world.interiors.current) && P.y < seaY - 0.4) {
      // C6：掉海里——在落水点附近找最近的安全陆地（高于海面且不在实体里），找不到才退回硬夹坐标
      // R61：室内（尤其方佳地下室 y=-1.7 低于海平面）不触发海面落水救援
      var sx = P.x, sz = P.z, safe = null;
      // 天空王国掉出云层：托回新城广场，别被拽回方岛
      if (sx > 5000) {
        P.x = 6200; P.z = 2420; P.y = 320.3; P.vy = 0; P.vx = P.vz = 0; P.camSnap = true;
        if (XF.ui && XF.ui.hud) XF.ui.hud.toast('从云层边缘掉下去了，被云风托回了新城广场');
      } else {
        for (var rad = 1.5; rad <= 40 && !safe; rad += 1.5) {
          for (var kk = 0; kk < 16; kk++) {
            var a = kk / 16 * Math.PI * 2;
            var nx = sx + Math.cos(a) * rad, nz = sz + Math.sin(a) * rad;
            if (Math.abs(nx) > 1000 || nz < -1010 || nz > 1250) continue;
            var gy = P.baseGround(nx, nz);
            if (gy > seaY + 0.15 && !P.solidAt(nx, gy + 0.9, nz, 0.35)) { safe = { x: nx, z: nz, y: gy }; break; }
          }
        }
        if (safe) { P.x = safe.x; P.z = safe.z; P.y = safe.y + 0.3; }
        else { P.x = U.clamp(P.x, -1000, 1000); P.z = U.clamp(P.z, -560, 1060); P.y = P.baseGround(P.x, P.z) + 0.6; }
        P.vy = 0; P.vx = P.vz = 0;
        if (XF.ui && XF.ui.hud) XF.ui.hud.toast('一脚踩进海里了，被浪推回了岸上');
      }
    }
    // 速度/脚步声
    P.speed = Math.sqrt(P.vx * P.vx + P.vz * P.vz);
    if (P.onGround && P.speed > 1.2) {
      P.stepT -= dt * (running ? 1.7 : 1.15);
      if (P.stepT <= 0) { P.stepT = 0.36; if (XF.audio && XF.audio.ready) XF.audio.sfx('step'); }
    }
    // 角色朝向 & 动画
    if (P.actor) {
      if (P.speed > 0.4) {
        // R70：载具倒车时角色不跟着速度反向——车头/船头朝向才是身体朝向
        var want = vehKind ? P.vehYaw : Math.atan2(P.vx, P.vz);
        // R76：载具上朝向跟得更紧（26/s），车头转多少、小方就立刻转多少
        P.actor.group.rotation.y = lerpAngle(P.actor.group.rotation.y, want, 1 - Math.exp(-(vehKind ? 26 : 14) * dt));
      }
      P.actor.group.position.set(P.x, P.y, P.z);
      P.actor.update(dt, { speed: P.speed, vy: P.vy, onGround: P.onGround, swim: swimming });
    }
    P.updateCamera(dt, P.speed);
  };

  // R98：第一人称状态卡死检测——只有载具/相机模式/空铁会设置 firstPerson。
  // 若这些状态都结束了（无 riding、无相机模式、无过场）而 firstPerson 仍为 true，
  // 连续 1.2s 就强制复位，避免小方永久隐身（卡顿后偶发的状态残留）。
  var _fpStuckT = 0;
  function _playerStuckCheck(P) {
    var camActive = XF.ui && XF.ui.cam && XF.ui.cam.active;
    var transitRiding = XF.world && XF.world.transit && XF.world.transit.riding;
    var cutActive = XF.ui && XF.ui.cutscene && XF.ui.cutscene.active;
    if (P.riding || camActive || transitRiding || cutActive || P.cameraLocked || P.inputLocked) { _fpStuckT = 0; return ''; }
    if (P.firstPerson) {
      _fpStuckT = (_fpStuckT || 0) + 1 / 60;
      if (_fpStuckT > 1.2) { _fpStuckT = 0; return 'fp-stuck'; }
    } else _fpStuckT = 0;
    return '';
  }

  // R98：自动扶梯输送——找到脚下最近的 'esc' 碰撞（逐级踏板），沿扶梯的升坡方向把玩家往前推。
  // 方向由相邻两级踏板的高度差推导（上一级更高 → 朝上一级走），因此上下行/各条扶梯通吃。
  var _escCache = null, _escCacheT = 0;
  function _escalatorPush(dt) {
    var cols = XF.world && XF.world.colliders; if (!cols) return;
    var P2 = XF.player;
    if (!_escCache || performance.now() - _escCacheT > 4000) {
      _escCache = []; _escCacheT = performance.now();
      for (var i = 0; i < cols.length; i++) if (cols[i].tag === 'esc') _escCache.push(cols[i]);
    }
    var best = null, bd = 0.72 * 0.72;
    for (var j = 0; j < _escCache.length; j++) {
      var c = _escCache[j], g = _escCache[j];
      var cx, cz, hw, hd;
      if (c.type === 'box') { cx = (c.minX + c.maxX) / 2; cz = (c.minZ + c.maxZ) / 2; hw = (c.maxX - c.minX) / 2; hd = (c.maxZ - c.minZ) / 2; }
      else if (c.type === 'obb') { cx = c.x; cz = c.z; hw = c.w / 2; hd = c.d / 2; }
      else continue;
      if (Math.abs(P2.x - cx) > hw + 0.25 || Math.abs(P2.z - cz) > hd + 0.25) continue;
      // 脚下高度要匹配这一级踏板顶面（±0.22m）
      if (Math.abs((c.maxY || 0) - P2.y) > 0.35) continue;
      var d2 = (P2.x - cx) * (P2.x - cx) + (P2.z - cz) * (P2.z - cz);
      if (d2 < bd) { bd = d2; best = { c: c, cx: cx, cz: cz }; }
    }
    if (!best) return;
    // 找相邻踏板判方向：在附近找一个更高的踏板 → 朝它走
    var c0 = best.c, dirX = 0, dirZ = 0, found = false;
    for (var k = 0; k < _escCache.length && !found; k++) {
      var c2 = _escCache[k]; if (c2 === c0) continue;
      var g2x, g2z, g2hw, g2hd;
      if (c2.type === 'box') { g2x = (c2.minX + c2.maxX) / 2; g2z = (c2.minZ + c2.maxZ) / 2; g2hw = (c2.maxX - c2.minX) / 2; g2hd = (c2.maxZ - c2.minZ) / 2; }
      else if (c2.type === 'obb') { g2x = c2.x; g2z = c2.z; g2hw = c2.w / 2; g2hd = c2.d / 2; }
      else continue;
      var dx = g2x - best.cx, dz = g2z - best.cz;
      if (Math.abs(dx) > g2hw + hw + 0.4 || Math.abs(dz) > g2hd + hd + 0.4) continue;
      if ((c2.maxY || 0) <= (c0.maxY || 0) + 0.02) continue;   // 只找更高的那一级
      var dl = Math.hypot(dx, dz); if (dl < 0.05 || dl > 1.4) continue;
      dirX = dx / dl; dirZ = dz / dl; found = true;
    }
    if (!found) return;
    // 自动输送（1.15 m/s），玩家自己按反方向能走出去
    var spE = 1.15 * dt;
    P2.x += dirX * spE; P2.z += dirZ * spE;
    P2._escPush = 0.2;
  }

  function lerpAngle(a, b, t) { var d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

  P.updateCamera = function (dt, speed) {
    var E = XF.engine, cam = E.camera;
    // 越肩视角：机位略偏右、看向身体前方，人物不再堵住视野正中
    var shX = Math.cos(P.yaw) * 0.42, shZ = -Math.sin(P.yaw) * 0.42;
    var lx = U.clamp(P.vx * 0.12, -0.55, 0.55), lz = U.clamp(P.vz * 0.12, -0.55, 0.55);
    var tx = P.x + shX + lx, ty = P.y + 0.92, tz = P.z + shZ + lz;
    // 相机朝向（从角色指向相机）——第三人称语义：pitch 增大=相机升高=更俯视（鼠标下移→低头看地面）
    var cp = Math.cos(P.pitch), sp = Math.sin(P.pitch);
    var dx = Math.sin(P.yaw) * cp, dy = sp, dz = Math.cos(P.yaw) * cp;
    // —— 第一人称（V 键切换）：机位贴眼睛、朝前看、隐藏角色本体 ——
    if (P.firstPerson) {
      var ey = P.y + 1.02 + (P.eyeBoost || 0) + (speed > 1.2 ? Math.sin(performance.now() * 0.012) * 0.014 * Math.min(1, speed / 4.5) : 0);
      var kf = (P.camSnap || Math.abs(P.camPos.y - ey) > 3) ? 1 : 1 - Math.exp(-26 * dt);
      P.camPos.x += (P.x - P.camPos.x) * kf; P.camPos.y += (ey - P.camPos.y) * kf; P.camPos.z += (P.z - P.camPos.z) * kf;
      // R92：第一人称的「朝向」与第三人称相反——
      //   · 视线方向取行走前向 (-sin,-cos)：原来直接用 +dx/+dz = 朝后看（网约车/空铁/载具里镜头背对人）；
      //   · 俯仰取 -dy：pitch 增大是俯视（鼠标下移 → 低头），原来 +sp 让鼠标下移反而抬头（用户报「上下反了」）。
      P.camLook.x = P.camPos.x - dx * 10; P.camLook.y = P.camPos.y - dy * 10; P.camLook.z = P.camPos.z - dz * 10;
      cam.position.set(P.camPos.x, P.camPos.y, P.camPos.z);
      cam.lookAt(P.camLook.x, P.camLook.y, P.camLook.z);
      if (P.actor) P.actor.group.visible = false;
      var fpFov = P.fovBase + (speed > 6.0 ? 4.0 : 0);
      if (Math.abs(cam.fov - fpFov) > 0.05) { cam.fov = U.damp(cam.fov, fpFov, 7, dt); cam.updateProjectionMatrix(); }
      P.camSnap = false;
      return;
    }
    var wantDist = P.camDist;
    // 1) 期望机位先按连续扫掠收拢（不穿墙、不穿楼、不穿地）
    var ox = tx + dx * wantDist, oy = ty + dy * wantDist, oz = tz + dz * wantDist;
    var gyDes = P.baseGround(ox, oz) + 0.4;
    if (oy < gyDes) oy = gyDes;
    var frac = P.camSweep(tx, ty, tz, ox, oy, oz);
    if (frac < 1) {
      wantDist = Math.max(0.55, wantDist * frac - 0.32); // 留一点余量，镜头别贴死在墙面上
      ox = tx + dx * wantDist; oy = ty + dy * wantDist; oz = tz + dz * wantDist;
      var gy2 = P.baseGround(ox, oz) + 0.4; if (oy < gy2) oy = gy2;
    }
    // 2) 平滑（被遮挡时立刻贴近，避免镜头慢半拍穿过薄墙）
    var blocked = frac < 0.999;
    var k = (P.camSnap || blocked) ? 1 : 1 - Math.exp(-20 * dt);
    var nx = P.camPos.x + (ox - P.camPos.x) * k, ny = P.camPos.y + (oy - P.camPos.y) * k, nz = P.camPos.z + (oz - P.camPos.z) * k;
    // 3) 平滑后的位置再做一次视线校验，若仍被挡就直接贴到角色前方
    if (P.camSweep(tx, ty, tz, nx, ny, nz) < 1) {
      nx = tx + dx * 0.9; ny = ty + dy * 0.9; nz = tz + dz * 0.9;
      var gy3 = P.baseGround(nx, nz) + 0.4; if (ny < gy3) ny = gy3;
    }
    // 贴墙时把机位抬高一点，抬到墙头上方看过去，而不是糊一整面墙在镜头前
    if (blocked && wantDist < 2.0) ny += 0.75 * (1 - wantDist / 2.0);
    var gy4 = P.baseGround(nx, nz) + 0.35; if (ny < gy4) ny = gy4;
    P.camPos.set(nx, ny, nz);
    var kl = 1 - Math.exp(-14 * dt);
    P.camLook.x += (tx - P.camLook.x) * kl; P.camLook.y += (ty - P.camLook.y) * kl; P.camLook.z += (tz - P.camLook.z) * kl;
    P.camSnap = false;
    // 角色显示：镜头太近或隐藏时不显示，避免挡镜头
    // R98：加状态自愈——载具/空铁/过场若中途被打断（对话、切场景、卡顿），
    // firstPerson / riding / hidden 可能残留，导致小方永久隐身（用户报「卡一阵后小方不见了」）。
    if (P.actor) {
      var _selfHeal = (P.firstPerson || P.riding) ? '' : _playerStuckCheck(P);
      if (_selfHeal) { P.firstPerson = false; P.hidden = false; P.eyeBoost = 0; }
      P.actor.group.visible = !P.hidden && !P.firstPerson && wantDist > 2.05;
    }
    // 抖动
    var shx = 0, shy = 0;
    if (P.shake > 0) { P.shake -= dt; var a = P.shake * 0.25; shx = (Math.random() - 0.5) * a; shy = (Math.random() - 0.5) * a; }
    P.landDip = P.landDip ? P.landDip * Math.exp(-9 * dt) : 0;
    cam.position.set(P.camPos.x + shx, P.camPos.y + shy - P.landDip * 0.5, P.camPos.z);
    // 走路时极轻微的呼吸/步伐起伏，让移动有重量感
    if (speed > 1.2) cam.position.y += Math.sin(performance.now() * 0.012) * 0.012 * Math.min(1, speed / 4.5);
    cam.lookAt(P.camLook.x, P.camLook.y + P.landDip * 0.35, P.camLook.z);
    // FOV
    var targetFov = P.fovBase + (speed > 6.0 ? 6.0 : 0);
    if (Math.abs(cam.fov - targetFov) > 0.05) { cam.fov = U.damp(cam.fov, targetFov, 7, dt); cam.updateProjectionMatrix(); }
  };

  // 相机瞬移（过场用完后调用）
  P.snapCamera = function () { P.camSnap = true; };

  // ---------------- 手上拿东西（买东西后显示在手上，G 递给别人） ----------------
  P.held = null;
  P.clearHeld = function () {
    var h = P.held;
    if (h && h.obj && h.obj.parent) h.obj.parent.remove(h.obj);
    P.held = null;
  };
  P.holdItem = function (id, name) {
    if (!P.actor || !P.actor.group) return;
    P.clearHeld();
    var def = (XF.data.items && XF.data.items[id]) || { kind: '' };
    var col = 0xb7c9d6;
    if (def.kind === '食物') col = 0xe8a45c;
    else if (def.kind === '书') col = 0x7fb2d8;
    else if (def.kind === '关键') col = 0xffd66b;
    else if (def.kind === '杂物') col = 0xd9a7c7;
    var g = new THREE.Group();
    var m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.24), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, metalness: 0.1 }));
    m.castShadow = true; g.add(m);
    var band = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.26), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    band.position.y = 0.08; g.add(band);
    g.position.set(0.32, 0.6, 0.2);
    P.actor.group.add(g);
    P.held = { id: id, name: name, obj: g };
    if (XF.ui && XF.ui.hud) XF.ui.hud.toast('手上拿着 <b>' + name + '</b>　按 <b>G</b> 可以递给旁边的人', true);
  };
  // 把东西递出去（返回物品 id），没拿东西返回 null
  P.takeHeld = function () {
    var h = P.held; if (!h) return null;
    P.clearHeld();
    return h.id;
  };
})();
