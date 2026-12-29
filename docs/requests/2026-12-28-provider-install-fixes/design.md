# Thiết kế: Sửa lỗi cài đặt theo provider và nhận diện model Anthropic (P2a)

- Ngày: 2026-12-28
- Trạng thái: in-progress — nhánh feature/provider-install-fixes
- Requirement: [requirement.md](requirement.md)

## Vấn đề và lý do

Theo bảng tái hiện trong [requirement.md](requirement.md): người dùng cài Antigravity hoặc Cursor nhận bản thiếu (mất skill, mất principles) mà không có cảnh báo, và `aip stats --usage` xếp nhầm chi phí của model Anthropic chạy qua Bedrock sang "model khác".

Nguyên nhân đã đọc trong code:

| Lỗi | Chỗ gây ra |
|---|---|
| Skill phẳng bị bỏ | `cli/lib/install.mjs`, nhánh `agents` của `installOne`: `if (!skill.isDirectory()) continue` |
| Core-only Antigravity trống | cùng nhánh: `activeIds` loại `core`, mà build không có bundle core riêng |
| Cursor core không có rule | `adapters/cursor/adapter.mjs` chỉ phát skill cho core |
| Id Bedrock bị coi là model khác | `cli/lib/transcript-usage.mjs`: `model.startsWith('claude-')` |

## Quyết định đã chốt

Người dùng chốt ở lộ trình (2026-12-25, 2026-12-28):

- P2 tách thành P2a (request này) và P2b (lọc nội dung riêng Claude, chờ P1).
- Đánh giá `PROVIDERS` được phép park.
- G1 2026-12-28: duyệt các quyết định và hướng A trong tài liệu này.

Kiểm thử BE: TDD

## Quyết định của agent

Duyệt design là duyệt cả các mục này.

- **Cỡ việc:** dự án. **Phạm vi:** backend (CLI và adapter). Không đổi schema, không e2e, không tách task.
- **Skill phẳng (AC3.1):** sửa trình cài để nhận cả thư mục và file `.md` trong `docs/workflow/`; tên skill là tên file bỏ `.md`. Layout bản build giữ nguyên.
- **Core-only (AC3.3, AC3.5):** adapter phát thêm bản riêng cho core (Cursor: `core/.cursor/rules/core-00-principles.mdc`; Antigravity: `build/antigravity/core/` gồm `AGENTS.md` và `docs/workflow/`). Trình cài chỉ đặt bản core riêng khi không plugin nào khác được cài, vì rule và `AGENTS.md` của từng plugin đã inline principles core.
- **Dạng id được coi là Anthropic (AC3.4):**

  | Dạng | Ví dụ |
  |---|---|
  | Id gốc, Vertex | `claude-sonnet-5-6`, `claude-opus-4-5@20251101` |
  | Bedrock không tiền tố vùng | `anthropic.claude-haiku-5-5` |
  | Bedrock có tiền tố vùng (`us`, `eu`, `apac`, `jp`, `au`, `global`, `us-gov`, …) | `us.anthropic.claude-sonnet-5-6` |
  | ARN Bedrock `inference-profile` hoặc `foundation-model` có tên model | `arn:aws:bedrock:us-east-1:<account>:inference-profile/eu.anthropic.claude-opus-5-6` |
  | Gateway kiểu LiteLLM/OpenRouter | `anthropic/claude-sonnet-5-6` |

  Không nhận: ARN `application-inference-profile` (id không chứa tên model) và model của hãng khác trên Bedrock (vd `us.amazon.…`). Hai nhóm này vẫn nằm ở "model khác".
- **Version:** bump `core` một lần vì bản chiếu Cursor và Antigravity của core đổi.
- **Antigravity trong `PROVIDERS`:** park, xem mục dưới.

## Thiết kế

### Hướng cho bản core riêng

| Hướng | Nội dung | Đánh đổi |
|---|---|---|
| A (khuyến nghị, chọn) | Adapter phát bản core riêng; trình cài đặt nó chỉ khi không có plugin nào khác | Rule và `AGENTS.md` của plugin không đổi; bump một plugin; thêm một điều kiện ở trình cài |
| B | Tách principles: bản core luôn đặt, bản của plugin chỉ còn phần riêng | Hết lặp principles core giữa nhiều plugin, nhưng đổi mọi rule, phải bump cả 5 plugin và đụng phiên P1 đang sửa `plugins/` |
| C | Trình cài tự sinh bản core từ nguồn lúc cài | Trình cài thành nơi sinh nội dung, trái quy ước adapter sinh và trình cài chỉ sao chép |

Với skill phẳng còn một hướng bị loại: adapter gom mọi skill Antigravity thành thư mục `<id>/SKILL.md`. Trình cài không phải sửa, nhưng đổi đường dẫn trong `AGENTS.md`, đổi bản chiếu của mọi plugin, và không chạm tới lỗi ở trình cài nếu sau này có file phẳng khác.

### Thay đổi theo file

