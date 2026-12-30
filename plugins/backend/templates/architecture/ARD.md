# ARD — Kiến trúc hướng miền cho backend

> Architecture Reference Document — **khái niệm + cách chọn dùng chung cho mọi stack**. Gộp từ bộ tài liệu onboarding (chuẩn & bối cảnh, so sánh, cách chọn, checklist review, quy ước module, hệ nhiều service). Mục 1–4 và 7 là NGUYÊN TẮC chung không ràng buộc ngôn ngữ; mục 5–6 minh hoạ bằng Java (Maven module, ArchUnit, Feign) — bản Python diễn giải sang package/`Protocol`/`import-linter` trong file `python-*`.
>
> Chi tiết cấu trúc + code skeleton của từng kiến trúc nằm ở file template cạnh đây, **mỗi kiến trúc có 2 biến thể theo stack** (`java-*` cho Java/Spring, `python-*` cho Python/FastAPI) — ARD này **không lặp lại** phần đó:
>
> - **Onion + DDD** — vòng đồng tâm, repository interface ở domain. **Mặc định của kit** (domain nhiều quy tắc, ít kênh I/O). → [java-onion-ddd.template.md](java-onion-ddd.template.md) · [python-onion-ddd.template.md](python-onion-ddd.template.md)
> - **Hexagonal + DDD** — Ports & Adapters. Chọn khi có nhiều kênh vào/ra dùng chung một lõi. → [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md) · [python-hexagonal-ddd.template.md](python-hexagonal-ddd.template.md)
> - **CQRS** — pattern tách luồng ghi/đọc, áp được cho mọi kiến trúc (Onion, Hexagonal, Clean); template mẫu dựng trên Hexagonal: [java-hexagonal-cqrs.template.md](java-hexagonal-cqrs.template.md) · [python-hexagonal-cqrs.template.md](python-hexagonal-cqrs.template.md)
> - **Clean** — bốn vòng `entity` / `usecase` / `adapter` / `framework`, tầng use case có ranh giới vào/ra đặt tên riêng. → [java-clean.template.md](java-clean.template.md) · [python-clean.template.md](python-clean.template.md)

## 1. Quy tắc nền — Dependency Rule

Tất cả xoay quanh một quy tắc: **mã nguồn phụ thuộc chỉ được trỏ *vào trong*, hướng về nghiệp vụ**. Tầng trong không bao giờ biết gì về tầng ngoài.

Cụ thể trong Java:

- Package `domain` **không được** `import org.springframework.*`, `jakarta.persistence.*`, hay JDBC.
- Nếu domain cần lưu dữ liệu, nó **khai báo một interface** và để tầng ngoài hiện thực (Dependency Inversion).
- Trong cấu trúc multi-module, quy tắc này do **trình biên dịch ép**: pom của `domain` không khai báo dependency Spring, vi phạm là lỗi compile [Unverified: chưa chạy trên project nhiều module]. `application` chỉ được khai `spring-context`, `spring-tx` để dùng `@Service`, `@Transactional`.

> **Quy tắc vàng:** Đổi database, đổi giao thức, đổi framework — không được chạm vào một dòng logic nghiệp vụ nào. Đó là thước đo duy nhất để biết bạn có làm đúng hay không.

## 2. Bốn khối kiến thức

### Onion Architecture — Palermo, 2008

Hệ thống là các vòng đồng tâm, **Domain Model làm lõi tuyệt đối**; phụ thuộc luôn hướng vào tâm:

```
Infrastructure / UI → Application Services → Domain Services → Domain Model
```

Nét đặc trưng: tách rõ **Domain Services** (nghiệp vụ thuần) khỏi **Application Services** (điều phối, transaction); interface repository/gateway **khai báo ở vòng trong**, hiện thực ở Infrastructure ngoài cùng.

### Clean Architecture — Martin, 2012

Tổng quát hoá Onion, Hexagonal thành các vòng: **Entities** (quy tắc nghiệp vụ cốt lõi) → **Use Cases** (luồng nghiệp vụ của ứng dụng) → **Interface Adapters** (controller, presenter, gateway) → **Frameworks & Drivers**. Điểm mạnh: tầng use case rõ ràng, có tên riêng — dễ làm khuôn mẫu chung cho cả team.

### Hexagonal (Ports & Adapters) — Cockburn, ~2005

Ứng dụng ở giữa; quanh nó là các **port** (interface), mỗi port có một hay nhiều **adapter** cắm vào:

- **Driving / primary port** — thế giới gọi *vào* lõi: REST, CLI, message consumer, scheduler.
- **Driven / secondary port** — lõi gọi *ra*: database, email, payment, service khác.

Mạnh nhất khi nhiều kênh vào/ra cùng dùng một lõi: thêm kênh mới chỉ là thêm adapter.

### DDD — tactical patterns (ghép vào cả ba kiến trúc)

DDD không phải kiến trúc phân tầng — nó là cách *mô hình hoá lõi*:

| Pattern | Vai trò |
|---------|---------|
| **Aggregate Root** | Cụm đối tượng xử lý như một khối; root là cửa ngõ duy nhất, bảo vệ invariant. Sửa entity con phải qua root. |
| **Entity** | Có định danh và vòng đời (Order, Customer). |
| **Value Object** | Bất biến, so sánh theo giá trị (Money, OrderId) — dùng `record`. |
| **Domain Event** | Điều nghiệp vụ *đã xảy ra*; đồng bộ giữa các aggregate qua event. |
| **Domain Service** | Logic liên nhiều đối tượng, không thuộc riêng aggregate nào. |
| **Repository** | Theo aggregate — một repository cho một aggregate root. |
| **Factory / Specification** | Dựng aggregate phức tạp / đóng gói điều kiện nghiệp vụ tái sử dụng. |
| **Bounded Context** | Ranh giới nơi một mô hình & Ubiquitous Language có hiệu lực. Mỗi context là một module/service. |

