# Báo cáo: agent khai effort tường minh (P2)

- Ngày: 2026-12-23
- Request: [requirement.md](requirement.md), [design.md](design.md)
- Quyết định: [ADR-0013](../../decisions/0013-explicit-agent-effort.md)
- Số đo gốc: [experiment/results.json](experiment/results.json)

## Kết quả

Validator không còn ép `effort: high` cho agent `sonnet`. Mỗi agent khai một mức hợp lệ, và mức đó chỉ hạ khi có số đo. Thí nghiệm 18 lượt trên ba agent backend cho thấy `medium` đạt ngưỡng ở cả ba. Ba agent đổi sang `medium`: `backend-reviewer`, `backend-test-writer`, `backend-implementer`. 13 agent sonnet còn lại giữ `high`.

Điểm gần như luôn đạt tối đa, và cỡ mẫu chỉ ba lượt mỗi mức. Kết luận chỉ áp cho fixture này.

## Số đo 18 lượt

Token là `subagent_tokens` của kết quả gọi agent, chép nguyên từ `results.json`. Thời gian là `durationMs`. Với reviewer, `extraCorrect` là finding đúng ngoài bộ gài, `wrong` là finding sai.

Điểm tối đa: reviewer 6, test-writer 6, implementer 8.

| Agent | Mức | Lượt | Điểm | Token | Thời gian (ms) | extraCorrect | wrong |
|---|---|---|---|---|---|---|---|
| backend-reviewer | medium | 1 | 6 | 53398 | 57977 | 6 | 0 |
| backend-reviewer | medium | 2 | 6 | 53757 | 58081 | 6 | 0 |
| backend-reviewer | medium | 3 | 6 | 55214 | 47708 | 6 | 0 |
| backend-reviewer | high | 1 | 6 | 55882 | 72283 | 4 | 0 |
| backend-reviewer | high | 2 | 6 | 55800 | 71536 | 4 | 0 |
| backend-reviewer | high | 3 | 6 | 55178 | 45170 | 3 | 0 |
| backend-test-writer | medium | 1 | 6 | 50899 | 99651 | | |
| backend-test-writer | medium | 2 | 6 | 50707 | 83945 | | |
| backend-test-writer | medium | 3 | 6 | 50650 | 37797 | | |
| backend-test-writer | high | 1 | 6 | 53426 | 107586 | | |
| backend-test-writer | high | 2 | 6 | 54410 | 99101 | | |
| backend-test-writer | high | 3 | 0 | 55427 | 58911 | | |
| backend-implementer | medium | 1 | 8 | 53897 | 95543 | | |
| backend-implementer | medium | 2 | 8 | 53930 | 80970 | | |
| backend-implementer | medium | 3 | 8 | 53992 | 41851 | | |
| backend-implementer | high | 1 | 8 | 53429 | 90166 | | |
| backend-implementer | high | 2 | 8 | 57159 | 114829 | | |
| backend-implementer | high | 3 | 8 | 56029 | 65484 | | |

Lượt test-writer high thứ ba (điểm 0): agent viết thêm một test đòi từ chối cân nặng `NaN`. Mã gốc không chặn `NaN` nên test đó đỏ, và agent báo rõ là đỏ. Quy tắc đặt trước chấm lượt có test đỏ trên mã gốc là 0. Bỏ riêng ca này thì lượt đạt 6/6.

Đây không phải bằng chứng rằng `high` viết test kém hơn. Kết luận không đổi ở cả hai cách tính.

## Ngưỡng từng agent

Ngưỡng: trung bình điểm và điểm thấp nhất của `medium` không thấp hơn `high`, và trung bình token của `medium` thấp hơn.

| Agent | TB điểm (medium / high) | Điểm thấp nhất (medium / high) | TB token (medium / high) | Chênh token | Kết luận |
|---|---|---|---|---|---|
| backend-reviewer | 6 / 6 | 6 / 6 | 54123 / 55620 | -2,69% | Đạt, đổi sang `medium` |
| backend-test-writer | 6 / 4 | 6 / 0 | 50752 / 54421 | -6,74% | Đạt, đổi sang `medium` |
| backend-implementer | 8 / 8 | 8 / 8 | 53940 / 55539 | -2,88% | Đạt, đổi sang `medium` |

Ở test-writer, TB điểm `high` là 4 và điểm thấp nhất là 0 vì lượt đỏ nói trên. Bỏ ca đó, `high` là 6 và thấp nhất 6, và `medium` vẫn đạt ngưỡng.

## Cách đo

- `effort` đặt bằng tham số lúc gọi Agent ở cả hai nhánh, để hai nhánh đi cùng một đường. Frontmatter không dùng trong thí nghiệm.
- Cùng prompt, cùng fixture. Hai lượt của một cặp chạy song song. Ba agent của cùng một cặp cũng chạy song song.
- Token lấy từ `subagent_tokens` của kết quả gọi.
- Reviewer chấm mù bằng một subagent `sonnet` riêng. Người chấm nhận đáp án và các file đã bỏ nhãn nhánh. Mười hai lượt test-writer và implementer chấm bằng `score.mjs`.

