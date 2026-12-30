# Fixture import-linter — contract `inbound-khong-goi-outbound`

Ngày chạy: 2026-12-30. Máy: Windows 11, `py` = Python 3.13.14, `import-linter` 2.13 (đường dẫn exe: `C:/Users/ldmle/AppData/Local/Packages/PythonSoftwareFoundation.Python.3.13_qbz5n2kfra8p0/LocalCache/local-packages/Python313/Scripts/lint-imports.exe`).

Fixture dựng ngoài repo tại `C:/Users/ldmle/AppData/Local/Temp/aip-p3a-fixture/<kind>/` (gói `myapp` tối thiểu với các thư mục contract trỏ tới, copy nguyên file `.importlinter` tương ứng). Lệnh mẫu (chạy cho từng `<kind>`):

```
PYTHONPATH="C:/Users/ldmle/AppData/Local/Temp/aip-p3a-fixture/<kind>" PYTHONUTF8=1 <lint-imports.exe> --config ".../<kind>/.importlinter" --no-cache
```

| File | Fixture đúng | Số contract kept | Fixture vi phạm (consumer/scheduler import `outbound.persistence` / `adapter.persistence`) |
|---|---|---|---|
| `cqrs.importlinter` | exit 0 | 8 kept | exit 1 — chỉ `Inbound adapter khong goi thang outbound adapter` broken (`myapp.infrastructure.inbound.messaging -> myapp.infrastructure.outbound.persistence`) |
| `clean.importlinter` | exit 0 | 7 kept | exit 1 — chỉ `Inbound adapter khong goi thang outbound adapter` broken (`myapp.adapter.messaging -> myapp.adapter.persistence`) |
| `onion.importlinter` | exit 0 | 7 kept | chưa chạy lại ca âm riêng cho onion (cấu trúc nguồn/đích cùng dạng cqrs; thêm `outbound.event` vào forbidden) |
| `hexagonal.importlinter` | exit 0 | 7 kept | chưa chạy lại ca âm riêng cho hexagonal (cùng dạng cqrs) |

Ghi chú:

- Ca âm cqrs/clean xác nhận contract mới bắt consumer import thẳng adapter ra và không làm contract khác đỏ.
- Fixture dùng gói `myapp` khớp `root_package` trong file `.importlinter`; `PYTHONPATH` trỏ thư mục cha của gói `myapp`.
- Cả 4 file chạy được với `lint-imports 2.13` mà không cần thêm gói ngoài; `include_external_packages = True` không gây lỗi khi không có `sqlalchemy`/`fastapi`.
