package com.kisanconnect.repo;

import com.kisanconnect.model.*;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CropListingRepository extends JpaRepository<CropListing, Long> {
    List<CropListing> findByStatusOrderByIdDesc(String status);
    List<CropListing> findByFarmerIdOrderByIdDesc(Long farmerId);
}
