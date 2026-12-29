# Core và workflows trim (P3e) Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Gọn phần nội dung nạp mỗi lần của `core` và `workflows`, nối hai workflow vào `branch-finish`, thêm năm điểm học.
**Architecture:** Chuyển mục theo người đọc và theo điều kiện dùng ra reference riêng; giữ heading stub ở file cũ.
**Tech Stack:** Markdown, Node ESM (test).
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `core/principles/workflow-output-contract.md` | Contract phía worker | Task 1 |
| `core/skills/plan-execution/references/output-contract.md` | Contract phía session chính | Task 1 |
| `core/skills/plan-execution/SKILL.md` | Nêu tên reference, dưới trần | Task 1, 2, 3 |
| `core/skills/plan-execution/references/plan-check.md` | Rà plan trước khi chạy | Task 2 |
| `core/skills/plan-execution/references/task-loop-unplanned.md` | Việc phát sinh ngoài plan | Task 2 |
| `core/skills/plan-execution/references/orchestrator-multirepo.md` | Đa repo | Task 3 |
| `core/skills/branch-finish/references/finish-multirepo.md` | Nhiều repo | Task 3 |
| `adapters/_shared/neutral.mjs` | Đổi `source` của một quy tắc | Task 3 |
| `workflows/feature/references/{task-loop,error-matrix,checkpoints}.md` | Phần riêng của workflow | Task 4 |
| `workflows/{performance,security-review}/{WORKFLOW.md,graph.json}` | Nối `branch-finish` | Task 5 |
| `core/skills/branch-finish/SKILL.md` | Mode sau commit cuối; nêu tên reference | Task 3, 5, 6 |
| `core/skills/branch-finish/references/verification.md` | Bảng AC → code → test | Task 6 |
| `core/skills/plan-execution/references/quality-bar-setup.md` | Lệnh khớp 0 file | Task 6 |
| `core/skills/artifact-templates/references/bugfix.template.md` | Khuôn ghi bug | Task 7 |
| `core/skills/git-release/` | File preview | Task 7 |
| `test/content/85-core-workflows-trim.pin.mjs` | Kiểm AC của request | Task 1–7 |
| `.manifest.json`, `plugins/_versions.lock.json`, `docs/specs/` | Version, spec sống | Task 8 |

## Global Constraints

- Mục được chuyển file giữ nguyên chữ; chỉ sửa con trỏ. File cũ giữ heading, dòng mục lục và một dòng trỏ.
- Trần (ký tự, LF): `task-loop.md` 19.500, `orchestrator.md` 15.000, `finish.md` 17.500, ba reference của `workflow-feature` tổng 17.500, phần contract trong principles 9.000.
- File reference trên 100 dòng có `## Mục lục` khớp H2; mỗi file reference được `SKILL.md` hoặc `WORKFLOW.md` nêu tên.
- Test cũ chỉ đổi nơi đọc, giữ điều kiện. Không nâng `test/skill-size.lock.json`.
- Không sửa `cli/`, `AGENTS.template.md`, design của lộ trình; `adapters/` chỉ một dòng `source`.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Commit qua `core:git-workflow`, header tiếng Anh, body tiếng Việt.

## Review Focus

- Con trỏ còn nêu mục đã chuyển ở chỗ cũ (`core:principles`, tên file cũ): Task 1 và 3 grep theo tên mục.
- Test cũ xanh giả vì `indexOf` trả -1 khi heading đổi: giữ stub ở Task 2, 3; reviewer đọc diff test.
- Bản chiếu cursor, antigravity thiếu file reference mới: `npm run build` ở Task 8 và xem `build/`.
- Skills-mode cài riêng `workflow-performance` thiếu `branch-finish`: `requires`, kiểm ở Task 5.
- Hai workflow gọi `branch-finish` khi chỉ mới chạy test trong phạm vi: Task 5 thêm bước full suite.

### Task 1: Tách output contract
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2
**Files:** (hơn 5 file: chuyển mục và đổi con trỏ phải đi cùng nhau)
- Create: `core/skills/plan-execution/references/output-contract.md`
- Modify: `core/principles/workflow-output-contract.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/references/inline.md`
- Modify: `core/skills/plan-execution/references/model-routing.md`
- Modify: `core/skills/plan-execution/references/orchestrator.md`
- Modify: `core/skills/branch-finish/references/finish.md`
- Test: `test/content/85-core-workflows-trim.pin.mjs`
- Test: `test/content/31-workflow-self-sufficient.pin.mjs`, `test/content/53-reasoning-review.pin.mjs`, `test/content/56-result-check.pin.mjs`, `test/content/63-next-step.pin.mjs`, `test/contract/55-routing.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `references/output-contract.md`

- [ ] **Step 1:** Viết pin: bảy H2 nằm ở `output-contract.md` và không còn ở principles; phần contract principles ≤ 9.000; không file nào trong `core/`, `plugins/`, `workflows/` nêu tên bảy mục kèm `core:principles`. Chạy `node test/validate.mjs --only 85-`, mong đỏ.
- [ ] **Step 2:** Chuyển bảy mục, thêm `## Mục lục`, thêm một dòng trỏ ở principles; grep tên từng mục và đổi mọi con trỏ (kể cả `.claude/skills/aip-add-content` nếu nêu đường dẫn cũ).
- [ ] **Step 3:** Gọt `SKILL.md` của `plan-execution` ít nhất 400 ký tự rồi thêm tên file mới.
- [ ] **Step 4:** Đổi nơi đọc trong năm test cũ. Chạy `npm run build`, `node test/validate.mjs --only 85- --only 31- --only 53- --only 56- --only 63- --only 55- --only 10- --only 81- --only 71- --only 61-`, mong xanh (lock version được phép đỏ tới Task 8).
- [ ] **Step 5:** Commit.

