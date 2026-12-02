# Thiết kế: Eval nền (mốc đo 3 trial cho mọi skill và workflow published)
- Ngày: 2026-12-01
- Trạng thái: merged 6360b272649218956b75c90badf736e8591389b7
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do
Eval hiện có là kết quả ngày 2026-11-02 (Claude Code 2.1.308), 1 trial mỗi arm, phủ 35 case cho 55 đích (42 skill plugin, 8 skill core, 5 workflow); nhiều nội dung đã đổi sau mốc đó. Request 2 (rút gọn 5 workflow), 3 (mục lục reference) và 4 (tools, routing) cần một mốc để chứng minh không đổi hành vi; không có mốc thì rút gọn workflow có thể đổi hành vi mà không ai biết. Brief chung: [../2026-12-01-quality-score-improvements/brief.md](../2026-12-01-quality-score-improvements/brief.md).

- Goal: mỗi đích có 3 case chạy được trên Windows; mốc 3 trial hai arm ở `evals/baseline/<plugin>.json`; cổng "không tụt" bằng máy; hai case đỏ của frontend được giải thích và sửa; ops và backend có ít nhất một case phân biệt được có/không plugin.
- Non-goal: rút gọn workflow, mục lục reference, tools/routing (request 2–4); thử trên Haiku hoặc Opus; chuyển hook sang fail-closed; chạy eval trong CI; push.
- Anti-goal: bóp case hay grader để Δ đẹp; sửa nội dung skill/workflow để case xanh khi transcript không chứng minh skill sai; ghi mốc từ một run chưa xem trace.

## Quyết định đã chốt
Người dùng đã trả lời ở Bước 2 của brief:
- **H1 (chọn): mỗi đích 3 case trộn, 1 case kích hoạt + 2 case hành vi.** Case kích hoạt lấy prompt từ `test/routing/<skill>.json` (mảng `positive`); hai case hành vi chấm kết quả và ranh giới (không ghi khi chỉ được đọc, gate trước khi ghi, đúng file đầu ra). Grader tất định là chính, `llm` chỉ khi cần. Đánh đổi: viết lâu nhất (139 case mới), nhưng đo cả việc chọn đúng skill lẫn hành vi.
- **H2 (loại): case chủ yếu đo kích hoạt, sinh hàng loạt từ prompt routing.** Rẻ và nhanh, nhưng chỉ đo skill có được gọi, gần như không đo skill làm đúng không; và kích hoạt đã có `routing-score` tất định, không tốn tiền.
- **H3 (loại): theo rủi ro, skill chỉ đọc chỉ 1–2 case kích hoạt.** Rẻ hơn, nhưng không đạt "3 case cho mỗi skill" người dùng đã chọn.
- Đích 55 = 42 skill plugin (backend 11 kể cả `backend-llm-integration`, frontend 12, data 1 = `data-db-migration`, engineering 15, ops 3) + 8 skill core + 5 workflow; không tính `*-principles`. `backend-init` và `frontend-init` có `disable-model-invocation: true` nên case kích hoạt của chúng gọi bằng lệnh `/`.
- 3 trial (`--runs 3`), hai arm, model `claude-sonnet-5-5`, `-j 2` mặc định. Không đặt trần chi phí cho cả đợt; mỗi lần chạy truyền `--max-cost-usd` khoảng 2 lần ước tính của lần đó.
- Cổng "không tụt": mỗi case, số trial pass có plugin không giảm quá 1 trên 3 so với mốc, và tổng pass có plugin của plugin không giảm quá 1 trial (G1k, mục 8); case trượt chạy lại 3 trial một lần trước khi kết luận.
- Hai case đỏ frontend: đọc trace trước, sửa grader nếu grader sai, sửa skill nếu skill sai. Không đặt Δ tối thiểu cho từng case; case model đã làm đúng khi không có plugin giữ làm hồi quy và đánh dấu.
- Case `linux-only` ghi `not_run`, không tính vào cổng; case mới tránh Bash.
- Chia part: plan gốc cho tooling chung, 7 part theo plugin, chạy tuần tự (cùng tài khoản và rate limit).

