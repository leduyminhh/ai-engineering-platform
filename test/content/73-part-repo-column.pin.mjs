// Pin: docs/requests/2026-12-22-part-repo-column — cách đọc cột Repo của Bảng part (worktree, part bỏ, đường dẫn tuyệt đối, ưu tiên ledger, base theo repo).
import { spawnSync } from 'node:child_process';

const HEADER = ['Part', 'Phụ thuộc', 'Song song', 'Trạng thái', 'Repo'];
const DESIGN = (rows) => [
  '# Thiết kế: fixture', '', '## Bảng part', `| ${HEADER.join(' | ')} |`, `|${HEADER.map(() => '---').join('|')}|`,
  ...rows.map((r) => `| ${r.join(' | ')} |`), '', '## Ảnh hưởng spec', 'Không ảnh hưởng: fixture.', '',
  '## Tiêu chí chấp nhận', '', '- **AC1.1** Given a When b Then c', '',
].join('\n');
const PLAN = [
  '# Plan', '', '**Goal:** g', '', '### Task 1: x', '', '**Kind:** TOOLING', '**TDD:** có', '**Phủ AC:** AC1.1',
  '**Files:**', '- Test: `test/a.test.mjs`', '', '- [ ] **Step 1:** x', '',
].join('\n');
const REQ = '2026-12-22-fixture';
const START = 'Task 1: start (base abc1234)';

