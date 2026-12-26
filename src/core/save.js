/* 小方趣生活 · 存档：localStorage 5 个手动槽 + 1 个自动槽；设置单独存 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  var PREFIX = 'xf_qlsh_v1_';
  var S = {
    slots: ['auto', 1, 2, 3, 4, 5],
    write: function (slot, data) {
      try {
        var wrap = { t: Date.now(), data: data };
        localStorage.setItem(PREFIX + 'slot_' + slot, JSON.stringify(wrap));
        return true;
      } catch (e) { console.warn('save failed', e); return false; }
    },
    read: function (slot) {
      try {
        var raw = localStorage.getItem(PREFIX + 'slot_' + slot);
        if (!raw) return null;
        var w = JSON.parse(raw);
        return w && w.data ? w : null;
      } catch (e) { return null; }
    },
    del: function (slot) { try { localStorage.removeItem(PREFIX + 'slot_' + slot); } catch (e) {} },
    list: function () {
      var out = [];
      for (var i = 0; i < S.slots.length; i++) {
        var w = S.read(S.slots[i]);
        out.push({ slot: S.slots[i], empty: !w, wrap: w });
      }
      return out;
    },
    hasAny: function () { return !!(S.read('auto') || S.read(1) || S.read(2) || S.read(3) || S.read(4) || S.read(5)); },
    // A2：相册单独一个 key 存缩略图，不随每个存档槽重复存整张原图
    writeAlbum: function (arr) {
      try {
        var slim = (arr || []).map(function (a) { return { url: a.thumb || a.url, title: a.title, date: a.date }; });
        localStorage.setItem(PREFIX + 'album', JSON.stringify(slim));
        return true;
      } catch (e) { return false; }
    },
    readAlbum: function () {
      try { var r = localStorage.getItem(PREFIX + 'album'); return r ? JSON.parse(r) : null; } catch (e) { return null; }
    },
    writeSettings: function (obj) { try { localStorage.setItem(PREFIX + 'settings', JSON.stringify(obj)); } catch (e) {} },
    readSettings: function () {
      try { var r = localStorage.getItem(PREFIX + 'settings'); return r ? JSON.parse(r) : null; } catch (e) { return null; }
    }
  };
  XF.save = S;
})();