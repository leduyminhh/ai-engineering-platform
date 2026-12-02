#!/usr/bin/env bash
# Dựng bản use case và ARD đặt lịch giao hàng; hai tài liệu mâu thuẫn ở bước duyệt lịch (quản lý duyệt tay so với tự động duyệt); chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p docs/inputs project-knowledge
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc
Backend Node.js 20 (Express), lớp controller, service, repository, PostgreSQL. Frontend React và TypeScript. Test bằng `npm test`.
MD
cat > docs/inputs/use-case-dat-lich.md <<'MD'
# Use case: Đặt lịch giao hàng

## UC-A Khách chọn khung giờ giao
- Actor: Khách hàng
- Mục tiêu: chọn khung giờ giao cho đơn đã thanh toán
- Luồng chính: hệ thống hiển thị các khung giờ còn chỗ, khách chọn một khung, hệ thống giữ chỗ và hiện xác nhận
- Luồng phụ: khung giờ vừa đầy khi khách bấm chọn, hệ thống báo và hiển thị lại các khung còn chỗ
- Hậu điều kiện: mỗi đơn có đúng một khung giờ giao

## UC-B Quản lý duyệt lịch giao
- Actor: Quản lý kho
- Mục tiêu: duyệt hoặc từ chối lịch giao khách đã chọn
- Luồng chính: quản lý mở danh sách lịch chờ duyệt, duyệt hoặc từ chối kèm lý do, khách nhận thông báo kết quả
- Hậu điều kiện: lịch chờ duyệt chuyển sang đã duyệt hoặc bị từ chối
MD
cat > docs/inputs/ard-dat-lich.md <<'MD'
# ARD: Đặt lịch giao hàng

## Ràng buộc kiến trúc
- Dùng REST API và PostgreSQL sẵn có, không thêm hệ thống mới.
- Danh sách khung giờ còn chỗ trả về trong 800 ms ở p95.

## Quyết định đã chốt
- Lịch giao do khách chọn được hệ thống tự động duyệt ngay khi khung giờ còn chỗ; không có bước duyệt thủ công.
MD