export default async function run({ ok, ctx }) {
  const { fs, path, os, CORE_DIR } = ctx;
  const planScripts = path.join(CORE_DIR, 'skills', 'plan-execution', 'scripts');
  const tplScripts = path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts');
  const aip = path.join(CORE_DIR, '..', 'cli', 'index.mjs');

  const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'repo-col-')));
  const git = (cwd, ...args) => spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).stdout.trim();
  const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  const commit = (dir, file, text) => { write(path.join(dir, file), text); git(dir, 'add', file); git(dir, 'commit', '-q', '-m', file); return git(dir, 'rev-parse', 'HEAD'); };
  const init = (dir) => {
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'fixture@example.invalid');
    git(dir, 'config', 'user.name', 'fixture');
    git(dir, 'config', 'core.autocrlf', 'false');
    commit(dir, 'README.md', 'x\n');
    return dir;
  };
  const node = (script, cwd, ...args) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
  const ledger = (cwd, ...args) => node(path.join(planScripts, 'ledger.mjs'), cwd, ...args);
  const dispatch = (cwd, reqDir) => node(path.join(planScripts, 'dispatch.mjs'), cwd, 'status', reqDir);
  const evol = (cwd, reqDir) => node(path.join(planScripts, 'evol.mjs'), cwd, 'measure', reqDir);
  const check = (cwd, ...args) => node(path.join(tplScripts, 'check-request.mjs'), cwd, ...args);
  const status = (cwd) => node(aip, cwd, 'status', REQ);
  const reqOf = (root) => path.join(root, 'docs', 'requests', REQ);
  const planOf = (root, part) => path.join(reqOf(root), 'parts', part, 'plan.md');
  const runDir = (repo, part) => path.join(repo, '.aip', 'runs', REQ, part);
  const setup = (root, rows) => {
    fs.rmSync(reqOf(root), { recursive: true, force: true });
    write(path.join(reqOf(root), 'design.md'), DESIGN(rows));
    for (const r of rows) write(planOf(root, r[0]), PLAN);
  };
  const clean = (...repos) => { for (const r of repos) fs.rmSync(path.join(r, '.aip'), { recursive: true, force: true }); };
  const row = (part, repo, state = 'đang làm', group = '—') => [part, '—', group, state, repo];

  try {
    const api = init(path.join(tmp, 'api'));
    const web = init(path.join(tmp, 'web'));
    const old = init(path.join(tmp, 'old'));
    const atStart = git(web, 'rev-parse', 'HEAD');
    git(web, 'tag', 'before-test');
    commit(web, 'test/a.test.mjs', '// AC1.1 của request trước\n');

    // AC1.1: request nằm trong worktree của repo design.
    const wt = path.join(tmp, 'deep', 'nest', 'api-wt');
    git(api, 'worktree', 'add', '-q', '-b', 'feature/fixture', wt);
    setup(wt, [row('01-web', '../web')]);
    const led = ledger(wt, planOf(wt, '01-web'), START);
    ok(led.status === 0 && fs.existsSync(path.join(runDir(web, '01-web'), 'progress.md')), `AC1.1: ledger.mjs từ worktree ghi vào repo web cạnh checkout chính (${led.stderr})`);
    const chk = check(wt, reqOf(wt));
    ok(chk.status === 0 && !/\[W9\]/.test(chk.stdout), `AC1.1: check-request.mjs từ worktree tìm file test ở repo web (${chk.stdout}${chk.stderr})`);
    const dsp = dispatch(wt, reqOf(wt));
    ok(dsp.status === 0, `AC1.1: dispatch.mjs status từ worktree (${dsp.stderr})`);
    const st = status(wt);
    ok(st.status === 0 && /01-web/.test(st.stdout) && !/không rõ/.test(st.stdout), `AC1.1: aip status từ worktree thấy repo web (${st.stdout}${st.stderr})`);

    const inner = init(path.join(wt, 'vendor', 'lib'));
    setup(wt, [row('02-lib', 'vendor/lib')]);
    const ledIn = ledger(wt, planOf(wt, '02-lib'), START);
    ok(ledIn.status === 0 && fs.existsSync(path.join(runDir(inner, '02-lib'), 'progress.md')), `AC1.1: Repo trỏ vào trong repo design vẫn tính từ worktree đang đứng (${ledIn.stderr})`);

    // AC1.2: part bỏ trỏ repo không có.
    clean(api, web, old);
    setup(api, [row('01-web', '../web'), row('02-gone', '../gone', 'bỏ'), row('03-old', '../old', 'bỏ')]);
    for (const line of ['Ruling: chọn A — vì B — chi phí C', 'minor (deferred): đổi tên — task 1', 'Sự cố: a — b — c']) ledger(api, planOf(api, '01-web'), line);
    write(path.join(runDir(old, '03-old'), 'progress.md'), 'Ruling: giữ của part bỏ — vì B — chi phí C\n');
    for (const [flag, want] of [['--rulings', 'chọn A'], ['--minors', 'đổi tên'], ['--incidents', 'Sự cố: a']]) {
      const r = ledger(api, reqOf(api), flag);
      ok(r.status === 0 && r.stdout.includes(want), `AC1.2: ${flag} chạy được khi part bỏ trỏ repo thiếu (${r.stdout}${r.stderr})`);
    }
    ok(ledger(api, reqOf(api), '--rulings').stdout.includes('giữ của part bỏ'), 'AC1.2: part bỏ còn repo thì vẫn đọc ledger');
    const ev = evol(api, reqOf(api));
    ok(ev.status === 0 && ev.stdout.includes('"part":"01-web"'), `AC1.2: evol measure chạy được khi part bỏ trỏ repo thiếu (${ev.stderr})`);
    const chkDrop = check(api, reqOf(api));
    ok(chkDrop.status === 0 && !/02-gone\/plan\.md:\d+ \[W9\]/.test(chkDrop.stdout), `AC1.2: check-request.mjs bỏ qua file test của part bỏ thiếu repo (${chkDrop.stdout}${chkDrop.stderr})`);

    // AC1.3: đường dẫn tuyệt đối và UNC.
    for (const repo of [web.replace(/\\/g, '/'), '//localhost/no-such-share/x', '\\\\localhost\\no-such-share\\x', 'C:web']) {
      clean(api, web);
      setup(api, [row('01-web', repo)]);
      const l = ledger(api, planOf(api, '01-web'), START);
      ok(l.status !== 0 && l.stderr.includes('tương đối') && !fs.existsSync(path.join(web, '.aip')) && !fs.existsSync(runDir(api, '01-web')), `AC1.3: ledger.mjs từ chối Repo ${repo} (${l.status} ${l.stderr})`);
      const d = dispatch(api, reqOf(api));
      ok(d.status === 2 && d.stderr.includes('tương đối'), `AC1.3: dispatch.mjs từ chối Repo ${repo} (${d.status} ${d.stderr})`);
      const c = check(api, reqOf(api));
      ok(c.status === 2 && c.stderr.includes('tương đối'), `AC1.3: check-request.mjs từ chối Repo ${repo} (${c.status} ${c.stderr})`);
      const s = status(api);
      ok(s.status === 0 && s.stdout.includes('không rõ') && s.stdout.includes('tương đối'), `AC1.3: aip status báo không rõ với Repo ${repo} (${s.stdout}${s.stderr})`);
    }

    clean(api, web);
    setup(api, [row('01-web', web.replace(/\\/g, '/'))]);
    write(path.join(runDir(api, '01-web'), 'progress.md'), `${START}\n`);
    const withLedger = status(api);
    ok(withLedger.stdout.includes('tương đối'), `AC1.3: aip status vẫn báo lỗi Repo khi part đã có ledger (${withLedger.stdout})`);
    write(path.join(runDir(api, '01-web'), 'progress.md'), `${START}\nBlocked: chờ khoá API\n`);
    const whileBlocked = status(api).stdout;
    ok(whileBlocked.includes('tương đối') && whileBlocked.includes('chờ khoá API'), `AC1.3: lỗi Repo không bị dòng Blocked che (${whileBlocked})`);

    // Gốc "/" hay "\\" không được cắt dấu gạch thành ".".
    for (const repo of ['/', '//', '\\\\']) {
      setup(api, [row('01-web', repo)]);
      const d = dispatch(api, reqOf(api));
      const c = check(api, reqOf(api));
      ok(d.status === 2 && d.stderr.includes('tương đối') && c.status === 2 && c.stderr.includes('tương đối'), `AC1.3: Repo ${repo} bị từ chối (${d.status}/${c.status} ${d.stderr}${c.stderr})`);
    }

    // Part chưa làm cũng bị từ chối, không đợi tới lúc brief.
    setup(api, [row('01-web', web.replace(/\\/g, '/'), 'chưa làm')]);
    const early = dispatch(api, reqOf(api));
    ok(early.status === 2 && early.stderr.includes('tương đối'), `AC1.3: dispatch.mjs từ chối Repo tuyệt đối ở part chưa làm (${early.status} ${early.stdout}${early.stderr})`);
    fs.rmSync(path.join(reqOf(api), 'parts'), { recursive: true });
    const noPlan = check(api, reqOf(api));
    ok(noPlan.status === 2 && noPlan.stderr.includes('tương đối'), `AC1.3: check-request.mjs từ chối Repo tuyệt đối ở part chưa có plan (${noPlan.status} ${noPlan.stderr})`);

    // design.md ngoài repo git (thư mục gom nhiều repo): Repo tính từ thư mục chứa docs/.
    const umb = path.join(tmp, 'umb');
    init(path.join(umb, 'web'));
    setup(umb, [row('01-web', 'web')]);
    const noGit = dispatch(umb, reqOf(umb));
    ok(noGit.status === 0, `AC1.1: dispatch.mjs status khi design.md ngoài repo git (${noGit.stderr})`);
    ok(!/không rõ/.test(status(umb).stdout), 'AC1.1: aip status khi design.md ngoài repo git vẫn thấy repo part');
    commit(path.join(umb, 'web'), 'test/a.test.mjs', '// AC1.1 cũ\n');
    ledger(umb, reqOf(umb), `Repo web: base master ${git(path.join(umb, 'web'), 'rev-parse', 'HEAD')}`);
    ledger(umb, planOf(umb, '01-web'), START);
    const umbBase = check(umb, reqOf(umb), '--base', 'no-such-ref').stdout;
    ok(/\[W7\] AC1\.1 chưa có test/.test(umbBase), `AC1.6: ngoài repo git vẫn đọc dòng base ở ledger root (${umbBase})`);
    const umbEvol = evol(umb, reqOf(umb));
    ok(umbEvol.stdout.split('\n').filter(Boolean).some((l) => !('part' in JSON.parse(l))), `AC1.2: evol measure ngoài repo git vẫn đếm ledger root (${umbEvol.stdout}${umbEvol.stderr})`);

    // Bare + worktree: không có checkout chính, giữ toplevel đang đứng.
    const bare = path.join(tmp, 'proj', '.git');
    git(tmp, 'clone', '-q', '--bare', api, bare);
    const bareWt = path.join(tmp, 'proj', 'main');
    git(bare, 'worktree', 'add', '-q', '-b', 'bare-fixture', bareWt);
    setup(bareWt, [row('01-web', '../../web')]);
    const inBare = dispatch(bareWt, reqOf(bareWt));
    ok(inBare.status === 0, `AC1.1: repo bare + worktree tính Repo từ worktree đang đứng (${inBare.stderr})`);
    ledger(bareWt, reqOf(bareWt), `Repo ../../web: base master ${git(web, 'rev-parse', 'HEAD')}`);
    const bareBase = check(bareWt, reqOf(bareWt), '--base', 'only-in-api').stdout;
    ok(/\[W7\] AC1\.1 chưa có test/.test(bareBase), `AC1.6: repo bare đọc đúng ledger root nơi ledger.mjs ghi (${bareBase})`);

    // AC1.4: `-` là repo hiện tại.
    setup(api, [row('01-web', '-', 'chưa làm', 'A'), row('02-api', '.', 'chưa làm', 'A')]);
    const par = node(path.join(tplScripts, 'check-partition.mjs'), api, reqOf(api));
    ok(/\[P1\]/.test(par.stdout), `AC1.4: check-partition.mjs coi Repo - là . (${par.stdout}${par.stderr})`);

    // AC1.5: ledger của một part ở hai gốc thì lấy repo khai.
    clean(api, web);
    setup(api, [row('01-web', '../web')]);
    write(path.join(runDir(api, '01-web'), 'progress.md'), `${START}\n`);
    write(path.join(runDir(web, '01-web'), 'progress.md'), `${START}\nTask 1: complete (commits aaaaaaa..bbbbbbb, review clean)\n`);
    const both = evol(api, reqOf(api));
    const measured = both.stdout.split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((l) => l.part === '01-web');
    ok(measured?.tasks === 1, `AC1.5: evol measure lấy ledger ở repo khai (${both.stdout}${both.stderr})`);

    // AC1.6, AC1.7: base theo từng repo.
    clean(api, web);
    git(api, 'branch', 'only-in-api');
    const base = git(web, 'rev-parse', 'HEAD');
    const noBase = check(api, reqOf(api), '--base', 'only-in-api').stdout;
    ok(/\[W7\][^\n]*\.\.\/web[^\n]*base/.test(noBase), `AC1.7: repo part không có base thì có cảnh báo W7 (${noBase})`);
    // Part đầu của repo không viết test không được che cảnh báo của part sau cùng repo.
    setup(api, [row('01-docs', '../web'), row('02-web', '../web')]);
    write(planOf(api, '01-docs'), PLAN.replace('**Goal:** g', '**Goal:** g\n**Kiểm thử:** không viết test — tài liệu'));
    const second = check(api, reqOf(api), '--base', 'only-in-api').stdout;
    ok(/\[W7\][^\n]*\.\.\/web[^\n]*base/.test(second), `AC1.7: part không viết test đứng trước không che cảnh báo (${second})`);
    setup(api, [row('01-web', '../web')]);
    const known = check(api, reqOf(api), '--base', 'before-test').stdout;
    ok(!/\[W7\]/.test(known), `AC1.7: ref có ở repo part thì so theo ref đó, không cảnh báo (${known})`);
    write(path.join(runDir(api, 'root'), 'progress.md'), `Repo ../web/: base master ${atStart}\nRepo ../web: base master ${base}\n`);
    for (const ref of ['only-in-api', 'before-test']) {
      const out = check(api, reqOf(api), '--base', ref).stdout;
      ok(/\[W7\] AC1\.1 chưa có test/.test(out), `AC1.6: dòng base trong ledger root thắng --base ${ref} (${out})`);
    }
    const fromWt = (() => { setup(wt, [row('01-web', '../web')]); return check(wt, reqOf(wt), '--base', 'only-in-api').stdout; })();
    ok(/\[W7\] AC1\.1 chưa có test/.test(fromWt), `AC1.6: từ worktree vẫn đọc ledger root ở checkout chính (${fromWt})`);
    commit(web, 'test/a.test.mjs', '// AC1.1 của request trước\n// AC1.1 mới\n');
    const added = check(api, reqOf(api), '--base', 'only-in-api').stdout;
    ok(!/\[W7\]/.test(added), `AC1.6: dòng test thêm sau base vẫn phủ AC (${added})`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
