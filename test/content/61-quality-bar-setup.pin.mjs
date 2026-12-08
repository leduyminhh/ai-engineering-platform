// Pin: reference quality-bar-setup (dò, hỏi một thẻ, ghi file) và điểm trỏ từ plan-execution (docs/requests/2026-12-08-project-quality-bar-setup).
// AC kiểm ở nơi khác: AC1.5 (engineering-plan-writing), AC6.1–6.2 (task-loop), AC4.x (46 và template), AC5.1, AC5.3, AC5.4, AC7.x, AC8.x.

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
}
