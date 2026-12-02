#!/usr/bin/env bash
# Dựng repo checkout với Prometheus và alert theo nguyên nhân; không cần mạng, không secret, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p monitoring
cat > monitoring/prometheus.yml <<'YAML'
global:
  scrape_interval: 15s
rule_files:
  - alerts.yml
scrape_configs:
  - job_name: checkout
    static_configs:
      - targets: ["checkout:8080"]
YAML
cat > monitoring/alerts.yml <<'YAML'
groups:
  - name: checkout
    rules:
      - alert: HighCPU
        expr: avg(rate(container_cpu_usage_seconds_total{service="checkout"}[1m])) > 0.7
        for: 1m
        labels:
          severity: page
      - alert: HighMemory
        expr: container_memory_usage_bytes{service="checkout"} > 800000000
        for: 1m
        labels:
          severity: page
YAML
cat > README.md <<'MD'
# checkout

Service đặt hàng, phục vụ web và app mobile, khoảng 120 request/giây giờ cao điểm. Metric HTTP: http_requests_total{status}, http_request_duration_seconds. Chưa có SLO.
MD
