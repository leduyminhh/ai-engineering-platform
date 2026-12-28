---
name: data-oltp-implement
description: "Hiện thực schema vật lý cho database project OLTP: DDL và migration expand-contract, seed idempotent, giữ schema contract; test theo công cụ trên DB tạm, không áp lên production. Dùng khi người dùng muốn \"tạo schema database\", \"viết migration\", \"DDL\", \"áp schema OLTP\", \"seed dữ liệu\". Không dùng khi schema thuộc một app backend → data-db-migration."
order: 2
title: "OLTP Database Implement — Hiện thực schema vật lý + migration"
runsIn: execute
invoke: per-request
---

# OLTP Database Implement — Hiện thực schema vật lý + migration

Recipe hiện thực SCHEMA VẬT LÝ của một database OLTP dùng chung: từ **data-model** +
**schema-conventions** (nguồn trong `project-knowledge/`, do `data-init` (nhánh OLTP) tạo) sinh DDL
thật, **migration versioned expand-contract có đường lùi theo công cụ**, DB object tối thiểu + seed, rồi test
toàn vẹn. Gọi khi cần trên project đã chạy
`data-init` (nhánh OLTP). Đây là skill DOCS/hướng dẫn — sản phẩm là DDL + migration của project đích,
KHÔNG sinh code ứng dụng.

## Tiền đề
- Project đã có cấu trúc workflow database (đã chạy `data-init` (nhánh OLTP)). Nếu chưa, gợi ý khởi
  tạo trước; KHÔNG tự bịa layout.
- Mọi bối cảnh nằm trong FILE. Con người giữ 2 chốt: duyệt hình dạng schema + duyệt diff/áp prod.

## Ranh giới an toàn (đọc CLAUDE.md của project + `shared/principles.md`)
- KHÔNG tự kết nối / áp migration/DDL lên **production**: nêu kế hoạch, con người duyệt và tự chạy.
  Mọi thử nghiệm chạy trên DB dev/tạm.
- KHÔNG drop/rename/thay kiểu theo hướng phá tương thích trong MỘT bước; đi theo expand-contract
  nhiều pha (xem bước 2).
- Migration PHẢI có đường lùi theo công cụ trước khi coi là xong: công cụ có rollback (Liquibase `rollback`, Alembic `downgrade`) thì mỗi `up` có block lùi tương ứng; công cụ chỉ tiến (Flyway Community) thì không viết `down`, thay bằng SQL bù dạng văn bản kèm cách khôi phục dữ liệu.
- Bám cơ chế quản lý schema đã chốt ở init (ADR) làm nguồn sự thật cho cách sinh + áp migration;
  auto-DDL trên DB dùng chung là anti-pattern. Đổi cơ chế/engine KHÔNG thuộc skill này.
- Secret kết nối qua biến môi trường / vault; KHÔNG hardcode, KHÔNG commit.
- KHÔNG commit migration còn fail test toàn vẹn.

**Ngôn ngữ (bắt buộc):** MỌI đầu ra hướng người dùng — bảng ánh xạ, kế hoạch migration, comment
trong DDL/migration sinh ra, báo cáo — viết **tiếng Việt CÓ DẤU** (UTF-8). Nêu số đo được; tránh
tuyên bố tuyệt đối; ghi rõ residual risk và đánh dấu `[giả định]` khi suy đoán.

## Quy trình

### 0. Nạp context + chốt scope
Đọc `project-knowledge/` (data-model / ERD đã chốt, `schema-conventions.md`, engine trong
`tech-stack.yml` — vd PostgreSQL/MySQL), CLAUDE.md (ranh giới an toàn), và layout root `db/` đã
phân tầng (`db/schema/`, thư mục migration theo cơ chế đã chọn, `db/seeds/`, `db/queries/`,
`db/functions/`). Chốt PHẠM VI thay đổi lần này (bảng/cột/ràng buộc nào thêm/sửa) trước khi viết.
Ca không chắc → liệt kê "CẦN XÁC NHẬN" và HỎI, KHÔNG tự suy diễn.

### 1. Chốt schema contract (hình dạng vật lý)
Chi tiết: [references/schema-and-migration.md](references/schema-and-migration.md).
- Từ data-model → tên bảng/cột, kiểu dữ liệu theo engine, nullability/default, PK/FK,
  unique/check, index (kèm lý do theo access pattern), khóa tự nhiên vs surrogate — TẤT CẢ theo
  `schema-conventions.md`.
- Xác định phần CÔNG BỐ cho consumer (bảng/cột/khóa/index thành hợp đồng) vs phần nội bộ.
- In bảng ánh xạ data-model → schema vật lý cho người duyệt. DỪNG cho duyệt hình dạng trước khi
  lập kế hoạch thay đổi.

