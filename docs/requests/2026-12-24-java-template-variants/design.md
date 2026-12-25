# Thiết kế: biến thể và phần còn thiếu của template cấu trúc Java

- Ngày: 2026-12-24
- Trạng thái: merged 06247aec
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

[Inference] Chép template sang một service có consumer, migration, event schema hoặc hai tiến trình chạy riêng thì người dựng phải tự đặt chỗ, và rule mẫu không thấy phần đó. Bằng chứng là một project (report mục 3.1, A1–A8); chưa đối chiếu project thứ hai.

## Quyết định đã chốt

Người dùng chốt:

1. Phạm vi P3–P8, cả bốn template Java; Python ngoài phạm vi.
2. P5, P6, P7, P8 thêm thẳng vào cây mặc định; P3, P4 là mục "Biến thể" có điều kiện dùng.
3. Sửa rule ArchUnit mẫu và thêm fixture trong `spike-java`: inbound consumer/scheduler không gọi adapter ra; adapter theo công nghệ không gọi nhau; test inbound riêng cho mỗi app.

Quyết định của agent (mục "Thiết kế", chờ duyệt ở G1): tên module, package, rule và điểm đặt từng phần.

## Thiết kế

Áp dụng: P3–P8 đều hợp với cả bốn kiến trúc, không kiểu nào bị loại; khác nhau ở chỗ đặt. Mọi biến thể viết dạng `### Biến thể: …` trong mục Architecture (pin đòi đúng 13 H2).

### P3. Nhiều deployable chung lõi

Điều kiện dùng: cùng một Bounded Context cần từ hai tiến trình khác nhau về nhịp scale, nhịp release hoặc bộ dependency (ví dụ API và worker). Chỉ khác cấu hình thì giữ một `bootstrap` và bật tắt bằng property.

| Phương án | Nội dung | Đánh đổi |
|---|---|---|
| **A (khuyến nghị)** | `bootstrap` thành thư viện wiring (lõi và adapter ra), không `main()`, không `application.yml`, không repackage; `<bc>-api-app` = `bootstrap` + `web-api`; `<bc>-worker-app` = `bootstrap` + `inbound` | inbound vẫn là module riêng, Maven chặn inbound gọi adapter ra ở Hexagonal/CQRS; thêm 2 module |
| B | code inbound nằm trong module app (project A2) | ít module hơn; `application` phụ thuộc và adapter lẫn với `main()`, khác cây mặc định |
| C | một jar, chọn vai bằng Spring profile | không tách được dependency; không đúng điều kiện dùng ở trên |

- Module inbound theo kiến trúc: Hexagonal/CQRS đã có `web-api`, `inbound`. Onion tách `infrastructure/web` thành `billing-web`, `infrastructure/inbound` thành `billing-inbound`. Clean tách `adapter/in/*` thành `billing-adapter-web`, `billing-adapter-inbound`. Cả hai giữ nguyên package.
- `main()` đặt ở package gốc `com.acme.billing` (`ApiApplication`, `WorkerApplication`): component scan phủ mọi module có trên classpath của app, và `moiLopThuocMotTang` đã cho phép package gốc.
- `application.yml` và test context `*IT` nằm ở từng app. Khoá dùng chung: khuyến nghị `bootstrap` mang một file `billing-wiring.yml` để app `spring.config.import` [Unverified: chưa chạy]; không chấp nhận thì lặp ở hai app (project đang lặp).
- **Test kiến trúc mỗi app** (ADR-0009 của service trong report, A3): lớp của module inbound không có trên classpath của `bootstrap`. Phương án:
  - **A1 (khuyến nghị)**: mỗi app chép đủ `<Kiểu>ArchitectureTest.java` và `CrossCuttingArchitectureTest.java`. Không thêm file rule mới; inbound được kiểm cả rule mapper, `@Value`, `moiLopThuocMotTang`, không chỉ rule inbound. Giá: rule lõi chạy lặp, bản chép tăng theo số app.
  - A2: viết `InboundArchitectureTest.java` riêng. Gọn hơn khi đỏ, nhưng pattern inbound khác nhau giữa bốn kiểu và bỏ sót các rule cắt ngang.
