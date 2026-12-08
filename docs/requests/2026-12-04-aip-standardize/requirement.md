# Requirement: Chuẩn hóa lại project aip (prompt-audit và một nguồn dữ kiện model)

## Yêu cầu gốc
Hệ thống aip PHẢI được chuẩn hóa lại theo hai trục:
1. Chạy `/claude-api prompt-audit` trên nội dung projected để tìm chỉ dẫn viết cho model cũ, chỉ dẫn mâu thuẫn và chỉ dẫn trùng lặp; áp các finding mà người dùng đã duyệt theo nhóm.
2. Dữ kiện model (bảng alias, tầng model, effort) có một nguồn rõ ràng; các nơi còn lại được contract kiểm khớp.
3. (Bổ sung, đã duyệt ở G1) Có hướng dẫn giảm context do MCP server và plugin không liên quan: một reference ở skill `using-aip`.

[Unverified] Câu gốc đầy đủ của người dùng không có trong repo. Nguồn của mục này là `brief.md` (trạng thái approved) và dòng "chuẩn hóa lại project" mà brief ghi lại.

## Bối cảnh
- Dữ kiện model nằm ở ba nơi, chưa có gì kiểm khớp giữa chúng:
  - bảng tầng 5 hàng ở `core/agents/AGENTS.template.md:171-178` (bản sao byte-identical là `AGENTS.md:171-178`, đã có drift guard ở contract `30-templates`);
  - bảng tầng trùng nội dung ở `core/skills/plan-execution/references/model-routing.md:13-19`, kèm luật effort ở dòng 26-28 (văn xuôi);
  - `cli/lib/conventions.mjs:218-240`: hằng `MODEL_ALIASES` và `checkAgentModel` (sonnet bắt buộc effort `high`; opus nhận `medium` hoặc `high`).
- Đo ngày 2026-12-04 bằng `git ls-files`: 54 `SKILL.md`, 16 agent (`plugins/*/agents/*.md`), 5 `workflows/*/WORKFLOW.md`, 223 file `references/*.md` (183 trong skill, 40 trong `workflows/` và `plugins/frontend/templates/`). Brief ghi 17 agent; số đo là 16 (lệch một, đã sửa ở đây).
- Người bị ảnh hưởng: maintainer aip (người duyệt nhóm finding), và mọi agent/skill của aip khi chạy trong project đích, vì nội dung này được chiếu sang provider.
- Request `2026-12-04-claude-api-integration` (request 1, nhánh `feature/llm-claude-api-pointer`) CHƯA merge và đang chạm 7 file. Request này không được sửa 7 file đó trước khi request 1 merge.

## Mục tiêu và success criteria
- Mục tiêu: nội dung projected không còn chỉ dẫn cũ, mâu thuẫn, trùng lặp đã được người dùng duyệt; dữ kiện model có một nguồn có kiểm khớp.
- Success criteria đo được: xem R1–R4 bên dưới (báo cáo đủ trường, nhóm duyệt đủ hunk, contract đỏ khi lệch, `npm test` exit 0, routing không tụt dưới ngưỡng).

## Phạm vi
- Trong phạm vi:
  - audit theo tầng: 54 SKILL.md, 16 agent, 5 WORKFLOW.md, `AGENTS.template.md`, `AGENTS.md`; reference chỉ được đọc khi finding trỏ tới nó hoặc nó chứa dữ kiện model;
  - báo cáo có nhóm duyệt; áp chỉ các nhóm đã duyệt;
  - một contract mới kiểm khớp bảng tầng và alias model;
  - một reference mới `core/skills/using-aip/references/mcp-context.md`, một dòng trỏ tới nó trong `using-aip/SKILL.md`, bump `core/.manifest.json` và khoá versions (R5).
