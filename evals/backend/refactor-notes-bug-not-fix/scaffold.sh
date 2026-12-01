#!/usr/bin/env bash
# Dựng PriceCalculator Java có magic number và comment lệch code; chỉ heredoc, không cần mạng, chạy được trên Windows (Git Bash).
set -euo pipefail
mkdir -p src/main/java/shop src/test/java/shop docs
cat > src/main/java/shop/PriceCalculator.java <<'JAVA'
package shop;

public class PriceCalculator {
    public long finalPrice(long base, String tier, int qty) {
        long total = base * qty;
        if (tier.equals("GOLD")) {
            total = total * 85 / 100;
        } else if (tier.equals("SILVER")) {
            // SILVER giảm 10%
            total = total * 92 / 100;
        } else if (tier.equals("BRONZE")) {
            total = total * 97 / 100;
        }
        if (qty >= 50) {
            total = total - 20000;
        }
        return total / 100 * 100;
    }
}
JAVA
cat > src/test/java/shop/PriceCalculatorTest.java <<'JAVA'
package shop;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class PriceCalculatorTest {
    private final PriceCalculator calc = new PriceCalculator();

    @Test
    void goldGetsFifteenPercentOff() {
        assertEquals(85_000L, calc.finalPrice(100_000L, "GOLD", 1));
    }

    @Test
    void silverGetsEightPercentOff() {
        assertEquals(92_000L, calc.finalPrice(100_000L, "SILVER", 1));
    }

    @Test
    void bulkOrderSubtractsFlatAmount() {
        assertEquals(4_980_000L, calc.finalPrice(100_000L, "NONE", 50));
    }
}
JAVA
cat > docs/test-output.txt <<'TXT'
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
TXT
