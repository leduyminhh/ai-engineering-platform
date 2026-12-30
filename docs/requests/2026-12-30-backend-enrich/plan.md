# Làm giàu plugin backend (P3a) Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Làm đầy đủ template Python P5–P8 (consumer, scheduler, migration, event contract, exception/policy), bốn references thực thi (authz, dữ liệu, messaging/outbox/AsyncAPI, resilience/cache) và đóng F1–F7 của request chuẩn hoá template 2026-12-09 mà không thêm skill, không tăng floor, không hạ ngưỡng routing.
**Architecture:** Mọi nội dung mới gắn vào `plugins/backend/templates/` và `references/` của skill có sẵn (không skill mới, không đổi `description`); pin nội dung `test/content/86-backend-cross-cutting.pin.mjs` được đổi tên + siết lại, thêm `test/content/87-backend-practices.pin.mjs` cho references mới; bằng chứng chạy thật ghi trong `docs/requests/2026-12-30-backend-enrich/research/`.
**Tech Stack:** Markdown/HTML templates, Node 20+ ESM pin (`test/content/*.pin.mjs`), Node tooling của repo (`test/validate.mjs`, `scripts/floor-score.mjs`, `scripts/skill-size.mjs`, `scripts/routing-score.mjs`); fixture ngoài repo cho Python (`import-linter`) và Java (`Maven` + ArchUnit 1.3.0, JDK 21) — thiếu tool ghi `not_run`.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** không có

## Bản đồ file

| File | Trách nhiệm | Task |
|---|---|---|
| `test/content/backend-cross-cutting.pin.mjs` | pin cũ, xoá sau `git mv` sang tên có số | Task 1 |
| `test/content/86-backend-cross-cutting.pin.mjs` | pin nội dung backend: đổi tên, siết F4, cập nhật theo mọi thay đổi nội dung | Task 1–21 |
| `test/content/87-backend-practices.pin.mjs` | pin mới cho 5 reference (tồn tại, giới hạn dòng, mục lục, từ khoá, link chéo) | Task 16–18 |
| `docs/requests/2026-12-30-backend-enrich/research/routing.md` | số routing trước/sau khi đo | Task 1, 24 |
| `docs/requests/2026-12-30-backend-enrich/research/rules-java.md` | lệnh + kết quả fixture ArchUnit, số đo khung rỗng | Task 8, 22 |
| `docs/requests/2026-12-30-backend-enrich/research/rules-python.md` | lệnh + kết quả fixture import-linter, số contract | Task 3, 22 |
| `docs/requests/2026-12-30-backend-enrich/research/scaffold-run.md` | kết quả chạy `backend-init` thật (Java, Python) | Task 22, 24 |
| `plugins/backend/templates/architecture/java-hexagonal-cqrs.template.md` | F1 read model vào `application/query`, mapper `InvoiceQueryDtoMapper`/`InvoiceCommandDtoMapper`, P8 vẫn đủ; bảng Map ở biên; câu claim F2/F6 | Task 2, 10, 14, 20 |
| `plugins/backend/templates/architecture/cross-cutting/README.md` | hàng mới + cột Python/Java cho `FILE-PLACEMENT`; câu "phía đọc CQRS" theo F1; mục lục | Task 2, 4, 5 |
| `plugins/backend/templates/architecture/ARD.md` | mục 5/8/10 theo F1, F6 (CQRS áp được Clean, không viết tắt `Hexagonal/CQRS`) | Task 2, 20 |
| `plugins/backend/templates/architecture/architecture-guide.html` | số module theo kiểu, câu claim CQRS/module đúng rule thật | Task 10, 20 |
| `plugins/backend/skills/backend-implement/references/checklist.md` | dòng Query CQRS, tên Python `domain/exceptions.py`, giao việc lớp nền cho implement | Task 2, 6, 11 |
| `plugins/backend/templates/structure/rules/python/onion.importlinter` | thêm contract `inbound-khong-goi-outbound` | Task 3 |
| `plugins/backend/templates/structure/rules/python/hexagonal.importlinter` | thêm contract `inbound-khong-goi-outbound` | Task 3 |
| `plugins/backend/templates/structure/rules/python/cqrs.importlinter` | thêm contract `inbound-khong-goi-outbound` | Task 3 |
| `plugins/backend/templates/structure/rules/python/clean.importlinter` | thêm contract `inbound-khong-goi-outbound` | Task 3 |
| `plugins/backend/templates/structure/rules/python/README.md` | tên + phạm vi contract, bảng kiểu → file, ghi chú `inbound-khong-goi-outbound` | Task 3 |
| `plugins/backend/templates/architecture/python-onion-ddd.template.md` | P5–P8, migration, consumer, scheduler, event contract, exception/policy/`Page` | Task 4, 15 |
| `plugins/backend/templates/architecture/python-hexagonal-ddd.template.md` | P5–P8, migration, consumer, scheduler, event contract, exception/policy/`Page` | Task 4, 15 |
| `plugins/backend/templates/architecture/python-hexagonal-cqrs.template.md` | P5–P8, migration, consumer, scheduler, event contract, exception/policy/`Page` | Task 4, 15 |
| `plugins/backend/templates/architecture/python-clean.template.md` | P5–P8 với `adapter/messaging`, `adapter/scheduler`, `adapter/publisher`; Summary F7 | Task 5, 6, 15 |
| `plugins/backend/templates/architecture/cross-cutting/test-layout.md` | gạch đầu dòng test cho consumer/scheduler/outbox/migration/contract; hàng Clean rõ tên file; còn ≤ 150 dòng | Task 6 |
| `plugins/backend/skills/backend-testing/SKILL.md` | lệnh `pytest -m unit` / `pytest -m integration` và ghi chú tương đương `not integration` | Task 7 |
| `plugins/backend/templates/structure/rules/java-spring/CrossCuttingArchitectureTest.java` | bắt `@Value` tham số constructor, bắt Lombok sinh method trong `..domain..`, giữ `allowEmptyShould` | Task 8 |
| `plugins/backend/templates/structure/rules/java-spring/README.md` | danh sách rule + hệ quả M3 (Presenter nhận Output Data), ghi đường bắc cầu `shared` | Task 8, 10 |
| `plugins/backend/skills/backend-init/SKILL.md` | bỏ câu "chỉ Java"; shared mặc định CÓ cho Python; pom gốc, `junit-jupiter`, Lombok `dependencyManagement`, giao lớp nền cho implement; bỏ `com.example` khỏi comment rule | Task 9, 11 |
| `plugins/backend/skills/backend-init/references/new-project-structure.md` | bước 1–2 Python P5–P8 + `shared`, bước 6/8/9/10 theo T3/T4/T6/T7/T8/T10, số đo khung rỗng thật | Task 9, 11 |
| `plugins/backend/templates/architecture/java-onion-ddd.template.md` | câu claim F2/F6; bảng Map ở biên | Task 10, 14, 20 |
| `plugins/backend/templates/architecture/java-hexagonal-ddd.template.md` | câu claim F2/F6; bảng Map ở biên | Task 10, 14, 20 |
| `plugins/backend/templates/architecture/java-clean.template.md` | câu claim F2/F6; bảng Map ở biên; giữ đúng 400 dòng | Task 10, 14, 20 |
| `plugins/backend/skills/backend-implement/SKILL.md` | giao lượt slice đầu dựng `ApiExceptionHandler`/`LocaleConfig`/`MessageKeysTest`; trỏ `references/practices/` | Task 11, 18 |
| `plugins/backend/skills/backend-migrate-architecture/SKILL.md` | G4 chép `CrossCuttingArchitectureTest.java` cùng rule đích | Task 12 |
| `plugins/backend/templates/architecture/cross-cutting/exceptions-i18n.md` | chủ sở hữu lớp nền; `KeyedException` chống null `args`; ≤ 150 dòng | Task 11, 13 |
| `plugins/backend/templates/architecture/cross-cutting/configuration.md` | che secret khi in (`toString`/`SecretStr`); `[Unverified]`; ≤ 150 dòng | Task 13 |
| `plugins/backend/templates/architecture/cross-cutting/feign-contract.md` | decoder không lộ URL/query; timeout mặc định; ≤ 150 dòng | Task 13 |
| `plugins/backend/skills/backend-implement/references/practices/authz.md` (mới) | authn/authz, nơi ép quyền, multi-tenant, ma trận test | Task 16 |
| `plugins/backend/skills/backend-implement/references/practices/data-access.md` (mới) | transaction, optimistic/pessimistic lock, phân trang offset/keyset, `Page` | Task 16 |
| `plugins/backend/skills/backend-implement/references/practices/resilience-cache.md` (mới) | timeout, retry/backoff/jitter, breaker/bulkhead, fallback, cache | Task 16 |
| `plugins/backend/skills/backend-implement/references/practices/messaging-outbox.md` (mới) | transactional outbox, relay, consumer idempotency/inbox, retry/DLQ, trỏ AsyncAPI | Task 17 |
| `plugins/backend/skills/backend-api-contract/references/asyncapi.md` (mới) | AsyncAPI, vị trí `docs/contracts/`, versioning/tương thích, kiểm drift | Task 17 |
| `plugins/backend/skills/backend-api-contract/SKILL.md` | một dòng trỏ `references/asyncapi.md` | Task 18 |
| `plugins/backend/skills/backend-code-review/references/review-dimensions.md` | 4 bullet authz/dữ liệu/messaging/resilience; rút khối "Quy ước cắt ngang" | Task 19 |
| `plugins/backend/shared/principles.md` | rà câu "ADR chốt ở init" (không trỏ ADR của aip) | Task 20 |
| `plugins/backend/.manifest.json` | bump minor (hiện 1.24.4 → ≥ 1.25.0) — **session chính** | Task 23 |
| `plugins/_versions.lock.json` | `node cli/lib/versions.mjs --lock` — **session chính** | Task 23 |
| `docs/specs/backend-templates/spec.md`, `docs/specs/README.md` | thêm R7–R9, bỏ câu Python chưa phủ — **session chính, bước gộp** | Task 24 |
| `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md` | trạng thái P3a ở bước gộp — **session chính** | Task 24 |
| `docs/requests/2026-12-30-backend-enrich/design.md` | `## Kiểm chứng`, bảng kết quả F1–F7 (AC7.6) | Task 24 |

