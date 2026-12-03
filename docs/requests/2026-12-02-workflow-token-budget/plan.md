# Workflow Token Budget Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** 5 workflow có `SKILL.md` build ≤ 14.999 ký tự, chi tiết nằm ở `references/` một cấp, không đổi hành vi (eval không tụt so với mốc).
**Architecture:** chỉ đổi `workflows/*/WORKFLOW.md`, `workflows/*/references/*.md`, test pin/contract, `workflows/.manifest.json`, file lock, spec sống; không đổi CLI, adapter, hook.
**Tech Stack:** Node ESM thuần, harness `test/validate.mjs` (module nhận `{ ok, ctx }`), runner eval `scripts/eval-run.mjs` + `scripts/eval-baseline.mjs`.
**Spec:** design.md
**Requirement:** không có

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `test/contract/50-workflows.contract.mjs` | khoá ngưỡng 14.999 ký tự của `SKILL.md` build, reference một cấp, mục lục reference dài | Task 1 |
| `workflows/feature/WORKFLOW.md`, `workflows/feature/references/*.md` | rút gọn thân, chuyển chi tiết sang reference theo chủ đề | Task 2 |
| pin đọc nội dung `workflow-feature`: `test/content/14-task-breakdown-integration`, `31-workflow-self-sufficient`, `33-request-parts`, `37-eval-findings`, `38-scope-discipline`, `41-finish-merge-edge-cases`, `43-progress-plan-quality`, `48-ask-execution-mode`, `48-enrich-core`, `53-reasoning-review`, `54-frontend-ui-verify`, `57-fe-ui-inventory`, `06-workflow-fixes`, `15-workflow-pruning`, `54-codegen-compat` (`.pin.mjs`) | đổi nguồn đọc sang thân + reference khi câu bị ghim đã chuyển | Task 2 |
| `workflows/bugfix/WORKFLOW.md`, `workflows/bugfix/references/*.md` | như trên cho bugfix | Task 3 |
| pin của bugfix: `31-workflow-self-sufficient`, `32-superpowers-gap`, `54-bugfix-gates`, `57-fe-ui-inventory`, `06-workflow-fixes`, `07-fix-skills`, `08-publish` | như trên | Task 3 |
| `workflows/security-review/WORKFLOW.md`, `workflows/security-review/references/*.md` | như trên cho security-review | Task 4 |
| pin của security-review: `31-workflow-self-sufficient`, `55-golive-security-gate`, `06-workflow-fixes`, `07-fix-skills` | như trên | Task 4 |
| `workflows/performance/WORKFLOW.md`, `workflows/performance/references/*.md` | như trên cho performance | Task 5 |
| pin của performance: `09-backend-performance`, `12-frontend-performance`, `31-workflow-self-sufficient`, `07-fix-skills` | như trên | Task 5 |
| `workflows/orchestrator/WORKFLOW.md`, `workflows/orchestrator/references/*.md` (mới) | như trên cho orchestrator; Registry và bảng "Yêu cầu chạy trực tiếp bằng skill" giữ ở thân | Task 6 |
| pin và contract của orchestrator: `32-superpowers-gap`, `36-brainstorming-routing`, `15-workflow-pruning` (`.pin.mjs`), `test/contract/55-routing.contract.mjs` | như trên | Task 6 |
| `workflows/.manifest.json`, `plugins/_versions.lock.json` | bump 3.17.7 → 3.18.0, lock khớp build | Task 7 |
| `docs/specs/workflows/spec.md` | thêm R32 và dòng Lịch sử | Task 7 |
| `docs/requests/2026-12-02-workflow-token-budget/design.md` | điền cột "Sau" của bảng Số đo | Task 8 |

