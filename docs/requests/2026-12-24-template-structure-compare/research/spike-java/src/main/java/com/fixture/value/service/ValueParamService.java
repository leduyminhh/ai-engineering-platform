package com.fixture.value.service;

import org.springframework.beans.factory.annotation.Value;

public class ValueParamService {
  public void dat(@Value("${a.b}") String x) {}
}
