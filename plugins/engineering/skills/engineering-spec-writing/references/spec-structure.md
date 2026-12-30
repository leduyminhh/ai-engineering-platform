# Cấu trúc feature/requirement spec — viết gì vào mỗi mục

Spec này ở **mức FEATURE**: mô tả tính năng cần gì và đo bằng gì, KHÔNG phân rã thành story/task. Việc chia
story/task chi tiết thuộc bước lập kế hoạch (`plan.md`) hoặc skill triển khai — không làm ở đây.

Bám scaffold `docs/requests/_TEMPLATE/requirement.md` (`Yêu cầu gốc` / `Bối cảnh` / `Ràng buộc` / `Tiêu chí
chấp nhận`) và **mở rộng** nó bằng các mục dưới đây — KHÔNG dựng cấu trúc song song.

## Mục lục

- Feature-level granularity (nguyên tắc)
- Các mục của spec (đặt trong `requirement.md`)
- Acceptance criteria ĐO ĐƯỢC
- Functional vs NFR (phân biệt)
- Link ADR / contract / data-model
- Điền `design.md` (cỡ dự án)
- Map vào `_TEMPLATE` (requirement.md + design.md)
- Chia part (dự án lớn)
- Handoff FIS (khi cần artifact sâu)

## Feature-level granularity (nguyên tắc)

