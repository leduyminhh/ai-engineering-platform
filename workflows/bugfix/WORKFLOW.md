---
name: workflow-bugfix
description: "Điều phối sửa bug: tái hiện bằng failing test, thu evidence, root cause có xác nhận người dùng, fix tối thiểu, regression toàn bộ, review đa vai trò, commit qua git-workflow. Dùng khi người dùng muốn \"sửa bug\", \"fix lỗi\", \"debug\", \"không chạy\", \"sai kết quả\", hoặc dán stacktrace. Không dùng khi production đang sập → ops-incident-troubleshooting."
order: 2
title: "Bugfix — tái hiện, root cause, fix tối thiểu, regression"
kind: workflow
tier: 1
risk: medium
argument-hint: "[mô tả bug | issue]"
agents: "backend-test-writer,frontend-test-writer,backend-fixer,frontend-fixer,backend-reviewer,frontend-reviewer,engineering-quality-auditor"
requires: "core/git-workflow,core/plan-execution"
runsIn: execute
invoke: per-request
---

# Bugfix — tái hiện, root cause, fix tối thiểu, regression

## Mục tiêu & đầu vào

- **Mục tiêu:** sửa đúng nguyên nhân gốc: failing test tái hiện bug chuyển xanh, không phá hành vi khác, sẵn sàng duyệt diff và commit.
- **Đầu vào:** bắt buộc: mô tả bug (mong đợi vs thực tế) hoặc stacktrace/log; tuỳ chọn: bước tái hiện, metric/DB, PR nghi ngờ.

## Điều kiện tiên quyết

- Skill/agent đã cài: các agent trong `agents` của frontmatter, skill `core/git-workflow`; artifact không bắt buộc.
- Baseline: xác định được vùng code nghi ngờ; build XANH ngoài phần đang lỗi — đo ở Bước 1.

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** mô tả lỗi + vùng nghi ngờ
- **Hành động:** gọi `plan-execution` trước mọi việc; thiếu `quality-bar.md` thì dò theo `quality-bar-setup.md`, không hỏi; build/test vùng nghi ngờ, ghi số mốc; có `brief.md` → đối chiếu `loại-việc`/`phạm-vi` với Registry.
- **Ràng buộc:** chỉ build/test cục bộ; không sửa code để làm xanh.
- **Đầu ra:** baseline.
- **Gate:** build xanh; số mốc ghi xong (test được đỏ đúng vì bug).
- **Khi fail:** brief lệch route hoặc việc thật là thêm hành vi mới → dừng, trả `status: misrouted`; build đỏ, hoặc test đỏ ngoài vùng bug → dừng `blocked`. Chi tiết → `references/baseline-routing.md`.
- **Evidence:** lệnh + exit code + số liệu; brief: khớp hoặc `misrouted`.

### Bước 2 — Hiểu bối cảnh

- **Thực hiện:** session chính
- **Đầu vào:** mô tả bug / stacktrace
- **Hành động:** làm rõ mong đợi vs thực tế và phía ảnh hưởng (BE/FE/cả hai); FE thiếu `ui-inventory.md` → cảnh báo vào Evidence.
- **Ràng buộc:** không phỏng đoán nguyên nhân; không sửa code.
- **Đầu ra:** mong đợi vs thực tế + phía BE/FE.
- **Gate:** như Đầu ra.
- **Khi fail:** không đủ để phân biệt mong đợi vs thực tế → hỏi lại người dùng.
- **Evidence:** report bước.

### Bước 3 — Tái hiện

- **Thực hiện:** agent `backend-test-writer` ∥ agent `frontend-test-writer` (chỉ phía có lỗi theo Bước 2)
- **Đầu vào:** Bước 2
- **Hành động:** đầu bước: ở `main`/`master`/`dev`/`develop` → tạo `bugfix/<slug>` qua `core:git-workflow` (không tạo được → dừng `blocked`); viết failing test đỏ đúng lý do bug. Chi tiết → `references/reproduce.md`, mục Hành động.
- **Ràng buộc:** không sửa code production; test không phụ thuộc thứ tự/thời gian thực/mạng thật.
- **Đầu ra:** failing test đỏ, hoặc log tái hiện thủ công.
- **Gate:** test đỏ đúng lý do (hoặc tái hiện thủ công kèm evidence); file đổi chỉ gồm file test (và fixture/mock).
- **Khi fail:** không tái hiện được bug → quay lại Bước 2, hoặc hỏi người dùng bước tái hiện.
- **Evidence:** lệnh test + output đỏ; file đổi; tên nhánh.

