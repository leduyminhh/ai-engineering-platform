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

- **Mục tiêu:** yêu cầu/user story → feature hoàn chỉnh: test theo AC, task qua review và commit, docs/spec cập nhật, sẵn sàng duyệt diff cả nhánh.
- **Đầu vào:** yêu cầu/user story; tuỳ chọn: contract API, thiết kế UI, ADR.

## Điều kiện tiên quyết

- Skill/agent đã cài (danh sách: `references/checkpoints.md`, mục Điều kiện tiên quyết); baseline XANH (đo ở Bước 1).
- Artifact phải có sẵn (đọc ở Bước 2): `project-knowledge/architecture.md` (backend và/hoặc frontend, tuỳ phạm vi); `design-system.md` nếu có phần frontend.

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

Ở workflow này ⏸ Bước 2 là điểm hỏi làm rõ, không phải cổng; cổng là G1 (Bước 3), G2 (Bước 4), G3 (Bước 7).

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** yêu cầu của người dùng
- **Hành động:** gọi skill `plan-execution` trước mọi việc; đọc `project-knowledge/quality-bar.md`, thiếu thì dò theo skill `plan-execution` (`quality-bar-setup.md`), không hỏi; chạy build/test vùng sẽ đụng; có `brief.md` thì đối chiếu `loại-việc` và `phạm-vi` với Registry của orchestrator. Sau baseline, đọc vùng code: nếu việc thật chỉ là sửa lỗi hành vi đã có thì không khớp `workflow-feature`.
- **Ràng buộc:** chỉ build/test cục bộ; không chạy lệnh tác động môi trường; không sửa code để làm xanh.
- **Đầu ra:** baseline.
- **Gate:** build/test xanh (exit code 0), số mốc đã ghi.
- **Khi fail:** baseline đỏ → dừng `blocked`, đề xuất `workflow-bugfix`; brief lệch route (trừ khi `route-đã-duyệt` trùng workflow này) hoặc việc thật là sửa lỗi → dừng, trả `status: misrouted`; không có shell → `not_run`, `reason: no_shell`, làm tiếp Bước 2–4, Bước 5 chưa đo được → dừng `blocked`. Ca `route-đã-duyệt` hoặc không shell → đọc `references/baseline-routing.md`, mục Khi fail.
- **Evidence:** lệnh + exit code + số liệu; brief: khớp hoặc `misrouted` kèm lý do.

### Bước 2 — Làm rõ & cỡ việc ⏸

- **Thực hiện:** session chính, theo skill `engineering-spec-writing` (không giao agent hỏi người dùng)
- **Đầu vào:** yêu cầu + baseline
- **Hành động:** đọc `brief.md` (nếu có), làm rõ gom một tin nhắn (luồng đầy đủ thiếu file: thẻ quality-bar cùng tin nhắn gom); đề xuất hướng, xếp cỡ việc (rõ và nhỏ → làm thẳng), chọn phạm vi (`phạm-vi` brief `code-be`/`code-fe`/`fullstack`; `data` → chạy `data-db-migration`, chưa verify thì dừng); FE thì lập bảng e2e, thiếu `project-knowledge/ui-inventory.md` thì đề nghị `frontend-ui-inventory`; hỏi có tách task không. Có brief, FE hoặc tách task → đọc `references/clarify.md`, mục Hành động (`references/task-breakdown.md`).
- **Ràng buộc:** hỏi theo `ask-user.md`; không bịa yêu cầu (`[giả định]`); chưa ghi tài liệu.
- **Đầu ra:** tóm tắt trong chat (duyệt ở G1).
- **Gate:** câu làm rõ đã trả lời; phạm vi ∈ {backend, frontend, fullstack}; không đổi schema; có FE thì có bảng e2e hoặc ghi không có.
- **Khi fail:** còn mơ hồ → hỏi lại bằng một tin nhắn gom; đổi schema chưa verify migration → dừng; chạy `data-db-migration`.
- **Evidence:** tóm tắt + câu trả lời.

### Bước 3 — Tài liệu ⏸

- **Thực hiện:** agent `engineering-spec-analyst` ghi tài liệu → agent `backend-implementer` (skill `backend-api-contract`, chỉ khi có API cần file contract) chốt contract → session chính chạy builder check
- **Đầu vào:** kết quả Bước 2 (session chính chuyển cho agent; agent không hỏi người dùng)
- **Hành động:** `engineering-spec-analyst` ghi `requirement.md` (AC đo được, `calc:` nếu có kết quả số), `design.md` chỉ khi cỡ dự án, ADR nếu ảnh hưởng kiến trúc. Endpoint mới/đổi: contract OpenAPI khi cỡ dự án, repo đã có contract hoặc người dùng chọn có. Cuối: builder check. Spike giả định công cụ → đọc `references/documents.md`, mục Hành động; tách task → `references/task-breakdown.md`, mục Bước 3.
- **Ràng buộc:** trình tài liệu theo `ask-user.md`; agent chỉ ghi trong `docs/`, không code implementation; không đổi kiểu kiến trúc đã chốt.
- **Đầu ra:** `requirement.md` (+ `design.md`, `tasks.md`) trong `docs/requests/<ngày>-<slug>/`; contract hoặc "không có API".
- **Gate:** AC đo được (`check-request.mjs` không còn W22); builder check xong; spike có kết quả hoặc nêu ở G1; contract hợp lệ hoặc không có; người dùng đã duyệt (G1 = duyệt E2).
- **Khi fail:** AC không đo được hoặc agent `blocked` mà session chính không tự trả lời được → hỏi người dùng; contract xung đột → dừng, hỏi cách xử lý; hướng sai → quay lại Bước 2.
- **Evidence:** đường dẫn tài liệu, trích AC, builder check, spike.

