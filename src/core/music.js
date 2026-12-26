/* 小方趣生活 · R31 全游戏配乐引擎（纯 WebAudio 实时合成，零音频文件）
 * 曲库在 src/core/music_data.js（XF.data.music.tracks）。本文件只做「作曲之后的编曲与演奏」：
 *   1. 选曲：章节中 → 第 N 章专属章曲（100 章 100 首）；自由探索 → 按所在地图 / 岛屿 / 室内 / 时段 / 天气自动切曲；标题 / 开场列车各一首。
 *   2. 演奏：每首曲子有手写的主题旋律（五线谱式的音级简谱串）、和弦进行（罗马数字）、配器、贝斯/和弦/琶音律动、鼓组、曲式（前奏-A-B-A'-B'-间奏-尾奏）。
 *   3. 音色：全部实时合成（电钢 FM、钢琴、拨弦、尤克里里、马林巴、卡林巴、钢片琴、八音盒、长笛、管风琴、芯片、弦乐、铜管、贝斯、Pad + 10 种打击乐），
 *      起音短、释放短、高频经低通/高通收敛，不拖长尾、不留底噪（贴合「短促无长拖音、高频干净不噪、有编排起伏」的偏好）。
 * 兼容：沿用 XF.audio.setMood('title'|'explore'|'night'|'none') 与 XF.audio.updateMusic(dt)；music.js 未加载时 audio.js 回退到旧循环。
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});

  // 若 index.html 只加了 music.js 这一行：在解析期同步补引曲库，保证 XF.data.music 就绪
  if (!(XF.data && XF.data.music) && typeof document !== 'undefined' && document.readyState === 'loading') {
    try { document.write('<script src="src/core/music_data.js?v=r31"><\/script>'); } catch (e) { }
  }

  var A = XF.audio; if (!A) return;

  // ============================================================
  // 乐理常量
  // ============================================================
  var KEY_PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  var MODES = {
    maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10],
    mixo: [0, 2, 4, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11], phr: [0, 1, 3, 5, 7, 8, 10],
    hm: [0, 2, 3, 5, 7, 8, 11], mpen: [0, 3, 5, 7, 10], majpen: [0, 2, 4, 7, 9],
    blues: [0, 3, 5, 6, 7, 10], insen: [0, 1, 5, 7, 10]
  };
  var ROMAN = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
  var CHORD_Q = {
    '': [0, 4, 7], 'm': [0, 3, 7], 'maj': [0, 4, 7], '5': [0, 7, 12], 'dim': [0, 3, 6], 'sus': [0, 5, 7], 'sus4': [0, 5, 7], 'sus2': [0, 2, 7],
    '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10], 'mmaj7': [0, 3, 7, 11], 'add9': [0, 4, 7, 14], 'madd9': [0, 3, 7, 14],
    'm7b5': [0, 3, 6, 10], '9': [0, 4, 10, 14], 'm9': [0, 3, 10, 14], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9], '7sus4': [0, 5, 7, 10]
  };
  var SWING_GROOVES = { swing: 1, swing3: 1 };
  var LIGHT_DROP = { snare: 1, clap: 1, tom: 1 };

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ============================================================
  // 曲库读取
  // ============================================================
  var _map = null, _mapSrc = null;
  function catalog() { return (XF.data && XF.data.music) || null; }
  function tracksMap() {
    var D = catalog(); if (!D) return null;
    if (_mapSrc !== D || !_map) {
      _map = {}; var arr = D.tracks || [];
      for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id) _map[arr[i].id] = arr[i];
      _mapSrc = D;
    }
    return _map;
  }
  function getTrack(id) { var m = tracksMap(); return (m && m[id]) || null; }
  var _loadTried = false;
  function tryLoadData() {
    if (catalog() || _loadTried || typeof XMLHttpRequest === 'undefined') return !!catalog();
    _loadTried = true;
    try {
      var x = new XMLHttpRequest(); x.open('GET', 'src/core/music_data.js', false); x.send(null);
      if ((x.status === 200 || x.status === 0) && x.responseText) { try { (0, eval)(x.responseText); } catch (e) { console.warn('[music] data eval failed', e); } }
    } catch (e) { }
    return !!catalog();
  }

  // 兜底曲（数据文件缺失时也不至于静默）
  var EMERGENCY = {
    id: 'x_title', t: '方岛之晨（兜底）', k: 'D', sc: 'maj', bpm: 92, p: 'I V vi IV', q: 'vi IV I V',
    le: 'ep', co: 'piano', ci: 'broken', ba: 'pbass', bs: 'ballad', ar: 'celesta', as: 'up', pd: 'warm', pe: 'soft',
    ma: '5 6 8 6 5 3 5 - 6 8 9 8 6 5 6 -', mb: '8 9 8 6 5 6 8 - 9 8 6 5 3 5 6 -'
  };

  // ============================================================
  // 记谱解析：旋律（音级串）与和弦（罗马数字）
  // ============================================================
  // 旋律记号：1..9 = 调式音级（1 为根音，高八度用 8/9 或 1'），' 升八度、, 降八度，- 延长前一个音，0/. 休止，| 小节线（忽略）。每个 token = u 拍（默认 0.5 拍 = 八分音符）。
  function parseMotif(str, tr) {
    if (!str) return null;
    var toks = String(str).replace(/\|/g, ' ').trim().split(/\s+/);
    var u = tr.u || 0.5, root = KEY_PC[tr.k] || 0, sc = MODES[tr.sc || 'maj'] || MODES.maj;
    var evs = [], cur = 0, last = null;
    for (var i = 0; i < toks.length; i++) {
      var p = toks[i]; if (!p) continue;
      if (p === '-') { if (last) last.units += 1; cur += 1; continue; }
      if (p === '0' || p === '.') { cur += 1; last = null; continue; }
      var m = /^(\d+)([',]*)$/.exec(p); if (!m) { cur += 1; continue; }
      var n = parseInt(m[1], 10); if (!n) { cur += 1; continue; }
      var oct = 0; for (var j = 0; j < m[2].length; j++) oct += m[2][j] === "'" ? 1 : -1;
      var k = n - 1, o = Math.floor(k / sc.length), idx = ((k % sc.length) + sc.length) % sc.length;
      var midi = 60 + root + 12 * (o + oct) + sc[idx];
      last = { at: cur * u, units: 1, midi: midi };
      evs.push(last); cur += 1;
    }
    for (var e = 0; e < evs.length; e++) {
      evs[e].dur = evs[e].units * u; delete evs[e].units;
      while (evs[e].midi > 96) evs[e].midi -= 12; while (evs[e].midi < 48) evs[e].midi += 12;
    }
    return { ev: evs, beats: cur * u };
  }

  var _chCache = {};
  function getChord(tok, tr) {
    var key = (tr.k || 'C') + '|' + tok;
    if (_chCache[key]) return _chCache[key];
    var rootKey = KEY_PC[tr.k]; if (rootKey === undefined) rootKey = 0;
    var t = String(tok || 'I').trim(), acc = 0;
    if (t.charAt(0) === 'b') { acc = -1; t = t.slice(1); } else if (t.charAt(0) === '#') { acc = 1; t = t.slice(1); }
    var m = /^([ivIV]+)(.*)$/.exec(t) || [0, 'I', ''];
    var rn = m[1], deg = ROMAN[rn.toUpperCase()]; if (deg === undefined) deg = 0;
    var minor = rn === rn.toLowerCase();
    var suf = String(m[2] || '').replace(/°/g, 'dim');
    if (minor && suf === '') suf = 'm';
    var tones = CHORD_Q[suf]; if (!tones) tones = minor ? [0, 3, 7] : [0, 4, 7];
    var pc = (rootKey + deg + acc + 120) % 12;
    var midis = tones.map(function (o) { return 48 + pc + o; });
    var pool = [];
    for (var oct = 0; oct < 2; oct++) for (var k = 0; k < tones.length; k++) pool.push(60 + pc + tones[k] + 12 * oct);
    pool.sort(function (a, b) { return a - b; });
    var out = { rootPc: pc, tones: tones, minor: minor, midis: midis, pool: pool };
    _chCache[key] = out; return out;
  }

  // ============================================================
  // 鼓组律动（16 分音符步进；4/4 = 16 步，3/4 = 12 步）
  // ============================================================
  var GROOVES = {
    none: {},
    hat: { hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    soft: { kick: [0, 8], rim: [4, 12], shaker: [0, 2, 4, 6, 8, 10, 12, 14] },
    brush: { kick: [0, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], shaker: [2, 6, 10, 14] },
    ballad: { kick: [0, 10], snare: [8], shaker: [0, 2, 4, 6, 8, 10, 12, 14] },
    pop: { kick: [0, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], tamb: [4, 12] },
    pop16: { kick: [0, 6, 8, 14], snare: [4, 12], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], clap: [12] },
    rock: { kick: [0, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    drive: { kick: [0, 6, 8, 12], snare: [4, 12], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], tamb: [0, 4, 8, 12] },
    funk: { kick: [0, 7, 10], snare: [4, 9, 12, 15], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
    bossa: { kick: [0, 6, 12], rim: [0, 3, 6, 10, 13], shaker: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
    samba: { kick: [0, 8], conga: [2, 5, 7, 9, 11, 14], shaker: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], tamb: [4, 12] },
    calypso: { kick: [0, 8], conga: [0, 3, 6, 8, 11, 14], wood: [2, 5, 10, 13], shaker: [0, 2, 4, 6, 8, 10, 12, 14], tamb: [4, 12] },
    latin: { kick: [0, 8], conga: [0, 4, 6, 10, 12, 14], rim: [3, 9], shaker: [0, 2, 4, 6, 8, 10, 12, 14] },
    swing: { kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], shaker: [4, 12] },
    half: { kick: [0, 8], snare: [8], hat: [0, 2, 4, 6, 8, 10, 12, 14], rim: [14] },
    toy: { kick: [0, 8], wood: [0, 3, 6, 10, 12], shaker: [0, 2, 4, 6, 8, 10, 12, 14] },
    taiko: { kick: [0, 6, 10], tom: [0, 3, 6, 10, 12, 14], rim: [4, 12], shaker: [0, 2, 4, 6, 8, 10, 12, 14] },
    march: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    clap: { kick: [0, 8], clap: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    // —— 3/4（12 步）——
    waltz: { kick: [0], rim: [4, 8], hat: [0, 4, 8], shaker: [0, 2, 4, 6, 8, 10] },
    waltzlight: { kick: [0], shaker: [0, 2, 4, 6, 8, 10], rim: [8] },
    swing3: { kick: [0, 8], snare: [4, 8], hat: [0, 2, 4, 6, 8, 10] },
    latin3: { kick: [0, 8], conga: [0, 3, 6, 8, 11], shaker: [0, 2, 4, 6, 8, 10] }
  };

  // ============================================================
  // 合成器：每个音色一个短包络发声器（零采样）
  // ============================================================
  function mkG(ctx, dest) { var g = ctx.createGain(); g.gain.value = 0.0001; g.connect(dest); return g; }
  function mkO(ctx, type, f, t, end) { var o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(end); return o; }
  function pluckEnv(g, t, peak, atk, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dec);
  }
  function holdEnv(g, t, peak, atk, dur, sus, rel) {
    var a = Math.max(0.004, Math.min(atk, dur * 0.5));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + a);
    var end = Math.max(a + 0.02, dur);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak * sus), t + end);
    g.gain.exponentialRampToValueAtTime(0.0001, t + end + rel);
  }
  function nz(t, dur, peak, dest, type, freq, q, atk) {
    var ctx = A.ctx; if (!ctx || !A.noiseBuf) return;
    var s = ctx.createBufferSource(); s.buffer = A.noiseBuf; s.loop = true;
    var f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7;
    var g = mkG(ctx, dest);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + (atk || 0.002)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); s.start(t, Math.random() * 1.4); s.stop(t + dur + 0.03);
  }

  var _mn = 0;
  function playNote(inst, f, t, dur, vel, dest) {
    var ctx = A.ctx; if (!ctx || !(f > 0) || !isFinite(f)) return;
    vel = clamp(vel, 0.02, 1.3); dur = Math.max(0.04, dur); if (dur > 3.2) dur = 3.2;
    var g, o, o2, o3, lp, mix, d, end, a, m;
    _mn++; if (M.stats) M.stats.notes++;
    switch (inst) {
      case 'piano':
        d = Math.min(0.95, dur * 0.85 + 0.22); end = t + d + 0.07;
        g = mkG(ctx, dest); pluckEnv(g, t, 0.085 * vel, 0.005, d);
        lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(4600, Math.max(1500, f * 5)), t); lp.frequency.exponentialRampToValueAtTime(700, t + d);
        o = mkO(ctx, 'triangle', f, t, end); o2 = mkO(ctx, 'sine', f * 2, t, end);
        mix = ctx.createGain(); mix.gain.value = 0.16; o.connect(lp); o2.connect(mix); mix.connect(lp); lp.connect(g); break;
      case 'ep':
        d = Math.min(1.0, dur * 0.9 + 0.25); end = t + d + 0.07;
        g = mkG(ctx, dest); pluckEnv(g, t, 0.09 * vel, 0.004, d);
        o = mkO(ctx, 'sine', f, t, end); o2 = mkO(ctx, 'sine', f * 2, t, end);
        mix = ctx.createGain(); mix.gain.setValueAtTime(f * 1.4, t); mix.gain.exponentialRampToValueAtTime(f * 0.12, t + 0.2);
        o2.connect(mix); mix.connect(o.frequency); o.connect(g); break;
      case 'pluck': case 'ukulele': case 'harp':
        var sp = inst === 'ukulele';
        d = sp ? Math.min(0.42, dur + 0.16) : Math.min(0.8, dur * 0.7 + 0.3); end = t + d + 0.07;
        g = mkG(ctx, dest); pluckEnv(g, t, (inst === 'harp' ? 0.095 : 0.105) * vel, 0.003, d);
        lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(sp ? 3000 : 2400, t); lp.frequency.exponentialRampToValueAtTime(650, t + d);
        o = mkO(ctx, 'triangle', f, t, end); o2 = mkO(ctx, 'sawtooth', f * 2, t, end); mix = ctx.createGain(); mix.gain.value = sp ? 0.22 : 0.12;
        o.connect(lp); o2.connect(mix); mix.connect(lp); lp.connect(g); break;
      case 'marimba':
        d = Math.min(0.42, dur * 0.5 + 0.16); end = t + d + 0.06;
        g = mkG(ctx, dest); pluckEnv(g, t, 0.13 * vel, 0.002, d);
        o = mkO(ctx, 'sine', f, t, end); o2 = mkO(ctx, 'sine', f * 4, t, end);
        mix = ctx.createGain(); mix.gain.setValueAtTime(0.14, t); mix.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        o.connect(g); o2.connect(mix); mix.connect(g); break;
      case 'kalimba':
        d = Math.min(0.5, dur * 0.6 + 0.2); end = t + d + 0.06;
        g = mkG(ctx, dest); pluckEnv(g, t, 0.12 * vel, 0.002, d);
        o = mkO(ctx, 'sine', f, t, end); o2 = mkO(ctx, 'triangle', f * 2, t, end);
        mix = ctx.createGain(); mix.gain.value = 0.22; o.connect(g); o2.connect(mix); mix.connect(g); break;
      case 'celesta': case 'musicbox':
        var mbx = inst === 'musicbox';
        d = Math.min(0.85, dur * 0.5 + (mbx ? 0.35 : 0.5)); end = t + d + 0.06;
        g = mkG(ctx, dest); pluckEnv(g, t, (mbx ? 0.08 : 0.09) * vel, 0.002, d);
        o = mkO(ctx, mbx ? 'triangle' : 'sine', f, t, end); o2 = mkO(ctx, 'sine', f * 2.76, t, end);
        mix = ctx.createGain(); mix.gain.value = 0.22; o.connect(g); o2.connect(mix); mix.connect(g);
        o3 = mkO(ctx, 'sine', f * 5.4, t, t + 0.22); var m3 = ctx.createGain(); m3.gain.value = 0.05; o3.connect(m3); m3.connect(g); break;
      case 'glass':
        end = t + dur + 0.36;
        g = mkG(ctx, dest); holdEnv(g, t, 0.08 * vel, 0.018, dur, 0.55, 0.22);
        o = mkO(ctx, 'sine', f, t, end); o2 = mkO(ctx, 'triangle', f * 2, t, end);
        mix = ctx.createGain(); mix.gain.value = 0.16; o.connect(g); o2.connect(mix); mix.connect(g); break;
      case 'flute':
        end = t + dur + 0.22;
        g = mkG(ctx, dest); holdEnv(g, t, 0.115 * vel, 0.04, dur, 0.82, 0.09);
        o = mkO(ctx, 'sine', f, t, end); o2 = mkO(ctx, 'triangle', f, t, end);
        mix = ctx.createGain(); mix.gain.value = 0.14; o.connect(g); o2.connect(mix); mix.connect(g);
        try {
          var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.1;
          lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.0045, t + 0.22);
          lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(end + 0.02);
        } catch (e) { }
        break;
      case 'organ':
        end = t + dur + 0.14;
        g = mkG(ctx, dest); holdEnv(g, t, 0.06 * vel, 0.012, dur, 0.85, 0.06);
        o = mkO(ctx, 'sine', f, t, end); o2 = mkO(ctx, 'sine', f * 2, t, end); o3 = mkO(ctx, 'sine', f * 3, t, end);
        var og2 = ctx.createGain(); og2.gain.value = 0.4; var og3 = ctx.createGain(); og3.gain.value = 0.18;
        o.connect(g); o2.connect(og2); og2.connect(g); o3.connect(og3); og3.connect(g); break;
      case 'chip':
        a = Math.min(dur, 0.22);
        g = mkG(ctx, dest); holdEnv(g, t, 0.062 * vel, 0.004, a, 0.6, 0.04);
        lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = 0.5;
        o = mkO(ctx, 'square', f, t, t + a + 0.09); o.connect(lp); lp.connect(g); break;
      case 'strings':
        end = t + dur + 0.28;
        g = mkG(ctx, dest); holdEnv(g, t, 0.068 * vel, 0.09, dur, 0.82, 0.14);
        lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(1700, Math.max(900, f * 4.2)); lp.Q.value = 0.4;
        o = mkO(ctx, 'sawtooth', f, t, end); o2 = mkO(ctx, 'sawtooth', f * 1.005, t, end); o3 = mkO(ctx, 'sawtooth', f * 0.995, t, end);
        mix = ctx.createGain(); mix.gain.value = 0.33; o.connect(mix); o2.connect(mix); o3.connect(mix); mix.connect(lp); lp.connect(g); break;
      case 'brass':
        g = mkG(ctx, dest); holdEnv(g, t, 0.072 * vel, 0.03, dur, 0.8, 0.07);
        lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.1;
        lp.frequency.setValueAtTime(650, t); lp.frequency.linearRampToValueAtTime(Math.min(2600, 1000 + f * 3), t + 0.06); lp.frequency.linearRampToValueAtTime(1300, t + Math.max(0.09, dur));
        o = mkO(ctx, 'sawtooth', f, t, t + dur + 0.16); o2 = mkO(ctx, 'sawtooth', f * 1.004, t, t + dur + 0.16);
        mix = ctx.createGain(); mix.gain.value = 0.42; o.connect(mix); o2.connect(mix); mix.connect(lp); lp.connect(g); break;
      case 'bass':
        g = mkG(ctx, dest); holdEnv(g, t, 0.16 * vel, 0.006, dur, 0.78, 0.04);
        o = mkO(ctx, 'sine', f, t, t + dur + 0.09); o2 = mkO(ctx, 'triangle', f, t, t + dur + 0.09);
        mix = ctx.createGain(); mix.gain.value = 0.32; o.connect(g); o2.connect(mix); mix.connect(g); break;
      case 'pbass':
        g = mkG(ctx, dest); holdEnv(g, t, 0.15 * vel, 0.005, dur, 0.62, 0.045);
        lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(420, t + 0.14);
        o = mkO(ctx, 'triangle', f, t, t + dur + 0.09); o2 = mkO(ctx, 'sine', f, t, t + dur + 0.09);
        mix = ctx.createGain(); mix.gain.value = 0.55; o.connect(mix); o2.connect(mix); mix.connect(lp); lp.connect(g); break;
      case 'ubass':
        g = mkG(ctx, dest); pluckEnv(g, t, 0.16 * vel, 0.012, Math.min(0.6, dur + 0.2));
        lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 720;
        o = mkO(ctx, 'triangle', f, t, t + dur + 0.28); o2 = mkO(ctx, 'sine', f * 2, t, t + dur + 0.28);
        mix = ctx.createGain(); mix.gain.value = 0.18; o.connect(lp); o2.connect(mix); mix.connect(lp); lp.connect(g); break;
      case 'funkbass':
        g = mkG(ctx, dest); holdEnv(g, t, 0.14 * vel, 0.005, dur, 0.5, 0.04);
        lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(1500, t); lp.frequency.exponentialRampToValueAtTime(380, t + 0.12);
        o = mkO(ctx, 'sawtooth', f, t, t + dur + 0.09); o2 = mkO(ctx, 'sine', f, t, t + dur + 0.09);
        mix = ctx.createGain(); mix.gain.value = 0.4; o.connect(mix); o2.connect(mix); mix.connect(lp); lp.connect(g); break;
      case 'sub':
        g = mkG(ctx, dest); holdEnv(g, t, 0.18 * vel, 0.02, dur, 0.8, 0.1);
        o = mkO(ctx, 'sine', f, t, t + dur + 0.18); o.connect(g); break;
      default:
        d = Math.min(0.9, dur * 0.9 + 0.22); end = t + d + 0.07;
        g = mkG(ctx, dest); pluckEnv(g, t, 0.088 * vel, 0.004, d);
        o = mkO(ctx, 'sine', f, t, end); o2 = mkO(ctx, 'sine', f * 2, t, end);
        mix = ctx.createGain(); mix.gain.setValueAtTime(f * 1.2, t); mix.gain.exponentialRampToValueAtTime(f * 0.1, t + 0.18);
        o2.connect(mix); mix.connect(o.frequency); o.connect(g);
    }
  }

  function playPad(variant, f, t, dur, vel, dest) {
    var ctx = A.ctx; if (!ctx) return;
    var g = mkG(ctx, dest);
    holdEnv(g, t, 0.042 * vel, 0.2, Math.min(dur, 3.0), 0.72, 0.32);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = variant === 'air' ? 1500 : variant === 'str' ? 1100 : 800; lp.Q.value = 0.4;
    var mix = ctx.createGain(); mix.gain.value = 0.4;
    var type = variant === 'air' ? 'sine' : 'triangle';
    var end = t + Math.min(dur, 3.0) + 0.4;
    var o1 = mkO(ctx, type, f, t, end), o2 = mkO(ctx, type, f * 1.006, t, end), o3 = mkO(ctx, 'sine', f * 0.5, t, end);
    var g3 = ctx.createGain(); g3.gain.value = 0.35;
    o1.connect(mix); o2.connect(mix); o3.connect(g3); g3.connect(mix); mix.connect(lp); lp.connect(g);
    if (M.stats) M.stats.pads++;
  }

  function playPerc(kind, t, vel, dest) {
    var ctx = A.ctx; if (!ctx) return;
    var g, o;
    if (M.stats) M.stats.perc++;
    switch (kind) {
      case 'kick':
        g = mkG(ctx, dest); pluckEnv(g, t, 0.30 * vel, 0.003, 0.15);
        o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.09);
        o.connect(g); o.start(t); o.stop(t + 0.24); break;
      case 'snare':
        nz(t, 0.085, 0.10 * vel, dest, 'bandpass', 1700, 0.8);
        g = mkG(ctx, dest); pluckEnv(g, t, 0.035 * vel, 0.002, 0.05);
        o = mkO(ctx, 'triangle', 188, t, t + 0.09); o.connect(g); break;
      case 'rim':
        g = mkG(ctx, dest); pluckEnv(g, t, 0.05 * vel, 0.001, 0.022);
        o = mkO(ctx, 'square', 1080, t, t + 0.05); o.connect(g);
        nz(t, 0.014, 0.024 * vel, dest, 'highpass', 3200, 0.6); break;
      case 'hat':
        nz(t, 0.03, 0.034 * vel, dest, 'highpass', 7600, 0.7); break;
      case 'shaker':
        nz(t, 0.055, 0.03 * vel, dest, 'bandpass', 5200, 1.3, 0.008); break;
      case 'clap':
        nz(t, 0.06, 0.065 * vel, dest, 'bandpass', 1400, 0.9); nz(t + 0.014, 0.06, 0.055 * vel, dest, 'bandpass', 1400, 0.9); nz(t + 0.028, 0.07, 0.048 * vel, dest, 'bandpass', 1500, 0.9); break;
      case 'tamb':
        nz(t, 0.075, 0.036 * vel, dest, 'highpass', 6200, 0.6);
        g = mkG(ctx, dest); pluckEnv(g, t, 0.012 * vel, 0.002, 0.04); o = mkO(ctx, 'sine', 3800, t, t + 0.08); o.connect(g); break;
      case 'tom':
        g = mkG(ctx, dest); pluckEnv(g, t, 0.16 * vel, 0.003, 0.13);
        o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(92, t + 0.1);
        o.connect(g); o.start(t); o.stop(t + 0.22); break;
      case 'conga':
        g = mkG(ctx, dest); pluckEnv(g, t, 0.105 * vel, 0.002, 0.085);
        o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(255, t); o.frequency.exponentialRampToValueAtTime(205, t + 0.06);
        o.connect(g); o.start(t); o.stop(t + 0.15); break;
      case 'wood':
        g = mkG(ctx, dest); pluckEnv(g, t, 0.05 * vel, 0.001, 0.026);
        o = mkO(ctx, 'square', 760, t, t + 0.06); o.connect(g);
        g = mkG(ctx, dest); pluckEnv(g, t, 0.02 * vel, 0.001, 0.018); o = mkO(ctx, 'sine', 1450, t, t + 0.05); o.connect(g); break;
    }
  }

  // ============================================================
  // 编排：曲式 → 段落；每小节铺各声部
  // ============================================================
  function secGain(sec) {
    var k = sec.kind;
    if (k === 'I') return 0.72; if (k === 'O') return 0.78; if (k === 'B') return 0.62; if (k === 'c') return 0.78;
    return sec.lvl >= 3 ? 1.0 : sec.lvl >= 2 ? 0.95 : 0.86;
  }
  function swingBeat(p, sw) {
    if (!sw) return p;
    var b = Math.floor(p + 1e-6), f = p - b;
    if (f < 0.01) return p;
    if (f <= 0.5) return b + (f / 0.5) * (0.5 + sw);
    return b + 0.5 + sw + ((f - 0.5) / 0.5) * (0.5 - sw);
  }
  function arpIdx(style, i, n) {
    style = style || 'up';
    switch (style) {
      case 'down': return (n - 1 - (i % n));
      case 'updown': var m = 2 * n - 2; if (m <= 0) return 0; var t = i % m; return t < n ? t : m - t;
      case 'broken': var pat = [0, 2, 1, 3, 2, 4, 3, 5]; return pat[i % 8] % n;
      case 'wave': var w = [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 4, 6, 4, 2]; return w[i % w.length] % n;
      case 'pedal': return (i % 2 === 0) ? 0 : (1 + ((i >> 1) % Math.max(1, n - 1)));
      case 'tres': var tr3 = [0, 2, 3, 1, 3, 4, 2, 0]; return tr3[i % 8] % n;
      default: return i % n;
    }
  }

  function buildSections(p) {
    var tr = p.tr;
    var fm = String(tr.fm || (p.mot.c ? 'I a b c a2 b2 O' : 'I a b a2 b2 O')).trim().split(/\s+/);
    var secs = [], bar = 0;
    for (var i = 0; i < fm.length; i++) {
      var code = fm[i]; if (!code) continue;
      var kind = code.charAt(0), lvl = parseInt(code.slice(1), 10);
      if (isNaN(lvl)) lvl = (kind === 'a' || kind === 'b' || kind === 'c') ? 1 : 0;
      var bars, prog;
      if (kind === 'I') { bars = 2; prog = tr.p; }
      else if (kind === 'O') { bars = 2; prog = tr.p; }
      else if (kind === 'B') { bars = 2; prog = tr.r || tr.q || tr.p; }
      else {
        var mt = kind === 'c' ? (p.mot.c || p.mot.b || p.mot.a) : (kind === 'b' ? (p.mot.b || p.mot.a) : p.mot.a);
        if (!mt) mt = p.mot.a;
        bars = Math.max(1, Math.ceil(mt.beats / p.bt - 1e-6));
        prog = kind === 'b' ? (tr.q || tr.p) : kind === 'c' ? (tr.r || tr.q || tr.p) : tr.p;
      }
      bars = Math.min(bars, 8);
      secs.push({ code: code, kind: kind, lvl: lvl, bars: bars, prog: prog, progArr: String(prog).trim().split(/\s+/), bar0: bar });
      bar += bars;
    }
    return secs;
  }

  var _prepCache = {};
  function getPrep(tr) {
    var c = _prepCache[tr.id];
    if (c && c._src === tr) return c;
    var p = { _src: tr, tr: tr, bt: Math.max(2, tr.bt || 4), u: tr.u || 0.5, bpm: clamp(tr.bpm || 100, 48, 200) };
    p.bd = 60 / p.bpm; p.swing = SWING_GROOVES[tr.pe] ? 0.13 : 0;
    p.mot = { a: parseMotif(tr.ma, tr), b: parseMotif(tr.mb, tr), c: parseMotif(tr.mc, tr) };
    if (!p.mot.a) p.mot.a = { ev: [], beats: 4 };
    if (!p.mot.b) p.mot.b = p.mot.a;
    p.sections = buildSections(p);
    _prepCache[tr.id] = p; return p;
  }

  // —— 各声部 ——
  function schedComp(p, bus, t0, bd, sec, i, ch, sw, lvl) {
    var tr = p.tr, bt = p.bt, inst = tr.co || 'ep', style = tr.ci || 'block';
    var lv = secGain(sec) * (lvl >= 3 ? 1.06 : lvl >= 2 ? 1.0 : 0.92);
    var midis = ch.midis;
    var stag = (inst === 'piano' || inst === 'pluck' || inst === 'ukulele' || inst === 'harp' || inst === 'kalimba') ? 0.010 : 0.004;
    function hit(beat, durBeats, vel, notes) {
      var list = notes || midis, tt = t0 + swingBeat(beat, sw) * bd, dur = Math.max(0.07, durBeats * bd);
      for (var k = 0; k < list.length; k++) playNote(inst, mtof(list[k]), tt + k * stag, dur, vel * lv * (k === 0 ? 1 : 0.88), bus.main);
    }
    var s, n, beat, v;
    if (style === 'arp' || style === 'arp16') {
      var pool = ch.pool, spb = style === 'arp16' ? 4 : 2; n = bt * spb;
      for (s = 0; s < n; s++) {
        beat = s / spb; var idx = arpIdx(tr.as || 'up', s, pool.length);
        v = ((s % spb) === 0 ? 0.82 : 0.64) * lv;
        playNote(inst, mtof(pool[idx]), t0 + swingBeat(beat, sw) * bd + (s % 2 ? 0.003 : 0), (spb === 4 ? 0.32 : 0.62) * bd, v, (s % 2) ? (bus.R || bus.main) : (bus.L || bus.main));
      }
    } else if (style === 'strum' || style === 'offbeat') {
      n = bt * 2;
      for (s = 0; s < n; s++) {
        if (style === 'offbeat' && s % 2 === 0) continue;
        v = (s % 4 === 0 ? 1.0 : s % 2 === 0 ? 0.82 : 0.62) * lv;
        hit(s * 0.5, 0.42, v);
      }
    } else if (style === 'stab') {
      var hits = bt === 3 ? [0, 1, 2] : bt === 4 ? [0, 0.75, 1.5, 2.5] : null;
      if (!hits) { hits = []; for (var h = 0; h < bt; h += 1.25) hits.push(h); }
      for (var a = 0; a < hits.length; a++) hit(hits[a], 0.28, (a === 0 ? 1 : 0.82) * lv);
    } else if (style === 'broken') {
      for (var b = 0; b < bt; b++) playNote(inst, mtof(midis[b % midis.length]), t0 + swingBeat(b, sw) * bd, 0.9 * bd, (b === 0 ? 0.95 : 0.78) * lv, bus.main);
    } else if (style === 'waltz') {
      hit(0, 0.8, 0.95 * lv, [midis[0] - 12].concat(midis.slice(0, 2)));
      for (var w = 1; w < bt; w++) hit(w, 0.55, 0.72 * lv);
    } else if (style === 'pulse') {
      for (var q = 0; q < bt; q++) hit(q, 0.8, (q === 0 ? 0.9 : 0.72) * lv);
    } else if (style === 'block8') {
      for (var e = 0; e < bt * 2; e++) hit(e * 0.5, 0.4, (e % 2 === 0 ? 0.86 : 0.66) * lv);
    } else {
      var beats = bt === 3 ? [0, 1, 2] : bt === 4 ? [0, 1.5, 2.5] : null;
      if (!beats) { beats = []; for (var bb = 0; bb < bt; bb++) beats.push(bb); }
      for (var c = 0; c < beats.length; c++) hit(beats[c], Math.min(1.7, bt * 0.75), (c === 0 ? 1 : 0.8) * lv);
    }
  }

  function schedArp(p, bus, t0, bd, sec, i, ch, sw, lvl, soft) {
    var tr = p.tr, inst = tr.ar; if (!inst) return;
    var pool = ch.pool; if (!pool || !pool.length) return;
    var bt = p.bt, style = tr.as || 'up', spb = /16/.test(style) ? 4 : 2, n = bt * spb;
    var lv = secGain(sec) * (soft ? 0.74 : 1) * (lvl >= 3 ? 1.05 : 1);
    for (var s = 0; s < n; s++) {
      var idx = arpIdx(style, s, pool.length), beat = s / spb;
      var v = ((s % spb) === 0 ? 0.8 : 0.6) * lv;
      var dest = (s % 2) ? (bus.R || bus.main) : (bus.L || bus.main);
      playNote(inst, mtof(pool[idx]), t0 + swingBeat(beat, sw) * bd + (s % 2 ? 0.003 : 0), (spb === 4 ? 0.34 : 0.65) * bd, v, dest);
    }
  }

  function schedBass(p, bus, t0, bd, sec, i, ch, nx, sw, lvl, forceStyle) {
    var tr = p.tr, bt = p.bt, inst = tr.ba || 'pbass', style = forceStyle || tr.bs || 'pop';
    var lv = secGain(sec) * (lvl >= 3 ? 1.04 : 1);
    var root = 36 + ch.rootPc, nroot = 36 + nx.rootPc;
    var app = nroot - root; while (app > 6) app -= 12; while (app < -6) app += 12; if (app === 0) app = 7;
    var third = ch.tones && ch.tones.length > 1 ? ch.tones[1] : 4;
    var evs = [], k;
    switch (style) {
      case 'whole': case 'pedal': evs.push([0, bt * 0.96, 0, 1]); break;
      case 'half': case 'ballad': evs.push([0, bt * 0.5 - 0.05, 0, 1]); evs.push([bt * 0.5, bt * 0.45, 7, 0.82]); break;
      case 'pulse':
        for (k = 0; k < bt * 2; k++) evs.push([k * 0.5, 0.42, k === bt * 2 - 1 ? 7 : 0, k % 2 === 0 ? 0.95 : 0.72]);
        break;
      case 'walk':
        if (bt === 4) evs.push([0, 0.9, 0, 1], [1, 0.85, third, 0.82], [2, 0.85, 7, 0.86], [3, 0.9, app, 0.8]);
        else { evs.push([0, 0.9, 0, 1]); for (k = 1; k < bt - 1; k++) evs.push([k, 0.85, 7, 0.85]); evs.push([bt - 1, 0.9, app, 0.8]); }
        break;
      case 'octave':
        for (k = 0; k < bt * 2; k++) evs.push([k * 0.5, 0.4, k % 2 ? 12 : 0, k % 4 === 0 ? 1 : 0.8]);
        break;
      case 'funk':
        if (bt === 4) evs.push([0, 0.24, 0, 1], [0.75, 0.2, 0, 0.8], [1.5, 0.24, 12, 0.9], [2.25, 0.2, 7, 0.8], [2.75, 0.2, 0, 0.9], [3.5, 0.2, 0, 0.85]);
        else evs.push([0, 0.24, 0, 1], [0.75, 0.2, 12, 0.85], [1.5, 0.24, 7, 0.85], [2.25, 0.2, 0, 0.85], [2.75, 0.2, 0, 0.8]);
        break;
      case 'march':
        for (k = 0; k < bt; k++) evs.push([k, 0.45, k % 2 ? 7 : 0, k === 0 ? 1 : 0.85]);
        break;
      case 'gallop':
        for (k = 0; k < bt; k++) evs.push([k, 0.22, 0, 0.95], [k + 0.25, 0.2, 0, 0.7], [k + 0.5, 0.42, 0, 0.85]);
        break;
      case 'bossa':
        if (bt === 4) evs.push([0, 0.9, 0, 1], [1.5, 0.4, 7, 0.8], [2.5, 0.4, 0, 0.9], [3.5, 0.4, 7, 0.8]);
        else evs.push([0, 0.9, 0, 1], [1.5, 0.4, 7, 0.8], [2.5, 0.35, 7, 0.75]);
        break;
      case 'pop':
        if (bt === 4) evs.push([0, 0.42, 0, 1], [1.5, 0.22, 0, 0.8], [2, 0.42, 7, 0.9], [3.5, 0.22, 0, 0.8]);
        else { evs.push([0, 0.42, 0, 1]); for (k = 1; k < bt; k++) evs.push([k, 0.36, k % 2 ? 0 : 7, 0.84]); evs.push([bt - 0.5, 0.22, 0, 0.78]); }
        break;
      default: evs.push([0, bt * 0.48, 0, 1], [bt * 0.5, bt * 0.44, 7, 0.85]);
    }
    for (var e = 0; e < evs.length; e++) {
      var it = evs[e]; if (it[0] >= bt) continue;
      playNote(inst, mtof(root + it[2]), t0 + swingBeat(it[0], sw) * bd, Math.min(it[1], bt - it[0]) * bd * 0.96, it[3] * lv, bus.main);
    }
  }

  function schedLead(p, bus, t0, bd, sec, i, motif, sw, lvl, soft) {
    if (!motif || !motif.ev.length) return;
    var tr = p.tr, inst = tr.le || 'ep', bt = p.bt, ml = motif.beats; if (ml <= 0) return;
    var secBeats = sec.bars * bt, barA = i * bt, barB = barA + bt;
    var lv = (soft ? 0.58 : 0.95) * (lvl >= 3 ? 1.05 : 1);
    for (var loop = 0; loop * ml < secBeats; loop++) {
      for (var e = 0; e < motif.ev.length; e++) {
        var ev = motif.ev[e], ab = loop * ml + ev.at;
        if (ab < barA - 1e-4 || ab >= barB - 1e-4) continue;
        var tt = t0 + swingBeat(ab - barA, sw) * bd, ds = Math.min(ev.dur, 2.2) * bd;
        playNote(inst, mtof(ev.midi), tt, ds, lv, bus.main);
        if (lvl >= 3 && !soft && tr.lh !== 'none') playNote(tr.lh || inst, mtof(ev.midi - 12), tt + 0.004, ds, lv * 0.42, bus.main);
      }
    }
  }

  function schedPad(p, bus, t0, bd, sec, ch) {
    var pd = p.tr.pd; if (!pd || pd === 'none') return;
    var dur = (p.bt - 0.02) * bd, lv = secGain(sec) * (sec.kind === 'O' ? 0.85 : 1);
    var notes = ch.midis;
    for (var k = 0; k < notes.length; k++) playPad(pd, mtof(notes[k]), t0, dur, 0.9 * lv, bus.main);
    playPad(pd, mtof(notes[0] + 12), t0, dur, 0.45 * lv, bus.main);
  }

  function schedPerc(p, bus, t0, bd, sec, i, sw, lvl) {
    var tr = p.tr, groove = tr.pe || 'soft', pat = GROOVES[groove]; if (!pat) return;
    var bt = p.bt, lv = secGain(sec) * (lvl >= 3 ? 1.06 : lvl >= 2 ? 1.0 : 0.86), light = lvl <= 1;
    for (var kind in pat) {
      if (light && LIGHT_DROP[kind]) continue;
      var arr = pat[kind];
      for (var k = 0; k < arr.length; k++) {
        var st = arr[k], beat = st * 0.25; if (beat >= bt - 1e-6) continue;
        var base = (st % 4 === 0) ? 1 : (st % 2 === 0 ? 0.78 : 0.56);
        if (kind === 'snare' && st % 4 !== 0) base *= 0.45;
        if (light) base *= 0.62;
        var dest = (kind === 'hat' || kind === 'shaker' || kind === 'tamb') ? (bus.R || bus.main) : (kind === 'rim' || kind === 'wood' || kind === 'conga') ? (bus.L || bus.main) : bus.main;
        playPerc(kind, t0 + swingBeat(beat, sw) * bd, base * lv, dest);
      }
    }
    // 乐句末小节最后一拍加花（高能量段落）
    if (lvl >= 2 && i === sec.bars - 1 && !/^(none|hat|toy|waltzlight|soft)$/.test(groove)) {
      var fa = pat.tom ? 'tom' : (pat.conga ? 'conga' : (pat.snare ? 'snare' : 'rim'));
      var fb = pat.snare ? 'snare' : (pat.rim ? 'rim' : fa);
      var sb = bt - 1;
      for (var f = 0; f < 4; f++) playPerc(f % 2 ? fb : fa, t0 + swingBeat(sb + f * 0.25, sw) * bd, (0.55 + f * 0.12) * lv, bus.main);
    }
  }

  // ============================================================
  // 引擎状态 / 总线
  // ============================================================
  var M = {};
  XF.music = M;
  M.stats = { tracks: 0, bars: 0, notes: 0, perc: 0, pads: 0, picks: 0 };
  M.override = null;
  M._cur = null; M._pending = null; M._pendingAt = 0; M._t = 0; M._in = null;
  M._lastPick = { id: null, why: '' };

  var _rainLatch = false;
  function envFlags() {
    var C = XF.clock;
    var night = !!(C && C.isNight && C.isNight());
    if (A.mood === 'night') night = true;
    // R100：雨天音乐「一阵一阵」——原判定用 C.rain > 0.4 硬阈值，下雨过渡时雨量在 0.4 上下抖动，
    // 曲目就在「雨天曲 / 晴天曲」之间来回切。加滞回：>0.55 才进雨天曲，<0.25 才退出。
    var r = C ? (C.rain || 0) : 0;
    var wRain = !!(C && (C.weather === 'rain' || C.weather === 'storm'));
    if (wRain || r > 0.55) _rainLatch = true;
    else if (r < 0.25) _rainLatch = false;
    return { night: night, rain: _rainLatch };
  }

  function choose(day, nightId, rainId, f) {
    if (f.rain && rainId && getTrack(rainId)) return rainId;
    if (f.night && nightId && getTrack(nightId)) return nightId;
    return day;
  }

  // 室内 → 曲目
  function pickInterior(id, nm, f) {
    id = String(id || ''); nm = String(nm || '');
    if (/^kang_aurora/.test(id)) return 'm_aurora_hall';
    if (/^kang_/.test(id)) return /23f|top/.test(id) ? 'm_kd_room23' : 'm_kd_hotel';
    if (/mallb|b_1f/.test(id)) return 'm_mall_b1';
    if (/^mall/.test(id)) return 'm_mall';
    if (id === 'classroom') return 'm_classroom';
    if (id === 'observation') return 'm_eye';
    if (id === 'canteen') return 'm_canteen';
    if (id === 'base') return 'm_base';
    if (id === 'digital') return 'm_city';
    if (id === 'convenience' || id === 'biduofan') return 'm_qixia';
    if (/^shop_/.test(id) || id === 'generic_shop') return choose('m_city', 'm_city_night', 'm_city_rain', f);
    return null;
  }

  // 自由探索 / 开场：按所在位置选曲（地图 / 岛屿 / 区域 / 室内 / 时段 / 天气）
  function pickRegion() {
    var P = XF.player, W = XF.world || {}, ST = XF.ui && XF.ui.story, f = envFlags();
    var it = W.interiors && W.interiors.current;
    if (it) {
      var ti = pickInterior(it.id, it.name, f);
      if (ti && getTrack(ti)) return ti;
    }
    if (!P || P.x === undefined) return choose(ST && ST.freeRoam ? 'x_freeroam' : 'm_fangdao_day', ST && ST.freeRoam ? 'x_freeroam_n' : 'm_fangdao_night', 'm_fangdao_rain', f);
    var x = P.x, z = P.z, y = P.y || 0;
    // —— 康岛群岛 ——
    var KD = W.kangdao;
    if (KD && KD.contains && KD.contains(x, z)) {
      var key = KD.areaKey ? KD.areaKey(x - KD.x, z - KD.z) : 'main';
      switch (key) {
        case 'hub': return choose('i_hub_arrive', 'i_hub_night', 'i_hub_rain', f);
        case 'lotus': return choose('i_lotus_arrive', 'i_lotus_night', 'i_lotus_rain', f);
        case 'hotspring': return choose('i_hotspring', 'i_hotspring_night', 'i_hotspring_rain', f);
        case 'aurora': return choose('i_aurora_snow', 'i_aurora_aurora', null, f);
        case 'volcano': return choose('i_volcano', 'i_volcano_view', null, f);
        case 'green': return choose('i_green_picnic', 'i_green_night', 'i_green_breeze', f);
        case 'food': return choose('i_food_street', 'i_food_night', null, f);
        case 'happy': return choose('i_happy_slide', 'i_happy_night', null, f);
        case 'explore': return choose('i_explore', 'i_explore_night', 'i_explore_rain', f);
        case 'park': return 'm_kd_circus';
        case 'beach': return choose('m_kd_beach', 'm_kd_beach_night', null, f);
        case 'hotel': return y > 40 ? 'm_kd_room23' : 'm_kd_hotel';
        case 'pool': return 'm_kd_pool';
        case 'back': return 'm_kd_back';
        case 'dock': return 'm_kd_dock';
        case 'station': return 'm_kd_station';
        case 'sea': return 'm_kd_sea';
        default: return choose('m_kd_main', 'm_kd_main_n', null, f);
      }
    }
    // —— 天空王国 · 新城（云海之上）——
    var SK = W.skycity;
    if (SK && SK.contains && SK.contains(x, z) && y > 200) {
      if (y > 380) return choose('m_sky_tower', null, 'm_sky_rain', f);
      if (y > 330) return choose('m_sky_hotel', 'm_sky_hotel_room', 'm_sky_rain', f);
      return choose('m_sky_newcity', 'm_sky_newcity_night', 'm_sky_rain', f);
    }
    // —— 云上中转站（开场）——
    if (x > 2200 && z > 2200) return 'm_sky_station';
    // —— 方岛 ——
    if (Math.hypot(x + 560, z - 1000) < 34 || Math.hypot(x + 492, z - 1000) < 22) return choose('m_home', 'm_home_night', null, f);
    // 方岛地标：中央车站（0,-170）/ 海底隧道观景廊（-400,1190）
    if (Math.hypot(x, z + 150) < 62) return 'm_station';
    if (Math.hypot(x + 400, z - 1190) < 32) return 'm_tunnel';
    var a = XF.data && XF.data.areaAt ? XF.data.areaAt(x, z) : null, aid = a ? a.id : '';
    switch (aid) {
      case 'qixia': return choose('m_qixia', 'm_qixia_night', 'm_qixia_rain', f);
      case 'city': return choose('m_city', 'm_city_night', 'm_city_rain', f);
      case 'school': {
        var hr = (XF.clock && XF.clock.minutes !== undefined) ? (XF.clock.minutes / 60) % 24 : 12;
        return (hr >= 15 && hr < 19.2) ? 'm_school_afternoon' : 'm_school';
      }
      case 'seaside': return choose('m_seaside', 'm_seaside_night', null, f);
      case 'medical': return 'm_medical';
      case 'energy': return 'm_energy';
      case 'oldtown': return choose('m_oldtown', 'm_oldtown_night', null, f);
      case 'suburb': {
        if (Math.hypot(x - 1400, z - 150) < 110) return 'm_east_beach';
        return 'm_east';
      }
    }
    if (Math.hypot(x - 1400, z - 150) < 110) return 'm_east_beach';
    var fr = !!(ST && ST.freeRoam);
    return choose(fr ? 'x_freeroam' : 'm_fangdao_day', fr ? 'x_freeroam_n' : 'm_fangdao_night', 'm_fangdao_rain', f);
  }

  // 总选曲：返回曲目 id
  M.pick = function () {
    if (!catalog() && !tryLoadData()) return 'x_title';
    if (M.override) return M.override;
    var G = XF.game, ST = XF.ui && XF.ui.story, mood = A.mood;
    if (ST && ST.openingActive) return 'x_ride';
    if (mood === 'title' || (G && G.mode === 'title')) return 'x_title';
    if (ST && ST.active && !ST.freeRoam) {
      var idx = ST.chapterIdx; if (idx === undefined || idx === null) idx = (G && G.state && G.state.chapterIdx) || 0;
      idx = Math.max(0, Math.min(99, idx | 0));
      return 'ch' + (idx + 1);
    }
    return pickRegion();
  };

  function makeBus() {
    var ctx = A.ctx;
    var main = ctx.createGain(); main.gain.value = 0.0001; main.connect(M._in);
    var L = null, R = null;
    try {
      if (ctx.createStereoPanner) {
        L = ctx.createStereoPanner(); L.pan.value = -0.3; L.connect(main);
        R = ctx.createStereoPanner(); R.pan.value = 0.3; R.connect(main);
      }
    } catch (e) { L = null; R = null; }
    return { gain: main, main: main, L: L || main, R: R || main };
  }

  M._initGraph = function () {
    if (M._in || !A.ready || !A.ctx) return;
    var ctx = A.ctx;
    try {
      if (ctx.createDynamicsCompressor && A.gMusic && A.master) {
        var comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16; comp.knee.value = 16; comp.ratio.value = 3.2; comp.attack.value = 0.006; comp.release.value = 0.16;
        try { A.gMusic.disconnect(); } catch (e) { }
        A.gMusic.connect(comp); comp.connect(A.master); M._in = comp;
      } else M._in = A.gMusic || A.master;
    } catch (e) { M._in = (A.gMusic || A.master); }
  };

  M._fadeOut = function (cur) {
    if (!cur) return;
    var b = cur.bus, now = A.ctx ? A.ctx.currentTime : 0;
    try {
      var g = b.gain.gain; g.cancelScheduledValues(now); g.setValueAtTime(Math.max(0.0001, g.value || 0.0001), now); g.linearRampToValueAtTime(0.0001, now + 0.45);
    } catch (e) { }
    setTimeout(function () { try { b.gain.disconnect(); } catch (e) { } }, 750);
  };

  M._start = function (id) {
    if (!A.ctx) return;
    var tr = getTrack(id);
    if (!tr) { tr = EMERGENCY; id = tr.id; }
    if (M._cur) M._fadeOut(M._cur);
    var now = A.ctx.currentTime, bus = makeBus();
    try { bus.gain.gain.setValueAtTime(0.0001, now); bus.gain.gain.linearRampToValueAtTime(1, now + 0.5); } catch (e) { }
    var c = getPrep(tr);
    var p = { id: tr.id, tr: c.tr, bt: c.bt, u: c.u, bpm: c.bpm, bd: c.bd, swing: c.swing, mot: c.mot, sections: c.sections, bus: bus };
    p.state = { nextBar: now + 0.14, bar: 0, secIdx: 0, barInSec: 0, loopN: 0 };
    M._cur = p; M._pending = null; M.stats.tracks++;
    M.stats.switches = M.stats.switches || [];
    M.stats.switches.push({ id: p.id, t: Math.round(now * 100) / 100 });
    if (M.stats.switches.length > 40) M.stats.switches.shift();
  };

  M._consider = function (want) {
    if (!getTrack(want)) { if (want !== 'x_title' && !getTrack('x_title')) want = 'x_title'; }
    if (M._cur && M._cur.id === want) { M._pending = null; return; }
    if (!M._cur) { M._start(want); return; }
    var curId = M._cur.id;
    var immediate = /^ch/.test(want) || /^ch/.test(curId) || want === 'x_title' || want === 'x_ride' || curId === 'x_title' || curId === 'x_ride';
    if (immediate || A.mood === 'none') { M._start(want); return; }
    var now = A.ctx ? A.ctx.currentTime : 0;
    if (M._pending !== want) { M._pending = want; M._pendingAt = now; return; }
    if (now - M._pendingAt >= 1.4) M._start(want);
  };

  M._stop = function () {
    if (M._cur) M._fadeOut(M._cur);
    M._cur = null; M._pending = null;
  };

  M.onMood = function (mood) {
    M._t = 0;
    if (mood === 'none') M._stop();
  };

  // R77g：独立调度器——音乐排程不再依赖游戏帧循环（主线程偶尔卡 100~300ms 时 rAF 停摆，
  // 恢复后 nextBar 已落后 → 一次补排十几个节点同时起播 = 电流声 + 卡顿循环）。
  // 用 setInterval 40ms 独立驱动；即使页面掉帧，WebAudio 按绝对时间精确起播，听感稳定。
  var _pumpId = 0;
  function _pump() {
    if (!A.ready || !A.ctx) return;
    if (!M._in) M._initGraph();
    if (!M._in || !M._cur) return;
    if (A.ctx.state !== 'running') return;
    var now = A.ctx.currentTime, guard = 0;
    var st = M._cur.state;
    // 防爆音：过去的排程时间必须拉回「将来」，否则一堆节点会同时立刻起播
    if (st.nextBar < now + 0.02) st.nextBar = now + 0.06;
    while (M._cur && M._cur.state.nextBar < now + 0.25 && guard++ < 1) M._scheduleBar();
  }
  function _ensurePump() {
    if (_pumpId || typeof setInterval === 'undefined') return;
    _pumpId = setInterval(function () { try { _pump(); } catch (e) { } }, 40);
  }

  M.update = function (dt) {
    if (!A.ready || !A.ctx) return;
    if (!M._in) M._initGraph();
    if (A.mood === 'none') { if (M._cur) M._stop(); return; }
    if (!M._in) return;
    _ensurePump();
    M._t -= dt;
    if (M._t <= 0) {
      M._t = 0.2;
      var want = M.pick();
      M._lastPick = { id: want, why: (M.override ? 'override' : 'auto') };
      M._consider(want);
    }
    // 兜底：主线程如果长时间被卡住（rAF 慢），pump 仍会按期补排；这里每帧只做一次轻量推进
    if (M._cur) _pump();
  };

  M._scheduleBar = function () {
    var p = M._cur; if (!p) return;
    var st = p.state, secs = p.sections; if (!secs.length) { p.state.secIdx = 0; return; }
    if (st.secIdx >= secs.length) { st.secIdx = 0; st.barInSec = 0; st.loopN++; }
    var sec = secs[st.secIdx], i = st.barInSec;
    var bt = p.bt, bd = p.bd, t0 = st.nextBar, tr = p.tr, sw = p.swing;
    // R77g：t0 兜底——绝不早于 ctx 当前时间，避免所有音符被 WebAudio 立即同时触发（爆音）
    if (A.ctx && t0 < A.ctx.currentTime + 0.01) { t0 = A.ctx.currentTime + 0.05; st.nextBar = t0; }
    var progArr = sec.progArr, tok = progArr[i % progArr.length];
    var ch = getChord(tok, tr), nx = getChord(progArr[(i + 1) % progArr.length], tr);
    var kind = sec.kind, lvl = sec.lvl, bus = p.bus;
    if (kind === 'I') {
      if (tr.pd && tr.pd !== 'none') schedPad(p, bus, t0, bd, sec, ch);
      if (tr.ar) schedArp(p, bus, t0, bd, sec, i, ch, sw, 0, true); else schedComp(p, bus, t0, bd, sec, i, ch, sw, 0);
      if (!tr.ar && (!tr.pd || tr.pd === 'none')) schedBass(p, bus, t0, bd, sec, i, ch, nx, sw, 0, 'whole');
    } else if (kind === 'O') {
      schedComp(p, bus, t0, bd, sec, i, ch, sw, 0);
      if (tr.pd && tr.pd !== 'none') schedPad(p, bus, t0, bd, sec, ch);
      schedBass(p, bus, t0, bd, sec, i, ch, nx, sw, 0, 'whole');
      if (tr.ar) schedArp(p, bus, t0, bd, sec, i, ch, sw, 0, true);
    } else if (kind === 'B') {
      schedComp(p, bus, t0, bd, sec, i, ch, sw, 0);
      if (tr.pd && tr.pd !== 'none') schedPad(p, bus, t0, bd, sec, ch);
      schedBass(p, bus, t0, bd, sec, i, ch, nx, sw, 0, 'whole');
      schedLead(p, bus, t0, bd, sec, i, p.mot.a, sw, 1, true);
    } else {
      var isBridge = kind === 'c';
      var m = isBridge ? (p.mot.c || p.mot.b || p.mot.a) : (kind === 'b' ? (p.mot.b || p.mot.a) : p.mot.a);
      var lv = isBridge ? 1 : lvl;
      schedComp(p, bus, t0, bd, sec, i, ch, sw, lv);
      schedBass(p, bus, t0, bd, sec, i, ch, nx, sw, lv);
      schedLead(p, bus, t0, bd, sec, i, m, sw, lv, isBridge);
      if (lv >= 2 && tr.ar) schedArp(p, bus, t0, bd, sec, i, ch, sw, lv, false);
      if (tr.pd && tr.pd !== 'none') schedPad(p, bus, t0, bd, sec, ch);
      if (tr.pe && tr.pe !== 'none') schedPerc(p, bus, t0, bd, sec, i, sw, lv);
    }
    st.barInSec++; st.bar++;
    if (st.barInSec >= sec.bars) { st.barInSec = 0; st.secIdx++; }
    st.nextBar += bt * bd;
    M.stats.bars++;
  };

  // —— 调试 / 预览接口 ——
  M.current = function () { return M._cur ? M._cur.id : null; };
  M.nowPlaying = function () {
    if (!M._cur) return null;
    var tr = M._cur.tr, st = M._cur.state, sec = M._cur.sections[st.secIdx] || null;
    return { id: tr.id, title: tr.t, emo: tr.e, key: tr.k, scale: tr.sc, bpm: M._cur.bpm, section: sec ? sec.code : '', bar: st.bar };
  };
  M.list = function () { var D = catalog(); return (D && D.tracks) ? D.tracks.slice() : []; };
  M.setOverride = function (id) { M.override = id || null; M._t = 0; M._pending = null; };
  M.preview = function (id) { M.setOverride(id); };
  // 自测 / 工具用内部钩子
  M._getTrack = getTrack; M._parseMotif = parseMotif; M._getChord = getChord; M._getPrep = getPrep;
  M._pickRegion = pickRegion; M._envFlags = envFlags; M._GROOVES = GROOVES; M._MODES = MODES; M._KEY_PC = KEY_PC;
})();