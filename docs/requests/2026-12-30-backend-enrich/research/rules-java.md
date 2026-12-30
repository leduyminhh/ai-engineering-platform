# Rule ArchUnit — đo thật trên fixture (2026-12-30)

## Môi trường

- JDK 21.0.6 (Oracle), Maven 3.9.9.
- ArchUnit 1.3.0 (`archunit-junit5`), JUnit Jupiter 5.10.2, Lombok 1.18.34 (`lombok.addLombokGeneratedAnnotation = true`), Spring Context 6.1.11 (chỉ thêm ở fixture vi phạm để `@Value` có trên classpath).
- Fixture Maven tối giản dựng ngoài repo tại `C:/Users/ldmle/AppData/Local/Temp/` (`aip-p3a-archunit`, `aip-p3a-archunit-{onion,hexagonal,cqrs,clean}`, `aip-p3a-archunit-violation`), không commit. Rule chép nguyên văn từ `plugins/backend/templates/structure/rules/java-spring/` sau khi sửa Task 8.

## 1. Khung rỗng, không `package-info.java`

Một fixture gồm đủ 5 file rule (`OnionArchitectureTest`, `HexagonalArchitectureTest`, `CqrsArchitectureTest`, `CleanArchitectureTest`, `CrossCuttingArchitectureTest`), `src/main/java` không có lớp nào.

```bash
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit/pom.xml test
# exit 0
```

| File rule | Test xanh |
|---|---|
| `OnionArchitectureTest` | 15/15 |
| `HexagonalArchitectureTest` | 10/10 |
| `CqrsArchitectureTest` | 13/13 |
| `CleanArchitectureTest` | 11/11 |
| `CrossCuttingArchitectureTest` | 8/8 |
| **Tổng** | **57/57 xanh, 0 fail** |

## 2. Khung rỗng, có `package-info.java` theo cây của từng kiểu

Mỗi kiểu một fixture riêng gồm file rule của kiểu đó cộng `CrossCuttingArchitectureTest`; `package-info.java` đặt ở các package đúng cây template (ví dụ Onion: `domain`, `application`, `infrastructure/inbound/messaging`, `infrastructure/inbound/scheduler`, `infrastructure/outbound/persistence`, `infrastructure/config`, `bootstrap`, `shared`; Clean: `entity`, `usecase`, `adapter/in/web`, `adapter/in/messaging`, `adapter/in/scheduler`, `adapter/out/persistence`, `adapter/out/messaging`, `adapter/config`, `framework`, `bootstrap`, `shared`).

```bash
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit-onion/pom.xml test      # exit 0
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit-hexagonal/pom.xml test  # exit 0
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit-cqrs/pom.xml test       # exit 0
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit-clean/pom.xml test      # exit 0
```

| Kiểu | File kiểu | `CrossCutting` | Tổng |
|---|---|---|---|
| Onion | 15/15 | 8/8 | 23/23 |
| Hexagonal | 10/10 | 8/8 | 18/18 |
| CQRS | 13/13 | 8/8 | 21/21 |
| Clean | 11/11 | 8/8 | 19/19 |
| **Tổng** | | | **81/81 xanh, 0 fail** |

Ghi chú: chạy chung 5 file rule trên cùng một cây `package-info` trộn bốn kiểu làm `moiLopThuocMotTang` đỏ (57 test, 4 fail) — đúng thiết kế vì project thật chỉ dùng cây package của một kiểu và chép file rule của kiểu đó (`rules/java-spring/README.md`). Fixture kiểu nào cũng chỉ chép rule của kiểu đó.

## 3. Ca vi phạm — `@Value` trên tham số constructor và `@Data` all-final trong domain

Fixture `aip-p3a-archunit-violation` chỉ có `CrossCuttingArchitectureTest`, thêm hai lớp:

