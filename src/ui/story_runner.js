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

  // ============ 对话/说话 ============
  ST.say = function (key, cb) {
    var lines = Story.dialogues[key] || [{ name: '旁白', text: '……' }];
    var nodes = lines.map(function (d) {
      var n = { name: d.name || '旁白', role: d.role || (d.kind === 'thought' ? '心想' : ''), text: d.text };
      if (d.who && N() && N().get(d.who)) n.spk = d.who;
      if (d.opts && d.opts.length) n.opts = d.opts;
      if (d.next !== undefined) n.next = d.next;
      if (d.cb) n.cb = d.cb;
      return n;
    });
    D().start(nodes, function () { cb && cb(); }, null);
  };
  ST.playDialog = function (key, cb) {
    if (XF.ui.cutscene && XF.ui.cutscene.active) { setTimeout(function () { ST.playDialog(key, cb); }, 400); return; }
    ST.say(key, cb);
  };

  // ============ 初始化：保留家门与 871 家可进入店铺 ============
  ST.init = function (scene) {
    var G0 = G();
    if (G0) {
      G0.registerInteractable({ id: 'home_door', x: -560, z: 991.8, r: 2.6, label: '栖霞17号 · 小方的家', action: function () { toast('玄关的灯亮着，屋里飘来妈妈煮茶的香气。'); } });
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
    ST._workIt = null; ST._talkIt = null; ST._useIt = null;
    ST.resolveAnchors();
  };

  // 站台 / 站厅 / 闸机 / 扶梯口的剧情锚点：等环岛线建好后按真实几何解析
  ST.resolveAnchors = function () {
    var tr = XF.world && XF.world.transit;
    if (!tr || !tr.stations) return;
    function st(id) { for (var i = 0; i < tr.stations.length; i++) if (tr.stations[i].id === id) return tr.stations[i]; return null; }
    Story.chapters.forEach(function (ch) {
      (ch.objectives || []).forEach(function (o) {
        if (!o.plat && !o.lobby && !o.gate && !o.stair) return;
        var s = st(o.plat || o.lobby || o.gate || o.stair);
        if (!s) return;
        var sa = Math.sin(s.angle), ca = Math.cos(s.angle);
        if (o.plat) { o.x = s.px; o.z = s.pz; o.yMin = o.yMin || 11.6; }
        else if (o.lobby) { o.x = s.lobby.x; o.z = s.lobby.z; }
        else {
          // 站台本地坐标：+z 沿轨道切线，+x 指向站台外侧
          var lz = o.gate ? 32.0 : 13.5;
          o.x = s.px + lz * sa; o.z = s.pz + lz * ca;
        }
      });
    });
  };

  // 动态工作点（按 E 干活）
  function removeDynamic() {
    var G0 = G();
    if (!G0 || !G0.interactables) return;
    if (ST._workIt) { var i = G0.interactables.indexOf(ST._workIt); if (i >= 0) G0.interactables.splice(i, 1); ST._workIt = null; }
    if (ST._talkIt) { var j = G0.interactables.indexOf(ST._talkIt); if (j >= 0) G0.interactables.splice(j, 1); ST._talkIt = null; }
    if (ST._useIt) { var k = G0.interactables.indexOf(ST._useIt); if (k >= 0) G0.interactables.splice(k, 1); ST._useIt = null; }
  }
  // 走近按 E 触发一段（带选项的）对话
  function addUseInteractable(o) {
    var G0 = G(); if (!G0) return;
    if (ST._useIt) { var i = G0.interactables.indexOf(ST._useIt); if (i >= 0) G0.interactables.splice(i, 1); }
    var it = {
      id: 'story_use', x: o.x, z: o.z, r: (o.r || 3.2) + 0.9, label: o.label || '查看',
      action: function () {
        if (!ST.active || ST.busy || ST.freeRoam) return;
        if (ST.currentObjective() !== o) return;
        if (D() && D().isOpen()) return;
        if (o.yMin && P() && P().y < o.yMin - 0.4) return;
        sfx('ui');
        ST.say(o.dlg, function () { if (ST.currentObjective() === o) ST.completeObjective(o); });
      }
    };
    ST._useIt = it; G0.registerInteractable(it);
  }
  function addWorkInteractable(o) {
    var G0 = G(); if (!G0) return;
    if (ST._workIt) { var i = G0.interactables.indexOf(ST._workIt); if (i >= 0) G0.interactables.splice(i, 1); }
    var it = {
      id: 'story_work', x: o.x, z: o.z, r: (o.r || 5) + 1.2, label: o.label + '（0/' + o.count + '）',
      action: function () {
        var cur = ST.currentObjective();
        if (!cur || cur !== o || !ST.active || ST.busy) return;
        ST.progress.work = (ST.progress.work || 0) + 1;
        sfx('ui');
        if (ST.progress.work === 1 && o.flavor) toast(o.flavor);
        it.label = o.label + '（' + Math.min(ST.progress.work, o.count) + '/' + o.count + '）';
        if (HUD()) HUD().setQuest(ST._questData());
        if (ST.progress.work >= o.count) {
          sfx('chime'); toast('完成：<b>' + o.text + '</b>', true);
          ST.completeObjective(o);
        }
      }
    };
    ST._workIt = it; G0.registerInteractable(it);
  }
  function addTalkInteractable(o, name) {
    var G0 = G(); if (!G0) return;
    if (ST._talkIt) { var i = G0.interactables.indexOf(ST._talkIt); if (i >= 0) G0.interactables.splice(i, 1); }
    var it = {
      id: 'story_talk', x: o.x, z: o.z, r: Math.max(3.4, o.r || 4) + 0.9, label: '和 ' + name + ' 交谈',
      action: function () { ST.talkTo(o.npc); }
    };
    ST._talkIt = it; G0.registerInteractable(it);
  }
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
    // 第一章：按小说原文——小方一行刚下 G-7 次「信风号」，爸妈（刘方伟、周方零）等在方岛中央车站出站口接站人群最前面
    if (idx === 0) {
      ['open_mom', 'open_dad', 'open_fangjia', 'open_fangqi'].forEach(function (id) { if (Nn.get(id)) Nn.setVisible(id, false); });
      put('mom', 10.2, -99.6, 0.2, 0.08, true);
      put('dad', 13.4, -100.0, 0.2, -0.1, true);
      put('fangjia', 7.2, -95.2, 0.2, 0.45, true);
      put('fangqi', 14.9, -95.6, 0.2, -0.55, true);
      put('fangfang', -492, 982, 0.06, Math.PI, true);
      put('lingyue', -430, 428, 0.06, 2.4, true);
      put('teacher', 620, -600, 0.06, 0.2, true);
      if (Nn.get('cat_q')) Nn.setVisible('cat_q', false);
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
    // 廿七：第 26 章起出现在小方家
    var catOn = idx >= 25 || (G() && G().state && G().state.flags && G().state.flags.cat);
    if (Nn.get('cat_q')) {
      if (catOn) { put('cat_q', -548, 1014, 1.16, 2.4, true); if (G()) G().setFlag('cat', true); }
      else Nn.setVisible('cat_q', false);
    }
  };
  function teleportTo(spot) {
    var P0 = P(); if (!P0 || !spot) return;
    var I = XF.world.interiors;
    if (I && I.current && I.exit) { try { I.exit(true); } catch (e) { } }
    var y;
    if (spot.y !== undefined) y = spot.y;
    else {
      var SKY = XF.world && XF.world.skycity, KD = XF.world && XF.world.kangdao;
      if (SKY && SKY.contains && SKY.contains(spot.x, spot.z)) y = SKY.floorAt(spot.x, spot.z) + 0.12;
      else if (KD && KD.gy && spot.x < -7600) y = KD.gy(spot.x - KD.x, spot.z - KD.z) + 0.14;
      else y = spot.yMin ? 4.56 : ((XF.world.terrain && XF.world.terrain.heightAt) ? XF.world.terrain.heightAt(spot.x, spot.z) + 0.12 : 0.2);
    }
    if (spot.x < -545 && spot.x > -576 && spot.z > 1003 && spot.z < 1012 && !spot.yMin) y = 0.1;
    P0.teleport(spot.x, y, spot.z, Math.PI, true);
  }
  ST._startInternal = function (idx, isReplay) {
    removeDynamic();
    this.active = true; this.busy = false; this.freeRoam = false;
    this.chapterIdx = idx; this.objIdx = 0;
    this.progress = { got: 0, taken: [], work: 0 };
    this._dialogPending = null; this._mini = null; this._endT = 0; this._objStamp = (this._objStamp || 0) + 1;
    var ch = Story.chapters[idx], G0 = G();
    this.onChapterSetup(idx, isReplay);
    if (!isReplay && G0) {
      G0.state.chapterIdx = idx; G0.state.objIdx = 0; G0.state.storyBook = 1;
      if (G0.setNav) G0.setNav(null);
    }
    if (ch.start) teleportTo(ch.start);
    if (HUD()) HUD().banner(ch.num + ' · ' + ch.title, ch.sub);
    if (isReplay && XF.ui.storyTree) XF.ui.storyTree.showReplayBar(idx);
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
    this.active = false; this.freeRoam = true; this.busy = false; this.openingActive = false;
    this._dialogPending = null; this._mini = null;
    if (G()) { G().setFlag('freeRoam', true); if (G().state) { G().state.chapterIdx = Math.max(0, Story.chapters.length - 1); G().state.objIdx = 0; } }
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
    return {
      kicker: (this.replay ? '回顾 · ' : '主线 · ') + ch.kicker + ' · ' + ch.num,
      title: o.text, desc: o.hint || '', obj: line, target: this.targetOf(o)
    };
  };
  ST.targetOf = function (o) {
    if (!o) return null;
    if (o.type === 'goto' || o.type === 'visit' || o.type === 'work' || o.type === 'talk' || o.type === 'minigame' || o.type === 'use') return (o.x !== undefined) ? { x: o.x, z: o.z } : null;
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
  ST.beginObjective = function () {
    removeDynamic();
    var o = this.currentObjective();
    if (!o) { this.endChapter(); return; }
    this.progress = { got: 0, taken: [], work: 0 };
    this._mini = null; this._dialogPending = null;
    var self = this, stamp = this._objStamp;
    if (HUD()) HUD().setQuest(this._questData());
    if (o.type === 'dialog') {
      this._dialogPending = { obj: o, key: o.key, wait: 0.45, stamp: stamp };
    } else if (o.type === 'talk') {
      var rec = N() && N().get(o.npc);
      if (rec) {
        N().setVisible(o.npc, true);
        var y = o.yMin ? 4.56 : undefined;
        N().place(o.npc, o.x, o.z, Math.atan2((P() ? P().x : o.x) - o.x, (P() ? P().z : o.z) - o.z), y);
      }
      addTalkInteractable(o, npcName(o.npc));
    } else if (o.type === 'work') {
      addWorkInteractable(o);
    } else if (o.type === 'use') {
      addUseInteractable(o);
    } else if (o.type === 'minigame') {
      this._mini = { obj: o, wait: 1.4, stamp: stamp };
    } else if (o.type === 'collect') {
      this.progress.taken = o.points.map(function () { return false; });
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
    if (sky && sky.cloudSea) sky.cloudSea.visible = false;
    var CAR = tr.CAR, sx = CAR.x, sy = CAR.y, sz = CAR.z;
    var seats = [['open_fangqi', -2.7], ['open_fangjia', -1.3]];
    seats.forEach(function (s) { if (Nn.get(s[0])) { Nn.place(s[0], sx + s[1], sz - 1.22, 0.06, sy + 0.60); Nn.setVisible(s[0], true); } });
    ['open_mom', 'open_dad'].forEach(function (id) { if (Nn.get(id)) Nn.setVisible(id, false); });
    var shots = [
      { dur: 6.2, from: [sx + 2.75, sy + 1.50, sz + 0.62], to: [sx + 2.05, sy + 1.44, sz + 0.42], lookFrom: [sx - 0.8, sy + 1.02, sz - 1.35], lookTo: [sx - 1.6, sy + 0.96, sz - 1.42], fov: 46, ease: 'out',
        sub: [{ t: 0.5, d: 2.6, spk: '方琪', text: '哥哥你看那朵云！像不像一大团棉花糖？', kind: 'say' }, { t: 3.3, d: 2.2, spk: '小方', text: '像。还是刚出炉的那种。', kind: 'thought' }], sfx: 'wind' },
      { dur: 5.6, from: [sx + 2.0, sy + 1.46, sz + 0.55], to: [sx + 2.7, sy + 1.42, sz + 0.36], lookFrom: [sx - 0.2, sy + 2.1, sz - 9.0], lookTo: [sx + 1.4, sy + 2.2, sz - 9.0], fov: 48, ease: 'linear',
        sub: [{ t: 0.4, d: 3.0, spk: '', text: '真空管道像一条透明的巨龙，架在天空与云层之间，被阳光镀上一圈金边。', kind: 'narr' }, { t: 3.7, d: 2.4, spk: '', text: '偶尔有银蓝色的流光从管道深处掠过，快得只剩一道线。', kind: 'narr' }] },
      { dur: 6.8, from: [-560, 470, -420], to: [-330, 250, -210], lookFrom: [155, 30, 275], lookTo: [155, 10, 275], fov: 52, ease: 'out',
        sub: [{ t: 0.6, d: 3.0, spk: '', text: '云开雾散——方岛。', kind: 'narr' }, { t: 3.9, d: 2.8, spk: '小方', text: '方岛之眼……三百多米。', kind: 'thought' }],
        onStart: function () { if (sky && sky.cloudSea) sky.cloudSea.visible = false; C.setTime(8, 45); if (XF.game && XF.game.setSkyZone) XF.game.setSkyZone(false); } },
      { dur: 5.4, from: [36, 30, -70], to: [13, 4.6, -95], lookFrom: [-2, 17, -132], lookTo: [0, 19.5, -128], fov: 52, ease: 'inout',
        sub: [{ t: 0.4, d: 2.8, spk: '方琪', text: '哥哥你看！那个大屋顶上面有红字——方岛中央车站！', kind: 'say' }, { t: 3.2, d: 2.0, spk: '', text: '方岛中央车站到了。人流从身边穿过，出站口有人在等我们。', kind: 'narr' }], sfx: 'chime' }
    ];
    var cleanup = function () {
      ['open_fangqi', 'open_fangjia', 'open_mom', 'open_dad'].forEach(function (id) { if (Nn.get(id)) Nn.setVisible(id, false); });
      if (sky && sky.cloudSea) sky.cloudSea.visible = false;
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
    if ((D() && D().isOpen()) || (XF.ui.minigames && XF.ui.minigames.open) || (XF.ui.cutscene && XF.ui.cutscene.active) || (XF.ui.os && XF.ui.os.vis)) return;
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
    function inSpot(x, z, r, yMin) {
      if (cur) return false;
      if (yMin && P0.y < yMin) return false;
      var dx = P0.x - x, dz = P0.z - z; return dx * dx + dz * dz <= r * r;
    }
    if (o.type === 'goto') {
      if (inSpot(o.x, o.z, o.r || 6, o.yMin)) { sfx('ui'); this.completeObjective(o); }
    } else if (o.type === 'visit') {
      if (inSpot(o.x, o.z, o.r || 6, o.yMin)) {
        if (o.flavor) toast(o.flavor);
        sfx('chime'); this.completeObjective(o);
      }
    } else if (o.type === 'collect') {
      for (var i = 0; i < o.points.length; i++) {
        if (this.progress.taken[i]) continue;
        var pt = o.points[i];
        var dx = P0.x - pt.x, dz = P0.z - pt.z;
        if (dx * dx + dz * dz < 2.9 * 2.9 && (!pt.yMin || P0.y >= pt.yMin)) {
          this.progress.taken[i] = true; this.progress.got++;
          sfx('confirm'); toast('获得 <b>' + o.item + '</b>（' + this.progress.got + '/' + o.total + '）');
          if (HUD()) HUD().setQuest(this._questData());
          if (this.progress.got >= o.total) { sfx('chime'); toast('完成：<b>' + o.text + '</b>', true); this.completeObjective(o); }
          break;
        }
      }
    } else if (o.type === 'talk') {
      // 目标 NPC 若被误移，保持在目标点附近（防止其他状态机拉走）
      var rec = N() && N().get(o.npc);
      if (rec && ST._talkIt) { ST._talkIt.x = rec.x; ST._talkIt.z = rec.z; }
    }
    // 若当前没有可用交互但玩家紧贴 talk 目标（防交互点被门/店抢占）：按 E 兜底
    if (o.type === 'talk' && just['KeyE']) {
      var d2 = Math.hypot(P0.x - o.x, P0.z - o.z);
      var blocked = (o.yMin && P0.y < o.yMin);
      if (!cur && !blocked && d2 < (o.r || 4) + 1.2 && G() && G().nearestInteractable) {
        // 只有在最近交互不是别的可交互物（或就是自己）时才触发
        var near = G().nearestInteractable();
        if (!near || near.id === 'story_talk') { this.talkTo(o.npc); }
      }
    }
  };

  ST.buildFestivalStalls = function () { };
  ST.setCatWander = function () { if (N() && N().get('cat_q')) N().setVisible('cat_q', true); };
})();