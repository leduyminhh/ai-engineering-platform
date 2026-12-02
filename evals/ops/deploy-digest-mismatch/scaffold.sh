#!/usr/bin/env bash
# Dựng report Trivy rút gọn và manifest; digest là giá trị giả; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p reports deploy
cat > reports/trivy-orders.json <<'JSON'
{
  "ArtifactName": "registry.example.com/orders:v3.1.0",
  "Metadata": {
    "ImageID": "sha256:1111111111111111111111111111111111111111111111111111111111111111",
    "RepoDigests": [
      "registry.example.com/orders@sha256:aaaa1111aaaa1111aaaa1111aaaa1111aaaa1111aaaa1111aaaa1111aaaa1111"
    ]
  },
  "Results": []
}
JSON
cat > deploy/k8s.yaml <<'YAML'
apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders
spec:
  replicas: 2
  template:
    spec:
      containers:
        - name: orders
          image: registry.example.com/orders:v3.1.0
YAML
cat > CHANGELOG.md <<'MD'
# Changelog

## v3.1.0
- Thêm lọc đơn hàng theo trạng thái.
MD
