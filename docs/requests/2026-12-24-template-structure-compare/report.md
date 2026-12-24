# [Chưa kiểm chứng đầy đủ] Template cấu trúc của aip so với be-bulk-file-service

## Phạm vi bằng chứng

- **Phía aip:** đọc trực tiếp template, skill và rule trong repo này.
- **Phía project:** danh sách file git theo dõi, POM các module, ba test kiến trúc, ADR-0004, ADR-0009, `project-knowledge/{architecture,source-structure,code-convention}.md`, `KafkaFileJobConsumer`, `ApiExceptionHandler`, `BulkFilePolicy`, `ImportSaga`, `SagaStubConfig`, `SagaResultConsumer`, hai `application.yml`, điểm vào của Python worker.
- **Chạy rule mẫu của aip:** chạy `HexagonalArchitectureTest` và `CrossCuttingArchitectureTest` trên class đã biên dịch sẵn trong `target/` (mới hơn source, ngày 2026-07-07). Thân rule giữ nguyên, chỉ bỏ annotation JUnit và đổi dòng `package`. Harness nằm ngoài repo, không sửa hay build service.
- **Chưa làm:** không chạy test của service, không đọc phần lớn class còn lại.
- Chỗ nào suy ra mà chưa kiểm được đều gắn [Inference] hoặc [Unverified].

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

**Hexagonal + DDD, không CQRS.** ADR-0004 (Accepted, 2026-07-03) chốt đúng kiểu này, nêu CQRS là lựa chọn chưa áp, và dẫn `java-hexagonal-ddd.template.md` làm tài liệu tham khảo.

Phụ thuộc giữa module theo POM (mũi tên là "phụ thuộc vào"):

```
application            → domain
5 adapter-*            → application, common
bootstrap              → application, 5 adapter-*
api-service            → bootstrap, common
worker-service         → bootstrap, common, contracts
domain, common, contracts → không phụ thuộc module nội bộ nào
```

Cây rút gọn:

```
bulk-file-domain/            model/ vo/ enums/ exception/ service/
bulk-file-application/       port/in/ port/out/ service/ exception/ config/
bulk-file-adapter-persistence-jpa/   adapter/ entity/ repository/  + db/migration/
bulk-file-adapter-messaging-kafka/   publisher + consumer
bulk-file-adapter-storage-minio/ , -parser/ , -progress/
bulk-file-api-service/       controller/ dto/              (deployable)
bulk-file-worker-service/    saga/{command,event,factory,kafka,payload,spi}  (deployable)
bulk-file-bootstrap/         UseCaseConfig, env/
bulk-file-contracts/         src/main/avro/, validation/, docs/topics.md
bulk-file-common/            chỉ có package-info.java
bulk-file-python-worker/     bulk_file_worker/, tests/
```

### Rule ArchUnit: project so với mẫu aip

| Luật | Project | Mẫu Hexagonal của aip |
|---|---|---|
| `domain`, `application` không phụ thuộc Spring, JPA, Kafka... | có | **không có** (chỉ `CleanArchitectureTest.java` và luật cho `shared` cấm Spring) |
| Chiều phụ thuộc giữa các tầng | `layeredArchitecture` | `loiKhongPhuThuocAdapter` |
| Adapter không gọi nhau | `com.platform.bulkfile.adapter.(*)..` | `..infrastructure.out.(*)..` |
| Inbound không gọi adapter ra | hai test riêng cho `..api..`, `..worker..` | `webKhongGoiThangInfrastructure` cho `..webapi..` |
| Luật mapper | không có | 3 luật (vị trí, chỉ dịch dữ liệu, khởi tạo kiểu biên) |

## 3. Bảng lệch

### 3.1. Project có, template không có hoặc làm khác

| # | Project | Template hexagonal | Đánh giá |
|---|---|---|---|
| A1 | 5 module `bulk-file-adapter-*`, package `...bulkfile.adapter.*` | một module `infrastructure`, chia `out/<loại>/` | **Template nên học** (biến thể tuỳ chọn) |
| A2 | 2 deployable (`api-service`, `worker-service`) cùng phụ thuộc `bootstrap` là thư viện wiring | một `bootstrap` có `main()` và là nơi duy nhất có `application.yml` | **Template nên học** |
| A3 | test kiến trúc riêng cho inbound từng service | chỉ đặt ở `bootstrap` | **Template nên học**, đi cùng A2. ADR-0009 ghi lý do: lớp của `api`/`worker` không có trên classpath của `bootstrap` |
| A4 | `KafkaFileJobConsumer` nằm trong module adapter, gọi `port.in`, bật bằng property ở worker; `SagaResultConsumer` nằm trong `worker-service` | cây không có chỗ cho inbound ngoài web | Template thiếu. Project cũng không nhất quán: hai consumer đặt hai nơi, trong khi `architecture.md` ghi consumer thuộc `worker-service` |
| A5 | `db/migration/V1..V3` trong module persistence | cây không có migration | **Template nên học** |
| A6 | module `bulk-file-contracts`: Avro, JSON Schema, `docs/topics.md` | `api-contract` chỉ có DTO và `@HttpExchange` | **Template nên học** |
| A7 | `application/exception/`, `application/config/BulkFilePolicy.java` | không nêu chỗ đặt | [Inference] Template nên nêu |
| A8 | `port/in` chứa `*Query`, `*Result`; `port/out` chứa `Page`, `PresignedUpload`, `ProgressSnapshot` | chỉ nhắc `Command` và `Port` | [Inference] Template nên nêu |
| A9 | saga điều phối trong `worker-service/.../saga/`, dùng thư viện ngoài `com.example:saga-*`; `JpaSaga*Store` trong adapter persistence hiện thực thẳng interface của thư viện; mặc định `bulkfile.saga.stub=true` | không có saga | Chưa nên đưa vào template: saga chưa chạy thật (xem 3.3) |
| A10 | Python worker phẳng trong cùng repo, chỉ xử lý export; storage được truyền vào nên chạy được bằng file local | template Python mô tả một Bounded Context đủ tầng | [Inference] Worker cỡ này không cần đủ tầng; template nên có dạng "worker mỏng" nếu gặp lại ở project khác |

