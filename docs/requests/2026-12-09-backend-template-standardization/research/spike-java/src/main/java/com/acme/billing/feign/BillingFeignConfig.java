package com.acme.billing.feign;

import feign.codec.ErrorDecoder;
import org.springframework.context.annotation.Bean;

// Cố ý không gắn @Configuration: nếu bị component scan quét, decoder này áp cho mọi Feign client của ứng dụng.
public class BillingFeignConfig {

  @Bean
  ErrorDecoder billingErrorDecoder() {
    return new FeignErrorDecoder();
  }
}