## Global Constraints

- Không thêm skill/agent mới; không đổi `description` của skill/agent nào (floor +0 dự kiến; AC4.3 không phát sinh).
- Floor hiện đo 45.139, trần 48.000, P3a được 250 ký tự → ngưỡng `calc: 45139 + 250 = 45389`; `node scripts/floor-score.mjs` total ≤ 45.389. Không chạy `--lock` cho floor, skill-size, routing (chỉ `node cli/lib/versions.mjs --lock`).
- Trần `SKILL.md` đã build 12.000; lock `test/skill-size.lock.json` không được nới. `backend-code-review/SKILL.md` không thêm chữ; `backend-implement/SKILL.md` và `backend-api-contract/SKILL.md` mỗi file chỉ thêm 1 dòng trỏ reference.
- Routing: positive ≥ 90%, negative ≥ 95%, `node scripts/routing-score.mjs`; không sửa fixture cũ, không `--lock`.
- Giới hạn dòng pin: `cross-cutting/*.md` ≤ 150 dòng (`configuration.md` 132, `exceptions-i18n.md` 148, `test-layout.md` 146, `feign-contract.md` 115); `java-clean.template.md` đúng 400/400 (không phình); `python-*.template.md` 308–342/400; `README.md` cross-cutting ≥ 16 hàng, 9 cột, mỗi ô `—` hoặc backtick `<br>` backtick.
- Không chạy `npm test`/`npm run build`/`node test/validate.mjs` toàn bộ trong step của task trừ lệnh hẹp ghi trong từng step; bộ lệnh cuối nhánh ở mục riêng.
- Mã/tệp: UTF-8 không BOM, LF; nội dung tiếng Việt có dấu; tên file/class tiếng Anh; comment mã 1–2 dòng chỉ khi có lý do; không nêu `docs/requests`, `Task N` hay request id trong nội dung ship của plugin (pin cấm); link tương đối trong template phải sống.
- Mọi reference mới phải ≤ 150 dòng, có `## Mục lục` nếu > 100 dòng, được SKILL.md nêu trực tiếp, không trùng tên file reference giữa các skill trong plugin (contract `10-source`), link chéo ghi đủ tên skill + file.
- Tiêu chí gắn `[Unverified]`/`[Inference]` cho phần chưa chạy/chưa đối chiếu (thư viện, trích dẫn tác giả, overlay platform).
- Phạm vi ghi: chỉ `plugins/backend/` (trừ `.manifest.json` do Task 23 session chính), `test/content/`, `docs/requests/2026-12-30-backend-enrich/`; không sửa `core/`, `workflows/`, `cli/`, `adapters/`, `plugins/frontend|data|engineering`, `docs/architecture.md`, README gốc, `docs/specs/` ngoài Task 24.
- Mỗi task một commit qua `core:git-workflow` (header tiếng Anh `type(scope): summary`, body tiếng Việt, không dòng `Co-Authored-By`); chỉ commit trong worktree/nhánh của P3a, không push/merge.
- Lệnh kiểm tra hẹp dùng trong task: `node test/validate.mjs --only backend-cross-cutting`, `node test/validate.mjs --only references`, `node test/validate.mjs --only templates`, `node scripts/skill-size.mjs`; kết quả mong đợi ghi trong từng step.

## Review Focus

- Pin khoá câu chữ cũ: mỗi task nội dung phải sửa pin 86 cùng lúc, không nới kiểm yếu. Task 21 (ca âm dữ liệu giả) phủ các kiểm F4; Task 2, 4, 5, 8, 10, 11, 13, 19, 20 phủ câu mới bằng assertion đường dẫn/từ khoá.
- Nguy cơ vượt trần dòng (`java-clean` 400/400, `exceptions-i18n.md` 148/150, `test-layout.md` 146/150, `configuration.md` 132/150): pin 86 trong Task 2, 6, 8, 13 và Task 21 phủ; đọc diff xác nhận thay câu thay vì chèn.
- Lệch `InvoiceView`/`InvoiceResponse`/`IssueInvoiceRequest` giữa template, `README`, `ARD.md`, `checklist.md`: pin Task 2 (đường dẫn cây + câu mục 8/checklist) và grep toàn `plugins/backend` trong step Task 2 phủ.
- Số contract import-linter (7 cho onion/hex/clean, 8 cho cqrs sau khi thêm) và danh sách tên trong "Ép ranh giới" lệch: pin Task 3 (tên contract) + pin Task 4/5 (tên trong template khớp tên contract); Task 3 fixture thật hoặc `not_run` phủ.
- Số đo khung rỗng ArchUnit và scaffold T3/T4/T6/T7/T8/T10 sai thực tế: Task 8 + Task 22 chạy thật (hoặc `not_run` có lý do) ghi research; Task 9 chép số từ `research/rules-java.md`; pin Task 9 kiểm số trong `new-project-structure.md` khớp research (không có tool ghi `[Unverified]`, không bịa số).