> **Nguyên tắc aggregate:** Một transaction chỉ sửa **một** aggregate; tham chiếu aggregate khác **bằng định danh** (VO id), không giữ con trỏ trực tiếp. Phần còn lại đồng bộ qua domain event. (Code mẫu aggregate: xem file template.)

### TDD — cách xây, không phải cách xếp

Vòng lặp **Red → Green → Refactor**. Ăn khớp tự nhiên với ba kiến trúc vì lõi đã tách khỏi hạ tầng — test nghiệp vụ **không cần bật Spring/DB**:

| Tầng | Loại test | Công cụ | Đặc điểm |
|------|-----------|---------|----------|
| Domain / Use case | Unit test thuần | JUnit 5 + Mockito (mock port) | Nhanh, nhiều, chạy mỗi lần lưu file |
| Adapter | Integration test | JPA với H2/Testcontainers, MockMvc | Ít hơn, chậm hơn |
| Contract giữa service | Consumer-driven contract test | Spring Cloud Contract | Rất ít, chạy ở CI |

Kim tự tháp test: nhiều unit ở lõi, ít integration ở adapter, rất ít end-to-end. Kiến trúc hướng miền làm đáy kim tự tháp rộng ra.

## 3. So sánh chi tiết

| Tiêu chí | Onion | Clean | Hexagonal |
|----------|-------|-------|-----------|
| Hình ẩn dụ | Củ hành đồng tâm | Vòng tròn đồng tâm | Lục giác + cổng |
| Tác giả / năm | Palermo · 2008 | Martin · 2012 | Cockburn · ~2005 |
| Trọng tâm | Domain model làm lõi tuyệt đối | Tầng use case rõ ràng | Cô lập lõi khỏi mọi I/O |
| Khái niệm đặc trưng | Domain vs Application Service | Entities / Use Cases / Adapters | Port & Adapter, driving/driven |
| Vị trí interface hạ tầng | Khai báo ở vòng trong (domain) | Ở ranh giới use case | Là driven port (outbound) |
| Số kênh vào/ra | Không nhấn mạnh | Vừa phải | Nhấn mạnh — nhiều adapter |
| Mạnh nhất khi | Domain phức tạp, nhiều quy tắc | Cần khung tổng quát có tầng | Nhiều REST/queue/cron/CLI cùng lõi |
| Rủi ro dễ mắc | Lẫn Domain vs Application Service | Tầng adapter phình to | Bùng nổ số port/adapter nhỏ |

**Điểm chung:** Dependency Rule · đảo ngược phụ thuộc · domain không biết hạ tầng · lõi test được không cần DB.

Cùng một class, ba tên gọi:

| | Onion | Clean | Hexagonal |
|---|-------|-------|-----------|
| Class điều phối | Application Service | Use Case / Interactor | Application Service implements driving port |
| Interface lưu trữ | `OrderRepository` (ở domain) | Gateway ở ranh giới use case | `SaveOrderPort` (driven port ở application) |
| Controller | UI vòng ngoài | Interface Adapter | Driving adapter |
| JPA implementation | Infrastructure | Frameworks & Drivers | Driven adapter |

> **Sự thật cần nhớ:** Ba cái này *không loại trừ nhau*: chung Dependency Rule và thường được trộn. Thực tế người ta lấy port/adapter của Hexagonal đặt ranh giới, tổ chức lõi theo tactical pattern DDD, gọi tên tầng theo Clean. Khi chọn khuôn đặt tên tầng theo Clean, dùng template `<stack>-clean` (mục 4), không phải bản Hexagonal đổi tên. Đừng tranh cãi "cái nào đúng".

## 4. Chọn kiến trúc nào

| Đặc điểm dự án | Lựa chọn | Template |
|----------------|----------|----------|
| App CRUD nhỏ, đội ít người, tải nhẹ | **Layered thường** — mọi thứ khác là over-engineer | (không cần) |
| Domain nhiều quy tắc, ít kênh I/O | **Onion + DDD** | `<stack>-onion-ddd` |
| Nhiều đầu vào/ra cùng một lõi | **Hexagonal + DDD** | `<stack>-hexagonal-ddd` |
| Muốn khuôn mẫu tổng quát cả team theo | **Clean** với tầng use case đặt tên rõ | `<stack>-clean` |
| Đọc/ghi lệch nặng, read model khác hẳn write model | Thêm **CQRS** lên kiến trúc đã chọn (Onion, Hexagonal hoặc Clean; mẫu có sẵn trên Hexagonal) | `<stack>-hexagonal-cqrs` |
| Cần audit/replay trạng thái đầy đủ | **Event Sourcing** — nặng đô, chỉ khi thật cần | (chưa có) |

> Cột Template: `<stack>` = `java` hoặc `python` theo stack đã chọn ở bước 2 của `backend-init`. Clean là template riêng (bốn vòng, không quy về Hexagonal); CQRS là pattern áp được lên Clean (và mọi kiến trúc) khi đọc/ghi lệch — Clean dùng được CQRS, template mẫu đặt trên Hexagonal.

**Tín hiệu nâng cấp** (bắt đầu đơn giản nhất, nâng khi có tín hiệu thật):

