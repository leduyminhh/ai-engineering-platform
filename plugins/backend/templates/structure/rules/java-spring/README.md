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

- Onion+DDD → `OnionArchitectureTest.java`
- Hexagonal+DDD → `HexagonalArchitectureTest.java`
- Hexagonal/Clean+CQRS → `CqrsArchitectureTest.java`

Điều chỉnh tên package (`..domain..`, `..application..`, `..infrastructure..`, và `..webapi..` ở
Hexagonal) cho khớp `architecture/java-<kiểu>.template.md` của project.

Mapper dùng MapStruct (`org.mapstruct:mapstruct` + annotation processor `mapstruct-processor`),
interface `@Mapper(componentModel = "spring")` đặt cạnh adapter (không ở domain/application):
trong `infrastructure`; Hexagonal và Hexagonal/Clean+CQRS còn có mapper web ở `webapi`. Rule `mapperChiONgoai`
trong mỗi file mẫu chặn mapper lọt ra ngoài các package adapter đó.

Định nghĩa mapper và kiểu biên nằm ở `architecture/ARD.md` mục 5. Ba rule mapper trong mỗi file mẫu:

- `kieuBienChiKhoiTaoTuMapper` (M1): kiểu ở `..webapi..dto..`, `..contract.dto..` và `..infrastructure..entity..` chỉ được khởi tạo (`new`) từ mapper. Ngoại lệ ghi ngay trong rule: lớp tên kết thúc `Mapper`/`MapperImpl` (MapStruct sinh `*MapperImpl` vào cùng gói `mapper`), gói `..advice..` (`@RestControllerAdvice` dựng error response) và `..read..` (adapter đọc CQRS dựng `*View` bằng SQL thuần). Bản Onion dùng `..infrastructure.web..dto..` vì controller Onion nằm trong `infrastructure`.
- `mapperChiDichDuLieu` (M3): lớp trong `..mapper..` không phụ thuộc `..port.out..`, `..repository..`, `..service..`.
- `mapperChiONgoai`: lớp tên `*Mapper` chỉ nằm ở adapter.

[Inference] M1 chỉ thấy việc khởi tạo kiểu biên. Controller copy field bằng setter vào đối tượng có sẵn, hay service dựng `Map` để trả ra, không bị bắt; phần đó thuộc review Trục 2 của `backend-code-review`. Đã chạy `mvn test` thật (JDK 21, ArchUnit 1.3.0, MapStruct 1.5.5) trên fixture Hexagonal, CQRS và Onion: bố cục đúng xanh, controller `new` response trực tiếp thì M1 đỏ.

Rule nào có thể chưa khớp lớp nào lúc khung còn rỗng (mapper, slices adapter) mang `allowEmptyShould(true)`: ArchUnit 1.x mặc định báo đỏ khi rule không kiểm được lớp nào. Rule của hướng phụ thuộc không cần cờ này.
