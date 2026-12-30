---
name: ops-deploy-release
description: "Deploy/release an toàn: checklist tiền/hậu deploy, digest image SIT/UAT, health-check, rolling/blue-green/canary, container/k8s/Helm, backup/restore, rollback. Dùng khi người dùng muốn \"deploy\", \"release checklist\", \"kiểm digest image\", \"canary\", \"rollback\". Không dùng khi tạo version/tag → git-release."
order: 1
title: "Deploy / Release an toàn — checklist tiền/hậu deploy, chiến lược triển khai, health-check + rollback"
runsIn: execute
invoke: per-request
---

# Deploy / Release (capability ops)

Điều phối một vòng **deploy/release an toàn** cho một service: chuẩn bị + **checklist tiền/hậu deploy**,
**chọn chiến lược triển khai** (rolling / blue-green / canary), **health-check + tiêu chí rollback**, và
**rollback** khi cần. Skill này là **hướng dẫn cách agent chuẩn bị và điều phối deploy** (docs-only recipe),
KHÔNG phải script CI/CD, cũng KHÔNG phải công cụ codegen.

Nguyên tắc trung tâm: **an toàn production là trên hết**. Agent **ĐỌC** cấu hình deploy/CI/CD + quy trình
release của project làm ràng buộc, rồi **trình bày kế hoạch + lệnh cụ thể**; **KHÔNG tự deploy/rollback
production khi chưa có xác nhận** — con người giữ chốt và duyệt trước mọi tác động lên môi trường chạy thật.


## Ranh giới an toàn

- **KHÔNG tự thực thi deploy/rollback production.** Trình bày **kế hoạch + lệnh cụ thể**, chờ người xác nhận
  rõ ràng rồi mới để người thực thi (hoặc thực thi khi được xác nhận đúng scope). Xem
  [references/deploy-safety.md](references/deploy-safety.md).
- **KHÔNG lệnh phá huỷ** (xoá dữ liệu, drop/reset, force-push, đổi schema không thể đảo, restart hàng loạt)
  khi chưa xác nhận và chưa có điểm khôi phục.
- **KHÔNG** nhập/in/log token/secret; secret đi qua **biến môi trường / secret store**, skill chỉ nêu **tên
  biến**; **mask** mọi giá trị secret trong log/report.
- **Scope-bound.** Chỉ triển khai đúng **version/artifact/service + môi trường** người dùng nêu; KHÔNG đụng
  service anh em hay môi trường khác. Không sửa cấu hình CI/hạ tầng ngoài phạm vi.
- **Đọc SIT/UAT chỉ khi được xác nhận.** Lệnh đọc digest (`docker inspect`, `docker image inspect`,
  `docker compose images`) chạy trên SIT/UAT chỉ sau khi người dùng xác nhận máy và phạm vi, hoặc khi người dùng
  dán output. Chỉ dùng cú pháp nêu trong [references/digest-check.md](references/digest-check.md).
- **Allowlist lệnh Docker trên SIT/UAT:** chỉ ba lệnh đọc nêu trong [references/digest-check.md](references/digest-check.md).
  Mọi lệnh Docker khác bị cấm, kể cả `docker pull`, `run`, `exec`, `cp`, `stop`, `kill`, `restart`, `rm`, `rmi`,
  `docker compose up`/`pull`/`down`/`stop`/`restart`. Không đọc giá trị biến môi trường chứa secret; chỉ nêu tên biến.
  [Inference] `docker inspect` không kèm `--format` có thể in cả biến môi trường của container.
- Ngôn ngữ **đo được** (ngưỡng health/metric, tiêu chí tiến/lùi kiểm được); LUÔN nêu **residual risk**.
  KHÔNG tuyên bố "đảm bảo / loại bỏ / chặn triệt để" — kế hoạch phản ánh dữ liệu tại thời điểm làm, môi
  trường thật có thể khác; nêu `[giả định]` khi suy luận thiếu dữ liệu.

## Quy trình — deploy / release