- Rule ArchUnit thấy được class trong jar của module phụ thuộc [Inference: hành vi `ClassFileImporter` theo classpath; chưa chạy trên project nhiều module].
- `cross-cutting/configuration.md`: câu "`application.yml` chỉ nằm ở `bootstrap`" thêm ngoại lệ nhiều deployable. `cross-cutting/test-layout.md`: thêm một gạch đầu dòng dưới bảng Java; **không** thêm hàng (pin đòi đúng 7 hàng mỗi bảng). File đang 145/150 dòng.
- `migration` chạy ở một app (`spring.flyway.enabled=false` ở app còn lại) [Inference].

### P4. Adapter ra tách module theo công nghệ

Điều kiện dùng: có từ 3 công nghệ ra với dependency nặng, hoặc có app chỉ cần một phần adapter (đi cùng P3), hoặc muốn Maven chặn adapter gọi nhau. Ngưỡng "3" là quyết định của agent.

Tên module: `<bc>-adapter-<công nghệ>` (`billing-adapter-persistence-jpa`, `-messaging-kafka`, `-storage-minio`).

| Phương án | Nội dung | Đánh đổi |
|---|---|---|
| **A (khuyến nghị)** | giữ package `…infrastructure.out.<loại>`, chỉ tách module | rule hiện có dùng lại được, đổi qua lại giữa hai dạng không phải đổi import |
| B | đổi sang `…adapter.<công nghệ>` (project A1) | tên package khớp tên module; phải viết bộ rule thứ hai |

- Mỗi module sở hữu trọn một package `out.<loại>`; hai công nghệ cùng loại thì dùng hai package khác tên, tránh split package và để rule phân biệt được.
- `*Properties` của adapter: `…infrastructure.config.<loại>` (vẫn khớp rule `config`).
- Hexagonal/CQRS: module `infrastructure` được thay bằng các module adapter. Onion: chỉ adapter ra tách; `billing-infrastructure` giữ `config`, `web`, `inbound`; package giữ `…infrastructure.<loại>`. Clean: chỉ `adapter/out/*` tách, package `…adapter.out.<loại>`; `billing-adapter` giữ `in/*`.
- Rule adapter không gọi nhau:

| Kiểu | Hiện có | Thay đổi |
|---|---|---|
| Hexagonal | `adapterKhongVongLan` trên `..infrastructure.out.(*)..` | không đổi |
| CQRS | không có | thêm `adapterKhongVongLan` như Hexagonal |
| Clean | không có | thêm `adapterRaKhongGoiLanNhau` trên `..adapter.out.(*)..` |
| Onion | chỉ chặn gọi vào `web`, `persistence` | thêm `adapterRaKhongGoiLanNhau` trên `..infrastructure.(*)..`, bỏ qua dependency đi hoặc đến `..infrastructure.config..` |

Rule mới áp cả project không dùng biến thể: project đang có adapter gọi nhau sẽ đỏ. Onion có rủi ro cao nhất (gói tiện ích chung trong `infrastructure` sẽ bị tính là một adapter). Phương án khác cho Onion: chỉ dựa vào Maven, không thêm rule; không khuyến nghị vì người dùng yêu cầu fixture đỏ.

### P5. Inbound không phải web

| Kiểu | Chỗ đặt (khuyến nghị) | Phương án khác | Lý do |
|---|---|---|---|
| Hexagonal, CQRS | module `billing-inbound`, package `com.acme.billing.inbound.{messaging,scheduler}` | package `infrastructure.in.*` trong `infrastructure` | template đã tách `web-api` để Maven chặn inbound gọi outbound; đặt trong `infrastructure` mất lớp chặn đó. Không dùng tên `messaging` cho module vì trùng `infrastructure.out.messaging` |
| Onion | `infrastructure/inbound/{messaging,scheduler}` | `infrastructure/messaging/consumer` | `infrastructure.messaging` đang là chiều ra; một pattern `..infrastructure.inbound..` chọn đúng |
| Clean | `adapter/in/{messaging,scheduler}` | — | rule `adapterVaoKhongGoiAdapterRa` đã phủ `..adapter.in..`, chỉ cần fixture |

