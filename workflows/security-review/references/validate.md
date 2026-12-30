# Validate findings — workflow-security-review (Bước 4)

Chi tiết Bước 4. Hành động, Đầu ra, Khi fail và Evidence đầy đủ của bước; trường tương ứng trong `WORKFLOW.md` là bản tóm tắt.

## Hành động

- **Hành động:** đọc lại vị trí từng finding (`file:line`, `component@version` hoặc URL) và trả lời bốn câu: nguồn input
  nào và người ngoài có điều khiển được không, có đường nào tới chỗ gây tác động (sink), trên đường đó có lớp chặn gì,
  đoạn code có tới được khi chạy không. Secret, dependency, cấu hình không có đường input thì xét: giá trị thật hay mẫu,
  hàm dính lỗi có nơi gọi không, cấu hình nào đang có hiệu lực. Finding `component@version` thì tra manifest hoặc
  lockfile xem phiên bản đang khai; finding chỉ có URL thì lần từ route đăng ký tới handler. Finding về dòng bị gỡ hoặc
  file đã xoá thì đọc ở `<mốc>`, commit gốc của diff (`git show <mốc>:<path>`, số dòng cũ): đọc được ở đó là đọc lại
  được, không phải lý do `bác bỏ`. Chỉ đọc: không gửi payload hay request, không in hay đem thử giá trị secret; điều chỉ
  chạy code mới biết thì để test ở Bước 7.
- **Kết luận**, mỗi finding đúng một:
  - `xác nhận`: có bằng chứng (`file:line`; với dependency là manifest và nơi gọi) rằng lỗi xảy ra được.
  - `bác bỏ`: có bằng chứng phủ định (lớp chặn đủ, nguồn không điều khiển được, không tới được, phiên bản không dính
    lỗi, hoặc finding mã nguồn không đọc lại được `file:line`); loại, ghi lý do. Riêng dependency chỉ `bác bỏ` khi
    phiên bản đang khai không dính lỗi.
  - `chưa kiểm được`: thiếu dữ liệu hay môi trường; giữ severity, vẫn trình ở Bước 5 và ghi `remaining_risks` kèm còn
    thiếu gì. Secret chưa rõ thật hay mẫu thì vẫn đưa sang Bước 6.
- **Biến thể cùng gốc:** với finding `xác nhận`, rút mẫu lỗi từ nguyên nhân gốc, tìm trong phạm vi của Bước 2 (chỉ đọc)
  và phân loại từng chỗ kèm `file:line`. Chỗ cùng lỗi hoặc chưa kiểm được thành finding, kết luận như trên. Nghi có ở
  ngoài phạm vi thì không tự mở rộng, nêu làm follow-up. Không thấy thì ghi mẫu và phạm vi đã tìm.
- Hướng dẫn thêm, khi skill đã cài: `references/finding-verification.md` của skill `engineering-quality-gate` (xác minh),
  `references/variant-search.md` của skill `engineering-debugging` (cách tìm rộng dần).

## Đầu ra

- **Đầu ra:** finding `xác nhận` và `chưa kiểm được` kèm bằng chứng; số finding `bác bỏ` kèm lý do. Finding từ report
  pentest bị `bác bỏ` vẫn trình ở Bước 5 kèm bằng chứng: giữ hay bỏ do người dùng quyết. Biến thể nằm cùng danh sách,
  trình ở Bước 5 để người dùng chọn sửa lần này hay để follow-up. Chỗ chọn sửa có danh sách file được sửa như mọi
  finding. Follow-up ghi `remaining_risks` kèm `file:line`; follow-up mức `blocker` là chấp nhận rủi ro, cần người dùng
  xác nhận rõ.

## Khi fail

- **Khi fail:** finding mã nguồn không đọc lại được `file:line` → `bác bỏ`, ghi lý do; finding `component@version` hoặc
  URL thiếu dữ liệu để kiểm → `chưa kiểm được`. Finding trở lại từ Bước 7 vì test viết đúng mà vẫn xanh → kết luận lại
  theo bằng chứng mới, không giữ `xác nhận` theo lần đọc trước.

## Evidence

- **Evidence:** mỗi finding một kết luận kèm bằng chứng (`file:line`, `component@version` hoặc URL; secret đã mask); mẫu
  và phạm vi đã tìm biến thể.
