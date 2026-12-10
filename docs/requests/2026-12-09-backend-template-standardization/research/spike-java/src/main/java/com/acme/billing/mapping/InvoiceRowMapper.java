package com.acme.billing.mapping;

import java.math.BigDecimal;

/** J2: class viết tay, không Spring, không MapStruct; dùng cho dòng SQL thuần hoặc ACL dịch ngữ nghĩa. */
public final class InvoiceRowMapper {

  public Invoice toDomain(Object[] row) {
    return new Invoice((String) row[0], new BigDecimal(String.valueOf(row[1])));
  }
}