### 2. Migration expand-contract (đường lùi theo công cụ, online)
Chi tiết + mẫu: [references/schema-and-migration.md](references/schema-and-migration.md).
- Viết migration **versioned** theo cơ chế đã chốt ở init; thứ tự an toàn nhiều pha:
  **expand** (thêm cấu trúc mới, cột nullable / bảng mới, không phá cái cũ) → **migrate data**
  (backfill theo LÔ, tránh transaction dài khóa bảng) → **contract** (siết ràng buộc / gỡ cột cũ
  ở migration SAU, khi không còn consumer dùng).
- Công cụ có rollback: mỗi migration có block lùi để hoàn tác. Công cụ chỉ tiến: không viết `down`, ghi SQL bù. KHÔNG drop/rename phá tương thích một bước.
- Ưu tiên thao tác ít khóa (vd thêm cột nullable + default sau; tạo index kiểu concurrent nếu
  engine hỗ trợ). Ghi rõ thao tác nào CÓ THỂ khóa lâu để con người chọn cửa sổ chạy.
- Đổi schema đã công bố theo hướng breaking → version contract mới + ADR nêu lý do và kế hoạch
  tương thích ngược.

### 3. DB object + seed
- Thêm view/constraint/index/trigger THẬT SỰ cần theo access pattern và ràng buộc nghiệp vụ; đặt
  ở tầng phù hợp (`db/functions/`, DDL trong migration). Giữ tối thiểu — chỉ cái schema contract
  hoặc toàn vẹn dữ liệu đòi hỏi.
- Seed dữ liệu tham chiếu / mẫu **idempotent** (chạy lại không nhân bản; vd upsert theo khóa tự
  nhiên) vào `db/seeds/`, tách seed dev khỏi dữ liệu tham chiếu bắt buộc nếu cần.

### 4. Test toàn vẹn
Chi tiết: [references/integrity-tests.md](references/integrity-tests.md).
- Kiểm ràng buộc/khóa hoạt động đúng như schema contract: PK/unique chặn trùng, FK chặn tham
  chiếu mồ côi, check/nullable đúng, index tồn tại đúng cột.
- Công cụ có rollback: chạy **up → rollback → up** trên **DB tạm** (không phải prod). Công cụ chỉ tiến:
  chạy **up** và kiểm SQL bù. Mục đích: xác nhận đường lùi hoạt động và
  không mất dữ liệu ở dải backfill (so số bản ghi / checksum trước–sau).
- Báo cáo kết quả THẬT (lệnh đã chạy, số kiểm pass/fail). Có fail → DỪNG, phân tích, sửa; KHÔNG
  tuyên bố hoàn tất khi chưa có bằng chứng.

### 5. Verify + bàn giao
- Xác nhận migration chạy SẠCH trên môi trường tạm theo chính sách công cụ (up → rollback → up, hoặc up + kiểm SQL bù với công cụ chỉ tiến) và test toàn vẹn xanh.
- Cập nhật `project-knowledge/` + `docs/contracts/` phản ánh schema contract MỚI (bảng/cột/khóa
  đã chốt); nếu breaking, kèm ADR.
- Nêu KẾ HOẠCH áp prod (thứ tự pha expand/contract, cửa sổ chạy, thao tác có thể khóa lâu, cách
  lùi: rollback theo công cụ, hoặc SQL bù kèm restore từ backup) — **con người duyệt và tự áp lên prod**. Người dùng tự commit/push theo git-workflow.
- **Residual risk:** nêu rõ giới hạn — vd backfill trên bảng rất lớn vẫn có thể chậm/khóa tùy tải
  thật; test trên DB tạm KHÔNG phản ánh 100% dữ liệu prod. Ràng buộc mâu thuẫn (engine không hỗ
  trợ thao tác online đã chọn) → DỪNG và báo, không tự đi chệch.

### 6. Tài liệu bổ sung (theo nhu cầu)
- Tối ưu index và query: [references/tuning-index-query.md](references/tuning-index-query.md).
- Sao lưu và khôi phục: [references/backup-restore.md](references/backup-restore.md). Thử khôi phục là điều kiện trước khi tuyên bố có sao lưu.
- Kiểm chất lượng dữ liệu đang sống (sau bàn giao hoặc định kỳ): [references/data-quality-oltp.md](references/data-quality-oltp.md).

## Verification (trước khi báo hoàn thành)

- Hình dạng schema đã được người dùng duyệt trước khi viết migration.
- Migration chạy được trên DB tạm, gồm đường lùi theo công cụ; nêu lệnh và exit code.
- Test ràng buộc và khoá đạt; seed chạy hai lần không nhân đôi dòng.
- Không lệnh nào chạy trên production.
