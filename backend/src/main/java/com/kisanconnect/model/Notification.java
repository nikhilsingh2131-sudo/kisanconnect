package com.kisanconnect.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
public class Notification {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne @JsonIgnore public User user;
    @Column(length = 500) public String message;
    public String link;
    @Column(name = "is_read") public boolean read = false;
    public Instant createdAt = Instant.now();
}
