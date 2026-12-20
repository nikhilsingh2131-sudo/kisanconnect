package com.kisanconnect.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    public String name;
    @Column(unique = true, nullable = false) public String email;
    @JsonIgnore public String passwordHash;
    public String role; // FARMER, BUYER, ADMIN
    @Column(unique = true) public String phone; // optional contact number (not verified)
    @com.fasterxml.jackson.annotation.JsonIgnore public boolean emailVerified = true; // legacy column kept so existing databases keep working; always true, no OTP anymore
    public String district, state, village;
    public Double lat, lng;
    public Instant createdAt = Instant.now();
}