### 3.2. Template có, project không có hoặc làm khác

`code-convention.md` của project được ưu tiên hơn template. File này không nhắc gói `mapper/` hay i18n, nên các dòng B1, B2 chỉ là lệch so với aip.

| # | Template | Project | Đánh giá |
|---|---|---|---|
| B1 | `mapper/` riêng cạnh adapter | 7 lớp `*Mapper`, không lớp nào nằm trong `mapper/` (4 ở `entity/`, còn lại ở `controller/` và `saga/kafka/`) | Lệch chuẩn aip |
| B2 | exception theo key, bundle `i18n/`, `advice/` | `ApiExceptionHandler` nằm trong `controller/`, title tiếng Anh cố định, detail lấy `getMessage()`; không có `messages*.properties` | Lệch chuẩn aip. Thêm một lỗi nhỏ: `UploadSessionNotFoundException` cũng trả title "Job not found" |
| B3 | `shared` chứa `KeyedException`, util | `bulk-file-common` chỉ có `package-info.java` nhưng 7 module khai phụ thuộc vào | [Inference] Module thừa, nên dùng hoặc bỏ |
| B4 | `*Properties` ở package `config` | `MinioProperties`, `MinioConfig` ở gốc package adapter | Lệch nhẹ |
| B5 | `CrossCuttingArchitectureTest` | không có file này | Project thiếu |
| B6 | `project-knowledge/structure.json` | không có | [Inference] `check-placement` chưa được dùng |
| B7 | `model/<aggregate>/vo/` | `model/` phẳng, `vo/`, `enums/` ở cấp domain | [Inference] Khác cách nhóm, không cần sửa |
| B8 | persistence test đặt `*IT` | `FileJobRepositoryAdapterTest` (`*Test`) | Hợp với `code-convention.md` của project (`Test` hoặc `IT`) |
| B9 | `web-api` và `api-contract` là module riêng | `api-service` vừa là web adapter vừa là app | [Inference] Chấp nhận được khi chưa có service Java khác dùng DTO |
| B10 | `lombok.config`, `feign-client`, `domain/event/` | không có | [Inference] Phần tuỳ chọn hoặc không áp dụng |
| B11 | khoá bí mật trong `application.yml` không có giá trị mặc định (`cross-cutting/configuration.md`) | mật khẩu DB và khoá MinIO có mặc định (`${...:bulkfile}`, `${...:minioadmin}`) | Lệch chuẩn aip; thiếu biến thì app vẫn chạy bằng mật khẩu dev |
| B12 | tiền tố property `app.<nhóm>`, mỗi nhóm một lớp `*Properties` trong gói `config` | tiền tố `bulkfile.`; `SagaCommandTaskMapper` đọc `@Value` ngay tại constructor | Lệch chuẩn aip |

### 3.3. Điểm nên sửa trong project

- `BulkFilePolicy` chỉ được tạo bằng `defaults()` trong `UseCaseConfig`, nên giới hạn file 200 MB, ngưỡng multipart 50 MB và TTL 15 phút đang cố định trong code, không đổi được bằng cấu hình.
- `source-structure.md` ghi `adapter-messaging-kafka` phụ thuộc `contracts`; POM không có phụ thuộc đó, chỉ `worker-service` dùng `contracts`.
- Không thấy code production nào gọi `orchestrator.start(...)`, chỉ `SagaWiringTest` gọi. Cộng với `stub=true` mặc định, saga chưa tham gia luồng chạy thật.
- Trong repo không có consumer cho `bulk-file.processing.tasks` và `bulk-file.import.tasks`; Python worker chỉ nghe `export.tasks`. [Inference] Bật `stub=false` thì `IMPORT_SAGA` sẽ chờ tới hết giờ, trừ khi có worker ở repo khác.
- `kafka_app.py` ném lại mọi lỗi ra khỏi vòng lặp và chưa commit offset. [Inference] Một message hỏng làm worker chết lặp lại sau mỗi lần khởi động.
- Hai `application.yml` lặp lại cấu hình DB, Redis, Kafka, MinIO.

