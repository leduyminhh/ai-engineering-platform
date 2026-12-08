# Bash Chain Guard Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** `guard-bash` cảnh báo (không chặn) `&&` ở mức cao nhất của lệnh Bash qua `additionalContext`, tắt được bằng khoá `bashChainWarn`; brief worker mang ba dòng rule; tài liệu nêu cách dùng; `core` bump và lock.
**Architecture:** thêm trường `top` vào đoạn của `scanWords`, hàm xuất `chainWarning(input, opts)` trong `guard-bash.mjs`, `main()` gọi nó khi `decide` trả `null`. Khoá mới vào `GATE_KEYS` (hai bản `gate-file.mjs` giống hệt byte).
**Tech Stack:** Node.js 20+ ESM, zero dependency; test là module `export default async function run({ ok, ctx })` của `test/validate.mjs`.
**Spec:** design.md
**Requirement:** requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `core/hooks/scripts/guard-bash.mjs` | `scanWords` ghi `top`; `chainWarning`; `main` in `additionalContext` | Task 1 |
| `core/hooks/scripts/gate-file.mjs` | khoá `bashChainWarn` trong `GATE_KEYS` | Task 1 |
| `core/skills/plan-execution/scripts/gate-file.mjs` | bản sao giống hệt byte của file trên | Task 1 |
| `test/contract/99-bash-chain-warn.contract.mjs` | contract test ca cảnh báo và không cảnh báo, khoá tắt, không đổi quyết định | Task 1 |
| `test/contract/98-gate-file.contract.mjs` | đếm 20 khoá, `bashChainWarn` thuộc nhóm `any` | Task 1 |
| `core/skills/plan-execution/scripts/task-brief.mjs` | nối khối ba dòng rule vào brief | Task 2 |
| `test/content/33-request-parts.pin.mjs` | ca mới cho khối rule; các ca cũ so phần task sau khi bỏ khối | Task 2 |
| `core/skills/plan-execution/references/model-routing.md` | một câu về `haiku` kèm số đo | Task 3 |
| `docs/aip-gate.md`, `docs/aip-gate_VI.md` | hàng bảng khoá và đoạn cách dùng, cách tắt | Task 3 |
| `README.md`, `README_VI.md`, `CLAUDE.md` | một câu về cảnh báo ở mục Hooks (nếu mục đó liệt kê hành vi `guard-bash`) | Task 3 |
| `docs/specs/hooks-gates/spec.md` | R26 mới, R20 đổi (20 khoá), dòng Phạm vi | Task 4 |
| `core/.manifest.json`, `plugins/_versions.lock.json` | bump 1.41.0 và khoá phiên bản | Task 5 |

## Global Constraints
- Chỉ built-in `node:`; hook fail-open (lỗi nội bộ → không in gì, exit 0); không ghi vào cây làm việc.
- Không đổi kết quả `decide()` cho mọi đầu vào cũ; cảnh báo chỉ in khi `decide` trả `null` và tool là `Bash`.
- Đầu ra cảnh báo là `{ "hookSpecificOutput": { "hookEventName": "PreToolUse", "additionalContext": "<thông điệp>" } }`, không có `permissionDecision`; thông điệp ≤ 300 ký tự, chứa `git -C <dir>` và `đường dẫn tuyệt đối`.
- Khoá: `bashChainWarn`, kiểu `boolean`, trust `any`, mặc định bật, chỉ `false` mới tắt; `GATE_KEYS` có đúng 20 khoá.
- Bỏ qua lệnh dài hơn 20000 ký tự; ngưỡng cảnh báo là một `&&` ở mức cao nhất.
- Không đụng `core/hooks/scripts/session-start.mjs`, `core/skills/plan-execution/references/` (ngoài `model-routing.md`) và `.claude/skills/aip-evolve/`. `task-brief.mjs`: chỉ thêm khối cuối brief, không sửa phần commit nếu `master` đã có.
- Văn bản cho người đọc tiếng Việt có dấu, UTF-8 không BOM, LF; identifier và khoá cấu hình tiếng Anh. Commit qua `core:git-workflow`, `commit -F`, không `Co-Authored-By`, không push, không merge.
- Chạy test trong cây sạch hoặc chấp nhận 1 ca đỏ có sẵn `P4e AC1.3` ở worktree (do `.claude/aip-gate.json` cục bộ của repo chính, chế độ `confined`); kết quả cuối ở Task 5 lấy từ clone sạch.

