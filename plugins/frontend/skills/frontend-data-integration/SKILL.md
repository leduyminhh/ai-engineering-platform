---
name: frontend-data-integration
description: "Nối UI React đã dựng với API thật theo contract OpenAPI: type sinh từ contract, data hook TanStack Query ở container/page, đủ loading/error/empty, test bằng msw; lệch contract thì dừng và báo drift. Dùng khi người dùng muốn \"nối API\", \"nối dữ liệu cho page\", \"data hook\", \"thay mock bằng API thật\". Không dùng khi contract API chưa chốt → backend-api-contract."
order: 7
title: "Frontend Data Integration — Nối UI với API theo contract OpenAPI (recipe on-demand)"
runsIn: execute
invoke: per-request
sharedAssets: templates/architecture
---

# Frontend Data Integration — Nối UI với API theo contract (recipe on-demand)

Nối một UI đã dựng với API thật, lấy **contract OpenAPI** ở `docs/contracts/` làm nguồn sự thật giữa frontend và
backend. Skill này là **hướng dẫn cách agent làm** (docs-only recipe), KHÔNG phải công cụ codegen hay bộ code dựng
sẵn. Recipe on-demand, gọi khi cần.

Phân công với skill anh em: `frontend-implement` dựng component presentational + tương tác cơ bản và để chỗ trống
bằng `props` + `TODO`; skill này lấp chỗ trống đó bằng dữ liệu thật ở **container/page**; `frontend-testing` viết
test (msw); `backend-api-contract` chốt và kiểm drift contract.

## Tiền đề

- Project **đã chạy `frontend-init`** (có `project-knowledge/`: `architecture.md`, `code-convention.md`,
  `tech-stack.yml`) và đã có component cần nối. Thiếu → đề nghị chạy `frontend-init` / `frontend-implement` trước.
- Contract OpenAPI đã có ở `docs/contracts/` (thường `openapi.json`). Chưa có → xem cổng I1.
- Mọi bối cảnh nằm trong FILE. Con người giữ chốt: **chọn công cụ ở I2** và **duyệt diff trước merge/push**
  (protected branch: mỗi commit).

## Ranh giới an toàn (CLAUDE.md)

- KHÔNG sửa file trong `docs/contracts/`; contract lệch code hoặc thiếu endpoint → DỪNG, báo drift, chuyển
  `backend-api-contract`.
- KHÔNG viết tay type trùng với contract; KHÔNG gọi `fetch` / `axios` trực tiếp trong component.
- KHÔNG sửa component presentational ngoài việc thay chỗ `TODO` bằng props đã có sẵn kiểu; nối dữ liệu ở
  container/page.
- KHÔNG tự cài dependency (codegen, thư viện data, global store); đề xuất và HỎI. Thư viện data mới → ADR
  (`engineering-adr`).
- KHÔNG quyết định nơi lưu token hay luồng auth/refresh; chỉ map lỗi 401 thành trạng thái UI hoặc lỗi hook trả ra.
- KHÔNG hardcode API key/base URL vào component hay hook; lấy từ cấu hình môi trường sẵn có của project.
- KHÔNG thêm e2e (thuộc `frontend-e2e-testing`).
- Làm trên branch riêng (không `main`/`master`/`dev`/`develop`), 1 task = 1 commit; merge/push chỉ sau khi
  con người duyệt toàn bộ diff branch.

**Ngôn ngữ (bắt buộc):** mọi đầu ra hướng người dùng — bảng dò công cụ, kế hoạch, báo cáo, comment trong code
sinh ra — viết **tiếng Việt CÓ DẤU** (UTF-8). Báo cáo bằng số đo được (lệnh đã chạy, exit code, số endpoint đã
nối); không dùng "đảm bảo / an toàn tuyệt đối"; luôn nêu rủi ro còn lại.

## Quy trình

### 0. Nạp context (đọc TRƯỚC khi viết)

- Đọc `project-knowledge/ui-inventory.md` (component dùng chung đã có). Thiếu file → DỪNG, đề nghị chạy skill `frontend-ui-inventory` trước.
- Đọc `project-knowledge/`: `architecture.md` (Feature-Based / FSD / Micro-FE), `code-convention.md`,
  `tech-stack.yml`.
- Đối chiếu blueprint kiến trúc ship kèm ở `architecture/react-<feature-based|fsd|micro-frontend>.template.md` để
  biết tầng/slice và import boundary. Bảng đặt file: [references/data-layer-by-architecture.md](references/data-layer-by-architecture.md).
