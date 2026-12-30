---
name: backend-migrate-architecture
description: "Tái tổ chức src/ của backend hiện có sang kiến trúc đích (onion-ddd, hexagonal-ddd, hexagonal-cqrs, clean, layered), giữ nguyên hành vi, thêm ArchUnit/import-linter ép ranh giới tầng. Dùng khi người dùng muốn \"đổi kiến trúc\", \"chuyển sang Onion/Hexagonal/CQRS\", \"áp clean architecture\", \"restructure src\". Không dùng khi project mới chưa có code → backend-init."
order: 7
title: "Backend Migrate — Kiến trúc mã nguồn (recipe on-demand)"
runsIn: execute
invoke: per-request
sharedAssets: templates/architecture, templates/structure
---

# Backend Migrate — Kiến trúc mã nguồn (recipe on-demand)

Recipe tái tổ chức mã nguồn của một BACKEND project ĐÃ TỒN TẠI sang một kiểu kiến trúc
đích trong bộ chuẩn — GIỮ NGUYÊN hành vi nghiệp vụ, chỉ đổi cách phân tầng/ranh giới phụ
thuộc. Gọi độc lập trên project đã có mã nguồn (đã hoặc chưa chạy `backend-init`); bước quét
dùng subagent `Explore` khi môi trường có, không có thì session chính tự quét. Project chưa có
mã nguồn nghiệp vụ thì không migrate: dừng và chuyển sang `backend-init` (bước 2b).
KHÔNG tách microservice, KHÔNG đổi logic nghiệp vụ.

## Tiền đề
- Project có mã nguồn thật + VCS sạch có kiểm soát. **Baseline XANH** (bước 1, G1).
- Đọc CLAUDE.md + `project-knowledge/` (đặc biệt `tech-stack.yml`, `architecture.md`,
  `source-structure.md`) để biết ranh giới an toàn và idiom stack.
- Bộ kiểu kiến trúc đích: `onion-ddd`, `hexagonal-ddd`, `hexagonal-cqrs`, `clean`, `layered`; xem
  `architecture/ARD.md` + `architecture/<stack>-<kiểu>.template.md` (ship kèm skill qua
  sharedAssets; `layered` không có template). KHÔNG định nghĩa lại kiểu ở đây.
- Chỗ đặt các phần cắt ngang (mapper, cấu hình, exception theo key, thư mục test, `shared`,
  `feign-client`): mục lục `architecture/cross-cutting/README.md`. Migrate chỉ DỜI những gì đã có;
  module `shared`/`feign-client` chỉ xuất hiện khi người dùng yêu cầu thêm lúc chốt cây ở bước 3b (nhãn N4, `ARD.md` mục 9).
- Công cụ ở `structure/` cạnh file này (sharedAssets `templates/structure`): `structure-tool.mjs`
  (kiểm scan, mapping, cấu trúc; dựng trang chốt cây; ghi khối giữa marker), `scan-format.md`,
  `structure-schema.md`, `rules/` (ArchUnit, import-linter). Cần Node; không có Node thì ghi
  `not_run` kèm lý do và kiểm tay theo từng reference.

## Ranh giới an toàn (CLAUDE.md)
Không push thẳng main. Mỗi task = 1 commit. Dừng trước commit theo `core:git-workflow` bước 7: nhánh protected hoặc chưa có plan đã duyệt.
KHÔNG đổi hành vi nghiệp vụ khi diff không thể hiện. Không chạy lệnh phá huỷ dữ liệu khi
chưa duyệt. Cho phép code cũ/mới cùng tồn tại TẠM trong lúc migrate để giữ mỗi bước XANH.
Bước quét (2a) chỉ đọc: subagent không ghi, không commit, không đọc `.env`, `*.env`, credentials,
key material; mọi file làm việc nằm dưới `.aip/` (git bỏ qua), không file nào khác bị ghi.

**Ngôn ngữ (bắt buộc):** MỌI đầu ra hướng người dùng — bảng ánh xạ file→tầng, ADR, báo cáo
từng bước, commit message, comment trong file sinh ra — viết **tiếng Việt CÓ DẤU** (UTF-8).

