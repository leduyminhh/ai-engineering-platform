// Pin: docs/requests/2026-12-22-branch-finish-superpowers-followups part 01 — skill kết thúc nhánh.
import { spawnSync } from 'node:child_process';

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const at = (rel) => path.join(REPO_ROOT, ...rel.split('/'));
  const mdFiles = (rel) => fs.readdirSync(at(rel), { recursive: true }).map(String)
    .filter((f) => f.endsWith('.md')).map((f) => `${rel}/${f.replace(/\\/g, '/')}`);

  // AC1.1: skill mới giữ finish.md, không còn đường dẫn cũ ở đâu trong nội dung chiếu.
  {
    ok(fs.existsSync(at('core/skills/branch-finish/SKILL.md')), 'AC1.1: có core/skills/branch-finish/SKILL.md');
    ok(fs.existsSync(at('core/skills/branch-finish/references/finish.md')), 'AC1.1: finish.md nằm ở skill branch-finish');
    ok(!fs.existsSync(at('core/skills/plan-execution/references/finish.md')), 'AC1.1: plan-execution không còn references/finish.md');
    const skillDir = (file) => file.split('/').slice(0, 3).join('/');
    // Trỏ `references/finish.md` trần chỉ đúng khi đứng trong chính skill branch-finish.
    const stale = ['core', 'workflows', 'plugins'].flatMap(mdFiles).filter((file) => {
      const text = fs.readFileSync(at(file), 'utf8');
      if (/plan-execution\/references\/finish\.md|\(references\/finish\.md\)|\(finish\.md\)/.test(text) && skillDir(file) !== 'core/skills/branch-finish') return true;
      return /`finish\.md` (của|of) (`)?plan-execution/.test(text) || /finish\.md` của skill đó/.test(text);
    });
    ok(stale.length === 0, `AC1.1: không file nào còn trỏ finish.md của plan-execution (còn: ${stale.join(', ') || 'không'})`);
  }

  // AC1.7: skill mới có bộ câu định tuyến; rank 1 và floor do 56-routing-score và 59-floor kiểm.
  {
    const file = at('test/routing/branch-finish.json');
    const data = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { positive: [], negative: [] };
    ok(data.positive.length >= 3 && data.negative.length >= 2, 'AC1.7: test/routing/branch-finish.json có ≥ 3 positive và ≥ 2 negative');
  }

  // AC1.2 (git-worktree), AC1.5, AC1.6: chế độ dọn.
  {
    const read = (rel) => (fs.existsSync(at(rel)) ? fs.readFileSync(at(rel), 'utf8').replace(/\r\n/g, '\n') : '');
    const clean = read('core/skills/branch-finish/references/cleanup.md');
    const worktree = read('core/skills/git-worktree/SKILL.md');
    const finish = read('core/skills/branch-finish/references/finish.md');
    ok(!/git worktree remove|git branch -d\b/.test(worktree) && worktree.includes('branch-finish'), 'AC1.2: git-worktree chỉ gọi branch-finish, không chép lệnh dọn');
    ok(/`cleanup: true`[^\n]*không hỏi/.test(clean) && /đúng một câu/.test(clean) && /Không merge/.test(clean), 'AC1.5: cleanup.md nêu khoá cleanup, đúng một câu gộp, không merge khi gọi trực tiếp');
    ok(/phiên này hoặc phiên gốc (đã )?mở/.test(clean) && /idle/.test(clean) && /nhánh đã merge/.test(clean) && /không xoá phiên/i.test(clean) && /thì giữ, kể cả phiên hiện tại đứng trong\s+worktree đó/.test(clean),
      'AC1.6: chỉ archive phiên mình hoặc phiên gốc mở, idle, nhánh đã merge; không xoá phiên; giữ worktree phiên hiện tại đang đứng');
    ok(/sau khi phiên gốc merge một part thì[^\n]*\n?[^\n]*`<nhánh gốc>` là `feature\/<slug>`/.test(clean), 'AC1.5: dọn sau merge part quét với nhánh gốc là feature/<slug>');
    const [copy, archive, rescan, remove] = ['cpSync', '**Archive phiên', '**Quét lại', 'git worktree remove .claude/worktrees/'].map((s) => clean.indexOf(s));
    ok(copy >= 0 && archive > copy && rescan > archive && remove > rescan, 'AC1.6: chép .aip/runs → archive → quét lại → git worktree remove');
    ok(finish.includes('(cleanup.md)') && !/^## (Xoá và huỷ|Dọn theo khoá|Đóng phiên con)$/m.test(finish), 'AC1.5: finish.md trỏ cleanup.md và không còn ba mục dọn');
  }

  // AC1.4: nhánh gốc do worktree khác giữ thì merge tại đó, không còn là lỗi chặn.
  {
    const read = (rel) => fs.readFileSync(at(rel), 'utf8').replace(/\r\n/g, '\n');
    const finish = read('core/skills/branch-finish/references/finish.md');
    const local = finish.slice(finish.indexOf('## Merge local theo khoá'), finish.indexOf('## Nhiều repo'));
    ok(local.includes('baseHolder') && local.includes('git -C <baseHolder> merge --no-ff --no-commit') && /full suite[^\n]*<baseHolder>/i.test(local),
      'AC1.4: merge, full suite, commit chạy tại baseHolder bằng git -C');
    ok(/baseHolder\.dirty/.test(local) && /baseHolder\.merging/.test(local) && !/nhánh gốc đang được worktree khác giữ\) → lỗi chặn/.test(local),
      'AC1.4: cây baseHolder bẩn hoặc có MERGE_HEAD thì dừng; bị giữ không còn là lỗi chặn');
    const multi = finish.slice(finish.indexOf('## Nhiều repo'), finish.indexOf('## Chi tiết từng lựa chọn'));
    ok(multi.includes('--repo <repo>') && /cây merge/i.test(multi), 'AC1.4 hồi quy: nhiều repo merge, abort, commit tại cây giữ nhánh gốc của từng repo');
    const skill = read('core/skills/branch-finish/SKILL.md');
    ok(/sau bugfix/i.test(skill) && /một câu[^\n]*3 lựa chọn/.test(skill) && /không duyệt lại diff/.test(skill), 'AC1.4: SKILL.md có chế độ kết thúc sau bugfix');
    const bugfix = (skill.split('- **Kết thúc sau bugfix**')[1]?.split('\n- **Dọn**')[0] ?? '').replace(/\s+/g, ' ');
    const missing = ['bước 6', 'nhánh gốc', 'commit sẽ tạo', 'chưa có remote', 'không mời push + PR', 'không có `design.md`', 'cả ba lựa chọn', 'không tạo `design.md`'].filter((s) => !bugfix.includes(s));
    ok(missing.length === 0, `AC1.4 hồi quy: chế độ sau bugfix chạy bước 6, nêu nhánh gốc và commit, xử lý thiếu remote và thiếu design.md (thiếu: ${missing.join(', ') || 'không'})`);
  }

  // AC1.2: plan-execution, git-workflow, git-worktree chỉ gọi branch-finish, không chép bước.
  {
    const read = (rel) => fs.readFileSync(at(rel), 'utf8').replace(/\r\n/g, '\n');
    const skills = 'core/skills';
    const callers = ['plan-execution/SKILL.md', 'plan-execution/references/inline.md', 'plan-execution/references/orchestrator.md',
      'plan-execution/references/task-loop-parts.md', 'git-workflow/SKILL.md', 'git-worktree/references/parallel-agents.md'];
    const bad = callers.filter((f) => !read(`${skills}/${f}`).includes('branch-finish') || /merge --no-ff --no-commit|git worktree remove|git branch -d\b/.test(read(`${skills}/${f}`)));
    ok(!bad.length, `AC1.2: nơi gọi nêu branch-finish và không chép lệnh merge, dọn${bad.length ? ` (${bad.join(', ')})` : ''}`);
    const flowEnd = read(`${skills}/git-workflow/SKILL.md`).match(/^## Kết thúc nhánh\n([\s\S]*?)(?=^## )/m)?.[1] ?? '';
    const step4 = read(`${skills}/plan-execution/SKILL.md`).split('\n').find((l) => l.startsWith('4. **Kết thúc nhánh**')) ?? '';
    ok(flowEnd.includes('branch-finish') && !/mergeLocal|3 lựa chọn/.test(flowEnd) && step4.includes('branch-finish') && !/mergeLocal|3 lựa chọn/.test(step4),
      'AC1.2: git-workflow và bước 4 của plan-execution không chép lại cổng G3');
  }

  // AC1.2: workflow feature, bugfix gọi branch-finish, không chép cơ chế merge hay dọn.
  {
    const read = (rel) => fs.readFileSync(at(rel), 'utf8').replace(/\r\n/g, '\n');
    const callers = ['feature/WORKFLOW.md', 'feature/references/finish-branch.md', 'feature/references/checkpoints.md',
      'feature/references/error-matrix.md', 'bugfix/WORKFLOW.md', 'bugfix/references/commit.md'];
    const bad = callers.filter((f) => !read(`workflows/${f}`).includes('branch-finish') || /--no-ff --no-commit|git merge --abort|git worktree remove|git branch -d\b/.test(read(`workflows/${f}`)));
    ok(!bad.length, `AC1.2: workflow nêu branch-finish, không chép cơ chế merge, dọn${bad.length ? ` (${bad.join(', ')})` : ''}`);
    const bugfix = read('workflows/bugfix/WORKFLOW.md');
    const step9 = bugfix.slice(bugfix.indexOf('### Bước 9'), bugfix.indexOf('## Checkpoint'));
    ok(/^requires:.*core\/branch-finish/m.test(bugfix) && step9.includes('sau bugfix'), 'AC1.2: workflow-bugfix khai core/branch-finish và gọi sau commit Bước 9');
  }

  scanCases({ ok, ctx, at });
}

// AC1.3, AC1.4: scan.mjs trên repo tạm.
function scanCases({ ok, ctx, at }) {
  const { fs, path, os } = ctx;
  const script = at('core/skills/branch-finish/scripts/scan.mjs');
  const tmp = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'branch-scan-')));
  const main = path.join(tmp, 'repo');
  const git = (cwd, ...args) => spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).stdout.trim();
  const write = (file, text) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
  const commit = (dir, file, text = `${file}\n`) => { write(path.join(dir, file), text); git(dir, 'add', file); git(dir, 'commit', '-q', '-m', file); };
  const wtPath = (name) => path.join(main, '.claude', 'worktrees', name);
  const scan = (base) => {
    const r = spawnSync(process.execPath, [script, '--base', base, '--repo', main], { encoding: 'utf8' });
    let json = null;
    try { json = JSON.parse(r.stdout); } catch { /* script chưa có hoặc lỗi → assert đỏ */ }
    return { status: r.status, stdout: r.stdout, json };
  };
  const snapshot = () => [git(main, 'status', '--short'), git(main, 'for-each-ref'), git(main, 'worktree', 'list', '--porcelain')].join('\n---\n');
  const CONFIGS = ['.claude/aip-gate.json', '.claude/settings.local.json'];
  const MARK = 'KHONG-DUOC-IN';

  try {
    fs.mkdirSync(main, { recursive: true });
    git(main, 'init', '-q');
    git(main, 'symbolic-ref', 'HEAD', 'refs/heads/master');
    for (const [k, v] of [['user.email', 'fixture@example.invalid'], ['user.name', 'fixture'], ['core.autocrlf', 'false'], ['core.excludesFile', path.join(tmp, 'none')]]) git(main, 'config', k, v);
    commit(main, '.gitignore', ['.env', 'node_modules/', '.aip/', '.claude/worktrees/', ...CONFIGS, ''].join('\n'));
    for (const rel of CONFIGS) write(path.join(main, rel), `{ "v": "${MARK}-main" }\n`);
    const add = (name, ...extra) => git(main, 'worktree', 'add', '-q', ...(extra.length ? extra : ['-b', name]), wtPath(name), ...(extra.length ? [] : ['master']));
    for (const n of ['clean', 'modified', 'untracked', 'envfile', 'regen', 'unmerged', 'same-config', 'diff-config']) add(n);
    add('detached', '--detach');
    git(main, 'worktree', 'add', '-q', '-b', 'develop', wtPath('protected'), 'master');
    git(main, 'worktree', 'add', '-q', '-b', 'outside', path.join(tmp, 'outside'), 'master');
    git(main, 'branch', 'old-merged', 'master');
    const longLived = ['staging', 'development', 'production', 'release/1.2', 'hotfix/login'];
    for (const n of longLived) git(main, 'branch', n, 'master');
    commit(main, 'second.txt');
    add('same-tip');
    write(path.join(wtPath('modified'), '.gitignore'), 'changed\n');
    write(path.join(wtPath('untracked'), 'note.txt'), 'x\n');
    write(path.join(wtPath('envfile'), '.env'), 'A=1\n');
    write(path.join(wtPath('regen'), 'node_modules', 'a', 'index.js'), 'x\n');
    fs.symlinkSync(path.join(wtPath('regen'), 'node_modules', 'a'), path.join(wtPath('regen'), 'node_modules', 'b'), 'junction');
    write(path.join(wtPath('regen'), '.aip', 'runs', 'log.md'), 'x\n');
    commit(wtPath('unmerged'), 'own.txt');
    for (const rel of CONFIGS) write(path.join(wtPath('same-config'), rel), `{ "v": "${MARK}-main" }\n`);
    write(path.join(wtPath('diff-config'), CONFIGS[1]), `{ "v": "${MARK}-khac" }\n`);

    const before = snapshot();
    const run = scan('master');
    ok(run.status === 0 && run.json !== null, 'AC1.3: scan.mjs --base master thoát 0 và in JSON');
    const items = run.json?.items ?? [];
    const worktrees = items.filter((i) => i.kind === 'worktree');
    const removed = worktrees.filter((i) => i.action === 'remove').map((i) => i.name).sort();
    ok(removed.join(',') === 'clean,detached,regen,same-config', `AC1.3: chỉ bốn worktree được đánh dấu dọn (được: ${removed.join(',')})`);
    ok(worktrees.length === 13 && worktrees.every((i) => i.reason), `AC1.3: mỗi worktree một mục kèm lý do (đếm ${worktrees.length})`);
    const reasonOf = (name) => worktrees.find((i) => i.name === name)?.reason ?? '';
    ok(reasonOf('diff-config').includes(CONFIGS[1]) && !run.stdout.includes(MARK), 'AC1.3: cấu hình khác thì lý do nêu tên file, không in nội dung');
    const branch = (name) => items.find((i) => i.kind === 'branch' && i.name === name)?.action;
    ok(branch('old-merged') === 'remove' && branch('clean') === 'remove' && branch('unmerged') === 'keep' && branch('develop') === 'keep' && branch('modified') === 'keep' && branch('master') === 'keep',
      'AC1.3: nhánh đã merge được dọn; nhánh chưa merge, protected, nhánh gốc hay đang ở worktree được giữ thì giữ');
    ok(longLived.every((n) => branch(n) === 'keep'), `AC1.3: nhánh dài hạn đã merge vẫn giữ (bị dọn: ${longLived.filter((n) => branch(n) !== 'keep').join(',')})`);
    ok(snapshot() === before, 'AC1.3: git status, nhánh và worktree trước và sau giống nhau');
    ok(run.json?.baseHolder && samePath(path, run.json.baseHolder.path, main) && run.json.baseHolder.dirty === false && run.json.baseHolder.merging === false, 'AC1.4: baseHolder là checkout chính, sạch, không merge dở');

    fs.rmSync(path.join(main, CONFIGS[0]));
    const gone = scan('master').json?.items.find((i) => i.kind === 'worktree' && i.name === 'same-config');
    ok(gone?.action === 'keep' && gone.reason.includes(CONFIGS[0]), 'AC1.3: checkout chính không có file cấu hình thì giữ và nêu tên file');

    // Hồi quy review: những đường từng bị đánh dấu remove dù gỡ worktree sẽ làm mất dữ liệu.
    const elsewhere = path.join(tmp, 'ngoai');
    write(path.join(elsewhere, 'keep.txt'), 'x\n');
    const link = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.symlinkSync(from, to, 'junction'); };
    const marker = (dir, name) => write(path.join(git(dir, 'rev-parse', '--absolute-git-dir'), name), `${git(main, 'rev-parse', 'master')}\n`);
    const traps = {
      'deep-junction': (dir) => link(elsewhere, path.join(dir, 'node_modules', '@s', 'pkg')),
      'root-junction': (dir) => link(elsewhere, path.join(dir, 'node_modules')),
      'skip-worktree': (dir) => { git(dir, 'update-index', '--skip-worktree', '.gitignore'); fs.appendFileSync(path.join(dir, '.gitignore'), 'sua\n'); },
      'merge-open': (dir) => marker(dir, 'MERGE_HEAD'),
      'rebase-open': (dir) => marker(dir, 'rebase-merge/done'),
    };
    for (const [name, arm] of Object.entries(traps)) { git(main, 'worktree', 'add', '-q', '-b', name, wtPath(name), 'old-merged'); arm(wtPath(name)); }
    const trapped = scan('master').json?.items.filter((i) => i.kind === 'worktree' && i.name in traps) ?? [];
    for (const name of Object.keys(traps)) ok(trapped.find((i) => i.name === name)?.action === 'keep', `AC1.3 hồi quy: worktree ${name} được giữ`);

    add('holder');
    commit(main, 'third.txt');
    git(wtPath('holder'), 'merge', '--no-ff', '--no-commit', 'master');
    const held = scan('holder').json?.baseHolder;
    ok(held && samePath(path, held.path, wtPath('holder')) && held.merging === true && held.dirty === true, 'AC1.4: baseHolder trỏ worktree đang giữ nhánh gốc, dirty và merging đúng');

    ok(scan('khong-co-nhanh').status === 2 && spawnSync(process.execPath, [script], { encoding: 'utf8' }).status === 2, 'AC1.3: sai tham số hoặc nhánh gốc không tồn tại thì exit 2');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

function samePath(path, a, b) {
  const norm = (p) => path.resolve(p).replace(/\\/g, '/').toLowerCase();
  return norm(a) === norm(b);
}
