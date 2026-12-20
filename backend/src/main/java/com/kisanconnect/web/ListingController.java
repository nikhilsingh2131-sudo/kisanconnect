package com.kisanconnect.web;

import com.kisanconnect.model.*;
import com.kisanconnect.repo.*;
import com.kisanconnect.service.NotificationService;
import com.kisanconnect.service.Views;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/listings")
public class ListingController {
    public record ListingRequest(@NotNull Long cropId, @NotNull @Min(1) Integer quantity, @NotNull @Min(1) Integer expectedPrice, String description) {}

    private final CropListingRepository listings; private final CropRepository crops; private final UserRepository users;
    private final CurrentUser current; private final Views views; private final NotificationService notes;
    public ListingController(CropListingRepository listings, CropRepository crops, UserRepository users, CurrentUser current, Views views, NotificationService notes) {
        this.listings = listings; this.crops = crops; this.users = users; this.current = current; this.views = views; this.notes = notes;
    }

    @GetMapping
    public List<Views.ListingView> search(@RequestParam(required = false) String search, @RequestParam(required = false) String crop,
                                          @RequestParam(required = false) Long farmerId, @RequestParam(required = false) Double radiusKm) {
        User me = current.get();
        String q = search == null ? "" : search.toLowerCase().trim();
        List<Views.ListingView> out = listings.findByStatusOrderByIdDesc("ACTIVE").stream()
                .filter(l -> crop == null || crop.isBlank() || l.crop.name.equals(crop))
                .filter(l -> farmerId == null || l.farmer.id.equals(farmerId))
                .filter(l -> q.isEmpty() || (l.crop.name + " " + l.location + " " + l.description + " " + l.farmer.name).toLowerCase().contains(q))
                .map(l -> views.listing(l, me.lat, me.lng))
                .filter(v -> radiusKm == null || (v.distanceKm() != null && v.distanceKm() <= radiusKm))
                .collect(Collectors.toCollection(ArrayList::new));
        out.sort(Comparator.comparingDouble(v -> v.distanceKm() == null ? Double.MAX_VALUE : v.distanceKm()));
        return out;
    }

    @GetMapping("/mine")
    public List<Views.ListingView> mine() {
        User me = current.require("FARMER");
        return listings.findByFarmerIdOrderByIdDesc(me.id).stream().map(l -> views.listing(l, me.lat, me.lng)).toList();
    }

    @GetMapping("/{id}")
    public Views.ListingView get(@PathVariable Long id) {
        User me = current.get();
        return views.listing(find(id), me.lat, me.lng);
    }

    @PostMapping
    public Views.ListingView create(@Valid @RequestBody ListingRequest r) {
        User f = current.require("FARMER");
        if (f.lat == null || f.state == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Set your location first");
        CropListing l = new CropListing();
        l.farmer = f; l.lat = f.lat; l.lng = f.lng; l.district = f.district; l.state = f.state; l.village = f.village;
        l.location = String.join(", ", Arrays.stream(new String[]{f.village, f.district, f.state}).filter(x -> x != null && !x.isBlank()).toList());
        apply(l, r);
        final CropListing saved = listings.save(l);
        if (f.district != null && !f.district.isBlank()) {
            String msg = "New " + saved.crop.name + " listing in " + f.district + ": " + saved.quantity + " qtl at Rs " + saved.expectedPrice + "/qtl.";
            users.findByRoleAndDistrictIgnoreCase("BUYER", f.district).stream().limit(50)
                    .forEach(b -> notes.push(b, msg, "/app/listings/" + saved.id));
        }
        return views.listing(saved, f.lat, f.lng);
    }

    @PutMapping("/{id}")
    public Views.ListingView update(@PathVariable Long id, @Valid @RequestBody ListingRequest r) {
        CropListing l = owned(id); apply(l, r); l = listings.save(l);
        return views.listing(l, l.farmer.lat, l.farmer.lng);
    }

    @DeleteMapping("/{id}")
    public Map<String, Boolean> delete(@PathVariable Long id) { listings.delete(owned(id)); return Map.of("ok", true); }

    private CropListing find(Long id) {
        return listings.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Listing not found"));
    }

    private CropListing owned(Long id) {
        User u = current.require("FARMER");
        CropListing l = find(id);
        if (!l.farmer.id.equals(u.id)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your listing");
        return l;
    }

    private void apply(CropListing l, ListingRequest r) {
        l.crop = crops.findById(r.cropId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown crop"));
        l.quantity = r.quantity(); l.expectedPrice = r.expectedPrice(); l.description = r.description();
    }
}
