# Báo cáo: giảm token cho chính aip

- Ngày: 2026-12-17
- Request: [design.md](design.md), [requirement.md](requirement.md)
- Đo trên nhánh `worktree-token-diet-p06` (part 06, sau khi nhánh tích hợp đã gộp `master`). Ký tự đếm theo code point, xuống dòng chuẩn LF.
- Số nền lấy từ [research/baseline.md](research/baseline.md) và bảng "Số đo nền" của `design.md`.
- Quy ước nhãn: số suy ra token gắn `[Inference]`; số chưa kiểm gắn `[Unverified]`.

## 1. Bảng số đo trước và sau

| Đại lượng | Trước | Sau | Lệnh đo |
|---|---|---|---|
| Floor tĩnh, tổng (AC5.7: ≤ nền − 18.000 = 50.242) | 68.242 | **46.350** (−21.892) | `node scripts/floor-score.mjs` |
| Baseline `AGENTS.md` | 11.456 | 11.436 | `node scripts/floor-score.mjs` |
| `CLAUDE.md` repo (AC2.1: ≤ 8.000) | 24.078 | **5.743** | `node scripts/floor-score.mjs` |
| Template `CLAUDE.md` của `aip init` | 3.173 | 3.173 | `node scripts/floor-score.mjs` |
| Skill listing (55 skill xuất bản) | 23.789 | 20.252 | `node scripts/floor-score.mjs` |
| Agent listing | 4.578 | 4.578 | `node scripts/floor-score.mjs` |
| Bootstrap `session-start` | 1.168 | 1.168 | `node scripts/floor-score.mjs` |
| Σ `description` 55 skill xuất bản (AC2.3: ≤ 18.500) | 21.967 | **18.430** | `node <scratchpad>/desc.mjs` gọi `descriptionBudget` của `test/contract/72-description-budget.contract.mjs` (cùng tập id với `offeredCatalog`) |
| Routing positive | 196/234 (83%) | 196/234 (83%) | `node scripts/routing-score.mjs` |
| Routing negative | 160/168 (95%) | 160/168 (95%) | `node scripts/routing-score.mjs` |
| `test/routing/rank1.lock.json` | 83 / 95 | không đổi | `git diff master -- test/routing/rank1.lock.json` (0 dòng) |
| `SKILL.md` đã build > 12.000 ký tự (AC3.3) | 18 trong 61 file | **9** (đều nằm trong `test/skill-size.lock.json`) | `node scripts/skill-size.mjs` |
| 8 skill đích (AC3.1: ≤ 12.000) | 14.320–17.056 | 11.028–11.990 | `node scripts/skill-size.mjs` và đo `build/claude/plugins/*/skills/*/SKILL.md` |
| `task-loop.md` (AC3.4: mỗi file ≤ 24.000) | 42.156 (một file) | 16.136 + 8.595 + 14.842 + 3.980 (bốn file) | đếm code point `core/skills/plan-execution/references/task-loop*.md` |
| `docs/architecture.md` (nhận nguyên văn mục Architecture) | — | 19.580 | đếm code point |

Chữ nạp sẵn giảm 21.892 ký tự, tương đương ≈ 7.500–9.500 token mỗi lượt đầu `[Inference: tỷ lệ 2,3–2,9 ký tự/token]` (`calc: 21892 / 2,9 = 7.549; 21892 / 2,3 = 9.518`). Đây là phép quy đổi từ ký tự, không phải số token đã đo.

Khoá sau cùng: `test/floor/floor.lock.json` tổng 46.350 (nền 68.242); `test/skill-size.lock.json` giữ nguyên số của part 03 (9 file có trần bằng cỡ hiện tại, chỉ giảm); `test/routing/rank1.lock.json` không đổi.

## 2. `aip stats --usage` (hạng mục 5, AC5.1–AC5.4)

Đo bằng thư viện chỉ đọc (`parseSince`, `loadSessionUsage`, `buildUsageReport` của `cli/lib/transcript-usage.mjs`), cwd là checkout chính, cửa sổ 14 ngày tính tới ngày đo (2026-12-17); script đo nằm ở scratchpad, không ghi vào repo.

