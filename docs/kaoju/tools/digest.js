// 把 docs/kaoju/raw/*.md 压成可检索摘要：每章只保留 场景 / 区域标签 / 可实装丰富点 / 差异注意。
// 用法：node docs/kaoju/tools/digest.js  → 输出 docs/kaoju/raw/_digest.md
'use strict';
var fs = require('fs'), path = require('path');
var dir = path.join(__dirname, '..', 'raw');
var files = fs.readdirSync(dir).filter(function (f) { return /\.md$/.test(f) && f !== '_digest.md'; }).sort();
var out = ['# 考据摘要（自动生成：仅 场景/标签/可实装丰富点/差异）\n'];
files.forEach(function (f) {
  var txt = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r/g, '');
  var lines = txt.split('\n');
  out.push('\n#==== ' + f + ' ====');
  var keep = false;
  lines.forEach(function (ln) {
    if (/^# /.test(ln)) { out.push('\n' + ln); keep = false; return; }
    if (/^## /.test(ln)) { out.push('\n' + ln); keep = false; return; }
    if (/^\s*- (场景|区域标签)：/.test(ln)) { var s1 = ln.trim(); out.push(s1.length > 260 ? s1.slice(0, 260) + '…' : s1); keep = false; return; }
    if (/^\s*- (可实装丰富点|差异\/注意)：/.test(ln)) { keep = true; out.push(ln); return; }
    if (keep && /^\s+- /.test(ln)) { out.push(ln); return; }
    if (/^\s*- /.test(ln)) { keep = false; return; }
    // 非列表行结束 keep
    if (ln.trim() === '') return;
    keep = false;
  });
});
fs.writeFileSync(path.join(dir, '_digest.md'), out.join('\n'), 'utf8');
console.log('digest bytes=', out.join('\n').length, 'files=', files.length);