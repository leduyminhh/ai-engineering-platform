// Contract 98: ledger.mjs --rulings và workspaceDirs (request 2026-11-11-reasoning-review, AC2.1–AC2.6).
export default async function run({ ok, ctx }) {
  const { fs, path, os, pathToFileURL, REPO_ROOT } = ctx;
  const S = path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'scripts');
  const L = await import(pathToFileURL(path.join(S, 'ledger.mjs')).href);
  const W = await import(pathToFileURL(path.join(S, 'workspace.mjs')).href);

  // AC2.2, AC2.3: cờ theo từng dòng
  {
    const f = (line) => L.rulingFlags(line);
    const has = (line, flag) => f(line).flags.includes(flag);
    ok(has('Ruling: a — b', 'thiếu phần'), 'AC2.2: hai phần → cờ thiếu phần');
    ok(f('Ruling: a — b — c').flags.length === 0, 'AC2.2: ba phần → không cờ');
    const rr = f('Ruling: a — b — c — chạy lại: `x — y`');
    ok(rr.flags.length === 0 && rr.rerun === 'x — y', 'AC2.2: lệnh chạy lại chứa " — " không làm đếm sai phần, rerun = lệnh');
    ok(f('Ruling: ngoài AC, đổi hành vi — major lỗi — task 2 — đổi API').flags.length === 0, 'AC2.2: Ruling bốn phần không bị cờ');
    for (const line of ['Ruling: giữ timeout — đo 40ms dưới ngưỡng — chậm khi tải cao', 'Ruling: hoãn — test xanh sau sửa — lọt lỗi',
      'Ruling: hoãn — lệnh trả exit 0 — lọt lỗi', 'Ruling: giữ — đã đo trên máy dev — sai số', 'Ruling: giữ — tải 120 req/s ổn — quá tải']) {
      ok(has(line, 'số đo không có lệnh chạy lại'), `AC2.3: số đo không lệnh → cờ: ${line}`);
    }
    const ok3 = f('Ruling: giữ timeout — đo 40ms dưới ngưỡng — chậm khi tải cao — chạy lại: `npm test`');
    ok(ok3.flags.length === 0 && ok3.rerun === 'npm test', 'AC2.3: có chạy lại → không cờ số đo, rerun = npm test');
    for (const line of ['Ruling: cách chạy subagent — người dùng chọn — mất review', 'Ruling: giữ — đoạn văn bypass lần đầu — thấp']) {
      ok(f(line).flags.length === 0, `AC2.3: không số đo → không cờ: ${line}`);
    }
  }

  const gitFake = (root) => (args) => {
    if (args.includes('--show-toplevel')) return root;
    if (args.includes('--git-common-dir')) return path.join(root, '.git');
    throw new Error(`git lạ: ${args.join(' ')}`);
  };
  const capture = (fn) => {
    const out = []; const err = [];
    const [lo, le] = [console.log, console.error];
    console.log = (...a) => out.push(a.join(' ')); console.error = (...a) => err.push(a.join(' '));
    try { return { code: fn(), out: out.join('\n'), err: err.join('\n') }; } finally { console.log = lo; console.error = le; }
  };

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-rulings-'));
  try {
    const reqDir = path.join(root, 'docs', 'requests', '2026-11-11-x');
    fs.mkdirSync(reqDir, { recursive: true });
    const plan = path.join(reqDir, 'plan.md');
    fs.writeFileSync(plan, '# Plan\n');
    const deps = { cwd: root, git: gitFake(root) };

    // AC2.6: workspaceDirs tính cùng request/part/plan như resolveWorkspace mà không tạo thư mục
    const d = W.workspaceDirs(reqDir, deps);
    ok(d.request === '2026-11-11-x' && d.part === 'root' && d.plan === plan && !fs.existsSync(path.join(root, '.aip')),
      'AC2.6: workspaceDirs trả request/part/plan, không tạo .aip');

    // AC2.4: chưa có .aip → "(không có Ruling)", exit 0, không tạo .aip
    const none = capture(() => L.main([plan, '--rulings'], deps));
    ok(none.code === 0 && none.out.includes('(không có Ruling)') && !fs.existsSync(path.join(root, '.aip')),
      'AC2.4: chưa có .aip → in (không có Ruling), exit 0, không tạo .aip');
    const bare = capture(() => L.main(['--rulings'], deps));
    ok(bare.code === 2 && !fs.existsSync(path.join(root, '.aip')), 'AC2.4: ledger.mjs --rulings không có plan → exit 2, không ghi');

    // AC2.5: ghi Ruling hai/ba/bốn phần vẫn exit 0
    const lines = ['Ruling: nhóm A chạy tuần tự — chung file', 'Ruling: giữ timeout — đo 40ms — chậm khi tải cao',
      'Ruling: hoãn major: x — đã có test — lọt lỗi — chạy lại: `npm test`'];
    for (const l of lines) ok(capture(() => L.main([plan, l], deps)).code === 0, `AC2.5: ghi dòng Ruling vẫn exit 0: ${l}`);

    // Hồi quy: đối số dòng thứ hai từng bị bỏ âm thầm (exit 0); thừa đối số phải exit 2 và không ghi
    const written = path.join(root, '.aip', 'runs', '2026-11-11-x', 'root', 'progress.md');
    const beforeExtra = fs.readFileSync(written, 'utf8');
    const extra = capture(() => L.main([plan, 'Task 1: complete (commits a..b, review clean)', 'minor (deferred): x — task 1'], deps));
    ok(extra.code === 2 && fs.readFileSync(written, 'utf8') === beforeExtra, `ledger.mjs thừa đối số dòng → exit 2, không ghi dòng nào (exit ${extra.code})`);

    // AC2.1: root + part, kèm nguồn; ledger không đổi sau --rulings
    const partFile = path.join(root, '.aip', 'runs', '2026-11-11-x', '02-api', 'progress.md');
    fs.mkdirSync(path.dirname(partFile), { recursive: true });
    fs.writeFileSync(partFile, '# Ledger part\nTask 1: complete (commits a..b, review clean)\nRuling: chọn A — vì B — nếu sai C\n');
    const rootFile = path.join(root, '.aip', 'runs', '2026-11-11-x', 'root', 'progress.md');
    const before = fs.readFileSync(rootFile, 'utf8');
    const all = capture(() => L.main([plan, '--rulings'], deps));
    ok(all.code === 0, 'AC2.1: --rulings exit 0 kể cả khi có cờ');
    ok(lines.every((l) => all.out.includes(`[root] ${l}`)) && all.out.includes('[02-api] Ruling: chọn A — vì B — nếu sai C'),
      'AC2.1: in mọi Ruling của root và part kèm nguồn');
    ok(all.out.indexOf('[root]') < all.out.indexOf('[02-api]'), 'AC2.1: root đứng trước part');
    ok(/thiếu phần/.test(all.out) && /số đo không có lệnh chạy lại/.test(all.out) && /chạy lại: npm test/.test(all.out),
      'AC2.2, AC2.3: output kèm cờ và lệnh chạy lại');
    ok(fs.readFileSync(rootFile, 'utf8') === before && !before.includes('--rulings'), 'AC2.4: --rulings không ghi dòng nào vào ledger');

    // AC2.1: --minors liệt kê dòng "minor (deferred):" của root rồi part, chỉ đọc
    const minors = ['minor (deferred): thiếu ca biên — task 1', 'minor (deferred): đặt tên chưa rõ — task 2'];
    for (const m of minors) ok(capture(() => L.main([plan, m], deps)).code === 0, `AC2.1: ghi dòng minor vẫn exit 0: ${m}`);
    fs.appendFileSync(partFile, 'minor (deferred): thiếu log — task 1\nminor deferred: sai tiền tố — task 3\n');
    const rootBefore = fs.readFileSync(rootFile, 'utf8');
    const mn = capture(() => L.main([plan, '--minors'], deps));
    ok(mn.code === 0 && mn.out.split('\n').join('|') === `- [root] ${minors[0]}|- [root] ${minors[1]}|- [02-api] minor (deferred): thiếu log — task 1`,
      'AC2.1: --minors in đúng ba dòng, root trước part, bỏ dòng sai tiền tố');
    ok(fs.readFileSync(rootFile, 'utf8') === rootBefore, 'AC2.1: --minors không ghi dòng nào vào ledger');

    // Request chưa có .aip: in "(không có minor hoãn)", không tạo thư mục
    const root2 = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-minors-'));
    try {
      const plan2 = path.join(root2, 'docs', 'requests', '2026-11-11-y', 'plan.md');
      fs.mkdirSync(path.dirname(plan2), { recursive: true });
      fs.writeFileSync(plan2, '# Plan\n');
      const none2 = capture(() => L.main([plan2, '--minors'], { cwd: root2, git: gitFake(root2) }));
      ok(none2.code === 0 && none2.out === '(không có minor hoãn)' && !fs.existsSync(path.join(root2, '.aip')),
        'AC2.1: chưa có .aip → in (không có minor hoãn), exit 0, không tạo .aip');
    } finally {
      fs.rmSync(root2, { recursive: true, force: true });
    }

    // --minors ở vị trí đối số đầu là cách dùng sai
    const bareMinors = capture(() => L.main(['--minors'], deps));
    ok(bareMinors.code === 2 && fs.readFileSync(rootFile, 'utf8') === rootBefore, 'AC2.1: ledger.mjs --minors không có plan → exit 2, không ghi');

    // AC4.1 (request 2026-12-08-runtime-signal-capture): --incidents in dòng Sự cố: của root rồi part, cờ thiếu phần, so tiền tố sau NFC, chỉ đọc
    const noInc = capture(() => L.main([plan, '--incidents'], deps));
    ok(noInc.code === 0 && noInc.out === '(không có Sự cố)', 'AC4.1: chưa có dòng Sự cố: → in (không có Sự cố), exit 0');
    const incidents = ['Sự cố: chạy nhầm lệnh build — task-loop.md — Task 2', 'Sự cố: thiếu phần'];
    for (const l of incidents) ok(capture(() => L.main([plan, l], deps)).code === 0, `AC4.1: ghi dòng Sự cố: vẫn exit 0: ${l}`);
    const nfd = 'Sự cố: đọc sai brief — implementer.md — Task 1'.normalize('NFD');
    fs.appendFileSync(partFile, `${nfd}\n`);
    const incBefore = fs.readFileSync(rootFile, 'utf8');
    const inc = capture(() => L.main([plan, '--incidents'], deps));
    const entries = inc.out.split('\n').filter((l) => l.startsWith('- ['));
    ok(inc.code === 0 && entries.length === 3, `AC4.1: in đủ 2 dòng root + 1 dòng part (có ${entries.length})`);
    ok(entries[0] === `- [root] ${incidents[0]}` && entries[1] === `- [root] ${incidents[1]}` && entries[2].startsWith('- [02-api] Sự cố: đọc sai brief'),
      'AC4.1: root trước part, dòng NFD vẫn được in');
    const flagLines = inc.out.split('\n').map((l, i) => [l, i]).filter(([l]) => l.includes('thiếu phần') && !l.startsWith('- ['));
    const second = inc.out.split('\n').indexOf(entries[1]);
    ok(flagLines.length === 1 && flagLines[0][1] === second + 1, 'AC4.1: chỉ dòng thiếu phần có cờ thiếu phần, ngay sau dòng đó');
    ok(fs.readFileSync(rootFile, 'utf8') === incBefore && !incBefore.includes('--incidents'), 'AC4.1: --incidents không ghi dòng nào vào ledger');
    const bareInc = capture(() => L.main(['--incidents'], deps));
    ok(bareInc.code === 2 && fs.readFileSync(rootFile, 'utf8') === incBefore, 'AC4.1: ledger.mjs --incidents không có plan → exit 2, không ghi');
    // Hồi quy (tự rà soát): đầu ra --incidents đi tới grader nên phải đã lọc bí mật
    const fakeTok = `ghp_${'Z'.repeat(36)}`;
    fs.appendFileSync(rootFile, `Sự cố: lộ ${fakeTok} — hook — Task 3\n`);
    const incSecret = capture(() => L.main([plan, '--incidents'], deps));
    ok(incSecret.code === 0 && !incSecret.out.includes(fakeTok) && incSecret.out.includes('[đã lọc]'), '--incidents lọc bí mật trong dòng Sự cố: trước khi in');
    // Dòng viết tay dài hơn trần lọc 4000 ký tự: token nằm ngang điểm cắt chỉ còn 6 ký tự sau tiền tố nên không khớp mẫu, không được in ra.
    const head = `Sự cố: dòng dài ${'x '.repeat(2000)}`.slice(0, 3989) + ' ';
    fs.appendFileSync(rootFile, `${head}${fakeTok} — hook — Task 4\n`);
    const incLong = capture(() => L.main([plan, '--incidents'], deps));
    ok(incLong.code === 0 && incLong.out.includes('- [root] Sự cố: dòng dài') && !incLong.out.includes('ghp_'), '--incidents: token nằm ngang điểm cắt của dòng > 4000 ký tự không lọt ra, kể cả một phần');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
