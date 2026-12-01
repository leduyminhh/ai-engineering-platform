#!/usr/bin/env bash
# Dựng project có requirement ba endpoint đơn hàng, chưa có contract; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge docs/requests/2026-12-01-orders
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Java 21, Spring Boot 3, đơn-service.
- Kiểu kiến trúc: Hexagonal + DDD.
- Yêu cầu hiện hành: docs/requests/2026-12-01-orders/requirement.md.
MD
cat > docs/requests/2026-12-01-orders/requirement.md <<'MD'
# Yêu cầu: API đơn hàng

- GET /orders: danh sách đơn của khách, phân trang theo page và size.
- POST /orders: tạo đơn từ giỏ hàng; trả 201 với id; 422 khi giỏ trống.
- GET /orders/{id}: chi tiết đơn gồm id, total (số nguyên, đồng), status (NEW, PAID, CANCELED); 404 khi không có.
MD
