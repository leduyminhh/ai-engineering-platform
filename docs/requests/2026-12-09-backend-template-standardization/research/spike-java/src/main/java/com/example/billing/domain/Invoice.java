package com.example.billing.domain;

import lombok.Getter;

/** Aggregate tuân thủ: Lombok chỉ @Getter, trạng thái đổi qua hành vi. */
@Getter
public class Invoice {
  private final String id;
  private boolean draft = true;

  public Invoice(String id) {
    this.id = id;
  }

  public void issue() {
    draft = false;
  }
}
