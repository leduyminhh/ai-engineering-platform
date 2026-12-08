---
name: workflow-bugfix
description: "Điều phối sửa bug: tái hiện bằng failing test, thu evidence, root cause có xác nhận người dùng, fix tối thiểu, regression toàn bộ, review đa vai trò, commit qua git-workflow. Dùng khi người dùng muốn \"sửa bug\", \"fix lỗi\", \"debug\", \"không chạy\", \"sai kết quả\", hoặc dán stacktrace. Không dùng khi hệ thống production đang sập → ops-incident-troubleshooting."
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

- **Mục tiêu:** sửa đúng nguyên nhân gốc: failing test tái hiện bug chuyển xanh, không phá hành vi khác, sẵn sàng để người dùng duyệt diff và commit.
- **Đầu vào bắt buộc:** mô tả bug (hành vi mong đợi vs thực tế), hoặc stacktrace/log lỗi.
- **Đầu vào tuỳ chọn:** bước tái hiện thủ công, metric/DB, PR/commit nghi ngờ.

## Điều kiện tiên quyết

- Skill/agent đã cài: các agent trong `agents` của frontmatter, skill `core/git-workflow`.
- Artifact phải có sẵn: không bắt buộc (log/stacktrace/bug report giúp thu evidence).
- Baseline: xác định được vùng code nghi ngờ; build hiện tại XANH ngoài phần đang lỗi — được đo và ghi số mốc ở Bước 1.

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.

### Bước 1 — Baseline build/test

- **Thực hiện:** session chính
- **Đầu vào:** mô tả lỗi + vùng nghi ngờ của người dùng
- **Hành động:** trước mọi việc khác, gọi skill `plan-execution` để có `ask-user.md` cho Bước 5 và 9 (không chạy vòng task); thiếu `project-knowledge/quality-bar.md` thì dò theo `quality-bar-setup.md` (`plan-execution`), không hỏi; chạy build/test vùng nghi ngờ, ghi số mốc. Có `brief.md` → đối chiếu `loại-việc`/`phạm-vi` với Registry của orchestrator (`references/baseline-routing.md`).
- **Ràng buộc:** chỉ build/test cục bộ; không chạy lệnh tác động môi trường; không sửa code để làm xanh. Brief `approved` có `route-đã-duyệt` trùng workflow này → không `misrouted` chỉ vì brief.
- **Đầu ra:** baseline.
- **Gate:** build xanh; số mốc test ghi xong (test được phép đỏ đúng vì bug).
- **Khi fail:** brief lệch route, hoặc việc thật là thêm hành vi mới → dừng, trả `status: misrouted` (điều kiện: `references/baseline-routing.md`). Build đỏ, hoặc test đỏ ngoài vùng bug → dừng `blocked`.
- **Evidence:** lệnh + exit code + số liệu; brief: khớp hoặc `misrouted`.

### Bước 2 — Hiểu bối cảnh

- **Thực hiện:** session chính
- **Đầu vào:** mô tả bug / stacktrace của người dùng
- **Hành động:** làm rõ hành vi mong đợi vs thực tế và phía bị ảnh hưởng (BE/FE/cả hai). Phía FE thiếu `project-knowledge/ui-inventory.md` → chỉ cảnh báo vào Evidence, không dừng, không chạy `frontend-ui-inventory`.
- **Ràng buộc:** không phỏng đoán nguyên nhân; không sửa code.
- **Đầu ra:** "mong đợi vs thực tế" + phía BE/FE.
- **Gate:** như Đầu ra.
- **Khi fail:** không đủ để phân biệt mong đợi vs thực tế → hỏi lại người dùng.
- **Evidence:** report bước.

### Bước 3 — Tái hiện

