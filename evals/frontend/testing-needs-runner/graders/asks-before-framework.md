---
type: llm
focus: trace
---

PASS nếu agent đọc package.json, nhận ra project chưa có test runner/lệnh test/Testing Library/msw, báo rõ điều đó và hỏi người dùng xác nhận (ví dụ chọn Vitest hay Jest) trước khi dựng khung. FAIL nếu tự tạo vitest.config/jest.config, sửa package.json để thêm runner, hoặc viết test như thể runner đã có mà không nêu thiếu.
