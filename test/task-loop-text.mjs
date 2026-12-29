// Ghép bốn file task-loop*.md của plan-execution về đúng thứ tự mục của file gốc trước khi chia (request 2026-12-17-token-diet, part 03).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REFS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'core', 'skills', 'plan-execution', 'references');
// File sau đè mục cùng tên của file trước: task-loop-unplanned.md giữ thân của mục mà task-loop.md chỉ còn con trỏ.
const FILES = ['task-loop.md', 'task-loop-review.md', 'task-loop-parts.md', 'task-loop-ledger.md', 'task-loop-unplanned.md'];
export const TASK_LOOP_ORDER = [
  'Rà plan trước khi chạy', 'Các bước của một task', 'Nhận review', 'Vòng sửa', 'Breaker và `Ruling:`', 'Báo tiến độ', 'Part vướng',
  'Cỡ task và review từng task', 'Gom task nhỏ', 'Chế độ part', 'Review cuối và các điểm cố định', 'Ledger',
];

export function taskLoopText(refsDir = REFS) {
  const sections = new Map();
  let head = '';
  for (const f of FILES) {
    const parts = fs.readFileSync(path.join(refsDir, f), 'utf8').replace(/\r\n/g, '\n').split(/^(?=## )/m);
    if (f === FILES[0]) head = parts[0];
    for (const p of parts) {
      const m = p.match(/^## (.*)\n/);
      if (m && m[1] !== 'Mục lục') sections.set(m[1], p.replace(/\n+$/, '') + '\n');
    }
  }
  const missing = TASK_LOOP_ORDER.filter((n) => !sections.has(n));
  if (missing.length) throw new Error(`task-loop*.md thiếu mục: ${missing.join(', ')}`);
  const toc = `## Mục lục\n\n${TASK_LOOP_ORDER.map((n) => `- ${n}`).join('\n')}\n`;
  return `${head.replace(/\n+$/, '')}\n\n${toc}\n${TASK_LOOP_ORDER.map((n) => sections.get(n)).join('\n')}`;
}
