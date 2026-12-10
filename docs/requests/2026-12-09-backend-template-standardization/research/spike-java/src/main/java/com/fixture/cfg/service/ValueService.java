package com.fixture.cfg.service;

import org.springframework.beans.factory.annotation.Value;

/** Fixture vi phạm: @Value ngoài gói config. */
public class ValueService {
  @Value("${app.price.rate:1}")
  private int rate;

  public int rate() {
    return rate;
  }
}
