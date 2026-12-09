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
      ok(text.includes('W1–W31') && !text.includes('W1–W29'), `AC4.3: ${name} ghi dải cảnh báo W1–W31`);
    }
    ok(/`có` với kind ngoài `BE`\/`TOOLING`\/`FE-INT`/.test(read('core', 'skills', 'artifact-templates', 'SKILL.md')), 'AC4.3: SKILL.md của artifact-templates ghi W21 với tập kind BE/TOOLING/FE-INT');
  }
}
