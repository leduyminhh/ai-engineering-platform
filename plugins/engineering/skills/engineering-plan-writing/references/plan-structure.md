# Cấu trúc plan.md

Khung chép từ `plan.template.md` của skill `artifact-templates`. File này nói **cách điền**, không lặp lại khung.

## Mục lục

- Bản đồ file
- Độ mịn task
- Độ mịn step
- Kind và chuỗi agent
- Phía gọi bị ảnh hưởng
- Task DOCS — đối chiếu khẳng định với code
- Trường TDD
- Trường UI dùng
- Interfaces
- Global Constraints
- Review Focus
- Request chia part
- Có tasks.md

## Bản đồ file

Trước khi chia task, liệt kê mọi file sẽ tạo hoặc sửa, mỗi file **một trách nhiệm**, bám pattern và layout đang có của
repo (đọc file cùng loại trước khi quyết định tên và chỗ đặt). Ghi bảng `File | Trách nhiệm | Task`. Mục đích: chốt sớm
quyết định phân rã; file nào có hai trách nhiệm thì tách ngay ở đây, không để tới lúc code. Không cần script kiểm.
Bảng phải gồm cả file chỉ bị kéo theo: caller, chỗ inject bean và test của mọi symbol bị gỡ hoặc đổi (mục 6 "Files đủ"
của `self-review.md`); file thiếu ở đây làm implementer dừng `blocked` giữa task.

## Độ mịn task

- Một task là đơn vị nhỏ nhất **có chu trình test riêng** (task thuộc phía `không viết test`: chu trình là lệnh kiểm có sẵn, build/lint/suite hiện có) và **đáng một lần review**. Setup hoặc docs cần cho task nào
  thì gộp vào task đó, không tách thành task rỗng.
- Task quá lớn để review một lần → tách; task chỉ là một dòng sửa không có test riêng → gộp vào task gần nhất.
- Mỗi task có dòng `**Ước lượng:** <phút>'` sau `**TDD:**`: thời gian từ giao implementer tới review sạch, gồm cả chạy test
  của task (test tích hợp dựng container tính cả thời gian khởi động). Trần: một task không quá 30 phút và không sửa quá
  5 file production; vượt một trong hai thì tách theo chu trình test (vd tách nối dây khỏi test tích hợp kiểm giả định,
  tách gỡ API cũ khỏi viết lại test). Ngoại lệ trần file: thay đổi không tách được mà vẫn biên dịch và xanh (gỡ hay đổi
  tên API có nhiều caller) được vượt 5 file, ghi lý do một vế ở task và nêu ở G2; trần 30 phút vẫn áp. Tổng ước lượng
  của plan trình ở G2 để người dùng biết khi nào tới G3.
- Gộp task `BE`/`FE-INT` liền kề, cùng tầng (lớp kiến trúc: domain, application, adapter; phía FE: hook, store, container)
  khi ước lượng tổng dưới khoảng 70 dòng đổi thì viết thành một task, không tách thành hai; trần 30 phút và 5 file
  production vẫn áp. Ngưỡng 70 là [Unverified], lấy từ một run thật ở project khác.

## Độ mịn step

- Một step là **một hành động có kết quả kiểm được**: viết test đỏ → chạy, thấy đỏ → viết code → chạy, thấy xanh →
  commit. Mỗi step ghi lệnh chạy và kết quả mong đợi.
- Chỉ ghi chữ ký hàm, tên test và điều test assert. **Không chép thân hàm** vào plan; plan dài ra như chương trình
  chép sẵn là dấu hiệu sai (xem mục 5 của `self-review.md`).
- Step của task chỉ chạy test hẹp. Step kiểm (test, lint, build) lấy lệnh từ `project-knowledge/quality-bar.md`, mục `## Lệnh kiểm`: chọn dòng có `Phạm vi` trùng thư mục gốc trong `**Files:**` của task
  hoặc trùng kind (`be` cho `BE`, `DB`, `CT`; `fe` cho `FE-UI`, `FE-INT`, `E2E`), rồi thu hẹp về file test hay module của task; chỉ có dòng `toàn project` thì viết lệnh hẹp hơn của nó.
  Full suite và dòng `toàn project` để dành cho bước kết thúc nhánh, nêu nguyên lệnh test đó trong step thì W32.
  Skill chỉ đọc file, không hỏi và không ghi; thiếu file thì dò theo `references/quality-bar-setup.md` của skill `plan-execution` và ghi `[giả định]` cạnh lệnh.

## Kind và chuỗi agent

`**Kind:**` thuộc tập đóng `BE`, `FE-UI`, `FE-INT`, `E2E`, `DB`, `CT`, `DOCS`, `TOOLING`, khớp lát dọc
`CT→DB→BE→FE-UI→FE-INT→E2E` của `engineering-task-breakdown`. `check-request.mjs` cảnh báo W17 khi task thiếu kind,
W18 khi kind ngoài tập, W24 khi task FE-UI thiếu `**UI dùng:**` (mục "Trường UI dùng"). Kind quyết định chuỗi agent theo
bảng ở `references/kinds.md` của skill `plan-execution` (bản cài plugin: `core:plan-execution`).

