# Thiết kế: Cổng commit qua git-workflow

- Ngày: 2026-12-10
- Trạng thái: in-progress — nhánh feature/commit-via-git-workflow (G1 duyệt 2026-12-10); spike S2–S4 đã kiểm, S1 kiểm thật ở task đầu
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Agent commit mà không gọi skill `core:git-workflow`, nên bước kiểm nhánh, worktree và dừng trên nhánh protected bị bỏ qua (số liệu và nguồn ở [requirement.md](requirement.md), mục Bối cảnh). Hook hiện chỉ kiểm định dạng message, còn lời nhắc gọi skill là chữ trong câu bootstrap. Request này biến việc "đã gọi skill" thành điều hook kiểm được.

## Quyết định đã chốt

Các điểm sau do người dùng xác nhận, không phải quyết định của agent:

- Mọi commit trong project có aip đi qua `core:git-workflow`, kể cả workflow lẫn code thường.
- Cổng cứng trong `guard-bash`: deny `git commit` và `git merge` khi phiên hoặc subagent chưa gọi Skill `core:git-workflow` kể từ lần compact gần nhất.
- Mode `open` bỏ cổng. Lỗi nội bộ fail-open như các hook khác.
- Ngoài phạm vi (người dùng loại): worktree cho part tuần tự, `dispatch.mjs` trả cwd worktree, giữ cwd khi chuyển thẻ `own_initiative`, nhắc ở session-start khi đứng ở checkout chính (F2–F6 trong báo cáo điều tra).

### Quyết định của agent

- **Phạm vi lệnh** gồm `commit`, `merge`, `revert`, `cherry-pick` (tạo commit ngoài hai lệnh người dùng nêu). Không gồm `rebase`, `commit-tree`, `am`. [Inference] `rebase` không tạo commit mới theo nghĩa cổng cần; `commit-tree` và `am` ít gặp trong luồng aip. Nếu gặp thì nâng phạm vi bằng request sau.
- **Lối thoát của `--abort`, `--quit`, `--skip`** không bị chặn vì không tạo commit mới. `--continue` vẫn bị chặn vì `cherry-pick --continue` và `revert --continue` tạo commit.
- **Không thêm khoá cấu hình.** `open` là lối thoát duy nhất, cùng cách với các cổng khác.
- **Thiếu `session_id` thì bỏ qua cổng.** Test cũ (`test/contract/90-hooks.contract.mjs`, helper `d()`) gọi `decide()` không có `session_id`; Claude Code thật luôn gửi trường này.
- **Dấu không hết hạn theo thời gian**, chỉ bị xoá khi `compact` hoặc `clear`. Rác trong thư mục tạm chấp nhận được (vài byte mỗi phiên).
- **Subagent tự gọi skill.** Dấu tách theo `agent_id` vì `plan-execution` chỉ cho subagent của part commit và `inline.md` đã bảo subagent gọi skill. Dấu của `main` không mở cổng cho subagent.
- **Chỗ đặt cổng**: sau `commitDeny` và trước nhánh `open` trong `decide()`, để `open` vẫn bỏ qua nhưng chữ kiểm định dạng cũ không đổi thứ tự.
- **Cổng là rào nhắc, không phải sandbox.** Agent có thể lách bằng cách ghi thủ công vào thư mục dấu; không chặn việc này (xem Rủi ro).

## Hướng đã chọn và hướng bị loại

### A. Ghi dấu bằng sự kiện hook (chọn)

Script mới `core/hooks/scripts/mark-git-workflow.mjs` đăng ký hai sự kiện:

- `PreToolUse` với matcher `Skill`: `tool_input.skill` có phần sau dấu `:` cuối (hoặc toàn chuỗi) là `git-workflow` thì ghi dấu cho (`session_id`, `agent_id` hoặc `main`).
- `UserPromptExpansion` với matcher `^(core:)?git-workflow$`: người dùng gõ `/core:git-workflow` thì ghi dấu cho (`session_id`, `main`).

