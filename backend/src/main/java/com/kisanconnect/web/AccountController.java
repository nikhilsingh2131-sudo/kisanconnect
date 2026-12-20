package com.kisanconnect.web;

import com.kisanconnect.model.*;
import com.kisanconnect.repo.*;
import com.kisanconnect.service.Views;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class AccountController {
    private final NotificationRepository notes; private final UserRepository users; private final CropListingRepository listings;
    private final OfferRepository offers; private final CurrentUser current; private final Views views;
    public AccountController(NotificationRepository notes, UserRepository users, CropListingRepository listings, OfferRepository offers, CurrentUser current, Views views) {
        this.notes = notes; this.users = users; this.listings = listings; this.offers = offers; this.current = current; this.views = views;
    }

    @GetMapping("/notifications") public List<Notification> notifications() { return notes.findTop50ByUserIdOrderByIdDesc(current.get().id); }

    @PostMapping("/notifications/read")
    public Map<String, Boolean> markAllRead() {
        List<Notification> list = notes.findByUserIdAndReadFalse(current.get().id);
        list.forEach(n -> n.read = true);
        notes.saveAll(list);
        return Map.of("ok", true);
    }

    @PostMapping("/notifications/{id}/read")
    public Map<String, Boolean> markRead(@PathVariable Long id) {
        Notification n = notes.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found"));
        if (!n.user.id.equals(current.get().id)) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not yours");
        n.read = true; notes.save(n);
        return Map.of("ok", true);
    }

    @GetMapping("/admin/stats")
    public Map<String, Object> stats() {
        List<User> all = users.findAll();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("users", all.size());
        m.put("farmers", all.stream().filter(u -> "FARMER".equals(u.role)).count());
        m.put("buyers", all.stream().filter(u -> "BUYER".equals(u.role)).count());
        m.put("listings", listings.count()); m.put("offers", offers.count()); m.put("pendingOffers", offers.countByStatus("PENDING"));
        return m;
    }

    @GetMapping("/admin/users") public List<Views.MeView> adminUsers() { return users.findAll().stream().map(views::me).toList(); }
}
