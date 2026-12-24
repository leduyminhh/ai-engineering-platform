# Template: Java · Clean Architecture

## Summary

Blueprint **cấu trúc** cho một Bounded Context viết bằng Java theo **Clean Architecture** của Robert Martin: bốn vòng `entity` → `usecase` → `adapter` → `framework`, mỗi vòng một module Maven bị **trình biên dịch cô lập**, cộng `bootstrap` (lắp ráp) và `api-contract`; `shared` và `feign-client` là module tuỳ chọn. Các thuật ngữ Input Boundary, Output Boundary, Presenter, ViewModel, Gateway, Main và Plugin theo sách *Clean Architecture* (2017) của Martin là [Unverified]: tác giả template chưa đọc sách, còn bài blog 2012 không dùng phần lớn các từ này (bảng nguồn ở [Context](#context)). Điểm riêng của Clean so với Hexagonal: use case khai báo **Input Boundary** (cửa vào) và **Output Boundary** (cửa trả kết quả), **Presenter** ở vòng adapter dựng **ViewModel**, và lớp lưu trữ gọi là **Gateway**. Cây thư mục **minh hoạ bằng domain `billing`** (aggregate `Invoice`), thay bằng domain thật theo bảng đối chiếu ở [Context](#context). **Không chứa code skeleton**: chỉ là blueprint cấu trúc để scaffold.

## Context

- **Stack:** Maven multi-module · Java 17 · Spring Boot 3.3.x. **CHỈ áp dụng stack Java.**
- **Phạm vi file:** chỉ mô tả **CẤU TRÚC**. Quy tắc chung (Dependency Rule, vai trò module, checklist review) xem [ARD.md](ARD.md). Bản Python tương ứng (cùng bốn vòng, ép bằng `import-linter`): [python-clean.template.md](python-clean.template.md) và [clean.importlinter](../structure/rules/python/clean.importlinter).
- **Khi nào dùng:** team muốn một khung tổng quát có tầng use case đặt tên rõ và quen thuật ngữ của Martin; use case cần trả kết quả qua một ranh giới đầu ra thay vì trả thẳng giá trị về controller.
- **Khi nào KHÔNG:** domain nhiều quy tắc, ít kênh I/O → [java-onion-ddd.template.md](java-onion-ddd.template.md); nhiều kênh vào/ra dùng chung một lõi → [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md); đọc/ghi lệch nặng → [java-hexagonal-cqrs.template.md](java-hexagonal-cqrs.template.md) (Clean không có biến thể CQRS riêng).
- **Nguồn và độ tin cậy:**

| Nguồn | Dùng cho | Trạng thái |
|-------|----------|------------|
| Martin, *The Clean Architecture* (blog, 2012) | bốn vòng, Dependency Rule, luồng controller → use case → presenter, DTO qua ranh giới | đã đọc toàn văn; nhãn trong sơ đồ bốn vòng là ảnh nên [Unverified] |
| Hombergs, *Hexagonal Architecture with Java and Spring* (reflectoring.io, 2019) | input/output port, mapper giữa domain và entity JPA trong Spring | đã đọc; mã mẫu BuckPal không mở nên cách chia package của bài là [Unverified] |
| Martin, *Clean Architecture* (sách, 2017) | tên Input Boundary, Output Boundary, ViewModel, Gateway, Main, Plugin | [Unverified]: chưa đọc |

- **Đối chiếu domain minh hoạ ↔ vai trò:** cây dùng domain `billing`; cột phải là "chỗ trống" cần thay khi áp cho domain của bạn.

| Vai trò (chỗ trống) | Ý nghĩa | Ví dụ trong cây `billing` |
|---------------------|---------|---------------------------|
| Bounded Context | thư mục gốc + segment package | `billing` |
| Entity (aggregate, value object) | quy tắc nghiệp vụ cốt lõi, POJO thuần | `Invoice`, `Money` |
| Interactor (use case) | điều phối một tình huống nghiệp vụ | `PlaceInvoiceInteractor` |
| Input Boundary | interface cửa vào của use case, controller gọi | `PlaceInvoiceInputBoundary` |
| Output Boundary + Output Data | interface cửa ra của use case và dữ liệu đi qua nó | `PlaceInvoiceOutputBoundary`, `PlaceInvoiceOutputData` |
| Gateway | interface lưu trữ/dịch vụ ngoài, use case khai báo | `InvoiceGateway`, `PaymentGateway` |
| Controller / Presenter / ViewModel | adapter vào: nhận request, dựng kết quả trình bày | `InvoiceController`, `InvoicePresenter`, `InvoiceViewModel` |
| Gateway implementation | adapter ra, hiện thực Gateway | `InvoiceGatewayImpl` |
| Lớp khởi động | entrypoint Spring Boot | `BillingApplication` |
| Tài nguyên URL | danh từ trên REST path | `invoices` |

## Problem

Khi controller, quy tắc nghiệp vụ và JPA sống chung một lớp hay một tầng, đổi database hay đổi giao thức phải sửa cả nghiệp vụ, và test nghiệp vụ phải bật Spring. Layered thường không nói rõ use case nằm ở đâu và ai được biết định dạng của kết quả (JSON, HTML, view). Cần một khung tách **quy tắc doanh nghiệp**, **quy tắc của ứng dụng**, **bộ chuyển đổi** và **framework** thành bốn vòng, với luật phụ thuộc duy nhất trỏ vào trong.

## Solution

Bốn vòng đồng tâm, **phụ thuộc mã nguồn chỉ trỏ vào trong** (Dependency Rule): `framework` → `adapter` → `usecase` → `entity`. Use case khai báo cả **cửa vào** (Input Boundary) lẫn **cửa ra** (Output Boundary) và **Gateway**; vì interface nằm ở vòng trong còn bản hiện thực ở vòng ngoài nên luồng điều khiển đi controller → use case → presenter vẫn không phá luật phụ thuộc (Dependency Inversion). Chia thành **6 module Maven** cố định (`entity`, `usecase`, `adapter`, `framework`, `bootstrap`, `api-contract`) cộng 2 module tuỳ chọn (`shared`, `feign-client`); phụ thuộc giữa module do Maven ép, còn ranh giới **trong** module `adapter` do ArchUnit ép.

### Điểm template lệch nguồn

- **Một module `adapter` chứa cả web lẫn persistence.** Bài blog 2012 chỉ có một vòng Interface Adapters nên một module bám nguồn sát hơn; hệ quả là Maven không còn ép web ↮ persistence, ArchUnit ép thay (`adapterVaoKhongGoiAdapterRa`, `adapterRaKhongGoiAdapterVao`).
- **Tên Output Boundary** thay cho "Use Case Output Port" của bài blog: giữ tên theo sách [Unverified], ghi tên blog để người đọc đối chiếu.
- **Tên lớp `<X>Gateway` thay cho `<X>Port`** của hai template Hexagonal. [Inference] Giữ hai bộ từ vựng tách nhau để nhận ra kiểu kiến trúc qua tên lớp; không nguồn đã đọc nào quy định.
- **Validate đầu vào ở `adapter`** (Bean Validation trên request DTO) cộng bất biến trong `entity`; bài của Hombergs validate trong constructor của Command ở tầng use case, template chọn khác vì `usecase` không import `jakarta.validation` (quy ước, chưa có rule).

## Architecture

### Cây thư mục

Cây dưới minh hoạ domain `billing`. Mỗi vòng là **một module Maven** `billing-<vòng>`; package Java giữ `com.acme.billing.<vòng>` (rule ArchUnit mẫu dùng `com.example`, đổi thành `com.acme.billing` hay `basePackage` của project). Ở package lá chỉ nêu **một file tượng trưng**; `+ …` báo còn file cùng loại. [Inference] Chỉ các lớp của luồng đặt hoá đơn (`Invoice`, `PlaceInvoiceInteractor`, `InvoiceController`, `InvoicePresenter`, `InvoiceViewModel`, `InvoiceGatewayImpl`, `InvoiceEntity`, `InvoiceEntityMapper`, `InvoiceWiring` và các interface Boundary/Gateway) có trong khung đã chạy ArchUnit; phần còn lại của cây là đề xuất, chưa chạy (xem ghi chú dưới cây).

<!-- block:CLEAN-TREE -->
```
billing/                                                  # Bounded Context minh hoạ (đổi thành BC của bạn) — root aggregator
├── pom.xml                                               # parent (packaging=pom): aggregator + import BOM
├── lombok.config                                         # lombok.addLombokGeneratedAnnotation = true (cho rule setter)
├── docs/                                                 # tài liệu workflow (backend-init) — ngoài build Maven
│
├── billing-api-contract/                                 # hợp đồng liên service — DTO + endpoint, KHÔNG logic
│   └── src/main/java/com/acme/billing/contract/
│       ├── dto/InvoiceResponse.java                      # DTO phẳng & ổn định (+ PlaceInvoiceRequest)
│       └── BillingApi.java                               # @HttpExchange — khai báo endpoint
│
├── billing-shared/                                       # (tuỳ chọn) hằng số, util tĩnh, KeyedException; không Spring, không nghiệp vụ
│   └── src/main/java/com/acme/billing/shared/
│       ├── exception/KeyedException.java                 # lớp nền exception theo key (+ ErrorKey)
│       └── util/DateUtils.java                           # util tĩnh: final + constructor private
│
├── billing-entity/                                       # VÒNG 1 — Entities: aggregate, value object, POJO thuần
│   ├── src/main/java/com/acme/billing/entity/
│   │   ├── Invoice.java                                  #   AGGREGATE ROOT (+ InvoiceStatus)
│   │   ├── vo/Money.java                                 #   VALUE OBJECT (+ InvoiceId)
│   │   └── exception/
│   │       ├── BillingErrorKey.java                      #   enum key <bc>.<aggregate>.<lý-do>
│   │       └── InvoiceNotDraftException.java             #   lỗi nghiệp vụ, kế thừa KeyedException
│   └── src/test/java/com/acme/billing/entity/InvoiceTest.java   # unit test lõi — không cần Spring/DB
│
├── billing-usecase/                                      # VÒNG 2 — Use Cases: POJO thuần, khai báo ranh giới
│   ├── src/main/java/com/acme/billing/usecase/
│   │   ├── command/PlaceInvoiceCommand.java              #   Input Data (+ …Command/…Query khác)
│   │   ├── interactor/PlaceInvoiceInteractor.java        #   hiện thực Input Boundary; chỉ biết Gateway + Output Boundary
│   │   └── port/
│   │       ├── in/PlaceInvoiceInputBoundary.java         #   CỬA VÀO — controller gọi
│   │       └── out/
│   │           ├── PlaceInvoiceOutputBoundary.java       #   CỬA RA — Presenter hiện thực
│   │           ├── PlaceInvoiceOutputData.java           #   dữ liệu đi qua cửa ra (record phẳng)
│   │           ├── InvoiceGateway.java                   #   Gateway lưu trữ — adapter ra hiện thực
│   │           └── PaymentGateway.java                   #   (+ Gateway khác: storage, event)
│   └── src/test/java/com/acme/billing/usecase/
│       └── interactor/PlaceInvoiceInteractorTest.java    # mock Gateway + Output Boundary, không cần Spring
│
├── billing-adapter/                                      # VÒNG 3 — Interface Adapters: web, presenter, persistence, mapper
│   ├── src/main/java/com/acme/billing/adapter/
│   │   ├── in/web/                                       #   DRIVING — controller, DTO, ViewModel
│   │   │   ├── InvoiceController.java                    #     gọi Input Boundary, đọc ViewModel từ Presenter
│   │   │   ├── dto/PlaceInvoiceRequest.java              #     request DTO (Bean Validation ở đây)
│   │   │   ├── view/InvoiceViewModel.java                #     ViewModel: record trả cho controller, không logic
│   │   │   ├── mapper/InvoiceWebMapper.java              #     MapStruct: request DTO → command
│   │   │   └── advice/ApiExceptionHandler.java           #     @RestControllerAdvice — nơi duy nhất gọi MessageSource
│   │   ├── in/presenter/
│   │   │   └── InvoicePresenter.java                     #   hiện thực Output Boundary, dựng ViewModel
│   │   ├── out/persistence/                              #   DRIVEN — 4 folder chuẩn của ARD.md mục 5
│   │   │   ├── adapter/InvoiceGatewayImpl.java           #     hiện thực InvoiceGateway; @Transactional Ở ĐÂY
│   │   │   ├── entity/InvoiceEntity.java                 #     entity JPA — RIÊNG khỏi aggregate
│   │   │   ├── mapper/InvoiceEntityMapper.java           #     aggregate ↔ InvoiceEntity (MapStruct hoặc viết tay)
│   │   │   └── repository/SpringDataInvoiceRepository.java
│   │   ├── out/payment/                                  #   DRIVEN — client ra ngoài = Anti-Corruption Layer
│   │   │   ├── PaymentClient.java                        #     @HttpExchange (hoặc @FeignClient)
│   │   │   ├── PaymentGatewayImpl.java                   #     hiện thực PaymentGateway; delegate client + ACL map tay
│   │   │   └── mapper/PaymentAclMapper.java              #     class viết tay (J2) — dịch ngữ nghĩa
│   │   └── config/
│   │       ├── LocaleConfig.java                         #   AcceptHeaderLocaleResolver mặc định vi
│   │       └── PaymentProperties.java                    #   *Properties của nhóm app.payment, cạnh adapter dùng nó
│   ├── src/main/resources/i18n/                          #   messages.properties (gốc), messages_vi, messages_en
│   └── src/test/java/com/acme/billing/adapter/           #   web slice (MockMvc), adapter *IT, presenter
│
├── billing-framework/                                    # VÒNG 4 — Frameworks & Drivers: cấu hình Spring/DB dùng chung
│   └── src/main/java/com/acme/billing/framework/config/
│       ├── PersistenceConfig.java                        #   @EnableJpaRepositories + @EntityScan trỏ vào adapter.out.persistence
│       ├── BillingProperties.java                        #   record @ConfigurationProperties("app.billing")
│       └── ClockConfig.java                              #   bean Clock đọc BillingProperties
│
├── billing-feign-client/                                 # (tuỳ chọn) chỉ khi BC publish API cho service khác gọi bằng Feign
│   └── src/main/java/com/acme/billing/feign/
│       └── BillingFeignClient.java                       #   @FeignClient + ErrorDecoder; chỉ dùng DTO của api-contract
│
└── billing-bootstrap/                                    # Main component: main() + wiring — module DUY NHẤT "thấy" tất cả
    ├── src/main/java/com/acme/billing/bootstrap/
    │   ├── BillingApplication.java                       #   @SpringBootApplication
    │   └── config/BeanConfig.java                        #   khai interactor làm bean, lắp Gateway ↔ implementation
    ├── src/main/resources/application.yml                #   ${ENV_NAME:mặc-định} dưới app:
    └── src/test/java/com/acme/billing/
        ├── architecture/CleanArchitectureTest.java       #   ArchUnit (+ CrossCuttingArchitectureTest.java)
        └── bootstrap/BillingApplicationIT.java           #   context toàn app
```

> **Ghi chú cây:** khung đã chạy ArchUnit đặt `InvoiceGatewayImpl` ngay dưới `out/persistence/`; template đặt nó vào `persistence/adapter/` cho khớp quy ước 4 folder của `ARD.md` mục 5. [Inference] Rule chỉ khớp theo `..adapter.out..` nên đổi này không ảnh hưởng, chưa chạy lại với cây đó. [Inference] `BeanConfig` ở `bootstrap` còn `framework` giữ cấu hình dùng chung, lệch với khung đã chạy (wiring nằm ở `framework.config/InvoiceWiring`); cách chia `adapter.config` / `framework.config` là đề xuất theo vòng, rule chỉ đòi gói có đoạn tên `config` (`cross-cutting/configuration.md`).

### Vai trò & ranh giới từng module

- **`billing-entity`** (vòng 1) — aggregate, value object, enum key và exception nghiệp vụ. **POJO thuần, KHÔNG `import org.springframework.*` / `jakarta.persistence.*` / `com.fasterxml.jackson.*`.** Phụ thuộc duy nhất là `shared` (nếu có). Đổi database, giao thức hay framework không được chạm vào đây.
- **`billing-usecase`** (vòng 2) — Interactor hiện thực **Input Boundary**; khai báo **Output Boundary**, Output Data và **Gateway**. Command/Query là kiểu dữ liệu riêng của use case, không dùng entity JPA hay request body của web làm kiểu của `usecase`. Vẫn là POJO thuần: interactor là plain class, bean khai báo ở `bootstrap`.
- **`billing-adapter`** (vòng 3) — mọi bộ chuyển đổi: controller, request DTO, **Presenter**, **ViewModel**, `ApiExceptionHandler` (adapter vào, `in/`); Gateway implementation, entity JPA, repository, client ra ngoài (adapter ra, `out/`); mapper cạnh adapter dùng nó. Nơi duy nhất được đụng Spring Web, JPA, JDBC, mạng ra ngoài. **Web và persistence cùng một module** nên ranh giới `in/` ↮ `out/` do ArchUnit ép.
- **`billing-framework`** (vòng 4) — cấu hình Spring/DB dùng chung mà không thuộc adapter nào: `@EnableJpaRepositories`, `@EntityScan`, `*Properties` chung, bean hạ tầng (`Clock`).
- **`billing-bootstrap`** — `main()`, `@SpringBootApplication`, `application.yml`, `BeanConfig`; giữ Spring và wiring ra khỏi hai vòng trong. Không thuộc vòng nào nên được phép phụ thuộc mọi vòng. Chứa test kiến trúc và test context toàn app.
- **`billing-api-contract`** — hợp đồng gọi liên service: DTO phẳng ổn định + `@HttpExchange`. **Chỉ hợp đồng, KHÔNG logic, KHÔNG entity.**
- **`billing-shared`** (tuỳ chọn) — hằng số kỹ thuật, util tĩnh, `KeyedException`. Không Spring, không nghiệp vụ (`cross-cutting/shared-module.md`).
- **`billing-feign-client`** (tuỳ chọn) — client Feign cho consumer, publish từ CI của provider (`cross-cutting/feign-contract.md`).

### Chiều phụ thuộc

Mũi tên chỉ trỏ **vào trong**, về phía `entity`:

<!-- block:CLEAN-DEPS -->
| Module | Được phụ thuộc |
|--------|----------------|
| `billing-shared` | **không phụ thuộc module BC nào, không Spring**: chỉ JDK; test `junit-jupiter` |
| `billing-entity` | `:billing-shared`, `lombok` (scope `provided`); test `junit-jupiter`. Không Spring, JPA, Jackson |
| `billing-usecase` | `:billing-entity` (`shared` đến qua `entity`), `lombok` (`provided`); test thêm `mockito-core`, `mockito-junit-jupiter`. Không Spring, JPA, Jackson |
| `billing-adapter` | `:billing-usecase`, `:billing-entity`, `:billing-api-contract`, `spring-boot-starter-web`, `spring-boot-starter-validation`, `spring-boot-starter-data-jpa`, `org.mapstruct:mapstruct` + processor; theo adapter dùng: `spring-kafka`, `io.minio:minio`, `<service-khác>-feign-client`. Test: `spring-boot-starter-test` (MockMvc) |
| `billing-framework` | `:billing-adapter`, `spring-boot-starter` |
| `billing-bootstrap` | `:billing-entity`, `:billing-usecase`, `:billing-adapter`, `:billing-framework`, `:billing-api-contract`, `spring-boot-maven-plugin` (repackage); test thêm `archunit-junit5`, `spring-boot-starter-test` |
| `billing-api-contract` | `spring-web` (cho `@HttpExchange`); contract không phải lõi nên được phép; không module BC nào, không `shared` |
| `billing-feign-client` | `:billing-api-contract`, `spring-cloud-starter-openfeign` |

- `usecase` và `entity` không phụ thuộc `framework`, `adapter`, `bootstrap`; `framework` không phụ thuộc `bootstrap`. Vi phạm là **lỗi biên dịch**.
- `api-contract` **không** phụ thuộc `shared`: contract là thứ service khác kéo về, không được kéo theo `KeyedException` hay util nội bộ. `feign-client` không phụ thuộc `entity`, `usecase`, `adapter`, `framework`, `shared`.
- Consumer khai `<bc>-feign-client` chỉ ở `adapter` của mình (adapter ra), nơi Gateway implementation gọi client rồi map DTO sang kiểu của `entity`.
- `bootstrap` là module duy nhất gom hết; `[Unverified]` chưa chạy trên project Clean có `bootstrap` thật và nhiều module Maven.

### Clean khác Hexagonal ở đâu

<!-- block:CLEAN-DIFF -->
| Điểm | Hexagonal (`java-hexagonal-ddd`) | Clean (template này) |
|------|----------------------------------|----------------------|
| Số vòng | `domain`, `application`, `infrastructure` (+ `webapi`) | `entity`, `usecase`, `adapter`, `framework` |
| Cửa vào lõi | port vào do application service hiện thực | Input Boundary ở `usecase.port.in`, Interactor hiện thực |
| Trả kết quả | use case trả giá trị cho controller | use case gọi Output Boundary; Presenter dựng ViewModel |
| Interface lưu trữ | `<X>Port` ở `application/port/out` | `<X>Gateway` ở `usecase.port.out` |
| Web và persistence | `webapi` và `infrastructure` là hai module, Maven ép | một module `adapter`; ArchUnit ép `in/` ↮ `out/` |
| Tầng ngoài cùng | không có tầng riêng cho cấu hình | `framework` giữ cấu hình Spring/DB; `bootstrap` chỉ lắp ráp |
| Luật phụ thuộc | chỉ trỏ vào trong | giống nhau: chỉ trỏ vào trong |
| Mapper | `webapi` và `infrastructure` | cùng `adapter` (bộ rule M1/M3 như các kiến trúc khác) |

[Inference] Khác biệt chủ yếu là tên tầng, nơi đặt Presenter và cách khai báo ranh giới, không phải luật phụ thuộc; hai template tách nhau để team chọn từ vựng, không vì Clean mạnh hơn.

### Luồng điều khiển

Controller gọi **Input Boundary** → Interactor chạy nghiệp vụ, gọi **Gateway** để lưu → Interactor gọi **Output Boundary** với Output Data → **Presenter** dựng **ViewModel** → controller đọc ViewModel từ Presenter và trả ra. Use case không biết HTTP, JSON hay định dạng hiển thị; phụ thuộc mã nguồn vẫn trỏ vào trong nhờ hai interface nằm ở `usecase`.

<!-- block:CLEAN-FLOW -->
```java
// Rút gọn: bỏ field, constructor, import và accessor viewModel() của Presenter.
// adapter.in.web — controller gọi Input Boundary rồi đọc ViewModel từ Presenter
@PostMapping
public InvoiceViewModel place(@RequestBody PlaceInvoiceRequest request) {
    placeInvoice.execute(new PlaceInvoiceCommand(request.id(), request.amount()));
    return presenter.viewModel();
}

// usecase.interactor — chỉ biết Gateway và Output Boundary
public class PlaceInvoiceInteractor implements PlaceInvoiceInputBoundary {
    @Override
    public void execute(PlaceInvoiceCommand command) {
        gateway.save(new Invoice(command.id(), command.amount()));
        output.present(new PlaceInvoiceOutputData(command.id(), command.amount()));
    }
}

// adapter.in.presenter — hiện thực Output Boundary, dựng ViewModel
public class InvoicePresenter implements PlaceInvoiceOutputBoundary {
    @Override
    public void present(PlaceInvoiceOutputData data) {
        this.viewModel = new InvoiceViewModel(data.id(), data.amount() + " VND");
    }
}
```

[Inference] `InvoicePresenter` giữ `viewModel` trong field nên không an toàn khi dùng chung một bean cho nhiều request; khung đã chạy chỉ kiểm cấu trúc, không kiểm điểm này. Dùng bean phạm vi request hoặc dựng Presenter mới cho mỗi lần gọi.

### Ép ranh giới bằng ArchUnit

Maven ép chiều **liên module**; ranh giới **trong** `adapter` (web ↮ persistence), thuần túy lõi và mapper do một ArchUnit test ép, đặt ở `billing-bootstrap/src/test` và chạy cùng `mvn test`. Nguồn: `structure/rules/java-spring/CleanArchitectureTest.java` (đổi `com.example` thành base package), kèm `CrossCuttingArchitectureTest.java` cho Lombok, cấu hình, exception và `shared`. Chín rule:

| Rule | Chặn gì |
|------|---------|
| `dependencyRule` | `layeredArchitecture`: `framework` → `adapter` → `usecase` → `entity`, không chiều ngược; layer rỗng được phép (khung mới) |
| `loiKhongPhuThuocFramework` | `entity` và `usecase` không phụ thuộc `org.springframework..`, `jakarta.persistence..`, `com.fasterxml.jackson..` |
| `adapterVaoKhongGoiAdapterRa` | `..adapter.in..` (web, presenter) không phụ thuộc `..adapter.out..`: controller không import Gateway implementation |
| `adapterRaKhongGoiAdapterVao` | `..adapter.out..` không phụ thuộc `..adapter.in..` |
| `adapterRaKhongGoiLanNhau` | mỗi nhóm `..adapter.out.(*)..` (persistence, messaging, storage…) không phụ thuộc nhóm khác |
| `usecaseKhongVongTron` | gói con của `usecase` (`port`, `interactor`, `command`…) không có vòng |
| `lombokSetterKhongOVongLoi` | `entity` không có `set*` do Lombok sinh (`@Data`, `@Setter`); cần `lombok.addLombokGeneratedAnnotation = true`; entity JPA ở `adapter` được loại |
| `mapperChiONgoai` | lớp tên `*Mapper` chỉ nằm ở `..adapter..`, trong gói `mapper` (hoặc `read`) |
| `kieuBienChiKhoiTaoTuMapper` (M1) | kiểu ở `adapter.in.web..dto..`, `contract.dto..`, `adapter.out.persistence..entity..` chỉ `new` từ mapper (miễn `dto`, `entity`, `advice`, `read`) |
| `mapperChiDichDuLieu` (M3) | `..mapper..` không phụ thuộc `..port.out..`, `..repository..`, `..service..` |
| `moiLopThuocMotTang` | lớp nằm ngoài mọi tầng đã khai thì đỏ, để project đặt tên package khác không xanh giả |

- Rule M3 nghĩa là mapper không nhận Output Data (nằm ở `usecase.port.out`): Output Data → ViewModel dựng trong Presenter, không qua mapper.
- `jakarta.validation` chưa có rule: `usecase` không import nó chỉ là quy ước, giữ bằng review. Rule M1 chỉ thấy việc **khởi tạo** kiểu biên, không thấy setter hàng loạt (định nghĩa ở `ARD.md` mục 5).
- Đã chạy `mvn test` thật trên khung tuân thủ một module Maven (JDK 21, ArchUnit 1.3.0): xanh; mười fixture vi phạm đều đỏ đúng rule. `[Unverified]` Chưa chạy trên project nhiều module Maven, có `bootstrap` thật hoặc `*MapperImpl` do MapStruct sinh.

### Quy ước chung áp vào cây này

Mỗi chủ đề viết một lần ở `cross-cutting/`; dưới đây chỉ nêu chỗ đặt riêng của Clean.

- [Mapping](cross-cutting/mapping.md): mapper đặt cạnh adapter dùng nó, trong `adapter/in/web/mapper/` và `adapter/out/persistence/mapper/`; Output Data → ViewModel nằm ở Presenter, không phải mapper.
- [Lombok](cross-cutting/lombok.md): tầng lõi tên `entity` thuộc hàng `domain` của bảng: `@Getter` được, `@Data` và `@Setter` bị cấm; entity JPA ở `adapter.out.persistence.entity` dùng `@Getter @Setter @NoArgsConstructor`, cấm `@Data` và `@EqualsAndHashCode`.
- [Shared](cross-cutting/shared-module.md): `entity` phụ thuộc `billing-shared` (nơi `KeyedException` sống); `api-contract` không phụ thuộc nó; `shared` không import vòng nào.
- [Feign client](cross-cutting/feign-contract.md): `billing-feign-client` chỉ phụ thuộc `api-contract`; consumer khai nó ở `adapter` của mình, không ở `usecase` hay `entity`.
- [Cấu hình](cross-cutting/configuration.md): `application.yml` chỉ ở `bootstrap`; `*Properties` ở `adapter.config` (adapter dùng) hoặc `framework.config` (phần còn lại), `BeanConfig` ở `bootstrap.config`; `entity` và `usecase` không đọc cấu hình, nhận giá trị qua constructor.
- [Exception theo key](cross-cutting/exceptions-i18n.md): enum key của BC ở `entity/exception`, `KeyedException` ở `shared`; `ApiExceptionHandler`, `LocaleConfig` và bundle `i18n/` cùng nằm trong module `adapter`.
- [Bố trí test](cross-cutting/test-layout.md): test đặt theo module (`entity`, `usecase`, `adapter`); test kiến trúc và test context toàn app (`*IT`) ở `billing-bootstrap`.

## Implementation

Khi hiện thực (pom, entity, interactor, boundary, adapter, wiring), giữ ba điểm map ở biên để lõi sạch, DTO và hạ tầng không rò vào trong:

| Ranh giới | Map ở | Quy tắc |
|-----------|-------|---------|
| Request DTO → Command | `InvoiceController` (adapter vào) | Dựng Command cho Input Boundary; nhiều trường thì **delegate** `InvoiceWebMapper` (MapStruct) ở `in/web/mapper/`. Khung đã chạy `new PlaceInvoiceCommand(...)` trực tiếp để rút gọn. |
| Output Data → ViewModel | `InvoicePresenter` (adapter vào) | Presenter nhận Output Data qua Output Boundary, dựng ViewModel; định dạng hiển thị (đơn vị tiền, ngày) ở đây, không ở use case. |
| Entity ↔ JPA entity | `InvoiceGatewayImpl` (adapter ra) **delegate** `InvoiceEntityMapper` | `InvoiceEntity` **riêng** khỏi aggregate `Invoice`, aggregate KHÔNG mang annotation JPA; mapper sinh `toEntity`/`toDomain`. |

> **Transaction:** [Inference] chưa chạy `@Transactional` trong khung. Đặt nó ở Gateway implementation (adapter ra), không ở Interactor, để `usecase` không biết Spring; khác `java-hexagonal-ddd.template.md`, nơi transaction bao quanh use case. Chỉ nguyên tử khi use case ghi **đúng một** aggregate; ghi nhiều aggregate thì dùng Gateway `TransactionGateway` (Unit of Work) hoặc transactional proxy bọc Interactor ở `bootstrap`.

## Standards

- **Dependency Rule:** phụ thuộc chỉ trỏ vào trong; pom của `entity` và `usecase` **không** có dependency Spring/JPA/Jackson: import chúng vào hai vòng này lỗi compile; thêm dependency vào pom thì không máy nào bắt, kiểm bằng review.
- **Input Boundary:** `<UseCase>InputBoundary` ở `usecase/port/in`; Interactor `<UseCase>Interactor` ở `usecase/interactor`; controller gọi Input Boundary, **không** gọi Interactor trực tiếp.
- **Output Boundary:** `<UseCase>OutputBoundary` và `<UseCase>OutputData` ở `usecase/port/out`; Presenter `<Aggregate>Presenter` ở `adapter/in/presenter` hiện thực; ViewModel `<Aggregate>ViewModel` ở `adapter/in/web/view`.
- **Gateway:** `<Aggregate>Gateway` ở `usecase/port/out`; hiện thực `<Aggregate>GatewayImpl` ở `adapter/out/persistence/adapter/`. Tên lớp dùng `Gateway`, **không** `Port`.
- **Persistence (4 folder chuẩn):** `adapter/out/persistence/{adapter,entity,mapper,repository}`; adapter không đặt trực tiếp dưới `persistence/`.
- **Mapper:** interface MapStruct (J1) hoặc class viết tay (J2, ACL) cạnh adapter dùng nó; định nghĩa và rule M1/M3 ở `ARD.md` mục 5.
- **DTO qua ranh giới:** Command và Output Data là kiểu của `usecase`; entity JPA và request body của web không bao giờ là kiểu của `usecase`.
- **Exception:** lỗi nghiệp vụ kế thừa `KeyedException`, mang key và tham số, không mang câu chữ; dịch ở `ApiExceptionHandler` (`cross-cutting/exceptions-i18n.md`).
- **Naming + ranh giới ép bằng ArchUnit:** xem bảng mười rule ở mục ArchUnit.
- Đặt tên theo **Ubiquitous Language** của nghiệp vụ, không theo thuật ngữ kỹ thuật.

## Best Practices

- Giữ `entity`/`usecase` thuần POJO; Interactor là plain class, wiring ở `bootstrap/BeanConfig`.
- Use case mới = một cặp Input Boundary + Interactor, thêm Output Boundary khi cần trả kết quả; Gateway mới chỉ thêm khi use case cần một năng lực ngoài mới.
- Định dạng kết quả (tiền, ngày, nhãn) ở Presenter; Output Data giữ dữ liệu thô.
- Validate hình dạng request bằng Bean Validation ở request DTO; bất biến nghiệp vụ trong `entity`.
- Test Interactor bằng mock Gateway và Output Boundary, không bật Spring; adapter ra có integration test (`*IT`).
- Một Output Boundary cho một use case giữ Presenter nhỏ; dùng chung một Presenter cho nhiều use case khi kết quả cùng hình dạng.
- Chỉ dùng Clean khi team chọn từ vựng này; cùng luật phụ thuộc, các template Hexagonal vẫn hợp lệ.

## Anti-patterns

- `import org.springframework.*` / `jakarta.persistence.*` / `com.fasterxml.jackson.*` trong `billing-entity` hoặc `billing-usecase`.
- Controller gọi Interactor hoặc Gateway implementation thay vì Input Boundary (`..adapter.in..` import `..adapter.out..`).
- Use case biết định dạng trình bày (trả JSON, `ResponseEntity`, chuỗi đã định dạng) thay vì gọi Output Boundary.
- Interactor trả thẳng entity JPA hay response DTO của web; Command/Output Data tái dùng request DTO của adapter.
- Gắn annotation JPA (`@Entity`, `@Table`) lên aggregate `Invoice`; dùng chung một class cho aggregate, ViewModel và entity JPA.
- `@Data`/`@Setter` trên entity ở `billing-entity`; `@Data`/`@EqualsAndHashCode` trên entity JPA.
- Mapper (`*Mapper`) ở `entity`/`usecase`/`framework`; mapper phụ thuộc `..port.out..` hay repository (Output Data → ViewModel làm trong mapper).
- Controller hoặc Presenter tự `new` entity JPA hay response contract bỏ qua mapper.
- Đặt Gateway implementation trực tiếp dưới `out/persistence/` không qua folder `adapter/`.
- Đặt `@Service`/`@Transactional` lên Interactor (kéo Spring vào `usecase`).
- Một Presenter bean dùng chung có trạng thái cho nhiều request đồng thời.
- `billing-api-contract` phụ thuộc `billing-entity` hay `billing-shared`; `billing-feign-client` phụ thuộc bất kỳ module nào ngoài `api-contract`.
- `billing-bootstrap` chứa logic nghiệp vụ hay mapper; `billing-framework` chứa use case.
- Áp Clean cho app CRUD nhỏ, đội ít người (thừa tầng, tăng chi phí bảo trì).

## Examples

Luồng đặt hoá đơn `POST /invoices` (một request đi hết bốn vòng):

1. **Adapter vào** — `InvoiceController` nhận `PlaceInvoiceRequest` (đã qua Bean Validation), dựng `PlaceInvoiceCommand`, gọi `PlaceInvoiceInputBoundary.execute(...)`.
2. **Use case** — `PlaceInvoiceInteractor` dựng `Invoice` (**entity** kiểm bất biến), gọi `InvoiceGateway.save(...)`, rồi gọi `PlaceInvoiceOutputBoundary.present(new PlaceInvoiceOutputData(...))`.
3. **Adapter ra** — `InvoiceGatewayImpl` đổi `Invoice` thành `InvoiceEntity` qua `InvoiceEntityMapper` và lưu bằng Spring Data.
4. **Adapter vào** — `InvoicePresenter.present(...)` dựng `InvoiceViewModel`; controller đọc `viewModel()` và trả HTTP 200.
5. Quy tắc nghiệp vụ (bất biến, chuyển trạng thái, tính tiền) nằm trong `Invoice`/`Money`; Interactor chỉ điều phối.
6. `BeanConfig` ở **bootstrap** nối `PlaceInvoiceInputBoundary` → `PlaceInvoiceInteractor`, `InvoiceGateway` → `InvoiceGatewayImpl`, `PlaceInvoiceOutputBoundary` → `InvoicePresenter`.

## Checklist

Scaffold coi là đúng khi:

- [ ] pom của `billing-entity` và `billing-usecase` **không** có dependency Spring/JPA/Jackson.
- [ ] Mỗi use case có Input Boundary; kết quả trả qua Output Boundary; Presenter dựng ViewModel.
- [ ] Gateway khai báo ở `usecase/port/out`, hiện thực ở `adapter/out`; tên lớp dùng `Gateway`.
- [ ] Controller chỉ gọi Input Boundary; `adapter.in` không import `adapter.out` (và ngược lại).
- [ ] Bảng "Chiều phụ thuộc" khớp pom: `entity` → `shared`; `usecase` → `entity`; `adapter` → `usecase`; `framework` → `adapter`; `api-contract` không `shared`; `feign-client` chỉ `api-contract`.
- [ ] Entity JPA riêng khỏi aggregate; mapper cạnh adapter; `@Transactional` ở Gateway implementation.
- [ ] `lombok.config` có `addLombokGeneratedAnnotation`; `entity` không `@Data`/`@Setter`.
- [ ] `CleanArchitectureTest` và `CrossCuttingArchitectureTest` xanh ở `billing-bootstrap`.
- [ ] `mvn test` xanh **không cần** DB (unit test Interactor mock Gateway); adapter ra có integration test.

## References

- [ARD.md](ARD.md) — Dependency Rule (mục 1), so sánh Onion/Clean/Hexagonal (mục 3), quy ước module và mapper (mục 5), hệ nhiều service (mục 6).
- Robert C. Martin, *The Clean Architecture* — <https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html>: bốn vòng, Dependency Rule, luồng controller → use case → presenter.
- Tom Hombergs, *Hexagonal Architecture with Java and Spring* — <https://reflectoring.io/spring-hexagonal/>: input/output port và mapper giữa domain và entity JPA.
- Robert C. Martin, *Clean Architecture* (sách, 2017): nguồn của các thuật ngữ Input Boundary, Output Boundary, ViewModel, Gateway, Main, Plugin; [Unverified] chưa đọc.
- ArchUnit — <https://www.archunit.org>: fitness function ép ranh giới kiến trúc; mẫu rule: [CleanArchitectureTest.java](../structure/rules/java-spring/CleanArchitectureTest.java), [CrossCuttingArchitectureTest.java](../structure/rules/java-spring/CrossCuttingArchitectureTest.java).
- Ghi **lựa chọn kiến trúc này thành ADR** (theo `docs/decisions/_TEMPLATE.md`) trong `docs/decisions/` — vì sao chọn Clean cho BC này, phương án đã cân nhắc, hệ quả.

## Related

- [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md) — Hexagonal + DDD: cùng luật phụ thuộc, từ vựng port/adapter, web ở module `webapi` riêng.
- [java-hexagonal-cqrs.template.md](java-hexagonal-cqrs.template.md) — Hexagonal + CQRS: dùng khi đọc/ghi lệch nặng.
- [java-onion-ddd.template.md](java-onion-ddd.template.md) — Onion: repository interface ở `domain`, tách Domain Service khỏi Application Service.
- [python-clean.template.md](python-clean.template.md) — bản Python tương ứng: cùng bốn vòng, ép bằng `import-linter` ([clean.importlinter](../structure/rules/python/clean.importlinter)).
