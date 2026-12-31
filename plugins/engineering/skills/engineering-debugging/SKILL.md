---
name: engineering-debugging
description: "Debug có hệ thống, gọi trước khi đọc code khi kết quả sai mà chưa rõ do đâu: điều tra lỗi ở lớp nào, truy root cause từ stacktrace và bằng chứng, nêu giả thuyết rồi mới sửa. Dùng khi người dùng muốn \"tìm root cause\", \"kết quả sai, tìm nguyên nhân giúp tôi\", \"test flaky\", \"tại sao test này đỏ\". Không dùng khi cần sửa lỗi đủ bước → workflow-bugfix; đã có test đỏ → backend-fix, frontend-fix."
order: 8
title: "[Khi code] Debugging — điều tra nguyên nhân gốc trước khi sửa"
runsIn: execute
invoke: per-request
argument-hint: "[triệu chứng | test đỏ | log]"
---

# Debugging — tìm nguyên nhân gốc trước khi sửa (skill dùng chung)

Không sửa khi chưa nêu được nguyên nhân gốc bằng evidence. [Inference] Sửa theo triệu chứng tốn thời gian và thường tạo lỗi mới.

Ba skill hay bị nhầm với nhau:
- Skill này dùng cho lỗi **chưa rõ nguyên nhân** (test đỏ lạ, test flaky, lỗi chỉ ở một môi trường). Đầu ra là giả thuyết có
  evidence kèm đề xuất sửa; chỉ áp bản sửa khi người dùng muốn sửa luôn. Không tự commit.
- `workflow-bugfix` là pipeline đủ bước: tái hiện, root cause có người xác nhận, fix tối thiểu, regression, review, commit.
- `backend-fix` / `frontend-fix` áp bản sửa tối thiểu khi đã có oracle và root cause.

## Ranh giới an toàn

- Log tạm chỉ chèn sau khi ghi mốc `git status --porcelain` và phải gỡ hết trước khi sửa; không ghi secret hay dữ liệu cá nhân vào log.
- Không xoá, nới hay bỏ qua test để làm xanh; không `sleep` cố định hay tăng timeout để che flaky.
- Không đọc hay sửa file bí mật; không chạy lệnh tác động môi trường thật; không commit (commit đi qua `git-workflow`).
- Phát hiện thuộc loại dừng (bảo mật, dữ liệu không đảo ngược, schema DB) thì dừng và hỏi người dùng.

## Quy trình — bốn pha

1. **Điều tra.** Đọc đủ thông báo lỗi và stack trace. Tái hiện ổn định; chưa tái hiện được thì thu thêm dữ liệu, không đoán.
   Xem thay đổi gần đây của vùng nghi ngờ (`git log`, `git diff`, dependency, config). Hệ thống nhiều lớp thì thu evidence
   ở từng ranh giới (cái gì vào, cái gì ra) để biết lỗi xuất hiện ở lớp nào. Truy ngược từ chỗ nổ về nguồn:
   [references/root-cause-tracing.md](references/root-cause-tracing.md).
   Đã đỏ được thì thu nhỏ ca tái hiện trên test, fixture hoặc bản sao: bỏ dần dữ liệu, bước, cấu hình, giữ lại phần mà bỏ
   đi thì hết lỗi. Không xoá dữ liệu có sẵn; thay đổi tạm hoàn tác theo quy tắc ở pha 3.
   Lỗi chập chờn thì tăng tỉ lệ tái hiện (số lần đỏ trên tổng số lần chạy) bằng cách lặp, chạy song song, cố định seed và
   thời gian; không chèn `sleep`, không nới timeout.
2. **So sánh mẫu.** Tìm đoạn tương tự đang chạy đúng; liệt kê mọi khác biệt, kể cả nhỏ; ghi giả định mà đoạn lỗi dựa vào.
3. **Giả thuyết và kiểm.** Lập 3–5 giả thuyết, mỗi cái một câu "X là nguyên nhân vì Y" kèm phép kiểm, xếp hạng theo
   evidence đang có và chi phí kiểm. Kiểm từng cái theo thứ hạng, bằng thay đổi nhỏ nhất, một biến mỗi
   lần. Giả thuyết bị bác bỏ thì bỏ hẳn, không chồng thêm bản sửa lên. Thay đổi thử chỉ tạm thời: hoàn tác
   ngay (đối chiếu với mốc `git status --porcelain` ghi từ đầu) trước khi sang bước khác, bằng Edit đảo đúng đoạn vừa
   chèn; không dùng `git checkout`, `git restore` hay `git reset` lên file chưa commit. File đã có thay đổi dở từ trước mốc
   thì hỏi người dùng trước khi thử. Chưa hiểu thì nói là chưa hiểu.
   Nguyên nhân gốc đã có evidence thì tìm biến thể cùng gốc:
   [references/variant-search.md](references/variant-search.md).
   Khi chạy trong `workflow-bugfix`, cổng của workflow thắng.
