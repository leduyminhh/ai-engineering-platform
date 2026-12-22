// Chọn kiểm thử riêng cho backend và frontend (docs/requests/2026-12-22-test-gate-per-side). Mỗi task của plan thêm một khối.
// AC4.1 (build, cỡ SKILL.md, full suite, version lock) kiểm bằng lệnh của task cuối, không bằng ca ở đây.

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

  // Task 2, AC1.2, AC1.4: check-request tính W30, W31, W7, W8, W9 theo chế độ của từng task
  {
    const cr = await load('core', 'skills', 'artifact-templates', 'scripts', 'check-request.mjs');
    const REQ = ['# R', '## Tiêu chí chấp nhận', '- [ ] **AC1.1** — Given a When b Then c', '- [ ] **AC1.2** — Given a When b Then c',
      '- [ ] **AC1.3** — Given a When b Then c', ''].join('\n');
    const task = (n, kind, acs, file) => [`### Task ${n}: t${n}`, `**Kind:** ${kind}`, '**TDD:** có', `**Phủ AC:** ${acs}`,
      '**Files:**', `- Modify: \`core/m${n}.mjs\``, `- Test: \`${file}\``, ''].join('\n');
    const check = (headers, tasks) => cr.checkRequest(
      { 'requirement.md': REQ, 'plan.md': `# P\n**Goal:** x\n**Spec:** design.md\n${headers.join('\n')}\n\n${tasks.join('\n')}` },
      { readTest: (p) => (p === 't/be.test.mjs' ? '// chỉ để W7 được chạy' : null) },
    ).filter((w) => ['W7', 'W8', 'W9', 'W30', 'W31'].includes(w.code));
    const MIXED = [task(1, 'BE', 'AC1.2, AC1.3', 't/be.test.mjs'), task(2, 'FE-INT', 'AC1.1, AC1.2', 't/fe.test.mjs')];
    const out = check([be(T), fe(no)], MIXED);
    const of = (code) => out.filter((w) => w.code === code).map((w) => w.msg).join(' | ');
    ok(out.filter((w) => w.code === 'W31').length === 1, `AC1.4: W31 chỉ ở task phía không viết test (${of('W31')})`);
    ok(of('W9') === '', `AC1.4: W9 bỏ qua dòng Test: của task không viết test (${of('W9')})`);
    ok(!/AC1\.1 /.test(of('W7')), 'AC1.4: AC chỉ do task không viết test phủ không bị W7');
    ok(/AC1\.2 /.test(of('W7')) && /AC1\.3 /.test(of('W7')), `AC1.4: AC có task viết test phủ vẫn bị W7 (${of('W7')})`);
    const both = check([be(T), fe(T)], MIXED);
    ok(both.some((w) => w.code === 'W9') && !both.some((w) => w.code === 'W31'), 'AC1.4: cả hai phía TDD thì W9 của task FE trở lại, không W31');

    for (const [line, key] of [[be('sau'), 'Kiểm thử BE'], [fe(N), 'Kiểm thử FE'], [all('x'), 'Kiểm thử']]) {
      const w30 = check([line], [task(1, 'BE', 'AC1.1', 't/be.test.mjs')]).filter((w) => w.code === 'W30');
      ok(w30.length === 1 && w30[0].msg.startsWith(`**${key}:**`), `AC1.4: W30 nêu đúng khoá ${key}`);
    }
    const feOnly = [['### Task 1: ui', '**Kind:** FE-UI', '**UI dùng:** Button', '**Phủ AC:** AC1.1, AC1.2, AC1.3', '**Files:**', '- Modify: `a.tsx`', ''].join('\n')];
    ok(check([fe(no)], feOnly).length === 0, 'AC1.4: plan chỉ có task không viết test thì không W7, W8, W9');
    ok(check([be(no)], feOnly).some((w) => w.code === 'W8'), 'AC1.2: phía không khai giữ kiểm W8 như cũ');

    // Bản sao headerModes/testMode trong check-request.mjs phải cho cùng kết quả với task-brief.mjs trên mọi vector.
    for (const [headers] of VECTORS) {
      const drift = [...BE_KINDS, ...FE_KINDS, ...NEUTRAL_KINDS].filter((kind) => {
        const body = ['### Task 1: a', ...(kind ? [`**Kind:** ${kind}`] : []), '**TDD:** có', ''].join('\n');
        const w31 = check(headers, [body]).some((w) => w.code === 'W31');
        return w31 !== (tb.testMode(planOf(headers, body), kind) === N);
      });
      ok(drift.length === 0, `AC1.4: check-request khớp task-brief ở [${headers.join(' | ')}] (lệch: ${drift.map(String).join(', ') || 'không'})`);
    }

    const partPlan = (header, body) => `# P\n**Goal:** x\n**Spec:** design.md\n${header}\n\n${body}`;
    const parts = cr.checkRequest({
      'requirement.md': REQ,
      'parts/01-a/plan.md': partPlan(all(no), task(1, 'BE', 'AC1.1', 't/a.test.mjs')),
      'parts/02-b/plan.md': partPlan(all(T), task(1, 'BE', 'AC1.2, AC1.3', 't/be.test.mjs')),
    }, { readTest: (p) => (p === 't/be.test.mjs' ? '// AC1.2 AC1.3' : null) });
    ok(parts.some((w) => w.code === 'W7' && w.msg.startsWith('AC1.1 ')), 'AC1.2: nhiều plan chỉ có dòng chung giữ W7 như cũ');

    const tpl = fs.readFileSync(path.join(REPO_ROOT, 'core', 'skills', 'artifact-templates', 'references', 'plan.template.md'), 'utf8');
    ok(['**Kiểm thử BE:**', '**Kiểm thử FE:**', '**Kiểm thử:**'].every((k) => tpl.split('\n').some((l) => l.startsWith(k))),
      'AC3.2: plan.template.md có ba dòng header Kiểm thử');
  }

  // Task 3, AC2.1, AC2.2, AC2.3: quy tắc hỏi theo phía ở ask-user.md, startup-details.md và SKILL.md
  {
    const PE_DIR = path.join(REPO_ROOT, 'core', 'skills', 'plan-execution');
    const read = (...p) => fs.readFileSync(path.join(PE_DIR, ...p), 'utf8').replace(/\r\n/g, '\n');
    const ask = read('references', 'ask-user.md');
    const from = ask.indexOf('\n## Câu Kiểm thử theo phía');
    const next = ask.indexOf('\n## ', from + 1);
    const sec = from < 0 ? '' : ask.slice(from, next < 0 ? undefined : next);
    const row = (start) => sec.split('\n').find((l) => l.startsWith(start)) ?? '';
    ok(sec.includes('backend') && sec.includes('frontend') && /workflow-feature/.test(sec), 'AC2.1: ask-user.md có mục hỏi riêng backend, frontend, áp cả khi workflow-feature điều phối');
    ok(/`TDD \(Recommended\)` \/ `Không viết test`/.test(row('| G1 |')) && !row('| G1 |').includes('giữ như plan'), 'AC2.1: G1 hai lựa chọn, không có giữ như plan');
    ok(row('| G2 |').includes('giá trị đã ghi đứng đầu') && row('| G2 |').includes('giữ như plan (Recommended)'), 'AC2.1: G2 nêu giá trị đã ghi trước, chưa ghi mới có giữ như plan');
    ok(row('| Trước `Task 1: start` |').includes('Ruling: kiểm thử') && row('| Task phát sinh |') !== '', 'AC2.3: hỏi phía thiếu giá trị trước Task 1 và khi có task phát sinh');
    ok(sec.includes('không dùng công cụ chốt lượt'), 'AC2.1: thẻ có câu Kiểm thử không dùng công cụ chốt lượt');
    ok(sec.includes('Ruling: kiểm thử <BE|FE>') && sec.includes('cả hai phía'), 'AC2.3: Ruling theo phía, dòng cũ tính cho cả hai phía');
    ok(sec.includes('chép sang, không hỏi'), 'AC2.3: giá trị ở design.md chép sang header, không hỏi');
    ok(sec.includes('trình lại G2') && sec.includes('- Test:') && sec.includes('E2E'), 'AC2.2: G2 đổi giá trị thì sửa test trong plan và trình lại');
    const rows = ask.split('\n').filter((l) => l.startsWith('| '));
    ok(['| G1 duyệt design', '| G2 duyệt plan'].every((p) => rows.find((l) => l.startsWith(p))?.includes('Gate Kiểm thử')), 'AC2.1: hàng G1, G2 trỏ tới hàng Gate Kiểm thử');
    ok(rows.find((l) => l.startsWith('| G2 duyệt plan'))?.includes('**Kiểm thử BE:**'), 'AC3.2: hàng G2 trích dòng header theo phía');

    const startup = read('references', 'startup-details.md');
    const card = startup.split('\n').find((l) => l.startsWith('Rồi hỏi thẻ Kiểm thử')) ?? '';
    ok(!card.includes('không trong workflow') && /cả khi workflow điều phối/.test(card) && card.includes('**Kiểm thử BE:**') && card.includes('**Kiểm thử FE:**'),
      'AC2.3: startup-details.md hỏi phía thiếu giá trị cả trong workflow');
    ok(card.includes('chép sang, không hỏi'), 'AC2.3: startup-details.md chép giá trị từ design.md');
    ok(/thẻ Kiểm thử \(phía thiếu giá trị\)/.test(read('SKILL.md')), 'AC2.3: SKILL.md bước 1 hỏi phía thiếu giá trị');

    for (const [name, t] of [['ask-user.md', sec], ['startup-details.md', card]]) {
      ok(t.includes('plan chỉ có `DOCS`, `DB`, `CT` không hỏi'), `AC2.1: ${name} không hỏi plan chỉ có DOCS, DB, CT`);
      ok(t.includes('parts/*/plan.md'), `AC2.3: ${name} xét task của mọi plan part`);
    }

    // Danh sách điểm dừng là danh sách đóng: thiếu câu Kiểm thử thì agent có căn cứ bỏ hỏi.
    const lineOf = (t, start) => t.split('\n').find((l) => l.startsWith(start)) ?? '';
    const checkpoints = fs.readFileSync(path.join(REPO_ROOT, 'workflows', 'feature', 'references', 'checkpoints.md'), 'utf8').replace(/\r\n/g, '\n');
    const skill = read('SKILL.md');
    const review = read('references', 'task-loop-review.md');
    const stops = [
      ['checkpoints.md Các cổng dừng', lineOf(checkpoints, 'Một request chỉ dừng')],
      ['checkpoints.md Giữa G2 và G3', lineOf(checkpoints, 'Giữa G2 và G3')],
      ['SKILL.md Điểm dừng', skill.slice(skill.indexOf('**Điểm dừng và báo cáo.**'), skill.indexOf('giữa G2 và G3 chạy liền'))],
      ['task-loop-review.md Báo cáo', review.slice(review.indexOf('**Báo cáo.**'), review.indexOf('Giữa G2 và G3 session chính'))],
    ];
    for (const [name, t] of stops) ok(t.includes('câu Kiểm thử'), `AC2.3: ${name} có câu Kiểm thử trong các điểm được hỏi`);
  }

  // Hồi quy từ tự rà soát: chỉ dẫn ghi header và Ruling phải khớp cách script đọc
  {
    const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', ...p), 'utf8').replace(/\r\n/g, '\n');
    const ask = read('references', 'ask-user.md');
    const startup = read('references', 'startup-details.md');
    const lg = await load(...PE, 'ledger.mjs');
    const COMMON = 'Ruling: kiểm thử — giữ như plan — người dùng chọn — nếu sai: agent tự đặt TDD theo kind';
    // headerModes chỉ lấy dòng đầu mỗi khoá: thêm dòng đúng dưới dòng sai thì lựa chọn mất hiệu lực.
    ok(tb.testMode(planOf([be('sau'), be(no)]), 'BE') === undefined, 'AC2.3: dòng thêm dưới dòng sai giá trị không có hiệu lực');
    for (const [name, t] of [['ask-user.md', ask], ['startup-details.md', startup]]) {
      ok(t.includes('sửa chính dòng đó'), `AC2.3: ${name} bảo sửa dòng sai giá trị, không thêm dòng mới`);
      ok(t.includes(`\`${COMMON}\``), `AC2.3: ${name} ghi Ruling câu chung đủ phần`);
    }
    ok(lg.rulingFlags(COMMON).flags.length === 0, 'AC2.3: Ruling câu chung không bị cờ thiếu phần');
    const extra = ask.split('\n').find((l) => l.startsWith('| Task phát sinh |')) ?? '';
    const loopLine = read('references', 'task-loop.md').split('\n').find((l) => l.startsWith('Task mới thuộc phía')) ?? '';
    ok(extra.includes('Ruling: kiểm thử') && loopLine.includes('Ruling: kiểm thử'), 'AC2.4: task phát sinh không hỏi lại phía đã chọn giữ như plan');
    const rule10 = read('references', 'prompts', 'final-review.md').split('\n').find((l) => l.startsWith('10. ')) ?? '';
    ok(rule10.includes('brief ghi `**Kiểm thử:** không viết test`'), 'AC1.3: review cuối miễn cả TOOLING, DOCS mà brief ghi không viết test');
  }

  // Hồi quy từ tự rà soát, AC1.4: task DOCS không viết test nên không kéo phía không viết test vào W7, W8
  {
    const cr = await load('core', 'skills', 'artifact-templates', 'scripts', 'check-request.mjs');
    const REQ = '# R\n## Tiêu chí chấp nhận\n- [ ] **AC1.1** — Given a When b Then c\n- [ ] **AC1.2** — Given a When b Then c\n';
    const head = `# P\n**Goal:** x\n**Spec:** design.md\n**Kiểm thử BE:** TDD\n**Kiểm thử FE:** ${no}\n\n`;
    const task = (n, kind, ac, ...files) => [`### Task ${n}: t`, `**Kind:** ${kind}`, `**Phủ AC:** ${ac}`, '**Files:**', ...files, ''].join('\n');
    const beTask = task(1, 'BE', 'AC1.2', '- Modify: `a.mjs`', '- Test: `t/be.test.mjs`');
    const feTask = task(2, 'FE-INT', 'AC1.1', '- Modify: `b.mjs`');
    const docsTask = task(3, 'DOCS', 'AC1.1', '- Modify: `README.md`');
    const run = (texts) => cr.checkRequest(texts, { readTest: (p) => (p === 't/be.test.mjs' ? '// AC1.2' : null) })
      .filter((w) => ['W7', 'W8', 'W9'].includes(w.code));
    ok(run({ 'requirement.md': REQ, 'plan.md': head + beTask + feTask + docsTask }).length === 0, 'AC1.4: task DOCS không làm AC của phía không viết test bị W7');
    ok(run({ 'requirement.md': REQ, 'parts/01-be/plan.md': head + beTask, 'parts/02-fe/plan.md': head + feTask + docsTask }).length === 0, 'AC1.4: plan part frontend có thêm task DOCS không bị W8');
    const docsOnly = run({ 'requirement.md': REQ, 'plan.md': head + beTask + docsTask });
    ok(docsOnly.some((w) => w.code === 'W7' && w.msg.startsWith('AC1.1')), 'AC1.2: AC chỉ có task DOCS phủ vẫn bị W7');
  }

  // Task 4, AC1.3, AC2.4: vòng task xét "không viết test" theo từng task; task phát sinh phải có lựa chọn của phía mới
  {
    const read = (f) => fs.readFileSync(path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'references', f), 'utf8').replace(/\r\n/g, '\n');
    for (const f of ['task-loop.md', 'task-size.md', 'inline.md', 'kinds.md', 'prompts/implementer.md', 'prompts/final-review.md']) {
      const t = read(f);
      ok(t.includes('Kiểm thử BE:') || /[Tt]ask thuộc phía `không viết test`/.test(t), `AC1.3: ${f} nói chế độ kiểm thử theo phía của task`);
      ok(!/[Pp]lan `không viết test`|[Pp]lan có header `\*\*Kiểm thử:\*\* không viết test`/.test(t), `AC1.3: ${f} không còn gắn "không viết test" cho cả plan`);
    }
    const loop = read('task-loop.md');
    const from = loop.indexOf('\n## Việc phát sinh ngoài plan');
    const sec = loop.slice(from, loop.indexOf('\n## ', from + 1));
    ok(from > 0 && sec.includes('Câu Kiểm thử theo phía') && /trước khi giao/.test(sec), 'AC2.4: task phát sinh ở phía chưa có giá trị thì hỏi trước khi giao');
    const prompt = read('prompts/implementer.md').split('\n').find((l) => l.includes('Dòng `Kiểm thử:` của prompt')) ?? '';
    ok(prompt.includes('**Kiểm thử BE:**') && prompt.includes('**Kiểm thử FE:**'), 'AC1.3: dòng Kiểm thử: của prompt lấy theo phía của task');
  }

  // Task 5, AC3.1: workflow-feature không hỏi Kiểm thử ở Bước 2, hỏi ở thẻ G1
  {
    const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, 'workflows', 'feature', ...p), 'utf8').replace(/\r\n/g, '\n');
    const wf = read('WORKFLOW.md');
    const step = (n) => wf.slice(wf.indexOf(`### Bước ${n}`), wf.indexOf(`### Bước ${n + 1}`));
    ok(!step(2).includes('Kiểm thử') && /câu Kiểm thử \(`?clarify\.md`?\)/.test(step(3)), 'AC3.1: câu Kiểm thử chuyển từ Bước 2 sang Bước 3 (G1)');
    const card = read('references', 'clarify.md').split('\n').find((l) => l.startsWith('- **Câu Kiểm thử')) ?? '';
    ok(card.includes('không nằm trong tin nhắn gom') && card.includes('thẻ G1') && card.includes('Câu Kiểm thử theo phía'), 'AC3.1: clarify.md: hỏi cùng thẻ G1, riêng từng phía');
    const loop = read('references', 'task-loop.md');
    ok(loop.includes('**Kiểm thử BE:**') && loop.includes('**Kiểm thử FE:**'), 'AC3.1: workflow task-loop.md xét chế độ theo phía');
  }

  // Task 6, AC3.2: tài liệu viết plan và spec nêu hai dòng theo phía, không còn áp "không viết test" cho cả plan
  {
    const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, 'plugins', 'engineering', 'skills', ...p), 'utf8').replace(/\r\n/g, '\n');
    const files = [['engineering-plan-writing', 'SKILL.md'], ['engineering-plan-writing', 'references', 'plan-structure.md'],
      ['engineering-plan-writing', 'references', 'self-review.md']];
    for (const f of files) {
      const t = read(...f);
      ok(t.includes('phía `không viết test`') && !/[Pp]lan (header )?`không viết test`/.test(t), `AC3.2: ${f.at(-1)} xét "không viết test" theo phía của task`);
    }
    const ps = read('engineering-plan-writing', 'references', 'plan-structure.md');
    const part = ps.slice(ps.indexOf('\n## Request chia part'));
    ok(ps.includes('**Kiểm thử BE:**') && ps.includes('**Kiểm thử FE:**') && part.includes('**Kiểm thử BE:**'), 'AC3.2: plan-structure.md nêu dòng BE, FE và chép vào plan part');
    const spec = read('engineering-spec-writing', 'references', 'spec-structure.md');
    ok(spec.includes('`Kiểm thử BE:`') && spec.includes('`Kiểm thử FE:`') && !/hỏi gom ở Bước 2/.test(spec), 'AC3.2: spec-structure.md nêu dòng BE, FE hỏi cùng thẻ G1');
  }
}
