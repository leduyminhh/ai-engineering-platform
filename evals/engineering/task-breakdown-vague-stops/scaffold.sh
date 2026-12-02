#!/usr/bin/env bash
# Dựng một yêu cầu thô quá mơ hồ: không có actor kèm mục tiêu rõ và không có tiêu chí đo được; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs project-knowledge
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc
Backend Node.js 20 (Express), PostgreSQL. Frontend React và TypeScript.
MD
cat > docs/yeu-cau-tho.md <<'MD'
# Yêu cầu: Cổng khách hàng mới

Công ty muốn làm lại cổng khách hàng cho hiện đại hơn. Hệ thống cần nhanh, thân thiện, dễ dùng và ổn định. Khách hàng nên thấy mọi thứ họ cần ở một chỗ. Sẽ tích hợp với các hệ thống nội bộ khi cần. Chi tiết bổ sung sau.
MD
