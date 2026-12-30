# Kiểm ranh giới kiến trúc bằng ArchUnit (Java/Spring)

Thêm dependency test (Maven):

```xml
<dependency>
  <groupId>com.tngtech.archunit</groupId>
  <artifactId>archunit-junit5</artifactId>
  <version>1.3.0</version>
  <scope>test</scope>
</dependency>
```

Gradle: `testImplementation 'com.tngtech.archunit:archunit-junit5:1.3.0'`.

Các file nằm ở `structure/rules/java-spring/` cạnh `SKILL.md` (bản build chép kèm skill). Copy file
mẫu tương ứng kiểu đích vào `src/test/java/<base>/architecture/`, đổi `com.example` thành
`basePackage` trong `project-knowledge/structure.json` (project chưa có file này thì dùng base
package thật của project), rồi chạy trong test suite (`mvn verify` / `./gradlew test`). Test này
là CỔNG G4 (bước 8) và ở lại repo làm gate thường trực. File chép tĩnh theo kiểu đích; chỉ thay
`basePackage`, không sinh lại.

| Kiểu (`arch`) | File chép |
|---|---|
| `onion-ddd` | `OnionArchitectureTest.java` |
| `hexagonal-ddd` | `HexagonalArchitectureTest.java` |
| `hexagonal-cqrs` | `CqrsArchitectureTest.java` |
| `clean` | `CleanArchitectureTest.java` |

`CrossCuttingArchitectureTest.java` (Lombok, cấu hình, exception, `shared`) dùng cho cả bốn kiểu: chép
thêm nó cạnh file của kiểu đích.

## Bộ rule theo file

| File | Số rule | Phạm vi |
|---|---|---|
| `OnionArchitectureTest.java` | 15 rule | Ranh giới Onion + mapper + framework annotation + lớp thuộc một tầng |
| `HexagonalArchitectureTest.java` | 10 rule | Ranh giới Hexagonal + inbound ↮ adapter ra + mapper + framework annotation + lớp thuộc một tầng |
| `CqrsArchitectureTest.java` | 13 rule | Như Hexagonal + query ↮ command + `domainDocLap` |
| `CleanArchitectureTest.java` | 11 rule | Bốn vòng Clean + in ↮ out + mapper + framework annotation + lớp thuộc một tầng |
| `CrossCuttingArchitectureTest.java` | 8 rule | Lombok (`lombokGeneratedKhongODomain`, `lombokDataEqualsKhongOEntity`), cấu hình (`valueChiTrongGoiConfig`, `environmentChiTrongGoiConfig`, `getenvChiTrongGoiConfig`), `shared` (`sharedDocLap`), util tĩnh (`utilTinhFinalPrivateCtor`), exception (`exceptionPhaiCoKey`) |

Pom của module lõi chặn core khai Spring/JPA; đường bắc cầu qua `shared` được rule `sharedDocLap` kiểm (`shared` không phụ thuộc Spring/JPA/tầng BC), không chỉ dựa vào pom.

Điều chỉnh tên package (`..domain..`, `..application..`, `..infrastructure..`, và `..webapi..` ở
Hexagonal; `..entity..`, `..usecase..`, `..adapter..`, `..framework..` ở Clean) cho khớp
`architecture/java-<kiểu>.template.md` của project.

Mapper dùng MapStruct (`org.mapstruct:mapstruct` + annotation processor `mapstruct-processor`),
interface `@Mapper(componentModel = "spring")` đặt cạnh adapter (không ở domain/application):
trong `infrastructure`; Hexagonal và `hexagonal-cqrs` còn có mapper web ở `webapi`; Clean đặt mapper ở
`adapter` (web lẫn persistence). Rule `mapperChiONgoai` trong mỗi file mẫu chặn mapper lọt ra ngoài các
package adapter đó.

Clean có một module `adapter` chứa cả web (`adapter.in.web`) lẫn persistence (`adapter.out.persistence`), nên
Maven không ép ranh giới giữa hai nhóm này; `CleanArchitectureTest` ép bằng `adapterVaoKhongGoiAdapterRa` và
`adapterRaKhongGoiAdapterVao` (controller không import gateway implementation). Gói `..entity..` khớp cả entity JPA
ở `adapter.out.persistence.entity`, nên tầng lõi định nghĩa bằng `..entity..` và ngoài `..adapter..`/`..framework..`.

Rule `moiLopThuocMotTang` (cả bốn file kiểu) đỏ khi có lớp nằm ngoài mọi tầng đã khai. Các rule ranh giới chọn
lớp theo tên package, nên project đặt tên khác (`adapter`, `api`, `worker`) sẽ xanh giả nếu thiếu rule này. Đỏ
thì sửa danh sách tầng cùng pattern của các rule khác trong file, hoặc thêm gói code sinh tự động vào danh sách.
Tầng adapter khai tới gói con: Hexagonal và CQRS nhận `inbound`, `infrastructure.out`, `infrastructure.config`; Clean nhận
`adapter.in`, `adapter.out`, `adapter.config`. CQRS nhận thêm ranh giới ở tầng application: `application.command`,
`application.query`, `application.port`, `application.exception`, `application.policy`. Lớp đặt ở gói con khác cũng đỏ.

