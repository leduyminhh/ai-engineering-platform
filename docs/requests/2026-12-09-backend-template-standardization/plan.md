# Chuẩn hoá bộ template kiến trúc backend Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Chuẩn hoá 10 mục của người dùng (mapping, folder, Lombok, shared, Feign, test, config, exception theo key, Clean riêng, đổi tên `hexagonal-cqrs`) cho template kiến trúc backend Java/Spring và Python.
**Architecture:** Nội dung chung viết một lần trong `plugins/backend/templates/architecture/cross-cutting/` (8 file); mỗi template kiến trúc chỉ thêm chỗ đặt riêng; rule chung một file Java (`CrossCuttingArchitectureTest`) và contract trong các `.importlinter`; `structure-tool.mjs` nhận kiến trúc mới. Spike Maven (project tạm lưu ở `research/spike-java/`) chứng minh khuôn mã và rule trước khi viết tài liệu.
**Tech Stack:** Markdown, Java 17 + Spring Boot 3.3 + Lombok + MapStruct + ArchUnit 1.3.0 (JDK 21, Maven 3.9.9 trên máy), Node ESM không phụ thuộc (`structure-tool.mjs`, `test/*.mjs`), Python (chỉ viết, không chạy được).
**Spec:** design.md
**Requirement:** không có
**Điều kiện đã đủ:** `claude/be-placement-gate-b3d69d` đã merge vào master (`e7191072`, backend 1.20.3) và master đã gộp vào nhánh này; plan xây tiếp trên định nghĩa mapper J1/J2/P1, rule M1/M3/`mapperChiONgoai`, `check-placement` và `ARD.md` mục 9 của nhánh đó, không làm lại.

## Bản đồ file
Quy ước viết tắt: `T/` = `plugins/backend/templates/architecture/`; `R/` = `docs/requests/2026-12-09-backend-template-standardization/research/`; `RULES/` = `plugins/backend/templates/structure/rules/`; `S/` = `plugins/backend/skills/`.

| File | Trách nhiệm | Task |
|---|---|---|
| `R/baseline.md` | Số baseline sau khi `be-placement-gate` merge | Task 1 |
| `R/spike-java/**` (pom, fixture đúng/vi phạm, `run.md`), `R/spike-java.md` | Project Maven tạm chạy lại được, kết quả từng lần chạy | Task 2–5, 15, 31 |
| `RULES/java-spring/CrossCuttingArchitectureTest.java` | Rule chung Lombok, config, exception, shared (cả 4 kiến trúc) | Task 3 |
| `R/clean-architecture.md` | Research chuẩn Clean Architecture, nguồn → chỗ áp | Task 6 |
| `T/cross-cutting/mapping.md`, `lombok.md` | Khuôn J1/J2/P1; chính sách Lombok | Task 7 |
| `T/cross-cutting/shared-module.md`, `feign-contract.md` | Module `shared`, `<bc>-feign-client` | Task 8 |
| `T/cross-cutting/configuration.md`, `exceptions-i18n.md` | env → properties → JavaClass; exception theo key | Task 9 |
| `T/cross-cutting/test-layout.md` | Bảng test theo kiến trúc | Task 10 |
| `T/cross-cutting/README.md` | Mục lục + bảng loại file → thư mục | Task 23 |
| `test/content/backend-cross-cutting.pin.mjs` | Pin cấu trúc cho mọi AC nội dung | Task 7–10, 16–23 |
| `T/java-hexagonal-cqrs.template.md`, `T/python-hexagonal-cqrs.template.md` (đổi tên) | Tách khỏi "clean" | Task 11, 19, 22 |
| `T/java-hexagonal-ddd.template.md`, `T/java-onion-ddd.template.md` | Cây + bảng phụ thuộc + quy ước chung | Task 11, 18, 20 |
| `T/python-hexagonal-ddd.template.md`, `T/python-onion-ddd.template.md` | Như trên cho Python | Task 12, 21 |
| `T/java-clean.template.md`, `T/python-clean.template.md` | Template Clean mới | Task 16, 17 |
| `T/ARD.md`, `T/architecture-guide.html`, `plugins/backend/shared/principles.md` | Tên mới, hàng Clean, bảng module, mục 6.2, mục 8 | Task 12, 24 |
| `plugins/backend/templates/structure/structure-tool.mjs`, `structure-schema.md`, `test/structure-arch.test.mjs`, `package.json` | Arch `hexagonal-cqrs`/`clean`, alias, `check-tests` | Task 13, 30 |
| `RULES/python/*.importlinter`, `RULES/python/README.md` | `clean.importlinter`, contract config/shared | Task 14 |
| `RULES/java-spring/CleanArchitectureTest.java`, `RULES/java-spring/README.md` | Rule Clean, bảng ánh xạ | Task 15 |
| `S/backend-init/SKILL.md`, `references/new-project-structure.md` | Kiểu mới, hỏi shared/feign, thư mục test, hạ tầng kỹ thuật | Task 25 |
| `S/backend-implement/SKILL.md`, `references/{slice-workflow,use-case-intake,checklist}.md` | Tên mới, Lombok, config, exception, test | Task 26 |
| `S/backend-migrate-architecture/{SKILL.md,README.md}`, `references/migration-heuristic.md`, `test/routing/backend-migrate-architecture.json` | Đích Clean, tên mới, routing | Task 27 |
| `S/backend-testing/SKILL.md`, `S/backend-code-review/references/review-output-template.md` + hạng mục soát, `S/backend-api-contract/SKILL.md`, `S/backend-refactor/SKILL.md` | Trỏ `cross-cutting/` | Task 28 |
| `plugins/engineering/skills/engineering-convention-enforce/references/structure-rules.md` | Đổi chữ khi có tên cũ | Task 29 |
| `plugins/backend/.manifest.json`, `plugins/_versions.lock.json` | Bump + lock | Task 32 |

