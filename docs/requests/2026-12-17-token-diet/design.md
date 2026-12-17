# Thiết kế: giảm token cho chính aip
- Ngày: 2026-12-17
- Trạng thái: in-progress — nhánh claude/token-diet-dfaa95
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Chi phí đến từ hai nguồn (số đo ở `requirement.md`, mục Bối cảnh): phiên điều phối dài tiêu cache đọc mỗi lượt theo kích cỡ context (Opus 89% chi phí Anthropic, 218K token mỗi lượt), và chữ nạp sẵn mỗi phiên. Thứ tự tác động đo được là: (1) giữ phiên ngắn (phiên chính chiếm 92% lượt Opus và ≈ 95% token Opus), (2) và (3) chữ nạp sẵn và thân skill, (4) Opus không chủ ý ở subagent (chỉ 169/2.185 lượt Opus là của subagent, ≈ 5% token Opus [Inference]; đáng làm vì rẻ, nhưng là hạng mục nhỏ), (5) đo cho đúng. Số lượng token tiết kiệm được ở hạng mục 2 và 3 nhỏ hơn hai hạng mục đầu: giảm ≈ 19.500 ký tự nạp sẵn (`calc: 24078 - 8000 + 21967 - 18500 = 19545`) tương đương ≈ 7.000–8.500 token mỗi lượt đầu [Inference: tỷ lệ 2,3–2,9 ký tự/token], so với lượt đầu ≈ 101K. Tác động lớn nhất vẫn là hạng mục 1 và 4; hạng mục 2–3 đáng làm vì chạy mỗi phiên và mỗi lượt cache đọc.

### Số đo nền

Đo ngày 2026-12-17 trên `83aaa061` (nhánh `claude/token-diet-dfaa95`), ký tự = code point.

| Đại lượng | Nền | Lệnh đo |
|---|---|---|
| Khoá routing | positive 83, negative 95 | `cat test/routing/rank1.lock.json` |
| Routing hiện tại | 196/234 = 83% (biên 2 prompt), 160/168 = 95% (biên 0) | `node scripts/routing-score.mjs` |
| Σ `description` 55 skill xuất bản | 21.967 (phần routable 16.043, phần "Không dùng khi" 5.924) | script đo ở task đầu part 02 (đọc `loadCore/loadWorkflows/loadPlugins` + `offeredCatalog`) |
| Σ `description` 17 agent | 3.995 (không đáng cắt) | như trên |
| `CLAUDE.md` repo | 24.078 (mục Architecture 16.308) | `scripts/floor-score.mjs` (part 04) |
| `AGENTS.md` baseline | 11.456 (Testing 1.716, Comments 797) | như trên |
| `SKILL.md` đã build | 61 file, 18 file > 12.000; 8 skill đích 14.320–17.056 | `scripts/skill-size.mjs` (part 03) |
| `task-loop.md` | 42.156 | `node -e` đếm code point |
| Tiền Anthropic 14 ngày | $202,26 (Opus 179,88, Sonnet 19,32, Haiku 3,06) | `aip stats --usage --since 14` ở checkout chính |
| Tiền model ngoài Anthropic | deepseek-v4-flash $346,75; deepseek-v4-pro $1,41; grok-4.6 không có tiền | như trên |
| Test | `npm test` đỏ 1 ca (`P4e AC1.3`); `AC3.4` của `hook-copy-alias-brace` xanh lần này; 13.097 ca pass ở `validate` | `npm test` |

## Quyết định đã chốt

Của người dùng ở G1 (2026-12-17), trả lời ba câu hỏi:

- **Handoff (hạng mục 1): hook `Stop` ghi bản nháp cơ học và lệnh `aip handoff`**, với điều kiện ngưỡng được nghiên cứu thay vì cứng 400K. Nghiên cứu ở mục dưới cho ngưỡng mặc định **250.000 token**.
- **Guard `Agent` (hạng mục 4): chặn một lần, rồi session tự gọi lại có `model`, không hỏi người dùng.** Không có `permissionDecision: ask`; lý do deny dặn rõ "gọi lại ngay với `model`, đừng hỏi người dùng".
- **Baseline `AGENTS.md` (hạng mục 2): không đổi phần Testing/Comments.** Phần cắt dồn vào `CLAUDE.md` repo và mô tả skill.
- **Hạng mục 7 (thêm sau khi xem số liệu theo model): phiên gốc mặc định Sonnet.** Người dùng: dùng Opus chỉ để điều hướng là lãng phí. Làm bằng ba lớp: đổi hàng "Root orchestration session" của bảng tầng (nguồn sự thật), một dòng nhắc ở `session-start` khi phiên mở bằng Opus, và `"model": "sonnet"` trong `settings.json` do `aip init --full` sinh.

### Phương án đã cân nhắc

**Cơ chế handoff.** Hook không biết kích cỡ cửa sổ context, nhưng có `transcript_path`; `statusline` biết `used_percentage` nhưng là một lệnh người dùng tự cấu hình.
- **Chọn: hook `Stop` ghi bản nháp cơ học + `aip handoff`.** Hook (mở rộng `gate-stop.mjs` qua một module import như `evol-remind.mjs`) đo context từ 512 KiB cuối transcript; ≥ `handoffAutoTokens` và có ledger dở thì ghi `.aip/runs/<request>/handoff.md`; không thì chỉ nhắc `aip handoff`. Bản nháp chỉ lấy từ ledger, `git` và đường dẫn request (không từ transcript), nên không rò nội dung hội thoại và không tốn lượt model. Hạn chế thật: bản nháp liệt kê sự kiện (task đã xong, task dở, nhánh, HEAD, câu hỏi chờ ghi trong ledger), không tóm tắt quyết định nằm trong đầu phiên; người dùng hoặc model có thể sửa file trước khi mở phiên mới.
- Loại: chỉ `aip handoff` (không tự tạo, trái mục tiêu); hook chặn `Stop` bắt model viết handoff (tốn một lượt Opus ở context lớn, model ghi vào cây làm việc nếu sai đường dẫn).

**Mức phản ứng của guard `Agent`.**
- **Chọn: chặn mềm một lần.** `deny` kèm lý do ở lần đầu của mỗi (phiên, `subagent_type`); model đọc lý do và gọi lại với `model`. Lần gọi lại cùng `subagent_type` mà vẫn không `model` thì cho qua: đó là đường thoát khi công cụ báo lỗi (ghi nhớ: tham số `model` của `Agent` từng trả 404, 2026-10-30 chạy ổn [Unverified: chưa kiểm lại]). Khoá `agentModelGuard`: `once` (mặc định) | `deny` | `off`.
- Loại: `ask` (bắt người dùng bấm, model không biết lý do, `confined` không hỏi được); chỉ cảnh báo bằng `systemMessage` (chỉ người dùng thấy, model không thấy nên không đổi hành vi; `additionalContext` của `PreToolUse` [Unverified] chưa chắc có ở bản Claude Code đang dùng).
- Phạm vi: `subagent_type` vắng hoặc `general-purpose` (agent plugin đã có `model:` ở frontmatter; agent dựng sẵn khác như `Explore`, `Plan` chưa rõ có kế thừa hay không [Unverified], nên không chặn; mở rộng bằng khoá `agentModelTypes`). Tôn trọng mode: `open` bỏ guard.

