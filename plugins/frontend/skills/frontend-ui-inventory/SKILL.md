---
name: frontend-ui-inventory
description: "Quét mã nguồn frontend đã có để ghi project-knowledge/ui-inventory.md: component dùng chung, token, import cấm, cấu hình ESLint đề xuất, sau khi duyệt bảng. Dùng khi người dùng muốn \"quét component dùng chung\", \"liệt kê UI đang dùng\", \"lập inventory UI\", \"cập nhật ui-inventory\". Không dùng khi dựng khung project mới → frontend-init; soát tái dùng UI trong PR → frontend-code-review; kiểm quy ước đặt tên → engineering-convention-enforce."
order: 12
title: "Frontend UI Inventory — Quét component dùng chung ra project-knowledge (recipe on-demand)"
runsIn: execute
invoke: per-request
---

# Frontend UI Inventory — Quét component dùng chung ra project-knowledge (recipe on-demand)

Recipe hướng dẫn agent **quét thư mục UI dùng chung** của một project React/TypeScript và ghi kết quả vào
`project-knowledge/ui-inventory.md`. File này là danh mục để agent FE dùng đúng component chung, thay vì dựng lại
hoặc import thẳng thư viện nền. Đây là **docs-only recipe**: không có script quét, dùng Grep, Glob và Read.

Phân công: `frontend-init` tạo khung rỗng cho project mới cùng các tài liệu khác; `frontend-code-review` soát việc
tái dùng UI trong một PR; skill này chỉ lập và cập nhật inventory.

## Tiền đề

- Dùng cho project frontend React/TypeScript, kể cả project mới vừa dựng từ `frontend-init` (chưa có mã, chưa có `package.json`). Chưa có thư mục UI dùng chung và chưa có `ui-inventory.md` thì chuyển sang chế độ khung rỗng (bước 2); `package.json` ở gốc nếu đã có.
- Đọc `project-knowledge/architecture.md` và `source-structure.md` nếu có; chúng là nguồn ưu tiên để biết thư mục UI dùng chung.

## Phạm vi

- **Làm:** quét mã nguồn; lập bảng theo [mẫu](references/ui-inventory.template.md); ghi `project-knowledge/ui-inventory.md`;
  đề xuất rule lint.
- **Không làm:** sửa mã nguồn; cài package hoặc chạy build, install; thêm script quét; soát tái dùng trong PR.

## Quy trình

### 1. Nạp ngữ cảnh

- Đọc `project-knowledge/architecture.md`, `source-structure.md` nếu có; ghi lại thư mục UI dùng chung mà chúng nêu.
- Đọc `project-knowledge/ui-inventory.md` nếu đã có: giữ lại chữ của `## Ghi chú của team` và cột `Dùng khi` đã được người duyệt sửa.
- Đọc `package.json`: lấy các package UI đã cài (vd `@mui/material`, `antd`, `@chakra-ui/react`, `@radix-ui/*`,
  `primereact`, `tailwindcss`). Tập này là **Lib nền**; không có `package.json` thì **Lib nền** để trống.

### 2. Xác định thư mục UI dùng chung

- Lấy thư mục từ `architecture.md`/`source-structure.md` nếu có.
- Không có, thử heuristic theo thứ tự: `src/components`, `src/shared/ui`, `packages/ui*`, `src/ui`.
- Có nhiều thư mục: quét tất cả và ghi chú từng thư mục trong bảng.
- Không thư mục nào tồn tại:
  - Nếu `project-knowledge/ui-inventory.md` **chưa có**: chuyển sang **chế độ khung rỗng**, ghi template với bảng trống, bỏ qua cổng ⏸ (bước 7).
  - Nếu **đã có**: dừng, không ghi file; báo người dùng thư mục không tìm thấy và hỏi đường dẫn đúng. Có đường dẫn thì quay lại bước 2 với đường dẫn đó và đi qua cổng ⏸ như quét lại.

### 3. Liệt kê component export

