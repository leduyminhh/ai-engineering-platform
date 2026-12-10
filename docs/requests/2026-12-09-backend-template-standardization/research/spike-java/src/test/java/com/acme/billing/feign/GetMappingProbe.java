package com.acme.billing.feign;

import com.acme.billing.contract.InvoiceResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/** Đối chứng của HttpExchangeProbe: cùng chữ ký, chỉ khác annotation, nên lỗi của probe kia là do annotation. */
interface GetMappingProbe {

  @GetMapping("/invoices/{id}")
  InvoiceResponse get(@PathVariable("id") String id);
}
