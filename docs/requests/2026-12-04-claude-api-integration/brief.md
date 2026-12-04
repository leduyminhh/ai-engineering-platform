# Brief: Tích hợp skill claude-api vào aip
- Ngày: 2026-12-04
- Trạng thái: merged `1a145d82` (2026-12-04, chưa push)

## Vấn đề và loại việc
Claude Code có sẵn skill `claude-api` (tham chiếu Anthropic SDK: model ID, thinking/effort, streaming, tool use, caching,
refusal fallback, migrate, prompt-audit, cost/latency, eval). aip chưa dẫn tới skill này một cách chắc chắn: một dev
fullstack làm feature có gọi Claude qua `workflow-feature` đi vào `backend-implement`, mà `backend-implement` và
`backend-code-review` không nhắc LLM nên không dẫn sang `backend-llm-integration`, nơi duy nhất có dòng trỏ `claude-api`
(chưa commit). Loại việc: feature trên nội dung projected (skill, workflow, reference), không đổi CLI.

Người dùng tách "chuẩn hóa lại project" thành request 2 riêng, làm sau request này; brief này chỉ chốt thứ tự đó.

## Vì sao bây giờ và thành công trông thế nào
Model và tham số API đổi nhanh (Opus 5.5 bỏ `budget_tokens`, forced `tool_choice` trả 400…); code viết từ trí nhớ dễ
sai. Thành công khi:
- Từ `backend-implement` (slice có lời gọi LLM) và `backend-code-review` (diff có lời gọi LLM) có đường dẫn một bước tới
  `backend-llm-integration`; từ đó tới `claude-api` khi nhà cung cấp là Anthropic và skill có trong môi trường.
- Orchestrator có một dòng route cho tín hiệu về Claude API/Anthropic SDK/đổi model Claude; `route.mjs` chọn đúng dòng đó
  với brief mẫu, `npm test` xanh (gồm `55-routing.contract.mjs`).
- `evals/README.md` và `evals/README_VI.md` có mục dùng `/claude-api build-eval`, `hillclimb`, `cost-optimize` cho bảo
  trì aip, ghi rõ tốn tiền model và phải hỏi trước khi chạy.
- `model-routing.md` ghi các dữ kiện model ở đó là theo thời điểm, đổi model thì kiểm lại bằng `claude-api`.
- Version bump đúng plugin bị sửa và `plugins/_versions.lock.json` khớp build.

## Goal, non-goal, anti-goal
- **Goal:** chuỗi dẫn `backend-implement`/`backend-code-review` → `backend-llm-integration` → `claude-api`; một dòng
  orchestrator; mục bảo trì trong `evals/README*`; ghi chú kiểm lại trong `model-routing.md`.
- **Non-goal:** prompt-audit toàn bộ nội dung (request 2); skill frontend; chạy eval/hillclimb thật; chép nội dung
  `claude-api` vào repo; sửa bảng alias model ở `AGENTS.md`.
- **Anti-goal:** khẳng định `claude-api` luôn có (Codex, Cursor, Antigravity không có); ghi model ID, giá, tham số API cụ
  thể vào skill aip (sẽ cũ); làm routing skill khác tụt (`scripts/routing-score.mjs`, ngưỡng `test/routing/rank1.lock.json`).

## Hiện trạng và tham khảo đã thấy
Quét bởi subagent Haiku (chỉ đọc `plugins/`, `core/`, `workflows/`, `evals/`, `adapters/`, `cli/`), rồi kiểm lại vài chỗ:
- `plugins/backend/skills/backend-llm-integration/SKILL.md`: recipe gọi LLM (ngân sách, backoff, fail-soft, usage,
  redact). Đã thêm dòng trỏ `claude-api` ở mục Tiền đề, bump backend 1.16.3 → 1.16.4, chưa build/lock/commit, trên nhánh
  `feature/llm-claude-api-pointer`; lệnh build trước đó bị ngắt nên `build/` có thể dở.
- `backend-implement`, `backend-code-review`, `backend-api-contract`, `backend-testing`, các skill frontend,
  `engineering-quality-gate`: không nhắc LLM (grep).