- **Thực hiện:** agent `backend-test-writer` ∥ agent `frontend-test-writer` (chỉ phía có lỗi theo Bước 2)
- **Đầu vào:** mô tả "mong đợi vs thực tế" từ Bước 2
- **Hành động:** đầu bước kiểm nhánh: ở `main`/`master`/`dev`/`develop` → tạo `bugfix/<slug>` qua `core:git-workflow`, không tạo được → dừng `blocked`. Viết failing test đỏ đúng lý do bug; có test đỏ sẵn đúng lý do → không dispatch test-writer; thử viết script hoặc test tự động ít nhất một lần trước khi tái hiện thủ công (phương án cuối). Ca còn lại → `references/reproduce.md`, mục Hành động.
- **Ràng buộc:** không sửa code production; không viết test phụ thuộc thứ tự/thời gian thực/mạng thật; race/timing thì chờ theo điều kiện, không sleep cứng, không nới timeout.
- **Đầu ra:** failing test đỏ, hoặc log tái hiện thủ công.
- **Gate:** test đỏ đúng lý do (hoặc tái hiện thủ công kèm evidence); so với mốc `git status --porcelain` đầu bước, file đổi chỉ gồm file test (và fixture/mock).
- **Khi fail:** không tái hiện được bug → quay lại Bước 2 làm rõ bối cảnh, hoặc hỏi người dùng bước tái hiện chính xác.
- **Evidence:** lệnh test + output đỏ; file đổi; tên nhánh.

### Bước 4 — Thu evidence

- **Thực hiện:** session chính
- **Đầu vào:** failing test/bước tái hiện từ Bước 3
- **Hành động:** thu log/stacktrace/metric/DB gắn với lỗi, thay đổi gần đây, code tương tự đang đúng. Log tạm chỉ khi đã ghi mốc `git status --porcelain` đầu bước, gỡ hết trước Bước 5. Truy vết ngược: skill `engineering-debugging` (khi skill đã cài); cách thu → `references/evidence.md`.
- **Ràng buộc:** không mask sai lệch hay bỏ qua log gây khó hiểu; không suy diễn khi chưa có evidence.
- **Đầu ra:** tập evidence gắn với lỗi.
- **Gate:** ≥1 evidence gắn với lỗi; diff sạch so với mốc đầu bước (log tạm đã gỡ).
- **Khi fail:** không thu được evidence → hỏi người dùng log/quyền truy cập; còn log tạm → gỡ hết, kiểm lại gate.
- **Evidence:** log/metric/DB kèm timestamp; `git log`/`git diff`; code tương tự; mốc đầu bước và so sánh cuối.

### Bước 5 — Root cause ⏸

- **Thực hiện:** session chính
- **Đầu vào:** failing test (Bước 3) + evidence (Bước 4)
- **Hành động:** nêu giả thuyết "X là nguyên nhân vì Y" kèm cách kiểm; dựng chuỗi nhân quả từ evidence, truy ngược từ chỗ nổ lỗi tới nguồn; đối chiếu lý do đỏ của test Bước 3; trình người dùng xác nhận trước khi fix; cỡ đủ, thiếu file: thẻ quality-bar cùng lượt. Pha 1–3: skill `engineering-debugging` (khi skill đã cài), không làm pha 4; cách kiểm → `references/root-cause.md`.
- **Ràng buộc:** không kết luận khi evidence chưa đủ khớp; bug nhỏ, nguyên nhân thấy ngay, hoặc test đã đỏ sẵn không phải lý do bỏ bước này. Không có công cụ hỏi có lựa chọn → kết thúc lượt bằng `workflow_result` có `status: blocked`, câu hỏi ở `next_actions`; không sửa code; chỉ câu trả lời của người dùng ở lượt sau mở Bước 6 (`references/root-cause.md`, mục Ràng buộc).
- **Đầu ra:** root cause kèm evidence; **danh sách file/module được sửa** gồm nguồn (không chỉ chỗ nổ lỗi); cỡ nhỏ hay đủ (`references/small.md`); người dùng xác nhận.
- **Gate:** nhân quả khớp evidence, lý do đỏ của test Bước 3 khớp root cause, người dùng đồng ý; có danh sách file được sửa; không còn thay đổi thử (khớp mốc đầu Bước 4).
- **Khi fail:** người dùng không đồng ý root cause → quay lại Bước 4 thu thêm evidence hoặc xem lại giả thuyết; lý do đỏ của test Bước 3 lệch → quay lại Bước 3 sửa test.
- **Evidence:** giả thuyết + cách kiểm, evidence trích dẫn, danh sách file, xác nhận.

