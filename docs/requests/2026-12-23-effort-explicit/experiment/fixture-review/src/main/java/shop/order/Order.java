package shop.order;

public record Order(long customerId, long totalCents, String status) {
}
