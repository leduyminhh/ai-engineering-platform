# Commit — workflow-bugfix (Bước 9 ⏸)

Chi tiết Bước 9. Ràng buộc đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Ràng buộc

- **Ràng buộc:** câu hỏi duyệt ở bước này hỏi theo tài liệu `ask-user.md` của skill `plan-execution` (mục Tham chiếu của skill đó; bản cài plugin: `core:plan-execution`): mở file hoặc diff cần duyệt ở pane rồi hỏi bằng lựa chọn bấm được (hướng khuyến nghị đứng đầu), không hỏi suông; không tự commit khi người dùng chưa duyệt diff; không push trừ khi được yêu cầu.
  Đây là chốt riêng của workflow, áp cả trên feature branch. Không có công cụ hỏi có lựa chọn (điều kiện như Bước 5): in danh sách đánh số kèm lựa chọn khuyến nghị, kết thúc lượt bằng `workflow_result` có `status: blocked` và câu hỏi ở `next_actions`; không commit; chỉ câu trả lời của người dùng ở lượt sau mới cho commit.
