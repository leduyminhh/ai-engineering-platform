# Requirement: part frontend gọi agent frontend, và hoàn tất được request chạy trên nhiều repo

Trạng thái: người dùng duyệt ngày 2026-12-22 (phương án 1B, 2a-1, 2b-1).

## Yêu cầu gốc

Xử lý hai giới hạn còn lại sau [fe-consumer-planning](../2026-12-22-fe-consumer-planning/requirement.md):

1. Ở chế độ điều phối, part chạy `subagent` giao cả part cho một `general-purpose` không gọi được agent khác, nên part
   frontend không gọi agent frontend dù task có `**Kind:**` `FE-UI`/`FE-INT`.
2. Phía gọi ở repo khác thì mỗi repo một part, nhưng chế độ điều phối cần ít nhất hai part, còn `finish.md` chỉ mô tả
   merge một repo.

## Bối cảnh

### Giới hạn 1

Chỉ xảy ra ở "Điều phối part" (`orchestrator.md` bước "Giao", `inline.md` mục "Subagent part"). Đường "Chạy theo part →
Subagent + review từng task, song song" đã giao agent theo Kind (`task-loop-parts.md`), và phiên part (`session`) cũng vậy.

### Giới hạn 2

Kết quả đọc file và chạy thử script thật ngày 2026-12-22, fixture gồm repo A chứa `design.md` và một part ở repo B:

| Điểm | Hiện trạng | Cách biết |
|---|---|---|
| Tối thiểu hai part | Chỉ là chữ ở `orchestrator.md`, `startup-details.md`, `orchestrator-handoff.md`; `dispatch.mjs plan` chạy được với một part; "Chạy theo part" không đòi số part | chạy thử + đọc |
| Review cuối | `final-review.md` tạo một review package cho một repo; không chỗ nào bảo review repo khác | đọc, chưa chạy cả luồng |
| Kết thúc nhánh | `finish.md` không nhắc repo thứ hai: full suite, G3, merge, dọn đều viết cho một repo | đọc, chưa chạy cả luồng |
| Ledger part | `ledger.mjs` gọi từ repo A ghi ledger part vào A, trong khi `dispatch.mjs brief`/`status` tìm ở B | chạy thử |
| File test ở repo B | `check-request.mjs` báo W9 "chưa tồn tại" dù file có ở B | chạy thử |

[Inference] Part ở repo B chạy bằng worker `subagent` hiện không qua lượt review độc lập nào: worker không review từng
task, còn review cuối chỉ lấy diff của repo A.

## Phương án

### Giới hạn 1: agent frontend trong chế độ điều phối

| Phương án | Được | Mất |
|---|---|---|
| **1B (đề xuất):** part có task `FE-UI`, `FE-INT` hoặc `E2E` không giao cả part cho worker; root lái vòng task như "Subagent + review song song" đã có. Part khác giữ nguyên | Đúng agent theo Kind, có review theo cỡ task, dùng lại giao thức sẵn có | Nhiều lời gọi subagent và token hơn; context root lớn hơn; chế độ điều phối có hai đường |
| 1A: worker vẫn là `general-purpose`, mỗi task nạp skill frontend theo Kind | Sửa ít nhất, giữ chi phí một worker | Vẫn không gọi agent frontend, không review từng task |
| 1C: mọi part `subagent` đều do root lái, bỏ worker giao cả part | Một đường duy nhất, backend cũng dùng agent theo Kind | Part backend tốn thêm, mất điểm khác biệt của chế độ điều phối |

Đã loại: cho worker tự gọi agent frontend, vì trái ranh giới "agent không gọi agent khác" của `SKILL.md`.

### Giới hạn 2a: chỉ có một part ở repo khác

| Phương án | Được | Mất |
|---|---|---|
| **2a-1 (đề xuất):** giữ điều kiện hai part cho điều phối; việc ở repo chứa design nằm trong `plan.md` gốc, part duy nhất chạy bằng "Chạy theo part" | Không đổi điều phối; đường này đã gọi agent theo Kind | Request kiểu này không dùng được điều phối |
| 2a-2: cho điều phối chạy một part khi part đó ở repo khác | Dùng được điều phối | Sửa ba chỗ điều kiện vào; một part thì không có gì để điều phối song song |

### Giới hạn 2b: kết thúc request nhiều repo

