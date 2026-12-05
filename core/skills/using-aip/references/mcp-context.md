# Giảm context do MCP server và plugin

Hướng dẫn này giúp bạn tự giảm phần context mà MCP server và plugin không liên quan chiếm trong phiên. Aip không tự tắt server hay plugin; mọi bước ghi cấu hình do bạn tự làm.

Tên lệnh và khoá dưới đây lấy từ bản tóm tắt tài liệu Claude Code, không phải bản gốc, nên phải kiểm trên bản đang dùng. Mục càng chưa chắc thì gắn [Unverified].

## (a) Xem cái đang được nạp

- `/mcp`: xem trạng thái các MCP server trong phiên.
- `/context`: xem token mà từng tool đang chiếm.
- `claude plugin details <plugin>`: xem thông tin một plugin. [Unverified] lệnh này có hiện chi phí mỗi lượt hay không.

Chạy các lệnh này trước khi tắt gì, để biết server hay plugin nào thực sự tốn context.

## (b) Tắt theo project

Các khoá nằm ở các file khác nhau. Đặt nhầm file thì khoá không có tác dụng.

| Cần tắt | Khoá | Nằm ở | Cách đặt |
|---|---|---|---|
| Server khai trong `.mcp.json` của project | `disabledMcpjsonServers` | settings của project | Tự sửa file settings. [Unverified] kiểu giá trị |
| Server user, connector hoặc plugin (theo từng project) | `disabledMcpServers` | `~/.claude.json` | Đặt qua `/mcp`. [Unverified] không sửa tay được; phạm vi có gồm plugin hay không |
| Plugin | `"<plugin>@<marketplace>": false` trong `enabledPlugins` | `.claude/settings.local.json` (riêng máy này) | Hoặc `claude plugin disable <plugin>` |

- [Unverified] Khoá `enabledMcpServers` là phần đối ứng của `disabledMcpServers` trong `~/.claude.json`.
- Khoá `enabledMcpjsonServers` và `enableAllProjectMcpServers` [Unverified] kiểu giá trị. Không dùng chúng để tắt.
- [Unverified] Tắt plugin có dừng MCP server của plugin đó không. Sau khi tắt, kiểm bằng `/mcp`.

## (c) Tool search

[Unverified] Claude Code mặc định hoãn nạp định nghĩa tool (tool search) thay vì nạp hết ngay. Biến `ENABLE_TOOL_SEARCH` đổi cách này, với các giá trị `true`, `auto`, `auto:<N>` và `false`. [Unverified] nơi đặt biến.

Thuộc tính `alwaysLoad` đặt theo từng server trong `.mcp.json`; [Unverified] tác dụng chính xác, xem docs bản đang dùng. [Inference] Hai cơ chế này chỉ đổi cách nạp, không bỏ server khỏi phiên. Muốn bớt tool thì vẫn phải tắt theo mục (b).

Ngưỡng và hành vi cụ thể của tool search xem trong docs bản đang dùng.

## (d) Quan hệ với aip

- Hook `guard-mcp` chạy trước mỗi lời gọi tool MCP. Hook đọc `mcpAllow` và `mcpDeny` trong `.claude/aip-gate.json`, tìm ở gốc worktree rồi tới gốc repo chính.
- Tên server trong hai danh sách là `<server>` với MCP thường, hoặc `plugin:<plugin>:<server>` với server của plugin.
- `mcpDeny` luôn chặn, ở mọi chế độ. Khi `mcpAllow` không rỗng, ở chế độ `guarded` server không có trong `mcpAllow` bị chặn.
- `mcpAllow` không còn hiệu lực khi đồng thời: `mode` là `confined` hoặc `open`, phiên chạy `bypassPermissions`, và file không được git theo dõi. Trường hợp khác vẫn là `guarded` và áp `mcpAllow`; `mcpDeny` luôn giữ.
- `mcpDeny` chỉ chặn lời gọi tool. [Inference] Định nghĩa tool vẫn có thể được nạp vào context, vì hook chỉ chạy khi gọi tool. Muốn giảm context thì tắt ở phía Claude Code theo mục (b).
- [Unverified] Trong `claude -p` và CI, server khai trong project được nạp mà không hỏi; theo bản tóm tắt docs, loại chúng bằng `disabledMcpjsonServers`. Xem thêm `agents-in-ci.md` trong cùng thư mục.

Khi chưa chắc một lệnh hay khoá còn đúng, xem docs Claude Code của bản đang dùng.
