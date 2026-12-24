package shop.coupon;

import java.time.Instant;

public record Coupon(String code, int percent, long maxDiscount, long minOrder, Instant expiresAt, int maxUses,
        int usedCount) {
}
