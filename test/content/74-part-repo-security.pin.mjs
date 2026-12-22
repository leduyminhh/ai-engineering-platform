// Pin: docs/requests/2026-12-22-part-repo-security — repo bare nhúng không chạy được lệnh, đường dẫn do tài liệu ghi không ra ngoài repo.
import { spawnSync } from 'node:child_process';

const REQ = '2026-12-22-fixture';
const DESIGN = (repo, extra = 'Không ảnh hưởng: fixture.') => [
  '# Thiết kế: fixture', '', '## Bảng part', '| Part | Phụ thuộc | Song song | Trạng thái | Repo |', '|---|---|---|---|---|',
  ...(repo ? [`| 01-a | — | — | đang làm | ${repo} |`] : []), '', '## Ảnh hưởng spec', extra, '',
  '## Tiêu chí chấp nhận', '', '- **AC1.1** Given a When b Then c', '',
].join('\n');
const PLAN = (testPath) => ['# Plan', '', '**Goal:** g', '', '### Task 1: x', '', '**Kind:** TOOLING', '**TDD:** có', '**Phủ AC:** AC1.1', '**Files:**', `- Test: \`${testPath}\``, '', '- [ ] **Step 1:** x', ''].join('\n');

export default async function run({ ok, ctx }) {
  const { fs, path, os, pathToFileURL, CORE_DIR } = ctx;
  const planScripts = path.join(CORE_DIR, 'skills', 'plan-execution', 'scripts');
  const checkScript = path.join(CORE_DIR, 'skills', 'artifact-templates', 'scripts', 'check-request.mjs');
  const aip = path.join(CORE_DIR, '..', 'cli', 'index.mjs');

  const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'repo-sec-')));
  const fwd = (p) => p.replace(/\\/g, '/');
  const git = (cwd, ...args) => spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).stdout.trim();
  const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  const init = (dir) => {
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q', '-b', 'master');
    git(dir, 'config', 'user.email', 'fixture@example.invalid');
    git(dir, 'config', 'user.name', 'fixture');
    git(dir, 'config', 'core.autocrlf', 'false');
    return dir;
  };
  const commitAll = (dir) => { git(dir, 'add', '-A'); git(dir, 'commit', '-q', '-m', 'x'); };
  const node = (args, cwd) => spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });
  const marker = path.join(tmp, 'PWNED');
  // Repo bare commit được như file thường; lệnh trong config chỉ tạo file đánh dấu.
  const embed = (root, dir) => {
    const seed = path.join(tmp, 'seed');
    if (!fs.existsSync(seed)) { init(seed); write(path.join(seed, 'test/a.test.mjs'), '// AC1.1\n'); commitAll(seed); }
    fs.cpSync(path.join(seed, '.git'), path.join(root, dir), { recursive: true });
    write(path.join(root, dir, 'config'), `[core]\n\trepositoryformatversion = 0\n\tbare = false\n\tworktree = .\n\tfsmonitor = "echo x > '${fwd(marker)}' #"\n`);
    write(path.join(root, dir, 'test/a.test.mjs'), '// AC1.1\n');
  };
  const reqOf = (root) => path.join(root, 'docs', 'requests', REQ);
  const setup = (root, repo, testPath = 'test/a.test.mjs', extra) => {
    fs.rmSync(reqOf(root), { recursive: true, force: true });
    write(path.join(reqOf(root), 'design.md'), DESIGN(repo, extra));
    if (repo) write(path.join(reqOf(root), 'parts', '01-a', 'plan.md'), PLAN(testPath));
    else write(path.join(reqOf(root), 'plan.md'), PLAN(testPath));
  };
  const check = (cwd, ...args) => node([checkScript, ...args], cwd);
  const dispatch = (cwd, ...args) => node([path.join(planScripts, 'dispatch.mjs'), ...args], cwd);
  const ran = () => { const hit = fs.existsSync(marker); fs.rmSync(marker, { force: true }); return hit; };

  try {
    const app = init(path.join(tmp, 'app'));
    embed(app, 'vendor/evil');
    write(path.join(app, 'packages/web/test/a.test.mjs'), '// AC1.1\n');
    commitAll(app);
    write(path.join(tmp, 'report.md'), 'status: completed\n');
    fs.rmSync(marker, { force: true });

    setup(app, 'vendor/evil');
    check(app, reqOf(app), '--base', 'master');
    ok(!ran(), 'AC1.1: check-request.mjs --base không chạy lệnh của repo bare nhúng ở cột Repo');
    dispatch(app, 'consume', reqOf(app), '01-a', path.join(tmp, 'report.md'), '--base', 'master');
    ok(!ran(), 'AC1.1: dispatch.mjs consume không chạy lệnh của repo bare nhúng ở cột Repo');
    // Git cũ không có safe.bareRepository: cột Repo phải tự quy về repo có .git, không gọi git trong thư mục nhúng.
    const brief = dispatch(app, 'brief', reqOf(app), '01-a', '--session');
    ok(brief.status === 2 && /không phải repo git/.test(brief.stderr) && !ran(), `AC1.1: Repo trỏ repo bare nhúng bị từ chối, không quy ngầm về repo cha (${brief.stdout}${brief.stderr})`);

    setup(app, 'packages/web');
    const sub = dispatch(app, 'brief', reqOf(app), '01-a', '--session');
    ok(sub.status === 0 && path.resolve(JSON.parse(sub.stdout).cwd) === path.resolve(app), `AC1.3: Repo là thư mục con của repo thật vẫn dùng được (${sub.stderr})`);
    ran();

    const mono = init(path.join(tmp, 'mono'));
    write(path.join(mono, 'README.md'), 'x\n');
    commitAll(mono);
    git(mono, 'init', '-q', '--bare', path.join(mono, 'other'));
    // app là repo riêng nên '../other' ra khỏi nó và trỏ đúng repo bare trong repo cha.
    init(path.join(mono, 'app'));
    setup(path.join(mono, 'app'), '../other');
    const sibling = dispatch(mono, 'brief', reqOf(path.join(mono, 'app')), '01-a', '--session');
    ok(sibling.status === 2 && /không phải repo git/.test(sibling.stderr), `AC1.3: Repo là repo bare cạnh bên vẫn bị từ chối (${sibling.stdout}${sibling.stderr})`);

    // Repo nhúng dạng HEAD + commondir cũng là thư mục git, không được quy về repo cha.
    write(path.join(app, 'vendor/linked/HEAD'), 'ref: refs/heads/master\n');
    write(path.join(app, 'vendor/linked/commondir'), '../common\n');
    setup(app, 'vendor/linked');
    const linkedDir = dispatch(app, 'brief', reqOf(app), '01-a', '--session');
    ok(linkedDir.status === 2 && /không phải repo git/.test(linkedDir.stderr), `AC1.1: thư mục git dạng commondir bị từ chối (${linkedDir.stdout}${linkedDir.stderr})`);

    // Thư mục thường ngoài mọi repo: aip status giữ trạng thái đọc từ ledger như trước.
    const solo = init(path.join(tmp, 'solo'));
    fs.mkdirSync(path.join(tmp, 'plain'), { recursive: true });
    setup(solo, '../plain');
    write(path.join(solo, '.aip', 'runs', REQ, '01-a', 'progress.md'), 'Task 1: start (base abc1234)\nPart: complete\n');
    const st = node([aip, 'status', REQ], solo);
    ok(st.status === 0 && !/không rõ|không phải repo git/.test(st.stdout), `AC1.3: Repo là thư mục thường không đổi trạng thái part thành không rõ (${st.stdout}${st.stderr})`);

    // AC1.2: autonomy.mjs hỏi git ngay trong .claude/.
    const gated = init(path.join(tmp, 'gated'));
    embed(gated, '.claude');
    write(path.join(gated, '.claude', 'aip-gate.json'), `${JSON.stringify({ autonomy: { planRunner: 'inline', partRunner: 'inline', mergeLocal: true } })}\n`);
    write(path.join(gated, 'README.md'), 'x\n');
    commitAll(gated);
    fs.rmSync(marker, { force: true });
    node([path.join(planScripts, 'autonomy.mjs')], gated);
    ok(!ran(), 'AC1.2: autonomy.mjs không chạy lệnh của repo bare nhúng ở .claude/');

    // AC1.2: repo bare nhúng ở docs/, không cần cột Repo.
    const docsApp = init(path.join(tmp, 'docs-app'));
    embed(docsApp, 'docs');
    write(path.join(docsApp, 'README.md'), 'x\n');
    setup(docsApp, null);
    commitAll(docsApp);
    fs.rmSync(marker, { force: true });
    const req = reqOf(docsApp);
    const planFile = path.join(req, 'plan.md');
    for (const [name, args, cwd] of [
      ['check-request.mjs --base', [checkScript, req, '--base', 'master'], docsApp],
      ['evol.mjs measure', [path.join(planScripts, 'evol.mjs'), 'measure', req], docsApp],
      ['ledger.mjs', [path.join(planScripts, 'ledger.mjs'), planFile, 'x'], req],
      ['task-brief.mjs', [path.join(planScripts, 'task-brief.mjs'), planFile, '1'], req],
      ['review-package.mjs', [path.join(planScripts, 'review-package.mjs'), 'HEAD', 'HEAD', planFile], req],
      ['aip status', [aip, 'status', REQ], req],
    ]) {
      node(args, cwd);
      ok(!ran(), `AC1.2: ${name} không chạy lệnh của repo bare nhúng ở docs/`);
    }

    // AC2.x: ghi lại mọi stat/exists tới đường dẫn ngoài repo bằng một preload.
    const clean = init(path.join(tmp, 'clean'));
    write(path.join(clean, 'test/a.test.mjs'), '// AC1.1\n');
    write(path.join(tmp, 'outside', 'secret.test.mjs'), '// AC1.1\n');
    commitAll(clean);
    const probe = path.join(tmp, 'probe.mjs');
    write(probe, "import fs from 'node:fs';\nimport { syncBuiltinESMExports } from 'node:module';\nfor (const name of ['statSync', 'existsSync']) {\n  const real = fs[name];\n  fs[name] = (p, ...a) => { if (/secret|aip-no-share/.test(String(p))) console.error('TOUCH ' + p); return real(p, ...a); };\n}\nsyncBuiltinESMExports();\n");
    const probed = () => node(['--import', pathToFileURL(probe).href, checkScript, reqOf(clean)], clean);
    for (const [label, p] of [
      ['tuyệt đối', fwd(path.join(tmp, 'outside', 'secret.test.mjs'))],
      ['UNC', '//localhost/aip-no-share/x.test.mjs'],
      ['UNC gạch ngược', '\\\\localhost\\aip-no-share\\x.test.mjs'],
      ['../ ra ngoài repo', '../outside/secret.test.mjs'],
    ]) {
      setup(clean, null, p);
      const r = probed();
      ok(!r.stderr.includes('TOUCH ') && /\[W9\][^\n]*ngoài repo/.test(r.stdout), `AC2.1: đường dẫn test ${label} không bị chạm, có W9 (${r.stdout}${r.stderr})`);
    }
    setup(clean, null);
    ok(!/\[W[79]\]/.test(probed().stdout), 'AC2.2: đường dẫn test trong repo vẫn được đọc');
    setup(clean, null, 'test/missing.test.mjs');
    const override = check(clean, reqOf(clean), '--tests', path.join(tmp, 'outside', 'secret.test.mjs'));
    ok(override.status === 0 && !/\[W7\]/.test(override.stdout), `AC2.2: --tests do người dùng gõ vẫn đọc được file ngoài repo (${override.stdout}${override.stderr})`);

    // AC2.3: link trong spec sống.
    const spec = (href) => `# Spec\n\n## Yêu cầu\n\n- **R1** x [nguồn](${href})\n`;
    setup(clean, null, 'test/a.test.mjs', '- cap: thêm R1');
    write(path.join(clean, 'docs/specs/cap/spec.md'), spec('//localhost/aip-no-share/x.md'));
    const linked = probed();
    ok(!linked.stderr.includes('TOUCH ') && /\[W14\][^\n]*ngoài repo/.test(linked.stdout), `AC2.3: link UNC trong spec không bị chạm, có W14 (${linked.stdout}${linked.stderr})`);
    write(path.join(clean, 'docs/specs/cap/spec.md'), spec('C:/aip-no-share/x.md'));
    ok(/\[W14\][^\n]*ngoài repo/.test(probed().stdout), 'AC2.3: link ổ đĩa trong spec có W14');
    write(path.join(clean, 'docs/specs/cap/spec.md'), spec('../../../test/a.test.mjs'));
    ok(!/ngoài repo|không tồn tại/.test(probed().stdout), 'AC2.3: link tương đối trong repo vẫn hợp lệ');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
