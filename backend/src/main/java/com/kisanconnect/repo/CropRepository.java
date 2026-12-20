package com.kisanconnect.repo;

import com.kisanconnect.model.*;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CropRepository extends JpaRepository<Crop, Long> {
    Optional<Crop> findByName(String name);
}