### Task 1: Đổi tên pin sang 86 và đo routing nền
**Kind:** TOOLING
**TDD:** không — đổi tên file pin và sửa đếm nguồn AC9.4; kiểm bằng lệnh validate hẹp
**Ước lượng:** 15'
**Phủ AC:** AC6.1
**Files:**
- Modify: `test/content/backend-cross-cutting.pin.mjs`
- Create: `test/content/86-backend-cross-cutting.pin.mjs`
- Create: `docs/requests/2026-12-30-backend-enrich/research/routing.md`

**Interfaces:**
- Consumes: không có
- Produces: `test/content/86-backend-cross-cutting.pin.mjs`, `docs/requests/2026-12-30-backend-enrich/research/routing.md`

- [ ] **Step 1:** `git mv test/content/backend-cross-cutting.pin.mjs test/content/86-backend-cross-cutting.pin.mjs`; cập nhật comment đầu file ghi request nguồn cũ và P3a; sửa assertion AC9.4 trong pin để chỉ đếm nguồn có trạng thái đã đọc (bỏ đếm nguồn `[Unverified]`/chưa đọc).
- [ ] **Step 2:** Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi exit 0 (pin mới chạy). Chạy `node scripts/routing-score.mjs` và ghi dòng tổng positive/negative vào `research/routing.md` (không sửa fixture).
- [ ] **Step 3:** Commit qua `core:git-workflow`: `refactor(backend): rename cross-cutting pin and count only read sources`.

### Task 2: F1 — CQRS Java read model vào application
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC3.1, AC3.2, AC3.3
**Files:**
- Modify: `plugins/backend/templates/architecture/java-hexagonal-cqrs.template.md`
- Modify: `plugins/backend/templates/architecture/cross-cutting/README.md`
- Modify: `plugins/backend/templates/architecture/ARD.md`
- Modify: `plugins/backend/skills/backend-implement/references/checklist.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: `billing-application/src/main/java/com/acme/billing/application/query/InvoiceView.java`, `billing-api-contract/src/main/java/com/acme/billing/contract/dto/InvoiceResponse.java`, `billing-api-contract/src/main/java/com/acme/billing/contract/dto/IssueInvoiceRequest.java`, `InvoiceQueryDtoMapper`, `InvoiceCommandDtoMapper`

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: khối `CQRS-TREE` có `application/query/InvoiceView.java`; `billing-api-contract/.../dto/InvoiceResponse.java` và `IssueInvoiceRequest.java`; không còn `InvoiceView.java` dưới `billing-api-contract` cũng không còn `web-api/.../invoice/dto/IssueInvoiceRequest.java`; có `web-api/.../invoice/mapper/InvoiceQueryDtoMapper.java` và `InvoiceCommandDtoMapper.java`; bảng Chiều phụ thuộc giữ `application` chỉ `domain`; README câu đầu, ARD mục 8, checklist dòng Query CQRS nêu read model ở `application/query`, DTO đọc `InvoiceResponse` ở `api-contract`, map ở web. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa `java-hexagonal-cqrs.template.md` (cây, vai trò, mapper, bảng "Map ở biên" thêm hàng `InvoiceView` → `InvoiceResponse` tại `InvoiceQueryDtoMapper`), `cross-cutting/README.md` (câu phía đọc CQRS + hàng `FILE-PLACEMENT` response dto/read model), `ARD.md` mục 5/8, `checklist.md` dòng Query CQRS. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 3:** `grep -rn "InvoiceView\|IssueInvoiceRequest\|InvoiceResponse" plugins/backend` xem mọi chỗ còn nhắc đúng layout mới (sửa nếu lệch); chạy `node test/validate.mjs --only templates` và `node test/validate.mjs --only references`, mong đợi exit 0.
- [ ] **Step 4:** Commit qua `core:git-workflow`: `fix(backend): move CQRS Java read model into application`.

### Task 3: Python import-linter — contract inbound không gọi outbound
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.2, AC4.4
**Files:**
- Modify: `plugins/backend/templates/structure/rules/python/onion.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/hexagonal.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/cqrs.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/clean.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/README.md`
- Create: `docs/requests/2026-12-30-backend-enrich/research/rules-python.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: `inbound-khong-goi-outbound`, `test/content/86-backend-cross-cutting.pin.mjs`

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: cả 4 file `.importlinter` có `[importlinter:contract:inbound-khong-goi-outbound]` với `type = forbidden`, nguồn là `myapp.infrastructure.inbound.messaging` + `myapp.infrastructure.inbound.scheduler` (onion/hex/cqrs) hoặc `myapp.adapter.messaging` + `myapp.adapter.scheduler` (clean), đích gồm persistence + publisher/outbound; tổng contract sau thêm là 7 (onion, hexagonal, clean) và 8 (cqrs); `rules/python/README.md` nêu tên contract và nêu rõ `web-khong-goi-persistence` chỉ chặn web ↔ persistence. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Thêm contract vào 4 file theo cây thật (chỉ module có trong cây; ghi `source_modules`/`forbidden_modules` đúng cấu trúc `import-linter` 2.x đang dùng trong file); cập nhật `rules/python/README.md`; sửa assertion đếm cũ trong pin nếu có (6/7 → 7/8). Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 3:** Dựng fixture tạm ngoài repo (thư mục tạm hệ thống) chứa gói `myapp` tối thiểu cho kiểu `cqrs` và `clean`: chạy `PYTHONPATH=src PYTHONUTF8=1 lint-imports` — fixture đúng exit 0, fixture consumer import persistence exit khác 0. Ghi lệnh, exit code, số contract vào `research/rules-python.md`; máy thiếu Python/`import-linter` thì ghi `not_run` + lý do, thêm `[Unverified]` vào câu tương ứng trong README.
- [ ] **Step 4:** Commit qua `core:git-workflow`: `feat(backend): add python import-linter contract for inbound boundary`.

### Task 4: Python templates (onion, hexagonal-ddd, hexagonal-cqrs) P5–P8
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.4, AC1.6, AC1.7
**Files:**
- Modify: `plugins/backend/templates/architecture/python-onion-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/python-hexagonal-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/python-hexagonal-cqrs.template.md`
- Modify: `plugins/backend/templates/architecture/cross-cutting/README.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`, `inbound-khong-goi-outbound`
- Produces: `plugins/backend/templates/architecture/python-onion-ddd.template.md`, `plugins/backend/templates/architecture/python-hexagonal-ddd.template.md`, `plugins/backend/templates/architecture/python-hexagonal-cqrs.template.md`

- [ ] **Step 1:** Viết assertion đỏ trong pin 86 cho ba khối `<KIND>-TREE`: có `infrastructure/inbound/messaging/<consumer>.py` + `mapper.py`, `infrastructure/inbound/scheduler/<job>_scheduler.py`, `infrastructure/outbound/messaging/publisher_adapter.py` + `outbox/outbox_model.py` + `outbox/outbox_relay.py` (`outbound/event/publisher.py` ở onion), `alembic.ini` + `migrations/env.py` + `migrations/versions/`, `docs/contracts/topics.md` + `docs/contracts/events/` + `docs/contracts/asyncapi.yaml`, `application/exceptions.py`, `application/policy/...`, kiểu `*Command`/`*Query`/`Page` (cqrs: `application/query/ports.py` có `Page`; onion: `application/queries/` + `Page` ở `domain/repository/invoice_repository.py`); mỗi file ≤ 400 dòng; link chỉ tới 5 file cross-cutting Python; tên contract trong mục "Ép ranh giới" khớp tên contract thật (gồm `inbound-khong-goi-outbound`). Thêm assertion README có hàng cho các loại mới và ô cho 3 cột Python tương ứng (clean được điền ở Task 5). Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa 3 template (cây, vai trò, deps/import-linter, Implementation, Checklist, References đúng quy ước P5–P8 của design) và README (hàng + ô 3 cột Python). Giữ mỗi file ≤ 400 dòng bằng cách thay/rút câu trùng. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `feat(backend): add P5-P8 python templates for onion and hexagonal`.

