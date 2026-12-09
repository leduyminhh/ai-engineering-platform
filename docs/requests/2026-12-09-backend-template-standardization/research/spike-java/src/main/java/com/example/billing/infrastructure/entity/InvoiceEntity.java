package com.example.billing.infrastructure.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import java.util.Objects;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Entity JPA tuân thủ: @Getter/@Setter được phép, không @Data; equals/hashCode viết tay theo id. */
@Entity
@Getter
@Setter
@NoArgsConstructor
public class InvoiceEntity {
  @Id private String id;

  @Override
  public boolean equals(Object o) {
    return o instanceof InvoiceEntity other && Objects.equals(id, other.id);
  }

  @Override
  public int hashCode() {
    return Objects.hashCode(id);
  }
}
