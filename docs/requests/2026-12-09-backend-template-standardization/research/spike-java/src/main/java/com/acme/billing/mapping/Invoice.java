package com.acme.billing.mapping;

import java.math.BigDecimal;

/** Mô hình domain của spike: record bất biến, không phụ thuộc framework. */
public record Invoice(String id, BigDecimal amount) {}
