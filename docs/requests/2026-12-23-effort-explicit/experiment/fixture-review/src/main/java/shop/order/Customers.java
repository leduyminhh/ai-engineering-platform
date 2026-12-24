package shop.order;

import java.util.Optional;

public interface Customers {
    Optional<Long> idByName(String name);
}
