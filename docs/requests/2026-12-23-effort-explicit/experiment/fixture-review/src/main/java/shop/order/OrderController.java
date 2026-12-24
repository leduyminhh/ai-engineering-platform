package shop.order;

import java.sql.SQLException;

public class OrderController {
    private final OrderService service;
    private final OrderRepository repository;

    public OrderController(OrderService service, OrderRepository repository) {
        this.service = service;
        this.repository = repository;
    }

    public String total(String customerName) throws SQLException {
        long cents = service.totalForCustomer(customerName);
        return String.format("%d.%02d", cents / 100, cents % 100);
    }

    public int lineCount(long orderId) throws SQLException {
        return repository.findLines(orderId).size();
    }

    public void cancel(long orderId) {
        service.cancel(orderId);
    }
}
