package com.kisanconnect.web;

import com.kisanconnect.model.*;
import com.kisanconnect.repo.*;
import com.kisanconnect.security.JwtService;
import com.kisanconnect.service.Views;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.Map;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class AuthController {
    public record RegisterRequest(@NotBlank String name, @Email @NotBlank String email, @Size(min = 8, message = "!Password must be at least 8 characters") String password,
                                  @Pattern(regexp = "^$|^(\\+?91)?[6-9][0-9]{9}$", message = "!Enter a valid 10 digit Indian mobile number or leave it empty") String phone,
                                  String role) {}
    public record LoginRequest(@NotBlank String email, @NotBlank String password) {}
    public record ProfileRequest(@NotBlank String name,
                                 @Pattern(regexp = "^$|^(\\+?91)?[6-9][0-9]{9}$", message = "!Enter a valid 10 digit Indian mobile number or leave it empty") String phone,
                                 String village, Double landAcres, String primaryCrops, String businessName, String buyerType) {}
    public record LocationRequest(@NotNull @DecimalMin("-90") @DecimalMax("90") Double lat, @NotNull @DecimalMin("-180") @DecimalMax("180") Double lng,
                                  String state, String district, String village) {}

    private final UserRepository users; private final FarmerProfileRepository farmers; private final BuyerProfileRepository buyers;
    private final PasswordEncoder encoder; private final JwtService jwt; private final CurrentUser current; private final Views views;

    public AuthController(UserRepository users, FarmerProfileRepository farmers, BuyerProfileRepository buyers,
                          PasswordEncoder encoder, JwtService jwt, CurrentUser current, Views views) {
        this.users = users; this.farmers = farmers; this.buyers = buyers; this.encoder = encoder; this.jwt = jwt; this.current = current; this.views = views;
    }

    /** Returns the 10 digit number, or null when none was given (the column is unique, so never store ""). */
    static String normPhone(String p) {
        if (p == null) return null;
        String d = p.replaceAll("[^0-9]", "");
        if (d.isEmpty()) return null;
        return d.length() > 10 ? d.substring(d.length() - 10) : d;
    }

    @PostMapping("/auth/register")
    public Map<String, Object> register(@Valid @RequestBody RegisterRequest r) {
        String email = r.email().trim().toLowerCase(), phone = normPhone(r.phone());
        if (users.findByEmail(email).isPresent()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email already registered");
        if (phone != null && users.findByPhone(phone).isPresent()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mobile number already registered");
        User u = new User();
        u.name = r.name().trim(); u.email = email; u.passwordHash = encoder.encode(r.password());
        u.role = "BUYER".equalsIgnoreCase(r.role()) ? "BUYER" : "FARMER"; // ADMIN can never be self-registered
        u.phone = phone;
        users.save(u);
        if (u.role.equals("FARMER")) { FarmerProfile p = new FarmerProfile(); p.user = u; farmers.save(p); }
        else { BuyerProfile p = new BuyerProfile(); p.user = u; buyers.save(p); }
        return Map.of("token", jwt.generate(u.email, u.role), "user", views.me(u));
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@Valid @RequestBody LoginRequest r) {
        User u = users.findByEmail(r.email().trim().toLowerCase()).filter(x -> encoder.matches(r.password(), x.passwordHash))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        return Map.of("token", jwt.generate(u.email, u.role), "user", views.me(u));
    }

    @GetMapping("/me") public Views.MeView me() { return views.me(current.get()); }

    @PutMapping("/me")
    public Views.MeView update(@Valid @RequestBody ProfileRequest r) {
        User u = current.get();
        String phone = normPhone(r.phone());
        if (!Objects.equals(phone, u.phone)) {
            if (phone != null && users.findByPhone(phone).isPresent()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mobile number already registered");
            u.phone = phone; // contact number only, no verification needed
        }
        u.name = r.name().trim(); u.village = r.village();
        users.save(u);
        if ("FARMER".equals(u.role)) {
            FarmerProfile p = farmers.findByUserId(u.id).orElseGet(() -> { FarmerProfile n = new FarmerProfile(); n.user = u; return n; });
            p.landAcres = r.landAcres(); p.primaryCrops = r.primaryCrops(); farmers.save(p);
        } else if ("BUYER".equals(u.role)) {
            BuyerProfile p = buyers.findByUserId(u.id).orElseGet(() -> { BuyerProfile n = new BuyerProfile(); n.user = u; return n; });
            p.businessName = r.businessName(); p.buyerType = r.buyerType(); buyers.save(p);
        }
        return views.me(u);
    }

    @PutMapping("/me/location")
    public Views.MeView location(@Valid @RequestBody LocationRequest r) {
        User u = current.get();
        u.lat = r.lat(); u.lng = r.lng();
        if (r.state() != null && !r.state().isBlank()) u.state = r.state();
        if (r.district() != null && !r.district().isBlank()) u.district = r.district();
        if (r.village() != null) u.village = r.village();
        users.save(u);
        return views.me(u);
    }
}
