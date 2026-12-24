# Requirement: biến thể và phần còn thiếu của 4 template cấu trúc Java

## Yêu cầu gốc

Hệ thống PHẢI bổ sung các đề xuất P3–P8 của [report so sánh template](../2026-12-24-template-structure-compare/report.md) (mục 4; lệch A1–A8 ở mục 3.1) vào bốn template `java-clean`, `java-hexagonal-ddd`, `java-hexagonal-cqrs`, `java-onion-ddd`, kèm rule ArchUnit mẫu và fixture cho phần mới.

## Bối cảnh

- Report rút từ một project (`be-bulk-file-service`). P1, P2, P9 đã làm ở commit `197dcb1c`, `39ea5a89`; không làm lại.
- Template hiện chưa nêu chỗ đặt consumer/scheduler, migration, contract bất đồng bộ, exception và policy tầng application, kiểu đi kèm port; chưa có biến thể nhiều deployable và adapter tách module.

## Ràng buộc

- Cách đưa (người dùng chốt): P5, P6, P7, P8 vào thẳng cây mặc định; P3, P4 là mục "Biến thể" có điều kiện dùng.
- Python template ngoài phạm vi (ghi follow-up).
- Pin trong `test/content/backend-cross-cutting.pin.mjs` vẫn áp: 13 mục H2 của template giữ nguyên; `test-layout.md`, `configuration.md`, `exceptions-i18n.md` không quá 150 dòng; `java-clean.template.md` 200–400 dòng.
- Bump `plugins/backend/.manifest.json` một lần cho cả nhánh.

## Tiêu chí chấp nhận

"Bốn template" là bốn file `plugins/backend/templates/architecture/java-*.template.md`.

### 1. Biến thể nhiều deployable (P3) và adapter tách module (P4)

- [ ] **AC1.1** — Given bốn template When đọc mục Architecture Then mỗi file có một mục H3 bắt đầu bằng `Biến thể: nhiều deployable`, nêu điều kiện dùng, `<bc>-api-app`, `<bc>-worker-app`, `bootstrap` không có `main()` và `application.yml`, và test kiến trúc ở mỗi app.
- [ ] **AC1.2** — Given bốn template When đọc mục Architecture Then mỗi file có một mục H3 bắt đầu bằng `Biến thể: adapter ra theo công nghệ`, nêu điều kiện dùng, tên `<bc>-adapter-<công nghệ>`, package giữ nguyên và rule chặn các adapter gọi nhau.
- [ ] **AC1.3** — Given `ARD.md` mục 5, `cross-cutting/configuration.md`, `cross-cutting/test-layout.md` When đọc Then cả ba nêu trường hợp nhiều deployable (chỗ đặt `application.yml` và test kiến trúc) và không còn câu khẳng định không điều kiện rằng `application.yml` chỉ ở `bootstrap`.

### 2. Inbound không phải web (P5)

- [ ] **AC2.1** — Given bốn template When đọc khối cây (`*-TREE`) Then mỗi cây có chỗ đặt consumer và scheduler điều phối use case theo bảng P5 của `design.md`, và giữ `OutboxRelay` ở adapter ra kèm lời phân biệt scheduler kỹ thuật với scheduler inbound.
- [ ] **AC2.2** — Given fixture consumer gọi adapter ra When chạy rule của từng kiểu (`hexagonal-ddd`, `hexagonal-cqrs`, `onion-ddd`, `clean`) Then rule inbound đỏ và thông báo nêu tên class vi phạm; fixture bố cục đúng thì xanh.
- [ ] **AC2.3** — Given fixture `application` phụ thuộc `..inbound..` When chạy rule Hexagonal và CQRS Then `loiKhongPhuThuocAdapter` đỏ; fixture `shared` phụ thuộc `..inbound..` thì `sharedDocLap` đỏ.

### 3. Migration (P6) và contract bất đồng bộ (P7)

- [ ] **AC3.1** — Given bốn khối cây When đọc Then mỗi cây có `db/migration/V1__*.sql` trong resources của module persistence và mục biến thể P4 nêu module giữ migration.
- [ ] **AC3.2** — Given bốn khối cây When đọc Then mỗi cây có module `billing-event-contract` gồm `.avsc`, JSON Schema và `docs/topics.md`, gắn điều kiện dùng.
- [ ] **AC3.3** — Given bốn bảng "Chiều phụ thuộc" When đọc Then có hàng `billing-event-contract` không phụ thuộc module BC nào; không hàng `domain`/`entity`, `application`/`usecase`, `api-contract` nào khai nó.
- [ ] **AC3.4** — Given `ARD.md` mục 6 When đọc Then có phần contract bất đồng bộ: chỗ đặt schema, tài liệu topic, quan hệ với `api-contract`, service tiêu thụ phụ thuộc artifact nào.

### 4. Exception, policy, kiểu đi kèm port (P8)

- [ ] **AC4.1** — Given bốn khối cây When đọc Then mỗi cây có exception tầng application, package `policy` ở tầng use case và ví dụ kiểu đi kèm port (`*Query`, `*Result` ở cửa vào; kiểu như `Page` ở cửa ra), theo bảng P8 của `design.md`.
- [ ] **AC4.2** — Given fixture CQRS có class ở `application.exception` và `application.policy` When chạy `CqrsArchitectureTest` Then `moiLopThuocMotTang` xanh.

### 5. Adapter không gọi nhau và test riêng mỗi app (rule)

- [ ] **AC5.1** — Given fixture hai package adapter ra phụ thuộc nhau When chạy rule của từng kiểu trong bốn kiểu Then rule adapter đỏ; fixture bố cục đúng (gồm dependency tới gói `config`) thì xanh.
- [ ] **AC5.2** — Given hai tập class mô phỏng classpath của hai app dùng chung lõi When chạy rule trên từng tập Then tập app đúng xanh và tập app có consumer gọi adapter ra đỏ.

### 6. Kiểm chứng toàn nhánh

- [ ] **AC6.1** — Given nhánh đã xong When chạy `mvn -q -f docs/requests/2026-12-24-template-structure-compare/research/spike-java/pom.xml clean test` Then exit 0 với 50 test. `calc: 37 + 4 + 4 + 2 + 2 + 1 = 50`
- [ ] **AC6.2** — Given nhánh đã xong When chạy `npm run build`, `node test/validate.mjs` và `npm test` Then cả ba exit 0.
- [ ] **AC6.3** — Given `plugins/backend/.manifest.json` ở `1.23.0` trên `master` When nhánh xong Then version là `1.24.0` và lock version khớp build (`node cli/lib/versions.mjs --lock` đã chạy).
