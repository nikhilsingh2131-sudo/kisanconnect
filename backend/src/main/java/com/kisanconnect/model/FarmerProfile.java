package com.kisanconnect.model;

import jakarta.persistence.*;

@Entity
public class FarmerProfile {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @OneToOne public User user;
    public Double landAcres;
    @Column(length = 300) public String primaryCrops;
}
