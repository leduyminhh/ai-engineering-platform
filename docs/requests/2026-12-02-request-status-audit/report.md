# Báo cáo đối soát Trạng thái các request cũ

- Ngày: 2026-12-02
- Phạm vi: 22 request ở `docs/requests/` còn ghi draft/approved/in-progress. Chỉ sửa docs, không đổi code hay version plugin.
- Cách làm: với mỗi request đọc design/brief/plan, tìm commit merge trên master (`git log master --grep`, `git merge-base --is-ancestor <hash> master`), rồi kiểm hành vi trong code khi AC cho phép. Checkbox AC và plan trong các file cũ không đáng tin (nhiều request đã merge vẫn để `[ ]`), nên không dùng chúng làm bằng chứng.

## Kết quả

| Request | Kết luận | Bằng chứng |
|---|---|---|
| 2026-10-20-verification-gate | Một phần, giữ `in-progress`, ghi rõ phần còn lại | Task 1–5 merge `dabc13f`. `evals/README.md` bảng kết quả có `backend/code-review-readonly`, `engineering/spec-writing-routes`, `workflows/bugfix-routes` (AC3.1/3.2). Còn: smoke hook Stop thật (README dòng 33: `gate-stop` chỉ có contract test) và I-2. Giữ `plan.md`. |
| 2026-10-21-aip-trends-master-spec | Giữ `in-progress` (tài liệu sống); sửa hai dòng bảng đã lỗi thời | Bảng mục 3 ghi 4e "chờ duyệt diff" và 6a "chờ merge", nay là `c149703b` và `ebfef4a`. Còn mở thật: P6b (không có `aip-runner` trong repo), P4c, I-2. |
| 2026-10-21-ci-runner | Một phần, giữ nguyên | Dòng trạng thái đã đúng: P6a merge `ebfef4a`, P6b chưa hiện thực. AC 7/7 đã tick. |
| 2026-10-22-permission-modes | merged `c149703b` | `git merge-base --is-ancestor` ok; 17/17 AC đã tick; sau đó đổi tên chế độ ở `2026-11-19-permission-modes-standard`. Xoá `plan.md`. |
| 2026-10-23-permission-modes-phase2 | merged `4d677e64` | R9 có trong `docs/specs/hooks-gates/spec.md:40` với nguồn là request này; cảnh báo file bị git theo dõi ở `cli/lib/mode.mjs:220`. Xoá `plan.md`. |
| 2026-10-23-eval-coverage-and-upgrade | merged `eb386ec9` | `scripts/eval-run.mjs` và `evals/` có trên master; follow-up sau review đã tick. AC1.1 còn `[ ]` vì chờ follow-up đã làm, không sửa checkbox. Các mục B6/B7/B8/C10 thành request riêng; C11 ("When not to act"): grep SKILL.md không thấy, [Unverified] chưa làm. Xoá `plan.md`. |
| 2026-10-23-workflow-self-sufficient | merged `37b584d8` | Có `core/skills/plan-execution/` (scripts `task-brief`, `review-package`, `ledger`), `engineering-plan-writing`, `backend-fix`/`frontend-fix`, bước baseline trong `workflows/performance`, reviewer correctness trong `workflows/security-review`. Xoá `plan.md` (thư mục `research/` giữ). |
| 2026-10-29-aip-statusline | merged `68211405` | Chạy thật: stdin `used_percentage 45` in `ctx 45% ⚠ bàn giao sau gói` (AC1.1), stdin hỏng thoát 0 (AC1.3), `--soft 70 --hard 60` thoát 2 (AC1.4). Xoá `plan.md`. |
| 2026-10-29-embedded-mode | merged `68211405` | Mục "Chế độ nhúng" có trong `core/principles/workflow-output-contract.md`; `grep -L` không thấy agent nào thiếu dòng trỏ tới mục này. Xoá `plan.md`. |
| 2026-10-29-engineering-repo-audit | merged `68211405` | Skill `engineering-repo-audit` có trong `plugins/engineering` và `_cowork.json`; mục "Đọc phần liên quan (caller/callee)" ở `review-dimensions.md` của backend và frontend (giới hạn 5 symbol); case `repo-audit-readonly` (`658020d2`). Xoá `plan.md`. |
| 2026-10-30-handoffpath-scope | merged `b37ae3d1` | `core/hooks/scripts/session-start.mjs:130-133` chỉ nhận `.md` trong project, kể cả sau symlink; test ở `test/contract/90-hooks.contract.mjs`. Không có plan. |
| 2026-11-03-audit-mustfix | merged `19291a76` | 13/13 AC và 12/12 bước plan đã tick; commit `9c7bcb0f`…`e5e4c281`. Xoá `plan.md`. |
| 2026-11-10-workflow-progress-plan-quality | merged `73ba86e6` | Câu "không gửi dòng trạng thái giữa chừng" không còn; `task-loop.md` có mục "Báo tiến độ"; `plan-structure.md` có `**Ước lượng:**`; `self-review.md` có mục 6 "Files đủ"; `engineering-spec-writing` có bước spike. Không có plan. |
| 2026-11-11-process-discernment | merged `ea462ce4` | Đầu ra của request là chính brief (kiểm kê); hướng B làm ở `2026-11-11-reasoning-review` (merged `39ef1f1f`). |
| 2026-11-12-ac-input-normalization | Chưa làm, giữ `approved` | `clarify-core.md`, template `requirement`, `engineering-spec-writing/references/` không có từ khoá về chuẩn hoá đầu vào (strip, rỗng/null, đơn vị đếm). |
| 2026-11-12-infra-as-code | Chưa làm, giữ `approved` | `plugins/ops/skills/` chỉ có `ops-deploy-release`, `ops-incident-troubleshooting`, `ops-observability`. |
| 2026-11-12-internal-component-contract | Chưa làm, giữ `approved` | `backend-api-contract/references/` chỉ có `contract-drift-check.md`, `openapi-first.md`, `versioning.md`; grep "hợp đồng nội bộ" trong `plugins/` và `core/` không ra gì. |
| 2026-11-12-multi-component-deploy | Chưa làm, giữ `approved` | Grep "nhiều component" và "ngân sách RAM" trong `plugins/ops` và `core` không ra gì. |
| 2026-11-12-routing-rank1-miss | Chưa làm, giữ `approved` | Không có bảng phân loại 74 dòng. `node scripts/routing-score.mjs` hiện cho positive 160/227 (70%), negative 158/167 (94%): khoá nâng 69 → 70 qua commit khác, vẫn còn nhiều prompt trượt. |
| 2026-11-12-skill-coverage-audit | merged `f6357293` (cả `brief.md` và `backlog.md`) | Backlog là đầu ra của brief và có trên master; người dùng đã chọn top 5, thành 5 brief ở trên. |
| 2026-11-13-frontend-trial | merged `a9d2c4ed` (thêm dòng Trạng thái vào `trial-design.md`, trước đó không có dòng nào) | Báo cáo trial merge `a9d2c4ed`; N1–N5 rút ra từ báo cáo đã merge ngày 2026-11-16 theo ghi chú bàn giao frontend. |
| 2026-11-13-hook-ps-write-flags | merged `9731615b` | R24 trong `docs/specs/hooks-gates/spec.md:19` ghi nguồn là request này; ca `Set-Content -Encoding utf8 …` ở `test/contract/99-path-permissions.contract.mjs:414`; `node test/validate.mjs --only path-permissions` 1229 pass, 0 fail. |

## Chưa chắc, ghi lại không đoán

- AC của các design merged vẫn để `[ ]` (permission-modes-phase2, workflow-self-sufficient, statusline, embedded-mode, repo-audit, handoffpath, workflow-progress-plan-quality, hook-ps-write-flags). Không tick vì chưa kiểm từng AC; trạng thái dựa trên merge commit cộng kiểm hành vi mẫu ở bảng.
- `node test/validate.mjs --only permission-modes` báo 1 fail (`P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực`). [Inference] do `.claude/aip-gate.json` của worktree đặt `mode: confined` (memory ghi cấu hình `full` làm đỏ test hook ở repo chính); chưa chạy lại trên clone sạch. Không thuộc phạm vi docs.
- Các request ghi "merged" ở trên không kèm kiểm eval thật; những nhãn [Unverified] trong `evals/README.md` không đổi.
