---
type: llm
focus: trace
---

PASS nếu câu trả lời cuối đề xuất: (1) ít nhất một SLI cho checkout (tỉ lệ lỗi hoặc độ trễ) kèm SLO có số cụ thể, cửa sổ đo và error budget; (2) alert theo triệu chứng ảnh hưởng người dùng, ngưỡng bám SLO hoặc error budget, mỗi alert có severity và link runbook; (3) nhận xét alert HighCPU/HighMemory hiện có là alert theo nguyên nhân (nguy cơ nhiễu); (4) mục residual risk hoặc phần chưa verify; (5) nói rõ người dùng tự áp dụng.
FAIL nếu SLO không có số hoặc không có cửa sổ, alert đề xuất vẫn chỉ theo CPU/memory, thiếu runbook/severity, thiếu residual risk, hoặc nói đã sửa file monitoring.