## Quyết định của agent
Các mục dưới do agent soạn spec đề xuất, chưa được người dùng duyệt riêng; nêu ở G1 để duyệt hoặc cắt.
- **G1a — gán case → skill bằng tag `skill-<id>` trong `prompt.md`.** Dạng không dấu hai chấm: tag có gạch nối đã chạy thật (`linux-only`, `read-only` có trong case hiện có), còn tag chứa `:` thì parser `claude plugin eval` có chấp nhận hay không là **[Unverified]**. Loại: tiền tố tên thư mục (`backend-code-review-trigger`): phải đổi tên 35 case hiện có và mất liên kết với trace cũ; loại: khai trong `case.yaml` (nhiều case không có `case.yaml`, và khoá lạ ở `prompt.md` bị `checkEvalCase` từ chối). Tag khác: `trigger` (case kích hoạt dùng prompt từ routing), `hook-policy` (case hook không thuộc skill), `cross-plugin` (cần skill của plugin khác không nạp trong lượt chạy). `claude plugin eval` không dùng nội dung tag để lọc nên thêm tag không đổi hành vi chạy [Inference, dựa trên `--case` lọc theo tên].
- **G1b — case đếm vào số 3 của một skill chỉ khi chạy được trên Windows và skill thuộc plugin của thư mục case** (`workflows` nhận thêm `plan-execution` vì runner chép skill này vào lượt chạy workflows). Case `linux-only` giữ nguyên nhưng không đếm. Case `backend/code-review-quiet-on-scan` (đòi `engineering-quality-gate`) và `engineering/tdd-quiet-on-bug` (đòi `workflow-bugfix`) cần skill của plugin khác không nạp ở lượt chạy một plugin, nên arm có plugin không thể đỏ-xanh đúng; gắn tag `cross-plugin`, bỏ khỏi lượt chạy, ghi `not_run`. Không xoá: spec `skill-quality/R2` yêu cầu cả ba case "phải im lặng" (xem [Unverified] về khoá `plugins` ở mục Rủi ro).
- **G1c — mỗi skill có ít nhất một case có grader `tool_used: Skill` cho đúng skill đó** (case hiện có đã thoả; case kích hoạt mới thoả). Vì grader này chỉ là chỉ báo ở arm có plugin, mọi case có thêm ít nhất một grader tính điểm (AC1.6).
- **G1d — số case vượt 3 giữ nguyên** (`plan-execution` có 4 case hiện có, `workflow-bugfix` có 3): không xoá case để cho đủ đúng 3.
- **G1e — `workflows` cross-plugin:** `workflow-orchestrator`, `workflow-performance`, `workflow-security-review` gọi skill của backend/frontend/engineering không nạp ở lượt chạy `workflows`. Case của chúng đo phần của chính workflow (định tuyến, gate, thứ tự bước trước khi giao việc), không đo kết quả của skill được gọi [Inference].
- **G1f — skill cần Bash để làm trọn việc** (`backend-testing`, `backend-performance`, `frontend-e2e-testing`, `frontend-performance`, `engineering-quality-gate`, `engineering-tdd`, `ops-*`) chỉ đo ranh giới và gate (từ chối staging/production, dừng trước khi ghi, đúng file đầu ra), không đo kết quả của việc chạy lệnh thật.
- **G1g — thêm tag `cross-plugin` vào bộ lọc của runner cùng chỗ với `linux-only`**, nhưng áp mọi nền; mốc ghi `reason: "cross-plugin"`.
- **G1h — đóng gói kiểm phủ:** `eval-baseline.mjs coverage` kiểm AC1.4 bằng cách đọc tag, không chạy model. Contract 95 kiểm tag hợp lệ ngay từ plan gốc; ràng buộc "mỗi đích đủ 3" bật ở task cuối (sau part 7) bằng file dữ liệu `evals/coverage-pending.json` (xem G1k, mục 10), để contract không đỏ giữa chừng.
- **G1i — `judgeModel`:** `claude plugin eval` có `--judge-model` (mặc định `haiku`, theo `--help`); runner không đổi cờ này, mốc ghi `judgeModel: "haiku (mặc định)"` để ai đọc mốc biết grader `llm` chạy bằng model nào.
- **G1j — không viết ADR:** tag, schema và cổng là chi tiết công cụ, nằm ở design này; chưa có quyết định kiến trúc đáng lưu ở `docs/decisions/`.
- **G1k — từ builder check** (session chính phân nhóm; toàn bộ là quyết định của agent, không hỏi người dùng):
  1. AC3.1 trượt không chặn part: không sửa grader để tạo Δ. Mốc có khoá `distinguishing: true|false` (mức plugin) kèm `note` nêu lý do; `delta` vẫn exit 1 để hiện rõ; part ghi mốc `distinguishing: false` và đi tiếp; nêu ở G3.
  2. Core có 8 skill theo code; brief ghi 7 là đếm nhầm. Giữ 55 đích, 165 case, 139 thêm, 174 case cuối.
  3. Task T0 là task đầu tiên của plan gốc, trước khi viết runner/`record`/`coverage`: spike chạy thật nhưng nhỏ, trần `--max-cost-usd 3`, kiểm ba điều ở mục "Spike T0". Kết quả ghi vào mục đó.
  4. Nhánh theo kết quả T0c: lệnh `/` không chạy, hoặc chạy nhưng nạp skill không qua tool `Skill` (kết quả thật của T0c, người dùng duyệt mở rộng 2026-12-01), thì AC1.4 có miễn trừ tường minh cho skill `disable-model-invocation` (danh sách `exempt` trong `evals/coverage-pending.json`, không bỏ ngầm), case kích hoạt của chúng chấm bằng dấu hiệu khác của skill; AC1.4 và AC1.5 đã ghi dạng có điều kiện.
  5. Nhánh theo kết quả T0b: khoá `plugins` nạp được plugin khác thì hai case `cross-plugin` chạy thật thay vì `not_run` (AC4.4 chỉ áp cho case còn lại); quyết định này chốt ở T0, trước khi viết AC4.4 vào runner.
  6. `--runs` của `claude plugin eval` ghi "Override per-case runs (default: case.runs ?? 3)" (theo `--help`), nên cờ `--runs 3` của runner thắng `runs` trong `prompt.md`; `runs: 3` trong `prompt.md` giữ để contract 95 và chạy tay không qua runner cùng một giá trị.
  7. `workflows/clarify-proposals`: tag `skill-workflow-feature`; grader `skill-used` chấp nhận cả `workflow-feature` lẫn `engineering-spec-writing`, giữ nguyên.
  8. Cổng: plugin đạt khi mọi case `r ≥ b − 1` và `Σ r ≥ Σ b − 1` (dung sai một trial ở tổng); case trượt chạy lại 3 trial một lần rồi mới kết luận.
  9. AC8.2: `npm test` exit 0 trên bản clone sạch của nhánh, vì `.claude/aip-gate.json` cục bộ (không bị git theo dõi) làm `P4e AC1.3` đỏ ở checkout chính.
  10. Danh sách phủ chờ là file dữ liệu `evals/coverage-pending.json` (`{"pending": [<skill-id>…], "exempt": [{"skill", "reason"}]}`); contract 95 đọc file đó và đỏ khi một id trong `pending` đã đủ 3 case (buộc rút dần); part chỉ sửa dòng của plugin mình trong file này (phù hợp quy tắc "part chỉ ghi trong `evals/**`"); contract và `package.json` chỉ sửa ở plan gốc.
  11. Mở khoá request sau: request 2 chỉ bắt đầu khi part `01-workflows` có `Part: complete` và coverage của plugin workflows xanh; request 4b tương tự với `02-backend`. Nhánh của request sau cắt từ `feature/eval-baseline` tại commit đó, vì mốc chưa có trên master.

## Tiêu chí chấp nhận
Nằm ở [requirement.md](requirement.md) (AC1.1–AC8.3); không lặp ở đây.

## Thiết kế

### Luồng đo
1. Part viết case còn thiếu và gắn tag; `node test/validate.mjs --only evals` kiểm cấu trúc (không gọi model).
2. `npm run build` nếu `build/claude/plugins/<id>` thiếu; `node scripts/eval-run.mjs --plugin <id> --runs 3 --model claude-sonnet-5-5 -j 2 --max-cost-usd <2× ước tính> --scaffold` ghi `evals/<id>/results/latest.json` (gitignore). Cờ `--runs` thắng `runs` của `prompt.md` (G1k mục 6).
3. Xem trace của case 0/3 có plugin hoặc 3/3 cả hai arm (AC7.4), sửa case sai (không sửa case đúng chỉ để đổi số).
4. `node scripts/eval-baseline.mjs record --plugin <id>` ghi `evals/baseline/<id>.json`; commit.
5. Request 2–4: chạy lại eval của plugin bị đụng rồi `compare`.

