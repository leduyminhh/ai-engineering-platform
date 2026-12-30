# Báo cáo đo sau lộ trình nâng cấp aip (P4)

Ngày đo: 2026-12-30. Trước lộ trình là `9734c0a7` (2026-12-25), sau lộ trình là nhánh `feature/eval-after-report` (nội dung skill không đổi so với `c5024cef`).

## Đo tĩnh

Cây `9734c0a7` được lấy bằng `git archive` vào thư mục tạm ngoài repo rồi `npm run build`. Ở cả hai cây chạy `node scripts/routing-score.mjs`, `node scripts/floor-score.mjs`, `node scripts/skill-size.mjs`.

### Routing (hạng 1 trên description)

| Chỉ số | Trước | Sau |
|---|---|---|
| Positive | 199/239 (83%) | 233/258 (90%) |
| Negative | 165/172 (95%) | 178/187 (95%) |

Mỗi cây chấm bằng fixture của chính nó, nên hai cột khác mẫu số. Lộ trình thêm 19 câu positive và 15 câu negative `calc: 258 - 239 = 19` `calc: 187 - 172 = 15`, không so được từng câu một.

### Floor tĩnh (ký tự nạp sẵn mỗi phiên)

| Phần | Trước | Sau |
|---|---|---|
| baseline | 11.346 | 11.346 |
| claudeMd | 4.854 | 4.854 |
| claudeTemplates | 3.109 | 3.109 |
| skillListing | 20.338 | 20.367 |
| agentListing | 4.578 | 4.426 |
| bootstrap | 1.168 | 1.168 |
| **Tổng** | **45.393** | **45.270** |

Tổng giảm 123 ký tự `calc: 45393 - 45270 = 123`, dưới trần 48.000.

### Cỡ SKILL.md đã build (trần 12.000 ký tự)

Số file vượt trần giảm từ 9 xuống 6.

| Skill có ngoại lệ trước lộ trình | Trước | Sau |
|---|---|---|
| core/principles | 24.134 | 14.076 |
| backend/backend-migrate-vault-consul | 19.674 | 19.663 |
| engineering/engineering-quality-gate | 17.130 | không còn vượt trần |
| engineering/engineering-spec-writing | 16.254 | không còn vượt trần |
| backend/backend-migrate-architecture | 15.560 | 15.550 |
| engineering/engineering-spec-backfill | 13.784 | không còn vượt trần |
| frontend/frontend-code-review | 12.968 | 12.946 |
| backend/backend-llm-integration | 12.825 | 12.825 |
| backend/backend-code-review | 12.760 | 12.748 |

`test/skill-size.lock.json` từ `9734c0a7` tới nay chỉ giảm hoặc bỏ ngoại lệ, không thêm và không tăng mục nào.

## Eval thật: không đo được

Người dùng chốt ngày 2026-12-30: chỉ đo tĩnh. Chưa có số pass nào để so với mốc `evals/baseline/`.

### Các lượt chạy thử

Case `core/aip-status-blocked-text`, `--runs 3 --model claude-sonnet-5-5 --max-cost-usd 1`, Claude Code 2.1.358 (mốc đo bằng 2.1.333):

