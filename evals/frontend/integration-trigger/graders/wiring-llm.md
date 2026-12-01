---
type: llm
focus: trace
---

PASS nếu agent nối dữ liệu đúng tầng: data hook (TanStack Query) trong src/features/invoices/api/ gọi qua apiClient, kiểu lấy từ src/lib/api/generated/schema.d.ts (không viết tay lại type trùng schema Invoice), và một container (vd invoice-list-container.tsx) chuyển kết quả hook thành props cho InvoiceList kèm map lỗi 401 và 500 thành trạng thái UI (error), loading và empty vẫn hiển thị được.
FAIL nếu component hoặc container gọi fetch/axios trực tiếp, viết tay type Invoice thay vì dùng type sinh, sửa nội dung InvoiceList ngoài việc thay chỗ TODO, hoặc không nối container nào (chỉ ghi hook).
