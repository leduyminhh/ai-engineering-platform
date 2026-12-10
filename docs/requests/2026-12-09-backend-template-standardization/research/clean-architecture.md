# Nghiên cứu chuẩn Clean Architecture cho template mới (AC9.4)

Ngày đọc: 2026-12-09. Mục đích: template `java-clean` và `python-clean` bám nguồn của Martin, không chỉ đổi tên tầng của Hexagonal.

## Nguồn

| # | Nguồn | Vai trò | Trạng thái đọc |
|---|---|---|---|
| S1 | Robert C. Martin, "The Clean Architecture", https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html | Nguồn chính | Đã đọc toàn văn bằng công cụ web (2026-12-09). Sơ đồ đồng tâm là ảnh nên `[Unverified]` nhãn trong ảnh |
| S2 | Tom Hombergs, "Hexagonal Architecture with Java and Spring", https://reflectoring.io/spring-hexagonal/ (đề ngày 2019-11-03; mã mẫu BuckPal không mở) | Thực hành Java/Spring | Đã đọc toàn văn |
| S3 | Percival và Gregory, "Architecture Patterns with Python", https://www.cosmicpython.com/book/ (đã đọc lời tựa, chương 2 và chương 4; chương 5 (TDD), 6 (Unit of Work), 13 (DI và bootstrap) chưa đọc) | Thực hành Python | Đã đọc các chương nêu |
| S4 | Robert C. Martin, sách "Clean Architecture" (2017), phần Input/Output Boundary, Humble Object, Main component, Plugin | Nguồn gốc các thuật ngữ mà S1 không dùng | `[Unverified]` chưa đọc trong lần này; mọi dòng dựa vào S4 mang nhãn |
| S5 | Baeldung "Clean Architecture with Spring Boot" | Thực hành Java/Spring (dự kiến) | Không đọc được: HTTP 403; không dùng |

## Điều S1 nói và không nói

- Có: bốn vòng Entities, Use Cases, Interface Adapters, Frameworks and Drivers; Dependency Rule ("source code dependencies can only point inwards"); luồng điều khiển đi controller → use case → presenter nhưng phụ thuộc vẫn trỏ vào trong nhờ Dependency Inversion; DTO đi qua ranh giới; số vòng "schematic", có thể nhiều hơn bốn.
- Không có: "Input Boundary", "Output Boundary" (gần nhất là "Use Case Output Port"), ViewModel, Gateway, Main component, Plugin. Template dùng các từ này theo S4 nên chúng là `[Unverified]` cho tới khi đọc sách.
- S2 và S3 đều không nhắc Presenter, ViewModel hay Gateway; S2 gọi là input port/output port, S3 gọi là service layer/repository (cũng là Gateway theo nghĩa thường dùng, `[Inference]`).

## Bảng khái niệm → nguồn → áp vào template

