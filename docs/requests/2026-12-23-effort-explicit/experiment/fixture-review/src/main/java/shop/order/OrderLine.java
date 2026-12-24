package shop.order;

public record OrderLine(String sku, double unitPrice, int quantity) {
}
