package com.example.billing.usecase.port.in;

import com.example.billing.usecase.command.PlaceInvoiceCommand;

public interface PlaceInvoiceInputBoundary {
    void execute(PlaceInvoiceCommand command);
}
