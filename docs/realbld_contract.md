# R22 真实楼宇系统 · 子代理模块契约（XF.bld）

> 核心文件：`src/world/realbld.js`（核心）、`src/world/realbld_rooms.js`（36 个内置窗内房间原型 + 门厅 + 店面陈列）、`src/world/realbld_int.js`（楼内可走进来的室内 API `api.*` + 5 种默认门厅）。
> 每个批次子代理**只编辑自己独占的一个文件** `src/world/rb_<批次>.js`（已在 index.html 里引好），**不要改别人的 rb_ 文件，不要改 realbld*.js 核心**（要改核心请在最终汇报里写明需求）。

## 1. 注册楼栋（在 rb_<批次>.js 的 IIFE 里）

```js
XF.bld.register({
  id: 'W01',
  buildings: [ {
    x: -281.7, z: -450.9,            // 楼栋世界坐标（必须和分派清单一致，命中半径 3m）
    name: '…',                        // 交互提示「进入 · <name>」用的楼名
    wall: 0xe9dfcc, trim: 0xcfc5b0, frame: 0x5c6b74, door: 0x7a5236,  // 可选：立面/线脚/窗框/门配色（hex 数字）
    rooms: ['livingSofa', 'study', 'kitchen'],   // 可选：窗内房间候选池
    roomPick: function (rec, c) { return 'xxx'; },  // 可选：c = { side:'N'|'S'|'E'|'W', floor, col, rng }，精确指定每扇窗的内容
    interior: {                       // 必填：这栋楼可走进去的专属室内
      name: '…',
      entry: { x: 0, z: 2, y: 0.1, ry: Math.PI },   // 可选，默认进屋后站在 +z 墙的门口，面朝 -z
      build: function (spec, api) { /* 用 api.* 布置室内；必须调 api.room(...) 铺壳，api.exitSpot 自动加出口 */ }
    }
  } ]
});
```

- 未在 mods 里命中的楼栋由核心自动生成真实立面（36 原型轮换）+ 内置门厅兜底。
- 命中后：`wall/trim/frame/door` 改这栋楼配色；`rooms/roomPick` 决定窗内房间里出现什么；`interior` 决定走进去看到什么。
- **每栋楼都要有自己独一无二的 interior（不许两栋楼写同一段 build 代码 / 同一套家具复制粘贴）**；窗内陈设也要用 `rooms` 组合出这栋楼自己的特点（可以 `XF.bld.room('w01_xxx', fn)` 新写原型并引用）。

## 2. 新增窗内房间原型

```js
XF.bld.room('w01_bakeryWin', function (W, rng, c) {
  // W.w/W.h/W.d = 房间尺寸（约 2.5 × 3.6 × 1.5~1.9），窗玻璃在 z=0，后墙在 z=W.d
  // 局部坐标：x ∈ [-w/2, w/2]，y ∈ [0, h]（0 = 地面），z ∈ [0, d]
  // 透过窗真正看得见的区域约 x∈[-1,1]、y∈[0.95, ~2.9]
  W.cell(0xf0ead8, 0x8a6a4a, 0xf5f2ea);            // 房间壳（墙/地/顶）
  W.box(1.2, 0.9, 0.5, 0, 0.45, 0.9, 0x8b5a2b);    // 盒子（ly 是中心高度）
  W.cyl(0.25, 0.7, 0.8, 0.35, 0.7, 0x5577aa, 10);  // 棱柱
  W.quad([[x,y,z],…4点], [0,1,0], 0xcccccc);        // 平面（朝向提示轴）
});
```
`rng` 确定性随机；`c = { w,h,d, rec, side, floor, col, key, winY0, winY1 }`。内置 key 见 `realbld_rooms.js`：
livingSofa/livingTV/bedroom/kidRoom/dorm/kitchen/dining/study/bathroom/storage/laundry/teaRoom/wardrobe/elderRoom/homeOffice/petRoom/musicRoom/gymRoom/gameRoom/officeDesk/meeting/serverRoom/pantry/officeBoss/printRoom/restLounge/clinicRoom/wardRoom/classRoom/libraryRoom/dutyRoom/warehouse/workshop/pantryRoom/lobby/shopDisplay。

