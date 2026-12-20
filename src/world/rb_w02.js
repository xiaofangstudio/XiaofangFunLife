/* rb_w02.js —— 真实楼宇批次模块（由对应子代理独占编辑；契约见 realbld.js 顶部注释与 docs/realbld_contract.md）
 * 批次 W02：方岛西半片·西北街区，x∈[-941,-361], z∈[-582,366]，共 723 栋。
 * 每栋楼独立主题：住户气息（旧报纸/吉他/广场舞音响/婴儿车/宠物笼/腌菜坛子/电表箱/雨伞架…），
 * 窗内 rooms 组合逐栋不同，并可注册本模块专属窗内房间原型。
 */
(function () {
  var XF = (window.XF = window.XF || {});
  if (!XF.bld) return;

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

  // ---------- 本模块专属窗内房间原型 ----------
  // 旧报纸捆 + 纸箱 + 麻袋卷（收废品大爷家楼道窗）
  XF.bld.room('w02_newspaper', function (W, rng) {
    W.cell(0xe6dcc6, 0xc2b69c, 0xf6f2e8);
    // 墙角旧报纸摞
    for (var i = 0; i < 3; i++) {
      W.box(1.1, 0.14, 0.78, -W.w / 2 + 0.75, 0.1 + i * 0.15, W.d - 0.7, 0xd8cdb2);
      W.box(1.12, 0.03, 0.8, -W.w / 2 + 0.75, 0.17 + i * 0.15, W.d - 0.7, 0x8a7a5c);
    }
    // 纸箱
    W.box(0.7, 0.55, 0.6, W.w / 2 - 0.5, 0.28, W.d - 0.6, 0xc2a172);
    W.box(0.55, 0.42, 0.5, W.w / 2 - 0.55, 0.82, W.d - 0.7, 0xd0b284);
    // 麻袋卷
    W.cyl(0.28, 0.32, 0.6, -W.w / 2 + 0.55, 0.3, 0.55, 0xa8946a, 12);
  });

  // 立吉他 + 谱架 + 琴盒（琴行老板家楼道窗）
  XF.bld.room('w02_guitar', function (W, rng) {
    W.cell(0xe8e2d4, 0xb99a6c, 0xf6f2e8);
    // 靠墙琴盒（长盒）
    W.box(0.34, 1.5, 0.16, -W.w / 2 + 0.45, 0.78, W.d - 0.2, 0x5a4a34, 0.12);
    // 立吉他：琴身盒 + 琴颈
    var gx = W.w / 2 - 0.55, gz = W.d - 0.55;
    W.box(0.3, 0.42, 0.12, gx, 0.4, gz, 0x8a5a2e);
    W.box(0.12, 0.9, 0.08, gx, 1.15, gz, 0x6a4a2a);
    // 谱架
    W.box(0.5, 0.04, 0.34, 0, 0.95, W.d - 0.5, 0x3a444c);
    W.box(0.05, 0.8, 0.05, 0, 0.45, W.d - 0.5, 0x3a444c);
  });

  // ---------- 楼栋注册 ----------
  XF.bld.register({
    id: 'W02',
    buildings: [
      // 1) #429 居民楼 —— 收废品大爷：旧报纸堆 + 手推车 + 麻袋
      {
        x: -735.8, z: -108.5,
        name: '方岛西巷 429 号 · 收废品大爷住宅楼',
        wall: 0xe8ddc8, trim: 0xcfc2a4, frame: 0x5c6b74, door: 0x7a5236,
        rooms: ['w02_newspaper', 'storage', 'kitchen', 'livingSofa'],
        interior: {
          name: '429 号楼道',
          build: function (spec, api) {
            var w = 8.6, d = 6.6, h = 3.4;
            api.room(w, d, h, { floor: 0xc9bfa8, wall: 0xe8ddc8, ceil: 0xf6f2e8 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 旧报纸捆两摞（左后角）
            var nx = -w / 2 + 1.2, nz = -d / 2 + 1.1;
            for (var i = 0; i < 3; i++) {
              api.box(1.1, 0.16, 0.8, nx, 0.1 + i * 0.17, nz, 0xd8cdb2);
              api.box(1.12, 0.03, 0.82, nx, 0.18 + i * 0.17, nz, 0x8a7a5c);
            }
            api.collide(nx, nz, 1.3, 1.0);
            // 纸箱子三个（右后）
            var bx = w / 2 - 1.2;
            api.box(0.9, 0.7, 0.8, bx, 0.35, -d / 2 + 1.0, 0xc2a172);
            api.box(0.7, 0.55, 0.65, bx - 0.1, 0.97, -d / 2 + 1.15, 0xd0b284);
            api.box(0.6, 0.45, 0.55, bx + 0.2, 0.23, -d / 2 + 2.0, 0xb99462);
            api.collide(bx, -d / 2 + 1.4, 1.3, 1.6);
            // 编织麻袋卷（前左）
            api.cyl(0.32, 0.36, 0.7, -w / 2 + 1.0, 0.35, d / 2 - 1.2, 0xa8946a, { seg: 12 });
            api.cyl(0.28, 0.3, 0.55, -w / 2 + 1.75, 0.28, d / 2 - 1.0, 0x96845a, { seg: 12 });
            // 手推车（右前）
            var cx = w / 2 - 1.3, cz = d / 2 - 1.4;
            api.box(1.3, 0.35, 0.7, cx, 0.55, cz, 0x7a6a4a);
            api.cyl(0.26, 0.26, 0.08, cx - 0.55, 0.28, cz, 0x2a2a2a, { seg: 14, rx: Math.PI / 2 });
            api.cyl(0.26, 0.26, 0.08, cx + 0.55, 0.28, cz, 0x2a2a2a, { seg: 14, rx: Math.PI / 2 });
            api.box(0.06, 0.06, 0.7, cx + 0.62, 0.95, cz, 0x4a4a4a);
            api.collide(cx, cz, 1.5, 0.9);
            // 墙面手写回收牌
            api.text('旧 书 旧 报 回 收', 2.2, 0.4, 0, 2.3, -d / 2 + 0.06, 0, { fg: '#5a4a2a', bg: '#f0e6cc' });
            // 长椅 + 盆栽
            api.box(1.6, 0.08, 0.46, 0.6, 0.46, d / 2 - 0.8, 0xa87a52);
            api.box(0.09, 0.46, 0.42, -0.1, 0.23, d / 2 - 0.8, 0x4a4a4a);
            api.box(0.09, 0.46, 0.42, 1.3, 0.23, d / 2 - 0.8, 0x4a4a4a);
            api.cyl(0.2, 0.16, 0.4, -w / 2 + 0.5, 0.22, -d / 2 + 2.4, 0x8a6a52, { seg: 12 });
            api.sph(0.3, -w / 2 + 0.5, 0.8, -d / 2 + 2.4, 0x5a9a50, { sy: 1.25 });
            api.spot('papers', nx, nz + 0.6, 1.9, '看看旧报纸', api.talk('一摞摞捆好的旧报纸，大爷说攒够了就拉去废品站换酒钱。'));
            api.spot('cart', cx, cz, 1.9, '手推车', api.talk('铁皮手推车，车轮上还沾着泥。'));
            return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 2) #430 居民楼 —— 琴行老板：楼道口吉他 + 谱架 + 吉他盒 + 音箱
      {
        x: -735.7, z: -90.9,
        name: '方岛西巷 430 号 · 琴行老板住宅楼',
        wall: 0xe6e2d8, trim: 0xc9c2b2, frame: 0x4f5a62, door: 0x6a4a34,
        rooms: ['w02_guitar', 'musicRoom', 'livingTV', 'bedroom'],
        interior: {
          name: '430 号楼道',
          build: function (spec, api) {
            var w = 8.6, d = 6.8, h = 3.5;
            api.room(w, d, h, { floor: 0xc0a478, wall: 0xe6e2d8, ceil: 0xf7f4ec });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 墙角立吉他（琴身椭球 + 琴颈 + 琴弦）
            var gx = -w / 2 + 1.1, gz = -d / 2 + 1.2;
            api.sph(0.34, gx, 0.42, gz, 0x8a5a2e, { sy: 1.15 });
            api.sph(0.24, gx, 0.78, gz, 0x9a6a36, { sy: 1.05 });
            api.box(0.1, 0.85, 0.07, gx, 1.25, gz, 0x6a4a2a);
            api.box(0.04, 0.3, 0.06, gx, 1.72, gz, 0x3a2a1a);
            api.collide(gx, gz, 0.8, 0.8);
            // 谱架（中后）
            var sx = 0.4, sz = -d / 2 + 1.3;
            api.box(0.6, 0.04, 0.38, sx, 0.98, sz, 0x3a444c);
            api.box(0.05, 0.85, 0.05, sx, 0.45, sz, 0x3a444c);
            api.box(0.4, 0.26, 0.02, sx, 1.0, sz + 0.02, 0xf4f0e0);
            api.collide(sx, sz, 0.8, 0.7);
            // 靠墙吉他盒（右后，两只竖盒）
            api.box(0.34, 1.55, 0.16, w / 2 - 1.1, 0.78, -d / 2 + 0.5, 0x5a4a34, { ry: 0.12 });
            api.box(0.3, 1.4, 0.14, w / 2 - 0.55, 0.7, -d / 2 + 0.5, 0x4a3a2c, { ry: -0.1 });
            api.collide(w / 2 - 0.8, -d / 2 + 0.5, 0.9, 0.5);
            // 音箱（右前）
            var ax = w / 2 - 1.4, az = d / 2 - 1.5;
            api.box(0.62, 0.72, 0.5, ax, 0.36, az, 0x2f3a40);
            api.cyl(0.2, 0.2, 0.05, ax, 0.42, az + 0.26, 0x161c20, { seg: 14, rx: Math.PI / 2 });
            api.cyl(0.13, 0.13, 0.05, ax, 0.68, az + 0.26, 0x161c20, { seg: 14, rx: Math.PI / 2 });
            api.collide(ax, az, 0.8, 0.7);
            // 小方凳 + 墙上乐谱板
            api.cyl(0.22, 0.24, 0.42, -w / 2 + 1.5, 0.21, d / 2 - 1.3, 0x9a7248, { seg: 12 });
            api.box(1.7, 0.85, 0.06, 0, 1.9, -d / 2 + 0.05, 0xd8c8a4);
            for (var p = 0; p < 4; p++) api.box(0.3, 0.36, 0.02, -0.6 + p * 0.4, 1.95, -d / 2 + 0.09, 0xf4f0e0);
            api.text('琴 行 楼 道', 1.6, 0.34, 0, 2.6, -d / 2 + 0.06, 0, { fg: '#4a3a22', bg: '#eee2c4' });
            api.spot('guitar', gx, gz, 1.9, '看看吉他', api.talk('一把磨得发亮的木吉他，指板上全是汗渍留下的包浆。'));
            api.spot('stand', sx, sz, 1.9, '谱架', api.talk('谱架上摊着半页五线谱，记号画得密密麻麻。'));
            return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 3) #421 居民楼 —— 广场舞音响 + 折叠椅 + 彩扇丝巾
      {
        x: -734.5, z: -131.8,
        name: '方岛西巷 421 号 · 广场舞队住宅楼',
        wall: 0xece4d4, trim: 0xd2c6ae, frame: 0x5c6b74, door: 0x7a5236,
        rooms: ['livingSofa', 'dining', 'study', 'musicRoom'],
        interior: {
          name: '421 号楼道',
          build: function (spec, api) {
            var w = 8.8, d = 6.8, h = 3.5;
            api.room(w, d, h, { floor: 0xd2c6b2, wall: 0xece4d4, ceil: 0xf8f5ee });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 双喇叭广场舞音响（后左）
            var sx = -w / 2 + 1.5, sz = -d / 2 + 1.3;
            api.box(0.72, 1.0, 0.5, sx, 0.5, sz, 0x3a444c);
            api.cyl(0.26, 0.26, 0.06, sx, 0.68, sz + 0.26, 0x181e22, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.18, 0.18, 0.06, sx, 0.3, sz + 0.26, 0x181e22, { seg: 16, rx: Math.PI / 2 });
            api.box(0.06, 0.7, 0.06, sx, 1.25, sz, 0x2a3238);
            api.cyl(0.1, 0.1, 0.05, sx, 1.62, sz, 0x2a3238, { seg: 12 });
            api.collide(sx, sz, 0.9, 0.8);
            // 折叠椅四把（后右，两排）
            var chairCols = [0x9a5a4a, 0x4f7a9a, 0x6f8f6a, 0xb08a5a];
            for (var i = 0; i < 4; i++) {
              var cx2 = w / 2 - 2.0 + (i % 2) * 1.0, cz2 = -d / 2 + 1.1 + Math.floor(i / 2) * 1.1;
              api.box(0.5, 0.06, 0.44, cx2, 0.45, cz2, chairCols[i]);
              api.box(0.5, 0.42, 0.06, cx2, 0.68, cz2 - 0.2, chairCols[i]);
              api.box(0.05, 0.42, 0.05, cx2 - 0.2, 0.21, cz2 + 0.16, 0x5a5a5a);
              api.box(0.05, 0.42, 0.05, cx2 + 0.2, 0.21, cz2 + 0.16, 0x5a5a5a);
            }
            api.collide(w / 2 - 1.5, -d / 2 + 1.6, 2.2, 1.6);
            // 靠椅摞着的彩扇 / 丝巾（前左）
            var fx = -w / 2 + 1.3, fz = d / 2 - 1.3;
            api.sph(0.22, fx, 0.25, fz, 0xd05a7a, { sy: 0.7 });
            api.box(0.1, 0.3, 0.06, fx, 0.55, fz, 0xd05a7a);
            api.sph(0.2, fx + 0.5, 0.22, fz + 0.1, 0xe0a044, { sy: 0.7 });
            api.box(0.1, 0.28, 0.06, fx + 0.5, 0.5, fz + 0.1, 0xe0a044);
            api.collide(fx, fz, 1.1, 0.8);
            // 长凳（前右）
            api.box(1.8, 0.08, 0.46, w / 2 - 1.4, 0.46, d / 2 - 0.9, 0xa87a52);
            api.box(0.09, 0.46, 0.42, w / 2 - 2.2, 0.23, d / 2 - 0.9, 0x4a4a4a);
            api.box(0.09, 0.46, 0.42, w / 2 - 0.6, 0.23, d / 2 - 0.9, 0x4a4a4a);
            // 墙上红牌 + 灭火器 + 垃圾桶
            api.text('广 场 舞 队 活 动 室', 2.6, 0.4, 0, 2.4, -d / 2 + 0.06, 0, { fg: '#f0f0ea', bg: '#a83228' });
            api.box(0.1, 0.7, 0.3, w / 2 - 0.12, 0.55, d / 2 - 2.6, 0xc23a32);
            api.cyl(0.16, 0.16, 0.5, -w / 2 + 0.5, 0.25, d / 2 - 0.8, 0x6a747c, { seg: 12 });
            api.spot('speaker', sx, sz, 2.0, '看看音响', api.talk('大功率广场舞音响，背带磨得发白，一按开关整条巷子都听得见。'));
            api.spot('fans', fx, fz, 1.9, '彩扇丝巾', api.talk('几把秧歌彩扇和丝巾叠在一起，颜色一个比一个艳。'));
            return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 4) #420 商住楼 —— 巷口便民杂货铺
      {
        x: -749.1, z: -132.4,
        name: '方岛西巷 420 号 · 便民杂货铺',
        wall: 0xeadfc8, trim: 0xc8b896, frame: 0x55616a, door: 0x8a5a3a,
        rooms: ['pantry', 'shopDisplay', 'storage', 'pantryRoom'],
        interior: {
          name: '420 号杂货铺',
          build: function (spec, api) {
            var w = 10, d = 7.6, h = 3.6;
            api.room(w, d, h, { floor: 0xc8b894, wall: 0xeadfc8, ceil: 0xf8f4ea });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 两组木货架（后墙左右）
            function shelf(sx, sz, col) {
              for (var lv = 0; lv < 3; lv++) api.box(2.4, 0.07, 0.8, sx, 0.55 + lv * 1.05, sz, col);
              api.box(0.07, 3.0, 0.07, sx - 1.15, 1.5, sz - 0.35, 0x5a4a34);
              api.box(0.07, 3.0, 0.07, sx + 1.15, 1.5, sz - 0.35, 0x5a4a34);
              api.box(0.07, 3.0, 0.07, sx - 1.15, 1.5, sz + 0.35, 0x5a4a34);
              api.box(0.07, 3.0, 0.07, sx + 1.15, 1.5, sz + 0.35, 0x5a4a34);
              for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 4; k++) {
                if (k % 2) api.cyl(0.1, 0.11, 0.34, sx - 0.85 + k * 0.55, 0.55 + lv2 * 1.05 + 0.2, sz, 0xb85a4a, { seg: 10 });
                else api.box(0.22, 0.3, 0.2, sx - 0.85 + k * 0.55, 0.55 + lv2 * 1.05 + 0.17, sz, 0xd8c89a);
              }
              api.collide(sx, sz, 2.5, 0.9);
            }
            shelf(-w / 2 + 2.0, -d / 2 + 1.4, 0x8a6a44);
            shelf(w / 2 - 2.0, -d / 2 + 1.4, 0x7a5a3c);
            // 柜台（右前）
            var qx = w / 2 - 1.6, qz = d / 2 - 1.6;
            api.box(2.6, 0.95, 0.8, qx, 0.48, qz, 0x9a7248);
            api.box(2.7, 0.08, 0.9, qx, 0.99, qz, 0xe8ddc2);
            api.collide(qx, qz, 2.8, 1.0);
            // 木盘秤（柜台面）
            api.box(0.28, 0.1, 0.18, qx - 0.7, 1.08, qz, 0x6a4a2a);
            api.box(0.05, 0.34, 0.05, qx - 0.7, 1.28, qz, 0x6a4a2a);
            api.cyl(0.16, 0.16, 0.05, qx - 0.7, 1.46, qz, 0xc8b46a, { seg: 12 });
            // 麻袋 + 纸箱（左前）
            api.cyl(0.34, 0.38, 0.7, -w / 2 + 1.2, 0.35, d / 2 - 1.4, 0xa8946a, { seg: 12 });
            api.box(0.8, 0.6, 0.7, -w / 2 + 2.3, 0.3, d / 2 - 1.3, 0xc2a172);
            // 招牌 + 价目牌
            api.text('便 民 杂 货', 2.6, 0.5, 0, 2.5, -d / 2 + 0.06, 0, { fg: '#5a3a1a', bg: '#f2e4c4' });
            api.box(0.9, 1.1, 0.06, -w / 2 + 0.5, 1.5, d / 2 - 1.0, 0x3a444c);
            api.text('油盐酱醋 日用百货', 0.86, 0.3, -w / 2 + 0.5, 1.6, d / 2 - 0.96, Math.PI / 2, { fg: '#f0f0ea' });
            api.spot('shelf', -w / 2 + 2.0, -d / 2 + 2.2, 2.0, '货架', api.talk('货架上摆着酱油、盐、饼干和洗衣粉，都是街坊邻居常买的。'));
            api.spot('counter', qx, qz, 2.0, '柜台', api.talk('柜台上摆着老式盘秤，秤砣擦得锃亮。'));
            return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 5) #492 居民楼 —— 年轻父母家：婴儿车 + 尿布置物架
      {
        x: -713.1, z: -96.2,
        name: '方岛西巷 492 号 · 年轻父母住宅楼',
        wall: 0xeef0ec, trim: 0xd4d8d0, frame: 0x5a6a72, door: 0x6a5240,
        rooms: ['kidRoom', 'bedroom', 'laundry', 'livingSofa'],
        interior: {
          name: '492 号楼道',
          build: function (spec, api) {
            var w = 8.6, d = 6.6, h = 3.4;
            api.room(w, d, h, { floor: 0xd8dcd2, wall: 0xeef0ec, ceil: 0xf8f9f6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 婴儿车（后左）
            var bx = -w / 2 + 1.6, bz = -d / 2 + 1.4;
            api.sph(0.3, bx, 0.86, bz, 0x7fb0d8, { sy: 0.72, sz: 0.9 });
            api.box(0.5, 0.22, 0.5, bx, 0.5, bz, 0x6fa0c8);
            api.cyl(0.22, 0.22, 0.07, bx - 0.3, 0.22, bz, 0x2a2a2a, { seg: 14, rx: Math.PI / 2 });
            api.cyl(0.22, 0.22, 0.07, bx + 0.3, 0.22, bz, 0x2a2a2a, { seg: 14, rx: Math.PI / 2 });
            api.box(0.06, 0.5, 0.06, bx, 0.95, bz - 0.32, 0x4a5a66);
            api.box(0.3, 0.12, 0.22, bx, 0.3, bz + 0.34, 0x88b8d8);
            api.collide(bx, bz, 0.9, 0.9);
            // 尿布 / 母婴置物架（后右）
            var rx = w / 2 - 1.5, rz = -d / 2 + 1.3;
            for (var lv = 0; lv < 3; lv++) api.box(1.4, 0.06, 0.5, rx, 0.4 + lv * 0.85, rz, 0x9aa8b0);
            api.box(0.06, 2.3, 0.06, rx - 0.65, 1.15, rz - 0.2, 0x7a8a92);
            api.box(0.06, 2.3, 0.06, rx + 0.65, 1.15, rz - 0.2, 0x7a8a92);
            api.box(0.06, 2.3, 0.06, rx - 0.65, 1.15, rz + 0.2, 0x7a8a92);
            api.box(0.06, 2.3, 0.06, rx + 0.65, 1.15, rz + 0.2, 0x7a8a92);
            for (var k = 0; k < 3; k++) {
              api.box(0.3, 0.24, 0.22, rx - 0.4 + k * 0.4, 0.55, rz, 0xf2e8e0);
              api.cyl(0.07, 0.08, 0.26, rx - 0.4 + k * 0.4, 1.38, rz, 0xbfe0f0, { seg: 10 });
            }
            api.collide(rx, rz, 1.6, 0.7);
            // 小摇椅 + 母婴纸箱（前左）
            var yx = -w / 2 + 1.3, yz = d / 2 - 1.3;
            api.box(0.55, 0.1, 0.5, yx, 0.4, yz, 0xd8c8b8);
            api.box(0.55, 0.5, 0.08, yx, 0.66, yz - 0.22, 0xd8c8b8);
            api.box(0.12, 0.18, 0.12, yx - 0.2, 0.2, yz + 0.18, 0x6a6a6a);
            api.box(0.12, 0.18, 0.12, yx + 0.2, 0.2, yz + 0.18, 0x6a6a6a);
            api.box(0.8, 0.55, 0.7, -w / 2 + 2.4, 0.28, d / 2 - 1.2, 0xc8d4c0);
            // 软包长凳（前右）+ 墙上婴儿画
            api.box(1.7, 0.16, 0.5, w / 2 - 1.3, 0.32, d / 2 - 0.9, 0xc8d8e0);
            api.box(1.7, 0.3, 0.1, w / 2 - 1.3, 0.5, d / 2 - 1.12, 0xb8c8d4);
            api.text('宝 宝 专 用 提 醒', 2.2, 0.36, 0, 2.3, -d / 2 + 0.06, 0, { fg: '#4a6a7a', bg: '#eef4f6' });
            api.spot('stroller', bx, bz, 1.9, '看看婴儿车', api.talk('婴儿车挂着小奶瓶袋，车篷上缝了个布老虎。'));
            api.spot('shelf', rx, rz, 1.9, '母婴置物架', api.talk('架子上码着纸尿裤、婴儿湿巾和小玻璃瓶，整整齐齐。'));
            return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 6) #491 商住楼 —— 街角宠物店
      {
        x: -712.6, z: -113.8,
        name: '方岛西巷 491 号 · 阿喵阿汪宠物店',
        wall: 0xe8efea, trim: 0xc6d6cc, frame: 0x4f6a5a, door: 0x5a7a5a,
        rooms: ['petRoom', 'pantry', 'shopDisplay', 'storage'],
        interior: {
          name: '491 号宠物店',
          build: function (spec, api) {
            var w = 9.6, d = 7.6, h = 3.6;
            api.room(w, d, h, { floor: 0xc6d6cc, wall: 0xe8efea, ceil: 0xf7faf6 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 猫爬架（后左）
            var tx = -w / 2 + 1.7, tz = -d / 2 + 1.5;
            api.cyl(0.09, 0.09, 2.2, tx, 1.1, tz, 0xb89a6a, { seg: 10 });
            api.box(0.7, 0.08, 0.6, tx, 1.0, tz, 0xc8a878);
            api.box(0.6, 0.08, 0.5, tx + 0.25, 1.7, tz - 0.1, 0xc8a878);
            api.sph(0.3, tx - 0.15, 2.15, tz, 0xd8c8a8, { sy: 0.85 });
            api.sph(0.12, tx + 0.3, 1.75, tz - 0.1, 0xe0a0b0, { sy: 1.2 });
            api.collide(tx, tz, 0.9, 0.9);
            // 铁笼两只（后右）
            function cage(cx, cz, col) {
              api.box(1.1, 1.2, 0.9, cx, 0.6, cz, 0x8a9a92, { rough: 0.5 });
              for (var b = -0.45; b <= 0.45; b += 0.22) api.box(0.03, 1.1, 0.03, cx + b, 0.6, cz + 0.46, col);
              api.box(0.9, 0.12, 0.7, cx, 0.12, cz, 0xd8dcd2);
              api.collide(cx, cz, 1.2, 1.0);
            }
            cage(w / 2 - 2.3, -d / 2 + 1.5, 0x5a6a62);
            cage(w / 2 - 1.0, -d / 2 + 1.5, 0x5a6a62);
            // 鱼缸（前左）
            var fx = -w / 2 + 1.5, fz = d / 2 - 1.4;
            api.box(1.3, 0.7, 0.5, fx, 0.45, fz, 0x9fc8d8, { rough: 0.3 });
            api.box(1.15, 0.42, 0.4, fx, 0.4, fz, 0x6fb4cc, { rough: 0.3 });
            api.sph(0.08, fx - 0.3, 0.45, fz, 0xf0a04a, { sy: 0.7 });
            api.sph(0.07, fx + 0.25, 0.35, fz + 0.05, 0xe0706a, { sy: 0.7 });
            api.collide(fx, fz, 1.5, 0.7);
            // 货架（粮袋 / 罐头）（前右）
            var sx = w / 2 - 1.6, sz = d / 2 - 1.3;
            for (var lv = 0; lv < 2; lv++) api.box(1.6, 0.07, 0.6, sx, 0.4 + lv * 0.8, sz, 0x7a8a7a);
            api.box(0.06, 1.7, 0.06, sx - 0.75, 0.85, sz - 0.24, 0x5a6a5a);
            api.box(0.06, 1.7, 0.06, sx + 0.75, 0.85, sz - 0.24, 0x5a6a5a);
            api.box(0.06, 1.7, 0.06, sx - 0.75, 0.85, sz + 0.24, 0x5a6a5a);
            api.box(0.06, 1.7, 0.06, sx + 0.75, 0.85, sz + 0.24, 0x5a6a5a);
            for (var k = 0; k < 3; k++) api.box(0.32, 0.4, 0.24, sx - 0.45 + k * 0.45, 0.62, sz, 0xd8c8a0);
            // 食盆 + 毛巾堆 + 招牌
            api.cyl(0.18, 0.14, 0.1, -w / 2 + 0.5, 0.05, d / 2 - 0.6, 0xb8c8c0, { seg: 12 });
            api.box(0.5, 0.18, 0.4, 0.2, 0.09, d / 2 - 0.7, 0xc8d8d0);
            api.text('阿 喵 阿 汪 宠 物 店', 2.8, 0.42, 0, 2.5, -d / 2 + 0.06, 0, { fg: '#f0f0ea', bg: '#3f7a5a' });
            api.spot('catTree', tx, tz, 2.0, '猫爬架', api.talk('猫爬架上磨着爪印，顶层小窝里蜷着一只打盹的橘猫。'));
            api.spot('tank', fx, fz, 1.9, '鱼缸', api.talk('鱼缸里水草轻轻晃，两条小金鱼追着气泡游。'));
            return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 7) #431 居民楼 —— 腌菜坛子 + 电表箱 + 牛皮癣广告
      {
        x: -735.7, z: -73.2,
        name: '方岛西巷 431 号 · 腌菜大爷住宅楼',
        wall: 0xe4dcc6, trim: 0xc6baa0, frame: 0x55616a, door: 0x7a5236,
        rooms: ['kitchen', 'elderRoom', 'teaRoom', 'storage'],
        interior: {
          name: '431 号楼道',
          build: function (spec, api) {
            var w = 8.6, d = 6.6, h = 3.4;
            api.room(w, d, h, { floor: 0xb8a886, wall: 0xe4dcc6, ceil: 0xf6f2e8 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 一排腌菜坛子（后左）
            var jars = [
              [-w / 2 + 0.9, -d / 2 + 1.0, 0.26, 0.62],
              [-w / 2 + 1.7, -d / 2 + 1.15, 0.22, 0.52],
              [-w / 2 + 1.1, -d / 2 + 2.0, 0.2, 0.46]
            ];
            for (var i = 0; i < jars.length; i++) {
              var jx = jars[i][0], jz = jars[i][1], jr = jars[i][2], jh = jars[i][3];
              api.cyl(jr, jr * 1.12, jh, jx, jh / 2, jz, 0x8a6238, { seg: 12 });
              api.cyl(jr * 0.45, jr * 0.5, 0.14, jx, jh + 0.07, jz, 0x6a4a26, { seg: 10 });
              api.collide(jx, jz, jr * 2.2, jr * 2.2);
            }
            // 大腌菜缸（后右）
            var gx = w / 2 - 1.4, gz = -d / 2 + 1.3;
            api.cyl(0.42, 0.46, 0.6, gx, 0.3, gz, 0x7a5a34, { seg: 14 });
            api.cyl(0.36, 0.36, 0.06, gx, 0.62, gz, 0x5a4226, { seg: 14 });
            api.collide(gx, gz, 1.0, 1.0);
            // 竹筐两只（前左）
            api.cyl(0.3, 0.34, 0.36, -w / 2 + 1.1, 0.18, d / 2 - 1.2, 0xa8945a, { seg: 12 });
            api.cyl(0.24, 0.28, 0.3, -w / 2 + 1.8, 0.15, d / 2 - 1.0, 0x96844a, { seg: 12 });
            // 墙挂串菜：红辣椒 + 蒜（后墙）
            for (var s = 0; s < 5; s++) {
              api.sph(0.07, -0.7 + s * 0.32, 1.75, -d / 2 + 0.08, 0xc83a2a, { sy: 1.3 });
              api.sph(0.06, -0.7 + s * 0.32, 1.45, -d / 2 + 0.08, 0xe8e2d0, { sy: 1.15 });
            }
            // 电表箱（右墙靠前）
            var mx = w / 2 - 0.18, mz = d / 2 - 1.8;
            api.box(0.34, 0.9, 0.6, mx, 1.5, mz, 0x7a848a);
            api.cyl(0.09, 0.09, 0.04, mx - 0.18, 1.62, mz - 0.12, 0xd8e0e0, { seg: 12, ry: Math.PI / 2 });
            api.cyl(0.09, 0.09, 0.04, mx - 0.18, 1.62, mz + 0.12, 0xd8e0e0, { seg: 12, ry: Math.PI / 2 });
            api.box(0.04, 0.12, 0.16, mx - 0.18, 1.3, mz, 0xc23a32);
            api.collide(mx, mz, 0.4, 0.7);
            // 牛皮癣广告纸几张（左墙）
            var ads = [0xe0a0a0, 0xa0c0e0, 0xe0d090, 0xf2f2f2, 0xb8d8b0];
            for (var a = 0; a < 5; a++) api.box(0.03, 0.3, 0.22, -w / 2 + 0.05, 1.55 - Math.floor(a / 2) * 0.36, -d / 2 + 1.0 + (a % 2) * 0.32, ads[a]);
            // 旧木凳 + 搪瓷缸
            api.box(0.44, 0.06, 0.4, 0.3, 0.36, d / 2 - 0.9, 0x8a6a44);
            api.box(0.07, 0.34, 0.07, 0.14, 0.17, d / 2 - 0.78, 0x6a4a2a);
            api.box(0.07, 0.34, 0.07, 0.46, 0.17, d / 2 - 0.78, 0x6a4a2a);
            api.cyl(0.08, 0.09, 0.14, 0.3, 0.46, d / 2 - 0.9, 0xe8e4dc, { seg: 10 });
            api.spot('jars', -w / 2 + 1.3, -d / 2 + 1.6, 2.0, '看看腌菜坛', api.talk('一排瓦坛封着黄泥封口，大爷说头坛雪里蕻要等到立冬才开盖。'));
            api.spot('meter', mx, mz, 1.9, '电表箱', api.talk('老式电表箱滋滋地跳字，箱盖贴满了撕不干净的小广告。'));
            return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 8) #419 商住楼 —— 街角修车修理铺
      {
        x: -765.2, z: -132.4,
        name: '方岛西巷 419 号 · 老陈修理铺',
        wall: 0xdcd6c8, trim: 0xbcb4a4, frame: 0x4a525a, door: 0x5a4a3a,
        rooms: ['workshop', 'warehouse', 'storage', 'dutyRoom'],
        interior: {
          name: '419 号修理铺',
          build: function (spec, api) {
            var w = 10, d = 7.8, h = 3.8;
            api.room(w, d, h, { floor: 0x9a9484, wall: 0xdcd6c8, ceil: 0xeae6dc, skirt: 0x6a6e70 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 修理工作台（后左）
            var wx = -w / 2 + 2.3, wz = -d / 2 + 1.5;
            api.box(2.6, 0.09, 1.0, wx, 0.92, wz, 0x8a7256);
            api.box(0.12, 0.86, 0.9, wx - 1.2, 0.43, wz, 0x5a5a58);
            api.box(0.12, 0.86, 0.9, wx + 1.2, 0.43, wz, 0x5a5a58);
            api.box(0.7, 0.3, 0.5, wx - 0.3, 0.72, wz, 0x6a6a66);
            // 台钳
            api.box(0.3, 0.22, 0.24, wx + 0.9, 1.08, wz, 0x7a828a);
            api.box(0.1, 0.14, 0.26, wx + 0.9, 1.2, wz, 0x5a626a);
            api.collide(wx, wz, 2.8, 1.2);
            // 工具墙（后墙左）
            api.box(1.9, 1.3, 0.06, wx, 2.0, -d / 2 + 0.06, 0x6a6a5c);
            var toolCols = [0x3a444c, 0x8a5a3a, 0x4a5a66, 0x6a6a62, 0x9a7248];
            for (var t = 0; t < 5; t++) {
              api.box(0.08, 0.5, 0.04, wx - 0.7 + t * 0.35, 2.0, -d / 2 + 0.11, toolCols[t]);
              api.box(0.16, 0.12, 0.04, wx - 0.7 + t * 0.35, 1.72, -d / 2 + 0.11, toolCols[t]);
            }
            // 零件盒一排（后右）
            var px = w / 2 - 1.8, pz = -d / 2 + 1.4;
            var binCols = [0xd08a5a, 0x5a8aa0, 0x8a9a6a, 0xb0b0b0];
            for (var lv = 0; lv < 2; lv++) for (var k = 0; k < 3; k++) {
              api.box(0.5, 0.32, 0.4, px - 0.6 + k * 0.6, 0.22 + lv * 0.45, pz, binCols[(lv * 3 + k) % 4]);
            }
            api.collide(px, pz, 1.9, 0.7);
            // 轮胎两只（前右）
            var tx = w / 2 - 1.5, tz = d / 2 - 1.6;
            api.cyl(0.4, 0.4, 0.18, tx, 0.4, tz, 0x222222, { seg: 16, rx: Math.PI / 2 });
            api.cyl(0.2, 0.2, 0.2, tx, 0.4, tz, 0x8a8a8a, { seg: 12, rx: Math.PI / 2 });
            api.cyl(0.34, 0.34, 0.16, tx - 0.9, 0.34, tz + 0.2, 0x2a2a2a, { seg: 16, rx: Math.PI / 2 });
            api.collide(tx - 0.45, tz + 0.1, 1.6, 0.8);
            // 零件筐 + 工作台灯 + 地面机油垫
            api.box(0.6, 0.4, 0.5, -w / 2 + 1.0, 0.2, d / 2 - 1.3, 0x6a747c);
            api.box(0.1, 0.5, 0.1, wx + 0.4, 1.3, wz - 0.3, 0x3a444c);
            api.box(0.3, 0.12, 0.2, wx + 0.4, 1.58, wz - 0.3, 0xfff0c0, { basic: true });
            api.box(1.6, 0.02, 1.0, -0.6, 0.03, d / 2 - 0.9, 0x3a3a36);
            api.text('修 理 铺 · 换 胎 补 胎 紧 螺 丝', 3.4, 0.4, 0, 2.9, -d / 2 + 0.06, 0, { fg: '#3a3a32', bg: '#e8e2d2' });
            api.spot('bench', wx, wz, 2.1, '工作台', api.talk('台面上油污发亮，扳手一字排开，台钳夹着半截车轴。'));
            api.spot('tire', tx, tz, 1.9, '轮胎', api.talk('补好的轮胎摞在墙边，气门芯还挂着小橡皮帽。'));
            return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 9) #485 居民楼 —— 雨伞架 + 电瓶车 + 快递柜
      {
        x: -713.2, z: -132.4,
        name: '方岛西巷 485 号 · 电瓶车居民楼',
        wall: 0xe8e6dc, trim: 0xcac6b6, frame: 0x5c6b74, door: 0x6a5240,
        rooms: ['livingTV', 'study', 'laundry', 'storage'],
        interior: {
          name: '485 号楼道',
          build: function (spec, api) {
            var w = 8.8, d = 6.8, h = 3.5;
            api.room(w, d, h, { floor: 0xc8c2b4, wall: 0xe8e6dc, ceil: 0xf8f6f0 });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 雨伞架（后左）
            var ux = -w / 2 + 1.3, uz = -d / 2 + 1.2;
            api.cyl(0.24, 0.26, 0.5, ux, 0.25, uz, 0x4a6a8a, { seg: 12 });
            var umbCols = [0xc23a32, 0x2f5a8a, 0x3a6a4a, 0xd08a2a];
            for (var i = 0; i < 4; i++) {
              var uy = 0.35, ux2 = ux - 0.12 + i * 0.08;
              api.box(0.05, 0.85, 0.05, ux2, uy, uz, umbCols[i]);
              api.cyl(0.09, 0.02, 0.18, ux2, 0.88, uz, umbCols[i], { seg: 8 });
            }
            api.collide(ux, uz, 0.6, 0.6);
            // 电瓶车（后右）
            var ex = w / 2 - 1.6, ez = -d / 2 + 1.5;
            api.box(1.2, 0.16, 0.36, ex, 0.42, ez, 0x3a6a9a);
            api.box(0.42, 0.5, 0.32, ex + 0.45, 0.78, ez, 0x2f5a8a);
            api.box(0.3, 0.08, 0.28, ex - 0.2, 0.72, ez, 0x2a2e32);
            api.cyl(0.24, 0.24, 0.08, ex - 0.5, 0.26, ez, 0x222222, { seg: 14, rx: Math.PI / 2 });
            api.cyl(0.24, 0.24, 0.08, ex + 0.55, 0.26, ez, 0x222222, { seg: 14, rx: Math.PI / 2 });
            api.box(0.05, 0.05, 0.5, ex + 0.55, 1.1, ez, 0x2a2a2a);
            api.box(0.08, 0.1, 0.04, ex + 0.68, 0.6, ez, 0xffb04a, { basic: true });
            api.collide(ex, ez, 1.5, 0.7);
            // 快递柜一排（前左）
            var kx = -w / 2 + 1.7, kz = d / 2 - 1.4;
            api.box(1.6, 1.9, 0.6, kx, 0.95, kz, 0x2f6ab0);
            for (var ck = 0; ck < 3; ck++) for (var ck2 = 0; ck2 < 3; ck2++) api.box(0.42, 0.42, 0.02, kx - 0.5 + ck * 0.5, 0.5 + ck2 * 0.55, kz + 0.31, 0xd8e0e6);
            api.text('快 递 柜', 0.9, 0.2, kx - 0.38, 1.82, kz + 0.32, 0, { fg: '#ffffff' });
            api.collide(kx, kz, 1.7, 0.8);
            // 头盔 + 鞋柜 + 消防箱 + 公告栏（前右）
            api.sph(0.18, w / 2 - 1.6, 0.2, d / 2 - 1.3, 0xd05a3a, { sy: 0.8 });
            api.box(0.9, 1.0, 0.3, w / 2 - 1.6, 0.5, d / 2 - 0.6, 0x8a6a44);
            api.box(0.06, 0.7, 0.3, w / 2 - 0.12, 0.55, d / 2 - 2.6, 0xc23a32);
            api.box(0.07, 0.8, 1.2, w / 2 - 0.05, 1.55, -d / 2 + 2.4, 0x6a8a9a);
            api.box(0.03, 0.64, 1.02, w / 2 - 0.1, 1.55, -d / 2 + 2.4, 0xf4f0e0);
            api.spot('ebike', ex, ez, 2.0, '看看电瓶车', api.talk('擦得锃亮的电瓶车，车筐里塞着刚取的快递。'));
            api.spot('locker', kx, kz, 2.0, '快递柜', api.talk('一排蓝色快递柜，柜格上亮着取件指示灯。'));
            return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
          }
        }
      },

      // 10) #493 居民楼 —— 退休教师：鸟笼 + 字画 + 藤椅
      {
        x: -712.4, z: -78.6,
        name: '方岛西巷 493 号 · 退休教师住宅楼',
        wall: 0xeee6d6, trim: 0xd0c4a8, frame: 0x4f5a62, door: 0x7a5236,
        rooms: ['elderRoom', 'study', 'teaRoom', 'libraryRoom'],
        interior: {
          name: '493 号楼道',
          build: function (spec, api) {
            var w = 8.6, d = 6.6, h = 3.4;
            api.room(w, d, h, { floor: 0xc0a878, wall: 0xeee6d6, ceil: 0xf8f5ee });
            api.exitSpot(0, d / 2 - 1.0, '推门出去');
            // 两把老藤椅（后左）
            function chair(cx, cz, ry) {
              api.box(0.56, 0.09, 0.5, cx, 0.4, cz, 0xa88452);
              api.box(0.56, 0.55, 0.08, cx, 0.68, cz - 0.22, 0xa88452);
              api.box(0.08, 0.3, 0.46, cx - 0.3, 0.5, cz, 0x96743f);
              api.box(0.08, 0.3, 0.46, cx + 0.3, 0.5, cz, 0x96743f);
              api.box(0.07, 0.36, 0.07, cx - 0.22, 0.18, cz + 0.16, 0x6a4a2a);
              api.box(0.07, 0.36, 0.07, cx + 0.22, 0.18, cz + 0.16, 0x6a4a2a);
              api.collide(cx, cz, 0.7, 0.7);
            }
            chair(-w / 2 + 1.4, -d / 2 + 1.4, 0.2);
            chair(-w / 2 + 2.5, -d / 2 + 1.5, -0.15);
            // 小茶几（两椅之间）
            api.box(0.7, 0.07, 0.5, -w / 2 + 1.95, 0.5, -d / 2 + 2.3, 0x8a6a44);
            api.box(0.07, 0.46, 0.07, -w / 2 + 1.7, 0.23, -d / 2 + 2.15, 0x6a4a2a);
            api.box(0.07, 0.46, 0.07, -w / 2 + 2.2, 0.23, -d / 2 + 2.15, 0x6a4a2a);
            // 鸟笼（后右）
            var bx = w / 2 - 1.4, bz = -d / 2 + 1.4;
            api.cyl(0.3, 0.3, 0.7, bx, 0.9, bz, 0x8a6a34, { seg: 12, rough: 0.5 });
            api.sph(0.2, bx, 1.32, bz, 0x8a6a34, { sy: 0.8 });
            api.box(0.3, 0.04, 0.04, bx, 1.0, bz, 0x5a4226);
            api.sph(0.08, bx, 1.05, bz, 0xc8903a, { sy: 1.15 });
            api.cyl(0.06, 0.06, 0.5, bx, 1.55, bz, 0x6a4a2a, { seg: 8 });
            api.collide(bx, bz, 0.7, 0.7);
            // 书架（前右）
            var sx = w / 2 - 1.3, sz = d / 2 - 1.3;
            for (var lv = 0; lv < 3; lv++) api.box(1.5, 0.06, 0.36, sx, 0.35 + lv * 0.72, sz, 0x7a5a3c);
            api.box(0.06, 2.2, 0.36, sx - 0.72, 1.1, sz, 0x5a4226);
            api.box(0.06, 2.2, 0.36, sx + 0.72, 1.1, sz, 0x5a4226);
            var bookCols = [0x7a3a3a, 0x3a5a7a, 0x4a7a4a, 0x8a7a3a, 0x5a4a6a];
            for (var lv2 = 0; lv2 < 3; lv2++) for (var k = 0; k < 5; k++) {
              api.box(0.16, 0.42, 0.24, sx - 0.5 + k * 0.25, 0.35 + lv2 * 0.72 + 0.21, sz, bookCols[(lv2 + k) % 5]);
            }
            api.collide(sx, sz, 1.6, 0.5);
            // 字画轴（后墙）
            for (var s = 0; s < 2; s++) {
              api.box(0.5, 1.5, 0.03, 0.6 + s * 0.8, 1.9, -d / 2 + 0.05, 0xf0e6cc);
              api.box(0.18, 0.3, 0.02, 0.6 + s * 0.8, 1.95, -d / 2 + 0.08, 0x3a3a32);
            }
            // 搪瓷缸 + 老花镜碟 + 盆栽（前左）
            api.cyl(0.09, 0.1, 0.15, -w / 2 + 0.9, 0.08, d / 2 - 0.9, 0xe8e4dc, { seg: 10 });
            api.cyl(0.12, 0.12, 0.04, -w / 2 + 1.4, 0.02, d / 2 - 0.8, 0xd8d0c0, { seg: 12 });
            api.cyl(0.2, 0.16, 0.4, -w / 2 + 0.5, 0.22, -d / 2 + 2.5, 0x8a6a52, { seg: 12 });
            api.sph(0.3, -w / 2 + 0.5, 0.82, -d / 2 + 2.5, 0x5a9a50, { sy: 1.25 });
            api.text('书 香 门 第', 1.8, 0.36, 0, 2.6, -d / 2 + 0.06, 0, { fg: '#4a3a22', bg: '#eee2c4' });
            api.spot('chairs', -w / 2 + 1.95, -d / 2 + 1.9, 2.0, '藤椅', api.talk('两把磨得发亮的藤椅，扶手被手掌蹭出了包浆。'));
            api.spot('cage', bx, bz, 1.9, '鸟笼', api.talk('鸟笼里一只画眉蹦上跳下，笼底撒着小米粒。'));
            return { entry: { x: 0, z: d / 2 - 1.3, y: 0.1, ry: Math.PI } };
          }
        }
      }
    ]
  });
})();
