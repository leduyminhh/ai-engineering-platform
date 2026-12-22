# Chọn kiểm thử theo phía Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Chọn cách kiểm thử riêng cho backend và frontend, hỏi ở thẻ duyệt spec và thẻ duyệt plan, và không để phía nào plan đụng tới mà thiếu lựa chọn khi thực thi.
**Architecture:** Thêm hai header theo phía; script tính chế độ theo kind của từng task; quy tắc hỏi nằm ở hàng "Gate Kiểm thử" của `ask-user.md`.
**Tech Stack:** Node.js 20, ESM thuần, không dependency.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `test/content/73-test-gate-side.pin.mjs` | Test của request (mới) | 1–6 |
| `core/skills/plan-execution/scripts/task-brief.mjs` | Đọc header, chế độ theo kind | 1 |
| `core/skills/plan-execution/scripts/ledger.mjs`, `result-check.mjs` | Dùng chế độ theo kind | 1 |
| `core/skills/artifact-templates/scripts/check-request.mjs` | W30, W31, W7–W9 theo task | 2 |
| `core/skills/artifact-templates/references/plan.template.md`, `template-index.md` | Khung header và mô tả cảnh báo | 2 |
| `core/skills/plan-execution/SKILL.md`, `references/ask-user.md`, `startup-details.md`, `quality-bar-setup.md` | Hỏi ai, hỏi lúc nào | 3 |
| `core/skills/plan-execution/references/task-loop.md`, `task-size.md`, `inline.md`, `kinds.md`, `prompts/implementer.md`, `prompts/final-review.md` | Vòng task theo chế độ từng task | 4 |
| `workflows/feature/WORKFLOW.md`, `references/clarify.md`, `references/task-loop.md` | Chuyển câu hỏi sang G1 | 5 |
| `plugins/engineering/skills/engineering-plan-writing/` (`SKILL.md`, `references/plan-structure.md`, `self-review.md`), `engineering-spec-writing/references/spec-structure.md` | Viết plan và spec theo phía | 6 |
| `test/content/63-tdd-gate.pin.mjs` | Sửa pin cũ theo quy tắc mới | 3, 5 |
| `README.md`, `README_VI.md`, `.manifest.json` của 4 đơn vị, `plugins/_versions.lock.json` | Tài liệu và version | 7 |

## Global Constraints

- Khoá header: `**Kiểm thử:**`, `**Kiểm thử BE:**`, `**Kiểm thử FE:**`. Giá trị: `TDD` hoặc `không viết test — <lý do>`.
- Phía: BE = `BE`, `DB`, `CT`; FE = `FE-UI`, `FE-INT`, `E2E`; còn lại không thuộc phía nào.
- Plan chỉ có dòng chung hoặc không header cho đầu ra như trước thay đổi.
- Dòng `**Kiểm thử:** không viết test` trong brief giữ nguyên chữ.
- Hai skill script không import nhau.
- Không đổi `description` của skill, workflow; không đổi `workflow-bugfix`.
- `SKILL.md` build không quá 12.000 ký tự: `plan-execution` còn 37, `workflow-feature` còn 6; không sửa `SKILL.md` của `engineering-spec-writing`.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF; reference dài hơn 100 dòng giữ `## Mục lục` khớp H2.
- Commit qua `core:git-workflow`, không `Co-Authored-By`; một lệnh Bash mỗi call.

## Review Focus

- Plan part thiếu dòng theo phía trong khi plan gốc có: task 6 pin câu "chép vào plan part".
- Header theo phía giá trị sai, dòng chung hợp lệ: vector ở task 1 và 2.
- Task thiếu `**Kind:**` hoặc kind lạ: vector ở task 1.
- AC được phủ bởi cả task viết test và task không viết test vẫn phải bị W7 khi thiếu test: ca ở task 2.
- Câu mới mâu thuẫn câu cũ "plan không viết test" còn sót: task 4 và 6 grep cụm đó.

