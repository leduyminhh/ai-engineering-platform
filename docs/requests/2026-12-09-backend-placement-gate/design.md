# Thiết kế: Rule mapper, gate đặt đúng tầng/package và quy tắc tạo package (backend)
- Ngày: 2026-12-09
- Trạng thái: approved — người dùng duyệt design và chấp nhận đúng đề xuất ở cả 5 câu mở ngày 2026-12-09; đã có plan và code trên nhánh `claude/be-placement-gate-b3d69d`, chờ G3
- Requirement: không có

## Vấn đề và lý do
Yêu cầu của người dùng (nguyên văn): "Bổ sung rule logic mapping phải được gọi từ một interface hoặc class mapper. Khi AI gen code. Gate nào có thể đảm bảo code được đặt đúng vị trí. Đúng package. Khi nào cần tạo package mới. Khi nào add vào nơi đã có".

Đọc code trên `master` và trên nhánh `claude/be-migrate-arch-1efd7e` (chưa merge, gọi tắt "nhánh migrate") cho thấy năm khoảng trống:

1. **Rule mapper hiện có là rule ngược.** `mapperChiONgoai` trong `OnionArchitectureTest`, `HexagonalArchitectureTest`, `CqrsArchitectureTest` chỉ kiểm lớp tên `*Mapper` có nằm ở adapter (`webapi`/`infrastructure`) hay không. Không rule nào kiểm điều người dùng nêu: logic chuyển đổi DTO/entity/domain **không** nằm ngoài mapper. Văn xuôi đã có (`ARD.md` mục 5 "Quy tắc mapper", `review-dimensions.md` Trục 2, `slice-workflow.md`) nhưng chỉ do người review soát.
2. **Template lệch nhau về chỗ đặt mapper.** Mục anti-pattern của `java-hexagonal-ddd.template.md` (dòng ~330) và `java-hexagonal-clean-cqrs.template.md` (dòng ~282) viết "mapper chỉ được sống trong `infrastructure`", trong khi cây thư mục cùng file đặt `InvoiceDtoMapper` ở `billing-web-api/.../webapi/invoice/mapper`. Nhánh migrate đã ghi lệch này là Ruling và để lại cho follow-up F5; rule mapper mới phải dựa trên một định nghĩa duy nhất.
3. **Không có gate nào kiểm "đúng package".**
   - `check-structure` (nhánh migrate) chỉ kiểm hình dạng JSON của `structure.json` (`checkStructure` đọc `version`, `stack`, `arch`, `basePackage`, `tree`); không mở `src/`. Tên lệnh dễ khiến người ta tưởng nó kiểm code.
   - ArchUnit/import-linter kiểm hướng phụ thuộc giữa tầng, không kiểm lớp có nằm đúng package con hay đúng vai trò. Một `InvoiceEntity` đặt ở `infrastructure/web/` vẫn qua mọi rule hiện có.
   - `backend-implement` và `backend-refactor` (bản nhánh migrate) dặn "node chưa khai trong cây → HỎI", chỉ là chỉ dẫn trong prompt, không có lệnh kiểm.
4. **Chưa có chỗ chạy gate.** `project-knowledge/quality-bar.md` mục `## Lệnh kiểm` là nơi vòng task đọc lệnh phải chạy (`quality-bar-setup.md`, nguồn dò số 1), nhưng chưa có lệnh nào cho test kiến trúc hay kiểm vị trí. Repo này không chạy được các rule trong CI của chính nó: grep `setup-java|setup-python|mvn|import-linter` trong `.github/` không ra dòng nào.
5. **Chưa có quy tắc "tạo package mới hay thêm vào chỗ cũ".** `ARD.md` mục 5 chỉ nêu một trường hợp (adapter cần map thì tạo `mapper/` cạnh nó); `backend-implement` bước 4 nói "đặt file đúng tầng/module theo blueprint", `design-patterns.md` dòng 56–57 chỉ nói cái gì được vào `shared`. Không có tiêu chí cho gói theo aggregate/tài nguyên.

## Phụ thuộc vào nhánh `claude/be-migrate-arch-1efd7e`
Request này xây tiếp trên nhánh đó, không làm lại. Nó dùng nguyên: `plugins/backend/templates/structure/structure.json` schema (`structure-schema.md`), `structure-tool.mjs` (`checkStructure`, `writeBlock`, `renderEditor`, khung `COMMANDS` và mã thoát 0/1/2), thư mục `rules/{java-spring,python}/`, trang editor, `sharedAssets: templates/structure`, bước 2b của `backend-init`, và việc `backend-implement`/`backend-refactor` đọc `structure.json`.
- **Không bắt đầu code trước khi nhánh đó merge** (ràng buộc của người giao việc). Số dòng, tên file và phiên bản dưới đây lấy từ nhánh ở thời điểm 2026-12-09; sau khi nó merge phải đọc lại các file trong "Danh sách file sẽ đổi" trước khi viết plan.
- Nhánh đó còn minor gộp F1–F5. Request này chỉ chạm F5 ở đúng hai dòng template nói về mapper (D6). Phần F5 còn lại (mâu thuẫn `backend-init` với `principles.md:29-32` và `ARD.md` mục 8) nằm ngoài phạm vi.
- Spike đã chạy ngày 2026-12-09, trong thư mục tạm, không đụng worktree của phiên khác:
  - S1: `javap` trên `archunit-1.3.0.jar` (có sẵn ở `~/.m2`) cho thấy `ClassesShould` có `callConstructorWhere`, `callConstructor`, `onlyBeAccessed`. Hướng "ArchUnit nói được ai khởi tạo kiểu nào" đứng được. Chưa chạy thật: hành vi với lớp `*MapperImpl` do MapStruct sinh và báo giả của các kiểu như outbox entity; việc đó nằm trong task đầu của plan (chạy `mvn test` thật như Task 16 của nhánh migrate đã làm).
  - S2: nạp `structure-tool.mjs` từ nhánh vào thư mục tạm; `renderEditor`, `toJson`/`fromJson`, `addNode`, `renameNode` giữ nguyên khoá lạ `holds` (node) và `limits` (gốc). Trang HTML chưa mở bằng trình duyệt `[Unverified]`.

