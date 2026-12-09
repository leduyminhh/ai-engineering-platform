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

## Chưa kiểm

- `[Unverified]` import-linter bản khác 2.13; project Python thật nhiều package; file `.importlinter` đặt trong `pyproject.toml`/`setup.cfg` thay vì file riêng.
- `[Inference]` `os.environ`/`os.getenv` không bị import-linter bắt: chưa thử một file dùng `os.environ`; lệnh `grep` trong README chưa chạy trên cây thật.
- Các đoạn mã Python khác của template (mapper, settings, error handler, pytest) chưa chạy: spike này chỉ chạy `lint-imports`.
