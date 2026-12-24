package com.fixture.onionmau.infrastructure.web;

import com.fixture.onionmau.application.service.IssueInvoiceService;

public class InvoiceController {
  private final IssueInvoiceService service;

  public InvoiceController(IssueInvoiceService service) {
    this.service = service;
  }

  public void post() {
    service.issue();
  }
}