## Global Constraints
- Tiếng Việt có dấu, UTF-8 không BOM, LF; tên file, khoá, mã bằng tiếng Anh; domain ví dụ là `billing` (contract `57` cấm tên riêng của project nguồn).
- Mỗi file `cross-cutting/*` ≤ 150 dòng, phần Java trước, phần Python sau; mỗi khối mã ≤ 30 dòng không rỗng (kể cả `import`); mã chỉ minh hoạ cơ chế, không phải skeleton đầy đủ.
- Khối mã hoặc bảng mà pin cần đọc được đặt ngay sau một dòng `<!-- block:<ID> -->` (ID: `J1`, `J2`, `P1`, `LOMBOK-CONFIG`, `PROPS`, `KEYED`, `HANDLER`, …). Tiêu đề bảng cố định: `| Loại file |` (README, 8 cột đường dẫn: onion-ddd, hexagonal-ddd, hexagonal-cqrs, clean × Java/Python), `| Loại test |` (test-layout).
- Mọi `.md` mới trong `plugins/` không chứa câu "duyệt diff trước (khi) commit" (`test/contract/30-templates.contract.mjs:216-232`).
- Kiến trúc mới: `hexagonal-cqrs`, `clean` (tầng `entity`/`usecase`/`adapter`/`framework`); `hexagonal-clean-cqrs` chỉ còn làm alias có cảnh báo ở `structure-tool.mjs`, `structure-schema.md`, `test/structure-arch.test.mjs`.
- Quyết định đã chốt: Clean Java một module `adapter` (ArchUnit ép `adapter.in.web` ↮ `adapter.out.persistence`); `i18n/` nằm ở resources của module web (Hexagonal/CQRS `webapi`, Onion `infrastructure`, Clean `adapter`); `bootstrap` chỉ giữ `application.yml`; `shared` mặc định có, `feign-client` tuỳ chọn; interface `@FeignClient` luôn khai riêng trong `<bc>-feign-client`.
- Spike Java: project tạm ở `R/spike-java/` (có `.gitignore` chứa `target/`), `run.md` ghi lệnh và kết quả mong đợi (đúng exit 0, vi phạm exit khác 0); chạy `mvn -q -f <pom> test`, một lệnh mỗi lần gọi; không có mạng tải dependency thì ghi `not_run` kèm lỗi thật. Python: mọi bằng chứng `not_run`, không có Python trên máy.
- Không đụng định nghĩa mapper J1/J2/P1, kiểu biên, rule M1/M3/`mapperChiONgoai`, `check-placement`, `SUFFIX_KIND`/`HOLDS_KINDS` của `be-placement-gate`; chỉ trỏ tới chúng. Rule Clean mới (`CleanArchitectureTest`, `clean.importlinter`) phải có đủ bộ rule mapper tương đương ba file Java/Python hiện có, với tên gói của Clean.
- `shared` và `feign-client` là module Maven mới thuộc nhãn N4 của `ARD.md` mục 9 (AI không tự tạo khi implement): chỉ `backend-init` dựng lúc khởi tạo project hoặc người chốt; tài liệu ghi rõ điều này.
- Commit qua `core:git-workflow` (`git commit -F`, header Conventional Commits tiếng Anh, body tiếng Việt, không `Co-Authored-By`); không push; không merge khi chưa có xác nhận; không chạy `node scripts/routing-score.mjs --lock`.
- Chạy `node test/validate.mjs --build` sau Task có đổi file chiếu (build trước bằng `npm run build`); bump version chỉ ở Task 32.

## Review Focus
1. Bảng "loại file → thư mục" lệch cây template: test nội dung hai chiều ở Task 23 (AC2.2) bắt từng cặp lệch.
2. Rule ArchUnit báo giả hoặc đỏ trên khung rỗng: Task 3 và Task 15 chạy cả khung rỗng lẫn fixture vi phạm; Task 31 chạy lại trên khung dựng từ template.
3. Sót tên cũ `hexagonal-clean-cqrs` sau đổi tên: Task 11–12 sửa link, Task 29 chạy lại lệnh grep của AC10.2.
4. Contract Python chưa từng chạy: Task 14 chỉ khoá sự có mặt và tên contract bằng test nội dung, ghi `not_run` và fixture dự kiến.
5. Điểm routing tụt do `description` mới: Task 27 chạy `routing-score.mjs` trước và sau, bỏ positive mới nếu tụt dưới ngưỡng.

### Task 1: Điều kiện, merge master và đo baseline mới
**Kind:** TOOLING
**TDD:** không — việc đo và ghi số, không có logic mới
**Ước lượng:** 20'
**Phủ AC:** AC11.5
**Files:**
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/baseline.md`
- Modify: `docs/requests/2026-12-09-backend-template-standardization/design.md`
- Test: `docs/requests/2026-12-09-backend-template-standardization/research/baseline.md`

**Interfaces:**
- Consumes: không có
- Produces: `research/baseline.md` (số pass/fail từng suite sau khi `be-placement-gate` merge), số dòng/tên file đã đọc lại

- [ ] **Step 1:** Xác nhận `git merge-base --is-ancestor e7191072 HEAD` exit 0 và `plugins/backend/.manifest.json` ≥ 1.20.3 (master đã gộp vào nhánh ở commit `chore(merge)`); chưa thì merge `master` qua `core:git-workflow`. Master đã đi tiếp quá `e7191072` thì gộp lại trước khi code.
- [ ] **Step 2:** Đọc lại các số dòng và tên file design nêu theo bản sau merge: `ARD.md` mục 4/5/6/8/9 (mục 9 mới), ba `*ArchitectureTest.java` (đã có M1/M3), `structure-tool.mjs` (`ARCHS`, `ROOT_LAYERS`, `HOLDS_KINDS`, `check-placement`), `backend-init/SKILL.md`, `review-dimensions.md` (Trục 2); sửa trong `design.md` chỗ nào đã lệch.
- [ ] **Step 3:** Chạy `npm run build`, rồi `node test/validate.mjs --build`, rồi từng suite còn lại của `npm test` (một lệnh một lần); ghi vào `research/baseline.md` bảng `suite | pass | fail | exit`. Mong đợi: chỉ ca `P4e AC1.3` đỏ (đối chiếu số này, không dùng số của lần đo trước merge).
- [ ] **Step 4:** Commit `docs(backend): record baseline after placement-gate merge`.

### Task 2: Spike A — khuôn mapping J1 và J2 biên dịch được
**Kind:** TOOLING
**TDD:** không — spike chứng minh khuôn mã; test JUnit của spike là bằng chứng, không phải sản phẩm
**Ước lượng:** 30'
**Phủ AC:** AC1.2
**Files:**
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/pom.xml`
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/.gitignore`
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/src/main/java/com/acme/billing/mapping/` (J1 `InvoiceEntityMapper`, J2 `InvoiceRowMapper`)
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java.md`
- Test: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/src/test/java/com/acme/billing/mapping/MappingTest.java`

**Interfaces:**
- Consumes: không có
- Produces: khuôn `InvoiceEntityMapper` (`@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)`), `InvoiceRowMapper` (class `final`, không Spring/MapStruct), `research/spike-java/run.md`

- [ ] **Step 1:** Dựng pom (Spring Boot 3.3, Java 17, Lombok `provided`, `lombok-mapstruct-binding`, MapStruct + processor theo thứ tự Lombok trước) và `.gitignore` chứa `target/`.
- [ ] **Step 2:** Viết `MappingTest` hai test đỏ (mapper chưa có): J1 map record↔entity có Lombok `@Getter`/`@Setter`, J2 map một `Object[]`/row thủ công.
- [ ] **Step 3:** Viết hai mapper; chạy `mvn -q -f <pom> test`, mong đợi exit 0 và `Tests run: 2` ở `target/surefire-reports`.
- [ ] **Step 4:** Ghi `run.md` (lệnh, kết quả mong đợi) và mục "Spike A" trong `spike-java.md` (lệnh, exit code, số test, JDK/Maven); lỗi tải dependency thì ghi `not_run` kèm lỗi thật.
- [ ] **Step 5:** Commit `docs(backend): spike MapStruct and plain mapper templates`.

