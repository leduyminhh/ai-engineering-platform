# Cross-cutting

Bảy file trong thư mục này chốt những việc cắt ngang bốn kiến trúc: mỗi file một chủ đề, dùng chung cho `onion-ddd`, `hexagonal-ddd`, `hexagonal-cqrs` và `clean`, riêng `lombok.md` và `feign-contract.md` chỉ áp cho Java. Chọn kiến trúc thì đọc template của nó trước; template trỏ tới từng file ở mục "Quy ước chung áp vào cây này".

## Mục lục

- [mapping.md](mapping.md): chọn khuôn mapper nào (MapStruct, hàm tay, Python) cho từng cặp model; mã mẫu ngắn, định nghĩa gốc nằm ở `ARD.md`.
- [lombok.md](lombok.md): annotation Lombok nào được dùng, bị cấm ở tầng nào, và cấu hình `lombok.config` cùng `pom.xml` đi kèm.
- [shared-module.md](shared-module.md): module `shared` chứa gì và không chứa gì, chiều phụ thuộc, khi nào đẩy lên thư viện `common-*`.
- [feign-contract.md](feign-contract.md): module Feign client tuỳ chọn, cấu trúc module, toạ độ và semver của contract, cách dịch lỗi HTTP.
- [configuration.md](configuration.md): đường đi của cấu hình từ biến môi trường tới `*Properties`, chỗ đặt theo kiến trúc, rule giữ lõi không đọc cấu hình.
- [exceptions-i18n.md](exceptions-i18n.md): exception mang key thay vì câu chữ, handler dịch theo locale, bundle `vi`/`en` và test kiểm key.
- [test-layout.md](test-layout.md): test nằm ở module hay thư mục nào, hậu tố, marker và lệnh chạy theo từng kiến trúc.

## Loại file → thư mục

Bảng cho biết mỗi loại file nằm ở đâu trong cây của từng template. Đường dẫn tính từ gói gốc (Java: `com/acme/billing/` trong `src/main/java` của module; Python: `src/billing/`). `billing` và `invoice` là tên minh hoạ; `<aggregate>` là thư mục của aggregate. Đường dẫn `i18n` ghi đủ module vì thư mục này nằm trong resources. Ô `—` nghĩa là cây đó không có loại file này. Phía đọc của CQRS: read model `InvoiceView` nằm ở `application/query` (cả Java lẫn Python); Java còn có DTO published `InvoiceResponse` và `IssueInvoiceRequest` ở `contract/dto` (`api-contract`), controller web map `InvoiceView` → `InvoiceResponse` bằng `InvoiceQueryDtoMapper`; Python dùng schema Pydantic ở web. Bảng chỉ xét cây `src/main`; cây test nằm ở [test-layout.md](test-layout.md). Đọc lại bảng khi sửa một cây template: hai bên phải khớp.

