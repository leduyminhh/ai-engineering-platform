package com.fixture.shared.shared;

import com.fixture.shared.domain.Money;

/** Fixture vi phạm một nửa: shared import domain, không Spring. */
public class ImportsDomain {
  public Money zero() {
    return new Money();
  }
}
