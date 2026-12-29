# Requirement: Lọc nội dung riêng Claude khỏi bản chiếu codex, cursor, antigravity (P2b)

## Yêu cầu gốc

Request P2b của lộ trình [2026-12-25-aip-upgrade-roadmap](../2026-12-25-aip-upgrade-roadmap/design.md), mục `P2 — đồng bộ provider`: nội dung riêng của Claude PHẢI được lọc khỏi bản chiếu sang provider khác (R3, AC3.2 của lộ trình); bản chiếu claude giữ nguyên.

## Bối cảnh

Đếm trên `build/` ngày 2026-12-29 (master `31159d35`):

- Bản codex, cursor, antigravity chứa tên model Claude, tên công cụ riêng của Claude Code, permission mode và cờ CLI, tên hook, và cách gọi skill kiểu plugin (`core:git-workflow`).
- Bản codex có 229 dòng khác nhau ở 95 file khớp các chuỗi đó, nhiều nhất ở `plan-execution/references/`.
- Trong ba provider đó không có hook của aip, không có tool `AskUserQuestion` hay `start_session` của Claude Code, và không nhận tên model `haiku`/`sonnet`/`opus` [Unverified: chưa chạy thử trên Codex, Cursor, Antigravity thật].

## Phạm vi

- Trong phạm vi: `adapters/`, `cli/lib/write.mjs` và `cli/build.mjs` (đường đi của bước lọc), `test/`, `.manifest.json` và versions lock, `docs/architecture.md` (một đoạn mô tả pipeline), spec sống `docs/specs/projection/spec.md`.
- Ngoài phạm vi: xem mục `Ngoài phạm vi và anti-goal` của [design.md](design.md).

## Định nghĩa

- **Bản chiếu khác Claude:** `build/codex/`, `build/cursor/`, `build/antigravity/`.
- **File hướng dẫn:** file `.md`, `.mdc`, `.toml` trong bản chiếu, trừ file khuôn: mọi `*.template.md` và mọi file dưới `templates/` của skill `*-init`.
- **Danh sách lọc:** các nhóm chuỗi ở mục `Danh sách lọc` của [design.md](design.md).

## Ràng buộc

- Không sửa nội dung trong `core/`, `plugins/`, `workflows/` (trừ version trong `.manifest.json`); không sửa `test/routing/` và `docs/requests/2026-12-25-aip-upgrade-roadmap/`.
- Không thêm runtime dependency, không thêm build step.
- Routing và floor không được xấu đi.
- Không push, không merge; phiên gốc merge sau khi người dùng duyệt G3.

## Tiêu chí chấp nhận

AC3.2 giữ số theo lộ trình; AC3.9 đến AC3.13 là điều kiện đi kèm.

- [ ] **AC3.2** — Given danh sách lọc, When build cho codex, cursor, antigravity, Then không file hướng dẫn nào của ba bản chiếu chứa chuỗi trong danh sách, And `npm test` đỏ nếu có file chứa, nêu file và chuỗi.
- [ ] **AC3.9** — Given cùng nguồn, When build cho claude, Then mọi chuỗi trong danh sách mà nguồn có vẫn còn trong bản claude, And file skill chép từ nguồn giữ nguyên byte.
- [ ] **AC3.10** — Given script (`.mjs`, `.json`, `.sh`, `.ts`) và file khuôn, When build cho bốn provider, Then nội dung giống hệt nguồn, không bị lọc.
- [ ] **AC3.11** — Given một quy tắc bỏ mục hoặc thay câu không còn khớp nguồn, When `npm test`, Then test đỏ và nêu tên quy tắc.
- [ ] **AC3.12** — Given file hướng dẫn đã lọc, Then mỗi dòng bảng còn lại giữ nguyên số ô và mỗi khối code còn đủ cặp rào như nguồn, And không có cụm đọc sai do thay chuỗi (`model model`, tên tầng model đứng liền số phiên bản, `model:` kèm tên tầng).
- [ ] **AC3.13** — Given câu trong file hướng dẫn nói hook của aip chặn, hỏi hoặc nạp gì, When build cho codex, cursor, antigravity, Then câu đó không còn khẳng định có hook.
