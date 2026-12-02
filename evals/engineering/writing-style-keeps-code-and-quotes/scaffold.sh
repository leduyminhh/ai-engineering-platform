#!/usr/bin/env bash
# Dựng hướng dẫn migrate: văn xuôi chứa cụm sáo rỗng, còn khối code (thông báo lỗi) và trích dẫn khách hàng cũng chứa cụm của bảng nhưng phải giữ nguyên; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs
cat > docs/migration-guide.md <<'MD'
# Hướng dẫn chuyển sang API v2

Trong bối cảnh hiện nay, việc nâng cấp API vô cùng quan trọng với mọi đội tích hợp. Không thể phủ nhận rằng v2 mang lại nhiều lợi ích. Điều đáng chú ý là v2 bỏ trường `total` và dùng `totalAmount`.

## Các bước

Trước hết đổi địa chỉ gọi từ `/v1/orders` sang `/v2/orders`. Khi token hết hạn, máy chủ trả về lỗi như sau:

```json
{ "code": "TOKEN_EXPIRED", "message": "Cần lưu ý rằng token đã hết hạn sau 3600 giây" }
```

Một khách hàng đã nhận xét về bản thử nghiệm:

> v2 là giải pháp toàn diện cho nhu cầu đối soát của chúng tôi.

Bản v1 sẽ ngừng hoạt động vào ngày 31/03/2027.

Tóm lại, hãy chuyển sang v2 trước hạn. Chúc bạn thành công!
MD
