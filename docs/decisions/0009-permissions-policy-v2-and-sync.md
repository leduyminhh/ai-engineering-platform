# ADR-0009: Policy quyền v2, lệnh `aip permissions sync` và nhận diện bản aip sinh theo tập hợp

- Trạng thái: Accepted
- Ngày: 2026-12-17
- Người quyết định: chủ repo chốt Status; request [2026-12-16-permissions-standardization](../requests/2026-12-16-permissions-standardization/design.md)

## Bối cảnh và vấn đề

`aip init --full` chỉ ghi khối `permissions` khi `.claude/settings.json` chưa có, nên project cũ không bao giờ nhận rule mới của policy. `aip mode` nhận ra bản do aip sinh bằng cách so byte, nên đổi thứ tự phần tử hay thêm một khoá của policy là file bị coi là sửa tay.

## Yếu tố quyết định

- Không mất rule hay khoá của người dùng khi cập nhật.
- Cập nhật được project cũ mà không xoá file.
- Không nới quyền ngoài ý người dùng: lệnh ghi cấu hình quyền do agent chạy vẫn đi qua cổng của hook.
- Không dựa vào hành vi Claude Code chưa kiểm khi chưa có gì chứng minh.

## Các phương án

1. **A. Policy v2 + `aip permissions sync` + nhận diện theo tập hợp (đã chọn).** Giữ rule và khoá người dùng, in diff trước khi ghi, `--dry-run`, `status` chỉ đọc. Không port `defaultMode`, `denyInsteadOfPrompting`, `disableBypassPermissionsMode`.
   - Ưu: cập nhật được project cũ, không ghi đè.
   - Nhược: `allow` khớp theo tiền tố [Unverified] nên chỉ giữ 8 lệnh chỉ đọc; `sync` giữ nguyên rule của người dùng ở mảng chặt hơn nhưng vẫn dời rule nằm ở mảng lỏng hơn.
2. **B. Chỉ thêm rule vào `init --full` khi file có.** Loại: dễ ghi đè phần người dùng đã sửa.
3. **C. Giữ nguyên, chỉ ghi chú trong docs.** Loại: project cũ không nhận rule mới.

## Quyết định

Chọn A, với ba điểm người dùng chốt ở cổng G3 (2026-12-17): `allow` còn 8 lệnh (bỏ `find`, `echo`, `git diff`); `sync` theo thứ tự chặt `deny` > `ask` > `allow`, chỉ gỡ rule khi mảng hiện tại lỏng hơn mảng policy; bốn khoá native (`additionalDirectories`, `blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`, `sandbox`) không nằm trong policy mặc định vì chưa kiểm với Claude Code thật, code vẫn nhận khi một policy khai. Người dùng chốt Accepted ngày 2026-12-17.

## Hệ quả

- Thêm `core/permissions/policy.json` version 2, `cli/lib/permissions.mjs`, `cli/lib/permissions-cli.mjs`; `aip mode` dùng `isAipGenerated` theo tập hợp.
- `guard-bash` hỏi hoặc chặn `aip permissions sync` do agent chạy, cùng mức với `aip mode`.
- `--dry-run` chỉ hợp lệ với `aip permissions` (và `aip sync`).
