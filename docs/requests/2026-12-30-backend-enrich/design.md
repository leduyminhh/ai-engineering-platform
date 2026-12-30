# Thiết kế: Làm giàu plugin backend (P3a)

- Ngày: 2026-12-30
- Trạng thái: merged c9904f30 (2026-12-30)
- Requirement: không có; nguồn: mục P3a của [lộ trình 2026-12-25-aip-upgrade-roadmap](../2026-12-25-aip-upgrade-roadmap/design.md) (AC4.1, AC4.3 ở [requirement.md](../2026-12-25-aip-upgrade-roadmap/requirement.md)) và nhóm F1–F7 ở [2026-12-09-backend-template-standardization](../2026-12-09-backend-template-standardization/design.md)

## Vấn đề và lý do

- Lộ trình P3a còn thiếu theo mục P3a của design lộ trình: template Python chưa có P5–P8 (consumer, scheduler, migration, contract bất đồng bộ, exception/policy/kiểu đi kèm port); references chưa có authz, truy cập dữ liệu (transaction, locking, phân trang), messaging/outbox/AsyncAPI, resilience/cache; multi-tenant và upload chưa có chỗ đặt; F1–F7 của request chuẩn hoá template 2026-12-09 còn mở.
- Hiện trạng đo 2026-12-30 trong worktree `backend-enrich-p3a` (nhánh `worktree-backend-enrich-p3a`, cắt từ `e597fccf`):
  - Template Java có P3–P8 ở [2026-12-24-java-template-variants](../2026-12-24-java-template-variants/design.md) (inbound module, Flyway, `event-contract`, exception/policy); bốn template `python-*` chỉ có phần cơ bản, không có consumer/scheduler/migration/event-contract/exception tầng application/policy/`Page`.
  - `plugins/backend/skills/*/references/` chỉ có references của từng skill (testing, implement, review, api-contract...); không có bốn chủ đề references P3a. `plugins/backend/templates/architecture/cross-cutting/` có 7 chủ đề nhưng là template chiếu vào project, không phải `references/` của skill.
  - F1: [java-hexagonal-cqrs.template.md](../../../plugins/backend/templates/architecture/java-hexagonal-cqrs.template.md) để `InvoiceView` ở `billing-api-contract/.../contract/dto/` nhưng `InvoiceReadRepository` của `application` trả nó trong khi bảng Chiều phụ thuộc chỉ cho `application` phụ thuộc `domain`; `IssueInvoiceRequest` khai trùng ở `api-contract` (dòng 55) và `web-api/.../invoice/dto/` (dòng 117).
  - F2–F7: chi tiết ở bảng đối chiếu trong `## Thiết kế` (mục **F1–F7**); vài mục đã được sửa một phần ở commit `8def0bd6`/`97f1f73c` (ví dụ khối `[tool.importlinter]` không còn trong `python-hexagonal-cqrs.template.md`, `messages.properties` gốc đã thêm) — khi code đọc lại từng dòng, mục nào không còn thì ghi nhận và giữ pin khóa.
  - Con trỏ output contract sau P3e (kiểm 2026-12-30): `core/principles/workflow-output-contract.md` vẫn chứa phần worker (`Chế độ nhúng`, `agent_result`, `tdd`, `assumptions`, `Khoá bỏ được`) và dòng trỏ sang `core/skills/plan-execution/references/output-contract.md` cho luật của session chính; 5 agent `backend-*.md` và các skill `backend-code-review`, `backend-implement`, `backend-llm-integration` chỉ trỏ `core:principles`, không trỏ đường dẫn cũ bị xoá → con trỏ backend còn đúng, P3a **không sửa `core/`**.
- Ràng buộc đo được (nguồn: design lộ trình, cột P3e `merged 34f5c395`):
  - Floor hiện tại 45.139 ký tự (`node scripts/floor-score.mjs`: baseline 11346, claudeMd 4854, claudeTemplates 3109, skillListing 20236, agentListing 4426, bootstrap 1168, total 45139); trần 48.000; phần P3a được cấp 250 ký tự → ngưỡng P3a `calc: 45139 + 250 = 45389`.
  - Trần `SKILL.md` đã build 12.000 ký tự (ngoại lệ cố định trong `test/skill-size.lock.json` không được tăng: `backend/backend-code-review` 12.748, `backend/backend-llm-integration` 12.825, `backend/backend-migrate-architecture` 15.557, `backend/backend-migrate-vault-consul` 19.663).
  - Routing positive ≥ 90%, negative ≥ 95% (chạy `node scripts/routing-score.mjs`; roadmap ghi P3e đạt 90%/95%). P3a không đổi `description` skill/agent nên dự kiến giữ nguyên.
  - Ước lượng code point của SKILL.md nguồn (đo 2026-12-30, bỏ metadata frontmatter): `backend-implement` ≈ 10.221, `backend-api-contract` ≈ 9.363, `backend-init` ≈ 6.889, `backend-testing` ≈ 9.275, `backend-code-review` ≈ 11.827 (chỉ còn ~170–200 ký tự tới trần nên **không thêm chữ vào SKILL.md của skill này**), các skill khác không đổi.

## Quyết định đã chốt

Người dùng chốt (không hỏi lại):

- **F1 CQRS Java — "Read model vào application":** `InvoiceView` và `InvoiceReadRepository` thuộc `application`; DTO riêng ở `api-contract`; map ở biên web; tách rõ `IssueInvoiceRequest` (chỉ một nơi khai).
- **Ràng buộc lộ trình:** không thêm runtime dependency, không build step mới, không nâng trần floor/cỡ skill, không hạ ngưỡng routing; nhánh đổi nội dung chiếu bump `plugins/backend/.manifest.json` một lần rồi `node cli/lib/versions.mjs --lock`; không push/merge khi người dùng chưa xác nhận; commit không có `Co-Authored-By` (AGENTS.md Safety).
- **AC4.3 không kích hoạt trong P3a:** thiết kế **không thêm skill mới**; mọi nội dung mới gắn vào `references/` hoặc template của skill có sẵn (references không tính vào floor). Nếu G1 đổi ý thêm skill thì phải có fixture routing + mục Verification và floor vẫn trong 250 ký tự (khó, vì mỗi description tối thiểu vài trăm ký tự) — không khuyến nghị.
- **F1–F7, AC4.1:** mọi mục F1–F7 và phạm vi P3a phải có file trong repo hoặc lý do park/bỏ ghi trong design này (bảng **Phạm vi → file / park**).

Quyết định của agent (chờ G1 xác nhận, đều có khuyến nghị đầu bảng ở mục `## Để G1 quyết`):

- Chỗ đặt 5 references mới: 4 chủ đề thực thi ở `plugins/backend/skills/backend-implement/references/practices/` (một thư mục con để SKILL.md chỉ cần một dòng trỏ `references/practices/`), `asyncapi.md` ở `backend-api-contract/references/`; không đưa vào `cross-cutting/` (phải sửa 8 template + pin CROSS).
- Multi-tenant: làm mục ngắn trong `authz.md`; upload: park kèm lý do.
- P6 Python: Alembic, `alembic.ini` + `migrations/` ở gốc project; P7 Python: `docs/contracts/topics.md`, `docs/contracts/events/*.schema.json`, `docs/contracts/asyncapi.yaml`.
- P5 Python Clean: dùng tên vai trò phẳng `adapter/messaging/`, `adapter/scheduler/`, `adapter/publisher/` (khớp `adapter/web`, `adapter/persistence` đang có).
- `ApiExceptionHandler`/`LocaleConfig`/`MessageKeysTest` giao cho `backend-implement` lượt slice đầu; Python `error_handler.py`/catalog của `backend-implement` lượt đầu tương tự.
- F2: giữ `allowEmptyShould(true)` ở mọi rule ranh giới và sửa lại câu nói sai trong `new-project-structure.md`; không thêm rule đặt tên cho Hexagonal (templates đã ghi kiểm bằng review), sửa câu claim nào nói máy ép.

Kiểm thử: TDD (theo mặc định lộ trình, chốt lại ở G1).

## Tiêu chí chấp nhận

### 1. Python template P5–P8, migration, consumer, scheduler

- [ ] **AC1.1** — Given bốn template `plugins/backend/templates/architecture/python-{onion-ddd,hexagonal-ddd,hexagonal-cqrs,clean}.template.md`, When đọc khối cây (`<KIND>-TREE`) và mục Vai trò/Checklist, Then mỗi file có đủ: thư mục inbound consumer (`.../messaging/` với consumer `snake_case.py` và `mapper.py`), thư mục inbound scheduler (`.../scheduler/` với scheduler gọi use case/handler), thư mục outbound messaging có `outbox` (model + relay kỹ thuật), `alembic.ini` + `migrations/versions/` (Alembic), `docs/contracts/topics.md` + `docs/contracts/events/` (schema JSON) + `docs/contracts/asyncapi.yaml`, file exception tầng application/usecase, policy dataclass, `Page` đi kèm port; đường dẫn đúng bảng chọn ở `## Thiết kế` mục 1; mỗi template ≤ 400 dòng (pin `backend-cross-cutting`). Đo bằng pin nội dung đọc khối cây như các pin hiện có.
- [ ] **AC1.2** — Given bốn file `plugins/backend/templates/structure/rules/python/{onion,hexagonal,cqrs,clean}.importlinter`, When chạy kiểm nội dung và (nếu có Python + `import-linter`) chạy `PYTHONUTF8=1 lint-imports` trên fixture tối thiểu, Then cả bốn có contract mới `inbound-khong-goi-outbound` (`type = forbidden`) với nguồn là gói inbound messaging/scheduler và đích là persistence/publisher; fixture đúng exit 0, fixture ngược (consumer import persistence) exit khác 0; lệnh + exit code ghi vào `research/rules-python.md` (thiếu tool → `not_run` + lý do).
- [ ] **AC1.3** — Given `plugins/backend/skills/backend-init/references/new-project-structure.md` bước 1–2 và `backend-init/SKILL.md` bước 2b, When đọc và chạy pin, Then luật cũ "`inbound` và `event-contract` chỉ có ở Java; Python chưa có template" không còn; câu hỏi `inbound` áp cho cả Python (thư mục khi có consumer/scheduler), `event-contract` Python tạo/giữ `docs/contracts/topics.md` + `docs/contracts/events/`; bước 2 dựng node tương ứng và `pyproject.toml` có dependency Alembic/SQLAlchemy ghi chú; pin kiểm câu cấm cũ vắng.
- [ ] **AC1.4** — Given `plugins/backend/templates/architecture/cross-cutting/README.md`, When chạy pin khớp hai chiều bảng `FILE-PLACEMENT` ↔ tám khối cây, Then bảng có hàng cho: inbound consumer/scheduler, outbound messaging/outbox, migration, event contract, exception tầng application/usecase, policy, `Page`, mapper inbound consumer; mọi ô là `—` hoặc đường dẫn có thật trong cây cột tương ứng (cả hai chiều), README ≤ 150 dòng.
- [ ] **AC1.5** — Given `plugins/backend/templates/architecture/cross-cutting/test-layout.md`, When đọc, Then có gạch đầu dòng (không thêm hàng vào hai bảng 7 hàng để giữ pin) nêu chỗ đặt test consumer/scheduler/outbox/migration và contract test schema event cho Java và Python; mỗi thư mục test mới trong bốn template Python có ít nhất một `test_*.py` và khớp gạch đầu dòng; pin test-layout cập nhật vẫn xanh.
- [ ] **AC1.6** — Given bốn template Python, When đọc mục "Quy ước chung áp vào cây này" và "Ép ranh giới", Then các file cross-cutting vẫn được link (5 file Python: mapping, shared-module, configuration, exceptions-i18n, test-layout), không trỏ `lombok.md`/`feign-contract.md`; số contract nêu trong mục "Ép ranh giới" khớp số contract thật trong file `.importlinter` (8 contract cho hai kiểu non-CQRS và CQRS? đếm thật khi sửa; pin so danh sách tên).
- [ ] **AC1.7** — Given mục P3a lộ trình (P6/P7/P8), When đọc design này, Then mục **Phạm vi → file / park** khớp thực tế: mỗi phần P5–P8 có file template/rule/README tương ứng; nếu G1 park phần nào thì ghi rõ lý do ở mục **Park / bỏ** và AC không đòi phần đó.

