# Container hardening — checklist Dockerfile và runtime

Tài liệu tham chiếu cho skill `ops-deploy-release`. Mục tiêu: rà image/container trước khi deploy hoặc khi được yêu cầu
hardening; **read-only + đề xuất**, không tự build/push/đổi cấu hình production. Mỗi mục ghi **đạt / chưa đạt / chưa kiểm**.

## Build image (Dockerfile)

- [ ] **Base tối thiểu, có pin**: dùng image nhỏ phù hợp (distroless/alpine/slim/vendor), pin theo **digest** hoặc version cụ
  thể; không dùng `latest` trôi. Ghi rõ base + nguồn cập nhật vá bảo mật.
- [ ] **Multi-stage**: tách build và runtime; stage runtime chỉ chứa artifact cần chạy, không mang compiler/source/test/cache build.
- [ ] **Không secret trong image**: không `ARG`/`ENV`/`COPY` secret hay file `.env`, khoá, token; secret chỉ truyền lúc chạy
  qua secret store/biến môi trường. Kiểm cả lịch sử layer (`docker history`) khi nghi ngờ.
- [ ] **User không root**: tạo `USER` UID/GID cố định không đặc quyền; không tạo user lúc start cần quyền root.
- [ ] **Filesystem và quyền**: chmod file thực thi tối thiểu; không `chmod 777`; thư mục ghi tách rõ (tmp/volume) để chạy
  được với root filesystem read-only nếu nền tảng hỗ trợ.
- [ ] **Healthcheck/entrypoint**: entrypoint dùng exec form, PID 1 nhận SIGTERM an toàn (init/tini nếu cần), healthcheck
  hoặc probe do nền tảng quản lý; không hardcode thông tin môi trường trong image.
- [ ] **Tái lập được**: lockfile dependency, build arg có default hợp lý, `.dockerignore` loại `.git`, secret, artifact thừa.

## Runtime container (Docker/compose/k8s)

| Kiểm tra | Mong đợi (đề xuất) | Ghi chú |
|---|---|---|
| User/quyền | `user` non-root, `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true` khi chạy được | Ghi rõ volume ghi nếu cần |
| Capabilities | `drop: ["ALL"]`, chỉ `add` capability thật cần | Không dùng `privileged: true` |
| Security profile | `seccompProfile: RuntimeDefault`, AppArmor/SELinux nếu nền tảng có | Kiểm tương thích workload |
| No-new-privileges | `no-new-privileges:true` (compose/container run) | Hạn chế setuid leo quyền |
| Tài nguyên | giới hạn CPU/memory, PIDs/process limit, ephemeral storage nếu cần | Tránh ồn ào/resource exhaustion |
| Mạng | chỉ expose port cần, không `hostNetwork` mặc định, NetworkPolicy khi cluster hỗ trợ | Kiểm ingress/egress cần thiết |
| Secret | mount secret qua secret store/Secret, không env plaintext trong manifest thô | Chỉ nêu tên secret, không giá trị |
| Log/health | log ra stdout/stderr, không chứa secret/PII; health endpoint chuẩn | Mask giá trị nhạy cảm khi trích log |

## Scan và bằng chứng

- [ ] Image đã được **scan** (CVE/vuln/secret/config) với ngưỡng chặn rõ; finding nghiêm trọng chưa xử lý phải nêu kèm
  cách chấp nhận hoặc đề xuất NO-GO (liên kết `digest-check.md` cho mục chặn digest image trước deploy).
- [ ] Có **SBOM**/metadata image nếu quy trình yêu cầu; ghi image tag + digest đã kiểm.
- [ ] Đề xuất sửa nêu **file:dòng** (Dockerfile/compose/manifest) + lệnh kiểm + rủi ro; chờ người duyệt trước khi sửa/build lại.

## Residual risk

Nêu phần chưa kiểm được (scan thật, base image upstream, host kernel/runtime, policy cluster) và `[giả định]` khi thiếu
bằng chứng. Không tuyên bố "container an toàn tuyệt đối".
