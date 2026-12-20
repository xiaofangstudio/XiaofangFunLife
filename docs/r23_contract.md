# R23 契约（室内外美化 · 科幻感 · 商场升级 · 新玩法 · 剧情续写）

项目根：`D:\20533\deskbox\files\小方趣生活`（纯前端 Three.js，`index.html` 按序引 `src/**`，无构建步骤）。

## 0. 铁律
- 只改你名下独占文件（见你的任务单）。**禁止**改 `index.html`、`boot.js`、`player.js`、`city.js`、`interiors.js`、`skycity.js`、`realbld*.js`、`rb_*.js`、`story.js` 等共享文件（除非任务单明确把某文件分给你）。主控统一挂 `index.html` 与共享钩子。
- **禁止**改 `C.exclRect` / `C.addBuilding` 的调用次数与顺序（R22 的 `rb_*.js` 按建筑 idx 匹配，增删建筑会错位）。需要清场的建筑由运行时隐藏 + 清碰撞。
- 禁止 git commit；临时文件用完**直接永久删除**（不进回收站）。
- 全员「身体浅蓝仅深浅微差、制服才带色」；商场/超市名「河馬先生」写作「河马先生」；附属岛 = 山姆。
- 本机无头浏览器（Edge/Chromium）启动即被环境终止，**截图链路不可用**：请用 `node --check` + Node `vm` 静态桩 harness 自检（参考 `AG\scratch\global_check.js` 写法：stub `window.XF` / THREE 所需最小对象后 `(0,eval)(file)` 跑你的构建函数，断言网格/碰撞/交互点/锚点数量与坐标）。不要花轮次死磕浏览器。
- 资源规则：全局无头 Chromium 同时 ≤2 个、复用并 finally 关闭、串行截图、内存>22GB 停止启动、汇报附内存状态。（当前截图不可用，若尝试浏览器只允许 1 次快速探测。）

## 1. 运行期钩子（新模块自挂号，主控不改 boot.js）
- 每帧：`XF.engine.register(function (dt) { ... })`（engine.js 已有；boot 也用）。仅在 `XF.game && XF.game.mode === 'play'`（或 `XF.game.mode==='explore'`，见 boot.js 的 mode 赋值）且 `XF.world.city && XF.world.city.ready` 且非过场/对话时推进（`XF.ui.cutscene.active`、`XF.ui.dialogue.isOpen()` 时暂停）。首次满足条件时做一次 `init()`（建网格、注册交互点）。
- 交互点：`XF.game.registerInteractable({ id, x, z, y, r, label, action })`；`r` 触发半径；`y` 可省（地面）。boot 每帧取最近交互点，显示 `label + '（E）'`，按 E 调 `action()`。你可在 `action` 里自己弹 DOM 面板/改状态；离开范围时自行清理面板。`XF.game.removeInteractable(id)`。
- 按键：`XF.input.just['KeyE'|'KeyF'|'KeyR'|'Space'|'KeyQ'|'KeyC'|'KeyX'|'ShiftLeft']`，或 `XF.input.wasPressed('interact')`；鼠标 `XF.input.mouse?` 见 `src/core/input.js`（只读）。WASD 是玩家移动；驾驶类玩法需接管：读 `XF.player`（`P.x,P.z,P.y,P.yaw,P.pitch,P.vx,P.vz,P.teleport(x,y,z,ry,snap),P.inputLocked,P.firstPerson,camDist,camDistTarget,P.snapCamera()`）。
- UI/反馈：`XF.ui.hud.toast(msg, ms)`、`XF.ui.hud.tip(html, ms)`、`XF.ui.hud.showInteract/hideInteract`；自定义 HUD 面板请自建 `position:fixed` DOM（`pointer-events:none` 或自管按钮），id 加前缀 `r23_`，退出/离开时 `display:none` 并清掉键盘监听。
- 经济/存档：`XF.game.state.money`、`XF.game.addMoney(n, note)`（note 显示入账说明）、`XF.game.spend(n)` → bool；`XF.game.addItem(id, n)`、`XF.game.hasItem(id)`；`XF.game.flag(k)/setFlag(k,v)`；`XF.data.items`（物品表，含 `mall_samclub` 商品）、`XF.data.shops`。存档 `XF.save`（若加持久字段请放 `XF.game.state.flags` 或 `XF.game.state.r23 = {...}` 下，读时 `|| {}` 兜底）。
- 时间：`XF.clock`（游戏内时钟；读接口见 `src/core/clock.js`）。音频：`XF.audio.sfx(name)`（可选）。
- 碰撞/站立：`XF.world.colliders`（box: minX/maxX/minZ/maxZ/maxY/type；circle: x/z/r/maxY/type:'circle'；obb: x/z/w/d/rot/maxY/type:'obb'）。`XF.player.supportHeight` 支持站在 `maxY<=脚高+0.45` 的 box/circle/obb 顶面上（**所以天台/平台走路 = 加一个顶面高度=平台面的碰撞体**；矮于 maxY 的侧面会挡路）。新增碰撞后 `XF.player.rebuildGrid && XF.player.rebuildGrid()`。碰撞添加函数看 `city.js`/`transit.js`（如 `XF.world.addBox` / `C.addBox` 之类，自行 grep 确认签名）。
- 场景/网格：`XF.engine.scene`（或 `XF.world.scene`，grep 确认）；材质统一用顶点色 + `MeshStandardMaterial` / `MeshBasicMaterial` / 透明玻璃（参考 `rb_c01.js`、`interiors.js` 的 MBatch 合批写法：几何合并成少量 mesh，控制面数、不拖帧；低配友好）。

