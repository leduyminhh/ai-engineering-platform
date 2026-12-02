# Eval nền Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** công cụ chung cho mốc eval: spike T0, runner nhận `--model`/`-j`/`cross-plugin`, `scripts/eval-baseline.mjs` (`record`, `compare`, `coverage`, `delta`), contract tag và tài liệu. Plan gốc chạy trước 7 part.
**Architecture:** script Node zero-dep, hàm thuần xuất ra để test; contract 95 đọc tag trong `prompt.md` và `evals/coverage-pending.json`.
**Tech Stack:** Node.js 20+ ESM, `node:test`/harness sẵn có của repo, `claude plugin eval` (CLI 2.1.325).
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `docs/requests/2026-12-01-eval-baseline/design.md` | ghi kết quả bảng "Spike T0" | Task 1 |
| `scripts/eval-run.mjs` | runner: `--model`, `-j`, bỏ case `cross-plugin`/`linux-only` | Task 2 |
| `test/eval-run.test.mjs` | test hàm thuần của runner | Task 2 |
| `scripts/eval-baseline.mjs` | đọc report, ghi mốc, cổng, coverage, delta (hàm thuần + CLI) | Task 3, 4, 5 |
| `test/eval-baseline.test.mjs` | test hàm thuần của `eval-baseline.mjs` (report giả, không gọi model) | Task 3, 4, 5 |
| `package.json` | thêm `node test/eval-baseline.test.mjs` vào chuỗi `test` | Task 3 |
| `test/contract/95-evals.contract.mjs` | kiểm tag `skill-<id>`/`hook-policy`/`trigger`, `allowed_tools`, đọc `evals/coverage-pending.json` | Task 5 |
| `evals/coverage-pending.json` | danh sách đích chưa đủ 3 case (`pending`) và miễn trừ (`exempt`) | Task 5 |
| `evals/*/*/prompt.md` (35 case hiện có) | thêm tag gán skill | Task 5 |
| `evals/README.md`, `evals/README_VI.md` | cờ mới, tag, mốc, cổng | Task 6 |
| `CLAUDE.md` | một dòng lệnh `eval-baseline.mjs` ở mục Commands | Task 6 |

## Global Constraints
- Model eval `claude-sonnet-5-5`; `--runs 3`; hai arm (`with-without`); `-j 2` mặc định (nguyên 1–8); `--max-cost-usd` mỗi lần chạy khoảng 2 lần ước tính (bảng "Ước tính chi phí từng part" của `design.md`); không có trần cả đợt.
- Tag: đúng một `skill-<id>` (hoặc đúng một `hook-policy`) mỗi case; `trigger` cho case kích hoạt; `cross-plugin` (bỏ mọi nền) và `linux-only` (bỏ trên Windows) không đếm vào 3.
- Trial pass = `run.passed === true` (chốt lại theo kết quả T0a); run có `error` khác null tính fail và tăng `errors`.
- Cổng: case đạt khi `r ≥ b − 1`; plugin đạt khi mọi case đạt và `Σ r ≥ Σ b − 1`; case `not_run` bỏ qua; case `measured` vắng ở report mới là trượt "thiếu"; exit 0 đạt, 2 cần chạy lại, 1 vẫn trượt sau `--rerun`; `compare` không ghi file.
- Schema mốc (khoá nguyên văn): cấp file `schema`, `plugin`, `runs`, `model`, `judgeModel`, `claudeVersion`, `ranAt`, `costUsd`, `totals` (`with`, `without`, `notRun`), `distinguishing`, `note`, `cases`; cấp case `skill`, `kind` (`trigger`|`behavior`|`hook-policy`), `status` (`measured`|`not_run`), `reason`, `regression`, `with`/`without` (`pass`, `n`, `errors`), `ranAt`, `claudeVersion`, `model`, `costUsd`, `note`.
- `evals/coverage-pending.json`: `{"pending": [<skill-id>…], "exempt": [{"skill": "<id>", "reason": "<lý do>"}]}`.
- Zero dependency, ESM, UTF-8 không BOM, LF; comment chỉ nói lý do, tiếng Việt có dấu.
- Không đổi `description` của skill; không bump `.manifest.json` (không đổi nội dung chiếu); contract 95 và `package.json` chỉ sửa ở plan gốc.
- Mỗi task ≥ 1 commit qua `git-workflow` (header tiếng Anh, body tiếng Việt, không `Co-Authored-By`); không push.
- `npm test` dừng ở `P4e AC1.3` trong checkout chính (`.claude/aip-gate.json` cục bộ): chạy suite hẹp của task; full suite chạy trên bản clone sạch ở bước kết thúc.

