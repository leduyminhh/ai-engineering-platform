# Part 06 — release: tài liệu, spec sống, version, khoá và báo cáo

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** Gom phần phát hành của request: README, CHANGELOG, `CLAUDE.md` mục lệnh, spec sống, bump version và `versions --lock`, hạ khoá floor và skill-size, báo cáo số đo trước/sau, full suite.
**Architecture:** Chạy sau cả năm part; không đổi hành vi, chỉ tài liệu, version, khoá và số đo.
**Tech Stack:** Markdown, Node.js ESM; `node cli/lib/versions.mjs --lock`, `node scripts/floor-score.mjs --lock`, `node scripts/skill-size.mjs --lock`, `npm test`.
**Spec:** ../../design.md
**Kiểm thử:** TDD
**Requirement:** ../../requirement.md

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `README.md`, `README_VI.md` | Nêu `aip handoff`, bảng agent × model của `aip stats`, khuyến nghị `/autocompact` | Task 1 |
| `CLAUDE.md` | Mục lệnh nêu `scripts/floor-score.mjs` và `scripts/skill-size.mjs` | Task 1 |
| `cli/index.mjs` | Sửa một câu help của `stats --usage` cho khớp bảng agent × model (một dòng) | Task 1 |
| `CHANGELOG.md` | Mục Unreleased cho sáu hạng mục | Task 1 |
| `docs/specs/hooks-gates/spec.md`, `docs/specs/cli-wizard/spec.md`, `docs/specs/skill-quality/spec.md`, `docs/specs/baseline/spec.md` | Gộp spec sống: R30, R31, R13, R14, đổi R1, R11, R12, đổi R7 và dòng Lịch sử | Task 2 |
| `core/.manifest.json`, `plugins/*/.manifest.json`, manifest của `workflows`, `plugins/_versions.lock.json` | Bump đúng một lần cho mỗi manifest đã đổi nội dung | Task 3 |
| `test/floor/floor.lock.json`, `test/skill-size.lock.json` | Hạ khoá lần cuối | Task 3 |
| `docs/requests/2026-12-17-token-diet/report.md` | Bảng số đo trước/sau, kết quả full suite | Task 4 |

## Global Constraints
- Chỉ part này sửa `.manifest.json`, `plugins/_versions.lock.json`, `CHANGELOG.md`, `docs/specs/**`; mỗi manifest bị đổi bump đúng một lần, một commit riêng.
- Mọi khoá chỉ hạ: `test/routing/rank1.lock.json` không đổi một byte; `floor.lock.json` và `skill-size.lock.json` chỉ có số giảm.
- Số R của spec chọn lại theo `docs/specs/*/spec.md` hiện hành trên nhánh sau khi gộp `master` (phiên `perm-standard` cũng thêm vào `cli-wizard` và `hooks-gates`); chạy `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-17-token-diet --base master` không còn W10–W14.
- Báo cáo: mọi số có lệnh đo; số suy ra token gắn `[Inference]`; không tuyên bố giảm chi phí thật khi chưa có số `aip stats --usage` của phiên sau merge (ghi "chưa đo được").
- `npm test`: chỉ được còn ca đỏ có sẵn `P4e AC1.3`; các suite sau `validate` chạy riêng, đều exit 0.
- Commit qua `core:git-workflow`, không `Co-Authored-By`, không push.

## Review Focus
- Bump thiếu hoặc thừa manifest: phủ bởi `node cli/lib/versions.mjs` (từ chối khi nội dung đổi mà version chưa đổi) và `node test/validate.mjs --only 60-versions` ở Task 3.
- Số R trùng với phiên `perm-standard`: phủ bởi `check-request.mjs --base master` ở Task 2.
- Báo cáo nêu số không có lệnh đo: phủ bởi bảng `số → lệnh` ở Task 4 (reviewer chạy lại hai lệnh bất kỳ).

### Task 1: README, CHANGELOG và CLAUDE.md
**Kind:** DOCS
**TDD:** không — tài liệu
**Phủ AC:** AC6.3
**Ước lượng:** 25'
**Files:**
- Modify: `README.md`, `README_VI.md`, `CLAUDE.md`, `CHANGELOG.md`, `cli/index.mjs`
- Test: `test/contract/40-conventions.contract.mjs`, `test/content/31-workflow-self-sufficient.pin.mjs`, `test/args.test.mjs`

**Interfaces:**
- Consumes: lệnh `aip handoff` (part 01), bảng của `aip stats` (part 04), `scripts/floor-score.mjs` (part 04), `scripts/skill-size.mjs` (part 03)
- Produces: mục `aip handoff` trong README, một dòng mỗi script trong `CLAUDE.md` mục Commands, mục Unreleased trong `CHANGELOG.md`

