# Brief: Làm giàu plugin backend, frontend, engineering theo 16 khoảng thiếu
- Ngày: 2026-12-30
- Trạng thái: approved

## Vấn đề và loại việc
Đợt so sánh với 15 repo skill ([report.md](report.md)) tìm được 44 khoảng thiếu. Brief này nhận 16 mục đáng làm trước (B1–B4, F1–F6, E1–E6 trong report) thành **một request, ba part**: backend, frontend, engineering.

Đây là feature về nội dung skill: viết thêm quy tắc vào `references/`, template và vài dòng ở skill có sẵn. Điểm đặc biệt: nội dung chiếu sang 4 provider, nên mỗi plugin đổi thì bump `.manifest.json` một lần, build và khoá version; các trần floor, cỡ skill, description và ngưỡng routing đều có test canh.

## Vì sao bây giờ và thành công trông thế nào
Vì sao bây giờ: người dùng yêu cầu đánh giá và làm giàu ba plugin. Chưa có sự cố ghi nhận nào ở skill backend hay frontend thúc đẩy việc này; các cụm sự cố ở `evolution/clusters.md` chủ yếu thuộc `plan-execution` và hook.

Thành công khi:
- Cả 16 mục có nội dung trong đúng skill nêu ở report, hoặc có lý do bỏ ghi trong design.
- Mỗi mục có một pin hoặc contract test giữ quy tắc chính, đỏ trước khi viết nội dung.
- Mẫu code và khẳng định về framework có link tài liệu chính thức kèm version, hoặc gắn `[Unverified]`.
- Ở cuối request: tổng description ≤ 18.500, floor ≤ 48.000, routing positive ≥ 90% và negative ≥ 95%, không ngoại lệ cỡ skill nào tăng, `npm test` xanh.
- Bugfix, performance và security-review có bước khai ảnh hưởng spec sống (E5); design nêu câu chữ của quy tắc spec mới hoặc đổi (E6).

Người duyệt: chủ repo duyệt design, plan và diff.

## Goal, non-goal, anti-goal
- **Goal:** 16 mục B1–B4, F1–F6, E1–E6, chia ba part, mỗi part gọn trong plugin của nó trừ phần chung nêu ở "Quyết định của agent".
- **Non-goal:**
  - 28 mục còn lại trong report, kể cả hai mục spec rẻ (đọc `docs/specs` trước khi hỏi, gom follow-up).
  - Skill mới, agent mới, plugin Rust, Next.js, NestJS.
  - Đo hiệu quả bằng eval thật (đang tạm dừng vì chưa có xác thực).
- **Anti-goal:**
  - Chép câu chữ từ repo ngoài, nhất là `trailofbits` (CC BY-SA 4.0).
  - Nới trần description, floor, cỡ skill hoặc hạ ngưỡng routing.
  - Thêm cổng duyệt, thêm subagent, hoặc làm quy trình nặng hơn. E5 và E6 mỗi mục chỉ thêm khoảng một dòng khai báo.
  - Thêm runtime dependency.

## Hiện trạng và tham khảo đã thấy
- Kiểm kê, dẫn chứng `file:dòng` và nguồn ngoài của từng mục: [report.md](report.md).
- Ràng buộc đo được: description 18.498/18.500, routing 233/258 (90%) và 178/187 (95%), floor 45.270/48.000 (`docs/requests/2026-12-30-eval-after-report/report.md`). References không tính vào floor.
- `frontend-code-review/SKILL.md` đã chạm trần cỡ được khoá (12.946), nên F1, F5, F6 chỉ sửa `references/` của nó.
- `java-clean.template.md` đang đúng 400/400 dòng theo pin (`docs/requests/2026-12-30-backend-enrich/design.md`), nên part backend tránh thêm dòng vào template đó.
- E5: `core/skills/branch-finish/SKILL.md` cho ba workflow sửa lỗi chỉ làm bước 6. E6: `check-request.mjs:641` bỏ qua hành động `thêm`.
- Chưa xem: tài liệu chính thức của các framework cho từng mục; phần lớn `references/` của `engineering-quality-gate`.