### Task 3: Spike B — rule chung Lombok, config, exception, shared
**Kind:** TOOLING
**TDD:** không — rule ArchUnit được kiểm bằng fixture vi phạm chạy Maven (repo không có khung test Java)
**Ước lượng:** 30'
**Phủ AC:** AC3.2, AC4.3, AC7.2, AC8.4
**Files:**
- Create: `plugins/backend/templates/structure/rules/java-spring/CrossCuttingArchitectureTest.java`
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/fixtures/` (khung đúng + bốn fixture vi phạm: `@Data` ở domain/entity, `@Value`/`Environment`/`System.getenv` ngoài `..config..`, `shared` import domain/Spring + util không `final`, exception không kế thừa `KeyedException`)
- Modify: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java.md`
- Test: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/fixtures/run.md`

**Interfaces:**
- Consumes: `research/spike-java/pom.xml` (Task 2)
- Produces: `CrossCuttingArchitectureTest` với các rule `lombok_data_setter_khong_o_domain`, `lombok_data_equals_khong_o_entity`, `config_chi_trong_goi_config`, `shared_doc_lap`, `util_tinh_final_private_ctor`, `exception_phai_co_key`; cú pháp ArchUnit đã xác minh (`callMethod`, `haveOnlyPrivateConstructors`, kiểm `@Value`)

- [ ] **Step 1:** Viết khung tuân thủ và bốn fixture vi phạm; chạy từng fixture khi chưa có rule, mong đợi xanh (chưa bắt được gì, chứng minh cần rule).
- [ ] **Step 2:** Viết `CrossCuttingArchitectureTest.java` (mọi rule có thể rỗng dùng `allowEmptyShould(true)`, comment lý do bằng tiếng Việt); `base package` dùng placeholder `com.example` như ba file rule hiện có.
- [ ] **Step 3:** Chạy `mvn -q -f <pom> test` trên khung đúng (exit 0) rồi từng fixture vi phạm (exit khác 0, output nêu đúng lớp); ghi vào `spike-java.md` mục "Spike B" kèm cú pháp ArchUnit nào chạy được, cái nào không (gỡ `[Unverified]` ở design nếu đã xác minh).
- [ ] **Step 4:** Chạy `node test/validate.mjs --only templates` (hoặc `--build`) xác nhận không rule nào vi phạm contract template; commit `feat(backend): add cross-cutting ArchUnit rules`.

### Task 4: Spike C — exception theo key và locale mặc định `vi`
**Kind:** TOOLING
**TDD:** không — spike chứng minh cơ chế; MockMvc test là bằng chứng
**Ước lượng:** 30'
**Phủ AC:** AC8.2, AC8.3
**Files:**
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/src/main/java/com/acme/billing/web/` (`KeyedException`, `ErrorKey`, `ApiExceptionHandler`, `LocaleConfig`)
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/src/main/resources/i18n/messages_vi.properties`
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/src/main/resources/i18n/messages_en.properties`
- Modify: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java.md`
- Test: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/src/test/java/com/acme/billing/web/ErrorMessageTest.java`

**Interfaces:**
- Consumes: `research/spike-java/pom.xml` (Task 2)
- Produces: khuôn `KeyedException(ErrorKey key, Object... args)` (không constructor nhận `String` thông báo), `ApiExceptionHandler` (nơi duy nhất gọi `MessageSource`), cấu hình `spring.messages.basename=i18n/messages`, `fallback-to-system-locale=false`, `AcceptHeaderLocaleResolver` mặc định `vi`; test `MessageKeysTest` (mọi giá trị enum có trong `messages_vi`)

- [ ] **Step 1:** Viết `ErrorMessageTest` đỏ: không `Accept-Language` → tiếng Việt; `en` → tiếng Anh; `fr` → tiếng Việt; status theo loại exception; kèm `MessageKeysTest` thêm một enum thiếu key để thấy đỏ.
- [ ] **Step 2:** Viết lớp và bundle cho tới khi xanh; xoá key thử để xác nhận `MessageKeysTest` đỏ và nêu key thiếu, rồi trả lại.
- [ ] **Step 3:** Ghi kết quả (lệnh, exit code, số test) vào `spike-java.md` mục "Spike C".
- [ ] **Step 4:** Commit `docs(backend): spike key-based exception messages with vi default`.

### Task 5: Spike D — module Feign client
**Kind:** TOOLING
**TDD:** không — spike trả lời giả định `[Unverified]` về Feign và `@HttpExchange`
**Ước lượng:** 30'
**Phủ AC:** AC5.3
**Files:**
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/src/main/java/com/acme/billing/feign/` (`BillingFeignClient`, `BillingFeignConfig`, `FeignErrorDecoder`)
- Modify: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/pom.xml`
- Modify: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java.md`
- Test: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/src/test/java/com/acme/billing/feign/BillingFeignClientTest.java`

**Interfaces:**
- Consumes: `KeyedException`, `ErrorKey` (Task 4)
- Produces: khuôn `@FeignClient` dùng DTO của `api-contract`, `ErrorDecoder` dịch lỗi HTTP thành `KeyedException`, kết luận "Feign có dùng lại được `@HttpExchange` hay không"

- [ ] **Step 1:** Viết `BillingFeignClientTest` đỏ với server giả trên localhost (WireMock hoặc `MockWebServer`): gọi thành công và gọi 404 → `KeyedException`.
- [ ] **Step 2:** Viết client, config và decoder; thử thêm một interface `@HttpExchange` và ghi Feign có hiểu nó không (không sửa AC5.1 theo kết quả).
- [ ] **Step 3:** Chạy `mvn -q -f <pom> test`, ghi mục "Spike D" gồm kết luận về `@HttpExchange` (gỡ hoặc giữ `[Unverified]` trong design theo kết quả).
- [ ] **Step 4:** Commit `docs(backend): spike Feign client module`.

### Task 6: Research chuẩn Clean Architecture
**Kind:** TOOLING
**TDD:** không — tài liệu nghiên cứu
**Ước lượng:** 30'
**Phủ AC:** AC9.4
**Files:**
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/clean-architecture.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `research/clean-architecture.md` (≥ 3 nguồn; bảng `khái niệm → nguồn → áp vào template ở đâu` cho bốn vòng, Dependency Rule, Input/Output Boundary, Presenter, ViewModel, Gateway, Main/Plugin)

- [ ] **Step 1:** Tìm và đọc ≥ 3 nguồn bằng công cụ web: nguồn chính của Martin (bài viết "The Clean Architecture" và/hoặc sách), một tài liệu Java/Spring thực hành, một tài liệu Python thực hành; ghi URL hoặc tên sách/chương. Không tìm được nguồn cho một khái niệm thì gắn `[Unverified]`.
- [ ] **Step 2:** Viết file ≤ 120 dòng, mỗi khái niệm một dòng "nguồn → áp vào template ở đâu" (cây `entity`/`usecase`/`adapter`/`framework`, Boundary, Presenter), kèm quyết định nào của design (một module `adapter`) lệch nguồn và vì sao.
- [ ] **Step 3:** Tạo `test/content/backend-cross-cutting.pin.mjs` với helper đọc file và khối `block`; thêm assertion AC9.4 phần file này (tồn tại, ≥ 3 dòng nguồn, ≤ 120 dòng); chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh phần này.
- [ ] **Step 4:** Commit `docs(backend): research Clean Architecture standard for new templates`.

