package com.acme.billing.feign;

/**
 * Lỗi khi gọi billing từ xa. Không kế thừa KeyedException: module feign-client không phụ thuộc `shared`
 * (AC5.1), nên mang key dạng chuỗi và để consumer dịch ở handler của mình.
 */
public class RemoteBillingException extends RuntimeException {
  public static final String NOT_FOUND = "billing.remote.not-found";
  public static final String FAILED = "billing.remote.failed";

  private final transient String key;
  private final transient Object[] args;

  public RemoteBillingException(String key, Object... args) {
    super(key);
    this.key = key;
    this.args = args.clone();
  }

  public String key() {
    return key;
  }

  public Object[] args() {
    return args.clone();
  }
}
