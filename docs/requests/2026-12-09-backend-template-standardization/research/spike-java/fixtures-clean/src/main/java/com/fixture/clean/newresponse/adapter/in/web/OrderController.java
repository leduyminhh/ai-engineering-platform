package com.fixture.clean.newresponse.adapter.in.web;

import com.fixture.clean.newresponse.adapter.in.web.dto.OrderResponse;

public class OrderController {
    public OrderResponse get() {
        return new OrderResponse("1");
    }
}