- *Domain phình* — service vài trăm dòng toàn if/else nghiệp vụ, quy tắc trùng lặp rải rác → tách domain model (Onion/Hexagonal + DDD).
- *Nhiều kênh I/O* — thêm queue consumer, cron, CLI dùng chung logic → port/adapter.
- *Đọc/ghi lệch* — trang danh sách join 5 bảng trong khi luồng ghi đụng 1 aggregate → CQRS. Ngược lại: đọc/ghi cùng shape, tải nhẹ → CQRS là thừa.
- *Cần audit đầy đủ* — replay "ai đổi gì lúc nào" → Event Sourcing.

> **Cảnh báo — cái bẫy phổ biến nhất:** chọn kiến trúc phức tạp hơn nhu cầu. Kiến trúc là để **phù hợp**, không phải để "đúng".

**Quy trình chọn (cho lead):** liệt kê số quy tắc nghiệp vụ / số kênh I/O / tỉ lệ đọc-ghi / yêu cầu audit → đối chiếu bảng, chọn mức đơn giản nhất thoả mãn → ghi ADR kèm tín hiệu nâng cấp → scaffold từ template tương ứng.

## 5. Quy ước module chung (Onion, Hexagonal, CQRS)

Chia module Maven để **trình biên dịch ép ranh giới** [Unverified: chưa chạy trên project nhiều module] (Clean đặt tên module theo vòng entity/usecase/adapter/framework: xem [java-clean.template.md](java-clean.template.md)):

| Module | Vai trò | Được phụ thuộc gì |
|--------|---------|-------------------|
| `:domain` | Lõi POJO thuần — aggregate, VO, domain event, domain service | Không gì cả (JUnit/Mockito chỉ scope test) |
| `:application` | Điều phối use case, khai báo port | `:domain`; thêm `spring-context`, `spring-tx` nếu dùng `@Service`, `@Transactional` |
| `:infrastructure` | Adapter RA/driven: JPA, HTTP client, messaging. Với **Onion**, web controller, consumer và scheduler (inbound) cũng ở đây; **Hexagonal và CQRS (Java) tách web sang `:web-api`** — xem lưu ý dưới bảng | `:application`, `:domain`, `:api-contract`, `:event-contract` (tuỳ chọn), Spring |
| `:inbound` (tuỳ chọn, nhãn N4, chỉ khi BC có consumer hoặc scheduler) | Consumer message và scheduler inbound: gọi use case qua `:application`, không chạm adapter ra. Onion để trong `infrastructure/inbound/` [Unverified]; Hexagonal và CQRS (Java) tách thành `<bc>-inbound` | `:application`, `:event-contract` (tuỳ chọn), Spring |
| `:event-contract` (tuỳ chọn, nhãn N4) | Schema và topic của event bất đồng bộ (Avro hoặc JSON Schema, `docs/topics.md`); tách khỏi `:api-contract`, xem mục 6.4 | Không module BC nào, không Spring |
| `:api-contract` | DTO + khai báo endpoint mà service khác dùng để gọi. **Chỉ hợp đồng, không logic, không domain** | (độc lập, nhẹ) |
| `:bootstrap` | `main()`, `@SpringBootApplication`, cấu hình, lắp ráp bean. **Module duy nhất "thấy" tất cả** (dạng một deployable; biến thể nhiều deployable: không có `main()`, xem đoạn hai biến thể dưới bảng) | Tất cả |
| `:shared` (tuỳ chọn, nhãn N4) | Phần kỹ thuật thuần mọi tầng của một Bounded Context cùng dùng: hằng số, util tĩnh, lớp nền exception. Không aggregate, không quy tắc nghiệp vụ, không Spring | Không gì cả |
| `:feign-client` (tuỳ chọn, nhãn N4) | Interface Feign để provider publish cho consumer; chỉ thêm khi BC publish API cho service khác gọi bằng Feign (mục 6.2) | `:api-contract`, `spring-cloud-starter-openfeign` |

Vì sao tách:

- **`:bootstrap`** giữ Spring và cấu hình ra khỏi lõi; toàn bộ wiring bean một chỗ (`BeanConfig`, constructor injection).
- **`:api-contract`** là hợp đồng chia sẻ được — service khác phụ thuộc nó để gọi bạn, **không service nào phụ thuộc aggregate nội bộ của bạn**; đổi domain thoải mái, giữ contract ổn định.

> **Inbound web — Onion vs Hexagonal (nguồn sự thật: "Cây thư mục" của template).** Bảng trên là
> baseline 5 module. **Onion + DDD** giữ web controller trong `:infrastructure` (`infrastructure/web`; consumer và scheduler ở `infrastructure/inbound/` [Unverified]).
> **Hexagonal + DDD** và **Hexagonal + CQRS** (bản Java) **tách adapter web VÀO (driving) ra module
> riêng `:web-api`** (thư mục `<bc>-web-api`, package `webapi`) → 6 module; khi đó `:infrastructure` chỉ
> còn adapter RA (driven), **KHÔNG** chứa controller và **KHÔNG** giữ `spring-boot-starter-web` cho inbound
> (Maven ép inbound↮outbound [Unverified: chưa chạy trên project nhiều module]). Bản Python mọi kiến trúc giữ inbound trong `infrastructure/inbound/web`.
> Khi scaffold/sinh example, đặt file theo cây thư mục của template `<stack>-<kiểu>` đã chọn, **không**
> theo mỗi bảng tổng quan này.

**Hai biến thể Java** (cây thư mục và rule ở từng template `java-*.template.md`, mục "Biến thể: …"):

