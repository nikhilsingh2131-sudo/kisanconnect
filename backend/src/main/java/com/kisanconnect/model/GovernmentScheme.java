package com.kisanconnect.model;

import jakarta.persistence.*;

@Entity
public class GovernmentScheme {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    public String name;
    @Column(length = 600) public String description, eligibility, benefits;
    public String officialUrl;
}