## Review Focus
- Ca `&&` ở mức cao nhất bị bỏ sót hoặc báo nhầm: `cd x && for …; done`, `if …; fi && c`, `a && (b && c)`, `[[ a && b ]]`, `case`, heredoc `git commit -F -` sau `cd x &&`, `$(a && b)`, `a || b && c`.
- `decide()` và mọi đường `ask`/`deny` không đổi; `main()` không in `additionalContext` khi có quyết định.
- Hai bản `gate-file.mjs` giống hệt byte; số khoá 20 khớp ở test 98 và `docs/specs/hooks-gates/spec.md` R20.
- Test cũ của `task-brief` (so phần task với `extractTask`) vẫn kiểm đúng sau khi brief có khối cuối.

### Task 1: Hook cảnh báo `&&` và khoá `bashChainWarn`
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC1.1, AC1.2, AC1.3, AC1.4, AC1.5
**Files:**
- Modify: `core/hooks/scripts/guard-bash.mjs`
- Modify: `core/hooks/scripts/gate-file.mjs`
- Modify: `core/skills/plan-execution/scripts/gate-file.mjs`
- Create: `test/contract/99-bash-chain-warn.contract.mjs`
- Test: `test/contract/99-bash-chain-warn.contract.mjs`
- Test: `test/contract/98-gate-file.contract.mjs`

**Interfaces:**
- Consumes: `scanWords(cmd, dialect)` (trả `{ segs, unclosed }`, mỗi đoạn có `sep`, `words`), `stripSimpleHeredocs`, `readGate` từ `gate-config.mjs`, `GATE_KEYS`.
- Produces: `export function chainWarning(input, { config, reader } = {})` trả chuỗi thông điệp hoặc `null`; trường `top` (boolean) trên đoạn của `scanWords`; khoá `bashChainWarn` trong `GATE_KEYS`.

- [ ] **Step 1 (đỏ):** tạo `test/contract/99-bash-chain-warn.contract.mjs` theo khuôn `91-guard-mcp.contract.mjs` (`export default async function run({ ok, ctx })`). Ca đầu-cuối chạy `spawnSync('node', [guard-bash.mjs], { input: JSON.stringify({ tool_name: 'Bash', cwd: <thư mục tạm ngoài git>, tool_input: { command } }) })`: cảnh báo cho `cd x && ls`, `a && b && c`, `cd x && for f in a; do echo $f; done`, `if true; then a; fi && c`, `a && (b && c)`, `cd x && git commit -F - <<'EOF'` kèm thân heredoc nhiều dòng; stdout parse được, có `hookSpecificOutput.additionalContext` ≤ 300 ký tự chứa `git -C` và `đường dẫn tuyệt đối`, không có `permissionDecision`, exit 0. Không cảnh báo (stdout rỗng, exit 0) cho `echo "a && b"`, `echo 'a && b'`, heredoc `cat <<'EOF'` có `a && b` trong thân, `echo $(a && b)`, thân `for`/`while`/`if`/`case` nhiều dòng có `&&`, `[[ -f a && -f b ]]`, `a || b`, `a; b`, `ls`. Ca seam gọi trực tiếp `chainWarning({tool_name:'Bash', cwd:'.', tool_input:{command:'cd x && ls'}}, { config })` với `config` là `{bashChainWarn:false}` (→ `null`), `{bashChainWarn:true}`, `{}`, `{bashChainWarn:'false'}` (→ thông điệp). Ca không đổi quyết định: `decide` cho `git push origin main && ls` vẫn `ask` và `main` không in `additionalContext` (chạy tiến trình thật); `tool_name: 'PowerShell'` và stdin `not json` → stdout rỗng. Sửa `98-gate-file.contract.mjs`: `19` → `20`, thêm `bashChainWarn` vào mảng `ANY`, đổi chữ "9 khoá any" thành 10. Chạy `node test/validate.mjs --only bash-chain` (hoặc `node test/validate.mjs`) và ghi các ca đỏ (`tdd.red`).
- [ ] **Step 2:** thêm `bashChainWarn: { type: 'boolean', trust: 'any' }` vào `GATE_KEYS` ở `core/hooks/scripts/gate-file.mjs` (cùng nhóm khoá `any`, có một dòng chú thích tiếng Việt về lý do trust `any`: file đã commit chỉ tắt được một cảnh báo), rồi chép nguyên byte sang `core/skills/plan-execution/scripts/gate-file.mjs`; kiểm `node test/validate.mjs --only gate-file`.
- [ ] **Step 3:** trong `scanWords` của `guard-bash.mjs`: biến `pendingTop`; ngay sau `setSep('&&')` ở nhánh `&&` gán `pendingTop = paren === 0 && kwDepth === 0` khi `pending === '&&'`; `endSeg` thêm `top: sep === '&&' && pendingTop === true` vào đối tượng đoạn. Không đổi trường nào khác.
- [ ] **Step 4:** thêm `export function chainWarning` theo design mục A (Bash only; rỗng hoặc > 20000 ký tự → `null`; `stripSimpleHeredocs` rồi nếu `null` cắt tới hết dòng đầu có `<<`; `scanWords`; đếm đoạn `top` trừ đoạn đứng sau đoạn bắt đầu bằng `[[` chưa có `]]`; 0 → `null`; sau đó mới đọc cấu hình `config ?? reader(cwd)?.config`, `bashChainWarn === false` → `null`; trả thông điệp cố định; toàn hàm trong `try`). Sửa `main()`: khi `decide` trả `null`, gọi `chainWarning` trong `try` và in JSON `additionalContext`. Chú thích tiếng Việt 1–2 dòng cho hai điểm không hiển nhiên: vì sao `top` ghi ở chỗ gặp `&&`, và vì sao `[[ ]]` loại riêng.
- [ ] **Step 5 (xanh):** chạy `node test/validate.mjs --only bash-chain`, `node test/validate.mjs --only gate-file` và `node test/validate.mjs --only hooks` (ghi `tdd.green` kèm số ca đạt). Nếu một ca của bảng sai vì `scanWords` đọc khác dự kiến, sửa điều kiện đếm (không xoá ca); hai bản `gate-file.mjs` phải giống hệt byte.