### Bước 4 — Thu evidence

- **Thực hiện:** session chính
- **Đầu vào:** Bước 3
- **Hành động:** thu log/stacktrace/metric/DB, thay đổi gần đây, code tương tự đang đúng; gỡ hết log tạm trước Bước 5; skill `engineering-debugging` (khi skill đã cài). Chi tiết → `references/evidence.md`.
- **Ràng buộc:** không mask sai lệch hay bỏ qua log; không suy diễn khi chưa có evidence.
- **Đầu ra:** tập evidence gắn với lỗi.
- **Gate:** ≥1 evidence gắn với lỗi; diff sạch so với mốc đầu bước.
- **Khi fail:** không thu được evidence → hỏi người dùng log/quyền truy cập; còn log tạm → gỡ hết, kiểm lại gate.
- **Evidence:** log/metric/DB kèm timestamp; thay đổi gần đây; code tương tự.

### Bước 5 — Root cause ⏸

- **Thực hiện:** session chính
- **Đầu vào:** Bước 3 + Bước 4
- **Hành động:** nêu giả thuyết kèm cách kiểm; dựng chuỗi nhân quả từ evidence, truy ngược tới nguồn; đối chiếu lý do đỏ của test Bước 3; trình người dùng xác nhận trước khi fix; cỡ đủ, thiếu file: thẻ quality-bar cùng lượt. Skill `engineering-debugging` (khi skill đã cài); chi tiết → `references/root-cause.md`.
- **Ràng buộc:** không kết luận khi evidence chưa đủ khớp; bug nhỏ hay test đã đỏ sẵn không phải lý do bỏ bước. Không có công cụ hỏi có lựa chọn → `status: blocked`, câu hỏi ở `next_actions`, không sửa code.
- **Đầu ra:** root cause kèm evidence; **danh sách file/module được sửa**; cỡ nhỏ hay đủ (`references/small.md`); người dùng xác nhận.
- **Gate:** nhân quả khớp evidence và lý do đỏ của test Bước 3; người dùng đồng ý; có danh sách file được sửa; không còn thay đổi thử.
- **Khi fail:** người dùng không đồng ý root cause → quay lại Bước 4 hoặc xem lại giả thuyết; lý do đỏ của test Bước 3 lệch → quay lại Bước 3 sửa test.
- **Evidence:** giả thuyết, evidence trích dẫn, danh sách file, xác nhận.

### Bước 6 — Fix tối thiểu

- **Thực hiện:** agent `backend-fixer` ∥ agent `frontend-fixer` (chỉ phía có lỗi theo Bước 2)
- **Đầu vào:** oracle = failing test Bước 3 + root cause, danh sách file Bước 5; oracle khác → `references/fix.md`, mục Đầu vào.
- **Hành động:** ghi mốc `git status --porcelain` (+ `git hash-object` file test bẩn) TRƯỚC khi dispatch; agent sửa đúng nguyên nhân gốc theo skill `backend-fix`/`frontend-fix` (chế độ `bug`), trong danh sách file, mỗi lần một thay đổi.
- **Ràng buộc:** điều cấm của bảng Xử lý lỗi; không sửa ngoài danh sách file (cần mở rộng → agent trả `blocked`, hỏi người dùng); bug FE → `frontend-fixer`, BE → `backend-fixer` (trừ cỡ nhỏ: session chính tự sửa theo skill đó).
- **Đầu ra:** code fix đạt Gate.
- **Gate:** oracle, build/lint xanh; file đổi ⊆ danh sách Bước 5, không có file test; session chính tự chạy lại oracle, ghi exit code.
- **Khi fail:** agent `blocked` → hỏi người dùng mở rộng danh sách; test vẫn đỏ → quay lại Bước 5; diff lệch danh sách → revert. 3 lần sửa thất bại (6→5, 7→6, 8→6) → dừng `ask_user`, hỏi câu hỏi kiến trúc.
- **Evidence:** report agent; số lần sửa thất bại; exit code oracle.

### Bước 7 — Regression

