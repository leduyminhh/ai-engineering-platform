# [Chưa kiểm chứng đầy đủ] Template cấu trúc của aip so với be-bulk-file-service

## Phạm vi bằng chứng

- **Phía aip:** đọc trực tiếp template, skill và rule trong repo này.
- **Phía project:** chỉ có danh sách file được git theo dõi (`git ls-files`). aip-gate (`confined`) chặn đọc nội dung `E:\Mine\BE\be-bulk-file-service`, nên chưa đọc `pom.xml`, file Java, `application.yml`, `project-knowledge/` hay ADR của project.
- Nhận định về việc file nào **có hay không có** dựa trên danh sách đó. Nhận định về phụ thuộc giữa module, nội dung class và hành vi đều gắn [Inference] hoặc [Unverified].

## 1. Các template hiện có

Đường dẫn trong bảng tính từ `plugins/`, trừ khi ghi khác.

| Kiến trúc | Ngôn ngữ | File nguồn | Cây thư mục tóm tắt |
|---|---|---|---|
| Onion + DDD | Java (Maven) | `backend/templates/architecture/java-onion-ddd.template.md` | module `api-contract`, `domain`, `application`, `infrastructure`, `bootstrap` (+ `shared`, `feign-client` tuỳ chọn). Web nằm trong `infrastructure` |
| Hexagonal + DDD | Java | `.../java-hexagonal-ddd.template.md` | như trên, thêm module `web-api`; `application/{port/in,port/out,service}`; `infrastructure/out/{persistence,messaging,storage,...}` |
| Hexagonal + CQRS | Java | `.../java-hexagonal-cqrs.template.md` | 6 module; `application/{command,query,port/out}`; `persistence/{write,read}` |
| Clean | Java | `.../java-clean.template.md` | module `api-contract`, `entity`, `usecase`, `adapter`, `framework`, `bootstrap` (+ tuỳ chọn) |
| Onion + DDD | Python | `.../python-onion-ddd.template.md` | `src/<bc>/{domain,application,infrastructure/{inbound,outbound},bootstrap,shared}`, `tests/{unit,integration}` |
| Hexagonal + DDD | Python | `.../python-hexagonal-ddd.template.md` | như trên; `application/{ports,services}` |
| Hexagonal + CQRS | Python | `.../python-hexagonal-cqrs.template.md` | `application/{command,query,ports}`, `persistence/{write,read}` |
| Clean | Python | `.../python-clean.template.md` | `src/<bc>/{entity,usecase,adapter,framework,shared}` |
| Layered | Java, Python | không có template | dựng theo lựa chọn của người dùng, không có rule |
| Feature-Based | React | `frontend/templates/architecture/react-feature-based.template.md` | `src/{app,features/<x>,components,hooks,lib,stores,config,types,utils,testing}` |
| Feature-Sliced Design | React | `.../react-fsd.template.md` | `src/{app,pages,widgets,features,entities,shared}` |
| Micro-Frontend | React | `.../react-micro-frontend.template.md` | `apps/{host,<remote>}`, `packages/{ui-kit,contracts,shared-config,testing}`, `e2e/` |

Đi kèm: quy ước cắt ngang (`backend/templates/architecture/cross-cutting/`), rule ArchUnit và import-linter (`backend/templates/structure/rules/`). `templates/init/CLAUDE.md` và `templates/init-minimal/CLAUDE.md` ở gốc repo là khung file chỉ dẫn, không mô tả cây mã nguồn; khối `structure` trong `CLAUDE.md` do skill `*-init` ghi.

## 2. Project đang theo kiến trúc nào

[Inference] **Hexagonal + DDD, không CQRS.** Template gần nhất: `java-hexagonal-ddd.template.md`.

| Dấu hiệu | Bằng chứng (đường dẫn trong project) |
|---|---|
| Driving port | `bulk-file-application/src/main/java/com/platform/bulkfile/application/port/in/ConfirmUploadUseCase.java` |
| Driven port | `.../application/port/out/FileStoragePort.java`, `FileJobRepositoryPort.java` |
| Application service | `.../application/service/ConfirmUploadService.java` |
| Adapter ra theo công nghệ | `bulk-file-adapter-storage-minio/.../MinioFileStorageAdapter.java`, `bulk-file-adapter-persistence-jpa/.../adapter/FileJobRepositoryAdapter.java` |
| Domain có VO và domain service | `bulk-file-domain/.../domain/vo/FileJobId.java`, `.../domain/service/FileJobDomainService.java` |
| Test ranh giới | `bulk-file-bootstrap/src/test/java/com/platform/bulkfile/architecture/HexagonalArchitectureTest.java` |
| Không tách ghi/đọc | một `FileJobRepositoryPort.java`, không có package `command/`, `query/` |