- Scheduler gọi use case qua cửa vào (`port/in`, hoặc handler ở CQRS) là inbound. Scheduler chỉ làm việc kỹ thuật của một adapter, không gọi use case, ở lại adapter: `OutboxRelay` không chuyển.
- Consumer map message sang command bằng mapper ở `inbound/messaging/mapper/`.

### P6. Migration

Flyway, `src/main/resources/db/migration/V<n>__<mô_tả>.sql`: Hexagonal, CQRS, Onion ở `billing-infrastructure`; Clean ở `billing-adapter`; biến thể P4 ở module `*-adapter-persistence-*`. Bảng outbox dùng chung lịch sử migration này (một DB, một chuỗi version). Hàng dependency thêm `org.flywaydb:flyway-core` [Unverified: DB cụ thể có thể cần thêm module Flyway riêng; chưa chạy]. Phương án khác: Liquibase, hoặc module migration riêng; không chọn vì project dùng Flyway trong module persistence (A5).

### P7. Contract bất đồng bộ

```
billing-event-contract/
├── docs/topics.md                       # topic, key, producer, consumer, tương thích
└── src/main/
    ├── avro/InvoiceIssued.avsc          # namespace com.acme.billing.contract.event
    └── resources/schema/invoice-issued.schema.json
```

| Phương án | Đánh đổi |
|---|---|
| **A (khuyến nghị)**: module `<bc>-event-contract` riêng | consumer chỉ kéo schema; thêm một module |
| B: gộp vào `<bc>-api-contract` | ít module; consumer HTTP kéo Avro, consumer event kéo `spring-web` |
| C: module `<bc>-contracts` (project A6) | tên gần trùng `api-contract`, dễ nhầm |

- Phụ thuộc: không module BC nào. Ai dùng: adapter ra messaging (`infrastructure`/`adapter`) và `inbound`. `domain`, `application`, `entity`, `usecase`, `api-contract` không khai. Service khác tiêu thụ event khai `<provider>-event-contract` ở adapter của mình.
- Avro và JSON Schema là hai định dạng thay thế cho một topic; cây nêu cả hai, project chọn theo topic.
- `ARD.md` mục 6 thêm mục 6.4 (publish, version, tương thích schema) và một dòng trong sơ đồ.

### P8. Exception, policy, kiểu đi kèm port

| Thành phần | Hexagonal, Onion | CQRS | Clean |
|---|---|---|---|
| Exception | `application/exception/` | `application/exception/` | `usecase/exception/` |
| Policy | `application/policy/` | `application/policy/` | `usecase/policy/` |
| Kiểu cửa vào | Hex: `port/in/*Query`, `*Result`; Onion: `command/`, `query/` | `command/`, `query/` cạnh `*Command`, `*Query` | `command/`, `port/in/` |
| Kiểu cửa ra | `port/out/` (Onion: `port/`) | `port/out/` | `port/out/` |

- Exception tầng application kế thừa `KeyedException`, dùng key của BC ở `domain/exception` (`entity/exception`); `exceptionPhaiCoKey` đã phủ. Quy tắc nghiệp vụ vẫn ở domain.
- Policy là record giá trị thuần, `BeanConfig` dựng từ `*Properties`. Tên package **không** dùng `config` như project (A7): `valueChiTrongGoiConfig` miễn mọi gói có đoạn `config`, đặt `application/config` sẽ cho phép `@Value` trong lõi mà rule không thấy. `*Properties` phải cấp giá trị, không chỉ `defaults()` (report 3.3).
- `CqrsArchitectureTest.moiLopThuocMotTang` hiện chỉ nhận `application.{command,query,port}`: thêm `application.exception`, `application.policy`, nếu không cây mới tự đỏ.
- Cập nhật `cross-cutting/exceptions-i18n.md` (sửa tại chỗ, file 146/150 dòng) và `configuration.md`.

### Số module trong cây mặc định