`guard-bash` kiểm dấu trước khi deny. `session-start` xoá dấu khi `source` là `compact` hoặc `clear`.

Ưu điểm: không đọc transcript; chi phí một lần stat; không phụ thuộc định dạng file không được tài liệu hoá. Nhược điểm: phụ thuộc hai sự kiện chưa kiểm trên phiên thật (xem Spike).

### B. Đọc transcript (loại)

Hook đọc `transcript_path` (subagent: `<dir>/subagents/agent-<agent_id>.jsonl`), tìm `tool_use` của Skill `core:git-workflow` sau `compact_boundary` gần nhất.

Loại vì ba lý do:

1. Tài liệu hooks ghi transcript "is written asynchronously and may lag the in-memory conversation" (nguồn: https://code.claude.com/docs/en/hooks, đọc qua agent nên là nguồn thứ cấp). Lời gọi skill vừa xong có thể chưa có trong file, nên cổng sai ngay lần đầu.
2. Định dạng JSONL (`compact_boundary`, thẻ `<command-name>`) không được tài liệu hoá là contract.
3. Transcript có thể tới khoảng 18 MB; đọc lại mỗi lần commit là chi phí không chấp nhận được trong hook 10 giây.

**Lệch có chủ đích:** người dùng đã xác nhận "hook đọc transcript" ở mức ý tưởng. Agent chọn A vì cùng mục tiêu (cổng hook sau compact) nhưng tránh ba rủi ro trên. Lệch này được nêu ở G1 để người dùng duyệt.

### C. Chỉ siết câu chữ baseline và skill (loại)

Hiện trạng đã cho thấy chữ không đủ: câu bootstrap đã nêu việc gọi `core:git-workflow` từ trước nhưng commit vẫn bỏ qua skill. Giữ C làm phần bổ sung (AC5.2), không làm cơ chế chính.

## Hiện trạng đã đọc (2026-12-10)

| Điểm | Vị trí | Ghi chú |
|---|---|---|
| Chặn định dạng commit | `core/hooks/scripts/guard-bash.mjs` `commitDeny`, dòng 386–400 | `Co-Authored-By` và header; `commitDeny` đã tách lệnh `commit` bằng `withDirs(expandShells(segs), cwd, msys)` |
| Chặn non-ASCII qua `-m` | `guard-bash.mjs` dòng 1179 (`DENY_COMMIT`) | Không liên quan cổng |
| Comment sai | `guard-bash.mjs` dòng 1865 | Mô tả cổng chưa có; sửa cùng request |
| Thứ tự trong `decide()` | `guard-bash.mjs` khoảng dòng 1865–1866 | `commitDeny` chạy trước; `effMode() === 'open'` trả sớm ở dòng sau |
| Bootstrap | `session-start.mjs` dòng 30 (`BOOTSTRAP`) | Đo mã nguồn ≈ 1175 ký tự; trần 1200 do test kiểm |
| Đăng ký hook | `core/hooks/hooks.json` | `PreToolUse` có `Bash\|PowerShell`, file tools, `mcp__.*`; chưa có `Skill` và `UserPromptExpansion` |
| Điều kiện compact/clear | `session-start.mjs` dòng 275–280 | Đã có nhánh `source`; `resume`/`fork` đi nhánh riêng |
| Định danh subagent | `guard-files.mjs` dòng 209 dùng `input.agent_type` | Repo chưa dùng `agent_id` ở đâu |
| Test không có `session_id` | `test/contract/90-hooks.contract.mjs`, helper `d()` | Gọi `decide(bash(cmd), on(br))` |

## Thiết kế

Mọi đường dẫn tính từ gốc repo.

### 1. Thư mục dấu

Dấu là thư mục nằm dưới `os.tmpdir()`, không nằm trong cây làm việc:

```
<os.tmpdir()>/aip-git-workflow/<sha256(session_id)>/<agentKey>
```

`agentKey` là `main` khi không có `agent_id`, ngược lại là `sha256(agent_id)`. Một file rỗng là một dấu. Băm `session_id` để không đưa giá trị thô vào tên file.

```js
// Dấu nằm ngoài cây làm việc (AC3.4); băm id để tên file không lộ giá trị thô.
export const markDir = (sessionId) =>
  path.join(os.tmpdir(), 'aip-git-workflow', sha256(sessionId));
export const markFile = (sessionId, agentId) =>
  path.join(markDir(sessionId), agentId ? sha256(agentId) : 'main');
```

Xoá theo phiên (AC4.1) là một lệnh `fs.rmSync(markDir(sid), { recursive: true, force: true })`, không cần liệt kê agent.

### 2. `core/hooks/scripts/mark-git-workflow.mjs` (mới)

- Đọc stdin JSON; mọi lỗi nuốt, luôn exit 0, không in gì (AC3.3).
- `PreToolUse` + `tool_name === 'Skill'`: lấy `tool_input.skill`; khớp `^(?:[^:]+:)?git-workflow$` thì ghi dấu.
- `UserPromptExpansion`: khớp lệnh `core:git-workflow` hoặc `git-workflow`, ghi dấu cho `main`. [Unverified] tên trường của sự kiện này (xem Spike S2).
- Ghi bằng `fs.mkdirSync(dir, { recursive: true })` rồi `fs.writeFileSync(file, '')`. Không đụng cây làm việc.

### 3. `core/hooks/scripts/guard-bash.mjs`

Thêm hàm `gitWorkflowDeny(cmd, input, cwd, msys)`, gọi trong `decide()` sau `commitDeny` và trước `effMode() === 'open'`:

1. `input.session_id` thiếu → `null` (AC1.7).
2. `effMode() === 'open'` → `null` (AC1.6). `effMode()` chỉ đọc cấu hình khi có `permission_mode: bypassPermissions`, nên phiên thường không tốn lời gọi git nào.
3. Lấy các đoạn `gc` của `git` qua cùng đường parse `commitDeny` dùng (`withDirs(expandShells(segs), cwd, msys)`), lọc `gc.sub` ∈ {`commit`, `merge`, `revert`, `cherry-pick`} và loại cờ `--abort`, `--quit`, `--skip`. Không đọc chuỗi thô, nên chuỗi trong nháy không bị nhầm (AC1.5).
4. Không có đoạn nào → `null`.
5. Kiểm `markFile(session_id, agent_id)`; có thì `null`. Không có thì trả deny với lý do ngắn: "Lệnh tạo commit mà phiên chưa gọi skill core:git-workflow (sau compact phải gọi lại). Mở: gọi công cụ Skill `core:git-workflow` rồi chạy lại, hoặc người dùng chạy `aip mode open`."
6. Toàn hàm bọc `try/catch` → `null` (AC6.2).

Sửa comment dòng 1865 cho đúng với code.

### 4. `core/hooks/scripts/session-start.mjs`

Khi `source` là `compact` hoặc `clear` và `session_id` có mặt: `fs.rmSync(markDir(sid), { recursive: true, force: true })` trong `try`. Không ảnh hưởng `startup`/`resume` (AC4.2). Lỗi → bỏ qua (AC4.3).

Câu bootstrap (dòng 30): giữ cụm `core:git-workflow`, thêm một mệnh đề ngắn về cổng và việc gọi lại sau compact, bù bằng cách rút chữ ở chỗ khác để không vượt 1200 ký tự (AC5.3).

### 5. `core/hooks/hooks.json`

```json
{ "matcher": "Skill", "hooks": [ { "type": "command", "command": "node", "args": ["${CLAUDE_PLUGIN_ROOT}/hooks/scripts/mark-git-workflow.mjs"], "timeout": 10 } ] }
```

và một mục `UserPromptExpansion` với matcher `^(core:)?git-workflow$`, cùng script. Mọi mục `PreToolUse` khác giữ nguyên.

### 6. Tài liệu và skill

- `docs/aip-gate.md` và `docs/aip-gate_VI.md`: mục hook nêu cổng, lối thoát `open`, và việc gọi lại sau compact.
- `CLAUDE.md`, đoạn Hooks: thêm một câu về `mark-git-workflow.mjs` và cổng; không viết lại đoạn.
- `core/skills/git-workflow/SKILL.md`: một dòng nêu cổng hook và thứ tự gọi skill trước commit.
- `docs/specs/hooks-gates/spec.md`: R28 (cổng commit) và R29 (ghi và xoá dấu). Cập nhật ở bước gộp, không phải lúc viết design.

### 7. Phiên bản

`core/.manifest.json` tăng version (hook đổi hành vi, có script mới); `node cli/build.mjs --target all` rồi `node cli/lib/versions.mjs --lock`.

## Kiểm thử

Tuân thủ ranh giới test: contract cho hành vi hook, pin cho văn bản.

| AC | Tầng | Test |
|---|---|---|
| AC1.1–AC1.7, AC6.2 | đơn vị (`decide()` với seam `reader`, `config`; `session_id` và thư mục dấu tạo trong tmp) | `test/contract/99-git-workflow-gate.contract.mjs` |
| AC2.1, AC2.2 | đơn vị (`agent_id` khác nhau, cùng `session_id`) | cùng file |
| AC3.1–AC3.4 | tiến trình thật (`node mark-git-workflow.mjs`, stdin JSON, `cwd` là repo tạm) | cùng file |
| AC4.1–AC4.3 | tiến trình thật (`session-start.mjs`, `source` khác nhau) | cùng file |
| AC5.1 | pin nội dung `hooks.json` | `test/content/41-git-workflow-gate.pin.mjs` |
| AC5.2, AC5.3 | pin nội dung (cụm bắt buộc trong các file; đo độ dài `BOOTSTRAP`) | cùng pin 41; trần 1200 đã có ở test hiện tại |
| AC6.1 | đơn vị với spy `execFileSync` | cùng file 99 |
| AC7.1 | toàn bộ | `npm test` trong clone sạch |

Test 90 không sửa: các ca không có `session_id` tiếp tục đi qua cổng. Ca mới về cổng dùng `session_id` rõ ràng.

## Spike giả định (đã chạy 2026-12-10, đọc-only, không tốn lượt model)

Nguồn chung: plugin chính thức `claude-security` (`~/.claude/plugins/marketplaces/claude-plugins-official/plugins/claude-security/hooks/`) và `skill-creator`, cài cùng Claude Code 2.1.337.

- **S1 — `PreToolUse` matcher `Skill` bắt lời gọi công cụ Skill.** Một phần đã kiểm: `skill-creator/scripts/run_eval.py:164` đọc sự kiện có `tool_name == "Skill"` và `tool_input["skill"]`, nên tên tool và khoá đúng. [Inference] `PreToolUse` khớp matcher theo `tool_name` cho mọi tool (như `mcp__.*` của `guard-mcp` đang chạy), nên `Skill` khớp được; chưa thấy plugin nào đăng ký matcher này. Kiểm thật ở task đầu của plan (smoke trên phiên thật, cài bản nhánh); sai thì dừng và quay về G1 với hướng B.
- **S2 — `UserPromptExpansion`.** Đã kiểm: `claude-security/hooks/hooks.json` đăng ký sự kiện này với matcher regex theo tên skill (`^claude-security:threat-model$`), nên tên sự kiện hợp lệ và matcher là regex. `hooks.sh:22` đọc `session_id` từ stdin của nó; `hooks.py:960` đọc `prompt_id`. Matcher đã lọc đúng lệnh, nên script không cần đọc trường tên lệnh: khớp sự kiện là ghi dấu `main`.
- **S3 — `agent_id` trong stdin của hook ở subagent.** Đã kiểm gián tiếp: `claude-security/hooks/hooks.sh:23` và `hooks.py:954,1174` dùng sự có mặt của `"agent_id"` để nhận ra hook chạy trong subagent; tài liệu hooks ghi `agent_id`, `agent_type` là trường chung khi hook chạy trong subagent.
- **S4 — parser với `merge`, `revert`, `cherry-pick`.** Đã kiểm: `parse()` của `guard-bash.mjs` tách `git merge feature/x`, `git -C /e/x revert abc`, `git cherry-pick --abort`, `git merge --abort`, `git commit -F m.txt` thành segment đúng; `gc.sub` lấy lệnh con sau cờ `-C` như đang dùng cho `commit` và `push`.

Baseline `npm test` trên `master` 791ffa24 (2026-12-10): 12338 pass, 1 fail (`P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực`, đỏ sẵn do repo đặt `mode: full`, đã ghi ở các request trước); AC7.1 chạy ở clone sạch.

### Trả lời builder check

- Subagent implementer không commit (`plan-execution/references/prompts/implementer.md:38`); subagent part đã được dặn gọi Skill trước commit (`inline.md:27,73`). Không cần sửa prompt.
- `resume`/`fork`: quyết định của agent: dấu theo `session_id`; nếu `session_id` đổi thì cổng deny tới khi gọi lại skill (sai theo hướng an toàn). Không thêm xử lý riêng.
- Để builder quyết: cách tiêm seam kiểm dấu vào `decide()` (tham số tuỳ chọn cuối hoặc trường trong đối tượng phụ thuộc sẵn có), miễn chữ ký cũ mà test 90 dùng không đổi.

## Ảnh hưởng spec

- hooks-gates: thêm R28, R29

Baseline spec (`docs/specs/baseline/spec.md`) không nhắc câu bootstrap, nên không đổi. `AGENTS.md` giữ nguyên, vì file này phải byte-identical với `core/agents/AGENTS.template.md` và request không đổi rule.

## Ngoài phạm vi và anti-goal

- Worktree cho part tuần tự, `dispatch.mjs` trả cwd worktree, giữ cwd khi chuyển thẻ `own_initiative`, nhắc ở session-start khi đứng ở checkout chính (F2–F6): request khác.
- Commit không đi qua công cụ Bash hay PowerShell của Claude Code (IDE, `gh`, script ngoài) không nằm trong cổng.
- `rebase`, `commit-tree`, `am`: không thuộc phạm vi (xem Quyết định của agent).
- Không phải sandbox: không chống agent cố ý ghi tay vào thư mục dấu.
- Không chặn `git commit` ở phiên không dùng aip (không có plugin `core`).

## Ràng buộc

- Zero dependency, chỉ `node:` built-in.
- Hook fail-open; không ghi vào cây làm việc; dấu ngoài repo.
- Không đổi kết quả `decide()` cho mọi đầu vào cũ ngoài việc thêm cổng cho lệnh commit/merge/revert/cherry-pick chưa có dấu và có `session_id`.
- Văn bản cho người đọc tiếng Việt có dấu.

## Rủi ro và câu hỏi mở

- **[Inference] Hướng A còn phụ thuộc S1** (matcher `Skill` của `PreToolUse`). Nếu smoke ở task đầu sai, dừng và quay về G1 với hướng B. Đây là rủi ro chặn hướng duy nhất còn lại.
- **Mất dấu ngoài ý muốn.** Khởi động lại máy làm mất `os.tmpdir()`, hoặc `resume`/`fork` đổi `session_id` [Unverified]. Hệ quả: cổng deny tới khi gọi lại skill. Chấp nhận được vì sai theo hướng an toàn, nhưng tăng ma sát.
- **Lách cổng.** Agent có thể ghi thủ công vào thư mục dấu hoặc gọi `git` qua `sh -c`/`eval` (parse hiện chỉ đi qua `expandShells` một lớp). [Inference] Phần lớn ca là vô ý; ca cố ý nằm ngoài phạm vi (xem Ngoài phạm vi).
- **Nhiễu ngữ cảnh.** Deny lặp sau mỗi compact có thể làm model gọi skill thừa. Đo sau khi merge; chưa có số đo.
- **Thay đổi bootstrap gần trần.** Mọi chữ thêm vào câu bootstrap phải bù; test 1200 là rào duy nhất.
- **Chưa có ADR.** Quyết định hướng A (và loại B) là quyết định đáng lưu theo skill `engineering-adr`. Request này chỉ ghi `requirement.md` và `design.md` theo yêu cầu; ADR nên viết sau khi người dùng duyệt G1, `Status: Proposed` chờ người chốt.
- **Baseline `npm test`.** Đã chạy (mục Spike): 1 fail có sẵn do `.claude/aip-gate.json` cục bộ đặt `mode: full`; AC7.1 chạy trong clone sạch.
- **Windows: thư mục tạm hỏng vẫn deny.** Trên Windows, `stat` đi xuyên một file trả `ENOENT` (không phải lỗi I/O), nên khi `os.tmpdir()/aip-git-workflow` bị chiếm bởi một file thường thì cổng vẫn coi là chưa có dấu và deny. Ca FS thật của AC1.7 chỉ chạy trên POSIX; trên Windows AC1.7 được phủ bằng seam `hasMark` ném lỗi.

## Ruling và số đo khi thực thi (2026-12-10)

- **S1 đạt trên phiên thật**: `claude -p "Gọi công cụ Skill với skill là core:git-workflow" --plugin-dir build/claude/plugins/core --model haiku --allowedTools Skill --output-format json` (Claude Code 2.1.337) ghi dấu `main`; review cuối thấy thêm dấu thật của phiên tương tác chạy request này. Giữ hướng A.
- **AC6.1 đo bằng seam**: đếm lời gọi `hasMark`/`currentBranch`/`reader` của `decide()` (1/0/0) thay cho spy `execFileSync`, vì ESM không spy được import `node:child_process` mà không thêm seam; `execFileSync` của `guard-bash` chỉ nằm sau seam `currentBranch`. Chạy lại: `node test/validate.mjs --only git-workflow-gate`.
- **AC1.7 hiểu theo nghĩa rộng**: mọi lỗi FS khác `ENOENT` khi đọc dấu đều cho lệnh qua (`hasMark` dùng `statSync(…, { throwIfNoEntry: false })`); sửa ở `8fd97058` sau review cuối.
- **Số đo**: bootstrap 1111 → 1168 ký tự (trần 1200); `npm test` trên clone sạch của `61e38d8b`: 12374 pass, 0 fail; checkout chính: 12380 pass, 1 fail có sẵn (P4e, do `aip-gate.json` cục bộ).

## Minor đã phân loại (2026-12-10)

- AC3.3 chưa có ca thư mục tạm không ghi được — task 1 — sửa ngay (ca POSIX trong contract 99) (đã sửa 8fd97058)
- Regex bỏ BOM ở `mark-git-workflow.mjs` chứa ký tự U+FEFF viết thẳng — task 1 — bỏ: cùng mẫu `guard-bash.mjs`, hành vi đúng
- `gitWorkflowDeny` thiếu tiền lọc chuỗi trước parse (~0,3 ms mỗi lệnh; ~0,9 s với lệnh 8000 đoạn bất thường, dưới timeout 10 s) — task 2 — gộp follow-up
- Docs cổng chưa nói cờ thoát khớp theo từ sau lệnh con và cổng chỉ áp khi có `session_id` — task 4 — sửa ngay (docs/aip-gate.md, docs/aip-gate_VI.md) (đã sửa 6fd835a5)
- `task-4-report` thiếu bảng đối chiếu khẳng định của Step 3 — task 4 — bỏ: reviewer đã đối chiếu độc lập, khớp