- **Nhiều deployable chung lõi** — một Bounded Context chạy từ hai tiến trình (ví dụ API và worker) khi nhịp scale, nhịp release hoặc bộ dependency khác nhau. `:bootstrap` thành thư viện wiring không có `main()`; mỗi app có `main()`, `application.yml` và test kiến trúc riêng. Dạng một deployable thì `application.yml` chỉ có một, ở `:bootstrap`. Xem [java-onion-ddd.template.md](java-onion-ddd.template.md), [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md), [java-hexagonal-cqrs.template.md](java-hexagonal-cqrs.template.md), [java-clean.template.md](java-clean.template.md).
- **Adapter ra theo công nghệ** — mỗi công nghệ ra có dependency nặng (JPA, Kafka, MinIO…) thành module `<bc>-adapter-<công nghệ>`, package giữ nguyên. [Unverified] Maven chặn adapter gọi nhau chưa chạy trên project nhiều module. Xem mục "Biến thể: adapter ra theo công nghệ" của bốn template trên.

Quy ước kỹ thuật: Java 17 · Spring Boot 3.3.x · parent pom import BOM `spring-boot-dependencies` · chạy `mvn test` ở gốc, `mvn spring-boot:run -pl bootstrap` (H2 in-memory) · unit test domain/application không cần Spring context.

**Quy ước folder outbound persistence (Java):** adapter persistence chia **4 folder chuẩn** —
`persistence/adapter/` (adapter class hiện thực port/repository), `persistence/entity/` (JPA entity
RIÊNG khỏi aggregate), `persistence/mapper/` (MapStruct), `persistence/repository/` (Spring Data JPA).
Adapter KHÔNG đặt trực tiếp dưới `persistence/`. (CQRS: `write/{adapter,entity,mapper,repository}`;
`read/adapter/` chỉ SQL thuần.)

**Quy tắc mapper (Java):** mỗi khi một adapter cần map giữa hai model, **TẠO folder `mapper/` cạnh
adapter đó** + một **interface MapStruct RIÊNG** (`@Mapper(componentModel = "spring")`) — KHÔNG map
tay inline trong adapter, KHÔNG gom mapper dùng chung (ngoại lệ: ACL map tay để dịch ngữ nghĩa). Bản
Python cùng kiến trúc: mapper là **module hàm thuần** (không MapStruct) — xem file `python-*`.

**Định nghĩa mapper và kiểu biên** (nguồn duy nhất; skill chỉ trỏ về đây):
- *Mapper* là một trong ba dạng: **J1** interface hoặc abstract class có `@org.mapstruct.Mapper`; **J2** class viết tay tên `*Mapper` (ACL ở adapter ra, `RowMapper` phía đọc CQRS); **P1** module Python `mapper.py` gồm hàm thuần (`to_command`, `to_response`, `to_row`, `to_domain`) đặt cạnh adapter.
- *Kiểu biên* là kiểu ở `..webapi..dto..` và `..contract.dto..` (request/response), và kiểu ở `..infrastructure..entity..` (JPA entity); Onion dùng `..infrastructure.web..dto..`. Python: schema Pydantic (`schemas.py`) và row SQLAlchemy. `dto`/`entity` của `domain`/`application` không tính.
- *Logic chuyển đổi nằm ngoài mapper* khi một lớp không phải mapper khởi tạo kiểu biên (`new XResponse(...)`, `new XEntity(...)`), hoặc (Python) `application`/`domain` import kiểu biên.

| Được | Không được |
|---|---|
| Mapper dịch field sang field, đổi kiểu dữ liệu | Mapper phụ thuộc port ra, repository, service |
| Adapter gọi mapper để dựng kiểu biên | Controller hoặc service tự `new XResponse(...)`, dựng `Map` trả ra |
| ACL map tay ở adapter ra (ngoại lệ có chủ ý) | Mapper chứa quy tắc nghiệp vụ |

> [Inference] Rule Java M1 `kieuBienChiKhoiTaoTuMapper` là heuristic: chỉ thấy việc **khởi tạo** kiểu biên. Setter hàng loạt ngoài mapper hay `Map` dựng tay không bị bắt; phần này do review Trục 2 soát. M1 miễn lớp tên `*Mapper`/`*MapperImpl`, gói `..advice..` và `..read..` (cùng gói `mapper`, `dto`, `entity` là nơi được phép khởi tạo); đã chạy `mvn test` thật (ArchUnit 1.3.0) trên fixture Hexagonal có `*MapperImpl` do MapStruct sinh, và trên fixture CQRS, Onion; chưa chạy trên một project Spring thật [Unverified]. Rule Java M3 là `mapperChiDichDuLieu`. Python không có M1; chỉ có P-M1 (`loi-khong-biet-kieu-bien`) và M2 (`web-khong-goi-persistence`), chưa chạy `lint-imports` thật [Unverified].

## 6. Hệ nhiều service — contract · shared · ACL

```
acme-platform/
  ordering-api-contract/ # contract của Ordering: DTO + endpoint. KHÔNG logic/domain.
  billing-api-contract/  # contract của Billing
  billing-event-contract/ # (tuỳ chọn) schema event bất đồng bộ, không logic — xem mục 6.4
  ordering-service/      # domain đầy đủ; phụ thuộc billing-api-contract để GỌI billing
  billing-service/       # domain đầy đủ; publish billing-api-contract
  common-web/            # (tuỳ chọn, nhỏ) error handling, tracing — thuần kỹ thuật
  common-core/           # (tuỳ chọn, nhỏ) base type kỹ thuật — KHÔNG nghiệp vụ
```

Chiều phụ thuộc: `ordering-service → billing-api-contract`, **không bao giờ** `ordering-service → billing-service`.

