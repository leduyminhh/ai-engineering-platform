// Ghi bản nháp handoff.md khi context của phiên chạm ngưỡng; gọi từ gate-stop.mjs (Stop) và handoff-auto-post.mjs (PostToolUse). Không phải hook độc lập, chỉ được import.
// Chỉ ghi vào .aip/runs/<request>/ đã tồn tại và dấu phiên ở os.tmpdir(); không tạo .aip/, không chạm cây làm việc, không bao giờ chặn.
import { execFileSync } from 'node:child_process';
import { closeSync, existsSync, fstatSync, lstatSync, openSync, readdirSync, readFileSync, readSync, renameSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveGate } from './gate-config.mjs';
import { globalGateFile, outsideBare, safeGitEnv } from './gate-file.mjs';
import { buildHandoffDraft } from './handoff-draft.mjs';

export const DEFAULT_HANDOFF_TOKENS = 250000;
export const MIN_HANDOFF_TOKENS = 50000;
export const READ_TAIL_BYTES = 524288;
// Bản chép của LEDGER_DONE_RE ở session-start.mjs (hook không import lẫn nhau).
const LEDGER_DONE_RE = /^(?:Plan: complete\s*$|Part: complete\b)/m;
const MAX_LEDGERS = 10;
const DEFAULT_MAX_AGE_HOURS = 24;
const HOUR_MS = 3600000;

// Context của lượt assistant cuối có usage, cùng công thức với cli/lib/transcript-stats.mjs; dòng dở (đầu do cắt byte, cuối đang ghi) bị bỏ qua.
export function contextFromTail(text) {
  const lines = String(text ?? '').split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i].trim();
    if (!l) continue;
    let o;
    try { o = JSON.parse(l); } catch { continue; }
    const u = o?.type === 'assistant' ? o.message?.usage : null;
    if (!u || typeof u !== 'object') continue;
    const n = (Number(u.input_tokens) || 0) + (Number(u.cache_read_input_tokens) || 0) + (Number(u.cache_creation_input_tokens) || 0);
    if (n > 0) return n;
  }
  return null;
}

// Quy ước tên nhánh → request (và part) của phiên; null khi nhánh không gắn với request nào.
function branchScope(branch) {
  const wt = String(branch).match(/^worktree-(.+)-p(\d{2})$/);
  const [, kind, name] = String(branch).match(/^(feature|fix|bugfix)\/(.+)$/) ?? [];
  if (!wt && !kind) return null;
  const slugs = wt ? [wt[1]] : kind === 'feature' ? [name] : [name, `fix-${name}`];
  return {
    request: (req) => slugs.includes(req.match(/^\d{4}-\d{2}-\d{2}-(.+)$/)?.[1]),
    part: (part) => !wt || part === wt[2] || part.startsWith(`${wt[2]}-`),
  };
}

function newestOpenLedger(deps, runs, maxAgeMs, git) {
  const found = [];
  const now = deps.now();
  let budget = MAX_LEDGERS;
  let reqs = [];
  // .aip có nhưng chưa có runs/ nghĩa là chưa có ledger nào.
  try { reqs = deps.readdir(runs).map(String).sort().reverse(); } catch (e) { if (e?.code === 'ENOENT' || e?.code === 'ENOTDIR') return null; throw e; }
  const scope = reqs.length ? branchScope(git().branch) : null;
  if (!scope) return null;
  // Lọc theo nhánh trước khi trừ budget: ledger của phiên khác không được đẩy ledger khớp ra ngoài.
  for (const req of reqs.filter(scope.request)) {
    if (budget <= 0) break;
    let parts = [];
    try { parts = deps.readdir(path.join(runs, req)).map(String); } catch (e) { if (e?.code === 'ENOENT' || e?.code === 'ENOTDIR') continue; throw e; }
    for (const part of parts.filter(scope.part)) {
      if (budget <= 0) break;
      // File lẻ trong thư mục request (handoff.md, status.html) không phải thư mục part.
      if (part.includes('.')) continue;
      const file = path.join(runs, req, part, 'progress.md');
      budget--;
      let mtime;
      // Chỉ "không có file" là bình thường; lỗi khác để hook im lặng thay vì đoán.
      try { mtime = deps.stat(file).mtimeMs; } catch (e) { if (e?.code === 'ENOENT' || e?.code === 'ENOTDIR') continue; throw e; }
      if (now - mtime <= maxAgeMs) found.push({ req, part, file, mtime });
    }
  }
  for (const c of found.sort((a, b) => b.mtime - a.mtime)) {
    const text = String(deps.readFile(c.file));
    if (!LEDGER_DONE_RE.test(text)) return { ...c, text };
  }
  return null;
}

