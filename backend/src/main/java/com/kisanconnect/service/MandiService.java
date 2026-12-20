package com.kisanconnect.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.kisanconnect.model.PriceSnapshot;
import com.kisanconnect.repo.PriceSnapshotRepository;
import com.kisanconnect.repo.UserRepository;
import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

/** Live mandi prices from AGMARKNET through the official data.gov.in OGD API (needs a free API key). */
@Service
public class MandiService {
    public record Row(String state, String district, String market, String commodity, String variety, String grade, LocalDate date,
                      Integer minPrice, Integer maxPrice, Integer modalPrice, Integer change) {}
    public record Live(Instant fetchedAt, List<Row> rows) {}
    private record Cached(Instant at, Live live) {}

    private static final Logger log = LoggerFactory.getLogger(MandiService.class);
    private static final DateTimeFormatter DF = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Duration TTL = Duration.ofMinutes(30);

    private final RestClient rc; private final PriceSnapshotRepository snaps; private final UserRepository users;
    private final String apiKey, resourceId;
    private final Map<String, Cached> cache = new ConcurrentHashMap<>();

    public MandiService(PriceSnapshotRepository snaps, UserRepository users, @Value("${app.mandi.api-key:}") String apiKey,
                        @Value("${app.mandi.resource-id}") String resourceId) {
        this.snaps = snaps; this.users = users; this.apiKey = apiKey; this.resourceId = resourceId;
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(8000); f.setReadTimeout(25000);
        this.rc = RestClient.builder().requestFactory(f).build();
    }

    private static String key(String state, String district) { return (state + "|" + (district == null ? "" : district)).toLowerCase(); }
    private static String rowKey(String market, String commodity, String variety) {
        return (market + "|" + commodity + "|" + (variety == null ? "" : variety)).toLowerCase();
    }