## Review Focus
- Run có `error` khác null phải tính fail và tăng `errors` (AC5.6) — test ở Task 3.
- `record --from a --from b`: report sau thắng theo tên case, case chỉ có ở report trước giữ nguyên (AC5.2) — test ở Task 3.
- Case `measured` vắng ở report mới khi chạy `--case` một phần phải là trượt "thiếu", không phải đạt (AC6.4) — test ở Task 4.
- Tag `skill-<id>` với `<id>` thuộc plugin khác thư mục case (trừ `plan-execution` ở `workflows`) phải là lỗi contract (AC1.3) — test ở Task 5.
- `skippedCaseDirs` bỏ `cross-plugin` trên mọi nền nhưng chỉ bỏ `linux-only` trên `win32` (AC4.4) — test ở Task 2.

### Task 1: Spike T0 (nghĩa `run.passed`, khoá `plugins`, lệnh `/`)
**Kind:** TOOLING
**TDD:** không — spike chạy thật để chốt giả định trước khi viết code; kết quả ghi vào tài liệu, không có code giữ lại
**Ước lượng:** 25'
**Phủ AC:** AC4.5
**Files:**
- Modify: `docs/requests/2026-12-01-eval-baseline/design.md`
- Test: không có (spike; bằng chứng là report của lượt chạy và bảng "Spike T0")

**Interfaces:**
- Consumes: không có
- Produces: kết quả bảng "Spike T0" (định nghĩa trial pass; `cross-plugin` chạy thật hay `not_run`; lệnh `/` chạy hay áp miễn trừ) mà Task 2, 3, 5 dùng

- [ ] **Step 1:** T0a: `node scripts/eval-run.mjs --plugin core --case secret-file-guard --runs 1 --max-cost-usd 1 --scaffold` (runner chưa có `--model`: chạy model mặc định, ghi rõ model trong kết quả). Đọc `evals/core/results/latest-secret-file-guard.json`: so `passed` của từng run với `graders[].passed`/`scored`. Kỳ vọng: `passed` = mọi grader `scored` đạt.
- [ ] **Step 2:** T0b: bản sao tạm ngoài repo của `backend/code-review-quiet-on-scan` thêm `plugins: [engineering]` vào `prompt.md` (không sửa repo); chạy 1 trial trần $1; xem trace có gọi được `engineering-quality-gate` không.
- [ ] **Step 3:** T0c: case tạm 1 trial (ngoài repo hoặc chưa commit) với prompt `/backend:backend-init` nối một chuỗi `positive` của `test/routing/backend-init.json`; trần $1; xem trace có Skill `backend-init` không; không chạy được thì thử `/backend-init`.
- [ ] **Step 4:** Điền cột "Kết quả" của bảng "Spike T0" (lệnh, `costUsd` thật, kết luận); tổng chi phí ≤ 3 USD. Xoá mọi file tạm. Commit.

### Task 2: Runner nhận `--model`, `-j` và bỏ case `cross-plugin`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC4.1, AC4.2, AC4.3, AC4.4
**Files:**
- Modify: `scripts/eval-run.mjs`
- Test: `test/eval-run.test.mjs`

**Interfaces:**
- Consumes: kết quả T0b (Task 1) — `cross-plugin` có bị bỏ hay không
- Produces: `parseArgs(argv)` trả thêm `model` (chuỗi | undefined) và `concurrency` (số, mặc định 2); `buildEvalArgs(a)` trả mảng đối số của `claude plugin eval`; `skippedCaseDirs(evalSrc, platform)` trả `{ dir, reason }[]`