`billing-inbound` và `billing-event-contract` có trong cây, ghi điều kiện "chỉ dựng khi có consumer/scheduler" và "chỉ dựng khi publish hoặc consume event". Phương án khác: luôn dựng; không khuyến nghị vì tạo module rỗng (cùng loại với B3 của report). `backend-init` hỏi hai điều này cùng câu `shared`/`feign-client`.

### Rule và fixture

| File rule | Thay đổi |
|---|---|
| `HexagonalArchitectureTest.java` | thêm `inboundKhongGoiAdapterRa` (`..inbound..` không phụ thuộc `..infrastructure..`); thêm `..inbound..` vào `loiKhongPhuThuocAdapter`, `mapperChiONgoai`, `moiLopThuocMotTang` |
| `CqrsArchitectureTest.java` | như Hexagonal; thêm `adapterKhongVongLan`; `moiLopThuocMotTang` nhận `application.exception`, `application.policy` |
| `OnionArchitectureTest.java` | thêm `inboundKhongGoiAdapterRa` (`..infrastructure.inbound..` không phụ thuộc phần `infrastructure` khác ngoài `inbound`, `config`) và `adapterRaKhongGoiLanNhau`; 13 rule thành 15 |
| `CleanArchitectureTest.java` | thêm `adapterRaKhongGoiLanNhau`; 10 rule thành 11 |
| `CrossCuttingArchitectureTest.java` | `sharedDocLap` thêm `..inbound..` |

Ở Onion, `adapterRaKhongGoiLanNhau` cũng chặn inbound gọi adapter ra; giữ `inboundKhongGoiAdapterRa` để thông báo đỏ nêu đúng lỗi.

| Fixture (`spike-java/src/main/java/com/fixture/`) | Kỳ vọng | Test thêm |
|---|---|---|
| bổ sung `dunghex`, `dungonion`, `dungclean`: consumer, mapper inbound, `exception`, `policy`, adapter dùng `config` | xanh | 0 (test hiện có) |
| `lechinbound.{hex,onion,clean}` | rule inbound đỏ, bốn kiểu | 4 |
| `lechadapter.{hex,onion,clean}` | rule adapter đỏ, bốn kiểu | 4 |
| `nhieuapp.{core,api,worker}` | tập `core`+`api` xanh, `core`+`worker` đỏ | 2 |
| `lechloi` | `loiKhongPhuThuocAdapter` đỏ (Hexagonal, CQRS) | 2 |
| `lechshared` | `sharedDocLap` đỏ | 1 |

Tổng 37 + 13 = 50 test. Fixture đỏ viết trước, thấy đỏ sai chỗ hoặc xanh giả rồi mới sửa rule.

### File sẽ sửa

Đường dẫn từ `plugins/backend/` trừ khi ghi khác.

| File | Phần |
|---|---|
| `templates/architecture/java-{clean,hexagonal-ddd,hexagonal-cqrs,onion-ddd}.template.md` | cây, vai trò module, bảng Chiều phụ thuộc, hai mục Biến thể, ArchUnit, Standards, Anti-patterns, Checklist |
| `templates/architecture/ARD.md` | mục 5 (module `inbound`, `event-contract`, hai biến thể; sửa `infrastructure/in/web` cho khớp cây Onion), mục 6 |
| `templates/architecture/cross-cutting/{configuration,test-layout,exceptions-i18n}.md` | P3, P8 |
| `templates/structure/rules/java-spring/*.java`, `README.md` | bảng rule ở trên |
| `templates/structure/structure-schema.md` | một dòng về cây nhiều module adapter/app; không đổi schema |
| `skills/backend-init/references/new-project-structure.md` | bước 2: module mới và câu hỏi điều kiện |
| `.manifest.json` | `1.23.0` → `1.24.0` |
| `docs/requests/2026-12-24-template-structure-compare/research/spike-java/`, `run.md` (từ gốc repo) | fixture, `RulesFixtureTest`, số test |
| `docs/specs/backend-templates/spec.md`, `docs/specs/README.md` (từ gốc repo) | ở bước gộp |

Test `test/content/backend-cross-cutting.pin.mjs` phải cập nhật:

