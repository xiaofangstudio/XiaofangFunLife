/* 小方趣生活 · 买回家的东西摆在小方家（二楼书架 / 一楼客厅茶几），实体化并持久化到存档 */
(function () {
  'use strict';
  var XF = (window.XF = window.XF || {});
  XF.ui = XF.ui || {};
  var HP = { ready: false, group: null, scene: null, _itCount: 0, items: [] };
  XF.ui.homePlace = HP;

  var HX = -560, HZ = 1000;
  function wy(y) {
    if (y <= 2.05) return y;
    if (y <= 3.3) return 2.05 + (y - 2.05) * 1.96;
    if (y <= 5.35) return 4.5 + (y - 3.3);
    if (y <= 7.05) return 6.55 + (y - 5.35) * (3.05 / 1.7);
    return y + 2.55;
  }
  var PAL = [0xb5523c, 0x3d6f8e, 0xc99a3a, 0x4f7a54, 0x7a5a8c, 0xb86a48, 0x2f7f88, 0xc46a7a, 0x8a6a3c, 0x51617a];
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

  function labelTex(title, bgHex) {
    var cv = document.createElement('canvas'); cv.width = 96; cv.height = 256;
    var x = cv.getContext('2d');
    x.fillStyle = '#' + ('000000' + bgHex.toString(16)).slice(-6); x.fillRect(0, 0, 96, 256);
    x.strokeStyle = 'rgba(255,240,205,.65)'; x.lineWidth = 4; x.strokeRect(7, 7, 82, 242);
    x.fillStyle = '#fff6df'; x.textAlign = 'center'; x.textBaseline = 'middle';
    var t = title.replace(/^《|》$/g, '').replace(/原文$/, '原文');
    var n = Math.min(t.length, 10), fs = n <= 4 ? 34 : (n <= 6 ? 28 : 22);
    x.font = 'bold ' + fs + 'px "Noto Serif SC","Songti SC",serif';
    var startY = 128 - (n - 1) * (fs + 6) / 2;
    for (var i = 0; i < n; i++) x.fillText(t.charAt(i), 48, startY + i * (fs + 6));
    var tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; return tex;
  }
  function stdColor(hex) {
    var m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.82, metalness: 0 });
    m.color.convertSRGBToLinear(); return m;
  }
  function makeBookMat(d, col) {
    var cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
    var x = cv.getContext('2d');
    x.fillStyle = '#' + ('000000' + col.toString(16)).slice(-6); x.fillRect(0, 0, 64, 256);
    x.fillStyle = 'rgba(255,244,215,.9)'; x.fillRect(0, 0, 10, 256);
    x.fillStyle = 'rgba(255,244,215,.55)'; x.fillRect(48, 24, 12, 208);
    var tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; return tex;
  }

  HP.canPlace = function () {
    var P = XF.player; if (!P) return false;
    var cur = XF.world && XF.world.interiors && XF.world.interiors.current;
    if (cur) return false;
    return P.x > HX - 14.6 && P.x < HX + 14.6 && P.z > HZ - 10.2 && P.z < HZ + 14.5 && P.y < 12;
  };

  function shelfPos(i) {
    var row = Math.floor(i / 4), col = i % 4;
    return { x: HX - 10.42, y: wy(3.82 + row * 0.38), z: HZ + 6.9 + col * 0.58 };
  }
  function tablePos(i) {
    var col = i % 5, row = Math.floor(i / 5) % 2;
    return { x: HX + 10.72 + (col - 2) * 0.27, y: 0.445, z: HZ - 0.78 + (row ? 0.22 : -0.22) };
  }
  function ghostPos(i) { var s = shelfPos(i); return { x: s.x, z: s.z, y: s.y }; }

  function makeMesh(d, place, idx, pos) {
    var col = PAL[hashStr(d.id) % PAL.length];
    var g = new THREE.Group();
    var kind = d.kind || '杂物';
    if (kind === '书') {
      var spineTex = makeBookMat(d, col);
      var face = new THREE.MeshStandardMaterial({ map: labelTex(d.name, col), roughness: 0.8, metalness: 0 });
      var side = stdColor(col);
      var sideM = new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.8, metalness: 0 });
      var pageM = stdColor(0xf2ead6);
      var mats = [face, side, side, side, sideM, sideM];
      var book = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.30, 0.215), mats);
      book.position.set(0, 0.155, 0);
      if (place === 'table') { book.rotation.set(-Math.PI / 2, 0, 0.32); book.position.set(0, 0.03, 0); book.rotation.z = 0.28; }
      g.add(book);
    } else if (kind === '饮料' || kind === '日用品') {
      var isBottle = kind === '饮料';
      var m1 = stdColor(col), m2 = stdColor(isBottle ? 0xe9eef0 : col);
      var bodyH = isBottle ? 0.20 : 0.15;
      var body = new THREE.Mesh(new THREE.CylinderGeometry(isBottle ? 0.042 : 0.055, isBottle ? 0.045 : 0.06, bodyH, 14), m2);
      body.position.y = bodyH / 2; g.add(body);
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.035, 12), m1);
      cap.position.y = bodyH + 0.018; g.add(cap);
      var band = new THREE.Mesh(new THREE.CylinderGeometry((isBottle ? 0.042 : 0.055) + 0.003, (isBottle ? 0.045 : 0.06) + 0.003, bodyH * 0.42, 14), stdColor(col));
      band.position.y = bodyH * 0.52; g.add(band);
    } else if (kind === '食材') {
      var boxM = stdColor(col);
      var tray = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.05, 0.13), stdColor(0xf3efe4)); tray.position.y = 0.025; g.add(tray);
      var food = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.10), boxM); food.position.y = 0.065; g.add(food);
      var wrap = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.012, 0.132), stdColor(0xdfeef5)); wrap.position.y = 0.092; g.add(wrap);
    } else if (kind === '零食' || kind === '食品') {
      var bagM = stdColor(col);
      var bag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.07), bagM); bag.position.y = 0.095; g.add(bag);
      var top = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.03, 0.075), stdColor(0xf7f2e6)); top.position.y = 0.20; g.add(top);
    } else if (kind === '电子') {
      var e1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.065, 0.11), stdColor(0x2e3a44)); e1.position.y = 0.033; g.add(e1);
      var e2 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.012, 0.07), stdColor(0x7bd7ea)); e2.position.y = 0.072; g.add(e2);
    } else {
      var bm = stdColor(col);
      var s = 0.13;
      var bx = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.9, s * 0.85), bm); bx.position.y = s * 0.45; g.add(bx);
      var st = new THREE.Mesh(new THREE.BoxGeometry(s * 0.7, 0.015, s * 0.2), stdColor(0xfff2d6)); st.position.set(0, s * 0.9 + 0.008, 0); g.add(st);
    }
    g.position.set(pos.x, pos.y, pos.z);
    if (place === 'shelf') g.rotation.y = 0;
    else g.rotation.y = (idx * 0.9) % 1.2 - 0.6;
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
    return g;
  }

  HP.sync = function () {
    if (!HP.ready || !HP.group) return;
    var G = XF.game;
    var arr = G && G.state && G.state.homeItems ? G.state.homeItems : [];
    // 清除旧物体和旧交互点
    while (HP.group.children.length) { var c = HP.group.children.pop(); HP.group.remove(c); }
    for (var k = 0; k < HP._itCount; k++) { if (G && G.removeInteractable) G.removeInteractable('home_dec_' + k); }
    HP._itCount = 0;
    var si = 0, ti = 0;
    for (var i = 0; i < arr.length; i++) {
      var rec = arr[i]; if (!rec || !rec.id) continue;
      var d = XF.data.items[rec.id]; if (!d) continue;
      var place = rec.place === 'shelf' ? 'shelf' : 'table';
      var idx, pos;
      if (place === 'shelf') { if (si >= 20) { place = 'table'; } else { idx = si++; pos = shelfPos(idx); } }
      if (place === 'table') { if (ti >= 10) continue; idx = ti++; pos = tablePos(idx); }
      var mesh = makeMesh(d, place, idx, pos);
      HP.group.add(mesh);
      var k2 = HP._itCount++;
      (function (recId, dd, pp, pos0) {
        if (G && G.registerInteractable) {
          G.registerInteractable({
            id: 'home_dec_' + k2, x: pos0.x, z: pos0.z, y: pos0.y + 0.3, r: 1.55,
            label: (dd.kind === '书' ? '翻阅摆在家里的 ' : '看看摆在' + (pp === 'shelf' ? '书架上' : '茶几上') + '的 ') + dd.name,
            action: function () {
              if (dd.kind === '书' && dd.book && XF.ui.reader) { XF.ui.reader.open(dd.book, 0); return; }
              if (XF.ui.hud) XF.ui.hud.toast((pp === 'shelf' ? '书架上摆着 ' : '茶几上摆着 ') + '<b>' + dd.name + '</b> · ' + (dd.desc || ''));
              if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('pluck'); } catch (e) { } }
            }
          });
        }
      })(rec.id, d, place, pos);
    }
    HP.items = arr.slice();
  };

  HP.place = function (itemId) {
    var G = XF.game, d = XF.data.items[itemId];
    if (!d) return { ok: false };
    if (!HP.canPlace()) {
      if (XF.ui.hud) XF.ui.hud.toast('回到小方家屋里再摆放吧');
      return { ok: false, reason: 'not_home' };
    }
    var arr = (G.state.homeItems = G.state.homeItems || []);
    var shelfN = 0, tableN = 0;
    arr.forEach(function (r) { if (r.place === 'shelf') shelfN++; else tableN++; });
    var place = (d.kind === '书' && shelfN < 20) ? 'shelf' : (tableN < 10 ? 'table' : null);
    if (!place) { if (XF.ui.hud) XF.ui.hud.toast('家里已经摆满了，先收拾一下吧'); return { ok: false, reason: 'full' }; }
    arr.push({ id: itemId, place: place });
    HP.sync();
    if (XF.audio && XF.audio.ready) { try { XF.audio.sfx('pluck'); } catch (e) { } }
    if (XF.ui.hud) XF.ui.hud.toast('把 <b>' + d.name + '</b> 摆在了' + (place === 'shelf' ? '二楼书架上' : '一楼客厅茶几上'));
    return { ok: true, place: place };
  };

  function ensure() {
    if (HP.ready) return;
    var E = XF.engine; if (!E || !E.scene) return;
    var root = new THREE.Group(); root.name = 'home_place'; E.scene.add(root);
    HP.scene = E.scene; HP.group = root; HP.ready = true;
    HP.sync();
  }
  HP.ensure = ensure;

  if (XF.engine && XF.engine.register) {
    XF.engine.register(function () { if (!HP.ready) ensure(); });
  }
})();
