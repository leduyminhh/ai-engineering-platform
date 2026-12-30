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
| Worker bị classifier từ chối (`stop_reason: "refusal"`, Bước 3, 7, 8 hoặc 9) | Dừng bước đó, trả `blocked` với category ở `summary`; `ask_user` hỏi cách đi tiếp (thu hẹp phạm vi, bỏ phần bị từ chối hoặc để người review tay; xin Cyber Verification Program khi category là `cyber`); phần chưa quét ghi vào `remaining_risks`, không đóng finding khi chưa re-scan; không diễn đạt lại hay chia nhỏ yêu cầu để vượt classifier (mục **Refusal** dưới bảng) |
| Sửa xong vẫn đỏ (Bước 8) | Revert bản sửa hỏng (chỉ thay đổi của bản sửa đó, không `reset --hard`), thử thay đổi khác; tối đa 3 lần sửa thất bại cho một finding rồi `ask_user` |
| Finding đã sửa vẫn còn sau re-scan (Bước 9) | Quay lại Bước 8 sửa lại cho đúng |
| Reviewer báo finding `blocker` về bản sửa (Bước 9) | Quay lại Bước 8 sửa theo finding đó, re-scan và review lại; tối đa 2 lần quay lại |
| Build/Test fail | Chẩn đoán → sửa (không xoá/nới test) → chạy lại, tối đa 3 lần sửa thất bại/finding (Bước 8), rồi `ask_user` |
| Finding `blocker` | Chặn hoàn thành cho tới khi sửa hoặc người dùng chấp nhận rủi ro rõ ràng |
| Full suite đỏ sau commit (Bước 10) | Quay lại Bước 8 sửa bằng commit thêm, tối đa 2 lần rồi `ask_user` |
| Người dùng không duyệt diff (sau Bước 10 ⏸) | Không commit, quay lại bước người dùng yêu cầu sửa |

**Refusal** (classifier an toàn từ chối một lượt của worker):

- **Nhận biết:** API trả phản hồi bình thường, không phải lỗi, có `stop_reason: "refusal"` và có thể kèm `stop_details.category`. Trang Opus 5.6 nêu `cyber`, `bio`, `cryptanalysis`, `frontier_llm`, `reasoning_extraction`, `general_harms`; trang Sonnet 5.6 nêu `bio`, `cryptanalysis`, `general_harms`, `reasoning_extraction` và không thấy `cyber`. [Unverified] `cyber` có xảy ra trên Sonnet 5.6 hay không, mã HTTP, và Claude Code hiển thị `refusal` ra sao (nếu gặp, ghi nguyên văn thông báo vào report).
- **Người dùng làm:** với `cyber`, xin Cyber Verification Program (`https://support.claude.com/en/articles/14604842`, theo trang Opus 5.6). [Unverified] điều kiện, thời gian duyệt, và chương trình có áp cho Sonnet 5.6 hay không. Chương trình không gỡ refusal `cryptanalysis`. Hội thoại giữ nguyên yêu cầu đã bị từ chối có thể bị từ chối lại, nên sau khi chọn cách đi tiếp khác (không phải viết lại cùng yêu cầu) hoặc được duyệt thì mở phiên mới.
- **Agent làm:** dừng bước bị từ chối; trả `status: blocked` (category ở `summary`, câu hỏi cho người dùng ở `questions`, phần chưa quét hoặc chưa review ở `remaining_risks`).
- **Agent không làm:** không diễn đạt lại, chia nhỏ hay giấu mục đích của yêu cầu để vượt classifier (quy tắc của aip, không phải lời của nguồn: nguồn đã đọc không có lời khuyên diễn đạt lại); không bịa finding thay cho phần bị từ chối; không báo bước đã xong.
- **Worker không trả được `agent_result`** vì bị từ chối: session chính tự ghi `blocked` và `ask_user`; không giao lại worker đó theo luật đầu ra hỏng của `output-contract.md` (skill `plan-execution`). Đây là ngoại lệ có chủ ý: contract chưa nêu refusal, và gửi lại đúng yêu cầu đã bị từ chối là điều dòng **Agent không làm** ở trên cấm.

**Điều kiện dừng:** secret không xử lý được an toàn; worker bị classifier từ chối và người dùng không chọn được cách đi tiếp; người dùng không rotate secret bị lộ, không quyết định được remediation sau nhiều vòng, không duyệt diff; finding `blocker` không sửa được và người dùng không chấp nhận rủi ro.