- [ ] **Step 1:** Thêm `aip handoff [--request <slug>] [--print] [--force]` và hook ghi nháp handoff vào README hai thứ tiếng (cạnh mục `statusline`/`stats`), kèm khuyến nghị `/autocompact` 250K–300K cho phiên không có ledger và lưu ý cài đặt theo từng model [Inference]; thêm hai dòng lệnh script vào `CLAUDE.md` mục Commands (giữ `CLAUDE.md` ≤ 8.000 ký tự: đo lại).
- [ ] **Step 2:** `CHANGELOG.md` mục `[Unreleased]` → `### Added`/`### Changed`: một đoạn mỗi hạng mục (handoff tự động, mô tả skill gọn, thân skill chia reference và trần `SKILL.md`, guard `Agent`, bảng agent × model và floor, Sonnet mặc định), nêu số trước/sau lấy từ `report.md` (Task 4 điền số; step này viết khung với `<số>` rồi Task 4 thay).
- [ ] **Step 3:** Sửa câu help của `stats --usage` trong `cli/index.mjs` (câu "bảng chỉ có tỷ lệ subagent, tách theo từng agent nằm ở --json") cho khớp bảng agent × model của part 04; giữ diff một dòng vì phiên `perm-standard` cũng sửa file này; `node cli/index.mjs --help` còn mô tả `--usage`.
- [ ] **Step 4:** Đối chiếu khẳng định với code: bảng `khẳng định → file:line → khớp|lệch` cho cờ, tên khoá, tên script, ngưỡng mặc định; dòng `lệch` thì sửa hoặc gắn `[Unverified]`.
- [ ] **Step 5:** `node test/args.test.mjs`, `node test/validate.mjs --only 40-conventions`, `--only 31-workflow-self-sufficient` xanh; đo `CLAUDE.md` ≤ 8.000; commit `docs: document handoff, floor and skill size tools` qua `core:git-workflow`.

### Task 2: gộp spec sống
**Kind:** DOCS
**TDD:** không — tài liệu
**Phủ AC:** AC6.3
**Ước lượng:** 30'
**Files:**
- Modify: `docs/specs/hooks-gates/spec.md`, `docs/specs/cli-wizard/spec.md`, `docs/specs/skill-quality/spec.md`, `docs/specs/baseline/spec.md`
- Test: `core/skills/artifact-templates/scripts/check-request.mjs`

**Interfaces:**
- Consumes: mục `## Ảnh hưởng spec` của `design.md`
- Produces: các luật `hooks-gates/R30`, `R31`, `cli-wizard/R13`, `R14` (đổi `R1`), `skill-quality/R11`, `R12`, `baseline/R7` (đổi) cùng dòng Lịch sử; số R có thể khác nếu phiên khác đã dùng

Ngoại lệ trần 5 file: bốn file spec là tài liệu cùng một việc (gộp spec sống), không tách theo chu trình test.

- [ ] **Step 1:** Đọc số R lớn nhất hiện hành của từng spec (`grep -o '<năng-lực>/R[0-9]*'`), chọn số kế tiếp; nếu khác R30/R31/R13/R14/R11/R12 thì sửa mục `## Ảnh hưởng spec` của `design.md` cho khớp trong cùng commit.
- [ ] **Step 2:** Viết từng luật đúng dạng spec hiện có: mô tả hành vi đo được, nguồn trỏ `docs/requests/2026-12-17-token-diet/design.md`, test trỏ file contract mới; thêm dòng vào bảng Lịch sử.
- [ ] **Step 3:** `node core/skills/artifact-templates/scripts/check-request.mjs docs/requests/2026-12-17-token-diet --base master` không còn W10–W14; bảng `khẳng định → file:line → khớp|lệch` cho tên test và đường dẫn trong các luật mới; commit `docs(specs): merge token-diet rules into living specs` qua `core:git-workflow`.

### Task 3: bump version, lock và hạ khoá
**Kind:** TOOLING
**TDD:** không — chạy công cụ có sẵn, kiểm bằng contract 60, 59, 71
**Phủ AC:** AC6.2, AC5.7
**Ước lượng:** 25'
**Files:**
- Modify: `core/.manifest.json`, `plugins/backend/.manifest.json`, `plugins/engineering/.manifest.json`, `plugins/frontend/.manifest.json`, `plugins/ops/.manifest.json`, `plugins/data/.manifest.json`, `plugins/_versions.lock.json`, `test/floor/floor.lock.json`, `test/skill-size.lock.json`
- Test: `test/contract/60-versions.contract.mjs`, `test/contract/59-floor.contract.mjs`, `test/contract/71-skill-size.contract.mjs`

