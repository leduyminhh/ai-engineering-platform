// Contract 71: trần ký tự SKILL.md đã build (scripts/skill-size.mjs) — số đo thật không vượt 12.000 trừ file trong khoá, khoá chỉ hạ (AC3.3).
export default async function run({ ok, ctx }) {
  const { fs, path, pathToFileURL, REPO_ROOT } = ctx;
  const S = await import(pathToFileURL(path.join(REPO_ROOT, 'scripts', 'skill-size.mjs')).href);

  ok(S.DEFAULT_MAX === 12000, 'AC3.3 trần mặc định là 12.000 ký tự');

  // Ca fixture: số đo giả, độc lập với cây thật.
  const locked = { 'p/old': 15000 };
  ok(S.violations({ measured: { 'p/a': 12000, 'p/old': 14000 }, locked }).length === 0, 'AC3.3 file ≤ 12.000 và file trong khoá dưới trần đều hợp lệ');
  const fresh = S.violations({ measured: { 'p/new': 12001 }, locked });
  ok(fresh.length === 1 && fresh[0].id === 'p/new' && fresh[0].ceiling === 12000, 'AC3.3 ca âm: SKILL.md mới 12.001 ký tự không có trong khoá làm contract đỏ');
  const over = S.violations({ measured: { 'p/old': 15001 }, locked });
  ok(over.length === 1 && over[0].id === 'p/old' && over[0].ceiling === 15000, 'AC3.3 ca âm: file trong khoá vượt trần của nó làm contract đỏ');

  const lockedPair = { 'p/old': 15000, 'p/gone': 13000 };
  const lower = S.lockDecision({ measured: { 'p/old': 14000, 'p/gone': 11000 }, locked: lockedPair });
  ok(lower.action === 'write' && JSON.stringify(lower.lock) === JSON.stringify({ 'p/old': 14000 }), 'AC3.3 lockDecision: số đo thấp hơn → write, hạ trần và bỏ file đã ≤ 12.000');
  ok(S.lockDecision({ measured: { 'p/old': 15000, 'p/gone': 13000 }, locked: lockedPair }).action === 'keep', 'AC3.3 lockDecision: bằng → keep');
  const worse = S.lockDecision({ measured: { 'p/old': 15001, 'p/gone': 13000 }, locked: lockedPair });
  ok(worse.action === 'fail' && worse.lock === lockedPair, 'AC3.3 lockDecision: cao hơn → fail, không bao giờ nâng khoá');
  ok(S.lockDecision({ measured: { 'p/old': 14000, 'p/new': 12001 }, locked: lockedPair }).action === 'fail', 'AC3.3 lockDecision: file mới > 12.000 chưa có trong khoá → fail dù file khác đã hạ');
  ok(JSON.stringify(S.lockDecision({ measured: { 'p/x': 12001, 'p/y': 100 }, locked: null }).lock) === JSON.stringify({ 'p/x': 12001 }), 'AC3.3 lockDecision: chưa có khoá → ghi các file > 12.000 ở cỡ hiện tại');

  // Dữ liệu thật: build/ phải có sẵn (npm run build hoặc validate --build).
  const measured = S.measureSkills();
  ok(Object.keys(measured).length >= 50, `AC3.3 đo được ${Object.keys(measured).length} SKILL.md đã build (kỳ vọng ≥ 50)`);
  const lockPath = path.join(REPO_ROOT, 'test', 'skill-size.lock.json');
  ok(fs.existsSync(lockPath), 'AC3.3 có test/skill-size.lock.json');
  const lock = fs.existsSync(lockPath) ? JSON.parse(fs.readFileSync(lockPath, 'utf8')) : {};
  for (const [id, ceiling] of Object.entries(lock)) {
    ok(ceiling > S.DEFAULT_MAX, `AC3.3 khoá ${id}: trần ${ceiling} > 12.000 (file ≤ 12.000 không được ở trong khoá)`);
    ok(measured[id] !== undefined, `AC3.3 khoá ${id}: SKILL.md còn tồn tại`);
  }
  const bad = S.violations({ measured, locked: lock });
  ok(bad.length === 0, `AC3.3 mọi SKILL.md đã build ≤ trần của nó${bad.length ? ` — vượt: ${bad.map((b) => `${b.id} ${b.chars}>${b.ceiling}`).join(', ')}` : ''}`);

  // Dòng trỏ tới reference do part này tạo phải nêu điều kiện đọc, không thì model nạp thừa (AC3.2).
  const NEW_REFS = ['step-details.md', 'startup-details.md', 'template-index.md', 'task-loop-review.md', 'task-loop-parts.md', 'task-loop-ledger.md'];
  const bodies = [];
  for (const w of fs.readdirSync(path.join(REPO_ROOT, 'workflows'))) bodies.push(path.join('workflows', w, 'WORKFLOW.md'));
  for (const s of fs.readdirSync(path.join(REPO_ROOT, 'core', 'skills'))) bodies.push(path.join('core', 'skills', s, 'SKILL.md'));
  const condition = (line) => /đọc khi|ở bước|khi /i.test(line);
  const pointer = (line, name) => line.includes(`references/${name}`) || (name.startsWith('task-loop-') && line.includes(name));
  for (const rel of bodies) {
    const file = path.join(REPO_ROOT, rel);
    if (!fs.existsSync(file)) continue;
    const lines = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n');
    for (const name of NEW_REFS) {
      if (!fs.existsSync(path.join(path.dirname(file), 'references', name))) continue;
      const hits = lines.filter((l) => pointer(l, name));
      ok(hits.length > 0 && hits.every(condition), `AC3.2 ${rel.split(path.sep).join('/')}: mọi dòng trỏ ${name} nêu điều kiện đọc ("đọc khi"/"ở bước"/"khi")`);
    }
  }
  const fixtureLine = 'Chi tiết: `references/step-details.md`, mục Bước 3, đọc khi review báo lệch.';
  ok(condition(fixtureLine) && !condition('Xem `references/step-details.md`.'), 'AC3.2 fixture: dòng trỏ có điều kiện đọc qua, dòng trỏ trần bị bắt');
}
