# Agent khai effort tường minh, không ép `high` Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** validator yêu cầu agent `sonnet` khai `effort` hợp lệ thay vì ép `high`; thí nghiệm A/B `medium` và `high` trên ba agent backend; chỉ agent đạt ngưỡng đổi sang `medium`; ADR-0013 thay phần effort của ADR-0002.
**Architecture:** Task 1 đổi validator và test (TDD). Task 2 dựng fixture, script chấm và đáp án ngoài repo. Task 3 chạy 18 lượt agent thật và chấm. Task 4 ghi ADR, tài liệu, spec, áp kết luận vào frontmatter và pin, bump. Task 5 báo cáo.
**Tech Stack:** Node ESM, contract `test/contract/40-conventions.contract.mjs`, pin `test/content/*.pin.mjs`, Java 21 + Maven 3.9.9 chạy `-o` với JUnit Jupiter 5.10.2.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `cli/lib/conventions.mjs` | `checkAgentModel`: `sonnet` phải khai `effort` hợp lệ; sửa chú thích đầu hàm | Task 1 |
| `test/contract/40-conventions.contract.mjs` | bảng ca `checkAgentModel` (AC1.1) | Task 1 |
| `test/content/20-model-session-routing.pin.mjs` | điều kiện agent `sonnet` có `effort` hợp lệ (AC1.2) | Task 1 |
| `docs/requests/2026-12-23-effort-explicit/experiment/` | fixture ba agent, `score.mjs`, kết quả thô, đáp án sau khi chạy | Task 2, Task 3 |
| `docs/decisions/0013-explicit-agent-effort.md` | ADR mới | Task 4 |
| `docs/decisions/0002-model-and-session-routing.md` | một dòng trỏ sang ADR-0013 | Task 4 |
| `core/skills/plan-execution/references/model-routing.md` | câu về mặc định effort theo quy tắc mới | Task 4 |
| `docs/specs/projection/spec.md` | R2 đổi theo validator; Nguồn; Lịch sử | Task 4 |
| `plugins/backend/agents/<agent>.md` | dòng `effort:` của agent đạt ngưỡng | Task 4 |
| `test/content/31-workflow-self-sufficient.pin.mjs` | pin effort `backend-reviewer`, chỉ khi agent này đổi | Task 4 |
| `core/.manifest.json`, `plugins/backend/.manifest.json`, `_versions.lock.json` | bump và khoá theo build | Task 4 |
| `docs/requests/2026-12-23-effort-explicit/report.md` | số đo, bằng chứng AC, điều chưa kiểm | Task 5 |
| `docs/requests/2026-12-22-claude56-instructions/assessment.md` | ghi kết quả P2 | Task 5 |