## Hai nhánh đầu vào
- **Nhánh A — đã init:** đọc ADR chốt kiến trúc trong `docs/decisions/` (tìm theo nội dung, không theo số) +
  `project-knowledge/architecture.md` để biết kiến trúc TUYÊN BỐ; đối chiếu với code thật ở
  bước 2, báo nếu tài liệu lệch thực tế.
- **Nhánh B — chưa init (code cũ):** không có ADR/tài liệu nền. Nhận diện hiện trạng từ code
  (bước 2) và BOOTSTRAP TỐI THIỂU: tạo `project-knowledge/architecture.md`,
  `project-knowledge/source-structure.md` và thư mục `docs/decisions/` để ghi ADR. KHÔNG chạy
  full `backend-init` (tránh đè cấu trúc); chỉ dựng đủ để migrate có nguồn sự thật.

## Quy trình (trung tính stack)

### 1. Nạp context + xác lập baseline — CỔNG G1
Đọc CLAUDE.md, `project-knowledge/`, `tech-stack.yml`. Dùng một `Glob` kiểm có file nguồn nghiệp
vụ chưa; chưa có (chỉ `pom.xml`/`pyproject.toml`, thư mục rỗng) thì không có baseline để chạy:
làm theo bước 2b ngay, nêu `backend-init` là bước kế. Chạy build + FULL test hiện trạng
(vd Maven `mvn verify`, Gradle `./gradlew build`, Python `pytest` + lint). **Phải XANH mới đi
tiếp** — đây là mốc so sánh hồi quy. Ghi lại lệnh + kết quả THẬT. Baseline đỏ → DỪNG, báo, đề
xuất sửa trước khi migrate.

### 2a. Quét hiện trạng bằng subagent
Chi tiết (thư mục, khuôn, lệnh kiểm): `references/scan-and-mapping.md`; khuôn `scan.md` và
prompt quét: `structure/scan-format.md`.
- Chạy `git status --porcelain` và giữ kết quả để so sau khi quét.
- Gọi `Agent` với `subagent_type: "Explore"` (không có `Edit`/`Write`) và `model: "haiku"`, prompt
  theo `structure/scan-format.md`. Subagent chỉ dùng `Read`, `Grep`, `Glob` và Bash chỉ đọc, MỖI
  lệnh Bash một lần gọi, không nối `&&`. Nó trả văn bản; session chính ghi thành
  `.aip/runs/migrate-<slug>/scan.md` (thêm `.aip/.gitignore` nội dung `*` nếu chưa có).
- Môi trường không có `Agent` hoặc không chọn được `model`: session chính tự quét theo cùng khuôn
  và ghi dòng đó vào mục "Điểm không chắc" của `scan.md`.
- Kiểm: `node structure/structure-tool.mjs check-scan .aip/runs/migrate-<slug>/scan.md --root .`
  (exit 1 là sai) và lấy `min(5, số cạnh)` cạnh ở mục "Tầng và chiều phụ thuộc", mỗi cạnh `Grep`
  dòng import đã trích. Sai một trong hai: quét lại bằng `sonnet`; `sonnet` sai hai lần thì
  `opus`; `Agent` trả 404 với alias model thì bỏ trống `model` và ghi vào "Điểm không chắc".
- `git status --porcelain` sau khi quét phải giống trước khi quét; khác thì DỪNG và báo.

### 2b. Nhận diện kiến trúc hiện trạng
Từ `scan.md` (đã kiểm), không chỉ tin tài liệu: cây thư mục/package, chiều phụ thuộc giữa
module/package, có interface repository (port) hay gọi thẳng ORM/framework, domain có
import hạ tầng/web/framework không, có tách command/query chưa. Kết luận: hiện trạng GẦN kiểu
nào trong 5 kiểu chuẩn (heuristic chi tiết: `references/migration-heuristic.md`). Nhánh A: đối
chiếu ADR chốt kiến trúc; nếu tài liệu lệch code, BÁO trước khi tiếp.