Cây rút gọn:

```
bulk-file-domain/            model/ vo/ enums/ exception/ service/
bulk-file-application/       port/in/ port/out/ service/ exception/ config/
bulk-file-adapter-persistence-jpa/   adapter/ entity/ repository/  + db/migration/
bulk-file-adapter-messaging-kafka/   publisher + consumer
bulk-file-adapter-storage-minio/ , -parser/ , -progress/
bulk-file-api-service/       controller/ dto/              (deployable)
bulk-file-worker-service/    saga/{command,event,factory,kafka,payload,spi}  (deployable)
bulk-file-bootstrap/         UseCaseConfig, env/            (không có lớp *Application)
bulk-file-contracts/         src/main/avro/, validation/, docs/topics.md
bulk-file-common/            chỉ có package-info.java
bulk-file-python-worker/     bulk_file_worker/, tests/
```

## 3. Bảng lệch

### 3.1. Project có, template không có hoặc làm khác

| # | Project | Template hexagonal | Đánh giá |
|---|---|---|---|
| A1 | 5 module `bulk-file-adapter-*`, package `...bulkfile.adapter.*` | một module `infrastructure`, chia `out/<loại>/` | **Template nên học** (biến thể tuỳ chọn) |
| A2 | 2 deployable (`api-service`, `worker-service`), mỗi cái có lớp `*Application` và `application.yml`; [Inference] `bootstrap` chỉ wiring | một `bootstrap` có `main()` và là nơi duy nhất có `application.yml` | **Template nên học** |
| A3 | test kiến trúc riêng cho inbound từng service (`ApiInboundArchitectureTest`, `WorkerInboundArchitectureTest`) | chỉ đặt ở `bootstrap` | **Template nên học**, đi cùng A2 |
| A4 | consumer: `KafkaFileJobConsumer` (cùng module với publisher), `SagaResultConsumer` (trong `worker-service`) | cây không có chỗ cho inbound ngoài web | Template thiếu. [Inference] Đặt consumer chung module adapter ra là lệch ý "thêm consumer = thêm adapter vào" của template; chưa kết luận |
| A5 | `src/main/resources/db/migration/V1..V3` trong module persistence | cây không có migration | **Template nên học** |
| A6 | module `bulk-file-contracts`: Avro, JSON Schema, `docs/topics.md` | `api-contract` chỉ có DTO và `@HttpExchange` | **Template nên học** |
| A7 | `application/exception/`, `application/config/BulkFilePolicy.java` | không nêu chỗ đặt | [Inference] Template nên nêu |
| A8 | `port/in` chứa `*Query`, `*Result`; `port/out` chứa `Page`, `PresignedUpload`, `ProgressSnapshot` | chỉ nhắc `Command` và `Port` | [Inference] Template nên nêu |
| A9 | saga trong `worker-service/.../saga/`, store ở `JpaSagaEventStore.java`, `JpaSagaInstanceStore.java`, `InMemory*Store.java` | không có saga | Chưa kết luận. [Inference] Interface store đến từ thư viện ngoài vì repo không có file khai báo |
| A10 | Python worker phẳng trong cùng repo (`requirements.txt`, không `src/`) | template Python mô tả một Bounded Context đủ tầng | Chưa kết luận; worker nhỏ có thể không cần phân tầng |

### 3.2. Template có, project không có hoặc làm khác

| # | Template | Project | Đánh giá |
|---|---|---|---|
| B1 | `mapper/` riêng cạnh adapter (bắt buộc với Java) | `FileJobEntityMapper` nằm trong `entity/`, `UploadApiMapper` trong `controller/` | Project lệch chuẩn aip |
| B2 | exception theo key, bundle `i18n/`, `advice/` | không có `messages*.properties`; `ApiExceptionHandler` trong `controller/` | [Inference] Project chưa theo quy ước này |
| B3 | `shared` chứa `KeyedException`, util | `bulk-file-common` chỉ có `package-info.java` | [Inference] Module thừa, nên dùng hoặc bỏ |
| B4 | `*Properties` ở package `config` | `MinioProperties`, `MinioConfig` ở gốc package adapter | Lệch nhẹ |
| B5 | `CrossCuttingArchitectureTest` | không có file này | Project thiếu |
| B6 | `project-knowledge/structure.json` | không có | [Inference] `check-placement` chưa được dùng |
| B7 | `model/<aggregate>/vo/` | `model/` phẳng, `vo/`, `enums/` ở cấp domain | [Inference] Khác cách nhóm, không cần sửa |
| B8 | persistence test đặt `*IT` | `FileJobRepositoryAdapterTest` (`*Test`) | [Unverified] Chưa biết có dùng container |
| B9 | `web-api` và `api-contract` là module riêng | `api-service` vừa là web adapter vừa là app; DTO ở `api/dto/`, contract ở `docs/contracts/openapi.json` | [Inference] Chấp nhận được khi chưa có service Java khác dùng DTO |
| B10 | `lombok.config`, `feign-client`, `domain/event/` | không có | [Inference] Phần tuỳ chọn hoặc không áp dụng |

