# Spike Python: chạy `lint-imports` thật trên bốn file `.importlinter`

Ngày chạy: 2026-12-09. Máy: Windows 11, `py` 3.13.14, `import-linter` 2.13 (`py -m pip show import-linter`). `python` và `python3` trên máy này chỉ là stub của Microsoft Store, còn `py` chạy được; vì vậy các ghi chú trước đó "máy không có Python" là sai.

## Cách chạy

```powershell
node docs/requests/2026-12-09-backend-template-standardization/research/spike-python/run-importlinter.mjs <onion|hexagonal|cqrs|clean> [ca]
```

Script dựng khung Python tối thiểu trong thư mục tạm (`aip-spike-python/<kiểu>/<ca>/`), chép file `.importlinter` thật từ `plugins/backend/templates/structure/rules/python/`, chạy `lint-imports` với `PYTHONUTF8=1` và in contract nào `BROKEN`. Có `ca` thì in toàn bộ output. Đặt biến `NOUTF8=1` để chạy không có `PYTHONUTF8`.

## Kết quả (file sau khi sửa theo lần chạy này)

Khung đúng (`ok`) ra exit 0 ở cả bốn kiểu, mọi contract `KEPT`. Mỗi ca vi phạm ra exit 1 và chỉ làm vỡ contract được kỳ vọng (cột "Vỡ" liệt kê những contract bị báo, kể cả contract trùng một phần theo thiết kế):

| Ca | Hành động | Vỡ (Clean) | Vỡ (Onion/Hexagonal/CQRS) |
|---|---|---|---|
| `entity-usecase` / `domain-app` | lõi import tầng ngoài hơn | `clean-layers` | `*-layers` |
| `usecase-adapter` / `app-infra` | tầng application import infrastructure | `clean-layers`, `domain-independent`, `loi-khong-biet-kieu-bien`, `web-khong-goi-persistence` | `*-layers`, `loi-khong-biet-kieu-bien`, (`web-khong-goi-persistence` ở Onion/Hexagonal) |
| `web-persistence` | web import persistence | `web-khong-goi-persistence` | `web-khong-goi-persistence` |
| `usecase-sqlalchemy` / `domain-sqlalchemy` | lõi import `sqlalchemy` | `domain-independent` | `domain-independent` |
| `config-leak` | tầng ngoài `config` import `pydantic_settings` | `config-chi-o-config` | `config-chi-o-config` |
| `shared-entity` / `shared-domain` | `shared` import tầng nghiệp vụ | `clean-layers`, `shared-doc-lap` | `*-layers`, `shared-doc-lap` |
| `config-dotenv` (Clean) | `config` import cả `dotenv` | không vỡ (exit 0) | |
| `command-query` (CQRS) | `command` import `query` | | `command-query-tach-roi` |
| `config-file` | `config.py` là module đơn, import `pydantic_settings` | `config-chi-o-config` | `config-chi-o-config` |
| `no-shared` | khung không có package `shared` | exit 1, `Module 'myapp.shared' does not exist` (từ contract `shared-doc-lap`) | như Clean |

## Phát hiện

- **Windows và comment tiếng Việt:** không có `PYTHONUTF8=1`, `lint-imports` thoát exit 1 với `'charmap' codec can't decode byte 0x8d`. File `.importlinter` ship có comment tiếng Việt nên README phải dặn đặt `PYTHONUTF8=1`.
- **`unmatched_ignore_imports_alerting = none` là bắt buộc** ở `config-chi-o-config`: bản thử bỏ dòng này (khung đúng, không import `dotenv`) ra exit 1 với `No matches for ignored import … -> dotenv`.
- **`*` và `**`:** `config.*` và `config.**` đều khớp `config/settings.py`; với module đơn `config.py`, cả hai không khớp. Thêm một dòng `myapp.adapter.config -> pydantic_settings` thì module đơn qua (đã thử, exit 0), nhưng template giữ yêu cầu `config` là thư mục.
- **Layer tuỳ chọn:** `(myapp.shared)` trong `layers` cho phép project chưa có package `shared`; contract `shared-doc-lap` vẫn báo `Module 'myapp.shared' does not exist`, nên phải xoá contract đó. Bản thử bỏ cả contract: exit 0.
- **CQRS:** contract `command-query-tach-roi` đòi hai gói `application.command` và `application.query` tồn tại; khung thiếu một trong hai thì báo `Module … does not exist`.