### Task 5: Python Clean P5–P8 với adapter phẳng
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC1.1, AC1.4, AC1.6, AC1.7
**Files:**
- Modify: `plugins/backend/templates/architecture/python-clean.template.md`
- Modify: `plugins/backend/templates/architecture/cross-cutting/README.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`, `inbound-khong-goi-outbound`
- Produces: `plugins/backend/templates/architecture/python-clean.template.md`

- [ ] **Step 1:** Viết assertion đỏ trong pin 86 cho `CLEAN-TREE` Python: `adapter/messaging/<consumer>.py` + `mapper.py`, `adapter/scheduler/<job>_scheduler.py`, `adapter/publisher/publisher_adapter.py` + `outbox/outbox_model.py` + `outbox/outbox_relay.py`, `alembic.ini` + `migrations/env.py` + `migrations/versions/`, `docs/contracts/...`, `usecase/exception/invoice_not_found_error.py`, `usecase/policy/invoice_issue_policy.py`, `Page` ở `usecase/port/`; ≤ 400 dòng; tên contract đúng 7 (gồm `inbound-khong-goi-outbound`); README có ô cột clean Python cho các hàng mới. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa `python-clean.template.md` và bảng `FILE-PLACEMENT` cột clean Python (giữ mọi ô `—` không dùng lại nếu clean có node tương ứng). Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh; kiểm thanh đếm dòng file ≤ 400.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `feat(backend): add P5-P8 python clean template with flat adapters`.

### Task 6: test-layout và thuật ngữ Python theo P5–P8
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.5, AC5.5
**Files:**
- Modify: `plugins/backend/templates/architecture/cross-cutting/test-layout.md`
- Modify: `plugins/backend/skills/backend-implement/references/checklist.md`
- Modify: `plugins/backend/templates/architecture/python-clean.template.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: `plugins/backend/templates/architecture/cross-cutting/test-layout.md`

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: `test-layout.md` có gạch đầu dòng (không thêm hàng vào hai bảng 7 hàng) nêu test consumer/scheduler/outbox/migration/contract cho Java và Python (Python marker `unit`/`integration`, `PYTHONUTF8=1`), giữ ≤ 150 dòng; hàng Kiến trúc nêu đúng tên file `.importlinter` theo kiểu và hai hàng Clean web/adapter client không mơ hồ; `checklist.md` dùng `domain/exceptions.py` cho Python, `domain/exception/` cho Java; `python-clean.template.md` Summary không còn khẳng định chưa kiểm được ("blog 2012…") mà ghi `[Unverified]` hoặc bỏ. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa 3 file; rút câu trùng trong `test-layout.md` để thêm gạch đầu dòng mà vẫn ≤ 150 dòng; sửa `checklist.md` và Summary `python-clean.template.md`. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 3:** `grep -rn "domain/exception\b" plugins/backend/skills plugins/backend/templates/architecture/python-*` để chắc không còn chỗ bắt Python dùng `domain/exception/`; sửa nếu còn.
- [ ] **Step 4:** Commit qua `core:git-workflow`: `docs(backend): document new test layouts and align python naming`.

### Task 7: Lệnh pytest theo marker rõ ràng
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC6.3
**Files:**
- Modify: `plugins/backend/skills/backend-testing/SKILL.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: `backend-testing/SKILL.md` nêu `pytest -m unit` và `pytest -m integration` là lệnh chính, ghi chú `pytest -m "not integration"` (nếu giữ) tương đương khi mọi test unit có marker `unit` khớp `--strict-markers` của `test-layout.md`; pin không đòi nguyên văn chuỗi cũ. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa các dòng 45–57 của `backend-testing/SKILL.md` cho gọn theo ý trên (không đổi `description`). Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh; chạy `node scripts/skill-size.mjs`, mong đợi không file nào tăng quá trần.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(backend): lead pytest commands with marker selection`.

### Task 8: Rule ArchUnit — `@Value` tham số constructor, Lombok trong domain, fixture
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC4.1, AC4.2
**Files:**
- Modify: `plugins/backend/templates/structure/rules/java-spring/CrossCuttingArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/README.md`
- Create: `docs/requests/2026-12-30-backend-enrich/research/rules-java.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: `docs/requests/2026-12-30-backend-enrich/research/rules-java.md`

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: `CrossCuttingArchitectureTest.java` có nhánh kiểm tham số constructor cho `@Value` (duyệt method + `getParameters()`), rule domain không phụ thuộc Lombok bắt mọi method mang `lombok.Generated` trong `..domain..` (không chỉ setter); mọi rule ranh giới còn `allowEmptyShould(true)`; `exceptionPhaiCoKey`, `sharedDocLap`, `utilTinhFinalPrivateCtor` còn nguyên; README rule java-spring nêu hệ quả M3 (Presenter nhận Output Data). Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa `CrossCuttingArchitectureTest.java` + `rules/java-spring/README.md`. Dựng fixture Maven tạm ngoài repo (project tối giản, ArchUnit 1.3.0) cho 5 file rule: chạy `mvn -q test` (JDK 21, Maven 3.9.9) trên khung rỗng (có/không `package-info.java`) và trên ca vi phạm `@Value` tham số constructor + `@Data` all-final trong domain; ghi lệnh, exit code, số test/vi phạm và số test xanh của khung rỗng vào `research/rules-java.md`. Máy thiếu tool ghi `not_run` + lý do; ca không tái hiện được ghi rõ giới hạn vào research + README (`[Unverified]`).
- [ ] **Step 3:** Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh; `node test/validate.mjs --only templates`, mong đợi exit 0.
- [ ] **Step 4:** Commit qua `core:git-workflow`: `fix(backend): catch constructor @Value and lombok members in domain rules`.

### Task 9: backend-init — Python P5–P8, `shared`, bước 1–2, số đo khung rỗng
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.3, AC5.1, AC4.1
**Files:**
- Modify: `plugins/backend/skills/backend-init/SKILL.md`
- Modify: `plugins/backend/skills/backend-init/references/new-project-structure.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`, `docs/requests/2026-12-30-backend-enrich/research/rules-java.md`
- Produces: `plugins/backend/skills/backend-init/references/new-project-structure.md`

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: `backend-init/SKILL.md` không còn liệt kê `src/shared/` như luôn có; `new-project-structure.md` không còn câu "`inbound` và `event-contract` chỉ có ở Java; Python chưa có template"; bước 1 hỏi `inbound`/`event-contract` cho cả Python; bước 2b/2 mapping có `shared` mặc định CÓ cho Python (`src/<bc>/shared/__init__.py` + `exception.py` với `DomainError`), mapping node `api-contract`, `i18n/`, `migrations/`; bước 10 dùng số đo khung rỗng lấy từ `research/rules-java.md` (hoặc `[Unverified]` nếu research `not_run`), không còn "2/6, 2/6, 5/8". Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa `backend-init/SKILL.md` + `new-project-structure.md` theo AC1.3/AC5.1/AC4.1; giữ bảng/nhánh hướng dẫn hiện có, chỉ thay câu và thêm mapping. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `feat(backend): extend init structure to python P5-P8 and measured arch rules`.