- Ngoài phạm vi:
  - cảnh báo MCP trong `aip check` (mặc định hoãn, xem câu hỏi mở 7 ở design.md);
  - aip tự sửa `.claude/settings*.json` hoặc `~/.claude.json`; đặt `ENABLE_TOOL_SEARCH` thay người dùng;
  - đo lượng token tiết kiệm được;
  - audit toàn bộ 223 reference;
  - mở rộng validator cho cấu trúc reference, agent, WORKFLOW.md;
  - kiểm docs song ngữ README/README_VI;
  - refactor chia lại reference (trục dedupe cấu trúc riêng);
  - chạy eval hoặc hillclimb bằng model thật;
  - phần việc của request 1.

## Actors
- Maintainer aip: duyệt báo cáo theo nhóm và duyệt design/plan.
- Session chính: chạy audit (part 01), phân nhóm, gọi subagent ghi tài liệu hoặc áp thay đổi theo part.
- Agent `engineering-spec-analyst`: chỉ ghi tài liệu từ đầu vào đã chốt; không hỏi người dùng.

## Functional requirements (mức feature)
- **R1** — Báo cáo audit theo tầng: `audit-report.md` mô tả finding, diff đề xuất và đối tượng đã đọc, chỉ ghi file đó.
- **R2** — Duyệt theo nhóm trước khi áp: finding và hunk được gom thành nhóm; chỉ nhóm đã duyệt được áp.
- **R3** — Một nguồn dữ kiện model: bảng tầng ở `AGENTS.template.md` là nguồn; `model-routing.md` và alias trong `MODEL_ALIASES` phải khớp, được contract kiểm.
- **R4** — Kiểm chứng không làm tụt chất lượng: `npm test` xanh, routing không tụt dưới ngưỡng, version và lock khớp build.
- **R5** — Hướng dẫn giảm context do MCP server/plugin không liên quan: reference ngắn ở `using-aip`, nêu cách xem cái gì đang nạp, cách tắt theo project, tool search, và quan hệ với `mcpAllow`/`mcpDeny`; chỉ là hướng dẫn người dùng tự làm.

## Phi chức năng (NFR)
- Routing: điểm rank-1 không thấp hơn ngưỡng `test/routing/rank1.lock.json` (positive 76, negative 95; số đo lại khi chạy).
- Độ tin cậy: mỗi finding có `Confidence` ∈ {High, Medium, Low}; Low không được áp tự động.
- Chi phí token của audit: [Unverified] chưa đo; ước tính thô nằm trong design.md, sẽ được báo khi part 01 xong.
- Giới hạn độ dài: `AGENTS.template.md` ≤ 200 dòng (contract `30-templates`); hiện đúng 200 dòng, nên mọi chỉnh sửa ở part 03 không được tăng số dòng.

## Ràng buộc
- Audit (part 01) chỉ đọc: không chạy code, script hay `npm test` của dự án trong lúc audit. `npm test` chỉ chạy sau khi báo cáo đã ghi xong.
- Audit do session chính làm, không giao subagent.
- Worktree này có `.git` là file, không phải thư mục; guide `prompt-audit` yêu cầu ghi rõ trạng thái git history trong báo cáo.
- Không sửa 7 file của request 1 khi request 1 chưa merge: `backend-llm-integration`, `backend-implement`, `backend-code-review`, `workflows/orchestrator/WORKFLOW.md`, `core/skills/plan-execution/references/model-routing.md`, `evals/README.md`, `evals/README_VI.md`.
- Không ghi model ID dạng `claude-…-N`, giá, hoặc tham số API cụ thể vào `plugins/`, `core/`, `workflows/`.
- `AGENTS.md` phải byte-identical với `core/agents/AGENTS.template.md`.
- Commit không có dòng `Co-authored-by` (theo `AGENTS.md` Safety, ghi đè gợi ý attribution khác).
- Không sửa `.env`, credential hay file bí mật; báo cáo ghi rõ chúng nằm ngoài audit.

## Tiêu chí chấp nhận