## Global Constraints
- Ngưỡng: `String.length` của `build/claude/plugins/workflows/skills/<id>/SKILL.md` ≤ 14.999 (ký tự / 3 < 5.000); đích làm việc khoảng 14.000.
- Giữ nguyên: số bước, dòng heading `### Bước <n> — <tên>` (kể cả ⏸), heading `## …`, `graph.json` (byte), frontmatter, 8 trường mỗi bước (`Thực hiện`, `Đầu vào`, `Hành động`, `Ràng buộc`, `Đầu ra`, `Gate`, `Khi fail`, `Evidence`), các dòng neo `WF_ANCHORS` trong `cli/lib/workflows.mjs`, khối `workflow_result:`/`orchestrator_result:`, bảng Registry và bảng "Yêu cầu chạy trực tiếp bằng skill" của orchestrator.
- Ở lại thân: hành động chính, gate, ràng buộc cấm, điều kiện dừng, người thực hiện. Đi reference: nhánh hiếm (không shell, không tool subagent, không trình duyệt), cơ chế chi tiết, danh sách dài, ví dụ, bảng lỗi chi tiết. Mỗi chỗ cắt để lại câu trỏ "<khi nào> → đọc `references/<file>.md`, mục <tên mục>".
- Chuyển, không xoá: câu rời thân có mặt nguyên nghĩa trong `references/` của chính workflow; ngoại lệ duy nhất là câu chỉ nhắc lại luật của reference `plan-execution` thì thay bằng câu trỏ tới file và mục đó (`core/skills/plan-execution/references/<file>.md`).
- Reference: mỗi `workflows/<slug>/references/*.md` được `WORKFLOW.md` nêu `references/<tên>`; file > 100 dòng có `## Mục lục` ngay trước H2 đầu tiên, mỗi H2 một dòng `- <tiêu đề>` nguyên văn, không link anchor. Tên file theo chủ đề.
- Pin: chỉ đổi nguồn đọc (thân → `ctx.wfText(slug)` hoặc thân + reference cụ thể) hoặc vị trí kiểm (câu trỏ trong Bước N + nội dung trong reference); không xoá pin, không nới regex; số `ok(` mỗi file không giảm.
- Trước khi sửa `workflows/`: đọc skill dự án `.claude/skills/aip-add-content/SKILL.md`.
- Implementer task `DOCS` chạy `model: sonnet` (rút gọn điều phối nhạy hành vi, không phải docs cơ học); reviewer task `DOCS` chạy `sonnet`.
- Version: không bump ở Task 2–6; giữa Task 2 và Task 7 contract `versions lock khớp build` đỏ là bình thường.
- `node test/validate.mjs --build` trong worktree này đỏ `P4e AC1.3` do `.claude/aip-gate.json` mode `confined` của checkout chính; mọi đỏ khác phải sửa. Full suite chạy trên bản clone sạch ở Task 7.
- Commit: qua skill `git-workflow`, header tiếng Anh `type(scope): summary`, body tiếng Việt có dấu, `git commit -F`, không `Co-Authored-By`. Worktree `.claude/worktrees/workflow-token-budget`, nhánh `feature/workflow-token-budget`; không push, không merge trước G3.
- Mỗi lệnh Bash một lần gọi; Windows: không `rm -rf` thư mục có junction.
- Eval: `--max-cost-usd 35` cho lượt đầy đủ, `--max-cost-usd 15` cho lượt chạy lại; không sửa case hay `evals/baseline/workflows.json`.

## Review Focus
- Luật bị mất khi rút gọn (nhánh hiếm, ràng buộc cấm, giới hạn số vòng, điều kiện `misrouted`/`blocked`): đối chiếu từng câu bị cắt với reference ở review Task 2–6 (AC1.4); eval chỉ phủ 19 case.
- Câu trỏ không nói khi nào phải đọc reference, làm model bỏ qua nhánh: review Task 2–6.
- Pin bị nới khi đổi nguồn đọc (regex ngắn đi, `ok` gộp lại): đếm `ok(` trước/sau mỗi file pin ở review Task 2–6.
- Orchestrator: Registry hay bảng chạy trực tiếp bị đổi làm `route.mjs`/`55-routing` lệch: `node test/route.test.mjs` và contract `55-routing` ở Task 6.
- Eval tụt ở case trigger do `description` đổi nhầm: `git diff` frontmatter rỗng ở Task 2–6 và kết quả `compare` ở Task 8.

### Task 1: Contract ngân sách workflow
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15 phút
**Phủ AC:** AC1.1, AC1.3
**Files:**
- Modify: `test/contract/50-workflows.contract.mjs`
- Modify: `test/contract/81-references.contract.mjs` (Ruling task 1: file không export hàm kiểm mục lục, nên áp luật cho `workflows/*/references` ngay trong file đó thay vì chép hàm)
- Test: `test/contract/50-workflows.contract.mjs`

**Interfaces:**
- Consumes: `ctx.workflows.stages` (`id`, `dir`), `ctx.claudeDir`; cách kiểm mục lục của `test/contract/81-references.contract.mjs`
- Produces: các `ok` ngưỡng/reference/mục lục, oracle cho Task 2–6