`mode: greenfield` (không có file `.java`/`.py` nghiệp vụ ngoài `test/`, `package-info.java`,
`__init__.py` rỗng; xác nhận bằng một `Glob`): DỪNG, đề nghị người dùng gõ `/backend:backend-init` (plugin) hoặc `/backend-init` (skills) làm bước kế, không ghi
gì dưới `src/`. Đã có `project-knowledge/structure.json` mà vẫn không có file nguồn thì vẫn là
greenfield, ghi thêm một dòng ở "Điểm không chắc".

### 3. Chọn kiến trúc đích — DỪNG cho người chọn
Trình bày 5 kiểu (mô tả + "tín hiệu nâng cấp" theo `architecture/ARD.md`): `onion-ddd` (mặc
định), `hexagonal-ddd`, `hexagonal-cqrs` (Hexagonal + CQRS), `clean`, `layered` (đơn giản).
`clean` là template riêng (bốn vòng `entity`/`usecase`/`adapter`/`framework`), không quy về
Hexagonal và không có biến thể CQRS (`ARD.md` mục 4). Tên kiểu là giá trị `arch` của
`structure.json`. Khuyến nghị theo khoảng cách
hiện trạng→đích và động lực thực tế, rồi DỪNG cho người dùng chốt. KHÔNG tự quyết. Dừng ở
đây: không đọc tiếp, không di chuyển file khi chưa có lựa chọn của người dùng.

### 3b. Chốt cấu trúc thư mục đích — DỪNG cho người xác nhận
Chi tiết: `references/structure-editor.md`; schema: `structure/structure-schema.md`. Dựng bản
nháp `.aip/structure/draft.json` từ template kiến trúc đã chọn + tên khái niệm trong `scan.md`,
`render` thành `.aip/structure/editor.html` để người dùng sửa cây (thêm, đổi tên, xoá, ghi chú
vai trò), rồi `check-structure` và xác nhận trong chat. Ở bước này chưa có nhánh làm việc nên
CHỈ có bản nháp dưới `.aip/structure/`, không ghi gì vào cây làm việc.

### 4. Phân tích khoảng cách + BẢNG ÁNH XẠ (`mapping.md`)
Lập bảng ở `.aip/runs/migrate-<slug>/mapping.md` theo cấu trúc đã chốt ở 3b, đúng sáu cột
`Cũ | Mới | Hành động (a/b/c) | Lô | Test khoá | Trạng thái` (khuôn và ví dụ:
`references/scan-and-mapping.md`). Mỗi hàng đánh dấu: **(a) chỉ DỜI** (đổi vị trí + import),
**(b) TÁCH interface/đảo phụ thuộc** (vd đưa repository interface vào domain, impl xuống
infrastructure), **(c) VI PHẠM chiều phụ thuộc** cần sửa (domain đang import hạ tầng...). Mỗi
lô tối đa 15 hàng. Liệt kê các "điểm vào" (API endpoint/service công khai) bằng danh sách gạch
đầu dòng (không dùng bảng) ngay dưới bảng ánh xạ trong mapping.md, làm mốc khóa hành vi ở bước 5. Quy tắc ánh xạ: `references/migration-heuristic.md`. Chạy
`node structure/structure-tool.mjs check-mapping .aip/runs/migrate-<slug>/mapping.md` (exit 0)
rồi IN BẢNG cho người dùng rà soát TRƯỚC khi động code.

### 5. Dựng lưới an toàn — CỔNG G2 (theo mức độ có test)
Đo độ phủ test quanh các "điểm vào" ở bước 4.
- Vùng ĐỦ test → dùng làm cổng hồi quy.
- Vùng RỦI RO (sẽ tách interface/đảo phụ thuộc/tách CQRS) mà THIẾU test → **sinh
  characterization test khóa hành vi hiện tại TRƯỚC khi động code** (test gọi qua điểm vào,
  chốt output/side-effect quan sát được). Xác nhận các test mới XANH trên code CŨ.
- Không có điểm vào rõ (không API/service) → BÁO rủi ro, đề xuất thu hẹp phạm vi migrate.
Characterization test ở lại repo làm tài sản.

