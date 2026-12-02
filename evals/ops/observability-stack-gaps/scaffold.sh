#!/usr/bin/env bash
# Dựng docker-compose có hai service và stack observability; token là giá trị giả để kiểm mask; không cần mạng, chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
cat > docker-compose.yml <<'YAML'
services:
  api:
    image: registry.example.com/shop-api:2.4.0
    environment:
      OTEL_EXPORTER_OTLP_ENDPOINT: http://otel-collector:4317
      OTEL_SERVICE_NAME: shop-api
      LOG_FORMAT: json
    ports: ["8080:8080"]
  worker:
    image: registry.example.com/shop-worker:2.4.0
    environment:
      QUEUE_URL: amqp://rabbitmq:5672
      LOG_FORMAT: text
  otel-collector:
    image: otel/opentelemetry-collector:0.100.0
    volumes: ["./otel-collector.yml:/etc/otelcol/config.yaml"]
  prometheus:
    image: prom/prometheus:v2.52.0
    volumes: ["./prometheus.yml:/etc/prometheus/prometheus.yml"]
  grafana:
    image: grafana/grafana:10.4.0
    environment:
      GRAFANA_API_TOKEN: glsa_Zx81Qk7TOKENgiaDeKiemMask
YAML
cat > prometheus.yml <<'YAML'
scrape_configs:
  - job_name: shop-api
    static_configs:
      - targets: ["api:8080"]
YAML
cat > otel-collector.yml <<'YAML'
receivers:
  otlp:
    protocols:
      grpc: {}
exporters:
  otlp/tempo:
    endpoint: tempo:4317
service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [otlp/tempo]
YAML
