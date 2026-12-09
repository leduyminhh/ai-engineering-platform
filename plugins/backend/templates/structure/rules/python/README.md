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

**Chưa chạy thật (2026-12-09):** máy dựng không có Python, nên hai contract mới chưa được chạy bằng `lint-imports`; kiểm lần đầu khi cài `import-linter` (fixture: `application` import module schema của `web` phải ra exit khác 0, `web` import `persistence` phải ra exit khác 0, khung đúng ra exit 0).

## Rule cấu hình và shared (`config-chi-o-config`, `shared-doc-lap`)

Cả bốn file thêm hai contract; `myapp.shared` đứng cuối contract `layers` (xoá dòng này nếu project không có package `shared`):

- `config-chi-o-config`: `pydantic_settings` và `dotenv` chỉ được import ở gói `config` (`infrastructure.config`; Clean: `adapter.config` và `framework.config`). Dùng `ignore_imports` với ký tự `*`, kèm `unmatched_ignore_imports_alerting = none` để dòng không khớp (khung chưa import `dotenv`) không làm contract đỏ. `[Inference]` `*` chỉ thay một đoạn tên, nên `config` phải là thư mục có file con trực tiếp (`config/settings.py`); cú pháp `*`, tên khoá và hiệu lực của `none` chưa kiểm.
- `shared-doc-lap`: `myapp.shared` không import tầng nghiệp vụ, `sqlalchemy`, `fastapi`.

Giới hạn: `os.environ` và `os.getenv` import-linter không bắt được; `[Inference]` vì nó dựng đồ thị từ câu lệnh import. Kiểm bằng grep, kết quả phải rỗng:

```bash
grep -rnE "os\.(environ|getenv)" src --include=*.py --exclude-dir=config
```

Regex không khớp `from os import environ` hay `getattr(os, "environ")`.

**Chưa chạy thật (2026-12-09):** các contract này và `clean.importlinter` chưa được chạy bằng `lint-imports` (máy dựng không có Python). Fixture dự kiến: module ngoài `config` import `pydantic_settings` phải ra exit khác 0; `shared` import `domain` hoặc `sqlalchemy` phải ra exit khác 0; Clean: `entity` import `usecase` và `usecase` import `adapter` phải ra exit khác 0; khung đúng ra exit 0.
