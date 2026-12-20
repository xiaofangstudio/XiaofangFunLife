/* 小方趣生活 · 物品 / 商店 / 图鉴 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.data = XF.data || {};

  var items = {
    bread: { id: 'bread', name: '面包', kind: '食物', price: 5, satiety: 25, desc: '便利店基础款，麦香扎实。' },
    water: { id: 'water', name: '矿泉水', kind: '食物', price: 3, satiety: 8, desc: '解渴。' },
    oden: { id: 'oden', name: '关东煮', kind: '食物', price: 8, satiety: 30, desc: '萝卜是灵魂。' },
    stinky: { id: 'stinky', name: '臭豆腐', kind: '食物', price: 10, satiety: 28, desc: '王大爷招牌。闻着臭吃着香。' },
    coconut: { id: 'coconut', name: '椰子水', kind: '食物', price: 12, satiety: 18, desc: '方琪的最爱。' },
    snackbox: { id: 'snackbox', name: '零食大礼包', kind: '食物', price: 20, satiety: 35, desc: '方方囤货同款。' },
    fangjuan: { id: 'fangjuan', name: '方岛卷', kind: '食物', price: 6, satiety: 26, desc: '淡紫色螺旋面点，外皮微酥、内里柔软。' },
    seaweedpancake: { id: 'seaweedpancake', name: '海藻煎饼', kind: '食物', price: 8, satiety: 30, desc: '轨道食堂·碧波湾店的招牌，刷上特制酱。' },
    curryrice: { id: 'curryrice', name: '咖喱炸鸡饭', kind: '食物', price: 18, satiety: 55, desc: '比多饭的招牌，咖喱浓、炸鸡脆。' },
    friedrice: { id: 'friedrice', name: '蛋炒饭', kind: '食物', price: 12, satiety: 45, desc: '美食节摊位的看家本领。' },
    steak: { id: 'steak', name: '黑胡椒牛排', kind: '食物', price: 28, satiety: 60, desc: '香气对小方来说也可能是噩梦香气。' },
    catfood: { id: 'catfood', name: '猫粮', kind: '猫用品', price: 15, desc: '廿七的口粮（四连包）。' },
    catsand: { id: 'catsand', name: '猫砂', kind: '猫用品', price: 10, desc: '豆腐猫砂，除臭。' },
    catwand: { id: 'catwand', name: '逗猫棒', kind: '猫用品', price: 8, desc: '羽毛款。廿七最爱。' },
    carrier: { id: 'carrier', name: '航空箱', kind: '猫用品', price: 0, desc: '储物间里翻出来的。带猫出门必备。' },
    gpu: { id: 'gpu', name: '显卡', kind: '零件', price: 800, desc: '方芯 RX-680。' },
    cpu: { id: 'cpu', name: 'CPU', kind: '零件', price: 600, desc: 'F21-1635。针脚很金贵。' },
    cooler: { id: 'cooler', name: '散热器', kind: '零件', price: 150, desc: '风冷四热管。' },
    ram: { id: 'ram', name: '内存条', kind: '零件', price: 200, desc: '16G 一条。' },
    ssd: { id: 'ssd', name: '硬盘', kind: '零件', price: 300, desc: '1TB 固态。' },
    monitor: { id: 'monitor', name: '显示器', kind: '零件', price: 500, desc: '27 寸 2K。' },
    oldgpu: { id: 'oldgpu', name: '旧显卡', kind: '零件', price: 80, desc: '二手摊淘的。性能玄学。' },
    sneakers: { id: 'sneakers', name: '运动鞋', kind: '装备', price: 120, desc: '跑步更轻快。' },
    backpack: { id: 'backpack', name: '双肩包', kind: '装备', price: 90, desc: '背包容量 +3。' },
    hoodie: { id: 'hoodie', name: '连帽外套', kind: '装备', price: 150, desc: '下雨天不那么难受。' },
    earplug: { id: 'earplug', name: '隔音耳塞', kind: '装备', price: 15, desc: '烟花夜神器。' },
    goggles: { id: 'goggles', name: '泳镜', kind: '装备', price: 30, desc: '游泳看得清。' },
    camera: { id: 'camera', name: '相机', kind: '装备', price: 200, desc: '拍下的瞬间会进相册。' },
    kite: { id: 'kite', name: '风筝', kind: '杂物', price: 25, desc: '海滨公园专属快乐。' },
    postcard: { id: 'postcard', name: '明信片', kind: '杂物', price: 5, desc: '方岛之眼高空邮筒专用。' },
    marble: { id: 'marble', name: '彩色弹珠', kind: '杂物', price: 3, desc: '从沙堆里挖出来的，圆得像方岛之眼。' },
    cwb: { id: 'cwb', name: '《CW Script 入门》', kind: '书', price: 25, desc: '读一次，编程 +1。' },
    phoneZ50: { id: 'phoneZ50', name: '方芯 Z50', kind: '关键', price: 0, desc: '新手机。方聊、相册、fang online 都在里面。' },
    key: { id: 'key', name: '家门钥匙', kind: '关键', price: 0, desc: '电子锁备用卡。' },
    trafficcard: { id: 'trafficcard', name: '交通卡', kind: '关键', price: 0, desc: '空铁乘车卡。' },
    fandao_card: { id: 'fandao_card', name: '方岛市民卡', kind: '关键', price: 0, desc: '方岛市民身份卡，坐空铁、进学校都靠它。' },
    // —— 海货（赶海 / 钓鱼，存放在海滩渔获篓里，不进普通背包）——
    clam: { id: 'clam', name: '花蛤', kind: '海货', price: 6, desc: '沙洞里吐泡泡的小家伙，爆炒最香。' },
    crab: { id: 'crab', name: '小螃蟹', kind: '海货', price: 8, desc: '礁石缝里横着走，夹人还挺疼。' },
    mussel: { id: 'mussel', name: '海虹', kind: '海货', price: 7, desc: '一簇簇长在礁石上，黑亮黑亮的。' },
    whelk: { id: 'whelk', name: '海螺', kind: '海货', price: 15, desc: '螺纹漂亮，凑近还能听见海声。' },
    shell: { id: 'shell', name: '漂亮贝壳', kind: '海货', price: 18, desc: '退潮后沙滩上的彩色宝贝。' },
    oyster: { id: 'oyster', name: '牡蛎', kind: '海货', price: 14, desc: '牢牢吸在礁石上，要用夹子才撬得动。' },
    abalone: { id: 'abalone', name: '鲍鱼', kind: '海货', price: 46, desc: '吸附在深色礁石背面，难得一见。' },
    seahorse: { id: 'seahorse', name: '海马', kind: '海货', price: 65, desc: '潮池里慢悠悠甩着尾巴的小精灵。' },
    pearl: { id: 'pearl', name: '珍珠贝', kind: '海货', price: 160, desc: '传说级别的贝壳，里面藏着方岛珍珠。' },
    smallcroaker: { id: 'smallcroaker', name: '小黄鱼', kind: '海货', price: 10, desc: '金黄体侧，成群结队。' },
    hairtail: { id: 'hairtail', name: '带鱼', kind: '海货', price: 12, desc: '银亮如刀，傍晚最活跃。' },
    pomfret: { id: 'pomfret', name: '银鲳', kind: '海货', price: 12, desc: '扁平银亮，清晨靠岸。' },
    yellowfin: { id: 'yellowfin', name: '黄鳍鲷', kind: '海货', price: 14, desc: '鳍边一抹亮黄，力气不小。' },
    grouper: { id: 'grouper', name: '石斑鱼', kind: '海货', price: 34, desc: '礁石区的伏击手，肉质紧实。' },
    redsnapper: { id: 'redsnapper', name: '红鲷', kind: '海货', price: 36, desc: '傍晚时分最爱上钩。' },
    squid: { id: 'squid', name: '荧光鱿鱼', kind: '海货', price: 42, desc: '深夜里泛着微微蓝光。' },
    seabream: { id: 'seabream', name: '方岛鲷', kind: '海货', price: 38, desc: '雨天特有的方岛近海鱼。' },
    puffer: { id: 'puffer', name: '小河豚', kind: '海货', price: 40, desc: '一受惊就鼓成小方块。' },
    cod: { id: 'cod', name: '方岛鳕鱼', kind: '海货', price: 58, desc: '雪白细腻的蒜瓣肉，史诗级海获。' },
    lobster: { id: 'lobster', name: '大龙虾', kind: '海货', price: 88, desc: '挥舞着两只大螯的夜行将军。' },
    moonfish: { id: 'moonfish', name: '月亮鱼', kind: '海货', price: 150, desc: '雨夜才浮上来的传说之鱼。' },
    koi: { id: 'koi', name: '方岛锦鲤', kind: '海货', price: 180, desc: '谁钓到谁好运一整年。' },
    eel: { id: 'eel', name: '海鳗', kind: '海货', price: 13, desc: '夜里贴着礁石游动的长长身影。' },
    // —— 天空王国新城 ——
    skyticket: { id: 'skyticket', name: '新城—方岛 车票', kind: '关键', price: 30, desc: '新生号，7 号包间方向。薄得像一片冰。' },
    cloudmallow: { id: 'cloudmallow', name: '云朵棉花糖', kind: '食物', price: 8, satiety: 14, desc: '像一朵真的云，入口就散。' },
    skymeal: { id: 'skymeal', name: '云海饭团便当', kind: '食物', price: 6, satiety: 32, desc: '海苔包着温热的米饭，站台上的招牌。' },
    skytea: { id: 'skytea', name: '云雾茶', kind: '食物', price: 12, satiety: 10, desc: '据说是用云层下第一场雨泡的。' },
    skymagnet: { id: 'skymagnet', name: '云海冰箱贴', kind: '杂物', price: 16, desc: '会随温度变色的小云朵。' },
    skysnowball: { id: 'skysnowball', name: '观云台雪花球', kind: '杂物', price: 26, desc: '摇一摇，整座新城就下起雪。' },
    skypaper: { id: 'skypaper', name: '云海镇纸', kind: '杂物', price: 28, desc: '一块真正从云里凝出来的白石。' },
    skybook2: { id: 'skybook2', name: '《云上建筑图谱》', kind: '书', price: 42, desc: '新城每一栋楼的设计图，厚得能压泡面。' },
    skyperfume: { id: 'skyperfume', name: '云朵香薰', kind: '杂物', price: 35, desc: '前调是雨后臭氧，后调有点像家。' },
    skydog: { id: 'skydog', name: '小铁·机器狗模型', kind: '杂物', price: 38, desc: '会跟着你走两步，然后自己撞墙。' },
    skypin: { id: 'skypin', name: '新生纪徽章', kind: '杂物', price: 12, desc: '一枚小小的方岛轮廓，边缘磨得发亮。' },
    skyprint: { id: 'skyprint', name: '歪歪扭扭的「云巅之光」', kind: '关键', price: 0, desc: '3D 打印笔打出来的酒店，像一块正在融化的奶酪。' },
    // —— R16 各店专卖商品 ——
    chips: { id: 'chips', name: '海盐薯片', kind: '食物', price: 6, satiety: 15, desc: '咔嚓咔嚓，追剧好搭档。' },
    soda: { id: 'soda', name: '方岛汽水', kind: '食物', price: 4, satiety: 12, desc: '玻璃瓶装，气儿特别足。' },
    tissue: { id: 'tissue', name: '抽纸', kind: '杂物', price: 4, desc: '一包顶三包的家庭装。' },
    soap: { id: 'soap', name: '海盐香皂', kind: '杂物', price: 5, desc: '洗完手上有淡淡的海风味道。' },
    noodle_seafood: { id: 'noodle_seafood', name: '海鲜汤面', kind: '食物', price: 16, satiety: 48, desc: '虾、花蛤、鱿鱼圈，汤头鲜掉眉毛。' },
    noodle_fishball: { id: 'noodle_fishball', name: '鱼丸粗面', kind: '食物', price: 14, satiety: 42, desc: '手打鱼丸弹牙，粗面吸饱了汤。' },
    noodle_wonton: { id: 'noodle_wonton', name: '鲜肉小馄饨', kind: '食物', price: 10, satiety: 30, desc: '薄皮一兜肉，汤里撒了紫菜和蛋皮。' },
    latte: { id: 'latte', name: '海风拿铁', kind: '食物', price: 12, satiety: 15, desc: '拉花是一片小小的帆。' },
    americano: { id: 'americano', name: '冰美式', kind: '食物', price: 10, satiety: 10, desc: '提神醒脑，冰块哐当响。' },
    croissant: { id: 'croissant', name: '黄油可颂', kind: '食物', price: 8, satiety: 22, desc: '刚出炉，一碰掉渣。' },
    muffin: { id: 'muffin', name: '蓝莓玛芬', kind: '食物', price: 7, satiety: 20, desc: '顶上缀着大颗蓝莓。' },
    apple: { id: 'apple', name: '红富士苹果', kind: '食物', price: 3, satiety: 14, desc: '脆甜多汁，带着水珠。' },
    orange: { id: 'orange', name: '脐橙', kind: '食物', price: 4, satiety: 14, desc: '一剥满手橙香。' },
    grape: { id: 'grape', name: '阳光青提', kind: '食物', price: 8, satiety: 16, desc: '一串能甜到心里。' },
    dragonfruit: { id: 'dragonfruit', name: '红心火龙果', kind: '食物', price: 9, satiety: 18, desc: '切开紫红一片，甜得很实在。' },
    hairclip: { id: 'hairclip', name: '手作发夹', kind: '杂物', price: 8, desc: '理发店阿姨亲手做的小发夹。' },
    handcream: { id: 'handcream', name: '护手霜', kind: '杂物', price: 12, desc: '淡淡的橘子味。' },
    screwdriver: { id: 'screwdriver', name: '多用螺丝刀', kind: '杂物', price: 12, desc: '拧螺丝、拆机箱都靠它。' },
    ducttape: { id: 'ducttape', name: '强力胶带', kind: '杂物', price: 5, desc: '万能修补，方方最爱。' },
    battery: { id: 'battery', name: '五号电池', kind: '零件', price: 6, desc: '四节一排，遥控器救星。' },
    bandaid: { id: 'bandaid', name: '创可贴', kind: '杂物', price: 4, desc: '方岛小动物图案的。' },
    feverpatch: { id: 'feverpatch', name: '退热贴', kind: '杂物', price: 8, desc: '家里药箱常备。' },
    petdrops: { id: 'petdrops', name: '驱虫滴剂', kind: '猫用品', price: 18, desc: '廿七用了直甩尾巴。' },
    notebook: { id: 'notebook', name: '方格笔记本', kind: '杂物', price: 6, desc: '写代码思路刚好。' },
    pen: { id: 'pen', name: '钢笔', kind: '杂物', price: 12, desc: '沉甸甸的，写字有沙沙声。' },
    sunflower: { id: 'sunflower', name: '向日葵花束', kind: '杂物', price: 15, desc: '像把一小片太阳抱在怀里。' },
    rose: { id: 'rose', name: '粉玫瑰花束', kind: '杂物', price: 20, desc: '包着牛皮纸，系了麻绳。' },
    succulent: { id: 'succulent', name: '多肉盆栽', kind: '杂物', price: 12, desc: '好养活，忘了浇水也没事。' },
    // —— R17 方岛中心商场 5 层各店专卖 ——
    tee: { id: 'tee', name: '方岛印花T恤', kind: '装备', price: 39, desc: '胸口印着一只方方正正的小方。' },
    jeans: { id: 'jeans', name: '直筒牛仔裤', kind: '装备', price: 69, desc: '耐磨，兜里能塞下一整条充电线。' },
    boat_shoes: { id: 'boat_shoes', name: '海风帆布鞋', kind: '装备', price: 58, desc: '米白鞋面，踩起来软软的。' },
    cap: { id: 'cap', name: '方岛棒球帽', kind: '装备', price: 26, desc: '帽檐上绣着一朵小浪花。' },
    scarf: { id: 'scarf', name: '针织围巾', kind: '装备', price: 35, desc: '海风大时裹上特别暖。' },
    toy_bear: { id: 'toy_bear', name: '方岛熊玩偶', kind: '杂物', price: 45, desc: '软乎乎的，肚子上绣着方岛地图。' },
    plush_cat: { id: 'plush_cat', name: '廿七同款猫玩偶', kind: '杂物', price: 38, desc: '黑猫抱枕，尾巴可以绕一圈挂在包上。' },
    lipbalm: { id: 'lipbalm', name: '蜜桃润唇膏', kind: '杂物', price: 16, desc: '海风一吹嘴唇容易干，随身带一支。' },
    perfume: { id: 'perfume', name: '海风淡香水', kind: '杂物', price: 68, desc: '前调柑橘，后调是晒过的白衬衫。' },
    teapot: { id: 'teapot', name: '陶土茶壶', kind: '杂物', price: 55, desc: '手拉坯的，壶嘴有点歪，倒水却意外地顺。' },
    pillow: { id: 'pillow', name: '云朵抱枕', kind: '杂物', price: 42, desc: '靠在沙发上就不想起来。' },
    boardgame: { id: 'boardgame', name: '《方岛大富翁》', kind: '杂物', price: 49, desc: '环岛线、中央车站、商场全在棋盘上。' },
    popcorn: { id: 'popcorn', name: '焦糖爆米花', kind: '食物', price: 14, satiety: 22, desc: '一大桶，焦糖味甜得刚刚好。' },
    coke: { id: 'coke', name: '冰镇可乐', kind: '食物', price: 8, satiety: 15, desc: '看电影必备，冰块加满。' },
    movie_ticket: { id: 'movie_ticket', name: '千达影城电影票', kind: '杂物', price: 32, desc: '当场场次，热映《方岛奇遇记》。' },
    sam_roast_chicken: { id: 'sam_roast_chicken', name: '河马烤鸡', kind: '食物', price: 39, satiety: 55, desc: '河马先生招牌，皮脆肉嫩，一整个够全家吃。' },
    sam_milk: { id: 'sam_milk', name: '河马先生纯牛奶', kind: '食物', price: 22, satiety: 18, desc: '一整箱 12 盒，会员价黄牌天天都有。' },
    sam_muffin: { id: 'sam_muffin', name: '河马麻薯面包', kind: '食物', price: 26, satiety: 30, desc: '外脆里糯，试吃台阿姨总切最大的一块。' },
    hotpot_set: { id: 'hotpot_set', name: '海中捞四宫格锅底', kind: '食物', price: 88, satiety: 70, desc: '麻辣、番茄、菌汤、清水四宫格，一锅吃遍四种味。' },
    hotpot_beef: { id: 'hotpot_beef', name: '海中捞雪花肥牛', kind: '食物', price: 48, satiety: 45, desc: '涮八秒就卷边，蘸上自己调的小料绝了。' },
    hotpot_shrimp_slide: { id: 'hotpot_shrimp_slide', name: '海中捞虾滑', kind: '食物', price: 36, satiety: 30, desc: '服务员帮忙下锅，Q 弹到会弹牙。' },
    hotpot_tripe: { id: 'hotpot_tripe', name: '海中捞鲜毛肚', kind: '食物', price: 42, satiety: 32, desc: '七上八下，脆得很。' },
    cinema_combo: { id: 'cinema_combo', name: '千达观影套餐', kind: '食物', price: 45, satiety: 40, desc: '大桶焦糖爆米花 + 两杯冰可乐，看电影标配。' }
  };

  // 商店（与岛上实体店一一对应）
  var shops = {
    convenience: { id: 'convenience', name: '便利店', hours: [0, 24], stock: ['bread', 'water', 'oden', 'fangjuan', 'catfood', 'catsand', 'catwand', 'snackbox', 'postcard'] },
    biduofan: { id: 'biduofan', name: '比多饭', hours: [0, 24], stock: ['curryrice', 'friedrice', 'oden'] },
    digital_phone: { id: 'digital_phone', name: '数码港 · 手机店', hours: [9, 21], stock: ['phoneZ50'] },
    digital_pc: { id: 'digital_pc', name: '数码港 · 装机店', hours: [9, 21], stock: ['cpu', 'cooler', 'gpu', 'ram', 'ssd', 'monitor'] },
    digital_used: { id: 'digital_used', name: '数码港 · 二手摊', hours: [10, 22], stock: ['oldgpu', 'ram', 'marble'] },
    mall_1f: { id: 'mall_1f', name: '商场 1F 数码区', hours: [10, 22], stock: ['monitor', 'camera'] },
    mall_2f: { id: 'mall_2f', name: '商场 2F 服饰区', hours: [10, 22], stock: ['sneakers', 'backpack', 'hoodie', 'earplug', 'goggles'] },
    mall_3f: { id: 'mall_3f', name: '商场 3F 美食广场', hours: [10, 22], stock: ['steak', 'coconut', 'seaweedpancake', 'snackbox'] },
    mall_4f: { id: 'mall_4f', name: '商场 4F 超市', hours: [9, 22], stock: ['catfood', 'catsand', 'bread', 'water', 'snackbox', 'coconut'] },
    bookstore: { id: 'bookstore', name: '方岛书城', hours: [9, 21], stock: ['cwb', 'postcard'] },
    seafood: { id: 'seafood', name: '海鲜排档', hours: [16, 24], stock: ['steak', 'oden', 'stinky'] },
    trackcanteen: { id: 'trackcanteen', name: '轨道食堂 · 碧波湾店', hours: [6, 22], stock: ['seaweedpancake', 'fangjuan', 'water'] },
    // —— R16 岛上九类独立店铺 + 通用商铺 ——
    shop_retail: { id: 'shop_retail', name: '方岛杂货铺', hours: [8, 22], stock: ['bread', 'water', 'snackbox', 'chips', 'soda', 'tissue', 'soap', 'postcard'] },
    shop_noodle: { id: 'shop_noodle', name: '老街面馆', hours: [7, 22], stock: ['noodle_seafood', 'noodle_fishball', 'noodle_wonton', 'fangjuan', 'water'] },
    shop_cafe: { id: 'shop_cafe', name: '方岛咖啡', hours: [8, 23], stock: ['latte', 'americano', 'croissant', 'muffin', 'fangjuan'] },
    shop_market: { id: 'shop_market', name: '栖霞果蔬铺', hours: [7, 21], stock: ['apple', 'orange', 'grape', 'dragonfruit', 'coconut'] },
    shop_salon: { id: 'shop_salon', name: '风格理发与手作', hours: [9, 21], stock: ['hairclip', 'handcream', 'postcard'] },
    shop_workshop: { id: 'shop_workshop', name: '方岛修理铺', hours: [8, 21], stock: ['screwdriver', 'ducttape', 'battery', 'oldgpu', 'ram'] },
    shop_care: { id: 'shop_care', name: '安安宠物与药房', hours: [8, 22], stock: ['bandaid', 'feverpatch', 'petdrops', 'catfood', 'catwand'] },
    shop_study: { id: 'shop_study', name: '方岛书城', hours: [9, 21], stock: ['cwb', 'notebook', 'pen', 'postcard'] },
    shop_flower: { id: 'shop_flower', name: '花田花店', hours: [8, 21], stock: ['sunflower', 'rose', 'succulent', 'postcard'] },
    generic_shop: { id: 'generic_shop', name: '社区商铺', hours: [8, 22], stock: ['bread', 'water', 'snackbox', 'chips', 'soda', 'tissue', 'soap', 'postcard'] },
    // —— R17 方岛中心商场 5 层各店 ——
    mall_digital: { id: 'mall_digital', name: '方芯数码旗舰店', hours: [10, 22], stock: ['monitor', 'camera', 'gpu', 'cpu', 'ram', 'ssd', 'earplug', 'battery'] },
    mall_cafe: { id: 'mall_cafe', name: '方岛咖啡', hours: [8, 22], stock: ['latte', 'americano', 'croissant', 'muffin', 'fangjuan'] },
    mall_flower: { id: 'mall_flower', name: '花艺生活馆', hours: [9, 21], stock: ['sunflower', 'rose', 'succulent', 'postcard'] },
    mall_grocery: { id: 'mall_grocery', name: '邻里杂货铺', hours: [8, 22], stock: ['bread', 'water', 'snackbox', 'chips', 'soda', 'tissue', 'soap', 'postcard'] },
    mall_clothes: { id: 'mall_clothes', name: '潮流衣橱', hours: [10, 22], stock: ['tee', 'jeans', 'hoodie', 'scarf'] },
    mall_shoes: { id: 'mall_shoes', name: '鞋履馆', hours: [10, 22], stock: ['sneakers', 'boat_shoes', 'goggles'] },
    mall_bags: { id: 'mall_bags', name: '箱包配饰', hours: [10, 22], stock: ['backpack', 'cap', 'scarf', 'earplug'] },
    mall_sports: { id: 'mall_sports', name: '运动装备', hours: [10, 22], stock: ['sneakers', 'goggles', 'kite', 'water'] },
    mall_kids: { id: 'mall_kids', name: '童装玩具屋', hours: [10, 21], stock: ['toy_bear', 'plush_cat', 'kite', 'marble', 'cloudmallow'] },
    mall_beauty: { id: 'mall_beauty', name: '花漾美妆·个护', hours: [10, 22], stock: ['handcream', 'lipbalm', 'soap', 'perfume', 'tissue'] },
    mall_tea: { id: 'mall_tea', name: '鲜果茶饮', hours: [9, 22], stock: ['latte', 'soda', 'grape', 'orange', 'apple'] },
    mall_home: { id: 'mall_home', name: '家居生活馆', hours: [10, 22], stock: ['pillow', 'teapot', 'succulent', 'tissue', 'soap'] },
    mall_gift: { id: 'mall_gift', name: '钟表礼品', hours: [10, 22], stock: ['postcard', 'cloudmallow', 'hairclip', 'skymagnet', 'perfume'] },
    mall_pharmacy: { id: 'mall_pharmacy', name: '方岛药房', hours: [8, 22], stock: ['bandaid', 'feverpatch', 'petdrops', 'tissue'] },
    mall_pet: { id: 'mall_pet', name: '宠物生活馆', hours: [9, 21], stock: ['catfood', 'catsand', 'catwand', 'petdrops', 'plush_cat'] },
    mall_samclub: { id: 'mall_samclub', name: '河马先生', hours: [9, 22], stock: ['bread', 'water', 'chips', 'soda', 'apple', 'orange', 'grape', 'dragonfruit', 'catfood', 'catsand', 'tissue', 'soap', 'snackbox', 'coconut', 'sam_roast_chicken', 'sam_milk', 'sam_muffin'] },
    mall_hotpot: { id: 'mall_hotpot', name: '海中捞火锅', hours: [10, 23], stock: ['hotpot_set', 'hotpot_beef', 'hotpot_shrimp_slide', 'hotpot_tripe', 'soda', 'coconut'] },
    mall_books: { id: 'mall_books', name: '书咖·文创', hours: [9, 21], stock: ['cwb', 'notebook', 'pen', 'postcard', 'cloudmallow'] },
    mall_arcade: { id: 'mall_arcade', name: '星光电玩城', hours: [10, 23], stock: ['plush_cat', 'toy_bear', 'marble', 'chips', 'soda'] },
    mall_play: { id: 'mall_play', name: '桌游吧·卡牌屋', hours: [10, 23], stock: ['boardgame', 'cwb', 'notebook', 'pen', 'chips'] },
    mall_cinema: { id: 'mall_cinema', name: '千达影城·卖品部', hours: [9, 24], stock: ['popcorn', 'coke', 'cinema_combo', 'movie_ticket'] },
    mall_tailor: { id: 'mall_tailor', name: '改衣坊·裁缝铺', hours: [9, 21], stock: ['hairclip', 'handcream', 'scarf', 'tee'] },
    mall_food_light: { id: 'mall_food_light', name: '轻食吧', hours: [10, 21], stock: ['apple', 'orange', 'grape', 'water', 'fangjuan'] },
    // —— 天空王国新城（买完会拿在手上，按 G 可以递给别人）——
    sky_ticket: { id: 'sky_ticket', name: '自动售票机', hours: [0, 24], hold: true, stock: ['skyticket'] },
    sky_mart: { id: 'sky_mart', name: '新城站 · 便利店', hours: [0, 24], hold: true, stock: ['water', 'bread', 'skymeal', 'cloudmallow', 'skytea', 'snackbox', 'postcard'] },
    sky_gift: { id: 'sky_gift', name: '新生纪 · 纪念品店', hours: [0, 24], hold: true, stock: ['skymagnet', 'skysnowball', 'skypaper', 'skybook2', 'skyperfume', 'skydog', 'skypin', 'postcard'] },
    sky_vending: { id: 'sky_vending', name: '自动贩卖机', hours: [0, 24], hold: true, stock: ['water', 'skytea', 'cloudmallow'] }
  };

  // 外卖店铺（与实体店一一对应；delivery 为游戏分钟）
  var delivery = [
    { id: 'del_biduo', shop: 'biduofan', name: '比多饭', x: -908, z: 372, eta: 18, fee: 2, menu: ['curryrice', 'friedrice'] },
    { id: 'del_convenience', shop: 'convenience', name: '便利店', x: -900, z: 300, eta: 15, fee: 2, menu: ['bread', 'water', 'oden', 'snackbox'] },
    { id: 'del_seafood', shop: 'seafood', name: '海鲜排档', x: 380, z: 1150, eta: 35, fee: 4, menu: ['stinky', 'oden'] },
    { id: 'del_mall', shop: 'mall_3f', name: '商场 3F 美食广场', x: -200, z: 190, eta: 26, fee: 3, menu: ['steak', 'seaweedpancake', 'coconut'] }
  ];

  // 25 种海产图鉴（14 鱼 + 11 赶海；稀有度：普通 / 稀有 / 史诗 / 传说）
  var fish = [
    { id: 'smallcroaker', name: '小黄鱼', rarity: '普通', time: '白天', weather: '任意' },
    { id: 'hairtail', name: '带鱼', rarity: '普通', time: '傍晚', weather: '任意' },
    { id: 'pomfret', name: '银鲳', rarity: '普通', time: '清晨', weather: '任意' },
    { id: 'yellowfin', name: '黄鳍鲷', rarity: '普通', time: '白天', weather: '任意' },
    { id: 'eel', name: '海鳗', rarity: '普通', time: '深夜', weather: '任意' },
    { id: 'grouper', name: '石斑鱼', rarity: '稀有', time: '清晨', weather: '任意' },
    { id: 'redsnapper', name: '红鲷', rarity: '稀有', time: '傍晚', weather: '任意' },
    { id: 'squid', name: '荧光鱿鱼', rarity: '稀有', time: '深夜', weather: '任意' },
    { id: 'seabream', name: '方岛鲷', rarity: '稀有', time: '白天', weather: '雨' },
    { id: 'puffer', name: '小河豚', rarity: '稀有', time: '白天', weather: '任意' },
    { id: 'cod', name: '方岛鳕鱼', rarity: '史诗', time: '白天', weather: '任意' },
    { id: 'lobster', name: '大龙虾', rarity: '史诗', time: '深夜', weather: '任意' },
    { id: 'moonfish', name: '月亮鱼', rarity: '传说', time: '深夜', weather: '雨' },
    { id: 'koi', name: '方岛锦鲤', rarity: '传说', time: '任意', weather: '任意' },
    { id: 'clam', name: '花蛤', rarity: '普通', time: '赶海', weather: '任意' },
    { id: 'crab', name: '小螃蟹', rarity: '普通', time: '赶海', weather: '任意' },
    { id: 'mussel', name: '海虹', rarity: '普通', time: '赶海', weather: '任意' },
    { id: 'whelk', name: '海螺', rarity: '稀有', time: '赶海', weather: '任意' },
    { id: 'shell', name: '漂亮贝壳', rarity: '稀有', time: '赶海', weather: '任意' },
    { id: 'oyster', name: '牡蛎', rarity: '稀有', time: '赶海', weather: '任意' },
    { id: 'abalone', name: '鲍鱼', rarity: '史诗', time: '赶海', weather: '任意' },
    { id: 'seahorse', name: '海马', rarity: '史诗', time: '赶海', weather: '任意' },
    { id: 'pearl', name: '珍珠贝', rarity: '传说', time: '赶海', weather: '任意' }
  ];

  // 20 张方岛卡牌
  var cards = [
    '廿七·歪头杀', '方佳·倒车入海', '雪山·围巾之光', '廿七·猫装甲·量子', '小方·Hello World', '方方·装机大师',
    '方琪·蝴蝶结永动机', '玲阅·杀方案', '方岛之眼·云上黄昏', '环岛线·倒挂金钩', '信风号·穿云', '中央车站·水晶碗',
    '美食节·黑胡椒牛排', '泳池·落汤方', '楼梯下·秘密基地', '空铁·窗边坐席', '廿七·太空猫', '年兽·烟花夜',
    '海底隧道·鱼群', '来了就是方岛方'
  ];

  // 打工岗位
  var jobs = [
    { id: 'dish', name: '洗碗', place: 'biduofan', from: 10, to: 22, pay: 12, skill: 'cook', desc: '比多饭后厨洗碗，厨艺 +3。' },
    { id: 'fishbox', name: '搬鱼筐', place: 'pier', from: 6, to: 18, pay: 15, skill: 'body', desc: '码头搬鱼筐，体力 +3。' },
    { id: 'shopwatch', name: '看店', place: 'convenience', from: 10, to: 18, pay: 10, skill: 'social', desc: '便利店看店，社交 +3。' }
  ];

  XF.data.items = items;
  XF.data.shops = shops;
  XF.data.delivery = delivery;
  XF.data.fish = fish;
  XF.data.cards = cards;
  XF.data.jobs = jobs;
})();