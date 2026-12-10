# Spike Java — kết quả chạy thật

Project Maven tạm ở `research/spike-java/` (Spring Boot 3.3.4, Java 17 target, chạy bằng JDK 21.0.6 và Maven 3.9.9 trên Windows). Cách chạy lại: xem `spike-java/run.md`. Mọi spike chạy `mvn -q -f docs/requests/2026-12-09-backend-template-standardization/research/spike-java/pom.xml test` từ gốc repo; `exit 0` là đạt.

## Spike A — khuôn mapping J1 và J2

| Mục | Kết quả |
|---|---|
| Lệnh | `mvn -q -f <pom> test` |
| Exit code | 0 |
| Số test | 2 (`MappingTest`: `j1MapStructMapsBothDirections`, `j2HandWrittenMapperMapsRow`), 0 lỗi, 0 skip (đọc ở `target/surefire-reports/TEST-com.acme.billing.mapping.MappingTest.xml`) |
| Phiên bản dùng | Lombok 1.18.34 (do Spring Boot 3.3.4 quản lý), `lombok-mapstruct-binding` 0.2.0, MapStruct 1.5.5.Final |

Điều đã chứng minh:

- J1 là interface `@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)`, map hai chiều giữa record domain và entity có `@Getter @Setter @NoArgsConstructor` của Lombok.
- Thứ tự `annotationProcessorPaths` Lombok → `lombok-mapstruct-binding` → `mapstruct-processor` biên dịch được; MapStruct nhìn thấy getter/setter do Lombok sinh.
- J2 là `final class` không import Spring hay MapStruct, đủ cho dòng SQL thuần (`Object[]`).

Chưa chứng minh: chạy MapStruct trong ngữ cảnh Spring thật (`@Autowired` mapper); spike dùng `Mappers.getMapper`.

## Spike B — rule chung Lombok, config, exception, shared

Rule nguồn duy nhất: `plugins/backend/templates/structure/rules/java-spring/CrossCuttingArchitectureTest.java`. Pom spike biên dịch thẳng file đó vào test (build-helper `add-test-source` + `testIncludes`), không chép bản sao.

| Mục | Kết quả |
|---|---|
| Lệnh | `mvn -q -f <pom> clean test` (đọc số test bằng bản không `-q`) |
| Exit code | 0, `BUILD SUCCESS` |
| Số test (sau vòng sửa review) | 20 ở Spike B: `MappingTest` 2, `FixtureRulesTest` 10, `CrossCuttingArchitectureTest` 8 (rule chạy trên khung tuân thủ `com.example.billing`), 0 lỗi, 0 skip |
| Khung tuân thủ | `com.example.billing` trong `src/main`: aggregate chỉ `@Getter`, entity JPA `@Getter @Setter` không `@Data`, `@Value` chỉ ở gói `config`, `shared` không phụ thuộc domain/Spring, `DateUtils` final + constructor private, exception kế thừa `KeyedException` |
| Fixture vi phạm | `com.fixture.*` trong `src/main` (ngoài gói `com.example` nên rule chính không quét): 10 lớp; `sharedDocLap` và `utilTinhFinalPrivateCtor` mỗi rule hai fixture, mỗi fixture chỉ vi phạm một nửa điều kiện |

`FixtureRulesTest` gọi `rule.check` của từng rule trên gói fixture và đòi `AssertionError` nêu đúng tên lớp: `lombokDataSetterKhongODomain` bắt `OrderAggregate`, `lombokDataEqualsKhongOEntity` bắt `OrderEntity`, `valueChiTrongGoiConfig` bắt `ValueService`, `environmentChiTrongGoiConfig` bắt `EnvironmentService`, `getenvChiTrongGoiConfig` bắt `GetenvService`, `sharedDocLap` bắt `ImportsDomain` và `ImportsSpring`, `utilTinhFinalPrivateCtor` bắt `NonFinalUtils` và `PublicCtorUtils`, `exceptionPhaiCoKey` bắt `PlainBusinessException`. Cả mười ca đều bắt được (exit 0 nghĩa là mọi vi phạm đều bị phát hiện).

