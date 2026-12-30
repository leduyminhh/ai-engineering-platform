# Thiết kế và rà soát CI/CD pipeline

Tài liệu tham chiếu cho skill `ops-ci-pipeline`. Mục tiêu: đọc pipeline hiện có làm ràng buộc, chỉ ra khoảng trống **đo được**
và đề xuất thay đổi; **read-only + đề xuất**, không tự sửa file CI.

## Nguyên tắc nền

- Pipeline là một chuỗi **kiểm chứng được**, không phải chỗ chứa script tuỳ ý: mỗi stage có đầu vào/đầu ra rõ, lỗi dừng đúng tầng.
- Thay đổi pipeline cũng là thay đổi production: đề xuất + người duyệt + rollback, không áp trực tiếp khi chưa xác nhận.
- Ưu tiên tái dùng khái niệm chung; map sang cú pháp từng công cụ khi viết đề xuất, không trộn đặc thù công cụ vào quy tắc chung.

## Thứ tự stage gợi ý

1. **Validate / lint**: kiểm cú pháp CI, format, lint cấu hình, kiểm secret sớm.
2. **Build**: sinh artifact deterministic; không gắn tag trôi (`latest`) làm đầu vào cho bước sau.
3. **Test**: unit + integration theo tầng; tách test nhanh (PR) và test đầy đủ (branch/tag), tránh lặp vô ích.
4. **Security scan**: dependency/image/secret/IaC scan; finding nghiêm trọng chặn deploy hoặc yêu cầu người chấp nhận có ghi nhận.
5. **Package / publish**: đẩy artifact kèm **immutable tag / digest** và metadata (commit SHA, version, SBOM nếu có).
6. **Deploy**: chỉ chạy sau **gate phê duyệt** theo môi trường; staging/production tách job, tách quyền, không chạy chung điều kiện.

## Kiểm từng thành phần

| Thành phần | Câu hỏi kiểm | Dấu hiệu thiếu |
|---|---|---|
| Trigger | PR, push branch, tag chạy đúng loại việc? Không chạy deploy từ PR hoặc branch lạ | Deploy job chạy trên mọi push/PR |
| Gate | Mỗi tầng rủi ro cao có bước chặn thật (required check, người duyệt, environment protection)? | Bước kiểm chỉ in cảnh báo, không chặn |
| Artifact | Cùng một artifact được build một lần rồi promote qua các môi trường? | Build lại mỗi môi trường, tag trôi |
| Cache | Cache đúng phạm vi, có key theo lockfile/commit, không cache secret/artifact rủi ro? | Cache dùng chung không phân biệt branch/PR |
| Môi trường | Staging/prod tách biến, endpoint, tài khoản, quyền; prod không tự chạy từ nhánh thường | Một job dùng chung secret của prod |
| Concurrency | Job cùng nhánh/môi trường không chạy chồng gây race; có cancel-on-new khi phù hợp | Deploy song song ghi đè nhau |
| Thời gian/bền | Timeout, retry có giới hạn, bước flaky có nhãn/owner; không retry vô hạn | Job treo, retry nuốt lỗi thật |
| Rollback | Có đường quay lại artifact/version trước qua pipeline hoặc lệnh đề xuất rõ | Không biết rollback bằng gì |

## Đặc thù công cụ (mức khái niệm)

- **GitHub Actions**: `on` trigger, `permissions` mức job, `environment` + required reviewers cho production, pin action theo
  commit SHA, artifact/upload/download có retention, `concurrency` theo nhánh/môi trường.
- **GitLab CI**: `stages`, `rules`/`only-never`, `environment` + protected environment, `needs`/DAG, artifact/expire_in,
  resource_group để tránh deploy chồng, protected variables/branches.
- **Jenkins**: declarative/scripted pipeline, agent label tách theo môi trường, credentials binding, thư viện dùng chung có
  version, `input`/timeout cho phê duyệt production, không chạy shell tuỳ ý trên agent có quyền prod.

## Đầu ra đề xuất

- Bảng **khoảng trống → bằng chứng (file:dòng/trích cấu hình) → thay đổi đề xuất → lệnh kiểm → rủi ro**.
- Đánh dấu `[giả định]` khi chưa đọc được file/branch protection thật; luôn nêu **residual risk**.
- Không tuyên bố "pipeline an toàn tuyệt đối"; nói rõ điều kiện đã kiểm và phần chưa kiểm.
