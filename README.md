# 🌾 KisanConnect

**Grow Smart. Sell Better. Earn More.**

KisanConnect is a platform that connects Indian farmers directly with buyers. Farmers list crops, buyers send offers, and both sides get live mandi prices, nearby people and government scheme information. This repository is **backend focused**: a Spring Boot REST API with JWT security, location-aware search, live government price ingestion and a notification system. A small React app is included as a client.

![Java](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3-6DB33F?logo=springboot&logoColor=white)
![Spring Security](https://img.shields.io/badge/Spring%20Security-JWT-6DB33F?logo=springsecurity&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![OpenAPI](https://img.shields.io/badge/OpenAPI-Swagger%20UI-85EA2D?logo=swagger&logoColor=black)

---

## ✨ Backend highlights

- **Stateless JWT authentication** with BCrypt password hashing and role-based access (`FARMER`, `BUYER`, `ADMIN`)
- **Location-aware marketplace**: listings, farmers and buyers sorted by real distance (Haversine formula) with radius filters
- **Live mandi prices** from AGMARKNET through the official data.gov.in API, with a 30-minute in-memory cache
- **Price history that builds itself**: every price row is stored once per day, plus a scheduled daily snapshot job
- **Offer workflow** between buyers and farmers (`PENDING` → `ACCEPTED` / `REJECTED`) with validation of quantity and duplicates
- **Privacy by design**: email and phone are never part of normal responses and are released only through an explicit, logged-in "contact" call that notifies the other person. Listing coordinates are rounded to about 1 km
- **Notifications** for new offers, decisions, contact views and new nearby listings
- **Reverse geocoding proxy** (OpenStreetMap Nominatim) so the client never needs a geocoding key
- **Consistent error format** (`{"message": "..."}`) through a global `@RestControllerAdvice`
- **Auto-generated API docs** with Swagger UI
- **One-command setup** with Docker Compose (MySQL, API, web client)

---

## 🧱 Tech stack

| Layer | Technology |
|---|---|
| Language / runtime | Java 17 |
| Framework | Spring Boot 3.3.5 (Web, Data JPA, Security, Validation) |
| Auth | JJWT 0.12, BCrypt |
| Database | MySQL 8, Hibernate (`ddl-auto: update`) |
| API docs | springdoc-openapi 2.6 (Swagger UI) |
| External APIs | data.gov.in (AGMARKNET), OpenStreetMap Nominatim, Open-Meteo (used by the client) |
| Build / deploy | Maven, Docker, Docker Compose |
| Client (minimal) | React + Vite + Tailwind, served by nginx |

---

## 🏗️ Architecture

```
 Browser ──► nginx (:3000) ──/api──► Spring Boot (:8080 in container, :8081 on host)
                                        │
                  ┌─────────────────────┼──────────────────────┐
                  ▼                     ▼                      ▼
              MySQL 8            data.gov.in (prices)    Nominatim (geocoding)
```

### Backend package layout

```
backend/src/main/java/com/kisanconnect/
├── KisanConnectApplication.java   # entry point, scheduling enabled
├── DataSeeder.java                # crop catalogue, schemes, optional admin account
├── model/                         # JPA entities
├── repo/                          # Spring Data repositories
├── security/
│   ├── SecurityConfig.java        # filter chain, CORS, route rules
│   ├── JwtFilter.java             # reads the Bearer token on every request
│   └── JwtService.java            # creates and verifies tokens
├── service/
│   ├── MandiService.java          # fetch + cache + snapshot of mandi prices
│   ├── NotificationService.java
│   └── Views.java                 # response DTOs, distance calculation, privacy rules
└── web/                           # REST controllers
    ├── AuthController.java        # register, login, profile, location
    ├── ListingController.java     # crop listings
    ├── OfferController.java       # offers and decisions
    ├── PeopleController.java      # nearby farmers / buyers, contact release
    ├── DataController.java        # crops, schemes, mandi prices and history
    ├── GeoController.java         # reverse geocoding and place search
    ├── AccountController.java     # notifications and admin stats
    └── ApiErrors.java             # global exception handling
```

### Data model

| Entity | Purpose | Key fields |
|---|---|---|
| `User` | Every account | `email` (unique), `phone` (unique, optional), `passwordHash`, `role`, `lat`, `lng`, `state`, `district`, `village` |
| `FarmerProfile` | Farmer extras | `landAcres`, `primaryCrops` |
| `BuyerProfile` | Buyer extras | `businessName`, `buyerType` |
| `Crop` | Crop catalogue | `name`, `category`, `keyword` (regex that maps to AGMARKNET names) |
| `CropListing` | A farmer's crop for sale | `crop`, `quantity`, `expectedPrice`, location snapshot, `status` |
| `Offer` | A buyer's bid on a listing | `price`, `quantity`, `message`, `status` |
| `Notification` | Per-user alerts | `message`, `link`, `read` |
| `PriceSnapshot` | Stored daily mandi price | unique on state + market + commodity + variety + date |
| `GovernmentScheme` | Reference data | `name`, `eligibility`, `benefits`, `officialUrl` |

### Security model

- Public: `/api/auth/**`, Swagger UI, `/error`. Everything else needs `Authorization: Bearer <token>`
- `/api/admin/**` requires the `ADMIN` role. Admin can never be self-registered
- Tokens are signed with `JWT_SECRET` (HS256) and expire after 24 hours
- Farmer-only and buyer-only actions are enforced in the controllers (for example only the listing owner can edit it, only the listing's farmer can accept an offer)
- CORS origins come from `CORS_ORIGINS`

### Live mandi price pipeline

1. `GET /api/mandi/prices?state=&district=` asks `MandiService` for live rows (district first, falls back to the whole state)
2. Rows are fetched from data.gov.in in pages of 1000 (up to 2 pages for a district, 5 for a state) and cached for **30 minutes**
3. New rows are saved as `PriceSnapshot` once per day, and the day-over-day **price change** is calculated from stored history
4. A scheduled job runs every day at **19:30 IST** and stores prices for every state that has users, so history charts fill up even on quiet days
5. If data.gov.in is down, the last cached result is served instead of failing

---

## 🚀 Getting started

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (recommended), **or** Java 17 + Maven 3.9+ + MySQL 8
- A free **data.gov.in API key** for live prices

### 1. Clone and configure

```bash
git clone https://github.com/<your-username>/kisanconnect.git
cd kisanconnect
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

| Variable | Required | Description |
|---|---|---|
| `JWT_SECRET` | ✅ | Random string, at least 32 characters |
| `DB_PASSWORD` | ✅ | MySQL password (default `kisan`) |
| `DATA_GOV_API_KEY` | for prices | API key from data.gov.in → My Account |
| `GEO_USER_AGENT` | recommended | Contact info for OpenStreetMap, e.g. `KisanConnect/1.0 (you@example.com)` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | optional | Creates, or syncs the password of, an admin account on every start |
| `CORS_ORIGINS` | optional | Comma separated allowed origins |
| `DB_URL`, `DB_USER` | optional | Override the database connection |
| `MANDI_RESOURCE_ID` | optional | Override the data.gov.in resource id |

> ⚠️ **Never commit `.env`.** It is listed in `.gitignore`. Only `.env.example` goes into the repository.

### 2. Run with Docker

```bash
docker compose up -d --build
```

| Service | URL |
|---|---|
| API | http://localhost:8081/api |
| Swagger UI | http://localhost:8081/swagger-ui.html |
| Web client | http://localhost:3000 |
| MySQL | `localhost:3307` (user `kisan`) |

Stop with `docker compose down` (add `-v` to also delete the database).

### 3. Run the backend without Docker

```bash
# MySQL 8 must be running with database "kisanconnect" and user/password "kisan" on port 3307
cd backend
mvn spring-boot:run          # API on http://localhost:8080
```

The app loads `.env` automatically from the `backend` folder or the project root.

Build a jar instead:

```bash
mvn -DskipTests package
java -jar target/*.jar
```

### 4. Web client for development (optional)

```bash
cd frontend
npm install
npm run dev                  # http://localhost:5173, proxies /api to the backend
# backend on Docker (8081)?  VITE_PROXY_TARGET=http://localhost:8081 npm run dev
```

---

## 🔌 API reference

Base path: `/api`. Send `Authorization: Bearer <token>` on everything except `/auth/*`. Errors look like `{"message": "Reason"}`.

### Auth and profile

| Method | Endpoint | Body / params | Notes |
|---|---|---|---|
| POST | `/auth/register` | `name`, `email`, `password` (min 8), `phone` (optional, Indian mobile), `role` (`FARMER` or `BUYER`) | Returns `{ token, user }` |
| POST | `/auth/login` | `email`, `password` | Returns `{ token, user }` |
| GET | `/me` | | Current user |
| PUT | `/me` | `name`, `phone`, `village`, plus `landAcres`, `primaryCrops` (farmer) or `businessName`, `buyerType` (buyer) | |
| PUT | `/me/location` | `lat`, `lng`, `state`, `district`, `village` | Required before creating listings |

### Marketplace

| Method | Endpoint | Description |
|---|---|---|
| GET | `/crops` | Crop catalogue |
| GET | `/listings` | Active listings. Params: `search`, `crop`, `farmerId`, `radiusKm`. Nearest first |
| GET | `/listings/mine` | Farmer's own listings |
| GET | `/listings/{id}` | One listing with farmer details |
| POST | `/listings` | Farmer only: `cropId`, `quantity`, `expectedPrice`, `description`. Notifies buyers in the same district |
| PUT, DELETE | `/listings/{id}` | Owner only |

### Offers

| Method | Endpoint | Description |
|---|---|---|
| POST | `/offers` | Buyer only: `listingId`, `price`, `quantity`, `message`. Quantity cannot exceed the listing. One pending offer per listing |
| GET | `/offers/mine` | Buyer sees sent offers, farmer sees received offers |
| PUT | `/offers/{id}/status` | Farmer only: `ACCEPTED` or `REJECTED`, only while `PENDING` |

### People and contact

| Method | Endpoint | Description |
|---|---|---|
| GET | `/people?role=FARMER\|BUYER` | Params: `radiusKm`, `search`. Nearest first |
| GET | `/people/{id}` | Public profile (no email or phone) |
| POST | `/people/{id}/contact` | Releases email and phone and notifies that person |

### Prices, schemes, geo

| Method | Endpoint | Description |
|---|---|---|
| GET | `/mandi/prices` | Params: `state` (required), `district`. Live rows with day-over-day change |
| GET | `/mandi/history` | Params: `state`, `market`, `commodity`, `variety`. Stored daily prices |
| GET | `/schemes` | Government schemes |
| GET | `/geo/reverse` | Params: `lat`, `lng` → state, district, village |
| GET | `/geo/search` | Params: `state`, `district` → `lat`, `lng` |

### Notifications and admin

| Method | Endpoint | Description |
|---|---|---|
| GET | `/notifications` | Latest 50 |
| POST | `/notifications/{id}/read`, `/notifications/read` | Mark one / all as read |
| GET | `/admin/stats`, `/admin/users` | `ADMIN` only |

### Quick test with curl

```bash
# register
curl -X POST http://localhost:8081/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Ramesh","email":"ramesh@example.com","password":"password123","role":"FARMER"}'

# use the returned token
curl http://localhost:8081/api/me -H "Authorization: Bearer <token>"
```

---

## 🛠️ Troubleshooting

| Problem | Fix |
|---|---|
| `DATA_GOV_API_KEY is missing on the server` | Set the key in `.env`, then restart the backend. With Docker run `docker compose up -d --build` |
| `data.gov.in rejected the API key` | Use the API key from My Account, not a resource URL |
| Login says `Invalid email or password` for the admin | The admin account is synced from `ADMIN_EMAIL` / `ADMIN_PASSWORD` on every start. Restart the backend after changing them |
| `Request failed (404)` from the web client in dev | Run `npm run dev` inside this project's `frontend` folder and set `VITE_PROXY_TARGET` if the backend is not on 8080 |
| Backend cannot connect to MySQL | Check `DB_URL`, port (`3307` on the host, `3306` inside Docker) and `DB_PASSWORD` |
| Schema errors after upgrading | `docker compose down -v` (deletes data) and start again |

---

## 🔒 Before production

- Strong random `JWT_SECRET` and database password
- HTTPS everywhere
- Restrict `CORS_ORIGINS` to your real domain
- Your own contact in `GEO_USER_AGENT`, and a paid geocoder at scale (public Nominatim is for light use)
- Rate limiting on `/auth/*` and `/people/*/contact`, and a real email provider if you add account recovery
- Replace `ddl-auto: update` with migrations (Flyway or Liquibase)
- Add automated tests (none yet)

---

## 🗺️ Roadmap

- Flyway migrations and automated tests
- Pagination on listing and people endpoints
- Refresh tokens and password reset
- Farmer ↔ buyer chat and image upload for listings
- SMS / WhatsApp alerts and price alerts per crop

---

## 🤝 Contributing

1. Fork the repository
2. Create a branch: `git checkout -b feature/my-feature`
3. Commit your changes and push the branch
4. Open a pull request

## 📄 License

Add a `LICENSE` file of your choice (for example [MIT](https://choosealicense.com/licenses/mit/)).

---

<p align="center">Made with ❤️ for Indian farmers</p>