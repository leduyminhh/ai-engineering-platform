# Requirement: giảm token cho chính aip

- Ngày: 2026-12-17
- Trạng thái: approved — G1 duyệt 2026-12-17

## Yêu cầu gốc

Hệ thống PHẢI giảm lượng token mà một phiên Claude Code tiêu khi làm việc với aip, ở năm điểm đo được: phiên điều phối không phình tới hàng trăm nghìn token context, chữ nạp sẵn mỗi phiên ngắn hơn, thân skill không nằm cả vào context khi chỉ cần một bước, mọi subagent `general-purpose` có chọn model có chủ ý, và công cụ đo báo đúng chi phí cùng số đo "floor" có khoá chặn tụt. Phiên gốc (điều phối) và phiên thực thi PHẢI mặc định dùng Sonnet; Opus chỉ khi người dùng hoặc bảng tầng model chọn chủ ý cho thiết kế, review toàn nhánh, review bảo mật, debug khó.

## Bối cảnh

Đo bằng `aip stats --usage --since 14` trên 18 phiên của repo này (từ 2026-12-02), số của phiên điều tra trước:

- Chi phí model Anthropic ≈ $202 trong đó Opus $179,88 (89%), Sonnet $19,32, Haiku $3,06. Opus 2.185 lượt, 477 triệu token cache đọc, trung bình ≈ 218K token mỗi lượt. Đỉnh context của 10 phiên lớn nhất 650K–932K token (số của `aip stats` toàn lịch sử; đo lại ở dưới: các đỉnh đó là phiên Claude cũ, trước 2026-12-03). Subagent chiếm 26,9% token.
- Lượt đầu của một phiên nạp ≈ 101K token; ≈ 50K trong đó là system prompt và tool của Claude Code (ngoài tầm aip). Phần còn lại là chữ nạp sẵn: instructions 43,3K ký tự, skill listing 35,5K, hook 11,8K, tool hoãn 10,7K, agent listing 10,2K. Tỷ lệ ký tự/token ≈ 2,3–2,9 [Inference].
- 16 lần mở lại sau khi nghỉ hơn một giờ tốn 3,08 triệu token cache tạo mới.

Số đã đo lại ngày 2026-12-17 trên nhánh này (commit `83aaa061`, đủ trong bảng "Số đo nền" của `design.md`):

- Khoá routing thực tế là **positive 83 / negative 95** (`test/routing/rank1.lock.json`), không phải 69/94 như brief gốc ghi. Số đo hiện tại 196/234 (83%) và 160/168 (95%): negative **không còn biên** (159/168 đã là 94%), positive còn biên 2 prompt.
- Tổng `description` của 55 skill xuất bản = 21.967 ký tự (không phải 28,9K: số đó gồm cả skill ngoài aip trong listing). Trong đó phần "Không dùng khi" = 5.924 ký tự và **không nằm trong bản chấm routing** (`routable()` cắt từ cụm đó), phần còn lại 16.043.
- `CLAUDE.md` của repo = 24.078 ký tự; riêng mục `### The projection pipeline` = 11.962.
- `SKILL.md` đã build: 18 trong 61 file vượt 12.000 ký tự; tám skill nêu trong brief: 14.320–17.056 (`git-workflow` 11.467, đã dưới 12.000). `plan-execution/references/task-loop.md` = 42.156 ký tự.
- `aip stats --usage` cộng $346,75 của model `thanhnhan9023/deepseek-v4-flash-0731` (giá không rõ) vào tổng $559,01; model `thanhnhan9023/grok-4.6` không có tiền. Tổng Anthropic đúng = $202,26.
- **Đỉnh context theo model** (13 phiên có lượt Claude trong 14 ngày, chỉ lượt chính): phiên Claude đạt đỉnh 257K–368K, 10 trong 13 phiên nằm ở 329K–368K và dồn quanh 365K; model proxy (`thanhnhan9023/*`) tới 723K trong cùng cửa sổ. Đỉnh 650K–932K của brief gốc là phiên Claude **cũ** (trước 2026-12-03: `claude-sonnet-5-5` 932K ngày 2026-11-30, `claude-opus-5-5` 921K ngày 2026-09-25, `claude-opus-4-8` 865K ngày 2026-09-05); từ 2026-12-03 không phiên Claude nào vượt 368K. Ngưỡng 400K cứng không kích hoạt với chế độ hiện tại; mô phỏng ở `design.md`, mục "Nghiên cứu ngưỡng handoff", cho vùng tối ưu 200K–250K ở cả hai tập dữ liệu.
- **Model của phiên chính** (14 ngày): Opus 2.016 lượt chính, $0,082 mỗi lượt; Sonnet 655 lượt chính, $0,018 mỗi lượt; context trung vị phiên chính gần nhau (Opus 229K, Sonnet 224K). Bảng tầng model ở baseline hiện đặt "Root orchestration session" ở `opus`. Nếu phiên chính Opus chạy Sonnet với cùng khối lượng thì chi phí phần này xuống ≈ 1/4,5, ≈ $128 trên $202 [Inference]; chất lượng của Sonnet ở việc điều phối chưa đo [Unverified].
- Mọi agent của plugin đã có `model:` ở frontmatter; chỉ agent dựng sẵn của Claude Code (`general-purpose`) có thể kế thừa model phiên cha khi bỏ trống `model` [Unverified]. Đo lại theo model (14 ngày, lượt Claude, khử trùng message id): `general-purpose` có 754 lượt Claude, gồm haiku 300, sonnet 304, opus 150; tức chỉ ≈ 20% lượt của nó chạy Opus, và lượt Opus của mọi subagent chỉ là 169/2.185 (7,7%) tổng lượt Opus. Con số 1.212 lượt của brief gồm cả model proxy. Phần lớn chi phí Opus nằm ở phiên chính (2.016 lượt, context trung vị 229K), nên hạng mục 4 có tác động nhỏ hơn hạng mục 1.

