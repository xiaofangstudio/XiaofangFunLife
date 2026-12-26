/* 小方趣生活 · 时钟与天气状态机
 * 时间：1 现实秒 = 0.5 游戏分钟（一整天 48 分钟）；起始 2026-07-18 周六 08:00。
 * 天气：晴 / 多云 / 雨 / 雷雨 / 雾，150–370 秒随机切换，8 秒插值过渡。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};
  var U = XF.util;

  var C = {
    year: 2026, month: 7, day: 18,
    minutes: 480,        // 0..1440
    speed: 0.5,          // 游戏分钟/现实秒
    paused: false,
    weather: 'sunny', weatherFrom: 'sunny', weatherTo: 'sunny',
    weatherBlend: 1, weatherTimer: 200, transitionTime: 8,
    rain: 0, cloud: 0.15, fog: 0.05, storm: 0, wet: 0, wind: 0.35, snow: 0,
    forceWeather: null,
    _lastSeason: 'summer',
    listeners: []
  };
  window.XF.clock = C;

  var WD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  C.update = function (dt) {
    if (!C.paused) {
      C.minutes += dt * C.speed;
      if (C.minutes >= 1440) { C.minutes -= 1440; C.dayPass(); }
    }
    // 天气切换
    if (!C.forceWeather) {
      C.weatherTimer -= dt;
      if (C.weatherTimer <= 0 && C.weatherBlend >= 1) {
        var r = Math.random();
        var cur = C.weather;
        var next = 'sunny';
        if (r < 0.42) next = 'sunny';
        else if (r < 0.68) next = 'cloudy';
        else if (r < 0.88) next = 'rain';
        else if (r < 0.94) next = 'storm';
        else next = 'fog';
        // R13：冬天方岛会下雪；R60 康岛纬度低，永远不下雪
        var _inK = false, _P = XF.player, _KD = XF.world && XF.world.kangdao;
        if (_P && _KD) _inK = _P.x > _KD.x - 1900 && _P.x < _KD.x + 1500 && _P.z > _KD.z - 1200 && _P.z < _KD.z + 1200;
        if (!_inK && C.season() === 'winter' && r >= 0.30 && r < 0.86) next = 'snow';
        if (_inK && next === 'snow') next = 'cloudy';
        if (next === cur) next = (cur === 'sunny' ? 'cloudy' : 'sunny');
        C.setWeather(next, true);
      }
    }
    if (C.weatherBlend < 1) {
      C.weatherBlend = Math.min(1, C.weatherBlend + dt / C.transitionTime);
    }
    // 目标参数
    var t = C._targets(C.weatherTo), f = C._targets(C.weatherFrom);
    var k = U.smooth(C.weatherBlend);
    C.rain = U.lerp(f.rain, t.rain, k);
    C.cloud = U.lerp(f.cloud, t.cloud, k);
    C.fog = U.lerp(f.fog, t.fog, k);
    C.storm = U.lerp(f.storm, t.storm, k);
    C.wind = U.lerp(f.wind, t.wind, k);
    C.snow = U.lerp(f.snow || 0, t.snow || 0, k);
    if (XF.climate && XF.climate.isKang()) C.snow = 0;
    var sk = C.season();
    if (sk !== C._lastSeason) { C._lastSeason = sk; for (var li = 0; li < C.listeners.length; li++) { try { C.listeners[li]('season', sk); } catch (e) { } } }
    // 地面湿度：下雨快速变湿，雨停慢慢变干
    var wetTarget = (C.weatherTo === 'rain' || C.weatherTo === 'storm') ? 1 : 0;
    C.wet = U.damp(C.wet, wetTarget, wetTarget ? 0.35 : 0.02, dt);
    if (C.weatherTo === 'fog' || C.weatherTo === 'cloudy') { /* 微湿 */ }
  };

  C._targets = function (w) {
    switch (w) {
      case 'cloudy': return { rain: 0, cloud: 0.62, fog: 0.16, storm: 0, wind: 0.5, snow: 0 };
      case 'rain': return { rain: 0.72, cloud: 0.92, fog: 0.4, storm: 0, wind: 0.7, snow: 0 };
      case 'storm': return { rain: 1.0, cloud: 1.0, fog: 0.5, storm: 1, wind: 1.1, snow: 0 };
      case 'fog': return { rain: 0, cloud: 0.55, fog: 1.0, storm: 0, wind: 0.15, snow: 0 };
      case 'snow': return { rain: 0, cloud: 0.88, fog: 0.32, storm: 0, wind: 0.55, snow: 1 };
      default: return { rain: 0, cloud: 0.15, fog: 0.05, storm: 0, wind: 0.35, snow: 0 };
    }
  };

  C.setWeather = function (w, smooth) {
    C.weather = w;
    if (smooth) {
      C.weatherFrom = C.weatherTo; C.weatherTo = w; C.weatherBlend = 0;
    } else {
      C.weatherFrom = w; C.weatherTo = w; C.weatherBlend = 1;
    }
    C.weatherTimer = 150 + Math.random() * 220;
  };

  C.dayPass = function () {
    C.day++;
    // A1：按当月真实天数进位（含 31 天月与闰年 2 月），不再把日期卡死在 28 号
    var dim = new Date(C.year, C.month, 0).getDate();
    if (C.day > dim) { C.day = 1; C.month++; if (C.month > 12) { C.month = 1; C.year++; } }
    for (var i = 0; i < C.listeners.length; i++) C.listeners[i]('day');
  };
  C.onDay = function (fn) { C.listeners.push(fn); };

  C.advance = function (hours) {
    C.minutes += hours * 60;
    while (C.minutes >= 1440) { C.minutes -= 1440; C.dayPass(); }
    while (C.minutes < 0) { C.minutes += 1440; }
  };
  C.setTime = function (h, m) { C.minutes = ((h || 0) * 60 + (m || 0)) % 1440; };
  C.setDate = function (y, m, d, h, min) {
    C.year = y; C.month = m; C.day = d;
    if (h !== undefined) C.setTime(h, min || 0);
  };
  C.hour = function () { return Math.floor(C.minutes / 60); };
  C.isNight = function () { var h = C.minutes / 60; return h < 5.6 || h > 19.2; };
  C.timeStr = function () {
    var h = Math.floor(C.minutes / 60), m = Math.floor(C.minutes % 60);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  };
  C.weekdayIdx = function () { return new Date(C.year, C.month - 1, C.day).getDay(); };
  C.weekday = function () { return WD[C.weekdayIdx()]; };
  C.dateStr = function () { return C.month + '月' + C.day + '日 ' + C.weekday(); };
  C.weekEvent = function () {
    // 周历：0 周日 / 1 周一 … 6 周六
    var ev = ['社区交换集市', '早市日', '半价日', '校园日', '上新日', '双倍打工日', '海滨美食节'];
    return ev[C.weekdayIdx()];
  };
  // B8：当前“实际”天气（过渡中按插值过半取主导天气），供手机/HUD 显示，避免显示滞后
  C.weatherNow = function () {
    return (C.weatherBlend < 0.5 && C.weatherFrom) ? C.weatherFrom : (C.weatherTo || C.weather);
  };
  C.weatherName = function (w) {
    w = w || C.weather;
    return { sunny: '晴', cloudy: '多云', rain: '雨', storm: '雷雨', fog: '雾', snow: '雪' }[w] || '晴';
  };
  // R13：四季（按月份划分）
  C.SEASONS = [
    { key: 'spring', name: '春', icon: '🌸', months: '3–5月', month: 4 },
    { key: 'summer', name: '夏', icon: '☀', months: '6–8月', month: 7 },
    { key: 'autumn', name: '秋', icon: '🍂', months: '9–11月', month: 10 },
    { key: 'winter', name: '冬', icon: '❄', months: '12–2月', month: 1 }
  ];
  C.seasonInfo = function (month) {
    var m = month === undefined ? C.month : month;
    if (m >= 3 && m <= 5) return C.SEASONS[0];
    if (m >= 6 && m <= 8) return C.SEASONS[1];
    if (m >= 9 && m <= 11) return C.SEASONS[2];
    return C.SEASONS[3];
  };
  C.season = function () { return C.seasonInfo().key; };
  C.seasonName = function () { return C.seasonInfo().name; };
  // 直接设定季节（切到该季节的代表月份；日期夹在 28 号内，不触发剧情）
  C.setSeason = function (key) {
    var info = C.SEASONS[0];
    for (var i = 0; i < C.SEASONS.length; i++) if (C.SEASONS[i].key === key) info = C.SEASONS[i];
    C.month = info.month; if (C.day > 28) C.day = 28;
    if (C.season() !== C._lastSeason) { C._lastSeason = C.season(); for (var li = 0; li < C.listeners.length; li++) { try { C.listeners[li]('season', C.season()); } catch (e) { } } }
    return info;
  };
  C.setDateTime = function (hour, min, seasonKey) {
    if (seasonKey) C.setSeason(seasonKey);
    C.setTime(hour || 0, min || 0);
  };
})();