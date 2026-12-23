# Phân loại minor lúc kết thúc nhánh

## Mục lục

- Khi nào
- Ba kết quả
- Định dạng dòng
- Sửa ngay
- Số liệu gốc

## Khi nào

Chạy ở bước 1 của `finish.md` (skill `branch-finish`), sau khi chép mọi `minor (deferred)` bằng `ledger.mjs <plan.md gốc> --minors`
và trước khi commit docs. Mỗi minor nhận đúng một kết quả, ghi vào mục `## Minor đã phân loại (<yyyy-mm-dd>)` của
`design.md`. Mục `## Minor còn mở` chỉ giữ minor chưa phân loại.

## Ba kết quả

Thứ tự thử: `bỏ` → `sửa ngay` → `gộp follow-up`. Mục khớp đầu tiên thắng. Không chắc giữa hai kết quả thì chọn
`gộp follow-up` (không mất thông tin) và ghi chú lý do trong dòng.

| Kết quả | Khi nào | Ghi kèm |
|---|---|---|
| `bỏ: <lý do>` | chỉ đòi thêm ca test hoặc độ phủ mà không nêu đầu vào làm mã sai (đúng mục Testing của `AGENTS.md`); nit không đổi hành vi (tên, thứ tự hiển thị, comment, định dạng); hành vi chủ ý hoặc hướng an toàn đã ghi trong design; dữ liệu runtime trong file git-ignore | Lý do bắt buộc. Không bỏ minor đã nêu đầu vào làm mã sai, dù nhỏ |
| `sửa ngay (đã sửa <hash>)` | lỗi nhỏ thật (docs hoặc mô tả lệch mã, nhãn lệch, comment sai sự thật, test ghim sai); sửa được trong vài dòng; không đổi hành vi hay API; nằm trong file nhánh đã đổi hoặc một file docs được trỏ trực tiếp; không cần quyết định thiết kế | Hash của commit sửa |
| `gộp follow-up F<n> (<tên nhóm>)` | phần còn lại: lỗi thật cần đổi hành vi mã, cần test cho đầu vào cụ thể, chạm file ngoài nhánh, hoặc cần người dùng quyết | Nhóm `F<n>` theo vùng file hoặc chủ đề, tên nhóm đủ để làm một request nhỏ |

## Định dạng dòng

Mỗi dòng trong `## Minor đã phân loại (<yyyy-mm-dd>)`:

`- <mô tả> — task <n> — <kết quả>`

Kết quả là một trong ba dạng ở bảng trên. Giữ nguyên `— task <n>` của dòng đã chép từ ledger. Mục
`## Minor còn mở` có thể giữ dòng chưa phân loại; dòng đã sửa ghi `(đã sửa <hash>)` ở cuối.

## Sửa ngay

- Gom mọi mục `sửa ngay` vào một commit `fix(...)` do agent domain theo `kind` của task làm, trước khi chạy full
  suite ở bước 4 của `finish.md`.
- Tối đa 10 mục mỗi commit. Mục thứ 11 trở đi chuyển thành `gộp follow-up`.
- Hash lấy từ `git log` sau khi commit, rồi ghi vào `(đã sửa <hash>)` của từng mục.
- Commit không đổi hành vi hay API. Việc đổi hành vi thuộc `gộp follow-up`, không thuộc mục này.

## Số liệu gốc

Số đo 78/34/25/19 của phiên dọn backlog 2026-12-08 trên 6 request đã merged (`2026-12-07-request-closure-hygiene`,
`2026-12-07-aip-evolution-loop`, `2026-12-08-baseline-wording`, `2026-12-08-bash-chain-guard`,
`2026-12-08-project-quality-bar-setup`, `2026-12-08-rules-audit-tool`).

Đếm lại bằng `grep -c` trên từng file `design.md` của sáu request trên rồi cộng, theo thứ tự trong danh sách (closure-hygiene, evolution-loop, baseline-wording, bash-chain-guard, quality-bar-setup, rules-audit-tool):
- `grep -c ' — gộp follow-up'` ra 9 + 5 + 0 + 1 + 3 + 7 = 25.
- `grep -c ' — bỏ:'` ra 16 + 7 + 3 + 4 + 2 + 2 = 34.
- `grep -c ' — sửa ngay'` ra 0 ở cả sáu file: mục `## Minor đã phân loại` không có dòng `sửa ngay` nào.
- 19 là minor đã sửa TRƯỚC khi có bước phân loại, ghi dạng `(đã sửa <hash>)` trong `## Minor còn mở`: 18 dòng `(đã sửa ffe64dbb)` cộng 1 dòng `(đã sửa d110df1e)` (ở rules-audit-tool). Các dòng `(đã sửa <hash khác>)` là minor sửa trong lúc review, không tính vào 19.
- Mốc của số 19: đo trước khi request `2026-12-08-minor-triage` gắn thêm `(đã sửa ffe64dbb)` vào dòng task 6 của closure-hygiene. Đếm lại sau đó: `grep -c '(đã sửa ffe64dbb)'` ra 10 + 5 + 0 + 1 + 3 + 0 = 19, cộng 1 dòng `d110df1e` thành 20.
- 78 = 59 + 19, với 59 = 34 + 25 là số kết quả phân loại.

Ví dụ mỗi loại, chép từ các design trên:

- `bỏ`:
  - `test W26 chưa có ca link trong design.md và ca cùng ADR link ở hai file` — bỏ: bổ sung độ phủ.
  - `--review --json --html` cho `--html` thắng, không báo — bỏ: nit.
  - `delivered.groups` theo thứ tự commit, không theo thứ tự nhóm chuẩn; docs chưa sort — bỏ: chỉ thứ tự hiển thị.
- `sửa ngay` (minh hoạ loại đủ điều kiện sửa ngay, chép từ các dòng `(đã sửa ffe64dbb)` của `## Minor còn mở`, không phải kết quả của bước phân loại):
  - `CLAUDE.md mô tả W25 rộng hơn mã (mã chỉ so dòng Trạng thái của design.md ở HEAD)` — (đã sửa ffe64dbb).
  - `comment ở review.mjs dài hơn 2 dòng hoặc chỉ nói "cái gì"` — (đã sửa ffe64dbb).
  - `CHAIN_MAX_CMD trùng giá trị MAX_VAR_CMD (20000) trong guard-bash.mjs` — (đã sửa ffe64dbb).
- `gộp follow-up`:
  - `regex tách nhánh W25 dùng \S+ ...` — gộp follow-up F2 (check-request và review.mjs: regex nhánh/hash ...).
  - `plugins/backend/agents/backend-test-writer.md:12-13 vẫn hướng agent đặt *Test.java ...` — gộp follow-up F3.
  - `qualityBarLoosening chỉ so ngưỡng với dòng đầu khi một lệnh tách thành nhiều Phạm vi` — gộp follow-up F5.
