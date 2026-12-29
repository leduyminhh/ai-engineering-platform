# Thiết kế: Lọc nội dung riêng Claude khỏi bản chiếu codex, cursor, antigravity (P2b)

- Ngày: 2026-12-29
- Trạng thái: in-progress — nhánh feature/provider-content-filter
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Người dùng Codex, Cursor, Antigravity nhận hướng dẫn bảo agent làm việc mà môi trường của họ không có: gọi `AskUserQuestion`, truyền `model: "haiku"`, dựa vào hook `guard-bash`, gọi skill `core:git-workflow`. Nguồn viết một lần cho Claude Code và ba adapter kia chiếu nguyên văn.

## Quyết định đã chốt

Người dùng chốt ngày 2026-12-29:

- **Lọc ở adapter.** Không sửa nội dung nguồn, không thêm marker vào `core/`, `plugins/`, `workflows/`.
- **Danh sách hẹp.** Chỉ lọc chuỗi ở mục `Danh sách lọc`. Giữ chữ "Claude Code" chung chung, đường dẫn `.claude/aip-gate.json` và `CLAUDE.md`.
- **Giữ nguyên** file mà skill `*-init` chép vào project và mọi script.
- G1 2026-12-29: duyệt design, gồm các mục ở `Quyết định của agent`.

Kiểm thử BE: TDD

## Quyết định của agent

Duyệt design là duyệt cả các mục này.

- **Cỡ việc:** dự án. **Phạm vi:** backend (adapter, CLI build, test). Không đổi schema, không API, không e2e, không tách task.
- **Chữ thay thế:**

  | Chuỗi nguồn | Thay bằng |
  |---|---|
  | `haiku` / `sonnet` / `opus` / `fable` | model nhẹ / model tiêu chuẩn / model mạnh / model mạnh nhất |
  | `AskUserQuestion` | công cụ hỏi có lựa chọn |
  | `start_session` | công cụ mở phiên |
  | `SendMessage` | công cụ nhắn tin giữa phiên |
  | `TodoWrite` | danh sách task |
  | tool `Agent` / tool `Skill` | công cụ subagent / công cụ gọi skill |
  | `plugin:skill`, "(bản cài dạng plugin: …)" | tên skill không tiền tố; bỏ cả ngoặc |

- **Hook của aip không có ở ba provider này:** câu nói hook của aip chặn, hỏi hoặc nạp gì thì bỏ hoặc viết lại để không còn khẳng định đó; không đổi tên hook thành tên khác. Hook của repo người dùng (pre-commit) giữ nguyên. Plan liệt kê từng câu (khoảng 15 dòng).
- **Tham số `model`:** `model: "haiku"` và tương tự thành lời ("chọn model nhẹ nếu công cụ cho chọn"), không để lại `model:` kèm giá trị giả.
- **File khuôn giữ nguyên:** ngoài `AGENTS.template.md` và `templates/` của skill `*-init`, giữ mọi `*.template.md` (khuôn để ghi ra file của project; `agent.template.md` là định dạng nguồn của aip nên cần `model: sonnet`). Đây là phần mở rộng so với lựa chọn "giữ nguyên" đã chốt.
- **Không có ngoại lệ trong danh sách lọc:** chuỗi là ví dụ định danh hoặc tên file (`gate-stop` trong `evol-schema.md`, `guard-bash.mjs` trong `minor-triage.md`) được sửa bằng quy tắc câu để giá trị còn lại vẫn hợp lệ; dòng về allowlist `mcp__figma__*` trong agent Codex thì bỏ.
- **Mục chỉ dành cho Claude thì bỏ, không thay chữ:** `## Mở Claude bên cạnh` và lựa chọn thẻ cùng tên trong `ask-user.md`; các đoạn **Refusal** về classifier của model Claude (`agents-in-ci.md`, `triage-and-fix.md`, `error-matrix.md` của security review). Plan chốt danh sách đầy đủ; tiêu chí: cả đoạn chỉ nói về một tính năng của Claude.
- **Version:** bump một lần cho mỗi nguồn có bản chiếu đổi (`core`, `backend`, `engineering`, `frontend`, `ops`, `data`, `workflows`). Hệ quả: người dùng Claude thấy bản mới dù nội dung Claude không đổi.
- **Không viết ADR:** adapter chỉ thêm một bước biến đổi tuỳ chọn, không đổi chiều chiếu.

## Thiết kế

### Danh sách lọc