**Interfaces:**
- Consumes: `lockDecision` của `scripts/floor-score.mjs` và `scripts/skill-size.mjs`
- Produces: version tăng một lần mỗi manifest đã đổi nội dung; khoá hạ; `plugins/_versions.lock.json` khớp build

Ngoại lệ trần 5 file: bump manifest là một thao tác cơ học trên nhiều file, không tách được (lệnh `versions.mjs` từ chối khi thiếu một manifest); manifest của `workflows` cũng bump nếu `versions.mjs` yêu cầu.

- [ ] **Step 1:** `npm run build`, `node cli/lib/versions.mjs` (liệt kê manifest cần bump); bump đúng các manifest nó nêu (minor cho tính năng mới ở `core`; patch cho plugin chỉ đổi mô tả/thân skill), không bump manifest nào không được nêu.
- [ ] **Step 2:** `npm run build` lại, `node cli/lib/versions.mjs --lock`; kết quả mong đợi: exit 0, `plugins/_versions.lock.json` đổi đúng các id đã bump.
- [ ] **Step 3:** `node scripts/floor-score.mjs --lock` và `node scripts/skill-size.mjs --lock` (chỉ hạ); `node scripts/floor-score.mjs` tổng ≤ nền − 18.000 (nền ghi ở `research/baseline.md`); không đạt thì dừng và báo số thật.
- [ ] **Step 4:** `node test/validate.mjs --only 60-versions`, `--only 59-floor`, `--only 71-skill-size` xanh; commit `chore(release): bump versions and lower floor locks` qua `core:git-workflow` (một commit riêng cho manifest và lock).

### Task 4: báo cáo số đo và full suite
**Kind:** DOCS
**TDD:** không — báo cáo; kiểm bằng lệnh đo
**Phủ AC:** AC6.1, AC6.4, AC7.5, AC5.7
**Ước lượng:** 30'
**Files:**
- Create: `docs/requests/2026-12-17-token-diet/report.md`
- Modify: `CHANGELOG.md`
- Test: `core/skills/artifact-templates/scripts/check-request.mjs`

**Interfaces:**
- Consumes: `docs/requests/2026-12-17-token-diet/research/baseline.md` (part gốc Task 1), mọi script đo
- Produces: `report.md` với bảng `đại lượng → trước → sau → lệnh`; số thật điền vào `CHANGELOG.md`

- [ ] **Step 1:** Chạy đo sau: `node scripts/routing-score.mjs` (phải còn 196/234, 160/168), `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs`, đo `CLAUDE.md`, Σ `description`, `task-loop*.md`; chạy `aip stats --usage` qua thư viện từ checkout chính (chỉ đọc) lấy `byAgentModel`, tiền Anthropic/ngoài Anthropic, `firstTurn`. AC7.5: nêu số lượt Opus của phiên chính nếu đã có phiên sau merge, nếu chưa thì ghi "chưa đo được".
- [ ] **Step 2:** Chạy `npm test`; chỉ còn `P4e AC1.3` đỏ (nêu rõ ca và nguyên nhân: `.claude/aip-gate.json` cục bộ ở checkout chính) hoặc không còn ca đỏ; vì `validate` dừng chuỗi nên chạy riêng từng suite sau đó (`install`, `wizard`, `managed-block`, `init`, `sync`, `pack-guard`, `args`, `transcript-stats`, `transcript-usage`, `mode`, `eval-run`, `eval-baseline`, `structure-tool`, `structure-arch`, `statusline`, `status`, `review`, `route`, `evol`, `aip-evolve`, `rules-audit`, `runtime-signals`, `handoff`) và ghi exit code từng suite.
- [ ] **Step 3:** Viết `report.md` (bảng số đo trước/sau từng hạng mục, lệnh, số suy ra token gắn `[Inference]`, file giao với phiên `perm-standard` để người dùng quyết thứ tự merge: `cli/index.mjs`, `cli/lib/args.mjs`, `cli/lib/init.mjs`, `package.json`, `CHANGELOG.md`, `docs/aip-gate.md`/`_VI`, `docs/specs/cli-wizard/spec.md`, `docs/specs/hooks-gates/spec.md`, version core, `plugins/_versions.lock.json`); thay `<số>` trong `CHANGELOG.md` bằng số thật. Đối chiếu khẳng định với code: bảng `khẳng định → file:line → khớp|lệch` cho mọi số trong `report.md` (chạy lại lệnh đo của hai dòng bất kỳ); dòng `lệch` thì sửa.
- [ ] **Step 4:** `check-request.mjs docs/requests/2026-12-17-token-diet` không còn cảnh báo ngoài W9/W11 đã biết; commit `docs(requests): add token-diet report with before and after numbers` qua `core:git-workflow`.
