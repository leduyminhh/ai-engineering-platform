package com.fixture.onionmau.bootstrap.config;

import com.fixture.onionmau.application.port.NotificationGateway;
import com.fixture.onionmau.application.service.IssueInvoiceService;
import com.fixture.onionmau.domain.repository.InvoiceRepository;
import com.fixture.onionmau.domain.service.PricingService;

public class BeanConfig {
  public IssueInvoiceService issueInvoiceService(InvoiceRepository repository, NotificationGateway notification) {
    return new IssueInvoiceService(repository, new PricingService(), notification);
  }
}
