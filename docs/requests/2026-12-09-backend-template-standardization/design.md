# Thiết kế: Chuẩn hoá bộ template kiến trúc backend (Java/Spring, Python)
- Ngày: 2026-12-09
- Trạng thái: approved — người dùng duyệt G1 ngày 2026-12-09 (builder check đã xử lý); nhánh `claude/be-placement-gate-b3d69d` đã merge vào master (`e7191072`, backend 1.20.3) và master đã gộp vào nhánh này; code xong 2026-12-10 (backend 1.21.1), chờ G3
- Requirement: không có

## Vấn đề và lý do
Mười yêu cầu của người dùng (giữ ý nguyên văn, đánh số theo thứ tự người dùng nêu):

1. Bổ sung template mapping dùng MapStruct với Spring Boot; class mapper với Java thuần.
2. Chuẩn hoá folder đặt theo từng structure.
3. Dùng các annotation `@lombok` nếu dùng Spring Boot.
4. Làm rõ cơ chế chia sẻ code static.
5. Module Feign contract.
6. Cơ chế đặt test cho mỗi structure.
7. Chuẩn hoá file cấu hình: env → properties → JavaClass; app chỉ gọi JavaClass cấu hình, không gọi trực tiếp properties hoặc env.
8. Chuẩn hoá luồng throw exception: message luôn hiển thị theo key language, mặc định `vi`.
9. Bổ sung clean architecture riêng cho Spring và Python.
10. Tách `java-hexagonal-clean-cqrs.template.md` thành `java-hexagonal-cqrs.template.md` (và nghĩ phần clean đi vào template clean riêng ở mục 9).

Hiện trạng đọc từ code (2026-12-09, master `f6e36ff8`):

| Mục | Hiện có | Khoảng trống |
|---|---|---|
| 1 | Cây Java có `InvoiceEntityMapper`/`InvoiceDtoMapper` (MapStruct) và "Quy tắc mapper" (`ARD.md:161-164`); Python dùng module hàm `mapper.py` | Không có khuôn mã nào cho MapStruct hay class mapper Java thuần; chỉ có lời mô tả |
| 2 | Mỗi template có cây riêng; `ARD.md:155-159` chỉ chuẩn hoá thư mục persistence | Không có bảng "loại file → thư mục" chung; Onion để web trong `infrastructure/in/web`, Hexagonal/CQRS ở `webapi` |
| 3 | `lombok` chỉ xuất hiện ở overlay eGov (`java-hexagonal-ddd.template.md:213,226-230`) | Bản generic không nói; không có chính sách theo tầng, không có rule |
| 4 | `common-web`/`common-core` tuỳ chọn ở mức nhiều service (`ARD.md:187-188`) | Trong một Bounded Context không có chỗ đặt hằng số, util tĩnh, base exception |
| 5 | `<bc>-api-contract` chứa DTO + `@HttpExchange`; ghi chú Feign bảo trì (`ARD.md:205`); `PaymentClient` ở `infrastructure/out/payment` | Không có module Feign để provider publish cho consumer |
| 6 | Cây có `src/test/...` rải rác; bảng test chung (`ARD.md:69-73`) | Không có bảng "loại test → module/thư mục → hậu tố → lệnh chạy" cho từng structure |
| 7 | Chỉ nhắc `application.yml` ở `bootstrap` | Không có quy ước lớp `*Properties`, không rule chặn `@Value`/`Environment`/`System.getenv` |
| 8 | Có `exception/InvoiceNotDraftException.java` và `ApiExceptionHandler` | Không có key ngôn ngữ, không bundle message, không locale mặc định |
| 9, 10 | `hexagonal-clean-cqrs` là Hexagonal (port/adapter, 6 module) cộng CQRS; chữ "clean" chỉ là cách gọi tên (`ARD.md:92-99` "cùng một class, ba tên gọi"; `ARD.md:110` ánh xạ Clean về `<stack>-hexagonal-ddd`) | Không có template theo bốn vòng Entities / Use Cases / Interface Adapters / Frameworks & Drivers |

Thêm hai điều ràng buộc cách làm:
- Nhánh `claude/be-placement-gate-b3d69d` (request `2026-12-09-backend-placement-gate`, đã merge vào master `e7191072`) đã sửa ba file ArchUnit, ba file `.importlinter`, `structure-tool.mjs` (thêm `check-placement`), `ARD.md` mục 5 và mục 9, hai template Java và `plugins/backend/.manifest.json`. Nó định nghĩa mapper là J1 (MapStruct), J2 (class viết tay), P1 (module hàm Python) và kiểu biên. Request này **dựa vào** các định nghĩa đó, không định nghĩa lại.
- Mâu thuẫn tài liệu còn lại từ request trước: `ARD.md` mục 8 viết rằng `backend-init` sinh example chạy được, còn `backend-init/SKILL.md:14-16,58-65,77,82` chỉ dựng khung và cấm code nghiệp vụ.

## Quyết định đã chốt
Người dùng trả lời thẻ làm rõ ngày 2026-12-09:
- **Mục 4 (static):** module kỹ thuật dùng chung `<bc>-shared` (Java) / package `shared` (Python), không nghiệp vụ.
- **Mục 5 (Feign):** module riêng `<bc>-feign-client` do provider publish; `<bc>-api-contract` giữ DTO + `@HttpExchange`, không kéo Feign.
- **Phạm vi:** cả Java và Python (Lombok và Feign chỉ Java); viết design và plan; `be-placement-gate` đã merge nên plan chạy được ngay sau khi duyệt.
- **Mục 9–10 (G1):** tách `java-clean` và `python-clean` thành template riêng, kèm yêu cầu "research chuẩn Clean Architecture rồi tạo template mới": nội dung template bám nguồn chuẩn (Martin), không chỉ đổi tên tầng của Hexagonal; thêm AC9.4 và task research trước khi viết template.
- **Câu mở 2 (G1):** `backend-init` thêm `shared` mặc định, hỏi `feign-client`.
- **Câu mở 3 (G1):** sửa `ARD.md` mục 8 theo hành vi của skill (D9).
- **Câu mở 4–5 (G1, áp đề xuất):** giữ `check-tests` làm task cuối cắt được; ghi overlay eGov dùng base exception của platform là giả định cần xác nhận.

