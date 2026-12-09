package com.example.billing.adapter.out.persistence.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import lombok.Setter;

@Entity
@Setter
public class InvoiceEntity {
    @Id
    private String id;
    private long amount;

    protected InvoiceEntity() {}

    public InvoiceEntity(String id, long amount) {
        this.id = id;
        this.amount = amount;
    }

    public String getId() {
        return id;
    }

    public long getAmount() {
        return amount;
    }
}
