// Contract handoffAuto: hook ghi bản nháp handoff.md khi context chạm ngưỡng (request 2026-12-17-token-diet, part 01).
export default async function run({ ok, ctx }) {
  const { path, pathToFileURL, CORE_DIR } = ctx;
  const mod = await import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', 'handoff-auto.mjs')).href);
  const { handoffAuto, contextFromTail, DEFAULT_HANDOFF_TOKENS, READ_TAIL_BYTES } = mod;

  ok(DEFAULT_HANDOFF_TOKENS === 250000 && READ_TAIL_BYTES === 524288, 'AC1.7: hằng mặc định 250000 token, đọc đuôi 524288 byte');

  const assistant = (inp, cr = 0, cc = 0, extra = {}) => JSON.stringify({ type: 'assistant', message: { id: 'm' + Math.random(), usage: { input_tokens: inp, cache_read_input_tokens: cr, cache_creation_input_tokens: cc }, ...extra } });
  const transcript = (...ctxs) => ctxs.map((n) => assistant(1, n - 1, 0)).join('\n') + '\n';
  ok(contextFromTail(transcript(100000, 300000)) === 300000, 'AC1.1: contextFromTail lấy lượt assistant cuối có usage (input + cache_read + cache_creation)');
  ok(contextFromTail(`${assistant(10, 20, 30)}\n`) === 60, 'AC1.1: contextFromTail cộng ba trường');
  ok(contextFromTail(`${transcript(300000)}{"type":"assistant","message":{"usage":{"input_tok`) === 300000, 'AC1.6: dòng cuối dở bị bỏ qua, lấy lượt hợp lệ trước đó');
  ok(contextFromTail(`xyz dở ở đầu do cắt byte"}\n${transcript(280000)}`) === 280000, 'AC1.6: dòng đầu dở (cắt giữa dòng) bị bỏ qua');
  ok(contextFromTail('') === null && contextFromTail('rác\nrác\n') === null && contextFromTail('{"type":"user"}\n') === null, 'AC1.6: không có lượt assistant có usage → null');
  ok(contextFromTail(`${transcript(300000)}${assistant(0, 0, 0)}\n`) === 300000, 'AC1.1: lượt usage toàn 0 (synthetic) bị bỏ qua');

  const NOW = 1_800_000_000_000;
  const HOUR = 3600000;
  const MAIN = path.resolve('ha-main');
  const RUNS = path.join(MAIN, '.aip', 'runs');
  // Nhánh mặc định khớp request REQ bên dưới: chỉ ledger của request khớp nhánh mới được dựng bản nháp.
  const GIT = { branch: 'feature/demo', head: 'deadbeef', recent: ['deadbee msg'], dirtyCount: 0 };
  // files: { 'tương/đối/từ/main': { text, mtime } }; transcript: văn bản trả về từ readTail
  const mk = ({ files = {}, cfg = {}, tail = transcript(300000), env = {}, boom = null, hasAip = true, marks = new Set(), branch = GIT.branch } = {}) => {
    const abs = new Map(Object.entries(files).map(([k, v]) => [path.join(MAIN, k), v]));
    const calls = { write: [], readTail: [] };
    const guard = (name, fn) => (...a) => { if (boom === name) throw new Error('boom ' + name); return fn(...a); };
    const isDir = (p) => [...abs.keys()].some((k) => k.startsWith(p + path.sep));
    const deps = {
      main: MAIN,
      config: cfg,
      readdir: guard('readdir', (p) => [...new Set([...abs.keys()].filter((k) => k.startsWith(p + path.sep)).map((k) => k.slice(p.length + 1).split(path.sep)[0]))]),
      stat: guard('stat', (p) => { const f = abs.get(p); if (!f) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); return { mtimeMs: f.mtime }; }),
      readFile: guard('readFile', (p) => { const f = abs.get(p); if (!f) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); return f.text; }),
      readTail: guard('readTail', (p, n) => { calls.readTail.push([p, n]); return tail; }),
      exists: guard('exists', (p) => abs.has(p) || isDir(p) || (hasAip && p === path.join(MAIN, '.aip'))),
      tmpdir: guard('tmpdir', () => 'T'),
      marker: { has: guard('has', (m) => marks.has(m)), set: guard('set', (m) => { marks.add(m); }) },
      write: guard('write', (p, text, flag) => { calls.write.push({ p, text, flag }); }),
      git: guard('git', () => ({ ...GIT, branch })),
      now: guard('now', () => NOW),
      env,
    };
    return { deps, calls, marks };
  };
  const stopInput = (o = {}) => ({ hook_event_name: 'Stop', stop_hook_active: false, session_id: 'sid-1', transcript_path: path.resolve('tr.jsonl'), cwd: MAIN, ...o });
  const REQ = '2026-12-17-demo';
  const ledgerOf = (req = REQ, part = 'root') => `.aip/runs/${req}/${part}/progress.md`;
  const open = { text: 'Task 1: complete (x)\nTask 2: start (base abc)\n', mtime: NOW - 1000 };

  // AC1.1: đủ điều kiện → ghi bản nháp, systemMessage nêu đường dẫn, không decision
  {
    const a = mk({ files: { [ledgerOf()]: open } });
    const r = handoffAuto(stopInput(), a.deps);
    const target = path.join(RUNS, REQ, 'handoff.md');
    ok(a.calls.write.length === 1 && a.calls.write[0].p === target, `AC1.1: ghi đúng ${target} (được ${JSON.stringify(a.calls.write.map((w) => w.p))})`);
    ok(a.calls.write[0].text.includes('## Đang dở') && a.calls.write[0].text.includes('Task 2'), 'AC1.1: nội dung ghi là bản nháp từ ledger');
    ok(a.calls.write[0].flag === 'wx', 'AC1.1: ghi bằng cờ wx khi chưa có handoff.md');
    ok(r && r.systemMessage.includes(target) && !('decision' in r), 'AC1.1: trả systemMessage nêu đường dẫn, không decision');
    ok(a.marks.has(path.join('T', 'aip-handoff-sid-1')), 'AC1.3: dấu phiên aip-handoff-<sid> ở tmpdir');
    const pm = handoffAuto(stopInput({ hook_event_name: 'PostToolUse' }), mk({ files: { [ledgerOf()]: open } }).deps);
    ok(pm?.systemMessage?.includes('handoff.md'), 'AC1.1: PostToolUse cũng chạy handoffAuto');
  }
  // AC1.1: chọn ledger dở mới nhất, bỏ ledger đã xong
  {
    // Cả bốn request cùng slug để đều khớp nhánh: thứ tự chọn chỉ còn phụ thuộc mtime và trạng thái xong.
    const a = mk({ branch: 'feature/new', files: {
      [ledgerOf('2026-12-16-new')]: { text: 'Task 1: start (base a)\n', mtime: NOW - 5000 },
      [ledgerOf('2026-12-17-new', '01-a')]: { text: 'Task 1: start (base a)\n', mtime: NOW - 100 },
      [ledgerOf('2026-12-18-new')]: { text: 'Plan: complete\n', mtime: NOW - 10 },
      [ledgerOf('2026-12-19-new', '01-a')]: { text: 'Part: complete abc\n', mtime: NOW - 5 },
    } });
    handoffAuto(stopInput(), a.deps);
    ok(a.calls.write.length === 1 && a.calls.write[0].p === path.join(RUNS, '2026-12-17-new', 'handoff.md'), 'AC1.1: chọn ledger dở có mtime mới nhất, bỏ Plan/Part complete');
  }
  // AC1.2: dưới ngưỡng, hoặc ngưỡng cấu hình
  {
    const a = mk({ files: { [ledgerOf()]: open }, tail: transcript(249999) });
    ok(handoffAuto(stopInput(), a.deps) === null && a.calls.write.length === 0 && a.marks.size === 0, 'AC1.2: dưới 250000 → null, không ghi, không đặt dấu phiên');
    const b = mk({ files: { [ledgerOf()]: open }, tail: transcript(120000), cfg: { handoffAutoTokens: 100000 } });
    ok(handoffAuto(stopInput(), b.deps)?.systemMessage && b.calls.write.length === 1, 'AC1.2: handoffAutoTokens = 100000 được dùng làm ngưỡng');
    const c = mk({ files: { [ledgerOf()]: open }, tail: transcript(120000), cfg: { handoffAutoTokens: 49999 } });
    ok(handoffAuto(stopInput(), c.deps) === null, 'AC1.2: handoffAutoTokens < 50000 bị bỏ, dùng mặc định 250000');
    const d = mk({ files: { [ledgerOf()]: open }, tail: transcript(120000), cfg: { handoffAutoTokens: '100000' } });
    ok(handoffAuto(stopInput(), d.deps) === null, 'AC1.2: handoffAutoTokens sai kiểu → mặc định');
  }
  // AC1.3: một lần mỗi phiên
  {
    const a = mk({ files: { [ledgerOf()]: open } });
    ok(handoffAuto(stopInput(), a.deps) !== null, 'AC1.3: lần một có thông điệp');
    ok(handoffAuto(stopInput(), a.deps) === null && a.calls.write.length === 1, 'AC1.3: dấu phiên có sẵn → lần hai null, không ghi');
    const b = mk({ files: { [ledgerOf()]: open }, marks: new Set([path.join('T', 'aip-handoff-sid-2')]) });
    ok(handoffAuto(stopInput({ session_id: 'sid-2' }), b.deps) === null, 'AC1.3: dấu phiên có sẵn từ trước → null');
    ok(handoffAuto(stopInput({ session_id: 'sid-3' }), b.deps) !== null, 'AC1.3: phiên khác không bị dấu của phiên này chặn');
    ok(handoffAuto(stopInput({ session_id: undefined }), mk({ files: { [ledgerOf()]: open } }).deps) === null, 'AC1.3: thiếu session_id → null');
  }
  // AC1.4: không có ledger dở hoặc không có .aip → không ghi, gợi ý aip handoff
  {
    const none = mk({ files: {} });
    const r1 = handoffAuto(stopInput(), none.deps);
    ok(none.calls.write.length === 0 && r1?.systemMessage.includes('aip handoff'), 'AC1.4: không có ledger dở → không ghi, nhắc aip handoff');
    const noAip = mk({ files: { [ledgerOf()]: open }, hasAip: false });
    noAip.deps.exists = (p) => !p.endsWith('.aip');
    const r2 = handoffAuto(stopInput(), noAip.deps);
    ok(noAip.calls.write.length === 0 && r2?.systemMessage.includes('aip handoff'), 'AC1.4: .aip không tồn tại → không ghi (không tạo .aip/), nhắc aip handoff');
    const doneOnly = mk({ files: { [ledgerOf()]: { text: 'Plan: complete\n', mtime: NOW } } });
    ok(handoffAuto(stopInput(), doneOnly.deps)?.systemMessage.includes('aip handoff') && doneOnly.calls.write.length === 0, 'AC1.4: chỉ có ledger đã xong → nhắc, không ghi');
    const stale = mk({ files: { [ledgerOf()]: { ...open, mtime: NOW - 30 * HOUR } } });
    ok(handoffAuto(stopInput(), stale.deps)?.systemMessage.includes('aip handoff') && stale.calls.write.length === 0, 'AC1.4: ledger quá handoffMaxAgeHours (24) → coi như không dở');
    ok(typeof none.deps.mkdir === 'undefined', 'AC1.4: deps không có thao tác tạo thư mục');
    const noRuns = mk({ files: {} });
    noRuns.deps.readdir = () => { throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' }); };
    const r5 = handoffAuto(stopInput(), noRuns.deps);
    ok(r5?.systemMessage.includes('aip handoff') && noRuns.calls.write.length === 0 && noRuns.marks.has(path.join('T', 'aip-handoff-sid-1')), 'AC1.4: .aip có nhưng thiếu runs/ (readdir ENOENT) → nhắc aip handoff và đặt dấu phiên');
  }
  // AC1.5: handoff.md còn hạn không bị ghi đè; bản quá hạn không được ghi đè làm mất nội dung (ca tiến trình thật ở dưới)
  {
    const fresh = mk({ files: { [ledgerOf()]: open, [`.aip/runs/${REQ}/handoff.md`]: { text: 'cũ', mtime: NOW - 2 * HOUR } } });
    ok(handoffAuto(stopInput(), fresh.deps) === null && fresh.calls.write.length === 0, 'AC1.5: handoff.md còn hạn → không ghi đè');
    const short = mk({ files: { [ledgerOf()]: open, [`.aip/runs/${REQ}/handoff.md`]: { text: 'cũ', mtime: NOW - 2 * HOUR } }, cfg: { handoffMaxAgeHours: 1 } });
    handoffAuto(stopInput(), short.deps);
    ok(short.calls.write.length === 1, 'AC1.5: handoffMaxAgeHours = 1 được dùng làm hạn');
  }
  // AC1.6: các điều kiện tắt và lỗi → null
  {
    const base = { files: { [ledgerOf()]: open } };
    const quiet = [
      ['handoffAuto: false', mk({ ...base, cfg: { handoffAuto: false } }).deps, stopInput()],
      ['AIP_STOP_GATE=off', mk({ ...base, env: { AIP_STOP_GATE: 'off' } }).deps, stopInput()],
      ['stop_hook_active', mk(base).deps, stopInput({ stop_hook_active: true })],
      ['SubagentStop', mk(base).deps, stopInput({ hook_event_name: 'SubagentStop' })],
      ['SessionStart', mk(base).deps, stopInput({ hook_event_name: 'SessionStart' })],
      ['thiếu transcript_path', mk(base).deps, stopInput({ transcript_path: undefined })],
      ['transcript hỏng', mk({ ...base, tail: 'không phải json\n{{{' }).deps, stopInput()],
      ['transcript rỗng', mk({ ...base, tail: '' }).deps, stopInput()],
    ];
    for (const [name, deps, input] of quiet) ok(handoffAuto(input, deps) === null, `AC1.6: ${name} → null`);
    for (const boom of ['readdir', 'stat', 'readFile', 'readTail', 'exists', 'tmpdir', 'has', 'set', 'write', 'git', 'now']) {
      let res;
      let threw = false;
      try { res = handoffAuto(stopInput(), mk({ ...base, boom }).deps); } catch { threw = true; }
      ok(!threw && res === null, `AC1.6: ${boom} ném lỗi → null, không ném`);
    }
    ok(handoffAuto(null, mk(base).deps) === null && handoffAuto(stopInput(), {}) === null, 'AC1.6: input null hoặc deps rỗng → null');
  }
  // AC1.7: đọc tối đa 512 KiB cuối transcript
  {
    const a = mk({ files: { [ledgerOf()]: open } });
    handoffAuto(stopInput(), a.deps);
    ok(a.calls.readTail.length === 1 && a.calls.readTail[0][1] <= 524288 && a.calls.readTail[0][1] > 0, `AC1.7: readTail gọi một lần với ≤ 524288 byte (${JSON.stringify(a.calls.readTail.map((c) => c[1]))})`);
  }

  // Sự cố 2026-12-30: bản nháp lấy ledger mới nhất của mọi request nên có thể mô tả việc của phiên khác.
  {
    const newer = { text: 'Task 9: start (base fff)\n', mtime: NOW - 10 };
    const wrote = (a, req, part) => a.calls.write.length === 1
      && a.calls.write[0].p === path.join(RUNS, req, 'handoff.md')
      && a.calls.write[0].text.includes(ledgerOf(req, part));
    const got = (a) => JSON.stringify(a.calls.write.map((w) => w.text.match(/\.aip\/runs\/\S+progress\.md/)?.[0]));
    const run = (branch, files) => {
      const a = mk({ branch, files });
      const r = handoffAuto(stopInput(), a.deps);
      return { ...a, r };
    };

    for (const [branch, want, other] of [
      ['feature/demo', REQ, '2026-12-18-other'],
      ['feature/demo', REQ, '2026-12-18-demo-extra'],
      ['feature/demo', REQ, '2026-12-18-fix-demo'],
      ['fix/demo', REQ, '2026-12-18-other'],
      ['fix/demo', '2026-12-17-fix-demo', '2026-12-18-other'],
      ['bugfix/demo', REQ, '2026-12-18-other'],
      ['bugfix/demo', '2026-12-17-fix-demo', '2026-12-18-other'],
    ]) {
      const a = run(branch, { [ledgerOf(want)]: open, [ledgerOf(other)]: newer });
      ok(wrote(a, want, 'root'), `Nhánh ${branch}: chọn ledger của ${want}, không lấy ${other} mới hơn (được ${got(a)})`);
    }

    const multi = run('feature/demo', {
      [ledgerOf('2026-12-16-demo')]: { ...open, mtime: NOW - 9000 },
      [ledgerOf(REQ, '01-a')]: { ...open, mtime: NOW - 5000 },
      [ledgerOf(REQ, '02-b')]: { ...open, mtime: NOW - 500 },
      [ledgerOf('2026-12-18-other')]: newer,
    });
    ok(wrote(multi, REQ, '02-b'), `Nhánh feature/demo: giữa các ledger khớp vẫn lấy mtime mới nhất (được ${got(multi)})`);

    for (const part of ['01', '01-a']) {
      const a = run('worktree-demo-p01', {
        [ledgerOf(REQ, part)]: open,
        [ledgerOf(REQ, '010-x')]: newer,
        [ledgerOf(REQ, '02-b')]: newer,
        [ledgerOf(REQ, 'root')]: newer,
        [ledgerOf('2026-12-18-other', '01-a')]: newer,
      });
      ok(wrote(a, REQ, part), `Nhánh worktree-demo-p01: chỉ lấy part ${part} của ${REQ} (được ${got(a)})`);
    }

    // Cùng thông điệp và dấu phiên với đường "không có ledger dở".
    const noLedgerMsg = handoffAuto(stopInput(), mk().deps)?.systemMessage;
    ok(/nhánh/i.test(noLedgerMsg) && noLedgerMsg.includes('aip handoff') && noLedgerMsg.includes('--request'),
      `Nhánh: thông điệp không có ledger khớp phải nói không request nào khớp nhánh hiện tại và chỉ aip handoff --request (được ${JSON.stringify(noLedgerMsg)})`);
    for (const [branch, only] of [
      ['feature/demo', ledgerOf('2026-12-17-demo-extra')],
      ['worktree-demo-p01', ledgerOf(REQ, '02-b')],
      ['worktree-demo-p01', ledgerOf(REQ, 'root')],
      ['worktree-demo', ledgerOf(REQ)],
      ['master', ledgerOf('2026-12-17-master')],
      ['HEAD', ledgerOf('2026-12-17-HEAD')],
      ['claude/demo', ledgerOf(REQ)],
    ]) {
      const a = run(branch, { [only]: open });
      ok(a.calls.write.length === 0 && a.r?.systemMessage === noLedgerMsg && a.marks.has(path.join('T', 'aip-handoff-sid-1')),
        `Nhánh ${branch} không khớp ${only}: không ghi, nhắc aip handoff và đặt dấu phiên (được ghi ${got(a)})`);
    }

    // Ledger không khớp không được tiêu ngân sách quét.
    const others = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [ledgerOf(`2027-01-${i + 10}-other`), newer]));
    const far = run('feature/demo', { ...others, [ledgerOf()]: open });
    ok(wrote(far, REQ, 'root'), `Nhánh feature/demo: 12 request khác đứng trước không đẩy ledger khớp ra khỏi ngân sách quét (được ${got(far)})`);
    const parts = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [ledgerOf(REQ, `${String(i + 1).padStart(2, '0')}-x`), newer]));
    const last = run('worktree-demo-p11', { ...parts, [ledgerOf(REQ, '11-x')]: open });
    ok(wrote(last, REQ, '11-x'), `Nhánh worktree-demo-p11: 10 part khác đứng trước không đẩy part 11 ra khỏi ngân sách quét (được ${got(last)})`);
  }

  // AC1.12: entry PostToolUse chặn tần suất 30 giây bằng đồng hồ tiêm
  const postMod = await import(pathToFileURL(path.join(CORE_DIR, 'hooks', 'scripts', 'handoff-auto-post.mjs')).href);
  {
    const { handoffPost, POST_THROTTLE_MS } = postMod;
    ok(POST_THROTTLE_MS === 30000, 'AC1.12: chặn tần suất 30 giây');
    const mkPost = ({ boom = false } = {}) => {
      let t = 0;
      const touched = new Map();
      const runs = [];
      const deps = {
        now: () => t,
        tmpdir: () => 'T',
        mtime: (f) => (touched.has(f) ? touched.get(f) : null),
        touch: (f, at) => { touched.set(f, at); },
        run: (i) => { runs.push(i); if (boom) throw new Error('boom run'); return { systemMessage: 'x' }; },
      };
      return { deps, runs, at: (ms) => { t = ms; } };
    };
    const post = (o = {}) => ({ hook_event_name: 'PostToolUse', session_id: 'sid-p', transcript_path: 'tr', cwd: '.', ...o });
    const p = mkPost();
    ok(handoffPost(post(), p.deps)?.systemMessage === 'x' && p.runs.length === 1, 'AC1.12: lần 1 chạy handoffAuto (đọc transcript)');
    p.at(10000);
    ok(handoffPost(post(), p.deps) === null && p.runs.length === 1, 'AC1.12: lần 2 trong 30 giây không chạy, không in');
    p.at(29999);
    ok(handoffPost(post(), p.deps) === null && p.runs.length === 1, 'AC1.12: 29,999 giây vẫn bị chặn');
    p.at(31000);
    ok(handoffPost(post(), p.deps)?.systemMessage === 'x' && p.runs.length === 2, 'AC1.12: lần 3 sau 30 giây chạy lại');
    p.at(31500);
    ok(handoffPost(post({ session_id: 'sid-q' }), p.deps) !== null && p.runs.length === 3, 'AC1.12: phiên khác có dấu tần suất riêng');
    ok(handoffPost(post({ hook_event_name: 'Stop' }), mkPost().deps) === null && handoffPost(post({ session_id: undefined }), mkPost().deps) === null, 'AC1.12: sai event hoặc thiếu session_id → null');
    const bad = mkPost({ boom: true });
    let threw = false;
    let res;
    try { res = handoffPost(post(), bad.deps); } catch { threw = true; }
    ok(!threw && res === null, 'AC1.12: handoffAuto lỗi → không in, không ném');
    ok(handoffPost(post(), {}) === null, 'AC1.12: deps rỗng → null');
  }

  // Tiến trình thật trên cây git tạm sạch: Stop (AC1.1, AC1.6), SessionStart nạp bản nháp (AC1.10), PostToolUse (AC1.12), thông điệp ghép (Review Focus)
  {
    const { fs, os, execFileSync } = ctx;
    const scripts = path.join(CORE_DIR, 'hooks', 'scripts');
    const git = (cwd, ...a) => execFileSync('git', ['-c', 'commit.gpgsign=false', ...a], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    const env = { ...process.env };
    delete env.AIP_STOP_GATE;
    const cleanups = [];
    const mkProj = (ledgers, branch = 'feature/proc') => {
      const proj = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'aip-ha-')));
      cleanups.push(proj);
      git(proj, 'init', '-q');
      git(proj, 'symbolic-ref', 'HEAD', `refs/heads/${branch}`);
      git(proj, 'config', 'user.name', 'aip-test');
      git(proj, 'config', 'user.email', 'aip-test@example.com');
      fs.writeFileSync(path.join(proj, 'README.md'), 'x\n');
      git(proj, 'add', 'README.md');
      git(proj, 'commit', '-q', '-m', 'init');
      fs.mkdirSync(path.join(proj, '.aip'), { recursive: true });
      // .aip/ có .gitignore chứa * (như workspace.mjs tạo): bản nháp không làm bẩn cây làm việc.
      fs.writeFileSync(path.join(proj, '.aip', '.gitignore'), '*\n');
      for (const [rel, text] of Object.entries(ledgers)) {
        const f = path.join(proj, '.aip', 'runs', rel, 'progress.md');
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, text);
      }
      return proj;
    };
    const mkTranscript = (n) => {
      const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'aip-ha-tr-')));
      cleanups.push(dir);
      const f = path.join(dir, 'tr.jsonl');
      fs.writeFileSync(f, `${JSON.stringify({ type: 'user', message: { role: 'user', content: 'chào' } })}\n${transcript(n)}`);
      return f;
    };
    const sids = [];
    const sidOf = () => { const s = 'hacontract-' + Math.random().toString(36).slice(2); sids.push(s); return s; };
    const exec = (script, input) => execFileSync(process.execPath, [path.join(scripts, script)], { input: JSON.stringify(input), encoding: 'utf8', env, stdio: ['pipe', 'pipe', 'ignore'] });
    const REQ2 = '2026-12-17-proc';
    const OPEN = 'Task 1: complete (c)\nTask 2: start (base abc)\nRuling: giữ nguyên — nếu sai: đổi\n';
    try {
      // Stop
      const proj = mkProj({ [`${REQ2}/root`]: OPEN });
      const tr = mkTranscript(300000);
      const sid = sidOf();
      const t0 = Date.now();
      const out = exec('gate-stop.mjs', { hook_event_name: 'Stop', stop_hook_active: false, cwd: proj, session_id: sid, transcript_path: tr });
      const ms = Date.now() - t0;
      let parsed = null;
      try { parsed = JSON.parse(out); } catch { /* ok báo lỗi bên dưới */ }
      const handoff = path.join(proj, '.aip', 'runs', REQ2, 'handoff.md');
      ok(fs.existsSync(handoff), 'AC1.1: tiến trình thật gate-stop ghi .aip/runs/<request>/handoff.md');
      ok(parsed?.systemMessage?.includes('handoff.md') && !('decision' in parsed), 'AC1.1: stdout JSON có systemMessage, không decision');
      ok(git(proj, 'status', '--porcelain').toString().trim() === '', 'AC1.6: git status --porcelain rỗng sau khi hook chạy');
      ok(ms < 5000, `AC1.1: gate-stop thật xong dưới 5000 ms (${ms} ms)`);
      const draft = fs.existsSync(handoff) ? fs.readFileSync(handoff, 'utf8') : '';
      ok(draft.includes('Task 2') && draft.length <= 3000 && !draft.includes('chào'), 'AC1.8: bản nháp từ ledger, ≤ 3000 ký tự, không có chữ của transcript');
      ok(exec('gate-stop.mjs', { hook_event_name: 'Stop', stop_hook_active: false, cwd: proj, session_id: sid, transcript_path: tr }) === '', 'AC1.3: lần Stop thứ hai cùng phiên → stdout rỗng');

      // AC1.10: SessionStart nạp bản nháp
      const ss = JSON.parse(exec('session-start.mjs', { hook_event_name: 'SessionStart', source: 'startup', cwd: proj, session_id: sidOf() }));
      const ctxText = ss?.hookSpecificOutput?.additionalContext ?? '';
      ok(ctxText.includes('Bàn giao phiên') && ctxText.includes('Task 2'), 'AC1.10: session-start (startup) nạp bản nháp handoff.md vào additionalContext');

      // Lỗi: transcript không tồn tại → thoát 0, stdout rỗng, không ghi
      const proj2 = mkProj({ [`${REQ2}/root`]: OPEN });
      ok(exec('gate-stop.mjs', { hook_event_name: 'Stop', stop_hook_active: false, cwd: proj2, session_id: sidOf(), transcript_path: path.join(proj2, 'khong-co.jsonl') }) === ''
        && !fs.existsSync(path.join(proj2, '.aip', 'runs', REQ2, 'handoff.md')), 'AC1.6: transcript không tồn tại → stdout rỗng, không ghi');

      // Thông điệp ghép: handoff + evol-remind cùng một systemMessage
      const proj3 = mkProj({ '2026-12-18-open/root': OPEN, '2026-12-17-finished/root': 'Task 1: complete (c)\nPlan: complete\n' }, 'feature/open');
      const both = JSON.parse(exec('gate-stop.mjs', { hook_event_name: 'Stop', stop_hook_active: false, cwd: proj3, session_id: sidOf(), transcript_path: mkTranscript(300000) }));
      const msg = both?.systemMessage ?? '';
      ok(msg.includes('handoff.md') && msg.includes('evol.jsonl') && msg.indexOf('handoff.md') < msg.indexOf('evol.jsonl') && !('decision' in both), 'AC1.1: cả hai nguồn → một systemMessage ghép, handoff trước evol-remind');

      // PostToolUse thật: lần một ghi + in, lần hai trong 30 giây im lặng
      const proj4 = mkProj({ [`${REQ2}/root`]: OPEN });
      const tr4 = mkTranscript(300000);
      const sid4 = sidOf();
      const postIn = { hook_event_name: 'PostToolUse', tool_name: 'Bash', cwd: proj4, session_id: sid4, transcript_path: tr4 };
      const p1 = exec('handoff-auto-post.mjs', postIn);
      ok(JSON.parse(p1 || '{}').systemMessage?.includes('handoff.md') && fs.existsSync(path.join(proj4, '.aip', 'runs', REQ2, 'handoff.md')), 'AC1.12: PostToolUse thật ghi bản nháp và in systemMessage');
      ok(exec('handoff-auto-post.mjs', postIn) === '' && git(proj4, 'status', '--porcelain').toString().trim() === '', 'AC1.12: lần hai im lặng, cây làm việc sạch');
      ok(exec('handoff-auto-post.mjs', { ...postIn, session_id: sidOf(), transcript_path: path.join(proj4, 'khong-co.jsonl') }) === '', 'AC1.12: lỗi đọc transcript → stdout rỗng, thoát 0');

      // AC1.5: bản quá hạn có thể là bản người dùng đã sửa: nội dung cũ phải còn trên đĩa, bản nháp mới vẫn được ghi
      const stopOn = (cwd) => exec('gate-stop.mjs', { hook_event_name: 'Stop', stop_hook_active: false, cwd, session_id: sidOf(), transcript_path: mkTranscript(300000) });
      const expired = new Date(Date.now() - 30 * HOUR);
      const proj5 = mkProj({ [`${REQ2}/root`]: OPEN });
      const dir5 = path.join(proj5, '.aip', 'runs', REQ2);
      const USER_NOTE = 'Ghi chú người dùng tự sửa: nhớ hỏi lại về migration\n';
      fs.writeFileSync(path.join(dir5, 'handoff.md'), USER_NOTE);
      fs.utimesSync(path.join(dir5, 'handoff.md'), expired, expired);
      stopOn(proj5);
      const texts = fs.readdirSync(dir5, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => fs.readFileSync(path.join(dir5, e.name), 'utf8'));
      ok(texts.some((t) => t.includes(USER_NOTE.trim())), 'AC1.5: tiến trình thật, handoff.md quá hạn → nội dung cũ vẫn còn trên đĩa sau khi hook chạy');
      ok(texts.some((t) => t.includes('## Đang dở') && t.includes('Task 2')), 'AC1.5: tiến trình thật, handoff.md quá hạn → vẫn có bản nháp mới trong cùng thư mục');

      // handoff.md là symlink: hook không được ghi xuyên qua sang file đích ngoài .aip
      const proj6 = mkProj({ [`${REQ2}/root`]: OPEN });
      const outDir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'aip-ha-out-')));
      cleanups.push(outDir);
      const victim = path.join(outDir, 'victim.txt');
      fs.writeFileSync(victim, 'KHONG-DUOC-DOI\n');
      fs.utimesSync(victim, expired, expired);
      let linked = false;
      try { fs.symlinkSync(victim, path.join(proj6, '.aip', 'runs', REQ2, 'handoff.md'), 'file'); linked = true; } catch (e) { console.log(`[bỏ qua] không tạo được symlink (${e.code}): ca handoff.md là symlink không chạy`); }
      if (linked) {
        stopOn(proj6);
        ok(fs.readFileSync(victim, 'utf8') === 'KHONG-DUOC-DOI\n', 'handoff.md là symlink → hook không ghi xuyên qua, file đích giữ nguyên');
      }

      // Đo chi phí tiến trình PostToolUse (Task 3 Step 3): AIP_MEASURE_HANDOFF=1 in trung vị ms; phiên mới mỗi lần để mọi lần đều đọc transcript.
      if (process.env.AIP_MEASURE_HANDOFF === '1') {
        const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'aip-ha-big-')));
        cleanups.push(dir);
        const big = path.join(dir, 'big.jsonl');
        const row = JSON.stringify({ type: 'user', message: { role: 'user', content: 'x'.repeat(1000) } });
        fs.writeFileSync(big, `${Array(5200).fill(row).join('\n')}\n${transcript(100000)}`);
        const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
        const runs = (mk) => { const out = []; for (let i = 0; i < 20; i++) { const s = performance.now(); exec('handoff-auto-post.mjs', mk(i)); out.push(performance.now() - s); } return out; };
        const read = runs(() => ({ hook_event_name: 'PostToolUse', cwd: proj4, session_id: sidOf(), transcript_path: big }));
        const sidT = sidOf();
        exec('handoff-auto-post.mjs', { hook_event_name: 'PostToolUse', cwd: proj4, session_id: sidT, transcript_path: big });
        const throttled = runs(() => ({ hook_event_name: 'PostToolUse', cwd: proj4, session_id: sidT, transcript_path: big }));
        const bare = [];
        for (let i = 0; i < 20; i++) { const s = performance.now(); execFileSync(process.execPath, ['-e', '0'], { stdio: 'ignore' }); bare.push(performance.now() - s); }
        console.log(`[đo] transcript ${(fs.statSync(big).size / 1048576).toFixed(1)} MB; PostToolUse trung vị: đọc transcript ${median(read).toFixed(0)} ms, bị chặn tần suất ${median(throttled).toFixed(0)} ms, node trần ${median(bare).toFixed(0)} ms (20 lần mỗi loại)`);
      }
    } finally {
      for (const s of sids) for (const p of ['aip-handoff-', 'aip-handoff-post-', 'aip-evol-remind-']) fs.rmSync(path.join(os.tmpdir(), p + s), { force: true });
      for (const d of cleanups) fs.rmSync(d, { recursive: true, force: true });
    }
  }
}
