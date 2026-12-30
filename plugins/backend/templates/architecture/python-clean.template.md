# Template: Python · Clean Architecture

## Summary

Blueprint **cấu trúc** cho một Bounded Context viết bằng Python theo **Clean Architecture** của Robert Martin: bốn vòng `entity` → `usecase` → `adapter` → `framework` trong một package `src/<bc>/`, cộng package `shared` ở đáy và `src/main.py` lắp ráp; ranh giới ép bằng **import-linter** và `typing.Protocol`, không có compiler cô lập như Maven. Các thuật ngữ Input Boundary, Output Boundary, Presenter, ViewModel, Gateway, Main và Plugin theo sách *Clean Architecture* (2017) của Martin là [Unverified]: tác giả template chưa đọc sách, còn bài blog 2012 không dùng phần lớn các từ này (bảng nguồn ở [Context](#context)). Điểm riêng của Clean so với Hexagonal: use case khai báo **Input Boundary** (cửa vào) và **Output Boundary** (cửa trả kết quả), **Presenter** ở vòng adapter dựng **ViewModel**, và lớp lưu trữ gọi là **Gateway**; adapter đặt phẳng theo vai trò (`web`, `persistence`, `messaging`, `scheduler`, `publisher`), kèm P5–P8: consumer/scheduler, outbox, Alembic, event contract, exception/policy và `Page`. Cây thư mục **minh hoạ bằng domain `billing`** (aggregate `Invoice`), thay bằng domain thật theo bảng đối chiếu ở [Context](#context). **Không chứa code nghiệp vụ**: chỉ là blueprint cấu trúc kèm một khối lắp ráp mẫu để scaffold.

## Context

- **Stack:** Python 3.11+ · FastAPI · SQLAlchemy 2.0 · Pydantic v2 (+ `pydantic-settings` cho cấu hình). **CHỈ áp dụng stack Python.**
- **Phạm vi file:** chỉ mô tả **CẤU TRÚC**. Quy tắc chung (Dependency Rule, vai trò tầng, checklist review) xem [ARD.md](ARD.md); ranh giới ép bằng [clean.importlinter](../structure/rules/python/clean.importlinter); bản Java cùng kiến trúc: [java-clean.template.md](java-clean.template.md).
- **Khi nào dùng:** team muốn một khung tổng quát có tầng use case đặt tên rõ và quen thuật ngữ của Martin; use case cần trả kết quả qua một ranh giới đầu ra thay vì trả thẳng giá trị về router.
- **Khi nào KHÔNG:** domain nhiều quy tắc, ít kênh I/O → [python-onion-ddd.template.md](python-onion-ddd.template.md); nhiều kênh vào/ra dùng chung một lõi → [python-hexagonal-ddd.template.md](python-hexagonal-ddd.template.md); đọc/ghi lệch nặng → [python-hexagonal-cqrs.template.md](python-hexagonal-cqrs.template.md) (Clean không có biến thể CQRS riêng).
- **Nguồn và độ tin cậy:**

| Nguồn | Dùng cho | Trạng thái |
|-------|----------|------------|
| Martin, *The Clean Architecture* (blog, 2012) | bốn vòng, Dependency Rule, luồng controller → use case → presenter, DTO qua ranh giới | đã đọc toàn văn; nhãn trong sơ đồ bốn vòng là ảnh nên [Unverified] |
| Percival và Gregory, *Architecture Patterns with Python* (cosmicpython.com) | service layer, repository, `Protocol` cho port, ORM import model chứ không ngược lại | đã đọc lời tựa, chương 2 và 4; chương 5, 6 và 13 chưa đọc nên cách dựng Unit of Work và điểm lắp ráp ở `framework` là [Unverified] |
| Martin, *Clean Architecture* (sách, 2017) | tên Input Boundary, Output Boundary, ViewModel, Gateway, Main, Plugin | [Unverified]: chưa đọc |

- **Đối chiếu domain minh hoạ ↔ vai trò:** cây dùng domain `billing`; cột phải là "chỗ trống" cần thay khi áp cho domain của bạn.

| Vai trò (chỗ trống) | Ý nghĩa | Ví dụ trong cây `billing` |
|---------------------|---------|---------------------------|
| Bounded Context | package gốc `src/<bc>/` | `src/billing/` |
| Entity (aggregate, value object) | quy tắc nghiệp vụ cốt lõi, Python thuần | `Invoice`, `Money` |
| Interactor (use case) | điều phối một tình huống nghiệp vụ | `PlaceInvoiceInteractor` |
| Input Boundary | `Protocol` cửa vào của use case, router gọi | `PlaceInvoiceInputBoundary` |
| Output Boundary + Output Data | `Protocol` cửa ra của use case và dữ liệu đi qua nó | `PlaceInvoiceOutputBoundary`, `PlaceInvoiceOutputData` |
| Gateway | `Protocol` lưu trữ/dịch vụ ngoài, use case khai báo | `InvoiceGateway` |
| Router / Presenter / ViewModel | adapter vào: nhận request, dựng kết quả trình bày | `router.py`, `InvoicePresenter`, `InvoiceViewModel` |
| Gateway implementation | adapter ra, hiện thực Gateway | `SqlAlchemyInvoiceGateway` |
| Điểm lắp ráp | app factory FastAPI | `create_app` |
| Tài nguyên URL | danh từ trên REST path | `invoices` |

## Problem

Khi router, quy tắc nghiệp vụ và SQLAlchemy sống chung một module, đổi database hay đổi giao thức phải sửa cả nghiệp vụ, và test nghiệp vụ phải dựng FastAPI hay mở DB. Layered thường không nói rõ use case nằm ở đâu và ai được biết định dạng của kết quả (JSON, HTML, view). Python lại không ép ranh giới ở mức biên dịch, nên một dòng `import sqlalchemy` lọt vào lõi không ai chặn. Cần một khung tách **quy tắc doanh nghiệp**, **quy tắc của ứng dụng**, **bộ chuyển đổi** và **framework** thành bốn vòng, với luật phụ thuộc duy nhất trỏ vào trong và một công cụ ép luật đó ở CI.

## Solution

Bốn vòng đồng tâm, **phụ thuộc mã nguồn chỉ trỏ vào trong** (Dependency Rule): `framework` → `adapter` → `usecase` → `entity`, cộng `shared` ở đáy mà mọi vòng cùng import được. Use case khai báo cả **cửa vào** (Input Boundary), **cửa ra** (Output Boundary) và **Gateway** bằng `typing.Protocol`; vì `Protocol` nằm ở vòng trong còn bản hiện thực ở vòng ngoài nên luồng điều khiển đi router → use case → presenter vẫn không phá luật phụ thuộc (Dependency Inversion). Bốn vòng và `shared` là package con của `src/<bc>/`; không có compiler như module Maven nên **import-linter** chạy `lint-imports` ở CI để ép chiều import, và vi phạm là fail build.

### Điểm template lệch nguồn

- **Python thực hành không có Presenter và ViewModel.** Percival và Gregory để use case trả giá trị thường và để framework web dựng response. [Inference] Template vẫn thêm Output Boundary dạng `Protocol`, Presenter và ViewModel để cây bốn vòng và từ vựng giống [java-clean.template.md](java-clean.template.md), người chuyển giữa hai stack không học hai bộ tên; đổi lại mỗi use case thêm một `Protocol` và một lời gọi. Với service nhỏ, use case trả giá trị thường vẫn là lựa chọn hợp lệ, khi đó chọn một template Hexagonal.
- **`Protocol` thay cho lớp trừu tượng.** Percival và Gregory nêu cả `abc.ABC` lẫn `Protocol`; template chọn `Protocol` (PEP 544) như các template Python cùng bộ. Lớp hiện thực có thể kế thừa thẳng `Protocol` để type checker kiểm, hoặc chỉ khớp cấu trúc.
- **Một package `adapter` chứa cả web lẫn persistence.** Bài blog 2012 chỉ có một vòng Interface Adapters nên một package bám nguồn sát hơn; hệ quả là `layers` không còn tách web khỏi persistence, contract `web-khong-goi-persistence` ép thay.
- **Tên `<X>Gateway` thay cho `<X>Port`** của các template Hexagonal. [Inference] Giữ hai bộ từ vựng tách nhau để nhận ra kiểu kiến trúc qua tên lớp; không nguồn đã đọc nào quy định.
- **Validate hình dạng request ở `adapter`** (Pydantic schema) cộng bất biến trong `entity`; Command và Output Data của `usecase` là `dataclass`. [Inference] `usecase` không import `pydantic` là quy ước, `clean.importlinter` chưa có contract cho điều này.
- **`framework` giữ cấu hình, kết nối DB và điểm lắp ráp** (`create_app`); `src/main.py` chỉ gọi nó. [Inference] Main theo sách [Unverified] nên cách chia này là đề xuất, không phải tên bắt buộc.

## Architecture

### Cây thư mục

Cây dưới minh hoạ domain `billing`. Mọi thư mục dưới `src/billing/` là package có `__init__.py` (bỏ khỏi cây cho gọn). Ở package lá chỉ nêu **các file tượng trưng của luồng đặt hoá đơn**; phần còn lại của cây là đề xuất. Python không cho `in` làm tên package nên `usecase/port/` dùng `input_boundary.py`, `output_boundary.py`, `gateway.py` thay cho `in/` và `out/` của bản Java. Adapter của Clean đặt phẳng theo vai trò: `adapter/web/`, `adapter/persistence/`, `adapter/messaging/`, `adapter/scheduler/`, `adapter/publisher/`; migration (`alembic.ini`, `migrations/`) và event contract (`docs/contracts/`) nằm ở gốc project, ngoài package `billing`.

<!-- block:CLEAN-TREE -->
```
.                                                         # gốc project Python
├── pyproject.toml                                        # marker pytest unit/integration (cross-cutting/test-layout.md)
├── .importlinter                                         # chép từ clean.importlinter, đổi myapp thành billing
├── alembic.ini                                           # P6: cấu hình Alembic (script_location = migrations)
├── migrations/                                           # P6: migration schema ở gốc project (ngoài package billing)
│   ├── env.py                                            #   import Base.metadata từ adapter/persistence/models.py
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
│   ├── main.py                                           # Main: chỉ `app = create_app(...)` — điểm vào của uvicorn
│   └── billing/                                          # Bounded Context minh hoạ (đổi thành BC của bạn)
│       ├── entity/                                       # VÒNG 1 — Entities: aggregate, value object, Python thuần
│       │   ├── invoice.py                                #   AGGREGATE ROOT (+ InvoiceStatus)
│       │   ├── money.py                                  #   VALUE OBJECT
│       │   └── exception/
│       │       ├── billing_error_key.py                  #   Enum key <bc>.<aggregate>.<lý-do>
│       │       └── invoice_not_draft_error.py            #   lỗi nghiệp vụ, kế thừa DomainError
│       │
│       ├── usecase/                                      # VÒNG 2 — Use Cases: Python thuần, khai báo ranh giới
│       │   ├── command/
│       │   │   └── place_invoice.py                      #   PlaceInvoiceCommand (dataclass) — Input Data
│       │   ├── interactor/
│       │   │   └── place_invoice.py                      #   PlaceInvoiceInteractor: chỉ biết Gateway + Output Boundary
│       │   ├── exception/
│       │   │   └── invoice_not_found_error.py            #   P8: InvoiceNotFoundError(DomainError), key ở entity/exception/
│       │   ├── policy/
│       │   │   └── invoice_issue_policy.py               #   P8: dataclass frozen, dựng từ BillingSettings ở framework/app.py
│       │   └── port/
│       │       ├── input_boundary.py                     #   CỬA VÀO — router gọi (Protocol)
│       │       ├── output_boundary.py                    #   CỬA RA — Presenter hiện thực (Protocol) + PlaceInvoiceOutputData
│       │       └── gateway.py                            #   InvoiceGateway, PaymentGateway (Protocol) + Page (phân trang) — adapter ra hiện thực
│       │
│       ├── adapter/                                      # VÒNG 3 — Interface Adapters: web, presenter, persistence, mapper
│       │   ├── web/                                      #   DRIVING — router, schema, presenter, ViewModel
│       │   │   ├── router.py                             #     build_router: gọi Input Boundary, đọc ViewModel từ Presenter
│       │   │   ├── schemas.py                            #     Pydantic request schema (validate hình dạng ở đây)
│       │   │   ├── mapper.py                             #     hàm thuần to_command: schema → command (P1)
│       │   │   ├── presenter.py                          #     InvoicePresenter: hiện thực Output Boundary, dựng ViewModel
│       │   │   ├── view_model.py                         #     InvoiceViewModel: dataclass trả cho router, không logic
│       │   │   ├── error_handler.py                      #     nơi duy nhất dịch key lỗi ra câu theo Accept-Language
│       │   │   └── i18n/
│       │   │       ├── vi.json                           #     catalog mặc định
│       │   │       └── en.json
│       │   ├── persistence/                              #   DRIVEN — chỉ package này được import sqlalchemy
│       │   │   ├── invoice_gateway.py                    #     SqlAlchemyInvoiceGateway -> InvoiceGateway (có Page cho truy vấn)
│       │   │   ├── models.py                             #     InvoiceRow (SQLAlchemy) — RIÊNG khỏi aggregate
│       │   │   └── mapper.py                             #     hàm thuần to_row/to_domain (P1)
│       │   ├── messaging/                                #   P5 — DRIVEN inbound: consumer nhận event broker
│       │   │   ├── payment_received_consumer.py          #     gọi Input Boundary qua interactor, không chạm persistence/publisher
│       │   │   └── mapper.py                             #     hàm thuần to_command: message → command (P1)
│       │   ├── scheduler/                                #   P5 — DRIVEN inbound: gọi use case theo lịch
│       │   │   └── overdue_invoice_scheduler.py          #     KHÁC OutboxRelay (relay kỹ thuật của adapter ra)
│       │   ├── publisher/                                #   P5 — DRIVEN outbound: publish ra broker + transactional outbox
│       │   │   ├── publisher_adapter.py                  #     KafkaPublisherAdapter -> DomainEventPublisher
│       │   │   └── outbox/
│       │   │       ├── outbox_model.py                   #     OutboxRow (SQLAlchemy) — ghi CÙNG transaction lệnh ghi
│       │   │       └── outbox_relay.py                   #     OutboxRelay: publish sau, KHÔNG gọi use case
│       │   └── config/
│       │       └── payment_settings.py                   #   BaseSettings của nhóm BILLING_PAYMENT_*, cạnh adapter dùng nó
│       │
│       ├── framework/                                    # VÒNG 4 — Frameworks & Drivers: cấu hình, DB, lắp ráp
│       │   ├── config/
│       │   │   └── settings.py                           #   BillingSettings (pydantic-settings) — đọc biến môi trường
│       │   ├── database.py                               #   engine + session factory
│       │   └── app.py                                    #   create_app: nối Gateway implementation, Interactor, Presenter
│       │
│       └── shared/                                       # (tuỳ chọn) package ở đáy contract layers: DomainError, util thuần
│           └── exception.py                              #   DomainError(key, **params) — lớp nền exception theo key
│
└── tests/                                                # phản chiếu src/billing/
    ├── unit/
    │   └── billing/
    │       ├── entity/
    │       │   └── test_invoice.py                       #   unit lõi — không FastAPI, không DB
    │       ├── usecase/
    │       │   ├── test_place_invoice.py                 #   mock Gateway + Output Boundary
    │       │   └── test_invoice_issue_policy.py          #   P8: policy thuần
    │       ├── contract/
    │       │   └── test_invoice_issued_schema.py         #   P7: contract test schema docs/contracts/events (marker unit)
    │       └── adapter/
    │           ├── test_presenter.py                     #   presenter, web slice, adapter client ra
    │           ├── test_payment_received_consumer.py     #   P5: consumer (marker unit, mock gateway/Input Boundary)
    │           └── test_overdue_invoice_scheduler.py     #   P5: scheduler (marker unit)
    └── integration/
        └── billing/
            ├── adapter/
            │   ├── test_invoice_gateway.py               #   adapter persistence với DB thật
            │   ├── test_payment_received_consumer_it.py  #   P5: consumer với broker thật
            │   ├── test_outbox_relay.py                  #   P5: outbox + broker (marker integration)
            │   └── test_migrations.py                    #   P6: alembic upgrade head (marker integration)
            └── framework/
                └── test_app.py                           #   TestClient(app) với wiring thật
```

> **Ghi chú cây:** `i18n/` đặt trong `adapter/web/` cho cùng package với `error_handler.py` đọc nó; vị trí là đề xuất, rule không ép. [Inference] Cách chia `adapter/config` và `framework/config` là đề xuất theo vòng; contract `config-chi-o-config` chỉ đòi `pydantic_settings` nằm trong một trong hai thư mục `config`.

### Vai trò & ranh giới từng tầng

- **`entity`** (vòng 1) — aggregate, value object, enum key và exception nghiệp vụ. **Python thuần, KHÔNG `import fastapi` / `sqlalchemy`.** Phụ thuộc duy nhất là `shared` (nếu có). Đổi database, giao thức hay framework không được chạm vào đây.
- **`usecase`** (vòng 2) — Interactor hiện thực **Input Boundary**; khai báo **Output Boundary**, Output Data và **Gateway** bằng `Protocol`; `Page` (phân trang) ở `usecase/port/gateway.py`. Command và Output Data là `dataclass` riêng của use case, không dùng `InvoiceRow` hay request schema của web làm kiểu của `usecase`. Exception tầng usecase (`InvoiceNotFoundError(DomainError)`) ở `usecase/exception/`, key ở `entity/exception/`; policy thuần ở `usecase/policy/` dựng từ `BillingSettings` ở `framework/app.py`. Interactor là plain class, wiring ở `framework`.
- **`adapter`** (vòng 3) — mọi bộ chuyển đổi: router, request schema, **Presenter**, **ViewModel**, error handler (`web/`, adapter vào); Gateway implementation, `InvoiceRow`, mapper (`persistence/`, adapter ra); consumer + mapper message→command (`messaging/`), scheduler (`scheduler/`), publisher + transactional outbox (`publisher/`). Nơi duy nhất được đụng FastAPI, SQLAlchemy và mạng ra ngoài. **Web và persistence cùng một package** nên `web` ↮ `persistence` do contract `web-khong-goi-persistence` ép; `messaging`/`scheduler` ↮ `persistence`/`publisher` do `inbound-khong-goi-outbound` ép.
- **`framework`** (vòng 4) — cấu hình dùng chung mà không thuộc adapter nào (`framework/config/settings.py`), kết nối DB, `create_app`. Là tầng duy nhất "thấy" cả bốn vòng; giữ framework và wiring ra khỏi hai vòng trong.
- **`migrations/` và `docs/contracts/`** — ngoài package `billing` nên contract layers không xét; `migrations/env.py` là chỗ duy nhất được import `adapter/persistence/models.py` (`Base.metadata`), một chuỗi migration cho mọi bảng gồm outbox; `docs/contracts/` là tài liệu dữ liệu event (topic, AsyncAPI, JSON schema).
- **`src/main.py`** — điểm vào của uvicorn, nằm ngoài package `billing` nên không thuộc vòng nào; chỉ tạo app từ `create_app`.
- **`shared`** (tuỳ chọn) — `DomainError` và util thuần. Không tên nghiệp vụ, không framework (`cross-cutting/shared-module.md`).

### Chiều phụ thuộc

Mũi tên chỉ trỏ **vào trong**, về phía `shared` ở đáy; ép bằng contract `clean-layers` (xem [Ép ranh giới bằng import-linter](#ép-ranh-giới-bằng-import-linter)):

<!-- block:CLEAN-DEPS -->
| Tầng | Được phụ thuộc |
|------|----------------|
| `shared` | thư viện chuẩn; không phụ thuộc tầng nào, không `fastapi`, không `sqlalchemy` |
| `entity` | `shared`, thư viện chuẩn (`dataclasses`, `decimal`); không `fastapi`, không `sqlalchemy` |
| `usecase` | `entity`, `typing.Protocol`, `dataclasses`; không import tầng ngoài, không `fastapi`, không `sqlalchemy` |
| `adapter` | `usecase`, `entity`, `shared`; `fastapi`, `pydantic`, `sqlalchemy`; `pydantic_settings` chỉ ở thư mục `config` |
| `framework` | `adapter`, `usecase`, `entity`, `shared`; `fastapi`, `sqlalchemy`; `pydantic_settings` chỉ ở thư mục `config` |
| `main.py` | `framework` (điểm lắp ráp); nằm ngoài package `billing` nên không bị contract xét |

- `usecase` và `entity` không import `adapter` hay `framework`; `shared` không import tầng nghiệp vụ nào. Vi phạm là **fail `lint-imports`**.
- `adapter/web` và `adapter/persistence` không import nhau: `layers` coi cả `adapter` là một tầng nên contract `independence` ép riêng.
- `adapter/messaging` và `adapter/scheduler` không import `adapter/persistence` hay `adapter/publisher`; chúng gọi Input Boundary/Interactor rồi để use case quyết định ghi hay phát event.
- Contract `layers` cho phép tầng trên import **mọi** tầng dưới, không chỉ tầng liền kề; bảng nêu chỗ thực dùng. `shared` ở đáy là layer tuỳ chọn: project không có package này thì bỏ khỏi `layers` và xoá contract `shared-doc-lap`. `migrations/` và `docs/contracts/` nằm ngoài package `billing` nên không bị contract nào xét.

### Clean khác Hexagonal ở đâu

<!-- block:CLEAN-DIFF -->
| Điểm | Hexagonal (`python-hexagonal-ddd`) | Clean (template này) |
|------|------------------------------------|----------------------|
| Số vòng | `domain`, `application`, `infrastructure` (cộng `bootstrap` lắp ráp) | `entity`, `usecase`, `adapter`, `framework` (`main.py` lắp ráp) |
| Cửa vào lõi | port vào ở `application/ports/inbound.py` | Input Boundary ở `usecase/port/input_boundary.py`, Interactor hiện thực |
| Trả kết quả | use case trả giá trị cho router | use case gọi Output Boundary; Presenter dựng ViewModel |
| Interface lưu trữ | `<X>Port` ở `application/ports/outbound.py` | `<X>Gateway` ở `usecase/port/gateway.py` |
| Web và persistence | `inbound/web` và `outbound/persistence` trong `infrastructure` | `web` và `persistence` trong `adapter`; cùng contract `web-khong-goi-persistence` |
| Tầng ngoài cùng | `bootstrap` lắp ráp | `framework` giữ cấu hình, DB và `create_app`; `main.py` chỉ gọi nó |
| Luật phụ thuộc | chỉ trỏ vào trong | giống nhau: chỉ trỏ vào trong |

[Inference] Khác biệt chủ yếu là tên tầng, nơi đặt Presenter và cách khai báo ranh giới, không phải luật phụ thuộc; hai template tách nhau để team chọn từ vựng, không vì Clean mạnh hơn.

### Luồng điều khiển

Router gọi **Input Boundary** → Interactor chạy nghiệp vụ, gọi **Gateway** để lưu → Interactor gọi **Output Boundary** với Output Data → **Presenter** dựng **ViewModel** → router đọc ViewModel từ Presenter và trả ra. Use case không biết HTTP, JSON hay định dạng hiển thị; phụ thuộc mã nguồn vẫn trỏ vào trong nhờ hai `Protocol` nằm ở `usecase`.

<!-- block:CLEAN-FLOW -->
```python
# Rút gọn: bỏ import, định nghĩa dataclass và Protocol.
# adapter/web/router.py — trong build_router(make_place_invoice): gọi Input Boundary rồi đọc ViewModel từ Presenter
@router.post("/invoices")
def place(request: PlaceInvoiceRequest) -> InvoiceViewModel:
    presenter = InvoicePresenter()
    make_place_invoice(presenter).execute(PlaceInvoiceCommand(request.id, request.amount))
    return presenter.view_model

# usecase/interactor/place_invoice.py — chỉ biết Gateway và Output Boundary
class PlaceInvoiceInteractor(PlaceInvoiceInputBoundary):
    def __init__(self, gateway: InvoiceGateway, output: PlaceInvoiceOutputBoundary) -> None:
        self._gateway, self._output = gateway, output

    def execute(self, command: PlaceInvoiceCommand) -> None:
        self._gateway.save(Invoice(command.id, command.amount))
        self._output.present(PlaceInvoiceOutputData(command.id, command.amount))

# adapter/web/presenter.py — hiện thực Output Boundary, dựng ViewModel
class InvoicePresenter(PlaceInvoiceOutputBoundary):
    view_model: InvoiceViewModel

    def present(self, data: PlaceInvoiceOutputData) -> None:
        self.view_model = InvoiceViewModel(data.id, f"{data.amount} VND")
```

`make_place_invoice` là factory `Callable[[PlaceInvoiceOutputBoundary], PlaceInvoiceInputBoundary]` do `create_app` truyền vào `build_router`: router (vòng `adapter`) không import `framework`, và mỗi request dựng Presenter mới nên không giữ trạng thái giữa các request. [Inference] Dùng một Presenter chung ở mức module cho nhiều request song song sẽ lẫn kết quả giữa các request.

### Lắp ráp ở framework

<!-- block:CLEAN-WIRING -->
```python
# framework/app.py — điểm duy nhất import cả Gateway implementation lẫn Interactor
def create_app(session_factory: Callable[[], Session]) -> FastAPI:
    def make_place_invoice(output: PlaceInvoiceOutputBoundary) -> PlaceInvoiceInputBoundary:
        return PlaceInvoiceInteractor(SqlAlchemyInvoiceGateway(session_factory()), output)

    app = FastAPI()
    app.include_router(build_router(make_place_invoice))
    app.add_exception_handler(DomainError, on_domain_error)
    return app
```

Đã chạy một lần trên một khung tối thiểu dựng riêng, không đi kèm plugin nên người đọc không tái lập được từ template (FastAPI `TestClient`, SQLAlchemy với SQLite trong bộ nhớ): luồng `POST /invoices` ở trên trả ViewModel và dòng được lưu; `DomainError` ra `409` với câu `vi` hoặc `en` theo `Accept-Language`. `[Unverified]` Chưa chạy `BillingSettings` (máy thử không có `pydantic-settings`), `session_factory` thật trỏ DB server, ranh giới transaction và `uvicorn src.main:app`.

### Ép ranh giới bằng import-linter

Không có compiler ép chiều import; contract của [clean.importlinter](../structure/rules/python/clean.importlinter) chạy bằng `lint-imports` ở CI. Chép file vào `.importlinter`, đổi `myapp` thành `billing` (package gốc dưới `src/`, chạy với `PYTHONPATH=src`). Bảy contract:

| Contract | Chặn gì |
|----------|---------|
| `clean-layers` | `layers`: `framework` > `adapter` > `usecase` > `entity` > `(shared)`; không chiều ngược; `shared` ở đáy là layer tuỳ chọn |
| `domain-independent` | `entity` và `usecase` không import `adapter`, `framework`, `sqlalchemy`, `fastapi` |
| `loi-khong-biet-kieu-bien` | `entity` và `usecase` không import `adapter.web`, `adapter.persistence`; trùng một phần `clean-layers`, giữ để lỗi nêu đúng ranh giới |
| `web-khong-goi-persistence` | `independence`: `adapter.web` và `adapter.persistence` không import nhau |
| `inbound-khong-goi-outbound` | `forbidden`: `adapter.messaging`, `adapter.scheduler` không import `adapter.persistence`, `adapter.publisher` |
| `config-chi-o-config` | `pydantic_settings` và `dotenv` chỉ được import trong `adapter/config/` hoặc `framework/config/` (cần là thư mục, không phải module `config.py`) |
| `shared-doc-lap` | `shared` không import `entity`, `usecase`, `adapter`, `framework`, `sqlalchemy`, `fastapi` |

- Trên Windows đặt `PYTHONUTF8=1` (PowerShell: `$env:PYTHONUTF8 = "1"`) trước `lint-imports`: file contract có comment tiếng Việt, không có biến này lệnh lỗi `'charmap' codec can't decode`.
- `os.environ` và `os.getenv` import-linter không bắt được. [Inference] Công cụ dựng đồ thị từ câu lệnh import, còn `os.environ` chỉ là truy cập thuộc tính. Kiểm bằng grep, kết quả phải rỗng: `grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config`.
- `usecase` không import `pydantic` chỉ là quy ước, giữ bằng review. Đặt tên (`*Gateway`, `*Interactor`) và việc mapper chỉ dịch dữ liệu cũng giữ bằng review.
- Đã chạy `lint-imports` 2.13 (Python 3.13) trên khung đúng cây này: exit 0; mỗi vi phạm (`entity` import `usecase`, `usecase` import `adapter`, `web` import `persistence`, `usecase` import `sqlalchemy`, `shared` import `entity`) đỏ đúng contract. `[Unverified]` Chưa chạy trên project thật nhiều package, hay khi contract nằm trong `pyproject.toml` thay vì `.importlinter`.
- Contract `inbound-khong-goi-outbound` chặn `adapter.messaging` và `adapter.scheduler` import `adapter.persistence`/`adapter.publisher`; bỏ dòng package không có khi project chưa dùng messaging/scheduler. `migrations/env.py` import `models.py` hợp lệ vì `migrations/` ngoài package `billing`; Alembic kiểm bằng `alembic upgrade head` trên DB test (`0001_init.py` dựng cả bảng outbox) — `[Unverified]` chưa chạy Alembic thật.

### Quy ước chung áp vào cây này

Mỗi chủ đề viết một lần ở `cross-cutting/`; dưới đây chỉ nêu chỗ đặt riêng của Clean. Hai file `lombok.md` và `feign-contract.md` chỉ dành cho Java.

- [Mapping](cross-cutting/mapping.md): mapper là module hàm thuần `mapper.py` (khuôn P1) đặt cạnh adapter dùng nó, ở `adapter/web/`, `adapter/persistence/` và `adapter/messaging/` (message → command); Output Data → ViewModel nằm ở Presenter, không phải mapper.
- [Shared](cross-cutting/shared-module.md): package `shared` ở đáy contract `clean-layers`; `entity` import được nó (nơi `DomainError` sống), `shared` không import tầng nào và không `fastapi`/`sqlalchemy` (contract `shared-doc-lap`).
- [Cấu hình](cross-cutting/configuration.md): `pydantic-settings` chỉ trong `framework/config/` (phần dùng chung) hoặc `adapter/config/` (adapter dùng), là thư mục chứ không phải `config.py`; `entity` và `usecase` nhận giá trị qua constructor, không đọc cấu hình; policy ở `usecase/policy/` cũng nhận tham số qua constructor từ `framework/app.py`.
- [Exception theo key](cross-cutting/exceptions-i18n.md): enum key của BC ở `entity/exception/`, `DomainError` ở `shared/`; exception tầng usecase (`InvoiceNotFoundError(DomainError)`) ở `usecase/exception/`; `error_handler.py` và catalog `vi.json`/`en.json` cùng ở `adapter/web/` (`i18n/`), mặc định `vi`.
- [Bố trí test](cross-cutting/test-layout.md): unit ở `tests/unit/billing/<tầng>/` với marker `unit` (gồm contract schema event và consumer/scheduler với mock); adapter persistence, outbox relay, migration và test wiring ở `tests/integration/billing/adapter/` và `framework/` với marker `integration`.

## Implementation

Khi hiện thực (entity, interactor, boundary, adapter, wiring), giữ ba điểm map ở biên để lõi sạch, schema và hạ tầng không rò vào trong:

| Ranh giới | Map ở | Quy tắc |
|-----------|-------|---------|
| Request schema → Command | `router.py` gọi `adapter/web/mapper.py` | Hàm thuần `to_command(request)` dựng Command cho Input Boundary; nhiều trường thì gọi mapper. Khung đã chạy dựng `PlaceInvoiceCommand(...)` trực tiếp để rút gọn. |
| Output Data → ViewModel | `InvoicePresenter` (adapter vào) | Presenter nhận Output Data qua Output Boundary, dựng ViewModel; định dạng hiển thị (đơn vị tiền, ngày) ở đây, không ở use case. |
| Entity ↔ row SQLAlchemy | `invoice_gateway.py` gọi `persistence/mapper.py` | `InvoiceRow` **riêng** khỏi aggregate `Invoice`, aggregate KHÔNG kế thừa `Base`; hàm thuần `to_row`/`to_domain`, `adapter` chỉ `add` rồi `commit`. |
| Message broker → Command | consumer gọi `adapter/messaging/mapper.py` | Hàm thuần `to_command(message)` dựng Command cho Input Boundary; consumer không tin payload, map lỗi schema thành retry/DLQ, không gọi persistence/publisher trực tiếp. |
| Outbox ghi cùng transaction | `adapter/publisher/outbox/outbox_model.py` | `OutboxRow` ghi cùng transaction nghiệp vụ; `outbox_relay.py` (scheduler kỹ thuật của adapter ra) đọc và publish sau, không gọi use case; relay idempotent, at-least-once. |

> **Transaction:** [Inference] chưa chạy ranh giới transaction trong khung (Gateway tự `commit` là bản tối giản). Đặt session `commit`/`rollback` ở Gateway implementation hoặc ở dependency của router, không ở Interactor, để `usecase` không biết SQLAlchemy; chỉ nguyên tử khi use case ghi **đúng một** aggregate. Ghi nhiều aggregate thì mở **một Unit of Work** bao trọn Interactor (dependency của router mở và commit, hoặc `Protocol` Unit of Work ở `usecase/port/`), đừng để mỗi Gateway tự commit.

## Standards

- **Dependency Rule:** phụ thuộc chỉ trỏ vào trong; `entity` và `usecase` **không** import `fastapi`/`sqlalchemy` — `lint-imports` fail build nếu vi phạm.
- **Input Boundary:** `<UseCase>InputBoundary` (`Protocol`) ở `usecase/port/input_boundary.py`; Interactor `<UseCase>Interactor` ở `usecase/interactor/`; router gọi Input Boundary, **không** gọi Interactor trực tiếp.
- **Output Boundary:** `<UseCase>OutputBoundary` (`Protocol`) và `<UseCase>OutputData` (`dataclass`) ở `usecase/port/output_boundary.py`; Presenter `<Aggregate>Presenter` và ViewModel `<Aggregate>ViewModel` ở `adapter/web/`.
- **Gateway:** `<Aggregate>Gateway` (`Protocol`) ở `usecase/port/gateway.py`; hiện thực `SqlAlchemy<Aggregate>Gateway` ở `adapter/persistence/`. Tên lớp dùng `Gateway`, **không** `Port`. `Page` (phân trang) khai báo cạnh Gateway ở `usecase/port/gateway.py`.
- **P5–P8:** consumer ở `adapter/messaging/` (mapper message→command) và scheduler ở `adapter/scheduler/` không gọi thẳng `adapter/persistence`/`adapter/publisher` (contract `inbound-khong-goi-outbound`); publish + outbox ở `adapter/publisher/`; migration Alembic ở `migrations/` (`env.py` là chỗ duy nhất import `models.py`); event contract ở `docs/contracts/`; exception tầng usecase ở `usecase/exception/`, policy ở `usecase/policy/`.
- **Mapper:** module hàm thuần `mapper.py` cạnh adapter dùng nó (`adapter/web/`, `adapter/persistence/`); không codegen, không thư viện mapping.
- **DTO qua ranh giới:** Command và Output Data là kiểu của `usecase`; `InvoiceRow` và request schema của web không bao giờ là kiểu của `usecase`.
- **Exception:** lỗi nghiệp vụ kế thừa `DomainError`, mang key và tham số, không mang câu chữ; dịch ở `adapter/web/error_handler.py` (`cross-cutting/exceptions-i18n.md`).
- **Cấu hình:** `BillingSettings` ở `framework/config/`, dựng một lần trong `create_app` (khối ví dụ trên bỏ bước này cho gọn), truyền giá trị cho lõi qua constructor.
- **Naming + ranh giới ép bằng import-linter:** xem bảng bảy contract ở mục import-linter; file `.py` snake_case.
- Đặt tên theo **Ubiquitous Language** của nghiệp vụ, không theo thuật ngữ kỹ thuật.

## Best Practices

- Giữ `entity`/`usecase` thuần Python; Interactor là plain class, wiring ở `framework/app.py`.
- Use case mới = một cặp Input Boundary + Interactor, thêm Output Boundary khi cần trả kết quả; Gateway mới chỉ thêm khi use case cần một năng lực ngoài mới.
- Định dạng kết quả (tiền, ngày, nhãn) ở Presenter; Output Data giữ dữ liệu thô.
- Dựng Presenter mới cho mỗi request; không giữ ViewModel ở biến module.
- Validate hình dạng request bằng Pydantic ở `adapter/web/schemas.py`; bất biến nghiệp vụ trong `entity`.
- Test Interactor bằng fake Gateway và Output Boundary, không dựng FastAPI hay DB; adapter persistence có integration test.
- Một Output Boundary cho một use case giữ Presenter nhỏ; dùng chung một Presenter cho nhiều use case khi kết quả cùng hình dạng.
- Ghi outbox trong cùng transaction với lệnh ghi; relay publish sau và idempotent; consumer ack sau commit, chống trùng bằng event id.
- Chạy `lint-imports` ở CI cùng `pytest` (gồm contract test schema event ở `tests/unit/billing/contract/`); chỉ dùng Clean khi team chọn từ vựng này, cùng luật phụ thuộc các template Hexagonal vẫn hợp lệ.

## Anti-patterns

- `import fastapi` / `import sqlalchemy` trong `entity` hoặc `usecase` (`lint-imports` chặn).
- Router gọi Interactor hoặc Gateway implementation thay vì Input Boundary; `adapter/web` import `adapter/persistence` (và ngược lại).
- Use case biết định dạng trình bày (trả `JSONResponse`, chuỗi đã định dạng) thay vì gọi Output Boundary.
- Interactor trả thẳng `InvoiceRow` hay response schema của web; Command/Output Data tái dùng request schema của adapter.
- Cho aggregate `Invoice` kế thừa `Base` của SQLAlchemy; dùng chung một class cho aggregate, ViewModel và `InvoiceRow`.
- `mapper.py` ở `entity`/`usecase`/`framework`, hoặc mapper chứa nghiệp vụ.
- Router tự dựng `InvoiceRow` hay bỏ qua mapper khi map request sang Command.
- Presenter dùng chung ở mức module, giữ ViewModel giữa các request.
- `entity` hay `usecase` đọc `os.environ` hoặc import `pydantic_settings`; module đơn `config.py` thay cho thư mục `config/`.
- `framework` chứa use case; `shared` chứa tên aggregate hay quy tắc nghiệp vụ.
- Mỗi Gateway tự `commit` trong use case ghi nhiều aggregate → nhiều transaction rời.
- Consumer hoặc scheduler import thẳng `adapter/persistence`/`adapter/publisher` (`inbound-khong-goi-outbound` chặn); `outbox_relay.py` gọi use case thay vì chỉ publish bảng outbox kỹ thuật.
- Ghi outbox ở transaction riêng rồi mới commit nghiệp vụ, hoặc để `migrations/env.py` import lõi; message đi thẳng vào use case không qua mapper biên.
- Áp Clean cho app CRUD nhỏ, đội ít người (thừa tầng, tăng chi phí bảo trì).

## Examples

Luồng đặt hoá đơn `POST /invoices` (một request đi hết bốn vòng):

1. **Adapter vào** — router nhận `PlaceInvoiceRequest` (đã qua Pydantic), dựng `PlaceInvoiceCommand`, gọi `PlaceInvoiceInputBoundary.execute(...)`.
2. **Use case** — `PlaceInvoiceInteractor` dựng `Invoice` (**entity** kiểm bất biến), gọi `InvoiceGateway.save(...)`, rồi gọi `PlaceInvoiceOutputBoundary.present(PlaceInvoiceOutputData(...))`.
3. **Adapter ra** — `SqlAlchemyInvoiceGateway` đổi `Invoice` thành `InvoiceRow` qua `to_row` và lưu bằng session SQLAlchemy.
4. **Adapter vào** — `InvoicePresenter.present(...)` dựng `InvoiceViewModel`; router đọc `view_model` và trả HTTP 200.
5. Quy tắc nghiệp vụ (bất biến, chuyển trạng thái, tính tiền) nằm trong `Invoice`/`Money`; Interactor chỉ điều phối.
6. `create_app` ở **framework** nối `PlaceInvoiceInputBoundary` → `PlaceInvoiceInteractor`, `InvoiceGateway` → `SqlAlchemyInvoiceGateway`, `PlaceInvoiceOutputBoundary` → `InvoicePresenter` (qua `make_place_invoice`).

## Checklist

Scaffold coi là đúng khi:

- [ ] `lint-imports` xanh với `clean.importlinter` (đã đổi `myapp` thành `billing`); trên Windows có `PYTHONUTF8=1`.
- [ ] `entity` và `usecase` **không** import `fastapi`/`sqlalchemy`/`pydantic_settings`; `usecase` không import `pydantic`.
- [ ] Mỗi use case có Input Boundary; kết quả trả qua Output Boundary; Presenter dựng ViewModel; cả ba là `Protocol` hoặc lớp hiện thực chúng.
- [ ] Gateway khai báo ở `usecase/port/gateway.py`, hiện thực ở `adapter/persistence/`; tên lớp dùng `Gateway`.
- [ ] Router chỉ gọi Input Boundary; `adapter/web` không import `adapter/persistence` (và ngược lại).
- [ ] Bảng "Chiều phụ thuộc" khớp import thực: `entity` → `shared`; `usecase` → `entity`; `adapter` → `usecase`; `framework` → `adapter`; `shared` không import tầng nào.
- [ ] `InvoiceRow` riêng khỏi aggregate; mapper cạnh adapter; `grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config` rỗng.
- [ ] `pytest -m unit` xanh **không cần** DB (unit test Interactor dùng fake Gateway); adapter persistence và wiring có integration test (`pytest -m integration`).
- [ ] Consumer/scheduler chỉ gọi qua Input Boundary, mapper biên ở `adapter/messaging/mapper.py`; outbox ghi cùng transaction và relay tách khỏi scheduler inbound.
- [ ] `alembic upgrade head` xanh trên DB test (một chuỗi migration gồm bảng outbox); `docs/contracts/` có topics, AsyncAPI, schema event với contract test; `Page`, `usecase/exception/`, `usecase/policy/` có mặt đúng chỗ.

## References

- [ARD.md](ARD.md) — Dependency Rule (mục 1), so sánh Onion/Clean/Hexagonal (mục 3), quy ước mapper (mục 5), hệ nhiều service (mục 6).
- Robert C. Martin, *The Clean Architecture* — <https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html>: bốn vòng, Dependency Rule, luồng controller → use case → presenter.
- Harry Percival và Bob Gregory, *Architecture Patterns with Python* — <https://www.cosmicpython.com/book/>: service layer, repository, `Protocol` cho port, ORM import model.
- Robert C. Martin, *Clean Architecture* (sách, 2017): nguồn của các thuật ngữ Input Boundary, Output Boundary, ViewModel, Gateway, Main, Plugin; [Unverified] chưa đọc.
- import-linter — <https://import-linter.readthedocs.io>: fitness function ép chiều import (tương đương ArchUnit của Java); mẫu contract: [clean.importlinter](../structure/rules/python/clean.importlinter).
- Ghi **lựa chọn kiến trúc này thành ADR** (theo `docs/decisions/_TEMPLATE.md`) trong `docs/decisions/` — vì sao chọn Clean cho BC này, phương án đã cân nhắc, hệ quả.

## Related

- [java-clean.template.md](java-clean.template.md) — cùng kiến trúc Clean, stack Java (Maven multi-module, ArchUnit).
- [python-hexagonal-ddd.template.md](python-hexagonal-ddd.template.md) — Hexagonal + DDD: cùng luật phụ thuộc, từ vựng port/adapter.
- [python-hexagonal-cqrs.template.md](python-hexagonal-cqrs.template.md) — Hexagonal + CQRS: dùng khi đọc/ghi lệch nặng.
- [python-onion-ddd.template.md](python-onion-ddd.template.md) — Onion: repository `Protocol` ở `domain`, tách Domain Service khỏi Application Service.
- [clean.importlinter](../structure/rules/python/clean.importlinter) — rule import-linter của template này: bốn vòng, `shared` ở đáy.
