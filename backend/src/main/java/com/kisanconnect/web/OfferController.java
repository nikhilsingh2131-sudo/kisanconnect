package com.kisanconnect.web;

import com.kisanconnect.model.*;
import com.kisanconnect.repo.*;
import com.kisanconnect.service.NotificationService;
import com.kisanconnect.service.Views;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/offers")
public class OfferController {
    public record OfferRequest(@NotNull Long listingId, @NotNull @Min(1) Integer price, @NotNull @Min(1) Integer quantity, String message) {}
    public record StatusRequest(@NotBlank String status) {}

    private final OfferRepository offers; private final CropListingRepository listings; private final NotificationService notes;
    private final CurrentUser current; private final Views views;
    public OfferController(OfferRepository offers, CropListingRepository listings, NotificationService notes, CurrentUser current, Views views) {
        this.offers = offers; this.listings = listings; this.notes = notes; this.current = current; this.views = views;
    }

    @PostMapping
    public Views.OfferView send(@Valid @RequestBody OfferRequest r) {
        User buyer = current.require("BUYER");
        CropListing l = listings.findById(r.listingId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));
        if (!"ACTIVE".equals(l.status)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Listing is not active");
        if (r.quantity() > l.quantity) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity exceeds what is available");
        if (offers.existsByListingIdAndBuyerIdAndStatus(l.id, buyer.id, "PENDING"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You already have a pending offer on this listing");
        Offer o = new Offer();
        o.listing = l; o.buyer = buyer; o.price = r.price(); o.quantity = r.quantity(); o.message = r.message();
        o = offers.save(o);
        notes.push(l.farmer, buyer.name + " offered Rs " + r.price() + "/qtl for " + r.quantity() + " qtl of your " + l.crop.name + ".", "/app/offers");
        return views.offer(o, buyer.lat, buyer.lng);
    }

    @GetMapping("/mine")
    public List<Views.OfferView> mine() {
        User u = current.get();
        List<Offer> rows = switch (u.role) {
            case "BUYER" -> offers.findByBuyerIdOrderByIdDesc(u.id);
            case "FARMER" -> offers.findByListingFarmerIdOrderByIdDesc(u.id);
            default -> offers.findAll();
        };
        return rows.stream().map(o -> views.offer(o, u.lat, u.lng)).toList();
    }

    @PutMapping("/{id}/status")
    public Views.OfferView decide(@PathVariable Long id, @Valid @RequestBody StatusRequest r) {
        User farmer = current.require("FARMER");
        Offer o = offers.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Offer not found"));
        if (!o.listing.farmer.id.equals(farmer.id)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your listing");
        if (!List.of("ACCEPTED", "REJECTED").contains(r.status())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be ACCEPTED or REJECTED");
        if (!"PENDING".equals(o.status)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Offer already " + o.status.toLowerCase());
        o.status = r.status();
        o = offers.save(o);
        String verb = r.status().equals("ACCEPTED") ? "accepted. You can now view the farmer's contact details." : "rejected by the farmer.";
        notes.push(o.buyer, "Your offer on " + o.listing.crop.name + " was " + verb, "/app/offers");
        return views.offer(o, farmer.lat, farmer.lng);
    }
}