**HTTP client luôn ở vòng ngoài cùng** (infrastructure/adapter), hiện thực một port do lõi khai báo. Adapter đó là **Anti-Corruption Layer**: dịch DTO của contract sang value object của domain, để DTO service khác không rò vào lõi. (Code mẫu: mục "ACL adapter" trong [java-hexagonal-ddd.template.md](java-hexagonal-ddd.template.md) / [python-hexagonal-ddd.template.md](python-hexagonal-ddd.template.md).) Lợi ích: service kia đổi schema chỉ sửa adapter; test use case mock port không cần service kia chạy; chuẩn hoá kiểu dữ liệu "lạ" một chỗ duy nhất.

> **Cái bẫy lớn nhất:** đừng gộp DTO contract, HTTP client và domain vào một "shared jar" cho tiện — nối chặt các service, phá vỡ Bounded Context. Triệu chứng: nâng version shared jar buộc mọi service redeploy cùng lúc; class trong shared jar mang tên nghiệp vụ (Order, Invoice); đổi quy tắc của service A phải sửa code ngoài module của A.

Phép thử nhanh khi phân vân đặt class ở đâu:

| Câu hỏi | Đặt ở |
|---------|-------|
| Là *ngôn ngữ giao tiếp giữa hai service*? | `<bc>-api-contract` |
| Là *tiện ích kỹ thuật không mang nghiệp vụ*? | `shared` / `common-*` |
| *Biết về quy tắc nghiệp vụ của một context*? | Ở lại trong service đó — **không bao giờ ra ngoài** |

*Lưu ý Feign:* Spring Cloud OpenFeign đang ở chế độ bảo trì; Spring khuyến nghị HTTP Interface Clients (`@HttpExchange`). Chọn Feign thì thêm module `<bc>-feign-client` (mục 6.2 bước 3); cách tổ chức còn lại như nhau. Khi hai service tích hợp, thêm consumer-driven contract test (Spring Cloud Contract) ở CI.

### 6.1 Publish & versioning contract (chia sẻ liên-repo)

Module `<bc>-api-contract` ở sơ đồ trên (vd `billing-api-contract`) chính là tầng `api-contract` của service — cùng một thứ với đơn-service. Ở đa-repo, nó phải là **artifact đã publish** để service khác `dependency`:

- **Toạ độ:** `com.acme.<bc>:<bc>-api-contract:<version>` (vd `com.acme.billing:billing-api-contract:1.3.0`). Một artifact cho một Bounded Context; KHÔNG gộp nhiều BC vào một jar.
- **Publish:** `mvn deploy` module `<bc>-api-contract` lên registry nội bộ (Nexus/Artifactory/GitLab Package Registry) từ CI của **service provider** — provider là nguồn duy nhất phát hành contract của chính nó.
- **Versioning = semver theo góc nhìn consumer:** thêm field optional / endpoint mới = **MINOR**; đổi/bỏ field, đổi nghĩa, siết validation = **MAJOR**. Provider giữ tương thích ngược trong cùng MAJOR; breaking thì bump MAJOR và chạy song song bản cũ tới khi consumer chuyển xong.
- **Consumer khai version một chỗ:** `<dependencyManagement>` (hoặc BOM contract) ở parent pom để mọi module dùng cùng version. `SNAPSHOT` chỉ khi tích hợp nội bộ chưa chốt; release phải version cố định.

### 6.2 Service khác implement thế nào (consumer — `@HttpExchange` hoặc module Feign)

Provider publish `<bc>-api-contract` gồm **DTO + interface `<Bc>Api` (`@HttpExchange`)**. Consumer (vd `ordering` gọi `billing`):

1. **Chỉ module `ordering-infrastructure`** khai `dependency` `com.acme.billing:billing-api-contract` (và `billing-feign-client` nếu chọn nhánh Feign ở bước 3) — Maven ép `domain`/`application` KHÔNG thấy contract của billing [Unverified: chưa chạy trên project nhiều module].
2. Khai **driven port riêng** ở `ordering-application/port/out` bằng ngôn ngữ domain của ordering (`CustomerCreditPort`, trả VO của ordering) — KHÔNG dùng thẳng `BillingApi` ở lõi.
3. Ở `ordering-infrastructure/out/billing/`: gọi client của billing theo một trong hai cách — (a) **proxy bean tái dùng interface contract** (Spring Boot 3.x `HttpServiceProxyFactory` + `RestClient`, base-url từ config) hoặc (b) **module Feign** `billing-feign-client` do provider publish (chi tiết ở mục 10, file `feign-contract.md`). `BillingCreditAdapter implements CustomerCreditPort` = **ACL** gọi client (`BillingApi` hoặc `BillingFeignClient`) rồi **map tay** DTO billing → VO ordering. DTO billing **không rời** adapter này.
4. Wiring bean ở `bootstrap`. Đổi provider/giao thức chỉ đụng adapter; lõi bất động.

> ArchUnit của consumer nên thêm rule: `..domain..`/`..application..` **KHÔNG** phụ thuộc `com.acme.<provider>..` — chỉ `infrastructure.out.<provider>` được import contract của service khác.

### 6.3 Cross-cutting cho client nội bộ

- **Config:** base-url + timeout đọc từ Consul/env (KHÔNG hardcode), một client một base-url.
- **Propagate:** token (JWT service-to-service) + trace header (traceId/B3) qua interceptor của `RestClient`/Feign — không đứt chuỗi trace/authz.
- **Chịu lỗi:** timeout + retry idempotent + circuit-breaker (Resilience4j) ở tầng adapter, KHÔNG ở lõi; lỗi HTTP map sang exception domain trong ACL.
- **Contract test:** consumer-driven contract (Spring Cloud Contract) ở CI cả hai bên để bắt breaking change trước deploy.

