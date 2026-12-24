# Biến thể và phần còn thiếu của 4 template cấu trúc Java — Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Đưa P3–P8 của báo cáo `2026-12-24-template-structure-compare` vào 4 template Java và rule ArchUnit mẫu, có fixture chứng minh rule xanh khi đúng, đỏ đúng chỗ khi sai.
**Architecture:** Nội dung chiếu của plugin `backend` (template Markdown + file rule Java chép tĩnh); fixture một module Maven ở `spike-java` biên dịch thẳng file rule.
**Tech Stack:** Markdown, Java 17+/ArchUnit 1.3.0 (Maven), Node 20 (test content pin).
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file

Đường dẫn rút gọn: `R/` = `plugins/backend/templates/structure/rules/java-spring/`, `A/` = `plugins/backend/templates/architecture/`, `S/` = `docs/requests/2026-12-24-template-structure-compare/research/spike-java/`.

| File | Trách nhiệm | Task |
|---|---|---|
| `R/HexagonalArchitectureTest.java` | rule Hexagonal: thêm `inboundKhongGoiAdapterRa`, `..inbound..` vào `loiKhongPhuThuocAdapter`, `mapperChiONgoai`, `moiLopThuocMotTang` | Task 1 |
| `R/CqrsArchitectureTest.java` | rule CQRS: như Hexagonal + `adapterKhongVongLan`, `moiLopThuocMotTang` nhận `application.exception`, `application.policy` | Task 1 |
| `R/CrossCuttingArchitectureTest.java` | `sharedDocLap` thêm `..inbound..` | Task 1 |
| `R/OnionArchitectureTest.java` | thêm `inboundKhongGoiAdapterRa`, `adapterRaKhongGoiLanNhau` (13 → 15 rule) | Task 2 |
| `R/CleanArchitectureTest.java` | thêm `adapterRaKhongGoiLanNhau` (10 → 11 rule) | Task 2 |
| `R/README.md` | mô tả rule mới, test mỗi app khi nhiều deployable | Task 2 |
| `S/src/main/java/com/fixture/{dunghex,lechinbound/hex,lechadapter/hex,nhieuapp,lechloi,lechshared}/…` | fixture Hexagonal/CQRS/cắt ngang | Task 1 |
| `S/src/main/java/com/fixture/{dungonion,dungclean,lechinbound/{onion,clean},lechadapter/{onion,clean}}/…` | fixture Onion/Clean | Task 2 |
| `S/src/test/java/com/example/architecture/RulesFixtureTest.java` | test chạy rule trên fixture | Task 1, Task 2 |
| `S/run.md` | lệnh + số test 50 | Task 2 |
| `A/java-hexagonal-ddd.template.md` | cây, vai trò, phụ thuộc, 2 biến thể, ArchUnit, Checklist | Task 3 |
| `A/java-hexagonal-cqrs.template.md` | như trên cho CQRS | Task 4 |
| `A/java-onion-ddd.template.md` | như trên cho Onion | Task 5 |
| `A/java-clean.template.md` | như trên cho Clean (trần 400 dòng) | Task 6 |
| `test/content/backend-cross-cutting.pin.mjs` | assert node cây, tiêu đề biến thể, bảng phụ thuộc, số rule | Task 3, 4, 5, 6 |
| `A/ARD.md` | mục 5 (module `inbound`, `event-contract`, hai biến thể, sửa `infrastructure/in/web`), mục 6.4 contract bất đồng bộ | Task 7 |
| `plugins/backend/templates/structure/structure-schema.md` | một dòng về cây nhiều module adapter/app | Task 7 |
| `plugins/backend/skills/backend-init/references/new-project-structure.md` | bước 2: module mới + câu hỏi điều kiện | Task 7 |
| `A/cross-cutting/configuration.md` | ngoại lệ `application.yml` nhiều deployable; policy dựng từ `*Properties` | Task 8 |
| `A/cross-cutting/test-layout.md` | gạch đầu dòng test mỗi app (không thêm hàng) | Task 8 |
| `A/cross-cutting/exceptions-i18n.md` | exception tầng application | Task 8 |
| `plugins/backend/.manifest.json`, `plugins/_versions.lock.json` | bump `1.23.0` → `1.24.0`, lock | Task 8 |

