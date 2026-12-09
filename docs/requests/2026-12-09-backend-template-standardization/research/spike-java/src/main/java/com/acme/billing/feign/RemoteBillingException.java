package com.acme.billing.feign;

import com.acme.billing.shared.ErrorKey;
import com.acme.billing.shared.KeyedException;

/** Lỗi khi gọi billing từ xa; key nằm trong module feign-client vì consumer không import domain của provider. */
public class RemoteBillingException extends KeyedException {

  public enum Key implements ErrorKey {
    NOT_FOUND("billing.remote.not-found"),
    FAILED("billing.remote.failed");

    private final String key;

    Key(String key) {
      this.key = key;
    }

    @Override
    public String key() {
      return key;
    }
  }

  public RemoteBillingException(Key key, Object... args) {
    super(key, args);
  }
}