- **Thực hiện:** agent `backend-test-writer` ∥ agent `frontend-test-writer` (phía đã fix; cỡ nhỏ: chạy suite trực tiếp, không giao agent)
- **Đầu vào:** Bước 6
- **Hành động:** chạy toàn bộ suite phía đã fix, không chỉ test mới; đối chiếu số test trước/sau.
- **Ràng buộc:** không xoá/nới test nào để toàn bộ pass.
- **Đầu ra:** toàn bộ test suite pass.
- **Gate:** toàn bộ test pass; so với mốc đầu bước, file đổi (`git diff --name-only`) chỉ gồm file test (và fixture/mock).
- **Khi fail:** test khác đỏ do fix gây ra → quay lại Bước 6 điều chỉnh fix, không nới test đang đỏ.
- **Evidence:** lệnh chạy toàn bộ suite + exit code 0 + số liệu; file đổi so với đầu bước; dòng `Suite: green <hash> — <lệnh> exit 0`.

### Bước 8 — Review

- **Thực hiện:** agent `backend-reviewer` ∥ agent `frontend-reviewer` ∥ agent `engineering-quality-auditor` (cỡ nhỏ: một reviewer phía có lỗi, không auditor)
- **Đầu vào:** Bước 6–7
- **Hành động:** review correctness/kiến trúc; quality/security gate; validate từng finding.
- **Ràng buộc:** chỉ đọc, không tự sửa code; chạy cả khi diff chỉ một dòng, session chính không tự đọc diff thay reviewer.
- **Đầu ra:** danh sách finding theo severity.
- **Gate:** 0 finding `blocker`.
- **Khi fail:** còn finding `blocker` → quay lại Bước 6 sửa, review lại phần đã sửa.
- **Evidence:** danh sách finding.

### Bước 9 — Commit ⏸

- **Thực hiện:** skill `git-workflow`
- **Đầu vào:** Bước 1–8
- **Hành động:** tự rà soát (`references/commit.md`), tóm tắt bug + root cause + fix, đề xuất commit message (header EN, body VI), trình diff để duyệt.
- **Ràng buộc:** không tự commit khi chưa duyệt diff; không push trừ khi được yêu cầu; áp cả trên feature branch. Không có công cụ hỏi có lựa chọn → như Bước 5, không commit (`references/commit.md`).
- **Đầu ra:** commit đã tạo sau duyệt.
- **Gate:** người dùng duyệt diff.
- **Khi fail:** người dùng yêu cầu sửa thêm → quay lại bước người dùng chỉ định, không commit tạm.
- **Evidence:** hash commit + message.

## Checkpoint

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 5 | Giải thích root cause + evidence trích dẫn | Người dùng đồng ý root cause khớp evidence |
| 9 | Diff fix hoàn chỉnh (code + test) | Người dùng duyệt diff |

Commit/push/tag qua `core:git-workflow` sau checkpoint cuối.

## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Cấm: sửa khi chưa tái hiện được bug, chỉ sửa triệu chứng, xoá/nới test cho qua | Từ chối, quay lại Bước 3/4/5/6 tương ứng (chi tiết: `references/error-matrix.md`) |
| Cấm: bỏ bước ⏸ hoặc Bước 8 vì bug "đã rõ" | Dừng, quay lại bước bị bỏ, chạy bước đó như thường, không nhận kết quả |

Tình huống còn lại → `references/error-matrix.md` (Khi fail của bước vẫn là nguồn chính).

- **Điều kiện dừng:** không tái hiện được bug sau khi hỏi lại; không đồng ý root cause; `blocker` không sửa được; không duyệt diff.
- **Rollback:** trước commit chưa có gì để rollback; người dùng tự xoá thay đổi chưa commit (không tự `reset --hard`).

## Definition of Done

- [ ] Baseline đã đo; mong đợi vs thực tế + phía BE/FE ghi rõ — evidence: Bước 1–2
- [ ] Failing test tái hiện đúng bug; ≥1 evidence, log tạm đã gỡ; root cause được xác nhận — evidence: Bước 3–5
- [ ] Failing test xanh sau fix; toàn bộ suite pass — evidence: Bước 6–7
- [ ] Người dùng đã duyệt diff, commit đã tạo; mọi gate `passed`; 0 finding `blocker` — evidence: Bước 8–9

## Report cuối

Trả về đúng khối sau; mục nào không chạy được ghi `status: not_run` kèm `reason`.

```yaml
workflow_result:
  workflow: workflow-bugfix
  status: completed        # completed | failed | blocked | misrouted
  summary: "<1–3 câu>"
  changes: { added: [], modified: [], deleted: [] }
  validation:
    - command: "<lệnh>"
      exit_code: 0
      status: passed       # passed | failed | not_run
      summary: "<số liệu>"
      reason: ""
  findings: []             # severity, category, location, evidence, impact, recommendation
  remaining_risks: []
  docs_updated: []
  next_actions: []
```