### 2. References mới (authz, dữ liệu, messaging/outbox/AsyncAPI, resilience/cache)

- [ ] **AC2.1** — Given `plugins/backend/skills/backend-implement/references/practices/` (chờ G1 chốt tên thư mục; mặc định `practices/`), When đọc bốn file `authz.md`, `data-access.md`, `messaging-outbox.md`, `resilience-cache.md`, Then mỗi file tồn tại, ≤ 150 dòng, có `## Mục lục` nếu > 100 dòng, có các mục bắt buộc:
  - `authz.md`: phân biệt authn/authz, chỗ ép (route default-deny + use case kiểm quyền theo tài nguyên), không tin tenant/user/role từ body, trả 401/403/404 có chủ đích, mục multi-tenant (cột tenant, lọc mọi truy vấn theo tenant từ principal, test cách ly chéo), ma trận test phân quyền, ghi chú Java/Spring Security và Python FastAPI.
  - `data-access.md`: ranh giới transaction (một transaction/một use case, một aggregate, không gọi mạng trong transaction), optimistic locking (`@Version`/`WHERE version=?`) và pessimistic (`SELECT ... FOR UPDATE`, thứ tự khóa chống deadlock), retry xung đột có trần, phân trang offset vs keyset/cursor (sắp xếp ổn định có tiebreaker, default+max size, `Page<T>`), N+1/batch, nêu lệnh kiểm.
  - `messaging-outbox.md`: transactional outbox (ghi cùng transaction, relay, at-least-once, thứ tự theo key, dọn bảng), consumer idempotency/inbox (khoá duy nhất event id), retry/backoff/DLQ, ánh xạ message→command ở biên (mapper), nêu khác biệt `OutboxRelay` vs scheduler inbound; trỏ `asyncapi.md` của `backend-api-contract`.
  - `resilience-cache.md`: timeout bắt buộc cho mọi lời gọi ra, retry chỉ cho lỗi tạm thời/không idempotent bị cấm, backoff+jitter+trần, circuit breaker/bulkhead, fallback có đánh dấu, cache-aside/TTL+invalidation, key cache theo tenant, chống stampede, không cache quyết định authz tiền tệ dài; ghi chú Java (Resilience4j) và Python (httpx timeout/tenacity/redis).
  Đo bằng pin nội dung mới `test/content/87-backend-practices.pin.mjs` (tồn tại file, đúng số mục từ khoá bắt buộc, giới hạn dòng, có mã mẫu ngắn cho cả Java và Python ở ít nhất ba chủ đề).
- [ ] **AC2.2** — Given `plugins/backend/skills/backend-api-contract/references/asyncapi.md`, When đọc, Then nêu AsyncAPI là hợp đồng bất đồng bộ (`channels`, `messages`, payload schema), vị trí `docs/contracts/asyncapi.yaml` + `docs/contracts/topics.md` + `docs/contracts/events/<topic>.schema.json`, quy tắc versioning/tương thích (thêm field optional = tương thích; đổi/bỏ field, đổi nghĩa = breaking/phải phiên bản mới), cách kiểm drift schema ↔ producer/consumer; có ít nhất một nhãn `[Unverified]`/`[Inference]` cho phần chưa chạy; link tới `messaging-outbox.md` (tên skill + file, không link tương đối chết).
- [ ] **AC2.3** — Given `backend-implement/SKILL.md` và `backend-api-contract/SKILL.md`, When grep, Then cả hai nêu `references/practices/` và `references/asyncapi.md`; contract `81-references` pass (mọi reference được SKILL.md nêu trực tiếp, file > 100 dòng có mục lục); `node scripts/skill-size.mjs` không vượt trần 12.000 với hai skill này (ước lượng headroom lần lượt ≈ 1.700 và ≈ 2.600 ký tự).
- [ ] **AC2.4** — Given `backend-code-review/references/review-dimensions.md`, When đọc, Then có bốn hạng mục/đoạn ngắn rà authz (thiếu kiểm quyền/ownership, tin tenant từ client), dữ liệu (transaction ngoài use case, thiếu lock/CAS, danh sách không giới hạn/không phân trang), messaging (dual-write, thiếu idempotency, không DLQ), resilience/cache (thiếu timeout, retry chồng, cache không invalidation/TTL) — trỏ tới tên skill `backend-implement`, `references/practices/...` (không chép lại toàn bộ reference); pin cập nhật và `review-dimensions.md` không vượt quá độ dài pin cho phép (hoặc pin đổi theo F4).
- [ ] **AC2.5** — Given decision multi-tenant/upload, When đọc design và file references, Then multi-tenant có mục trong `authz.md` (đo bằng `grep -c "tenant"` ≥ 3 đoạn mục), upload hoặc có file/mục hướng dẫn trong references mới hoặc được ghi rõ trong mục **Park / bỏ** của design này kèm lý do (AC4.1).

### 3. F1 — CQRS Java: read model vào `application`

- [ ] **AC3.1** — Given `plugins/backend/templates/architecture/java-hexagonal-cqrs.template.md` khối `CQRS-TREE`, When pin đọc, Then: `InvoiceView.java` nằm dưới `billing-application/src/main/java/com/acme/billing/application/query/` (cùng `GetInvoiceByIdQuery.java`); không còn `InvoiceView.java` dưới `billing-api-contract`; `billing-api-contract/.../contract/dto/` có `InvoiceResponse.java` và `IssueInvoiceRequest.java`; `billing-web-api/.../invoice/dto/` không còn `IssueInvoiceRequest.java` (không còn thư mục `dto/` của web); `billing-web-api/.../invoice/mapper/` có `InvoiceCommandDtoMapper.java` (map `IssueInvoiceRequest`→`IssueInvoiceCommand`) và `InvoiceQueryDtoMapper.java` (map `InvoiceView`→`InvoiceResponse`); `InvoiceReadPersistenceAdapter` dựng `InvoiceView` của `application` qua `RowMapper`; `BillingApi` (`@HttpExchange`) dùng `InvoiceResponse` + `IssueInvoiceRequest`.
- [ ] **AC3.2** — Given bảng `CQRS-DEPS`, `cross-cutting/README.md`, `ARD.md` mục 8/5 và `backend-implement/references/checklist.md`, When đọc, Then `application` **vẫn chỉ** phụ thuộc `domain` (không thêm `api-contract`), `api-contract` không phụ thuộc module BC nào, `web-api` phụ thuộc `application` + `api-contract`; câu mô tả phía đọc CQRS Java khớp: read model ở `application/query`, DTO đọc `*Response` ở `api-contract`, map ở biên web bằng mapper; không còn câu "`InvoiceView` nằm ở `contract/dto` (Java)" hay "Query trả `*View` của `api-contract`"; dòng checklist Query CQRS sửa theo cùng nghĩa (handler trả read model, web map DTO published).
- [ ] **AC3.3** — Given grep toàn `plugins/backend` và pin (tên mới sau F4), When chạy, Then mọi chỗ xuất hiện `InvoiceView`/`IssueInvoiceRequest`/`InvoiceResponse` trong template CQRS và tài liệu liên quan nhất quán với AC3.1–AC3.2; pin CQRS chạy pass, các assertion cũ nếu mâu thuẫn được thay (không xoá kiểm ngược).

### 4. F2 — Rule ArchUnit/import-linter và câu claim

- [ ] **AC4.1** — Given `plugins/backend/templates/structure/rules/java-spring/CrossCuttingArchitectureTest.java` và fixture trong `research/spike-java/` (chạy thật với JDK 21 + Maven + ArchUnit 1.3.0 nếu máy có; không có ghi `not_run` + lý do), When chạy, Then: (a) `@Value` trên tham số constructor ngoài `..config..` bị `valueChiTrongGoiConfig` bắt (hoặc nếu không tái hiện được, ghi kết quả và nêu rõ giới hạn trong README rule); (b) aggregate trong `..domain..` có `@Data` với toàn field `final` bị `lombokDataSetterKhongODomain` (hoặc rule được sửa/tên mới) bắt; (c) `new-project-structure.md` bước 10 ghi số đo mới đúng cho khung rỗng có/không `package-info.java`, không còn số cũ "2/6, 2/6, 5/8"; lệnh + kết quả từng fixture ghi `research/rules-java.md`.
- [ ] **AC4.2** — Given 5 file rule ArchUnit, When pin đọc, Then mọi rule ranh giới có `allowEmptyShould(true)` (đếm bằng số rule), `exceptionPhaiCoKey` và `sharedDocLap`/`utilTinhFinalPrivateCtor` còn nguyên; `valueChiTrongGoiConfig` có nhánh kiểm tham số constructor; `mapperChiDichDuLieu` (M3) giữ `..port.out..` nhưng README rule Java nêu rõ hệ quả: Presenter nhận Output Data thay vì dùng mapper phụ thuộc Output Boundary; không có rule nào tham chiếu tên class không tồn tại.
- [ ] **AC4.3** — Given bốn template Java, `java-hexagonal-ddd.template.md`, `java-clean.template.md`, `architecture-guide.html`, When đọc các câu về ArchUnit/ArchGuide, Then câu "ArchUnit ép cycle/naming/layered" chỉ nêu đúng rule có thật (bỏ "naming" nếu không có rule đặt tên; clean nêu đúng 11 rule hiện có); claim "pom module lõi ép framework" nêu kèm `shared` là đường bắc cầu được kiểm bằng `sharedDocLap` (không chỉ pom); guide ghi đúng số module kể cả tuỳ chọn (Onion 5 + 3 tuỳ chọn tối đa 8; Hexagonal/CQRS 6 + 4 tuỳ chọn tối đa 10; Clean 6 + 3 tuỳ chọn tối đa 9) khớp template và ARD.
- [ ] **AC4.4** — Given `test/content/backend-cross-cutting.pin.mjs` (tên mới ở F4), When chạy, Then pin thoả: mức claim của template khớp danh sách rule thật trong `rules/java-spring/*.java`; contract Python nêu đúng tên và phạm vi (`web-khong-goi-persistence` chỉ chặn web ↔ persistence, không phải mọi cặp inbound/outbound — câu này có ở `backend-implement/references/checklist.md` và README rule Python); pin có ca âm bắt câu claim sai.
- [ ] **AC4.5** — Given `java-hexagonal-cqrs.template.md` và bốn template Python, When đọc mục "Quy ước chung" và "Map ở biên", Then không còn claim "ArchUnit/import-linter ép query không dùng aggregate" hay ép đặt tên khi không có rule; chỗ quy ước chỉ review được ghi rõ "kiểm bằng review".