## Global Constraints

- Tên module: `billing-inbound` (package `com.acme.billing.inbound.{messaging,scheduler}`) cho Hexagonal/CQRS; Onion `infrastructure/inbound/{messaging,scheduler}`; Clean `adapter/in/{messaging,scheduler}`. `billing-inbound` và `billing-event-contract` ghi trong cây với nhãn tuỳ chọn: "chỉ dựng khi có consumer/scheduler", "chỉ dựng khi publish hoặc consume event".
- Biến thể P4: tên `<bc>-adapter-<công nghệ>` (`billing-adapter-persistence-jpa`, `-messaging-kafka`, `-storage-minio`); giữ package `…infrastructure.out.<loại>` (Clean `…adapter.out.<loại>`, Onion `…infrastructure.<loại>`); `*Properties` ở `…infrastructure.config.<loại>`.
- Biến thể P3: `<bc>-api-app`, `<bc>-worker-app`; `bootstrap` không `main()`, không `application.yml`; `main()` ở package gốc `com.acme.billing` (`ApiApplication`, `WorkerApplication`); mỗi app chép đủ `<Kiểu>ArchitectureTest.java` + `CrossCuttingArchitectureTest.java`.
- Tiêu đề H3: bắt đầu bằng `Biến thể: nhiều deployable` và `Biến thể: adapter ra theo công nghệ`, nằm trong mục `## Architecture` (pin đòi đúng 13 H2 mỗi template).
- Migration: Flyway `src/main/resources/db/migration/V<n>__<mô_tả>.sql` trong module persistence; dependency `org.flywaydb:flyway-core`.
- Event contract: `billing-event-contract/{docs/topics.md, src/main/avro/InvoiceIssued.avsc, src/main/resources/schema/invoice-issued.schema.json}`, namespace `com.acme.billing.contract.event`; không phụ thuộc module BC nào; `domain`, `application`, `entity`, `usecase`, `api-contract` không khai nó.
- P8: `application/exception/`, `application/policy/` (Clean `usecase/exception/`, `usecase/policy/`); không đặt tên `config` trong lõi. Policy là record thuần, `BeanConfig` dựng từ `*Properties`.
- `OutboxRelay` ở lại adapter ra; scheduler gọi use case qua cửa vào là inbound.
- Số test `RulesFixtureTest` sau nhánh: 50 (`37 + 4 + 4 + 2 + 2 + 1`). Lệnh: `mvn -q -f docs/requests/2026-12-24-template-structure-compare/research/spike-java/pom.xml clean test`.
- Trần dòng: `java-clean.template.md` ≤ 400; `test-layout.md`, `exceptions-i18n.md`, `configuration.md` ≤ 150. Vượt thì dừng hỏi, không tự nâng trần.
- Văn bản tiếng Việt có dấu, UTF-8 không BOM, LF. Không sửa template Python, `structure-tool.mjs`, `SKILL.md`.

## Review Focus

1. Fixture đỏ phải đỏ vì đúng rule đích (thông báo nêu class vi phạm), không vì `moiLopThuocMotTang` hay tập rỗng: assert theo tên rule trong `RulesFixtureTest` (Task 1, Task 2).
2. `adapterRaKhongGoiLanNhau` của Onion không đỏ khi adapter dùng `..infrastructure.config..`: fixture `dungonion` có adapter dùng `config` (Task 2).
3. Cây mới không tự làm đỏ rule: fixture `dunghex`/`dungonion`/`dungclean` bổ sung `inbound`, `exception`, `policy` phải xanh (Task 1, Task 2).
4. Bảng "Chiều phụ thuộc" không để `domain`/`application`/`api-contract` khai `event-contract`: assert pin AC3.3 (Task 3–6).
5. Câu "`application.yml` chỉ ở `bootstrap`" còn sót không điều kiện ở ARD/cross-cutting: đọc diff (Task 7, Task 8).