## 4. Đề xuất cho template

Đề xuất rút từ **một** project.

| Ưu tiên | Đề xuất | File aip sẽ sửa |
|---|---|---|
| P1 | Rule kiến trúc không được xanh hoặc đỏ sai khi project đặt tên package khác: lấy tên tầng từ `structure.json`, hoặc thêm guard "mỗi tầng phải khớp ít nhất một lớp" | `backend/templates/structure/rules/java-spring/*.java`, `rules/python/*.importlinter`, `backend/skills/backend-migrate-architecture/SKILL.md` (bước 8), `backend/skills/backend-init/references/new-project-structure.md` |
| P2 | Thêm luật "`domain`, `application` không phụ thuộc framework" vào mẫu Hexagonal và Onion, như project đã tự viết | `HexagonalArchitectureTest.java` và mẫu Onion cùng thư mục |
| P3 | Biến thể nhiều deployable trong một BC: `bootstrap` là thư viện wiring, mỗi app có `application.yml` và test inbound riêng | `java-hexagonal-ddd.template.md`, `ARD.md` mục 5, `cross-cutting/configuration.md`, `cross-cutting/test-layout.md` |
| P4 | Biến thể adapter ra tách module theo công nghệ (`<bc>-adapter-<công nghệ>`), kèm điều kiện dùng | `java-hexagonal-ddd.template.md`, `ARD.md` mục 5, `HexagonalArchitectureTest.java`, `structure/structure-schema.md` |
| P5 | Nêu chỗ đặt inbound không phải web (consumer, scheduler) và áp rule "inbound không gọi outbound" cho chúng | các template `java-*`, `python-*` và rule tương ứng |
| P6 | Thêm vị trí migration vào cây | 8 template `backend/templates/architecture/{java,python}-*.template.md` |
| P7 | Contract bất đồng bộ: module hoặc thư mục cho schema event và tài liệu topic | `ARD.md` mục 6, các template `java-*` |
| P8 | Nêu chỗ đặt exception tầng application, đối tượng policy, kiểu dữ liệu đi kèm port | `java-hexagonal-ddd.template.md`, `cross-cutting/exceptions-i18n.md`, `cross-cutting/configuration.md` |
| P9 | `valueChiTrongGoiConfig` phải bắt cả `@Value` trên tham số constructor và method | `CrossCuttingArchitectureTest.java`, `cross-cutting/configuration.md` |

### Kết quả chạy rule mẫu lên service (lý do P1 đứng đầu)

Service có 218 lớp, 0 lớp trong package `webapi`, `infrastructure` hay `mapper`.

| Rule mẫu | Kết quả | Ý nghĩa |
|---|---|---|
| `loiKhongPhuThuocAdapter` | xanh | không kiểm được gì: không lớp nào ở package bị cấm |
| `adapterKhongVongLan` | xanh | tập rỗng (`allowEmptyShould(true)`) |
| `kieuBienChiKhoiTaoTuMapper`, `mapperChiDichDuLieu` | xanh | tập đích hoặc tập nguồn rỗng |
| `webKhongGoiThangInfrastructure` | lỗi "failed to check any classes" | đỏ vì không có lớp `..webapi..`, không phải vì vi phạm |
| `mapperChiONgoai` | đỏ 7 | mọi mapper, kể cả mapper nằm đúng trong `adapter` |
| `exceptionPhaiCoKey` | đỏ 12 | đúng: service không dùng `KeyedException` (B2) |
| `valueChiTrongGoiConfig` | xanh | bỏ sót `@Value` trên tham số constructor của `SagaCommandTaskMapper` (P9) |
| các rule còn lại trong `CrossCuttingArchitectureTest` | xanh | |

Nói cách khác, chép mẫu sang một project đặt tên package khác thì phần lớn rule ranh giới xanh giả, còn rule đỏ lại đỏ sai chỗ.

**Cập nhật sau khi sửa P1, P2, P9.** P1 chỉ xảy ra ở rule Java. Rule Python không bị: thử `lint-imports` với tên tầng khác thì lệnh trả exit 1, báo thiếu layer hoặc thiếu module, nên không sửa `*.importlinter`. Chạy lại rule Java đã sửa trên service: `moiLopThuocMotTang` đỏ 98 lớp nằm ngoài các tầng đã khai, `valueChiTrongGoiConfig` đỏ 6 chỗ. Bảng trên là kết quả của rule trước khi sửa.

## 5. Còn chưa kiểm

1. Test của service (`mvn test`), trong đó có ba test kiến trúc riêng.
2. Rule Python (`import-linter`) trên Python worker.
3. Code saga ngoài ba file đã đọc.