### 6.4 Contract bất đồng bộ (event)

`<bc>-api-contract` (mục 6.1–6.2) là hợp đồng **đồng bộ** qua HTTP: DTO và `@HttpExchange`. Event là thông điệp **bất đồng bộ** qua broker, có nhiều consumer và vòng đời riêng. Hai loại tách thành hai module: không nhét schema event vào `api-contract`, cũng không khai endpoint HTTP trong `event-contract`.

- **Chỗ đặt schema:** module `<bc>-event-contract` (tuỳ chọn, chỉ khi BC publish hoặc consume event). Mỗi topic chọn một kiểu: Avro ở `src/main/avro/*.avsc` hoặc JSON Schema ở `src/main/resources/schema/*.schema.json`. Module không phụ thuộc module BC nào và không có Spring.
- **Tài liệu topic:** `docs/topics.md` trong module đó liệt kê topic, key, producer, consumer và quy tắc tương thích của từng topic.
- **Ai khai dependency:** producer khai `<bc>-event-contract` của chính mình ở adapter messaging ra. Consumer khai `<provider>-event-contract` ở module adapter hoặc inbound của mình (Onion: `infrastructure/inbound/`; Hexagonal và CQRS: `<bc>-inbound`; Clean: `billing-adapter`, `adapter/in/messaging`) [Unverified], không khai ở `domain`, `application` hay `api-contract`. Consumer map message sang command của mình ở ranh giới đó, để kiểu event không đi vào `application`.
- **Version:** artifact `com.acme.<bc>:<bc>-event-contract:<version>`. [Inference] Publish từ CI của provider. Semver theo góc nhìn consumer như mục 6.1 [Inference: mục 6.1 viết cho `api-contract`, áp sang event là suy ra]. [Inference] Thêm field optional có giá trị mặc định là MINOR; đổi kiểu, đổi tên, bỏ field hoặc đổi nghĩa là MAJOR.
- **Tương thích schema:** giữ tương thích theo chiều đã ghi trong `docs/topics.md` của từng topic. [Unverified] Chế độ kiểm tương thích của schema registry (ví dụ BACKWARD, FULL) phụ thuộc registry được chọn; kit chưa đối chiếu tài liệu của registry nào, nên không chốt chế độ ở đây.

[Unverified] Mô hình này chưa chạy trên project có broker thật.

## 7. Checklist review PR

Dán vào mô tả review. **Một mục fail nghĩa là ranh giới kiến trúc đang bị rò.**

**Ranh giới & phụ thuộc**

- [ ] Package `domain` có `import org.springframework.*`, `jakarta.persistence.*`, hay JDBC? → phải là **không**.
- [ ] Mũi tên phụ thuộc luôn hướng vào trong — không vòng trong nào biết tên class ở vòng ngoài?
- [ ] Repository/gateway là **interface** ở tầng trong, hiện thực (`@Repository`/`@Component`) ở tầng ngoài?
- [ ] Đổi một adapter (DB, mail, HTTP client) có buộc sửa file trong `domain` không? → phải là **không**.
- [ ] Chuyển đổi DTO/entity/domain chỉ nằm trong mapper, và file mới nằm ở package đã khai trong `structure.json`? → phải là **có**.

**DDD**

- [ ] Mọi thay đổi bên trong aggregate đi qua **Aggregate Root**; không sửa entity con từ ngoài?
- [ ] Tham chiếu aggregate khác bằng **định danh** (VO id), không giữ con trỏ trực tiếp?
- [ ] Một transaction chỉ sửa **một aggregate**; đồng bộ phần còn lại qua domain event?
- [ ] Entity tự bảo vệ trạng thái hợp lệ (không setter công khai tuỳ tiện)?
- [ ] Đặt tên theo **Ubiquitous Language**, không theo thuật ngữ kỹ thuật?

**Application & DI**

- [ ] Use case/service nhận phụ thuộc qua **constructor injection** (không `@Autowired` field, không tự `new` class hạ tầng)?
- [ ] Application service chỉ điều phối, **không chứa quy tắc nghiệp vụ**?
- [ ] DTO của web/contract không rò vào domain (adapter chịu trách nhiệm map)?

**Test (TDD)**

- [ ] Có unit test cho use case chạy được **không cần Spring context / DB**?
- [ ] Adapter có integration test riêng (JPA/web)?
- [ ] Contract giữa service có test (consumer-driven) khi có tích hợp?

**Cách dùng hiệu quả:** reviewer duyệt mục "Ranh giới & phụ thuộc" trước (rò ranh giới là lỗi đắt nhất — xem import của `domain/` ngay đầu diff); tác giả PR tự tick trước khi mở, mục không áp dụng ghi "N/A + lý do". Mục import cấm nên tự động hoá bằng ArchUnit hoặc multi-module (trình biên dịch tự chặn [Unverified: chưa chạy trên project nhiều module]); checklist chỉ giữ những gì máy không bắt được:

```java
@AnalyzeClasses(packages = "com.acme.ordering")
class DependencyRuleTest {
    @ArchTest
    static final ArchRule domainKhongPhuThuocHaTang =
        noClasses().that().resideInAPackage("..domain..")
            .should().dependOnClassesThat()
            .resideInAnyPackage("org.springframework..", "jakarta.persistence..", "java.sql..");
}
```

## 8. Khởi tạo và example use case (backend-init, backend-implement)

