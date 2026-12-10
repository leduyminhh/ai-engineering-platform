package com.acme.billing.domain.exception;

import com.acme.billing.shared.KeyedException;

public class InvoiceNotDraftException extends KeyedException {
  public InvoiceNotDraftException(String invoiceId) {
    super(BillingErrorKey.INVOICE_NOT_DRAFT, invoiceId);
  }
}
