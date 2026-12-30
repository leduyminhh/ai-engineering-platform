# Chạy khung `backend-init` thật — Java và Python (Task 22, 2026-12-30)

Môi trường: Windows 11, JDK 21.0.6 (Oracle), Maven 3.9.9, Node v24.16.0, `py -3` Python 3.13.14, pytest 9.1.1, import-linter 2.13 (`C:/Users/ldmle/AppData/Local/Packages/PythonSoftwareFoundation.Python.3.13_qbz5n2kfra8p0/LocalCache/local-packages/Python313/Scripts/lint-imports.exe`). Khung dựng ngoài repo tại `C:/Users/ldmle/AppData/Local/Temp/aip-p3a-scaffold/` bằng script tạm `aip-p3a-scaffold-gen.mjs` theo `plugins/backend/skills/backend-init/references/new-project-structure.md` bước 1–13 (base package Java `com.acme.billing`, Python `billing`), không commit.

## Phạm vi khung tạm

- Java: ba khung Maven nhiều module `java-onion-ddd`, `java-hexagonal-cqrs`, `java-clean`; mỗi khung có thư mục package theo template, `package-info.java`, `.gitkeep` test, `pom.xml` gốc `packaging=pom` + `pom.xml` con tối giản, `lombok.config`, `application.yml` bootstrap, `i18n/messages*.properties`, lớp nền `ErrorKey`/`KeyedException`, rule `*ArchitectureTest` + `CrossCuttingArchitectureTest` đã đổi `basePackage`.
- Python: một khung `python-clean` (cây `src/billing/...`, `shared/exception.py`, `.importlinter` 7 contract, `pyproject.toml` marker, `alembic.ini`/`migrations/`, `docs/contracts/*`).
- Khung tạm chỉ khai dependency framework/test tối thiểu cần để biên dịch và chạy rule: `lombok` trong `dependencyManagement` (scope `provided`), `junit-jupiter` 5.10.2 test đúng module, `archunit-junit5` 1.3.0 test ở bootstrap, `spring-context` 6.1.11 test ở bootstrap để rule `@Value` biên dịch được. Không dựng đầy đủ dependency template (`spring-boot-starter-test`, `spring-boot-starter-web`, `mockito`, JPA/messaging, `spring-boot-maven-plugin`), không dựng tài liệu `project-knowledge/`, không chạy `structure-tool.mjs`/`check-placement`; không sinh code nghiệp vụ hay example.

## Lệnh và kết quả

| Lệnh | Exit | Kết quả thật |
|---|---|---|
| `node C:/Users/ldmle/AppData/Local/Temp/aip-p3a-scaffold-gen.mjs` | 0 | Dựng đủ 3 khung Java + 1 khung Python |
| `node C:/Users/ldmle/AppData/Local/Temp/aip-p3a-scaffold-check.mjs` | 0 | **158/158 pass, 0 fail** (kiểm pom gốc/module, junit-jupiter, Lombok, message bundle, lombok.config, package web, `.gitkeep`, rule đổi basePackage, cây Python, contract, marker, migrations, docs/contracts) |
| `mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-scaffold/java-onion-ddd/pom.xml test` | 0 | 23 test xanh: `OnionArchitectureTest` 15 + `CrossCuttingArchitectureTest` 8; 0 fail |
| `mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-scaffold/java-hexagonal-cqrs/pom.xml test` | 0 | 21 test xanh: `CqrsArchitectureTest` 13 + `CrossCuttingArchitectureTest` 8; 0 fail |
| `mvn -q -f C:/Users/ldmle/AppData/Local/Temp/aip-p3a-scaffold/java-clean/pom.xml test` | 0 | 19 test xanh: `CleanArchitectureTest` 11 + `CrossCuttingArchitectureTest` 8; 0 fail |
| `PYTHONPATH=C:/Users/ldmle/AppData/Local/Temp/aip-p3a-scaffold/python-clean/src PYTHONUTF8=1 <lint-imports.exe> --config C:/Users/ldmle/AppData/Local/Temp/aip-p3a-scaffold/python-clean/.importlinter --no-cache` | 0 | Analyzed 23 files; **7 contract kept, 0 broken** |
| `py -3 -m pytest -c C:/Users/ldmle/AppData/Local/Temp/aip-p3a-scaffold/python-clean/pyproject.toml -m unit C:/Users/ldmle/AppData/Local/Temp/aip-p3a-scaffold/python-clean/tests/unit` | 5 | `collected 0 items`, `no tests ran` — khung init không sinh test nên pytest trả 5; **không tính là xanh**, ghi nhận thật |

