package com.example.billing.adapter.in.presenter;

import com.example.billing.adapter.in.web.view.InvoiceViewModel;
import com.example.billing.usecase.port.out.PlaceInvoiceOutputBoundary;
import com.example.billing.usecase.port.out.PlaceInvoiceOutputData;

public class InvoicePresenter implements PlaceInvoiceOutputBoundary {
    private InvoiceViewModel viewModel;

    @Override
    public void present(PlaceInvoiceOutputData data) {
        this.viewModel = new InvoiceViewModel(data.id(), data.amount() + " VND");
    }

    public InvoiceViewModel viewModel() {
        return viewModel;
    }
}
