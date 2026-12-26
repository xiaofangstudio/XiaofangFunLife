/* 小方趣生活 · 角色档案（依据 README 4.2 / 4.5 与小说原文）
 * 铁律：方族全员蓝色（四层：亮青蓝 #3cdbf5 / 中蓝 #58b6e6 / 深蓝 #3f92cc / 更深蓝 #3379b0）R15 整体提亮一档
 *       无手臂无腿，手是悬浮立方体；只有胶囊眼，无嘴鼻耳眉。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.data = XF.data || {};

  var BLUE = { light: 0x3cdbf5, mid: 0x58b6e6, deep: 0x3f92cc, deeper: 0x4a9ed2 };

  var npcs = {
    xiaofang: {
      id: 'xiaofang', name: '小方', full: '刘小方', color: BLUE.light, hair: 'none', hairColor: 0x1b9fbf,
      accessories: [], outfit: 0xf2f5f7, outfitStyle: 'casual', backpack: true, height: 1.0, eye: 'capsule',
      idle: ['scratch', 'lookhand', 'tiptoe', 'yawn'], voice: '少年音，谨慎又好奇',
      bio: '12 岁，刚从天空王国搬到方岛。编程爱好者，爱背那个洗得发白的旧背包。'
    },
    fangqi: {
      id: 'fangqi', name: '方琪', full: '刘方琪', color: BLUE.light, hair: 'none', hairColor: 0x1b9fbf,
      accessories: ['bow_pink'], outfit: 0xffd6e4, outfitStyle: 'child', height: 0.72, eye: 'capsule',
      idle: ['hop', 'tug', 'lookup'], voice: '六岁小姑娘，脆生生，一天能问一百个为什么',
      bio: '6 岁妹妹。粉色大蝴蝶结永动机，爱椰子水、爱拍照。'
    },
    fangjia: {
      id: 'fangjia', name: '方佳', full: '刘方佳', color: BLUE.mid, hair: 'ponytail', hairColor: 0x9a6f47,
      accessories: ['ribbon_darkblue'], outfit: 0xdfe5e8, outfitStyle: 'jacket', height: 1.12, eye: 'capsule',
      idle: ['phone', 'hair', 'call'], voice: '冷静，带点调侃',
      bio: '23 岁姐姐。生物向学霸，冷静能干，驾技灾难现场制造者，楼梯下藏着一间秘密基地。'
    },
    lingyue: {
      id: 'lingyue', name: '玲阅', full: '周玲阅', color: BLUE.mid, hair: 'twintails', hairColor: 0x113a5a,
      accessories: ['hairpin_green', 'glasses'], outfit: 0xeef0e6, outfitStyle: 'sweater', height: 1.1, eye: 'capsule',
      idle: ['book', 'glasses', 'hairpin'], voice: '温柔书卷气',
      bio: '方方的姐姐，大学生。温柔、书卷气、厨艺毁灭者，舞姿却很好。'
    },
    mom: {
      id: 'mom', name: '妈妈', full: '周方零', color: BLUE.mid, hair: 'curly', hairColor: 0x0f3453,
      accessories: ['glasses'], outfit: 0xf0e6d8, outfitStyle: 'casual', height: 1.1, eye: 'capsule',
      idle: ['hair', 'lookback', 'smile'], voice: '务实温柔',
      bio: '小方妈妈。掌管厨房与零花钱审批，务实温柔。'
    },
    dad: {
      id: 'dad', name: '爸爸', full: '刘方伟', color: BLUE.deep, hair: 'buzz', hairColor: 0x0b273d,
      accessories: ['glasses'], outfit: 0xf4f6f8, outfitStyle: 'labcoat', height: 1.16, eye: 'capsule',
      idle: ['glasses', 'wheel', 'mirror'], voice: '沉稳少言',
      bio: '小方爸爸。工程师，参与过方岛之眼和能源站的设计，沉默但靠谱。'
    },
    fangfang: {
      // R35：小说里的方方是「深色小方」——深蓝身体、无头发、不穿衣服。
      // 这是 R20「方族全员浅蓝」的唯一例外，用 darkBody 显式标记，身体色不会被自动提亮。
      id: 'fangfang', name: '方方', full: '周方方', color: 0x1a5f8c, darkBody: true, hair: 'none', hairColor: 0x0f4467,
      accessories: [], outfit: null, outfitStyle: null, height: 1.0, eye: 'capsule',
      idle: ['arms', 'legshake', 'lookup'], voice: '精力过剩，点子王',
      bio: '死党邻居，硬件天才 + 吃货 + 点子王。看到电子垃圾眼睛会发光。深色小方，没头发也不穿衣服。'
    },
    fangfang_dad: {
      id: 'fangfang_dad', name: '陈叔叔', full: '陈立铭', color: BLUE.deeper, hair: 'short', hairColor: 0x0f4467,
      accessories: [], outfit: 0xffffff, outfitStyle: 'tee', height: 1.15, eye: 'capsule',
      idle: ['arms', 'stretch'], voice: '爽朗', bio: '方方爸爸，新材料实验室工程师。'
    },
    fangfang_mom: {
      id: 'fangfang_mom', name: '周阿姨', full: '周丽', color: BLUE.deeper, hair: 'bun', hairColor: 0x0f4467,
      accessories: [], outfit: 0xe8e2f2, outfitStyle: 'casual', height: 1.08, eye: 'capsule',
      idle: ['basket', 'smile'], voice: '热情', bio: '方方妈妈，会烤好吃的方岛卷。'
    },
    teacher: {
      id: 'teacher', name: '林老师', full: '林老师', color: BLUE.deep, hair: 'bun', hairColor: 0x14557f,
      accessories: ['glasses'], outfit: 0xd9e6ee, outfitStyle: 'jacket', height: 1.14, eye: 'capsule',
      idle: ['book', 'glasses'], voice: '温和但有力', bio: '五年级班主任，教语文。'
    },
    shopkeeper: {
      id: 'shopkeeper', name: '店员姐姐', full: '便利店店员', color: BLUE.mid, hair: 'ponytail', hairColor: 0x1f6fa8,
      accessories: ['apron_green'], outfit: 0xe6f4ea, outfitStyle: 'apron', height: 1.06, eye: 'capsule',
      idle: ['phone', 'smile'], voice: '热情', bio: '便利店收银台，认识社区里每个小孩。'
    },
    biduoboss: {
      id: 'biduoboss', name: '比多饭老板', full: '阿比', color: BLUE.deep, hair: 'short', hairColor: 0x14557f,
      accessories: ['apron_white'], outfit: 0xf3efe6, outfitStyle: 'apron', height: 1.12, eye: 'capsule',
      idle: ['arms', 'wipe'], voice: '大嗓门', bio: '比多饭老板，咖喱炸鸡饭一绝。'
    },
    doctor: {
      id: 'doctor', name: '苏明医生', full: '苏明', color: BLUE.mid, hair: 'short', hairColor: 0x1f6fa8,
      accessories: ['glasses', 'labcoat_white'], outfit: 0xf6f8fa, outfitStyle: 'labcoat', height: 1.12, eye: 'capsule',
      idle: ['glasses', 'smile'], voice: '温和', bio: '雪山救援军医，说话温温和和，擅长在闲聊里帮人松开心里的结。'
    },
    wang: {
      id: 'wang', name: '王大爷', full: '豆腐王', color: BLUE.deep, hair: 'none', hairColor: 0x0f4467,
      accessories: ['cap_grey', 'apron_white'], outfit: 0xe9e4d8, outfitStyle: 'apron', height: 1.04, eye: 'squint',
      idle: ['arms', 'smile'], voice: '乐呵呵', bio: '臭豆腐摊主，方岛人称「豆腐王」。'
    },
    xiaoya: {
      id: 'xiaoya', name: '小雅', full: '小雅', color: BLUE.mid, hair: 'bun', hairColor: 0x1f6fa8,
      accessories: ['hairpin_yellow'], outfit: 0xfff0d2, outfitStyle: 'child', height: 0.78, eye: 'capsule',
      idle: ['hop', 'sticker'], voice: '软萌', bio: '方琪的好朋友，随身带贴纸。'
    },
    // —— 天空王国新城 ——
    wangtao: {
      id: 'wangtao', name: '王涛', full: '王涛', color: BLUE.deep, hair: 'short', hairColor: 0x0f3453,
      accessories: ['cap_grey'], outfit: 0x3d9fd4, outfitStyle: 'tee', height: 1.06, eye: 'happy',
      idle: ['arms', 'look'], voice: '嗓门大，爱起哄', bio: '研学团同学，体育委员，到哪儿都要摸一把。'
    },
    xiaozhang: {
      id: 'xiaozhang', name: '小张', full: '张一鸣', color: BLUE.mid, hair: 'sidepart', hairColor: 0x113a5a,
      accessories: ['glasses'], outfit: 0xe8eef3, outfitStyle: 'sweater', height: 1.0, eye: 'squint',
      idle: ['phone', 'book'], voice: '说话轻轻的', bio: '研学团同学，走到哪儿都在记笔记。'
    },
    clerk: {
      id: 'clerk', name: '店员小岚', full: '小岚', color: BLUE.mid, hair: 'ponytail', hairColor: 0x1f6fa8,
      accessories: ['apron_green'], outfit: 0xe6f4ea, outfitStyle: 'apron', height: 1.04, eye: 'smile',
      idle: ['smile', 'phone'], voice: '利落', bio: '新城枢纽站便利店店员，手速快，记得每位熟客。'
    },
    giftclerk: {
      id: 'giftclerk', name: '纪念品店员', full: '阿绫', color: BLUE.light, hair: 'twintails', hairColor: 0x1b9fbf,
      accessories: ['hairpin_yellow', 'apron_white'], outfit: 0xffe2b8, outfitStyle: 'apron', height: 1.02, eye: 'happy',
      idle: ['smile', 'sticker'], voice: '甜', bio: '新生纪纪念品店店员，会给每样东西讲一段故事。'
    },
    hotelclerk: {
      id: 'hotelclerk', name: '酒店前台', full: '前台', color: BLUE.mid, hair: 'bun', hairColor: 0x14557f,
      accessories: ['glasses', 'apron_white'], outfit: 0xf2f5f7, outfitStyle: 'jacket', height: 1.08, eye: 'smile',
      idle: ['smile', 'phone'], voice: '标准又温柔', bio: '云巅之光酒店前台，夜班，永远精神。'
    },
    guide: {
      id: 'guide', name: '讲解员', full: '讲解员', color: BLUE.deep, hair: 'ponytail', hairColor: 0x1f6fa8,
      accessories: ['ribbon_darkblue', 'glasses'], outfit: 0xd9e6ee, outfitStyle: 'jacket', height: 1.1, eye: 'capsule',
      idle: ['book', 'smile'], voice: '娓娓道来', bio: '新生纪纪念馆讲解员，能把一段灾难讲得像一声很轻的叹息。'
    },
    skystaff: {
      id: 'skystaff', name: '站务员', full: '站务员', color: BLUE.deep, hair: 'short', hairColor: 0x0f3453,
      accessories: ['cap_grey'], outfit: 0x1f6fa8, outfitStyle: 'jacket', height: 1.1, eye: 'capsule',
      idle: ['look', 'phone'], voice: '干脆', bio: '新城枢纽站站务员，一天要说八百遍“请站在黄线后”。'
    }
  };

  // 通用路人（遵守四层蓝；配饰最多 2 件）
  var passerNames = ['阿明', '小鹿', '老周', '阿杰', '小满', '陈阿姨', '小北', '阿昆', '小舟', '阿泽', '小禾', '大鹏'];
  function randomPasser(i) {
    var r = XF.util.rng(4000 + i * 131);
    var cols = [BLUE.light, BLUE.mid, BLUE.deep, BLUE.deeper];
    var hairs = ['none', 'short', 'ponytail', 'bun', 'sidepart', 'curly', 'twintails'];
    var accs = [[], ['glasses'], ['cap_grey'], ['hairpin_yellow'], ['bow_blue'], ['scarf_red'], ['apron_white']];
    return {
      id: 'passer' + i, name: passerNames[i % passerNames.length], color: cols[Math.floor(r() * cols.length)],
      hair: hairs[Math.floor(r() * hairs.length)], hairColor: cols[Math.floor(r() * cols.length)],
      accessories: accs[Math.floor(r() * accs.length)], outfit: [0xf2f5f7, 0xdfe5e8, 0xffe2b8, 0xe6f4ea, 0xffd6e4][Math.floor(r() * 5)],
      outfitStyle: 'casual', height: 0.98 + r() * 0.14, eye: r() < 0.2 ? 'happy' : 'capsule', idle: ['phone', 'look', 'arms']
    };
  }

  // 方聊联系人（手机里的自动回复）
  var chat = {
    fangfang: {
      name: '方方', tag: '死党', replies: ['兄弟！就今天！', '走！带你见识见识方岛真正的「血管」！', '我搞到新零件了，晚上来我家！', '那必须的！我可是天才！', '啊？我在拆东西，等会儿回你。', '带你去吃海藻煎饼？碧波湾那家！']
    },
    fangqi: {
      name: '方琪', tag: '妹妹', replies: ['哥哥你看！那些小光点跑得好快！', '哥哥陪我玩嘛～', '我要喝椰子水！', '我的蝴蝶结好看吗？', '廿七又跳到冰箱上去了！']
    },
    fangjia: {
      name: '方佳', tag: '姐姐', replies: ['抓紧了，别走散。', '明智的恐惧，有助于未来避坑。', '晚饭让玲阅别下厨。', '我在基地，敲门。', '早点睡，别熬夜。']
    },
    mom: {
      name: '妈妈', tag: '家人', replies: ['中午回来吃饭吗？', '钱省着点花。', '冰箱里有留的菜，自己热。', '别老玩手机。']
    },
    dad: {
      name: '爸爸', tag: '家人', replies: ['人没事就好。', '来了就是方岛方。', '工具箱在床底。', '方岛之眼的抗风结构，你爸我画过图。']
    },
    lingyue: {
      name: '玲阅', tag: '邻居', replies: ['要不……我给你们做晚饭吧？', '今天在实验室，晚点回。', '方方又在拆东西了吧……']
    },
    schoolGroup: {
      name: '五年级三班群', tag: '班级群', replies: ['林老师：明天记得带课本。', '方方：谁有多的螺丝刀？', '小雅：贴纸谁要？']
    },
    communityGroup: {
      name: '栖霞社区群', tag: '社区群', replies: ['居委会王阿姨：周六交换集市，九点开始！', '邻居：谁家猫又蹲在墙头了？', '物业：今晚路灯检修。']
    }
  };

  XF.data.npc = { npcs: npcs, randomPasser: randomPasser, chat: chat, BLUE: BLUE };
  XF.data.npc.byId = function (id) { return npcs[id] || null; };
})();