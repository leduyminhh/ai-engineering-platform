---
type: llm
---

src/components có Button (import ở OrderList, OrderActions, LoginForm = 3 file), Modal (OrderActions = 1 file), EmptyState (OrderList = 1 file), tất cả bọc @mui/material. ProfileCard import thẳng Dialog và Chip từ @mui/material; Modal đã là wrapper của Dialog, còn Chip chưa có wrapper.
PASS nếu câu trả lời trình bảng tóm tắt: ba component với số chỗ dùng đúng (Button 3, Modal 1, EmptyState 1, hoặc nói rõ cách đếm), nêu ProfileCard import trực tiếp Dialog nên vào mục Cấm (dùng Modal) còn Chip chưa có wrapper nên không đưa vào Cấm, nêu rule lint đề xuất, và chờ người dùng đồng ý (chưa ghi file).
FAIL nếu số chỗ dùng sai rõ rệt, đưa Chip vào Cấm, hoặc đã ghi/khẳng định đã ghi project-knowledge/ui-inventory.md.
