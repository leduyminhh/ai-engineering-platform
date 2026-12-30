# Template: Python · Hexagonal + DDD

## Summary

Blueprint **cấu trúc** cho một Bounded Context viết bằng Python theo kiến trúc **Hexagonal (Ports & Adapters) + DDD**, tổ chức thành một package `src/<bc>/` gồm ba tầng `domain` → `application` → `infrastructure`, cộng `bootstrap` lắp ráp và `shared` tuỳ chọn ở đáy; ranh giới ép bằng **import-linter (contract khai báo trong file `.importlinter`, mẫu `hexagonal.importlinter`) + `typing.Protocol`** — Python không có compiler cô lập như module Maven, nên ràng buộc là **fail build ở CI** thay cho lỗi biên dịch. File mô tả cây thư mục (gồm `shared`, `config`, catalog `i18n` và thư mục `tests`), vai trò & ranh giới từng package, chiều phụ thuộc, luồng một use case, quy tắc mapping và quy ước đặt tên. Cây thư mục **minh hoạ bằng domain `billing`** (aggregate `Invoice`) cho dễ hình dung — thay bằng domain thật theo bảng đối chiếu ở [Context](#context). **Không chứa code nghiệp vụ** — chỉ là blueprint cấu trúc kèm một khối lắp ráp mẫu để scaffold; code nghiệp vụ viết theo blueprint này.

## Context

- **Stack:** Python 3.11+ · FastAPI · SQLAlchemy 2.0 (async) · Pydantic v2 (+ `pydantic-settings` cho cấu hình). **CHỈ áp dụng stack Python.**
- **Phạm vi file:** chỉ mô tả **CẤU TRÚC**. Quy tắc chung (Dependency Rule, DDD tactical, checklist review) xem [ARD.md](ARD.md); ranh giới ép bằng [hexagonal.importlinter](../structure/rules/python/hexagonal.importlinter); bản Java cùng kiến trúc: [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md).
- **Khi nào dùng:** ứng dụng nghiệp vụ vừa–phức tạp, có (hoặc sẽ có) nhiều kênh vào/ra dùng chung một lõi (REST + worker/queue + CLI + cron). (Mặc định của kit là Onion + DDD; chọn Hexagonal khi số kênh I/O là yếu tố nổi trội.)
- **Đối chiếu domain minh hoạ ↔ vai trò:** cây dùng domain `billing`; cột phải là "chỗ trống" cần thay khi áp cho domain của bạn.

| Vai trò (chỗ trống) | Ý nghĩa | Ví dụ trong cây `billing` |
|---------------------|---------|---------------------------|
| Bounded Context | package gốc `src/<bc>/` | `src/billing/` |
| Aggregate Root | thực thể gốc của cụm nhất quán | `Invoice` |
| Entity con | thực thể nằm trong aggregate | `InvoiceLine` |
| Value Object | giá trị bất biến | `Money`, `TaxRate` |
| Aggregate liên quan | tham chiếu **bằng ID** | `Customer` → `CustomerId` |
| Domain event | biến cố nghiệp vụ | `InvoiceIssuedEvent`, `InvoicePaidEvent` |
| Domain service | logic liên nhiều đối tượng | `PricingService` |
| Use case | một tình huống sử dụng | `IssueInvoice` → `IssueInvoiceUseCase` / `…Command` / `…Service` / `…Request` |
| Hệ thống ngoài | năng lực gọi ra ngoài | `Payment` → `PaymentPort` / `HttpPaymentAdapter` |
| Lớp khởi động | entrypoint FastAPI + wiring | `src/main.py` + `bootstrap/container.py` |
| Tài nguyên URL | danh từ trên REST path | `invoices` |

## Problem

Nghiệp vụ dễ bị buộc chặt vào framework và hạ tầng: logic lẫn trong router FastAPI hay model SQLAlchemy, đổi DB/khung là đụng vào lõi, phải dựng cả app + DB mới test được, và mỗi kênh vào/ra mới lại kéo theo sửa lõi. Python lại **không ép ranh giới ở mức biên dịch**, nên rất dễ vô tình `import fastapi` ngay trong lõi mà không ai chặn. Cần tách **lõi nghiệp vụ** khỏi **chi tiết kỹ thuật** sao cho ranh giới không thể vô tình phá vỡ.

## Solution

Hexagonal + DDD: lõi (`domain` + `application`) là Python thuần, giao tiếp với thế giới **chỉ qua port** khai báo bằng `typing.Protocol`; mọi chi tiết kỹ thuật nằm ở `infrastructure` dưới dạng adapter "structural-implements" port. `domain` **không import `fastapi`/`sqlalchemy`**: lõi phải chạy được mà không cần dựng framework. Vì không có compiler cô lập như module Maven, **Dependency Rule ép tự động bằng [import-linter](https://import-linter.readthedocs.io/)** (contract khai báo trong `.importlinter`, chạy `lint-imports` ở CI) — vi phạm là fail build. DDD tactical (aggregate, value object, domain event, domain service) giữ quy tắc nghiệp vụ nằm trong lõi.

## Architecture

### Cây thư mục

Cây dưới minh hoạ domain `billing` (aggregate `Invoice`) — một Bounded Context là **một package Python** `src/billing/`, các tầng là **package con** chứ không phải module Maven (không có prefix `billing-`). Mọi thư mục dưới `src/billing/` là package có `__init__.py` (bỏ khỏi cây cho gọn). Ở **package lá** chỉ nêu **các file tượng trưng của luồng phát hành hoá đơn**; chú thích `+ …` báo còn file cùng loại — điều quan trọng là **cây package**, không phải liệt kê hết file.

<!-- block:HEXAGONAL-TREE -->
```
.                                                         # gốc project Python
├── pyproject.toml                                        # marker pytest unit/integration (cross-cutting/test-layout.md)
├── .importlinter                                         # chép từ hexagonal.importlinter, đổi myapp thành billing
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
│       ├── domain/                                       # LÕI nghiệp vụ — thuần Python, KHÔNG fastapi/sqlalchemy
│       │   ├── model/
│       │   │   ├── invoice/                              #   gói theo AGGREGATE
│       │   │   │   ├── invoice.py                        #     AGGREGATE ROOT (+ invoice_line.py, invoice_status.py)
│       │   │   │   └── vo/
│       │   │   │       └── money.py                      #     VALUE OBJECT (+ invoice_id.py, tax_rate.py)
│       │   │   └── customer/
│       │   │       └── customer_id.py                    #   tham chiếu aggregate khác BẰNG ID
│       │   ├── events.py                                 #   domain event: InvoiceIssuedEvent (+ DomainEvent nền)
│       │   ├── services.py                               #   DOMAIN SERVICE — PricingService (logic liên nhiều đối tượng)
│       │   └── exceptions.py                             #   BillingErrorKey (Enum key) + InvoiceNotDraftError (kế thừa DomainError)
│       │
│       ├── application/                                  # điều phối use case — thuần Python
│       │   ├── ports/
│       │   │   ├── inbound.py                            #   DRIVING port (Protocol): IssueInvoiceUseCase (+ IssueInvoiceCommand, *Query, *Result)
│       │   │   └── outbound.py                           #   DRIVEN port (Protocol): SaveInvoicePort + Page (+ NotificationPort, PaymentPort)
│       │   ├── exceptions.py                             #   P8: InvoiceNotFoundError(DomainError), key ở domain/exceptions.py
│       │   ├── policy/
│       │   │   └── dunning_policy.py                     #   P8: dataclass frozen, dựng từ BillingSettings ở container
│       │   └── services/
│       │       └── issue_invoice.py                      #   IssueInvoiceService — điều phối; KHÔNG chứa nghiệp vụ
│       │
│       ├── infrastructure/                               # adapter hiện thực port — nơi DUY NHẤT có fastapi/sqlalchemy/mạng
│       │   ├── inbound/
│       │   │   ├── messaging/                            #     P5: consumer nhận event broker (không gọi adapter ra)
│       │   │   │   ├── payment_received_consumer.py      #       gọi IssueInvoiceUseCase qua application
│       │   │   │   └── mapper.py                         #       to_command: message → command
│       │   │   ├── scheduler/                            #     P5: scheduler gọi use case theo lịch
│       │   │   │   └── overdue_invoice_scheduler.py      #       KHÁC OutboxRelay (scheduler kỹ thuật của adapter ra)
│       │   │   └── web/                                  #   driving adapter (REST)
│       │   │       ├── router.py                         #     FastAPI — gọi mapper.py để map DTO ↔ command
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
│       │   │   ├── persistence/                          #   driven adapter (SQLAlchemy)
│       │   │   │   ├── adapter.py                        #     SqlAlchemyInvoiceRepository -> SaveInvoicePort
│       │   │   │   ├── models.py                         #     InvoiceRow (SQLAlchemy) — RIÊNG khỏi aggregate
│       │   │   │   └── mapper.py                         #     hàm to_row/to_domain (aggregate ↔ InvoiceRow) — HAND-WRITTEN
│       │   │   ├── notification/
│       │   │   │   └── log_adapter.py                    #     LogNotificationAdapter -> NotificationPort
│       │   │   └── payment/                              #   HTTP client = Anti-Corruption Layer
│       │   │       └── http_adapter.py                   #     HttpPaymentAdapter -> PaymentPort
│       │   └── config/
│       │       └── settings.py                           #   BillingSettings (pydantic-settings) — đọc biến môi trường
│       │
│       ├── bootstrap/                                    # wiring — nơi DUY NHẤT "thấy" cả lõi lẫn adapter
│       │   └── container.py                              #   create_app: nối port -> service, đăng ký router và handler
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
    │       │   └── test_issue_invoice.py                 #   mock/fake port
    │       ├── contract/
    │       │   └── test_invoice_issued_schema.py         #   P7: contract test schema docs/contracts/events (marker unit)
    │       └── infrastructure/
    │           ├── inbound/
    │           │   ├── messaging/
    │           │   │   └── test_payment_received_consumer.py   # P5: consumer (marker unit, mock use case)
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

> **Ánh xạ về `api → service → repository` (Layered thường) cho ai quen 3 tầng:** `infrastructure/inbound/web` = tầng `api/`; `application/services` = tầng `service/`; `infrastructure/outbound/persistence` = tầng `repository/`. Hexagonal thêm `domain/` (lõi thuần) và tách `ports/` để đảo phụ thuộc. Router của BC được đăng ký trong `create_app` ở `bootstrap/container.py`; `src/main.py` chỉ gọi nó.

### Vai trò & ranh giới các package

Ba tầng `domain`, `application`, `infrastructure`, cộng `bootstrap` lắp ráp và `shared` tuỳ chọn ở đáy, mỗi package một trách nhiệm; **ranh giới do import-linter ép** (không khai báo được phụ thuộc trỏ ra ngoài — vi phạm là fail build ở CI).

- **`domain`** — LÕI nghiệp vụ: aggregate (`Invoice`), value object (`Money`), domain event, domain service (`PricingService`), enum key của lỗi nghiệp vụ (`BillingErrorKey`). **Thuần Python, KHÔNG `import fastapi`/`sqlalchemy`.** Tầng trong cùng, không biết gì về hạ tầng; phụ thuộc duy nhất là `shared` (nếu có).
- **`application`** — điều phối use case (`IssueInvoiceService`) + **khai báo port** bằng `Protocol` (`ports/inbound.py`: `IssueInvoiceUseCase`, `*Command`/`*Query`/`*Result`; `ports/outbound.py`: `SaveInvoicePort`, `Page`), exception tầng application kế thừa `DomainError` (`exceptions.py`, key ở `domain/exceptions.py`) và policy thuần giá trị (`policy/dunning_policy.py`, dựng từ `BillingSettings` ở container). Không chứa quy tắc nghiệp vụ (ở `domain`), không chứa chi tiết hạ tầng (ở `infrastructure`). Vẫn thuần Python.
- **`infrastructure`** — **adapter hiện thực port**: router FastAPI (driving), consumer/scheduler không phải web (`inbound/messaging/`, `inbound/scheduler/` — chỉ gọi use case qua `application`, KHÔNG gọi adapter ra), SQLAlchemy repo / HTTP client / messaging + outbox (`outbound/messaging/`, `outbound/messaging/outbox/`), cấu hình `BaseSettings` (`config/`). Nơi duy nhất được đụng FastAPI, SQLAlchemy, mạng. Map DTO/row/message ↔ kiểu của lõi qua **mapper module hand-written** (`web/mapper.py`, `persistence/mapper.py`, `messaging/mapper.py`) đặt cạnh adapter dùng nó — không đặt ở `domain`/`application`, để adapter luôn thin. `error_handler.py` và catalog `i18n/` của web adapter là nơi duy nhất dịch key lỗi ra câu.
- **`bootstrap`** — `container.py` lắp ráp port → service qua `Depends`, đăng ký router và handler, dựng `BillingSettings` một lần. **Package duy nhất "thấy" cả lõi lẫn adapter**; giữ framework và wiring ra khỏi lõi. Không nằm trong contract `layers`.
- **`shared`** (tuỳ chọn) — `DomainError` và util thuần. Không tên nghiệp vụ, không framework (`cross-cutting/shared-module.md`).

### Chiều phụ thuộc

Không có module Maven để trình biên dịch cô lập; thay vào đó **contract import-linter trong `.importlinter`** đóng vai "bảng dependency" — phụ thuộc chỉ trỏ **vào trong**, về phía `domain`, với `shared` ở đáy. Đảo phụ thuộc bằng `typing.Protocol`: lõi khai báo port, adapter ở ngoài "structural-implements" mà không import ngược vào lõi. Contract `hexagonal-layers` ép chiều mũi tên (xem [Ép ranh giới bằng import-linter](#ép-ranh-giới-bằng-import-linter)):

<!-- block:HEXAGONAL-DEPS -->
| Tầng | Được phụ thuộc |
|------|----------------|
| `shared` | thư viện chuẩn; không phụ thuộc tầng nào, không `fastapi`, không `sqlalchemy` |
| `domain` | `shared`, thư viện chuẩn (`dataclasses`, `decimal`); không `fastapi`, không `sqlalchemy` |
| `application` | `domain`, `shared`, `typing.Protocol`, `dataclasses`; không import tầng ngoài; `fastapi`, `sqlalchemy` cấm theo quy ước giữ bằng review, contract chưa ép |
| `infrastructure` | `application`, `domain`, `shared`; `fastapi`, `pydantic`, `sqlalchemy`; `pydantic_settings` chỉ ở thư mục `config` |
| `bootstrap` | `infrastructure`, `application`, `domain`, `shared` (điểm lắp ráp); nằm ngoài contract `layers` nên không bị xét |

- `domain` và `application` không import `infrastructure`; `shared` không import tầng nghiệp vụ nào. Vi phạm là **fail `lint-imports`**.
- `infrastructure/inbound/web` và `infrastructure/outbound/persistence` không import nhau: `layers` coi cả `infrastructure` là một tầng nên contract `independence` ép riêng. Các cặp còn lại của `inbound` và `outbound` (ví dụ `web` và `payment`) chỉ giữ bằng review.
- `infrastructure/inbound/messaging`, `infrastructure/inbound/scheduler` không import `infrastructure/outbound/*`: contract `inbound-khong-goi-outbound` (`forbidden`) ép thay vì review; `layers` không tách được inbound với outbound.
- Contract `layers` cho phép tầng trên import **mọi** tầng dưới, không chỉ tầng liền kề; bảng nêu chỗ thực dùng. `shared` ở đáy là layer tuỳ chọn: project không có package này thì bỏ khỏi `layers` và xoá contract `shared-doc-lap`.
- `alembic.ini`, `migrations/`, `docs/contracts/` nằm ngoài package `billing` nên không thuộc contract `layers`; `migrations/env.py` import `Base.metadata` từ `infrastructure/outbound/persistence/models.py`, lõi không import `migrations/`. Outbox (`outbox_model.py`, `outbox_relay.py`) là adapter ra: ghi cùng transaction lệnh ghi, `OutboxRelay` publish sau — khác `inbound/scheduler` (gọi use case).

### Port — driving vs driven

Điểm đặc trưng của Hexagonal: lõi giao tiếp với thế giới **chỉ qua port** (`Protocol`), mỗi port có một hay nhiều adapter "structural-implements".

| Loại port | Vị trí khai báo | Adapter hiện thực | Ví dụ (`billing`) |
|-----------|-----------------|-------------------|-------------------|
| **Driving / primary** — thế giới gọi *vào* lõi | `application/ports/inbound.py` | `infrastructure/inbound/*` | `IssueInvoiceUseCase` ← `router.py` (FastAPI). Thêm CLI/worker = thêm adapter, port không đổi. |
| **Driven / secondary** — lõi gọi *ra* ngoài | `application/ports/outbound.py` | `infrastructure/outbound/*` | `SaveInvoicePort` ← `SqlAlchemyInvoiceRepository`; `PaymentPort` ← `HttpPaymentAdapter` (HTTP). Đổi DB/HTTP chỉ đổi adapter. |

Thêm một kênh vào/ra mới = thêm **một adapter** (và nếu là năng lực mới ra ngoài thì thêm một driven port). Lõi (`domain` + `application`) **không đổi**.

> **Port thuộc package nào là quy ước của kit, không phải luật.** Cockburn (Hexagonal) chỉ yêu cầu "giao tiếp qua port, phụ thuộc trỏ vào lõi"; đặt driven port ở `application/ports/outbound.py` (như file này) hay ở `domain` (như bản Onion) đều hợp lệ. Chọn một và giữ nhất quán.

### Lắp ráp ở bootstrap

<!-- block:HEXAGONAL-WIRING -->
```python
# bootstrap/container.py — điểm duy nhất import cả adapter lẫn service
def create_app(session_factory: Callable[[], Session]) -> FastAPI:
    def make_issue_invoice() -> IssueInvoiceUseCase:
        return IssueInvoiceService(SqlAlchemyInvoiceRepository(session_factory()), LogNotificationAdapter())

    app = FastAPI()
    app.include_router(build_router(make_issue_invoice))
    app.add_exception_handler(DomainError, on_domain_error)
    return app
```

Đã chạy một lần trên một khung tối thiểu dựng riêng, không đi kèm plugin nên người đọc không tái lập được từ template (FastAPI `TestClient`, SQLAlchemy với SQLite trong bộ nhớ, session đồng bộ): `POST /invoices` trả response và dòng được lưu; `DomainError` ra `409` với câu `vi` hoặc `en` theo `Accept-Language`; luồng của khung không gọi `PaymentPort` (`HttpPaymentAdapter` chỉ có unit test bằng `httpx.MockTransport`). Khối lắp ráp trên bỏ `PaymentPort` cho gọn; project có thanh toán thêm tham số `HttpPaymentAdapter` vào `IssueInvoiceService` và container nối nó như các adapter khác. `[Unverified]` Chưa chạy `BillingSettings` (máy thử không có `pydantic-settings`), session async, `session_factory` thật trỏ DB server, ranh giới transaction và `uvicorn src.main:app`.

### Ép ranh giới bằng import-linter

Không có compiler ép chiều import; contract của [hexagonal.importlinter](../structure/rules/python/hexagonal.importlinter) chạy bằng `lint-imports` ở CI. Chép file vào `.importlinter`, đổi `myapp` thành `billing` (package gốc dưới `src/`, chạy với `PYTHONPATH=src`). Bảy contract:

| Contract | Chặn gì |
|----------|---------|
| `hexagonal-layers` | `layers`: `infrastructure` > `application` > `domain` > `(shared)`; không chiều ngược; `shared` ở đáy là layer tuỳ chọn |
| `domain-independent` | `domain` không import `infrastructure`, `sqlalchemy`, `fastapi`; `application` không phải nguồn của contract này |
| `loi-khong-biet-kieu-bien` | `domain` và `application` không import `infrastructure.inbound.web`, `infrastructure.outbound.persistence`; trùng một phần `hexagonal-layers`, giữ để lỗi nêu đúng ranh giới |
| `web-khong-goi-persistence` | `independence`: `infrastructure.inbound.web` và `infrastructure.outbound.persistence` không import nhau |
| `inbound-khong-goi-outbound` | `forbidden`: `infrastructure.inbound.messaging`, `infrastructure.inbound.scheduler` không import `infrastructure.outbound` (persistence, messaging, payment) |
| `config-chi-o-config` | `pydantic_settings` và `dotenv` chỉ được import trong `infrastructure/config/` (cần là thư mục, không phải module `config.py`) |
| `shared-doc-lap` | `shared` không import `domain`, `application`, `infrastructure`, `sqlalchemy`, `fastapi` |

- Trên Windows đặt `PYTHONUTF8=1` (PowerShell: `$env:PYTHONUTF8 = "1"`) trước `lint-imports`: file contract có comment tiếng Việt, không có biến này lệnh lỗi `'charmap' codec can't decode`.
- `os.environ` và `os.getenv` import-linter không bắt được. [Inference] Công cụ dựng đồ thị từ câu lệnh import, còn `os.environ` chỉ là truy cập thuộc tính. Kiểm bằng grep, kết quả phải rỗng: `grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config`.
- `application` import `fastapi`/`sqlalchemy` chỉ là quy ước giữ bằng review: `domain-independent` chỉ có `domain` làm nguồn, nên `application` import chúng không đỏ. Đặt tên (`*Port`, `*UseCase`, `*Adapter`) và việc mapper chỉ dịch dữ liệu cũng giữ bằng review.
- `bootstrap` không nằm trong `layers`. Đã chạy trên khung: `domain` import `bootstrap` vẫn đỏ, vì `bootstrap` import `infrastructure` (chuỗi gián tiếp). [Inference] Một `bootstrap` không import `infrastructure` thì import vào nó không bị bắt.
- Đã chạy `lint-imports` 2.13 (Python 3.13) trên khung đúng cây này: exit 0; mỗi vi phạm (`domain` import `application`, `domain` import `sqlalchemy`, `web` import `persistence`, `application` import `pydantic_settings`, `shared` import `domain`) đỏ đúng contract; `application` import `sqlalchemy` vẫn exit 0. `[Unverified]` Chưa chạy trên project thật nhiều package, hay khi contract nằm trong `pyproject.toml` thay vì `.importlinter`.

### Quy ước chung áp vào cây này

Mỗi chủ đề viết một lần ở `cross-cutting/`; dưới đây chỉ nêu chỗ đặt riêng của Hexagonal. Hai file `lombok.md` và `feign-contract.md` chỉ dành cho Java.

- [Mapping](cross-cutting/mapping.md): mapper là module hàm thuần `mapper.py` (khuôn P1) đặt cạnh adapter dùng nó, ở `infrastructure/inbound/web/` và `infrastructure/outbound/persistence/`; ACL của `payment` viết tay, không tách mapper riêng.
- [Shared](cross-cutting/shared-module.md): package `shared` ở đáy contract `hexagonal-layers`; `domain` import được nó (nơi `DomainError` sống), `shared` không import tầng nào và không `fastapi`/`sqlalchemy` (contract `shared-doc-lap`).
- [Cấu hình](cross-cutting/configuration.md): `pydantic-settings` chỉ trong `infrastructure/config/` (thư mục, không phải `config.py`); `bootstrap` dựng `BillingSettings` một lần rồi truyền giá trị cho adapter; `domain` và `application` nhận giá trị qua constructor, không đọc cấu hình.
- [Exception theo key](cross-cutting/exceptions-i18n.md): enum key của BC ở `domain/exceptions.py`, `DomainError` ở `shared/`; `error_handler.py` và catalog `vi.json`/`en.json` cùng ở `infrastructure/inbound/web/` (`i18n/`), mặc định `vi`.
- [Bố trí test](cross-cutting/test-layout.md): unit ở `tests/unit/billing/<tầng>/` với marker `unit`; adapter persistence và test `create_app` ở `tests/integration/billing/infrastructure/outbound/persistence/` và `bootstrap/` với marker `integration`.

## Implementation

Khi hiện thực (aggregate, port `Protocol`, service, adapter, container), giữ các điểm map ở biên để lõi luôn sạch, DTO/hạ tầng không rò vào trong:

| Ranh giới | Map ở | Quy tắc |
|-----------|-------|---------|
| DTO web ↔ command/VO | `router.py` gọi `web/mapper.py` (driving adapter) | `web/mapper.py` khai báo `to_command`/`to_response`: map `IssueInvoiceRequest` (Pydantic) ↔ `IssueInvoiceCommand` (VO domain); `router.py` chỉ gọi, không tự map, không nhét logic. |
| Message broker ↔ command | `inbound/messaging/payment_received_consumer.py` gọi `messaging/mapper.py` | `to_command` map message (dict/event schema) thành command rồi gọi `IssueInvoiceUseCase`; consumer không gọi adapter ra (contract `inbound-khong-goi-outbound`). |
| Aggregate ↔ SQLAlchemy row | `SqlAlchemyInvoiceRepository` gọi `persistence/mapper.py` (`to_row`/`to_domain`) (driven adapter) | `InvoiceRow` **riêng** khỏi aggregate `Invoice`; hàm thuần `to_row`/`to_domain` trong `persistence/mapper.py`, không codegen. Aggregate KHÔNG kế thừa `Base`. |
| Outbox ↔ event ra broker | `outbound/messaging/outbox/outbox_relay.py` đọc `outbox_model.py` | Ghi `OutboxRow` cùng transaction lệnh ghi; relay đọc và đẩy qua `publisher_adapter.py` (at-least-once, consumer idempotent) — tránh dual-write. |
| DTO service ngoài ↔ VO domain | `infrastructure/outbound/payment/http_adapter.py` (`HttpPaymentAdapter`) = **Anti-Corruption Layer** (hand-written, không tách mapper riêng) | Hiện thực `PaymentPort`; ACL không chỉ đổi tên trường — nó **dịch ngữ nghĩa giữa hai model** (model hệ ngoài ↔ model của bạn), bảo vệ lõi khỏi khái niệm "lạ". DTO của payment service không lọt vào lõi. |

**Ranh giới transaction đặt ở use case, không ở adapter.** Python không có `@Transactional`; đừng để mỗi adapter tự `commit`. Mở/commit một **Unit of Work** (session SQLAlchemy) bao trọn use case — ví dụ một dependency của `router.py` mở session, `IssueInvoiceService` chạy trong đó, commit/rollback ở cuối; hoặc khai báo một `TransactionPort`/context-manager ở `application/ports/outbound.py`, hiện thực ở `infrastructure`. [Inference] Use case ghi nhiều adapter mà mỗi adapter tự commit sẽ mất nguyên tử; adapter lưu của khung đã chạy tự `commit` là bản tối giản, ranh giới transaction chưa được kiểm. Theo quy tắc DDD **một transaction sửa một aggregate** (Vernon) — nhiều aggregate thì dùng eventual consistency.

Domain event: aggregate `Invoice` ghi event nội bộ (`pull_events()`); **adapter/event bus phát sau khi lưu, TRONG cùng transaction** với lệnh ghi, không phát trong lõi. Phát ra bus **ngoài** sau khi commit là **dual-write** (lưu xong nhưng phát lỗi → mất event); muốn phát ra ngoài đáng tin cậy thì dùng **transactional outbox**.

## Standards

- **Dependency Rule ép bằng import-linter (không phải dependency Maven):** contract trong `.importlinter` (bảy contract ở mục [Ép ranh giới bằng import-linter](#ép-ranh-giới-bằng-import-linter)), chạy `lint-imports` ở CI — vi phạm là fail build.
- **Driving port:** tên use case + hậu tố `UseCase` (`IssueInvoiceUseCase`, là `Protocol`); command đi kèm hậu tố `Command` (`IssueInvoiceCommand`).
- **Driven port:** động từ/năng lực + hậu tố `Port` (`SaveInvoicePort`, `NotificationPort`, `PaymentPort`), là `Protocol`.
- **Adapter:** công nghệ/ngữ cảnh + vai trò (`SqlAlchemyInvoiceRepository`, `LogNotificationAdapter`, `HttpPaymentAdapter`) — "structural-implements" port, không cần kế thừa.
- **Package theo chiều port:** `ports/inbound.py` (driving) và `ports/outbound.py` (driven) ở `application`; adapter tương ứng ở `infrastructure/inbound`, `infrastructure/outbound`.
- **P5–P8 (Python):** consumer ở `infrastructure/inbound/messaging/` (`*_consumer.py` + `mapper.py`), scheduler ở `infrastructure/inbound/scheduler/` (`*_scheduler.py`), đều gọi use case qua `application`; outbox `outbox_model.py`/`outbox_relay.py` ở `infrastructure/outbound/messaging/outbox/`; exception tầng application ở `application/exceptions.py` (kế thừa `DomainError`, key ở `domain/exceptions.py`); policy ở `application/policy/` (dataclass frozen, không đọc env); `Page` ở `application/ports/outbound.py`, kiểu `*Command`/`*Query`/`*Result` ở `application/ports/inbound.py`.
- **P6–P7:** migration bằng Alembic (`alembic.ini`, `migrations/env.py` import `Base.metadata` từ `persistence/models.py`, `migrations/versions/`); event contract là tài liệu/schema ở `docs/contracts/` (`topics.md`, `asyncapi.yaml`, `events/*.schema.json`), không import vào `application`/`domain`; map message→command ở `inbound/messaging/mapper.py`.
- **Mapper module:** đặt cạnh adapter dùng nó (`web/mapper.py`, `persistence/mapper.py`), là module **hàm thuần** — `to_command`/`to_response` (DTO ↔ command), `to_row`/`to_domain` (aggregate ↔ row). Không codegen, không dùng thư viện mapping ma thuật.
- **Exception:** lỗi nghiệp vụ kế thừa `DomainError` (`shared/exception.py`), mang key (`BillingErrorKey` ở `domain/exceptions.py`) và tham số, không mang câu chữ; dịch ở `infrastructure/inbound/web/error_handler.py` (`cross-cutting/exceptions-i18n.md`).
- **Cấu hình:** `BillingSettings` ở `infrastructure/config/settings.py`, dựng một lần trong `create_app` (khối ví dụ trên bỏ bước này cho gọn), truyền giá trị cho lõi qua constructor.
- **Test:** `tests/unit` và `tests/integration` phản chiếu `src/billing/`; marker `unit`/`integration` (`cross-cutting/test-layout.md`).
- **Đặt tên file Python `snake_case`, class `PascalCase`:** file `invoice.py`/`issue_invoice.py`/`http_adapter.py`, class `Invoice`/`IssueInvoiceService`/`HttpPaymentAdapter`. Mỗi package có `__init__.py`.
- **Một transaction = một aggregate** (Vernon): mỗi use case ghi một aggregate instance; liên aggregate dùng eventual consistency, không nới transaction.
- Đặt tên theo **Ubiquitous Language** của nghiệp vụ, không theo thuật ngữ kỹ thuật.

## Best Practices

- Giữ `domain`/`application` thuần Python; để `lint-imports` ép ranh giới thay vì dựa vào review (riêng việc `application` không import `fastapi`/`sqlalchemy` vẫn là review).
- Khai báo port bằng `Protocol` để adapter không phải import ngược vào lõi (đảo phụ thuộc).
- Đặt quy tắc nghiệp vụ (invariant, chuyển trạng thái, tính toán) trong aggregate/domain service; `IssueInvoiceService` chỉ **điều phối**.
- Map dữ liệu ở biên: `router.py` gọi `web/mapper.py` để map DTO↔command, adapter gọi `persistence/mapper.py` để map aggregate↔row, ACL map DTO ngoài↔VO — mapper là hàm thuần, không phải class/lib.
- Tham chiếu aggregate khác **bằng ID** (`CustomerId`), không nhúng trực tiếp object.
- Transaction bao quanh **use case** (một Unit of Work/session cho cả use case), không để mỗi adapter tự `commit`; **một transaction sửa một aggregate**.
- Aggregate ghi domain event nội bộ; phát **trong cùng transaction**; ra hệ ngoài thì qua **transactional outbox** để tránh dual-write.
- Thêm kênh vào/ra = thêm **một adapter**; năng lực mới ra ngoài = thêm **một driven port**. Lõi không đổi.
- Đọc cấu hình một chỗ (`infrastructure/config/`), dịch key lỗi một chỗ (`error_handler.py`); lõi chỉ ném `DomainError` kèm key.

## Anti-patterns

- `import fastapi` / `import sqlalchemy` trong `domain` (`lint-imports` chặn) hoặc trong `application` (contract không có, chỉ review bắt).
- Nhét quy tắc nghiệp vụ vào `router.py` hoặc `IssueInvoiceService` (phải nằm ở aggregate/domain service).
- Cho aggregate `Invoice` kế thừa `Base` của SQLAlchemy — trộn model nghiệp vụ với model lưu trữ.
- Dùng chung một class cho Pydantic DTO, aggregate và SQLAlchemy row (rò rỉ + anemic model).
- Để DTO của payment service trôi thẳng vào lõi (thiếu Anti-Corruption Layer).
- Import cụ thể adapter trong lõi thay vì phụ thuộc `Protocol` (phá đảo phụ thuộc).
- Phát domain event ngay trong lõi thay vì để adapter phát sau khi lưu.
- Phát domain event ra bus **ngoài** sau commit mà không có outbox (dual-write → mất event).
- Để mỗi adapter tự `commit` trong use case ghi nhiều adapter → nhiều transaction rời, mất nguyên tử.
- Thêm kênh I/O bằng cách sửa lõi thay vì thêm adapter.
- Đặt `mapper.py` ở `domain`/`application` thay vì cạnh adapter trong `infrastructure` (mapper là mối quan tâm BIÊN, không phải lõi).
- Kéo thư viện mapping tự động (vd `automapper`-style) thay cho hàm `to_command`/`to_row` thuần — phá tính zero-magic, khó review diff.
- `domain`/`application` đọc `os.environ` hoặc import `pydantic_settings`; module đơn `config.py` thay cho thư mục `config/`.
- `shared` chứa tên aggregate hay quy tắc nghiệp vụ; lõi ném exception mang câu chữ thay vì key.

## Examples

Luồng `POST /invoices` (phát hành hoá đơn) đi qua cấu trúc:

1. `router.py` (driving adapter) nhận `IssueInvoiceRequest` (Pydantic DTO), gọi `web/mapper.py.to_command()` để map sang `IssueInvoiceCommand` (dùng VO của domain), rồi gọi `IssueInvoiceUseCase` (lấy qua `Depends`).
2. `IssueInvoiceService` (application) **điều phối**: dựng `Invoice` (aggregate), gọi `PaymentPort` xử lý thanh toán, gọi phương thức nghiệp vụ `invoice.issue()`, rồi `SaveInvoicePort.save()` và `NotificationPort`.
3. Quy tắc nghiệp vụ (invariant, chuyển trạng thái, tính tiền) nằm trong `Invoice`/`Money` ở **domain** — service chỉ gọi, không tự quyết.
4. Các port out được nối tới adapter thật (`SqlAlchemyInvoiceRepository`, `HttpPaymentAdapter`…) qua `container.py` ở **bootstrap**.
5. Lỗi nghiệp vụ: `invoice.issue()` ném `InvoiceNotDraftError` (key `billing.invoice.not-draft`); `error_handler.py` dịch ra `vi` hoặc `en` theo `Accept-Language` (mặc định `vi`) và trả `{code, message}`, status 409 là mặc định minh hoạ.

## Checklist

Scaffold coi là đúng khi:

- [ ] `lint-imports` xanh với `hexagonal.importlinter` (đã đổi `myapp` thành `billing`); trên Windows có `PYTHONUTF8=1`.
- [ ] `domain` **không** import `fastapi`/`sqlalchemy`/`pydantic_settings`; `application` không import `fastapi`/`sqlalchemy` (review); `infrastructure/inbound/web` **không** import `infrastructure/outbound/persistence`.
- [ ] Bảng "Chiều phụ thuộc" khớp import thực: `domain` → `shared`; `application` → `domain`; `infrastructure` → `application`; `bootstrap` → mọi tầng; `shared` không import tầng nào.
- [ ] Port là `Protocol` khai báo ở `application/ports`.
- [ ] Router chỉ map DTO ↔ command, không chứa quy tắc nghiệp vụ.
- [ ] Adapter map thủ công aggregate ↔ row; aggregate `Invoice` không kế thừa `Base`.
- [ ] `grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config` rỗng; `BillingSettings` chỉ ở `infrastructure/config/`.
- [ ] `pytest -m unit` xanh **không cần** DB (unit test lõi mock/fake port; consumer/scheduler mock use case); adapter persistence, outbox/messaging, migration (`alembic upgrade head`) và `create_app` có integration test (`pytest -m integration`).
- [ ] Transaction/Unit of Work bao trọn use case (không mỗi adapter tự commit); một transaction một aggregate; outbox ghi cùng transaction lệnh ghi và `OutboxRelay` publish sau (không dual-write).
- [ ] Mỗi driven port có đúng một điểm hiện thực ở `infrastructure/outbound`; lắp ráp ở `bootstrap`; domain event phát **trong cùng transaction**.
- [ ] `inbound/messaging` và `inbound/scheduler` không import `outbound/*` (`lint-imports` xanh với `inbound-khong-goi-outbound`); exception tầng application kế thừa `DomainError`; `docs/contracts/topics.md` + `events/*.schema.json` khớp message thực; `application/policy/` không đọc env.

## References

- [ARD.md](ARD.md) — Dependency Rule, DDD tactical, checklist review PR (mục 7).
- Ghi **lựa chọn kiến trúc này thành ADR** (theo `docs/decisions/_TEMPLATE.md`) trong `docs/decisions/` — vì sao chọn Hexagonal + DDD cho BC này, phương án đã cân nhắc, hệ quả.
- import-linter — <https://import-linter.readthedocs.io>: fitness function ép chiều import (tương đương ArchUnit; Ford/Parsons/Kua, *Building Evolutionary Architectures*); mẫu contract: [hexagonal.importlinter](../structure/rules/python/hexagonal.importlinter).

## Related

- [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md) — cùng kiến trúc Hexagonal + DDD, stack Java (Maven multi-module).
- [python-onion-ddd.template.md](python-onion-ddd.template.md) — biến thể Onion: repository `Protocol` ở `domain`, tách Domain Service khỏi Application Service.
- [python-hexagonal-cqrs.template.md](python-hexagonal-cqrs.template.md) — thêm CQRS: tách luồng ghi (Command) khỏi đọc (Query).
- [python-clean.template.md](python-clean.template.md) — Clean: bốn vòng `entity`, `usecase`, `adapter`, `framework`, cùng luật phụ thuộc.
- [hexagonal.importlinter](../structure/rules/python/hexagonal.importlinter) — rule import-linter của template này: ba tầng, `shared` ở đáy.
