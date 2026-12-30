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
| `onion.importlinter` | exit 0 | 7 kept | exit 1 — chỉ `Inbound adapter khong goi thang outbound adapter` broken (`myapp.infrastructure.inbound.messaging -> myapp.infrastructure.outbound.persistence`) |
| `hexagonal.importlinter` | exit 0 | 7 kept | exit 1 — chỉ `Inbound adapter khong goi thang outbound adapter` broken (`myapp.infrastructure.inbound.messaging -> myapp.infrastructure.outbound.persistence`) |

Ghi chú:

- Ca âm cả bốn kiểu xác nhận contract mới bắt consumer import thẳng adapter ra và không làm contract khác đỏ.
- Fixture dùng gói `myapp` khớp `root_package` trong file `.importlinter`; `PYTHONPATH` trỏ thư mục cha của gói `myapp`.
- Cả 4 file chạy được với `lint-imports 2.13` mà không cần thêm gói ngoài; `include_external_packages = True` không gây lỗi khi không có `sqlalchemy`/`fastapi`.

## Chạy lại cuối — Task 22 (2026-12-30)

Fixture gốc `aip-p3a-fixture` đã bị sửa consumer/scheduler ở các lượt trước, nên Task 22 chép sang fixture mới `C:/Users/ldmle/AppData/Local/Temp/aip-p3a-fixture-t22` (ca âm) và `.../aip-p3a-fixture-t22-pos` (ca dương, consumer/scheduler rỗng). Lệnh cho từng `<kind>`:

```bash
PYTHONPATH="C:/Users/ldmle/AppData/Local/Temp/aip-p3a-fixture-t22-pos/<kind>" PYTHONUTF8=1 "C:/Users/ldmle/AppData/Local/Packages/PythonSoftwareFoundation.Python.3.13_qbz5n2kfra8p0/LocalCache/local-packages/Python313/Scripts/lint-imports.exe" --config "C:/Users/ldmle/AppData/Local/Temp/aip-p3a-fixture-t22-pos/<kind>/.importlinter" --no-cache
```

| `<kind>` | Dương (exit / kept / broken / dependencies) | Âm (exit / kept / broken) |
|---|---|---|
| `cqrs` | exit 0 / 8 / 0 / 0 | exit 1 / 7 / 1 |
| `clean` | exit 0 / 7 / 0 / 0 | exit 1 / 6 / 1 |
| `onion` | exit 0 / 7 / 0 / 0 | exit 1 / 6 / 1 |
| `hexagonal` | exit 0 / 7 / 0 / 0 | exit 1 / 6 / 1 |

Ghi chú:

- Ca dương là khung thư mục rỗng (analyzed 19/16/18/18 file, **0 dependencies**), nên chỉ chứng minh contract không đỏ trên cây rỗng; ca âm thêm một import cấm duy nhất trong `consumer.py` và xác nhận chỉ contract `Inbound adapter khong goi thang outbound adapter` đỏ, bốn kiểu đều chạy được.
- `PYTHONUTF8=1` cần cho output tiếng Việt trên console Windows; `--no-cache` tránh dùng cache của fixture cũ.
