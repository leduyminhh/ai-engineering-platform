---
name: data-init
description: "Khởi tạo cấu trúc nền cho project dữ liệu theo nhánh OLTP (database vận hành dùng chung) hoặc OLAP (warehouse/pipeline): project-knowledge, docs/, contract; chạy một lần mỗi project. Dùng khi người dùng muốn \"khởi tạo database\", \"khởi tạo pipeline\", \"scaffold ETL/warehouse\", \"setup project data mới\". Không dùng khi schema thuộc app backend → data-db-migration; viết schema/transform thật → data-oltp-implement, data-olap-implement."
order: 1
title: "Data Init — Khởi tạo cấu trúc project dữ liệu (OLTP hoặc OLAP)"
runsIn: plan
invoke: once
disable-model-invocation: true
---

# Data Init — Khởi tạo cấu trúc project dữ liệu

Skill tạo bộ khung TÀI LIỆU nền cho một project dữ liệu. Có hai nhánh, chọn ở bước 2:
- **OLTP:** một database vận hành dùng chung như sản phẩm, chốt schema contract cho consumer.
- **OLAP:** một warehouse/lakehouse/pipeline, chốt data contract cho downstream.

Chạy MỘT LẦN khi bắt đầu project mới. CHỈ scaffold tài liệu, KHÔNG sinh code skeleton.

## Tiền đề
- Project mới hoặc chưa có cấu trúc. Nếu đã tồn tại: KHÔNG ghi đè, báo lại.
- Mọi bối cảnh nằm trong FILE. Con người giữ 2 chốt: chọn phương án, duyệt diff.

## Quy trình

### 1. Khung chung (idempotent)
Copy nguyên cây `templates/` (đi kèm skill) vào gốc project, skip file đã có. Template `project-knowledge/`, `docs/requests/_TEMPLATE/` và `docs/decisions/_TEMPLATE.md` do skill core `artifact-templates` cung cấp:
- `CLAUDE.md`, `README.md`
- `project-knowledge/` (project-overview, domain-context, architecture, source-structure, code-convention, tech-stack)
- `docs/requests/_TEMPLATE/` (requirement, design, plan), `docs/contracts/`
- `docs/decisions/` (_TEMPLATE, 0001, 0002-code-convention)
- `src/shared/`, `tests/`

Nếu project CHƯA có `AGENTS.md`: copy `AGENTS.template.md` (đi kèm skill) → `./AGENTS.md`. Đã có thì giữ nguyên.

### 2. Hỏi nhánh và thông tin nền
Hỏi người dùng hai việc:
- Nhánh: **OLTP** hay **OLAP**. Không rõ thì hỏi lại, KHÔNG tự chọn.
- Engine (OLTP: PostgreSQL / khác, mặc định PostgreSQL) hoặc nền tảng kho (OLAP: warehouse/lakehouse, batch/stream) cùng domain dữ liệu.

### 3. Điền project-knowledge theo nhánh
- **Nhánh OLTP:** `architecture.md` (kiến trúc database), `source-structure.md` (layout root `db/`: `schema/`, `migrations/`, `seeds/`, `queries/`, `functions/`), `code-convention.md`, `tech-stack.yml`. Thêm `project-knowledge/schema-conventions.md`: chuẩn BẮT BUỘC đặt tên bảng/cột, kiểu dữ liệu, khoá, index, quy ước migration. `docs/contracts/` là nơi công bố schema contract cho consumer.
- **Nhánh OLAP:** `architecture.md` (kiến trúc pipeline nguồn → đích), `source-structure.md` (layout `pipelines/`: `source/ingest`, `transform/model`, `sink/serving`), `code-convention.md`, `tech-stack.yml`. Mô tả nguồn → dataset đích, grain, partition. `docs/contracts/` là nơi công bố data contract (schema đích, freshness/SLA, kỳ vọng chất lượng) cho downstream.
- Cả hai nhánh: KHÔNG sinh DDL, migration, transform thật. Ghi ADR cho quyết định lớn (engine, nền tảng, mô hình) vào `docs/decisions/`.

### 4. Sau khi tạo
1. Liệt kê cây thư mục đã tạo.
2. Hướng dẫn: mỗi yêu cầu mới copy `docs/requests/_TEMPLATE/` → `docs/requests/<yyyy-mm-dd>-<ten-ngan>/`; mỗi quyết định tạo ADR mới, đánh số tiếp.
3. Hỏi domain và mô hình dữ liệu để điền `project-knowledge/`.
4. Gợi ý bước tiếp theo: nhánh OLTP → `data-oltp-implement` để viết schema thật; nhánh OLAP → `data-olap-implement` để viết transform thật.
5. KHÔNG viết code thực thi.

## Ranh giới an toàn
- Cấu trúc đã tồn tại → KHÔNG ghi đè, báo lại; khi copy `templates/` chỉ thêm file chưa có.
- CHỈ scaffold tài liệu: KHÔNG sinh code skeleton, DDL, migration hay transform, KHÔNG viết code thực thi.
- Con người chốt nhánh, phương án và duyệt diff.

## Verification (trước khi báo hoàn thành)

- Cây thư mục đã liệt kê; file có sẵn không bị ghi đè.
- Nhánh OLTP hoặc OLAP do người dùng chọn, không tự suy.
- `project-knowledge/` đã điền theo nhánh; không có file DDL, migration hay transform nào được tạo.

## Ghi chú
- Muốn viết schema, migration, seed thật cho database OLTP → `data-oltp-implement`.
- Muốn build transform, DQ test, lineage cho pipeline OLAP → `data-olap-implement`.
- Muốn đổi schema của app backend đang chạy → `data-db-migration`.
