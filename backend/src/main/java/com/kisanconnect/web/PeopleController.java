package com.kisanconnect.web;

import com.kisanconnect.model.User;
import com.kisanconnect.repo.UserRepository;
import com.kisanconnect.service.NotificationService;
import com.kisanconnect.service.Views;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/people")
public class PeopleController {
    private final UserRepository users; private final CurrentUser current; private final Views views; private final NotificationService notes;
    public PeopleController(UserRepository users, CurrentUser current, Views views, NotificationService notes) {
        this.users = users; this.current = current; this.views = views; this.notes = notes;
    }

    /** Farmers or buyers, nearest first when the caller has a saved location. */
    @GetMapping
    public List<Views.PersonView> list(@RequestParam String role, @RequestParam(required = false) Double radiusKm, @RequestParam(required = false) String search) {
        if (!role.equals("FARMER") && !role.equals("BUYER")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "role must be FARMER or BUYER");
        User me = current.get();
        String q = search == null ? "" : search.toLowerCase().trim();
        List<Views.PersonView> out = new ArrayList<>();
        for (User u : users.findByRole(role)) {
            if (u.id.equals(me.id)) continue;
            Views.PersonView p = views.person(u, views.distance(me.lat, me.lng, u.lat, u.lng));
            if (radiusKm != null && (p.distanceKm() == null || p.distanceKm() > radiusKm)) continue;
            String hay = (p.name() + " " + p.village() + " " + p.district() + " " + p.state() + " " + p.primaryCrops() + " " + p.businessName()).toLowerCase();
            if (!q.isEmpty() && !hay.contains(q)) continue;
            out.add(p);
        }
        out.sort(Comparator.comparingDouble(p -> p.distanceKm() == null ? Double.MAX_VALUE : p.distanceKm()));
        return out;
    }

    @GetMapping("/{id}")
    public Views.PersonView get(@PathVariable Long id) {
        User me = current.get();
        User u = users.findById(id).filter(x -> !"ADMIN".equals(x.role)).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found"));
        return views.person(u, views.distance(me.lat, me.lng, u.lat, u.lng));
    }

    /** Releases phone and email to an logged-in user and tells the other person about it. */
    @PostMapping("/{id}/contact")
    public Map<String, Object> contact(@PathVariable Long id) {
        User me = current.get();
        User u = users.findById(id).filter(x -> !"ADMIN".equals(x.role)).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Person not found"));
        if (u.id.equals(me.id)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "That is your own profile");
        notes.push(u, me.name + " (" + me.role.toLowerCase() + ") viewed your contact details.", "/app/people/" + me.id);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("name", u.name); out.put("email", u.email); out.put("phone", u.phone); // phone may be null (optional)
        return out;
    }
}
