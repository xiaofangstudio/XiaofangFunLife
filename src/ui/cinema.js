  // R98：千达影城「真的能看电影」——满屏观影层（15 秒短片：片名/画面/字幕/进度），
  // 期间锁输入，结束或按 Esc 退出并给散场提示。放在 ui/map.js 之后的全局脚本里挂 XF.ui.cinemaPlay。
  (function () {
    'use strict';
    var XF = (window.XF = window.XF || {});
    XF.ui = XF.ui || {};
    var CIN = { el: null, playing: false, t: 0, dur: 15, hall: 1 };
    var SHOTS = [
      { at: 0.0, txt: '千达影城 · 正在热映', sub: '《方岛奇遇记》' },
      { at: 3.0, txt: '方岛的海风拂过栖霞里', sub: '小方背着旧背包，牵着方琪走出中央车站……' },
      { at: 6.5, txt: '“哥哥你看那朵云！”', sub: '方琪指着水晶碗穹顶上的云。' },
      { at: 10.0, txt: '一座会呼吸的岛，一座会发光的眼', sub: '“……我们要在这里，重新开始。”' },
      { at: 13.0, txt: '— 剧终 —', sub: '感谢观看 · 千达影城 5F' }
    ];
    function build() {
      if (CIN.el) return CIN.el;
      var d = document.createElement('div');
      d.id = 'cinemaView';
      d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:none;background:#05070d;font-family:"Microsoft YaHei",sans-serif;overflow:hidden';
      d.innerHTML =
        '<div id="cinArt" style="position:absolute;inset:0;background:radial-gradient(120% 80% at 50% 35%, #1b3357 0%, #0a1220 60%, #04060a 100%);transition:background 1.2s"></div>' +
        '<div id="cinStars" style="position:absolute;inset:0;opacity:.5"></div>' +
        '<div id="cinMid" style="position:absolute;left:0;right:0;top:34%;text-align:center;color:#fff6e0;text-shadow:0 2px 18px rgba(0,0,0,.8)">' +
        '  <div id="cinTitle" style="font-size:34px;font-weight:800;letter-spacing:.12em">千达影城 · 正在热映</div>' +
        '  <div id="cinSub" style="margin-top:14px;font-size:16px;color:#cfe3ff;opacity:.92"></div>' +
        '</div>' +
        '<div id="cinBarWrap" style="position:absolute;left:8%;right:8%;bottom:8%;height:5px;background:rgba(255,255,255,.14);border-radius:4px;overflow:hidden">' +
        '  <div id="cinBar" style="height:100%;width:0%;background:linear-gradient(90deg,#7fd7ff,#ffe9a8)"></div>' +
        '</div>' +
        '<div style="position:absolute;left:0;right:0;bottom:3.5%;text-align:center;color:#a8c2d8;font-size:12.5px;letter-spacing:.08em">正在放映 · 按 Esc 或 空格 提前离场</div>';
      document.body.appendChild(d);
      CIN.el = d;
      return d;
    }
    XF.ui.cinemaPlay = function (hallNo) {
      var d = build();
      CIN.hall = hallNo || 1; CIN.playing = true; CIN.t = 0;
      d.style.display = 'block';
      var P = XF.player; if (P) { P.inputLocked = true; P.cameraLocked = true; P.vx = P.vz = 0; }
      try { if (XF.input && XF.input.flush) XF.input.flush(); } catch (e) { }
      if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('chime'); } catch (e2) { } }
    };
    function closeCinema() {
      if (!CIN.playing) return;
      CIN.playing = false;
      if (CIN.el) CIN.el.style.display = 'none';
      var P = XF.player; if (P) { P.inputLocked = false; P.cameraLocked = false; P.camSnap = true; }
      if (XF.ui.hud) XF.ui.hud.toast('放映结束 · 《方岛奇遇记》散场，欢迎下次再来千达影城', true);
    }
    window.addEventListener('keydown', function (e) {
      if (!CIN.playing) return;
      if (e.code === 'Escape' || e.code === 'Space') { e.preventDefault(); closeCinema(); }
    });
    XF.engine && XF.engine.register(function (dt) {
      if (!CIN.playing || !CIN.el) return;
      CIN.t += dt;
      var t = CIN.t;
      var cur = SHOTS[0];
      for (var i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].at) cur = SHOTS[i];
      var tt = CIN.el.querySelector('#cinTitle'), ss = CIN.el.querySelector('#cinSub'), bb = CIN.el.querySelector('#cinBar'), aa = CIN.el.querySelector('#cinArt');
      if (tt) tt.textContent = cur.txt;
      if (ss) ss.textContent = cur.sub;
      if (bb) bb.style.width = Math.min(100, (t / CIN.dur) * 100) + '%';
      if (aa) {
        // 画面随片缓慢切换色调（简陋但能看出「在放东西」）
        var h = 210 + Math.sin(t * 0.35) * 28;
        aa.style.background = 'radial-gradient(120% 80% at ' + (38 + Math.sin(t * 0.22) * 12) + '% 32%, hsl(' + h + ',48%,22%) 0%, #0a1220 58%, #04060a 100%)';
      }
      if (t >= CIN.dur) closeCinema();
    });
  })();