Tổng Java scaffold: 63 test xanh, 0 fail. Ghi chú: lần đầu sinh khung có khai thêm `junit-jupiter` test ở bootstrap trái bước 6 (module dùng `archunit-junit5` không thêm `junit-jupiter`); đã sửa script tạm cho khớp bảng Chiều phụ thuộc, sinh lại và chạy lại cả 3 khung vẫn 23/21/19 test xanh (ArchUnit kéo JUnit transitively).

Fixture rule chạy lại cuối nằm ở `research/rules-java.md` (5 fixture dương 138 test xanh, fixture âm 8 test / 2 failure đúng dự kiến) và `research/rules-python.md` (4 kiểu dương exit 0, 4 kiểu âm exit 1 chỉ contract `Inbound adapter khong goi thang outbound adapter` đỏ).

## Không chạy (`not_run`)

- `structure-tool.mjs render/check-structure/check-placement/markdown`, `write-block`, chép `tools/structure-tool.mjs`: `not_run` — khung tạm không dựng phần tài liệu/công cụ của bước 4, 11, 12, 13; cần project tạm đầy đủ theo `SKILL.md` bước 1.
- Build Spring Boot đầy đủ (`spring-boot-maven-plugin repackage`, `spring-boot-starter-test`, `spring-boot-starter-web`, JPA, messaging): `not_run` — local Maven repo chỉ có dependency tối thiểu; đây là hạn chế của khung tạm, không phải lỗi template.
- Chạy thật `MessageSource`/`LocaleConfig`, `ApiExceptionHandler`, `error_handler.py`, migration Alembic, test integration/Docker, test hành vi nghiệp vụ: `not_run` — các phần này do `backend-implement` lượt slice đầu dựng, không thuộc khung init.

## Bảng khẳng định → file:line → khớp|lệch

