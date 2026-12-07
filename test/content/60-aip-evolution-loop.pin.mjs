// Pin: docs/requests/2026-12-07-aip-evolution-loop part 01 — tự rà soát cuối workflow: quy trình, schema và hai prompt của plan-execution.
// AC kiểm ở nơi khác: AC1.7 và AC2.x (test/evol.test.mjs), AC3.x (90-hooks.contract, 35-artifact-templates.contract), AC6.1 (pack-guard.test).

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  // File chưa có thì trả '' để mỗi khẳng định đỏ riêng, không làm cả module lỗi.
  const read = (...p) => {
    try { return fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8'); } catch { return ''; }
  };
  const pe = ['core', 'skills', 'plan-execution'];
  const selfReview = read(...pe, 'references', 'self-review.md');
  const schema = read(...pe, 'references', 'evol-schema.md');
  const sweep = read(...pe, 'references', 'prompts', 'sweep.md');
  const grader = read(...pe, 'references', 'prompts', 'aip-grader.md');
  const skill = read(...pe, 'SKILL.md');
  const taxonomy = (() => {
    try { return JSON.parse(read(...pe, 'references', 'evol-taxonomy.json')); } catch { return { categories: [] }; }
  })();

  // AC1.1 (một nửa): năm bước đúng thứ tự trong self-review.md
  const steps = ['### 1. Lượt quét độc lập', '### 2. Sửa bug thật', '### 3. Review diff sửa', '### 4. Eval tất định', '### 5. Chấm lỗi của aip'];
  const pos = steps.map((s) => selfReview.indexOf(s));
  ok(pos.every((p, i) => p >= 0 && (i === 0 || p > pos[i - 1])), 'AC1.1: self-review.md có năm bước đúng thứ tự');

  // AC1.2: lượt quét nhận diff cả nhánh, AC, danh sách file; không kết luận review cuối; một lượt; file:line và cách tái hiện
  for (const s of ['diff cả nhánh', 'danh sách file', 'đúng một lượt', 'file:line', 'cách tái hiện', 'kết luận của review cuối']) {
    ok(sweep.includes(s), `AC1.2: sweep.md nêu "${s}"`);
  }
  ok(/\bAC\b/.test(sweep), 'AC1.2: sweep.md nêu AC làm đầu vào');

  // AC1.3: sửa theo kind, test hồi quy, chỉ bug tái hiện được, một vòng review, không quay lại
  for (const s of ['backend-fixer', 'frontend-fixer', 'test hồi quy', 'nghi ngờ', 'tối đa một vòng', 'không quay lại']) {
    ok(selfReview.includes(s), `AC1.3: self-review.md nêu "${s}"`);
  }

  // AC1.4: eval tất định không gọi model; eval model chỉ khi chọn kèm --max-cost-usd
  for (const s of ['không gọi model', '`eval-baseline compare`', '`evals/`', '--max-cost-usd']) {
    ok(selfReview.includes(s), `AC1.4: self-review.md nêu "${s}"`);
  }

  // AC1.5: subagent chấm chỉ lỗi của aip, đọc bảng phân loại, trả theo schema
  for (const s of ['chỉ chấm lỗi của aip', 'evol-taxonomy.json', 'evol-schema.md', 'lỗi nghiệp vụ', 'check-request']) {
    ok(grader.includes(s), `AC1.5: aip-grader.md nêu "${s}"`);
  }

  // AC1.6: thẻ G3 hai câu hỏi, mặc định đồng ý, bỏ qua thì skipped và không chặn merge
  for (const s of ['hai câu hỏi', 'đồng ý', 'bỏ qua', '`skipped: true`', 'không chặn merge']) {
    ok(selfReview.includes(s), `AC1.6: self-review.md nêu "${s}"`);
  }

  // Schema: dòng measure trước incident, hai khoá của bugfix, ba lệnh, không chép danh sách 13 loại
  for (const s of ['`measure`', '`incident`', 'filesChanged', 'linesChanged', '`skipped`', '--confirmed', 'docs/requests/', 'evol-taxonomy.json']) {
    ok(schema.includes(s), `schema: evol-schema.md nêu "${s}"`);
  }
  const ids = (taxonomy.categories || []).map((c) => c.id);
  // Hai loại của cặp bắt buộc (AC1.7) được nêu; mọi loại khác không được chép.
  const pairIds = ['review-bo-sot', 'eval-tut'];
  ok(ids.length === 13 && ids.every((id) => pairIds.includes(id) || !schema.includes(id)), 'schema: evol-schema.md chỉ nêu hai loại của cặp bắt buộc, không chép danh sách 13 loại');

  // Tham chiếu: SKILL.md nêu trực tiếp hai reference mới
  ok(skill.includes('references/self-review.md'), 'SKILL.md nêu references/self-review.md');
  ok(skill.includes('references/evol-schema.md'), 'SKILL.md nêu references/evol-schema.md');
}