### 6. Nhánh migration + ADR
`git checkout -b refactor/architecture-<kiểu-đích>` (theo CONTRIBUTING.md). Ghi ADR mới trong
`docs/decisions/` (supersede ADR chốt kiến trúc nếu có) chốt: kiểu đích, LÝ DO, phạm vi, chiến lược
incremental. Nhánh B: đây cũng là nơi tạo tài liệu nền tối thiểu (xem "Hai nhánh đầu vào").
Ngay sau khi ở nhánh này, ghi `project-knowledge/structure.json` từ bản nháp đã xác nhận ở 3b
(chỉ khi `check-structure` exit 0, người dùng đã xác nhận và file chưa có; có rồi thì hỏi, không đè),
commit cùng ADR. Bản nháp đã seed `holds` cho node `mapper`/`entity`/`dto` (Java) và `web`/`persistence` (Python) theo `references/structure-editor.md` bước 1. Mọi commit của migration nằm trên nhánh này; không push thẳng main.

### 7. Thực thi theo LÔ, step-by-step — CỔNG G3 (vòng lặp chính)
Chiến lược: **incremental, XANH sau mỗi bước.** Thứ tự an toàn mặc định: **lõi trước → ngoài
sau** (domain → application → infrastructure → bootstrap/adapter); với một số hướng migrate,
tách interface repository ở ranh giới trước lại thuận hơn — chọn thứ tự giảm được nhiều vi
phạm phụ thuộc nhất và nêu lý do. Mỗi LÔ của `mapping.md` là một task; MỖI task:
1. Tóm tắt ngắn + file dự kiến đụng tới.
2. Dời/tái tổ chức + sửa import/namespace/DI wiring; nơi cần: tách interface & đảo phụ thuộc
   (cho code cũ/mới cùng tồn tại TẠM để giữ XANH). KHÔNG đổi logic nghiệp vụ.
3. **CỔNG G3:** build ✓ + test suite (gồm characterization) ✓ + app boot ✓ (vòng task: chỉ `compile` + `test hẹp` + `test kiến trúc`; full suite ở G1/G5). Đỏ → sửa hoặc
   revert task đó, KHÔNG đi tiếp. Tối đa 3 vòng sửa mỗi lô; hết 3 vòng vẫn đỏ thì dừng, hỏi
   người dùng và báo (ghi `kẹt` ở cột `Trạng thái`).
4. Commit theo `git-workflow` bước 7 (header ≤72, body tiếng Việt có dấu, nói đúng MỘT việc
   của task).
5. Sau commit, ghi `xong <hash commit>` vào cột `Trạng thái` của mọi hàng trong lô. Phiên mới
   đọc `mapping.md` để biết lô kế (lô nhỏ nhất còn hàng `chưa`), không cần hội thoại cũ.

### 8. Kiểm chứng ranh giới kiến trúc — CỔNG G4 (đặc thù migrate)
Sau khi dời xong, chạy CÔNG CỤ kiểm chiều phụ thuộc theo stack để chứng minh kiến trúc đích
THỰC SỰ thành hình (không chỉ "đúng thư mục"):
- **Java/Spring:** thêm test ArchUnit theo `structure/rules/java-spring/`, chọn file theo kiểu đích
  (`onion-ddd` → `OnionArchitectureTest.java`, `hexagonal-ddd` → `HexagonalArchitectureTest.java`,
  `hexagonal-cqrs` → `CqrsArchitectureTest.java`, `clean` → `CleanArchitectureTest.java`); chép thêm
  `CrossCuttingArchitectureTest.java` từ `structure/rules/java-spring/` cùng file rule kiến trúc đích
  (Lombok, cấu hình, exception theo key, `shared`); đổi `com.example` chỉ trong `package` và
  `@AnalyzeClasses(packages = ...)` thành `basePackage` của `structure.json`, không sửa comment đầu file
  rule (comment đã bỏ chuỗi `com.example`), chạy trong test suite — lõi không phụ
  thuộc tầng ngoài (Clean: `entity`/`usecase` không phụ thuộc `adapter`/`framework`), adapter chỉ
  phụ thuộc port...
