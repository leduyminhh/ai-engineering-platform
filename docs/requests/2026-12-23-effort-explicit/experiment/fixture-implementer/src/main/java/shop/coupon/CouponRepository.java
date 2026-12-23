package shop.coupon;

import java.util.Optional;

public interface CouponRepository {
    Optional<Coupon> findByCode(String code);

    void save(Coupon coupon);
}
