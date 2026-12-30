# Template: Java · Hexagonal + DDD

## Summary

Blueprint **cấu trúc** cho một Bounded Context viết bằng Java theo kiến trúc **Hexagonal (Ports & Adapters) + DDD**, tổ chức thành 6 module Maven bị **trình biên dịch cô lập** [Unverified: chưa chạy trên project nhiều module], cộng 4 module tuỳ chọn (`billing-shared`, `billing-feign-client`, `billing-inbound`, `billing-event-contract`). File mô tả cây thư mục, vai trò & ranh giới từng module, chiều phụ thuộc, luồng một use case, quy tắc mapping, quy ước đặt tên và chỗ đặt cấu hình, exception theo key, thư mục test. Điểm nhấn: **adapter web vào (driving) là một module riêng `billing-web-api`** tách khỏi `billing-infrastructure` (chỉ còn adapter ra/driven), nên luật "inbound không gọi outbound" do **Maven ép cứng** thay vì chỉ ArchUnit [Unverified: chưa chạy trên project nhiều module]. Cây thư mục **minh hoạ bằng domain `billing`** (aggregate `Invoice`) cho dễ hình dung — thay bằng domain thật theo bảng đối chiếu ở [Context](#context). **Không chứa code skeleton** — chỉ là blueprint cấu trúc để scaffold; code nghiệp vụ viết theo blueprint này.

## Context

- **Stack:** Maven multi-module · Java 17 · Spring Boot 3.3.x. **CHỈ áp dụng stack Java.**
- **Phạm vi file:** chỉ mô tả **CẤU TRÚC**. Quy tắc chung (Dependency Rule, vai trò module, checklist review) xem [ARD.md](ARD.md); bản Python cùng kiến trúc: [python-hexagonal-ddd.template.md](python-hexagonal-ddd.template.md).
- **Biến thể 6 module so với baseline:** ARD mô tả baseline 5 module (Onion: web adapter nằm trong `infrastructure/web`). Template này **tách adapter web vào ra module riêng `billing-web-api`** → 6 module; `infrastructure` chỉ còn adapter ra (driven). Onion vẫn giữ 5 module. `billing-shared`, `billing-feign-client`, `billing-inbound` và `billing-event-contract` là module tuỳ chọn thêm vào, tối đa 10 module (chưa tính module của biến thể nhiều deployable và adapter theo công nghệ).
- **Khi nào dùng:** ứng dụng nghiệp vụ vừa–phức tạp, có (hoặc sẽ có) nhiều kênh vào/ra dùng chung một lõi. (Mặc định của kit là Onion + DDD; chọn Hexagonal khi số kênh I/O là yếu tố nổi trội.)
- **Đối chiếu domain minh hoạ ↔ vai trò:** cây dùng domain `billing`; cột phải là "chỗ trống" cần thay khi áp cho domain của bạn.

| Vai trò (chỗ trống) | Ý nghĩa | Ví dụ trong cây `billing` |
|---------------------|---------|---------------------------|
| Bounded Context | thư mục gốc + segment package | `billing` |
| Aggregate Root | thực thể gốc của cụm nhất quán | `Invoice` |
| Entity con | thực thể nằm trong aggregate | `InvoiceLine` |
| Value Object | giá trị bất biến | `Money`, `TaxRate` |
| Aggregate liên quan | tham chiếu **bằng ID** | `Customer` → `CustomerId` |
| Domain event | biến cố nghiệp vụ | `InvoiceIssuedEvent`, `InvoicePaidEvent` |
| Domain service | logic liên nhiều đối tượng | `PricingService` |
| Use case | một tình huống sử dụng | `IssueInvoice` → `IssueInvoiceUseCase` / `…Command` / `…Service` / `…Request` |
| Hệ thống ngoài | năng lực gọi ra ngoài | `Payment` → `PaymentPort` / `PaymentGatewayAdapter` |
| Adapter vào (web) | REST controller hiện thực driving port | `InvoiceController` ở module `billing-web-api` |
| Lớp khởi động | entrypoint Spring Boot | `BillingApplication` |
| Tài nguyên URL | danh từ trên REST path | `invoices` |

## Problem

Nghiệp vụ dễ bị buộc chặt vào framework và hạ tầng: logic lẫn trong controller hay JPA entity, đổi DB/khung là đụng vào lõi, phải dựng cả Spring + DB mới test được, và mỗi kênh vào/ra mới lại kéo theo sửa lõi. Cần tách **lõi nghiệp vụ** khỏi **chi tiết kỹ thuật** sao cho ranh giới không thể vô tình phá vỡ.

## Solution

Hexagonal + DDD: lõi gồm `domain` (POJO thuần) và `application` (Spring chỉ `@Service`, `@Transactional`), giao tiếp với thế giới **chỉ qua port** (interface); mọi chi tiết kỹ thuật nằm ở adapter cắm vào port. Chia thành **6 module Maven** (cộng 4 module tuỳ chọn) với **phụ thuộc chỉ trỏ vào trong** về phía `domain` — vi phạm là **lỗi biên dịch**, không cần review thủ công [Unverified: chưa chạy trên project nhiều module]. Adapter vào (web) ở module `billing-web-api`, adapter ra (JPA/HTTP/messaging) ở `billing-infrastructure` (mặc định): hai loại adapter ở hai module tách biệt nên inbound **không thể** import outbound (Maven chặn) [Unverified: chưa chạy trên project nhiều module]. DDD tactical (aggregate, value object, domain event, domain service) giữ quy tắc nghiệp vụ nằm trong lõi.

## Architecture

### Cây thư mục

Cây dưới minh hoạ domain `billing` (aggregate `Invoice`). Mỗi tầng là **một module Maven** đặt tên `billing-<tầng>` để artifactId là duy nhất trong reactor. Ở **package lá** chỉ nêu **một file tượng trưng**; chú thích `+ …` báo còn file cùng loại — điều quan trọng là **cây package**, không phải liệt kê hết file.

<!-- block:HEXAGONAL-TREE -->
```
billing/                                              # Bounded Context minh hoạ (đổi thành BC của bạn) — root aggregator
├── pom.xml                                           # parent (packaging=pom): aggregator + import BOM
├── lombok.config                                     # lombok.addLombokGeneratedAnnotation = true (cho rule setter)
├── docs/                                             # tài liệu workflow (backend-init) — ngoài build Maven
│
├── billing-api-contract/                             # hợp đồng liên service — DTO + endpoint, KHÔNG logic
│   └── src/main/java/com/acme/billing/contract/
│       ├── dto/
│       │   └── InvoiceResponse.java                  # DTO phẳng, ổn định (+ IssueInvoiceRequest)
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
├── billing-domain/                                   # LÕI nghiệp vụ — POJO thuần, KHÔNG Spring/JPA
│   ├── src/main/java/com/acme/billing/domain/
│   │   ├── model/
│   │   │   ├── invoice/                              # gói theo AGGREGATE
│   │   │   │   ├── Invoice.java                      #   AGGREGATE ROOT (+ InvoiceLine, InvoiceStatus)
│   │   │   │   └── vo/
│   │   │   │       └── Money.java                    #   VALUE OBJECT (+ InvoiceId, TaxRate)
│   │   │   └── customer/
│   │   │       └── CustomerId.java                   # tham chiếu aggregate khác BẰNG ID
│   │   ├── event/
│   │   │   └── InvoiceIssuedEvent.java               # domain event (+ DomainEvent nền)
│   │   ├── service/
│   │   │   └── PricingService.java                   # DOMAIN SERVICE — logic liên nhiều đối tượng
│   │   └── exception/
│   │       ├── BillingErrorKey.java                  # enum key <bc>.<aggregate>.<lý-do>
│   │       └── InvoiceNotDraftException.java         # lỗi nghiệp vụ, kế thừa KeyedException
│   └── src/test/java/com/acme/billing/domain/
│       └── model/invoice/InvoiceTest.java            # unit test lõi — không cần Spring/DB
│
├── billing-application/                              # điều phối use case — không JPA, không HTTP
│   ├── src/main/java/com/acme/billing/application/
│   │   ├── exception/
│   │   │   └── InvoiceNotFoundException.java         #   lỗi tầng application, kế thừa KeyedException (key ở domain/exception)
│   │   ├── policy/
│   │   │   └── DunningPolicy.java                    #   record giá trị; BeanConfig dựng từ *Properties, lõi không đọc cấu hình
│   │   ├── port/
│   │   │   ├── in/                                   # DRIVING port — thế giới gọi VÀO lõi
│   │   │   │   ├── IssueInvoiceUseCase.java          #   (+ IssueInvoiceCommand)
│   │   │   │   └── GetInvoiceUseCase.java            #   (+ GetInvoiceQuery, InvoiceResult) — ví dụ kiểu đọc
│   │   │   └── out/                                  # DRIVEN port — lõi gọi RA ngoài
│   │   │       ├── SaveInvoicePort.java              #   (+ NotificationPort, PaymentPort, EventPublisherPort, FileStoragePort)
│   │   │       └── Page.java                         #   kiểu phân trang của driven port đọc danh sách; không phải port
│   │   └── service/
│   │       └── IssueInvoiceService.java              # điều phối; KHÔNG chứa quy tắc nghiệp vụ
│   └── src/test/java/com/acme/billing/application/
│       └── service/IssueInvoiceServiceTest.java      # mock port, không cần Spring
│
├── billing-web-api/                                  # DRIVING/INBOUND adapter (web) — MODULE RIÊNG, tách khỏi infrastructure
│   ├── src/main/java/com/acme/billing/webapi/
│   │   ├── invoice/                                  # gói theo tài nguyên/feature
│   │   │   ├── InvoiceController.java                #   @RestController implements InvoiceApi; delegate mapper
│   │   │   ├── InvoiceApi.java                       #   interface REST (@RequestMapping/@Tag) — controller implements
│   │   │   ├── dto/
│   │   │   │   └── IssueInvoiceRequest.java          #   request DTO kênh web (response TÁI DÙNG InvoiceResponse của api-contract)
│   │   │   └── mapper/
│   │   │       └── InvoiceDtoMapper.java             #   MapStruct: request → command; domain → InvoiceResponse (api-contract)
│   │   ├── advice/
│   │   │   └── ApiExceptionHandler.java              #   @RestControllerAdvice — nơi DUY NHẤT gọi MessageSource
│   │   └── config/
│   │       └── LocaleConfig.java                     #   AcceptHeaderLocaleResolver mặc định vi
│   ├── src/main/resources/i18n/                      # messages.properties (gốc), messages_vi, messages_en
│   └── src/test/java/com/acme/billing/webapi/
│       ├── invoice/InvoiceControllerTest.java        # web slice (MockMvc)
│       └── advice/MessageKeysTest.java               # mọi key của BillingErrorKey có ở messages_vi và messages_en
│
├── billing-inbound/                                    # (tuỳ chọn) DRIVING adapter không phải web: consumer message, scheduler gọi use case; chỉ dựng khi có consumer/scheduler
│   ├── src/main/java/com/acme/billing/inbound/
│   │   ├── messaging/                                  # consumer nhận event từ broker
│   │   │   ├── PaymentReceivedConsumer.java            #   @KafkaListener, gọi use case qua port/in (không gọi adapter ra)
│   │   │   └── mapper/
│   │   │       └── PaymentReceivedDtoMapper.java       #   MapStruct: event (billing-event-contract) → command
│   │   ├── scheduler/
│   │   │   └── OverdueInvoiceScheduler.java            #   @Scheduled gọi use case nghiệp vụ; KHÁC OutboxRelay (scheduler kỹ thuật của adapter ra)
│   │   └── config/
│   │       └── PaymentConsumerProperties.java          #   *Properties của consumer, cạnh adapter dùng nó
│   └── src/test/java/com/acme/billing/inbound/
│       └── messaging/PaymentReceivedConsumerTest.java  # unit: mock use case, không cần broker
│
├── billing-infrastructure/                           # adapter RA/driven — nơi DUY NHẤT có JPA / HTTP-out / messaging (biến thể adapter ra theo công nghệ: các module `billing-adapter-*`)
│   ├── src/main/java/com/acme/billing/infrastructure/
│   │   ├── config/
│   │   │   └── PaymentProperties.java                #   *Properties của nhóm app.payment, cạnh adapter dùng nó
│   │   └── out/
│   │       ├── persistence/                          # driven adapter (JPA) — 4 folder chuẩn: adapter/entity/mapper/repository
│   │       │   ├── adapter/
│   │       │   │   └── InvoicePersistenceAdapter.java  #   hiện thực SaveInvoicePort (adapter class)
│   │       │   ├── entity/
│   │       │   │   └── InvoiceEntity.java            #   entity JPA — RIÊNG khỏi aggregate
│   │       │   ├── mapper/
│   │       │   │   └── InvoiceEntityMapper.java      #   MapStruct: aggregate ↔ InvoiceEntity (class riêng, @Mapper)
│   │       │   └── repository/
│   │       │       └── SpringDataInvoiceRepository.java  #   Spring Data JPA
│   │       ├── notification/
│   │       │   └── LogNotificationAdapter.java       #   hiện thực NotificationPort
│   │       ├── messaging/                            # publish event ra ngoài (Kafka) + transactional outbox
│   │       │   ├── KafkaEventPublisherAdapter.java   #   hiện thực EventPublisherPort
│   │       │   └── outbox/
│   │       │       ├── OutboxEntity.java             #   bản ghi outbox (JPA) — ghi CÙNG transaction lệnh ghi
│   │       │       └── OutboxRelay.java              #   @Scheduled kỹ thuật của adapter: đọc outbox → publish (tránh dual-write), KHÔNG gọi use case
│   │       ├── storage/                              # lưu file/blob (MinIO/S3)
│   │       │   └── MinioStorageAdapter.java          #   hiện thực FileStoragePort
│   │       └── payment/                              # OUTBOUND HTTP client (Feign/@HttpExchange) = Anti-Corruption Layer
│   │           ├── PaymentClient.java                #   @HttpExchange (hoặc @FeignClient) — khai báo lời gọi HTTP
│   │           └── PaymentGatewayAdapter.java        #   hiện thực PaymentPort; delegate PaymentClient + ACL map tay
│   ├── src/main/resources/db/migration/
│   │   └── V1__init.sql                              #   Flyway: schema, kể cả bảng outbox (cùng một chuỗi version)
│   └── src/test/java/com/acme/billing/infrastructure/
│       └── out/
│           ├── persistence/InvoicePersistenceAdapterIT.java  # integration (Testcontainers)
│           └── payment/PaymentGatewayAdapterTest.java        # server HTTP giả trong JVM
│
├── billing-feign-client/                             # (tuỳ chọn) chỉ khi BC publish API cho service khác gọi bằng Feign
│   └── src/main/java/com/acme/billing/feign/
│       └── BillingFeignClient.java                   #   @FeignClient + ErrorDecoder; chỉ dùng DTO của api-contract
│
└── billing-bootstrap/                                # main() + wiring — module DUY NHẤT "thấy" tất cả (dạng mặc định)
    ├── src/main/java/com/acme/billing/bootstrap/
    │   ├── BillingApplication.java                   #   @SpringBootApplication
    │   └── config/
    │       └── BeanConfig.java                       #   lắp ráp bean cho lõi
    ├── src/main/resources/application.yml            # ${ENV_NAME:mặc-định} dưới app: — nơi có application.yml của app (biến thể nhiều deployable: mỗi app một file)
    └── src/test/java/com/acme/billing/
        ├── architecture/
        │   └── HexagonalArchitectureTest.java        #   ArchUnit (+ CrossCuttingArchitectureTest.java)
        └── bootstrap/
            └── BillingApplicationIT.java             #   context toàn app
```

> **Ghi chú cây:** [Unverified] Thêm `billing-shared`, `billing-feign-client`, `billing-inbound`, `billing-event-contract`, `db/migration/`, `exception/`, `policy/`, `config/`, `i18n/` và các thư mục test là đề xuất theo `cross-cutting/`; chưa dựng thành project nhiều module nào để chạy. Cách đặt `MessageKeysTest` và các file test ví dụ là gợi ý, chỉ vị trí thư mục khớp bảng test của `cross-cutting/test-layout.md`.

> **Phạm vi của file:** mọi chỗ đặt module trong file này (cây, bảng, mã mẫu, quy ước, checklist, ArchUnit, cross-cutting) mô tả dạng mặc định: một deployable (một `billing-bootstrap` có `main()`, `application.yml`, test kiến trúc và `BillingApplicationIT`) và adapter ra chung `billing-infrastructure`. Khi dùng mục [Biến thể: nhiều deployable chung lõi](#biến-thể-nhiều-deployable-chung-lõi) hoặc [Biến thể: adapter ra theo công nghệ](#biến-thể-adapter-ra-theo-công-nghệ), mục đó thắng và đổi vị trí module như nó mô tả.

> **Tên module vs tầng:** thư mục/artifactId là `billing-<tầng>` (`billing-domain`, `billing-application`…) để phân biệt rõ trong reactor; phần đuôi (`api-contract`, `event-contract`, `shared`, `domain`, `application`, `web-api`, `inbound`, `infrastructure`, `feign-client`, `bootstrap`) là **tầng**, còn package Java giữ nguyên `com.acme.billing.<tầng>` — riêng `billing-web-api` dùng package `com.acme.billing.webapi` và `billing-feign-client` dùng `com.acme.billing.feign` (không gạch nối); `billing-inbound` dùng `com.acme.billing.inbound`, `billing-event-contract` dùng `com.acme.billing.contract.event`.

### Vai trò & ranh giới từng module

Sáu module Maven cố định (biến thể đổi số module: xem các mục Biến thể) cộng bốn module tuỳ chọn (`shared`, `feign-client`, `inbound`, `event-contract`), mỗi module một trách nhiệm; **ranh giới do trình biên dịch ép** (không khai báo dependency thì không import được) [Unverified: chưa chạy trên project nhiều module]. Pom của module lõi chặn core khai Spring/JPA; đường bắc cầu qua `shared` được rule `sharedDocLap` (ArchUnit) kiểm `shared` không phụ thuộc Spring/JPA/tầng BC, không chỉ dựa vào pom [Inference].

- **`billing-api-contract`** — hợp đồng gọi liên service: DTO phẳng ổn định + khai báo endpoint (`@HttpExchange`). **Chỉ hợp đồng, KHÔNG logic, KHÔNG domain, KHÔNG `shared`.** Là thứ service khác phụ thuộc để gọi bạn; đổi domain thoải mái, giữ contract ổn định.
- **`billing-shared`** (tuỳ chọn) — phần kỹ thuật thuần mọi tầng cùng dùng: hằng số, util tĩnh, `KeyedException` + `ErrorKey`. Không tên aggregate, không quy tắc nghiệp vụ, không Spring/JPA. `domain` khai nó trực tiếp; các module khác nhận qua bắc cầu `[Inference]` (chưa chạy Maven) (`cross-cutting/shared-module.md`).
- **`billing-domain`** — LÕI nghiệp vụ: aggregate (`Invoice`), value object (`Money`), domain event, domain service, enum key lỗi của BC (`BillingErrorKey`) và exception nghiệp vụ kế thừa `KeyedException`. **POJO thuần, KHÔNG `import org.springframework.*` / `jakarta.persistence.*` / JDBC.** Đây là tầng trong cùng, không biết gì về hạ tầng; phụ thuộc duy nhất là `shared` (nếu có).
- **`billing-application`** — điều phối use case (`IssueInvoiceService`) + **khai báo port** (interface). Không chứa quy tắc nghiệp vụ (ở `domain`), không chứa chi tiết hạ tầng (ở `infrastructure`). Plain class; Spring chỉ `@Service`, `@Transactional`.
- **`billing-web-api`** — **driving/inbound adapter (web)**, MODULE RIÊNG: REST controller (`InvoiceController`) hiện thực driving port của `application`, interface REST (`InvoiceApi`), DTO request/response của kênh web, `@RestControllerAdvice` (`ApiExceptionHandler`, nơi duy nhất dịch key lỗi thành câu chữ theo locale), `LocaleConfig`, bundle `i18n/`, `*Properties` của web và mapper DTO↔command (`InvoiceDtoMapper`). Phụ thuộc `application` (gọi use case) + `api-contract`, **KHÔNG** phụ thuộc `infrastructure` → không thể import adapter ra (Maven chặn) [Unverified: chưa chạy trên project nhiều module]. Nơi được đụng Spring Web (MVC). Thêm kênh vào khác (CLI/queue) = thêm module/adapter cùng loại, port không đổi.
- **`billing-inbound`** (tuỳ chọn) — driving adapter không phải web: consumer message (`messaging/`, kèm `mapper/`) và scheduler gọi use case (`scheduler/`), `*Properties` của consumer ở `inbound/config/`. Phụ thuộc `application` (gọi qua `port/in`), có thể `event-contract`; **KHÔNG** phụ thuộc `infrastructure`. Chỉ dựng khi có consumer hoặc scheduler. `OutboxRelay` không chuyển sang đây: nó là scheduler kỹ thuật của adapter ra.
- **`billing-infrastructure`** (dạng mặc định) — **adapter RA/driven**: JPA repository / HTTP client / messaging. Nơi duy nhất được đụng JPA, HTTP-out, mạng ra ngoài (biến thể adapter ra theo công nghệ: các module `billing-adapter-*` thay module này). Map entity ↔ kiểu của lõi. Mapper `InvoiceEntityMapper` (aggregate↔entity) sống ở đây, co-locate cạnh adapter dùng nó, để adapter luôn thin. `*Properties` của adapter ra đặt ở `infrastructure/config/`, cạnh adapter dùng nó. **KHÔNG còn chứa web controller** (đã tách sang `billing-web-api`). Chứa migration `db/migration/` (Flyway); có thể khai `billing-event-contract` cho adapter messaging.
- **`billing-feign-client`** (tuỳ chọn) — client Feign cho consumer, publish từ CI của provider; chỉ thêm khi BC publish API cho service khác gọi bằng Feign (`cross-cutting/feign-contract.md`).
- **`billing-event-contract`** (tuỳ chọn) — schema và topic của event bất đồng bộ (Avro hoặc JSON Schema, `docs/topics.md`); chỉ dựng khi publish hoặc consume event. Không phụ thuộc module BC nào. Producer dùng nó ở adapter messaging trong `billing-infrastructure` (mặc định); consumer dùng nó ở `billing-inbound`. `domain`, `application`, `api-contract` không khai.
- **`billing-bootstrap`** — `main()`, `@SpringBootApplication`, `application.yml`, `BeanConfig`, lắp ráp bean (biến thể nhiều deployable: bootstrap không có `main()`, `application.yml`; xem mục Biến thể). **Module duy nhất "thấy" tất cả** (dạng một deployable); giữ Spring và wiring ra khỏi lõi. Chứa test kiến trúc và test context toàn app (biến thể nhiều deployable: ở từng app).

### Chiều phụ thuộc

Mũi tên chỉ trỏ **vào trong**, về phía `domain`:

<!-- block:HEXAGONAL-DEPS -->
| Module | Được phụ thuộc |
|--------|----------------|
| `billing-shared` | **không phụ thuộc module BC nào, không Spring**: chỉ JDK; test `junit-jupiter` |
| `billing-api-contract` | `spring-web` (cho `@HttpExchange` — contract không phải lõi nên được phép); không module BC nào, không `shared` |
| `billing-domain` | `:billing-shared`, `lombok` (scope `provided`); test `junit-jupiter`. Không Spring, JPA |
| `billing-application` | `:billing-domain` (`shared` đến qua `domain`), `lombok` (`provided`); test thêm `mockito-core`, `mockito-junit-jupiter`. Không JPA; Spring chỉ `spring-context`, `spring-tx` khi dùng `@Service`, `@Transactional` |
| `billing-web-api` | `:billing-application`, `:billing-api-contract`, `spring-boot-starter-web`, `org.mapstruct:mapstruct` + processor, `lombok` (`provided`). Test: `spring-boot-starter-test` (MockMvc) |
| `billing-inbound` | `:billing-application`, (tuỳ chọn) `:billing-event-contract`; `spring-kafka` (consumer), `spring-context` (`@Scheduled`), `org.mapstruct:mapstruct` + processor, `lombok` (`provided`). Test: `junit-jupiter`, `mockito-junit-jupiter`. Không JPA |
| `billing-infrastructure` | `:billing-application`, `:billing-domain`, `:billing-api-contract`, `:billing-event-contract` (tuỳ chọn), `spring-boot-starter-data-jpa`, `h2` (runtime), `org.flywaydb:flyway-core` [Unverified: DB cụ thể có thể cần module Flyway riêng; chưa chạy], `org.mapstruct:mapstruct` + processor, `lombok` (`provided`); theo adapter dùng: `spring-kafka` (messaging/outbox), `io.minio:minio` hoặc `s3` (storage), `<service-khác>-feign-client` hoặc `spring-cloud-openfeign` **hoặc** `spring-web` (`@HttpExchange`) cho HTTP client ra ngoài |
| `billing-feign-client` | `:billing-api-contract`, `spring-cloud-starter-openfeign` |
| `billing-event-contract` | không module BC nào, không Spring; thư viện schema theo topic (Avro hoặc JSON Schema); test `junit-jupiter` |
| `billing-bootstrap` | `:billing-api-contract`, `:billing-domain`, `:billing-application`, `:billing-web-api`, `:billing-infrastructure`, `:billing-inbound` (tuỳ chọn), `spring-boot-maven-plugin` (repackage); test thêm `archunit-junit5`, `spring-boot-starter-test` (biến thể nhiều deployable: khai ở từng app). Ở biến thể nhiều deployable, bootstrap bỏ `web-api`, `inbound` và repackage; app khai chúng (xem mục Biến thể) |

- `billing-web-api` **KHÔNG** phụ thuộc `billing-infrastructure`: Maven ép inbound↮outbound [Unverified: chưa chạy trên project nhiều module]. `billing-infrastructure` **KHÔNG** có `spring-boot-starter-web` (inbound đã sang `billing-web-api`). `domain` và `application` không phụ thuộc `infrastructure`, `web-api`, `bootstrap`; vi phạm là **lỗi biên dịch** [Unverified: chưa chạy trên project nhiều module].
- `billing-inbound` **KHÔNG** phụ thuộc `billing-infrastructure`: consumer và scheduler chỉ gọi use case qua `port/in`, Maven chặn phần còn lại [Unverified: chưa chạy trên project nhiều module]. `billing-domain`, `billing-application`, `billing-api-contract` **không** khai `billing-event-contract`; chỉ adapter messaging ở `billing-infrastructure` và `billing-inbound` (tuỳ chọn) khai (biến thể adapter ra theo công nghệ: module messaging thay `billing-infrastructure`).
- `api-contract` **không** phụ thuộc `shared`: contract là thứ service khác kéo về, không được kéo theo `KeyedException` hay util nội bộ. `feign-client` không phụ thuộc `domain`, `application`, `infrastructure`, `shared`.
- Consumer khai `<bc>-feign-client` chỉ ở `infrastructure` của mình (adapter ra), nơi adapter ACL gọi client rồi map DTO sang value object của `domain`.
- [Inference] `bootstrap` thấy `shared` qua `domain` và không khai `feign-client`: module đó dành cho service khác gọi bạn, không dành cho chính bạn. Chưa chạy trên project Hexagonal nhiều module Maven nào.

### Biến thể: nền tảng FPT eGov (platform baseline) — opt-in ở backend-init

Khi `backend-init` chọn **stack Java + profile "FPT eGov platform"**, root pom **kế thừa `be-egov-parent`** (đã quản BOM Spring Boot/Cloud + version lombok/mapstruct + plugin) và các module dùng lại thư viện `platform-*` thay vì tự cấu hình. Bảng "Chiều phụ thuộc" ở trên **giữ nguyên cấu trúc module**, chỉ **overlay** dependency như dưới. Khác baseline generic: `domain`/`application` được phép dùng **lombok + `platform-exception`/`platform-security-core`** (POJO/compile-time, KHÔNG kéo Spring runtime vào lõi). `[Unverified]` Overlay eGov chưa đối chiếu tài liệu platform-* (phiên bản `1.3.0` theo mẫu DAPS cũ).

**Root pom** (`billing-parent`, `packaging=pom`) — chỉ giữ phần project-specific, KHÔNG lặp cái parent đã có (Java version, BOM, plugin version):

```xml
<parent>
  <groupId>com.fpt.egov.platform</groupId>
  <artifactId>be-egov-parent</artifactId>
  <version>1.3.0</version>
  <relativePath/>                         <!-- resolve từ .m2/Nexus, không theo path sibling -->
</parent>
<groupId>com.acme</groupId>
<artifactId>billing-parent</artifactId>
<version>1.0.0-SNAPSHOT</version>
<packaging>pom</packaging>

<properties>
  <billing.version>${project.version}</billing.version>
  <platform.version>1.3.0</platform.version>
</properties>

<modules>
  <module>billing-api-contract</module>
  <module>billing-domain</module>
  <module>billing-application</module>
  <module>billing-web-api</module>
  <module>billing-infrastructure</module>
  <module>billing-bootstrap</module>
</modules>

<dependencyManagement>
  <dependencies>
    <!-- Internal modules: quản version bằng ${billing.version} -->
    <dependency><groupId>com.acme</groupId><artifactId>billing-api-contract</artifactId><version>${billing.version}</version></dependency>
    <dependency><groupId>com.acme</groupId><artifactId>billing-domain</artifactId><version>${billing.version}</version></dependency>
    <dependency><groupId>com.acme</groupId><artifactId>billing-application</artifactId><version>${billing.version}</version></dependency>
    <dependency><groupId>com.acme</groupId><artifactId>billing-web-api</artifactId><version>${billing.version}</version></dependency>
    <dependency><groupId>com.acme</groupId><artifactId>billing-infrastructure</artifactId><version>${billing.version}</version></dependency>
    <!-- Platform: quản version bằng ${platform.version} -->
    <dependency><groupId>com.fpt.egov.platform</groupId><artifactId>platform-exception</artifactId><version>${platform.version}</version></dependency>
    <dependency><groupId>com.fpt.egov.platform</groupId><artifactId>platform-shared</artifactId><version>${platform.version}</version></dependency>
    <dependency><groupId>com.fpt.egov.platform</groupId><artifactId>platform-security-core</artifactId><version>${platform.version}</version></dependency>
    <dependency><groupId>com.fpt.egov.platform</groupId><artifactId>platform-webapi-core</artifactId><version>${platform.version}</version></dependency>
    <dependency><groupId>com.fpt.egov.platform</groupId><artifactId>platform-webapi-starter</artifactId><version>${platform.version}</version></dependency>
    <dependency><groupId>com.fpt.egov.platform</groupId><artifactId>platform-environment-starter</artifactId><version>${platform.version}</version></dependency>
  </dependencies>
</dependencyManagement>

<build><plugins>
  <plugin>
    <groupId>org.apache.maven.plugins</groupId><artifactId>maven-compiler-plugin</artifactId>
    <configuration>
      <annotationProcessorPaths>
        <path><groupId>org.projectlombok</groupId><artifactId>lombok</artifactId><version>${lombok.version}</version></path>
        <path><groupId>org.mapstruct</groupId><artifactId>mapstruct-processor</artifactId><version>${mapstruct.version}</version></path>
      </annotationProcessorPaths>
      <compilerArgs><arg>-parameters</arg></compilerArgs>
    </configuration>
  </plugin>
</plugins></build>
```

**Dependency theo module (overlay platform)** — mỗi module chỉ khai thứ nó dùng; version do parent/`dependencyManagement` quản (KHÔNG khai version ở module):

| Module | Platform + dep chính (bản eGov) |
|--------|----------------------------------|
| `billing-api-contract` | `lombok`; `spring-web` (cho `@HttpExchange`) |
| `billing-domain` | `platform-exception` (base exception/error code), `lombok` — **KHÔNG** Spring/JPA |
| `billing-application` | `:billing-domain`, `platform-security-core` (current-user/validator), `mapstruct`, `lombok` |
| `billing-web-api` | `:billing-application`, `:billing-api-contract`, **`platform-webapi-starter`** (auto-config web/security/error/Feign/OpenAPI — kéo theo `platform-webapi-core`), `mapstruct` + processor, `lombok`. **KHÔNG** `:billing-infrastructure` |
| `billing-infrastructure` | `:billing-application`, `:billing-domain`, `:billing-api-contract`, `spring-boot-starter-data-jpa`, `mapstruct` + processor, `lombok`; HTTP client ra ngoài dùng Feign/`@HttpExchange` (đã có trong `platform-webapi-starter` ở bootstrap) |
| `billing-bootstrap` | tất cả module trên + `platform-environment-starter` (load env/dotenv), `spring-boot-starter`, `spring-boot-starter-actuator`, `spring-boot-maven-plugin` |

> **Không khai lại version** cho `spring-boot-*`, `lombok`, `mapstruct` — `be-egov-parent` đã quản qua BOM/properties. Chỉ `platform-*` dùng `${platform.version}` và internal module dùng `${billing.version}`. (Nguồn: cấu trúc `api-processor-parent` của DAPS.)

### Biến thể: nhiều deployable chung lõi

Điều kiện dùng: cùng một Bounded Context cần chạy từ hai tiến trình khác nhau về nhịp scale, nhịp release hoặc bộ dependency (ví dụ API và worker tiêu thụ event). Chỉ khác cấu hình thì giữ một `bootstrap` và bật tắt bằng property.

- `billing-bootstrap` thành **thư viện wiring**: giữ `BeanConfig` và lắp bean, **không** có `main()`, **không** có `application.yml`, **không** repackage (bỏ `spring-boot-maven-plugin` khỏi bootstrap), và **không** khai `billing-web-api`, `billing-inbound` (mỗi app khai module của nó).
- Hai app là module Maven mới, cả hai có repackage: `billing-api-app` = `billing-bootstrap` + `billing-web-api`; `billing-worker-app` = `billing-bootstrap` + `billing-inbound`.
- `main()` nằm ở package gốc `com.acme.billing`: `ApiApplication` và `WorkerApplication`. [Inference] Component scan phủ mọi module có trên classpath của app. Rule `moiLopThuocMotTang` có mục package gốc (`com.example` trong file mẫu; đổi theo project).
- Mỗi app có `application.yml` riêng và test context `*IT` riêng. Test kiến trúc: mỗi app chép đủ `HexagonalArchitectureTest.java` và `CrossCuttingArchitectureTest.java`. [Inference] Lớp của module inbound không có trên classpath của `bootstrap`, và rule lõi chạy lặp theo số app.
- Migration Flyway chạy ở một app; app còn lại đặt `spring.flyway.enabled=false` [Inference: chưa chạy trên project nhiều app].
- Khoá dùng chung: `billing-bootstrap` mang `billing-wiring.yml`, mỗi app khai `spring.config.import` tới file đó [Unverified: chưa chạy]. Không chấp nhận thì lặp khoá ở hai app.
- [Inference] Dùng cùng biến thể nền tảng FPT eGov: `billing-bootstrap` vẫn kế thừa overlay dependency của eGov nhưng bỏ `spring-boot-maven-plugin`, `web-api`, `inbound`; hai app khai repackage.

### Biến thể: adapter ra theo công nghệ

Điều kiện dùng: có từ 3 công nghệ ra với dependency nặng (ví dụ JPA, Kafka, MinIO) [Inference: ngưỡng 3 là đề xuất, chưa đo], hoặc có app chỉ cần một phần adapter (đi cùng biến thể nhiều deployable), hoặc muốn Maven chặn adapter gọi nhau [Unverified: chưa chạy trên project nhiều module].

- `billing-infrastructure` được thay bằng module theo công nghệ, đặt tên `<bc>-adapter-<công nghệ>`: `billing-adapter-persistence-jpa`, `billing-adapter-messaging-kafka`, `billing-adapter-storage-minio`.
- Giữ package `com.acme.billing.infrastructure.out.<loại>`; mỗi module sở hữu trọn một package `out.<loại>`. Hai công nghệ cùng loại dùng hai package khác tên, tránh split package.
- `*Properties` của adapter ở `com.acme.billing.infrastructure.config.<loại>`, cạnh adapter dùng nó.
- Migration Flyway nằm ở module persistence (`src/main/resources/db/migration/`).
- Rule `adapterKhongVongLan` (`..infrastructure.out.(*)..`) dùng lại, không đổi. Ngoài ra Maven chặn: module adapter không khai dependency tới nhau thì không import được nhau. [Unverified: chưa chạy trên project nhiều module]

### Ép ranh giới TRONG module bằng ArchUnit

Cô lập Maven chặn phụ thuộc **liên module** (không khai báo dependency thì không import được) — nhờ tách `billing-web-api` thành module riêng, "inbound không gọi thẳng outbound" nay **do Maven ép** (web-api không phụ thuộc infrastructure nên không import được adapter ra) [Unverified: chưa chạy trên project nhiều module]. Còn ranh giới **trong một module** — cycle giữa package, quy ước đặt tên — thì compiler không thấy. Bổ sung một **ArchUnit test** chạy cùng `mvn test` làm fitness function (đối xứng với `import-linter` bên bản Python). Thêm `com.tngtech.archunit:archunit-junit5` scope test vào `billing-bootstrap` (module thấy mọi package; biến thể nhiều deployable: khai ở từng app):

Khối dưới là mẫu **minh hoạ** cho kiểu rule (tên rule và quy ước đặt tên trong đó không có trong file rule mẫu); file rule thật nêu ở cuối mục. Ở biến thể nhiều deployable, `packagesOf` trỏ tới lớp main của từng app (ví dụ `ApiApplication`, `WorkerApplication` ở mục Biến thể) [Inference].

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

    // inbound↮outbound giờ do MAVEN ép (web-api KHÔNG khai dependency tới infrastructure) [Unverified: chưa chạy trên project nhiều module];
    // giữ luật này làm defense-in-depth, hữu ích nếu sau này gộp lại một module.
    @ArchTest static final ArchRule web_khong_goi_thang_outbound =
        noClasses().that().resideInAPackage("..webapi..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure..");

    @ArchTest static final ArchRule khong_cycle =
        slices().matching("com.acme.billing.(*)..").should().beFreeOfCycles();

    @ArchTest static final ArchRule dat_ten_adapter =
        classes().that().resideInAPackage("..infrastructure.out..").and().areNotInterfaces()
            .should().haveSimpleNameEndingWith("Adapter");
}
```

Maven ép chiều **liên module** (gồm cả inbound↮outbound nhờ web-api tách module) [Unverified: chưa chạy trên project nhiều module]; `HexagonalArchitectureTest.java` có 10 rule giữ các luật trong module (lõi không phụ thuộc adapter, web ↮ infrastructure, inbound ↮ adapter ra, adapter ra không vòng lẫn, mapper, framework annotation, lớp thuộc một tầng) + giữ inbound↮outbound làm defense-in-depth; cycle giữa package và quy ước đặt tên không có rule — kiểm bằng review [Inference]. Hai lớp **bổ trợ**, không thay thế.

Hai rule có thật trong `HexagonalArchitectureTest.java` bắt vi phạm khi inbound hoặc adapter ra vẫn nằm chung một module [Unverified: chưa kiểm trên project thật, chỉ kiểm trên khung mẫu]: `inboundKhongGoiAdapterRa` (gói `..inbound..` không phụ thuộc `..infrastructure..`) và `adapterKhongVongLan` (các nhóm `..infrastructure.out.(*)..` không phụ thuộc nhau).

Hai file rule mẫu đặt ở `billing-bootstrap/src/test/.../architecture/` (biến thể nhiều deployable: chép vào `src/test/.../architecture/` của từng app): `HexagonalArchitectureTest.java` (`10 rule`: `loiKhongPhuThuocAdapter`, `webKhongGoiThangInfrastructure`, `inboundKhongGoiAdapterRa`, `adapterKhongVongLan`, `mapperChiONgoai`, `kieuBienChiKhoiTaoTuMapper`, `mapperChiDichDuLieu`, `domainKhongPhuThuocFramework`, `applicationChiDungAnnotationSpring`, `moiLopThuocMotTang`) và `CrossCuttingArchitectureTest.java` (8 rule: Lombok, cấu hình, exception theo key, `shared` qua `sharedDocLap`, util tĩnh; dùng chung cho cả bốn kiến trúc). Rule mẫu dạng file: [HexagonalArchitectureTest.java](../structure/rules/java-spring/HexagonalArchitectureTest.java) và [CrossCuttingArchitectureTest.java](../structure/rules/java-spring/CrossCuttingArchitectureTest.java) (đổi base package thành của project).

### Port — driving vs driven

Điểm đặc trưng của Hexagonal: lõi giao tiếp với thế giới **chỉ qua port** (interface), mỗi port có một hay nhiều adapter cắm vào.

| Loại port | Vị trí khai báo | Adapter hiện thực | Ví dụ (`billing`) |
|-----------|-----------------|-------------------|-------------------|
| **Driving / primary** — thế giới gọi *vào* lõi | `application/port/in` | `billing-web-api` (module riêng, package `webapi`) | `IssueInvoiceUseCase` ← `InvoiceController` (REST). Thêm CLI/queue consumer = thêm adapter/module cùng loại, port không đổi. |
| **Driven / secondary** — lõi gọi *ra* ngoài | `application/port/out` | `infrastructure/out/*` | `SaveInvoicePort` ← `InvoicePersistenceAdapter` (JPA); `PaymentPort` ← `PaymentGatewayAdapter` (HTTP). Đổi DB/HTTP chỉ đổi adapter. |

Thêm một kênh vào/ra mới = thêm **một adapter** (và nếu là năng lực mới ra ngoài thì thêm một driven port). Lõi (`domain` + `application`) **không đổi**.

> **Port thuộc package nào là quy ước của kit, không phải luật.** Cockburn (Hexagonal) chỉ yêu cầu "giao tiếp qua port, phụ thuộc trỏ vào lõi"; đặt driven port ở `application/port/out` (như file này) hay ở `domain` (như bản Onion) đều hợp lệ. Chọn một và giữ nhất quán trong cả codebase.

### Quy ước chung áp vào cây này

Mỗi chủ đề viết một lần ở `cross-cutting/`; dưới đây chỉ nêu chỗ đặt riêng của Hexagonal.

- [Mapping](cross-cutting/mapping.md): mapper đặt cạnh adapter dùng nó, `InvoiceDtoMapper` trong `billing-web-api/.../invoice/mapper/` và `InvoiceEntityMapper` trong `infrastructure/out/persistence/mapper/`; ACL `PaymentGatewayAdapter` map tay (khuôn J2).
- [Lombok](cross-cutting/lombok.md): hàng `domain` của bảng: `@Getter` được, `@Data` và `@Setter` bị cấm; entity JPA ở `infrastructure` dùng `@Getter @Setter @NoArgsConstructor`, cấm `@Data` và `@EqualsAndHashCode`; `lombok.config` ở gốc project.
- [Shared](cross-cutting/shared-module.md): `domain` phụ thuộc `billing-shared` (nơi `KeyedException` sống); `api-contract` không phụ thuộc nó; `shared` không import tầng nào của BC.
- [Feign client](cross-cutting/feign-contract.md): `billing-feign-client` chỉ phụ thuộc `api-contract`; consumer khai nó ở `infrastructure` của mình, không ở `application`, `domain` hay `web-api`.
- [Cấu hình](cross-cutting/configuration.md): `application.yml` ở `bootstrap` (biến thể nhiều deployable: ở từng app); `*Properties` ở `infrastructure.config` (adapter ra dùng) hoặc `webapi.config` (web), `BeanConfig` ở `bootstrap.config`; `domain` và `application` không đọc cấu hình, nhận giá trị qua constructor.
- [Exception theo key](cross-cutting/exceptions-i18n.md): enum key `BillingErrorKey` ở `domain/exception`, `KeyedException` ở `shared`; `ApiExceptionHandler` (nơi duy nhất gọi `MessageSource`), `LocaleConfig` và bundle `i18n/` cùng nằm trong `billing-web-api`.
- [Bố trí test](cross-cutting/test-layout.md): test đặt theo module; web slice ở `billing-web-api`, adapter persistence `*IT` ở `infrastructure` (biến thể adapter ra theo công nghệ: ở module persistence); test kiến trúc (`*Test`) và test context toàn app (`*IT`) ở `billing-bootstrap` (biến thể nhiều deployable: ở từng app).

## Implementation

Khi hiện thực (pom, DTO, aggregate, port, service, adapter, wiring), giữ các điểm map ở biên để lõi luôn sạch, DTO/hạ tầng không rò vào trong:

| Ranh giới | Map ở | Quy tắc |
|-----------|-------|---------|
| DTO web ↔ command/VO | `InvoiceController` (driving adapter, ở `billing-web-api`) **delegate** `InvoiceDtoMapper` (MapStruct, co-locate trong `billing-web-api`) | Controller không tự map trường; gọi `InvoiceDtoMapper` để đổi `IssueInvoiceRequest` ↔ `IssueInvoiceCommand`. |
| Aggregate ↔ JPA entity | `InvoicePersistenceAdapter` (driven adapter, ở `persistence/adapter/`) **delegate** `InvoiceEntityMapper` (MapStruct, ở `persistence/mapper/`) | `InvoiceEntity` **riêng** khỏi aggregate `Invoice`, aggregate KHÔNG mang annotation JPA; `InvoiceEntityMapper` (MapStruct) sinh `toEntity`/`toDomain`. |
| DTO service ngoài ↔ VO domain | `PaymentGatewayAdapter` (ở `infrastructure/out/payment/`) = **Anti-Corruption Layer** | Delegate `PaymentClient`; ACL **map tay** (khuôn J2, không MapStruct) không chỉ đổi tên trường — nó **dịch ngữ nghĩa giữa hai model** (model của hệ ngoài ↔ model của bạn), bảo vệ lõi khỏi khái niệm "lạ"; DTO của payment service không lọt vào lõi. `MinioStorageAdapter` (ở `infrastructure/out/storage/`) cùng khuôn cho dữ liệu file. |

**Ranh giới transaction đặt ở use case, không ở adapter.** Một use case có thể ghi nhiều aggregate/adapter và cần nguyên tử **toàn use case**; đặt `@Transactional` lẻ ở từng adapter sẽ tạo nhiều transaction rời → mất nguyên tử. Cách ngắn nhất là `@Transactional` trên application service. Muốn `application` không dùng Spring thì khai báo một **`TransactionPort` (Unit of Work)** ở `application/port/out`, hiện thực `SpringTransactionAdapter` ở `infrastructure/out`, service gọi `txPort.inTransaction(() -> …)`; hoặc bọc transactional proxy quanh service ở `bootstrap`. Theo quy tắc DDD **một transaction sửa một aggregate** (Vernon, *Effective Aggregate Design* [Unverified]) — cần đổi nhiều aggregate thì dùng eventual consistency (domain event), đừng nới transaction.

Domain event: aggregate `Invoice` ghi event nội bộ (`pullDomainEvents()`); **service/adapter phát sau khi lưu, TRONG cùng transaction** với lệnh ghi. Phát ra bus **ngoài** sau khi commit là **dual-write** (lưu xong nhưng phát lỗi → mất event); muốn phát ra ngoài đáng tin cậy thì dùng **transactional outbox** (ghi event cùng transaction, một relay đọc outbox phát sau).

## Standards

- **Dependency Rule:** phụ thuộc chỉ trỏ vào trong; `billing-domain` **không** có dependency Spring/JPA, vi phạm là lỗi compile [Unverified: chưa chạy trên project nhiều module]. `billing-application` không có JPA; Spring chỉ khai `spring-context` và `spring-tx` để dùng `@Service`, `@Transactional`, phần còn lại của Spring do `applicationChiDungAnnotationSpring` chặn. Khung ví dụ khai bean ở `BeanConfig`: mỗi bean chọn một cách, `@Service` hoặc `BeanConfig`.
- **Driving port:** tên use case + hậu tố `UseCase` (vd `IssueInvoiceUseCase`); command đi kèm hậu tố `Command` (`IssueInvoiceCommand`).
- **Driven port:** động từ/năng lực + hậu tố `Port` (vd `SaveInvoicePort`, `NotificationPort`, `PaymentPort`, `EventPublisherPort`, `FileStoragePort`). Mỗi adapter ra ở `out/<loại>/` hiện thực đúng một driven port.
- **Adapter:** công nghệ/ngữ cảnh + vai trò + hậu tố `Adapter` (vd `InvoicePersistenceAdapter`, `KafkaEventPublisherAdapter`, `MinioStorageAdapter`, `PaymentGatewayAdapter`). Consumer và scheduler inbound không dùng hậu tố `Adapter` (`PaymentReceivedConsumer`, `OverdueInvoiceScheduler`).
- **HTTP client ra ngoài (Feign/@HttpExchange):** interface khai lời gọi HTTP đặt hậu tố `Client` (`PaymentClient`) cạnh adapter trong `out/<service>/`; **ưu tiên `@HttpExchange`** (Spring khuyến nghị) hơn `@FeignClient` (OpenFeign đang bảo trì). Adapter (`*GatewayAdapter`) delegate `*Client` + **ACL map tay** để DTO ngoài không lọt vào lõi. Interface client lý tưởng dùng lại `*-api-contract`/internal-api của service bị gọi. (Publish contract liên-repo + wiring consumer đầy đủ: [ARD.md](ARD.md) mục 6.)
- **Messaging/outbox:** publish ra ngoài qua `EventPublisherPort` ← `KafkaEventPublisherAdapter`; ghi `OutboxEntity` **cùng transaction** lệnh ghi, `OutboxRelay` (`@Scheduled`) đọc outbox rồi publish (tránh dual-write).
- **Persistence outbound (JPA) = 4 folder chuẩn:** `persistence/adapter/` (adapter class `*PersistenceAdapter`), `persistence/entity/` (JPA entity), `persistence/mapper/` (MapStruct), `persistence/repository/` (Spring Data). Adapter KHÔNG nằm trực tiếp dưới `persistence/`.
- **Quy tắc mapper (Java — BẮT BUỘC):** mỗi khi một adapter cần map giữa hai model, **TẠO folder `mapper/` cạnh adapter đó** + một **interface MapStruct RIÊNG** (`@Mapper(componentModel = "spring")`, `*DtoMapper` / `*EntityMapper`) — KHÔNG map tay inline trong adapter, KHÔNG gom mapper dùng chung. Vị trí: DTO↔command là `InvoiceDtoMapper` ở `billing-web-api/.../mapper/`; aggregate↔entity là `InvoiceEntityMapper` ở `persistence/mapper/`. Ngoại lệ: ACL (`PaymentGatewayAdapter`) map tay để dịch ngữ nghĩa.
- **Package theo chiều port:** `port/in` (driving) và `port/out` (driven) ở `application`; adapter driving (web) ở module `billing-web-api` (package `webapi`), adapter driven ở `infrastructure/out`; consumer và scheduler inbound ở `billing-inbound` (package `inbound`).
- **Một transaction = một aggregate** (Vernon [Unverified]): mỗi use case ghi một aggregate instance; liên aggregate dùng eventual consistency, không nới transaction để ôm nhiều aggregate.
- **Naming:** adapter kết thúc `Adapter`, driven port kết thúc `Port`, driving port kết thúc `UseCase`; quy ước kiểm bằng review, file rule mẫu chưa có rule đặt tên `[Inference]` (xem mục ArchUnit ở [Architecture](#architecture)).
- **Exception:** lỗi nghiệp vụ ở `domain` kế thừa `KeyedException`, mang key và tham số, không mang câu chữ; dịch ở `ApiExceptionHandler` ở `billing-web-api` (`cross-cutting/exceptions-i18n.md`).
- **Cấu hình:** `domain` và `application` không đọc cấu hình; mọi giá trị đi qua lớp `*Properties` ở gói `config` rồi vào constructor (`cross-cutting/configuration.md`).
- Đặt tên theo **Ubiquitous Language** của nghiệp vụ, không theo thuật ngữ kỹ thuật.

## Best Practices

- Giữ `domain` thuần POJO; `application` chỉ thêm `@Service`, `@Transactional`. Để trình biên dịch và ArchUnit ép ranh giới thay vì dựa vào review.
- Đặt quy tắc nghiệp vụ (invariant, chuyển trạng thái, tính toán) trong aggregate/domain service; application service (`IssueInvoiceService`) chỉ **điều phối**.
- Map dữ liệu ở biên: controller **delegate** `InvoiceDtoMapper` (MapStruct) để map DTO↔command, adapter persistence **delegate** `InvoiceEntityMapper` (MapStruct) để map aggregate↔entity, ACL (`PaymentGatewayAdapter`) map DTO ngoài↔VO bằng tay. Mapper co-locate cạnh adapter dùng nó, không gom vào một package infra dùng chung.
- Tham chiếu aggregate khác **bằng ID** (`CustomerId`), không nhúng trực tiếp object.
- Transaction bao quanh **use case** (`@Transactional` trên application service, hoặc `TransactionPort`/proxy ở `bootstrap`), không rải `@Transactional` ở từng adapter; **một transaction sửa một aggregate**.
- Aggregate ghi domain event nội bộ; phát **trong cùng transaction** với lệnh ghi; phát ra hệ ngoài thì qua **transactional outbox** để tránh dual-write.
- Thêm kênh vào/ra = thêm **một adapter**; năng lực mới ra ngoài = thêm **một driven port**. Lõi không đổi.

## Anti-patterns

- `import org.springframework.*` / `jakarta.persistence.*` / JDBC trong `billing-domain`; trong `billing-application` thì cấm JPA, JDBC và mọi thứ của Spring ngoài `@Service`/`@Component`, `@Transactional`.
- Nhét quy tắc nghiệp vụ vào `InvoiceController` hoặc `IssueInvoiceService` (phải nằm ở aggregate/domain service).
- Gắn annotation JPA (`@Entity`, `@Table`) lên aggregate `Invoice` — trộn model nghiệp vụ với model lưu trữ.
- Dùng chung một class cho web-DTO, aggregate và JPA-entity (rò rỉ + anemic model).
- Để DTO của payment service trôi thẳng vào lõi (thiếu Anti-Corruption Layer).
- Đặt mapper (`*Mapper`) ở `domain`/`application` là sai — mapper thuộc adapter, nằm trong gói `mapper` của `webapi` hoặc `infrastructure` theo `ARD.md` mục 5 và 9.
- Để MapStruct map thẳng DTO của service ngoài, bỏ qua dịch ngữ nghĩa của ACL (`PaymentGatewayAdapter` phải giữ code tay).
- `billing-api-contract` phụ thuộc `billing-domain` hoặc `billing-shared`, hoặc chứa logic.
- `billing-shared` chứa tên aggregate, quy tắc nghiệp vụ, Spring hay JPA; `billing-feign-client` phụ thuộc module nào ngoài `api-contract`; consumer khai `feign-client` ở `application`, `domain` hay `web-api` thay vì `infrastructure`.
- Đọc cấu hình (`@Value`, `Environment`, `System.getenv`) ngoài gói `config`; exception nghiệp vụ mang câu chữ thay vì key; gọi `MessageSource` ngoài `ApiExceptionHandler`.
- `@Data`/`@Setter` trên aggregate ở `billing-domain`; `@Data`/`@EqualsAndHashCode` trên entity JPA ở tầng `infrastructure`.
- Phát domain event ngay trong lõi thay vì để service/adapter phát sau khi lưu.
- Phát domain event ra bus **ngoài** sau commit mà không có outbox (dual-write → mất event).
- Rải `@Transactional` ở từng adapter cho use case ghi nhiều aggregate/adapter → nhiều transaction rời, mất nguyên tử.
- Thêm kênh I/O bằng cách sửa lõi thay vì thêm adapter.
- `billing-web-api` phụ thuộc `billing-infrastructure` hoặc import adapter ra (`..infrastructure.out..`) — phá cô lập module; controller chỉ gọi use case qua `application`, không đụng thẳng adapter persistence/HTTP.
- Để web controller lại trong `billing-infrastructure` (hoặc để `billing-infrastructure` giữ `spring-boot-starter-web` cho inbound) — inbound web phải nằm ở `billing-web-api`.
- Consumer hoặc scheduler trong `billing-inbound` khai `billing-infrastructure` hoặc gọi thẳng adapter ra thay vì use case qua `port/in`: mất lớp chặn của Maven [Unverified: chưa chạy trên project nhiều module].

## Examples

Luồng `POST /api/invoices` (phát hành hoá đơn) đi qua cấu trúc:

1. `InvoiceController` (driving adapter, ở module `billing-web-api`) nhận `IssueInvoiceRequest` (DTO), **delegate** `InvoiceDtoMapper` (MapStruct) để map sang `IssueInvoiceCommand` (dùng VO của domain), gọi `IssueInvoiceUseCase` của `application`.
2. `IssueInvoiceService` (application) **điều phối**: dựng `Invoice` (aggregate), gọi `PaymentPort` xử lý thanh toán, gọi phương thức nghiệp vụ `invoice.issue()`, rồi `SaveInvoicePort.save()` và `NotificationPort`.
3. Quy tắc nghiệp vụ (invariant, chuyển trạng thái, tính tiền) nằm trong `Invoice`/`Money` ở **domain** — service chỉ gọi, không tự quyết.
4. Các port out được nối tới adapter thật (`InvoicePersistenceAdapter`, `PaymentGatewayAdapter`…) qua `BeanConfig` ở **bootstrap**.

## Checklist

Scaffold coi là đúng khi:

- [ ] pom của `billing-domain` **không** có dependency Spring/JPA; pom của `billing-application` không có JPA, Spring chỉ `spring-context`, `spring-tx`.
- [ ] `mvn test` xanh **không cần** DB (unit test lõi mock port); adapter có **integration test** (Testcontainers) — "không cần DB" chỉ áp cho unit test lõi.
- [ ] **ArchUnit test xanh:** lõi không phụ thuộc adapter, inbound không gọi thẳng outbound, adapter ra không vòng lẫn, domain không dùng Spring/JPA/JDBC, application chỉ dùng `@Service`, `@Transactional` của Spring, lớp nào cũng thuộc một tầng; `CrossCuttingArchitectureTest` xanh (Lombok, cấu hình, exception theo key, `shared`).
- [ ] Bảng "Chiều phụ thuộc" khớp pom: `domain` → `shared`; `application` → `domain`; `web-api` → `application`, `api-contract`; `api-contract` không `shared`; `feign-client` chỉ `api-contract`.
- [ ] `lombok.config` có `addLombokGeneratedAnnotation`; `domain` không `@Data`/`@Setter`.
- [ ] `application.yml` ở `bootstrap` (biến thể nhiều deployable: ở từng app); `*Properties` ở gói `config`; bundle `i18n/` có `messages.properties`, `messages_vi`, `messages_en` và đủ key của `BillingErrorKey`.
- [ ] Thư mục test từng module khớp `cross-cutting/test-layout.md` (`*Test` ở surefire, `*IT` ở failsafe).
- [ ] Controller (`InvoiceController`) nằm ở `billing-web-api`, chỉ map DTO ↔ command, không chứa quy tắc nghiệp vụ.
- [ ] `billing-web-api` **không** khai dependency tới `billing-infrastructure` (Maven ép inbound↮outbound [Unverified: chưa chạy trên project nhiều module]); `billing-infrastructure` **không** còn `spring-boot-starter-web` cho inbound.
- [ ] Adapter JPA delegate `InvoiceEntityMapper` (MapStruct) để map aggregate ↔ entity; aggregate không có annotation JPA.
- [ ] Ranh giới transaction ở use case (`@Transactional` trên application service, hoặc `TransactionPort`/proxy), không ở adapter; một transaction một aggregate.
- [ ] Mỗi driven port có đúng một điểm hiện thực ở `infrastructure/out`; lắp ráp ở `bootstrap`.
- [ ] `billing-inbound` (nếu dựng) không khai `billing-infrastructure`; `inboundKhongGoiAdapterRa` xanh.

## References

- [ARD.md](ARD.md) — Dependency Rule, vai trò module (baseline 5 module; template này tách thêm `billing-web-api` → 6, cộng `billing-shared`, `billing-feign-client`, `billing-inbound` và `billing-event-contract` tuỳ chọn), checklist review PR (mục 7).
- Ghi **lựa chọn kiến trúc này thành ADR** (theo `docs/decisions/_TEMPLATE.md`) trong `docs/decisions/` — vì sao chọn Hexagonal + DDD cho BC này, các phương án đã cân nhắc, hệ quả.
- ArchUnit — <https://www.archunit.org>: fitness function ép ranh giới kiến trúc (Ford/Parsons/Kua, *Building Evolutionary Architectures* [Unverified]).

## Related

- [python-hexagonal-ddd.template.md](python-hexagonal-ddd.template.md) — cùng kiến trúc Hexagonal + DDD, stack Python.
- [java-onion-ddd.template.md](java-onion-ddd.template.md) — biến thể Onion: repository interface ở `domain`, tách Domain Service khỏi Application Service.
- [java-hexagonal-cqrs.template.md](java-hexagonal-cqrs.template.md) — thêm CQRS: tách luồng ghi (Command) khỏi đọc (Query).
