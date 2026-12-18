---
name: workflow-feature
description: "Điều phối feature/user story end-to-end: làm rõ yêu cầu → tài liệu → plan → vòng task review từng task → review cuối → kết thúc nhánh. Dùng khi người dùng muốn \"làm feature\", \"thêm tính năng\", \"thêm endpoint\", \"làm chức năng mới end-to-end\". Không dùng khi chỉ sửa lỗi → workflow-bugfix."
order: 1
title: "Feature — implement end-to-end từ yêu cầu tới commit"
kind: workflow
tier: 1
risk: medium
argument-hint: "[yêu cầu | đường dẫn requirement]"
agents: "engineering-spec-analyst,backend-implementer,frontend-implementer,frontend-data-integrator,frontend-test-writer,frontend-e2e-test-writer,backend-reviewer,frontend-reviewer,engineering-quality-auditor"
requires: "core/git-workflow,core/plan-execution,engineering/engineering-plan-writing,frontend/frontend-manual-check"
runsIn: execute
invoke: per-request
---

# Feature — implement end-to-end từ yêu cầu tới commit

## Mục tiêu & đầu vào

- **Mục tiêu:** yêu cầu/user story → feature có test theo AC, qua review, sẵn sàng duyệt diff.
- **Đầu vào:** yêu cầu/user story; tuỳ chọn: contract API, thiết kế UI, ADR.

## Điều kiện tiên quyết

- Skill/agent đã cài và artifact có sẵn (`project-knowledge/architecture.md`; `design-system.md` nếu có frontend): danh sách ở `references/checkpoints.md`, mục Điều kiện tiên quyết; baseline XANH (đo ở Bước 1).

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** yêu cầu
- **Hành động:** gọi `plan-execution` trước mọi việc; đọc `quality-bar.md` (thiếu thì dò theo `quality-bar-setup.md`, không hỏi); build/test vùng sẽ đụng; có `brief.md` thì đối chiếu `loại-việc`/`phạm-vi` với Registry.
- **Ràng buộc:** chỉ build/test cục bộ; không sửa code để làm xanh.
- **Đầu ra:** baseline.
- **Gate:** build/test xanh (exit code 0), số mốc đã ghi.
- **Khi fail:** baseline đỏ → dừng `blocked`, đề xuất `workflow-bugfix`; lệch route hoặc việc thật là sửa lỗi → dừng, trả `status: misrouted`; không có shell → `not_run`. Chi tiết → `references/baseline-routing.md`, mục Khi fail.
- **Evidence:** lệnh + exit code + số liệu; brief: khớp hoặc `misrouted`.

### Bước 2 — Làm rõ & cỡ việc ⏸

- **Thực hiện:** session chính, theo skill `engineering-spec-writing`
- **Đầu vào:** yêu cầu + baseline
- **Hành động:** đọc `brief.md` (nếu có); làm rõ gom một tin nhắn kèm câu Kiểm thử (clarify.md), thiếu `quality-bar.md` thì thêm thẻ quality-bar cùng tin nhắn gom; đề xuất hướng, cỡ việc, phạm vi (`data` → `data-db-migration`); FE: bảng e2e; hỏi tách task. Chi tiết → `references/clarify.md`, mục Hành động.
- **Ràng buộc:** hỏi theo `ask-user.md`; không bịa yêu cầu (`[giả định]`); chưa ghi tài liệu.
- **Đầu ra:** tóm tắt trong chat (duyệt ở G1).
- **Gate:** câu làm rõ đã trả lời; phạm vi ∈ {backend, frontend, fullstack}; không đổi schema.
- **Khi fail:** còn mơ hồ → hỏi lại bằng một tin nhắn gom; đổi schema chưa verify migration → dừng; chạy `data-db-migration`.
- **Evidence:** tóm tắt + câu trả lời.

### Bước 3 — Tài liệu ⏸