### Quyết định của agent (sửa khi duyệt)
- **D1. Hai phần khác nhau ở từ vựng và tầng, giống nhau ở Dependency Rule.** Theo `ARD.md:90` cả hai cùng "phụ thuộc chỉ trỏ vào trong, domain không biết hạ tầng". `hexagonal-clean-cqrs` hiện tại là Hexagonal + CQRS (port in/out, adapter, `CommandHandler`/`QueryHandler`). Clean riêng khác ở: bốn vòng `entity` / `usecase` / `adapter` / `framework`; use case có Input Boundary và Output Boundary (Presenter dựng ViewModel); gateway khai báo ở vòng use case; controller, presenter và gateway nằm chung vòng Interface Adapters. `[Inference]` khác biệt chủ yếu là tên tầng, nơi đặt presenter và cách khai báo ranh giới, không phải luật phụ thuộc. Đề xuất: giữ hai template tách nhau vì người dùng muốn "template clean riêng"; nếu thấy khác biệt quá mỏng thì quay về phương án "chỉ đổi tên, Clean thành một mục trong `ARD.md`" (xem câu mở 1).
- **D2. Tên mới.** `hexagonal-clean-cqrs` → `hexagonal-cqrs`; thêm `clean`. `structure-tool` vẫn nhận `hexagonal-clean-cqrs` và in cảnh báo "đã đổi tên thành hexagonal-cqrs" để `project-knowledge/structure.json` đã ghi không vỡ. File rule `CqrsArchitectureTest`/`cqrs.importlinter` giữ tên (đã trung lập); thêm `CleanArchitectureTest`/`clean.importlinter`.
- **D3. Nội dung chung viết một lần** trong thư mục mới `plugins/backend/templates/architecture/cross-cutting/` (cùng cấp với template, đi theo `sharedAssets: templates/architecture`), mỗi chủ đề một file có phần Java và phần Python. Mỗi template kiến trúc chỉ thêm mục ngắn "Quy ước chung áp vào cây này" nêu chỗ đặt riêng của kiến trúc đó và trỏ file chung. `ARD.md` thêm đúng một mục trỏ tới thư mục, tránh xung đột với `be-placement-gate` đang sửa mục 5.
- **D4. Rule chung viết một lần:** Java thêm `CrossCuttingArchitectureTest.java` dùng cho cả bốn kiến trúc (Lombok, config, exception, shared); Python thêm hai contract vào từng `.importlinter` (import-linter chỉ một file cấu hình mỗi project, không ghép được hai file).
- **D5. Cấu hình (mục 7).** Chuỗi: biến môi trường → `application.yml` (`${ENV_NAME:giá-trị-mặc-định}`) → lớp `*Properties` (`@ConfigurationProperties`, `@Validated`, record). Lõi (`domain`, `application`, `entity`, `usecase`) không đọc cấu hình: nhận giá trị qua constructor, `BeanConfig` ở `bootstrap` dựng từ `*Properties`. Adapter dùng `*Properties` đặt ở `infrastructure/config`, web ở `webapi/config`. Tiền tố property là `app.<nhóm>.<khoá>` (kebab) để khớp quy ước của `backend-migrate-vault-consul` (`classification-heuristic.md:53`). Python: `pydantic-settings` `BaseSettings` ở `infrastructure/config/settings.py`, tiêm qua DI.
- **D6. Exception (mục 8).** Mọi exception mang một key (`billing.invoice.not-draft`) và tham số, không mang câu chữ người đọc. Lớp nền `KeyedException` ở `shared`; enum key theo BC ở `domain/exception`. Bundle `i18n/messages_vi.properties` (mặc định) và `messages_en.properties` đặt trong module web (`webapi`; Onion: `infrastructure`). `AcceptHeaderLocaleResolver` mặc định `vi`, `spring.messages.fallback-to-system-locale=false`. `ApiExceptionHandler` là nơi duy nhất gọi `MessageSource`. Test chống thiếu key: mọi key khai trong enum có mặt trong `messages_vi`. Python: `DomainError(key, **params)`, catalog `vi.json`/`en.json`, handler FastAPI đọc `Accept-Language`, mặc định `vi`.
- **D7. Lombok (mục 3), chỉ Java + Spring Boot.** Phụ thuộc `lombok` scope `provided` ở mọi module (không kéo vào runtime của lõi, pom lõi vẫn không có Spring/JPA). Cho phép theo tầng; cấm `@Data` và `@Setter` ở `domain`, cấm `@Data` và `@EqualsAndHashCode` ở entity JPA (`[Inference]` kiến thức chung về equals/hashCode với Hibernate, chưa kiểm trong repo). `lombok.config` ở gốc. Thứ tự annotation processor: Lombok trước MapStruct, thêm `lombok-mapstruct-binding`.
- **D8. Test (mục 6).** Bảng "loại test → module và thư mục → hậu tố → lệnh" cho từng kiến trúc ở `cross-cutting/test-layout.md`: `*Test` (surefire) cho unit, `*IT` (failsafe) cho integration, web slice ở module web, test kiến trúc ở `bootstrap`; Python `tests/unit`, `tests/integration` phản chiếu `src/<bc>/` và marker pytest `unit|integration`. `backend-init` bước 2b dựng thư mục test và cấu hình surefire/failsafe/pytest theo bảng. Lệnh kiểm vị trí test (`check-tests`) là phần cắt được (AC6.4).
- **D9. Mâu thuẫn `ARD.md` mục 8.** Viết lại mục 8 theo đúng hành vi của skill: `backend-init` dựng khung (thư mục, pom/pyproject, rule, thư mục test, và hạ tầng kỹ thuật không nghiệp vụ: `lombok.config`, `application.yml` mẫu, lớp nền exception, bundle `messages_vi`, `MessageSource`). Example use case xuyên tầng chuyển thành việc của lượt `backend-implement` đầu tiên. Sửa `principles.md` mục "Khởi tạo & migration" cho khớp.
- **D10. Module mới của Java là tuỳ chọn.** Cây template vẽ `<bc>-shared` và `<bc>-feign-client` kèm nhãn "tuỳ chọn"; `backend-init` hỏi một dòng, mặc định có `shared`, không `feign-client` (chỉ thêm khi BC publish API cho service khác). Hexagonal và CQRS: 6 → 8 module khi có cả hai; Onion 5 → 7; Clean: 4 vòng + `bootstrap` + `api-contract`, `shared`, `feign-client`.

