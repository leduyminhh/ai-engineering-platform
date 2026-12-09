package com.acme.billing.web;

import com.acme.billing.domain.exception.InvoiceNotDraftException;
import com.acme.billing.domain.exception.InvoiceNotFoundException;
import com.acme.billing.feign.RemoteBillingException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Controller chỉ có trong test: ném hai loại exception có key để thử handler. */
@RestController
class ProbeController {

  @GetMapping("/probe/not-draft")
  void notDraft() {
    throw new InvoiceNotDraftException("INV-9");
  }

  @GetMapping("/probe/remote")
  void remote() {
    throw new RemoteBillingException(RemoteBillingException.NOT_FOUND, "INV-7");
  }

  @GetMapping("/probe/not-found")
  void notFound() {
    throw new InvoiceNotFoundException("INV-404");
  }
}
