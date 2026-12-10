package com.acme.billing.mapping;

import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;

/** J1: MapStruct, dùng khi hai mô hình khớp tên field; thiếu field đích là lỗi biên dịch. */
@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface InvoiceEntityMapper {

  InvoiceEntity toEntity(Invoice invoice);

  Invoice toDomain(InvoiceEntity entity);
}
