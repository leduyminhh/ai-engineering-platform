# Requirement: chốt ngữ nghĩa chuẩn hoá chuỗi đầu vào khi viết AC
## Yêu cầu gốc
Quy trình làm rõ và viết spec PHẢI buộc người viết chốt ngữ nghĩa chuẩn hoá của trường chuỗi ở biên (cắt khoảng trắng; rỗng, thiếu khoá, `null`; đơn vị đếm độ dài; hoa/thường) trước khi AC được duyệt, thay vì để người thi hành tự chọn.
## Bối cảnh
Brief đã duyệt: `docs/requests/2026-11-12-ac-input-normalization/brief.md` (hướng A: thêm nhóm thứ 6 vào "Rà ca biên"). Thiết kế: `design.md` cùng thư mục. Chỉ phía viết AC; phía thi hành và review, cảnh báo máy mới ở `check-request.mjs`, chuẩn hoá Unicode nằm ngoài phạm vi.
## Ràng buộc
- Không đổi `description` của skill nào, không nâng `test/routing/rank1.lock.json`.
- Không thêm câu thứ 5 vào thẻ hỏi đầu của `brainstorming`.
- Tài liệu commit không chứa tên request hay đường dẫn máy của project nguồn.
## Tiêu chí chấp nhận
- [ ] **AC1.1** — Given `core/skills/brainstorming/references/clarify-core.md` When đọc mục "Rà ca biên" Then có đúng 6 nhóm cố định, nhóm thứ 6 tên "chuẩn hoá chuỗi đầu vào" nêu đủ bốn ca con: cắt khoảng trắng, rỗng/thiếu khoá/`null`, đơn vị đếm độ dài, hoa/thường; kiểm: pin test `test/content/38-scope-discipline.pin.mjs` đỏ khi thiếu một nhóm hoặc một ca con.
- [ ] **AC1.2** — Given yêu cầu chạm trường chuỗi do bên ngoài nhập (API, form, import file, CLI) được tạo, sửa, so sánh, tìm hoặc dùng làm khoá duy nhất, nhưng không chạm số/tiền/thời gian/bộ đếm/giới hạn When đọc câu mở của mục "Rà ca biên" Then điều kiện kích hoạt bao trùm trường hợp đó; câu "danh sách cố định, không mở rộng theo domain" được thay bằng cố định, thêm nhóm chỉ khi có bằng chứng xuyên nhiều domain.
- [ ] **AC1.3** — Given nhóm chuẩn hoá chuỗi áp dụng When đọc mục Then bốn ca con đi vào một câu của thẻ hỏi đầu, không thêm câu thứ 5, và ba nhánh code đã trả lời / code chưa trả lời / không có code của mục áp nguyên cho nhóm này.
- [ ] **AC2.1** — Given `plugins/engineering/skills/engineering-spec-writing/references/elicitation.md` When đọc nhóm 4 Then có một dòng nhắc bốn ca chuẩn hoá chuỗi và trỏ mục "Rà ca biên" của `clarify-core.md`.
- [ ] **AC2.2** — Given `plugins/engineering/skills/engineering-spec-writing/references/checklist.md` When đọc mục "Chất lượng nội dung" Then có mục chặn: AC cho trường chuỗi ở biên phải chốt từng ca con áp dụng, ca không áp dụng ghi `N/A` kèm lý do, AC còn bỏ trống thì spec chưa xong.
- [ ] **AC2.3** — Given `core/skills/artifact-templates/references/requirement.template.md` When đọc mục "Tiêu chí chấp nhận" Then có dòng hướng dẫn AC cho trường chuỗi ở biên kèm một ví dụ.
- [ ] **AC3.1** — Given pin test `38-scope-discipline.pin.mjs`, spec sống `docs/specs/workflows/spec.md` R17 và grader `evals/core/brainstorm-reads-code-first/graders/edge-cases-with-defaults.md` When đọc Then cả ba ghi "6 nhóm" và nêu nhóm chuẩn hoá chuỗi (R17 kèm điều kiện kích hoạt mới và dòng Nguồn của request này); bảng lịch sử đổi spec có hàng `workflows/R17 | đổi`.
- [ ] **AC4.1** — Given nhánh đã xong When chạy `npm run build`, `node cli/lib/versions.mjs --lock`, `npm test` Then `core/.manifest.json` và `plugins/engineering/.manifest.json` đã bump, lock khớp build, `npm test` xanh (ca `P4e AC1.3` đỏ sẵn do `aip-gate.json` của máy, nếu còn đỏ thì báo riêng); `node scripts/routing-score.mjs` không tụt dưới `test/routing/rank1.lock.json`.
- [ ] **AC4.2** — Given mọi file thêm hoặc sửa bởi request này When tìm tên request hay đường dẫn máy của project nguồn Then không có.
