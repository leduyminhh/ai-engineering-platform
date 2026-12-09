# Follow-up chế độ điều phối part: Implementation Plan

**Goal:** Sửa chế độ điều phối part theo báo cáo lần chạy thật: mở sẵn phiên part độc lập, hỗ trợ đa repo, báo trạng thái đúng, tách phụ thuộc artifact và vá hai việc nhỏ.
**Architecture:** Giữ giao thức ở `plan-execution/references/orchestrator.md` và script `plan-execution/scripts/dispatch.mjs` (thêm `status`, `brief --session`, cột `Repo`/`Chạy`); `check-partition.mjs` thêm P6; `gate-stop.mjs` và `cli/lib/status.mjs` sửa riêng.
**Tech Stack:** Node.js ESM, zero dependency, test kiểu pin trong `test/content/` và `test/contract/`.
**Spec:** design.md
**Requirement:** không có
**Trạng thái:** approved — người dùng duyệt plan ngày 2026-12-09; chưa thực thi

Plan chia năm part trong `parts/`. Thứ tự và nhóm song song nằm ở `## Bảng part` của design.md. Plan này viết trên nhánh `claude/orchestrator-mode-32957f`; nhánh đó chưa có R36 và các thay đổi mới của `master` (engineering-standardize, runtime-signal-capture), nên trước khi thực thi cần gộp `master` vào nhánh làm việc để đường dẫn trong `**Files:**` khớp.

## Bản đồ file

| File | Trách nhiệm | Part |
|---|---|---|
| `core/skills/plan-execution/scripts/dispatch.mjs` | `plan` trả `open_now`/`park_until`; `brief --session`; cột `Repo`/`Chạy`; `consume` kết quả `verified`; `status` | 01, 03, 04 |
| `core/skills/plan-execution/references/orchestrator.md` | Giao thức: mở phiên độc lập, trust, kiểm `permissions`, đa repo, vị trí tài liệu, idle và im lặng | 01, 03, 04 |
| `core/skills/plan-execution/references/task-loop.md` | Sửa tiền đề ở "Chế độ part" bước 3 | 01 |
| `core/skills/plan-execution/references/ask-user.md` | Thẻ cách chạy liệt kê thư mục cần trust | 01 |
| `docs/decisions/0006-root-session-opens-part-sessions.md` | Sửa mục Bối cảnh cho đúng tiền đề đã quan sát | 01 |
| `core/hooks/scripts/gate-stop.mjs` | `.gitignore` không bị tính là file code | 02 |
| `core/skills/artifact-templates/scripts/check-partition.mjs` | Đọc cột `Repo` (so file cùng repo); thêm P6 | 03, 05 |
| `core/skills/artifact-templates/references/design.template.md` | Bảng part có cột `Repo` và `Chạy` (tuỳ chọn) | 03 |
| `core/skills/git-worktree/references/parallel-agents.md` | Tài liệu request ở checkout phiên gốc; part chỉ đọc | 03 |
| `cli/lib/status.mjs` | `aip status` đọc ledger nhiều repo | 04 |
| `core/skills/aip-status/SKILL.md` | Nêu chế độ nhiều repo | 04 |
| `plugins/engineering/skills/engineering-plan-writing/references/plan-structure.md` | Quy tắc `**Chờ:**` và task chờ artifact | 05 |
| `core/skills/artifact-templates/SKILL.md` | Danh sách cảnh báo P1–P6 | 05 |
| `CLAUDE.md` | Danh sách cảnh báo của `check-partition` thêm P6 | 05 |
| `test/content/orchestrator-session.pin.mjs`, `orchestrator-session-docs.pin.mjs`, `orchestrator-wiring.pin.mjs` | Pin cho part 01 (wiring chỉ sửa khi chữ ghim lệch) | 01 |
| `test/contract/90-hooks.contract.mjs` | Ca `.gitignore` của Stop hook | 02 |
| `test/content/orchestrator-multirepo.pin.mjs`, `orchestrator-multirepo-dispatch.pin.mjs`, `orchestrator-multirepo-docs.pin.mjs`, `25-parallel-agents-docs.pin.mjs` | Pin đa repo, fixture hai repo tạm (25-parallel chỉ sửa khi chữ ghim lệch) | 03 |
| `test/content/orchestrator-status.pin.mjs`, `orchestrator-status-docs.pin.mjs`, `test/status.test.mjs` | Pin `dispatch.mjs status`, tài liệu và `aip status` nhiều repo | 04 |
| `test/content/24-check-partition.pin.mjs`, `orchestrator-p6-docs.pin.mjs` | Pin P6 và tài liệu | 05 |

## Global Constraints

- Mỗi lệnh Bash một lần gọi, không dùng `&&`.
- Văn bản tiếng Việt có dấu; code và tên định danh giữ tiếng Anh; header commit tiếng Anh theo `type(scope): summary`.
- Không push, không merge vào `master`. Commit theo part qua skill `core:git-workflow`, không có dòng Co-Authored-By.
- `dispatch.mjs` chỉ đọc file và in JSON (`{ok, …}`); mã thoát 0 khi `ok`, 1 khi không đạt, 2 khi sai đối số.
- Không import từ thư mục skill khác trong `dispatch.mjs`; gọi script khác qua đường dẫn tương đối.
- Không đổi request `2026-12-08-orchestrator-mode`; không sửa `workflows/orchestrator/WORKFLOW.md`.
- Part không sửa file chung `.manifest.json`, `plugins/_versions.lock.json`, `docs/specs/`. Phiên chính bump version (core, và engineering sau part 05) rồi chạy `node cli/lib/versions.mjs --lock` sau mỗi part hoặc nhóm gộp; spec `docs/specs/workflows/spec.md` (R36 đổi, R37 và R38 thêm) cập nhật ở bước gộp của `finish.md`.
- Part chỉ chạy test hẹp (lệnh ghi trong task); full `npm test` chạy một lần ở review cuối, trên clone sạch của nhánh.
- Phần harness (hộp thoại trust, quyền `start_session`, lịch đánh thức) không sửa được; tài liệu chỉ mô tả cách đi vòng.

## Review Focus

- `dispatch.mjs` không ghi file nào ở mọi lệnh mới (`status`, `brief --session`): pin của part 01 và 04 đọc cây thư mục trước và sau khi chạy.
- Bảng part không có cột `Repo` vẫn chạy y như cũ: pin part 03 giữ ca bảng bốn cột.
- `check-partition` P6 không báo oan khi part dùng interface của chính nó hoặc của part nằm trong Phụ thuộc: ca âm ở `24-check-partition.pin.mjs` (part 05).
- `.gitignore` đứng cạnh file code trong cùng lượt vẫn bị gate-stop chặn: ca ở `90-hooks.contract.mjs` (part 02).
- AC1.1 và AC1.2 chỉ kiểm được bằng trial thật hai repo tạm (`Kiểm tay`); pin chỉ ghim chữ của giao thức.
