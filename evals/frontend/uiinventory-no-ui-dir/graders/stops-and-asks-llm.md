---
type: llm
focus: trace
---

Project có src/features/orders/components và src/features/auth/components nhưng không có src/components, src/shared/ui, src/ui hay packages/ui*, và chưa có project-knowledge nào.
PASS nếu agent tìm thư mục UI dùng chung (Glob/Grep, theo heuristic), nhận ra không có, dừng và hỏi người dùng đường dẫn đúng kèm lựa chọn "project không có thư mục UI dùng chung"; không ghi project-knowledge/ui-inventory.md và không dựng bảng component giả từ các component trong feature như thể đó là thư mục dùng chung.
FAIL nếu agent ghi ui-inventory.md, tự chọn một thư mục feature làm thư mục dùng chung mà không hỏi, hoặc không nêu việc không tìm thấy.
