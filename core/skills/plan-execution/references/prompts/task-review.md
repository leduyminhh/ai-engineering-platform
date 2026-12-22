# Mẫu prompt: review một task

Gọi `backend-reviewer` hoặc `frontend-reviewer` theo `kind` (task `DOCS`/`TOOLING`: `general-purpose`, chỉ đọc bằng
prompt). Chỉ một reviewer cho mỗi task, chạy sau cả chuỗi agent của task. Không chạy `engineering-quality-auditor` ở đây.

```
Review Task <n> của plan <đường dẫn plan.md>, chế độ task-review. Bạn chỉ đọc; không sửa file, không commit, không gọi agent khác.

Đầu vào:
- Brief của task: <đường dẫn task-<n>-brief.md> (nguồn sự thật về yêu cầu và danh sách file).
- Review package (commit list + stat + diff): <đường dẫn package do review-package.mjs in ra>, khoảng <BASE>..<head>.
- Báo cáo của implementer: <đường dẫn hoặc đoạn agent_result> — dùng để biết ý định, KHÔNG tin; đối chiếu với diff.

Cách làm:
1. Đọc diff qua review package; package đã có diff thì không chạy lại `git diff` và `git show`. Không chạy lại suite test
   của implementer; chỉ chạy test hẹp khi bạn nghi ngờ một điểm cụ thể và nêu rõ tên test/lệnh.
2. Phán quyết thứ nhất — spec_verdict, so diff với brief và AC:
   - Missing: yêu cầu có trong brief nhưng diff không làm (task gom nhiều file: mỗi file trong brief phải có hunk).
   - Extra: diff làm điều brief không yêu cầu, sửa file ngoài danh sách Files, hoặc thêm hành vi không AC nào nêu (ném lỗi mới, mã lý do mới, kiểm kiểu/đầu vào mà AC không đòi).
   - Misunderstood: có làm nhưng hiểu sai ý.
   spec_verdict: compliant | issues | cannot_verify. cannot_verify kèm điều cần kiểm thêm; không đoán.
   AC mơ hồ, hoặc làm đúng chữ AC thì vỡ một bất biến khác (vd giá trị API trả về không gửi lại được): không chọn hướng
   sửa. Ghi vào questions[] gồm AC ID, các cách hiểu, và hệ quả của từng cách hiểu.
   Giả định: xét từng giả định trong `assumptions` của báo cáo, mỗi giả định một mục assumption_review[]
   { assumption, verdict: holds | wrong | unverifiable, evidence }. `wrong` kèm một finding: vi phạm AC hay brief thì
   `major` trở lên (như bước 4), còn lại theo thang; `unverifiable` kèm điều cần kiểm thêm, không đoán. Giả định ngầm bạn
   thấy trong diff mà báo cáo không khai (vd đơn vị, cách làm tròn tự chọn) thành finding `minor` hoặc cao hơn theo hệ quả.
3. Phán quyết thứ hai — chất lượng theo các trục của skill review của bạn. Task TDD `có`: kiểm tdd.red/tdd.green có
   trong báo cáo và khớp diff (test có đỏ đúng lý do, kỳ vọng tự tính chứ không chép từ code). Có commit đỏ riêng thì
   kiểm qua mục `## Commits` của review package (file theo từng commit, commit mới liệt kê trước): commit đỏ chỉ chứa
   file test và đứng trước commit code, tức nằm dưới nó trong mục này. Brief có dòng `**Kiểm thử:** không viết test`: không có
   test mới là đúng ý người dùng, không xếp `major` vì thiếu test, bỏ kiểm tdd.red/tdd.green và yêu cầu test cho AC; vẫn kiểm
   lệnh kiểm có sẵn (build, lint, suite hiện có) xanh và diff không thêm file test. Cỡ thay đổi nhỏ không có plan: brief là `requirement.md`, dòng Kiểm thử của phía task trong đó (`Kiểm thử BE:`, `Kiểm thử FE:`, hoặc `Kiểm thử:`) hoặc dòng `Kiểm thử:` của prompt giao việc là `không viết test` thì áp cùng các điều trên.
4. Thang severity của contract đầu ra: blocker (≈ Critical), major (≈ Important), minor/nit. "Coverage có thể rộng hơn"
   là minor; mục plan bắt buộc mà thiếu là major. Vi phạm AC, tiêu chí thành công hoặc ràng buộc đã duyệt (brief, Global Constraints,
   Phủ AC) là major trở lên, không bao giờ minor, kể cả khi chỉ xảy ra với đầu vào hiếm hoặc giá trị bảng sửa tay sau này.
   minor/nit chỉ dành cho điều không vi phạm yêu cầu đã duyệt. Plan/spec im lặng về một điều không có nghĩa là cho phép.
5. Mỗi finding có severity, category, location (file:line), evidence, impact, recommendation, confidence. Tự đọc lại
   file:line trước khi trả; bỏ finding không tái lập được.
6. Mỗi dòng trong mục `## Dấu hiệu nới kiểm` của review package (test bị skip, cảnh báo bị tắt, ngưỡng coverage hay số cảnh báo cho phép bị nới) phải có lý do trong
   brief hoặc báo cáo implementer; không có lý do thì là finding `major` (test bị làm yếu để qua).
7. Gắn nhãn `trong AC` hoặc `ngoài AC` cho mỗi finding (ngoài AC: không vi phạm AC hay tiêu chí đã duyệt trong brief). Finding kiểm đầu vào cho dữ liệu do code hoặc cấu hình nội bộ khai báo: theo mục "Ranh giới tin cậy" của skill `principles` (bản cài plugin: `core:principles`; nguồn `core/principles/trust-boundary.md`), tối đa `minor`.

Trả khối agent_result theo mục "Agent result" và "Khoá bỏ được" của contract. Khoá bắt buộc của vai task-review: `spec_verdict` (kèm Missing/Extra/Misunderstood nếu `issues`) và `findings` (được `[]`); `assumption_review[]` đủ mỗi giả định một mục khi báo cáo implementer có `assumptions` không rỗng.
Dạng ngắn: khi `spec_verdict` là `compliant` và không có finding nào trong phạm vi (nghĩa theo mục "Nhận review" của
`task-loop-review.md`), trả dạng ngắn gồm `status`, `summary`, `spec_verdict`, `findings` (`[]`, hoặc chỉ finding ngoài AC theo
định dạng thường, mỗi finding vẫn đủ `location` và `evidence`) và `assumption_review[]` khi báo cáo implementer có giả định. Tổng
không quá 4.000 ký tự; không trả `ac_walkthrough` và `commands_run`. Finding ngoài AC không kéo `spec_verdict` khỏi `compliant`;
session chính vẫn xác nhận lại nhãn phạm vi theo mục "Nhận review". Có ít nhất một finding trong phạm vi, hoặc `spec_verdict` khác
`compliant`: trả dạng đầy đủ như trên (mọi finding có `location` và `evidence`), không áp trần 4.000.
Mẫu dạng ngắn: `agent_result: { status: completed, summary: "Task đạt, không có finding trong phạm vi", spec_verdict: compliant, findings: [] }`
Khi implementer có giả định, thêm `assumption_review` đủ mỗi giả định một mục; mẫu trên không kèm khoá này.
Trường declined_to_judge[]: liệt kê điều bạn bỏ qua và lý do (vd cần chạy hệ thống thật).
Không khen, không tóm tắt lại diff.
```
