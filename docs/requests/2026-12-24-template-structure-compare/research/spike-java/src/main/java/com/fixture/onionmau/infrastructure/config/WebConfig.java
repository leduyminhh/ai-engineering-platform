package com.fixture.onionmau.infrastructure.config;

import com.fixture.onionmau.infrastructure.persistence.adapter.JpaInvoiceRepository;
import com.fixture.onionmau.infrastructure.web.InvoiceController;

public class WebConfig {
  public InvoiceController controller;
  public JpaInvoiceRepository repository;
}
