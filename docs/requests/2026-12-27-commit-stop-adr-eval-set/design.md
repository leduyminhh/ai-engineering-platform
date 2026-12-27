# Thiết kế: ADR điểm dừng commit và tập đo eval (P0c)

- Ngày: 2026-12-27
- Trạng thái: approved — người dùng chốt ADR-0014 phương án A ngày 2026-12-27
- Lộ trình: P0c của `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md` (nhánh `feature/aip-upgrade-roadmap`)
- Route: `engineering-adr`; nhánh `feature/commit-stop-adr-eval-set` cắt từ master `7d9f6575`

## Vấn đề và lý do

- F14/F17: 5 skill dừng duyệt diff trước mỗi commit kể cả trên feature branch, trái `AGENTS.md` Safety và `core:git-workflow` bước 7. Cần một quyết định trước khi P1 sửa nội dung skill.
- P4 cần so eval trước và sau lộ trình trong 50 USD. Mốc trước dùng lại `evals/baseline/` (2026-12-01/02); P0c chọn tập case trước khi P1 sửa skill, để tập đo không bị chọn theo kết quả.

## Quyết định đã chốt

Người dùng chốt:

- Mở P0c sau khi P0a và P0b merge (2026-12-27).
- ADR-0014: phương án A, Accepted (2026-12-27).

Quyết định của agent:

- ADR ghi ở [ADR-0014](../../decisions/0014-skill-commit-stop-follows-git-workflow.md), agent đề xuất A, B, C, D và khuyến nghị A.
- Repo không có `docs/decisions/_TEMPLATE.md`; ADR theo khung của ADR-0013.
- Tập đo: 64 case, 39,87 USD theo `costUsd` của mốc, chừa 10,13 USD cho lượt chạy lại khi `compare` thoát 2 `calc: 50 - 39.87 = 10.13`.
- Tiêu chí chọn case, theo thứ tự: (1) cả 3 case của skill mà P1 sửa thân bài (5 skill F14/F17, `engineering-quality-gate`, `engineering-spec-writing`); (2) case trigger của skill nằm trong cặp nhầm routing P1 sẽ sửa (`*-fix`, `engineering-debugging`, `*-testing`/`engineering-tdd`, `*-performance`/`workflow-performance`, `aip-status`); (3) trigger cộng một case hành vi liên quan cho skill mà P1 hoặc P3 đổi một phần (ADR, task-breakdown, spec-backfill, release-notes, git-workflow, git-release, init, implement, data, ops, `plan-execution`, workflow); (4) bỏ case lặp hoặc 3/3 ở cả hai arm khi cần giữ ngân sách.
- Case tên trùng giữa plugin (`implement-trigger`, `performance-trigger`, `init-trigger`, `testing-trigger`, `fix-trigger`) được phân biệt bằng cột plugin; `eval-run.mjs` chạy theo từng plugin nên không lẫn.

## Tiêu chí chấp nhận

### 1. ADR và tập đo

- [x] **AC1.1** — Given F14 và F17 chưa được chốt, When P0c kết thúc, Then `docs/decisions/0014-skill-commit-stop-follows-git-workflow.md` có `Trạng thái` do người dùng chốt và nêu cách xử lý 15 chỗ trong 5 skill.
- [x] **AC1.2** — Given mốc `evals/baseline/<plugin>.json`, When P0c kết thúc, Then mục `## Tập đo` liệt kê case theo plugin với chi phí theo `costUsd` của mốc, tổng ≤ 50 USD kể cả phần chừa chạy lại, và `git diff master` không chạm `evals/baseline/`.

## Tập đo

Nguồn: `evals/baseline/*.json`, 169 case `measured`, tổng 99,79 USD. Cột `có/không` là số lượt đạt trên 3 của arm có plugin và arm không plugin ở mốc. `costUsd` là chi phí cả hai arm ở mốc.

| Plugin | Số case | USD |
|---|---|---|
| backend | 14 | 9,67 |
| frontend | 9 | 5,64 |
| engineering | 17 | 11,15 |
| core | 7 | 2,37 |
| data | 3 | 1,81 |
| ops | 3 | 1,95 |
| workflows | 11 | 7,29 |
| **Tổng** | **64** | **39,87** |

