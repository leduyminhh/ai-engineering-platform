#!/usr/bin/env node
// Điều phối part (references/orchestrator.md): plan | next | brief | consume | status. Chỉ đọc file, in JSON, không ghi file.
// Cách dùng:
//   dispatch.mjs plan <dir>                                  thứ tự part, nhóm Song song, open_now/park_until, kết quả check-partition
//   dispatch.mjs next <dir>                                  part kế (đang làm trước, rồi chưa làm có Phụ thuộc đã merged)
//   dispatch.mjs brief <dir> <part> [--ci | --session]       brief năm mục; --ci thêm ci_command cho claude -p; --session in {model,cwd,name,prompt} cho start_session
//   dispatch.mjs consume <dir> <part> <report.md> --base <ref> [--line "<aip-report …>"]   in thêm hash; HEAD bằng --base → next verify + verified
//   dispatch.mjs status <dir> [--stale-minutes <số>]         trạng thái từng part + dòng tổng; im lặng = ledger và commit cùng cũ hơn ngưỡng (mặc định 30)
// Bảng part đọc theo tên cột; cột Repo (đường dẫn từ gốc repo chứa design.md, mặc định .) và Chạy (session | subagent | inline) tuỳ chọn; mọi lệnh git chạy bằng git -C <repo>.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PARTITION = path.join(HERE, '..', '..', 'artifact-templates', 'scripts', 'check-partition.mjs');
const RESULT_CHECK = path.join(HERE, 'result-check.mjs');
const CI_ALLOWED_TOOLS = 'Read,Edit,Write,Bash,Grep,Glob';
const CI_MAX_TURNS = 40;
const CI_MAX_BUDGET_USD = 3;
const USAGE = 'cách dùng: dispatch.mjs plan <dir> | next <dir> | brief <dir> <part> [--ci | --session] | consume <dir> <part> <report.md> --base <ref> [--line "<aip-report …>"] | status <dir> [--stale-minutes <số>]';
const DASH = new Set(['—', '-', '']);
const RUNNERS = new Set(['session', 'subagent', 'inline']);
const isMerged = (status) => /^merged\s+\S+$/.test(status);
const isDone = (p) => isMerged(p.status) || p.status === 'bỏ';

class UsageError extends Error {}

// Bản chép của assertRelativeRepo, partRepoDir, repoHome và hardenGit (check-request.mjs) vì script này chỉ import node:*; sửa một nơi thì sửa cả hai.
function assertRelativeRepo(repo) {
  if (/^(?:[\\/]|[A-Za-z]:)/.test(repo)) throw new UsageError(`repo ${repo}: cột Repo phải là đường dẫn tương đối (vd ../web), không nhận đường dẫn tuyệt đối hay UNC`);
}

// Repo bare nhúng (HEAD, objects/, refs/ là file tracked) chạy được lệnh qua core.fsmonitor khi git tự nhận ra nó. Biến GIT_CONFIG_* truyền cả sang tiến trình con.
function hardenGit(env = process.env) {
  const n = Number(env.GIT_CONFIG_COUNT) || 0;
  env[`GIT_CONFIG_KEY_${n}`] = 'safe.bareRepository';
  env[`GIT_CONFIG_VALUE_${n}`] = 'explicit';
  env.GIT_CONFIG_COUNT = String(n + 1);
}

// Git cũ hơn 2.38 bỏ qua safe.bareRepository: không gọi git trong thư mục con mà quy về tổ tiên gần nhất có `.git` (git không cho commit tên đó).
function repoHome(target, repo) {
  try { if (!fs.statSync(target).isDirectory()) return target; } catch { return target; }
  for (let d = target; ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, '.git'))) return d;
    // Thư mục git bare (thật hay nhúng, kể cả dạng commondir) bị từ chối, không quy ngầm về repo cha.
    const has = (n) => fs.existsSync(path.join(d, n));
    if (has('HEAD') && (has('commondir') || (has('objects') && has('refs')))) throw new UsageError(`repo ${repo} (${target}) không phải repo git`);
    // Không repo nào ở trên: giữ nguyên để git tự báo, aip status không coi là ô Repo sai.
    if (path.dirname(d) === d) return target;
  }
}

