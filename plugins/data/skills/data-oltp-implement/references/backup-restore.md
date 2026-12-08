# Sao lưu và khôi phục (PostgreSQL)

Mục tiêu: có bản sao lưu đọc được và đã thử khôi phục. Bản sao lưu chưa từng khôi phục không được coi là đã có sao lưu.

## A. Chốt mục tiêu trước
- RPO: lượng dữ liệu tối đa được phép mất (ví dụ 15 phút).
- RTO: thời gian dừng tối đa được phép (ví dụ 1 giờ).
- Người vận hành chốt hai con số. Skill không tự đặt. [giả định] Các con số ví dụ chỉ để minh hoạ.

## B. Chọn cơ chế

| Cơ chế | Phù hợp khi | Giới hạn |
|---|---|---|
| `pg_dump` logic, định dạng custom (`-Fc`) | DB nhỏ đến vừa; cần khôi phục từng bảng; nâng version | RTO tăng theo kích thước; không có PITR |
| Base backup kèm WAL archive (PITR) | Cần RPO thấp | Phải cấu hình `archive_command` và retention; công cụ như pgBackRest hay Barman tuỳ hạ tầng [giả định] |
| Snapshot của nền tảng cloud | Đã có sẵn trên nền tảng | Phải đảm bảo nhất quán (checkpoint hoặc quiesce); tự kiểm |

Không chạy lệnh sao lưu hoặc khôi phục lên production khi chưa được duyệt.

## C. Mẫu lệnh (DB test, không phải production)

```
pg_dump --format=custom --no-owner --file=backup_<yyyymmdd>.dump <DB_TEST>
pg_restore --list backup_<yyyymmdd>.dump
createdb <DB_KHOI_PHUC_TEST>
pg_restore --no-owner --dbname=<DB_KHOI_PHUC_TEST> backup_<yyyymmdd>.dump
```

- `pg_restore --list` kiểm mục lục đọc được trước khi khôi phục.
- Mật khẩu đọc qua biến môi trường `PGPASSWORD` hoặc `~/.pgpass`. Không ghi mật khẩu vào lệnh hay vào file được commit.

## D. Thử khôi phục (bắt buộc trước khi tuyên bố có sao lưu)
1. Khôi phục vào DB tạm khác với DB nguồn.
2. Đếm số dòng từng bảng quan trọng và so với nguồn tại thời điểm sao lưu.
3. Chạy bộ kiểm toàn vẹn trong `integrity-tests.md` trên DB đã khôi phục.
4. Đo thời gian khôi phục và so với RTO.

Ghi kết quả thật: lệnh đã chạy, số bảng, số dòng, thời gian. Không đạt thì báo rõ, không ghi là đạt.

## E. Rủi ro còn lại
- Bản dump không gồm cấu hình server, role và extension cần có sẵn ở nơi khôi phục. [giả định] Cần kiểm riêng.
- Bản sao lưu không tự mã hoá. Mã hoá và quản lý khoá thuộc hạ tầng, không thuộc skill này.
