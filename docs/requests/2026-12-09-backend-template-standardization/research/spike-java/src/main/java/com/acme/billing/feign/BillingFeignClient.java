package com.acme.billing.feign;

import com.acme.billing.contract.InvoiceResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
    name = "billing",
    url = "${billing.client.url:http://localhost:8080}",
    configuration = BillingFeignConfig.class)
public interface BillingFeignClient {

  @GetMapping("/invoices/{id}")
  InvoiceResponse get(@PathVariable("id") String id);
}
