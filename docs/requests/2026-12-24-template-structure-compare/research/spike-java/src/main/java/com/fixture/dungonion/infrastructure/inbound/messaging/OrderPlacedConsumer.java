package com.fixture.dungonion.infrastructure.inbound.messaging;

import com.fixture.dungonion.application.service.PlaceOrder;
import com.fixture.dungonion.infrastructure.config.ConsumerProperties;
import com.fixture.dungonion.infrastructure.inbound.messaging.mapper.OrderMessageMapper;

public class OrderPlacedConsumer {
  private final PlaceOrder placeOrder = new PlaceOrder();
  private final OrderMessageMapper mapper = new OrderMessageMapper();
  private ConsumerProperties properties;
}
