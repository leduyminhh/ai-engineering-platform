package com.acme.billing.feign;

import com.acme.billing.contract.InvoiceResponse;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.service.annotation.GetExchange;

/** Interface kiểu Spring 6 `@HttpExchange`, dùng để thử Feign có hiểu không. */
interface HttpExchangeProbe {

  @GetExchange("/invoices/{id}")
  InvoiceResponse get(@PathVariable("id") String id);
}
