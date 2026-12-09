package com.acme.billing.mapping;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;

class MappingTest {

  @Test
  void j1MapStructMapsBothDirections() {
    InvoiceEntityMapper mapper = Mappers.getMapper(InvoiceEntityMapper.class);
    Invoice invoice = new Invoice("INV-1", new BigDecimal("12.50"));

    InvoiceEntity entity = mapper.toEntity(invoice);

    assertThat(entity.getId()).isEqualTo("INV-1");
    assertThat(entity.getAmount()).isEqualByComparingTo("12.50");
    assertThat(mapper.toDomain(entity)).isEqualTo(invoice);
  }

  @Test
  void j2HandWrittenMapperMapsRow() {
    Invoice invoice = new InvoiceRowMapper().toDomain(new Object[] {"INV-2", 7});

    assertThat(invoice).isEqualTo(new Invoice("INV-2", new BigDecimal("7")));
  }
}