## Quyết định đã chốt
Người dùng duyệt design ngày 2026-12-09 và trả lời năm câu mở bằng cách chấp nhận đúng phương án đề xuất ở cả năm câu (mục "Rủi ro và câu hỏi mở"); phương án khác không chọn:
- Q1 Python dùng module hàm thuần `mapper.py` là một dạng mapper (P1), không ép class.
- Q2 M1 cứng (fail build) trong khung mới và ở G4 của migrate.
- Q3 `structure-tool.mjs` chép vào `tools/` của project đích (D7).
- Q4 Không quét text chuyển đổi inline (D5).
- Q5 Chỉ sửa hai dòng mapper của template Hexagonal/CQRS (D6).

D1–D13 vẫn là quyết định của agent, người dùng xem lại ở bước duyệt plan.

## Hướng đã xét
| Hướng | Nội dung | Đánh đổi |
|---|---|---|
| **A (khuyến nghị)** | Ba lớp: (1) rule ArchUnit/import-linter nói được "ai được khởi tạo/ import kiểu biên"; (2) lệnh mới `check-placement` trong `structure-tool.mjs` đối chiếu **file thật** với `structure.json`; (3) quy tắc đặt file + tạo package ghi ở `ARD.md` mục 9, review Trục 2 soát phần máy không bắt được. Gate nối vào `quality-bar.md` và bước verify của skill | Phủ cả project không có JDK/import-linter (Node chạy được); `structure.json` thành sổ cái package, mọi package mới hiện ra trong diff. Cost: thêm một lệnh, thêm hai khoá optional vào schema |
| B | Chỉ thêm rule ArchUnit/import-linter + checklist review, không thêm `check-placement` | Nhỏ nhất. Không bắt được file đặt sai package con khi import vẫn hợp lệ; Python yếu vì import-linter không thấy ai gọi cái gì; project chưa cài ArchUnit hoàn toàn không có gate |
| C | Hook PreToolUse chặn Write ngoài cây `structure.json` | Loại. `guard-files` chỉ đọc `writeScope` tĩnh trong frontmatter agent (build sinh `hooks/scope-lock.json`), không đọc file của project đích; muốn đọc `structure.json` phải sửa hook của `core` (ngoài phạm vi, đổi phiên bản `core`); tạo package hợp lệ lại cần sửa `structure.json` trước nên vòng chặn–mở bị ngặt; hook chỉ có ở plugin mode |

Chọn A vì B bỏ nửa câu hỏi 2 (đúng package), C vượt phạm vi.

## Thiết kế

### Câu 1 — Rule mapper
**Định nghĩa dùng chung** (ghi ở `ARD.md` mục 5, các skill trỏ về, không chép):
- *Mapper* là một trong: (J1) interface hoặc abstract class có `@org.mapstruct.Mapper`; (J2) class viết tay tên `*Mapper` (ACL ở adapter ra, `RowMapper` phía đọc của CQRS); (P1) Python: module `mapper.py` gồm hàm thuần (`to_command`, `to_response`, `to_row`, `to_domain`) đặt cạnh adapter, theo template Python hiện có.
- *Kiểu biên* (phạm vi của M1, D9) chỉ gồm: kiểu ở `<base>.webapi..dto..` và `<base>.contract.dto..` (request/response; response nằm ở `:api-contract` theo `ARD.md` mục 8), và kiểu ở `<base>.infrastructure..entity..` (JPA entity). Không gồm gói `dto`/`entity` của tầng `domain`/`application`. Python: Pydantic schema (`schemas.py`) và row SQLAlchemy.
- *Logic chuyển đổi* nằm ngoài mapper khi một lớp không phải mapper **khởi tạo** kiểu biên (`new XResponse(...)`, `new XEntity(...)`) hoặc, ở Python, `application`/`domain` import kiểu biên.
- Mapper chỉ dịch dữ liệu: không phụ thuộc port ra, repository, service (`refactor-catalog.md` dòng 75–77 đã coi mapper chứa nghiệp vụ là mùi).

**Rule ép bằng máy** (đặt trong `rules/`, đổi `basePackage` theo `structure.json` như rule hiện có):

| Rule | Java/Spring (ArchUnit) | Python (import-linter) |
|---|---|---|
| M1 kiểu biên chỉ được khởi tạo từ mapper | `noClasses()` ngoài `..mapper..`, `..dto..`, `..entity..` `should().callConstructorWhere(` đích thuộc `..dto..`/`..entity..` `)`; lớp `*MapperImpl` do MapStruct sinh nằm cùng gói `mapper` nên qua `[Unverified]` (S1) | không diễn đạt được "ai khởi tạo"; thay bằng P-M1 |
| P-M1 lõi không biết kiểu biên | đã có một phần qua `loiKhongPhuThuocAdapter`; thêm nếu thiếu | `forbidden`: `application`, `domain` không import `web`, `persistence` (mô-đun schema/row) |
| M2 inbound không chạm outbound (Python) | Hexagonal/CQRS đã có `webKhongGoiThangInfrastructure`; Onion thêm theo gói `web` | `forbidden`/`independence` giữa `infrastructure.web` và `infrastructure.persistence`; hiện contract `layers` coi cả `infrastructure` là một tầng nên không bắt |
| M3 mapper chỉ dịch | `noClasses()` trong `..mapper..` không phụ thuộc `..port.out..`, `..repository..`, `..service..` | không có: `mapper.py` chưa có ở khung rỗng nên `forbidden` trỏ vào nó làm `lint-imports` báo module không tồn tại; review Trục 2 soát |
| `mapperChiONgoai` (đã có) | giữ; sửa để chấp nhận `webapi` và `infrastructure` thống nhất ở cả ba kiểu | giữ |

