# Brief: Chuẩn hóa lại project aip (prompt-audit + một nguồn dữ kiện model)
- Ngày: 2026-12-04
- Trạng thái: approved

## Vấn đề và loại việc
Người dùng tách "chuẩn hóa lại project" thành request 2, làm sau request 1 "Tích hợp skill claude-api vào aip"
(`docs/requests/2026-12-04-claude-api-integration/brief.md`, nhánh `feature/llm-claude-api-pointer`, chưa merge). Hai mảng:

1. Chạy `/claude-api prompt-audit` trên nội dung projected để tìm chỉ dẫn viết cho model cũ, chỉ dẫn mâu thuẫn và chỉ dẫn
   trùng lặp. Theo mô tả của skill `claude-api`, `prompt-audit` chạy không hỏi lại, trả báo cáo (finding có `file:line`,
   pattern, lý do cũ, độ tin cậy) kèm diff đề xuất, và chỉ sửa file khi yêu cầu nói rõ.
2. Chuẩn hóa cấu trúc/convention vượt ngoài `cli/lib/conventions.mjs`. Người dùng chọn một trục: **một nguồn cho dữ
   kiện model** (bảng alias, tầng model, effort).

Loại việc: feature trên nội dung projected và một contract kiểm khớp dữ kiện model; không đổi hành vi CLI.

## Vì sao bây giờ và thành công trông thế nào
Nội dung chứa dữ kiện model nằm rải rác và dễ cũ: `core/skills/plan-execution/references/model-routing.md:26-28`
("opus → medium (same as the 5.5 product default)"), bảng alias `AGENTS.md:174-178` (kept byte-identical với
`core/agents/AGENTS.template.md`), và `cli/lib/conventions.mjs` (`MODEL_ALIASES`, luật effort theo tầng, trong
`checkAgentModel`). Chưa có gì đảm bảo ba nơi này khớp nhau. Request 1 chỉ ghi chú "kiểm lại bằng `claude-api`" ở
`model-routing.md`, không gom nguồn.

Thành công khi:
- Có báo cáo audit (`docs/requests/2026-12-04-aip-standardize/research/audit-report.md`) phủ đủ SKILL.md, agent, WORKFLOW.md,
  `AGENTS.template.md`, `AGENTS.md`; mỗi finding có `file:line`, pattern, độ tin cậy; reference chỉ được audit khi finding
  trỏ tới hoặc chứa dữ kiện model.
- Người dùng duyệt từng nhóm finding; chỉ nhóm đã duyệt mới được áp.
- Dữ kiện model (alias, tầng, effort) có một nguồn rõ ràng; các nơi khác trỏ về hoặc được contract kiểm khớp.
- `npm test` xanh; `node scripts/routing-score.mjs` không tụt so với `test/routing/rank1.lock.json`; version bump đúng
  plugin bị sửa và `plugins/_versions.lock.json` khớp build.

## Goal, non-goal, anti-goal
- **Goal:** báo cáo prompt-audit theo tầng; áp các finding đã duyệt (gồm finding trùng lặp/mâu thuẫn nằm trong file đã
  audit); gom dữ kiện model về một nguồn và thêm contract kiểm khớp.
- **Goal (bổ sung, chờ duyệt):** reference hướng dẫn giảm context do MCP server/plugin không liên quan, ở `using-aip`.
- **Non-goal:** audit toàn bộ 223 reference; mở rộng validator cho cấu trúc reference/agent/WORKFLOW.md; kiểm docs song
  ngữ README/README_VI; trục dedupe cấu trúc riêng (refactor chia lại reference); chạy eval/hillclimb thật; phần việc của
  request 1.
- **Anti-goal:** xoá chỉ dẫn thuộc "keep list" của prompt-audit (ranh giới an toàn, bước kiểm, hook, điều kiện dừng);
  làm routing skill khác tụt (`scripts/routing-score.mjs`, ngưỡng `rank1.lock.json`); ghi model ID, giá, tham số API cụ
  thể vào skill aip; sửa 7 file của request 1 trước khi nó merge (`backend-llm-integration`, `backend-implement`,
  `backend-code-review`, `workflows/orchestrator/WORKFLOW.md`, `model-routing.md`, `evals/README.md`, `evals/README_VI.md`);
  thêm dòng `Co-authored-by` vào commit.

