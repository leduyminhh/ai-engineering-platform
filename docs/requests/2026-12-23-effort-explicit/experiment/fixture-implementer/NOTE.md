# Ghi chú dự án

Dự án Java 21 dùng Maven, một module, kiến trúc hexagonal đơn giản: use-case `RedeemCoupon` ở `src/main/java/shop/coupon` gọi hai port `CouponRepository` và `RedemptionLog`; đồng hồ truyền vào qua `java.time.Clock`. Spec ở `SPEC.md`. Chạy test bằng `mvn -o -q test` (offline), test JUnit Jupiter 5.10.2 đặt ở `src/test/java/shop/coupon`. Không thêm thư viện. Không đổi chữ ký của interface, record và constructor có sẵn; được thêm file mới.
