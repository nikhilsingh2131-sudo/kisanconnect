package com.kisanconnect.web;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

/** Turns GPS coordinates into state/district/village (OpenStreetMap Nominatim, no key needed, max ~1 request/second). */
@RestController
@RequestMapping("/api/geo")
public class GeoController {
    private final RestClient rc;

    public GeoController(@Value("${app.geo-user-agent}") String userAgent) {
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(8000); f.setReadTimeout(15000);
        this.rc = RestClient.builder().requestFactory(f).defaultHeader("User-Agent", userAgent).build();
    }

    private static String first(JsonNode a, String... keys) {
        for (String k : keys) {
            String v = a.path(k).asText("").trim();
            if (!v.isEmpty()) return v.replaceAll("(?i)\\s+district$", "");
        }
        return "";
    }

    @GetMapping("/reverse")
    public Map<String, Object> reverse(@RequestParam double lat, @RequestParam double lng) {
        try {
            JsonNode n = rc.get().uri("https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=12&accept-language=en&lat={lat}&lon={lon}", lat, lng)
                    .retrieve().body(JsonNode.class);
            if (n == null) throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not identify your place");
            JsonNode a = n.path("address");
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("state", first(a, "state"));
            out.put("district", first(a, "state_district", "county", "city_district", "city"));
            out.put("village", first(a, "village", "suburb", "town", "city", "hamlet"));
            return out;
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Place lookup is not responding. Please try again.");
        }
    }

    @GetMapping("/search")
    public Map<String, Object> search(@RequestParam String state, @RequestParam String district) {
        try {
            JsonNode arr = rc.get().uri("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q={q}", district + ", " + state)
                    .retrieve().body(JsonNode.class);
            if (arr == null || !arr.isArray() || arr.size() == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Could not find that place. Check the district name.");
            return Map.of("lat", arr.get(0).path("lat").asDouble(), "lng", arr.get(0).path("lon").asDouble());
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Place lookup is not responding. Please try again.");
        }
    }
}
