package com.acme.billing.feign;

import feign.codec.ErrorDecoder;
import org.springframework.context.annotation.Bean;

// Cố ý không gắn @Configuration (khuyến nghị của Spring Cloud OpenFeign `[Unverified]` chưa thử quét thật): tránh decoder áp cho mọi Feign client.
public class BillingFeignConfig {

  @Bean
  ErrorDecoder billingErrorDecoder() {
    return new FeignErrorDecoder();
  }
}
