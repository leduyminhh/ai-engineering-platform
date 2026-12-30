# Template: Java · Onion + DDD

## Summary

Blueprint **cấu trúc** cho một Bounded Context viết bằng Java theo kiến trúc **Onion + DDD**, tổ chức thành 5 module Maven bị **trình biên dịch cô lập** [Unverified: chưa chạy trên project nhiều module], cộng 3 module tuỳ chọn (`billing-shared`, `billing-feign-client`, `billing-event-contract`). File mô tả cây thư mục, vai trò & ranh giới từng module, chiều phụ thuộc, hai điểm đặc trưng của Onion (repository interface ở `domain`, tách Domain Service khỏi Application Service), quy tắc mapping, quy ước đặt tên, chỗ đặt cấu hình, exception theo key và thư mục test. Cây thư mục **minh hoạ bằng domain `billing`** (aggregate `Invoice`) cho dễ hình dung — thay bằng domain thật theo bảng đối chiếu ở [Context](#context). **Không chứa code skeleton** — chỉ là blueprint cấu trúc để scaffold; code nghiệp vụ viết theo blueprint này.

## Context

- **Stack:** Maven multi-module · Java 17 · Spring Boot 3.3.x. **CHỈ áp dụng stack Java.**
- **Phạm vi file:** chỉ mô tả **CẤU TRÚC**. Quy tắc chung (Dependency Rule, vai trò module, checklist review) xem [ARD.md](ARD.md); bản Python cùng kiến trúc: [python-onion-ddd.template.md](python-onion-ddd.template.md).
- **Số module:** ARD mô tả baseline 5 module và Onion giữ nguyên 5 module đó (`api-contract`, `domain`, `application`, `infrastructure`, `bootstrap`; biến thể thêm module); ở dạng mặc định, web controller, consumer, scheduler và bundle `i18n/` nằm trong `billing-infrastructure`, khác Hexagonal/CQRS có module riêng `billing-web-api` và `billing-inbound` (tuỳ chọn). `billing-shared`, `billing-feign-client` và `billing-event-contract` là 3 module tuỳ chọn thêm vào, tối đa 8 module (chưa tính module của hai biến thể).
- **Khi nào dùng:** domain nhiều quy tắc nghiệp vụ, ít kênh vào/ra — nhấn mạnh domain model, phân tầng tường minh. (Đây là **mặc định** của kit; chọn Hexagonal khi số kênh I/O là yếu tố nổi trội.)
- **Đối chiếu domain minh hoạ ↔ vai trò:** cây dùng domain `billing`; cột phải là "chỗ trống" cần thay khi áp cho domain của bạn.

| Vai trò (chỗ trống) | Ý nghĩa | Ví dụ trong cây `billing` |
|---------------------|---------|---------------------------|
| Bounded Context | thư mục gốc + segment package | `billing` |
| Aggregate Root | thực thể gốc của cụm nhất quán | `Invoice` |
| Entity con | thực thể nằm trong aggregate | `InvoiceLine` |
| Value Object | giá trị bất biến | `Money`, `TaxRate` |
| Aggregate liên quan | tham chiếu **bằng ID** | `Customer` → `CustomerId` |
| Domain event | biến cố nghiệp vụ | `InvoiceIssuedEvent` |
| Domain service | logic liên nhiều đối tượng | `PricingService` |
| Specification | điều kiện nghiệp vụ tái dùng | `HighValueInvoiceSpec` |
| Repository (ở domain) | cổng lưu trữ khai báo trong lõi | `InvoiceRepository` |
| Use case | một tình huống sử dụng | `IssueInvoice` → `IssueInvoiceService` / `…Command` / `…Request` |
| Gateway (ở application) | năng lực hạ tầng ngoài domain | `NotificationGateway`, `DomainEventPublisher` |
| Lớp khởi động | entrypoint Spring Boot | `BillingApplication` |
| Tài nguyên URL | danh từ trên REST path | `invoices` |

## Problem

Nghiệp vụ dễ bị buộc chặt vào framework và hạ tầng: logic lẫn trong controller hay JPA entity, đổi DB/khung là đụng vào lõi, phải dựng cả Spring + DB mới test được. Với domain nặng quy tắc, còn cần chỗ đặt **logic liên nhiều đối tượng** (không thuộc riêng aggregate nào) và **điều kiện nghiệp vụ tái dùng** sao cho chúng nằm trong lõi, không rò ra tầng điều phối hay hạ tầng.

## Solution

Onion + DDD: chia thành **5 module Maven** (cộng 3 module tuỳ chọn), các tầng bọc quanh `domain` như vòng tròn đồng tâm, **phụ thuộc chỉ trỏ vào trong** về phía `domain` — vi phạm là **lỗi biên dịch**, không cần review thủ công [Unverified: chưa chạy trên project nhiều module]. Khác Hexagonal ở hai điểm: **repository interface khai báo ngay trong `domain`** (để Domain Service dùng được), và **Domain Service** (nghiệp vụ thuần) tách khỏi **Application Service** (điều phối + transaction). DDD tactical (aggregate, value object, domain event, domain service, specification) giữ toàn bộ quy tắc nghiệp vụ nằm trong lõi.

## Architecture

### Cây thư mục

Cây dưới minh hoạ domain `billing` (aggregate `Invoice`). Mỗi tầng là **một module Maven** đặt tên `billing-<tầng>` để artifactId là duy nhất trong reactor. Ở **package lá** chỉ nêu **một file tượng trưng**; chú thích `+ …` báo còn file cùng loại — điều quan trọng là **cây package**, không phải liệt kê hết file.

<!-- block:ONION-TREE -->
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
│   │   ├── specification/
│   │   │   └── HighValueInvoiceSpec.java             # SPECIFICATION — điều kiện nghiệp vụ tái dùng
│   │   ├── repository/
│   │   │   └── InvoiceRepository.java                # interface KHAI BÁO Ở LÕI (đặc trưng Onion)
│   │   └── exception/
│   │       ├── BillingErrorKey.java                  # enum key <bc>.<aggregate>.<lý-do>
│   │       └── InvoiceNotDraftException.java         # lỗi nghiệp vụ, kế thừa KeyedException
│   └── src/test/java/com/acme/billing/domain/
│       └── service/PricingServiceTest.java           # unit test lõi — không cần Spring/DB
│
├── billing-application/                              # điều phối use case — không JPA, không HTTP
│   ├── src/main/java/com/acme/billing/application/
│   │   ├── service/
│   │   │   └── IssueInvoiceService.java              # APPLICATION SERVICE — điều phối, KHÔNG nghiệp vụ
│   │   ├── command/
│   │   │   └── IssueInvoiceCommand.java              # kiểu cửa vào (ghi)
│   │   ├── query/
│   │   │   └── GetInvoiceQuery.java                  # kiểu cửa vào (đọc), cạnh command/
│   │   ├── exception/
│   │   │   └── InvoiceIssueRejectedException.java    # lỗi tầng application, kế thừa KeyedException; key ở domain/exception
│   │   ├── policy/
│   │   │   └── InvoiceIssuePolicy.java               # record giá trị thuần, BeanConfig dựng từ *Properties
│   │   └── port/                                     # gateway hạ tầng KHÔNG thuộc domain; kiểu cửa ra đi kèm
│   │       ├── Page.java                             #   kiểu cửa ra (trang kết quả)
│   │       └── NotificationGateway.java              #   (+ DomainEventPublisher, PaymentGateway, EventPublisherGateway, FileStorageGateway)
│   └── src/test/java/com/acme/billing/application/
│       └── service/IssueInvoiceServiceTest.java      # mock repository/gateway, không cần Spring
│
├── billing-infrastructure/                           # VÒNG NGOÀI cùng — hiện thực interface, nơi DUY NHẤT có Spring/JPA/mạng (biến thể: web, inbound hoặc adapter ra tách module, vẫn dùng Spring)
│   ├── src/main/java/com/acme/billing/infrastructure/
│   │   ├── config/
│   │   │   ├── LocaleConfig.java                     #   AcceptHeaderLocaleResolver mặc định vi
│   │   │   └── PaymentProperties.java                #   *Properties của nhóm app.payment, cạnh adapter dùng nó
│   │   ├── web/
│   │   │   ├── InvoiceController.java                # gọi thẳng IssueInvoiceService
│   │   │   ├── mapper/
│   │   │   │   └── InvoiceDtoMapper.java             #   MapStruct: DTO ↔ command
│   │   │   └── advice/
│   │   │       └── ApiExceptionHandler.java          #   @RestControllerAdvice — nơi DUY NHẤT gọi MessageSource
│   │   ├── inbound/                                  # consumer, scheduler GỌI USE CASE qua application, không chạm adapter ra
│   │   │   ├── messaging/                            # consumer event vào (Kafka)
│   │   │   │   ├── InvoiceRequestConsumer.java       #   @KafkaListener → gọi use case, map bằng mapper
│   │   │   │   └── mapper/
│   │   │   │       └── InvoiceRequestMapper.java     #   MapStruct: message ↔ command
│   │   │   └── scheduler/
│   │   │       └── OverdueInvoiceScheduler.java      #   @Scheduled gọi use case (KHÁC OutboxRelay bên dưới)
│   │   ├── persistence/                              # driven persistence — 4 folder chuẩn: adapter/entity/mapper/repository
│   │   │   ├── adapter/
│   │   │   │   └── JpaInvoiceRepository.java         #   hiện thực InvoiceRepository CỦA DOMAIN (adapter class)
│   │   │   ├── entity/
│   │   │   │   └── InvoiceEntity.java                #   entity JPA — RIÊNG khỏi aggregate
│   │   │   ├── mapper/
│   │   │   │   └── InvoiceEntityMapper.java          #   MapStruct: aggregate ↔ InvoiceEntity (class riêng, @Mapper)
│   │   │   └── repository/
│   │   │       └── SpringDataInvoiceRepository.java  #   Spring Data JPA
│   │   ├── notification/
│   │   │   └── EmailNotificationGateway.java         # hiện thực NotificationGateway
│   │   ├── event/
│   │   │   └── SpringDomainEventPublisher.java       # cầu nối domain event -> Spring event bus (in-process)
│   │   ├── messaging/                                # publish event ra ngoài (Kafka) + transactional outbox
│   │   │   ├── KafkaEventPublisherAdapter.java       #   hiện thực EventPublisherGateway
│   │   │   └── outbox/
│   │   │       ├── OutboxEntity.java                 #   bản ghi outbox (JPA) — ghi CÙNG transaction lệnh ghi
│   │   │       └── OutboxRelay.java                  #   @Scheduled KỸ THUẬT của adapter ra: đọc outbox → publish (tránh dual-write), không gọi use case
│   │   ├── storage/                                  # lưu file/blob (MinIO/S3)
│   │   │   └── MinioStorageAdapter.java              #   hiện thực FileStorageGateway
│   │   └── payment/                                  # OUTBOUND HTTP client (Feign/@HttpExchange) = Anti-Corruption Layer
│   │       ├── PaymentClient.java                    #   @HttpExchange (hoặc @FeignClient) — khai báo lời gọi HTTP
│   │       └── PaymentGatewayAdapter.java            #   hiện thực PaymentGateway; delegate PaymentClient + ACL map tay
│   ├── src/main/resources/i18n/                      # messages.properties (gốc), messages_vi, messages_en
│   ├── src/main/resources/db/migration/              # Flyway: V<n>__<mô_tả>.sql, một chuỗi version cho cả bảng outbox
│   │   └── V1__init.sql
│   └── src/test/java/com/acme/billing/infrastructure/
│       ├── web/
│       │   ├── InvoiceControllerTest.java            # web slice (MockMvc)
│       │   └── advice/MessageKeysTest.java           # mọi key của BillingErrorKey có ở messages_vi và messages_en
│       ├── persistence/
│       │   └── adapter/JpaInvoiceRepositoryIT.java   # integration (Testcontainers)
│       └── payment/
│           └── PaymentGatewayAdapterTest.java        # server HTTP giả trong JVM
│
├── billing-feign-client/                             # (tuỳ chọn) chỉ khi BC publish API cho service khác gọi bằng Feign
│   └── src/main/java/com/acme/billing/feign/
│       └── BillingFeignClient.java                   #   @FeignClient + ErrorDecoder; chỉ dùng DTO của api-contract
│
├── billing-event-contract/                           # (tuỳ chọn) chỉ khi publish hoặc consume event; không module BC nào
│   ├── docs/topics.md                                # topic, key, producer, consumer, tương thích
│   └── src/main/
│       ├── avro/InvoiceIssued.avsc                   # Avro; namespace com.acme.billing.contract.event (chọn Avro hoặc JSON Schema theo topic)
│       └── resources/schema/invoice-issued.schema.json
│
└── billing-bootstrap/                                # main() + wiring — module DUY NHẤT "thấy" tất cả (dạng mặc định)
    ├── src/main/java/com/acme/billing/bootstrap/
    │   ├── BillingApplication.java                   #   @SpringBootApplication
    │   └── config/
    │       └── BeanConfig.java                       #   lắp ráp bean cho lõi (PricingService, Spec, Service)
    ├── src/main/resources/application.yml            # ${ENV_NAME:mặc-định} dưới app: — nơi DUY NHẤT có application.yml (biến thể nhiều deployable: mỗi app một file)
    └── src/test/java/com/acme/billing/
        ├── architecture/
        │   └── OnionArchitectureTest.java            #   ArchUnit (+ CrossCuttingArchitectureTest.java)
        └── bootstrap/
            └── BillingApplicationIT.java             #   context toàn app
```

> **Ghi chú cây:** [Unverified] Thêm `billing-shared`, `billing-feign-client`, `billing-event-contract`, `inbound/`, `db/migration/`, `exception/`, `policy/`, `config/`, `i18n/` và các thư mục test là đề xuất theo `cross-cutting/`; chưa dựng thành project nhiều module nào để chạy. Cách đặt `MessageKeysTest` và các file test ví dụ là gợi ý, chỉ vị trí thư mục khớp bảng test của `cross-cutting/test-layout.md`.

> **Phạm vi của file:** mọi chỗ đặt module trong file này (cây, bảng, mã mẫu, quy ước, checklist, ArchUnit, cross-cutting) mô tả dạng mặc định: một deployable (một `billing-bootstrap` có `main()`, `application.yml`, test kiến trúc và `BillingApplicationIT`) và adapter ra chung `billing-infrastructure`. Khi dùng mục [Biến thể: nhiều deployable chung lõi](#biến-thể-nhiều-deployable-chung-lõi) hoặc [Biến thể: adapter ra theo công nghệ](#biến-thể-adapter-ra-theo-công-nghệ), mục đó thắng và đổi vị trí module như nó mô tả.

> **Tên module vs tầng:** thư mục/artifactId là `billing-<tầng>` (`billing-domain`, `billing-application`…) để phân biệt rõ trong reactor; phần đuôi (`api-contract`, `shared`, `domain`, `application`, `infrastructure`, `feign-client`, `bootstrap`) là **tầng**, còn package Java giữ nguyên `com.acme.billing.<tầng>` — riêng `billing-api-contract` dùng package `com.acme.billing.contract`, `billing-feign-client` dùng `com.acme.billing.feign` và `billing-event-contract` dùng `com.acme.billing.contract.event`.

### Vai trò & ranh giới từng module

Năm module Maven cố định (biến thể thêm module) cộng ba module tuỳ chọn (`shared`, `feign-client`, `event-contract`), mỗi module một trách nhiệm; **ranh giới do trình biên dịch ép** (không khai báo dependency thì không import được) [Unverified: chưa chạy trên project nhiều module]. Pom của module lõi chặn core khai Spring/JPA; đường bắc cầu qua `shared` được rule `sharedDocLap` (ArchUnit) kiểm `shared` không phụ thuộc Spring/JPA/tầng BC, không chỉ dựa vào pom [Inference].

- **`billing-api-contract`** — hợp đồng gọi liên service: DTO phẳng ổn định + khai báo endpoint (`@HttpExchange`). **Chỉ hợp đồng, KHÔNG logic, KHÔNG domain, KHÔNG `shared`.**
- **`billing-shared`** (tuỳ chọn) — phần kỹ thuật thuần mọi tầng cùng dùng: hằng số, util tĩnh, `KeyedException` + `ErrorKey`. Không tên aggregate, không quy tắc nghiệp vụ, không Spring/JPA. `domain` khai nó trực tiếp; các module khác nhận qua bắc cầu `[Inference]` (chưa chạy Maven) (`cross-cutting/shared-module.md`).
- **`billing-domain`** — LÕI nghiệp vụ: aggregate (`Invoice`), value object (`Money`), domain event, **domain service** (`PricingService`), **specification** (`HighValueInvoiceSpec`), **repository interface** (`InvoiceRepository`), enum key lỗi của BC (`BillingErrorKey`) và exception nghiệp vụ kế thừa `KeyedException`. **POJO thuần, KHÔNG `import org.springframework.*` / `jakarta.persistence.*` / JDBC.** Vòng trong cùng, không biết gì về hạ tầng; phụ thuộc duy nhất là `shared` (nếu có).
- **`billing-application`** — Application Service (`IssueInvoiceService`) điều phối use case + **khai báo gateway** hạ tầng không thuộc domain (`NotificationGateway`, `DomainEventPublisher`, `PaymentGateway`). Không chứa quy tắc nghiệp vụ (ở `domain`), không chứa chi tiết hạ tầng (ở `infrastructure`). Plain class; Spring chỉ `@Service`, `@Transactional`. Kiểu đi kèm: `command/`, `query/` (kiểu cửa vào), `port/` (gateway và kiểu cửa ra như `Page`), `exception/` (lỗi tầng application, kế thừa `KeyedException`), `policy/` (record giá trị thuần, không đọc cấu hình).
- **`billing-infrastructure`** — vòng ngoài cùng (dạng mặc định): hiện thực repository của domain (`JpaInvoiceRepository`) + gateway của application, web controller, `@RestControllerAdvice` (`ApiExceptionHandler`, nơi duy nhất dịch key lỗi thành câu chữ theo locale), `LocaleConfig`, bundle `i18n/`, HTTP client. Nơi duy nhất được đụng Spring, JPA, mạng (biến thể: `billing-web`, `billing-inbound` và module `billing-adapter-*` cũng vậy). Consumer và scheduler inbound (`inbound/`) gọi use case qua `application`; migration `db/migration/` (Flyway) nằm ở đây. Map DTO/entity ↔ kiểu của lõi. Mapper (`InvoiceDtoMapper`, `InvoiceEntityMapper`) sống trong `infrastructure`, co-locate ngay cạnh adapter dùng nó, để adapter (controller, repository) luôn thin. `*Properties` đặt ở `infrastructure/config/`, cạnh adapter dùng nó.
- **`billing-feign-client`** (tuỳ chọn) — client Feign cho consumer, publish từ CI của provider; chỉ thêm khi BC publish API cho service khác gọi bằng Feign (`cross-cutting/feign-contract.md`).
- **`billing-bootstrap`** — `main()`, `@SpringBootApplication`, `application.yml`, `BeanConfig`, lắp ráp bean (biến thể nhiều deployable: không có `main()` và `application.yml`, mỗi app có riêng). **Module duy nhất "thấy" tất cả** (dạng một deployable); giữ Spring và wiring ra khỏi lõi. Chứa test kiến trúc và test context toàn app (biến thể nhiều deployable: ở từng app).
- **`billing-event-contract`** (tuỳ chọn) — schema và topic của event bất đồng bộ (Avro hoặc JSON Schema, `docs/topics.md`); chỉ dựng khi publish hoặc consume event. Không phụ thuộc module BC nào. Producer dùng nó ở adapter messaging trong `billing-infrastructure` (mặc định); consumer dùng nó ở `inbound/`. `domain`, `application`, `api-contract` không khai.

**Scheduler kỹ thuật khác scheduler inbound ở chỗ gọi use case.** `OutboxRelay` (`infrastructure/messaging/outbox/`) chỉ đọc outbox và publish, là việc kỹ thuật của adapter ra, nên ở lại đó. `OverdueInvoiceScheduler` (`infrastructure/inbound/scheduler/`) gọi use case qua `application` và không chạm adapter ra.

### Chiều phụ thuộc

Mũi tên chỉ trỏ **vào trong**, về phía `domain`:

<!-- block:ONION-DEPS -->
| Module | Được phụ thuộc |
|--------|----------------|
| `billing-shared` | **không phụ thuộc module BC nào, không Spring**: chỉ JDK; test `junit-jupiter` |
| `billing-api-contract` | `spring-web` (cho `@HttpExchange` — contract không phải lõi nên được phép); không module BC nào, không `shared` |
| `billing-domain` | `:billing-shared`, `lombok` (scope `provided`); test `junit-jupiter`. Không Spring, JPA |
| `billing-application` | `:billing-domain` (`shared` đến qua `domain`), `lombok` (`provided`); test thêm `mockito-core`, `mockito-junit-jupiter`. Không JPA; Spring chỉ `spring-context`, `spring-tx` khi dùng `@Service`, `@Transactional` |
| `billing-infrastructure` | `:billing-application`, `:billing-domain`, `:billing-api-contract`, `:billing-event-contract` (tuỳ chọn), `spring-boot-starter-web`, `spring-boot-starter-data-jpa`, `h2` (runtime), `org.flywaydb:flyway-core` [Unverified: DB cụ thể có thể cần module Flyway riêng; chưa chạy], `org.mapstruct:mapstruct` + processor, `lombok` (`provided`); theo adapter dùng: `spring-kafka` (messaging/outbox), `io.minio:minio` hoặc `s3` (storage), `<service-khác>-feign-client` hoặc `spring-cloud-openfeign` **hoặc** `spring-web` (`@HttpExchange`) cho HTTP client ra ngoài. Test: `spring-boot-starter-test` (MockMvc) |
| `billing-feign-client` | `:billing-api-contract`, `spring-cloud-starter-openfeign` |
| `billing-event-contract` | không module BC nào, không Spring; thư viện schema theo topic (Avro hoặc JSON Schema); test `junit-jupiter` |
| `billing-bootstrap` | `:billing-api-contract`, `:billing-domain`, `:billing-application`, `:billing-infrastructure`, `spring-boot-maven-plugin` (repackage); test thêm `archunit-junit5`, `spring-boot-starter-test` (biến thể nhiều deployable: khai ở từng app). Ở biến thể nhiều deployable, bootstrap bỏ repackage; mỗi app khai module web hoặc inbound của nó (xem mục Biến thể) |

- `api-contract` **không** phụ thuộc `shared`: contract là thứ service khác kéo về, không được kéo theo `KeyedException` hay util nội bộ. `feign-client` không phụ thuộc `domain`, `application`, `infrastructure`, `shared`.
- Consumer khai `<bc>-feign-client` chỉ ở `infrastructure` của mình, nơi adapter ACL gọi client rồi map DTO sang value object của `domain`.
- [Inference] `bootstrap` thấy `shared` qua `domain` và không khai `feign-client`: module đó dành cho service khác gọi bạn, không dành cho chính bạn. Chưa chạy trên project Onion nhiều module Maven nào.
- `billing-event-contract` không khai trong `domain`, `application`, `api-contract`; chỉ `billing-infrastructure` (adapter messaging và `inbound/`) khai nó (biến thể: `billing-inbound` và module adapter messaging khai thay phần tương ứng).

### Biến thể: nhiều deployable chung lõi

Điều kiện dùng: cùng một Bounded Context cần chạy từ hai tiến trình khác nhau về nhịp scale, nhịp release hoặc bộ dependency (ví dụ API và worker tiêu thụ event). Chỉ khác cấu hình thì giữ một `bootstrap` và bật tắt bằng property.

- `billing-bootstrap` thành **thư viện wiring**: giữ `BeanConfig` và lắp bean, **không** có `main()`, **không** có `application.yml`, **không** repackage (bỏ `spring-boot-maven-plugin` khỏi bootstrap). Bootstrap không khai `billing-web` và `billing-inbound`; mỗi app khai module của nó.
- Tách `infrastructure/web` thành module `billing-web` và `infrastructure/inbound` thành module `billing-inbound`, giữ nguyên package `com.acme.billing.infrastructure.web` và `com.acme.billing.infrastructure.inbound`. `billing-web` phụ thuộc `application`, `api-contract`; `billing-inbound` phụ thuộc `application` và `event-contract` (tuỳ chọn). Cả hai không phụ thuộc `billing-infrastructure`.
- [Inference] `LocaleConfig` và bundle `i18n/` đi cùng `billing-web`, vì `ApiExceptionHandler` cần chúng; `*Properties` của adapter ở lại `billing-infrastructure`. Hai module cùng có gói `infrastructure.config` (chưa kiểm trên Maven). [Inference] Cũng như `LocaleConfig`, `*Properties` của consumer/scheduler đi cùng module inbound, ở gói `infrastructure.config` trong module đó.
- Hai app: `billing-api-app` = `billing-bootstrap` + `billing-web`; `billing-worker-app` = `billing-bootstrap` + `billing-inbound`. Cả hai có repackage. `main()` nằm ở package gốc `com.acme.billing`: `ApiApplication` và `WorkerApplication`. [Inference] Component scan phủ mọi module có trên classpath của app.
- Mỗi app có `application.yml` riêng và test context `*IT` riêng. Test kiến trúc: mỗi app chép đủ `OnionArchitectureTest.java` và `CrossCuttingArchitectureTest.java`. [Inference] Lớp của module web hoặc inbound không có trên classpath của app còn lại, nên rule lõi chạy lặp theo số app.
- Migration Flyway (`db/migration/`) chạy ở một app; app còn lại đặt `spring.flyway.enabled=false` [Inference: chưa chạy trên project nhiều app].
- Khoá dùng chung: `billing-bootstrap` mang `billing-wiring.yml`, mỗi app khai `spring.config.import` tới file đó [Unverified: chưa chạy]. Không chấp nhận thì lặp khoá ở hai app.

### Biến thể: adapter ra theo công nghệ

Điều kiện dùng: nếu có từ 3 công nghệ ra có dependency nặng (ngưỡng 3 là phán đoán), hoặc app chỉ cần một phần adapter (đi cùng biến thể nhiều deployable), hoặc muốn Maven chặn adapter gọi nhau [Unverified: chưa chạy trên project nhiều module].

Tên module `billing-adapter-<công nghệ>`: `billing-adapter-persistence-jpa`, `billing-adapter-messaging-kafka`, `billing-adapter-storage-minio`.

- Chỉ adapter ra tách module; `billing-infrastructure` giữ `config`, `web`, `inbound`. Package giữ `com.acme.billing.infrastructure.<loại>` (`persistence`, `messaging`, `storage`); mỗi module sở hữu trọn một package `<loại>`. Hai công nghệ cùng loại dùng hai package khác tên, tránh split package.
- `*Properties` của adapter ở `com.acme.billing.infrastructure.config.<loại>`, nằm trong module adapter đó.
- Migration Flyway nằm ở module persistence (`src/main/resources/db/migration/`).
- Rule `adapterRaKhongGoiLanNhau` (`..infrastructure.(*)..`) dùng lại, bỏ qua dependency đi hoặc đến `..infrastructure.config..`. [Inference] Gói tiện ích chung đặt trong `infrastructure` sẽ bị rule tính là một nhóm adapter: đặt ở `shared` hoặc `config`.
- Maven chặn module adapter không khai dependency tới nhau thì không import được nhau [Unverified: chưa chạy trên project nhiều module].

### Biến thể: nền tảng FPT eGov (platform baseline) — opt-in ở backend-init

Khi `backend-init` chọn **stack Java + profile "FPT eGov platform"**, root pom **kế thừa `be-egov-parent`** (đã quản BOM Spring Boot/Cloud + version lombok/mapstruct + plugin), các module dùng lại `platform-*`. Cấu trúc **5 module Onion giữ nguyên** (web controller vẫn ở `billing-infrastructure`), chỉ overlay dependency. `domain`/`application` được phép dùng **lombok + `platform-exception`/`platform-security-core`** (POJO/compile-time, KHÔNG kéo Spring runtime vào lõi). `[Unverified]` Overlay eGov chưa đối chiếu tài liệu platform-* (phiên bản `1.3.0` theo mẫu DAPS cũ).

**Root pom** (`billing-parent`, `packaging=pom`): parent `be-egov-parent` + `<properties>` (`billing.version=${project.version}`, `platform.version=1.3.0`) + `<modules>` (`billing-api-contract`, `billing-domain`, `billing-application`, `billing-infrastructure`, `billing-bootstrap`) + `dependencyManagement` (internal `${billing.version}` + `platform-*` `${platform.version}`) + compiler plugin lombok+mapstruct + `-parameters`. **Shape đầy đủ giống bản [java-hexagonal-ddd](java-hexagonal-ddd.template.md) mục "Biến thể nền tảng FPT eGov"**, chỉ khác `<modules>` (Onion 5 module, không có `billing-web-api`).

**Dependency theo module (overlay platform)** — module chỉ khai thứ nó dùng; version do parent/`dependencyManagement` quản:

| Module | Platform + dep chính (bản eGov) |
|--------|----------------------------------|
| `billing-api-contract` | `lombok`; `spring-web` (cho `@HttpExchange`) |
| `billing-domain` | `platform-exception`, `lombok` — repository interface Ở ĐÂY (Onion), **KHÔNG** Spring/JPA |
| `billing-application` | `:billing-domain`, `platform-security-core`, `mapstruct`, `lombok` |
| `billing-infrastructure` | `:billing-application`, `:billing-domain`, `:billing-api-contract`, **`platform-webapi-starter`** (web controller Onion nằm ở đây — kéo theo web/security/error/Feign/OpenAPI + `platform-webapi-core`), `spring-boot-starter-data-jpa`, `mapstruct` + processor, `lombok` |
| `billing-bootstrap` | tất cả module trên + `platform-environment-starter`, `spring-boot-starter`, `spring-boot-starter-actuator`, `spring-boot-maven-plugin` |

> **Không khai lại version** cho `spring-boot-*`/`lombok`/`mapstruct` — `be-egov-parent` đã quản. Chỉ `platform-*` dùng `${platform.version}`, internal module dùng `${billing.version}`. (Nguồn: `api-processor-parent` của DAPS.)

- [Inference] Dùng cùng biến thể nhiều deployable: `billing-bootstrap` vẫn kế thừa overlay dependency của eGov nhưng bỏ `spring-boot-maven-plugin`, `billing-web`, `billing-inbound`; hai app khai repackage.

### Ép ranh giới TRONG module bằng ArchUnit

Cô lập Maven chỉ chặn phụ thuộc **liên module** [Unverified: chưa chạy trên project nhiều module]. Còn ranh giới **trong một module** — cycle giữa package, quy ước đặt tên, "web không gọi thẳng persistence", "repository interface phải ở `domain`" — thì compiler không thấy. Bổ sung một **ArchUnit test** chạy cùng `mvn test` `[Unverified]` (chưa chạy rule Onion trên Maven) làm fitness function (đối xứng với `import-linter` bên bản Python). Thêm `com.tngtech.archunit:archunit-junit5` scope test vào `billing-bootstrap` (module thấy mọi package; biến thể nhiều deployable: khai ở từng app):

Khối dưới là mẫu **minh hoạ** cho kiểu rule (tên rule, rule `repository_interface_o_domain` và `khong_cycle` trong đó không có trong file rule mẫu); file rule thật nêu ở cuối mục. Ở biến thể nhiều deployable, `packagesOf` trỏ tới lớp main của từng app (ví dụ `ApiApplication`, `WorkerApplication` ở mục Biến thể) [Inference].

```java
// billing-bootstrap : src/test/java — kiểm thử kiến trúc, chạy cùng `mvn test` (dạng một deployable)
@AnalyzeClasses(packagesOf = BillingApplication.class)
class ArchitectureTest {

    @ArchTest static final ArchRule phu_thuoc_tro_vao_trong =
        layeredArchitecture().consideringOnlyDependenciesInLayers()
            .layer("domain").definedBy("..domain..")
            .layer("application").definedBy("..application..")
            .layer("infrastructure").definedBy("..infrastructure..")
            .whereLayer("infrastructure").mayNotBeAccessedByAnyLayer()
            .whereLayer("application").mayOnlyBeAccessedByLayers("infrastructure");

    @ArchTest static final ArchRule web_khong_goi_thang_persistence =   // compiler KHÔNG bắt được; file rule mẫu có rule tương đương
        noClasses().that().resideInAPackage("..infrastructure.web..")
            .should().dependOnClassesThat().resideInAPackage("..infrastructure.persistence..");

    @ArchTest static final ArchRule repository_interface_o_domain =     // minh hoạ: file rule mẫu không có rule này
        classes().that().haveSimpleNameEndingWith("Repository").and().areInterfaces()
            .should().resideInAPackage("..domain.repository..");

    @ArchTest static final ArchRule khong_cycle =
        slices().matching("com.acme.billing.(*)..").should().beFreeOfCycles();
}
```

Maven ép chiều **liên module** [Unverified: chưa chạy trên project nhiều module]; ArchUnit ép các luật trong module mà compiler không thấy. Hai lớp **bổ trợ**, không thay thế.

Hai file rule mẫu đặt ở `billing-bootstrap/src/test/.../architecture/` (biến thể nhiều deployable: chép vào `src/test/.../architecture/` của từng app): `OnionArchitectureTest.java` (Onion) và `CrossCuttingArchitectureTest.java` (8 rule: Lombok, cấu hình, exception theo key, `shared` qua `sharedDocLap`, util tĩnh; dùng chung cho cả bốn kiến trúc). Rule mẫu dạng file: [OnionArchitectureTest.java](../structure/rules/java-spring/OnionArchitectureTest.java) và [CrossCuttingArchitectureTest.java](../structure/rules/java-spring/CrossCuttingArchitectureTest.java) (đổi base package thành của project). Rule của `OnionArchitectureTest` (15 rule):

- `applicationKhongPhuThuocHaTang`: `..application..` không phụ thuộc `..infrastructure..`.
- `modelKhongPhuThuocDomainService`: `..domain.model..` không phụ thuộc `..domain.service..`.
- `adapterKhacKhongGoiWeb`, `adapterKhacKhongGoiPersistence`: adapter khác (`notification`, `messaging`…) không phụ thuộc `..infrastructure.web..` hay `..infrastructure.persistence..`; riêng `config` được lắp bean.
- `adapterRaKhongGoiLanNhau`: mỗi nhóm `..infrastructure.(*)..` không phụ thuộc nhóm khác; dependency đi hoặc đến `..infrastructure.config..` được bỏ qua.
- `inboundKhongGoiAdapterRa`: consumer, scheduler ở `..infrastructure.inbound..` chỉ phụ thuộc `inbound` và `config` trong `infrastructure` (phần rule kiểm). Việc chúng "gọi use case qua `application`" không do rule kiểm — kiểm bằng review.
- `contractKhongPhuThuocLoi`: `..contract..`, `..feign..` không phụ thuộc `domain`, `application`, `infrastructure`.
- `domainDocKhongPhuThuocHaTang`: gói `..domain..` không phụ thuộc `..infrastructure..` và `..application..`.
- `webKhongGoiThangInfrastructure`: tên rule như vậy nhưng điều nó chặn là `..infrastructure.web..` phụ thuộc `..infrastructure.persistence..`; controller đi qua use case.
- `mapperChiONgoai`, `kieuBienChiKhoiTaoTuMapper`, `mapperChiDichDuLieu`: lớp `*Mapper` chỉ nằm ở gói adapter (`..infrastructure..`, `..webapi..`) và trong gói `mapper` (hoặc `read`), kiểu biên (DTO của `..infrastructure.web..dto..` và `..contract.dto..`, entity ở `..infrastructure..entity..`) chỉ khởi tạo từ mapper (miễn lớp ở `..mapper..`, `..dto..`, `..entity..`, `..read..` và `..advice..`, nơi `ApiExceptionHandler` dựng error response), mapper không phụ thuộc `..port.out..`, `..repository..`, `..service..`.
- `domainKhongPhuThuocFramework`: gói `..domain..` không dùng Spring, JPA, JDBC.
- `applicationChiDungAnnotationSpring`: `..application..` chỉ được dùng `@Service`/`@Component` và `@Transactional` của Spring.
- `moiLopThuocMotTang`: lớp nằm ngoài mọi tầng đã khai thì đỏ, để project đặt tên package khác không xanh giả.

[Inference] `OnionArchitectureTest` không có rule đặt tên, cycle giữa package hay vị trí repository: đặt tên adapter/gateway, cycle và việc `InvoiceRepository` nằm ở `domain/repository` kiểm bằng review.

### Hai điểm đặc trưng Onion

Cùng "phụ thuộc trỏ vào trong" như Hexagonal, nhưng Onion đặt interface và tách service khác đi:

| Khía cạnh | Onion (file này) | Hexagonal (`java-hexagonal-ddd`) |
|-----------|------------------|----------------------------------|
| Port lưu trữ | `InvoiceRepository` khai báo ở **`domain/repository`** — để Domain Service cũng gọi được | `SaveInvoicePort` khai báo ở `application/port/out` |
| Service | Hai vòng service **tách tên rõ**: Domain Service (`PricingService`, nghiệp vụ thuần, ở `domain`) và Application Service (`IssueInvoiceService`, điều phối, ở `application`) là hai tầng riêng | Cũng có domain service **khi cần**, nhưng không nhấn thành *tầng* riêng — điều phối ở application service, nghiệp vụ trong aggregate/domain service |
| Gateway ngoài | Gateway không thuộc domain (`NotificationGateway`) khai báo ở `application/port` | Driven port khai báo ở `application/port/out` |

> **Điểm phân biệt chắc chắn** giữa hai kiểu là **vị trí repository** (Onion: `domain`; Hexagonal: `application/port/out`) — mà cả hai đều là *quy ước đóng gói*, không phải luật từ nguồn gốc (Cockburn không quy định port thuộc package nào). Còn "tách Domain/Application Service" chỉ là **cách Onion nhấn mạnh**: Hexagonal + DDD vẫn có thể có domain service. Chọn một quy ước và giữ nhất quán.

Hiện thực của **mọi** interface (repository của domain lẫn gateway của application) đều nằm ở `infrastructure` vòng ngoài cùng.

### Quy ước chung áp vào cây này

Mỗi chủ đề viết một lần ở `cross-cutting/`; dưới đây chỉ nêu chỗ đặt riêng của Onion.

- [Mapping](cross-cutting/mapping.md): mapper đặt cạnh adapter dùng nó, đều trong `billing-infrastructure` (mặc định): `InvoiceDtoMapper` ở `infrastructure/web/mapper/` và `InvoiceEntityMapper` ở `infrastructure/persistence/mapper/`; ACL `PaymentGatewayAdapter` map tay (khuôn J2).
- [Lombok](cross-cutting/lombok.md): hàng `domain` của bảng: `@Getter` được, `@Data` và `@Setter` bị cấm; entity JPA ở `infrastructure` dùng `@Getter @Setter @NoArgsConstructor`, cấm `@Data` và `@EqualsAndHashCode`; hàng `webapi` không áp dụng vì controller nằm ở `infrastructure`; `lombok.config` ở gốc project.
- [Shared](cross-cutting/shared-module.md): `domain` phụ thuộc `billing-shared` (nơi `KeyedException` sống); `api-contract` không phụ thuộc nó; `shared` không import tầng nào của BC.
- [Feign client](cross-cutting/feign-contract.md): `billing-feign-client` chỉ phụ thuộc `api-contract`; consumer khai nó ở `infrastructure` của mình, không ở `application` hay `domain`.
- [Cấu hình](cross-cutting/configuration.md): `application.yml` chỉ ở `bootstrap` (biến thể nhiều deployable: mỗi app một file); `*Properties` ở `infrastructure.config` (web nằm trong `infrastructure` nên không có gói `webapi.config`), `BeanConfig` ở `bootstrap.config`; `domain` và `application` không đọc cấu hình, nhận giá trị qua constructor.
- [Exception theo key](cross-cutting/exceptions-i18n.md): enum key `BillingErrorKey` ở `domain/exception`, `KeyedException` ở `shared`; `ApiExceptionHandler` (nơi duy nhất gọi `MessageSource`), `LocaleConfig` và bundle `i18n/` cùng nằm trong `billing-infrastructure` (biến thể nhiều deployable: ở `billing-web`).
- [Bố trí test](cross-cutting/test-layout.md): test đặt theo module; web slice (`*Test`) và adapter persistence (`*IT`) cùng ở `billing-infrastructure` vì controller nằm ở đó (biến thể nhiều deployable: web slice ở `billing-web`; biến thể adapter ra theo công nghệ: `*IT` persistence ở module persistence); test kiến trúc (`*Test`) và test context toàn app (`*IT`) ở `billing-bootstrap` (biến thể nhiều deployable: ở từng app).

## Implementation

Khi hiện thực (pom, DTO, aggregate, domain service, specification, application service, adapter, wiring), giữ các điểm map ở biên để lõi luôn sạch:

| Ranh giới | Map ở | Quy tắc |
|-----------|-------|---------|
| DTO web ↔ command/VO | `InvoiceController` **delegate** `InvoiceDtoMapper` (MapStruct) | Controller không tự map trường; gọi `InvoiceDtoMapper` để đổi `IssueInvoiceRequest` ↔ `IssueInvoiceCommand` rồi gọi `IssueInvoiceService`. |
| Aggregate ↔ JPA entity | `JpaInvoiceRepository` (ở `persistence/adapter/`) **delegate** `InvoiceEntityMapper` (MapStruct, ở `persistence/mapper/`) | `InvoiceEntity` **riêng** khỏi aggregate `Invoice`, aggregate KHÔNG mang annotation JPA; `InvoiceEntityMapper` (MapStruct) sinh `toEntity`/`toDomain`. |
| Domain event → event bus | `SpringDomainEventPublisher` | Adapter dịch domain event sang Spring event; lõi không biết Spring. |
| DTO service ngoài ↔ VO domain | `PaymentGatewayAdapter` (ở `infrastructure/out/payment/`) = **Anti-Corruption Layer** | Delegate `PaymentClient`; ACL **map tay** (khuôn J2, không MapStruct) không chỉ đổi tên trường — nó **dịch ngữ nghĩa giữa hai model** (model hệ ngoài ↔ model của bạn), bảo vệ lõi khỏi khái niệm "lạ"; DTO của payment service không lọt vào lõi. `MinioStorageAdapter` (ở `infrastructure/out/storage/`) cùng khuôn cho dữ liệu file. |

**Ranh giới transaction đặt ở use case, không ở adapter.** Một use case có thể ghi nhiều aggregate/adapter và cần nguyên tử **toàn use case**; đặt `@Transactional` lẻ ở từng adapter sẽ tạo nhiều transaction rời → mất nguyên tử. Cách ngắn nhất là `@Transactional` trên application service. Muốn `application` không dùng Spring thì khai báo một **`TransactionPort` (Unit of Work)** ở `application/port`, hiện thực `SpringTransactionAdapter` ở `infrastructure`, `IssueInvoiceService` gọi `txPort.inTransaction(() -> …)`; hoặc bọc transactional proxy quanh service ở `bootstrap`. Theo quy tắc DDD **một transaction sửa một aggregate** (Vernon, *Effective Aggregate Design* [Unverified]) — cần đổi nhiều aggregate thì dùng eventual consistency (domain event), đừng nới transaction.

Domain event: aggregate `Invoice` ghi event nội bộ (`pullDomainEvents()`); `IssueInvoiceService` **phát sau khi lưu, TRONG cùng transaction** với lệnh ghi, không phát trong aggregate. Phát ra bus **ngoài** sau khi commit là **dual-write** (lưu xong nhưng phát lỗi → mất event); muốn phát ra ngoài đáng tin cậy thì dùng **transactional outbox**.

## Standards

- **Dependency Rule:** phụ thuộc chỉ trỏ vào trong; `billing-domain` **không** có dependency Spring/JPA, vi phạm là lỗi compile [Unverified: chưa chạy trên project nhiều module]. `billing-application` không có JPA; Spring chỉ khai `spring-context` và `spring-tx` để dùng `@Service`, `@Transactional`, phần còn lại của Spring do `applicationChiDungAnnotationSpring` chặn. Khung ví dụ khai bean ở `BeanConfig`: mỗi bean chọn một cách, `@Service` hoặc `BeanConfig`.
- **Repository interface:** danh từ aggregate + hậu tố `Repository` (`InvoiceRepository`), đặt ở `domain/repository`, **không** annotation.
- **Domain service:** năng lực + hậu tố `Service` (`PricingService`); **application service:** use case + `Service` (`IssueInvoiceService`); **command:** use case + `Command` (`IssueInvoiceCommand`).
- **Specification:** điều kiện + hậu tố `Spec` (`HighValueInvoiceSpec`) với `isSatisfiedBy(...)`.
- **Gateway (application):** vai trò + hậu tố `Gateway` (`NotificationGateway`, `EventPublisherGateway`, `FileStorageGateway`) / `DomainEventPublisher`; **adapter:** công nghệ/ngữ cảnh + vai trò (`JpaInvoiceRepository`, `EmailNotificationGateway`, `KafkaEventPublisherAdapter`, `MinioStorageAdapter`, `PaymentGatewayAdapter`).
- **HTTP client ra ngoài (Feign/@HttpExchange):** interface khai lời gọi HTTP đặt hậu tố `Client` (`PaymentClient`) trong `<service>/`; **ưu tiên `@HttpExchange`** hơn `@FeignClient` (OpenFeign bảo trì). Adapter delegate `*Client` + **ACL map tay**; interface client lý tưởng dùng lại `*-api-contract`/internal-api của service bị gọi. (Publish contract liên-repo + wiring consumer đầy đủ: [ARD.md](ARD.md) mục 6.)
- **Messaging/outbox:** `EventPublisherGateway` ← `KafkaEventPublisherAdapter`; ghi `OutboxEntity` **cùng transaction** lệnh ghi, `OutboxRelay` (`@Scheduled`) publish sau (tránh dual-write). Khác `SpringDomainEventPublisher` (event in-process).
- **Inbound (consumer, scheduler):** `InvoiceRequestConsumer` và `OverdueInvoiceScheduler` ở `infrastructure/inbound/`, gọi use case qua `application`, không gọi adapter ra. Consumer map message bằng `InvoiceRequestMapper` (MapStruct, `inbound/messaging/mapper/`). Khác `OutboxRelay` là scheduler kỹ thuật của adapter ra.
- **Persistence outbound (JPA) = 4 folder chuẩn:** `persistence/adapter/` (adapter class `JpaInvoiceRepository`), `persistence/entity/` (JPA entity), `persistence/mapper/` (MapStruct), `persistence/repository/` (Spring Data). Adapter KHÔNG nằm trực tiếp dưới `persistence/`.
- **Quy tắc mapper (Java — BẮT BUỘC):** mỗi khi một adapter cần map giữa hai model, **TẠO folder `mapper/` cạnh adapter đó** + một **interface MapStruct RIÊNG** (`@Mapper(componentModel = "spring")`, `*DtoMapper` / `*EntityMapper`) — KHÔNG map tay inline trong adapter, KHÔNG gom mapper dùng chung. Vị trí: `web/mapper/` (DTO↔command), `persistence/mapper/` (aggregate↔entity), `inbound/messaging/mapper/` (message↔command). Ngoại lệ: ACL (`PaymentGatewayAdapter`) map tay để dịch ngữ nghĩa.
- **Một transaction = một aggregate** (Vernon [Unverified]): mỗi use case ghi một aggregate instance; liên aggregate dùng eventual consistency, không nới transaction để ôm nhiều aggregate.
- **Naming:** repository interface ở `domain/repository`, gateway kết thúc `Gateway`; quy ước kiểm bằng review, file rule mẫu chưa có rule đặt tên hay vị trí repository `[Inference]` (xem mục ArchUnit ở [Architecture](#architecture)).
- **Exception:** lỗi nghiệp vụ ở `domain` kế thừa `KeyedException`, mang key và tham số, không mang câu chữ; dịch ở `ApiExceptionHandler` ở `billing-infrastructure/.../web/advice/` (mặc định) (`cross-cutting/exceptions-i18n.md`).
- **Cấu hình:** `domain` và `application` không đọc cấu hình; mọi giá trị đi qua lớp `*Properties` ở gói `config` rồi vào constructor (`cross-cutting/configuration.md`).
- Đặt tên theo **Ubiquitous Language** của nghiệp vụ, không theo thuật ngữ kỹ thuật.

## Best Practices

- Giữ `domain` thuần POJO; `application` chỉ thêm `@Service`, `@Transactional`. Để trình biên dịch và ArchUnit ép ranh giới thay vì dựa vào review.
- Đặt logic liên nhiều đối tượng vào **Domain Service** (`PricingService`); điều kiện nghiệp vụ tái dùng vào **Specification** (`HighValueInvoiceSpec`); invariant/chuyển trạng thái trong aggregate `Invoice`. `IssueInvoiceService` chỉ **điều phối**.
- Repository interface ở `domain` để Domain Service dùng được; hiện thực JPA ở `infrastructure`.
- Map dữ liệu ở biên: controller **delegate** `InvoiceDtoMapper` (MapStruct) để map DTO↔command, adapter persistence **delegate** `InvoiceEntityMapper` (MapStruct) để map aggregate↔entity, ACL map DTO ngoài↔VO bằng tay. Mapper co-locate cạnh adapter dùng nó, không gom vào một package infra dùng chung.
- Tham chiếu aggregate khác **bằng ID** (`CustomerId`), không nhúng trực tiếp object.
- Transaction bao quanh **use case** (`@Transactional` trên application service, hoặc `TransactionPort`/proxy ở `bootstrap`), không rải `@Transactional` ở từng adapter; **một transaction sửa một aggregate**.
- Aggregate ghi domain event nội bộ; application service phát **trong cùng transaction**; ra hệ ngoài thì qua **transactional outbox** để tránh dual-write.

## Anti-patterns

- `import org.springframework.*` / `jakarta.persistence.*` / JDBC trong `billing-domain`; trong `billing-application` thì cấm JPA, JDBC và mọi thứ của Spring ngoài `@Service`/`@Component`, `@Transactional`.
- Nhét quy tắc nghiệp vụ vào `InvoiceController` hoặc `IssueInvoiceService` (phải nằm ở aggregate/domain service/specification).
- Gắn annotation JPA (`@Entity`, `@Table`) lên aggregate `Invoice` — trộn model nghiệp vụ với model lưu trữ.
- Đặt `InvoiceRepository` interface ở `application` thay vì `domain` (mất điểm đặc trưng Onion — Domain Service không gọi được).
- Dùng chung một class cho web-DTO, aggregate và JPA-entity (rò rỉ + anemic model).
- Để DTO của payment service trôi thẳng vào lõi (thiếu Anti-Corruption Layer).
- Đặt mapper (`*Mapper`) ở `domain`/`application` — mapper là mối quan tâm biên, chỉ được sống trong `infrastructure`.
- Để MapStruct map thẳng DTO của service ngoài, bỏ qua dịch ngữ nghĩa của ACL (`PaymentGatewayAdapter` phải giữ code tay).
- `billing-api-contract` phụ thuộc `billing-domain` hoặc `billing-shared`, hoặc chứa logic.
- `billing-shared` chứa tên aggregate, quy tắc nghiệp vụ, Spring hay JPA; `billing-feign-client` phụ thuộc module nào ngoài `api-contract`; consumer khai `feign-client` ở `application` hay `domain` thay vì `infrastructure`.
- Đọc cấu hình (`@Value`, `Environment`, `System.getenv`) ngoài gói `config`; exception nghiệp vụ mang câu chữ thay vì key; gọi `MessageSource` ngoài `ApiExceptionHandler`.
- `@Data`/`@Setter` trên aggregate ở `billing-domain`; `@Data`/`@EqualsAndHashCode` trên entity JPA ở tầng `infrastructure`.
- Phát domain event ngay trong aggregate thay vì để application service phát sau khi lưu.
- Phát domain event ra bus **ngoài** sau commit mà không có outbox (dual-write → mất event).
- Rải `@Transactional` ở từng adapter cho use case ghi nhiều aggregate/adapter → nhiều transaction rời, mất nguyên tử.
- Consumer hoặc scheduler trong `infrastructure/inbound/` gọi repository hay client ra ngoài thay vì use case.

## Examples

Luồng `POST /api/invoices` (phát hành hoá đơn) đi qua cấu trúc:

1. `InvoiceController` nhận `IssueInvoiceRequest` (DTO), **delegate** `InvoiceDtoMapper` (MapStruct) để map sang `IssueInvoiceCommand` (dùng VO của domain), gọi `IssueInvoiceService`.
2. `IssueInvoiceService` (application) **điều phối**: dựng `Invoice` (aggregate), gọi `PricingService` cho logic liên đối tượng (vd tính tiền dòng hoá đơn theo `TaxRate`), gọi phương thức nghiệp vụ `invoice.issue()`, rồi `InvoiceRepository.save()`, phát domain event qua `DomainEventPublisher` và gọi `NotificationGateway`.
3. Quy tắc nghiệp vụ nằm trong `Invoice`/`Money`/`PricingService`/`HighValueInvoiceSpec` ở **domain** — application service chỉ gọi, không tự quyết.
4. Interface (`InvoiceRepository`, `NotificationGateway`, `DomainEventPublisher`) được nối tới hiện thực thật ở **infrastructure** qua `BeanConfig` ở **bootstrap**.

## Checklist

Scaffold coi là đúng khi:

- [ ] pom của `billing-domain` **không** có dependency Spring/JPA; pom của `billing-application` không có JPA, Spring chỉ `spring-context`, `spring-tx`.
- [ ] `InvoiceRepository` là interface trong `domain/repository`, không annotation.
- [ ] `PricingService` ở `domain` không import gì ngoài `domain`.
- [ ] `IssueInvoiceService` không chứa if/else nghiệp vụ (chỉ điều phối).
- [ ] [Unverified] `mvn test` xanh **không cần** DB (unit test lõi mock repository/gateway); adapter có **integration test** (Testcontainers) — "không cần DB" chỉ áp cho unit test lõi.
- [ ] **ArchUnit test xanh:** `OnionArchitectureTest` (phụ thuộc trỏ vào trong, web↮persistence, mapper; domain không dùng Spring/JPA/JDBC, application chỉ dùng `@Service`, `@Transactional` của Spring, lớp nào cũng thuộc một tầng) và `CrossCuttingArchitectureTest` (Lombok, cấu hình, exception theo key, `shared`, util tĩnh).
- [ ] Repository interface ở `domain/repository`, tên adapter/gateway đúng quy ước, không cycle giữa package: kiểm bằng review, [Inference] chưa có rule ArchUnit cho ba điều này.
- [ ] Bảng "Chiều phụ thuộc" khớp pom: `domain` → `shared`; `application` → `domain`; `infrastructure` → `application`, `domain`, `api-contract`, `event-contract` (tuỳ chọn); `api-contract` không `shared`; `feign-client` chỉ `api-contract`.
- [ ] `lombok.config` có `addLombokGeneratedAnnotation`; `domain` không `@Data`/`@Setter`.
- [ ] `application.yml` chỉ ở `bootstrap` (biến thể nhiều deployable: mỗi app một file); `*Properties` ở `infrastructure/config/`; bundle `i18n/` có `messages.properties`, `messages_vi`, `messages_en` và đủ key của `BillingErrorKey`.
- [ ] Thư mục test từng module khớp `cross-cutting/test-layout.md` (`*Test` ở surefire, `*IT` ở failsafe `[Unverified]`).
- [ ] Ranh giới transaction ở use case (`@Transactional` trên application service, hoặc `TransactionPort`/proxy), không ở adapter; một transaction một aggregate.
- [ ] Domain event phát **trong cùng transaction**; adapter JPA delegate `InvoiceEntityMapper` (MapStruct) để map aggregate ↔ entity.
- [ ] `infrastructure/inbound/` chỉ dùng `inbound` và `config` trong infrastructure (rule `inboundKhongGoiAdapterRa`); `OutboxRelay` ở `messaging/outbox/`, không ở `inbound/`.
- [ ] `billing-event-contract` (nếu dựng) không khai ở `domain`, `application`, `api-contract`; `db/migration/` nằm ở `billing-infrastructure` (biến thể adapter theo công nghệ: ở module persistence).

## References

- [ARD.md](ARD.md) — Dependency Rule, vai trò module (baseline 5 module, Onion giữ nguyên; `billing-shared` và `billing-feign-client` là hai module tuỳ chọn thêm), checklist review PR (mục 7).
- Ghi **lựa chọn kiến trúc này thành ADR** (theo `docs/decisions/_TEMPLATE.md`) trong `docs/decisions/` — vì sao chọn Onion + DDD cho BC này, các phương án đã cân nhắc, hệ quả.
- ArchUnit — <https://www.archunit.org>: fitness function ép ranh giới kiến trúc (Ford/Parsons/Kua, *Building Evolutionary Architectures* [Unverified]).

## Related

- [python-onion-ddd.template.md](python-onion-ddd.template.md) — cùng kiến trúc Onion + DDD, stack Python.
- [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md) — biến thể Hexagonal: repository là driven port ở `application`, giao tiếp chỉ qua port.
- [java-hexagonal-cqrs.template.md](java-hexagonal-cqrs.template.md) — thêm CQRS: tách luồng ghi (Command) khỏi đọc (Query).
