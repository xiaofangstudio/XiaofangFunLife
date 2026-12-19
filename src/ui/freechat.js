/* 小方趣生活 · R12-5 AI 角色自由对话：走到任意角色身边按 E → 打开聊天卡，可点话题或自己打字，角色按人设/情绪/记忆即兴回应 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var FC = { isOpen: false, npcId: null, el: null, _busy: false };
  XF.ui.freechat = FC;
  var mem = {};

  function pick(arr) {
    if (!arr || !arr.length) return '';
    var i = Math.floor(Math.random() * arr.length);
    if (arr.length > 1 && i === arr._last) i = (i + 1) % arr.length;
    arr._last = i; return arr[i];
  }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------------- 公共语料（各角色缺省时回退，保证任何角色都能聊） ----------------
  var SH = {
    greet: ['你好呀，{name}！', '嗨，{name}，今天精神不错嘛。', '来啦？正好，站这儿聊两句。'],
    bye: ['那回头见，路上慢点。', '行，有空再来找我聊。', '拜拜，{name}，注意安全。'],
    thanks: ['跟我还客气什么。', '小事一桩，不用谢。', '嘿嘿，不客气。'],
    praise: ['你就会说好听的，不过我爱听。', '哈哈，被你这么一夸怪不好意思的。', '真的吗？那我今天心情都变好了。'],
    tired: ['累了就歇一会儿，别硬撑着。', '坐下喘口气吧，喝点水。', '辛苦啦，晚上早点睡。'],
    bored: ['要不出去走走？海边风挺舒服的。', '那陪我聊会儿天呗，反正闲着也是闲着。', '去街上转转，说不定能碰到有意思的事。'],
    food: ['说到吃的我就来劲了，方岛好吃的可不少。', '街口那几家店都不错，改天去尝尝。', '你一说我肚子都饿了。'],
    sea: ['海边的风一吹，什么烦心事都没了。', '沙滩上能捡到不少好东西呢，去赶海吧。', '傍晚的海最好看，天边一片橘红。'],
    family: ['一家人在一起，比什么都强。', '你家里人都是热心肠，这我们都知道。', '替我向他们问好啊。'],
    question: ['这个嘛……让我想想。', '你还真问倒我了，哈哈。', '我觉得得看你怎么想，慢慢来不着急。'],
    laugh: ['哈哈，你笑什么，说来听听。', '看你笑得这么开心，我也跟着乐。', '有什么好玩的，跟我讲讲。'],
    fallback: ['「{kw}」啊……有意思，展开说说？', '嗯，我听着呢，然后呢？', '这个我还真没细想过，你怎么看？', '哦？「{kw}」这事我还真头一回听说。', '说起来容易，做起来可能没那么简单。', '哈哈，你真会聊，接着说。']
  };

  // ---------------- 角色人设 ----------------
  var PERSONAS = {
    mom: {
      tag: '妈妈 · 卷发眼镜 · 家里大厨',
      chips: ['👋 妈，我回来了', '🍲 今晚吃什么呀', '🌊 海边今天怎么样', '❤️ 妈你辛苦了', '👋 我先出去一趟'],
      intro: '「{name}来啦？站这儿干嘛，饿不饿？」',
      lines: {
        greet: ['回来啦？快坐下歇歇。', '哎，{name}，今天累不累？', '来，站近点让妈看看，是不是又瘦了？'],
        bye: ['去吧去吧，晚饭前回来啊。', '路上慢点，别在海边玩太晚。', '早点回，妈给你留了汤。'],
        food: ['今晚炖了鱼汤，再炒两个菜，都是你们爱吃的。', '想吃什么跟妈说，冰箱里还有刚买的虾。', '别老在外面买着吃，回家吃口热的。'],
        sea: ['海边风大，出去记得多穿件衣服。', '你妹一放学就往沙滩跑，你也看着她点。', '晚点去海边散步倒是不错，妈也想去。'],
        family: ['你妹馋嘴，你姐稳重，你爸嘴硬心软，你多担待点。', '一家人住在一块儿，平平安安就是福。', '你姐今天回来得早，帮妈喊她下来吃饭。'],
        praise: ['就你嘴甜。', '少灌迷魂汤，去把手洗了。', '嗨，当妈的哪有不操心的时候。'],
        tired: ['累了就躺一会儿，别死撑。', '学习归学习，身体是自己的。', '妈给你煮碗面？'],
        question: ['这事儿啊……妈觉得你自己拿主意就好，别太紧张。', '你问妈，妈也说不准，不过总会有办法的。'],
        fallback: ['「{kw}」？你这孩子脑子里装的东西可真多。', '嗯嗯，妈听着呢。', '慢慢说，别着急。', '回头吃饭的时候细聊。']
      }
    },
    dad: {
      tag: '爸爸 · 寸头眼镜 · 话不多但靠谱',
      chips: ['👋 爸', '🎣 周末去钓鱼吗', '🌊 海边今天怎么样', '🔧 家里有什么要修的吗', '👋 我出去转转'],
      intro: '「嗯，{name}。有事？」',
      lines: {
        greet: ['嗯，来了。', '哦，{name}啊，什么事？', '站这儿干嘛，坐。'],
        bye: ['去吧，注意安全。', '嗯，早点回。', '路上看车。'],
        food: ['你妈做什么吃什么，别挑。', '吃饭了没？没吃赶紧去吃。', '街口那家面馆分量足，可以去。'],
        sea: ['涨潮的时候别往礁石上跑。', '海边的风养人，散散步挺好。', '想钓鱼的话，渔具屋能借竿子。'],
        family: ['你姐随我，话不多但心里有数。', '你妈操心多，你多让着她点。', '你妹还小，有事多看着点。'],
        praise: ['少来这套。', '嗯，还行吧。', '……谢谢。'],
        tired: ['累了就去睡，别熬夜。', '年轻人别逞强，该歇就歇。', '喝口水，缓缓。'],
        question: ['这事你得自己想清楚，我能帮的就说。', '嗯……难办是难办，但不是没法子。', '先把最基本的事做好。'],
        fallback: ['「{kw}」？说说看。', '嗯。', '我想想。', '你妈比我懂这些，问问她去。', '说来听听，别绕弯子。']
      }
    },
    fangjia: {
      tag: '姐姐 · 长发高马尾蓝蝴蝶结 · 嘴上不说心里疼你',
      chips: ['👋 姐', '📚 最近忙什么呢', '🌊 周末去海边吗', '❤️ 姐你今天真好看', '👋 不打扰你了'],
      intro: '「{name}？站在门口挡光了，有话快说。」',
      lines: {
        greet: ['嗯？有事说。', '回来了？', '……你盯着我看干嘛，说事。'],
        bye: ['嗯，去吧。', '别玩太晚。', '回来记得关门。'],
        food: ['我随便吃点就行。你要是做多一份，我也不是不能吃。', '别老吃零食，正餐要吃。', '上次那家咖喱炸鸡饭味道还行。'],
        sea: ['海边去吧，我去看日落。……一个人太安静，你要去就一起。', '风大，带件外套。', '别下深水，浪看着不高，劲儿不小。'],
        family: ['方琪又上楼坐床上了？别管她，她就那样。', '妈操心了半辈子，你多陪陪她。', '玲阅姐？她扎马尾戴眼镜，比我高，人挺爽朗。'],
        praise: ['……你今天嘴怎么这么甜。', '哦。……谢谢。', '怎么突然夸我，是不是又想求我帮忙？'],
        tired: ['累了就早点睡，别学我熬。', '……要不要喝杯热的？', '歇会儿吧，天塌不下来。'],
        question: ['你先把前因后果想明白再来问我。', '嗯……我觉得可以试试，不行再退回来。', '这个啊，我意见是别拖。'],
        fallback: ['「{kw}」……嗯，然后呢。', '我在听。', '说重点。', '说得再具体一点。', '你什么时候对这个也感兴趣了。']
      }
    },
    lingyue: {
      tag: '方方的姐姐 · 马尾眼镜 · 爽朗爱笑',
      chips: ['👋 玲阅姐', '🌊 你们家方方呢', '🍜 方岛有什么好吃的', '✨ 今天也是元气满满', '👋 下次再聊'],
      intro: '「哟，{name}！稀客啊，快过来聊！」',
      lines: {
        greet: ['哟，{name}！今天怎么想起找我啦？', '哈哈，来啦来啦！', '来来来，站这边，海里风景好。'],
        bye: ['行，回去路上小心！', '拜拜啦，下次带方方一起找你玩！', '走啦？回头见！'],
        food: ['方岛好吃的我都摸清了，你要问哪家？', '嘿嘿，我最近迷上那边的糖水了。', '别说了，我减肥呢……明天再说。'],
        sea: ['我天天看海都看不腻，早上潮落的时候最好玩。', '去赶海啊！带个小桶能捡半桶贝壳。', '海风一吹，感觉整个人都活过来了。'],
        family: ['方方那丫头啊，一天到晚闲不住。', '你们家方琪也挺逗的，俩小孩能玩到一块去。', '你姐方佳我见过，那个蓝蝴蝶结挺别致的。'],
        praise: ['哈哈哈哈，这话我爱听！', '你也不赖嘛！', '别夸了别夸了，脸都要红了。'],
        tired: ['累啦？走，坐着吹吹海风就好了。', '谁欺负你了？告诉我。', '辛苦了辛苦了，好好歇一下。'],
        question: ['这题我会！……让我组织下语言。', '你别说，还真挺有意思的。', '我看看啊……我觉得行。'],
        fallback: ['「{kw}」哈哈，你怎么想到这个的？', '然后呢然后呢？', '哇，真的假的！', '听你这么说我也来兴趣了。']
      }
    },
    fangqi: {
      tag: '妹妹 · 馋嘴小跟屁虫 · 下铺',
      chips: ['👋 方琪', '🍬 想不想吃零食', '🌊 海边去不去', '❤️ 方琪最可爱了', '👋 我先走啦'],
      intro: '「哥哥！你来找我玩吗？」',
      lines: {
        greet: ['哥哥！嘿嘿，你是不是又给我带好吃的了？', '哥哥你来啦！我在家都快发霉了！', '哼，现在才来找我。'],
        bye: ['啊？这就走啦……那你记得早点回来！', '拜拜哥哥！不要忘记我哦！', '走之前，先告诉我你包里有什么吃的。'],
        food: [' coconut！椰子水！冰的最好喝！', '妈妈做的鱼丸我能吃十碗！', '哥哥你有零食吗？就一口，我保证就一口。'],
        sea: ['去海边去海边！我要捡一堆贝壳回来串项链！', '螃蟹跑得好快，我夹不到……哥哥你帮我夹嘛。', '海水凉凉的，脚丫踩上去超级舒服！'],
        family: ['姐姐在上铺理衣服，我在下铺画画，我们的房间……才不告诉你呢！', '妈妈今天卷发扎得可好看了。', '爸爸话好少，但是他偷偷给我买过糖哦。'],
        praise: ['嘿嘿嘿，哥哥你也是！', '真的吗真的吗？那今天我要多吃一个冰淇淋！', '我本来就可爱呀！'],
        tired: ['哥哥你累啦？我给你捶捶背！', '那我们去沙发躺一下嘛。', '累了就要喝椰子水补充能量！'],
        question: ['唔……我要想一想……想不出来！', '哥哥先告诉我你选哪个！', '这个嘛，我觉得开心的那个答案最好！'],
        fallback: ['「{kw}」？那是什么，好吃吗？', '哥哥你好厉害，这都知道！', '然后呢然后呢？', '我要回去画在本子上！', '哼，那我就勉强听你讲完吧。']
      }
    },
    fangfang: {
      tag: '方方 · 隔壁家的开心果 · 小孩儿',
      chips: ['👋 方方', '🚝 带我去坐空铁', '🌊 我们去海边玩吧', '✨ 方方今天也很精神', '👋 我回家啦'],
      intro: '「{name}哥！方琪呢？她怎么没一起来！」',
      lines: {
        greet: ['{name}哥！方琪呢？', '嘿嘿，你来啦！', '正好正好，我无聊死了！'],
        bye: ['啊，这就走啦？那方琪来了让她找我！', '拜拜！下次带我一起出去玩！', '慢走啊，我回头去找方琪玩！'],
        food: ['我姐不让我吃太多零食，你千万别告诉她！', '方岛糖水铺的蛋糕超好吃的，你试过没？', '方琪说椰子水最好喝，我觉得是冰淇淋！'],
        sea: ['去海边！我要抓螃蟹，还要捡最大的贝壳！', '沙滩上有个小螃蟹，我追了它三条街！', '我姐说浪大的时候不能下水，不然要打屁股的。'],
        family: ['我姐叫玲阅，她对我可好了，就是爱管我。', '方琪是我最好的朋友！她说她哥哥最好了！', '你们家方佳姐姐好酷啊，都不怎么笑的。'],
        praise: ['嘻嘻，那当然！', '你也超级好！', '我要把这句话告诉我姐！'],
        tired: ['累了？那我们坐台阶上歇会儿！', '我给你讲个笑话吧，很好笑的！', '我陪你！'],
        question: ['嗯……这个老师还没教过！', '我先问问方琪！', '我猜是……不对，还是你告诉我吧。'],
        fallback: ['「{kw}」？哇，好酷！', '然后呢然后呢！', '真的假的？我要告诉方琪！', '哈哈，你好有意思！']
      }
    },
    clerk: {
      tag: '便利店店员小岚',
      chips: ['👋 你好', '🛒 最近有什么新品', '🍙 推荐个好吃的', '✨ 你今天很精神', '👋 我去逛逛'],
      intro: '「欢迎光临～有什么想聊的尽管问！」',
      lines: {
        greet: ['欢迎光临～今天想聊点什么？', '嗨！又见面啦。', '你好呀，今天是来买东西还是聊天？'],
        bye: ['慢走，欢迎下次光临～', '拜拜，路上小心！', '记得常来呀～'],
        food: ['新到的鱼丸饭团卖得最好，要不要试试？', '冰柜最里面的椰子水今天刚补货。'],
        question: ['这个我熟！收银台这边的都能给你讲明白。', '嗯……我看下啊，应该是可以的。'],
        fallback: ['「{kw}」是吧，我记下啦。', '嗯嗯，然后呢？', '这个我还真不太清楚，不过可以帮你打听打听。']
      }
    },
    teacher: {
      tag: '林老师 · 方岛学校',
      chips: ['👋 老师好', '📖 最近学什么呢', '✨ 老师辛苦了', '❓ 想请教一个问题', '👋 老师再见'],
      intro: '「是{name}啊，有什么事吗？」',
      lines: {
        greet: ['你好，{name}。今天状态不错。', '是{name}啊，说来听听。'],
        bye: ['去吧，路上当心。', '再见，课业上有问题随时来问。'],
        question: ['这个问题问得好，独立思考比标准答案更重要。', '你可以先说说你的想法，我再帮你参谋参谋。'],
        fallback: ['「{kw}」……这倒是个值得琢磨的问题。', '嗯，继续。', '有意思，展开讲讲？']
      }
    },
    boss: {
      tag: '比多饭老板 · 咖喱炸鸡饭一绝',
      chips: ['👋 老板好', '🍛 来一份招牌咖喱炸鸡饭', '✨ 生意兴隆', '👋 我先走了'],
      intro: '「哎哟，{name}来啦！今天吃点什么？」',
      lines: {
        greet: ['哎哟，{name}来啦！随便坐随便坐。', '来啦？今天气色不错！'],
        bye: ['慢走啊！下次再来！', '好吃常来啊！'],
        food: ['我们家咖喱炸鸡饭是招牌，量足管饱！', '鱼丸面也是今早现打的，保证新鲜。'],
        fallback: ['「{kw}」？哈哈，你这小年轻懂得真多。', '嗯，有道理有道理。', '我读书少，你多说点。']
      }
    },
    shopkeeper: {
      tag: '手机店老板 · 什么都能修',
      chips: ['👋 老板', '📱 手机有点卡怎么办', '✨ 生意兴隆', '👋 回头再来'],
      intro: '「哟，{name}，手机用着还行吧？」',
      lines: {
        greet: ['哟，{name}，手机用着还行吧？', '来了？有活儿还是唠嗑？'],
        bye: ['慢走，有问题随时来！', '回头见！'],
        question: ['这毛病我见多了，你拿来我帮你看看。', '先别急，多半是后台开太多东西了。'],
        fallback: ['「{kw}」？这个我熟！', '嗯嗯，然后呢？', '你说得有道理。']
      }
    },
    staff: {
      tag: '车站工作人员',
      chips: ['👋 你好', '🚝 下一班车什么时候来', '✨ 辛苦了', '👋 再见'],
      intro: '「您好，请问需要什么帮助？」',
      lines: {
        greet: ['您好，请问需要什么帮助？', '您好，今天乘车还是接人？'],
        bye: ['再见，祝您一路顺利。', '请拿好随身物品。'],
        question: ['您可以去站内服务中心，或看站台时刻表。', '这个问题我帮您确认一下。'],
        fallback: ['「{kw}」明白，我记下了。', '好的，我了解了。']
      }
    },
    residents: [
      {
        tag: '方岛热心阿姨',
        chips: ['👋 阿姨好', '🌊 这边到海边远吗', '🍜 附近哪家店好吃', '✨ 阿姨真精神', '👋 再见'],
        intro: '「哎，{name}是吧？吃过饭没有啊？」',
        lines: {
          greet: ['哎，{name}是吧？吃过饭没有啊？', '你好你好，出来转转啊？'],
          food: ['往前走两条街那家面馆，量足味道好！', '买东西去巷口那家杂货铺，老板人实在。'],
          sea: ['沿着这条街一直走就到海边了，晚上海风可凉快。', '赶海得称潮水，退潮的时候去，能捡着不少。'],
          family: ['你们家方琪又长个儿了吧？有空带来让阿姨看看。'],
          fallback: ['「{kw}」啊，这事儿阿姨还真知道点。', '嗯嗯，你接着说。', '现在的年轻人啊，真会想。']
        }
      },
      {
        tag: '方岛钓鱼大叔',
        chips: ['👋 大叔好', '🎣 今天钓鱼了吗', '🌊 哪个位置好钓', '✨ 大叔真厉害', '👋 再见'],
        intro: '「小伙子，钓鱼不？站这儿晒晒太阳也行。」',
        lines: {
          greet: ['小伙子，钓鱼不？', '哟，新面孔啊，来方岛玩的？'],
          sea: ['码头那边水深，鱼大。沙滩边上适合钓小鱼，解解闷。', '今天风小，适合出竿。'],
          food: ['钓鱼的人不挑嘴，能填肚子就行。'],
          fallback: ['「{kw}」？嘿，有意思。', '嗯，你懂行。', '慢慢来吧。']
        }
      },
      {
        tag: '方岛学生',
        chips: ['👋 你好', '📚 今天有作业吗', '🌊 放学去海边吗', '✨ 加油', '👋 拜拜'],
        intro: '「嗨！你也是方岛的？」',
        lines: {
          greet: ['嗨！你也是方岛的？', '诶，你好呀！'],
          bye: ['拜拜！下次一起去海边！', '那我先走啦，我妈喊我回家吃饭了。'],
          family: ['方琪是你妹妹吧？她在班上可活泼了！', '方方今天又跑出去玩了吧？'],
          fallback: ['「{kw}」哈哈，我们班上也聊过这个！', '然后呢？', '真的嘛！']
        }
      }
    ]
  };

  var DEFAULT_CHIPS = ['👋 打个招呼', '🌊 海边今天怎么样', '🍜 最近有什么好吃的', '✨ 夸夸TA', '👋 我先走啦'];
  var CHIP_SAY = { '👋 打个招呼': '你好呀！', '🌊 海边今天怎么样': '最近去海边了吗？', '🍜 最近有什么好吃的': '最近有什么好吃的推荐吗？', '✨ 夸夸TA': '你今天看起来真精神！', '👋 我先走啦': '我先走啦，回头再聊！' };
  function chipSay(c) {
    if (CHIP_SAY[c]) return CHIP_SAY[c];
    return c.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '').replace(/[？?！!。]+$/, '') + '？';
  }

  function personaFor(npcId) {
    var rec = XF.actors && XF.actors.npc && XF.actors.npc.get(npcId);
    var nm = (rec && rec.actor && rec.actor.name) || '';
    var key = npcId + ' ' + nm;
    if (/mom|妈/.test(key)) return PERSONAS.mom;
    if (/dad|爸/.test(key)) return PERSONAS.dad;
    if (/fangjia|方佳/.test(key)) return PERSONAS.fangjia;
    if (/lingyue|玲阅/.test(key)) return PERSONAS.lingyue;
    if (/fangqi|方琪/.test(key)) return PERSONAS.fangqi;
    if (/fangfang|方方/.test(key)) return PERSONAS.fangfang;
    if (/teacher|老师/.test(key)) return PERSONAS.teacher;
    if (/biduoboss|老板/.test(key)) return PERSONAS.boss;
    if (/shopkeeper/.test(key)) return PERSONAS.shopkeeper;
    if (/clerk|店员|小岚/.test(key)) return PERSONAS.clerk;
    if (/inspector|检票/.test(key)) return PERSONAS.staff;
    var h = 0; for (var i = 0; i < npcId.length; i++) h = (h * 31 + npcId.charCodeAt(i)) % 997;
    return PERSONAS.residents[h % PERSONAS.residents.length];
  }
  function npcName(npcId) {
    var rec = XF.actors && XF.actors.npc && XF.actors.npc.get(npcId);
    if (rec && rec.actor && rec.actor.name) return rec.actor.name;
    var p = XF.data && XF.data.npc && XF.data.npc.byId && XF.data.npc.byId(npcId);
    return (p && p.name) || '方岛居民';
  }

  function classify(t) {
    if (/^(你好|您好|嗨|hi|hello|哈喽|早上好|早|上午好|下午好|晚上好|在吗|在不在)/i.test(t)) return 'greet';
    if (/(再见|拜拜|走了|回头见|下次聊|先走|不打扰|我先回)/.test(t)) return 'bye';
    if (/(你是谁|叫什么|名字)/.test(t)) return 'who';
    if (/(谢谢|感谢|多谢|辛苦了)/.test(t)) return 'thanks';
    if (/(好看|可爱|漂亮|帅|厉害|真棒|喜欢|爱你|最好了|真精神|元气满满|加油)/.test(t)) return 'praise';
    if (/(累|困|疲惫|辛苦|加班|难受|不舒服|烦)/.test(t)) return 'tired';
    if (/(无聊|没意思|干嘛|干什么|玩什么)/.test(t)) return 'bored';
    if (/(吃|饿|饭|好吃|早餐|午饭|晚饭|夜宵|零食|水果|奶茶|咖啡|面|粉|鱼丸|椰子|咖喱|炸鸡|蛋糕|糖水)/.test(t)) return 'food';
    if (/(海|沙滩|赶海|钓鱼|贝壳|螃蟹|浪|潮|日出|日落|海风)/.test(t)) return 'sea';
    if (/(妈|爸|姐|妹|方琪|方佳|玲阅|方方|家里|家人)/.test(t)) return 'family';
    if (/([?？]|吗|呢|怎么|为什么|啥|什么|哪|谁|能不能|要不要|好不好|是不是|多少|几)/.test(t)) return 'question';
    if (/(哈|笑|呵呵|嘻嘻|嘿嘿)/.test(t)) return 'laugh';
    return 'fallback';
  }

  function reply(npcId, text) {
    var per = personaFor(npcId);
    var m = mem[npcId] || (mem[npcId] = { turns: 0, kw: {}, last: '' });
    var intent = classify(text);
    var clean = text.replace(/[\s,，。.!！?？~～、…]/g, '');
    var kw = clean.length > 10 ? clean.slice(0, 10) : clean;
    if (kw.length >= 2) m.kw[kw] = (m.kw[kw] || 0) + 1;
    if (intent === 'who') {
      var nm = per.tag || '方岛居民';
      return '「我？' + nm + '啊。怎么突然问这个，哈哈。」';
    }
    var arr = per.lines && per.lines[intent] ? per.lines[intent] : (SH[intent] || SH.fallback);
    var out = pick(arr);
    if (intent === 'fallback') {
      if (kw.length >= 2 && kw.length <= 6 && /\{kw\}/.test(out)) out = out.replace(/\{kw\}/g, kw);
      else out = out.replace(/\{kw\}/g, '这个');
    }
    out = out.replace(/\{name\}/g, '小方').replace(/\{kw\}/g, kw || '这个');
    // 记忆触发的即兴追问：同一句话被说到第 2 次 / 连续聊了 3 轮以上偶尔反问
    for (var k in m.kw) { if (m.kw[k] === 2 && k.length >= 2 && Math.random() < 0.55) { out += '\n（你刚才又提到「' + k + '」，是不是有什么心事？）'; break; } }
    if (m.turns >= 2 && Math.random() < 0.2) {
      var ask = ['对了，你最近过得怎么样？', '你呢，你怎么看？', '今天怎么想起来找我聊这个？', '再说说你的事吧，我挺想听的。'];
      if (intent !== 'bye' && intent !== 'greet') out += pick(ask);
    }
    m.turns++; m.last = intent;
    return out;
  }

  // ---------------- 界面 ----------------
  FC.init = function () {
    var ui = document.getElementById('ui'); if (!ui || FC.el) return;
    var d = document.createElement('div'); d.id = 'freeChat';
    d.innerHTML = '<div class="fc-card">' +
      '<div class="fc-head"><div class="fc-ava">🙂</div><div class="fc-who"><div class="fc-name"></div><div class="fc-tag"></div></div><div class="fc-lv"><span class="fc-lv-t">初识</span><i><b></b></i></div><button class="fc-x" aria-label="关闭">✕</button></div>' +
      '<div class="fc-log"></div>' +
      '<div class="fc-typing"><i></i><i></i><i></i></div>' +
      '<div class="fc-chips"></div>' +
      '<div class="fc-input"><input type="text" maxlength="60" placeholder="想说什么都可以，按回车发送…" autocomplete="off"><button class="fc-send">发送</button></div>' +
      '</div>';
    ui.appendChild(d);
    FC.el = d;
    FC.card = d.querySelector('.fc-card');
    FC.logEl = d.querySelector('.fc-log');
    FC.chipsEl = d.querySelector('.fc-chips');
    FC.typingEl = d.querySelector('.fc-typing');
    FC.inputEl = d.querySelector('.fc-input input');
    FC.nameEl = d.querySelector('.fc-name');
    FC.tagEl = d.querySelector('.fc-tag');
    FC.lvBar = d.querySelector('.fc-lv b');
    FC.lvTxt = d.querySelector('.fc-lv-t');
    d.querySelector('.fc-x').addEventListener('click', function () { FC.close(); });
    d.querySelector('.fc-send').addEventListener('click', function () { FC.send(FC.inputEl.value); });
    FC.inputEl.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); FC.send(FC.inputEl.value); }
      else if (e.code === 'Escape') { e.preventDefault(); FC.close(); }
    });
    FC.inputEl.addEventListener('keyup', function (e) { e.stopPropagation(); });
    d.addEventListener('click', function (e) { if (e.target === d) FC.close(); });
  };

  FC.chatLine = function (who, text, me) {
    var row = document.createElement('div'); row.className = 'fc-row ' + (me ? 'me' : 'them');
    var b = document.createElement('div'); b.className = 'fc-bub'; b.textContent = text;
    row.appendChild(b); FC.logEl.appendChild(row);
    FC.logEl.scrollTop = FC.logEl.scrollHeight;
    return row;
  };

  function levelOf(npcId) {
    var n = 0;
    try { n = (XF.game.state.flags['fc_turns_' + npcId] || 0); } catch (e) { }
    return n;
  }
  function refreshLv(npcId) {
    var n = levelOf(npcId);
    var pct = Math.min(100, Math.round((n % 6) / 6 * 100));
    FC.lvBar.style.width = (n ? Math.max(12, pct) : 0) + '%';
    FC.lvTxt.textContent = n < 3 ? '初识' : n < 8 ? '熟络' : n < 16 ? '老朋友' : '无话不谈';
  }

  FC.open = function (npcId) {
    if (FC.isOpen) FC.close();
    FC.init(); if (!FC.el) return;
    var rec = XF.actors && XF.actors.npc && XF.actors.npc.get(npcId);
    if (!rec) return;
    FC.isOpen = true; FC.npcId = npcId; FC._busy = false;
    var per = personaFor(npcId);
    var nm = npcName(npcId);
    FC.per = per;
    FC.nameEl.textContent = nm;
    FC.tagEl.textContent = per.tag || '方岛居民';
    FC.el.querySelector('.fc-ava').textContent = (per.ava || (nm || '人').slice(0, 1));
    FC.logEl.innerHTML = '';
    FC.typingEl.classList.remove('on');
    // 开场白（按熟络度）
    var n = levelOf(npcId);
    var intro = (per.intro || '「你好，{name}。」').replace(/\{name\}/g, '小方');
    if (n >= 8) intro = '「又来啦？聊上瘾了吧，坐坐坐。」';
    FC.chatLine(nm, intro, false);
    // 话题胶囊
    var chips = per.chips || DEFAULT_CHIPS;
    FC.chipsEl.innerHTML = '';
    chips.forEach(function (c) {
      var b = document.createElement('button'); b.className = 'fc-chip'; b.textContent = c;
      b.addEventListener('click', function () { FC.send(chipSay(c)); });
      FC.chipsEl.appendChild(b);
    });
    FC.inputEl.value = '';
    refreshLv(npcId);
    FC.el.classList.add('on');
    requestAnimationFrame(function () { FC.el.classList.add('in'); });
    // 镜头与输入
    try { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); } catch (e) { }
    if (XF.player) { XF.player.inputLocked = true; XF.player.cameraLocked = false; XF.player.vx = 0; XF.player.vz = 0; }
    if (XF.actors && XF.actors.npc) XF.actors.npc.facePlayer(npcId);
    if (rec.actor && rec.actor.say) { try { rec.actor.say(); } catch (e) { } }
    if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('ui'); } catch (e) { } }
    var self = FC;
    setTimeout(function () { if (self.isOpen) { try { self.inputEl.focus({ preventScroll: true }); } catch (e) { } } }, 240);
  };

  FC.send = function (text) {
    if (!FC.isOpen || FC._busy) return;
    text = (text || '').trim(); if (!text) return;
    FC.inputEl.value = '';
    FC.chatLine('小方', text, true);
    if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('type'); } catch (e) { } }
    FC._busy = true;
    FC.typingEl.classList.add('on');
    FC.logEl.scrollTop = FC.logEl.scrollHeight;
    var npcId = FC.npcId;
    // 记录回合数
    try {
      var f = 'fc_turns_' + npcId;
      XF.game.setFlag(f, (XF.game.state.flags[f] || 0) + 1);
    } catch (e) { }
    setTimeout(function () {
      if (!FC.isOpen || FC.npcId !== npcId) { FC._busy = false; FC.typingEl.classList.remove('on'); return; }
      var rec = XF.actors && XF.actors.npc && XF.actors.npc.get(npcId);
      var out;
      try { out = reply(npcId, text); } catch (e) { out = '嗯……我刚才走神了，你再说一遍？'; }
      FC.typingEl.classList.remove('on');
      var row = FC.chatLine(npcName(npcId), out, false);
      row.classList.add('pop');
      FC._busy = false;
      refreshLv(npcId);
      if (rec) {
        if (rec.actor && rec.actor.say) { try { rec.actor.say(); } catch (e) { } }
        if (XF.actors.npc.facePlayer) { try { XF.actors.npc.facePlayer(npcId); } catch (e) { } }
      }
      if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('ui'); } catch (e) { } }
    }, 420 + Math.min(600, text.length * 22));
  };

  FC.close = function () {
    if (!FC.isOpen) return;
    FC.isOpen = false; FC._busy = false;
    if (FC.el) { FC.el.classList.remove('on'); FC.el.classList.remove('in'); }
    if (XF.player) { XF.player.inputLocked = false; }
    if (FC.inputEl) { try { FC.inputEl.blur(); } catch (e) { } }
    FC.npcId = null;
    if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('ui'); } catch (e) { } }
  };

  // ---------------- 挂到所有 NPC 身上 ----------------
  FC._attach = function (rec) {
    if (!rec || rec._fc || rec.id === 'cat_q' || /^cat/.test(rec.id || '')) return;
    if (!XF.game || !XF.game.registerInteractable || XF.game.getInteractable('fc_talk_' + rec.id)) return;
    rec._fc = true;
    var nm = (rec.actor && rec.actor.name) || '路人';
    XF.game.registerInteractable({
      id: 'fc_talk_' + rec.id, npcId: rec.id, r: 2.6, label: '和' + nm + '随意聊聊',
      getPos: function () { return { x: rec.x, y: rec.y, z: rec.z }; },
      action: function () { FC.open(rec.id); }
    });
  };
  FC.attachAll = function () {
    var N = XF.actors && XF.actors.npc; if (!N) return;
    for (var i = 0; i < N.all.length; i++) FC._attach(N.all[i]);
    if (!N._fcHooked && N.spawn) {
      N._fcHooked = true;
      var orig = N.spawn;
      N.spawn = function () { var r = orig.apply(N, arguments); try { FC._attach(r); } catch (e) { } return r; };
    }
  };
  FC.reply = reply; FC.personaFor = personaFor; FC.classify = classify;
})();