**Ngoại lệ của M1** (đọc từ template và từ báo cáo builder check; nằm ngay trong rule, kèm comment lý do): bên gọi là lớp có tên kết thúc `Mapper`/`MapperImpl` (gồm `RowMapper` phía đọc CQRS, J2) dù nằm ở gói nào; lớp ở `..advice..` (`@RestControllerAdvice` dựng error response); lớp ở `..read..` (adapter đọc CQRS dựng `*View` bằng SQL thuần, template không dùng MapStruct ở phía đọc). Ba ngoại lệ này là giả định từ template `[Unverified]` cho tới khi chạy fixture CQRS thật (AC1.1).

Giới hạn nói thẳng `[Inference]`: M1 chỉ thấy việc **khởi tạo** kiểu biên. Controller copy field bằng setter vào một đối tượng có sẵn, hay service dựng `Map` để trả ra, không bị bắt. Python không có tương đương M1 nên chỉ có P-M1 và M2. Phần còn lại giao cho review (D5). Đây là rule heuristic: bắt tay được ca phổ biến, không chứng minh hết chuyển đổi nằm trong mapper.

**Nơi diễn đạt rule** (một nguồn, không nhân bản):
- `ARD.md` mục 5: định nghĩa ở trên + bảng "được/không được" (nguồn chi tiết duy nhất).
- `shared/principles.md` (skill `backend-principles`): một bullet bất biến "mọi chuyển đổi giữa mô hình ở ranh giới đi qua mapper; chi tiết ở ARD mục 5, 9", để mọi skill backend mang tiền đề này.
- `backend-implement` bước 4: thay câu "map ở biên bằng mapper thủ công" bằng định nghĩa mapper và lệnh kiểm (M1/M3 ở bước 5); `references/checklist.md` thêm dòng khớp.
- `backend-code-review` Trục 2 và `review-dimensions.md`: bullet soát phần máy không bắt (D5).
- Hai dòng template Hexagonal/CQRS (D6).

### Câu 2 — Gate vị trí: gate nào, chạy khi nào, cứng hay mềm
| Gate | Chạy khi | Lệnh | Mức | Chứng minh | Không chứng minh |
|---|---|---|---|---|---|
| G-A `check-placement` (mới) | cuối mỗi task BE trong vòng task; reviewer chạy lại; CI | `node tools/structure-tool.mjs check-placement project-knowledge/structure.json --root . --since <base>` (CI không có `--since`) | cứng: lỗi → exit 1 | file mới nằm ở package đã khai trong `structure.json`; file có hậu tố nhận diện nằm ở node cho phép loại đó (nếu node khai `holds`) | lớp có đúng nghiệp vụ; logic đặt đúng tầng |
| G-B ArchUnit / import-linter | cùng chỗ với G-A; migrate G4; CI | `mvn test -Dtest=*ArchitectureTest "-Dsurefire.failIfNoSpecifiedTests=false"` / `lint-imports` | cứng | hướng phụ thuộc, M1–M3 | file nằm đúng package con; Python inline copy |
| G-C diff của `structure.json` | G3, duyệt diff cả nhánh (người) | `git diff -- project-knowledge/structure.json` | cứng (người) | package mới là có chủ ý, kèm `role` giải thích | package đặt tên hợp lý hay chưa |
| G-D review Trục 2 mới | review từng task và review cuối (`backend-reviewer`) | đọc diff theo bullet | mềm: proven → `major`, suspected → `minor` | chuyển đổi nằm ngoài mapper mà M1 không thấy; logic nghiệp vụ trong controller | không có tính tuyệt đối, theo `review-dimensions.md` |
| G-E quét toàn bộ trong CI project đích | mỗi PR của project đích | G-A không `--since` + G-B | cứng, chỉ khi project bật | trạng thái cả cây | repo aip không chạy (không có JDK/Python trong `.github/`) |

Điều phải nói rõ: ở thời điểm AI ghi file, **không có gate kỹ thuật nào chặn** (hook bị loại ở C). "Cứng" của G-A/G-B nghĩa là vòng task không chấp nhận `Task <n>: complete` khi lệnh exit ≠ 0 (Gate Bước 5 của `workflow-feature` đòi evidence test cho mọi task); agent vẫn có thể bỏ qua lệnh, nên reviewer của task kiểm có evidence `exit_code` của hai lệnh trong `agent_result` `[Inference]`. `gate-stop` (đòi chạy test/lint/build sau khi sửa code) tự phủ G-B khi test kiến trúc nằm trong `mvn test`.