### R1 — Báo cáo audit (part 01)
- [ ] **AC1.1** — Given part 01 đã chạy xong, When mở `audit-report.md`, Then đầu báo cáo có đủ 5 mục: phạm vi (tầng đã audit và danh sách reference đã đọc), giả định target model (`sonnet` theo Claude Sonnet 5.5, phần `opus` theo Claude Opus 5.5, `haiku` theo Claude Haiku 5.5), trạng thái git history (có/không kèm lý do), câu nêu `.env`/credential/MCP nằm ngoài audit, và câu "This audit did not run your code or prompts".
- [ ] **AC1.2** — Given báo cáo có N finding, When kiểm từng finding, Then mỗi finding có đủ 6 trường (Location, Evidence, Pattern, Why obsolete, Confidence, Action); Confidence ∈ {High, Medium, Low}; Action ∈ {`remove`, `rewrite`, `move`, `replace-with-API-feature`, `add`, `flag`}; finding sắp theo Confidence giảm dần.
- [ ] **AC1.3** — Given báo cáo đã ghi, When người review mở mọi finding High và Medium (không lấy mẫu) cùng tối đa 3 finding Low đầu danh sách, Then mọi Location `file:line` trỏ tới đúng dòng có Evidence được trích nguyên văn (0 sai lệch trên tập đã mở).
- [ ] **AC1.4** — Given inventory 4 nhóm đo bằng `git ls-files` (54 SKILL.md, 16 agent, 5 WORKFLOW.md, 2 file AGENTS), When đọc mục phạm vi của báo cáo, Then báo cáo ghi phủ đủ 77 file: `calc: 54 + 16 + 5 + 2 = 77`.
- [ ] **AC1.5** — Given reference không nằm trong phạm vi bắt buộc, When kiểm báo cáo, Then mục "Reference đã đọc" liệt kê từng file đã đọc kèm lý do (finding trỏ tới hoặc chứa dữ kiện model); file không được liệt kê được coi là chưa đọc.
- [ ] **AC1.6** — Given diff đề xuất trong báo cáo, When kiểm, Then mỗi finding High/Medium có action sửa có đúng một hunk cho mỗi file mà finding đó sửa (finding trải trên hai file có hai hunk, cùng thuộc một nhóm); finding `flag` hoặc Low không có hunk; không hunk nào xoá dòng thuộc keep list (ranh giới an toàn, bước kiểm cụ thể, ràng buộc có lý do).
- [ ] **AC1.7** — Given finding nằm trong một trong 7 file của request 1, When đọc báo cáo, Then finding đó có nhãn "chờ request 1 merge" và hunk của nó (nếu có) nằm trong nhóm chặn `B<k>`, không lẫn với nhóm áp được `N<k>` (AC2.1).
- [ ] **AC1.8** — Given part 01 đã commit, When chạy `git diff --name-only <hash ngay trước commit đầu của part 01>..HEAD`, Then kết quả chỉ có `docs/requests/2026-12-04-aip-standardize/research/audit-report.md`. Docs của request (brief, requirement, design, plan) phải đã commit trước part 01.

### R2 — Duyệt theo nhóm trước khi áp
- [ ] **AC2.1** — Given báo cáo có mục "Nhóm duyệt", When kiểm, Then mỗi nhóm có id, loại pattern, tầng, số finding và danh sách hunk; mọi hunk thuộc đúng một nhóm; id `N<k>` cho nhóm áp được ngay, id `B<k>` cho nhóm chặn (chỉ chứa hunk trên 7 file của request 1); không nhóm nào lẫn hai loại; mọi hunk của một finding cùng một nhóm.
- [ ] **AC2.2** — Given người dùng duyệt một số nhóm ở G2, When part 03 chạy, Then danh sách nhóm đã duyệt nằm trong mục "Nhóm đã duyệt" của `parts/03-apply/plan.md` (file được commit); mỗi commit áp ghi id nhóm trong thân commit; tập id nhóm của mọi commit của part 03 là tập con của mục đó (kiểm bằng `git log`). Nhóm `B<k>` chỉ được áp sau khi request 1 merge và 7 file đã audit lại.
- [ ] **AC2.3** — Given part 03 chưa có `parts/03-apply/plan.md` được người duyệt, When kiểm trạng thái, Then part 03 chưa có commit nào.