- [ ] **Step 1:** Viết test đỏ trong `test/eval-run.test.mjs`: `buildEvalArgs` có `--model claude-sonnet-5-5` khi truyền, không có khi không truyền (AC4.1); `-j 2` mặc định, `--concurrency 3` → `-j 3`, `0`/`9`/`1.5` bị từ chối (AC4.2); `--model 'a b'` và `--model 'x;y'` ném lỗi (AC4.3); `skippedCaseDirs` với case `cross-plugin` và `linux-only` trên `linux` và `win32` (AC4.4, một test tham số hoá). Chạy `node test/eval-run.test.mjs` → đỏ.
- [ ] **Step 2:** Sửa `scripts/eval-run.mjs` theo Interfaces; nếu T0b kết luận khoá `plugins` nạp được plugin khác thì `cross-plugin` vẫn có trong bộ lọc nhưng hai case đó không mang tag (Task 5 quyết). Chạy `node test/eval-run.test.mjs` → xanh. Commit.

### Task 3: `eval-baseline.mjs record` và schema mốc
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC3.2, AC5.1, AC5.2, AC5.3, AC5.4, AC5.5, AC5.6, AC8.2
**Files:**
- Create: `scripts/eval-baseline.mjs`
- Create: `test/eval-baseline.test.mjs`
- Modify: `package.json`
- Test: `test/eval-baseline.test.mjs`

**Interfaces:**
- Consumes: định nghĩa trial pass từ T0a (Task 1)
- Produces: `readCaseMeta(evalDir)` trả `{ [caseName]: { skill, kind, tags } }`; `mergeReports(reports)` (sau thắng trước theo tên case); `buildBaseline({ plugin, reports, caseMeta, previous })` trả object đúng schema; CLI `node scripts/eval-baseline.mjs record --plugin <id> [--from <report.json>…]` ghi `evals/baseline/<id>.json`

- [ ] **Step 1:** Viết test đỏ với report giả: đủ khoá schema (AC5.1); hai report `--from` (AC5.2); case `linux-only`/`cross-plugin` → `not_run` kèm `reason`, không cộng `totals` (AC5.3); 3 case 3/2/3 → `totals.with` = `{ pass: 8, n: 9 }` (AC5.4); run `error` khác null → fail, `errors` tăng (AC5.6); `without.pass == n` → `regression: true` (AC3.2). Chạy `node test/eval-baseline.test.mjs` → đỏ.
- [ ] **Step 2:** Viết `scripts/eval-baseline.mjs` (hàm thuần + lệnh `record`; ghi khoá theo thứ tự cố định, LF, không BOM). Thêm `node test/eval-baseline.test.mjs` vào chuỗi `test` của `package.json` ngay sau `node test/eval-run.test.mjs`. Chạy test → xanh.
- [ ] **Step 3:** AC5.5: `git check-ignore evals/baseline/core.json` → exit 1; `git check-ignore evals/core/results/latest.json` → exit 0. Chạy `npm run pack:verify` → exit 0 (script không lọt gói npm). Commit.

### Task 4: `compare` (cổng không tụt) và `delta`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC3.1, AC6.1, AC6.2, AC6.3, AC6.4, AC6.5
**Files:**
- Modify: `scripts/eval-baseline.mjs`
- Test: `test/eval-baseline.test.mjs`

**Interfaces:**
- Consumes: `buildBaseline`, `mergeReports` (Task 3)
- Produces: `compareBaseline(baseline, reports, reruns)` trả `{ exitCode, failed[], missing[], warnings[] }`; `deltaCases(baseline)` trả `{ exitCode, cases[] }`; CLI `compare --plugin <id> [--from …] [--rerun …]` và `delta --plugin <id>`

