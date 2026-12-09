// Pin: docs/requests/2026-12-07-llm-app-guidance — hướng dẫn làm app gọi LLM (backend-llm-integration, code review, quality gate, spec, debugging).
// AC kiểm ở nơi khác: AC3.3 phần tỉ lệ so với khoá (56-routing-score.contract), AC4.1 (lệnh grep một lần trên design.md), AC5.1 (81-references.contract),
// AC5.2, AC5.3 (60-versions.contract), AC5.4 (npm test), AC5.5 (50-enrich-backend.pin), AC6.1, AC6.2 (git diff master, chạy một lần).

export default async function run({ ok, ctx }) {
  const { fs, path, pathToFileURL, REPO_ROOT } = ctx;
  const read = (...p) => fs.readFileSync(path.join(REPO_ROOT, ...p), 'utf8');
  const h2 = (t) => [...t.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  const section = (t, start, end) => {
    const i = t.indexOf(start);
    if (i < 0) return '';
    const j = t.indexOf(end, i + start.length);
    return t.slice(i, j < 0 ? undefined : j);
  };

  const llmDir = ['plugins', 'backend', 'skills', 'backend-llm-integration'];
  const skill = read(...llmDir, 'SKILL.md');
  const ref = (f) => read(...llmDir, 'references', f);
  const checklist = ref('llm-call-checklist.md');
  const agentPatterns = ref('agent-patterns.md');
  const toolDesign = ref('tool-design.md');
  const llmEvals = ref('llm-evals.md');

  // AC1.1: mục 2 dựa retry SDK, mục 4 có nhãn feature, bốn tiêu đề H3 mới theo thứ tự
  const h3 = ['### 8. Output có cấu trúc và tool_use', '### 9. Ranh giới input và guardrail', '### 10. Prompt, model và thay đổi', '### 11. Verify'];
  const pos = h3.map((h) => skill.split('\n').indexOf(h));
  ok(pos.every((p) => p >= 0) && pos.every((p, i) => i === 0 || p > pos[i - 1]), 'AC1.1: SKILL.md có ### 8–11 đúng tên, đúng thứ tự');
  const sec2 = section(skill, '\n### 2.', '\n### 3.');
  ok(sec2.includes('hai tầng') && sec2.includes('SDK') && sec2.includes('trần chi tiêu') && /stream/.test(sec2), 'AC1.1: mục 2 nêu retry SDK, cấm hai tầng, trần chi tiêu, lỗi giữa stream');
  ok(section(skill, '\n### 4.', '\n### 5.').includes('feature'), 'AC1.1: mục 4 có nhãn feature');

  // AC1.2: trỏ ba reference mới, "mười mục" thay "bảy mục"
  for (const f of ['agent-patterns.md', 'tool-design.md', 'llm-evals.md']) {
    ok(skill.includes(`references/${f}`), `AC1.2: SKILL.md trỏ references/${f}`);
  }
  ok(skill.includes('mười mục') && !skill.includes('bảy mục'), 'AC1.2: đoạn mở đầu nói "mười mục", không còn "bảy mục"');

  // AC1.3: checklist có ## 8–10, mọi dòng - [ ] có Cách kiểm:
  const h2c = h2(checklist);
  for (const t of ['8. Output có cấu trúc và tool_use', '9. Ranh giới input và guardrail', '10. Prompt, model và thay đổi']) {
    ok(h2c.includes(t), `AC1.3: checklist có ## ${t}`);
  }
  ok(section(checklist, '\n## 2.', '\n## 3.').includes('hai tầng'), 'AC1.3: checklist mục 2 có "hai tầng"');
  ok(section(checklist, '\n## 4.', '\n## 5.').includes('feature'), 'AC1.3: checklist mục 4 có "feature"');
  const boxes = checklist.split('\n').filter((l) => l.startsWith('- [ ]'));
  ok(boxes.length > 0 && boxes.every((l) => l.includes('Cách kiểm:')), 'AC1.3: mọi dòng - [ ] của checklist có "Cách kiểm:"');

  // AC1.4: số H2 của ba reference mới (kể cả ## Mục lục) và mcp-llm trỏ tool-design
  ok(h2(agentPatterns).length >= 9, 'AC1.4: agent-patterns.md có ≥ 9 H2');
  ok(h2(toolDesign).length >= 7, 'AC1.4: tool-design.md có ≥ 7 H2');
  ok(h2(llmEvals).length >= 7, 'AC1.4: llm-evals.md có ≥ 7 H2');
  // Contract 81 chỉ soát Mục lục của file > 100 dòng; hai file này ngắn hơn nên kiểm thứ tự ở đây.
  for (const [name, t] of [['tool-design.md', toolDesign], ['llm-evals.md', llmEvals]]) {
    const [first, ...rest] = h2(t);
    const toc = [...section(t, '## Mục lục', '\n## ').matchAll(/^- (.+)$/gm)].map((m) => m[1]);
    ok(first === 'Mục lục' && JSON.stringify(toc) === JSON.stringify(rest), `AC1.4: ${name} Mục lục đứng đầu và liệt kê đúng thứ tự H2`);
  }
  ok(ref('mcp-llm.md').includes('tool-design.md'), 'AC1.4: mcp-llm.md trỏ tool-design.md');

  // AC1.5: Trục 7 có 8 dấu hiệu, Mục lục có dòng Trục 7
  const dims = read('plugins', 'backend', 'skills', 'backend-code-review', 'references', 'review-dimensions.md');
  ok(dims.split('\n').includes('- Trục 7 — Lời gọi LLM'), 'AC1.5: Mục lục có dòng Trục 7');
  const axis7 = section(dims, '\n## Trục 7 — Lời gọi LLM', '\n## Cỡ thay đổi');
  ok(axis7.split('\n').filter((l) => l.startsWith('- **')).length === 8, 'AC1.5: Trục 7 có đúng 8 dấu hiệu');
  ok(axis7.includes('backend-llm-integration'), 'AC1.5: Trục 7 trỏ checklist của backend-llm-integration');

  // AC1.6, AC2.3: vùng 6 đủ 10 tên rủi ro OWASP 2025, ghi chú bản 2026, không mã LLMnn
  const qgDir = ['plugins', 'engineering', 'skills', 'engineering-quality-gate'];
  const areas = read(...qgDir, 'references', 'security-review-areas.md');
  ok(h2(areas).includes('6. Ứng dụng gọi LLM'), 'AC1.6: có ## 6. Ứng dụng gọi LLM');
  const risks = ['Prompt Injection', 'Sensitive Information Disclosure', 'Supply Chain', 'Data and Model Poisoning', 'Improper Output Handling',
    'Excessive Agency', 'System Prompt Leakage', 'Vector and Embedding Weaknesses', 'Misinformation', 'Unbounded Consumption'];
  const area6 = section(areas, '\n## 6. Ứng dụng gọi LLM', '\n## 7.');
  for (const r of risks) ok(area6.includes(r), `AC1.6: vùng 6 có rủi ro ${r}`);
  ok(area6.includes('Hidden Context Exposure'), 'AC1.6: vùng 6 ghi chú bản 2026 (Hidden Context Exposure)');
  for (const f of [['SKILL.md'], ['references', 'security-review-areas.md'], ['references', 'security-rule-engine.md']]) {
    ok(!read(...qgDir, ...f).includes('5 vùng'), `AC1.6: ${f.at(-1)} không còn "5 vùng"`);
  }
  ok(!/LLM[0-9]{2}/.test(areas), 'AC2.3: security-review-areas.md không có mã LLM kèm số');

  // AC1.7: khối LLM nằm giữa Nhóm 8 và Sau khi làm rõ, ≥ 6 gạch, vẫn 8 nhóm
  const elic = read('plugins', 'engineering', 'skills', 'engineering-spec-writing', 'references', 'elicitation.md');
  const eh = h2(elic);
  const iLlm = eh.indexOf('Khi tính năng gọi LLM');
  ok(iLlm > 0 && eh[iLlm - 1].startsWith('Nhóm 8') && eh[iLlm + 1] === 'Sau khi làm rõ', 'AC1.7: khối LLM nằm sau Nhóm 8, trước Sau khi làm rõ');
  ok(section(elic, '\n## Khi tính năng gọi LLM', '\n## Sau khi làm rõ').split('\n').filter((l) => l.startsWith('- ')).length >= 6, 'AC1.7: khối LLM có ≥ 6 gạch');
  ok(eh.filter((t) => t.startsWith('Nhóm ')).length === 8, 'AC1.7: vẫn đúng 8 nhóm');

  // AC1.8: llm-failures có 6 loại lỗi, trace redact, output khác giữa các lần, cấm sửa khi chưa phân loại; SKILL trỏ một lần
  const dbgDir = ['plugins', 'engineering', 'skills', 'engineering-debugging'];
  const fail = read(...dbgDir, 'references', 'llm-failures.md');
  for (const k of ['Bịa thông tin', 'Mất context', 'Injection', 'Lệch định dạng', 'Từ chối', 'Cắt do giới hạn token']) {
    ok(fail.includes(`**${k}:**`), `AC1.8: llm-failures.md có loại lỗi ${k}`);
  }
  ok(/redact/i.test(fail) && fail.includes('tính chất của việc sinh'), 'AC1.8: nêu trace đã redact và output khác giữa các lần là tính chất sinh');
  ok(/Không đổi model và không thêm câu vào prompt khi chưa biết lỗi thuộc loại nào/.test(fail), 'AC1.8: cấm đổi model/thêm prompt khi chưa phân loại');
  // Bản đồ tài liệu liệt kê lại mọi reference (khung H2 engineering), nên chỉ đếm phần thân trước mục đó.
  const dbgBody = read(...dbgDir, 'SKILL.md').split('## Bản đồ tài liệu')[0];
  ok(dbgBody.split('\n').filter((l) => l.includes('references/llm-failures.md')).length === 1, 'AC1.8: thân SKILL.md (trước Bản đồ tài liệu) trỏ references/llm-failures.md trên đúng một dòng');

  // AC2.1: file đích không có model id hay tên tham số API cụ thể
  const targets = { 'SKILL.md': skill, 'llm-call-checklist.md': checklist, 'agent-patterns.md': agentPatterns, 'tool-design.md': toolDesign,
    'llm-evals.md': llmEvals, 'review-dimensions.md': dims, 'security-review-areas.md': areas, 'elicitation.md': elic, 'llm-failures.md': fail };
  const bk = (...p) => read('plugins', ...p);
  Object.assign(targets, {
    'mcp-llm.md': ref('mcp-llm.md'),
    'backend-code-review/SKILL.md': bk('backend', 'skills', 'backend-code-review', 'SKILL.md'),
    'engineering-quality-gate/SKILL.md': read(...qgDir, 'SKILL.md'),
    'security-rule-engine.md': read(...qgDir, 'references', 'security-rule-engine.md'),
    'engineering-debugging/SKILL.md': read(...dbgDir, 'SKILL.md'),
  });
  for (const [name, t] of Object.entries(targets)) {
    ok(!/claude-(opus|sonnet|haiku|fable|mythos)-[0-9]/.test(t), `AC2.1: ${name} không có model id`);
    ok(!/output_config|cache_control|max_retries|anthropic-beta|disable_parallel_tool_use/.test(t), `AC2.1: ${name} không có tên tham số API`);
  }

  // AC2.2: mọi đoạn nhắc claude-api có "nếu có"/"không có"; không đường dẫn sâu vào docs
  const blocks = (t) => t.split(/\n(?=\s*\n|#|- |\|)/);
  for (const [name, t] of Object.entries({ 'SKILL.md': skill, 'agent-patterns.md': agentPatterns, 'tool-design.md': toolDesign, 'llm-evals.md': llmEvals })) {
    const bad = blocks(t).filter((b) => (b.includes('claude-api') && !/nếu có|không có/i.test(b)) || (b.includes('platform.claude.com') && !b.includes('claude-api')));
    ok(bad.length === 0, `AC2.2: ${name} mọi đoạn trỏ docs có claude-api kèm "nếu có" hoặc "không có"`);
    ok(!/docs\.claude\.com|platform\.claude\.com\/docs\//.test(t), `AC2.2: ${name} không có đường dẫn sâu vào docs`);
  }

  // AC3.1, AC3.2: description ≤ 500 ký tự; routing 6 positive, 3 negative
  const desc = JSON.parse(skill.match(/^description: (".*")$/m)[1]);
  ok(desc.length <= 500, `AC3.1: description ≤ 500 ký tự (${desc.length})`);
  ok(desc.includes('Không dùng khi code slice không gọi LLM → backend-implement; review diff chung → backend-code-review.'), 'AC3.1: description giữ đoạn "Không dùng khi" trỏ backend-implement và backend-code-review');
  const useWhen = section(desc, 'Dùng khi', 'Không dùng khi');
  ok(useWhen.includes('tool_use') && useWhen.includes('prompt injection') && /agent|context/.test(useWhen), 'AC3.1: phần "Dùng khi" có tín hiệu tool_use, prompt injection, agent hoặc context');
  const routing = JSON.parse(read('test', 'routing', 'backend-llm-integration.json'));
  ok(routing.positive.length === 6 && routing.negative.length === 3, 'AC3.2: routing có 6 positive, 3 negative');

  // AC3.3: ít nhất một trong hai prompt mới (hai prompt cuối) xếp hạng 1 cho skill
  const S = await import(pathToFileURL(path.join(REPO_ROOT, 'scripts', 'routing-score.mjs')).href);
  const index = S.buildIndex(S.loadRoutingDocs());
  const top1 = routing.positive.slice(4).filter((p) => S.rank(index, p)[0].id === 'backend-llm-integration').length;
  ok(top1 >= 1, `AC3.3: ít nhất một prompt mới xếp hạng 1 (${top1}/2)`);

  // Request 2026-12-07-security-review-llm-area: workflow chọn được vùng LLM ở Bước 2 và bảng ánh xạ nối tới mục 6.
  const secStep2 = section(read('workflows', 'security-review', 'WORKFLOW.md'), '### Bước 2', '### Bước 3');
  ok(secStep2.includes('security misconfiguration, logging, LLM}'), 'security-review-llm-area AC1.1: Bước 2 có vùng LLM');
  ok(areas.includes('Workflow chia 9 vùng') && areas.includes('| LLM | 6. Ứng dụng gọi LLM (nạp khi code gọi model) |')
    && !areas.includes('không có vùng tương ứng ở workflow'), 'security-review-llm-area AC1.2: bảng ánh xạ nối vùng LLM với mục 6');
}