- Dò **stack thật** từ `package.json` và config: thư viện data (TanStack Query / SWR / RTK Query), codegen
  (openapi-typescript / orval / openapi-generator, gói npm `@openapitools/openapi-generator-cli`), `api-client` sẵn có (`lib/api-client.ts` hoặc `shared/api`),
  msw. Ghi lại phiên bản TanStack Query thật (chữ ký `useQuery` khác nhau giữa v4 và v5).
- Đọc các component được giao và liệt kê chỗ `TODO` / props còn thiếu dữ liệu do `frontend-implement` để lại.
- **Nhận task `FE-INT` từ `tasks.md`** (do `engineering-task-breakdown` sinh, dạng "task `UC01-FE-02` trong
  `docs/requests/<...>/tasks.md`"): đọc **chỉ** mục chi tiết của task đó + mục của các task trong cột Phụ thuộc
  (task `FE-UI` trong đó đã dựng component presentational; container/page nối dữ liệu do task `FE-INT` này tạo/sửa,
  KHÔNG sửa presentational ngoài thay `TODO`). Map: F6 → `operationId` + map lỗi theo bảng B7 của task `BE`
  liên quan; F4 → 4 trạng thái; F9 → test mock bằng msw. AC + DoD của task là tiêu chí xong, "Lệnh verify" là lệnh
  phải chạy. Mục còn `[giả định]` (endpoint, map lỗi) → hỏi lại. Kết thúc: báo trạng thái đề xuất cho session chính;
  KHÔNG sửa `tasks.md`.
- Kiểm API thư viện theo phiên bản thật trước khi gọi: theo mục "Kiểm nguồn" của skill `principles` (bản cài plugin: `core:principles`).
- Với auth/session, route guard, XSS/CSP (401/403, lưu token, URL/HTML): đọc `architecture/references/security-and-auth.md`.

### I1. Contract

Đọc contract ở `docs/contracts/`: xác nhận mọi endpoint cần dùng có trong `paths` và schema trong
`components.schemas`. Tìm bằng chứng contract đã qua drift-check gần nhất (report của `backend-api-contract` hoặc
bước Review của `workflow-feature`); không có bằng chứng → HỎI người dùng, không tự suy. Chi tiết:
[references/contract-and-codegen.md](references/contract-and-codegen.md).

**Đỏ khi:** chưa có contract, thiếu endpoint/schema cần dùng, hoặc đang drift → DỪNG, đề xuất
`backend-api-contract`.

### I2. Công cụ ⏸

Trình bảng "đã có / chưa có" cho: codegen, thư viện data, `api-client`, msw. Cái nào **đã có thì dùng lại**.

**Kiểm tương thích trước khi đề xuất.** Với mọi công cụ codegen ứng viên (`openapi-typescript`, `orval`,
`@openapitools/openapi-generator-cli`), kể cả công cụ người dùng đã nêu tên: đọc `peerDependencies` và `engines` của gói ở đúng phiên bản
định dùng (`npm view <gói>@<phiên bản> peerDependencies engines --json`), so với phiên bản TypeScript của project
(`package.json` và lockfile) và Node (`node --version`), rồi chạy thử như mục 2a của
[references/contract-and-codegen.md](references/contract-and-codegen.md). Ghi kết quả (lệnh, khai báo đã đọc, phiên bản
project, kết luận) vào ADR của công cụ; không có ADR cho công cụ thì ghi vào `design.md` (hoặc `requirement.md` khi cỡ thay đổi nhỏ không có `design.md`). Nếu workflow đã kiểm bước này
ở tài liệu trước G1, dùng lại kết quả đó.

Chưa có codegen → đề xuất `openapi-typescript` (chỉ sinh type, giữ hook viết mỏng theo template; hành vi công cụ chưa
kiểm bằng lệnh gắn `[Unverified]`) và HỎI. DỪNG chờ người dùng chọn; chưa được cài gì trước khi có câu trả lời.

**Đỏ khi:** peer hoặc `engines` của công cụ xung đột với TypeScript/Node của project → dừng, không cài, trình phương án (ghim
bằng `npx`, đổi công cụ hoặc phiên bản) cho người dùng chọn, chưa đặt ADR ở trạng thái Accepted trước khi họ chọn; thư
viện data mới → cần ADR trước khi dùng.

### I3. Không viết tay

- Type sinh từ contract đặt ở tầng shared (`lib/api/generated/` hoặc `shared/api/generated/`); mỗi `*.dto.ts` của
  feature chỉ là type alias chọn từ schema đã sinh, không viết lại tay.
- Mọi HTTP đi qua `api-client` của project; hook đặt đúng segment `api` theo kiến trúc; DTO → view model map ở
  biên (không map trong component).
- Kiểm: `grep -rnE "fetch\(|axios" src --include=*.tsx` trong thư mục component/container → 0 kết quả.

**Đỏ khi:** còn type viết tay trùng contract hoặc component gọi HTTP trực tiếp → sửa.

### I4. Trạng thái

Mỗi màn hình có đủ **loading / error / empty / success**; map lỗi 401 / 4xx / 5xx theo
[references/states-and-errors.md](references/states-and-errors.md). Container chuyển kết quả hook thành props cho
presentational; presentational không biết đến hook hay HTTP. Query key, cache, mutation/optimistic, phân trang và
đăng xuất: [references/server-state-advanced.md](references/server-state-advanced.md).

**Đỏ khi:** thiếu một trạng thái hoặc lỗi bị nuốt → bổ sung.

### I5. Xanh

- `tsc --noEmit`, lint (gồm `eslint-plugin-boundaries` / Steiger của kiến trúc), build phải xanh.
- Test bằng msw theo skill `frontend-testing`: mỗi container có test cho loading → success, lỗi 500 và trạng thái
  rỗng. Handler đặt theo endpoint thật ở segment `api` của slice. Dòng `Kiểm thử:` của prompt hoặc brief là
  `không viết test`: bỏ test msw này, không tạo file test, vẫn chạy lệnh kiểm có sẵn.
- Con người **duyệt diff** trước merge/push (protected branch: mỗi commit).

**Đỏ khi:** một lệnh đỏ → sửa trong đúng phạm vi; không nới test để qua.

### I6. Task TDD `có` (chỉ trong vòng task)

Áp khi dòng `**TDD:**` đầu brief là `có` (task `FE-INT` có TDD hiệu lực `có`). Task `**TDD:** không` giữ nguyên I1–I5: test msw viết sau như trên.

1. Bước 0 dò thêm vitest hoặc jest và msw; thiếu một trong hai → `status: blocked` kèm `questions[]`, không tự dựng khung test (cổng T1 của `frontend-testing`).
2. Tạo chữ ký rỗng trước: hook hoặc container export đúng tên, trả giá trị ban đầu, để test biên dịch và chạy được.
3. Viết test hook (`renderHook`) hoặc container (Testing Library) với handler msw của endpoint thật, tên test mang ID AC của `**Phủ AC:**`. Chạy một lệnh test hẹp (một file test) lấy từ dòng `Phạm vi` `fe` của `project-knowledge/quality-bar.md`, thiếu dòng thì dò theo `package.json`. Test phải đỏ vì assertion; đỏ vì lỗi import hay TypeScript thì sửa chữ ký rồi chạy lại. Ghi `tdd.red`: lệnh, `exit_code` khác 0, lý do đỏ.
4. Viết code hook hoặc container cho xanh, chạy lại đúng lệnh đó: kết quả là `tdd.green` (`exit_code: 0`). Rồi I4 và I5 như cũ.

## Report trả về

```yaml
result:
  summary: "<1–3 câu>"
  changes: { added: [], modified: [] }     # theo tầng: type sinh, api hook, container
  wiring:                                  # endpoint ↔ hook ↔ container
    - endpoint: "GET /invoices"
      hook: "useInvoices"
      container: "InvoiceListContainer"
  validation:
    - command: "<lệnh>"
      exit_code: 0
      status: passed       # passed | failed | not_run
      summary: "<số liệu>"
      reason: ""
  tdd:                                     # chỉ task TDD có (I6)
    red: { command: "<lệnh test hẹp>", exit_code: 1, status: failed, summary: "<đỏ vì assertion nào>" }
    green: { command: "<cùng lệnh>", exit_code: 0, status: passed, summary: "<số liệu>" }
  remaining_risks: []
  next_actions: []
```

## Rủi ro còn lại (luôn nêu)

- Test msw dựng từ contract; nếu BE thật khác contract, lỗi chỉ lộ ở tích hợp thật hoặc e2e.
- Công cụ codegen và TanStack Query có hành vi theo phiên bản; đối chiếu phiên bản thật của project.
- Kit chưa được pilot trên project React thật.