## 2. 商场片区锚点（`XF.world.r23` 单一事实来源；各模块 init 时写/读）
由主控定义，坐标 = 世界坐标（x 东正，z 南？以现有场景为准；地面 y≈0.14）：
```
XF.world.r23 = {
  mallA: { x0:-254, x1:-146, z0:155, z1:225, roofY:26.0, cx:-200, cz:190, w:108, d:70, h:26 },   // 既有 A 馆
  mallB: { x0:-143.5, x1:-119.6, z0:156, z1:225, roofY:22.0, cx:-131.55, cz:190.5, w:23.9, d:69, h:22 }, // 新 B 馆
  clearBlds: ['b1922','b1924'],           // B 馆占位内既有建筑 → 运行时隐藏 + 清碰撞
  bridge2F: { y: 6.9, z: 190.5, w: 2.6 }, // A馆2F东侧 ↔ B馆2F西侧 玻璃廊桥（跨 x -146..-143.5，z 184..197）
  bridge4F: { y: 15.8, z: 190.5 },        // 4F 玻璃廊桥（z 184..197）
  roofGarden: { x0:-254, x1:-212, z0:155, z1:225, y:26.0 },  // 天台花园（MALL 独占建造）
  amuse:      { x0:-212, x1:-146, z0:155, z1:225, y:26.0 },  // 天台游乐场（rides.js 独占建造内容；MALL 只铺底 + 围栏）
  ferris:     { cx:-172, cz:207, r:13.5, y:26.0 },           // 摩天轮中心（rides.js）
  coasterZone:{ x0:-210, x1:-150, z0:157, z1:191, y:26.0 },  // 过山车区（rides.js）
  roofLandingA: { x:-195, z:203, y:26.0 },                   // 天台观光梯出口落点（rides.js 的入口交互点传送到这）
  garden:     { x0:-254, x1:-212, z0:155, z1:225, y:26.0 },
  kart:       { x0:-142.2, x1:-121.0, z0:157.5, z1:223.5, y:22.0 },  // B馆天台卡丁车场（kart.js 独占建造）
  kartLanding:{ x:-131.6, z:219.5, y:22.0 },                 // 卡丁车场落点
  plaza:      { x0:-252, x1:-146, z0:227, z1:245, y:0.14 },   // 户外广场（北前庭；MALL 建造；保持通行、不压 z≈250 老街）
  roofGate:   { x:-172, z:236 },   // rides.js 注册入口交互点「天台游乐场」
  kartGate:   { x:-131.5, z:229 }, // kart.js 注册入口交互点「卡丁车场」
  mallEntrance: { x:-200, z:225.6 },   // 既有 A 馆大门（boot.js 已注册 'mall_entrance'）
  bEntrance:  { x:-131.5, z:226.5 },   // B 馆大门交互点（mall2.js 注册 'mallb_entrance'）
}
```
- 各模块用 `var R = (XF.world.r23 = XF.world.r23 || {});` 然后 `if (!R.kart) R.kart = {...默认值同表...};` 读取，**不要覆盖别人的键**。
- 既有 A 馆屋顶：先读 `city.js` 商场段确认屋顶实际高度/有无招牌；如屋顶结构高于 26，请在 `R.mallA.roofY` 里写实际值并在汇报说明（rides/MALL 都以 `R.mallA.roofY` 为准，不硬编码 26）。