| Assert | Đổi |
|---|---|
| `names('infrastructure') === 'api-contract,application,domain'` (Hexagonal, CQRS, Onion) | thêm `event-contract` |
| bảng Chiều phụ thuộc Clean, hàng `adapter` (assert phủ định) | không phải đổi: thêm `event-contract` vẫn qua |
| `rules.length === 10` (Clean) | 11, mục ArchUnit nêu rule mới |
| `onionRules.length === 13` | 15, mục ArchUnit nêu hai rule mới |

`test/structure-arch.test.mjs` và `test/structure-tool.test.mjs`: [Inference] không phải đổi vì `structure-tool.mjs` không đổi.

Trần cỡ: `java-clean` đang 350 dòng, trần 400 (còn 50 dòng cho cả hai biến thể và cây, phải viết gọn; vượt thì đề xuất nâng trần và hỏi người dùng); `test-layout.md` 145/150; `exceptions-i18n.md` 146/150; `configuration.md` 125/150. Ba template Java còn lại không thấy pin trần dòng. Không sửa `SKILL.md` nên `skill-size.lock.json` không đổi.

## Ảnh hưởng spec

- backend-templates: thêm R1, R2, R3, R4, R5, R6

R1–R6 tương ứng P3–P8. Năng lực mới, `spec.md` và dòng trong `docs/specs/README.md` tạo ở bước gộp.

## Ngoài phạm vi và anti-goal

- Template Python (P5, P6): follow-up.
- Saga (A9), worker Python mỏng (A10), các điểm sửa trong project (report 3.3).
- Không đổi `structure-tool.mjs`, không sinh code skeleton mới, không đổi tên module hay package đã có trong cây mặc định.
- Follow-up ghi nhận: bảng phụ thuộc CQRS ghi `application` chỉ phụ thuộc `domain` trong khi `InvoiceReadRepository` trả `InvoiceView` của `api-contract`; `BillingApplication` ở package `bootstrap` có thể không quét được `webapi` nếu thiếu `scanBasePackages` [Inference]; chưa sửa trong request này.

## Ràng buộc

Xem `requirement.md`. Commit theo task trên `feature/java-template-variants`; không push khi chưa được xác nhận.

## Kiểm thử

| AC | Cách kiểm | Tầng |
|---|---|---|
| AC1.1, AC1.2, AC2.1, AC3.1, AC3.2, AC4.1 | assert mới trong `backend-cross-cutting.pin.mjs`: tiêu đề Biến thể, node trong khối cây | content pin |
| AC1.3, AC3.4 | đọc diff; không ghim câu chữ | review |
| AC3.3 | assert bảng Chiều phụ thuộc | content pin |
| AC2.2, AC2.3, AC4.2, AC5.1, AC5.2 | `RulesFixtureTest` | ArchUnit trên fixture |
| AC6.1–AC6.3 | lệnh nêu trong AC | suite |

## Để builder quyết

Chỉ `plan.md`: thứ tự task (gợi ý: rule và fixture; Hexagonal và CQRS; Onion và Clean; ARD và cross-cutting; bump và kiểm), câu chữ, tên class fixture.

## Rủi ro và câu hỏi mở

Người dùng đã chốt ở G1:

1. P5 Hexagonal/CQRS: module `billing-inbound`.
2. `inbound`, `event-contract` chỉ dựng khi cần.
3. Rule adapter không gọi nhau áp mặc định cho cả bốn kiểu.
4. Test mỗi app: chép đủ bộ rule (A1).

Rủi ro:

- [Unverified] Chưa chạy rule nào mô tả ở đây. `SliceRule.ignoreDependency` với predicate cho Onion dựa trên hiểu biết về ArchUnit, fixture là bước kiểm; hỏng thì đổi sang liệt kê package adapter ra.
- [Unverified] Spike là một module: không chứng minh được Maven chặn phụ thuộc liên module, `spring.config.import`, hay test kiến trúc trên app nhiều module thật. Fixture `nhieuapp` chỉ mô phỏng classpath bằng cách chọn package.
- [Inference] Đề xuất rút từ một project; điều kiện dùng P3, P4 là phán đoán.
- Chưa chạy builder check bằng subagent riêng; agent viết tự soát.

