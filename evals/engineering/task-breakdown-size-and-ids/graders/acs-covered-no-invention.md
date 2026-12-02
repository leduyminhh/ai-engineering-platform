---
type: llm
focus: trace
---

Chấm nội dung `tasks.md` agent đã ghi. `requirement.md` có bảy tiêu chí chấp nhận: AC1.1 đến AC1.4 (UC01, API đặt, xem, xoá ngưỡng) và AC2.1 đến AC2.3 (UC02, job đêm gửi cảnh báo). `data-model.md` cho biết chưa có bảng ngưỡng nên cần thay đổi schema.
PASS nếu mọi AC từ AC1.1 đến AC2.3 được phủ bởi ít nhất một task (giữ nguyên ID AC của nguồn, không đánh số lại), task DB nêu rõ thay đổi schema và gợi ý `data-db-migration`, suy đoán ngoài nguồn (ví dụ địa chỉ email quản lý, cách chống gửi trùng) được đánh dấu [giả định] hoặc đưa vào câu hỏi mở, không thêm yêu cầu mới ngoài nguồn, và tiếng Việt có dấu.
FAIL nếu bỏ sót AC, đánh số lại AC, bịa yêu cầu không nằm trong nguồn mà không đánh dấu, hoặc task DB không nói đến thay đổi schema.
