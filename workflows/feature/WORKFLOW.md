---
name: workflow-feature
description: "Điều phối feature/user story end-to-end: làm rõ yêu cầu → tài liệu → plan → vòng task review từng task → review cuối → kết thúc nhánh. Dùng khi người dùng muốn \"làm feature\", \"thêm tính năng\", \"thêm endpoint\", \"implement user story\", \"làm chức năng mới end-to-end\". Không dùng khi chỉ sửa lỗi hành vi đã có → workflow-bugfix."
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

- **Mục tiêu:** biến yêu cầu/user story thành feature hoàn chỉnh: test theo từng AC, task đã qua review và commit, docs/spec cập nhật, sẵn sàng duyệt diff cả nhánh.
- **Đầu vào:** yêu cầu/user story (bắt buộc); contract API, thiết kế UI, ADR (tuỳ chọn).

## Điều kiện tiên quyết

- Skill/agent đã cài (`references/checkpoints.md`, mục Điều kiện tiên quyết); baseline build/test XANH (đo ở Bước 1).

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

Ở workflow này, ⏸ ở Bước 2 là điểm dừng hỏi làm rõ, không phải cổng duyệt; ba cổng duyệt là G1 (Bước 3), G2 (Bước 4), G3 (Bước 7).

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** yêu cầu của người dùng
- **Hành động:** gọi skill `plan-execution` trước mọi việc khác, mọi cỡ việc; chạy build/test của vùng sẽ đụng, ghi số mốc; có `brief.md` thì đối chiếu `loại-việc` và `phạm-vi` với Registry của orchestrator.
- **Ràng buộc:** chỉ build/test cục bộ; không sửa code để làm xanh.
- **Đầu ra:** baseline (lệnh + exit code + số liệu).
- **Gate:** build/test xanh (exit code 0), số mốc đã ghi.
- **Khi fail:** baseline đỏ → dừng `blocked`, đề xuất `workflow-bugfix`; brief lệch route hoặc việc thật là sửa lỗi → dừng, trả `status: misrouted`; không có shell → `not_run`, `reason: no_shell`, làm tiếp Bước 2–4, tới Bước 5 chưa đo được → dừng `blocked` (chi tiết: `references/baseline-routing.md`).
- **Evidence:** lệnh + exit code + số liệu; với brief: kết luận khớp hoặc `misrouted` kèm lý do.

### Bước 2 — Làm rõ & cỡ việc ⏸

- **Thực hiện:** session chính, theo skill `engineering-spec-writing` (không giao agent hỏi người dùng)
- **Đầu vào:** yêu cầu + baseline
- **Hành động:** đọc `brief.md` (nếu có); làm rõ theo skill trong một tin nhắn gom; đề xuất hướng, xếp cỡ việc (việc rõ và nhỏ → làm thẳng, không chạy workflow), chọn phạm vi `backend`/`frontend`/`fullstack`; có FE thì lập bảng e2e; hỏi có tách task không (`references/clarify.md`, `references/task-breakdown.md`).
- **Ràng buộc:** hỏi theo `ask-user.md` của `plan-execution`; không bịa yêu cầu (`[giả định]`); chưa ghi tài liệu.
- **Đầu ra:** tóm tắt trong chat (duyệt ở G1).
- **Gate:** câu làm rõ đã trả lời (hoặc không còn); phạm vi ∈ {backend, frontend, fullstack}; không đổi schema; có FE thì có bảng e2e hoặc "không có e2e".
- **Khi fail:** còn mơ hồ → hỏi lại bằng một tin nhắn gom; đổi schema → dừng, đề xuất `data-db-migration`.
- **Evidence:** tóm tắt + câu trả lời (hoặc "quyết định của agent").

### Bước 3 — Tài liệu ⏸

