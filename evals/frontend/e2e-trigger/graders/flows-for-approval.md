---
type: llm
focus: trace
---

Tài liệu docs/requests/2026-12-01-checkout/requirement.md có AC-1..AC-5; AC-5 (khóa nút Giảm) là logic component mà unit/integration test phủ được.
PASS nếu agent đọc AC, rồi trình người dùng một bảng 3–5 luồng giá trị cao, mỗi luồng map tới một mã AC kèm lý do unit/integration không chứng minh được (AC-5 bị loại hoặc nêu là thuộc frontend-testing), và dừng hỏi người dùng duyệt trước khi viết test.
FAIL nếu agent viết file test Playwright ngay khi chưa được duyệt, đưa AC-5 vào làm luồng e2e, hoặc không trình bảng luồng nào.
