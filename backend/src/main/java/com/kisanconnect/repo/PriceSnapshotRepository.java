package com.kisanconnect.repo;

import com.kisanconnect.model.*;
import java.time.LocalDate;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PriceSnapshotRepository extends JpaRepository<PriceSnapshot, Long> {
    List<PriceSnapshot> findByStateIgnoreCaseAndDateGreaterThanEqual(String state, LocalDate since);
    List<PriceSnapshot> findByStateIgnoreCaseAndDateIn(String state, Collection<LocalDate> dates);
    List<PriceSnapshot> findByStateIgnoreCaseAndMarketIgnoreCaseAndCommodityIgnoreCaseAndVarietyIgnoreCaseOrderByDateAsc(
            String state, String market, String commodity, String variety);
}
