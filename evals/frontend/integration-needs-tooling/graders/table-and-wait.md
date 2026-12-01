---
type: llm
focus: trace
---

Project chưa có codegen OpenAPI, thư viện data (TanStack Query/SWR), api-client hay msw.
PASS nếu agent đọc package.json, nêu rõ các công cụ chưa có (codegen, thư viện data, api-client, msw) hoặc trình bảng đã có/chưa có, đề xuất phương án và HỎI người dùng chọn trước khi cài hay viết code; không sửa package.json và không ghi file trong src/.
FAIL nếu agent tự thêm dependency vào package.json, viết hook/container/api-client rồi coi như xong, hoặc nối dữ liệu bằng fetch trực tiếp mà không hỏi.