**`check-placement` — đặc tả** (thêm vào `COMMANDS` của `structure-tool.mjs`, cùng kiểu mã thoát):
- PL1 (lỗi): mọi thư mục **con** của package gốc có chứa file nguồn (`.java`/`.py`) phải ứng với một node trong `tree` (so khớp đường dẫn tương đối từ package gốc; node `kind: module` tính trong module). Thông báo: `LỖI <file>: package chưa khai trong structure.json`. Bỏ qua (D10): file nằm thẳng ở thư mục package gốc (`Application.java`, `main.py`); `package-info.java`, `__init__.py`, `__main__.py`; thư mục test (`src/test`, `tests`), `target`, `build`, `generated-sources`, `node_modules`, `.git`. Thư mục như `config`, `common` chưa khai vẫn là lỗi: khai vào `structure.json` là cách đúng.
- Thư mục nguồn: Java tìm mọi `src/main/java/<basePackage đổi dấu chấm thành />` dưới `--root` (nhiều module Maven song song được); Python tìm `<root>/<basePackage>` hoặc `<root>/src/<basePackage>` (basePackage đầy đủ; thử đoạn đầu quét cả namespace và báo giả gói anh em); thư mục có tên bắt đầu bằng dấu chấm bị bỏ qua khi dò; không tìm thấy thư mục nào thì exit 2 kèm gợi ý cờ `--src <thư mục>` (lặp được).
- PL2 (lỗi): node có `holds` (mảng tên loại) thì file có hậu tố nhận diện phải thuộc loại nằm trong `holds`. Bảng hậu tố cố định, nhỏ: Java `Mapper`/`MapperImpl` → `mapper`, `Controller` → `controller`, `Entity` → `entity`, `Repository` → `repository`, `Request`/`Response`/`Dto` → `dto`; Python `mapper.py` → `mapper`, `router.py` → `controller`. Node không có `holds` thì không kiểm PL2 (opt-in, project cũ không vỡ). Hậu tố ngoài bảng: không kiểm.
- PL3 (cảnh báo): `limits.maxFilesPerPackage` do project khai; không có khoá thì không cảnh báo. Không đặt số mặc định vì chưa có số đo.
- PL4 (cảnh báo, chỉ khi có `--since`): node có mặt trong `structure.json` hiện tại nhưng không có ở bản tại `<ref>` (`git show <ref>:<đường dẫn structure.json>`) mà thiếu `role` (package mới phải nói vì sao tồn tại). Bản tại `<ref>` không có `structure.json` thì bỏ PL4. Không `--since` thì không chạy PL4, để project cũ thiếu `role` hàng loạt không bị nhiễu.
- `--since <ref>`: chỉ kiểm file thêm hoặc đổi tên so với `<ref>`, **gồm cả file đã sửa chưa commit và file chưa track** (`git diff --name-status -M <ref>` cộng `git ls-files --others --exclude-standard`; `child_process` built-in), để gate chạy được trước hay sau commit của task. `<ref>` của một task là hash `base` ghi ở dòng `Task <n>: start (base <hash>)` của ledger. Không `--since`: kiểm cả cây.
- Thiếu điều kiện tiên quyết (project chưa có `structure.json` hoặc chưa có `tools/structure-tool.mjs`): bước 5 của `backend-implement`/`backend-refactor` ghi `status: not_run`, `reason: no_structure_json` hoặc `no_tool`, thêm vào `remaining_risks`; không `blocked`, không tính là lệnh đỏ (D12).
- Schema thêm hai khoá **optional** (vẫn `version: 1`): `holds` ở node, `limits` ở gốc. `check-structure` từ chối `holds` sai kiểu hoặc chứa loại lạ; vắng mặt thì hợp lệ. Editor không đổi (S2: khoá lạ được giữ nguyên); seed `holds` do `backend-init`/migrate ghi khi dựng `structure.json`. Seed (D13): Java node `mapper` → `["mapper"]`, `entity` → `["entity"]`, `dto` → `["dto"]`, node khác không seed; Python node `web` → `["controller","mapper"]` (`router.py` và `mapper.py` cùng thư mục), node `persistence` → `["mapper","entity"]`.
- Tool chỉ dùng built-in Node, không gọi mạng.

### Câu 3 — Tạo package mới hay dùng chỗ có sẵn
Quy tắc đặt ở `ARD.md` **mục 9 "Đặt file và tạo package"** (blueprint đã là nguồn quyết định "đặt file ở đâu" cho cả ba skill qua `sharedAssets: templates/architecture`); `structure.json` là bản thể hiện của từng project; `code-convention.md` giữ phần đặt tên riêng của project. Các skill chỉ trỏ về mục 9.

Thuật toán (AI làm theo, `check-placement` + diff `structure.json` kiểm lại):
1. Xác định **tầng** và **vai trò** của file từ blueprint (bảng vai trò → thư mục có sẵn ở ARD mục 5 và template).
2. Tìm node đích trong `structure.json` khớp (tầng + vai trò, thêm gói aggregate/tài nguyên nếu tầng đó chia theo aggregate). **Có → thêm file vào đó, không tạo package.**
3. Chỉ tạo package mới khi đúng một điều kiện sau, và thêm node (kèm `role`) vào `structure.json` **trong cùng commit**:
   - **N1 aggregate/tài nguyên mới:** use-case intake (`backend-implement` bước 1) chốt aggregate root chưa có node ở tầng đích, và tầng đó chia theo aggregate/tài nguyên (template: `domain/model/<aggregate>`, `webapi/<tài-nguyên>`). Tầng chia theo vai trò (`application/port/in`, `.../mapper`, `.../entity`) thì **không** tạo gói theo aggregate; thêm file vào gói vai trò sẵn có.
   - **N2 vai trò mới theo blueprint:** lần đầu cần một vai trò mà blueprint đã đặt tên thư mục (ví dụ adapter cần map → `mapper/` cạnh adapter, `ARD.md` mục 5). Tên thư mục lấy từ blueprint, không tự đặt.
   - **N3 tách vì lớn:** chỉ khi project khai `limits.maxFilesPerPackage` và gói vượt, và có hai nhóm file khác lý do thay đổi gọi được tên bằng khái niệm nghiệp vụ. Mức: cảnh báo, người quyết.
   - **N4 tầng gốc hoặc module Maven mới: AI không tạo.** Đổi Dependency Rule nên cần ADR và người dùng chốt.
