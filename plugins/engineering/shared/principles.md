# Nguyên tắc riêng — Engineering Practices

> Phần này BỔ SUNG cho `core/principles/` (4 nguyên tắc cốt lõi, 3 tầng tài liệu,
> ranh giới an toàn nền, nguồn sự thật nền). Chỉ mô tả phần ĐẶC THÙ của plugin.

## Bản chất plugin
Đây là các capability **opt-in, xuyên suốt (cross-cutting)** — KHÔNG thuộc pipeline bắt buộc của
plugin nào, KHÔNG có thứ tự chạy ép buộc. Gọi từng skill khi cần. 15 skill xếp theo 6 nhóm của vòng đời một
thay đổi; nhãn nhóm đứng đầu `title` và `order` đi theo thứ tự bảng:

| Nhóm | Skill | Dùng khi |
|---|---|---|
| [Đặc tả] | `engineering-spec-writing`, `engineering-api-research`, `engineering-adr`, `engineering-diagram` | làm rõ yêu cầu, tra dịch vụ ngoài, ghi quyết định kiến trúc, vẽ sơ đồ |
| [Kế hoạch] | `engineering-plan-writing`, `engineering-task-breakdown` | chia việc: `plan.md` cho agent, `tasks.md` cho người |
| [Khi code] | `engineering-tdd`, `engineering-debugging` | viết test đỏ trước, điều tra nguyên nhân gốc trước khi sửa |
| [Chất lượng] | `engineering-quality-gate`, `engineering-convention-enforce` | quét chất lượng, bảo mật và quy ước |
| [Project có sẵn] | `engineering-codebase-onboarding`, `engineering-spec-backfill`, `engineering-repo-audit` | tiếp nhận repo đã có code |
| [Viết] | `engineering-writing-style`, `engineering-release-notes` | văn bản cho người đọc, changelog và release notes |

Tiếp nhận project có sẵn: muốn gì thì dùng skill nào

| Muốn có | Skill |
|---|---|
| README từng module + `project-knowledge/` | `engineering-codebase-onboarding` |
| Spec sống ban đầu trong `docs/specs/` | `engineering-spec-backfill` |
| Xếp hạng rủi ro của repo, có evidence | `engineering-repo-audit` |

Nhóm Đặc tả, Kế hoạch, Project có sẵn và Viết chỉ ghi tài liệu, không sinh mã nguồn cho project.
`engineering-tdd` và `engineering-debugging` dẫn việc viết test và sửa code; `engineering-quality-gate` áp fix cho lỗi
rõ ràng khi người duyệt diff; `engineering-convention-enforce` chỉ đọc mặc định. Không skill nào đụng CLI/adapter/engine.
Skill được kèm **script kiểm tra/xuất tất định** (vd `task-breakdown/scripts/check-tasks.mjs`)
chỉ khi thoả cả 3 điều kiện: (1) chỉ dùng built-in của runtime, không phụ thuộc ngoài; (2) chỉ đọc input và ghi
file đầu ra được chỉ định, không sửa mã nguồn project; (3) skill vẫn chạy được bằng hướng dẫn thủ công khi không có
runtime. Tiền lệ: `core:git-workflow` kèm `scripts/test-commit-message-encoding.ps1`.

## Ranh giới đặc thù
- **Defer** `code-convention.md` và `project-knowledge/` cho skill init/plugin nghiệp vụ lo — plugin
  này ĐỌC chúng làm ràng buộc, KHÔNG dựng lại.
- **Con người giữ chốt:** duyệt **diff** (quality-gate), duyệt **spec** (spec-writing), duyệt **use case + bảng task** (task-breakdown), xác nhận
  **protected path** trước khi ghi `docs/diagram/` (diagram). Không tự commit.
- **Không** nhập/in/log token/secret; token đi qua **biến môi trường**, chỉ nêu tên biến; mask giá
  trị secret trong mọi output; không đọc/sửa ngoài scope người dùng nêu.

## Agent & workflow
Agent (subagent gói skill) **không** commit/push/tạo PR, và **không** gọi agent khác — chỉ workflow ở
session chính điều phối và gọi `core:git-workflow` sau checkpoint người duyệt. Mọi khẳng định "đã chạy /
đã pass" phải kèm evidence (`file:line`, exit code, command); thiếu evidence thì ghi `not_run` + lý do,
KHÔNG được báo hoàn thành.

## Ngôn ngữ đo được
Mọi kết luận dùng ngôn ngữ **đo được** (đếm được, có `file:line`/CVE/CVSS/tiêu chí kiểm được) và
LUÔN nêu **residual risk**. KHÔNG tuyên bố "chặn / đảm bảo / loại bỏ / sửa triệt để" — findings/spec/
diagram phản ánh dữ liệu tại thời điểm làm, có thể sót.