### Task 7: Tài liệu mapping và Lombok
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC3.1
**Files:**
- Create: `plugins/backend/templates/architecture/cross-cutting/mapping.md`
- Create: `plugins/backend/templates/architecture/cross-cutting/lombok.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: khuôn đã chạy ở Task 2 (`InvoiceEntityMapper`, `InvoiceRowMapper`); chính sách Lombok ở D7 của design
- Produces: `cross-cutting/mapping.md` (khối J1, J2, P1), `cross-cutting/lombok.md` (bảng annotation theo tầng, khối `LOMBOK-CONFIG`, đoạn pom)

- [ ] **Step 1:** Thêm assertion đỏ vào pin: `mapping.md` có đúng ba khối `J1`/`J2`/`P1`, mỗi khối ≤ 30 dòng không rỗng, J1 chứa `componentModel = "spring"` và `unmappedTargetPolicy`, J2 không chứa `org.springframework`/`org.mapstruct`; `lombok.md` có bảng đủ 6 tầng, khối `LOMBOK-CONFIG`, từ khoá `provided` và `lombok-mapstruct-binding`, câu nêu chỉ áp khi dùng Spring Boot.
- [ ] **Step 2:** Viết hai file (mã J1/J2 lấy từ Task 2, rút gọn; P1 là module hàm Python; mỗi khuôn có dòng "Dùng khi"; trỏ định nghĩa mapper của `ARD.md` mục 5 thay vì chép).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 4:** Đối chiếu khẳng định với code: mỗi chú thích Lombok, thuộc tính MapStruct, thứ tự processor nêu trong hai file được grep trong `research/spike-java/pom.xml` và mã Task 2; ghi bảng `khẳng định → file:line → khớp|lệch`, sửa dòng lệch.
- [ ] **Step 5:** Commit `docs(backend): add mapping and Lombok cross-cutting templates`.

### Task 8: Tài liệu shared và Feign contract
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC4.2, AC5.2
**Files:**
- Create: `plugins/backend/templates/architecture/cross-cutting/shared-module.md`
- Create: `plugins/backend/templates/architecture/cross-cutting/feign-contract.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: rule `shared_doc_lap`, `util_tinh_final_private_ctor` (Task 3); khuôn Feign và kết luận `@HttpExchange` (Task 5)
- Produces: `cross-cutting/shared-module.md`, `cross-cutting/feign-contract.md`

- [ ] **Step 1:** Thêm assertion đỏ: `shared-module.md` có các mục "Được chứa", "Không được chứa", quy ước util tĩnh (`final`, constructor `private`), điều kiện lên `common-*` và trỏ `ARD.md` mục 6; `feign-contract.md` có cấu trúc module, toạ độ + semver trỏ mục 6.1, `@EnableFeignClients` chỉ ở consumer, `*Properties`, `ErrorDecoder`, dòng so sánh `HttpServiceProxyFactory`.
- [ ] **Step 2:** Viết hai file; nội dung Feign ghi đúng kết luận spike Task 5; phần Python của `feign-contract.md` ghi "không áp dụng" kèm lý do.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 4:** Đối chiếu khẳng định với code/spike (tên rule, cú pháp, kết luận Feign) bằng grep; ghi bảng khớp/lệch, sửa dòng lệch.
- [ ] **Step 5:** Commit `docs(backend): add shared module and Feign contract templates`.