| Khái niệm | Nguồn | Áp vào template ở đâu |
|---|---|---|
| Bốn vòng | S1 | Java: module `<bc>-entity`, `-usecase`, `-adapter`, `-framework`. Python: `src/<bc>/{entity,usecase,adapter,framework}`. Số vòng không cố định theo S1 nên bốn tầng là lựa chọn của template |
| Entities (quy tắc toàn doanh nghiệp) | S1 (quy tắc doanh nghiệp); aggregate, value object là `[Inference]` của template | `entity`: aggregate, value object, domain service thuần; không import Spring, JPA, Jackson. Lombok `@Getter` được dùng, `@Data` bị cấm như các kiến trúc khác |
| Use Cases (quy tắc riêng ứng dụng) | S1; S2 (`SendMoneyService`); S3 (`service_layer`) | `usecase`: interactor, Input Boundary, Output Boundary, Gateway interface, Command/Query. Không import `adapter`, `framework` |
| Dependency Rule | S1 | ArchUnit `CleanArchitectureTest` (`framework` phụ thuộc `adapter`, `adapter` phụ thuộc `usecase`, `usecase` phụ thuộc `entity`; không có chiều ngược); Python `clean.importlinter` kiểu `layers` cùng thứ tự |
| Input Boundary | S2 (input port, `SendMoneyUseCase`); tên "Input Boundary" theo S4 `[Unverified]` | Interface ở `usecase.port.in`; controller trong `adapter` gọi nó, không gọi interactor trực tiếp |
| Output Boundary / Use Case Output Port | S1 (tên "Use Case Output Port"); tên "Output Boundary" theo S4 `[Unverified]` | Interface ở `usecase.port.out`; Presenter implement. Template chọn tên **Output Boundary**, ghi tên S1 trong chú thích |
| Presenter | S1 (nằm ở Interface Adapters, implement port của use case) | `adapter.in.presenter`: nhận Output Data, dựng ViewModel; use case không biết định dạng HTTP |
| ViewModel | S4 `[Unverified]`; S1 chỉ nói dữ liệu đi qua ranh giới là cấu trúc dữ liệu đơn giản (DTO) | `adapter.in.web.view`: record trả cho controller; không chứa logic |
| Gateway | S4 `[Unverified]`; S2 gọi là output port (`LoadAccountPort`, `UpdateAccountStatePort`); S3 là `AbstractRepository` | Interface ở `usecase.port.out`, adapter persistence implement ở `adapter.out.persistence`; tên lớp `<X>Gateway` (Hexagonal/CQRS dùng `<X>Port`) |
| Interface Adapters (chuyển đổi dữ liệu) | S1; S2 (`AccountMapper` giữa domain và entity JPA); S3 (ORM import model, không ngược lại) | `adapter`: controller, presenter, persistence adapter, mapper. Bộ rule mapper như ba kiến trúc hiện có: MapStruct (J1/J2) hoặc mapper viết tay (P1) |
| Frameworks and Drivers | S1 | `framework` (Java: `<bc>-framework` giữ cấu hình Spring, `@ConfigurationProperties`, bean wiring; Python: `framework/` giữ cấu hình, kết nối DB, app factory) |
| Main component / composition root | S4 `[Unverified]`; S3 chương 4 không có composition root riêng, hẹn ở chương 13 | `<bc>-bootstrap` (Java) và `main.py` (Python): chỉ lắp ráp, `application.yml`; template giữ mô hình đã có của ba kiến trúc kia |
| Plugin (DB, web là chi tiết) | S4 `[Unverified]`; S1 nói database và web là chi tiết ở vòng ngoài | Persistence và web nằm ở `adapter` + `framework`, thay được mà không sửa `entity` và `usecase` |
| DTO qua ranh giới | S1 | `usecase` có Command/Query và Output Data riêng; không dùng entity JPA hay request body của web làm kiểu của `usecase` |
| Phụ thuộc cấm đi ra ngoài | S1 (diễn đạt lại): tên hàm, lớp, biến khai ở vòng ngoài không được xuất hiện trong mã vòng trong | ArchUnit chặn `entity`/`usecase` import `jakarta.persistence`, `org.springframework..`; rule Lombok riêng cho `..entity..` (xem Spike B) |

## Điểm template lệch nguồn và lý do

1. **Một module `adapter` chứa cả web lẫn persistence** (quyết định builder check của design). S1 chỉ có một vòng Interface Adapters nên một module bám S1 sát hơn; S2 tách hai adapter nhưng bài không nói là hai module hay hai package (`[Unverified]`), S3 tách `adapters/` và `entrypoints/` theo kiểu driven/driving. Hệ quả: ranh giới web ↮ persistence trong cùng module không còn do Maven ép; ArchUnit ép `adapter.in.web` không import `adapter.out.persistence`.
2. **Tên "Output Boundary"** thay vì "Use Case Output Port" của S1. Lý do: tên này quen thuộc theo S4; chấp nhận rủi ro `[Unverified]` và ghi tên S1 trong template để người đọc đối chiếu.
3. **Gateway thay cho Port** ở tên lớp, khác hai template Hexagonal. Lý do: giữ hai bộ từ vựng tách nhau để `structure-tool` và người đọc nhận ra kiểu kiến trúc qua tên lớp; không nguồn đã đọc nào quy định.
4. **`@Valid` và `@ConfigurationProperties` ở `adapter`/`framework`, không ở `entity`/`usecase`**; S2 đặt validate trong constructor của Command (`validateSelf()` với `@NotNull`) ở tầng use case. Template giữ validate đầu vào ở `adapter` (Bean Validation trên request) cộng bất biến trong `entity`, vì `usecase` không được import `jakarta.validation` trong rule của template.
5. **Python không có Presenter/ViewModel**: S3 chương 4 để Flask tự dựng response, service trả giá trị thường; template `python-clean` vẫn thêm Output Boundary dạng `Protocol` (PEP 544, S3 chương 2 nêu như lựa chọn) vì AC9.2 đòi cây bốn tầng giống Java.

## Việc chưa kiểm chứng

- `[Unverified]` các thuật ngữ Input/Output Boundary, ViewModel, Gateway, Main, Plugin theo S4 (chưa đọc sách).
- `[Unverified]` nhãn trong sơ đồ bốn vòng của S1 (ảnh).
- `[Unverified]` mã mẫu BuckPal (S2) tổ chức package thế nào.
- Chưa đọc S3 chương 5 (TDD), 6 (Unit of Work), 13 (DI và bootstrap); `python-clean` có thể cần chỉnh khi đọc.
