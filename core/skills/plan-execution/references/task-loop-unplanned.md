# Việc phát sinh ngoài plan

Một phần của vòng task ([task-loop.md](task-loop.md)); đọc khi đang chạy mà phải sửa code không task nào phủ.

## Việc phát sinh ngoài plan

Đang chạy request mà phải sửa code không task nào phủ (gồm phía gọi API như frontend), và không thuộc trường hợp mở rộng
`**Files:**` cho file cùng phía trong cùng repo (mục "Nhận review" của `task-loop-review.md`): thêm `### Task <n>` có
`**Kind:**` và `**Files:**` (đủ trường như mẫu task của plan) vào `plan.md`, rồi chạy vòng task theo cách chạy hiện hành.
Không sửa ngoài vòng task và không giao `general-purpose` cho việc đó; người làm vẫn theo [kinds.md](kinds.md).
Task mới thuộc phía (backend hay frontend) chưa có giá trị Kiểm thử và ledger thiếu `Ruling: kiểm thử` cho phía đó thì hỏi trước khi giao, theo mục "Câu Kiểm thử theo phía" của `ask-user.md`.

Xét theo thứ tự, dừng ở dòng đầu khớp:

- `design.md` hay `requirement.md` ghi `không sửa` mà thực tế phải sửa: giả định đã duyệt bị bác (loại dừng 6), hỏi người dùng.
- Thêm hay đổi hành vi ngoài AC: không thêm task, đi thẻ G3 theo `task-loop-review.md`.
- Ở repo khác chưa có part: thuộc loại dừng "tác động ngoài repo", hỏi người dùng một lần trước khi thêm part hay tạo nhánh ở repo đó.
- Còn lại (cùng repo hoặc repo đã có part), khi việc đó nằm trong AC đã duyệt, hoặc cần để phía gọi giữ hành vi khi thay đổi
  contract đó đã có trong AC hay design đã duyệt: thêm task, ghi `Ruling:`, không hỏi. Câu Kiểm thử ở trên vẫn áp dụng.

Trong part, worker hay phiên part không tự thêm task: trả `blocked` kèm `questions[]`; phiên gốc ghi task vào plan của part
giữ repo và phía đó rồi giao lại. Repo đã có part mà không part chưa `merged` nào giữ phía đó: phiên gốc thêm part mới cho
repo đó vào `## Bảng part` kèm `parts/<nn>-<part-slug>/plan.md`, khai Phụ thuộc vào part làm phát sinh việc, ghi `Ruling:`.

Không có `plan.md` (cỡ "thay đổi nhỏ"): ghi task dưới `## Task phát sinh` ở cuối `requirement.md`, `<n>` là số kế sau task id
lớn nhất đang có (tính cả task id ở mục "Cỡ thay đổi nhỏ" của `startup-details.md` và các task đã thêm), ghi rõ `**TDD:**`
theo dòng `Kiểm thử:` và Kind (dòng của phía task: `Kiểm thử BE:`, `Kiểm thử FE:`, vắng thì dòng chung), và truyền đường dẫn file `requirement.md` (không phải thư mục request) cho `task-brief.mjs`,
`ledger.mjs`, `review-package.mjs`.
