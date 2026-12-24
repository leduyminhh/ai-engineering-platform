package com.fixture.dungonion.infrastructure.config;

import com.fixture.dungonion.infrastructure.persistence.OrderJpaAdapter;

public class AdapterWiring {
  private final OrderJpaAdapter adapter = new OrderJpaAdapter();
}
