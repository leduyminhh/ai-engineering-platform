package shop.coupon;

public interface RedemptionLog {
    boolean wasRedeemed(String code, String customerId);

    void add(String code, String customerId);
}