### Task 1: Rule + fixture Hexagonal, CQRS, cắt ngang
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.2, AC2.3, AC4.2, AC5.1, AC5.2
**Files:**
- Modify: `plugins/backend/templates/structure/rules/java-spring/HexagonalArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/CqrsArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/CrossCuttingArchitectureTest.java`
- Create: fixture `S/src/main/java/com/fixture/{lechinbound/hex,lechadapter/hex,nhieuapp/{core,api,worker},lechloi,lechshared}/…`; Modify: `S/src/main/java/com/fixture/dunghex/…` (thêm `inbound/messaging`, `inbound/scheduler`, mapper inbound, `application/exception`, `application/policy`, adapter dùng `config`)
- Test: `docs/requests/2026-12-24-template-structure-compare/research/spike-java/src/test/java/com/example/architecture/RulesFixtureTest.java`

**Interfaces:**
- Consumes: không có
- Produces: `inboundKhongGoiAdapterRa` (Hexagonal, CQRS), `adapterKhongVongLan` (CQRS)

- [ ] **Step 1:** Viết fixture và test mới trong `RulesFixtureTest`: `lechinbound.hex` (consumer gọi `infrastructure.out`) đỏ ở Hexagonal và CQRS; `lechadapter.hex` (hai `out.<loại>` gọi nhau) đỏ ở CQRS; `lechloi` (`application` phụ thuộc `inbound`) đỏ `loiKhongPhuThuocAdapter` ở Hexagonal và CQRS; `lechshared` đỏ `sharedDocLap`; `nhieuapp` tập `core+api` xanh, `core+worker` đỏ; fixture CQRS có `application.exception`, `application.policy` xanh `moiLopThuocMotTang`.
- [ ] **Step 2:** Chạy `mvn -q -f docs/requests/2026-12-24-template-structure-compare/research/spike-java/pom.xml clean test`, thấy test mới đỏ hoặc xanh giả đúng như design dự đoán; ghi `red:` vào ledger.
- [ ] **Step 3:** Sửa ba file rule theo bảng "Rule và fixture" của design.
- [ ] **Step 4:** Chạy lại lệnh Step 2: exit 0, mọi test cũ + mới xanh.
- [ ] **Step 5:** Commit qua `core:git-workflow`.

### Task 2: Rule + fixture Onion, Clean; README và run.md
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.2, AC5.1, AC6.1
**Files:**
- Modify: `plugins/backend/templates/structure/rules/java-spring/OnionArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/CleanArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/README.md`
- Create: fixture `S/src/main/java/com/fixture/{lechinbound/{onion,clean},lechadapter/{onion,clean}}/…`; Modify: `S/src/main/java/com/fixture/{dungonion,dungclean}/…`
- Modify: `docs/requests/2026-12-24-template-structure-compare/research/spike-java/run.md`
- Test: `docs/requests/2026-12-24-template-structure-compare/research/spike-java/src/test/java/com/example/architecture/RulesFixtureTest.java`

**Interfaces:**
- Consumes: không có
- Produces: `adapterRaKhongGoiLanNhau` (Onion, Clean), `inboundKhongGoiAdapterRa` (Onion)

- [ ] **Step 1:** Viết fixture + test: `lechinbound.onion` đỏ `inboundKhongGoiAdapterRa`; `lechinbound.clean` đỏ `adapterVaoKhongGoiAdapterRa`; `lechadapter.onion`, `lechadapter.clean` đỏ `adapterRaKhongGoiLanNhau`; `dungonion` có adapter dùng `infrastructure.config` và `infrastructure.inbound` xanh; `dungclean` có `adapter/in/messaging` xanh.
- [ ] **Step 2:** Chạy lệnh Maven ở Global Constraints, thấy test mới đỏ hoặc xanh giả; ghi `red:`.
- [ ] **Step 3:** Sửa hai file rule (nếu `SliceRule.ignoreDependency` không chạy được thì liệt kê package adapter ra, theo rủi ro trong design); cập nhật `README.md` (rule mới, test mỗi app khi nhiều deployable) và `run.md` (50 test, bảng gói fixture mới).
- [ ] **Step 4:** Chạy lại: exit 0, đúng 50 test.
- [ ] **Step 5:** Commit qua `core:git-workflow`.

