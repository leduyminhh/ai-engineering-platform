# Template: Python · Hexagonal + CQRS

## Summary

Blueprint **cấu trúc** cho một Bounded Context viết bằng Python theo kiến trúc **Hexagonal + CQRS**, tổ chức thành một package `src/<bc>/` gồm ba tầng `domain` → `application` → `infrastructure`, cộng `bootstrap` lắp ráp và `shared` tuỳ chọn ở đáy; ranh giới ép bằng **import-linter (contract trong file `.importlinter`, mẫu `cqrs.importlinter`) + `typing.Protocol`** (không có compiler như Maven). File mô tả cây thư mục (gồm `shared`, `config`, catalog `i18n` và thư mục `tests`), vai trò & ranh giới từng tầng, chiều phụ thuộc, và điểm cốt lõi của CQRS: **tách luồng GHI (Command) khỏi ĐỌC (Query)** — hai repository port, hai router, hai model. Cây thư mục **minh hoạ bằng domain `billing`** (aggregate `Invoice`) cho dễ hình dung — thay bằng domain thật theo bảng đối chiếu ở [Context](#context). **Không chứa code nghiệp vụ** — chỉ là blueprint cấu trúc kèm một khối lắp ráp mẫu để scaffold; code nghiệp vụ viết theo blueprint này.

## Context

- **Stack:** Python 3.11+ · FastAPI · SQLAlchemy 2.0 (async) · Pydantic v2 (+ `pydantic-settings` cho cấu hình) — khớp skeleton `stack/python/` mà backend-init đã scaffold. **CHỈ áp dụng stack Python.**
- **Phạm vi file:** chỉ mô tả **CẤU TRÚC**. Nền tảng port/adapter + `import-linter` giống [python-hexagonal-ddd.template.md](python-hexagonal-ddd.template.md); quy tắc chung (Dependency Rule, DDD tactical, checklist review) xem [ARD.md](ARD.md); ranh giới ép bằng [cqrs.importlinter](../structure/rules/python/cqrs.importlinter); bản Java cùng kiến trúc: [java-hexagonal-cqrs.template.md](java-hexagonal-cqrs.template.md).
- **Khi nào dùng:** đọc/ghi lệch nặng — read model khác hẳn write model, hoặc cần scale đọc/ghi độc lập.
- **Khi nào KHÔNG:** đọc/ghi cùng shape, tải nhẹ → dùng thẳng [python-hexagonal-ddd.template.md](python-hexagonal-ddd.template.md); CQRS là thừa.
- **Đối chiếu domain minh hoạ ↔ vai trò:** cây dùng domain `billing`; cột phải là "chỗ trống" cần thay khi áp cho domain của bạn.

| Vai trò (chỗ trống) | Ý nghĩa | Ví dụ trong cây `billing` |
|---------------------|---------|---------------------------|
| Bounded Context | package gốc `src/<bc>/` | `src/billing/` |
| Aggregate Root (write model) | thực thể gốc cho luồng GHI | `Invoice` |
| Value Object | giá trị bất biến | `Money` |
| Enum trạng thái | trạng thái của aggregate | `InvoiceStatus` |
| Use case GHI (Command) | tình huống thay đổi trạng thái | `IssueInvoice` → `IssueInvoiceCommand` / `…CommandHandler` |
| Use case ĐỌC (Query) | tình huống truy vấn | `GetInvoiceById` → `GetInvoiceByIdQuery` / `…QueryHandler` |
| Read model (View) | Pydantic phẳng tối ưu đọc, KHÁC write model | `InvoiceView` |
| Write repository (driven port) | ghi qua aggregate | `InvoiceWriteRepository` |
| Read repository (driven port) | đọc trả view | `InvoiceReadRepository` |
| Hệ thống ngoài | năng lực gọi ra ngoài | `Payment` → `PaymentPort` / `HttpPaymentAdapter` |
| Tài nguyên URL | danh từ trên REST path | `invoices` |

## Problem

Khi đọc và ghi lệch nhau nặng — màn hình đọc cần shape phẳng gộp nhiều nguồn, còn ghi cần aggregate đầy đủ invariant — nhét cả hai vào chung một model làm write model phình ra để phục vụ đọc, query kéo cả aggregate nặng chỉ để hiển thị, và không scale đọc/ghi độc lập được. Python lại **không ép ranh giới ở mức biên dịch**, nên rất dễ vô tình `import sqlalchemy` ngay trong `domain` hay để query kéo aggregate vào mà không ai chặn. Cần **tách hẳn hai luồng** nhưng không phá Dependency Rule của Hexagonal.

## Solution

CQRS trên nền Hexagonal: **Command đi qua aggregate, trả id — không trả read data. Query bỏ qua aggregate, đọc read model tối ưu (SQL thuần).** Hai driven port tách riêng khai báo bằng `typing.Protocol` (`InvoiceWriteRepository` nhận aggregate, `InvoiceReadRepository` trả view), hai router, hai adapter — ghi dùng SQLAlchemy ORM, đọc dùng SQLAlchemy Core/`text()` SQL thuần (bỏ qua ORM). Phụ thuộc vẫn **chỉ trỏ vào trong** về phía `domain`; **Dependency Rule và việc `application/command` không import `application/query` ép tự động bằng [import-linter](https://import-linter.readthedocs.io/)** (contract khai báo trong `.importlinter`, chạy `lint-imports` ở CI) — vi phạm là fail build. Việc query không đụng aggregate chỉ là quy ước giữ bằng review, contract chưa ép.

## Architecture

### Cây thư mục

Cây dưới minh hoạ domain `billing` (aggregate `Invoice`) — một Bounded Context là **một package Python** `src/billing/`, các tầng là **package con**. Mọi thư mục dưới `src/billing/` là package có `__init__.py` (bỏ khỏi cây cho gọn), trừ `i18n/` là thư mục chứa catalog JSON. Ở **package lá** chỉ nêu **các file tượng trưng của luồng phát hành và đọc hoá đơn**; chú thích `+ …` báo còn file cùng loại — điều quan trọng là **cây package** và ranh giới GHI/ĐỌC, không phải liệt kê hết file.

<!-- block:CQRS-TREE -->
```
.                                                         # gốc project Python
├── pyproject.toml                                        # marker pytest unit/integration (cross-cutting/test-layout.md)
├── .importlinter                                         # chép từ cqrs.importlinter, đổi myapp thành billing
├── alembic.ini                                           # P6: cấu hình Alembic (script_location = migrations)
├── migrations/                                           # P6: migration schema ở gốc project (ngoài package billing)
│   ├── env.py                                            #   import Base.metadata từ infrastructure/outbound/persistence/write/models.py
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
│       ├── domain/                                       # WRITE MODEL — thuần Python, KHÔNG fastapi/sqlalchemy
│       │   ├── model/
│       │   │   └── invoice/                              #   gói theo AGGREGATE
│       │   │       ├── invoice.py                        #     AGGREGATE ROOT — gọn cho luồng GHI (+ invoice_status.py)
│       │   │       └── vo/
│       │   │           └── money.py                      #     VALUE OBJECT (+ invoice_id.py)
│       │   └── exceptions.py                             #   BillingErrorKey (Enum key) + InvoiceNotDraftError (kế thừa DomainError)
│       │
│       ├── application/                                  # điều phối use case — thuần Python, TÁCH command/query
│       │   ├── command/                                  #   luồng GHI
│       │   │   ├── issue_invoice.py                      #     IssueInvoiceCommand (dataclass)
│       │   │   └── handlers/
│       │   │       └── issue_invoice_handler.py          #     IssueInvoiceCommandHandler — qua aggregate, trả id
│       │   ├── query/                                    #   luồng ĐỌC
│       │   │   ├── get_invoice.py                        #     GetInvoiceByIdQuery + InvoiceView (READ MODEL, Pydantic)
│       │   │   ├── ports.py                              #     InvoiceReadRepository (Protocol) + Page — port ĐỌC, ở phía query
│       │   │   └── handlers/
│       │   │       └── get_invoice_handler.py            #     GetInvoiceByIdQueryHandler — đọc THẲNG, bỏ qua aggregate
│       │   ├── ports/
│       │   │   └── outbound.py                           #   InvoiceWriteRepository (Protocol) + PaymentPort — phía GHI
│       │   ├── exceptions.py                             #   P8: InvoiceNotFoundError(DomainError), key ở domain/exceptions.py
│       │   └── policy/
│       │       └── dunning_policy.py                     #   P8: dataclass frozen, dựng từ BillingSettings ở container
│       │
│       ├── infrastructure/                               # adapter — nơi DUY NHẤT có fastapi/sqlalchemy/mạng
│       │   ├── inbound/
│       │   │   ├── messaging/                            #     P5: consumer nhận event broker (gọi command handler qua application)
│       │   │   │   ├── payment_received_consumer.py      #       gọi IssueInvoiceCommandHandler
│       │   │   │   └── mapper.py                         #       to_command: message → command
│       │   │   ├── scheduler/                            #     P5: scheduler gọi command handler theo lịch
│       │   │   │   └── overdue_invoice_scheduler.py      #       KHÁC OutboxRelay (scheduler kỹ thuật của adapter ra)
│       │   │   └── web/
│       │   │       ├── command_router.py                 #     route GHI (POST) — gọi mapper.py để map DTO -> command
│       │   │       ├── query_router.py                   #     route ĐỌC (GET) — trả InvoiceView
│       │   │       ├── schemas.py                        #     Pydantic request/response DTO (+ …)
│       │   │       ├── mapper.py                         #     hàm to_command/to_response (DTO ghi ↔ command) — HAND-WRITTEN
│       │   │       ├── error_handler.py                  #     nơi duy nhất dịch key lỗi ra câu theo Accept-Language
│       │   │       └── i18n/
│       │   │           ├── vi.json                       #       catalog mặc định
│       │   │           └── en.json
│       │   ├── outbound/
│       │   │   ├── messaging/                            #     P5: publish ra broker + transactional outbox (phía GHI)
│       │   │   │   ├── publisher_adapter.py              #       KafkaPublisherAdapter -> DomainEventPublisher
│       │   │   │   └── outbox/
│       │   │   │       ├── outbox_model.py               #         OutboxRow (SQLAlchemy) — ghi CÙNG transaction lệnh GHI
│       │   │   │       └── outbox_relay.py               #         OutboxRelay @Scheduled publish sau, KHÔNG gọi use case
│       │   │   ├── persistence/
│       │   │   │   ├── write/                            #     ghi qua ORM
│       │   │   │   │   ├── models.py                     #       InvoiceRow (SQLAlchemy ORM) — RIÊNG khỏi aggregate
│       │   │   │   │   ├── mapper.py                     #       hàm to_row/to_domain (aggregate ↔ InvoiceRow) — HAND-WRITTEN
│       │   │   │   │   └── adapter.py                    #       SqlAlchemyInvoiceWriteRepository -> InvoiceWriteRepository
│       │   │   │   └── read/                             #     đọc bằng SQL thuần, bỏ qua ORM
│       │   │   │       ├── queries.py                    #       câu text() SELECT cho read model (+ …)
│       │   │   │       └── adapter.py                    #       SqlInvoiceReadRepository — dựng InvoiceView từ text() NGAY TRONG adapter, KHÔNG có mapper.py
│       │   │   └── payment/                              #     HTTP client ra ngoài
│       │   │       └── http_adapter.py                   #       HttpPaymentAdapter -> PaymentPort
│       │   └── config/
│       │       └── settings.py                           #   BillingSettings (pydantic-settings) — đọc biến môi trường
│       │
│       ├── bootstrap/                                    # wiring — nơi DUY NHẤT "thấy" cả lõi lẫn adapter
│       │   └── container.py                              #   create_app: nối hai handler, đăng ký cả hai router và error handler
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
    │       │   ├── test_issue_invoice_handler.py         #   mock/fake InvoiceWriteRepository
    │       │   └── test_get_invoice_handler.py           #   mock/fake InvoiceReadRepository
    │       ├── contract/
    │       │   └── test_invoice_issued_schema.py         #   P7: contract test schema docs/contracts/events (marker unit)
    │       └── infrastructure/
    │           ├── inbound/
    │           │   ├── messaging/
    │           │   │   └── test_payment_received_consumer.py   # P5: consumer (marker unit, mock handler)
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
            │           ├── test_invoice_write_repository.py   # adapter ghi với DB
            │           ├── test_invoice_read_repository.py    # adapter đọc với DB
            │           └── test_migrations.py            #   P6: alembic upgrade head (marker integration)
            └── bootstrap/
                └── test_app.py                           #   TestClient(app) với wiring thật
```

> **Ghi chú cây:** `i18n/` đặt trong `infrastructure/inbound/web/` cho cùng package với `error_handler.py` đọc nó; vị trí là đề xuất, rule không ép. [Inference] `config/` đặt thẳng dưới `infrastructure/` (không nằm trong `inbound` hay `outbound`) vì cả hai phía cùng dùng; contract `config-chi-o-config` chỉ đòi `pydantic_settings` nằm trong `infrastructure/config/`. Port đọc đặt ở `application/query/ports.py`, port ghi ở `application/ports/outbound.py`: lý do ở mục [Ép ranh giới bằng import-linter](#ép-ranh-giới-bằng-import-linter).

> **Ánh xạ về `api → service → repository` cho ai quen 3 tầng:** hai router (`command_router`/`query_router`) = tầng `api/`; command/query handler = tầng `service/`; hai adapter `write/`+`read/` = tầng `repository/`. CQRS **chẻ mỗi tầng này làm đôi** theo GHI/ĐỌC. Cả hai router được đăng ký trong `create_app` ở `bootstrap/container.py`; `src/main.py` chỉ gọi nó.

### Vai trò & ranh giới từng tầng

Ba tầng `domain`, `application`, `infrastructure`, cộng `bootstrap` lắp ráp và `shared` tuỳ chọn ở đáy. `application` và `infrastructure` **chẻ đôi theo GHI/ĐỌC**; ranh giới không do compiler ép mà do **import-linter + `Protocol`** (fail build ở CI).

- **`domain`** — **write model**: aggregate `Invoice` + VO `Money` cho luồng ghi, enum key của lỗi nghiệp vụ (`BillingErrorKey`). Thuần Python, **KHÔNG `import fastapi`/`sqlalchemy`**. Phụ thuộc duy nhất là `shared` (nếu có). Query **không** dùng model này.
- **`application`** — tách `command/` (`IssueInvoiceCommandHandler` đi qua aggregate, trả id) khỏi `query/` (`GetInvoiceByIdQueryHandler` đọc thẳng read model); **hai `Protocol` port tách riêng**: `InvoiceWriteRepository` ở `ports/outbound.py`, `InvoiceReadRepository` + `Page` ở `query/ports.py`. Read model `InvoiceView` (Pydantic phẳng) đặt ở `query/`, không ở `domain`. Exception tầng application kế thừa `DomainError` ở `exceptions.py` (key ở `domain/exceptions.py`), policy thuần giá trị ở `policy/dunning_policy.py` (dựng từ `BillingSettings` ở container). Thuần Python, trừ read model dùng Pydantic.
- **`infrastructure`** — hai router (`command_router`/`query_router`), consumer/scheduler không phải web (`inbound/messaging/`, `inbound/scheduler/` — chỉ gọi command handler qua `application`, KHÔNG gọi adapter ra) và hai adapter: `write/` dùng SQLAlchemy ORM, `read/` dùng SQLAlchemy Core/`text()` SQL thuần (bỏ qua ORM), messaging + outbox (`outbound/messaging/`, `outbound/messaging/outbox/`), HTTP client `payment/` và cấu hình `BaseSettings` (`config/`). Nơi duy nhất đụng FastAPI/SQLAlchemy/mạng. Map ở biên qua **mapper module hand-written** đặt cạnh adapter: `web/mapper.py` (DTO ghi ↔ command), `messaging/mapper.py` (message → command) và `write/mapper.py` (aggregate ↔ row) — không đặt ở `domain`/`application`. **Read side KHÔNG có mapper riêng**: `read/adapter.py` tự map `text()` row → `InvoiceView` ngay trong adapter, vì đây là luồng đọc phẳng một chiều, tách thêm module là thừa tầng. `error_handler.py` và catalog `i18n/` của web adapter là nơi duy nhất dịch key lỗi ra câu.
- **`bootstrap`** — `container.py` cung cấp riêng hai handler (write/read), đăng ký cả hai router và handler lỗi, dựng `BillingSettings` một lần. **Package duy nhất "thấy" cả lõi lẫn adapter**; không nằm trong contract `layers`.
- **`shared`** (tuỳ chọn) — `DomainError` và util thuần. Không tên nghiệp vụ, không framework (`cross-cutting/shared-module.md`).

### Chiều phụ thuộc

Không có compiler như Maven; "bảng dependency" của Python là **contract import-linter trong `.importlinter`** chạy `lint-imports` ở CI — phụ thuộc chỉ trỏ **vào trong**, về phía `domain`, với `shared` ở đáy. Contract `cqrs-layers` ép chiều mũi tên; CQRS thêm contract `command-query-tach-roi` cho ranh giới GHI/ĐỌC (xem [Ép ranh giới bằng import-linter](#ép-ranh-giới-bằng-import-linter)):

<!-- block:CQRS-DEPS -->
| Tầng | Được phụ thuộc |
|------|----------------|
| `shared` | thư viện chuẩn; không phụ thuộc tầng nào, không `fastapi`, không `sqlalchemy` |
| `domain` | `shared`, thư viện chuẩn (`dataclasses`, `decimal`); không `fastapi`, không `sqlalchemy` |
| `application` | `domain`, `shared`, `typing.Protocol`, `dataclasses`, `pydantic` (cho read model `InvoiceView`); không import tầng ngoài; `command` và `query` không import nhau (contract `command-query-tach-roi`); `fastapi`, `sqlalchemy` cấm theo quy ước giữ bằng review, contract chưa ép |
| `infrastructure` | `application`, `domain`, `shared`; `fastapi`, `pydantic`, `sqlalchemy`; `pydantic_settings` chỉ ở thư mục `config` |
| `bootstrap` | `infrastructure`, `application`, `domain`, `shared` (điểm lắp ráp); nằm ngoài contract `layers` nên không bị xét |

- `domain` và `application` không import `infrastructure`; `shared` không import tầng nghiệp vụ nào. Vi phạm là **fail `lint-imports`**.
- `application/command` và `application/query` không import nhau, **kể cả gián tiếp** qua một module thứ ba. Mỗi bên chỉ dùng port của phía mình (`ports/outbound.py` cho ghi, `query/ports.py` cho đọc).
- `application/query` không import `domain.model` (đọc bỏ qua aggregate) là quy ước giữ bằng review: không contract nào ép.
- `infrastructure/inbound/web` và `infrastructure/outbound/persistence` không import nhau: `layers` coi cả `infrastructure` là một tầng nên contract `web-khong-goi-persistence` ép riêng. Các cặp còn lại (ví dụ `web` và `payment`) chỉ giữ bằng review.
- `infrastructure/inbound/messaging`, `infrastructure/inbound/scheduler` không import `infrastructure/outbound/*`: contract `inbound-khong-goi-outbound` (`forbidden`) ép thay vì review.
- Contract `layers` cho phép tầng trên import **mọi** tầng dưới, không chỉ tầng liền kề; bảng nêu chỗ thực dùng. `shared` ở đáy là layer tuỳ chọn: project không có package này thì bỏ khỏi `layers` và xoá contract `shared-doc-lap`.
- `alembic.ini`, `migrations/`, `docs/contracts/` nằm ngoài package `billing` nên không thuộc contract `layers`; `migrations/env.py` import `Base.metadata` từ `infrastructure/outbound/persistence/write/models.py`, lõi không import `migrations/`. Outbox (`outbox_model.py`, `outbox_relay.py`) là adapter ra phía GHI: ghi cùng transaction lệnh ghi, `OutboxRelay` publish sau — khác `inbound/scheduler` (gọi handler).

### Command vs Query

Điểm đặc trưng của CQRS: hai luồng đi hai đường tách hẳn, dùng hai model, hai port, hai adapter.

| Luồng | Đường đi | Model | Điểm mấu chốt |
|-------|----------|-------|---------------|
| **Command (GHI)** | `command_router` → `IssueInvoiceCommandHandler` → aggregate `Invoice` → `InvoiceWriteRepository` (ORM) | Write model (`Invoice`) | Qua aggregate để validate invariant; **trả id, KHÔNG trả read data** |
| **Query (ĐỌC)** | `query_router` → `GetInvoiceByIdQueryHandler` → `InvoiceReadRepository` (`text()` SQL) | Read model (`InvoiceView`) | **Bỏ qua aggregate**; đọc thẳng bằng SQL thuần, trả view phẳng |

Thêm màn hình đọc mới = thêm một `Query` + `QueryHandler` + câu `text()` SQL, **không** đụng aggregate. Thêm hành vi ghi mới = thêm một `Command` + `CommandHandler` đi qua aggregate.

> **Hai mức CQRS + nhất quán:** file này để read/write **chung một DB** (đọc `text()` SQL, ghi qua ORM) nên read model **nhất quán ngay** sau ghi. Nếu sau này tách **read store riêng** (projection cập nhật bất đồng bộ), bạn nhận **eventual consistency** — UI phải chịu được độ trễ, và projection nên nuôi bằng **transactional outbox** (ghi event cùng transaction ghi, relay phát sau; tránh dual-write). CQRS **không bắt buộc** Event Sourcing hay hai DB — đó là các lựa chọn độc lập. Command lý tưởng trả `None` (Young/Dahan); trả `id` là **thoả hiệp thực dụng** đã chọn ở đây.

### Lắp ráp ở bootstrap

<!-- block:CQRS-WIRING -->
```python
# bootstrap/container.py — điểm duy nhất import cả adapter lẫn handler (các dòng import bỏ cho gọn)
def create_app(session_factory: Callable[[], Session]) -> FastAPI:
    def make_command_handler() -> IssueInvoiceCommandHandler:
        return IssueInvoiceCommandHandler(SqlAlchemyInvoiceWriteRepository(session_factory()))

    def make_query_handler() -> GetInvoiceByIdQueryHandler:
        return GetInvoiceByIdQueryHandler(SqlInvoiceReadRepository(session_factory()))

    app = FastAPI()
    app.include_router(build_command_router(make_command_handler))
    app.include_router(build_query_router(make_query_handler))
    app.add_exception_handler(DomainError, on_domain_error)
    return app
```

Đã chạy một lần trên một khung tối thiểu dựng riêng, không đi kèm plugin nên người đọc không tái lập được từ template (FastAPI `TestClient`, SQLAlchemy với SQLite trong bộ nhớ, session đồng bộ): `POST /invoices` trả `201` với `{"id": ...}` và dòng được lưu; `GET /invoices/{id}` trả `InvoiceView` từ `text()` SQL, `404` khi không có; `DomainError` ra `409` với câu `vi` hoặc `en` theo `Accept-Language`; luồng của khung không gọi `PaymentPort` (`HttpPaymentAdapter` chỉ có unit test bằng `httpx.MockTransport`). Khối lắp ráp trên bỏ `PaymentPort` cho gọn; project có thanh toán thêm tham số `HttpPaymentAdapter` vào `IssueInvoiceCommandHandler` và container nối nó như các adapter khác. `[Unverified]` Chưa chạy `BillingSettings` (máy thử không có `pydantic-settings`), session async, `session_factory` thật trỏ DB server, ranh giới transaction và `uvicorn src.main:app`.

### Ép ranh giới bằng import-linter

Không có compiler ép chiều import; contract của [cqrs.importlinter](../structure/rules/python/cqrs.importlinter) chạy bằng `lint-imports` ở CI. Chép file vào `.importlinter`, đổi `myapp` thành `billing` (package gốc dưới `src/`, chạy với `PYTHONPATH=src`). Tám contract:

| Contract | Chặn gì |
|----------|---------|
| `cqrs-layers` | `layers`: `infrastructure` > `application` > `domain` > `(shared)`; không chiều ngược; `shared` ở đáy là layer tuỳ chọn |
| `domain-independent` | `domain` không import `infrastructure`, `sqlalchemy`, `fastapi`; `application` không phải nguồn của contract này |
| `command-query-tach-roi` | `independence`: `application.command` và `application.query` không import nhau, kể cả gián tiếp qua module thứ ba |
| `loi-khong-biet-kieu-bien` | `domain` và `application` không import `infrastructure.inbound.web`, `infrastructure.outbound.persistence`; trùng một phần `cqrs-layers`, giữ để lỗi nêu đúng ranh giới |
| `web-khong-goi-persistence` | `independence`: `infrastructure.inbound.web` và `infrastructure.outbound.persistence` không import nhau |
| `inbound-khong-goi-outbound` | `forbidden`: `infrastructure.inbound.messaging`, `infrastructure.inbound.scheduler` không import `infrastructure.outbound` (persistence, messaging, payment) |
| `config-chi-o-config` | `pydantic_settings` và `dotenv` chỉ được import trong `infrastructure/config/` (cần là thư mục, không phải module `config.py`) |
| `shared-doc-lap` | `shared` không import `domain`, `application`, `infrastructure`, `sqlalchemy`, `fastapi` |

- Trên Windows đặt `PYTHONUTF8=1` (PowerShell: `$env:PYTHONUTF8 = "1"`) trước `lint-imports`: file contract có comment tiếng Việt, không có biến này lệnh lỗi `'charmap' codec can't decode`.
- Port đọc ở `application/query/ports.py`, không chung `ports/outbound.py`: file `ports/outbound.py` mà khai báo `InvoiceReadRepository` thì phải import `InvoiceView` từ `query`, và command handler import `ports/outbound.py` nên thành chuỗi `command` → `ports/outbound.py` → `query`. Đã chạy trên khung: bố trí đó làm `command-query-tach-roi` đỏ, chuỗi in ra đúng như trên; chuyển port đọc sang `query/ports.py` thì xanh.
- `os.environ` và `os.getenv` import-linter không bắt được. [Inference] Công cụ dựng đồ thị từ câu lệnh import, còn `os.environ` chỉ là truy cập thuộc tính. Kiểm bằng grep, kết quả phải rỗng: `grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config`.
- `application` import `fastapi`/`sqlalchemy` chỉ là quy ước giữ bằng review: `domain-independent` chỉ có `domain` làm nguồn, nên `application` import chúng không đỏ. `query` import `domain.model` cũng không có contract nào chặn. Đặt tên (`*Repository`, `*Handler`) và việc mapper chỉ dịch dữ liệu cũng giữ bằng review.
- `bootstrap` không nằm trong `layers`. Đã chạy trên khung: `domain` import `bootstrap` vẫn đỏ, vì `bootstrap` import `infrastructure` (chuỗi gián tiếp). [Inference] Một `bootstrap` không import `infrastructure` thì import vào nó không bị bắt.
- Đã chạy `lint-imports` 2.13 (Python 3.13) trên khung đúng cây này: exit 0, tám contract kept; mỗi vi phạm (`domain` import `application`, `domain` import `sqlalchemy`, `command` import `query`, `query` import `command`, `web` import `persistence`, `application` import `pydantic_settings`, `shared` import `domain`) đỏ đúng contract; `application` import `sqlalchemy` vẫn exit 0. Đã chạy trên khung: `query` import `domain.model` vẫn exit 0, nên quy ước đó chỉ giữ bằng review. `[Unverified]` Chưa chạy trên project thật nhiều package, hay khi contract nằm trong `pyproject.toml` thay vì `.importlinter`.

### Quy ước chung áp vào cây này

Mỗi chủ đề viết một lần ở `cross-cutting/`; dưới đây chỉ nêu chỗ đặt riêng của Hexagonal + CQRS. Hai file `lombok.md` và `feign-contract.md` chỉ dành cho Java.

- [Mapping](cross-cutting/mapping.md): phía ghi dùng module hàm thuần `mapper.py` (khuôn P1) cạnh adapter dùng nó, ở `infrastructure/inbound/web/` và `infrastructure/outbound/persistence/write/`; phía đọc dựng `InvoiceView` từ dòng `text()` ngay trong `read/adapter.py`, không có `mapper.py`; ACL của `payment` viết tay, không tách mapper riêng.
- [Shared](cross-cutting/shared-module.md): package `shared` ở đáy contract `cqrs-layers`; `domain` import được nó (nơi `DomainError` sống), `shared` không import tầng nào và không `fastapi`/`sqlalchemy` (contract `shared-doc-lap`).
- [Cấu hình](cross-cutting/configuration.md): `pydantic-settings` chỉ trong `infrastructure/config/` (thư mục, không phải `config.py`); `bootstrap` dựng `BillingSettings` một lần rồi truyền giá trị cho adapter; `domain` và `application` nhận giá trị qua constructor, không đọc cấu hình.
- [Exception theo key](cross-cutting/exceptions-i18n.md): enum key của BC ở `domain/exceptions.py`, `DomainError` ở `shared/`; `error_handler.py` và catalog `vi.json`/`en.json` cùng ở `infrastructure/inbound/web/` (`i18n/`), mặc định `vi`.
- [Bố trí test](cross-cutting/test-layout.md): unit ở `tests/unit/billing/<tầng>/` với marker `unit`; adapter persistence (cả `write/` và `read/`) và test `create_app` ở `tests/integration/billing/infrastructure/outbound/persistence/` và `bootstrap/` với marker `integration`.

## Implementation

Khi hiện thực (aggregate, command/query handler, port `Protocol`, hai adapter, container), giữ ranh giới GHI/ĐỌC và các điểm map ở biên:

| Ranh giới | Map ở | Quy tắc |
|-----------|-------|---------|
| DTO web ↔ command | `command_router.py` gọi `web/mapper.py` | `web/mapper.py` khai báo `to_command`/`to_response`: map `IssueInvoiceRequest` (Pydantic) → `IssueInvoiceCommand`; router chỉ gọi handler và trả `{"id": ...}`; không nhét logic. |
| Message broker ↔ command | `inbound/messaging/payment_received_consumer.py` gọi `messaging/mapper.py` | `to_command` map message (dict/event schema) thành command rồi gọi `IssueInvoiceCommandHandler`; consumer không gọi adapter ra (contract `inbound-khong-goi-outbound`). |
| Aggregate ↔ SQLAlchemy row | `write/adapter.py` gọi `write/mapper.py` (`to_row`/`to_domain`) | `InvoiceRow` **riêng** khỏi aggregate; hàm thuần `to_row`/`to_domain` trong `write/mapper.py`, không codegen; `adapter.py` chỉ gọi mapper rồi ghi qua session. Aggregate KHÔNG kế thừa `Base`. |
| Outbox ↔ event ra broker | `outbound/messaging/outbox/outbox_relay.py` đọc `outbox_model.py` | Ghi `OutboxRow` cùng transaction lệnh GHI; relay đọc và đẩy qua `publisher_adapter.py` (at-least-once, consumer idempotent) — tránh dual-write. |
| Row SQL → read view | `read/adapter.py` (mapping GIỮ TRONG adapter, không tách mapper) | Chạy `text()` SELECT, dựng `InvoiceView` ngay trong `adapter.py`; **không** đụng ORM/aggregate. Đọc là luồng phẳng một chiều nên KHÔNG cần `mapper.py` riêng ở read side. |
| DTO service thanh toán ngoài ↔ VO domain | `infrastructure/outbound/payment/http_adapter.py` (`HttpPaymentAdapter`) = **Anti-Corruption Layer** | Hiện thực `PaymentPort`; **map tay** DTO ngoài ↔ VO domain (không tách mapper riêng, không `mapper.py`) — ACL dịch ngữ nghĩa giữa hai model, DTO của payment service không lọt vào lõi. |

`@Transactional` không có ở Python; đặt ranh giới giao dịch (session `commit`/`rollback`) **ở adapter ghi** hoặc dependency của `command_router`, giữ handler thuần Python. **Cảnh báo điều kiện biên:** cách này chỉ nguyên tử khi command ghi **đúng một** aggregate/adapter — trường hợp mặc định vì quy tắc DDD **một transaction sửa một aggregate** (Vernon). Command chạm nhiều aggregate/adapter thì mở **một Unit of Work (session)** bao trọn handler (dependency của router mở/commit, hoặc `TransactionPort`/context-manager ở `application`), đừng để mỗi adapter tự commit → nhiều transaction rời. [Inference] Adapter ghi của khung đã chạy tự `commit` là bản tối giản; ranh giới transaction chưa được kiểm.

## Standards

- **Dependency Rule ép bằng import-linter (không phải dependency Maven):** contract trong `.importlinter` (tám contract ở mục [Ép ranh giới bằng import-linter](#ép-ranh-giới-bằng-import-linter)), chạy `lint-imports` ở CI — vi phạm là fail build.
- **Command:** use case + `Command` (`IssueInvoiceCommand`, dataclass) + `CommandHandler` (`IssueInvoiceCommandHandler`, trả id) ở `application/command`.
- **Query:** use case + `Query` (`GetInvoiceByIdQuery`) + `QueryHandler` (`GetInvoiceByIdQueryHandler`, trả `InvoiceView`) ở `application/query`.
- **Port tách đôi:** `InvoiceWriteRepository` (nhận aggregate) ở `application/ports/outbound.py` và `InvoiceReadRepository` (trả view) ở `application/query/ports.py`, đều là `Protocol`; `command` và `query` không import nhau nên mỗi phía chỉ dùng port của mình. `Page` ở `application/query/ports.py`.
- **Adapter:** `SqlAlchemyInvoiceWriteRepository` (ORM) và `SqlInvoiceReadRepository` (`text()`/Core), ở `infrastructure/outbound/persistence/{write,read}`.
- **Read model:** `InvoiceView` là Pydantic phẳng ở `application/query`, tách khỏi aggregate `Invoice`.
- **P5–P8 (Python):** consumer ở `infrastructure/inbound/messaging/` (`*_consumer.py` + `mapper.py`), scheduler ở `infrastructure/inbound/scheduler/` (`*_scheduler.py`), đều gọi handler qua `application` (không gọi adapter ra); outbox `outbox_model.py`/`outbox_relay.py` ở `infrastructure/outbound/messaging/outbox/`; exception tầng application ở `application/exceptions.py` (kế thừa `DomainError`); policy ở `application/policy/` (dataclass frozen, không đọc env).
- **P6–P7:** migration bằng Alembic (`alembic.ini`, `migrations/env.py` import `Base.metadata` từ `write/models.py`, `migrations/versions/`); event contract là tài liệu/schema ở `docs/contracts/` (`topics.md`, `asyncapi.yaml`, `events/*.schema.json`), không import vào `application`/`domain`; map message→command ở `inbound/messaging/mapper.py`.
- **Mapper module (WRITE side only):** đặt cạnh adapter dùng nó (`web/mapper.py`, `write/mapper.py`), là module **hàm thuần** — `to_command`/`to_response` (DTO ↔ command), `to_row`/`to_domain` (aggregate ↔ row). Không codegen, không dùng thư viện mapping ma thuật. **Read side không có mapper riêng** — `read/adapter.py` tự map `text()` → `InvoiceView`.
- **Exception:** lỗi nghiệp vụ kế thừa `DomainError` (`shared/exception.py`), mang key (`BillingErrorKey` ở `domain/exceptions.py`) và tham số, không mang câu chữ; dịch ở `infrastructure/inbound/web/error_handler.py` (`cross-cutting/exceptions-i18n.md`).
- **Cấu hình:** `BillingSettings` ở `infrastructure/config/settings.py`, dựng một lần trong `create_app` (khối ví dụ trên bỏ bước này cho gọn), truyền giá trị cho lõi qua constructor.
- **Test:** `tests/unit` và `tests/integration` phản chiếu `src/billing/`; marker `unit`/`integration` (`cross-cutting/test-layout.md`).
- **Một transaction = một aggregate** (Vernon): command mặc định ghi một aggregate instance; nhiều aggregate thì dùng eventual consistency, không nới transaction.
- **Ranh giới ép bằng import-linter:** contract chặn chiều ngược giữa các tầng, `command` ↔ `query` và `web` → `persistence`; `application` import `fastapi`/`sqlalchemy`, `query` import `domain.model` và việc đặt tên là quy ước giữ bằng review.
- Đặt tên theo **Ubiquitous Language** của nghiệp vụ, file `.py` snake_case, không theo thuật ngữ kỹ thuật.

## Best Practices

- Giữ `domain`/`application` thuần Python, handler là plain class, wiring ở `container.py`; để `lint-imports` ép ranh giới thay vì dựa vào review (riêng việc `application` không import `fastapi`/`sqlalchemy` vẫn là review).
- Command **luôn qua aggregate** (để validate invariant) và **chỉ trả id**; không trả read data.
- Query **luôn bỏ qua aggregate**, đọc read model tối ưu bằng `text()`/Core SQL thuần; không import `domain.model` (review bắt, contract chưa ép).
- Khai báo port bằng `Protocol` để adapter không phải import ngược vào lõi (đảo phụ thuộc); port đọc ở `query/ports.py`, port ghi ở `ports/outbound.py`.
- Map dữ liệu WRITE side ở biên: `command_router.py` gọi `web/mapper.py` để map DTO↔command, `write/adapter.py` gọi `write/mapper.py` để map aggregate↔row — mapper là hàm thuần, không phải class/lib. READ side giữ mapping `text()`→`InvoiceView` ngay trong `read/adapter.py`, không tách mapper.
- Read model phẳng, tách hẳn write model — được phép khác cả tên trường lẫn kiểu.
- Transaction bao trọn command **một aggregate** (mặc định); command nhiều aggregate mở một Unit of Work cho cả handler, không mỗi adapter tự commit.
- Tách read store riêng thì chấp nhận **eventual consistency** và nuôi projection bằng **transactional outbox**, không dual-write.
- Đọc cấu hình một chỗ (`infrastructure/config/`), dịch key lỗi một chỗ (`error_handler.py`); lõi chỉ ném `DomainError` kèm key.
- Chỉ dùng CQRS khi đọc/ghi thực sự lệch; cùng shape thì dùng python-hexagonal-ddd.

## Anti-patterns

- `import fastapi` / `import sqlalchemy` trong `domain` (`lint-imports` chặn) hoặc trong `application` (contract không có, chỉ review bắt).
- Command handler trả read data (`InvoiceView`) thay vì id.
- Query handler import/dựng aggregate `Invoice` để đọc (review bắt, contract không có; phải đọc thẳng read model bằng `text()` SQL).
- `command` và `query` import nhau, kể cả gián tiếp qua một file chung như `ports/outbound.py` chứa cả port đọc lẫn port ghi (`command-query-tach-roi` chặn).
- Dùng chung một `Protocol` repository cho cả ghi lẫn đọc (mất điểm tách CQRS).
- Dùng chung một class cho write model, read view (`InvoiceView`) và SQLAlchemy row.
- Cho aggregate `Invoice` kế thừa `Base` của SQLAlchemy — trộn model nghiệp vụ với model lưu trữ.
- Để mỗi adapter tự `commit` trong command ghi **nhiều** aggregate/adapter → nhiều transaction rời, mất nguyên tử.
- Nuôi read store tách rời bằng cách phát event sau commit **không có outbox** (dual-write → projection lệch/mất).
- Áp CQRS khi đọc/ghi cùng shape, tải nhẹ (thừa tầng, tăng chi phí bảo trì).
- Đặt `mapper.py` ở `domain`/`application` thay vì cạnh adapter trong `infrastructure` (mapper là mối quan tâm BIÊN, không phải lõi).
- Kéo thư viện mapping tự động (vd `automapper`-style) thay cho hàm `to_command`/`to_row` thuần — phá tính zero-magic, khó review diff.
- Tách thêm `mapper.py` riêng cho read side (`read/`) — mapping `text()`→`InvoiceView` đã đơn giản, tách thêm là thừa tầng.
- `domain`/`application` đọc `os.environ` hoặc import `pydantic_settings`; module đơn `config.py` thay cho thư mục `config/`.
- `shared` chứa tên aggregate hay quy tắc nghiệp vụ; lõi ném exception mang câu chữ thay vì key.

## Examples

Luồng GHI rồi ĐỌC trên `/invoices` (hai route, hai adapter, hai model):

1. **GHI** — `command_router` nhận `IssueInvoiceRequest`, gọi `web/mapper.py.to_command()` để map sang `IssueInvoiceCommand`, gọi `IssueInvoiceCommandHandler`. Handler dựng `Invoice` (aggregate validate invariant), gọi `invoice.issue()`, `InvoiceWriteRepository.save()`, **trả `id`** (HTTP 201 `{"id": ...}`).
2. **ĐỌC** — `query_router` nhận id, gọi `GetInvoiceByIdQueryHandler`. Handler gọi `InvoiceReadRepository.find_by_id()` — adapter chạy `text()` SQL, trả `InvoiceView` phẳng (hoặc 404).
3. Hai port được nối tới hai adapter thật (`SqlAlchemyInvoiceWriteRepository`, `SqlInvoiceReadRepository`) qua `container.py` ở **bootstrap**.
4. Lỗi nghiệp vụ: `invoice.issue()` ném `InvoiceNotDraftError` (key `billing.invoice.not-draft`); `error_handler.py` dịch ra `vi` hoặc `en` theo `Accept-Language` (mặc định `vi`) và trả `{code, message}`, status 409 là mặc định minh hoạ.

## Checklist

Scaffold coi là đúng khi:

- [ ] `lint-imports` xanh với `cqrs.importlinter` (đã đổi `myapp` thành `billing`); trên Windows có `PYTHONUTF8=1`.
- [ ] `domain` **không** import `fastapi`/`sqlalchemy`/`pydantic_settings`; `application` không import `fastapi`/`sqlalchemy` (review); `command` **không** import `query` và ngược lại, kể cả gián tiếp; `infrastructure/inbound/web` **không** import `infrastructure/outbound/persistence`.
- [ ] Bảng "Chiều phụ thuộc" khớp import thực: `domain` → `shared`; `application` → `domain`; `infrastructure` → `application`; `bootstrap` → mọi tầng; `shared` không import tầng nào.
- [ ] Hai repository port (`InvoiceWriteRepository` ở `ports/outbound.py`, `InvoiceReadRepository` ở `query/ports.py`) là `Protocol` tách riêng, shape khác nhau.
- [ ] Read model (`InvoiceView`) là Pydantic phẳng, khác write model.
- [ ] Query handler **không** import aggregate (review); phía đọc dùng `text()`/Core SQL thuần (bỏ qua ORM) và không có `mapper.py` riêng.
- [ ] Adapter ghi map thủ công aggregate ↔ row; aggregate `Invoice` không kế thừa `Base`.
- [ ] `grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config` rỗng; `BillingSettings` chỉ ở `infrastructure/config/`.
- [ ] Command handler **chỉ trả id**; transaction bao trọn handler (command một aggregate) — nhiều aggregate dùng Unit of Work; outbox ghi cùng transaction lệnh ghi, `OutboxRelay` publish sau (không dual-write).
- [ ] `pytest -m unit` xanh **không cần** DB (unit test handler mock/fake port; consumer/scheduler mock handler); adapter ghi, đọc, outbox/messaging, migration (`alembic upgrade head`) và `create_app` có integration test (`pytest -m integration`).
- [ ] `inbound/messaging` và `inbound/scheduler` không import `outbound/*` (`lint-imports` xanh với `inbound-khong-goi-outbound`); exception tầng application kế thừa `DomainError`; `docs/contracts/topics.md` + `events/*.schema.json` khớp message thực; `application/policy/` không đọc env.

## References

- [ARD.md](ARD.md) — Dependency Rule, DDD tactical, checklist review PR (mục 7).
- Ghi **lựa chọn kiến trúc này thành ADR** (theo `docs/decisions/_TEMPLATE.md`) trong `docs/decisions/` — vì sao chọn CQRS cho BC này (đọc/ghi lệch tới mức nào), phương án đã cân nhắc, hệ quả.
- import-linter — <https://import-linter.readthedocs.io>: fitness function ép chiều import (tương đương ArchUnit; Ford/Parsons/Kua, *Building Evolutionary Architectures*); mẫu contract: [cqrs.importlinter](../structure/rules/python/cqrs.importlinter).

## Related

- [java-hexagonal-cqrs.template.md](java-hexagonal-cqrs.template.md) — cùng kiến trúc Hexagonal + CQRS, stack Java (Maven multi-module).
- [python-hexagonal-ddd.template.md](python-hexagonal-ddd.template.md) — nền tảng Hexagonal + DDD (một model đọc/ghi); dùng khi đọc/ghi cùng shape.
- [python-onion-ddd.template.md](python-onion-ddd.template.md) — biến thể Onion: repository `Protocol` ở `domain`, tách Domain Service khỏi Application Service.
- [python-clean.template.md](python-clean.template.md) — Clean: bốn vòng `entity`, `usecase`, `adapter`, `framework`, cùng luật phụ thuộc.
- [cqrs.importlinter](../structure/rules/python/cqrs.importlinter) — rule import-linter của template này: ba tầng, `shared` ở đáy, `command` tách `query`.
