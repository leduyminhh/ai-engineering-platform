---
name: frontend-implement
description: "Chuyển thiết kế có sẵn (HTML/CSS, Figma, ảnh) thành React component TypeScript đúng kiến trúc UI đã chọn; chỉ presentational, không nối API/data/route. Dùng khi người dùng muốn \"code React từ Figma\", \"dựng UI từ HTML có sẵn\", \"làm màn hình theo thiết kế\". Không dùng khi cần nối API thật → frontend-data-integration."
order: 2
title: "Frontend Implement — Sinh React component từ HTML/Figma/ảnh"
runsIn: execute
invoke: per-request
argument-hint: "[đường dẫn thiết kế | link Figma]"
sharedAssets: templates/architecture
---

# Frontend Implement — Sinh React component từ thiết kế (recipe on-demand)

Chuyển một thiết kế có sẵn thành **React component** bám kiến trúc + design-system của project. Skill này
là **hướng dẫn cách agent sinh code** (docs-only recipe), KHÔNG phải công cụ codegen. Recipe on-demand,
gọi khi cần.

## Tiền đề

- Project **đã chạy `frontend-init`** (có `project-knowledge/`: `architecture.md`, `design-system.md`,
  `component-map.md`, `code-convention.md`, `tech-stack.yml`, `ui-inventory.md`). Chưa có → đề nghị chạy `frontend-init`
  trước; hoặc chạy với giả định an toàn và **ghi rõ giả định** (fail-loud), không âm thầm bịa chuẩn.
  Giả định an toàn KHÔNG áp cho `ui-inventory.md`: thiếu file đó vẫn DỪNG theo Bước 0.
- Mọi bối cảnh nằm trong FILE. Con người giữ chốt: **duyệt diff trước merge/push** (protected branch: mỗi commit).

## Quy trình

### 0. Nạp context (đọc TRƯỚC khi sinh)
- Đọc `project-knowledge/ui-inventory.md` (component dùng chung đã có, mục Cấm). Thiếu file → DỪNG, đề nghị chạy skill `frontend-ui-inventory` trước; không dựng component khi chưa có inventory.
- Đọc `project-knowledge/`: **kiến trúc UI đã chọn** (`architecture.md` — Feature-Based / FSD / Micro-FE),
  `design-system.md` (design tokens + nguyên tắc UI), `component-map.md`, `code-convention.md`,
  `tech-stack.yml`.
- Dò **stack thật** từ `package.json`/config: React hay Next; **component library nào** (shadcn / MUI /
  antd / Chakra); có Tailwind + `tailwind.config` không; TypeScript; alias import (`@/...`).
- Đối chiếu blueprint kiến trúc ship kèm ở `architecture/react-<feature-based|fsd|micro-frontend>.template.md`
  để biết **cây `src/`, tầng/slice và import boundary** đích. Đây là nguồn quyết định "đặt file ở đâu".
- Kiểm API thư viện theo phiên bản thật trước khi gọi: theo mục "Kiểm nguồn" của skill `principles` (bản cài plugin: `core:principles`).

### 1. Chuẩn hoá đầu vào → "design intent"
Nhận diện dạng đầu vào rồi rút một mô tả trung gian (cấu trúc/layout + token quan sát + phần tử UI +
tương tác nhìn thấy) TRƯỚC khi sinh code. Cách rút cho từng dạng: xem
[references/input-adapters.md](references/input-adapters.md).
- **File HTML/CSS**, **Figma qua MCP/Dev Mode**, hoặc **ảnh/screenshot**. Với ảnh: đánh dấu rõ phần
  **ước lượng** (khoảng cách/màu/độ đo) để người duyệt kiểm mắt.
