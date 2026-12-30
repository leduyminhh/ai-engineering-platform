<!-- artifact-template
type: design
version: 1
validator: scripts/check-request.mjs
sources: docs/requests/2026-10-20-superpowers-docs-standard/design.md §4.2; docs/requests/2026-10-23-workflow-self-sufficient/design.md (R7)
Bỏ khối này khi chép template ra dùng.
-->

# Thiết kế: <tên>
- Ngày: <yyyy-mm-dd>
- Trạng thái: <draft | approved | in-progress | merged | abandoned> — <ghi chú, vd hash merge>
- Requirement: <link requirement.md, hoặc "không có">
## Vấn đề và lý do
<...>
## Quyết định đã chốt
<...>
## Tiêu chí chấp nhận
<chỉ khi không có requirement.md; cùng định dạng AC như requirement.md, kể cả khối `calc:` cho kết quả số>
## Thiết kế
<...>
## Bảng part
<tuỳ chọn, bỏ mục này nếu request không chia part; mỗi part có parts/<nn>-<part-slug>/plan.md; Phụ thuộc = danh sách part hoặc —; Song song = nhãn nhóm hoặc —; Trạng thái ∈ chưa làm | đang làm | merged <hash> | bỏ; hai cột tuỳ chọn Repo (đường dẫn repo của part từ gốc repo chứa design.md, mặc định .) và Chạy (session | subagent | inline); đặt sau bốn cột đầu vì check-request.mjs đọc bốn cột đầu theo vị trí; dạng đủ cột: `| Part | Phụ thuộc | Song song | Trạng thái | Repo | Chạy |` với dòng `| 01-<part-slug> | — | — | chưa làm | . | — |`; bỏ hai cột này khi mọi part ở một repo và cách chạy hỏi ở thẻ Cách thực thi>
| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-<part-slug> | — | — | chưa làm |
## Ảnh hưởng spec
<chọn một trong hai dạng, bỏ dạng không dùng; hành động ∈ thêm|đổi|bỏ; mỗi mã thêm hoặc đổi có một dòng `>` ghi câu chữ quy tắc, không mở đầu bằng `-` hay `*`>
- <năng-lực>: thêm R<n>, đổi R<m>, bỏ R<k>
  > <năng-lực>/R<n> (thêm|đổi): <câu chữ quy tắc>
Không ảnh hưởng: <lý do>
## Ngoài phạm vi và anti-goal
<...>
## Ràng buộc
<...>
## Không đổi (bugfix)
<chỉ với bugfix: hành vi phải giữ nguyên; bỏ mục này nếu không phải bugfix>
## Kiểm thử
<AC nào được kiểm ở tầng nào>
## Kiểm chứng
<điền khi kết thúc nhánh, bỏ mục này nếu chưa tới đó: kết luận đạt hoặc đạt có điều kiện, bảng AC → code → test, phần không kiểm được (`branch-finish/references/verification.md`)>
## Để builder quyết
<...>
## Rủi ro và câu hỏi mở
<...>
## Minor còn mở
<tuỳ chọn, bỏ mục này khi đã phân loại hết; chỉ chứa minor chưa phân loại, mỗi dòng là một `minor (deferred)` của ledger (`ledger.mjs <plan.md> --minors`), giữ `— task <n>`, thêm `(đã sửa <hash>)` nếu đã sửa ở vòng review cuối>
## Minor đã phân loại (<yyyy-mm-dd>)
<tuỳ chọn, cùng ngày với lúc phân loại; mỗi dòng `- <mô tả> — task <n> — <kết quả>`, kết quả ∈ `sửa ngay (đã sửa <hash>)` | `gộp follow-up F<n> (<tên nhóm>)` | `bỏ: <lý do>` (quy trình ở `plan-execution/references/minor-triage.md`)>