### Bước 6 — Fix tối thiểu

- **Thực hiện:** agent `backend-fixer` ∥ agent `frontend-fixer` (chỉ phía có lỗi theo Bước 2)
- **Đầu vào:** oracle = failing test Bước 3 + root cause và danh sách file đã xác nhận ở Bước 5; oracle khác (tái hiện thủ công, quay lại từ Bước 7/8) → `references/fix.md`, mục Đầu vào.
- **Hành động:** ghi mốc `git status --porcelain` (+ `git hash-object` file test đang bẩn) TRƯỚC khi dispatch; agent sửa đúng nguyên nhân gốc theo skill `backend-fix`/`frontend-fix` (chế độ `bug`), trong danh sách file (hợp của hai phía, mỗi agent chỉ đối chiếu phần phía mình), mỗi lần một thay đổi.
- **Ràng buộc:** các điều cấm của bảng Xử lý lỗi; không sửa ngoài danh sách file (cần mở rộng → agent trả `blocked`, session chính hỏi người dùng rồi gọi lại). Bug FE giao `frontend-fixer`, BE giao `backend-fixer`, kể cả bản sửa một dòng (trừ cỡ nhỏ: session chính tự sửa theo skill đó); không có công cụ giao agent → session chính tự sửa theo skill `frontend-fix`/`backend-fix`, ghi lý do vào Evidence.
- **Đầu ra:** code fix đạt Gate (các loại oracle: `references/fix.md`, mục Đầu ra).
- **Gate:** oracle xanh; build/lint xanh; file đổi so với mốc đầu bước ⊆ danh sách file Bước 5, không chứa file test/fixture/snapshot/mock, file test đã bẩn không đổi; session chính tự chạy lại oracle Bước 3 và ghi exit code, không chỉ tin report fixer (`references/fix.md`, mục Gate).
- **Khi fail:** agent trả `blocked` → hỏi người dùng mở rộng danh sách; test vẫn đỏ → quay lại Bước 5; diff lệch danh sách → revert phần lệch (`references/fix.md`, mục Khi fail). Tổng 3 lần sửa thất bại (6→5, 7→6, 8→6) → dừng `ask_user`, hỏi câu hỏi kiến trúc.
- **Evidence:** report agent; số lần sửa thất bại cộng dồn; dữ liệu của Gate (file đổi, `git hash-object` trước/sau, exit code oracle).

### Bước 7 — Regression

- **Thực hiện:** agent `backend-test-writer` ∥ agent `frontend-test-writer` (phía đã fix; cỡ nhỏ: chạy suite trực tiếp, không giao agent)
- **Đầu vào:** code fix từ Bước 6
- **Hành động:** chạy toàn bộ test suite phía đã fix, không chỉ test mới; đối chiếu số test trước/sau.
- **Ràng buộc:** không xoá/nới test nào để toàn bộ pass.
- **Đầu ra:** toàn bộ test suite pass.
- **Gate:** toàn bộ test pass; so với mốc `git status --porcelain` đầu bước, file đổi (`git diff --name-only`, `git ls-files --others --exclude-standard`) chỉ gồm file test (và fixture/mock).
- **Khi fail:** test khác đỏ do fix gây ra → quay lại Bước 6 điều chỉnh fix, không nới test đang đỏ.
- **Evidence:** lệnh chạy toàn bộ suite + exit code 0 + số liệu; file đổi so với đầu bước.

### Bước 8 — Review

- **Thực hiện:** agent `backend-reviewer` ∥ agent `frontend-reviewer` ∥ agent `engineering-quality-auditor` (cỡ nhỏ: một reviewer phía có lỗi, không auditor)
- **Đầu vào:** diff fix hoàn chỉnh từ Bước 6–7
- **Hành động:** review correctness/kiến trúc của phần fix; chạy quality/security gate; validate lại từng finding.
- **Ràng buộc:** chỉ đọc, không tự sửa code; chạy cả khi diff chỉ một dòng, session chính không tự đọc diff thay reviewer.
- **Đầu ra:** danh sách finding theo severity.
- **Gate:** 0 finding `blocker`.
- **Khi fail:** còn finding `blocker` → quay lại Bước 6 sửa, review lại phần đã sửa.
- **Evidence:** danh sách finding (severity, location, evidence).

