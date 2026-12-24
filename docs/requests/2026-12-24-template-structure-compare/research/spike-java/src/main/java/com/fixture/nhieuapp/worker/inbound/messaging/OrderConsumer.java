package com.fixture.nhieuapp.worker.inbound.messaging;

import com.fixture.nhieuapp.core.infrastructure.out.persistence.OrderJpaAdapter;

public class OrderConsumer {
  private final OrderJpaAdapter adapter = new OrderJpaAdapter();
}