## Hướng đã xét
| Hướng | Nội dung | Đánh đổi |
|---|---|---|
| **A (khuyến nghị)** | Thư mục `cross-cutting/` một nguồn cho chủ đề chung, mỗi template chỉ nêu chỗ đặt riêng; rule chung một file | Ít chép lặp (8 template × 7 chủ đề = 56 đoạn nếu chép); phải giữ cây từng template khớp bảng thư mục chung |
| B | Chép từng chủ đề vào cả 8 template | Mỗi template đọc một mình đủ; lệch nhau sau vài request, khó sửa |
| C | Chỉ viết văn xuôi vào `ARD.md` | Một file, nhưng `ARD.md` đã 317 dòng và `be-placement-gate` đang sửa mục 5; skill phải nạp nguyên file |

Chọn A (D3).

## Tiêu chí chấp nhận

### 1. Mapping (mục 1)
- [ ] **AC1.1** — Given `cross-cutting/mapping.md`, When đọc, Then có đúng ba khuôn: J1 (interface `@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)`), J2 (class Java thuần, `final`, không `import org.springframework` và không `import org.mapstruct`, dùng cho ACL và `RowMapper`), P1 (module Python hàm thuần); mỗi khuôn ≤ 30 dòng mã (đếm dòng không rỗng trong khối mã, kể cả `import`) và nêu "dùng khi". Đo bằng test nội dung đọc từng khối mã theo nhãn J1/J2/P1.
- [ ] **AC1.2** — Given khuôn J1 và J2, When biên dịch trong project Maven tạm (JDK 21, Maven 3.9.9, Lombok + MapStruct) kèm một test JUnit mỗi khuôn, Then `mvn -q test` exit 0 và số test ≥ 2 (đọc dòng `Tests run:` ở `target/surefire-reports`). Project tạm được lưu trong request tại `research/spike-java/` (pom, fixture đúng, fixture vi phạm, `run.md` ghi lệnh chạy từng fixture và kết quả mong đợi: đúng exit 0, vi phạm exit khác 0) để chạy lại được; "đạt" là exit code và số test khớp `run.md`, ghi kết quả từng lần vào `research/spike-java.md`. Không vào `npm test` vì cần tải dependency; Python P1 chạy `python -m py_compile` nếu máy có Python, không thì ghi `not_run` kèm lý do.

### 2. Folder theo structure (mục 2)
- [ ] **AC2.1** — Given `cross-cutting/README.md`, When đọc, Then có bảng "loại file → thư mục" với ≥ 16 hàng (aggregate, value object, domain exception, use case/handler, port vào, port ra, controller, request DTO, response DTO, mapper, entity JPA, adapter persistence, client ra ngoài, lớp `*Properties`, bundle message, util dùng chung) và đúng 8 cột đường dẫn (`onion-ddd`, `hexagonal-ddd`, `hexagonal-cqrs`, `clean`, mỗi kiến trúc một cột Java và một cột Python; ô không áp dụng ghi `—`). Đo bằng test nội dung: đếm hàng (≥ 16) và số cột (= 1 cột tên + 8).
- [ ] **AC2.2** — Given bảng ở AC2.1 và tám template, When test nội dung so khớp, Then mọi đường dẫn trong ô của bảng (so theo đoạn thư mục nguyên vẹn, không theo chuỗi con; vd `infrastructure/config`) xuất hiện trong khối cây thư mục của template ở cột tương ứng, và ngược lại mọi thư mục `config`, `mapper`, `exception`, `i18n` của cây template có hàng trong bảng. Đo bằng test nội dung; thất bại thì in từng cặp lệch.

### 3. Lombok (mục 3)
- [ ] **AC3.1** — Given `cross-cutting/lombok.md`, When đọc, Then có bảng annotation cho phép/cấm theo tầng (`domain`, `application`, `webapi`, `infrastructure`, `bootstrap`, `api-contract`), nội dung `lombok.config`, đoạn pom (scope `provided`, `lombok-mapstruct-binding`, thứ tự processor); nêu rõ chỉ áp khi dùng Spring Boot. Đo bằng test nội dung đọc từng hạng mục.
- [ ] **AC3.2** — Given `CrossCuttingArchitectureTest.java`, When chạy trên fixture tạm có `@Data` ở một aggregate trong `..domain..` và `@Data` ở một entity JPA, Then test đỏ và nêu hai lớp; trên khung tuân thủ Then xanh. Đo bằng chạy tay `mvn -q test` trên hai fixture, ghi vào `research/spike-java.md`. `[Unverified]` tới khi chạy.

### 4. Chia sẻ code static (mục 4)
- [ ] **AC4.1** — Given bốn template Java, When đọc cây và bảng "Chiều phụ thuộc", Then có `<bc>-shared` (nhãn tuỳ chọn), `domain` phụ thuộc `shared`, `shared` không phụ thuộc module BC nào và không Spring, `api-contract` **không** phụ thuộc `shared`. Python: package `shared` ở đáy contract `layers`. Đo bằng test nội dung (grep dòng bảng).
- [ ] **AC4.2** — Given `cross-cutting/shared-module.md`, When đọc, Then nêu: được chứa (hằng số, util tĩnh, `KeyedException`), không được chứa (tên aggregate, quy tắc nghiệp vụ, Spring), quy ước util tĩnh (`final`, constructor `private`, không trạng thái tĩnh thay đổi được), và điều kiện lên `common-*` liên-service (`ARD.md` mục 6). Đo bằng đọc.
- [ ] **AC4.3** — Given `CrossCuttingArchitectureTest.java`, When chạy trên fixture có `shared` import `..domain..` hoặc `org.springframework..`, Then đỏ; lớp tên kết thúc `Utils`/`Constants` có constructor không `private` hoặc không `final` thì đỏ. Đo như AC3.2. Python: contract `forbidden` trong `.importlinter`, `not_run` nếu không có Python.