**Baseline `AGENTS.md`.** Giữ nguyên: Testing + Comments = 2.513 ký tự (≈ 900–1.100 token [Inference]); chuyển sang tham chiếu làm Codex, Cursor, Antigravity và project chưa cài plugin `core` mất luật; request `2026-12-04-claude-md-template` chốt giữ chúng inline, trần 11.500 ký tự và 165 dòng được test canh, nhiều pin ghim câu chữ.

### Nghiên cứu ngưỡng handoff

Dữ liệu: transcript thật của repo này, 13 phiên có lượt Claude trong 14 ngày, chỉ lượt chính, 2.746 lượt (`parseUsageLines`, context mỗi lượt = `input + cache_read + cache_creation`).

Hai phát hiện thay đổi cách đặt vấn đề:

1. **Từ 2026-12-03 không phiên Claude nào vượt 368K, nhưng lịch sử cũ thì có.** Định nghĩa đo: đỉnh = max `input + cache_read + cache_creation` của các dòng `assistant` trong file transcript; 14 ngày gần nhất (từ 2026-12-03T00:01Z) = 13 phiên có lượt Claude, đỉnh 257K–368K, dồn quanh 365K (14 lượt tụt context hơn 20%, tức Claude Code tự compact quanh mức đó [Inference]). Toàn lịch sử = 50 phiên, đỉnh max 932K, trung vị các đỉnh 366K. Các đỉnh 650K–932K của brief gốc là **phiên Claude cũ**, không phải model proxy (kiểm lại theo đề nghị của phiên gốc): `claude-sonnet-5-5` 932K (2026-11-30, hai file fork `f66d538c`/`8259b851` chung lịch sử), `claude-opus-5-5` 921K (2026-09-25), `claude-opus-4-8` 865K (2026-09-05). Phiên `f66d538c` có 1.172 lượt toàn lịch sử nhưng chỉ 134 lượt nằm trong cửa sổ 14 ngày, đỉnh trong cửa sổ 268K. Model proxy đạt 723K chỉ trong cửa sổ 14 ngày. Quét mọi project trong `~/.claude/projects`: Opus compact ở 689K (2026-10-30) và 714K (2026-12-08) nhưng từ 2026-12-10 mọi lần compact của Claude ở ≈ 367K, nên ngưỡng tự compact Claude đổi khoảng 2026-12-08..10 [Inference: bản Claude Code hoặc mặc định đổi; chưa xác minh]. Model proxy thì compact ở 700K–1000K và có ba lần compact lỗi (961K → 0, 856K → 0, 722K → 0, lượt `<synthetic>`), tức khi compact đến quá muộn thì chính lượt tóm tắt có thể hỏng [Inference]. Cài đặt `/autocompact` là theo model (thông báo "for Sonnet 5.5"; khoá `modelSettings` "keyed by canonical model name" trong settings [Inference: suy từ danh sách khoá của skill `update-config`]), nên một ngưỡng đặt cho Sonnet không áp lên Opus hay model proxy. Lý do đỉnh Claude thấp từ 2026-12-03 ở riêng repo này gồm cả việc đổi ngưỡng đó ([Unverified]); nên ngưỡng 400K cứng không kích hoạt ở chế độ hiện tại nhưng sẽ kích hoạt nếu chế độ cũ quay lại.
2. **Context 150K–368K là nơi dồn token.** Phần token context các lượt Claude nằm trên: 150K = 91,9%, 200K = 75,7%, 300K = 26,9%, 400K = 0%.

Mô phỏng: mỗi phiên chạy lại chuỗi biến thiên context thật (cộng cả mức tụt do compact, nên "không reset" = 645M gần số thật 627M); khi context ≥ ngưỡng T thì "handoff": context về 130K (≈ lượt đầu 101K + bản nháp + vài file đọc lại) và trả một lần ghi cache lại toàn bộ 130K với hệ số ghi/đọc W. Chi phí = Σ context-token mỗi lượt + chi phí ghi lại.

| Ngưỡng T | Số lần handoff / 13 phiên | Tiết kiệm (W = 12,5) | Tiết kiệm (W = 20) |
|---|---|---|---|
| 150K | 151 | 7,0% | −15,8% |
| 200K | 42 | 26,8% | 20,5% |
| **250K** | **18** | **25,2%** | **22,5%** |
| 300K | 13 | 19,7% | 17,8% |
| 350K | 9 | 13,0% | 11,6% |

Chạy lại trên toàn lịch sử (50 phiên, 9.162 lượt Claude, gồm các phiên tới 932K), cùng mô hình:

| Ngưỡng T | Handoff / 50 phiên | Tiết kiệm (W = 12,5) | Tiết kiệm (W = 20) |
|---|---|---|---|
| 150K | 650 | 25% | 4% |
| 200K | 187 | 44% | 38% |
| **250K** | **101** | **42%** | **39%** |
| 300K | 65 | 38% | 36% |
| 400K | 25 | 28% | 27% |
| 500K | 15 | 21% | 21% |

Kết luận: ở cả hai tập dữ liệu vùng tối ưu nằm ở 200K–250K, nên chọn **250.000** (tiết kiệm lớn nhất ở W = 20 trên cả hai tập; ≈ 1,4 handoff mỗi phiên ở 14 ngày gần nhất, ≈ 2 ở toàn lịch sử, so với ≈ 3,1 và 3,7 ở 200K). Dưới 200K chi phí ghi lại ăn hết lợi. Ở 400K toàn lịch sử vẫn tiết kiệm 27–28% nhưng 14 ngày gần nhất là 0% vì không lượt nào chạm 400K; vì vậy 400K cứng bị loại. Khoá `handoffAutoTokens` đổi được.

Giới hạn của mô phỏng, không nên đọc như dự báo: W (ghi/đọc cache) là giả định 12,5–20 [Unverified: chưa lấy từ bảng giá]; chi phí tính bằng context-token, không bằng đô la, và bỏ output, subagent và lượt không dùng cache; không tính phần việc phải khôi phục sau handoff (bản nháp cơ học thiếu quyết định trong đầu phiên) và không biết liệu phiên có thật sự dừng ở ngưỡng hay chạy tiếp thêm vài lượt; một người dùng, một repo. Mức tiết kiệm 20–25% (14 ngày) hoặc 36–42% (toàn lịch sử) là trần suy luận [Inference]; chỉ `aip stats --usage` ở các phiên sau merge mới đo được thật.

### Handoff so với autocompact