### Task 2: Gọt task-loop và thêm rà giả định của plan
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC2.1, AC5.1
**Files:**
- Create: `core/skills/plan-execution/references/plan-check.md`
- Create: `core/skills/plan-execution/references/task-loop-unplanned.md`
- Modify: `core/skills/plan-execution/references/task-loop.md`
- Modify: `core/skills/plan-execution/SKILL.md`
- Test: `test/content/85-core-workflows-trim.pin.mjs`, `test/task-loop-text.mjs`, `test/content/68-execution-weight-cut.pin.mjs`, `test/content/73-test-gate-side.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `references/plan-check.md`

- [ ] **Step 1:** Thêm vào pin: `task-loop.md` ≤ 19.500; `plan-check.md` nêu đối chiếu giả định với `file:dòng`, khớp hoặc lệch, ba nhóm tự áp / quay về design / hỏi người dùng. Chạy pin, mong đỏ.
- [ ] **Step 2:** Chuyển hai thân mục, giữ heading stub; thêm đoạn rà giả định vào `plan-check.md`. `plan-check.md` không dùng lại heading "Rà plan trước khi chạy" để `task-loop-text.mjs` không đè mục.
- [ ] **Step 3:** Thêm `task-loop-unplanned.md` vào `FILES` của `task-loop-text.mjs`, đổi nơi đọc ở pin 68, 73. Chạy `node test/validate.mjs --only 85- --only 66- --only 67- --only 68- --only 70- --only 73- --only 81- --only 71-`, mong xanh.
- [ ] **Step 4:** Commit.

### Task 3: Tách phần nhiều repo
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC2.1
**Files:** (hơn 5 file: hai mục cùng một kiểu chuyển, quy tắc lọc đi cùng)
- Create: `core/skills/plan-execution/references/orchestrator-multirepo.md`
- Create: `core/skills/branch-finish/references/finish-multirepo.md`
- Modify: `core/skills/plan-execution/references/orchestrator.md`
- Modify: `core/skills/branch-finish/references/finish.md`
- Modify: `core/skills/plan-execution/SKILL.md`, `core/skills/branch-finish/SKILL.md`
- Modify: `adapters/_shared/neutral.mjs`
- Test: `test/content/85-core-workflows-trim.pin.mjs`, `test/content/72-part-agents-cross-repo.pin.mjs`, `test/content/73-part-repo-followup.pin.mjs`, `test/content/76-branch-finish.pin.mjs`, `test/content/orchestrator-multirepo-docs.pin.mjs`, `test/content/33-request-parts.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `references/finish-multirepo.md`

- [ ] **Step 1:** Thêm vào pin: `orchestrator.md` ≤ 15.000, `finish.md` ≤ 17.500, nội dung nằm ở hai file mới. Chạy pin, mong đỏ.
- [ ] **Step 2:** Chuyển hai mục, giữ stub; đổi `source` của quy tắc `nguyên nhân commit merge hỏng` sang `finish-multirepo.md`.
- [ ] **Step 3:** Đổi nơi đọc ở test cũ. Chạy `npm run build`, `node test/validate.mjs --only 85- --only 72- --only 73- --only 76- --only orchestrator-multirepo-docs --only 33- --only 61- --only 81- --only 71-`, mong xanh.
- [ ] **Step 4:** Commit.

### Task 4: References của workflow-feature trỏ về plan-execution
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC4.1
**Files:**
- Modify: `workflows/feature/references/task-loop.md`
- Modify: `workflows/feature/references/error-matrix.md`
- Modify: `workflows/feature/references/checkpoints.md`
- Test: `test/content/85-core-workflows-trim.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Thêm vào pin: tổng ba file ≤ 17.500 và `task-loop.md` nêu skill `plan-execution`. Chạy pin, mong đỏ.
- [ ] **Step 2:** Bỏ đoạn chép lại skill và bảng lỗi lặp. Câu mà pin cũ ghim thì giữ; đoạn riêng của workflow giữ nguyên. Ghi trong báo cáo task bảng `đoạn bỏ → nơi còn nêu`.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only 85- --only 50- --only 31- --only 32- --only 60- --only 62- --only 63- --only 66- --only 67- --only 73- --only 81-`, mong xanh.
- [ ] **Step 4:** Commit.

