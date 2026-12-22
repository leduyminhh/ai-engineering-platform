// Pin: docs/requests/2026-12-22-part-agents-cross-repo — script dùng đúng repo của part (cột Repo của Bảng part).
import { spawnSync } from 'node:child_process';

const DESIGN = (header, rows) => [
  '# Thiết kế: fixture', '', '## Bảng part', `| ${header.join(' | ')} |`, `|${header.map(() => '---').join('|')}|`,
  ...rows.map((r) => `| ${r.join(' | ')} |`), '', '## Ảnh hưởng spec', 'Không ảnh hưởng: fixture.', '',
].join('\n');
const PLAN = (files) => [
  '# Plan', '', '**Goal:** g', '', '### Task 1: x', '', '**Kind:** TOOLING', '**TDD:** có', '**Phủ AC:** AC1.1',
  '**Files:**', ...files.map((f) => `- Test: \`${f}\``), '', '- [ ] **Step 1:** x', '',
].join('\n');
const FOUR = ['Part', 'Phụ thuộc', 'Song song', 'Trạng thái'];
const REQ = '2026-12-22-fixture';

export default async function run({ ok, ctx }) {
  const { fs, path, os, pathToFileURL, CORE_DIR } = ctx;
  const scripts = path.join(CORE_DIR, 'skills', 'plan-execution', 'scripts');
  const at = (name) => path.join(scripts, name);
  const { workspaceDirs, requestRoots } = await import(pathToFileURL(at('workspace.mjs')).href);
  const { parsePartTable } = await import(pathToFileURL(path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
  if (typeof requestRoots !== 'function') { ok(false, 'AC2.2: workspace.mjs export requestRoots'); return; }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-scripts-'));
  const git = (cwd, ...args) => spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).stdout.trim();
  const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  const commit = (dir, file, text) => { write(path.join(dir, file), text); git(dir, 'add', file); git(dir, 'commit', '-q', '-m', file); return git(dir, 'rev-parse', 'HEAD'); };
  const init = (name) => {
    const dir = path.join(tmp, name);
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'fixture@example.invalid');
    git(dir, 'config', 'user.name', 'fixture');
    git(dir, 'config', 'core.autocrlf', 'false');
    commit(dir, 'README.md', `${name}\n`);
    return dir;
  };
  const real = (p) => fs.realpathSync.native(path.resolve(p));
  const same = (a, b) => real(a) === real(b);
  const cli = (name, cwd, ...args) => spawnSync(process.execPath, [at(name), ...args], { cwd, encoding: 'utf8' });
  const partDir = (repo, part) => path.join(repo, '.aip', 'runs', REQ, part);

  try {
    const api = init('api');
    const web = init('web');
    const reqDir = path.join(api, 'docs', 'requests', REQ);
    write(path.join(reqDir, 'design.md'), DESIGN([...FOUR, 'Repo'], [['01-web', '—', '—', 'chưa làm', '../web'], ['02-api', '—', '—', 'chưa làm', '—'], ['03-bad', '—', '—', 'chưa làm', '../nope']]));
    const planOf = (part) => path.join(reqDir, 'parts', part, 'plan.md');
    for (const p of ['01-web', '02-api', '03-bad']) write(planOf(p), PLAN(['test/a.test.mjs']));

    const rows = parsePartTable(fs.readFileSync(path.join(reqDir, 'design.md'), 'utf8')).rows;
    ok(rows.map((r) => r.repo).join() === '../web,.,../nope', 'AC2.2: parsePartTable đọc cột Repo, — là .');
    ok(!('repo' in parsePartTable(DESIGN(FOUR, [['01-a', '—', '—', 'chưa làm']])).rows[0]), 'AC2.2: bảng bốn cột không thêm khoá repo');

    const led = cli('ledger.mjs', api, planOf('01-web'), 'Task 1: start (base abc1234)');
    ok(led.status === 0 && fs.existsSync(path.join(partDir(web, '01-web'), 'progress.md')), `AC2.2: ledger của part Repo khác ghi vào .aip của repo part (${led.stderr})`);
    ok(!fs.existsSync(partDir(api, '01-web')), 'AC2.2: không tạo thư mục part đó trong repo chứa design');
    const brief = cli('task-brief.mjs', api, planOf('01-web'), '1');
    ok(brief.status === 0 && same(path.dirname(brief.stdout.trim()), partDir(web, '01-web')), `AC2.2: task-brief ghi cùng thư mục (${brief.stderr})`);
    ok(same(workspaceDirs(planOf('01-web'), { cwd: web }).main, web), 'AC2.2: gọi từ repo part cũng ra repo part');
    ok(same(workspaceDirs(planOf('02-api'), { cwd: web }).main, api), 'AC2.2: Repo . gọi từ repo khác vẫn ra repo chứa design');

    const wt = path.join(tmp, 'web-wt');
    git(web, 'worktree', 'add', '-q', '-b', 'worktree-fixture-p01', wt);
    const inWt = workspaceDirs(planOf('01-web'), { cwd: wt });
    ok(same(inWt.main, web) && same(inWt.top, wt), 'AC2.2: đứng ở worktree của repo part thì top là worktree đó');

    const bad = cli('ledger.mjs', api, planOf('03-bad'), 'Task 1: start (base abc1234)');
    ok(bad.status !== 0 && !fs.existsSync(partDir(api, '03-bad')), 'AC2.2: Repo không phải repo git thì lỗi, không lui về repo hiện tại');

    write(path.join(reqDir, 'design.md'), DESIGN([...FOUR, 'Repo'], [['01-web', '—', '—', 'chưa làm', '../web'], ['02-api', '—', '—', 'chưa làm', '.']]));
    const roots = requestRoots(reqDir, { cwd: api }).map(real);
    ok([api, web].every((r) => roots.includes(real(r))) && new Set(roots).size === roots.length, 'AC2.2: requestRoots gồm repo chứa design và repo của part, không trùng');

    write(path.join(reqDir, 'design.md'), DESIGN(FOUR, [['01-web', '—', '—', 'chưa làm']]));
    ok(same(workspaceDirs(planOf('01-web'), { cwd: api }).main, api), 'AC2.2: bảng không có cột Repo thì đường dẫn như cũ');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