### Task 10: F2 — câu claim ArchUnit/import-linter trong template và guide
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC4.3, AC4.5, AC7.5
**Files:**
- Modify: `plugins/backend/templates/architecture/java-onion-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/java-hexagonal-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/java-hexagonal-cqrs.template.md`
- Modify: `plugins/backend/templates/architecture/java-clean.template.md`
- Modify: `plugins/backend/templates/architecture/architecture-guide.html`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: `plugins/backend/templates/architecture/architecture-guide.html`, `plugins/backend/templates/structure/rules/java-spring/README.md`

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: các template Java không nêu "ArchUnit ép cycle/naming/layered" hay "query không dùng aggregate" như điều máy ép khi file rule không có rule tương ứng; câu "pom module lõi ép framework" nêu kèm `sharedDocLap` kiểm `shared`; `java-hexagonal-ddd.template.md` nêu đúng 10 rule, `java-clean.template.md` đúng 11 rule, Onion đúng 15, CQRS đúng 13, CrossCutting đúng 8 (theo file `.java`); guide nêu số module theo kiểu khớp template (Onion 5 + 3 tuỳ chọn tối đa 8; Hex/CQRS 6 + 4 tối đa 10; Clean 6 + 3 tối đa 9); câu quy ước chỉ review được ghi rõ "kiểm bằng review"; trích dẫn Young/Dahan, Vernon, Ford/Parsons/Kua trong template Java và overlay eGov (`be-egov-parent`, `platform-exception`, `platform-security-core`) mang `[Unverified]`/`[Inference]` khi chưa đối chiếu. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa câu trong 4 template + `architecture-guide.html` + `rules/java-spring/README.md` (danh sách rule + hệ quả `shared`); gắn `[Unverified]` cho các trích dẫn và overlay eGov chưa đối chiếu trong `java-onion-ddd`, `java-hexagonal-ddd`, `java-hexagonal-cqrs`, `java-clean`; `java-clean.template.md` phải giữ đúng ≤ 400 dòng nên thay câu, không chèn. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(backend): align arch rule claims with actual rule files`.

### Task 11: F3 — hạ tầng khung init, chủ sở hữu lớp nền
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC5.2
**Files:**
- Modify: `plugins/backend/skills/backend-init/SKILL.md`
- Modify: `plugins/backend/skills/backend-init/references/new-project-structure.md`
- Modify: `plugins/backend/skills/backend-implement/SKILL.md`
- Modify: `plugins/backend/skills/backend-implement/references/checklist.md`
- Modify: `plugins/backend/templates/architecture/cross-cutting/exceptions-i18n.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: `plugins/backend/templates/architecture/cross-cutting/exceptions-i18n.md`

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: `backend-init/SKILL.md` + `new-project-structure.md` nêu pom gốc (`packaging pom`, liệt kê module), `junit-jupiter` test scope đúng module bảng ghi, Lombok qua `dependencyManagement` parent (chỉ khai ở module được phép, không xuống `shared`/`api-contract`/`feign-client`/`event-contract`), `messages.properties` gốc + `messages_vi`/`messages_en`, bỏ `com.example` khỏi comment đầu file rule / hướng dẫn thay cẩn thận; bốn nơi (`backend-init/SKILL.md`, `new-project-structure.md`, `backend-implement/SKILL.md`, `exceptions-i18n.md` + `checklist.md`) nói cùng một chủ sở hữu cho `ApiExceptionHandler`, `LocaleConfig`, `MessageKeysTest`, `error_handler.py` (giao `backend-implement` lượt slice đầu theo G1). Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa 5 file theo nội dung trên; câu "không dựng ở bước này" của init thay bằng câu giao việc ghi rõ tên skill `backend-implement`; `exceptions-i18n.md` giữ ≤ 150 dòng (thay câu, không chèn). Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `fix(backend): hand off base i18n and error handler to first slice`.

### Task 12: `backend-migrate-architecture` G4 chép `CrossCuttingArchitectureTest`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 10'
**Phủ AC:** AC5.4
**Files:**
- Modify: `plugins/backend/skills/backend-migrate-architecture/SKILL.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: mục G4 (`### 8. Kiểm chứng ranh giới kiến trúc — CỔNG G4`) của `backend-migrate-architecture/SKILL.md` nêu chép `CrossCuttingArchitectureTest.java` từ `structure/rules/java-spring/` cùng file rule kiến trúc đích. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Thêm một câu vào mục G4 (không đổi `description`); chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh; chạy `node scripts/skill-size.mjs`, mong đợi `backend-migrate-architecture` không vượt trần lock 15.557 (chỉ thêm một câu ngắn trong headroom hiện có).
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(backend): copy cross-cutting rule in migrate G4`.

### Task 13: F5 — mẫu `KeyedException`, secret trong config, Feign decoder/timeout
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC7.1, AC7.2, AC7.3
**Files:**
- Modify: `plugins/backend/templates/architecture/cross-cutting/exceptions-i18n.md`
- Modify: `plugins/backend/templates/architecture/cross-cutting/configuration.md`
- Modify: `plugins/backend/templates/architecture/cross-cutting/feign-contract.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`, `plugins/backend/templates/architecture/cross-cutting/exceptions-i18n.md`
- Produces: `plugins/backend/templates/architecture/cross-cutting/configuration.md`, `plugins/backend/templates/architecture/cross-cutting/feign-contract.md`

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: `KEYED` chuẩn hoá `args` null (`args == null ? new Object[0] : args.clone()` trong constructor hoặc getter) và giữ constructor `(ErrorKey, Object...)`, enum key kebab, không constructor `String`; khối `PROPS` không in `apiKey` qua `toString` và `PY-SETTINGS` dùng `SecretStr` cho `api_key`; `FEIGN-DECODER` lấy đoạn path bằng `URI.create(...).getPath()` (không đưa URL/query vào message) và có timeout mặc định `connectTimeout`/`readTimeout` trong `*Properties` + câu `[Unverified]`; cả ba file ≤ 150 dòng. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa ba file; `exceptions-i18n.md` rút câu trùng để giữ ≤ 150 dòng, `configuration.md` cập nhật chú thích `[Unverified]`; `feign-contract.md` pin `FEIGN-DECODER` cũ cập nhật theo mẫu mới. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `fix(backend): harden cross-cutting samples for null args, secrets and feign`.

### Task 14: F5 — bảng "Map ở biên" Java (ACL, RowMapper)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15'
**Phủ AC:** AC7.4
**Files:**
- Modify: `plugins/backend/templates/architecture/java-hexagonal-cqrs.template.md`
- Modify: `plugins/backend/templates/architecture/java-hexagonal-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/java-onion-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/java-clean.template.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: bảng "Map ở biên"/Implementation của CQRS Java có hàng RowMapper đọc (dựng `InvoiceView`) và hàng ACL (`PaymentGatewayAdapter`/`HttpPaymentAdapter`); ba template còn lại có hàng ACL tương ứng; mỗi hàng nêu file/quy tắc đúng. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Thêm hàng vào bảng 4 template (giữ gọn, `java-clean.template.md` vẫn ≤ 400 dòng — thay câu trùng nếu cần). Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(backend): add ACL and row mapper rows to java boundary maps`.

### Task 15: F5 — bảng "Map ở biên" Python (ACL, read adapter)
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15'
**Phủ AC:** AC7.4
**Files:**
- Modify: `plugins/backend/templates/architecture/python-onion-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/python-hexagonal-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/python-hexagonal-cqrs.template.md`
- Modify: `plugins/backend/templates/architecture/python-clean.template.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: bảng "Map ở biên"/Implementation Python CQRS có hàng read adapter/mapper; cả bốn template có hàng ACL cho adapter ra ngoài (payment/storage) nếu cây có. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Thêm hàng vào 4 template Python, giữ mỗi file ≤ 400 dòng. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(backend): add ACL and read adapter rows to python boundary maps`.

### Task 16: References `authz`, `data-access`, `resilience-cache` + pin 87
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.1, AC2.5
**Files:**
- Create: `plugins/backend/skills/backend-implement/references/practices/authz.md`
- Create: `plugins/backend/skills/backend-implement/references/practices/data-access.md`
- Create: `plugins/backend/skills/backend-implement/references/practices/resilience-cache.md`
- Test: `test/content/87-backend-practices.pin.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `test/content/87-backend-practices.pin.mjs`, `plugins/backend/skills/backend-implement/references/practices/authz.md`, `plugins/backend/skills/backend-implement/references/practices/data-access.md`, `plugins/backend/skills/backend-implement/references/practices/resilience-cache.md`

