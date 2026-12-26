/* 小方趣生活 · 自由交谈（talk.js）
 * 让街上的每个人都能聊：按 T 和最近的人说话。
 * 对话内容跟「时间 / 天气 / 所在街区 / 身份 / 见过几次」有关，不是固定一句话；
 * 交谈时对方会停下、转身看着你，玩家也会转向对方，说话时有手势。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.actors = XF.actors || {};
  var T = { cool: 0 };
  XF.actors.talk = T;

  var PLACES = [
    { x: 6200, z: 2450, r: 500, n: '天空新城' },
    { x: -560, z: 1000, r: 150, n: '栖霞里' },
    { x: -640, z: 1120, r: 190, n: '栖霞海岸绿道' },
    { x: 0, z: -140, r: 150, n: '站前广场' },
    { x: 0, z: 0, r: 170, n: '方岛大道' },
    { x: -200, z: 236, r: 130, n: '方岛中心商场' },
    { x: 300, z: 520, r: 170, n: '方岛学院' },
    { x: 0, z: 1140, r: 200, n: '海滨公园' },
    { x: 260, z: 300, r: 130, n: '方岛之眼脚下' },
    { x: -40, z: 300, r: 150, n: '老城区' }
  ];
  function placeAt(x, z) {
    var best = null, bd = 1e9;
    for (var i = 0; i < PLACES.length; i++) {
      var p = PLACES[i], d = Math.hypot(p.x - x, p.z - z);
      if (d < p.r && d < bd) { bd = d; best = p; }
    }
    return best ? best.n : '方岛';
  }
  function pick(a, seed) {
    if (!a || !a.length) return '';
    var i = Math.floor((Math.random() * 0.6 + (seed || 0) * 0.13) * a.length) % a.length;
    return a[i];
  }
  function hourWord() {
    var h = 12;
    try { h = XF.clock.hour(); } catch (e) { }
    if (h < 5) return '凌晨';
    if (h < 9) return '早上';
    if (h < 12) return '上午';
    if (h < 14) return '中午';
    if (h < 18) return '下午';
    if (h < 22) return '晚上';
    return '深夜';
  }
  function weatherWord() {
    try {
      var w = XF.clock.weather;
      if (typeof w === 'string') {
        if (/rain/i.test(w)) return '雨';
        if (/snow/i.test(w)) return '雪';
        if (/cloud/i.test(w)) return '阴天';
        if (/fog/i.test(w)) return '雾';
      }
    } catch (e) { }
    return '晴';
  }

  // 按身份给一句「自己的话」
  function roleLine(id, nm, place) {
    var s = (id || '') + '';
    // R110：方岛中央车站/真空站里那群有自己作息的站内人物
    var stMap = {
      st_staff_master_lin: ['往天空王国的信风号在 1 站台，往康岛的信天翁号在 2 站台，别走错啦。', '二楼有咖啡、面包和便当，等车的时候上去坐坐。', '大件行李一楼有寄存柜，贵重物品随身带好。'],
      st_staff_sec_zhao: ['请把包放上 X 光机，饮料拿出来喝一口。', '安检往左边走，扶梯就在旁边。', '站台上别靠屏蔽门太近，车进站风大。'],
      st_staff_clean_wang: ['刚拖完地，当心脚下滑。', '我五点半就来了，这大厅干净吧？', '二楼卡座我一会儿再去擦。'],
      st_clerk_barista_su: ['云海咖啡刚烘的豆子，来一杯？', '头一班车之前我就得把机器热好。', '靠窗的位子下午晒得到太阳。'],
      st_clerk_baker_zhou: ['面包五点半就进炉了，这会儿刚出炉。', '菠萝包下午三点那炉最好吃。', '忙完这阵我去卡座喝口咖啡。'],
      st_clerk_bento_gu: ['海风便当今天的例牌是照烧鸡腿饭。', '中午赶车的人多，我提前半小时就备好了。', '六点以后还有热乎的，别急。'],
      st_clerk_books_lin: ['旅途书报有地图也有杂志，路上看正好。', '新到的诗集我摆在最外面那排。', '等车的时候翻两页，时间过得快。'],
      st_clerk_gift_li: ['伴手礼都是方岛本地的手作，带一份回去？', '冰箱贴卖得最好，一天能补三次货。', '晚上九点打烊，在那之前都能挑。'],
      st_passer_commuter_fang: ['我每天坐信风号去云上上班，晚上再回来。', '这趟车比我准点，只要它不晚，我就不会迟到。', '下班回来先到二楼买份便当，回家就不用做了。'],
      st_passer_kid_gao: ['信风号上的游戏车你知道不？街机和抓娃娃都有！', '我攒了零花钱，等下上车再打两局。', '餐车的云海小厨可香了，就是有点贵。'],
      st_passer_traveler_mei: ['我请了年假，坐信天翁号去康岛玩几天。', '先在二楼喝杯咖啡，再去 2 站台候车。', '听说康岛的摩天轮日落最好看。']
    };
    if (stMap[s]) return pick(stMap[s]);
    if (/clerk|shopkeeper|giftclerk|hotelclerk/.test(s)) return pick([
      '店里的货刚补上，你要找什么我给你拿。',
      '这阵子人多，忙得脚不沾地，不过听着街上的动静心里踏实。',
      '你要是不着急，坐会儿，等这波客人过去我陪你聊。'
    ]);
    if (/teacher/.test(s)) return pick(['课件还没备完，看见你们在街上跑，倒觉得挺好。', '作业别拖到最后一天，方岛的夜里风大，写不完会冷。']);
    if (/doctor/.test(s)) return pick(['最近换季，感冒的多，你晚上别贪凉。', '身体不舒服就早点来，别硬扛。']);
    if (/guide/.test(s)) return pick(['今天讲解排了三场，嗓子都哑了，不过值得。', '方岛之眼最漂亮的时刻是退潮那会儿，光会从海面反上来。']);
    if (/inspector|skystaff|staff/.test(s)) return pick(['站台上别靠太近，车进站风大。', '今天班次准点，你放心等。']);
    if (/biduoboss/.test(s)) return pick(['锅里正炖着，香味飘半条街，你闻见没？', '加不加辣？我给你多舀一勺。']);
    if (/wang/.test(s)) return pick(['豆腐要趁热吃，凉了就没那股豆香了。', '我在这条街卖了三十年豆腐，谁家口味我都记得。']);
    if (/passer/.test(s)) return pick([
      '我天天从这儿过，看着这条街一点点变热闹。',
      '你是新搬来的吧？这附近我熟，迷路就问我。',
      '刚才海边风挺大，头发都吹乱了。',
      '赶时间呢，回头聊啊。'
    ]);
    return pick([
      '今天' + weatherWord() + '，' + place + '这边还算安静。',
      '这条街我走了好多年，闭着眼都认得。',
      '忙归忙，能停下来聊两句挺好。'
    ]);
  }

  T.begin = function () {
    if (T.cool > 0) return;
    var N = XF.actors && XF.actors.npc, P = XF.player, U = XF.ui;
    if (!N || !P || !U || !U.dialogue) return;
    if (U.dialogue.isOpen()) return;
    if (XF.world.interiors && XF.world.interiors.current) {
      // 室内也能聊，只是范围小一点
    }
    var best = null, bd = 4.6;
    for (var i = 0; i < N.all.length; i++) {
      var r = N.all[i];
      if (!r || r.hidden || !r.group || !r.group.visible) continue;
      if (!r.actor || !r.actor.group) continue;
      if (Math.abs(r.y - P.y) > 2.6) continue;
      var d = Math.hypot(r.x - P.x, r.z - P.z);
      if (d < bd) { bd = d; best = r; }
    }
    if (!best) {
      if (U.hud && U.hud.toast) U.hud.toast('附近没有人，走两步再试试（T 和身边的人聊天）');
      return;
    }
    var rec = best;
    T.target = rec;
    // 停下、转向玩家；玩家也转过去
    rec.faceT = 30; rec.moving = false; rec.tx = rec.x; rec.tz = rec.z;
    var ang = Math.atan2(P.x - rec.x, P.z - rec.z);
    rec.ry = ang; rec.group.rotation.y = ang;
    P.yaw = Math.atan2(rec.x - P.x, rec.z - P.z);
    if (P.actor && P.actor.group) P.actor.group.rotation.y = P.yaw;
    // 见过几次
    var cnt = 0, flags = null;
    try { flags = XF.game.state.flags; cnt = flags['npc_met_' + rec.id] || 0; } catch (e) { }
    try { if (flags) flags['npc_met_' + rec.id] = cnt + 1; } catch (e) { }
    var prof = null;
    try { prof = XF.data.npc && XF.data.npc.byId ? XF.data.npc.byId(rec.id) : null; } catch (e) { }
    var nm = (prof && prof.name) || (rec.actor && rec.actor.name) || '路人';
    var place = placeAt(P.x, P.z);
    var hw = hourWord(), ww = weatherWord();

    var hello = cnt <= 0
      ? (hw + '好。' + (ww === '雨' ? '外头下雨，你没淋着吧？' : ww === '晴' ? '今天日头不错。' : '今天天儿一般。'))
      : cnt < 3
        ? (hw + '又见面了。' + (place === '方岛' ? '' : '还是在' + place + '这边转？'))
        : ('哟，是你啊。' + hw + '好，' + (place === '方岛' ? '今天去哪儿？' : '又到' + place + '来了。'));

    var small = cnt <= 0
      ? roleLine(rec.id, nm, place)
      : pick([roleLine(rec.id, nm, place), '上回说到哪儿了……哦对，' + place + '最近又有新动静。'], cnt);

    var blurb = pick([
      place + '这一带，早上是早点摊的味儿，傍晚是海风，到了夜里就剩路灯。',
      '沿着这条路往海边走，风会越来越大，帽子记得拿稳。',
      '方岛不大，可每条巷子都有自己的脾气。',
      '最近空铁班次多了，去海边方便不少。'
    ], cnt) + (ww === '雨' ? '下雨天路上滑，慢点走。' : '');

    var personal = pick([
      '我啊，就守着这一小摊，日子过得去，图个心安。',
      '最近在攒钱，想给孩子换个新书包。',
      '说不上多好，但每天能看见海，就不亏。',
      '累是累，晚上回去躺下就睡着了。'
    ], cnt + 2);

    function node(text) { return { name: nm, spk: rec.id, text: text }; }
    var script = [
      node(hello),
      node(small),
      node(blurb),
      node(personal)
    ];
    // 第一句就给出可选项：打招呼 / 打听 / 聊近况 / 再见
    script[0].opts = [
      { t: '打个招呼', goto: 1 },
      { t: '打听' + place, goto: 2 },
      { t: '你最近怎么样', goto: 3 },
      { t: '再见', end: true }
    ];
    script[1].next = 0; script[2].next = 0; script[3].next = 0;
    U.dialogue.start(script, function () {
      T.cool = 0.6;
      if (XF.audio && XF.audio.ready) XF.audio.sfx('ui');
    });
    T.cool = 0.6;
    if (XF.audio && XF.audio.ready) XF.audio.sfx('confirm');
  };

  T.update = function (dt) {
    if (T.cool > 0) T.cool -= dt;
    var tg = T.target;
    if (!tg) return;
    var open = false;
    try { open = XF.ui.dialogue.isOpen(); } catch (e) { }
    if (!open) { T.target = null; return; }
    // 对话期间一直看着玩家、站着不动、说话带手势
    var P = XF.player;
    if (P) {
      tg.faceT = 2; tg.moving = false;
      var ang = Math.atan2(P.x - tg.x, P.z - tg.z);
      tg.ry = ang;
      if (tg.group) tg.group.rotation.y = ang;
    }
    T.gt = (T.gt || 0) - dt;
    if (T.gt <= 0) {
      T.gt = 0.55;
      if (tg.actor && tg.actor.say) tg.actor.say();
    }
  };
})();
