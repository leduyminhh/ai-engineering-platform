package com.example.billing.usecase.interactor;

import com.example.billing.entity.Invoice;
import com.example.billing.usecase.command.PlaceInvoiceCommand;
import com.example.billing.usecase.port.in.PlaceInvoiceInputBoundary;
import com.example.billing.usecase.port.out.InvoiceGateway;
import com.example.billing.usecase.port.out.PlaceInvoiceOutputBoundary;
import com.example.billing.usecase.port.out.PlaceInvoiceOutputData;

public class PlaceInvoiceInteractor implements PlaceInvoiceInputBoundary {
    private final InvoiceGateway gateway;
    private final PlaceInvoiceOutputBoundary output;

    public PlaceInvoiceInteractor(InvoiceGateway gateway, PlaceInvoiceOutputBoundary output) {
        this.gateway = gateway;
        this.output = output;
    }

    @Override
    public void execute(PlaceInvoiceCommand command) {
        gateway.save(new Invoice(command.id(), command.amount()));
        output.present(new PlaceInvoiceOutputData(command.id(), command.amount()));
    }
}
