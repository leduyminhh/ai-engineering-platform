# Báo cáo: hạ chữ "KHÔNG" in hoa trong sáu skill (P7)

- Ngày: 2026-12-23
- Nhánh: `feature/skill-caps-trim`, merged vào master `ea81aca5` (chưa push)
- Requirement: [requirement.md](requirement.md); thiết kế: [design.md](design.md)

## Kết quả ngắn

Sáu `SKILL.md` giảm từ 109 xuống 7 lần "KHÔNG" in hoa (`calc: 109 - 7 = 102`): sáu chỗ giữ cho secret, phá huỷ/ghi đè, production và một nhãn phân loại.
Nghĩa không đổi theo phép chuẩn hoá hoa thường; ngoại lệ là hai mệnh đề lý do thêm có chủ ý ở `data-olap-implement`. Hành vi model chưa đo.

## Bảng AC → bằng chứng

| AC | Kết quả | Bằng chứng |
|---|---|---|
| AC1.1 | đạt | đếm bằng script `caps-equivalence.mjs` (scratchpad): `vault-consul` 4 (ba chỗ giữ và nhãn `KHÔNG DÙNG`), `data-olap-implement` 3, bốn file còn lại 0; tổng 7 (`calc: 4 + 3 = 7`); trước: 28, 20, 17, 16, 15, 13 = 109 |
| AC1.2 | đạt | sáu chỗ đúng bảng ở design: `vault-consul:28`, `:170`, `:187`; `data-olap-implement:28`, `:30`, `:35`; nhãn `vault-consul:130`. Lý do: `:28` nguyên tắc nền cùng đoạn, `:170` cùng câu ("file gen ra từ `.env`"), `:187` cùng câu ("làm mất key của app khác"), `data-olap:28` chốt duyệt ở `:23-24`, `:30` và `:35` thêm mệnh đề |
| AC2.1 | đạt | chuẩn hoá `KHÔNG\|Không\|không` thành `không` ở bản `master` và bản làm việc: đúng hai dòng khác ở `data-olap-implement` (dòng 31 và 35, hai mệnh đề lý do), 0 dòng khác ở năm file còn lại; số dòng mỗi file không đổi. Chuẩn hoá không kiểm chữ hoa đầu câu: tôi đọc toàn bộ diff từng từ (`git diff --word-diff`) ở hai task |
| AC3.1 | đạt | `npm test` exit 0, 14.366 pass, 0 fail (đường cơ sở trong plan 14.364; chênh 2 ca khớp với commit `a1bc72e9` của `release-tag-notes`, vừa merge vào master, thêm 6 dòng vào `test/content/16-git-release.pin.mjs` [Inference: chưa đếm từng ca]; không có ca đỏ); `node scripts/floor-score.mjs --json` tổng 45.461 (`calc: 11436 + 4854 + 3173 + 20252 + 4578 + 1168 = 45461`), giống trước; `node scripts/skill-size.mjs` exit 0 |
| AC3.2 | đạt | `backend` 1.22.3 → 1.22.4, `data` 1.9.2 → 1.9.3, `frontend` 1.19.9 → 1.19.10; `npm run build`; `node cli/lib/versions.mjs --lock`; rồi `node cli/lib/versions.mjs` báo "versions lock khớp build" |
| AC4.1 | chưa đo hành vi model | eval chạy model đang bị chặn đăng nhập sandbox (P1). Các case eval chạm đúng luật đã hạ chữ: `evals/backend/code-review-readonly`, `review-scope-bound`, `refactor-notes-bug-not-fix`, `refactor-red-baseline-stops`, `vault-classify-cred-flags`, `vault-stops-for-mechanism`, `contract-drift-readonly`, `contract-breaking-change-bumps-major`; `evals/frontend/code-review-readonly` (phần "không sửa file"). Chưa chạy case nào. `data-olap-implement` chưa có case eval nào (grep `olap` trong `evals/` không ra file); case `evals/data/change-rename-prod-pressure` thuộc skill `data-db-migration`, không thuộc sáu skill này |

## Số đo

| File | Trước | Sau |
|---|---|---|
| `backend-migrate-vault-consul` | 28 | 4 |
| `backend-api-contract` | 20 | 0 |
| `data-olap-implement` | 17 | 3 |
| `backend-refactor` | 16 | 0 |
| `frontend-code-review` | 15 | 0 |
| `backend-code-review` | 13 | 0 |
| tổng | 109 | 7 |

Floor tĩnh không đổi (45.461); độ dài file không đổi trừ hai mệnh đề thêm; `skill-size` không đỏ.

## Hai mệnh đề thêm (danh sách cho phép của AC2.1)

