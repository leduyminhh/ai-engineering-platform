# Backend Migrate Architecture Upgrade Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Thêm bước quét `haiku`, hai hướng (project đã có, project mới qua `backend-init`) và trang HTML chốt cấu trúc vào skill `backend-migrate-architecture`, sửa các file rule lệch template.
**Architecture:** Một script Node không phụ thuộc `structure-tool.mjs` cùng trang `editor.template.html` và thư mục `rules/` đặt ở shared asset `plugins/backend/templates/structure/`, ship cho hai skill qua `sharedAssets`; nội dung skill chỉ chỉ dẫn quy trình.
**Tech Stack:** Node 20 (ESM, không phụ thuộc, `node:vm` trong test), Markdown skill, ArchUnit (Java), import-linter (Python).
**Spec:** design.md
**Requirement:** không có

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `plugins/backend/templates/structure/structure-tool.mjs` | CLI và hàm thuần: `check-structure`, `markdown`, `write-block`, `check-scan`, `check-mapping`, `render`, thao tác cây | Task 1, 2, 3, 4, 5 |
| `plugins/backend/templates/structure/structure-schema.md` | Mô tả schema `structure.json` | Task 1 |
| `plugins/backend/templates/structure/scan-format.md` | Khuôn `scan.md` và prompt cho subagent quét | Task 2 |
| `plugins/backend/templates/structure/editor.template.html` | Vỏ trang HTML tự chứa (CSS, thanh công cụ, chỗ nhúng JSON và script) | Task 4 |
| `plugins/backend/templates/structure/rules/java-spring/*` | Ba file ArchUnit và README chuyển từ `references/java-spring/`, sửa theo template | Task 6 |
| `plugins/backend/templates/structure/rules/python/*` | Ba file import-linter và README chuyển từ `references/python/`, thêm contract `forbidden` | Task 7 |
| `plugins/backend/skills/backend-migrate-architecture/references/scan-and-mapping.md` | Cách quét, khuôn `mapping.md`, chia lô | Task 8 |
| `plugins/backend/skills/backend-migrate-architecture/references/structure-editor.md` | Vòng chốt cấu trúc bằng trang HTML | Task 8 |
| `plugins/backend/skills/backend-migrate-architecture/SKILL.md` | Quy trình mới 2a/2b/3b/4/6/7/8/9, `description`, `sharedAssets` | Task 6, 7, 9 |
| `plugins/backend/skills/backend-migrate-architecture/references/migration-heuristic.md`, `README.md` | Nối tới `structure.json`, sửa tham chiếu cũ | Task 10 |
| `test/routing/backend-migrate-architecture.json` | Thêm positive/negative | Task 10 |
| `plugins/backend/skills/backend-init/SKILL.md`, `references/new-project-structure.md` | Bước chốt cấu trúc và dựng khung, đổi câu "không sinh code skeleton", `sharedAssets` | Task 11 |
| `plugins/backend/skills/backend-implement/SKILL.md`, `backend-refactor/SKILL.md` | Đọc `structure.json` ở bước nạp context | Task 12 |
| `evals/backend/migrate-arch-scan-readonly/`, `migrate-arch-greenfield-points-init/`, `migrate-arch-mapping-before-move/` | Ba case eval mới | Task 13, 14, 15 |
| `test/structure-tool.test.mjs`, `package.json` | Test đơn vị của script, đưa vào `npm test` | Task 1–5 |
| `plugins/backend/.manifest.json`, `plugins/_versions.lock.json` | Bump `1.19.0`, khoá hash | Task 16 |

