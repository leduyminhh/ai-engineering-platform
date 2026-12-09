package com.example.billing.usecase.command;

public record PlaceInvoiceCommand(String id, long amount) {}
