package com.example.billing.domain.exception;

import com.example.billing.shared.KeyedException;

public class InvoiceNotDraftException extends KeyedException {
  public InvoiceNotDraftException(String invoiceId) {
    super(BillingErrorKey.INVOICE_NOT_DRAFT, invoiceId);
  }
}
