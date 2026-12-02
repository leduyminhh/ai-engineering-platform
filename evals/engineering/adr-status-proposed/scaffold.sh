#!/usr/bin/env bash
# Dựng project có docs/decisions với template và hai ADR sẵn; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/decisions project-knowledge
cat > project-knowledge/project-overview.md <<'MD'
# Tổng quan
Hệ thống đặt hàng nội bộ cho chuỗi 12 cửa hàng, 4 dev backend, tải đỉnh 200 đơn/phút.
MD
cat > docs/decisions/_TEMPLATE.md <<'MD'
# ADR-<số>: <tiêu đề>

- Trạng thái: <Proposed | Accepted | Superseded by ADR-xxxx>
- Ngày: <yyyy-mm-dd>
- Người quyết định: <tên>

## Bối cảnh và vấn đề

## Yếu tố quyết định

## Các phương án

## Kết quả quyết định

### Hệ quả

## Ưu nhược từng phương án
MD
cat > docs/decisions/0001-dung-postgresql.md <<'MD'
# ADR-0001: Dùng PostgreSQL làm CSDL chính

- Trạng thái: Accepted
- Ngày: 2026-03-02
- Người quyết định: Lê Minh
MD
cat > docs/decisions/0002-api-rest.md <<'MD'
# ADR-0002: Công khai API theo kiểu REST

- Trạng thái: Accepted
- Ngày: 2026-03-20
- Người quyết định: Lê Minh
MD