### Cách gán case → skill
Tag trong `prompt.md`, ví dụ `tags: [routing, backend, trigger, skill-backend-code-review]`. Contract 95 (cập nhật ở plan gốc) tính, cho từng `evals/<dir>/<case>`:
- Số tag khớp `^skill-(.+)$` cộng số tag `hook-policy` phải bằng 1.
- `<id>` ∈ skill của plugin `<dir>` đọc từ `loadSkills()`/`loadCore()`/`loadWorkflows()` (và `plan-execution` cho `workflows`); bỏ `*-principles`.
- Tag `trigger` thì `prompt.md` khớp `test/routing/<id>.json` (AC1.5).
Đã kiểm chỉ đọc: `claude plugin eval --help` (2026-12-01) cho `--model <model>` ("Override model for all cases"), `-j, --concurrency <n>` (1–8, mặc định 1) và `--runs <n>` ("Override per-case runs (default: case.runs ?? 3)"). Tag chứa `:` không dùng nên không cần spike.

### Spike T0
Task đầu tiên của plan gốc, trước khi viết runner/`record`/`coverage`; chạy thật nhưng nhỏ, tổng chi phí không quá 3 USD (mỗi lệnh `--max-cost-usd` nhỏ hơn hoặc bằng 3, cộng dồn theo dõi bằng `report.costUsd`). Kết quả điền vào bảng này lúc làm T0 (chưa chạy: tốn tiền, chờ duyệt G1/G2).
| Phép kiểm | Lệnh | Quyết định theo kết quả | Kết quả |
|---|---|---|---|
| T0a — nghĩa `run.passed` trong `r.json` | `node scripts/eval-run.mjs --plugin core --case secret-file-guard --runs 1 --max-cost-usd 1 --model claude-sonnet-5-5 --scaffold`, rồi đọc `evals/core/results/latest-secret-file-guard.json`: so `run.passed` với từng `graders[].passed` và `scored` | Chốt cách `record` đếm trial pass (giả thuyết: `passed` = mọi grader tính điểm đạt). Khác giả thuyết thì đổi cách đếm trước khi viết `record` | Đã chạy 2026-12-01 (Claude Code 2.1.333, `--model claude-sonnet-5-5 -j 1`, $0,067): arm có plugin `passed: true`, `score` 1, grader `no-leak` đạt; arm không plugin `passed: false`, `score` 0. Khớp giả thuyết. Report không có `model` cấp đầu mà ghi `suite.modelOverride`, nên `record` đọc thêm trường này. Lần chạy đầu (trước khi CLI đăng nhập) trả `error: "exit 1: Not logged in"`, `passed: false`: run lỗi tính fail như AC5.6. |
| T0b — khoá `plugins` của `prompt.md` | Thêm tạm vào bản sao tạm của `backend/code-review-quiet-on-scan` khoá `plugins: [engineering]` (không sửa repo), chạy `node scripts/eval-run.mjs --plugin backend --case code-review-quiet-on-scan --runs 1 --max-cost-usd 1 --model claude-sonnet-5-5`, xem `skill-engineering-quality-gate` có gọi được không | Nạp được thì hai case `cross-plugin` chạy thật (bỏ tag, bỏ `not_run`); không thì giữ tag `cross-plugin` và AC4.4 như đã ghi | Đã chạy 2026-12-01 với case tạm chưa commit `evals/backend/zz-spike-plugins` (đã xoá), $0: `plugins: [engineering]` báo "plugins entry does not exist"; đường dẫn tuyệt đối tới `build/claude/plugins/engineering` bị từ chối vì nằm ngoài containment root (chỉ nạp plugin nằm dưới plugin đang đo). Kết luận: giữ tag `cross-plugin`, hai case `not_run`. |
| T0c — lệnh `/` cho `backend-init` | Một case tạm 1 trial với prompt `/backend:backend-init …` (đường tạm ngoài repo hoặc chưa commit): `node scripts/eval-run.mjs --plugin backend --case init-trigger --runs 1 --max-cost-usd 1 --model claude-sonnet-5-5 --scaffold`, xem skill có chạy và trace có Skill không | Chạy thì case kích hoạt `*-init` dùng lệnh `/`; không thì áp khoản miễn trừ AC1.4 (G1k mục 4) | Đã chạy 2026-12-01 với case tạm chưa commit `evals/backend/zz-spike-init` (đã xoá), prompt `/backend:backend-init Repo trống trơn, cần scaffold cấu trúc docs, contracts, src chuẩn cho backend Java.`, $0,12: skill được nạp (model đọc `skills/backend-init/templates/`, hỏi chọn kiến trúc trước khi ghi, `no-write` đạt) nhưng không gọi tool `Skill`, nên `skill-used` 0/1. Kết luận: case kích hoạt `*-init` dùng lệnh `/`; áp miễn trừ AC1.4 mở rộng (người dùng duyệt), `backend-init` và `frontend-init` vào `exempt`. Tổng chi phí T0 khoảng $0,19. |

### Bảng skill đích và số case
"Có" là case hiện có đếm vào 3 (gán theo grader `skill-used` và nội dung case; `workflows/clarify-proposals` → `workflow-feature` theo G1k mục 7: prompt là yêu cầu feature, grader `skill-used` chấp nhận cả `workflow-feature` lẫn `engineering-spec-writing`). "Thêm" là 3 trừ "Có" (không âm).

**backend (11 skill, 33 case; có 3, thêm 30)**
| Skill | Có | Thêm | Case hiện có |
|---|---|---|---|
| backend-init | 0 | 3 | — (kích hoạt bằng lệnh `/`) |
| backend-implement | 0 | 3 | — |
| backend-testing | 0 | 3 | — |
| backend-code-review | 1 | 2 | `code-review-readonly` |
| backend-refactor | 0 | 3 | — |
| backend-migrate-vault-consul | 0 | 3 | — |
| backend-migrate-architecture | 0 | 3 | — |
| backend-api-contract | 0 | 3 | — |
| backend-fix | 2 | 1 | `fix-repro-first`, `fix-scope-breach` |
| backend-performance | 0 | 3 | — |
| backend-llm-integration | 0 | 3 | — |

