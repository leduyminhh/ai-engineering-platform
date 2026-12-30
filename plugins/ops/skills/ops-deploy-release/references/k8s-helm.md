# Kubernetes và Helm — checklist an toàn trước deploy

Tài liệu tham chiếu cho skill `ops-deploy-release`. Mục tiêu: rà manifest/chart trước khi deploy hoặc khi được yêu cầu kiểm
k8s/Helm; **read-only + đề xuất**, không tự `kubectl apply`/`helm upgrade` hay đổi cấu hình cluster production.

## Workload (Deployment / StatefulSet / Job)

- [ ] **Probes**: có `readinessProbe` (nhận traffic), `livenessProbe` (tự hồi), `startupProbe` cho app khởi động chậm; ngưỡng
  thời gian hợp lý, không probe phụ thuộc DB chuỗi làm restart dây chuyền.
- [ ] **Tài nguyên**: `requests`/`limits` CPU/memory cho container chính và sidecar; tránh OOM/eviction; tính theo tải thực tế.
- [ ] **Cập nhật**: `strategy.rollingUpdate.maxUnavailable`/`maxSurge` phù hợp; `minReadySeconds`; với StatefulSet cân nhắc
  `podManagementPolicy`/ordered ready; Job có `backoffLimit`/`activeDeadlineSeconds`.
- [ ] **Graceful shutdown**: `terminationGracePeriodSeconds` đủ dài, app xử lý SIGTERM, preStop nếu cần; tránh rớt request khi rollout.
- [ ] **Khả dụng**: HPA (nếu dùng) có min/max hợp lý; PDB bảo vệ số pod tối thiểu khi node drain/upgrade.
- [ ] **Bảo mật pod**: `securityContext` non-root, drop capability, read-only rootfs, không privileged; `automountServiceAccountToken: false`
  nếu không cần API; ServiceAccount/RBAC tối thiểu.
- [ ] **Mạng**: Service/Ingress đúng port, TLS nếu có; NetworkPolicy giới hạn ingress/egress; không expose debug/admin ra ngoài.

## Cấu hình và secret

- [ ] ConfigMap tách khỏi image; giá trị theo môi trường rõ; tránh nhét secret vào ConfigMap/env manifest thuần.
- [ ] Secret dùng cơ chế phù hợp (Kubernetes Secret có kiểm soát quyền, External Secrets/secret store); chỉ nêu **tên**
  secret/key, không chép giá trị; kiểm không nằm trong Git/values plaintext.
- [ ] Tài nguyên có label/annotation chuẩn để theo dõi, owner, cảnh báo; giới hạn namespace/quota nếu cluster dùng multi-tenant.

## Helm chart

- [ ] `Chart.yaml` có `apiVersion`, `version`, `appVersion`; phụ thuộc chart pin version; templates không hardcode môi trường.
- [ ] `values.yaml` mặc định an toàn; tách `values-<env>.yaml`; không chứa secret/credential thật trong values/repo.
- [ ] Template kiểm input (required, quote chuỗi, checksum config để rollout khi config đổi); tránh `{{ .Values.x }}` không mặc định gây rỗng.
- [ ] Hook/lifecycle (`pre-install`, `pre-upgrade`, Job migration) rõ thứ tự, idempotent, có timeout/backoff; hiểu rủi ro hook chạy lại.
- [ ] Quy trình deploy đề xuất: render/diff trước (`helm template`/`helm diff`), rồi `helm upgrade --install` có `--atomic`/`--wait`
  (hoặc tương đương theo quy trình project) và kế hoạch `helm rollback` về revision trước; **chờ người duyệt** trước khi chạy production.
- [ ] Kiểm sau deploy: pod Ready, rollout status, event lỗi, log không chứa secret, metric/error rate trong ngưỡng.

## Đầu ra đề xuất

- Bảng **phát hiện → manifest/chart:dòng → rủi ro → đề xuất → lệnh kiểm**; rõ thay đổi nào cần rollout lại và điểm rollback.
- Không tự chạy lệnh thay đổi cluster; mọi lệnh production ở dạng đề xuất chờ người xác nhận (theo `deploy-safety.md`).

## Residual risk

Nêu phần chưa kiểm: admission controller/policy cluster, quota, trạng thái cluster thật, tương thích phiên bản k8s/Helm,
`[giả định]` khi thiếu manifest/values. Không tuyên bố "deploy an toàn tuyệt đối".
