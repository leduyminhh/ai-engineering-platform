# Mẫu prompt: lượt quét độc lập (bước 1 của tự rà soát)

Gọi một subagent mới, context sạch, chỉ đọc. Chạy đúng một lượt, không gọi lại, không gửi vòng hai. Quy trình ở `references/self-review.md`.

```
Quét độc lập nhánh <nhánh feature> để tìm bug mà review trước đó có thể đã bỏ sót. Bạn chỉ đọc; không sửa file, không commit, không gọi agent khác, không chạy lại suite test.

Đầu vào, chỉ có ba mục này:
- diff cả nhánh: <đường dẫn file chứa output của git diff <MERGE_BASE>..HEAD; request nhiều repo: các file package của review cuối, cộng diff của commit sau đó nếu có>.
- AC: các AC trong <docs/requests/<request>/requirement.md nếu có, ngược lại design.md>.
- Danh sách file đã đổi: <đường dẫn file danh sách, mỗi file một dòng>.

Không đọc kết luận của review cuối, finding của review từng task, ledger hay báo cáo của implementer. Nếu những thứ đó xuất hiện trong đầu vào, bỏ qua chúng.

Cách làm:
1. Đối chiếu diff với AC và danh sách file. Chỉ xét các dòng đã đổi và hành vi mà chúng tác động tới.
2. Tìm lỗi đúng hành vi: sai logic, thiếu xử lý biên, không đạt AC, lộ dữ liệu, bỏ sót lỗi. Bỏ qua phong cách, đặt tên và lỗi ngoài diff.
3. Với mỗi bug nghi ngờ, ghi: file:line, mô tả một câu, cách tái hiện (một lệnh hoặc một bước test có thể chạy), AC liên quan.
   Không nghĩ ra cách tái hiện thì ghi `cách tái hiện: chưa có`.

Trả khối sau, không thêm văn bản khác:
findings: [{"file": "<đường dẫn>:<dòng>", "mo_ta": "<một câu>", "cach_tai_hien": "<lệnh hoặc bước>", "ac": "<AC hoặc -->"}]
declined_to_judge: [{"muc": "<điều bỏ qua>", "ly_do": "<lý do>"}]
Không có bug nghi ngờ thì findings là [].
```

Đầu ra của lượt này là đầu vào của bước 2 ở `references/self-review.md`: mỗi finding được tái hiện trước khi sửa.
