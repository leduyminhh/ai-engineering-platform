package com.acme.billing.domain.exception;

import com.acme.billing.shared.KeyedException;

public class InvoiceNotFoundException extends KeyedException {
  public InvoiceNotFoundException(String invoiceId) {
    super(BillingErrorKey.INVOICE_NOT_FOUND, invoiceId);
  }
}
