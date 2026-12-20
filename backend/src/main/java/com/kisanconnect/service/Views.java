package com.kisanconnect.service;

import com.kisanconnect.model.*;
import com.kisanconnect.repo.*;
import java.time.Instant;
import java.time.LocalDate;
import org.springframework.stereotype.Component;

/** Response shapes. Phone and email are NEVER included here; they are only released by PeopleController.contact(). */
@Component
public class Views {
    public record PersonView(Long id, String name, String role, String district, String state, String village,
                             Double landAcres, String primaryCrops, String businessName, String buyerType, String memberSince, Double distanceKm) {}
    public record ListingView(Long id, Crop crop, Integer quantity, Integer expectedPrice, String district, String state, String village,
                              String location, String description, String status, LocalDate createdAt, String imageUrl,
                              Double lat, Double lng, Double distanceKm, PersonView farmer) {}
    public record OfferView(Long id, ListingView listing, PersonView buyer, Integer price, Integer quantity, String message, String status, Instant createdAt) {}
    public record MeView(Long id, String name, String email, String role, String phone, String district, String state,
                         String village, Double lat, Double lng, Double landAcres, String primaryCrops, String businessName, String buyerType) {}

    private final FarmerProfileRepository farmers; private final BuyerProfileRepository buyers;
    public Views(FarmerProfileRepository farmers, BuyerProfileRepository buyers) { this.farmers = farmers; this.buyers = buyers; }

    public static double km(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1), dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 6371.0 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
    private static Double r1(double v) { return Math.round(v * 10) / 10.0; }
    private static Double r2(Double v) { return v == null ? null : Math.round(v * 100) / 100.0; } // ~1 km precision only

    public Double distance(Double fromLat, Double fromLng, Double lat, Double lng) {
        if (fromLat == null || fromLng == null || lat == null || lng == null) return null;
        return r1(km(fromLat, fromLng, lat, lng));
    }

    public PersonView person(User u, Double distanceKm) {
        Double acres = null; String crops = null, biz = null, type = null;
        if ("FARMER".equals(u.role)) {
            FarmerProfile fp = farmers.findByUserId(u.id).orElse(null);
            if (fp != null) { acres = fp.landAcres; crops = fp.primaryCrops; }
        } else if ("BUYER".equals(u.role)) {
            BuyerProfile bp = buyers.findByUserId(u.id).orElse(null);
            if (bp != null) { biz = bp.businessName; type = bp.buyerType; }
        }
        String since = u.createdAt == null ? null : u.createdAt.toString().substring(0, 10);
        return new PersonView(u.id, u.name, u.role, u.district, u.state, u.village, acres, crops, biz, type, since, distanceKm);
    }

    public ListingView listing(CropListing l, Double fromLat, Double fromLng) {
        return new ListingView(l.id, l.crop, l.quantity, l.expectedPrice, l.district, l.state, l.village, l.location, l.description, l.status,
                l.createdAt, l.crop.imageUrl, r2(l.lat), r2(l.lng), distance(fromLat, fromLng, l.lat, l.lng), person(l.farmer, null));
    }

    public OfferView offer(Offer o, Double fromLat, Double fromLng) {
        return new OfferView(o.id, listing(o.listing, fromLat, fromLng), person(o.buyer, null), o.price, o.quantity, o.message, o.status, o.createdAt);
    }

    public MeView me(User u) {
        PersonView p = person(u, null);
        return new MeView(u.id, u.name, u.email, u.role, u.phone, u.district, u.state, u.village, u.lat, u.lng,
                p.landAcres(), p.primaryCrops(), p.businessName(), p.buyerType());
    }
}