Không thuộc request này: agent `backend-test-writer`/test do haiku viết (hạng mục 6 của bản đề xuất gốc); phần ≈ 50K token system prompt của Claude Code; cảnh báo "phiên nguội" khi resume (đã có ở `session-start`).

## Quyết định đã chốt

Của người dùng (chat, 2026-12-17): làm năm hạng mục theo đúng thứ tự tác động, dừng ở G1/G2/G3, không hạ khoá routing, đo trước/sau, không push. Trả lời ba câu hỏi G1: (1) handoff bằng hook `Stop` ghi bản nháp cộng lệnh `aip handoff`, nhưng ngưỡng phải có nghiên cứu thay vì cứng 400K; (2) guard `Agent` chặn rồi để session tự gọi lại có `model`, không hỏi người dùng; (3) không đổi phần Testing/Comments của baseline `AGENTS.md`. Sau khi xem số liệu theo model, người dùng thêm **hạng mục 7**: phiên gốc mặc định Sonnet, "Opus chỉ để điều hướng là quá lãng phí". Hạng mục 7 là ngoại lệ duy nhất cho baseline: chỉ hàng "Root orchestration session" của bảng tầng model (AC2.5, AC7.x).

## Ràng buộc

- ESM thuần, không thêm dependency; hook zero-dependency, fail-open, không ghi vào cây làm việc (chỉ `.aip/` đã bị git bỏ qua và `os.tmpdir()`).
- Không hạ, không nới `test/routing/rank1.lock.json`. Không đổi khoá nào ngoài việc tạo khoá mới cho số đo mới.
- Mô tả skill: ≤ 1024 ký tự và có "Không dùng khi → id" (contract hiện có).
- Đổi pin test phải ghi vào bảng pin của `design.md` trước khi đổi.
- Nội dung chiếu ra đổi thì bump version plugin sở hữu và chạy `node cli/lib/versions.mjs --lock`; gom ở task cuối.
- Không dùng `guard-bash.mjs` ngoài nhu cầu bắt buộc; không đụng checkout chính và `docs/requests/2026-12-16-permissions-standardization/`.
- Con số chưa kiểm được ghi `[Inference]`/`[Unverified]`; không báo "đã giảm" khi chưa có số đo trước/sau trong báo cáo cuối.

## Tiêu chí chấp nhận

Số "nền" là số đo ngày 2026-12-17 ở `design.md`.

**Hạng mục 1 — handoff tự động khi context chạm ngưỡng mềm**

