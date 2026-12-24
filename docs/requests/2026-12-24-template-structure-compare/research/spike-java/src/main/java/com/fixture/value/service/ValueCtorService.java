package com.fixture.value.service;

import org.springframework.beans.factory.annotation.Value;

public class ValueCtorService {
  public ValueCtorService(@Value("${a.b}") String x) {}
}
