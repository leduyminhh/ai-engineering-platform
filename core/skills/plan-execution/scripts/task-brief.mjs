#!/usr/bin/env node
// Cắt một task khỏi plan.md ra file brief cho implementer.
// Cách dùng: <plan.md | requestDir> <n> [--out <dir>] — ghi task-<n>-brief.md (mặc định workspace .aip của plan, xem workspace.mjs) và in đường dẫn. Exit 1 khi không có task, exit 2 khi sai đối số.
// Chỉ dùng built-in của Node để chạy được ở project đích mà không cài thêm gì.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveWorkspace, hardenGit } from './workspace.mjs';

// Nguyên văn từ `### Task <n>` tới heading #/##/### kế tiếp; heading trong khối ``` hoặc ~~~ không tính.
export function extractTask(planText, n) {
  const lines = planText.replace(/^﻿/, '').split(/\r?\n/);
  let fenced = false;
  let start = -1;
  let end = lines.length;
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(```|~~~)/.test(lines[i])) { fenced = !fenced; continue; }
    if (fenced) continue;
    if (start < 0) {
      const m = lines[i].match(/^###\s+Task\s+(\d+)\b/);
      if (m && Number(m[1]) === n) start = i;
    } else if (/^#{1,3}\s/.test(lines[i])) { end = i; break; }
  }
  if (start < 0) return null;
  const body = lines.slice(start, end);
  while (body.length && body[body.length - 1].trim() === '') body.pop();
  return `${body.join('\n')}\n`;
}

// Dòng **Goal:** và mục "## Global Constraints" đi kèm brief để implementer không phải mở plan; khối code không tính là heading.
export function planContext(planText) {
  let fenced = false;
  let goal;
  let inBlock = false;
  const block = [];
  for (const l of planText.replace(/^﻿/, '').split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(l)) fenced = !fenced;
    else if (!fenced) {
      if (/^(#{1,2}\s|###\s+Task\s)/.test(l)) inBlock = !block.length && /^## Global Constraints\s*$/.test(l);
      if (!goal && l.startsWith('**Goal:**')) goal = l;
    }
    if (inBlock) block.push(l);
  }
  while (block.length && block[block.length - 1].trim() === '') block.pop();
  return [goal, block.join('\n')].filter(Boolean).map((part) => `${part}\n\n`).join('');
}

// Không import check-request.mjs vì khác skill; test 33-request-parts chạy chung bộ vector để hai bên không lệch.
const TDD_KINDS = ['BE', 'TOOLING', 'FE-INT'];
const MODE_TDD = 'TDD';
const MODE_NO_TEST = 'không viết test';

// Phía của kind; TOOLING, DOCS và kind lạ không thuộc phía nào. check-request.mjs giữ bản sao, đồng bộ bằng vector của test 73.
const SIDE = { BE: 'BE', DB: 'BE', CT: 'BE', 'FE-UI': 'FE', 'FE-INT': 'FE', E2E: 'FE' };

// Gate Kiểm thử của plan: mỗi khoá (chung, BE, FE) lấy dòng đầu tiên ngoài khối code và trước `### Task` đầu tiên; giá trị lạ hoặc thiếu lý do coi như vắng (check-request báo W30).
export function headerModes(planText) {
  const seen = {};
  let fenced = false;
  for (const l of planText.replace(/^﻿/, '').split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(l)) { fenced = !fenced; continue; }
    if (fenced) continue;
    if (/^###\s+Task\s+\d+\b/.test(l)) break;
    const m = l.match(/^\*\*Kiểm thử(?: (BE|FE))?:\*\*\s*(.*)$/);
    if (!m || Object.hasOwn(seen, m[1] ?? 'all')) continue;
    const v = m[2].trim();
    seen[m[1] ?? 'all'] = v === MODE_TDD ? MODE_TDD : /^không viết test\s*—\s*\S/.test(v) ? MODE_NO_TEST : undefined;
  }
  return { all: seen.all, BE: seen.BE, FE: seen.FE };
}

// Chế độ của một task: dòng phía của kind thắng dòng chung. Việc không thuộc phía nào theo dòng chung, vắng thì có test khi một phía chọn TDD.
export function testMode(planText, kind) {
  const h = headerModes(planText);
  if (SIDE[kind]) return h[SIDE[kind]] ?? h.all;
  if (h.all) return h.all;
  const declared = [h.BE, h.FE].filter(Boolean);
  return declared.includes(MODE_TDD) ? MODE_TDD : declared[0];
}

// Dòng **Kind:** / **TDD:** đầu tiên ngoài khối code (khớp cách check-request đọc plan).
export function taskField(taskText, name) {
  let fenced = false;
  for (const l of taskText.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(l)) { fenced = !fenced; continue; }
    const m = !fenced && l.match(new RegExp(`^\\*\\*${name}:\\*\\*\\s*(.*)$`));
    if (m) return m[1].trim();
  }
  return undefined;
}

// TDD hiệu lực của task. Header `không viết test` thắng mọi dòng task; còn lại dòng plan ghi thắng nếu hợp lệ với kind, ngược lại mặc định:
// header TDD → kind logic (TDD_KINDS) = có; header vắng → chỉ BE = có.
export function effectiveTdd(taskText, mode) {
  if (mode === MODE_NO_TEST) return { value: 'không', defaulted: true };
  const kind = taskField(taskText, 'Kind');
  const raw = taskField(taskText, 'TDD');
  const m = raw?.match(/^(có|không(?:\s*—\s*(\S.*))?)$/);
  if (m && (m[1] === 'có' ? TDD_KINDS.includes(kind) : m[2] !== undefined)) {
    return m[1] === 'có' ? { value: 'có', defaulted: false } : { value: 'không', reason: m[2].trim(), defaulted: false };
  }
  const logic = mode === MODE_TDD ? TDD_KINDS.includes(kind) : kind === 'BE';
  return { value: logic ? 'có' : 'không', defaulted: true };
}

// Brief luôn có đúng một dòng TDD hiệu lực: dòng hợp lệ giữ tại chỗ; thiếu hoặc sai thì bỏ dòng sai và chèn mặc định
// ngay sau heading, để implementer không đọc phải dòng mâu thuẫn (W21 vẫn báo lỗi ở plan.md).
function withTddLine(taskText, mode) {
  const eff = effectiveTdd(taskText, mode);
  if (!eff.defaulted) return taskText;
  let fenced = false;
  const [heading, ...rest] = taskText.split('\n').filter((l) => {
    if (/^\s*(```|~~~)/.test(l)) fenced = !fenced;
    return fenced || !l.startsWith('**TDD:**');
  });
  const gate = mode === MODE_NO_TEST ? [`**Kiểm thử:** ${MODE_NO_TEST}`] : [];
  return [heading, ...gate, `**TDD:** ${eff.value} ${mode ? '(theo gate Kiểm thử)' : '(mặc định theo kind)'}`, ...rest].join('\n');
}

// Tóm tắt rule 8 và git-workflow cho worker: brief là thứ duy nhất subagent đọc chắc chắn, nên rule phải nằm trong đó.
const WORKER_RULES = [
  '**Quy tắc chạy lệnh (rule 8 của AGENTS.md):**',
  '- Một lệnh Bash mỗi call, không `&&`; lệnh đọc độc lập có thể gọi chung một lượt, lệnh ghi gọi riêng; đổi thư mục bằng `git -C <dir> …` hoặc đường dẫn tuyệt đối, không `cd X && …`.',
  '- Commit qua công cụ Skill `core:git-workflow` (gọi Skill trước commit đầu tiên); header tiếng Anh, `commit -F`.',
  '- Không dòng `Co-Authored-By` trong commit hay PR.',
  '',
].join('\n');

export function main(argv, deps) {
  const args = [...argv];
  const oi = args.indexOf('--out');
  let outDir = null;
  if (oi >= 0) { outDir = args[oi + 1]; args.splice(oi, 2); }
  const [planFile, nRaw] = args;
  const n = Number(nRaw);
  if (!planFile || !Number.isInteger(n) || n < 1 || (oi >= 0 && !outDir)) {
    console.error('Cách dùng: task-brief.mjs <plan.md|requestDir> <n> [--out <dir>]');
    return 2;
  }
  let planPath = planFile;
  try { if (fs.statSync(planFile).isDirectory()) planPath = path.join(planFile, 'plan.md'); } catch { /* readFileSync bên dưới báo lỗi */ }
  const planText = fs.readFileSync(planPath, 'utf8');
  const task = extractTask(planText, n);
  if (task === null) {
    console.error(`Không có "### Task ${n}" trong ${planFile}`);
    return 1;
  }
  const dir = outDir ?? resolveWorkspace(planFile, deps).dir;
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, `task-${n}-brief.md`);
  fs.writeFileSync(out, `${planContext(planText)}${withTddLine(task, testMode(planText, taskField(task, 'Kind')))}\n${WORKER_RULES}`);
  console.log(out);
  return 0;
}

const invoked = (() => {
  try { return !!process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch { return false; }
})();
if (invoked) {
  hardenGit();
  process.exitCode = main(process.argv.slice(2));
}
