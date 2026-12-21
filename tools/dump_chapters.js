/* 打印指定章节的紧凑梗概，便于为薄弱章节撰写补齐内容
 * 用法：node tools/dump_chapters.js 24 40
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const sandbox = { window: {}, console };
vm.createContext(sandbox);
['src/data/npc.js', 'src/data/story_upgrades.js', 'src/data/story.js'].forEach((f) => {
  const p = path.join(ROOT, f);
  if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), sandbox, { filename: f });
});
const Story = sandbox.window.XF.data.story;
const a = parseInt(process.argv[2] || '24', 10), b = parseInt(process.argv[3] || '50', 10);
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' '); return s.length > n ? s.slice(0, n) + '…' : s; };
Story.chapters.forEach((ch, idx) => {
  const n = idx + 1; if (n < a || n > b) return;
  console.log('=== ' + n + '《' + ch.title + '》 ' + ch.sub + ' | start=' + (ch.start ? ch.start.name : '-') + ' | 步数=' + ch.objectives.length);
  ch.objectives.forEach((o, oi) => {
    if (o.type === 'dialog') {
      const lines = Story.dialogues[o.key] || [];
      console.log('  [' + oi + '] dialog(' + o.text + ') lines=' + lines.length + ' opts=' + lines.reduce((s, l) => s + (l.opts ? l.opts.length : 0), 0));
      lines.forEach((l) => console.log('       - ' + l.name + ': ' + cut(l.text, 46)));
    } else {
      console.log('  [' + oi + '] ' + o.type + (o.locName ? '(' + o.locName + ')' : '') + (o.label ? ' [' + o.label + ']' : '') + ' «' + cut(o.text, 30) + '»' + (o.dlg ? ' lines=' + (Story.dialogues[o.dlg] || []).length : '') + (o.spots ? ' spots=' + o.spots.length : ''));
      if (o.dlg && Story.dialogues[o.dlg]) (Story.dialogues[o.dlg]).forEach((l) => console.log('       - ' + l.name + ': ' + cut(l.text, 46)));
    }
  });
});