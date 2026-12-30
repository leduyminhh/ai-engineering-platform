# Template: Java · Hexagonal + CQRS

## Summary

Blueprint **cấu trúc** cho một Bounded Context viết bằng Java theo kiến trúc **Hexagonal + CQRS**, tổ chức thành 6 module Maven bị **trình biên dịch cô lập** [Unverified: chưa chạy trên project nhiều module], cộng 4 module tuỳ chọn (`billing-shared`, `billing-feign-client`, `billing-inbound`, `billing-event-contract`). File mô tả cây thư mục, vai trò & ranh giới từng module, chiều phụ thuộc, chỗ đặt cấu hình, exception theo key, thư mục test, và điểm cốt lõi của CQRS: **tách luồng GHI (Command) khỏi ĐỌC (Query)** — hai repository port, hai controller, hai model. Hai controller (command + query) nằm ở **module riêng `billing-web-api`** tách khỏi `billing-infrastructure` (chỉ còn adapter ra/driven), nên "inbound không gọi outbound" do **Maven ép cứng** [Unverified: chưa chạy trên project nhiều module]. Cây thư mục **minh hoạ bằng domain `billing`** (aggregate `Invoice`) cho dễ hình dung — thay bằng domain thật theo bảng đối chiếu ở [Context](#context). **Không chứa code skeleton** — chỉ là blueprint cấu trúc để scaffold; code nghiệp vụ viết theo blueprint này.

## Context

- **Stack:** Maven multi-module · Java 17 · Spring Boot 3.3.x. **CHỈ áp dụng stack Java.**
- **Phạm vi file:** chỉ mô tả **CẤU TRÚC**. Quy tắc chung (Dependency Rule, vai trò module, checklist review) xem [ARD.md](ARD.md); bản Python cùng kiến trúc: [python-hexagonal-cqrs.template.md](python-hexagonal-cqrs.template.md).
- **Biến thể 6 module so với baseline:** ARD mô tả baseline 5 module (Onion: web adapter trong `infrastructure/web`). Template này **tách hai controller (command+query) ra module riêng `billing-web-api`** → 6 module; `infrastructure` chỉ còn adapter ra (driven). `billing-shared`, `billing-feign-client`, `billing-inbound` và `billing-event-contract` là module tuỳ chọn thêm vào, tối đa 10 module (chưa tính module của biến thể nhiều deployable và adapter theo công nghệ).
- **Khi nào dùng:** đọc/ghi lệch nặng — read model khác hẳn write model, hoặc cần scale đọc/ghi độc lập.
- **Khi nào KHÔNG:** đọc/ghi cùng shape, tải nhẹ → dùng thẳng [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md); CQRS là thừa tầng.
- **Đối chiếu domain minh hoạ ↔ vai trò:** cây dùng domain `billing`; cột phải là "chỗ trống" cần thay khi áp cho domain của bạn.

| Vai trò (chỗ trống) | Ý nghĩa | Ví dụ trong cây `billing` |
|---------------------|---------|---------------------------|
| Bounded Context | thư mục gốc + segment package | `billing` |
| Aggregate Root (write model) | thực thể gốc cho luồng GHI, giữ invariant | `Invoice` |
| Value Object | giá trị bất biến | `Money`, `InvoiceId` |
| Enum trạng thái | trạng thái của aggregate | `InvoiceStatus` |
| Use case GHI (Command) | tình huống thay đổi trạng thái | `IssueInvoice` → `IssueInvoiceCommand` / `…CommandHandler` |
| Use case ĐỌC (Query) | tình huống truy vấn | `GetInvoiceById` → `GetInvoiceByIdQuery` / `…QueryHandler` |
| Read model (View) | record phẳng tối ưu đọc, KHÁC write model | `InvoiceView` |
| Write port | driven port nhận aggregate để lưu | `InvoiceWriteRepository` |
| Read port | driven port trả read model | `InvoiceReadRepository` |
| Adapter vào (web) | hai REST controller ở module riêng | `InvoiceCommandController` / `InvoiceQueryController` ở `billing-web-api` |
| Lớp khởi động | entrypoint Spring Boot | `BillingApplication` |
| Tài nguyên URL | danh từ trên REST path | `invoices` |

## Problem

Khi đọc và ghi lệch nhau nặng — màn hình đọc cần shape phẳng gộp nhiều nguồn, còn ghi cần aggregate đầy đủ invariant — nhét cả hai vào chung một model làm write model phình ra để phục vụ đọc, query kéo cả aggregate nặng chỉ để hiển thị, và không scale đọc/ghi độc lập được. Cần **tách hẳn hai luồng** nhưng không phá Dependency Rule của Hexagonal (phụ thuộc chỉ trỏ vào trong về phía lõi).

## Solution

CQRS trên nền Hexagonal: **Command đi qua aggregate, trả id — KHÔNG trả read data. Query bỏ qua aggregate, đọc read model tối ưu.** Lõi gồm `domain` (POJO thuần) và `application` (Spring chỉ `@Service`, `@Transactional`), giao tiếp với thế giới **chỉ qua port** (interface); mọi chi tiết kỹ thuật nằm ở adapter. Hai driven port tách riêng (`InvoiceWriteRepository` nhận aggregate, `InvoiceReadRepository` trả view), hai controller (command/query) ở module `billing-web-api`, hai driven adapter ở `billing-infrastructure` (mặc định) — ghi dùng JPA/ORM, đọc dùng SQL thuần (`JdbcTemplate`). Chia thành **6 module Maven** (cộng 4 module tuỳ chọn: `shared`, `feign-client`, `inbound`, `event-contract`) với **phụ thuộc chỉ trỏ vào trong** về phía `domain` — vi phạm là **lỗi biên dịch**, không cần review thủ công; adapter vào (web) và adapter ra ở hai module tách biệt nên inbound không thể import outbound [Unverified: chưa chạy trên project nhiều module].

## Architecture

### Cây thư mục

Cây dưới minh hoạ domain `billing` (aggregate `Invoice`). Mỗi tầng là **một module Maven** đặt tên `billing-<tầng>` để artifactId là duy nhất trong reactor. Ở **package lá** chỉ nêu **một file tượng trưng**; chú thích `+ …` báo còn file cùng loại — điều quan trọng là **cây package** và ranh giới GHI/ĐỌC, không phải liệt kê hết file.

<!-- block:CQRS-TREE -->
```
billing/                                              # Bounded Context minh hoạ (đổi thành BC của bạn) — root aggregator
├── pom.xml                                           # parent (packaging=pom): aggregator + import BOM
├── lombok.config                                     # lombok.addLombokGeneratedAnnotation = true (cho rule setter)
├── docs/                                             # tài liệu workflow (backend-init) — ngoài build Maven
│
├── billing-api-contract/                             # hợp đồng liên service — DTO + endpoint, KHÔNG logic
│   └── src/main/java/com/acme/billing/contract/
│       ├── dto/
│       │   ├── InvoiceResponse.java                  # DTO đọc published (web map từ InvoiceView ở application/query)
│       │   └── IssueInvoiceRequest.java              # DTO ghi published (web map sang IssueInvoiceCommand)
│       └── BillingApi.java                           # @HttpExchange — khai báo endpoint
│
├── billing-event-contract/                             # (tuỳ chọn) hợp đồng EVENT bất đồng bộ; chỉ dựng khi publish hoặc consume event
│   ├── docs/
│   │   └── topics.md                                   # topic, key, producer, consumer, quy tắc tương thích
│   ├── src/main/avro/
│   │   └── InvoiceIssued.avsc                          # namespace com.acme.billing.contract.event
│   └── src/main/resources/schema/
│       └── invoice-issued.schema.json                  # JSON Schema cho cùng topic (chọn Avro hoặc JSON Schema theo topic)
│
├── billing-shared/                                   # (tuỳ chọn) hằng số, util tĩnh, KeyedException; không Spring, không nghiệp vụ
│   └── src/main/java/com/acme/billing/shared/
│       ├── exception/KeyedException.java             # lớp nền exception theo key (+ ErrorKey)
│       └── util/DateUtils.java                       # util tĩnh: final + constructor private
│
├── billing-domain/                                   # WRITE MODEL — aggregate, POJO thuần, KHÔNG Spring/JPA
│   ├── src/main/java/com/acme/billing/domain/
│   │   ├── model/
│   │   │   └── invoice/                              # gói theo AGGREGATE
│   │   │       ├── Invoice.java                      #   AGGREGATE ROOT — gọn cho luồng GHI (+ InvoiceStatus)
│   │   │       └── vo/
│   │   │           └── Money.java                    #   VALUE OBJECT (+ InvoiceId)
│   │   └── exception/
│   │       ├── BillingErrorKey.java                  # enum key <bc>.<aggregate>.<lý-do>
│   │       └── InvoiceNotDraftException.java         # lỗi nghiệp vụ, kế thừa KeyedException
│   └── src/test/java/com/acme/billing/domain/
│       └── model/invoice/InvoiceTest.java            # unit test lõi — không cần Spring/DB
│
├── billing-application/                              # không JPA, không HTTP — TÁCH command/query, hai port ra
│   ├── src/main/java/com/acme/billing/application/
│   │   ├── command/                                  # luồng GHI
│   │   │   ├── IssueInvoiceCommand.java              #   command DTO vào (+ …Command khác)
│   │   │   └── handler/
│   │   │       └── IssueInvoiceCommandHandler.java   #   qua aggregate, GHI, TRẢ ID
│   │   ├── query/                                    # luồng ĐỌC
│   │   │   ├── InvoiceView.java                      #   READ MODEL phẳng (application/query) — KHÔNG DTO published
│   │   │   ├── GetInvoiceByIdQuery.java              #   query DTO vào (+ …Query khác)
│   │   │   └── handler/
│   │   │       └── GetInvoiceByIdQueryHandler.java   #   đọc THẲNG, BỎ QUA aggregate, trả InvoiceView
│   │   ├── exception/
│   │   │   └── InvoiceNotFoundException.java         #   lỗi tầng application, kế thừa KeyedException (key ở domain/exception)
│   │   ├── policy/
│   │   │   └── DunningPolicy.java                    #   record giá trị; BeanConfig dựng từ *Properties, lõi không đọc cấu hình
│   │   └── port/
│   │       └── out/                                  # DRIVEN port — lõi gọi RA ngoài, tách theo GHI/ĐỌC
│   │           ├── InvoiceWriteRepository.java       #   nhận aggregate       }  TÁCH RIÊNG,
│   │           ├── InvoiceReadRepository.java        #   trả InvoiceView (application/query) }  shape khác nhau
│   │           ├── Page.java                         #   kiểu phân trang của read port, không phải port
│   │           └── EventPublisherPort.java           #   (+ FileStoragePort, PaymentPort) — driven port phía GHI
│   └── src/test/java/com/acme/billing/application/
│       ├── command/handler/
│       │   └── IssueInvoiceCommandHandlerTest.java   # mock write port, không cần Spring
│       └── query/handler/
│           └── GetInvoiceByIdQueryHandlerTest.java   # mock read port, không cần Spring
│
├── billing-web-api/                                  # DRIVING/INBOUND adapter (web) — MODULE RIÊNG, hai controller
│   ├── src/main/java/com/acme/billing/webapi/
│   │   ├── invoice/                                  # gói theo tài nguyên/feature
│   │   │   ├── InvoiceCommandController.java         #   route GHI (POST) → command handler, trả {id}
│   │   │   ├── InvoiceQueryController.java           #   route ĐỌC (GET) → query handler, map InvoiceView → InvoiceResponse
│   │   │   ├── InvoiceApi.java                       #   interface REST (@RequestMapping/@Tag) — controller implements
│   │   │   └── mapper/
│   │   │       ├── InvoiceCommandDtoMapper.java      #   MapStruct: IssueInvoiceRequest (api-contract) → IssueInvoiceCommand
│   │   │       └── InvoiceQueryDtoMapper.java        #   MapStruct: InvoiceView (application/query) → InvoiceResponse (api-contract)
│   │   ├── advice/
│   │   │   └── ApiExceptionHandler.java              #   @RestControllerAdvice — nơi DUY NHẤT gọi MessageSource
│   │   └── config/
│   │       └── LocaleConfig.java                     #   AcceptHeaderLocaleResolver mặc định vi
│   ├── src/main/resources/i18n/                      # messages.properties (gốc), messages_vi, messages_en
│   └── src/test/java/com/acme/billing/webapi/
│       ├── invoice/InvoiceCommandControllerTest.java # web slice (MockMvc) phía GHI (+ InvoiceQueryControllerTest)
│       └── advice/MessageKeysTest.java               # mọi key của BillingErrorKey có ở messages_vi và messages_en
│
├── billing-inbound/                                    # (tuỳ chọn) DRIVING adapter không phải web: consumer message, scheduler gọi command handler; chỉ dựng khi có consumer/scheduler
│   ├── src/main/java/com/acme/billing/inbound/
│   │   ├── messaging/                                  # consumer nhận event từ broker
│   │   │   ├── PaymentReceivedConsumer.java            #   @KafkaListener, gọi command handler (không gọi adapter ra)
│   │   │   └── mapper/
│   │   │       └── PaymentReceivedDtoMapper.java       #   MapStruct: event (billing-event-contract) → command
│   │   ├── scheduler/
│   │   │   └── OverdueInvoiceScheduler.java            #   @Scheduled gọi command handler; KHÁC OutboxRelay (scheduler kỹ thuật của adapter ra)
│   │   └── config/
│   │       └── PaymentConsumerProperties.java          #   *Properties của consumer, cạnh adapter dùng nó
│   └── src/test/java/com/acme/billing/inbound/
│       └── messaging/PaymentReceivedConsumerTest.java  # unit: mock command handler, không cần broker
│
├── billing-infrastructure/                           # adapter RA/driven — nơi DUY NHẤT có JPA/JDBC/mạng ra (biến thể adapter ra theo công nghệ: các module `billing-adapter-*`)
│   ├── src/main/java/com/acme/billing/infrastructure/
│   │   ├── config/
│   │   │   └── PaymentProperties.java                #   *Properties của nhóm app.payment, cạnh adapter dùng nó
│   │   └── out/
│   │       ├── messaging/                            # publish event ra ngoài (Kafka) + transactional outbox (phía GHI)
│   │       │   ├── KafkaEventPublisherAdapter.java   #   hiện thực EventPublisherPort
│   │       │   └── outbox/
│   │       │       ├── OutboxEntity.java             #   bản ghi outbox (JPA) — ghi CÙNG transaction lệnh GHI
│   │       │       └── OutboxRelay.java              #   @Scheduled đọc outbox → publish (tránh dual-write), không gọi use case
│   │       ├── storage/                              # lưu file/blob (MinIO/S3)
│   │       │   └── MinioStorageAdapter.java          #   hiện thực FileStoragePort
│   │       ├── payment/                              # OUTBOUND HTTP client (Feign/@HttpExchange) = Anti-Corruption Layer
│   │       │   ├── PaymentClient.java                #   @HttpExchange (hoặc @FeignClient) — khai báo lời gọi HTTP
│   │       │   └── PaymentGatewayAdapter.java        #   hiện thực PaymentPort; delegate PaymentClient + ACL map tay
│   │       └── persistence/                          # driven adapter — CHẺ ĐÔI ghi/đọc
│   │           ├── write/                            # phía GHI — JPA: 4 folder chuẩn adapter/entity/mapper/repository
│   │           │   ├── adapter/
│   │           │   │   └── InvoiceWritePersistenceAdapter.java  # hiện thực InvoiceWriteRepository; @Transactional Ở ĐÂY
│   │           │   ├── entity/
│   │           │   │   └── InvoiceEntity.java        #   entity JPA — RIÊNG khỏi aggregate
│   │           │   ├── mapper/
│   │           │   │   └── InvoiceEntityMapper.java  #   MapStruct: aggregate ↔ InvoiceEntity (class riêng, @Mapper)
│   │           │   └── repository/
│   │           │       └── SpringDataInvoiceRepository.java
│   │           └── read/                             # phía ĐỌC — SQL thuần, KHÔNG MapStruct
│   │               └── adapter/
│   │                   └── InvoiceReadPersistenceAdapter.java   # hiện thực InvoiceReadRepository; JdbcTemplate + RowMapper (KHÔNG entity/mapper/repository)
│   ├── src/main/resources/db/migration/
│   │   └── V1__init.sql                              #   Flyway: schema bảng ghi, đọc và outbox (một chuỗi version)
│   └── src/test/java/com/acme/billing/infrastructure/
│       └── out/
│           ├── persistence/
│           │   ├── write/InvoiceWritePersistenceAdapterIT.java   # integration (Testcontainers)
│           │   └── read/InvoiceReadPersistenceAdapterIT.java     # integration (Testcontainers)
│           └── payment/PaymentGatewayAdapterTest.java            # server HTTP giả trong JVM
│
├── billing-feign-client/                             # (tuỳ chọn) chỉ khi BC publish API cho service khác gọi bằng Feign
│   └── src/main/java/com/acme/billing/feign/
│       └── BillingFeignClient.java                   #   @FeignClient + ErrorDecoder; chỉ dùng DTO của api-contract
│
└── billing-bootstrap/                                # main() + wiring — module DUY NHẤT "thấy" tất cả (dạng mặc định)
    ├── src/main/java/com/acme/billing/bootstrap/
    │   ├── BillingApplication.java                   #   @SpringBootApplication
    │   └── config/
    │       └── BeanConfig.java                       #   khai báo hai handler làm bean, lắp ráp port ↔ adapter
    ├── src/main/resources/application.yml            # ${ENV_NAME:mặc-định} dưới app: — nơi có application.yml của app (biến thể nhiều deployable: mỗi app một file)
    └── src/test/java/com/acme/billing/
        ├── architecture/
        │   └── CqrsArchitectureTest.java             #   ArchUnit (+ CrossCuttingArchitectureTest.java)
        └── bootstrap/
            └── BillingApplicationIT.java             #   context toàn app
```

> **Ghi chú cây:** [Unverified] Thêm `billing-shared`, `billing-feign-client`, `billing-inbound`, `billing-event-contract`, `db/migration/`, `exception/`, `policy/`, `config/`, `i18n/` và các thư mục test là đề xuất theo `cross-cutting/`; chưa dựng thành project nhiều module nào để chạy. Cách đặt `MessageKeysTest` và các file test ví dụ là gợi ý, chỉ vị trí thư mục khớp bảng test của `cross-cutting/test-layout.md`.

> **Phạm vi của file:** mọi chỗ đặt module trong file này (cây, bảng, mã mẫu, quy ước, checklist, ArchUnit, cross-cutting) mô tả dạng mặc định: một deployable (một `billing-bootstrap` có `main()`, `application.yml`, test kiến trúc `CqrsArchitectureTest` và `BillingApplicationIT`) và adapter ra chung `billing-infrastructure`. Khi dùng mục [Biến thể: nhiều deployable chung lõi](#biến-thể-nhiều-deployable-chung-lõi) hoặc [Biến thể: adapter ra theo công nghệ](#biến-thể-adapter-ra-theo-công-nghệ), mục đó thắng và đổi vị trí module như nó mô tả.

> **Tên module vs tầng:** thư mục/artifactId là `billing-<tầng>` (`billing-domain`, `billing-application`…) để phân biệt rõ trong reactor; phần đuôi (`api-contract`, `event-contract`, `shared`, `domain`, `application`, `web-api`, `inbound`, `infrastructure`, `feign-client`, `bootstrap`) là **tầng**, còn package Java giữ nguyên `com.acme.billing.<tầng>` — riêng `billing-api-contract` dùng package `com.acme.billing.contract`, `billing-web-api` dùng `com.acme.billing.webapi` và `billing-feign-client` dùng `com.acme.billing.feign` (không gạch nối); `billing-inbound` dùng `com.acme.billing.inbound`, `billing-event-contract` dùng `com.acme.billing.contract.event`. Các mục bên dưới gọi tắt theo **tầng**.

### Vai trò & ranh giới từng module

Sáu module Maven cố định (biến thể đổi số module: xem các mục Biến thể) cộng bốn module tuỳ chọn (`shared`, `feign-client`, `inbound`, `event-contract`), mỗi module một trách nhiệm; **ranh giới do trình biên dịch ép** (không khai báo dependency thì không import được) [Unverified: chưa chạy trên project nhiều module]. Pom của module lõi chặn core khai Spring/JPA; đường bắc cầu qua `shared` được rule `sharedDocLap` (ArchUnit) kiểm `shared` không phụ thuộc Spring/JPA/tầng BC, không chỉ dựa vào pom [Inference]. Nét riêng của CQRS: `application` và `infrastructure` **chẻ đôi theo GHI/ĐỌC**.

- **`billing-api-contract`** — hợp đồng gọi liên service: DTO đọc phẳng ổn định (`InvoiceResponse` — dựng từ read model `InvoiceView` ở `application/query`) + DTO ghi (`IssueInvoiceRequest`) + khai báo endpoint (`@HttpExchange`). **Chỉ hợp đồng, KHÔNG logic, KHÔNG domain, KHÔNG `shared`.** Service khác phụ thuộc để gọi bạn; đổi domain thoải mái, giữ contract ổn định.
- **`billing-shared`** (tuỳ chọn) — phần kỹ thuật thuần mọi tầng cùng dùng: hằng số, util tĩnh, `KeyedException` + `ErrorKey`. Không tên aggregate, không quy tắc nghiệp vụ, không Spring/JPA. `domain` khai nó trực tiếp; các module khác nhận qua bắc cầu `[Inference]` (chưa chạy Maven) (`cross-cutting/shared-module.md`).
- **`billing-domain`** — **write model**: aggregate (`Invoice`), value object (`Money`), enum trạng thái (`InvoiceStatus`), enum key lỗi của BC (`BillingErrorKey`) và exception nghiệp vụ kế thừa `KeyedException`. **POJO thuần, KHÔNG `import org.springframework.*` / `jakarta.persistence.*` / JDBC.** Đây là tầng trong cùng; phụ thuộc module BC duy nhất là `shared` (nếu có); **luồng ĐỌC không dùng model này**.
- **`billing-application`** — tách `command/` (`IssueInvoiceCommandHandler` đi qua aggregate, trả id) khỏi `query/` (`GetInvoiceByIdQueryHandler` đọc thẳng read model), và **hai driven port tách riêng** ở `port/out` (`InvoiceWriteRepository` nhận aggregate, `InvoiceReadRepository` trả view). Không chứa quy tắc nghiệp vụ (ở `domain`), không chứa chi tiết hạ tầng (ở `infrastructure`). Plain class; Spring chỉ `@Service`, `@Transactional`.
- **`billing-web-api`** — **driving/inbound adapter (web)**, MODULE RIÊNG: hai controller (`InvoiceCommandController` route GHI, `InvoiceQueryController` route ĐỌC) hiện thực driving của `application`, interface REST (`InvoiceApi`), `@RestControllerAdvice` (`ApiExceptionHandler`, nơi duy nhất dịch key lỗi thành câu chữ theo locale), `LocaleConfig`, bundle `i18n/`, `*Properties` của web và hai mapper ở biên: `InvoiceCommandDtoMapper` (MapStruct: `IssueInvoiceRequest` của `api-contract` → `IssueInvoiceCommand`) và `InvoiceQueryDtoMapper` (MapStruct: `InvoiceView` của `application/query` → `InvoiceResponse` của `api-contract`). Phụ thuộc `application` + `api-contract`, **KHÔNG** phụ thuộc `infrastructure` → không import được adapter ra (Maven chặn) [Unverified: chưa chạy trên project nhiều module]. Nơi được đụng Spring Web (MVC).
- **`billing-infrastructure`** (dạng mặc định) — **adapter RA/driven**, chẻ đôi GHI/ĐỌC: `write/` dùng JPA (`InvoiceWritePersistenceAdapter`), `read/` dùng `JdbcTemplate` SQL thuần (`InvoiceReadPersistenceAdapter`). Nơi duy nhất được đụng JPA, JDBC, mạng ra ngoài (biến thể adapter ra theo công nghệ: các module `billing-adapter-*` thay module này). Map entity/row ↔ kiểu của lõi. Mapper `InvoiceEntityMapper` (aggregate↔entity, phía GHI) sống ở đây; **phía ĐỌC không dùng MapStruct**, giữ `RowMapper`. `*Properties` của adapter ra đặt ở `infrastructure/config/`, cạnh adapter dùng nó. **KHÔNG còn chứa web controller** (đã tách sang `billing-web-api`). Chứa migration `db/migration/` (Flyway) của cả phía ghi và đọc; có thể khai `billing-event-contract` cho adapter messaging.
- **`billing-feign-client`** (tuỳ chọn) — client Feign cho consumer, publish từ CI của provider; chỉ thêm khi BC publish API cho service khác gọi bằng Feign (`cross-cutting/feign-contract.md`).
- **`billing-inbound`** (tuỳ chọn) — driving adapter không phải web: consumer message (`messaging/`, kèm `mapper/`) và scheduler (`scheduler/`) gọi command handler của `application/command`; `*Properties` của consumer ở `inbound/config/`. Phụ thuộc `application`, có thể `event-contract`; **KHÔNG** phụ thuộc `infrastructure`. Chỉ dựng khi có consumer hoặc scheduler. `OutboxRelay` không chuyển sang đây: nó là scheduler kỹ thuật của adapter ra.
- **`billing-event-contract`** (tuỳ chọn) — schema và topic của event bất đồng bộ (Avro hoặc JSON Schema, `docs/topics.md`); chỉ dựng khi publish hoặc consume event. Không phụ thuộc module BC nào. Producer dùng nó ở adapter messaging trong `billing-infrastructure` (mặc định); consumer dùng nó ở `billing-inbound`. `domain`, `application`, `api-contract` không khai.
- **`billing-bootstrap`** — `main()`, `@SpringBootApplication`, `application.yml`, `BeanConfig`, khai báo hai handler làm bean và lắp ráp port ↔ adapter. **Module duy nhất "thấy" tất cả** (dạng một deployable); giữ Spring và wiring ra khỏi lõi. Chứa test kiến trúc và test context toàn app (biến thể nhiều deployable: ở từng app). (biến thể nhiều deployable: bootstrap không có `main()`, `application.yml`, repackage, và không khai `web-api`/`inbound`; xem mục Biến thể.)

### Chiều phụ thuộc

Mũi tên chỉ trỏ **vào trong**, về phía `domain`:

<!-- block:CQRS-DEPS -->
| Module | Được phụ thuộc |
|--------|----------------|
| `billing-shared` | **không phụ thuộc module BC nào, không Spring**: chỉ JDK; test `junit-jupiter` |
| `billing-api-contract` | `spring-web` (cho `@HttpExchange` — contract không phải lõi nên được phép); không module BC nào, không `shared` |
| `billing-domain` | `:billing-shared`, `lombok` (scope `provided`); test `junit-jupiter`. Không Spring, JPA |
| `billing-application` | `:billing-domain` (`shared` đến qua `domain`), `lombok` (`provided`); test thêm `mockito-core`, `mockito-junit-jupiter`. Không JPA; Spring chỉ `spring-context`, `spring-tx` khi dùng `@Service`, `@Transactional` |
| `billing-web-api` | `:billing-application`, `:billing-api-contract`, `spring-boot-starter-web`, `org.mapstruct:mapstruct` + processor (`InvoiceCommandDtoMapper`, `InvoiceQueryDtoMapper`), `lombok` (`provided`). Test: `spring-boot-starter-test` (MockMvc) |
| `billing-infrastructure` | `:billing-application`, `:billing-domain`, `:billing-api-contract`, `:billing-event-contract` (tuỳ chọn), `spring-boot-starter-data-jpa`, **`spring-boot-starter-jdbc`** (cho adapter đọc), `h2` (runtime), `org.flywaydb:flyway-core` [Unverified: DB cụ thể có thể cần module Flyway riêng; chưa chạy], `org.mapstruct:mapstruct` + processor (chỉ phía GHI — đọc dùng `RowMapper`), `lombok` (`provided`); theo adapter dùng: `spring-kafka` (messaging/outbox), `io.minio:minio` hoặc `s3` (storage), `<service-khác>-feign-client` hoặc `spring-cloud-openfeign` **hoặc** `spring-web` (`@HttpExchange`) cho HTTP client ra ngoài |
| `billing-feign-client` | `:billing-api-contract`, `spring-cloud-starter-openfeign` |
| `billing-inbound` | `:billing-application`, (tuỳ chọn) `:billing-event-contract`; `spring-kafka` (consumer), `spring-context` (`@Scheduled`), `org.mapstruct:mapstruct` + processor, `lombok` (`provided`). Test: `junit-jupiter`, `mockito-junit-jupiter`. Không JPA |
| `billing-event-contract` | không module BC nào, không Spring; thư viện schema theo topic (Avro hoặc JSON Schema); test `junit-jupiter` |
| `billing-bootstrap` | `:billing-api-contract`, `:billing-domain`, `:billing-application`, `:billing-web-api`, `:billing-infrastructure`, `:billing-inbound` (tuỳ chọn), `spring-boot-maven-plugin` (repackage) (biến thể nhiều deployable: không `main()`, không repackage, không khai `web-api`/`inbound`, xem mục Biến thể); test thêm `archunit-junit5`, `spring-boot-starter-test` (biến thể nhiều deployable: khai ở từng app) |

- `billing-web-api` **KHÔNG** phụ thuộc `billing-infrastructure`: Maven ép inbound↮outbound [Unverified: chưa chạy trên project nhiều module]. `billing-infrastructure` **KHÔNG** có `spring-boot-starter-web` (inbound đã sang `billing-web-api`). `domain` và `application` không phụ thuộc `infrastructure`, `web-api`, `bootstrap`; vi phạm là **lỗi biên dịch** [Unverified: chưa chạy trên project nhiều module].
- `billing-inbound` **KHÔNG** phụ thuộc `billing-infrastructure`: consumer và scheduler chỉ gọi command handler qua `application/command`, Maven chặn phần còn lại [Unverified: chưa chạy trên project nhiều module]. `billing-domain`, `billing-application`, `billing-api-contract` **không** khai `billing-event-contract`; chỉ adapter messaging ở `billing-infrastructure` và `billing-inbound` (tuỳ chọn) khai (biến thể adapter ra theo công nghệ: module messaging thay `billing-infrastructure`).
- `api-contract` **không** phụ thuộc `shared`: contract là thứ service khác kéo về, không được kéo theo `KeyedException` hay util nội bộ. `feign-client` không phụ thuộc `domain`, `application`, `infrastructure`, `shared`.
- Consumer khai `<bc>-feign-client` chỉ ở `infrastructure` của mình (adapter ra), nơi adapter ACL gọi client rồi map DTO sang value object của `domain`.
- [Inference] `bootstrap` thấy `shared` qua `domain` và không khai `feign-client`: module đó dành cho service khác gọi bạn, không dành cho chính bạn. Chưa chạy trên project CQRS nhiều module Maven nào.

> **Điểm khác về dependency của bản CQRS:** so với một model đọc/ghi chung, `infrastructure` thêm **`spring-boot-starter-jdbc`** để adapter đọc chạy SQL thuần bằng `JdbcTemplate`.

### Biến thể: nền tảng FPT eGov (platform baseline) — opt-in ở backend-init

Khi `backend-init` chọn **stack Java + profile "FPT eGov platform"**, root pom **kế thừa `be-egov-parent`** (đã quản BOM Spring Boot/Cloud + version lombok/mapstruct + plugin), các module dùng lại `platform-*`. Cấu trúc **6 module CQRS giữ nguyên** (hai controller command/query ở `billing-web-api`; adapter ghi/đọc tách ở `billing-infrastructure`), chỉ overlay dependency. `domain`/`application` được phép dùng **lombok + `platform-exception`/`platform-security-core`** (POJO/compile-time, KHÔNG kéo Spring runtime vào lõi). `[Unverified]` Overlay eGov chưa đối chiếu tài liệu platform-* (phiên bản `1.3.0` theo mẫu DAPS cũ).

**Root pom** (`billing-parent`, `packaging=pom`): parent `be-egov-parent` + `<properties>` (`billing.version=${project.version}`, `platform.version=1.3.0`) + `<modules>` (`billing-api-contract`, `billing-domain`, `billing-application`, `billing-web-api`, `billing-infrastructure`, `billing-bootstrap`) + `dependencyManagement` (internal + `platform-*`) + compiler plugin lombok+mapstruct + `-parameters`. **Shape đầy đủ giống bản [java-hexagonal-ddd](java-hexagonal-ddd.template.md) mục "Biến thể nền tảng FPT eGov"**.

**Dependency theo module (overlay platform)** — module chỉ khai thứ nó dùng; version do parent/`dependencyManagement` quản:

| Module | Platform + dep chính (bản eGov) |
|--------|----------------------------------|
| `billing-api-contract` | `lombok`; `spring-web` (cho `@HttpExchange`). DTO đọc (`*Response`) + DTO ghi (`*Request`) sống ở đây |
| `billing-domain` | `platform-exception`, `lombok` — WRITE MODEL, **KHÔNG** Spring/JPA |
| `billing-application` | `:billing-domain`, `platform-security-core`, `mapstruct` (chỉ phía GHI), `lombok` |
| `billing-web-api` | `:billing-application`, `:billing-api-contract`, **`platform-webapi-starter`**, `mapstruct` + processor (`InvoiceCommandDtoMapper`, `InvoiceQueryDtoMapper`), `lombok`. **KHÔNG** `:billing-infrastructure` |
| `billing-infrastructure` | `:billing-application`, `:billing-domain`, `:billing-api-contract`, `spring-boot-starter-data-jpa` (ghi), **`spring-boot-starter-jdbc`** (đọc SQL thuần), `mapstruct` + processor (chỉ ghi — đọc dùng `RowMapper`), `lombok` |
| `billing-bootstrap` | tất cả module trên + `platform-environment-starter`, `spring-boot-starter`, `spring-boot-starter-actuator`, `spring-boot-maven-plugin` |

> **Không khai lại version** cho `spring-boot-*`/`lombok`/`mapstruct` — `be-egov-parent` đã quản. Chỉ `platform-*` dùng `${platform.version}`, internal module dùng `${billing.version}`. (Nguồn: `api-processor-parent` của DAPS.)

- [Inference] Dùng cùng biến thể nhiều deployable trên nền FPT eGov: `billing-bootstrap` vẫn kế thừa overlay dependency của eGov nhưng bỏ `spring-boot-maven-plugin`, `web-api`, `inbound`; hai app khai repackage.

### Biến thể: nhiều deployable chung lõi

Điều kiện dùng: cùng một Bounded Context cần chạy từ hai tiến trình khác nhau về nhịp scale, nhịp release hoặc bộ dependency (ví dụ API nhận lệnh và worker tiêu thụ event). Chỉ khác cấu hình thì giữ một `bootstrap` và bật tắt bằng property.

- `billing-bootstrap` thành **thư viện wiring**: giữ `BeanConfig` và lắp handler với adapter, **không** có `main()`, **không** có `application.yml`, **không** repackage (bỏ `spring-boot-maven-plugin` khỏi bootstrap).
- Hai app là module Maven mới, cả hai có repackage: `billing-api-app` = `billing-bootstrap` + `billing-web-api` (hai controller command/query); `billing-worker-app` = `billing-bootstrap` + `billing-inbound` (consumer và scheduler gọi command handler).
- `main()` nằm ở package gốc `com.acme.billing`: `ApiApplication` và `WorkerApplication`. [Inference] Component scan phủ mọi module có trên classpath của app. Rule `moiLopThuocMotTang` có mục package gốc (`com.example` trong file mẫu; đổi theo project).
- Mỗi app có `application.yml` riêng và test context `*IT` riêng. Test kiến trúc: mỗi app chép đủ `CqrsArchitectureTest.java` và `CrossCuttingArchitectureTest.java`, vì lớp của module inbound không có trên classpath của `bootstrap` [Unverified: chưa chạy trên project nhiều module] và rule lõi chạy lặp theo số app.
- Migration Flyway chạy ở một app; app còn lại đặt `spring.flyway.enabled=false` [Inference: chưa chạy trên project nhiều app].
- Khoá dùng chung: `billing-bootstrap` mang `billing-wiring.yml`, mỗi app khai `spring.config.import` tới file đó [Unverified: chưa chạy]. Không chấp nhận thì lặp khoá ở hai app.

### Biến thể: adapter ra theo công nghệ

Điều kiện dùng: có từ 3 công nghệ ra với dependency nặng (ví dụ JPA, Kafka, MinIO) [Inference: ngưỡng 3 là đề xuất, chưa đo], hoặc có app chỉ cần một phần adapter (đi cùng biến thể nhiều deployable), hoặc muốn Maven chặn adapter gọi nhau [Unverified: chưa chạy trên project nhiều module].

- `billing-infrastructure` được thay bằng module theo công nghệ, đặt tên `<bc>-adapter-<công nghệ>`: `billing-adapter-persistence-jpa` (chứa cả `write/` dùng JPA và `read/` dùng JDBC), `billing-adapter-messaging-kafka`, `billing-adapter-storage-minio`.
- Giữ package `com.acme.billing.infrastructure.out.<loại>`; mỗi module sở hữu trọn một package `out.<loại>`. Phía persistence, `out.persistence.write` và `out.persistence.read` cùng thuộc một module. Hai công nghệ cùng loại dùng hai package khác tên, tránh split package.
- `*Properties` của adapter ở `com.acme.billing.infrastructure.config.<loại>`, cạnh adapter dùng nó.
- Migration Flyway nằm ở module persistence (`src/main/resources/db/migration/`).
- Rule `adapterKhongVongLan` (`..infrastructure.out.(*)..`) dùng lại, không đổi. Ngoài ra Maven chặn module adapter không khai dependency tới nhau, nên chúng không import được nhau [Unverified: chưa chạy trên project nhiều module].

### Ép ranh giới TRONG module bằng ArchUnit

Cô lập Maven chặn phụ thuộc **liên module** — nhờ tách `billing-web-api` thành module riêng, "inbound không gọi thẳng outbound" nay **do Maven ép** (web-api không phụ thuộc infrastructure) [Unverified: chưa chạy trên project nhiều module]. Ranh giới đặc thù CQRS còn lại — "**query không được đụng aggregate**", cycle, naming — thì compiler không thấy. Bổ sung một **ArchUnit test** chạy cùng `mvn test` làm fitness function (đối xứng với `import-linter` bên bản Python). Thêm `com.tngtech.archunit:archunit-junit5` scope test vào `billing-bootstrap` (biến thể nhiều deployable: khai ở từng app):

Khối dưới là mẫu **minh hoạ** cho kiểu rule (tên rule và rule `query_khong_dung_aggregate` trong đó không có trong file rule mẫu); file rule thật nêu ở cuối mục. Ở biến thể nhiều deployable, `packagesOf` trỏ tới lớp main của từng app (ví dụ `ApiApplication`, `WorkerApplication` ở mục Biến thể) [Inference].

```java
// billing-bootstrap : src/test/java — kiểm thử kiến trúc, chạy cùng `mvn test` (dạng một deployable)
@AnalyzeClasses(packagesOf = BillingApplication.class)
class ArchitectureTest {

    @ArchTest static final ArchRule phu_thuoc_tro_vao_trong =
        layeredArchitecture().consideringOnlyDependenciesInLayers()
            .layer("domain").definedBy("..domain..")
            .layer("application").definedBy("..application..")
            .layer("web").definedBy("..webapi..")
            .layer("infrastructure").definedBy("..infrastructure..")
            .whereLayer("web").mayNotBeAccessedByAnyLayer()
            .whereLayer("infrastructure").mayNotBeAccessedByAnyLayer()
            .whereLayer("application").mayOnlyBeAccessedByLayers("web", "infrastructure");

    @ArchTest static final ArchRule query_khong_dung_aggregate =        // ép CQRS: đọc bỏ qua aggregate
        noClasses().that().resideInAPackage("..application.query..")
            .should().dependOnClassesThat().resideInAPackage("..domain.model..");

    // inbound↮outbound giờ do MAVEN ép (web-api KHÔNG khai dependency tới infrastructure) [Unverified: chưa chạy trên project nhiều module];
    // giữ luật này làm defense-in-depth, hữu ích nếu sau này gộp lại một module.
    @ArchTest static final ArchRule web_khong_goi_thang_outbound =
        noClasses().that().resideInAPackage("..webapi..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure..");

    @ArchTest static final ArchRule khong_cycle =
        slices().matching("com.acme.billing.(*)..").should().beFreeOfCycles();
}
```

Maven ép chiều **liên module** (gồm inbound↮outbound nhờ web-api tách module) [Unverified: chưa chạy trên project nhiều module]; `CqrsArchitectureTest.java` (13 rule) giữ các luật trong module (query ↮ command, lõi không phụ thuộc adapter, web ↮ infrastructure, inbound ↮ adapter ra, adapter ra không vòng lẫn, mapper, framework annotation, lớp thuộc một tầng) + giữ inbound↮outbound làm defense-in-depth; cycle và quy ước đặt tên không có rule — kiểm bằng review [Inference]. Hai lớp **bổ trợ**, không thay thế.

Hai file rule mẫu đặt ở `billing-bootstrap/src/test/.../architecture/` (biến thể nhiều deployable: chép vào `src/test/.../architecture/` của từng app): `CqrsArchitectureTest.java` (13 rule: `queryKhongChamCommand`, `commandKhongChamQuery`, `loiKhongPhuThuocAdapter`, `webKhongGoiThangInfrastructure`, `inboundKhongGoiAdapterRa`, `adapterKhongVongLan`, `domainDocLap`, `mapperChiONgoai`, `kieuBienChiKhoiTaoTuMapper`, `mapperChiDichDuLieu`, `domainKhongPhuThuocFramework`, `applicationChiDungAnnotationSpring`, `moiLopThuocMotTang`; ranh giới CQRS: `application.query` và `application.command` không gọi nhau, lõi không phụ thuộc adapter, web không gọi thẳng infrastructure, mapper; domain không dùng Spring/JPA/JDBC, application chỉ dùng `@Service`, `@Transactional` của Spring, lớp nào cũng thuộc một tầng; trong `application` chỉ có `command`, `query`, `port`, `exception`, `policy`) và `CrossCuttingArchitectureTest.java` (8 rule: Lombok, cấu hình, exception theo key, `shared` qua `sharedDocLap`, util tĩnh; dùng chung cho cả bốn kiến trúc). Rule mẫu dạng file: [CqrsArchitectureTest.java](../structure/rules/java-spring/CqrsArchitectureTest.java) và [CrossCuttingArchitectureTest.java](../structure/rules/java-spring/CrossCuttingArchitectureTest.java) (đổi base package thành của project). `[Inference]` Chưa có rule nào trong hai file bắt "query không import aggregate" hay đặt tên adapter/port; hai điều đó kiểm bằng review hoặc thêm rule theo khối minh hoạ ở trên. Chưa chạy hai file trên project CQRS nhiều module Maven nào.

Trong `CqrsArchitectureTest.java` có thêm `inboundKhongGoiAdapterRa` (`..inbound..` không gọi `..infrastructure..`) và `adapterKhongVongLan` (các nhóm `infrastructure.out.(*)` không phụ thuộc lẫn nhau); rule `moiLopThuocMotTang` nhận cả `application.exception` và `application.policy`.

### Command vs Query

Điểm đặc trưng của CQRS: hai luồng đi hai đường tách biệt, dùng hai model khác nhau, không chia sẻ repository port.

| Luồng | Đường đi | Model | Điểm mấu chốt |
|-------|----------|-------|---------------|
| **Command (GHI)** | `InvoiceCommandController` → `IssueInvoiceCommandHandler` → aggregate `Invoice` → `InvoiceWriteRepository` → `InvoiceWritePersistenceAdapter` (JPA) | Write model (`Invoice`) | Qua aggregate để validate invariant; **trả id, KHÔNG trả read data** |
| **Query (ĐỌC)** | `InvoiceQueryController` → `GetInvoiceByIdQueryHandler` → `InvoiceReadRepository` → `InvoiceReadPersistenceAdapter` (JDBC) | Read model (`InvoiceView` ở `application/query`) | **Bỏ qua aggregate**; đọc thẳng bằng SQL, trả view phẳng; web map `InvoiceView` → `InvoiceResponse` (api-contract) rồi trả |

Thêm một use case GHI = thêm một cặp `Command` + `CommandHandler` (dùng write port). Thêm một use case ĐỌC = thêm một cặp `Query` + `QueryHandler` (dùng read port). Hai luồng tiến hoá độc lập.

> **Hai mức CQRS + nhất quán:** file này để read/write **chung một DB** (đọc SQL thuần, ghi qua ORM) nên read model **nhất quán ngay** sau ghi. Nếu sau này tách **read store riêng** (projection cập nhật bất đồng bộ), bạn nhận **eventual consistency** — UI phải chịu được độ trễ, và projection nên nuôi bằng **transactional outbox** (ghi event cùng transaction ghi, relay phát sau; tránh dual-write). CQRS **không bắt buộc** Event Sourcing hay hai DB — đó là các lựa chọn độc lập. Command lý tưởng trả `void` (Young/Dahan [Unverified]); trả `id` là **thoả hiệp thực dụng** đã chọn ở đây.

### Quy ước chung áp vào cây này

Mỗi chủ đề viết một lần ở `cross-cutting/`; dưới đây chỉ nêu chỗ đặt riêng của Hexagonal + CQRS.

- [Mapping](cross-cutting/mapping.md): mapper đặt cạnh adapter dùng nó, `InvoiceCommandDtoMapper` và `InvoiceQueryDtoMapper` trong `billing-web-api/.../invoice/mapper/`, `InvoiceEntityMapper` trong `infrastructure/out/persistence/write/mapper/`; phía ĐỌC ở persistence (`read/`) giữ `RowMapper` viết tay (khuôn J2), không MapStruct; ACL `PaymentGatewayAdapter` map tay.
- [Lombok](cross-cutting/lombok.md): hàng `domain` của bảng: `@Getter` được, `@Data` và `@Setter` bị cấm; entity JPA ở `infrastructure` (`write/entity/`) dùng `@Getter @Setter @NoArgsConstructor`, cấm `@Data` và `@EqualsAndHashCode`; `lombok.config` ở gốc project.
- [Shared](cross-cutting/shared-module.md): `domain` phụ thuộc `billing-shared` (nơi `KeyedException` sống); `api-contract` không phụ thuộc nó; `shared` không import tầng nào của BC.
- [Feign client](cross-cutting/feign-contract.md): `billing-feign-client` chỉ phụ thuộc `api-contract`; consumer khai nó ở `infrastructure` của mình, không ở `application`, `domain` hay `web-api`.
- [Cấu hình](cross-cutting/configuration.md): `application.yml` ở `bootstrap` (biến thể nhiều deployable: ở từng app); `*Properties` ở `infrastructure.config` (adapter ra dùng) hoặc `webapi.config` (web), `BeanConfig` ở `bootstrap.config`; `domain` và `application` không đọc cấu hình, nhận giá trị qua constructor.
- [Exception theo key](cross-cutting/exceptions-i18n.md): enum key `BillingErrorKey` ở `domain/exception`, `KeyedException` ở `shared`; `ApiExceptionHandler` (nơi duy nhất gọi `MessageSource`), `LocaleConfig` và bundle `i18n/` cùng nằm trong `billing-web-api`, dùng chung cho cả hai controller.
- [Bố trí test](cross-cutting/test-layout.md): test đặt theo module; web slice ở `billing-web-api`, adapter persistence `*IT` ở `infrastructure` (cả `write/` và `read/`; biến thể adapter ra theo công nghệ: ở module persistence); test kiến trúc (`*Test`) và test context toàn app (`*IT`) ở `billing-bootstrap` (biến thể nhiều deployable: ở từng app).

## Implementation

Khi hiện thực (pom, DTO, aggregate, handler, port, adapter, wiring), giữ ranh giới GHI/ĐỌC và các điểm map ở biên để lõi luôn sạch, DTO/hạ tầng không rò vào trong:

| Ranh giới | Map ở | Quy tắc |
|-----------|-------|---------|
| DTO ghi (api-contract) ↔ command | `InvoiceCommandController` (driving adapter GHI, ở `billing-web-api`) **delegate** `InvoiceCommandDtoMapper` (MapStruct, co-locate trong `billing-web-api`) | Controller không tự map trường; gọi `InvoiceCommandDtoMapper` để đổi `IssueInvoiceRequest` → `IssueInvoiceCommand`, gọi handler, trả `{id}`. |
| Read model (`InvoiceView`) ↔ DTO đọc (`InvoiceResponse`) | `InvoiceQueryController` (driving adapter ĐỌC, ở `billing-web-api`) **delegate** `InvoiceQueryDtoMapper` (MapStruct, ở `billing-web-api/.../invoice/mapper/`) | Handler trả `InvoiceView` (application/query); controller map sang `InvoiceResponse` (api-contract) rồi trả — DTO published không rò vào `application`. |
| Aggregate ↔ JPA entity | `InvoiceWritePersistenceAdapter` (driven adapter GHI, ở `write/adapter/`) **delegate** `InvoiceEntityMapper` (MapStruct, ở `write/mapper/`) | `InvoiceEntity` **riêng** khỏi aggregate `Invoice`, aggregate KHÔNG mang annotation JPA; `InvoiceEntityMapper` (MapStruct) sinh `toEntity`/`toDomain`. `@Transactional` đặt **ở adapter ghi** (xem “Chỗ đặt transaction” dưới). |
| Row SQL → read view | `InvoiceReadPersistenceAdapter` (driven adapter ĐỌC) | **Giữ `RowMapper`** (JdbcTemplate) dựng `InvoiceView` của `application/query` từ SQL thuần — **KHÔNG dùng MapStruct** ở persistence phía đọc; **không** đụng ORM/aggregate. |
| DTO service thanh toán ngoài ↔ VO domain | `PaymentGatewayAdapter` (ở `infrastructure/out/payment/`) = **Anti-Corruption Layer** | Delegate `PaymentClient`; ACL **map tay** (khuôn J2, không MapStruct) dịch ngữ nghĩa DTO ngoài ↔ VO domain để DTO của payment service không lọt vào lõi; `MinioStorageAdapter` (ở `infrastructure/out/storage/`) cùng khuôn cho dữ liệu file. |

> **Chỗ đặt transaction:** khung đặt `@Transactional` **ở adapter ghi** và khai handler làm bean ở `bootstrap/BeanConfig`. Đặt `@Service`/`@Transactional` trực tiếp trên handler ở `application` cũng được (`applicationChiDungAnnotationSpring` cho phép hai nhóm annotation này, xem [ARD.md](ARD.md)).
>
> **Cảnh báo điều kiện biên:** đặt `@Transactional` ở adapter ghi chỉ nguyên tử khi command ghi **đúng một** aggregate/adapter — đây là **trường hợp mặc định** của CQRS vì quy tắc DDD **một transaction sửa một aggregate** (Vernon [Unverified]). Command chạm nhiều aggregate/adapter sẽ thành **nhiều transaction rời** → dùng **`TransactionPort` (Unit of Work)** ở `application/port/out` (hiện thực ở `infrastructure/out`, handler gọi `txPort.inTransaction(...)`), hoặc đặt `@Transactional` trên handler, hoặc bọc **transactional proxy** quanh handler ở `bootstrap`, để transaction bao trọn handler.

## Standards

- **Dependency Rule:** phụ thuộc chỉ trỏ vào trong; `billing-domain` **không** có dependency Spring/JPA, vi phạm là lỗi compile [Unverified: chưa chạy trên project nhiều module]. `billing-application` không có JPA; Spring chỉ khai `spring-context` và `spring-tx` để dùng `@Service`, `@Transactional`, phần còn lại của Spring do `applicationChiDungAnnotationSpring` chặn. Khung ví dụ khai bean ở `BeanConfig`: mỗi bean chọn một cách, `@Service` hoặc `BeanConfig`.
- **Command:** use case + hậu tố `Command` (`IssueInvoiceCommand`) + `CommandHandler` (`IssueInvoiceCommandHandler`, trả id).
- **Query:** use case + hậu tố `Query` (`GetInvoiceByIdQuery`) + `QueryHandler` (`GetInvoiceByIdQueryHandler`, trả `InvoiceView` của `application/query`).
- **Port tách đôi:** `InvoiceWriteRepository` (nhận aggregate) và `InvoiceReadRepository` (trả `InvoiceView` của `application/query`), cùng ở `application/port/out`.
- **Adapter:** `InvoiceWritePersistenceAdapter` (JPA) ở `infrastructure/out/persistence/write/adapter/`, `InvoiceReadPersistenceAdapter` (JDBC) ở `infrastructure/out/persistence/read/adapter/`. Phía GHI dùng đủ 4 folder chuẩn `write/{adapter,entity,mapper,repository}`; phía ĐỌC chỉ `read/adapter/` (SQL thuần — KHÔNG entity/mapper/repository).
- **Quy tắc mapper (Java — BẮT BUỘC):** mỗi khi một adapter cần map giữa hai model, **TẠO folder `mapper/` cạnh adapter đó** + một **interface MapStruct RIÊNG** (`@Mapper(componentModel = "spring")`). Vị trí: `IssueInvoiceRequest` → `IssueInvoiceCommand` là `InvoiceCommandDtoMapper` ở `billing-web-api/.../invoice/mapper/`; `InvoiceView` → `InvoiceResponse` là `InvoiceQueryDtoMapper` ở cùng thư mục; aggregate↔entity là `InvoiceEntityMapper` ở `write/mapper/`. **Phía ĐỌC ở persistence KHÔNG có mapper MapStruct** — `InvoiceReadPersistenceAdapter` giữ `RowMapper` map row → `InvoiceView` (SQL thuần không dùng MapStruct).
- **Driven adapter ra khác (phía GHI):** `EventPublisherPort` ← `KafkaEventPublisherAdapter` (+ transactional outbox: `OutboxEntity` ghi cùng transaction, `OutboxRelay` `@Scheduled` publish sau — tránh dual-write); `FileStoragePort` ← `MinioStorageAdapter`; HTTP client ra ngoài đặt hậu tố `Client` (`PaymentClient`, **ưu tiên `@HttpExchange`** hơn `@FeignClient`) + adapter delegate client + **ACL map tay**. Mỗi adapter ở `out/<loại>/`. (Publish contract liên-repo + wiring consumer đầy đủ: [ARD.md](ARD.md) mục 6.)
- **Read model:** `InvoiceView` là record phẳng ở `application/query`, tách khỏi aggregate `Invoice` — được phép khác cả tên trường lẫn kiểu; DTO ra ngoài (`InvoiceResponse` ở `api-contract`) là shape published, map ở `InvoiceQueryDtoMapper` phía web; `application` không phụ thuộc `api-contract`.
- **Một transaction = một aggregate** (Vernon [Unverified]): command mặc định ghi một aggregate instance; nhiều aggregate thì dùng eventual consistency, không nới transaction.
- **Naming:** adapter kết thúc `Adapter`, port tách đôi kết thúc `Repository`; quy ước kiểm bằng review, file rule mẫu chưa có rule đặt tên `[Inference]` (xem mục ArchUnit ở [Architecture](#architecture)).
- **Ranh giới ép bằng ArchUnit:** `application.query` không phụ thuộc `application.command` và ngược lại (`CqrsArchitectureTest`); "query không import aggregate" thì thêm rule theo khối minh hoạ, file rule mẫu chưa có `[Inference]`.
- **Exception:** lỗi nghiệp vụ ở `domain` kế thừa `KeyedException`, mang key và tham số, không mang câu chữ; dịch ở `ApiExceptionHandler` ở `billing-web-api` (`cross-cutting/exceptions-i18n.md`).
- **Cấu hình:** `domain` và `application` không đọc cấu hình; mọi giá trị đi qua lớp `*Properties` ở gói `config` rồi vào constructor (`cross-cutting/configuration.md`).
- Đặt tên theo **Ubiquitous Language** của nghiệp vụ, không theo thuật ngữ kỹ thuật.

## Best Practices

- Giữ `domain` thuần POJO; handler là plain class, chỉ thêm `@Service`, `@Transactional`; để trình biên dịch và ArchUnit ép ranh giới.
- Command **luôn qua aggregate** (để validate invariant, chuyển trạng thái) và **chỉ trả id**; không trả read data.
- Query **luôn bỏ qua aggregate**, đọc read model tối ưu bằng SQL thuần.
- Read model phẳng, tách hẳn write model — được phép khác cả tên trường lẫn kiểu.
- Map dữ liệu ở biên: command controller **delegate** `InvoiceCommandDtoMapper` (MapStruct) để map `IssueInvoiceRequest`→`IssueInvoiceCommand`, query controller **delegate** `InvoiceQueryDtoMapper` (MapStruct) để map `InvoiceView`→`InvoiceResponse`, adapter ghi **delegate** `InvoiceEntityMapper` (MapStruct) để map aggregate↔entity, adapter đọc **giữ `RowMapper`** map row→view (không đổi sang MapStruct). Mapper co-locate cạnh adapter dùng nó.
- Đặt `@Transactional` ở adapter ghi cho command **một aggregate** (mặc định); command nhiều aggregate/adapter thì dùng `@Transactional` trên handler hoặc `TransactionPort`/proxy để transaction bao trọn handler.
- Tách read store riêng thì chấp nhận **eventual consistency** và nuôi projection bằng **transactional outbox**, không dual-write.
- Chỉ dùng CQRS khi đọc/ghi thực sự lệch; cùng shape thì dùng [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md).

## Anti-patterns

- `import org.springframework.*` / `jakarta.persistence.*` / JDBC trong `billing-domain`; trong `billing-application` thì cấm JPA, JDBC và mọi thứ của Spring ngoài `@Service`/`@Component`, `@Transactional`.
- Command handler trả read data (`InvoiceView`) thay vì id.
- Query handler import/dựng aggregate `Invoice` để đọc (phải đọc thẳng read model qua read port).
- Dùng chung một repository port cho cả ghi lẫn đọc (mất điểm tách CQRS).
- Dùng chung một class cho write model, read view và JPA entity (rò rỉ + anemic model).
- Gắn annotation JPA (`@Entity`, `@Table`) lên aggregate `Invoice` — trộn model nghiệp vụ với model lưu trữ.
- Đặt mapper (`*Mapper`) ở `domain`/`application` là sai — mapper thuộc adapter, nằm trong gói `mapper` của `webapi` hoặc `infrastructure` theo `ARD.md` mục 5 và 9.
- Dùng MapStruct cho phía ĐỌC (`InvoiceReadPersistenceAdapter`) thay vì giữ `RowMapper` — phía đọc SQL thuần không cần/không dùng MapStruct.
- Để MapStruct map thẳng DTO của service ngoài, bỏ qua dịch ngữ nghĩa của ACL (nếu có Anti-Corruption Layer, phần dịch ngữ nghĩa vẫn phải code tay).
- Dựa vào `@Transactional` ở adapter cho command ghi **nhiều** aggregate/adapter → nhiều transaction rời, mất nguyên tử (phải bao trọn handler bằng `@Transactional` hoặc `TransactionPort`/proxy).
- Nuôi read store tách rời bằng cách phát event sau commit **không có outbox** (dual-write → projection lệch/mất).
- `billing-api-contract` phụ thuộc `billing-domain` hoặc `billing-shared`, hoặc chứa logic.
- `billing-shared` chứa tên aggregate, quy tắc nghiệp vụ, Spring hay JPA; `billing-feign-client` phụ thuộc module nào ngoài `api-contract`; consumer khai `feign-client` ở `application`, `domain` hay `web-api` thay vì `infrastructure`.
- Đọc cấu hình (`@Value`, `Environment`, `System.getenv`) ngoài gói `config`; exception nghiệp vụ mang câu chữ thay vì key; gọi `MessageSource` ngoài `ApiExceptionHandler`.
- `@Data`/`@Setter` trên aggregate ở `billing-domain`; `@Data`/`@EqualsAndHashCode` trên entity JPA ở tầng `infrastructure`.
- `billing-web-api` phụ thuộc `billing-infrastructure` hoặc import adapter ra (`..infrastructure.out..`) — phá cô lập module; controller chỉ gọi handler qua `application`.
- Để hai controller lại trong `billing-infrastructure` (hoặc để `billing-infrastructure` giữ `spring-boot-starter-web` cho inbound) — inbound web phải ở `billing-web-api`.
- Consumer hoặc scheduler trong `billing-inbound` khai `billing-infrastructure` hoặc gọi thẳng adapter ra thay vì command handler: mất lớp chặn của Maven [Unverified: chưa chạy trên project nhiều module].
- Áp CQRS khi đọc/ghi cùng shape, tải nhẹ (thừa tầng, tăng chi phí bảo trì).

## Examples

Luồng GHI rồi ĐỌC trên `/api/invoices` (hai route, hai adapter, hai model):

1. **GHI** — `InvoiceCommandController` (driving adapter, ở module `billing-web-api`) nhận `IssueInvoiceRequest` (DTO), **delegate** `InvoiceCommandDtoMapper` (MapStruct) để map sang `IssueInvoiceCommand`, gọi `IssueInvoiceCommandHandler` của `application`. Handler dựng `Invoice` (aggregate validate invariant), gọi `InvoiceWriteRepository.save()` (adapter delegate `InvoiceEntityMapper` để map aggregate ↔ entity), **trả `id`** (HTTP 201 `{ "id": ... }`) — không trả read data.
2. **ĐỌC** — `InvoiceQueryController` (driving adapter) nhận id, gọi `GetInvoiceByIdQueryHandler`. Handler gọi `InvoiceReadRepository.findById()` — adapter chạy SQL thuần bằng `JdbcTemplate` + `RowMapper` (KHÔNG MapStruct), trả `InvoiceView` phẳng ở `application/query` (hoặc 404); controller map `InvoiceView` → `InvoiceResponse` (DTO published ở `api-contract`) qua `InvoiceQueryDtoMapper` rồi trả; **không** đụng aggregate.
3. Quy tắc nghiệp vụ (invariant, chuyển trạng thái, tính tiền) nằm trong `Invoice`/`Money` ở **domain** — command handler chỉ điều phối, không tự quyết.
4. Hai port out được nối tới hai adapter thật (`InvoiceWritePersistenceAdapter`, `InvoiceReadPersistenceAdapter`) qua `BeanConfig` ở **bootstrap**.

## Checklist

Scaffold coi là đúng khi:

- [ ] pom của `billing-domain` **không** có dependency Spring/JPA; pom của `billing-application` không có JPA, Spring chỉ `spring-context`, `spring-tx`.
- [ ] Hai repository port (`InvoiceWriteRepository`, `InvoiceReadRepository`) tách riêng, shape khác nhau.
- [ ] Read model (`InvoiceView`) là record phẳng ở `application/query`, khác write model; DTO published (`InvoiceResponse`, `IssueInvoiceRequest`) ở `api-contract`; web map `InvoiceView` → `InvoiceResponse` bằng `InvoiceQueryDtoMapper`.
- [ ] Query handler **không** import aggregate; phía đọc dùng JDBC/SQL thuần.
- [ ] Command handler **chỉ trả id**.
- [ ] Hai controller (`InvoiceCommandController`, `InvoiceQueryController`) nằm ở `billing-web-api`; module này **không** khai dependency tới `billing-infrastructure`; `billing-infrastructure` **không** còn `spring-boot-starter-web` cho inbound.
- [ ] `@Transactional` ở adapter ghi (command một aggregate) hoặc trên handler; command nhiều aggregate phải bao trọn handler.
- [ ] **ArchUnit test xanh:** `CqrsArchitectureTest` (query↮command, lõi không phụ thuộc adapter, inbound↮outbound, `adapterKhongVongLan`, `inboundKhongGoiAdapterRa`, mapper; domain không dùng Spring/JPA/JDBC, application chỉ dùng `@Service`, `@Transactional` của Spring, lớp nào cũng thuộc một tầng) và `CrossCuttingArchitectureTest` (Lombok, cấu hình, exception theo key, `shared`); "query không import aggregate" kiểm bằng review hoặc rule tự thêm.
- [ ] Bảng "Chiều phụ thuộc" khớp pom: `domain` → `shared`; `application` → `domain`; `web-api` → `application`, `api-contract`; `api-contract` không `shared`; `feign-client` chỉ `api-contract`; `inbound` (tuỳ chọn) → `application`, `event-contract` (tuỳ chọn).
- [ ] `lombok.config` có `addLombokGeneratedAnnotation`; `domain` không `@Data`/`@Setter`.
- [ ] `application.yml` ở `bootstrap` (biến thể nhiều deployable: ở từng app); `*Properties` ở gói `config`; bundle `i18n/` có `messages.properties`, `messages_vi`, `messages_en` và đủ key của `BillingErrorKey`.
- [ ] Thư mục test từng module khớp `cross-cutting/test-layout.md` (`*Test` ở surefire, `*IT` ở failsafe `[Unverified]`, chưa chạy Maven).
- [ ] `mvn test` xanh **không cần** DB (unit test handler mock port; `[Unverified]` chưa chạy); adapter (ghi & đọc) có **integration test** (Testcontainers).
- [ ] `billing-inbound` (nếu dựng) không khai `billing-infrastructure`; `inboundKhongGoiAdapterRa` xanh.

## References

- [ARD.md](ARD.md) — Dependency Rule, vai trò module (baseline 5 module; template này tách thêm `billing-web-api` → 6, cộng `billing-shared`, `billing-feign-client`, `billing-inbound` và `billing-event-contract` tuỳ chọn), checklist review PR (mục 7).
- Ghi **lựa chọn kiến trúc này thành ADR** (theo `docs/decisions/_TEMPLATE.md`) trong `docs/decisions/` — vì sao chọn CQRS cho BC này (đọc/ghi lệch tới mức nào), phương án đã cân nhắc, hệ quả.
- ArchUnit — <https://www.archunit.org>: fitness function ép ranh giới kiến trúc (Ford/Parsons/Kua, *Building Evolutionary Architectures* [Unverified]).

## Related

- [python-hexagonal-cqrs.template.md](python-hexagonal-cqrs.template.md) — cùng kiến trúc Hexagonal + CQRS, stack Python.
- [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md) — nền tảng Hexagonal + DDD (một model đọc/ghi); dùng khi đọc/ghi cùng shape.
- [java-onion-ddd.template.md](java-onion-ddd.template.md) — biến thể Onion: repository interface ở `domain`, tách Domain Service khỏi Application Service.
