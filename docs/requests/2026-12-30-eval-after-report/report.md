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

## Eval thật

Chưa có số eval. Lượt chạy thử ngày 2026-12-30 dừng vì lỗi đăng nhập:

```
node scripts/eval-run.mjs --plugin core --case aip-status-blocked-text --scaffold --runs 3 --model claude-sonnet-5-5 --max-cost-usd 1
```

- Claude Code 2.1.358 (mốc đo bằng 2.1.333), exit 2, `costUsd` 0, `partialReason` `auth_failed`.
- Lượt của agent: `Not logged in · Please run /login`. Grader `llm`: `Invalid API key · Fix external API key`.
- Trace ghi model `claude-sonnet-5-5` ở dòng khởi tạo. Chưa có message nào của agent do model trả, nên AC3.3 chưa kiểm được.

Chạy lại cùng ngày ở terminal của người dùng:

| Lượt | Cách gọi | Kết quả | `costUsd` |
|---|---|---|---|
| 1 | công cụ Bash của phiên | agent và grader `llm` đều lỗi xác thực | 0 |
| 2 | PowerShell | `scaffold.sh` không chạy (exit 127): `bash` trên PATH làm mất dấu `\` trong đường dẫn Windows. [Inference] đó là `bash` của WSL | 0 |
| 3 | `& 'C:\Program Files\Git\bin\bash.exe' -lc '…'` | grader `llm` chạy được, agent vẫn `Not logged in` | 0,138 |

Tổng chi phí eval tới giờ: 0,138 USD. Cùng lỗi `Not logged in` đã gặp ở `docs/requests/2026-12-22-branch-finish-superpowers-followups/research/opening-baseline.md`.

## Trạng thái AC của lộ trình

| AC | Trạng thái | Bằng chứng |
|---|---|---|
| AC2.2 (routing ≥ 90% / ≥ 95%) | đạt | 233/258 và 178/187; `test/routing/rank1.lock.json` ngưỡng positive 90, negative 95 |
| AC2.3 (floor ≤ 48.000) | đạt | `floor-score`: 45.270 |
| AC2.5 (cỡ skill) | đạt | 6 file vượt 12.000 đều có ngoại lệ, không ngoại lệ nào tăng |
| AC5.1 (`compare` thoát 0) | chưa kiểm được | chưa chạy eval |
| AC5.2 (tổng ≤ 50 USD) | chưa kiểm được | chưa chạy eval |
| AC5.3 (báo cáo đủ chênh lệch) | chưa kiểm được | phần eval chưa có |
| AC5.4 (chỉ đo tĩnh khi CLI không đăng nhập được) | chưa kiểm được | chưa chạy eval |