- `cli/lib/install.mjs`: nhánh `agents` nhận file `.md`; nhánh `agents` và `cursor` chỉ đặt bản core riêng khi không có plugin nào khác được cài.
- `adapters/cursor/adapter.mjs`: phát rule core.
- `adapters/antigravity/adapter.mjs`: phát bundle core.
- `cli/lib/transcript-usage.mjs`: `isAnthropicModel` dùng một biểu thức theo bảng dạng id ở trên.
- `test/install.test.mjs`, `test/transcript-usage.test.mjs`: test mới.
- `test/contract/20-build.contract.mjs`: khẳng định `build cursor core: không còn rules/` đổi thành "đúng một rule `core-00-principles.mdc`". Đây là hành vi cũ bị AC3.3 thay, không phải nới test.

Cài lại hoặc gỡ lẻ đi qua `install` nên bản core riêng được tính lại theo tập plugin mới.

### Đánh giá đưa Antigravity vào `PROVIDERS`: park

Đã chạy thử ngày 2026-12-28 (Windows, chạy từ source), cài vào thư mục tạm:

| Thứ tự | Kết quả |
|---|---|
| `install antigravity` rồi `aip init` | `AGENTS.md` là symlink vào `build/`; `init` bỏ qua nó, project không có khối baseline cho Claude và Codex |
| `aip init` rồi `install antigravity` | Trình cài bỏ qua `AGENTS.md` đã có; project không có mục lục skill của Antigravity |

Đưa vào `PROVIDERS` thì lựa chọn "all" tạo đúng hai tình huống này. `aip` hiện không tự ghi xuyên vào `build/` (install không ghi khối, `init` và bước gỡ khối legacy bỏ qua symlink), nhưng công cụ khác sửa `AGENTS.md` đó thì sửa vào `build/` và mất ở lần build sau.

Mở lại khi đủ ba điều:

1. Nội dung Antigravity không còn chiếm `AGENTS.md` ở gốc bằng symlink (khối quản lý riêng hoặc file riêng).
2. Đã kiểm trên Antigravity thật rằng nó đọc `docs/workflow/` và layout `cowork-antigravity/<plugin>/` khi cài nhiều plugin [Unverified].
3. Đường cài `agy plugin install` hoặc skill native đã được quyết định (nghiên cứu, lộ trình cho phép park).

`cli/lib/paths.mjs` giữ nguyên `PROVIDERS`.

### Sửa thêm sau review cuối (người dùng chốt 2026-12-28)

| Vấn đề | Hướng đã chọn | Hướng bị loại |
|---|---|---|
| Bản cài copy: `update`, cài thêm plugin, `uninstall` làm mất `AGENTS.md` mà `aip init` đã ghi khối (AC3.6) | Sửa hẹp: giữ `AGENTS.md` có marker baseline, cảnh báo | Lưu hash vào manifest (đổi định dạng manifest và hành vi gỡ của mọi provider); để lại, ghi rủi ro |
| Manifest chứa đường dẫn ngoài gốc làm xoá file ngoài project, CWE-22, có từ trước nhánh (AC3.7) | Sửa trong nhánh: bỏ qua và cảnh báo | Request riêng |
| Tên plugin, marketplace, `cliScope` trong manifest đi vào dòng lệnh `cmd.exe`, CWE-78, có từ trước nhánh (AC3.8) | Sửa trong nhánh: bỏ cả entry plugin-mode khi một giá trị sai | Request riêng |

Entry bị bỏ biến mất khỏi manifest ở lần ghi kế tiếp; plugin đã cài qua entry đó phải gỡ bằng `claude plugin uninstall`.

Lượt quét tự rà soát thấy thêm một đường cùng loại với AC3.6: manifest ghi `AGENTS.md` là link nhưng trên đĩa đã thành file thường có khối, gỡ vẫn xoá mất. Đã sửa theo cùng hướng (69b0db68), không đổi câu chữ AC3.6; chạy lại: `node test/install.test.mjs`.

Tái hiện F1 ngày 2026-12-28 bằng bản sao kit đặt dưới `node_modules/`: cài `antigravity` core, `aip init`, thêm một dòng vào `AGENTS.md`, rồi `update`, cài `backend` hoặc `uninstall`; cả ba làm mất khối và dòng đó.

Hệ quả đã được nêu khi chọn:

- `uninstall` không xoá `AGENTS.md` có khối baseline; file rời khỏi manifest.
- Plugin cài sau đó không đặt được `AGENTS.md` của nó (báo bỏ qua), nên mục lục skill của plugin đó không có.
- Sửa tay ở file không có khối baseline vẫn mất khi gỡ.
- Phép kiểm đường dẫn chỉ so chuỗi đường dẫn; thư mục là junction trỏ ra ngoài gốc không được phát hiện.

## Ảnh hưởng spec

- install-lifecycle: thêm R15, R16, R17, R18, R19
- projection: thêm R8
- cli-wizard: sửa R14, thêm R18

## Ngoài phạm vi và anti-goal

