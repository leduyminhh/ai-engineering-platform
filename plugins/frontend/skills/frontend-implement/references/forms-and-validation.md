# Form và validation phía client

Tài liệu tham chiếu cho `frontend-implement` khi dựng form; `frontend-data-integration` nối submit và map lỗi trường từ server (`states-and-errors.md`).

## 1. Dò thư viện trước khi chọn cách làm

- Đọc `package.json` và `code-convention.md`: project đã có `react-hook-form`, `formik`, `zod`/`yup`/`valibot` hay component-lib form field chưa.
- Đã có thì dùng lại đúng thư viện + idiom của project. Chưa có thì dùng controlled input + hàm validate thuần trong `model`/hook; **không tự thêm dependency** — đề xuất thư viện và hỏi người dùng trước.
- Không chế validation schema song song ở nhiều nơi; một nguồn schema/rule cho mỗi form, type form suy ra từ schema nếu thư viện hỗ trợ.

## 2. Tầng đặt

- **Feature-Based:** form presentational ở `features/<x>/components`, schema/hàm validate ở `features/<x>/hooks` hoặc `utils`, submit qua `props.onSubmit(values)`.
- **FSD:** UI form ở segment `ui`, schema + logic validation ở segment `model`, mutation ở `api`; import trong slice qua `index.ts`.
- **Micro-FE:** nội bộ remote theo FSD; host không giữ form nghiệp vụ, chỉ bơm context/user nếu form cần.
- Presentational không gọi API/mutation; nơi gọi nhận `isSubmitting`/lỗi trường qua props.

## 3. Hành vi form

- Trạng thái: `idle` → `submitting` → `success`/`error`; giữ giá trị input khi lỗi; chỉ reset khi submit thành công có chủ ý.
- **Chống double-submit:** disable nút khi đang gửi hoặc form chưa hợp lệ; dùng trạng thái `pending` của mutation thay vì biến cục bộ trôi khỏi vòng đời.
- Validate khi blur/submit (hoặc theo mức AC yêu cầu), không bắn lỗi ngay khi người dùng vừa gõ ký tự đầu; lỗi client gộp với lỗi trường server (map theo tên trường).
- Submit lỗi mạng/5xx: hiện thông báo chung ở vùng ổn định, không xoá dữ liệu người dùng đã nhập; không hiển thị stack hay thông điệp máy chủ thô.
- Trường bị vô hiệu theo quyền/điều kiện phải nêu lý do hoặc giữ giá trị mặc định rõ ràng; không render trường ẩn rồi gửi kèm giá trị bất ngờ.

## 4. A11y cho lỗi

- Mỗi input có `<label>` liên kết (`htmlFor`/`id` hoặc `getByLabelText` được); lỗi gắn với trường bằng `aria-invalid` và `aria-describedby`.
- Thông báo lỗi trong vùng đọc được (`role="alert"`/`aria-live`) và có chữ cụ thể; không chỉ đổi màu viền.
- Sau submit lỗi, đưa `focus` về trường lỗi đầu tiên; thông báo lỗi tổng (nếu có) đặt ở vùng ổn định phía trên form.
- Hỗ trợ bàn phím: Enter submit đúng form, Escape đóng bộ chọn nếu có, thứ tự tab theo thứ tự đọc.

## 5. Test (bàn giao `frontend-testing`)

- Presentational: render + `userEvent` gõ/submit sai → thấy thông báo lỗi theo trường, `aria-invalid`, nút bị disabled; submit đúng → `onSubmit` nhận đúng giá trị.
- Container/tầng data: dùng `msw` trả 400/422 lỗi trường → lỗi hiện đúng trường; lỗi mạng/5xx → thông báo chung + nút thử lại; đang `pending` thì nút disable, bấm lần hai không phát request mới.
- Không assert state nội bộ hay số lần render; query theo role/label/text người dùng thấy.
