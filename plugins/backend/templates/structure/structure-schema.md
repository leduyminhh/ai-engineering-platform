# Schema `structure.json`

Cấu trúc thư mục nguồn đã chốt của project backend, đặt ở `project-knowledge/structure.json`. `structure-tool.mjs check-structure` kiểm file này.

```json
{
  "version": 1,
  "stack": "java",
  "arch": "hexagonal-ddd",
  "basePackage": "com.acme.billing",
  "tree": [
    {
      "name": "domain",
      "role": "Mô hình nghiệp vụ, không phụ thuộc framework",
      "children": [{ "name": "invoice", "role": "Aggregate Invoice và value object" }]
    },
    { "name": "application", "role": "Use case và port" },
    { "name": "infrastructure", "role": "Adapter: persistence, web, messaging" }
  ]
}
```

| Trường | Ràng buộc |
|---|---|
| `version` | `1` |
| `stack` | `java` hoặc `python` |
| `arch` | `onion-ddd`, `hexagonal-ddd`, `hexagonal-clean-cqrs` hoặc `layered` |
| `basePackage` | `[a-z][a-z0-9_]*` nối bằng dấu chấm (`com.acme.billing`, `billing`) |
| `tree` | Mảng node gốc, không rỗng; cây tính từ thư mục package gốc |
| `name` (node) | Một đoạn thư mục, chỉ `[A-Za-z0-9._-]`, không phải dấu chấm thuần, không trùng tên anh em |
| `role` (node) | Chuỗi mô tả vai trò; tuỳ chọn |
| `kind` (node) | `module` hoặc `package` (mặc định `package`); `module` là module Maven con có `pom.xml` riêng |
| `children` (node) | Mảng node con; tuỳ chọn |
| `holds` (node) | Mảng loại file node này được chứa, mỗi phần tử một trong `mapper`, `controller`, `entity`, `repository`, `dto`; tuỳ chọn. Có khoá thì `check-placement` kiểm hậu tố file (PL2); vắng khoá thì không kiểm |
| `limits` (gốc) | Object; tuỳ chọn. `maxFilesPerPackage` là số nguyên dương: một package vượt số file này thì `check-placement` cảnh báo (PL3). Không có số mặc định |

Giới hạn: độ sâu ≤ 8, tổng ≤ 500 node. Vi phạm là lỗi (exit 1). Thiếu hoặc đổi tên tầng gốc chuẩn của `arch` (`domain`, `application`, `infrastructure` với ba arch DDD/Hexagonal; tầng nằm ở gốc hoặc ngay dưới node `kind: module`) chỉ là cảnh báo, không chặn.

## Lệnh

```bash
node structure-tool.mjs check-structure project-knowledge/structure.json
node structure-tool.mjs markdown project-knowledge/structure.json
node structure-tool.mjs write-block project-knowledge/source-structure.md --block structure --from <file nội dung>
node structure-tool.mjs write-block CLAUDE.md --block structure --from <file nội dung> --max-lines 8
```

`write-block` chỉ ghi giữa `<!-- aip:<tên> begin -->` và `<!-- aip:<tên> end -->`; file chưa có marker thì thêm khối cuối file, file chưa tồn tại thì tạo, marker thiếu hoặc trùng thì từ chối. Chạy lại với cùng nội dung không đổi file.
