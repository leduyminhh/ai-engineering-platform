// Pin: docs/requests/2026-12-08-orchestrator-mode-followup, part 01 — dispatch.mjs plan trả open_now/park_until,
// brief --session in tham số start_session. Chỉ đọc file, không ghi.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROWS = [
  '| 01-a | — | — | chưa làm |',
  '| 02-b | — | — | chưa làm |',
  '| 03-c | 01-a | — | chưa làm |',
  '| 04-d | — | — | merged abc1234 |',
  '| 05-e | 04-d, 01-a | — | chưa làm |',
  '| 06-f | — | — | đang làm |',
  '| 07-g | 04-d | — | chưa làm |',
];
const PARTS = ['01-a', '02-b', '03-c', '04-d', '05-e', '06-f', '07-g'];
const DESIGN = [
  '# Thiết kế: fixture',
  '',
  '## Bảng part',
  '| Part | Phụ thuộc | Song song | Trạng thái |',
  '|---|---|---|---|',
  ...ROWS,
  '',
  '## Ảnh hưởng spec',
  'Không ảnh hưởng: fixture.',
  '',
].join('\n');
const PLAN = (part) => [
  `# Part ${part} — plan`,
  '',
  `**Goal:** Làm phần ${part}.`,
  '',
  `### Task 1: Tạo ${part}`,
  '',
  '**Kind:** TOOLING',
  '**TDD:** có',
  '**Phủ AC:** AC1.1',
  '**Files:**',
  `- Create: \`src/${part}.mjs\``,
  '',
  '- [ ] **Step 1:** chạy `node test/fixture.test.mjs` và kỳ vọng exit 0.',
  '',
].join('\n');

export default async function run({ ok, ctx }) {
  const { fs, path, os, REPO_ROOT } = ctx;
  const scriptPath = path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'dispatch.mjs');
  if (!fs.existsSync(scriptPath)) { ok(false, 'AC1.1: dispatch.mjs tồn tại'); return; }

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-session-'));
  try {
    spawnSync('git', ['-C', root, 'init', '-q']);
    const dir = path.join(root, 'docs', 'requests', '2026-12-08-fixture');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
    for (const p of PARTS) {
      fs.mkdirSync(path.join(dir, 'parts', p), { recursive: true });
      fs.writeFileSync(path.join(dir, 'parts', p, 'plan.md'), PLAN(p));
    }
    const cli = (args) => {
      const r = spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' });
      let json = null;
      try { json = JSON.parse(r.stdout); } catch { /* exit 2 không in JSON */ }
      return { code: r.status, json };
    };
    const snapshot = () => {
      const h = createHash('sha256');
      const walk = (d) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
          if (e.name === '.git') continue;
          const f = path.join(d, e.name);
          if (e.isDirectory()) walk(f); else h.update(f).update(fs.readFileSync(f));
        }
      };
      walk(root);
      return h.digest('hex');
    };
    const before = snapshot();

    const plan = cli(['plan', dir]).json;
    ok(JSON.stringify(plan?.open_now) === JSON.stringify(['01-a', '02-b', '07-g']),
      'AC1.1: open_now gồm part chưa làm có mọi Phụ thuộc đã merged (không gồm merged, đang làm, part còn chờ)');
    ok(JSON.stringify(plan?.park_until) === JSON.stringify({ '03-c': ['01-a'], '05-e': ['01-a'] }),
      'AC1.1: park_until ánh xạ part chờ sang Phụ thuộc chưa merged (bỏ phụ thuộc đã merged)');
    ok(![...(plan?.open_now ?? []), ...Object.keys(plan?.park_until ?? {})].includes('06-f'),
      'AC1.1: part đang làm không nằm trong open_now hay park_until');

    const s = cli(['brief', dir, '02-b', '--session']);
    const top = fs.realpathSync.native(root);
    ok(s.code === 0 && JSON.stringify(Object.keys(s.json ?? {}).sort()) === JSON.stringify(['cwd', 'model', 'name', 'ok', 'part', 'prompt']),
      'AC6.2: brief --session in đúng ok, part, model, cwd, name, prompt');
    ok(s.json?.model === 'sonnet' && s.json?.name === 'fixture-p02'
      && s.json?.cwd && fs.realpathSync.native(path.resolve(s.json.cwd)) === top,
      'AC6.2: model sonnet, name bỏ tiền tố ngày kèm -p<nn>, cwd là gốc repo');
    ok(typeof s.json?.prompt === 'string' && s.json.prompt.includes('## Mục tiêu') && s.json.prompt.includes('src/02-b.mjs'),
      'AC6.2: prompt là brief hiện có');
    ok(cli(['brief', dir, '02-b']).json?.brief?.includes('## Mục tiêu'),
      'AC6.2: brief không --session giữ nguyên khoá brief');

    ok(snapshot() === before, 'AC6.2: cây fixture không đổi sau khi chạy plan và brief --session');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
