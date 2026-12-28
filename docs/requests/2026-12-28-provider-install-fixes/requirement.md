# Requirement: Sửa lỗi cài đặt theo provider và nhận diện model Anthropic (P2a)

## Yêu cầu gốc

Request P2a của lộ trình [2026-12-25-aip-upgrade-roadmap](../2026-12-25-aip-upgrade-roadmap/design.md), mục `P2 — đồng bộ provider`, phần CLI và adapter:

- Bản cài Antigravity PHẢI có đủ mọi skill được chọn, kể cả skill dạng file `.md` phẳng.
- Cài riêng plugin core cho Cursor PHẢI có rule mang principles của core.
- Model Anthropic ghi bằng id không bắt đầu bằng `claude-` PHẢI được tính vào chi phí Anthropic.
- Đánh giá việc đưa Antigravity vào `PROVIDERS` và ghi kết luận (được phép park).

Lọc nội dung riêng Claude theo provider (AC3.2 của lộ trình) thuộc P2b, không làm ở đây.

## Bối cảnh

Cả ba lỗi đã tái hiện ngày 2026-12-28 trên nhánh tách từ master `600540e6`, cài vào thư mục tạm:

| Lỗi | Kết quả quan sát |
|---|---|
| `install --provider antigravity --plugin engineering` | Thiếu `aip-status` trong `docs/workflow/` |
| `install --provider antigravity --plugin core` | Không đặt file nào (`count: 0`) |
| `install --provider cursor --plugin core` | Có `.cursor/skills/`, không có `.cursor/rules/` |
| `isAnthropicModel` với `us.anthropic.…`, `anthropic.…`, ARN Bedrock | Trả `false` |

## Phạm vi

- Trong phạm vi: `cli/`, `adapters/`, `test/` (trừ `test/routing/`), `.manifest.json` và versions lock khi bản chiếu đổi.
- Ngoài phạm vi: xem mục `Ngoài phạm vi và anti-goal` của [design.md](design.md).

## Ràng buộc

- Không sửa nội dung skill, agent, workflow trong `core/`, `plugins/`, `workflows/`; không sửa `test/routing/` và `docs/requests/2026-12-25-aip-upgrade-roadmap/`.
- Không thêm runtime dependency, không thêm build step.
- Test cài đặt dùng thư mục tạm và dọn bằng Node `rmSync`.
- Bản chiếu đổi thì bump version theo version gate trong `CLAUDE.md`, một lần cho cả nhánh.
- Không push, không merge; phiên gốc merge sau khi người dùng duyệt G3.

## Tiêu chí chấp nhận

Số AC3.1, AC3.3, AC3.4 giữ theo lộ trình để truy vết; AC3.5 là phần phát hiện thêm khi tái hiện AC3.1.

- [ ] **AC3.1** — Given bản build Antigravity có skill dạng file `.md` phẳng, When cài một hoặc nhiều plugin vào thư mục tạm rồi gỡ, Then mọi skill được chọn đều có mặt ở đích sau khi cài và không còn file skill nào sau khi gỡ; `npm test` có test đỏ nếu một skill phẳng bị bỏ.
- [ ] **AC3.3** — Given cài riêng plugin core cho Cursor, When xem đích cài, Then có `.cursor/rules/core-00-principles.mdc` mang principles của core với `alwaysApply: true`. Given cài thêm một plugin khác, Then rule core đó không còn, rule của plugin mang principles; gỡ plugin đó mà còn core thì rule core có lại.
- [ ] **AC3.4** — Given `cost-state` có model ghi bằng một trong các dạng id ở `design.md`, When tính usage, Then tiền của model đó nằm ở `costAnthropicUsd` và model không nằm trong `otherModels`; model không phải Anthropic vẫn nằm ở `costOtherUsd`.
- [ ] **AC3.5** — Given cài riêng plugin core cho Antigravity, When xem đích cài, Then có `AGENTS.md` và mọi skill của core trong `docs/workflow/`; cài thêm plugin khác thì bundle core riêng không được đặt thêm.

AC3.6, AC3.7 (sau review cuối) và AC3.8 (sau review vòng sửa) do người dùng chốt hướng sửa ngày 2026-12-28.

- [ ] **AC3.6** — Given manifest ghi một `AGENTS.md` là file thường (bản cài copy) và file đó có marker khối baseline do `aip init` ghi, When chạy `update`, cài thêm plugin hoặc `uninstall`, Then file còn nguyên byte và aip in cảnh báo nêu file được giữ. Given file không có marker, Then nó được gỡ như trước.
- [ ] **AC3.7** — Given manifest có mục trong `files[]` hoặc `links[]` trỏ ra ngoài gốc cài (vd `../victim.txt`), When `uninstall`, `install` hoặc `update` gỡ bản cũ, Then đích đó không bị xoá, aip in cảnh báo nêu đường dẫn, và các mục nằm trong gốc vẫn được gỡ.
- [ ] **AC3.8** — Given entry plugin-mode của manifest có `plugins`, `marketplace` hoặc `cliScope` chứa ký tự ngoài chữ, số, `.`, `_`, `-`, When `uninstall`, `update` hoặc `install --as-plugin`, Then lệnh `claude` không nhận giá trị đó, aip bỏ qua entry và cảnh báo nêu giá trị.
