package com.fixture.value.service;

import org.springframework.beans.factory.annotation.Value;

public class ValueMethodService {
  @Value("${a.b}")
  public void setX(String x) {}
}