### Bước 4 — Plan ⏸

- **Thực hiện:** session chính, theo skill `engineering-plan-writing`
- **Đầu vào:** tài liệu Bước 3
- **Hành động:** cỡ "thay đổi nhỏ" → ghi "bỏ qua: không có `plan.md`", sang Bước 5. Cỡ dự án: viết `plan.md`, chạy `check-request.mjs` và, khi có `## Bảng part`, `check-partition.mjs`. Có part hoặc cảnh báo → đọc `references/plan-step.md`, mục Hành động.
- **Ràng buộc:** trình plan theo `ask-user.md`; không sinh mã nguồn, không sửa tài liệu Bước 3; không xoá `**Files:**` hay test để tắt cảnh báo.
- **Đầu ra:** `plan.md` gốc và `parts/*/plan.md`, hoặc dòng bỏ qua.
- **Gate:** `check-request.mjs` không còn cảnh báo ngoài W9 và W11 của năng lực chỉ khai `thêm`; `check-partition.mjs` không còn cảnh báo; mọi AC có task phủ; người dùng đã duyệt plan.
- **Khi fail:** lỗi ở tài liệu → quay lại Bước 3; plan còn mơ hồ → hỏi người dùng ở checkpoint.
- **Evidence:** đường dẫn plan + output `check-*`.

### Bước 5 — Vòng task

- **Thực hiện:** session chính điều phối theo skill `plan-execution`, giao agent `backend-implementer`, agent `frontend-implementer` rồi agent `frontend-test-writer`, agent `frontend-data-integrator`, agent `frontend-e2e-test-writer`; review bởi agent `backend-reviewer` hoặc agent `frontend-reviewer`; kiểm giao diện thật theo skill `frontend-manual-check`
- **Đầu vào:** plan đã duyệt (cỡ nhỏ: `requirement.md`)
- **Hành động:** chạy `plan-execution` (`task-loop.md`): thẻ Cách thực thi trước Task 1, `Task <n>: start` trước khi giao agent; giao theo `**Kind:**`, commit qua `git-workflow` không dừng; review từng task (cỡ Nhỏ chỉ review cuối), sửa tối đa 3 vòng rồi `Ruling:`. Chuỗi agent, part, `tasks.md` → `references/task-loop.md`, mục Hành động (`references/task-breakdown.md`); FE có màn hình → `references/ui-check.md`.
- **Ràng buộc:** chỉ sửa file trong `**Files:**`; không sửa code production để "cho test xanh", không nới test; không giả lập data ẩn; agent không commit, không push (ngoại lệ: subagent part theo `inline.md`); e2e và lượt kiểm giao diện thật chỉ chạy trên local/test, không tự dựng hạ tầng, không tự cài Playwright/công cụ; lệch contract → dừng, quay lại Bước 3. Giao integrator, e2e hoặc test-writer → đọc `references/task-loop.md`, mục Ràng buộc.
- **Đầu ra:** code + test, ≥ 1 commit mỗi task, ledger.
- **Gate:** mọi task `Task <n>: complete` kèm evidence test; có part thì mọi part `merged <hash>` hoặc `bỏ`; mỗi AC ≥ 1 test (e2e `not_run` hợp lệ: `remaining_risks`); TDD `có` có `tdd.red`/`tdd.green`; không còn `blocker` mở chưa có `Ruling:`; build/lint xanh, `FE-INT` type khớp contract; file đổi nằm trong `**Files:**`; FE có màn hình có `ui-check.md` hoặc dòng bỏ qua. Gate test-writer/e2e → `references/task-loop.md`, mục Gate.
- **Khi fail:** `agent_result` hỏng → giao lại, tối đa 2 lần rồi hỏi người dùng; test đỏ hoặc finding review → vòng sửa, tối đa 3 vòng rồi `Ruling:`; agent `blocked` → hỏi người dùng khi thuộc loại dừng; contract lệch → quay lại Bước 3; thiếu codegen/thư viện data, hoặc plan hỏng → hỏi người dùng.
- **Evidence:** ledger, `git log`, build/test + exit code, `tdd.*`.

### Bước 6 — Review cuối