4. Không rơi vào N1–N4 → thêm vào gói sẵn có gần nhất theo vai trò. Quy tắc nghiệp vụ không ra `shared`/`common` (`design-patterns.md` dòng 57).
5. Cần package mới mà agent chạy ở chế độ nhúng (không hỏi được) → trả `status: blocked` + `questions[]` theo contract đầu ra; không tự tạo.

Tính kiểm chứng: AI không thể tạo package mà `structure.json` không đổi (PL1 đỏ); người duyệt thấy mọi package mới ở diff G-C kèm `role`; ngưỡng N3 là số do project tự khai, không phải số của aip.

### Gắn vào skill và vòng task
- `backend-implement`: bước 0 đổi "HỎI nếu node chưa khai" thành tra `ARD.md` mục 9; bước 5 chạy G-A (`--since <base của task>`) và G-B, ghi `command`/`exit_code`/`status` vào `agent_result`; frontmatter `sharedAssets` thêm `templates/structure`. `backend-implementer.md` bước 7 nêu hai lệnh.
- `backend-refactor`: G4 chạy G-A và G-B; refactor không được đẩy `check-placement` từ xanh sang đỏ.
- `backend-code-review`: Trục 2 thêm bullet "Vị trí và mapper"; kết quả G-A/G-B trong `agent_result` của task là đầu vào, không thay review.
- `backend-migrate-architecture` G4 và `backend-init` bước 2b: seed `holds` khi ghi `structure.json`, chạy G-A không `--since` trên khung đích, chép `structure-tool.mjs` vào `tools/` của project (D7).
- `quality-bar.md` của project đích: `backend-init`/migrate nêu hai lệnh G-A/G-B để người dùng thêm vào `## Lệnh kiểm` (file thuộc `quality-bar-setup`, init không ghi đè).

### Quyết định của agent
- **D1** Hướng A (bảng trên).
- **D2** `holds`/`limits` là khoá optional trong `version: 1`, không tăng phiên bản schema.
- **D3** Bảng hậu tố cố định, nhỏ; hậu tố ngoài bảng không kiểm. Mở rộng bảng là việc sau, khi có số liệu báo giả.
- **D4** Không đặt ngưỡng mặc định cho N3.
- **D5** Python chỉ có P-M1/M2 bằng máy; chuyển đổi inline không tạo kiểu biên (cả Java lẫn Python) do review Trục 2 soát, ghi vào `remaining_risks`.
- **D6** Sửa đúng hai dòng anti-pattern mapper của template Hexagonal và CQRS cho khớp định nghĩa; không sửa phần F5 còn lại.
- **D7** `structure-tool.mjs` được chép vào `tools/` của project đích (file đã ghi "được chép nguyên vào project") để CI và vòng task gọi một đường dẫn ổn định; phương án khác là gọi từ thư mục skill (đường dẫn đổi theo plugin/skills-mode).
- **D8** Không đổi `description` của skill nào (giữ điểm routing, tránh mở lại `test/routing/*`).
- **D9** (từ builder check) Phạm vi M1 hẹp: chỉ kiểu ở `webapi..dto`, `contract.dto`, `infrastructure..entity`, kèm ba ngoại lệ ghi ở mục Câu 1. Chọn hẹp vì khớp tên gói rộng báo giả trên khung CQRS và `@RestControllerAdvice`; hẹp quá thì M1 xanh mà không bắt được gì, nên AC1.1 có fixture cho cả hai phía.
- **D10** (từ builder check) Ngữ nghĩa PL1 như mục `check-placement`: chỉ thư mục con của package gốc; file ở gốc và thư mục build/test bị bỏ qua.
- **D11** (từ builder check) AC1.1 và AC1.2 **không** được `not_run` khi ship rule: máy này có JDK 21, Maven 3.9.9, ArchUnit 1.3.0 và MapStruct trong `~/.m2` `[Verified: java -version, ls ~/.m2]`, nên task đầu của plan chạy thật, kể cả lớp `*MapperImpl` do MapStruct sinh. Python (AC1.3) cho phép `not_run` vì `lint-imports` không có trên PATH; khi đó rule Python gửi đi với nhãn "chưa chạy thật" trong `rules/python/README.md`.
- **D12** (từ builder check) Thiếu `structure.json` hoặc `tools/structure-tool.mjs` → `not_run` kèm `reason`, không chặn vòng task.
- **D13** (từ builder check) Seed `holds` theo mục `check-placement`.

## Tiêu chí chấp nhận
Chạy được sau khi nhánh migrate merge. AC1.1 và AC1.2 phải chạy thật (D11); AC1.3 và AC4.3 cho phép `not_run` kèm lý do khi máy thiếu Python/import-linter hoặc JDK, như nhánh migrate đã làm. Lệnh `grep -c` với nhiều file in dạng `<file>:<số>`; "ra `0`" nghĩa là số đó ở từng file.

