package com.fixture.dungclean.adapter.in.messaging;

import com.fixture.dungclean.adapter.in.messaging.mapper.OrderMessageMapper;
import com.fixture.dungclean.usecase.PlaceOrder;

public class OrderPlacedConsumer {
  private final PlaceOrder placeOrder = new PlaceOrder();
  private final OrderMessageMapper mapper = new OrderMessageMapper();
}
