# Thiết kế: Cảnh báo `&&` trong lệnh Bash và rule ngắn trong brief worker
- Ngày: 2026-12-08
- Trạng thái: merged 8a0ebf35
- Requirement: [requirement.md](requirement.md)
## Vấn đề và lý do
Rule 8 của `AGENTS.md` ("One Bash command per call. No `&&` chains") bị vi phạm nhiều nhất trong các rule đã đo: 29% lệnh phiên chính ở aip khi rule đã nạp, 55% ở subagent, `haiku` 69% (số liệu và mức chắc ở [requirement.md](requirement.md), "Bối cảnh"). Văn bản rule làm giảm khoảng 15 điểm phần trăm nhưng không về 0; có hook thì trailer `Co-Authored-By` về 0 [Inference]. Rule cũng không nói cách thay `cd X && …`, mà đó là 62–91% ca.

Hiện trạng đã đọc (2026-12-08):
- `guard-bash.mjs` có `decide()` trả `{decision, reason}` hoặc `null`; `main()` chỉ in `permissionDecision`. Chưa có đường in cảnh báo không kèm quyết định.
- `scanWords(cmd)` đã tách lệnh theo nháy, `$(…)`, backtick, `\`, xuống dòng và biết độ sâu từ khoá `if/for/while/until/case/{` (`kwDepth`) và `(` (`paren`). Mỗi đoạn có `sep` ∈ `;`, `&&`, `||`, `|`, `&`, nhưng chưa ghi `&&` đó nằm trong cấu trúc hay ở mức cao nhất.
- `stripSimpleHeredocs()` bỏ thân heredoc đơn giản (`cat`/`tee` với delimiter có nháy), trả `null` cho heredoc khác (vd `git commit -F - <<'EOF'`).
- `GATE_KEYS` có 19 khoá; khoá cảnh báo/trung tính dùng trust `any` (vd `resumeWarn`).
## Quyết định đã chốt
Các điểm sau do người giao việc nêu sẵn, không phải quyết định của agent:
- Cảnh báo trước, chưa chặn; bật mặc định; tắt bằng một khoá trong `.claude/aip-gate.json`; chỉ đếm `&&` ở mức cao nhất (bỏ qua trong chuỗi nháy, heredoc, `$(…)` và cấu trúc `if/while/for/case` nhiều dòng); thông điệp ngắn nêu `git -C <dir>` hoặc đường dẫn tuyệt đối; fail-open. Chuyển `ask`/`deny` không thuộc request này.
- Ghi bằng chứng việc hook PreToolUse có chạy với subagent (mục dưới), `[Unverified]` nếu không rõ.
- `task-brief.mjs` thêm ba dòng rule vào brief; `model-routing.md` thêm một câu về `haiku`; `docs/aip-gate.md` (và bản VI) ghi cách dùng.
### Quyết định của agent
- **Kênh cảnh báo là `hookSpecificOutput.additionalContext`, không phải `systemMessage`.** Tài liệu hook (qua claude-code-guide, mục dưới) ghi `systemMessage` là "warning message shown to the user" và không nói model có thấy; `additionalContext` được ghi là vào ngữ cảnh của model cạnh kết quả tool. Mục tiêu là đổi hành vi model, nên chọn kênh model thấy. Người dùng không thấy gì thêm trên terminal. Nếu muốn người dùng thấy, thêm `systemMessage` là một dòng đổi.
- **Khoá cấu hình tên `bashChainWarn`, kiểu boolean, trust `any`, mặc định bật; chỉ `false` mới tắt** (cùng khuôn `resumeWarn`). Trust `any`: file đã commit chỉ có thể tắt một cảnh báo, không nới quyền nào. `GATE_KEYS` lên 20 khoá, hai bản `gate-file.mjs` chép giống hệt byte.
- **Ngưỡng: một `&&` ở mức cao nhất là đủ cảnh báo.** `cd X && cmd` chỉ có một `&&`; ngưỡng 2 bỏ sót ca chính.
- **Chỉ áp cho tool `Bash`.** PowerShell 5.1 không có `&&`, pwsh 7 có nhưng `scanWords` cần dialect riêng; bỏ qua cho đến khi có số đo.
- **Phát hiện bằng `scanWords` cộng một trường `top` trên đoạn.** Trong `scanWords`, tại chỗ gặp `&&`, ghi `pendingTop = paren === 0 && kwDepth === 0`; `endSeg` chép nó vào đoạn có `sep === '&&'`. Cách này loại `&&` trong thân `if/while/for/case/{ }` và trong `( )` mà vẫn tính `&&` nối vào khối (`cd x && for …; done`, `if …; fi && c`). Dùng lại bộ tách đã được kiểm nhiều request thay cho một bộ quét mới. Trường thêm vào không đổi hành vi nào của các nơi dùng `scanWords`.
- **`[[ a && b ]]` loại riêng:** `scanWords` tách `&&` trong `[[ ]]` thành đoạn; bỏ qua `&&` khi đoạn đứng trước bắt đầu bằng `[[` và chưa có từ `]]`.
- **Heredoc:** `stripSimpleHeredocs` trước khi quét; trả `null` thì chỉ quét tới hết dòng đầu có `<<` (thân heredoc chắc chắn không bị quét; phần sau heredoc bị bỏ, nên có thể bỏ sót chứ không báo nhầm).
- **Lệnh dài hơn 20000 ký tự bỏ qua** (cùng ngưỡng `MAX_VAR_CMD` của bộ giải biến) để không tốn thời gian hook.
- **Không cảnh báo khi `decide` đã trả quyết định** (`ask`/`deny`): câu hỏi/từ chối đã đủ nặng và tránh hai thông điệp một lúc.
- **Không chia part:** một request nhỏ, bốn task tuần tự, các task chạm chung `gate-file.mjs` và `_versions.lock.json`.
### Hướng đã loại
- **B. `systemMessage`.** Cùng chi phí nhưng người dùng thấy còn model chưa chắc thấy; không đổi được hành vi model [Inference]. Loại.
- **C. `ask`/`deny` ngay.** Ma sát lớn: 28–65% lệnh hiện có `&&`. Báo cáo đề xuất đo ở chế độ cảnh báo trước. Loại ở request này.
- **D. Hook riêng `warn-bash-chain.mjs`.** Tách biệt hơn nhưng thêm một tiến trình Node mỗi lệnh Bash và phải import `scanWords` từ `guard-bash`. Loại.
- **E. Ngưỡng ≥ 2 `&&`.** Bỏ sót `cd X && cmd`, ca chiếm 62–91%. Loại.
## Hook PreToolUse với subagent
Câu hỏi: hook PreToolUse có chạy cho tool call của subagent không? Kết luận: **có** theo hai bằng chứng độc lập; phần "cảnh báo `additionalContext` tới được model của subagent" là `[Unverified]`.
1. **Quan sát trực tiếp (transcript).** Trong các file `~/.claude/projects/<project>/<session>/subagents/agent-<id>.jsonl` (ví dụ session `76d323b1-28ee-45fd-aa9b-98bbdf93dad9`, `agent-a11ec2619da0c6684.jsonl`), có bản ghi `isSidechain: true` mang `agentId` và `attachment.type: "hook_success"`, `hookName: "PreToolUse:Bash"`, `hookEvent: "PreToolUse"`, trường `stdout` chứa JSON của `guard-bash` (`permissionDecision: "ask"`, lý do "Lệnh nhắc tới file bí mật…"). Lệnh tìm: `grep -rl "PreToolUse:Bash" ~/.claude/projects/<project> --include='agent-*.jsonl'` ra 33 file trong 8 session của project này (đếm ngày 2026-12-08). Đây là bằng chứng hook của `guard-bash` chạy với Bash của subagent.
2. **Tài liệu.** Agent claude-code-guide đọc https://code.claude.com/docs/en/hooks (đoạn 0–200K của khoảng 300K ký tự) và báo: hook từ settings, managed policy và plugin cũng chạy trong subagent; khi subagent gọi tool, `PreToolUse`/`PostToolUse` kích hoạt cùng hook và input mang `agent_id`, `agent_type`. Tôi chưa tự đọc lại trang này; bằng chứng này là thứ cấp.
3. **Trong repo.** `guard-files.mjs` (dòng 209) và `gate-stop.mjs` (dòng 121) đã dùng `input.agent_type` để áp `writeScope` và `exemptAgents`, tức hook được thiết kế dựa trên việc input của subagent mang `agent_type`.

`[Unverified]`:
- Đầu ra `additionalContext` mà không có `permissionDecision` được Claude Code nhận và đưa vào ngữ cảnh model: tài liệu (qua claude-code-guide) ghi `additionalContext` được hỗ trợ cho PreToolUse và "exit 0 với không có đầu ra" đi tiếp luồng quyền thường, nhưng ví dụ của tài liệu luôn kèm `permissionDecision`. Chưa chạy thử trên phiên thật vì hook đang nạp ở phiên này là bản build của checkout chính, không phải của nhánh. Cách kiểm sau khi merge hoặc cài từ nhánh: chạy `cd . && echo x` trong một phiên có plugin `core` mới và đọc transcript tìm `system-reminder` chứa thông điệp, kể cả trong một subagent.
- Đoạn 200K–300K của trang hooks chưa đọc.
## Tiêu chí chấp nhận
Nằm ở [requirement.md](requirement.md).
## Thiết kế
Mọi đường dẫn tính từ gốc repo.

### A. `core/hooks/scripts/guard-bash.mjs`
- `scanWords`: thêm biến `pendingTop`; sau lần `setSep('&&')` gán `pendingTop = paren === 0 && kwDepth === 0`; `endSeg` thêm `top: sep === '&&' && pendingTop` vào đối tượng đoạn.
- Hàm mới xuất `chainWarning(input, { config, reader = readGate } = {})`: trả chuỗi thông điệp hoặc `null`.
  1. `tool_name !== 'Bash'`, lệnh rỗng hoặc dài hơn 20000 ký tự → `null`.
  2. Bỏ thân heredoc (xem trên), `scanWords(text)`; đếm đoạn có `top` trừ ca `[[ ]]`; 0 → `null`.
  3. Mới đọc cấu hình (sau khi chắc có cảnh báo, để lệnh thường không tốn lời gọi git): `config ?? reader(cwd)?.config`; `bashChainWarn === false` → `null`.
  4. Trả thông điệp cố định ≤ 300 ký tự, bản nháp: "Lệnh này nối bằng `&&`. Rule project: một lệnh Bash mỗi call. Thay `cd X && …` bằng `git -C <dir> …` hoặc đường dẫn tuyệt đối; các lệnh độc lập gọi riêng từng lệnh."
  5. Toàn hàm bọc `try`; lỗi → `null`.
- `main()`: sau `decide(input)`, khi `d` là `null`, gọi `chainWarning(input)` (bọc `try`); có thông điệp thì in `{ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: <thông điệp> } }`. Không in `permissionDecision`.

### B. `core/hooks/scripts/gate-file.mjs` và `core/skills/plan-execution/scripts/gate-file.mjs`
Thêm `bashChainWarn: { type: 'boolean', trust: 'any' }` vào `GATE_KEYS` ở cả hai (chép giống hệt byte).

### C. `core/skills/plan-execution/scripts/task-brief.mjs`
Sau phần task (đã qua `withTddLine`), nối một khối ba dòng, không đụng phần task và dòng TDD:
```
**Quy tắc chạy lệnh (rule 8 của AGENTS.md):**
- Một lệnh Bash mỗi call; không `&&`. Đổi thư mục bằng `git -C <dir> …` hoặc đường dẫn tuyệt đối, không `cd X && …`.
- Commit qua công cụ Skill `core:git-workflow` (gọi Skill trước commit đầu tiên); header tiếng Anh, `commit -F`.
- Không dòng `Co-Authored-By` trong commit hay PR.
```
Văn bản chốt do builder viết, giữ đúng ba dòng gạch đầu. Phiên khác đang sửa phần commit trong `plan-execution/references/*` và `session-start.mjs`: request này chỉ đụng `task-brief.mjs`, nên không trùng; nếu khi thực thi `master` đã có dòng commit trong brief thì builder không lặp lại mà trỏ cùng một câu.

### D. `core/skills/plan-execution/references/model-routing.md`
Thêm một câu vào mục chọn model (gần dòng 15–48; builder chọn chỗ hợp): việc giao cho `haiku` nên là một lệnh mỗi call (đọc, chạy một script kiểm); không giao chuỗi nhiều lệnh Bash cho `haiku`. Quan sát từ báo cáo `project-rules-audit` (aip, rule 8 đã nạp): lệnh có `&&` ở `haiku` 880/1277 (69%), `sonnet` 1739/3104 (56%), `opus` 268/763 (35%). Ghi rõ là quan sát; không kết luận do model hay do loại việc được giao.

### E. Tài liệu
- `docs/aip-gate.md` và `docs/aip-gate_VI.md`: thêm hàng `bashChainWarn` vào bảng khoá và một đoạn ngắn "Bash `&&` warning" nêu hành vi (chỉ cảnh báo, kênh `additionalContext`, chỉ tool Bash, bỏ qua nháy/heredoc/`$()`/cấu trúc), cách tắt, ví dụ `{"bashChainWarn": false}`.
- `CLAUDE.md` (dòng mô tả `Hooks`): thêm `bashChainWarn` vào danh sách khoá của `guard-bash` nếu builder thấy dòng đó liệt kê khoá theo hook; không viết lại đoạn.
- `docs/specs/hooks-gates/spec.md`: thêm R27, sửa R20 (20 khoá, thêm hàng bảng), thêm một dòng vào "Phạm vi" (làm ở bước kết thúc nhánh).

### F. Test
`test/contract/99-bash-chain-warn.contract.mjs` (tệp mới, cùng khuôn các `99-*`), AC1.1–AC1.5 theo bảng dưới. Test chạy tiến trình `node guard-bash.mjs` thật với `cwd` là thư mục tạm ngoài git (không có cấu hình) cho ca đầu-cuối; ca khoá tắt dùng seam `config`. Sửa số khoá 19 → 20 ở `test/contract/98-gate-file.contract.mjs`.
### Phiên bản
`core/.manifest.json` 1.40.2 → 1.41.0 (khoá mới, hook đổi hành vi); `node cli/lib/versions.mjs --lock` sau build.
## Ảnh hưởng spec
- hooks-gates: thêm R27, đổi R20
## Ngoài phạm vi và anti-goal
- Chuyển `ask`/`deny`, ngưỡng theo số lệnh, danh sách ngoại lệ (`git add && git commit`): sau, dựa trên số đo của chế độ cảnh báo.
- Cảnh báo cho PowerShell; cảnh báo `;`, `||` hay `|`; cảnh báo `&&` trong chuỗi con của `bash -c`/`eval`.
- Sửa lời rule 8 trong `AGENTS.md`/template (đề xuất 2 của báo cáo, request khác); đồng bộ baseline các project (đề xuất 1); đổi phần commit/skill (phiên khác); `.claude/skills/aip-evolve/`.
- Thêm bộ đếm hay log đo tỉ lệ cảnh báo: số đo lấy lại từ transcript bằng công cụ của báo cáo (đề xuất 8).
## Ràng buộc
- Zero dependency, chỉ built-in `node:`; hook fail-open; không ghi vào cây làm việc.
- Không đổi `decide()` ngoài việc `main()` gọi thêm hàm cảnh báo khi `decide` trả `null`; không đổi kết quả `decide` cho mọi đầu vào cũ.
- Văn bản cho người đọc bằng tiếng Việt có dấu; identifier và khoá cấu hình bằng tiếng Anh.
## Kiểm thử
| AC | Tầng | Test |
|---|---|---|
| AC1.1, AC1.2, AC1.5 | tiến trình thật (hợp đồng hook) | `99-bash-chain-warn.contract.mjs`, bảng ca: cảnh báo (`cd x && ls`, `a && b && c`, `cd x && for …; done`, `if …; fi && c`, heredoc `git commit -F -` sau `cd x &&`) và không cảnh báo (nháy đơn/kép, heredoc, `$(…)`, thân `for`/`while`/`if`/`case` nhiều dòng, `[[ a && b ]]`, `\|\|`, `;`, lệnh đơn) |
| AC1.3 | đơn vị (seam `config`) | `chainWarning` với `config: {bashChainWarn:false}`, `true`, `"false"` (sai kiểu → vẫn cảnh báo); `98-gate-file` đếm 20 khoá, trust `any`, hai bản giống byte |
| AC1.4 | đơn vị | `decide` trả `ask` (push nhánh bảo vệ) → `main` không in `additionalContext`; `tool_name: "PowerShell"` và stdin hỏng → rỗng |
| AC2.1 | grep | `grep -c "\[Unverified\]"` trên `design.md` |
| AC3.1 | pin nội dung | ca mới trong `test/content/33-request-parts.pin.mjs` |
| AC4.1, AC5.1 | grep | lệnh trong AC |
| AC6.1 | toàn bộ | `npm test` trong clone sạch |
## Để builder quyết
- Chữ chính xác của thông điệp cảnh báo và của ba dòng brief (giữ giới hạn và các cụm bắt buộc ở AC).
- Chỗ đặt câu `haiku` trong `model-routing.md`.
- Cách ghi `[[ ]]`: nếu `scanWords` còn tách `&&` trong `[[ ]]` theo cách khác với mô tả, điều chỉnh điều kiện loại cho đúng, giữ test ca `[[ a && b ]]`.
## Rủi ro và câu hỏi mở
- `[Unverified]` việc `additionalContext` không kèm `permissionDecision` được nhận và tới model (xem mục hook PreToolUse với subagent). Nếu không tới, hook im lặng với model: không hại nhưng vô tác dụng. Thử sau khi cài bản nhánh; nếu không tới thì đổi sang `systemMessage` hoặc `permissionDecision: "allow"` kèm `additionalContext` (có thể bỏ qua luồng hỏi quyền nên cần cân nhắc riêng).
- Có thể báo nhầm ít ca (`&&` trong cấu trúc lạ mà `scanWords` đọc là mức cao nhất) hoặc bỏ sót (heredoc không đơn giản, vd `git commit -m "$(cat <<'EOF' … EOF)" && ls`: quét dừng ở dòng mở heredoc; `&&` trong thân `if`/`for`/`{ }` một dòng cũng không đếm). `a || b && c` được đếm (đã chạy thử). Dòng nối bằng `\` + xuống dòng được ghép thành một dòng trước khi quét. Cảnh báo không chặn nên hậu quả nhỏ; ca sai phát hiện bằng transcript ghi vào request sau.
- Cảnh báo lặp mỗi lệnh có thể thành nhiễu trong ngữ cảnh model; ngưỡng một lần mỗi phiên là hướng cải tiến nếu số đo cho thấy cần, chưa làm.
- Baseline `npm test` ở worktree: 11723 đạt, 1 đỏ `P4e AC1.3` do `.claude/aip-gate.json` cục bộ của repo chính (chế độ `confined`, không theo dõi bởi git) bị hook đọc qua worktree. Lỗi môi trường đã biết; AC6.1 chạy trong clone sạch.

## Minor còn mở
- `! [[ a && b ]]` và `time [[ a && b ]]` báo nhầm vì vùng `[[` chỉ mở khi từ đầu đoạn là `[[`; sửa gọn trong `chainWarning` (bỏ qua `!`/`time` đầu đoạn). — task 1 (đã sửa 3ffb45f5)
- Pin AC3.1 chỉ kiểm `git -C` và `&&` ở dòng đầu của khối quy tắc, chưa kiểm cụm "Một lệnh Bash mỗi call" và "đường dẫn tuyệt đối". — task 2 (đã sửa aac5c87d)
- `CHAIN_MAX_CMD` trùng giá trị `MAX_VAR_CMD` (20000) trong `guard-bash.mjs`; có thể dùng chung một hằng (đã sửa ffe64dbb)

## Minor đã phân loại (2026-12-08)
- `select x in a; do a && b; done` báo nhầm vì `select` thiếu trong `SH_OPEN` của `scanWords`; thêm vào sẽ đổi hành vi `decide` nên cần request riêng. — task 1 — gộp follow-up F4 (guard-bash: `select` trong `scanWords`)
- Chưa có ca tiến trình thật đọc `aip-gate.json` đã commit cho `bashChainWarn`; test 99 có seam `config`, `reader` trả `{ config }`, `reader` ném lỗi và ca trên 20000 ký tự (đã thêm aac5c87d), bảng trust ở test 98. Còn thiếu ca đọc file thật và ca heredoc `$(cat <<'EOF'`. — task 1 — bỏ: bổ sung độ phủ
- Khối quy tắc trong brief nằm sát dòng cuối của task, không có dòng trống xen giữa; đổi sang hai dòng xuống thì phải đổi phép tách trong `test/content/33-request-parts.pin.mjs`. — task 2 — bỏ: đổi phép tách trong pin 33 rủi ro hơn lợi
- Cảnh báo tốn thêm khoảng 250 ms mỗi lệnh có `&&` trên Windows vì đọc cấu hình qua git (số đo của auditor, [Inference] do hai lần spawn git) — bỏ: chi phí chấp nhận, số đo là [Inference]
- `model-routing.md` dẫn số đo từ báo cáo `project-rules-audit` nằm ở `.aip/runs/` (git bỏ qua); người đọc ngoài repo không kiểm lại được. Người dùng đã quyết giữ nguyên số đo trong `model-routing.md` — bỏ: người dùng đã quyết giữ nguyên

## Ruling đã ghi
- Cách chạy: subagent, người dùng chọn.
- `.claude/aip-gate.json` của worktree bị reviewer task 1 ghi đè thành `{"bashChainWarn": true}` (file git bỏ qua, bản sao của file repo chính); không khôi phục vì sửa file cấu hình hook là quyền của người dùng. Hệ quả: worktree không còn kế thừa chế độ `confined`; repo chính không đổi.