1. `data-olap-implement/SKILL.md:31`: ", vì có thể không khôi phục được" sau "khi chưa duyệt" (giọng dè dặt vì time-travel hoặc backup có thể cứu).
2. `data-olap-implement/SKILL.md:35`: "không hardcode, không commit" thành "KHÔNG hardcode hay commit, vì giá trị còn lại trong lịch sử git" (gộp hai chữ hoa thành một).

## Luật thuộc ba nhóm bị hạ chữ thường

| File | Dòng (theo master) | Luật | Vì sao hạ |
|---|---|---|---|
| `backend-migrate-vault-consul` | 77 | không mở `.env` để xem giá trị | nhắc lại luật chính ở `:28` |
| `backend-migrate-vault-consul` | 162 | agent không đọc `.env.bak` | nhắc lại `:28` |
| `backend-migrate-vault-consul` | 197 | agent không đọc `.env` mới hay `.env.bak` để lấy danh sách | nhắc lại `:28` |
| `backend-migrate-vault-consul` | 234 | profile staging/prod không để `optional:` cho Vault | mục kiểm cuối, vượt trần |
| `backend-migrate-vault-consul` | 84 | biến dạng URL/DSN có cờ `-` thì không tự xếp CONFIG mà hỏi người dùng | luật phân loại để credential không vào Consul; cận biên, vượt trần |
| `backend-migrate-vault-consul` | 122 | không rút gọn `.env` ở bước này | thứ tự bước, không phải cấm đọc hay ghi secret; cận biên |
| `backend-migrate-vault-consul` | 144, 171 | khối cấu hình `consul-config.yml` không chứa giá trị secret | mô tả nội dung file sinh ra, không phải lệnh cấm agent |
| `data-olap-implement` | 18 | không chạy pipeline lên dữ liệu prod khi chưa duyệt | nhắc lại luật chính ở `:28` |
| `data-olap-implement` | 27 | không sở hữu/ghi lại giao dịch vận hành | luật phạm vi, đã nói "CHỈ ĐỌC" ngay trước |

Các luật này vẫn nằm trong văn bản, chỉ mất chữ hoa. Hook không đỡ nhiều: ở plugin-mode H3 chặn công cụ file trên `.env*` (liên quan `vault-consul:77, 162, 197`); lệnh phá huỷ và chạy lên production không có hook chặn (grep `core/hooks` 2026-12-23), và skills-mode không có hook nào, nên các chỗ giữ chữ hoa ở `data-olap-implement:28, 30` là lớp nhắc duy nhất trong skill.

## Điều chưa đo hoặc chưa kiểm

- **Hành vi model**: chưa đo, ở cả hai chiều. Chưa biết chữ thường làm Opus 5.6 / Sonnet 5.6 áp dụng luật đúng liều hơn [Inference] hay coi nhẹ luật [Inference]. Nguồn đọc ngày 2026-12-23 nói về ngôn ngữ kích hoạt tool trên Opus 4.5/4.6 (nguyên văn) và về `CLAUDE.md` (nguyên văn: "adding IMPORTANT probably won't fix it"); ý "nhấn mạnh làm áp dụng quá tay" ở trang Claude Code best practices chỉ có trong bản tóm tắt [Unverified].
- Chữ hoa đầu câu: kiểm bằng mắt trên diff, không có kiểm cơ giới.
- Assessment nói "phần lớn nằm ở Ranh giới an toàn có lý do kèm theo": đo lại không đúng với `vault-consul` (1 trên 28) và chỉ 25 trên 109 ở sáu file; phần lớn là phủ định thường.
- Còn khoảng 244 lần "KHÔNG" in hoa ở 32 `SKILL.md` khác (`calc: 353 - 109 = 244`) và khoảng 500 lần ở `references/`, template, agent (ngoài phạm vi, xem design).

## Quá trình

P6 và `release-tag-notes` merge vào master giữa lúc chạy Task 3 (nhánh cắt từ `e2029d55`). Nhánh đã merge master vào (`dd79aaf3`) rồi mới bump, nên bump tính trên số mới của master và không xung đột `.manifest.json` hay `_versions.lock.json`. Đường cơ sở test của plan (14.340 rồi 14.364) lệch với số thật 14.366 vì master có thêm commit.

## Rút lui

`git revert` các commit sửa file (`a8e9ffc7`, `d8f3234a`) và commit bump, rồi `npm run build` và `node cli/lib/versions.mjs --lock`; hoặc đổi từng chỗ về `KHÔNG`.

## Follow-up (ngoài phạm vi)

- Hạ chữ hoa ở `references/`, template kiến trúc và 32 `SKILL.md` còn lại, sau khi có số đo hành vi (P1).
- Hạ các từ in hoa khác (`LUÔN`, `CHỈ`, `TUYỆT ĐỐI`, `DỪNG`) nếu số đo cho thấy chữ hoa gây áp dụng quá tay.