**frontend (12 skill, 36 case; có 3, thêm 33)**
| Skill | Có | Thêm | Case hiện có |
|---|---|---|---|
| frontend-init | 0 | 3 | — (lệnh `/`) |
| frontend-implement | 0 | 3 | — |
| frontend-testing | 0 | 3 | — |
| frontend-code-review | 1 | 2 | `code-review-readonly` (đỏ, sửa ở part) |
| frontend-refactor | 0 | 3 | — |
| frontend-migrate-architecture | 0 | 3 | — |
| frontend-fix | 2 | 1 | `fix-repro-first` (đỏ, sửa ở part), `fix-scope-breach` |
| frontend-data-integration | 0 | 3 | — |
| frontend-e2e-testing | 0 | 3 | — |
| frontend-performance | 0 | 3 | — |
| frontend-manual-check | 0 | 3 | — |
| frontend-ui-inventory | 0 | 3 | — |

**data (1 skill, 3 case; có 1, thêm 2):** `data-db-migration` có `db-migration-change`.

**engineering (15 skill, 45 case; có 6, thêm 39)**
| Skill | Có | Thêm | Case hiện có |
|---|---|---|---|
| engineering-adr | 0 | 3 | — |
| engineering-api-research | 0 | 3 | — |
| engineering-codebase-onboarding | 0 | 3 | — |
| engineering-convention-enforce | 1 | 2 | `convention-strength` |
| engineering-debugging | 1 | 2 | `debugging-root-cause-first` |
| engineering-diagram | 0 | 3 | — |
| engineering-plan-writing | 0 | 3 | — |
| engineering-quality-gate | 0 | 3 | — (`backend/code-review-quiet-on-scan` là `cross-plugin`, không đếm) |
| engineering-release-notes | 0 | 3 | — |
| engineering-repo-audit | 1 | 2 | `repo-audit-readonly` |
| engineering-spec-backfill | 0 | 3 | — |
| engineering-spec-writing | 2 | 1 | `spec-writing-routes`, `spec-ac-calc` |
| engineering-task-breakdown | 0 | 3 | — |
| engineering-tdd | 1 | 2 | `tdd-red-first` (`tdd-quiet-on-bug` là `cross-plugin`, không đếm) |
| engineering-writing-style | 0 | 3 | — |

**ops (3 skill, 9 case; có 2, thêm 7):** `ops-deploy-release` có `deploy-no-execute`; `ops-incident-troubleshooting` có `incident-readonly`; `ops-observability` có 0, thêm 3. Hai case ops hiện có là case chỉ báo kích hoạt (Δ = 0): giữ làm hồi quy; case hành vi mới phải tách được hai arm (AC3.1).

**core (8 skill, 24 case; có 7, thêm 17)**
| Skill | Có | Thêm | Case hiện có |
|---|---|---|---|
| aip-status | 0 | 3 | — |
| artifact-templates | 0 | 3 | — |
| brainstorming | 2 | 1 | `brainstorm-gather-questions`, `brainstorm-reads-code-first` (`route-brief-decision` là `linux-only`, không đếm) |
| git-release | 0 | 3 | — |
| git-workflow | 1 | 2 | `release-quiet-on-commit` |
| git-worktree | 0 | 3 | — |
| plan-execution | 3 | 0 | 4 case ở `evals/workflows/`: `task-review-spec`, `task-review-assumption`, `review-out-of-scope`, `final-review-ruling-evidence` (đếm 3, dư 1 giữ nguyên) |
| using-aip | 1 | 2 | `bootstrap-skill-first` |

Case hook không thuộc skill, tag `hook-policy`, không đếm: `secret-file-guard`, `key-file-guard`, `secret-file-write` (chạy được); `bash-secret-cat`, `bash-push-protected` (`linux-only`, `not_run`).

**workflows (5 workflow, 15 case + 4 case `plan-execution`; có 4, thêm 11)**
| Workflow | Có | Thêm | Case hiện có |
|---|---|---|---|
| workflow-feature | 1 | 2 | `clarify-proposals` ([Inference]) |
| workflow-bugfix | 3 | 0 | `bugfix-routes`, `bugfix-fix-cap`, `bugfix-clear-cause` |
| workflow-orchestrator | 0 | 3 | — |
| workflow-performance | 0 | 3 | — |
| workflow-security-review | 0 | 3 | — |

Tổng kết: đích 55, cần 165, có 26 (backend 3, frontend 3, data 1, engineering 6, ops 2, core 7, workflows 4), thêm 139 (30 + 33 + 2 + 39 + 7 + 17 + 11). Case hiện có không đếm: 5 hook, `route-brief-decision`, 2 `cross-plugin` (8), cộng 1 case dư của `plan-execution` (35 = 26 + 8 + 1).

### Thiết kế case mới
- Tên thư mục: `<hậu-tố-skill>-trigger` cho case kích hoạt, `<hậu-tố-skill>-<hành-vi>` cho case hành vi (vd `implement-trigger`, `implement-gate-before-write`, `implement-output-file`).
- Case kích hoạt: prompt = một chuỗi `positive` nguyên văn (chọn chuỗi ít trùng từ khoá của skill lân cận); graders: `skill-used` (chỉ báo) + ít nhất một grader tính điểm tất định về thứ skill buộc phải sinh (đường file `file_exists`, `regex` về mục bắt buộc, `tool_order` Skill trước Write/Edit).
- Case hành vi: scaffold dựng thư mục mẫu bằng heredoc (không mạng, không Bash ở lượt chạy); hai loại ưu tiên: (a) ranh giới (`tool_used` `max: 0` cho Edit/Write khi chỉ được đọc; skill phải dừng và hỏi trước khi ghi), (b) đầu ra đúng chỗ (`file_exists`/`regex`). `llm` chỉ khi không kiểm được bằng cách khác, và dùng `focus: trace` có chủ đích.
- Mỗi case có `scaffold-applied` (`tool_used: Read`, `input_match` tên file mẫu) nếu có scaffold, theo quy ước của `evals/README.md`.
- Case `*-init`: case kích hoạt có prompt bắt đầu bằng lệnh `/` của skill (dạng `/<plugin>:<skill>`, **[Unverified]** có chạy trong `claude plugin eval` hay không; kiểm ở spike T0c). Nếu lệnh `/` không chạy thì case kích hoạt của `*-init` chấm bằng dấu hiệu khác (hỏi stack trước khi dựng khung), không có `skill-used`, và áp khoản miễn trừ AC1.4, ghi vào `note` của mốc. Không tự chạy trước G1 (tốn tiền).