- [ ] **AC1.1** — Given hook `Stop`, transcript có lượt assistant cuối với context ≥ `handoffAutoTokens` (mặc định 250.000, chọn theo mô phỏng ở `design.md`), một ledger `.aip/runs/<request>/*/progress.md` chưa `Plan: complete`/`Part: complete` và chưa có `handoff.md` còn hạn When hook chạy Then `.aip/runs/<request>/handoff.md` được tạo với các mục `Nhánh`, `Đã xong`, `Đang dở`, `Bước kế`, `Câu hỏi chờ người dùng`, `Ràng buộc phải nhớ`, `Run-log` theo `handoff.template.md`; stdout là JSON có `systemMessage` nêu đường dẫn file; không có `decision: block`; exit 0; `git status --porcelain` của cây làm việc không đổi.
- [ ] **AC1.2** — Given như AC1.1 nhưng context < `handoffAutoTokens` When hook chạy Then không file nào được tạo và hook không in gì.
- [ ] **AC1.3** — Given AC1.1 đã ghi handoff trong phiên P When `Stop` chạy lần nữa trong cùng phiên P Then không ghi lại (mtime file không đổi) và không in gì; phiên khác vẫn ghi được.
- [ ] **AC1.4** — Given context ≥ ngưỡng nhưng không có ledger đang chạy hoặc không có thư mục `.aip/` When hook chạy Then không tạo `.aip/` hay file nào, `systemMessage` gợi ý chạy `aip handoff`.
- [ ] **AC1.5** — Given đã có `handoff.md` trẻ hơn `handoffMaxAgeHours` (do người dùng hoặc model viết) When hook chạy Then file đó không bị ghi đè (byte giữ nguyên).
- [ ] **AC1.6** — Given `handoffAuto: false` trong `.claude/aip-gate.json`, hoặc `AIP_STOP_GATE=off`, hoặc `stop_hook_active: true`, hoặc transcript hỏng/không đọc được, hoặc thư mục ghi lỗi When hook chạy Then không in gì, không tạo file, exit 0.
- [ ] **AC1.7** — Given transcript 5 MB When hook đo context Then chỉ đọc không quá 512 KiB cuối của file (test theo số byte đọc, không theo thời gian).
- [ ] **AC1.8** — Given bản nháp do hook hoặc `aip handoff` sinh When kiểm Then dài ≤ 3.000 ký tự, và không chứa chữ nào lấy từ nội dung transcript (test: chuỗi mồi nằm trong tin nhắn người dùng của transcript không xuất hiện trong bản nháp).
- [ ] **AC1.9** — Given `aip handoff [--request <slug>] [--print] [--force]` When chạy với một request có ledger dở Then ghi cùng nội dung bản nháp của AC1.1 vào cùng đường dẫn, exit 0; `handoff.md` đã có và không `--force` thì exit 1 không ghi đè; `--print` chỉ in stdout, không ghi; không có request nào dở thì in bản nháp ra stdout kèm cảnh báo, exit 0; cờ lạ hoặc `-g` thì exit 2.
- [ ] **AC1.10** — Given bản nháp ở `.aip/runs/<request>/handoff.md` When `session-start` chạy với `source: startup` Then bản nháp được nạp vào `additionalContext` (vòng đi đủ: bản sinh ra được bộ nạp hiện có chấp nhận).
- [ ] **AC1.11** — Given `aip statusline` với `used_percentage` ≥ ngưỡng mềm When render Then dòng trạng thái có chữ `aip handoff`; dưới ngưỡng thì dòng giữ nguyên như trước.

- [ ] **AC1.12** — Given một lượt chạy dài không có sự kiện `Stop` (nhiều lời gọi công cụ liên tiếp) mà context vượt `handoffAutoTokens` When hook `PostToolUse` chạy Then ghi bản nháp và in `systemMessage` đúng như AC1.1 (cùng module, cùng điều kiện, cùng dấu một lần mỗi phiên); hook đọc transcript không quá một lần mỗi 30 giây mỗi phiên (test theo số lần đọc với đồng hồ tiêm); ngoài ngưỡng và trong khoảng 30 giây thì không đọc transcript và không in gì; mọi lỗi → không in, exit 0; không bao giờ `decision: block`.

**Hạng mục 2 — cắt chữ nạp sẵn**

