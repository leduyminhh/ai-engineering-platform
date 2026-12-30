# Backup và restore — chiến lược và diễn tập

Tài liệu tham chiếu cho skill `ops-deploy-release`. Mục tiêu: rà chiến lược backup và khả năng khôi phục, hoặc chuẩn bị điểm
khôi phục trước deploy; **read-only + đề xuất**, không tự chạy restore/xoá dữ liệu production.

## Ranh giới

- **KHÔNG tự restore production**, không xoá/ghi đè dữ liệu khi chưa có xác nhận của người và chưa có điểm khôi phục.
- Không nêu giá trị secret/connection string; chỉ nêu **tên biến/khoá** và vị trí secret store; mask giá trị trong log/output.
- Mọi lệnh restore/backup production chỉ **đề xuất** kèm điều kiện áp, người duyệt và cách kiểm sau khi chạy.

## Chỉ tiêu cần chốt

| Chỉ tiêu | Câu hỏi cần trả lời | Ghi chú |
|---|---|---|
| RPO | Chấp nhận mất tối đa bao nhiêu dữ liệu (phút/giờ)? | Quyết định tần suất backup/log (WAL, binlog) |
| RTO | Khôi phục mất bao lâu là chấp nhận được? | Quyết định quy trình, nhân lực, dữ liệu dựng lại |
| Phạm vi | Service/DB/kho dữ liệu nào, môi trường nào? | Không suy rộng sang hệ thống khác |
| Điểm khôi phục | Bản backup/PITR/version gần nhất đã verify? | Ghi ID/thời điểm cụ thể, không "backup hôm qua" |
| Người duyệt | Ai duyệt restore/backup policy? | Tách người yêu cầu và người thực thi khi có thể |

## Chiến lược backup

- **Loại backup**: full định kỳ + incremental/differential hoặc log/WAL/binlog cho PITR; chọn theo RPO/RTO và dung lượng.
- **3-2-1**: tối thiểu 3 bản, 2 loại lưu trữ, 1 bản ngoài site/hệ thống chính nếu yêu cầu; cách ly tài khoản backup khỏi tài khoản app.
- **Mã hoá**: mã hoá khi lưu và khi truyền; quản lý khoá/secret tách biệt; chỉ nêu tên khoá.
- **Retention & bảo vệ**: quy tắc giữ/xoá, bản bất biến (immutable/object lock) hoặc lưu offline khi cần chống xoá nhầm/ransomware.
- **Tự động & giám sát**: job backup lỗi phải **cảnh báo** và có owner; ghi log kết quả (thời điểm, dung lượng, mã thoát) đã mask.
- **Trước deploy đụng schema/dữ liệu**: tạo điểm khôi phục/backup đã verify và ghi ID trước khi chạy migration (liên kết checklist);
  migration không đảo được cần kế hoạch forward-fix và người duyệt riêng.
- **Công cụ DB (khái niệm, không áp cứng)**: dump logic (`pg_dump`, `mysqldump`...) cho DB nhỏ; physical backup/base backup +
  WAL/binlog cho RPO thấp; snapshot volume nhất quán khi có; kiểm phiên bản/tương thích khôi phục.

## Diễn tập restore (bắt buộc coi là phần của backup)

1. **Restore vào môi trường cách ly** (không phải production): dựng bản backup gần nhất/lâu nhất theo chu kỳ diễn tập.
2. **Đo thời gian** khôi phục và đối chiếu RTO; kiểm **tính toàn vẹn** dữ liệu (số bản ghi, khoá chính, kiểm tra ứng dụng đọc được).
3. **Ghi lại** kết quả: backup ID, thời điểm, người thực hiện, thời gian restore, phần lỗi; nêu khoảng trống (vd "chưa có diễn tập PITR").
4. **Sửa quy trình** khi restore lỗi hoặc chậm hơn RTO; chỉ coi backup "đạt" khi đã **verify khôi phục được**, không chỉ khi job backup xanh.

## Restore production — quy trình đề xuất

- Nêu rõ **mục tiêu** (khôi phục sự cố, rollback dữ liệu, dựng môi trường mới), **điểm khôi phục** cụ thể và **dữ liệu sẽ mất** sau điểm đó.
- Trình tự đề xuất: thông báo/thông tin → xác nhận người duyệt → cô lập/stop ghi nếu cần → restore vào đích đã chốt → kiểm toàn vẹn/health
  → mở traffic → theo dõi và ghi residual risk. Không thực thi thay người dùng.
- Nếu restore là phản ứng sự cố đang diễn ra → route sang `ops-incident-troubleshooting` để điều tra/đề xuất mitigation trước.

## Residual risk

Luôn nêu: bản backup chưa diễn tập, RPO/RTO chưa được chốt, phụ thuộc công cụ/hạ tầng ngoài repo, khác biệt dữ liệu prod,
`[giả định]` khi thiếu thông số. Không tuyên bố "khôi phục được 100%".
