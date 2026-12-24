package com.fixture.onionmau.domain.repository;

import com.fixture.onionmau.domain.model.invoice.Invoice;

public interface InvoiceRepository {
  void save(Invoice invoice);
}
