// Pin request 2026-12-09-next-step-every-turn: token đầu ra `Tiếp theo:` và hàng bảng "bị chặn" ở ask-user.md.
// Chỉ pin token và tên hàng để sửa câu văn không làm test đỏ; trần baseline kiểm ở contract 30-templates.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');

  const askUser = read('core', 'skills', 'plan-execution', 'references', 'ask-user.md');
  const blockedRow = askUser.split('\n').find((l) => l.startsWith('| Việc bị chặn bởi điều kiện ngoài')) ?? '';
  const g1Row = askUser.split('\n').find((l) => l.startsWith('| G1 duyệt design')) ?? '';

  ok(askUser.includes('Tiếp theo:'), 'AC2.1: ask-user.md nêu token đầu ra `Tiếp theo:`');
  ok(['Chờ', 'Làm tiếp phần không phụ thuộc', 'Dừng'].every((k) => blockedRow.includes(k)),
    'AC2.2: ask-user.md có hàng "Việc bị chặn bởi điều kiện ngoài" với ba lựa chọn Chờ, Làm tiếp phần không phụ thuộc, Dừng');
  ok(g1Row.includes('Tiếp theo:'), 'AC2.2: hàng G1 nhắc tin nhắn sau "Duyệt" mang dòng `Tiếp theo:`');

  const sectionOf = (text, heading) => {
    const at = text.indexOf(`\n${heading}\n`);
    if (at < 0) return '';
    const rest = text.slice(at + 1);
    const next = rest.indexOf('\n## ', heading.length);
    return next < 0 ? rest : rest.slice(0, next);
  };
  const contract = sectionOf(read('core', 'skills', 'plan-execution', 'references', 'output-contract.md'), '## Result contract');
  ok(contract.includes('Tiếp theo:') && contract.includes('next_actions'),
    'AC3.1: contract mục "Result contract" nêu next_actions được chép thành dòng `Tiếp theo:`');
  const recordSection = sectionOf(read('core', 'skills', 'branch-finish', 'references', 'finish.md'), '## Ghi nhận');
  ok(recordSection.includes('Tiếp theo:'), 'AC3.2: finish.md mục "Ghi nhận" nêu dòng `Tiếp theo:` ở tin nhắn cuối');
}
