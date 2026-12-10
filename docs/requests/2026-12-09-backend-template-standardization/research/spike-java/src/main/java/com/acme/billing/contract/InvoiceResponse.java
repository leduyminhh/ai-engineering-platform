package com.acme.billing.contract;

/** DTO của module `billing-api-contract`: provider và consumer cùng dùng một kiểu, không khai lại. */
public record InvoiceResponse(String id, String status) {}
