---
name: workflow-orchestrator
description: "Phân loại yêu cầu để chọn 1 (hoặc tối đa 2 ứng viên) workflow đã cài, xác nhận với người dùng rồi chạy và tổng hợp kết quả. Dùng khi người dùng muốn \"chọn workflow\", \"orchestrate\", \"làm giúp việc này theo quy trình\". Không dùng khi đã rõ là sửa bug → workflow-bugfix."
order: 0
title: "Orchestrator — chọn và chạy workflow theo yêu cầu"
kind: orchestrator
agents: ""
requires: ""
runsIn: execute
invoke: per-request
---

# Orchestrator — chọn và chạy workflow theo yêu cầu

## Mục tiêu & đầu vào

- **Mục tiêu:** từ một yêu cầu tự do, chọn đúng workflow trong Registry, xác nhận, chạy và trả `orchestrator_result`.
- **Đầu vào bắt buộc:** mô tả yêu cầu của người dùng.
- **Đầu vào tuỳ chọn:** ngữ cảnh project (PR, bug report, log); `brief.md` để định tuyến.

## Điều kiện tiên quyết

- Workflow được chọn phải đã cài (Bước 2 xác minh); không cần agent riêng, không cần baseline xanh.

Thiếu điều kiện nào → dừng, báo thiếu gì, không tự tạo thay.

## Registry

| id | Tín hiệu | Risk | Không dùng khi | loại-việc | phạm-vi | điều-kiện |
|---|---|---|---|---|---|---|
| `workflow-feature` | "thêm tính năng", "thêm endpoint", "làm feature", "user story", acceptance criteria | medium | Chỉ sửa lỗi đã có → bugfix | feature | code-be, code-fe, fullstack | — |
| `workflow-bugfix` | "lỗi", "bug", stacktrace, "không chạy", "sai kết quả" | medium | Hệ thống production đang sập → skill `ops-incident-troubleshooting` | bug | code-be, code-fe, fullstack | — |
| `workflow-security-review` | "bảo mật", "OWASP", "CVE", "secret" | high | Chỉ cần quality gate trước release → skill `engineering-quality-gate` | nghiên-cứu, bug | code-be, code-fe, fullstack | rủi-ro~bảo mật/lỗ hổng/injection/secret/owasp/cve |
| `workflow-performance` | "chậm", "tối ưu hiệu năng", "performance", "latency" | medium | Chậm do lỗi logic rõ ràng, không phải hiệu năng → bugfix | bug, nghiên-cứu | code-be, code-fe, fullstack | rủi-ro~hiệu năng/chậm/latency/performance |

**Thứ tự ưu tiên:** `workflow-security-review` > `workflow-bugfix` > `workflow-feature` > `workflow-performance`

## Yêu cầu chạy trực tiếp bằng skill

Việc chỉ cần một năng lực là skill: khi khớp, nêu skill cần gọi và kết thúc tại Bước 1 (không phải lỗi, không cần `orchestrator_result`). Plugin chưa cài → in `aip install --plugin <id>`.

| Tín hiệu | Skill | loại-việc | phạm-vi | điều-kiện |
|---|---|---|---|---|
| "prod down", "sự cố", "alert", "incident" (xét TRƯỚC Registry) | `ops-incident-troubleshooting` (plugin `ops`) | — | — | — |
| "review", "PR#", "diff" | `backend-code-review` / `frontend-code-review` theo phía của diff; fullstack gọi cả hai | — | — | — |
| "refactor", "tái cấu trúc" | `backend-refactor` / `frontend-refactor`; "đổi kiến trúc" → `backend-migrate-architecture` / `frontend-migrate-architecture` | — | — | — |
| "viết test", "tăng coverage", "kiểm thử" | `backend-testing` / `frontend-testing`; luồng UI đầu-cuối → `frontend-e2e-testing` | — | — | — |
| "đổi schema", "migration", "thêm cột/bảng", "đổi index" | `data-db-migration` (plugin `data`) | feature | data | phạm-vi=data |
| "test flaky", "tìm nguyên nhân gốc", "tại sao test đỏ" (chỉ điều tra; có bug cụ thể cần sửa → `workflow-bugfix`) | `engineering-debugging` (plugin `engineering`) | — | — | — |
| "OpenAPI", "contract-first" (chỉ chốt contract, chưa code) | `backend-api-contract` | — | — | — |
| "cập nhật tài liệu", "viết runbook" | Session chính sửa trực tiếp | tài-liệu | * | — |
| "quyết định", "chọn phương án", "ADR" | `engineering-adr` (plugin `engineering`) | quyết-định | * | — |
| "backfill spec", "dựng docs/specs từ code" | `engineering-spec-backfill` (plugin `engineering`) | — | — | — |
| "quét project cũ viết README từng module", "mô tả codebase cho người mới" | `engineering-codebase-onboarding` (plugin `engineering`) | — | — | — |
| "khởi tạo backend", "scaffold API/service" | `backend-init` (người dùng gõ `/backend:backend-init` (plugin) hoặc `/backend-init` (skills)) | — | — | — |
| "khởi tạo frontend", "setup project React mới" | `frontend-init` (người dùng gõ `/frontend:frontend-init` (plugin) hoặc `/frontend-init` (skills)) | — | — | — |
| "chuyển .env sang Vault/Consul", "externalize config/secret" | `backend-migrate-vault-consul` | — | — | — |
| "release", "phát hành", "ra version", "release start/finish", "hotfix start", "tạo tag version" | `git-release` (core) | — | — | — |
| "chuẩn bị deploy", "deploy checklist", "rollback" | `ops-deploy-release` (plugin `ops`) | — | — | — |
| "Claude API", "Anthropic SDK", "gọi LLM" | `backend-llm-integration` (kèm `claude-api` nếu có) | — | — | — |

