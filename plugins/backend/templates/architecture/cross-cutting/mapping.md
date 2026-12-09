# Mapping giữa các model

Ba khuôn mapper dùng cho cả bốn kiến trúc: hai khuôn Java (J1, J2) và một khuôn Python (P1). Định nghĩa mapper, kiểu biên và rule M1/M3 nằm ở `ARD.md` mục 5 (nguồn duy nhất); file này chỉ cho mã mẫu và lúc nào chọn khuôn nào. Mapper đặt cạnh adapter dùng nó, theo cây thư mục của từng template.

Mã chỉ minh hoạ cơ chế, không phải skeleton đầy đủ. Tên `Invoice` là domain ví dụ.

## Java

J1 và J2 đã biên dịch và chạy trong spike Maven (`research/spike-java/`, JDK 21, Spring Boot 3.3.4, MapStruct 1.5.5.Final): `MappingTest` 2 ca xanh, đọc cả hai chiều của J1 và một dòng `Object[]` của J2. Spike gọi mapper qua `Mappers.getMapper`; chưa chạy với bean Spring thật (`@Autowired`).

### J1: interface MapStruct

Dùng khi: hai model khớp tên field (aggregate ↔ entity JPA, DTO ↔ command). J1 cũng có thể là abstract class có `@Mapper` (định nghĩa ở `ARD.md` mục 5); mã mẫu dùng interface. `[Inference]` `unmappedTargetPolicy = ReportingPolicy.ERROR` biến field đích thiếu thành lỗi biên dịch theo tài liệu MapStruct; spike chưa có ca thiếu field để chạy.

<!-- block:J1 -->
```java
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface InvoiceEntityMapper {

  InvoiceEntity toEntity(Invoice invoice);

  Invoice toDomain(InvoiceEntity entity);
}
```

Trong spike, `Invoice` là record domain, `InvoiceEntity` có `@Getter @Setter @NoArgsConstructor` của Lombok; MapStruct đọc được getter/setter do Lombok sinh khi `annotationProcessorPaths` đúng thứ tự (xem `lombok.md`). Field khác tên cần `@Mapping`: `[Unverified]`, spike chỉ chạy field trùng tên.

### J2: class viết tay

Dùng khi: dòng SQL thuần (`Object[]`, `RowMapper` phía đọc CQRS) hoặc Anti-Corruption Layer dịch ngữ nghĩa giữa hai model, nơi sinh mã không đủ. Class `final`, không import Spring hay MapStruct.

<!-- block:J2 -->
```java
import java.math.BigDecimal;

public final class InvoiceRowMapper {

  public Invoice toDomain(Object[] row) {
    return new Invoice((String) row[0], new BigDecimal(String.valueOf(row[1])));
  }
}
```

## Python

### P1: module hàm thuần

Dùng khi: adapter Python cần đổi giữa hai model (aggregate ↔ row SQLAlchemy, schema Pydantic ↔ command). Không có codegen và không có thư viện mapping; module `mapper.py` đặt cạnh adapter.

<!-- block:P1 -->
```python
from billing.domain.invoice import Invoice

from .models import InvoiceRow


def to_row(invoice: Invoice) -> InvoiceRow:
    return InvoiceRow(id=invoice.id, amount=invoice.amount)


def to_domain(row: InvoiceRow) -> Invoice:
    return Invoice(id=row.id, amount=row.amount)
```

`[Unverified]` P1 chưa chạy: spike chưa có `py_compile` hay test Python nào (ghi `not_run` cho AC1.2 ở Task 31).