- Luôn map token quan sát → token chuẩn trong `design-system.md`; không chế token mới nếu đã có.
- **Nhận task `FE-UI` từ `tasks.md`** (do `engineering-task-breakdown` sinh, dạng "task `UC01-FE-01` trong
  `docs/requests/<...>/tasks.md`"): đọc **chỉ** mục chi tiết của task đó (anchor `<a id="uc01-fe-01">`) + mục của các
  task trong cột Phụ thuộc. Map: F2 → nguồn thiết kế đưa vào input adapter; F3 → component tái dùng/mới; F1 → tên
  màn hình/route chỉ để đặt tên + vị trí file, KHÔNG đăng ký route (cần route mới → nêu trong report); F4, F5, F7, F8
  → yêu cầu UI (4 trạng thái, form, phân quyền hiển thị, i18n/a11y/responsive); F6 là `N/A` (nối API
  thuộc task `FE-INT`); F9 → test render + interaction. AC + DoD của task là tiêu chí xong, "Lệnh verify" là lệnh phải
  chạy. Mục còn `[giả định]` ảnh hưởng thiết kế (nguồn thiết kế, component) → hỏi lại. Kết thúc: báo trạng thái đề
  xuất cho session chính; KHÔNG sửa `tasks.md`.

### 2. Map sang component
- Ưu tiên **tái dùng component-library** của project (Button/Card/Dialog/Table/Tabs…) trước khi tự dựng;
  phần không có trong lib mới dựng bằng Tailwind. Bảng map theo lib: [references/component-mapping.md](references/component-mapping.md).
- Map giá trị style quan sát → class Tailwind + token: [references/tailwind-token-map.md](references/tailwind-token-map.md).
- Form và validation: đọc [references/forms-and-validation.md](references/forms-and-validation.md) khi dựng form (schema, lỗi theo trường, a11y, chống double-submit).
- Auth/session, route guard, XSS/CSP: đọc `architecture/references/security-and-auth.md` khi UI có màn hình đăng nhập/quyền hoặc render HTML/URL ngoài.

### 3. Sinh component ĐÚNG kiến trúc
- **Đặt file đúng tầng/slice** theo kiến trúc đã chọn và **tôn trọng import boundary** (Feature-Based:
  presentational ở `features/<x>/components` không tự fetch/store, feature không cross-import ruột feature khác,
  mở qua public API `index.ts`; FSD: chỉ import xuống layer, không cross-import cùng layer, qua public API;
  Micro-FE: nội bộ remote theo FSD, không import ruột remote khác — qua module `expose` + `packages/*`).
  Blueprint ở `architecture/…` là chuẩn.
- **Tier tương tác** = presentational + cơ bản: `props` typed (interface/type) + state/handler nội bộ cho
  tương tác nhìn thấy (toggle/tab/form-control). **KHÔNG** fetch/API/route/global-store — chỗ cần dữ liệu
  để trống bằng `props` + `TODO` rõ ràng. Nối các chỗ đó với API thật là việc của skill
  `frontend-data-integration` (lượt sau). Chi tiết: [references/interaction-tiers.md](references/interaction-tiers.md).
- Tuân thủ `code-convention.md` tuyệt đối (đặt tên, cấu trúc, format).

### 4. Verify (Definition of Done)
Theo [references/fidelity-checklist.md](references/fidelity-checklist.md):
- Task tạo component dùng chung mới: cập nhật dòng tương ứng trong `project-knowledge/ui-inventory.md` ngay trong cùng task, khi `**Files:**` của task có file đó; chỉ thêm hoặc sửa dòng của component mới, không động vào `## Ghi chú của team`; cột `Dùng khi` của dòng mới gắn `[giả định]`.
- `tsc` + lint (`eslint-plugin-boundaries` / Steiger của kiến trúc) + build xanh.
- Fidelity self-check: cấu trúc, token, các state (hover/disabled/loading/empty), a11y cơ bản.
- Nêu rõ phần **ước lượng** (nhất là từ ảnh) — độ trung thực pixel không tự verify tuyệt đối được.
- Con người **duyệt diff** trước merge/push (protected branch: mỗi commit).

## Ranh giới an toàn

- Không nối data/API, không routing, không backend, không sinh test nghiệp vụ (chỉ component + tương tác cơ bản).
  Nối data/API → `frontend-data-integration`.
- Defer `code-convention.md` + `design-system.md` của project **tuyệt đối**; không chế design-system riêng.
- Chỉ chạm plugin `frontend`; blueprint kiến trúc quyết định tầng/slice + boundary.

## Ghi chú

- Chưa chạy `frontend-init` → thiếu `project-knowledge/`; đề nghị chạy `frontend-init` trước để có kiến
  trúc + design-system làm chuẩn, rồi mới gọi skill này.
- Nối dữ liệu/API thật là bước sau, dùng skill `frontend-data-integration` (container/page gọi data hook,
  đổ `props` vào component này).
