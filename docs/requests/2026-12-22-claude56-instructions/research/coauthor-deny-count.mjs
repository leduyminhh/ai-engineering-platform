// Đếm theo tháng: số lần Bash `git commit` và số kết quả lỗi tool_result chứa một chuỗi lý do chặn của hook.
// Chạy: node coauthor-deny-count.mjs ["<chuỗi lý do>"]   (mặc định: lý do của DENY_COAUTHOR ở guard-bash.mjs:378)
// Chỉ đọc ~/.claude/projects, chỉ in số đếm, không in nội dung transcript. Kiểm bộ đếm bằng một lý do chặn khác của cùng hook.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';

const ROOT = path.join(os.homedir(), '.claude', 'projects');
const REASON = process.argv[2] ?? 'Commit message có dòng Co-Authored-By';
const COMMIT = /\bgit\s+(?:-C\s+\S+\s+)?commit\b/;

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.jsonl')) files.push(p);
  }
})(ROOT);

const byMonth = {};
const bump = (month, key) => { (byMonth[month] ??= { commits: 0, denied: 0, deniedSessions: new Set() })[key]++; };
let scannedLines = 0;

for (const f of files) {
  const rl = readline.createInterface({ input: fs.createReadStream(f, 'utf8'), crlfDelay: Infinity });
  for await (const line of rl) {
    scannedLines++;
    if (!(line.includes('git ') && line.includes('commit')) && !line.includes(REASON)) continue;
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    const month = String(e.timestamp ?? '').slice(0, 7) || 'unknown';
    const content = e.message?.content;
    if (!Array.isArray(content)) continue;
    for (const b of content) {
      if (e.type === 'assistant' && b?.type === 'tool_use' && b.name === 'Bash' && COMMIT.test(String(b.input?.command ?? ''))) bump(month, 'commits');
      if (e.type === 'user' && b?.type === 'tool_result' && b.is_error === true) {
        const text = typeof b.content === 'string' ? b.content : JSON.stringify(b.content ?? '');
        if (text.includes(REASON)) { bump(month, 'denied'); byMonth[month].deniedSessions.add(path.basename(f)); }
      }
    }
  }
}

const out = Object.entries(byMonth).sort(([a], [b]) => a.localeCompare(b)).map(([month, v]) => ({
  month, commitCalls: v.commits, denied: v.denied, sessionsWithDeny: v.deniedSessions.size,
  deniedPer100Commits: v.commits ? Math.round((v.denied / v.commits) * 1000) / 10 : null,
}));
console.log(JSON.stringify({ scannedFiles: files.length, scannedLines, out }, null, 1));