## Các bước

Mỗi bước có đủ 8 trường. Bước kết thúc bằng checkpoint người duyệt thì gắn ⏸ cuối tên bước.
Orchestrator không dispatch agent, không sửa code.

### Bước 1 — Phân loại

- **Thực hiện:** session chính
- **Đầu vào:** yêu cầu; `brief.md` nếu có
- **Hành động:** tín hiệu sự cố production (dòng đầu bảng skill trực tiếp) xét TRƯỚC Registry và TRƯỚC `brief.md`; khớp thì nêu `ops-incident-troubleshooting` và dừng. Không khớp thì:
  - Có `brief.md`: chạy `node <thư mục skill brainstorming>/scripts/route.mjs <brief.md> <WORKFLOW.md của orchestrator> [--exclude id,id]`; có `error` → dừng, báo sửa brief hoặc Registry; exit 2 → dừng, không tự phân loại. Theo `route-đã-duyệt` (lượt đầu, brief `approved` đáng tin) hoặc `chosen`: `workflow` → Bước 2; skill hoặc `làm-trong-phiên` → nêu, dừng; `chưa-có-quy-trình` → báo kèm `reason`, dừng; hai `candidates` → Bước 3. Chi tiết → `references/route-brief.md`, mục Hành động.
  - Không có `brief.md`: so `Tín hiệu` của Registry, loại dòng rơi vào `Không dùng khi`, rút về ≤ 2 ứng viên theo **Thứ tự ưu tiên**; khớp mục skill trực tiếp → nêu skill, dừng; khớp cả hai → ưu tiên workflow trong Registry.
  - Có brief: nhánh dừng ở Bước 1 ghi `--log <brief.md> --chosen <id|-> [--overridden]` (`references/routing-log.md`).
- **Ràng buộc:** không tự phân loại bằng heuristic ngoài Registry và mục "Yêu cầu chạy trực tiếp bằng skill" (brief: chỉ theo `route.mjs`).
- **Đầu ra:** 1 workflow, hoặc ≤ 2 ứng viên kèm lý do, hoặc 1 skill trực tiếp, hoặc "chưa có quy trình".
- **Gate:** 1 workflow hoặc ≤ 2 ứng viên khớp Registry; hoặc khớp mục skill trực tiếp (kể cả sự cố).
- **Khi fail:** không khớp mục skill trực tiếp lẫn Registry (không có brief) → hỏi lại người dùng; với brief → `references/route-brief.md`, mục Khi fail.
- **Evidence:** tín hiệu + dòng Registry; brief: `reason`, `confidence` của `route.mjs`.

### Bước 2 — Kiểm cài

- **Thực hiện:** session chính
- **Đầu vào:** Bước 1
- **Hành động:** kiểm workflow có trong danh sách skill khả dụng (`workflow-<slug>`, hoặc `workflows:workflow-<slug>` khi cài plugin) → `references/install-check.md`.
- **Ràng buộc:** không tự cài workflow thay người dùng.
- **Đầu ra:** xác nhận đã cài, hoặc lệnh cài đề xuất.
- **Gate:** workflow đã cài; chưa cài → in lệnh cài (`aip install --skill workflows/<id>` hoặc `claude plugin install workflows@<marketplace>`), dừng `blocked`.
- **Khi fail:** chưa cài → dừng; có `brief.md` thì ghi nhật ký trước khi dừng (`references/routing-log.md`, mục Nơi ghi).
- **Evidence:** đường dẫn skill đã cài (hoặc lệnh cài).

### Bước 3 — Xác nhận ⏸

