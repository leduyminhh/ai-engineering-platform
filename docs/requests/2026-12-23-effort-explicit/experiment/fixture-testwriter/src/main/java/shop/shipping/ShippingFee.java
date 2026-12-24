package shop.shipping;

/**
 * Tính phí vận chuyển (đồng) theo cân nặng, vùng giao, giá trị đơn và loại giao.
 *
 * <p>Quy tắc:
 * <ul>
 *   <li>{@code weightKg} phải lớn hơn 0 và {@code region} không được null; vi phạm thì ném
 *       {@link IllegalArgumentException}.</li>
 *   <li>Phí gốc: tới 1,0 kg (gồm 1,0) là 15.000. Trên 1,0 kg: 15.000 cộng 5.000 cho mỗi kg, làm tròn lên,
 *       của phần vượt quá 1,0 kg.</li>
 *   <li>Hệ số vùng nhân vào phí gốc: URBAN 1,0; SUBURBAN 1,2; REMOTE 1,5. Kết quả làm tròn nửa lên tới nghìn đồng.</li>
 *   <li>Giao nhanh ({@code express}): nhân phí đã có hệ số vùng với 1,2, làm tròn nửa lên tới nghìn đồng.</li>
 *   <li>Miễn phí (trả 0) khi không giao nhanh và giá trị đơn từ 500.000 trở lên. Giao nhanh không bao giờ miễn phí.</li>
 * </ul>
 */
public final class ShippingFee {
    public enum Region { URBAN, SUBURBAN, REMOTE }

    private static final long BASE_FEE = 15_000;
    private static final long STEP_FEE = 5_000;
    private static final long FREE_SHIPPING_FROM = 500_000;

    private ShippingFee() {
    }

    public static long fee(double weightKg, Region region, long orderValue, boolean express) {
        if (weightKg <= 0) {
            throw new IllegalArgumentException("weightKg must be positive");
        }
        if (region == null) {
            throw new IllegalArgumentException("region is required");
        }
        long base = weightKg <= 1.0 ? BASE_FEE : BASE_FEE + STEP_FEE * (long) Math.ceil(weightKg - 1.0);
        long permille = switch (region) {
            case URBAN -> 1000;
            case SUBURBAN -> 1200;
            case REMOTE -> 1500;
        };
        long regional = roundToThousand(base * permille / 1000);
        if (!express && orderValue >= FREE_SHIPPING_FROM) {
            return 0;
        }
        return express ? roundToThousand(regional * 1200 / 1000) : regional;
    }

    private static long roundToThousand(long amount) {
        return (amount + 500) / 1000 * 1000;
    }
}