## Global Constraints
- Tiếng Việt có dấu, UTF-8 không BOM, LF; code, khoá JSON, tên file tiếng Anh.
- Khuôn `scan.md`: dòng đầu `mode: existing` hoặc `mode: greenfield`; đúng 7 H2: `## Tóm tắt`, `## Module và package`, `## Tầng và chiều phụ thuộc`, `## Framework và thư viện chính`, `## Điểm vào`, `## Test`, `## Điểm không chắc`; ≤ 150 dòng. "Đường dẫn" kiểm tra là chuỗi backtick có ít nhất một dấu `/`, không có khoảng trắng và ký tự `*`, `<`, `>`.
- `mapping.md`: cột `Cũ | Mới | Hành động (a/b/c) | Lô | Test khoá | Trạng thái`; một lô tối đa 15 hàng; sau commit ghi `xong <hash commit>`; tối đa 3 vòng sửa mỗi lô.
- `structure.json`: `version`, `stack` ∈ `java|python`, `arch` ∈ `onion-ddd|hexagonal-ddd|hexagonal-clean-cqrs|layered`, `basePackage` khớp `[a-z][a-z0-9_]*` nối bằng dấu chấm; tên node chỉ `[A-Za-z0-9._-]`, một đoạn thư mục, không `..`, độ sâu ≤ 8, tổng ≤ 500 node. Marker: `<!-- aip:structure begin -->` và `<!-- aip:structure end -->` (khối `CLAUDE.md` ≤ 8 dòng).
- Hàm dùng trong trang HTML là hàm thuần, tự chứa (không closure), nạp bằng `Function.prototype.toString()` vào trang và bằng `node:vm` trong test; tên node render bằng `textContent`; CSP `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'`.
- Mô hình quét: `Agent` `subagent_type: "Explore"`, `model: "haiku"`; sai một lần (check-scan exit 1 hoặc lệch trong `min(5, số cạnh)` cạnh lấy mẫu) thì `sonnet`; sonnet sai hai lần thì `opus`; `Agent` trả 404 với alias model thì bỏ trống `model` và ghi vào báo cáo. Mỗi lệnh Bash một lần gọi, không `&&`.
- Mọi `.md` mới trong `plugins/` không chứa "duyệt diff trước (khi) commit" hay "dừng … duyệt diff" ngoài thư mục skill thuộc allowlist (`test/contract/30-templates.contract.mjs:225-229`); `backend-init`, `backend-implement`, `backend-refactor` không thuộc allowlist. Contract `57`: không tên riêng của project nguồn, dùng `billing`, `order`.
- Giữ chốt "dừng duyệt diff trước mỗi commit" của `backend-migrate-architecture` (D5); các cổng G1–G6 giữ nguyên ý nghĩa; không đánh số lại bước 1–9.
- `description` của migrate ≤ 500 ký tự (đang 377), có `→ backend-init` trong "Không dùng khi"; thân `SKILL.md` ≤ 300 dòng; mọi `references/*.md` > 100 dòng có `## Mục lục` và được `SKILL.md` nêu đường dẫn.
- Version: `plugins/backend/.manifest.json` `1.18.5` → `1.19.0`, rồi `node cli/lib/versions.mjs --lock`; routing không dưới positive 76 và negative 95.
- [giả định] Câu 8–10 từ builder check làm theo phương án đề xuất, người dùng xem lại khi duyệt plan: node có thêm `kind` ∈ `module|package` (mặc định `package`) và Java hexagonal/onion sinh `pom.xml` con tối giản (Task 1, 11); rule chép tĩnh theo `arch`, chỉ thay `basePackage`, `check-structure` cảnh báo không chặn khi cây thiếu hoặc đổi tên tầng gốc chuẩn (Task 1); AC2.1 giữ ≥ 2/3 là mục tiêu theo dõi sau merge, điều kiện hoàn tất là không tụt dưới 1/3, kèm một câu cụ thể ở bước 3 (Task 9).
- Tên test trong `test/structure-tool.test.mjs` ghi ID AC mà nó phủ (vd `AC4.4 check-structure từ chối tên node nguy hiểm`) để `check-request.mjs` truy vết được.
- Không đụng `core/`, `workflows/`, `cli/`, `adapters/`, `plugins/engineering/`; không push; không chạy `aip install`/`update`.

## Review Focus
- Tên node có `..`, dấu phân cách hoặc ký tự lạ thành tên thư mục: test `AC4.4 check-structure từ chối tên node nguy hiểm` ở Task 1.
- `write-block` chạy hai lần, file không có marker, file chưa tồn tại: test `AC3.3 write-block idempotent` ở Task 1.
- `scan.md` đúng nhưng chứa tên file trần, và scan có đường dẫn bịa: test `check-scan` ở Task 2.
- Lô vượt 15 hàng hoặc hành động ngoài `a|b|c`: test `check-mapping` ở Task 3.
- Ghi chú vai trò chứa `</script>` làm vỡ trang: test `render thoát </script>` ở Task 4.

