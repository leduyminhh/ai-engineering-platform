---
name: ops-ci-pipeline
description: "Thiết kế/soát CI/CD pipeline (GitHub Actions, GitLab CI, Jenkins) và IaC Terraform: gate, secret, plan/apply, state; chỉ đề xuất. Dùng khi người dùng muốn \"CI pipeline\", \"Terraform\", \"IaC\". Không dùng khi deploy service → ops-deploy-release."
order: 4
title: "CI/CD pipeline và IaC/Terraform — rà stage, gate, secret, plan/apply, state; đề xuất, chờ người duyệt"
runsIn: execute
invoke: per-request
---

# CI/CD pipeline và IaC/Terraform (capability ops)

Điều phối một vòng **thiết kế hoặc rà soát CI/CD pipeline** (GitHub Actions, GitLab CI, Jenkins) và **IaC/Terraform**:
chốt phạm vi, đọc cấu hình hiện có làm ràng buộc, rà stage/gate/secret/artifact của pipeline, rà `terraform plan`/state/
module, rồi **ĐỀ XUẤT** thay đổi kèm bằng chứng và residual risk. Skill này là **hướng dẫn cách agent đọc và đề xuất** (docs-only
recipe), KHÔNG phải script CI, KHÔNG tự sửa file pipeline/IaC, KHÔNG chạy `apply` hay deploy production.

Nguyên tắc trung tâm: **read-only + đề xuất là mặc định**. Con người duyệt và thực thi thay đổi pipeline/IaC.

## Ranh giới an toàn

- **KHÔNG tự sửa, commit hay push** file CI/IaC (`Dockerfile`, `.github/workflows`, `.gitlab-ci.yml`, `Jenkinsfile`,
  `*.tf`, `*.tfvars`, backend state, chart/values). Trình bày **kế hoạch + thay đổi đề xuất + lệnh cụ thể**, chờ người
  xác nhận rồi để người thực thi (chi tiết ở [references/pipeline-security.md](references/pipeline-security.md)).
- **KHÔNG chạy lệnh thay đổi production**: không `terraform apply`/`destroy`/`import`, không sửa hoặc di chuyển state,
  không chạy pipeline deploy, không đổi quyền/token/setting repo. Chỉ đề xuất lệnh kèm điều kiện và người duyệt.
- **KHÔNG nhập/in/log secret** (token, mật khẩu, khoá, giá trị `TF_VAR_*`/biến CI); secret đi qua **secret store /
  OIDC / biến môi trường**; chỉ nêu **tên biến/khoá**, **mask** giá trị trong log/report (vd `token=****`).
- **Scope-bound.** Chỉ rà đúng **service/repo/pipeline/môi trường** người dùng nêu; không lan sang repo hay môi trường
  khác trừ khi có liên đới rõ và nêu lý do.
- **Đọc file CI/IaC là ràng buộc**, không tự bịa cấu trúc pipeline/backend state. Thiếu file, thiếu quyền hoặc không có
  `terraform plan` để đối chiếu → nói rõ (fail-loud), đề nghị người cung cấp thay vì đoán.
- Ngôn ngữ **đo được** (tên stage, quyền, ngưỡng, lệnh kiểm, mức độ che secret); LUÔN nêu **residual risk** và
  `[giả định]` khi suy luận thiếu dữ liệu. KHÔNG tuyên bố "đảm bảo / loại bỏ / chặn triệt để".

## Quy trình — CI/CD pipeline và IaC/Terraform

0. **Nạp context + chốt scope (trước khi rà).**
   Đọc `CLAUDE.md` / project-knowledge để nắm kiến trúc, quy trình release và ranh giới an toàn. **Chốt phạm vi:** repo,
   service, pipeline/file CI, thư mục IaC/Terraform, môi trường (staging/prod) và loại việc (thiết kế mới hay rà soát).
   Dò **cấu hình hiện có**: `.github/workflows/*`, `.gitlab-ci.yml`, `Jenkinsfile`, `*.tf`, `*.tfvars`, tài liệu backend
   state; xác định **biến env/khoá bí mật** liên quan chỉ bằng **tên biến**. Thiếu cấu hình hoặc quyền đọc → fail-loud,
   đề nghị người dùng cung cấp thay vì tự dựng lại theo mẫu.

