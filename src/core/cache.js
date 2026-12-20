/* 小方趣生活 · 本地缓存（R29）
 * IndexedDB 持久缓存：存程序化生成的纹理像素（RGBA 字节），跨会话复用，同步恢复。
 * 硬上限 1GB（用户要求绝对不能超过）；超限按 LRU（最近使用时间）逐条淘汰。
 * 生成器接入方式：
 *   var c = XF.cache.restore(key); if (c) return U.tex(c);   // 命中：同步还原 canvas
 *   ...现场生成 canvas...
 *   XF.cache.put(key, cv);                                   // 未命中：异步写回
 * init() 必须在构建步骤前 await（boot.js 第一步已接）。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.cache = (function () {
    var CAP = 1024 * 1024 * 1024;   // 1GB 硬上限，绝不超
    var DB = 'xf_cache_v1', STORE = 'entries';
    var dbp = null, mem = {}, total = 0, ready = false;

    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (res) {
        var done = false, tm = null;
        function fin(db) { if (done) return; done = true; if (tm) clearTimeout(tm); res(db); }
        // 兜底超时：某些环境下 IndexedDB 迟迟不回调（无痕/受限 WebView/无头测试），绝不能卡死启动进度条
        tm = setTimeout(function () { fin(null); }, 2200);
        try {
          var rq = indexedDB.open(DB, 1);
          rq.onupgradeneeded = function () { try { rq.result.createObjectStore(STORE, { keyPath: 'key' }); } catch (e0) { } };
          rq.onsuccess = function () { fin(rq.result); };
          rq.onerror = function () { fin(null); };
          rq.onblocked = function () { fin(null); };
        } catch (e) { fin(null); }
      });
      return dbp;
    }

    function store(mode) {
      return dbp.then(function (db) {
        return db ? db.transaction(STORE, mode).objectStore(STORE) : null;
      });
    }

    // 全量载入内存（RGBA 字节 + 宽高），生成器同步 restore 用
    function init() {
      return open().then(function (db) {
        if (!db) { ready = true; return; }
        return new Promise(function (res) {
          try {
            var st = db.transaction(STORE, 'readonly').objectStore(STORE);
            var rq = st.openCursor();
            rq.onsuccess = function () {
              var cur = rq.result;
              if (!cur) {
                if (total > CAP) prune();   // 启动即清到 85% 以下，绝不超 1GB
                ready = true; res();
                return;
              }
              var e = cur.value;
              if (e && e.key && e.bytes instanceof ArrayBuffer) {
                mem[e.key] = { w: e.w, h: e.h, bytes: e.bytes, ts: e.ts || 0, size: e.size || e.bytes.byteLength };
                total += mem[e.key].size;
              }
              cur.continue();
            };
            rq.onerror = function () { ready = true; res(); };
          } catch (e) { ready = true; res(); }
        });
      });
    }

    function prune() {
      var keys = Object.keys(mem).sort(function (a, b) { return mem[a].ts - mem[b].ts; });
      keys.forEach(function (k) {
        if (total <= CAP * 0.85) return;   // 清到 85% 以下就停
        total -= mem[k].size;
        delete mem[k];
        store('readwrite').then(function (st) { if (st) st.delete(k); });
      });
    }

    function put(key, canvas) {
      try {
        var w = canvas.width, h = canvas.height;
        var ctx = canvas.getContext('2d');
        var im = ctx.getImageData(0, 0, w, h);
        var bytes = im.data.buffer;
        var size = bytes.byteLength;
        if (size > CAP * 0.5) return;   // 单条过大不存
        if (mem[key]) total -= mem[key].size;
        mem[key] = { w: w, h: h, bytes: bytes, ts: Date.now(), size: size };
        total += size;
        store('readwrite').then(function (st) {
          if (st) st.put({ key: key, w: w, h: h, bytes: bytes, ts: mem[key].ts, size: size });
        });
        if (total > CAP) prune();
        return true;
      } catch (e) { return false; }
    }

    // 命中返回 {w,h,bytes}，未命中返回 null（init 完成后才可用）
    function peek(key) { return ready && mem[key] ? mem[key] : null; }

    // 同步还原成 canvas：用 ImageData 直接 putImageData，零异步闪烁
    function restore(key) {
      var e = peek(key);
      if (!e) return null;
      try {
        var cv = document.createElement('canvas');
        cv.width = e.w; cv.height = e.h;
        cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(e.bytes), e.w, e.h), 0, 0);
        mem[key].ts = Date.now();   // touch
        return cv;
      } catch (e2) { return null; }
    }

    function usage() { return total; }
    function count() { return Object.keys(mem).length; }
    function clear() {
      mem = {}; total = 0;
      return store('readwrite').then(function (st) { if (st) st.clear(); });
    }

    return { init: init, put: put, peek: peek, restore: restore, usage: usage, count: count, clear: clear, CAP: CAP };
  })();
})();