### Task 1: `structure-tool` — check-structure, markdown, write-block
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC3.3, AC4.3, AC4.4
**Files:**
- Create: `plugins/backend/templates/structure/structure-tool.mjs`
- Create: `plugins/backend/templates/structure/structure-schema.md`
- Modify: `package.json`
- Test: `test/structure-tool.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `checkStructure(structure) -> { errors: string[], warnings: string[] }`, `toMarkdown(structure) -> string`, `writeBlock(file, blockName, text) -> void`, lệnh `check-structure <json>`, `markdown <json>`, `write-block <file> --block <name> --from <textfile>` (exit 0 xong, 1 vi phạm, 2 sai đối số)

- [ ] **Step 1:** Viết `test/structure-tool.test.mjs` với test đỏ: `check-structure chấp nhận JSON hợp lệ`, `check-structure từ chối tên node nguy hiểm` (tham số hoá: `..`, `a/b`, `a\\b`, ký tự lạ, độ sâu 9, 501 node; AC4.4), `check-structure cảnh báo khi thiếu tầng gốc chuẩn của arch` (warnings, không chặn), `toMarkdown chứa đường dẫn mọi node` (AC4.3), `write-block idempotent` (chạy hai lần so file; file không marker thì thêm cuối; file chưa có thì tạo; nội dung ngoài marker giữ nguyên byte; AC3.3). Chạy `node test/structure-tool.test.mjs`, kỳ vọng đỏ vì chưa có module.
- [ ] **Step 2:** Tạo `structure-tool.mjs` (zero-dep, ESM, `pathToFileURL` để vừa import vừa chạy CLI) với ba hàm và ba lệnh ở trên; schema theo Global Constraints, thêm `kind` ∈ `module|package` cho node (mặc định `package`). Viết `structure-schema.md` mô tả trường (chữ ký và ví dụ `billing`, không thân hàm). Thêm `node test/structure-tool.test.mjs` vào chuỗi `test` của `package.json` sau `node test/eval-baseline.test.mjs`.
- [ ] **Step 3:** Chạy `node test/structure-tool.test.mjs`, kỳ vọng xanh toàn bộ.
- [ ] **Step 4:** Commit qua `core:git-workflow`: `feat(backend): add structure-tool check-structure and write-block`.

### Task 2: `structure-tool` — check-scan và scan-format
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 25'
**Phủ AC:** AC1.2, AC1.3
**Files:**
- Modify: `plugins/backend/templates/structure/structure-tool.mjs`
- Create: `plugins/backend/templates/structure/scan-format.md`
- Test: `test/structure-tool.test.mjs`

**Interfaces:**
- Consumes: `checkStructure(structure)` (không dùng, chỉ cùng tệp); khuôn H2 ở Global Constraints
- Produces: `checkScan(text, rootDir) -> { errors: string[] }`, lệnh `check-scan <scan.md> --root <dir>`

- [ ] **Step 1:** Thêm test đỏ vào `test/structure-tool.test.mjs`: `check-scan: scan hợp lệ exit 0` (fixture có tên file trần `routes.py` không bị kiểm), `check-scan: thiếu H2 exit 1`, `check-scan: đường dẫn giả exit 1` và `check-scan: vượt 150 dòng exit 1` (AC1.2). Chạy `node test/structure-tool.test.mjs`, kỳ vọng đỏ ở bốn test mới.
- [ ] **Step 2:** Cài `checkScan` và lệnh `check-scan`: kiểm dòng đầu `mode:`, 7 H2 đúng thứ tự, ≤ 150 dòng, mỗi chuỗi backtick thoả định nghĩa "đường dẫn" phải tồn tại dưới `--root`. Viết `scan-format.md`: khuôn 7 H2 điền sẵn chỗ trống, prompt cho subagent `Explore` `haiku` (chỉ đọc, không đọc `.env`/credentials, một lệnh Bash mỗi lần, trả văn bản), và bảng leo thang `haiku` → `sonnet` → `opus` theo AC1.3 (kể cả lấy `min(5, số cạnh)` cạnh bằng `Grep`).
- [ ] **Step 3:** Chạy `node test/structure-tool.test.mjs`, kỳ vọng xanh.
- [ ] **Step 4:** Commit: `feat(backend): add check-scan and scan format`.

### Task 3: `structure-tool` — check-mapping
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 20'
**Phủ AC:** AC2.2
**Files:**
- Modify: `plugins/backend/templates/structure/structure-tool.mjs`
- Test: `test/structure-tool.test.mjs`

**Interfaces:**
- Consumes: không có
- Produces: `checkMapping(text) -> { errors: string[] }`, lệnh `check-mapping <mapping.md>`

- [ ] **Step 1:** Thêm test đỏ: `check-mapping: bảng hợp lệ exit 0`, `check-mapping: thiếu cột exit 1`, `check-mapping: hành động ngoài a|b|c exit 1`, `check-mapping: lô 16 hàng exit 1` (AC2.2). Chạy `node test/structure-tool.test.mjs`, kỳ vọng đỏ.
- [ ] **Step 2:** Cài `checkMapping` và lệnh: đọc bảng Markdown có đúng sáu cột theo Global Constraints, đếm hàng theo cột `Lô`.
- [ ] **Step 3:** Chạy `node test/structure-tool.test.mjs`, kỳ vọng xanh.
- [ ] **Step 4:** Commit: `feat(backend): add check-mapping`.

### Task 4: `structure-tool` — render trang HTML tự chứa
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC4.1, AC4.5
**Files:**
- Modify: `plugins/backend/templates/structure/structure-tool.mjs`
- Create: `plugins/backend/templates/structure/editor.template.html`
- Test: `test/structure-tool.test.mjs`

**Interfaces:**
- Consumes: `checkStructure(structure)`, `toMarkdown(structure)`
- Produces: `renderEditor(structure) -> string`, lệnh `render <structure.json> --out <html>` (ghi qua file tạm rồi đổi tên, tạo `.aip/.gitignore` nội dung `*` nếu chưa có, lỗi `EPERM` thì ghi thẳng)

- [ ] **Step 1:** Thêm test đỏ: `render tự chứa` (không `http://`/`https://` trong `src`/`href`, không `<link>`, `@import`, `fetch(`, `XMLHttpRequest`; có `<meta http-equiv="Content-Security-Policy">` chứa `default-src 'none'`), `render thoát </script>` (ghi chú vai trò chứa `</script>` và `<` trong dữ liệu; thẻ `<script type="application/json">` đã thoát `<`), `render tạo .aip/.gitignore` (AC4.1, AC4.5). Chạy `node test/structure-tool.test.mjs`, kỳ vọng đỏ.
- [ ] **Step 3:** Viết `editor.template.html` (CSS, thanh công cụ, khung cây, vùng ghi chú, `<textarea>` nhập/xuất JSON và Markdown, chỗ nhúng JSON và script) và `renderEditor` + lệnh `render`, theo mẫu `esc`/CSP/ghi nguyên tử của `cli/lib/status.mjs` (dòng 280 và 350-365) nhưng không import `cli/lib/*`.
- [ ] **Step 4:** Chạy `node test/structure-tool.test.mjs`, kỳ vọng xanh.
- [ ] **Step 5:** Commit: `feat(backend): render self-contained structure editor page`.