Sự kiện compact thật trong dữ liệu: 15 lần ở 14 ngày gần nhất, 25 lần toàn lịch sử; context trước compact trung vị 366K (đó là ngưỡng tự compact cũ), sau compact trung vị 123K (109K–152K; phiên `perm-standard` 337K → 142K vì chèn lại thân skill đã gọi). Người dùng vừa đặt `/autocompact 500000` cho Sonnet 5.5. Mô phỏng cùng mô hình (chỉ giữ phần context tăng của mỗi lượt, bỏ các lần tụt thật; mỗi lần compact tốn một lần đọc cả context để tóm tắt, ≈ 15K token output quy đổi bằng 50 lần giá đọc, rồi ghi lại 135K; handoff cơ học không có lượt tóm tắt, ghi lại 130K), chi phí so với autocompact 366K = 100%:

| Chính sách | W = 12,5 | W = 20 |
|---|---|---|
| autocompact 500K (cài đặt mới) | 120% | 119% |
| autocompact 366K (mặc định cũ) | 100% | 100% |
| autocompact 300K | 93% | 94% |
| autocompact 250K | 89% | 92% |
| autocompact 200K | 91% | 99% |
| handoff cơ học 250K + autocompact 500K | 82% | 85% |

[Inference] Hệ số ghi/đọc W và chi phí tóm tắt là giả định, chưa lấy từ bảng giá; chi phí là context-token, không phải đô la. Ba điều rút ra: (1) nâng autocompact lên 500K đắt hơn ≈ 20% so với 366K vì mọi lượt ở vùng 366K–500K đều trả cache đọc cho context lớn; (2) chỉ hạ autocompact xuống 250K–300K đã lấy được khoảng hai phần ba lợi ích của handoff (−7% đến −11% so với −15% đến −18%), không cần code và không cần người dùng mở phiên mới; (3) phần hơn của handoff cơ học đến từ việc bỏ lượt tóm tắt, và đổi lại mất tóm tắt ngữ nghĩa và phải mở phiên mới thủ công. Handoff vẫn có giá trị ở chỗ compact không làm được: đổi model khi mở lại (Opus → Sonnet, hạng mục 7) và khởi động lại sạch từ file ledger/handoff của `plan-execution` thay vì tóm tắt không kiểm được. Hạng mục 1 giữ nguyên; tài liệu hướng dẫn nên nêu thêm khuyến nghị `/autocompact` quanh 250K–300K cho phiên không có ledger [Inference].

## Thiết kế

### Hạng mục 1 — handoff

- `core/hooks/scripts/handoff-draft.mjs` (hàm thuần, zero-dependency, nguồn duy nhất): `buildHandoffDraft({ request, ledgerTail, git })` → markdown ≤ 3.000 ký tự theo `handoff.template.md`. Nguồn dữ liệu: đuôi `progress.md` (dòng `Task n: complete`, `Task n: start` không có `complete`, `Ruling:`, `minor (deferred):`, `Sự cố:`), `git rev-parse --abbrev-ref HEAD`, `git rev-parse HEAD`, `git log -5 --oneline`, `git status --porcelain` (chỉ đếm dòng), đường dẫn `plan.md`/`design.md` của request. Không đọc transcript.
- `core/hooks/scripts/handoff-auto.mjs`: `handoffAuto(input, deps)` giống kiểu `evolRemind` (deps tiêm được, mọi lỗi trả `null`): bỏ khi `hook_event_name !== 'Stop'`, `stop_hook_active`, `AIP_STOP_GATE=off`, `handoffAuto === false`; đọc ≤ 512 KiB cuối `transcript_path`, lấy lượt assistant cuối có `usage` (`input + cache_read + cache_creation`, cùng công thức `transcript-stats.mjs`); dấu phiên `aip-handoff-<sid>` trong `os.tmpdir()` cờ `wx`; chọn ledger dở có mtime mới nhất ở `<main>/.aip/runs`, không tạo `.aip/`; không ghi đè `handoff.md` còn hạn (`handoffMaxAgeHours`); ghi bằng `wx` rồi trả `systemMessage`.
- **Đường `PostToolUse`** (thêm sau quan sát phiên thực thi dài): `Stop` chỉ chạy khi một lượt kết thúc, nên một lượt thực thi tự chạy hàng trăm lời gọi công cụ (đo được: 214 lượt assistant liên tiếp ở phiên `cdf771cd`, 76 ở `910f39a1`, không có tin nhắn người dùng xen giữa) vượt ngưỡng mà hook `Stop` không bao giờ thấy. `hooks.json` thêm `PostToolUse` (matcher `.*`) gọi một entry nhỏ `handoff-auto-post.mjs` dùng lại `handoffAuto`; chặn tần suất bằng tệp dấu ở `os.tmpdir()` (mtime): chưa đủ 30 giây từ lần kiểm trước thì thoát ngay, không đọc transcript. Chi phí thêm là một tiến trình `node` cho mỗi lời gọi công cụ [Inference: vài chục ms mỗi lần trên máy này; task đo thật ở part 01, nếu trung vị > 100 ms thì đổi sang chạy chỉ sau mỗi N-lần gọi qua bộ đếm trong tệp dấu]. Hook này chỉ ghi nháp và nhắc người dùng; không buộc model dừng. Buộc dừng ở ngưỡng cao (ví dụ 450K) là phương án mở, không có trong request này trừ khi người dùng duyệt.
- `gate-stop.mjs` gọi `handoffAuto` sau nhánh không chặn, cạnh `evolRemind` (một `systemMessage`, thứ tự: handoff trước). Diff ở file này giữ nhỏ.
- `cli/lib/handoff.mjs` + nhánh `handoff` trong `cli/index.mjs`, cờ ở `cli/lib/args.mjs`: tìm request dở như `aip status`, gọi cùng `buildHandoffDraft` (import từ `core/hooks/scripts`, gói npm vẫn ship `core`).
- `statusline.mjs`: câu ở ngưỡng mềm/cứng thêm `· aip handoff` (một chỗ, một test).
- Khoá mới trong `gate-file.mjs` (`GATE_KEYS`): `handoffAuto` (boolean), `handoffAutoTokens` (số nguyên ≥ 50.000), cả hai đọc từ file git không theo dõi hay đã theo dõi đều được vì không nới quyền (đối chiếu bảng khoá trust ở `docs/aip-gate.md`, quyết định ở task).

### Hạng mục 2 — chữ nạp sẵn

