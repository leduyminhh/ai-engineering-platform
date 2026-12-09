# Backend placement gate Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Thêm rule mapper (M1–M3, P-M1) cho ArchUnit/import-linter, lệnh `check-placement` đối chiếu file thật với `structure.json`, và quy tắc "tạo package mới hay dùng chỗ có sẵn" (`ARD.md` mục 9), rồi nối chúng vào vòng task của skill backend.
**Architecture:** Hướng A của design: rule tĩnh trong `rules/`, lệnh mới trong `structure-tool.mjs` (Node built-in), quy tắc văn xuôi một nguồn ở `ARD.md`, các skill chỉ trỏ về.
**Tech Stack:** Node 20 ESM (zero dependency), ArchUnit 1.3.0 + MapStruct (Java 21, Maven 3.9.9 có sẵn trên máy), import-linter (Python, có thể không có).
**Spec:** design.md
**Requirement:** không có

Nền: nhánh `claude/be-migrate-arch-1efd7e` đã merge vào master (`20977825`); nhánh này đã gộp master (`77f104f1`). Số dòng trong design đã đối chiếu lại ngày 2026-12-09: `structure-tool.mjs` 362 dòng (`COMMANDS` dòng 280, `checkStructure` dòng 10), ba file rule Java 37–52 dòng, ARD.md 317 dòng (mục 5 dòng 127, mục 7 dòng 221, mục 8 dòng 265, mục 9 chưa có), `backend` đang `1.19.2`.

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `plugins/backend/templates/structure/rules/java-spring/HexagonalArchitectureTest.java` | thêm M1 `kieuBienChiKhoiTaoTuMapper`, M3 `mapperChiDichDuLieu`, sửa `mapperChiONgoai` | Task 1 |
| `plugins/backend/templates/structure/rules/java-spring/CqrsArchitectureTest.java` | cùng hai rule + ngoại lệ `..read..`, `..advice..` | Task 2 |
| `plugins/backend/templates/structure/rules/java-spring/OnionArchitectureTest.java` | cùng hai rule; `mapperChiONgoai` chấp nhận `webapi` và `infrastructure`; thêm M2 theo gói `web` | Task 2 |
| `plugins/backend/templates/structure/rules/java-spring/README.md` | nêu M1/M3, ba ngoại lệ, giới hạn heuristic | Task 2 |
| `plugins/backend/templates/structure/rules/python/{onion,hexagonal,cqrs}.importlinter` | contract P-M1, M2, M3 | Task 3 |
| `plugins/backend/templates/structure/rules/python/README.md` | nêu P-M1/M2/M3, nhãn "chưa chạy thật" nếu `not_run` | Task 3 |
| `plugins/backend/templates/structure/structure-tool.mjs` | `holds`/`limits` trong `checkStructure`; hàm `checkPlacement`; lệnh `check-placement` | Task 4, 5, 6, 7 |
| `plugins/backend/templates/structure/structure-schema.md` | khai `holds`, `limits`, lệnh `check-placement` | Task 4, 7 |
| `test/structure-tool.test.mjs` | test AC2.1–AC2.4, AC3.2 (fixture thư mục tạm, tham số hoá) | Task 4, 5, 6, 7 |
| `plugins/backend/templates/architecture/ARD.md` | mục 5 (định nghĩa mapper, kiểu biên), mục 7 (một dòng checklist), mục 9 mới | Task 8 |
| `plugins/backend/templates/architecture/java-hexagonal-ddd.template.md`, `java-hexagonal-clean-cqrs.template.md` | sửa đúng một dòng anti-pattern mapper mỗi file | Task 9 |
| `plugins/backend/shared/principles.md` | một bullet bất biến về mapper | Task 9 |
| `plugins/backend/skills/backend-implement/{SKILL.md,references/checklist.md}`, `plugins/backend/agents/backend-implementer.md` | bước 0, 4, 5 trỏ ARD mục 5, 9; ba lệnh kiểm; `sharedAssets` | Task 10 |
| `plugins/backend/skills/backend-code-review/{SKILL.md,references/review-dimensions.md}`, `plugins/backend/skills/backend-refactor/SKILL.md` | bullet "Vị trí và mapper"; G4 chạy hai gate | Task 11 |
| `plugins/backend/skills/backend-init/{SKILL.md,references/new-project-structure.md}`, `plugins/backend/skills/backend-migrate-architecture/{SKILL.md,references/structure-editor.md}` | seed `holds`, chép tool vào `tools/`, chạy G-A, nêu lệnh cho `quality-bar.md` | Task 12 |
| `plugins/backend/.manifest.json`, `plugins/_versions.lock.json` | bump và khoá phiên bản | Task 14 |