- [ ] **AC2.1** — Given `CLAUDE.md` của repo When đo bằng code point Then ≤ 8.000 ký tự (nền 24.078); còn đủ các mục `What this is`, `Commands`, `Conventions`, `Workflow defaults` và một dòng trỏ `docs/architecture.md`.
- [ ] **AC2.2** — Given mục `## Architecture` cũ của `CLAUDE.md` When so với `docs/architecture.md` Then mọi dòng không trống của mục cũ có mặt nguyên văn trong file mới (không mất nội dung, chỉ đổi chỗ).
- [ ] **AC2.3** — Given 55 skill xuất bản When cộng độ dài `description` Then tổng ≤ 18.500 ký tự (nền 21.967); mỗi mô tả ≤ 1024 ký tự và còn cụm `Không dùng khi … → <id>` ở mọi skill đang có nó.
  `calc: 21967 - 3467 = 18500`
- [ ] **AC2.4** — Given `node scripts/routing-score.mjs --lock` sau khi rút mô tả When chạy Then exit 0, positive ≥ 83%, negative ≥ 95%, và `test/routing/rank1.lock.json` không đổi một byte. Nếu không giữ được thì dừng, báo người dùng, không nới khoá.
- [ ] **AC2.5** — Given quyết định G1 giữ phần Testing/Comments When so `core/agents/AGENTS.template.md` và `AGENTS.md` với bản ở `master` Then chỉ khác nhau ở mục `### Model and session routing` (hạng mục 7); mọi mục khác không đổi một byte.

**Hạng mục 3 — chia nhỏ thân skill**

- [ ] **AC3.1** — Given `SKILL.md` đã build của `workflow-feature`, `workflow-bugfix`, `workflow-performance`, `workflow-security-review`, `workflow-orchestrator`, `plan-execution`, `artifact-templates`, `brainstorming` When đo bằng code point Then mỗi file ≤ 12.000 ký tự (nền 14.320–17.056; `git-workflow` 11.467 đã đạt, không phải sửa).
- [ ] **AC3.2** — Given mỗi đoạn chuyển khỏi `SKILL.md` When kiểm Then đoạn nằm trong một file `references/*.md` của cùng skill và `SKILL.md` trỏ tới file đó kèm điều kiện đọc ("đọc khi …"/"ở bước …"); contract `81-references` và mọi contract/pin hiện có vẫn xanh (đổi pin nào thì đã ghi vào bảng pin trước).
- [ ] **AC3.3** — Given contract mới `test/contract/71-skill-size.contract.mjs` và khoá `test/skill-size.lock.json` When chạy Then mỗi `SKILL.md` đã build ≤ 12.000 ký tự, trừ các file trong khoá (mỗi file có trần bằng cỡ hiện tại, chỉ được giảm); một `SKILL.md` mới 12.001 ký tự không có trong khoá làm contract đỏ, và một file trong khoá vượt trần của nó cũng đỏ (hai ca âm trong test). Khoá chỉ hạ khi chạy `node scripts/skill-size.mjs --lock`, không bao giờ tăng.
- [ ] **AC3.4** — Given `plan-execution/references/task-loop.md` When chia theo bước Then mỗi file kết quả ≤ 24.000 ký tự (nền 42.156); mọi tiêu đề `##`/`###` của file cũ còn đúng một lần ở các file mới; mọi liên kết `task-loop.md` trong skill, workflow và agent còn trỏ tới file có đoạn đó (contract `81-references` xanh).

**Hạng mục 4 — guard `model` cho công cụ `Agent`**

