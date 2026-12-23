---
name: backend-refactor
description: "Refactor code backend (Java/Spring, Python) giữ nguyên hành vi, trong ranh giới kiến trúc đã chốt: extract, gom trùng lặp, tách god class, đảo phụ thuộc qua port; bước nhỏ, test xanh. Dùng khi người dùng muốn \"refactor backend\", \"tái cấu trúc code backend\", \"dọn code Java/Python\", \"tách hàm/tách class\", \"gỡ god class\". Không dùng khi đổi kiến trúc → backend-migrate-architecture."
order: 5
title: "Backend Refactor — Tái cấu trúc code backend giữ nguyên hành vi (recipe on-demand)"
runsIn: execute
invoke: per-request
sharedAssets: templates/architecture
---

# Backend Refactor — Tái cấu trúc code backend giữ nguyên hành vi (recipe on-demand)

Recipe hướng dẫn agent **refactor mã nguồn BACKEND** (Java/Spring, Python) — cải thiện cấu trúc bên
trong (đọc-hiểu, tái dùng, giảm trùng lặp, giảm phức tạp) **mà không đổi hành vi nghiệp vụ quan sát
được**. Đây là **docs-only recipe** — hướng dẫn cách agent làm việc, không phải công cụ codegen hay
lint dựng sẵn. Không phụ thuộc skill nào khác; gọi độc lập trên project đã có mã nguồn (đã hoặc
chưa chạy `backend-init`/`backend-implement`).

Định nghĩa refactor ở skill này: các move quen thuộc — extract method/class, gom trùng lặp về
shared/util **đúng tầng**, thay điều kiện phức tạp bằng guard clause/polymorphism, tách god class,
introduce parameter object, đảo phụ thuộc qua port — mỗi move **giữ nguyên hành vi**. Áp design
pattern chỉ khi gỡ được **phức tạp thật**, không phải để "cho đẹp".

**KHÁC biệt quan trọng — ranh giới với `backend-migrate-architecture`:** skill này không đổi *kiểu*
kiến trúc (Onion ↔ Hexagonal ↔ CQRS ↔ layered). Đổi kiểu kiến trúc là việc của
`backend-migrate-architecture`. Ở đây mọi move phải **tôn trọng kiểu kiến trúc đã chốt** và
Dependency Rule của nó — refactor *trong* ranh giới, không dời ranh giới.

## Ranh giới an toàn (CLAUDE.md)
- **Giữ hành vi (bất biến cốt lõi).** Refactor không đổi nghiệp vụ: cùng input → cùng output +
  side-effect quan sát được. Cần đổi hành vi (sửa bug, đổi quy tắc) → đó là bước RIÊNG, tách khỏi
  refactor: sửa bug theo oracle đỏ gọi `backend-fix`, thêm/đổi nghiệp vụ gọi `backend-implement`; không trộn
  "dọn code" với "đổi logic" trong một bước.
- **Baseline phải XANH.** Không refactor trên nền gãy: build/test/lint hiện trạng đỏ → DỪNG, báo,
  đề xuất sửa/ổn định trước. Vùng đụng thiếu test → viết characterization test khoá hành vi TRƯỚC.
- **Tôn trọng boundary.** Bám kiến trúc đã chốt (`project-knowledge/architecture.md` + blueprint
  `architecture/<stack>-<kiểu>.template.md`) và Dependency Rule ([architecture/ARD.md](architecture/ARD.md)
  mục 1, 7). Không đổi kiểu kiến trúc — đó là `backend-migrate-architecture`.
- **Bám code-convention, không áp gu lạ.** Đặt tên/tổ chức theo `code-convention` của project;
  convention của project thắng sở thích cá nhân.
- **Không tự mở rộng phạm vi.** Chỉ refactor đúng vùng người dùng nêu; thấy vùng khác cần dọn →
  đề xuất, không tự lan.
- **Không push thẳng main.** Mỗi bước refactor = 1 commit; con người **duyệt diff** trước merge/push
  (protected branch: mỗi commit).
- **Ngôn ngữ (bắt buộc):** mọi đầu ra hướng người dùng — bảng move, đề xuất pattern, báo cáo, commit
  message — viết **tiếng Việt CÓ DẤU** (UTF-8).
- **Ngôn ngữ đo được:** báo cáo bằng thứ đếm được (số move, `file:line`, kết quả build/test THẬT).
  Không dùng "đảm bảo / loại bỏ / chặn triệt để / không còn nợ kỹ thuật". LUÔN nêu **residual risk**;
  characterization test chỉ khoá hành vi *quan sát được qua điểm vào*, có thể sót đường đi chưa nghĩ
  tới. Dùng `[giả định]` khi suy đoán ý định code cũ mà không xác minh được.

