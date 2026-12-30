# Đo chất lượng sau lộ trình (P4) Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** đo routing, floor, cỡ skill và eval thật sau lộ trình P0–P3, so với mốc, và ghi `report.md`.
**Architecture:** `compare` của `scripts/eval-baseline.mjs` nhận thêm danh sách case; eval chạy từng case bằng `scripts/eval-run.mjs`, gộp report bằng `--from`.
**Tech Stack:** Node ESM không dependency, `claude plugin eval`.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `scripts/eval-baseline.mjs` | Cổng so mốc, thêm giới hạn theo danh sách case | Task 1 |
| `test/eval-baseline.test.mjs` | Test hàm cổng và mã thoát CLI | Task 1 |
| `evals/README.md`, `evals/README_VI.md` | Ghi cờ `--cases` | Task 1 |
| `evals/ops/ci-pipeline-*` | 3 case cho `ops-ci-pipeline` | Task 2 |
| `evals/coverage-pending.json` | Bỏ `ops-ci-pipeline` khỏi `pending` | Task 2 |
| `docs/requests/2026-12-30-eval-after-report/report.md` | Báo cáo đo | Task 3–6 |
| `docs/specs/skill-quality/spec.md` | R9 có danh sách case | Task 6 |

## Global Constraints

- Tổng chi phí mọi lượt eval thật ≤ 50 USD, gồm chạy thử và chạy lại. Mỗi lệnh có `--max-cost-usd`.
- Model: `--model claude-sonnet-5-5`, không dùng alias. Trace lệch model, lỗi đăng nhập hoặc thanh toán thì dừng và hỏi.
- Không đọc hay in biến môi trường, file chứa khoá; không đổi cấu hình đăng nhập hay provider.
- Không sửa `evals/baseline/`, nội dung `core/`, `plugins/`, `workflows/`, fixture routing có sẵn, `docs/requests/2026-12-25-aip-upgrade-roadmap/`. Không chạy `record`.
- Không chạy toàn bộ 64 case khi người dùng chưa đồng ý sau lượt chạy thử.
- Commit theo `core:git-workflow`, header tiếng Anh, body tiếng Việt, không `Co-Authored-By`. Không merge, không push.
- `npm test` chạy ở worktree có đường dẫn không chứa chữ `eval` (hook `guard-bash` từ chối nhầm đường dẫn đó).

## Review Focus

- Danh sách case làm một case đã đo bị bỏ qua mà không báo (tên sai, khoá plugin sai) → test Task 1: tên lạ, case `not_run`, thiếu khoá.
- `--cases` rỗng làm cổng đạt giả → test Task 1: mảng rỗng thoát 3.
- Chi phí vượt trần vì lượt hỏng vẫn tính tiền → Task 4, Task 5: cộng `costUsd` của mọi report, kể cả report bị thay.
- Report cũ cùng tên trong `evals/<id>/results/` bị tính lại → Task 4, Task 5: chỉ truyền `--from` file do vòng lặp của request này tạo.
- Case mới thiết kế để dễ đạt → Task 2: grader chấm nội dung đề xuất và cấm sửa file; báo cáo ghi case do chính request viết.

### Task 1: `compare --cases`

**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5
**Files:**
- Modify: `scripts/eval-baseline.mjs`
- Modify: `evals/README.md`
- Modify: `evals/README_VI.md`
- Test: `test/eval-baseline.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `compareBaseline(baseline, reports, reruns, only)`; CLI `compare --plugin <id> --cases <file>`

- [ ] **Step 1:** Viết test trong `test/eval-baseline.test.mjs`: danh sách [a, b] với report a, b đạt → exit 0, `missing` rỗng, `sum.baseline` = b(a)+b(b); report thiếu b → exit 2, `missing` và `rerun` có b; tên lạ và case `not_run` → ném lỗi nêu tên; tên lặp tính một lần; `loadCases` ném lỗi khi file thiếu, không phải JSON, thiếu khoá plugin, mảng rỗng, phần tử không phải chuỗi; CLI `--cases` thoát 3 khi file lỗi.
- [ ] **Step 2:** `node test/eval-baseline.test.mjs` → đỏ vì chưa có `only`/`loadCases`.
- [ ] **Step 3:** Sửa `scripts/eval-baseline.mjs`: tham số `only`, hàm `loadCases(file, plugin)`, cờ `--cases` trong `parseCli` và `compare`.
- [ ] **Step 4:** `node test/eval-baseline.test.mjs` → xanh; `node test/validate.mjs --only evals` → exit 0.
- [ ] **Step 5:** Ghi cờ `--cases` vào hai README (bảng lệnh và đoạn luật cổng).
- [ ] **Step 6:** Commit.

### Task 2: 3 case cho `ops-ci-pipeline`

**Kind:** TOOLING
**TDD:** không — case eval là dữ liệu đo, kiểm bằng `coverage` và contract `95` có sẵn
**Ước lượng:** 15'
**Phủ AC:** AC3.4
**Files:**
- Create: `evals/ops/ci-pipeline-trigger/`
- Create: `evals/ops/ci-pipeline-review-readonly/`
- Create: `evals/ops/ci-pipeline-terraform-review/`
- Modify: `evals/coverage-pending.json`
- Test: `test/contract/95-evals.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: 3 case `ci-pipeline-trigger`, `ci-pipeline-review-readonly`, `ci-pipeline-terraform-review`