- Dùng Glob lấy file `.tsx`/`.ts` trong thư mục đã chọn, Grep dòng `export` có tên PascalCase, và đọc file `index.ts` nếu có.
- Mỗi component một hàng. **Import** là đường dẫn theo alias của project (đọc `tsconfig.json` mục `paths`) hoặc đường dẫn tương đối nếu không có alias.
- **Variant/props chính:** đọc kiểu props (`interface`/`type`) của component, ghi các prop quan trọng nhất.
- **Dùng khi:** suy từ tên và props, gắn `[giả định]` cho tới khi người duyệt sửa.
- **Thay cho:** ghi thư viện hoặc khuôn mà component này thay thế, nếu thấy trong mã nguồn.

### 4. Đếm chỗ dùng

- Với mỗi component, Grep `import` có tên đó từ đường dẫn Import, bỏ qua chính thư mục UI dùng chung.
- **Số chỗ dùng** là số file có import. Ghi cách đếm trong báo cáo (grep nào, phạm vi nào).

### 5. Tìm import trực tiếp thư viện nền

- Grep import từ các package ở **Lib nền** nằm ngoài thư mục UI dùng chung.
- Nếu một thư viện đã có wrapper trong thư mục UI dùng chung, ghi một dòng vào `## Cấm`:
  "không import trực tiếp `<package>`, dùng `<component>`".
- Thư viện chưa có wrapper thì không đưa vào `## Cấm`; ghi chú trong báo cáo.

### 6. Token và pattern trạng thái

- **Token:** đọc `tailwind.config.*`, file theme và biến CSS (`--ten: giá-tri` trong `:root`). Ghi tên, giá trị, nguồn.
- **Pattern trạng thái:** tìm component loading, empty, error trong thư mục UI dùng chung; ghi component nào đảm nhiệm từng trạng thái.
  Không có thì ghi "chưa có" trong từng dòng.

### 7. Cổng ⏸ và ghi file

- Trình bảng tóm tắt cho người dùng: số component, số hàng thay đổi so với file cũ, các dòng `[giả định]`, rule lint đề xuất.
- Chờ người dùng đồng ý trong chính lượt này rồi mới ghi. Không đồng ý thì dừng, không ghi.
- Ghi theo [mẫu](references/ui-inventory.template.md) vào `project-knowledge/ui-inventory.md`. Header: **Import gốc** là thư mục UI dùng chung,
  **Lib nền** là danh sách package, **Ngày quét** là ngày hôm nay, **Commit quét** là hash ngắn của `HEAD`.

### 8. Rule lint đề xuất

- Viết vào `## Rule lint đề xuất` đoạn config ESLint `no-restricted-imports` cho các mục ở `## Cấm`, và rule chặn literal màu hoặc giá trị spacing ngoài token nếu project có token.
- Chỉ ghi vào config ESLint của project khi người dùng đồng ý rõ trong lượt này. Plugin ESLint chưa cài thì chỉ đề xuất, không cài.

### 9. Quét lại

- Khi `ui-inventory.md` đã có: so bảng mới với bảng cũ, hiển thị phần thay đổi ở cổng ⏸ (bước 7).
- Giữ nguyên toàn bộ chữ của `## Ghi chú của team`, kể cả khi quét lại không tìm thấy gì để ghi.
- Component cũ không còn trong mã nguồn: đưa vào báo cáo để người duyệt quyết định xoá khỏi bảng.

## Ranh giới an toàn

- Chỉ đọc mã nguồn và cấu hình. Ghi duy nhất `project-knowledge/ui-inventory.md`; config ESLint chỉ khi người dùng đồng ý rõ trong lượt đó.
- Không cài package, không chạy install hay build, không sửa mã nguồn.
- Không đọc, in hay ghi file `.env`, khoá, credential.
- Cột `Dùng khi` suy đoán luôn gắn `[giả định]` cho tới khi người duyệt sửa.
- Cổng ⏸ trước khi ghi file, trừ chế độ khung rỗng ở bước 2 (chỉ khi `ui-inventory.md` chưa tồn tại).
- Không xoá `## Ghi chú của team` khi quét lại.
