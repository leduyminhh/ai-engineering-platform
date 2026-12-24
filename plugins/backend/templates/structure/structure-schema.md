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
| `arch` | `onion-ddd`, `hexagonal-ddd`, `hexagonal-cqrs`, `clean` hoặc `layered`. Tên cũ `hexagonal-clean-cqrs` vẫn nhận, kèm cảnh báo "đã đổi tên thành hexagonal-cqrs"; tầng gốc chuẩn của `clean` là `entity`, `usecase`, `adapter`, `framework` |
| `basePackage` | `[a-z][a-z0-9_]*` nối bằng dấu chấm (`com.acme.billing`, `billing`) |
| `tree` | Mảng node gốc, không rỗng; cây tính từ thư mục package gốc |
| `name` (node) | Một đoạn thư mục, chỉ `[A-Za-z0-9._-]`, không phải dấu chấm thuần, không trùng tên anh em |
| `role` (node) | Chuỗi mô tả vai trò; tuỳ chọn |
| `kind` (node) | `module` hoặc `package` (mặc định `package`); `module` là module Maven con có `pom.xml` riêng (gồm `<bc>-shared`, `<bc>-feign-client`, `<bc>-event-contract` tuỳ chọn và `<bc>-inbound` của Hexagonal và CQRS khi có consumer hoặc scheduler). Module của hai biến thể (`<bc>-api-app`, `<bc>-worker-app`, `<bc>-adapter-<công nghệ>`; Onion `<bc>-web`, `<bc>-inbound`; Clean `<bc>-adapter-web`, `<bc>-adapter-inbound`) cũng là `kind: module` |
| `children` (node) | Mảng node con; tuỳ chọn |
| `holds` (node) | Mảng loại file node này được chứa, mỗi phần tử một trong `mapper`, `controller`, `entity`, `repository`, `dto`; tuỳ chọn. Có khoá thì `check-placement` kiểm hậu tố file (PL2); vắng khoá thì không kiểm |
| `limits` (gốc) | Object; tuỳ chọn. `maxFilesPerPackage` là số nguyên dương: một package vượt số file này thì `check-placement` cảnh báo (PL3). Không có số mặc định |

Giới hạn: độ sâu ≤ 8, tổng ≤ 500 node. Vi phạm là lỗi (exit 1). Thiếu hoặc đổi tên tầng gốc chuẩn của `arch` (`domain`, `application`, `infrastructure` với `onion-ddd`, `hexagonal-ddd`, `hexagonal-cqrs`; `entity`, `usecase`, `adapter`, `framework` với `clean`; tầng nằm ở gốc hoặc ngay dưới node `kind: module`) chỉ là cảnh báo, không chặn.

## Lệnh

```bash
node structure-tool.mjs check-structure project-knowledge/structure.json
node structure-tool.mjs markdown project-knowledge/structure.json
node structure-tool.mjs write-block project-knowledge/source-structure.md --block structure --from <file nội dung>
node structure-tool.mjs write-block CLAUDE.md --block structure --from <file nội dung> --max-lines 8
node structure-tool.mjs check-placement project-knowledge/structure.json --root . [--src <thư mục package gốc>]… [--since <ref>]
node structure-tool.mjs check-tests project-knowledge/structure.json --root . [--src <thư mục test package gốc>]…
```

`check-placement` kiểm file nguồn so với `structure.json`: PL1 thư mục chưa khai (lỗi), PL2 loại file không nằm trong `holds` của node (lỗi), PL3 package vượt `limits.maxFilesPerPackage` (cảnh báo). `--root` là thư mục project; thư mục package gốc tự tìm theo `basePackage`, thư mục có tên bắt đầu bằng dấu chấm bị bỏ qua khi dò (Java: `src/main/java/<basePackage>` trong từng module Maven; Python: `<root>/<basePackage>` hoặc `<root>/src/<basePackage>`), không thấy thì exit 2 và dùng `--src` chỉ thư mục package gốc. `--since <ref>` chỉ kiểm file thêm hoặc đổi tên so với `<ref>` (gồm file đã add chưa commit và file chưa track) và thêm PL4: node mới so với bản `structure.json` tại `<ref>` mà thiếu `role` thì cảnh báo; `<ref>` sai hoặc không phải kho git thì exit 2. Không `--since` thì kiểm cả cây, không chạy PL4.

`check-tests` kiểm vị trí file test chỉ bằng đường dẫn (không parse mã), theo chỗ đặt test ở `architecture/cross-cutting/test-layout.md`: T1 (lỗi) file `*IT.java` nằm trong gói lõi (`domain`, `application`; với `clean` là `entity`, `usecase`; `layered` không có lõi), Python là file `test_*.py` dưới `tests/integration/` mà gói rơi vào lõi đó; T2 (lỗi) file test nằm dưới gói không có node trong `structure.json` (tra node như PL1; file ngay ở gốc test package không bị kiểm). Mỗi file vi phạm in một dòng `LỖI <đường dẫn>: <lý do>`, exit 1 nếu có. Thư mục test package gốc tự tìm (Java: `src/test/java/<basePackage>` trong từng module Maven; Python: `<root>/tests`, bỏ đoạn `unit|integration` và đoạn `<basePackage>` đầu đường dẫn nếu có); không thấy thì exit 2 và dùng `--src`. Gói `architecture` của test ArchUnit (Java) được miễn T2 vì không có ở mã nguồn; gói chỉ có ở test khác (fixture, support…) phải khai thành node, nếu không T2 báo. `[Unverified]` chưa chạy trên project thật; chỉ có test đơn vị trên fixture tạm.

`write-block` chỉ ghi giữa `<!-- aip:<tên> begin -->` và `<!-- aip:<tên> end -->`; file chưa có marker thì thêm khối cuối file, file chưa tồn tại thì tạo, marker thiếu hoặc trùng thì từ chối. Chạy lại với cùng nội dung không đổi file.
