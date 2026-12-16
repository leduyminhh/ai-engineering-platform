// Pin request 2026-12-15-parallel-reads-small-tasks: rule 8 cho phép nhiều tool chỉ đọc trong một lượt (AC1.1),
// cảnh báo hook và brief worker nói cùng nghĩa (AC1.2, AC1.3), DOCS thuộc cỡ task Nhỏ (AC2.1, AC2.2),
// quy tắc 4 của model-routing gom request nhỏ cùng ngày (AC3.1).
// Chỉ pin token và độ dài câu, để sửa văn phong không làm pin đỏ.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');

  for (const file of [['core', 'agents', 'AGENTS.template.md'], ['AGENTS.md']]) {
    const name = file.join('/');
    const rule = read(...file).split('\n').find((l) => l.startsWith('8. **One Bash command per call.**')) ?? '';
    ok(/independent read-only tool calls/.test(rule), `AC1.1: rule 8 của ${name} cho phép nhiều tool chỉ đọc độc lập trong một lượt`);
    ok(/a write stays alone/.test(rule), `AC1.1: rule 8 của ${name} tách lệnh ghi khỏi lượt gọi chung`);
    ok(/No `&&`/.test(rule) && /never `cd X && …`/.test(rule), `AC1.1: rule 8 của ${name} vẫn cấm && và cd X && …`);
  }

  const guard = read('core', 'hooks', 'scripts', 'guard-bash.mjs');
  const chain = guard.match(/const CHAIN_TEXT = '([^']*)';/)?.[1] ?? '';
  ok(chain.length > 0, 'AC1.2: tìm thấy hằng CHAIN_TEXT trong guard-bash.mjs');
  if (chain) {
    ok(chain.length <= 300, `AC1.2: CHAIN_TEXT không quá 300 ký tự (có ${chain.length})`);
    ok(chain.includes('lệnh đọc độc lập') && chain.includes('gọi chung một lượt') && chain.includes('lệnh ghi gọi riêng'), 'AC1.2: CHAIN_TEXT nêu lệnh đọc gọi chung một lượt, lệnh ghi gọi riêng');
    ok(chain.includes('git -C') && chain.includes('đường dẫn tuyệt đối'), 'AC1.2: CHAIN_TEXT vẫn nêu git -C và đường dẫn tuyệt đối');
  }

  const brief = read('core', 'skills', 'plan-execution', 'scripts', 'task-brief.mjs');
  const workerRule = brief.split('\n').find((l) => l.includes("'- Một lệnh Bash mỗi call")) ?? '';
  ok(workerRule.includes('gọi chung một lượt'), 'AC1.3: dòng rule 8 của brief worker cho lệnh đọc gọi chung một lượt');

  const taskLoop = read('core', 'skills', 'plan-execution', 'references', 'task-loop.md');
  const sizeStart = taskLoop.indexOf('## Cỡ task và review từng task');
  const sizeSection = sizeStart >= 0 ? taskLoop.slice(sizeStart, taskLoop.indexOf('\n## ', sizeStart + 3) < 0 ? undefined : taskLoop.indexOf('\n## ', sizeStart + 3)) : '';
  const smallLine = sizeSection.split('\n').find((l) => l.startsWith('- **Nhỏ**')) ?? '';
  const largeLine = sizeSection.split('\n').find((l) => l.startsWith('- **Lớn**')) ?? '';
  ok(/`DOCS`/.test(smallLine), 'AC2.1: task-loop.md xếp DOCS vào cỡ Nhỏ');
  ok(!/`DOCS`/.test(largeLine), 'AC2.1: task-loop.md không còn xếp DOCS vào cỡ Lớn');

  const sizeRow = read('core', 'skills', 'plan-execution', 'references', 'task-size.md').split('\n').find((l) => l.startsWith('| `Kind`')) ?? '';
  ok(['FE-UI', 'TOOLING', 'DOCS'].every((k) => sizeRow.includes(`\`${k}\``)), 'AC2.1: bảng điều kiện của task-size.md xếp FE-UI, TOOLING và DOCS vào cỡ Nhỏ');

  const skillRow = read('core', 'skills', 'plan-execution', 'SKILL.md').split('\n').find((l) => l.includes('"Task nhỏ, bỏ review cho nhanh"')) ?? '';
  ok(skillRow.length > 0 && !/`DOCS`/.test(skillRow), 'AC2.1: SKILL.md không còn liệt DOCS trong danh sách kind luôn review');

  const featureLoop = read('workflows', 'feature', 'references', 'task-loop.md');
  ok(/Task cỡ Nhỏ \(mục "Cỡ task và review từng task" của `task-loop\.md`: `FE-UI`\/`TOOLING`\/`DOCS`/.test(featureLoop), 'AC2.1: workflows/feature/references/task-loop.md nêu DOCS trong ngoặc cỡ Nhỏ');

  const adr = read('docs', 'decisions', '0005-small-task-skips-per-task-review.md');
  ok(adr.includes('## Cập nhật 2026-12-15'), 'AC2.2: ADR-0005 có mục Cập nhật 2026-12-15');

  const routing = read('core', 'skills', 'plan-execution', 'references', 'model-routing.md');
  const rule4 = routing.split(/\n(?=\d+\. )/).find((b) => b.startsWith('4. One session handles')) ?? '';
  ok(/several small requests/.test(rule4) && /share one session/.test(rule4), 'AC3.1: quy tắc 4 của model-routing.md cho nhiều request nhỏ cùng ngày dùng chung một phiên');
}