### 5. Module Feign contract (mục 5)
- [ ] **AC5.1** — Given bốn template Java, When đọc, Then có `<bc>-feign-client` (nhãn tuỳ chọn) chỉ phụ thuộc `api-contract` và `spring-cloud-starter-openfeign`; không phụ thuộc `domain`, `application`, `infrastructure`, `shared`; consumer khai nó chỉ ở `infrastructure` của mình. Đo bằng test nội dung.
- [ ] **AC5.2** — Given `cross-cutting/feign-contract.md`, When đọc, Then có: cấu trúc module, toạ độ và semver theo `ARD.md` mục 6.1, cách consumer bật (`@EnableFeignClients` chỉ ở consumer), base-url/timeout đọc từ `*Properties` (mục 7), `ErrorDecoder` dịch lỗi HTTP thành exception có key (mục 8), và so sánh một dòng với `HttpServiceProxyFactory`. `ARD.md` mục 6.2 bước 3 nêu cả hai cách. Đo bằng đọc.
- [ ] **AC5.3** — Given khuôn `@FeignClient` dùng DTO của `api-contract`, When biên dịch trong project tạm cùng một test `@FeignTest`-tương-đương không cần mạng (WireMock hoặc `MockRestServiceServer`), Then `mvn -q test` exit 0; test chạy với server giả trên localhost (WireMock hoặc `MockWebServer`, builder chọn), không gọi mạng ngoài. Interface `@FeignClient` luôn khai riêng trong `<bc>-feign-client` (không phụ thuộc kết quả spike); spike chỉ trả lời `[Unverified]` rằng Spring Cloud OpenFeign có dùng lại được interface `@HttpExchange` của `api-contract` hay không, và kết quả ghi vào `feign-contract.md`, không đổi AC5.1. Python: ghi "không áp dụng" kèm lý do (không có Feign), không thêm package client.

### 6. Test theo structure (mục 6)
- [ ] **AC6.1** — Given `cross-cutting/test-layout.md`, When đọc, Then có bảng cho từng kiến trúc × stack với cột loại test (unit lõi, use case mock port, adapter persistence, adapter client ra, web slice, kiến trúc, context toàn app), module và thư mục, hậu tố (`*Test`, `*IT`), lệnh chạy riêng từng loại. Đo bằng test nội dung đếm hàng/cột.
- [ ] **AC6.2** — Given khung `backend-init`, When dựng xong, Then mỗi module Java có `src/test/java/<package>/` (kèm `.gitkeep`), pom có surefire (`*Test`) và failsafe (`*IT`); Python có `tests/unit/`, `tests/integration/` và marker `unit`, `integration` trong cấu hình pytest với `--strict-markers`. Đo bằng thử tay trên project Java rỗng; Python `not_run` nếu không có Python.
- [ ] **AC6.3** — Given `backend-implement` và `backend-testing`, When đọc `SKILL.md` và references, Then cả hai trỏ tới `cross-cutting/test-layout.md` để chọn chỗ đặt test và không chép bảng. Đo bằng `grep -c "test-layout.md"` ≥ 1 ở mỗi skill và `grep -c "^| Loại test |"` (dòng tiêu đề bảng của `test-layout.md`; neo đầu dòng vì `test-strategy.md` có bảng khác chứa cụm này) in 0 ở mọi file dưới `plugins/backend/skills/`.
- [ ] **AC6.4** — (phần cắt được) Given `node structure/structure-tool.mjs check-tests <structure.json> --root <dir>`, When một file `*IT.java` nằm trong `domain`/`application`/`entity`/`usecase`, hoặc một file test nằm dưới gói không có trong `structure.json`, Then exit 1 và in từng file; khung đúng exit 0. Đo bằng test đơn vị ba fixture trong `test/structure-arch.test.mjs`.

### 7. Cấu hình (mục 7)
- [ ] **AC7.1** — Given `cross-cutting/configuration.md`, When đọc, Then mô tả chuỗi env → properties → JavaClass với khuôn mã `*Properties` (record, `@Validated`), đoạn `application.yml` mẫu dùng `${ENV_NAME:…}`, chỗ đặt theo từng kiến trúc, `.env.example`, và phần Python `BaseSettings`. Đo bằng test nội dung theo nhãn.
- [ ] **AC7.2** — Given `CrossCuttingArchitectureTest.java`, When chạy trên fixture có `@Value`, `Environment` hoặc `System.getenv` ở lớp nằm ngoài mọi gói có đoạn tên `config` (mẫu `..config..`, áp cho `infrastructure.config`, `webapi.config`, `bootstrap.config` và `adapter.config`/`framework.config` của Clean), Then đỏ và nêu lớp; trên khung tuân thủ Then xanh. Đo như AC3.2.
- [ ] **AC7.3** — Given Python, When chạy contract `forbidden` (`pydantic_settings`, `dotenv` chỉ được import ở `infrastructure.config` (Clean: `adapter`/`framework` config); đã chạy thật ở `research/spike-python/run.md`) trên fixture, Then exit khác 0 khi vi phạm. `os.environ`/`os.getenv` không bắt được bằng import-linter: `configuration.md` ghi lệnh `grep -rnE "os\.(environ|getenv)" src --include=*.py` trừ thư mục `config` phải rỗng, và ghi giới hạn đó. Đo bằng đọc và bằng lần chạy `lint-imports` trên fixture (Python 3.13.14, import-linter 2.13).
- [ ] **AC7.4** — Given `backend-implement/references/checklist.md`, When đọc dòng "KHÔNG externalize config/secret", Then dòng này nêu rõ chỉ cấm chuyển cấu hình sang Consul/Vault (việc của `backend-migrate-vault-consul`), không cấm lớp `*Properties`; checklist thêm dòng "cấu hình chỉ qua lớp `*Properties`/`Settings`". Đo bằng đọc.

