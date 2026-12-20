package com.kisanconnect.repo;

import com.kisanconnect.model.*;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OfferRepository extends JpaRepository<Offer, Long> {
    List<Offer> findByBuyerIdOrderByIdDesc(Long buyerId);
    List<Offer> findByListingFarmerIdOrderByIdDesc(Long farmerId);
    long countByStatus(String status);
    boolean existsByListingIdAndBuyerIdAndStatus(Long listingId, Long buyerId, String status);
}