- **Python:** thêm contract import-linter theo `structure/rules/python/`, chọn theo kiểu đích
  (`onion-ddd` → `onion.importlinter`, `hexagonal-ddd` → `hexagonal.importlinter`,
  `hexagonal-cqrs` → `cqrs.importlinter`, `clean` → `clean.importlinter`; đổi `myapp` thành
  `basePackage`), chạy `lint-imports`.

Bảng đầy đủ kiểu → file rule: `backend-init`, `references/new-project-structure.md`.
Cạnh test kiến trúc, chạy `node structure/structure-tool.mjs check-placement project-knowledge/structure.json --root .` (không `--since`, toàn cây; exit 0 là đạt, exit 1 là vi phạm; exit 2 là lỗi cấu hình như không tìm thấy thư mục nguồn: nêu lý do và dừng, không tính là đỏ kiến trúc; chạy cả với `layered`). Trước khi bàn giao, chép `structure/structure-tool.mjs` thành `tools/structure-tool.mjs` (file đã có thì không đè, hỏi trước; bản chép để CI và vòng task gọi một đường dẫn ổn định, chỉ dùng cho `check-placement`, `check-structure`, `markdown`) và nêu cho người dùng thêm hai lệnh G-A (`check-placement` ở trên) và G-B (`mvn test -Dtest='*ArchitectureTest' "-Dsurefire.failIfNoSpecifiedTests=false"` hoặc `lint-imports`) vào `## Lệnh kiểm` của `project-knowledge/quality-bar.md`; skill không ghi file đó.
Đỏ (còn vi phạm) → kiến trúc CHƯA thành hình, quay lại bước 7 sửa, cũng tối đa 3 vòng mỗi lô
rồi dừng và báo. Test/contract này ở lại repo làm gate thường trực. Kiểu đích `layered` chưa có
rule ở `structure/rules/`: ghi `not_run` kèm lý do và hỏi người dùng có muốn viết rule tay không.

### 9. Hồi quy toàn bộ + cập nhật nguồn sự thật — CỔNG G5
- Chạy FULL suite + lint + build lại, SO với baseline bước 1 (số pass/fail, lệnh THẬT). Có
  test fail → DỪNG, phân tích, sửa; KHÔNG tuyên bố hoàn tất khi suite chưa xanh.
- CI không đủ hạ tầng để boot → chạy phần chạy được + BÁO scope skip; không im lặng coi như
  đã phủ.
- Cập nhật `project-knowledge/architecture.md` + `source-structure.md` phản ánh kiến trúc
  mới: cây vai trò ghi vào `source-structure.md` bằng `structure-tool.mjs markdown` rồi
  `write-block … --block structure`, và khối chỉ dẫn ≤ 8 dòng vào `CLAUDE.md` (cách làm:
  `references/structure-editor.md` mục 7); dọn code cũ còn sót của giai đoạn "cùng tồn tại".

## Bảng gate production-ready
| # | Gate | Bước | Đỏ thì |
|---|------|------|--------|
| G1 | Baseline build + test XANH trước khi bắt đầu | 1 | DỪNG, không migrate trên nền gãy |
| G2 | Characterization test khóa hành vi vùng rủi ro thiếu test | 5 | Chưa dám refactor sâu vùng đó |
| G3 | Build + test + boot XANH sau MỖI task (vòng task: bước 7) | 7 | Sửa/revert task, không đi tiếp |
| G4 | Kiểm chiều phụ thuộc (ArchUnit / import-linter) | 8 | Kiến trúc chưa thành hình → chưa xong |
| G5 | Hồi quy toàn bộ so baseline + lint + build | 9 | Không tuyên bố hoàn tất |
| G6 | 1 task = 1 commit (`git-workflow` bước 7), không push main | Xuyên suốt | — |

## Sau khi xong
Tóm tắt file đã đổi + bảng ánh xạ; xác nhận full test suite XANH (G5) và gate ranh giới XANH
(G4) trước khi bàn giao. Người dùng tự push nhánh `refactor/architecture-<kiểu-đích>` + mở PR.
Nếu phát hiện ràng buộc mâu thuẫn (vd stack không có công cụ kiểm ranh giới tương ứng, hoặc
stack ngoài Java/Python chưa có template), DỪNG và BÁO thay vì tự đi chệch.