## 3. 楼内室内 API（interior.build(spec, api)）

坐标：房间居中 `x∈[-w/2,w/2]`，`z∈[-d/2,d/2]`，地面顶 `y=0.02`（抬脚 0.1），默认出口门在 **+z 墙**。

| API | 说明 |
|---|---|
| `api.room(w, d, h, {floor, wall, ceil, label})` | 铺地板/天花/四面墙（含碰撞）+ 顶灯。**先调它** |
| `api.box(w,h,d, x,y,z, color, opt)` | 盒（y 为中心高度）；opt: `{ry, basic, rough, metal}` |
| `api.cyl(rt, rb, h, x,y,z, color, opt)` | 圆柱/圆台；opt: `{seg, ry, rx, rz, basic}` |
| `api.sph(r, x,y,z, color, opt)` | 球 |
| `api.text(str, w, h, x, y, z, ry, {fg, bg})` | 文字牌（canvas 贴图，双面） |
| `api.light(x,y,z, color?, intensity?, dist?)` | 点光源 |
| `api.collide(x, z, w, d, y0?, y1?)` | 碰撞盒（默认 y0=-0.2,y1=2.4） |
| `api.spot(id, lx, lz, r, label, action)` | 室内交互点，action 为函数或 `api.talk('…')` |
| `api.talk(str)` | 返回“弹提示”的 action 函数 |
| `api.exitSpot(lx, lz, label?)` | 出口交互点（默认在 (0, d/2-1.0)）；不调也会自动加默认出口 |
| `api.origin / api.seed / api.rec` | 原点 / 楼栋种子 / 楼栋记录 |

参考范例：`realbld_int.js` 末尾的 `buildUnitLobby / buildOfficeLobby / buildIndustrialLobby / buildSchoolLobby / buildHospitalLobby`（全是纯 api.* 手写，可照着写但**不要照抄家具位置**）。

## 4. 自检与验收（每栋楼做完必须做）

- 启动：`node --check src/world/rb_<批次>.js` 必须过。
- 无头浏览器：复制 `cdp.js` 驱动脚本（见任务说明里的绝对路径），`launch(port)` 后 `goto(游戏URL)`，等待条件：
  `!!(window.XF && XF.world && XF.world.city && XF.world.city.ready && XF.world.interiors && XF.world.interiors.list && XF.world.interiors.list.mall_1f && XF.world.interiors.list.mall_1f.origin && XF.player && XF.ui && XF.ui.hud)` 再 sleep ≥2500ms。
- 数据校验：`XF.bld.missed`（坐标没命中的会列出）、`XF.bld.recs[idx].modId === 'W01'`。
- 街景自检：`XF.player.teleport(x, 0.2, z, ry, true)` 站到门口外 8~10m 朝楼拍（`firstPerson=true; camDist=0.22; camSnap=true` 第一人称，或 `firstPerson=false; camDist=6` 第三人称）。
- 室内自检：`XF.bld.enter(idx)` → 等 1200ms → 截图应为真实室内陈设（不是灰屏）；`XF.world.interiors.exit()` 回到门口。
- 控制台无 `EXC|ERROR`。
- 截图存到自己的 scratch 目录，别覆盖别人的；**不同子代理用不同 CDP 端口**（见各自分派）。

## 5. 硬规矩（README.md 4.2）

- 所有人物身体浅蓝（仅深浅微差），只有制服才带颜色。
- 商场 / 超市只能叫「河马先生」；附属岛叫「山姆」。
- 禁止把历史验收截图长期保留；临时文件直接永久删除（不进回收站）。
- 计划/清单类内容直接写正文，不交付 MD。
- 逐栋做：一栋做完截图自检没问题，再下一栋；禁止把同一套内饰复制粘贴给多栋楼。