## Global Constraints
- Tiếng Việt có dấu, UTF-8 không BOM, LF; khoá JSON, tên file, mã thoát bằng tiếng Anh. Domain ví dụ trung tính (`billing`, `order`), không tên riêng project (contract `57`).
- `structure-tool.mjs` chỉ dùng built-in Node, không gọi mạng, không in nội dung file cấu hình. Mã thoát: 0 đạt, 1 lỗi kiểm, 2 sai đối số hoặc thiếu thư mục nguồn.
- `holds` (node) và `limits` (gốc) là khoá optional, vẫn `version: 1`. Bảng hậu tố PL2 cố định: Java `Mapper`/`MapperImpl`→`mapper`, `Controller`→`controller`, `Entity`→`entity`, `Repository`→`repository`, `Request`/`Response`/`Dto`→`dto`; Python `mapper.py`→`mapper`, `router.py`→`controller`.
- Ngoại lệ M1 (comment lý do ngay trong rule): lớp tên kết thúc `Mapper`/`MapperImpl`, lớp ở `..advice..`, lớp ở `..read..`. Phạm vi M1 chỉ gồm kiểu ở `..webapi..dto..`, `..contract.dto..`, `..infrastructure..entity..`.
- Không đổi `description` của skill nào. Không sửa `core/`, `workflows/`, `cli/`, `adapters/`, `plugins/engineering/`, `plugins/frontend/`.
- Mọi `.md` trong `plugins/` không chứa câu "duyệt diff trước (khi) commit" ngoài danh sách cho phép của `test/contract/30-templates.contract.mjs` (dòng 216–233); `backend-implement`, `backend-refactor`, `backend-init`, `backend-code-review` theo rule chung.
- `<base>` của request là `77f104f1`. Commit từng task qua `core:git-workflow`; không push, không merge.

## Review Focus
- Controller `new InvoiceResponse(...)` trực tiếp phải làm M1 đỏ, còn lớp `*MapperImpl` do MapStruct sinh không bị báo: fixture của Task 1 phủ cả hai chiều bằng `mvn -q test` thật.
- M1 báo giả trên khung CQRS (adapter `..read..` dựng `*View`) và `@RestControllerAdvice`: Task 2 chạy fixture CQRS có cả hai ca.
- File mới vi phạm chưa commit, chưa track vẫn bị `--since` bắt: test (e2) ở Task 7 dựng kho git tạm.
- Thư mục `target`, `__init__.py`, file ở gốc package không bị báo PL1: test (i) ở Task 5.
- Node cũ thiếu `role` không bị PL4 báo khi `--since`: test ở Task 7.

### Task 1: Rule M1/M3 cho Hexagonal, chạy thật bằng Maven
**Kind:** TOOLING
**TDD:** không — rule ArchUnit không chạy được trong `npm test` của repo (không có JDK trong `.github/`); bằng chứng là `mvn -q test` thật trên fixture ở thư mục tạm, ghi `command`/`exit_code` vào ledger (D11)
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.2
**Files:**
- Modify: `plugins/backend/templates/structure/rules/java-spring/HexagonalArchitectureTest.java`
- Test: fixture Maven ở thư mục tạm ngoài repo (chạy `mvn -q test`; không vào repo)

**Interfaces:**
- Consumes: không có
- Produces: rule `kieuBienChiKhoiTaoTuMapper` (M1), `mapperChiDichDuLieu` (M3), `mapperChiONgoai` (sửa) trong `HexagonalArchitectureTest`; Task 2 chép đúng tên và điều kiện sang Cqrs/Onion

- [ ] **Step 1:** Dựng fixture trong thư mục tạm: project Maven một module, `basePackage` `com.example`, phụ thuộc `archunit-junit5:1.3.0`, `mapstruct` + `mapstruct-processor` (đã có trong `~/.m2`, chạy `mvn -o`). Gói `..webapi.invoice.dto` (`InvoiceResponse`), `..webapi.invoice.mapper` (`InvoiceDtoMapper` là interface `@Mapper` sinh `InvoiceDtoMapperImpl`), `..infrastructure.out.persistence.entity` (`InvoiceEntity`) và `.mapper` (`InvoiceEntityMapper`), `..webapi.invoice` (`InvoiceController`). Chép `HexagonalArchitectureTest.java` hiện tại vào. Chạy `mvn -o -q test`, kỳ vọng xanh (đường cơ sở, ghi số test).
- [ ] **Step 2:** Viết hai rule trong `HexagonalArchitectureTest.java`: M1 là `noClasses()` ngoài `..mapper..`, `..dto..`, `..entity..`, `..advice..`, `..read..` và ngoài lớp tên kết thúc `Mapper`/`MapperImpl`, `should().callConstructorWhere(...)` với đích thuộc `..webapi..dto..`, `..contract.dto..`, `..infrastructure..entity..` (cú pháp predicate chốt khi chạy, `[Unverified]` tới đó); M3 là `noClasses()` trong `..mapper..` không phụ thuộc `..port.out..`, `..repository..`, `..service..`, kèm `allowEmptyShould(true)`. Sửa `mapperChiONgoai` để chấp nhận `..webapi..` và `..infrastructure..`. Comment tiếng Việt 1–2 dòng nêu lý do mỗi ngoại lệ.
- [ ] **Step 3:** Fixture ca đỏ: sửa `InvoiceController` thành `new InvoiceResponse(...)` trực tiếp. Chạy `mvn -o -q test`; kỳ vọng M1 đỏ và thông báo nêu `InvoiceController`. Đổi lại gọi `InvoiceDtoMapper.toResponse(...)`; kỳ vọng xanh. Ghi cả hai lệnh và `exit_code` vào ledger (AC1.1).
- [ ] **Step 4:** Ca không báo: xác nhận lớp `InvoiceDtoMapperImpl` và `InvoiceEntityMapperImpl` do MapStruct sinh (thư mục `target/generated-sources`) khởi tạo `InvoiceResponse`/`InvoiceEntity` mà M1 vẫn xanh. Nếu MapStruct đặt lớp sinh ở gói khác `..mapper..`, sửa ngoại lệ theo kết quả thật và ghi vào `design.md` mục rủi ro.
- [ ] **Step 5:** M3: thêm vào `InvoiceDtoMapper` một phụ thuộc `InvoiceRepository` (gói `..repository..`); `mvn -o -q test` đỏ ở M3, bỏ phụ thuộc thì xanh (AC1.2). Commit qua `core:git-workflow`.

