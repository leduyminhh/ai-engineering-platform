# Chuẩn hoá chuỗi đầu vào trong AC Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** thêm nhóm thứ 6 "chuẩn hoá chuỗi đầu vào" vào "Rà ca biên" và buộc spec-writing chốt nó trong AC.
**Architecture:** một nguồn câu hỏi (`clarify-core.md`), hai điểm bám phía spec (`elicitation.md`, `checklist.md`), một dòng ở template `requirement`; pin test, spec sống R17 và grader eval đồng bộ "6 nhóm".
**Tech Stack:** Markdown, test `node test/validate.mjs`, không code runtime.
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/brainstorming/references/clarify-core.md` | nhóm 6 và điều kiện kích hoạt mới | Task 1 |
| `test/content/38-scope-discipline.pin.mjs` | ghim nhóm 6, `elicitation.md`, `checklist.md`, template | Task 1, Task 2 |
| `plugins/engineering/skills/engineering-spec-writing/references/elicitation.md` | dòng nhắc ở nhóm 4 | Task 2 |
| `plugins/engineering/skills/engineering-spec-writing/references/checklist.md` | mục chặn | Task 2 |
| `core/skills/artifact-templates/references/requirement.template.md` | dòng hướng dẫn AC | Task 2 |
| `docs/specs/workflows/spec.md` | R17 và bảng lịch sử | Task 3 |
| `evals/core/brainstorm-reads-code-first/graders/edge-cases-with-defaults.md` | "6 nhóm" | Task 3 |
| `CHANGELOG.md` | một dòng `[Unreleased]` | Task 3 |
| `core/.manifest.json`, `plugins/{engineering,backend,frontend}/.manifest.json`, `plugins/_versions.lock.json` | bump và lock | Task 4 |

## Global Constraints
- Lời văn chép đúng khối trong mục "Thiết kế" của `design.md`; chỉnh cho gọn được nhưng giữ đủ ý và các câu mà pin test hiện có khớp (`mặc định khuyến nghị … \`file:line\``, `code đã trả lời … không hỏi`, `[giả định]** kèm cơ sở`, `nhóm không áp dụng … bỏ qua`).
- Không đổi `description` của skill nào; không đụng `test/routing/rank1.lock.json`.
- Không đưa tên request hay đường dẫn máy của project nguồn vào file nào.
- Tiếng Việt có dấu, UTF-8 không BOM, LF. Một lệnh Bash mỗi lần gọi, không `&&`.
- Commit từng task qua skill `core:git-workflow`, không Co-Authored-By, không attribution; không push, không merge.
## Review Focus
- Mục "Rà ca biên" vẫn nguyên văn các câu pin test hiện có và không thêm câu thứ 5 vào thẻ đầu.
- "6 nhóm" khớp ở `clarify-core.md`, pin test, R17 và grader; không còn "5 nhóm" nào của mục này (file lịch sử `docs/requests/2026-11-02-*` và `robustness-checklist` là chuyện khác, không sửa).
- Pin test mới đỏ khi xoá nhóm 6 hoặc một ca con (kiểm bằng cách thử xoá tạm).

### Task 1: nhóm 6 trong clarify-core
**Kind:** DOCS
**TDD:** không — nội dung tài liệu; pin test viết trước để thấy đỏ
**Phủ AC:** AC1.1, AC1.2, AC1.3
**Files:**
- Modify: `core/skills/brainstorming/references/clarify-core.md`
- Test: `test/content/38-scope-discipline.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: nhóm tên "chuẩn hoá chuỗi đầu vào" và bốn ca con trong mục "Rà ca biên", mà Task 2 và Task 3 trỏ tới

- [ ] **Step 1:** Trong pin test, thêm `'chuẩn hoá chuỗi đầu vào'` vào mảng nhóm của vòng `for (const g of [...])`, thêm kiểm bốn ca con (`cắt khoảng trắng`, `thiếu khoá`, `đơn vị đếm độ dài`, `hoa/thường`) trong `RB`, kiểm câu mở nêu trường chuỗi do bên ngoài nhập và `6 nhóm`, và kiểm `không thêm câu thứ 5`. Chạy `node test/validate.mjs --build --only scope-discipline`, thấy đỏ.
- [ ] **Step 2:** Sửa `clarify-core.md` theo khối 1 của mục "Thiết kế": câu mở mới (6 nhóm, kích hoạt chuỗi ở biên, "danh sách cố định; thêm nhóm chỉ khi có bằng chứng xuyên nhiều domain"), đoạn bốn ca con và mặc định tham khảo đặt sau ba nhánh, trước "Dạng dẫn". Chạy lại lệnh ở Step 1, thấy xanh (cả các pin cũ của mục).
- [ ] **Step 3:** Commit `docs(brainstorming): add input-string normalization group to edge-case review`.

### Task 2: phía spec-writing và template
**Kind:** DOCS
**TDD:** không — nội dung tài liệu
**Phủ AC:** AC2.1, AC2.2, AC2.3
**Files:**
- Modify: `plugins/engineering/skills/engineering-spec-writing/references/elicitation.md`
- Modify: `plugins/engineering/skills/engineering-spec-writing/references/checklist.md`
- Modify: `core/skills/artifact-templates/references/requirement.template.md`
- Test: `test/content/38-scope-discipline.pin.mjs`

**Interfaces:**
- Consumes: tên nhóm "chuẩn hoá chuỗi đầu vào" của Task 1
- Produces: không có

- [ ] **Step 1:** Trong pin test, thêm kiểm: `elicitation.md` nêu "chuẩn hoá chuỗi đầu vào" và trỏ `clarify-core.md`; `checklist.md` có mục "Chuẩn hoá chuỗi đầu vào" kèm `N/A`; `requirement.template.md` có dòng hướng dẫn chuỗi ở biên. Chạy `node test/validate.mjs --build --only scope-discipline`, thấy đỏ.
- [ ] **Step 2:** Thêm dòng ở nhóm 4 của `elicitation.md` (khối 2), mục chặn ở "Chất lượng nội dung" của `checklist.md` (khối 3), dòng hướng dẫn ở `requirement.template.md` (khối 4). Chạy lại lệnh ở Step 1, thấy xanh.
- [ ] **Step 3:** Chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-11-12-ac-input-normalization/`; không còn WARN mới do request này (W11/W9 của năng lực chỉ khai `đổi` R17 không áp dụng).
- [ ] **Step 4:** Commit `docs(spec-writing): require string normalization decisions in AC`.

