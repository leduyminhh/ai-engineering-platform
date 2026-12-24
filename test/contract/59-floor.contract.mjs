// Contract 59: floor tĩnh (scripts/floor-score.mjs) — số đo xác định, không vượt khoá, khoá chỉ hạ (AC5.5, AC5.6).
export default async function run({ ok, ctx }) {
  const { fs, path, pathToFileURL, REPO_ROOT } = ctx;
  const F = await import(pathToFileURL(path.join(REPO_ROOT, 'scripts', 'floor-score.mjs')).href);
  const hook = await import(pathToFileURL(path.join(REPO_ROOT, 'core', 'hooks', 'scripts', 'session-start.mjs')).href);

  const KEYS = ['baseline', 'claudeMd', 'claudeTemplates', 'skillListing', 'agentListing', 'bootstrap'];
  const a = F.measureFloor({ root: REPO_ROOT });
  const b = F.measureFloor({ root: REPO_ROOT });
  ok(JSON.stringify(a) === JSON.stringify(b), 'AC5.5 measureFloor hai lần trên cây không đổi cho cùng kết quả');
  ok(KEYS.every((k) => Number.isInteger(a.components[k]) && a.components[k] > 0), 'AC5.5 đủ sáu thành phần, mỗi thành phần là số nguyên dương');
  ok(a.total === KEYS.reduce((s, k) => s + a.components[k], 0), 'AC5.5 tổng bằng tổng các thành phần');
  ok(typeof hook.BOOTSTRAP === 'string' && a.components.bootstrap === [...hook.BOOTSTRAP].length, 'AC5.5 bootstrap đo từ hằng BOOTSTRAP của session-start, theo code point');

  // html-maintainer-notes AC1.1: chú thích HTML khối không vào ngữ cảnh nên không đếm; chú thích giữa dòng, không đóng hoặc trong fenced code giữ nguyên.
  const strip = F.stripBlockComments;
  ok(typeof strip === 'function', 'html-maintainer-notes AC1.1 floor-score xuất stripBlockComments');
  if (typeof strip === 'function') {
    const cases = [
      ['a\n<!-- x -->\nb\n', 'a\nb\n', 'chú thích một dòng bị bỏ cùng xuống dòng'],
      ['a\n  <!--\nx\n-->  \nb', 'a\nb', 'chú thích nhiều dòng thụt đầu dòng bị bỏ cả khối'],
      ['a <!-- x --> b\n', 'a <!-- x --> b\n', 'chú thích giữa dòng giữ nguyên'],
      ['```\n<!-- x -->\n```\n', '```\n<!-- x -->\n```\n', 'trong fence ``` giữ nguyên'],
      ['~~~md\n<!-- x -->\n~~~\n', '~~~md\n<!-- x -->\n~~~\n', 'trong fence ~~~ giữ nguyên'],
      ['a\n<!-- x\nb\n', 'a\n<!-- x\nb\n', 'chú thích không đóng giữ nguyên'],
      ['a\r\n<!-- x -->\r\nb', 'a\nb', 'CRLF chuẩn hoá về LF trước khi bỏ'],
      ['a\n<!-- x --> t\nb\n', 'a\n<!-- x --> t\nb\n', 'còn chữ sau --> giữ nguyên'],
      ['````\n```\n<!-- x -->\n````\n', '````\n```\n<!-- x -->\n````\n', 'fence 4 dấu không bị fence 3 dấu đóng sớm'],
    ];
    for (const [input, want, name] of cases) ok(strip(input) === want, `html-maintainer-notes AC1.1 ${name}`);
    const template = fs.readFileSync(path.join(REPO_ROOT, 'core', 'agents', 'AGENTS.template.md'), 'utf8');
    ok(a.components.baseline === [...strip(template)].length, 'html-maintainer-notes AC1.3 measureFloor đo baseline qua stripBlockComments');
  }

  const lockPath = path.join(REPO_ROOT, 'test', 'floor', 'floor.lock.json');
  ok(fs.existsSync(lockPath), 'AC5.6 có test/floor/floor.lock.json');
  if (fs.existsSync(lockPath)) {
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    for (const k of KEYS) ok(a.components[k] <= lock.components[k], `AC5.6 ${k} ${a.components[k]} <= khoá ${lock.components[k]}`);
    ok(a.total <= lock.total, `AC5.6 tổng ${a.total} <= khoá ${lock.total}`);
  }

  const mk = (delta, key) => {
    const m = { components: { ...a.components }, total: a.total };
    if (key) { m.components[key] += delta; m.total += delta; } else { for (const k of KEYS) m.components[k] += delta; m.total += delta * KEYS.length; }
    return m;
  };
  const locked = mk(0);
  ok(F.lockDecision({ measured: mk(-5), locked }).action === 'write', 'AC5.6 lockDecision: đo thấp hơn → write');
  ok(JSON.stringify(F.lockDecision({ measured: mk(-5), locked }).lock) === JSON.stringify(mk(-5)), 'AC5.6 lockDecision: khoá mới bằng số đo thấp hơn');
  ok(F.lockDecision({ measured: mk(0), locked }).action === 'keep', 'AC5.6 lockDecision: bằng → keep');
  ok(F.lockDecision({ measured: mk(1, 'skillListing'), locked }).action === 'fail', 'AC5.6 lockDecision: một thành phần cao hơn → fail, không nâng');
  ok(F.lockDecision({ measured: mk(1, 'skillListing'), locked }).lock === locked, 'AC5.6 lockDecision: fail giữ nguyên khoá cũ');
  const mixed = { components: { ...a.components, skillListing: a.components.skillListing - 10, bootstrap: a.components.bootstrap + 1 }, total: a.total - 9 };
  ok(F.lockDecision({ measured: mixed, locked }).action === 'fail', 'AC5.6 lockDecision: một thành phần hạ nhưng thành phần khác tăng → fail');
  ok(F.lockDecision({ measured: mk(0), locked: null }).action === 'write', 'AC5.6 lockDecision: chưa có khoá → write');
  // Ca âm: số đo vượt khoá thật thì phải bị bắt (cùng phép so của contract này).
  const over = mk(1, 'baseline');
  ok(over.components.baseline > locked.components.baseline && F.lockDecision({ measured: over, locked }).action === 'fail', 'AC5.6 ca âm: số đo > khoá làm contract đỏ');
}