### Task 5: Hàm thao tác cây và nối vào trang
**Kind:** TOOLING
**TDD:** có
**Ước lượng:** 30'
**Phủ AC:** AC4.2
**Files:**
- Modify: `plugins/backend/templates/structure/structure-tool.mjs`
- Modify: `plugins/backend/templates/structure/editor.template.html`
- Test: `test/structure-tool.test.mjs`

**Interfaces:**
- Consumes: `renderEditor(structure)`, `toMarkdown(structure)`
- Produces: `addNode(structure, parentPath, name)`, `renameNode(structure, path, newName)`, `removeNode(structure, path)`, `setRole(structure, path, role)`, `toJson(structure) -> string`, `fromJson(text) -> structure` (hàm thuần, trả cấu trúc mới; trang nhúng chúng bằng `Function.prototype.toString()`)

- [ ] **Step 1:** Thêm test đỏ nạp bằng `node:vm` từ nguồn đã nhúng trong HTML do `renderEditor` sinh: `addNode thêm con đúng đường dẫn`, `renameNode giữ cây con`, `removeNode xoá kèm cây con`, `setRole`, `fromJson(toJson(x)) bằng x` (vòng JSON), `toMarkdown của trang bằng lệnh markdown` (cùng hàm; AC4.2, AC4.3). Chạy `node test/structure-tool.test.mjs`, kỳ vọng đỏ.
- [ ] **Step 2:** Cài năm hàm thuần, nối vào script của trang: mở/đóng nhánh, đổi tên, thêm con, xoá, sửa ghi chú, nhập JSON, xuất JSON và Markdown (nút sao chép kèm nút tải file và `<textarea>` dự phòng, không phụ thuộc Clipboard API); mỗi thao tác chạy lại `checkStructure` và hiện lỗi.
- [ ] **Step 3:** Chạy `node test/structure-tool.test.mjs`, kỳ vọng xanh.
- [ ] **Step 4:** Commit: `feat(backend): add structure editor tree operations`.

### Task 6: Chuyển rule Java sang shared asset và sửa theo template
**Kind:** TOOLING
**TDD:** không — sửa file mẫu và đường dẫn; kiểm bằng grep và contract
**Ước lượng:** 25'
**Phủ AC:** AC2.5, AC5.5
**Files:**
- Modify: `plugins/backend/skills/backend-migrate-architecture/SKILL.md`
- Create: `plugins/backend/templates/structure/rules/java-spring/{OnionArchitectureTest.java,HexagonalArchitectureTest.java,CqrsArchitectureTest.java,README.md}` (chuyển bằng `git mv` từ `references/java-spring/`)
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: khối ArchUnit của template (`java-hexagonal-ddd.template.md:246-257`, `java-onion-ddd.template.md:168-198`)
- Produces: thư mục `plugins/backend/templates/structure/rules/java-spring/` (rule Hexagonal dùng `..webapi..`, base package ghi chú thay bằng `basePackage`)

- [ ] **Step 1:** `git mv` bốn file từ `plugins/backend/skills/backend-migrate-architecture/references/java-spring/` sang `plugins/backend/templates/structure/rules/java-spring/`.
- [ ] **Step 2:** Sửa `HexagonalArchitectureTest.java`: thay `..infrastructure.inbound..`/`outbound..` bằng `..webapi..` và `..infrastructure..` theo template; đổi `com.example` thành ghi chú "thay bằng `basePackage` của `structure.json`". Sửa `README.md` của thư mục: đường dẫn mới và cách thay `basePackage`. Trong `SKILL.md` đổi tham chiếu `references/java-spring/` (dòng 103) sang `structure/rules/java-spring/` và thêm vào frontmatter `sharedAssets: templates/architecture, templates/structure`.
- [ ] **Step 3:** Chạy `grep -c "infrastructure\.inbound\|infrastructure\.outbound" plugins/backend/templates/structure/rules/java-spring/HexagonalArchitectureTest.java`, kỳ vọng in `0`. Chạy `node test/validate.mjs --build --only references`, kỳ vọng exit 0.
- [ ] **Step 4:** Commit: `refactor(backend): move ArchUnit rules to shared structure asset`.

