package com.fixture.shared.shared;

import com.fixture.shared.domain.Money;
import org.springframework.stereotype.Component;

/** Fixture vi phạm: shared import domain và Spring. */
@Component
public class LeakyShared {
  public Money zero() {
    return new Money();
  }
}
