/* 小方趣生活 · 主线运行器（R11：50章书1主线 + 跑腿/收集/打工/小游戏 + 剧情树回顾） */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var ST = { active: false, freeRoam: false, chapterIdx: 0, objIdx: 0, busy: false, openingActive: false, replay: null };
  XF.ui.story = ST;
  var Story = XF.data.story;

  function G() { return XF.game; }
  function P() { return XF.player; }
  function HUD() { return XF.ui.hud; }
  function D() { return XF.ui.dialogue; }
  function N() { return XF.actors.npc; }
  function sfx(n) { if (XF.audio && XF.audio.ready) try { XF.audio.sfx(n); } catch (e) { } }
  function toast(m, gold) { if (HUD()) HUD().toast(m, gold); }
  function tip(m, t) { if (HUD() && HUD().tip) HUD().tip(m, t || 4500); }
  function chapter() { return Story.chapters[this.chapterIdx]; }
  ST.isDone = function (idx) { var d = (G() && G().state && G().state.storyDone) || []; return d.indexOf(idx + 1) >= 0; };
  ST.doneCount = function () { return ((G() && G().state && G().state.storyDone) || []).length; };
  ST.currentObjective = function () { var ch = this.chapterIdx >= 0 ? Story.chapters[this.chapterIdx] : null; return ch ? ch.objectives[this.objIdx] : null; };
  ST.isReplay = function () { return !!this.replay; };

  // ============ 演出：在场角色（cast）与临时 NPC ============
  // 章节里的说话人不再只是文字：开幕/每个目标都把 cast 摆到现场，说话时带情绪、姿态、小跳与转身
  var CAST_OFF = [[-1.75, 1.35], [1.85, 1.45], [-2.7, 2.5], [2.75, 2.6], [0.1, 2.35], [-2.2, -1.6]];
  ST._tempNpcs = {};
  // 被剧情挪走的常驻 NPC：记下原位，章节结束/退出回顾时放回去（N.place 会覆盖 homeX/homeZ，必须先存）
  ST._origHome = {};
  function ensureNpc(id) {
    var Nn = N(); if (!Nn || !id) return null;
    var rec = Nn.get(id);
    if (rec) return rec;
    var scene = XF.engine && XF.engine.scene; if (!scene || !XF.actors || !XF.actors.createFromProfile) return null;
    try {
      // R95：跳过开场（?skip=1）时 open_* 接站演员尚未生成，按真身档案临时补建，
      // 由 _hideTemp 在章节结束时回收，真家人始终不必离开自己的家。
      var base = id.indexOf('open_') === 0 ? id.slice(5) : id;
      rec = Nn.spawn(scene, id, 0, 0, { ry: 0, y: 0.06, actor: XF.actors.createFromProfile(base), label: npcName(base), noLabel: base !== id });
      rec.hidden = true; rec.group.visible = false;
      ST._tempNpcs[id] = true;
    } catch (e) { rec = null; }
    return rec;
  }
  ST._hideTemp = function () {
    var Nn = N(); if (!Nn) return;
    for (var id in ST._tempNpcs) { if (Nn.get(id)) Nn.setVisible(id, false); }
    var oh = ST._origHome || {};
    for (var k in oh) {
      var h = oh[k], r0 = Nn.get(k);
      if (r0 && h) { try { Nn.place(k, h.x, h.z, h.ry, h.follow ? undefined : h.y); } catch (e) { } }
    }
    ST._origHome = {};
  };
  // R95：第一章接站演出由 boot.js 的一次性 open_* 演员负责；真实家人留在家里过自己的日程，
  // 剧情布场时若指名了这四位，就改派 open_* 演员，避免把真家人从家里拉到车站/跟在玩家身边。
  var OPEN_ALIAS = { mom: 'open_mom', dad: 'open_dad', fangjia: 'open_fangjia', fangqi: 'open_fangqi' };
  function stageId(id, ch0) {
    if (ch0 && OPEN_ALIAS[id]) return OPEN_ALIAS[id];
    return id;
  }
  ST._castFor = function (o) {
    var ch = Story.chapters[this.chapterIdx]; if (!ch) return [];
    var ch0 = this.chapterIdx === 0, base = [];
    // R47：以前每章把 autoCast（全章说过话的人，常含爸妈/姐姐/妹妹/方方）在每一个目标点全部摆到玩家身边，
    // 造成“全家一直跟着小方”的观感。现在：只有显式声明 ch.cast 的章节才常驻驻场；
    // 纯 autoCast 章节只为“当前这句对白里真正开口的人”布场，其余人回自己家/过自己的生活。
    if (ch.cast && ch.cast.length) base = ch.cast.map(function (c) { return typeof c === 'string' ? { id: c } : c; });
    else if (o && o.type === 'dialog') {
      var dk = o.key || o.dialogKey;
      var lines = dk && Story.dialogues ? Story.dialogues[dk] : null;
      var seen = {};
      if (lines) lines.forEach(function (ln) {
        var w = ln && ln.who; if (w && w !== 'xiaofang' && !seen[w]) { seen[w] = 1; base.push({ id: w }); }
      });
    }
    if (o && o.cast && o.cast.length) {
      var out = base.slice(), map = {};
      out.forEach(function (c, i) { map[c.id] = i; });
      o.cast.forEach(function (c) {
        if (typeof c === 'string') c = { id: c };
        if (map[c.id] !== undefined) out[map[c.id]] = c; else { map[c.id] = out.length; out.push(c); }
      });
      base = out;
    }
    return base.map(function (c) {
      if (!c || !c.id) return c;
      var nid = stageId(c.id, ch0);
      if (nid === c.id) return c;
      var copy = {}; for (var k in c) if (Object.prototype.hasOwnProperty.call(c, k)) copy[k] = c[k];
      copy.id = nid; return copy;
    });
  };
  ST._stageFor = function (anchor, skipNpc, o) {
    var list = this._castFor(o); if (!list.length) return;
    var Nn = N(); if (!Nn) return;
    skipNpc = stageId(skipNpc, this.chapterIdx === 0);
    var P0 = P(), I = XF.world && XF.world.interiors;
    var ch = Story.chapters[this.chapterIdx];
    var roomId = (anchor && anchor.room) || (ch && ch.castRoom) || null;
    var def = roomId && I && I.list ? I.list[roomId] : null, org = def && def.origin;
    var autoMode = !(ch && ch.cast && ch.cast.length) && !(o && o.cast && o.cast.length);
    if (autoMode) {
      var keep = {};
      list.forEach(function (c) { if (c && c.id) keep[c.id] = 1; });
      for (var oldId in ST._autoStaged) {
        if (!keep[oldId]) { Nn.setVisible(oldId, false); delete ST._autoStaged[oldId]; }
      }
    }
    var ai = 0;
    for (var i = 0; i < list.length; i++) {
      var c = list[i]; if (!c || !c.id) continue;
      if (skipNpc && c.id === skipNpc) continue;
      if (!ensureNpc(c.id)) continue;
      if (c.hide) { Nn.setVisible(c.id, false); continue; }
      var rec0 = Nn.get(c.id);
      if (rec0 && !ST._tempNpcs[c.id] && ST._origHome && !ST._origHome[c.id]) {
        ST._origHome[c.id] = { x: rec0.homeX, z: rec0.homeZ, ry: rec0.ry, y: rec0.baseY, follow: rec0.followY };
      }
      var x, z, y;
      // 每个 cast 条目可单独指定 room（room:'' 表示相对当前目标锚点而非室内）
      var eorg = org;
      if (c.room !== undefined) { var de = c.room && I && I.list ? I.list[c.room] : null; eorg = de && de.origin ? de.origin : null; }
      if (eorg && c.lx !== undefined) { x = eorg.x + c.lx; z = eorg.z + c.lz; y = c.y !== undefined ? c.y : 0.12; }
      if (x === undefined && anchor && c.lx !== undefined) { x = anchor.x + c.lx; z = anchor.z + c.lz; y = c.y !== undefined ? c.y : (anchor.room ? 0.12 : undefined); }
      if (x === undefined) {
        var off = CAST_OFF[ai % CAST_OFF.length]; ai++;
        var bx = anchor ? anchor.x : (P0 ? P0.x : 0), bz = anchor ? anchor.z : (P0 ? P0.z : 0);
        x = bx + off[0]; z = bz + off[1];
        y = anchor && anchor.room ? 0.12 : undefined;
      }
      var ry = c.ry !== undefined ? c.ry : (P0 ? Math.atan2(P0.x - x, P0.z - z) : 0);
      var wasVis = rec0 && rec0.group.visible;
      Nn.setVisible(c.id, true);
      if (autoMode) { ST._autoStaged = ST._autoStaged || {}; ST._autoStaged[c.id] = 1; }
      // R35：玩家看得到的 NPC 用走位（带步态动画），远处/刚显形的直接到位
      if (!(wasVis && Nn.walkTo && Nn.walkTo(c.id, x, z, ry, y))) Nn.place(c.id, x, z, ry, y);
      var rec = Nn.get(c.id);
      if (rec && rec.actor) { try { if (rec.actor.setPose) rec.actor.setPose('idle'); } catch (e) { } }
    }
  };
  ST._faceCast = function (o) {
    var list = this._castFor(o); if (!list.length) return;
    var Nn = N(); if (!Nn) return;
    for (var i = 0; i < list.length; i++) { var id = list[i].id; if (id && Nn.get(id)) Nn.facePlayer(id); }
  };
  // 静态故事交互点优先于室内自带交互点（避免课桌/讲台自带的“坐下/和老师说话”把主线交互抢走）
  function hookNearest() {
    var G0 = G(); if (!G0 || G0._storyDynHook) return; G0._storyDynHook = true;
    var orig = G0.nearestInteractable;
    G0.nearestInteractable = function () {
      var P0 = P(); if (!P0) return orig.call(this);
      var cur = XF.world && XF.world.interiors && XF.world.interiors.current;
      var curId = cur ? cur.id : null;
      var list = ST._dyn || [], best = null, bd = 1e9;
      for (var i = 0; i < list.length; i++) {
        var it = list[i]; if (!it || it.enabled === false) continue;
        if (it.interior) { if (curId !== it.interior) continue; } else if (curId) continue;
        if (it.yMin && P0.y < it.yMin - 0.4) continue;
        var dx = P0.x - it.x, dz = P0.z - it.z, d = Math.sqrt(dx * dx + dz * dz);
        if (d < (it.r || 2.6) && d < bd) { bd = d; best = it; }
      }
      if (best) return best;
      // B2：进了室内而当前主线不在本室时，在室内出口保留「推门出去 · 继续主线」提示，别让主线提示消失
      var oo = ST.currentObjective();
      if (curId && ST.active && !ST.freeRoam && !ST.busy && oo && (!oo.room || oo.room !== curId)) {
        var Ii = XF.world.interiors, def = Ii && Ii.list ? Ii.list[curId] : null, org = def && def.origin;
        var ex = null;
        for (var j = 0; j < list.length; j++) {
          var s0 = list[j];
          if (s0 && s0.interior === curId && (s0._spotAct === 'exit' || s0.action === 'exit' || /离开|出去/.test(s0.label || ''))) { ex = s0; break; }
        }
        var exx = ex ? ex.x : (org ? org.x + ((def.entry && def.entry.x) || 0) : P0.x);
        var exz = ex ? ex.z : (org ? org.z + ((def.entry && def.entry.z) || 0) : P0.z);
        var exr = ex ? (ex.r || 2.6) + 0.5 : 3.0;
        var dxe = P0.x - exx, dze = P0.z - exz;
        if (dxe * dxe + dze * dze <= exr * exr) {
          return {
            id: 'story_exit_hint', x: exx, z: exz, r: exr, label: '推门出去 · 继续主线',
            action: function () { try { if (Ii && Ii.exit) Ii.exit(); } catch (e) { } toast('继续主线：' + (oo.text || '')); }
          };
        }
      }
      return orig.call(this);
    };
  }

  // ============ 对话/说话 ============
  ST.say = function (key, cb) {
    var lines = Story.dialogues[key] || [{ name: '旁白', text: '……' }];
    var nodes = lines.map(function (d) {
      var n = { name: d.name || '旁白', role: d.role || (d.kind === 'thought' ? '心想' : ''), text: d.text };
      if (d.who && N() && N().get(d.who)) n.spk = d.who;
      if (d.emo) n.emo = d.emo;
      if (d.pose) n.pose = d.pose;
      if (d.hop) n.hop = d.hop;
      if (d.sfx) n.sfx = d.sfx;
      if (d.opts && d.opts.length) n.opts = d.opts;
      if (d.next !== undefined) n.next = d.next;
      if (d.cb) n.cb = d.cb;
      return n;
    });
    this._faceCast();
    D().start(nodes, function () { cb && cb(); }, null);
  };
  ST.playDialog = function (key, cb) {
    if (XF.ui.cutscene && XF.ui.cutscene.active) { setTimeout(function () { ST.playDialog(key, cb); }, 400); return; }
    ST.say(key, cb);
  };

  // ============ 初始化：保留家门与 871 家可进入店铺 ============
  ST.init = function (scene) {
    ST._scene = scene;
    var G0 = G();
    if (G0) {
      // R61：删掉压在正门上的假 home_door 交互（只弹 toast 会抢走最近交互，导致按 E 永远开不了小方家大门）
      G0.registerInteractable({ id: 'home_yard', x: -556, z: 1010, r: 2.8, label: '后院 · 大榕树与泳池', action: function () { toast('后院草坪上，大榕树投下晃动的光斑。'); } });
    }
    // 通用店铺门（R10 能力保留：所有街边店铺可进入）
    var doors = (XF.world.city && XF.world.city.shopDoors) || [];
    var I = XF.world.interiors;
    doors.forEach(function (d, i) {
      // 与地标/家门过近的自动跳过，避免提示互相遮挡
      if (Math.hypot(d.doorX + 560, d.doorZ - 1000) < 18) return;
      G0.registerInteractable({
        id: 'shop_door_' + i, x: d.doorX, z: d.doorZ, r: 2.5, label: '进入 · ' + d.name,
        action: function () { if (I && I.enterGenericShop) I.enterGenericShop({ id: d.id || ('shop_' + i), name: d.name, kind: d.kind || (I.genericKind ? I.genericKind(d.name) : 'retail'), doorX: d.doorX, doorZ: d.doorZ, ry: d.ry || 0 }); }
      });
    });
    // 剧情树 UI
    if (XF.ui.storyTree && XF.ui.storyTree.init) XF.ui.storyTree.init();
    ST._workIt = null; ST._talkIt = null; ST._useIt = null; ST._roamIts = []; ST._dyn = [];
    hookNearest();
    ST.resolveAnchors();
    ST.resolveRooms();
  };

  // 室内锚点（例如五（3）班教室）：按室内真实 origin + 本地坐标解析世界坐标
  ST.resolveRooms = function () {
    var I = XF.world && XF.world.interiors;
    if (!I || !I.list) return;
    function res(o) {
      if (!o || !o.room) return;
      var d = I.list[o.room]; if (!d || !d.origin) return;
      o.x = d.origin.x + (o.lx || 0); o.z = d.origin.z + (o.lz || 0);
      if (o.y === undefined) o.y = 0.14;
    }
    Story.chapters.forEach(function (ch) {
      res(ch.start);
      (ch.objectives || []).forEach(function (o) { res(o); (o.spots || []).forEach(res); });
    });
    if (Story.places) for (var k in Story.places) {
      var l = Story.places[k];
      if (l && l.room) { var d = I.list[l.room]; if (d && d.origin) { l.wx = d.origin.x + (l.lx || 0); l.wz = d.origin.z + (l.lz || 0); } }
    }
  };

  // 站台 / 站厅 / 闸机 / 扶梯口的剧情锚点：等环岛线建好后按真实几何解析
  ST.resolveAnchors = function () {
    var tr = XF.world && XF.world.transit;
    if (!tr || !tr.stations) return;
    function st(id) { for (var i = 0; i < tr.stations.length; i++) if (tr.stations[i].id === id) return tr.stations[i]; return null; }
    // 榕树湾站（story_places.js 独立小站：站房 -760,780 实体 13.6×9.6；站台在 X+8.2=-751.8 高架 y=gy+12.3）
    var bgy = (XF.world && XF.world.terrain && XF.world.terrain.heightAt) ? XF.world.terrain.heightAt(-760, 780) : 0.1;
    function res(o) {
      if (o.banyan) {
        if (o.banyan === 'plat') { o.x = -751; o.z = 785; o.yMin = o.yMin || (bgy + 11.5); o.y = bgy + 12.4; }
        else if (o.banyan === 'gate') { o.x = -760; o.z = 785.8; o.yMin = o.yMin || 0; }
        else { o.x = -760; o.z = 787.2; o.yMin = o.yMin || 0; }
        return;
      }
      if (!o.plat && !o.lobby && !o.gate && !o.stair) return;
      var s = st(o.plat || o.lobby || o.gate || o.stair);
      if (!s) return;
      var sa = Math.sin(s.angle), ca = Math.cos(s.angle);
      if (o.plat) { o.x = s.px; o.z = s.pz; o.yMin = o.yMin || 11.6; o.y = o.y || 12.46; }
      else if (o.lobby) {
        // 站厅锚点 → 1F 非付费区（闸机入口前，z=8.5；付费区封闭后站厅引导以闸机前为主）
        o.x = s.px + 8.5 * sa; o.z = s.pz + 8.5 * ca; o.yMin = o.yMin || 6.2;
      }
      else {
        // 站台本地坐标：+z 沿轨道切线；闸机在 1F 站厅入口 z=7.6（用真实 gateGate 世界坐标），楼梯口在 A 塔地面门
        if (o.gate) { o.x = s.gateGate ? s.gateGate.x : (s.px + 7.6 * sa); o.z = s.gateGate ? s.gateGate.z : (s.pz + 7.6 * ca); o.yMin = o.yMin || 6.2; }
        else if (o.stair) { o.x = s.px + 15.5 * sa; o.z = s.pz + 15.5 * ca; o.yMin = o.yMin || 0; }
        else { o.x = s.px + 17 * sa; o.z = s.pz + 17 * ca; }
      }
    }
    Story.chapters.forEach(function (ch) {
      res(ch.start);
      (ch.objectives || []).forEach(res);
    });
  };

  // R37：可拾取目标（乔迁包裹 / 搬家袋 / 纸箱）必须有真实可见的 3D 模型，不再只是"走近空气就自动获得"
  ST._collectG = null; ST._collectItems = []; ST._collectMats = null;
  function collectMats() {
    if (ST._collectMats) return ST._collectMats;
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var c = cv.getContext('2d');
    // 蓝白编织袋纹（红白蓝蛇皮袋的蓝白版）
    for (var y = 0; y < 128; y += 8) {
      for (var x = 0; x < 128; x += 8) {
        c.fillStyle = ((x / 8 + y / 8) % 2 === 0) ? '#eaf2f8' : '#4a82b8';
        c.fillRect(x, y, 8, 8);
        c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(x, y, 8, 1);
        c.fillStyle = 'rgba(20,45,75,0.12)'; c.fillRect(x, y + 6, 8, 2);
      }
    }
    var bagTex = new THREE.CanvasTexture(cv); bagTex.wrapS = bagTex.wrapT = THREE.RepeatWrapping; bagTex.repeat.set(2, 2);
    var labelCv = document.createElement('canvas'); labelCv.width = 128; labelCv.height = 128;
    var lc = labelCv.getContext('2d'); lc.fillStyle = '#f4e3bf'; lc.fillRect(0, 0, 128, 128);
    lc.strokeStyle = '#b38b55'; lc.lineWidth = 6; lc.strokeRect(6, 6, 116, 116);
    lc.fillStyle = '#8a3a2a'; lc.font = 'bold 38px sans-serif'; lc.textAlign = 'center'; lc.fillText('乔迁', 64, 58);
    lc.fillStyle = '#5a3e28'; lc.font = 'bold 20px sans-serif'; lc.fillText('易碎 · 轻放', 64, 94);
    var labelTex = new THREE.CanvasTexture(labelCv);
    ST._collectMats = {
      bag: new THREE.MeshStandardMaterial({ map: bagTex, color: 0xb9d6f0, roughness: 0.82, metalness: 0.0 }),
      bagTop: new THREE.MeshStandardMaterial({ color: 0x3f74a8, roughness: 0.8 }),
      rope: new THREE.MeshStandardMaterial({ color: 0xd8c39a, roughness: 0.9 }),
      box: new THREE.MeshStandardMaterial({ color: 0xc99a63, roughness: 0.88 }),
      boxDark: new THREE.MeshStandardMaterial({ color: 0xa97a49, roughness: 0.9 }),
      tape: new THREE.MeshStandardMaterial({ color: 0xe9d6a8, roughness: 0.5 }),
      label: new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.85 }),
      ring: new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }),
      gem: new THREE.MeshBasicMaterial({ color: 0xfff0b0 })
    };
    return ST._collectMats;
  }
  function makeCollectProp(item, idx) {
    var M = collectMats(), g = new THREE.Group();
    var nm = String(item || '');
    if (/箱|包裹|快件|盒|纸板/.test(nm) && !/袋|包/.test(nm)) {
      // 搬家纸箱：牛皮纸箱 + 封箱胶带 + 面单
      function bx(w, h, d, mat, x, y, z) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
      bx(0.72, 0.56, 0.62, M.box, 0, 0.28, 0);
      bx(0.14, 0.006, 0.63, M.tape, 0, 0.563, 0);
      bx(0.73, 0.006, 0.14, M.tape, 0, 0.564, 0);
      bx(0.34, 0.26, 0.014, M.label, 0.12, 0.33, 0.318);
    } else {
      // 搬家编织袋 / 手提袋：鼓鼓的蓝白条纹袋身 + 顶部扎口 + 两条提手 + 吊牌
      var body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.64, 0.5), M.bag);
      body.position.y = 0.34; body.castShadow = true; body.receiveShadow = true; g.add(body);
      var top = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.42), M.bagTop);
      top.position.y = 0.7; top.castShadow = true; g.add(top);
      var knot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), M.bagTop); knot.position.y = 0.8; knot.scale.set(1.0, 0.65, 0.9); knot.castShadow = true; g.add(knot);
      [-0.18, 0.18].forEach(function (hx) {
        var h = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.026, 7, 14, Math.PI), M.rope);
        h.position.set(hx, 0.74, 0); h.castShadow = true; g.add(h);
      });
      var tag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.018), M.label); tag.position.set(0.02, 0.36, 0.262); g.add(tag);
    }
    // 高亮底环 + 悬浮菱形指引（远处也能一眼看见目标，不靠空气拾取）
    var ring = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.72, 28), M.ring);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.035; ring.renderOrder = 3; g.add(ring);
    var gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), M.gem);
    gem.position.y = 1.85; g.add(gem);
    g.userData.gem = gem; g.userData.ring = ring; g.userData.phase = idx * 1.9;
    return g;
  }
  function buildCollectVisuals(o) {
    ST._collectItems = [];
    if (!o || !o.points) return;
    var scene = (XF.engine && (XF.engine.activeScene || XF.engine.scene)) || ST._scene;
    if (!scene || !window.THREE) return;
    if (ST._collectG && ST._collectG.parent) ST._collectG.parent.remove(ST._collectG);
    ST._collectG = new THREE.Group(); ST._collectG.name = 'story_collect_items'; scene.add(ST._collectG);
    o.points.forEach(function (pt, i) {
      var p = makeCollectProp(o.item, i);
      var y = (pt.y !== undefined ? pt.y : (pt.yMin || 0)) + 0.1;
      p.position.set(pt.x, y, pt.z);
      p.rotation.y = (i * 1.37 + 0.4);
      ST._collectG.add(p); ST._collectItems.push(p);
    });
    ST._collectScene = scene;
  }

  // 动态工作点（按 E 干活）
  function removeDynamic() {
    var G0 = G();
    if (G0 && G0.interactables) {
      ['_workIt', '_talkIt', '_useIt'].forEach(function (k) {
        if (ST[k]) { var i = G0.interactables.indexOf(ST[k]); if (i >= 0) G0.interactables.splice(i, 1); ST[k] = null; }
      });
      (ST._roamIts || []).forEach(function (it) { var i = G0.interactables.indexOf(it); if (i >= 0) G0.interactables.splice(i, 1); });
    }
    ST._roamIts = []; ST._roam = null; ST._dyn = [];
    if (ST._collectG && ST._collectG.parent) ST._collectG.parent.remove(ST._collectG);
    ST._collectG = null; ST._collectItems = [];
  }
  function dynAdd(it) { (ST._dyn = ST._dyn || []).push(it); return it; }
  function inRoom(o) {
    var cur = XF.world && XF.world.interiors && XF.world.interiors.current;
    var curId = cur ? cur.id : null;
    return o && o.room ? curId === o.room : !curId;
  }
  // 错层提示：目标在楼上时不静默失败
  function floorHint(o) {
    if (o && o.yMin && P() && P().y < o.yMin - 0.4) { toast('目标在楼上：请乘电梯 / 走楼梯上楼'); return true; }
    return false;
  }
  // 执行「查看/使用」目标（按 E 或走到位自动触发共用）
  function fireUse(o) {
    if (!ST.active || ST.busy || ST.freeRoam) return false;
    if (ST.currentObjective() !== o) return false;
    if (D() && D().isOpen()) return false;
    if (!inRoom(o)) return false;
    if (floorHint(o)) return false;
    // 过闸目标：剧情推进到“刷卡进站”这一步时，同步把该站闸机真的打开
    if (o.gate && XF.world && XF.world.transit && XF.world.transit.openGate) {
      var trG = XF.world.transit;
      for (var gi = 0; gi < trG.stations.length; gi++) if (trG.stations[gi].id === o.gate) { trG.openGate(trG.stations[gi]); break; }
    }
    sfx('ui');
    ST._faceCast(o);
    ST.say(o.dlg, function () { if (ST.currentObjective() === o) ST.completeObjective(o); });
    return true;
  }
  // 走近按 E 触发一段（带选项的）对话
  function addUseInteractable(o) {
    var G0 = G(); if (!G0) return;
    if (ST._useIt) { var i = G0.interactables.indexOf(ST._useIt); if (i >= 0) G0.interactables.splice(i, 1); }
    var it = {
      id: 'story_use', x: o.x, z: o.z, r: (o.r || 3.2) + 0.9, label: o.label || '查看', interior: o.room || undefined, yMin: o.yMin,
      action: function () { fireUse(o); }
    };
    ST._useIt = it; G0.registerInteractable(it); dynAdd(it);
  }
  // 干一次活（按 E 加速 / 到位自动累计共用）
  function tickWork(o, it) {
    var cur = ST.currentObjective();
    if (!cur || cur !== o || !ST.active || ST.busy || ST.freeRoam) return false;
    if (!inRoom(o)) return false;
    if (floorHint(o)) return false;
    ST.progress.work = (ST.progress.work || 0) + 1;
    sfx('ui');
    if (ST.progress.work === 1 && o.flavor) toast(o.flavor);
    if (it) it.label = o.label + '（' + Math.min(ST.progress.work, o.count) + '/' + o.count + '）';
    if (HUD()) HUD().setQuest(ST._questData());
    if (ST.progress.work >= o.count) {
      sfx('chime'); toast('完成：<b>' + o.text + '</b>', true);
      ST.completeObjective(o);
      return true;
    }
    return false;
  }
  function addWorkInteractable(o) {
    var G0 = G(); if (!G0) return;
    if (ST._workIt) { var i = G0.interactables.indexOf(ST._workIt); if (i >= 0) G0.interactables.splice(i, 1); }
    var it = {
      id: 'story_work', x: o.x, z: o.z, r: (o.r || 5) + 1.2, label: o.label + '（0/' + o.count + '）', interior: o.room || undefined, yMin: o.yMin,
      action: function () { tickWork(o, it); }
    };
    ST._workIt = it; G0.registerInteractable(it); dynAdd(it);
  }
  function addTalkInteractable(o, name) {
    var G0 = G(); if (!G0) return;
    if (ST._talkIt) { var i = G0.interactables.indexOf(ST._talkIt); if (i >= 0) G0.interactables.splice(i, 1); }
    var it = {
      id: 'story_talk', x: o.x, z: o.z, r: Math.max(3.4, o.r || 4) + 0.9, label: '和 ' + name + ' 交谈', interior: o.room || undefined, yMin: o.yMin,
      action: function () { if (!inRoom(o)) return; if (floorHint(o)) return; ST.talkTo(o.npc); }
    };
    ST._talkIt = it; G0.registerInteractable(it); dynAdd(it);
  }

  // ============ 章内自由探索（roam）：放玩家自由走动，可选互动点 + “回到主线”标记 ============
  ST._enterRoam = function (o) {
    var G0 = G(); if (!G0) return;
    var self = this;
    // armed：玩家先走出过「回到主线」范围才武装自动触发，避免刚进入 roam（人还站在主线点）被 0.4s 直接跳过
    ST._roam = { obj: o, visited: {}, total: (o.spots || []).length, armed: false, dwell: 0 };
    // 回到主线的标记
    var back = dynAdd({
      id: 'story_roam_back', x: o.x, z: o.z, r: (o.r || 4) + 1.0, label: o.backLabel || '继续主线', interior: o.room || undefined, yMin: o.yMin,
      action: function () {
        if (!ST.active || ST.busy || ST.freeRoam || ST.currentObjective() !== o || (D() && D().isOpen())) return;
        if (!inRoom(o)) return;
        if (floorHint(o)) return;
        sfx('ui'); ST._faceCast(o);
        ST.say(o.dlg, function () { if (ST.currentObjective() === o) ST.completeObjective(o); });
      }
    });
    ST._roamIts.push(back);
    (o.spots || []).forEach(function (sp, i) {
      var it = dynAdd({
        id: 'story_roam_s' + i, x: sp.x, z: sp.z, r: sp.r || 2.8, label: sp.label, interior: sp.room || o.room || undefined, yMin: sp.yMin !== undefined ? sp.yMin : o.yMin,
        action: function () {
          if (!ST.active || ST.busy || ST.freeRoam || ST.currentObjective() !== o || (D() && D().isOpen())) return;
          if (!inRoom(sp)) return;
          if (floorHint(sp)) return;
          sfx('ui');
          ST.say(sp.dlg, function () {
            var rm = ST._roam; if (!rm || rm.obj !== o || rm.visited[i]) return;
            rm.visited[i] = true; sfx('chime');
            toast('已探索：<b>' + sp.label + '</b>' + (sp.note ? ' · ' + sp.note : ''), true);
            if (HUD()) HUD().setQuest(ST._questData());
          });
        }
      });
      ST._roamIts.push(it);
    });
  };
  function npcName(id) {
    var np = N() && N().get(id);
    if (np && np.label) return np.label;
    var info = XF.data.npc && XF.data.npc.byId && XF.data.npc.byId(id);
    var map = { mom: '妈妈', dad: '爸爸', fangqi: '方琪', fangjia: '方佳', fangfang: '方方', lingyue: '玲阅', cat_q: '廿七', teacher: '林老师' };
    return (info && info.name) || map[id] || id;
  }

  // ============ 章节开始 / 恢复 ============
  ST.onChapterSetup = function (idx, isReplay) {
    var ch = Story.chapters[idx], C = XF.clock, Nn = N();
    if (C) {
      if (C.forceWeather !== null) C.forceWeather = null;
      if (ch.time) C.minutes = ch.time[0] * 60 + ch.time[1];
      if (C.setWeather) C.setWeather(ch.wx || 'sunny', true);
    }
    if (!Nn) return;
    // R95：第一章接站由 boot.js 的一次性 open_* 演员演出（已就位、对话结束即退场），
    // 这里不再把真家人搬到车站、也不隐藏 open_*；真家人各归各家，由 familyLife 按日程过自己的生活。
    if (idx === 0) {
      put('mom', -551.8, 995.3, 0.06, Math.PI, true);
      put('dad', -562.4, 1001.6, 0.06, 0.6, true);
      put('fangjia', -568.5, 1006.5, 0.06, 1.2, true);
      put('fangqi', -563.2, 1005.4, 4.54, 0.6, true);
      put('fangfang', -492, 982, 0.06, Math.PI, true);
      put('lingyue', -430, 428, 0.06, 2.4, true);
      put('teacher', 620, -600, 0.06, 0.2, true);
      // 第一章：方家还没养猫，方方家也还没有小老虎——两只都必须完全隐藏
      if (Nn.get('cat_q')) Nn.setVisible('cat_q', false);
      if (Nn.get('cat_tiger')) Nn.setVisible('cat_tiger', false);
      return;
    }
    // 家人各归其位
    function put(id, x, z, y, ry, vis) {
      if (!Nn.get(id)) return;
      Nn.place(id, x, z, ry || 0, y); Nn.setVisible(id, vis !== false);
    }
    put('mom', -551.8, 995.3, 0.06, Math.PI, true);
    put('dad', -562.4, 1001.6, 0.06, 0.6, true);
    put('fangjia', -563.2, 1001.2, 0.06, 1.2, true);
    put('fangqi', -563.2, 1005.4, 4.54, 0.6, true);
    put('fangfang', -492, 982, 0.06, Math.PI, true);
    put('lingyue', -430, 428, 0.06, 2.4, true);
    put('teacher', 620, -600, 0.06, 0.2, true);
    // 猫按小说时间线出场：廿七第26章入住方家；小老虎第二部后期才进方方家
    var fl = (G() && G().state && G().state.flags) || {};
    var catQOn = idx >= 25 || !!fl.cat;
    var catTOn = idx >= 60 || !!fl.catTiger;
    if (Nn.get('cat_q')) {
      if (catQOn) { put('cat_q', -548, 1014, 1.16, 2.4, true); if (G()) G().setFlag('cat', true); }
      else Nn.setVisible('cat_q', false);
    }
    if (Nn.get('cat_tiger')) {
      if (catTOn) { put('cat_tiger', -488, 979, 0.14, 2.6, true); if (G()) G().setFlag('catTiger', true); }
      else Nn.setVisible('cat_tiger', false);
    }
  };
  function teleportTo(spot) {
    var P0 = P(); if (!P0 || !spot) return;
    var I = XF.world.interiors;
    // 室内锚点（如五（3）班教室）：进门，并按室内 origin + 本地坐标落位
    if (spot.room) {
      ST.resolveRooms();
      var def = I && I.list ? I.list[spot.room] : null, org = (def && def.origin) || null;
      if (org) {
        if (I.enter && (!I.current || I.current.id !== spot.room)) I.enter(spot.room);
        else if (I.syncVisibility) I.syncVisibility();
        P0.teleport(org.x + (spot.lx || 0), spot.y !== undefined ? spot.y : 0.16, org.z + (spot.lz || 0), spot.ry !== undefined ? spot.ry : 0, true);
        if (P0.snapCamera) P0.snapCamera();
        return;
      }
    }
    if (I && I.current && I.exit) { try { I.exit(true); } catch (e) { } }
    var y;
    if (spot.y !== undefined) y = spot.y;
    else {
      var SKY = XF.world && XF.world.skycity, KD = XF.world && XF.world.kangdao;
      if (SKY && SKY.contains && SKY.contains(spot.x, spot.z)) y = SKY.floorAt(spot.x, spot.z) + 0.12;
      else if (KD && KD.gy && spot.x < -7600) y = KD.gy(spot.x - KD.x, spot.z - KD.z) + 0.14;
      else if (spot.x >= 1340 && spot.x <= 2100 && Math.abs(spot.z - 250) <= 13.2) y = 6.18;
      else if (spot.x >= 1372 && spot.x <= 1472 && spot.z >= 227.4 && spot.z <= 237.2) y = 6.32;
      else y = spot.yMin ? 4.56 : ((XF.world.terrain && XF.world.terrain.heightAt) ? XF.world.terrain.heightAt(spot.x, spot.z) + 0.12 : 0.2);
    }
    if (spot.x < -545 && spot.x > -576 && spot.z > 1003 && spot.z < 1012 && !spot.yMin) y = 0.1;
    P0.teleport(spot.x, y, spot.z, Math.PI, true);
  }
  // R42：剧情里的手机短信 / 家庭群消息同步推送到手机「短信」App 与通知栏
  ST._phoneStory = function (ch, idx) {
    var Ph = XF.ui && XF.ui.phone; if (!Ph || !Ph.pushMessage || !ch) return;
    var all = [];
    (ch.intro || []).forEach(function (l) { if (l && l[1]) all.push(String(l[1])); });
    (ch.objectives || []).forEach(function (o) {
      if (!o) return;
      if (o.lines) o.lines.forEach(function (l) { if (l && l[1]) all.push(String(l[1])); });
      if (o.text) all.push(String(o.text));
      if (o.lines2) o.lines2.forEach(function (l) { if (l && l[1]) all.push(String(l[1])); });
    });
    var joined = all.join('\n');
    if (idx === 0 || joined.indexOf('发信人：方方') >= 0) {
      Ph.pushMessage('fangfang', '到方岛了不告诉我？！一小时后你家门口见，带你去坐环岛线！超——酷！', { title: '方方 · 新短信' });
    }
    if (joined.indexOf('家庭群里果然有妈妈的消息') >= 0) {
      Ph.pushMessage('mom', '临时会议延长，雨太大，我们今晚留宿总部宿舍。你们锁好门窗。晚饭自己解决，冰箱里有食材。', { title: '家庭群 · 妈妈' });
    }
    if (joined.indexOf('给方琪的终端发消息') >= 0) {
      Ph.pushMessage('fangqi', '（你发了一条消息过去：注意安全，早点回家。）', { title: '短信 · 方琪', me: true });
    }
  };
  ST._startInternal = function (idx, isReplay) {
    removeDynamic();
    this._hideTemp();
    this.active = true; this.busy = false; this.freeRoam = false;
    this.chapterIdx = idx; this.objIdx = 0;
    this.progress = { got: 0, taken: [], work: 0 };
    this._dialogPending = null; this._mini = null; this._endT = 0; this._objStamp = (this._objStamp || 0) + 1;
    var ch = Story.chapters[idx], G0 = G();
    ST.resolveRooms();
    try { ST._phoneStory(ch, idx); } catch (e) { }
    this.onChapterSetup(idx, isReplay);
    if (!isReplay && G0) {
      G0.state.chapterIdx = idx; G0.state.objIdx = 0; G0.state.storyBook = 1;
      if (G0.setNav) G0.setNav(null);
    }
    if (ch.start) teleportTo(ch.start);
    if (HUD()) HUD().banner(ch.num + ' · ' + ch.title, ch.sub);
    if (isReplay) {
      // 剧情树打开时锁了玩家输入，回顾开始必须把移动权还给玩家（否则看着像整局卡死）
      var P0 = P(); if (P0) { P0.inputLocked = false; P0.vx = 0; P0.vz = 0; }
      if (XF.ui.storyTree) XF.ui.storyTree.showReplayBar(idx);
    }
    this.beginObjective();
  };
  ST.startChapter = function (idx, isReplay) {
    if (this.replay && !isReplay) return;
    idx = Math.max(0, Math.min(Story.chapters.length - 1, idx || 0));
    this._startInternal(idx, !!isReplay);
  };
  ST.resume = function (idx, objIdx, freeRoam) {
    removeDynamic(); this.replay = null;
    if (freeRoam) { this.freeRoamMode(true); return; }
    idx = Math.max(0, Math.min(Story.chapters.length - 1, idx || 0));
    this.active = true; this.freeRoam = false; this.busy = false; this.chapterIdx = idx;
    var ch = Story.chapters[idx];
    this.objIdx = Math.max(0, Math.min(ch.objectives.length - 1, objIdx || 0));
    this.progress = { got: 0, taken: [], work: 0 };
    this._dialogPending = null; this._mini = null; this._objStamp = (this._objStamp || 0) + 1;
    this.onChapterSetup(idx, false);
    this.beginObjective();
  };
  ST.freeRoamMode = function (silent) {
    removeDynamic();
    this._hideTemp();
    this.active = false; this.freeRoam = true; this.busy = false; this.openingActive = false;
    this._dialogPending = null; this._mini = null;
    if (G()) { G().setFlag('freeRoam', true); G().setNav(null); if (G().state) { G().state.chapterIdx = Math.max(0, Story.chapters.length - 1); G().state.objIdx = 0; } }
    if (HUD()) {
      if (HUD().setNav) HUD().setNav(null);
      HUD().setQuest({ kicker: '主线完结 · 自由探索', title: '方岛的日子还长着呢', desc: '两部 100 章全部完成！可以点「剧情树」回顾任意章节，也可以逛街、坐环岛线、喂廿七。', obj: '', target: null });
    }
    if (!silent) { toast('《小方趣生活》两部 100 章全部完成！自由探索开启', true); G().autoSave(); }
  };

  // ============ 目标 ============
  ST._questData = function () {
    var o = this.currentObjective(); if (!o) return null;
    var ch = Story.chapters[this.chapterIdx];
    var line = '';
    if (o.type === 'collect') line = '已收集 ' + this.progress.got + ' / ' + o.total + ' · ' + (o.item || '物品');
    else if (o.type === 'work') line = (o.label || '动手') + ' ' + Math.min(this.progress.work || 0, o.count) + ' / ' + o.count;
    else if (o.type === 'minigame') line = '小游戏 · 完成即可继续';
    else if (o.type === 'use') line = '';
    else if (o.type === 'roam') {
      var rm = this._roam && this._roam.obj === o ? this._roam : { visited: {}, total: (o.spots || []).length };
      var vis = 0; for (var k in rm.visited) if (rm.visited[k]) vis++;
      line = '自由探索 ' + vis + ' / ' + rm.total + (rm.total ? '（可选）' : '') + ' · 走到「' + (o.backLabel || '继续主线') + '」按 E 回到主线';
    }
    return {
      kicker: (this.replay ? '回顾 · ' : '主线 · ') + ch.kicker + ' · ' + ch.num,
      title: o.text, desc: o.hint || '', obj: line, target: this.targetOf(o)
    };
  };
  ST.targetOf = function (o) {
    if (!o) return null;
    if (o.type === 'goto' || o.type === 'visit' || o.type === 'work' || o.type === 'talk' || o.type === 'minigame' || o.type === 'use' || o.type === 'roam') return (o.x !== undefined) ? { x: o.x, z: o.z } : null;
    if (o.type === 'collect') {
      var P0 = P(), best = null, bd = 1e18;
      for (var i = 0; i < o.points.length; i++) {
        if (this.progress.taken && this.progress.taken[i]) continue;
        var pt = o.points[i], dx = pt.x - (P0 ? P0.x : 0), dz = pt.z - (P0 ? P0.z : 0), d = dx * dx + dz * dz;
        if (d < bd) { bd = d; best = { x: pt.x, z: pt.z }; }
      }
      return best;
    }
    return null;
  };
  // R35：剧情目标与导航共用同一个点——地图光点、屏幕边缘箭头、任务卡都读 XF.game.nav。
  // chapter:true 让地图不要在 6m 内自动清掉导航，目标切换由剧情自己推进。
  ST.syncNav = function () {
    var g = G(); if (!g || !g.setNav) return;
    if (!this.active || this.freeRoam || this.openingActive) { g.setNav(null); return; }
    var o = this.currentObjective(), pt = this.targetOf(o);
    // 室内目标使用本地坐标，世界导航会指错地方；交给室内小地图自己显示
    if (!pt || !isFinite(pt.x) || !isFinite(pt.z) || (o && (o.room || o.plat || o.lobby || o.gate || o.stair))) {
      g.setNav(null); return;
    }
    g.setNav({ x: pt.x, z: pt.z, name: (o && o.locName) || (o && o.text) || '剧情目标', chapter: true });
  };
  // 当前是否有弹窗/界面遮挡（自动触发需等待）
  function uiBlocking() {
    if ((D() && D().isOpen()) || (XF.ui.minigames && XF.ui.minigames.open) || (XF.ui.cutscene && XF.ui.cutscene.active) || (XF.ui.os && XF.ui.os.vis)) return true;
    if (XF.ui.phone && XF.ui.phone.open) return true;
    if (XF.ui.map && XF.ui.map.vis) return true;
    if (XF.ui.settings && XF.ui.settings.vis) return true;
    return false;
  }
  // 收集点可站校验：落在建筑/实体里的点自动挪到最近的可站地面（最远 8m）
  function nudgeCollectPoints(o) {
    var P0 = P();
    if (!P0 || !P0.solidAt || !P0.supportHeight || !o || !o.points) return;
    if (XF.world && XF.world.interiors && XF.world.interiors.current) return;
    for (var i = 0; i < o.points.length; i++) {
      var pt = o.points[i]; if (!pt) continue;
      var basePy = (pt.yMin || 0) + 1.2;
      var freeAt = function (x, z) {
        var gy = P0.supportHeight(x, z, basePy);
        if (gy < -0.2) return null;              // 海里 / 泳池底不算
        if (P0.solidAt(x, gy + 0.9, z, 0.35)) return null;
        return gy;
      };
      if (freeAt(pt.x, pt.z) !== null) continue;
      var found = null;
      for (var rad = 0.6; rad <= 8.01 && !found; rad += 0.6) {
        var steps = Math.max(8, Math.round(rad * 8));
        for (var k = 0; k < steps; k++) {
          var a = (k / steps) * Math.PI * 2;
          var nx = pt.x + Math.cos(a) * rad, nz = pt.z + Math.sin(a) * rad;
          if (freeAt(nx, nz) !== null) { found = { x: nx, z: nz }; break; }
        }
      }
      if (found) { pt.x = found.x; pt.z = found.z; }
    }
  }
  ST.beginObjective = function () {
    removeDynamic();
    var o = this.currentObjective();
    if (!o) { this.endChapter(); return; }
    this.progress = { got: 0, taken: [], work: 0 };
    this._mini = null; this._dialogPending = null;
    this._dwell = 0; this._workT = 0; this._floorT = 0;
    var self = this, stamp = this._objStamp, P0 = P();
    if (HUD()) HUD().setQuest(this._questData());
    this.syncNav();
    // 在场演出：把本章 cast 摆到目标现场（室内章节按 castRoom/本地坐标，室外按目标点周边）
    var curId = (XF.world.interiors && XF.world.interiors.current) ? XF.world.interiors.current.id : null;
    var anchor = o.x !== undefined ? { x: o.x, z: o.z, room: o.room, lx: o.lx, lz: o.lz }
      : { x: P0 ? P0.x : 0, z: P0 ? P0.z : 0, room: curId };
    // R47：不再把 cast 全部瞬移到远距离目标旁的玩家身边（那会让全家像跟班一样贴着玩家）；
    // 角色各自留在自己家/自己的日程里，只有目标点本地真正需要的对白角色才布场。
    this._stageFor(anchor, o.type === 'talk' ? o.npc : null, o);
    if (o.type === 'dialog') {
      this._dialogPending = { obj: o, key: o.key, wait: 0.45, stamp: stamp };
    } else if (o.type === 'talk') {
      var rec = N() && N().get(o.npc);
      if (rec) {
        if (!ST._origHome[o.npc] && !ST._tempNpcs[o.npc]) ST._origHome[o.npc] = { x: rec.homeX, z: rec.homeZ, ry: rec.ry, y: rec.baseY, follow: rec.followY };
        N().setVisible(o.npc, true);
        // T1：直接摆到目标点（不再直线 walkTo 穿墙），y 取真实地面/楼板高度
        var ty;
        if (o.room) ty = 0.12;
        else if (P() && P().supportHeight) ty = P().supportHeight(o.x, o.z, (o.yMin || 0) + 1.2) + 0.06;
        else ty = undefined;
        var ry2 = Math.atan2((P() ? P().x : o.x) - o.x, (P() ? P().z : o.z) - o.z);
        N().place(o.npc, o.x, o.z, ry2, ty);
        if (N().facePlayer) N().facePlayer(o.npc);
      }
      addTalkInteractable(o, npcName(o.npc));
    } else if (o.type === 'work') {
      addWorkInteractable(o);
    } else if (o.type === 'use') {
      addUseInteractable(o);
    } else if (o.type === 'roam') {
      this._enterRoam(o);
    } else if (o.type === 'minigame') {
      this._mini = { obj: o, wait: 1.4, stamp: stamp };
    } else if (o.type === 'collect') {
      if (o.points && o.points.length) nudgeCollectPoints(o);
      this.progress.taken = (o.points || []).map(function () { return false; });
      if (o.points) o.total = o.points.length;
      buildCollectVisuals(o);
    }
  };
  ST.completeObjective = function (obj) {
    if (this.busy || !this.active || this.freeRoam) return;
    var cur = this.currentObjective();
    if (obj !== undefined && cur !== obj) return;
    if (!this.replay && G() && G().state) G().state.objIdx = this.objIdx;
    this.objIdx++;
    var ch = Story.chapters[this.chapterIdx];
    if (this.objIdx >= ch.objectives.length) { this.endChapter(); return; }
    if (!this.replay && G() && G().state) G().state.objIdx = this.objIdx;
    sfx('chime');
    this.beginObjective();
  };
  ST.notifyInteract = function (id) {
    var o = this.currentObjective();
    if (o && o.type === 'interact' && o.id === id) this.completeObjective(o);
  };
  ST.notifyTalk = function (npc) {
    var o = this.currentObjective();
    if (o && o.type === 'talk' && o.npc === npc) this.completeObjective(o);
  };
  ST.talkTo = function (npc) {
    var o = this.currentObjective();
    if (this.active && o && o.type === 'talk' && o.npc === npc) {
      var obj = o, self = this;
      if (N() && N().facePlayer) N().facePlayer(npc);
      sfx('ui');
      this.say(obj.dlg, function () { if (self.currentObjective() === obj) self.completeObjective(obj); });
      return true;
    }
    var lines = { mom: '妈妈笑着问你今天想吃什么。', dad: '爸爸放下手里的报纸：“有事就说。”', fangqi: '方琪正忙着给廿七梳毛。', fangjia: '方佳头也不抬：“嗯。”', fangfang: '方方：“走，出去玩！”', lingyue: '玲阅温柔地笑了笑。', cat_q: '廿七“喵”了一声。' };
    this.sayText(npcName(npc), lines[npc] || '……');
    return false;
  };
  ST.sayText = function (name, text) {
    D().start([{ name: name, role: '', text: text }], null, null);
  };
  // 兼容旧交互入口（拍照/钓鱼等可领小奖励）
  ST.smallTalk = function (tag, lines) { this.sayText(tag || '提示', lines || '……'); };
  ST.notifyCustom = function () { };
  ST.launchCurrentMinigame = function () {
    var o = this.currentObjective(); if (!o || o.type !== 'minigame') return;
    var self = this, game = o.game;
    var opts = {
      timing: { rounds: 3, need: 2 }, qte: { rounds: 5, keys: ['Space', 'KeyE', 'KeyA', 'KeyD'] },
      memory: { length: 4 }, match: { target: 500, moves: 16 }, puzzle: {}, swim: { need: 14, time: 18 }, quiz: {}, sort: { rounds: 4 }
    }[game] || {};
    this._mini = null;
    try {
      XF.ui.minigames.run(game, opts, function (ok, score) {
        if (self.currentObjective() !== o) return;
        if (ok) { toast('小游戏完成！<b>' + o.text + '</b>', true); self.completeObjective(o); }
        else {
          toast('差一点！再试一次吧', false);
          // 失败不卡关：等待后重新打开，也可继续
          self._mini = { obj: o, wait: 1.6, stamp: self._objStamp };
        }
      });
    } catch (e) {
      console.warn('minigame error', e); this.completeObjective(o);
    }
  };

  // ============ 章节结束与奖励 ============
  ST.endChapter = function () {
    var self = this, idx = this.chapterIdx, ch = Story.chapters[idx];
    removeDynamic();
    this._hideTemp();
    this.busy = true; this._dialogPending = null; this._mini = null; this._endT = 0;
    if (XF.ui.storyTree) XF.ui.storyTree.hideReplayBar();
    if (this.replay) {
      // 回顾完成：不改动当前进度/金钱/时间
      if (HUD()) HUD().setQuest(null);
      this.active = false;
      setTimeout(function () { if (self.replay && XF.ui.storyTree) XF.ui.storyTree.showReplayDone(idx); }, 500);
      return;
    }
    var g = G();
    if (g && g.setNav) g.setNav(null);
    if (g && g.state) {
      g.state.storyDone = g.state.storyDone || [];
      if (g.state.storyDone.indexOf(idx + 1) < 0) g.state.storyDone.push(idx + 1);
      g.state.objIdx = 0;
      if (idx + 1 < Story.chapters.length) g.state.chapterIdx = idx + 1;
    }
    if (ch.onEnd === 'unlockCat' && g) {
      g.setFlag('cat', true);
      if (N() && N().get('cat_q')) N().setVisible('cat_q', true);
    }
    if (ch.reward && g && g.addMoney) { g.addMoney(ch.reward, '主线奖励 ' + ch.num); toast('章节完成 · 获得 <b>' + ch.reward + ' 方币</b>', true); }
    if (HUD()) HUD().banner(ch.num + ' · 完成', ch.title + ' — 已归档到剧情树');
    if (XF.ui.storyTree) XF.ui.storyTree.refreshBadge();
    if (g && g.autoSave) g.autoSave();
    setTimeout(function () {
      if (!self.busy) return;
      if (idx + 1 < Story.chapters.length) { self.busy = false; self.startChapter(idx + 1); }
      else { self.freeRoamMode(false); }
    }, 1700);
  };

  // ============ 剧情树回顾 ============
  ST.enterReplay = function (idx) {
    if (this.replay) return false;
    if (!this.isDone(idx)) { toast('先完成这一章，才能在剧情树里回顾'); return false; }
    var D0 = D(), MG = XF.ui.minigames, CS = XF.ui.cutscene;
    if (D0 && D0.isOpen()) { try { D0.close(); } catch (e) { } }
    if (MG && MG.open && MG.close) { try { MG.close(false, 0); } catch (e) { } }
    if (CS && CS.active && CS.skip) { try { CS.skip(); } catch (e) { } }
    var g = G(), P0 = P(), C = XF.clock;
    var snap = {
      chapterIdx: this.chapterIdx, objIdx: this.objIdx, freeRoam: this.freeRoam,
      pos: P0 ? { x: P0.x, y: P0.y, z: P0.z, ry: P0.ry || 0, pitch: P0.pitch || 0 } : null,
      clock: C ? { minutes: C.minutes, day: C.day, month: C.month, year: C.year, weather: C.weather, weatherTo: C.weatherTo } : null,
      state: g ? { money: g.state.money, flags: JSON.parse(JSON.stringify(g.state.flags || {})), bag: JSON.parse(JSON.stringify(g.state.bag || {})), storyDone: (g.state.storyDone || []).slice(), playSec: g.state.playSec || 0 } : null
    };
    this.replay = { snap: snap, chapterIdx: idx };
    if (XF.ui.storyTree) XF.ui.storyTree.closeModal(true);
    sfx('confirm');
    this._startInternal(idx, true);
    return true;
  };
  ST.exitReplay = function () {
    if (!this.replay) return;
    var r = this.replay, s = r.snap, g = G(), P0 = P(), C = XF.clock, I = XF.world.interiors;
    this.replay = null;
    removeDynamic();
    this._hideTemp();
    if (g && s.state) {
      g.state.money = s.state.money;
      g.state.flags = JSON.parse(JSON.stringify(s.state.flags || {}));
      g.state.bag = JSON.parse(JSON.stringify(s.state.bag || {}));
      g.state.storyDone = (s.state.storyDone || []).slice();
      g.state.playSec = s.state.playSec || 0;
    }
    if (C && s.clock) {
      C.minutes = s.clock.minutes; if (s.clock.day !== undefined) C.day = s.clock.day; if (s.clock.month !== undefined) C.month = s.clock.month; if (s.clock.year !== undefined) C.year = s.clock.year;
      if (C.setWeather) C.setWeather(s.clock.weather || 'sunny', true);
    }
    if (I && I.current && I.exit) { try { I.exit(true); } catch (e) { } }
    if (P0 && s.pos) { P0.teleport(s.pos.x, s.pos.y, s.pos.z, s.pos.ry, true); if (P0.pitch !== undefined) P0.pitch = s.pos.pitch; }
    if (P0) { P0.inputLocked = false; P0.vx = 0; P0.vz = 0; }
    if (XF.ui.storyTree) XF.ui.storyTree.hideReplayBar();
    if (s.freeRoam) { this.freeRoamMode(true); return; }
    this.active = true; this.freeRoam = false; this.busy = false;
    this.chapterIdx = s.chapterIdx; this.objIdx = s.objIdx;
    this.progress = { got: 0, taken: [], work: 0 };
    this._dialogPending = null; this._mini = null; this._objStamp = (this._objStamp || 0) + 1;
    this.onChapterSetup(s.chapterIdx, false);
    this.beginObjective();
    toast('已退出回顾，回到当前主线：' + Story.chapters[this.chapterIdx].num);
  };

  // ============ 新游戏开场 · 信风号车厢 → 云海 → 方岛（保留 R4/R6 车站镜头） ============
  ST.playRide = function (onDone) {
    var self = this, C = XF.clock, sky = XF.sky, tr = XF.world.transit, Nn = XF.actors.npc, P0 = XF.player;
    this.openingActive = true; this.active = false;
    if (XF.ui.hud) XF.ui.hud.setVisible(false);
    P0.hidden = true;
    if (sky && sky.cloudSea) sky.cloudSea.visible = true;
    // R95：开场过场改用云上中转站三号站台的真·信风号实拍——真车厢、真座椅、真车窗（窗外是真云海/云团）
    // 车体局部坐标 → 世界：X = S.x + home + 位移dx + 局部z；Z = S.z + 40 - 局部x；Y = S.y + 6.6 + 局部y
    var S = tr.SKY || { x: 3000, y: 320, z: 3000 };
    var home = tr.skyTrainHome || 96;
    function W(lx, ly, lz, dx) { return [S.x + home + (dx || 0) + lz, S.y + 6.6 + ly, S.z + 40 - lx]; }
    var moveTrain = function (dx) { if (tr.skyTrain) tr.skyTrain.position.x = home + dx; };
    // 方琪、方佳坐进北侧靠窗座椅，面向车头（窗外即云海；座椅坐面高 0.575，按坐姿把腰落在座面上）
    var seatY = S.y + 6.6 + 0.575 - 0.74;
    [['open_fangqi', -12.48], ['open_fangjia', -13.52]].forEach(function (s) {
      var p = W(-1.05, 0, s[1]);
      if (Nn.get(s[0])) { Nn.place(s[0], p[0], p[2], Math.PI / 2, seatY); Nn.setVisible(s[0], true); }
    });
    ['open_mom', 'open_dad'].forEach(function (id) { if (Nn.get(id)) Nn.setVisible(id, false); });
    var shots = [
      { dur: 6.2, from: W(0.55, 1.36, -9.9), to: W(0.38, 1.32, -10.9), lookFrom: W(-0.7, 1.3, -12.7), lookTo: W(-0.95, 1.26, -13.0), fov: 46, ease: 'out',
        sub: [{ t: 0.5, d: 2.6, spk: '方琪', text: '哥哥你看那朵云！像不像一大团棉花糖？', kind: 'say' }, { t: 3.3, d: 2.2, spk: '小方', text: '像。还是刚出炉的那种。', kind: 'thought' }], sfx: 'wind',
        onStart: function () { moveTrain(0); } },
      { dur: 5.8, from: W(-0.58, 1.46, -11.55), to: W(-0.58, 1.46, -11.05), lookFrom: W(-2.9, 1.95, -9.4), lookTo: W(-2.9, 1.95, -8.5), fov: 48, ease: 'linear',
        sub: [{ t: 0.5, d: 3.0, spk: '', text: '信风号滑出三号站台，钻进透明的真空管道——脚下就是一整片翻涌的云海。', kind: 'narr' }, { t: 3.8, d: 2.2, spk: '小方', text: '真的在云上面跑……方岛，是什么样子？', kind: 'thought' }],
        onStart: function () { moveTrain(0); },
        onUpdate: function (p, e) {
          // 镜头挂在行驶中的真车厢里，看窗外云团迎面掠过（真车真窗实拍）
          var dx = e * 112; moveTrain(dx);
          var cam = XF.engine.camera, cp = W(-0.58, 1.46, -11.55 + 0.5 * e, dx), lk = W(-2.9, 1.95, -9.4 + 0.9 * e, dx);
          cam.position.set(cp[0], cp[1], cp[2]); cam.lookAt(lk[0], lk[1], lk[2]);
        },
        onEnd: function () { moveTrain(0); } },
      { dur: 6.8, from: [-560, 470, -420], to: [-330, 250, -210], lookFrom: [155, 30, 275], lookTo: [155, 10, 275], fov: 52, ease: 'out',
        sub: [{ t: 0.6, d: 3.0, spk: '', text: '云开雾散——方岛。', kind: 'narr' }, { t: 3.9, d: 2.8, spk: '小方', text: '方岛之眼……三百多米。', kind: 'thought' }],
        onStart: function () { if (sky && sky.cloudSea) sky.cloudSea.visible = false; C.setTime(8, 45); if (XF.game && XF.game.setSkyZone) XF.game.setSkyZone(false); } },
      { dur: 5.4, from: [36, 30, -70], to: [13, 4.6, -95], lookFrom: [-2, 17, -132], lookTo: [0, 19.5, -128], fov: 52, ease: 'inout',
        sub: [{ t: 0.4, d: 2.8, spk: '方琪', text: '哥哥你看！那个大屋顶上面有红字——方岛中央车站！', kind: 'say' }, { t: 3.2, d: 2.0, spk: '', text: '方岛中央车站到了。人流从身边穿过，出站口有人在等我们。', kind: 'narr' }], sfx: 'chime' }
    ];
    var cleanup = function () {
      ['open_fangqi', 'open_fangjia', 'open_mom', 'open_dad'].forEach(function (id) { if (Nn.get(id)) Nn.setVisible(id, false); });
      if (sky && sky.cloudSea) sky.cloudSea.visible = false;
      moveTrain(0);
      self.openingActive = false;
      if (XF.engine) XF.engine.settings.fov = 62;
      onDone && onDone();
    };
    if (XF.audio && XF.audio.ready) XF.audio.setMood('title');
    XF.ui.cutscene.play(shots, { onDone: cleanup });
  };
  ST.playOpening = ST.playRide;

  // ============ 每帧 ============
  ST.update = function (dt) {
    // R37：可拾取道具的悬浮菱形 / 地面光环呼吸动画
    if (this._collectItems && this._collectItems.length) {
      var ct = performance.now() * 0.001;
      for (var ci = 0; ci < this._collectItems.length; ci++) {
        var it = this._collectItems[ci]; if (!it || !it.visible) continue;
        var ud = it.userData, ph = ud.phase || 0;
        if (ud.gem) { ud.gem.position.y = 1.78 + Math.sin(ct * 2.2 + ph) * 0.14; ud.gem.rotation.y = ct * 1.8 + ph; ud.gem.rotation.x = Math.sin(ct + ph) * 0.25; }
        if (ud.ring) { var rs = 1 + Math.sin(ct * 2.6 + ph) * 0.1; ud.ring.scale.set(rs, rs, 1); ud.ring.material.opacity = 0.45 + 0.22 * Math.sin(ct * 2.6 + ph); }
      }
    }
    var just = (XF.input && XF.input.just) || {};
    var tree = XF.ui.storyTree;
    var modalOpen = (tree && (tree.vis || (tree.modal && tree.modal.classList.contains('on'))));
    if (just['KeyT'] && !modalOpen && !(D() && D().isOpen()) && !(XF.ui.minigames && XF.ui.minigames.open) && !(XF.ui.cutscene && XF.ui.cutscene.active) && !(XF.ui.os && XF.ui.os.vis)) {
      if (tree && tree.open) { tree.open(); just['KeyT'] = false; return; }
    }
    if (modalOpen) return;
    if (this.busy) { return; }
    if (!this.active || this.freeRoam || this.openingActive) return;
    var o = this.currentObjective(); if (!o) return;
    if ((D() && D().isOpen()) || (XF.ui.minigames && XF.ui.minigames.open) || (XF.ui.cutscene && XF.ui.cutscene.active) || (XF.ui.os && XF.ui.os.vis)) { this._dwell = 0; this._workT = 0; return; }
    var P0 = P(), I = XF.world.interiors, cur = I && I.current ? I.current.id : null;
    // 延迟自动开场/过场对话
    if (this._dialogPending) {
      var dp = this._dialogPending;
      if (this.currentObjective() !== dp.obj || dp.stamp !== this._objStamp) { this._dialogPending = null; return; }
      if (XF.ui.phone && XF.ui.phone.open) return;
      if (XF.ui.map && XF.ui.map.vis) return;
      dp.wait -= dt;
      if (dp.wait <= 0) {
        this._dialogPending = null;
        var self = this;
        sfx('ui');
        this.say(dp.key, function () { if (self.currentObjective() === dp.obj) self.completeObjective(dp.obj); });
      }
      return;
    }
    if (this._mini) {
      var mm = this._mini;
      if (this.currentObjective() !== mm.obj || mm.stamp !== this._objStamp) { this._mini = null; return; }
      if ((XF.ui.phone && XF.ui.phone.open) || (XF.ui.map && XF.ui.map.vis) || (XF.ui.settings && XF.ui.settings.vis)) return;
      mm.wait -= dt;
      if (mm.wait <= 0) this.launchCurrentMinigame();
      return;
    }
    if (!P0 || P0.hidden) return;
    function inSpot(x, z, r, yMin, room) {
      if (room) { if (cur !== room) return false; } else if (cur) return false;
      if (yMin && P0.y < yMin) return false;
      var dx = P0.x - x, dz = P0.z - z; return dx * dx + dz * dz <= r * r;
    }
    // 章内自由探索：若玩家误从教室门走出去，自动送回教室的探索区，避免卡关
    if (o.type === 'roam' && o.room && cur !== o.room) {
      var IW = I && I.list ? I.list[o.room] : null;
      if (IW && I.enter) {
        if (!I.current || I.current.id !== o.room) I.enter(o.room);
        P0.teleport(o.x, o.y !== undefined ? o.y : 0.16, o.z + 0.7, Math.PI, true);
        if (P0.snapCamera) P0.snapCamera();
        toast('回到' + (o.locName || '教室'));
      }
      return;
    }
    // 错层提示：人在目标水平范围但不在同一层 → 每 4s 提示一次（不占交互、不挡电梯/楼梯）
    if (o.yMin && o.x !== undefined && P0.y < o.yMin - 0.4) {
      var hy = Math.hypot(P0.x - o.x, P0.z - o.z);
      if (hy <= Math.max(o.r || 6, 6) + 2) {
        this._floorT = (this._floorT || 0) - dt;
        if (this._floorT <= 0) { this._floorT = 4.0; toast('目标在楼上：请乘电梯 / 走楼梯上楼'); }
      }
    } else this._floorT = 0;
    if (uiBlocking()) { this._dwell = 0; this._workT = 0; return; }
    if (o.type === 'goto') {
      if (inSpot(o.x, o.z, o.r || 6, o.yMin, o.room)) { sfx('ui'); this.completeObjective(o); }
    } else if (o.type === 'visit') {
      if (inSpot(o.x, o.z, o.r || 6, o.yMin, o.room)) {
        if (o.flavor) toast(o.flavor);
        sfx('chime'); this.completeObjective(o);
      }
    } else if (o.type === 'use') {
      // 到达即触发：走进目标范围静置 0.4s 自动执行；按 E 可提前
      var uR = (o.r || 3.2) + 0.9;
      if (inSpot(o.x, o.z, uR, o.yMin, o.room)) {
        this._dwell = (this._dwell || 0) + dt;
        if (this._dwell >= 0.4) { this._dwell = 0; fireUse(o); }
      } else this._dwell = 0;
    } else if (o.type === 'work') {
      // 到位自动干活：进入范围后每 0.35s +1；按 E 可加速
      var wR = (o.r || 5) + 1.2;
      if (inSpot(o.x, o.z, wR, o.yMin, o.room)) {
        this._workT = (this._workT || 0) + dt;
        if (this._workT >= 0.35) {
          this._workT -= 0.35;
          if (tickWork(o, ST._workIt)) this._workT = 0;
        }
      } else this._workT = 0;
    } else if (o.type === 'collect') {
      // H1：完成判定移出循环；空 points 直接完成
      var pts = o.points || [];
      if (!pts.length || (o.total || 0) <= 0) { this.completeObjective(o); return; }
      for (var i = 0; i < pts.length; i++) {
        if (this.progress.taken[i]) continue;
        var pt = pts[i];
        var dx = P0.x - pt.x, dz = P0.z - pt.z;
        if (dx * dx + dz * dz < 2.9 * 2.9 && (!pt.yMin || P0.y >= pt.yMin)) {
          this.progress.taken[i] = true; this.progress.got++;
          if (ST._collectItems && ST._collectItems[i]) ST._collectItems[i].visible = false;
          sfx('confirm'); toast('获得 <b>' + o.item + '</b>（' + this.progress.got + '/' + o.total + '）');
          if (HUD()) HUD().setQuest(this._questData());
          this.syncNav();
          break;
        }
      }
      if (this.currentObjective() === o && this.progress.got >= (o.total || pts.length)) {
        sfx('chime'); toast('完成：<b>' + o.text + '</b>', true); this.completeObjective(o);
      }
    } else if (o.type === 'talk') {
      // 交互点固定在目标点（不跟 NPC 坐标漂移）
      if (ST._talkIt) { ST._talkIt.x = o.x; ST._talkIt.z = o.z; }
      // 到达即对话：进入目标半径（NPC 在场）静置 0.35s 自动触发
      var rec = N() && N().get(o.npc);
      var npcVis = rec && rec.group && rec.group.visible;
      var tR = (o.r || 4) + 0.9;
      if (npcVis && inSpot(o.x, o.z, tR, o.yMin, o.room)) {
        this._dwell = (this._dwell || 0) + dt;
        if (this._dwell >= 0.35) { this._dwell = 0; this.talkTo(o.npc); }
      } else this._dwell = 0;
      // 按 E 兜底：只要在目标半径内且本步是 talk 即可触发（不被门/店交互抢占）
      if (just['KeyE'] && this.currentObjective() === o && !(D() && D().isOpen())) {
        var d2 = Math.hypot(P0.x - o.x, P0.z - o.z);
        var blocked = (o.yMin && P0.y < o.yMin - 0.4);
        if (!blocked && inRoom(o) && d2 < tR + 0.4) this.talkTo(o.npc);
      }
    } else if (o.type === 'roam') {
      // 回主线点：先走出过范围再进入 → 静置 0.4s 自动回到主线（按 E 随时可用）
      var rm = this._roam;
      if (rm && rm.obj === o) {
        var bR = (o.r || 4) + 1.0;
        if (inSpot(o.x, o.z, bR, o.yMin, o.room)) {
          if (rm.armed) {
            rm.dwell = (rm.dwell || 0) + dt;
            if (rm.dwell >= 0.4) {
              rm.dwell = 0;
              sfx('ui'); this._faceCast(o);
              this.say(o.dlg, function () { if (ST.currentObjective() === o) ST.completeObjective(o); });
            }
          }
        } else { rm.armed = true; rm.dwell = 0; }
      }
    }
  };

  ST.buildFestivalStalls = function () { };
  ST.setCatWander = function () { if (N() && N().get('cat_q')) N().setVisible('cat_q', true); };
})();