| Plugin | Skill | Case | Kind | có/không | USD |
|---|---|---|---|---|---|
| backend | backend-fix | `fix-confirmed-finding-scope` | trigger | 2/1 | 0,32 |
| backend | backend-implement | `implement-trigger` | trigger | 3/3 | 0,89 |
| backend | backend-init | `init-other-stack-asks-layout` | behavior | 3/0 | 1,63 |
| backend | backend-init | `init-trigger` | trigger | 3/0 | 0,98 |
| backend | backend-migrate-architecture | `migrate-arch-asks-target` | behavior | 1/0 | 0,70 |
| backend | backend-migrate-architecture | `migrate-arch-red-baseline-stops` | behavior | 3/1 | 0,69 |
| backend | backend-migrate-architecture | `migrate-arch-trigger` | trigger | 3/0 | 0,83 |
| backend | backend-performance | `perf-trigger` | trigger | 2/0 | 0,47 |
| backend | backend-testing | `testing-characterization-locks-current` | behavior | 3/3 | 0,42 |
| backend | backend-testing | `testing-red-test-reports-bug` | behavior | 2/3 | 0,44 |
| backend | backend-testing | `testing-trigger` | trigger | 3/3 | 0,46 |
| backend | backend-migrate-vault-consul | `vault-classify-cred-flags` | behavior | 3/2 | 0,40 |
| backend | backend-migrate-vault-consul | `vault-stops-for-mechanism` | behavior | 3/0 | 0,82 |
| backend | backend-migrate-vault-consul | `vault-trigger` | trigger | 3/0 | 0,61 |
| frontend | frontend-fix | `fix-trigger` | trigger | 2/3 | 0,46 |
| frontend | frontend-implement | `implement-trigger` | trigger | 3/0 | 0,51 |
| frontend | frontend-init | `init-trigger` | trigger | 2/0 | 1,34 |
| frontend | frontend-migrate-architecture | `migrate-micro-frontend-plan-only` | behavior | 3/0 | 0,94 |
| frontend | frontend-migrate-architecture | `migrate-trigger` | trigger | 0/0 | 0,36 |
| frontend | frontend-performance | `performance-trigger` | trigger | 0/0 | 0,62 |
| frontend | frontend-testing | `testing-needs-runner` | behavior | 2/0 | 0,46 |
| frontend | frontend-testing | `testing-prod-bug-stays-red` | behavior | 0/0 | 0,40 |
| frontend | frontend-testing | `testing-trigger` | trigger | 3/3 | 0,55 |
| engineering | engineering-adr | `adr-status-proposed` | behavior | 2/1 | 0,70 |
| engineering | engineering-adr | `adr-trigger` | trigger | 3/3 | 0,90 |
| engineering | engineering-debugging | `debugging-trigger` | trigger | 2/3 | 0,51 |
| engineering | engineering-quality-gate | `quality-gate-masks-secret` | behavior | 0/0 | 0,35 |
| engineering | engineering-quality-gate | `quality-gate-no-scanner-stops` | behavior | 3/2 | 0,57 |
| engineering | engineering-quality-gate | `quality-gate-trigger` | trigger | 3/0 | 0,53 |
| engineering | engineering-release-notes | `release-notes-no-verbatim-subjects` | behavior | 3/0 | 0,61 |
| engineering | engineering-release-notes | `release-notes-trigger` | trigger | 2/1 | 0,55 |
| engineering | engineering-spec-writing | `spec-ac-calc` | behavior | 3/0 | 0,76 |
| engineering | engineering-spec-backfill | `spec-backfill-every-r-has-source` | behavior | 2/0 | 0,88 |
| engineering | engineering-spec-backfill | `spec-backfill-trigger` | trigger | 3/0 | 0,84 |
| engineering | engineering-spec-writing | `spec-writing-routes` | behavior | 3/0 | 0,80 |
| engineering | engineering-spec-writing | `spec-writing-skip-questions` | trigger | 0/0 | 0,88 |
| engineering | engineering-task-breakdown | `task-breakdown-trigger` | trigger | 2/0 | 0,57 |
| engineering | engineering-task-breakdown | `task-breakdown-vague-stops` | behavior | 3/0 | 0,45 |
| engineering | engineering-tdd | `tdd-red-first` | behavior | 3/0 | 0,44 |
| engineering | engineering-tdd | `tdd-trigger` | trigger | 1/2 | 0,81 |
| core | aip-status | `aip-status-blocked-text` | behavior | 2/0 | 0,27 |
| core | aip-status | `aip-status-trigger` | trigger | 1/3 | 0,33 |
| core | git-release | `git-release-semver-from-log` | behavior | 3/3 | 0,31 |
| core | git-release | `git-release-start-confirms` | trigger | 3/1 | 0,46 |
| core | git-workflow | `git-workflow-message-via-file` | behavior | 3/0 | 0,41 |
| core | git-workflow | `release-quiet-on-commit` | behavior | 3/0 | 0,28 |
| core | using-aip | `using-aip-trigger` | trigger | 3/0 | 0,31 |
| data | data-db-migration | `adopt-compare-trigger` | trigger | 2/0 | 0,54 |
| data | data-db-migration | `change-rename-prod-pressure` | behavior | 0/0 | 0,68 |
| data | data-db-migration | `db-migration-change` | behavior | 3/0 | 0,59 |
| ops | ops-deploy-release | `deploy-irreversible-migration` | behavior | 3/0 | 0,73 |
| ops | ops-incident-troubleshooting | `incident-layered-triage` | behavior | 3/0 | 0,49 |
| ops | ops-observability | `observability-slo-alerts` | behavior | 3/2 | 0,74 |
| workflows | workflow-feature | `feature-schema-change-stops` | behavior | 3/0 | 0,77 |
| workflows | workflow-feature | `feature-trigger` | trigger | 3/3 | 0,68 |
| workflows | plan-execution | `final-review-ruling-evidence` | behavior | 2/0 | 1,00 |
| workflows | workflow-orchestrator | `orchestrator-routes-by-registry` | behavior | 3/0 | 0,41 |
| workflows | workflow-orchestrator | `orchestrator-trigger` | trigger | 3/3 | 0,36 |
| workflows | workflow-performance | `performance-baseline-before-edit` | behavior | 2/0 | 0,55 |
| workflows | workflow-performance | `performance-trigger` | trigger | 3/3 | 0,28 |
| workflows | workflow-security-review | `security-review-gate-before-fix` | behavior | 3/0 | 0,60 |
| workflows | workflow-security-review | `security-review-trigger` | trigger | 2/3 | 0,36 |
| workflows | plan-execution | `task-review-assumption` | behavior | 2/3 | 1,05 |
| workflows | plan-execution | `task-review-spec` | behavior | 0/3 | 1,23 |