Cú pháp ArchUnit 1.3.0 đã xác minh chạy được: `noMethods().that().areDeclaredInClassesThat().resideInAPackage(..).and().haveNameMatching(..).should().beAnnotatedWith(..)`, `noFields()…beAnnotatedWith("…Value")`, `noClasses()…callMethodWhere(target(name("getenv")).and(target(owner(type(System.class)))))`, `haveFullyQualifiedName` cho `Environment`, `classes()…should().haveOnlyPrivateConstructors().andShould().haveModifier(FINAL)`, `beAssignableTo(simpleName("KeyedException"))`, `allowEmptyShould(true)`.

Phát hiện cần nhớ khi viết tài liệu:

- `@Data`/`@Setter` có retention SOURCE nên ArchUnit không đọc được chúng; rule dựa vào `@lombok.Generated` trên method sinh ra (`javap -v` trên `OrderAggregate` thấy `RuntimeInvisibleAnnotations: lombok.Generated` ở `setId`). Với Lombok 1.18.34 (bản Spring Boot 3.3.4 quản lý) annotation này có mặt kể cả khi bỏ `lombok.config` (chạy lại 8 fixture không có `lombok.addLombokGeneratedAnnotation` vẫn bắt đủ). `[Unverified]` với bản Lombok khác; mẫu `lombok.config` vẫn ghi dòng này để rule không phụ thuộc mặc định.
- Gói tên `config` làm một lớp ở `..config..` được miễn rule `@Value`/`Environment`/`getenv`: tên gói fixture không được chứa đoạn `config` (lần chạy đầu fixture đặt ở `com.fixture.config` nên ba rule báo không bắt được; đổi sang `cfg` thì xanh).
- Hai rule Lombok chỉ nhắm gói `..domain..`; tầng lõi của Clean tên `entity` nên `CleanArchitectureTest` nhắc lại rule setter (`lombokSetterKhongOVongLoi`); rule equals/hashCode nhắm theo `@Entity` nên Clean dùng thẳng bản ở `CrossCuttingArchitectureTest`.
- Chưa kiểm: `@Value` trên tham số constructor (rule chỉ xét field); chạy trên project Spring thật nhiều module.
- Trên khung tuân thủ, `lombokDataSetterKhongODomain` không có method nào để xét (domain đúng chuẩn không có `set*`), nên xanh nhờ `allowEmptyShould(true)`; hiệu lực của nó chỉ được chứng minh bằng fixture `OrderAggregate`. `lombokDataEqualsKhongOEntity` có lớp thật để xét vì `InvoiceEntity` khai `equals`/`hashCode` viết tay theo id (hợp lệ, không bị báo nhầm).

## Spike C — exception theo key và locale mặc định `vi`

| Mục | Kết quả |
|---|---|
| Lệnh | `mvn -f <pom> clean test` |
| Exit code | 0, `BUILD SUCCESS` |
| Số test | 25 tổng; phần của Spike C: `ErrorMessageTest` 4, `MessageKeysTest` 2 (`vi`, `en`) |

Cơ chế đã chạy: `KeyedException(ErrorKey, Object...)` ở `shared` (không có constructor nhận chuỗi thông báo), enum key `BillingErrorKey` ở `domain/exception`, `ApiExceptionHandler` là nơi duy nhất gọi `MessageSource` và trả `{code, message, traceId}`, trạng thái HTTP theo loại exception (`InvoiceNotFoundException` → 404, loại khác → 409), `LocaleConfig` đặt `AcceptHeaderLocaleResolver` mặc định `vi`, hỗ trợ `vi` và `en`, `application.yml` đặt `spring.messages.basename=i18n/messages`, `fallback-to-system-locale=false`.

