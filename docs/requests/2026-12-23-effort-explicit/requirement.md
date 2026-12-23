# Requirement: agent khai effort tường minh, không ép `high` (P2)

- Ngày: 2026-12-23
- Trạng thái: approved — G1 duyệt 2026-12-23 (phương án B)
- Nguồn: đề xuất P2 của [assessment.md](../2026-12-22-claude56-instructions/assessment.md) (R14)

## Yêu cầu gốc

Validator agent PHẢI yêu cầu mỗi agent `sonnet` khai `effort` tường minh (mức hợp lệ bất kỳ) thay vì ép đúng `high`, và mức `effort` của từng agent chỉ được hạ khi có số đo cho thấy mức thấp hơn không kém.

## Bối cảnh

- Hiện trạng: `checkAgentModel` (`cli/lib/conventions.mjs:248`) trả lỗi nếu agent `sonnet` có `effort` khác `high`. 16 agent của plugin khai `model: sonnet` và `effort: high` (backend 5, data 2, engineering `quality-auditor`, frontend 7, ops 1); `engineering-spec-analyst` khai `haiku` không có `effort`. Quy tắc này ghi ở [ADR-0002](../../decisions/0002-model-and-session-routing.md) (quyết định effort của người dùng, 2026-10-21: "`sonnet` dùng `high` (mặc định sản phẩm là `medium`, đây là chính sách của chúng ta)").
- Nguồn tài liệu (đọc 2026-12-23 qua agent đọc web; mục nào là bản tóm tắt ghi riêng):
  - Mặc định effort của Sonnet 5.6 và của Opus 5.6 là `medium` (nguyên văn trang release notes và trang Opus 5.6). Release notes khuyên "test several levels and set one explicitly". Trang không nói "thử `low` trước `max`" trong các trang đã đọc.
  - Trang [sub-agents](https://code.claude.com/docs/en/sub-agents): `effort` trong frontmatter ghi đè effort của phiên (không ghi đè biến `CLAUDE_CODE_EFFORT_LEVEL`); tham số `effort` lúc gọi subagent ghi đè trường frontmatter (yêu cầu Claude Code 2.1.292 trở lên; máy này 2.1.357). Giá trị hợp lệ: `low`, `medium`, `high`, `xhigh`, `max`, tuỳ model.
  - [Unverified] trang model-config: chỉ đọc được bản tóm tắt cho mục effort (mặc định `medium` cho dòng Sonnet 5.5 trở lên theo tóm tắt).
- Chi phí của `effort` thấp hơn: [Inference] ít token suy nghĩ hơn nên rẻ và nhanh hơn, chưa đo ở repo này.
- Các nơi pin quy tắc `sonnet` → `high`: validator và `test/contract/40-conventions.contract.mjs:366-382`; `test/content/20-model-session-routing.pin.mjs:19-24`; `test/content/31-workflow-self-sufficient.pin.mjs:481` (buộc `backend-reviewer` và `frontend-reviewer` có `^effort: high$`; phải đổi nếu `backend-reviewer` sang `medium`); `docs/specs/projection/spec.md` R2; `core/skills/plan-execution/references/model-routing.md:25,30-32`. `core/agents/AGENTS.template.md` và `AGENTS.md` chỉ nói "effort `high`" cho dòng `opus` gọi bằng tham số lúc gọi (không phải quy tắc `sonnet`), nên không cần đổi và baseline floor không đổi.
- Agent Codex không nhận `model_reasoning_effort` từ giá trị này khi model là `sonnet` (`adapters/_shared/agents.mjs:94`), nên đổi `effort` của agent chỉ ảnh hưởng Claude Code.
- Công cụ có sẵn trên máy: Java 21, Maven 3.9.9; không có Python. Spike 2026-12-23: `mvn -o -q -f <pom tạm> test` với JUnit Jupiter 5.10.2 chạy xanh offline và có báo cáo surefire, nên JUnit 5.10.2 đã có trong kho Maven cục bộ (chỉ máy này; fixture chỉ dùng đúng bản đó).

## Quyết định đã chốt

Của người dùng: làm P2 (câu "Làm P2 tiếp"); G1 2026-12-23: duyệt, phạm vi thí nghiệm là phương án B (ba agent `backend-reviewer`, `backend-test-writer`, `backend-implementer`). Quyết định của agent, đã qua G1 không sửa: ngưỡng nhận `medium` và việc thay ADR-0002 ở phần effort bằng ADR mới.

## Yêu cầu

- Validator: agent `sonnet` (alias hoặc `claude-sonnet-*`) PHẢI khai `effort` thuộc `low|medium|high|xhigh|max`; thiếu hoặc ngoài tập thì lỗi nêu tên agent. Quy tắc `opus` (thiếu hoặc `medium|high`) và `haiku` (tuỳ chọn) giữ nguyên.
- ADR mới thay quyết định effort của ADR-0002; ADR-0002 ghi một dòng trỏ sang ADR mới.
- `model-routing.md`, spec `projection/R2` và pin ở test 20 đổi theo quy tắc mới.
- Thí nghiệm A/B `medium` và `high` theo phạm vi người dùng duyệt ở G1; chỉ đổi `effort` của agent nào đạt ngưỡng: `medium` có điểm trung bình không thấp hơn `high`, điểm thấp nhất không thấp hơn điểm thấp nhất của `high`, và token trung bình thấp hơn (ngưỡng chính xác ở `design.md`). Agent không đạt hoặc không được đo giữ `high`.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given `checkAgentModel` When gọi với agent `sonnet` hoặc `claude-sonnet-5-6` có `effort` lần lượt `low`, `medium`, `high`, `xhigh`, `max` Then không có lỗi; khi không có `effort`, hoặc `effort` là `turbo`, Then có đúng một lỗi nêu tên agent. Ca `opus` (thiếu, `medium`, `high` hợp lệ; `low` không hợp lệ) và `haiku` giữ kết quả cũ.
- [ ] **AC1.2** — Given mọi agent nguồn trong `plugins/*/agents/` When chạy `node test/validate.mjs --only conventions` và `--only model-session-routing` Then xanh: mọi agent `sonnet` khai `effort` hợp lệ, `engineering-spec-analyst` vẫn `haiku` không `effort`.
- [ ] **AC2.1** — Given nhánh xong Then có `docs/decisions/0013-explicit-agent-effort.md` với Trạng thái, Bối cảnh, các phương án, Quyết định, Hệ quả; nêu rõ phần nào của ADR-0002 bị thay (chỉ quyết định effort, không đụng quyết định model và xoay phiên) và dẫn chiếu số đo của AC4.1; `docs/decisions/0002-model-and-session-routing.md` có thêm đúng một dòng "phần effort được thay bởi ADR-0013" và không đổi nội dung khác.
- [ ] **AC3.1** — Given `core/skills/plan-execution/references/model-routing.md` Then không còn câu nói `sonnet` mặc định là `high` như chính sách; có câu nói mỗi agent khai `effort` tường minh, `high` là giá trị hiện giữ ở agent chưa được đo, kèm dẫn chiếu ADR-0013; `node test/validate.mjs --only model-facts` xanh.
- [ ] **AC3.2** — Given `docs/specs/projection/spec.md` Then R2 mô tả quy tắc mới (`sonnet` phải khai `effort` hợp lệ) và Nguồn thêm request này (đổi).
- [ ] **AC4.1** — Given thí nghiệm theo `design.md` When xong Then `report.md` ghi cho mỗi agent được đo và mỗi mức `effort`: số lượt, điểm (số lỗi gài sẵn tìm đúng, số cảnh báo sai), token mỗi lượt (lấy từ `subagent_tokens` của kết quả gọi agent), cách đặt `effort` lúc gọi, và kết luận theo ngưỡng của mục Yêu cầu; nhãn [Inference] cho mọi khẳng định về hành vi của model, [Unverified] cho việc tham số `effort` lúc gọi có thật sự đổi mức suy nghĩ (không quan sát được trực tiếp).
- [ ] **AC4.2** — Given kết luận của AC4.1 When xong Then `effort` trong frontmatter chỉ đổi ở agent đạt ngưỡng, đổi sang `medium`; mọi agent khác giữ `high`; danh sách agent đổi và số bump plugin tương ứng ghi ở `report.md`. Không agent nào đạt ngưỡng thì không đổi frontmatter nào (kết quả hợp lệ).
- [ ] **AC5.1** — Given nhánh xong When `node cli/lib/versions.mjs` Then "versions lock khớp build" sau bump đúng plugin đã đổi (`core` vì `model-routing.md`; thêm plugin có agent đổi ở AC4.2) và `node scripts/floor-score.mjs --json` cho cùng số với master `f17c14da` ở cả sáu thành phần và tổng (floor không đo frontmatter `effort`; `calc: 45547 - 0 = 45547`); `npm test` thoát 0, kể cả pin `31-workflow-self-sufficient` đã đổi theo agent nào được đổi ở AC4.2.

## Ngoài phạm vi

- Đổi model của agent (sonnet/haiku), đổi dòng `opus` của bảng routing hay `AGENTS.md`.
- Hạ `effort` ở 13 agent ngoài ba agent được đo, hoặc đặt biến môi trường `CLAUDE_CODE_SUBAGENT_EFFORT`.
- Đổi `effort` của phiên chính hoặc của skill (`brainstorming` có `effort: high` ở frontmatter skill; không thuộc request này).
- `agent.template.md` giữ `effort: high` làm ví dụ.
- Agent Codex (không nhận effort từ giá trị này).

## Kiểm thử

Viết test: mở rộng bảng ca của `checkAgentModel` trong `test/contract/40-conventions.contract.mjs` (một ca tham số hoá, ID `AC1.1` trong tên), và sửa pin `test/content/20-model-session-routing.pin.mjs` (AC1.2). Viết trước, chạy đỏ trước khi sửa validator. Thí nghiệm AC4 chạy bằng agent thật, kết quả đi vào `report.md`, không phải test tự động. Phần còn lại kiểm bằng lệnh hiện có.