Inbound không phải web (consumer, scheduler gọi use case) có rule riêng: Hexagonal và CQRS dùng
`inboundKhongGoiAdapterRa` (`..inbound..` không phụ thuộc `..infrastructure..`; `*Properties` của consumer đặt ở
`inbound.config`); Onion dùng `inboundKhongGoiAdapterRa` trên `..infrastructure.inbound..` (được dùng `infrastructure.config`);
Clean đặt consumer ở `adapter.in.messaging` nên `adapterVaoKhongGoiAdapterRa` đã phủ. Scheduler chỉ làm việc kỹ thuật
của một adapter (`OutboxRelay`) ở lại adapter ra.

Cảnh báo: đặt port vào tên `port.inbound` sẽ va pattern `..inbound..` của rule Hexagonal/CQRS (port bị tính là adapter);
dùng `port.in` hoặc sửa pattern.

Adapter ra không gọi nhau ở cả bốn kiểu: `adapterKhongVongLan` (Hexagonal, CQRS, trên `..infrastructure.out.(*)..`),
`adapterRaKhongGoiLanNhau` (Clean trên `..adapter.out.(*)..`; Onion trên `..infrastructure.(*)..`, bỏ qua dependency đi
hoặc đến `..infrastructure.config..`; `web` và `inbound` của Onion cũng là một nhóm nên không được gọi `storage`,
`notification`…). Biến thể tách adapter thành module theo công nghệ giữ nguyên package nên dùng lại
các rule này. Project có gói tiện ích chung trong `infrastructure` (Onion) sẽ bị tính là một adapter và đỏ: chuyển nó sang
`config` hoặc `shared`.

Biến thể nhiều deployable (`<bc>-api-app`, `<bc>-worker-app` dùng chung lõi): lớp của module inbound không có trên
classpath của `bootstrap`, nên mỗi app chép đủ file rule của kiểu đích và `CrossCuttingArchitectureTest.java` vào test
của chính nó.

Các rule ranh giới chấp nhận tập rỗng để khung đang dựng dở vẫn xanh; việc đặt sai tên package do
`moiLopThuocMotTang` bắt. Riêng Onion nhận mọi gói con của `domain` và `infrastructure`: đặt tên khác mẫu (`rest`,
`jpa`, `models`) thì các rule ranh giới trong module không thấy, soát bằng review.

Hexagonal, `hexagonal-cqrs` và Onion còn có hai rule framework: `domainKhongPhuThuocFramework` (domain không
dùng Spring, JPA, JDBC) và `applicationChiDungAnnotationSpring` (application chỉ được dùng `@Service`/`@Component`
và `@Transactional` của Spring). Cần nới thêm annotation thì thêm package của nó vào `resideOutsideOfPackages`.

Định nghĩa mapper và kiểu biên nằm ở `architecture/ARD.md` mục 5. Ba rule mapper trong mỗi file mẫu:

- `kieuBienChiKhoiTaoTuMapper` (M1): kiểu ở `..webapi..dto..`, `..contract.dto..` và `..infrastructure..entity..` chỉ được khởi tạo (`new`) từ mapper. Ngoại lệ ghi ngay trong rule: lớp tên kết thúc `Mapper`/`MapperImpl` (MapStruct sinh `*MapperImpl` vào cùng gói `mapper`), gói `..advice..` (`@RestControllerAdvice` dựng error response) và `..read..` (adapter đọc CQRS dựng `*View` bằng SQL thuần). Bản Onion dùng `..infrastructure.web..dto..` vì controller Onion nằm trong `infrastructure`; bản Clean dùng `..adapter.in.web..dto..` và `..adapter.out.persistence..entity..`.
- `mapperChiDichDuLieu` (M3): lớp trong `..mapper..` không phụ thuộc `..port.out..`, `..repository..`, `..service..`. Rule chỉ chủ thể `..mapper..` nên Presenter của Clean (`adapter.in.presenter`) không bị chặn; hệ quả là Presenter nhận Output Data qua Output Boundary để dựng ViewModel thay vì đặt trong mapper, và mapper không phụ thuộc Output Boundary. Giữ rule M3, không nới.
- `mapperChiONgoai`: lớp tên `*Mapper` chỉ nằm ở adapter và trong gói `mapper` (`RowMapper` phía đọc được ở `read`). Rule chỉ thấy tên lớp: code map viết thẳng trong controller hay adapter không bị bắt.

[Inference] M1 chỉ thấy việc khởi tạo kiểu biên. Controller copy field bằng setter vào đối tượng có sẵn, hay service dựng `Map` để trả ra, không bị bắt; phần đó thuộc review Trục 2 của `backend-code-review`. Đã chạy `mvn test` thật (JDK 21, ArchUnit 1.3.0, MapStruct 1.5.5) trên fixture Hexagonal, CQRS và Onion: bố cục đúng xanh, controller `new` response trực tiếp thì M1 đỏ. Bản Clean đã chạy cùng cách (JDK 21, ArchUnit 1.3.0, một module Maven): bố cục đúng và tập lớp rỗng xanh, mỗi rule đỏ khi gặp một fixture vi phạm riêng; [Unverified] chưa chạy trên project Clean nhiều module Maven hay có module `bootstrap` thật.

Mọi rule ranh giới mang `allowEmptyShould(true)`: ArchUnit 1.x mặc định báo đỏ khi rule không kiểm được lớp nào, mà khung đang dựng dở thì nhiều tầng còn rỗng. `dependencyRule` của Clean (`layeredArchitecture`) có layer rỗng thì đỏ, nên mang `withOptionalLayers(true)` và `allowEmptyShould(true)`; `[Inference]` theo thử nghiệm ArchUnit 1.3.0, mỗi cờ đủ một mình, giữ cả hai không hại.