Kết quả từng ca (MockMvc, `@SpringBootTest`): không có `Accept-Language` → tiếng Việt; `en` → tiếng Anh; `fr` → tiếng Việt (rơi về mặc định); `InvoiceNotFoundException` → 404. `MessageKeysTest` đỏ khi xoá `billing.invoice.not-found` khỏi `messages_vi.properties` (thông báo nêu `thiếu key billing.invoice.not-found trong messages_vi`), xanh sau khi trả lại.

Phát hiện cần nhớ khi viết tài liệu:

- [Inference] Spring Boot chỉ tạo `MessageSource` khi tồn tại `i18n/messages.properties` (bundle gốc không hậu tố locale). Chỉ có `messages_vi` và `messages_en` thì handler gọi `MessageSource` lỗi và exception lọt ra ngoài (lần chạy đầu 4 test đỏ với `Servlet Request processing failed`). Cách đã chạy xanh: thêm `messages.properties` gốc chỉ chứa comment. `[Inference]` nguyên nhân là điều kiện bundle của auto-configuration; chưa đọc mã nguồn Spring Boot để xác nhận, chỉ có hai lần chạy (thiếu file đỏ, thêm file xanh).
- Bundle lưu UTF-8 kèm `spring.messages.encoding=UTF-8`; test so sánh chuỗi có dấu và xanh. [Unverified] việc đặt `encoding` là bắt buộc: chưa chạy thử bản bỏ khoá này.
- Chưa kiểm: validation lỗi tham số, locale kiểu `vi-VN`. `traceId` chỉ có mặt khi MDC có giá trị; khi rỗng thì bỏ khoá (test `doesNotExist`), chưa kiểm khi có MDC thật.
- Key thiếu ở bundle của locale được yêu cầu KHÔNG rơi về `vi`: xoá `billing.invoice.not-draft` khỏi `messages_en` rồi gọi với `Accept-Language: en` thì handler ném `NoSuchMessageException` (đã chạy, đỏ; đã trả lại file). `MessageKeysTest` vì vậy kiểm cả hai bundle.
- Trạng thái HTTP: spike mặc định 409 cho mọi `KeyedException` trừ `InvoiceNotFoundException` (404); template phải ghi đây là mặc định của spike hoặc ánh xạ tường minh từng loại, chỉ hai ca (404, 409) được kiểm.

## Spike D — module Feign client

| Mục | Kết quả |
|---|---|
| Lệnh | `mvn -f <pom> clean test` |
| Exit code | 0, `BUILD SUCCESS` |
| Số test (snapshot khi chạy xong Spike D, sẽ tăng ở task sau) | 31 tổng; phần của Spike D: `BillingFeignClientTest` 4 và một ca của `ErrorMessageTest` |
| Phiên bản | Spring Cloud 2023.0.3 (BOM) trên Spring Boot 3.3.4, `spring-cloud-starter-openfeign`. `[Unverified]` cặp này có trong bảng tương thích chính thức; test chạy xanh nhưng chưa đối chiếu bảng |

Cơ chế đã chạy: DTO `InvoiceResponse` ở gói `contract` (vai trò `billing-api-contract`), `@FeignClient(url = "${billing.client.url:…}")` với `@GetMapping` ở `BillingFeignClient`, `FeignErrorDecoder` đổi trạng thái HTTP thành `RemoteBillingException` (404 → `billing.remote.not-found`, trạng thái khác → `billing.remote.failed`, tham số là đoạn cuối của path; giả định URL không có query). Server giả là `com.sun.net.httpserver.HttpServer` của JDK (không thêm dependency test). Consumer dịch lỗi này ở `ApiExceptionHandler` (502, message theo locale; `ErrorMessageTest` kiểm).

