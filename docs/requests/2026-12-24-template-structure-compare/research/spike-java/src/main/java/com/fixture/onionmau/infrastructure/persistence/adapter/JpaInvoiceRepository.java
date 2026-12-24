package com.fixture.onionmau.infrastructure.persistence.adapter;

import com.fixture.onionmau.domain.model.invoice.Invoice;
import com.fixture.onionmau.domain.repository.InvoiceRepository;

public class JpaInvoiceRepository implements InvoiceRepository {
  @Override
  public void save(Invoice invoice) {}
}