### 8. Exception theo key ngôn ngữ (mục 8)
- [ ] **AC8.1** — Given `cross-cutting/exceptions-i18n.md`, When đọc, Then mô tả luồng ném → bắt → dịch, quy tắc đặt key (`<bc>.<aggregate>.<lý-do>`, kebab), khuôn `KeyedException`, enum key, `ApiExceptionHandler`, `messages_vi.properties`/`messages_en.properties`, cấu hình locale mặc định `vi`, dạng body lỗi `{code, message, traceId}`, và phần Python tương ứng. Đo bằng test nội dung theo nhãn.
- [ ] **AC8.2** — Given project tạm Spring Boot có handler theo khuôn, When gọi một endpoint ném exception với key có trong cả hai bundle, Then `Accept-Language` vắng cho `message` tiếng Việt, `en` cho tiếng Anh, `fr` (không có bundle) cho tiếng Việt, và status lấy từ loại exception. Đo bằng test MockMvc trong project tạm, ghi vào `research/spike-java.md`. `[Unverified]` tới khi chạy.
- [ ] **AC8.3** — Given test chống thiếu key (mẫu trong `exceptions-i18n.md`), When thêm một giá trị enum không có trong `messages_vi.properties`, Then test đỏ và nêu key thiếu. Đo bằng chạy tay trên project tạm; Python: cùng test với `vi.json`, `not_run` nếu không có Python.
- [ ] **AC8.4** — Given `CrossCuttingArchitectureTest.java`, When chạy trên fixture có một lớp `RuntimeException` trong gói BC không kế thừa `KeyedException`, Then đỏ. Đo như AC3.2.

### 9. Clean riêng (mục 9)
- [ ] **AC9.1** — Given `java-clean.template.md` và `python-clean.template.md`, When đọc, Then mỗi file có đủ các H2 như template cùng bộ (`Summary`, `Context`, `Problem`, `Solution`, `Architecture`, `Implementation`, `Standards`, `Best Practices`, `Anti-patterns`, `Examples`, `Checklist`, `References`, `Related`), nêu bốn vòng `entity`/`usecase`/`adapter`/`framework`, Input/Output Boundary và Presenter, bảng "Clean khác Hexagonal ở đâu" ≤ 10 dòng, và mục "Quy ước chung áp vào cây này" (D3). Đo bằng test nội dung đếm H2 và tìm các từ khoá.
- [ ] **AC9.2** — Given `CleanArchitectureTest.java` và `clean.importlinter`, When chạy `mvn test` trên khung Clean rỗng, Then exit 0 và `target/surefire-reports` báo ≥ 3 test (rule rỗng vẫn tính là test chạy nhờ `allowEmptyShould(true)`); khả năng bắt lỗi chứng minh bằng ba fixture vi phạm trong `research/spike-java/` (`entity` import `usecase`, `usecase` import `adapter`, controller import gateway implementation), mỗi fixture exit khác 0 và nêu đúng lớp vi phạm; Python `not_run` nếu không có Python.
- [ ] **AC9.3** — Given `structure-tool check-structure`, When `arch` là `clean` hoặc `hexagonal-cqrs`, Then exit 0 với khung đúng; thiếu một trong bốn tầng gốc `entity`/`usecase`/`adapter`/`framework` của `clean` chỉ cảnh báo; `arch` là `hexagonal-clean-cqrs` exit 0 kèm cảnh báo đổi tên. Đo bằng ca mới trong `test/structure-arch.test.mjs`.

- [ ] **AC9.4** — Given yêu cầu "research chuẩn Clean Architecture", When task research xong, Then `research/clean-architecture.md` (≤ 120 dòng) liệt kê ≥ 3 nguồn có URL hoặc tên sách/chương đã đọc (nguồn chính của Martin, ít nhất một tài liệu Java/Spring và một Python thực hành), mỗi khái niệm dùng trong template (bốn vòng, Dependency Rule, Input/Output Boundary, Presenter, ViewModel, Gateway, Main/Plugin) có một dòng "nguồn → áp vào template ở đâu", phần nào không tìm được nguồn gắn `[Inference]` hoặc `[Unverified]`, và hai template trích đúng thuật ngữ trong file này. Đo bằng test nội dung: file tồn tại, đủ ≥ 3 dòng nguồn, mỗi thuật ngữ trên xuất hiện ở cả `java-clean.template.md` và `python-clean.template.md` hoặc được ghi lý do vắng.

### 10. Tách và đổi tên (mục 10)
- [ ] **AC10.1** — Given hai template cũ, When đổi tên bằng `git mv`, Then `java-hexagonal-cqrs.template.md` và `python-hexagonal-cqrs.template.md` tồn tại, hai file cũ không còn, lịch sử giữ qua `git log --follow`. Đo bằng `git log --follow --oneline -1 -- plugins/backend/templates/architecture/java-hexagonal-cqrs.template.md` in ≥ 1 commit cũ.
- [ ] **AC10.2** — Given toàn repo (trừ `docs/requests/` lịch sử và `build/`), When `grep -rn "hexagonal-clean-cqrs" . --exclude-dir=docs --exclude-dir=build --exclude-dir=node_modules --exclude-dir=.git`, Then chỉ còn dòng ở `structure-tool.mjs`, `structure-schema.md` và `test/structure-arch.test.mjs` (alias D2); `grep -rn "clean-cqrs.template.md"` cùng phạm vi in 0.
- [ ] **AC10.3** — Given `ARD.md`, `architecture-guide.html`, các `SKILL.md` và reference của `backend-*`, When đọc, Then mọi chỗ gọi kiểu cũ dùng `hexagonal-cqrs`; bảng chọn kiến trúc ở `ARD.md` mục 4 có thêm hàng Clean trỏ `<stack>-clean`; `backend-migrate-architecture` liệt kê `clean` trong các kiến trúc đích; `description` của skill này vẫn ≤ 500 ký tự.