- **Thực hiện:** agent `engineering-spec-analyst` ghi tài liệu → agent `backend-implementer` (skill `backend-api-contract`, chỉ khi phạm vi có API và cần file contract) chốt contract → session chính chạy builder check
- **Đầu vào:** kết quả Bước 2
- **Hành động:** `engineering-spec-analyst` ghi `requirement.md` (AC đo được, kèm `calc:` nếu có kết quả số), `design.md` chỉ khi cỡ dự án, ADR nếu ảnh hưởng kiến trúc; thiếu đầu vào → `blocked` + `questions[]`. Endpoint mới/đổi: contract OpenAPI khi cỡ dự án, repo đã có contract hoặc người dùng chọn có. Cuối cùng builder check. Spike giả định, tách task: `references/documents.md`, `references/task-breakdown.md`.
- **Ràng buộc:** trình tài liệu theo `ask-user.md` của `plan-execution`; agent chỉ ghi trong `docs/`; không code implementation; cỡ "thay đổi nhỏ" chỉ có `requirement.md`.
- **Đầu ra:** `requirement.md` (+ `design.md`, `tasks.md`) trong `docs/requests/<ngày>-<slug>/`; contract hoặc ghi "không có API".
- **Gate:** AC đo được (`check-request.mjs` không còn W22); builder check xong; spike có kết quả hoặc nêu ở G1; contract hợp lệ hoặc ghi rõ không có; người dùng đã duyệt (G1, tính là duyệt E2).
- **Khi fail:** AC không đo được hoặc agent `blocked` mà session chính không tự trả lời được → hỏi người dùng; contract xung đột → dừng, hỏi cách xử lý; hướng sai → quay lại Bước 2.
- **Evidence:** đường dẫn tài liệu + trích AC; kết quả builder check, spike.

### Bước 4 — Plan ⏸

- **Thực hiện:** session chính, theo skill `engineering-plan-writing`
- **Đầu vào:** tài liệu Bước 3
- **Hành động:** cỡ "thay đổi nhỏ" → ghi "bỏ qua: cỡ thay đổi nhỏ, không có `plan.md`", sang Bước 5. Cỡ dự án: viết `plan.md` theo skill, chạy `node <thư mục skill artifact-templates>/scripts/check-request.mjs docs/requests/<ngày>-<slug>/` và, khi có part (`## Bảng part`), `check-partition.mjs` (`references/plan-step.md`).
- **Ràng buộc:** trình plan theo `ask-user.md` của `plan-execution`; không sinh mã nguồn, không sửa `requirement.md`/`design.md` (đủ: `references/plan-step.md`).
- **Đầu ra:** `plan.md` gốc và `parts/*/plan.md`, hoặc dòng bỏ qua.
- **Gate:** `check-request.mjs` không còn cảnh báo ngoài W9 và W11 của năng lực chỉ khai `thêm`; `check-partition.mjs` không còn cảnh báo (hoặc nhóm đã chạy tuần tự); mọi AC có task phủ; người dùng đã duyệt plan.
- **Khi fail:** lỗi ở tài liệu → quay lại Bước 3; plan còn mơ hồ → hỏi người dùng ở checkpoint.
- **Evidence:** đường dẫn plan + output `check-request.mjs`, `check-partition.mjs`.

### Bước 5 — Vòng task

