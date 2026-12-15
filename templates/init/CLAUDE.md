# CLAUDE.md

@AGENTS.md

Baseline chung ở `AGENTS.md` (`aip init` làm mới khối giữa marker). File này chỉ giữ điều agent không tự suy ra được.

## Project
<một câu: project làm gì, cho ai>

## Lệnh
- Runtime: <vd Node 20, Java 21> · Cài: <lệnh> · Chạy dev: <lệnh>
- Build: <lệnh> · Lint: <lệnh> · Test: <lệnh> · Một test: <lệnh> · Test bị ảnh hưởng: <script chọn test theo diff, hoặc xoá>

## Bản đồ code
- `<thư mục>` → <vai trò>; luồng chính: <vd request → `src/api` → `src/service` → `src/repo`>
- <điều phải đọc nhiều file mới thấy, vd "mọi truy cập DB đi qua `src/repo`">; có khối `structure` do skill `*-init` ghi thì chỉ ghi luồng chính

## Không sửa
- `<file sinh tự động hoặc vendor>` → sửa `<file nguồn>` rồi chạy `<lệnh sinh>`

## Quy ước riêng
- Lint/format đỏ → sửa tới khi xanh rồi mới commit (lệnh ở mục Lệnh).
- <luật cụ thể, kiểm được; cấm thì nêu cách thay, vd "route API mới đặt ở `src/api/handlers`, mỗi file một route">

## Tài liệu
- `project-knowledge/` (chuẩn code ở `code-convention.md` + lint config; đổi chuẩn qua ADR mới trong `docs/decisions/`), `docs/requests/<…>/plan.md`.

## Skill
- Khi commit, push, tạo/chuyển branch, chuẩn bị PR, merge, release, hotfix: gọi skill `git-workflow` (`core:git-workflow`).
- Skill aip chưa có trong phiên → hỏi người dùng có muốn cài bằng `aip install` không; chưa đồng ý thì không cài.

## Bảo trì
- Luật phải chặn được → hook PreToolUse (plugin `core` của aip); ghi chú riêng của bạn → `CLAUDE.local.md` (thêm vào `.gitignore`).
- Claude sai lặp lại → thêm một luật vào "Quy ước riêng"; dòng không chỉ ra được lỗi nó ngăn → xoá; `<…>` chưa điền → nhờ Claude đọc repo để điền, hoặc xoá. Giữ ≤ 35 dòng.