### 11. Tài liệu và ràng buộc repo
- [ ] **AC11.1** — Given `ARD.md` mục 8 và `principles.md` mục "Khởi tạo & migration", When đọc, Then cùng nói `backend-init` dựng khung và hạ tầng kỹ thuật không nghiệp vụ, example use case thuộc `backend-implement`, và khớp `backend-init/SKILL.md`. Đo bằng đọc ba file.
- [ ] **AC11.2** — Given `backend-init`, `backend-implement`, `backend-migrate-architecture`, `backend-testing`, `backend-code-review`, `backend-api-contract`, When đọc, Then mỗi skill trỏ tới đúng file `cross-cutting/*` liên quan (không chép nội dung); `backend-code-review` thêm hạng mục soát config qua `*Properties`, exception có key, util tĩnh ở `shared`. Đo bằng `grep -c "cross-cutting/"` ≥ 1 mỗi skill, và test nội dung kiểm không file nào dưới `plugins/backend/skills/` chứa dòng tiêu đề bảng của `cross-cutting/*` (chống chép lặp).
- [ ] **AC11.3** — Given nội dung chiếu đổi, When hoàn tất, Then `plugins/backend/.manifest.json` bump lên minor kế tiếp so với bản đang có trên master lúc code (hiện 1.20.3 sau khi `be-placement-gate` merge, nên tối thiểu 1.21.0; đọc lại trước khi bump), `node cli/lib/versions.mjs --lock` đã chạy, `node test/validate.mjs --only versions` exit 0.
- [ ] **AC11.4** — Given `node scripts/routing-score.mjs`, When chạy sau khi sửa `description` của `backend-migrate-architecture`, Then điểm không dưới ngưỡng `test/routing/rank1.lock.json` (sau request: 83% positive, 95% negative, cả hai đúng ngưỡng, không còn biên); tuyệt đối không chạy `--lock`. Chạy `routing-score.mjs` trước và sau khi thêm positive "áp clean architecture" vào `test/routing/backend-migrate-architecture.json`; điểm tụt dưới ngưỡng thì bỏ positive đó (ưu tiên giữ ngưỡng). `description` ≤ 500 ký tự là ngưỡng riêng đã dùng ở request trước (sau request: 429), chặt hơn trần 1024 của repo.
- [ ] **AC11.5** — Given thay đổi hoàn tất, When chạy từng suite của `npm test`, Then mọi suite exit 0, ngoại trừ ca `P4e AC1.3` của `validate` (`aip-gate.json` cục bộ). Baseline trên master `f6e36ff8` (2026-12-09): `validate` 12161 pass, 1 fail (đúng ca đó), 20 suite còn lại exit 0. Vì `be-placement-gate` đã merge, đo lại baseline trên nhánh sau khi gộp master (Task 1) và so sánh với số đó; `node test/validate.mjs --build` không thêm ca đỏ nào so với baseline mới.

## Thiết kế

### Thư mục `cross-cutting/` (D3)
Tám file dưới `plugins/backend/templates/architecture/cross-cutting/`, mỗi file ≤ 150 dòng, phần Java trước, phần Python sau:

| File | Nội dung | Mục |
|---|---|---|
| `README.md` | Mục lục; bảng loại file → thư mục theo 4 kiến trúc × 2 stack | 2 |
| `mapping.md` | Khuôn J1, J2, P1; dùng cái nào khi nào; trỏ định nghĩa của `ARD.md` mục 5 (do `be-placement-gate` viết) | 1 |
| `lombok.md` | Bảng annotation theo tầng, `lombok.config`, pom | 3 |
| `shared-module.md` | Module `shared`: chứa gì, không chứa gì, util tĩnh, lên `common-*` | 4 |
| `feign-contract.md` | Module `<bc>-feign-client`, publish, consumer, so với `@HttpExchange` | 5 |
| `test-layout.md` | Bảng test theo kiến trúc; surefire/failsafe; pytest marker | 6 |
| `configuration.md` | env → properties → JavaClass; Python `BaseSettings` | 7 |
| `exceptions-i18n.md` | Key, `KeyedException`, handler, bundle, locale `vi`, test chống thiếu key | 8 |

### Template kiến trúc sau thay đổi
| Template | Việc |
|---|---|
| `java-hexagonal-ddd`, `java-onion-ddd` | Cây thêm `shared`, `feign-client` (tuỳ chọn), `config/`, `i18n/`, thư mục test; bảng "Chiều phụ thuộc" cập nhật; mục "Quy ước chung áp vào cây này"; overlay eGov giữ nguyên |
| `java-hexagonal-cqrs` (đổi tên) | Như trên; bỏ chữ "Clean" ở tiêu đề, `Summary`, `Context`; anti-pattern giữ |
| `java-clean` (mới) | Bốn vòng; module `<bc>-entity`, `<bc>-usecase`, `<bc>-adapter`, `<bc>-framework`, `<bc>-bootstrap` (chỉ lắp ráp và `application.yml`) (+ `api-contract`, `shared`, `feign-client`); `InputBoundary`/`OutputBoundary`/Presenter; ArchUnit `CleanArchitectureTest` |
| `python-hexagonal-ddd`, `python-onion-ddd`, `python-hexagonal-cqrs` | Thêm `shared/`, `infrastructure/config/settings.py`, `i18n/`, `tests/`; contract mới trong `.importlinter` |
| `python-clean` (mới) | Cây `src/<bc>/{entity,usecase,adapter,framework}`; `clean.importlinter` |

### `structure-tool.mjs` và schema
`ARCHS` thêm `hexagonal-cqrs`, `clean`; `hexagonal-clean-cqrs` là alias có cảnh báo. `ROOT_LAYERS.clean = ['entity','usecase','adapter','framework']`, `ROOT_LAYERS['hexagonal-cqrs']` như hexagonal. `structure-schema.md` cập nhật bảng `arch`. Lệnh `check-tests` (AC6.4) thêm cuối, dùng cùng đọc `structure.json`. Trang `editor.template.html` nhúng các hàm cây bằng `toString()`: hàm nào sửa trong khối đó phải giữ tự chứa (`structure-tool.mjs:10`).

