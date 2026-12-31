// Contract 98: ledger.mjs từ chối dòng rác (request 2026-12-30-aip-incident-fixes, mục 1).
export default async function run({ ok, ctx }) {
  const { fs, path, os, pathToFileURL, REPO_ROOT } = ctx;
  const L = await import(pathToFileURL(path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'ledger.mjs')).href);

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-junk-'));
  const capture = (fn) => {
    const out = [];
    const [lo, le] = [console.log, console.error];
    console.log = (...a) => out.push(a.join(' ')); console.error = () => {};
    try { return { code: fn(), out: out.join('\n') }; } finally { console.log = lo; console.error = le; }
  };
  try {
    const plan = path.join(root, 'docs', 'requests', '2026-12-30-junk', 'plan.md');
    fs.mkdirSync(path.dirname(plan), { recursive: true });
    fs.writeFileSync(plan, '# Plan\n');
    const deps = {
      cwd: root,
      git: (args) => {
        if (args.includes('--show-toplevel')) return root;
        if (args.includes('--git-common-dir')) return path.join(root, '.git');
        throw new Error(`git lạ: ${args.join(' ')}`);
      },
    };
    const file = path.join(root, '.aip', 'runs', '2026-12-30-junk', 'root', 'progress.md');
    const read = () => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
    const send = (line) => capture(() => L.main([plan, line], deps));
    ok(send('Task 1: start (base abc1234)').code === 0, 'ledger.mjs: dòng mồi ghi được');

    const rejected = (line, why) => {
      const before = read();
      const r = send(line);
      ok(r.code === 2 && read() === before, `ledger.mjs từ chối ${why} ${JSON.stringify(line)}: exit 2, không ghi (exit ${r.code})`);
    };
    for (const line of ['--help', '--minor', '--incident Task 1', 'ghi chú\n--help']) rejected(line, 'dòng mở đầu bằng "--" không phải cờ đọc');
    for (const line of [
      'Task 3: minor (deferred): x',
      'minor (deferred) x',
      ' minor (deferred): x',
      'Minor (deferred): x',
      'minor (deferred):x',
      'minor (deferred): ',
      'Task 3 minor (deferred): x',
      'Task 3 — minor (deferred): x',
      '[01-a] minor (deferred): x',
      '**minor (deferred):** x',
    ]) rejected(line, 'dòng minor hoãn sai dạng');

    // Ca hợp lệ: luật từ chối mới không được chặn nhầm các dòng này.
    const accepted = [
      'minor (deferred): x — task 3',
      'minor (deferred):  x',
      'Ruling: nâng minor (deferred) thành major — vi phạm AC — sót lỗi',
      'Task 2: complete (commits a..b, 1 minor (deferred))',
      'đối chiếu bằng git log --oneline trước khi review',
    ];
    for (const line of accepted) {
      const r = send(line);
      ok(r.code === 0 && read().endsWith(`${line}\n`), `ledger.mjs vẫn nhận dòng hợp lệ ${JSON.stringify(line)} (exit ${r.code})`);
    }

    // Chiều đọc giữ startsWith: ledger cũ có "minor (deferred):x" không được biến mất khỏi review cuối.
    // Request riêng để kết quả không phụ thuộc các ca từ chối ở trên.
    const oldPlan = path.join(root, 'docs', 'requests', '2026-12-30-old', 'plan.md');
    const oldFile = path.join(root, '.aip', 'runs', '2026-12-30-old', 'root', 'progress.md');
    fs.mkdirSync(path.dirname(oldPlan), { recursive: true });
    fs.mkdirSync(path.dirname(oldFile), { recursive: true });
    fs.writeFileSync(oldPlan, '# Plan\n');
    fs.writeFileSync(oldFile, 'minor (deferred):x\nminor (deferred):  y\nminor (deferred): z — task 1\nTask 2: complete (commits a..b, 1 minor (deferred))\n');
    const minors = capture(() => L.main([oldPlan, '--minors'], deps));
    ok(minors.code === 0 && minors.out === '- [root] minor (deferred):x\n- [root] minor (deferred):  y\n- [root] minor (deferred): z — task 1',
      `--minors liệt kê mọi dòng mở đầu bằng "minor (deferred):", gồm dạng cũ (được ${JSON.stringify(minors.out)})`);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
