# Brief: Chuẩn hoá cấu hình permissions của aip

- Ngày: 2026-12-16
- Trạng thái: approved

## Vấn đề và loại việc

Cấu hình quyền của aip đang chạy ở bốn tầng rời nhau và chưa bám cơ chế native của Claude Code:

| Tầng | File | Nội dung | Cách ghi |
|---|---|---|---|
| Rule Claude Code | `.claude/settings.json` | chỉ `permissions.deny` + `permissions.ask`, 4 nhóm bắt buộc action | `aip init --full`, **chỉ khi file chưa tồn tại** |
| Policy nguồn | `core/permissions/policy.json` | `secrets` deny; `git_push`/`network`/`production_deploy` ask | tay |
| Hook | `.claude/aip-gate.json` | 20 khoá, trust `untracked`/`any` | `aip mode`, `aip autonomy`, tay |
| Chế độ | `mode` + `--permission-mode` | `guarded`/`confined`/`open` | `aip mode` |

Loại việc: **feature** (mở rộng schema policy, thêm lệnh CLI, sửa validator và test). Chạm CLI Node, không chạm runtime ứng dụng.

## Vì sao bây giờ và thành công trông thế nào

Tra cứu docs Claude Code (2026-12-16) cho thấy aip đang bỏ sót những cơ chế sinh ra đúng để làm việc aip đang làm bằng regex:

1. `permissions.allow` không có mục nào ⇒ mọi lệnh vẫn hỏi. Docs chỉ đúng công thức aip cần: đưa `"Bash"` vào allow rồi dùng hook chặn vài lệnh cụ thể.
2. `permissions.blockWritesOutsideWorkingDirectories` (v2.1.314+) và `blockReadsOutsideWorkingDirectories` (v2.1.257+) làm đúng việc H6 đang làm bằng regex, và có hiệu lực **cả trong bypass**.
3. `defaultMode: "dontAsk"` giờ là giá trị chính thức của `defaultMode`, gần nghĩa `confined` nhưng do Claude Code thi hành.
4. `sandbox` (`enabled`, `autoAllowBashIfSandboxed`, `filesystem`, `network`) là ranh giới thật; docs nói rõ permission rule **không phải** security boundary.
5. `policy.json` không diễn đạt được `WebFetch(domain:…)` — `RULE_PATTERNS` chặn và contract test ghim nó là không hợp lệ, dù đó là cú pháp hợp lệ của Claude Code.
6. Thiếu `denyInsteadOfPrompting`, `disableBypassPermissionsMode`, `additionalDirectories`.