- [ ] **Step 1:** Tạo pin mới `test/content/87-backend-practices.pin.mjs` (`export default async function run({ ok, ctx })`) với kiểm cho 3 file Task 16 + 2 file Task 17 (tồn tại, ≤ 150 dòng, `## Mục lục` nếu > 100 dòng, từ khoá bắt buộc theo AC2.1, link chéo không trỏ file không tồn tại; hai file chưa có đến từ Task 17 — phần Task 17 được thêm assertion sau). Với 3 file của Task 16, viết assertion từ khoá bắt buộc trước: `authz`: principal từ token, default-deny, ownership/resource, 401/403/404, mục `tenant` (cột `tenant_id`, lọc mọi truy vấn, test cách ly), ma trận role × action × resource, Spring Security + FastAPI dependency; `data-access`: transaction quanh use case, không gọi mạng trong transaction, optimistic (`@Version`/`WHERE version=?`), pessimistic (`FOR UPDATE`, thứ tự khoá), retry trần, offset vs keyset/cursor + tiebreaker + max size + `Page`, N+1; `resilience-cache`: timeout connect/read, retry chỉ lỗi tạm thời/không idempotent, backoff+jitter+trần, circuit breaker/bulkhead, fallback có dấu hiệu, cache key theo tenant + TTL + invalidation + stampede, Java Resilience4j/Python httpx+tenacity+redis. Chạy `node test/validate.mjs --only backend-practices`, mong đợi đỏ (file chưa có).
- [ ] **Step 2:** Viết 3 file reference (mỗi file ≤ 150 dòng, mã mẫu ngắn, ghi chú `[Unverified]` cho thư viện chưa đối chiếu, `authz.md` có mục multi-tenant AC2.5). Chạy `node test/validate.mjs --only backend-practices`, mong đợi xanh.
- [ ] **Step 3:** Chạy `node test/validate.mjs --only references`, mong đợi exit 0 (chưa có SKILL.md trỏ nên `81-references` không đòi; `10-source` không trùng tên). Commit qua `core:git-workflow`: `docs(backend): add authz, data access and resilience practices`.

### Task 17: References `messaging-outbox` và `asyncapi`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.1, AC2.2
**Files:**
- Create: `plugins/backend/skills/backend-implement/references/practices/messaging-outbox.md`
- Create: `plugins/backend/skills/backend-api-contract/references/asyncapi.md`
- Test: `test/content/87-backend-practices.pin.mjs`

**Interfaces:**
- Consumes: `test/content/87-backend-practices.pin.mjs`
- Produces: `plugins/backend/skills/backend-implement/references/practices/messaging-outbox.md`, `plugins/backend/skills/backend-api-contract/references/asyncapi.md`

- [ ] **Step 1:** Thêm assertion đỏ vào pin 87 cho `messaging-outbox.md` (transactional outbox ghi cùng transaction, relay, at-least-once, thứ tự theo key, dọn bảng; consumer idempotency/inbox khoá event_id, ack sau commit, retry/backoff/DLQ; map message→command ở biên; phân biệt `OutboxRelay` vs scheduler inbound; trỏ `backend-api-contract`, `references/asyncapi.md`) và `asyncapi.md` (channels/messages/payload schema; vị trí `docs/contracts/asyncapi.yaml`, `topics.md`, `docs/contracts/events/*.schema.json`; versioning/tương thích; kiểm drift; ví dụ envelope `eventId`/`occurredAt`/`aggregateId`/`version`; ít nhất một `[Unverified]`). Chạy `node test/validate.mjs --only backend-practices`, mong đợi đỏ.
- [ ] **Step 2:** Viết hai file (≤ 150 dòng mỗi file). Chạy `node test/validate.mjs --only backend-practices`, mong đợi xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(backend): add messaging outbox and asyncapi references`.

### Task 18: SKILL.md trỏ references mới
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 15'
**Phủ AC:** AC2.3
**Files:**
- Modify: `plugins/backend/skills/backend-implement/SKILL.md`
- Modify: `plugins/backend/skills/backend-api-contract/SKILL.md`
- Test: `test/content/87-backend-practices.pin.mjs`

**Interfaces:**
- Consumes: `test/content/87-backend-practices.pin.mjs`, `plugins/backend/skills/backend-implement/references/practices/authz.md`, `plugins/backend/skills/backend-implement/references/practices/data-access.md`, `plugins/backend/skills/backend-implement/references/practices/messaging-outbox.md`, `plugins/backend/skills/backend-implement/references/practices/resilience-cache.md`, `plugins/backend/skills/backend-api-contract/references/asyncapi.md`
- Produces: không có

- [ ] **Step 1:** Viết assertion đỏ trong pin 87: `backend-implement/SKILL.md` nêu `references/practices/` (một câu trỏ đủ 4 chủ đề) và `backend-api-contract/SKILL.md` nêu `references/asyncapi.md`; mỗi SKILL.md chỉ thêm không quá một dòng so với số dòng hiện tại. Chạy `node test/validate.mjs --only backend-practices`, mong đợi đỏ.
- [ ] **Step 2:** Thêm 1 dòng vào mỗi SKILL.md (không đổi `description`, không sửa chỗ khác). Chạy `node test/validate.mjs --only backend-practices` và `node test/validate.mjs --only references`, mong đợi exit 0; chạy `node scripts/skill-size.mjs`, mong đợi hai skill không vượt 12.000 (ước lượng còn ≈ 1.700 và ≈ 2.600 ký tự).
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(backend): point skills to new practice references`.

### Task 19: `review-dimensions.md` — 4 bullet mới, rút khối "Quy ước cắt ngang"
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC2.4, AC7.5
**Files:**
- Modify: `plugins/backend/skills/backend-code-review/references/review-dimensions.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: `review-dimensions.md` có 4 bullet/đoạn rà authz (thiếu kiểm quyền/ownership, tin tenant từ client), dữ liệu (transaction ngoài use case, thiếu lock/CAS, danh sách không giới hạn/không phân trang), messaging (dual-write, thiếu idempotency, không DLQ), resilience/cache (thiếu timeout, retry chồng, cache không invalidation/TTL), mỗi mục trỏ tên skill `backend-implement` + `references/practices/...` (không chép lại reference); khối "Quy ước cắt ngang" rút còn lời dẫn trỏ `cross-cutting/README.md` + 3 mục ngắn; pin không còn so sha1 Trục 2/đòi 3 bullet nguyên văn. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa `review-dimensions.md`; cập nhật assertion pin cũ tương ứng (chuyển sang kiểm cấu trúc). Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh. Không sửa `backend-code-review/SKILL.md`.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(backend): link review dimensions to new practices and slim cross-cutting block`.

