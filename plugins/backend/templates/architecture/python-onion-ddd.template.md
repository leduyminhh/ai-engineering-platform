# Template: Python · Onion + DDD

## Summary

Blueprint **cấu trúc** cho một Bounded Context viết bằng Python theo kiến trúc **Onion + DDD**, tổ chức thành một package `src/<bc>/` với ba vòng `domain` ← `application` ← `infrastructure` bọc quanh lõi, cộng `bootstrap` lắp ráp và `shared` tuỳ chọn ở đáy; ranh giới ép bằng **import-linter (contract trong file `.importlinter`, mẫu `onion.importlinter`) + `typing.Protocol`** (Python không có compiler cô lập module như Maven). File mô tả cây thư mục (gồm `shared`, `config`, catalog `i18n` và thư mục `tests`), vai trò & ranh giới từng tầng, chiều phụ thuộc, hai điểm đặc trưng của Onion, quy tắc mapping và quy ước đặt tên. Cây thư mục **minh hoạ bằng domain `billing`** (aggregate `Invoice`) cho dễ hình dung — thay bằng domain thật theo bảng đối chiếu ở [Context](#context). **Không chứa code nghiệp vụ** — chỉ là blueprint cấu trúc kèm một khối lắp ráp mẫu để scaffold; code nghiệp vụ viết theo blueprint này.

## Context

- **Stack:** Python 3.11+ · FastAPI · SQLAlchemy 2.0 (async) · Pydantic v2 (+ `pydantic-settings` cho cấu hình). **CHỈ áp dụng stack Python.**
- **Phạm vi file:** chỉ mô tả **CẤU TRÚC**. Quy tắc chung (Dependency Rule, DDD tactical, checklist review) xem [ARD.md](ARD.md); ranh giới ép bằng [onion.importlinter](../structure/rules/python/onion.importlinter); bản Java cùng kiến trúc: [java-onion-ddd.template.md](java-onion-ddd.template.md).
- **Khi nào dùng:** domain nhiều quy tắc nghiệp vụ, ít kênh vào/ra — nhấn mạnh domain model, phân tầng tường minh. (Đây là **mặc định** của kit; chọn Hexagonal khi số kênh I/O là yếu tố nổi trội.)
- **Đối chiếu domain minh hoạ ↔ vai trò:** cây dùng domain `billing`; cột phải là "chỗ trống" cần thay khi áp cho domain của bạn.

| Vai trò (chỗ trống) | Ý nghĩa | Ví dụ trong cây `billing` |
|---------------------|---------|---------------------------|
| Bounded Context | package gốc `src/<bc>/` | `src/billing/` |
| Aggregate Root | thực thể gốc của cụm nhất quán | `Invoice` |
| Entity con | thực thể nằm trong aggregate | `InvoiceLine` |
| Value Object | giá trị bất biến | `Money`, `TaxRate` |
| Aggregate liên quan | tham chiếu **bằng ID** | `Customer` → `CustomerId`, `CustomerTier` |
| Domain event | biến cố nghiệp vụ | `InvoiceIssuedEvent`, `InvoicePaidEvent` |
| Domain service | logic liên nhiều đối tượng | `PricingService` |
| Specification | điều kiện nghiệp vụ tái dùng | `HighValueInvoiceSpec` |
| Repository (ở domain) | cổng lưu trữ khai báo trong lõi | `InvoiceRepository` (Protocol) |
| Use case | một tình huống sử dụng | `IssueInvoice` → `IssueInvoiceService` / `…Command` |
| Gateway (ở application) | năng lực hạ tầng ngoài domain | `NotificationGateway`, `PaymentGateway`, `DomainEventPublisher` |
| Tài nguyên URL | danh từ trên REST path | `invoices` |

## Problem

Nghiệp vụ dễ bị buộc chặt vào framework và hạ tầng: logic lẫn trong router FastAPI hay model SQLAlchemy, đổi DB/khung là đụng vào lõi, phải dựng cả app + DB mới test được. Với domain nặng quy tắc, còn cần chỗ đặt **logic liên nhiều đối tượng** và **điều kiện nghiệp vụ tái dùng** nằm trong lõi. Python lại **không ép ranh giới ở mức biên dịch**, nên rất dễ vô tình `import sqlalchemy` ngay trong lõi mà không ai chặn.

## Solution

Onion + DDD: các vòng tầng bọc quanh `domain`, **phụ thuộc chỉ trỏ vào trong** — ép tự động bằng import-linter (fail build nếu vi phạm), thay cho compiler cô lập module như Maven. Khác Hexagonal ở hai điểm: **repository `Protocol` khai báo ngay trong `domain`** (để Domain Service dùng được), và **Domain Service** (nghiệp vụ thuần) tách khỏi **Application Service** (điều phối + ranh giới transaction). DDD tactical (aggregate, value object, domain event, domain service, specification) giữ toàn bộ quy tắc nghiệp vụ nằm trong lõi.

## Architecture

### Cây thư mục

Cây dưới minh hoạ domain `billing` (aggregate `Invoice`) — một Bounded Context là một package Python `src/billing/`, mỗi tầng là một sub-package. Mọi thư mục dưới `src/billing/` là package có `__init__.py` (bỏ khỏi cây cho gọn). Ở **package lá** chỉ nêu **các file tượng trưng của luồng phát hành hoá đơn**; chú thích `+ …` báo còn file cùng loại — điều quan trọng là **cây package**, không phải liệt kê hết file. File dùng snake_case, tầng đi sâu theo package con.

<!-- block:ONION-TREE -->
```
.                                                         # gốc project Python
├── pyproject.toml                                        # marker pytest unit/integration (cross-cutting/test-layout.md)
├── .importlinter                                         # chép từ onion.importlinter, đổi myapp thành billing
├── alembic.ini                                           # P6: cấu hình Alembic (script_location = migrations)
├── migrations/                                           # P6: migration schema ở gốc project (ngoài package billing)
│   ├── env.py                                            #   import Base.metadata từ infrastructure/outbound/persistence/models.py
│   └── versions/
│       └── 0001_init.py
├── docs/
│   └── contracts/                                        # P7: event contract bất đồng bộ (dữ liệu, không import vào lõi)
│       ├── topics.md                                     #   topic, key, producer, consumer, quy tắc tương thích
│       ├── asyncapi.yaml                                 #   AsyncAPI channels/messages
│       └── events/
│           └── invoice-issued.schema.json
├── .env.example                                          # tên biến BILLING_* và giá trị mẫu không bí mật
│
├── src/
│   ├── main.py                                           # chỉ `app = create_app(...)` — điểm vào của uvicorn
│   └── billing/                                          # Bounded Context minh hoạ (đổi thành BC của bạn)
│       ├── domain/                                       # LÕI (vòng trong cùng) — thuần Python, KHÔNG fastapi/sqlalchemy
│       │   ├── model/
│       │   │   ├── invoice/                              #   gói theo AGGREGATE
│       │   │   │   ├── invoice.py                        #     AGGREGATE ROOT (+ invoice_line.py, invoice_status.py)
│       │   │   │   └── vo/
│       │   │   │       └── money.py                      #     VALUE OBJECT (+ invoice_id.py, tax_rate.py)
│       │   │   └── customer/
│       │   │       └── customer_id.py                    #   tham chiếu aggregate khác BẰNG ID (+ customer_tier.py)
│       │   ├── events/
│       │   │   └── invoice_issued_event.py               #   domain event (+ domain_event.py nền)
│       │   ├── services/
│       │   │   └── pricing_service.py                    #   DOMAIN SERVICE — logic liên nhiều đối tượng
│       │   ├── specifications/
│       │   │   └── high_value_invoice_spec.py            #   SPECIFICATION — điều kiện nghiệp vụ tái dùng
│       │   ├── repository/
│       │   │   └── invoice_repository.py                 #   InvoiceRepository (Protocol) + Page (phân trang) — KHAI BÁO Ở LÕI (đặc trưng Onion)
│       │   └── exceptions.py                             #   BillingErrorKey (Enum key) + InvoiceNotDraftError (kế thừa DomainError)
│       │
│       ├── application/                                  # điều phối use case (vòng giữa) — thuần Python
│       │   ├── commands/
│       │   │   └── issue_invoice_command.py              #   IssueInvoiceCommand — DTO vào của use case
│       │   ├── queries/
│       │   │   └── get_invoice_query.py                  #   P8: GetInvoiceQuery + kiểu kết quả (query DTO vào)
│       │   ├── exceptions.py                             #   P8: InvoiceNotFoundError(DomainError), key ở domain/exceptions.py
│       │   ├── policy/
│       │   │   └── dunning_policy.py                     #   P8: dataclass frozen, dựng từ BillingSettings ở container
│       │   ├── ports/
│       │   │   └── gateways.py                           #   NotificationGateway / PaymentGateway / DomainEventPublisher (gateway NGOÀI domain)
│       │   └── services/
│       │       └── issue_invoice_service.py              #   IssueInvoiceService — APPLICATION SERVICE, chỉ điều phối
│       │
│       ├── infrastructure/                               # VÒNG NGOÀI cùng — hiện thực Protocol; nơi DUY NHẤT có fastapi/sqlalchemy/mạng
│       │   ├── inbound/
│       │   │   ├── messaging/                            #     P5: consumer nhận event broker (không gọi adapter ra)
│       │   │   │   ├── payment_received_consumer.py      #       gọi IssueInvoiceService qua application
│       │   │   │   └── mapper.py                         #       to_command: message → command
│       │   │   ├── scheduler/                            #     P5: scheduler gọi use case theo lịch
│       │   │   │   └── overdue_invoice_scheduler.py      #       KHÁC OutboxRelay (scheduler kỹ thuật của adapter ra)
│       │   │   └── web/
│       │   │       ├── router.py                         #     FastAPI adapter — gọi mapper.py, rồi IssueInvoiceService
│       │   │       ├── schemas.py                        #     Pydantic request/response (DTO, KHÔNG rò vào domain)
│       │   │       ├── mapper.py                         #     hàm to_command/to_response (DTO ↔ command) — HAND-WRITTEN
│       │   │       ├── error_handler.py                  #     nơi duy nhất dịch key lỗi ra câu theo Accept-Language
│       │   │       └── i18n/
│       │   │           ├── vi.json                       #       catalog mặc định
│       │   │           └── en.json
│       │   ├── outbound/
│       │   │   ├── messaging/                            #     P5: publish ra broker + transactional outbox
│       │   │   │   ├── publisher_adapter.py              #       KafkaPublisherAdapter -> DomainEventPublisher
│       │   │   │   └── outbox/
│       │   │   │       ├── outbox_model.py               #         OutboxRow (SQLAlchemy) — ghi CÙNG transaction lệnh ghi
│       │   │   │       └── outbox_relay.py               #         OutboxRelay @Scheduled publish sau, KHÔNG gọi use case
│       │   │   ├── persistence/
│       │   │   │   ├── models.py                         #     InvoiceRow (SQLAlchemy) — RIÊNG khỏi aggregate
│       │   │   │   ├── mapper.py                         #     hàm to_row/to_domain (aggregate ↔ InvoiceRow) — HAND-WRITTEN
│       │   │   │   └── adapter.py                        #     SqlAlchemyInvoiceRepository -> InvoiceRepository (CỦA DOMAIN)
│       │   │   ├── notification/
│       │   │   │   └── log_adapter.py                    #     LogNotificationAdapter -> NotificationGateway
│       │   │   ├── payment/
│       │   │   │   └── http_adapter.py                   #     HttpPaymentAdapter -> PaymentGateway (HTTP client = ACL)
│       │   │   └── event/
│       │   │       └── publisher.py                      #     EventBusPublisher -> DomainEventPublisher (cầu nối event bus)
│       │   └── config/
│       │       └── settings.py                           #   BillingSettings (pydantic-settings) — đọc biến môi trường
│       │
│       ├── bootstrap/                                    # lắp ráp — nơi DUY NHẤT "thấy" cả lõi lẫn adapter
│       │   └── container.py                              #   create_app: dựng service, nối Protocol -> hiện thực, đăng ký router và handler
│       │
│       └── shared/                                       # (tuỳ chọn) package ở đáy contract layers: DomainError, util thuần
│           └── exception.py                              #   DomainError(key, **params) — lớp nền exception theo key
│
└── tests/                                                # phản chiếu src/billing/
    ├── unit/
    │   └── billing/
    │       ├── domain/
    │       │   └── test_invoice.py                       #   unit lõi — không FastAPI, không DB
    │       ├── application/
    │       │   └── test_issue_invoice_service.py         #   mock/fake Protocol
    │       ├── contract/
    │       │   └── test_invoice_issued_schema.py         #   P7: contract test schema docs/contracts/events (marker unit)
    │       └── infrastructure/
    │           ├── inbound/
    │           │   ├── messaging/
    │           │   │   └── test_payment_received_consumer.py   # P5: consumer (marker unit, mock service)
    │           │   ├── scheduler/
    │           │   │   └── test_overdue_invoice_scheduler.py   # P5: scheduler (marker unit)
    │           │   └── web/
    │           │       └── test_error_handler.py         #   web slice: handler và catalog vi/en đủ key
    │           └── outbound/
    │               └── payment/
    │                   └── test_http_adapter.py          #   adapter client ra (httpx.MockTransport)
    └── integration/
        └── billing/
            ├── infrastructure/
            │   ├── inbound/
            │   │   └── messaging/
            │   │       └── test_payment_received_consumer_it.py  # P5: broker thật (marker integration)
            │   └── outbound/
            │       ├── messaging/
            │       │   └── test_outbox_relay.py          #   P5: outbox + broker (marker integration)
            │       └── persistence/
            │           ├── test_invoice_repository.py    #   adapter persistence với DB
            │           └── test_migrations.py            #   P6: alembic upgrade head (marker integration)
            └── bootstrap/
                └── test_app.py                           #   TestClient(app) với wiring thật
```

> **Ghi chú cây:** `i18n/` đặt trong `infrastructure/inbound/web/` cho cùng package với `error_handler.py` đọc nó; vị trí là đề xuất, rule không ép. [Inference] `config/` đặt thẳng dưới `infrastructure/` (không nằm trong `inbound` hay `outbound`) vì cả hai phía cùng dùng; contract `config-chi-o-config` chỉ đòi `pydantic_settings` nằm trong `infrastructure/config/`.

> **Ánh xạ về `api → service → repository`:** `infrastructure/inbound/web` = `api/`; `application/services` = `service/`; `infrastructure/outbound/persistence` = `repository/`. Khác Hexagonal: port lưu trữ (`InvoiceRepository`) nằm trong `domain/repository/`, còn `application/ports/gateways.py` chỉ giữ gateway KHÔNG thuộc domain. Router của BC được đăng ký trong `create_app` ở `bootstrap/container.py`; `src/main.py` chỉ gọi nó.

### Vai trò & ranh giới từng tầng

Ba tầng `domain`, `application`, `infrastructure` là các vòng đồng tâm; `bootstrap` lắp ráp và `shared` tuỳ chọn ở đáy; mỗi package một trách nhiệm; **ranh giới do import-linter ép** (không có compiler cô lập như Maven).

- **`domain`** — LÕI nghiệp vụ (vòng trong cùng): aggregate (`Invoice`), value object (`Money`), domain event, **domain service** (`PricingService`), **specification** (`HighValueInvoiceSpec`), **repository `Protocol`** (`InvoiceRepository`) và enum key của lỗi nghiệp vụ (`BillingErrorKey`). Thuần Python, **KHÔNG `import fastapi`/`sqlalchemy`**. Không biết gì về hạ tầng; phụ thuộc duy nhất là `shared` (nếu có).
- **`application`** — Application Service (`IssueInvoiceService`) điều phối use case + **khai báo gateway** hạ tầng không thuộc domain (`NotificationGateway`, `PaymentGateway`, `DomainEventPublisher`), kiểu cửa vào (`commands/`, `queries/` + `Page`), exception tầng application kế thừa `DomainError` (`exceptions.py`, key ở `domain/exceptions.py`) và policy thuần giá trị (`policy/dunning_policy.py`, dựng từ `BillingSettings` ở container). Không chứa quy tắc nghiệp vụ (ở `domain`), không chứa chi tiết hạ tầng (ở `infrastructure`). Thuần Python.
- **`infrastructure`** — vòng ngoài cùng, **adapter hiện thực Protocol**: hiện thực repository của domain (`SqlAlchemyInvoiceRepository`) + gateway của application, router FastAPI (inbound), consumer/scheduler không phải web (`inbound/messaging/`, `inbound/scheduler/` — chỉ gọi use case qua `application`, KHÔNG gọi adapter ra), SQLAlchemy repo / HTTP client / event bus + messaging outbox (`outbound/messaging/`, `outbound/messaging/outbox/`), cấu hình `BaseSettings` (`config/`). Nơi duy nhất được đụng FastAPI, SQLAlchemy, mạng. Map DTO/row/message ↔ kiểu của lõi qua **mapper module hand-written** (`web/mapper.py`, `persistence/mapper.py`, `messaging/mapper.py`) đặt cạnh adapter dùng nó — không đặt ở `domain`/`application`, để adapter luôn thin. `error_handler.py` và catalog `i18n/` của web adapter là nơi duy nhất dịch key lỗi ra câu.
- **`bootstrap`** — `container.py` lắp ráp: dựng service (gồm `PricingService()` khi dùng), truyền `InvoiceRepository` + gateway vào `IssueInvoiceService` qua `Depends`, đăng ký router và handler, dựng `BillingSettings` một lần. **Nơi duy nhất "thấy" cả lõi lẫn adapter**; giữ FastAPI và wiring ra khỏi lõi. Không nằm trong contract `layers`.
- **`shared`** (tuỳ chọn) — `DomainError` và util thuần. Không tên nghiệp vụ, không framework (`cross-cutting/shared-module.md`).

### Chiều phụ thuộc

Phụ thuộc chỉ trỏ **vào trong**, về phía `domain`, với `shared` ở đáy. Python không có "bảng dependency Maven"; thay vào đó khai báo contract cho import-linter trong `.importlinter` và chạy `lint-imports` ở CI — vi phạm là **fail build** (xem [Ép ranh giới bằng import-linter](#ép-ranh-giới-bằng-import-linter)).

Đảo phụ thuộc bằng `typing.Protocol`: lõi khai báo `InvoiceRepository`/gateway là `Protocol`; adapter ở `infrastructure` "structural-implements" mà **không cần import ngược** vào lõi. Nhờ đó `infrastructure` phụ thuộc `application` + `domain`, nhưng lõi vẫn không thấy adapter.

<!-- block:ONION-DEPS -->
| Tầng | Được phụ thuộc |
|------|----------------|
| `shared` | thư viện chuẩn; không phụ thuộc tầng nào, không `fastapi`, không `sqlalchemy` |
| `domain` | `shared`, thư viện chuẩn (`dataclasses`, `decimal`); không `fastapi`, không `sqlalchemy` |
| `application` | `domain` (dùng aggregate + `InvoiceRepository` Protocol), `shared`; không import tầng ngoài; `fastapi`, `sqlalchemy` cấm theo quy ước giữ bằng review, contract chưa ép |
| `infrastructure` | `application`, `domain`, `shared`; `fastapi`, `pydantic`, `sqlalchemy`, driver DB (async); `pydantic_settings` chỉ ở thư mục `config` |
| `bootstrap` | `infrastructure`, `application`, `domain`, `shared` (lắp ráp qua `Depends`); nằm ngoài contract `layers` nên không bị xét |

- `domain` và `application` không import `infrastructure`; `shared` không import tầng nghiệp vụ nào. Vi phạm là **fail `lint-imports`**.
- `infrastructure/inbound/web` và `infrastructure/outbound/persistence` không import nhau: `layers` coi cả `infrastructure` là một tầng nên contract `independence` ép riêng. Các cặp còn lại của `inbound` và `outbound` (ví dụ `web` và `event`) chỉ giữ bằng review.
- `infrastructure/inbound/messaging`, `infrastructure/inbound/scheduler` không import `infrastructure/outbound/*`: contract `inbound-khong-goi-outbound` (`forbidden`) ép thay vì review; `layers` không tách được inbound với outbound.
- Contract `layers` cho phép tầng trên import **mọi** tầng dưới, không chỉ tầng liền kề; bảng nêu chỗ thực dùng. `shared` ở đáy là layer tuỳ chọn: project không có package này thì bỏ khỏi `layers` và xoá contract `shared-doc-lap`.
- `alembic.ini`, `migrations/`, `docs/contracts/` nằm ngoài package `billing` nên không thuộc contract `layers`; `migrations/env.py` import `Base.metadata` từ `infrastructure/outbound/persistence/models.py`, lõi không import `migrations/`. Outbox (`outbox_model.py`, `outbox_relay.py`) là adapter ra: ghi cùng transaction lệnh ghi, `OutboxRelay` publish sau — khác `inbound/scheduler` (gọi use case).

### Hai điểm đặc trưng Onion

Cùng "phụ thuộc trỏ vào trong" như Hexagonal, nhưng Onion đặt interface và tách service khác đi:

| Khía cạnh | Onion (file này) | Hexagonal (`python-hexagonal-ddd`) |
|-----------|------------------|------------------------------------|
| Port lưu trữ | `InvoiceRepository` (`Protocol`) khai báo ở **`domain/repository/`** — để Domain Service cũng gọi được | `SaveInvoicePort` khai báo ở `application/ports/outbound.py` |
| Service | Hai vòng service **tách tên rõ**: Domain Service (`PricingService`, nghiệp vụ thuần, ở `domain`) và Application Service (`IssueInvoiceService`, điều phối, ở `application`) là hai tầng riêng | Cũng có domain service **khi cần**, nhưng không nhấn thành *tầng* riêng — điều phối ở application service, nghiệp vụ trong aggregate/domain service |
| Gateway ngoài | Gateway không thuộc domain (`NotificationGateway`) khai báo ở `application/ports/gateways.py` | Driven port khai báo ở `application/ports/outbound.py` |

> **Điểm phân biệt chắc chắn** giữa hai kiểu là **vị trí repository** (Onion: `domain/repository/`; Hexagonal: `application/ports/outbound.py`) — cả hai đều là *quy ước đóng gói*, không phải luật từ nguồn gốc. Còn "tách Domain/Application Service" chỉ là **cách Onion nhấn mạnh**: Hexagonal + DDD vẫn có thể có domain service. Chọn một quy ước và giữ nhất quán.

Hiện thực của **mọi** `Protocol` (repository của domain lẫn gateway của application) đều nằm ở `infrastructure` vòng ngoài cùng.

### Lắp ráp ở bootstrap

<!-- block:ONION-WIRING -->
```python
# bootstrap/container.py — điểm duy nhất import cả adapter lẫn service
def create_app(session_factory: Callable[[], Session]) -> FastAPI:
    def make_issue_invoice() -> IssueInvoiceService:
        return IssueInvoiceService(SqlAlchemyInvoiceRepository(session_factory()), EventBusPublisher(), LogNotificationAdapter())

    app = FastAPI()
    app.include_router(build_router(make_issue_invoice))
    app.add_exception_handler(DomainError, on_domain_error)
    return app
```

Đã chạy một lần trên một khung tối thiểu dựng riêng, không đi kèm plugin nên người đọc không tái lập được từ template (FastAPI `TestClient`, SQLAlchemy với SQLite trong bộ nhớ, session đồng bộ): `POST /invoices` trả response và dòng được lưu; `DomainError` ra `409` với câu `vi` hoặc `en` theo `Accept-Language`; luồng của khung không đi qua `PricingService`, `HighValueInvoiceSpec` và `PaymentGateway` (`HttpPaymentAdapter` chỉ có unit test bằng `httpx.MockTransport`). Khối lắp ráp trên bỏ `PricingService` và `PaymentGateway` cho gọn; project dùng chúng thì container dựng `PricingService()` và nối `HttpPaymentAdapter` vào `IssueInvoiceService` như các adapter khác. `[Unverified]` Chưa chạy `BillingSettings` (máy thử không có `pydantic-settings`), session async, `session_factory` thật trỏ DB server, ranh giới transaction và `uvicorn src.main:app`.

### Ép ranh giới bằng import-linter

Không có compiler ép chiều import; contract của [onion.importlinter](../structure/rules/python/onion.importlinter) chạy bằng `lint-imports` ở CI. Chép file vào `.importlinter`, đổi `myapp` thành `billing` (package gốc dưới `src/`, chạy với `PYTHONPATH=src`). Bảy contract:

| Contract | Chặn gì |
|----------|---------|
| `onion-layers` | `layers`: `infrastructure` > `application` > `domain` > `(shared)`; không chiều ngược; `shared` ở đáy là layer tuỳ chọn |
| `domain-independent` | `domain` không import `infrastructure`, `sqlalchemy`, `fastapi`; `application` không phải nguồn của contract này |
| `loi-khong-biet-kieu-bien` | `domain` và `application` không import `infrastructure.inbound.web`, `infrastructure.outbound.persistence`; trùng một phần `onion-layers`, giữ để lỗi nêu đúng ranh giới |
| `web-khong-goi-persistence` | `independence`: `infrastructure.inbound.web` và `infrastructure.outbound.persistence` không import nhau |
| `inbound-khong-goi-outbound` | `forbidden`: `infrastructure.inbound.messaging`, `infrastructure.inbound.scheduler` không import `infrastructure.outbound` (persistence, messaging, payment, event) |
| `config-chi-o-config` | `pydantic_settings` và `dotenv` chỉ được import trong `infrastructure/config/` (cần là thư mục, không phải module `config.py`) |
| `shared-doc-lap` | `shared` không import `domain`, `application`, `infrastructure`, `sqlalchemy`, `fastapi` |

- Trên Windows đặt `PYTHONUTF8=1` (PowerShell: `$env:PYTHONUTF8 = "1"`) trước `lint-imports`: file contract có comment tiếng Việt, không có biến này lệnh lỗi `'charmap' codec can't decode`.
- `os.environ` và `os.getenv` import-linter không bắt được. [Inference] Công cụ dựng đồ thị từ câu lệnh import, còn `os.environ` chỉ là truy cập thuộc tính. Kiểm bằng grep, kết quả phải rỗng: `grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config`.
- `application` import `fastapi`/`sqlalchemy` chỉ là quy ước giữ bằng review: `domain-independent` chỉ có `domain` làm nguồn, nên `application` import chúng không đỏ. Vị trí `InvoiceRepository` ở `domain/repository/`, đặt tên (`*Repository`, `*Gateway`, `*Adapter`) và việc mapper chỉ dịch dữ liệu cũng giữ bằng review.
- `bootstrap` không nằm trong `layers`. Đã chạy trên khung: `domain` import `bootstrap` vẫn đỏ, vì `bootstrap` import `infrastructure` (chuỗi gián tiếp). [Inference] Một `bootstrap` không import `infrastructure` thì import vào nó không bị bắt.
- Đã chạy `lint-imports` 2.13 (Python 3.13) trên khung đúng cây này: exit 0; mỗi vi phạm (`domain` import `application`, `domain` import `sqlalchemy`, `web` import `persistence`, `application` import `pydantic_settings`, `shared` import `domain`) đỏ đúng contract; `application` import `sqlalchemy` vẫn exit 0. `[Unverified]` Chưa chạy trên project thật nhiều package, hay khi contract nằm trong `pyproject.toml` thay vì `.importlinter`.

### Quy ước chung áp vào cây này

Mỗi chủ đề viết một lần ở `cross-cutting/`; dưới đây chỉ nêu chỗ đặt riêng của Onion. Hai file `lombok.md` và `feign-contract.md` chỉ dành cho Java.

- [Mapping](cross-cutting/mapping.md): mapper là module hàm thuần `mapper.py` (khuôn P1) đặt cạnh adapter dùng nó, ở `infrastructure/inbound/web/` và `infrastructure/outbound/persistence/`; ACL của `payment` viết tay, không tách mapper riêng.
- [Shared](cross-cutting/shared-module.md): package `shared` ở đáy contract `onion-layers`; `domain` import được nó (nơi `DomainError` sống), `shared` không import tầng nào và không `fastapi`/`sqlalchemy` (contract `shared-doc-lap`).
- [Cấu hình](cross-cutting/configuration.md): `pydantic-settings` chỉ trong `infrastructure/config/` (thư mục, không phải `config.py`); `bootstrap` dựng `BillingSettings` một lần rồi truyền giá trị cho adapter; `domain` và `application` nhận giá trị qua constructor, không đọc cấu hình.
- [Exception theo key](cross-cutting/exceptions-i18n.md): enum key của BC ở `domain/exceptions.py`, `DomainError` ở `shared/`; `error_handler.py` và catalog `vi.json`/`en.json` cùng ở `infrastructure/inbound/web/` (`i18n/`), mặc định `vi`.
- [Bố trí test](cross-cutting/test-layout.md): unit ở `tests/unit/billing/<tầng>/` với marker `unit`; adapter persistence và test `create_app` ở `tests/integration/billing/infrastructure/outbound/persistence/` và `bootstrap/` với marker `integration`.

## Implementation

Khi hiện thực (aggregate, domain service, specification, application service, adapter, container), giữ các điểm map ở biên để lõi luôn sạch, DTO/hạ tầng không rò vào trong:

| Ranh giới | Map ở | Quy tắc |
|-----------|-------|---------|
| DTO web ↔ command/VO | `router.py` gọi hàm trong `web/mapper.py` (inbound adapter) | `web/mapper.py` khai báo `to_command`/`to_response`: map `IssueInvoiceRequest` (Pydantic) ↔ `IssueInvoiceCommand` (VO domain); `router.py` chỉ gọi, không tự map, không nhét logic. |
| Message broker ↔ command | `inbound/messaging/payment_received_consumer.py` gọi `messaging/mapper.py` | `to_command` map message (dict/event schema) thành command rồi gọi `IssueInvoiceService`; consumer không gọi adapter ra (contract `inbound-khong-goi-outbound`). |
| Aggregate ↔ SQLAlchemy row | `adapter.py` gọi `persistence/mapper.py` (`to_row`/`to_domain`) | `InvoiceRow` **riêng** khỏi aggregate `Invoice`; hàm thuần `to_row`/`to_domain` trong `persistence/mapper.py`, không codegen. Aggregate KHÔNG kế thừa `Base`. |
| Outbox ↔ event ra broker | `outbound/messaging/outbox/outbox_relay.py` đọc `outbox_model.py` | Ghi `OutboxRow` cùng transaction lệnh ghi; relay đọc và đẩy qua `publisher_adapter.py` (at-least-once, consumer idempotent) — tránh dual-write. |
| Domain event → event bus | `publisher.py` (`DomainEventPublisher`) | Adapter dịch domain event sang cơ chế bus thật; lõi không biết hạ tầng. |
| DTO service thanh toán ngoài ↔ VO domain | `infrastructure/outbound/payment/http_adapter.py` (`HttpPaymentAdapter`) = **Anti-Corruption Layer** (hand-written, không tách mapper riêng) | Hiện thực `PaymentGateway`; **map tay** DTO ngoài ↔ VO domain — ACL dịch ngữ nghĩa giữa hai model (model hệ ngoài ↔ model của bạn), bảo vệ lõi khỏi khái niệm "lạ"; DTO của payment service không lọt vào lõi. |

**Ranh giới transaction đặt ở use case, không ở adapter.** Python không có `@Transactional`; đừng để mỗi adapter tự `commit`. Mở/commit một **Unit of Work** (session SQLAlchemy) bao trọn use case — ví dụ một dependency của `router.py` mở session, `IssueInvoiceService` chạy trong đó, commit/rollback ở cuối; hoặc khai báo một `TransactionPort`/context-manager ở `application`, hiện thực ở `infrastructure`. [Inference] Use case ghi nhiều adapter mà mỗi adapter tự commit sẽ mất nguyên tử; adapter lưu của khung đã chạy tự `commit` là bản tối giản, ranh giới transaction chưa được kiểm. Theo quy tắc DDD **một transaction sửa một aggregate** (Vernon) — nhiều aggregate thì dùng eventual consistency.

Domain event: aggregate `Invoice` ghi event nội bộ (`pull_events()`); `IssueInvoiceService` **phát sau khi lưu, TRONG cùng transaction** qua `DomainEventPublisher`, không phát trong aggregate. Phát ra bus **ngoài** sau khi commit là **dual-write** (lưu xong nhưng phát lỗi → mất event); muốn phát ra ngoài đáng tin cậy thì dùng **transactional outbox**.

## Standards

- **Dependency Rule:** phụ thuộc chỉ trỏ vào trong; `domain` **không** `import fastapi`/`sqlalchemy` — `lint-imports` fail build nếu vi phạm; `application` không import chúng là quy ước giữ bằng review.
- **Repository `Protocol`:** danh từ aggregate + `Repository` (`InvoiceRepository`), đặt ở `domain/repository/`.
- **Domain service:** năng lực + `Service` (`PricingService`); **application service:** use case + `Service` (`IssueInvoiceService`); **command:** use case + `Command` (`IssueInvoiceCommand`).
- **Specification:** điều kiện + `Spec` (`HighValueInvoiceSpec`) với `is_satisfied_by(...)`.
- **Gateway (application):** vai trò + `Gateway` (`NotificationGateway`) / `DomainEventPublisher`; **adapter:** công nghệ/ngữ cảnh + vai trò (`SqlAlchemyInvoiceRepository`, `LogNotificationAdapter`) — "structural-implements" Protocol, không cần kế thừa.
- **Package theo tầng:** `domain/` (lõi), `application/` (điều phối), `infrastructure/inbound|outbound|config` (adapter và cấu hình), `bootstrap/` (wiring), `shared/` (tuỳ chọn, ở đáy).
- **P5–P8 (Python):** consumer ở `infrastructure/inbound/messaging/` (`*_consumer.py` + `mapper.py`), scheduler ở `infrastructure/inbound/scheduler/` (`*_scheduler.py`), đều gọi use case qua `application`; outbox `outbox_model.py`/`outbox_relay.py` ở `infrastructure/outbound/messaging/outbox/`; exception tầng application ở `application/exceptions.py` (kế thừa `DomainError`, key ở `domain/exceptions.py`); policy ở `application/policy/` (dataclass frozen, không đọc env); `Page` đi kèm `InvoiceRepository` ở `domain/repository/invoice_repository.py`; kiểu `*Command`/`*Query` ở `application/commands/` và `application/queries/`.
- **P6–P7:** migration bằng Alembic (`alembic.ini`, `migrations/env.py` import `Base.metadata` từ `persistence/models.py`, `migrations/versions/`); event contract là tài liệu/schema ở `docs/contracts/` (`topics.md`, `asyncapi.yaml`, `events/*.schema.json`), không import vào `application`/`domain`; map message→command ở `inbound/messaging/mapper.py`.
- **Mapper module:** đặt cạnh adapter dùng nó (`web/mapper.py`, `persistence/mapper.py`), là module **hàm thuần** — `to_command`/`to_response` (DTO ↔ command), `to_row`/`to_domain` (aggregate ↔ row). Không codegen, không dùng thư viện mapping ma thuật.
- **Exception:** lỗi nghiệp vụ kế thừa `DomainError` (`shared/exception.py`), mang key (`BillingErrorKey` ở `domain/exceptions.py`) và tham số, không mang câu chữ; dịch ở `infrastructure/inbound/web/error_handler.py` (`cross-cutting/exceptions-i18n.md`).
- **Cấu hình:** `BillingSettings` ở `infrastructure/config/settings.py`, dựng một lần trong `create_app` (khối ví dụ trên bỏ bước này cho gọn), truyền giá trị cho lõi qua constructor.
- **Test:** `tests/unit` và `tests/integration` phản chiếu `src/billing/`; marker `unit`/`integration` (`cross-cutting/test-layout.md`).
- **Một transaction = một aggregate** (Vernon): mỗi use case ghi một aggregate instance; liên aggregate dùng eventual consistency, không nới transaction.
- **Ranh giới ép bằng import-linter:** bảy contract ở mục import-linter; naming vẫn là quy ước/review.
- Đặt tên theo **Ubiquitous Language** của nghiệp vụ, không theo thuật ngữ kỹ thuật.

## Best Practices

- Giữ `domain`/`application` thuần Python; để `lint-imports` ép ranh giới thay vì dựa vào review (riêng việc `application` không import `fastapi`/`sqlalchemy` vẫn là review).
- Đặt logic liên nhiều đối tượng vào **Domain Service** (`PricingService`); điều kiện nghiệp vụ tái dùng vào **Specification** (`HighValueInvoiceSpec`); invariant/chuyển trạng thái trong aggregate `Invoice`. `IssueInvoiceService` chỉ **điều phối**.
- Khai báo repository `Protocol` ở `domain` để Domain Service dùng được; hiện thực SQLAlchemy ở `infrastructure`.
- Map dữ liệu ở biên: `router.py` gọi `web/mapper.py` để map DTO↔command, `adapter.py` gọi `persistence/mapper.py` để map aggregate↔row — mapper là hàm thuần, không phải class/lib.
- Tham chiếu aggregate khác **bằng ID** (`CustomerId`), không nhúng trực tiếp object.
- Transaction bao quanh **use case** (một Unit of Work/session cho cả use case), không để mỗi adapter tự `commit`; **một transaction sửa một aggregate**.
- Aggregate ghi domain event nội bộ; application service phát **trong cùng transaction**; ra hệ ngoài thì qua **transactional outbox** để tránh dual-write.
- Đọc cấu hình một chỗ (`infrastructure/config/`), dịch key lỗi một chỗ (`error_handler.py`); lõi chỉ ném `DomainError` kèm key.

## Anti-patterns

- `import fastapi` / `import sqlalchemy` trong `domain` (`lint-imports` chặn) hoặc trong `application` (contract không có, chỉ review bắt).
- Nhét quy tắc nghiệp vụ vào `router.py` hoặc `IssueInvoiceService` (phải nằm ở aggregate/domain service/specification).
- Cho aggregate `Invoice` kế thừa `Base` của SQLAlchemy — trộn model nghiệp vụ với model lưu trữ.
- Đặt `InvoiceRepository` `Protocol` ở `application` thay vì `domain` (mất điểm đặc trưng Onion — Domain Service không gọi được).
- Dùng chung một class cho Pydantic DTO, aggregate và SQLAlchemy row (rò rỉ + anemic model).
- Import cụ thể adapter trong lõi thay vì phụ thuộc `Protocol` (phá đảo phụ thuộc).
- Phát domain event ngay trong aggregate thay vì để application service phát sau khi lưu.
- Phát domain event ra bus **ngoài** sau commit mà không có outbox (dual-write → mất event).
- Để mỗi adapter tự `commit` trong use case ghi nhiều adapter → nhiều transaction rời, mất nguyên tử.
- Đặt `mapper.py` ở `domain`/`application` thay vì cạnh adapter trong `infrastructure` (mapper là mối quan tâm BIÊN, không phải lõi).
- Kéo thư viện mapping tự động (vd `automapper`-style) thay cho hàm `to_command`/`to_row` thuần — phá tính zero-magic, khó review diff.
- `domain`/`application` đọc `os.environ` hoặc import `pydantic_settings`; module đơn `config.py` thay cho thư mục `config/`.
- `shared` chứa tên aggregate hay quy tắc nghiệp vụ; lõi ném exception mang câu chữ thay vì key.

## Examples

Luồng `POST /invoices` (phát hành hoá đơn) đi qua cấu trúc:

1. `router.py` (inbound adapter) nhận `IssueInvoiceRequest` (Pydantic DTO), gọi `web/mapper.py.to_command()` để map sang `IssueInvoiceCommand` (dùng VO của domain), rồi gọi `IssueInvoiceService`.
2. `IssueInvoiceService` (application) **điều phối**: dựng `Invoice` (aggregate), gọi `PricingService` cho logic liên đối tượng (vd chiết khấu theo `CustomerTier`), gọi `invoice.issue()`, rồi `InvoiceRepository.save()`, phát domain event qua `DomainEventPublisher` và gọi `NotificationGateway`.
3. Quy tắc nghiệp vụ (invariant, chuyển trạng thái, tính tiền) nằm trong `Invoice`/`Money`/`PricingService`/`HighValueInvoiceSpec` ở **domain** — application service chỉ gọi, không tự quyết.
4. `Protocol` (`InvoiceRepository`, `NotificationGateway`, `DomainEventPublisher`) được nối tới hiện thực thật ở **infrastructure** qua `container.py` ở **bootstrap**.
5. Lỗi nghiệp vụ: `invoice.issue()` ném `InvoiceNotDraftError` (key `billing.invoice.not-draft`); `error_handler.py` dịch ra `vi` hoặc `en` theo `Accept-Language` (mặc định `vi`) và trả `{code, message}`, status 409 là mặc định minh hoạ.

## Checklist

Scaffold coi là đúng khi:

- [ ] `lint-imports` xanh với `onion.importlinter` (đã đổi `myapp` thành `billing`); trên Windows có `PYTHONUTF8=1`.
- [ ] `domain` **không** import `fastapi`/`sqlalchemy`/`pydantic_settings`; `application` không import `fastapi`/`sqlalchemy` (review); `infrastructure/inbound/web` **không** import `infrastructure/outbound/persistence`.
- [ ] Bảng "Chiều phụ thuộc" khớp import thực: `domain` → `shared`; `application` → `domain`; `infrastructure` → `application`; `bootstrap` → mọi tầng; `shared` không import tầng nào.
- [ ] `InvoiceRepository` là `Protocol` trong `domain/repository/` (KHÔNG ở `application`).
- [ ] `PricingService` ở `domain` không import hạ tầng.
- [ ] `IssueInvoiceService` không chứa if/else nghiệp vụ (chỉ điều phối).
- [ ] Adapter map thủ công aggregate ↔ row; aggregate `Invoice` không kế thừa `Base`.
- [ ] `grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config` rỗng; `BillingSettings` chỉ ở `infrastructure/config/`.
- [ ] Transaction/Unit of Work bao trọn use case (không mỗi adapter tự commit); một transaction một aggregate; outbox ghi cùng transaction lệnh ghi và `OutboxRelay` publish sau (không dual-write).
- [ ] `pytest -m unit` xanh **không cần** DB (unit test lõi mock/fake Protocol; consumer/scheduler mock service); adapter persistence, outbox/messaging, migration (`alembic upgrade head`) và `create_app` có integration test (`pytest -m integration`); domain event phát **trong cùng transaction**.
- [ ] `inbound/messaging` và `inbound/scheduler` không import `outbound/*` (`lint-imports` xanh với `inbound-khong-goi-outbound`); exception tầng application kế thừa `DomainError`; `docs/contracts/topics.md` + `events/*.schema.json` khớp message thực; `application/policy/` không đọc env.

## References

- [ARD.md](ARD.md) — Dependency Rule, DDD tactical, checklist review PR (mục 7).
- Ghi **lựa chọn kiến trúc này thành ADR** (theo `docs/decisions/_TEMPLATE.md`) trong `docs/decisions/` — vì sao chọn Onion + DDD cho BC này, phương án đã cân nhắc, hệ quả.
- import-linter — <https://import-linter.readthedocs.io>: fitness function ép chiều import (tương đương ArchUnit; Ford/Parsons/Kua, *Building Evolutionary Architectures*); mẫu contract: [onion.importlinter](../structure/rules/python/onion.importlinter).

## Related

- [java-onion-ddd.template.md](java-onion-ddd.template.md) — cùng kiến trúc Onion + DDD, stack Java (Maven multi-module).
- [python-hexagonal-ddd.template.md](python-hexagonal-ddd.template.md) — biến thể Hexagonal: repository là driven port ở `application`, giao tiếp chỉ qua port.
- [python-hexagonal-cqrs.template.md](python-hexagonal-cqrs.template.md) — thêm CQRS: tách luồng ghi (Command) khỏi đọc (Query).
- [python-clean.template.md](python-clean.template.md) — Clean: bốn vòng `entity`, `usecase`, `adapter`, `framework`, cùng luật phụ thuộc.
- [onion.importlinter](../structure/rules/python/onion.importlinter) — rule import-linter của template này: ba tầng, `shared` ở đáy.
