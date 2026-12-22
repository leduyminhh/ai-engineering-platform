// docs/requests/2026-12-22-fix-part-repo-followup — trạng thái, lời nhắc, transcript và merge khi part nằm ở repo khác.
import { spawnSync } from 'node:child_process';

const REQ = '2026-12-22-fixture';
const SLUG = 'fixture';
const DESIGN = (rows) => [
  '# Thiết kế: fixture', '', '- Trạng thái: approved', '', '## Bảng part', '| Part | Phụ thuộc | Song song | Trạng thái | Repo |',
  '|---|---|---|---|---|', ...rows.map((r) => `| ${r.join(' | ')} |`), '',
].join('\n');

export default async function run({ ok, ctx }) {
  const { fs, path, os, pathToFileURL, CORE_DIR, REPO_ROOT } = ctx;
  const load = (p) => import(pathToFileURL(p).href);
  const scripts = path.join(CORE_DIR, 'skills', 'plan-execution', 'scripts');
  const { buildStatus, countBlocked, pickRequest } = await load(path.join(REPO_ROOT, 'cli', 'lib', 'status.mjs'));
  const { evolRemind } = await load(path.join(CORE_DIR, 'hooks', 'scripts', 'evol-remind.mjs'));
  const { scan, projectDirName, main: signalsMain } = await load(path.join(scripts, 'runtime-signals.mjs'));
  const { partRepoRoots } = await load(path.join(scripts, 'workspace.mjs'));

  const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'part-repo-')));
  const git = (cwd, ...args) => spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).stdout.trim();
  const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  const commit = (dir, file, env) => {
    write(path.join(dir, file), `${file}\n`);
    git(dir, 'add', file);
    spawnSync('git', ['-C', dir, 'commit', '-q', '-m', file], { env: { ...process.env, ...env } });
  };
  // Commit nền lùi ngày để chỉ commit của part mới được tính là hoạt động mới.
  const OLD = { GIT_AUTHOR_DATE: '2020-01-01T00:00:00Z', GIT_COMMITTER_DATE: '2020-01-01T00:00:00Z' };
  const init = (name) => {
    const dir = path.join(tmp, name);
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'fixture@example.invalid');
    git(dir, 'config', 'user.name', 'fixture');
    git(dir, 'config', 'core.autocrlf', 'false');
    commit(dir, 'README.md', OLD);
    git(dir, 'checkout', '-q', '-b', `feature/${SLUG}`);
    return dir;
  };
  const pushed = (dir) => git(dir, 'update-ref', `refs/remotes/origin/feature/${SLUG}`, `refs/heads/feature/${SLUG}`);
  const ledgerOf = (repo, part) => path.join(repo, '.aip', 'runs', REQ, part, 'progress.md');
  // events.jsonl mang mốc giờ lúc ghi, nên bỏ đi để ledger thật sự cũ.
  const age = (file) => {
    const t = new Date(Date.now() - 2 * 3600_000);
    fs.utimesSync(file, t, t);
    fs.rmSync(path.join(path.dirname(file), 'events.jsonl'), { force: true });
  };

  try {
    const app = init('app');
    const api = init('api');
    const lib = init('lib');
    const reqDir = path.join(app, 'docs', 'requests', REQ);
    write(path.join(reqDir, 'design.md'), DESIGN([['01-api', '—', '—', 'đang làm', '../api'], ['02-lib', '—', '—', 'đang làm', '../lib']]));
    write(ledgerOf(app, 'root'), '# Ledger\n');
    const planOf = (part) => path.join(reqDir, 'parts', part, 'plan.md');
    const ledger = (part, line) => spawnSync(process.execPath, [path.join(scripts, 'ledger.mjs'), planOf(part), line], { cwd: app, encoding: 'utf8' });
    for (const part of ['01-api', '02-lib']) {
      write(planOf(part), '# Plan\n');
      ledger(part, 'Task 1: start (base abc1234)');
      age(ledgerOf(part === '01-api' ? api : lib, part));
    }
    // api có nhánh part; lib commit thẳng lên feature/<slug> như part tuần tự.
    git(api, 'checkout', '-q', '-b', `worktree-${SLUG}-p01`);
    commit(api, 'part.txt');
    commit(lib, 'part.txt');

    const status = () => buildStatus({ docsRoot: app, runsRoot: app, request: REQ });
    const states = () => Object.fromEntries(status().parts.map((p) => [p.id, p.state]));
    const push = () => status().gates.find((g) => g.id === 'push').done;
    ok(states()['01-api'] === 'active', `AC1.1: commit mới ở nhánh part của repo khác không bị báo im lặng (${states()['01-api']})`);
    ok(states()['02-lib'] === 'active', `AC1.1: commit mới ở feature/<slug> của repo khác không bị báo im lặng (${states()['02-lib']})`);

    pushed(app);
    ok(push() === false, 'AC1.2: repo part chưa push thì cổng push chưa đạt');
    pushed(api);
    pushed(lib);
    ok(push() === true, 'AC1.2: mọi repo đã push thì cổng push đạt');

    ledger('01-api', 'Blocked: chờ người dùng');
    ok(countBlocked(app) === 1, `AC2.3: statusline đếm part vướng ở repo khác (${countBlocked(app)})`);
    ledger('01-api', 'Unblocked: đã trả lời');

    ok(pickRequest(api) === REQ, 'AC2.1: request chưa xong vẫn là request đang chạy ở repo part');
    ledger('01-api', 'Part: complete');

    const stopIn = (repo) => {
      const marks = new Set();
      return evolRemind({ hook_event_name: 'Stop', session_id: 's1' }, {
        main: repo, roots: [repo], readdir: (p) => fs.readdirSync(p), stat: (p) => fs.statSync(p), readFile: (p) => fs.readFileSync(p, 'utf8'),
        exists: (p) => fs.existsSync(p), tmpdir: () => tmp, marker: { has: (m) => marks.has(m), set: (m) => marks.add(m) }, now: () => Date.now(), env: {},
      });
    };
    ok(stopIn(api) === null, 'AC2.2: repo phụ không nhắc evol.jsonl');

    fs.appendFileSync(ledgerOf(app, 'root'), 'Plan: complete\n');
    ok(pickRequest(api) === null, 'AC2.1: repo chứa design đã Plan: complete thì repo phụ không chọn request đó');
    ok(stopIn(app)?.systemMessage.includes(REQ), 'AC2.2: repo chứa design vẫn nhắc evol.jsonl');

    const claude = path.join(tmp, 'claude');
    const line = { type: 'user', uuid: 'u1', sessionId: 's1', timestamp: '2026-12-22T10:00:00Z', gitBranch: `feature/${SLUG}`, message: { content: 'sai rồi, làm lại' } };
    write(path.join(claude, 'projects', projectDirName(api), 's1.jsonl'), `${JSON.stringify(line)}\n`);
    const found = scan({ requestDir: reqDir, claudeDir: claude, mainRoot: app });
    ok(found.signals.length === 1, `AC3.1: scan lấy tín hiệu của phiên ở repo part (${found.signals.length})`);

    let err = '';
    const code = signalsMain(['scan', reqDir, '--claude-dir', claude, '--out', path.join(api, 'signals.json')],
      { mainRoot: app, cwdRoot: app, stdout: () => {}, stderr: (s) => { err += s; } });
    ok(code === 2 && !fs.existsSync(path.join(api, 'signals.json')), `AC3.2: --out trong repo part bị từ chối (${code} ${err.slice(0, 80)})`);

    // Repo chỉ được khai ở design.md mà chưa hề chạy part nào thì transcript của nó không được đọc.
    const other = init('other');
    write(path.join(claude, 'projects', projectDirName(other), 's2.jsonl'), `${JSON.stringify({ ...line, uuid: 'u2', sessionId: 's2' })}\n`);
    write(path.join(reqDir, 'design.md'), DESIGN([['01-api', '—', '—', 'đang làm', '../api'], ['04-other', '—', '—', 'chưa làm', '../other']]));
    const joined = scan({ requestDir: reqDir, claudeDir: claude, mainRoot: app });
    ok(joined.signals.length === 1 && joined.signals[0].sessionId === 's1', `AC3.1: scan bỏ qua repo khai ở cột Repo nhưng không có con trỏ design-repo (${joined.signals.length})`);

    // Part chưa làm, repo đã có feature/<slug>: commit của nhánh đó không phải hoạt động của part.
    const idle = buildStatus({ docsRoot: app, runsRoot: app, request: REQ }).parts.find((p) => p.id === '04-other');
    ok(idle.state === 'todo' && idle.lastActivity === null, `AC1.1: part chưa làm ở repo khác không có hoạt động cuối (${idle.lastActivity})`);

    write(ledgerOf(other, '04-other'), '# Ledger\n');
    age(ledgerOf(other, '04-other'));
    commit(other, 'sibling.txt');
    const unstarted = buildStatus({ docsRoot: app, runsRoot: app, request: REQ }).parts.find((p) => p.id === '04-other');
    ok(Date.now() - Date.parse(unstarted.lastActivity) > 3600_000, `AC1.1: part chưa start task không nhận commit của nhánh dùng chung (${unstarted.lastActivity})`);

    const logCalls = [];
    const spy = (args, cwd) => {
      if (args[0] === 'log') logCalls.push(args);
      return spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).stdout.trim();
    };
    buildStatus({ docsRoot: app, runsRoot: app, request: REQ, git: spy });
    ok(logCalls.length > 0 && logCalls.every((a) => a.includes('--no-show-signature')), `git log ở repo khai trong design.md không chạy kiểm chữ ký theo cấu hình repo đó (${logCalls.length})`);

    const asked = [];
    write(path.join(reqDir, 'design.md'), DESIGN([['01-api', '—', '—', 'đang làm', '//host.invalid/share']]));
    partRepoRoots(reqDir, { git: (args, cwd) => { asked.push(cwd); return args.includes('--show-toplevel') ? app : path.join(app, '.git'); } });
    ok(!asked.some((d) => /host\.invalid/.test(d)), 'đường UNC ở cột Repo không được đưa vào git');

    // countBlocked không gọi git nên tự quy thư mục con và worktree của repo part về repo chính, như workspace.mjs.
    git(api, 'worktree', 'add', '-q', path.join(tmp, 'api-wt'), '-b', 'side');
    fs.mkdirSync(path.join(lib, 'packages', 'x'), { recursive: true });
    write(path.join(reqDir, 'design.md'), DESIGN([['01-api', '—', '—', 'đang làm', '../api-wt'], ['02-lib', '—', '—', 'đang làm', '../lib/packages/x']]));
    write(path.join(app, '.aip', 'runs', REQ, 'root', 'progress.md'), '# Ledger\n');
    ledger('01-api', 'Blocked: a');
    ledger('02-lib', 'Blocked: b');
    ok(countBlocked(app) === 2, `AC2.3: statusline đếm part vướng khi Repo là worktree hoặc thư mục con (${countBlocked(app)})`);

    // Phiên mở ở worktree khai trong cột Repo, ngoài gốc repo chính.
    write(path.join(claude, 'projects', projectDirName(path.join(tmp, 'api-wt')), 's3.jsonl'), `${JSON.stringify({ ...line, uuid: 'u3', sessionId: 's3' })}\n`);
    const inWorktree = scan({ requestDir: reqDir, claudeDir: claude, mainRoot: app }).signals;
    ok(inWorktree.some((s) => s.sessionId === 's3'), `AC3.1: scan lấy tín hiệu của phiên ở worktree khai trong cột Repo (${inWorktree.map((s) => s.sessionId)})`);

    // Repo design đang ở worktree sâu hơn: đường dẫn ra ngoài repo tính từ checkout chính, như buildStatus.
    const deep = path.join(tmp, 'deep', 'er', 'wt');
    git(app, 'worktree', 'add', '-q', deep, '-b', 'side-app');
    write(path.join(deep, 'docs', 'requests', REQ, 'design.md'), DESIGN([['01-api', '—', '—', 'đang làm', '../api']]));
    ok(countBlocked(app, deep) === 1, `AC2.3: statusline đếm part vướng khi repo design là worktree (${countBlocked(app, deep)})`);
    git(app, 'worktree', 'remove', '--force', deep);

    // design.md ở thư mục gom repo (ngoài git): con trỏ về thư mục chứa docs/, nơi ledger root được ghi.
    const group = path.join(tmp, 'group');
    const web = init(path.join('group', 'web'));
    const groupReq = path.join(group, 'docs', 'requests', REQ);
    write(path.join(groupReq, 'design.md'), DESIGN([['01-web', '—', '—', 'đang làm', 'web']]));
    write(path.join(groupReq, 'parts', '01-web', 'plan.md'), '# Plan\n');
    spawnSync(process.execPath, [path.join(scripts, 'ledger.mjs'), path.join(groupReq, 'parts', '01-web', 'plan.md'), 'Task 1: start (base abc1234)'], { cwd: group, encoding: 'utf8' });
    ok(pickRequest(web) === REQ, 'AC2.1: design.md ngoài repo git, request chưa xong vẫn đang chạy ở repo part');
    write(path.join(group, '.aip', 'runs', REQ, 'root', 'progress.md'), '# Ledger\nPlan: complete\n');
    ok(pickRequest(web) === null, 'AC2.1: design.md ngoài repo git đã Plan: complete thì repo part không chọn request đó');

    write(path.join(reqDir, 'design.md'), DESIGN([['01-api', '—', '—', 'đang làm', '../api'], ['03-gone', '—', '—', 'đang làm', '../gone']]));
    let safe = true;
    try { status(); countBlocked(app); scan({ requestDir: reqDir, claudeDir: claude, mainRoot: app }); } catch { safe = false; }
    ok(safe, 'AC3.1: repo khai ở cột Repo không tồn tại thì status, statusline và scan vẫn chạy');

    fs.renameSync(app, path.join(tmp, 'app-moved'));
    ok(pickRequest(api) === REQ, 'AC2.1: con trỏ về repo đã dời thì giữ hành vi cũ');

    const read = (p) => fs.readFileSync(path.join(REPO_ROOT, p), 'utf8').replace(/\r\n/g, '\n');
    const section = (text, title) => (text.match(new RegExp(`^## ${title}\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm')) ?? [])[1] ?? '';
    const fin = read('core/skills/plan-execution/references/finish.md');
    const multi = section(fin, 'Nhiều repo');
    ok(multi.includes('git -C <repo> commit --no-edit') && multi.includes('git -C <repo> merge --abort') && /không revert/.test(multi),
      'AC4.1: "Nhiều repo" nêu hai lệnh xử lý merge dở khi commit lỗi ở pha hai, không revert');
    ok(/Chạy lại sau pha hai dở/.test(multi), 'AC4.1: "Nhiều repo" nêu cách chạy lại khi có repo đã commit merge');
    const local = section(fin, 'Merge local theo khoá');
    const at = local.indexOf('git rev-parse -q --verify MERGE_HEAD');
    ok(at !== -1 && at < local.indexOf('git checkout <nhánh gốc>') && /có sẵn/.test(local),
      'AC4.2: "Merge local theo khoá" kiểm MERGE_HEAD có sẵn trước checkout');
    const mirrors = ['workflows/feature/references/finish-branch.md', 'workflows/feature/references/checkpoints.md',
      'workflows/feature/references/error-matrix.md', 'docs/specs/workflows/spec.md'];
    const missing = mirrors.filter((p) => !/`MERGE_HEAD` có sẵn/.test(read(p)));
    ok(missing.length === 0, `AC4.2: bản chép quy tắc merge nêu MERGE_HEAD có sẵn${missing.length ? ` (thiếu ở: ${missing.join(', ')})` : ''}`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
