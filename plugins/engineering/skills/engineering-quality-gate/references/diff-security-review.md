# Review bảo mật theo diff

Dùng khi phạm vi là một diff, PR hoặc dải commit. Dòng thêm mới dễ thấy; rủi ro hay bị sót nằm ở dòng kiểm quyền hoặc
validate bị gỡ hay nới. Chỉ đọc, chưa sửa.

## 1. Lọc dòng bị gỡ hoặc nới

```bash
git merge-base <base> HEAD
```

`<mốc>` là commit lệnh này in ra; số dòng cũ tính theo `<mốc>`, không theo đầu nhánh `<base>`. Chọn lệnh lọc dòng (mục
này) và lệnh đếm nơi gọi (mục 3) theo phạm vi, để cả hai đọc cùng một bản code:

| Phạm vi | Lọc dòng | Đếm nơi gọi |
|---|---|---|
| Working tree, gồm thay đổi chưa commit (chỉ soát phần này thì `<mốc>` là `HEAD`) | `git diff <mốc> -- <path>` | `git grep -n -w -F --untracked "<tên hàm>" -- <thư mục nguồn>` |
| PR hoặc nhánh | `git diff <mốc> HEAD -- <path>` | `git grep -n -w -F "<tên hàm>" HEAD -- <thư mục nguồn>` |
| Dải `A..B` (`<mốc>` là `A`) | `git diff A B -- <path>` | `git grep -n -w -F "<tên hàm>" B -- <thư mục nguồn>` |

Ở working tree, file mới chưa theo dõi không hiện trong `git diff`: liệt kê bằng
`git ls-files --others --exclude-standard -- <path>` rồi đọc, vì phần kiểm có thể đã chuyển sang đó.

- **Bị gỡ:** dòng `-` có kiểm quyền, kiểm chủ sở hữu, validate, encode, giới hạn kích thước hay tần suất, ghi audit.
- **Nới:** thêm vai trò được phép, `&&` thành `||`, regex rộng hơn, ngưỡng cao hơn, mở route công khai, tắt CSRF hay
  kiểm chứng chỉ, `catch` nuốt lỗi kiểm tra.
- **Chuyển chỗ:** kiểm được dời sang filter, middleware hay annotation chỉ tính là còn khi mọi đường cũ đi qua chỗ mới.

## 2. Tra lịch sử của từng dòng

```bash
git log -S "<đoạn bị gỡ>" --oneline <mốc> -- <path>
git blame -L <start>,<end> <mốc> -- <path>
git show <commit> -- <path>
```

`git blame` chạy trên `<mốc>` với số dòng cũ, vì dòng bị gỡ không còn ở bản mới. `git log -S` liệt kê commit làm đổi số
lần xuất hiện của đoạn đó; bỏ `-- <path>` để thấy cả lần chuyển file. Thay đổi nới chỉ gồm dòng thêm thì tra các dòng cũ
kề bên. Đọc message và diff của commit đã thêm dòng: dòng được thêm để vá lỗi bảo mật mà nay bị gỡ là finding cần người
thêm hoặc chủ module xác nhận. Clone nông (`git rev-parse --is-shallow-repository` trả `true`) thì ghi là lịch sử không
đủ. Lịch sử có thể chứa secret: không đưa giá trị vào lệnh hay báo cáo.

## 3. Đếm nơi gọi của hàm bị đổi

Dùng lệnh đếm của đúng phạm vi trong bảng ở mục 1. Khớp theo từ để bắt cả tham chiếu hàm và callback; bỏ dòng khai báo, import, chú thích khi đếm. Ghi số nơi gọi kèm
`file:line`, rồi xem từng nơi có còn được bảo vệ sau thay đổi: nơi gọi nào dựa vào phần kiểm vừa bị gỡ, nơi nào tự kiểm
trước. Tìm theo chữ bỏ sót lời gọi qua reflection, DI, khai báo route hay AOP; gặp các dạng đó thì ghi "chưa đếm đủ",
không ghi 0.

## 4. Kết luận

Mỗi dòng bị gỡ hoặc nới có một dòng trong báo cáo: thay đổi, commit đã thêm và lý do, số nơi gọi, kết luận. Nghi có lỗ
hổng thì xác minh theo [finding-verification.md](finding-verification.md). Không thấy gì thì nêu phạm vi đã xem (`<mốc>` và bản đích).