- `CLAUDE.md`: chuyển nguyên văn mục `## Architecture` sang `docs/architecture.md` (AC2.2 kiểm từng dòng), để lại bốn mục và một dòng trỏ; rút `Commands` còn lệnh dùng hằng ngày, phần giải thích dài (version gate, `aip sync`, `dist`) sang `docs/architecture.md` hoặc `docs/aip-gate.md` nếu ngắn hơn.
- Mô tả skill: (a) rút phần "Không dùng khi" về một cặp sai-nhầm nhất, giữ cụm `→ <id>` (không ảnh hưởng điểm routing vì `routable()` cắt phần này, đã kiểm trên mã nguồn; chỉ làm yếu cảnh báo sai-skill cho model [Unverified: không đo được ở repo]); (b) rút phần routable chỉ khi `scripts/routing-score.mjs` không tụt, thử từng cụm, ưu tiên cụm trùng ý hoặc ví dụ thừa. Mục tiêu AC2.3 (18.500) gần như chỉ cần (a): `calc: 21967 - 5924 + 2370 = 18413` nếu phần đuôi còn 2.370 ký tự (40% độ dài cũ). Mục tiêu 16K của đề xuất gốc không có biên trên routing negative, nên không cam kết.
- Mô tả skill có tên cố định ở nhiều nơi: `plugins/<id>/skills/*/SKILL.md`, `core/skills/*/SKILL.md`, `workflows/*/WORKFLOW.md`; `test/routing/<id>.json` không đổi.

### Hạng mục 3 — thân skill

- `scripts/skill-size.mjs [--lock]` (kiểu `routing-score.mjs`): đo `build/claude/plugins/*/skills/*/SKILL.md` bằng code point, in bảng, `--lock` ghi `test/skill-size.lock.json` (`{ "<plugin>/<skill>": <trần> }` cho file > 12.000), chỉ hạ. Contract `test/contract/71-skill-size.contract.mjs` đọc cùng hàm.
- Tám skill đích: giữ `## Mục tiêu`, khung H2 và các trường của workflow (pin `WF_ANCHORS`, 8 trường mỗi bước); chuyển chi tiết "Khi fail", ghi chú dài, bảng và ví dụ sang `references/<chủ-đề>.md` với điều kiện đọc ở dòng trỏ. `workflow-*` đã có `references/` (workflow-feature có `clarify.md`, `task-loop.md`, …): ưu tiên tái dùng.
- `task-loop.md` (42.156) chia theo bước của vòng task (giao việc, review, vòng sửa, ledger, chế độ part, báo cáo); `task-loop.md` còn lại là mục lục + luật chung. Mọi file mới theo contract `81-references` (mục lục khi > 100 dòng). Chia file chỉ giảm token khi quy tắc đọc đổi theo: hiện `plan-execution/SKILL.md` bắt "đọc hết file đó trước task đầu tiên" (cả cỡ thay đổi nhỏ), và phiên `perm-standard` đã nạp trọn 43.332 ký tự của file này ở lượt 14 (≈ 17K token [Inference]); nên part 03 phải đổi câu đó thành "đọc phần của bước đang làm" và ghi pin tương ứng vào bảng pin.
- Contract `82` và `55-routing` còn kiểm khung H2 của skill engineering: không đụng skill engineering trong request này.

### Hạng mục 4 — guard `Agent`

`core/hooks/scripts/guard-agent.mjs` (PreToolUse, matcher `Agent|Task`), dùng lại `gate-config.mjs` (`gateForGuard`, `openEffective`, `fullEffective`) như `guard-mcp.mjs`. Hàm `decide(input, deps)` thuần, `main()` fail-open (`try … catch {}`, `exitCode = 0`), dấu phiên ở `os.tmpdir()/aip-agent-guard/<sid>-<subagent_type>` cờ `wx`. Khoá `agentModelGuard` và `agentModelTypes` thêm vào `GATE_KEYS`. Lý do deny một đoạn tiếng Việt (≤ 400 ký tự) dặn gọi lại ngay công cụ `Agent` với `model`, không hỏi người dùng, và nêu bảng model: haiku cho việc máy móc, sonnet cho việc logic, opus cho review toàn nhánh/bảo mật/debug khó (mục "Model and session routing" của baseline).

### Hạng mục 5 — đo

- `cli/lib/transcript-usage.mjs`: `buildSessionUsage` thêm `byAgentModel` (khoá `agent|model`) và `firstTurn` (token context của lượt chính đầu tiên theo `ts`, trước lọc `--since` nếu phiên bắt đầu trong cửa sổ; chỉ tính phiên có lượt chính); `buildUsageReport` cộng thành `byAgentModel[]`, `totals.firstTurn {sessions, median, max}` và tách `costAnthropicUsd`/`costOtherUsd`/`otherModels` theo tiền tố `claude-` của tên model. Tách theo tên model là quy ước của request này [Inference]: cost-state của Claude Code gắn giá cho model proxy bằng giá nào thì chưa kiểm; chỉ biết chúng không phải model Anthropic. `totals.costUsd` giữ nghĩa cũ (tương thích test `transcript-usage`).
- `cli/lib/usage-report.mjs`: dòng đầu tách hai khoản tiền, thêm bảng agent × model và dòng "Lượt đầu".
- `scripts/floor-score.mjs [--lock] [--json]`: thành phần chữ nạp sẵn đo từ nguồn (như kịch bản `routing-score.mjs`: hàm `measureFloor()` thuần + `main()`), khoá ở `test/floor/floor.lock.json` (trần từng thành phần và tổng; `--lock` chỉ hạ). Contract `test/contract/59-floor.contract.mjs`. Đây là "floor tĩnh" của một phiên cài đủ plugin ở repo này; floor thật của phiên (token lượt đầu) đo bằng `firstTurn` ở trên [Inference: hai số khác nhau vì phiên thật còn gồm system prompt Claude Code].

### Hạng mục 7 — Sonnet mặc định cho phiên gốc

- **Bảng tầng** (`core/agents/AGENTS.template.md`, `AGENTS.md`, `plan-execution/references/model-routing.md`): hàng `Root orchestration session` đổi model sang `` `sonnet`, chosen at session creation `` và "Step up when" thành thiết kế, review toàn nhánh, review bảo mật, debug khó → phiên `opus` mở mới (đổi model giữa phiên làm mất cache; đã đo 2 lần, ≈ 224K token). Hàng `Execution session` giữ nguyên (đã là `sonnet`). Baseline đang 11.456 ký tự so với trần 11.500 (biên 44): hàng mới dài hơn ≈ 75 ký tự, nên task cắt chữ khác trong chính mục này; không nới trần. Contract `37-model-facts` giữ hai bảng cùng tập (tầng, model); pin `20`, `21` chỉ cần các token `` `haiku` ``, `` `sonnet` ``, `` `opus` ``, `new session` còn trong mục.
- **Nhắc lúc mở phiên** (`session-start.mjs`): nếu `source === 'startup'` và `input.model` (trường có trong payload SessionStart [Unverified: chưa quan sát payload thật; task đầu của part 05 ghi một payload thật ở `os.tmpdir()` trước khi viết test]) chứa `opus`, thêm một dòng ≤ 220 ký tự cùng nhóm `bootstrapInject`, đặt sau dòng mode, trừ khỏi ngân sách 9.000. Khoá `modelHint` (boolean, mặc định bật; `false` tắt) vào `GATE_KEYS`. Không có `model` trong payload thì im lặng. Người cố ý mở Opus cho việc thiết kế gặp dòng này mỗi lần mở phiên: tắt bằng `modelHint: false`.
- **Mặc định cho project mới** (`cli/lib/init.mjs`, một dòng ở chỗ ghi `.claude/settings.json`): `{ model: 'sonnet', ...buildClaudePermissions(…) }`; không đụng `cli/lib/permissions.mjs` hay `policy.json` (phiên `perm-standard` đang sửa). Chỉ `--full` và chỉ khi file chưa có, như hiện tại. Không tuyên bố hiệu lực: app desktop có thể chọn model riêng khi tạo phiên và bỏ qua khoá này [Unverified].
- **Không làm:** hook chặn mở phiên Opus (người dùng chọn Opus chủ ý cho thiết kế là hợp lệ); đổi model của phiên đang chạy; đổi `model` ở agent của plugin (đã `sonnet`/`haiku`).
- **Đo hiệu quả:** `aip stats --usage` (part 04) cho số lượt Opus của phiên chính; số nền 2.016/2.185 (92%); số sau chỉ có khi đã có phiên mới sau merge.