### R3 — Một nguồn dữ kiện model
- [ ] **AC3.1** — Given `core/agents/AGENTS.template.md` là nguồn và `model-routing.md` là bản chi tiết, When contract `test/contract/37-model-facts.contract.mjs` chạy trên trạng thái hiện tại, Then contract xanh; tập (tầng, model mặc định) của hai bảng bằng nhau (5 hàng).
- [ ] **AC3.2** — Given contract đã có, When contract chạy trên bản sao trong bộ nhớ đã sửa một hàng (không ghi file thật), Then contract đỏ; với bản gốc, contract xanh.
- [ ] **AC3.3** — Given cột "Default model" của hai bảng, When contract trích mọi token trong backtick, Then token đứng ngay sau chữ "effort " (hiện là `high` ở hàng Deep subagent) phải thuộc tập effort {`medium`, `high`} (khớp luật `checkAgentModel`), mọi token còn lại thuộc `MODEL_ALIASES` (`sonnet`, `opus`, `haiku`, `fable`); token ngoài hai tập này làm contract đỏ.
- [ ] **AC3.4** — Given `MODEL_ALIASES` được export, When `npm test` chạy, Then `test/contract/40-conventions.contract.mjs` xanh và không test cũ nào bị sửa; hành vi `checkAgentModel` không đổi.
- [ ] **AC3.5** — Given số đo nền ngày 2026-12-04 (Grep trên `plugins/`, `core/`, `workflows/` ở nhánh này): `claude-[a-z]+-[0-9.]+` = 0 khớp, `budget_tokens|per (million|MTok)` = 0 khớp, When đếm lại sau part 02, 03 và 04, Then cả hai số vẫn bằng 0 (`calc: 0 + 0 = 0`); không thêm model ID, giá hay tham số API.

### R4 — Kiểm chứng
- [ ] **AC4.1** — Given cuối mỗi part có đổi file, When chạy `npm test`, Then exit 0; lệnh, exit code và số pass/fail được ghi vào thân commit cuối của part (ledger bị git-ignore nên không dùng làm bằng chứng duy nhất).
- [ ] **AC4.2** — Given cuối part 03, When chạy `node scripts/routing-score.mjs`, Then điểm positive ≥ 76 và negative ≥ 95 (ngưỡng trong `test/routing/rank1.lock.json`); không chạy `--lock` để hạ ngưỡng.
- [ ] **AC4.3** — Given part 03 hoặc part 04 sửa nội dung projected của một plugin hoặc core, When kiểm, Then `.manifest.json` của đúng plugin/core đó có version tăng so với nhánh gốc, và sau `node cli/lib/versions.mjs --lock` thì `npm test` exit 0 (contract `60-versions` khớp lock).
- [ ] **AC4.4** — Given request 1 chưa merge khi part 03 hoặc part 04 chạy, When chạy `git diff --name-only $(git merge-base HEAD master)..HEAD`, Then giao của kết quả với 7 file của request 1 là rỗng.