- Lọc nội dung riêng Claude (hook, tên model) theo provider: P2b.
- Principles core bị lặp khi cài nhiều plugin cho Cursor hoặc Antigravity: hành vi có sẵn, ghi làm follow-up.
- Không đổi layout cài của Claude và Codex.
- Không sửa nội dung trong `core/`, `plugins/`, `workflows/`.

## Ràng buộc

Theo [requirement.md](requirement.md).

## Kiểm thử

| AC | Cách kiểm |
|---|---|
| AC3.1 | `test/install.test.mjs`: cài rồi gỡ Antigravity, so tập skill ở đích với tập trong `build/` |
| AC3.3 | `test/install.test.mjs`: cài core, cài thêm plugin, gỡ plugin; kiểm `.cursor/rules/` |
| AC3.4 | `test/transcript-usage.test.mjs`: một bảng id, kiểm `costAnthropicUsd`, `costOtherUsd`, `otherModels` |
| AC3.5 | `test/install.test.mjs`: cài riêng core cho Antigravity, rồi cài thêm plugin |
| AC3.6 | `test/install.test.mjs`: manifest ghi `AGENTS.md` dạng file có khối, rồi cài lại và gỡ |
| AC3.7 | `test/install.test.mjs`: manifest có đường dẫn ngoài gốc, gỡ rồi kiểm file còn |
| AC3.8 | `test/install.test.mjs`: manifest có giá trị chèn lệnh, `claude` giả không được gọi |

Lệnh: `npm run build`, `npm test`.

## Để builder quyết

- Cách viết điều kiện "không có plugin nào khác" trong `installOne`.
- Tên hàm, hằng và cấu trúc fixture trong test.

## Rủi ro và câu hỏi mở

- [Unverified] Claude Code chạy trên Bedrock hoặc gateway ghi `model` trong transcript theo dạng nào; chưa có transcript thật. Các dạng ở bảng lấy từ định dạng id của Bedrock và Vertex trong tài liệu skill `claude-api`.
- [Unverified] Antigravity thật đọc được bundle core riêng; chỉ kiểm được cấu trúc file.
- Trên Windows không bật Developer Mode, symlink file có thể lỗi và trình cài chuyển sang copy kèm cảnh báo (hành vi có sẵn của `AGENTS.md`), nên skill phẳng khi đó không tự cập nhật lúc rebuild.
- P1 cũng bump `core`: nhánh merge sau cập nhật từ master rồi build và lock lại.
- Cài riêng core cho Antigravity đặt `AGENTS.md` ở gốc (symlink khi chạy từ source), nên `aip init` chạy sau bỏ qua file đó. Bundle plugin đã như vậy từ trước; đây là một trong ba điều kiện mở lại mục park ở trên.

## Ruling trong lúc thực thi

- Task 2 sửa thêm `adapters/_shared/lib.mjs` ngoài `Files`: header `AGENTS.md` của bundle core phải ghi nguồn `core/` thay vì `plugins/core/`.
- Id gateway dạng `bedrock/`, `vertex_ai/`, `openrouter/anthropic/` chưa được nhận (ngoài AC3.4): tiền của các dạng này, nếu có thật, vẫn vào "model khác".
- Mục `files[]` không phải chuỗi vẫn làm `uninstall` ném lỗi giữa chừng (ngoài AC, có từ trước): bản gỡ dở tới khi sửa manifest bằng tay.
- Entry plugin-mode có một giá trị sai thì bỏ cả entry: chỉ manifest bị sửa mới có giá trị sai; nếu plugin còn cài trong Claude thì gỡ bằng `claude plugin uninstall`.
- Review bản sửa tự rà soát còn 2 minor và 1 nit, không sửa thêm: chưa có test bắt việc bỏ điều kiện link còn nguyên; ca link đã thành file thường bị bỏ qua lặng lẽ trên máy không tạo được symlink; `lstatSync` nằm ngoài `try`.

## Minor đã phân loại (2026-12-28)

- Ca chọn lẻ không assert skill phẳng anh em vắng mặt — task 1 — bỏ: chỉ là độ phủ; review cuối chạy thử thấy hành vi đúng.
- Comment nhánh `agents` chỉ nêu dạng thư mục `docs/workflow/<skill>/` — task 1 — sửa ngay (đã sửa 040c10f4)
- Mục lục `AGENTS.md` của Antigravity liệt kê cả skill chưa cài khi chọn lẻ, có từ trước — task 2 — gộp follow-up F1 (mục lục Antigravity theo tập đã cài)
- Test AC3.5 thêm hai plugin, không có ca thêm đúng một plugin — task 2 — bỏ: chỉ là độ phủ.
- Chưa có ca âm chứa chữ `anthropic` như Review Focus nêu — task 3 — sửa ngay (đã sửa b6777644)
- Comment nhánh `cursor` còn mô tả điều kiện cũ (review cuối) — task 2 — sửa ngay (đã sửa b6777644)
- Bảng "Provider Outputs" của hai README chưa theo nhánh (review cuối) — task 2 — sửa ngay (đã sửa b3e50259)
