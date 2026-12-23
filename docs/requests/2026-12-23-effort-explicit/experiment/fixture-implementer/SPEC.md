# Spec: đổi mã giảm giá (`RedeemCoupon`)

`RedeemCoupon.redeem(code, customerId, orderTotal)` áp một mã giảm giá cho một đơn hàng và trả `Result(outcome, discount)`. `orderTotal` và `discount` tính bằng đồng.

Kiểm theo đúng thứ tự dưới đây; điều kiện đầu tiên không đạt quyết định kết quả và không có tác dụng phụ nào:

1. Không có mã trong `CouponRepository`: `NOT_FOUND`, `discount` 0.
2. Hết hạn khi thời điểm hiện tại (từ `Clock`) sau `expiresAt`; bằng `expiresAt` vẫn còn hạn. Hết hạn: `EXPIRED`, 0.
3. Khách đã đổi mã này (`RedemptionLog.wasRedeemed(code, customerId)`): `ALREADY_USED`, 0.
4. `usedCount` đã bằng `maxUses`: `EXHAUSTED`, 0.
5. `orderTotal` nhỏ hơn `minOrder`: `BELOW_MINIMUM`, 0. `orderTotal` bằng `minOrder` thì đạt.

Đạt cả năm điều kiện: `discount` là `percent * orderTotal / 100` (chia nguyên, bỏ phần lẻ), không vượt `maxDiscount`; kết quả `APPLIED`. Khi `APPLIED`: lưu lại mã với `usedCount` tăng 1 qua `CouponRepository.save`, và ghi `RedemptionLog.add(code, customerId)`. Các kết quả khác không gọi `save` và không gọi `add`.