| Nhóm | Chuỗi |
|---|---|
| N1 Tên model | `haiku`, `sonnet`, `opus`, `fable` (nguyên từ, không phân biệt hoa thường); id `claude-<tên model>-…` |
| N2 Công cụ Claude Code | `AskUserQuestion`, `ToolSearch`, `TodoWrite`, `TaskCreate`, `TaskUpdate`, `start_session`, `SendMessage`, `run_in_terminal`, `wrap_up`, `ScheduleWakeup`, `EnterWorktree`, `subagent_type`, tiền tố `mcp__`, công cụ `Agent` và `Skill` viết trong backtick hoặc sau chữ "tool"/"công cụ" |
| N3 Permission và cờ CLI | `bypassPermissions`, `acceptEdits`, `dontAsk`, `permission_mode`, `--permission-mode`, `--dangerously-skip-permissions`, `--allowedTools`, `--max-turns`, `--max-budget-usd`, `claude -p`, "Claude bên cạnh" |
| N4 Hook | `guard-bash`, `guard-files`, `guard-mcp`, `guard-agent`, `gate-stop`, `session-start`, `PreToolUse`, `PostToolUse`, `SessionStart`, `SubagentStop`, `UserPromptSubmit`, `UserPromptExpansion` |
| N5 Tên kiểu plugin | "bản cài dạng plugin"; `<plugin>:<id>` với `<id>` là skill hoặc agent có thật |

Không lọc chữ "hook" đứng riêng (nội dung frontend dùng cho React hook).

### Cách lọc

Một module dùng chung (`adapters/_shared/neutral.mjs`) giữ cả danh sách lọc lẫn quy tắc, áp theo thứ tự: bỏ mục theo heading hoặc đoạn, rồi thay câu nguyên văn ở chỗ thay token đọc sai, rồi thay token. Adapter codex, cursor, antigravity khai hàm biến đổi; `writeFiles` áp nó lên nội dung sinh ra và file `.md`/`.mdc`/`.toml` được chép, trừ file khuôn. Adapter claude không khai nên bản claude không đi qua bước này.

Test lấy danh sách lọc từ chính module đó và quét `build/`, nên chuỗi mới xuất hiện ở nguồn mà chưa có quy tắc sẽ làm test đỏ. Quy tắc bỏ mục và thay câu không còn khớp nguồn cũng làm test đỏ.

### Hướng đã cân nhắc

| Hướng | Nội dung | Đánh đổi |
|---|---|---|
| A (chọn) | Bảng quy tắc ở adapter | Không đụng nguồn; vài câu đọc cứng hơn; câu nguồn đổi thì phải sửa quy tắc câu |
| B | Marker `claude-only` kèm câu trung tính trong nguồn, adapter cắt | Câu tự nhiên hơn; sửa khoảng 95 file, diff lớn, đụng các request P3 |
| C | Chỉ thay token, không bỏ mục, không thay câu | Ít code nhất; sinh câu sai như "theo trang model mạnh 5.6" và bảng cờ CLI vô nghĩa |

Spike 2026-12-29 (áp quy tắc token lên bản codex, đọc mẫu dòng đổi): phần lớn dòng đọc được; đoạn Refusal và câu dạng "(Claude Code: `start_session`, …)" đọc sai, nên cần quy tắc bỏ mục và thay câu.

### Thay đổi theo file

- `adapters/_shared/neutral.mjs` (mới): danh sách lọc, quy tắc, hàm biến đổi.
- `adapters/{codex,cursor,antigravity}/adapter.mjs`: khai hàm biến đổi.
- `cli/lib/write.mjs`, `cli/build.mjs`: nhận và áp hàm biến đổi.
- `test/contract/`: contract mới cho AC3.2 và AC3.9–AC3.12.
- `.manifest.json` của 7 nguồn, `plugins/_versions.lock.json`.
- `docs/architecture.md`, `docs/specs/projection/spec.md`: mô tả bước lọc.

## Ảnh hưởng spec

- projection: thêm R9

## Ngoài phạm vi và anti-goal

- Không lọc script, file JSON, file khuôn; chúng còn chuỗi trong danh sách.
- Không bù hook, agent, workflow cho Codex và Cursor.
- Không viết lại nội dung nguồn để đọc trung tính hơn.
- Không đổi một byte nội dung nào của bản claude ngoài version.

## Ràng buộc

Theo [requirement.md](requirement.md).

## Kiểm thử

| AC | Cách kiểm |
|---|---|
| AC3.2 | Contract quét ba bản chiếu bằng danh sách lọc |
| AC3.9 | Contract so file chép ở `build/claude` với nguồn, đếm từng nhóm chuỗi; một lần so `build/claude` trước và sau nhánh |
| AC3.10 | Contract so byte script và template giữa bốn bản chiếu với nguồn |
| AC3.11 | Contract chạy từng quy tắc bỏ mục và thay câu trên nguồn |
| AC3.12 | Contract so số ô bảng và rào code, tìm cụm đọc sai |
| AC3.13 | Contract kiểm các câu về hook của aip không còn trong ba bản chiếu; review đọc diff bản lọc |

