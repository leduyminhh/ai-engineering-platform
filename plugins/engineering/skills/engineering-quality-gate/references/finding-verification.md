# Xác minh finding bảo mật trước khi triage

Finding từ scanner hay từ lượt review mới là nghi vấn: khớp mẫu chưa nói được lỗi có xảy ra ở project này. Đọc lại
`file:line`, lần đường dữ liệu rồi mới quyết sửa, đề xuất hay hoãn.

## Bốn câu phải trả lời

| Câu hỏi | Cần xem | Bằng chứng ghi lại |
|---|---|---|
| Dữ liệu đến từ nguồn nào, người ngoài điều khiển được không? | request, file tải lên, message queue, cấu hình, dữ liệu đã lưu từ input cũ | `file:line` nơi nhận |
| Có đường đi từ nguồn tới `sink` (chỗ dữ liệu gây tác động: câu truy vấn, lệnh, đường dẫn, HTML, URL gọi ra) không? | lần từng nơi gọi, kể cả chỗ đổi kiểu hay ghép chuỗi | chuỗi `file:line` |
| Trên đường đó có lớp chặn nào? | validate, encode, tham số hoá, kiểm quyền, filter hoặc middleware, mặc định của framework | `file:line` lớp chặn, hoặc những chỗ đã tìm mà không thấy |
| Đoạn code có tới được khi chạy không? | route đã đăng ký, cờ tính năng, profile, quyền cần có, mã chết, chỉ dùng trong test | `file:line` nơi đăng ký hoặc bật |

Thấy một lớp chặn chưa đủ: kiểm nó đúng ngữ cảnh (encode cho HTML không bảo vệ câu SQL), đứng trước `sink` và phủ mọi
đường tới. Dependency, secret, cấu hình không có đường input thì trả lời theo thứ tương ứng: phiên bản đang khai và hàm
dính lỗi có nơi gọi không; chuỗi là giá trị thật hay mẫu; cấu hình nào đang có hiệu lực ở môi trường nào.

## Ba kết luận

| Kết luận | Khi nào | Đi tiếp |
|---|---|---|
| `xác nhận` | nguồn điều khiển được, có đường tới `sink`, code tới được khi chạy, không có lớp chặn đủ | triage theo [triage-and-fix.md](triage-and-fix.md) |
| `bác bỏ` | có bằng chứng phủ định: lớp chặn đủ, nguồn không điều khiển được, không có đường tới hay code không chạy tới, hoặc finding mã nguồn không đọc lại được `file:line` (dòng bị gỡ, file đã xoá: đọc ở `<mốc>`, commit gốc của diff, bằng `git show <mốc>:<path>`, số dòng cũ; đọc được ở đó là đọc lại được, không phải lý do `bác bỏ`) | ghi lý do, không đưa vào danh sách sửa |
| `chưa kiểm được` | thiếu dữ liệu hay môi trường: cấu hình runtime, mã không có trong repo, nơi gọi động | giữ severity, không tự sửa (Propose hoặc Defer), ghi còn thiếu gì vào residual risk |

Không thấy lớp chặn: đã xem hết những chỗ có thể đặt nó trên đường đi (nơi nhận, từng nơi gọi, filter hoặc middleware,
cấu hình framework) thì tính là không có lớp chặn; còn chỗ chưa xem hay không đọc được thì là `chưa kiểm được`. Không
lần được đường đi cũng chưa phải là đã chứng minh an toàn: `chưa kiểm được`.

Ngoại lệ dependency (thắng bảng trên): phiên bản đang khai dính lỗi và có bản vá patch/minor thì vẫn theo bảng quyết
định của [triage-and-fix.md](triage-and-fix.md) (tự bump, chạy build/test), dù chưa lần được nơi gọi; nơi gọi chỉ đổi
thứ tự ưu tiên. `bác bỏ` một dependency chỉ khi phiên bản đang khai không dính lỗi.

`bác bỏ` của agent không tự đổi số đếm go-live: finding chỉ bị loại khi người dùng đưa vào `--fp`. Finding pentest do
người dùng quyết giữ hay bỏ ([pentest.md](pentest.md)).

## Kiểm mà không gây hại

- Ưu tiên đọc code, cấu hình, test. Cần chạy thử thì viết test trên local hoặc môi trường test với dữ liệu giả, chứng
  minh input đi tới `sink` bằng giá trị đánh dấu vô hại.
- Không gửi payload tới hệ thống thật hay dùng chung; không chạy lệnh xoá, ghi đè dữ liệu.
- Secret: không in giá trị, không đem đăng nhập thử; chỉ nêu tên khoá và `file:line`.
