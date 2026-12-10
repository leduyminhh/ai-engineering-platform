package com.fixture.lombokdata.infrastructure.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import lombok.Data;

/** Fixture vi phạm: @Data ở entity JPA sinh equals/hashCode. */
@Entity
@Data
public class OrderEntity {
  @Id private String id;
}