### Task 1: Chế độ kiểm thử theo kind trong script plan-execution
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 8'
**Phủ AC:** AC1.1, AC1.2, AC1.3
**Files:**
- Modify: `core/skills/plan-execution/scripts/task-brief.mjs`
- Modify: `core/skills/plan-execution/scripts/ledger.mjs`
- Modify: `core/skills/plan-execution/scripts/result-check.mjs`
- Test: `test/content/73-test-gate-side.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `headerModes(planText)` trả `{ all, BE, FE }` (mỗi giá trị `'TDD'`, `'không viết test'` hoặc `undefined`); `testMode(planText, kind)`; `effectiveTdd(taskText, mode)` không đổi chữ ký.

- [ ] **Step 1:** Viết vector tham số hoá: `AC1.1` 8 kind × các tổ hợp header (chỉ BE, chỉ FE, cả hai, kèm dòng chung, giá trị sai); `AC1.2` brief của plan chỉ có dòng chung hoặc không header giống hiện nay; `AC1.3` BE `TDD` / FE không test qua `task-brief`, `ledger`, `result-check`.
- [ ] **Step 2:** `node test/validate.mjs --only test-gate-side` → đỏ vì assertion.
- [ ] **Step 3:** Hiện thực theo mục A của design.
- [ ] **Step 4:** Chạy lại lệnh trên, rồi `--only tdd-gate`, `--only result-check`, `--only request-parts`, `--only superpowers-gap` → xanh.
- [ ] **Step 5:** Commit test đỏ rồi commit code.

### Task 2: check-request tính theo từng task và khung plan
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 8'
**Phủ AC:** AC1.2, AC1.4, AC3.2
**Files:**
- Modify: `core/skills/artifact-templates/scripts/check-request.mjs`
- Modify: `core/skills/artifact-templates/references/plan.template.md`
- Modify: `core/skills/artifact-templates/references/template-index.md`
- Test: `test/content/73-test-gate-side.pin.mjs`

**Interfaces:**
- Consumes: bộ vector header của Task 1.
- Produces: W30 nêu tên khoá sai; W31, W7, W8, W9 theo chế độ của task.

- [ ] **Step 1:** Ca test: W30 cho `**Kiểm thử BE:**` sai; W31 chỉ ở task phía không viết test; W9 bỏ qua `- Test:` của task đó; W7 bỏ qua AC chỉ do task đó phủ và vẫn báo AC có task viết test phủ; `plan.template.md` có đủ ba dòng header.
- [ ] **Step 2:** `node test/validate.mjs --only test-gate-side` → đỏ.
- [ ] **Step 3:** Hiện thực mục B của design; đọc header bằng bản sao quy tắc của Task 1.
- [ ] **Step 4:** Chạy lại, thêm `--only artifact-templates`, `--only request-parts`, `--only tdd-gate` → xanh.
- [ ] **Step 5:** Commit test đỏ rồi commit code.

### Task 3: Quy tắc hỏi ở G1, G2, trước Task 1
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 8'
**Phủ AC:** AC2.1, AC2.2, AC2.3, AC3.2
**Files:**
- Modify: `core/skills/plan-execution/references/ask-user.md`
- Modify: `core/skills/plan-execution/references/startup-details.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `core/skills/plan-execution/references/quality-bar-setup.md`
- Test: `test/content/73-test-gate-side.pin.mjs`
- Test: `test/content/63-tdd-gate.pin.mjs`

**Interfaces:**
- Consumes: `headerModes(planText)`
- Produces: hàng `Gate Kiểm thử` của `ask-user.md`; dòng ledger `Ruling: kiểm thử <BE|FE> — giữ như plan — …`.

- [ ] **Step 1:** Pin `AC2.1`, `AC2.2`, `AC2.3` theo bảng mục C của design: hai câu riêng ở G1 và G2, `giữ như plan` chỉ khi đã có plan, thẻ có câu Kiểm thử không dùng công cụ chốt lượt, chép từ `design.md` không hỏi, hỏi cả trong workflow, G2 đổi giá trị thì trình lại. Sửa pin cũ về thứ tự ưu tiên 4 câu (còn `Q1 > Review`).
- [ ] **Step 2:** `node test/validate.mjs --only test-gate-side` → đỏ.
- [ ] **Step 3:** Sửa bốn file. Hàng `Gate Kiểm thử` là nguồn duy nhất, hàng G1 và G2 chỉ trỏ tới. Giữ câu chữ pin 63 đang đòi (`giữ như plan (Recommended)`, `^Ruling: kiểm thử`, `Ruling: kiểm thử — giữ như plan`, `docs(plan)`).
- [ ] **Step 4:** Chạy lại, thêm `--only tdd-gate`, `npm run build`, `node scripts/skill-size.mjs` → xanh, 0 file vượt trần.
- [ ] **Step 5:** Commit.

