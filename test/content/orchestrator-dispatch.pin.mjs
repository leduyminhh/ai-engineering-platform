// Pin: docs/requests/2026-12-08-orchestrator-mode — dispatch.mjs (plan | brief | consume | next): chỉ đọc file, in JSON.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const GOOD_LINE = 'aip-report v1 from=part-02 status=completed hash=abc1234 tests=pass';
const DESIGN = (rows) => [
  '# Thiết kế: fixture',
  '',
  '## Bảng part',
  '| Part | Phụ thuộc | Song song | Trạng thái |',
  '|---|---|---|---|',
  ...rows,
  '',
  '## Ảnh hưởng spec',
  'Không ảnh hưởng: fixture.',
  '',
].join('\n');
const PLAN = (part, n, files) => [
  `# Part ${part} — plan`,
  '',
  `**Goal:** Làm phần ${part}.`,
  '',
  `### Task ${n}: Tạo ${part}`,
  '',
  '**Kind:** TOOLING',
  '**TDD:** có',
  '**Phủ AC:** AC1.1',
  '**Files:**',
  ...files.map((f) => `- Create: \`${f}\``),
  '',
  '- [ ] **Step 1:** chạy `node test/fixture.test.mjs` và kỳ vọng exit 0.',
  '',
].join('\n');

