package com.example.billing.framework.config;

import com.example.billing.adapter.in.presenter.InvoicePresenter;
import com.example.billing.adapter.out.persistence.InvoiceGatewayImpl;
import com.example.billing.adapter.out.persistence.mapper.InvoiceEntityMapper;
import com.example.billing.usecase.interactor.PlaceInvoiceInteractor;
import com.example.billing.usecase.port.in.PlaceInvoiceInputBoundary;
import com.example.billing.usecase.port.out.InvoiceGateway;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class InvoiceWiring {
    @Bean
    InvoicePresenter invoicePresenter() {
        return new InvoicePresenter();
    }

    @Bean
    InvoiceGateway invoiceGateway() {
        return new InvoiceGatewayImpl(new InvoiceEntityMapper());
    }

    @Bean
    PlaceInvoiceInputBoundary placeInvoice(InvoiceGateway gateway, InvoicePresenter presenter) {
        return new PlaceInvoiceInteractor(gateway, presenter);
    }
}