| Khẳng định trong tài liệu init | file:line | Kết quả |
|---|---|---|
| Java `pom.xml` gốc `packaging=pom`, liệt kê module | `new-project-structure.md:25` (bước 6), `backend-init/SKILL.md:73` | Khớp — cả 3 khung có packaging `pom`; module khớp bảng kiểu (8/10/9 module) |
| `junit-jupiter` test scope ở đúng module bảng ghi; bootstrap chỉ thêm `archunit-junit5` (và starter-test theo template) | `new-project-structure.md:25`, `backend-init/SKILL.md:73` | Khớp — shared/domain/application/event-contract/inbound có `junit-jupiter` test; api-contract/feign-client/web-api/infrastructure/adapter/framework/bootstrap không khai; bootstrap chỉ archunit-junit5 + spring-context tối thiểu |
| Lombok khai qua `<dependencyManagement>` pom gốc scope `provided`; không có dependency Lombok ở shared/api-contract/feign-client/event-contract | `new-project-structure.md:25,27`, `backend-init/SKILL.md:73` | Khớp — 158 check xác nhận `dependencyManagement` có lombok provided; các module cấm không có lombok; Lombok thực tế chỉ ở domain/application/infrastructure (Onion), domain/application/web-api/infrastructure/inbound (CQRS), entity/usecase (Clean) |
| Bundle `messages.properties` gốc + `messages_vi.properties` + `messages_en.properties` ở module web đúng kiểu | `new-project-structure.md:27`, `backend-init/SKILL.md:73` | Khớp — Onion ở `billing-infrastructure`, CQRS ở `billing-web-api`, Clean ở `billing-adapter`; đủ 3 file; `application.yml` bootstrap có `spring.messages.basename: i18n/messages` |
| `lombok.config` gốc; lớp nền exception theo key ở `shared` | `new-project-structure.md:27`, `backend-init/SKILL.md:73` | Khớp — có `lombok.config` với `addLombokGeneratedAnnotation = true`; `ErrorKey.java` + `KeyedException.java` trong `shared/exception` |
| Cây module đúng template: Onion web ở `infrastructure`, CQRS web ở `web-api`, Clean web ở `adapter` | `new-project-structure.md:20` (bước 2), `backend-init/SKILL.md:53-62` | Khớp — `package-info.java` web nằm đúng module; không có web ở module không thuộc kiểu |
| Mỗi module Java có `src/test/java/<package>/.gitkeep`; rule chép vào bootstrap `architecture/`, đổi `com.example` → `basePackage` | `new-project-structure.md:26,28`, `backend-init/SKILL.md:69-77` | Khớp — mọi module có `.gitkeep`; bootstrap có 2 file rule (kiểu + CrossCutting), không còn `com.example` |
| `pom.xml` gốc có surefire `*Test` + failsafe `*IT` (goal integration-test, verify) | `new-project-structure.md:26`, `backend-init/SKILL.md:70` | Khớp — cả 3 khung có cấu hình surefire/failsafe |
| Python: `shared/exception.py` chứa `DomainError`; `pyproject.toml` marker `unit`, `integration` với `--strict-markers` | `new-project-structure.md:20,26,27`, `backend-init/SKILL.md:60-62,69-72` | Khớp — `python-clean` có `DomainError`, `addopts = "--strict-markers"` |
| Python: `migrations/` (`alembic.ini`, `migrations/env.py`, `migrations/versions/`), `docs/contracts/topics.md` + `events/` + `asyncapi.yaml` | `new-project-structure.md:20,26`, `backend-init/SKILL.md:58-62` | Khớp — đủ file trong khung `python-clean` |
| Python: `.importlinter` theo kiểu, `root_package` là `basePackage`, có contract `inbound-khong-goi-outbound` | `new-project-structure.md:28`, `backend-init/SKILL.md:74-77` | Khớp — `python-clean` có 7 contract, `root_package = billing`; `lint-imports` 7 kept |
| Chạy test kiến trúc trên khung rỗng: Java `mvn test`; Python `PYTHONPATH=src lint-imports` | `new-project-structure.md:29`, `backend-init/SKILL.md:76-77` | Khớp — `mvn test` xanh 23/21/19; `lint-imports` exit 0 7 kept; pytest `-m unit` exit 5 do 0 test (không tính xanh) |
| Không sinh code nghiệp vụ/example | `new-project-structure.md:36`, `backend-init/SKILL.md:101-104` | Khớp — khung chỉ có file đánh dấu, pom, hạ tầng kỹ thuật, rule; không aggregate/use-case/controller/example |

## Kết luận

Không có lệch giữa khung chạy thật tối giản và các khẳng định của `new-project-structure.md`/`backend-init/SKILL.md`. Đã cập nhật ba câu `[Unverified]` trong hai file để ghi nhận khung tối giản đã chạy xanh và giữ `[Unverified]` cho phần chưa chạy trên project thật có đủ dependency framework. Ba điểm còn `[Unverified]`/hạn chế: (1) chưa chạy `structure-tool`/`check-placement` và tài liệu `project-knowledge`; (2) chưa build Spring Boot đầy đủ dependency; (3) Python init không sinh test nên `pytest -m unit` trả exit 5 — cần project thật hoặc test đầu tiên của `backend-implement` để có ca pytest xanh.
