# Bảng tình huống lỗi theo bước — workflow-security-review

Bổ sung cho bảng "Xử lý lỗi & rollback" trong `WORKFLOW.md`; trường **Khi fail** của từng bước vẫn là nguồn chính.

| Tình huống | Hành động |
|---|---|
| Baseline đỏ (Bước 1) | Dừng `blocked`, không tiếp tục trên baseline đỏ; đề xuất workflow-bugfix |
| Yêu cầu mơ hồ | Dừng, hỏi lại người dùng |
| Phát hiện secret chưa mask an toàn (Bước 3) | Dừng, báo người dùng xử lý thủ công secret trước khi tiếp tục |
| Người dùng chưa quyết định remediation (sau Bước 5 ⏸) | Dừng, chờ xác nhận, không tự sửa |
| Người dùng chưa rotate secret bị lộ (sau Bước 6 ⏸) | Dừng, coi secret là đã lộ, không đóng finding, ghi vào `remaining_risks` |
| Test regression không đỏ đúng lý do (Bước 7) | Sửa test, chạy lại, tối đa 2 lần rồi `ask_user` hỏi người dùng; không nới assertion |
| Fixer trả `blocked` vì hết phạm vi file (Bước 8) | Người dùng mở rộng danh sách file có xác nhận, gọi lại agent; không tự mở phạm vi |
| Fixer trả `blocked` vì đã thất bại lần sửa thứ 3 của một finding (Bước 8) | `ask_user` kèm lý do từng lần; không gọi lại tự động |
| Sửa xong vẫn đỏ (Bước 8) | Revert bản sửa hỏng (chỉ thay đổi của bản sửa đó, không `reset --hard`), thử thay đổi khác; tối đa 3 lần sửa thất bại cho một finding rồi `ask_user` |
| Finding đã sửa vẫn còn sau re-scan (Bước 9) | Quay lại Bước 8 sửa lại cho đúng |
| Reviewer báo finding `blocker` về bản sửa (Bước 9) | Quay lại Bước 8 sửa theo finding đó, re-scan và review lại; tối đa 2 lần quay lại |
| Build/Test fail | Chẩn đoán → sửa (không xoá/nới test) → chạy lại, tối đa 3 lần sửa thất bại/finding (Bước 8), rồi `ask_user` |
| Finding `blocker` | Chặn hoàn thành cho tới khi sửa hoặc người dùng chấp nhận rủi ro rõ ràng |
| Người dùng không duyệt diff (sau Bước 10 ⏸) | Không commit, quay lại bước người dùng yêu cầu sửa |

**Điều kiện dừng:** secret không xử lý được an toàn; người dùng không rotate secret bị lộ, không quyết định được remediation sau nhiều vòng, không duyệt diff; finding `blocker` không sửa được và người dùng không chấp nhận rủi ro.
