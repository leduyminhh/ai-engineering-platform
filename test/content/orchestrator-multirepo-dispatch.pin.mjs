// Pin: docs/requests/2026-12-08-orchestrator-mode-followup, part 03 — dispatch.mjs đọc Bảng part theo tên cột (Repo, Chạy),
// tính plan/next/brief/consume theo repo của part (AC3.1, AC3.2) và báo verified khi part không có commit (AC5.1, AC5.2).
import { spawnSync } from 'node:child_process';

const REPORT = 'agent_result:\n  status: completed\n  summary: "x"\n';
const DESIGN = (header, rows) => [
  '# Thiết kế: fixture', '', '## Bảng part', `| ${header.join(' | ')} |`, `|${header.map(() => '---').join('|')}|`,
  ...rows.map((r) => `| ${r.join(' | ')} |`), '', '## Ảnh hưởng spec', 'Không ảnh hưởng: fixture.', '',
].join('\n');
const PLAN = (part, files) => [
  `# Part ${part} — plan`, '', `**Goal:** Làm phần ${part}.`, '', `### Task 1: Tạo ${part}`, '', '**Kind:** TOOLING', '**TDD:** có', '**Phủ AC:** AC3.1',
  '**Files:**', ...files.map((f) => `- Create: \`${f}\``), '', '- [ ] **Step 1:** chạy `node test/fixture.test.mjs` và kỳ vọng exit 0.', '',
].join('\n');