### Task 20: F6 — ARD, guide, principles, trích dẫn
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC7.5
**Files:**
- Modify: `plugins/backend/templates/architecture/ARD.md`
- Modify: `plugins/backend/templates/architecture/architecture-guide.html`
- Modify: `plugins/backend/shared/principles.md`
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Viết assertion đỏ trong pin 86: `ARD.md` và `architecture-guide.html` nêu CQRS là pattern áp được cho mọi kiến trúc (Clean cũng dùng được, không còn ngụ ý "Clean không có CQRS"); trong `ARD.md` và `architecture-guide.html` không còn chỗ dùng `Hexagonal/CQRS` khiến hiểu CQRS chỉ có ở Hexagonal (danh sách tên kiến trúc như `Onion/Hexagonal/CQRS` trong `description` skill/agent hay tài liệu testing không đổi — không sửa `description`); `shared/principles.md` không trỏ `ADR-0004`; overlay eGov/citation đã xử lý ở Task 10, assertion chỉ kiểm lại `[Unverified]` còn đó. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ.
- [ ] **Step 2:** Sửa các câu trong `ARD.md`, `architecture-guide.html`, `shared/principles.md` (câu "xem ADR chốt ở init" → giữ ý "quy ước kiến trúc chốt ở init, ghi vào `project-knowledge/architecture.md`" hoặc trỏ ADR của project; không trỏ ADR của repo aip). Chạy `node test/validate.mjs --only backend-cross-cutting` + `node test/validate.mjs --only templates`, mong đợi xanh.
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(backend): fix CQRS wording in ARD, guide and principles pointer`.

### Task 21: Siết pin 86 theo F4 (AC6.2) và ca âm
**Kind:** TOOLING
**TDD:** không — file pin là test, không có code production; ca âm dữ liệu giả chứng minh pin đỏ
**Ước lượng:** 30'
**Phủ AC:** AC6.2, AC4.4
**Files:**
- Test: `test/content/86-backend-cross-cutting.pin.mjs`

**Interfaces:**
- Consumes: `test/content/86-backend-cross-cutting.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Tách logic kiểm bảng `FILE-PLACEMENT` thành helper thuần trong file pin (`placementPairs(rows, trees)` / `cellPairMismatches(...)` / `reverseDashMismatches(...)`); thêm ca âm bằng dữ liệu giả ngay trong pin: (i) đường dẫn chỉ khớp prefix (vd cây `adapter/messagingx/` với ô `adapter/messaging`) phải bị báo lệch; (ii) ô `—` trong khi cây có node khớp mẫu của hàng phải bị báo lệch. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi đỏ vì helper mới chưa có.
- [ ] **Step 2:** Cài các kiểm F4: (a) so đường dẫn theo đoạn nguyên vẹn (không prefix); (b) kiểm ngược ô `—` theo mẫu của từng hàng (bảng mẫu hàng → regex); (c) mục lục README kiểm link đích + câu nội dung thay vì độ dài; (d) ô bảng Java nêu module gốc (hoặc quy tắc suy module trong README) và dòng mục lục `lombok.md` nêu điều kiện Spring Boot; (e) bỏ sha1 đoạn Trục 2 ở `review-dimensions.md`, thay bằng đọc predicate chính từ từng file `rules/java-spring/*.java`; (f) kiểm python-clean theo cấu trúc cây/contract (gồm tên thư mục `usecase/port/`), không dựa câu chữ; AC4.4: đối chiếu danh sách rule thật (số lượng + tên class rule) với câu nêu trong template Java, fail khi template nêu rule không có hoặc bỏ sót; kiểm `inbound-khong-goi-outbound` có trong 4 file `.importlinter` và template nêu đúng tên. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh; chạy lại các ca âm vẫn báo lệch (không sửa ca âm cho khớp dữ liệu giả).
- [ ] **Step 3:** Commit qua `core:git-workflow`: `test(backend): harden cross-cutting pin with negative fixtures`.

### Task 22: Chạy thật fixture + scaffold và ghi research (AC5.3)
**Kind:** TOOLING
**TDD:** không — chạy đo/kiểm bằng tool ngoài, ghi research; không có test đỏ riêng
**Ước lượng:** 30'
**Phủ AC:** AC5.3
**Files:**
- Modify: `docs/requests/2026-12-30-backend-enrich/research/rules-java.md`
- Modify: `docs/requests/2026-12-30-backend-enrich/research/rules-python.md`
- Create: `docs/requests/2026-12-30-backend-enrich/research/scaffold-run.md`
- Modify: `plugins/backend/skills/backend-init/references/new-project-structure.md`
- Modify: `plugins/backend/skills/backend-init/SKILL.md`

**Interfaces:**
- Consumes: `docs/requests/2026-12-30-backend-enrich/research/rules-java.md`, `docs/requests/2026-12-30-backend-enrich/research/rules-python.md`
- Produces: `docs/requests/2026-12-30-backend-enrich/research/scaffold-run.md`

- [ ] **Step 1:** Chạy lại toàn bộ lệnh trong `research/rules-java.md` và `research/rules-python.md` (fixture Java + Python) nếu máy có tool; ghi kết quả cuối (lệnh, exit code, số xanh/đỏ) vào chính hai file.
- [ ] **Step 2:** Dựng project tạm ngoài repo theo `backend-init` bước 1–13 cho Java (`onion-ddd`, `hexagonal-cqrs`, `clean`) và Python (một kiểu): kiểm `pom.xml` gốc có packaging `pom` + module; `junit-jupiter` test scope đúng module; Lombok không lan sang `shared`/`api-contract`/`feign-client`/`event-contract` (pom cha dùng `dependencyManagement`); `messages.properties` gốc + `messages_vi`/`messages_en`; cây module đúng template (Onion web ở `infrastructure`, CQRS web ở `web-api`); chạy `mvn -q test` (hoặc lệnh tương đương ghi trong template), `PYTHONPATH=src PYTHONUTF8=1 lint-imports`, `pytest -m unit`; ghi lệnh + exit code + số test vào `research/scaffold-run.md`; thiếu JDK 21/Maven 3.9.9/Python 3.13 thì ghi `not_run` + lý do từng phần.
- [ ] **Step 3:** Đối chiếu câu/số trong `new-project-structure.md` + `backend-init/SKILL.md` với kết quả research: lệch thì sửa tài liệu (hoặc giữ `[Unverified]` nếu `not_run`); ghi bảng khẳng định → file:line → khớp|lệch ở cuối `research/scaffold-run.md`. Chạy `node test/validate.mjs --only backend-cross-cutting`, mong đợi xanh.
- [ ] **Step 4:** Commit qua `core:git-workflow`: `test(backend): run scaffold and rule fixtures and record results`.

