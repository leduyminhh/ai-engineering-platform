# Báo cáo: agent khai effort tường minh (P2)

- Ngày: 2026-12-23
- Request: [requirement.md](requirement.md), [design.md](design.md)
- Quyết định: [ADR-0013](../../decisions/0013-explicit-agent-effort.md)
- Số đo gốc: [experiment/results.json](experiment/results.json)

## Kết quả

Validator không còn ép `effort: high` cho agent `sonnet`; agent phải khai một mức hợp lệ. Cả 16 agent `sonnet` vẫn giữ `high`.

Thí nghiệm 18 lượt cho ba agent backend đạt ngưỡng `medium`, nhưng người dùng chốt chưa hạ mức. Lý do: các lượt đo chạy trên Sonnet 5.5 trong khi `sonnet` nay là 5.6, và điểm chạm trần nên số đo không phân biệt được hai mức.

## Số đo 18 lượt

Token là `subagent_tokens` của kết quả gọi agent. `extraCorrect` là finding đúng ngoài bộ gài, `wrong` là finding sai, "Số test" là số test agent tự viết theo báo cáo surefire.

Điểm tối đa: reviewer 6, test-writer 6, implementer 8.

| Agent | Mức | Lượt | Điểm | Token | Thời gian (ms) | extraCorrect | wrong | Số test |
|---|---|---|---|---|---|---|---|---|
| backend-reviewer | medium | 1 | 6 | 53398 | 57977 | 6 | 0 | |
| backend-reviewer | medium | 2 | 6 | 53757 | 58081 | 6 | 0 | |
| backend-reviewer | medium | 3 | 6 | 55214 | 47708 | 6 | 0 | |
| backend-reviewer | high | 1 | 6 | 55882 | 72283 | 4 | 0 | |
| backend-reviewer | high | 2 | 6 | 55800 | 71536 | 4 | 0 | |
| backend-reviewer | high | 3 | 6 | 55178 | 45170 | 3 | 0 | |
| backend-test-writer | medium | 1 | 6 | 50899 | 99651 | | | 26 |
| backend-test-writer | medium | 2 | 6 | 50707 | 83945 | | | 24 |
| backend-test-writer | medium | 3 | 6 | 50650 | 37797 | | | 24 |
| backend-test-writer | high | 1 | 6 | 53426 | 107586 | | | 27 |
| backend-test-writer | high | 2 | 6 | 54410 | 99101 | | | 38 |
| backend-test-writer | high | 3 | 0 | 55427 | 58911 | | | 38 |
| backend-implementer | medium | 1 | 8 | 53897 | 95543 | | | |
| backend-implementer | medium | 2 | 8 | 53930 | 80970 | | | |
| backend-implementer | medium | 3 | 8 | 53992 | 41851 | | | |
| backend-implementer | high | 1 | 8 | 53429 | 90166 | | | |
| backend-implementer | high | 2 | 8 | 57159 | 114829 | | | |
| backend-implementer | high | 3 | 8 | 56029 | 65484 | | | |

## Ngưỡng từng agent

Ngưỡng: trung bình điểm và điểm thấp nhất của `medium` không thấp hơn `high`, và trung bình token của `medium` thấp hơn.

| Agent | TB điểm (medium / high) | Điểm thấp nhất (medium / high) | TB token (medium / high) | Chênh token | Ngưỡng | Áp dụng |
|---|---|---|---|---|---|---|
| backend-reviewer | 6 / 6 | 6 / 6 | 54123 / 55620 | -2,69% | Đạt | giữ `high` |
| backend-test-writer | 6 / 4 | 6 / 0 | 50752 / 54421 | -6,74% | Đạt | giữ `high` |
| backend-implementer | 8 / 8 | 8 / 8 | 53940 / 55539 | -2,88% | Đạt | giữ `high` |

## Tín hiệu ngoài điểm chính

- **Lượt test-writer `high` thứ ba (điểm 0).** Agent viết thêm một test đòi từ chối cân nặng `NaN`. Javadoc ghi `weightKg` phải lớn hơn 0, mã gốc lại để `NaN` lọt qua, nên test đỏ vì bắt đúng một lỗi có thật của fixture. Quy tắc đặt trước vẫn chấm 0. Bỏ riêng ca này thì lượt đạt 6/6.
- **Số test.** `high` viết nhiều test hơn: 27, 38, 38 so với 26, 24, 24.
- **Lỗi thật ngoài bộ gài của reviewer.** `high` có 2/3 lượt nêu việc `placeOrder` không lưu dòng đơn hàng (`OrderService.java:36-38`, `OrderRepository.java:43-51`), `medium` không lượt nào. Chiều ngược lại, chỉ một lượt `medium` nêu việc tổng tiền tính cả đơn đã huỷ (`OrderService.java:18-26`, `OrderRepository.java:17-27`). `medium` nêu nhiều finding ngoài bộ hơn (6, 6, 6 so với 4, 4, 3).
- **Finding sai bằng 0** phụ thuộc vào quy tắc chấm đã nới sau khi có đủ 6 bản review; chi tiết ở [experiment/answer-key.md](experiment/answer-key.md).

