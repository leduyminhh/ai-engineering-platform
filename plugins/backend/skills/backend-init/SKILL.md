---
name: backend-init
description: "Dựng khung nền cho backend project (Java, Python) mới: project-knowledge, ADR đầu tiên, docs/, contracts, layout src/ phân tầng theo kiến trúc chọn; chạy một lần mỗi project. Dùng khi người dùng muốn \"khởi tạo backend\", \"dự án backend mới\", \"setup project backend mới\". Không dùng khi đã có mã nguồn → backend-migrate-architecture."
order: 1
title: "Backend Init — Khởi tạo cấu trúc backend project"
runsIn: plan
invoke: once
disable-model-invocation: true
sharedAssets: templates/architecture, templates/structure
---

# Backend Init — Khởi tạo cấu trúc backend project

Skill tạo bộ khung TÀI LIỆU nền (cầu nối Cowork→Code) cho một BACKEND project (REST API /
service). Chạy MỘT LẦN khi bắt đầu project mới. Scaffold tài liệu, khung thư mục, thư mục test và
hạ tầng kỹ thuật không mang nghiệp vụ theo cấu trúc đã chốt (bước 2b) — KHÔNG sinh code nghiệp vụ
và KHÔNG sinh example; example use case là việc của lượt `backend-implement` đầu tiên.

## Tiền đề
- Project mới hoặc chưa có cấu trúc workflow. Nếu cấu trúc đã tồn tại: KHÔNG ghi đè — báo lại.
- Mọi bối cảnh nằm trong FILE (không dựa vào memory). Con người giữ 2 chốt: chọn phương án +
  duyệt diff trước merge/push (protected branch: mỗi commit).

## Quy trình

### 1. Khung chung (idempotent)
Copy nguyên cây `templates/` (đi kèm skill) vào gốc project, skip file đã có. Template `project-knowledge/`, `docs/requests/_TEMPLATE/` và `docs/decisions/_TEMPLATE.md` do skill core `artifact-templates` cung cấp, đã sinh sẵn vào cây này:
- `CLAUDE.md`, `README.md`
- `project-knowledge/` (project-overview, domain-context, architecture, source-structure,
  code-convention, tech-stack)
- `docs/requests/_TEMPLATE/` (requirement, design, plan), `docs/contracts/`
- `docs/decisions/` (_TEMPLATE, 0001, 0002-code-convention)
- `tests/`

Nếu project CHƯA có `AGENTS.md`: copy `AGENTS.template.md` (đi kèm skill) → `./AGENTS.md`. Đã
có thì giữ nguyên.

### 2. Hỏi thông tin nền + điền project-knowledge
- HỎI **stack** (Python / Java / Khác — mặc định Python) và **kiểu kiến
  trúc** muốn hướng tới (`layered` đơn giản / `onion-ddd` / `hexagonal-ddd` / `hexagonal-cqrs` /
  `clean`; so sánh ở `architecture/ARD.md` mục 4). Chọn mức đơn giản nhất đủ dùng. Chọn **Khác**
  → chưa có template kiến trúc cho stack đó: chỉ scaffold tài liệu nền và HỎI người dùng trước khi
  mô tả layout `src/`.
- Điền `project-knowledge/*` bằng PROSE theo lựa chọn: `architecture.md` + `source-structure.md`
  mô tả phân tầng đã chọn và Dependency Rule (tầng trên gọi tầng dưới; domain không biết hạ
  tầng); `code-convention.md`, `tech-stack.yml` theo stack. KHÔNG copy code mẫu.
- Ghi ADR cho quyết định lớn (stack, kiến trúc) vào `docs/decisions/`.

### 2b. Chốt cấu trúc và dựng khung
Chi tiết từng bước: `references/new-project-structure.md`; công cụ và schema ở `structure/`,
template kiến trúc ở `architecture/`, cùng cấp với file này (sharedAssets). Với stack Java/Python
đã chọn kiến trúc:
- Hỏi `basePackage` nếu chưa có. Hỏi thêm một dòng về hai phần tuỳ chọn: `shared` (mặc định CÓ)
  là module Java hoặc package Python; `feign-client` (mặc định KHÔNG) chỉ Java/Spring, chỉ thêm khi
  BC publish API cho service khác gọi bằng Feign. Dựng hai phần này là ngoại lệ của nhãn N4
  (`architecture/ARD.md` mục 9: AI không tự tạo module mới lúc implement; riêng `backend-init`
  dựng được lúc khởi tạo). Nội dung và ràng buộc: `architecture/cross-cutting/shared-module.md`,
  `architecture/cross-cutting/feign-contract.md`. Với Python, hỏi thêm `inbound` (mặc định KHÔNG;
  có thì dựng thư mục consumer/scheduler) và `event-contract` (mặc định KHÔNG; có thì tạo/giữ
  `docs/contracts/topics.md` + `docs/contracts/events/`). Python `shared` mặc định CÓ: dựng
  `src/<bc>/shared/__init__.py` và `exception.py` chứa `DomainError`; bản nháp bước 2 map node
  `api-contract`, `i18n/`, `migrations/` (chi tiết ở `references/new-project-structure.md` bước 2).
- Dựng bản nháp cây thư mục từ template kiến trúc, mở trang chỉnh sửa (`render`) cho người dùng
  sửa, `check-structure`, rồi DỪNG chờ người dùng xác nhận trong chat. Kiểu `layered` không có
  template và không có rule: dựng cây từ lựa chọn của người dùng, bỏ qua chép rule và ghi
  `not_run` kèm lý do.