### Task 5: performance và security-review gọi branch-finish
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC3.1, AC3.2
**Files:**
- Modify: `workflows/performance/WORKFLOW.md`, `workflows/performance/graph.json`
- Modify: `workflows/security-review/WORKFLOW.md`, `workflows/security-review/graph.json`
- Modify: `core/skills/branch-finish/SKILL.md`
- Test: `test/content/85-core-workflows-trim.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Thêm vào pin: hai `requires` có `core/branch-finish` và `core/plan-execution`; bước commit nêu `git-workflow` rồi `branch-finish`, chạy toàn bộ test trước khi gọi; `graph.json` bước commit có cả hai skill; có `refactor/<slug>` (performance), `fix/<slug>` (security). Chạy pin, mong đỏ.
- [ ] **Step 2:** Sửa bước commit sẵn có (không thêm bước), Điều kiện tiên quyết, Evidence; tạo nhánh ở "Hành động" của bước đầu có ghi file. Mở rộng mode "Kết thúc sau bugfix", giữ nguyên tên mode.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only 85- --only 50- --only 06- --only 07- --only 76- --only 55-`, mong xanh.
- [ ] **Step 4:** Commit.

### Task 6: Bảng kiểm chứng và lệnh khớp 0 file
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC5.2, AC5.3
**Files:**
- Create: `core/skills/branch-finish/references/verification.md`
- Modify: `core/skills/branch-finish/references/finish.md`, `core/skills/branch-finish/SKILL.md`
- Modify: `core/skills/artifact-templates/references/design.template.md`
- Modify: `core/skills/plan-execution/references/quality-bar-setup.md`
- Test: `test/content/85-core-workflows-trim.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: mục `## Kiểm chứng`

- [ ] **Step 1:** Thêm vào pin: `verification.md` có bảng AC → code → test, mục phần không kiểm được, hai kết luận đạt / đạt có điều kiện; `design.template.md` có `## Kiểm chứng`; `quality-bar-setup.md` nêu lệnh khớp 0 file không tính là xanh. Chạy pin, mong đỏ.
- [ ] **Step 2:** Viết nội dung; `finish.md` chỉ thêm con trỏ ở bước trình G3, giữ ≤ 17.500.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only 85- --only 30- --only 35- --only 76- --only 81-`, mong xanh.
- [ ] **Step 4:** Commit.

### Task 7: Template bugfix và file preview release
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC5.4, AC5.5
**Files:**
- Create: `core/skills/artifact-templates/references/bugfix.template.md`
- Modify: `core/skills/artifact-templates/references/template-index.md`, `core/skills/artifact-templates/SKILL.md`
- Modify: `core/skills/git-release/SKILL.md`, `core/skills/git-release/references/release-flow.md`
- Test: `test/content/85-core-workflows-trim.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Thêm vào pin: template có tám mục theo AC5.4 và nêu `report.md`; `release-flow.md` ghi `.aip/release/<version>-preview.md` trước lệnh tag, gồm điều kiện chặn, version đề xuất, kế hoạch, xác nhận. Chạy pin, mong đỏ.
- [ ] **Step 2:** Viết template (khối `artifact-template`, validator "chưa có"), thêm vào chỉ mục; thêm bước preview vào luồng release, tạo `.aip/.gitignore` chứa `*` khi thiếu. Không thêm chữ vào `description`.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only 85- --only 16- --only 30- --only 35- --only 81- --only 71-`, mong xanh.
- [ ] **Step 4:** Commit.

### Task 8: Floor, spec sống, version
**Kind:** TOOLING
**TDD:** không — chỉ rút chữ description, cập nhật spec và bump version; kiểm bằng lệnh có sẵn
**Ước lượng:** 15'
**Phủ AC:** AC2.2, AC6.1, AC6.2
**Files:**
- Modify: `plugins/engineering/agents/engineering-quality-auditor.md`, `plugins/engineering/agents/engineering-spec-analyst.md`
- Modify: `core/.manifest.json`, `workflows/.manifest.json`, `plugins/engineering/.manifest.json`
- Modify: `plugins/_versions.lock.json`, `docs/specs/workflows/spec.md`, `docs/specs/artifact-templates/spec.md`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Rút description hai agent, giữ ý kích hoạt. Chạy `node scripts/floor-score.mjs`, mong tổng dưới 45.291.
- [ ] **Step 2:** Spec: workflows sửa R2, R3, thêm R50 (hai workflow dùng branch-finish), R51 (bảng kiểm chứng), R52 (preview release), R53 (rà giả định plan); artifact-templates thêm R26.
- [ ] **Step 3:** Bump ba manifest một lần, `npm run build`, `node cli/lib/versions.mjs --lock`; khoá lại `floor`, `skill-size` nếu hạ được.
- [ ] **Step 4:** Chạy `node scripts/routing-score.mjs`, `node scripts/skill-size.mjs`, `node test/validate.mjs --only 56- --only 59- --only 60- --only 71- --only 72-`; mong routing ≥ 90% / 95%, không ngoại lệ tăng, 0 fail.
- [ ] **Step 5:** Commit.