| Đại lượng | Giá trị | Ghi chú |
|---|---|---|
| Phiên | 19 | cửa sổ 14 ngày trượt, không cùng cửa sổ với số nền (18 phiên từ 2026-12-02) |
| Tiền Anthropic (`totals.costAnthropicUsd`) | $214,98 | nền $202,26 ở cửa sổ khác; không so được như hiệu quả |
| Tiền model ngoài Anthropic (`totals.costOtherUsd`) | $349,81 (4 model: `sypham98/deepseek-v4-pro`, `sypham98/deepseek-v4-pro[1m]`, `thanhnhan9023/deepseek-v4-flash-0731`, `thanhnhan9023/grok-4.6`) | không rõ giá, không cộng vào tổng Anthropic |
| `totals.costUsd` (nghĩa cũ, mọi model) | $564,78 | giữ nghĩa cũ |
| Lượt đầu (`totals.firstTurn`) | median 97.661, max 148.630, 17 phiên | số lượt đầu mới có từ part 04; chưa có số "trước" cùng định nghĩa, brief gốc ghi ≈ 101K bằng cách đo khác |
| Lượt Opus của phiên chính (`byAgentModel`, `agent: null`, `claude-opus-5-5`) | 1.955 / tổng lượt Opus 2.124 (92%) | nền 2.016/2.185 (92%), cửa sổ khác |

**AC7.5: chưa đo được.** Nhánh chưa merge và chưa có phiên nào chạy sau khi hạng mục 7 (Sonnet mặc định cho phiên gốc) có hiệu lực, nên số lượt Opus của phiên chính ở bảng trên vẫn là số trước merge. Không tuyên bố tiết kiệm chi phí thật khi chưa có số `aip stats --usage` của phiên sau merge. Cách đo sau merge: chạy `aip stats --usage --since <ngày merge> --json` và lấy tổng `turns` của `byAgentModel` có `agent: null` và model chứa `opus`, so với 2.016/2.185.

## 3. Kiểm thử (AC6.1)

Chạy ngày 2026-12-17 trong worktree `token-diet-p06` sau `npm run build`, mọi file đã commit (cây sạch trước khi tạo `report.md`). Chuỗi `npm test` dừng ở bước `validate` khi có ca đỏ nên các suite sau chạy riêng.

| Lệnh | Kết quả |
|---|---|
| `node test/validate.mjs --build` | 13.459 pass, **3 fail** (exit khác 0), xem dưới |
| `node test/install.test.mjs`, `wizard`, `managed-block`, `init`, `sync`, `pack-guard`, `args`, `transcript-stats`, `transcript-usage`, `mode`, `permissions`, `eval-run`, `eval-baseline`, `structure-tool`, `structure-arch`, `statusline`, `status`, `review`, `route`, `evol`, `aip-evolve`, `rules-audit`, `runtime-signals`, `handoff` (`node test/<tên>.test.mjs`) | cả 24 suite exit 0 |
| `node test/validate.mjs --only 60-versions`, `--only 59-floor`, `--only 71-skill-size` | 39, 20, 37 pass, 0 fail |
| `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-17-token-diet --base master` | không còn W10–W14 (còn W7 cho AC chưa có test nhắc tên và W25 vì nhánh còn mở) |

Ba ca đỏ của `validate`:

- `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực`: ca đỏ có sẵn ở nền, do `.claude/aip-gate.json` cục bộ ở checkout chính (mode không phải mặc định).
- `hook-copy-alias-brace AC3.4` (hai ca: "lệnh nhiều token brace xử lý dưới 1 giây" 1.268–1.279 ms và "nhiều token brace ngắn xử lý dưới 1 giây" 1.851–1.902 ms): ngưỡng thời gian 1 giây của `test/contract/99-path-permissions.contract.mjs`. Không liên quan token-diet: chạy lại `node test/validate.mjs --only 99-path-permissions` trên bản chép sạch của `master` (`git archive master` ra thư mục tạm) cũng đỏ đúng hai ca này (1.305 ms và 2.021 ms). Đỏ theo tải máy, có từ trước; không sửa ở request này. Ở số đo nền `design.md` ca này xanh một lần (tải máy khác).

AC6.1 theo đúng chữ ("chỉ còn `P4e AC1.3`") chưa đạt trên máy này vì hai ca timing ở trên; mọi suite sau `validate` đều exit 0 và không có ca đỏ mới do thay đổi của request (cả ba ca đều đỏ trên `master`).

