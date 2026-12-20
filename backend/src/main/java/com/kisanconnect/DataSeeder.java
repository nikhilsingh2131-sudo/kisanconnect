package com.kisanconnect;

import com.kisanconnect.model.*;
import com.kisanconnect.repo.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Reference data only (crop catalogue + scheme links) and an optional admin account. No fake users, listings, offers or prices. */
@Component
public class DataSeeder implements CommandLineRunner {
    private final CropRepository crops; private final GovernmentSchemeRepository schemes; private final UserRepository users; private final PasswordEncoder enc;
    private final String adminEmail, adminPassword;

    public DataSeeder(CropRepository crops, GovernmentSchemeRepository schemes, UserRepository users, PasswordEncoder enc,
                      @Value("${app.admin.email:}") String adminEmail, @Value("${app.admin.password:}") String adminPassword) {
        this.crops = crops; this.schemes = schemes; this.users = users; this.enc = enc; this.adminEmail = adminEmail; this.adminPassword = adminPassword;
    }

    private static String img(String id) { return id.isEmpty() ? null : "https://images.unsplash.com/" + id + "?auto=format&fit=crop&w=900&q=70"; }

    @Override
    public void run(String... args) {
        // name, category, image, regex matching the AGMARKNET commodity name
        String[][] cropData = {
            {"Wheat", "Cereal", "photo-1574323347407-f5e1ad6d020b", "wheat"}, {"Mustard", "Oilseed", "photo-1507608616759-54f48f0af0ee", "mustard|rapeseed"},
            {"Bajra", "Cereal", "photo-1500382017468-9049fed747ef", "bajra|pearl millet"}, {"Soybean", "Oilseed", "photo-1599940824399-b87987ceb72a", "soyabean|soybean"},
            {"Cotton", "Fibre", "photo-1594897030264-ab7d87efc473", "cotton"}, {"Tomato", "Vegetable", "photo-1592924357228-91a4daadcfea", "tomato"},
            {"Onion", "Vegetable", "photo-1518977956812-cd3dbadaaf31", "onion"}, {"Potato", "Vegetable", "photo-1518977676601-b53f82aba655", "potato"},
            {"Guar", "Pulse", "photo-1500937386664-56d1dfef3854", "guar"}, {"Cumin", "Spice", "photo-1596040033229-a9821ebd058d", "cummin|cumin|jeera"},
            {"Maize", "Cereal", "", "maize"}, {"Paddy (Rice)", "Cereal", "", "paddy|rice"}, {"Barley", "Cereal", "", "barley"},
            {"Gram (Chana)", "Pulse", "", "^gram|bengal gram|chana"}, {"Moong", "Pulse", "", "green gram|moong"}, {"Garlic", "Vegetable", "", "garlic"},
            {"Coriander", "Spice", "", "coriander"}, {"Green Chilli", "Vegetable", "", "green chilli"}};
        for (String[] c : cropData) {
            if (crops.findByName(c[0]).isPresent()) continue;
            Crop x = new Crop(); x.name = c[0]; x.category = c[1]; x.imageUrl = img(c[2]); x.keyword = c[3]; crops.save(x);
        }

        if (schemes.count() == 0) {
            String[][] s = {
                {"PM-KISAN Samman Nidhi", "Income support to land-holding farmer families.", "Land-holding farmer families, subject to exclusion criteria.", "Rs 6,000 per year in three instalments, directly to the bank account.", "https://pmkisan.gov.in"},
                {"PM Fasal Bima Yojana", "Crop insurance against non-preventable natural risks.", "Farmers growing notified crops in notified areas.", "Insurance cover for yield loss at a subsidised premium.", "https://pmfby.gov.in"},
                {"Kisan Credit Card (KCC)", "Short-term credit for cultivation and allied needs.", "Farmers, tenant farmers, sharecroppers and self-help groups.", "Revolving credit at concessional interest through banks.", "https://www.myscheme.gov.in"},
                {"Soil Health Card Scheme", "Soil testing with crop-wise nutrient recommendations.", "All farmers.", "Soil health card with fertiliser guidance.", "https://soilhealth.dac.gov.in"},
                {"e-NAM", "Online national agriculture trading platform linking mandis.", "Farmers and traders registered with participating mandis.", "Wider buyer reach and transparent price discovery.", "https://enam.gov.in"},
                {"PM-KUSUM", "Solar pumps and solar power for farmers.", "Individual farmers, groups and cooperatives (state rules apply).", "Subsidy on solar irrigation pumps.", "https://pmkusum.mnre.gov.in"}};
            for (String[] r : s) { GovernmentScheme g = new GovernmentScheme(); g.name = r[0]; g.description = r[1]; g.eligibility = r[2]; g.benefits = r[3]; g.officialUrl = r[4]; schemes.save(g); }
        }

        // Admin account always matches ADMIN_EMAIL / ADMIN_PASSWORD from .env (created if missing, password + role synced if it already exists)
        String ae = adminEmail == null ? "" : adminEmail.trim().toLowerCase();
        if (!ae.isBlank() && adminPassword != null && !adminPassword.isBlank()) {
            User a = users.findByEmail(ae).orElseGet(User::new);
            if (a.name == null || a.name.isBlank()) a.name = "Admin";
            a.email = ae; a.passwordHash = enc.encode(adminPassword.trim()); a.role = "ADMIN";
            users.save(a);
        }
    }
}
