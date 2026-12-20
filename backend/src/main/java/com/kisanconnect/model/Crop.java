package com.kisanconnect.model;

import jakarta.persistence.*;

@Entity
public class Crop {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    public String name, category, imageUrl;
    /** Regex (case-insensitive) used to match this crop to AGMARKNET commodity names, e.g. "soyabean|soybean". */
    public String keyword;
}