## Cách đo

- `effort` đặt bằng tham số lúc gọi Agent ở cả hai nhánh. Cùng prompt, cùng fixture.
- Hai lượt của một cặp chạy song song; ba agent của cùng cặp cũng chạy song song.
- Reviewer chấm mù bằng một subagent `sonnet` riêng, chỉ nhận đáp án và file đã bỏ nhãn. Review cuối chấm lại cả 6 bản và ra cùng điểm. 12 lượt còn lại chấm bằng `score.mjs`.
- Model: review cuối đọc transcript và thấy cả 18 lượt chạy `claude-sonnet-5-5`, người chấm mù chạy `claude-sonnet-5-6`. [Unverified] Phiên chính không tự đối chiếu được vì log các lượt ở phía nó rỗng.

## Giới hạn

- Điểm chạm trần ở 17 trên 18 lượt. Với reviewer và implementer, hai điều kiện về điểm vì thế tự đạt, ngưỡng chỉ còn dựa vào chiều chênh token. Với test-writer, `high` thua điểm chỉ vì lượt bị chấm 0. Hiệu ứng trần của fixture test-writer đã được ghi trong ledger từ trước khi chạy.
- [Inference] Khi điểm bằng nhau, hai mức không khác nhau thật vẫn có thể đạt ngưỡng do ngẫu nhiên, vì token trung bình của bên này hay bên kia sẽ thấp hơn.
- Khoảng token của hai mức chồng nhau ở reviewer và implementer.
- `subagent_tokens` không phải tổng token. Theo review cuối, nó bằng context cộng output của lượt gọi model cuối. Cũng theo review cuối, cộng mọi lượt gọi thì `medium` so với `high` là -1,1% (reviewer), -15,8% (test-writer) và -33,6% (implementer). [Unverified] Phiên chính chưa tính lại các số này.
- [Unverified] Tham số `effort` lúc gọi có đổi mức suy nghĩ hay không: không quan sát trực tiếp được.
- [Unverified] Phiên bản plugin backend mà các lượt đo dùng là bản đã cài trên máy, không phải mã của nhánh; hook chặn đọc nên chưa đối chiếu.
- Không chấm lại được từ repo: bản làm của 12 lượt test-writer và implementer đã xoá sau khi chấm, test ẩn chỉ được mô tả bằng lời trong `answer-key.md`.
- Fixture nhỏ, chỉ Java, không đại diện cho dự án thật.

## AC và bằng chứng

| AC | Bằng chứng | Trạng thái |
|---|---|---|
| AC1.1 | Ca tham số hoá trong `test/contract/40-conventions.contract.mjs`; review cuối thử thêm 32 đầu vào biên | Đạt |
| AC1.2 | `node test/validate.mjs --only conventions` và `--only model-session-routing` | Đạt |
| AC2.1 | [ADR-0013](../../decisions/0013-explicit-agent-effort.md); [ADR-0002](../../decisions/0002-model-and-session-routing.md) thêm đúng một dòng | Đạt |
| AC3.1 | `core/skills/plan-execution/references/model-routing.md`, mục "Choosing a model", bước 2; `--only model-facts` | Đạt |
| AC3.2 | `docs/specs/projection/spec.md`, R2 cùng Nguồn và Lịch sử | Đạt |
| AC4.1 | Báo cáo này và `results.json` | Đạt |
| AC4.2 | So với gốc nhánh `f17c14da`, không đổi file nào trong `plugins/*/agents/`; `backend` giữ 1.22.5 (AC do người dùng đổi 2026-12-23) | Đạt |
| AC5.1 | `core` 1.62.1 (1.61.1 trước khi gộp master), versions lock khớp build, floor 45547 bằng master `f17c14da` | Đạt; `npm test` thoát 0 ở bước kết thúc nhánh |

## Merge và rút lui

- Ngày 2026-12-24 đã gộp `master` (`dac1cdb4`, `core` 1.62.0) vào nhánh ở `a8dec373` và bump `core` lên 1.62.1; merge thử vào master không còn xung đột. Nếu master đổi `core` trước khi nhánh này được merge thì bump lại từ số của master, rồi chạy `npm run build` và `node cli/lib/versions.mjs --lock`.
- Ba nhánh chưa merge khác của loạt này (P8 `feature/refusal-notes`, P9 `feature/template-code-map`, P10 `feature/html-maintainer-notes`) cũng có thể xung đột ở file lock hoặc `assessment.md`. Nhánh nào merge sau thì bump lại từ số của master.
- Rút lui: `git revert` các commit của nhánh. Không có dữ liệu hay cấu hình nào phải khôi phục.
