package com.kisanconnect.model;

import jakarta.persistence.*;

@Entity
public class BuyerProfile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @OneToOne public User user;
    public String businessName;
    public String buyerType; // Trader, Mill, Exporter, Retailer, Processor ...
}