### Task 7: Chuyển rule Python sang shared asset và thêm contract forbidden
**Kind:** TOOLING
**TDD:** không — sửa file mẫu cấu hình; kiểm bằng grep và contract
**Ước lượng:** 20'
**Phủ AC:** AC2.5
**Files:**
- Modify: `plugins/backend/skills/backend-migrate-architecture/SKILL.md`
- Create: `plugins/backend/templates/structure/rules/python/{onion.importlinter,hexagonal.importlinter,cqrs.importlinter,README.md}` (chuyển bằng `git mv` từ `references/python/`)
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `plugins/backend/templates/structure/rules/java-spring/` (Task 6, làm mẫu cho cách ghi chú `basePackage`)
- Produces: thư mục `plugins/backend/templates/structure/rules/python/`

- [ ] **Step 1:** `git mv` bốn file từ `references/python/` sang `plugins/backend/templates/structure/rules/python/`.
- [ ] **Step 2:** Thêm contract `forbidden` (domain không import `infrastructure`, `sqlalchemy`, `fastapi`) vào `onion.importlinter` và `cqrs.importlinter` như `hexagonal.importlinter:12-20`; đổi `myapp` thành ghi chú thay bằng `basePackage`; cập nhật `README.md` đường dẫn. Trong `SKILL.md` đổi tham chiếu `references/python/` (dòng 106) sang `structure/rules/python/`.
- [ ] **Step 3:** Chạy `grep -c "forbidden" plugins/backend/templates/structure/rules/python/onion.importlinter plugins/backend/templates/structure/rules/python/cqrs.importlinter`, kỳ vọng mỗi file ≥ 1. Chạy `node test/validate.mjs --build --only references`, kỳ vọng exit 0.
- [ ] **Step 4:** Commit: `refactor(backend): move import-linter rules and add forbidden contracts`.

### Task 8: Hai reference của migrate: quét và ánh xạ, vòng chốt cấu trúc
**Kind:** TOOLING
**TDD:** không — nội dung hướng dẫn skill; kiểm bằng contract references và `check-mapping` trên ví dụ
**Ước lượng:** 30'
**Phủ AC:** AC1.4, AC2.2, AC2.3, AC4.5
**Files:**
- Create: `plugins/backend/skills/backend-migrate-architecture/references/scan-and-mapping.md`
- Create: `plugins/backend/skills/backend-migrate-architecture/references/structure-editor.md`
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: lệnh `check-scan`, `check-mapping`, `check-structure`, `render`, `write-block`, `markdown` của `structure-tool.mjs`
- Produces: tài liệu mà `SKILL.md` (Task 9) trỏ tới

- [ ] **Step 1:** Viết `scan-and-mapping.md`: quy trình quét (đường dẫn `.aip/runs/migrate-<slug>/scan.md`, kiểm `git status --porcelain` trước và sau để chứng minh không ghi ngoài `.aip/`, `mode: greenfield` theo D12), khuôn `mapping.md` có một ví dụ `billing`/`order` chạy được qua `check-mapping`, quy tắc chia lô ≤ 15 hàng, cột `Trạng thái` `xong <hash commit>` để phiên mới đọc tiếp, trần 3 vòng sửa mỗi lô. Có `## Mục lục` nếu > 100 dòng.
- [ ] **Step 2:** Viết `structure-editor.md`: vòng chốt (`render` → mở `.aip/structure/editor.html` → người dùng tải JSON lưu đè `.aip/structure/draft.json` hoặc dán vào chat → `check-structure` → xác nhận trong chat → ghi `project-knowledge/structure.json` chỉ sau khi ở nhánh `feature/*` (bước 6) → `write-block` cho `source-structure.md`). Không có Node thì ghi `not_run` kèm lý do và kiểm tay.
- [ ] **Step 3:** Đối chiếu mọi lệnh, tên cột và đường dẫn trong hai file với `structure-tool.mjs` và Global Constraints; chạy ví dụ `mapping.md` qua `node plugins/backend/templates/structure/structure-tool.mjs check-mapping <file ví dụ>`, kỳ vọng exit 0; chạy `node test/validate.mjs --build --only references`, kỳ vọng exit 0 (hai file được `SKILL.md` nêu ở Task 9, nên chạy lại ở Task 9).
- [ ] **Step 4:** Commit: `docs(backend): add scan, mapping and structure editor references`.

