package shop.coupon;

import java.time.Clock;

public class RedeemCoupon {
    private final CouponRepository repository;
    private final RedemptionLog log;
    private final Clock clock;

    public RedeemCoupon(CouponRepository repository, RedemptionLog log, Clock clock) {
        this.repository = repository;
        this.log = log;
        this.clock = clock;
    }

    public Result redeem(String code, String customerId, long orderTotal) {
        throw new UnsupportedOperationException("chưa hiện thực");
    }
}
