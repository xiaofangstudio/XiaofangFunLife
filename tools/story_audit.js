/* 主线章节“游戏化”体检：读取 src/data/story.js 的编译结果，统计每章
 *   - 步骤类型分布（goto/visit/use/say/talk/work/collect/minigame）
 *   - 对话分支选项数量（opts）
 *   - 线索/互动文本行数
 *   - 地点数量
 * 用法：node tools/story_audit.js [--json out.json]
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const sandbox = { window: {}, console };
sandbox.window.XF = {};
vm.createContext(sandbox);
// 顺序与 index.html 保持一致：npc → story_upgrades → story
['src/data/npc.js', 'src/data/story_upgrades.js', 'src/data/story.js'].forEach((f) => {
  const p = path.join(ROOT, f);
  if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox, { filename: f });
});
const Story = sandbox.window.XF.data.story;

function countOpts(lines, dialogues, seen) {
  let n = 0;
  (lines || []).forEach((l) => {
    if (l && l.opts && l.opts.length) n += l.opts.length;
  });
  return n;
}

const rows = [];
Story.chapters.forEach((ch, idx) => {
  const types = {};
  let nonDialogSteps = 0;
  let opts = 0;
  let lineCount = 0;
  let locs = {};
  let saySteps = 0;
  let useOnSameLoc = 0;
  ch.objectives.forEach((o, oi) => {
    types[o.type] = (types[o.type] || 0) + 1;
    if (o.type === 'dialog') {
      const key = o.key;
      const lines = Story.dialogues[key] || [];
      lineCount += lines.length;
      opts += countOpts(lines);
      if (oi > 0 && oi < ch.objectives.length - 1) saySteps++;
    } else {
      nonDialogSteps++;
      if (o.locName) locs[o.locName] = (locs[o.locName] || 0) + 1;
      if (o.dlg) {
        const lines = Story.dialogues[o.dlg] || [];
        lineCount += lines.length;
        opts += countOpts(lines);
      }
    }
  });
  const locList = Object.keys(locs);
  let mainLoc = locList[0] || '';
  const sameLocOnly = locList.length <= 1;
  rows.push({
    idx: idx + 1, num: ch.num, title: ch.title, book: ch.book,
    start: ch.start ? ch.start.name : '',
    steps: nonDialogSteps, saySteps, lineCount, opts,
    types, locCount: locList.length, locs: locList
  });
});

const out = process.argv.indexOf('--json');
if (out > 0 && process.argv[out + 1]) {
  fs.writeFileSync(path.resolve(ROOT, process.argv[out + 1]), JSON.stringify(rows, null, 1));
}

function pad(s, n) { s = String(s); let w = 0; for (const c of s) w += /[\u4e00-\u9fff\uff00-\uffef]/.test(c) ? 2 : 1; return s + ' '.repeat(Math.max(0, n - w)); }
console.log(pad('#', 4), pad('章节', 22), pad('步骤', 4), pad('选项', 4), pad('行数', 5), pad('地点', 4), '类型分布');
rows.forEach((r) => {
  const t = Object.entries(r.types).map(([k, v]) => k + ':' + v).join(' ');
  console.log(pad(r.idx, 4), pad(r.title.slice(0, 10), 22), pad(r.steps, 4), pad(r.opts, 4), pad(r.lineCount, 5), pad(r.locCount, 4), t);
});