- **Thực hiện:** agent `engineering-spec-analyst` ghi tài liệu → agent `backend-implementer` (skill `backend-api-contract`, khi có API) chốt contract → session chính chạy builder check
- **Đầu vào:** kết quả Bước 2
- **Hành động:** ghi `requirement.md` (AC đo được), `design.md` (cỡ dự án), ADR, contract OpenAPI nếu có endpoint; cuối: builder check. Cỡ "thay đổi nhỏ": session chính tự ghi `requirement.md`. Chi tiết → `references/documents.md`, mục Hành động (`references/task-breakdown.md`).
- **Ràng buộc:** trình tài liệu theo `ask-user.md`; agent chỉ ghi trong `docs/`, không code.
- **Đầu ra:** `requirement.md` (+ `design.md`, `tasks.md`); contract hoặc "không có API".
- **Gate:** AC đo được; builder check xong; spike và contract ổn hoặc nêu ở G1; người dùng đã duyệt (G1 = duyệt E2).
- **Khi fail:** AC không đo được hoặc agent `blocked` không tự trả lời được → hỏi người dùng; contract xung đột → dừng, hỏi; hướng sai → quay lại Bước 2.
- **Evidence:** đường dẫn tài liệu, trích AC, builder check, spike.

### Bước 4 — Plan ⏸

- **Thực hiện:** session chính, theo skill `engineering-plan-writing`
- **Đầu vào:** tài liệu Bước 3
- **Hành động:** cỡ "thay đổi nhỏ" → "bỏ qua: không có `plan.md`"; cỡ dự án: viết `plan.md`, chạy `check-request.mjs` (+ `check-partition.mjs` khi có `## Bảng part`). Chi tiết → `references/plan-step.md`.
- **Ràng buộc:** trình plan theo `ask-user.md`; không sinh mã nguồn; không xoá `**Files:**`/test để tắt cảnh báo.
- **Đầu ra:** `plan.md` gốc và `parts/*/plan.md`, hoặc dòng bỏ qua.
- **Gate:** `check-request.mjs` chỉ còn W9 và W11 của `thêm`; `check-partition.mjs` sạch; mọi AC có task phủ; plan đã duyệt.
- **Khi fail:** lỗi ở tài liệu → quay lại Bước 3; plan còn mơ hồ → hỏi người dùng ở checkpoint.
- **Evidence:** đường dẫn plan + output `check-*`.

### Bước 5 — Vòng task

- **Thực hiện:** session chính theo skill `plan-execution`, giao agent `backend-implementer`, agent `frontend-implementer` rồi agent `frontend-test-writer`, agent `frontend-data-integrator`, agent `frontend-e2e-test-writer`; review bởi agent `backend-reviewer` hoặc agent `frontend-reviewer`; kiểm giao diện thật theo skill `frontend-manual-check`
- **Đầu vào:** plan đã duyệt (cỡ nhỏ: `requirement.md`)
- **Hành động:** chạy `plan-execution` (`task-loop.md`): giao theo `**Kind:**`, commit qua `git-workflow`, review từng task (cỡ Nhỏ: review cuối), sửa tối đa 3 vòng rồi `Ruling:`. Chi tiết hành động, ràng buộc, gate → đọc `references/task-loop.md` (`references/ui-check.md` khi có màn hình).
- **Ràng buộc:** chỉ sửa file trong `**Files:**`; không nới test; agent không commit, không push (ngoại lệ: subagent part theo `inline.md`); lệch contract → dừng, quay lại Bước 3.
- **Đầu ra:** code + test, commit mỗi task, ledger.
- **Gate:** mọi task `Task <n>: complete` kèm evidence test; mỗi AC ≥ 1 test (trừ `không viết test`); TDD `có` có `tdd.red`/`tdd.green`; không còn `blocker` chưa có `Ruling:`.
- **Khi fail:** `agent_result` hỏng → giao lại tối đa 2 lần rồi hỏi người dùng; test đỏ hoặc finding review → vòng sửa, tối đa 3 vòng rồi `Ruling:`; agent `blocked` hoặc plan hỏng → hỏi người dùng; contract lệch → quay lại Bước 3.
- **Evidence:** ledger, `git log`, build/test + exit code, `tdd.*`.

### Bước 6 — Review cuối

