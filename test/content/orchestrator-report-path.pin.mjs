// Pin: brief giao report ở checkout của worker (cô lập worktree của Claude Code chặn Write vào checkout gốc) và consume đọc đúng chỗ đó.
import { spawnSync } from 'node:child_process';

const DESIGN = [
  '# Thiết kế: fixture',
  '',
  '## Bảng part',
  '| Part | Phụ thuộc | Song song | Trạng thái |',
  '|---|---|---|---|',
  '| 01-a | — | — | chưa làm |',
  '| 02-b | — | A | chưa làm |',
  '| 03-c | — | A | chưa làm |',
  '',
].join('\n');
const PLAN = (part, n, file) => [
  `# Part ${part} — plan`,
  '',
  `### Task ${n}: Tạo ${part}`,
  '',
  '**Files:**',
  `- Create: \`${file}\``,
  '',
].join('\n');

export default async function run({ ok, ctx }) {
  const { fs, path, os, REPO_ROOT } = ctx;
  const scriptPath = path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'dispatch.mjs');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-report-'));
  const git = (cwd, args) => spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8' }).stdout.trim();
  const cli = (args) => JSON.parse(spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' }).stdout || 'null');
  const reportIn = (brief) => brief?.match(/agent_result vào (.+?\/report\.md)/)?.[1] ?? '';
  const under = (root, part) => path.join(root, '.aip', 'runs', '2026-12-08-fixture', part, 'report.md');
  const samePath = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();

  try {
    const main = path.join(tmp, 'main');
    fs.mkdirSync(main);
    git(main, ['init', '-q']);
    git(main, ['config', 'user.email', 'fixture@example.invalid']);
    git(main, ['config', 'user.name', 'fixture']);
    const request = path.join(main, 'docs', 'requests', '2026-12-08-fixture');
    for (const [part, n, file] of [['01-a', 1, 'src/a.mjs'], ['02-b', 2, 'src/b.mjs'], ['03-c', 3, 'src/c.mjs']]) {
      fs.mkdirSync(path.join(request, 'parts', part), { recursive: true });
      fs.writeFileSync(path.join(request, 'parts', part, 'plan.md'), PLAN(part, n, file));
    }
    fs.writeFileSync(path.join(request, 'design.md'), DESIGN);
    git(main, ['add', '.']);
    git(main, ['commit', '-q', '-m', 'base']);
    const base = git(main, ['rev-parse', 'HEAD']);
    const rootWt = path.join(tmp, 'root-wt');
    git(main, ['worktree', 'add', '-q', '-b', 'feature/fixture', rootWt]);
    const partWt = path.join(tmp, 'p02');
    git(main, ['worktree', 'add', '-q', '-b', 'worktree-fixture-p02', partWt, 'feature/fixture']);
    const dir = path.join(rootWt, 'docs', 'requests', '2026-12-08-fixture');

    const brief = cli(['brief', dir, '02-b'])?.brief ?? '';
    const report = reportIn(brief);
    ok(samePath(report, under(partWt, '02-b')), `brief: part có worktree ghi report trong worktree của part (nhận: ${report})`);
    ok(brief.includes('.aip/.gitignore'), 'brief: dặn tạo .aip/.gitignore ở nơi ghi report');
    ok(samePath(reportIn(cli(['brief', dir, '01-a'])?.brief), under(rootWt, '01-a')), 'brief: part tuần tự ghi report ở checkout của phiên gốc, kể cả khi đó là worktree');
    const parked = reportIn(cli(['brief', dir, '03-c'])?.brief);
    ok(parked === '<gốc checkout của part>/.aip/runs/2026-12-08-fixture/03-c/report.md', `brief: part Song song chưa có worktree không chỉ về checkout gốc (nhận: ${parked})`);

    // Vòng brief → worker → consume; worker quên .gitignore thì report vẫn không tính là file ngoài phạm vi.
    fs.mkdirSync(path.join(partWt, 'src'), { recursive: true });
    fs.writeFileSync(path.join(partWt, 'src', 'b.mjs'), 'export const b = 1;\n');
    git(partWt, ['add', 'src/b.mjs']);
    git(partWt, ['commit', '-q', '-m', 'b']);
    fs.mkdirSync(path.dirname(under(partWt, '02-b')), { recursive: true });
    fs.writeFileSync(under(partWt, '02-b'), 'agent_result:\n  status: completed\n  summary: "x"\n');
    const got = cli(['consume', dir, '02-b', under(partWt, '02-b'), '--base', base]);
    ok(got?.next === 'merge' && got.out_of_scope?.length === 0 && !got.uncommitted,
      `consume: report trong worktree của part đọc được và .aip/ không tính vào phạm vi (nhận: ${JSON.stringify(got)})`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