## Quyết định trong lúc thực thi

- Task 2 đưa tên rule mới vào mục ArchUnit của template Onion, Clean và nâng số rule pin AC9.2 (13 → 15, 10 → 11) sớm hơn Task 5/6, vì pin đọc tên rule từ file nguồn nên không làm vậy thì commit Task 2 đỏ. Chạy lại: `node test/validate.mjs --only backend-cross-cutting`.
- Task 3–6 sửa thêm bảng FILE-PLACEMENT của `cross-cutting/README.md` (chỉ cột Java của kiểu mình, hàng mới để "—" ở cột khác), vì pin AC2.2 đối chiếu hai chiều cây ↔ bảng.
- Mâu thuẫn giữa phần thân template và hai mục biến thể xử lý bằng ghi chú "Phạm vi của file" (chỗ đặt module trong file mô tả dạng mặc định; mục Biến thể thắng khi dùng), thay cho gắn điều kiện từng câu. Lý do: ba vòng review vá từng câu không hội tụ.
- AC4.1 đọc theo bảng P8 (AC dẫn bảng này): chỉ Hexagonal có ví dụ `*Result`; CQRS, Onion, Clean nêu kiểu cửa vào của cây mình (`*Command`, `*Query`, Clean `*InputBoundary`) và `Page`.
- Số đo kết thúc: `mvn -q -f docs/requests/2026-12-24-template-structure-compare/research/spike-java/pom.xml clean test` → 50 test, 0 lỗi; `node test/validate.mjs --only backend` → 0 fail.

## Minor đã phân loại (2026-12-24)

Từ review cuối toàn nhánh (F1–F8) và minor hoãn trong các vòng review từng task.

- F1 structure-schema chưa nêu module của hai biến thể là `kind: module` — task 7 — sửa ngay (đã sửa 4804bd27)
- F2 Onion/Clean chưa nói `*Properties` của consumer đặt ở đâu khi tách module inbound — task 5, 6 — sửa ngay (đã sửa 4804bd27)
- F3 CQRS thiếu anti-pattern, checklist inbound và cụm "không gọi use case" ở dòng `OutboxRelay` — task 4 — sửa ngay (đã sửa 4804bd27)
- F4 fixture `dungonion`, `dungclean` thiếu exception, policy, mapper inbound, adapter dùng `config` (AC5.1 cho Clean) — task 2 — sửa ngay (đã sửa 4804bd27)
- F5 README rule chưa cảnh báo tên `port.inbound` va pattern `..inbound..` — task 1 — sửa ngay (đã sửa 4804bd27)
- F6 `exceptions-i18n.md` chưa nêu chỗ đặt bundle ở biến thể nhiều deployable — task 8 — sửa ngay (đã sửa 4804bd27)
- F7 Clean dùng ví dụ `billing-adapter-payment-http` thay `-storage-minio` của Global Constraints — task 6 — bỏ: khớp cây Clean (có `out/payment`, không có storage)
- F8 `java-clean.template.md` chạm trần 400 dòng — task 6 — bỏ: chỉ là ghi nhận; request sau cần nâng trần hoặc rút gọn
- Câu "Maven ép ranh giới" có từ trước chưa gắn `[Unverified]` ở nhiều template — task 3–6 — gộp follow-up (0d98940c; comment trong khối code đã sửa 08f2ff91)
- Policy, exception tầng application trong `configuration.md`, `exceptions-i18n.md` chưa gắn nhãn `[Unverified]` — task 8 — gộp follow-up (đã sửa 0d98940c)
- Regex policy của pin AC1.3 lỏng — task 8 — gộp follow-up (đã sửa 0d98940c)
- Đường dẫn inbound Clean/Onion ở `ARD.md:47` và bước 1 của `new-project-structure.md` chưa gắn `[Unverified]` — task 7 — gộp follow-up (đã sửa 0d98940c)
- `test-layout.md` dùng tên `billing-adapter-persistence-jpa` — task 8 — bỏ: review cuối xác nhận tên này có trong mục biến thể của cả bốn template
