/* 小方趣生活 · R75 车厢路人对外放的反应：远离 / 抱怨 / 下车买耳塞耳机 + 车上真实乘客 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var RX = { ready: false, route: null, cabin: null, riders: [], bubbles: [], t: 0, loudT: 0, cd: 0, complaints: 0, left: 0, stats: { complaints: 0, moved: 0, left: 0 } };
  XF.game = XF.game || {};
  XF.game.rideReaction = RX;

  var LINES = [
    '好烦，能不能安静点',
    '能不能安静点，别外放了',
    '声音小一点行不行…',
    '不要听啦，吵死了',
    '谁啊，外放这么大声'
  ];
  var LEAVE_LINES = ['算了，下车买副耳塞…', '我去便利店买耳机，受不了了'];
  var COLORS = [0x18c4e8, 0x2b7fb8, 0x1f5f8f, 0x3cc2ec, 0x24b2e2, 0x14b0e0, 0x40c6ee];
  var _bubbleTex = {};
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function isPublic(kind) { return kind === 'train' || kind === 'bus' || kind === 'vac'; }
  function ph() { return XF.ui && XF.ui.phone; }
  function mediaActive() {
    var P = ph();
    return !!(P && P.media && P.media.playing && P.media.loudspeaker);
  }

  function bubbleTex(text) {
    if (_bubbleTex[text]) return _bubbleTex[text];
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    var c = cv.getContext('2d');
    function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    c.fillStyle = 'rgba(255,255,255,0.96)'; rr(6, 8, 500, 96, 26); c.fill();
    c.strokeStyle = '#1d6f8f'; c.lineWidth = 6; rr(6, 8, 500, 96, 26); c.stroke();
    c.beginPath(); c.moveTo(240, 102); c.lineTo(272, 102); c.lineTo(256, 124); c.closePath(); c.fillStyle = 'rgba(255,255,255,0.96)'; c.fill();
    c.fillStyle = '#123b53'; c.font = 'bold 40px "Noto Sans SC","Microsoft YaHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    var s = text; if (s.length > 11) { c.font = 'bold 32px "Noto Sans SC","Microsoft YaHei",sans-serif'; }
    c.fillText(s, 256, 58);
    var tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; _bubbleTex[text] = tex; return tex;
  }
  function makeBubble(actor, text, dur) {
    var mat = new THREE.SpriteMaterial({ map: bubbleTex(text), transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    var sp = new THREE.Sprite(mat);
    sp.position.set(0, 1.42, 0);
    sp.scale.set(1.55, 0.39, 1);
    sp.renderOrder = 30;
    actor.group.add(sp);
    RX.bubbles.push({ sp: sp, actor: actor, t: dur || 3.2 });
    return sp;
  }
  function clearBubbles() {
    for (var i = 0; i < RX.bubbles.length; i++) {
      var b = RX.bubbles[i];
      if (b.sp && b.sp.parent) b.sp.parent.remove(b.sp);
      if (b.sp && b.sp.material) { try { b.sp.material.dispose(); } catch (e) { } }
    }
    RX.bubbles.length = 0;
  }

  function makeRider(kind, i, profId) {
    var a;
    try { a = XF.actors.createFromProfile ? XF.actors.createFromProfile(profId) : null; } catch (e) { a = null; }
    if (!a && XF.actors && XF.actors.FangActor) a = new XF.actors.FangActor({ name: '乘客', color: COLORS[i % COLORS.length], scale: 0.95 });
    if (!a || !a.group) return null;
    a.group.traverse(function (o) { o.name = 'npc'; });
    return a;
  }

  function clearRiders() {
    for (var i = 0; i < RX.riders.length; i++) {
      var r = RX.riders[i];
      if (r.actor && r.actor.group && r.actor.group.parent) r.actor.group.parent.remove(r.actor.group);
    }
    RX.riders.length = 0;
    clearBubbles();
    RX.complaints = 0; RX.loudT = 0; RX.cd = 0;
  }

  function spawnRiders(r) {
    clearRiders();
    var cab = r.cabin; if (!cab) return;
    var kind = r.kind;
    var floor = r.floorY !== undefined ? r.floorY : (kind === 'train' ? -1.17 : 0.84);
    var bl = (r.bl || (kind === 'bus' ? 4.3 : (kind === 'vac' ? 2.7 : 3.0))) - 0.35;
    var bw = (r.bw || (kind === 'bus' ? 1.02 : 1.12)) - 0.22;
    var spots;
    if (kind === 'bus') spots = [[-bw, -bl + 0.3], [bw, -bl + 0.3], [-bw, 0.5], [bw, 0.5], [-bw, bl - 1.1], [bw, 1.5]];
    else if (kind === 'vac') spots = [[-bw, -bl + 0.2], [bw, -bl + 0.2], [-bw, 0.4], [bw, bl - 0.6]];
    else spots = [[-bw, -bl + 0.3], [bw, -bl + 0.3], [-bw, 0.3], [bw, 0.3], [-bw, bl - 0.5]];
    var n = kind === 'vac' ? 3 : 4;
    var plx = XF.player.riding ? XF.player.riding.lx : 0, plz = XF.player.riding && XF.player.riding.lz !== undefined ? XF.player.riding.lz : 2;
    for (var i = 0; i < n && i < spots.length; i++) {
      var sp = spots[i];
      if (Math.abs(sp[0] - plx) < 0.55 && Math.abs(sp[1] - plz) < 0.75) continue;
      var prof = XF.data.npc.randomPasser(700 + i * 7 + RX.left);
      var a = makeRider(kind, i, prof.id); if (!a) continue;
      a.group.position.set(sp[0], floor, sp[1]);
      a.group.rotation.y = 0;
      cab.add(a.group);
      if (a.setPose) a.setPose('cool');
      RX.riders.push({
        actor: a, bx: sp[0], bz: sp[1], tx: sp[0], tz: sp[1],
        mood: 'calm', left: false
      });
    }
    RX.route = r; RX.cabin = cab; RX.complaints = 0; RX.loudT = 0; RX.cd = 0.8;
  }

  function moveRider(rd, tx, tz, dt) {
    var g = rd.actor.group;
    var dx = tx - g.position.x, dz = tz - g.position.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d > 0.03) {
      var step = Math.min(d, 1.35 * dt);
      g.position.x += dx / d * step; g.position.z += dz / d * step;
      g.rotation.y = Math.atan2(dx, dz);
      if (rd.actor.update) rd.actor.update(dt, { speed: 1.1, vy: 0, onGround: true });
    } else if (rd.actor.update) rd.actor.update(dt, { speed: 0, vy: 0, onGround: true });
  }

  function complain(ridx) {
    var rd = RX.riders[ridx]; if (!rd || rd.left) return;
    var P = XF.player, pr = P.riding; if (!pr) return;
    var r = RX.route;
    var bl = (r.bl || 3.0) - 0.35, bw = (r.bw || 1.05) - 0.22;
    var g = rd.actor.group;
    // 离玩家远一点（仍在车厢范围内，优先往车厢另一端 / 对面座位）
    var dx = g.position.x - pr.lx, dz = g.position.z - pr.lz;
    if (Math.abs(dx) < 0.15) dx = (rd.bx >= 0 ? 1 : -1);
    var tx = clamp(rd.bx + (dx >= 0 ? 1 : -1) * 0.45, -bw, bw);
    var tz = clamp(rd.bz + (dz >= 0 ? 1 : -1) * 0.75, -bl, bl);
    if (Math.hypot(tx - pr.lx, tz - pr.lz) < 1.15) tz = clamp(rd.bz - (dz >= 0 ? 1 : -1) * 0.95, -bl, bl);
    rd.tx = tx; rd.tz = tz; rd.mood = 'annoyed';
    RX.stats.moved++;
    var line;
    if (RX.complaints >= 2) {
      // 有人准备下车去商店买耳塞 / 耳机
      line = LEAVE_LINES[RX.left % LEAVE_LINES.length];
      rd.left = true;
      var doorZ = (r.doorLz !== undefined ? r.doorLz : (r.bl ? -(r.bl - 0.25) : -2.6));
      rd.tx = 0; rd.tz = clamp(doorZ, -bl, bl);
      RXX_scheduleLeave(rd);
      RX.stats.left++;
    } else {
      line = LINES[(RX.complaints + ridx) % LINES.length];
      if (RX.complaints === 0) line = '好烦，能不能安静点';
    }
    makeBubble(rd.actor, line, 3.2);
    if (rd.actor.say) rd.actor.say();
    if (XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast('路人：<b>' + line + '</b>', true);
    if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('notify'); } catch (e) { } }
    RX.complaints++;
    RX.stats.complaints++;
    RX.cd = 4.8 + Math.random() * 1.2;
  }
  function RXX_scheduleLeave(rd) {
    rd._leaveAt = RX.t + 3.2;
    rd._leftNotified = false;
  }

  function tick(dt) {
    RX.t += dt;
    var P = XF.player, pr = P && P.riding;
    var r = pr && pr.route;
    if (!r || !isPublic(r.kind) || !r.cabin) {
      if (RX.cabin || RX.riders.length) { clearRiders(); RX.route = null; RX.cabin = null; }
      return;
    }
    if (RX.route !== r || RX.cabin !== r.cabin) spawnRiders(r);
    var active = mediaActive();
    // 气泡计时
    for (var b = RX.bubbles.length - 1; b >= 0; b--) {
      var bb = RX.bubbles[b]; bb.t -= dt;
      if (bb.t <= 0) { if (bb.sp && bb.sp.parent) bb.sp.parent.remove(bb.sp); RX.bubbles.splice(b, 1); }
      else if (bb.sp) { var sc = bb.t < 0.25 ? bb.t / 0.25 : 1; bb.sp.scale.set(1.55 * Math.max(0.3, sc), 0.39, 1); }
    }
    // 乘客移动 & 下车计时
    for (var i = 0; i < RX.riders.length; i++) {
      var rd = RX.riders[i];
      if (rd.left && rd._leaveAt && RX.t > rd._leaveAt) {
        if (!rd._leftNotified) {
          rd._leftNotified = true;
          rd.actor.group.visible = false;
          if (XF.ui.hud && XF.ui.hud.toast) XF.ui.hud.toast('一位乘客摇着头下了车：“去便利店买副耳塞…”', true);
          RX.left++;
          if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('chime'); } catch (e) { } }
        }
        continue;
      }
      if (!rd.actor.group.visible) continue;
      if (active) {
        rd._away = rd._away || 0;
        rd._away += dt;
        // 即使不抱怨时，也有轻微侧身 / 远离趋势
        if (rd.mood === 'annoyed') moveRider(rd, rd.tx, rd.tz, dt);
        else if (rd.actor.update) rd.actor.update(dt, { speed: 0, vy: 0, onGround: true });
      } else {
        // 不外放了：慢慢回到原位
        rd.mood = 'calm';
        var g = rd.actor.group;
        if (Math.hypot(rd.bx - g.position.x, rd.bz - g.position.z) > 0.05) moveRider(rd, rd.bx, rd.bz, dt);
        else if (rd.actor.update) rd.actor.update(dt, { speed: 0, vy: 0, onGround: true });
      }
    }
    if (active) {
      RX.loudT += dt; RX.cd -= dt;
      var alive = RX.riders.filter(function (x) { return !x.left; });
      if (RX.cd <= 0 && alive.length && RX.loudT > 0.5) {
        // 选离玩家最近的乘客抱怨
        var best = null, bd = 1e9;
        for (var k = 0; k < RX.riders.length; k++) {
          var q = RX.riders[k]; if (q.left) continue;
          var d2 = Math.hypot(q.actor.group.position.x - pr.lx, q.actor.group.position.z - pr.lz);
          if (d2 < bd) { bd = d2; best = k; }
        }
        if (best !== null) complain(best);
      }
    } else {
      RX.loudT = 0;
      if (RX.cd < 0) RX.cd = 0.5;
    }
  }

  function loop(dt) {
    try { tick(dt || 0.016); } catch (e) { }
  }
  RX._tick = tick;
  RX.clear = clearRiders;
  if (XF.engine && XF.engine.register) XF.engine.register(loop);
})();