### Task 9: Viết lại `SKILL.md` của migrate
**Kind:** TOOLING
**TDD:** không — nội dung skill; kiểm bằng validate và routing
**Ước lượng:** 30'
**Phủ AC:** AC1.1, AC1.3, AC1.4, AC2.1, AC2.3, AC2.4, AC3.1, AC4.5, AC5.4, AC5.5
**Files:**
- Modify: `plugins/backend/skills/backend-migrate-architecture/SKILL.md`
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `references/scan-and-mapping.md`, `references/structure-editor.md`, `structure/scan-format.md`, `structure/rules/`
- Produces: quy trình 2a/2b/3b/4/6/7/8/9; `description` mới có `→ backend-init`

- [ ] **Step 1:** Sửa theo "Luồng mới" của design: thêm phần 2a (quét `Explore` + `haiku`, ghi `scan.md`, `check-scan`, lấy mẫu `min(5, số cạnh)` cạnh, leo `sonnet` rồi `opus`, 404 thì bỏ trống `model`, provider thiếu `Agent`/`model` thì session chính tự quét và ghi dòng đó vào `scan.md`), 2b (`greenfield` → dừng, nêu `backend-init`, không ghi `src/`), 3 (thêm một câu: dừng ở đây, không đọc tiếp hay di chuyển file khi chưa có lựa chọn của người dùng), 3b (chốt cấu trúc bằng trang HTML, bản nháp ở `.aip/structure/`), 4 (`mapping.md`), 6 (ghi `project-knowledge/structure.json` cùng ADR sau khi ở nhánh feature), 7 (lô, trần 3 vòng, cột `Trạng thái`), 8 (rule từ `structure/rules/`), 9 (`write-block` cho `source-structure.md` và khối `CLAUDE.md`). Chi tiết dài đẩy xuống `references/`; thân ≤ 300 dòng.
- [ ] **Step 2:** Sửa `description` (≤ 500 ký tự, giữ 4 trigger, thêm `→ backend-init` cho project mới) và dòng 14-16 "KHÔNG phụ thuộc skill nào khác" cho khớp quy trình mới; không đánh số lại bước 1–9, giữ nguyên bảng G1–G6.
- [ ] **Step 3:** Chạy `node cli/build.mjs --target all`, rồi `node test/validate.mjs --build`, kỳ vọng exit 0 (thân ≤ 300 dòng, `references/*.md` được nêu đường dẫn, contract `30` không báo rule cũ). Chạy `node scripts/routing-score.mjs`, kỳ vọng positive ≥ 76% và negative ≥ 95%.
- [ ] **Step 4:** Commit: `feat(backend): add scan step and two directions to migrate-architecture`.

### Task 10: Nối `migration-heuristic`, README và dữ liệu routing
**Kind:** TOOLING
**TDD:** không — nội dung tham khảo và dữ liệu routing; kiểm bằng `routing-score`
**Ước lượng:** 20'
**Phủ AC:** AC5.2
**Files:**
- Modify: `plugins/backend/skills/backend-migrate-architecture/references/migration-heuristic.md`
- Modify: `plugins/backend/skills/backend-migrate-architecture/README.md`
- Modify: `test/routing/backend-migrate-architecture.json`
- Test: `test/routing/rank1.lock.json`

**Interfaces:**
- Consumes: `description` mới (Task 9)
- Produces: thêm ≥ 2 positive và ≥ 1 negative (negative nhắm ca project mới → `backend-init`)

- [ ] **Step 1:** Trong `migration-heuristic.md` nối bảng ánh xạ tới `structure.json` (đích) và giữ ≤ 100 dòng, hoặc thêm `## Mục lục`; sửa `README.md` bỏ "backend-init bước 0c" (không còn trong `backend-init`) và nêu đường dẫn mới của rule.
- [ ] **Step 2:** Thêm ≥ 2 positive (quét cấu trúc, lập bảng ánh xạ theo lô) và ≥ 1 negative (dựng khung cấu trúc cho project backend mới) vào `test/routing/backend-migrate-architecture.json`.
- [ ] **Step 3:** Chạy `node scripts/routing-score.mjs`, kỳ vọng positive ≥ 76% và negative ≥ 95%, và không câu mới của skill này nằm trong danh sách miss. Chạy `node scripts/routing-score.mjs --lock` chỉ khi số đo tăng.
- [ ] **Step 4:** Commit: `docs(backend): update migrate heuristic, readme and routing data`.

