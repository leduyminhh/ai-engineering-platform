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
  const GIT = { branch: 'worktree-x-p01', head: 'deadbeef', recent: ['deadbee msg'], dirtyCount: 0 };
  // files: { 'tương/đối/từ/main': { text, mtime } }; transcript: văn bản trả về từ readTail
  const mk = ({ files = {}, cfg = {}, tail = transcript(300000), env = {}, boom = null, hasAip = true, marks = new Set() } = {}) => {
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
      git: guard('git', () => GIT),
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
    const a = mk({ files: {
      [ledgerOf('2026-12-16-old')]: { text: 'Task 1: start (base a)\n', mtime: NOW - 5000 },
      [ledgerOf('2026-12-17-new', '01-a')]: { text: 'Task 1: start (base a)\n', mtime: NOW - 100 },
      [ledgerOf('2026-12-17-done')]: { text: 'Plan: complete\n', mtime: NOW - 10 },
      [ledgerOf('2026-12-17-partdone', '01-a')]: { text: 'Part: complete abc\n', mtime: NOW - 5 },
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
  }
  // AC1.5: handoff.md còn hạn không bị ghi đè; quá hạn thì ghi đè bằng cờ w
  {
    const fresh = mk({ files: { [ledgerOf()]: open, [`.aip/runs/${REQ}/handoff.md`]: { text: 'cũ', mtime: NOW - 2 * HOUR } } });
    ok(handoffAuto(stopInput(), fresh.deps) === null && fresh.calls.write.length === 0, 'AC1.5: handoff.md còn hạn → không ghi đè');
    const old = mk({ files: { [ledgerOf()]: open, [`.aip/runs/${REQ}/handoff.md`]: { text: 'cũ', mtime: NOW - 30 * HOUR } } });
    handoffAuto(stopInput(), old.deps);
    ok(old.calls.write.length === 1 && old.calls.write[0].flag === 'w', 'AC1.5: handoff.md quá hạn → ghi đè bằng cờ w');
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
}
