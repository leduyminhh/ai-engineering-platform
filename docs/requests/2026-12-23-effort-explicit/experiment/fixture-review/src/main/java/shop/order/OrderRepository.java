package shop.order;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

public class OrderRepository {
    private final Connection connection;

    public OrderRepository(Connection connection) {
        this.connection = connection;
    }

    public List<Long> findIdsByCustomer(String customerName) throws SQLException {
        String sql = "SELECT o.id FROM orders o JOIN customers c ON c.id = o.customer_id WHERE c.name = '"
                + customerName + "'";
        List<Long> ids = new ArrayList<>();
        try (Statement st = connection.createStatement(); ResultSet rs = st.executeQuery(sql)) {
            while (rs.next()) {
                ids.add(rs.getLong(1));
            }
        }
        return ids;
    }

    public List<OrderLine> findLines(long orderId) throws SQLException {
        List<OrderLine> lines = new ArrayList<>();
        String sql = "SELECT sku, unit_price, quantity FROM order_lines WHERE order_id = ?";
        try (var ps = connection.prepareStatement(sql)) {
            ps.setLong(1, orderId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    lines.add(new OrderLine(rs.getString("sku"), rs.getDouble("unit_price"), rs.getInt("quantity")));
                }
            }
        }
        return lines;
    }

    public void save(Order order) throws SQLException {
        try (var ps = connection.prepareStatement(
                "INSERT INTO orders(customer_id, total_cents, status) VALUES (?, ?, ?)")) {
            ps.setLong(1, order.customerId());
            ps.setLong(2, order.totalCents());
            ps.setString(3, order.status());
            ps.executeUpdate();
        }
    }

    public void markCancelled(long orderId) throws SQLException {
        try (var ps = connection.prepareStatement("UPDATE orders SET status = 'CANCELLED' WHERE id = ?")) {
            ps.setLong(1, orderId);
            ps.executeUpdate();
        }
    }
}
