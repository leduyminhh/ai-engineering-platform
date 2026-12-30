# Bảo mật CI/CD pipeline

Tài liệu tham chiếu cho skill `ops-ci-pipeline`. Mục tiêu: rà bề mặt bảo mật của pipeline và đề xuất sửa; **read-only + đề xuất**,
không in/ghi secret, không tự đổi quyền repo hay token.

## Ranh giới

- Chỉ nêu **tên biến/khoá** và vị trí cấu hình; **mask** giá trị nhạy cảm trong trích đoạn/log (`token=****`).
- Không tự tạo/xoá/rotate secret, không đổi protected branch/environment, không chạy job có quyền production thay người dùng.
- Mỗi đề xuất gắn **mức rủi ro + điều kiện áp + cách kiểm sau khi áp**.

## Danh sách kiểm

### 1. Quyền và danh tính
- [ ] Token mặc định ở mức **tối thiểu** (`permissions: contents: read` hoặc tương đương theo job); job cần ghi chỉ có quyền hẹp.
- [ ] Ưu tiên **OIDC / workload identity** thay token dài hạn khi nền tảng hỗ trợ; nếu buộc dùng token, giới hạn scope, hạn và kho lưu.
- [ ] Tách danh tính/credential theo môi trường; production dùng identity riêng, không dùng chung với PR/staging.
- [ ] Không truyền secret qua tham số dòng lệnh dễ lộ trong log tiến trình; dùng biến môi trường/secret binding.

### 2. Phụ thuộc và chuỗi cung ứng
- [ ] Action/image/plugin bên thứ ba **pin theo commit SHA hoặc digest**, không dùng tag trôi (`@v1`, `latest`).
- [ ] Image build từ base pin digest; có bước scan image/dependency/secret; ngưỡng chặn rõ và cách chấp nhận có ghi nhận.
- [ ] Có SBOM/provenance/signing khi chuỗi cung ứng yêu cầu; kiểm toàn vẹn artifact trước deploy.
- [ ] Cập nhật dependency/action có quy trình, owner và lịch; không tự động chạy update từ PR không tin cậy.

### 3. PR không tin cậy và đầu vào ngoài
- [ ] Không dùng trigger chạy code từ fork/PR không tin cậy với secret/quyền ghi (vd `pull_request_target` kèm checkout PR).
- [ ] Cache/artifact không trộn giữa PR không tin cậy và nhánh chính/production; key cache không bị đầu vào PR điều khiển tuỳ ý.
- [ ] Input workflow (`workflow_dispatch`, biến build) được validate; không nối chuỗi trực tiếp vào shell.
- [ ] Tiêu chí bảo vệ **branch/environment** production rõ (required reviewers, hạn chế nhánh, không bypass tuỳ tiện).

### 4. Secret trong pipeline
- [ ] Secret nằm ở **secret store / protected variables**, không hardcode trong repo, file CI, script hay log echo.
- [ ] Secret không in ra output; nếu vô tình lộ trong log → cảnh báo (đã mask), đề xuất rotate theo quy trình người duyệt.
- [ ] Secret chỉ bind cho job cần; job PR không nhận secret production.
- [ ] Có cách kiểm secret thất lạc (secret scan) và xử lý khi phát hiện.

### 5. Deploy và leo thang quyền
- [ ] Merge/deploy production yêu cầu duyệt của người; tự động merge/deploy chỉ trong phạm vi được phép.
- [ ] Agent/chạy job không có quyền ghi state hạ tầng ngoài phạm vi cần; tách quyền plan và apply nếu có thể.
- [ ] Có ghi log kiểm toán ai/cái gì/khi nào cho thao tác deploy và thay đổi quyền.
- [ ] Có đường rollback/disable pipeline khi bị lạm dụng.

## Cách báo finding

Mỗi mục: **mức độ** (cao/trung bình/thấp), **vị trí** (file:dòng hoặc tên job), **bằng chứng**, **rủi ro**, **đề xuất sửa**,
**cách kiểm sau khi áp**. Với ảnh hưởng production hoặc secret: chờ người xác nhận trước khi coi là đã xử lý.

## Residual risk

Nêu phần chưa đọc được (settings repo, branch protection, secret store, quyền tổ chức), giả định và việc cần người dùng kiểm;
không tuyên bố "loại bỏ hoàn toàn" rủi ro chuỗi cung ứng.