## Thay đổi frontmatter và bump

- `backend-reviewer`, `backend-test-writer`, `backend-implementer`: `effort: high` đổi thành `effort: medium`.
- Kiểm lại bằng grep: ba agent trên là `medium`. 13 agent `sonnet` còn lại là `high`, tổng 16 agent `sonnet`. Agent `haiku` không đổi.
- Bump: `core` 1.61.0 lên 1.61.1 (vì `model-routing.md`); `backend` 1.22.5 lên 1.23.0.
- Pin `test/content/31-workflow-self-sufficient.pin.mjs` đổi theo `backend-reviewer` (theo design).

## AC và bằng chứng

| AC | Bằng chứng | Trạng thái |
|---|---|---|
| AC1.1 | `cli/lib/conventions.mjs` (`checkAgentModel`); ca tham số hoá trong `test/contract/40-conventions.contract.mjs` | Đạt theo `--only conventions` (bên dưới) |
| AC1.2 | `node test/validate.mjs --only conventions` 553 pass, 0 fail; `--only model-session-routing` 7 pass | Đạt theo lệnh |
| AC2.1 | [ADR-0013](../../decisions/0013-explicit-agent-effort.md) có Trạng thái, Bối cảnh, Phương án, Quyết định, Hệ quả và dẫn `results.json`. [ADR-0002](../../decisions/0002-model-and-session-routing.md) dòng 41 có một dòng cập nhật trỏ sang ADR-0013 | Đạt; task review xác nhận diff ADR-0002 chỉ thêm một dòng |
| AC3.1 | `core/skills/plan-execution/references/model-routing.md` dòng 30–33: khai `effort` tường minh, `high` cho agent chưa đo, dẫn ADR-0013; `node test/validate.mjs --only model-facts` 15 pass | Đạt theo lệnh |
| AC3.2 | `docs/specs/projection/spec.md`: R2 ghi agent `sonnet` phải khai `effort` hợp lệ, Nguồn và Lịch sử có request này | Đạt; task review đối chiếu R2 với `checkAgentModel` |
| AC4.1 | Hai mục "Số đo 18 lượt" và "Ngưỡng" của file này, khớp `results.json` | Đạt; đã đối chiếu từng số |
| AC4.2 | Grep frontmatter `plugins/*/agents/*.md`: ba agent `medium`, còn lại `high` | Đạt |
| AC5.1 | `node cli/lib/versions.mjs` báo "versions lock khớp build" (ghi nhận từ lượt chạy trước); `node scripts/floor-score.mjs --json` total 45547, sáu thành phần khớp `test/floor/floor.lock.json` của `f17c14da` (kiểm lại lượt này) | Chưa đủ: `npm test` chưa chạy, để dành cho bước kết thúc nhánh |

Lệnh đã chạy, ghi nhận từ lượt chạy trước (không chạy lại khi viết report): `node test/validate.mjs --only conventions` (553 pass, 0 fail), `--only model-session-routing` (7 pass), `--only model-facts` (15 pass), `--only workflow-self-sufficient` (339 pass), `node cli/lib/versions.mjs` (khớp build).

## Giới hạn

- Điểm gần như luôn đạt tối đa: 17 trên 18 lượt đạt điểm tối đa, một lượt bị chấm 0. Thí nghiệm này không cho biết hai mức khác nhau ra sao ở việc khó hơn. Cần fixture khó hơn để điểm không chạm trần.
- [Inference] Ba lượt mỗi mức là cỡ mẫu nhỏ. Chênh token từ -2,69% đến -6,74% có thể chỉ là nhiễu.
- [Unverified] Tham số `effort` lúc gọi có đổi mức suy nghĩ thật hay không: không quan sát trực tiếp được.
- [Unverified] `subagent_tokens` có phải tổng token tính phí hay không: chưa kiểm.
- [Unverified] Phiên bản plugin backend mà agent thí nghiệm chạy là bản đã cài trên máy, không phải mã của nhánh. Hook chặn đọc nên chưa đối chiếu được.
- Fixture nhỏ, chỉ Java, không đại diện cho dự án thật.

## Merge và rút lui

Nhánh P8 (`feature/refusal-notes`) đụng `plugins/_versions.lock.json`. Nhánh nào merge sau thì bump lại từ số của master, rồi chạy:

```bash
npm run build
node cli/lib/versions.mjs --lock
```

Rút lui: đổi dòng `effort` của ba agent về `high`, sửa pin 31 về `^effort: high$` cho `backend-reviewer`, và bump `backend`.
