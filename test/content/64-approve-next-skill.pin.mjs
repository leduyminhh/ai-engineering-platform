// Pin request 2026-12-09-approve-then-next-skill: hàng G1 và G2 của ask-user.md nối skill chạy độc lập sang skill kế bằng đúng 4 lựa chọn.
// Chỉ pin token, số lựa chọn, số ô và id skill có thật để sửa câu văn không làm test đỏ.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8').replace(/\r\n/g, '\n');
  const exists = (...p) => fs.existsSync(path.join(REPO_ROOT, ...p));

  const rows = read('core', 'skills', 'plan-execution', 'references', 'ask-user.md').split('\n').filter((l) => l.startsWith('| '));
  const g1 = rows.find((l) => l.startsWith('| G1 duyệt design')) ?? '';
  const g2 = rows.find((l) => l.startsWith('| G2 duyệt plan')) ?? '';
  const cells = (row) => row.split('|').slice(1, -1).map((c) => c.trim());

  ok(cells(g1).length === 4 && cells(g2).length === 4, 'AC1.1, AC1.2: hàng G1 và G2 vẫn đúng 4 ô');
  const [, , , choiceG1] = cells(g1);
  const [, , , choiceG2] = cells(g2);

  ok(['Duyệt và chạy', 'Duyệt, chưa chạy', 'Sửa design', 'Dừng', 'engineering-plan-writing', 'plan-execution'].every((k) => choiceG1?.includes(k)),
    'AC1.1: hàng G1 nêu 4 lựa chọn chạy độc lập và hai skill kế (cỡ dự án, cỡ thay đổi nhỏ)');
  ok(['Duyệt và chạy `plan-execution` ngay', 'Duyệt, chưa chạy', 'Sửa plan', 'Dừng'].every((k) => choiceG2?.includes(k)),
    'AC1.2: hàng G2 nêu 4 lựa chọn chạy độc lập');
  // AskUserQuestion nhận tối đa 4 lựa chọn (trial 2026-11-02, pin 36): mỗi hàng đúng một chuỗi 4 lựa chọn tách bằng " / ".
  ok(/Duyệt và chạy `[^`]+` ngay(?: \(Recommended\))? \/ Duyệt, chưa chạy \/ Sửa design \/ Dừng/.test(choiceG1 ?? ''), 'AC3.1: hàng G1 có chuỗi đúng 4 lựa chọn');
  ok(/Duyệt và chạy `plan-execution` ngay(?: \(Recommended\))? \/ Duyệt, chưa chạy \/ Sửa plan \/ Dừng/.test(choiceG2 ?? ''), 'AC3.1: hàng G2 có chuỗi đúng 4 lựa chọn');

  // Tham chiếu chết: mọi id skill trong backtick của hai hàng phải là thư mục skill có thật.
  const ids = [...new Set([...`${g1} ${g2}`.matchAll(/`([a-z]+(?:-[a-z]+)+)`/g)].map((m) => m[1]))]
    .filter((id) => !id.startsWith('check-') && !id.includes('.'));
  const skillDirs = fs.readdirSync(path.join(REPO_ROOT, 'plugins'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => path.join('plugins', d.name, 'skills'));
  for (const id of ['engineering-plan-writing', 'plan-execution']) {
    ok(ids.includes(id), `AC3.1: hàng G1 hoặc G2 nêu id skill ${id} trong backtick`);
  }
  for (const id of ids) {
    const found = exists('core', 'skills', id) || skillDirs.some((d) => exists(d, id));
    ok(found, `AC3.1: id \`${id}\` ở hàng G1/G2 là thư mục skill có thật`);
  }
}