### 5. F3 + F7 — khung `backend-init`, Python scaffold, chủ sở hữu hạ tầng key

- [ ] **AC5.1** — Given `backend-init/SKILL.md` và `references/new-project-structure.md`, When đọc, Then `src/shared/` không còn liệt kê như luôn có; `shared` hỏi mặc định CÓ cho cả Java và Python, và khi chọn thì Python tạo `src/<bc>/shared/__init__.py` + `exception.py` (`DomainError`) và bản nháp `draft.json` có node `shared`; không chọn thì bỏ contract `shared-doc-lap` và layer `(myapp.shared)` như hướng dẫn hiện có; pin kiểm.
- [ ] **AC5.2** — Given G1 chốt chủ sở hữu (`backend-implement` lượt slice đầu theo khuyến nghị), When đọc `backend-init/SKILL.md`, `new-project-structure.md`, `backend-implement/SKILL.md`/`references/checklist.md`/`slice-workflow.md`, `exceptions-i18n.md`, Then mỗi thành phần `ApiExceptionHandler`, `LocaleConfig`, `MessageKeysTest` (và Python `error_handler.py` + catalog `i18n/`) có đúng một nơi chịu trách nhiệm ghi rõ; câu "không dựng ở bước này" của init được thay bằng câu giao việc (ví dụ "thuộc `backend-implement` lượt slice đầu"); pin kiểm tên component + tên skill trong cùng câu/đoạn.
- [ ] **AC5.3** — Given chạy `backend-init` thật trên project tạm ngoài repo cho Java (`onion-ddd`, `hexagonal-cqrs`, `clean`; nếu có JDK 21 + Maven 3.9.9) và Python (một kiểu; nếu có `py` + pytest + import-linter), When chạy các bước 1–13, Then: `pom.xml` gốc tồn tại (packaging `pom`, liệt kê module); pom con có `junit-jupiter` test scope ở module bảng template ghi; Lombok chỉ khai ở module được phép (không trong `<dependencies>` của parent truyền xuống `shared`/`api-contract`/`feign-client`/`event-contract`); `messages.properties` gốc + `messages_vi`/`messages_en`; cây module đúng template (Onion web ở `infrastructure`, CQRS web ở `web-api`); `mvn test` (hoặc `mvn -q test`) chạy xanh không có `package-info` thiếu và số test khớp kỳ vọng của rule; Python `pytest -m unit` + `PYTHONUTF8=1 lint-imports` exit 0; lệnh + exit code + số test ghi `research/scaffold-run.md` (thiếu tool → ghi `not_run` + lý do, không coi là đạt kiểm hành vi).
- [ ] **AC5.4** — Given `new-project-structure.md` bước 9 (chép rule) và `backend-migrate-architecture` (G4/build), When đọc, Then hướng dẫn thay `com.example` không sửa comment đầu file rule (hoặc comment đã bỏ chuỗi `com.example` để thay thế an toàn); `backend-migrate-architecture` nêu chép `CrossCuttingArchitectureTest.java` cùng file rule kiến trúc đích; pin kiểm cả hai câu.
- [ ] **AC5.5** — Given bốn template Python, `test-layout.md`, `backend-implement/references/checklist.md`, When rà F7, Then: không còn khối `[tool.importlinter]` tự dựng trong template (pin hiện có giữ); `test-layout.md` không còn câu mơ hồ "`clean.importlinter` cho Clean, ba file còn lại…" ở hàng Kiến trúc (ghi đúng tên file theo kiểu) và tách rõ hàng "Adapter client ra"/"Web slice" của Clean; tài liệu Python dùng thống nhất `domain/exceptions.py` (Java `domain/exception/`), entity Clean `entity/exception/`; `python-clean.template.md` Summary khớp bảng Context (bỏ khẳng định "blog 2012 không dùng phần lớn các từ này" nếu chưa đối chiếu, thay bằng câu `[Unverified]`).

### 6. F4 — độ chắc của pin và routing

- [ ] **AC6.1** — Given file pin của request 2026-12-09, When hoàn tất, Then được đổi tên sang `test/content/86-backend-cross-cutting.pin.mjs` (theo thứ tự số, không còn file không tiền tố số trong `test/content/`), header ghi lại request nguồn; `node test/validate.mjs --only backend-cross-cutting` exit 0; pin AC9.4 chỉ đếm nguồn có trạng thái đã đọc (bỏ đếm nguồn `[Unverified]`/chưa đọc).
- [ ] **AC6.2** — Given pin mới, When đọc và chạy ca âm (fixture giả), Then pin: (a) so đường dẫn thư mục theo đoạn nguyên vẹn (không so prefix), (b) kiểm ngược ô `—` trong bảng `FILE-PLACEMENT` (cột `—` không có node khớp trong cây), (c) kiểm mục lục README theo link đích + nội dung câu thay vì độ dài, (d) kiểm ô Java nêu module gốc (hoặc quy tắc suy module có trong README) và dòng mục lục `lombok.md` nêu điều kiện Spring Boot, (e) khóa predicate chính của từng rule Java đọc từ file `.java` thay cho sha1 đoạn Trục 2 `review-dimensions.md`, (f) kiểm python-clean theo cấu trúc cây/contract (kể cả tên thư mục `usecase/port/`), không dựa vào câu chữ; mỗi ca âm chứng minh pin đỏ.
- [ ] **AC6.3** — Given `backend-testing/SKILL.md` và `cross-cutting/test-layout.md`, When đọc/pin, Then lệnh pytest nêu marker `unit`/`integration` rõ (`pytest -m unit`, `pytest -m integration`), ghi chú tương đương `-m "not integration"` (nếu giữ) khớp test-layout `--strict-markers`; pin không còn đòi nguyên văn chuỗi cũ khác nghĩa.
- [ ] **AC6.4** — Given `node scripts/routing-score.mjs`, When chạy trước và sau khi sửa, Then positive ≥ 90% và negative ≥ 95%; số thật ghi vào mục Kiểm chứng khi kết thúc nhánh; `test/routing/rank1.lock.json` không bị sửa (không chạy `--lock`); không xoá/sửa fixture cũ; nếu thêm fixture mới thì mỗi fixture có cả positive lẫn negative (chỉ cho skill/cặp mới hoặc cặp nhầm).

### 7. F5 + F6 — mẫu mã và tài liệu lệch

- [ ] **AC7.1** — Given `cross-cutting/exceptions-i18n.md` khối `KEYED`, When pin đọc, Then mẫu `KeyedException` chống `null` cho mảng `args` (constructor chuẩn hoá `null` thành `new Object[0]` hoặc getter kiểm null) và vẫn giữ các điều kiện pin cũ (constructor nhận `ErrorKey`, `Object... args`, không constructor `String`, enum key kebab); không vượt 150 dòng (hiện 148 — phải sửa gọn hoặc thay câu khác).
- [ ] **AC7.2** — Given `cross-cutting/configuration.md`, When đọc, Then khối `PROPS` (Java) không in khoá bí mật khi `toString` (ghi đè `toString` che `apiKey` hoặc dùng kiểu bọc) và khối `PY-SETTINGS` (Python) dùng `SecretStr` cho `api_key`; chú thích `[Unverified]` cập nhật khớp mẫu; pin `configuration.md` vẫn xanh và file ≤ 150 dòng (hiện 132).
- [ ] **AC7.3** — Given `cross-cutting/feign-contract.md`, When đọc, Then mẫu `ErrorDecoder` lấy đoạn cuối của **path** an toàn (không đưa URL/query vào thông điệp cho client), và mục Base-url/timeout nêu mặc định `connectTimeout`/`readTimeout` cụ thể trong lớp `*Properties`/cấu hình (kèm `[Unverified]` cho phần chưa chạy); pin `FEIGN-DECODER` vẫn xanh + thêm kiểm timeout; file ≤ 150 dòng (hiện 115).
- [ ] **AC7.4** — Given bảng "Map ở biên" (mục Implementation) của bốn template Java và bốn template Python, When đọc/pin, Then bảng CQRS có hàng ACL (ngoài hàng RowMapper đọc), các bảng còn lại có hàng ACL khi cây có adapter ra ngoài (payment/storage), và bảng Python CQRS có hàng Row/read adapter; mỗi hàng nêu file/quy tắc đúng.
- [ ] **AC7.5** — Given `ARD.md`, `architecture-guide.html`, bốn template Java, `python-clean.template.md` và `shared/principles.md`, When đọc/pin, Then: (a) nêu CQRS là pattern áp được cho mọi kiến trúc (Clean cũng dùng được) và không còn viết tắt `Hexagonal/CQRS`; (b) `shared/principles.md:8` không còn trỏ `ADR-0004` (đó là ADR `aip-workflows-replace-superpowers`) mà trỏ đúng quy ước ADR của project/kết luận kiến trúc; (c) mọi trích dẫn tác giả (Young/Dahan, Vernon, Ford/Parsons/Kua) trong template/reference chưa đối chiếu nguồn mang `[Unverified]`; (d) overlay eGov của các template gắn `[Unverified]` chỗ dựa thư viện platform chưa đọc; (e) khối "Quy ước cắt ngang" của `backend-code-review/references/review-dimensions.md` rút gọn còn con trỏ `cross-cutting/README.md` + các ý chính (không chép lại một phần ba nội dung), pin theo F4 đổi sang kiểm cấu trúc.
- [ ] **AC7.6** — Given `docs/requests/2026-12-09-backend-template-standardization/design.md` đã ghi nhận các minor từng nhóm F1–F7 và bảng đối chiếu trong design này, When kết thúc, Then từng mục F1–F7 có một dòng kết quả (`đã sửa` kèm file/commit, hoặc `không tái hiện`/`park` kèm lý do) trong mục Kiểm chứng/design của request này.

