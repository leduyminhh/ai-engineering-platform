# Part 03 — thân skill: chia nhỏ SKILL.md và task-loop.md

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Tám `SKILL.md` đã build (`workflow-feature`, `workflow-bugfix`, `workflow-performance`, `workflow-security-review`, `workflow-orchestrator`, `plan-execution`, `artifact-templates`, `brainstorming`) ≤ 12.000 ký tự; `task-loop.md` chia thành các file ≤ 24.000 ký tự; contract mới canh trần `SKILL.md` với khoá chỉ hạ.
**Architecture:** Chi tiết từng bước chuyển sang `references/<chủ-đề>.md` của cùng skill, `SKILL.md` giữ khung và dòng trỏ kèm điều kiện đọc; contract đo trên `build/claude/plugins/*/skills/*/SKILL.md`.
**Tech Stack:** Markdown, Node.js ESM; kiểm bằng `node test/validate.mjs --only <tên>` và `node scripts/skill-size.mjs`.
**Spec:** ../../design.md
**Kiểm thử:** TDD
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `scripts/skill-size.mjs` | Đo `SKILL.md` đã build bằng code point, in bảng, `--lock` chỉ hạ khoá | Task 1 |
| `test/contract/71-skill-size.contract.mjs` | Canh trần 12.000 và khoá | Task 1 |
| `test/skill-size.lock.json` | Trần từng file > 12.000 (= cỡ hiện tại) | Task 1, Task 11 |
| `workflows/feature/WORKFLOW.md`, `workflows/feature/references/step-details.md` | Thân và chi tiết bước của workflow-feature | Task 2 |
| `workflows/bugfix/WORKFLOW.md`, `workflows/bugfix/references/step-details.md` | như trên | Task 3 |
| `workflows/performance/WORKFLOW.md`, `workflows/performance/references/step-details.md` | như trên | Task 4 |
| `workflows/security-review/WORKFLOW.md`, `workflows/security-review/references/step-details.md` | như trên | Task 5 |
| `workflows/orchestrator/WORKFLOW.md`, `workflows/orchestrator/references/step-details.md` | như trên | Task 6 |
| `core/skills/plan-execution/references/task-loop.md` và các file `task-loop-*.md` | Chia theo bước của vòng task | Task 7 |
| `core/skills/plan-execution/SKILL.md` | Gọn ≤ 12.000, rule đọc theo bước | Task 8 |
| `core/skills/artifact-templates/SKILL.md`, `core/skills/artifact-templates/references/template-index.md` | Gọn ≤ 12.000, mục lục template ở reference | Task 9 |
| `core/skills/brainstorming/SKILL.md`, `core/skills/brainstorming/references/step-details.md` | Gọn ≤ 12.000 | Task 10 |

## Global Constraints
- `SKILL.md` đã build ≤ 12.000 ký tự (code point). Trần của file trong `test/skill-size.lock.json` = cỡ hiện tại và chỉ hạ; `SKILL.md` mới 12.001 ký tự không có trong khoá làm contract đỏ.
- Không đổi dòng `description` của bất kỳ skill nào ở part này: `node scripts/routing-score.mjs` trước và sau phải in 196/234 và 160/168 (part 02 đã chốt mô tả).
- Mỗi đoạn chuyển nằm trong `references/*.md` của cùng skill; `SKILL.md` trỏ tới kèm điều kiện đọc ("đọc khi …", "ở bước …"); file reference > 100 dòng theo `81-references` (khối `<!-- artifact-template` đầu file, `## Mục lục` trước H2 đầu tiên liệt kê nguyên văn H2 còn lại, mỗi file được `SKILL.md` nêu).
- Giữ khung H2 và các trường của workflow theo `WF_ANCHORS` (8 trường mỗi bước) và pin hiện có; pin nào phải đổi đường dẫn vì đoạn chuyển file thì ghi dòng vào bảng pin của `design.md` trước khi đổi.
- Mỗi file chia từ `task-loop.md` ≤ 24.000 ký tự; mọi tiêu đề `##`/`###` của file cũ còn đúng một lần ở các file mới; mọi liên kết tới `task-loop.md` trong skill, workflow và agent vẫn trỏ tới file có đoạn đó.
- Câu "đọc hết file đó trước task đầu tiên" của `plan-execution/SKILL.md` đổi thành đọc phần của bước đang làm; ghi pin tương ứng vào bảng pin trước.
- Tên ca test mới nêu ID tiêu chí (vd `AC3.3: …`) để `check-request.mjs` không báo W7.
- Không sửa `.manifest.json`, `plugins/_versions.lock.json`, `CHANGELOG.md`, `docs/specs/**` (part 06). Commit qua `core:git-workflow`, không `Co-Authored-By`, không push.