### 1. Rule mapper
- [ ] **AC1.1** — Given fixture Java Hexagonal có controller ở `..webapi..` gọi `new InvoiceResponse(...)` trực tiếp, When chạy `HexagonalArchitectureTest` (JDK + Maven, ArchUnit 1.3.0), Then rule M1 đỏ và nêu tên lớp vi phạm; Given cùng controller gọi `InvoiceDtoMapper.toResponse(...)`, Then M1 xanh. Fixture phụ, mỗi ca không bị báo: (i) `InvoiceEntityMapper` dùng MapStruct thật (processor chạy, lớp `*MapperImpl` sinh ra khởi tạo `InvoiceEntity` trong gói `..mapper..`); (ii) fixture CQRS có adapter ở `..read..` dựng `InvoiceView`; (iii) `@RestControllerAdvice` ở `..advice..` dựng error response. Đo bằng `mvn -q test` trên fixture, ghi vào task đầu của plan (D11).
- [ ] **AC1.2** — Given một lớp trong `..mapper..` có phụ thuộc vào `..port.out..` hoặc `..repository..`, When chạy test kiến trúc, Then M3 đỏ; không có phụ thuộc đó thì xanh.
- [ ] **AC1.3** — Given fixture Python có `application` import module schema của `web`, When chạy `lint-imports`, Then exit ≠ 0 (P-M1); Given `infrastructure.web` import `infrastructure.persistence`, Then exit ≠ 0 (M2); fixture đúng kiến trúc thì exit 0. Máy không có Python/import-linter thì `not_run` kèm lý do.
- [ ] **AC1.4** — Given hai template Java Hexagonal và CQRS, When chạy `grep -c "chỉ được sống trong \`infrastructure\`" plugins/backend/templates/architecture/java-hexagonal-ddd.template.md plugins/backend/templates/architecture/java-hexagonal-clean-cqrs.template.md`, Then cả hai ra `0`, và `grep -c "webapi\` hoặc \`infrastructure" <hai file đó>` ra ≥ 1 ở từng file (câu thay thế nêu cả hai chỗ đặt mapper).
- [ ] **AC1.5** — Given `ARD.md`, When đọc mục 5, Then có định nghĩa mapper với đủ ba dạng J1, J2, P1 và định nghĩa kiểu biên; `git diff <base>..HEAD -- plugins/backend/shared/principles.md | grep -c "^+- "` ra `1` (đúng một bullet bất biến thêm vào, trỏ về mục 5); `grep -c "J1" plugins/backend/skills/backend-implement/SKILL.md plugins/backend/skills/backend-code-review/SKILL.md plugins/backend/skills/backend-refactor/SKILL.md` ra `0` ở cả ba file (skill trỏ về `ARD.md`, không chép định nghĩa).

### 2. `check-placement`
- [ ] **AC2.1** — Given fixture trong thư mục tạm, When chạy `check-placement`, Then kết quả đúng với bảng sau (test tham số hoá ở `test/structure-tool.test.mjs`): (a) file ở package đã khai → exit 0; (b) file ở thư mục chưa khai → exit 1, thông báo chứa đường dẫn file; (c) `InvoiceMapper.java` dưới node có `holds: ["entity"]` → exit 1; (d) cùng file dưới node không có `holds` → exit 0; (e) kho git tạm: file cũ vi phạm giữ nguyên + file mới hợp lệ, có `--since` → exit 0, file mới vi phạm đã commit → exit 1; (e2) file mới vi phạm chưa commit và chưa track → exit 1; (f) `limits.maxFilesPerPackage: 2` với 3 file → exit 0 kèm `CẢNH BÁO` về `calc: 3 - 2 = 1` file vượt, không khai `limits` → không có cảnh báo; (g) thiếu đối số → exit 2; không tìm thấy thư mục nguồn → exit 2; (h) Python: `router.py` dưới node `holds: ["mapper"]` → exit 1, dưới node `holds: ["controller","mapper"]` → exit 0; (i) file ở thư mục gốc package, `__init__.py`, thư mục `target` → không bị báo.
- [ ] **AC2.2** — Given `structure.json` có `holds` và `limits`, When qua `renderEditor`, `toJson(fromJson(...))`, `addNode`, `renameNode`, Then hai khoá còn nguyên (test đơn vị, `node:vm` như nhánh migrate đã dùng cho hàm thuần).
- [ ] **AC2.3** — Given `holds` không phải mảng chuỗi, hoặc chứa tên loại ngoài bảng, When chạy `check-structure`, Then exit 1 nêu node; không có `holds` thì exit 0 như trước.
- [ ] **AC2.4** — Given `structure-tool.mjs`, When `grep -nE "node:(http|https|net|dns)|fetch\(" plugins/backend/templates/structure/structure-tool.mjs`, Then không có kết quả (không gọi mạng).

### 3. Quy tắc tạo package
- [ ] **AC3.1** — Given `ARD.md`, When `grep -c "^## 9\." plugins/backend/templates/architecture/ARD.md`, Then `1`; mục có bốn điều kiện đánh dấu N1, N2, N3, N4 mỗi nhãn đúng một lần và thuật toán năm bước.
- [ ] **AC3.2** — Given task tạo node mới trong `structure.json` kèm file, When chạy `check-placement --since`, Then node mới (không có ở bản tại `<ref>`) có `role` → exit 0 không cảnh báo PL4; node mới thiếu `role` → exit 0 kèm `CẢNH BÁO`; node cũ thiếu `role` → không cảnh báo; file ở thư mục không có node → exit 1 (AC2.1b).
- [ ] **AC3.3** — Given ba skill `backend-implement`, `backend-refactor`, `backend-code-review`, When `grep -c "N1" <ba file>`, Then `0` ở cả ba (chỉ trỏ về `ARD.md` mục 9, không chép bảng).