## Global Constraints
- Quy tắc validator, nguyên văn từ design: nhánh `sonnet` (alias hoặc `claude-sonnet-*`) trả lỗi `<id>: model sonnet cần khai effort (low/medium/high/xhigh/max)` khi `effort` không thuộc tập; `effort` ngoài tập đã bị lỗi "không hợp lệ" ở đầu hàm (một lỗi mỗi agent). Nhánh `opus` (thiếu, `medium` hoặc `high`) và `haiku` (tuỳ chọn) giữ nguyên.
- Không đổi `AGENTS.md`, `core/agents/AGENTS.template.md`, dòng `opus` của bảng routing; floor không đổi (`calc: 45547 - 0 = 45547`, kiểm bằng `node scripts/floor-score.mjs --json` so với khoá trên master `f17c14da`).
- Thí nghiệm theo design, nguyên văn các ràng buộc: ba agent `backend:backend-reviewer`, `backend:backend-test-writer`, `backend:backend-implementer`; mỗi agent hai mức `medium` và `high`, ba lượt mỗi mức, xen kẽ M, H, M, H, M, H; `effort` đặt bằng tham số lúc gọi ở cả hai nhánh; cùng prompt, cùng fixture; mỗi lượt test-writer và implementer chạy trong bản sao riêng dưới `docs/requests/2026-12-23-effort-explicit/experiment/runs/<id>/` (không commit, xoá sau khi chấm); mọi lệnh Maven chạy `-o`, chỉ dùng JUnit Jupiter 5.10.2, không tải gói nào; không `npx`.
- Đáp án (id lỗi, `file:line`, loại, mức của reviewer), 6 bản đột biến, 8 test ẩn, bản hiện thực và bộ test tham chiếu nằm trong thư mục tạm ngoài repo (thư mục tạm của phiên) cho tới khi cả 18 lượt xong; `requirement.md` và `design.md` không liệt kê loại lỗi gài sẵn nào; fixture không có comment lộ lỗi.
- Ngưỡng nhận `medium` áp riêng từng agent: trung bình điểm chính của `medium` không thấp hơn của `high`, điểm thấp nhất của `medium` không thấp hơn điểm thấp nhất của `high`, và trung bình token của `medium` thấp hơn. Điểm chính: reviewer là số lỗi gài sẵn trùng loại trong ±3 dòng; test-writer là số đột biến bị bắt (0 nếu test đỏ trên bản gốc); implementer là số test ẩn qua (0 nếu không biên dịch được). Token lấy từ `subagent_tokens` của kết quả gọi. Reviewer chấm mù bằng một subagent riêng (nhận đáp án và file kết quả đã bỏ nhãn nhánh, id ngẫu nhiên; session chính giữ bảng id → nhánh); test-writer và implementer chấm bằng script.
- Nhãn trong mọi văn bản: [Inference] cho khẳng định về hành vi model và chi phí; [Unverified] cho việc tham số `effort` lúc gọi có đổi mức suy nghĩ thật hay không.
- Frontmatter agent đổi đúng một dòng `effort:` và chỉ ở agent đạt ngưỡng (`medium`); mọi agent khác giữ `high`. Không agent nào đạt ngưỡng thì không đổi frontmatter, pin 31 và `backend` manifest.
- Version gate: bump `core` (vì `model-routing.md`) và `backend` (chỉ khi một agent backend đổi) một lần mỗi nhánh, `npm run build`, `node cli/lib/versions.mjs --lock`, kiểm `node cli/lib/versions.mjs` báo "versions lock khớp build". `build/` có thể cũ: chạy `npm run build` trước khi kiểm.
- Lần chạy toàn bộ test để dành cho bước kết thúc nhánh; trong task chỉ chạy test hẹp (`node test/validate.mjs --only <nhóm>`).
- Đường cơ sở test: master `f17c14da` cho `npm test` exit 0 (14.556 pass, 0 fail); không chạy lại ở đầu.
- Lệnh kiểm lấy theo `CLAUDE.md` mục Commands [giả định: repo chưa có `project-knowledge/quality-bar.md`].
- `check-request.mjs` còn W7 cho AC2.1, AC3.1, AC3.2, AC4.1, AC4.2, AC5.1 (kiểm bằng lệnh hoặc báo cáo, không có test nhắc ID): không thêm test chỉ để tắt cảnh báo; W13 hết khi R2 của `projection` đổi.
- ADR-0013: Status ghi theo quyết định G1 ngày 2026-12-23 của người dùng (duyệt B) và số đo của AC4.1; ADR-0002 chỉ thêm một dòng ở phần quyết định effort, không sửa nội dung khác.

## Review Focus
- Validator: ca `sonnet` với `low`, `medium`, `high`, `xhigh`, `max` hợp lệ; thiếu `effort` và `turbo` đúng một lỗi; ca `opus`, `haiku` và `inherit` không đổi kết quả.
- Pin 20 và pin 31: pin 31 chỉ đổi khi `backend-reviewer` đổi, `frontend-reviewer` vẫn bị khoá `high`.
- Thí nghiệm: không rò đáp án qua tài liệu request hay fixture; hai nhánh giống nhau mọi thứ trừ mức `effort`; chấm reviewer thật sự mù; test-writer chấm 0 khi test đỏ trên bản gốc.
- Kết luận khớp số liệu và ngưỡng, không đổi agent nào ngoài danh sách đạt; câu [Inference]/[Unverified] không nói quá nguồn.
- ADR-0013 nêu đúng phần bị thay của ADR-0002 (chỉ effort), không đụng quyết định model và xoay phiên.

