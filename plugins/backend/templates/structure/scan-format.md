# Khuôn `scan.md` và prompt quét

Bước quét của `backend-migrate-architecture` giao việc đọc rộng cho một subagent chỉ đọc. Subagent trả văn bản theo khuôn dưới; session chính ghi thành `.aip/runs/migrate-<slug>/scan.md` rồi chạy `structure-tool.mjs check-scan <scan.md> --root <thư mục project>`.

## Khuôn

Dòng đầu là `mode: existing` hoặc `mode: greenfield`, sau đó đúng 7 mục `##` theo thứ tự này, tổng ≤ 150 dòng:

```markdown
mode: existing

## Tóm tắt
<2–4 dòng: ngôn ngữ, build tool, số module, kiến trúc hiện tại theo quan sát>

## Module và package
<mỗi module/package một dòng: `đường/dẫn/` — vai trò quan sát được>

## Tầng và chiều phụ thuộc
<mỗi cạnh một dòng: `A → B` — số import — một dòng import làm bằng chứng kèm `đường/dẫn/File:dòng`>

## Framework và thư viện chính
<tên và phiên bản đọc từ build file; điều không đọc được ghi [Unverified]>

## Điểm vào
<controller, listener, scheduler, main: `đường/dẫn/File` — loại>

## Test
<thư mục test, framework, số file test; test nào khoá hành vi cần giữ>

## Điểm không chắc
<điều chưa xác nhận, gắn nhãn [Inference] hoặc [Unverified]>
```

Quy ước kiểm bằng `check-scan`: chuỗi trong backtick có ít nhất một dấu `/`, không có khoảng trắng, `*`, `<`, `>` và không phải URL được coi là đường dẫn và phải tồn tại dưới `--root`; tên file trần (`routes.py`) không bị kiểm. Chỉ ghi đường dẫn đầy đủ khi chắc nó có thật.

`mode: greenfield` khi không có file `.java`/`.py` nào ngoài `test/`, `package-info.java` và `__init__.py` rỗng.

## Prompt cho subagent quét

Gọi `Agent` với `subagent_type: "Explore"` và `model: "haiku"`:

```
Quét project backend tại <thư mục> và trả văn bản theo khuôn scan.md (mode + 7 mục ##, ≤ 150 dòng).
Bạn chỉ đọc: không ghi, không sửa, không commit. Không đọc .env, *.env, credentials, key material; không in giá trị cấu hình bí mật.
Mỗi lệnh Bash một lần gọi, không nối bằng &&. Dùng Glob/Grep trước, Read khi cần chi tiết.
Cạnh phụ thuộc giữa package: đếm import, nêu một dòng import làm bằng chứng kèm file:dòng thật.
Điều không chắc ghi vào "Điểm không chắc" kèm nhãn [Inference] hoặc [Unverified]; không đoán đường dẫn.
Route HTTP, annotation và kiểu MIME không đặt trong dấu backtick (công cụ coi chuỗi có "/" là đường dẫn); cần nêu thì viết kèm động từ và khoảng trắng, ví dụ GET /invoices.
```

## Kiểm và leo thang

Hai kiểm quyết định "sai": (1) `check-scan` exit 1; (2) session chính lấy `min(5, số cạnh)` cạnh ở mục "Tầng và chiều phụ thuộc", mỗi cạnh dùng `Grep` tìm dòng import đã trích, và một cạnh lệch hoặc không tìm thấy là sai.

| Tình huống | Làm gì |
|---|---|
| `haiku` sai một lần | Quét lại bằng `model: "sonnet"` |
| `sonnet` sai hai lần | Quét lại bằng `model: "opus"` |
| `opus` vẫn sai | Dừng: đưa `scan.md` và lỗi `check-scan` cho người dùng quyết, không quét lại thêm |
| `Agent` trả 404 với alias model | Bỏ trống `model`, ghi việc này vào "Điểm không chắc" |
| Môi trường không có `Agent` hoặc không chọn được model | Session chính tự quét theo khuôn, ghi dòng đó vào "Điểm không chắc" |

Subagent không có quyền ghi nên không tự tạo `scan.md`. Trước và sau bước quét, `git status --porcelain` của project phải giống nhau (ngoài `.aip/`, được git bỏ qua).
