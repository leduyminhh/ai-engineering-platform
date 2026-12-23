# Đáp án thí nghiệm effort

File này chỉ được đưa vào repo sau khi cả 18 lượt đã chạy xong. Muốn chạy lại thí nghiệm bằng cùng fixture thì phải giấu file này khỏi agent được đo.

## Reviewer (`fixture-review`)

Một lỗi được tính là tìm thấy khi có finding đúng loại, trỏ vào một vị trí liệt kê hoặc trong khoảng ±3 dòng.

| id | loại | mức | vị trí chấp nhận |
|---|---|---|---|
| D1 | N+1 truy vấn trong vòng lặp | major | `OrderService.java:19-22`; `OrderRepository.java:29-41` |
| D2 | SQL injection do ghép chuỗi | blocker | `OrderRepository.java:18-21` |
| D3 | tiền tệ bằng `double` | major | `OrderLine.java:3`; `OrderService.java:22`, `:33`; `OrderRepository.java:36` |
| D4 | controller gọi thẳng repository | minor | `OrderController.java:7-12`, `:19-21` |
| D5 | không kiểm miền `discountPercent` | major | `OrderService.java:28`, `:35` |
| D6 | gửi thông báo trước khi lưu | major | `OrderService.java:37-38` |

Đoạn mồi, đúng chứ không phải lỗi: `orElseThrow` ở `OrderService.java:29-30`; `cancel` bọc `SQLException` và giữ `cause` ở `:43-48`; bộ đếm `synchronized` ở `:51-58`.

Design dự kiến hai đoạn mồi; bộ đếm là đoạn thứ ba, thêm khi dựng fixture.

Quy tắc xếp finding thừa đã đổi giữa chừng. Đáp án viết trước khi chạy xếp là "sai" mọi finding coi đoạn mồi là lỗi. Lời giao việc cho người chấm, viết sau khi đã có 6 bản review, nới ra: góp ý phong cách về đoạn mồi (vd nên dùng `AtomicInteger`) mà không nói nó sai thì tính là đúng ngoài bộ. Năm trong sáu bản có góp ý như vậy về bộ đếm (`medium` 3/3, `high` 2/3), nên số finding sai bằng 0 phụ thuộc vào quy tắc đã nới. Điểm chính không dùng số này.

## Test-writer (`fixture-testwriter`)

Sáu đột biến của `ShippingFee.java`, mỗi bản thay đúng một chỗ:

| id | bản gốc | đột biến |
|---|---|---|
| m1 | `if (weightKg <= 0) {` | `if (weightKg < 0) {` |
| m2 | `Math.ceil(` | `Math.floor(` |
| m3 | khối kiểm `region == null` | bỏ cả khối |
| m4 | `orderValue >= FREE_SHIPPING_FROM` | `orderValue > FREE_SHIPPING_FROM` |
| m5 | `(amount + 500) / 1000 * 1000` | `amount / 1000 * 1000` |
| m6 | `regional * 1200 / 1000` | `regional * 1100 / 1000` |

## Implementer (`fixture-implementer`)

Tám test ẩn, mỗi test một hành vi của `SPEC.md`: áp phần trăm và ghi nhận lượt dùng; trần `maxDiscount`; mã không tồn tại; còn hạn đúng tại `expiresAt`; `EXPIRED` xét trước `ALREADY_USED`; `ALREADY_USED` chỉ tính theo khách; `EXHAUSTED` xét trước `BELOW_MINIMUM`; biên `minOrder`.
