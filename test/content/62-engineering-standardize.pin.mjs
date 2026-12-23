// Pin: bảng Kind ở core và các con trỏ tới nó (docs/requests/2026-12-08-engineering-standardize, R4).
// 8 dòng bảng chép nguyên văn từ plan-structure.md ở master để pin không tự so file với chính nó.

const KIND_ROWS = [
  '| `BE` | `backend-implementer` (TDD mặc định) → `backend-reviewer` |',
  '| `FE-UI` | `frontend-implementer` → `frontend-test-writer` → `frontend-reviewer` |',
  '| `FE-INT` | `frontend-data-integrator` → `frontend-reviewer` |',
  '| `E2E` | `frontend-e2e-test-writer` → `frontend-reviewer` |',
  '| `DB` | `data-migration-writer` → `backend-reviewer` |',
  '| `CT` | `backend-implementer` (skill `backend-api-contract`) → `backend-reviewer` |',
  '| `DOCS` | `general-purpose` (`model: haiku`) → `general-purpose` |',
  '| `TOOLING` | session chính tự làm, review bằng `general-purpose` |',
];

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => {
    try { return fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8').replace(/\r\n/g, '\n'); } catch { return ''; }
  };
  const PE = ['core', 'skills', 'plan-execution'];

  const kinds = read(...PE, 'references', 'kinds.md');
  const kindLines = kinds.replace(/\n$/, '').split('\n');
  ok(kinds !== '' && kindLines.length <= 100, `AC4.1: kinds.md tồn tại, ≤ 100 dòng (có ${kinds === '' ? 0 : kindLines.length})`);
  const missing = KIND_ROWS.filter((r) => !kindLines.includes(r));
  ok(missing.length === 0, `AC4.1: kinds.md chứa nguyên văn 8 dòng bảng Kind (thiếu: ${missing.join(' ; ')})`);
  ok(['W17', 'W18', 'W24'].every((w) => kinds.includes(w)), 'AC4.1: kinds.md nêu W17, W18, W24 của check-request.mjs');

  const skill = read(...PE, 'SKILL.md');
  const orchestrate = skill.slice(skill.indexOf('Skill chỉ **điều phối**'), skill.indexOf('## Quy trình'));
  ok(orchestrate.includes('references/kinds.md') && !orchestrate.includes('plan-structure.md'),
    'AC4.3: plan-execution SKILL.md đoạn "Skill chỉ điều phối" trỏ references/kinds.md, không trỏ plan-structure.md');
  for (const f of [['references', 'task-loop.md'], ['references', 'prompts', 'implementer.md']]) {
    ok(read(...PE, ...f).includes('kinds.md'), `AC4.3: ${f.join('/')} trỏ kinds.md cho chuỗi agent theo kind`);
  }

  const PW = ['plugins', 'engineering', 'skills', 'engineering-plan-writing'];
  const between = (text, from, to) => {
    const i = text.indexOf(from);
    if (i < 0) return '';
    const j = text.indexOf(to, i + from.length);
    return text.slice(i, j < 0 ? undefined : j);
  };
  const structure = read(...PW, 'references', 'plan-structure.md');
  ok(!structure.split('\n').some((l) => l.startsWith('| Kind | Chuỗi agent |')),
    'AC4.2: plan-structure.md không còn bảng "| Kind | Chuỗi agent |"');
  const kindSection = between(structure, '## Kind và chuỗi agent', '\n## ');
  ok(kindSection.includes('kinds.md') && kindSection.includes('Task trộn hai phía'),
    'AC4.2: plan-structure.md mục "Kind và chuỗi agent" trỏ kinds.md và giữ câu "Task trộn hai phía"');
  const pwSkill = read(...PW, 'SKILL.md');
  ok(between(pwSkill, '4. **Viết header', '5. **').includes('kinds.md')
    && between(pwSkill, '## Bản đồ tài liệu', '\n## ').includes('kinds.md'),
    'AC4.2: engineering-plan-writing SKILL.md bước 4 và Bản đồ tài liệu nhắc kinds.md');
  ok(between(read(...PW, 'references', 'self-review.md'), '3. **', '4. **').includes('kinds.md'),
    'AC4.2: self-review.md mục 3 nhắc kinds.md');
  const breakdown = read('workflows', 'feature', 'references', 'task-breakdown.md');
  ok(breakdown.includes('kinds.md')
    && !breakdown.replace(/\s+/g, ' ').includes('bảng "Kind và chuỗi agent" của `engineering-plan-writing`'),
    'AC4.4: workflows/feature/references/task-breakdown.md trỏ kinds.md, không trỏ bảng của engineering-plan-writing');

  const redLine = read('core', 'skills', 'using-aip', 'SKILL.md').split('\n').find((l) => l.includes('Test đỏ rõ ràng, sửa luôn')) ?? '';
  const optional = redLine.indexOf('khi đã cài');
  ok(optional >= 0 && optional < redLine.indexOf('engineering-debugging') && optional < redLine.indexOf('workflow-bugfix'),
    'AC4.4: using-aip "Test đỏ rõ ràng, sửa luôn" có "khi đã cài" phủ cả engineering-debugging và workflow-bugfix');
  const adrStep = between(read('core', 'skills', 'branch-finish', 'references', 'finish.md'), '3. **Chạy `check-request.mjs`**', '4. **').replace(/\s+/g, ' ');
  ok(/khi đã cài[^.]*`engineering-adr`|`engineering-adr`[^.]*khi đã cài/.test(adrStep),
    'AC4.4: finish.md bước 3 (W25/W26) nhắc engineering-adr kèm "khi đã cài"');

  const addContent = read('.claude', 'skills', 'aip-add-content', 'SKILL.md');
  ok(addContent.includes('82-engineering-skill-frame') && addContent.includes('## Quan hệ với các skill khác'),
    'AC2.5: aip-add-content nêu khung H2 của engineering kèm contract 82-engineering-skill-frame');
}