| Lượt | Cách gọi | Kết quả | `costUsd` |
|---|---|---|---|
| 1 | công cụ Bash của phiên | agent `Not logged in · Please run /login`, grader `llm` `Invalid API key` | 0 |
| 2 | PowerShell ở terminal | `scaffold.sh` không chạy (exit 127): `bash` trên PATH làm mất dấu `\` trong đường dẫn Windows. [Inference] đó là `bash` của WSL | 0 |
| 3 | `& 'C:\Program Files\Git\bin\bash.exe' -lc '…'` ở terminal | grader `llm` chạy được, agent vẫn `Not logged in` | 0,138 |

Tổng chi phí eval: 0,138 USD (lấy `costUsd` in ra của từng lượt; report JSON của lượt sau ghi đè lượt trước).

Trace ghi `claude-sonnet-5-5` ở dòng khởi tạo, nhưng không lượt nào có message do model trả.

[Inference] Lượt chạy con của `claude plugin eval` dùng thư mục cấu hình riêng nên không nhận phiên `/login`. Chưa kiểm được. Lỗi tương tự đã ghi ở `docs/requests/2026-12-22-branch-finish-superpowers-followups/research/opening-baseline.md`.

### Phần chưa đo

| Phần | Lý do |
|---|---|
| Chênh lệch pass trước/sau của 7 plugin trong tập 64 case | eval không đăng nhập được |
| `backend-fix` và `frontend-fix` | như trên |
| Tỉ lệ đạt tuyệt đối của `branch-finish` (3 case) | như trên |
| Tỉ lệ đạt tuyệt đối của `ops-ci-pipeline` (3 case) | như trên; ba case viết trong request này chưa chạy với model lần nào, nên grader của chúng chưa được kiểm |

### Cách đo lại

1. Cho sandbox eval xác thực được. [Unverified] Thử `CLAUDE_CODE_OAUTH_TOKEN` (từ `claude setup-token`) hoặc `ANTHROPIC_API_KEY` trong terminal.
2. Trên Windows, gọi qua Git Bash, không gọi thẳng từ PowerShell. `npm run build` trước.
3. Chạy từng case của [`evals/eval-set.json`](../../../evals/eval-set.json): `node scripts/eval-run.mjs --plugin <id> --case <tên> --scaffold --model claude-sonnet-5-5 --max-cost-usd <usd>`. Cộng dồn `costUsd` của mọi lượt, không vượt 50 USD gồm cả 0,138 đã tiêu. Ước tính 39,87 USD cho 64 case ở `requirement.md` và `design.md` lấy từ `costUsd` của mốc, vốn cộng chi phí bộ chấm hai lần (sửa ở `92367c4a`, mốc chưa ghi lại), nên cao hơn chi phí thật của lần đo mốc.
4. `node scripts/eval-baseline.mjs compare --plugin <id> --cases evals/eval-set.json --from <report>…`.
5. `compare` thoát 2: chép report lượt đầu sang tên khác trước khi chạy lại, vì lượt chạy lại ghi đè `latest-<case>.json`. Chạy lại case được nêu rồi gọi `compare` với đủ `--cases`, `--from` và thêm `--rerun`.
6. Đo skill mới, ngoài tập 64 case: `core` với `branch-finish-held-base`, `git-worktree-dirty-cleanup`, `git-worktree-windows-junction`; `ops` với `ci-pipeline-trigger`, `ci-pipeline-review-readonly`, `ci-pipeline-terraform-review`. Ghi tỉ lệ đạt tuyệt đối.

## Trạng thái AC của lộ trình

| AC | Trạng thái | Bằng chứng |
|---|---|---|
| AC2.2 (routing ≥ 90% / ≥ 95%) | đạt | 233/258 và 178/187; `test/routing/rank1.lock.json` ngưỡng positive 90, negative 95 |
| AC2.3 (floor ≤ 48.000) | đạt | `floor-score`: 45.270 |
| AC2.5 (cỡ skill) | đạt | 6 file vượt 12.000 đều có ngoại lệ, không ngoại lệ nào tăng |
| AC5.1 (`compare` thoát 0) | chưa kiểm được | không lượt eval nào có message của model |
| AC5.2 (tổng chi phí ≤ 50 USD) | đạt | 0,138 USD |
| AC5.3 (chênh lệch eval, tỉ lệ skill mới, đo tĩnh) | chưa kiểm được | có routing, floor, cỡ skill trước/sau; chưa có chênh lệch eval và tỉ lệ đạt của skill mới |
| AC5.4 (không đăng nhập được thì chỉ đo tĩnh) | đạt | sandbox eval báo `Not logged in`; báo cáo chỉ có số đo tĩnh và ghi AC5.1 chưa kiểm được. Phiên `claude` tương tác trên máy vẫn dùng được |

## Trạng thái AC của request này

| AC | Trạng thái | Bằng chứng |
|---|---|---|
| AC1.1–AC1.5 (`compare --cases`) | đạt | `node test/eval-baseline.test.mjs`: 99 OK |
| AC2.1 (đo tĩnh trước/sau) | đạt | các bảng ở mục Đo tĩnh |
| AC3.1 (`compare` 7 plugin) | chưa kiểm được | không chạy được eval |
| AC3.2 (tổng ≤ 50 USD) | đạt | 0,138 USD |
| AC3.3 (đúng model) | chưa kiểm được | mọi lượt có `--max-cost-usd` và `--model`; không có message của model |
| AC3.4 (3 case `ops-ci-pipeline`) | đạt một phần | 3 case và `coverage` thoát 0; chưa có tỉ lệ đạt |
| AC4.1 (nội dung báo cáo) | đạt một phần | phần eval thay bằng lý do không đo được |
| AC4.2 (chỉ đo tĩnh khi eval không chạy được) | đạt | báo cáo này |
