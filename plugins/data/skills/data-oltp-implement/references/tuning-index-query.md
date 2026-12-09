# Tuning index và query (PostgreSQL)

Tài liệu cho bước đánh giá index khi đổi schema hoặc khi có query chậm. Mọi số liệu phải đo trên DB có dữ liệu đại diện; không suy kết luận từ DB rỗng. Ví dụ là minh hoạ.

## A. Đọc kế hoạch thực thi
- Chạy `EXPLAIN (ANALYZE, BUFFERS)` trên query thật với tham số thật. Ghi: loại scan (Seq Scan, Index Scan, Index Only Scan, Bitmap Heap Scan), số dòng ước lượng và thực tế, số lần lặp, thời gian, số buffer đọc.
- Ước lượng lệch thực tế quá 10 lần: thống kê có thể cũ. Chạy `ANALYZE` trên bảng rồi đo lại trước khi thêm index.

## B. Chọn loại index theo access pattern

| Access pattern | Index đề xuất | Ghi chú |
|---|---|---|
| Lọc bằng `=` trên một hoặc vài cột | B-tree, cột lọc đứng đầu | Cột có độ chọn lọc cao đứng trước, trừ khi query luôn lọc cả hai cột |
| Lọc khoảng thời gian và sắp xếp theo thời gian | B-tree trên (cột lọc `=`, cột thời gian) | Thứ tự cột khớp `ORDER BY` để tránh sort |
| Đọc vài cột, tránh truy cập heap | Covering index `INCLUDE (...)` | Có thể cho Index Only Scan; index to hơn |
| Đa số bản ghi bị loại bởi điều kiện cố định (soft delete, status) | Partial index `WHERE deleted_at IS NULL` | Mệnh đề `WHERE` của index phải khớp điều kiện query |
| JSONB, mảng, full-text | GIN | Chi phí ghi cao hơn; đo lại INSERT/UPDATE |
| Bảng lớn đang nhận ghi | `CREATE INDEX CONCURRENTLY` | Không khoá ghi; không chạy trong transaction block; lỗi để lại index `INVALID`, kiểm `pg_index.indisvalid` |

## C. Chi phí và dọn dẹp
- Mỗi index làm chậm INSERT/UPDATE và tốn dung lượng. Trước khi thêm, liệt kê index hiện có để tránh index trùng hoặc phủ nhau theo tiền tố.
- Xếp hạng query theo tổng thời gian bằng `pg_stat_statements` trước khi tối ưu, để không tối ưu nhầm query ít tốn thời gian. [giả định] Extension này cần được bật sẵn trên DB.
- Tìm index ít dùng: `pg_stat_user_indexes` với `idx_scan` thấp qua một chu kỳ nghiệp vụ đủ dài. Chu kỳ phải bao cả báo cáo định kỳ, nếu không sẽ xoá nhầm index còn cần.
- Xoá index là thao tác phá huỷ: `DROP INDEX CONCURRENTLY`, chỉ sau khi con người duyệt.

## D. Báo cáo
- Ghi trước và sau: plan, thời gian (median của ít nhất 3 lần chạy), số buffer, kích thước index.
- Không kết luận "nhanh hơn" khi chưa có số đo. Không đo được trên DB đại diện thì ghi `not_run` kèm lý do.