- [ ] **Step 1:** đọc `81-references.contract.mjs`; tái dùng hàm kiểm mục lục nếu đã export, không thì chép phần nhỏ cần thiết.
- [ ] **Step 2:** thêm hàm thuần kiểm ngưỡng (văn bản, ngưỡng → lỗi kèm số ký tự hiện tại và ngưỡng), hàm kiểm reference một cấp (thân `WORKFLOW.md`, tên file → có `references/<tên>` không); thêm `ok` trên cây thật cho 5 workflow và mọi `workflows/*/references/*.md`.
- [ ] **Step 3:** thêm fixture trong file: văn bản 15.000 ký tự bị bắt, 14.999 qua; reference không được nêu bị bắt; mục lục thiếu một H2 bị bắt.
- [ ] **Step 4:** chạy `node test/validate.mjs --build --only workflows`; mong đợi fixture xanh, 5 `ok` ngưỡng đỏ, các `ok` reference hiện có xanh hoặc đỏ đúng lý do (ghi số đỏ vào ledger làm `tdd.red`).
- [ ] **Step 5:** commit qua `git-workflow` (`test(contract): add workflow size budget and one-level references`), body nêu contract đỏ cho tới Task 6.

### Task 2: Rút gọn `workflow-feature`
**Kind:** DOCS
**TDD:** không — oracle là contract Task 1 và các pin sẵn có
**Ước lượng:** 45 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC2.1
**Files:**
- Modify: `workflows/feature/WORKFLOW.md`
- Modify: `workflows/feature/references/error-matrix.md`
- Create: `workflows/feature/references/baseline-routing.md`
- Create: `workflows/feature/references/checkpoints.md`
- Create: `workflows/feature/references/clarify.md`
- Create: `workflows/feature/references/documents.md`
- Create: `workflows/feature/references/final-review.md`
- Create: `workflows/feature/references/finish-branch.md`
- Create: `workflows/feature/references/plan-step.md`
- Create: `workflows/feature/references/task-loop.md`
- Create: `workflows/feature/references/ui-check.md`
- Modify: `test/context.mjs` (Ruling task 2: helper featureSteps)
- Modify: `test/content/06-workflow-fixes.pin.mjs`
- Modify: `test/content/08-publish.pin.mjs`
- Modify: `test/content/14-task-breakdown-integration.pin.mjs`
- Modify: `test/content/31-workflow-self-sufficient.pin.mjs`
- Modify: `test/content/33-request-parts.pin.mjs`
- Modify: `test/content/37-eval-findings.pin.mjs`
- Modify: `test/content/38-scope-discipline.pin.mjs`
- Modify: `test/content/41-finish-merge-edge-cases.pin.mjs`
- Modify: `test/content/43-progress-plan-quality.pin.mjs`
- Modify: `test/content/48-ask-execution-mode.pin.mjs`
- Modify: `test/content/48-enrich-core.pin.mjs`
- Modify: `test/content/53-reasoning-review.pin.mjs`
- Modify: `test/content/54-codegen-compat.pin.mjs`
- Modify: `test/content/54-frontend-ui-verify.pin.mjs`
- Modify: `test/content/57-fe-ui-inventory.pin.mjs`
- Test: `test/contract/50-workflows.contract.mjs`

**Interfaces:**
- Consumes: oracle Task 1; `ctx.wfText('feature')` của `test/context.mjs`
- Produces: thân `WORKFLOW.md` gọn và các file reference mà Task 7 (spec R32) và Task 8 (eval) dựa vào

- [ ] **Step 1:** đọc `aip-add-content`, toàn bộ `workflows/feature/WORKFLOW.md`, `references/`, và `core/skills/plan-execution/references/{task-loop,finish,inline,ask-user}.md` để biết câu nào đã có nguồn ở đó.
- [ ] **Step 2:** viết lại từng trường theo Global Constraints; chuyển phần cắt vào reference theo chủ đề; bảng lỗi chi tiết vào `error-matrix.md`; thêm câu trỏ có điều kiện.
- [ ] **Step 3:** `npm run build`, đo `SKILL.md` build (≤ 14.999, đích ~14.000); `git diff --stat 54a3e9f5 -- workflows/feature/graph.json` rỗng; so heading với `54a3e9f5`.
- [ ] **Step 4:** chạy `node test/validate.mjs --build`; pin đỏ vì câu đã chuyển thì đổi nguồn đọc theo Global Constraints; đỏ vì câu bị mất thì đưa câu về reference, không sửa pin.
- [ ] **Step 5:** báo số ký tự trước/sau, danh sách câu thay bằng trỏ `plan-execution` (kèm file và mục), số `ok(` trước/sau mỗi pin đã sửa.