## Cây của `python-clean.template.md`

Ngày chạy: 2026-12-09, `py` 3.13.14, `import-linter` 2.13, `pytest` 9.1.1, `fastapi` 0.139.2, `SQLAlchemy` 2.0.41, `pydantic` 2.13.4; không có `pydantic-settings`. Khung dựng trong thư mục tạm ngoài repo (`scratchpad/python-clean-tree`) đúng cây của template: `src/main.py`, `src/billing/{entity,usecase,adapter/{web,persistence,config},framework/{config},shared}` (mỗi thư mục có `__init__.py`), `tests/{unit,integration}/billing/...`, `pyproject.toml` với khối `P-PYTEST` của `cross-cutting/test-layout.md`. Mã trong khung là bản đầy đủ của các đoạn `CLEAN-FLOW` và `CLEAN-WIRING` (router, interactor, presenter, `create_app`, gateway SQLAlchemy với SQLite `StaticPool`, mapper `to_row`/`to_domain`, `error_handler` đọc `i18n/vi.json` và `en.json`). Script dựng khung và chạy ca vi phạm không nằm trong repo. `.importlinter` là `clean.importlinter` với `myapp` đổi thành `billing`. Mọi lệnh đặt `PYTHONUTF8=1` và `PYTHONPATH=<khung>/src`.

| Lệnh | Exit | Kết quả |
|---|---|---|
| `py -c "from importlinter.cli import lint_imports_command as m; m()" --config .importlinter` (khung đúng) | 0 | `Analyzed 46 files, 60 dependencies`; `6 kept, 0 broken` |
| cùng lệnh, `entity` import `usecase` | 1 | vỡ `clean-layers` |
| `usecase` import `adapter.persistence` | 1 | vỡ `clean-layers`, `domain-independent`, `loi-khong-biet-kieu-bien` |
| `adapter.web.router` import `framework` | 1 | vỡ `clean-layers`, `web-khong-goi-persistence` |
| `adapter.web` import `adapter.persistence` | 1 | vỡ `web-khong-goi-persistence` |
| `usecase` import `sqlalchemy` | 1 | vỡ `domain-independent` |
| `usecase` import `pydantic_settings` | 1 | vỡ `config-chi-o-config` |
| `shared` import `entity` | 1 | vỡ `clean-layers`, `shared-doc-lap` |
| `py -m pytest -m unit -q` | 0 | 3 passed, 5 deselected |
| `py -m pytest -m integration -q` | 0 | 5 passed, 3 deselected (gồm `POST /invoices` qua `TestClient`, dòng được lưu, `DomainError` ra 409 với câu `vi`/`en`/`fr`→`vi`) |
| `py -m pytest -q` (`--strict-markers` trong `addopts`) | 0 | 8 passed |
| `py -X utf8 -c compile(...)` hai khối ```` ```python ```` của template và 42 file `.py` của khung | 0 | compile ok (cú pháp; `pydantic_settings` chưa cài nên `settings.py` và `payment_settings.py` chỉ được compile, chưa import) |
| `grep -rnE "os\.(environ\|getenv)" src --include=*.py --exclude-dir=config` trên khung đúng | 1 | không khớp dòng nào |

Ca `os.environ`: thêm `import os` và `os.environ.get(...)` vào một file của `usecase` thì `lint-imports` vẫn exit 0 (`6 kept`), còn grep ở trên khớp đúng dòng đó. Điều này xác nhận `os.environ` không bị import-linter bắt trên bản 2.13 (`[Inference]` về lý do vẫn giữ trong README).

Chưa chạy: `BillingSettings` và `PaymentSettings` (thiếu `pydantic-settings`), `uvicorn src.main:app` (`src/main.py` trong khung dùng SQLite, không dùng `BillingSettings`), DB server thật, ranh giới transaction ngoài một `commit` trong gateway.

## Cây của `python-hexagonal-ddd.template.md` và `python-onion-ddd.template.md`

Ngày chạy: 2026-12-09, cùng môi trường mục trước (`py` 3.13.14, `import-linter` 2.13, `pytest` 9.1.1, `fastapi` 0.139.2, `SQLAlchemy` 2.0.41, `pydantic` 2.13.4, `httpx` 0.28.1; không có `pydantic-settings`). Khung dựng ở thư mục tạm ngoài repo (`scratchpad/t21/hex` và `scratchpad/t21/onion`), session SQLAlchemy đồng bộ với SQLite `StaticPool`; script dựng khung (`gen_frames.py`), chạy ca vi phạm (`violate.py`) và so cây với khung (`tree-vs-frame.mjs`) không nằm trong repo nên không tái lập được từ template. Mỗi khung đúng cây của khối `HEXAGONAL-TREE`/`ONION-TREE`: 33 file (Hexagonal) và 36 file (Onion) trong cây đều có trong khung, mọi thư mục có `__init__.py`, `pyproject.toml` là khối `P-PYTEST` của `cross-cutting/test-layout.md`, `.importlinter` là `hexagonal.importlinter`/`onion.importlinter` với `myapp` đổi thành `billing`. Khung còn một file không có node trong cây là `domain/events/domain_event.py` (Onion; cây chỉ nhắc ở comment). Mã trong khung là bản đầy đủ của khối `*-WIRING` (`create_app`, router với `Depends`, service, repository SQLAlchemy, mapper `to_row`/`to_domain`, `error_handler` đọc `i18n/vi.json` và `en.json`); luồng `POST /invoices` không gọi `PaymentPort`/`PaymentGateway`, `PricingService`, `HighValueInvoiceSpec`. Mọi lệnh đặt `PYTHONUTF8=1` và `PYTHONPATH=<khung>/src`; `lint-imports` gọi qua `py -c "from importlinter.cli import lint_imports_command as m; m()" --config .importlinter`.

| Lệnh | Hexagonal | Onion |
|---|---|---|
| `lint-imports` (khung đúng) | exit 0; `Analyzed 52 files, 59 dependencies`; `6 kept, 0 broken` | exit 0; `Analyzed 62 files, 67 dependencies`; `6 kept, 0 broken` |
| `py -m pytest -q` (`--strict-markers`) | 10 passed | 10 passed |
| `py -m pytest -m unit -q` | 8 passed, 2 deselected | 8 passed, 2 deselected |
| `py -m pytest -m integration -q` | 2 passed, 8 deselected (`POST /invoices` qua `TestClient` và dòng `InvoiceRow` đã lưu; adapter lưu đọc lại đúng aggregate) | như Hexagonal |
| `py -X utf8` compile khối ```` ```python ```` của template và mọi `.py` của khung | 1 khối + 47 file, compile ok (`settings.py` chỉ compile, `pydantic_settings` chưa cài) | 1 khối + 57 file, compile ok |
| `grep -rnE "os\.(environ\|getenv)" src --include=*.py --exclude-dir=config` trên khung đúng | exit 1, không khớp dòng nào | exit 1, không khớp dòng nào |

