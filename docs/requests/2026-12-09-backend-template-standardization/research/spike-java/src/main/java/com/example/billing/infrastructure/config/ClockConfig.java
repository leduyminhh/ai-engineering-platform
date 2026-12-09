package com.example.billing.infrastructure.config;

import org.springframework.beans.factory.annotation.Value;

/** Lớp trong gói `config` được phép dùng @Value; nơi khác phải nhận giá trị qua constructor. */
public class ClockConfig {
  @Value("${app.billing.zone:Asia/Ho_Chi_Minh}")
  private String zone;

  public String zone() {
    return zone;
  }
}
