// Pin AC2.8: skill data chưa xuất bản có fixture routing chờ sẵn ở test/routing/draft/ và có mục Verification.
export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const DRAFTS = ['data-init', 'data-oltp-implement', 'data-olap-implement', 'data-olap-ingest'];
  const routing = path.join(REPO_ROOT, 'test', 'routing');
  const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : '');
  const texts = (list, min) => Array.isArray(list) && list.length >= min && list.every((s) => typeof s === 'string' && s.trim() !== '');

  for (const id of DRAFTS) {
    const raw = read(path.join(routing, 'draft', `${id}.json`));
    let data = {};
    try { data = JSON.parse(raw); } catch { /* thiếu file hoặc JSON hỏng: hai assert dưới báo đỏ */ }
    ok(Object.keys(data).sort().join() === 'negative,positive', `AC2.8: test/routing/draft/${id}.json đúng hai khoá positive, negative`);
    ok(texts(data.positive, 3) && texts(data.negative, 2), `AC2.8: ${id} có ≥ 3 positive và ≥ 2 negative không rỗng`);
    // Scorer đọc mọi file ở test/routing/: để lọt id draft vào đó là kéo skill chưa xuất bản vào mẫu số AC2.2.
    ok(!fs.existsSync(path.join(routing, `${id}.json`)), `AC2.8: ${id} không có fixture ở test/routing/`);
    const skill = read(path.join(REPO_ROOT, 'plugins', 'data', 'skills', id, 'SKILL.md'));
    ok(/^## Verification/m.test(skill), `AC2.8: ${id}/SKILL.md có mục "## Verification"`);
  }
}
