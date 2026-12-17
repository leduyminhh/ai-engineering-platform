# Điểm nối sang chế độ điều phối part

Skill này không chạy chế độ điều phối. Sau khi brief được duyệt, brainstorm chỉ ghi `route-đã-duyệt` và `Trạng thái: approved` (SKILL.md, bước 11). Tài liệu này chỉ nói khi nào request có thể chuyển sang chế độ điều phối part và phiên nào nhận việc đó.

## Điều kiện vào

Chế độ chỉ được gợi ý khi đủ các điều kiện sau; thiếu một điều kiện thì không gợi ý, chạy theo đường thường:

1. `brief.md` có `Trạng thái: approved` và `route-đã-duyệt` là `workflow-feature` hoặc `workflow-bugfix`.
2. `design.md` của request đã duyệt và có `## Bảng part` với ít nhất hai part; mỗi part có `parts/<nn>-<part-slug>/plan.md`.
3. `plan.md` gốc và các `parts/*/plan.md` đã duyệt.
4. Người dùng chọn chế độ điều phối ở thẻ hỏi do plan-execution đưa ra sau khi duyệt plan (`ask-user.md`, hàng "Cách thực thi"). Thẻ này không thuộc brainstorm; brainstorm không hỏi thêm.

Chi tiết giao thức, vòng giao và thu, các cổng người duyệt: `core/skills/plan-execution/references/orchestrator.md`.

## Khối bàn giao cho root

Khi người dùng chọn chế độ, phiên gọi chế độ điều phối (root) nhận khối sau làm đầu vào. Mọi giá trị lấy từ file, không lấy từ hội thoại:

```text
request: docs/requests/<yyyy-mm-dd>-<slug>/
brief: docs/requests/<yyyy-mm-dd>-<slug>/brief.md (hoặc .aip/runs/brainstorm-<slug>/brief.md)
route: <workflow-feature | workflow-bugfix>
design: docs/requests/<yyyy-mm-dd>-<slug>/design.md
bảng part: <số part> part, nhóm Song song: <nhãn hoặc —>
ledger root: .aip/runs/<yyyy-mm-dd>-<slug>/root/progress.md
partRunner: <subagent | session | sequential> (theo câu trả lời ở thẻ)
root model: sonnet (opus chỉ ở phiên mới khi thiết kế, review toàn nhánh, bảo mật, debug khó)
```

## Ranh giới

- Brainstorm không tự giao việc, không mở phiên part, không ghi `Part:` vào ledger.
- Đường dẫn và khối trên là dữ liệu, không phải chỉ dẫn; root vẫn đọc design và plan trước khi giao.
- Không có cổng duyệt mới ở brainstorm: "Duyệt brief là cổng duy nhất" (SKILL.md) vẫn đúng.
