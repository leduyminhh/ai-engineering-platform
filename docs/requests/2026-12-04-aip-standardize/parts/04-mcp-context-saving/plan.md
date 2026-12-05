# Part 04 — Hướng dẫn giảm context MCP/plugin Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** thêm reference `core/skills/using-aip/references/mcp-context.md` (≤ 80 dòng, 4 mục a–d) hướng dẫn người dùng tự giảm context do MCP server và plugin không liên quan; `using-aip/SKILL.md` trỏ tới nó; bump `core/.manifest.json` và khoá versions.
**Architecture:** một reference Markdown cạnh `agents-in-ci.md`; nội dung chỉ nêu tên lệnh/khoá đã có trong mục Spike của `design.md`, mọi thứ chưa xác nhận gắn nhãn [Unverified]; quan hệ với aip chỉ mô tả hook `guard-mcp` (không đổi hook).
**Tech Stack:** Markdown; `node cli/build.mjs`, `node cli/lib/versions.mjs --lock`, `node test/validate.mjs`.
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/skills/using-aip/references/mcp-context.md` | hướng dẫn giảm context MCP/plugin (4 mục a–d) | Task 1 |
| `core/skills/using-aip/SKILL.md` | thêm một dòng trỏ tới reference trong `## Tham chiếu` | Task 1 |
| `core/.manifest.json` | tăng version của core (nội dung projected đổi) | Task 2 |
| `plugins/_versions.lock.json` | khoá versions khớp build sau bump | Task 2 |

## Global Constraints
- Part này chạy sau part 01 (audit đã đọc `using-aip/SKILL.md` trước khi dòng trỏ được thêm).
- Không sửa 7 file của request 1: `backend-llm-integration`, `backend-implement`, `backend-code-review`, `workflows/orchestrator/WORKFLOW.md`, `core/skills/plan-execution/references/model-routing.md`, `evals/README.md`, `evals/README_VI.md`; giao của `git diff --name-only $(git merge-base HEAD master)..HEAD` với 7 file này là rỗng.
- Reference dài tối đa 80 dòng; có đủ 4 mục: (a) xem server/plugin đang nạp và chi phí, (b) tắt theo project, (c) tool search, (d) quan hệ với `mcpAllow`/`mcpDeny` của aip.
- Chỉ dùng các tên sau (từ mục Spike của `design.md`): lệnh `/mcp`, `/context`, `claude plugin details`, `claude plugin disable`, `claude plugin enable`, `/reload-plugins`; khoá `enabledPlugins`, `disabledMcpjsonServers`, `enabledMcpjsonServers`, `enableAllProjectMcpServers`, `disabledMcpServers`, `enabledMcpServers`; biến `ENABLE_TOOL_SEARCH`; thuộc tính `alwaysLoad`. Tên khác chỉ dùng khi gắn [Unverified].
- Không khẳng định: kiểu giá trị của `enableAllProjectMcpServers`, `enabledMcpjsonServers`, `disabledMcpjsonServers`; việc tắt plugin có dừng MCP server của plugin. Cả hai ghi [Unverified].
- Nêu rõ file chứa từng khoá: `disabledMcpServers`/`enabledMcpServers` nằm trong `~/.claude.json` (đặt qua `/mcp`), `enabledPlugins` và `disabledMcpjsonServers` nằm trong settings; plugin tắt riêng máy bằng `false` trong `.claude/settings.local.json`.
- Mục (d): `mcpDeny` chỉ chặn lời gọi tool (hook `guard-mcp`); câu "định nghĩa tool vẫn có thể được nạp vào context" gắn [Inference]; muốn giảm context phải tắt ở phía Claude Code.
- Mọi bước ghi cấu hình là hướng dẫn người dùng tự làm; không bước nào bảo agent đọc, in hay sửa `~/.claude.json`, `.mcp.json` (phần `env`/`headers`) hay `.claude/settings*.json`. Không ghi số bản Claude Code hay đường dẫn tuyệt đối của người dùng.
- Không đổi `description` của `using-aip`; `SKILL.md` ≤ 300 dòng.
- Không ghi model ID, giá, tham số API: số khớp `claude-[a-z]+-[0-9.]+` và `budget_tokens|per (million|MTok)` ở `plugins/`, `core/`, `workflows/` vẫn bằng 0 (`calc: 0 + 0 = 0`).
- Văn bản cho người đọc viết tiếng Việt có dấu, tự nhiên (skill `engineering-writing-style`). Commit không có dòng `Co-authored-by`.

