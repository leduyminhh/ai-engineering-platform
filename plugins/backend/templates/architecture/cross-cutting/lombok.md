# Lombok

Chỉ áp dụng khi project Java dùng Spring Boot: `lombok.version` lấy từ `spring-boot-starter-parent`, và các ví dụ dưới đây chạy trên Spring Boot 3.3.4 (Lombok 1.18.34 theo spike Maven, không đi kèm plugin; `[Unverified]` bằng `dependency:tree`). Project không dùng Spring Boot thì bỏ qua file này.

Rule ArchUnit ép hai điều cấm của bảng nằm ở `structure/rules/java-spring/CrossCuttingArchitectureTest.java`; file này không chép lại rule đó.

## Java

### Annotation theo tầng

Annotation đánh dấu `(đã chạy)` có trong khung tuân thủ của spike Maven (không đi kèm plugin; gói `com.example.billing`). Các annotation còn lại là `[Inference]`: kiến thức chung về Lombok, spike chưa biên dịch chúng.

<!-- block:LOMBOK-TABLE -->
| Tầng | Cho phép | Cấm |
|---|---|---|
| `domain` | `@Getter` (đã chạy), `@RequiredArgsConstructor` | `@Data`, `@Setter`: trạng thái đổi qua hành vi của aggregate |
| `application` | `@RequiredArgsConstructor` (tiêm constructor) | — |
| `webapi` | `@RequiredArgsConstructor` | — |
| `infrastructure` | Entity JPA: `@Getter @Setter @NoArgsConstructor` (đã chạy) | Entity JPA: `@Data`, `@EqualsAndHashCode`; nếu cần `equals`/`hashCode` thì viết tay theo id |
| `bootstrap` | `@RequiredArgsConstructor` | — |
| `api-contract` | Ưu tiên `record`, không cần Lombok `[Inference]` | — |

Dấu `—` nghĩa là chưa có rule riêng, không phải được phép tự do. Hai điều cấm có rule: `lombokDataSetterKhongODomain` (không có `set*` do Lombok sinh trong `..domain..`) và `lombokDataEqualsKhongOEntity` (entity JPA không có `equals`/`hashCode` do Lombok sinh). Lý do cấm ở entity là proxy lazy và trường đổi được của Hibernate làm hai hàm này sai `[Inference]`, chưa kiểm trong repo. Tầng lõi của Clean tên `entity` nhưng thuộc hàng `domain`; `CleanArchitectureTest` nhắc lại rule setter cho gói `..entity..`; rule `equals`/`hashCode` nhắm theo `@Entity` nên Clean dùng thẳng bản của `CrossCuttingArchitectureTest`.

`[Inference]` Lớp Lombok có `@ToString` hoặc `@Data` mà chứa khoá bí mật thì thêm `@ToString.Exclude` trên trường đó để `toString()` không in giá trị.

### lombok.config

Đặt ở gốc project. Rule ArchUnit nhận method do Lombok sinh qua `@lombok.Generated`, vì `@Data` và `@Setter` có retention SOURCE nên không còn trong bytecode. Giữ dòng `addLombokGeneratedAnnotation` để rule không phụ thuộc mặc định của Lombok: spike đã chạy rule không có dòng này với Lombok 1.18.34 và vẫn bắt đủ (spike Maven, không đi kèm plugin), còn bản Lombok khác là `[Unverified]`.

<!-- block:LOMBOK-CONFIG -->
```properties
config.stopBubbling = true
lombok.addLombokGeneratedAnnotation = true
```

### pom

Lombok scope `provided` để không vào runtime. Thứ tự processor bắt buộc: Lombok, rồi `lombok-mapstruct-binding`, rồi `mapstruct-processor`; đảo thứ tự thì MapStruct không thấy getter/setter do Lombok sinh `[Inference]` (spike chỉ chạy thứ tự đúng). `mapstruct` (không phải processor) vẫn là dependency riêng. Phiên bản đã chạy: `lombok-mapstruct-binding` 0.2.0, MapStruct 1.5.5.Final.

Đặt đoạn này một lần ở pom cha cho module con dùng chung: `[Inference]`, spike chỉ có một module. Các property `${…version}` khai ở pom cha; khối dưới không kèm dependency `mapstruct` (nêu ở đoạn trên).

<!-- block:LOMBOK-POM -->
```xml
<dependency>
  <groupId>org.projectlombok</groupId>
  <artifactId>lombok</artifactId>
  <scope>provided</scope>
</dependency>

<plugin>
  <groupId>org.apache.maven.plugins</groupId>
  <artifactId>maven-compiler-plugin</artifactId>
  <configuration>
    <annotationProcessorPaths>
      <path>
        <groupId>org.projectlombok</groupId>
        <artifactId>lombok</artifactId>
        <version>${lombok.version}</version>
      </path>
      <path>
        <groupId>org.projectlombok</groupId>
        <artifactId>lombok-mapstruct-binding</artifactId>
        <version>${lombok-mapstruct-binding.version}</version>
      </path>
      <path>
        <groupId>org.mapstruct</groupId>
        <artifactId>mapstruct-processor</artifactId>
        <version>${mapstruct.version}</version>
      </path>
    </annotationProcessorPaths>
  </configuration>
</plugin>
```

## Python

Không áp dụng: Lombok là công cụ của Java.