### Task 2: Rule M1/M3/M2 cho CQRS và Onion, README rule Java
**Kind:** TOOLING
**TDD:** không — cùng lý do Task 1; bằng chứng là `mvn -o -q test` thật trên fixture CQRS và Onion
**Ước lượng:** 25'
**Phủ AC:** AC1.1, AC1.2
**Files:**
- Modify: `plugins/backend/templates/structure/rules/java-spring/CqrsArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/OnionArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/README.md`
- Test: fixture Maven ở thư mục tạm ngoài repo (`mvn -o -q test`)

**Interfaces:**
- Consumes: rule `kieuBienChiKhoiTaoTuMapper`, `mapperChiDichDuLieu`, `mapperChiONgoai` từ Task 1 (chép từng ký tự tên và điều kiện)
- Produces: cùng ba tên rule trong `CqrsArchitectureTest` và `OnionArchitectureTest`; rule `webKhongGoiThangInfrastructure` trong Onion (M2, theo gói `web`)

- [ ] **Step 1:** Dựng fixture CQRS trong thư mục tạm (gói `..webapi..`, `..application.command..`, `..application.query..`, `..infrastructure.write..{adapter,entity,mapper}`, `..infrastructure.read..adapter`). Thêm adapter `InvoiceReadAdapter` ở `..read..` dựng `new InvoiceView(...)`, và `ApiExceptionHandler` có `@RestControllerAdvice` ở `..advice..` dựng `new ErrorResponse(...)`; cả hai lớp ở gói đích của M1.
- [ ] **Step 2:** Chép M1/M3/`mapperChiONgoai` sang `CqrsArchitectureTest.java` với đúng tên ở Task 1, giữ hai ngoại lệ `..read..`, `..advice..`. Chạy `mvn -o -q test`; kỳ vọng xanh cho hai ca không báo (AC1.1 ii, iii); controller `new` response trực tiếp thì M1 đỏ.
- [ ] **Step 3:** Chép sang `OnionArchitectureTest.java`: `mapperChiONgoai` chấp nhận `..webapi..` và `..infrastructure..` (hiện chỉ `..infrastructure..`, dòng 33–36); controller Onion nằm trong `..infrastructure..` nên M1 dùng gói `..web..` thay `..webapi..` cho điều kiện "ngoài mapper"; thêm M2 `webKhongGoiThangInfrastructure` theo gói `..infrastructure.web..` không phụ thuộc `..infrastructure.persistence..`. Chạy `mvn -o -q test` trên fixture Onion.
- [ ] **Step 4:** Cập nhật `rules/java-spring/README.md`: đoạn mapper nêu M1 (phạm vi kiểu biên, ba ngoại lệ), M3, giới hạn `[Inference]` (chỉ thấy việc khởi tạo, không thấy setter hàng loạt hay `Map`); đổi "interface `@Mapper`" thành tham chiếu `ARD.md` mục 5 thay vì chép định nghĩa. Commit qua `core:git-workflow`.

### Task 3: Contract Python P-M1, M2, M3
**Kind:** TOOLING
**TDD:** không — `lint-imports` không có trên PATH máy này; AC1.3 cho phép `not_run`, rule gửi đi kèm nhãn "chưa chạy thật" ở README
**Ước lượng:** 20'
**Phủ AC:** AC1.3
**Files:**
- Modify: `plugins/backend/templates/structure/rules/python/onion.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/hexagonal.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/cqrs.importlinter`
- Modify: `plugins/backend/templates/structure/rules/python/README.md`
- Test: fixture Python ở thư mục tạm ngoài repo, chạy bằng lệnh import-linter nếu cài được trong thư mục tạm (không cài vào project)

**Interfaces:**
- Consumes: không có
- Produces: contract `loi-khong-biet-kieu-bien` (P-M1), `web-khong-goi-persistence` (M2), `mapper-chi-dich` (M3) trong cả ba file `.importlinter`

