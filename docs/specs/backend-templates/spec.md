# Spec: backend-templates

Cập nhật: 2026-12-30

## Mục đích

Bốn template cấu trúc Java và bốn template Python của plugin `backend` (`hexagonal-ddd`, `hexagonal-cqrs`, `onion-ddd`, `clean`), cùng bộ rule ArchUnit/import-linter và các reference thực hành, mô tả nơi đặt từng loại code cho một service nhiều module, để agent dựng hoặc chuyển project theo một cây thống nhất.

## Phạm vi

- Gồm: cây thư mục, bảng chiều phụ thuộc, các mục biến thể, chỗ đặt consumer, scheduler, migration, contract bất đồng bộ, exception và policy trong bốn template Java và bốn template Python; ARD mục 5 và 6.4; các file `cross-cutting/` liên quan; rule ArchUnit ở `structure/rules/java-spring/` và rule import-linter ở `structure/rules/python/`; references `authz`, `data-access`, `messaging-outbox`, `resilience-cache`, `asyncapi`, `concurrency`, `error-responses`; câu hỏi chọn module của `backend-init`.
- Không gồm: chiếu file ra provider (`projection`); công cụ `structure-tool.mjs`.

## Yêu cầu

- **backend-templates/R1** — Mỗi template Java có mục "Biến thể: nhiều deployable chung lõi" nêu điều kiện dùng: `bootstrap` thành thư viện wiring không có `main()`; mỗi app (`<bc>-api-app`, `<bc>-worker-app`) có `main()`, `application.yml`, test kiến trúc và `*IT` riêng, chép đủ file rule. Ghi chú "Phạm vi của file" nói phần thân mô tả dạng mặc định và mục Biến thể thắng khi dùng. Nguồn: [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) (thêm)
- **backend-templates/R2** — Mỗi template Java có mục "Biến thể: adapter ra theo công nghệ" nêu điều kiện dùng: chỉ adapter ra tách module `<bc>-adapter-<công nghệ>`, package giữ nguyên; rule adapter ra không gọi nhau (`adapterKhongVongLan` ở Hexagonal/CQRS, `adapterRaKhongGoiLanNhau` ở Onion/Clean) bật mặc định ở cả bốn kiểu. Nguồn: [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) (thêm)
- **backend-templates/R3** — Consumer và scheduler gọi use case nằm ở `billing-inbound` (Hexagonal, CQRS; tuỳ chọn), `infrastructure/inbound/` (Onion) hoặc `adapter/in/{messaging,scheduler}` (Clean); rule `inboundKhongGoiAdapterRa` (Clean: `adapterVaoKhongGoiAdapterRa`) cấm inbound phụ thuộc adapter ra; `OutboxRelay` ở lại adapter ra, kèm lời phân biệt với scheduler inbound. Nguồn: [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) (thêm)
- **backend-templates/R4** — Migration Flyway đặt ở `src/main/resources/db/migration/` của module persistence (`billing-infrastructure`; Clean: `billing-adapter`; biến thể adapter: module persistence riêng). Nguồn: [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) (thêm)
- **backend-templates/R5** — Contract bất đồng bộ nằm ở module tuỳ chọn `<bc>-event-contract` (schema `.avsc` hoặc JSON Schema, `docs/topics.md`); `domain`/`entity`, `application`/`usecase` và `api-contract` không khai module này; ARD mục 6.4 mô tả quan hệ với `api-contract` và cách consumer khai contract của provider. Nguồn: [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) (thêm)
- **backend-templates/R6** — Cây có exception tầng application và package `policy` ở tầng use case, kèm ví dụ kiểu đi kèm port theo bảng P8 của design (cửa vào `*Command`/`*Query`, Hexagonal thêm `*Result`; cửa ra như `Page`); `moiLopThuocMotTang` của CQRS nhận `application.exception` và `application.policy`. Nguồn: [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) (thêm)
- **backend-templates/R7** — Bốn template Python phủ P5–P8 (consumer, scheduler, outbox/publisher, migration Alembic ở gốc project, event contract ở `docs/contracts/`) và `backend-init` dựng được khung Python tương ứng. Nguồn: [2026-12-30-backend-enrich](../../requests/2026-12-30-backend-enrich/design.md) (thêm)
- **backend-templates/R8** — Plugin có references thực hành `authz` (gồm multi-tenant), `data-access`, `messaging-outbox`, `resilience-cache` và `asyncapi`, được skill nêu trực tiếp. Nguồn: [2026-12-30-backend-enrich](../../requests/2026-12-30-backend-enrich/design.md) (thêm)
- **backend-templates/R9** — F1–F7 đã xử lý: CQRS Java đưa `InvoiceView`/`InvoiceReadRepository` vào `application`, DTO ở `api-contract`; rule ArchUnit/import-linter, khung init, pin và tài liệu khớp với template. Nguồn: [2026-12-30-backend-enrich](../../requests/2026-12-30-backend-enrich/design.md) (thêm)
- **backend-templates/R10** — lỗi validation và body hỏng trả cùng khuôn `{code, message, traceId}` với lỗi nghiệp vụ, lỗi theo trường ở `errors[]`; contract khai schema lỗi dùng chung, `backend-implement` có mẫu handler Java và Python. Nguồn: [2026-12-30-plugin-enrich-research](../../requests/2026-12-30-plugin-enrich-research/design.md) (thêm)
- **backend-templates/R11** — references của `backend-implement` nêu bẫy bất đồng bộ, cách hiện thực `Idempotency-Key` (lưu khoá, fingerprint, `400`/`409`/`422`) và mặc định ORM, connection pool lúc chạy. Nguồn: [2026-12-30-plugin-enrich-research](../../requests/2026-12-30-plugin-enrich-research/design.md) (thêm)

## Lịch sử

| Ngày | Request | ID | Thêm/đổi/bỏ |
|---|---|---|---|
| 2026-12-24 | [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) | backend-templates/R1 | thêm |
| 2026-12-24 | [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) | backend-templates/R2 | thêm |
| 2026-12-24 | [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) | backend-templates/R3 | thêm |
| 2026-12-24 | [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) | backend-templates/R4 | thêm |
| 2026-12-24 | [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) | backend-templates/R5 | thêm |
| 2026-12-24 | [2026-12-24-java-template-variants](../../requests/2026-12-24-java-template-variants/design.md) | backend-templates/R6 | thêm |
| 2026-12-30 | [2026-12-30-backend-enrich](../../requests/2026-12-30-backend-enrich/design.md) | backend-templates/R7 | thêm |
| 2026-12-30 | [2026-12-30-backend-enrich](../../requests/2026-12-30-backend-enrich/design.md) | backend-templates/R8 | thêm |
| 2026-12-30 | [2026-12-30-backend-enrich](../../requests/2026-12-30-backend-enrich/design.md) | backend-templates/R9 | thêm |
| 2026-12-30 | [2026-12-30-plugin-enrich-research](../../requests/2026-12-30-plugin-enrich-research/design.md) | backend-templates/R10 | thêm |
| 2026-12-30 | [2026-12-30-plugin-enrich-research](../../requests/2026-12-30-plugin-enrich-research/design.md) | backend-templates/R11 | thêm |
