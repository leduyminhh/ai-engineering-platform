package shop.order;

import java.sql.SQLException;
import java.util.List;

public class OrderService {
    private final OrderRepository repository;
    private final Notifier notifier;
    private final Customers customers;
    private int placedCount;

    public OrderService(OrderRepository repository, Notifier notifier, Customers customers) {
        this.repository = repository;
        this.notifier = notifier;
        this.customers = customers;
    }

    public long totalForCustomer(String customerName) throws SQLException {
        long total = 0;
        for (long orderId : repository.findIdsByCustomer(customerName)) {
            for (OrderLine line : repository.findLines(orderId)) {
                total += Math.round(line.unitPrice() * line.quantity() * 100);
            }
        }
        return total;
    }

    public Order placeOrder(String customerName, List<OrderLine> lines, int discountPercent) throws SQLException {
        long customerId = customers.idByName(customerName)
                .orElseThrow(() -> new IllegalArgumentException("unknown customer: " + customerName));
        long subtotal = 0;
        for (OrderLine line : lines) {
            subtotal += Math.round(line.unitPrice() * line.quantity() * 100);
        }
        long total = subtotal - subtotal * discountPercent / 100;
        Order order = new Order(customerId, total, "PLACED");
        notifier.orderPlaced(customerId, total);
        repository.save(order);
        countPlaced();
        return order;
    }

    public void cancel(long orderId) {
        try {
            repository.markCancelled(orderId);
        } catch (SQLException e) {
            throw new IllegalStateException("cancel failed for order " + orderId, e);
        }
    }

    public synchronized int placed() {
        return placedCount;
    }

    private synchronized void countPlaced() {
        placedCount++;
    }
}