### 8. Ràng buộc repo, floor, AC4.1/AC4.3

- [ ] **AC8.1** — Given mục P3a của lộ trình, When đối chiếu bảng **Phạm vi → file / park**, Then mọi mục (Python P5–P8, migration, consumer, scheduler; 4 references + AsyncAPI; F1–F7; multi-tenant, upload) có file cụ thể trong repo hoặc dòng park/bỏ có lý do trong design này (AC4.1).
- [ ] **AC8.2** — Given P3a không thêm skill mới, When chạy `npm test`, Then AC4.3 không phát sinh (không có skill mới thiếu fixture routing/mục Verification); nếu G1 thêm skill thì phải có fixture `test/routing/<skill>.json` (positive + negative), mục Verification ở SKILL.md và mọi contract hiện có xanh.
- [ ] **AC8.3** — Given nội dung chiếu đổi, When hoàn tất, Then `plugins/backend/.manifest.json` bump minor kế tiếp so với bản trên master lúc code (hiện 1.24.4; đọc lại trước khi bump, tối thiểu 1.25.0), `node cli/lib/versions.mjs --lock` đã chạy, `node test/validate.mjs --only versions` exit 0, `npm run build` và `npm test` exit 0 (nếu có ca đỏ có sẵn ngoài phạm vi thì ghi rõ tên ca + lý do).
- [ ] **AC8.4** — Given ràng buộc floor/cỡ skill/routing, When chạy `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs`, `node scripts/routing-score.mjs`, Then tổng floor ≤ 45.389 (`calc: 45139 + 250 = 45389`) — dự kiến tăng 0 vì không đổi description, không thêm skill; mọi `SKILL.md` build ≤ 12.000 hoặc ≤ trần lock hiện có (không ngoại lệ nào tăng); routing đạt AC6.4.
- [ ] **AC8.5** — Given P3e đã tách output contract, When grep `plugins/backend` và đọc `core/principles/workflow-output-contract.md`, Then mọi con trỏ `core:principles` của backend vẫn trỏ đúng phần worker còn ở đó (Chế độ nhúng, `agent_result`, `assumptions`, `tdd`), không có file nào trỏ `core/principles/workflow-output-contract.md` như thể còn luật session chính, và `git diff` của P3a không chạm `core/`.

## Thiết kế

### Phạm vi → file / park

| Hạng mục P3a | File / vị trí |
|---|---|
| Python P5–P8 (consumer, scheduler, migration, event contract, exception/policy/port/`Page`) | 4 template `plugins/backend/templates/architecture/python-*.template.md`; 4 `rules/python/*.importlinter`; `cross-cutting/README.md`, `test-layout.md`, `exceptions-i18n.md` (chỉ chỗ đặt), `configuration.md` (nếu thêm policy); `backend-init/SKILL.md`, `new-project-structure.md`; pin `86-backend-cross-cutting.pin.mjs` |
| References authz, dữ liệu, messaging/outbox/AsyncAPI, resilience/cache | `backend-implement/references/practices/{authz,data-access,messaging-outbox,resilience-cache}.md` + `backend-api-contract/references/asyncapi.md` + dòng trỏ ở `backend-implement/SKILL.md`, `backend-api-contract/SKILL.md`, `backend-code-review/references/review-dimensions.md`; pin mới `87-backend-practices.pin.mjs` |
| F1 CQRS Java | `java-hexagonal-cqrs.template.md`, `cross-cutting/README.md`, `ARD.md` mục 8, `backend-implement/references/checklist.md` (+ `slice-workflow.md`/`use-case-intake.md` nếu mâu thuẫn), pin 86 |
| F2 rule & claim | `rules/java-spring/*.java` + `README.md`; `rules/python/*.importlinter` + `README.md`; `java-onion-ddd.template.md`, `java-hexagonal-ddd.template.md`, `java-hexagonal-cqrs.template.md`, `java-clean.template.md`, Python templates; `architecture-guide.html`; `new-project-structure.md` bước 10; `research/rules-java.md` |
| F3 khung `backend-init` | `backend-init/SKILL.md`, `new-project-structure.md`; `backend-implement/SKILL.md`/references; `exceptions-i18n.md`; `backend-migrate-architecture` (copy `CrossCuttingArchitectureTest`); `research/scaffold-run.md` |
| F4 pin & routing | `test/content/86-backend-cross-cutting.pin.mjs` (đổi tên + sửa + ca âm); `backend-testing/SKILL.md` (câu lệnh); `test/routing/*.json` chỉ khi G1 đổi description/thêm skill |
| F5 mẫu mã | `exceptions-i18n.md`, `configuration.md`, `feign-contract.md`; bảng "Map ở biên" của 4 template Java + 4 template Python |
| F6 tài liệu | `ARD.md`, `architecture-guide.html`, 4 template Java, `python-clean.template.md`, `shared/principles.md`, `review-dimensions.md`, pin 86 |
| F7 Python | `python-*.template.md`, `test-layout.md`, `backend-implement/references/checklist.md`, `backend-init/references/new-project-structure.md` |
| Multi-tenant | Mục trong `backend-implement/references/practices/authz.md` |
| Upload | **Park** (xem mục **Park / bỏ**); không thêm file |
| Bump / living spec | `plugins/backend/.manifest.json`, `plugins/_versions.lock.json`; `docs/specs/backend-templates/spec.md` + `docs/specs/README.md` ở bước gộp (không sửa trong lúc code P3a ngoài bump/lock) |

**Park / bỏ (ghi lý do, AC4.1):**

- **Upload file:** park. Template đã có `FileStoragePort`/`MinioStorageAdapter` (Java) và điểm tương ứng ở Python; `robustness-checklist.md` đã có nhóm chặn kích thước input. Luồng upload đúng (stream tới storage, giới hạn size/content-type, quét mã độc, lifecycle file mồ côi) phụ thuộc hạ tầng dự án; chưa có project thật để chốt khuôn, viết trước dễ thành mẫu sai. Ghi một dòng trỏ trong `data-access.md` hoặc `resilience-cache.md`? Không; chỉ ghi vào design này và có thể nhắc `FileStoragePort` trong `messaging-outbox.md` khi nói tài nguyên ngoài sau lỗi.
- **Không thêm skill mới** (AC4.3 không phát sinh); không đổi `description` skill/agent (floor 0).
- **Không sửa** `cli/` CLIs/adapters/hooks, `core/`, `workflows/`, `plugins/frontend`, `plugins/data`, `plugins/engineering`; không chạy `--lock` của floor/routing/skill-size trừ `versions.mjs --lock` quy định.

### 1. Python P5–P8, migration, consumer, scheduler

Bốn template Python thêm cùng bộ phần theo bảng dưới (tên file minh hoạ `snake_case`; template hiện 308–342 dòng, trần pin 200–400 dòng nên viết gọn, nhắc "()`+ …" thay vì liệt kê).

| Phần | `onion-ddd` / `hexagonal-ddd` / `hexagonal-cqrs` (Python) | `clean` (Python) | Đối chiếu Java hiện có |
|---|---|---|---|
| P5 consumer | `infrastructure/inbound/messaging/payment_received_consumer.py` + `mapper.py` (hàm thuần) | `adapter/messaging/payment_received_consumer.py` + `mapper.py` | `<bc>-inbound/messaging/` (Hex/CQRS), Onion `infrastructure/inbound/`, Clean `adapter/in/messaging/` |
| P5 scheduler | `infrastructure/inbound/scheduler/overdue_invoice_scheduler.py` (gọi handler/service qua application, không chạm outbound) | `adapter/scheduler/overdue_invoice_scheduler.py` | `inbound/scheduler/`, Onion `infrastructure/inbound/scheduler/`, Clean `adapter/in/scheduler/` |
| P5 outbound messaging/outbox | `infrastructure/outbound/messaging/publisher_adapter.py` + `outbox/{outbox_model.py,outbox_relay.py}` (relay kỹ thuật ở adapter ra; Onion giữ thêm `outbound/event/publisher.py` cho event nội bộ) | `adapter/publisher/publisher_adapter.py` + `outbox/{outbox_model.py,outbox_relay.py}` | `infrastructure/out/messaging/{...,outbox/}`; Onion `infrastructure/messaging/`; Clean `adapter/out/messaging/` |
| P6 migration | `alembic.ini` + `migrations/env.py` + `migrations/versions/` (gốc project; `env.py` import `Base.metadata` từ `infrastructure/outbound/persistence/models.py`) | như trái, import từ `adapter/persistence/models.py` | Flyway `db/migration/` trong module persistence |
| P7 event contract | `docs/contracts/topics.md`, `docs/contracts/events/<topic>.schema.json`, `docs/contracts/asyncapi.yaml` (gốc project, dữ liệu không import) | như trái | `<bc>-event-contract` (Avro/JSON Schema + `docs/topics.md`) |
| P8 exception tầng application/usecase | `application/exceptions.py` (vd `InvoiceNotFoundError(DomainError)`, key ở `domain/exceptions.py`) | `usecase/exception/invoice_not_found_error.py` | `application/exception/`, Clean `usecase/exception/` |
| P8 policy | `application/policy/dunning_policy.py` (dataclass `frozen`, không đọc env; container dựng từ `Settings`) | `usecase/policy/invoice_issue_policy.py` | `application/policy/`, `usecase/policy/` |
| P8 kiểu cửa vào/ra & `Page` | Hex: `application/ports/inbound.py` có `*Command`/`*Query`/`*Result`, `application/ports/outbound.py` có `Page`; CQRS: `application/query/ports.py` có `Page` cạnh `InvoiceReadRepository`; Onion: thêm `application/queries/` + `Page` ở `domain/repository/invoice_repository.py` | `usecase/port/{input_boundary,output_boundary,gateway}.py` có `Page` (hoặc `usecase/ports.py` nếu gọn hơn; ghi rõ trong template) | P8 bảng kiểu cửa vào/ra, `Page` ở `port/out/` |

Quy ước chung cho P5–P8 Python:

- `application/domain/entity/usecase` vẫn không import framework; `messaging`, `web`, `scheduler` gọi use case/handler qua cửa vào (`ports/inbound.py`/`command`/`input_boundary`), không import `outbound`/`persistence`/`publisher`.
- Contract import-linter mới `inbound-khong-goi-outbound` thêm vào cả 4 file `.importlinter`:
  - Onion/Hex/CQRS: `type = forbidden`, `source_modules = myapp.infrastructure.inbound.messaging, myapp.infrastructure.inbound.scheduler`, `forbidden_modules = myapp.infrastructure.outbound.persistence, myapp.infrastructure.outbound.messaging, myapp.infrastructure.outbound.event, myapp.infrastructure.outbound.payment` (chỉ liệt kê module có ở cây; `outbound.messaging` có sau P5; `outbound.event` chỉ Onion).
  - Clean: `source_modules = myapp.adapter.messaging, myapp.adapter.scheduler`, `forbidden_modules = myapp.adapter.persistence, myapp.adapter.publisher`.
  - Ghi nhãn `[đã chạy]`/`[Unverified]` đúng kết quả khi chạy `lint-imports` (hiện máy có Python 3.13 + import-linter 2.13 theo design 2026-12-09; nếu máy hiện tại thiếu thì `not_run` + lý do).
- `migrations/` không nằm dưới `src/<bc>/` nên không bị contract layers xét; `env.py` là chỗ duy nhất được import `models.py` (`Base.metadata`). Một chuỗi migration cho mọi bảng (gồm outbox). `[Unverified]` chưa chạy Alembic thật; lệnh kiểm `alembic upgrade head` ghi trong template + research.
- Event contract trong `docs/contracts/` (không phải package Python): producer/consumer đọc schema theo đường dẫn; không import kiểu event vào `application`; map message→command qua `mapper.py` ở biên inbound. Tương thích theo `topics.md`/AsyncAPI (`asyncapi.md`).
- Python Clean: giữ `adapter/web` + `adapter/persistence` như hiện tại, thêm `adapter/messaging`, `adapter/scheduler`, `adapter/publisher` (khớp cách đặt tên vai trò phẳng của Python Clean; phương án thay đổi tên sang `adapter/in|out` là lựa chọn khác ở G1).
- `new-project-structure.md`: bước 1 hỏi `inbound` cho cả Python (có consumer/scheduler → giữ thư mục) và `event-contract` cho Python (tạo/giữ `docs/contracts/topics.md` + `docs/contracts/events/`); bước 2 mapping node cho Python (`shared` mặc định CÓ, `tests/`, `migrations/` chỉ khi chọn migration) và bỏ câu "chỉ Java".
- `test-layout.md`: thêm gạch đầu dòng (không thêm hàng vì pin đòi đúng 7 hàng/bảng):
  - Java: consumer/scheduler `*Test` ở module inbound (hoặc `infrastructure`/`adapter` theo kiểu), schema event contract test ở module `event-contract` (`*Test`), migration kiểm ở IT persistence;
  - Python: `tests/unit/billing/.../inbound/`/`adapter/` marker `unit` cho consumer/scheduler (mock handler), `tests/integration/.../inbound/`/`adapter/` marker `integration` cho broker thật (Testcontainers), contract test schema ở `tests/unit/billing/contract/` (marker `unit`).

### 2. References mới

Đặt tại `backend-implement/references/practices/` (một thư mục con; SKILL.md chỉ thêm một dòng "Đọc `references/practices/` khi slice chạm authz, truy cập dữ liệu, messaging/outbox, resilience/cache" — ước lượng < 160 ký tự, còn trong headroom ≈1.700) và `backend-api-contract/references/asyncapi.md` (SKILL.md thêm một dòng trỏ, headroom ≈2.600). Không đặt trong `cross-cutting/` vì đó là template chiếu vào project (mỗi chủ đề phải chép/sửa 8 template + pin danh sách `CROSS`, và tăng nội dung mẫu cài vào project).

| File | Chủ đề | Điểm bắt buộc tối thiểu |
|---|---|---|
| `authz.md` | Xác thực vs phân quyền; nơi ép | Principal từ token/session ở adapter (không tin tenant/user/role trong body); default-deny ở route + kiểm ownership/resource trong use-case; map lỗi 401/403/404 có chủ đích; multi-tenant cột `tenant_id`, lọc mọi truy vấn theo tenant từ principal, test cách ly; ma trận test role × action × resource; Java (Spring Security/@PreAuthorize ở route + service) và Python (FastAPI dependency) |
| `data-access.md` | Transaction, locking, phân trang | Ranh giới transaction quanh use case (Unit of Work), một aggregate, không gọi HTTP/broker trong transaction; optimistic (`@Version`/`WHERE version=?` + rowcount) và pessimistic (`FOR UPDATE`, thứ tự khoá, lock ngắn); retry xung đột có trần; offset vs keyset/cursor, sort ổn định + tiebreaker, default/max size, `Page<T>`; N+1/batch; lệnh kiểm (test 2 luồng, test size cực đại) |
| `messaging-outbox.md` | Outbox, consumer, AsyncAPI (trỏ) | Ghi `outbox` cùng transaction lệnh ghi; relay poll/lease/idempotent, at-least-once, thứ tự theo key, dọn bảng; consumer inbox/khoá idempotency event_id, ack sau commit, retry+backoff+DLQ, xử lý message hỏng; map message→command ở biên; phân biệt `OutboxRelay` (kỹ thuật) với scheduler inbound; trỏ `backend-api-contract`, `references/asyncapi.md` |
| `resilience-cache.md` | Chịu lỗi và cache | Timeout bắt buộc mọi lời gọi ra (connect/read); retry chỉ lỗi tạm thời/không idempotent thì không retry, backoff+jitter+trần, timeout tổng; circuit breaker/bulkhead; fallback có đánh dấu `degraded` + không che lỗi; cache-aside, TTL+jitter, invalidation khi ghi, key theo tenant, chống stampede, không cache quyết định authz/số tiền dài; Java Resilience4j / Python httpx timeout + tenacity + redis |
| `asyncapi.md` (api-contract) | Hợp đồng bất đồng bộ | AsyncAPI (`channels`, `messages`, schema ref), vị trí `docs/contracts/asyncapi.yaml`, `topics.md`, `docs/contracts/events/*.schema.json`; versioning/tương thích; kiểm drift schema ↔ code; ví dụ message envelope (`eventId`, `occurredAt`, `aggregateId`, `version`) |

Quy ước nội dung: mỗi file ≤ 150 dòng; > 100 dòng có `## Mục lục`; mã mẫu ngắn (≤ 15 dòng/khối) cho Java/Python khi cần; mọi khuyến nghị nói cách kiểm; phần chưa đối chiếu thư viện/hành vi gắn `[Unverified]`/`[Inference]`. Không trùng tên file reference giữa các skill trong plugin (contract `10-source`). `review-dimensions.md` thêm 4 bullet ngắn trỏ tên skill+file (không chép nội dung; giữ file gọn vì pin cũ dài → F4 đổi sang kiểm cấu trúc).

### 3. F1 — CQRS Java (quyết định người dùng: read model vào `application`)

| Trước | Sau |
|---|---|
| `api-contract/.../contract/dto/InvoiceView.java` | `application/query/InvoiceView.java` (read model, không annotation JPA/Web) |
| `api-contract/.../contract/dto/` chỉ có `InvoiceView` + ghi chú `(+ IssueInvoiceRequest)` | `api-contract/.../contract/dto/InvoiceResponse.java` (DTO đọc published) + `IssueInvoiceRequest.java` (DTO ghi published) |
| `web-api/.../invoice/dto/IssueInvoiceRequest.java` (trùng) | Xoá thư mục `web-api/.../invoice/dto/`; web dùng `IssueInvoiceRequest` từ `api-contract` |
| `InvoiceCommandDtoMapper` map `IssueInvoiceRequest`(web) → `IssueInvoiceCommand` | `InvoiceCommandDtoMapper` map `IssueInvoiceRequest`(api-contract) → `IssueInvoiceCommand` |
| Query handler trả `InvoiceView`, controller trả thẳng | Handler trả `InvoiceView` (application); `InvoiceQueryController` map qua `InvoiceQueryDtoMapper` (MapStruct J1, trong `web-api/.../invoice/mapper/`) sang `InvoiceResponse` rồi trả |
| `InvoiceReadPersistenceAdapter` (SQL thuần + `RowMapper`) dựng `InvoiceView` | Giữ nguyên, kiểu `InvoiceView` giờ thuộc `application/query` (adapter ngoài được phụ thuộc application) |
| `CQRS-DEPS`: `application` chỉ phụ thuộc `domain`; `api-contract` không phụ thuộc BC | Giữ nguyên (đây là lý do chọn hướng này); `web-api` phụ thuộc `application` + `api-contract` như cũ |

Kéo theo: `cross-cutting/README.md` câu mở đầu ("phía đọc CQRS không có mapper/response DTO riêng ở web… `InvoiceView` nằm ở `application/query` (Python) hoặc `contract/dto` (Java)") sửa thành: Java read model ở `application/query`, DTO đọc `*Response` ở `api-contract`, map ở web bằng mapper (Python giữ nguyên: `InvoiceView` ở `application/query`, schema Pydantic ở web). Bảng `FILE-PLACEMENT`: hàng "Response DTO" cột CQRS Java giữ `contract/dto/`; thêm hàng "Read model (CQRS)" cho `application/query/` (Java+Python), các cột khác `—`. `ARD.md` mục 8 sửa bullet `:api-contract` và "Query trả read model trực tiếp": Java `*Response`/`*View` trong `:api-contract` là DTO published; CQRS Java read model nằm ở `application/query`, web map sang DTO published bằng mapper (không để `application` phụ thuộc `api-contract`, không để read model rò vào contract). `backend-implement/references/checklist.md` dòng Query CQRS sửa thành "handler trả read model; adapter web map sang DTO `api-contract`". Các pin CQRS trong `86-...pin.mjs` thêm assert đường dẫn mới + cấm `InvoiceView` dưới `api-contract` và `IssueInvoiceRequest` dưới `web-api`.

Hướng bị loại (ghi để truy vết):

| Hướng | Nội dung | Lý do loại |
|---|---|---|
| B | Cho `application` phụ thuộc `api-contract` để dùng `InvoiceView` ở contract | Đảo chiều phụ thuộc (lõi phụ thuộc published DTO), phá bảng Chiều phụ thuộc và "contract chỉ là mặt ngoài" |
| C | Read model + DTO cùng một class ở `api-contract` (web không map) | Lõi phụ thuộc contract, đổi contract kéo đổi lõi; người dùng đã chọn A |
| D | Read model ở `application` nhưng response là `InvoiceView` (không DTO riêng) | Rò read model nội bộ ra API published, khó giữ contract ổn định |

### 4. F2 — rule ArchUnit/import-linter và câu claim