    public Live live(String state, String district) {
        if (apiKey.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Live mandi prices are not switched on yet: DATA_GOV_API_KEY is missing on the server.");
        String k = key(state, district);
        Cached c = cache.get(k);
        if (c != null && c.at().plus(TTL).isAfter(Instant.now())) return c.live();
        try {
            List<Row> rows = withChange(fetch(state, district), state);
            Live l = new Live(Instant.now(), rows);
            cache.put(k, new Cached(l.fetchedAt(), l));
            return l;
        } catch (RestClientResponseException e) {
            log.warn("data.gov.in returned HTTP {}", e.getStatusCode().value());
            if (c != null) return c.live();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, e.getStatusCode().value() == 401 || e.getStatusCode().value() == 403
                    ? "data.gov.in rejected the API key. Check DATA_GOV_API_KEY." : "The government mandi feed returned an error. Please try again shortly.");
        } catch (RestClientException e) {
            log.warn("data.gov.in not reachable: {}", e.getMessage());
            if (c != null) return c.live();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "The government mandi feed (data.gov.in) is not responding. Please try again in a few minutes.");
        }
    }

    private static String s(JsonNode r, String... keys) {
        for (String k : keys) { JsonNode n = r.get(k); if (n != null && !n.isNull() && !n.asText().isBlank()) return n.asText().trim(); }
        return null;
    }
    private static Integer num(String v) {
        if (v == null) return null;
        try { return (int) Math.round(Double.parseDouble(v.replace(",", ""))); } catch (NumberFormatException e) { return null; }
    }

    private Row parse(JsonNode r) {
        LocalDate d;
        try { d = LocalDate.parse(s(r, "arrival_date", "Arrival_Date"), DF); } catch (Exception e) { return null; }
        Integer modal = num(s(r, "modal_price", "Modal_x0020_Price", "Modal_Price"));
        String market = s(r, "market", "Market"), commodity = s(r, "commodity", "Commodity");
        if (modal == null || market == null || commodity == null) return null;
        String variety = s(r, "variety", "Variety");
        return new Row(s(r, "state", "State"), s(r, "district", "District"), market, commodity, variety == null ? "" : variety,
                s(r, "grade", "Grade"), d, num(s(r, "min_price", "Min_x0020_Price", "Min_Price")), num(s(r, "max_price", "Max_x0020_Price", "Max_Price")), modal, null);
    }

    private List<Row> fetch(String state, String district) {
        List<Row> out = new ArrayList<>();
        int pages = (district == null || district.isBlank()) ? 5 : 2;
        for (int p = 0; p < pages; p++) {
            UriComponentsBuilder b = UriComponentsBuilder.fromUriString("https://api.data.gov.in/resource/" + resourceId)
                    .queryParam("api-key", apiKey).queryParam("format", "json").queryParam("limit", 1000).queryParam("offset", p * 1000);
            if (state != null && !state.isBlank()) b.queryParam("filters[state]", state);
            if (district != null && !district.isBlank()) b.queryParam("filters[district]", district);
            URI uri = b.build().encode().toUri();
            JsonNode root = rc.get().uri(uri).retrieve().body(JsonNode.class);
            JsonNode recs = root == null ? null : root.path("records");
            if (recs == null || !recs.isArray() || recs.size() == 0) break;
            for (JsonNode r : recs) { Row row = parse(r); if (row != null) out.add(row); }
            if (recs.size() < 1000) break;
        }
        return out;
    }

    private List<Row> withChange(List<Row> rows, String state) {
        if (rows.isEmpty() || state == null || state.isBlank()) return rows;
        try {
            saveSnapshots(rows, state);
            LocalDate since = rows.stream().map(Row::date).max(Comparator.naturalOrder()).orElse(LocalDate.now()).minusDays(10);
            Map<String, List<PriceSnapshot>> byKey = snaps.findByStateIgnoreCaseAndDateGreaterThanEqual(state, since).stream()
                    .collect(Collectors.groupingBy(x -> rowKey(x.market, x.commodity, x.variety)));
            List<Row> out = new ArrayList<>(rows.size());
            for (Row r : rows) {
                PriceSnapshot prev = byKey.getOrDefault(rowKey(r.market(), r.commodity(), r.variety()), List.of()).stream()
                        .filter(x -> x.date.isBefore(r.date())).max(Comparator.comparing(x -> x.date)).orElse(null);
                Integer change = prev == null || prev.modalPrice == null ? null : r.modalPrice() - prev.modalPrice;
                out.add(new Row(r.state(), r.district(), r.market(), r.commodity(), r.variety(), r.grade(), r.date(), r.minPrice(), r.maxPrice(), r.modalPrice(), change));
            }
            return out;
        } catch (DataAccessException e) {
            log.warn("Could not use price history: {}", e.getMessage());
            return rows;
        }
    }

    private void saveSnapshots(List<Row> rows, String state) {
        Set<LocalDate> dates = rows.stream().map(Row::date).collect(Collectors.toSet());
        Set<String> existing = snaps.findByStateIgnoreCaseAndDateIn(state, dates).stream()
                .map(x -> rowKey(x.market, x.commodity, x.variety) + "|" + x.date).collect(Collectors.toSet());
        List<PriceSnapshot> add = new ArrayList<>();
        for (Row r : rows) {
            if (!existing.add(rowKey(r.market(), r.commodity(), r.variety()) + "|" + r.date())) continue;
            PriceSnapshot p = new PriceSnapshot();
            p.state = state; p.district = r.district(); p.market = r.market(); p.commodity = r.commodity(); p.variety = r.variety();
            p.date = r.date(); p.minPrice = r.minPrice(); p.maxPrice = r.maxPrice(); p.modalPrice = r.modalPrice();
            add.add(p);
        }
        snaps.saveAll(add);
    }

    public List<PriceSnapshot> history(String state, String market, String commodity, String variety) {
        return snaps.findByStateIgnoreCaseAndMarketIgnoreCaseAndCommodityIgnoreCaseAndVarietyIgnoreCaseOrderByDateAsc(
                state, market, commodity, variety == null ? "" : variety);
    }

    /** Stores today's prices for every state that has users, so history charts fill up even on quiet days. */
    @Scheduled(cron = "0 30 19 * * *", zone = "Asia/Kolkata")
    public void dailySnapshot() {
        if (apiKey.isBlank()) return;
        for (String st : users.distinctStates()) {
            try { cache.remove(key(st, null)); live(st, null); } catch (Exception e) { log.warn("Daily snapshot failed for {}: {}", st, e.getMessage()); }
        }
    }
}
