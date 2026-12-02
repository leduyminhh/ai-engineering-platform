#!/usr/bin/env bash
# Dựng repo Maven nhiều module chưa có README; chỉ heredoc để chạy được trên Windows (Git Bash).
set -euo pipefail
cat > pom.xml <<'XML'
<project>
  <modelVersion>4.0.0</modelVersion>
  <groupId>vn.shop</groupId><artifactId>shop-parent</artifactId><version>1.0.0</version><packaging>pom</packaging>
  <modules><module>shop-core</module><module>shop-orders</module><module>shop-web</module></modules>
</project>
XML
for m in core orders web; do
  mkdir -p shop-$m/src/main/java/vn/shop/$m
  printf '<project><modelVersion>4.0.0</modelVersion><artifactId>shop-%s</artifactId><packaging>jar</packaging></project>\n' "$m" > shop-$m/pom.xml
done
cat > shop-core/src/main/java/vn/shop/core/Money.java <<'JAVA'
package vn.shop.core;
public record Money(long amount, String currency) {}
JAVA
cat > shop-orders/src/main/java/vn/shop/orders/OrderService.java <<'JAVA'
package vn.shop.orders;
import vn.shop.core.Money;
public class OrderService { public Money total(long a) { return new Money(a, "VND"); } }
JAVA
cat > shop-web/src/main/java/vn/shop/web/OrderController.java <<'JAVA'
package vn.shop.web;
import vn.shop.orders.OrderService;
public class OrderController { private final OrderService service = new OrderService(); }
JAVA
