package com.example.billing.infrastructure.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Entity JPA tuân thủ: @Getter/@Setter được phép, không @Data, không @EqualsAndHashCode. */
@Entity
@Getter
@Setter
@NoArgsConstructor
public class InvoiceEntity {
  @Id private String id;
}