### Task 3: Rút gọn `workflow-bugfix`
**Kind:** DOCS
**TDD:** không — oracle là contract Task 1 và pin sẵn có
**Ước lượng:** 30 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC2.1
**Files:**
- Modify: `workflows/bugfix/WORKFLOW.md`
- Modify: `workflows/bugfix/references/error-matrix.md`
- Create: `workflows/bugfix/references/baseline-routing.md`
- Create: `workflows/bugfix/references/commit.md`
- Create: `workflows/bugfix/references/evidence.md`
- Create: `workflows/bugfix/references/fix.md`
- Create: `workflows/bugfix/references/reproduce.md`
- Create: `workflows/bugfix/references/root-cause.md`
- Modify: `test/context.mjs` (Ruling task 3: gộp helper ghép trường bước dùng chung)
- Modify: `test/content/31-workflow-self-sufficient.pin.mjs`
- Modify: `test/content/32-superpowers-gap.pin.mjs`
- Modify: `test/content/54-bugfix-gates.pin.mjs`
- Modify: `test/content/57-fe-ui-inventory.pin.mjs`
- Modify: `test/content/06-workflow-fixes.pin.mjs`
- Modify: `test/content/07-fix-skills.pin.mjs`
- Modify: `test/content/08-publish.pin.mjs`
- Test: `test/contract/50-workflows.contract.mjs`

**Interfaces:**
- Consumes: oracle Task 1; `ctx.wfText('bugfix')`
- Produces: thân gọn và reference của bugfix

- [ ] **Step 1:** như Task 2 Step 1 cho `workflows/bugfix/`; giữ nguyên các câu R25 nêu trong `docs/specs/workflows/spec.md` ở thân hoặc reference (hàng cấm bỏ ⏸/Bước 8 nằm trong bảng lỗi).
- [ ] **Step 2–5:** như Task 2 Step 2–5 cho bugfix.

### Task 4: Rút gọn `workflow-security-review`
**Kind:** DOCS
**TDD:** không — oracle là contract Task 1 và pin sẵn có
**Ước lượng:** 30 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC2.1
**Files:**
- Modify: `workflows/security-review/WORKFLOW.md`
- Modify: `workflows/security-review/references/error-matrix.md`
- Create: `workflows/security-review/references/baseline-routing.md`
- Create: `workflows/security-review/references/regression-test.md`
- Create: `workflows/security-review/references/fix.md`
- Create: `workflows/security-review/references/re-scan.md`
- Create: `workflows/security-review/references/secret-revocation.md`
- Modify: `test/context.mjs`
- Modify: `test/content/31-workflow-self-sufficient.pin.mjs`
- Modify: `test/content/55-golive-security-gate.pin.mjs`
- Modify: `test/content/06-workflow-fixes.pin.mjs`
- Modify: `test/content/07-fix-skills.pin.mjs`
- Test: `test/contract/50-workflows.contract.mjs`

**Interfaces:**
- Consumes: oracle Task 1; `ctx.wfText('security-review')`
- Produces: thân gọn và reference của security-review

- [ ] **Step 1–5:** như Task 2 cho `workflows/security-review/`; pin `55-golive-security-gate` đếm "retest pentest" đúng một lần trong `WORKFLOW.md`: giữ bất biến đó (một lần trong thân, hoặc đổi pin sang đếm một lần trong thân + reference nếu câu chuyển).

### Task 5: Rút gọn `workflow-performance`
**Kind:** DOCS
**TDD:** không — oracle là contract Task 1 và pin sẵn có
**Ước lượng:** 30 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC2.1
**Files:**
- Modify: `workflows/performance/WORKFLOW.md`
- Modify: `workflows/performance/references/error-matrix.md`
- Modify: `workflows/performance/references/frontend.md`
- Create: `workflows/performance/references/baseline-routing.md`
- Create: `workflows/performance/references/baseline.md`
- Create: `workflows/performance/references/profile.md`
- Create: `workflows/performance/references/optimize.md`
- Create: `workflows/performance/references/benchmark.md`
- Modify: `test/content/09-backend-performance.pin.mjs`
- Modify: `test/content/12-frontend-performance.pin.mjs`
- Modify: `test/content/31-workflow-self-sufficient.pin.mjs`
- Modify: `test/content/07-fix-skills.pin.mjs`
- Test: `test/contract/50-workflows.contract.mjs`

**Interfaces:**
- Consumes: oracle Task 1; `ctx.wfText('performance')`
- Produces: thân gọn và reference của performance