| Mục F2 | Hiện trạng (2026-12-30) | Xử lý |
|---|---|---|
| Khung rỗng đỏ ArchUnit, quyết `allowEmptyShould` | Mọi rule boundary đã có `allowEmptyShould(true)` (đếm: Hex 10/10, Onion 15/15, CQRS 13/13, Clean 11/11, CrossCutting 8/8); `new-project-structure.md` bước 10 vẫn ghi số cũ "2/6, 2/6, 5/8" | Chạy lại 5 file rule trên project Maven rỗng có/không `package-info.java` (JDK 21, ArchUnit 1.3.0), cập nhật bước 10 đúng số thật; giữ `allowEmptyShould(true)`; ghi research |
| `@Value` trên tham số constructor ngoài `..config..` | Rule `khongDungValue` đã kiểm `unit.getParameters()` (dòng 113–114 của `CrossCuttingArchitectureTest.java`), nhưng minor ghi "chưa tái hiện" | Fixture xác nhận bị bắt; nếu không bị bắt thì sửa predicate (duyệt constructor method + parameters) và thêm fixture; ghi kết quả thật |
| `@Data` trên aggregate toàn field final | Rule dựa vào method `set*` mang `lombok.Generated`; `@Data` trên record/final không sinh setter nên có thể lọt | Fixture xác nhận; nếu lọt, mở rộng rule thành "không method nào mang `lombok.Generated` trong `..domain..`" (bắt cả getter/equals/toString do Lombok sinh) và cập nhật README rule; nếu vẫn không thấy, ghi rõ giới hạn bằng câu trong `lombok.md`/README |
| M3 (`mapperChiDichDuLieu`) cấm `..port.out..` | Rule chủ thể `..mapper..`; Presenter Clean không phải mapper nên không bị; hệ quả là Presenter nhận Output Data thay vì mapper phụ thuộc Output Boundary | Giữ rule; ghi rõ hệ quả trong `rules/java-spring/README.md` + template Clean/Lombok nếu cần; không nới rule |
| `HexagonalArchitectureTest` chưa có rule đặt tên Adapter/Port/UseCase | Template Hex/CQRS đã ghi "kiểm bằng review"; claim `java-hexagonal-ddd.template.md:368` "ArchUnit ép cycle, naming, layered" mâu thuẫn | Không thêm rule (rủi ro false positive, cần spike riêng); sửa câu claim khớp rule thật (bỏ naming/cycle nếu không có rule; Onion/Clean nêu đúng rule hiện có); pin kiểm danh sách rule ↔ câu nêu |
| `java-hexagonal-ddd:310`, `java-clean:46,148,185` nói ArchUnit ép cycle/naming/layered | Claim rộng hơn file rule | Sửa câu chữ theo danh sách rule thật (Clean 11 rule, Hex 10 rule); không thêm rule mới trừ khi fixture cần |
| "pom module lõi ép framework" bỏ qua `shared` | `shared` có thể kéo Spring nếu khai; `sharedDocLap` chặn import Spring/JPA trong `shared` nhưng chưa được nêu trong câu claim pom | Sửa câu ở `java-*-template.md` + `README` rule: pom chặn core khai Spring; đường bắc cầu `shared` được `sharedDocLap` kiểm (không chỉ pom) |
| Contract inbound↔outbound thu hẹp còn web ↔ persistence (Python) | `web-khong-goi-persistence` chỉ nêu web↔persistence; sau P5 thêm contract riêng cho messaging/scheduler | Giữ nguyên phạm vi contract cũ, ghi đúng câu ở checklist/README; thêm `inbound-khong-goi-outbound` (P5) |
| `architecture-guide.html:312` ghi 5/6 module | Thiếu module tuỳ chọn/inbound/event-contract so với ARD/template | Sửa câu: nêu 5/6 module cố định + module tuỳ chọn (tối đa 8/10/9 theo kiểu) khớp template |
| `backend-migrate-architecture` G4 không nhắc `CrossCuttingArchitectureTest` | Skill không nêu copy file rule chung | Thêm vào bước G4/build của skill + reference liên quan (thuộc F3, xử lý cùng AC5.4) |
| `java-hexagonal-cqrs` overlay eGov chưa nhắc `shared`/`feign-client` | Bảng overlay eGov không có hai module tuỳ chọn | Thêm dòng/bullet ngắn có `[Unverified]` như mục F6 |

### 5. F3 + F7 — khung `backend-init` và Python scaffold

| Mục F3/F7 | Hiện trạng | Xử lý |
|---|---|---|
| `SKILL.md:33` liệt kê `src/shared/` luôn có | `src/shared/` ghi như cây chung, trong khi `shared` tuỳ chọn | Sửa thành "khi chọn `shared`"; bước 2b đã hỏi `shared` mặc định CÓ |
| `ApiExceptionHandler`/`LocaleConfig`/`MessageKeysTest` chưa giao cho skill | Bước 8 init ghi "không dựng ở bước này"; implement không nhắc | Giao `backend-implement` lượt slice đầu (khuyến nghị G1): dựng `LocaleConfig`, `ApiExceptionHandler`, `MessageKeysTest` cùng slice đầu vì cần key nghiệp vụ thật và dependency `spring-boot-starter-web`; sửa câu ở init step 8, `exceptions-i18n.md`, `backend-implement/SKILL.md`/`checklist.md`/`slice-workflow.md` |
| T3 thiếu pom gốc | Bước 6 nói tạo pom gốc nếu chưa có nhưng step 2b/rut ngắn không nêu | Nêu rõ ở `SKILL.md` bước 2b và `new-project-structure.md` bước 2/6 (tạo `pom.xml` gốc packaging `pom`, liệt kê module); kiểm bằng scaffold thật |
| T4 thiếu `junit-jupiter` ở pom con | Pom con tối giản không có test dependency | Bước 6: thêm `junit-jupiter` scope test vào module mà bảng template ghi test `junit-jupiter` (domain, application, shared, event-contract, inbound; web-api/infrastructure/bootstrap dùng `spring-boot-starter-test`/archunit theo template), chỉ ở module tương ứng |
| T6 Lombok ở pom cha cấp cho `shared`/`api-contract` | Bước 8 nói "kèm Lombok scope provided ... ở pom cha" → kế thừa xuống mọi module | Đổi: `lombok` vào `<dependencyManagement>` của parent, khai dependency thực tế chỉ ở module bảng Chiều phụ thuộc ghi (`domain`, `application`, `web-api`, `infrastructure`, `inbound`, `bootstrap` nếu bảng ghi; eGov `api-contract`); `shared`/`feign-client`/`event-contract` không nhận |
| T7 thiếu `messages.properties` gốc + `LocaleConfig` cần spring-webmvc | `messages.properties` gốc đã thêm ở `8def0bd6`; `LocaleConfig` cần `spring-webmvc` | Giữ `messages.properties` gốc; `LocaleConfig`/handler giao implement (cùng trên) nơi có `spring-boot-starter-web`; init ghi rõ không tạo hai lớp này |
| T8 bước 2 thiếu `api-contract`, `i18n/` | Bước 2 mapping cây chưa nêu module `api-contract` và thư mục `i18n` | Bổ sung mapping node step 2 cho API-contract (mọi kiểu Java) và `i18n/` đúng chỗ từng kiểu; kiểm hai chiều với template |
| T10 đổi `com.example` sửa cả comment đầu file rule | Bước 9 bảo đổi `com.example`; comment đầu file rule có `com.example` | Bỏ `com.example` khỏi comment đầu các file rule (hoặc hướng dẫn chỉ đổi `package` và `@AnalyzeClasses(packages = "com.example")`); kiểm grep |
| F7 Python scaffold thật (AC6.2 `not_run`) | Chưa chạy thật Python; `myapp.shared` chưa được tạo | Step 8 tạo `src/<bc>/shared/exception.py` (`DomainError`) khi chọn shared; chạy scaffold Python tối thiểu (`pytest -m unit`, `PYTHONUTF8=1 lint-imports`) và ghi research; giữ câu `[Unverified]` đến khi có kết quả |
| F7 `myapp.shared` trong khung/README test-layout | `(myapp.shared)` optional trong contract; `new-project-structure` chưa dựng | Như trên + kiểm `test-layout.md` hàng Kiến trúc ghi rõ tên contract theo kiểu (bỏ câu "ba file còn lại" chung chung), hàng Clean web/adapter client khác nhau bằng tên file |
| F7 `python-hexagonal-cqrs` khối `[tool.importlinter]` tự dựng, `checklist.md:18` | Đã kiểm 2026-12-30: không còn khối `[tool.importlinter]` trong template, pin đang cấm; checklist không còn claim importlinter tự dựng | Giữ pin; đọc lại từng dòng minor F7 khi code, mục nào đã sửa ghi "không còn" |
| F7 lệch tên `domain/exception` (Java) vs `domain/exceptions.py` (Python) | Hầu hết tài liệu đúng; còn chỗ trộn nếu có | Grep lại toàn `plugins/backend` khi code, sửa mọi chỗ dùng sai cho Python; `checklist.md` ghi rõ khác biệt |
| F7 Python AC6.2 `not_run`, bước 4/11–13 init | Chưa có bằng chứng chạy khung | Chạy thật (nếu tool có), ghi `research/scaffold-run.md`; nếu thiếu tool ghi `not_run` + lý do và nêu residual risk |

### 6. F4 — pin và routing

- Đổi tên `test/content/backend-cross-cutting.pin.mjs` → `test/content/86-backend-cross-cutting.pin.mjs`; thêm pin `test/content/87-backend-practices.pin.mjs` cho references mới.
- Sửa các assertion yếu: so đoạn đường dẫn nguyên vẹn (hàm `seg`), kiểm ngược ô `—` bảng README, kiểm mục lục theo link+sentence thay vì độ dài, kiểm ô Java nêu module, dòng mục lục lombok nêu điều kiện Spring Boot, kiểm python-clean theo cấu trúc, thay sha1 Trục 2 bằng kiểm predicate/rule trong file `.java` (và bỏ đòi 3 bullet cố định khi F6 rút gọn), AC9.4 chỉ đếm nguồn đã đọc, `backend-testing` lệnh marker rõ.
- Pin mới `87-backend-practices.pin.mjs` kiểm 5 reference: tồn tại, ≤150 dòng, `## Mục lục` nếu >100 dòng, từ khoá bắt buộc, link chéo hợp lệ.
- Routing: chạy trước/sau; dự kiến không đổi (không sửa description). Nếu G1 duyệt đổi description/thêm skill: thêm/sửa fixture có cả positive + negative và không sửa `rank1.lock.json` trong nhánh.

### 7. F5 + F6 — mẫu mã, tài liệu

