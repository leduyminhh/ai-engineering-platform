# Kiểm ranh giới kiến trúc bằng import-linter (Python)

Cài (dev): `pip install import-linter` (hoặc thêm vào nhóm dev của `pyproject.toml`).

Các file nằm ở `structure/rules/python/` cạnh `SKILL.md` (bản build chép kèm skill). Copy contract
tương ứng kiểu đích vào `setup.cfg` / `.importlinter` / `pyproject.toml` (`[tool.importlinter]`) và
đổi `myapp` thành `basePackage` trong `project-knowledge/structure.json` (project chưa có file này
thì dùng package gốc thật của project); file chép tĩnh theo kiểu đích, chỉ thay `basePackage`. Chạy:

```bash
lint-imports
```

Lệnh này là CỔNG G4 (bước 8); đưa vào CI để làm gate thường trực. Contract "layers" hiểu
theo thứ tự trên→dưới = ngoài→trong: tầng trên được import tầng dưới, KHÔNG ngược lại — nên
domain (dưới cùng) không thể import application/infrastructure. Cả bốn file đều có thêm contract
`forbidden` cấm domain (Clean: `entity` và `usecase`) import `infrastructure` (Clean: `adapter`, `framework`),
`sqlalchemy`, `fastapi`, để bắt phụ thuộc framework mà `layers` không thấy.

- Onion+DDD → `onion.importlinter`
- Hexagonal+DDD → `hexagonal.importlinter`
- Hexagonal+CQRS → `cqrs.importlinter`
- Clean → `clean.importlinter` (tầng `framework > adapter > usecase > entity`)

Mapper là module hàm thuần trong `infrastructure/.../mapper.py` (co-locate cạnh adapter dùng
nó). Contract `layers` sẵn có đã chặn domain phụ thuộc mapper (mapper ở infra = tầng ngoài),
không cần contract mới.

## Rule mapper (P-M1, M2)

Định nghĩa mapper (module `mapper.py` gồm hàm thuần) và kiểu biên (Pydantic schema, row SQLAlchemy) ở `architecture/ARD.md` mục 5. Mỗi file thêm hai contract:

- `loi-khong-biet-kieu-bien` (P-M1): `domain`, `application` không import `infrastructure.inbound.web` và `infrastructure.outbound.persistence`. Một phần trùng contract `layers`; giữ để lỗi nêu đúng ranh giới.
- `web-khong-goi-persistence` (M2): `infrastructure.inbound.web` và `infrastructure.outbound.persistence` không import nhau (contract `layers` coi cả `infrastructure` là một tầng nên không bắt).

Python không có tương đương rule M1 của ArchUnit (import-linter chỉ thấy import, không thấy ai gọi cái gì), và không có contract M3 (mapper chỉ dịch dữ liệu): `mapper.py` chưa có ở khung rỗng nên contract trỏ vào nó làm `lint-imports` báo module không tồn tại. Chuyển đổi nằm ngoài mapper và mapper chứa nghiệp vụ do review Trục 2 của `backend-code-review` soát. Sửa các đường dẫn `infrastructure.inbound.web` và `infrastructure.outbound.persistence` cho khớp `project-knowledge/structure.json` của project. `clean.importlinter` dùng `entity` và `usecase` làm nguồn, `adapter.web` và `adapter.persistence` làm đích (một gói `adapter` chứa cả hai).

## Rule inbound không gọi thẳng outbound (`inbound-khong-goi-outbound`)

Thêm cho P5 (consumer, scheduler ngoài web): `inbound-khong-goi-outbound` là contract `forbidden` với nguồn là adapter vào không phải web (`myapp.infrastructure.inbound.messaging` và `myapp.infrastructure.inbound.scheduler`; Clean: `myapp.adapter.messaging`, `myapp.adapter.scheduler`) và đích là adapter ra (persistence, messaging/publisher, payment; Onion thêm event). `layers` coi cả `infrastructure` (Clean: `adapter`) là một tầng nên không bắt được consumer/scheduler gọi thẳng adapter ra; contract này chặn riêng. `web-khong-goi-persistence` chỉ chặn web ↔ persistence, không phải mọi cặp inbound/outbound. Cả bốn file sau khi thêm có 7 contract (cqrs 8, thêm `command-query-tach-roi`). Danh sách module khớp cây template; project chưa có gói nào trong số đó thì bỏ dòng tương ứng (import-linter báo module không tồn tại).

## Rule cấu hình và shared (`config-chi-o-config`, `shared-doc-lap`)

Cả bốn file thêm hai contract; `(myapp.shared)` đứng cuối contract `layers` trong ngoặc, là layer tuỳ chọn nên project chưa có package `shared` vẫn chạy được:

- `config-chi-o-config`: `pydantic_settings` và `dotenv` chỉ được import ở gói `config` (`infrastructure.config`; Clean: `adapter.config` và `framework.config`). Dùng `ignore_imports` với `**` (mọi module con của gói `config`), kèm `unmatched_ignore_imports_alerting = none`: bỏ dòng này thì dòng ignore không khớp (khung chưa import `dotenv`) làm contract báo lỗi. `config` phải là thư mục (`config/settings.py`); module đơn `config.py` không khớp `config.**` nên bị báo vi phạm.
- `shared-doc-lap`: `myapp.shared` không import tầng nghiệp vụ, `sqlalchemy`, `fastapi`. Project không có package `shared` thì xoá contract này, nếu không `lint-imports` báo module không tồn tại.

Giới hạn: `os.environ` và `os.getenv` import-linter không bắt được; `[Inference]` vì nó dựng đồ thị từ câu lệnh import (chưa thử một file dùng `os.environ` để xác nhận). Kiểm bằng grep, kết quả phải rỗng:

```bash
grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config
```

Regex không khớp `from os import environ` hay `getattr(os, "environ")`.

**Đã chạy thật (2026-12-09)** bằng `lint-imports` 2.13 (Python 3.13) trên khung tối thiểu cho từng file `.importlinter`: khung đúng ra exit 0; mỗi vi phạm làm đúng contract của nó báo lỗi (Clean: `entity` import `usecase`, `usecase` import `adapter`, `web` import `persistence`, `usecase` import `sqlalchemy` hay `pydantic_settings`, `shared` import `entity`; ba file kia tương tự; CQRS thêm `command` import `query`). Chưa chạy trên project thật. Ba điều rút ra từ lần chạy:

- Trên Windows, `lint-imports` đọc file cấu hình bằng codec hệ thống: comment tiếng Việt làm lệnh lỗi `'charmap' codec can't decode`. Đặt `PYTHONUTF8=1` (PowerShell: `$env:PYTHONUTF8 = "1"`) trước khi chạy.
- `unmatched_ignore_imports_alerting = none` là bắt buộc ở `config-chi-o-config` (xem trên).
- Hai gói `framework`/`adapter` của Clean và `infrastructure` của ba kiểu kia phải khớp tên gói thật trong project, nếu không contract báo module không tồn tại.

**Đã chạy lại 2026-12-30 (P3a):** `lint-imports` 2.13 (Python 3.13) trên khung tối thiểu ngoài repo cho cả bốn file: khung đúng exit 0 (cqrs 8 contract kept; onion, hexagonal, clean 7 kept); thêm import `outbound.persistence` vào consumer/scheduler làm `inbound-khong-goi-outbound` đỏ, exit 1, chỉ contract đó broken. Chi tiết lệnh và exit code ở `research/rules-python.md` của request 2026-12-30-backend-enrich.