## Hiện trạng và tham khảo đã thấy
Đo ngày 2026-12-04: 54 SKILL.md (~6.077 dòng), 16 agent (`git ls-files`; bản brief đầu ghi 17, số dòng ~1.068 chưa đo lại), 223 reference (~14.371), 5 WORKFLOW.md (~909).
Đã xem trong phiên này (đọc nhỏ, chỉ đọc):
- `cli/lib/conventions.mjs`: kiểm thân SKILL.md (≤500 dòng, cảnh báo >300, có heading Quy trình và Ranh giới an
  toàn), description (≤500 ký tự, "Không dùng khi → id"), khoá frontmatter nguồn, agent (model/effort/tools/writeScope),
  hooks, eval case. `MODEL_ALIASES = ['sonnet','opus','haiku','fable']`; sonnet bắt buộc effort `high`, opus nhận
  `medium`/`high`.
- Không SKILL.md nào vượt 300 dòng, không reference nào vượt 400 dòng; không model ID dạng `claude-…-N` hay
  `budget_tokens` trong `plugins/`, `core/`, `workflows/`; chữ hoa MUST/NEVER chỉ ở khoảng 6 file (trong đó
  `engineering-convention-enforce/references/enforce-workflow.md` 5 lần). [Inference] Cruft kiểu "viết cho model cũ"
  có thể ít; mâu thuẫn và trùng lặp là phần nặng hơn.
- Contract hiện có liên quan: `50-workflows`, `55-routing`, `56-routing-score`, `80-frontmatter`, `81-references`,
  `60-versions`.
- Request 1 còn trên nhánh `feature/llm-claude-api-pointer`; brief của nó ở checkout chính, chưa nằm trong nhánh này.

Skill `claude-api` có trong môi trường phiên này (đã nạp để đọc bảng subcommand; chưa chạy `prompt-audit`). Skill này
không có ở Codex, Cursor, Antigravity, nên pha 1 chỉ chạy được trong Claude Code.

Chưa xem: `shared/prompt-audit.md` của skill `claude-api` (guide thật của audit), thân `81-references` và `50-workflows`,
các file ngoài `conventions.mjs` có luật model (adapter, agent frontmatter), chi phí token thật của audit.

## Bổ sung phạm vi sau khi duyệt: giảm context do MCP/plugin không liên quan
Trạng thái phần bổ sung: **approved ở G1 (2026-12-04)**; phần còn lại của brief đã duyệt ở trên, không đổi.
Người dùng nói "Gộp vào request 2" cho một mảng mới; phiên gốc chuyển lời, nên nội dung cụ thể dưới đây là
**quyết định của agent** để người dùng sửa:
- Thêm một reference ngắn ở `core/skills/using-aip/references/` hướng dẫn tắt MCP server và plugin không liên quan theo
  từng project (xem server đang nạp, tắt theo project, tool search, quan hệ với `mcpAllow`/`mcpDeny` của aip). Skill
  `using-aip` trỏ tới nó; bump `core/.manifest.json` và khoá versions. Không chạm 7 file của request 1.
- Chỉ là hướng dẫn cho người dùng tự làm; aip không tự sửa `.claude/settings*.json` hay `~/.claude.json`.
- Cảnh báo tuỳ chọn trong `aip check` (server bật nhưng bị `mcpDeny` chặn) **không nằm trong phạm vi mặc định**; đưa vào
  câu hỏi mở ở design, mặc định hoãn, vì cần đọc cấu hình riêng tư của người dùng.
- Tên khoá settings lấy từ docs chính thức qua một lượt tra cứu; kiểu giá trị của vài khoá chưa xác nhận được nên
  reference ghi [Unverified] thay vì khẳng định.

## Hướng đã cân nhắc
- **A. Audit theo tầng + một nguồn dữ kiện model (chọn).** Audit đủ SKILL.md/agent/WORKFLOW.md/AGENTS*.md, reference chỉ
  khi cần (~1/3 khối lượng); báo cáo rồi duyệt rồi áp; gom dữ kiện model. Đánh đổi: có thể bỏ sót cruft trong reference
  không được finding trỏ tới.
- **B. Audit toàn bộ 4 nhóm (loại).** Phủ kín 223 reference nhưng tốn gấp nhiều lần; reference chủ yếu là tài liệu tra
  cứu, rủi ro cruft thấp so với chi phí.
- **C. Chỉ dữ kiện model dễ cũ (loại).** Rẻ nhất, nhưng bỏ phần người dùng yêu cầu (tìm mâu thuẫn và trùng lặp trong
  chỉ dẫn).

