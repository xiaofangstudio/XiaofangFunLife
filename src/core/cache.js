/* 小方趣生活 · 本地通用持久缓存（R29 → r56 通用化）
 * IndexedDB 持久缓存：和存档同属本地站点存储，跨会话复用，覆盖两类内容：
 *   ① 'entries'：程序化纹理像素（RGBA 字节），同步恢复 canvas——put/restore（旧 API，保持兼容）
 *   ② 'any'    ：任意程序化数据（TypedArray / JSON 对象）——putData/getData
 *      地形高度场、音频噪声波形、以及以后任何"重算很贵"的生成物都走这一路。
 * 硬上限 1GB（用户要求绝对不能超过）；超限按 LRU（最近使用时间）跨两个 store 统一淘汰。
 * 纹理生成器接入方式：
 *   var c = XF.cache.restore(key); if (c) return U.tex(c);   // 命中：同步还原 canvas
 *   ...现场生成 canvas...
 *   XF.cache.put(key, cv);                                   // 未命中：异步写回
 * 通用数据接入方式：
 *   var v = XF.cache.getData(key); if (v) return v;
 *   ...现场重算...
 *   XF.cache.putData(key, value);
 * U.canvas(w,h,draw) 已在 util.js 自动接缓存：按 draw 源码哈希生成 key，
 * 代码升级后 key 自动变化、旧缓存自动失效重建，无需手动 bump。
 * init() 必须在构建步骤前 await（boot.js 第一步已接）。 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.cache = (function () {
    var CAP = 1024 * 1024 * 1024;        // IndexedDB 持久层硬上限（用户要求绝不超）
    // R63：按设备内存自适应——navigator.deviceMemory 只有Chrome给（约值GB）。云主机/小内存机（≤4GB）
    // 堆里再塞 64+128MB 纹理字节就是压垮骆驼的稻草（用户云主机实测报内存不足），砍到 24/64MB。
    var _devMem = 8;
    try { _devMem = Number(navigator.deviceMemory) || 8; } catch (eM) { }
    var RAM_CAP = (_devMem <= 4 ? 24 : 64) * 1024 * 1024;      // R59c：启动预载进 JS 堆的字节上限（按最近使用优先）
    var RAM_HOT = (_devMem <= 4 ? 64 : 128) * 1024 * 1024;     // R59c：会话内驻留内存的字节上限（超出按 LRU 逐出字节）
    var DB = 'xf_cache_v1', STORE = 'entries', STORE_ANY = 'any';
    var dbp = null, mem = {}, memAny = {}, total = 0, ramBytes = 0, ready = false;

    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (res) {
        var done = false, tm = null;
        function fin(db) { if (done) return; done = true; if (tm) clearTimeout(tm); res(db); }
        // 兜底超时：某些环境下 IndexedDB 迟迟不回调（无痕/受限 WebView/无头测试），绝不能卡死启动进度条
        tm = setTimeout(function () { fin(null); }, 2200);
        try {
          var rq = indexedDB.open(DB, 2);
          rq.onupgradeneeded = function () {
            var db = rq.result;
            try { if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'key' }); } catch (e0) { }
            try { if (!db.objectStoreNames.contains(STORE_ANY)) db.createObjectStore(STORE_ANY, { keyPath: 'key' }); } catch (e1) { }
          };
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
    function storeAny(mode) {
      return dbp.then(function (db) {
        return db ? db.transaction(STORE_ANY, mode).objectStore(STORE_ANY) : null;
      });
    }

    function sizeOf(v) {
      if (v == null) return 8;
      if (v instanceof ArrayBuffer) return v.byteLength;
      if (v && v.buffer instanceof ArrayBuffer && v.BYTES_PER_ELEMENT) return v.length * v.BYTES_PER_ELEMENT;
      try { return JSON.stringify(v).length * 2; } catch (e) { return 64; }
    }

    // R59c：启动只预载「最近使用」的 RAM_CAP 字节进堆，其余只留元数据（key/尺寸/时间）。
    // 原来 init() 把 IndexedDB 里最多 1GB 的纹理字节全部灌进 JS 堆——轻薄本上直接把活堆
    // 抬到 2GB，major GC 一次几百毫秒，音频调度断供（音乐卡两下）。元数据极小全量保留，
    // total 依旧精确；没进堆的条目 restore() 返回 null → 生成器现场重算 → put() 回填，
    // 一次会话最多重算一次，冷纹理本来也只在首次使用时才需要。
    function init() {
      return open().then(function (db) {
        if (!db) { ready = true; return; }
        return new Promise(function (res) {
          var metaList = [];
          function fin() {
            try {
              metaList.sort(function (a, b) { return b.ts - a.ts; });   // 最近优先
              for (var i = 0; i < metaList.length; i++) {
                var m2 = metaList[i];
                total += m2.size;
                if (m2.any) {
                  memAny[m2.key] = { data: m2.data, ts: m2.ts, size: m2.size };
                  ramBytes += m2.size;
                } else if (ramBytes + m2.size <= RAM_CAP) {
                  mem[m2.key] = { w: m2.w, h: m2.h, bytes: m2.bytes, ts: m2.ts, size: m2.size };
                  ramBytes += m2.size;
                } else if (m2.bytes) { m2.bytes = null; }   // 丢弃字节引用，交给 GC
              }
              if (total > CAP) prune();
            } catch (eI) { }
            ready = true; res();
          }
          try {
            var st = db.transaction(STORE, 'readonly').objectStore(STORE);
            var rq = st.openCursor();
            rq.onsuccess = function () {
              var cur = rq.result;
              if (!cur) {
                // 纹理扫完 → 扫通用数据
                var st2 = db.transaction(STORE_ANY, 'readonly').objectStore(STORE_ANY);
                var rq2 = st2.openCursor();
                rq2.onsuccess = function () {
                  var cur2 = rq2.result;
                  if (!cur2) { fin(); return; }
                  var e2 = cur2.value;
                  if (e2 && e2.key && 'data' in e2) metaList.push({ key: e2.key, any: true, data: e2.data, ts: e2.ts || 0, size: e2.size || sizeOf(e2.data) });
                  cur2.continue();
                };
                rq2.onerror = function () { fin(); };
                return;
              }
              var e = cur.value;
              if (e && e.key && e.bytes instanceof ArrayBuffer) metaList.push({ key: e.key, w: e.w, h: e.h, bytes: e.bytes, ts: e.ts || 0, size: e.size || e.bytes.byteLength });
              cur.continue();
            };
            rq.onerror = function () { fin(); };
          } catch (e) { fin(); }
        });
      });
    }

    // 统一 LRU：纹理 + 通用数据放在一起按最近使用时间淘汰，清到 85% 以下就停
    function prune() {
      var list = [];
      var k;
      for (k in mem) list.push({ k: k, ts: mem[k].ts, tex: true, size: mem[k].size, bytes: mem[k].bytes !== undefined });
      for (k in memAny) list.push({ k: k, ts: memAny[k].ts, tex: false, size: memAny[k].size, bytes: true });
      list.sort(function (a, b) { return a.ts - b.ts; });
      list.forEach(function (it) {
        if (total <= CAP * 0.85) return;
        total -= it.size;
        if (it.bytes) ramBytes -= it.size;
        if (it.tex) { delete mem[it.k]; store('readwrite').then(function (st) { if (st) st.delete(it.k); }); }
        else { delete memAny[it.k]; storeAny('readwrite').then(function (st) { if (st) st.delete(it.k); }); }
      });
    }

    // R59c：会话内驻留内存超 RAM_HOT 时，把最久没用的条目的字节逐出（元数据保留在 total 里，
    // IDB 里还在——下次冷启动预载按新时间戳可能又进来；本会话内再遇到就现场重算一次）
    function trimRam() {
      if (ramBytes <= RAM_HOT) return;
      var list = [];
      var k;
      for (k in mem) { var e = mem[k]; if (e.bytes) list.push({ k: k, ts: e.ts, size: e.size }); }
      list.sort(function (a, b) { return a.ts - b.ts; });
      for (var i = 0; i < list.length && ramBytes > RAM_HOT; i++) {
        var it = list[i], e2 = mem[it.k];
        if (e2 && e2.bytes) { e2.bytes = null; ramBytes -= it.size; }
      }
    }

    function put(key, canvas) {
      try {
        var w = canvas.width, h = canvas.height;
        var ctx = canvas.getContext('2d');
        var im = ctx.getImageData(0, 0, w, h);
        var bytes = im.data.buffer;
        var size = bytes.byteLength;
        if (size > CAP * 0.5) return;   // 单条过大不存
        if (mem[key]) { total -= mem[key].size; if (mem[key].bytes) ramBytes -= mem[key].size; }
        mem[key] = { w: w, h: h, bytes: bytes, ts: Date.now(), size: size };
        total += size; ramBytes += size;
        store('readwrite').then(function (st) {
          if (st) st.put({ key: key, w: w, h: h, bytes: bytes, ts: mem[key].ts, size: size });
        });
        if (total > CAP) prune();
        trimRam();
        return true;
      } catch (e) { return false; }
    }

    // 通用数据写入：TypedArray 走结构化克隆零损耗；普通对象走 JSON 克隆
    function putData(key, value, estSize) {
      try {
        var size = estSize || sizeOf(value);
        if (size > CAP * 0.5) return false;
        if (memAny[key]) { total -= memAny[key].size; ramBytes -= memAny[key].size; }
        memAny[key] = { data: value, ts: Date.now(), size: size };
        total += size; ramBytes += size;
        storeAny('readwrite').then(function (st) {
          if (st) st.put({ key: key, data: value, ts: memAny[key].ts, size: size });
        });
        if (total > CAP) prune();
        trimRam();
        return true;
      } catch (e) { return false; }
    }

    function getData(key) {
      if (!ready || !memAny[key]) return null;
      memAny[key].ts = Date.now();   // touch
      return memAny[key].data;
    }

    // 命中返回 {w,h,bytes}，未命中返回 null（init 完成后才可用；字节被逐出时也返回 null → 现场重算）
    function peek(key) { return ready && mem[key] ? mem[key] : null; }

    // 同步还原成 canvas：用 ImageData 直接 putImageData，零异步闪烁
    function restore(key) {
      var e = peek(key);
      if (!e || !e.bytes) return null;
      try {
        var cv = document.createElement('canvas');
        cv.width = e.w; cv.height = e.h;
        cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(e.bytes), e.w, e.h), 0, 0);
        mem[key].ts = Date.now();   // touch
        return cv;
      } catch (e2) { return null; }
    }

    // 给 U.canvas 用的源码哈希 key：代码改了 → 源码字符串变 → key 变 → 旧缓存自动失效
    function hashFn(fn) {
      var s = String(fn);
      var h = 2166136261;
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      return (h >>> 0).toString(36);
    }

    function isReady() { return ready; }
    function usage() { return total; }
    function count() { return Object.keys(mem).length + Object.keys(memAny).length; }
    function stats() {
      var texN = Object.keys(mem).length, anyN = Object.keys(memAny).length;
      return { entries: texN, any: anyN, total: total, cap: CAP };
    }
    function clear() {
      mem = {}; memAny = {}; total = 0; ramBytes = 0;
      return Promise.all([
        store('readwrite').then(function (st) { if (st) st.clear(); }),
        storeAny('readwrite').then(function (st) { if (st) st.clear(); })
      ]);
    }

    return {
      init: init, put: put, peek: peek, restore: restore,
      putData: putData, getData: getData, hashFn: hashFn, isReady: isReady,
      usage: usage, count: count, stats: stats, clear: clear, CAP: CAP, ram: function () { return ramBytes; }
    };
  })();
})();
