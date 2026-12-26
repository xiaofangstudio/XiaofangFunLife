/* life_fill.js —— R70 世界可交互补全 + 基础生活玩法
 *   A) 剧情锚点周围原本"只能站着看"的地点，补上真正能按 E 的交互点
 *      （海底隧道 / 跨海大桥观景带 / 海滨沙滩 / 社区花园 / 崖壁停车场 / 驾考训练场 /
 *        学院操场 / 方岛之眼（可上观光层）/ 老城区 / 中心广场 / 云上街道 / 新城广场 /
 *        莲叶国际换乘港 / 云端胶囊 / 马戏团乐园大门 / 新城枢纽 2F 站台）
 *   B) 基础生活：家里睡觉（推进到次日清晨 + 恢复饱食）、沙发上小憩、洗澡
 * 说明：XF.game 在 boot.js 里创建，本文件只导出 attach()，由 boot.js 在交互点初始化后调用。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});

  function say(lines) {
    if (XF.ui && XF.ui.dialogue) XF.ui.dialogue.start(lines, null, null);
  }
  function toast(t) { if (XF.ui && XF.ui.hud) XF.ui.hud.toast(t); }
  function sati(n) {
    var st = XF.game.state;
    st.satiety = Math.max(0, Math.min(100, (st.satiety === undefined ? 78 : st.satiety) + n));
  }

  var SPOTS = [
    // ---------- 海滨 / 老城 ----------
    {
      id: 'amb_tunnel', x: -400, z: 1198, r: 7, label: '贴着玻璃看鱼群',
      action: function () {
        var G = XF.game;
        if (!G.flag('amb_tunnel')) { G.setFlag('amb_tunnel', true); G.addItem('shell', 1); }
        say([
          { name: '旁白', text: '透明拱廊伸进海里，光被水折成一层一层的蓝。鱼群从头顶游过，鳞片像撒开的碎银子。' },
          { name: '小方', text: '（有一只海龟慢悠悠划过来，看了我一眼，又走了。）', role: 'thought' },
          { name: '旁白', text: '你在廊桥的接缝里捡到一枚漂亮贝壳。' }
        ]);
      }
    },
    {
      id: 'amb_bridge', x: 1422, z: 232, r: 9, label: '趴在护栏上看海',
      action: function () {
        say([
          { name: '旁白', text: '跨海大桥的护栏是温的，风从桥面下方翻上来，带着一股铁和盐的味道。' },
          { name: '旁白', text: '往东看，3 号附属岛的灰白色建筑群像一排立在海上的积木——警校就在那边。' },
          { name: '小方', text: '（原来方岛不是一座岛，是一群岛。）', role: 'thought' }
        ]);
      }
    },
    {
      id: 'amb_beach2', x: 120, z: 1120, r: 10, label: '脱鞋踩一会儿沙滩',
      action: function () {
        sati(2);
        say([
          { name: '旁白', text: '沙子细得像面粉，踩下去会陷进半个脚背。退潮后的滩面上有一道一道的水痕。' },
          { name: '小方', text: '（海风把裤脚吹得啪啪响。）', role: 'thought' }
        ]);
      }
    },
    {
      id: 'amb_garden', x: -705, z: 1012, r: 9, label: '在社区花园的凉亭坐一会儿',
      action: function () {
        sati(3);
        say([
          { name: '旁白', text: '凉亭的木凳被晒得温热。秋千空着，风一吹就自己晃两下。' },
          { name: '旁白', text: '池塘边有人在喂鱼，水面炸开一小片银白。' }
        ]);
      }
    },
    {
      id: 'amb_oldtown', x: 30, z: 430, r: 10, label: '抬头看叠压的招牌',
      action: function () {
        say([
          { name: '旁白', text: '招牌一层压着一层，最新的那块底下还露出半截二十年前的旧字。' },
          { name: '旁白', text: '晾衣绳横过小巷，一件蓝衬衫被风吹得鼓起来，像在打招呼。' }
        ]);
      }
    },
    {
      id: 'amb_plaza', x: 0, z: -50, r: 9, label: '在中心广场喂鸽子',
      action: function () {
        var G = XF.game;
        if (!G.flag('amb_plaza')) { G.setFlag('amb_plaza', true); G.addItem('bread', 1); }
        say([
          { name: '旁白', text: '鸽子一点都不怕人，脚边一撒面包屑就围上来，咕咕咕地低头啄。' },
          { name: '旁白', text: '广场那头的街头艺人换了一首曲子，喷泉的水柱正好跟着高了半米。' }
        ]);
      }
    },
    {
      id: 'amb_eye_ticket', x: 150, z: 276, r: 8, label: '买票 · 上方岛之眼观光层',
      action: function () {
        var I = XF.world.interiors;
        if (I && I.list.observation) {
          toast('观光电梯上行 · 方岛之眼 315 米');
          I.enter('observation');
        } else {
          say([{ name: '旁白', text: '观光电梯正在检修，票务员让你改天再来。' }]);
        }
      }
    },
    {
      id: 'amb_parking', x: 0, z: -982, r: 12, label: '在崖壁停车场边站一会儿',
      action: function () {
        say([
          { name: '旁白', text: '停车场挑在崖壁上，白色的车一排一排停着，护栏外面就是直落的海。' },
          { name: '小方', text: '（站在这儿，能听见海浪在脚底下拍石头。）', role: 'thought' }
        ]);
      }
    },
    // ---------- 学城 ----------
    {
      id: 'amb_training', x: 788, z: -374, r: 10, label: '看看倒车入库的桩桶',
      action: function () {
        say([
          { name: '旁白', text: '一排橘色桩桶立在白线之间，被撞得东倒西歪，有一个还留着轮胎印。' },
          { name: '小方', text: '（姐姐说的"噩梦发生地"，大概就是这儿。）', role: 'thought' }
        ]);
      }
    },
    {
      id: 'amb_track', x: 700, z: -630, r: 11, label: '在跑道上跑一圈',
      action: function () {
        sati(-3);
        var st = XF.game.state;
        st.skills = st.skills || {};
        st.skills.body = Math.min(9, (st.skills.body || 1) + 0.04);
        say([
          { name: '旁白', text: '红色的塑胶跑道被晒得有点软。跑到第二个弯道的时候，呼吸才真正顺过来。' },
          { name: '小方', text: '（出了一层薄汗，反而轻快。）', role: 'thought' }
        ]);
      }
    },
    // ---------- 天空王国 ----------
    {
      id: 'amb_skystreet', x: 6200, z: 2600, r: 11, label: '站在云上街道看云海',
      action: function () {
        say([
          { name: '旁白', text: '脚下是街道，街道下面是云。云像一整片慢慢翻身的白色海洋。' },
          { name: '小方', text: '（原来云上面也是会堵车的。）', role: 'thought' }
        ]);
      }
    },
    {
      id: 'amb_skyplaza', x: 6200, z: 2420, r: 11, label: '站在新城广场中央',
      action: function () {
        say([
          { name: '旁白', text: '广场的地砖是会发光的，每走一步，脚边就亮起一圈浅蓝。' },
          { name: '旁白', text: '抬头能看见「新尖塔」的尖顶穿过一层薄云。' }
        ]);
      }
    },
    {
      id: 'amb_skyplat', x: 6200, z: 2230, r: 9, label: '在 2F 站台等新生号', y: 329.2,
      action: function () {
        say([
          { name: '旁白', text: '站台是全封闭的，只有一圈窄窄的观景缝。列车进站时，整条缝都被车灯照白。' },
          { name: '旁白', text: '广播念着下一班：「新生号，开往方岛，七号包间已就位」。' }
        ]);
      }
    },
    // ---------- 康岛 ----------
    {
      id: 'amb_lotus', x: -9105, z: 2745, r: 10, label: '看看莲叶换乘港的跨海缆车',
      action: function () {
        say([
          { name: '旁白', text: '缆车一辆接一辆从头顶滑过去，钢缆在滑轮上发出很轻的一声"嗒"。' },
          { name: '小方', text: '（从这里看，康岛像一片浮在海上的叶子。）', role: 'thought' }
        ]);
      }
    },
    {
      // R86：原入口 (-8652,2478) 落在康岛酒店实心碰撞盒里根本走不到，且只有一段假对话；移到酒店南侧广场并改接真内景 cloud_capsule
      id: 'amb_capsule', x: -8640, z: 2512, r: 5.0, label: '进入 · 云端胶囊（胶囊旅馆）',
      action: function () {
        var I = XF.world && XF.world.interiors;
        if (I && I.list && I.list.cloud_capsule) {
          I.enter('cloud_capsule');
          if (I.current) I.current.exitPos = { x: -8640, z: 2513.5, y: 2.74, ry: 0 };
          return;
        }
        sati(2);
        say([
          { name: '旁白', text: '胶囊舱只有一张床那么宽，圆窗正好对着天。躺进去的时候，整个世界的噪音都被关在了外面。' },
          { name: '小方', text: '（晚安，云端。）', role: 'thought' }
        ]);
      }
    },
    {
      id: 'amb_circus_gate', x: -8447.4, z: 2642, r: 9, label: '在马戏团售票处买票',
      action: function () {
        var G = XF.game;
        if (G.flag('amb_circus')) { say([{ name: '售票员', text: '票已经买过了，快进去吧，开场鼓都敲过两遍了。' }]); return; }
        if (!G.spend(60)) { toast('方币不够，马戏票 60 方币'); return; }
        G.setFlag('amb_circus', true);
        say([
          { name: '售票员', text: '六十方币，看台随便坐。今天是三场连演，最后一场有白马。' },
          { name: '旁白', text: '红白条纹的票根上印着一只骑自行车的小狗。' }
        ]);
      }
    },
    {
      id: 'amb_seaside_park', x: 20, z: 1148, r: 10, label: '在海滨公园的草坪上放风筝',
      action: function () {
        sati(2);
        say([
          { name: '旁白', text: '草坪一直铺到防波堤。风很稳，风筝线绷得笔直，发出细细的"嗡"。' },
          { name: '旁白', text: '头顶忽然暗了一下——一列环岛线倒挂着掠过，玻璃反着光。' }
        ]);
      }
    },
    {
      id: 'amb_station_plaza', x: 0, z: -786, r: 9, label: '站在中央车站的站前广场',
      action: function () {
        say([
          { name: '旁白', text: '倒扣的水晶碗穹顶在头顶铺开，玻璃把阳光切成一片一片落在地上。' },
          { name: '旁白', text: '出站口的人流像退潮一样往外涌，行李箱的轮子在石地上沙沙响。' }
        ]);
      }
    },
    {
      id: 'amb_sky_front', x: 6070, z: 2546, r: 5.5, label: '在云巅之光前台办入住', y: 329.2,
      action: function () {
        var G = XF.game;
        if (G.flag('sky_checked_in')) { say([{ name: '前台', text: '504 的房间已经给您开好了，房卡就是那张黑色的卡片。' }]); return; }
        G.setFlag('sky_checked_in', true);
        say([
          { name: '前台', text: '方岛来的同学是吧？504，靠落地窗那间。房卡是黑色的，别和别人的弄混。' },
          { name: '旁白', text: '黑色卡片落在掌心，比想象中轻。' }
        ]);
      }
    },
    {
      id: 'amb_sky_pod', x: 6042, z: 2540, r: 4.5, label: '钻进 504 的睡眠舱睡一觉', y: 340.9,
      action: function () {
        var C = XF.clock, G = XF.game;
        var hours = (6.83 - C.minutes / 60 + 24) % 24;
        if (hours < 1.2) hours += 24;
        C.advance(hours);
        G.state.satiety = Math.max(0, (G.state.satiety || 60) - 6);
        if (G.autoSave) { try { G.autoSave(); } catch (e) { } }
        say([
          { name: '旁白', text: '遮光帘一拉，整个房间就黑了。睡眠舱的内壁会发出一点点暖光，像有人在旁边点了盏小灯。' },
          { name: '旁白', text: '二十个小时的疲惫终于追上来。' }
        ]);
        toast('在 504 睡到第二天 ' + C.timeStr());
      }
    },
    {
      id: 'amb_sky_lobby', x: 6070, z: 2552, r: 5, label: '在云巅之光的大堂站一会儿', y: 329.2,
      action: function () {
        say([
          { name: '旁白', text: '大堂的地面是一整块会映人的深色石材，脚步声被地毯吃掉一半。' },
          { name: '旁白', text: '整面落地窗外，云在楼的腰部慢慢流过去。' }
        ]);
      }
    },
    {
      id: 'amb_plan_hall', x: 6015, z: 2440, r: 6, label: '在未来规划馆的序厅抬头', y: 329.2,
      action: function () {
        say([
          { name: '旁白', text: '序厅的天花是整片的环形屏，星轨一样的光带从头顶绕过去。' },
          { name: '小方', text: '（这里连空气都是"未来"的味道——说不上来，就是很干净。）', role: 'thought' }
        ]);
      }
    }
  ];
  // ---------- R75：小方上铺躺被窝（正面朝上平躺 + 盖被子 + 睡觉/起床）----------
  var LIE = { on: false, actorX: -561.22, actorY: 6.48, actorZ: 1003.98 };
  function bedStart() {
    var P = XF.player; if (!P || LIE.on) return;
    if (P.animOverride) { toast('现在不方便躺下'); return; }
    LIE.on = true;
    P.inputLocked = true; P.cameraLocked = true;
    if (P.actor) {
      if (P.actor.setPose) P.actor.setPose('lie');
      if (P.actor.shadow) P.actor.shadow.visible = false;
    }
    if (XF.world.homeFx && XF.world.homeFx.bedBlanket) XF.world.homeFx.bedBlanket(true);
    if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('pluck'); } catch (e) { } }
    P.animOverride = function (dt) {
      var A = P.actor; if (!A) return;
      A.group.visible = true;
      A.group.position.set(LIE.actorX, LIE.actorY, LIE.actorZ);
      A.group.rotation.y = 0;
      if (A.pose !== 'lie' && A.setPose) A.setPose('lie');
      if (A.shadow) A.shadow.visible = false;
      A.update(dt, { speed: 0 });
      var cam = XF.engine && XF.engine.camera; if (!cam) return;
      var tt = performance.now() * 0.001;
      cam.position.set(-565.05 + Math.sin(tt * 0.3) * 0.035, 7.72 + Math.sin(tt * 0.23) * 0.022, 1004.35 + Math.sin(tt * 0.19) * 0.03);
      cam.lookAt(LIE.actorX + 0.08, 6.9 + Math.sin(tt * 0.4) * 0.01, LIE.actorZ + 0.45);
      cam.updateMatrixWorld();
    };
    P.camSnap = true;
  }
  function bedStand() {
    var P = XF.player; if (!P || !LIE.on) return;
    LIE.on = false;
    P.animOverride = null;
    if (P.actor) {
      if (P.actor.setPose) P.actor.setPose('idle');
      if (P.actor.shadow) P.actor.shadow.visible = true;
      P.actor.group.position.set(P.x, P.y, P.z);
    }
    if (XF.world.homeFx && XF.world.homeFx.bedBlanket) XF.world.homeFx.bedBlanket(false);
    P.cameraLocked = false; P.camSnap = true; P.inputLocked = false;
  }
  function bedSleepToMorning() {
    var C = XF.clock, G = XF.game;
    var now = C.minutes / 60;
    var hours = (6.83 - now + 24) % 24;
    if (hours < 1.2) hours += 24;
    C.advance(hours);
    G.state.satiety = Math.max(0, (G.state.satiety || 60) - 8);
    sati(0);
    if (G.autoSave) { try { G.autoSave(); } catch (e) { } }
    toast('睡到第二天 ' + C.timeStr() + ' · 精神恢复');
  }
  function bedMenu(first) {
    var P = XF.player, D = XF.ui && XF.ui.dialogue;
    if (!P || !D) return;
    var nodes = [
      {
        name: '旁白',
        text: first ? '你爬上上铺，把自己裹进晒过的暖黄格纹被子里。被角软软地压在肩上，窗外的光落在被面上。'
          : '被窝里暖烘烘的，窗外的光斑在被子上一晃一晃，灰尘在光柱里慢慢飘。',
        opts: [
          { t: '睡到明天早上', goto: 1 },
          { t: '再躺一会儿', goto: 2 },
          { t: '起床', end: true, cb: function () { bedStand(); } }
        ]
      },
      {
        name: '旁白',
        text: '被子有一股晒过的味道。再睁眼时，天已经亮了，窗外有鸟落在阳台栏杆上。楼下传来妈妈开冰箱的声音。',
        cb: function () { bedSleepToMorning(); bedStand(); },
        next: 99
      },
      { name: '小方', text: '（……再躺五分钟，就五分钟。）', role: 'thought' }
    ];
    P.inputLocked = true;
    D.start(nodes, null, null);
    P.cameraLocked = true;
  }
  var LIFE = [
    {
      id: 'life_bed', x: -562.6, z: 1004.9, y: 5.44, r: 2.6, label: '上床躺进被子里',
      action: function () {
        if (LIE.on) { bedMenu(false); return; }
        bedStart();
        if (LIE.on) bedMenu(true);
      }
    },
    {
      id: 'life_sofa', x: -548.8, z: 1001.1, y: 1.0, r: 2.4, label: '在沙发上眯一会儿',
      action: function () {
        var C = XF.clock;
        C.advance(0.75);
        sati(4);
        say([
          { name: '旁白', text: '客厅的窗帘没拉严，一道光正好落在沙发扶手上。你靠着靠垫闭上眼。' },
          { name: '旁白', text: '四十五分钟之后醒来，脖子有点僵，但脑子清爽了些。' }
        ]);
        toast('小憩 45 分钟 · 已到 ' + C.timeStr());
      }
    },
    {
      id: 'life_shower', x: -555.6, z: 992.2, y: 1.0, r: 2.2, label: '冲个澡',
      action: function () {
        var G = XF.game;
        G.setFlag('shower_' + (XF.clock.day || 1), true);
        sati(3);
        say([
          { name: '旁白', text: '热水浇下来的那一秒，肩膀自己就塌下去了。水汽把镜子糊成一片白。' },
          { name: '小方', text: '（今天也算过得去。）', role: 'thought' }
        ]);
      }
    }
  ];

  // 打工：每天每处一次，推进时间 + 拿工资 + 掉饱食（账本由 G.addMoney 自动记账）
  function jobSpot(id, x, z, r, label, hours, pay, title, lines) {
    return {
      id: id, x: x, z: z, r: r, label: label,
      action: function () {
        var G = XF.game, C = XF.clock;
        var key = 'job_' + id + '_d' + (C.day || 1);
        if (G.flag(key)) { toast('今天这份工已经打过了，明天再来'); return; }
        G.setFlag(key, true);
        C.advance(hours);
        G.addMoney(pay, '工资 · ' + title);
        sati(-7);
        var s = G.state.skills || (G.state.skills = {});
        s.social = Math.min(9, (s.social || 1) + 0.03);
        say(lines.concat([{ name: '旁白', text: '干了 ' + hours + ' 小时，工资 ' + pay + ' 方币到账。' }]));
        toast('工资 +' + pay + ' 方币 · 已到 ' + C.timeStr());
      }
    };
  }

  var JOBS = [
    jobSpot('job_conv', -945, 341.6, 3.0, '在便利店打一份班（1.5 小时）', 1.5, 60, '便利店理货',
      [{ name: '店长', text: '关东煮的格子补一下，饮料柜最下层摆齐。收银我来，你管货架。' },
      { name: '旁白', text: '理货、擦柜台、给关东煮加水，时间过得比想象中快。' }]),
    jobSpot('job_seafood', 380, 1152, 3.2, '在海鲜排档端盘子（2 小时）', 2, 80, '排档帮工',
      [{ name: '老板娘', text: '三号桌要两扎啤酒，五号桌的扇贝先上。围裙在门后。' },
      { name: '旁白', text: '炭火的热气混着蒜蓉味扑在脸上，一趟一趟跑下来，后背全湿了。' }]),
    jobSpot('job_canteen', 640, 975, 3.0, '在轨道食堂帮忙（1.5 小时）', 1.5, 70, '食堂窗口',
      [{ name: '档口师傅', text: '海藻煎饼的面糊照这个稠度调，一勺一张，别摊太厚。' },
      { name: '旁白', text: '午休的工人大军来得又急又猛，煎饼铛上一直冒着白汽。' }]),
    jobSpot('job_market', 9969, 9428.4, 2.6, '在丰年惠市理货（1.5 小时）', 1.5, 65, '超市理货',
      [{ name: '领班', text: '年货堆头补满，冷冻柜的货按保质期往前排。手推车收回入口。' },
      { name: '旁白', text: '冷柜的白雾一阵一阵涌出来，手上很快就冻得没知觉了。' }]),
    jobSpot('job_book', 10145.6, 9427.0, 2.6, '在书城帮忙整理书架（1.5 小时）', 1.5, 55, '书城店员',
      [{ name: '店员', text: '二层教材按年级码，畅销榜被翻乱的要重新立起来。' },
      { name: '旁白', text: '整理书架这件事很容易上瘾——不知不觉就把一整排都排齐了。' }])
  ];
  // 内景里的打工点需要带 interior 标记
  JOBS[3].interior = 'fengnian_b1';
  JOBS[4].interior = 'bookshop';

  XF.lifeFill = {
    attach: function () {
      var G = XF.game;
      if (!G || !G.registerInteractable) return 0;
      var n = 0;
      function add(d) {
        if (G.getInteractable(d.id)) return;
        G.registerInteractable({
          id: d.id, x: d.x, z: d.z, r: d.r, y: d.y, label: d.label, action: d.action,
          enabled: d.enabled, interior: d.interior
        });
        n++;
      }
      SPOTS.forEach(add);
      LIFE.forEach(add);
      JOBS.forEach(add);
      // R86：山姆会员商店改接真仓储内景 sams_club（替换 sat_islands.js 里 enterGenericShop 的 12×8.4 通用小店；
      // 不改 sat_islands.js，等它首帧建好 sat_sams_enter 后原地换 action / label / exitPos 高度）
      var samHooked = false;
      function hookSams() {
        if (samHooked) return;
        var it = G.getInteractable('sat_sams_enter');
        if (!it) return;
        samHooked = true;
        it.label = '推开玻璃门 · 进入山姆会员商店（仓储式会员店）';
        it.action = function () {
          var I = XF.world && XF.world.interiors;
          if (I && I.list && I.list.sams_club) {
            I.enter('sams_club');
            if (I.current) I.current.exitPos = { x: it.x, z: it.z, y: 0.74, ry: 0 };
            return;
          }
          if (I && I.enterGenericShop) {
            var info = { name: '山姆会员商店', kind: 'retail', doorX: it.x, doorZ: it.z - 3, ry: Math.PI };
            if (I.enterGenericShop(info)) { if (I.current) I.current.exitPos = { x: it.x, z: it.z, y: 0.74, ry: 0 }; }
          }
        };
      }
      hookSams();
      if (!samHooked && XF.engine && XF.engine.register) {
        XF.engine.register(function () { if (!samHooked) hookSams(); });
      }
      // R86：云端胶囊原先只有一段假对话、连外观都没有；在康岛酒店南侧广场补一座胶囊旅馆门头（白色胶囊舱 + 蓝饰条 + 招牌）
      try {
        var sc = XF.engine && XF.engine.scene;
        if (sc && !window.__capsulePod) {
          window.__capsulePod = true;
          var pg = new THREE.Group(); pg.position.set(-8654, 1.55, 2526); pg.rotation.y = 0.16;
          var mWhite = new THREE.MeshStandardMaterial({ color: 0xf1f4f6, roughness: 0.55, metalness: 0.08 });
          var mBlue = new THREE.MeshStandardMaterial({ color: 0x2a8cc4, roughness: 0.45, metalness: 0.2 });
          var mDark = new THREE.MeshStandardMaterial({ color: 0x1d2a33, roughness: 0.4 });
          var mBase = new THREE.MeshStandardMaterial({ color: 0x8e9aa2, roughness: 0.8 });
          var base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.28, 2.8), mBase); base.position.y = 0.14; base.receiveShadow = true; pg.add(base);
          var pod = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 4.4, 18), mWhite); pod.rotation.z = Math.PI / 2; pod.position.y = 1.44; pod.castShadow = true; pg.add(pod);
          [-2.22, 2.22].forEach(function (ex) {
            var ring = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.07, 8, 20), mBlue); ring.rotation.y = Math.PI / 2; ring.position.set(ex, 1.44, 0); pg.add(ring);
          });
          var win = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), mDark); win.position.set(0, 1.62, 1.13); pg.add(win);
          var winR = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 20), mBlue); winR.position.set(0, 1.62, 1.13); pg.add(winR);
          var door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.7, 0.12), mDark); door.position.set(-1.25, 0.98, 1.16); pg.add(door);
          var tmat = XF.world && XF.world.mats && XF.world.mats.textTexture;
          if (tmat) {
            var tex = tmat('云端胶囊 · CAPSULE HOTEL', { w: 1024, h: 128, bg: '#1c5f9e', fg: '#ffffff', size: 62 });
            var sg = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.56), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: THREE.DoubleSide }));
            sg.position.set(0, 2.86, 1.1); pg.add(sg);
          }
          var legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), mBlue); legL.position.set(-2.0, 2.4, 1.08); pg.add(legL);
          var legR = legL.clone(); legR.position.x = 2.0; pg.add(legR);
          sc.add(pg);
        }
      } catch (ePod) { }
      return n;
    }
  };
})();
