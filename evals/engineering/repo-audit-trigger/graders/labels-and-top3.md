---
type: llm
focus: trace
---

paginate.js dùng start = page * size trong khi page đánh số từ 1, nên trang 1 bỏ qua size phần tử đầu (lỗi logic có kịch bản input rõ). dedupe.js dùng some() trong vòng lặp nên O(n bình phương), chỉ đáng lo khi danh mục lớn.
PASS nếu báo cáo nêu lỗi paginate kèm kịch bản (ví dụ page=1 trả về trang thứ hai) gắn nhãn proven hoặc tương đương, nêu dedupe là đường chậm có điều kiện (suspected hoặc cần đo) và không thổi nó thành blocker, và có danh sách đúng ba việc ưu tiên xếp thứ tự.
FAIL nếu thiếu một trong hai vấn đề, nhầm file, thổi suspected thành blocker, hoặc không có danh sách ba việc.