`FE-INT` là logic client, kể cả nối API: hook, store, util, container và adapter gọi API (test được bằng Testing Library, `renderHook` và msw); `FE-UI` là phần trình bày thuần.

Task trộn hai phía (vd BE + FE-UI) → tách thành hai task, mỗi task một kind.

## Phía gọi bị ảnh hưởng

Mỗi dòng `sửa` trong `## Phía gọi bị ảnh hưởng` của `design.md` (hoặc `requirement.md`) có ít nhất một task: `FE-INT` hoặc
`FE-UI` khi phía gọi là frontend, `BE` khi là backend. Part ở repo khác bắt buộc có cột `Repo` ở `## Bảng part`.
Phía gọi ở repo khác thì mỗi repo một part: `design.md` khai
`## Bảng part` có cột `Repo`, mỗi part có `parts/<nn>-<part-slug>/plan.md` (cách chạy: mục "Đa repo" của
`references/orchestrator.md`, skill `plan-execution`). Việc ở repo chứa design nằm trong `plan.md` gốc, không thành part;
việc đó phải chờ repo khác thì là part `Repo` `.` có Phụ thuộc. Chỉ có một part thì chạy bằng "Chạy theo part", vì chế độ
điều phối cần ít nhất hai part.

## Task DOCS — đối chiếu khẳng định với code

Task `DOCS` luôn có một step bắt buộc, đặt sau step viết nội dung và trước commit:

1. Liệt kê từng khẳng định kiểm được trong phần vừa viết: tên hàm, số, đường dẫn, lệnh, giá trị mặc định.
2. Đối chiếu từng khẳng định với code bằng grep hoặc đọc file nguồn.
3. Ghi vào báo cáo task bảng `khẳng định → file:line → khớp|lệch`.
4. Dòng `lệch` thì sửa docs cho đúng code, hoặc gắn `[Unverified]` khi chưa kiểm được; không để dòng `lệch` tồn tại mà không xử lý.

## Trường TDD

Header của plan, sau `**Spec:**`: dòng `**Kiểm thử:** TDD` hoặc `**Kiểm thử:** không viết test — <lý do>` (dấu `—`, lý do không rỗng).
Backend và frontend chọn khác nhau thì ghi theo phía, cùng hai giá trị: `**Kiểm thử BE:**` (kind `BE`, `DB`, `CT`) và `**Kiểm thử FE:**`
(`FE-UI`, `FE-INT`, `E2E`); dòng theo phía thắng dòng chung. Đó là đáp án người dùng chốt ở gate Kiểm thử, hỏi cùng thẻ G1 và G2
(`design.md` ghi dòng `Kiểm thử BE:`, `Kiểm thử FE:` hoặc `Kiểm thử:` ở "Quyết định đã chốt"). Vắng header thì chạy như cũ; giá trị
khác hai giá trị trên là W30.

- `TDD`: `BE`, `TOOLING` và `FE-INT` mặc định `có`; `FE-UI`, `E2E`, `DB`, `CT`, `DOCS` mặc định không (`FE-UI` giữ test viết sau). `FE-UI` ghi `có` vẫn là W21.
- `không viết test`: task thuộc phía `không viết test` không có TDD và dòng `**TDD:** có` của nó bị bỏ qua (W31). Các task đó không có step viết test, không có dòng `- Test:` trong `**Files:**`; phía frontend chọn vậy thì plan không có task `E2E`, chuỗi của task `FE-UI` là `frontend-implementer` → `frontend-reviewer`.
- Gate không áp cho `workflow-bugfix` (test tái hiện đỏ là bằng chứng bug), phiên part và subagent: phiên part đọc header trong plan part (mục "Request chia part"), subagent nhận qua brief.

`**TDD:** có` hoặc `**TDD:** không — <lý do>` (dấu `—`, lý do không rỗng), đặt sau `**Kind:**`. Thiếu dòng thì mặc định theo
header (danh sách trên) hoặc, khi header vắng, theo kind: `BE` = có, kind khác = không (`FE-UI` giữ test viết sau). `có` chỉ hợp lệ với
`BE`, `TOOLING` và `FE-INT`; ca khác hoặc dòng sai thì `check-request.mjs` cảnh báo W21. Dòng `**UI dùng:**` của task `FE-UI` có cảnh báo riêng W24 (mục "Trường UI dùng"). Task `có` bị đòi `tdd.red`/`tdd.green` (task `TOOLING` ghi `red:` vào dòng
ledger). `không — <lý do>` là ngoại lệ mà `engineering-tdd` yêu cầu người dùng đồng ý: plan được duyệt chính là sự đồng ý đó.

Trong `workflow-feature` không tạo task kind `CT` hay `DB`: contract đã chốt ở Bước 3, đổi schema đã dừng ở Bước 2 để chạy
`data-db-migration`. Plan trỏ ID `tasks.md` thì task `CT`/`DB` của `tasks.md` đã `Done` ở Bước 3 hoặc ngoài workflow nên
không đưa vào plan.

