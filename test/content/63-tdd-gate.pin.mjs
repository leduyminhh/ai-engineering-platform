// Pin: gate Kiểm thử chung của request (docs/requests/2026-12-09-tdd-choice). Mỗi task của plan thêm một khối vào file này.

import { taskLoopText } from '../task-loop-text.mjs';

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const count = (t, s) => t.split(s).length - 1;

  // Task 4, AC4.3: template, skill artifact-templates và CLAUDE.md nói cùng một gate và hai cảnh báo mới
  {
    const plan = read('core', 'skills', 'artifact-templates', 'references', 'plan.template.md');
    const gate = plan.indexOf('**Kiểm thử:**');
    ok(plan.indexOf('**Spec:**') >= 0 && gate > plan.indexOf('**Spec:**') && gate < plan.indexOf('**Requirement:**'), 'AC4.3: plan.template.md có dòng **Kiểm thử:** ngay sau **Spec:**, trước **Requirement:**');
    ok(plan.includes('TDD | không viết test —'), 'AC4.3: plan.template.md nêu hai giá trị TDD và "không viết test — <lý do>"');
    const tddLine = plan.split('\n').find((l) => l.startsWith('**TDD:**')) ?? '';
    ok(/FE-INT/.test(tddLine), 'AC4.3: chú thích **TDD:** của plan.template.md nêu FE-INT');

    const qb = read('core', 'skills', 'artifact-templates', 'references', 'quality-bar.template.md');
    const review = qb.slice(qb.indexOf('## Review'));
    ok(review.includes('TDD hiệu lực `có`') && !review.includes('`BE` có TDD'), 'AC4.3: quality-bar.template.md ## Review nêu sàn là task có TDD hiệu lực `có`');

    for (const [name, text] of [['SKILL.md của artifact-templates', read('core', 'skills', 'artifact-templates', 'SKILL.md') + read('core', 'skills', 'artifact-templates', 'references', 'template-index.md')], ['CLAUDE.md', read('CLAUDE.md') + read('docs', 'architecture.md')]]) {
      ok(count(text, 'W30') >= 1 && count(text, 'W31') >= 1, `AC4.3: ${name} nhắc W30 và W31`);
    }
    ok(/`có` với kind ngoài `BE`\/`TOOLING`\/`FE-INT`/.test(read('core', 'skills', 'artifact-templates', 'references', 'template-index.md')), 'AC4.3: SKILL.md của artifact-templates ghi W21 với tập kind BE/TOOLING/FE-INT');
  }

  // Task 5, AC1.5, AC4.1: tài liệu plugin engineering (plan-writing, spec-writing, tdd)
  {
    const slice = (t, from, to) => { const a = t.indexOf(from); const b = t.indexOf(to, a + from.length); return a < 0 ? '' : t.slice(a, b < 0 ? undefined : b); };
    const ps = read('plugins', 'engineering', 'skills', 'engineering-plan-writing', 'references', 'plan-structure.md');
    const tddField = slice(ps, '## Trường TDD', '## Trường UI dùng');
    ok(tddField.includes('**Kiểm thử:** TDD') && tddField.includes('không viết test'),'AC4.1: plan-structure.md mục Trường TDD nêu header **Kiểm thử:** và hai giá trị');
    ok(/`FE-INT`[^.\n]*`có`|`có`[^.\n]*`FE-INT`/.test(tddField) && /`FE-UI`[^.\n]*không/.test(tddField), 'AC4.1: plan-structure.md Trường TDD: FE-INT được `có`, FE-UI không');
    ok(/không có step viết test/.test(tddField) && /không có dòng `- Test:`/.test(tddField) && /không có task `E2E`/.test(tddField),
      'AC1.5: plan-structure.md: plan "không viết test" không có step viết test, không `- Test:` trong **Files:**, không task E2E');
    ok(slice(ps, '## Kind và chuỗi agent', '## Task DOCS').includes('logic client'), 'AC4.1: plan-structure.md định nghĩa FE-INT gồm logic client');

    // Review Task 5 F2: plan part nhận header như Global Constraints (phiên part chỉ đọc plan part)
    ok(slice(ps, '## Request chia part', '## Có tasks.md').includes('**Kiểm thử:**') && !/kế thừa header/.test(ps), 'AC1.5: plan-structure.md: header **Kiểm thử:** chép vào plan part, không "kế thừa"');
    // Review Task 5 F1: quy trình và tự soát của engineering-plan-writing không bắt `- Test:` ở plan không viết test (AC4.1)
    const planSkillDir = ['plugins', 'engineering', 'skills', 'engineering-plan-writing'];
    const planSkill = read(...planSkillDir, 'SKILL.md');
    const selfReview = read(...planSkillDir, 'references', 'self-review.md');
    ok(count(planSkill, '`- Test:`') === 2 && planSkill.split('\n').filter((l) => l.includes('`- Test:`')).every((l) => l.includes('không viết test')),
      'AC4.1: SKILL.md của engineering-plan-writing: mọi chỗ đòi `- Test:` có ngoại lệ plan "không viết test"');
    ok(selfReview.split('\n').filter((l) => l.includes('`- Test:`')).every((l) => /không viết test/.test(l + (selfReview.split('\n')[selfReview.split('\n').indexOf(l) + 1] ?? ''))),
      'AC4.1: self-review.md mục 1 có ngoại lệ plan "không viết test" cho `- Test:`');

    const spec = read('plugins', 'engineering', 'skills', 'engineering-spec-writing', 'references', 'spec-structure.md');
    ok(/\*\*Quyết định đã chốt\*\*[^]*?`Kiểm thử:`[^]*?\*\*Quyết định của agent\*\*/.test(spec), 'AC4.1: spec-structure.md nêu dòng `Kiểm thử:` trong Quyết định đã chốt');

    const tdd = read('plugins', 'engineering', 'skills', 'engineering-tdd', 'SKILL.md');
    const rel = slice(tdd, '## Quan hệ với các skill khác', '## Verification');
    ok(/gọi trực tiếp/.test(rel) && /gate Kiểm thử/.test(rel) && /không hỏi/.test(rel), 'AC1.5: engineering-tdd Quan hệ: gọi trực tiếp thì viết test, không hỏi gate Kiểm thử');
  }

  // Task 6, AC3.3, AC4.1, AC4.2: prompt giao việc, review và kinds.md của plan-execution
  {
    const PE = ['core', 'skills', 'plan-execution', 'references'];
    const impl = read(...PE, 'prompts', 'implementer.md');
    const step3 = impl.slice(impl.indexOf('3. Task TDD'), impl.indexOf('4. Test phủ AC'));
    ok(step3.includes('không viết test') && step3.includes('không tạo file test') && step3.includes('bỏ step viết test'),
      'AC4.2: implementer.md mục 3 có nhánh "không viết test": không tạo file test, bỏ step viết test của brief');
    ok(/`Kiểm thử: TDD`[^\n]*(?:\n[^\n]*)?`\*\*TDD:\*\*`/.test(step3) && /BE, TOOLING(?: và|,) FE-INT/.test(step3),
      'AC1.1: implementer.md mục 3: Kiểm thử TDD mà brief thiếu dòng **TDD:** thì BE, TOOLING, FE-INT là có (đường thay đổi nhỏ không plan)');
    ok(/^Kiểm thử:/m.test(impl), 'AC4.2: implementer.md có dòng "Kiểm thử:" trong prompt giao việc');
    ok(impl.includes('mặc định của kind: BE là `có`'), 'AC3.3: implementer.md giữ nhánh mặc định theo kind (pin 31)');

    const review = read(...PE, 'prompts', 'task-review.md');
    ok(review.includes('không viết test') && review.includes('không xếp `major`'), 'AC4.2: task-review.md: không viết test thì thiếu test không xếp `major`');
    const fin = read(...PE, 'prompts', 'final-review.md');
    ok(fin.includes('không viết test') && fin.includes('mỗi AC ≥ 1 test') && fin.includes('không có test mới theo gate Kiểm thử'),
      'AC4.2: final-review.md miễn gate "mỗi AC ≥ 1 test" và ghi remaining_risks "không có test mới theo gate Kiểm thử"');

    ok(fin.includes('không đòi test phủ'), 'AC4.2: final-review.md bước 10: Review Focus đối chiếu bằng đọc diff, không đòi test phủ khi không viết test');

    const kinds = read(...PE, 'kinds.md');
    // Bảng Kind giữ nguyên văn 8 dòng (pin 62-engineering-standardize), nên ghi chú TDD của FE-INT nằm ở đoạn dưới bảng
    ok(kinds.split('\n').some((l) => l.includes('`FE-INT`') && l.includes('TDD khi hiệu lực `có`') && !l.startsWith('|')), 'AC4.1: kinds.md: FE-INT "TDD khi hiệu lực `có`"');
    ok(kinds.includes('logic client'), 'AC4.1: kinds.md định nghĩa FE-INT gồm logic client');
    ok(/không viết test[^\n]*`FE-UI`[^\n]*`frontend-implementer` → `frontend-reviewer`|`FE-UI`[^\n]*không viết test[^\n]*`frontend-implementer` → `frontend-reviewer`/.test(kinds),
      'AC4.1: kinds.md: chế độ không viết test, FE-UI = frontend-implementer → frontend-reviewer');
    ok(read('plugins', 'frontend', 'agents', 'frontend-implementer.md').includes('không cần `tdd`'), 'AC3.3: frontend-implementer.md vẫn nêu "không cần `tdd`"');
  }

  // Task 7, AC1.2, AC4.2, AC4.3: sàn review, ledger, inline và thứ tự ưu tiên khi vượt 4 câu hỏi
  {
    const PE = ['core', 'skills', 'plan-execution', 'references'];
    const slice = (t, from, to) => { const a = t.indexOf(from); const b = t.indexOf(to, a + from.length); return a < 0 ? '' : t.slice(a, b < 0 ? undefined : b); };
    const loop = taskLoopText();
    const size = read(...PE, 'task-size.md');
    const inl = read(...PE, 'inline.md');
    const qbs = read(...PE, 'quality-bar-setup.md');

    const OLD = '`BE` có `**TDD:** có`';
    for (const [name, text] of [['task-loop.md', loop], ['inline.md', inl], ['quality-bar-setup.md', qbs]]) {
      ok(!text.includes(OLD), `AC4.3: ${name} không còn sàn "BE có **TDD:** có"`);
    }
    const sizeSec = slice(loop, '## Cỡ task và review từng task', '\n## ');
    ok(sizeSec.includes('TDD hiệu lực `có`') && sizeSec.includes('TDD hiệu lực `không`'), 'AC4.3: task-loop.md mục Cỡ task đọc TDD hiệu lực `có`/`không`, không đọc thẳng dòng **TDD:**');
    ok(size.includes('TDD hiệu lực'), 'AC4.3: task-size.md đọc điều kiện TDD theo TDD hiệu lực');
    ok(inl.includes('TDD hiệu lực `có`'), 'AC4.3: inline.md: sàn và `red:` theo TDD hiệu lực `có`');
    ok(qbs.includes('TDD hiệu lực `có`'), 'AC4.3: quality-bar-setup.md: sàn là task có TDD hiệu lực `có`');

    ok(/không viết test[^\n]*frontend-test-writer|frontend-test-writer[^\n]*không viết test/.test(loop), 'AC4.2: task-loop.md nêu chế độ không viết test bỏ frontend-test-writer');
    ok(/không viết test[^\n]*tests: <lệnh/.test(loop), 'AC4.2: task-loop.md: không viết test thì dòng ledger complete vẫn có `tests: <lệnh kiểm có sẵn> exit 0`');

    const card = slice(qbs, '## Hỏi một thẻ', '## Ghi file và commit');
    ok(/Q1 > câu `?Review`?/.test(card) && !card.includes('câu Kiểm thử'), 'AC1.2: quality-bar-setup.md: thứ tự ưu tiên Q1 > câu Review khi vượt 4 câu (câu Kiểm thử hỏi ở thẻ G1, G2)');
    ok(!qbs.includes('Q1 luôn có mặt'), 'AC1.2: quality-bar-setup.md không còn "Q1 luôn có mặt" (Q1 bị bỏ sau cùng khi thiếu chỗ)');
    ok(loop.split('\n').some((l) => l.includes('không viết test') && l.includes('cỡ nhỏ') && l.includes('tests:')), 'AC4.2: task-loop.md: plan không viết test, dòng complete cỡ nhỏ cũng có `tests:`');
    const step4 = loop.split('\n').find((l) => l.includes('Nhận `agent_result`') || l.includes('Task TDD `có` (dòng `**TDD:**` trong brief')) ?? '';
    ok(/Kiểm thử:/.test(step4) && /FE-INT/.test(step4), 'AC1.1: task-loop.md bước 4: brief thiếu dòng TDD thì theo `Kiểm thử:` của prompt (BE, TOOLING, FE-INT khi TDD)');
  }

  // Task 8, AC1.1, AC1.2, AC1.4, AC5.1: thẻ Kiểm thử của plan-execution chạy độc lập và hàng ask-user.md
  {
    const PE = ['core', 'skills', 'plan-execution'];
    const skill = read(...PE, 'SKILL.md');
    const step1 = read(...PE, 'references', 'startup-details.md');
    const card = step1.indexOf('thẻ Kiểm thử');
    const run = step1.indexOf('Rồi hỏi thẻ Cách thực thi');
    ok(card >= 0 && run > card, 'AC1.4: SKILL.md bước 1: thẻ Kiểm thử hỏi trước thẻ Cách thực thi');
    ok(step1.includes('^Ruling: kiểm thử') && step1.includes('Ruling: kiểm thử — giữ như plan'), 'AC1.4: SKILL.md bước 1: chỉ hỏi khi plan thiếu header và ledger thiếu `^Ruling: kiểm thử`; chọn giữ như plan thì ghi Ruling');
    ok(step1.includes('giữ như plan (Recommended)') && step1.includes('`TDD`') && step1.includes('`Không viết test`'), 'AC1.4: SKILL.md bước 1: ba lựa chọn giữ như plan (Recommended), TDD, Không viết test');
    ok(/header `\*\*Kiểm thử:\*\*/.test(step1) && step1.includes('docs(plan)'), 'AC1.4: SKILL.md bước 1: chọn TDD hoặc Không viết test thì ghi header vào plan.md rồi commit docs(plan)');

    const rows = read(...PE, 'references', 'ask-user.md').split('\n').filter((l) => l.startsWith('| '));
    const at = (prefix) => rows.findIndex((l) => l.startsWith(prefix));
    const g1 = at('| G1 duyệt design'); const gate = at('| Gate Kiểm thử'); const g2 = at('| G2 duyệt plan');
    ok(g1 >= 0 && gate === g1 + 1 && g2 === gate + 1, 'AC1.1: ask-user.md có hàng "Gate Kiểm thử" ngay sau G1 và trước G2');
    ok(rows[gate]?.includes('TDD (Recommended)') && rows[gate]?.includes('giữ như plan (Recommended)'), 'AC1.1: hàng Gate Kiểm thử nêu hai bộ lựa chọn (workflow-feature và plan-execution độc lập)');
    ok(rows[g2]?.includes('cột TDD') && rows[g2]?.includes('**Kiểm thử:**'), 'AC5.1: hàng G2 nêu cột TDD của bảng task và trích dòng **Kiểm thử:**');
    ok(!(rows[at('| Cách thực thi')] ?? 'Kiểm thử').includes('Kiểm thử'), 'AC1.4: hàng Cách thực thi không đổi (không nhắc Kiểm thử)');
  }

  // Task 9, AC3.1, AC3.2, AC3.3: FE-INT làm TDD trong frontend-data-integrator và skill frontend-data-integration
  {
    const agent = read('plugins', 'frontend', 'agents', 'frontend-data-integrator.md');
    const skill = read('plugins', 'frontend', 'skills', 'frontend-data-integration', 'SKILL.md');
    for (const [name, text] of [['agent frontend-data-integrator', agent], ['skill frontend-data-integration', skill]]) {
      ok(text.includes('Task TDD `có`') && text.includes('chữ ký rỗng'), `AC3.1: ${name} nêu nhánh Task TDD \`có\`: tạo chữ ký rỗng trước`);
      ok(text.includes('renderHook') && text.includes('msw') && /vì assertion/.test(text) && /import|TypeScript/.test(text), `AC3.1: ${name}: test hook/container bằng renderHook và msw, đỏ vì assertion, không phải lỗi import hay TypeScript`);
      ok(text.includes('tdd.red') && text.includes('tdd.green'), `AC3.1: ${name} nêu tdd.red và tdd.green`);
      ok(/vitest|jest/.test(text) && text.includes('blocked') && text.includes('questions[]'), `AC3.2: ${name}: thiếu vitest/jest hoặc msw thì status blocked kèm questions[]`);
    }
    ok(skill.includes('`Phạm vi` `fe`') && skill.includes('quality-bar.md'), 'AC3.1: skill lấy lệnh test hẹp từ dòng `Phạm vi` `fe` của quality-bar.md');
    ok(/^\s+tdd:/m.test(skill) || /\btdd: \{ ?red/.test(agent), 'AC3.1: Report trả về có khoá tdd { red, green }');
    ok(/Task `\*\*TDD:\*\* không`|TDD `không`/.test(agent), 'AC3.3: agent: task TDD `không` giữ quy trình cũ');
    const h2 = (skill.match(/^## .*$/gm) ?? []).join('|');
    ok(h2 === '## Tiền đề|## Ranh giới an toàn (CLAUDE.md)|## Quy trình|## Report trả về|## Rủi ro còn lại (luôn nêu)', `AC3.3: skill giữ nguyên các H2 (contract 80, 81): ${h2}`);
    ok(read('plugins', 'frontend', 'agents', 'frontend-implementer.md').includes('không cần `tdd`') && !read('plugins', 'frontend', 'agents', 'frontend-test-writer.md').includes('tdd.red'),
      'AC3.3: frontend-implementer vẫn "không cần `tdd`", frontend-test-writer không nhận nhánh tdd (FE-UI giữ chuỗi cũ)');
  }

  // Task 10, AC1.1, AC1.2, AC1.3, AC4.2, AC6.2: workflow-feature hỏi câu Kiểm thử, bugfix không đụng
  {
    const WF = ['workflows', 'feature'];
    const wf = read(...WF, 'WORKFLOW.md');
    const slice = (t, from, to) => { const a = t.indexOf(from); const b = t.indexOf(to, a + from.length); return a < 0 ? '' : t.slice(a, b < 0 ? undefined : b); };
    const step2 = slice(wf, '### Bước 2', '### Bước 3');
    const step3 = slice(wf, '### Bước 3', '### Bước 4');
    ok(step3.includes('Kiểm thử'), 'AC1.1: WORKFLOW.md Bước 3 (G1) nhắc câu Kiểm thử');
    const gate5 = slice(wf, '### Bước 5', '### Bước 6').split('\n').find((l) => l.startsWith('- **Gate:**')) ?? '';
    ok(gate5.includes('mỗi AC ≥ 1 test') && gate5.includes('không viết test'), 'AC4.2: WORKFLOW.md Bước 5 Gate: "mỗi AC ≥ 1 test" miễn khi plan không viết test');

    const clarify = read(...WF, 'references', 'clarify.md');
    ok(clarify.includes('câu Kiểm thử') && clarify.includes('`TDD (Recommended)`') && clarify.includes('`Không viết test`') && clarify.includes('`Other`'), 'AC1.1: clarify.md mô tả câu Kiểm thử với TDD (Recommended), Không viết test, Other');
    ok(/quality-bar\.md[^\n]*(đã có|đã tồn tại)[^\n]*(vẫn hỏi|vẫn có)|(vẫn hỏi|vẫn có)[^\n]*quality-bar\.md/.test(clarify), 'AC1.1: clarify.md: câu Kiểm thử vẫn hỏi kể cả khi quality-bar.md đã có');
    ok(/Không hỏi ở việc rõ và nhỏ/.test(clarify) && clarify.split('\n').some((l) => l.includes('câu Kiểm thử') && l.includes('Không hỏi ở việc rõ và nhỏ')), 'AC1.3: clarify.md: việc rõ và nhỏ không hỏi câu Kiểm thử');
    ok(/câu Kiểm thử \(`?clarify\.md`?\)/.test(step3), 'AC1.1: WORKFLOW.md Bước 3 dẫn clarify.md cho câu Kiểm thử (ca thay đổi nhỏ ghi vào requirement.md)');
    const dod = wf.split('\n').find((l) => l.startsWith('- [ ] Mọi task `complete`')) ?? '';
    ok(dod.includes('mỗi AC ≥1 test') && dod.includes('không viết test'), 'AC4.2: WORKFLOW.md Definition of Done: "mỗi AC ≥1 test" có ngoại lệ không viết test');
    const cp = read(...WF, 'references', 'checkpoints.md').split('\n').find((l) => l.includes('Mỗi acceptance criterion có ≥1 test')) ?? '';
    ok(cp.includes('không viết test'), 'AC4.2: checkpoints.md DoD: "Mỗi acceptance criterion có ≥1 test" có ngoại lệ không viết test');
    ok(!gate5.includes('plan `không viết test`') && !read(...WF, 'references', 'task-loop.md').includes('miễn khi plan `không viết test`'), 'AC4.2: ngoại lệ gate gắn với `không viết test`, không gắn "plan" (thay đổi nhỏ không có plan.md)');
    ok(/`Kiểm thử:`[^\n]*`requirement\.md`|`requirement\.md`[^\n]*`Kiểm thử:`/.test(clarify), 'AC1.1: clarify.md: thay đổi nhỏ ghi dòng `Kiểm thử:` vào requirement.md');

    const loop = read(...WF, 'references', 'task-loop.md');
    ok(/`FE-INT`[^\n]*TDD[^\n]*hiệu lực/.test(loop) || /TDD hiệu lực[^\n]*`FE-INT`/.test(loop), 'AC4.2: workflow task-loop.md nêu FE-INT làm TDD khi hiệu lực `có`');
    ok(/Kiểm thử[^\n]*không viết test[^\n]*frontend-test-writer|không viết test[^\n]*bỏ[^\n]*frontend-test-writer/.test(loop), 'AC4.2: workflow task-loop.md nêu chuỗi không viết test (bỏ frontend-test-writer)');

    const bugfixFiles = (d) => fs.readdirSync(path.join(REPO_ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? bugfixFiles(`${d}/${e.name}`) : [`${d}/${e.name}`]));
    const mentions = bugfixFiles('workflows/bugfix').filter((f) => /gate Kiểm thử/i.test(fs.readFileSync(path.join(REPO_ROOT, f), 'utf8')));
    ok(mentions.length === 0, `AC1.3: workflows/bugfix/ không nhắc "gate Kiểm thử" (${mentions.join(', ') || 'sạch'})`);
  }
  // AC2.1, AC2.3: TDD hiệu lực theo header Kiểm thử (8 kind × 3 trạng thái) và testMode; chạy bằng --only tdd-gate
  {
    const { pathToFileURL } = await import('node:url');
    const tb = await import(pathToFileURL(path.join(REPO_ROOT, 'core', 'skills', 'plan-execution', 'scripts', 'task-brief.mjs')).href);
    const cr = await import(pathToFileURL(path.join(REPO_ROOT, 'core', 'skills', 'artifact-templates', 'scripts', 'check-request.mjs')).href);
    const T = 'TDD';
    const N = 'không viết test';
    const logic = ['BE', 'TOOLING', 'FE-INT'];
    for (const kind of cr.TASK_KINDS) {
      const want = [[undefined, kind === 'BE' ? 'có' : 'không'], [T, logic.includes(kind) ? 'có' : 'không'], [N, 'không']];
      for (const [mode, value] of want) {
        const e = tb.effectiveTdd(`### Task 1: x\n**Kind:** ${kind}\n`, mode);
        ok(e.value === value && e.defaulted === true, `AC2.1: kind ${kind}, header ${mode ?? 'vắng'} → TDD ${value}`);
      }
    }
    // Dòng task: hợp lệ thắng khi header vắng hoặc TDD; header "không viết test" thắng mọi dòng task
    const line = (kind, tddLine, mode) => tb.effectiveTdd(`### Task 1: x\n**Kind:** ${kind}\n**TDD:** ${tddLine}\n`, mode);
    ok(line('FE-INT', 'có', undefined).value === 'có' && !line('FE-INT', 'có', undefined).defaulted, 'AC2.1: FE-INT ghi "có", header vắng → công nhận');
    ok(line('BE', 'không — ngoại lệ', T).value === 'không' && !line('BE', 'không — ngoại lệ', T).defaulted, 'AC2.1: header TDD, task "không — lý do" thắng');
    ok(line('FE-UI', 'có', T).value === 'không' && line('FE-UI', 'có', T).defaulted, 'AC2.1: FE-UI ghi "có" vẫn không được công nhận ở header TDD');
    ok(line('BE', 'có', N).value === 'không' && line('TOOLING', 'có', N).value === 'không', 'AC2.3: header "không viết test" thắng dòng task "có"');

    // testMode: dòng đầu tiên ngoài khối code, trước ### Task đầu tiên; giá trị lạ hoặc thiếu lý do coi như vắng
    const plan = (hdr) => `# Plan\n**Goal:** x\n${hdr}\n\n### Task 1: a\n**Kind:** BE\n`;
    for (const [v, want] of [['TDD', T], ['không viết test — người dùng chọn', N], ['không viết test', undefined], ['không viết test —   ', undefined],
      ['sau', undefined], ['', undefined], ['tdd', undefined]]) {
      ok(tb.testMode?.(plan(`**Kiểm thử:** ${v}`)) === want, `AC2.1: testMode(${JSON.stringify(v)}) → ${want ?? 'vắng'}`);
    }
    ok(tb.testMode?.(plan('```\n**Kiểm thử:** TDD\n```')) === undefined, 'AC2.1: header trong khối code không tính');
    ok(tb.testMode?.('# Plan\n### Task 1: a\n**Kiểm thử:** TDD\n') === undefined, 'AC2.1: header sau ### Task đầu tiên không tính');
    ok(tb.testMode?.(plan('**Kiểm thử:** TDD\n**Kiểm thử:** không viết test — x')) === T, 'AC2.1: dòng header đầu tiên thắng');
  }

  // Quét 4b (AC4.2): FE-INT ở chế độ không viết test bỏ test msw của I5, không tạo file test
  {
    const skill = read('plugins', 'frontend', 'skills', 'frontend-data-integration', 'SKILL.md');
    const i5 = skill.slice(skill.indexOf('### I5.'), skill.indexOf('### I6.'));
    ok(i5.includes('không viết test') && /bỏ[^\n]*msw|msw[^\n]*bỏ/.test(i5), 'AC4.2: frontend-data-integration I5: Kiểm thử không viết test thì bỏ test msw');
    const agent = read('plugins', 'frontend', 'agents', 'frontend-data-integrator.md');
    ok(/không viết test[^\n]*(không tạo|bỏ)[^\n]*test/.test(agent), 'AC4.2: frontend-data-integrator.md: Kiểm thử không viết test thì không tạo file test');
  }

  // Review cuối F1 (AC1.1, AC4.2): cỡ thay đổi nhỏ không có plan.md, lựa chọn nằm ở dòng Kiểm thử: của requirement.md
  {
    const PE = ['core', 'skills', 'plan-execution', 'references'];
    const loop4 = taskLoopText().split('\n').find((l) => l.startsWith('4. **Nhận `agent_result`**')) ?? '';
    ok(/không viết test[^\n]*(mọi task|mọi kind)[^\n]*không/.test(loop4), 'AC4.2: task-loop.md bước 4: dòng Kiểm thử: không viết test → mọi task là không (không đòi tdd)');
    const review = read(...PE, 'prompts', 'task-review.md').split('\n').filter((l) => l.includes('không viết test')).join(' ');
    ok(review.includes('requirement.md') && review.includes('Kiểm thử:'), 'AC4.2: task-review.md miễn cả khi dòng Kiểm thử: nằm ở requirement.md hoặc prompt');
    ok(/Kiểm thử: không viết test` thì mọi kind là `không`/.test(read(...PE, 'prompts', 'implementer.md')), 'AC4.2: implementer.md: prompt Kiểm thử: không viết test → mọi kind là không, kể cả khi brief thiếu dòng Kiểm thử');
    const fin = read(...PE, 'prompts', 'final-review.md').split('\n').find((l) => l.startsWith('10.')) ?? '';
    ok(fin.includes('requirement.md') && fin.includes('không viết test'), 'AC4.2: final-review.md bước 10 miễn cả khi cỡ thay đổi nhỏ chọn không viết test (requirement.md)');
  }
}