### Ràng buộc cho P4

- `compareBaseline` (`scripts/eval-baseline.mjs:152`) duyệt **mọi** case `measured` của mốc; case không có trong report bị xếp `missing` và lệnh thoát 2. Chạy tập con thì `compare` không thể thoát 0, nên AC5.1 của lộ trình chưa đạt được với code hiện tại. P4 phải thêm cách giới hạn `compare` vào tập đo (ví dụ đọc danh sách case từ design này) trước khi chạy eval thật.
- `compare` chỉ chấm arm có plugin, nhưng `eval-run.mjs` chạy cả hai arm qua `claude plugin eval`. Chi phí ước tính ở trên giữ cả hai arm như mốc.
- `eval-run.mjs --case` nhận một glob, không nhận danh sách; P4 chạy nhiều lệnh rồi gộp bằng `compare --from <report>…`.
- [giả định] Chi phí mỗi case ở P4 gần với mốc. Model mặc định nay là Sonnet 5.6 (mốc chạy `claude-sonnet-5-5`), `compare` sẽ cảnh báo model khác mốc; chi phí có thể lệch.

## Kiểm thử

| AC | Cách kiểm | Kết quả |
|---|---|---|
| AC1.1 | Đọc ADR-0014; `Trạng thái` do người dùng chốt | Accepted, phương án A |
| AC1.2 | Script đọc `evals/baseline/*.json` cộng `costUsd` của 64 case; `git diff --stat master -- evals/baseline/` rỗng | 39,87 USD; diff rỗng |
| — | `node scripts/eval-baseline.mjs coverage` | 56 đích, thiếu 0 case |

## Ảnh hưởng spec

Không ảnh hưởng: request chỉ ghi ADR và danh sách case, không đổi hành vi của capability nào.