## 3. 文件归属（新文件都在 `src/game/` 或 `src/world/`，主子目录不存在就建）
| 模块 | 负责代理 | 独占文件 |
|---|---|---|
| 压路排查 + 西/中南片区室外+科幻小品 | W01 | `src/world/roadfix.js`（+ 允许小改 `props.js`/`detail.js` 里压路摆放） |
| 商场升级（B馆+廊桥+天台花园/底座+游乐场围栏+户外广场） | W02 | `src/world/mall2.js`、`src/world/mallb_int.js` |
| 城市科幻层（霓虹/全息/灯带/玻璃连廊/飞行器/科技装置） | W03 | `src/world/scifi_city.js` |
| 游乐园设施（摩天轮 + 过山车） | W04 | `src/game/rides.js` |
| 室内美化（interiors.js 非商场段） | E01 | `src/world/interiors.js`（只动非商场段；商场段 L230-440 及 mall 相关别动） |
| 卡丁车（半小时计费/圈速/计时） | E02 | `src/game/kart.js` |
| 购物车滑行 + 河马先生超市购物 | E03 | `src/game/cart.js`、`src/game/mallshop.js` |
| 海边赶海玩法 | E04 | `src/game/beachcomb.js` |
| 天空王国科幻感 + 对应玩法设施 | C01 | `src/world/scifi_sky.js`、`src/game/skyplay.js`（可改 `skycity.js` 少量挂点） |
| 街道/广场室外美化（city.js 公共空间） | C02 | `src/world/city_deco.js`（+ `city.js` 公共空间段，谨慎小改） |
| ~~主线剧情续写~~（已撤销：加戏 51–59 章已全部删除，剧情严格止于原著 50 章） | — | — |

`skill 路径`：`C:\Users\ASUS\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\.sessions\38461046910025474\agents\o_000DXZbTNqn\` 简称 AG；静态桩参考 `AG\scratch\global_check.js`。

## 4. 自检与汇报（每个代理）
1. `node --check` 你写的每个文件 → 必须 0 错。
2. 写一个 Node `vm` 静态 harness（放自己 scratch），stub 所需的 `XF.*`/`THREE`，执行你的 init/build，断言：网格/交互点/碰撞/锚点数量、无 NaN、所有设施坐标不落在道路带内（`XF.data.roads` 每条：dir 'ew' → |z-pos|<hw；'ns' → |x-pos|<hw；再加 1.5m 余量）。
3. 汇报：改动/新增文件清单与绝对路径、实现要点、玩法数值（价格/时长/产出）、互动入口坐标、静态校验结果、**内存状态**（`used/total GB`，如 `Get-CimInstance Win32_OperatingSystem` 或任务管理器）、遗留问题。