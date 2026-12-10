package com.acme.billing.domain.exception;

import com.acme.billing.shared.ErrorKey;

public enum BillingErrorKey implements ErrorKey {
  INVOICE_NOT_DRAFT("billing.invoice.not-draft"),
  INVOICE_NOT_FOUND("billing.invoice.not-found");

  private final String key;

  BillingErrorKey(String key) {
    this.key = key;
  }

  @Override
  public String key() {
    return key;
  }
}