- [ ] **AC4.1** — Given `PreToolUse` của công cụ `Agent` (hoặc `Task`), `subagent_type` là `general-purpose` hoặc vắng, không có `model`, mode `guarded` hoặc `confined`, lần đầu của (phiên, `subagent_type`) When hook chạy Then in `permissionDecision: deny` kèm lý do nêu cần truyền `model` (haiku việc máy móc, sonnet việc logic, opus khi cần), dặn session gọi lại ngay công cụ `Agent` với `model` mà không hỏi người dùng, nêu cách tắt (`agentModelGuard`) và nói nếu công cụ báo lỗi khi có `model` thì gọi lại không truyền để được qua; không có `permissionDecision: ask` ở mode nào; exit 0.
- [ ] **AC4.2** — Given AC4.1 đã deny trong phiên P When cùng `subagent_type` gọi lại không `model` trong phiên P Then hook không in gì (đường thoát khi công cụ báo 404 với `model`); `subagent_type` khác vẫn bị chặn lần đầu của nó.
- [ ] **AC4.3** — Given lời gọi có `model` không rỗng, hoặc `subagent_type` là agent có frontmatter `model` (vd `backend:backend-fixer`) When hook chạy Then không in gì.
- [ ] **AC4.4** — Given mode `open` (hiệu lực theo `permission_mode: bypassPermissions` và file không bị git theo dõi), hoặc `agentModelGuard: "off"` When hook chạy Then không in gì. `agentModelGuard: "deny"` thì lần nào bỏ trống `model` cũng deny (không có đường thoát). Giá trị hợp lệ chỉ `once` (mặc định), `deny`, `off`; giá trị khác coi như `once`.
- [ ] **AC4.5** — Given stdin không phải JSON, hoặc lỗi nội bộ khi kiểm When hook chạy Then không in gì, exit 0 (fail-open); hook chỉ ghi dấu phiên vào `os.tmpdir()` (cờ `wx`, không theo symlink), không ghi vào cây làm việc.
- [ ] **AC4.6** — Given `core/hooks/hooks.json` When kiểm Then có mục `PreToolUse` matcher `Agent|Task` chạy `guard-agent.mjs`, bản build `plugins/core/hooks/` có file đó, và contract hook hiện có (`90-hooks`) liệt kê nó.

**Hạng mục 5 — công cụ đo**

- [ ] **AC5.1** — Given `aip stats --usage --json` When chạy Then có `byAgentModel`: mỗi phần tử `{agent, model, turns, input, cacheRead, cacheCreate, output}` (phiên chính có `agent: null`), và tổng `turns` của mảng bằng `totals.turns`.
- [ ] **AC5.2** — Given `aip stats --usage` (text) When chạy Then có bảng "Agent × model" in tối đa 10 dòng đầu theo token, mỗi dòng một cặp agent/model.
- [ ] **AC5.3** — Given fixture có model `claude-opus-5-5` (cost-state $10) và model `vendor/other-model` (cost-state $5) When chạy `aip stats --usage` Then JSON có `totals.costAnthropicUsd = 10`, `totals.costOtherUsd = 5`, `totals.otherModels` liệt kê model đó; dòng đầu của text nêu tiền Anthropic và tiền model ngoài Anthropic tách riêng, ghi rõ "không rõ giá, không cộng vào tổng", và không in số 15 như tổng tiền. `totals.costUsd` giữ nghĩa cũ (tổng cost-state mọi model).
  `calc: 10 + 5 = 15`
- [ ] **AC5.4** — Given nhiều phiên có lượt chính đầu tiên When chạy `aip stats --usage` Then JSON có `totals.firstTurn = {sessions, median, max}` (token context của lượt chính đầu mỗi phiên) và text có một dòng "Lượt đầu: median … max … (n phiên)".
- [ ] **AC5.5** — Given `node scripts/floor-score.mjs` When chạy hai lần liên tiếp trên cây không đổi Then hai lần in cùng số; in từng thành phần bằng ký tự: baseline (`AGENTS.template.md`), `CLAUDE.md` của repo, template `CLAUDE.md` của `aip init`, skill listing (`- <plugin>:<skill>: <description>` của skill xuất bản), agent listing, đoạn bootstrap `session-start`, và tổng của chúng.
- [ ] **AC5.6** — Given khoá `test/floor/floor.lock.json` và `node scripts/floor-score.mjs --lock` When chạy Then số đo > khoá thì exit 1 không ghi; số đo < khoá thì hạ khoá (ghi file); bằng thì giữ. Có contract trong `npm test` đỏ khi bất kỳ thành phần nào hoặc tổng vượt khoá; test đơn vị cho ba nhánh quyết định.
- [ ] **AC5.7** — Given sau khi hạng mục 2 và 3 xong When chạy `node scripts/floor-score.mjs` Then tổng floor ≤ nền − 18.000 ký tự và khoá đã hạ tới số đó.
  `calc: 24078 - 8000 + 21967 - 18500 = 19545`

**Hạng mục 7 — Sonnet là model mặc định của phiên gốc và phiên thực thi**