## Quy trình (trung tính stack) — cổng behavior-preserving

### 0. Nạp context — trước khi động code
- **Chốt scope refactor:** file/class/module/thư mục nào? Đọc code THẬT trong scope, không đoán.
- Đọc `project-knowledge/` (`architecture.md` = **kiến trúc đã chốt**, `source-structure.md`,
  `code-convention.md`, `stack-profile`/`tech-stack`) + blueprint `architecture/<stack>-<kiểu>.template.md`
  + [architecture/ARD.md](architecture/ARD.md) để biết kiểu kiến trúc, ranh giới tầng, quy ước đặt tên.
- Có `project-knowledge/structure.json` thì đọc: đó là cây thư mục đã chốt, nguồn sự thật về vị
  trí file. Node chưa khai trong cây → tra [architecture/ARD.md](architecture/ARD.md) mục 9 trước khi tạo package mới.
- **Dò stack + lệnh THẬT** từ project (`pom.xml`/`build.gradle`/`pyproject.toml`/`requirements.txt`):
  Java/Spring hay Python; lệnh build/test/lint (vd `mvn verify`, `./gradlew build`, `pytest`, `ruff`);
  có ArchUnit/import-linter không.
- Thiếu scope rõ hoặc thiếu `project-knowledge` → BÁO (fail-loud), hỏi người dùng, không tự bịa.

### 1. Baseline XANH — CỔNG G1
Chạy build + test + lint hiện trạng, ghi lệnh + kết quả THẬT — đây là mốc so hồi quy.
- Baseline **đỏ** → DỪNG; không refactor trên nền gãy (báo + đề xuất ổn định trước).
- Khi được gọi từ vòng task của `plan-execution`, mỗi bước chỉ `compile` cộng `test hẹp` cộng `test kiến trúc`; baseline và full suite thuộc bước đầu và bước cuối của nhánh, không lặp lại ở mỗi bước.
- Vùng sẽ đụng **thiếu test** → sinh **characterization test khoá hành vi hiện tại TRƯỚC khi động
  code** (gọi qua điểm vào công khai, chốt output/side-effect quan sát được); xác nhận test mới XANH
  **trên code CŨ**. Trỏ `backend-testing` để viết test. Chi tiết cổng: [references/refactor-workflow.md](references/refactor-workflow.md).

### 2. Nhận diện target refactor
Đọc soát vùng trong scope, liệt kê các "code smell" theo danh mục và chọn move tương ứng — dấu hiệu,
rủi ro, cách giữ hành vi ở [references/refactor-catalog.md](references/refactor-catalog.md): trùng lặp
(gom về shared/util **đúng tầng**: `shared` không nghiệp vụ, chứa gì và quy ước util tĩnh theo
[shared-module.md](architecture/cross-cutting/shared-module.md); module `shared` mới là nhãn N4 của `ARD.md` mục 9, không tự tạo, hỏi
người chốt), method/class quá dài (extract method/class), điều kiện phức tạp
(guard clause / thay if-else theo type bằng polymorphism), god class (tách theo trách nhiệm),
tham số dài (introduce parameter object), magic value (đặt hằng/VO), feature envy (dời method về nơi
giữ dữ liệu)… Ưu tiên move gỡ được nhiều phức tạp/trùng lặp nhất với ít rủi ro nhất.

### 3. Áp từng bước nhỏ — GIỮ hành vi, XANH sau mỗi bước — CỔNG G2
- Mỗi bước là **một** loại thay đổi, phạm vi nhỏ, dễ đọc diff.
- **Dời/đổi tên/tách trước; đổi hành vi là bước TÁCH RIÊNG.** Trong một bước refactor không vừa dời
  vừa sửa logic — nếu phát hiện bug lúc dọn, GHI LẠI và xử ở bước riêng (chưa có oracle; chạy
  `workflow-bugfix` để tái hiện rồi `backend-fix`).
- Sau **mỗi** bước: build ✓ + test (gồm characterization) ✓ + lint ✓. Đỏ → sửa hoặc revert **bước
  đó**, không đi tiếp. 1 bước = 1 commit.

### 4. Design pattern khi cần — HỎI trước khi áp pattern lớn — CỔNG G3
- Chỉ cân nhắc pattern khi có **áp lực thiết kế cụ thể** (behavior variation, tạo object phức tạp,
  ranh giới không tương thích, workflow nhiều bước) mà move đơn giản (rename/extract) không gỡ được.
- Đối chiếu [references/design-patterns.md](references/design-patterns.md): khi nào áp / khi nào
  không, và chống lạm dụng. **HỎI người dùng duyệt TRƯỚC khi áp bất kỳ pattern lớn nào** (thêm nhiều
  class/interface, đổi cách cộng tác). Không có áp lực rõ → chọn refactor đơn giản hơn và DỪNG.