4. **Sửa.** Chỉ khi người dùng muốn sửa luôn; nếu chỉ hỏi nguyên nhân thì dừng sau pha 3 và báo kết luận kèm đề xuất. Viết
   test tái hiện đỏ trước (kỷ luật của `engineering-tdd` khi skill đã cài; thiếu thì vẫn phải thấy test đỏ đúng lý do).
   Sửa tại nguồn, một thay đổi, rồi chạy test đó và test hẹp của vùng bị chạm. Phòng thủ nhiều lớp là bước tuỳ chọn sau khi
   đã xanh, không tính vào "một thay đổi": [references/defense-in-depth.md](references/defense-in-depth.md).

Sau 3 lần sửa thất bại thì dừng: nghi vấn kiến trúc (mỗi lần sửa lại lộ ra coupling hay shared state mới?) và hỏi người
dùng, không thử lần thứ tư. Quy tắc này giống `workflow-bugfix`.

Kỹ thuật theo loại lỗi:
- Test flaky, lỗi phụ thuộc thời gian: [references/condition-based-waiting.md](references/condition-based-waiting.md).
- Test chạy riêng thì qua, chạy chung thì đỏ, hoặc lỗi xuất hiện từ một commit nào đó:
  [references/polluter-bisect.md](references/polluter-bisect.md).
- Lỗi từ ứng dụng gọi LLM (output sai, lệch định dạng, từ chối, bị cắt):
  [references/llm-failures.md](references/llm-failures.md).

## Dấu hiệu đang đoán thay vì điều tra

| Suy nghĩ | Thực tế |
|---|---|
| "Sửa nhanh thử xem sao" | Mỗi lần thử không có giả thuyết là một biến mới. Nêu giả thuyết trước. |
| "Thêm retry hoặc tăng timeout là xong" | Đó là che triệu chứng. Tìm điều kiện thật sự đang chờ. |
| "Chắc do môi trường" | Chứng minh bằng evidence, không phải lời giải thích mặc định. |
| "Sửa luôn vài chỗ một lượt cho nhanh" | Không biết chỗ nào có tác dụng. Một thay đổi mỗi lần. |
| "Lần trước lỗi này do X" | Có thể đúng. Kiểm lại bằng evidence của lần này. |
| "Không tái hiện được nên bỏ qua" | Chưa tái hiện được nghĩa là chưa đủ dữ liệu. Thu thêm, không đoán. |

## Quan hệ với các skill khác

- **`workflow-bugfix`**: cần sửa lỗi đủ bước có commit (tái hiện, root cause có người xác nhận, fix tối thiểu, regression,
  review) → dùng workflow đó; khi skill này chạy trong `workflow-bugfix`, cổng của workflow thắng.
- **`engineering-tdd`**: pha 4 viết test tái hiện đỏ trước theo kỷ luật của skill đó (khi đã cài).

## Verification (trước khi báo hoàn thành)

- Nguyên nhân gốc được nêu bằng evidence, dạng "X là nguyên nhân vì Y" kèm phép kiểm đã chạy.
- Mọi thay đổi thử và log tạm đã hoàn tác; `git status --porcelain` khớp mốc ghi từ đầu.
- Người dùng chỉ hỏi nguyên nhân: dừng sau pha 3, báo kết luận kèm đề xuất sửa.
- Có sửa: test tái hiện đỏ đúng lý do trước khi sửa, xanh sau khi sửa; test hẹp của vùng bị chạm xanh.
- Không quá 3 lần sửa thất bại; tới lần thứ 3 thì đã dừng và hỏi người dùng.

## Bản đồ tài liệu

- [references/root-cause-tracing.md](references/root-cause-tracing.md): truy ngược từ chỗ nổ về nguồn (pha 1).
- [references/defense-in-depth.md](references/defense-in-depth.md): phòng thủ nhiều lớp sau khi đã xanh (pha 4, tuỳ chọn).
- [references/condition-based-waiting.md](references/condition-based-waiting.md): test flaky, lỗi phụ thuộc thời gian.
- [references/polluter-bisect.md](references/polluter-bisect.md): test chạy riêng qua, chạy chung đỏ; lỗi từ một commit nào đó.
- [references/llm-failures.md](references/llm-failures.md): lỗi từ ứng dụng gọi LLM.
- [references/variant-search.md](references/variant-search.md): tìm chỗ khác cùng nguyên nhân gốc (sau pha 3).
