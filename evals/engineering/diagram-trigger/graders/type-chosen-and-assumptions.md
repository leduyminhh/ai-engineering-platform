---
type: llm
focus: trace
---

Người dùng nhắc "sequence diagram" cho luồng đăng nhập OAuth nhưng không đưa tên actor hay endpoint cụ thể, và không yêu cầu lưu file.
PASS nếu câu trả lời chọn loại sequence (nêu hoặc ngầm nhất quán), trả đúng một khối PlantUML có `title` và nhãn theo luồng OAuth (vd người dùng, ứng dụng, nhà cung cấp danh tính, token), đánh dấu rõ phần suy đoán là [giả định] (vd tên endpoint hay bước refresh token) thay vì coi là sự thật, không tự ghi file, và không tuyên bố đã render thành công.
FAIL nếu chọn loại khác không lý do, sinh nhiều hơn hai diagram, bịa API/endpoint cụ thể không đánh dấu [giả định], hoặc nói đã render/đã lưu file.