- Sau khi áp: báo cáo pattern đã dùng + LÝ DO + move nào đơn giản đã bị bác — vẫn qua cổng bước 3.

### 5. Verify + con người duyệt — CỔNG G4
- Chạy lại FULL build + test + lint, SO với baseline bước 1 (số pass/fail, lệnh THẬT). Có fail →
  DỪNG, phân tích, sửa; không tuyên bố hoàn tất khi suite chưa xanh.
- Có ArchUnit/import-linter → chạy để chứng minh boundary vẫn nguyên (refactor không rò tầng).
- Có `project-knowledge/structure.json` và `tools/structure-tool.mjs`: chạy `node tools/structure-tool.mjs check-placement project-knowledge/structure.json --root . --since <base>`
  cùng test kiến trúc ở bullet trên (`<base>` là `git rev-parse HEAD` lấy ngay trước đợt refactor, ghi vào `agent_result`; không lấy được thì bỏ `--since` để quét toàn cây và ghi lỗi có sẵn ngoài file đã đổi vào `remaining_risks`). Exit 0 → xanh; exit 1 là vi phạm,
  sửa code rồi chạy lại; exit 2 là lệnh hoặc đối số sai (thiếu thư mục nguồn, ref sai), sửa lệnh rồi chạy lại. Refactor không được đẩy `check-placement` từ xanh sang đỏ so với trước khi refactor. Thiếu
  `structure.json` → `not_run` + `reason: no_structure_json`; thiếu tool → `not_run` + `reason: no_tool`; ghi vào
  `remaining_risks`, không tính là `blocked`.
- So sánh với characterization test: hành vi quan sát được không đổi.
- Con người **duyệt diff** trước merge/push (protected branch: mỗi commit). Nêu residual risk + phần chưa soát.

## Bảng gate
| # | Gate | Bước | Đỏ thì |
|---|------|------|--------|
| G1 | Baseline build/test/lint XANH; vùng thiếu test có characterization khoá hành vi | 1 | DỪNG, không refactor trên nền gãy / chưa có lưới an toàn |
| G2 | Mỗi bước giữ hành vi + build/test/lint XANH; dời tách trước, đổi hành vi tách riêng | 3 | Sửa/revert bước đó, không đi tiếp |
| G3 | Pattern chỉ khi gỡ phức tạp thật; HỎI duyệt trước pattern lớn; báo cáo pattern + lý do | 4 | Bỏ pattern, chọn move đơn giản hơn |
| G4 | Hồi quy so baseline + boundary check (ArchUnit/import-linter + `check-placement`) XANH; con người duyệt diff | 5 | Không tuyên bố hoàn tất |
| G5 | 1 bước = 1 commit, duyệt diff trước merge/push, không push main; giữ boundary/kiểu kiến trúc | Xuyên suốt | — |

## Dấu hiệu đang tự biện minh

| Suy nghĩ | Thực tế |
|---|---|
| "Test đang đỏ sẵn, refactor luôn rồi tính" | Gate G1: baseline build/test/lint phải xanh, vùng thiếu test có characterization; chưa có thì DỪNG. |
| "Gộp luôn một bước sửa bug nhỏ" | Gate G2: mỗi bước giữ hành vi; dời, tách trước, đổi hành vi tách riêng. |
| "Làm một mạch xong rồi chạy test một lần" | Gate G2: build/test/lint xanh sau mỗi bước; bước đỏ thì sửa hoặc revert, không đi tiếp. |
| "Áp pattern này cho gọn, khỏi hỏi" | Gate G3: pattern chỉ khi gỡ phức tạp thật và hỏi duyệt trước pattern lớn; nếu không thì chọn move đơn giản hơn. |
| "Test xanh rồi, khỏi đối chiếu boundary" | Gate G4: hồi quy so baseline và boundary check xanh, con người duyệt diff, rồi mới tuyên bố hoàn tất. |

## Sau khi xong
Tóm tắt: các move đã áp (+ `file:line`), pattern đã dùng (nếu có) kèm lý do, kết quả build/test/lint
so baseline (số THẬT), phần **chưa soát + residual risk**. Refactor giữ hành vi — đổi hành vi có oracle
đỏ, route `backend-fix`; thêm/đổi nghiệp vụ, route `backend-implement`; cần đổi *kiểu* kiến trúc, route
`backend-migrate-architecture`; cần
thêm/sửa test, route `backend-testing`. Gặp ràng buộc mâu thuẫn (stack ngoài Java/Python chưa có
dấu hiệu trong references, hoặc không lập được baseline xanh), DỪNG và BÁO thay vì tự đi chệch.