export default async function run({ ok, ctx }) {
  const { fs, path, os, REPO_ROOT } = ctx;
  const scriptPath = path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'dispatch.mjs');
  if (!fs.existsSync(scriptPath)) { ok(false, 'AC1.2: dispatch.mjs tồn tại'); return; }

  const roots = [];
  const repo = (designRows, parts) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-'));
    roots.push(root);
    const dir = path.join(root, 'docs', 'requests', '2026-12-08-fixture');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'design.md'), DESIGN(designRows));
    for (const [part, n, files] of parts) {
      fs.mkdirSync(path.join(dir, 'parts', part), { recursive: true });
      fs.writeFileSync(path.join(dir, 'parts', part, 'plan.md'), PLAN(part, n, files));
    }
    return { root, dir };
  };
  const cli = (args) => {
    const r = spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' });
    let json = null;
    try { json = JSON.parse(r.stdout); } catch { /* exit 2 không in JSON */ }
    return { code: r.status, json };
  };
  const git = (cwd, args) => spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' });

  const ROWS_BASE = [
    '| 01-a | — | — | merged abc1234 |',
    '| 02-b | 01-a | A | chưa làm |',
    '| 03-c | 01-a | A | chưa làm |',
    '| 04-d | 02-b, 03-c | — | chưa làm |',
  ];
  const PARTS = [
    ['01-a', 1, ['src/a.mjs']],
    ['02-b', 2, ['src/b.mjs']],
    ['03-c', 3, ['src/c.mjs']],
    ['04-d', 4, ['src/d.mjs']],
  ];

  try {
    // AC1.2: plan đọc Bảng part, nhóm và thứ tự đúng; không có P1/P2/P4 thì ok.
    const base = repo(ROWS_BASE, PARTS);
    const planOut = cli(['plan', base.dir]);
    ok(planOut.code === 0 && planOut.json?.ok === true, 'AC2.2: plan fixture sạch exit 0 và ok');
    ok(JSON.stringify(planOut.json?.order) === JSON.stringify(['01-a', '02-b', '03-c', '04-d']), 'AC2.2: plan trả thứ tự theo Phụ thuộc');
    ok(JSON.stringify(planOut.json?.groups?.A) === JSON.stringify(['02-b', '03-c']), 'AC2.2: plan gom nhóm A đúng');

    // AC2.2: hai part cùng nhóm ghi trùng file → P1 làm plan không ok
    const overlap = repo(ROWS_BASE, [
      ['01-a', 1, ['src/a.mjs']],
      ['02-b', 2, ['src/shared.mjs']],
      ['03-c', 3, ['src/shared.mjs']],
      ['04-d', 4, ['src/d.mjs']],
    ]);
    const overlapOut = cli(['plan', overlap.dir]);
    ok(overlapOut.code === 1 && overlapOut.json?.ok === false && JSON.stringify(overlapOut.json?.problems).includes('P1'),
      'AC2.2: trùng file trong nhóm Song song → plan ok false, nêu P1');

    // AC4.1: next chọn part kế chỉ từ file: 01 merged → 02 (chưa làm, phụ thuộc đã merged)
    const nextOut = cli(['next', base.dir]);
    ok(nextOut.code === 0 && nextOut.json?.next === '02-b', 'AC4.1: next chọn 02-b sau 01 merged');
    const after = repo([
      '| 01-a | — | — | merged abc1234 |',
      '| 02-b | 01-a | A | merged def5678 |',
      '| 03-c | 01-a | A | chưa làm |',
      '| 04-d | 02-b, 03-c | — | chưa làm |',
    ], PARTS);
    ok(cli(['next', after.dir]).json?.next === '03-c', 'AC4.1: next chọn 03-c khi 02 đã merged');

    // AC2.1: brief có đủ năm mục, nội dung lấy từ plan của part
    const briefOut = cli(['brief', base.dir, '02-b']);
    const brief = briefOut.json?.brief ?? '';
    for (const h of ['## Mục tiêu', '## File được ghi', '## Lệnh kiểm và kết quả mong đợi', '## Định dạng báo cáo', '## Đường dẫn ledger và plan']) {
      ok(brief.includes(h), `AC2.1: brief có mục ${h}`);
    }
    ok(brief.includes('src/b.mjs') && brief.includes('Làm phần 02-b'), 'AC2.1: brief lấy file và mục tiêu từ plan của part');

    // AC3.1: brief --ci có đủ cờ cap và allowedTools
    const ci = cli(['brief', base.dir, '02-b', '--ci']).json?.ci_command ?? '';
    ok(ci.includes('--permission-mode dontAsk') && ci.includes('--allowedTools') && ci.includes('--max-turns') && ci.includes('--max-budget-usd'),
      'AC3.1: ci_command có dontAsk, allowedTools, max-turns, max-budget-usd');

    // AC1.2, AC1.3: consume trên git thật
    const gitRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-git-'));
    roots.push(gitRepo);
    git(gitRepo, ['init', '-q']);
    git(gitRepo, ['config', 'user.email', 'fixture@example.invalid']);
    git(gitRepo, ['config', 'user.name', 'fixture']);
    fs.mkdirSync(path.join(gitRepo, 'src'), { recursive: true });
    fs.writeFileSync(path.join(gitRepo, 'src', 'base.mjs'), 'export {};\n');
    git(gitRepo, ['add', '.']);
    git(gitRepo, ['commit', '-q', '-m', 'base']);
    const baseSha = git(gitRepo, ['rev-parse', 'HEAD']).stdout.trim();
    const gitDir = path.join(gitRepo, 'docs', 'requests', '2026-12-08-fixture');
    fs.mkdirSync(path.join(gitDir, 'parts', '02-b'), { recursive: true });
    fs.writeFileSync(path.join(gitDir, 'design.md'), DESIGN(ROWS_BASE));
    fs.writeFileSync(path.join(gitDir, 'parts', '02-b', 'plan.md'), PLAN('02-b', 2, ['src/b.mjs']));
    fs.writeFileSync(path.join(gitDir, 'report.md'), 'agent_result:\n  status: completed\n  summary: "x"\n');
    fs.writeFileSync(path.join(gitRepo, 'src', 'b.mjs'), 'export const b = 1;\n');
    git(gitRepo, ['add', 'src/b.mjs']);
    git(gitRepo, ['commit', '-q', '-m', 'b']);
    const reportPath = path.join(gitDir, 'report.md');
    const inScope = cli(['consume', gitDir, '02-b', reportPath, '--base', baseSha, '--line', GOOD_LINE]);
    ok(inScope.code === 0 && inScope.json?.ok === true && inScope.json?.out_of_scope?.length === 0,
      'AC1.2: file trong Files của part → consume ok exit 0');

    fs.writeFileSync(path.join(gitRepo, 'src', 'extra.mjs'), 'export {};\n');
    git(gitRepo, ['add', 'src/extra.mjs']);
    git(gitRepo, ['commit', '-q', '-m', 'extra']);
    const outOfScope = cli(['consume', gitDir, '02-b', reportPath, '--base', baseSha, '--line', GOOD_LINE]);
    ok(outOfScope.code === 1 && outOfScope.json?.ok === false && outOfScope.json?.out_of_scope?.includes('src/extra.mjs'),
      'AC1.2: file ngoài Files → consume ok false, nêu src/extra.mjs');

    // Worker blocked không được đi nhánh merge dù result-check đạt: next phải là blocked.
    const blockedPath = path.join(gitDir, 'report-blocked.md');
    fs.writeFileSync(blockedPath, 'agent_result:\n  status: blocked\n  summary: "x"\n  questions:\n    - "Lệch Files?"\n');
    const blocked = cli(['consume', gitDir, '02-b', blockedPath, '--base', baseSha]);
    ok(blocked.json?.ok === false && blocked.json?.next === 'blocked' && blocked.json?.worker_status === 'blocked',
      'AC3.2: worker blocked → consume không ok, next blocked (không merge)');

    const oldStatus = cli(['consume', gitDir, '02-b', reportPath, '--base', baseSha, '--line', 'aip-report v1 from=part-02 status=complete hash=abc1234 tests=pass']);
    ok(oldStatus.code === 1 && oldStatus.json?.ok === false, 'AC1.3: dòng status=complete bị consume từ chối');

    // Không ghi file: hash các file của fixture không đổi sau khi chạy mọi lệnh.
    const sha = (p) => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
    const watched = [path.join(base.dir, 'design.md'), path.join(base.dir, 'parts', '02-b', 'plan.md')];
    const before = watched.map(sha);
    cli(['plan', base.dir]); cli(['next', base.dir]); cli(['brief', base.dir, '02-b', '--ci']);
    ok(watched.every((p, i) => sha(p) === before[i]), 'AC4.1: dispatch không ghi file nào của fixture');

    // Import chỉ node:* (script chỉ đọc file và gọi node:child_process)
    const src = fs.readFileSync(scriptPath, 'utf8');
    const imports = [...src.matchAll(/^import\s[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    ok(imports.length > 0 && imports.every((s) => s.startsWith('node:')), `AC1.2: chỉ import node:* (có: ${imports.join(', ')})`);

    // Đối số sai → exit 2
    ok(cli(['brief']).code === 2, 'AC1.2: brief thiếu đối số → exit 2');
    ok(cli(['consume', gitDir, '02-b', reportPath]).code === 2, 'AC1.2: consume thiếu --base → exit 2');
  } finally {
    for (const r of roots) fs.rmSync(r, { recursive: true, force: true });
  }
}