- [ ] **Step 1:** Thêm vào từng file ba contract `forbidden` (cú pháp theo contract `domain-independent` sẵn có): P-M1 cấm `myapp.application`, `myapp.domain` import `myapp.infrastructure.web`, `myapp.infrastructure.persistence`; M2 cấm `myapp.infrastructure.web` ↔ `myapp.infrastructure.persistence` (dùng `independence` hoặc hai `forbidden`, theo cái ArchUnit-tương-đương nhỏ hơn); M3 cấm module `mapper` import `myapp.application`, `myapp.domain` service/port. Tên module khớp template Python của từng kiểu (đọc `architecture/python-<kiểu>.template.md` trước khi viết đường dẫn).
- [ ] **Step 2:** Kiểm có chạy được không: `lint-imports --version` (hoặc `python -m pip --version` rồi cài `import-linter` vào venv tạm ngoài repo nếu pip dùng được và người dùng không cấm). Có công cụ: dựng hai fixture (ca `application` import schema của `web` → exit ≠ 0; ca đúng → exit 0), ghi lệnh và `exit_code` vào ledger. Không có: ghi `not_run` kèm lý do `no_import_linter`.
- [ ] **Step 3:** Cập nhật `rules/python/README.md`: nêu ba contract mới, chỉ ra Python không có tương đương M1 (D5), và khi Step 2 là `not_run` thì dòng `Chưa chạy thật (2026-12-09): không có lint-imports trên máy dựng; kiểm khi cài lần đầu`. Commit qua `core:git-workflow`.

### Task 4: `holds`/`limits` trong schema và `check-structure`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC2.2, AC2.3
**Files:**
- Modify: `plugins/backend/templates/structure/structure-tool.mjs`
- Modify: `plugins/backend/templates/structure/structure-schema.md`
- Test: `test/structure-tool.test.mjs`

**Interfaces:**
- Consumes: `checkStructure(s)`, `toJson`, `fromJson`, `addNode`, `renameNode`, `renderEditor` (đã có ở dòng 10, 90–145, 239)
- Produces: hằng `HOLDS_KINDS` = `['mapper','controller','entity','repository','dto']`; `checkStructure` kiểm `holds` (mảng chuỗi trong `HOLDS_KINDS`) và `limits.maxFilesPerPackage` (số nguyên dương)

- [ ] **Step 1:** Thêm test đỏ vào `test/structure-tool.test.mjs` (tham số hoá, cùng khuôn ca lỗi hiện có): `holds` là chuỗi, mảng chứa số, mảng chứa loại lạ `"service"` → `checkStructure` có lỗi nêu node; `limits.maxFilesPerPackage` là `0`, `-1`, `"2"`, `1.5` → lỗi; không khai `holds`/`limits` → không lỗi mới. AC2.3: lệnh `check-structure` exit 1 nêu đường dẫn node, hợp lệ thì exit 0. Chạy `node test/structure-tool.test.mjs`, kỳ vọng đỏ đúng các ca mới.
- [ ] **Step 2:** AC2.2: thêm test dùng `node:vm` như các hàm thuần đã có: structure có `holds` ở node và `limits` ở gốc, đi qua `renderEditor`, `toJson(fromJson(...))`, `addNode`, `renameNode`; khoá còn nguyên. Chạy, ghi kết quả (S2 đã kiểm tay, test này khoá lại).
- [ ] **Step 3:** Sửa `checkStructure` (trong vòng `walk`, cạnh kiểm `role`/`kind`) và phần gốc: thêm kiểm `holds`, `limits`. Cập nhật bảng ràng buộc ở `structure-schema.md` (hai dòng mới) kèm ví dụ ngắn. Chạy `node test/structure-tool.test.mjs`, kỳ vọng xanh. Commit qua `core:git-workflow`.

### Task 5: `check-placement` — PL1 và tìm thư mục nguồn
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.1
**Files:**
- Modify: `plugins/backend/templates/structure/structure-tool.mjs`
- Test: `test/structure-tool.test.mjs`

**Interfaces:**
- Consumes: `checkStructure`, `readJson`, `flag`, khung `COMMANDS` và `main` (dòng 269–352)
- Produces: hàm `checkPlacement(structure, { root, srcDirs })` trả `{ errors, warnings }`; lệnh `check-placement <structure.json> --root <dir> [--src <dir>]…` (cờ `--src` lặp được); mã thoát 0/1/2