### Task 2: Brief worker mang ba dòng rule
**Kind:** TOOLING
**TDD:** có
**Phủ AC:** AC3.1
**Files:**
- Modify: `core/skills/plan-execution/scripts/task-brief.mjs`
- Modify: `test/content/33-request-parts.pin.mjs`
- Test: `test/content/33-request-parts.pin.mjs`

**Interfaces:**
- Consumes: `extractTask`, `withTddLine`, `main` của `task-brief.mjs`.
- Produces: hằng `WORKER_RULES` (khối ba dòng) nối vào cuối file brief; không đổi chữ ký hàm xuất.

- [ ] **Step 1 (đỏ):** trước khi sửa, `grep -rn "task-.*-brief\|brief(" test/content test/contract` để biết ca nào đọc brief và so với `extractTask`; ở `33-request-parts.pin.mjs` tách `rawBrief(n)` (đọc file) và `brief(n)` (bỏ khối rule bằng cách cắt từ dòng `**Quy tắc chạy lệnh` trở đi) để các ca cũ ("giữ nguyên văn", đếm dòng `**TDD:**`) vẫn so đúng phần task. Thêm ca AC3.1: `rawBrief(1)` kết thúc bằng khối có đúng ba dòng bắt đầu bằng `- `, chứa `git -C`, `core:git-workflow` và `Co-Authored-By`; phần trước khối bằng `brief(1)`; ca `via-dir` (hai brief giống nhau) vẫn đúng. Chạy `node test/validate.mjs --only request-parts` và ghi ca đỏ (`tdd.red`).
- [ ] **Step 2:** thêm `WORKER_RULES` vào `task-brief.mjs` theo design mục C (tiêu đề in đậm một dòng cộng ba dòng gạch đầu; không nhắc lại phần commit nếu `master` đã có câu tương đương trong brief) và nối vào `fs.writeFileSync(out, …)` sau `withTddLine(task)`, cách một dòng trống.
- [ ] **Step 3 (xanh):** chạy `node test/validate.mjs --only request-parts`, `node test/validate.mjs --only workflow-self-sufficient` và `node test/validate.mjs --only result-check` (ghi `tdd.green`); nếu ca nào ở các pin khác so brief với `extractTask`, sửa như Step 1.

### Task 3: Câu về `haiku` và tài liệu cách dùng
**Kind:** DOCS
**Phủ AC:** AC4.1, AC5.1
**Files:**
- Modify: `core/skills/plan-execution/references/model-routing.md`
- Modify: `docs/aip-gate.md`
- Modify: `docs/aip-gate_VI.md`
- Modify: `README.md`
- Modify: `README_VI.md`
- Modify: `CLAUDE.md`
- Test: `test/contract/81-references.contract.mjs`

**Interfaces:**
- Consumes: tên khoá, mặc định và thông điệp của Task 1; số đo trong `requirement.md` "Bối cảnh".
- Produces: không có.

