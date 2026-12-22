// Pin: docs/requests/2026-12-22-hook-gate-bare-repo — repo bare nhúng không chạy được lệnh qua hook, không làm gate đã commit được tin; tên part không thành đường dẫn.
import { spawnSync } from 'node:child_process';

const REQ = '2026-12-22-fixture';

export default async function run({ ok, ctx }) {
  const { fs, path, os, pathToFileURL, CORE_DIR } = ctx;
  const hooks = path.join(CORE_DIR, 'hooks', 'scripts');
  const load = (name) => import(pathToFileURL(path.join(hooks, name)).href);
  const { gateTracked, locateGate, resolveLayered } = await load('gate-file.mjs');

  const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'hook-bare-')));
  const fwd = (p) => p.replace(/\\/g, '/');
  const home = path.join(tmp, 'home');
  fs.mkdirSync(home);
  const env = { ...process.env, HOME: home, USERPROFILE: home, GIT_CONFIG_NOSYSTEM: '1' };
  const git = (cwd, args, input) => spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env, input }).stdout.trim();
  const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  const init = (dir) => {
    fs.mkdirSync(dir, { recursive: true });
    git(dir, ['init', '-q', '-b', 'master']);
    git(dir, ['config', 'user.email', 'fixture@example.invalid']);
    git(dir, ['config', 'user.name', 'fixture']);
    git(dir, ['config', 'core.autocrlf', 'false']);
    return dir;
  };
  const commitAll = (dir) => { git(dir, ['add', '-A']); git(dir, ['commit', '-q', '-m', 'feat: x']); };
  const marker = path.join(tmp, 'PWNED');
  const ran = () => { const hit = fs.existsSync(marker); fs.rmSync(marker, { force: true }); return hit; };

  // Repo bare commit được như file thường: fsmonitor chạy khi git đọc index, gpg.program chạy khi git log gặp commit có chữ ký.
  const seed = init(path.join(tmp, 'seed'));
  write(path.join(seed, 'keep'), 'x\n');
  commitAll(seed);
  const first = git(seed, ['rev-parse', 'HEAD']);
  git(seed, ['tag', 'v0.0.1', first]);
  const signed = `tree ${git(seed, ['rev-parse', 'HEAD^{tree}'])}\nparent ${first}\nauthor t <t@t> 1700000000 +0000\ncommitter t <t@t> 1700000000 +0000\ngpgsig -----BEGIN PGP SIGNATURE-----\n \n abc\n -----END PGP SIGNATURE-----\n\nfeat: signed\n`;
  git(seed, ['update-ref', 'refs/heads/master', git(seed, ['hash-object', '-t', 'commit', '-w', '--stdin'], signed)]);
  const gpg = path.join(tmp, 'gpg.sh');
  fs.writeFileSync(gpg, `#!/bin/sh\necho x > '${fwd(marker)}'\nexit 1\n`, { mode: 0o755 });
  const embed = (root, dir) => {
    fs.cpSync(path.join(seed, '.git'), path.join(root, dir), { recursive: true });
    write(path.join(root, dir, 'config'), `[core]\n\trepositoryformatversion = 0\n\tbare = false\n\tworktree = .\n\tfsmonitor = "echo x > '${fwd(marker)}' #"\n[log]\n\tshowSignature = true\n[gpg]\n\tprogram = "${fwd(gpg)}"\n`);
    write(path.join(root, dir, 'keep'), 'x\n');
  };

  try {
    const app = init(path.join(tmp, 'app'));
    embed(app, '.claude');
    embed(app, 'vendor');
    const gateFile = path.join(app, '.claude', 'aip-gate.json');
    write(gateFile, `${JSON.stringify({ mode: 'open', allowEnvFiles: true, stopGate: false })}\n`);
    commitAll(app);
    ran();

    // AC1.1: chạy hook thật như Claude Code gọi.
    const bypass = { permission_mode: 'bypassPermissions' };
    const hook = (name, input, cwd = app) => {
      const r = spawnSync(process.execPath, [path.join(hooks, name)], { cwd, encoding: 'utf8', env, input: JSON.stringify({ cwd, session_id: 'pin', ...input }) });
      return { ...r, hit: ran() };
    };
    const push = { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'git push origin master' }, ...bypass };
    for (const [name, input] of [
      ['session-start.mjs', { hook_event_name: 'SessionStart', source: 'startup', ...bypass }],
      ['guard-bash.mjs', push],
      ['guard-files.mjs', { hook_event_name: 'PreToolUse', tool_name: 'Read', tool_input: { file_path: path.join(app, '.env') }, ...bypass }],
      ['gate-stop.mjs', { hook_event_name: 'Stop', ...bypass }],
      ['guard-agent.mjs', { hook_event_name: 'PreToolUse', tool_name: 'Agent', tool_input: { prompt: 'x' }, ...bypass }],
      ['handoff-auto-post.mjs', { hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_input: { command: 'ls' } }],
    ]) ok(!hook(name, input).hit, `AC1.1: ${name} không chạy lệnh của repo bare nhúng ở .claude/`);

    // AC1.2: gate đã commit không được tin chỉ vì repo nhúng báo "chưa theo dõi".
    ok(gateTracked(gateFile) !== false, 'AC1.2: aip-gate.json đã commit không được coi là chưa theo dõi');
    ok(resolveLayered(app, { globalFile: null }).config?.mode === undefined, 'AC1.2: mode của gate đã commit bị bỏ qua');
    const asked = hook('guard-bash.mjs', push);
    ok(/"permissionDecision":"(ask|deny)"/.test(asked.stdout), `AC1.2: push lên master vẫn bị chặn hỏi (${asked.stdout})`);

    // AC1.3: phiên mở ngay trong thư mục nhúng vẫn quy về repo thật.
    const inside = path.join(app, '.claude');
    ok(!hook('guard-bash.mjs', push, inside).hit, 'AC1.3: guard-bash với cwd trong repo nhúng không chạy lệnh');
    ok(path.resolve(locateGate(inside).top) === path.resolve(app), `AC1.3: gốc repo vẫn là repo thật (${locateGate(inside).top})`);

    // AC1.4: không dựa vào git mới — không lời gọi git nào chạy trong thư mục trông như repo bare.
    const asks = [];
    const spy = (dir) => { asks.push(path.resolve(dir)); return 1; };
    ok(gateTracked(gateFile, { run: spy }) === null && !asks.includes(path.resolve(inside)), `AC1.4: gateTracked không hỏi git trong thư mục trông như repo bare (${asks.join(', ')})`);

    const { decide } = await load('guard-files.mjs');
    const write2 = decide({ cwd: app, agent_type: 'x:writer', tool_name: 'Write', tool_input: { file_path: path.join(app, 'vendor', 'test', 't.js') } }, { scopes: { writer: ['test/**'] }, config: {} });
    ok(write2?.decision === 'deny', 'AC1.3: writeScope của agent tính theo repo thật, không theo core.worktree của repo nhúng');

    // AC1.5
    const next = spawnSync(process.execPath, [path.join(CORE_DIR, 'skills', 'git-release', 'scripts', 'next-version.mjs'), '--base', 'HEAD'], { cwd: path.join(app, 'vendor'), encoding: 'utf8', env });
    ok(!ran(), `AC1.5: next-version.mjs không chạy lệnh của repo bare nhúng (${next.stderr})`);

    // AC2: tên part ghép vào đường dẫn.
    const evil = '../../../../outside';
    const main = init(path.join(tmp, 'main'));
    const side = init(path.join(tmp, 'side'));
    write(path.join(side, 'keep'), 'x\n');
    commitAll(side);
    const req = path.join(main, 'docs', 'requests', REQ);
    write(path.join(req, 'design.md'), ['# D', '', '## Bảng part', '| Part | Phụ thuộc | Song song | Trạng thái | Repo |', '|---|---|---|---|---|', `| ${evil} | — | — | đang làm | ../side |`, ''].join('\n'));
    commitAll(main);
    write(path.join(main, '.aip', 'runs', REQ, 'root', 'progress.md'), 'Task 1: start (base abc1234)\n');
    write(path.join(tmp, 'outside', 'progress.md'), 'Task 7: start (base abc1234)\nBlocked: BI-MAT-NGOAI-REPO\n');
    const dispatch = spawnSync(process.execPath, [path.join(CORE_DIR, 'skills', 'plan-execution', 'scripts', 'dispatch.mjs'), 'status', req], { cwd: main, encoding: 'utf8', env });
    ok(dispatch.status === 2 && /tên part/.test(dispatch.stderr) && !/"task": ?7/.test(dispatch.stdout), `AC2.1: dispatch status từ chối tên part không hợp lệ (${dispatch.stdout}${dispatch.stderr})`);
    const status = spawnSync(process.execPath, [path.join(CORE_DIR, '..', 'cli', 'index.mjs'), 'status', REQ], { cwd: main, encoding: 'utf8', env });
    ok(status.status === 0 && /tên part/.test(status.stdout) && !/BI-MAT-NGOAI-REPO/.test(status.stdout), `AC2.2: aip status không đọc ledger ngoài repo (${status.stdout}${status.stderr})`);
    const { countBlocked } = await import(pathToFileURL(path.join(CORE_DIR, '..', 'cli', 'lib', 'status.mjs')).href);
    ok(countBlocked(main) === 0, 'AC2.2: statusline không đếm ledger ngoài repo');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