- [ ] **Step 1:** Test đỏ (fixture thư mục tạm, tham số hoá) theo AC2.1: (a) file ở package đã khai → exit 0; (b) file ở thư mục chưa khai → exit 1, thông báo chứa đường dẫn; (g) thiếu `<structure.json>` hoặc `--root` → exit 2, không tìm thấy thư mục nguồn → exit 2 kèm gợi ý `--src`; (i) file ở gốc package (`Application.java`), `package-info.java`, `__init__.py`, `__main__.py`, thư mục `target`, `build`, `generated-sources`, `src/test`, `node_modules`, `.git` → không báo. Hai stack: Java `src/main/java/<basePackage đổi . thành />` (nhiều module Maven song song), Python `<root>/<đoạn đầu>` hoặc `<root>/src/<đoạn đầu>`. Chạy, kỳ vọng đỏ.
- [ ] **Step 2:** Cài `checkPlacement` cho PL1 (thư mục con của package gốc có file nguồn `.java`/`.py` phải ứng với một node; node `kind: module` tính trong module; thông báo `LỖI <file>: package chưa khai trong structure.json`) và lệnh `check-placement` vào `COMMANDS`; tên lệnh có trong dòng `dùng:` của `main`. Chạy test, kỳ vọng xanh. Commit qua `core:git-workflow`.

### Task 6: `check-placement` — PL2 `holds` và PL3 `limits`
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC2.1
**Files:**
- Modify: `plugins/backend/templates/structure/structure-tool.mjs`
- Test: `test/structure-tool.test.mjs`

**Interfaces:**
- Consumes: `checkPlacement(structure, { root, srcDirs })` và `HOLDS_KINDS` từ Task 4, 5
- Produces: `checkPlacement` thêm PL2 (lỗi) và PL3 (cảnh báo); hằng `SUFFIX_KIND` là bảng hậu tố cố định ở Global Constraints

- [ ] **Step 1:** Test đỏ: (c) `InvoiceMapper.java` dưới node `holds: ["entity"]` → exit 1; (d) cùng file dưới node không có `holds` → exit 0; (h) Python `router.py` dưới node `holds: ["mapper"]` → exit 1, dưới `holds: ["controller","mapper"]` → exit 0; (f) `limits.maxFilesPerPackage: 2` với 3 file → exit 0 kèm `CẢNH BÁO` nêu số file vượt (`calc: 3 - 2 = 1`), không khai `limits` → không cảnh báo; hậu tố ngoài bảng (`InvoiceService.java`) dưới node có `holds` → không kiểm. Chạy, kỳ vọng đỏ.
- [ ] **Step 2:** Cài PL2 và PL3 trong `checkPlacement`. Chạy test, kỳ vọng xanh. Commit qua `core:git-workflow`.

### Task 7: `check-placement` — `--since`, PL4, không gọi mạng
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC2.1, AC2.4, AC3.2
**Files:**
- Modify: `plugins/backend/templates/structure/structure-tool.mjs`
- Modify: `plugins/backend/templates/structure/structure-schema.md`
- Test: `test/structure-tool.test.mjs`

**Interfaces:**
- Consumes: `checkPlacement` với PL1–PL3 từ Task 5, 6
- Produces: cờ `--since <ref>` của `check-placement`; PL4 (cảnh báo node mới thiếu `role`); nguồn file thay đổi là `git diff --name-status -M <ref>` cộng `git ls-files --others --exclude-standard` (`child_process` built-in)

- [ ] **Step 1:** Test đỏ trên kho git tạm (`git init` trong thư mục tạm): (e) file cũ vi phạm giữ nguyên + file mới hợp lệ, có `--since` → exit 0; file mới vi phạm đã commit → exit 1; (e2) file mới vi phạm chưa commit và chưa track → exit 1; AC3.2: node mới (không có ở bản tại `<ref>`, lấy bằng `git show <ref>:<đường dẫn structure.json>`) có `role` → không cảnh báo; thiếu `role` → exit 0 kèm `CẢNH BÁO`; node cũ thiếu `role` → không cảnh báo; bản tại `<ref>` không có `structure.json` → bỏ PL4; không `--since` → không chạy PL4 và kiểm cả cây.
- [ ] **Step 2:** Cài `--since` và PL4. `git` lỗi (không phải kho git, `<ref>` sai) → exit 2 kèm lý do, không nuốt lỗi. Chạy test, kỳ vọng xanh.
- [ ] **Step 3:** Cập nhật `structure-schema.md` mục Lệnh: dòng `check-placement` với `--root`, `--src`, `--since`. AC2.4: chạy `grep -nE "node:(http|https|net|dns)|fetch\(" plugins/backend/templates/structure/structure-tool.mjs`, kỳ vọng không có kết quả. Chạy `node test/structure-tool.test.mjs` lần cuối. Commit qua `core:git-workflow`.

### Task 8: ARD.md — mục 5, mục 7, mục 9
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC1.5, AC3.1, AC4.5
**Files:**
- Modify: `plugins/backend/templates/architecture/ARD.md`
- Test: kiểm bằng lệnh grep của AC (không có file test)

**Interfaces:**
- Consumes: tên rule M1, M3, P-M1, M2 (Task 1–3), lệnh `check-placement` và cờ (Task 5–7)
- Produces: mục `## 9. Đặt file và tạo package` với nhãn N1, N2, N3, N4 và bảng gate G-A…G-E; định nghĩa J1, J2, P1 ở mục 5 mà các skill trỏ về