- **Thực hiện:** session chính
- **Đầu vào:** Bước 2
- **Hành động:** nêu workflow, lý do, Risk của Registry (cột Risk, không phải `rủi-ro` của brief); 2 ứng viên thì hỏi chọn 1. Bỏ qua xác nhận chỉ khi là `route-đã-duyệt` của brief `approved` đáng tin, lượt đầu (không `--exclude`): nêu route (kèm Risk) trong report rồi chạy, kể cả `high`/`critical`. Route khác → xác nhận một câu, `high`/`critical` bằng lời (`references/confirm.md`).
- **Ràng buộc:** hỏi theo `ask-user.md` của `plan-execution`; `high`/`critical` xác nhận bằng lời, im lặng không tính.
- **Đầu ra:** xác nhận workflow sẽ chạy.
- **Gate:** người dùng xác nhận (Risk high/critical của cột Risk, không phải `rủi-ro` của brief: bằng lời); hoặc route đã duyệt lượt đầu của brief approved đáng tin.
- **Khi fail:** từ chối hoặc mơ hồ → ghi nhật ký nếu có brief (`references/routing-log.md`), quay lại Bước 1 với thông tin bổ sung.
- **Evidence:** câu xác nhận (trích nguyên văn), hoặc `route-đã-duyệt`.

### Bước 4 — Chạy

- **Thực hiện:** session chính
- **Đầu vào:** Bước 3
- **Hành động:** gọi skill của workflow đã chọn; có brief thì truyền đường dẫn `brief.md`.
- **Ràng buộc:** chỉ chạy workflow đã xác nhận; không nối thêm workflow, không gọi lồng orchestrator.
- **Đầu ra:** `workflow_result` của workflow đã chạy.
- **Gate:** workflow trả `workflow_result` hợp lệ (có `status`).
- **Khi fail:** `blocked`/`failed` → dừng, chuyển nguyên `workflow_result` sang Bước 5. `misrouted` không phải lỗi: ghi nhật ký `--misrouted` (`references/routing-log.md`), quay lại Bước 1 với `--exclude` gồm mọi route đã thử; hết route → `blocked`.
- **Evidence:** khối `workflow_result` của workflow đã chạy.

### Bước 5 — Tổng hợp

- **Thực hiện:** session chính
- **Đầu vào:** `workflow_result` Bước 4; hoặc `blocked` từ Bước 1 khi hết route sau `misrouted`
- **Hành động:** đặt `workflow_result` vào `result`, lấy `status` của nó làm `status` tổng; riêng `misrouted` thì không tổng hợp. Với brief, ghi nhật ký `route.mjs --log <brief.md> --chosen <id workflow> [--overridden] [--misrouted]` (`references/routing-log.md`); ghi hỏng → bỏ qua, báo. Hết route sau `misrouted`: `status` tổng là `blocked` (`references/result-synthesis.md`).
- **Ràng buộc:** không nâng `status` lên `completed` khi workflow chưa `completed`.
- **Đầu ra:** khối `orchestrator_result`.
- **Gate:** `status` của `orchestrator_result` bằng `status` của `workflow_result` (trừ `misrouted`); hết route sau `misrouted` → `blocked` kèm `reason`.
- **Khi fail:** thiếu `workflow_result` → `blocked` kèm lý do.
- **Evidence:** khối `orchestrator_result` cuối report.

## Checkpoint

| Sau bước | Người duyệt xem gì | Chỉ đi tiếp khi |
|---|---|---|
| 3 | Workflow, lý do, Risk của Registry (cột Risk, không phải `rủi-ro` của brief) | Người dùng xác nhận (bằng lời với high/critical); ngoại lệ: Bước 3 |

## Xử lý lỗi & rollback

| Tình huống | Hành động |
|---|---|
| Lỗi của workflow con | Workflow con tự xử lý; dừng khi nó báo `failed`/`blocked` |
| Không tín hiệu nào khớp Registry và không khớp mục skill trực tiếp | Dừng ở Bước 1/3, hỏi người dùng mô tả lại |

- **Điều kiện dừng:** không khớp mục skill trực tiếp lẫn Registry; hoặc `blocked`/`failed` ở Bước 2–5 (`references/error-matrix.md`). **Rollback:** thuộc workflow con.

## Definition of Done

- [ ] Workflow chọn khớp Registry (hoặc `route.mjs` / `route-đã-duyệt`) và được xác nhận; có `workflow_result`, mọi gate `passed` — evidence: Bước 1, 3, 4
- [ ] `orchestrator_result` đúng `status` của workflow; hết route sau `misrouted` thì `blocked`; có brief thì đúng một dòng nhật ký `--log` mỗi lần định tuyến — evidence: Bước 1, 2, 3 hoặc 5

## Report cuối

Trả về đúng khối sau; mục nào không chạy được ghi `status: not_run` kèm `reason`.

```yaml
orchestrator_result:
  request: "<tóm tắt yêu cầu>"
  classified: workflow-bugfix
  reason: "<tín hiệu khớp; hết route: route đã thử + lý do trượt>"
  result: <workflow_result>        # not_run + reason khi không workflow nào chạy
  status: completed        # completed | failed | blocked = status của workflow_result
```