### Task 9: Tài liệu cấu hình và exception theo key
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC7.1, AC8.1
**Files:**
- Create: `plugins/backend/templates/architecture/cross-cutting/configuration.md`
- Create: `plugins/backend/templates/architecture/cross-cutting/exceptions-i18n.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: rule `config_chi_trong_goi_config`, `exception_phai_co_key` (Task 3); khuôn `KeyedException`, `ApiExceptionHandler`, `MessageKeysTest` (Task 4)
- Produces: `cross-cutting/configuration.md` (khối `PROPS`, `application.yml` mẫu, `.env.example`, Python `BaseSettings`), `cross-cutting/exceptions-i18n.md` (khối `KEYED`, `HANDLER`, bundle, locale `vi`, body lỗi `{code, message, traceId}`, phần Python)

- [ ] **Step 1:** Thêm assertion đỏ cho mọi hạng mục của AC7.1 và AC8.1 (khối theo nhãn, từ khoá `app.<nhóm>.<khoá>`, `${`, `.env.example`, `BaseSettings`, `messages_vi`, `fallback-to-system-locale`, `Accept-Language`, `os.environ` + lệnh grep và giới hạn của import-linter).
- [ ] **Step 2:** Viết hai file theo D5 và D6 của design (tiền tố `app.` khớp `backend-migrate-vault-consul`; ghi chú overlay eGov là giả định chưa kiểm `[Unverified]`).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 4:** Đối chiếu khẳng định (tên thuộc tính Spring, tên lớp, giá trị mặc định) với mã spike Task 4 và `classification-heuristic.md:53`; ghi bảng khớp/lệch, sửa dòng lệch.
- [ ] **Step 5:** Commit `docs(backend): add configuration and key-based exception templates`.

### Task 10: Tài liệu bố trí test
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC6.1
**Files:**
- Create: `plugins/backend/templates/architecture/cross-cutting/test-layout.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `cross-cutting/test-layout.md` (bảng `| Loại test |` cho 4 kiến trúc × 2 stack, đoạn pom surefire/failsafe, marker pytest)

- [ ] **Step 1:** Thêm assertion đỏ: bảng có tiêu đề `| Loại test |`, đủ 7 loại (unit lõi, use case mock port, adapter persistence, adapter client ra, web slice, kiến trúc, context toàn app), có cột module/thư mục, hậu tố `*Test`/`*IT`, lệnh chạy; đủ 4 kiến trúc cho Java và Python; có `--strict-markers`.
- [ ] **Step 2:** Viết file (Onion: web slice ở `infrastructure`; Hexagonal/CQRS: `webapi`; Clean: `adapter`).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh; commit `docs(backend): add test layout template per architecture`.

### Task 11: Đổi tên template CQRS và sửa link Java
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC10.1
**Files:**
- Modify: `plugins/backend/templates/architecture/java-hexagonal-clean-cqrs.template.md` (git mv → `java-hexagonal-cqrs.template.md`)
- Modify: `plugins/backend/templates/architecture/python-hexagonal-clean-cqrs.template.md` (git mv → `python-hexagonal-cqrs.template.md`)
- Modify: `plugins/backend/templates/architecture/java-hexagonal-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/java-onion-ddd.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: hai file `*-hexagonal-cqrs.template.md` (tiêu đề "Hexagonal + CQRS", không còn chữ "Clean" trong tiêu đề/Summary/Context), link trong hai template Java còn lại đã trỏ tên mới

- [ ] **Step 1:** Thêm assertion đỏ: hai file mới tồn tại, hai file cũ không còn, `grep` không còn `clean-cqrs.template.md` trong sáu template.
- [ ] **Step 2:** `git mv` hai file; sửa tiêu đề, `Summary`, `Context`, `References`, `Related` của hai file đó; sửa link ở `java-hexagonal-ddd` và `java-onion-ddd` (dòng `Related`).
- [ ] **Step 3:** Chạy pin (xanh phần này) và `git log --follow --oneline -1 -- plugins/backend/templates/architecture/java-hexagonal-cqrs.template.md`, mong đợi in ≥ 1 commit cũ.
- [ ] **Step 4:** Commit `refactor(backend): rename hexagonal-clean-cqrs templates to hexagonal-cqrs`.

### Task 12: Sửa link Python, ARD và guide HTML sang tên mới
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC10.1, AC10.3
**Files:**
- Modify: `plugins/backend/templates/architecture/python-hexagonal-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/python-onion-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/ARD.md`
- Modify: `plugins/backend/templates/architecture/architecture-guide.html`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: hai file `*-hexagonal-cqrs.template.md` (Task 11)
- Produces: ARD và guide HTML dùng `hexagonal-cqrs` (chưa thêm hàng Clean — Task 24)

- [ ] **Step 1:** Thêm assertion đỏ: không còn `clean-cqrs` trong bốn file này; `architecture-guide.html` có "Hexagonal + CQRS" thay "Hexagonal/Clean + CQRS" ở các dòng 269, 409.
- [ ] **Step 2:** Sửa link `Related` hai template Python, `ARD.md:9` và `ARD.md:111`, hai chỗ trong HTML.
- [ ] **Step 3:** Chạy pin, mong đợi xanh; commit `docs(backend): point ARD and guide at hexagonal-cqrs`.

### Task 13: `structure-tool` nhận `hexagonal-cqrs`, `clean` và alias tên cũ
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC9.3
**Files:**
- Modify: `plugins/backend/templates/structure/structure-tool.mjs`
- Modify: `plugins/backend/templates/structure/structure-schema.md`
- Modify: `package.json` (thêm `node test/structure-arch.test.mjs` ngay sau `node test/structure-tool.test.mjs` trong script `test`)
- Test: `test/structure-arch.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `test/structure-arch.test.mjs` (file test mới, tách khỏi `structure-tool.test.mjs` để không xung đột với nhánh `be-placement-gate`); `checkStructure` nhận `arch` ∈ `onion-ddd | hexagonal-ddd | hexagonal-cqrs | clean | layered`; `hexagonal-clean-cqrs` hợp lệ kèm cảnh báo "đã đổi tên thành hexagonal-cqrs"; `ROOT_LAYERS.clean = ['entity','usecase','adapter','framework']`

- [ ] **Step 1:** Viết test đỏ trong `test/structure-arch.test.mjs`: khung `hexagonal-cqrs` và `clean` đúng → không lỗi; thiếu tầng gốc `clean` → cảnh báo, không lỗi; `hexagonal-clean-cqrs` → không lỗi và có cảnh báo đổi tên; `arch` lạ → lỗi. Tạo file test theo mẫu `test/structure-tool.test.mjs` (đọc trước), chạy `node test/structure-arch.test.mjs`, thấy đỏ; nối file vào `package.json`.
- [ ] **Step 2:** Sửa `ARCHS`/`ROOT_LAYERS` trong thân `checkStructure` (giữ hàm tự chứa vì trang editor nhúng bằng `toString()`; không đụng `HOLDS`/`HOLDS_KINDS`, `SUFFIX_KIND`, `check-placement`), thêm xử lý alias; cập nhật bảng `arch` ở `structure-schema.md`.
- [ ] **Step 3:** Chạy `node test/structure-arch.test.mjs` và `node test/structure-tool.test.mjs` (test của placement-gate phải còn xanh), mong đợi cả hai xanh; chạy `node test/validate.mjs --only templates`.
- [ ] **Step 4:** Commit `feat(backend): accept hexagonal-cqrs and clean architectures in structure tool`.

### Task 14: Rule Python — Clean, config và shared
**Kind:** TOOLING
**TDD:** không — import-linter không chạy được trên máy (không có Python); pin khoá tên và sự có mặt của contract
**Ước lượng:** 25'
**Phủ AC:** AC4.3, AC7.3, AC9.2
**Files:**
- Create: `plugins/backend/templates/structure/rules/python/clean.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/onion.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/hexagonal.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/cqrs.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/README.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: định dạng `.importlinter` hiện có, gồm contract `P-M1` (`loi-khong-biet-kieu-bien`) và `M2` (`web-khong-goi-persistence`) của `be-placement-gate`
- Produces: `clean.importlinter` (layers `framework > adapter > usecase > entity`, forbidden framework ở `entity`/`usecase`, cùng hai contract `P-M1`/`M2` viết lại theo tên gói Clean); contract `config-chi-o-config` (`pydantic_settings`, `dotenv` chỉ ở `infrastructure.config`) và `shared-doc-lap` trong 4 file (Clean dùng `adapter.config`/`framework.config`)

- [ ] **Step 1:** Thêm assertion đỏ vào pin: 4 file `.importlinter` có hai contract mới (tên chứa `config-chi-o-config`, `shared-doc-lap`), `clean.importlinter` có `layers` bốn tầng, README Python nêu giới hạn `os.environ` + lệnh grep và `not_run` "chưa chạy thật" cùng fixture dự kiến.
- [ ] **Step 2:** Viết/sửa các file (không chạy được `lint-imports`; giữ cú pháp theo contract sẵn có, không dùng wildcard chưa kiểm).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh; commit `feat(backend): add Python clean contract and config/shared rules`.

### Task 15: Rule ArchUnit Clean và README rule Java
**Kind:** TOOLING
**TDD:** không — kiểm bằng khung rỗng và fixture vi phạm chạy Maven
**Ước lượng:** 30'
**Phủ AC:** AC9.2
**Files:**
- Create: `plugins/backend/templates/structure/rules/java-spring/CleanArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/README.md`
- Modify: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java.md`
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/fixtures-clean/` (khung Clean rỗng + 3 fixture vi phạm)
- Test: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java/fixtures-clean/run.md`

**Interfaces:**
- Consumes: cú pháp ArchUnit đã xác minh ở Task 3; kết luận Task 6 về bốn vòng
- Produces: `CleanArchitectureTest` (layers `framework` → `adapter` → `usecase` → `entity`, `adapter.in.web` ↮ `adapter.out.persistence`, controller không import gateway implementation, no cycle, cộng ba rule mapper `kieuBienChiKhoiTaoTuMapper` (M1), `mapperChiDichDuLieu` (M3), `mapperChiONgoai` viết theo gói Clean: kiểu biên ở `..adapter.in.web..dto..`, `..contract.dto..`, `..adapter.out.persistence..entity..`) với `allowEmptyShould(true)` cho rule có thể rỗng

- [ ] **Step 1:** Dựng khung Clean rỗng và bốn fixture vi phạm (`entity` import `usecase`, `usecase` import `adapter`, controller import gateway implementation, controller `new XResponse(...)` làm M1 đỏ); chạy từng fixture chưa có rule → xanh.
- [ ] **Step 2:** Viết `CleanArchitectureTest.java` (chép khuôn M1/M3/`mapperChiONgoai` từ `HexagonalArchitectureTest.java`, đổi tên gói); chạy `mvn -q -f <pom> test` trên khung rỗng (exit 0, `target/surefire-reports` báo ≥ 3 test) rồi từng fixture (exit khác 0, nêu đúng lớp); ghi mục "Rule Clean" vào `spike-java.md`.
- [ ] **Step 3:** Cập nhật README rule Java (bảng ánh xạ `clean` → `CleanArchitectureTest`, `hexagonal-cqrs` → `CqrsArchitectureTest`, ghi `CrossCuttingArchitectureTest` dùng cho cả 4); commit `feat(backend): add Clean ArchUnit rule`.

### Task 16: Template `java-clean`
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC9.1, AC4.1, AC5.1
**Files:**
- Create: `plugins/backend/templates/architecture/java-clean.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `research/clean-architecture.md` (Task 6); `CleanArchitectureTest` (Task 15); `cross-cutting/*` (Task 7–10)
- Produces: `java-clean.template.md` (module `<bc>-entity`, `<bc>-usecase`, `<bc>-adapter`, `<bc>-framework` + `api-contract`, `shared`, `feign-client` tuỳ chọn; `InputBoundary`/`OutputBoundary`/Presenter/ViewModel/Gateway; bảng "Clean khác Hexagonal ở đâu" ≤ 10 dòng; mục "Quy ước chung áp vào cây này")

- [ ] **Step 1:** Thêm assertion đỏ: đủ H2 như template cùng bộ (`Summary`, `Context`, `Problem`, `Solution`, `Architecture`, `Implementation`, `Standards`, `Best Practices`, `Anti-patterns`, `Examples`, `Checklist`, `References`, `Related`); từ khoá `entity`, `usecase`, `adapter`, `framework`, `Input Boundary`, `Output Boundary`, `Presenter`, `ViewModel`, `Gateway`; bảng dependency có `shared` (không phụ thuộc BC; `domain` tương đương `entity` phụ thuộc nó; `api-contract` không) và `feign-client` chỉ phụ thuộc `api-contract`.
- [ ] **Step 2:** Viết file bám cấu trúc và độ dài của `java-hexagonal-cqrs.template.md` (tham chiếu, không chép), thuật ngữ lấy đúng từ `research/clean-architecture.md`.
- [ ] **Step 3:** Chạy pin, mong đợi xanh; đối chiếu tên rule và package với `CleanArchitectureTest.java` bằng grep, ghi bảng khớp/lệch.
- [ ] **Step 4:** Commit `docs(backend): add Java Clean Architecture template`.

### Task 17: Template `python-clean`
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC9.1, AC4.1
**Files:**
- Create: `plugins/backend/templates/architecture/python-clean.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `java-clean.template.md` (Task 16), `clean.importlinter` (Task 14), `research/clean-architecture.md`
- Produces: `python-clean.template.md` (cây `src/<bc>/{entity,usecase,adapter,framework}`, `shared/`, `tests/`, Pydantic Settings, catalog i18n)

- [ ] **Step 1:** Thêm assertion đỏ như Task 16 cho file Python (cùng bộ H2 và thuật ngữ, trừ phần Maven; có `shared` ở đáy contract `layers`).
- [ ] **Step 2:** Viết file bám `python-hexagonal-cqrs.template.md` về độ dài và mục; thuật ngữ khớp `java-clean`.
- [ ] **Step 3:** Chạy pin, mong đợi xanh; commit `docs(backend): add Python Clean Architecture template`.

### Task 18: Cây `java-hexagonal-ddd`
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC4.1, AC5.1
**Files:**
- Modify: `plugins/backend/templates/architecture/java-hexagonal-ddd.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `cross-cutting/*` (Task 7–10)
- Produces: cây có `<bc>-shared`, `<bc>-feign-client` (nhãn tuỳ chọn), `config/`, `i18n/`, thư mục test; bảng "Chiều phụ thuộc" cập nhật (`shared` không phụ thuộc BC, không Spring; `domain` phụ thuộc `shared`; `api-contract` không; `feign-client` chỉ `api-contract` + `spring-cloud-starter-openfeign`); mục "Quy ước chung áp vào cây này"

- [ ] **Step 1:** Thêm assertion đỏ cho file này (từng dòng bảng phụ thuộc nêu trong AC4.1/AC5.1; có `i18n/`, `config/`, nhãn "tuỳ chọn", mục "Quy ước chung").
- [ ] **Step 2:** Sửa cây, bảng phụ thuộc, vai trò module, thêm mục quy ước chung ngắn trỏ `cross-cutting/`; overlay eGov giữ nguyên.
- [ ] **Step 3:** Chạy pin, mong đợi xanh; commit `docs(backend): add shared, feign-client and cross-cutting layout to Hexagonal Java`.

### Task 19: Cây `java-hexagonal-cqrs`
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC4.1, AC5.1
**Files:**
- Modify: `plugins/backend/templates/architecture/java-hexagonal-cqrs.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `cross-cutting/*`; cách làm ở Task 18
- Produces: như Task 18 cho CQRS (`i18n/` ở `webapi`; `read/` không MapStruct giữ nguyên)

- [ ] **Step 1:** Thêm assertion đỏ như Task 18 cho file này.
- [ ] **Step 2:** Sửa cây, bảng phụ thuộc, thêm mục quy ước chung.
- [ ] **Step 3:** Chạy pin, mong đợi xanh; commit `docs(backend): add shared, feign-client and cross-cutting layout to Hexagonal CQRS Java`.

### Task 20: Cây `java-onion-ddd`
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC4.1, AC5.1
**Files:**
- Modify: `plugins/backend/templates/architecture/java-onion-ddd.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `cross-cutting/*`; cách làm ở Task 18
- Produces: như Task 18 cho Onion (web ở `infrastructure`, `i18n/` ở `infrastructure`; 5 → 7 module)

- [ ] **Step 1:** Thêm assertion đỏ như Task 18 cho file này.
- [ ] **Step 2:** Sửa cây, bảng phụ thuộc, thêm mục quy ước chung.
- [ ] **Step 3:** Chạy pin, mong đợi xanh; commit `docs(backend): add shared, feign-client and cross-cutting layout to Onion Java`.

### Task 21: Cây `python-hexagonal-ddd` và `python-onion-ddd`
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC4.1
**Files:**
- Modify: `plugins/backend/templates/architecture/python-hexagonal-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/python-onion-ddd.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `cross-cutting/*`, contract Python (Task 14)
- Produces: cây có `shared/`, `infrastructure/config/settings.py`, `i18n/` (catalog `vi.json`/`en.json`), `tests/unit`, `tests/integration`; contract `layers` có `shared` ở đáy

- [ ] **Step 1:** Thêm assertion đỏ cho hai file (có `shared/`, `config/settings.py`, `i18n/`, `tests/`, `shared` trong `layers`).
- [ ] **Step 2:** Sửa cây, mục contract import-linter, thêm mục quy ước chung.
- [ ] **Step 3:** Chạy pin, mong đợi xanh; commit `docs(backend): add shared, config, i18n and tests layout to Python Hexagonal and Onion`.

### Task 22: Cây `python-hexagonal-cqrs`
**Kind:** DOCS
**Ước lượng:** 20'
**Phủ AC:** AC4.1
**Files:**
- Modify: `plugins/backend/templates/architecture/python-hexagonal-cqrs.template.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `cross-cutting/*`; cách làm ở Task 21
- Produces: như Task 21 cho CQRS Python

- [ ] **Step 1:** Thêm assertion đỏ như Task 21; **Step 2:** sửa cây và contract; **Step 3:** chạy pin, xanh; commit `docs(backend): add shared, config, i18n and tests layout to Python Hexagonal CQRS`.

### Task 23: `cross-cutting/README.md` và bảng loại file → thư mục
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC2.1, AC2.2
**Files:**
- Create: `plugins/backend/templates/architecture/cross-cutting/README.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: tám cây template Java/Python đã chốt (Task 16–22) và bảy file `cross-cutting/*`
- Produces: `cross-cutting/README.md` (mục lục + bảng `| Loại file |` ≥ 16 hàng × 8 cột đường dẫn)

- [ ] **Step 1:** Thêm assertion đỏ: README có bảng với tiêu đề `| Loại file |`, ≥ 16 hàng, đúng 8 cột đường dẫn; so khớp hai chiều từng đường dẫn trong ô với khối cây thư mục của template ở cột tương ứng (theo đoạn thư mục nguyên vẹn); thư mục `config`, `mapper`, `exception`, `i18n` của cây template mà thiếu hàng bảng thì in cặp lệch.
- [ ] **Step 2:** Viết README từ các cây đã có; chỗ lệch giữa bảng và cây thì sửa cây hoặc bảng theo quyết định đã chốt (không nới test).
- [ ] **Step 3:** Chạy pin, mong đợi xanh; commit `docs(backend): add cross-cutting index and file placement table`.

### Task 24: `ARD.md` và `principles.md`
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC5.2, AC10.3, AC11.1
**Files:**
- Modify: `plugins/backend/templates/architecture/ARD.md`
- Modify: `plugins/backend/shared/principles.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: định nghĩa mục 5 do `be-placement-gate` viết (không sửa), `cross-cutting/README.md`
- Produces: `ARD.md` có hàng Clean ở mục 4 trỏ `<stack>-clean`, hai module `shared` và `feign-client` ở bảng mục 5, mục 6.2 bước 3 nêu cả hai cách (HttpServiceProxyFactory và module Feign), một mục trỏ `cross-cutting/`, mục 8 viết lại theo D9; `principles.md` mục "Khởi tạo & migration" khớp

- [ ] **Step 1:** Thêm assertion đỏ: hàng Clean ở mục 4, đúng một mục trỏ `cross-cutting/`, mục 8 không còn câu "SINH một example… BIÊN DỊCH/CHẠY ĐƯỢC" mà nêu `backend-init` dựng khung + hạ tầng kỹ thuật và example thuộc `backend-implement`, `principles.md` mang cùng ý.
- [ ] **Step 2:** Sửa hai file, chỉ thêm dòng bảng ở mục 5 (không đụng định nghĩa mapper hay mục 9 ngoài một câu: `shared`/`feign-client` là module Maven mới thuộc nhãn N4, do `backend-init` hoặc người chốt dựng).
- [ ] **Step 3:** Đối chiếu khẳng định về `backend-init` với `backend-init/SKILL.md:14-16,58-65,77,82` bằng grep; ghi bảng khớp/lệch; chạy pin, xanh; commit `docs(backend): update ARD with Clean, shared, Feign and init scope`.

### Task 25: Skill `backend-init`
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC6.2, AC10.3, AC11.2
**Files:**
- Modify: `plugins/backend/skills/backend-init/SKILL.md`
- Modify: `plugins/backend/skills/backend-init/references/new-project-structure.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `cross-cutting/{test-layout,README,configuration,exceptions-i18n}.md`; tên kiến trúc mới
- Produces: `backend-init` hỏi kiểu (thêm Clean), hỏi `shared`/`feign-client` (mặc định `shared` có), dựng thư mục test và pom surefire/failsafe, pytest marker, hạ tầng kỹ thuật (`lombok.config`, `application.yml` mẫu, lớp nền exception, bundle `messages_vi`); ánh xạ kiểu → file rule gồm `clean` và `hexagonal-cqrs`

- [ ] **Step 1:** Thêm assertion đỏ: SKILL và reference nhắc `clean`, `hexagonal-cqrs`, `cross-cutting/`, `CleanArchitectureTest`, `clean.importlinter`; không còn `hexagonal-clean-cqrs`; không chứa tiêu đề bảng của `cross-cutting` (chống chép lặp).
- [ ] **Step 2:** Sửa hai file (thân SKILL giữ ≤ 300 dòng; chi tiết ở reference; không thêm câu "duyệt diff trước commit").
- [ ] **Step 3:** Chạy `node test/validate.mjs --build` sau `npm run build`, mong đợi không thêm ca đỏ so với `research/baseline.md`; commit `docs(backend): extend backend-init for Clean, shared, feign-client and test layout`.

### Task 26: Skill `backend-implement`
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC6.3, AC7.4, AC11.2
**Files:**
- Modify: `plugins/backend/skills/backend-implement/SKILL.md`
- Modify: `plugins/backend/skills/backend-implement/references/slice-workflow.md`
- Modify: `plugins/backend/skills/backend-implement/references/use-case-intake.md`
- Modify: `plugins/backend/skills/backend-implement/references/checklist.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `cross-cutting/*`
- Produces: tên `hexagonal-cqrs`/`clean` ở `SKILL.md:31,75` và `slice-workflow.md`; checklist thêm "cấu hình chỉ qua `*Properties`/`Settings`", Lombok theo `lombok.md`, exception có key, test đặt theo `test-layout.md`; dòng "KHÔNG externalize config/secret" làm rõ chỉ cấm chuyển sang Consul/Vault

- [ ] **Step 1:** Thêm assertion đỏ: `grep` `test-layout.md` ≥ 1, `| Loại test |` = 0 trong `plugins/backend/skills/`, dòng checklist mới có mặt, dòng "KHÔNG externalize" nêu `backend-migrate-vault-consul`.
- [ ] **Step 2:** Sửa bốn file, trỏ file thay vì chép bảng.
- [ ] **Step 3:** Chạy pin, xanh; `node test/validate.mjs --build` không thêm ca đỏ; commit `docs(backend): align backend-implement with cross-cutting conventions`.

### Task 27: Skill `backend-migrate-architecture` và routing
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC10.3, AC11.2, AC11.4
**Files:**
- Modify: `plugins/backend/skills/backend-migrate-architecture/SKILL.md`
- Modify: `plugins/backend/skills/backend-migrate-architecture/README.md`
- Modify: `plugins/backend/skills/backend-migrate-architecture/references/migration-heuristic.md`
- Modify: `test/routing/backend-migrate-architecture.json`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `clean`, `hexagonal-cqrs`, `CleanArchitectureTest`
- Produces: kiến trúc đích thêm Clean và Hexagonal + CQRS; `description` ≤ 500 ký tự giữ "Không dùng khi → backend-init"; ≥ 1 positive routing mới "áp clean architecture"

- [ ] **Step 1:** Chạy `node scripts/routing-score.mjs` ghi điểm trước (không `--lock`).
- [ ] **Step 2:** Thêm assertion đỏ (`description` ≤ 500 ký tự, không còn `hexagonal-clean-cqrs`/"Hexagonal/Clean+CQRS", có `clean`); sửa ba file và thêm positive routing.
- [ ] **Step 3:** Chạy lại `node scripts/routing-score.mjs`; điểm dưới ngưỡng `test/routing/rank1.lock.json` thì bỏ positive mới (giữ ngưỡng), ghi điểm trước/sau vào commit body.
- [ ] **Step 4:** Chạy pin, xanh; commit `docs(backend): add Clean target to backend-migrate-architecture`.

### Task 28: Skills `backend-testing`, `backend-code-review`, `backend-api-contract`, `backend-refactor`
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC6.3, AC11.2
**Files:**
- Modify: `plugins/backend/skills/backend-testing/SKILL.md`
- Modify: `plugins/backend/skills/backend-code-review/references/review-output-template.md`
- Modify: `plugins/backend/skills/backend-code-review/references/review-dimensions.md`
- Modify: `plugins/backend/skills/backend-api-contract/SKILL.md`
- Modify: `plugins/backend/skills/backend-refactor/SKILL.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `cross-cutting/*`
- Produces: mỗi skill trỏ `cross-cutting/<file>` liên quan; `review-output-template.md:11` dùng tên mới; hạng mục soát config qua `*Properties`, exception có key, util tĩnh ở `shared`; `backend-api-contract` trỏ `feign-contract.md`

- [ ] **Step 1:** Thêm assertion đỏ: `cross-cutting/` ≥ 1 mỗi file nêu trên (`review-dimensions.md` đủ ba hạng mục soát), không file nào dưới `plugins/backend/skills/` chứa tiêu đề bảng của `cross-cutting/*`.
- [ ] **Step 2:** Sửa năm file; `review-dimensions.md` là file chứa Trục 2 mà `be-placement-gate` đã sửa, thêm hạng mục sau các dòng sẵn có, không viết lại.
- [ ] **Step 3:** Chạy pin, xanh; commit `docs(backend): point review, testing and contract skills at cross-cutting templates`.

### Task 29: Quét tên cũ còn sót
**Kind:** TOOLING
**TDD:** không — việc grep và sửa chữ
**Ước lượng:** 15'
**Phủ AC:** AC10.2, AC10.3
**Files:**
- Modify: `plugins/engineering/skills/engineering-convention-enforce/references/structure-rules.md`
- Test: `test/content/backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: mọi sửa tên ở Task 11–13, 24–28
- Produces: assertion AC10.2 trong pin; `grep -rn "hexagonal-clean-cqrs" . --exclude-dir=docs --exclude-dir=build --exclude-dir=node_modules --exclude-dir=.git` chỉ còn `structure-tool.mjs`, `structure-schema.md`, `test/structure-arch.test.mjs`

- [ ] **Step 1:** Thêm assertion đỏ vào pin: quét `plugins/`, `core/`, `workflows/`, `test/`, `evals/` (trừ `build/`, `docs/`, `node_modules/`) không còn `hexagonal-clean-cqrs` ngoài `structure-tool.mjs`, `structure-schema.md`, `test/structure-arch.test.mjs`, và không còn `clean-cqrs.template.md`.
- [ ] **Step 2:** Chạy `grep -rn "hexagonal-clean-cqrs" . --exclude-dir=docs --exclude-dir=build --exclude-dir=node_modules --exclude-dir=.git`; sửa mọi dòng ngoài ba file được phép (kể cả `structure-rules.md:9` chỉ khi có tên cũ); chạy pin, xanh.
- [ ] **Step 3:** Commit `docs(backend): remove leftover hexagonal-clean-cqrs references`.

### Task 30: `check-tests` (phần cắt được, AC6.4)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC6.4
**Files:**
- Modify: `plugins/backend/templates/structure/structure-tool.mjs`
- Modify: `plugins/backend/templates/structure/structure-schema.md`
- Test: `test/structure-arch.test.mjs`

**Interfaces:**
- Consumes: `structure.json` schema, `checkStructure` (Task 13)
- Produces: lệnh `node structure-tool.mjs check-tests <structure.json> --root <dir>` (exit 0 đúng; exit 1 khi `*IT.java` nằm trong `domain`/`application`/`entity`/`usecase` hoặc file test nằm dưới gói không có trong `structure.json`)

- [ ] **Step 1:** Viết test đỏ ba fixture trong thư mục tạm (đúng; `FooIT.java` ở `domain`; test dưới gói lạ), chạy `node test/structure-arch.test.mjs`, thấy đỏ.
- [ ] **Step 2:** Viết `check-tests` (chỉ đọc đường dẫn, không parse mã; Python: `tests/<unit|integration>/…` phản chiếu `src/<bc>/`); chạy lại, xanh.
- [ ] **Step 3:** Ghi lệnh vào `structure-schema.md`; chạy `node test/validate.mjs --only templates`; commit `feat(backend): add check-tests command to structure tool`. Cắt task này nếu người dùng bỏ AC6.4 khi nghiệm thu.

### Task 31: Chạy thử khung dựng từ template
**Kind:** TOOLING
**TDD:** không — chạy thử tay để thu bằng chứng
**Ước lượng:** 30'
**Phủ AC:** AC6.2, AC9.2
**Files:**
- Modify: `docs/requests/2026-12-09-backend-template-standardization/research/spike-java.md`
- Create: `docs/requests/2026-12-09-backend-template-standardization/research/scaffold-run.md`
- Test: `docs/requests/2026-12-09-backend-template-standardization/research/scaffold-run.md`

**Interfaces:**
- Consumes: `backend-init` bước 2b sau Task 25; template Hexagonal và Clean; rule Task 3, 15
- Produces: `research/scaffold-run.md` (lệnh, kết quả từng bước dựng khung trong thư mục tạm ngoài repo: Hexagonal Java và Clean Java; Python `not_run`)

- [ ] **Step 1:** Trong thư mục tạm ngoài repo, đi theo `references/new-project-structure.md` cho `hexagonal-ddd` rồi `clean` (Java): dựng cây, pom con, thư mục test, chép rule, `mvn -q test`; ghi mỗi `src/test/java/<package>/` có mặt và pom có surefire (`*Test`) + failsafe (`*IT`).
- [ ] **Step 2:** Ghi kết quả (exit code, số test) vào `scaffold-run.md`; lỗi do template thì sửa template và chạy lại, không nới rule.
- [ ] **Step 3:** Commit `docs(backend): record scaffold run for Hexagonal and Clean Java`.

### Task 32: Bump version, lock và chạy toàn bộ suite
**Kind:** TOOLING
**TDD:** không — bump và chạy suite có sẵn
**Ước lượng:** 25'
**Phủ AC:** AC11.3, AC11.5
**Files:**
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `docs/requests/2026-12-09-backend-template-standardization/research/baseline.md`

**Interfaces:**
- Consumes: `research/baseline.md` (Task 1)
- Produces: backend bump lên minor cao hơn bản đang có trên master lúc bump (master hiện 1.20.3, nên tối thiểu 1.21.0; master đã đi tiếp thì cao hơn nữa), lock đồng bộ, bảng suite sau khi xong

- [ ] **Step 1:** Đọc `plugins/backend/.manifest.json` của master hiện tại (`git show master:plugins/backend/.manifest.json`), gộp master vào nhánh nếu có commit mới, bump lên minor cao hơn; chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only versions`, mong đợi exit 0; rồi `node test/validate.mjs --build` và từng suite còn lại của `npm test` (một lệnh một lần).
- [ ] **Step 3:** So với `research/baseline.md`: chỉ ca `P4e AC1.3` được đỏ; ghi bảng sau vào `research/baseline.md` mục "Sau khi xong"; commit `chore(backend): bump version and lock for template standardization`.