Người dùng chốt hướng A ở thẻ hỏi.

## Quyết định của agent
- Câu mở "có chỗ cụ thể nào làm bạn muốn chuẩn hóa" chưa được trả lời; ghi động cơ là dọn dẹp định kỳ **[giả định]**
  và không thêm mục tiêu về một skill cụ thể. Người dùng sửa ở thẻ duyệt nếu có chỗ đau cụ thể.
- Người dùng chỉ chọn trục "một nguồn dữ kiện model" trong ba trục còn lại, nên validator, dedupe cấu trúc và docs song
  ngữ là non-goal. Finding trùng lặp/mâu thuẫn vẫn nằm trong báo cáo (đó là đầu ra của prompt-audit) và được áp nếu người
  dùng duyệt nhóm đó; không mở việc refactor cấu trúc riêng.
- Brief này gộp playback và hướng đề xuất vào chính tài liệu thay vì thêm một lượt hỏi, để người dùng giữ một cổng duy
  nhất là duyệt brief.
- Thứ tự: pha 1 (chạy audit, chỉ đọc, ghi `audit-report.md`) làm được trước khi request 1 merge; pha 2 (áp finding, bump
  version, lock, `npm test`) chờ request 1 merge rồi rebase, để không đụng 7 file của request 1.
- Phạm vi routing ghi `code-be` theo tiền lệ các request tooling của aip (contract kiểm khớp là code Node), dù nội dung
  chính là tài liệu projected.
- Nguồn dữ kiện model chọn nguồn nào (`AGENTS.template.md`, `model-routing.md` hay một file mới) để lại cho design, và
  design là cổng duyệt của `workflow-feature`; ràng buộc: không ghi model ID/giá cụ thể, byte-identical `AGENTS.md` ↔
  `AGENTS.template.md` giữ nguyên, và không chọn `model-routing.md` làm nơi sửa khi request 1 chưa merge.
- Pha 1 chạy `/claude-api prompt-audit` không kèm yêu cầu áp edit (theo mô tả skill thì khi đó chỉ ra báo cáo + diff đề
  xuất, không sửa file). Model đích của audit giả định là họ Claude 5.5 đang dùng trong aip (alias `sonnet`/`opus`/`haiku`);
  giả định này ghi ở đầu báo cáo.
- Báo cáo nhóm finding theo loại pattern, trong mỗi loại theo tầng (agent/skill/workflow/AGENTS). Finding độ tin cậy thấp
  vẫn vào báo cáo, đánh dấu riêng và mặc định không áp. Finding đề xuất xoá chỉ dẫn thuộc keep list thì bị loại khỏi diff.
- Finding trên 7 file của request 1 ghi "chờ request 1 merge" trong báo cáo (audit thấy nội dung hiện tại, có thể đã đổi).
  Tới pha 2 mà request 1 chưa merge thì áp phần không đụng 7 file đó, hỏi người dùng về phần còn lại; sau merge, audit lại
  riêng 7 file đó trước khi áp.
- Route `workflow-feature` giữ, kể cả khi phần lớn là chỉnh nội dung: plan cần một task audit (chỉ đọc), một cổng duyệt
  báo cáo, rồi các task áp theo nhóm đã duyệt. Người dùng ghi đè được route ở thẻ duyệt.

## Phần đoán
- [giả định] Dọn dẹp định kỳ chứ không có lỗi cụ thể thúc đẩy (câu mở chưa được trả lời).
- [giả định] `prompt-audit` chạy được trên bộ nội dung tiếng Việt này; guide của nó viết cho prompt tiếng Anh, chưa kiểm
  độ chính xác trên văn bản tiếng Việt.
- [giả định] Chi phí token của audit theo tầng chấp nhận được; chưa đo, nên pha 1 báo chi phí thực tế khi xong.
- [giả định] `model-routing.md:26-28` và `AGENTS.md:174-178` chưa mâu thuẫn nhau; chưa đối chiếu từng dòng.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: báo cáo prompt-audit theo tầng, các finding đã duyệt được áp, dữ kiện model có một nguồn kèm contract kiểm khớp, npm test xanh, version và lock khớp
rủi-ro: prompt-audit đề xuất xoá chỉ dẫn còn cần; sửa nội dung skill làm routing tụt dưới ngưỡng rank1; chạm file của request 1 khi nó chưa merge
ứng-viên-route: [workflow-feature]
route-đã-duyệt: workflow-feature