0. **Nạp context + dò cấu hình (trước khi triển khai).**
   Đọc `CLAUDE.md` / project-knowledge để nắm **ranh giới an toàn** + quy trình release. Dò cấu hình deploy/CI:
   `Dockerfile`, `docker-compose*.yml`, **k8s manifest** (Deployment/Service/Ingress), **CI pipeline**
   (`.github/workflows`, `.gitlab-ci.yml`, Jenkinsfile…), **script release** có sẵn. Xác định **môi trường**
   (staging / prod) và **biến env chứa secret** (chỉ nêu **tên biến**, không đọc giá trị). **Chốt scope
   release:** version / artifact / service cụ thể. Thiếu cấu hình → nói rõ (fail-loud), đề nghị người cung cấp
   thay vì tự bịa. Nếu yêu cầu là rà soát container hardening, k8s/Helm hoặc backup/restore (không phải một
   lần deploy cụ thể), đọc reference tương ứng ở Bản đồ tài liệu và giữ nguyên chế độ read-only/đề xuất;
   với IaC/Terraform hoặc CI pipeline → route sang `ops-ci-pipeline`.

1. **Chuẩn bị & checklist tiền deploy.**
   Chạy [references/release-checklist.md](references/release-checklist.md): build/test/lint xanh, **migration**
   sẵn sàng và đảo được, **backup + điểm rollback** đã có, **thông báo** bên liên quan, **feature flag** cho
   phần rủi ro. Mỗi mục là tiêu chí **đo được** (đạt / chưa đạt), không đánh dấu "xong" khi chưa kiểm.
   Đối chiếu **digest image** đang chạy trên SIT/UAT với image đã quét theo
   [references/digest-check.md](references/digest-check.md). Đây là mục chặn: digest `không đạt` hoặc `chưa đo`
   thì đề xuất NO-GO, như mục chặn chưa đạt ở bước 1.
   Kết thúc bằng **đề xuất GO/NO-GO** cho người duyệt: bảng mục đạt/chưa đạt + **rollback plan** (lệnh hoặc thao tác,
   điểm khôi phục, ngưỡng kích hoạt, người thực thi). Thiếu rollback plan hoặc còn mục chặn chưa đạt → đề xuất NO-GO.
   Người duyệt quyết định GO; agent không tự chuyển sang bước 3.

2. **Chọn chiến lược triển khai.**
   Theo [references/rollback-strategies.md](references/rollback-strategies.md): chọn **rolling / blue-green /
   canary** theo đặc điểm service (khả năng chạy song song nhiều version, tài nguyên, mức rủi ro), kèm **tiêu
   chí tiến/lùi** rõ ràng cho từng bước.

3. **Triển khai (theo cấu hình project) + health-check.**
   Chuẩn bị lệnh/kế hoạch triển khai bám đúng cấu hình đã dò ở bước 0. **KHÔNG tự chạy lệnh deploy prod** —
   nêu **lệnh cụ thể + thứ tự bước + điểm health-check**, chờ người xác nhận rồi mới để người thực thi (chi
   tiết ranh giới: [references/deploy-safety.md](references/deploy-safety.md)). Với staging có thể thực thi khi
   được xác nhận, vẫn health-check sau mỗi bước.

4. **Verify hậu deploy + tiêu chí rollback.**
   Kiểm **health endpoint / metric (error rate, latency, saturation) / smoke test** theo ngưỡng đã đặt. Nếu
   **vượt ngưỡng** → **rollback** theo chiến lược đã chọn ở bước 2 (về version/điểm khôi phục đã chuẩn bị), cũng
   **chờ xác nhận** trước khi rollback prod. Ghi lại kết quả đo được (đạt/không đạt từng tiêu chí).

5. **Hậu deploy: đóng checklist + residual risk.**
   Chạy phần hậu deploy của [references/release-checklist.md](references/release-checklist.md): theo dõi thêm một
   khoảng, thông báo kết quả, ghi lại version + thay đổi + quyết định. Nêu **residual risk**: phần chưa verify
   được, cửa sổ theo dõi còn lại, giả định về môi trường thật.

