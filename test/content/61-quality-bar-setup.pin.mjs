// Pin: reference quality-bar-setup (dò, hỏi một thẻ, ghi file) và điểm trỏ từ plan-execution (docs/requests/2026-12-08-project-quality-bar-setup).
// AC kiểm ở nơi khác: AC4.x (46 và template), AC7.x, AC8.x.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const REF = 'core/skills/plan-execution/references/quality-bar-setup.md';
  const SKILL = 'core/skills/plan-execution/SKILL.md';
  const ref = fs.readFileSync(path.join(REPO_ROOT, REF), 'utf8');
  const skill = fs.readFileSync(path.join(REPO_ROOT, SKILL), 'utf8');
  const count = (t, s) => t.split(s).length - 1;
  const h2 = [...ref.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
  const h2Want = ['Mục lục', 'Khi nào kiểm file', 'Dò lệnh và ngưỡng', 'Hỏi một thẻ', 'Ghi file và commit', 'Bỏ qua phần hỏi và đường nhanh', 'Ai đọc file'];

  // Bảy H2 đúng thứ tự, mục lục liệt kê đúng các H2 còn lại (contract 81-references).
  ok(JSON.stringify(h2) === JSON.stringify(h2Want), `AC1.1: quality-bar-setup.md có đủ bảy H2 đúng thứ tự (có: ${h2.join(' | ')})`);
  const tocItems = ref.split('## Mục lục')[1]?.split('\n## ')[0].split('\n').filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim()) ?? [];
  ok(JSON.stringify(tocItems) === JSON.stringify(h2Want.slice(1)), 'AC1.1: mục lục liệt kê khớp các H2 sau nó');

  // AC1.3, AC1.4, AC1.6: cụm đúng một lần.
  ok(count(ref, 'Đã có file thì không hỏi') === 1, 'AC1.3: "Đã có file thì không hỏi" đúng 1 lần');
  ok(count(ref, 'Subagent không hỏi') === 1, 'AC1.4: "Subagent không hỏi" đúng 1 lần');
  ok(count(ref, 'tối đa 3 câu') === 1, 'AC1.6: "tối đa 3 câu" đúng 1 lần');
  ok(count(ref, 'cùng tin nhắn gom') >= 1, 'AC1.1: "cùng tin nhắn gom" có mặt');

  // AC2.1: đủ nguồn dò.
  for (const name of ['package.json', 'pom.xml', 'build.gradle', 'Makefile', 'pyproject.toml', '.github/workflows']) {
    ok(count(ref, name) >= 1, `AC2.1: nêu nguồn dò ${name}`);
  }
  // AC2.2: trong mục Dò lệnh, nguồn 1. (quality-bar.md) đứng trước nguồn 2. (tech-stack.yml).
  const lines = ref.split('\n');
  const qb = lines.findIndex((l) => l.startsWith('1. `project-knowledge/quality-bar.md`'));
  const ts = lines.findIndex((l) => l.startsWith('2. `project-knowledge/tech-stack.yml`'));
  ok(qb >= 0 && ts >= 0 && qb < ts, 'AC2.2: nguồn 1. quality-bar.md đứng trước nguồn 2. tech-stack.yml trong mục Dò lệnh');
  // AC2.3: giá trị dạng <...> không coi là lệnh.
  ok(count(ref, '<...>') >= 1 && count(ref, 'không coi là lệnh') >= 1, 'AC2.3: nêu <...> không coi là lệnh');
  // AC2.4: không ghi ngưỡng số, có câu không tự đặt ngưỡng.
  ok(!/[0-9]+ ?%/.test(ref), 'AC2.4: không có chuỗi khớp [0-9]+ ?%');
  ok(count(ref, 'không tự đặt ngưỡng') >= 1, 'AC2.4: nêu không tự đặt ngưỡng');

  // AC3.1–AC3.4 và AC6.3 (phần reference).
  ok(count(ref, 'không ghi dòng placeholder') >= 1, 'AC3.1: nêu không ghi dòng placeholder');
  ok(count(ref, '[giả định]') >= 1, 'AC3.2: nêu [giả định] cho dòng thiếu');
  ok(count(ref, 'docs(quality-bar)') >= 1 && count(ref, 'commit đầu') >= 1 && count(ref, 'git-workflow') >= 1, 'AC3.3: commit docs(quality-bar), commit đầu, qua git-workflow');
  ok(count(ref, 'nhánh protected') >= 1, 'AC3.4: nêu nhánh protected dừng trước commit');
  ok(count(ref, 'không tính là bỏ review cuối') >= 1, 'AC6.3: tắt auditor không tính là bỏ review cuối');

  // AC5.2: SKILL.md của plan-execution trỏ reference và mục Review.
  const pointer = skill.split('\n').filter((l) => l.includes('quality-bar-setup.md'));
  ok(pointer.length >= 1, 'AC5.2: SKILL.md trỏ quality-bar-setup.md');
  ok(pointer.some((l) => l.includes('Review')), 'AC5.2: dòng trỏ trong SKILL.md nhắc mục Review');

  const finalRev = fs.readFileSync(path.join(REPO_ROOT, 'core/skills/plan-execution/references/prompts/final-review.md'), 'utf8');
  ok(['Auditor ở review cuối', 'Công cụ quét ở review cuối', 'chưa quét'].every((s) => count(finalRev, s) >= 1),
    'FR5: prompts/final-review.md nêu Auditor ở review cuối, Công cụ quét ở review cuối và chưa quét');

  // AC5.3, AC6.1–AC6.3 (điểm đọc của plan-execution): đúng mục, đúng dòng.
  const loop = fs.readFileSync(path.join(REPO_ROOT, 'core/skills/plan-execution/references/task-loop.md'), 'utf8');
  const fin = fs.readFileSync(path.join(REPO_ROOT, 'core/skills/plan-execution/references/finish.md'), 'utf8');
  const section = (t, title) => {
    const start = t.indexOf(`\n## ${title}\n`);
    if (start < 0) return '';
    const rest = t.slice(start + 1);
    const end = rest.indexOf('\n## ', 1);
    return end < 0 ? rest : rest.slice(0, end);
  };
  const sizeSec = section(loop, 'Cỡ task và review từng task');
  const reviewSec = section(loop, 'Review cuối và các điểm cố định');
  const step4 = fin.slice(fin.indexOf('4. **Full suite**'), fin.indexOf('4b. **Tự rà soát'));
  const floor = sizeSec.split('\n').filter((l) => l.includes('luôn review từng task'));
  ok(count(step4, 'quality-bar.md') >= 1, 'AC5.3: bước 4 của finish.md (full suite) lấy lệnh từ quality-bar.md');
  ok(count(reviewSec, 'quality-bar.md') >= 1, 'AC5.3: mục Review cuối của task-loop.md đọc quality-bar.md');
  ok(floor.some((l) => l.includes('nhạy cảm') && l.includes('chỉ cuối')), 'AC6.1: sàn trong mục cỡ task nêu "luôn review từng task" với "nhạy cảm" và "chỉ cuối"');
  ok(floor.some((l) => l.includes('TDD') && l.includes('chỉ cuối')), 'AC6.2: sàn trong mục cỡ task nêu "luôn review từng task" với "TDD" và "chỉ cuối"');
  ok(count(reviewSec, 'review cuối toàn nhánh luôn chạy') >= 1, 'AC6.3: mục Review cuối của task-loop.md nêu "review cuối toàn nhánh luôn chạy"');

  // AC1.1, AC1.2, AC1.5, AC5.1, AC5.4: điểm trỏ trong workflow và plan-writing, kiểm trong đúng mục.
  const between = (t, from, to) => {
    const a = t.indexOf(from);
    if (a < 0) return '';
    const b = t.indexOf(to, a + from.length);
    return b < 0 ? t.slice(a) : t.slice(a, b);
  };
  const feat = fs.readFileSync(path.join(REPO_ROOT, 'workflows/feature/WORKFLOW.md'), 'utf8');
  const bug = fs.readFileSync(path.join(REPO_ROOT, 'workflows/bugfix/WORKFLOW.md'), 'utf8');
  const small = fs.readFileSync(path.join(REPO_ROOT, 'workflows/bugfix/references/small.md'), 'utf8');
  const planW = fs.readFileSync(path.join(REPO_ROOT, 'plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md'), 'utf8');
  const featStep2 = between(feat, '### Bước 2 ', '### Bước 3 ');
  ok(count(featStep2, 'cùng tin nhắn gom') >= 1 && count(featStep2, 'quality-bar') >= 1, 'AC1.1: Bước 2 của workflow-feature nêu thẻ quality-bar cùng tin nhắn gom');
  ok(count(small, 'không hỏi và không ghi') >= 1, 'AC1.2: small.md nêu cỡ nhỏ không hỏi và không ghi quality-bar.md');
  const planStep = between(planW, '## Độ mịn step', '## Kind và chuỗi agent');
  ok(count(planStep, 'chỉ đọc') >= 1 && count(planStep, 'quality-bar.md') >= 1, 'AC1.5: Độ mịn step của plan-structure nêu chỉ đọc quality-bar.md');
  for (const [name, t] of [['feature', feat], ['bugfix', bug]]) {
    const step1 = between(t, '### Bước 1 ', '### Bước 2 ');
    ok(count(step1, 'quality-bar.md') >= 1 && count(step1, 'quality-bar-setup.md') >= 1, `AC5.1: Bước 1 của workflow-${name} nhắc quality-bar.md và quy tắc dò`);
  }
  ok(count(planStep, 'Phạm vi') >= 1 && count(planStep, 'toàn project') >= 1, 'AC5.4: Độ mịn step của plan-structure lọc lệnh theo Phạm vi');
}
