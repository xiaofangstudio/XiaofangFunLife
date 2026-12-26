/* 小方趣生活 · 地点档案（坐标以米为单位，x 向东，z 向南，y 向上）
 * 依据：《小方趣生活》1/2/3、《方之旅途》、《方岛_世界.co》地点档案
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.data = XF.data || {};

  // —— 道路（供世界构建、车辆、导航与地图共用）——
  // dir: 'ew' 东西向（z 固定）/ 'ns' 南北向（x 固定）；hw：半宽；lanes：车道数
  var roads = [
    { id: 'fangdao', name: '方岛大道', dir: 'ew', pos: 0, from: -1450, to: 1450, hw: 15, lanes: 8, main: true },
    { id: 'central', name: '中央大道', dir: 'ns', pos: 0, from: -900, to: 1050, hw: 12, lanes: 6, main: true },
    { id: 'north_ring', name: '北环路', dir: 'ew', pos: -600, from: -1200, to: 1200, hw: 7, lanes: 4 },
    { id: 'school_road', name: '学院路', dir: 'ew', pos: -520, from: 300, to: 1050, hw: 3.5, lanes: 2 },
    { id: 'qixia', name: '栖霞街', dir: 'ew', pos: 380, from: -1050, to: -300, hw: 3.5, lanes: 2 },
    // R98：老街 / 老城巷 在方岛之眼广场 (150,255) 交叉穿过 → 用户截图「方岛之眼建在大马路中央，车从楼中间穿」。
    // 改为在广场两侧断开，绕广场走（广场 = 环岛）：老街止于 212、老城巷从 312 开始。
    { id: 'old_street', name: '老街', dir: 'ew', pos: 250, from: -260, to: 212, hw: 3.2, lanes: 2 },
    { id: 'community_road', name: '社区路', dir: 'ew', pos: 600, from: -1050, to: 1050, hw: 7, lanes: 4 },
    { id: 'seaside_road', name: '海滨路', dir: 'ew', pos: 1050, from: -1250, to: 1250, hw: 7, lanes: 4 },
    { id: 'far_west_ave', name: '西环路', dir: 'ns', pos: -960, from: -600, to: 1050, hw: 7, lanes: 4 },
    { id: 'west_ave', name: '栖霞大道', dir: 'ns', pos: -420, from: -600, to: 1050, hw: 7, lanes: 4 },
    { id: 'east_ave', name: '学城大道', dir: 'ns', pos: 520, from: -600, to: 1050, hw: 7, lanes: 4 },
    { id: 'far_east_ave', name: '东环路', dir: 'ns', pos: 900, from: -600, to: 1050, hw: 7, lanes: 4 },
    { id: 'qixia_lane', name: '栖霞小巷', dir: 'ns', pos: -500, from: 380, to: 600, hw: 2.6, lanes: 2 },
    { id: 'old_lane', name: '老城巷', dir: 'ns', pos: 150, from: 312, to: 600, hw: 2.8, lanes: 2 }
  ];

  // —— 地点 ——
  var pois = [
    { id: 'home', name: '小方家', sub: '栖霞社区 17 号', area: '栖霞社区', x: -560, z: 1000, r: 44, kind: 'home', desc: '浅米色石材配深棕色木料的双层复式小别墅，前院围着一圈低矮白色栅栏，后院有泳池和大榕树。门牌：栖霞17号。' },
    { id: 'fangfang', name: '方方家', sub: '栖霞社区 18 号', area: '栖霞社区', x: -492, z: 1000, r: 38, kind: 'home', desc: '紧挨着你家 17 号的隔壁 18 号（同一排联排木墅）。客厅有一整面墙的娱乐大屏，后院泳池和工具房。' },
    { id: 'community_park', name: '社区公园', sub: '栖霞社区 · 草坪 · 儿童游乐角 · 社区健身区', area: '栖霞社区', x: -830, z: 492, r: 88, kind: 'park', desc: '草坪、秋千、池塘、凉亭和鹅卵石小路；东北角新添社区健身区：蓝色单杠、太空漫步机、蓝黄跷跷板、扭腰器、双杠和仰卧起坐板一字排开。廿七偶尔来这儿遛弯。' },
    { id: 'convenience', name: '便利店', sub: '24 小时', area: '栖霞社区', x: -945, z: 345, r: 12, kind: 'shop', desc: '24 小时营业。关东煮在保温格里咕嘟咕嘟。' },
    { id: 'biduofan', name: '比多饭', sub: '社区口 24 小时快餐', area: '栖霞社区', x: -898, z: 345, r: 12, kind: 'shop', desc: '招牌咖喱炸鸡饭。后巷的厨余桶是方岛野猫界的米其林。' },
    { id: 'qixia_beach', name: '栖霞海岸绿道', sub: '一条窄沙滩 · 赶海 · 钓鱼', area: '栖霞社区', x: -640, z: 1225, r: 55, kind: 'park', desc: '小方家后院外的沿海草坪绿道与一条窄沙滩：木栈道直通岸边，能赶海夹海货、钓鱼、看红幡和日落。' },
    { id: 'fishing_hut', name: '栖霞渔具屋', sub: '海滩边小木屋', area: '栖霞社区', x: -570, z: 1118, r: 12, kind: 'shop', desc: '绿道上的小木屋，卖渔具、收渔获，水桶和夹子都能在这儿拿。' },
    { id: 'community_station', name: '珊瑚湾站', sub: '环岛线 · 栖霞社区', area: '栖霞社区', x: -790, z: 250, r: 14, kind: 'station', desc: '环岛线车站。要坐专用电梯上到 L4 观景站台。轨道是倒挂式磁悬浮。' },
    { id: 'west_shore_station', name: '西岸站', sub: '环岛线 · 栖霞大道', area: '栖霞社区', x: -620, z: 700, r: 14, kind: 'station', desc: '环岛线西段车站，出站就是栖霞大道。' },
    { id: 'east_beach', name: '东滩', sub: '东海岸 · 平缓沙质赶海沙滩', area: '东岸', x: 1400, z: 150, r: 60, kind: 'park', desc: '方岛东面一片平缓、沙质细腻的海滩：退潮后露出大片滩涂和礁石，是方岛人赶海拾贝的老地方（夹海货、撬牡蛎）。北边跨海大桥从滩头越过。' },
    { id: 'seaside_park_station', name: '海滨公园站', sub: '环岛线 · 海滨', area: '海滨', x: 20, z: 1100, r: 14, kind: 'station', desc: '环岛线海滨站，下站即海滨公园与大堤。' },
    { id: 'east_shore_station', name: '东岸站', sub: '环岛线 · 东岸', area: '东岸', x: 930, z: 300, r: 14, kind: 'station', desc: '环岛线东段车站，挨着医疗区。' },
    { id: 'college_station', name: '学院站', sub: '环岛线 · 学城', area: '学城', x: 620, z: -490, r: 14, kind: 'station', desc: '环岛线学城站，方岛学院就在旁边。' },
    { id: 'cyberport_station', name: '数码港站', sub: '环岛线 · 市中心', area: '市中心', x: 250, z: -60, r: 14, kind: 'station', desc: '环岛线数码港站，出站就是数码港与中央车站方向。' },
    { id: 'central_dist_station', name: '中心区站', sub: '环岛线 · 市中心', area: '市中心', x: -60, z: 30, r: 14, kind: 'station', desc: '环岛线市中心西站，靠近方岛大道。' },
    { id: 'school', name: '方岛学院 · 小学部', sub: '学城', area: '学城', x: 620, z: -640, r: 70, kind: 'school', desc: '校门人脸闸机、教室、操场、食堂、图书馆，还有一面少年英雄荣誉墙。' },
    { id: 'school_middle', name: '方岛学院 · 中学部', sub: '学城 · 实验楼与中央操场', area: '学城', x: 790, z: -720, r: 62, kind: 'school', desc: '方岛学院中学部：实验楼、中央大操场看台与连廊教学楼，和小学部同在一个开放园区里。' },
    { id: 'school_univ', name: '方岛学院 · 大学预科与大学部', sub: '学城 · 大学宿舍与生活区', area: '学城', x: 690, z: -780, r: 58, kind: 'school', desc: '方岛学院大学部与预科生活区：大学宿舍、食堂、舞蹈社活动室和通往各学部的林荫道。' },
    { id: 'training', name: '驾考训练场', sub: '学城', area: '学城', x: 825, z: -400, r: 36, kind: 'landmark', desc: '休息棚、护栏、矮堤，远处是海。方佳的噩梦发生地。' },
    { id: 'central_station', name: '方岛中央车站', sub: '岛北端 · 海崖', area: '北岸', x: 0, z: -880, r: 46, kind: 'station', desc: '岛最北端海崖上的巨型玻璃枢纽：倒扣水晶碗穹顶、两层挑高大厅；1F 安检与候车座椅，扶梯上 2F 店铺餐饮；左右各四个出入口 A/B/C/D。真空管道、环岛线、市内线在此交汇。站后停车场挑在崖壁上，下面就是海。' },
    { id: 'station_lot', name: '站后崖壁停车场', sub: '方岛中央车站 · 站后', area: '北岸', x: 0, z: -982, r: 26, kind: 'landmark', desc: '挑在崖壁上的露天停车场，一排排白色轿车，护栏外就是直落的海。' },
    { id: 'plaza', name: '中心广场', sub: '市中心', area: '市中心', x: 0, z: -52, r: 26, kind: 'plaza', desc: '喷泉、鸽子、拉小提琴的街头艺人，步行可达商场、数码港、方岛书城、方岛之眼。' },
    { id: 'eye', name: '方岛之眼', sub: '318 米观光塔', area: '市中心', x: 150, z: 255, r: 26, kind: 'tower', desc: '318 米高的观光塔，像一根修长优雅的螺旋柱直插天空，中上部有一圈圆环观景舱；观光环以下十几层是行政管理与科研核心。站在观景层能看到整座方岛。' },
    { id: 'mall', name: '方岛中心商场', major: 1, prio: 2, sub: 'B1 丰年惠市 · 1F 潮流生活 · 2F 服饰天地 · 3F 美食天地 · 4F 河马先生 · 5F 千达影城', area: '市中心', x: -200, z: 190, r: 34, kind: 'shop', desc: '五层大商场加地下一层，中庭玻璃天顶，电动扶梯和观光电梯直上，每层 9 间店铺全都能进。B1 是丰年惠市地下超市（年货采购的地方），3F 有海中捞火锅和美食广场，4F 是河马先生（烤鸡、麻薯和整箱牛奶），5F 是星光电玩城、娃娃机乐园和千达影城。' },
    { id: 'digital', name: '数码港', major: 1, prio: 3, sub: '手机店 · 装机店 · 二手摊', area: '市中心', x: 240, z: -150, r: 26, kind: 'shop', desc: '方芯 Z50 摆满展台，装机店挂着 CPU、显卡、散热器，二手摊的霓虹灯牌很亮。' },
    { id: 'bookstore', name: '方岛书城', major: 1, prio: 3, sub: '四层 · 挑高极高', area: '市中心', x: -250, z: -180, r: 16, kind: 'shop', desc: '挑高极高的四层书城：一层漫画与畅销榜，二层青少年与科普、编程区，四层专业教材与教辅。' },
    { id: 'hospital', name: '方岛医院', sub: '三级甲等综合医院 · 学院站对面（大学旁）', area: '学城', x: 650, z: -552, r: 82, kind: 'landmark', desc: '方岛最大的三甲综合医院，就在学院站正对面、方岛学院大学部隔壁：门诊楼、急诊通道、住院部大楼和楼顶直升机停机坪一字排开。门前落客车道人来人往，大厅里挂号的、候诊的、探病的挤成一片；住院部病房里也住着病人。苏明医生每周三在门诊出诊。原东岸医疗中心现为社区分院。' },
    { id: 'police', name: '方岛警察总局', sub: '老城西侧 · 110 接处警中心', area: '市中心', x: -330, z: 84, r: 42, kind: 'landmark', desc: '蓝白立面的市公安局大楼：警徽高悬，门前停着两辆蓝白涂装警车，旗杆、值班室和户籍窗口一应俱全。' },
    { id: 'fire_station', name: '方岛消防救援支队', sub: '社区路北侧 · 119', area: '市中心', x: -145, z: 534, r: 44, kind: 'landmark', desc: '四扇红色车库门并排的消防站，瞭望训练塔立在侧边，两辆带银色云梯的消防车停在黄色消防通道网格上。' },
    { id: 'agri_center', name: '方岛黑盒 · 农业中心', sub: '一体化粮食产业基地 · 四层垂直农业', area: '西北工业区', x: -872, z: -448, r: 78, kind: 'landmark', desc: '小说第二部里的方岛一体化粮食产业基地：一座黑色哑光蜂巢网格的方正建筑，没有一扇窗，只有一扇宽大的正门。里面四层全是垂直农场，大厅发光沙盘展示方岛粮食自给与生态循环；门口停着白色冷链物流卡车。' },
    { id: 'library', name: '方岛中心图书馆', sub: '市中心东侧 · 阅读·科普·自习', area: '市中心', x: 415, z: -84, r: 40, kind: 'landmark', desc: '通长玻璃幕墙配白色书脊立柱，屋顶是一本翻开的书。一层报刊与少儿区，二层科普与数字资源，三层自习区；门口有书本雕塑和长椅，蓝色线空铁“中心图书馆站”就在路边。' },
    { id: 'youth_innovation', name: '方岛青少年创新中心', sub: '学城大道西侧 · 未来之光展厅', area: '学城', x: 388, z: -358, r: 46, kind: 'landmark', desc: '小说里“未来之光”发明创造大赛优秀作品的展出地：蓝白立面、通长玻璃展厅、屋顶半球天文台，广场上立着一枚 KOS 小火箭模型。周末常有学生队伍来参观，平日白天开放。' },
    { id: 'eco_hall', name: '全息生态互动馆', sub: '城东社区 · 沉浸式生态科普', area: '城东', x: 1052, z: 450, r: 58, kind: 'landmark', desc: '小说里提到的方岛新兴科技场所：圆形主厅外绕两道蓝色全息光带，玻璃穹顶下是方岛生态恢复区的全息沙盘；左右两翼分别是雨林和海洋剖面橱窗。下午到傍晚亲子游客最多。' },
    { id: 'energy', name: '能源中心', sub: '能源区', area: '能源区', x: 1060, z: -640, r: 28, kind: 'landmark', desc: '不起眼的白色建筑，地下竖井深达 2300 米，通向地下的地核能源中心。' },
    { id: 'seaside_park', name: '海滨公园', sub: '海滨', area: '海滨', x: 20, z: 1180, r: 75, kind: 'park', desc: '草坪一直铺到防波堤。风筝、野餐垫、慢跑的人，头顶是倒挂掠过的环岛线。' },
    { id: 'pier', name: '渔人码头', sub: '海滨', area: '海滨', x: 470, z: 1240, r: 30, kind: 'landmark', desc: '渔船、鱼腥味、钓鱼的老头。海风咸咸的。' },
    { id: 'seafood', name: '海鲜排档', sub: '海滨', area: '海滨', x: 380, z: 1150, r: 14, kind: 'shop', desc: '塑料桌椅、炭火、蒜蓉粉丝蒸扇贝。王大爷的臭豆腐摊是这条街的灵魂。' },
    { id: 'tunnel', name: '海底隧道观景段', sub: '海滨', area: '海滨', x: -400, z: 1190, r: 22, kind: 'landmark', desc: '透明拱廊伸进海里，鱼群从头顶游过，偶尔一只海龟慢悠悠划水。' },
    { id: 'oldtown', name: '老城区', sub: '叠压的招牌与晾衣绳', area: '老城区', x: 30, z: 430, r: 60, kind: 'landmark', desc: '局部小巷窄得两个人要侧身。招牌叠压、晾衣绳横街、巷口有打牌的老人家。' },
    { id: 'bridge_head', name: '跨海大桥', sub: '通往 3 号附属岛', area: '海滨', x: 1480, z: 250, r: 20, kind: 'landmark', desc: '大桥通往 3 号附属岛——警校和灰白色建筑群在那边。' },
    { id: 'biwowan', name: '碧波湾站', sub: '环岛线 · 轨道食堂', area: '海滨', x: 600, z: 1000, r: 14, kind: 'station', desc: '海风直接扑过来的观景站台，栈桥通向建在礁石上的轨道食堂。' },
    { id: 'trackcanteen', name: '轨道食堂 · 碧波湾店', sub: '海藻煎饼窗口', area: '海滨', x: 640, z: 975, r: 12, kind: 'shop', desc: '造型像展开贝壳的多层建筑，窗口卖海藻煎饼，午休的工人大军会淹没这里。' },
    { id: 'banyan_station', name: '榕树湾站', sub: '市内线 · 栖霞社区', area: '栖霞社区', x: -760, z: 780, r: 16, kind: 'station', desc: '社区外的市内线车站，和环岛线的珊瑚湾站不是同一座。站房小巧，透明电梯直达高架站台；市内线列车在纵横交错的银色轨道间穿梭，还有去学院区的专线。' },
    { id: 'fengnian_market', name: '丰年惠市', sub: '方岛中心商场 B1 · 地下超市', area: '市中心', x: -188, z: 233, r: 12, kind: 'shop', desc: '方岛中心商场地下一层的大型超市。智能购物车、生鲜蔬果、冷冻肉食、零食饮料一应俱全；腊月里换上红金色年货包装，是全家置办年货的战场。' },
    { id: 'petmart', name: '宠宠欲动', sub: '城东社区商业中心 B1 · 宠物用品超市', area: '东岸', x: 820, z: 520, r: 14, kind: 'shop', desc: '城东大型社区商业中心地下一层的宠物用品超市。猫狗粮、爬宠饲料、玩具、豪华猫爬架应有尽有，还有猫砂试用品专区，可以让主子自己挑。' },
    { id: 'fireworks', name: '新春焰火零售点', sub: '环岛南路 · 官方指定', area: '海滨', x: 700, z: 1120, r: 18, kind: 'shop', desc: '方岛官方指定的烟花爆竹零售点，设在远离住宅区的开阔空地上，长长的红棚子里烟花堆成小山。认准带“方岛安监”激光防伪标识的摊位。' }
  ];

  var areas = [
    { id: 'qixia', name: '栖霞社区', x: -640, z: 985, r: 290, intro: '海边的别墅区：一栋栋独立大院落，红瓦暖墙，后院隔一条海滨路就是沙滩和大海。' },
    { id: 'city', name: '市中心', x: 0, z: 30, r: 360, intro: '方岛最亮的地方——方岛之眼在头顶，空铁在头顶，人流在脚下。' },
    { id: 'school', name: '学城', x: 640, z: -580, r: 260, intro: '书声、操场和空铁报站声混在一起的地方。' },
    { id: 'seaside', name: '海滨', x: 20, z: 1150, r: 320, intro: '咸湿的海风、鱼腥味和炭火气，方岛最松弛的一条边。' },
    { id: 'medical', name: '学城医疗', x: 650, z: -565, r: 150, intro: '方岛医院（三甲）就在学院站对面，门诊楼前人来人往，救护车进进出出。' },
    { id: 'energy', name: '能源区', x: 1060, z: -640, r: 170, intro: '不起眼的白色建筑群，脚底下却藏着一座岛的心脏。' },
    { id: 'oldtown', name: '老城区', x: 30, z: 430, r: 170, intro: '窄巷、叠压的招牌、横街的晾衣绳，方岛旧日的呼吸。' },
    { id: 'suburb', name: '东岸', x: 1180, z: 720, r: 280, intro: '连排的居民楼与傍晚的晚霞。' }
  ];

  XF.data.roads = roads;
  XF.data.pois = pois;
  XF.data.areas = areas;
  XF.data.poi = function (id) { for (var i = 0; i < pois.length; i++) if (pois[i].id === id) return pois[i]; return null; };
  XF.data.areaAt = function (x, z) {
    var best = null, bd = 1e12;
    for (var i = 0; i < areas.length; i++) {
      var a = areas[i], d = XF.util.dist2(x, z, a.x, a.z);
      if (d < a.r * a.r && d < bd) { bd = d; best = a; }
    }
    return best;
  };
})();