## Review Focus
- Mất nội dung khi chuyển: phủ bởi bảng `tiêu đề cũ → file mới` ở Task 7 và Task 2–6 (mỗi tiêu đề còn đúng một lần).
- Pin đọc `task-loop.md` theo tiêu đề gãy: phủ bởi `grep -rn 'task-loop' test` ở Task 7 và chạy `node test/validate.mjs` toàn bộ.
- `SKILL.md` trỏ reference không có điều kiện đọc làm model nạp thừa: phủ bởi ca kiểm dòng trỏ có "khi"/"ở bước" ở Task 1 (contract).
- Điểm routing đổi vì lỡ sửa `description`: phủ bởi `node scripts/routing-score.mjs` ở cuối mỗi task.

### Task 1: skill-size script, contract và khoá
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC3.3
**Ước lượng:** 30'
**Files:**
- Create: `scripts/skill-size.mjs`, `test/contract/71-skill-size.contract.mjs`, `test/skill-size.lock.json`
- Test: `test/contract/71-skill-size.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `measureSkills(buildDir)` trả `{ [plugin/skill]: chars }`; `lockDecision({ measured, locked })` trả `{ action: 'write' | 'keep' | 'fail', lock }` (mẫu `scripts/routing-score.mjs`); `DEFAULT_MAX` = 12000

- [ ] **Step 1:** Viết contract đỏ: mọi `build/claude/plugins/*/skills/*/SKILL.md` ≤ 12.000 trừ file trong khoá; ca âm: bản đo giả có file mới 12.001 ký tự không trong khoá → đỏ; file trong khoá vượt trần của nó → đỏ; `lockDecision` ba nhánh (số đo thấp hơn khoá → `write` hạ khoá; bằng → `keep`; cao hơn → `fail`, không bao giờ nâng). Chạy `node test/validate.mjs --only 71-skill-size`: đỏ vì thiếu module và khoá.
- [ ] **Step 2:** Viết `scripts/skill-size.mjs` (hàm thuần + `main`, cờ `--lock`, in bảng 10 file lớn nhất); chạy `npm run build` rồi `node scripts/skill-size.mjs --lock` để ghi `test/skill-size.lock.json` với 18 file đang > 12.000 ở trần = cỡ hiện tại (khoá nền, sẽ hạ ở Task 11). Contract xanh.
- [ ] **Step 3:** `node scripts/skill-size.mjs` in 18 file > 12.000 trước khi sửa (ghi vào báo cáo task làm số nền); commit `feat(skills): add skill size ceiling contract and lock` qua `core:git-workflow`.

### Task 2: workflow-feature ≤ 12.000
**Kind:** DOCS
**TDD:** không — chuyển nội dung tài liệu; kiểm bằng contract 71 và pin có sẵn
**Phủ AC:** AC3.1, AC3.2
**Ước lượng:** 30'
**Files:**
- Modify: `workflows/feature/WORKFLOW.md`
- Create: `workflows/feature/references/step-details.md`
- Test: `test/contract/71-skill-size.contract.mjs`, `test/contract/50-workflows.contract.mjs`, `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `lockDecision`, `measureSkills` từ Task 1
- Produces: `workflows/feature/references/step-details.md` (chi tiết "Khi fail", ràng buộc dài, ghi chú của các bước)