- [ ] **Step 1:** Mục 5 (sau đoạn "Quy tắc mapper (Java)", dòng ~161–165): thêm định nghĩa mapper với ba dạng J1, J2, P1, định nghĩa kiểu biên và "logic chuyển đổi nằm ngoài mapper", bảng "được/không được" ngắn, và câu nói M1 là heuristic `[Inference]` (chỉ thấy khởi tạo kiểu biên). Mục 7 thêm một dòng checklist: "Chuyển đổi DTO/entity/domain chỉ nằm trong mapper; file mới nằm ở package đã khai trong `structure.json`".
- [ ] **Step 2:** Mục 9 mới sau mục 8 (trước dòng `---` cuối): thuật toán năm bước của design (tầng + vai trò → tìm node → N1–N4 → thêm vào gói gần nhất → chế độ nhúng trả `blocked`), bảng năm gate G-A…G-E với cột "Chạy khi", "Mức" (cứng/mềm), "Chứng minh", "Không chứng minh", và một câu nói rõ không có gate kỹ thuật nào chặn ở thời điểm ghi file. Giữ mục ngắn, không chép thân rule.
- [ ] **Step 3 (đối chiếu khẳng định với code):** liệt kê khẳng định kiểm được (tên rule, tên lệnh, tên cờ, mã thoát, bảng hậu tố, chữ ký `check-placement`), grep từng cái trong `rules/` và `structure-tool.mjs`, ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng `lệch` thì sửa docs hoặc gắn `[Unverified]`.
- [ ] **Step 4:** Chạy `grep -c "^## 9\." plugins/backend/templates/architecture/ARD.md` (kỳ vọng `1`) và `grep -cE "N1|N2|N3|N4"` từng nhãn đúng một lần ở mục 9. Commit qua `core:git-workflow`.

### Task 9: Hai dòng template mapper và bullet bất biến
**Kind:** DOCS
**Ước lượng:** 15'
**Phủ AC:** AC1.4, AC1.5
**Files:**
- Modify: `plugins/backend/templates/architecture/java-hexagonal-ddd.template.md`
- Modify: `plugins/backend/templates/architecture/java-hexagonal-clean-cqrs.template.md`
- Modify: `plugins/backend/shared/principles.md`
- Test: kiểm bằng lệnh grep của AC (không có file test)

**Interfaces:**
- Consumes: định nghĩa mapper ở `ARD.md` mục 5 (Task 8)
- Produces: câu thay thế nêu `webapi` hoặc `infrastructure` là chỗ đặt mapper; đúng một bullet `- ` thêm vào `principles.md`

- [ ] **Step 1:** Ở hai template, thay đúng dòng "Đặt mapper (`*Mapper`) ở `domain`/`application` — mapper là mối quan tâm biên, chỉ được sống trong `infrastructure`." (dòng 330 và 282) bằng câu nêu mapper ở `domain`/`application` là sai vì mapper thuộc adapter (`webapi` hoặc `infrastructure`, theo `ARD.md` mục 5). Không sửa phần F5 còn lại.
- [ ] **Step 2:** `principles.md`: thêm đúng một bullet bất biến "mọi chuyển đổi giữa mô hình ở ranh giới đi qua mapper; chi tiết ở `ARD.md` mục 5 và 9" vào danh sách bất biến sẵn có.
- [ ] **Step 3 (đối chiếu khẳng định với code):** bảng `khẳng định → file:line → khớp|lệch` cho câu thay thế (đối chiếu cây thư mục cùng hai template: `InvoiceDtoMapper` ở `billing-web-api/.../webapi/invoice/mapper`) và bullet (đúng tên mục ARD).
- [ ] **Step 4:** Chạy `grep -c "chỉ được sống trong \`infrastructure\`" <hai template>` (kỳ vọng `0` ở từng file), `grep -c "webapi\` hoặc \`infrastructure" <hai template>` (≥ 1 từng file), `git diff 77f104f1..HEAD -- plugins/backend/shared/principles.md | grep -c "^+- "` (kỳ vọng `1`). Commit qua `core:git-workflow`.

### Task 10: backend-implement và backend-implementer nối hai gate
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC4.1, AC3.3, AC1.5
**Files:**
- Modify: `plugins/backend/skills/backend-implement/SKILL.md`
- Modify: `plugins/backend/skills/backend-implement/references/checklist.md`
- Modify: `plugins/backend/agents/backend-implementer.md`
- Test: kiểm bằng lệnh grep của AC (không có file test)

**Interfaces:**
- Consumes: `ARD.md` mục 5 và 9 (Task 8); lệnh `check-placement` với `--since <base>` (Task 7); dòng ledger `Task <n>: start (base <hash>)`
- Produces: quy tắc `not_run` + `reason` (`no_structure_json`, `no_tool`) cho bước 5; `sharedAssets` thêm `templates/structure`

