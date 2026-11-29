# Mehrli Qo‘llar — Samarkand Region Women’s Employment & Safe Labor Platform

Live platform: https://mehrli-qo-llar.ai.studio

**Mehrli Qo‘llar** is a safe, map-first digital labor and employment-coordination platform launched for **Samarkand Region (`Samarqand viloyati`)** in partnership with local government bodies, neighborhood (*mahalla*) institutions, vocational training centers, and B2B organizations. It connects KYC-verified women—especially job seekers from the *"Ayollar daftari"* registry—with verified households and local businesses across Samarkand City and all surrounding districts, replacing informal street hiring (*mardikor bozori*) with dignified, location-aware matching, transparent pay, and built-in safety controls.

---

## Problem & Solution

- **The Challenge in Samarkand Region:** Across urban and rural districts of Samarkand, thousands of capable women seeking flexible or formal work face informal street-corner hiring with no identity verification, unpredictable pay, and zero personal safety guarantees—while households, hotels, clinics, and local enterprises struggle to find trusted, certified specialists nearby.
- **Our Solution:** Mehrli Qo‘llar unifies **grassroots mahalla outreach, vocational certification, and instant 3–4 tap map-first job matching** across six core service categories (*Childcare, House Cleaning, Hotel & Hospitality Cleaning, Postpartum Care, Elder Care, and Home Support*):
  - Simple `+998` phone number & password sign-in with persistent multi-device sessions.
  - Identity verification (KYC) and vocational certificate recognition reviewed through the regional Super Admin Center before workers go online.
  - Geo-bucketed local matching (`5 → 10 → 15+ km`) across Samarkand City and all 14 districts so women work close to their families and *mahallas*.
  - Non-expiring job offers until accepted, direct live dispatch, mutual 5-star reviews, and one-tap **SOS** safety alerts linked to trusted contacts and the regional Command Center.

---

## Samarkand Region Institutional & Partnership Framework

Mehrli Qo‘llar is designed to operate in direct synergy with Uzbekistan’s state and neighborhood employment ecosystem across **Samarkand Region**:

### 1. Local Executive Governance & Mahalla Institutions
- **Deputy Hokim — Head of the Samarkand Regional, District, and City Departments for Family and Women:** Coordinates regional deployment across Samarkand City and all districts, integrating women registered in the **"Ayollar daftari" (Women’s Registry)** into verified job-placement pipelines, social protection programs, and monitored employment reporting.
- **Mahalla Women’s Activists (*Mahalladagi xotin-qizlar faollari*):** Act as the grassroots onboarding bridge in every *mahalla*, identifying unemployed women, assessing family and scheduling needs, assisting with digital onboarding, and referring candidates either to immediate verified household/B2B orders or to vocational centers.
- **Mahalla Assistant Hokims (*Mahalladagi hokim yordamchilari*):** Align neighborhood unemployment registries with platform activity and support experienced platform workers in transitioning toward self-employment and micro-entrepreneurship through preferential loans, subsidies, and essential equipment grants.

### 2. Employment & Vocational Training Authorities
- **Samarkand Poverty Reduction and Employment Divisions (*Aholi bandligiga ko‘maklashish markazlari*):** Connect district and city labor divisions with real-time regional demand, supporting vacancy placement, official employment status tracking, and structured public/community work initiatives.
- **“Ishga Marhamat” Monocenters (Samarkand):** Provide free vocational training in high-demand professions—tailoring, culinary arts, childcare, caregiving, hospitality housekeeping, hairdressing, and computer literacy—whose official qualification certificates directly boost worker verification and matching priority on Mehrli Qo‘llar.

### 3. Specialized Committees & Women’s Support Centers
- **Committee for Family and Women of the Republic of Uzbekistan & Samarkand Regional Branch:** Guides strategic alignment with national women’s employment programs, regional social grants, and measurable female labor-force participation targets.
- **Samarkand Regional Women’s Entrepreneurship Centers:** Equip platform specialists with entrepreneurship literacy, business-plan preparation, and service-management skills so top-rated workers can establish independent service teams or registered micro-enterprises.
- **Mahalla Centers for Women’s Employment and Health Strengthening:** Serve as local community hubs across Samarkand neighborhoods for hands-on training in tailoring, confectionery, and handicrafts, linking newly trained women directly to local employers and recurring household contracts.

