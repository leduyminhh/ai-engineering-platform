package com.example.billing.usecase.port.out;

import com.example.billing.entity.Invoice;

public interface InvoiceGateway {
    void save(Invoice invoice);
}