- [ ] **Step 1:** `backend-implement/SKILL.md`: frontmatter `sharedAssets: templates/architecture, templates/robustness, templates/structure` (không đổi `description`). Bước 0: thay "Node chưa khai trong cây → HỎI" bằng tra `ARD.md` mục 9 (dòng 33–34). Bước 4: thay câu "map ở biên bằng mapper thủ công" bằng "chuyển đổi ở biên chỉ qua mapper (định nghĩa: `ARD.md` mục 5)", không chép J1/J2/P1 và không chép N1–N4. Bước 5: liệt kê ba lệnh (build/test, test kiến trúc, `node tools/structure-tool.mjs check-placement project-knowledge/structure.json --root . --since <base của task>`), mỗi lệnh ghi `command`/`exit_code`/`status` vào `agent_result`; thiếu `structure.json` hoặc `tools/structure-tool.mjs` thì `status: not_run`, `reason: no_structure_json` hoặc `no_tool`, thêm `remaining_risks`, không `blocked` (D12). Cần package mới mà không hỏi được → `status: blocked` + `questions[]`.
- [ ] **Step 2:** `references/checklist.md`: dòng "Map thủ công ở biên" nối với M1/M3 và `check-placement`; mục "Ranh giới xanh" thêm lệnh `check-placement`. `backend-implementer.md` bước 7 nêu hai lệnh G-A, G-B và nơi báo `exit_code`.
- [ ] **Step 3 (đối chiếu khẳng định với code):** bảng `khẳng định → file:line → khớp|lệch` cho tên lệnh, cờ, mã thoát và `reason` so với `structure-tool.mjs` (Task 5–7).
- [ ] **Step 4:** Chạy `grep -c "J1" <ba SKILL.md backend-implement, backend-code-review, backend-refactor>` (kỳ vọng `0` từng file) và `grep -c "N1" <ba file>` (kỳ vọng `0`). Commit qua `core:git-workflow`.

### Task 11: backend-code-review Trục 2 và backend-refactor G4
**Kind:** DOCS
**Ước lượng:** 25'
**Phủ AC:** AC4.2, AC4.4, AC3.3
**Files:**
- Modify: `plugins/backend/skills/backend-code-review/SKILL.md`
- Modify: `plugins/backend/skills/backend-code-review/references/review-dimensions.md`
- Modify: `plugins/backend/skills/backend-refactor/SKILL.md`
- Test: kiểm bằng lệnh grep của AC (không có file test)

**Interfaces:**
- Consumes: `ARD.md` mục 5 và 9 (Task 8); `check-placement --since` (Task 7)
- Produces: bullet "Vị trí và mapper" ở Trục 2 với mức proven → `major`, suspected → `minor`

- [ ] **Step 1:** `review-dimensions.md` Trục 2 (sau bullet "Map ở biên…", dòng 56–59): thêm bullet "Vị trí và mapper" nêu ba tín hiệu soát tay (setter hàng loạt ngoài mapper, controller/service dựng DTO bằng `Map`/builder, logic nghiệp vụ trong controller), mức proven → `major` và suspected → `minor`, và nói rõ kết quả `check-placement`/ArchUnit trong `agent_result` của task là đầu vào, không thay review. `backend-code-review/SKILL.md`: trỏ tới bullet và `ARD.md` mục 9, không chép định nghĩa.
- [ ] **Step 2:** `backend-refactor/SKILL.md`: bước 0 (dòng 59–60) thay "HỎI người dùng trước khi tạo thư mục mới" bằng trỏ `ARD.md` mục 9; G4 (dòng 97–102) chạy `check-placement --since <base>` cùng test kiến trúc và nêu refactor không được đẩy `check-placement` từ xanh sang đỏ.
- [ ] **Step 3 (đối chiếu khẳng định với code):** bảng `khẳng định → file:line → khớp|lệch` cho lệnh và cờ.
- [ ] **Step 4:** Chạy `grep -c "N1" <backend-implement, backend-refactor, backend-code-review>/SKILL.md` (kỳ vọng `0` từng file) và đọc lại Trục 2 so với AC4.2. Commit qua `core:git-workflow`.

### Task 12: backend-init và backend-migrate-architecture seed `holds`, chép tool, nêu lệnh quality-bar
**Kind:** DOCS
**Ước lượng:** 30'
**Phủ AC:** AC4.3, AC4.4
**Files:**
- Modify: `plugins/backend/skills/backend-init/SKILL.md`
- Modify: `plugins/backend/skills/backend-init/references/new-project-structure.md`
- Modify: `plugins/backend/skills/backend-migrate-architecture/SKILL.md`
- Modify: `plugins/backend/skills/backend-migrate-architecture/references/structure-editor.md`
- Test: kiểm bằng lệnh grep của AC (không có file test)

**Interfaces:**
- Consumes: `HOLDS_KINDS` và bảng seed D13 (Task 4, 5); `check-placement` không `--since` (Task 7)
- Produces: bước ghi `structure.json` kèm seed `holds`; bước chép `structure-tool.mjs` vào `tools/structure-tool.mjs` của project đích (D7); bước nêu hai lệnh G-A, G-B để người dùng thêm vào `## Lệnh kiểm` của `project-knowledge/quality-bar.md` (init không ghi đè file đó)