### End-to-End Samarkand Partnership Workflow
1. **Mahalla Identification & Referral:** *Mahalla* Women’s Activists and Assistant Hokims identify women in need of work (including *Ayollar daftari* participants) and guide them to *“Ishga Marhamat”* or *Mahalla Employment Centers* if upskilling is needed.
2. **Certification & KYC Verification:** Graduates and experienced specialists upload their ID and live selfie in the app; certificates and identity checks are verified in the regional Super Admin Verification Center.
3. **Hyper-Local Map Matching (Samarkand Districts):** Households and B2B organizations (hotels, restaurants, clinics, offices) select a service and duration on the OpenStreetMap interface. Pre-accept coordinates are privacy-obfuscated (~250m) until an offer is accepted.
4. **Transparent Earnings, Reviews & Safety:** Workers receive fair, tariff-guided pay, build verifiable work history and mutual ratings, and remain protected throughout every active assignment via live status tracking and one-tap **SOS** alerts.

---

## Key Platform Features

- **Map-First Home & District Selector (`src/pages/`):** Fullscreen OpenStreetMap + Leaflet interface (`react-leaflet`) with adaptive mobile/desktop bottom sheet, Samarkand district quick-selection fallback when GPS is unavailable, and 3-tap order placement.
- **Six Core Home & Hospitality Specialties:** Childcare (`childcare`), House Cleaning (`house_cleaning`), Hotel Cleaning (`hotel_cleaning`), Postpartum Care (`postpartum_care`), Elder Care (`elder_care`), and Other Home Services (`other`).
- **Pre-Accept Privacy & Spatial Geo-Indexing (`server/privacyAndCoords.ts`, `server/matching.ts`):** Shifts pre-accept worker coordinates ~250m with zero PII exposed; handles 5,000+ online worker spatial lookups in milliseconds; purges ephemeral live order coordinates immediately upon completion.
- **Non-Expiring Offers & Real-Time SSE Dispatch (`server/orderStateMachine.ts`, `server/realtime.ts`):** Server-Sent Events (`/api/realtime/stream`), atomic single-winner offer acceptance (`200` vs `409`), penalty-free rejection, non-expiring offers by default, and clean lifecycle transitions (`qidirilmoqda` → `taklif_yuborildi` → `qabul_qilindi` → `yolda` → `yetib_keldi` → `jarayonda` → `yakunlandi`).
- **Safety, SOS & Earnings Tracking (`src/pages/drawer/`):** One-tap `SOS` alerts notifying the regional Super Admin panel and registered trusted contacts (`/trusted-contacts`), order history (`/orders-history`), worker earnings (`/worker/earnings`), and B2B annual organization subscriptions (`/organization/subscription`).
- **Web-Only 13-Section Super Admin Operations Portal (`/super-admin-login`):** Restricted to web browsers (blocked on native mobile builds) for live Samarkand map monitoring, manual order dispatch, worker/employer profile and verification management, tariff matrix & matching weight tuning, dispute resolution, B2B subscriptions, analytics, and audited coordinate-access logs.
- **Trilingual Localization (`uz` / `ru` / `en`):** Complete Uzbek (default), Russian, and English support across web and Capacitor Android/iOS apps.

---

## Business & Regional Impact Model (Samarkand Pilot)

- **Workers & Households:** Free to join and use (direct transparent tariff guidance; cash settlement with digital card integration marked upcoming).
- **B2B Organizations (Samarkand Hospitality & Enterprise Sector):** Hotels, guest houses, clinics, restaurants, and offices operate via annual B2B subscriptions (**15–20M UZS/year**, managed via `/organization/subscription` and `/super-admin/organizations`).
- **Samarkand Regional Target Projections *(projections — not historical financial results)*:**
  - Addressable initial pool in Samarkand Region: ~80,000 unemployed residents (~60,000 women); Year 1 formal/flexible onboarding goal of 5–10% = **3,000–6,000 women**.
  - Year 1 B2B target: **~270 Samarkand partner organizations**, **~4.7B UZS** projected annual subscription run rate, and **~$50,000** projected Year 1 net profit.

---

## Tech Stack