- Một requirement = **một khả năng của tính năng** ("hệ thống cho phép X"), không phải một bước thao tác code.
- Diễn đạt theo **kết quả quan sát được** với actor, không theo giải pháp kỹ thuật ("người dùng lọc đơn theo
  trạng thái", KHÔNG "thêm index vào cột status").
- Nếu một requirement phải kèm nhiều bước triển khai → đó là dấu hiệu đang lấn sang story/plan; giữ requirement
  ở mức khả năng, đẩy bước triển khai xuống `plan.md`.

## Các mục của spec (đặt trong `requirement.md`)

1. **Yêu cầu gốc** — phát biểu nguyên văn/nguồn yêu cầu (giữ mục có sẵn của template).
2. **Bối cảnh / vấn đề** — vì sao cần tính năng này, đau ở đâu, ai bị ảnh hưởng (mở rộng mục `Bối cảnh`).
3. **Mục tiêu & success criteria** — mục tiêu nghiệp vụ + **tiêu chí thành công ĐO ĐƯỢC** (số/tỷ lệ/thời
   gian/điều kiện kiểm được). Phân biệt "mục tiêu" (định hướng) với "success criteria" (đo được).
4. **Phạm vi & Out-of-scope** — nêu rõ **trong phạm vi** và **NGOÀI phạm vi** (điều CHỦ ĐÍCH không làm) để
   chặn scope creep.
5. **Actors / personas (lite)** — ai dùng, vai trò/quyền, mục tiêu của họ. Personas ở mức nhẹ; personas chi
   tiết là artifact FIS (handoff).
6. **Functional requirements (mức FEATURE)** — danh sách khả năng tính năng, mỗi mục truy vết được về
   actor + mục tiêu ở trên. KHÔNG phân rã story.
7. **Non-functional requirements (NFR)** — hiệu năng, bảo mật, khả dụng, khả năng mở rộng, tuân thủ… ở mức
   đo được khi có thể (xem phân biệt bên dưới). Đặt trong mục `Ràng buộc` hoặc mục NFR riêng.
8. **Acceptance criteria** — điều kiện nghiệm thu **đo được** cho tính năng (giữ mục `Tiêu chí chấp nhận` của
   template, viết dạng checkbox).
9. **Điểm chạm data / contract** — dữ liệu tính năng đọc/ghi, API/contract liên quan; **link** tới
   `docs/contracts/` và data-model thay vì chép lại. Nếu chưa có contract → ghi câu hỏi mở.
10. **Rủi ro / giả định / câu hỏi mở** — liệt kê rõ; mọi **[giả định]** và phần chưa chốt để con người quyết.
11. **Quyết định liên quan (ADR)** — link tới ADR ở `docs/decisions/` cho quyết định lớn (xem cách ghi bên dưới).

## Acceptance criteria ĐO ĐƯỢC

- Ưu tiên **Given/When/Then**: *Given* tiền điều kiện — *When* hành động của actor — *Then* kết quả quan sát
  được.
- Nếu không hợp Given/When/Then → dùng **tiêu chí kiểm được**: ngưỡng số, trạng thái đích, điều kiện đúng/sai
  kiểm chứng được.
- Tránh từ mơ hồ ("nhanh", "thân thiện", "ổn định") — thay bằng số/điều kiện ("p95 < 300ms", "0 lỗi validation
  với input hợp lệ").
- AC nêu kết quả số kèm khối `calc: <biểu thức> = <kết quả>` trong backtick; `check-request.mjs` kiểm phép tính (W22).
- Mỗi acceptance criterion nên soi chiếu về một functional/NFR ở trên (truy vết được).
- Mỗi AC mang ID `AC<n>.<m>` (regex `^AC\d+\.\d+$`): `<n>` là số thứ tự requirement, `<m>` là số thứ tự AC trong
  requirement đó (vd `AC2.1`). ID không trùng và không đánh số lại sau khi đã chia sẻ; `plan.md` (`**Phủ AC:**`) và
  `tasks.md` dùng lại đúng ID này.

## Functional vs NFR (phân biệt)

- **Functional** = *hệ thống LÀM gì* (khả năng, hành vi, quy tắc nghiệp vụ). Gắn với actor + kết quả.
- **NFR** = *hệ thống TỐT thế nào* (hiệu năng, bảo mật, khả dụng, khả năng bảo trì, tuân thủ). Diễn đạt bằng
  ngưỡng/điều kiện đo được khi có thể; nếu chưa có ngưỡng → ghi thành câu hỏi mở, không bịa con số.

## Link ADR / contract / data-model

- **ADR:** quyết định lớn (chọn phương án, đánh đổi phạm vi, ràng buộc kỹ thuật lớn) → dùng skill
  `engineering-adr` để ghi ADR vào `docs/decisions/`; trong spec chỉ **link** tới ADR, không lặp toàn bộ lý do.
- **Contract / data-model:** link tương đối tới file trong `docs/contracts/` (và data-model của project). Spec
  mô tả *điểm chạm* (đọc/ghi cái gì), contract giữ *chi tiết trường/endpoint* — tránh trùng lặp, tránh drift.
- Khi spec và contract lệch nhau: nêu rõ là câu hỏi mở để con người chốt, không tự sửa contract.

## Điền `design.md` (cỡ dự án)

`design.md` là tài liệu mà một người xây giỏi đọc xong có thể lập plan mà không phải hỏi lại. Cỡ "thay đổi nhỏ" không có
`design.md` (xem [SKILL.md](../SKILL.md) bước 6). Khung theo template design của `artifact-templates`; nội dung từng mục:

- **Vấn đề và lý do** — ý định và vì sao làm, goal/non-goal.
- **Quyết định đã chốt** — chỉ những gì người dùng đã đồng ý trong hội thoại (hoặc duyệt ở checkpoint), gồm hướng đã
  chọn trong 2–3 hướng đã đề xuất kèm đánh đổi và lý do khuyến nghị. **Các hướng bị loại** cũng ghi vào `design.md`
  (mỗi hướng một dòng đánh đổi và lý do loại), không chỉ hướng được chọn. Dòng `Kiểm thử:` (`TDD` hoặc `không viết test`), hoặc hai dòng
  `Kiểm thử BE:`, `Kiểm thử FE:` khi chọn theo phía, ghi đáp án gate Kiểm thử của người dùng (hỏi cùng thẻ G1, chỉ ghi khi thẻ được duyệt); `engineering-plan-writing` chép thành header cùng tên của plan.
- **Quyết định của agent** — mọi lựa chọn agent tự đưa ra (người dùng bỏ qua phần hỏi, hoặc câu nhỏ từ builder
  check), mỗi dòng kèm lý do ngắn. Không trộn vào "Quyết định đã chốt"; duyệt design là duyệt cả các quyết định này.
- **Ngoài phạm vi và anti-goal** — điều chủ đích không làm và điều tuyệt đối không được làm (vd không đổi API công khai).
- **Ràng buộc** — giới hạn kỹ thuật/thời gian người xây phải tuân.
- **Để builder quyết** — chi tiết triển khai giao cho người xây (tên hàm, cấu trúc nội bộ…) để builder check bỏ qua.
- **Rủi ro và câu hỏi mở** — kèm **[giả định]** chưa xác nhận.
- **Ảnh hưởng spec** — mục `## Ảnh hưởng spec` (khung của `design.md`): đọc `docs/specs/README.md` trước để biết năng lực
  đã có. Mỗi năng lực bị chạm một dòng `- <năng-lực>: thêm R<n>, đổi R<m>, bỏ R<k>`; năng lực chưa có spec khai
  `- <năng-lực>: thêm R1…`. `Không ảnh hưởng: <lý do>` chỉ khi không có năng lực nào bị chạm; "repo chưa có spec" không
  phải lý do hợp lệ. Năng lực mới cần `spec.md` ở bước gộp (`finish.md` của skill `branch-finish`). Mỗi mã thêm hoặc đổi
  có một dòng `> <năng-lực>/R<n> (thêm|đổi): <câu chữ quy tắc>` (không mở đầu bằng `-` hay `*`).
- **Phía gọi bị ảnh hưởng** — mục `## Phía gọi bị ảnh hưởng`, bắt buộc khi thay đổi đụng contract API, route, quyền hoặc
  hình dạng response mà phía khác đang gọi (frontend, service khác). Tìm phía gọi bằng grep route, tên field hoặc client
  sinh từ contract, trong repo này và các repo nêu ở `CLAUDE.md`/`project-knowledge/`. Mỗi phía gọi một dòng
  `- <repo hoặc thư mục>: sửa — <việc>` hoặc `- <repo hoặc thư mục>: không sửa — <lý do>`. Phía gọi không đọc được thì hỏi
  người dùng, không đoán "không sửa". Cỡ "thay đổi nhỏ" không có `design.md` thì mục này nằm trong `requirement.md`; phải
  sửa repo khác thì nâng lên cỡ dự án. Part ở repo khác bắt buộc có cột `Repo` ở `## Bảng part`.

Quyết định lớn (khó đảo ngược, ảnh hưởng nhiều nơi) → ADR qua `engineering-adr`, `design.md` chỉ link.

## Map vào `_TEMPLATE` (requirement.md + design.md)

**Project đã có `docs/requests/_TEMPLATE/` cũ (ví dụ `plan.md` kiểu Phase từ `aip init --full` bản trước):**
`_TEMPLATE` có sẵn của project thắng — `init` không ghi đè. Nếu nó khác template của `artifact-templates`, vẫn dựng
khung theo `_TEMPLATE` của project, nêu chỗ khác trong báo cáo và gợi ý cập nhật; KHÔNG tự ghi đè `_TEMPLATE`.
Ngoại lệ `design.md`/`plan.md`: theo skill `artifact-templates`, `references/docs-conventions.md` — `_TEMPLATE` cũ không có `design.md` thì hai file này theo
template core, còn `requirement.md` vẫn theo `_TEMPLATE` cũ.
Hai gạch dưới đây áp dụng khi project chưa có `_TEMPLATE` hoặc `_TEMPLATE` đã trùng template core; `_TEMPLATE` gồm cả
`design.md` bên cạnh `requirement.md` và `plan.md`.

- **`requirement.md`** giữ 4 heading gốc (`Yêu cầu gốc`, `Bối cảnh`, `Ràng buộc`, `Tiêu chí chấp nhận`) và
  **thêm** các mục 3–11 ở trên dưới heading phù hợp (ví dụ NFR nằm trong `Ràng buộc`; Mục tiêu/Phạm
  vi/Actors/Functional/Điểm chạm data/Rủi ro thêm thành mục mới). Không đổi tên 4 heading gốc.
- **`design.md`** (khi có thiết kế) theo template design của skill `artifact-templates`; AC nằm ở mục Tiêu chí chấp nhận
  với ID `AC<n>.<m>`. Skill này KHÔNG dựng `plan.md`: kế hoạch triển khai và phân rã story/task thuộc bước sau.
- Đặt các file trong `docs/requests/<yyyy-mm-dd>-<slug>/` (slug ngắn, kebab-case, mô tả tính năng).

## Chia part (dự án lớn)

Dự án lớn, nhiều chức năng độc lập (mỗi chức năng đủ lớn để có plan riêng) vẫn dùng **một** thư mục request: chia part ở
`parts/<nn>-<part-slug>/` và thêm mục `## Bảng part` vào `design.md` gốc (template `design.template.md`). AC chỉ khai ở gốc.
Không tách thành nhiều thư mục request; request không chia part thì bỏ mục này.

## Handoff FIS (khi cần artifact sâu)

Khi cần **bộ artifact BA đầy đủ** (PRD, SOD, DDD, FSD, BRD, personas chi tiết, feature-catalog) hoặc **đặc tả
SAP-specific** (module FI/CO/MM/SD…, fit-to-standard, scope item, tài liệu FIS) và đang **ở Cowork có skill FIS**
(`fisba` / `fissap` / `fispm`) → **chuyển phần sâu sang FIS**; skill này lo phần **spec lõi + tích hợp cấu trúc tài liệu
repo**, rồi trỏ tới artifact FIS. **Không có FIS** (ví dụ đang trên Codex/Cursor/Antigravity) thì recipe này vẫn **đủ cho
spec feature-level**: cứ hoàn thành đặc tả gọn theo luồng của skill.
