package com.example.billing.adapter.out.persistence;

import com.example.billing.adapter.out.persistence.entity.InvoiceEntity;
import com.example.billing.adapter.out.persistence.mapper.InvoiceEntityMapper;
import com.example.billing.entity.Invoice;
import com.example.billing.usecase.port.out.InvoiceGateway;
import java.util.HashMap;
import java.util.Map;

public class InvoiceGatewayImpl implements InvoiceGateway {
    private final Map<String, InvoiceEntity> store = new HashMap<>();
    private final InvoiceEntityMapper mapper;

    public InvoiceGatewayImpl(InvoiceEntityMapper mapper) {
        this.mapper = mapper;
    }

    @Override
    public void save(Invoice invoice) {
        store.put(invoice.id(), mapper.toEntity(invoice));
    }
}
