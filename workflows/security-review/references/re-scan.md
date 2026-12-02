# Re-scan — workflow-security-review (Bước 9)

Chi tiết Bước 9. Hành động, Ràng buộc, Đầu ra và Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** auditor scan lại đúng vùng đã sửa để xác nhận finding đã chọn không còn và không phát sinh
  finding mới trong vùng vừa sửa; song song, reviewer review correctness/kiến trúc của bản sửa (logic đúng,
  không làm hỏng hành vi hiện có, không che triệu chứng). Reviewer gọi ngoài vòng task nên review như thông
  thường, trả finding theo contract đầu ra (`core:principles`). Có report pentest thì đối chiếu từng finding pentest Critical/High/Medium
  đã được người dùng xác nhận (theo `engineering-quality-gate`, references/pentest.md) với kết quả re-scan; retest pentest
  do đơn vị ATTT hoặc người dùng thực hiện, agent chỉ ghi lại kết quả họ đưa, re-scan của auditor không thay cho retest, và
  đạt 100% là chỉ tiêu theo dõi, không phải gate của bước này.

## Ràng buộc

- **Ràng buộc:** không tự đóng finding khi chưa scan lại xác nhận; finding chấp nhận rủi ro ở Bước 5 giữ
  nguyên trạng thái, không tính là blocker còn lại; reviewer chỉ đọc, không tự sửa code.

## Đầu ra

- **Đầu ra:** báo cáo finding đã sửa không còn xuất hiện; danh sách finding còn lại (nếu có) + trạng thái; danh
  sách finding của reviewer theo severity.

## Evidence

- **Evidence:** danh sách finding sau re-scan + đối chiếu với danh sách đã sửa ở Bước 5 + danh sách finding của
  reviewer (severity/category/location/evidence/confidence).