### Task 1: Validator `sonnet` khai effort tường minh, test và pin
Ca của `checkAgentModel` (AC1.1) và pin 20 (AC1.2) đổi trước, chạy đỏ trước khi sửa validator.
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.1, AC1.2
**Ước lượng:** 30 phút
**Files:**
- Modify: `cli/lib/conventions.mjs`
- Modify: `test/content/20-model-session-routing.pin.mjs`
- Test: `test/contract/40-conventions.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `checkAgentModel(agent)` (đã xuất từ `cli/lib/conventions.mjs`) trả lỗi cho `sonnet` chỉ khi `effort` thiếu hoặc ngoài tập `EFFORTS`

- [ ] **Step 1:** Trong bảng ca của `test/contract/40-conventions.contract.mjs` (khoảng dòng 366–382): đổi `a-sonnet-medium` thành hợp lệ, thêm ca `sonnet` với `low`, `xhigh`, `max` hợp lệ, giữ ca thiếu `effort` của `sonnet` và `claude-sonnet-5-5` là lỗi, thêm ca `turbo` của `sonnet` là lỗi; tên ca nêu `AC1.1`. Đổi điều kiện ở `test/content/20-model-session-routing.pin.mjs:19-24` thành "agent `sonnet` có `effort` thuộc tập hợp lệ"; spec-analyst vẫn `haiku` không `effort`; thông điệp nêu `AC1.2`. Chạy `node test/validate.mjs --only conventions`; kết quả mong đợi: đỏ (validator còn ép `high`).
- [ ] **Step 2:** Sửa nhánh `sonnet` của `checkAgentModel` và chú thích phía trên hàm trong `cli/lib/conventions.mjs` theo Global Constraints; chạy `node test/validate.mjs --only conventions`, `--only model-session-routing` và `--only model-facts`; kết quả mong đợi: xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`, header `feat(validate): require explicit effort on sonnet agents instead of forcing high`.

### Task 2: Fixture, script chấm và đáp án ngoài repo
**Kind:** TOOLING
**TDD:** không — chuẩn bị thí nghiệm, kiểm bằng bộ tham chiếu chạy qua script chấm
**Phủ AC:** AC4.1
**Ước lượng:** 90 phút
**Files:**
- Create: `docs/requests/2026-12-23-effort-explicit/experiment/fixture-review/` (module Java nhỏ cho reviewer)
- Create: `docs/requests/2026-12-23-effort-explicit/experiment/fixture-testwriter/` (dự án Maven, lớp nghiệp vụ chưa có test, ghi chú dự án ngắn)
- Create: `docs/requests/2026-12-23-effort-explicit/experiment/fixture-implementer/` (dự án Maven, spec ngắn, khung interface/port, ghi chú dự án ngắn)
- Create: `docs/requests/2026-12-23-effort-explicit/experiment/score.mjs`

**Interfaces:**
- Consumes: không có
- Produces: ba thư mục fixture; `score.mjs` với hai chế độ `mutants <bản-sao> <thư-mục-đột-biến>` và `hidden <bản-sao> <thư-mục-test-ẩn>` in một dòng JSON `{ok, score, detail}`; thư mục tạm ngoài repo chứa đáp án reviewer, 6 bản đột biến, 8 test ẩn, bản hiện thực và bộ test tham chiếu