Ca vi phạm (thêm một dòng import vào file nêu, chạy `lint-imports`, hoàn lại). Cột "Vỡ" dùng id contract; một số ca vỡ thêm contract trùng một phần hoặc vỡ qua chuỗi import gián tiếp.

| Ca | Thêm vào | Hexagonal vỡ | Onion vỡ |
|---|---|---|---|
| `domain` import `application` | `domain/model/invoice/invoice.py` import `billing.application` | `hexagonal-layers` | `onion-layers` |
| `domain` import `infrastructure` | import `billing.infrastructure.outbound.persistence` | `hexagonal-layers`, `domain-independent`, `loi-khong-biet-kieu-bien`, `web-khong-goi-persistence` | như Hexagonal, `onion-layers` thay `hexagonal-layers` |
| `domain` import `sqlalchemy` / `fastapi` | `import sqlalchemy` (và `import fastapi`) | `domain-independent` | `domain-independent` |
| `application` import `infrastructure` | service import `billing.infrastructure.outbound.persistence` | `hexagonal-layers`, `loi-khong-biet-kieu-bien` | `onion-layers`, `loi-khong-biet-kieu-bien`, `web-khong-goi-persistence` (qua router import service) |
| `application` import `sqlalchemy` | `import sqlalchemy` | **exit 0**, không contract nào vỡ | **exit 0** |
| `web` import `persistence` | `web/mapper.py` import `billing.infrastructure.outbound.persistence` | `web-khong-goi-persistence` | `web-khong-goi-persistence` |
| `pydantic_settings`/`dotenv` ngoài `config` | `application` import `pydantic_settings`; `inbound/web/schemas.py` import `dotenv`; `bootstrap/container.py` import `pydantic_settings` | `config-chi-o-config` (cả ba) | `config-chi-o-config` (cả ba) |
| `shared` import `domain` | `shared/exception.py` import `billing.domain.model.invoice` | `hexagonal-layers`, `shared-doc-lap` | `onion-layers`, `shared-doc-lap` |
| `shared` import `infrastructure` | import `billing.infrastructure.config` | `hexagonal-layers`, `domain-independent`, `shared-doc-lap` | như Hexagonal |
| `shared` import `sqlalchemy` | `import sqlalchemy` | `domain-independent` (gián tiếp: `domain` import `shared`), `shared-doc-lap` | như Hexagonal |
| `domain` import `bootstrap` | `import billing.bootstrap.container` | `hexagonal-layers`, `domain-independent`, `loi-khong-biet-kieu-bien`, `web-khong-goi-persistence` (qua `bootstrap` import `infrastructure`) | như Hexagonal |
| `os.environ` trong `domain` | `import os` và `os.environ.get(...)` | **exit 0** (`6 kept`); `grep` ở trên khớp đúng dòng | như Hexagonal |
| Onion: `application` import repository ở `domain` | `from billing.domain.repository import invoice_repository` | | exit 0 (đúng thiết kế) |

