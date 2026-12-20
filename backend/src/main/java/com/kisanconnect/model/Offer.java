package com.kisanconnect.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class Offer {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(optional = false) public CropListing listing;
    @ManyToOne(optional = false) public User buyer;
    public Integer price, quantity;
    @Column(length = 500) public String message;
    public String status = "PENDING";
    public Instant createdAt = Instant.now();
}
