// Pin: docs/requests/2026-12-22-branch-finish-superpowers-followups part 05 — không commit nhầm lên nhánh protected.
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (rel) => fs.readFileSync(path.join(REPO_ROOT, ...rel.split('/')), 'utf8').replace(/\r\n/g, '\n');

  // AC5.1: chuẩn bị ở nhánh protected thì sang feature/<slug> trước lần sửa đầu, không hỏi.
  for (const file of ['startup-details.md', 'inline.md']) {
    const line = read(`core/skills/plan-execution/references/${file}`).split('\n').find((l) => l.includes('git switch -c feature/<slug>')) ?? '';
    const missing = ['`main`', '`master`', '`dev`', '`develop`', 'git switch feature/<slug>', 'trước lần sửa đầu', 'không hỏi', 'git từ chối thì dừng'].filter((s) => !line.includes(s));
    ok(missing.length === 0, `AC5.1: ${file} tạo feature/<slug> trước lần sửa đầu (thiếu: ${missing.join(', ') || 'không'})`);
  }

  // AC5.2: ở guarded, commit trên nhánh protected thì hỏi, trừ lần merge dở hoặc chỉ commit tài liệu request đã staged.
  const hook = await import(pathToFileURL(path.join(REPO_ROOT, 'core', 'hooks', 'scripts', 'guard-bash.mjs')).href);
  const docs = ['docs/requests/r/design.md', 'docs/requests/r/plan.md'];
  const run = (command, { branch = 'master', staged = ['src/a.js'], merging = false, mode, state, on } = {}) => hook.decide(
    { tool_name: 'Bash', cwd: '.', tool_input: { command }, ...(mode ? { permission_mode: 'bypassPermissions' } : {}) },
    { currentBranch: on ?? (() => branch), commitState: state ?? (() => ({ merging, staged })), reader: () => null, allowEnv: () => false, ...(mode ? { config: { mode }, tracked: () => false } : {}) },
  );
  const asks = (d, name) => d?.decision === 'ask' && d.reason.includes(name);
  const wrong = (cases, opts, expectAsk) => cases.filter((c) => (expectAsk ? !asks(run(c, opts), opts.branch ?? 'master') : run(c, opts) !== null));
  const check = (label, bad) => ok(bad.length === 0, `AC5.2: ${label} (sai: ${bad.join(' | ') || 'không'})`);
  const plain = ['git commit -F msg.txt', 'git commit -q -F msg.txt', 'git commit -qm "docs: x"', 'git commit --file=msg.txt', 'git -C repo commit -qF msg.txt'];

  check('hỏi trên mọi nhánh protected', ['main', 'master', 'dev', 'develop'].filter((b) => !asks(run('git commit -F msg.txt', { branch: b }), b)));
  check('nhánh khác không đổi', ['feature/x', 'worktree-a-p01', 'HEAD', null].filter((b) => run('git commit -F msg.txt', { branch: b }) !== null));
  check('confined và open không đổi', ['confined', 'open'].filter((mode) => run('git commit -F msg.txt', { mode }) !== null));
  check('bypass ở guarded vẫn hỏi', asks(run('git commit -F msg.txt', { mode: 'guarded' }), 'master') ? [] : ['guarded']);
  check('đang merge dở thì không hỏi', wrong(['git commit --no-edit', 'git add src/a.js && git commit -F msg.txt'], { merging: true }, false));
  check('chỉ tài liệu request đã staged thì không hỏi', wrong(plain, { staged: docs }, false));
  check('có file ngoài docs/requests hoặc không có file staged thì hỏi',
    [['src/a.js'], [...docs, 'src/a.js'], ['docs/requests-x/a.md'], ['docs/specs/a.md'], []].filter((staged) => !asks(run('git commit -F msg.txt', { staged }), 'master')).map(String));
  check('staged là tài liệu nhưng -a, pathspec hay cờ đổi nội dung commit thì hỏi', wrong(
    ['git commit -a -F msg.txt', 'git commit -am "docs: x"', 'git commit --all -F msg.txt', 'git commit -F msg.txt -- docs/requests/r/plan.md',
      'git commit -F msg.txt src/a.js', 'git commit -i src/a.js -F msg.txt', 'git commit --amend --no-edit', 'git commit --allow-empty -m "chore: x"'],
    { staged: docs }, true));
  check('lệnh khác đứng trước trong cùng lệnh có thể đổi index thì hỏi', wrong(
    ['git add src/a.js && git commit -F msg.txt', 'git rm src/a.js; git commit -F msg.txt', 'GIT_INDEX_FILE=other git commit -F msg.txt', 'bash -c "git commit -F msg.txt"'],
    { staged: docs }, true));
  const byDir = (master) => (dir) => (String(dir).endsWith(master) ? 'master' : 'feature/x');
  check('git -C xét nhánh của repo đó', [
    ...(asks(run('git -C other commit -F msg.txt', { on: byDir('other') }), 'master') ? [] : ['repo kia ở master']),
    ...(run('git -C other commit -F msg.txt', { on: byDir('nowhere') }) === null ? [] : ['repo kia ở feature']),
  ]);
  check('-C không giải được thì hỏi', run('git -C "$REPO" commit -F msg.txt', { branch: 'feature/x' })?.decision === 'ask' ? [] : ['$REPO']);
  check('lệnh không tạo commit không đổi', wrong(['git status', 'git log --grep commit', 'echo "git commit"'], {}, false));
  const boom = () => { throw new Error('git'); };
  check('lỗi đọc git không ném ra ngoài', [
    ...(asks(run('git commit -F msg.txt', { state: boom }), 'master') ? [] : ['commitState lỗi']),
    ...(run('git commit -F msg.txt', { on: boom }) === null ? [] : ['currentBranch lỗi']),
  ]);
  ok(run('git add . && git push origin master', {})?.reason.includes('Đẩy code'), 'AC5.2: câu hỏi push không bị câu hỏi commit che');

  // Hồi quy từ review: nháy trong chú thích/heredoc không được nuốt lệnh commit hay lệnh đổi index đứng trước.
  check('nháy trong chú thích hoặc heredoc không che lệnh commit', wrong(
    ['git status # don\'t\ngit commit -F msg.txt\n# it\'s done', 'echo start # it\'s\ngit commit -am wip # that\'s it',
      'cat <<\'EOF\'\nit\'s\nEOF\ngit commit -F msg.txt\ncat <<\'EOF\'\nthat\'s\nEOF'], {}, true));
  check('lệnh đổi index bị che vẫn làm mất ngoại lệ', wrong(
    ['git add src/a.js # don\'t\ngit commit -F msg.txt', 'git commit -m "$(git add src/a.js; echo docs: x)"'], { staged: docs }, true));
  check('--git-dir, --work-tree trỏ repo khác thì hỏi',
    ['git --git-dir=../other/.git --work-tree=../other commit -F msg.txt', 'git --git-dir ../m/.git commit -F msg.txt', 'GIT_DIR=../m/.git git commit -F msg.txt']
      .filter((c) => run(c, { staged: docs, branch: 'feature/x' })?.decision !== 'ask'));
  // Hồi quy từ review cuối: chữ GIT_DIR= chỉ tính khi là phép gán có tác dụng lên git commit đó.
  check('GIT_DIR= trong message hay lệnh khác không tính', [
    'git commit -m "docs: GIT_DIR= trong git commit"', 'echo GIT_DIR=x; git commit -F msg.txt', 'GIT_DIR=../m/.git git log -1; git commit -F msg.txt',
    'git commit -F msg.txt; export GIT_DIR=../m/.git',
  ].filter((c) => run(c, { branch: 'feature/x' }) !== null));
  check('message nhắc GIT_DIR= không làm mất ngoại lệ tài liệu', wrong(['git commit -m "docs: ghi GIT_DIR=x"'], { staged: docs }, false));
  check('export, env, bash -c đặt GIT_DIR trước đó thì hỏi', [
    'export GIT_DIR=../m/.git; git commit -F msg.txt', 'export GIT_WORK_TREE=../m && git commit -F msg.txt', 'GIT_DIR=../m/.git; export GIT_DIR; git commit -F msg.txt',
    'env GIT_DIR=../m/.git bash -c "git commit -F msg.txt"', 'GIT_DIR=../m/.git bash -c "git commit -F msg.txt"', 'env GIT_DIR=../m/.git git commit -F msg.txt',
  ].filter((c) => run(c, { staged: docs, branch: 'feature/x' })?.decision !== 'ask'));
  const pwsh = (command, branch) => hook.decide({ tool_name: 'PowerShell', cwd: '.', tool_input: { command } }, { currentBranch: () => branch, commitState: () => ({ merging: false, staged: docs }), reader: () => null, allowEnv: () => false });
  check('PowerShell $env:GIT_DIR trước git commit thì hỏi', ["$env:GIT_DIR = '../m/.git'; git commit -F msg.txt", "$env:GIT_WORK_TREE='../m'; git commit -F msg.txt"]
    .filter((c) => pwsh(c, 'feature/x')?.decision !== 'ask'));
  check('PowerShell: message nhắc GIT_DIR= không tính', pwsh("git commit -m 'docs: GIT_DIR= x'", 'feature/x') === null ? [] : ['message']);

  // Hồi quy: commit tài liệu qua heredoc gắn vào chính git commit -F - là một lệnh đứng một mình.
  const fed = (head, body = 'docs(requests): ghi `x` và $(y)\n\nit\'s GIT_DIR= done') => `${head} <<'EOF'\n${body}\nEOF`;
  check('git commit -F - <<\'EOF\' chỉ tài liệu thì không hỏi', wrong(
    [fed('git commit -F -'), fed('git commit -q -F -'), fed('git -C repo commit -qF -'), fed('git -C "E:\\r\\x" commit -F -'),`${fed('git commit --file=-')}\n`, 'git commit -F - <<-"END"\ndocs: x\n\tEND'],
    { staged: docs }, false));
  check('heredoc commit có file ngoài docs/requests thì hỏi', wrong([fed('git commit -F -')], {}, true));
  check('heredoc commit không đứng một mình hoặc đổi nội dung commit thì hỏi', wrong(
    [fed('git commit -a -F -'), fed('git -C "E:\\r\\" commit -F -'),`${fed('git commit -F -')}\ngit add src/a.js`, fed('git add src/a.js && git commit -F -'),
      'git commit -F - <<EOF\ndocs: $(git add src/a.js)\nEOF', fed('bash <<\'X\'\ngit add src/a.js\nX\ngit commit -F -')],
    { staged: docs }, true));
  check('chuyển hướng vô hại và chú thích không làm mất ngoại lệ tài liệu',
    wrong(['git commit -F msg.txt 2>&1', 'git commit -F msg.txt 2>/dev/null', 'git commit -F msg.txt # docs'], { staged: docs }, false));

  // Đọc nhánh thật: nhánh chưa có commit và nhánh trùng tên tag vẫn là master.
  const fresh = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-commit-branch-'));
  try {
    const git = (...args) => execFileSync('git', ['-C', fresh, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', ...args], { stdio: 'pipe' });
    const real = () => hook.decide({ tool_name: 'Bash', cwd: fresh, tool_input: { command: 'git commit -F msg.txt' } }, { reader: () => null, allowEnv: () => false });
    git('init', '-q');
    git('symbolic-ref', 'HEAD', 'refs/heads/master');
    const unborn = real();
    git('commit', '-qm', 'feat: a', '--allow-empty');
    git('tag', 'master');
    ok(asks(unborn, 'master') && asks(real(), 'master'), 'AC5.2: nhánh chưa có commit và nhánh trùng tên tag vẫn hỏi');
    git('checkout', '-q', '--detach');
    ok(real() === null, 'AC5.2: HEAD tách rời không hỏi');
  } finally {
    fs.rmSync(fresh, { recursive: true, force: true });
  }

  const readState = hook.readCommitState ??(() => ({ merging: null, staged: [] }));
  // Đọc index thật: rename và diff.relative không được làm rơi file ngoài docs/requests khỏi danh sách.
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-commit-state-'));
  try {
    const git = (...args) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { stdio: 'pipe' }).toString().trim();
    git('init', '-q');
    fs.mkdirSync(path.join(repo, 'src'));
    fs.mkdirSync(path.join(repo, 'docs', 'requests'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'src', 'a.js'), 'export const a = 1;\n');
    git('add', '-A');
    git('commit', '-qm', 'feat: a');
    git('mv', 'src/a.js', 'docs/requests/a.js');
    git('config', 'diff.relative', 'true');
    const moved = readState(path.join(repo, 'docs'));
    ok(moved.merging === false && moved.staged.includes('src/a.js') && moved.staged.includes('docs/requests/a.js'),
      `AC5.2: staged thấy cả hai đầu của rename, đường dẫn tính từ gốc repo (được: ${moved.staged.join(', ')})`);
    git('update-index', '--add', '--cacheinfo', `160000,${git('rev-parse', 'HEAD')},lib`);
    git('config', 'diff.ignoreSubmodules', 'all');
    ok(readState(repo).staged.includes('lib'), 'AC5.2: cấu hình diff.ignoreSubmodules không làm rơi gitlink khỏi danh sách');
    fs.writeFileSync(path.join(repo, '.git', 'MERGE_HEAD'),`${git('rev-parse', 'HEAD')}\n`);
    ok(readState(repo).merging === true, 'AC5.2: nhận ra MERGE_HEAD');
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
}