- `workflows/orchestrator/WORKFLOW.md:40-62`: bảng "Yêu cầu chạy trực tiếp bằng skill", 5 cột
  `Tín hiệu | Skill | loại-việc | phạm-vi | điều-kiện`; parse bởi `test/contract/55-routing.contract.mjs` và
  `core/skills/brainstorming/scripts/route.mjs`.
- `core/skills/plan-execution/references/model-routing.md:26-28`: "opus → medium (same as the 5.5 product default)", khớp
  skill `claude-api` hiện tại nhưng sẽ cũ.
- `evals/`: 174 case; README không nhắc `claude-api`, prompt-audit, hillclimb.
- Chưa xem: thân `llm-call-checklist.md`, `mcp-llm.md`, `adapters/claude/adapter.mjs`, các grader eval.

## Hướng đã cân nhắc
- **A. Chuỗi dẫn + route (chọn).** Thêm một dòng ở `backend-implement` và `backend-code-review`, giữ dòng trỏ đã có,
  một dòng orchestrator, mục bảo trì `evals/README*`, ghi chú `model-routing.md`. Khoảng 7 file. Vá được lỗ dẫn; đánh
  đổi: chạm description/thân skill backend có thể đổi routing, phải chạy `routing-score.mjs`.
- **B. Tập trung một chỗ (loại).** Chỉ thêm quy tắc vào `using-aip`/bootstrap. Ít file nhưng không vá lỗ
  `backend-implement` → `backend-llm-integration`, và bootstrap bị giới hạn 1200 ký tự.
- **C. Rải rộng (loại).** Trỏ ở mọi skill tiềm năng kể cả frontend. Nhiễu, trùng lặp, trái non-goal frontend.

Người dùng chốt hướng A.

## Quyết định của agent
- Cột Skill của dòng orchestrator ghi `backend-llm-integration` (skill có trong aip, qua được parser), còn `claude-api`
  chỉ nhắc trong thân skill đó và có điều kiện "nếu có"; lý do: `claude-api` không phải skill của aip và không có ở
  Codex/Cursor/Antigravity.
- Thêm dòng dẫn vào **thân** `backend-implement` và `backend-code-review`, không sửa `description`, để không làm đổi routing.
- Thay đổi dở trên `feature/llm-claude-api-pointer` gộp vào request này (người dùng chọn), làm tiếp trên nhánh đó.
- Dòng orchestrator theo kiểu các dòng skill trực tiếp hiện có (ba cột cuối `—`):
  `| "Claude API", "Anthropic SDK", "gọi LLM", "đổi model Claude" | \`backend-llm-integration\` (plugin \`backend\`); nhà cung cấp Anthropic và có skill \`claude-api\` thì gọi thêm | — | — | — |`.
  Thêm một brief mẫu vào `55-routing.contract.mjs` chỉ khi `route.mjs` chọn dòng theo tín hiệu; nếu không thì chỉ cần contract hiện có xanh.
- Dòng dẫn mỗi skill dài một dòng, đặt ở bước sinh adapter của `backend-implement` và ở mục kiểm của
  `backend-code-review`; chạy `node scripts/routing-score.mjs` trước và sau, điểm không được tụt.
- Bump một lần mỗi plugin trên nhánh: backend giữ 1.16.4 cho cả ba skill backend; workflows và core mỗi plugin +patch
  (orchestrator và `model-routing.md` đều là nội dung projected, theo Version gate của `CLAUDE.md`); `evals/README*`
  không projected nên không bump. Build lại sạch (`npm run build`) rồi `node cli/lib/versions.mjs --lock`, vì build trước bị ngắt.

## Phần đoán
- [giả định] Phía frontend không cần trỏ vì chỉ đọc stream từ backend; key không xuống client.
- [giả định] Hai dòng trỏ đủ để agent theo được chuỗi; chưa có eval chứng minh agent thực sự gọi `claude-api`.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: chuỗi dẫn backend-implement/backend-code-review → backend-llm-integration → claude-api, một dòng orchestrator, mục bảo trì evals/README, ghi chú model-routing, version + lock khớp, npm test xanh
rủi-ro: dòng route mới làm route.mjs chọn sai cho brief khác; thêm thân skill backend làm routing tụt dưới ngưỡng rank1
ứng-viên-route: [workflow-feature]
route-đã-duyệt: workflow-feature