Các luật riêng trong `project-knowledge/code-convention.md` của project được ưu tiên hơn template; tôi chưa đọc file này, nên các dòng "lệch chuẩn" ở 3.2 chỉ là lệch so với aip.

## 4. Đề xuất cho template

Đề xuất rút từ **một** project và chưa đọc code. Nên đọc code trước khi sửa, nhất là P2 và P3.

| Ưu tiên | Đề xuất | File aip sẽ sửa |
|---|---|---|
| P1 | Rule kiến trúc không được xanh hoặc đỏ sai khi project đặt tên package khác: lấy tên tầng từ `structure.json`, hoặc thêm guard "mỗi tầng phải khớp ít nhất một lớp" | `backend/templates/structure/rules/java-spring/*.java`, `rules/python/*.importlinter`, `backend/skills/backend-migrate-architecture/SKILL.md` (bước 8), `backend/skills/backend-init/references/new-project-structure.md` |
| P2 | Biến thể nhiều deployable trong một BC (api + worker): `bootstrap` là thư viện wiring, mỗi app có `application.yml` và test inbound riêng | `java-hexagonal-ddd.template.md`, `ARD.md` mục 5, `cross-cutting/configuration.md`, `cross-cutting/test-layout.md` |
| P3 | Biến thể adapter ra tách module theo công nghệ (`<bc>-adapter-<công nghệ>`), kèm điều kiện dùng | `java-hexagonal-ddd.template.md`, `ARD.md` mục 5, `HexagonalArchitectureTest.java`, `structure/structure-schema.md` |
| P4 | Nêu chỗ đặt inbound không phải web (consumer, scheduler) và mở rộng rule "inbound không gọi outbound" cho chúng | `java-hexagonal-ddd`, `java-hexagonal-cqrs`, `java-onion-ddd` và các bản `python-*`; rule tương ứng |
| P5 | Thêm vị trí migration (`db/migration/` cho Java; Python theo công cụ đã chọn) vào cây | 8 template `backend/templates/architecture/{java,python}-*.template.md` |
| P6 | Contract bất đồng bộ: module hoặc thư mục cho schema event và tài liệu topic | `ARD.md` mục 6, các template `java-*` |
| P7 | Nêu chỗ đặt exception tầng application, đối tượng policy, kiểu dữ liệu đi kèm port | `java-hexagonal-ddd.template.md`, `cross-cutting/exceptions-i18n.md`, `cross-cutting/configuration.md` |

Lý do P1 đứng đầu: `HexagonalArchitectureTest.java` cố định `..webapi..` và `..infrastructure..`, còn project dùng `...bulkfile.api`, `.adapter`, `.worker`. [Inference] Nếu chép nguyên rule sang (chỉ đổi base package như hướng dẫn):

- `loiKhongPhuThuocAdapter` xanh mà không kiểm được gì, vì không lớp nào nằm trong package bị cấm.
- `adapterKhongVongLan` xanh trên tập rỗng (`allowEmptyShould(true)`).
- `mapperChiONgoai` đỏ cả với mapper đặt đúng trong `adapter` hay `worker`.

Chưa chạy ArchUnit để kiểm ba điều này. Đây cũng không phải nhận xét về `HexagonalArchitectureTest` mà project đang có, vì tôi chưa đọc file đó.

Không đề xuất thêm saga vào template cho tới khi đọc code A9.

## 5. Còn phải kiểm khi có quyền đọc

1. `pom.xml` gốc và của từng module: chiều phụ thuộc thật, `api-service`/`worker-service` phụ thuộc `bootstrap` hay ngược lại.
2. `HexagonalArchitectureTest.java` và hai `*InboundArchitectureTest.java`: project đang ép luật gì.
3. `project-knowledge/architecture.md`, `code-convention.md`, `docs/decisions/0004-architecture.md`: kiến trúc project tuyên bố, phần nào lệch là cố ý.
4. `KafkaFileJobConsumer` còn được dùng không, so với luồng saga.
5. Nội dung `BulkFilePolicy`, `ApiExceptionHandler`, các exception.
