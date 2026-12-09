# Baseline sau khi be-placement-gate merge

Đo ngày 2026-12-09 trên nhánh `claude/nostalgic-gould-b1e5ed` (đã gộp master `e7191072`, backend 1.20.3), sau `npm run build`. Mỗi suite chạy một lệnh riêng (`node <file>`); "pass" và "fail" lấy từ dòng tổng của suite, `?` là suite không in số đếm.

| suite | pass | fail | exit |
|---|---|---|---|
| test/validate.mjs --build | 12321 | 1 | 1 |
| test/install.test.mjs | 353 | 0 | 0 |
| test/wizard.test.mjs | 66 | 0 | 0 |
| test/managed-block.test.mjs | ? | ? | 0 |
| test/init.test.mjs | ? | ? | 0 |
| test/pack-guard.test.mjs | ? | ? | 0 |
| test/args.test.mjs | 36 | ? | 0 |
| test/transcript-stats.test.mjs | 10 | ? | 0 |
| test/transcript-usage.test.mjs | 95 | ? | 0 |
| test/mode.test.mjs | ? | ? | 0 |
| test/eval-run.test.mjs | ? | ? | 0 |
| test/eval-baseline.test.mjs | ? | ? | 0 |
| test/structure-tool.test.mjs | 174 | ? | 0 |
| test/statusline.test.mjs | ? | ? | 0 |
| test/status.test.mjs | ? | ? | 0 |
| test/review.test.mjs | ? | ? | 0 |
| test/route.test.mjs | 68 | ? | 0 |
| test/evol.test.mjs | 140 | 0 | 0 |
| test/aip-evolve.test.mjs | 76 | ? | 0 |
| test/rules-audit.test.mjs | ? | ? | 0 |
| test/runtime-signals.test.mjs | 116 | 0 | 0 |

Ca đỏ duy nhất: `P4e AC1.3: Grep glob bí mật phụ thuộc full hiệu lực` (do `.claude/aip-gate.json` cục bộ), đã có từ trước request này.

Số dòng đã đọc lại sau merge (đã sửa trong `design.md`): `ARD.md:187-188` (common-web/common-core), `ARD.md:205` (ghi chú Feign), `backend-init/SKILL.md:14-16,58-65,77,82`, `structure-tool.mjs:10`.
