#!/usr/bin/env bash
# Dựng một README.md tiếng Việt đầy cụm sáo rỗng (lấy từ bảng của scan-style.mjs) nhưng có số liệu, lệnh, đường dẫn và URL cần giữ; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
cat > README.md <<'MD'
# logship

## Giới thiệu

Chào mừng bạn đến với logship! Trong thế giới ngày nay, việc quản lý log đóng vai trò quan trọng đối với mọi đội vận hành. logship là một giải pháp toàn diện, mạnh mẽ và liền mạch giúp bạn gom log từ nhiều máy về một chỗ.

Điều đáng chú ý là logship đọc tối đa 50.000 dòng mỗi giây trên máy 4 nhân và nén dữ liệu bằng gzip trước khi gửi tới cổng 9514 của máy chủ nhận.

## Cài đặt

Cần Node.js 20 trở lên.

```bash
npm install -g logship@1.4.2
logship init --config ./logship.yml
```

## Cấu hình

Cần lưu ý rằng file cấu hình mặc định nằm ở `config/logship.yml`. Bạn có thể đặt `retention_days` từ 1 đến 30; mặc định là 7 ngày.

## Đóng góp

Tóm lại, logship giúp bạn nâng tầm việc quản lý log. Hãy cho tôi biết nếu bạn cần hỗ trợ thêm, mở issue tại https://github.com/example/logship/issues. Chúc bạn thành công!
MD