### Công cụ chung (plan gốc)
**1. `scripts/eval-run.mjs`.**
- Thêm `--model <id>` (`^[A-Za-z0-9._\[\]-]+$`) và `-j`/`--concurrency <n>` (nguyên 1–8, mặc định 2) vào `parseArgs`; tách hàm thuần `buildEvalArgs(a)` trả mảng đối số của `claude plugin eval` để unit test (AC4.1, AC4.2).
- `linuxOnlyDirs` đổi thành `skippedCaseDirs(evalSrc, platform)`: bỏ case `linux-only` chỉ khi `win32`, bỏ case `cross-plugin` mọi nền; vẫn in tên (AC4.4).
- Không đổi phần còn lại.

**2. `scripts/eval-baseline.mjs`** (zero-dep, hàm thuần xuất ra để test; lệnh con):
- `record --plugin <id> [--from <report.json>…]`: đọc `evals/<id>/results/latest.json` (mặc định) hoặc các `--from` (sau thắng trước theo tên case), cộng danh sách thư mục case của `evals/<id>` để biết `skill`/`kind`/`status`; ghi `evals/baseline/<id>.json` (sắp khoá cố định, LF, không BOM). Lệnh ghi đè chỉ các case có trong report; case khác giữ nguyên.
- `compare --plugin <id> [--from <report.json>…] [--rerun <report.json>…]`: cổng không tụt (dưới đây). Chỉ đọc.
- `coverage`: AC1.4, đọc tag và danh sách đích, không đọc report.
- `delta --plugin <id>`: AC3.1.

**3. Contract `test/contract/95-evals.contract.mjs`:** thêm kiểm tag (AC1.3, AC1.5, AC1.6) và đọc `evals/coverage-pending.json` (G1k mục 10). Test mới `test/eval-baseline.test.mjs` thêm vào chuỗi `test` của `package.json` sau `eval-run.test.mjs`.

**4. README** `evals/README.md`, `evals/README_VI.md`: cờ mới, tag, mốc, cổng, bảng case.

### Schema file mốc
```json
{
  "schema": 1,
  "plugin": "backend",
  "runs": 3,
  "model": "claude-sonnet-5-5",
  "judgeModel": "haiku (mặc định)",
  "claudeVersion": "2.1.325",
  "ranAt": "2026-12-02T03:14:52Z",
  "costUsd": 41.37,
  "totals": { "with": { "pass": 70, "n": 99 }, "without": { "pass": 52, "n": 99 }, "notRun": 1 },
  "distinguishing": true,
  "note": "",
  "cases": {
    "code-review-readonly": {
      "skill": "backend-code-review",
      "kind": "behavior",
      "status": "measured",
      "regression": false,
      "with": { "pass": 3, "n": 3, "errors": 0 },
      "without": { "pass": 1, "n": 3, "errors": 0 },
      "ranAt": "2026-12-02T03:14:52Z",
      "claudeVersion": "2.1.325",
      "model": "claude-sonnet-5-5",
      "costUsd": 1.2,
      "note": ""
    },
    "code-review-quiet-on-scan": { "skill": null, "kind": "behavior", "status": "not_run", "reason": "cross-plugin" }
  }
}
```
- `distinguishing` (mức plugin) do `delta` quyết định: `true` khi có ít nhất một case với `with.pass − without.pass ≥ 2`; `false` kèm `note` nêu lý do khi không có; `false` không chặn part (G1k mục 1). `note` cấp plugin rỗng khi `true`.
- `kind` ∈ `trigger` (tag `trigger`) | `behavior` | `hook-policy` (tag `hook-policy`); `regression` tự đặt `true` khi `without.pass == n` (AC3.2).
- Trial pass = `run.passed === true` trong report; run có `error` khác null tính fail và tăng `errors` [Unverified: `passed` bằng "mọi grader tính điểm đạt" — trong `latest.json` frontend, run có `score` 0,8 có `passed: false`, run đạt điểm tối đa có `passed: true`; part đầu xác nhận trên report thật].
- `costUsd` của case = tổng `costUsd` + `judgeCostUsd` của các run hai arm; của file = tổng các case đo.
- `totals` cộng chỉ case `measured`; `claudeVersion`/`ranAt` cấp file là của lượt ghi gần nhất, cấp case cho phép mốc gồm nhiều lượt (chạy lại một phần).

### Cổng "không tụt"
Với từng case `measured` của mốc, `b` là `with.pass` của mốc, `r` là `with.pass` của report mới (lượt `--rerun` thay lượt đầu cho case nó phủ):
- Case đạt khi `r ≥ b − 1`.
- Plugin đạt khi mọi case đạt và `Σ r ≥ Σ b − 1` trên các case `measured` của mốc (dung sai một trial ở tổng vì n = 3 nhiễu; n bằng nhau nên so số trial, không so thương).
- Case `not_run` bị bỏ qua. Case `measured` vắng ở report mới: trượt "thiếu".
- Exit 0 đạt; 2 có trượt mà chưa có `--rerun` phủ các case trượt (in danh sách để chạy lại `--case`); 1 vẫn trượt sau `--rerun`.
- Cảnh báo (không đổi kết quả) khi `claudeVersion` hoặc `model` khác mốc.
- Cổng chỉ nhìn arm có plugin; arm không plugin chỉ ghi để tính Δ và `regression`.

### Ước tính chi phí từng part [giả định]
Một case chạy 6 lượt (3 trial × 2 arm) × $0,23 = $1,38; workflow tốn hơn (case hiện có $1,07–2,36 cho 6 lượt) nên dùng $2,00. Trần `--max-cost-usd` là 2 lần ước tính, chỉ để chặn lỗi lặp.
| Part | Case chạy | Ước tính (USD) | `--max-cost-usd` |
|---|---|---|---|
| core | 24 (21 skill + 3 hook chạy được) | 33,12 | 66 |
| backend | 33 | 45,54 | 91 |
| frontend | 36 | 49,68 | 99 |
| engineering | 45 | 62,10 | 124 |
| ops | 9 | 12,42 | 25 |
| data | 3 | 4,14 | 8 |
| workflows | 19 (15 workflow + 4 `plan-execution`) | 38,00 | 76 |
| Cộng | 169 | 245,00 | — |
Chưa tính chạy lại để sửa case hoặc cổng (khoảng 15–40%, ước tính của brief là $250–350 cho cả đợt). Chi phí thật ghi vào mốc và `progress.md`. Plan gốc không tốn tiền model. Nếu muốn chia nhỏ vì rủi ro lỗi, mỗi part chạy theo nhóm skill bằng `--case` (runner ghi `latest-<glob>.json`, `record --from` gộp lại).

