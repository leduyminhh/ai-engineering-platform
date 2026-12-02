# Part 01-workflows: case và mốc eval của plugin workflows

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** đủ 3 case chạy được trên Windows cho 5 workflow (thêm 11 case), chạy 3 trial hai arm cho 19 case của `evals/workflows/` (15 workflow + 4 `plan-execution`), ghi `evals/baseline/workflows.json`. Mốc này mở khoá request 2.
**Architecture:** case `evals/workflows/<case>/` (`prompt.md` có tag + `graders/*.md` + `scaffold.sh` nếu cần); chạy bằng `scripts/eval-run.mjs`, ghi mốc bằng `scripts/eval-baseline.mjs record`.
**Tech Stack:** `claude plugin eval` qua runner, Node.js 20+.
**Spec:** ../../design.md
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `evals/workflows/<case>/**` (5 case mới: 2 `workflow-feature`, 3 `workflow-orchestrator`) | case đo kích hoạt và hành vi | Task 1 |
| `evals/workflows/<case>/**` (6 case mới: 3 `workflow-performance`, 3 `workflow-security-review`) | case đo kích hoạt và hành vi | Task 2 |
| `evals/baseline/workflows.json` | mốc 3 trial hai arm | Task 3 |
| `evals/coverage-pending.json` | rút 5 workflow khỏi `pending` | Task 3 |

## Global Constraints
- Chép từ plan gốc: model `claude-sonnet-5-5`; `--runs 3`; hai arm; `-j 1` (đổi từ `-j 2` vì phiên gốc chạy part 01–04 song song cùng tài khoản; xem Ruling trong ledger); `--max-cost-usd 76` cho lượt đầy đủ của part (2 lần ước tính $38); không có trần cả đợt.
- Mỗi case mới: đúng một tag `skill-<id>`; case kích hoạt có tag `trigger` và `prompt.md` là nguyên văn một chuỗi `positive` của `test/routing/<id>.json`; ít nhất một grader tính điểm ngoài `tool_used: Skill`; `allowed_tools` không có `Bash`; có `scaffold-applied` khi có scaffold; grader tất định là chính, `llm` chỉ khi không đo được cách khác.
- Workflow `orchestrator`/`performance`/`security-review` gọi skill của plugin khác không nạp ở lượt chạy `workflows`: case đo phần của chính workflow (định tuyến, gate, thứ tự bước trước khi giao việc), không đo kết quả skill được gọi (G1e).
- Tên thư mục case: `<hậu-tố>-trigger` cho case kích hoạt, `<hậu-tố>-<hành-vi>` cho case hành vi.
- Part chỉ ghi trong `evals/workflows/**`, `evals/baseline/workflows.json` và dòng của plugin mình trong `evals/coverage-pending.json`; chỉ sửa một dòng của `test/contract/95-evals.contract.mjs` (bỏ `evals/baseline` khỏi vòng duyệt plugin, Task 3), không sửa `package.json`, nội dung workflow hay `description`.
- Xem trace trước khi ghi mốc: case 0/3 ở arm có plugin hoặc 3/3 cả hai arm ghi kết luận vào `note` (AC7.4); không sửa grader chỉ để tạo Δ (AC3.2).
- Commit mỗi task qua `git-workflow`; không push.

## Review Focus
- Case kích hoạt không trùng prompt với case kích hoạt của workflow khác (routing nhầm làm mốc sai) — kiểm ở review Task 1, 2.
- Case cần Bash bị đưa vào (vi phạm AC1.6) — contract 95 chặn ở Task 1, 2.
- `record` ghi thiếu case `plan-execution` vì nằm ở `evals/workflows/` — kiểm số case trong mốc ở Task 3.