### Rule
- Java: `CleanArchitectureTest.java` (mới), `CrossCuttingArchitectureTest.java` (mới, dùng cho cả 4); các test dùng `allowEmptyShould(true)` cho rule có thể rỗng trên khung (đã chốt ở request trước). README rule cập nhật bảng ánh xạ kiến trúc → file.
- Python: `clean.importlinter` (mới); thêm contract config và `shared` vào 4 file; README rule ghi giới hạn (không bắt `os.environ`).

### Skill
- `backend-init`: câu hỏi kiểu kiến trúc thêm Clean, tên kiểu mới; bước 2b hỏi `shared`/`feign-client`, dựng thư mục test và hạ tầng kỹ thuật theo D9; `references/new-project-structure.md` cập nhật ánh xạ kiểu → file rule.
- `backend-implement`: `SKILL.md:31,75`, `slice-workflow.md`, `use-case-intake.md`, `checklist.md` (tên mới, Lombok, config, exception, test).
- `backend-migrate-architecture`: kiến trúc đích thêm Clean, `migration-heuristic.md`, `README.md`, `description`.
- `backend-testing`, `backend-code-review` (`review-output-template.md:11` và hạng mục soát), `backend-api-contract`, `backend-refactor` (`SKILL.md:25`): trỏ `cross-cutting/`.
- `engineering-convention-enforce/references/structure-rules.md:9`: chỉ đổi chữ "CQRS…" nếu nhắc tên cũ; plugin khác nên chỉ sửa khi có tên cũ.

### Danh sách file sẽ đổi
- Đổi tên: hai template `*-hexagonal-clean-cqrs.template.md` → `*-hexagonal-cqrs.template.md`.
- Thêm: `java-clean.template.md`, `python-clean.template.md`, 8 file `cross-cutting/*`, `CleanArchitectureTest.java`, `CrossCuttingArchitectureTest.java`, `clean.importlinter`, `test/content/<số>-backend-cross-cutting.pin.mjs`, `research/spike-java.md` và `research/spike-java/` (bằng chứng chạy Maven, chạy lại được), `research/clean-architecture.md` (AC9.4).
- Sửa: 6 template còn lại, `ARD.md`, `architecture-guide.html`, `structure-tool.mjs`, `structure-schema.md`, `rules/java-spring/README.md`, `rules/python/README.md`, 3 file ArchUnit hiện có và 3 `.importlinter` hiện có (nếu cần cho `CrossCutting`), `principles.md`, các skill ở mục "Skill", `test/structure-arch.test.mjs`, `test/routing/backend-migrate-architecture.json` (≥ 1 positive "áp clean architecture"), `plugins/backend/.manifest.json`, `plugins/_versions.lock.json`.
- Không đổi: `core/`, `workflows/`, `cli/`, `adapters/`, `plugins/frontend`, `plugins/data`.

## Ảnh hưởng spec
Không ảnh hưởng: nội dung template và skill backend không có spec sống riêng trong `docs/specs/` (danh sách ở `docs/specs/README.md`); request không đổi hành vi của `projection` (thư mục con trong `templates/architecture` đi theo `sharedAssets` sẵn có) và không đổi yêu cầu nào của `skill-quality`.

## Ngoài phạm vi và anti-goal
- Không viết code nghiệp vụ hay skeleton đầy đủ cho từng kiến trúc; khuôn mã chỉ ≤ 30 dòng mỗi cái và chỉ minh hoạ cơ chế.
- Không áp cho `frontend` và `data`; không thêm stack ngoài Java/Python; Gradle/Kotlin chỉ nhắc, không viết khuôn.
- Không đổi định nghĩa mapper, kiểu biên, rule M1/M3 hay gate đặt đúng package của `be-placement-gate`; không sửa `ARD.md` mục 5 trừ dòng bảng module (thêm hai module).
- Không thêm package client Python thay Feign; không thêm Event Sourcing; không đổi `cli/`, hook, wizard.
- Không chạy `aip install`/`update`, không push, không merge khi chưa có xác nhận; không chạy `routing-score.mjs --lock`.
- Không tự chạy migration, không đụng `.env` hay secret thật.

## Ràng buộc
- Tiếng Việt có dấu, UTF-8 không BOM, LF; tên file, khoá, mã bằng tiếng Anh. Comment mã tiếng Việt, 1–2 dòng, chỉ khi có lý do (AGENTS.md mục Comments).
- Mọi `.md` mới trong `plugins/` không chứa câu "duyệt diff trước (khi) commit" ngoài danh sách cho phép (`test/contract/30-templates.contract.mjs:216-232`); contract `57` cấm tên riêng của project nguồn: ví dụ dùng domain `billing`.
- Mỗi `references/*.md` > 100 dòng của skill có `## Mục lục` (skill-quality/R6); file `cross-cutting/` không thuộc quy tắc này nhưng giữ mục lục khi > 100 dòng cho nhất quán.
- Sửa nội dung chiếu thì bump `plugins/backend/.manifest.json` rồi `node cli/lib/versions.mjs --lock`.
- `be-placement-gate` đã merge; Task 1 đọc lại số dòng và tên file đã nêu trong design này (đặc biệt `ARD.md`, ba file ArchUnit, `structure-tool.mjs`) theo bản sau merge rồi mới code. Rule Clean mới phải có đủ bộ rule mapper (M1, M3, `mapperChiONgoai`; Python P-M1, M2) như ba kiến trúc hiện có. `shared`/`feign-client` là module Maven mới thuộc nhãn N4 của `ARD.md` mục 9: do `backend-init` hoặc người chốt dựng.
- Máy có JDK 21, Maven 3.9.9 và Python 3.13.14 với import-linter 2.13 (lệnh `py`; `python`/`python3` chỉ là stub Store): đo ngày 2026-12-09, bằng chứng Python chạy thật ở `research/spike-python/run.md` trên fixture tối thiểu, chưa chạy trên project thật.