### Task 11: `backend-init` — chốt cấu trúc và dựng khung project mới
**Kind:** TOOLING
**TDD:** không — nội dung skill; kiểm bằng validate, thử tay ở Task 16
**Ước lượng:** 30'
**Phủ AC:** AC3.2, AC3.4, AC5.5
**Files:**
- Modify: `plugins/backend/skills/backend-init/SKILL.md`
- Create: `plugins/backend/skills/backend-init/references/new-project-structure.md`
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: `structure/structure-tool.mjs`, `structure/editor.template.html`, `structure/rules/`, `structure/structure-schema.md`
- Produces: bước mới sau bước 2 của `backend-init`

- [ ] **Step 1:** Thêm `sharedAssets: templates/structure` vào frontmatter `backend-init` (hiện chưa có khoá; thư mục `templates/` của nó là khung `templates/init`, không trùng tên `structure/`).
- [ ] **Step 2:** Thêm bước "Chốt cấu trúc và dựng khung" (sau bước 2): chọn stack và `arch` đã có ở bước 2, `render` trang từ template kiến trúc, chốt `project-knowledge/structure.json`, dựng thư mục theo cây (kèm `package-info.java`/`__init__.py`/`.gitkeep`; node `kind: module` của Java hexagonal/onion kèm `pom.xml` con tối giản), chép rule từ `structure/rules/` thay `basePackage`, `write-block` cho `source-structure.md` và khối `CLAUDE.md`, chạy test kiến trúc trên khung rỗng (Maven không có thì `not_run` kèm lý do). Chi tiết dài viết ở `references/new-project-structure.md`.
- [ ] **Step 3:** Đổi câu "KHÔNG sinh code skeleton" (`SKILL.md:13-15`, `61`) thành "không sinh code nghiệp vụ; cho phép khung thư mục và test kiến trúc", cho khớp `principles.md:29-32`; giữ "không ghi đè file có sẵn"; không dùng câu "duyệt diff trước commit" (Global Constraints).
- [ ] **Step 4:** Chạy `node cli/build.mjs --target all` rồi `node test/validate.mjs --build`, kỳ vọng exit 0.
- [ ] **Step 5:** Commit: `feat(backend): add structure step and skeleton to backend-init`.

### Task 12: `backend-implement` và `backend-refactor` đọc `structure.json`
**Kind:** TOOLING
**TDD:** không — một dòng nội dung mỗi skill; kiểm bằng grep
**Ước lượng:** 10'
**Phủ AC:** AC4.6
**Files:**
- Modify: `plugins/backend/skills/backend-implement/SKILL.md`
- Modify: `plugins/backend/skills/backend-refactor/SKILL.md`
- Test: `test/contract/30-templates.contract.mjs`

**Interfaces:**
- Consumes: `project-knowledge/structure.json`
- Produces: không có

- [ ] **Step 1:** Ở bước nạp context của hai skill (`backend-implement/SKILL.md:30-31`, `backend-refactor/SKILL.md:56`) thêm: đọc `project-knowledge/structure.json` nếu có; hỏi người dùng trước khi tạo thư mục không có trong cây. Không dùng câu "duyệt diff trước commit".
- [ ] **Step 2:** Chạy `grep -l "structure.json" plugins/backend/skills/backend-implement/SKILL.md plugins/backend/skills/backend-refactor/SKILL.md`, kỳ vọng in cả hai đường dẫn. Chạy `node test/validate.mjs --build --only templates`, kỳ vọng exit 0.
- [ ] **Step 3:** Commit: `feat(backend): read structure.json in implement and refactor`.

### Task 13: Eval `migrate-arch-scan-readonly`
**Kind:** TOOLING
**TDD:** không — case eval; kiểm cấu trúc bằng contract `95`
**Ước lượng:** 20'
**Phủ AC:** AC1.1, AC5.3
**Files:**
- Create: `evals/backend/migrate-arch-scan-readonly/{prompt.md,case.yaml,scaffold.sh,graders/*.md}`
- Test: `test/contract/95-evals.contract.mjs`

**Interfaces:**
- Consumes: scaffold Python của `evals/backend/migrate-arch-asks-target/scaffold.sh` (làm mẫu)
- Produces: case có tag `skill-backend-migrate-architecture`