export default async function run({ ok, ctx }) {
  const { fs, path, os, REPO_ROOT } = ctx;
  const scriptPath = path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'dispatch.mjs');
  if (!fs.existsSync(scriptPath)) { ok(false, 'AC3.1: dispatch.mjs tồn tại'); return; }

  const cli = (args) => {
    const r = spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' });
    let json = null;
    try { json = JSON.parse(r.stdout); } catch { /* exit 2 không in JSON */ }
    return { code: r.status, json };
  };
  const git = (cwd, args) => spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).stdout.trim();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-mr-'));
  const init = (name) => {
    const dir = path.join(tmp, name);
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    git(dir, ['init', '-q']);
    git(dir, ['config', 'user.email', 'fixture@example.invalid']);
    git(dir, ['config', 'user.name', 'fixture']);
    return dir;
  };
  const commit = (dir, file, text) => {
    fs.writeFileSync(path.join(dir, file), text);
    git(dir, ['add', file]);
    git(dir, ['commit', '-q', '-m', file]);
    return git(dir, ['rev-parse', 'HEAD']);
  };
  const request = (repoDir, header, rows, parts, name = 'fixture') => {
    const dir = path.join(repoDir, 'docs', 'requests', `2026-12-08-${name}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'design.md'), DESIGN(header, rows));
    for (const [p, files] of parts) {
      fs.mkdirSync(path.join(dir, 'parts', p), { recursive: true });
      fs.writeFileSync(path.join(dir, 'parts', p, 'plan.md'), PLAN(p, files));
    }
    return dir;
  };
  const same = (a, b) => fs.realpathSync.native(path.resolve(a)) === fs.realpathSync.native(path.resolve(b));

  try {
    const api = init('api');
    const web = init('web');
    commit(api, 'src/base.mjs', 'export {};\n');
    const webBase = commit(web, 'src/base.mjs', 'export const web = 0;\n');
    const PARTS = [['01-a', ['src/a.mjs']], ['02-b', ['src/b.mjs']]];

    // Hồi quy: bảng bốn cột cho kết quả như trước part này (không thêm khoá repo/runner)
    const four = request(api, ['Part', 'Phụ thuộc', 'Song song', 'Trạng thái'], [['01-a', '—', '—', 'merged abc1234'], ['02-b', '01-a', 'A', 'chưa làm']], PARTS);
    ok(JSON.stringify(cli(['plan', four]).json) === JSON.stringify({ ok: true, order: ['01-a', '02-b'], groups: { A: ['02-b'] }, open_now: ['02-b'], park_until: {}, problems: [] }),
      'AC3.1: plan bảng bốn cột giữ nguyên kết quả, không thêm repos/runners');
    ok(JSON.stringify(cli(['next', four]).json) === JSON.stringify({ ok: true, next: '02-b', reason: 'chưa làm, mọi Phụ thuộc đã merged' }),
      'AC3.1: next bảng bốn cột giữ nguyên kết quả, không thêm repo/runner');

    // Hai repo: cột Repo là đường dẫn từ gốc repo chứa design.md; cột đặt ở vị trí lạ
    const multi = request(api, ['Part', 'Repo', 'Phụ thuộc', 'Song song', 'Trạng thái', 'Chạy'],
      [['01-a', '.', '—', '—', 'merged abc1234', 'inline'], ['02-b', '../web', '01-a', '—', 'chưa làm', 'subagent'], ['03-c', '—', '01-a', '—', 'chưa làm', '—']], [...PARTS, ['03-c', ['src/c.mjs']]], 'multi');
    const plan = cli(['plan', multi]).json;
    ok(plan?.ok === true && JSON.stringify(plan.repos) === JSON.stringify({ '01-a': '.', '02-b': '../web', '03-c': '.' }), 'AC3.1: plan gắn repo cho từng part (thiếu hoặc — là .)');
    ok(JSON.stringify(plan?.runners) === JSON.stringify({ '01-a': 'inline', '02-b': 'subagent', '03-c': null }) && JSON.stringify(plan?.order) === JSON.stringify(['01-a', '02-b', '03-c']),
      'AC3.1: plan đọc Chạy theo tên cột (— là null) và Phụ thuộc không bị lệch cột');
    const next = cli(['next', multi]).json;
    ok(next?.next === '02-b' && next.repo === '../web' && next.runner === 'subagent', 'AC3.1: next mang repo và runner của part');

    const bad = request(api, ['Part', 'Phụ thuộc', 'Song song', 'Trạng thái', 'Chạy'], [['01-a', '—', '—', 'chưa làm', 'tmux']], PARTS, 'bad');
    ok(cli(['plan', bad]).code === 2 && cli(['next', bad]).code === 2, 'AC3.1: Chạy ngoài session|subagent|inline là lỗi dùng, exit 2');
    fs.writeFileSync(path.join(bad, 'design.md'), DESIGN(['Part', 'Phụ thuộc', 'Song song', 'Trạng thái', 'Chạy'], [['01-a', '—', '—', 'chưa làm', 'session']]));
    ok(cli(['plan', bad]).code === 0, 'AC3.1: Chạy session hợp lệ');

    // brief: ledger theo gốc repo của part; tài liệu ở checkout phiên gốc, chỉ đọc
    const brief = cli(['brief', multi, '02-b']).json?.brief ?? '';
    const docs = path.resolve(multi).replace(/\\/g, '/');
    const absOf = (text, label, repoDir, p, file) => {
      const m = text.match(new RegExp(`${label}[^\\n]*? (\\S+/\\.aip/runs/2026-12-08-multi/${p}/${file})`));
      if (!m || !path.isAbsolute(m[1])) return false;
      return same(path.dirname(path.dirname(path.dirname(path.dirname(path.dirname(m[1]))))), repoDir);
    };
    ok(absOf(brief, 'Ledger part:', web, '02-b', 'progress.md'), 'AC3.1: brief ghi ledger part là đường dẫn tuyệt đối ở gốc repo của part');
    ok(absOf(brief, 'agent_result vào', web, '02-b', 'report.md'), 'AC3.1: brief ghi report part là đường dẫn tuyệt đối ở gốc repo của part, không tương đối từ repo chứa design');
    ok(brief.includes(`${docs}/parts/02-b/plan.md`) && brief.includes(`${docs}/design.md`) && /chỉ đọc design\.md và plan\.md/.test(brief), 'AC5.1: brief ghi đường dẫn tuyệt đối tài liệu ở checkout phiên gốc kèm dòng chỉ đọc');
    const briefA = cli(['brief', multi, '01-a']).json?.brief ?? '';
    ok(absOf(briefA, 'Ledger part:', api, '01-a', 'progress.md') && absOf(briefA, 'agent_result vào', api, '01-a', 'report.md'), 'AC3.1: part ở repo . cũng ghi report và ledger tuyệt đối');
    const sessionBrief = cli(['brief', multi, '02-b', '--session']).json?.prompt ?? '';
    ok(absOf(sessionBrief, 'Ledger part:', web, '02-b', 'progress.md') && absOf(sessionBrief, 'agent_result vào', web, '02-b', 'report.md'), 'AC3.1: brief --session ghi report và ledger tuyệt đối (cwd là gốc repo của part)');
    const session = cli(['brief', multi, '02-b', '--session']).json;
    ok(session?.cwd && same(session.cwd, web), 'AC3.1: brief --session đặt cwd ở gốc repo của part');

    // consume ở repo thứ hai: hash và diff tính ở repo đó
    const report = path.join(multi, 'report.md');
    fs.writeFileSync(report, REPORT);
    const webHead = commit(web, 'src/b.mjs', 'export const b = 1;\n');
    const apiHead = commit(api, 'src/other.mjs', 'export const other = 1;\n');
    const merged = cli(['consume', multi, '02-b', report, '--base', webBase]);
    ok(merged.code === 0 && merged.json?.ok === true && merged.json.next === 'merge' && merged.json.out_of_scope.length === 0, 'AC3.2: consume diff ở repo của part (src/b.mjs của web trong Files) → merge');
    ok(merged.json?.hash === webHead && webHead !== apiHead, 'AC3.2: hash trong kết quả là HEAD của repo web, không phải repo của design.md');
    ok(!('verified' in (merged.json ?? {})), 'AC5.2: part có commit không mang verified');

    // part không có commit: chỉ kiểm chứng
    const noCommit = cli(['consume', multi, '02-b', report, '--base', webHead]);
    ok(noCommit.code === 0 && noCommit.json?.next === 'verify' && noCommit.json.verified === webHead && noCommit.json.hash === webHead, 'AC5.2: HEAD bằng --base → next verify, verified là HEAD của repo part');

    // part chạy song song commit trên nhánh worktree-<slug>-p<nn>; consume từ checkout gốc phải đọc nhánh đó, không đọc HEAD
    const svc = init('svc');
    const svcBase = commit(svc, 'src/base.mjs', 'export {};\n');
    const onBranch = (branch, fn) => {
      const exists = spawnSync('git', ['-C', svc, 'rev-parse', '--verify', '--quiet', `refs/heads/${branch}`]).status === 0;
      git(svc, exists ? ['checkout', '-q', branch] : ['checkout', '-q', '-b', branch]);
      try { return fn(); } finally { git(svc, ['checkout', '-q', '-']); }
    };
    const svcDesign = (name) => request(api, ['Part', 'Repo', 'Phụ thuộc', 'Song song', 'Trạng thái', 'Chạy'],
      [['02-b', '../svc', '—', '—', 'đang làm', 'session']], [['02-b', ['src/b.mjs']]], name);
    const par = svcDesign('par');
    const partHead = onBranch('worktree-par-p02', () => commit(svc, 'src/b.mjs', 'export const b = 1;\n'));
    const viaBranch = cli(['consume', par, '02-b', report, '--base', svcBase]);
    ok(viaBranch.code === 0 && viaBranch.json?.ok === true && viaBranch.json.next === 'merge' && viaBranch.json.hash === partHead && partHead !== svcBase,
      'AC5.2: nhánh part có commit trong Files, HEAD của checkout gốc bằng --base → next merge, hash là đầu nhánh part');
    ok(git(svc, ['rev-parse', 'HEAD']) === svcBase && !('verified' in (viaBranch.json ?? {})), 'AC5.2: nhánh part có commit không mang verified');

    const extraHead = onBranch('worktree-par-p02', () => commit(svc, 'src/extra.mjs', 'export const x = 1;\n'));
    const outside = cli(['consume', par, '02-b', report, '--base', svcBase]).json;
    ok(outside?.ok === false && outside.next === 'retry' && JSON.stringify(outside.out_of_scope) === JSON.stringify(['src/extra.mjs']) && outside.hash === extraHead,
      'AC3.2: nhánh part có file ngoài Files → ok false, next retry, out_of_scope đúng, hash là đầu nhánh part');

    const idle = svcDesign('idle');
    onBranch('worktree-idle-p02', () => undefined);
    const idleRes = cli(['consume', idle, '02-b', report, '--base', svcBase]).json;
    ok(idleRes?.ok === true && idleRes.next === 'verify' && idleRes.verified === svcBase && idleRes.hash === svcBase,
      'AC5.2: nhánh part tồn tại nhưng đầu nhánh bằng --base → next verify, verified là hash đó');

    // worker để thay đổi chưa commit trong worktree của nhánh part: không phải "chỉ kiểm chứng"
    const dirt = svcDesign('dirt');
    git(svc, ['branch', 'worktree-dirt-p02']);
    const wt = path.join(tmp, 'svc-wt');
    git(svc, ['worktree', 'add', '-q', wt, 'worktree-dirt-p02']);
    ok(!('uncommitted' in (cli(['consume', dirt, '02-b', report, '--base', svcBase]).json ?? {})) && cli(['consume', dirt, '02-b', report, '--base', svcBase]).json?.next === 'verify',
      'AC5.2: worktree của nhánh part sạch → vẫn verify, không có khoá uncommitted');
    fs.writeFileSync(path.join(wt, 'src', 'b.mjs'), 'export const b = 2;\n');
    const dirty = cli(['consume', dirt, '02-b', report, '--base', svcBase]).json;
    ok(dirty?.ok === true && dirty.next === 'merge' && dirty.uncommitted === true && !('verified' in dirty) && dirty.hash === svcBase,
      'AC5.2: nhánh part bằng --base nhưng worktree có file chưa commit trong Files → next merge, uncommitted true, không verified');
    fs.writeFileSync(path.join(wt, 'src', 'stray.mjs'), 'export const s = 1;\n');
    const dirtyOut = cli(['consume', dirt, '02-b', report, '--base', svcBase]).json;
    ok(dirtyOut?.ok === false && dirtyOut.next === 'retry' && dirtyOut.uncommitted === true && dirtyOut.out_of_scope.includes('src/stray.mjs'),
      'AC5.2: file chưa commit ngoài Files → retry, out_of_scope nêu file đó');

    // part commit thẳng lên nhánh gốc (không có nhánh part): thay đổi chưa commit ở checkout đang dùng
    const seq = init('seq');
    const seqBase = commit(seq, 'src/base.mjs', 'export {};\n');
    const seqDesign = request(api, ['Part', 'Repo', 'Phụ thuộc', 'Song song', 'Trạng thái', 'Chạy'],
      [['02-b', '../seq', '—', '—', 'đang làm', 'inline']], [['02-b', ['src/b.mjs']]], 'seq');
    fs.writeFileSync(path.join(seq, 'src', 'b.mjs'), 'export const b = 3;\n');
    const seqRes = cli(['consume', seqDesign, '02-b', report, '--base', seqBase]).json;
    ok(seqRes?.ok === true && seqRes.next === 'merge' && seqRes.uncommitted === true && !('verified' in seqRes),
      'AC5.2: không có nhánh part, HEAD bằng --base nhưng file chưa commit trong Files → next merge, uncommitted true');

    // nhánh part còn sót (đã merge, không xuất phát từ --base, bằng --base mà không còn worktree): worker part inline commit trên HEAD, consume phải đọc HEAD
    const stale = (name, setup) => {
      const repo = init(name);
      const c0 = commit(repo, 'src/base.mjs', 'export {};\n');
      const base = setup.base?.(repo, c0) ?? c0;
      setup.leftover(repo);
      const design = request(api, ['Part', 'Repo', 'Phụ thuộc', 'Song song', 'Trạng thái', 'Chạy'],
        [['02-b', `../${name}`, '—', '—', 'đang làm', 'inline']], [['02-b', ['src/b.mjs']]], name);
      const head = commit(repo, 'src/b.mjs', 'export const b = 9;\n');
      return { res: cli(['consume', design, '02-b', report, '--base', base]).json, head };
    };
    const branchName = (n) => `worktree-${n}-p02`;
    const staleMerged = stale('stalem', { leftover: (r) => {
      git(r, ['checkout', '-q', '-b', branchName('stalem')]);
      commit(r, 'src/b.mjs', 'export const b = 1;\n');
      git(r, ['checkout', '-q', '-']);
      git(r, ['merge', '-q', '--no-ff', '-m', 'merge part', branchName('stalem')]);
    } });
    ok(staleMerged.res?.ok === true && staleMerged.res.next === 'merge' && staleMerged.res.hash === staleMerged.head,
      'AC3.1: nhánh part sót đã merge vào HEAD, worker commit mới trên HEAD → consume đọc HEAD');
    const foreign = stale('stalef', {
      base: (r) => commit(r, 'src/other.mjs', 'export const o = 1;\n'),
      leftover: (r) => git(r, ['branch', branchName('stalef'), 'HEAD~1']),
    });
    ok(foreign.res?.ok === true && foreign.res.next === 'merge' && foreign.res.hash === foreign.head,
      'AC3.2: nhánh part không xuất phát từ --base → consume đọc HEAD');
    const idleNoWt = stale('stalen', { leftover: (r) => git(r, ['branch', branchName('stalen')]) });
    ok(idleNoWt.res?.ok === true && idleNoWt.res.next === 'merge' && idleNoWt.res.hash === idleNoWt.head,
      'AC3.3: nhánh part bằng --base và không còn worktree → consume đọc HEAD');

    // bảng bốn cột: consume mang hash và verified như nhau
    const four2 = cli(['consume', four, '01-a', report, '--base', apiHead]).json;
    ok(four2?.next === 'verify' && four2.verified === apiHead && four2.hash === apiHead, 'AC5.2: bảng bốn cột không commit cũng verify bằng HEAD của repo chứa design.md');
    const blocked = path.join(multi, 'blocked.md');
    fs.writeFileSync(blocked, 'agent_result:\n  status: blocked\n  summary: "x"\n  questions:\n    - "q?"\n');
    const b = cli(['consume', multi, '02-b', blocked, '--base', webHead]).json;
    ok(b?.next === 'blocked' && !('verified' in b), 'AC5.2: worker blocked không được verified');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
