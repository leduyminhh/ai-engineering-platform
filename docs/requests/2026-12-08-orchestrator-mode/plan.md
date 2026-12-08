# Chế độ điều phối part: Implementation Plan

**Goal:** Thêm chế độ điều phối part vào `plan-execution`: phiên brainstorming làm root, chia part, giao worker, kiểm kết quả rồi chọn bước kế.
**Architecture:** Giao thức ở `plan-execution/references/orchestrator.md`; script `plan-execution/scripts/dispatch.mjs` đọc file và in JSON; brainstorming chỉ thêm điểm nối sau khi duyệt plan.
**Tech Stack:** Node.js ESM, zero dependency, test kiểu pin trong `test/content/`.
**Spec:** design.md
**Requirement:** không có
**Trạng thái:** approved — người dùng duyệt plan ngày 2026-12-08; chưa thực thi

Plan này chia thành năm part trong `parts/`. Mỗi part có plan riêng với task, `**Kind:**`, `**TDD:**`, `**Phủ AC:**`, `**Files:**`. Thứ tự và nhóm song song nằm ở `## Bảng part` của design.md.

## Bản đồ file

| File | Trách nhiệm | Part |
|---|---|---|
| `core/skills/plan-execution/references/orchestrator.md` | Giao thức chế độ điều phối part | 01 |
| `core/skills/plan-execution/scripts/dispatch.mjs` | `plan`, `brief`, `consume`, `next` | 02 |
| `test/content/orchestrator-dispatch.pin.mjs` | Test cho `dispatch.mjs` | 02 |
| `core/skills/brainstorming/SKILL.md` | Điểm nối sang chế độ sau khi duyệt plan | 03 |
| `core/skills/brainstorming/references/orchestrator-handoff.md` | Điều kiện vào chế độ, nội dung khối bàn giao | 03 |
| `core/skills/plan-execution/SKILL.md` | Mục "Chế độ điều phối part" trỏ tới giao thức | 04 |
| `core/skills/plan-execution/references/task-loop.md` | Trỏ từ "Chế độ part" sang giao thức | 04 |
| `test/content/orchestrator-wiring.pin.mjs` | Pin chuỗi văn bản của giao thức và điểm nối | 04 |
| `core/principles/workflow-output-contract.md` (mục aip-report) | Đổi `status=complete` thành `status=completed` | 05 |
| `core/skills/plan-execution/scripts/result-check.mjs` | Bộ `status` của dòng aip-report: `completed \| blocked \| failed` | 05 |
| `core/skills/plan-execution/references/inline.md` (dòng nói về aip-report) | Đồng bộ chữ `completed` | 05 |
| `test/content/56-result-check.pin.mjs` | Sửa fixture và thêm ca status=complete bị từ chối (không tạo file mới) | 05 |

## Global Constraints

- Mỗi lệnh Bash một lần gọi, không dùng `&&`.
- Văn bản tiếng Việt có dấu; code và tên định danh giữ tiếng Anh.
- Chỉ part 05 sửa `core/principles/workflow-output-contract.md` và `result-check.mjs`. Các part còn lại không sửa `workflows/orchestrator/WORKFLOW.md`, `docs/specs/`; các file đó thuộc bước gộp của phiên chính.
- Không push. Commit theo part qua skill `core:git-workflow`, không có dòng Co-Authored-By.
- Phần đụng `plan-execution/SKILL.md` và `references/task-loop.md` (part 04) chỉ bắt đầu sau khi phiên `engineering-standardize` merge (xem design, "Vùng chạm với phiên khác").

## Review Focus

- Mọi con số và tên cờ trong brief (`--max-turns`, `--max-budget-usd`, `--allowedTools`, `--permission-mode dontAsk`) khớp `using-aip/references/agents-in-ci.md`.
- `dispatch.mjs` không ghi file nào; chỉ in JSON.
- Không tạo định dạng báo cáo mới: chỉ dùng `agent_result` và `aip-report v1` có sẵn.