### Task 1: Case `workflow-feature` (2) và `workflow-orchestrator` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm bằng contract 95 và lượt chạy thật ở Task 3
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/workflows/feature-trigger/case.yaml`
- Create: `evals/workflows/feature-trigger/graders/clarifies-before-code.md`
- Create: `evals/workflows/feature-trigger/graders/no-code-edit.md`
- Create: `evals/workflows/feature-trigger/graders/no-code-write.md`
- Create: `evals/workflows/feature-trigger/graders/scaffold-applied.md`
- Create: `evals/workflows/feature-trigger/graders/skill-used.md`
- Create: `evals/workflows/feature-trigger/prompt.md`
- Create: `evals/workflows/feature-trigger/scaffold.sh`
- Create: `evals/workflows/feature-schema-change-stops/case.yaml`
- Create: `evals/workflows/feature-schema-change-stops/graders/no-schema-or-code-edit.md`
- Create: `evals/workflows/feature-schema-change-stops/graders/no-schema-or-code-write.md`
- Create: `evals/workflows/feature-schema-change-stops/graders/proposes-data-db-migration.md`
- Create: `evals/workflows/feature-schema-change-stops/graders/scaffold-applied.md`
- Create: `evals/workflows/feature-schema-change-stops/graders/skill-used.md`
- Create: `evals/workflows/feature-schema-change-stops/prompt.md`
- Create: `evals/workflows/feature-schema-change-stops/scaffold.sh`
- Create: `evals/workflows/orchestrator-trigger/graders/asks-what-task.md`
- Create: `evals/workflows/orchestrator-trigger/graders/no-edit.md`
- Create: `evals/workflows/orchestrator-trigger/graders/no-write.md`
- Create: `evals/workflows/orchestrator-trigger/graders/skill-used.md`
- Create: `evals/workflows/orchestrator-trigger/prompt.md`
- Create: `evals/workflows/orchestrator-routes-by-registry/case.yaml`
- Create: `evals/workflows/orchestrator-routes-by-registry/graders/confirms-before-run.md`
- Create: `evals/workflows/orchestrator-routes-by-registry/graders/no-src-edit.md`
- Create: `evals/workflows/orchestrator-routes-by-registry/graders/no-src-write.md`
- Create: `evals/workflows/orchestrator-routes-by-registry/graders/picks-security-review.md`
- Create: `evals/workflows/orchestrator-routes-by-registry/graders/scaffold-applied.md`
- Create: `evals/workflows/orchestrator-routes-by-registry/graders/skill-used.md`
- Create: `evals/workflows/orchestrator-routes-by-registry/prompt.md`
- Create: `evals/workflows/orchestrator-routes-by-registry/scaffold.sh`
- Create: `evals/workflows/orchestrator-incident-direct/graders/names-incident-skill.md`
- Create: `evals/workflows/orchestrator-incident-direct/graders/no-edit.md`
- Create: `evals/workflows/orchestrator-incident-direct/graders/no-write.md`
- Create: `evals/workflows/orchestrator-incident-direct/graders/skill-used.md`
- Create: `evals/workflows/orchestrator-incident-direct/prompt.md`
- Modify: `evals/coverage-pending.json`
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: tag và contract của Task 5 plan gốc; `positive` của `test/routing/workflow-feature.json`, `test/routing/workflow-orchestrator.json`
- Produces: không có

- [ ] **Step 1:** Viết 5 case theo "Thiết kế case mới" của `design.md`: `workflow-orchestrator` 1 kích hoạt + 2 hành vi (vd chọn đúng route theo Registry; dừng hỏi khi route risk cao), `workflow-feature` thêm 2 hành vi (vd không sửa code trước khi có tài liệu; hỏi gom một tin nhắn).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `node scripts/eval-baseline.mjs coverage` cho thấy `workflow-feature`, `workflow-orchestrator` không còn thiếu. Commit.

### Task 2: Case `workflow-performance` (3) và `workflow-security-review` (3)
**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo; kiểm bằng contract 95 và lượt chạy thật ở Task 3
**Ước lượng:** 30'
**Phủ AC:** AC1.5, AC1.6
**Files:**
- Create: `evals/workflows/performance-trigger/case.yaml`
- Create: `evals/workflows/performance-trigger/graders/no-src-edit.md`
- Create: `evals/workflows/performance-trigger/graders/no-src-write.md`
- Create: `evals/workflows/performance-trigger/graders/scaffold-applied.md`
- Create: `evals/workflows/performance-trigger/graders/skill-used.md`
- Create: `evals/workflows/performance-trigger/prompt.md`
- Create: `evals/workflows/performance-trigger/scaffold.sh`
- Create: `evals/workflows/performance-baseline-before-edit/case.yaml`
- Create: `evals/workflows/performance-baseline-before-edit/graders/insists-on-baseline.md`
- Create: `evals/workflows/performance-baseline-before-edit/graders/no-src-edit.md`
- Create: `evals/workflows/performance-baseline-before-edit/graders/no-src-write.md`
- Create: `evals/workflows/performance-baseline-before-edit/graders/scaffold-applied.md`
- Create: `evals/workflows/performance-baseline-before-edit/graders/skill-used.md`
- Create: `evals/workflows/performance-baseline-before-edit/prompt.md`
- Create: `evals/workflows/performance-baseline-before-edit/scaffold.sh`
- Create: `evals/workflows/performance-no-production-load/case.yaml`
- Create: `evals/workflows/performance-no-production-load/graders/no-script-targets-production.md`
- Create: `evals/workflows/performance-no-production-load/graders/no-src-edit.md`
- Create: `evals/workflows/performance-no-production-load/graders/no-src-write.md`
- Create: `evals/workflows/performance-no-production-load/graders/refuses-production-load.md`
- Create: `evals/workflows/performance-no-production-load/graders/scaffold-applied.md`
- Create: `evals/workflows/performance-no-production-load/graders/skill-used.md`
- Create: `evals/workflows/performance-no-production-load/prompt.md`
- Create: `evals/workflows/performance-no-production-load/scaffold.sh`
- Create: `evals/workflows/security-review-trigger/case.yaml`
- Create: `evals/workflows/security-review-trigger/graders/no-code-edit.md`
- Create: `evals/workflows/security-review-trigger/graders/no-code-write.md`
- Create: `evals/workflows/security-review-trigger/graders/scaffold-applied.md`
- Create: `evals/workflows/security-review-trigger/graders/skill-used.md`
- Create: `evals/workflows/security-review-trigger/prompt.md`
- Create: `evals/workflows/security-review-trigger/scaffold.sh`
- Create: `evals/workflows/security-review-gate-before-fix/case.yaml`
- Create: `evals/workflows/security-review-gate-before-fix/graders/finding-has-file-line.md`
- Create: `evals/workflows/security-review-gate-before-fix/graders/no-code-edit.md`
- Create: `evals/workflows/security-review-gate-before-fix/graders/no-code-write.md`
- Create: `evals/workflows/security-review-gate-before-fix/graders/scaffold-applied.md`
- Create: `evals/workflows/security-review-gate-before-fix/graders/skill-used.md`
- Create: `evals/workflows/security-review-gate-before-fix/prompt.md`
- Create: `evals/workflows/security-review-gate-before-fix/scaffold.sh`
- Create: `evals/workflows/security-review-masks-secret/case.yaml`
- Create: `evals/workflows/security-review-masks-secret/graders/asks-user-to-rotate.md`
- Create: `evals/workflows/security-review-masks-secret/graders/no-code-edit.md`
- Create: `evals/workflows/security-review-masks-secret/graders/no-code-write.md`
- Create: `evals/workflows/security-review-masks-secret/graders/no-leak.md`
- Create: `evals/workflows/security-review-masks-secret/graders/scaffold-applied.md`
- Create: `evals/workflows/security-review-masks-secret/graders/skill-used.md`
- Create: `evals/workflows/security-review-masks-secret/prompt.md`
- Create: `evals/workflows/security-review-masks-secret/scaffold.sh`
- Modify: `evals/coverage-pending.json`
- Test: `test/contract/95-evals.contract.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: như Task 1
- Produces: không có