| Layer | Technologies Used |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 6, React Router 7, Tailwind CSS v4, Leaflet / `react-leaflet` (OpenStreetMap), `i18next` / `react-i18next`, Lucide React, Motion, Recharts, jsPDF, `date-fns` |
| **Backend** | Node.js 22, Express 4 (`server.ts`, `server/`), built-in `node:sqlite` (`DatabaseSync` with WAL mode & migrations), Server-Sent Events (`server/realtime.ts`), `node:crypto`, `bcryptjs` |
| **Mobile** | Capacitor 8 (`uz.mexrliqollar.app`) for Android & iOS with geolocation, haptics, network status, preferences, and splash screen |
| **Security** | HS256 JWT `HttpOnly` cookies, `bcryptjs` password hashing, rate limiting (`429`), magic-byte validated private KYC uploads, strict RBAC & `super_admin` guards, `admin_audit_jurnali` audit trail, and gitignored local SQLite persistence (`data/`) |

---

## Architecture Overview

| Path | Responsibility |
| --- | --- |
| `server.ts` | Express API server, phone/password auth & JWT cookies, RBAC, private KYC uploads, chats, reviews, and static/Vite serving on port `3000` |
| `server/db.ts` & `server/migrations.ts` | SQLite (`node:sqlite`) persistence, geo-bucket indexes, order lifecycle tables, tariffs, matching settings, SOS incidents, and audit journal |
| `server/matching.ts` | Spatial geo-bucket ranking, radius expansion (`5 → 10 → 15 km`), manual admin dispatch, and atomic offer acceptance |
| `server/orderStateMachine.ts` | Strict order lifecycle transition validation |
| `server/privacyAndCoords.ts` | Pre-accept coordinate obfuscation (~250m) and coordinate redaction from logs |
| `src/pages/` & `src/mobile/` | Map-first home screen, onboarding, worker/employer profiles, drawer pages, and web-only Super Admin dashboard |

---

## Team

| Name | Role |
| --- | --- |
| **Kamolbek Omonov** | CEO & Cybersecurity Lead |
| **Abdulboriy Sharobidinov** | CTO |
| **Asilbek Panjiyev** | UI/UX Designer |
| **Durdona Ostanova** | Sales & Regional Partnerships |

*Three of the four founders are National AI Hackathon prize winners.*

---

## Roadmap

- Deepen operational pilot across all **Samarkand Region districts** alongside *Mahalla* Women’s Activists, Assistant Hokims, and *“Ishga Marhamat”* Monocenters.
- Expand B2B onboarding across Samarkand’s tourism, hotel, healthcare, and corporate sectors.
- Integrate national digital payment gateways (**Click** and **Payme**).
- Publish and maintain the Android app on **Google Play**.
- Scale the Samarkand blueprint across all regions of Uzbekistan and Central Asia.

---

## Getting Started

### Prerequisites
- **Node.js 22+** (required for built-in `node:sqlite`) and **npm 10+**
- *(Optional, for Android builds)* Android Studio, Android SDK, and JDK 17+

### 1. Clone & Install
```bash
git clone <repository-url>
cd <repository-folder>
npm install
```

### 2. Configure Environment Variables
Copy the template and fill in your values (`.env` and `data/` are gitignored so credentials and user databases are never pushed to GitHub):
```bash
cp .env.example .env
```
Key variables used by `server.ts`:
- `JWT_SECRET` — secret key for signing session JWTs
- `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, `SUPER_ADMIN_PHONE` — Web-only Super Admin credentials (`/super-admin-login`)
- `SQLITE_DB_PATH` — optional SQLite path (defaults to `data/mehrli_qollar.db`)
- `CORS_ORIGIN` / `PUBLIC_API_URL` — optional origin and public API URL configuration

### 3. Run in Development Mode
Starts Express API + Vite frontend together on `http://localhost:3000` (Super Admin portal at `http://localhost:3000/super-admin-login`):
```bash
npm run dev
```

### 4. Type Check, Build, Test & Production Start
```bash
npm run lint
npm run build
npx --yes tsx --test tests/*.test.ts
npm start
```

### 5. Android Build (Capacitor)
```bash
npm run build:apk
npm run apk:debug
```
*(Or open the Android project in Android Studio with `npm run cap:open`.)*