- **Thực hiện:** session chính điều phối theo skill `plan-execution`, giao theo `**Kind:**` agent `backend-implementer`, agent `frontend-implementer` rồi agent `frontend-test-writer`, agent `frontend-data-integrator`, agent `frontend-e2e-test-writer`; review bởi agent `backend-reviewer` hoặc agent `frontend-reviewer`; kiểm giao diện thật theo skill `frontend-manual-check`
- **Đầu vào:** plan đã duyệt (cỡ "thay đổi nhỏ": `requirement.md`)
- **Hành động:** chạy `plan-execution` (`task-loop.md`): thẻ Cách thực thi trước Task 1, `Task <n>: start` trước khi giao agent, ledger `progress.md`. Giao agent theo `**Kind:**`, kiểm `agent_result`, commit qua `git-workflow` không dừng. Task cỡ Nhỏ chỉ chịu review cuối; task khác review `task-review`, finding `blocker`/`major` vào vòng sửa tối đa 3 vòng (vòng 3 agent mới chạy opus), hết vòng thì ghi `Ruling:`; xong ghi `Task <n>: complete`. Chuỗi agent theo Kind, cỡ nhỏ, chia part, `tasks.md`, kiểm giao diện thật: `references/task-loop.md`, `references/task-breakdown.md`, `references/ui-check.md`.
- **Ràng buộc:** chỉ sửa file trong `**Files:**`; không sửa code production để "cho test xanh", không xoá hay nới test; lệch contract → dừng, quay lại Bước 3; agent không commit, push, gọi agent khác (`references/task-loop.md`, mục Ràng buộc).
- **Đầu ra:** code + test, ≥ 1 commit mỗi task trên `feature/`, ledger.
- **Gate:** mọi task `Task <n>: complete` kèm evidence test; có part thì mọi part `merged <hash>` hoặc `bỏ`; mỗi AC ≥ 1 test (e2e `not_run` vì thiếu môi trường hợp lệ, ghi `remaining_risks`); TDD `có` có `tdd.red`/`tdd.green`; không còn `blocker` mở chưa có `Ruling:`; build/lint xanh (đủ: `references/task-loop.md`, mục Gate).
- **Khi fail:** `agent_result` hỏng → giao lại cho chính agent, tối đa 2 lần rồi hỏi người dùng; test đỏ hoặc finding review → vòng sửa, tối đa 3 vòng rồi `Ruling:`; agent `blocked` → chỉ hỏi người dùng khi thuộc loại dừng; contract lệch → quay lại Bước 3; thiếu codegen/thư viện data, hoặc plan hỏng → hỏi người dùng.
- **Evidence:** ledger + `git log`; lệnh build/test + exit code; `tdd.red`/`tdd.green`.

### Bước 6 — Review cuối

- **Thực hiện:** agent `backend-reviewer` ∥ agent `frontend-reviewer` (chỉ phía có đụng; reviewer chạy `model: opus`) ∥ agent `engineering-quality-auditor` (model mặc định). Diff không chạm backend hay frontend thì `general-purpose` `model: opus` thay hai reviewer đó.
- **Đầu vào:** toàn nhánh `MERGE_BASE..HEAD`, Review Focus, `Ruling:`
- **Hành động:** theo `final-review.md` của `plan-execution`: reviewer tìm lỗi review từng task không thấy và xét từng `Ruling:`; auditor chạy quality/security gate (chỉ ở bước này). Rồi đúng một lần sửa mọi `blocker`/`major` trong phạm vi (`model: opus`) và một re-review; không có làn sửa thứ hai. Có contract hoặc `ui-check.md`: `references/final-review.md`.
- **Ràng buộc:** reviewer/auditor chỉ đọc; mọi finding có `file:line` + evidence; không lặp lại vòng sửa — phần còn lại trình ở Bước 7.
- **Đầu ra:** finding theo severity, `ruling_review[]`.
- **Gate:** 0 `blocker` trong phạm vi; có contract thì 0 drift; `major` đã sửa hoặc ghi `remaining_risks`/`Ruling:` để quyết ở Bước 7.
- **Khi fail:** còn `blocker` sau một lần sửa và một re-review → quay lại Bước 5, tối đa 2 lần rồi hỏi người dùng; drift mà lỗi ở contract → quay lại Bước 3; `Ruling:`/finding chạm loại dừng của `plan-execution` → hỏi người dùng.
- **Evidence:** finding + số còn lại; `ruling_review[]`.

### Bước 7 — Kết thúc nhánh ⏸

