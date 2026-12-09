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
