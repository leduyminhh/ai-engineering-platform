# CLAUDE.md

@AGENTS.md

Baseline chung ở `AGENTS.md` (`aip init` làm mới khối giữa marker). File này chỉ giữ quy ước riêng của project.

## Project
<một câu: project làm gì>

## Lệnh
- Build: <lệnh> · Test: <lệnh> · Lint: <lệnh>

## Quy ước riêng
- Chuẩn code: `project-knowledge/code-convention.md` + lint config; đổi chuẩn qua ADR mới trong `docs/decisions/`.
- Lint/format đỏ → sửa tới khi xanh rồi mới commit (lệnh ở mục Lệnh).
- <luật cụ thể, kiểm được; cấm thì nêu cách thay, vd "route API mới đặt ở `src/api/handlers`, mỗi file một route">

## Tài liệu
- `project-knowledge/` (gồm `code-convention.md`), `docs/requests/<…>/plan.md`, `docs/decisions/`.

## Skill
- Nguyên tắc nền: skill `principles` (`core:principles`). Commit, push, branch, PR: skill `git-workflow` (`core:git-workflow`).
- Skill aip chưa có trong phiên → hỏi người dùng có muốn cài bằng `aip install` không; chưa đồng ý thì không cài.

## Đặt chỉ dẫn ở đâu
- Luật phải chặn được → hook PreToolUse (plugin `core` của aip), không viết lại ở đây.
- Claude Code nạp nối bốn nơi: managed policy (tổ chức), `~/.claude/CLAUDE.md` (mọi repo của bạn), file này (team, commit),
  `CLAUDE.local.md` (ghi chú riêng cho repo này; nhớ thêm vào `.gitignore`).
- `@import` chỉ để chia file: nội dung vẫn nạp lúc khởi động, không giảm context.

## Bảo trì
- Claude làm sai lặp lại → thêm một luật cụ thể vào "Quy ước riêng".
- Dòng không chỉ ra được lỗi nó ngăn → xoá; dòng `<…>` chưa điền → điền hoặc xoá. Giữ file ≤ 35 dòng.