### Phát hành và thứ tự

Gom ở task cuối của plan gốc: bump manifest mọi plugin có nội dung đổi (mô tả skill ở mọi plugin, nên bump nhiều plugin), `node cli/lib/versions.mjs --lock`, `CHANGELOG.md`, spec sống, `README(_VI).md`, hạ khoá floor và skill-size lần cuối, báo cáo số đo trước/sau.

## Bảng part

| Part | Phụ thuộc | Song song | Trạng thái |
|---|---|---|---|
| 01-hooks | — | A | merged e30b7021 |
| 02-static-text | — | A | merged d29b5b27 |
| 03-skill-bodies | 02-static-text | — | merged ee358df5 |
| 04-metrics | — | A | merged d30d101e |
| 05-default-model | 01-hooks, 04-metrics | — | merged 4e79f238 |
| 06-release | 01-hooks, 02-static-text, 03-skill-bodies, 04-metrics, 05-default-model | — | merged efc6191e |

Lý do tách: bốn nhóm file rời nhau (hook/CLI handoff; `CLAUDE.md` + mô tả skill; thân skill; `cli/lib/transcript-usage.mjs` + script đo). Hai điểm buộc thứ tự: (1) 03 sau 02 vì cùng sửa các file của tám skill đích (02 sửa frontmatter `description`, 03 chỉ sửa thân), nên làm tuần tự để không xung đột; điểm routing chỉ phụ thuộc `description` nên 03 không được đổi dòng `description` nào (kiểm bằng `node scripts/routing-score.mjs` trước/sau); (2) 01 và 04 không chung file, nhưng cả 01 lẫn phiên `perm-standard` sửa `cli/index.mjs`/`args.mjs`: 01 giữ diff ở hai file đó dưới 30 dòng. Part 05 (hạng mục 7) chạy sau 01 vì cùng sửa `gate-file.mjs` (khoá `modelHint`) và `docs/aip-gate.md`, và sau 04 vì part 04 thêm `export` cho `BOOTSTRAP` ở `session-start.mjs` mà part 05 cũng sửa; các file riêng của nó là baseline, `model-routing.md`, `cli/lib/init.mjs`. Part 06 (release) gom bump version, lock, `CHANGELOG.md`, spec sống, README và báo cáo; chạy cuối vì mọi khoá và số đo chỉ chốt được khi các part khác xong. Plan gốc chỉ có Task 1 (gộp `master`, ghi số đo nền) và chạy trước các part. Part 01 gồm hai nhóm task nối tiếp (handoff rồi guard `Agent`) vì cùng sửa `gate-file.mjs` và `docs/aip-gate.md`. Task gộp cuối ở plan gốc (không part): bump version, lock, CHANGELOG, spec, README, hạ khoá.

## Ảnh hưởng spec
- hooks-gates: thêm R32, thêm R33
- cli-wizard: thêm R13, thêm R14, đổi R1
- skill-quality: thêm R11, thêm R12
- baseline: đổi R7

(hooks-gates/R32: Stop và PostToolUse ghi bản nháp handoff khi context ≥ ngưỡng; R33: guard `Agent` thiếu `model`. cli-wizard/R13: `aip handoff`; R14: `aip stats --usage` tách tiền Anthropic/ngoài Anthropic, `byAgentModel`, `firstTurn`; R1 đổi mô tả đầu ra. skill-quality/R11: trần ký tự `SKILL.md` kèm khoá; R12: floor tĩnh có khoá. Số R đã chọn lại lúc gộp spec: phiên `perm-standard` đã dùng `hooks-gates/R30`, `R31` (spec hiện hành có R31 lớn nhất), nên hooks-gates lấy R32 và R33; `cli-wizard` (R12 lớn nhất), `skill-quality` (R10) và `baseline` (R15) giữ số dự kiến.)

## Ngoài phạm vi và anti-goal

- Hạng mục 6 của đề xuất gốc (test do haiku viết, agent `*-test-writer`).
- Không đổi baseline `AGENTS.md` ngoài hàng "Root orchestration session" (hạng mục 7; Testing/Comments giữ nguyên theo G1); không đổi system prompt hay tool của Claude Code.
- Không tắt skill hay plugin của người dùng; không đổi cách Claude Code nạp listing.
- Anti-goal: nới hoặc hạ `rank1.lock.json`; bỏ cụm `Không dùng khi → id`; để hook ghi vào cây làm việc hay chặn cứng `Agent`; đưa nội dung transcript vào `handoff.md`; báo "đã giảm" không kèm số đo trước/sau.

## Ràng buộc

- Hook: zero-dependency, fail-open, mọi ghi chỉ ở `.aip/` (đã bị git bỏ qua) và `os.tmpdir()`; test hook chạy trên cây git sạch (bài học `aip-gate.json` cục bộ làm đỏ test hook ở checkout chính).
- Các mốc đo ở "Số đo nền" chạy lại sau mỗi part; số kết quả vào báo cáo cuối.
- Chồng lấn với phiên `perm-standard` (worktree `permissions-standardization-08eb3e`): `cli/index.mjs`, `cli/lib/args.mjs`, `cli/lib/init.mjs` (hạng mục 7, một dòng; kiểm lại khi gộp vì phiên kia sửa cách ghi `settings.json`), `CHANGELOG.md`, `docs/specs/cli-wizard/spec.md`, `docs/specs/hooks-gates/spec.md`, `docs/aip-gate.md`/`_VI.md`, version `core` và `plugins/_versions.lock.json`. Trước khi thực thi sau G2: kiểm `master` đã tiến chưa và gộp vào nhánh; ghi các file giao nhau vào báo cáo cuối để người dùng quyết thứ tự merge.

## Bảng pin

Pin đọc các file sẽ đổi. Đổi pin nào phải ghi thêm dòng vào bảng này trước khi đổi (part nào cũng phải làm thế). Danh sách dưới là phần đã biết ở G1; task đầu của mỗi part chạy `grep` đầy đủ và bổ sung dòng.