- [ ] **Step 1:** thêm vào `model-routing.md` một câu theo design mục D (một lệnh mỗi call cho `haiku`; số đo `haiku` 880/1277 (69%), `sonnet` 1739/3104 (56%), `opus` 268/763 (35%) của báo cáo `project-rules-audit`; ghi rõ là quan sát, chưa kết luận do model hay do loại việc). Câu bằng tiếng Anh như phần còn lại của file; không thêm heading. Kiểm `grep -c "880/1277" core/skills/plan-execution/references/model-routing.md` ra `1`.
- [ ] **Step 2:** `docs/aip-gate.md`: thêm hàng `bashChainWarn` vào bảng khoá (sau `resumeWarn`; kiểu boolean, trust any, mặc định on, `false` tắt cảnh báo `&&` của `guard-bash`) và một mục ngắn "Bash `&&` warning" trước mục "The three modes": chỉ cảnh báo, kênh `additionalContext`, chỉ tool Bash, bỏ qua `&&` trong nháy/heredoc/`$()`/cấu trúc nhiều dòng, ví dụ `{"bashChainWarn": false}`. `docs/aip-gate_VI.md`: bản tiếng Việt tương ứng, cùng vị trí. Mỗi file có `bashChainWarn` ≥ 2 lần.
- [ ] **Step 3:** `README.md`/`README_VI.md` (mục Hooks) và `CLAUDE.md` (đoạn mô tả Hooks): thêm một câu hoặc một cụm nêu cảnh báo `&&` của `guard-bash` và khoá `bashChainWarn`, chỉ ở chỗ đoạn đó đã liệt kê hành vi hoặc khoá của hook; không viết lại đoạn. Chạy `node test/validate.mjs --only references` và `node test/validate.mjs --only conventions` để chắc contract tài liệu còn xanh.

### Task 4: Spec sống hooks-gates
**Kind:** DOCS
**Phủ AC:** AC1.3
**Files:**
- Modify: `docs/specs/hooks-gates/spec.md`
- Test: `test/contract/36-living-spec.contract.mjs`

**Interfaces:**
- Consumes: hành vi đã chốt ở Task 1.
- Produces: `hooks-gates/R26` mới; R20 đổi.

- [ ] **Step 1:** thêm dòng "Gồm: cảnh báo `&&` ở mức cao nhất của `guard-bash` và khoá `bashChainWarn` (R20, R26) — do request `2026-12-08-bash-chain-guard` thêm." vào mục Phạm vi (trước dòng "Không gồm"); thêm `**hooks-gates/R26**` mô tả: điều kiện cảnh báo (tool Bash, `&&` ở mức cao nhất, bỏ qua nháy/heredoc/`$( )`/`[[ ]]`/thân `if`/`for`/`while`/`case`), đầu ra `additionalContext` không kèm `permissionDecision`, không in khi `decide` đã có quyết định, khoá `bashChainWarn` tắt, fail-open, `[Unverified]` việc `additionalContext` tới model; Nguồn: link design của request (thêm) và test `99-bash-chain-warn.contract.mjs`. Sửa R20: "19 khoá" → "20 khoá", thêm hàng `bashChainWarn | boolean | any | bật` vào bảng, thêm `(đổi)` link request vào Nguồn.
- [ ] **Step 2:** chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-08-bash-chain-guard/` (mục `## Ảnh hưởng spec` khớp: thêm R26, đổi R20) và `node test/validate.mjs --only living-spec`.

### Task 5: Phiên bản, khoá và kiểm toàn bộ
**Kind:** TOOLING
**TDD:** không — chỉ bump phiên bản và chạy kiểm, không có logic mới
**Phủ AC:** AC2.1, AC6.1
**Files:**
- Modify: `core/.manifest.json`
- Modify: `plugins/_versions.lock.json`
- Test: `test/contract/60-versions.contract.mjs`

**Interfaces:**
- Consumes: kết quả Task 1–4.
- Produces: `core` 1.41.0 và lock khớp build.

- [ ] **Step 1:** `grep -c "\[Unverified\]" docs/requests/2026-12-08-bash-chain-guard/design.md` ≥ 1 (AC2.1).
- [ ] **Step 2:** sửa `core/.manifest.json` `version` 1.40.2 → 1.41.0; chạy `npm run build` rồi `node cli/lib/versions.mjs --lock` (mỗi lệnh một lần gọi).
- [ ] **Step 3:** `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-08-bash-chain-guard/` ra 0 cảnh báo (kể cả W cho plan); sửa `plan.md` hoặc tài liệu nếu còn.
- [ ] **Step 4:** chạy `npm test` trong một clone sạch của nhánh (clone ra thư mục tạm của scratchpad, không có `.claude/aip-gate.json`): `git clone --branch feature/bash-chain-guard <đường dẫn repo> <thư mục tạm>`, rồi `npm test` trong thư mục đó; exit code 0. Dọn bằng Node `fs.rmSync`, không `rm -rf` (junction trên Windows). Ghi số ca đạt vào ledger; ca đỏ nào còn lại thì nêu tên và nguyên nhân.