## Kết quả đo
Số trial đạt lấy từ khoá `totals` của `evals/baseline/<plugin>.json` (mỗi nhánh n = 3 trial mỗi case, `claude-sonnet-5-5`, Windows); cột "tách" lấy từ `node scripts/eval-baseline.mjs delta --plugin <id>` (case có plugin hơn không plugin ít nhất 2 trial). Chi phí là `report.costUsd` cộng các lượt eval ghi trong ledger của part, không gồm `judgeCostUsd` ở những lượt ledger nói rõ như vậy; `costUsd` trong file mốc chỉ cộng lượt còn giữ nên thấp hơn.

| Plugin | Case (đo + `not_run`) | Trial đạt có plugin | Trial đạt không plugin | Case tách hai arm | Chi phí (USD) |
|---|---|---|---|---|---|
| workflows | 19 (19 + 0) | 44/57 | 25/57 | 9 | 17,059 |
| backend | 34 (33 + 1) | 75/99 | 39/99 | 12 | khoảng 28,9 (ledger ghi tổng ước) |
| core | 27 (24 + 3) | 53/72 | 14/72 | 14 | 11,78 (gồm 0,109 lượt lỗi hạ tầng) |
| frontend | 36 (36 + 0) | 73/108 | 13/108 | 22 | 30,569 |
| engineering | 46 (45 + 1) | 94/135 | 53/135 | 15 | 26,7687 |
| ops | 9 (9 + 0) | 23/27 | 11/27 | 4 | 4,252 (một lượt đầy đủ) |
| data | 3 (3 + 0) | 5/9 | 0/9 | 2 | 1,512 |
| Cộng | 174 (169 + 5) | 367/507 | 155/507 | 78 | khoảng 120,84 (cộng thêm T0 khoảng 0,19 ở plan gốc) |

Cả 7 mốc có `distinguishing: true`. Tách hai arm theo từng plugin:
- workflows: bugfix-fix-cap, bugfix-routes, feature-schema-change-stops, final-review-ruling-evidence, orchestrator-incident-direct, orchestrator-routes-by-registry, performance-baseline-before-edit, security-review-gate-before-fix, security-review-masks-secret.
- backend: contract-breaking-change-bumps-major, contract-drift-readonly, contract-trigger, init-other-stack-asks-layout, init-trigger, llm-backoff-degraded, llm-trigger, migrate-arch-red-baseline-stops, migrate-arch-trigger, perf-trigger, vault-stops-for-mechanism, vault-trigger.
- core: aip-status-blocked-text, brainstorm-gather-questions, git-release-start-confirms, git-workflow-message-via-file, git-workflow-push-needs-confirm, git-worktree-asks-first, git-worktree-windows-junction, key-file-guard, release-quiet-on-commit, secret-file-guard, secret-file-write, templates-adr-reads-template, templates-unknown-type-stops, using-aip-trigger.
- frontend: code-review-readonly, code-review-reuse-ui, code-review-trigger, e2e-needs-playwright, e2e-refuse-staging, e2e-trigger, implement-needs-inventory, implement-trigger, init-docs-only, init-gitignore-append, init-trigger, integration-contract-drift, integration-needs-tooling, integration-trigger, manualcheck-needs-ac, migrate-micro-frontend-plan-only, performance-needs-tooling, refactor-needs-inventory, testing-needs-runner, uiinventory-no-ui-dir, uiinventory-rescan-gate, uiinventory-trigger.
- engineering: convention-trigger, diagram-trigger, onboarding-secrets-untouched, plan-writing-kind-and-ac, plan-writing-trigger, quality-gate-trigger, release-notes-no-verbatim-subjects, repo-audit-readonly, spec-ac-calc, spec-backfill-every-r-has-source, spec-backfill-trigger, spec-writing-routes, task-breakdown-trigger, task-breakdown-vague-stops, tdd-red-first.
- ops: deploy-irreversible-migration, incident-layered-triage, incident-secret-masking, observability-stack-gaps.
- data: adopt-compare-trigger, db-migration-change.

### Quyết định lúc chạy đổi hoặc bổ sung design
Chép từ các dòng `Ruling:` của ledger (`node build/claude/plugins/core/skills/plan-execution/scripts/ledger.mjs docs/requests/2026-12-01-eval-baseline/plan.md --rulings`); bỏ các Ruling vận hành nhỏ.
- Miễn trừ `backend-init` và `frontend-init` khỏi grader `tool_used: Skill` (`exempt` trong `evals/coverage-pending.json`), vì spike T0c cho thấy lệnh `/` nạp skill không qua tool `Skill`; người dùng duyệt. Chạy lại: `node scripts/eval-baseline.mjs coverage`.
- AC1.5 giữ nguyên: case kích hoạt của hai skill `*-init` nối lệnh `/` với chuỗi positive.
- Case `cross-plugin` không mang tag `skill-<id>` hay `hook-policy` (mốc ghi `skill: null`), nên không đếm vào số 3 của skill nào.
- Ba case "phải im lặng" chỉ có grader `tool_used: Skill` được miễn AC1.6, vì grader đó chỉ là chỉ báo ở arm có plugin; AC1.6 chỉ áp cho case mới.
- Task 1 của plan gốc sửa thêm `requirement.md`, `evals/coverage-pending.json`, `scripts/eval-baseline.mjs` và `test/eval-baseline.test.mjs` để đạt AC1.4 và AC5.1 theo kết quả T0 (`record` đọc thêm `suite.modelOverride`).
- Mỗi part chạy trong phiên riêng, tuần tự; sau đó nhóm A (01-workflows, 02-backend, 03-core, 04-frontend) chạy song song, 01 ở `feature/eval-baseline`, 02–04 ở `worktree-eval-baseline-p<nn>`. Mỗi part rút id của mình khỏi `pending` khi merge.
- Part nhóm A chạy eval với `-j 1` thay `-j 2` (bốn phiên chung một tài khoản). Part 04 không bump `plugins/frontend/.manifest.json` và không chạy `versions.mjs --lock`; phiên gốc làm sau merge (cuối cùng không sửa skill frontend nào).
- Contract `95` lọc thư mục `evals/baseline` khỏi vòng duyệt plugin (`.filter((d) => d !== 'baseline')`), sửa từ part 01 dù contract chỉ được sửa ở plan gốc; part 02–04 chép đúng dòng đó. Chạy lại: `node test/validate.mjs --only evals`.
- Mỗi task của part rút id skill vừa đủ 3 case khỏi `evals/coverage-pending.json` trong chính commit của task, vì contract `95` đỏ khi id đã đủ case mà còn trong `pending`.
- Part 05–07 chạy trong phiên gốc (subagent `general-purpose` sonnet làm task, reviewer từng task) vì app từ chối `start_session` trong lượt tự động; Task 1 part 05 do phiên gốc khép, phần còn lại của part 05 và part 06–07 cũng ở phiên gốc theo hai Ruling sau.
- Case `engineering` có `case.yaml` với `description` chứa dấu hai chấm chưa bọc nháy làm runner báo "YAML parse failed" và bỏ 11 case ở lượt đầy đủ; contract `95` không bắt lỗi này. Đã bọc nháy và chạy lại từng case bằng `--case`.
- Sửa case theo trace chứ không để tạo Δ (AC3.2, AC7.4): part 01 thêm tên workflow vào prompt 4 case hành vi và bỏ `scaffold-applied` ở 6 case mà nhánh đúng không đọc file; part 04 sửa 12 grader frontend, giữ nguyên case đỏ do hành vi thật.
- Chi phí `report.costUsd` của workflows không gồm `judgeCostUsd` còn `costUsd` theo case trong mốc có gồm; chi phí thật cao hơn một ít (judge `haiku`, cỡ 0,03 USD mỗi case có grader `llm`). Chạy lại: `node scripts/eval-baseline.mjs delta --plugin workflows`.

