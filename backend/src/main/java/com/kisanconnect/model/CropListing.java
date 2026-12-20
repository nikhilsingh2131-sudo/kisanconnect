package com.kisanconnect.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
public class CropListing {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(optional = false) public User farmer;
    @ManyToOne(optional = false) public Crop crop;
    public Integer quantity, expectedPrice;
    public String district, state, village, location;
    public Double lat, lng;
    @Column(length = 1000) public String description;
    public String status = "ACTIVE";
    public LocalDate createdAt = LocalDate.now();
}
