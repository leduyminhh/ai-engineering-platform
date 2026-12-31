# Tìm biến thể cùng nguyên nhân gốc

Một giả định sai thường được lặp ở nhiều chỗ: chép mã, cùng một cách gọi, cùng một người viết trong một đợt. Làm bước này khi
nguyên nhân gốc đã có evidence; lúc nguyên nhân còn là phỏng đoán thì mẫu rút ra cũng là phỏng đoán. Bước này chỉ đọc và tìm,
chưa sửa.

## 1. Rút mẫu lỗi

Viết một câu nói điều gì sai, rút từ nguyên nhân gốc chứ không từ triệu chứng. Triệu chứng "trang đơn hàng trả 500" không
cho biết tìm gì; nguyên nhân "lấy phần tử đầu của kết quả truy vấn mà không xử lý trường hợp rỗng" thì tìm được.

## 2. Tìm rộng dần

1. **Đúng mẫu:** tìm đúng đoạn gây lỗi. Lệnh phải bắt được chỗ đã biết; không bắt được thì mẫu tìm sai.
2. **Nới một thành phần mỗi lần:** tên biến, tên hàm, kiểu dữ liệu, API tương đương.
3. **Theo ngữ nghĩa:** đọc các nơi gọi cùng hàm, các đường cùng nhận loại đầu vào đó, các module được chép từ cùng một mẫu.

Dừng nới khi kết quả mới hầu hết là nhiễu. Bỏ qua mã sinh ra và thư mục dependency. Ví dụ lệnh (chạy được trên Windows và
Linux, chỉ đọc; thay mẫu và đường dẫn theo project):

```bash
git grep -n -F --untracked "findFirst().get()" -- src
```

## 3. Phân loại từng chỗ

| Loại | Khi nào | Ghi kèm |
|---|---|---|
| cùng lỗi | giá trị hoặc điều kiện gây lỗi tới được chỗ đó | `file:line`, đường tới |
| không lỗi | đã có lớp chặn hoặc giả định đúng ở chỗ đó | `file:line` của lớp chặn |
| chưa kiểm được | thiếu dữ liệu, môi trường hoặc không lần được nơi gọi | còn thiếu gì |

Không thấy chỗ nào thì nói "không thấy biến thể trong phạm vi đã tìm" kèm lệnh và phạm vi, không nói là không còn.

## 4. Trình người dùng quyết

Liệt kê các chỗ `cùng lỗi` và `chưa kiểm được`, rồi để người dùng quyết: sửa trong lần này hay để follow-up. Không tự mở rộng
phạm vi sửa. Biến thể để follow-up phải xuất hiện trong báo cáo cuối kèm `file:line`.

Biến thể thuộc loại dừng (bảo mật, dữ liệu không đảo ngược, schema DB) thì hỏi ngay, không đợi gom. Không chép giá trị bí mật
hay dữ liệu cá nhân gặp khi tìm vào báo cáo.