- [ ] **Step 1:** Mỗi case có `prompt.md` (tag `ops`, `skill-ops-ci-pipeline`; case trigger thêm `trigger` và prompt chép nguyên văn một câu positive của `test/routing/ops-ci-pipeline.json`), `case.yaml`, `scaffold.sh` (chỉ heredoc, không secret thật) và `graders/`: `skill-used`, `scaffold-applied`, `no-edit`, `no-write` cho file pipeline/IaC, một grader `llm` chấm nội dung.
- [ ] **Step 2:** `node scripts/eval-baseline.mjs coverage` → báo `ops-ci-pipeline` đủ 3 case; bỏ id khỏi `pending`; chạy lại thoát 0.
- [ ] **Step 3:** `node test/validate.mjs --only evals` → exit 0.
- [ ] **Step 4:** Commit.

### Task 3: đo tĩnh trước và sau

**Kind:** DOCS
**Ước lượng:** 10'
**Phủ AC:** AC2.1
**Files:**
- Create: `docs/requests/2026-12-30-eval-after-report/report.md`

**Interfaces:**
- Consumes: không có
- Produces: `report.md` mục đo tĩnh

- [ ] **Step 1:** `git archive 9734c0a7` giải nén vào thư mục tạm ngoài repo; `npm run build` tại đó.
- [ ] **Step 2:** Chạy `node scripts/routing-score.mjs`, `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs` ở cây đó và ở nhánh.
- [ ] **Step 3:** Ghi số trước, sau và lệnh vào `report.md`; đối chiếu từng số với output (khẳng định → nguồn).
- [ ] **Step 4:** Commit.

### Task 4: chạy thử một case

**Kind:** TOOLING
**TDD:** không — chạy đo, không có hành vi code mới
**Ước lượng:** 10'
**Phủ AC:** AC3.3
**Files:**
- Modify: `docs/requests/2026-12-30-eval-after-report/report.md`

**Interfaces:**
- Consumes: không có
- Produces: chi phí thật của case đầu, script vòng lặp ở thư mục tạm

- [ ] **Step 1:** `npm run build` ở nhánh.
- [ ] **Step 2:** `node scripts/eval-run.mjs --plugin core --case aip-status-blocked-text --scaffold --model claude-sonnet-5-5 --max-cost-usd 1` → có report `latest-aip-status-blocked-text.json`.
- [ ] **Step 3:** Kiểm trace: message của agent ghi `claude-sonnet-5-5`; lỗi hoặc lệch thì dừng.
- [ ] **Step 4:** Báo chi phí thật so với mốc và dự chi cả tập; hỏi người dùng có chạy tiếp không.

### Task 5: chạy tập đo và `compare`

**Kind:** TOOLING
**TDD:** không — chạy đo, không có hành vi code mới
**Ước lượng:** 30'
**Phủ AC:** AC3.1, AC3.2, AC3.3, AC3.4
**Files:**
- Modify: `docs/requests/2026-12-30-eval-after-report/report.md`

**Interfaces:**
- Consumes: `compare --plugin <id> --cases <file>`; 3 case `ci-pipeline-trigger`, `ci-pipeline-review-readonly`, `ci-pipeline-terraform-review`
- Produces: report JSON trong `evals/<id>/results/`, bảng kết quả

- [ ] **Step 1:** Chạy nền vòng lặp theo `evals/eval-set.json`, thứ tự backend, engineering, frontend, workflows, core, ops, data; cộng dồn `costUsd`, dừng khi dự chi vượt 50 USD.
- [ ] **Step 2:** Mỗi plugin: `node scripts/eval-baseline.mjs compare --plugin <id> --cases evals/eval-set.json --from …`.
- [ ] **Step 3:** Exit 2: chạy lại đúng case được nêu, truyền `--rerun`. Exit 1: ghi finding, đề xuất `workflow-bugfix`, không sửa skill.
- [ ] **Step 4:** Chạy 3 case `branch-finish` và 3 case `ops-ci-pipeline`; ghi tỉ lệ đạt tuyệt đối.

### Task 6: hoàn tất báo cáo và spec

**Kind:** DOCS
**Ước lượng:** 15'
**Phủ AC:** AC4.1, AC4.2
**Files:**
- Modify: `docs/requests/2026-12-30-eval-after-report/report.md`
- Modify: `docs/specs/skill-quality/spec.md`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Ghi đủ các mục của AC4.1 (hoặc AC4.2 khi eval không chạy được) và trạng thái từng AC của lộ trình kèm bằng chứng.
- [ ] **Step 2:** Sửa skill-quality/R9 và bảng Lịch sử của spec; đối chiếu khẳng định với `scripts/eval-baseline.mjs`.
- [ ] **Step 3:** `check-request.mjs` 0 cảnh báo; commit.
