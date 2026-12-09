# Module shared

`shared` giữ phần kỹ thuật thuần mà mọi tầng của một Bounded Context cùng dùng: hằng số, util tĩnh, lớp nền của exception. Module này tuỳ chọn; mặc định của project mới là có `shared`. `backend-init` hiện chưa hỏi việc này.

`shared` là module Maven mới thuộc nhãn N4 của `ARD.md` mục 9: AI không tự tạo khi implement, cần người chốt. `[Inference]` Quyết định của request này: `backend-init` dựng `shared` lúc khởi tạo project (ARD không nêu ngoại lệ này). Rule ArchUnit nằm ở `structure/rules/java-spring/CrossCuttingArchitectureTest.java`; file này không chép lại rule.

Ví dụ trong file biên dịch trong spike Maven (JDK 21, target Java 17, Spring Boot 3.3.4); spike nằm trong repo aip, không đi kèm plugin. `DateUtils.isWeekend` chỉ biên dịch và qua rule, chưa có test gọi. Spike là một module Maven nên chiều phụ thuộc giữa các module chưa được ép bằng Maven, chỉ bằng rule ArchUnit trên gói.

## Java

### Chiều phụ thuộc

- `domain` phụ thuộc `shared`.
- `shared` không phụ thuộc module BC nào và không dùng Spring.
- `api-contract` không phụ thuộc `shared`.

### Được chứa

- Các hằng số kỹ thuật, không mang tên nghiệp vụ.
- Các util tĩnh (xem mục "Util tĩnh").
- `KeyedException`, lớp nền của exception nghiệp vụ, cùng interface `ErrorKey`. `KeyedException` không có constructor nhận chuỗi thông báo, chỉ nhận key và tham số. Enum key cụ thể của BC (`BillingErrorKey`) ở `domain/exception`, không ở `shared`. Luồng dịch key thành câu chữ nằm ở `exceptions-i18n.md`.

### Không được chứa

- Tên aggregate, entity hay value object nghiệp vụ (`Invoice`, `Order`).
- Mọi quy tắc nghiệp vụ.
- Spring (`org.springframework..`) và JPA (`jakarta.persistence..`).
- DTO contract và HTTP client: chỗ của chúng là `api-contract` và `feign-client` (`ARD.md` mục 6, "Cái bẫy lớn nhất").

Rule `sharedDocLap` bắt `shared` phụ thuộc `..domain..`, `..application..`, `..infrastructure..`, `..webapi..`, `..entity..`, `..usecase..`, `..adapter..`, `..framework..`, `org.springframework..` hoặc `jakarta.persistence..`. Spike chạy rule trên hai fixture vi phạm (`ImportsDomain`, `ImportsSpring`), cả hai bị bắt, và trên khung tuân thủ thì xanh. Rule chỉ nhìn phụ thuộc vào tầng BC, Spring và JPA: `shared` import `..contract..` hay `..feign..`, hoặc DTO và HTTP client đặt trong `shared`, không bị bắt, cần review tay. Tên aggregate hay quy tắc nghiệp vụ đặt trong `shared` mà không import gì thì rule không bắt, cần review tay.

### Util tĩnh

Lớp có tên kết thúc `Utils` hoặc `Constants` là `final`, constructor `private`, không giữ trạng thái tĩnh đổi được (không `static` field không `final`, không cache tĩnh).

<!-- block:SHARED-UTIL -->
```java
import java.time.LocalDate;

public final class DateUtils {
  private DateUtils() {}

  public static boolean isWeekend(LocalDate date) {
    return date.getDayOfWeek().getValue() >= 6;
  }
}
```

Rule `utilTinhFinalPrivateCtor` ép hai điều đầu: spike chạy trên `NonFinalUtils` (thiếu `final`) và `PublicCtorUtils` (constructor không `private`), cả hai bị bắt. Rule chọn lớp theo tên, nên lớp tiện ích không đặt tên `Utils`/`Constants` không bị ép. Điều thứ ba (không trạng thái tĩnh đổi được) không có rule, giữ bằng review.

### Lên `common-*`

`common-*` là artifact riêng dùng chung nhiều service (`common-web`, `common-core`); `ARD.md` mục 6 gọi chúng là tuỳ chọn, nhỏ, thuần kỹ thuật, không mang nghiệp vụ. Một lớp ở `shared` của BC chỉ lên `common-*` khi qua đủ phép thử của `ARD.md` mục 6: là tiện ích kỹ thuật không mang nghiệp vụ và không biết quy tắc nghiệp vụ của context nào.

- `[Inference]` Thêm điều kiện: có ít nhất hai service cần đúng lớp đó. Một service dùng thì để ở `shared` của BC; điều kiện này không có trong `ARD.md`.
- `[Inference]` Publish và semver theo `ARD.md` mục 6.1 như `api-contract`: mục đó viết cho contract, áp sang `common-*` là suy ra.
- `ARD.md` mục 6 ("Cái bẫy lớn nhất") nêu triệu chứng của jar dùng chung phình to, gồm việc nâng version buộc các service redeploy cùng lúc. Chưa đủ điều kiện thì giữ lớp ở `shared`, không chép sang service khác.

## Python

Package `shared` sẽ nằm ở đáy contract `layers` của import-linter (quyết định của request này); `[Inference]` mục "Không được chứa" ở trên áp dụng tương tự (không tên nghiệp vụ, không framework); phần exception thuộc `exceptions-i18n.md`. Util là module hàm thuần, không giữ trạng thái module đổi được; Python không có tương đương `final` hay constructor `private`.

Contract `forbidden` `shared-doc-lap` của `rules/python/*.importlinter` đã chạy bằng `lint-imports` 2.13 trên khung tối thiểu (2026-12-09), chưa chạy trên project thật; `[Unverified]` các đoạn mã Python khác của skill chưa chạy.