- Ghi `project-knowledge/structure.json`, dựng thư mục theo cây (kèm `package-info.java`,
  `__init__.py` hoặc `.gitkeep`; node `kind: module` của Java có `pom.xml` con tối giản).
- Dựng thư mục test theo `architecture/cross-cutting/test-layout.md`: Java mỗi module có
  `src/test/java/<package>/` kèm `.gitkeep`, pom cha cấu hình surefire (`*Test`) và failsafe (`*IT`);
  Python có `tests/unit/`, `tests/integration/` và marker `unit`, `integration` với
  `--strict-markers` trong `pyproject.toml`.
- Dựng hạ tầng kỹ thuật không mang nghiệp vụ: Java tạo `pom.xml` gốc `packaging=pom` liệt kê module (nếu chưa có), `lombok` trong `<dependencyManagement>` của parent (chỉ module bảng Chiều phụ thuộc ghi mới khai dependency, không xuống `shared`/`api-contract`/`feign-client`/`event-contract`), `junit-jupiter` `<scope>test</scope>` ở đúng module bảng ghi; `lombok.config` (`architecture/cross-cutting/lombok.md`), `application.yml` mẫu (`architecture/cross-cutting/configuration.md`), lớp nền exception theo key và bundle `messages.properties` gốc + `messages_vi`/`messages_en` kèm cấu hình `MessageSource` (`architecture/cross-cutting/exceptions-i18n.md`); Python lớp nền exception và marker pytest. `ApiExceptionHandler`, `LocaleConfig`, `MessageKeysTest` (Java) và `error_handler.py` + catalog `i18n/vi.json`, `en.json` (Python) do `backend-implement` lượt slice đầu dựng/ghi (cần key nghiệp vụ thật và `spring-boot-starter-web`), `backend-init` không tạo. Đã chạy khung tối giản ngoài repo (mvn test, lint-imports xanh); [Unverified] chưa chạy trên project thật có đủ dependency framework.
- Chép rule ArchUnit/import-linter từ `structure/rules/` theo kiểu (`clean` → `CleanArchitectureTest.java` /
  `clean.importlinter`; `hexagonal-cqrs` → `CqrsArchitectureTest.java` / `cqrs.importlinter`; bảng đủ
  bốn kiểu ở reference), thay `basePackage` ở `package` và `@AnalyzeClasses(packages = ...)` (không sửa comment đầu file rule), chạy test kiến trúc trên khung rỗng (không có
  Maven/`import-linter` thì ghi `not_run` kèm lý do).
- Ghi khối cây vào `project-knowledge/source-structure.md` và khối chỉ dẫn ≤ 8 dòng vào
  `CLAUDE.md` bằng `write-block`.
- Seed `holds` cho node mapper/entity/dto (Java) và web/persistence (Python); `check-placement`
  trên khung rỗng phải exit 0; chép `structure-tool.mjs` vào `tools/` (không đè file có sẵn);
  nêu hai lệnh G-A, G-B cho `project-knowledge/quality-bar.md` (init không ghi file đó). Chi tiết:
  `references/new-project-structure.md` bước 2, 10, 12, 13.
Không ghi đè file có sẵn; không sinh code nghiệp vụ và không sinh example. Stack "Khác": bỏ qua bước này.

### 3. Tài liệu đặc thù backend (nhẹ)
- `project-knowledge/data-model.md`: ERD bằng Mermaid (không ảnh).
- Tuỳ chọn `docs/contracts/openapi.json`: bản GỘP khởi tạo rỗng-hợp-lệ nếu muốn công bố API ổn
  định — `{"openapi":"3.1.0","info":{"title":"<API>","version":"0.1.0"},"paths":{},"components":{"schemas":{}}}`.

### 4. Sau khi tạo
1. Liệt kê cây thư mục đã tạo.
2. Hướng dẫn: mỗi yêu cầu mới copy `docs/requests/_TEMPLATE/` → `docs/requests/<yyyy-mm-dd>-<ten-ngan>/`;
   mỗi quyết định kiến trúc tạo ADR mới đánh số tiếp.
3. Hỏi người dùng domain + mô hình dữ liệu để điền `project-knowledge/`.
4. KHÔNG viết code nghiệp vụ — mới chỉ scaffold tài liệu, khung thư mục, thư mục test, test kiến trúc
   và hạ tầng kỹ thuật không nghiệp vụ.

## Ranh giới an toàn

- Cấu trúc đã tồn tại → KHÔNG ghi đè, báo lại; khi copy `templates/` chỉ thêm file chưa có.
- KHÔNG sinh code nghiệp vụ (aggregate, use case, entity, controller nghiệp vụ) và KHÔNG sinh
  example; cho phép khung thư mục, file đánh dấu package, `pom.xml` con tối giản, thư mục test,
  test kiến trúc và hạ tầng kỹ thuật ở bước 2b.
- Con người chốt phương án và duyệt diff trước merge/push (protected branch: mỗi commit).

## Ghi chú
- Muốn tái cấu trúc kiến trúc mã nguồn về sau → recipe on-demand `backend-migrate-architecture`.
- Muốn externalize config/secret sang Vault/Consul → recipe on-demand `backend-migrate-vault-consul`.