## Review Focus
- Khoá đặt nhầm file (settings thay vì `~/.claude.json`): Task 1, bảng đối chiếu `khẳng định → file:line → khớp|lệch` và reviewer đọc mục (b).
- Khẳng định chưa xác nhận lọt vào dưới dạng chắc chắn: Task 1, reviewer đối chiếu từng khẳng định với mục Spike và nhãn [Unverified].
- Quên `--lock` hoặc build cũ sau bump: Task 2, `npm test` (contract `60-versions`) bắt lock lệch.
- Reference không được SKILL.md trỏ trực tiếp: Task 2, contract `81-references` trong `npm test`.

### Task 1: Viết reference và dòng trỏ trong using-aip
**Kind:** DOCS
**TDD:** không — chỉ nội dung Markdown projected; test hồi quy là contract `81-references` và `55-routing` có sẵn
**Ước lượng:** 25'
**Phủ AC:** AC5.1, AC5.2, AC5.3, AC5.4, AC5.5
**Files:**
- Create: `core/skills/using-aip/references/mcp-context.md`
- Modify: `core/skills/using-aip/SKILL.md`
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: mục Spike và quyết định 10–16 của `docs/requests/2026-12-04-aip-standardize/design.md`; hook `core/hooks/scripts/guard-mcp.mjs` (chỉ đọc để mô tả)
- Produces: `references/mcp-context.md`; dòng `[references/mcp-context.md](references/mcp-context.md)` trong `## Tham chiếu` của `using-aip/SKILL.md`

- [ ] **Step 1:** Đọc `core/hooks/scripts/guard-mcp.mjs` và `docs/specs/hooks-gates/spec.md` (R1, R2) để mô tả đúng hành vi `mcpAllow`/`mcpDeny` ở mục (d); đọc `core/skills/using-aip/references/agents-in-ci.md` để khớp giọng và cách trình bày.
- [ ] **Step 2:** Viết `mcp-context.md` theo Global Constraints, 4 mục (a)–(d), ≤ 80 dòng. Mở đầu một câu nêu mục đích; cuối có câu "xem docs Claude Code của bản đang dùng" thay cho số bản.
- [ ] **Step 3:** Thêm một dòng vào `## Tham chiếu` của `core/skills/using-aip/SKILL.md` trỏ `references/mcp-context.md` kèm một cụm mô tả; không đổi chỗ nào khác (kể cả `description`).
- [ ] **Step 4 (đối chiếu khẳng định với code):** liệt kê từng khẳng định kiểm được trong reference (tên lệnh, tên khoá, tên file chứa khoá, hành vi `guard-mcp`), đối chiếu với mục Spike của `design.md` và với `guard-mcp.mjs`; ghi bảng `khẳng định → file:line → khớp|lệch` vào báo cáo task; dòng lệch thì sửa hoặc gắn [Unverified].
- [ ] **Step 5:** Kiểm `wc -l` của reference ≤ 80 và của `SKILL.md` ≤ 300; chạy `node test/validate.mjs --only 81-references`. Mong đợi: xanh.
- [ ] **Step 6:** Commit qua `git-workflow` (thân tiếng Việt).

### Task 2: Bump version, khoá và kiểm chứng
**Kind:** TOOLING
**TDD:** không — chỉ bump version và khoá; kiểm bằng contract `60-versions` và `npm test`
**Ước lượng:** 15'
**Phủ AC:** AC4.1, AC4.3, AC4.4, AC5.6
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: `references/mcp-context.md` và dòng trỏ trong `core/skills/using-aip/SKILL.md` do Task 1 tạo
- Produces: `core/.manifest.json` có version tăng; `plugins/_versions.lock.json` khớp build

- [ ] **Step 1:** Tăng version trong `core/.manifest.json` (tăng patch hoặc minor theo tiền lệ của core, ghi lựa chọn trong thân commit).
- [ ] **Step 2:** Chạy `npm run build`, rồi `node cli/lib/versions.mjs --lock`. Mong đợi: lock cập nhật, không từ chối (nó từ chối nếu nội dung đổi mà version không đổi).
- [ ] **Step 3:** Chạy `npm test`. Mong đợi: exit 0 (nếu có lỗi chỉ ở test đã biết do `.claude/aip-gate.json` của máy thì nêu rõ). Chạy `node scripts/routing-score.mjs`: mong đợi không tụt dưới ngưỡng `test/routing/rank1.lock.json`; không chạy `--lock`.
- [ ] **Step 4:** Chạy `git diff --name-only $(git merge-base HEAD master)..HEAD` và kiểm giao với 7 file của request 1 là rỗng; đếm lại hai mẫu `claude-…`/`budget_tokens|per (million|MTok)` bằng Grep (mong đợi 0 và 0).
- [ ] **Step 5:** Commit qua `git-workflow`; thân commit ghi lệnh `npm test`, exit code, số pass/fail và điểm routing.
