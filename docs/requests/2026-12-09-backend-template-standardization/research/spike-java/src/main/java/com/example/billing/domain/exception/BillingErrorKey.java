package com.example.billing.domain.exception;

import com.example.billing.shared.ErrorKey;

public enum BillingErrorKey implements ErrorKey {
  INVOICE_NOT_DRAFT("billing.invoice.not-draft");

  private final String key;

  BillingErrorKey(String key) {
    this.key = key;
  }

  @Override
  public String key() {
    return key;
  }
}