## 4. File giao với phiên `perm-standard`

Đã giải quyết khi merge `master` vào nhánh tích hợp (commit `e0a88816`, ledger root ghi `Ruling:` merge master de2fac12): xung đột `CLAUDE.md` và `package.json` giải theo bản token-diet cộng `test/permissions.test.mjs`. Các file còn lại trong danh sách chồng lấn của `design.md` (`cli/index.mjs`, `cli/lib/args.mjs`, `cli/lib/init.mjs`, `CHANGELOG.md`, `docs/aip-gate.md`/`_VI.md`, `docs/specs/cli-wizard/spec.md`, `docs/specs/hooks-gates/spec.md`, version `core`, `plugins/_versions.lock.json`) đã nằm trên nhánh này sau merge; part 06 chọn số R và version từ trạng thái sau merge (hooks-gates R32/R33 thay R30/R31, core 1.50.3 → 1.51.0). Không còn thứ tự merge cần người dùng quyết riêng cho phiên `perm-standard`.

## 5. Hạn chế

- Số token chỉ suy từ ký tự `[Inference]`; chi phí thật chỉ đo được bằng `aip stats --usage` ở các phiên sau merge (chưa có).
- Ngưỡng handoff 250.000 dựa trên mô phỏng 13 phiên của một người dùng `[Inference]` (`design.md`, mục "Nghiên cứu ngưỡng handoff").
- Payload thật của hook `Agent` và trường `model` của `SessionStart` chưa quan sát `[Unverified]`; hiệu lực của `"model": "sonnet"` trong `.claude/settings.json` với app desktop `[Unverified]`.
- Routing positive còn biên 2 prompt, negative không còn biên (160/168 đúng bằng khoá).

## 6. Đối chiếu khẳng định với code

| Khẳng định | file:line | Kết quả |
|---|---|---|
| Tổng floor 46.350, baseline 11.436, `CLAUDE.md` 5.743, skill listing 20.252 | `test/floor/floor.lock.json:3-10` và `node scripts/floor-score.mjs` (chạy lại, cùng số) | khớp |
| Sáu thành phần floor | `scripts/floor-score.mjs:13` (`KEYS`) | khớp |
| Σ `description` ≤ 18.500, mỗi mô tả ≤ 1.024 | `test/contract/72-description-budget.contract.mjs:3-4` | khớp (đo 18.430) |
| Trần `SKILL.md` 12.000 | `scripts/skill-size.mjs:9` (`DEFAULT_MAX`) | khớp |
| Ngưỡng handoff mặc định 250.000, tối thiểu 50.000, đọc ≤ 512 KiB cuối | `core/hooks/scripts/handoff-auto.mjs:10-12` | khớp |
| Bản nháp ≤ 3.000 ký tự | `core/hooks/scripts/handoff-draft.mjs:4` | khớp |
| `PostToolUse` đọc transcript tối đa một lần mỗi 30 giây | `core/hooks/scripts/handoff-auto-post.mjs:10` | khớp |
| Guard `Agent` có matcher `Agent\|Task` | `core/hooks/hooks.json:8` | khớp |
| `aip init --full` ghi `"model": "sonnet"` | `cli/lib/init.mjs:125` | khớp |
| Hàng "Root orchestration session" mặc định `sonnet` | `core/agents/AGENTS.template.md:130`, `AGENTS.md:130` | khớp |
| Bảng Agent × model in tối đa 10 dòng, dòng "Lượt đầu" | `cli/lib/usage-report.mjs:28`, `:30`, `:35` | khớp |
| Routing 196/234 và 160/168; `rank1.lock.json` không đổi | `node scripts/routing-score.mjs`; `git diff master -- test/routing/rank1.lock.json` rỗng | khớp |
| Baseline 11.436 ≤ 11.500 ký tự và 153 ≤ 165 dòng | đếm `AGENTS.md` (11.436 ký tự, 153 dòng) | khớp |
| 8 skill đích ≤ 12.000 | `node scripts/skill-size.mjs` và đo từng `SKILL.md` đã build (cao nhất 11.990) | khớp |
| `task-loop*.md` mỗi file ≤ 24.000 | đếm code point (cao nhất 16.136) | khớp |
