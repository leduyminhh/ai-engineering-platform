package com.fixture.value.config;

import org.springframework.beans.factory.annotation.Value;

public class OkProperties {
  public OkProperties(@Value("${a.b}") String x) {}
}