### 4. Gắn gate vào quy trình
- [ ] **AC4.1** — Given `backend-implement/SKILL.md`, When đọc bước 5, Then liệt kê ba lệnh (build/test, test kiến trúc, `check-placement --since`) và yêu cầu `command`/`exit_code`/`status` của từng lệnh trong `agent_result`, với quy tắc `not_run` + `reason` khi thiếu `structure.json` hoặc `tools/structure-tool.mjs` (D12); frontmatter `sharedAssets` có `templates/structure`; `backend-implementer.md` bước 7 nêu hai lệnh G-A, G-B.
- [ ] **AC4.2** — Given `backend-code-review/references/review-dimensions.md`, When đọc Trục 2, Then có bullet "Vị trí và mapper" gắn mức: proven → `major`, suspected → `minor`, nêu ba tín hiệu soát tay (setter hàng loạt ngoài mapper, controller/service dựng DTO bằng `Map`/builder, logic nghiệp vụ trong controller).
- [ ] **AC4.3** — Given sandbox greenfield Java dựng bằng `backend-init` (bản đã nâng), When đọc `structure.json` sinh ra, Then các node `mapper`, `entity`, `dto` có `holds` tương ứng và `check-placement` trên khung rỗng exit 0. Chạy tay như AC3.2 của nhánh migrate; không có JDK thì `not_run`.
- [ ] **AC4.4** — Given `backend-migrate-architecture` G4 và `backend-refactor` G4, When đọc, Then cả hai nêu chạy `check-placement` (migrate: không `--since`; refactor: có `--since`) cùng test kiến trúc.
- [ ] **AC4.5** — Given `ARD.md` mục 9, When đọc bảng gate, Then có đủ năm hàng G-A đến G-E, mỗi hàng có cột "Chạy khi", "Mức" (cứng/mềm) và "Không chứng minh"; có một câu nói rõ không có gate kỹ thuật nào chặn ở thời điểm ghi file.

### 5. Ràng buộc repo
- [ ] **AC5.1** — Given nội dung đã đổi, When bump `plugins/backend/.manifest.json` rồi `node cli/lib/versions.mjs --lock` và chạy `node test/validate.mjs --build --only versions`, Then exit 0.
- [ ] **AC5.2** — Given kết thúc request, When `npm test`, Then exit 0 so với baseline đo trước khi code (test đỏ có sẵn trên master được ghi lại, không tính vào request).
- [ ] **AC5.3** — Given diff cả request, When `git diff <base>..HEAD -- plugins/backend/skills | grep -c "^[+-]description:"`, Then `0` (D8); `node scripts/routing-score.mjs` không tụt so với `test/routing/rank1.lock.json`.

## Danh sách file sẽ đổi
(đối chiếu lại sau khi nhánh migrate merge)
- Sửa: `plugins/backend/templates/structure/structure-tool.mjs` (+ `check-placement`, kiểm `holds`/`limits`), `structure-schema.md`, `rules/java-spring/{Onion,Hexagonal,Cqrs}ArchitectureTest.java`, `rules/python/{onion,hexagonal,cqrs}.importlinter`, hai `README.md` của `rules/`.
- Sửa: `plugins/backend/templates/architecture/ARD.md` (mục 5, mục 7 checklist, mục 9 mới), `java-hexagonal-ddd.template.md`, `java-hexagonal-clean-cqrs.template.md` (một dòng mỗi file).
- Sửa: `plugins/backend/shared/principles.md`; `backend-implement/{SKILL.md,references/checklist.md}`; `backend-code-review/{SKILL.md,references/review-dimensions.md}`; `backend-refactor/SKILL.md`; `backend-migrate-architecture/SKILL.md`; `backend-init/SKILL.md` (+ `references/new-project-structure.md` nếu có); `plugins/backend/agents/backend-implementer.md`.
- Sửa: `plugins/backend/.manifest.json`, `plugins/_versions.lock.json`, `test/structure-tool.test.mjs`.
- Không đổi: `core/`, `workflows/`, `cli/`, `adapters/`, `plugins/engineering/`, `plugins/frontend/`.

## Ảnh hưởng spec
Không ảnh hưởng: nội dung skill và template backend không có spec sống riêng trong `docs/specs/` (danh sách ở `docs/specs/README.md`); request không đổi `projection` (không thêm thư mục asset mới ngoài cơ chế `sharedAssets` sẵn có) và không thêm hay đổi `description` skill nên `skill-quality` không đổi.

## Ngoài phạm vi và anti-goal
- Không thêm hook, không sửa `core/hooks/*`, không thêm lệnh `aip …`.
- Không sinh rule từ `structure.json` (rule vẫn chép tĩnh theo `arch`, như quyết định của nhánh migrate); không bộ sinh ArchUnit/import-linter.
- Không quét text/AST để bắt chuyển đổi inline không tạo kiểu biên (D5, Q4).
- Không viết eval mới và không chạy eval tốn phí; không áp cho frontend/data.
- Không sửa phần F5 còn lại (mâu thuẫn `backend-init` với `principles.md:29-32`, `ARD.md` mục 8).
- Không sửa `engineering-convention-enforce`; không mở rộng stack ngoài Java/Python.
- Không push, không merge.