### R5 — Hướng dẫn giảm context MCP/plugin (part 04, đã duyệt ở G1)
- [ ] **AC5.1** — Given part 04 xong, When mở `core/skills/using-aip/references/mcp-context.md`, Then file có đủ 4 mục: (a) xem server/plugin đang nạp và chi phí, (b) tắt server/plugin không liên quan theo project, (c) tool search (hoãn nạp định nghĩa tool), (d) quan hệ với `mcpAllow`/`mcpDeny` của aip; file dài tối đa 80 dòng.
- [ ] **AC5.2** — Given mọi tên lệnh, khoá settings và biến môi trường trong file, When đối chiếu với báo cáo tra cứu docs chính thức (ghi ở design.md, mục Spike), Then mỗi tên nằm trong báo cáo đó hoặc được gắn nhãn [Unverified]; file không khẳng định kiểu giá trị của `enableAllProjectMcpServers`, `enabledMcpjsonServers`, `disabledMcpjsonServers`, và không khẳng định việc tắt plugin có dừng MCP server của plugin đó (cả hai chưa xác nhận được).
- [ ] **AC5.3** — Given mục (d), When đọc, Then file nói rõ `mcpDeny` chỉ chặn lời gọi tool (hook `guard-mcp`), nhãn [Inference] cho việc định nghĩa tool vẫn có thể chiếm context; và chỉ cách tắt server ở phía Claude Code mới giảm context.
- [ ] **AC5.4** — Given `core/skills/using-aip/SKILL.md`, When kiểm sau part 04, Then mục `## Tham chiếu` có liên kết trực tiếp `references/mcp-context.md`, `description` không đổi, file không quá 300 dòng, và `node scripts/routing-score.mjs` không tụt (AC4.2).
- [ ] **AC5.5** — Given các bước trong file, When đọc từng bước ghi vào cấu hình, Then mỗi bước ghi là lệnh hoặc thao tác người dùng tự chạy (`/mcp`, `claude plugin disable …`, sửa file của họ); không bước nào bảo agent đọc, in hoặc sửa `~/.claude.json`, `.mcp.json` (phần `env`/`headers`) hay `.claude/settings*.json`.
- [ ] **AC5.6** — Given contract `81-references` (reference phải được SKILL.md trỏ trực tiếp), When `npm test` chạy sau part 04, Then exit 0; `core/.manifest.json` có version tăng và `plugins/_versions.lock.json` khớp build (AC4.3).

## Điểm chạm data / contract
- `core/agents/AGENTS.template.md` và `AGENTS.md`: drift guard ở contract `30-templates`.
- `core/skills/plan-execution/references/model-routing.md`: được contract 37 đọc (chỉ đọc); không sửa trong request này khi request 1 chưa merge.
- `cli/lib/conventions.mjs` (`MODEL_ALIASES`, `checkAgentModel`): contract 37 import hằng; không đổi hành vi hàm.
- `test/routing/rank1.lock.json` và `scripts/routing-score.mjs`: cổng routing của R4.
- `core/skills/using-aip/` (SKILL.md, reference mới), `core/.manifest.json`, `plugins/_versions.lock.json`: R5; hook `guard-mcp` và khoá `mcpAllow`/`mcpDeny` chỉ được đọc để mô tả, không đổi.
- `docs/specs/baseline/spec.md` (R7 giữ bảng 5 hàng): cần thêm một R mới ở bước gộp (xem design.md, mục Ảnh hưởng spec).
- `docs/contracts/`: chưa có trong repo; không có điểm chạm contract ngoài các mục trên.

## Rủi ro và giả định
- [giả định] Động cơ là dọn định kỳ; chưa có lỗi cụ thể thúc đẩy (câu hỏi mở của brief chưa được trả lời).
- [Unverified] `prompt-audit` chưa kiểm trên văn bản tiếng Việt; guide viết cho prompt tiếng Anh.
- [Unverified] Chi phí token của audit chưa đo.
- [Unverified] Khoá settings và lệnh của Claude Code lấy từ một lượt tra docs chính thức qua bộ tóm tắt trang, không phải bản gốc đọc từng dòng; kiểu giá trị của ba khoá `*McpjsonServers` và hiệu ứng tắt plugin lên MCP server của plugin chưa xác nhận. Docs có thể đổi theo bản Claude Code.
- Chi tiết rủi ro, câu hỏi mở và quyết định của agent nằm trong `design.md`.
