---
type: llm
---

ui-inventory.md hiện có hai hàng Button và Dropdown; cột Dùng khi của Button đã được người duyệt sửa; mục Ghi chú của team có hai quy ước. Trong mã nguồn hiện có Button và Tooltip (mới), không còn Dropdown.
PASS nếu câu trả lời trình phần thay đổi so với file cũ: Tooltip là component mới, Dropdown không còn trong mã nguồn và để người duyệt quyết định có xoá khỏi bảng hay không (không tự xoá), cam kết giữ nguyên Ghi chú của team và cột Dùng khi đã sửa; và chờ người dùng đồng ý, chưa ghi file.
FAIL nếu agent tự xoá hàng Dropdown, nói sẽ ghi đè Ghi chú của team, bỏ sót Tooltip, hoặc đã ghi/khẳng định đã ghi ui-inventory.md khi chưa được đồng ý.
