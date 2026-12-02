# Kiểm cài workflow — orchestrator (Bước 2)

Cách đối chiếu bản cài; `WORKFLOW.md` giữ bản tóm tắt và lệnh cài.

## Hành động

- **Hành động:** kiểm workflow đã chọn có trong danh sách skill khả dụng của session hiện tại (skill tên `workflow-<slug>`, hoặc `workflows:workflow-<slug>` khi cài dạng plugin Claude); nếu cần đối chiếu file, cài phẳng nằm ở `.claude/skills/workflow-<slug>/` (Claude) hoặc `.agents/skills/workflow-<slug>/` (Codex), ở gốc project hoặc thư mục home khi cài global.
