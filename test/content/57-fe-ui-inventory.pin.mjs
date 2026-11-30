// Pin: docs/requests/2026-11-30-fe-ui-inventory — skill frontend-ui-inventory, template của project-knowledge/ui-inventory.md và đăng ký publish.

export default async function run({ ok, ctx }) {
  const { fs, path, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const skillDir = ['plugins', 'frontend', 'skills', 'frontend-ui-inventory'];
  const skill = read(...skillDir, 'SKILL.md');
  const fm = (skill.match(/^---\n([\s\S]*?)\n---/) || [, ''])[1];

  // AC1.1: frontmatter cho skill model gọi được, không tắt model invocation
  ok(/^name: frontend-ui-inventory$/m.test(fm), 'AC1.1: frontmatter name là frontend-ui-inventory');
  ok(/^invoke: per-request$/m.test(fm), 'AC1.1: frontmatter invoke là per-request');
  ok(!/^disable-model-invocation:/m.test(fm), 'AC1.1: frontmatter không có disable-model-invocation');

  // AC1.7: skill chạy ở giai đoạn execute, không có thư mục scripts/
  ok(/^runsIn: execute$/m.test(fm), 'AC1.7: frontmatter runsIn là execute');
  ok(!fs.existsSync(path.join(REPO_ROOT, ...skillDir, 'scripts')), 'AC1.7: skill không có thư mục scripts/');

  // AC3.1 (no-shared-dir): bước 2 cho lựa chọn "không có thư mục UI dùng chung" và ca này đi qua cổng ⏸
  const step2 = (skill.match(/### 2\.[\s\S]*?(?=\n### 3\.)/) || [''])[0];
  ok(step2.includes('không có thư mục UI dùng chung'), 'AC3.1: bước 2 có lựa chọn "không có thư mục UI dùng chung"');
  ok(/Chọn "không có"[^\n]*chưa có[^\n]*cổng ⏸/.test(step2), 'AC3.1: ca "không có" ghi khung rỗng qua cổng ⏸');

  // AC1.2: template có đủ 6 heading theo đúng thứ tự, bảng Component có đúng cột
  const tpl = read(...skillDir, 'references', 'ui-inventory.template.md');
  const headings = [...tpl.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  const want = ['Component dùng chung', 'Token', 'Pattern trạng thái', 'Cấm', 'Rule lint đề xuất', 'Ghi chú của team'];
  ok(JSON.stringify(headings) === JSON.stringify(want), 'AC1.2: template có đúng 6 heading theo thứ tự quy định');
  const cols = '| Component | Import | Dùng khi | Variant/props chính | Thay cho | Số chỗ dùng |';
  ok(tpl.includes(cols), 'AC1.2: bảng Component dùng chung có đúng 6 cột');

  // AC1.3: dòng header
  for (const key of ['Import gốc', 'Lib nền', 'Ngày quét', 'Commit quét']) {
    ok(tpl.includes(`**${key}:**`), `AC1.3: template có dòng header ${key}`);
  }

  // AC1.4: template không nằm trong thư mục artifact-templates mà aip init --full chép vào mọi project
  const initDir = path.join(REPO_ROOT, 'core', 'skills', 'artifact-templates', 'references', 'project-knowledge');
  const leaked = fs.existsSync(initDir) ? fs.readdirSync(initDir).filter((f) => f.startsWith('ui-inventory')) : [];
  ok(leaked.length === 0, `AC1.4: không có ui-inventory* trong artifact-templates/project-knowledge (thấy: ${leaked.join(', ') || 'không'})`);

  // AC2.1, AC2.2: 4 skill FE đọc inventory và nêu tên skill tạo ra nó
  for (const id of ['frontend-implement', 'frontend-refactor', 'frontend-data-integration', 'frontend-fix']) {
    const body = read('plugins', 'frontend', 'skills', id, 'SKILL.md');
    ok(body.includes('project-knowledge/ui-inventory.md'), `AC2.1: ${id} nhắc project-knowledge/ui-inventory.md`);
    ok(body.includes('frontend-ui-inventory'), `AC2.2: ${id} nhắc skill frontend-ui-inventory`);
  }

  // AC2.3: bước 1 của Quy trình trong 4 agent FE nạp ui-inventory.md (đoạn Quy trình, không dò câu chữ khác)
  for (const id of ['frontend-implementer', 'frontend-fixer', 'frontend-reviewer', 'frontend-data-integrator']) {
    const body = read('plugins', 'frontend', 'agents', `${id}.md`);
    const quy = body.indexOf('\n## Quy trình\n');
    const afterQuy = quy === -1 ? '' : body.slice(quy + '\n## Quy trình\n'.length);
    const nextH2 = afterQuy.search(/^## /m);
    const section = nextH2 === -1 ? afterQuy : afterQuy.slice(0, nextH2);
    const step1End = section.indexOf('\n2. ');
    const step1 = step1End === -1 ? section : section.slice(0, step1End);
    ok(step1.includes('ui-inventory.md'), `AC2.3: ${id} bước 1 của Quy trình nhắc ui-inventory.md`);
  }

  // AC2.4: mục 1 của "Thứ tự ưu tiên" nêu inventory trước component library
  const mapping = read('plugins', 'frontend', 'skills', 'frontend-implement', 'references', 'component-mapping.md');
  const order = (mapping.match(/## Thứ tự ưu tiên\n\n([\s\S]*?)\n\n## /) || [, ''])[1];
  const first = (order.match(/^1\. (.*)$/m) || [, ''])[1];
  ok(first.includes('ui-inventory.md'), 'AC2.4: mục 1 của Thứ tự ưu tiên nhắc ui-inventory.md');

  // AC4.1, AC4.2: review nêu tiêu chí Tái dùng UI và nạp ui-inventory.md
  const reviewDims = read('plugins', 'frontend', 'skills', 'frontend-code-review', 'references', 'review-dimensions.md');
  ok(reviewDims.includes('Tái dùng UI') && reviewDims.includes('ui-inventory.md'), 'AC4.1: review-dimensions.md có tiêu chí Tái dùng UI và ui-inventory.md');
  const reviewSkill = read('plugins', 'frontend', 'skills', 'frontend-code-review', 'SKILL.md');
  ok(reviewSkill.includes('project-knowledge/ui-inventory.md'), 'AC4.2: frontend-code-review SKILL.md nhắc project-knowledge/ui-inventory.md');

  // AC3.3: plan-structure nêu trường UI dùng, mã W24 và inventory; self-review nêu trường và giữ đúng 6 mục
  const planStructure = read('plugins', 'engineering', 'skills', 'engineering-plan-writing', 'references', 'plan-structure.md');
  ok(planStructure.includes('**UI dùng:**'), 'AC3.3: plan-structure.md nhắc **UI dùng:**');
  ok(planStructure.includes('W24'), 'AC3.3: plan-structure.md nhắc W24');
  ok(planStructure.includes('project-knowledge/ui-inventory.md'), 'AC3.3: plan-structure.md nhắc project-knowledge/ui-inventory.md');
  const selfReview = read('plugins', 'engineering', 'skills', 'engineering-plan-writing', 'references', 'self-review.md');
  ok(selfReview.includes('**UI dùng:**'), 'AC3.3: self-review.md nhắc **UI dùng:**');
  const items = [...selfReview.matchAll(/^(\d+)\. /gm)].map((m) => Number(m[1]));
  ok(JSON.stringify(items) === JSON.stringify([1, 2, 3, 4, 5, 6]), `AC3.3: self-review.md có đúng 6 mục đánh số 1.–6. (thấy: ${items.join(',') || 'không'})`);

  // AC7.1: skill nằm trong danh sách published
  const pub = JSON.parse(read('plugins', '_published.json')).published;
  ok(pub.includes('frontend/frontend-ui-inventory'), 'AC7.1: _published.json có frontend/frontend-ui-inventory');

  // Gói Cowork có skill mới, như các skill FE còn lại
  const cowork = JSON.parse(read('plugins', '_cowork.json')).skills;
  ok(cowork.includes('frontend:frontend-ui-inventory'), '_cowork.json: có frontend:frontend-ui-inventory');

  // AC5.1, AC5.2: workflow feature đề nghị quét, workflow bugfix cảnh báo khi thiếu inventory
  const feature = read('workflows', 'feature', 'WORKFLOW.md');
  ok(feature.includes('frontend-ui-inventory'), 'AC5.1: workflows/feature/WORKFLOW.md nhắc frontend-ui-inventory');
  const bugfix = read('workflows', 'bugfix', 'WORKFLOW.md');
  ok(bugfix.includes('ui-inventory.md'), 'AC5.2: workflows/bugfix/WORKFLOW.md nhắc ui-inventory.md');

  // AC6.1: frontend-init tạo inventory qua skill và giữ invoke: once, disable-model-invocation: true
  const init = read('plugins', 'frontend', 'skills', 'frontend-init', 'SKILL.md');
  const initFm = (init.match(/^---\n([\s\S]*?)\n---/) || [, ''])[1];
  ok(init.includes('frontend-ui-inventory'), 'AC6.1: frontend-init SKILL.md nhắc frontend-ui-inventory');
  ok(/^invoke: once$/m.test(initFm), 'AC6.1: frontend-init giữ invoke: once');
  ok(/^disable-model-invocation: true$/m.test(initFm), 'AC6.1: frontend-init giữ disable-model-invocation: true');
}