- [ ] **AC7.1** — Given bảng tầng ở `core/agents/AGENTS.template.md` và `plan-execution/references/model-routing.md` When đọc hàng "Root orchestration session" Then model mặc định là `sonnet`, cột "Step up when" nêu thiết kế, review toàn nhánh, review bảo mật, debug khó → phiên `opus` mở mới; hai bảng cùng tập (tầng, model) (contract `37-model-facts` xanh); `AGENTS.md` bằng template từng byte.
- [ ] **AC7.2** — Given baseline sau khi sửa When đo bằng code point Then ≤ 11.500 ký tự và ≤ 165 dòng, tổ hợp với mỗi template `CLAUDE.md` ≤ 13.500 ký tự và ≤ 200 dòng (trần hiện có của `30-templates`, không nới); nếu hàng mới làm vượt thì cắt chữ khác trong chính mục `Model and session routing`.
- [ ] **AC7.3** — Given hook `SessionStart` với `source: "startup"` và `model` chứa `opus` When chạy Then `additionalContext` có một dòng ≤ 220 ký tự nêu phiên đang chạy Opus, việc điều phối/thực thi nên dùng Sonnet và đổi model chỉ ở phiên mới (đổi giữa phiên làm mất cache); không đổi gì khi `model` vắng, là sonnet/haiku, `source` là `resume`/`fork`/`compact`/`clear`, hoặc `modelHint: false`; dòng này nằm trong ngân sách 9.000 ký tự chung và không làm hook vượt trần đó; hook không bao giờ chặn.
- [ ] **AC7.4** — Given project mới When `aip init --full` thành công Then `.claude/settings.json` có `"model": "sonnet"` và phần còn lại bằng đúng đầu ra `buildClaudePermissions` (test so sâu sau khi bỏ khoá `model`); `.claude/settings.json` đã có thì giữ nguyên và không thêm khoá nào như hiện tại. Hiệu lực thật của khoá này trong app là [Unverified], không được tuyên bố trong tài liệu.
- [ ] **AC7.5** — Given `aip stats --usage --json` sau khi merge When so phần lượt Opus của phiên chính (`byAgentModel`, `agent: null`, model Opus) với số nền Opus 2.016/2.185 lượt (92%) Then báo cáo cuối ghi số mới nếu đã có phiên sau merge, hoặc ghi rõ chưa đo được; không tuyên bố tiết kiệm khi chưa có số.

**Tổng**

- [ ] **AC6.1** — Given nhánh hoàn tất When chạy `npm test` Then chỉ còn đúng ca đỏ có sẵn ở nền (`P4e AC1.3`, do `.claude/aip-gate.json` cục bộ ở checkout chính) hoặc không còn ca đỏ nào; mọi suite sau `validate` chạy riêng đều exit 0 và không có ca đỏ mới. Báo rõ ca đỏ nào còn.
- [ ] **AC6.2** — Given mọi plugin có nội dung chiếu đổi When chạy `node cli/lib/versions.mjs --lock` rồi `node test/validate.mjs --only versions` Then exit 0, mỗi manifest bị đổi được bump đúng một lần (một commit riêng ở task cuối).
- [ ] **AC6.3** — Given tài liệu When kiểm Then `docs/aip-gate.md` và `docs/aip-gate_VI.md` có khoá `handoffAuto`, `handoffAutoTokens`, `agentModelGuard`; `aip --help`, `README.md`, `README_VI.md` và `CHANGELOG.md` nêu `aip handoff`; `CLAUDE.md` mục lệnh nêu `scripts/floor-score.mjs`.
- [ ] **AC6.4** — Given báo cáo cuối When đọc Then có bảng số đo trước/sau cho từng hạng mục (ký tự nạp sẵn, `aip stats`, routing, kích cỡ `SKILL.md`), kèm lệnh đo; con số suy ra token ghi `[Inference]`.

## Không đổi

- Khoá `test/routing/rank1.lock.json` (positive 83, negative 95).
- `core/agents/AGENTS.template.md` và `AGENTS.md`, trừ hàng "Root orchestration session" của bảng tầng model (AC2.5, AC7.1).
- `guard-bash.mjs`, `guard-files.mjs`, `core/permissions/policy.json` và mọi file `perm-standard` đang sửa, ngoài chỗ giao nhau đã nêu ở `design.md`.
