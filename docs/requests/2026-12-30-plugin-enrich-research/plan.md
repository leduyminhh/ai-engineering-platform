# Làm giàu plugin theo 16 khoảng thiếu Implementation Plan

> **For agentic workers:** thực thi plan này bằng skill `plan-execution` (bản cài plugin: `core:plan-execution`), từng task theo vòng task. Step dùng checkbox (`- [ ]`) để theo dõi.

**Goal:** đưa 16 quy tắc B1–B4, F1–F6, E1–E6 vào skill và template có sẵn, mỗi quy tắc có pin giữ.
**Architecture:** nội dung Markdown chiếu sang 4 provider; dài thì đặt ở `references/`, thân skill và workflow chỉ trỏ.
**Tech Stack:** Markdown, Node ESM (pin test), không thêm dependency.
**Spec:** design.md
**Kiểm thử:** TDD
**Requirement:** requirement.md

Task nằm ở plan của từng part: [01-backend](parts/01-backend/plan.md), [02-frontend](parts/02-frontend/plan.md), [03-engineering](parts/03-engineering/plan.md). Plan gốc không có task riêng.

## Bản đồ file
| File | Trách nhiệm | Task |
|---|---|---|
| `test/content/88-gaps-backend.pin.mjs` | pin AC1.x | 01-backend |
| `test/content/89-gaps-frontend.pin.mjs` | pin AC2.x | 02-frontend |
| `test/content/90-gaps-engineering.pin.mjs` | pin AC3.x | 03-engineering |

## Bước kết thúc (sau khi ba part xong)
Phiên chính làm sau khi gộp part (AC4.1, AC4.2):

1. Cập nhật spec sống theo `## Ảnh hưởng spec` của design (câu chữ lấy ở dòng `>`), theo `branch-finish` bước 2–4.
2. Bump một lần mỗi manifest: `plugins/backend` 1.25.0 → 1.26.0, `plugins/frontend` 1.20.0 → 1.21.0, `plugins/engineering` 2.27.2 → 2.28.0, `core` 1.63.2 → 1.64.0, `workflows` 3.30.0 → 3.31.0.
3. `npm run build`, `node cli/lib/versions.mjs --lock`, rồi `npm test` chia song song.

Part không sửa `.manifest.json` và không ghi lock, nên ba part không đụng file chung.

## Global Constraints
- Không chép câu chữ từ repo ngoài; viết tiếng Việt có dấu, UTF-8 không BOM, LF.
- Không sửa `description` của skill, không thêm skill, agent, dependency, cổng duyệt.
- Khẳng định về framework có link tài liệu chính thức, hoặc gắn `[Unverified]`. Mẫu mã không chạy được trong repo thì gắn `[Unverified]`.
- Không nới trần hay hạ ngưỡng của test nào. Trần: description tổng 18.500, floor 48.000, `SKILL.md` 12.000 ký tự (ngoại lệ ở `test/skill-size.lock.json`).
- Chỉ part `03-engineering` sửa `core/` và `workflows/`.
- Part không chạy `node cli/lib/versions.mjs --lock`; test version (`60-versions`) đỏ trong part là dự kiến.

## Review Focus
1. Trần sát: `workflow-security-review` còn 1 ký tự, `workflow-performance` còn 11, `finish.md` 17.280/17.500, `data-access.md` và `exceptions-i18n.md` ≤ 150 dòng. Test: `71-skill-size`, `85`, `86`, `87` (part 01 task 1–2, part 03 task 2–4).
2. Câu bị gọn trong `WORKFLOW.md` đang được pin cũ giữ. Test: cả nhóm `node test/validate.mjs` ở part 03 task 3.
3. Dòng trỏ chéo skill hoặc plugin hỏng sau build. Test: `20-build`, `81-references` ở task cuối mỗi part.
4. Khẳng định framework sai hoặc thiếu nguồn: pin đòi link hoặc `[Unverified]`; reviewer đối chiếu với mục "Đã đối chiếu" của design.
