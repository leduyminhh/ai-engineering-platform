package shop.order;

public interface Notifier {
    void orderPlaced(long customerId, long totalCents);
}