| Pin | Đọc gì | Part | Thay đổi dự kiến |
|---|---|---|---|
| `test/content/31-workflow-self-sufficient.pin.mjs:747-748` | `CLAUDE.md` gốc có `## Workflow defaults`, `plan-execution`, `workflow-feature` | 02 | Không đổi; mục giữ nguyên |
| `test/content/11-db-change.pin.mjs:55`, `12-frontend-performance.pin.mjs:170-172` | `CLAUDE.md` gốc có câu "`data-db-migration` published", "`frontend` (12 skills published", "`frontend-performance`" | 02 | Không đổi; câu thuộc `## Conventions`, ở lại `CLAUDE.md` |
| `test/content/23-agent-permissions`, `25-parallel-agents-docs`, `29-permission-modes-docs`, `30-permission-modes-phase2-docs`, `33-request-parts`, `48-ask-execution-mode`, `62-minor-triage`, `63-tdd-gate`, `65-git-workflow-gate`, `orchestrator-p6-docs` (`.pin.mjs`) | `CLAUDE.md` có khoá hook/mode/autonomy, `check-partition.mjs`, `W1–W31`, `P6`, cổng `core:git-workflow` (câu ở mục Architecture cũ) | 02 | Đổi: đọc `CLAUDE.md` + `docs/architecture.md` (62 và 65 đọc `docs/architecture.md` thay `CLAUDE.md`); nội dung khẳng định không đổi |
| `test/fixtures/not-for-ids.json`, `workflow-not-for-ids.json` (đọc bởi `test/contract/40-conventions`, `50-workflows`) | mọi id `→ <id>` của snapshot còn trong mô tả | 02 | Đổi: snapshot hạ về id còn lại sau khi rút về một cặp (mô tả và snapshot đổi cùng commit) |
| `test/content/07-fix-skills`, `09-backend-performance`, `12-frontend-performance`, `51-enrich-frontend` (`.pin.mjs`) | mô tả của `*-fix`, `*-performance`, `frontend-manual-check` nêu tên các skill anh em | 02 | Đổi: chỉ đòi một ranh giới `Không dùng khi … → <id>` còn lại thay vì mọi id cũ |
| `test/content/backend-cross-cutting.pin.mjs` (~1349, ~1415-1424) | sha1 `description` của `backend-testing`, `backend-code-review`, `backend-api-contract`, `backend-refactor`; đuôi `→ backend-init` của `backend-migrate-architecture` | 02 | Đổi: sha1 tính lại theo mô tả mới (routing đo lại vẫn 196/234, 160/168); đuôi còn một cặp `→ backend-init` |
| `test/content/50-enrich-backend.pin.mjs:40`, `58-llm-app-guidance.pin.mjs:128` | `backend-llm-integration` đúng nguyên văn D6 | 02 | Không đổi; mô tả `backend-llm-integration` được loại khỏi Task 4 (spec D6 chốt nguyên văn, AC của request `llm-app-guidance`) |
| `test/routing/rank1.lock.json` + `test/contract/56-routing-score.contract.mjs` | điểm routing 83/95 | 02, 03 | Không đổi |
| `test/contract/80-frontmatter.contract.mjs` | `description` ≤ 1024, có "Không dùng khi → id" | 02, 03 | Không đổi |
| `test/contract/81-references.contract.mjs` | mục lục, ≤ 100 dòng có khối đầu, mỗi reference được `SKILL.md` nêu | 03 | Không đổi; file mới theo contract |
| `test/contract/50-workflows.contract.mjs`, `test/content/*.pin.mjs` ghim thân workflow (`WF_ANCHORS`, 8 trường) và chuỗi ở `plan-execution`, `task-loop.md` | câu chữ trong `SKILL.md`/`task-loop.md` | 03 | Liệt kê ở task đầu part 03 bằng `grep -rn 'task-loop' test`; chỉ đổi đường dẫn pin khi đoạn chuyển file |
| `test/content/31-workflow-self-sufficient`, `33-request-parts`, `35-aip-status`, `37-eval-findings`, `38-scope-discipline`, `43-progress-plan-quality`, `48-ask-execution-mode`, `53-reasoning-review`, `56-result-check`, `60-aip-evolution-loop`, `orchestrator-session-docs`, `orchestrator-wiring` (`.pin.mjs`) | câu chữ trong `core/skills/plan-execution/references/task-loop.md` ở các mục Nhận review, Vòng sửa, Breaker, Chế độ part, Part vướng, Báo tiến độ, Ledger (cắt theo tiêu đề `## …`) | 03 (Task 7) | Đổi: mục chuyển sang `task-loop-review.md`, `task-loop-parts.md`, `task-loop-ledger.md`; pin đọc qua `test/task-loop-text.mjs`, ghép lại bốn file theo đúng thứ tự mục cũ nên khẳng định không đổi |
| `test/content/48-ask-execution-mode.pin.mjs`, `63-tdd-gate.pin.mjs` | thẻ Kiểm thử, thẻ Cách thực thi, `Ruling: cách chạy`, `--set partRunner` ở bước 1 của `core/skills/plan-execution/SKILL.md` | 03 (Task 8) | Đổi: chi tiết bước 1 chuyển sang `references/startup-details.md`; 48 đọc `SKILL.md` + `startup-details.md`, 63 cắt bước 1 từ `startup-details.md`; câu chữ khẳng định không đổi |
| `test/content/33-request-parts.pin.mjs` (~541), `62-minor-triage.pin.mjs` (~38), `63-tdd-gate.pin.mjs` (~23, ~26) | mã W19–W21, W29–W31, P3, P4 và tập kind `BE`/`TOOLING`/`FE-INT` trong `core/skills/artifact-templates/SKILL.md` | 03 (Task 9) | Đổi: đoạn giải thích cảnh báo chuyển sang `references/template-index.md`; pin đọc `SKILL.md` + `template-index.md` (62 và 63 chỉ đọc `template-index.md` cho mã W), khẳng định không đổi |
| `test/content/36-brainstorming-routing.pin.mjs` (neo `B`), `38-scope-discipline.pin.mjs` (`BS`) | câu chữ thẻ duyệt brief (4 lựa chọn, ask-user, tính năng cắt bớt) trong `core/skills/brainstorming/SKILL.md` | 03 (Task 10) | Đổi: chi tiết bước 9–11 chuyển sang `references/step-details.md`; pin đọc `SKILL.md` + `step-details.md`, khẳng định không đổi |
| `test/contract/90-hooks.contract.mjs`, `93-hooks-worktree.contract.mjs` | danh sách hook, `hooks.json`, đọc `aip-gate.json` từ worktree | 01 | Thêm `guard-agent.mjs`, `handoff-*.mjs` vào danh sách |
| `test/contract/98-gate-file.contract.mjs` | bảng khoá `GATE_KEYS` và quy tắc trust | 01 | Thêm ba khoá mới ghi trong bảng này trước |
| `test/contract/98-gate-file.contract.mjs` (dòng `keys.length === 20`, danh sách `ANY`) | số khoá `GATE_KEYS` và tập khoá `any` | 01 | Task 2: 22 khoá (thêm `handoffAuto`, `handoffAutoTokens`); Task 6: 24 khoá (thêm `agentModelGuard`, `agentModelTypes`). Dòng trên ghi "ba khoá" nhưng part 01 thêm bốn |
| `core/skills/plan-execution/scripts/gate-file.mjs` (ca AC5.1 của `98-gate-file`) | bản chép giống hệt byte của `core/hooks/scripts/gate-file.mjs` | 01 | Chép lại nguyên văn sau mỗi lần sửa `GATE_KEYS` (Task 2, Task 6) |
| `package.json` (chuỗi `npm test`), `test/args.test.mjs` | danh sách test của `npm test`, ca `parse()` | 01 | Task 4: thêm `node test/handoff.test.mjs` vào chuỗi; thêm ca ba cờ `--request`, `--print`, `--force` |
| `test/statusline.test.mjs` | chuỗi nhắc bàn giao | 01 | Thêm `aip handoff` vào câu ở ngưỡng mềm/cứng |
| `test/transcript-usage.test.mjs`, `test/contract/…usage…` | `totals.costUsd`, thứ tự cột bảng | 04 | `costUsd` giữ nghĩa; thêm trường mới, bảng thêm dòng |
| `test/contract/98-gate-file.contract.mjs` (dòng `keys.length === 24`, danh sách `ANY`, câu "14 khoá any") | số khoá `GATE_KEYS` và tập khoá `any` | 05 | Task 1: 25 khoá, 15 khoá `any` (thêm `modelHint`, boolean, `any`); bản chép `plan-execution/scripts/gate-file.mjs` chép lại nguyên văn |
| `test/contract/37-model-facts.contract.mjs` | bảng tầng ở template == bảng ở `model-routing.md` (tập tầng, model) | 05 | Không đổi; sửa cả hai bảng cùng lúc |
| `test/content/20-model-session-routing.pin.mjs`, `21-long-session-context.pin.mjs` | token `haiku`/`sonnet`/`opus`/`new session`, `handoff.md`, `foreground`, `[Inference]` trong mục | 05 | Không đổi; hàng mới giữ các token đó |
| `test/contract/30-templates.contract.mjs` (trần 11.500 ký tự/165 dòng, tổ hợp 13.500/200), `48-ask-execution-mode`, `33-request-parts`, `29`, `31`, `99-hook-popup` (template == `AGENTS.md`, chuỗi cố định) | baseline và template | 05 | Không đổi trần; cắt chữ bù; `AGENTS.md` sao từ template |
| `test/contract/90-hooks.contract.mjs` + test `session-start` (ngân sách 9.000, thứ tự mode → bootstrap) | đầu ra `session-start` | 05 | Thêm ca dòng nhắc Opus; thứ tự: mode, base note, model hint, bootstrap (chốt ở task) |
| `test/init.test.mjs:27-40,127-134` | file `--full` sinh ra | 05 | `settings.json` thêm khoá `model`; ghi pin trước khi đổi |
| `test/contract/60-versions.contract.mjs`, `plugins/_versions.lock.json` | version khớp build | cuối | Bump và lock ở task cuối |