<!-- block:FILE-PLACEMENT -->
| Loại file | onion-ddd · Java | onion-ddd · Python | hexagonal-ddd · Java | hexagonal-ddd · Python | hexagonal-cqrs · Java | hexagonal-cqrs · Python | clean · Java | clean · Python |
|---|---|---|---|---|---|---|---|---|
| Aggregate | `domain/model/<aggregate>/` | `domain/model/<aggregate>/` | `domain/model/<aggregate>/` | `domain/model/<aggregate>/` | `domain/model/<aggregate>/` | `domain/model/<aggregate>/` | `entity/` | `entity/` |
| Value object | `domain/model/<aggregate>/vo/` | `domain/model/<aggregate>/vo/` | `domain/model/<aggregate>/vo/` | `domain/model/<aggregate>/vo/` | `domain/model/<aggregate>/vo/` | `domain/model/<aggregate>/vo/` | `entity/vo/` | `entity/money.py` |
| Domain exception | `domain/exception/` | `domain/exceptions.py` | `domain/exception/` | `domain/exceptions.py` | `domain/exception/` | `domain/exceptions.py` | `entity/exception/` | `entity/exception/` |
| Exception tầng application | `application/exception/` | — | `application/exception/` | — | `application/exception/` | — | `usecase/exception/` | — |
| Lớp nền exception theo key | `shared/exception/` | `shared/exception.py` | `shared/exception/` | `shared/exception.py` | `shared/exception/` | `shared/exception.py` | `shared/exception/` | `shared/exception.py` |
| Use case / handler | `application/service/` | `application/services/` | `application/service/` | `application/services/` | `application/command/handler/`<br>`application/query/handler/` | `application/command/handlers/`<br>`application/query/handlers/` | `usecase/interactor/` | `usecase/interactor/` |
| Port vào | — | — | `application/port/in/` | `application/ports/inbound.py` | — | — | `usecase/port/in/` | `usecase/port/input_boundary.py` |
| Port ra | `domain/repository/`<br>`application/port/` | `domain/repository/`<br>`application/ports/` | `application/port/out/` | `application/ports/outbound.py` | `application/port/out/` | `application/ports/outbound.py`<br>`application/query/ports.py` | `usecase/port/out/` | `usecase/port/gateway.py` |
| Controller | `infrastructure/web/` | `infrastructure/inbound/web/router.py` | `webapi/<aggregate>/` | `infrastructure/inbound/web/router.py` | `webapi/<aggregate>/` | `infrastructure/inbound/web/command_router.py`<br>`infrastructure/inbound/web/query_router.py` | `adapter/in/web/` | `adapter/web/router.py` |
| Request DTO | `contract/dto/` | `infrastructure/inbound/web/schemas.py` | `webapi/<aggregate>/dto/` | `infrastructure/inbound/web/schemas.py` | `contract/dto/` | `infrastructure/inbound/web/schemas.py` | `adapter/in/web/dto/` | `adapter/web/schemas.py` |
| Response DTO | `contract/dto/` | `infrastructure/inbound/web/schemas.py` | `contract/dto/` | `infrastructure/inbound/web/schemas.py` | `contract/dto/` | `infrastructure/inbound/web/schemas.py` | `contract/dto/`<br>`adapter/in/web/view/` | `adapter/web/view_model.py` |
| Read model (CQRS) | — | — | — | — | `application/query/` | `application/query/` | — | — |
| Mapper web | `infrastructure/web/mapper/` | `infrastructure/inbound/web/mapper.py` | `webapi/<aggregate>/mapper/` | `infrastructure/inbound/web/mapper.py` | `webapi/<aggregate>/mapper/` | `infrastructure/inbound/web/mapper.py` | `adapter/in/web/mapper/` | `adapter/web/mapper.py` |
| Mapper persistence | `infrastructure/persistence/mapper/` | `infrastructure/outbound/persistence/mapper.py` | `infrastructure/out/persistence/mapper/` | `infrastructure/outbound/persistence/mapper.py` | `infrastructure/out/persistence/write/mapper/` | `infrastructure/outbound/persistence/write/mapper.py` | `adapter/out/persistence/mapper/` | `adapter/persistence/mapper.py` |
| Mapper inbound (consumer) | `infrastructure/inbound/messaging/mapper/` | — | `inbound/messaging/mapper/` | — | `inbound/messaging/mapper/` | — | `adapter/in/messaging/mapper/` | — |
| Mapper ACL của client ra ngoài | — | — | — | — | — | — | `adapter/out/payment/mapper/` | — |
| Entity JPA | `infrastructure/persistence/entity/` | `infrastructure/outbound/persistence/models.py` | `infrastructure/out/persistence/entity/` | `infrastructure/outbound/persistence/models.py` | `infrastructure/out/persistence/write/entity/` | `infrastructure/outbound/persistence/write/models.py` | `adapter/out/persistence/entity/` | `adapter/persistence/models.py` |
| Adapter persistence | `infrastructure/persistence/adapter/` | `infrastructure/outbound/persistence/adapter.py` | `infrastructure/out/persistence/adapter/` | `infrastructure/outbound/persistence/adapter.py` | `infrastructure/out/persistence/write/adapter/`<br>`infrastructure/out/persistence/read/adapter/` | `infrastructure/outbound/persistence/write/adapter.py`<br>`infrastructure/outbound/persistence/read/adapter.py` | `adapter/out/persistence/adapter/` | `adapter/persistence/invoice_gateway.py` |
| Client ra ngoài | `infrastructure/payment/` | `infrastructure/outbound/payment/http_adapter.py` | `infrastructure/out/payment/` | `infrastructure/outbound/payment/http_adapter.py` | `infrastructure/out/payment/` | `infrastructure/outbound/payment/http_adapter.py` | `adapter/out/payment/` | — |
| Lớp `*Properties` | `infrastructure/config/` | `infrastructure/config/settings.py` | `infrastructure/config/`<br>`inbound/config/` | `infrastructure/config/settings.py` | `infrastructure/config/`<br>`inbound/config/` | `infrastructure/config/settings.py` | `adapter/config/`<br>`framework/config/` | `adapter/config/payment_settings.py`<br>`framework/config/settings.py` |
| Lớp cấu hình bean | `infrastructure/config/`<br>`bootstrap/config/` | `bootstrap/container.py` | `webapi/config/`<br>`bootstrap/config/` | `bootstrap/container.py` | `webapi/config/`<br>`bootstrap/config/` | `bootstrap/container.py` | `adapter/config/`<br>`framework/config/`<br>`bootstrap/config/` | `framework/app.py` |
| Bundle message | `billing-infrastructure/src/main/resources/i18n/` | `infrastructure/inbound/web/i18n/` | `billing-web-api/src/main/resources/i18n/` | `infrastructure/inbound/web/i18n/` | `billing-web-api/src/main/resources/i18n/` | `infrastructure/inbound/web/i18n/` | `billing-adapter/src/main/resources/i18n/` | `adapter/web/i18n/` |
| Util dùng chung | `shared/util/` | `shared/` | `shared/util/` | `shared/` | `shared/util/` | `shared/` | `shared/util/` | `shared/` |

Chỗ đặt của `*Properties` và bean cấu hình có thêm lý do ở [configuration.md](configuration.md); chỗ đặt bundle và exception ở [exceptions-i18n.md](exceptions-i18n.md).