Lệnh: `npm run build`, `npm test`.

## Để builder quyết

- Tên hàm, cấu trúc bảng quy tắc, chữ cụ thể của quy tắc thay câu.
- Chữ thay thế cho chuỗi không có trong bảng ở `Quyết định của agent`.

## Rủi ro và câu hỏi mở

- [Unverified] Codex, Cursor, Antigravity hiểu các cụm "model nhẹ", "công cụ subagent"; chưa chạy thử trên công cụ thật.
- Quy tắc thay câu khớp nguyên văn, nên request P3 sửa một câu có quy tắc sẽ gặp test đỏ và phải sửa quy tắc.
- Script còn in chuỗi Claude khi chạy trên provider khác (vd `dispatch.mjs` nhắc `start_session`).

## Minor đã phân loại (2026-12-29)

- Quy tắc "model <tầng>" không nuốt số phiên bản, sinh "model mạnh 5.6" — task 1 — sửa ngay (đã sửa 859b0b7a)
- Contract 61 không kiểm chữ thay thế theo cặp vào/ra — task 1 — sửa ngay (đã sửa 859b0b7a)
- "gọi công cụ gọi skill" lặp chữ trong bản codex — task 1 — sửa ngay (đã sửa 859b0b7a)
- Bản codex còn câu ngầm định có cổng hoặc hook của aip — task 2 — sửa ngay (đã sửa 859b0b7a)
- Quy tắc bỏ mục không có `end` cắt tới hết file mà contract chưa đỏ khi nguồn nối mục mới — task 2 — sửa ngay (đã sửa 859b0b7a)
- `agents-in-ci` bản lọc mất lời nhắc giới hạn công cụ, số lượt, ngân sách cho agent CI — task 2 — bỏ: plan đã duyệt bỏ các dòng nêu cờ dòng lệnh đó
- Kiểm rào code chỉ xét số chẵn, không so số cặp với nguồn — task 3 — bỏ: chỉ đòi thêm độ phủ, đầu ra hiện tại đúng
- Contract 61 không đỏ khi nội dung mới chèn giữa `start` và `end` của một quy tắc bỏ mục — task 2 — gộp follow-up F1 (contract bộ lọc chặt hơn)
- Contract 61 không kiểm `start` của quy tắc bỏ mục chỉ khớp ở file `source` — task 2 — gộp follow-up F1 (contract bộ lọc chặt hơn)
- Bản lọc còn `workflows:workflow-<slug>` ở `orchestrator/references/install-check.md` — task 2 — gộp follow-up F2 (mở rộng danh sách lọc)
- Bản lọc còn số "5.5" không kèm tên model ở `model-routing.md` — task 3 — gộp follow-up F2 (mở rộng danh sách lọc)
- README mục "New provider behavior" không nhắc `transform` — task 4 — sửa ngay (đã sửa 67c54a1e)
- Test cài core vẫn đạt nếu nội dung principles lọc ra rỗng, chưa kiểm độ dài — task 4 — bỏ: chỉ đòi thêm độ phủ, đầu ra hiện tại không rỗng

## Sau tự rà soát (2026-12-29)

- Tên model nằm trong URL, slug hay id được giữ nguyên ở bản chiếu (sửa ở `8010bcf3`): thay vào là hỏng liên kết (AC3.12). Nguồn hiện tại không có chuỗi như vậy. Nếu nguồn thêm, contract AC3.2 sẽ đỏ vì chưa có ngoại lệ.
- Còn lại sau review bản sửa: dạng "model sonnet/opus" chỉ thay tên đầu; tên tầng kèm số phiên bản rồi nối `-` hoặc `/` sinh "model mạnh 5.6-…"; id dạng `@ngày` vẫn bị thay. Nguồn hiện tại không có các dạng này.

## Follow-up

- F1, contract bộ lọc chặt hơn: kiểm đoạn giữa `start` và `end`, tính duy nhất của `start`, chọn file quét độc lập với `isInstructionFile`, ngoại lệ cho URL và id.
- F2, mở rộng danh sách lọc: ngoài hai mục ở trên, bản lọc còn chuỗi riêng Claude nằm ngoài danh sách hẹp đã duyệt, vd `Read`, `Grep`, `Glob`, `/clear`, `/compact`, `CLAUDE_CODE_SUBAGENT_MODEL`, statusline.