### Task 3: spec sống, grader và CHANGELOG
**Kind:** DOCS
**TDD:** không — nội dung tài liệu
**Phủ AC:** AC3.1, AC4.2
**Files:**
- Modify: `docs/specs/workflows/spec.md`
- Modify: `evals/core/brainstorm-reads-code-first/graders/edge-cases-with-defaults.md`
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: lời văn nhóm 6 của Task 1
- Produces: không có

- [ ] **Step 1:** Sửa R17 (a) trong `docs/specs/workflows/spec.md`: "5 nhóm cố định" thành "6 nhóm cố định", thêm điều kiện kích hoạt trường chuỗi ở biên và nhóm chuẩn hoá chuỗi (bốn ca con), thêm vào dòng Nguồn `[2026-11-12-ac-input-normalization](../../requests/2026-11-12-ac-input-normalization/design.md) (đổi: nhóm thứ 6 chuẩn hoá chuỗi đầu vào)` và `test/content/38-scope-discipline.pin.mjs` đã có sẵn; thêm hàng `| 2026-12-08 | [2026-11-12-ac-input-normalization](../../requests/2026-11-12-ac-input-normalization/design.md) | workflows/R17 | đổi |` vào cuối bảng lịch sử, giữ thứ tự ngày.
- [ ] **Step 2:** Sửa grader: "theo 5 nhóm" thành "theo các nhóm áp dụng trong 6 nhóm", thêm vế "(nhóm chuẩn hoá chuỗi đầu vào không áp dụng cho case này)"; không đổi điều kiện PASS/FAIL.
- [ ] **Step 3:** Thêm một dòng vào `[Unreleased]` → `### Added` của `CHANGELOG.md`, cùng giọng các dòng quanh nó (nhóm 6 của "Rà ca biên", mục chặn của checklist, template; ghi phiên bản core/engineering sau Task 4).
- [ ] **Step 4:** `grep -rn "5 nhóm" core plugins docs/specs evals` rồi đọc từng dòng: chỉ còn các chỗ không thuộc mục "Rà ca biên" (`robustness-checklist`). Tìm tên request và đường dẫn máy của project nguồn trên file đã sửa, không có.
- [ ] **Step 5:** Commit `docs(specs): update R17 for six edge-case groups`.

### Task 4: bump, build, lock, kiểm
**Kind:** TOOLING
**TDD:** không — chỉ chạy lệnh và bump version
**Phủ AC:** AC4.1
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: nội dung đã chốt của Task 1–3
- Produces: không có

- [ ] **Step 1:** Bump `core` 1.43.3 → 1.43.4, `engineering` 2.19.0 → 2.19.1, và `backend` 1.18.2 → 1.18.3, `frontend` 1.18.11 → 1.18.12 (hai plugin này chép template `requirement` vào `_TEMPLATE` của init; `versions.mjs --lock` báo khi quên).
- [ ] **Step 2:** Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`.
- [ ] **Step 3:** Điền số phiên bản vào dòng CHANGELOG của Task 3.
- [ ] **Step 4:** Chạy `npm test`; ca `P4e AC1.3` ở `test/contract/94-permission-modes.contract.mjs` có thể đỏ sẵn do `aip-gate.json` của máy, báo riêng nếu vẫn đỏ; mọi ca khác phải xanh. Chạy `node scripts/routing-score.mjs`: không dưới ngưỡng ở `test/routing/rank1.lock.json`; không dùng `--lock`.
- [ ] **Step 5:** Commit `chore(release): bump core and engineering for input normalization`.