- [ ] **Step 1–5:** như Task 2 cho `workflows/performance/`.

### Task 6: Rút gọn `workflow-orchestrator`
**Kind:** DOCS
**TDD:** không — oracle là contract Task 1, `55-routing`, `route.test.mjs`
**Ước lượng:** 30 phút
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC2.1
**Files:**
- Modify: `workflows/orchestrator/WORKFLOW.md`
- Create: `workflows/orchestrator/references/route-brief.md`
- Create: `workflows/orchestrator/references/routing-log.md`
- Create: `workflows/orchestrator/references/confirm.md`
- Create: `workflows/orchestrator/references/install-check.md`
- Create: `workflows/orchestrator/references/result-synthesis.md`
- Create: `workflows/orchestrator/references/error-matrix.md`
- Modify: `test/content/32-superpowers-gap.pin.mjs`
- Modify: `test/content/36-brainstorming-routing.pin.mjs`
- Modify: `test/content/15-workflow-pruning.pin.mjs`
- Modify: `test/contract/55-routing.contract.mjs`
- Test: `test/contract/50-workflows.contract.mjs`, `test/route.test.mjs`

**Interfaces:**
- Consumes: oracle Task 1; `registrySignals`, `parseRegistry` của `cli/lib/workflows.mjs`; `core/skills/brainstorming/scripts/route.mjs`
- Produces: thân gọn và reference của orchestrator

- [ ] **Step 1–5:** như Task 2 cho `workflows/orchestrator/`; Registry và bảng "Yêu cầu chạy trực tiếp bằng skill" giữ nguyên byte ở thân; chạy thêm `node test/route.test.mjs`. Sau task này contract Task 1 phải xanh hoàn toàn.

### Task 7: Version, lock, spec sống
**Kind:** TOOLING
**TDD:** không — oracle là contract `versions lock khớp build` và `check-request.mjs`
**Ước lượng:** 20 phút (cộng full suite trên clone)
**Phủ AC:** AC4.1, AC4.2
**Files:**
- Modify: `workflows/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Modify: `docs/specs/workflows/spec.md`
- Test: `test/validate.mjs`

**Interfaces:**
- Consumes: nội dung Task 2–6
- Produces: version 3.18.0 và lock cho Task 8 và G3

- [ ] **Step 1:** bump `workflows/.manifest.json` 3.17.7 → 3.18.0; `npm run build`; `node cli/lib/versions.mjs --lock`.
- [ ] **Step 2:** thêm `workflows/R32` vào `docs/specs/workflows/spec.md` (ngân sách 14.999 ký tự `SKILL.md` build, reference một cấp có mục lục, contract khoá; Nguồn: design này) và dòng Lịch sử; đổi `Cập nhật:`.
- [ ] **Step 3:** `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-02-workflow-token-budget/ --base master`; `npm test` trên bản clone sạch của nhánh (exit 0).
- [ ] **Step 4:** commit qua `git-workflow` (`chore(workflows): bump to 3.18.0 and record R32`).

### Task 8: Eval workflows và số đo sau
**Kind:** TOOLING
**TDD:** không — oracle là `eval-baseline.mjs compare`
**Ước lượng:** 60–90 phút chạy nền, khoảng 17 USD
**Phủ AC:** AC3.1
**Files:**
- Modify: `docs/requests/2026-12-02-workflow-token-budget/design.md`
- Test: `scripts/eval-baseline.mjs`

**Interfaces:**
- Consumes: build Task 7
- Produces: kết quả `compare` cho review cuối và G3

- [ ] **Step 1:** `node scripts/eval-run.mjs --plugin workflows --runs 3 --max-cost-usd 35 --scaffold` (chạy nền; 14/19 case có `case.yaml` cần `--scaffold`); ghi chi phí thật vào ledger.
- [ ] **Step 2:** `node scripts/eval-baseline.mjs compare --plugin workflows`; thoát 2 → chạy lại case được liệt kê bằng `--case` (`--max-cost-usd 15`) rồi `compare --rerun evals/workflows/results/<report>.json`; thoát 1 → đọc transcript case trượt, quay về task của workflow đó (không sửa case, không nới cổng).
- [ ] **Step 3:** đo lại 5 `SKILL.md` build (ký tự, /3) và token thật bằng hiệu số `usage` của `claude -p --model sonnet --output-format json` như design; điền cột "Sau" của bảng Số đo.
- [ ] **Step 4:** commit qua `git-workflow` (`docs(requests): record workflow budget measurements`).