Thành công đo được:
- `aip permissions sync` chạy trên project đã cài, in diff, cập nhật đúng tập rule do aip sinh, giữ nguyên mọi rule và khoá người dùng tự thêm.
- `policy.json` diễn đạt được `WebFetch(domain:<host>)` và nhóm `allow`; `npm test` xanh.
- `aip init --full` sinh `settings.json` có nhóm `allow` và hai khoá chặn ngoài thư mục làm việc; không có `defaultMode`.
- `aip mode status` nhận đúng chế độ hiện tại trên project đã cài từ trước khi đổi hình dạng policy.`

## Goal, non-goal, anti-goal

**Goal**
- Mở rộng `core/permissions/policy.json` thành policy đầy đủ: thêm nhóm `allow` (chỉ lệnh đọc vô hại), `additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`. **Không** thêm `defaultMode`.
- Sửa `RULE_PATTERNS` để nhận `WebFetch(domain:…)` và các dạng rule hợp lệ khác; cập nhật `test/contract/92-permissions.contract.mjs`.
- Thêm lệnh `aip permissions sync` (và `aip permissions status`) cập nhật phần rule do aip sinh trong `.claude/settings.json`, giữ nguyên mọi rule người dùng tự thêm.
- `aip mode` chuyển từ so-byte sang so-theo-tập hợp (dùng lại `aipRules()`/`leftoverIn()`), để nhận ra bản aip sinh ở hình dạng policy mới.
- Cập nhật `docs/aip-gate.md`, `docs/aip-gate_VI.md`, hai README và spec `docs/specs/hooks-gates/spec.md`.

**Non-goal**
- Không bật `sandbox` mặc định; chỉ đưa khoá vào policy như tuỳ chọn có tài liệu.
- Không đụng `aip autonomy`.
- Không viết adapter cho Cursor/Codex/Antigravity (giữ nguyên: chưa có định dạng xác minh được).
- Không port `confined`/`open` sang `defaultMode` native; giữ nguyên ba chế độ của aip.
- **Không gỡ H6.** Key native `blockWritesOutsideWorkingDirectories` chỉ thêm làm lớp thứ hai; trial trên Windows native để request riêng, rồi mới bàn gỡ.
- Không thêm `denyInsteadOfPrompting` (chỉ có tác dụng ở user/managed scope, aip chỉ ghi project scope) và không thêm `disableBypassPermissionsMode` (sẽ vô hiệu hoá chính `confined`/`open`).

**Anti-goal**
- Không làm mất lớp bảo vệ hiện có: rule `deny`/`ask` vẫn phải chạy độc lập với hook.
- Không ghi đè phần người dùng tự viết trong `settings.json`.
- Không thêm `Bash(*)` hay `"Bash"` trần vào `allow`: nhóm `allow` chỉ gồm các lệnh đọc cụ thể đã liệt kê.

## Hiện trạng và tham khảo đã thấy

Đã đọc trong repo:
- `core/permissions/policy.json` — 4 nhóm, mỗi nhóm khoá cứng một action qua `REQUIRED_GROUPS`.
- `cli/lib/permissions.mjs` — `loadPolicy`, `checkPolicy`, `buildClaudePermissions`, `isValidRule`, `RULE_PATTERNS`.
- `cli/lib/init.mjs:121` — điểm duy nhất sinh `settings.json`, chỉ khi file chưa tồn tại.
- `cli/lib/mode.mjs` — `applyMode`, `statusOf`, ghi đè `settings.json` bằng bản rỗng khi file đúng là bản aip sinh; `aipRules()`/`leftoverIn()` nhận diện rule của aip theo tập hợp.
- `cli/lib/managed-block.mjs` — mô hình marker; **không dùng được** cho `settings.json` vì file là JSON thuần.
- `core/hooks/scripts/gate-file.mjs` — `GATE_KEYS`, 20 khoá, trust `untracked`/`any`.
- `docs/specs/hooks-gates/spec.md` R1–R25.
- `test/contract/92-permissions.contract.mjs`, `99-path-permissions.contract.mjs`, `94-permission-modes.contract.mjs`.

Đã đọc ngoài repo (docs Claude Code, tra ngày 2026-12-16):
- `code.claude.com/docs/en/permissions` — schema, thứ tự `deny → ask → allow`, quan hệ hook vs rule, cú pháp Bash/Read/MCP/WebFetch, danh sách "what a Bash rule doesn't match".
- `code.claude.com/docs/en/settings`, `/settings-reference` — `defaultMode`, `additionalDirectories`, `disableBypassPermissionsMode: "disable"`, `denyInsteadOfPrompting`, `blockReads/WritesOutsideWorkingDirectories`.
- `code.claude.com/docs/en/permission-modes` — `dontAsk`, `auto`, protected paths.
- `code.claude.com/docs/en/hooks` — hợp đồng PreToolUse (`permissionDecision` allow/deny/ask/defer), exit code 2, `onFailure: "block"`.
- `code.claude.com/docs/en/sandboxing`, `/sandbox-setup` — `sandbox.enabled`, `autoAllowBashIfSandboxed`, `filesystem`, `network`, yêu cầu bubblewrap+socat trên Linux, WSL2 trên Windows.
- `code.claude.com/docs/en/managed-settings` — `managed-settings.json` theo OS, `allowManagedPermissionRulesOnly`.
- `code.claude.com/docs/en/approvals`, `/approvals-policy`, `/approvals-classifiers` — Claude Approvals là hệ duyệt PR trên GitHub, **tách biệt** với permissions trong phiên; không thay thế.

Chưa xem: hành vi thật của `blockWritesOutsideWorkingDirectories` và `sandbox` trên Windows native của máy này (cần trial riêng).

## Hướng đã cân nhắc

**A. Bám API native, hook giữ nguyên (được chọn).**
Policy mở rộng thành policy đầy đủ (trừ `defaultMode`), thêm `aip permissions sync`, thêm các khoá native làm lớp thứ hai bên cạnh H6. H6 không bị gỡ.
*Đánh đổi:* bám khuyến nghị docs và giảm prompt ở mức allow-list hẹp, không đổi mặc định an toàn; nhưng vẫn còn hai tầng chặn đường dẫn song song (native + H6) và chưa giảm được nhiều prompt như công thức `"Bash"` + hook.

**B. Chỉ vá cú pháp + thêm allow-list nhỏ.**
Sửa `RULE_PATTERNS`, thêm nhóm `allow`, thêm sync. Không dùng key native mới.
*Đánh đổi:* rủi ro thấp, làm nhanh; nhưng ba tầng vẫn chồng nhau, mục tiêu "bớt phức tạp" không đạt.

**C. Bỏ tầng `settings.json` của aip, để hook gánh hết (bị loại).**
*Đánh đổi:* mất defense-in-depth — hook lỗi là mất luôn cổng, trong khi docs nói rule `ask`/`deny` vẫn chạy bất kể hook trả gì. Ngược khuyến nghị.

## Quyết định của agent

- Giữ nguyên ba chế độ `guarded`/`confined`/`open` thay vì thay bằng `defaultMode` native: chúng thi hành được cả khi phiên không bypass (hook tự hỏi), việc `defaultMode` không làm được.
- Không bật `sandbox` mặc định — Windows native cần WSL2, bật mặc định sẽ làm hỏng phiên của người dùng hiện tại.
- Nhận diện rule của aip bằng **tập hợp**, không bằng marker: `settings.json` là JSON thuần (không comment) nên mô hình marker của `managed-block.mjs` không áp được. `cli/lib/mode.mjs:32-47` đã có sẵn `aipRules()` (hợp mọi rule policy sinh ra, cả hai biến thể `allowEnvFiles`) và `leftoverIn()` (lọc rule của aip trong file); `sync` dùng lại hai hàm này để gỡ rule cũ rồi chèn rule mới.
- Không port Claude Approvals vào aip: hệ đó duyệt PR trên GitHub, khác mặt phẳng.
- **Khoá vô hướng/boolean do người dùng đặt thì `sync` không đụng tới.** `sync` chỉ sở hữu các *rule* trong ba mảng `allow`/`deny`/`ask`. Gặp `defaultMode`, `sandbox`, `additionalDirectories` hoặc `blockWrites/ReadsOutsideWorkingDirectories` đã có trong file mà khác giá trị policy, `sync` giữ nguyên và cảnh báo kèm giá trị hai bên; người dùng tự quyết.
- **`aip mode` gọi sync trước khi đổi chế độ**, để hai lệnh không ghi đè nhau: `mode` cần bản `deny`/`ask` đúng hình dạng hiện tại mới so-theo-tập hợp được, và `sync` chạy trên project đang `confined`/`open` sẽ chèn lại rule — nên `sync` bỏ qua việc chèn khi file đang ở trạng thái rỗng-dành-cho-confined.
- **Ngân sách test:** được sửa `test/contract/92-permissions.contract.mjs`, `94-permission-modes.contract.mjs`, `99-path-permissions.contract.mjs` và các pin test nêu trong Goal; được viết lại các mục R7/R8/R23/R24 của spec `hooks-gates` khi hình dạng policy đổi. Vì H6 giữ nguyên, không mục R nào bị xoá — chỉ thêm R mới.
- **Định tuyến:** `workflow-feature` đòi `project-knowledge/architecture.md` (repo không có) và roster agent backend/frontend. Khi chạy route này, bước kiểm điều kiện tiên quyết phải nêu rõ repo thiếu artifact đó và chạy ở session chính với agent `claude` mặc định, không dùng backend/frontend implementer. `phạm-vi` giữ `code-be` vì tập giá trị đóng, không có giá trị cho "CLI/tooling".

## Phần đoán

- [giả định] `blockWritesOutsideWorkingDirectories` không khiến phiên bình thường bị từ chối oan trên Windows native; nếu khiến thì khoá đó phải thành tuỳ chọn phải bật tay, không bật mặc định. H6 giữ nguyên nên giả định này chỉ ảnh hưởng việc bật khoá native, không ảnh hưởng lớp chặn hiện có.
- [giả định] Claude Code đọc `settings.json` có thêm khoá lạ ở cấp `permissions` mà không lỗi — chưa kiểm; nếu lỗi thì `sync` phải bỏ qua khoá đó và cảnh báo.

## Định tuyến

loại-việc: feature
phạm-vi: code-be
đầu-ra-mong-đợi: policy permissions đầy đủ theo cú pháp Claude Code hiện hành (allow-list lệnh đọc, không `defaultMode`), lệnh `aip permissions sync` giữ phần người dùng tự viết, H6 giữ nguyên và có thêm lớp native
rủi-ro: key native `blockWritesOutsideWorkingDirectories` có thể từ chối oan trên Windows native hoặc không có tác dụng trên bản Claude Code cũ; `sync` có thể đè cấu hình người dùng nếu mô hình sở hữu bị cài đặt sai
ứng-viên-route: [workflow-feature]
route-đã-duyệt: workflow-feature
