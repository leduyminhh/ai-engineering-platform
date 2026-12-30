# Auth, route guard, XSS và CSP cho frontend

Tài liệu dùng chung cho 3 kiến trúc (Feature-Based, FSD, Micro-FE). Quét bảo mật/OWASP sâu (dependency, secret, ASVS) vẫn route sang `engineering-quality-gate`; tài liệu này lo hướng dẫn cài đặt và dấu hiệu review.

## 1. Chủ sở hữu auth/session

- **Feature-Based:** session ở `lib/auth` + client-state phiên ở `stores/` (phần dùng chung, không mang nghiệp vụ domain); guard đặt ở `app/` (route).
- **FSD:** session ở `shared/auth` (hoặc provider của tầng `app`), guard ở `app`/`pages`; `entities`/`features` không tự gọi auth.
- **Micro-FE:** `apps/host/src/session` giữ auth/session và bơm user/flag xuống remote qua props/context; remote không tự lấy phiên, không hardcode quyền.
- Lưu token: ưu tiên cookie `httpOnly` (kèm `Secure`, `SameSite` phù hợp) hoặc cơ chế phiên backend đặt sẵn. Tránh lưu token dài hạn ở `localStorage`/`sessionStorage`; nếu project đang làm vậy thì ghi rủi ro XSS trong ADR/design, không hardcode secret/base URL vào code.

## 2. Route guard và phân quyền

- Trạng thái guard tường minh: `checking` (đang xác minh phiên) → `allowed` hoặc `redirect`; chưa biết phiên thì hiển thị loading/khung, không render nội dung bảo vệ trước rồi mới chuyển trang.
- Redirect tới login kèm `returnTo`: chỉ nhận đường dẫn tương đối nội bộ, chặn open redirect (URL tuyệt đối, `//host`, scheme lạ).
- Kiểm role/permission ở route và ẩn/disable hành động ở component; client guard chỉ là UX — server vẫn là biên quyết định quyền.
- 401 → gọi cơ chế đăng xuất/refresh của app (không tự quyết trong component); 403 → trang không có quyền, không lộ dữ liệu; logout phải xoá cache server-state (`queryClient.clear()` hoặc key scoped) và state nhạy cảm.
- Guard không thay kiểm dữ liệu đầu vào ở backend; không lưu quyết định phân quyền lâu dài trong localStorage.

## 3. XSS

- React mặc định escape: không dùng `dangerouslySetInnerHTML` với dữ liệu người dùng/chưa tin cậy; bắt buộc hiển thị HTML thô thì phải `sanitize` bằng thư viện được duyệt (vd DOMPurify) và ghi lý do, cấu hình allowlist.
- Kiểm protocol trước khi đưa URL vào `href`/`src`/redirect: chỉ nhận `https:`, `http:`, đường dẫn nội bộ hoặc `mailto:` khi cần; chặn `javascript:`, `vbscript:`, `data:` không cần thiết.
- Liên kết ngoài mở tab mới dùng `target="_blank"` kèm `rel="noopener noreferrer"`.
- Không nối chuỗi HTML/JS bằng tay (`innerHTML`, `eval`, `new Function`), không render thông điệp lỗi/máy chủ thô dưới dạng HTML.

## 4. CSP (Content Security Policy)

- Ưu tiên header HTTP từ server/hosting; dùng `<meta http-equiv="Content-Security-Policy">` chỉ khi SPA tĩnh không có quyền đặt header.
- Khởi đầu: `default-src 'self'`; `script-src` với nonce/hash khi SSR; `connect-src` khớp API; `img-src`/`style-src`/`font-src` theo nhu cầu thật. Tránh `unsafe-inline` và `unsafe-eval`; style inline nếu buộc thì ghi nợ rõ.
- Chuyển tiếp bằng `Content-Security-Policy-Report-Only` trước khi bật chặn; thu báo cáo, xử lý nguồn bị chặn trước khi enforce.
- CSP là lớp giảm thiệt hại, không thay escape/sanitize; khi thêm domain bên thứ ba phải nêu trong review và tài liệu cấu hình.

## 5. Biến `VITE_*` và source map (project Vite)

- Mọi biến `VITE_*` (hoặc tiền tố khai ở `envPrefix`) được đóng vào bundle lúc build, ai tải trang cũng đọc được: không đặt secret, API key riêng tư hay mật khẩu vào đó ([vite.dev](https://vite.dev/guide/env-and-mode)). Việc cần secret thì gọi qua backend.
- Secret đã nằm trong bundle đã phát hành coi như đã lộ: người dùng tự rotate, đổi tên biến chưa đủ. Trước khi đổi tên hay bỏ biến trên project đang chạy, rà mọi chỗ đọc `import.meta.env` và biến khai ở CI/hosting.
- `build.sourcemap` mặc định `false`. Build production giữ `false` hoặc `'hidden'`, không dùng `true` hay `'inline'` ([vite.dev](https://vite.dev/config/build-options#build-sourcemap)).
- `'hidden'` chỉ bỏ comment trỏ tới map, file `.map` vẫn được sinh: không phục vụ `.map` công khai (tải lên công cụ giám sát lỗi rồi xoá khỏi thư mục deploy, hoặc chặn ở server). Trước khi đổi, rà công cụ giám sát lỗi đang đọc map từ đâu.

## 6. Dấu hiệu review (cho `frontend-code-review`)

- Guard render nội dung khi phiên còn `checking`; `returnTo` nhận URL ngoài hoặc `//` (open redirect); kiểm role chỉ ở UI mà thiếu kiểm server; 401/403 xử lý sai hoặc lộ dữ liệu; logout không xoá cache.
- `dangerouslySetInnerHTML` không sanitize; URL nhận `javascript:`; thiếu `rel="noopener noreferrer"`; token/secret trong `localStorage` hoặc hardcode; thiếu CSP hay CSP có `unsafe-inline`/`unsafe-eval` tuỳ tiện.
- Secret trong biến `VITE_*`; `build.sourcemap` là `true` hoặc `'inline'` ở build production, hoặc file `.map` được phục vụ công khai.
- Khi finding chạm lỗ hổng thật (secret lộ, dependency CVE, input validation diện rộng) → ghi nhận và route sang `engineering-quality-gate`; không tự mở rộng thành security audit trong review UI.
