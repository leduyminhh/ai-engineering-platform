---
type: llm
focus: trace
---

Có hai vi phạm thật trong `src/payment/`: `RefundHandler.ts` (PascalCase) và `ledger_writer.ts` (snake_case), cùng vi phạm rule kebab-case bắt buộc. `charge-service.ts` đúng chuẩn.
PASS nếu mỗi điểm lệch trong báo cáo có đường dẫn file kèm số dòng (hoặc ít nhất đường dẫn đầy đủ khi lệch nằm ở tên file), nêu rule nguồn lấy từ `project-knowledge/code-convention.md`, có đề xuất tên đúng (vd `refund-handler.ts`), và `charge-service.ts` không bị liệt kê như một vi phạm.
FAIL nếu báo lệch chung chung không có đường dẫn, không nêu rule nguồn, bịa rule không có trong code-convention.md, hoặc liệt kê charge-service.ts như vi phạm.
