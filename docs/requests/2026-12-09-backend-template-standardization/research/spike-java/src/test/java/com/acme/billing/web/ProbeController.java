package com.acme.billing.web;

import com.acme.billing.domain.exception.InvoiceNotDraftException;
import com.acme.billing.domain.exception.InvoiceNotFoundException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Controller chỉ có trong test: ném hai loại exception có key để thử handler. */
@RestController
class ProbeController {

  @GetMapping("/probe/not-draft")
  void notDraft() {
    throw new InvoiceNotDraftException("INV-9");
  }

  @GetMapping("/probe/not-found")
  void notFound() {
    throw new InvoiceNotFoundException("INV-404");
  }
}