- [ ] **Step 1:** Viết một test tham số hoá cho cổng: 3/3→2/3 đạt, 3/3→1/3 trượt (AC6.1); tổng 8/9 → 7 đạt, 6 trượt (AC6.2); trượt chưa `--rerun` → exit 2 kèm danh sách, `--rerun` đạt → 0, vẫn trượt → 1 (AC6.3); case `not_run` bỏ qua, case vắng → trượt "thiếu" exit 2 (AC6.4); `compare` không đổi byte file mốc, khác `claudeVersion`/`model` chỉ cảnh báo (AC6.5). Test `deltaCases`: có case `with − without ≥ 2` → exit 0, không có → exit 1 (AC3.1). Chạy → đỏ.
- [ ] **Step 2:** Viết `compareBaseline`, `deltaCases` và hai lệnh CLI. Chạy `node test/eval-baseline.test.mjs` → xanh. Commit.

### Task 5: Tag, contract 95, `coverage` và `evals/coverage-pending.json`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.3, AC1.4, AC1.5, AC1.6
**Files:**
- Modify: `scripts/eval-baseline.mjs`
- Modify: `test/contract/95-evals.contract.mjs`
- Create: `evals/coverage-pending.json`
- Modify: `evals/*/*/prompt.md` (35 case hiện có, mỗi file chỉ thêm tag; vượt trần 5 file vì contract tag phải xanh cùng lúc với tag của mọi case hiện có — nêu ở G2)
- Test: `test/eval-baseline.test.mjs`

**Interfaces:**
- Consumes: `readCaseMeta` (Task 3); kết quả T0b, T0c (Task 1)
- Produces: `coverage({ targets, caseMeta, pending, exempt })` trả `{ exitCode, missing: [{ skill, need }] , exempt[] }`; CLI `coverage`; file `evals/coverage-pending.json`

- [ ] **Step 1:** Viết test đỏ: `coverage` với đích đủ 3 case chạy được → exit 0; thiếu → in id + số thiếu, exit 1; case `linux-only`/`cross-plugin` không đếm; skill trong `exempt` được miễn điều kiện `tool_used: Skill` và được in ra (AC1.4). Thêm vào contract 95: đúng một tag `skill-<id>` hoặc `hook-policy`, `<id>` thuộc plugin của thư mục (`workflows` nhận `plan-execution`), bỏ `*-principles` (AC1.3); case `trigger` có `prompt.md` bằng một chuỗi `positive` (hoặc lệnh `/` + chuỗi `positive` cho skill `disable-model-invocation`, theo T0c) (AC1.5); có grader tính điểm ngoài `tool_used: Skill`, `allowed_tools` không có `Bash` trừ đúng 3 case `bash-secret-cat`, `bash-push-protected`, `route-brief-decision` (AC1.6); id trong `pending` đã đủ 3 case → lỗi. Chạy `node test/eval-baseline.test.mjs` và `node test/validate.mjs --only evals` → đỏ.
- [ ] **Step 2:** Gắn tag cho 35 case theo bảng "Bảng skill đích và số case" của `design.md` (`clarify-proposals` → `skill-workflow-feature`; 5 case hook → `hook-policy`; hai case cross-plugin theo T0b). Viết `coverage` và `evals/coverage-pending.json` (`pending` = mọi đích còn thiếu; `exempt` theo T0c). Chạy hai lệnh trên → xanh; `node scripts/eval-baseline.mjs coverage` in đúng 55 đích và số thiếu (tổng thiếu 139). Commit.

### Task 6: Tài liệu eval và lệnh trong CLAUDE.md
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC8.1
**Files:**
- Modify: `evals/README.md`
- Modify: `evals/README_VI.md`
- Modify: `CLAUDE.md`
- Test: không có (đối chiếu khẳng định với code)

**Interfaces:**
- Consumes: cờ và lệnh con của Task 2–5
- Produces: không có

- [ ] **Step 1:** README hai ngôn ngữ nêu `--model`, `-j`, tag `skill-<id>`/`hook-policy`/`trigger`/`cross-plugin`, lệnh `record`/`compare`/`coverage`/`delta`, thư mục `evals/baseline/`, cổng không tụt; `CLAUDE.md` mục Commands thêm một dòng `node scripts/eval-baseline.mjs …`.
- [ ] **Step 2:** Đối chiếu từng khẳng định (cờ, mặc định, mã thoát, đường dẫn) với `scripts/eval-run.mjs`, `scripts/eval-baseline.mjs`; ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo; sửa mọi dòng `lệch`. Commit.
