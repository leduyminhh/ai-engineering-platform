package com.example.billing.shared;

/** Lớp nền của exception nghiệp vụ: mang key và tham số, không mang câu chữ người đọc. */
public abstract class KeyedException extends RuntimeException {
  private final transient ErrorKey errorKey;
  private final transient Object[] args;

  protected KeyedException(ErrorKey errorKey, Object... args) {
    super(errorKey.key());
    this.errorKey = errorKey;
    this.args = args;
  }

  public ErrorKey errorKey() {
    return errorKey;
  }

  public Object[] args() {
    return args;
  }
}
