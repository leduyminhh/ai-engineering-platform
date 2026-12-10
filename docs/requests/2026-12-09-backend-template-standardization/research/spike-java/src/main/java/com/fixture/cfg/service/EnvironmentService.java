package com.fixture.cfg.service;

import org.springframework.core.env.Environment;

/** Fixture vi phạm: đọc Environment ngoài gói config. */
public class EnvironmentService {
  private final Environment env;

  public EnvironmentService(Environment env) {
    this.env = env;
  }

  public String zone() {
    return env.getProperty("app.billing.zone");
  }
}
