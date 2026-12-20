package com.kisanconnect.web;

import com.kisanconnect.model.*;
import com.kisanconnect.repo.*;
import com.kisanconnect.service.MandiService;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Crops, schemes (reference data) and LIVE mandi prices (AGMARKNET via data.gov.in). */
@RestController
@RequestMapping("/api")
public class DataController {
    private final CropRepository crops; private final GovernmentSchemeRepository schemes; private final MandiService mandi;
    public DataController(CropRepository crops, GovernmentSchemeRepository schemes, MandiService mandi) { this.crops = crops; this.schemes = schemes; this.mandi = mandi; }

    @GetMapping("/crops") public List<Crop> crops() { return crops.findAll(); }
    @GetMapping("/schemes") public List<GovernmentScheme> schemes() { return schemes.findAll(); }

    @GetMapping("/mandi/prices")
    public Map<String, Object> prices(@RequestParam String state, @RequestParam(required = false) String district) {
        if (state.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "state is required");
        String scope = "state";
        MandiService.Live live = null;
        if (district != null && !district.isBlank()) {
            live = mandi.live(state, district);
            scope = "district";
            if (live.rows().isEmpty()) live = null; // nothing reported for this district today, fall back to the whole state
        }
        if (live == null) { live = mandi.live(state, null); scope = "state"; }
        List<MandiService.Row> rows = live.rows().size() > 2500 ? live.rows().subList(0, 2500) : live.rows();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("source", "AGMARKNET (Govt. of India) via data.gov.in");
        out.put("scope", scope); out.put("state", state); out.put("district", district);
        out.put("fetchedAt", live.fetchedAt()); out.put("rows", rows);
        return out;
    }

    @GetMapping("/mandi/history")
    public List<PriceSnapshot> history(@RequestParam String state, @RequestParam String market, @RequestParam String commodity, @RequestParam(required = false) String variety) {
        return mandi.history(state, market, commodity, variety);
    }
}
