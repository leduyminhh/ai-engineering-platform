# Đối chiếu Figma, axe và visual regression

Tài liệu tham chiếu cho `frontend-e2e-testing`, **đọc khi** AC có đối chiếu giao diện, kiểm a11y hoặc khi project đã có
Playwright/axe. Tất cả công cụ dưới đây chỉ dùng khi project **đã có** hoặc người dùng **duyệt cài** (quy tắc E-r7);
thiếu thì ghi `not_run`/`chưa kiểm` kèm lý do, **không tự cài** package hay tải browser.

## 1. Screenshot đối chiếu Figma

- Chụp screenshot cùng **viewport**/breakpoint, **trạng thái** (loading/rỗng/lỗi/thành công), theme và dữ liệu seed như
  thiết kế Figma; không so một ảnh desktop với thiết kế mobile.
- So **layout, hệ phân cấp, khoảng cách, token** màu/typography/spacing; sai lệch ghi rõ ảnh + vị trí.
- Phần đánh giá bằng mắt (độ lệch vài pixel, màu sát nhau) ghi **`[ước lượng]`**, không trình bày như số đo.
- Ảnh walkthrough/tay lưu ngoài git ở `.aip/runs/<request>/<part>/ui-check/`; ảnh baseline e2e chỉ nằm trong repo
  nếu project đã có chính sách baseline và đã được người duyệt.
- Thiếu trình duyệt/công cụ chụp → `not_run` (e2e) hoặc `chưa kiểm` (checklist) kèm lý do.

## 2. Axe (a11y tự động)

- Dùng `@axe-core/playwright` trên vài trang/state chính khi project đã có Playwright; component test có thể dùng
  `jest-axe`/`vitest-axe` nếu runner hỗ trợ (tuỳ chọn, không bắt buộc).
- Mức độ: `serious`/`critical` chặn (FAIL); `moderate`/`minor` ghi nợ có danh sách, không bỏ im lặng.
- Loại trừ phần tử ngoài phạm vi phải ghi lý do rõ; **không tắt rule** để test qua.
- Axe chỉ bắt một phần lỗi a11y: vẫn phải kiểm bàn phím, thứ tự focus, đọc màn hình theo walkthrough/review.
- Ví dụ nhanh (khi đã có `@axe-core/playwright`):
  ```ts
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))).toEqual([]);
  ```

## 3. Visual regression

- Dùng `expect(page).toHaveScreenshot('ten.png')` (hoặc `toHaveScreenshot` trên một khối ổn định) trong Playwright.
- Tắt `animation`/caret, cố định viewport, font, timezone, locale và dữ liệu seed; chụp phần tử ổn định, tránh
  ảnh toàn trang có đồng hồ/ngày động.
- **baseline** nằm trong repo và chỉ cập nhật sau khi người duyệt xem diff ảnh (`--update-snapshots` không chạy mù).
- `maxDiffPixelRatio` để nhỏ và có lý do; nới ngưỡng phải ghi chú.
- Chỉ chạy **local/test**; không trỏ staging/production. Kết quả render khác nhau theo máy (font, GPU) → ghi rõ môi
  trường và ưu tiên baseline sinh trong cùng container/CI.
- Thiếu Playwright/dependency → `not_run` + lý do, không tự cài.

## 4. Ghi báo cáo

- Mỗi kiểm ghi lệnh đã chạy, exit code, số ảnh/vi phạm axe; mục không chạy ghi `not_run`/`chưa kiểm` kèm điều kiện
  thiếu để người đọc thấy khoảng trống, không để trống.
