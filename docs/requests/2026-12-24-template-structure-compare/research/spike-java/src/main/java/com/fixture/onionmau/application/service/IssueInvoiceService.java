package com.fixture.onionmau.application.service;

import com.fixture.onionmau.application.port.NotificationGateway;
import com.fixture.onionmau.domain.model.invoice.Invoice;
import com.fixture.onionmau.domain.repository.InvoiceRepository;
import com.fixture.onionmau.domain.service.PricingService;

public class IssueInvoiceService {
  private final InvoiceRepository repository;
  private final PricingService pricing;
  private final NotificationGateway notification;

  public IssueInvoiceService(InvoiceRepository repository, PricingService pricing, NotificationGateway notification) {
    this.repository = repository;
    this.pricing = pricing;
    this.notification = notification;
  }

  public void issue() {
    Invoice invoice = new Invoice();
    pricing.tinh(invoice);
    repository.save(invoice);
    notification.send();
  }
}