| Mục | File | Sửa |
|---|---|---|
| F5 `KeyedException.args()` NPE | `cross-cutting/exceptions-i18n.md` | `this.args = args == null ? new Object[0] : args.clone();` (hoặc getter kiểm null); giữ nguyên pin KEYED (constructor `ErrorKey`, `Object... args`, enum kebab); giữ ≤150 dòng bằng cách rút câu khác |
| F5 bảng "Map ở biên" thiếu hàng | 4 template Java + 4 template Python | Thêm hàng ACL (`PaymentGatewayAdapter`/`HttpPaymentAdapter`) ở các template có adapter payment/storage; CQRS thêm hàng RowMapper đọc (đã có) + ACL; Clean thêm hàng Output Data→Presenter (đã có) + ACL; pin kiểm có hàng |
| F5 config in bí mật | `cross-cutting/configuration.md` | Java: record ghi đè `toString()` che `apiKey` (hoặc `@ToString.Exclude` nếu dùng Lombok — nhưng cấu hình core không Lombok, dùng `toString` tay); Python: `api_key: SecretStr` + `SecretStr` import; cập nhật chú thích `[Unverified]`; file ≤150 dòng |
| F5 Feign URL/timeout | `cross-cutting/feign-contract.md` | Decoder tách path segment bằng `URI.create(response.request().url()).getPath()` lấy đoạn cuối, không đưa query/URL vào message; thêm `connectTimeout`/`readTimeout` mặc định trong `BillingClientProperties` + câu áp timeout (`[Unverified]` nếu chưa chạy); pin FEIGN-DECODER giữ + kiểm timeout; ≤150 dòng |
| F6 CQRS áp được Clean, viết tắt | `ARD.md`, `architecture-guide.html`, 4 template | Sửa câu "Clean không có biến thể CQRS" → "không có template CQRS riêng cho Clean; CQRS là pattern áp được (tách ghi/đọc)"; thay `Hexagonal/CQRS` bằng `Hexagonal + CQRS`; sửa số module guide |
| F6 trích dẫn tác giả, ADR-0004, eGov | templates, `shared/principles.md`, references | Gắn `[Unverified]` cho trích dẫn Young/Dahan, Vernon, Ford/Parsons/Kua chưa đối chiếu; `principles.md:8` thay "xem ADR chốt ở init" (không trỏ ADR-0004 của repo aip) hoặc trỏ `docs/decisions/` của project; eGov overlay gắn `[Unverified]` chỗ `platform-exception`/`platform-security-core` chưa đọc |
| F6 review-dimensions trùng dài | `backend-code-review/references/review-dimensions.md` | Rút khối "Quy ước cắt ngang" còn lời dẫn trỏ `cross-cutting/README.md` + 3 hạng mục ngắn (config/exception/shared) không chép lại rule từng chữ; thêm 4 bullet trỏ references mới (AC2.4); pin đổi từ hash/3-bullet sang kiểm cấu trúc |

## Ảnh hưởng spec

- backend-templates: thêm R7, R8, R9 — R7 template Python P5–P8 + migration + consumer/scheduler + event contract; R8 references authz/dữ liệu/messaging/outbox/AsyncAPI/resilience/cache; R9 sửa F1–F7 (CQRS read model vào application, rule/pin/khung init/mẫu mã/tài liệu). Cập nhật `docs/specs/backend-templates/spec.md` (bỏ câu "Không gồm: template Python (chưa phủ)") và dòng `docs/specs/README.md` ở bước gộp.

## Ngoài phạm vi và anti-goal

- Không thêm skill mới, không đổi `description` skill/agent (floor 0); không thêm runtime dependency cho aip; không build step mới.
- Không sửa `core/`, `workflows/`, `cli/`, `adapters/`, `plugins/frontend`, `plugins/data`, `plugins/engineering`, `docs/requests/` của request khác; không sửa `docs/specs/` ngoài bước gộp quy định của lộ trình (việc gộp do phiên gốc làm sau merge — P3a chỉ khai ở design).
- Không viết code nghiệp vụ/skeleton mới cho project đích; khuôn mã trong references ≤ 15 dòng/khối, chỉ minh hoạ.
- Không chạy `routing-score --lock`, `floor-score --lock`, `skill-size --lock`; không push/merge/commit trong lượt soạn design.
- Không thêm event sourcing, saga framework, hay ràng buộc công nghệ broker cụ thể (chỉ khuôn Kafka/AMQP nêu ví dụ).
- Anti-goal lộ trình: không nâng trần floor/cỡ skill, không hạ ngưỡng routing, không làm đỏ contract đang xanh, không in/ghi secret.

## Ràng buộc

- Tiếng Việt có dấu, UTF-8 không BOM, LF; mã/khoá/tên file tiếng Anh; comment mã tiếng Việt 1–2 dòng chỉ khi có lý do (AGENTS.md Comments).
- File `.md` trong `plugins/backend` không chứa câu "duyệt diff trước commit" ngoài danh sách cho phép (contract `30-templates`), không nêu request/task trong nội dung ship (pin cấm `docs/requests`/`Task N`), link tương đối phải sống (pin kiểm), tên file trong `references/` không trùng giữa skill (contract `10-source`), mọi reference được SKILL.md nêu trực tiếp và > 100 dòng có `## Mục lục` (contract `81-references`).
- Giới hạn dòng pin: `cross-cutting/*.md` ≤ 150 dòng (configuration 132, exceptions 148, test-layout 146, feign 115, README 45); `java-clean.template.md` 400/400 (không được phình — sửa phải nét rút gọn tương đương); `python-*` 308–342/400; template Java khác 444–498 (chưa thấy pin trần dòng cho chúng, vẫn giữ gọn).
- `SKILL.md` build ≤ 12.000 ký tự, trần lock không tăng; không thêm chữ vào `backend-code-review/SKILL.md` (12.748 là trần, nguồn ≈ 11.827 code point — còn quá ít); `backend-implement`/`backend-api-contract` thêm tối đa 1 dòng mỗi skill.
- Mọi thay đổi `plugins/backend` nội dung chiếu: bump `.manifest.json` minor (hiện 1.24.4; kiểm lại trước khi bump) một lần, `node cli/lib/versions.mjs --lock`, build + test trước khi xong; nhánh chỉ `plugins/backend/` + `test/` + `docs/requests/2026-12-30-backend-enrich/` (+ lock dùng chung khi merge theo lộ trình).
- Ràng buộc nội dung: `[Unverified]`/`[Inference]` cho phần chưa chạy/chưa đối chiếu; AC phải đo được; mọi trích dẫn phải kiểm hoặc gắn nhãn; không chép bảng cross-cutting vào skill (pin chống chép).
- Tôn trọng quyết định F1 người dùng đã chốt; các lựa chọn khác (P5–P8 đặt chỗ, references location, multi-tenant/upload, chủ sở hữu handler) là quyết định của agent chờ G1 duyệt lại.

## Kiểm thử

