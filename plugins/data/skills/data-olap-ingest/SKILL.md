---
name: data-olap-ingest
description: "Thiết kế và hiện thực ingest từ nguồn vận hành vào lớp source OLAP: full hoặc incremental theo watermark, CDC, backfill theo partition, idempotent; không chạy production khi chưa duyệt. Dùng khi người dùng muốn \"ingest dữ liệu\", \"CDC\", \"incremental load\", \"backfill partition\", \"watermark\". Không dùng khi cần transform hoặc mart → data-olap-implement; đổi schema database vận hành → data-oltp-implement."
order: 6
title: "OLAP Ingest — Thiết kế và hiện thực ingest vào lớp source"
runsIn: execute
invoke: per-request
---

# OLAP Ingest — Thiết kế và hiện thực ingest vào lớp source

Skill hướng dẫn đưa dữ liệu từ nguồn vận hành (gồm database OLTP) vào lớp `source/ingest` của pipeline OLAP. Sản phẩm là cấu hình và mã ingest của project đích, cùng bảng watermark và runbook, không phải mã ứng dụng. Chạy khi project đã có `data-init` (nhánh OLAP).

## Tiền đề
- Project đã có cấu trúc pipeline (`pipelines/source/ingest`). Chưa có thì gợi ý `data-init` nhánh OLAP trước; KHÔNG tự bịa layout.
- Có data contract đầu ra trong `docs/contracts/` (grain, freshness, SLA) để biết ingest phải giữ gì.
- Mọi bối cảnh nằm trong FILE. Con người giữ 2 chốt: chọn kiểu tải và duyệt diff.

## Quy trình

### 1. Chốt nguồn và kiểu tải
- Ghi nguồn, bảng nguồn, khoá tự nhiên, cột thời gian sửa, độ trễ chấp nhận được.
- Chọn một trong ba kiểu:
  - **Full:** đọc toàn bộ bảng mỗi lần. Chỉ dùng cho bảng nhỏ hoặc bảng tham chiếu.
  - **Incremental theo watermark:** đọc dòng có cột thời gian sửa lớn hơn watermark đã lưu. Cần cột sửa đổi đáng tin; dòng xoá không hiện ra.
  - **CDC:** đọc log thay đổi của nguồn. Bắt được dòng xoá và thứ tự thay đổi. [giả định] Cần quyền và cấu hình phía nguồn.
- In bảng ánh xạ nguồn → landing (khoá, watermark, kiểu tải) cho người duyệt. DỪNG cho duyệt trước khi viết.

### 2. Idempotent
- Ghi theo khoá: MERGE hoặc upsert theo khoá tự nhiên. Chạy lại cùng khoảng không nhân đôi dòng.
- Lưu watermark CHỈ sau khi ghi thành công (cùng transaction hoặc sau checkpoint). Ghi xong mà chưa lưu watermark thì chạy lại vẫn an toàn.

### 3. Backfill theo partition
- Backfill theo khoảng thời gian, lô nhỏ, có thể dừng và chạy tiếp.
- Không full-refresh bảng lớn, không overwrite partition đã có khi chưa duyệt.

### 4. Dữ liệu đến muộn và trùng
- Đặt cửa sổ re-scan (lookback) đủ rộng để bắt dòng sửa muộn. Ghi giá trị lookback và lý do.
- Khử trùng theo khoá tự nhiên, giữ bản có thời điểm sửa lớn nhất.

### 5. Drift schema của nguồn
- Phát hiện cột mới, cột đổi kiểu hoặc cột biến mất. DỪNG và báo; KHÔNG tự map sang landing.

### 6. Verify
- Chạy trên dữ liệu mẫu hoặc synthetic. Đối chiếu số dòng nguồn và landing trong cùng cửa sổ thời gian.
- Đo độ tươi (freshness) so với SLA của data contract.
- Báo cáo kết quả thật: lệnh đã chạy, số dòng, chênh lệch, thời gian. Không đạt thì báo rõ, không ghi là đạt.

### 7. Bàn giao
- Runbook: lịch chạy, vị trí watermark, cách reprocess một khoảng, cách rollback partition vừa ghi (cần duyệt).
- Rủi ro còn lại: mẫu không phản ánh hết phân bố dữ liệu thật; watermark có thể lệch khi nguồn đổi cách ghi thời gian.

## Ranh giới an toàn
- Chỉ đọc nguồn vận hành. KHÔNG ghi vào nguồn. Thay đổi cấu hình phía nguồn (tạo slot, publication, quyền) là việc cần duyệt.
- KHÔNG chạy ingest lên production nguồn hoặc đích khi chưa duyệt. Ưu tiên replica hoặc dữ liệu mẫu.
- KHÔNG DROP, TRUNCATE hay overwrite partition khi chưa duyệt.
- Secret kết nối qua biến môi trường hoặc vault; KHÔNG hardcode, KHÔNG commit.
- Viết mọi đầu ra cho người dùng bằng tiếng Việt có dấu; nêu số đo được; đánh dấu `[giả định]` khi suy đoán.

## Verification (trước khi báo hoàn thành)

- Bảng ánh xạ nguồn → landing đã được người dùng duyệt.
- Chạy lại cùng khoảng không nhân đôi dòng; watermark chỉ lưu sau khi ghi thành công.
- Số dòng nguồn và landing trong cùng cửa sổ đã đối chiếu, nêu chênh lệch.
- Không ghi vào nguồn; không chạy lên production khi chưa duyệt.

## Ghi chú
- Transform, mart và data-quality test sau ingest → `data-olap-implement`.
- Kiểm chất lượng dữ liệu đang sống trong database vận hành → skill `data-oltp-implement`, tài liệu data-quality-oltp.
