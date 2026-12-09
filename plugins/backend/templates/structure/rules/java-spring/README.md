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

Rule nào có thể chưa khớp lớp nào lúc khung còn rỗng (mapper, slices adapter) mang `allowEmptyShould(true)`: ArchUnit 1.x mặc định báo đỏ khi rule không kiểm được lớp nào. Rule của hướng phụ thuộc không cần cờ này.
