// aip sync — làm mới khối baseline của mọi project trong sổ bằng chính `init()`; không commit, không push. Zero-dependency.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { baselineStatus } from './managed-block.mjs';
import { init, templateBlock } from './init.mjs';
import { registryPath, readRegistry, addProjects, projectKey } from './registry.mjs';

/** Lỗi cách dùng (thư mục quét sai): index.mjs đổi thành exit 2. */
export class SyncUsageError extends Error {}

const SKIP_DIRS = new Set(['node_modules', 'build', '.git']);
const INSTRUCTION_FILES = ['AGENTS.md', 'CLAUDE.md'];

/** Tìm thư mục có AGENTS.md mang marker baseline dưới `dir`, không đi vào symlink/junction. */
export function scanProjects(dir) {
  const found = [];
  const walk = (d) => {
    let entries;
    try { entries = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    if (entries.some((e) => e.name === 'AGENTS.md' && e.isFile())) {
      try { if (baselineStatus(fs.readFileSync(path.join(d, 'AGENTS.md'), 'utf8'), '') !== 'none') found.push(d); } catch { /* không đọc được thì không nạp */ }
    }
    for (const e of entries) {
      if (!e.isDirectory() || SKIP_DIRS.has(e.name)) continue;
      // `.claude/worktrees` chứa bản sao của chính repo, nạp vào sổ sẽ trùng project.
      if (e.name === 'worktrees' && path.basename(d) === '.claude') continue;
      walk(path.join(d, e.name));
    }
  };
  walk(path.resolve(dir));
  return found;
}

function git(root, args) {
  // GIT_OPTIONAL_LOCKS=0: `status` không được tự làm mới index, vì chế độ chỉ xem không ghi gì.
  return spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } });
}

/** @returns {{ok:true, dirty:string[]} | {ok:false, reason:string}} */
function instructionFilesDirty(root) {
  const inside = git(root, ['rev-parse', '--is-inside-work-tree']);
  if (inside.error) return { ok: false, reason: `không chạy được git (${inside.error.message})` };
  if (inside.status !== 0) {
    return { ok: false, reason: /not a git repository/i.test(inside.stderr) ? 'không phải repo git' : `không đọc được trạng thái git (${inside.stderr.trim().split('\n')[0]})` };
  }
  const st = git(root, ['status', '--porcelain', '--', ...INSTRUCTION_FILES]);
  if (st.status !== 0) return { ok: false, reason: `không đọc được trạng thái git (${st.stderr.trim().split('\n')[0]})` };
  return { ok: true, dirty: st.stdout.split('\n').filter(Boolean).map((l) => l.slice(3).trim()) };
}

const skip = (root, reason) => ({ root, status: 'skipped', reason });

/** Làm mới (hoặc chỉ xem) một project. Thứ tự kiểm: không ghi thì không cần hỏi git. */
export function syncProject(root, { dryRun = false, block = templateBlock() } = {}) {
  try {
    let st;
    try { st = fs.statSync(root); } catch { return skip(root, 'thư mục không còn'); }
    if (!st.isDirectory()) return skip(root, 'thư mục không còn');
    const agents = path.join(root, 'AGENTS.md');
    let lst;
    try { lst = fs.lstatSync(agents); } catch { return skip(root, 'không có AGENTS.md'); }
    if (lst.isSymbolicLink()) return skip(root, 'AGENTS.md là symlink/junction');
    const status = baselineStatus(fs.readFileSync(agents, 'utf8'), block);
    if (status === 'none') return skip(root, 'AGENTS.md không còn khối baseline (chạy aip init ở project nếu muốn thêm lại)');
    if (status === 'broken') return skip(root, 'marker hỏng');
    if (status === 'current') return { root, status: 'current' };
    const g = instructionFilesDirty(root);
    if (!g.ok) return skip(root, g.reason);
    if (g.dirty.length) return skip(root, `chưa commit: ${g.dirty.join(', ')}`);
    if (dryRun) return { root, status: 'would-refresh' };
    const r = init({ root, instructionsOnly: true });
    return { root, status: 'refreshed', files: r.refreshed, warnings: r.warnings };
  } catch (e) {
    return { root, status: 'error', reason: e.message };
  }
}

/**
 * Nạp (nếu có --scan) rồi sync mọi project. `dryRun` không ghi file nào, kể cả sổ.
 * @returns {{registry:string|null, rows:object[], scanned:number}} mỗi row có `fresh` khi project mới vào sổ lần này
 */
export function runSync({ scan, dryRun = false, registry = registryPath() } = {}) {
  let scanRoot = null;
  if (scan !== undefined) {
    scanRoot = path.resolve(scan);
    let ok = false;
    try { ok = fs.statSync(scanRoot).isDirectory(); } catch { /* ok = false */ }
    if (!ok) throw new SyncUsageError(`--scan: không có thư mục ${scanRoot}`);
  }
  const known = readRegistry(registry);
  const knownKeys = new Set(known.map(projectKey));
  const found = scanRoot ? scanProjects(scanRoot) : [];
  const fresh = found.filter((p) => !knownKeys.has(projectKey(p)));
  if (!dryRun && fresh.length) addProjects(registry, fresh);
  const block = templateBlock();
  const rows = [...known.map((p) => ({ p, fresh: false })), ...fresh.map((p) => ({ p, fresh: true }))]
    .map(({ p, fresh: f }) => ({ ...syncProject(p, { dryRun, block }), fresh: f }));
  return { registry, rows, scanned: found.length };
}