### Task 4: Vòng task theo chế độ từng task
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 7'
**Phủ AC:** AC1.3, AC2.4
**Files:**
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/task-size.md`
- Modify: `core/skills/plan-execution/references/inline.md`
- Modify: `core/skills/plan-execution/references/kinds.md`
- Modify: `core/skills/plan-execution/references/prompts/implementer.md`
- Modify: `core/skills/plan-execution/references/prompts/final-review.md`
- Test: `test/content/73-test-gate-side.pin.mjs`

Sáu file production: cùng một đổi câu chữ "plan không viết test" thành "task không viết test", tách ra thì có lúc hai file nói trái nhau.

**Interfaces:**
- Consumes: `testMode(planText, kind)`, hàng `Gate Kiểm thử`
- Produces: không có

- [ ] **Step 1:** Pin `AC2.4`: sáu file nói theo task; `task-loop.md` mục "Việc phát sinh ngoài plan" đòi hỏi trước khi giao khi phía mới chưa có giá trị; dòng `Kiểm thử:` của prompt lấy theo phía của task.
- [ ] **Step 2:** `node test/validate.mjs --only test-gate-side` → đỏ.
- [ ] **Step 3:** Sửa câu chữ; giữ cụm `ghi rõ **TDD:** theo dòng Kiểm thử: và Kind` mà pin 70 đòi.
- [ ] **Step 4:** Chạy lại, thêm `--only tdd-gate`, `--only fe-consumer`, `--only reference-toc` → xanh.
- [ ] **Step 5:** Commit.

### Task 5: workflow-feature chuyển câu hỏi sang G1
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 6'
**Phủ AC:** AC3.1
**Files:**
- Modify: `workflows/feature/WORKFLOW.md`
- Modify: `workflows/feature/references/clarify.md`
- Modify: `workflows/feature/references/task-loop.md`
- Test: `test/content/73-test-gate-side.pin.mjs`
- Test: `test/content/63-tdd-gate.pin.mjs`

**Interfaces:**
- Consumes: hàng `Gate Kiểm thử`
- Produces: không có

- [ ] **Step 1:** Pin: Bước 2 không còn câu Kiểm thử, Bước 3 (G1) có; `clarify.md` không xếp câu Kiểm thử vào tin nhắn gom. Dời các pin Bước 2 của 63 sang Bước 3.
- [ ] **Step 2:** `node test/validate.mjs --only test-gate-side` → đỏ.
- [ ] **Step 3:** Sửa ba file; `WORKFLOW.md` thêm không quá 6 ký tự ròng.
- [ ] **Step 4:** Chạy lại, thêm `--only tdd-gate`, `npm run build`, `node scripts/skill-size.mjs` → xanh.
- [ ] **Step 5:** Commit.

### Task 6: Lập plan và viết spec theo phía
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 5'
**Phủ AC:** AC3.2
**Files:**
- Modify: `plugins/engineering/skills/engineering-plan-writing/SKILL.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md`
- Modify: `plugins/engineering/skills/engineering-plan-writing/references/self-review.md`
- Modify: `plugins/engineering/skills/engineering-spec-writing/references/spec-structure.md`
- Test: `test/content/73-test-gate-side.pin.mjs`

**Interfaces:**
- Consumes: hàng `Gate Kiểm thử`
- Produces: không có

- [ ] **Step 1:** Pin: `plan-structure.md` và `spec-structure.md` nêu dòng BE, FE; chép mọi dòng vào plan part; không còn "plan header `không viết test`" áp cho cả plan.
- [ ] **Step 2:** `node test/validate.mjs --only test-gate-side` → đỏ.
- [ ] **Step 3:** Sửa bốn file, giữ chuỗi `**Kiểm thử:** TDD` và dòng `Kiểm thử:` mà pin 63 đòi.
- [ ] **Step 4:** Chạy lại, thêm `--only tdd-gate` → xanh.
- [ ] **Step 5:** Commit.

### Task 7: Tài liệu, version, full suite
**Kind:** TOOLING
**TDD:** không — chỉ đổi mô tả, version và lock
**Ước lượng:** 12'
**Phủ AC:** AC4.1
**Files:**
- Modify: `README.md`
- Modify: `README_VI.md`
- Modify: `core/.manifest.json`
- Modify: `plugins/engineering/.manifest.json`
- Modify: `plugins/backend/.manifest.json`
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/73-test-gate-side.pin.mjs`

Bảy file: sửa cơ học.

**Interfaces:**
- Consumes: kết quả Task 1–6
- Produces: không có

- [ ] **Step 1:** Cập nhật mô tả W30 ở hai README; thêm nhắc ID `AC4.1` vào đầu file test.
- [ ] **Step 2:** Đồng bộ `master`, bump minor `core`, `engineering`, `workflows` và patch `backend`.
- [ ] **Step 3:** `npm run build`, `node cli/lib/versions.mjs --lock`, `node scripts/skill-size.mjs`.
- [ ] **Step 4:** `npm test` → không đỏ mới so với baseline.
- [ ] **Step 5:** Commit. Spec sống (`workflows`, `artifact-templates`) làm ở bước kết thúc nhánh theo `finish.md`.