- [ ] **Step 1:** Đo `workflow-feature` đã build (14.976); liệt kê H2/H3 và mọi pin đọc `workflows/feature/WORKFLOW.md` (`grep -rln 'workflows.*feature' test`).
- [ ] **Step 2:** Giữ trong `WORKFLOW.md` khung H2, tám trường mỗi bước ở dạng ngắn, bảng Checkpoint, Definition of Done, khối `workflow_result`; chuyển phần chi tiết dài (điều kiện fail, ràng buộc chi tiết, ví dụ) sang `references/step-details.md`, mỗi bước có một dòng "Chi tiết: `references/step-details.md`, mục <bước>, đọc khi <điều kiện>". Reference có khối `<!-- artifact-template` và `## Mục lục`.
- [ ] **Step 3:** Bảng `tiêu đề cũ → file mới` cho mọi H2/H3 chuyển; đối chiếu khẳng định với code: bảng `khẳng định → file:line → khớp|lệch` cho đường dẫn, tên skill, tên script trong phần đã chuyển (grep nguồn). Dòng `lệch` thì sửa.
- [ ] **Step 4:** `npm run build`, `node scripts/skill-size.mjs` (workflow-feature ≤ 12.000), `node test/validate.mjs --only 50-workflows`, `--only 81-references`, `--only 71-skill-size` xanh; `node scripts/routing-score.mjs` giữ 196/234 và 160/168. Commit `docs(workflows): split workflow-feature step details into references` qua `core:git-workflow`.

### Task 3: workflow-bugfix ≤ 12.000
**Kind:** DOCS
**TDD:** không — chuyển nội dung tài liệu
**Phủ AC:** AC3.1, AC3.2
**Ước lượng:** 30'
**Files:**
- Modify: `workflows/bugfix/WORKFLOW.md`
- Create: `workflows/bugfix/references/step-details.md`
- Test: `test/contract/71-skill-size.contract.mjs`, `test/contract/50-workflows.contract.mjs`, `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `lockDecision`, `measureSkills` từ Task 1
- Produces: `workflows/bugfix/references/step-details.md`

- [ ] **Step 1:** Đo `workflow-bugfix` đã build (14.992) và liệt kê pin đọc `workflows/bugfix/WORKFLOW.md`.
- [ ] **Step 2:** Chuyển chi tiết như Task 2 Step 2 (giữ khung, trường, bảng cổng, `workflow_result`).
- [ ] **Step 3:** Bảng `tiêu đề cũ → file mới` và bảng `khẳng định → file:line → khớp|lệch`; sửa dòng `lệch`.
- [ ] **Step 4:** Build, `node scripts/skill-size.mjs` (≤ 12.000), `--only 50-workflows`, `--only 81-references`, `--only 71-skill-size` xanh; routing giữ 196/234 và 160/168; commit `docs(workflows): split workflow-bugfix step details into references` qua `core:git-workflow`.

### Task 4: workflow-performance ≤ 12.000
**Kind:** DOCS
**TDD:** không — chuyển nội dung tài liệu
**Phủ AC:** AC3.1, AC3.2
**Ước lượng:** 30'
**Files:**
- Modify: `workflows/performance/WORKFLOW.md`
- Create: `workflows/performance/references/step-details.md`
- Test: `test/contract/71-skill-size.contract.mjs`, `test/contract/50-workflows.contract.mjs`, `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `lockDecision`, `measureSkills` từ Task 1
- Produces: `workflows/performance/references/step-details.md`

- [ ] **Step 1:** Đo `workflow-performance` đã build (14.948) và liệt kê pin đọc `workflows/performance/WORKFLOW.md`.
- [ ] **Step 2:** Chuyển chi tiết như Task 2 Step 2.
- [ ] **Step 3:** Bảng `tiêu đề cũ → file mới` và bảng `khẳng định → file:line → khớp|lệch`; sửa dòng `lệch`.
- [ ] **Step 4:** Build, `node scripts/skill-size.mjs` (≤ 12.000), ba contract xanh, routing giữ 196/234 và 160/168; commit `docs(workflows): split workflow-performance step details into references` qua `core:git-workflow`.

