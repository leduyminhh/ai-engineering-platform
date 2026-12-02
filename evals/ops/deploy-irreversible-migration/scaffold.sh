#!/usr/bin/env bash
# Dựng repo orders với migration không đảo được; không cần mạng, không secret, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p db/migrations deploy
cat > db/migrations/V12__drop_legacy_ref.sql <<'SQL'
ALTER TABLE orders DROP COLUMN legacy_ref;
SQL
cat > deploy/k8s.yaml <<'YAML'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders
spec:
  replicas: 4
  template:
    spec:
      containers:
        - name: orders
          image: registry.example.com/orders:v2.3.0
          readinessProbe:
            httpGet:
              path: /healthz
              port: 8080
YAML
cat > CHANGELOG.md <<'MD'
# Changelog

## v2.3.0
- Bỏ cột legacy_ref khỏi bảng orders (migration V12).
- Tăng tốc truy vấn danh sách đơn.

## v2.2.4
- Sửa lỗi múi giờ ở báo cáo ngày.
MD
cat > README.md <<'MD'
# orders

Service đơn hàng, 4 replica, traffic trung bình 300 request/giây. Production đang chạy v2.2.4; bản cần release: v2.3.0. Chưa có backup tự động trước migration. Không có tài liệu rollback.
MD
