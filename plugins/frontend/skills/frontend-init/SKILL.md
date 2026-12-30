---
name: frontend-init
description: "Khởi tạo cấu trúc nền cho frontend project (web app/SPA): project-knowledge, docs/, CLAUDE.md, layout src/; chỉ scaffold tài liệu; chạy một lần. Dùng khi người dùng muốn \"khởi tạo frontend\", \"scaffold web app/SPA\", \"app React mới\", \"chọn Feature-Based hay FSD\". Không dùng khi đã có mã nguồn React → frontend-migrate-architecture."
order: 1
title: "Frontend Init — Khởi tạo cấu trúc frontend project"
runsIn: plan
invoke: once
disable-model-invocation: true
sharedAssets: templates/architecture
---

# Frontend Init — Khởi tạo cấu trúc frontend project

Skill tạo bộ khung TÀI LIỆU nền (cầu nối Cowork→Code) cho một FRONTEND project (web app/SPA
component-based). Chạy MỘT LẦN khi bắt đầu project mới. CHỈ scaffold tài liệu — KHÔNG sinh code
skeleton.

## Tiền đề
- Project mới hoặc chưa có cấu trúc. Nếu đã tồn tại: KHÔNG ghi đè — báo lại (trừ `.gitignore`, xem bước 2).
- Mọi bối cảnh nằm trong FILE. Con người giữ 2 chốt: chọn phương án UX/IA + duyệt diff.

## Quy trình

### 1. Khung chung (idempotent)
Copy nguyên cây `templates/` (đi kèm skill) vào gốc project, skip file đã có. Template `project-knowledge/`, `docs/requests/_TEMPLATE/` và `docs/decisions/_TEMPLATE.md` do skill core `artifact-templates` cung cấp, đã sinh sẵn vào cây này:
- `CLAUDE.md`, `README.md`
- `project-knowledge/` (project-overview, domain-context, architecture, source-structure,
  code-convention, tech-stack)
- `docs/requests/_TEMPLATE/` (requirement, design, plan), `docs/contracts/`
- `docs/decisions/` (_TEMPLATE, 0001, 0002-code-convention)
- `src/shared/`, `tests/`

Nếu project CHƯA có `AGENTS.md`: copy `AGENTS.template.md` (đi kèm skill) → `./AGENTS.md`. Đã
có thì giữ nguyên.

### 2. `.gitignore` (ngoại lệ có chủ đích của "chỉ thêm file chưa có")
Mục đích: artefact đo và build không lọt vào git. Chỉ thêm dòng còn thiếu; không ghi đè, không sửa, không xoá dòng có sẵn.
- Đã có `./.gitignore`: với mỗi dòng `.playwright-mcp/`, `perf/**/results/`, `dist/` chưa có nguyên văn trong file, thêm vào cuối file. Không thêm `node_modules/`. "Chưa có nguyên văn" = so khớp từng dòng đầy đủ sau khi trim khoảng trắng đầu/cuối. Dòng cuối của file không kết thúc bằng xuống dòng thì xuống dòng trước khi thêm.
- Chưa có `./.gitignore`: tạo file với bốn dòng `.playwright-mcp/`, `perf/**/results/`, `dist/`, `node_modules/`.
- Nếu stack chốt ở bước 3 ghi build ra thư mục khác (ví dụ `.next/`): thêm dòng thư mục build đó sau khi chốt stack (chỉ thư mục output build, không phải `src/` hay thư mục chứa mã).
- Không thêm dòng liên quan env hay secret.
- Báo người dùng từng dòng đã thêm; nếu không thêm dòng nào thì báo đã đủ.

### 3. Hỏi thông tin nền + chọn kiến trúc + điền project-knowledge
- HỎI **framework** (React / Khác — mặc định React) + domain + **kiểu kiến trúc UI**. Bộ đích gồm
  **Feature-Based** (nhóm theo domain, ranh giới mềm — **mặc định**, app nhỏ/vừa một team), **FSD**
  (Feature-Sliced Design — layer/slice/segment + public API, app lớn/nhiều domain) và **Micro-Frontend**
  (host + remotes qua Module Federation, deploy độc lập — đa team; mỗi remote nội bộ = FSD). ĐỌC
  `architecture/ARD.md` (selector) để đánh giá dự án rồi chọn mức đơn giản nhất đủ dùng.
- Dùng blueprint tương ứng ship kèm skill ở `architecture/react-<feature-based|fsd|micro-frontend>.template.md`
  làm chuẩn cấu trúc: điền `project-knowledge/architecture.md` + `source-structure.md` theo cây `src/`,
  Dependency Rule và ranh giới tầng/slice của template đã chọn; `code-convention.md`, `tech-stack.yml` theo
  stack (mặc định Tailwind + component-lib). KHÔNG copy skeleton code — chỉ mô tả cấu trúc.
- Ghi ADR cho quyết định lớn (framework, kiểu kiến trúc UI) vào `docs/decisions/`.
- Cài boundary lint theo kiến trúc đã chốt (khi project dùng ESLint): đọc `references/boundary-lint-install.md`; chỉ tạo/sửa cấu hình ESLint khi người dùng đồng ý, không tự cài package, không ghi đè rule của `frontend-ui-inventory`.
- Khi project có đăng nhập/phân quyền hoặc cần XSS/CSP: đọc `architecture/references/security-and-auth.md` để ghi cách giữ phiên, route guard và CSP vào `project-knowledge/architecture.md` + ADR.

### 4. Tài liệu đặc thù frontend (nhẹ)
- `project-knowledge/design-system.md`: design tokens + nguyên tắc UI (mô tả, không code).
- `project-knowledge/component-map.md`: cây component/màn hình dự kiến (mô tả).
- `project-knowledge/ui-inventory.md`: khung rỗng qua skill `frontend-ui-inventory` (chế độ khung rỗng; project mới chưa có thư mục UI dùng chung nên không qua cổng ⏸). Chỉ khi framework ở bước 3 là React (skill chỉ phủ React/TypeScript; framework Khác thì bỏ dòng này và báo người dùng) và file chưa có; đã có thì giữ nguyên.

### 5. Sau khi tạo
1. Liệt kê cây thư mục đã tạo.
2. Hướng dẫn: mỗi yêu cầu mới copy `docs/requests/_TEMPLATE/` → `docs/requests/<yyyy-mm-dd>-<ten-ngan>/`;
   mỗi quyết định tạo ADR mới đánh số tiếp.
3. Hỏi người dùng domain + mô hình dữ liệu để điền `project-knowledge/`.
4. KHÔNG viết code thực thi — mới chỉ scaffold.

## Ranh giới an toàn

- Cấu trúc đã tồn tại → KHÔNG ghi đè, báo lại; khi copy `templates/` chỉ thêm file chưa có.
- `.gitignore` là ngoại lệ có chủ đích của cả "chỉ thêm file chưa có" lẫn "chỉ scaffold tài liệu" (file cấu hình, không phải tài liệu hay code): chỉ thêm dòng còn thiếu, không ghi đè và không xoá dòng có sẵn. Khác `frontend-performance` (không tự sửa `.gitignore`, chỉ đề xuất): skill này chỉ chạy khi người dùng chủ động gọi.
- CHỈ scaffold tài liệu: KHÔNG copy/sinh skeleton code, KHÔNG viết code thực thi.
- Con người chốt phương án UX/IA và duyệt diff.
