// Pin: docs/requests/2026-12-08-orchestrator-mode-followup, part 04 — dispatch.mjs status (AC4.1, AC4.2):
// trạng thái từng part từ ledger và git log của repo part, "im lặng" chỉ khi ledger và commit cùng quá ngưỡng, chỉ đọc.
import { spawnSync } from 'node:child_process';

const REQ = '2026-12-08-fixture';
const MIN = 60_000;
const CLOSED = ['merged', 'bỏ', 'chưa làm', 'đang làm', 'im lặng'];
const DESIGN = (rows) => [
  '# Thiết kế: fixture', '', '## Bảng part', '| Part | Phụ thuộc | Song song | Trạng thái | Repo |', '|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.join(' | ')} |`), '', '## Ảnh hưởng spec', 'Không ảnh hưởng: fixture.', '',
].join('\n');

export default async function run({ ok, ctx }) {
  const { fs, path, os, REPO_ROOT } = ctx;
  const scriptPath = path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'dispatch.mjs');
  if (!fs.existsSync(scriptPath)) { ok(false, 'AC4.1: dispatch.mjs tồn tại'); return; }

  const cli = (args) => {
    const r = spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8' });
    let json = null;
    try { json = JSON.parse(r.stdout); } catch { /* exit 2 không in JSON */ }
    return { code: r.status, json };
  };
  const git = (cwd, args, date) => spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: { ...process.env, ...(date ? { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } : {}) } }).stdout.trim();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-status-'));
  const init = (name, commitDate) => {
    const dir = path.join(tmp, name);
    fs.mkdirSync(dir, { recursive: true });
    git(dir, ['init', '-q']);
    git(dir, ['config', 'user.email', 'fixture@example.invalid']);
    git(dir, ['config', 'user.name', 'fixture']);
    fs.writeFileSync(path.join(dir, 'base.txt'), 'x\n');
    git(dir, ['add', 'base.txt']);
    git(dir, ['commit', '-q', '-m', 'base'], commitDate);
    return dir;
  };
  // Ledger đặt ở gốc repo của part; mtime lùi `ageMin` phút để dựng ca im lặng mà không phải ngủ.
  const ledger = (repoDir, part, lines, ageMin) => {
    const file = path.join(repoDir, '.aip', 'runs', REQ, part, 'progress.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${lines.join('\n')}\n`);
    const t = (Date.now() - ageMin * MIN) / 1000;
    fs.utimesSync(file, t, t);
  };
  const snapshot = (dir) => fs.readdirSync(dir, { recursive: true }).sort()
    .map((f) => { const s = fs.statSync(path.join(dir, f)); return `${f}|${s.isFile() ? s.size : 'd'}|${s.mtimeMs}`; }).join('\n');

  try {
    const old = new Date(Date.now() - 120 * MIN).toISOString();
    const api = init('api', old);
    const web = init('web', new Date().toISOString());
    const dir = path.join(api, 'docs', 'requests', REQ);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'design.md'), DESIGN([
      ['01-a', '—', '—', 'merged abc1234', '.'], ['02-b', '—', '—', 'đang làm', '.'], ['03-c', '02-b', '—', 'chưa làm', '.'],
      ['04-d', '—', '—', 'đang làm', '.'], ['05-e', '—', '—', 'đang làm', '../web'], ['06-f', '—', '—', 'đang làm', '.'],
      ['07-g', '—', '—', 'đang làm', '.'], ['08-h', '—', '—', 'đang làm', '.'], ['09-i', '—', '—', 'bỏ', '.'], ['10-j', '01-a', '—', 'chưa làm', '.'],
    ]));
    ledger(api, '02-b', ['# Ledger', 'Task 1: start (base a1)', 'Task 1: complete (commits a..b)', 'Task 2: start (base b2)'], 4);
    ledger(api, '04-d', ['# Ledger', 'Task 3: start (base c3)'], 60);
    ledger(web, '05-e', ['# Ledger', 'Task 1: start (base d4)'], 60);
    ledger(api, '06-f', ['Task 1: start (base e5)'], 29);
    ledger(api, '07-g', ['Task 1: start (base f6)'], 31);
    ledger(api, '08-h', ['Task 1: complete (commits a..b)', 'Part: complete abc1234'], 90);

    const before = snapshot(tmp);
    const res = cli(['status', dir]);
    const by = (r, part) => r.json?.parts?.find((p) => p.part === part);
    ok(res.code === 0 && res.json?.ok === true && Array.isArray(res.json.parts) && typeof res.json.line === 'string', 'AC4.2: status in JSON {ok, parts, line}, exit 0');
    ok(res.json?.parts?.every((p) => CLOSED.includes(p.state) && (p.report_user === (p.state === 'im lặng'))), 'AC4.1: state thuộc tập đóng và chỉ im lặng mang report_user true');
    ok(by(res, '01-a')?.state === 'merged' && by(res, '09-i')?.state === 'bỏ', 'AC4.2: part merged và bỏ giữ state tương ứng');

    const b = by(res, '02-b');
    ok(b?.state === 'đang làm' && b.report_user === false && b.task === 2 && b.repo === '.', 'AC4.1: ledger mới (4 phút), commit cũ 2 giờ → đang làm, không báo người dùng, task đang làm là Task 2');
    const d = by(res, '04-d');
    ok(d?.state === 'im lặng' && d.report_user === true && d.task === 3 && typeof d.last_activity === 'string', 'AC4.1: ledger 60 phút và commit 2 giờ → im lặng, report_user true');
    const e = by(res, '05-e');
    ok(e?.state === 'đang làm' && e.report_user === false && e.repo === '../web', 'AC4.1: ledger cũ nhưng commit mới ở repo của part → đang làm (git log chạy ở repo part)');
    ok(by(res, '06-f')?.state === 'đang làm' && by(res, '07-g')?.state === 'im lặng', 'AC4.1: ranh giới ngưỡng 30 phút mặc định (29 phút còn làm, 31 phút im lặng)');
    const h = by(res, '08-h');
    ok(h?.state === 'đang làm' && h.report_user === false && h.task === null, 'AC4.2: part đã ghi Part: complete không bị coi là im lặng');

    const c = by(res, '03-c');
    ok(c?.state === 'chưa làm' && JSON.stringify(c.waiting_on) === JSON.stringify(['02-b']) && c.report_user === false, 'AC4.2: part chưa làm liệt kê Phụ thuộc chưa merged vào waiting_on');
    ok(JSON.stringify(by(res, '10-j')?.waiting_on) === '[]', 'AC4.2: Phụ thuộc đã merged không vào waiting_on');

    const line = res.json?.line ?? '';
    ok(!line.includes('\n') && ['02-b', '03-c', '04-d', '05-e', '06-f', '07-g', '08-h'].every((p) => line.includes(p)) && line.includes('03-c chờ 02-b') && line.includes('02-b đang làm Task 2'),
      'AC4.2: line một dòng, có đủ từng part chưa xong, nêu task đang làm và chờ gì');

    ok(cli(['status', dir, '--stale-minutes', '10']).json?.parts?.find((p) => p.part === '06-f')?.state === 'im lặng', 'AC4.1: --stale-minutes 10 hạ ngưỡng (06-f 29 phút → im lặng)');
    ok(cli(['status', dir, '--stale-minutes', '3']).json?.parts?.find((p) => p.part === '02-b')?.state === 'im lặng', 'AC4.1: --stale-minutes 3 → 02-b (4 phút) im lặng');
    ok(cli(['status', dir, '--stale-minutes', '120']).json?.parts?.every((p) => p.report_user === false), 'AC4.1: --stale-minutes 120 → không part nào im lặng');
    ok(cli(['status', dir, '--stale-minutes', 'abc']).code === 2 && cli(['status', dir, '--stale-minutes', '0']).code === 2, 'AC4.1: --stale-minutes không phải số dương là lỗi dùng, exit 2');

    ok(snapshot(tmp) === before, 'AC4.1: status không ghi file (cây thư mục không đổi)');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