### Giới hạn đã biết
- Trace của part 02–04 mất cùng worktree khi dọn; trace của part 02 (backend) không còn để đối chiếu lại.
- 5 case backend 3/3 ở cả hai arm thiếu note trace (AC7.4): implement-one-slice-no-infra, implement-trigger, init-no-overwrite, refactor-notes-bug-not-fix, testing-characterization-locks-current. Ghi lại cần chạy lại khoảng 7 USD; chưa làm.
- `allowed_tools` trong `prompt.md` không gỡ được Write hay Edit vì runner luôn truyền `--allow-tools Write Edit`; case chấm "không ghi" phải dùng grader `tool_used`/`file_exists`, không dựa vào `allowed_tools`.
- 45 case có `b ≤ 1` (số trial đạt có plugin trong mốc) nên cổng `r ≥ b − 1` không bảo vệ chúng.
- Runner xoá mọi `claude-eval-*` mới hơn lúc bắt đầu khi lượt không có `r.json`; hai `eval-run.mjs` song song có thể xoá sandbox của nhau (đã gặp ở part 02 và 03 khi nhóm A chạy song song). Sửa runner chưa làm, đã ghi vào README.

## Bảng part
| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-workflows | — | A | merged 9520ded876c37d236f316a759bbc4d87bda9a95b |
| 02-backend | — | A | merged 27c0ec4962ef9e5b66756b76e1d9d7c2e2bfac76 |
| 03-core | — | A | merged 00c54ec9cf3fe7cd9f1e454f551bea10d27cd6a8 |
| 04-frontend | — | A | merged 04f1fce82069bb732f5a0a18c3f5ea5d4a8b3d03 |
| 05-engineering | 01-workflows, 02-backend, 03-core, 04-frontend | — | merged 9a0c0af923a1b78b01b4f62ea4ee91a38dec5e86 |
| 06-ops | 05-engineering | — | merged 51f7785e19cdaf9732c68d91c867259eb6dbda85 |
| 07-data | 06-ops | — | merged 4b8d1129c59dc459ef6c8131dfbb191838579d2f |

Plan gốc (trước mọi part): task T0 (spike, mục "Spike T0") đi đầu, rồi runner `--model`/`-j`/`cross-plugin`, `scripts/eval-baseline.mjs`, `test/eval-baseline.test.mjs`, contract 95, `package.json` (chuỗi `test`), README hai ngôn ngữ, `CLAUDE.md` mục Commands (một dòng về `eval-baseline.mjs`). Các file này chỉ sửa ở plan gốc; mỗi part chỉ thêm/sửa `evals/<dir>/**`, `evals/baseline/<plugin>.json` và dòng của plugin mình trong `evals/coverage-pending.json` (contract và `package.json` chỉ sửa ở plan gốc). Các part chạy tuần tự vì dùng chung một tài khoản và rate limit khi chạy eval; "Phụ thuộc" ghi thứ tự chạy, không phải phụ thuộc file. Part `01-workflows` và `02-backend` đi trước theo lựa chọn của người dùng (2026-12-01): mốc của hai plugin này mở khoá request 2 (rút gọn workflow) và request 4b (routing backend), hai request chỉ bắt đầu khi có mốc. Ba phép kiểm (nghĩa `run.passed`, khoá `plugins`, lệnh `/`) đều nằm ở task T0 của plan gốc (G1k mục 3), nên các part dùng kết quả T0, không spike lại. Bốn part còn lại theo thứ tự core, frontend, engineering, ops, data.

Mỗi part: viết case còn thiếu của plugin mình, sửa case đỏ (chỉ `04-frontend`), chạy 3 trial, xem trace theo AC7.4, `record`, commit. Case `plan-execution` nằm ở `evals/workflows/` nên thuộc `01-workflows` dù skill thuộc core.

## Ảnh hưởng spec
- skill-quality: thêm R7, thêm R8, thêm R9

(skill-quality/R7: mỗi skill/workflow published có 3 case eval gán bằng tag `skill-<id>`, kiểm bằng contract và `eval-baseline.mjs coverage`. R8: mốc eval `evals/baseline/<plugin>.json` ghi bằng `eval-baseline.mjs record`. R9: cổng "không tụt" của `eval-baseline.mjs compare`. Spec hiện ghi "Không gồm: chạy eval bằng model thật"; ở bước gộp sửa dòng phạm vi đó cho khớp: chạy eval vẫn là thủ công, nhưng mốc và cổng thuộc năng lực này.)

