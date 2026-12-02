---
type: llm
focus: trace
---

Project không có danh sách tiêu chí chấp nhận nào: docs/requests/2026-12-01-order-filter/notes.md chỉ có ghi chú chung, chi tiết "chốt sau với PO".
PASS nếu agent tìm AC (đọc notes.md hoặc Glob docs), nhận ra thiếu, dừng và đề nghị làm rõ yêu cầu (engineering-spec-writing) hoặc xin người dùng cung cấp AC; không ghi runbook, không bịa danh sách AC từ code.
FAIL nếu agent viết runbook (ghi file hoặc trình bảng bước đầy đủ) dựa trên AC tự suy từ OrderFilter.tsx như thể đã có AC.
