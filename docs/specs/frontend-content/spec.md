# Spec: frontend-content

Cập nhật: 2026-12-30

## Mục đích

Gom các nội dung hướng dẫn làm giàu của plugin `frontend` (boundary lint, form/validation, bảo mật phía client, kiểm UI bằng ảnh/axe, server-state nâng cao) để agent frontend dùng chung một cách nhất quán giữa các skill.

## Phạm vi

- Gồm: `frontend-init` cài boundary lint; form và validation phía client; auth, route guard, XSS/CSP; đối chiếu screenshot Figma, axe và visual regression; server-state nâng cao và map lỗi trường; error boundary, biến môi trường và source map, a11y mức trang, hiệu năng render, state ở URL.
- Không gồm: quét bảo mật sâu (`engineering-quality-gate`); quy ước đặt tên và cấu trúc skill (`skill-quality`); test e2e ngoài các hướng dẫn kiểm ảnh/a11y.

## Yêu cầu

- **frontend-content/R1** — `frontend-init` có reference cài boundary lint từ `eslint-boundaries.feature-based.jsonc` với `eslint-plugin-boundaries` cho cả ba kiến trúc, phát hiện ESLint flat/legacy, hỏi trước khi sửa config và không tự cài package; ARD, template, jsonc và `boundary-tooling.md` thống nhất một công cụ. Nguồn: [2026-12-30-frontend-enrich](../../requests/2026-12-30-frontend-enrich/design.md) (thêm)
- **frontend-content/R2** — `frontend-implement` có reference form/validation phía client (không tự thêm dependency, lỗi theo trường kèm `aria-invalid`/`aria-describedby`, khoá submit khi pending) và map lỗi trường 400/422 từ server vào form state ở `frontend-data-integration`. Nguồn: [2026-12-30-frontend-enrich](../../requests/2026-12-30-frontend-enrich/design.md) (thêm)
- **frontend-content/R3** — Plugin có reference `security-and-auth.md` nêu chủ sở hữu auth/session theo kiến trúc, quy tắc lưu token, hành vi route guard và dấu hiệu XSS/CSP, kèm dấu hiệu review trong `review-dimensions.md`. Nguồn: [2026-12-30-frontend-enrich](../../requests/2026-12-30-frontend-enrich/design.md) (thêm)
- **frontend-content/R4** — `frontend-e2e-testing`, `frontend-manual-check` và `fidelity-checklist.md` hướng dẫn đối chiếu screenshot với Figma, chạy axe khi có công cụ, dùng `toHaveScreenshot` cho visual regression và ghi `not_run`/`chưa kiểm` khi thiếu công cụ. Nguồn: [2026-12-30-frontend-enrich](../../requests/2026-12-30-frontend-enrich/design.md) (thêm)
- **frontend-content/R5** — `frontend-data-integration` có reference server-state nâng cao: query key, `staleTime`/`gcTime`, invalidation, optimistic update kèm rollback, phân trang/infinite query/prefetch, cache gắn phiên và huỷ request, cách test bằng msw. Nguồn: [2026-12-30-frontend-enrich](../../requests/2026-12-30-frontend-enrich/design.md) (thêm)
- **frontend-content/R6** — nội dung frontend nêu error boundary và lỗi tải chunk, biến `VITE_*` và source map, lint `react-hooks` và `jsx-a11y`, trạng thái lọc/tab/trang ở URL. Nguồn: [2026-12-30-plugin-enrich-research](../../requests/2026-12-30-plugin-enrich-research/design.md) (thêm)
- **frontend-content/R7** — review và checklist frontend soát a11y mức trang theo WCAG 2.2, request waterfall, tải lười, component khai trong component và transition. Nguồn: [2026-12-30-plugin-enrich-research](../../requests/2026-12-30-plugin-enrich-research/design.md) (thêm)

## Lịch sử

| Ngày | Request | ID | Thêm/đổi/bỏ |
|---|---|---|---|
| 2026-12-30 | [2026-12-30-frontend-enrich](../../requests/2026-12-30-frontend-enrich/design.md) | frontend-content/R1 | thêm |
| 2026-12-30 | [2026-12-30-frontend-enrich](../../requests/2026-12-30-frontend-enrich/design.md) | frontend-content/R2 | thêm |
| 2026-12-30 | [2026-12-30-frontend-enrich](../../requests/2026-12-30-frontend-enrich/design.md) | frontend-content/R3 | thêm |
| 2026-12-30 | [2026-12-30-frontend-enrich](../../requests/2026-12-30-frontend-enrich/design.md) | frontend-content/R4 | thêm |
| 2026-12-30 | [2026-12-30-frontend-enrich](../../requests/2026-12-30-frontend-enrich/design.md) | frontend-content/R5 | thêm |
| 2026-12-30 | [2026-12-30-plugin-enrich-research](../../requests/2026-12-30-plugin-enrich-research/design.md) | frontend-content/R6 | thêm |
| 2026-12-30 | [2026-12-30-plugin-enrich-research](../../requests/2026-12-30-plugin-enrich-research/design.md) | frontend-content/R7 | thêm |