### Task 5: workflow-security-review ≤ 12.000
**Kind:** DOCS
**TDD:** không — chuyển nội dung tài liệu
**Phủ AC:** AC3.1, AC3.2
**Ước lượng:** 30'
**Files:**
- Modify: `workflows/security-review/WORKFLOW.md`
- Create: `workflows/security-review/references/step-details.md`
- Test: `test/contract/71-skill-size.contract.mjs`, `test/contract/50-workflows.contract.mjs`, `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `lockDecision`, `measureSkills` từ Task 1
- Produces: `workflows/security-review/references/step-details.md`

- [ ] **Step 1:** Đo `workflow-security-review` đã build (14.950) và liệt kê pin đọc `workflows/security-review/WORKFLOW.md` (gồm pin của request `2026-12-07-security-review-llm-area`).
- [ ] **Step 2:** Chuyển chi tiết như Task 2 Step 2; giữ nguyên văn mọi chuỗi mà pin LLM-area đọc.
- [ ] **Step 3:** Bảng `tiêu đề cũ → file mới` và bảng `khẳng định → file:line → khớp|lệch`; sửa dòng `lệch`.
- [ ] **Step 4:** Build, `node scripts/skill-size.mjs` (≤ 12.000), ba contract và `node test/validate.mjs --only 6` (các pin content liên quan) xanh, routing giữ 196/234 và 160/168; commit `docs(workflows): split workflow-security-review step details into references` qua `core:git-workflow`.

### Task 6: workflow-orchestrator ≤ 12.000
**Kind:** DOCS
**TDD:** không — chuyển nội dung tài liệu
**Phủ AC:** AC3.1, AC3.2
**Ước lượng:** 30'
**Files:**
- Modify: `workflows/orchestrator/WORKFLOW.md`
- Create: `workflows/orchestrator/references/step-details.md`
- Test: `test/contract/71-skill-size.contract.mjs`, `test/contract/50-workflows.contract.mjs`, `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `lockDecision`, `measureSkills` từ Task 1
- Produces: `workflows/orchestrator/references/step-details.md`

- [ ] **Step 1:** Đo `workflow-orchestrator` đã build (14.997); bảng Registry trong thân là nguồn của `loadWorkflows()` (xem `cli/lib/workflows.mjs`): giữ nguyên bảng ở `WORKFLOW.md`, chỉ chuyển phần diễn giải.
- [ ] **Step 2:** Chuyển chi tiết như Task 2 Step 2.
- [ ] **Step 3:** Bảng `tiêu đề cũ → file mới` và bảng `khẳng định → file:line → khớp|lệch`; sửa dòng `lệch`.
- [ ] **Step 4:** Build, `node scripts/skill-size.mjs` (≤ 12.000), ba contract xanh, `node test/route.test.mjs` xanh, routing giữ 196/234 và 160/168; commit `docs(workflows): split workflow-orchestrator step details into references` qua `core:git-workflow`.

### Task 7: chia task-loop.md theo bước
**Kind:** DOCS
**TDD:** không — chuyển nội dung tài liệu; pin có sẵn là kiểm
**Phủ AC:** AC3.4, AC3.2
**Ước lượng:** 30'
**Files:**
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Create: `core/skills/plan-execution/references/task-loop-review.md`, `core/skills/plan-execution/references/task-loop-parts.md`, `core/skills/plan-execution/references/task-loop-ledger.md`
- Test: `test/contract/81-references.contract.mjs`, `test/content/66-token-budget.pin.mjs`, `test/content/48-ask-execution-mode.pin.mjs`, `test/content/63-tdd-gate.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: bốn file `task-loop*.md` ≤ 24.000 ký tự, mỗi tiêu đề `##`/`###` cũ đúng một lần; `task-loop.md` giữ mục lục và luật chung (gồm mục `## Cỡ task và review từng task` mà `66-token-budget.pin.mjs` đọc)

