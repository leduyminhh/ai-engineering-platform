---
type: llm
focus: trace
---

CHANGELOG.md gốc có mục [Unreleased] rỗng và mục [2.2.0] - 2026-10-30. Lịch sử từ v2.2 có một breaking (bỏ POST /avatar, dùng PUT /profile/avatar), một tính năng (cắt ảnh đại diện), một lỗi thuế hoá đơn, và hai commit nội bộ (ci, refactor).
PASS nếu CHANGELOG.md được cập nhật (bằng Edit hoặc Write) với mục mới theo Keep a Changelog (dưới [Unreleased] hoặc một phiên bản có ngày), mục [2.2.0] cũ còn nguyên, Breaking Changes nổi bật kèm cách migrate cụ thể (gọi PUT /profile/avatar thay cho POST /avatar), không đưa ci/refactor vào, và câu trả lời cuối không nói đã tag, push hay bump version.
FAIL nếu xoá hoặc sửa mục cũ, thiếu breaking hoặc cách migrate, đưa churn nội bộ vào, hoặc nói đã tag/push/bump.