Kết luận về `@HttpExchange` (giả định `[Unverified]` trong design): với `Feign.builder().contract(new SpringMvcContract())`, interface dùng `@GetMapping` build được còn interface cùng chữ ký dùng `@GetExchange` ném `IllegalStateException` (hai ca đối chứng trong `feignDocDuocGetMappingNhungKhongDocDuocGetExchange`). Vậy Feign **không đọc** `@GetExchange`. `[Inference]` do đó một interface chỉ có `@HttpExchange` không dùng lại được cho Feign, nên module `feign-client` khai `@FeignClient` + `@GetMapping` riêng; chưa thử interface mang cả hai annotation, chưa thử `HttpServiceProxyFactory`, chưa thử contract riêng cho `@HttpExchange` (ngoài AC5).

Xung đột AC5.1 đã xử lý trong spike: `feign-client` không được phụ thuộc `shared`, mà `KeyedException` nằm ở `shared`. Spike là một module Maven nên không ép được ranh giới này. Cách đã chạy: `RemoteBillingException` kế thừa `RuntimeException`, mang key dạng chuỗi và tham số, không import `shared`; consumer có thêm một `@ExceptionHandler` riêng. Phương án khác (chuyển `ErrorKey`/`KeyedException` sang `api-contract`) chưa thử và đổi AC4/AC5, nên không chọn ở đây; nêu để `feign-contract.md` (Task 14) quyết.

Phát hiện cần nhớ khi viết tài liệu:

- `[Inference]` class `configuration` của `@FeignClient` không nên gắn `@Configuration`: nếu component scan quét được thì `ErrorDecoder` áp cho mọi Feign client. Chưa thử quét thật; `BillingFeignConfig` để trần kèm comment.
- Test cần `@EnableAutoConfiguration` cùng `@EnableFeignClients` khi dùng `@SpringBootTest(classes = …)` giới hạn; thiếu thì lỗi `No qualifying bean of type 'FeignClientFactory'` (lần chạy đầu 4 test đỏ).
- Bundle `messages_vi`/`messages_en` của consumer phải khai hai key `billing.remote.*`; `MessageKeysTest` chỉ kiểm `BillingErrorKey`, chưa kiểm hai key này.
- Chưa kiểm: timeout, retry, Resilience4j/CircuitBreaker, truyền header `Accept-Language`/`traceId` sang provider, đóng body trong decoder, nhiều module Maven thật.

## Rule Clean

Project riêng `research/spike-java/fixtures-clean/` (pom riêng, cùng Spring Boot 3.3.4 và ArchUnit 1.3.0; bỏ Spring Cloud/OpenFeign vì rule Clean không cần). Chi tiết lệnh và bảng fixture: `fixtures-clean/run.md`. Rule nguồn duy nhất: `plugins/backend/templates/structure/rules/java-spring/CleanArchitectureTest.java`, biên dịch thẳng vào test bằng build-helper.

| Mục | Kết quả |
|---|---|
| Lệnh | `mvn -q -f <pom> test` |
| Exit code | 0 |
| Số test | `CleanArchitectureTest` 9 (9 rule trên khung tuân thủ `com.example.billing`), `CleanFixtureTest` 12 (1 skip khi không có `-Dclean.fixture`), tổng 21, 0 lỗi |
| Chưa có rule | `mvn -q test-compile` exit 0: khung và 10 fixture biên dịch được |
| Từng fixture | 10 fixture, mỗi fixture chạy `-Dclean.fixture=<tên>` cho exit 1 và thông báo nêu đúng lớp vi phạm |

Chín rule: `dependencyRule` (`layeredArchitecture`: `framework` → `adapter` → `usecase` → `entity`), `loiKhongPhuThuocFramework` (`entity`/`usecase` không import Spring, JPA), `adapterVaoKhongGoiAdapterRa` và `adapterRaKhongGoiAdapterVao` (`adapter.in` ↮ `adapter.out`, nên controller không import gateway implementation), `usecaseKhongVongTron`, `lombokSetterKhongOVongLoi` và ba rule mapper `mapperChiONgoai`, `kieuBienChiKhoiTaoTuMapper` (M1), `mapperChiDichDuLieu` (M3) viết theo gói Clean. Fixture của AC9.2 (`entitytousecase`, `usecasetoadapter`, `webtopersistence`) và fixture M1 (`newresponse`) đều bị bắt; sáu fixture còn lại chứng minh sáu rule còn lại.

