/* 小方趣生活 · 声音：全部由 WebAudio 实时合成（零音频文件）
 * 环境声：海浪、风、雨、蝉鸣/虫鸣；音乐：程序化生成的和弦与旋律；音效：脚步、跳跃、开关门、猫叫…
 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.core = XF.core || {};

  var A = {
    ctx: null, ready: false, master: null, gMusic: null, gSfx: null, gAmb: null,
    mood: 'none', vol: { master: 0.8, music: 0.55, sfx: 0.8, amb: 0.7 },
    _nextBar: 0, _nextAmb: 0, _beat: 0, _chordIdx: 0, _rain: null, _sea: null, _wind: null, _rainGain: null
  };
  window.XF.audio = A;

  A.init = function () {
    if (A.ready) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ctx = A.ctx = new AC();
      A.master = ctx.createGain(); A.master.gain.value = A.vol.master; A.master.connect(ctx.destination);
      A.gMusic = ctx.createGain(); A.gMusic.gain.value = A.vol.music; A.gMusic.connect(A.master);
      A.gSfx = ctx.createGain(); A.gSfx.gain.value = A.vol.sfx; A.gSfx.connect(A.master);
      A.gAmb = ctx.createGain(); A.gAmb.gain.value = A.vol.amb; A.gAmb.connect(A.master);

      // 噪声源缓冲（r56：持久缓存，波形固定不再每次启动重新随机）
      var len = ctx.sampleRate * 2;
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      var C = XF.cache, NK = 'audio_noise_v1_' + ctx.sampleRate;
      var savedN = (C && C.isReady && C.isReady()) ? C.getData(NK) : null;
      if (savedN && savedN.length === len) {
        d.set(savedN);
      } else {
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        try { if (C && C.isReady && C.isReady() && C.putData) C.putData(NK, d); } catch (eN) { }
      }
      A.noiseBuf = buf;

      // 海浪
      var sea = ctx.createBufferSource(); sea.buffer = buf; sea.loop = true;
      var seaF = ctx.createBiquadFilter(); seaF.type = 'lowpass'; seaF.frequency.value = 420; seaF.Q.value = 0.4;
      var seaG = ctx.createGain(); seaG.gain.value = 0.0;
      sea.connect(seaF); seaF.connect(seaG); seaG.connect(A.gAmb); sea.start();
      var lfo = ctx.createOscillator(); lfo.frequency.value = 0.09; var lfoG = ctx.createGain(); lfoG.gain.value = 0.16;
      lfo.connect(lfoG); lfoG.connect(seaG.gain); lfo.start();
      seaG.gain.value = 0.18;
      A._sea = seaG;

      // 风
      var wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
      var wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 520; wf.Q.value = 0.6;
      var wg = ctx.createGain(); wg.gain.value = 0; // 静风时完全静音，不留 0.05 的机箱风扇底噪
      wind.connect(wf); wf.connect(wg); wg.connect(A.gAmb); wind.start();
      A._wind = wg;

      // 雨（R63：白噪声直通高通=刺耳"吸尘器"底噪。改带通(1.5k~3.4k)削掉毛刺高频，音量减半，
      // 并在 updateAmbient 里叠随机"雨点脉动"包络，听感是淅淅沥沥而不是恒定嘶嘶声）
      var rain = ctx.createBufferSource(); rain.buffer = buf; rain.loop = true;
      var rf = ctx.createBiquadFilter(); rf.type = 'highpass'; rf.frequency.value = 1500;
      var rf2 = ctx.createBiquadFilter(); rf2.type = 'lowpass'; rf2.frequency.value = 3400; rf2.Q.value = 0.5;
      var rg = ctx.createGain(); rg.gain.value = 0;
      rain.connect(rf); rf.connect(rf2); rf2.connect(rg); rg.connect(A.gAmb); rain.start();
      A._rainGain = rg;

      A.ready = true;
    } catch (e) { console.warn('audio init failed', e); }
  };

  A.resume = function () { if (A.ctx && A.ctx.state === 'suspended') A.ctx.resume(); };
  A.setVolumes = function (v) {
    A.vol.master = v.master; A.vol.music = v.music; A.vol.sfx = v.sfx; A.vol.amb = v.amb;
    if (!A.ready) return;
    A.master.gain.value = v.master; A.gMusic.gain.value = v.music * (A._duck ? 0 : 1); A.gSfx.gain.value = v.sfx; A.gAmb.gain.value = v.amb;
  };
  // 手机外放 / 车内媒体播放时压低（静音）游戏 BGM，停止后自动恢复
  A._duck = false;
  A.setMusicDuck = function (on) {
    A._duck = !!on;
    if (A.ready && A.gMusic) {
      var target = A.vol.music * (A._duck ? 0 : 1);
      try { A.gMusic.gain.cancelScheduledValues(A.ctx.currentTime); A.gMusic.gain.setTargetAtTime(target, A.ctx.currentTime, 0.12); } catch (e) { A.gMusic.gain.value = target; }
    }
  };

  // ---------- 基础发声 ----------
  function tone(freq, dur, type, gain, when, slideTo, dest) {
    if (!A.ready) return;
    var ctx = A.ctx, t0 = ctx.currentTime + Math.max(0, when || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.2), t0 + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || A.gSfx);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, gain, freq, type, when, dest) {
    if (!A.ready) return;
    var ctx = A.ctx, t0 = ctx.currentTime + Math.max(0, when || 0);
    var s = ctx.createBufferSource(); s.buffer = A.noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq || 800;
    var g = ctx.createGain();
    g.gain.setValueAtTime(gain || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest || A.gSfx);
    s.start(t0); s.stop(t0 + dur + 0.05);
  }

  A.sfx = function (name, opt) {
    if (!A.ready) return;
    opt = opt || {};
    switch (name) {
      case 'ui': tone(880, 0.06, 'sine', 0.12); break;
      case 'uiBack': tone(520, 0.07, 'sine', 0.1); break;
      case 'confirm': tone(660, 0.08, 'sine', 0.14); tone(990, 0.12, 'sine', 0.13, 0.06); break;
      case 'cancel': tone(420, 0.09, 'sine', 0.12); break;
      case 'step': noise(0.07, 0.06 + Math.random() * 0.03, 380 + Math.random() * 180, 'lowpass'); break;
      case 'jump': tone(300, 0.16, 'sine', 0.14, 0, 620); break;
      case 'land': noise(0.1, 0.14, 240, 'lowpass'); break;
      case 'coin': tone(1318, 0.08, 'square', 0.06); tone(1760, 0.18, 'square', 0.06, 0.07); break;
      case 'buy': tone(880, 0.07, 'triangle', 0.12); tone(1320, 0.16, 'triangle', 0.12, 0.06); break;
      case 'door': noise(0.14, 0.16, 300, 'lowpass'); tone(180, 0.16, 'sine', 0.08, 0.05, 120); break;
      case 'meow': tone(760, 0.18, 'sawtooth', 0.06, 0, 1040); tone(1040, 0.24, 'sawtooth', 0.05, 0.16, 560); break;
      case 'purr': for (var i = 0; i < 4; i++) noise(0.18, 0.05, 160, 'lowpass', i * 0.22); break;
      case 'eat': noise(0.1, 0.1, 600, 'bandpass'); noise(0.1, 0.09, 560, 'bandpass', 0.16); break;
      case 'paper': noise(0.14, 0.08, 2600, 'highpass'); break;
      case 'camera': noise(0.04, 0.16, 3200, 'highpass'); tone(1600, 0.05, 'square', 0.05, 0.03); break;
      case 'chime': tone(784, 0.5, 'sine', 0.1); tone(1046, 0.7, 'sine', 0.09, 0.12); tone(1318, 0.9, 'sine', 0.07, 0.24); break;
      case 'whoosh': noise(0.9, 0.16, 700, 'bandpass'); break;
      case 'wind': noise(1.2, 0.12, 500, 'bandpass'); break;
      case 'thunder': noise(1.6, 0.5, 140, 'lowpass'); noise(0.5, 0.25, 800, 'lowpass', 0.05); break;
      case 'firework': noise(0.5, 0.28, 900, 'bandpass'); tone(140, 0.5, 'sine', 0.12, 0, 50); noise(0.7, 0.18, 2400, 'highpass', 0.15); break;
      case 'crash': noise(0.5, 0.36, 260, 'lowpass'); tone(120, 0.4, 'triangle', 0.2, 0, 60); break;
      case 'train': tone(86, 0.6, 'sawtooth', 0.04, 0, 92); noise(0.8, 0.05, 500, 'bandpass'); break;
      case 'ok': tone(523, 0.1, 'sine', 0.12); tone(659, 0.1, 'sine', 0.12, 0.08); tone(784, 0.2, 'sine', 0.12, 0.16); break;
      case 'fail': tone(330, 0.14, 'triangle', 0.12, 0, 240); tone(220, 0.25, 'triangle', 0.1, 0.12, 160); break;
      case 'type': tone(1500 + Math.random() * 300, 0.02, 'square', 0.025); break;
      case 'horn': tone(392, 0.28, 'square', 0.09); tone(329.6, 0.28, 'square', 0.07, 0.02); break;
      case 'splash': noise(0.34, 0.22, 900, 'lowpass'); noise(0.18, 0.1, 2400, 'highpass', 0.02); break;
      case 'trainPass': noise(1.7, 0.24, 760, 'bandpass', 0, A.gAmb); noise(1.5, 0.14, 2200, 'bandpass', 0.1); tone(96, 1.5, 'sawtooth', 0.05, 0, 58, A.gAmb); tone(180, 0.7, 'sine', 0.045, 0.55, 90); break;
      case 'busPass': noise(1.0, 0.14, 360, 'lowpass', 0, A.gAmb); tone(72, 0.9, 'sawtooth', 0.045, 0, 54, A.gAmb); break;
      case 'bird': tone(2500 + Math.random() * 700, 0.08, 'sine', 0.032, 0, 3300); tone(2800 + Math.random() * 500, 0.07, 'sine', 0.026, 0.11, 2400); break;
      case 'gull': tone(1450, 0.16, 'sawtooth', 0.028, 0, 1850); tone(1700, 0.2, 'sawtooth', 0.022, 0.16, 1250); break;
      case 'meow2': tone(620, 0.16, 'sawtooth', 0.055, 0, 880); tone(900, 0.22, 'sawtooth', 0.045, 0.14, 520); tone(500, 0.2, 'triangle', 0.03, 0.3, 420); break;
      case 'acOn': tone(180, 0.3, 'sine', 0.05, 0, 320); noise(0.5, 0.03, 900, 'bandpass'); break;
      case 'acOff': tone(300, 0.3, 'sine', 0.045, 0, 140); break;
      case 'register': tone(1175, 0.07, 'square', 0.05); tone(1568, 0.12, 'square', 0.045, 0.07); noise(0.18, 0.05, 2600, 'highpass', 0.12); break;
      case 'page': noise(0.16, 0.07, 2400, 'highpass'); noise(0.1, 0.05, 3200, 'highpass', 0.12); break;
      case 'notify': tone(988, 0.09, 'sine', 0.08); tone(1319, 0.14, 'sine', 0.07, 0.08); break;
      case 'dial': tone(880 + Math.random() * 160, 0.04, 'sine', 0.06); break;
      case 'pluck': noise(0.06, 0.05, 1800, 'bandpass'); break;
    }
  };

  // ---------- 环境声更新（每帧由引擎调用） ----------
  var prevMinute = -1, cricketTimer = 0, birdTimer = 0;
  A.updateAmbient = function (dt) {
    if (!A.ready) return;
    var c = XF.clock;
    // 雨声
    // 雨声（R63：基础音量 0.22→0.09，叠三层慢速起伏 + 随机脉动，模拟雨点疏密，
    // 消灭恒定白噪的"吸尘器感"；基线 0.65 是为了让雨有存在感但不糊对话）
    if (A._rainGain) {
      var t3 = A.ctx.currentTime;
      var pulse = A._rainPulse || (A._rainPulse = { t: 0, v: 0.75 });
      pulse.t -= dt;
      if (pulse.t <= 0) { pulse.t = 0.25 + Math.random() * 0.6; pulse.v = 0.55 + Math.random() * 0.5; }
      pulse.v += (0.75 - pulse.v) * Math.min(1, dt * 1.8);
      var wave = 0.82 + 0.12 * Math.sin(t3 * 0.5) + 0.06 * Math.sin(t3 * 2.1 + 1.3);
      A._rainGain.gain.value = 0.09 * (c.rain || 0) * wave * pulse.v;
    }
    // 风声随天气
    // 原来有个 0.03 常驻底噪，无风时也在响，听久了像机箱风扇——去掉基线，只在真有风时出声
    if (A._wind) A._wind.gain.value = 0.11 * Math.max(0, (c.wind || 0) - 0.18);
    // 随机虫鸣/鸟鸣
    cricketTimer -= dt; birdTimer -= dt;
    var night = c.isNight();
    if (cricketTimer <= 0) {
      cricketTimer = night ? 1.5 + Math.random() * 2.5 : 4 + Math.random() * 6;
      if (!night && (c.weather === 'sunny' || c.weather === 'cloudy')) {
        // R75：白天更丰富的鸟叫（2~4 声雀鸣，随机音高/间隔），偶有海鸥
        if (Math.random() < 0.18) { A.sfx('gull'); }
        else {
          var bn = 2 + Math.floor(Math.random() * 3), bf = 2100 + Math.random() * 1100;
          for (var bi = 0; bi < bn; bi++) tone(bf * (0.9 + Math.random() * 0.3), 0.07 + Math.random() * 0.05, 'sine', 0.022 + Math.random() * 0.012, bi * (0.1 + Math.random() * 0.05), bf * (1.15 + Math.random() * 0.25));
        }
      } else if (night) {
        for (var i = 0; i < 3; i++) tone(4200, 0.03, 'square', 0.012, i * 0.08);
      }
    }
  };

  // ---------- 程序化音乐 ----------
  // 和弦进行：F - Dm - Bb - C（带一点明亮的海岛感）
  var CHORDS = [
    [174.61, 220.0, 261.63, 329.63],  // F
    [146.83, 174.61, 220.0, 293.66],  // Dm
    [116.54, 146.83, 174.61, 233.08], // Bb
    [130.81, 164.81, 196.0, 261.63]   // C
  ];
  var SCALE = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

  // R31：全游戏配乐引擎（src/core/music.js）接管音乐；未加载时保留旧的单一循环兜底
  A.setMood = function (mood) { A.mood = mood; if (XF.music && XF.music.onMood) { try { XF.music.onMood(mood); } catch (e) { } } };

  A.updateMusic = function (dt) {
    if (XF.music && XF.music.update) { XF.music.update(dt); return; }
    if (!A.ready || !A.ctx) return;
    var ctx = A.ctx, now = ctx.currentTime;
    if (A.mood === 'none') return;
    if (A._nextBar === 0) A._nextBar = now + 0.3;
    var barLen = A.mood === 'title' ? 3.2 : 4.2;
    while (A._nextBar < now + 1.0) {
      var t0 = A._nextBar;
      var ch = CHORDS[A._chordIdx % 4];
      var bar = Math.floor(t0 / barLen);
      // 铺底和弦（柔和 pad）
      for (var i = 0; i < ch.length; i++) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = ch[i] * (A.mood === 'night' ? 0.5 : 1);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(A.mood === 'title' ? 0.05 : 0.035, t0 + 0.8);
        g.gain.linearRampToValueAtTime(0.0001, t0 + barLen);
        o.connect(g); g.connect(A.gMusic); o.start(t0); o.stop(t0 + barLen + 0.1);
      }
      // 琶音旋律
      var steps = A.mood === 'title' ? 8 : 6;
      for (var s = 0; s < steps; s++) {
        if (Math.random() < (A.mood === 'title' ? 0.85 : 0.58)) {
          var note = SCALE[Math.floor(Math.random() * SCALE.length)];
          if (s % 2 === 0) note = note * 1.0;
          var tt = t0 + s * (barLen / steps);
          var o2 = ctx.createOscillator(), g2 = ctx.createGain();
          o2.type = 'triangle'; o2.frequency.value = note;
          g2.gain.setValueAtTime(0.0001, tt);
          g2.gain.exponentialRampToValueAtTime(0.055, tt + 0.02);
          g2.gain.exponentialRampToValueAtTime(0.0001, tt + 0.9);
          var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
          o2.connect(lp); lp.connect(g2); g2.connect(A.gMusic);
          o2.start(tt); o2.stop(tt + 1.0);
        }
      }
      A._chordIdx += (bar % 4 === 0 ? 1 : 0);
      A._nextBar += barLen;
    }
  };
})();