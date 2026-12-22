/* 小方趣生活 · 关键人物日常作息
 * 父母：工作日白天多在方岛之眼，偶尔晚上也在；其余时间回家。
 * 姐姐方佳：白天多在大学部；猫：一般在小区附近；王涛：后期在方岛之眼/广场一带。
 * 只更新坐标，不改剧情；剧情进行时暂停，避免把演出 NPC 拉走。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var S = { _t: 0 };
  XF.peopleSchedule = S;

  function poi(id) {
    var list = XF.data && XF.data.pois;
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function spot(id) {
    var H = XF.world && XF.world.home || {};
    var eye = poi('eye') || { x: 150, z: 255 };
    var uni = poi('school_univ') || { x: 690, z: -780 };
    var plaza = poi('plaza') || { x: 0, z: -52 };
    var C = XF.clock;
    var hour = C ? C.minutes / 60 : 12;
    var wd = C && C.weekdayIdx ? C.weekdayIdx() : 1;
    var weekday = wd >= 1 && wd <= 5;
    var work = weekday && hour >= 8 && hour < 18;
    var evening = hour >= 18 && hour < 21 && ((C && C.day) || 1) % 3 === 0;
    if (id === 'mom' || id === 'dad') return work || evening ? { x: eye.x + (id === 'mom' ? -18 : 18), z: eye.z + 34, y: 0.08 } : { x: H.hx + (id === 'mom' ? 8 : -2), z: H.ZC + 5, y: 0.07 };
    if (id === 'fangjia' || id === 'lingyue') return hour >= 8 && hour < 21 ? { x: uni.x + (id === 'fangjia' ? 12 : -14), z: uni.z + 20, y: 0.07 } : { x: H.hx + (id === 'fangjia' ? 3 : 14), z: H.ZC + 4, y: 0.07 };
    if (id === 'wangtao') return hour >= 9 && hour < 19 ? { x: eye.x - 40, z: eye.z - 12, y: 0.07 } : { x: plaza.x + 18, z: plaza.z + 12, y: 0.07 };
    if (id === 'cat_q') return { x: H.hx + 12, z: H.ZC + 22, y: 1.16 };
    if (id === 'cat_tiger') return { x: H.ffx + 5, z: H.ZC + 24, y: 0.12 };
    return null;
  }
  function relocate(id, p) {
    var N = XF.actors && XF.actors.npc, rec = N && N.get && N.get(id);
    if (!rec || rec.hidden || !rec.group || !rec.group.visible) return;
    var key = Math.round(p.x) + ',' + Math.round(p.z);
    if (rec._schedKey === key) return;
    rec._schedKey = key;
    if (N.place) N.place(id, p.x, p.z, rec.ry || 0, p.y);
    else { rec.x = p.x; rec.z = p.z; rec.group.position.x = p.x; rec.group.position.z = p.z; }
  }
  S.update = function (dt) {
    S._t -= dt;
    if (S._t > 0) return;
    S._t = 1.5;
    var m = XF.game && XF.game.mode;
    if (m !== 'play' && m !== 'explore') return;
    var story = XF.ui && XF.ui.story;
    if (story && (story.active || story.openingActive) && !story.freeRoam) return;
    if (XF.world && XF.world.interiors && XF.world.interiors.current) return;
    // 猫由 cat_system 自己管理活动点，这里不接管，避免两套行为互相打架
    ['mom', 'dad', 'fangjia', 'lingyue', 'wangtao'].forEach(function (id) {
      var p = spot(id); if (p) relocate(id, p);
    });
  };
  if (XF.engine && XF.engine.register) XF.engine.register(function (dt) { S.update(dt || 0.016); });
})();