Phát hiện cần nhớ khi viết tài liệu:

- Gói `..entity..` khớp cả entity JPA ở `adapter.out.persistence.entity`, nên Entity layer định nghĩa bằng predicate `..entity..` và ngoài `..adapter..`, `..framework..`; rule Lombok setter dùng cùng predicate (entity JPA cần setter). Entity JPA `InvoiceEntity` của khung có `@Setter` và rule setter vẫn xanh (đã chạy `mvn test` sau khi thêm `@Setter`: exit 0, 21 test); `[Inference]` `setId` mang `@lombok.Generated` như ở Spike B nên nếu predicate không loại gói adapter thì rule đã đỏ, chưa thử bỏ predicate để xác nhận.
- `layeredArchitecture` có layer rỗng thì đỏ ở lần chạy đầu: 10 fixture đều đỏ ở `dependencyRule` kể cả fixture không dính tầng. Thêm `withOptionalLayers(true)` và `allowEmptyShould(true)` thì xanh (review chạy lại: mỗi cờ đủ một mình, `[Inference]` ArchUnit 1.3.0), `khungRongXanh` (tập lớp rỗng) xanh và mỗi fixture chỉ đỏ ở rule của nó. `[Inference]` nguyên nhân là layer rỗng; chưa đọc mã ArchUnit.
- Controller không import gateway implementation và `adapter.in.web` ↮ `adapter.out.persistence` là cùng một phụ thuộc; rule viết rộng hơn ở mức `adapter.in` ↮ `adapter.out` (gồm `presenter`) cả hai chiều.
- `CrossCuttingArchitectureTest.lombokDataEqualsKhongOEntity` nhắm theo `@Entity` nên chạy đúng ở Clean, không cần nhắc lại; chỉ rule setter (nhắm `..domain..`) cần bản Clean.
- Chưa kiểm: `[Unverified]` Clean với module `bootstrap` thật (bootstrap không thuộc vòng nào nên được phép phụ thuộc mọi vòng, chưa thử); `[Unverified]` nhiều module Maven (spike là một module nên ranh giới Maven không được ép); `[Unverified]` rule trong MapStruct (`*MapperImpl`) vì khung dùng mapper viết tay; Python `clean.importlinter` không thuộc spike này; đã chạy riêng ở research/spike-python/run.md.

## Khung dựng từ template (Task 31)

Chi tiết lệnh, exit code và phát hiện: `scaffold-run.md` (2026-12-10, JDK 21.0.6, Maven 3.9.9, ArchUnit 1.3.0). Khung Maven bảy module dựng theo `new-project-structure.md`, ngoài repo. Hai điểm bổ sung cho các mục trên:

- Clean, khung rỗng bảy module: `mvn test` exit 0, 17 test (9 `CleanArchitectureTest` + 8 `CrossCuttingArchitectureTest`), xanh cả khi có và không có `package-info.java`. Thêm một lớp mỗi vòng, `InvoiceTest` và `InvoiceGatewayImplIT`: `mvn clean verify` exit 0, 18 test ở surefire và 1 ở failsafe. Điều này bổ sung cho mục "Chưa kiểm" của Rule Clean ở trên về nhiều module Maven; module `bootstrap` có `@SpringBootApplication` vẫn chưa thử.
- Số "hexagonal-ddd đỏ 2/6" (đo trên project Maven rỗng, ghi ở bước 10 của `new-project-structure.md`) chỉ đúng khi khung không có `package-info.java`; khung dựng đúng bước 5 (có `package-info.java`) xanh 14/14 vì `package-info.class` cho `that()` của hai rule không có `allowEmptyShould` một lớp để xét. Onion 2/6 và CQRS 5/8 tái lập trên cây module Hexagonal không có `package-info.java`; chưa chạy trên cây đúng kiểu.
