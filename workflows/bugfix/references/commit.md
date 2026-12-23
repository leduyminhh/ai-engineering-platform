# Commit — workflow-bugfix (Bước 9 ⏸)

Chi tiết Bước 9. Ràng buộc đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Ràng buộc

- **Ràng buộc:** câu hỏi duyệt ở bước này hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`): mở file hoặc diff cần duyệt ở pane rồi hỏi bằng lựa chọn bấm được (hướng khuyến nghị đứng đầu), không hỏi suông; không tự commit khi người dùng chưa duyệt diff; không push trừ khi được yêu cầu.
  Đây là chốt riêng của workflow, áp cả trên feature branch. Không có công cụ hỏi có lựa chọn (điều kiện như Bước 5): in danh sách đánh số kèm lựa chọn khuyến nghị, kết thúc lượt bằng `workflow_result` có `status: blocked` và câu hỏi ở `next_actions`; không commit; chỉ câu trả lời của người dùng ở lượt sau mới cho commit.

## Tự rà soát

Chạy đầu Bước 9, trước khi trình diff, theo `core:plan-execution` `references/self-review.md` (năm bước; mục "Biến thể bugfix"):

- Thư mục ghi là `docs/requests/<yyyy-mm-dd>-fix-<slug>/`, chỉ chứa `evol.jsonl`. Chỉ dùng lại thư mục request có sẵn (ca chỉ có brief từ orchestrator) khi nó không có ledger `.aip/runs/<request>/` và chưa có `evol.jsonl`; mọi ca khác (kể cả feature đã chạy `plan-execution`) tạo thư mục `-fix-` mới.
- Thẻ hỏi có hai câu: câu 1 là duyệt diff như Bước 9; câu 2 là tự rà soát (Đồng ý mọi sự cố, mặc định / Sửa hoặc bác / Bỏ qua), theo mục "Thẻ G3" của `self-review.md`. Bỏ qua thì chỉ có dòng `measure` với `skipped: true`.
- Sau duyệt có hai commit: commit sửa như cũ qua `git-workflow`, rồi commit `docs(evolution)` sau khi `evol.mjs append <requestDir> <file tạm> --confirmed` ghi `evol.jsonl`. Sau hai commit, gọi skill `branch-finish`, chế độ kết thúc sau bugfix: merge, push và dọn theo skill đó.
- Sau bước sửa của tự rà soát, chỉ chạy lại toàn bộ suite khi commit sau hash dòng `Suite: green` mới nhất (Evidence Bước 7 hoặc lần chạy lại) đụng file ngoài thư mục `-fix-` của request (luật "Thứ tự sau bước sửa" của `self-review.md`).
- `measure` dùng `--base <ref>` khi không có `master`/`main`/`develop` (`self-review.md`, mục "Ghi sau xác nhận").
- Luôn gọi `measure --workflow bugfix`. Thư mục `-fix-` không có ledger nên hook Stop không nhắc và `measure` trả `source: diff`, `workflow: bugfix`; nếu `measure` đọc được ledger `.aip/runs/<request>/` (thư mục dùng lại sai) thì trả `source: ledger`, nên tạo thư mục `-fix-` mới thay vì dùng lại.