Điều rút ra, đã ghi vào hai template: (1) `domain-independent` chỉ có `domain` làm nguồn nên `application` import `sqlalchemy`/`fastapi` không đỏ; bản template cũ nói contract chặn cả `application`, đã sửa thành "quy ước giữ bằng review"; (2) `bootstrap` không nằm trong `layers`, import vào nó chỉ bị bắt gián tiếp khi nó import `infrastructure` (`[Inference]` về trường hợp `bootstrap` không import `infrastructure`: chưa thử).

Chưa chạy: `BillingSettings` (thiếu `pydantic-settings`), `uvicorn src.main:app`, session async, DB server thật, ranh giới transaction ngoài một `commit` trong adapter lưu, `HttpPaymentAdapter` với mạng thật (chỉ `httpx.MockTransport`).

Đột biến trên pin (`test/content/backend-cross-cutting.pin.mjs`, bản copy ngoài repo `scratchpad/t21/mirror`, 21 ca kể cả baseline): baseline 406 pass, 0 fail; 20 đột biến đều làm pin đỏ ở assertion mới của hai template: tên contract sai (Hexagonal và Onion), bỏ nhãn `[Unverified]`, thêm dependency sai vào bảng (`application` → `infrastructure`), link chết, đổi thư mục test trong `test-layout.md`, bỏ nhãn "tuỳ chọn" của `shared`, nói `application` là nguồn của `domain-independent`, đổi `settings.py` thành `config.py`, bỏ câu "không đi kèm plugin", đổi tên contract hay bỏ `(myapp.shared)` trong file `.importlinter`, link `lombok.md`, đổi `en.json`, đổi tên file test, thêm khối `[tool.importlinter]`, bỏ link `python-clean`, câu "chưa chạy" không nhãn, nhắc request, bỏ hàng `bootstrap`, `BillingSettings` trong khối lắp ráp. Pin cũ chạy đỏ trước khi sửa hai template: 348 pass, 58 fail (29 mỗi template).

## Cây của `python-hexagonal-cqrs.template.md`

Ngày chạy: 2026-12-10, cùng môi trường các mục trên (`py` 3.13.14, `import-linter` 2.13, `pytest` 9.1.1, `fastapi`, `SQLAlchemy` 2.0.41, `pydantic` 2.13.4, `httpx`; không có `pydantic-settings`). Khung dựng ở thư mục tạm ngoài repo (`scratchpad/t22/cqrs-B`; script dựng `gen_cqrs.py` và chạy ca vi phạm `violate_cqrs.py` không nằm trong repo nên không tái lập được từ template), session SQLAlchemy đồng bộ với SQLite `StaticPool`. Khung đúng cây của khối `CQRS-TREE`: 37 file trong cây đều có trong khung, mọi thư mục có `__init__.py` (trừ `i18n/`), `pyproject.toml` là khối `P-PYTEST`, `.importlinter` là `cqrs.importlinter` với `myapp` đổi thành `billing`. Mã trong khung là bản đầy đủ của khối `CQRS-WIRING` (`create_app` nối hai handler, hai router, `error_handler`); luồng `POST /invoices` không gọi `PaymentPort`. Mọi lệnh đặt `PYTHONUTF8=1` và `PYTHONPATH=<khung>/src`; `lint-imports` gọi qua `py -c "from importlinter.cli import lint_imports_command as m; m()" --config .importlinter`.