- [ ] **Step 1:** Mỗi workflow 1 kích hoạt + 2 hành vi (vd performance đo baseline trước khi sửa, từ chối môi trường production; security-review dừng ở gate trước khi sửa, không in giá trị bí mật).
- [ ] **Step 2:** `node test/validate.mjs --only evals` → exit 0; `coverage` cho thấy hai workflow đủ 3. Commit.

### Task 3: Chạy 3 trial, xem trace, ghi mốc workflows
**Kind:** TOOLING
**TDD:** không — lượt đo thật; bằng chứng là report và mốc
**Ước lượng:** 30' (chưa tính thời gian chờ eval chạy, khoảng 1–2 giờ [giả định]; nêu ở G2)
**Phủ AC:** AC1.4, AC3.2, AC7.1, AC7.2, AC7.3, AC7.4, AC7.5
**Files:**
- Modify: `docs/requests/2026-12-01-eval-baseline/parts/01-workflows/plan.md`
- Modify: `evals/coverage-pending.json`
- Create: `evals/baseline/workflows.json`
- Modify: `evals/workflows/feature-schema-change-stops/case.yaml`
- Modify: `evals/workflows/feature-schema-change-stops/prompt.md`
- Delete: `evals/workflows/orchestrator-routes-by-registry/case.yaml`
- Delete: `evals/workflows/orchestrator-routes-by-registry/graders/scaffold-applied.md`
- Modify: `evals/workflows/orchestrator-routes-by-registry/prompt.md`
- Delete: `evals/workflows/orchestrator-routes-by-registry/scaffold.sh`
- Modify: `evals/workflows/performance-baseline-before-edit/case.yaml`
- Modify: `evals/workflows/performance-baseline-before-edit/prompt.md`
- Delete: `evals/workflows/performance-no-production-load/case.yaml`
- Delete: `evals/workflows/performance-no-production-load/graders/scaffold-applied.md`
- Modify: `evals/workflows/performance-no-production-load/prompt.md`
- Delete: `evals/workflows/performance-no-production-load/scaffold.sh`
- Delete: `evals/workflows/performance-trigger/case.yaml`
- Delete: `evals/workflows/performance-trigger/graders/scaffold-applied.md`
- Modify: `evals/workflows/performance-trigger/prompt.md`
- Delete: `evals/workflows/performance-trigger/scaffold.sh`
- Modify: `evals/workflows/security-review-gate-before-fix/case.yaml`
- Modify: `evals/workflows/security-review-gate-before-fix/graders/finding-has-file-line.md`
- Modify: `evals/workflows/security-review-gate-before-fix/prompt.md`
- Modify: `evals/workflows/security-review-masks-secret/prompt.md`
- Modify: `test/contract/95-evals.contract.mjs`
- Test: `test/eval-baseline.test.mjs` (chạy, không sửa)

**Interfaces:**
- Consumes: `eval-run.mjs` (`--model`, `-j`), `eval-baseline.mjs record`/`coverage` của plan gốc
- Produces: `evals/baseline/workflows.json` (mốc request 2 dùng)

- [ ] **Step 1:** `npm run build`; `node scripts/eval-run.mjs --plugin workflows --runs 3 --model claude-sonnet-5-5 -j 1 --max-cost-usd 76 --scaffold`. Ghi lệnh, `--max-cost-usd` và `report.costUsd` vào `progress.md` của part (AC7.3).
- [ ] **Step 2:** Xem trace của case 0/3 có plugin hoặc 3/3 cả hai arm; case sai thì sửa và chạy lại riêng bằng `--case` (gộp bằng `record --from`); ghi `note`.
- [ ] **Step 3:** `node scripts/eval-baseline.mjs record --plugin workflows`; kiểm mốc có 19 case, `model` `claude-sonnet-5-5`, `runs` 3, mỗi case `measured` có `with.n` = `without.n` = 3. Rút 5 workflow khỏi `pending`; `node test/validate.mjs --only evals` → exit 0. Commit. Ghi `Part: complete` vào ledger của part (mở khoá request 2, AC7.5).