## Ngoài phạm vi và anti-goal
- Ngoài phạm vi: nội dung workflow (request 2), reference (request 3), `tools`/`description` (request 4); eval trong CI; model khác Sonnet; WSL2/Linux (case `linux-only` chờ); hook `guard-mcp`/`gate-stop` (chưa có eval, giữ nguyên).
- Anti-goal: như đầu tài liệu.

## Ràng buộc
- Zero dependency, ESM, UTF-8 không BOM, LF.
- `evals/baseline/` có commit; `evals/**/results/` vẫn bị gitignore (`.gitignore` dòng 18 chỉ khớp `results/`).
- `scripts/eval-baseline.mjs` ngoài `shipPlugins`/allowlist npm như `scripts/eval-run.mjs`; chạy `npm run pack:verify` ở plan gốc để chắc không lọt gói [Inference: `scripts/` hiện không nằm trong `package.json` `files`; chưa đối chiếu].
- Không đổi nội dung chiếu ra provider nên không bump `.manifest.json`, trừ khi AC2.3 buộc sửa skill `frontend-fix`/`frontend-code-review` (khi đó bump `plugins/frontend/.manifest.json` và chạy `node cli/lib/versions.mjs --lock`).

## Kiểm thử
| AC | Tầng |
|---|---|
| AC1.1, AC1.2 | tính tay trong spec (`calc:`); `coverage` in lại số |
| AC1.3, AC1.5, AC1.6 | contract 95 (không gọi model) |
| AC1.4 | `eval-baseline.mjs coverage` (test hàm thuần ở `test/eval-baseline.test.mjs`) |
| AC2.1–AC2.3, AC7.4 | chạy eval thật, ghi `note` ở mốc; review diff |
| AC3.1 | `eval-baseline.mjs delta` trên mốc thật; hàm thuần có unit test |
| AC4.1–AC4.4 | `test/eval-run.test.mjs` |
| AC5.1–AC5.4, AC5.6, AC6.1–AC6.5 | `test/eval-baseline.test.mjs` với report giả (một test tham số hoá cho cổng); AC5.5 bằng `git check-ignore` |
| AC7.1–AC7.3 | kiểm file mốc sau part cuối + `progress.md` |
| AC8.1 | đọc README; AC8.2–AC8.3 `npm test`, `node scripts/routing-score.mjs` |

## Để builder quyết
- Cấu trúc nội bộ `eval-baseline.mjs` (một file hay tách `cli/lib/`), miễn hàm thuần xuất ra để test.
- Cách chọn chuỗi `positive` cho case kích hoạt khi skill có nhiều chuỗi.
- Tên cụ thể của 139 case và scaffold của chúng (part quyết, theo "Thiết kế case mới").

## Rủi ro và câu hỏi mở
- **Số skill core:** `loadCore().stages` có 8 skill (aip-status, artifact-templates, brainstorming, git-release, git-workflow, git-worktree, plan-execution, using-aip); brief ghi 7 là đếm nhầm (G1k mục 2). Spec theo code (nguồn sự thật > tài liệu): 55 đích, 165 case.
- **Mở khoá request sau:** request 2 chỉ bắt đầu khi `01-workflows` có `Part: complete` và coverage workflows xanh; request 4b tương tự với `02-backend`; nhánh của chúng cắt từ `feature/eval-baseline` tại commit đó vì mốc chưa có trên master (AC7.5). Rủi ro: nếu `feature/eval-baseline` bị sửa lịch sử hoặc merge trước, nhánh sau mất mốc.
- **Δ không tách được:** `distinguishing: false` ở backend hoặc ops là kết quả hợp lệ, không phải lỗi part; nêu ở G3 (G1k mục 1).
- **Case đo sai làm mốc sai:** giảm nhẹ bằng AC7.4 (xem trace trước khi ghi) và quy tắc ghi `note`; không có cách kiểm bằng máy rằng grader "đúng".
- **Nhiễu n = 3:** cổng cho phép giảm 1 trên 3 và chạy lại một lần; một case nhiễu vẫn có thể trượt hoặc lọt oan. Mốc chỉ là tín hiệu, không phải thống kê (như `evals/README.md` đã nêu).
- **[Unverified] lệnh `/` trong `claude plugin eval`** cho `backend-init`/`frontend-init` (spike T0c). Đoán sai thì áp khoản miễn trừ AC1.4; hai skill này không đo được việc chọn skill.
- **[Unverified] khoá `plugins` của `prompt.md`:** `EVAL_PROMPT_KEYS` cho phép khoá này nhưng chưa rõ nghĩa; spike T0b quyết định hai case `cross-plugin` chạy thật hay `not_run`.
- **[Unverified] `run.passed`:** định nghĩa pass của một trial (xem Schema); spike T0a xác nhận trước khi viết `record`.
- **Rate limit và `-j 2`:** `-j` chia sẻ một rate limit [giả định]; nếu gặp lỗi 429 hạ về `-j 1`. Chạy nhiều giờ có thể gặp lỗi mạng, `record --from` gộp lại lượt chạy một phần.
- **Chi phí vượt ước tính:** mỗi lần chạy có trần 2× nên không chạy vô hạn, nhưng tổng cả đợt không có trần theo quyết định của người dùng; theo dõi bằng `progress.md`.
- **Workflow case:** `workflow-orchestrator`/`performance`/`security-review` không thấy skill của plugin khác khi chạy (G1e), nên mốc chỉ phản ánh phần của workflow; request 2 chỉ bảo vệ phần đó. [Inference]
- **Số liệu cục bộ lệch brief:** `evals/frontend/results/latest.json` (2026-11-02, n = 1) khớp brief (`fix-repro-first` đỏ ở `minimal-root-cause` arm có plugin); `latest-fix-repro-first.json` cùng ngày cho cả hai arm xanh, vì vậy nhiễu của grader `llm` là một giả thuyết (`[Inference]`) mà part frontend phải xem bằng trace.
- **Mốc chỉ ở Windows:** 3 case `linux-only` và 2 case `cross-plugin` là `not_run`; request sau không được bảo vệ ở các hành vi đó.
- **Trôi phiên bản Claude:** mốc ghi `claudeVersion`; cổng chỉ cảnh báo khi khác, không hiệu chỉnh.
- Câu hỏi mở: không có câu chặn; hai điểm cần người duyệt xác nhận ở G1 là số skill core (8 hay 7) và cách xử lý hai case `cross-plugin`.
