/* 校验 story_upgrades.js 注入结果：每章的选项 / 差事 / 自由探索是否真正落地
 * 用法：node tools/up_check.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const sandbox = { window: {}, console };
vm.createContext(sandbox);
['src/data/npc.js', 'src/data/story_upgrades.js', 'src/data/story.js'].forEach((f) => {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox, { filename: f });
});
const XF = sandbox.window.XF;
const Story = XF.data.story;
const UP = XF.data.storyUp || {};
const PL = Story.places;
let bad = 0;
const errs = [];
function E(n, msg) { errs.push('ch' + n + ': ' + msg); bad++; }

// 1) 收集 UP 引用的所有锚点键（errand.place/back、roam.loc、roam.spots[].loc）
const keys = {};
function addKey(k, n) { if (typeof k === 'string') (keys[k] = keys[k] || []).push('ch' + n); }
Object.keys(UP).forEach((n) => {
  const u = UP[n]; if (!u) return;
  if (u.errand) { addKey(u.errand.place, n); addKey(u.errand.back, n); }
  if (u.roam) { addKey(u.roam.loc, n); (u.roam.spots || []).forEach((sp) => addKey(sp && sp.loc, n)); }
});
const missingKeys = Object.keys(keys).filter((k) => !PL[k]);
if (missingKeys.length) { bad++; errs.push('PL 中不存在的锚点键: ' + missingKeys.join(', ')); }

// 2) 逐章校验
const rows = [];
Story.chapters.forEach((ch, idx) => {
  const n = idx + 1;
  const objs = ch.objectives;
  // 统计选项
  let optLines = 0, optsCount = 0;
  objs.forEach((o) => {
    const ds = [];
    if (o.key && Story.dialogues[o.key]) ds.push(Story.dialogues[o.key]);
    if (o.dlg && Story.dialogues[o.dlg]) ds.push(Story.dialogues[o.dlg]);
    if (o.spots) o.spots.forEach((sp) => { if (sp.dlg && Story.dialogues[sp.dlg]) ds.push(Story.dialogues[sp.dlg]); });
    ds.forEach((arr) => arr.forEach((l) => { if (l.opts && l.opts.length) { optLines++; optsCount += l.opts.length; } }));
  });
  const roam = objs.filter((o) => o.type === 'roam');
  const up = UP[n];
  let info = '';
  if (up) {
    // 原步骤数推算：总目标 = intro(1) + 原步骤 + errand(2或3) + roam(1) + end(1)
    const ex = (up.errand ? (up.errand.back ? 3 : 2) : 0) + (up.roam ? 1 : 0);
    const nSteps = objs.length - 2 - ex;
    if (nSteps < 1) E(n, '步骤数推算异常 ' + nSteps);
    const chk = (v, label) => { if (typeof v !== 'number' || v < 0 || v > nSteps - 1) E(n, label + ' 越界=' + v + ' (nSteps=' + nSteps + ')'); };
    if (up.choice && up.choice.step !== -1) chk(up.choice.step, 'choice.step');
    if (up.errand) chk(up.errand.after, 'errand.after');
    if (up.roam) chk(up.roam.after, 'roam.after');
    // errand 是否落地：存在 text 等于 errand.text 的 use 目标，且前面有 goText 的 goto
    if (up.errand) {
      const ui = objs.findIndex((o) => o.type === 'use' && o.text === up.errand.text);
      if (ui < 0) E(n, 'errand 的 use 目标未生成（' + up.errand.text + '）');
      else if (!objs[ui - 1] || objs[ui - 1].type !== 'goto' || objs[ui - 1].text !== up.errand.goText) E(n, 'errand 的 goto 目标未紧邻在 use 之前');
      if (up.errand.back) {
        if (ui + 1 >= objs.length || objs[ui + 1].type !== 'goto' || objs[ui + 1].text !== up.errand.backText) E(n, 'errand 的 back goto 未生成');
      }
    }
    if (!up.roam && n !== 94) E(n, '缺少 roam');
    if (!up.errand && n !== 94) E(n, '缺少 errand');
    if (n !== 94 && optLines === 0) E(n, '选项未落地（choice.step 指向了非对话步骤？）');
    if (up.choice) {
      // 用提示语是否出现在本章对话里来校验选项是否真的挂上去了
      let hit = false, branches = 0, merged = false;
      const promptText = typeof up.choice.prompt === 'string' ? up.choice.prompt : (up.choice.prompt && up.choice.prompt.text);
      objs.forEach((o) => {
        const ds = [];
        if (o.key && Story.dialogues[o.key]) ds.push(Story.dialogues[o.key]);
        if (o.dlg && Story.dialogues[o.dlg]) ds.push(Story.dialogues[o.dlg]);
        ds.forEach((arr) => arr.forEach((l) => {
          if (l.text === promptText && l.opts && l.opts.length === up.choice.opts.length) { hit = true; branches += l.opts.length; }
          if (l.tag === 'chz') merged = true;
        }));
      });
      if (!hit) E(n, 'choice 未挂到任何对话步骤上（step=' + up.choice.step + '）');
      if (hit && !merged) E(n, 'choice 合流节点 chz 缺失');
    }
    info = 'step=' + (up.choice ? up.choice.step : '-') + ' errand@' + (up.errand ? up.errand.after : '-') + ' roam@' + (up.roam ? up.roam.after : '-') + ' nSteps=' + nSteps;
  }
  if (roam.length !== 1 && n >= 24 && n !== 94) E(n, 'roam 目标数=' + roam.length);
  if (roam.length && roam[0].spots && roam[0].spots.length < 2) E(n, 'roam 可选点不足 2');
  rows.push({ n, optLines, optsCount, roam: roam.length, up: !!up, info, total: objs.length });
});
const need = rows.filter((r) => r.n >= 24 && r.n <= 100);
const noOpt = need.filter((r) => r.optLines === 0).map((r) => r.n);
const noRoam = need.filter((r) => r.roam === 0).map((r) => r.n);
console.log('== 100 章概览（optLines=带选项的对话行数, opts=选项总数） ==');
console.log('1-23 : ' + rows.filter((r) => r.n <= 23).map((r) => r.n + ':' + r.optsCount).join(' '));
console.log('24-100 未落地选项章节: ' + (noOpt.join(',') || '无'));
console.log('24-100 缺 roam 章节: ' + (noRoam.join(',') || '无'));
console.log('有 UP 的章节数: ' + Object.keys(UP).length + ' / 期望 ' + (24 <= 100 ? 76 : 0) + '（24-93,95-100 共76 + 94示范章不在此表）');
console.log('24-100 明细:');
need.forEach((r) => console.log('  ch' + r.n + ' total=' + r.total + ' opts=' + r.optsCount + ' roam=' + r.roam + ' ' + r.info));
if (bad) { console.log('\n!! 问题 ' + bad + ' 项:'); errs.forEach((s) => console.log('  - ' + s)); }
else console.log('\n全部校验通过 ✔');