package com.fixture.cfg.service;

/** Fixture vi phạm: System.getenv ngoài gói config. */
public class GetenvService {
  public String home() {
    return System.getenv("HOME");
  }
}
