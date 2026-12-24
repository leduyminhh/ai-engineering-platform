package com.fixture.dunghex.inbound.messaging;

import com.fixture.dunghex.application.command.PlaceOrder;
import com.fixture.dunghex.inbound.messaging.mapper.OrderMessageMapper;

public class OrderPlacedConsumer {
  private final PlaceOrder placeOrder = new PlaceOrder();
  private final OrderMessageMapper mapper = new OrderMessageMapper();
}