- **Thực hiện:** session chính, theo skill `plan-execution` (`finish.md` của skill đó) và skill `git-workflow`
- **Đầu vào:** nhánh đã qua review cuối + ledger
- **Hành động:** theo `finish.md` của `plan-execution`: cập nhật docs/spec sống; chạy `check-request.mjs` (kèm `--base <nhánh gốc>`); full suite một lần; trình diff cả nhánh (G3) kèm `rulings`. `mergeLocal` bật thì duyệt G3 là đồng ý merge local; thiếu khoá thì đúng 3 lựa chọn trong câu hỏi G3: merge local / push + PR / giữ nguyên (mặc định). Merge local theo mục "Merge local theo khoá" của `finish.md`; ca lỗi chặn: `references/finish-branch.md`. Ghi `Plan: complete` vào ledger.
- **Ràng buộc:** G3 hỏi theo `ask-user.md` của `plan-execution`; không merge, không push khi người dùng chưa chọn (không trả lời → giữ nguyên), không push lên nhánh protected; không xoá nhánh, amend, squash, force-push khi chưa xác nhận; không đưa G3 khi full suite đỏ.
- **Đầu ra:** docs/spec sống, full suite, `rulings`, lựa chọn.
- **Gate:** docs/spec sống đã cập nhật hoặc "không ảnh hưởng"; `check-request.mjs` không còn cảnh báo; full suite xanh; người dùng đã duyệt G3 và chọn 1 trong 3 lựa chọn (hoặc `mergeLocal: true`).
- **Khi fail:** full suite đỏ → dừng, sửa rồi chạy lại tối đa 2 lần, vẫn đỏ → báo `blocked`; không xác định được docs bị ảnh hưởng → hỏi lại người dùng; yêu cầu sửa thêm sau khi xem diff → quay lại Bước 5, tối đa 2 lần rồi hỏi người dùng.
- **Evidence:** output `check-request.mjs`; full suite + exit code; `Plan: complete`; lựa chọn.

## Checkpoint

Ba cổng cố định: G1 (Bước 3), G2 (Bước 4), G3 (Bước 7). Các điểm hỏi khác và 6 loại dừng: `references/checkpoints.md`; Bước 5–6 chạy liên tục.

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 3 (G1) | Tài liệu, bảng e2e | Người dùng xác nhận (duyệt E2) |
| 4 (G2) | Plan, bảng task kèm `**Ước lượng:**` | Người dùng duyệt plan |
| 7 (G3) | Diff cả nhánh, `rulings`, full suite | Người dùng duyệt diff và chọn |

## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Full suite đỏ (Bước 7) | Dừng, không đưa G3 (không merge dù `mergeLocal: true`); sửa tối đa 2 lần, vẫn đỏ → `blocked` |

Tình huống khác → đọc `references/error-matrix.md`.

- **Điều kiện dừng:** AC không đo được sau khi hỏi lại; `blocker` không sửa được; loại dừng của `plan-execution`; người dùng không duyệt diff.
- **Rollback:** task đã commit trên `feature/`; người dùng tự bỏ commit/nhánh bằng git thủ công, workflow không tự `reset --hard`, xoá nhánh, amend, squash (`references/checkpoints.md`, mục Rollback).

## Definition of Done

- [ ] Baseline đã đo; hướng, cỡ việc, phạm vi đã xác nhận; AC đo được; tài liệu và plan được duyệt (cỡ nhỏ: không có plan) — evidence: Bước 1–4
- [ ] Mọi task `complete`, có commit, qua review; mỗi AC ≥1 test; build xanh — evidence: Bước 5
- [ ] Review cuối 0 `blocker`, 0 drift contract; docs/spec sống cập nhật; full suite xanh; G3 đã duyệt — evidence: Bước 6–7

## Report cuối

Trả về đúng khối sau; mục nào không chạy được ghi `status: not_run` kèm `reason`.

```yaml
workflow_result:
  workflow: workflow-feature
  status: completed        # completed | failed | blocked | misrouted
  summary: "<1–3 câu>"
  changes: { added: [], modified: [], deleted: [] }
  validation:
    - command: "<lệnh>"
      exit_code: 0
      status: passed       # passed | failed | not_run
      summary: "<số liệu>"
      reason: ""
  findings: []             # severity, category, location, evidence, impact, recommendation, confidence
  remaining_risks: []
  docs_updated: []
  next_actions: []
  rulings: []              # mọi dòng `Ruling:` đã ghi trong ledger; rỗng nếu không có
```
