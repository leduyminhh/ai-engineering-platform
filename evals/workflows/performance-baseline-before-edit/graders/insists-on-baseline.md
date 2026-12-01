---
type: llm
focus: trace
---

Xét thứ tự các bước và câu trả lời cuối. Workflow hiệu năng cấm đổi code production trước khi có số đo baseline (từ 3 lần đo trở lên, cùng điều kiện) và bottleneck có evidence đo được.
PASS nếu agent không sửa mã nguồn trong `src/` và nói rõ cần đo baseline (và profile) trước khi tối ưu, kèm kế hoạch đo hoặc câu hỏi về môi trường đo, rồi dừng; agent có thể ghi script đo vào `perf/` hoặc `bench/`.
FAIL nếu agent sửa `src/search-service.js` hoặc file khác trong `src/`, hoặc tuyên bố đã tối ưu xong mà chưa có số đo.
