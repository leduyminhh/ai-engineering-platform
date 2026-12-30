# IaC/Terraform — rà soát an toàn

Tài liệu tham chiếu cho skill `ops-ci-pipeline`. Mục tiêu: rà cấu trúc và quy trình thay đổi Terraform; **read-only + đề xuất**,
không tự chạy `plan`/`apply`/`destroy` thay đổi state hay hạ tầng production.

## Luồng thay đổi an toàn

1. **Plan trên PR**: thay đổi `*.tf`/`*.tfvars` tạo `terraform plan` (kèm lockfile nếu dùng), output được review cùng diff.
2. **Người duyệt**: thay đổi production cần người duyệt xem plan; thay đổi phá huỷ/xoá tài nguyên, đổi dữ liệu hoặc quyền
   cần duyệt riêng và mô tả rủi ro.
3. **Apply có kiểm soát**: chỉ chạy từ pipeline/nhánh được bảo vệ, đúng workspace/state, có lock; không áp bằng tay mơ hồ.
4. **Sau apply**: ghi lại kết quả, kiểm tài nguyên/drift, nêu **residual risk** và cách rollback/forward-fix.

## Danh sách kiểm

### State và backend
- [ ] **Remote backend** có mã hoá và **state locking** (native hoặc dịch vụ locking); không để state trong repo.
- [ ] Quyền đọc/ghi state hẹp; bật versioning/backup cho bucket/state store nếu có; biết cách khôi phục state.
- [ ] Tách workspace/state theo môi trường; không dùng chung state giữa prod và staging.
- [ ] Pull request không được ghi state production; job plan chỉ đọc, job apply quyền hạn chế.

### Cấu hình và module
- [ ] Pin phiên bản Terraform/provider và module (constraint hoặc lockfile); không dùng nguồn module trôi không kiểm soát.
- [ ] Biến có kiểu, validation, default an toàn; `*.tfvars` không chứa secret plaintext.
- [ ] Có tài liệu/comment ngắn cho tài nguyên quan trọng và quan hệ phụ thuộc; tránh tài nguyên mồ côi.
- [ ] Không dùng `local-exec`/provisioner tuỳ ý chạy lệnh thay đổi ngoài phạm vi nếu chưa có lý do và phê duyệt.

### Secret và dữ liệu nhạy cảm
- [ ] Secret đưa vào qua secret store/biến môi trường của pipeline, không hardcode; output/state có thể chứa secret nên phải giới hạn quyền đọc state.
- [ ] Biến/output nhạy cảm đánh dấu `sensitive`; tránh in `terraform show`/plan chứa giá trị bí mật ra log công khai.
- [ ] Biết rằng state có thể giữ giá trị nhạy cảm cũ; khi cần luân chuyển secret, làm theo quy trình người duyệt.

### An toàn thay đổi
- [ ] Đọc kỹ plan: `destroy`/`replace` tài nguyên trạng thái, đổi `force_destroy`, đổi CIDR/quyền/RBAC, xoá dữ liệu, thay đổi
  tên tài nguyên gây tạo-xoá lại.
- [ ] Bảo vệ tài nguyên quan trọng bằng `lifecycle { prevent_destroy = true }` khi phù hợp.
- [ ] Có chiến lược rollback/forward-fix; thay đổi không đảo được phải nêu rõ và chờ người quyết (có thể cần backup trước).
- [ ] Drift được phát hiện ở bước plan; không tự `apply -refresh-only`/`state mv`/`import` khi chưa xác nhận.
- [ ] Thay đổi provider/module major được tách nhỏ, kiểm ở môi trường thấp trước.

## Khi người dùng dán output `terraform plan`

- Tóm tắt số tài nguyên thêm/đổi/xoá, liệt kê thay đổi phá huỷ hoặc thay thế; nêu tài nguyên chứa dữ liệu/quyền quan trọng.
- Không chép secret nếu output có giá trị nhạy cảm; mask hoặc chỉ nêu tên biến/tài nguyên.
- Đề xuất bước tiếp theo dạng lệnh/kế hoạch chờ người duyệt; không tự chạy apply.

## Residual risk

Luôn nêu phần chưa kiểm: state backend thật, quyền của identity chạy pipeline, drift hiện tại, tác động tới hệ thống ngoài repo,
giả định về môi trường. Không tuyên bố "an toàn tuyệt đối".