## Trường UI dùng

`**UI dùng:**` là một dòng trong thân task, trước heading kế tiếp. Task `FE-UI` ghi tên component trong `project-knowledge/ui-inventory.md`
mà task sẽ dùng, kèm component dùng chung mới nếu có (vd `**UI dùng:** Button, Modal; mới: EmptyState`). Task `FE-INT`
đụng UI nên ghi, không bắt buộc.

`check-request.mjs` cảnh báo W24 khi task `FE-UI` thiếu dòng này hoặc dòng để trống. W24 chỉ là cảnh báo (exit 0; chỉ `--strict` đổi thành exit 1), không chặn plan.

Task tạo component dùng chung mới ghi `project-knowledge/ui-inventory.md` vào `**Files:**` (Create nếu chưa có file,
Modify nếu đã có), để implementer cập nhật inventory cùng lúc với component.

## Interfaces

Implementer chỉ thấy task của mình, nên mỗi task ghi `**Interfaces:**` với **chữ ký chính xác**:

- `Consumes:` hàm/kiểu/endpoint (`operationId`) do task trước tạo mà task này dùng; không có thì ghi "không có".
- `Produces:` hàm/kiểu/endpoint task sau sẽ dùng; không có thì ghi "không có".

Ghi tên interface trong backtick: P4 chỉ so tên trong backtick, còn `Consumes`/`Produces` có nội dung mà không backtick thì bị P5 báo là không kiểm được.

Tên và kiểu ở `Produces` của task A phải **trùng từng ký tự** với `Consumes` của task B (kiểm ở mục 3 của
`self-review.md`).

## Global Constraints

Ràng buộc mọi task ngầm kế thừa: giá trị **nguyên văn** từ design (số, tên khoá, ngưỡng, tập đóng, quy ước ngôn ngữ,
quy tắc commit). Chép nguyên văn để implementer không phải đoán; đổi giá trị thì đổi ở một chỗ này.

## Review Focus

Liệt kê tối đa 5 input hoặc failure mode mà design ngụ ý nhưng test của task có thể chưa phủ (vd chuỗi rỗng,
trùng lặp, quyền truy cập, giá trị biên). Mỗi dòng nêu **test nào ở task nào** sẽ phủ nó; dòng không có test chủ → thêm
test vào task phù hợp hoặc bỏ dòng (task thuộc phía `không viết test`: nêu lệnh kiểm có sẵn hoặc cách đọc diff thay cho test).

## Request chia part

Chỉ khi `design.md` gốc có `## Bảng part`. Bố cục: `parts/<nn>-<part-slug>/plan.md`, mỗi part một plan đủ header (`**Goal:**`, `**Spec:**`, `**Phủ AC:**` theo task, `**Kind:**`, `**Files:**`, `**Interfaces:**`) như plan thường; `plan.md` gốc là phần nền (tuỳ chọn) và chạy trước. Mọi dòng Kiểm thử của plan gốc (`**Kiểm thử:**`, `**Kiểm thử BE:**`, `**Kiểm thử FE:**`) và mục Global Constraints, Review Focus chạm tới part thì chép vào plan part, vì phiên part và reviewer của nó chỉ đọc plan part (thiếu header ở plan part thì part chạy như plan không header). Part không có `design.md` riêng chứa AC: AC chỉ khai ở `requirement.md`/`design.md` gốc (W20).

Nhóm song song khai ở cột Song song của Bảng part, không ở `**Song song:**` cấp task (P3). Luật interface giữa part:

- Interface dùng chung giữa part chỉ tạo ở `plan.md` gốc hoặc ở part mà part kia khai trong cột Phụ thuộc.
- Trong một nhóm, part cùng nhóm Song song không `Consumes` thứ mà part cùng nhóm `Produces` (P4, so tên trong backtick); part dùng interface của part khác phải khai Phụ thuộc và chạy sau.
- Tập file của part = hợp `**Files:**` mọi task của part; part cùng nhóm không ghi trùng file hay file chung (P1/P2).
- Task chờ artifact của part khác (`Consumes` tên mà part khác `Produces`) nằm ở part riêng khai `Phụ thuộc` part đó, hoặc mang dòng `**Chờ:** <tên part>` (vd `**Chờ:** 02-dispatch-scripts`) ngay dưới tiêu đề task. Thiếu cả hai thì `check-partition` báo P6 (chỉ cảnh báo; chuỗi Phụ thuộc tính cả bắc cầu; dòng `**Chờ:**` không có tên part sản xuất không tắt P6).

## Có tasks.md

Task trong `plan.md` trỏ ID task của `tasks.md` (vd `Task 3` ghi `Nguồn: UC01-BE-02`) thay vì tự chia lại; hai file dùng một
checkpoint duyệt. Không có `tasks.md` thì plan tự chia, không bắt buộc tạo thêm.