### Task 23: Bump version backend + versions lock (session chính)
**Kind:** TOOLING
**TDD:** không — chỉ bump manifest và lock; kiểm bằng validate versions
**Ước lượng:** 10'
**Phủ AC:** AC8.3
**Files:**
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/_versions.lock.json`

**Interfaces:**
- Consumes: không có
- Produces: không có

- [ ] **Step 1:** Đọc lại `plugins/backend/.manifest.json` đầu nhánh (hiện 1.24.4; nếu nhánh gốc đã lên cao hơn thì bump minor trên bản mới nhất): tăng minor một lần, không sửa trường khác. Chạy `node cli/lib/versions.mjs --lock`; chạy `node test/validate.mjs --only versions`, mong đợi exit 0.
- [ ] **Step 2:** Commit qua `core:git-workflow`: `chore(backend): bump plugin version for P3a`.

### Task 24: Kiểm cuối nhánh, living spec, Kiểm chứng và kết quả F1–F7 (session chính)
**Kind:** TOOLING
**TDD:** không — kiểm bằng bộ lệnh cuối nhánh, đo floor/skill-size/routing; cập nhật tài liệu
**Ước lượng:** 25'
**Phủ AC:** AC6.4, AC7.6, AC8.1, AC8.2, AC8.4, AC8.5, AC1.7
**Files:**
- Modify: `docs/requests/2026-12-30-backend-enrich/design.md`
- Modify: `docs/requests/2026-12-30-backend-enrich/research/routing.md`
- Modify: `docs/specs/backend-templates/spec.md`
- Modify: `docs/specs/README.md`
- Modify: `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md`

**Interfaces:**
- Consumes: `docs/requests/2026-12-30-backend-enrich/research/routing.md`, `docs/requests/2026-12-30-backend-enrich/research/scaffold-run.md`, `test/content/86-backend-cross-cutting.pin.mjs`, `test/content/87-backend-practices.pin.mjs`
- Produces: không có

- [ ] **Step 1:** Chạy bộ lệnh ở mục `## Lệnh kiểm cuối nhánh` (build, toàn bộ test, floor, skill-size, routing, versions); ghi số thật (routing trước/sau, floor, skill-size) vào `research/routing.md` và `## Kiểm chứng` của `design.md`; chạy `node scripts/floor-score.mjs` thấy total ≤ 45.389 (`calc: 45139 + 250 = 45389`); routing positive ≥ 90%, negative ≥ 95%; `git diff --name-only` so với nhánh gốc xác nhận không chạm `core/`/`workflows/` và chỉ gồm file trong bảng **Phạm vi → file / park** của design (AC8.1); grep `output-contract` trong `plugins/backend` thấy không trỏ `core/principles/workflow-output-contract.md` như luật session chính (AC8.5); xác nhận không có skill/agent mới (`git diff --name-only` không có file skill mới ngoài các reference đã khai → AC4.3/AC8.2).
- [ ] **Step 2:** Ghi vào `design.md` mục `## Kiểm chứng` + bảng kết quả từng mục F1–F7 (`đã sửa <file/commit>` | `không còn` | `không tái hiện`/`park` kèm lý do); cập nhật `docs/specs/backend-templates/spec.md` (thêm R7, R8, R9 theo mục Ảnh hưởng spec; bỏ câu "Không gồm: template Python (chưa phủ)") và dòng năng lực `backend-templates` ở `docs/specs/README.md`; cập nhật hàng P3a trong `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md` theo trạng thái thật (chỉ ở bước gộp/merge, không sửa gì khác trong file roadmap).
- [ ] **Step 3:** Commit qua `core:git-workflow`: `docs(backend): record P3a verification and update backend-templates spec`.

## Lệnh kiểm cuối nhánh

Chạy ở worktree P3a (không chạy ở checkout chính); ghi nguyên văn output tóm tắt vào `design.md` (`## Kiểm chứng`):

- `node test/validate.mjs --only backend-cross-cutting`
- `node test/validate.mjs --only backend-practices`
- `node test/validate.mjs --only references`
- `node test/validate.mjs --only templates`
- `node test/validate.mjs --only versions`
- `npm run build` (dựng `build/claude` từ worktree; không build ở `E:/Mine/AI/ai-engineering-platform`)
- `npm test` (toàn bộ suite; nếu có ca đỏ ngoài phạm vi có sẵn thì ghi tên ca + lý do)
- `node scripts/floor-score.mjs` — total ≤ 45.389 (`calc: 45139 + 250 = 45389`)
- `node scripts/skill-size.mjs` — không file nào vượt 12.000 hoặc trần lock hiện có
- `node scripts/routing-score.mjs` — positive ≥ 90%, negative ≥ 95%
- `node cli/lib/versions.mjs` — lock khớp build

## Ghi chú — việc của session chính / file dùng chung

- Lượt lập plan này chỉ ghi `plan.md` + dòng Trạng thái của `design.md`; không implement, không commit/push/merge, không sửa file dùng chung (manifest, lock, `docs/specs`, `docs/architecture.md`, README gốc, `core/`, `workflows/`).
- Task 23 và Task 24 là việc của session chính (kind TOOLING: session chính tự làm, review bằng general-purpose): bump `plugins/backend/.manifest.json` + `node cli/lib/versions.mjs --lock` (`plugins/_versions.lock.json`), cập nhật `docs/specs/backend-templates/spec.md` + `docs/specs/README.md` ở bước gộp, ghi `## Kiểm chứng`/kết quả F1–F7, cập nhật trạng thái P3a trong `docs/requests/2026-12-25-aip-upgrade-roadmap/design.md`; xoá `plan.md` khi request `merged` và đặt `Trạng thái: merged <hash>`.
- Không sửa `docs/architecture.md`, README gốc, `docs/decisions/` (không có ADR mới: các quyết định đã chốt ở G1 design này), `core/`, `workflows/`, `cli/`, `adapters/`, plugin khác.
- Nhánh thực thi: tạo từ `master` sau khi P3e đã merge (`34f5c395`); worktree hiện tại `backend-enrich-p3a` chỉ dùng để soạn design/plan. Không push/merge; commit mỗi task qua `core:git-workflow`, không dòng `Co-Authored-By`.
- G1 đã chốt (2026-12-30): references ở `backend-implement/references/practices/` + `backend-api-contract/references/asyncapi.md`; multi-tenant là mục trong `authz.md`, upload park; Alembic gốc project; P7 `docs/contracts/`; Python Clean dùng `adapter/messaging`, `adapter/scheduler`, `adapter/publisher` phẳng; `ApiExceptionHandler`/`LocaleConfig`/`MessageKeysTest` giao `backend-implement` lượt slice đầu; F2 giữ `allowEmptyShould(true)`, không thêm rule đặt tên, sửa câu claim + số đo khung rỗng + pin; không thêm skill mới (AC4.3 không phát sinh); các khuyến nghị còn lại theo design.
- Tổng ước lượng 24 task: 550 phút (~9h) theo `**Ước lượng:**` từng task (gồm 2 task session chính); là điểm tham chiếu cho G2, thực tế có thể ngắn hơn khi pin nội dung đi nhanh.

## Ghi chú tự kiểm (trước G2)

- AC phủ: 40/40 AC có ít nhất một task trong `**Phủ AC:**` (đối chiếu AC1.1–AC8.5; chi tiết: AC1.x→Task 3–6,9,22,24; AC2.x→Task 16–19; AC3.x→Task 2; AC4.x→Task 3,8,9,10,21,22; AC5.x→Task 6,9,11,12,22; AC6.x→Task 1,7,21,24; AC7.x→Task 13–15,19,20,24; AC8.x→Task 23,24).
- Lưu ý khi chạy `check-request.mjs` lúc lập plan: test file mới (`86-backend-cross-cutting.pin.mjs`, `87-backend-practices.pin.mjs`) chưa tồn tại → W9 cho các path này là dự kiến; W7 có thể báo các AC ID chưa được pin cũ nhắc vì phần lớn assertion AC mới được thêm trong lúc thực thi task (pin cũ chỉ nhắc các AC trùng số cũ) — không xoá path test để tắt cảnh báo.
- Không tạo `tasks.md`; plan tự chia task theo design đã duyệt.