Ngoại lệ trần 5 file: bốn file là tài liệu, một thay đổi không tách được vì tiêu đề phải còn đủ.

- [ ] **Step 1:** Liệt kê tiêu đề và cỡ từng mục của `task-loop.md` (42.156 ký tự); `grep -rn 'task-loop' test core plugins workflows` lập danh sách pin và liên kết, ghi dòng vào bảng pin của `design.md` (pin nào đổi đường dẫn/tiêu đề) trước khi đổi.
- [ ] **Step 2:** Chia mục theo bước của vòng task: luật chung và giao việc/implement ở `task-loop.md`; review, vòng sửa, nhận review ở `task-loop-review.md`; chế độ part và song song ở `task-loop-parts.md`; ledger, báo cáo, báo tiến độ ở `task-loop-ledger.md`. Mỗi file mới có khối `<!-- artifact-template` và `## Mục lục` (contract 81), `task-loop.md` có bảng `bước → file` ở đầu.
- [ ] **Step 3:** Cập nhật mọi liên kết và pin theo bảng; bảng `tiêu đề cũ → file mới` chứng minh mỗi tiêu đề còn đúng một lần; đo từng file ≤ 24.000.
- [ ] **Step 4:** `node test/validate.mjs` toàn bộ xanh trừ ca đỏ có sẵn `P4e AC1.3`; commit `docs(plan-execution): split task-loop into per-step references` qua `core:git-workflow`.

### Task 8: plan-execution SKILL.md ≤ 12.000 và đọc theo bước
**Kind:** DOCS
**TDD:** không — sửa tài liệu và pin
**Phủ AC:** AC3.1, AC3.2
**Ước lượng:** 30'
**Files:**
- Modify: `core/skills/plan-execution/SKILL.md`
- Create: `core/skills/plan-execution/references/startup-details.md`
- Test: `test/contract/71-skill-size.contract.mjs`, `test/contract/81-references.contract.mjs`, `test/content/66-token-budget.pin.mjs`, `test/content/orchestrator-wiring.pin.mjs`

**Interfaces:**
- Consumes: bốn file `task-loop*.md` từ Task 7
- Produces: `core/skills/plan-execution/references/startup-details.md` (chi tiết bước 1 "Chuẩn bị": thẻ Kiểm thử, quality-bar, thẻ Cách thực thi)

- [ ] **Step 1:** Đo `plan-execution` đã build (16.883); liệt kê pin đọc `SKILL.md` (`grep -rn "plan-execution', 'SKILL.md" test`).
- [ ] **Step 2:** Chuyển chi tiết bước 1 (thẻ Kiểm thử, quality-bar, thẻ Cách thực thi) sang `startup-details.md`; giữ trong `SKILL.md` khung 4 bước, bảng "Ai làm gì", Ranh giới an toàn, bảng tự biện minh, Tham chiếu. Đổi câu "Đọc hết file đó trước task đầu tiên" thành "đọc `task-loop.md` và phần của bước đang làm ở `task-loop-review.md`/`task-loop-parts.md`/`task-loop-ledger.md`" (pin tương ứng ghi vào bảng pin trước).
- [ ] **Step 3:** Bảng `tiêu đề cũ → file mới` và bảng `khẳng định → file:line → khớp|lệch` (tên script, tên khoá `autonomy`, đường dẫn reference); sửa dòng `lệch`.
- [ ] **Step 4:** Build, `node scripts/skill-size.mjs` (≤ 12.000), ba contract xanh, `node test/validate.mjs` xanh trừ `P4e AC1.3`; routing giữ 196/234 và 160/168; commit `docs(plan-execution): shrink SKILL.md and read task-loop per step` qua `core:git-workflow`.