## Hướng đã cân nhắc
- **A. 16 mục, một request ba part (người dùng chọn).** Phủ đủ ba plugin, một design và một lần duyệt cuối. Đánh đổi: 10 mục backend và frontend chưa có sự cố thật làm căn cứ.
- **B. Engineering trước (loại).** Căn cứ chắc hơn vì chạm mọi lần debug và sửa bug, nhưng backend và frontend phải chờ lỗi thật từ project.
- **C. Làm đủ 44 mục (loại).** Tốn nhất, nhiều mục giá trị thấp, dễ làm phình reference.

## Quyết định của agent
- Ba part: `01-backend` (B1–B4), `02-frontend` (F1–F6), `03-engineering` (E1–E6). Ba part gần như không chung file nên chạy song song được; file chung là các lock và tài liệu kiểm kê, cập nhật sau khi gộp.
- "Chỉ references" hiểu là không thêm skill và không sửa description. Các chỗ phải sửa ngoài `references/` của skill:
  - B1 sửa `templates/architecture/cross-cutting/exceptions-i18n.md`; F2 và F4 sửa file trong `templates/architecture/` của frontend.
  - E1 và E3 thêm dòng trỏ trong `workflows/`; E2 sửa vài dòng thân `engineering-debugging/SKILL.md`.
  - E5 sửa `core/skills/branch-finish` và bước commit của ba workflow sửa lỗi; E6 sửa mục "Ảnh hưởng spec" của `design.template.md`.
- Part `03-engineering` là part duy nhất được sửa `core/` và `workflows/`.
- E5 không tạo file, commit hay cổng mới, vì thư mục `-fix-` của bugfix chỉ chứa `evol.jsonl`. Thẻ duyệt diff thêm một dòng `Ảnh hưởng spec: <năng-lực> R<n>` hoặc `Không ảnh hưởng: <lý do>`; có ảnh hưởng thì sửa thẳng `docs/specs/<năng-lực>/spec.md` trong commit sửa lỗi, như bản vá `efc29ab4` đã làm.
- B1 cần cả quy tắc lẫn mẫu handler ngắn cho Java và Python. `exceptions-i18n.md` đang 148/150 dòng theo pin, nên file đó chỉ giữ quy tắc (gọn chữ cũ nếu cần), mẫu mã đặt ở `references/` của `backend-implement`. Không nới pin.
- Request chỉ sửa nội dung và tài liệu, có thể thêm một chỗ nhỏ trong script. Task dùng kind `DOCS` hoặc `TOOLING`, không gọi agent code backend/frontend và không cần runbook kiểm tay.
- `phạm-vi: code-be` theo tiền lệ các request công cụ của repo này, vì tập đóng không có giá trị riêng cho nội dung skill.
- E6 chỉ thêm câu chữ vào mục "Ảnh hưởng spec"; việc cảnh báo trùng số `R<n>` giữa hai request để design quyết, làm nếu gọn.
- Kiểm thử mặc định TDD bằng pin/contract, hỏi lại ở lúc duyệt design như quy định.
- Khi một mục tra tài liệu chính thức thấy khác repo ngoài thì theo tài liệu chính thức; mục không còn đúng thì bỏ và ghi lý do.
- Slug giữ `plugin-enrich-research` để report, brief, design và plan nằm chung một thư mục.

## Phần đoán
- [giả định] Mục tiêu của người dùng là làm sâu ba plugin sẵn có, không thêm quy trình. Người dùng chưa trả lời câu hỏi "việc gì hay phải sửa lại agent".
- [giả định] 16 mục vừa trong một request: 11 mục cỡ S và 5 mục cỡ M.
- [giả định] Thêm nội dung vào `references/` không đổi điểm routing, vì điểm chỉ chấm trên description.
- [giả định] Các mục cỡ S sẽ được đọc đúng lúc nhờ dòng trỏ sẵn có trong SKILL.md; chưa đo được khi eval còn dừng.

## Định tuyến
loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: 16 quy tắc mới nằm trong skill backend, frontend, engineering và core có sẵn, có test giữ, mọi trần hiện tại không đổi
rủi-ro: nội dung mới làm phình reference hoặc sai so với tài liệu chính thức; sửa branch-finish và template ảnh hưởng mọi workflow
ứng-viên-route: [workflow-feature, engineering-spec-writing]
route-đã-duyệt: workflow-feature
