// Pin request 2026-12-09-backend-template-standardization: tài liệu chéo và research của template backend.
// Khối mã/bảng được pin đặt ngay sau một dòng `<!-- block:<ID> -->`; mỗi task thêm assertion của AC mình ở cuối hàm.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const exists = (...p) => fs.existsSync(path.join(REPO_ROOT, ...p));

  // Trả phần văn bản từ dòng sau marker tới dòng trống đầu tiên sau khối mã/bảng; '' khi thiếu marker.
  const block = (text, id) => {
    const at = text.indexOf(`<!-- block:${id} -->`);
    if (at < 0) return '';
    const rest = text.slice(text.indexOf('\n', at) + 1);
    const fence = rest.startsWith('```') ? rest.indexOf('\n```', 3) : -1;
    if (fence >= 0) return rest.slice(0, fence + 4);
    const blank = rest.search(/\n\s*\n/);
    return blank < 0 ? rest : rest.slice(0, blank);
  };
  void block;

  const researchPath = ['docs', 'requests', '2026-12-09-backend-template-standardization', 'research', 'clean-architecture.md'];
  ok(exists(...researchPath), 'AC9.4: research/clean-architecture.md tồn tại');
  if (exists(...researchPath)) {
    const research = read(...researchPath);
    const sourceRows = research.split('\n').filter((l) => /^\| S\d+ \|/.test(l) && /https?:\/\/|sách/.test(l));
    ok(sourceRows.length >= 3, `AC9.4: research nêu ≥ 3 nguồn (đếm được ${sourceRows.length})`);
    ok(research.trimEnd().split('\n').length <= 120, 'AC9.4: research không quá 120 dòng');
  }
}