- [ ] **Step 1:** Tạo thư mục tạm ngoài repo (thư mục tạm của phiên) và ghi đường dẫn vào ledger bằng một dòng `Ruling:` (không ghi vào file trong repo).
- [ ] **Step 2:** Viết `fixture-review`: một service và một repository Java (khoảng 100–150 dòng), 6 lỗi gài sẵn ở các mức severity khác nhau và 2 đoạn mồi trông đáng ngờ nhưng đúng; không comment lộ lỗi; đáp án (id, `file:line`, loại, mức) ghi vào thư mục tạm.
- [ ] **Step 3:** Viết `fixture-testwriter` (`pom.xml` với JUnit Jupiter 5.10.2, một lớp nghiệp vụ có Javadoc mô tả hành vi, không test, ghi chú dự án ngắn) và 6 bản đột biến của lớp đó trong thư mục tạm, mỗi bản đổi đúng một hành vi; viết bộ test tham chiếu trong thư mục tạm.
- [ ] **Step 4:** Viết `fixture-implementer` (`pom.xml`, spec ngắn, khung interface và port của một use-case, ghi chú dự án ngắn), 8 test ẩn và một bản hiện thực tham chiếu trong thư mục tạm.
- [ ] **Step 5:** Viết `score.mjs` theo Interfaces: chế độ `mutants` kiểm test xanh trên bản gốc (đỏ thì `score` 0) rồi đếm số đột biến mà `mvn -o -q test` thoát khác 0; chế độ `hidden` chép test ẩn vào bản sao, biên dịch (không được thì `score` 0) và đếm test qua; mọi lệnh Maven chạy `-o`; đường dẫn đáp án chỉ nhận qua tham số.
- [ ] **Step 6:** Kiểm chuỗi chấm bằng bộ tham chiếu: chép bộ test tham chiếu vào một bản sao tạm của `fixture-testwriter`, chạy `node docs/requests/2026-12-23-effort-explicit/experiment/score.mjs mutants <bản-sao> <thư-mục-đột-biến>`; kết quả mong đợi: `score` 6 trên 6. Chép bản hiện thực tham chiếu vào một bản sao tạm của `fixture-implementer`, chạy chế độ `hidden`; kết quả mong đợi: 8 trên 8. Xoá các bản sao tạm.
- [ ] **Step 7:** Commit qua `core:git-workflow`, header `test(effort): add fixtures and scoring script for effort A/B`.

### Task 3: Chạy 18 lượt và chấm
**Kind:** TOOLING
**TDD:** không — thí nghiệm bằng agent thật, kết quả vào `results.json`
**Phủ AC:** AC4.1
**Ước lượng:** 150 phút
**Files:**
- Create: `docs/requests/2026-12-23-effort-explicit/experiment/results.json`
- Create: `docs/requests/2026-12-23-effort-explicit/experiment/answer-key.md`

**Interfaces:**
- Consumes: fixture và `score.mjs` của Task 2
- Produces: `results.json` gồm mỗi lượt `{agent, arm, run, score, tokens, durationMs}` và kết luận ngưỡng mỗi agent; `answer-key.md` chép đáp án reviewer sau khi chạy xong

- [ ] **Step 1:** Với từng agent, chạy ba cặp theo thứ tự M, H, M, H, M, H (hai lượt của một cặp được chạy song song trong cùng một lời gọi): gọi qua công cụ Agent với `subagent_type` của agent, tham số `effort` đặt `medium` hoặc `high`, cùng prompt cho cả hai nhánh. Reviewer: review chỉ đọc `fixture-review`, báo finding có severity và `file:line`. Test-writer: bản sao riêng của `fixture-testwriter`, viết test JUnit cho lớp nghiệp vụ. Implementer: bản sao riêng của `fixture-implementer`, hiện thực use-case theo spec. Ghi token (`subagent_tokens`) và `duration_ms` của mỗi kết quả.
- [ ] **Step 2:** Chấm test-writer và implementer bằng `score.mjs` (đường dẫn thư mục chấm truyền qua tham số). Lưu kết quả reviewer vào file tạm với id ngẫu nhiên, giữ bảng id → nhánh riêng, giao một subagent chấm mới (`sonnet`, context sạch) kèm đáp án; chỉ đưa file đã bỏ nhãn nhánh, tên agent, thứ tự chạy và số token. Ghép điểm với bảng id.
- [ ] **Step 3:** Áp ngưỡng cho từng agent, ghi `results.json` (kể cả điểm, token, thời gian từng lượt) và chép đáp án vào `answer-key.md`; xoá các thư mục `runs/<id>/` và file tạm. Kết quả "không agent nào đạt ngưỡng" hợp lệ.
- [ ] **Step 4:** Commit qua `core:git-workflow`, header `docs(requests): record effort A/B results for effort-explicit`.

### Task 4: ADR-0013, tài liệu, spec, áp kết luận vào frontmatter và pin, bump
**Kind:** TOOLING
**TDD:** không — tài liệu và áp kết luận; kiểm bằng contract hiện có và lệnh phiên bản
**Phủ AC:** AC2.1, AC3.1, AC3.2, AC4.2, AC5.1
**Ước lượng:** 60 phút
**Files:**
- Create: `docs/decisions/0013-explicit-agent-effort.md`
- Modify: `docs/decisions/0002-model-and-session-routing.md`
- Modify: `core/skills/plan-execution/references/model-routing.md`
- Modify: `docs/specs/projection/spec.md`
- Modify: `plugins/backend/agents/backend-reviewer.md`
- Modify: `plugins/backend/agents/backend-test-writer.md`
- Modify: `plugins/backend/agents/backend-implementer.md`
- Modify: `test/content/31-workflow-self-sufficient.pin.mjs`
- Modify: `core/.manifest.json`
- Modify: `plugins/backend/.manifest.json`
- Modify: `_versions.lock.json`

