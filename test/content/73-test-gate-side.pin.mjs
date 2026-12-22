// Chọn kiểm thử riêng cho backend và frontend (docs/requests/2026-12-22-test-gate-per-side). Mỗi task của plan thêm một khối.

export default async function run({ ok, ctx }) {
  const { fs, path, os, pathToFileURL, REPO_ROOT } = ctx;
  const load = (...p) => import(pathToFileURL(path.join(REPO_ROOT, ...p)).href);
  const PE = ['core', 'skills', 'plan-execution', 'scripts'];
  const T = 'TDD';
  const N = 'không viết test';
  const BE_KINDS = ['BE', 'DB', 'CT'];
  const FE_KINDS = ['FE-UI', 'FE-INT', 'E2E'];
  const NEUTRAL_KINDS = ['TOOLING', 'DOCS', 'XYZ', undefined];
  const all = (v) => `**Kiểm thử:** ${v}`;
  const be = (v) => `**Kiểm thử BE:** ${v}`;
  const fe = (v) => `**Kiểm thử FE:** ${v}`;
  const no = `${N} — người dùng chọn`;
  // [dòng header, chế độ phía BE, chế độ phía FE, chế độ không thuộc phía]
  const VECTORS = [
    [[], undefined, undefined, undefined],
    [[all(T)], T, T, T],
    [[all(no)], N, N, N],
    [[be(T)], T, undefined, T],
    [[be(no)], N, undefined, N],
    [[fe(T)], undefined, T, T],
    [[fe(no)], undefined, N, N],
    [[be(T), fe(no)], T, N, T],
    [[be(no), fe(T)], N, T, T],
    [[be(no), fe(no)], N, N, N],
    [[all(T), fe(no)], T, N, T],
    [[all(no), be(T)], T, N, N],
    [[be('sau'), all(T)], T, T, T],
    [[be(N)], undefined, undefined, undefined],
    [[be(T), be(no)], T, undefined, T],
  ];
  const planOf = (headers, body = '') => `# P\n**Goal:** x\n${headers.join('\n')}\n\n${body || '### Task 1: a\n**Kind:** BE\n'}`;

  // Task 1, AC1.1, AC1.2: chế độ theo kind
  const tb = await load(...PE, 'task-brief.mjs');
  for (const [headers, wantBe, wantFe, wantNeutral] of VECTORS) {
    for (const [kinds, want] of [[BE_KINDS, wantBe], [FE_KINDS, wantFe], [NEUTRAL_KINDS, wantNeutral]]) {
      const got = kinds.map((k) => tb.testMode(planOf(headers), k));
      ok(got.every((g) => g === want), `AC1.1: [${headers.join(' | ')}] kind ${kinds.join('/')} → ${want ?? 'vắng'} (được ${got.map((g) => g ?? 'vắng').join(', ')})`);
    }
  }
  ok(tb.testMode(planOf(['```', be(T), '```']), 'BE') === undefined, 'AC1.1: header theo phía trong khối code không tính');
  ok(tb.testMode(`# P\n### Task 1: a\n${be(T)}\n`, 'BE') === undefined, 'AC1.1: header theo phía sau ### Task đầu tiên không tính');

  // Task 1, AC1.3: BE viết test, FE không, qua brief, result-check và ledger
  {
    const rc = await load(...PE, 'result-check.mjs');
    const lg = await load(...PE, 'ledger.mjs');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-gate-side-'));
    const real = { log: console.log, error: console.error };
    try {
      const plan = planOf([be(T), fe(no)], [
        '### Task 1: api', '**Kind:** BE', '**Files:**', '- Modify: `core/x.mjs`', '',
        '### Task 2: ui', '**Kind:** FE-INT', '**TDD:** có', '**Files:**', '- Modify: `core/y.mjs`', '',
      ].join('\n'));
      fs.writeFileSync(path.join(tmp, 'plan.md'), plan);
      console.log = () => {};
      console.error = () => {};
      for (const n of ['1', '2']) tb.main([tmp, n, '--out', path.join(tmp, 'b')]);
      const brief = (n) => fs.readFileSync(path.join(tmp, 'b', `task-${n}-brief.md`), 'utf8');
      const deps = { cwd: tmp, git: () => { throw new Error('không phải repo'); } };
      const beNoRed = lg.main([tmp, 'Task 1: complete (commits a..b, inline, tests: npm test exit 0)'], deps);
      const feNoRed = lg.main([tmp, 'Task 2: complete (commits a..b, inline, tests: npm test exit 0)'], deps);
      console.log = real.log;
      console.error = real.error;

      ok(brief(1).includes('**TDD:** có (theo gate Kiểm thử)') && !brief(1).includes('**Kiểm thử:**'), 'AC1.3: brief task BE: TDD có theo gate, không có dòng không viết test');
      ok(brief(2).includes(`**Kiểm thử:** ${N}`) && brief(2).includes('**TDD:** không (theo gate Kiểm thử)') && !brief(2).includes('**TDD:** có'),
        'AC1.3: brief task FE: dòng không viết test và TDD không, dù plan ghi có');
      ok(beNoRed === 2, 'AC1.3: ledger từ chối task BE thiếu red:');
      ok(feNoRed === 0, 'AC1.3: ledger không đòi red: ở task FE không viết test');

      const report = 'agent_result:\n  status: completed\n  summary: "x"\n  changes: { modified: [core/x.mjs] }\n';
      const needs = (task) => rc.checkAgentResult(rc.parseAgentResult(report), { role: 'worker', planText: plan, task }).violations.some((v) => v.rule === 'tdd-required');
      ok(needs(1) && !needs(2), 'AC1.3: result-check đòi tdd ở task BE, không đòi ở task FE');
    } finally {
      console.log = real.log;
      console.error = real.error;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
}
