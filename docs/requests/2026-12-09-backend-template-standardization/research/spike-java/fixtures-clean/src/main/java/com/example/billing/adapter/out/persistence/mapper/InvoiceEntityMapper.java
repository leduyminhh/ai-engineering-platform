package com.example.billing.adapter.out.persistence.mapper;

import com.example.billing.adapter.out.persistence.entity.InvoiceEntity;
import com.example.billing.entity.Invoice;

public final class InvoiceEntityMapper {
    public InvoiceEntity toEntity(Invoice invoice) {
        return new InvoiceEntity(invoice.id(), invoice.amount());
    }

    public Invoice toDomain(InvoiceEntity entity) {
        return new Invoice(entity.getId(), entity.getAmount());
    }
}
