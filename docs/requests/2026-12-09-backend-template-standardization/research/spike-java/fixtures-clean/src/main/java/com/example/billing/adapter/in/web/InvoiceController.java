package com.example.billing.adapter.in.web;

import com.example.billing.adapter.in.presenter.InvoicePresenter;
import com.example.billing.adapter.in.web.dto.PlaceInvoiceRequest;
import com.example.billing.adapter.in.web.view.InvoiceViewModel;
import com.example.billing.usecase.command.PlaceInvoiceCommand;
import com.example.billing.usecase.port.in.PlaceInvoiceInputBoundary;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/invoices")
public class InvoiceController {
    private final PlaceInvoiceInputBoundary placeInvoice;
    private final InvoicePresenter presenter;

    public InvoiceController(PlaceInvoiceInputBoundary placeInvoice, InvoicePresenter presenter) {
        this.placeInvoice = placeInvoice;
        this.presenter = presenter;
    }

    @PostMapping
    public InvoiceViewModel place(@RequestBody PlaceInvoiceRequest request) {
        placeInvoice.execute(new PlaceInvoiceCommand(request.id(), request.amount()));
        return presenter.viewModel();
    }
}