| Lệnh | Kết quả |
|---|---|
| `lint-imports` (khung đúng) | exit 0; `Analyzed 56 files, 66 dependencies`; `7 kept, 0 broken` |
| `py -m pytest -q` (`--strict-markers`) | 12 passed |
| `py -m pytest -m unit -q` / `-m integration -q` | 9 passed, 3 deselected / 3 passed, 9 deselected (`POST /invoices` rồi `GET /invoices/{id}` qua `TestClient`, `404` cho id không có; adapter ghi lưu và đọc lại đúng aggregate; adapter đọc trả `InvoiceView` từ `text()`) |
| `py_compile` khối ```` ```python ```` của template và mọi `.py` của khung | 1 khối + 71 file, ok (`settings.py` chỉ compile, `pydantic_settings` chưa cài) |
| `grep -rnE "os\.(environ\|getenv)" src --include=*.py --exclude-dir=config` trên khung đúng | không khớp dòng nào |

Ca vi phạm (thêm một dòng import vào file nêu, chạy `lint-imports`, hoàn lại). Cột "Vỡ" dùng tên hiển thị của contract trong file; ca vỡ thêm contract trùng một phần hoặc vỡ qua chuỗi gián tiếp ghi đủ.

| Ca | Thêm vào | Exit | Vỡ |
|---|---|---|---|
| `domain` import `application` | `domain/model/invoice/invoice.py` import `billing.application.command.issue_invoice` | 1 | `cqrs-layers` |
| `domain` import `infrastructure` | import `…persistence.write.adapter` | 1 | `cqrs-layers`, `domain-independent`, `loi-khong-biet-kieu-bien`, `web-khong-goi-persistence` |
| `domain` import `sqlalchemy` / `fastapi` | `import sqlalchemy`, `import fastapi` | 1 | `domain-independent` |
| `application` import `sqlalchemy` / `fastapi` | `import sqlalchemy` ở command handler, `import fastapi` ở query handler | **0** | không contract nào vỡ |
| `query` import `domain.model` | query handler import `billing.domain.model.invoice.invoice` | **0** | không contract nào vỡ (ranh giới "đọc bỏ qua aggregate" chỉ là quy ước review) |
| `command` import `query` | command handler import `billing.application.query.get_invoice` | 1 | `command-query-tach-roi` |
| `query` import `command` | query handler import `billing.application.command.issue_invoice` | 1 | `command-query-tach-roi` |
| `web` import `persistence` | `web/mapper.py` import `…persistence.write.mapper` | 1 | `web-khong-goi-persistence` |
| `web` import `payment` | `web/mapper.py` import `…outbound.payment.http_adapter` | **0** | không contract nào vỡ |
| `pydantic_settings`/`dotenv` ngoài `config` | `application` import `pydantic_settings`; `web/schemas.py` import `dotenv`; `bootstrap/container.py` import `pydantic_settings` | 1 (cả ba) | `config-chi-o-config` |
| `pydantic_settings` trong `infrastructure/config/settings.py` | thêm `import pydantic_settings` | **0** | không contract nào vỡ (đúng thiết kế) |
| `shared` import `domain` | `shared/exception.py` import `billing.domain.exceptions` | 1 | `cqrs-layers`, `shared-doc-lap` |
| `shared` import `application` (layer trên) | import `billing.application.command.issue_invoice` | 1 | `cqrs-layers`, `shared-doc-lap` |
| `shared` import `sqlalchemy` | `import sqlalchemy` | 1 | `domain-independent` (gián tiếp: `domain` import `shared`), `shared-doc-lap` |
| `application` import `infrastructure` | command handler import `…persistence.write.adapter` | 1 | `cqrs-layers`, `loi-khong-biet-kieu-bien`, `web-khong-goi-persistence` |
| `domain` import `bootstrap` | `import billing.bootstrap.container` | 1 | `cqrs-layers`, `command-query-tach-roi`, `domain-independent`, `loi-khong-biet-kieu-bien`, `web-khong-goi-persistence` (qua `bootstrap` import `infrastructure`; chuỗi tới `command`/`query` đi qua `domain`) |
| `os.environ` trong `domain` | `import os` và `os.environ.get(...)` | **0** | không contract nào vỡ |

Phát hiện có từ trước, đã sửa trong template: bản cũ đặt cả hai `Protocol` ở `application/ports/outbound.py` và `InvoiceView` ở `application/query/get_invoice.py`. Dựng khung đúng bố trí đó (`outbound.py` import `InvoiceView` cho `InvoiceReadRepository`) thì `lint-imports` exit 1, `command-query-tach-roi` vỡ với chuỗi `billing.application.command.handlers.issue_invoice_handler -> billing.application.ports.outbound -> billing.application.query.get_invoice`. Chuyển `InvoiceReadRepository` sang `application/query/ports.py` (file `outbound.py` chỉ còn `InvoiceWriteRepository` và `PaymentPort`) thì exit 0, bảy contract kept; template đã đổi theo. Hai khẳng định cũ khác cũng không khớp file rule: không có contract nào chặn `query` import `domain.model` (bản cũ ghi "Query không đụng aggregate" là contract), và `web-khong-goi-persistence` chỉ chặn `web` ↔ `persistence`, không phải mọi cặp `inbound` ↔ `outbound`. Khối `[tool.importlinter]` tự dựng trong template cũ (bốn contract, tên `Hexagonal layers`, `forbidden` cho `application`) lệch file `cqrs.importlinter` (bảy contract) và đã gỡ. README Python ghi "Hexagonal+CQRS → cqrs.importlinter" nhưng file có bảy contract, không phải sáu như tóm tắt của task.

Chưa chạy: `BillingSettings` (thiếu `pydantic-settings`), `uvicorn src.main:app`, session async, DB server thật, ranh giới transaction ngoài một `commit` trong adapter ghi, `HttpPaymentAdapter` với mạng thật (chỉ `httpx.MockTransport`).

Đột biến trên pin (`test/content/backend-cross-cutting.pin.mjs`, bản copy ngoài repo `scratchpad/t22/mirror`, `pin_mut.mjs`): baseline 453 pass, 0 fail; cả 22 đột biến đều làm pin đỏ: đổi tên hàng contract (`command-query-tach-roi`, `shared-doc-lap`) và đổi tên contract trong `cqrs.importlinter`, bỏ nhãn `[Unverified]`, `application` phụ thuộc `infrastructure` trong bảng, đặt `InvoiceReadRepository` lại ở `ports/outbound.py`, thêm khối `[tool.importlinter]`, câu "`lint-imports` chặn" cho `application` hay cho `query` import aggregate, nói `application` là nguồn của `domain-independent`, bỏ `PYTHONUTF8=1`, đổi `settings.py` thành `config.py`, link rule hay link `cross-cutting` hay `python-clean` chết, đổi thư mục test trong `test-layout.md`, đổi `en.json`, bỏ ca `query` import `domain.model` exit 0, `BillingSettings` trong khối lắp ráp, nói `inbound` không import `outbound`, nhắc request/số task, bỏ cụm "kể cả gián tiếp" ở hàng `command-query-tach-roi`. Pin trước khi sửa template: 418 pass, 35 fail (thêm kiểm cho `python-hexagonal-cqrs` vào vòng chung `PY_KINDS`, thêm 2 kiểm chung cho cả ba template Python và 5 kiểm riêng CQRS).

## Chưa kiểm

- `[Unverified]` import-linter bản khác 2.13; project Python thật nhiều package; file `.importlinter` đặt trong `pyproject.toml`/`setup.cfg` thay vì file riêng.
- `os.environ`/`os.getenv` không bị import-linter bắt: đã thử trong `domain` ở các khung Hexagonal, Onion và CQRS (lint-imports vẫn exit 0, `grep` bắt đúng dòng); chưa thử trên project thật.
- Các đoạn mã Python khác của template (mapper, settings, error handler, pytest) chưa chạy: các mục trên chỉ chạy `lint-imports`; trừ khung của `python-clean`, `python-hexagonal-ddd`, `python-onion-ddd` và `python-hexagonal-cqrs` (các mục trên), nơi mapper, error handler và pytest đã chạy, còn `pydantic-settings` thì chưa.
