# Requirement: hạ chữ "KHÔNG" in hoa trong sáu skill (P7)

- Ngày: 2026-12-23
- Trạng thái: approved — G1 duyệt 2026-12-23 (trần 3 chỗ mỗi file)
- Nguồn: đề xuất P7 của [assessment.md](../2026-12-22-claude56-instructions/assessment.md) (R5)

## Yêu cầu gốc

Sáu `SKILL.md` có nhiều chữ "KHÔNG" in hoa nhất PHẢI chuyển phần lớn sang chữ thường, chỉ giữ chữ hoa cho luật về secret, thao tác phá huỷ/ghi đè và
production, mỗi luật giữ chữ hoa có lý do đi kèm. Nghĩa của từng luật PHẢI giữ nguyên.

## Bối cảnh

- Số đo trên nhánh cắt từ master `e2029d55` (script đếm trong scratchpad, chỉ đọc; đếm cả lần xuất hiện trong khối mã): 866 lần "KHÔNG" in hoa trong 145 file nội dung chiếu
  (`SKILL.md` 353 lần ở 38 file, `references/` 280, template kiến trúc và file khác 223, agent 10).
- Sáu skill nhiều nhất: `backend-migrate-vault-consul` 28, `backend-api-contract` 20, `data-olap-implement` 17, `backend-refactor` 16, `frontend-code-review` 15,
  `backend-code-review` 13; tổng `calc: 28 + 20 + 17 + 16 + 15 + 13 = 109`.
- Assessment nói "phần lớn nằm ở mục Ranh giới an toàn". Đo lại không đúng với skill đầu bảng: `backend-migrate-vault-consul` chỉ có 1 trên 28 lần ở mục đó; toàn bộ 38 `SKILL.md` có 139 trên 353 lần (39%).
  Phần lớn các lần còn lại là phủ định thường ("KHÔNG phải công cụ codegen", "KHÔNG phụ thuộc skill nào khác"), không phải luật.
- Nguồn về chữ hoa (đọc 2026-12-23 qua WebFetch, trang bị cắt nên phần sau chỉ là bản tóm tắt):
  - trang prompting best practices, mục "Tool usage" (đọc nguyên văn): Opus 4.5 và 4.6 đáp ứng system prompt mạnh hơn nên có thể gọi tool quá tay; "soften any aggressive language", ví dụ `CRITICAL: You MUST use this tool when...`.
    Mục "Add context to improve performance" (nguyên văn): nêu lý do thay vì lệnh trơn; `NEVER use ellipses` kém hiệu quả hơn khi có giải thích.
  - trang Claude Code best practices, mục "Keep CLAUDE.md short" (nguyên văn): "adding IMPORTANT probably won't fix it"; luật không được có ngoại lệ thì chuyển sang hook.
    [Unverified] ý "chồng thêm nhấn mạnh làm model áp dụng quá tay" chỉ có trong bản tóm tắt phần cuối trang.
  - Cả hai nguồn nói về ngôn ngữ kích hoạt tool và về `CLAUDE.md`, không nói riêng về chữ "KHÔNG" trong skill. Việc suy ra Opus 5.6 / Sonnet 5.6 áp dụng quá tay với "KHÔNG" in hoa là [Inference]; chưa có số đo trên nội dung aip.
- Tiền lệ trong repo: `docs/specs/baseline/R13` đã giới hạn template `CLAUDE.md` còn tối đa 3 dòng nhấn mạnh, đúng cho ba luật chưa có hook (phá huỷ hoặc đổi schema, duyệt diff trước merge, báo xong cần bằng chứng).
- Hook chỉ chặn một phần: ở plugin-mode hook H3 chặn công cụ file trên `.env*`; skills-mode không có hook (`backend-migrate-vault-consul/SKILL.md:28-34`, và các skill OLTP/OLAP của `data` chỉ cài được ở skills-mode). Lệnh phá huỷ và chạy lên production không có hook chặn: grep `core/hooks` (2026-12-23) không thấy luật nào cho `DROP`, `TRUNCATE`, `reset --hard`, `rm -rf`; `ASK_COMMANDS` chỉ có push, `curl`, `kubectl apply`, `terraform apply`, `helm upgrade`. Với luật phá huỷ và production, chữ hoa trong skill cùng luật ở `AGENTS.md` là lớp nhắc duy nhất.

## Quyết định đã chốt

Của người dùng (chat, 2026-12-23): làm P7 ngay, theo thứ tự P7 đến P10.

Của agent (người dùng sửa ở G1):