// Ra ngoài repo chứa design thì tính từ checkout chính (repo bare không có nên giữ toplevel); ngoài git thì tính từ thư mục chứa docs/.
function partRepoDir(dir, top, repo) {
  assertRelativeRepo(repo);
  if (!top) return repoHome(path.resolve(dir, '../../..', repo), repo);
  const inside = path.resolve(top, repo);
  const rel = path.relative(path.resolve(top), inside);
  if (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel)) return repoHome(inside, repo);
  const bare = spawnSync('git', ['-C', dir, 'config', '--type=bool', '--default=false', '--get', 'core.bare'], { encoding: 'utf8' }).stdout.trim() === 'true';
  return repoHome(path.resolve(bare ? top : mainRootOf(top), repo), repo);
}

function readPartTable(dir) {
  const file = path.join(dir, 'design.md');
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const at = lines.findIndex((l) => /^##\s+Bảng part\s*$/.test(l));
  if (at < 0) throw new UsageError('design.md thiếu mục "## Bảng part"');
  const rows = [];
  for (let i = at + 1; i < lines.length && !/^##\s/.test(lines[i]); i++) {
    const l = lines[i].trim();
    if (!l.startsWith('|')) { if (rows.length) break; continue; }
    const cells = l.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
    rows.push(cells);
  }
  // Đọc theo tên cột để Repo/Chạy đặt ở đâu cũng được; cột thiếu tên rơi về vị trí của bảng bốn cột.
  const head = (rows[0] ?? []).map((c) => c.replace(/^`+|`+$/g, '').toLowerCase());
  const col = (name, fallback) => { const k = head.indexOf(name); return k < 0 ? fallback : k; };
  const [cPart, cDeps, cGroup, cStatus, cRepo, cRun] = [col('part', 0), col('phụ thuộc', 1), col('song song', 2), col('trạng thái', 3), col('repo', -1), col('chạy', -1)];
  const parts = rows.slice(1).map((c) => {
    // Tên part được ghép vào đường dẫn ledger và plan (safePartName ở check-request.mjs).
    if (/[\\/]/.test(c[cPart] ?? '') || ['.', '..'].includes(c[cPart])) throw new UsageError(`tên part "${c[cPart]}" không hợp lệ: không được chứa đường dẫn`);
    const runner = cRun < 0 || DASH.has(c[cRun] ?? '') ? null : c[cRun];
    if (runner !== null && !RUNNERS.has(runner)) throw new UsageError(`part ${c[cPart]}: Chạy "${runner}" ngoài tập session | subagent | inline`);
    const cell = (c[cRepo] ?? '').replace(/^`+|`+$/g, '');
    const repo = cRepo < 0 || DASH.has(cell) ? '.' : (cell.replace(/\\/g, '/').replace(/^(\.\/)+/, '').replace(/(?<=.)\/+$/, '') || '.');
    if ((c[cStatus] ?? '') !== 'bỏ') {
      try { assertRelativeRepo(repo); } catch (e) { throw new UsageError(`part ${c[cPart]}: ${e.message}`); }
    }
    return {
      part: c[cPart],
      deps: DASH.has(c[cDeps]) ? [] : c[cDeps].split(',').map((s) => s.trim()).filter(Boolean),
      group: DASH.has(c[cGroup]) ? null : c[cGroup],
      status: c[cStatus] ?? '',
      repo,
      runner,
    };
  });
  // Khoá repo/runner chỉ vào kết quả khi bảng có cột tương ứng, để bảng bốn cột in đúng như trước.
  return Object.assign(parts, { hasRepo: cRepo >= 0, hasRunner: cRun >= 0 });
}

const extraOf = (parts, p) => ({ ...(parts.hasRepo ? { repo: p.repo } : {}), ...(parts.hasRunner ? { runner: p.runner } : {}) });

// Gốc repo của part: repo `.` là repo chứa design.md; repo khác là đường dẫn tính từ gốc đó.
function repoRoot(dir, repo) {
  const top = spawnSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).stdout.trim();
  if (repo === '.') return top;
  const root = partRepoDir(dir, top, repo);
  const r = spawnSync('git', ['-C', root, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (r.status !== 0) throw new UsageError(`repo ${repo} (${root}) không phải repo git`);
  return r.stdout.trim();
}

// Nhánh part theo quy ước `brief --session`: worktree-<slug request bỏ ngày>-p<nn>.
const partBranch = (dir, part) => `worktree-${path.basename(path.resolve(dir)).replace(/^\d{4}-\d{2}-\d{2}-/, '')}-p${part.split('-')[0]}`;
const partBranchExists = (root, branch) => spawnSync('git', ['-C', root, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`], { encoding: 'utf8' }).status === 0;

// Thứ tự ổn định theo Bảng part; null khi có chu trình hoặc Phụ thuộc trỏ tới part không có.
function topo(parts) {
  const names = new Set(parts.map((p) => p.part));
  if (parts.some((p) => p.deps.some((d) => !names.has(d)))) return null;
  const left = new Map(parts.map((p) => [p.part, new Set(p.deps)]));
  const order = [];
  while (left.size) {
    const ready = parts.find((p) => left.has(p.part) && left.get(p.part).size === 0);
    if (!ready) return null;
    order.push(ready.part);
    left.delete(ready.part);
    for (const s of left.values()) s.delete(ready.part);
  }
  return order;
}

function runPartition(dir) {
  const r = spawnSync(process.execPath, [PARTITION, dir], { encoding: 'utf8' });
  const codes = new Set();
  for (const l of `${r.stdout}\n${r.stderr}`.split(/\r?\n/)) {
    if (!l.startsWith('WARN')) continue;
    const m = l.match(/\[(P\d)\]/);
    if (m) codes.add(m[1]);
  }
  return [...codes];
}

function planCmd(dir) {
  const parts = readPartTable(dir);
  const order = topo(parts);
  const problems = [];
  const names = new Set(parts.map((p) => p.part));
  for (const p of parts) for (const d of p.deps) if (!names.has(d)) problems.push(`${p.part} phụ thuộc ${d} không có trong Bảng part`);
  if (!order) problems.push('Bảng part có chu trình Phụ thuộc');
  const groups = {};
  for (const p of parts) if (p.group) (groups[p.group] ??= []).push(p.part);
  const codes = runPartition(dir);
  for (const c of codes.filter((c) => ['P1', 'P2', 'P4'].includes(c))) problems.push(`check-partition báo ${c}: không giao nhóm Song song`);
  // open_now: chưa làm, mọi Phụ thuộc đã merged; park_until: chưa làm, ánh xạ sang Phụ thuộc chưa merged. `đang làm` không vào tập nào.
  const byName = new Map(parts.map((p) => [p.part, p]));
  const pending = (p) => p.deps.filter((d) => byName.has(d) && !isMerged(byName.get(d).status));
  const waiting = parts.filter((p) => p.status === 'chưa làm');
  const open_now = waiting.filter((p) => pending(p).length === 0).map((p) => p.part);
  const park_until = Object.fromEntries(waiting.filter((p) => pending(p).length).map((p) => [p.part, pending(p)]));
  const by = (k) => Object.fromEntries(parts.map((p) => [p.part, p[k]]));
  return {
    ok: problems.length === 0, order: order ?? [], groups, open_now, park_until, problems,
    ...(parts.hasRepo ? { repos: by('repo') } : {}),
    ...(parts.hasRunner ? { runners: by('runner') } : {}),
  };
}

function nextCmd(dir) {
  const parts = readPartTable(dir);
  const order = topo(parts);
  if (!order) return { ok: false, next: null, reason: 'Bảng part có chu trình hoặc Phụ thuộc không hợp lệ' };
  const byName = new Map(parts.map((p) => [p.part, p]));
  const open = order.map((n) => byName.get(n)).filter((p) => !isDone(p));
  if (!open.length) return { ok: true, next: null, reason: 'mọi part đã merged hoặc bỏ' };
  const resume = open.find((p) => p.status === 'đang làm');
  if (resume) return { ok: true, next: resume.part, reason: 'đang làm, tiếp tục', ...extraOf(parts, resume) };
  const ready = open.find((p) => p.deps.every((d) => isMerged(byName.get(d).status)));
  if (ready) return { ok: true, next: ready.part, reason: 'chưa làm, mọi Phụ thuộc đã merged', ...extraOf(parts, ready) };
  return { ok: false, next: null, reason: 'mọi part còn lại đang chờ Phụ thuộc chưa merged' };
}

function taskSections(planText) {
  const lines = planText.split(/\r?\n/);
  const sections = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^###\s+Task\s+\d+/.test(lines[i])) continue;
    let end = i + 1;
    while (end < lines.length && !/^#{1,3}\s/.test(lines[end])) end++;
    sections.push(lines.slice(i, end).join('\n').trimEnd());
    i = end - 1;
  }
  return sections;
}

function filesOf(section) {
  const files = new Set();
  let inFiles = false;
  for (const l of section.split('\n')) {
    if (/^\*\*Files:\*\*/.test(l)) { inFiles = true; continue; }
    if (!inFiles) continue;
    if (!/^\s*-\s/.test(l)) { if (l.trim()) inFiles = false; continue; }
    for (const m of l.matchAll(/`([^`]+)`/g)) files.add(m[1].trim().replace(/\\/g, '/'));
  }
  return [...files];
}

function commandsOf(section) {
  return [...new Set([...section.matchAll(/`((?:node|npm) [^`]+)`/g)].map((m) => m[1]))];
}

function briefCmd(dir, part, ci, session) {
  const parts = readPartTable(dir);
  const row = parts.find((p) => p.part === part);
  if (!row) throw new UsageError(`part ${part} không có trong Bảng part`);
  const planFile = path.join(dir, 'parts', part, 'plan.md');
  if (!fs.existsSync(planFile)) throw new UsageError(`thiếu ${path.relative(process.cwd(), planFile)}`);
  const planText = fs.readFileSync(planFile, 'utf8');
  const goal = (planText.match(/^\*\*Goal:\*\*\s*(.+)$/m)?.[1] ?? '').trim();
  const sections = taskSections(planText);
  const files = [...new Set(sections.flatMap(filesOf))];
  const commands = [...new Set(sections.flatMap(commandsOf))];
  const request = path.basename(dir);
  const partNum = part.split('-')[0];
  // Tuyệt đối vì worker part đa repo có cwd ở gốc repo của part; ledger nằm ở repo chính kể cả khi cwd là worktree.
  const top = repoRoot(dir, row.repo) || path.resolve(dir);
  const runsIn = (root) => `${root.replace(/\\/g, '/')}/.aip/runs/${request}/${part}`;
  const ledger = `${runsIn(mainRootOf(top))}/progress.md`;
  // Report do worker Write, mà cô lập worktree của Claude Code chặn ghi sang checkout khác nên phải nằm ở nơi worker làm việc.
  // Part tuần tự không có worktree nên bỏ qua worktree sót; part Song song chưa có worktree (phiên mở sẵn) thì chưa biết đường dẫn.
  const work = row.group ? worktreeOf(top, partBranch(dir, part)) ?? '<gốc checkout của part>' : top;
  const report = `${runsIn(work)}/report.md`;
  const docs = path.resolve(dir).replace(/\\/g, '/');
  const brief = [
    `# Brief part ${part}`,
    '',
    '## Mục tiêu',
    goal || '(plan của part không có dòng **Goal:**; đọc mục Task bên dưới)',
    '',
    '## File được ghi',
    ...(files.length ? files.map((f) => `- ${f}`) : ['- (không có file nào trong **Files:**; dừng và báo root)']),
    '',
    '## Lệnh kiểm và kết quả mong đợi',
    ...(commands.length ? commands.map((c) => `- \`${c}\` → exit 0`) : ['- (không có lệnh kiểm trong task; báo root)']),
    '',
    '## Định dạng báo cáo',
    `- Ghi khối agent_result vào ${report} (status: completed | failed | blocked; blocked kèm questions).`,
    '- Report nằm ở gốc checkout bạn được giao làm việc: tạo `.aip/.gitignore` chứa `*` ở đó nếu chưa có; không lách cô lập worktree bằng redirect của shell.',
    `- Trả đúng một dòng: aip-report v1 from=part-${partNum} status=<completed|blocked|failed> [hash=<sha>] [tests=<pass|fail|not_run>] [note="<≤120 ký tự>"].`,
    '- Không commit ngoài nhánh part; không sửa file ngoài "File được ghi".',
    '',
    '## Đường dẫn ledger và plan',
    `- Plan của part: ${docs}/parts/${part}/plan.md`,
    `- Design: ${docs}/design.md`,
    '- Tài liệu request nằm ở checkout của phiên gốc: chỉ đọc design.md và plan.md, không sửa và không chép vào worktree của part.',
    `- Ledger part: ${ledger} (ghi bằng \`ledger.mjs\`, không Write/Edit)`,
    '',
    '## Task (nguyên văn)',
    ...sections.flatMap((s) => [s, '']),
  ].join('\n');
  if (session) {
    const cwd = repoRoot(dir, row.repo);
    return { ok: true, part, model: 'sonnet', cwd, name: `${request.replace(/^\d{4}-\d{2}-\d{2}-/, '')}-p${partNum}`, prompt: brief };
  }
  const out = { ok: true, part, brief };
  if (ci) {
    out.ci_command = [
      'claude -p',
      '--permission-mode dontAsk',
      `--allowedTools ${CI_ALLOWED_TOOLS}`,
      `--max-turns ${CI_MAX_TURNS}`,
      `--max-budget-usd ${CI_MAX_BUDGET_USD}`,
    ].join(' ');
  }
  return out;
}

function runJson(script, args) {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  try { return { code: r.status, json: JSON.parse(r.stdout) }; } catch { return { code: r.status, json: null, stderr: r.stderr }; }
}

// result-check đạt cả khi worker báo blocked/failed, nên trạng thái phải đọc từ report.
function reportStatus(file) {
  try {
    return fs.readFileSync(file, 'utf8').match(/^\s*status:\s*(completed|blocked|failed)\s*$/m)?.[1] ?? null;
  } catch { return null; }
}

function worktreeOf(top, branch) {
  const list = spawnSync('git', ['-C', top, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' }).stdout;
  const block = list.split(/\r?\n\r?\n/).find((b) => b.split(/\r?\n/).includes(`branch refs/heads/${branch}`));
  return block?.match(/^worktree (.+)$/m)?.[1] ?? null;
}

// Nhánh part chỉ đáng đọc khi còn là nơi worker làm việc: xuất phát từ `base` và (chưa merge vào HEAD, hoặc bằng `base` mà một worktree còn giữ để đọc file chưa commit).
// Nhánh sót (đã merge, từ lần chạy trước, hoặc bằng `base` không còn worktree) làm bỏ qua commit mới trên HEAD, nên rơi về HEAD.
function partHeadRef(top, branch, base) {
  if (!partBranchExists(top, branch)) return 'HEAD';
  const rev = (r) => spawnSync('git', ['-C', top, 'rev-parse', r], { encoding: 'utf8' }).stdout.trim();
  const ancestor = (a, b) => spawnSync('git', ['-C', top, 'merge-base', '--is-ancestor', a, b]).status === 0;
  if (!ancestor(base, branch)) return 'HEAD';
  if (rev(branch) === rev(base)) return worktreeOf(top, branch) ? branch : 'HEAD';
  return ancestor(branch, 'HEAD') ? 'HEAD' : branch;
}

// File chưa commit ở nơi `head` đang được checkout (worktree của nhánh part, hoặc repo khi head là HEAD); nhánh không worktree nào giữ thì sạch.
// Bỏ thư mục chứa request (docs/requests): design/plan/report chưa commit của root và request khác không phải việc của part.
function uncommittedFiles(top, head, requestDir) {
  const requestsDir = path.dirname(path.resolve(requestDir));
  let cwd = top;
  if (head !== 'HEAD') {
    const wt = worktreeOf(top, head);
    if (!wt) return [];
    cwd = wt;
  }
  const st = spawnSync('git', ['-C', cwd, 'status', '--porcelain', '--untracked-files=all', '-z'], { encoding: 'utf8' });
  if (st.status !== 0) return [];
  const skip = path.relative(cwd, requestsDir).replace(/\\/g, '/');
  const under = (f) => !skip.startsWith('..') && !path.isAbsolute(skip) && (f === skip || f.startsWith(`${skip}/`));
  // -z: mỗi mục "XY <đường dẫn>"; mục đổi tên có thêm một mục đường dẫn cũ, bỏ qua vì đường dẫn mới đã đủ.
  const entries = st.stdout.split('\0').filter(Boolean);
  const files = [];
  for (let i = 0; i < entries.length; i++) {
    files.push(entries[i].slice(3));
    if (/^R/.test(entries[i])) i++;
  }
  // .aip/ là workspace không bao giờ commit, và report của worker nằm đó khi part chạy trong worktree.
  return files.filter((f) => !under(f) && !f.startsWith('.aip/'));
}

function consumeCmd(dir, part, report, base, line) {
  if (!base) throw new UsageError('consume cần --base <ref>');
  const parts = readPartTable(dir);
  const row = parts.find((p) => p.part === part);
  if (!row) throw new UsageError(`part ${part} không có trong Bảng part`);
  const planFile = path.join(dir, 'parts', part, 'plan.md');
  const allowed = [...new Set(taskSections(fs.readFileSync(planFile, 'utf8')).flatMap(filesOf))];
  const rc = runJson(RESULT_CHECK, [report, '--role', 'worker']);
  const lc = line === undefined ? null : runJson(RESULT_CHECK, ['--line', line]);
  const top = repoRoot(dir, row.repo);
  // Part song song commit trên nhánh part trong worktree riêng; HEAD của checkout gốc chưa có commit đó.
  const head = partHeadRef(top, partBranch(dir, part), base);
  const diff = spawnSync('git', ['-C', top || dir, 'diff', '--name-only', `${base}..${head}`], { encoding: 'utf8' });
  if (diff.status !== 0) return { ok: false, error: `git diff lỗi: ${diff.stderr.trim()}`, repo: top };
  const rev = (r) => spawnSync('git', ['-C', top, 'rev-parse', r], { encoding: 'utf8' }).stdout.trim();
  const hash = rev(head);
  const uncommitted = uncommittedFiles(top, head, dir);
  // Thay đổi chưa commit cũng tính vào phạm vi và vào `next`: không được coi là part chỉ kiểm chứng.
  const noCommit = hash === rev(base) && uncommitted.length === 0;
  const changed = [...new Set([...diff.stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean), ...uncommitted])];
  const inScope = (f) => allowed.some((a) => (a.endsWith('/') ? f.startsWith(a) : f === a));
  const outOfScope = changed.filter((f) => !inScope(f));
  const status = reportStatus(report);
  const ok = rc.code === 0 && (lc === null || lc.code === 0) && outOfScope.length === 0 && status === 'completed';
  return {
    ok,
    worker_status: status,
    result_check: rc.json,
    line_check: lc?.json ?? null,
    out_of_scope: outOfScope,
    hash,
    ...(uncommitted.length ? { uncommitted: true } : {}),
    // Part không commit gì (chỉ kiểm chứng) không có gì để merge: ledger ghi `verified <hash>` thay cho `merged`.
    ...(ok && noCommit ? { verified: hash } : {}),
    next: ok ? (noCommit ? 'verify' : 'merge') : (status === 'blocked' ? 'blocked' : 'retry'),
  };
}

// Gốc chứa .aip/runs của repo: ledger nằm ở repo chính, kể cả khi `root` là worktree.
function mainRootOf(root) {
  const common = spawnSync('git', ['-C', root, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).stdout.trim();
  return common && path.basename(common) === '.git' ? path.dirname(common) : root;
}

const ctOf = (root, ref) => {
  const r = spawnSync('git', ['-C', root, 'log', '-1', '--format=%ct', ref, '--'], { encoding: 'utf8' });
  return r.status === 0 ? (Number(r.stdout.trim()) || 0) * 1000 : 0;
};

// Chỉ đọc. Hoạt động cuối = max(mtime ledger part, commit mới nhất của nhánh part, hoặc HEAD khi part commit thẳng lên nhánh gốc).
// HEAD có thể bị commit của chính phiên gốc làm mới: chỉ làm lỡ một lần báo im lặng, không báo nhầm.
function statusCmd(dir, staleMinutes) {
  const stale = staleMinutes === undefined ? 30 : Number(staleMinutes);
  if (!Number.isFinite(stale) || stale <= 0) throw new UsageError('--stale-minutes cần số dương');
  const parts = readPartTable(dir);
  const request = path.basename(path.resolve(dir));
  const byName = new Map(parts.map((p) => [p.part, p]));
  const now = Date.now();
  const done = new Set();
  const out = parts.map((p) => {
    const base = { part: p.part, repo: p.repo, task: null, last_activity: null, waiting_on: [], report_user: false };
    if (isMerged(p.status)) return { ...base, state: 'merged' };
    if (p.status === 'bỏ') return { ...base, state: 'bỏ' };
    if (p.status === 'chưa làm') return { ...base, state: 'chưa làm', waiting_on: p.deps.filter((d) => byName.has(d) && !isMerged(byName.get(d).status)) };
    const root = repoRoot(dir, p.repo) || path.resolve(dir);
    const file = path.join(mainRootOf(root), '.aip', 'runs', request, p.part, 'progress.md');
    let mtime = 0;
    let lines = [];
    try { mtime = fs.statSync(file).mtimeMs; lines = fs.readFileSync(file, 'utf8').split(/\r?\n/); } catch { /* chưa có ledger: chỉ còn commit để tính */ }
    const last = Math.max(mtime, ctOf(root, partBranch(dir, p.part)) || ctOf(root, 'HEAD'));
    const completed = new Set(lines.map((l) => l.match(/^Task (\d+): complete\b/)?.[1]).filter(Boolean));
    const started = lines.map((l) => l.match(/^Task (\d+): start\b/)?.[1]).filter((n) => n && !completed.has(n));
    const finished = lines.some((l) => /^Part: complete\b/.test(l));
    if (finished) done.add(p.part);
    const silent = !finished && last > 0 && now - last > stale * 60_000;
    return {
      ...base, state: silent ? 'im lặng' : 'đang làm', report_user: silent,
      task: finished || !started.length ? null : Number(started.at(-1)),
      last_activity: last > 0 ? new Date(last).toISOString() : null,
    };
  });
  const text = (p) => {
    const ago = p.last_activity ? ` (${Math.floor((now - Date.parse(p.last_activity)) / 60_000)} phút trước)` : '';
    if (p.state === 'chưa làm') return p.waiting_on.length ? `${p.part} chờ ${p.waiting_on.join(', ')}` : `${p.part} chưa làm`;
    return `${p.part} ${p.state}${done.has(p.part) ? ' xong, chờ merge' : p.task === null ? '' : ` Task ${p.task}`}${ago}`;
  };
  const open = out.filter((p) => p.state !== 'merged' && p.state !== 'bỏ');
  return { ok: true, parts: out, line: open.length ? open.map(text).join('; ') : 'mọi part đã merged hoặc bỏ' };
}

function main(argv) {
  const [cmd, ...args] = argv;
  const flag = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1]; };
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--ci' || args[i] === '--session') continue;
    if (args[i].startsWith('--')) { i++; continue; }
    positional.push(args[i]);
  }
  switch (cmd) {
    case 'plan': return planCmd(positional[0]);
    case 'next': return nextCmd(positional[0]);
    case 'brief': return briefCmd(positional[0], positional[1], args.includes('--ci'), args.includes('--session'));
    case 'status': return statusCmd(positional[0], flag('--stale-minutes'));
    case 'consume': return consumeCmd(positional[0], positional[1], positional[2], flag('--base'), flag('--line'));
    default: throw new UsageError(USAGE);
  }
}

hardenGit();
try {
  const out = main(process.argv.slice(2));
  console.log(JSON.stringify(out, null, 2));
  process.exitCode = out.ok === false ? 1 : 0;
} catch (e) {
  if (e instanceof UsageError) { console.error(e.message); process.exitCode = 2; }
  else { console.error(`dispatch.mjs: ${e.message}`); process.exitCode = 2; }
}
