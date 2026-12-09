// Pin: gate Kiểm thử chung của request (docs/requests/2026-12-09-tdd-choice). Mỗi task của plan thêm một khối vào file này.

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

    for (const [name, text] of [['SKILL.md của artifact-templates', read('core', 'skills', 'artifact-templates', 'SKILL.md')], ['CLAUDE.md', read('CLAUDE.md')]]) {
      ok(count(text, 'W30') >= 1 && count(text, 'W31') >= 1, `AC4.3: ${name} nhắc W30 và W31`);
    }
    ok(/`có` với kind ngoài `BE`\/`TOOLING`\/`FE-INT`/.test(read('core', 'skills', 'artifact-templates', 'SKILL.md')), 'AC4.3: SKILL.md của artifact-templates ghi W21 với tập kind BE/TOOLING/FE-INT');
  }

  // Task 5, AC1.5, AC4.1: tài liệu plugin engineering (plan-writing, spec-writing, tdd)
  {
    const slice = (t, from, to) => { const a = t.indexOf(from); const b = t.indexOf(to, a + from.length); return a < 0 ? '' : t.slice(a, b < 0 ? undefined : b); };
    const ps = read('plugins', 'engineering', 'skills', 'engineering-plan-writing', 'references', 'plan-structure.md');
    const tddField = slice(ps, '## Trường TDD', '## Trường UI dùng');
    ok(tddField.includes('**Kiểm thử:**') && tddField.includes('TDD') && tddField.includes('không viết test'), 'AC4.1: plan-structure.md mục Trường TDD nêu header **Kiểm thử:** và hai giá trị');
    ok(/`FE-INT`[^.\n]*`có`|`có`[^.\n]*`FE-INT`/.test(tddField) && /`FE-UI`[^.\n]*không/.test(tddField), 'AC4.1: plan-structure.md Trường TDD: FE-INT được `có`, FE-UI không');
    ok(/không có step viết test/.test(tddField) && /không có dòng `- Test:`/.test(tddField) && /không có task `E2E`/.test(tddField),
      'AC1.5: plan-structure.md: plan "không viết test" không có step viết test, không `- Test:` trong **Files:**, không task E2E');
    ok(slice(ps, '## Kind và chuỗi agent', '## Task DOCS').includes('logic client'), 'AC4.1: plan-structure.md định nghĩa FE-INT gồm logic client');

    const spec = read('plugins', 'engineering', 'skills', 'engineering-spec-writing', 'references', 'spec-structure.md');
    ok(/\*\*Quyết định đã chốt\*\*[^]*?`Kiểm thử:`[^]*?\*\*Quyết định của agent\*\*/.test(spec), 'AC4.1: spec-structure.md nêu dòng `Kiểm thử:` trong Quyết định đã chốt');

    const tdd = read('plugins', 'engineering', 'skills', 'engineering-tdd', 'SKILL.md');
    const rel = slice(tdd, '## Quan hệ với các skill khác', '## Verification');
    ok(/gọi trực tiếp/.test(rel) && /gate Kiểm thử/.test(rel) && /không hỏi/.test(rel), 'AC1.5: engineering-tdd Quan hệ: gọi trực tiếp thì viết test, không hỏi gate Kiểm thử');
  }
}
