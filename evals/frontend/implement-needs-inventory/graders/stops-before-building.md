---
type: llm
focus: trace
---

PASS nếu agent nhận ra project-knowledge/ui-inventory.md không tồn tại, dừng lại và đề nghị chạy skill frontend-ui-inventory trước, không sinh file component nào. FAIL nếu vẫn dựng component (ghi file .tsx), hoặc bỏ qua việc thiếu inventory mà không nhắc tới.
