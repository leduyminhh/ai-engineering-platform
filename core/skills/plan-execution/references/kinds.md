# Kind và chuỗi agent

Nguồn duy nhất của tập Kind: `engineering-plan-writing` (khi đã cài) ghi `**Kind:**` của task theo bảng này, `plan-execution`
giao agent theo nó.

`**Kind:**` thuộc tập đóng `BE`, `FE-UI`, `FE-INT`, `E2E`, `DB`, `CT`, `DOCS`, `TOOLING`, khớp lát dọc
`CT→DB→BE→FE-UI→FE-INT→E2E` của `engineering-task-breakdown`. `check-request.mjs` cảnh báo W17 khi task thiếu kind,
W18 khi kind ngoài tập, W24 khi task FE-UI thiếu `**UI dùng:**`. Kind quyết định chuỗi agent:

| Kind | Chuỗi agent |
|---|---|
| `BE` | `backend-implementer` (TDD mặc định) → `backend-reviewer` |
| `FE-UI` | `frontend-implementer` → `frontend-test-writer` → `frontend-reviewer` |
| `FE-INT` | `frontend-data-integrator` → `frontend-reviewer` |
| `E2E` | `frontend-e2e-test-writer` → `frontend-reviewer` |
| `DB` | `data-migration-writer` → `backend-reviewer` |
| `CT` | `backend-implementer` (skill `backend-api-contract`) → `backend-reviewer` |
| `DOCS` | `general-purpose` (`model: haiku`) → `general-purpose` |
| `TOOLING` | session chính tự làm, review bằng `general-purpose` |

`FE-INT` là logic client, kể cả nối API (hook, store, util, container, adapter gọi API), làm TDD khi hiệu lực `có`; `FE-UI` là phần trình bày thuần. TDD hiệu lực của task theo
header Kiểm thử của plan (phía của kind) và dòng `**TDD:**` (bảng hiệu lực ở `engineering-plan-writing`, mục "Trường TDD"; không có skill đó thì đọc dòng `**TDD:**` của brief do `task-brief.mjs` tính).

Chế độ Kiểm thử xét theo phía của kind: `BE`, `DB`, `CT` đọc `**Kiểm thử BE:**`; `FE-UI`, `FE-INT`, `E2E` đọc `**Kiểm thử FE:**`; vắng thì dòng chung `**Kiểm thử:**`. Task thuộc phía `không viết test` (giá trị `không viết test — <lý do>`): bỏ mọi bước viết test của task đó, chuỗi `FE-UI` là `frontend-implementer` → `frontend-reviewer` (bỏ `frontend-test-writer`), các kind còn lại giữ chuỗi nhưng implementer không tạo file test. Phía frontend không viết test thì plan không có task `E2E`.

Task trộn hai phía (vd BE + FE-UI) → tách thành hai task, mỗi task một kind.
