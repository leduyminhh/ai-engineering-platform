package com.acme.billing.mapping;

import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Entity persistence: Lombok chỉ getter/setter, không @Data (equals/hashCode theo id do JPA lo). */
@Getter
@Setter
@NoArgsConstructor
public class InvoiceEntity {
  private String id;
  private BigDecimal amount;
}