### Task 3: Template Hexagonal + DDD
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2, AC2.1, AC3.1, AC3.2, AC3.3, AC4.1
**Files:**
- Modify: `plugins/backend/templates/architecture/java-hexagonal-ddd.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `inboundKhongGoiAdapterRa`, `adapterKhongVongLan`
- Produces: không có

- [ ] **Step 1:** Khối `HEXAGONAL-TREE`: thêm `billing-inbound/` (tuỳ chọn), `billing-event-contract/` (tuỳ chọn), `db/migration/V1__init.sql` dưới `billing-infrastructure/src/main/resources/`, `application/exception/`, `application/policy/`, ví dụ `port/in/*Query`, `*Result`, `port/out/Page`. Vai trò module, bảng `HEXAGONAL-DEPS` (hàng `billing-inbound`, `billing-event-contract`, `flyway-core` ở infrastructure), mục ArchUnit nêu `inboundKhongGoiAdapterRa`.
- [ ] **Step 2:** Thêm hai mục H3 `Biến thể: nhiều deployable…` và `Biến thể: adapter ra theo công nghệ…` theo P3, P4 của design (điều kiện dùng, tên module, package giữ nguyên, rule).
- [ ] **Step 3:** Thêm assert pin cho Hexagonal: hai tiêu đề biến thể, node `billing-inbound`, `billing-event-contract`, `db/migration`, `exception`, `policy` trong cây; `names('infrastructure')` thêm `event-contract`; hàng `domain`/`application`/`api-contract` không chứa `event-contract`. Chạy `node test/content/backend-cross-cutting.pin.mjs`, xanh.
- [ ] **Step 4:** Đối chiếu khẳng định với code (bảng `khẳng định → file:line → khớp|lệch`), nhất là tên rule và package.
- [ ] **Step 5:** Commit qua `core:git-workflow`.

### Task 4: Template Hexagonal + CQRS
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2, AC2.1, AC3.1, AC3.2, AC3.3, AC4.1
**Files:**
- Modify: `plugins/backend/templates/architecture/java-hexagonal-cqrs.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `inboundKhongGoiAdapterRa`, `adapterKhongVongLan`
- Produces: không có

- [ ] **Step 1:** Như Task 3 Step 1 cho cây và bảng phụ thuộc CQRS (migration dưới `write/` persistence; kiểu cửa vào là `command/`, `query/`).
- [ ] **Step 2:** Hai mục biến thể như Task 3 Step 2.
- [ ] **Step 3:** Assert pin cho CQRS như Task 3 Step 3; chạy pin, xanh.
- [ ] **Step 4:** Đối chiếu khẳng định với code.
- [ ] **Step 5:** Commit qua `core:git-workflow`.

### Task 5: Template Onion + DDD
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2, AC2.1, AC3.1, AC3.2, AC3.3, AC4.1
**Files:**
- Modify: `plugins/backend/templates/architecture/java-onion-ddd.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `inboundKhongGoiAdapterRa`, `adapterRaKhongGoiLanNhau`
- Produces: không có

- [ ] **Step 1:** Cây Onion: `infrastructure/inbound/{messaging,scheduler}`, `billing-event-contract/` (tuỳ chọn), `db/migration`, `application/exception`, `application/policy`, kiểu cửa vào/ra theo bảng P8. Bảng phụ thuộc, mục ArchUnit nêu hai rule mới.
- [ ] **Step 2:** Hai mục biến thể (P3: tách `billing-web`, `billing-inbound`; P4: chỉ adapter ra tách, package `…infrastructure.<loại>`).
- [ ] **Step 3:** Assert pin Onion (gồm `onionRules.length === 15`); chạy pin, xanh.
- [ ] **Step 4:** Đối chiếu khẳng định với code.
- [ ] **Step 5:** Commit qua `core:git-workflow`.

### Task 6: Template Clean
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2, AC2.1, AC3.1, AC3.2, AC3.3, AC4.1
**Files:**
- Modify: `plugins/backend/templates/architecture/java-clean.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `adapterRaKhongGoiLanNhau`
- Produces: không có

- [ ] **Step 1:** Cây Clean: `adapter/in/{messaging,scheduler}`, `billing-event-contract/` (tuỳ chọn), `db/migration` ở `billing-adapter`, `usecase/exception`, `usecase/policy`, kiểu cửa vào/ra. Bảng phụ thuộc, mục ArchUnit nêu `adapterRaKhongGoiLanNhau`. Giữ ≤ 400 dòng.
- [ ] **Step 2:** Hai mục biến thể (P3: `billing-adapter-web`, `billing-adapter-inbound`; P4: chỉ `adapter/out/*` tách).
- [ ] **Step 3:** Assert pin Clean (gồm `rules.length === 11`); chạy pin, xanh; `wc -l` ≤ 400.
- [ ] **Step 4:** Đối chiếu khẳng định với code.
- [ ] **Step 5:** Commit qua `core:git-workflow`.

### Task 7: ARD, structure-schema, backend-init
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC1.3, AC3.4
**Files:**
- Modify: `plugins/backend/templates/architecture/ARD.md`
- Modify: `plugins/backend/templates/structure/structure-schema.md`
- Modify: `plugins/backend/skills/backend-init/references/new-project-structure.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** ARD mục 5: hàng `:inbound`, `:event-contract` (tuỳ chọn), đoạn hai biến thể trỏ về template, sửa `infrastructure/in/web` cho khớp cây Onion, bỏ khẳng định không điều kiện "`application.yml` chỉ ở `bootstrap`". Mục 6: thêm dòng sơ đồ và mục 6.4 contract bất đồng bộ (chỗ đặt schema, `docs/topics.md`, quan hệ với `api-contract`, consumer khai `<provider>-event-contract` ở adapter, version/tương thích schema).
- [ ] **Step 2:** `structure-schema.md` một dòng; `new-project-structure.md` bước 2 thêm hai module tuỳ chọn và câu hỏi điều kiện cùng câu `shared`/`feign-client`.
- [ ] **Step 3:** Thêm assert pin `AC3.4` (ARD có mục `6.4` nêu `event-contract`, `docs/topics.md`); chạy `node test/content/backend-cross-cutting.pin.mjs`, xanh.
- [ ] **Step 4:** Đối chiếu khẳng định với code.
- [ ] **Step 5:** Commit qua `core:git-workflow`.

### Task 8: Cross-cutting + bump version
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC1.3, AC6.2, AC6.3
**Files:**
- Modify: `plugins/backend/templates/architecture/cross-cutting/configuration.md`
- Modify: `plugins/backend/templates/architecture/cross-cutting/test-layout.md`
- Modify: `plugins/backend/templates/architecture/cross-cutting/exceptions-i18n.md`
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** `configuration.md`: ngoại lệ nhiều deployable (mỗi app một `application.yml`, `billing-wiring.yml` qua `spring.config.import` gắn `[Unverified]`), policy record dựng từ `*Properties`. `test-layout.md`: một gạch đầu dòng dưới bảng Java (không thêm hàng). `exceptions-i18n.md`: exception tầng application kế thừa `KeyedException`, dùng key của BC. Mỗi file ≤ 150 dòng.
- [ ] **Step 2:** Bump `plugins/backend/.manifest.json` `1.23.0` → `1.24.0`; `npm run build`; `node cli/lib/versions.mjs --lock`.
- [ ] **Step 3:** Thêm assert pin `AC1.3` (ARD mục 5, `configuration.md`, `test-layout.md` nêu nhiều deployable); chạy `node test/content/backend-cross-cutting.pin.mjs` và `node test/validate.mjs --only versions`, exit 0.
- [ ] **Step 4:** Đối chiếu khẳng định với code.
- [ ] **Step 5:** Commit qua `core:git-workflow`.
