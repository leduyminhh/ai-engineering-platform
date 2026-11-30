# Thiết kế: project có mã nhưng không có thư mục UI dùng chung vẫn có ui-inventory.md
- Ngày: 2026-11-30
- Trạng thái: merged 75e49eca
- Requirement: không có
## Vấn đề và lý do
Request `2026-11-30-fe-ui-inventory` (AC1.7, cách hiểu B) cho chế độ khung rỗng chỉ với project mới. Project có mã mà không có thư mục UI dùng chung (component để trong từng feature, Next.js `app/` không có `components`) chỉ nhận câu "hỏi đường dẫn": không có đường dẫn nào để đưa, nên skill `frontend-ui-inventory` không ghi được file, còn `frontend-implement`, `frontend-refactor`, `frontend-data-integration` dừng khi thiếu file. Task FE của project đó bị chặn. Final review lần 2 của request đó gọi đây là `major` ngoài AC; người dùng chọn hướng "cho trả lời 'không có' rồi ghi khung rỗng qua cổng ⏸" ở G3 (2026-11-30).
## Quyết định đã chốt
- Bước 2 của skill: ngoài việc hỏi đường dẫn, thêm lựa chọn "project không có thư mục UI dùng chung". Chọn "không có" và file chưa có thì ghi khung rỗng, nhưng **qua cổng ⏸** (khác ca project mới, không qua cổng), vì đây là quyết định của người dùng về project có mã.
- Chọn "không có" nhưng file đã có thì giữ nguyên file và dừng (không ghi đè).
- `Lib nền` của khung rỗng lấy theo bước 1 (`chưa có` khi trống); bỏ chỗ ghi cứng `chưa có` ở nhánh project mới và đổi "để trống" ở bước 1 thành `chưa có`, cùng một quy tắc cho cả hai nhánh.
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given `frontend-ui-inventory/SKILL.md` bước 2 When đọc Then ca "mọi ca khác" hỏi đường dẫn kèm lựa chọn "không có thư mục UI dùng chung"; chọn "không có" và `ui-inventory.md` chưa có thì soạn khung rỗng, trình ở cổng ⏸ và chỉ ghi sau khi người dùng đồng ý; không đồng ý thì không ghi.
- [ ] **AC1.2** — Given cùng bước 2 When file `ui-inventory.md` đã có và người dùng chọn "không có" Then skill giữ nguyên file và dừng.
- [ ] **AC1.3** — Given bước 1 và bước 2 When đọc Then `Lib nền` là `chưa có` khi không có `package.json` hoặc không có package UI, và nhánh khung rỗng dùng `Lib nền` của bước 1 (không còn "để trống" hay ghi cứng riêng).
- [ ] **AC1.4** — Given nhánh project mới (AC1.7 của request cũ) When đọc Then vẫn không qua cổng ⏸ và điều kiện "project mới" không đổi.
- [ ] **AC2.1** — Given `docs/specs/workflows/spec.md` Then R31 nêu ca "không có thư mục UI dùng chung" (cổng ⏸, không ghi đè file có sẵn) và bảng lịch sử có thêm hàng cho request này (R31, đổi).
- [ ] **AC3.1** — Given test pin `57-fe-ui-inventory` When chạy Then đỏ nếu bước 2 của skill thiếu lựa chọn "không có" hoặc thiếu việc đi qua cổng ⏸ cho ca này; không ghim văn xuôi khác.
- [ ] **AC4.1** — Given thay đổi nội dung chiếu Then `plugins/frontend/.manifest.json` 1.18.1 → 1.18.2, `node cli/lib/versions.mjs --lock` đã chạy sau `npm run build`, và `validate --build` cùng các suite liên quan exit 0.
## Thiết kế
Chỉ sửa tài liệu của skill, spec và một test pin; không đổi code CLI, hook hay script.
1. `SKILL.md` bước 1 (`Lib nền`) và bước 2 (nhánh "mọi ca khác", nhánh project mới).
2. Spec R31: thêm ca và nguồn request này; thêm hàng lịch sử.
3. Pin 57: thêm một `ok` kiểm bước 2 có chuỗi "không có thư mục UI dùng chung" và nhắc cổng ⏸ trong cùng đoạn.
4. Bump frontend 1.18.2; `npm run build`, `node cli/lib/versions.mjs --lock`.
## Ảnh hưởng spec
- workflows: đổi R31
## Ngoài phạm vi và anti-goal
- Không đổi `frontend-implement`, `frontend-refactor`, `frontend-data-integration` (vẫn dừng khi thiếu file; khung rỗng đã tồn tại thì không thiếu).
- Không sửa parser `result-check.mjs`, `_cowork.json`, `description` của skill hay các minor khác của request cũ (làm riêng).
- Không push, không merge vào master.
## Ràng buộc
Tiếng Việt có dấu, UTF-8 không BOM, LF; pin chỉ ghim chuỗi điều kiện.
## Kiểm thử
AC1.1–AC1.4, AC2.1: đọc diff ở review; AC3.1: pin (đỏ trước khi sửa skill, xanh sau); AC4.1: `validate --build` và suite liên quan.
## Để builder quyết
Câu chữ chính xác của bước 2, miễn đúng AC1.1–AC1.4.
## Rủi ro và câu hỏi mở
[Inference] Người dùng có thể chọn "không có" khi thư mục UI thật sự tồn tại nhưng ở chỗ lạ; khung rỗng khi đó làm agent dựng component mới thay vì dùng lại. Giảm thiểu: skill hỏi đường dẫn trước và nêu "không có" như lựa chọn thứ hai; quét lại sau khi có thư mục vẫn đi qua cổng ⏸ và giữ `## Ghi chú của team`.
