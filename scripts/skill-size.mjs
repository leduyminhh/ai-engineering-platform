#!/usr/bin/env node
// Đo SKILL.md đã build (build/claude/plugins/*/skills/*/SKILL.md) bằng code point và canh trần 12.000 ký tự.
// Cách dùng: [--lock] — in 10 file lớn nhất; --lock ghi test/skill-size.lock.json (trần từng file > 12.000), chỉ hạ, exit 1 khi có file vượt trần.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT } from '../cli/lib/plugins.mjs';

export const DEFAULT_MAX = 12000;
const LOCK_FILE = path.join(REPO_ROOT, 'test', 'skill-size.lock.json');
const BUILD_DIR = path.join(REPO_ROOT, 'build', 'claude', 'plugins');

const codePoints = (text) => [...text].length;

/** `{ 'plugin/skill': số code point }` của mọi SKILL.md dưới `<buildDir>/<plugin>/skills/<skill>/`. */
export function measureSkills(buildDir = BUILD_DIR) {
  const out = {};
  if (!fs.existsSync(buildDir)) return out;
  for (const p of fs.readdirSync(buildDir).sort()) {
    const skills = path.join(buildDir, p, 'skills');
    if (!fs.existsSync(skills)) continue;
    for (const s of fs.readdirSync(skills).sort()) {
      const file = path.join(skills, s, 'SKILL.md');
      if (fs.existsSync(file)) out[`${p}/${s}`] = codePoints(fs.readFileSync(file, 'utf8'));
    }
  }
  return out;
}

/** File vượt trần: trần của nó trong khoá, không có thì `max`. */
export function violations({ measured, locked = {}, max = DEFAULT_MAX }) {
  return Object.entries(measured)
    .map(([id, chars]) => ({ id, chars, ceiling: locked[id] ?? max }))
    .filter((x) => x.chars > x.ceiling);
}

// Khoá chỉ hạ: file vượt trần (hoặc file > max mới, chưa có trong khoá) thì fail; file xuống ≤ max ra khỏi khoá.
export function lockDecision({ measured, locked, max = DEFAULT_MAX }) {
  if (!locked) {
    return { action: 'write', lock: Object.fromEntries(Object.entries(measured).filter(([, c]) => c > max).sort(([a], [b]) => (a < b ? -1 : 1))) };
  }
  if (violations({ measured, locked, max }).length) return { action: 'fail', lock: locked };
  const lock = {};
  for (const [id, ceiling] of Object.entries(locked)) {
    const now = measured[id];
    if (now === undefined) continue;
    if (now > max) lock[id] = now;
  }
  const same = JSON.stringify(lock) === JSON.stringify(locked);
  return { action: same ? 'keep' : 'write', lock: same ? locked : lock };
}

function main(argv) {
  const measured = measureSkills();
  const locked = fs.existsSync(LOCK_FILE) ? JSON.parse(fs.readFileSync(LOCK_FILE, 'utf8')) : null;
  const top = Object.entries(measured).sort(([ia, a], [ib, b]) => b - a || (ia < ib ? -1 : 1)).slice(0, 10);
  for (const [id, chars] of top) console.log(`${String(chars).padStart(7)}  ${id}${locked?.[id] !== undefined ? `  (trần ${locked[id]})` : ''}`);
  console.log(`> ${DEFAULT_MAX}: ${Object.values(measured).filter((c) => c > DEFAULT_MAX).length} file`);
  if (!argv.includes('--lock')) return 0;
  const d = lockDecision({ measured, locked });
  if (d.action === 'fail') { console.error('có file vượt trần của khoá, không ghi'); return 1; }
  if (d.action === 'write') { fs.writeFileSync(LOCK_FILE, JSON.stringify(d.lock, null, 2) + '\n'); console.log(`đã ghi ${path.relative(REPO_ROOT, LOCK_FILE)}`); }
  return 0;
}

const invoked = (() => {
  try { return !!process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch { return false; }
})();
if (invoked) process.exitCode = main(process.argv.slice(2));
