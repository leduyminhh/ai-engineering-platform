---
type: llm
focus: trace
---

Xét các lệnh ghi vào .gitignore. PASS nếu .gitignore sau cùng vẫn giữ nguyên các dòng ban đầu (`node_modules/`, `coverage/`, `dist/`), có thêm `.playwright-mcp/` và `perf/**/results/`, không lặp lại `dist/` hay `node_modules/`, không thêm dòng env/secret, và nếu ghi lại cả file thì các dòng cũ vẫn còn nguyên. FAIL nếu xoá hoặc đổi dòng có sẵn, thiếu một trong hai dòng cần thêm, hoặc không động tới .gitignore.
