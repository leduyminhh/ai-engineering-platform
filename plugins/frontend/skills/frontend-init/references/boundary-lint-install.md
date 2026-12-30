# Cài boundary lint từ cấu hình có sẵn

Tài liệu cho `frontend-init` (bước chọn kiến trúc): cài luật ép ranh giới import vào project đích theo đúng kiến trúc đã chốt. Công cụ chính là **`eslint-plugin-boundaries`** cho cả Feature-Based, FSD và Micro-FE (G1 P3b, 2026-12-30).

## 1. Chọn nguồn theo kiến trúc

| Kiến trúc đích | File nguồn (ship cùng skill tại `architecture/references/`) | Ghi chú |
|---|---|---|
| Feature-Based | `eslint-boundaries.feature-based.jsonc` | Dùng biến thể B (`boundaries/element-types` + `boundaries/entry-point`); luật `shared → features → app`, cấm cross-import feature |
| FSD | `eslint-boundaries.fsd.jsonc` | Bổ sung luật layer cho `eslint`; khuyến nghị kèm `steiger.config.js` |
| Micro-FE | `eslint-boundaries.fsd.jsonc` cho từng `apps/<remote>` | Remote nội bộ theo FSD; ghi chú ranh giới `packages/*` trong `project-knowledge/architecture.md` |

Dự án không dùng ESLint: ghi lý do vào báo cáo, không tạo file, không đề xuất cài thay thế.

## 2. Dò stack thật trước khi ghi

- Đọc `package.json` để biết phiên bản ESLint, có `eslint-plugin-boundaries` chưa, và alias `@/*` trong `tsconfig.json`.
- Phát hiện kiểu cấu hình ESLint: flat (`eslint.config.js` / `.mjs` / `.cjs` / `.ts`) hay legacy (`.eslintrc*` hoặc khóa `eslintConfig` trong `package.json`).
- Thiếu plugin: nêu lệnh cài đề xuất (`npm i -D eslint-plugin-boundaries`). **Không tự cài package**; chưa được đồng ý thì dừng ở đề xuất.

## 3. Cổng đồng ý trước khi sửa cấu hình

- Hỏi người dùng rõ trước khi tạo hoặc sửa cấu hình ESLint; chỉ làm khi người dùng **đồng ý** trong lượt này.
- Chưa có cấu hình: tạo file đúng định dạng dự án đang dùng (không tạo cả hai). Đã có: chỉ thêm khối boundary, giữ nguyên plugin/rule khác.
- Không đè `## Rule lint đề xuất` và các rule riêng của `frontend-ui-inventory`; nếu trùng tên rule, giữ bản của `frontend-ui-inventory` hoặc hỏi để hợp nhất.

## 4. Chuyển khối JSONC sang cấu hình thật

- Flat config: import `boundaries` từ `eslint-plugin-boundaries`, đặt `settings['boundaries/elements']` và rule `boundaries/element-types`/`boundaries/entry-point` trong block áp cho `src/**`; giữ các block khác của project.
- Legacy (`.eslintrc`): thêm `plugins: ['boundaries']`, `settings` và `rules` tương ứng; không đổi `parser`/`extends` đang có.
- Giữ đúng `default: 'disallow'` và danh sách `allow` theo file nguồn; với Feature-Based thêm một dòng `rules` cho mỗi feature thật trong `src/features/` khi dùng biến thể theo đường dẫn, còn biến thể `eslint-plugin-boundaries` tự nhận `src/features/*`.
- Nếu dự án mới chưa có `src/features/`, vẫn giữ pattern cho thư mục; feature thêm sau không cần sửa rule.
- Giới thiệu dần: dự án đang có vi phạm thì đặt `warn` trước rồi nâng `error` theo lộ trình ghi trong báo cáo, không nới rule để "cho qua".

## 5. Ghi nhận và báo cáo

- Ghi file đã tạo/sửa (đường dẫn + định dạng flat/legacy), lệnh kiểm đề xuất (`npx eslint src` hoặc `npm run lint`) và plugin còn thiếu vào báo cáo cuối của `frontend-init`.
- Cập nhật `project-knowledge/tech-stack.yml` (mục ESLint/boundary tool) và một dòng trong `project-knowledge/architecture.md` nếu đã cài thành công.
- Không sinh mã ứng dụng, không tự chạy `npm install`, không sửa `eslint-boundaries.*.jsonc` tại chỗ của skill.