- [ ] **Step 1:** `new-project-structure.md` bước 2 (bản nháp): seed D13 — Java node `mapper`→`["mapper"]`, `entity`→`["entity"]`, `dto`→`["dto"]`, node khác không seed; Python node `web`→`["controller","mapper"]`, `persistence`→`["mapper","entity"]`. Bước 8: chạy `check-placement` (không `--since`) trên khung rỗng, kỳ vọng exit 0. Thêm bước chép `structure-tool.mjs` vào `tools/` (file đã có thì không đè, hỏi trước) và bước nêu hai lệnh cho `quality-bar.md`. `backend-init/SKILL.md` mục 2b nêu ngắn các bước mới, trỏ về reference.
- [ ] **Step 2:** `backend-migrate-architecture/SKILL.md` G4 (mục 8, dòng 147–157): thêm `check-placement` không `--since` cạnh test kiến trúc, cùng seed `holds` khi ghi `structure.json` ở bước 3b/6, bước chép tool và nêu lệnh quality-bar; `references/structure-editor.md` mục 6 (ghi bản chốt) nêu seed `holds` và ghi chú trang editor giữ nguyên khoá `holds`/`limits` (S2) `[Unverified]` ở trình duyệt thật.
- [ ] **Step 3 (đối chiếu khẳng định với code):** bảng `khẳng định → file:line → khớp|lệch` cho bảng seed (so với `HOLDS_KINDS`) và lệnh.
- [ ] **Step 4:** Đọc lại hai SKILL.md so với AC4.3 và AC4.4; `node scripts/routing-score.mjs` không tụt (không đổi `description`). Commit qua `core:git-workflow`.

### Task 13: Sandbox greenfield chạy tay cho AC4.3
**Kind:** TOOLING
**TDD:** không — kiểm tay bằng sandbox greenfield như AC3.2 của nhánh migrate; không có JDK/Maven thì `not_run` kèm lý do
**Ước lượng:** 25'
**Phủ AC:** AC4.3
**Files:**
- Test: sandbox greenfield ở thư mục tạm ngoài repo (không vào repo; kết quả ghi ledger)

**Interfaces:**
- Consumes: bảng seed, bước chép rule/tool của `new-project-structure.md` (Task 12); `check-placement`; rule Java (Task 1, 2)
- Produces: bằng chứng `command`/`exit_code` cho AC4.3 trong ledger

- [ ] **Step 1:** Trong thư mục tạm, làm theo `new-project-structure.md` cho Java Hexagonal: dựng `structure.json` có `mapper`/`entity`/`dto` kèm `holds` đúng seed, dựng thư mục + `package-info.java`, chép rule Hexagonal (`com.example` → `basePackage`) và `tools/structure-tool.mjs`.
- [ ] **Step 2:** Chạy `node tools/structure-tool.mjs check-structure project-knowledge/structure.json` (kỳ vọng exit 0), `node tools/structure-tool.mjs check-placement project-knowledge/structure.json --root .` (kỳ vọng exit 0 trên khung rỗng) và `mvn -o -q test` (kỳ vọng xanh, báo số test đã chạy; 0 test là chưa kiểm). Ghi cả ba vào ledger. Dọn thư mục tạm bằng `fs.rmSync` của Node, không `rm -rf`.

### Task 14: Bump phiên bản, khoá lock, chạy hợp đồng và toàn bộ test
**Kind:** TOOLING
**TDD:** không — task hợp đồng/phiên bản, không có hành vi mới để viết test đỏ
**Ước lượng:** 25'
**Phủ AC:** AC5.1, AC5.2, AC5.3
**Files:**
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/validate.mjs`

**Interfaces:**
- Consumes: nội dung đã đổi ở Task 1–13
- Produces: phiên bản `backend` mới và `_versions.lock.json` khớp bản build

- [ ] **Step 1:** Ghi baseline trước khi chạm: chạy `npm test` trên `77f104f1` (hoặc dùng số đo của phiên migrate: `P4e AC1.3` đỏ có sẵn, 12161 pass) và ghi test đỏ có sẵn vào ledger; chúng không tính vào request.
- [ ] **Step 2:** Bump `plugins/backend/.manifest.json` (hiện `1.19.2`, lên `1.20.0` vì thêm lệnh và rule), `npm run build`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs --build --only versions` (kỳ vọng exit 0, AC5.1).
- [ ] **Step 3:** AC5.3: `git diff 77f104f1..HEAD -- plugins/backend/skills | grep -c "^[+-]description:"` (kỳ vọng `0`); `node scripts/routing-score.mjs` không tụt so với `test/routing/rank1.lock.json`.
- [ ] **Step 4:** `npm test` một lần sau cùng; chỉ test đỏ có sẵn ở Step 1 được phép còn đỏ (AC5.2). Commit qua `core:git-workflow`.