## Dấu hiệu đang tự biện minh

| Suy nghĩ | Thực tế |
|---|---|
| "Staging ổn rồi, chạy luôn prod" | Bước 3: không tự chạy lệnh deploy prod; nêu lệnh, thứ tự bước và điểm health-check rồi chờ người xác nhận. |
| "Rollback plan để sau, deploy trước" | Bước 1: thiếu rollback plan hoặc còn mục chặn chưa đạt thì đề xuất NO-GO; người duyệt mới quyết GO. |
| "Checklist gần xong, đánh dấu xong hết" | Bước 1: mỗi mục có trạng thái đo được (đạt/chưa đạt), không đánh dấu xong khi chưa kiểm. |
| "Health endpoint trả 200 là đủ" | Bước 4: kiểm cả metric (error rate, latency, saturation) và smoke test theo ngưỡng đã đặt; vượt ngưỡng thì đề xuất rollback và chờ người xác nhận trước khi rollback prod. |
| "Cấu hình thiếu thì đoán theo mẫu" | Bước 0: thiếu cấu hình thì nói rõ (fail-loud) và xin người cung cấp, không tự bịa. |

## Verification (trước khi báo hoàn thành)

- Đã dò cấu hình deploy/CI, **chốt scope release** (version/artifact/service + môi trường), nêu rõ nguồn cấu hình.
- Checklist tiền deploy đã chạy; mỗi mục có trạng thái **đo được** (đạt/chưa đạt), phần chưa đạt báo rõ.
- Đã **chọn chiến lược** + nêu **tiêu chí tiến/lùi** và **ngưỡng health/metric** cụ thể.
- Với production: đã **trình bày kế hoạch + lệnh** và **có xác nhận của người** trước khi thực thi; không tự
  deploy/rollback prod; không lệnh phá huỷ; không secret nào lọt ra (đã mask).
- Có mục **Residual risk**; ngôn ngữ đo được, không tuyên bố tuyệt đối; phần bỏ qua/không verify được báo rõ.

## Bản đồ tài liệu

Nạp đúng file khi cần, đừng nạp tất cả:

- [references/release-checklist.md](references/release-checklist.md): checklist **tiền/hậu deploy** đo được
  (build/test/migration/backup/thông báo/feature flag + theo dõi/ghi lại sau deploy).
- [references/rollback-strategies.md](references/rollback-strategies.md): **rolling / blue-green / canary** —
  khi nào dùng, tài nguyên cần, **tiêu chí tiến/lùi**, và cách **rollback** cho từng chiến lược.
- [references/deploy-safety.md](references/deploy-safety.md): **ranh giới an toàn** — không tự deploy/rollback
  prod, không secret, không lệnh phá huỷ, scope-bound, con người duyệt; mẫu trình bày kế hoạch chờ xác nhận.
- [references/digest-check.md](references/digest-check.md): **đối chiếu digest** image đang chạy trên SIT/UAT với
  image đã quét — lệnh chỉ đọc, quy tắc `đạt` / `không đạt` / `chưa đo`, so theo image ID khi thiếu RepoDigest.
- [references/container-hardening.md](references/container-hardening.md): **container hardening** — checklist Dockerfile
  (base/pin, multi-stage, non-root, không secret trong layer) và runtime container (capabilities, read-only rootfs, limit).
- [references/k8s-helm.md](references/k8s-helm.md): **k8s/Helm** — probe, tài nguyên, rollout/PDB, secret, NetworkPolicy/RBAC,
  review chart/values, `helm diff`/`--atomic`/rollback, kiểm sau deploy.
- [references/backup-restore.md](references/backup-restore.md): **backup/restore** — RPO/RTO, 3-2-1, mã hoá/retention, diễn tập
  restore có kiểm chứng, quy trình đề xuất restore production (chờ người duyệt).