## Kiểm thử

- AC1.1–AC1.8, AC4.1–AC4.5: test đơn vị hàm thuần (`handoffAuto`, `decide`) với deps tiêm, tầng thấp nhất; `AC1.1` và `AC1.6` thêm một ca chạy `node core/hooks/scripts/gate-stop.mjs` thật qua stdin trên một repo git tạm sạch (kiểm `git status --porcelain` rỗng và exit 0).
- AC1.9, AC1.10, AC1.11: test CLI (`test/handoff.test.mjs` mới, chạy trong chuỗi `npm test`) và `session-start` nạp file ra; `statusline.test.mjs`.
- AC2.x, AC3.x: contract tĩnh (đọc file) và `scripts/routing-score.mjs`; AC2.4 chạy lệnh thật, ghi số vào báo cáo.
- AC4.6: `90-hooks` contract. AC5.1–AC5.4: `test/transcript-usage.test.mjs` với fixture JSONL. AC5.5–AC5.6: `59-floor.contract.mjs` + test quyết định khoá.
- AC6.1: `npm test` và các suite sau `validate` chạy riêng; ca đỏ có sẵn ghi lại, không "sửa" trong request này (nó phụ thuộc `.claude/aip-gate.json` cục bộ ở checkout chính).

## Để builder quyết

- Câu chữ lý do deny của `guard-agent` và đoạn tóm tắt trong bản nháp handoff, miễn qua AC.
- Cụm nào của mô tả skill bị rút; đoạn nào của `SKILL.md` chuyển sang reference nào; cách đặt tên các file chia từ `task-loop.md`.
- Cách `aip handoff` chọn request dở khi có nhiều (khuyến nghị: mtime ledger mới nhất, in tên request đã chọn).

## Rủi ro và câu hỏi mở

- **Routing không có biên.** Negative 160/168 đúng bằng khoá: rút phần routable của mô tả có thể kéo 1 prompt negative qua ngưỡng. Phương án an toàn là chỉ đụng phần "Không dùng khi" (ngoài điểm số). Nếu AC2.3 không tới 18.500 mà không hạ điểm thì giữ tổng đạt được và báo.
- **Hook ghi vào `.aip/`.** Hook cả repo hiện không ghi vào cây làm việc; `.aip/` có `.gitignore` chứa `*` nên không làm bẩn cây, nhưng ngay `.aip/runs/<request>/` đã tồn tại mới ghi (không tạo `.aip/`). Nếu người dùng coi mọi ghi của hook là cấm thì đặt `handoffAuto: false`: hook chỉ còn nhắc `aip handoff`.
- **Bản nháp handoff nghèo ngữ nghĩa** (xem "Phương án đã cân nhắc"); không thay thế handoff có chủ ý ở cổng phase.
- **`systemMessage` của hook `Stop`** là kênh hiển thị cho người dùng [Unverified: chưa quan sát trong phiên thật ở phiên bản Claude Code đang dùng, giống `evol-remind`].
- **Tên công cụ** `Agent` (mới) và `Task` (cũ): matcher gồm cả hai; dạng `tool_input` (`subagent_type`, `model`) lấy từ tài liệu Claude Code [Unverified: chưa quan sát một payload thật; task đầu của part 01 ghi một payload thật bằng hook tạm ở `os.tmpdir()` trước khi viết test].
- **Đo trước/sau trên token thật** chỉ làm được cho hạng mục 5 (`firstTurn`) và ở các phiên mới sau khi merge; con số token ở hạng mục 2–3 là suy từ ký tự [Inference].
- **Ngưỡng 250K dựa trên mô phỏng 13 phiên** (giới hạn ở mục "Nghiên cứu ngưỡng handoff"); nếu sau khi dùng thấy handoff quá dày hoặc quá thưa thì đổi `handoffAutoTokens`, không đổi code.
- Câu hỏi mở: không còn; chờ người dùng duyệt G1.