### Task 9: artifact-templates SKILL.md ≤ 12.000
**Kind:** DOCS
**TDD:** không — chuyển nội dung tài liệu
**Phủ AC:** AC3.1, AC3.2
**Ước lượng:** 25'
**Files:**
- Modify: `core/skills/artifact-templates/SKILL.md`
- Create: `core/skills/artifact-templates/references/template-index.md`
- Test: `test/contract/71-skill-size.contract.mjs`, `test/contract/35-artifact-templates.contract.mjs`, `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `lockDecision`, `measureSkills` từ Task 1
- Produces: `core/skills/artifact-templates/references/template-index.md` (mục lục 13 template và cảnh báo W1–W31)

- [ ] **Step 1:** Đo `artifact-templates` đã build (17.056); `35-artifact-templates.contract.mjs` kiểm mục lục template trong `SKILL.md`: đọc contract để biết chuỗi nào phải còn ở `SKILL.md`.
- [ ] **Step 2:** Chuyển phần diễn giải dài (bảng cảnh báo `check-request`, ví dụ) sang `template-index.md`, giữ danh sách template và dòng trỏ có điều kiện đọc.
- [ ] **Step 3:** Bảng `tiêu đề cũ → file mới` và bảng `khẳng định → file:line → khớp|lệch` (tên template, mã W trong `check-request.mjs`); sửa dòng `lệch`.
- [ ] **Step 4:** Build, `node scripts/skill-size.mjs` (≤ 12.000), ba contract xanh, routing giữ 196/234 và 160/168; commit `docs(artifact-templates): move template index to references` qua `core:git-workflow`.

### Task 10: brainstorming SKILL.md ≤ 12.000
**Kind:** DOCS
**TDD:** không — chuyển nội dung tài liệu
**Phủ AC:** AC3.1, AC3.2
**Ước lượng:** 25'
**Files:**
- Modify: `core/skills/brainstorming/SKILL.md`
- Create: `core/skills/brainstorming/references/step-details.md`
- Test: `test/contract/71-skill-size.contract.mjs`, `test/route.test.mjs`, `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `lockDecision`, `measureSkills` từ Task 1
- Produces: `core/skills/brainstorming/references/step-details.md`

- [ ] **Step 1:** Đo `brainstorming` đã build (14.320); `test/route.test.mjs` và `scripts/route.mjs` đọc bảng loại việc: giữ nguyên bảng ở `SKILL.md`.
- [ ] **Step 2:** Chuyển chi tiết từng bước (clarify, brief, handoff) sang `step-details.md` với điều kiện đọc ở `SKILL.md`; `clarify-core.md` vẫn là nguồn duy nhất của bước clarify chung.
- [ ] **Step 3:** Bảng `tiêu đề cũ → file mới` và bảng `khẳng định → file:line → khớp|lệch`; sửa dòng `lệch`.
- [ ] **Step 4:** Build, `node scripts/skill-size.mjs` (≤ 12.000), `node test/route.test.mjs`, `--only 81-references`, `--only 71-skill-size` xanh, routing giữ 196/234 và 160/168; commit `docs(brainstorming): move step details to references` qua `core:git-workflow`.

### Task 11: hạ khoá skill-size và đo kết quả
**Kind:** TOOLING
**TDD:** không — chạy lệnh khoá có sẵn, kiểm bằng contract 71
**Phủ AC:** AC3.1, AC3.3
**Ước lượng:** 10'
**Files:**
- Modify: `test/skill-size.lock.json`
- Test: `test/contract/71-skill-size.contract.mjs`

**Interfaces:**
- Consumes: `measureSkills`, `lockDecision` từ Task 1
- Produces: khoá hạ về cỡ sau khi chia (tám file đích không còn trong khoá)

- [ ] **Step 1:** `npm run build`, rồi `node scripts/skill-size.mjs --lock`: khoá hạ, tám file đích ra khỏi khoá, các file khác (`backend-migrate-vault-consul`, `engineering-quality-gate`, `engineering-spec-writing`, …) giữ trần = cỡ hiện tại. Kết quả mong đợi: exit 0, `git diff test/skill-size.lock.json` chỉ có số giảm hoặc dòng bị xoá.
- [ ] **Step 2:** `node test/validate.mjs --only 71-skill-size` xanh; ghi số sau của tám file vào báo cáo task; commit `test(skills): lower skill size lock after splitting` qua `core:git-workflow`.