- **Thực hiện:** agent `backend-reviewer` ∥ agent `frontend-reviewer` (phía có đụng; reviewer `model: opus`) ∥ agent `engineering-quality-auditor` (model mặc định). Diff không chạm backend hay frontend thì `general-purpose` `model: opus` thay hai reviewer.
- **Đầu vào:** toàn nhánh `MERGE_BASE..HEAD`, Review Focus, `Ruling:`
- **Hành động:** theo `final-review.md` của `plan-execution`; auditor chạy quality/security gate (chỉ ở bước này). Đúng một lần sửa mọi `blocker`/`major` trong phạm vi (`model: opus`) và một re-review. Có contract hoặc `ui-check.md` → đọc `references/final-review.md`, mục Hành động.
- **Ràng buộc:** reviewer/auditor chỉ đọc; finding có `file:line` + evidence.
- **Đầu ra:** finding theo severity, `ruling_review[]`.
- **Gate:** 0 `blocker` trong phạm vi; có contract thì 0 drift; `major` đã sửa hoặc ghi `remaining_risks`/`Ruling:`.
- **Khi fail:** còn `blocker` sau một lần sửa và một re-review → quay lại Bước 5, tối đa 2 lần rồi hỏi người dùng; drift do contract → quay lại Bước 3; loại dừng của `plan-execution` → hỏi người dùng.
- **Evidence:** finding + số còn lại; `ruling_review[]`.

### Bước 7 — Kết thúc nhánh ⏸

- **Thực hiện:** session chính, theo skill `plan-execution` (`finish.md` của skill đó) và skill `git-workflow`
- **Đầu vào:** nhánh đã review cuối + ledger
- **Hành động:** theo `finish.md` của `plan-execution`: cập nhật docs/spec sống; `check-request.mjs`; full suite một lần; trình diff nhánh (G3) kèm `rulings` và 3 lựa chọn: merge local / push + PR / giữ nguyên (mặc định; `mergeLocal` bật thì duyệt G3 là đồng ý merge local). Merge local lỗi → đọc `references/error-matrix.md`, `references/finish-branch.md`.
- **Ràng buộc:** G3 hỏi theo `ask-user.md`; không merge, không push khi người dùng chưa chọn, không push lên nhánh protected; không sửa vùng managed block của `AGENTS.md`/`CLAUDE.md`; không xoá nhánh, amend, squash, force-push khi chưa xác nhận; không xoá `**Files:**` hay test để tắt cảnh báo của `check-request.mjs`.
- **Đầu ra:** docs/spec sống, full suite, `rulings`, lựa chọn.
- **Gate:** docs/spec sống đã cập nhật hoặc "không ảnh hưởng"; `check-request.mjs` không còn cảnh báo; full suite xanh; G3 đã duyệt và đã chọn (hoặc `mergeLocal: true`).
- **Khi fail:** full suite đỏ → dừng, sửa, chạy lại tối đa 2 lần, vẫn đỏ → `blocked`; không rõ docs bị ảnh hưởng → hỏi lại người dùng; sửa thêm sau khi xem diff → quay lại Bước 5, tối đa 2 lần rồi hỏi người dùng.
- **Evidence:** `check-request.mjs`; full suite + exit code; `Plan: complete`; lựa chọn.

## Checkpoint

Bước 5–6 chạy liên tục; điểm hỏi khác, 6 loại dừng và bảng đầy đủ → `references/checkpoints.md`, mục Các cổng dừng.

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 3 (G1) | Tài liệu, bảng e2e | Người dùng xác nhận |
| 4 (G2) | Plan, `**Ước lượng:**` | Người dùng duyệt plan |
| 7 (G3) | Diff nhánh, `rulings` | Người dùng duyệt và chọn |

## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Full suite đỏ (Bước 7) | Dừng, không đưa G3, không merge; sửa tối đa 2 lần, vẫn đỏ → `blocked` |

Tình huống khác (merge local lỗi, thiếu trình duyệt…) → đọc `references/error-matrix.md`.

- **Điều kiện dừng:** AC không đo được sau khi hỏi lại; `blocker` không sửa được; loại dừng của `plan-execution`; diff không được duyệt.
- **Rollback:** workflow không tự `reset --hard`, xoá nhánh, amend, squash; người dùng tự bỏ commit/nhánh; hoàn tác merge → đọc `references/checkpoints.md`, mục Rollback.

## Definition of Done

- [ ] Baseline đã đo; hướng, cỡ việc, phạm vi xác nhận; AC đo được; tài liệu, plan duyệt (cỡ nhỏ: không plan) — evidence: Bước 1–4
- [ ] Mọi task `complete`, có commit, qua review; mỗi AC ≥1 test — evidence: Bước 5
- [ ] Review cuối 0 `blocker`, 0 drift contract; docs/spec sống cập nhật; full suite xanh; G3 đã duyệt — evidence: Bước 6–7

DoD chi tiết → `references/checkpoints.md`, mục Definition of Done đầy đủ.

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
