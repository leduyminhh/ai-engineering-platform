# Kiểm chất lượng dữ liệu cho OLTP (runtime)

Khác với DQ của pipeline OLAP (chạy trước khi publish dataset), tài liệu này kiểm dữ liệu đang sống trong DB vận hành. Mục đích: phát hiện dữ liệu trôi khỏi schema contract mà ràng buộc DB không chặn được.

## A. Nguyên tắc
- Ràng buộc DB (PK, FK, NOT NULL, CHECK, UNIQUE) đã chặn phần lớn lỗi. Kiểm runtime chỉ bổ sung cho điều ràng buộc không biểu diễn được: đối soát tổng giữa hai bảng, giá trị hợp lệ theo nghiệp vụ, batch import chưa kịp.
- Chỉ đọc. Kiểm chất lượng không sửa dữ liệu. Phát hiện lỗi thì báo; sửa là việc riêng, sau khi con người duyệt.
- Chạy trên replica hoặc DB đọc khi có sẵn. Tránh truy vấn nặng lên bảng nóng vào giờ cao điểm. [giả định] Mức nặng cần đo trên hệ thống thật.

## B. Bộ kiểm tối thiểu

| Kiểm | Cách làm (minh hoạ) | Kỳ vọng |
|---|---|---|
| Mồ côi | `SELECT count(*) FROM child c LEFT JOIN parent p ON p.id = c.parent_id WHERE p.id IS NULL` | 0. Hữu ích khi FK được thêm với `NOT VALID` hoặc dữ liệu cũ chưa được kiểm |
| Trùng khoá nghiệp vụ | `SELECT key, count(*) FROM t GROUP BY key HAVING count(*) > 1` | 0 dòng |
| Miền giá trị | `SELECT count(*) FROM t WHERE status NOT IN (...)` | 0 |
| Đối soát tổng | So tổng bảng cha với tổng chi tiết | Chênh lệch bằng 0, hoặc trong ngưỡng đã chốt trong contract |
| Độ tươi của batch | `max(loaded_at)` so với SLA | Trong SLA |

## C. Báo cáo
- Mỗi kiểm ghi: câu lệnh, thời điểm chạy, số dòng vi phạm, ngưỡng.
- Không có nguồn đối soát thì ghi `not_run` kèm lý do.

## D. Rủi ro còn lại
- Kiểm định kỳ chỉ bắt lỗi trong khoảng giữa hai lần kiểm. Lỗi xảy ra và được sửa giữa hai lần kiểm sẽ không thấy.
- Kết quả trên replica có thể trễ so với bản ghi gốc. [giả định] Độ trễ phụ thuộc cấu hình replica.