| Phương án | Được | Mất |
|---|---|---|
| **2b-1 (đề xuất):** review cuối, full suite, diff G3 và lựa chọn merge/push/giữ nguyên áp cho mọi repo, một câu hỏi G3 | Mọi repo được review và merge có kiểm soát | `finish.md` dài hơn; merge nhiều repo không nguyên tử |
| 2b-2: review, suite và diff cho mọi repo, nhưng chỉ merge repo chứa design; repo khác giữ nhánh để người dùng tự merge | Không có trạng thái merge dở | Người dùng làm tay, dễ quên |

## Ràng buộc

- Nhánh `feature/part-agents-cross-repo` dựa trên `fe-consumer-planning`, đã merge vào `master` local (`4c4928d4`, chưa
  push); nhánh đã merge `master`.
- Không tăng `SKILL.md` của `plan-execution`; quy tắc mới đặt ở `references/`.
- Request một repo, bảng part không có cột `Repo`: hành vi không đổi.
- Không push, không merge khi người dùng chưa chọn; hỏng giữa chừng thì không tự revert repo đã merge.
- Đổi nội dung chiếu thì bump `core` (và `engineering` nếu đụng) một lần, rồi khoá version.
- Kiểm thử (đề xuất): `TDD`, test đỏ trước cho hai thay đổi script và pin trong `test/content` cho quy tắc chữ.
- Cỡ việc (đề xuất): dự án, có `design.md` và `plan.md`.

## Tiêu chí chấp nhận

Viết theo phương án đề xuất 1B, 2a-1, 2b-1; chọn phương án khác thì sửa AC trước khi lập design.

- [ ] **AC1.1** — Given chế độ điều phối, part chạy `subagent` và plan của part có ít nhất một task `FE-UI`, `FE-INT` hoặc
  `E2E` When root giao part Then quy tắc đòi root giao từng task cho agent theo `kinds.md`, review theo mục "Cỡ task và
  review từng task", không giao cả part cho `general-purpose`.
- [ ] **AC1.2** — Given part ở AC1.1 đã xong task cuối When root chuẩn bị merge Then quy tắc đòi đối chiếu
  `git diff --name-only <base>..HEAD` của nhánh part với hợp `**Files:**` của part; có file ngoài thì không merge.
- [ ] **AC1.3** — Given part không có task frontend When root giao part Then vẫn giao một worker như hiện nay.
- [ ] **AC2.1** — Given phía gọi ở repo khác và cả request chỉ có một part When viết và chạy plan Then quy tắc đòi việc ở
  repo chứa design nằm trong `plan.md` gốc, part chạy bằng "Chạy theo part", và `task-loop-parts.md` trỏ tới mục "Đa repo"
  cho part có `Repo` khác `.`.
- [ ] **AC2.2** — Given part có `Repo` khác `.` When gọi `ledger.mjs`, `task-brief.mjs` hoặc `review-package.mjs` cho plan
  của part từ repo chứa design Then file chạy nằm ở `.aip/runs/` của repo part, đúng chỗ `dispatch.mjs brief` và `status`
  đọc, và diff của review package là diff của repo part.
- [ ] **AC2.3** — Given part có `Repo` khác `.` và file test có ở repo đó When chạy `check-request.mjs` Then không có W9
  hay W7 sai do tìm file ở repo chứa design.
- [ ] **AC2.4** — Given request có thay đổi ở nhiều repo When tới review cuối và kết thúc nhánh Then quy tắc đòi mỗi repo
  có review package và review riêng, full suite riêng theo lệnh của repo đó, và một thẻ G3 nêu diff, nhánh feature, nhánh
  gốc của từng repo.
- [ ] **AC2.5** — Given G3 đã chọn merge local cho request nhiều repo When merge Then quy tắc đòi full suite mọi repo xanh
  trước lần merge đầu, merge theo thứ tự Phụ thuộc, ghi hash merge của từng repo vào `design.md`; một repo lỗi thì dừng,
  báo repo nào đã và chưa merge, không tự revert.
- [ ] **AC3.1** — Given thay đổi đã xong When chạy `npm test` Then exit 0, gồm test cho AC2.2, AC2.3 và pin cho các quy tắc
  chữ, version đã bump và khoá.

## Ngoài phạm vi

- `dispatch.mjs brief --ci` (`claude -p`): danh sách tool cho phép không có `Agent`.
- Part người dùng chọn chạy `inline`: phiên tự làm theo lựa chọn đó.
- Tự mở quyền cho repo thứ hai ở mode `confined`. [Unverified] Chưa kiểm hook có chặn ghi ở repo ngoài root hay không.
- Spec sống ở repo thứ hai.