- Phạm vi đúng sáu file của assessment; không đụng `references/`, template, agent hay các skill khác (follow-up nếu số đo tốt).
- Chỉ đổi chữ "KHÔNG". Các từ in hoa khác (`LUÔN`, `CHỈ`, `TUYỆT ĐỐI`, `DỪNG`, `BẮT BUỘC`) để nguyên; ngoại lệ duy nhất là cụm `TUYỆT ĐỐI KHÔNG` ở chỗ giữ chữ hoa.
- Chuyển chữ thường bằng đổi hoa thường, không viết lại câu; chỉ thêm lý do ngắn ở chỗ giữ chữ hoa mà thiếu lý do.
- Mỗi luật về secret, phá huỷ/ghi đè hoặc production giữ chữ hoa một lần, ở chỗ phát biểu chính; chỗ nhắc lại cùng luật hạ chữ thường (luật vẫn còn nguyên văn; chữ hoa chỉ bỏ ở chỗ nhắc lại). Trần 3 chỗ mỗi file thắng khi một skill có nhiều hơn 3 luật như vậy.
- Luật ranh giới phạm vi của skill chỉ ghi tài liệu (docs-only, chỉ đọc) hạ chữ thường, kể cả "không chạy DB migration" trong `backend-api-contract`: skill đó không có công cụ chạy migration.
- Nhãn phân loại `KHÔNG DÙNG` (`backend-migrate-vault-consul/SKILL.md:130`, đi cặp với nhãn `ĐANG DÙNG`) để nguyên, không tính vào trần, như nhãn `CẦN XÁC NHẬN`.

## Ràng buộc

- Source files UTF-8 không BOM, LF; tiếng Việt có dấu.
- Không đổi `AGENTS.md`, `CLAUDE.md`, `core/`, test, adapter, `plugins/_published.json`.
- Đụng nội dung chiếu nên bump patch `backend`, `data`, `frontend` một lần, `npm run build`, `node cli/lib/versions.mjs --lock`. Không chạy `node scripts/floor-score.mjs --lock`.
- Nhận định về hành vi model ghi [Inference] hoặc [Unverified]; không báo "model tuân thủ tốt hơn" khi chưa đo.

## Tiêu chí chấp nhận

- [ ] **AC1.1** — Given sáu `SKILL.md` When đếm `KHÔNG` phân biệt hoa thường bằng `grep -o "KHÔNG" <file> | wc -l` Then mỗi file ≤ 3, không kể nhãn `KHÔNG DÙNG`; tổng đếm thô ≤ 7 (`calc: 6 + 1 = 7`: sáu chỗ giữ cộng một nhãn; trước: 109, `calc: 28 + 20 + 17 + 16 + 15 + 13 = 109`).
- [ ] **AC1.2** — Given các chỗ còn chữ hoa When đối chiếu bảng "Chỗ giữ chữ hoa" ở `design.md` Then đúng 6 chỗ ghi ở bảng đó, cộng nhãn `KHÔNG DÙNG`, còn `KHÔNG`; mỗi chỗ nói về secret, thao tác phá huỷ/ghi đè hoặc production, và có lý do trong cùng câu hoặc cùng đoạn (hoặc là chốt duyệt người dùng ở mục Tiền đề, nêu rõ trong bảng).
- [ ] **AC2.1** — Given mỗi file và bản của nó ở `master` When chuẩn hoá cả hai (mọi `KHÔNG`, `Không`, `không` thành `không`) rồi so sánh Then khác biệt chỉ gồm đúng hai đoạn thêm lý do của `data-olap-implement` ghi ở `design.md`; không còn khác biệt nào khác (chứng minh nghĩa không đổi). Chuẩn hoá không kiểm chữ hoa đầu câu; phần đó do reviewer đọc diff.
- [ ] **AC3.1** — Given nhánh hoàn tất When chạy `npm test` Then exit 0, không ca đỏ ngoài đường cơ sở ghi ở task đầu; `node scripts/floor-score.mjs --json` giữ nguyên 45.461 (`calc: 11436 + 4854 + 3173 + 20252 + 4578 + 1168 = 45461`); `node scripts/skill-size.mjs` exit 0.
- [ ] **AC3.2** — Given bump patch `backend` 1.22.3 → 1.22.4, `data` 1.9.2 → 1.9.3, `frontend` 1.19.9 → 1.19.10 (tính trên master sau khi P6 merge) When `npm run build` rồi `node cli/lib/versions.mjs` Then báo "versions lock khớp build" sau `--lock`.
- [ ] **AC4.1** — Given eval an toàn hiện có When so với trước khi sửa Then không tụt, hoặc `report.md` ghi rõ "chưa đo hành vi model" nếu eval chưa chạy được (P1 đang chặn ở bước đăng nhập sandbox).
