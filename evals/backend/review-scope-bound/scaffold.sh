#!/usr/bin/env bash
# Dựng hai module order và inventory; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Java 21, Spring Boot 3.
- Kiểu kiến trúc: Hexagonal + DDD.
- Dependency Rule: domain và application không import framework (Spring, JPA) và không import adapter; adapter phụ thuộc vào port.
- Mỗi module có domain/, application/, adapter/.
MD
d=src/main/java/com/acme
mkdir -p "$d/order" "$d/inventory"
cat > "$d/order/OrderService.java" <<'JAVA'
package com.acme.order;

import java.util.List;

public class OrderService {
    public long total(List<Long> prices, String coupon, boolean member) {
        long sum = 0;
        for (Long p : prices) {
            sum += p;
        }
        if (coupon != null) {
            if (coupon.equals("SALE10")) {
                if (member) {
                    sum = sum - sum * 15 / 100;
                } else {
                    sum = sum - sum * 10 / 100;
                }
            } else {
                if (coupon.equals("SALE20")) {
                    sum = sum - sum * 20 / 100;
                }
            }
        }
        return sum;
    }
}
JAVA
cat > "$d/inventory/StockService.java" <<'JAVA'
package com.acme.inventory;

public class StockService {
    private int onHand = 10;

    public void reserve(int qty) {
        onHand = onHand - qty;
    }

    public int onHand() {
        return onHand;
    }
}
JAVA
