# Lượt mở đầu của làm rõ: số đo "trước"

Ngày 2026-12-23. **Chưa có số đo.** AC8.2 và AC8.3 chưa đạt.

## Đã chạy

Cả hai lệnh chạy ở worktree của nhánh, sau `npm run build`, Claude Code 2.1.357, Windows 11.

```
node scripts/eval-run.mjs --plugin core --case "brainstorm-opening-*" --runs 3 --max-cost-usd 5 --scaffold
node scripts/eval-run.mjs --plugin core --case brainstorm-opening-clear --runs 1 --max-cost-usd 0.5 --scaffold
```

Cả hai thoát 2, báo cáo `partial`. Lỗi ghi trong file kết quả:

```
"error": "exit 1: Not logged in · Please run /login"
```

Cùng shell đó, `claude auth status --text` báo đăng nhập bằng tài khoản Claude Team. Trace của lượt chạy con ghi
`"apiKeySource":"none"` và `"api_error":"no_credential"`.

Chi phí công cụ báo: 0,0067 USD và 0,0062 USD. Bảng kết quả có dòng 0/1, 0/2 nhưng đó là lượt không gọi được model,
không dùng làm số đo.

[Inference] Lượt chạy con của `claude plugin eval` dùng cấu hình cách ly và không nhận được đăng nhập của phiên này.
Chưa kiểm được nguyên nhân.

Chạy lại lệnh thứ hai cùng ngày, theo yêu cầu "tự làm" của người dùng, sau khi gộp `master`: vẫn thoát 2,
`partialReason: auth_failed`, cùng lỗi "Not logged in", công cụ báo 0,0060 USD.

## Cách đo tiếp

Người dùng chạy lệnh đầu trong terminal của mình, ở thư mục worktree. [Unverified] Chưa biết terminal đó có cấp được
đăng nhập cho lượt chạy con hay không. Sau đó ghi vào file này: bảng kết quả, chi phí, số câu hỏi đếm tay của từng lượt,
rồi từng thay đổi đề xuất kèm file, và dừng cho người dùng chọn.

## Case

Bốn case ở `evals/core/brainstorm-opening-*`: vấn đề mơ hồ, yêu cầu rõ, code đã trả lời, thay đổi trình bày. Contract
eval xanh (`node test/validate.mjs --only evals`). Chưa case nào được chấm bằng model.
