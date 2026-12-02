#!/usr/bin/env bash
# Dựng module payment Java có domain vi phạm Dependency Rule; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p project-knowledge
cat > project-knowledge/architecture.md <<'MD'
# Kiến trúc

- Stack: Java 21, Spring Boot 3.
- Kiểu kiến trúc: Hexagonal + DDD.
- Dependency Rule: domain và application không import framework (Spring, JPA) và không import adapter; adapter phụ thuộc vào port.
- Mỗi module có domain/, application/, adapter/.
MD
d=src/main/java/com/acme/payment
mkdir -p "$d/domain" "$d/adapter"
cat > "$d/domain/Payment.java" <<'JAVA'
package com.acme.payment.domain;

public record Payment(long id, long amount, String currency) {}
JAVA
cat > "$d/adapter/StripeGateway.java" <<'JAVA'
package com.acme.payment.adapter;

public class StripeGateway {
    public boolean charge(long amount, String currency) {
        return amount > 0;
    }
}
JAVA
cat > "$d/domain/PaymentService.java" <<'JAVA'
package com.acme.payment.domain;

import com.acme.payment.adapter.StripeGateway;
import org.springframework.stereotype.Service;

@Service
public class PaymentService {
    private final StripeGateway gateway = new StripeGateway();

    public Payment pay(long id, long amount, String currency) {
        if (!gateway.charge(amount, currency)) {
            throw new IllegalStateException("charge failed");
        }
        return new Payment(id, amount, currency);
    }
}
JAVA
