// Pin: docs/requests/2026-12-07-aip-evolution-loop part 01 — tự rà soát cuối workflow: quy trình, schema và hai prompt của plan-execution.
// AC kiểm ở nơi khác: AC1.7 và AC2.x (test/evol.test.mjs), AC3.x (90-hooks.contract, 35-artifact-templates.contract), AC6.1 của request aip-evolution-loop (pack-guard.test).

import { taskLoopText } from '../task-loop-text.mjs';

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

  // AC5.3 (request 2026-12-08-runtime-signal-capture): bảng origin có runtime, runtime không ép loại, validate chặn mẫu bí mật
  const originRow = schema.split('\n').find((l) => l.startsWith('| `origin` |')) ?? '';
  ok(['`grader`', '`sweep`', '`eval`', '`runtime`'].every((v) => originRow.includes(v)), 'AC5.3: hàng origin của evol-schema.md liệt kê grader, sweep, eval, runtime');
  ok(schema.includes('`origin: runtime` không ép loại'), 'AC5.3: evol-schema.md nêu origin runtime không ép loại');
  ok(schema.includes('chứa mẫu bí mật') && schema.includes('secret-scrub.mjs'), 'AC5.3: evol-schema.md nêu ràng buộc mẫu bí mật của validate');

  // AC4.3: task-loop.md và inline.md dặn ghi Sự cố: khi agent tự nhận sai, lệnh ghi và lệnh đọc --incidents
  const taskLoop = taskLoopText();
  const inline = read(...pe, 'references', 'inline.md');
  for (const [name, text] of [['task-loop.md', taskLoop], ['inline.md', inline]]) {
    for (const s of ['tự nhận sai', 'Sự cố: <mô tả ngắn> — <artifact> — <bước>', 'ledger.mjs <plan.md> "Sự cố: …"', '--incidents']) {
      ok(text.includes(s), `AC4.3: ${name} nêu "${s}"`);
    }
  }

  // AC6.1 (runtime-signal-capture): grader nhận hai đầu vào runtime; origin runtime cần cause.id và chỗ trong artifact, không nêu được thì declined_to_judge
  for (const s of ['Tín hiệu runtime', 'Sự cố trong ledger', '`origin: runtime`', '`cause.id`', '`declined_to_judge`', 'Từ chối của người dùng tự nó không phải sự cố', 'ghi `không quét được`']) {
    ok(grader.includes(s), `AC6.1: aip-grader.md nêu "${s}"`);
  }

  // AC6.2 (runtime-signal-capture): bước 5 ghi file tạm ngoài repo, chạy --incidents trước grader, xoá file tạm kể cả khi lỗi, ghi G3 không chặn merge
  for (const s of ['scan <requestDir> --out', 'Xoá file tạm sau khi grader trả kết quả, kể cả khi lỗi', '--incidents', 'không chặn merge', '`skipped` không đổi']) {
    ok(selfReview.includes(s), `AC6.2: self-review.md nêu "${s}"`);
  }

  // Mode confined chặn ghi ngoài gốc project, nên câu lệnh scan không được bảo ghi --out vào thư mục tạm hệ thống
  const scanStep = selfReview.split('\n').find((l) => l.includes('runtime-signals.mjs scan')) ?? '';
  ok(scanStep !== '' && !scanStep.includes('os.tmpdir()'), 'self-review.md: bước scan không bảo ghi --out vào os.tmpdir()');

  // AC6.3 (runtime-signal-capture): 0 phiên ghi không tìm thấy transcript; bugfix ghép theo slug bỏ tiền tố fix-
  for (const s of ['`sessions: 0`', 'ghi `không tìm thấy transcript`', 'slug bỏ tiền tố `fix-`', 'không ghi incident nào từ tín hiệu transcript', 'không quét được transcript']) {
    ok(selfReview.includes(s), `AC6.3: self-review.md nêu "${s}"`);
  }

  // Tham chiếu: SKILL.md nêu trực tiếp hai reference mới
  ok(skill.includes('references/self-review.md'), 'SKILL.md nêu references/self-review.md');
  ok(skill.includes('references/evol-schema.md'), 'SKILL.md nêu references/evol-schema.md');

  // AC1.1 (finish.md): bước 4b tự rà soát đứng giữa bước 4 và 5 của "Thứ tự"; G3 giữ số 5, 6, 7
  const finish = read('core', 'skills', 'branch-finish', 'references', 'finish.md');
  const fl = finish.split('\n');
  const lineNo = (re) => fl.findIndex((l) => re.test(l));
  const f4 = lineNo(/^4\. \*\*Full suite/);
  const f4b = lineNo(/^4b\. \*\*Tự rà soát/);
  const f5 = lineNo(/^5\. \*\*Gom/);
  const f6 = lineNo(/^6\. \*\*Chọn nhánh gốc/);
  const f7 = lineNo(/^7\. \*\*G3\.\*\*/);
  ok(f4 >= 0 && f4b > f4 && f5 > f4b, 'AC1.1: finish.md có bước 4b đứng giữa bước 4 và 5 của "Thứ tự"');
  const block4b = f4b >= 0 ? fl.slice(f4b, f5).join('\n') : '';
  ok(block4b.includes('references/self-review.md') && block4b.includes('chạy lại full suite'), 'AC1.1: bước 4b trỏ self-review.md và nêu chạy lại full suite khi có commit');
  ok(f5 >= 0 && f6 > f5 && f7 > f6, 'AC1.1: finish.md giữ bước 5 (Gom), 6 (Chọn nhánh gốc), 7 (G3) theo thứ tự');

  // AC2.7 (finish.md G3): ba commit khi merge local, docs(evolution) trước merge, merged <hash> sau cùng
  const i3 = finish.indexOf('ba commit');
  const seg3 = i3 >= 0 ? finish.slice(i3, i3 + 600) : '';
  const iDoc = seg3.indexOf('`docs(evolution)`');
  const iMerge = seg3.indexOf('--no-ff');
  const iMerged = seg3.indexOf('merged <hash>');
  ok(i3 >= 0 && iDoc >= 0 && iDoc < iMerge && iMerge < iMerged, 'AC2.7: G3 nêu ba commit theo thứ tự docs(evolution) → merge --no-ff → docs merged <hash>');
  ok(fl.some((l) => l.includes('giữ nguyên') && l.includes('push') && l.includes('hai commit') && l.includes('docs(evolution)') && l.includes('Trạng thái')), 'AC2.7: G3 nêu giữ nguyên/push + PR chỉ có hai commit: docs(evolution) và Trạng thái');
  ok(fl.filter((l) => l.includes('hai commit')).every((l) => /giữ nguyên|push/.test(l)), 'AC2.7: finish.md không còn "hai commit" ở đường merge local');
  ok(fl.some((l) => l.includes('skipped: true') && l.includes('không chặn merge')), 'AC1.6: mục Ghi nhận nêu skipped: true và không chặn merge');
  const fb = read('workflows', 'feature', 'references', 'finish-branch.md');
  ok(fb.includes('gọi skill `branch-finish`') && !fb.includes('hai commit sẽ tạo'), 'AC2.7: finish-branch.md của workflow-feature gọi skill branch-finish cho G3');

  // AC1.1 (bugfix): Bước 9 nhắc tự rà soát; số bước vẫn 9 ở WORKFLOW.md và graph.json
  const wf = read('workflows', 'bugfix', 'WORKFLOW.md');
  const nSteps = (wf.match(/^### Bước \d+/gm) || []).length;
  ok(nSteps === 9, 'AC1.1: workflows/bugfix/WORKFLOW.md có 9 mục "### Bước"');
  const graphSteps = (() => { try { return JSON.parse(read('workflows', 'bugfix', 'graph.json')).steps.length; } catch { return -1; } })();
  ok(graphSteps === 9, 'AC1.1: workflows/bugfix/graph.json có 9 bước');
  const b9 = wf.slice(wf.indexOf('### Bước 9'), wf.indexOf('## Checkpoint'));
  const act9 = b9.split('\n').find((l) => l.startsWith('- **Hành động:**')) || '';
  ok(act9.includes('tự rà soát') && act9.includes('references/commit.md'), 'AC1.1: Bước 9 Hành động nhắc tự rà soát và trỏ references/commit.md');

  // AC2.7 (bugfix commit.md): thư mục request, hai commit, lệnh append --confirmed
  const commitMd = read('workflows', 'bugfix', 'references', 'commit.md');
  for (const s of ['docs/requests/<yyyy-mm-dd>-fix-<slug>/', 'hai commit', 'evol.mjs append', '--confirmed', '`docs(evolution)`', '`measure`', '--base']) {
    ok(commitMd.includes(s), `AC2.7: workflows/bugfix/references/commit.md nêu "${s}"`);
  }
  ok(commitMd.includes('## Tự rà soát'), 'AC2.7: commit.md có mục "## Tự rà soát"');

  // AC1.1 (SKILL.md): bước 4 của Quy trình nêu bước 4b tự rà soát
  const qStart = skill.indexOf('## Quy trình');
  const qEnd = skill.indexOf('## Ai làm gì');
  const quy = qStart >= 0 && qEnd > qStart ? skill.slice(qStart, qEnd) : '';
  const q4 = quy.indexOf('\n4. **Kết thúc nhánh**');
  const q4b = q4 >= 0 ? quy.indexOf('4b', q4) : -1;
  ok(q4b > q4 && quy.slice(q4b, q4b + 250).includes('self-review.md'), 'AC1.1: SKILL.md bước 4 của Quy trình nêu 4b và self-review.md');

  // AC4.7: đề xuất sửa qua brainstorming và npm run overlap; chỉ ghi evolution/clusters.md khi có --yes
  const evolveSkill = read('.claude', 'skills', 'aip-evolve', 'SKILL.md');
  for (const s of ['brainstorming', 'npm run overlap', 'evolution/clusters.md', '--yes']) {
    ok(evolveSkill.includes(s), `AC4.7: aip-evolve SKILL.md nêu "${s}"`);
  }
}