// deps: { main, config, readdir, stat, readFile, readTail(file, maxBytes), exists, tmpdir, marker: { has, set }, write(file, text, flag, stale) → đường dẫn bản giữ lại | undefined, git(), now, env }; mọi lỗi (kể cả của deps) trả null.
export function handoffAuto(input, deps) {
  try {
    const env = deps.env ?? {};
    const cfg = deps.config ?? {};
    const event = input?.hook_event_name;
    if ((event !== 'Stop' && event !== 'PostToolUse') || input.stop_hook_active === true || String(env.AIP_STOP_GATE || '').toLowerCase() === 'off' || cfg.handoffAuto === false) return null;
    const sid = typeof input.session_id === 'string' ? input.session_id.replace(/[^\w-]/g, '_') : '';
    const transcript = input.transcript_path;
    if (!sid || typeof transcript !== 'string' || !transcript) return null;
    const mark = path.join(deps.tmpdir(), `aip-handoff-${sid}`);
    if (deps.marker.has(mark)) return null;

    const threshold = Number.isInteger(cfg.handoffAutoTokens) && cfg.handoffAutoTokens >= MIN_HANDOFF_TOKENS ? cfg.handoffAutoTokens : DEFAULT_HANDOFF_TOKENS;
    const tokens = contextFromTail(deps.readTail(transcript, READ_TAIL_BYTES));
    if (tokens === null || tokens < threshold) return null;

    const maxAgeMs = (Number.isFinite(cfg.handoffMaxAgeHours) ? cfg.handoffMaxAgeHours : DEFAULT_MAX_AGE_HOURS) * HOUR_MS;
    const hint = `Context ~${tokens} token (ngưỡng ${threshold}).`;
    const noLedger = { systemMessage: `${hint} Không có request dở nào khớp nhánh hiện tại để dựng bản nháp: chạy \`aip handoff --request <yyyy-mm-dd>-<slug>\` (tên thư mục trong .aip/runs) rồi cân nhắc mở phiên mới.` };
    const aip = path.join(deps.main, '.aip');
    const runs = path.join(aip, 'runs');
    if (!deps.exists(aip)) { deps.marker.set(mark); return noLedger; }
    let gitInfo;
    const git = () => (gitInfo ??= deps.git());
    const ledger = newestOpenLedger(deps, runs, maxAgeMs, git);
    if (!ledger) { deps.marker.set(mark); return noLedger; }

    const target = path.join(runs, ledger.req, 'handoff.md');
    const stale = deps.exists(target);
    // Handoff còn hạn có thể là bản người dùng đã sửa: không ghi đè.
    if (stale && deps.now() - deps.stat(target).mtimeMs <= maxAgeMs) { deps.marker.set(mark); return null; }
    const draft = buildHandoffDraft({
      request: {
        name: ledger.req,
        plan: `docs/requests/${ledger.req}/plan.md`,
        design: `docs/requests/${ledger.req}/design.md`,
        ledger: `.aip/runs/${ledger.req}/${ledger.part}/progress.md`,
      },
      ledgerTail: ledger.text,
      git: git(),
    });
    const kept = deps.write(target, draft, 'wx', stale);
    deps.marker.set(mark);
    return { systemMessage: `${hint} Đã ghi bản nháp bàn giao ${target} (từ ledger và git, không có nội dung hội thoại).${kept ? ` Bản cũ quá hạn giữ ở ${kept}.` : ''} Sửa nếu cần rồi mở phiên mới; tắt bằng "handoffAuto": false trong .claude/aip-gate.json.` };
  } catch { return null; }
}

function readTailBytes(file, maxBytes) {
  const fd = openSync(file, 'r');
  try {
    const size = fstatSync(fd).size;
    const len = Math.min(size, maxBytes);
    const buf = Buffer.alloc(len);
    readSync(fd, buf, 0, len, size - len);
    return buf.toString('utf8');
  } finally { closeSync(fd); }
}

// Từ chối symlink để không ghi xuyên ra ngoài .aip. Bản quá hạn có thể đã được người dùng sửa nên đổi tên giữ lại.
function writeDraft(file, text, flag, stale) {
  let st = null;
  try { st = lstatSync(file); } catch (e) { if (e?.code !== 'ENOENT') throw e; }
  if (st && !st.isFile()) throw new Error('handoff.md không phải file thường');
  let kept;
  if (st && stale) {
    kept = path.join(path.dirname(file), `handoff-${Math.trunc(st.mtimeMs)}.bak.md`);
    renameSync(file, kept);
  }
  writeFileSync(file, text, { flag });
  return kept;
}

const gitOut = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'], env: safeGitEnv() }).trim();

// deps thật cho hook: git chỉ chạy qua deps.git sau khi context chạm ngưỡng, nên phiên dưới ngưỡng không tốn lần spawn nào.
export function makeHandoffDeps(input, gate = resolveGate(path.resolve(input?.cwd || '.'), { globalFile: globalGateFile() })) {
  const cwd = path.resolve(input?.cwd || '.');
  return {
    main: gate?.main ?? gate?.top ?? cwd,
    config: gate?.config ?? {},
    readdir: (p) => readdirSync(p),
    stat: (p) => statSync(p),
    readFile: (p) => readFileSync(p, 'utf8'),
    readTail: readTailBytes,
    exists: (p) => existsSync(p),
    tmpdir: () => os.tmpdir(),
    marker: {
      has: (m) => existsSync(m),
      // flag wx: không đi theo symlink đặt sẵn ở tmpdir; đã tồn tại thì ném lỗi và hook im lặng.
      set: (m) => writeFileSync(m, '', { flag: 'wx' }),
    },
    write: writeDraft,
    git: () => {
      const top = gate?.top ?? outsideBare(cwd);
      const lines = (s) => s.split('\n').filter(Boolean);
      return {
        branch: gitOut(top, 'rev-parse', '--abbrev-ref', 'HEAD'),
        head: gitOut(top, 'rev-parse', 'HEAD'),
        recent: lines(gitOut(top, 'log', '-5', '--oneline')),
        dirtyCount: lines(gitOut(top, 'status', '--porcelain')).length,
      };
    },
    now: () => Date.now(),
    env: process.env,
  };
}
