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