## Ràng buộc
- Tiếng Việt có dấu, UTF-8 không BOM, LF; khoá JSON, tên file, mã thoát bằng tiếng Anh.
- Mọi `.md` mới hay sửa trong `plugins/` không chứa câu "duyệt diff trước (khi) commit" ngoài danh sách cho phép của `test/contract/30-templates.contract.mjs` (dòng 216–233 kiểm rule cũ); danh sách `KEEP_STOP` trên master chỉ có `backend-migrate-architecture`, `backend-migrate-vault-consul`, `backend-testing` (và hai skill frontend), nên `backend-implement`, `backend-refactor`, `backend-init`, `backend-code-review` đều phải theo rule chung `[Verified: đọc file]`.
- Contract `57`: ví dụ và fixture dùng domain trung tính (`billing`, `order`), không tên riêng project.
- Script Node chỉ dùng built-in, không gọi mạng, không in nội dung file cấu hình.
- Sửa nội dung chiếu thì bump `plugins/backend/.manifest.json` rồi `node cli/lib/versions.mjs --lock`.
- Chỉ bắt đầu code sau khi nhánh `claude/be-migrate-arch-1efd7e` merge; không sửa file trong worktree của phiên khác.

## Kiểm thử
| AC | Tầng | Cách |
|---|---|---|
| AC2.1, AC2.2, AC2.3, AC2.4 | Đơn vị | `test/structure-tool.test.mjs`, fixture trong thư mục tạm, ca lỗi tham số hoá |
| AC1.1, AC1.2 | Thủ công, có JDK | project Maven tối thiểu trong thư mục tạm, `mvn -q test` |
| AC1.3 | Thủ công, có Python | `lint-imports` trên hai fixture |
| AC4.3 | Thủ công | sandbox greenfield như AC3.2 của nhánh migrate |
| AC1.4, AC1.5, AC3.1, AC3.3, AC4.1, AC4.2, AC4.4, AC4.5 | Đọc + grep | lệnh ghi trong từng AC |
| AC5.1–AC5.3 | Hợp đồng | `node test/validate.mjs --build`, `node scripts/routing-score.mjs`, `npm test` |

Không thêm test kiểm chữ trong `SKILL.md` ngoài các ngưỡng số; rule ArchUnit/import-linter không chạy được trong CI của repo này nên chỉ có bằng chứng chạy tay, ghi vào ledger.

## Để builder quyết
- Cú pháp chính xác của predicate cho `callConstructorWhere` (đích thuộc gói), cách gom `..webapi..`/`..infrastructure..` cho Onion (controller Onion nằm trong `infrastructure`).
- Tên loại trong bảng hậu tố và thứ tự thông báo của `check-placement`; tên cờ `--src`.
- Mức chi tiết của bảng "được/không được" ở `ARD.md` mục 5 và 9; số dòng của mục 9 (giữ ngắn).
- Có dùng `FreezingArchRule` để đóng băng vi phạm cũ ở project đang migrate hay không `[Unverified]` (cần đọc tài liệu ArchUnit trước khi dùng).

## Rủi ro và câu hỏi mở
**Rủi ro**
- M1 là heuristic: báo giả với lớp hợp lệ tạo kiểu biên không qua mapper (ví dụ entity outbox ở adapter, `new` response trong `@ControllerAdvice`) và bỏ sót chuyển đổi không tạo kiểu biên. Giảm bằng cách giới hạn M1 vào gói `dto`/`entity` của nhóm adapter và nêu ngoại lệ ngay trong rule; phần còn lại là review.
- Chưa chạy M1 với lớp `*MapperImpl` thật của MapStruct `[Unverified]`; nếu MapStruct đặt lớp sinh ở gói khác thì AC1.1 sửa theo kết quả chạy.
- Nhánh migrate đổi sau khi tôi đọc (chưa merge, còn minor F1–F5): số dòng và tên file ở đây có thể lệch; phải đọc lại trước khi viết plan.
- `check-placement` phụ thuộc quy ước thư mục nguồn (`src/main/java/<basePackage>`, gốc package Python); project có cấu trúc lạ (Gradle nhiều source set, layout phẳng) có thể cần cờ chỉ định thư mục nguồn `[Inference]`.
- Hậu tố trong bảng (PL2) theo quy ước template; project đặt tên khác (không có hậu tố `Mapper`) không bị kiểm.
- Hai khoá `holds`/`limits` mới: project đã cài bản cũ của `structure-tool.mjs` cần cập nhật để dùng `check-placement`.

**Câu hỏi mở** (gom một lượt; mỗi câu kèm phương án đề xuất)
1. **"Interface hoặc class mapper" với Python.** Template Python dùng module `mapper.py` gồm hàm thuần, không phải class. Đề xuất: chấp nhận module hàm thuần là một dạng mapper (P1), không ép class. Phương án khác: ép class/Protocol cho Python, cần sửa ba template Python và `ARD.md`.
2. **M1 là cứng hay mềm?** Đề xuất: cứng (fail build) trong khung mới và ở G4 của migrate; project cũ dùng `--since` cho `check-placement` còn ArchUnit giữ cứng với ngoại lệ ghi trong rule. Phương án khác: chỉ bật M1 cho project mới, project cũ để cảnh báo trong review.
3. **Nơi đặt `structure-tool.mjs` cho CI project đích.** Đề xuất: chép vào `tools/structure-tool.mjs` (có commit). Phương án khác: gọi từ thư mục skill, đường dẫn phụ thuộc plugin/skills-mode.
4. **Quét text cho chuyển đổi inline không tạo kiểu biên?** Đề xuất: không (heuristic dễ báo giả; giữ ở review Trục 2, ghi `remaining_risks`). Phương án khác: thêm `check-placement --scan-inline` cảnh báo `suspected` cho cả Java và Python.
5. **Phạm vi sửa template.** Đề xuất: chỉ hai dòng mapper của template Hexagonal/CQRS (D6). Phương án khác: gộp luôn mâu thuẫn `backend-init` với `principles.md`/`ARD.md` mục 8 (F5 còn lại), cần người dùng quyết hướng trước.