| AC | Tầng / cách kiểm |
|---|---|
| AC1.1, AC1.4–AC1.6, AC2.1–AC2.4, AC3.1–AC3.2, AC4.2–AC4.5, AC5.1–AC5.2, AC5.4–AC5.5, AC6.1–AC6.3, AC7.1–AC7.5 | Pin nội dung (`test/content/86-backend-cross-cutting.pin.mjs`, `87-backend-practices.pin.mjs`) + contract hiện có (`81-references`, `30-templates`, `10-source`); chạy `node test/validate.mjs --only backend-cross-cutting --only backend-practices` (lặp `--only` nếu harness hỗ trợ, hoặc từng lệnh) và `npm test` |
| AC1.2, AC1.3, AC5.3 | Chạy thật (nếu máy có tool): `PYTHONUTF8=1 lint-imports` trên fixture Python; `mvn test` trên khung Maven rỗng / project tạm; `pytest -m unit`; ghi `research/rules-python.md`, `research/rules-java.md`, `research/scaffold-run.md` (thiếu tool → `not_run` + lý do) |
| AC2.5, AC3.3, AC4.1, AC6.4, AC7.6 | Đọc + grep lệnh ghi trong AC; routing-score trước/sau; fixture/lệnh ghi research |
| AC8.1–AC8.3, AC8.5 | `npm run build`, `npm test`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --only versions`, `git diff --stat` đối chiếu file scope; kiểm grep con trỏ `core:principles` |
| AC8.4 | `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs`, `node scripts/routing-score.mjs` (đọc số thật; không `--lock` các lock này) |
| AC6.1 pin mới | `node test/validate.mjs --only backend-cross-cutting` (tên mới vẫn chứa chuỗi `backend-cross-cutting`) |

Test mới đặt ở tầng thấp nhất bắt được lỗi: pin nội dung cho cấu trúc/câu khoá (không khoá từng chữ văn xuôi), fixture Maven/Python cho hành vi rule, không thêm test lặp lại contract sẵn có.

## Lệnh kiểm

```bash
node test/validate.mjs --only backend-cross-cutting
node test/validate.mjs --only backend-practices
node test/validate.mjs --only versions
npm run build
npm test
node scripts/floor-score.mjs
node scripts/skill-size.mjs
node scripts/routing-score.mjs
node cli/lib/versions.mjs --lock
node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-30-backend-enrich/
```

Chạy thật khi code (ghi kết quả vào mục Kiểm chứng): scaffold Java `mvn -q test` trong thư mục tạm; Python `PYTHONPATH=src PYTHONUTF8=1 lint-imports`, `pytest -m unit`; fixture rule Java `mvn -q test` (JDK 21, ArchUnit 1.3.0) — không có tool ghi `not_run` + lý do.

## Để G1 quyết

Mỗi ý đặt phương án khuyến nghị trước; chưa chốt thì design giữ khuyến nghị làm mặc định của agent.

1. **Chỗ đặt 4 references thực thi + AsyncAPI:** (A, khuyến nghị) `backend-implement/references/practices/` (4 file) + `backend-api-contract/references/asyncapi.md` — SKILL.md chỉ thêm 1 dòng, không chạm template chiếu; (B) thêm vào `cross-cutting/` — phải sửa 8 template, README và pin CROSS, tăng nội dung cài vào project; (C) thêm skill mới — vượt floor 250 và kích hoạt AC4.3, không khuyến nghị.
2. **Multi-tenant và upload:** (A, khuyến nghị) multi-tenant thành mục trong `authz.md`, upload park có lý do; (B) park cả hai (ghi lý do AC4.1); (C) multi-tenant + upload đều làm thành mục trong references (upload thêm ~40–60 dòng, cần chốt luồng scan/lưu trữ).
3. **P6 Python (migration):** (A, khuyến nghị) Alembic, `alembic.ini` + `migrations/` ở gốc project; (B) đặt `migrations/` trong package persistence (`src/billing/.../persistence/migrations/`) — gắn với persistence hơn nhưng `env.py` nằm trong package importable; (C) chỉ SQL thuần + bảng version tự quản — tránh thêm Alembic nhưng tự dựng lại công cụ.
4. **P7 Python (event contract):** (A, khuyến nghị) `docs/contracts/topics.md` + `docs/contracts/events/<topic>.schema.json` + `docs/contracts/asyncapi.yaml`; (B) package `src/<bc>/contract/` — đối xứng Java `event-contract` nhưng dễ bị import từ lõi; (C) chỉ `docs/topics.md` không schema file — ít ràng buộc hơn.
5. **P5 Python Clean (tên thư mục adapter):** (A, khuyến nghị) phẳng `adapter/messaging/`, `adapter/scheduler/`, `adapter/publisher/` (khớp `adapter/web`, `adapter/persistence` hiện có); (B) đổi cả Python Clean sang `adapter/in/{web,messaging,scheduler}` + `adapter/out/{persistence,messaging}` như Java Clean — nhất quán với Java nhưng đổi tên nhiều file/pin/tài liệu; (C) gom `adapter/messaging/{in,out}` — dễ lẫn inbound/outbound trong cùng package.
6. **Chủ sở hữu `ApiExceptionHandler`/`LocaleConfig`/`MessageKeysTest`:** (A, khuyến nghị) `backend-implement` lượt slice đầu dựng (cần key nghiệp vụ thật, dependency `spring-boot-starter-web` có sẵn); (B) `backend-init` dựng khung lớp + test rỗng (cần thêm dependency web và enum rỗng); (C) để người dùng tự chọn trong `backend-init` (mặc định implement).
7. **F2 rule đặt tên Hexagonal / `allowEmptyShould`:** (A, khuyến nghị) không thêm rule đặt tên, sửa câu claim + pin, giữ `allowEmptyShould(true)` cho mọi rule ranh giới và cập nhật số đo khung rỗng; (B) thêm rule đặt tên `*Adapter`/`*Port`/`*UseCase` + fixture (tăng rủi ro false positive, thêm thời gian spike); (C) bỏ `allowEmptyShould(true)` để khung rỗng đỏ (buộc project tạo code đủ tầng mới xanh — không khuyến nghị).
8. **Upload có làm không:** (A, khuyến nghị) park kèm lý do; (B) làm một mục ngắn trong `data-access.md`/`resilience-cache.md` (giới hạn size/content-type, stream, mã hoá tên file, xoá file mồ côi) chấp nhận `[Unverified]`.
9. **Không thêm skill mới / AC4.3 không phát sinh:** xác nhận (khuyến nghị) để giữ floor 0 và không phải thêm routing fixture/Verification.

## Để builder quyết

- Tên file/class minh hoạ trong template Python (consumer/scheduler/outbox/policy/migration) và mã mẫu ngắn trong references.
- Câu chữ cụ thể của từng câu claim/sửa tài liệu, miễn khớp AC và pin.
- Số hiệu pin mới (`86`, `87`) và tên test case pin; chi tiết cấu trúc fixture Maven/Python trong `research/`.
- Chia task theo lô: (1) pin F4 + references; (2) Python P5–P8/migration; (3) F1; (4) F2 rule + F3/T7; (5) F5/F6/F7; (6) bump/verify — không bắt buộc, builder chọn thứ tự để pin xanh dần.

## Rủi ro và câu hỏi mở

- [giả định] Các lỗ F2 (`@Value` tham số constructor, `@Data` all-final, số đo khung rỗng cũ) vẫn còn/đúng như minor ghi; chưa chạy fixture ở lượt soạn design. Nếu fixture cho kết quả khác, ghi kết quả thật và chỉ sửa tài liệu/pin cho khớp, không bịa lỗi.
- [giả định] Máy dựng có JDK 21, Maven 3.9.9, Python 3.13 (`py`) + import-linter 2.13 như đo 2026-12-09; lượt này chỉ kiểm Node. Thiếu tool khi code → `not_run` + lý do, nêu residual risk; không chặn các AC pin/tài liệu.
- [giả định] Routing hiện đạt 90%/95% (theo cột P3e) và không đổi vì P3a không sửa description; chưa chạy routing-score đến dòng tổng ở lượt soạn (chỉ thấy danh sách miss) — phải chạy lại đầu/cuối nhánh.
- Rủi ro: `java-clean.template.md` đang đúng 400/400 dòng pin; mọi sửa F2/F5/F6 phải rút gọn tương đương, dễ vượt trần nếu thêm câu. Giảm: thay câu thay vì chèn, kiểm pin sau mỗi lần sửa.
- Rủi ro: nhiều pin trong `86-...pin.mjs` ràng buộc câu chữ/layout cũ (ví dụ `cross-cutting` CROSS list 7 file, số contract Python, bảng test-layout 7 hàng); mọi thay đổi P5–P8/F1 dễ làm đỏ pin nếu không cập nhật đồng bộ. Giảm: sửa pin cùng task (TDD: đỏ vì lý do cũ rồi xanh), không nới pin thành kiểm yếu (F4 là dịp siết).
- Rủi ro: thêm nội dung references/template làm `backend-implement`/`backend-api-contract` vượt 12.000 nếu viết dài SKILL.md; ghi đè kế hoạch 1 dòng trỏ; `backend-code-review` không được thêm chữ vào SKILL.md (chỉ sửa references).
- Rủi ro: 4 template Python thêm P5–P8 vượt 400 dòng pin (hiện 308–342, còn 58–92 dòng mỗi file) → phải viết rất gọn (bảng + dòng `+ …`), có thể phải rút bớt câu trùng ở các mục Solution/Standards; nếu vẫn vượt, dừng và hỏi G1 (như quyết định java-template-variants).
- Rủi ro: trùng nội dung giữa references mới và `cross-cutting/` (transaction/outbox/exception đã có câu ngắn trong template) → pin chống chép chỉ kiểm tiêu đề bảng; giữ references mới nói cơ chế/quy tắc thực thi, template giữ chỗ đặt, tránh lặp dài.
- Rủi ro: `review-dimensions.md` có pin sha1 Trục 2 cũ; F6 rút khối sau Trục 2 và F4 đổi pin phải làm trong cùng nhánh để commit xanh, không xoá kiểm ngược (giữ kiểm rule names/predicate).
- Rủi ro: nhiều chỗ trong F7 minor có thể đã được sửa ở các task trước (đã thấy `[tool.importlinter]` và `messages.properties` gốc đã xử lý); khi code phải xác nhận lại để không tạo diff thừa hoặc khẳng định sai "còn lỗi".
- Rủi ro: `npm test` hiện có thể có ca đỏ theo tải máy (AC3.4 hook timing từng ghi nhận) hoặc khác biệt worktree; phải ghi rõ kết quả thật, không che.
- Câu hỏi mở chưa chốt: 9 ý ở `## Để G1 quyết`; ngoài ra khi code cần đọc lại `docs/requests/2026-12-24-java-template-variants/research/` và `report.md:128-129` (Python P5/P6) để tham khảo cách đặt tên/bằng chứng; chưa đọc toàn văn các research đó ở lượt soạn.

## Kiểm chứng

Đo ngày 2026-12-30 trên worktree P3a và trên `master` sau khi gộp P3b/P3c.

- Pin: `node test/validate.mjs --only backend-cross-cutting` 974 pass / 0 fail; `--only backend-practices` 70 pass / 0 fail; `--only references` 310 pass; `--only templates` 255 pass; `--only versions` xanh sau khi bump `1.25.0` và `versions.mjs --lock`; `npm test` trên master: xem báo cáo phiên gốc (chạy lại sau tích hợp).
- Fixture rule Java: 5 fixture dương 138 test xanh; fixture âm 8 test, 2 failure đúng dự kiến (6 vi phạm Lombok, 1 vi phạm `@Value`). Scaffold Java: Onion 23/23, CQRS 21/21, Clean 19/19; thuộc tính khung 158/158 (`research/rules-java.md`, `research/scaffold-run.md`).
- Python: 4 kiểu dương `lint-imports` exit 0 (8/7/7/7 kept); 4 kiểu âm exit 1 chỉ contract `Inbound adapter khong goi thang outbound adapter` đỏ; scaffold `lint-imports` 7 kept / 0 broken (`research/rules-python.md`, `research/scaffold-run.md`).
- Floor: 45.139 trên nhánh, 45.270 trên master sau khi gộp P3c (≤ 45.389 phần P3a; trần lộ trình 48.000). `skill-size`: không thêm ngoại lệ; `backend-migrate-architecture` 15.550 ≤ 15.557. Routing trên master sau gộp: positive 233/258 (90%), negative 178/187 (95%) (`research/routing.md`).
- Giới hạn ghi nhận (quyết định G3): `pytest -m unit` trên khung init rỗng trả exit 5 (0 test collected); giữ nguyên hiện trạng, không sinh test giả và không đổi AC5.3 — vế Java/cấu trúc/`lint-imports` của AC5.3 đạt.

| Nhóm | Kết quả |
|---|---|
| F1 CQRS Java | đã sửa: `InvoiceView`/`InvoiceReadRepository` vào `application/query`; `InvoiceResponse`/`IssueInvoiceRequest` ở `api-contract`; mapper ở `web-api`; cập nhật template CQRS, `ARD.md`, `cross-cutting/README.md`, `checklist.md`, pin 86 |
| F2 rule & claim | đã sửa: rule ArchUnit (`@Value` tham số ctor, Lombok domain), contract Python `inbound-khong-goi-outbound`, câu claim khớp rule, giữ `allowEmptyShould(true)`, cập nhật số đo khung rỗng |
| F3 khung `backend-init` | đã sửa: bỏ câu "chỉ Java", thêm node `shared`, mapping bước 2, `CrossCuttingArchitectureTest` trong `backend-migrate-architecture`; `ApiExceptionHandler`/`LocaleConfig`/`MessageKeysTest` giao `backend-implement` |
| F4 pin & routing | đã sửa: đổi tên pin sang `86-backend-cross-cutting.pin.mjs`, thêm ca âm, `backend-testing` lệnh pytest theo marker, `research/routing.md` |
| F5 mẫu mã | đã sửa: `KeyedException` null-safe, secret config, Feign timeout/decoder, bảng "Map ở biên" 8 template |
| F6 tài liệu | đã sửa: `ARD.md`, `architecture-guide.html`, nhãn `[Unverified]` trích dẫn/eGov, `shared/principles.md`, `review-dimensions.md` |
| F7 Python | đã sửa: tên `domain/exceptions.py`, `adapter/messaging|scheduler|publisher` phẳng, `docs/contracts/`, Alembic gốc project, `test-layout.md`, `checklist.md`; xác nhận khối `[tool.importlinter]` tự dựng đã không còn |