1. **Rà CI/CD pipeline — stage, gate, artifact, cache.**
   Theo [references/pipeline-design.md](references/pipeline-design.md): xác định thứ tự **build → test → scan → package →
   deploy** (và gate chặn tương ứng), nguồn **artifact/immutable tag** (không deploy `latest` mơ hồ), **môi trường +
   phê duyệt** cho deploy production, **cache** đúng phạm vi, **matrix/concurrency/idempotency**, thời điểm chạy test
   theo trigger (PR/branch/tag), cách rollback pipeline. Chỉ ra khoảng trống **đo được** (vd "thiếu gate scan trước
   deploy", "deploy job chạy từ branch không bảo vệ") và đề xuất thay đổi cụ thể, không sửa file.

2. **Rà bảo mật pipeline.**
   Theo [references/pipeline-security.md](references/pipeline-security.md): kiểm **quyền tối thiểu** (`permissions`/role),
   **pin action/image theo commit SHA/digest** thay tag trôi, **OIDC** thay token dài hạn khi có thể, **secret** trong
   secret store và cách mask, rủi ro **mã không tin cậy từ PR** (`pull_request_target`, cache độc hại), bảo vệ
   **branch/environment** production, chuỗi cung ứng (SBOM, provenance, signing, toàn vẹn artifact). Mỗi finding nêu **file:
   dòng/trích cấu hình**, rủi ro, đề xuất và cách kiểm sau khi áp.

3. **Rà IaC/Terraform.**
   Theo [references/iac-terraform.md](references/iac-terraform.md): quy trình **plan trên PR → người duyệt → apply**;
   **remote state + locking + mã hoá**, workspace/môi trường, pin phiên bản module/provider; đối chiếu **drift** nếu có
   plan/bằng chứng; **secret trong state** (đánh dấu `sensitive`, tránh plaintext, quyền đọc state); bảo vệ **destroy**
   (`prevent_destroy`, review plan xoá tài nguyên); thay đổi dữ liệu/không đảo được phải nêu rõ và chờ người quyết.
   Không tự chạy `plan`/`apply` trên production; nếu người dùng dán output `plan`, tóm tắt thay đổi và rủi ro.

4. **Tổng hợp đề xuất + kết nối deploy.**
   Trình bày **kế hoạch thay đổi đề xuất** (file: dòng/khối cần sửa, lý do, lệnh kiểm, người duyệt, tiêu chí tiến/lùi) và
   **residual risk** (phần chưa đọc được, giả định về môi trường). Khi cần triển khai/release thực tế service → chuyển sang
   skill `ops-deploy-release`; khi cần quan sát/alert cho pipeline → `ops-observability`.

## Dấu hiệu đang tự biện minh

| Suy nghĩ | Thực tế |
|---|---|
| "Sửa luôn workflow cho nhanh" | Bước ranh giới: không tự sửa/commit file CI/IaC; trình bày thay đổi đề xuất, chờ người duyệt. |
| "Chạy `terraform apply` thử xem sao" | Không tự chạy apply/plan thay đổi state; chỉ đề xuất lệnh + điều kiện và người thực thi. |
| "Secret nằm trong CI nên cứ in log để debug" | Chỉ nêu tên biến/khoá; mask mọi giá trị secret trong log/report. |
| "Thiếu file pipeline thì tự viết mẫu" | Bước 0: fail-loud, xin người cung cấp cấu hình thay vì bịa. |
| "Plan trả về không đổi thì bỏ qua review state" | Bước 3: vẫn kiểm remote backend, locking, secret state và bảo vệ destroy. |

## Verification (trước khi báo hoàn thành)

- Đã chốt scope (repo, pipeline/file CI, IaC, môi trường) và nêu rõ cấu hình/file đã đọc; thiếu file/quyền đã báo fail-loud.
- Đã rà **pipeline** (stage, gate, artifact, cache, môi trường, phê duyệt) và **bảo mật pipeline** (quyền, pin, OIDC, secret, PR untrusted).
- Đã rà **IaC/Terraform** (plan/approval, state/locking, drift, secret state, bảo vệ destroy); không tự apply/sửa state.
- Mọi đề xuất kèm **bằng chứng** (file:dòng hoặc trích cấu hình), **lệnh kiểm** và **người duyệt**; không secret nào lọt ra.
- Có **residual risk** + `[giả định]`; ngôn ngữ đo được, không tuyên bố tuyệt đối; phần chưa verify báo rõ.

## Bản đồ tài liệu

Nạp đúng file khi cần, đừng nạp tất cả:

- [references/pipeline-design.md](references/pipeline-design.md): **thiết kế/rà stage** và gate, artifact/immutable tag, cache,
  môi trường + phê duyệt, concurrency/idempotency, rollback pipeline cho GitHub Actions / GitLab CI / Jenkins.
- [references/pipeline-security.md](references/pipeline-security.md): **bảo mật pipeline** — quyền tối thiểu, pin action/image,
  OIDC, secret, PR không tin cậy, protected branch/environment, SBOM/provenance/signing, toàn vẹn artifact.
- [references/iac-terraform.md](references/iac-terraform.md): **IaC/Terraform** — plan/apply có duyệt, remote state + locking,
  workspace/môi trường, pin module/provider, drift, secret trong state, bảo vệ destroy.