- `com.example.billing.application.InvoiceService` với constructor `public InvoiceService(@Value("${billing.tax-rate}") String taxRate)` (Spring Context ở compile scope).
- `com.example.billing.domain.Invoice` gắn `@Data` với hai field `private final String id; private final long amount;` (không có setter; Lombok sinh getter, `equals`, `hashCode`, `toString`, `canEqual`).

```bash
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit-violation/pom.xml test
# exit 1 — Tests run: 8, Failures: 2, Errors: 0, Skipped: 0
```

| Rule đỏ | Số vi phạm | Bằng chứng |
|---|---|---|
| `lombokGeneratedKhongODomain` | 6 | `canEqual`, `equals`, `getAmount`, `getId`, `hashCode`, `toString` của `Invoice` đều mang `@lombok.Generated` (không có setter nào) |
| `valueChiTrongGoiConfig` | 1 | `Constructor <com.example.billing.application.InvoiceService.<init>(java.lang.String)> có @Value` |

Hai rule đỏ ở trên; sáu rule còn lại trong `CrossCuttingArchitectureTest` (`lombokDataEqualsKhongOEntity`, `environmentChiTrongGoiConfig`, `getenvChiTrongGoiConfig`, `sharedDocLap`, `utilTinhFinalPrivateCtor`, `exceptionPhaiCoKey`) xanh trên cùng fixture. Kết luận: rule `lombokGeneratedKhongODomain` (bắt mọi method mang `lombok.Generated` trong `..domain..`, không chỉ setter) bắt được `@Data` all-final — trường hợp rule setter cũ bỏ sót; nhánh `getConstructors()` + `getParameters()` của `khongDungValue` bắt đúng `@Value` trên tham số constructor.

## Chạy lại cuối — Task 22 (2026-12-30)

Chạy lại toàn bộ fixture trên JDK 21.0.6 / Maven 3.9.9, kết quả không đổi so với các mục trên:

```bash
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit/pom.xml test              # exit 0, 57 test (15/10/13/11/8)
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit-onion/pom.xml test        # exit 0, 23 test (15 + 8)
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit-hexagonal/pom.xml test    # exit 0, 18 test (10 + 8)
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit-cqrs/pom.xml test         # exit 0, 21 test (13 + 8)
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit-clean/pom.xml test        # exit 0, 19 test (11 + 8)
mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-archunit-violation/pom.xml test    # exit 1, 8 test, 2 failure (6 vi phạm lombokGeneratedKhongODomain + 1 vi phạm valueChiTrongGoiConfig)
```

Ghi chú chạy lại: fixture rỗng `aip-p3a-archunit` ban đầu còn sót `package-info.java` cũ nên `moiLopThuocMotTang` đỏ 4 test; xoá hết `package-info.java` trong `src/main` rồi chạy lại mới đạt 57/57. Fixture rỗng từng kiểu và fixture vi phạm không phải sửa gì. Tổng kiểm chứng fixture Java: 57 + 81 = 138 test xanh trên 5 fixture dương, 8 test / 2 failure đúng dự kiến trên fixture âm.

## Giới hạn

- `[Unverified]` Chưa chạy trên project thật nhiều module Maven hay có `package-info` trộn cây của kiểu khác; fixture chỉ mô phỏng một module và cây package đúng template. (Task 22 đã chạy thêm khung Maven nhiều module tối giản ở `research/scaffold-run.md`, không thay fixture một module ở trên.)
- Output console Windows hiển thị câu tiếng Việt trong tên điều kiện ArchUnit bị lỗi mã hoá (ví dụ `kh�ng d�ng @Value`); exit code và tên rule/test vẫn đúng, không ảnh hưởng kết quả.
- `@Data` all-final không sinh setter nên `CleanArchitectureTest.lombokSetterKhongOVongLoi` (chỉ bắt setter) không thay được `lombokGeneratedKhongODomain`; rule chung trong `CrossCuttingArchitectureTest` là chỗ bắt.