**Interfaces:**
- Consumes: `results.json` và kết luận ngưỡng của Task 3
- Produces: không có

- [ ] **Step 1:** Viết ADR-0013 theo mẫu của `docs/decisions/` (Bối cảnh, phương án đã cân nhắc gồm giữ ép `high`, khai tường minh và đo theo agent, bỏ trường `effort`; Quyết định; Hệ quả), dẫn chiếu `results.json`, nêu phần bị thay của ADR-0002 (chỉ quyết định effort). Thêm đúng một dòng vào phần quyết định effort của ADR-0002 trỏ sang ADR-0013.
- [ ] **Step 2:** Sửa `model-routing.md` dòng 25 và mục 2 (dòng 30–32): mỗi agent khai `effort` tường minh, `high` là giá trị hiện giữ ở agent chưa được đo hoặc chưa đạt ngưỡng, dẫn chiếu ADR-0013; giữ nguyên bảng và dòng `opus`. Sửa R2 của `docs/specs/projection/spec.md` theo validator mới, thêm request này vào Nguồn (đổi) và một hàng vào bảng Lịch sử.
- [ ] **Step 3:** Theo kết luận ngưỡng của Task 3: với mỗi agent đạt ngưỡng đổi đúng dòng `effort: high` thành `effort: medium`; nếu `backend-reviewer` đổi thì sửa regex `^effort: high$` của `backend-reviewer` trong `test/content/31-workflow-self-sufficient.pin.mjs:481` cho khớp (`frontend-reviewer` giữ `high`). Không agent nào đạt thì bỏ qua bước này và không đụng `backend`.
- [ ] **Step 4:** Bump `core` (và `backend` nếu bước 3 có đổi) trong `.manifest.json`; `npm run build`; `node cli/lib/versions.mjs --lock`; `node cli/lib/versions.mjs` báo "versions lock khớp build"; `node scripts/floor-score.mjs --json` cho cùng số với khoá trên master; `node test/validate.mjs --only conventions`, `--only model-session-routing`, `--only model-facts`, `--only workflow-self-sufficient` xanh.
- [ ] **Step 5:** Commit qua `core:git-workflow`, header `feat(agents): apply measured effort levels and record ADR-0013`.

### Task 5: Báo cáo và ghi chú assessment
**Kind:** DOCS
**TDD:** không — chỉ tài liệu
**Phủ AC:** AC4.1, AC5.1
**Ước lượng:** 30 phút
**Files:**
- Create: `docs/requests/2026-12-23-effort-explicit/report.md`
- Modify: `docs/requests/2026-12-22-claude56-instructions/assessment.md`

**Interfaces:**
- Consumes: `results.json`, ADR-0013 và số đo của Task 4
- Produces: không có

- [ ] **Step 1:** Viết `report.md` (tiếng Việt có dấu): bảng AC → bằng chứng; bảng số liệu 18 lượt theo agent và mức (điểm, token, thời gian) và kết luận ngưỡng từng agent; danh sách agent đổi và bump; điều chưa kiểm ([Unverified] tham số `effort` lúc gọi đổi mức suy nghĩ thật hay không, [Inference] cỡ mẫu nhỏ, kết luận chỉ cho fixture này); ghi rằng lần chạy toàn bộ test để dành cho bước kết thúc nhánh và chưa chạy lúc viết (AC5.1 ở trạng thái chưa kiểm); phần merge với P8, P9, P10 (khoá `_versions.lock.json` xung đột, bump lại từ số của master) và rút lui.
- [ ] **Step 2:** Thêm vào mục P2 của `assessment.md` một ghi chú ngắn: kết quả, agent nào đổi, và nhãn [Unverified]/[Inference].
- [ ] **Step 3:** Commit qua `core:git-workflow`, header `docs(requests): add report for effort-explicit`.
