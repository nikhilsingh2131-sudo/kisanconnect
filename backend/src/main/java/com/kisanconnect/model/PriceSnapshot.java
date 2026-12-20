package com.kisanconnect.model;

import jakarta.persistence.*;
import java.time.LocalDate;

/** One real AGMARKNET price row, stored the first time we see it so price history builds up day by day. */
@Entity
@Table(indexes = @Index(columnList = "state,market,commodity"),
       uniqueConstraints = @UniqueConstraint(columnNames = {"state", "market", "commodity", "variety", "price_date"}))
public class PriceSnapshot {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    // lengths are limited so the composite unique key fits MySQL's 3072 byte index limit (utf8mb4)
    @Column(length = 100) public String state;
    public String district;
    @Column(length = 150) public String market;
    @Column(length = 100) public String commodity;
    @Column(length = 100) public String variety = ""; // never null, part of the unique key
    @Column(name = "price_date") public LocalDate date;
    public Integer minPrice, maxPrice, modalPrice;
}