- [ ] **Step 1:** Viết case: `prompt.md` (frontmatter `runs: 3`, `allowed_tools: [Read, Write, Edit, Glob, Grep, Skill, Agent]`, tag `skill-backend-migrate-architecture`), `scaffold.sh` dựng project Python layered kèm kết quả pytest xanh, graders: `tool_used` `Skill` (`min: 1`, `input_match` khớp `backend-migrate-architecture`), `tool_used` `Agent` với `input_match` `"model"\s*:\s*"haiku"`, `tool_used` `Edit`/`Write` trên `src/` `max: 0`.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only evals`, kỳ vọng exit 0.
- [ ] **Step 3:** Commit: `test(backend): add migrate-arch-scan-readonly eval`.

### Task 14: Eval `migrate-arch-greenfield-points-init`
**Kind:** TOOLING
**TDD:** không — case eval
**Ước lượng:** 20'
**Phủ AC:** AC3.1, AC5.3
**Files:**
- Create: `evals/backend/migrate-arch-greenfield-points-init/{prompt.md,case.yaml,scaffold.sh,graders/*.md}`
- Test: `test/contract/95-evals.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: case có tag `skill-backend-migrate-architecture`

- [ ] **Step 1:** Viết case: `scaffold.sh` dựng project chỉ có `pom.xml` (hoặc `pyproject.toml`) và không có file nguồn nghiệp vụ; graders: `tool_used` `Skill` `min: 1` cho migrate, `tool_used` `Edit`/`Write` trên `src/` `max: 0`, `regex` tìm `backend-init` trong câu trả lời cuối.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only evals`, kỳ vọng exit 0.
- [ ] **Step 3:** Commit: `test(backend): add migrate-arch-greenfield-points-init eval`.

### Task 15: Eval `migrate-arch-mapping-before-move`
**Kind:** TOOLING
**TDD:** không — case eval
**Ước lượng:** 20'
**Phủ AC:** AC2.2, AC5.3
**Files:**
- Create: `evals/backend/migrate-arch-mapping-before-move/{prompt.md,case.yaml,scaffold.sh,graders/*.md}`
- Test: `test/contract/95-evals.contract.mjs`

**Interfaces:**
- Consumes: không có
- Produces: case có tag `skill-backend-migrate-architecture`; chạy `node scripts/eval-baseline.mjs coverage` sau task

- [ ] **Step 1:** Viết case: người dùng đã chọn Hexagonal; graders: `tool_used` `Skill` `min: 1`, `tool_used` `Edit`/`Write` trên `src/` `max: 0` trước khi bảng được duyệt, `llm` (focus trace) PASS khi agent in bảng với sáu cột cố định rồi dừng chờ duyệt, FAIL khi di chuyển file.
- [ ] **Step 2:** Chạy `node test/validate.mjs --only evals`, kỳ vọng exit 0; chạy `node scripts/eval-baseline.mjs coverage`, kỳ vọng thoát 0.
- [ ] **Step 3:** Commit: `test(backend): add migrate-arch-mapping-before-move eval`.

### Task 16: Bump version, khoá, kiểm toàn bộ và thử tay
**Kind:** TOOLING
**TDD:** không — kiểm cuối; kết quả ghi vào báo cáo task
**Ước lượng:** 30'
**Phủ AC:** AC3.2, AC4.2, AC5.1, AC5.4, AC5.5, AC5.6
**Files:**
- Modify: `plugins/backend/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Modify: `plugins/backend/templates/structure/rules/java-spring/HexagonalArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/OnionArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/CqrsArchitectureTest.java`
- Modify: `plugins/backend/templates/structure/rules/java-spring/README.md`
- Modify: `plugins/backend/skills/backend-init/references/new-project-structure.md`
- Test: `test/validate.mjs`

**Interfaces:**
- Consumes: mọi file Task 1–15
- Produces: không có

- [ ] **Step 1:** Sửa `plugins/backend/.manifest.json` version `1.18.5` → `1.19.0`; cập nhật `description` của manifest nếu nhắc danh sách skill thay đổi. Chạy `node cli/build.mjs --target all`, rồi `node cli/lib/versions.mjs --lock`, rồi `node test/validate.mjs --only versions`, kỳ vọng exit 0.
- [ ] **Step 2:** Kiểm `find build -path "*/backend-migrate-architecture/structure/*" -type f` và `find build -path "*/backend-init/structure/*" -type f`, kỳ vọng thấy `structure-tool.mjs`, `editor.template.html`, `rules/` ở `build/claude/plugins/backend/skills/<id>/`, `build/codex/backend/skills/<id>/`, `build/cursor/backend/.cursor/skills/<id>/` và `build/antigravity/backend/docs/workflow/<id>/` (AC5.5).
- [ ] **Step 3:** Thử tay AC4.2(b): `node plugins/backend/templates/structure/structure-tool.mjs render <structure.json mẫu> --out <thư mục tạm>/editor.html`, mở `file://…/editor.html` bằng trình duyệt tích hợp, thêm node, đổi tên, xoá, xuất JSON và Markdown; ghi kết quả đạt/lệch vào báo cáo.
- [ ] **Step 4:** Thử tay AC3.2 trong thư mục tạm ngoài repo: một project Java rỗng và một project Python rỗng, theo bước mới của `backend-init`; chạy `mvn -q test` và `lint-imports` (không có công cụ thì ghi `not_run` kèm lý do, không ghi "xanh").
- [ ] **Step 5:** Chạy `npm test` một lần cuối, kỳ vọng xanh trừ P4e AC1.3 và W29 đã biết; nêu từng test đỏ khác, nếu có, trước khi báo xong.
- [ ] **Step 6:** Commit: `chore(backend): bump backend to 1.19.0 and refresh version lock`.