`backend-init` chốt kiến trúc (bước 2) rồi dựng **khung** theo template `<stack>-<kiểu>`: cây thư mục,
`pom.xml` con hoặc `pyproject.toml`, rule ép ranh giới (ArchUnit / import-linter), thư mục test, cùng
**hạ tầng kỹ thuật** không mang nghiệp vụ. Java: `lombok.config`, `application.yml` mẫu (ở `bootstrap`; biến thể nhiều deployable: mỗi app một file), lớp nền exception,
bundle `messages_vi` kèm cấu hình `MessageSource`, `surefire`/`failsafe` trong pom. Python: lớp nền exception
và marker `pytest`. Init **không sinh code nghiệp vụ** (aggregate, use case, controller) và không sinh example.
[Unverified] Phần hạ tầng kỹ thuật này chưa chạy trên một project thật.

Example use case xuyên tầng là việc của lượt `backend-implement` đầu tiên. **KHÔNG có "example template"
lưu sẵn để copy** — skill ĐỌC blueprint (chính file template `<stack>-<kiểu>`) và sinh theo domain THẬT
của dự án. Blueprint là nguồn chỉ dẫn: **annotation cạnh mỗi package/file trong "Cây thư mục" nói rõ
vai trò** (AGGREGATE ROOT, VALUE OBJECT, driving/driven port, adapter, mapper, controller…) — mỗi folder
AI đọc-hiểu và điền đúng loại file cho use case đang sinh.

Hợp đồng của slice đó (mọi stack + mọi kiến trúc):

- **Một use case duy nhất, xuyên suốt mọi tầng** của kiến trúc đã chọn: inbound adapter (controller/route —
  đặt ĐÚNG module theo cây template: Java Hexagonal ở module `<bc>-web-api` package `webapi`, **KHÔNG**
  `infrastructure/web`) → mapper biên (cạnh controller) đổi **kiểu-ở-biên → command** → use case/service
  (application, gọi qua driving port `port/in`) → aggregate + quy tắc (domain) → driven port + adapter
  (persistence, kèm mapper aggregate↔entity) → wiring (bootstrap/DI). CQRS: nhánh **Command** như trên (ghi
  qua aggregate, trả id); nhánh **Query** bỏ qua aggregate, **trả read model (`*View`) trực tiếp** — KHÔNG
  qua command, KHÔNG mapper command. Với CQRS Java, read model (`InvoiceView`) sống ở `application/query`
  (không nằm ở `:api-contract`); controller web map `InvoiceView` → `InvoiceResponse` (DTO published ở
  `:api-contract`) bằng `InvoiceQueryDtoMapper`.
- **Domain THẬT của dự án** — KHÔNG dùng `billing`/`Invoice` của blueprint (đó chỉ là minh hoạ cấu
  trúc). Nếu domain chưa rõ: hỏi nhanh MỘT aggregate + MỘT use case tiêu biểu rồi sinh theo đó.
- **Một file tối thiểu cho mỗi folder mà use case đi qua**, đúng vai trò annotation của folder đó trong
  cây template — không bỏ tầng, không gộp tầng.
- **Kiểu ở biên sinh ĐÚNG tên theo template — KHÔNG mặc định gọi "DTO":** dùng danh xưng của template đã
  chọn. Java web: request là `*Request` của `:api-contract` (`IssueInvoiceRequest`; Hex/Clean vẫn có thể là DTO nội bộ của web khi không có contract liên-service); **response TÁI DÙNG `*Response` của
  `:api-contract`** (xem bullet `:api-contract` — KHÔNG khai `*Response` riêng ở web-api). CQRS Java:
  request/command cho nhánh ghi ở `:api-contract`; nhánh đọc có **read model `InvoiceView` ở `application/query`** (không nằm ở `:api-contract`), controller web map `InvoiceView` → `InvoiceResponse` (DTO published ở `:api-contract`) bằng `InvoiceQueryDtoMapper`;
  `application` không phụ thuộc `:api-contract`. Python: Pydantic trong `schemas.py` (read model ở `application/query`).
  Request kênh web và response-contract là hai vai trò KHÁC nhau — response chỉ có MỘT nơi khai (`:api-contract`),
  không nhân bản sang web.
- **Mapper ở mỗi ranh giới model (theo "Quy tắc mapper" mục 5):** mỗi adapter đổi model sinh mapper RIÊNG
  cạnh adapter — **Java: MapStruct** (`*DtoMapper` biên↔command và `InvoiceQueryDtoMapper` read model→response DTO ở `<bc>-web-api`; `*EntityMapper`
  aggregate↔entity ở `persistence/mapper/`); **Python: module hàm thuần** (`web/mapper.py`,
  `persistence/mapper.py`). KHÔNG map tay inline (ngoại lệ: ACL). Nhánh Query CQRS trả read model trực tiếp →
  KHÔNG mapper command (chỉ mapper DTO phía web cho CQRS Java, `InvoiceQueryDtoMapper`).
- **`:api-contract` — mặt published, nằm trên nhánh response (Java Onion, Hexagonal, Clean; CQRS theo mẫu chung):** example sinh phần
  contract tối thiểu cho đúng use case — endpoint declaration (`*Api` `@HttpExchange`, mặt published cho
  service khác gọi — dùng thật khi tích hợp liên-service) + **response DTO published** (`*Response`, vd
  `InvoiceResponse`, được web tái dùng ngay trong slice) ở module `:api-contract`. Adapter web **TÁI DÙNG** response DTO của
  `:api-contract` (**KHÔNG** khai lại `*Response` trùng tên trong web-api); mapper biên map read model/domain →
  response DTO đó (nhánh Query CQRS: read model `InvoiceView` ở `application/query`, `InvoiceQueryDtoMapper` map sang
  `InvoiceResponse` của api-contract). Chỉ khai DTO response RIÊNG ở web khi kênh web thật sự khác shape với
  contract liên-service. Vậy vertical slice chạm `:api-contract` ở nhánh response, KHÔNG để module contract rỗng.