## Kiểm thử
| AC | Tầng | Cách |
|---|---|---|
| AC1.1, AC2.1, AC2.2, AC3.1, AC4.1, AC4.2, AC5.1, AC5.2, AC6.1, AC7.1, AC8.1, AC9.1 | Nội dung (tự động) | `test/content/<số>-backend-cross-cutting.pin.mjs`: đọc file, tách khối theo nhãn, đếm hàng/cột/H2; chạy qua `node test/validate.mjs` |
| AC6.4, AC9.3 | Đơn vị | `test/structure-arch.test.mjs`, fixture tạm, ca tham số hoá |
| AC1.2, AC3.2, AC4.3, AC5.3, AC7.2, AC8.2, AC8.3, AC8.4, AC9.2, AC6.2 | Chạy tay Maven | project tạm ngoài repo (JDK 21, Maven 3.9.9); lệnh + exit code ghi vào `research/spike-java.md`; không đưa vào `npm test` vì cần tải dependency |
| AC7.3, các phần Python | Chạy tay Python | `py` 3.13.14 + import-linter 2.13 trên fixture tối thiểu; lệnh + exit code ghi vào `research/spike-python/run.md`; AC6.2 vế Python `not_run` |
| AC10.1–AC10.3, AC11.1, AC11.2, AC7.4, AC6.3 | Grep + đọc | lệnh ghi trong từng AC |
| AC11.3–AC11.5 | Hợp đồng và toàn bộ | `versions`, `routing-score.mjs`, từng suite của `npm test` |

Test mới đặt ở tầng thấp nhất bắt được lỗi; test nội dung chỉ khoá cấu trúc (số hàng, cột, H2, nhãn khối), không khoá câu chữ.

## Để builder quyết
- Tên chính xác của enum key, lớp `KeyedException` và hàm trong khuôn mã (`ErrorKey` hay `MessageKey`).
- Cú pháp ArchUnit cho `callMethod(System.class, "getenv")`, `haveOnlyPrivateConstructors`, kiểm `@Value` trên field/tham số `[Unverified]` cho tới khi spike chạy.
- `check-tests` có vào request này hay hoãn (AC6.4 cắt được).
- Mức cho phép Lombok `@Builder` ở `application` (command/result) so với record.
- Tên hàm/lớp trong khuôn mã và fixture của spike (đường dẫn thư mục `research/spike-java/` đã chốt).

**Đã chốt từ builder check** (viết vào bảng thư mục AC2.1 trước khi vẽ cây): Clean Java dùng **một** module `adapter` chứa cả web lẫn persistence, ArchUnit ép `adapter.in.web` ↮ `adapter.out.persistence`; `i18n/` đặt trong resources của module web (Hexagonal/CQRS: `webapi`; Onion: `infrastructure`; Clean: `adapter`), `bootstrap` chỉ giữ `application.yml`. Hai điểm này không còn là "builder quyết".

## Rủi ro và câu hỏi mở
**Rủi ro**
- `be-placement-gate` đã merge: xung đột đã giải quyết ở lần gộp master vào nhánh. Rủi ro còn lại là request khác sửa cùng file backend rồi merge trước request này; giảm bằng cách gộp lại master trước Task 1 và trước bump version, đặt nội dung chung vào `cross-cutting/` thay vì sửa lan.
- Tăng module làm khung Java nặng hơn (Hexagonal tới 8 module). Giảm bằng nhãn "tuỳ chọn" (D10); mặc định chỉ thêm `shared`.
- Contract import-linter mới đã chạy thật trên fixture tối thiểu (xem `research/spike-python/run.md`) nhưng chưa trên project thật `[Unverified]`; có thể sai cú pháp wildcard như đã gặp ở request trước.
- `[Unverified]` Spring Cloud OpenFeign không đọc `@HttpExchange` — đã chạy ở `research/spike-java.md` Spike D: Feign với `SpringMvcContract` không đọc `@GetExchange` (ca đối chứng `@GetMapping` build được); chưa thử interface mang cả hai annotation và `HttpServiceProxyFactory`. AC5.3 đo bằng spike.
- Phạm vi rộng (10 mục × 2 stack): plan nên chia task nhỏ theo chủ đề, rule và test nội dung chạy sau mỗi chủ đề để không gom lỗi cuối.
- Hexagonal/CQRS đổi tên có thể làm gãy `structure.json` đã ghi trên project dùng tên cũ: đã giảm bằng alias có cảnh báo (D2), nhưng skill `backend-migrate-architecture` và `backend-init` ngoài repo này (project đã cài bản cũ) vẫn đọc tên cũ cho tới khi `aip update`.

**Câu hỏi mở: đã trả lời ở G1 (2026-12-09); giữ lại để truy vết.** Câu 1 tách Clean riêng (kèm research, AC9.4), câu 2 `shared` mặc định và hỏi `feign-client`, câu 3 sửa `ARD.md` theo skill, câu 4–5 áp đề xuất. Nội dung gốc:
1. Clean riêng có đáng tách khỏi Hexagonal không (D1)? Đề xuất: có, hai template tách. Phương án khác: chỉ đổi tên, Clean thành một mục trong `ARD.md` (bỏ `java-clean`, `python-clean`, `CleanArchitectureTest`, `clean.importlinter`, AC9.1–AC9.2).
2. `backend-init` thêm `shared` mặc định và hỏi `feign-client` (D10)? Đề xuất: có. Phương án khác: cả hai mặc định không, người dùng thêm tay sau.
3. `ARD.md` mục 8 bỏ example use case khỏi `backend-init` (D9)? Đề xuất: bỏ, đưa sang lượt `backend-implement` đầu. Phương án khác: giữ example, thêm bước 2c tuỳ chọn trong `backend-init` (sẽ phải sửa AC của request trước).
4. Đưa `check-tests` (AC6.4) vào request này? Đề xuất: có, task cuối, cắt được. Phương án khác: hoãn sang request tiếp của gate đặt đúng vị trí.
5. Overlay eGov: `platform-exception` đã có base exception và error code. `[Unverified]` vì thư viện không có trong repo, không đọc được. Đề xuất: ghi "dùng base của platform thay `KeyedException` khi profile eGov" và nêu là giả định cần người dùng xác nhận.
