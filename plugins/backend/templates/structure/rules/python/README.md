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
domain (dưới cùng) không thể import application/infrastructure. Cả ba file đều có thêm contract
`forbidden` cấm domain import `infrastructure`, `sqlalchemy`, `fastapi`, để bắt phụ thuộc framework
mà `layers` không thấy.

- Onion+DDD → `onion.importlinter`
- Hexagonal+DDD → `hexagonal.importlinter`
- Hexagonal/Clean+CQRS → `cqrs.importlinter`

Mapper là module hàm thuần trong `infrastructure/.../mapper.py` (co-locate cạnh adapter dùng
nó). Contract `layers` sẵn có đã chặn domain phụ thuộc mapper (mapper ở infra = tầng ngoài),
không cần contract mới.

## Rule mapper (P-M1, M2)

Định nghĩa mapper (module `mapper.py` gồm hàm thuần) và kiểu biên (Pydantic schema, row SQLAlchemy) ở `architecture/ARD.md` mục 5. Mỗi file thêm hai contract:

- `loi-khong-biet-kieu-bien` (P-M1): `domain`, `application` không import `infrastructure.inbound.web` và `infrastructure.outbound.persistence`. Một phần trùng contract `layers`; giữ để lỗi nêu đúng ranh giới.
- `web-khong-goi-persistence` (M2): `infrastructure.inbound.web` và `infrastructure.outbound.persistence` không import nhau (contract `layers` coi cả `infrastructure` là một tầng nên không bắt).

Python không có tương đương rule M1 của ArchUnit (import-linter chỉ thấy import, không thấy ai gọi cái gì), và không có contract M3 (mapper chỉ dịch dữ liệu): `mapper.py` chưa có ở khung rỗng nên contract trỏ vào nó làm `lint-imports` báo module không tồn tại. Chuyển đổi nằm ngoài mapper và mapper chứa nghiệp vụ do review Trục 2 của `backend-code-review` soát. Sửa các đường dẫn `infrastructure.inbound.web` và `infrastructure.outbound.persistence` cho khớp `project-knowledge/structure.json` của project.

**Chưa chạy thật (2026-12-09):** máy dựng không có Python, nên hai contract mới chưa được chạy bằng `lint-imports`; kiểm lần đầu khi cài `import-linter` (fixture: `application` import module schema của `web` phải ra exit khác 0, `web` import `persistence` phải ra exit khác 0, khung đúng ra exit 0).