- **Tối giản, không phình:** một aggregate, một–hai value object, một use case, một driven port + một
  adapter. KHÔNG sinh nhiều feature trong một lượt — feature khác là slice khác.
- **Giữ ranh giới:** đúng Dependency Rule + quy ước đặt tên của template; `domain` thuần
  POJO, `application` chỉ thêm `@Service`, `@Transactional`; qua được block ép ranh giới mà template khai (ArchUnit ở Java / import-linter ở Python) và một
  unit test lõi mock port (không cần DB/Spring).

## 9. Đặt file và tạo package

Blueprint quyết định file thuộc tầng nào và vai trò gì; `structure.json` là sổ cái package của từng project; `check-placement` đối chiếu file thật với sổ cái đó. Skill chỉ trỏ về mục này.

**Thuật toán (AI làm theo):**

1. Xác định **tầng** và **vai trò** của file từ cây thư mục của template `<stack>-<kiểu>` và quy ước folder ở mục 5.
2. Tìm node đích trong `structure.json` khớp tầng và vai trò (thêm gói aggregate/tài nguyên nếu tầng đó chia theo aggregate). Có node → thêm file vào đó, không tạo package.
3. Chỉ tạo package mới khi khớp đúng một trong bốn nhãn dưới đây, và thêm node kèm `role` vào `structure.json` trong cùng commit (`check-placement --since` cảnh báo node mới thiếu `role`):
   - **N1** aggregate/tài nguyên mới ở tầng chia theo aggregate (ví dụ `domain/model/<aggregate>`, `webapi/<tài-nguyên>`). Tầng chia theo vai trò thì không tạo gói theo aggregate.
   - **N2** vai trò mới mà blueprint đã đặt tên thư mục (ví dụ `mapper/` cạnh adapter, mục 5). Lấy tên từ blueprint.
   - **N3** tách vì lớn: chỉ khi project khai `limits.maxFilesPerPackage`, gói vượt ngưỡng và có hai nhóm file khác lý do thay đổi. Mức cảnh báo, người quyết.
   - **N4** tầng gốc hoặc module Maven mới: AI không tự tạo khi implement; đổi Dependency Rule cần ADR và người chốt. `shared`, `feign-client`, `event-contract` và `inbound` (mục 5, khi là module) thuộc nhãn này; ngoại lệ duy nhất là `backend-init` dựng chúng lúc khởi tạo, hoặc người chốt dựng.
4. Không khớp nhãn nào: thêm vào gói sẵn có gần nhất theo vai trò. Quy tắc nghiệp vụ không đặt vào `shared`/`common`.
5. Cần package mới mà agent chạy chế độ nhúng (không hỏi được): trả `status: blocked` kèm `questions[]`, không tự tạo.

**Gate kiểm vị trí và kiến trúc:**

| Gate | Chạy khi | Mức | Chứng minh | Không chứng minh |
|---|---|---|---|---|
| G-A `check-placement` | cuối mỗi task BE; reviewer chạy lại; CI | cứng | file mới nằm ở package đã khai; hậu tố nhận diện nằm trong `holds` của node | lớp đúng nghiệp vụ; logic đặt đúng tầng |
| G-B ArchUnit / import-linter | cùng lúc G-A; migrate G4; CI | cứng | hướng phụ thuộc; M1–M3 (Python: P-M1, M2) | file nằm đúng package con; chuyển đổi inline không khởi tạo kiểu biên |
| G-C diff `structure.json` | người duyệt diff cả nhánh | cứng (người duyệt) | package mới có chủ ý, có `role` | tên package hợp lý hay chưa |
| G-D review Trục 2 | review từng task và review cuối | mềm: proven → `major`, suspected → `minor` | chuyển đổi ngoài mapper mà M1 không thấy; logic nghiệp vụ trong controller | tính tuyệt đối |
| G-E quét toàn cây trong CI project đích | mỗi PR của project đích | cứng, khi project bật | trạng thái cả cây | repo aip không chạy (CI của aip không có JDK/Python) |

```bash
node tools/structure-tool.mjs check-placement project-knowledge/structure.json --root . --since <base>   # G-A, <base> là ref trước task
node tools/structure-tool.mjs check-placement project-knowledge/structure.json --root .                 # G-A toàn cây (CI)
mvn test -Dtest='*ArchitectureTest' "-Dsurefire.failIfNoSpecifiedTests=false"                           # G-B Java
lint-imports                                                                                            # G-B Python
```

Không có gate kỹ thuật nào chặn ở thời điểm AI ghi file; mọi gate trên chạy sau khi file đã ghi. [Inference] Vòng task dùng exit code để không chấp nhận task khi lệnh đỏ, nhưng agent vẫn có thể bỏ qua lệnh.

## 10. Quy ước cắt ngang (cross-cutting)

Mapper, Lombok, module `shared`, module Feign, cấu hình, exception và i18n, bố cục test áp cho cả bốn kiến trúc: mỗi chủ đề chốt một lần trong thư mục [cross-cutting/README.md](cross-cutting/README.md), có phần Java và phần Python. Mỗi template nêu chỗ đặt riêng của cây đó ở mục "Quy ước chung áp vào cây này". Định nghĩa mapper (mục 5) và luật đặt file (mục 9) vẫn là nguồn gốc.

---

*Nguồn: Onion (J. Palermo) · Clean (R. C. Martin) · Hexagonal / Ports & Adapters (A. Cockburn) · DDD (E. Evans). Bản HTML trình bày: [architecture-guide.html](architecture-guide.html).*