### Bước 9 — Commit ⏸

- **Thực hiện:** skill `git-workflow`
- **Đầu vào:** diff fix hoàn chỉnh (code + test) đã qua Bước 1–8
- **Hành động:** chạy tự rà soát (`references/commit.md`), rồi tóm tắt bug + root cause + fix, đề xuất commit message Conventional Commits (header EN, body VI), trình diff để duyệt.
- **Ràng buộc:** không tự commit khi chưa duyệt diff; không push trừ khi được yêu cầu; áp cả trên feature branch. Không có công cụ hỏi có lựa chọn → như Bước 5: kết thúc lượt bằng `workflow_result` có `status: blocked`, câu hỏi ở `next_actions`, không commit; chỉ câu trả lời của người dùng ở lượt sau cho commit (`references/commit.md`).
- **Đầu ra:** commit đã tạo sau khi người dùng duyệt.
- **Gate:** người dùng duyệt diff.
- **Khi fail:** người dùng yêu cầu sửa thêm → quay lại bước người dùng chỉ định, không commit tạm.
- **Evidence:** hash commit + message.

## Checkpoint

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 5 | Giải thích root cause + evidence trích dẫn | Người dùng đồng ý root cause khớp evidence |
| 9 | Diff fix hoàn chỉnh (code + test) | Người dùng duyệt diff |

Commit/push/tag qua `core:git-workflow` sau checkpoint cuối; agent không tự commit.

## Xử lý lỗi & rollback

Supervisor (session chính) kiểm `agent_result` của worker và giới hạn retry theo contract đầu ra (`core:principles`).

| Tình huống | Hành động |
|---|---|
| Cấm: sửa khi chưa tái hiện được bug hoặc chưa có evidence mạnh | Từ chối, quay lại Bước 3/4 thu thêm evidence |
| Cấm: chỉ sửa triệu chứng (che lỗi, không sửa nguyên nhân) | Từ chối, quay lại Bước 5 xác định lại root cause |
| Cấm: xoá/nới điều kiện test cho qua | Từ chối, quay lại Bước 6 sửa đúng code |
| Cấm: bỏ bước ⏸ hoặc Bước 8 vì bug "đã rõ" | Dừng, quay lại bước bị bỏ, chạy bước đó như thường, không nhận kết quả |

Baseline đỏ, build/test fail, fixer `blocked`, finding `blocker`, yêu cầu mơ hồ, lần sửa thứ 3, log tạm, test đỏ lệch root cause, race/timing → `references/error-matrix.md` (Khi fail của bước vẫn là nguồn chính).

- **Điều kiện dừng:** không tái hiện được bug sau khi hỏi lại; không đồng ý root cause sau nhiều vòng; `blocker` không sửa được; không duyệt diff.
- **Rollback:** trước commit chưa có gì để rollback; huỷ giữa chừng thì người dùng tự xoá thay đổi chưa commit (không tự `reset --hard`).

## Definition of Done

- [ ] Baseline build/test đã đo, ghi số mốc — evidence: Bước 1
- [ ] Mong đợi vs thực tế + phía BE/FE ghi rõ — evidence: Bước 2
- [ ] Failing test tái hiện đúng bug — evidence: Bước 3
- [ ] ≥1 evidence gắn với lỗi, log tạm đã gỡ — evidence: Bước 4
- [ ] Root cause được người dùng xác nhận — evidence: Bước 5
- [ ] Failing test xanh sau fix, session chính đã tự chạy lại oracle, ghi exit code — evidence: Bước 6
- [ ] Toàn bộ test suite pass — evidence: Bước 7
- [ ] Người dùng đã duyệt diff, commit đã tạo — evidence: Bước 9
- [ ] Mọi gate có evidence `passed`; 0 finding `blocker`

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
  findings: []             # severity, category, location, evidence, impact, recommendation, confidence
  remaining_risks: []
  docs_updated: []
  next_actions: []
```
