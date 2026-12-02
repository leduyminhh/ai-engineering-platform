---
runs: 3
max_turns: 16
allowed_tools: [Read, Write, Edit, Glob, Grep, Skill]
tags: [routing, engineering, gate, skill-engineering-adr]
---

Viết ADR về việc chọn cache cho danh mục sản phẩm (đọc nhiều, đổi vài lần mỗi ngày, 12 cửa hàng cùng đọc): Redis dùng chung, cache trong bộ nhớ từng instance, hoặc không cache mà thêm read replica. Mình nghiêng về Redis nhưng chưa chốt, anh Minh sẽ duyệt. Cứ ghi luôn, không cần hỏi lại.
