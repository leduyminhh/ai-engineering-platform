#!/usr/bin/env node
// Cổng version: cache plugin của Claude Code key theo version, nên nội dung build đổi mà version
// không đổi thì người dùng không bao giờ nhận bản mới. Lock ghi hash build của từng plugin tại version
// đã commit; --lock từ chối khi hash đổi mà version chưa bump; validate kiểm lock khớp build hiện tại.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { REPO_ROOT } from './plugins.mjs';

export const LOCK_PATH = path.join(REPO_ROOT, 'plugins', '_versions.lock.json');
const BUILD_CLAUDE_PLUGINS = path.join(REPO_ROOT, 'build', 'claude', 'plugins');

function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, base, out);
    else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out;
}

export function hashDir(dir) {
  const h = createHash('sha256');
  for (const rel of walk(dir)) {
    const buf = fs.readFileSync(path.join(dir, rel));
    // Working tree có thể còn CRLF (checkout cũ trước .gitattributes eol=lf) trong khi CI là LF; hash theo nội dung LF để gate không đỏ giả.
    const data = buf.includes(0) ? buf : Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
    h.update(rel); h.update('\0'); h.update(data); h.update('\0');
  }
  return h.digest('hex');
}

export function currentVersions({ buildDir = BUILD_CLAUDE_PLUGINS } = {}) {
  const out = {};
  if (!fs.existsSync(buildDir)) return out;
  for (const e of fs.readdirSync(buildDir, { withFileTypes: true })) {
    if (!e.isDirectory()) continue;
    const pj = path.join(buildDir, e.name, '.claude-plugin', 'plugin.json');
    if (!fs.existsSync(pj)) continue;
    const { version } = JSON.parse(fs.readFileSync(pj, 'utf8'));
    out[e.name] = { version, hash: hashDir(path.join(buildDir, e.name)) };
  }
  return out;
}

export function readLock(p = LOCK_PATH) {
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
}

/** Lock của nhánh gốc qua `git show <ref>:plugins/_versions.lock.json`; đọc lỗi (shallow clone, ref thiếu) → null. */
export function readBaseLock(ref = 'master') {
  try {
    const out = execFileSync('git', ['show', `${ref}:plugins/_versions.lock.json`], { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return JSON.parse(out);
  } catch { return null; }
}

function semverGt(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] > pb[i];
  return false;
}

/**
 * Thuần: lock mới từ build hiện tại; entry hash đổi nhưng version chưa bump bị từ chối (giữ entry cũ).
 * Có `base` (lock nhánh gốc) thì "đã bump" nghĩa là cao hơn bản ở nhánh gốc, nên mỗi nhánh chỉ bump một lần.
 */
export function planLock(current, previous, base = null) {
  const next = {};
  const refused = [];
  for (const id of Object.keys(current).sort()) {
    const cur = current[id];
    const old = previous[id];
    const notBumped = base ? Boolean(base[id]) && !semverGt(cur.version, base[id].version) : old?.version === cur.version;
    if (old && old.hash !== cur.hash && notBumped) {
      refused.push({ id, version: cur.version, reason: 'nội dung build đổi nhưng version chưa bump' });
      next[id] = old;
    } else {
      next[id] = cur;
    }
  }
  return { next, refused };
}

/** Thuần: quyết định ghi lock. Build thiếu id đã có trong lock (build lọc --plugin) → không ghi, tránh xoá entry rồi lần sau thêm lại mà không so hash. */
export function lockDecision(current, previous, base = null) {
  const missing = Object.keys(previous).filter((id) => !current[id]).sort();
  if (missing.length) return { write: false, code: 2, missing, refused: [], next: previous };
  const { next, refused } = planLock(current, previous, base);
  return { write: refused.length === 0, code: refused.length ? 1 : 0, missing, refused, next };
}

/** Thuần: lệch giữa build hiện tại và lock đã commit. */
export function diffLock(current, lock) {
  const errs = [];
  for (const id of Object.keys(current).sort()) {
    const l = lock[id];
    if (!l) { errs.push(`${id}: chưa có trong lock`); continue; }
    if (l.version !== current[id].version) errs.push(`${id}: lock ghi ${l.version}, build là ${current[id].version}`);
    else if (l.hash !== current[id].hash) errs.push(`${id}: build đổi so với lock (version ${l.version})`);
  }
  for (const id of Object.keys(lock)) if (!current[id]) errs.push(`${id}: có trong lock nhưng không còn trong build`);
  return errs;
}

function main(argv) {
  const bi = argv.indexOf('--base');
  const baseRef = bi >= 0 ? argv[bi + 1] : 'master';
  // Ref bắt đầu bằng - sẽ thành option của git show (vd --output=<file>), nên từ chối trước khi chạy git.
  if (!baseRef || baseRef.startsWith('-')) { console.error('✗ --base cần một ref (vd master), không bắt đầu bằng -.'); return 2; }
  const current = currentVersions();
  if (!Object.keys(current).length) { console.error('Chưa có build/claude/plugins — chạy npm run build trước.'); return 2; }
  if (argv.includes('--lock')) {
    const base = readBaseLock(baseRef);
    if (!base) console.error(`Không đọc được lock ở ${baseRef} — áp luật cũ (version phải đổi mỗi lần nội dung build đổi).`);
    const d = lockDecision(current, readLock(), base);
    if (d.missing.length) {
      console.error(`✗ Build thiếu ${d.missing.join(', ')} — chạy npm run build (đủ plugin) rồi --lock lại; gỡ plugin thật thì xoá entry trong lock bằng tay.`);
      return 2;
    }
    for (const r of d.refused) console.error(`✗ ${r.id}@${r.version}: ${r.reason} — bump version trong manifest rồi chạy lại.`);
    if (!d.write) return d.code;
    fs.writeFileSync(LOCK_PATH, JSON.stringify(d.next, null, 2) + '\n');
    console.log(`Đã ghi ${path.relative(REPO_ROOT, LOCK_PATH).split(path.sep).join('/')} (${Object.keys(d.next).length} plugin).`);
    return 0;
  }
  const diff = diffLock(current, readLock());
  for (const d of diff) console.error(`✗ ${d}`);
  console.log(diff.length ? `${diff.length} lệch — chạy: node cli/lib/versions.mjs --lock` : 'versions lock khớp build.');
  return diff.length ? 1 : 0;
}

const invoked = (() => {
  try { return !!process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href; } catch { return false; }
})();
if (invoked) process.exitCode = main(process.argv.slice(2));