## Ruling khi chạy (chép từ ledger)

- Cách chạy: subagent theo part, mỗi part một worktree riêng; part 01, 04, 02, 05, 03, 06 gộp `--no-ff` vào nhánh tích hợp (`ledger.mjs --rulings` liệt kê đủ).
- Bump version và `versions --lock` hoãn tới part 06 (một lần cho cả request); vòng sửa sau review cuối bump thêm core 1.51.1. Chạy lại: `node test/validate.mjs --build`.
- Master đi trước `83aaa061` sang `de2fac12` (permissions-standardization): gộp master vào nhánh tích hợp (merge `e0a88816`) trước part 06; xung đột `CLAUDE.md` và `package.json` giải theo bản token-diet cộng `permissions.test`. Số R của spec đổi thành hooks-gates R32/R33.
- Part 02 không rút `backend-llm-integration`, `engineering-api-research` (D6 ghim nguyên văn) và chỉ rút đuôi `backend-migrate-architecture` (AC11.4); 22 mô tả khác rút thêm phần routable theo thử từng cụm, chỉ nhận khi điểm routing và danh sách miss không đổi; tổng Σ description 18.430 (trần 18.500).
- Part 05 phải rút thêm ô Deep subagent và dòng Details của baseline để baseline ≤ 11.456 theo khoá floor; AGENTS.md vẫn byte-giống template.
- Part 03 không tạo `step-details.md` cho 5 workflow (reference theo bước đã đủ), chỉ thêm cho brainstorming; 17 pin đọc qua `test/task-loop-text.mjs`.
- Đo PostToolUse (Ruling part 01): ≈ 83–85 ms khi bị chặn tần suất, 177–223 ms khi đọc transcript; giữ chặn theo thời gian 30 giây thay vì bộ đếm. Chạy lại: `AIP_MEASURE_HANDOFF=1 node test/validate.mjs --only 89-handoff-auto`.
- AC6.1 chưa đạt đúng chữ: ngoài `P4e AC1.3` còn hai ca timing `hook-copy-alias-brace AC3.4` đỏ cả trên bản chép sạch của master. Chạy lại: `node test/validate.mjs --only 99-path-permissions`.
- Review cuối (reviewer opus + auditor): 4 finding major trong phạm vi đã sửa ở `067fa193` (init model làm `isAipGenerated` sai, lý do deny thiếu vế AC4.1, `.aip` thiếu `runs/`, còn ghi root `opus`); không blocker.

## Minor đã phân loại (2026-12-17)

- PostToolUse `.*` tốn một lần khởi động node mỗi lời gọi công cụ, khoảng 83–85 ms khi bị chặn tần suất (review cuối) — task review cuối — bỏ: chủ ý đã ghi Ruling part 01 và đo
- Hai lời gọi Agent song song thiếu `model` trong cùng phiên: lời thứ hai gặp `EEXIST` và được qua, một subagent vẫn kế thừa opus (audit m4) — task review cuối — bỏ: fail-open chủ ý, an toàn
- `aip handoff` (CLI) và hook chọn request khác nhau: CLI không lọc tuổi 24 giờ, không có trần 10 ledger, lọc part bằng `isDirectory` thay vì `includes('.')` (review cuối F5) — task review cuối — gộp follow-up F1 (handoff: CLI và hook dùng chung cách chọn request, bản nháp không ghi đè handoff viết tay quá hạn, lọc bí mật trong bản nháp)
- Hook ghi đè `handoff.md` quá hạn mà không sao lưu; handoff viết tay cũ hơn 24 giờ bị thay bằng bản nháp cơ học (audit m2) — task review cuối — gộp follow-up F1 (handoff: CLI và hook dùng chung cách chọn request, bản nháp không ghi đè handoff viết tay quá hạn, lọc bí mật trong bản nháp)
- Bản nháp handoff chép nguyên dòng ledger `Ruling:`, `Blocked:`, `Sự cố:` và subject commit mà không qua `secret-scrub` (audit m3) — task review cuối — gộp follow-up F1 (handoff: CLI và hook dùng chung cách chọn request, bản nháp không ghi đè handoff viết tay quá hạn, lọc bí mật trong bản nháp)
- `transcript-usage.mjs:122,125` dùng đối tượng thường với khoá model/agent lấy từ transcript: model `__proto__` làm báo cáo sai (có từ trước nhánh này; audit m1) — task review cuối — gộp follow-up F2 (transcript-usage: khoá từ transcript, transcript quá lớn và nhận diện model qua nền tảng khác)
- Transcript quá lớn (`ERR_STRING_TOO_LONG`) bị bỏ qua im lặng, báo cáo thiếu phiên mà không cảnh báo (audit n3) — task review cuối — gộp follow-up F2 (transcript-usage: khoá từ transcript, transcript quá lớn và nhận diện model qua nền tảng khác)
- Hook handoff chọn ledger dở có mtime mới nhất toàn repo, không gắn với request hoặc part của phiên; nhiều request song song có thể ghi nhầm request (tự rà soát, tái hiện được; design giao cho builder chọn mtime mới nhất) — task tự rà soát — gộp follow-up F1 (handoff: CLI và hook dùng chung cách chọn request, bản nháp không ghi đè handoff viết tay quá hạn, lọc bí mật trong bản nháp)
- `aip handoff --request <slug>` lấy ledger mới nhất kể cả part đã `Part: complete`, nên bản nháp CLI mô tả part đã xong và bỏ part dở, khác hook (tự rà soát, tái hiện được) — task tự rà soát — gộp follow-up F1 (handoff: CLI và hook dùng chung cách chọn request, bản nháp không ghi đè handoff viết tay quá hạn, lọc bí mật trong bản nháp)
- `aip mode confined|open|guarded` thay `settings.json` do `init --full` sinh bằng bản không có khoá `model: sonnet`, nên đổi mode làm mất mặc định Sonnet (tự rà soát, tái hiện được; đổi hành vi của `aip mode`, chạm file của permissions-standardization) — task tự rà soát — gộp follow-up F3 (aip mode giữ khoá model của init --full)
- `scripts/skill-size.mjs --lock` khi thiếu build hoặc thiếu SKILL.md ghi khoá rỗng và xoá trần đang có; khôi phục bằng `git checkout` file khoá (tự rà soát, tái hiện được) — task tự rà soát — gộp follow-up F4 (skill-size và floor-score: --lock từ chối khi thiếu build)
- `isAnthropicModel` chỉ nhận tiền tố `claude-`, nên model Anthropic qua Bedrock hoặc Vertex tính vào nhóm ngoài Anthropic; quy ước đã gắn [Inference] (tự rà soát) — task tự rà soát — gộp follow-up F2 (transcript-usage: khoá từ transcript, transcript quá lớn và nhận diện model qua nền tảng khác)
