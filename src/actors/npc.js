/* 小方趣生活 · NPC 管理：主要角色在世界里的常驻点位、待机小走动、头顶名牌与对话入口 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.actors = XF.actors || {};
  var N = { list: {}, all: [] };
  XF.actors.npc = N;

  var labelCache = {};
  function labelSprite(text) {
    if (labelCache[text]) return labelCache[text];
    var c = document.createElement('canvas'); c.width = 256; c.height = 64; var x = c.getContext('2d');
    x.font = 'bold 30px "Microsoft YaHei", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(255,255,255,0.88)'; rr(x, 40, 10, 176, 44, 12); x.fill();
    x.fillStyle = '#123447'; x.fillText(text, 128, 33);
    var t = new THREE.CanvasTexture(c); labelCache[text] = t; return t;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  N.labelSprite = labelSprite;

  function groundAt(x, z) {
    try { if (XF.world && XF.world.city && XF.world.city.groundHeight) return XF.world.city.groundHeight(x, z); } catch (e) { }
    return 0;
  }
  N.groundAt = groundAt;
  N.spawn = function (scene, id, x, z, opts) {
    opts = opts || {};
    var actor;
    if (opts.cat) actor = new XF.actors.CatActor(opts);
    else if (opts.actor) actor = opts.actor;
    else actor = XF.actors.createFromProfile(id);
    var grp = actor.group;
    var gy = opts.y !== undefined ? opts.y : groundAt(x, z);
    grp.position.set(x, gy, z);
    grp.rotation.y = opts.ry || 0;
    scene.add(grp);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelSprite(opts.label || actor.name), transparent: true, depthWrite: false }));
    var hgt = actor.root && actor.root.scale ? actor.root.scale.y * 0.96 : 0.96;
    // 猫的体型只有方块人的一半，名牌等比缩小，否则会盖住整张脸
    if (opts.cat) { sp.scale.set(0.96, 0.24, 1); sp.position.y = hgt + 0.22; }
    else { sp.scale.set(1.5, 0.38, 1); sp.position.y = hgt + 0.34; }
    grp.add(sp);
    var rec = {
      id: id, actor: actor, group: grp, sprite: sp,
      x: x, z: z, y: gy, ry: opts.ry || 0, faceT: 0, followY: opts.y === undefined,
      homeX: x, homeZ: z, wanderR: opts.wanderR || 0, wanderT: 2 + Math.random() * 5,
      tx: x, tz: z, speed: 0, moving: false, hidden: !!opts.hidden, interiorOnly: opts.interiorOnly || null, baseY: gy,
      noLabel: !!opts.noLabel
    };
    sp.visible = !opts.noLabel;
    grp.visible = !opts.hidden;
    N.list[id] = rec; N.all.push(rec);
    return rec;
  };
  N.get = function (id) { return N.list[id] || null; };
  N.place = function (id, x, z, ry, y) {
    var r = N.list[id]; if (!r) return;
    r.x = r.homeX = r.tx = x; r.z = r.homeZ = r.tz = z;
    r.followY = (y === undefined); r.manual = false; r.speed = 0; // R10：manual=true 时由外部脚本（如方琪上楼）接管位置/动画
    r.y = r.baseY = (y !== undefined ? y : groundAt(x, z)); r.ry = ry || 0; r.moving = false;
    r.group.position.set(x, r.y, z); r.group.rotation.y = r.ry;
  };
  // R35：带路动画——不瞬移，让 NPC 从当前位置真实走到目标点（复用 update 里的行走/步态）
  // 太远（>80m）或不可见时直接 place：那种距离角色只是个小点，玩家看不见「瞬移」；
  // 但视野里近处的伙伴一定是走过去的，不会一闪就换位置。
  N.walkTo = function (id, x, z, ry, y, speed) {
    var r = N.list[id]; if (!r) return false;
    var P2 = XF.player;
    var far = !P2 || !r.group.visible || Math.hypot(P2.x - r.x, P2.z - r.z) > 80 || Math.hypot(P2.x - x, P2.z - z) > 320;
    if (far || y !== undefined) { N.place(id, x, z, ry, y); return false; }
    r.tx = x; r.tz = z; r.moving = true; r.manual = false;
    r.faceT = 0; r.wanderT = 8;
    r._walkSpeed = speed || 2.1;
    r._walkRy = ry;
    return true;
  };
  N.setVisible = function (id, vis) {
    var r = N.list[id]; if (!r) return;
    r.hidden = !vis; r._qHid = false; r.group.visible = vis;
  };
  N.remove = function (id, scene) {
    var r = N.list[id]; if (!r) return;
    if (scene) scene.remove(r.group);
    N.all = N.all.filter(function (a) { return a !== r; });
    delete N.list[id];
  };
  // 让 NPC 看向某点
  N.face = function (id, x, z) {
    var r = N.list[id]; if (!r) return;
    r.ry = Math.atan2(x - r.x, z - r.z); r.group.rotation.y = r.ry;
    r.faceT = 3.5; // 锁定时长
  };
  N.facePlayer = function (id) {
    var r = N.list[id]; if (!r || !XF.player) return;
    N.face(id, XF.player.x, XF.player.z);
  };

  N.update = function (dt) {
    // R67：设置里「实体渲染」关掉时，NPC 全部隐藏并跳过更新（省掉上千角色骨骼/寻路 CPU）
    if (XF.core && XF.core.entities === false) {
      for (var h = 0; h < N.all.length; h++) if (N.all[h].group) N.all[h].group.visible = false;
      return;
    }
    var p = XF.player, px = p ? p.x : 0, pz = p ? p.z : 0;
    var _frame = (XF.engine && XF.engine._frame) || 0;
    // R82：按画质做 NPC 距离显隐——272 个 NPC 共 6000+ 网格，以前只做 60m 外的动画降频、从不上隐藏，
    // 248 个在 250m 外仍每帧参与视锥/绘制/阴影。画质越低保留半径越小（剧情同行/NPC 都在近处不受影响）
    var _q = (XF.engine && XF.engine.quality) || 'high';
    var nq = _q === 'ultra' ? 220 : (_q === 'high' ? 160 : (_q === 'medium' ? 90 : (_q === 'low' ? 55 : 30)));
    var nq2 = nq * nq;
    for (var i = 0; i < N.all.length; i++) {
      var r = N.all[i];
      if (r.hidden) continue;
      var ddx0 = px - r.x, ddz0 = pz - r.z, dd20 = ddx0 * ddx0 + ddz0 * ddz0;
      if (dd20 > nq2) {
        if (r.group.visible) { r.group.visible = false; r._qHid = true; }
        continue;
      } else if (r._qHid) {
        r._qHid = false; r.group.visible = true;
      }
      // R59：距离动画 LOD——60m 外的 NPC 每 4 帧才整帧更新一次（步进时 dt×4 时间补偿，
      // 移动速度与动画节奏不变，只是远处小人变 7.5Hz 低帧率，肉眼在 60m 外不可辨）。
      // 骨骼动画、贴地 groundAt、solidAt 碰撞全都在这 75% 的帧里跳过，人多时 CPU 明显减负。
      var farN = dd20 > 3600;
      if (farN && ((_frame + i) % 4 !== 0)) continue;
      var udt = farN ? dt * 4 : dt;
      // 小走动
      if (r.manual) {
        // R10：外部驱动器（方琪自主上下楼/坐床）已写好 x/z/y/ry/moving/speed，这里只负责同步组变换与动画
      } else if (r.moving) {
        // R35：剧情带路与闲逛共用推进。以前移动逻辑埋在 wanderR 分支里，
        // 剧情 NPC（wanderR=0）即使 walkTo 设了 moving 也永远不走，看着像瞬移。
        var dx = r.tx - r.x, dz = r.tz - r.z, d = Math.sqrt(dx * dx + dz * dz);
        if (d < 0.15) { r.moving = false; r.speed = 0; if (r._walkRy !== undefined) { r.ry = r._walkRy; r._walkRy = undefined; } }
        else {
          var v = Math.min(r._walkSpeed || 1.5, d * 1.2);
          var mx = r.x + dx / d * v * udt, mz = r.z + dz / d * v * udt;
          // 不走进楼里/树里；剧情带路被挡时停在原地，不再穿墙过去
          if (r.followY && XF.player && XF.player.solidAt && XF.player.solidAt(mx, r.y + 0.8, mz)) {
            if (r._walkRy !== undefined) { r.moving = false; r.speed = 0; r.ry = r._walkRy; r._walkRy = undefined; }
            else { r.tx = r.homeX; r.tz = r.homeZ; r.wanderT = 2 + Math.random() * 3; }
          } else { r.x = mx; r.z = mz; }
          var want = Math.atan2(dx, dz);
          r.ry = lerpAngle(r.ry, want, 1 - Math.exp(-8 * udt));
          r.speed = v;
        }
        if (r.faceT > 0) r.faceT -= udt;
      } else if (r.wanderR > 0 && r.faceT <= 0) {
        r.wanderT -= udt;
        if (r.wanderT <= 0) {
          var a = Math.random() * Math.PI * 2, rad = Math.random() * r.wanderR;
          r.tx = r.homeX + Math.cos(a) * rad; r.tz = r.homeZ + Math.sin(a) * rad;
          r.moving = true; r.wanderT = 4 + Math.random() * 6;
        }
      } else { r.speed = 0; if (r.faceT > 0) r.faceT -= udt; }
      // 贴地：每帧按脚下真实地面（人行道 0.14 / 公园 0.16 / 路面 0）更新高度，绝不悬空或陷地
      // R70：地面采样缓存——挪动超过 1m 才重新 groundHeight（原来每个 NPC 每帧全路网扫描，
      // 2000 个 NPC 的天空王国里这是最大的 CPU 项之一）
      if (!r.manual && r.followY) {
        var gx0 = r._ggx !== undefined ? r.x - r._ggx : 1e9, gz0 = r._ggz !== undefined ? r.z - r._ggz : 1e9;
        if (r._ggy === undefined || gx0 * gx0 + gz0 * gz0 > 1.0) { r._ggx = r.x; r._ggz = r.z; r._ggy = groundAt(r.x, r.z); }
        var gy = r._ggy;
        if (!r.moving) {
          r.baseY = gy;
          r.y += (gy - r.y) * Math.min(1, udt * 10);
        } else {
          r.baseY = gy;
          r.y += (r.baseY - r.y) * Math.min(1, udt * 10);
        }
      }
      // 靠近玩家时看向玩家（在玩家 6m 内且没在走）
      if (!r.manual && !r.moving && p && !p.hidden && !farN) {
        var ddx = px - r.x, ddz = pz - r.z, dd = ddx * ddx + ddz * ddz;
        if (dd < 49 && dd > 0.3 && r.wanderR > 0) {
          r.ry = lerpAngle(r.ry, Math.atan2(ddx, ddz), 1 - Math.exp(-3 * udt));
        }
      }
      r.group.position.set(r.x, r.y, r.z);
      r.group.rotation.y = r.ry;
      r.actor.update(udt, { speed: r.moving ? r.speed : 0, swim: !!r.swim });
      // 名牌：近距离渐显
      var dist2 = (px - r.x) * (px - r.x) + (pz - r.z) * (pz - r.z);
      if (r.sprite) {
        var vis = !r.noLabel && dist2 < 22 * 22;
        r.sprite.visible = vis;
        if (vis) {
          var s = XF.util.clamp(1.25 - Math.sqrt(dist2) * 0.022, 0.55, 1.25);
          r.sprite.scale.set(s * 1.9, s * 0.475, 1);
        }
      }
    }
  };
  function lerpAngle(a, b, t) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }
})();