- **Thực hiện:** agent `backend-reviewer` ∥ agent `frontend-reviewer` (phía có đụng; reviewer `model: opus`) ∥ agent `engineering-quality-auditor` (model mặc định). Diff không chạm backend hay frontend thì `general-purpose` `model: opus` thay hai reviewer.
- **Đầu vào:** toàn nhánh `MERGE_BASE..HEAD`, Review Focus, `Ruling:`
- **Hành động:** theo `final-review.md` của `plan-execution`; auditor chạy quality/security gate; một lần sửa `blocker`/`major` trong phạm vi, một re-review. Chi tiết → `references/final-review.md`, mục Hành động.
- **Ràng buộc:** reviewer/auditor chỉ đọc; finding có `file:line` + evidence.
- **Đầu ra:** finding theo severity, `ruling_review[]`.
- **Gate:** 0 `blocker` trong phạm vi; có contract thì 0 drift; `major` đã sửa hoặc ghi `remaining_risks`/`Ruling:`.
- **Khi fail:** còn `blocker` sau một lần sửa và một re-review → quay lại Bước 5, tối đa 2 lần rồi hỏi người dùng; drift do contract → quay lại Bước 3; loại dừng của `plan-execution` → hỏi người dùng.
- **Evidence:** finding + số còn lại; `ruling_review[]`.

### Bước 7 — Kết thúc nhánh ⏸

- **Thực hiện:** session chính, theo skill `plan-execution` (`finish.md` của skill đó) và skill `git-workflow`
- **Đầu vào:** nhánh đã review cuối + ledger
- **Hành động:** theo `finish.md` của `plan-execution`: docs/spec sống, `check-request.mjs`, full suite một lần, trình diff (G3) kèm `rulings` và 3 lựa chọn: merge local / push + PR / giữ nguyên (mặc định). Chi tiết → `references/finish-branch.md`, mục Hành động.
- **Ràng buộc:** G3 hỏi theo `ask-user.md`; không merge, không push khi người dùng chưa chọn, không push nhánh protected; không xoá nhánh, amend, squash, force-push khi chưa xác nhận.
- **Đầu ra:** docs/spec sống, full suite, `rulings`, lựa chọn.
- **Gate:** docs/spec sống đã cập nhật hoặc "không ảnh hưởng"; `check-request.mjs` sạch; full suite xanh; G3 đã duyệt và chọn (hoặc `mergeLocal: true`).
- **Khi fail:** full suite đỏ → dừng, sửa, tối đa 2 lần, vẫn đỏ → `blocked`; không rõ docs bị ảnh hưởng → hỏi lại người dùng; sửa thêm sau khi xem diff → quay lại Bước 5, tối đa 2 lần rồi hỏi người dùng.
- **Evidence:** `check-request.mjs`; full suite + exit code; `Plan: complete`; lựa chọn.

## Checkpoint

Bước 5–6 chạy liên tục; cổng dừng → `references/checkpoints.md`, mục Các cổng dừng.

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 3 (G1) | Tài liệu, bảng e2e | Người dùng xác nhận |
| 4 (G2) | Plan, `**Ước lượng:**` | Người dùng duyệt plan |
| 7 (G3) | Diff nhánh, `rulings` | Người dùng duyệt và chọn |

## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Full suite đỏ (Bước 7) | Dừng, không đưa G3; sửa tối đa 2 lần, vẫn đỏ → `blocked` |

Tình huống khác → đọc `references/error-matrix.md`.

- **Điều kiện dừng, rollback:** không tự `reset --hard`, xoá nhánh, amend, squash → `references/checkpoints.md`, mục Điều kiện dừng, mục Rollback.

## Definition of Done

- [ ] Baseline đã đo; AC đo được; tài liệu, plan duyệt — evidence: Bước 1–4
- [ ] Mọi task `complete`, có commit, qua review; mỗi AC ≥1 test (trừ `không viết test`) — evidence: Bước 5
- [ ] Review cuối 0 `blocker`; docs/spec sống cập nhật; full suite xanh; G3 duyệt — evidence: Bước 6–7

## Report cuối

Trả về đúng khối sau; mục nào không chạy được ghi `status: not_run` kèm `reason`.

```yaml
workflow_result:
  workflow: workflow-feature
  status: completed        # | failed | blocked | misrouted
  summary: "<1–3 câu>"
  changes: { added: [], modified: [], deleted: [] }
  validation:
    - command: "<lệnh>"
      exit_code: 0
      status: passed       # | failed | not_run
      summary: "<số liệu>"
      reason: ""
  findings: []             # severity, category, location, evidence, impact, recommendation
  remaining_risks: []
  docs_updated: []
  next_actions: []
  rulings: []              # mọi dòng `Ruling:` đã ghi trong ledger; rỗng nếu không có
```
