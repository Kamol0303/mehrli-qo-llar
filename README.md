<p align="center">
  <img src="public/assets/brand/logo.png" alt="Mehrli Qo‘llar Logo" width="112" />
</p>

<h1 align="center">Mehrli Qo‘llar</h1>

<p align="center">
  <strong>Uzbekistan-Wide Women’s Employment &amp; Safe Labor Platform</strong>
</p>

<p align="center">
  <em>Map-first digital employment coordination, KYC-verified specialist &amp; brigade matching, built-in personal safety (SOS), and a self-hosted AI/ML intelligence stack designed for the entire Republic of Uzbekistan.</em>
</p>

<p align="center">
  <a href="https://mehrli-qo-llar.ai.studio"><img src="https://img.shields.io/badge/Live%20Platform-mehrli--qo--llar.ai.studio-0F766E?style=flat-square" alt="Live Platform" /></a>
  <img src="https://img.shields.io/badge/Scope-Republic%20of%20Uzbekistan-1D4ED8?style=flat-square" alt="Scope: Republic of Uzbekistan" />
  <img src="https://img.shields.io/badge/React-19%20%7C%20TypeScript-3178C6?style=flat-square" alt="React 19 and TypeScript" />
  <img src="https://img.shields.io/badge/Node.js-22%2B%20%7C%20Express%204-339933?style=flat-square" alt="Node.js 22+ and Express 4" />
  <img src="https://img.shields.io/badge/Mobile-Capacitor%208%20(Android%20%26%20iOS)-119EFF?style=flat-square" alt="Capacitor 8 Android and iOS" />
  <img src="https://img.shields.io/badge/AI%2FML-XGBoost%20%7C%20Prophet%20%7C%20LSTM%20%7C%20Tesseract%20%7C%20Local%20LLaMA-7C3AED?style=flat-square" alt="AI/ML Stack" />
  <img src="https://img.shields.io/badge/i18n-UZ%20%7C%20RU%20%7C%20EN-D97706?style=flat-square" alt="Languages: Uzbek, Russian, English" />
</p>

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Mission and Vision](#2-mission-and-vision)
3. [Problem & Solution](#3-problem--solution)
4. [National Geographic Scope](#4-national-geographic-scope)
5. [Institutional Partners & Cooperation](#5-institutional-partners--cooperation)
6. [Employment Ecosystem](#6-employment-ecosystem)
7. [Key Platform Features](#7-key-platform-features)
8. [User Roles and Workflows](#8-user-roles-and-workflows)
9. [Business Model](#9-business-model)
10. [Technology Stack](#10-technology-stack)
11. [System Architecture](#11-system-architecture)
12. [Repository Structure](#12-repository-structure)
13. [Database Architecture](#13-database-architecture)
14. [Installation Guide](#14-installation-guide)
15. [Environment Configuration](#15-environment-configuration)
16. [Running the Project](#16-running-the-project)
17. [API Documentation](#17-api-documentation)
18. [AI/ML Documentation](#18-aiml-documentation)
19. [Security Architecture](#19-security-architecture)
20. [Testing](#20-testing)
21. [Deployment](#21-deployment)
22. [Screenshots and Demonstration](#22-screenshots-and-demonstration)
23. [Team](#23-team)
24. [Roadmap](#24-roadmap)
25. [Contributing](#25-contributing)
26. [License](#26-license)
27. [Contact and Project Links](#27-contact-and-project-links)

---

## 1. Project Overview

**Live Platform:** [https://mehrli-qo-llar.ai.studio](https://mehrli-qo-llar.ai.studio)

**Mehrli Qo‘llar** is an **Uzbekistan-wide women’s employment and safe labor coordination platform** built to connect identity-verified women specialists and organized work brigades with households and B2B organizations across the Republic of Uzbekistan.

The platform combines a map-first web and mobile interface (Leaflet / OpenStreetMap + Capacitor Android & iOS), structured identity and certificate verification (KYC), real-time dispatch with privacy-preserving coordinate obfuscation, one-tap **SOS** personal safety controls, a web-only Super Admin Operations Portal, and an integrated self-hosted Python AI/ML microservice (**XGBoost**, **Meta Prophet**, **PyTorch LSTM**, **Tesseract OCR**, **IsolationForest**, and **local LLaMA**).

> **Scope & Partnership Clarity:**
> - **Platform Scope:** Designed for the entire **Republic of Uzbekistan** (Republic of Karakalpakstan, all regions, Tashkent city, all districts/cities, and all *mahallas*).
> - **Named Institutional Cooperation:** **Toyloq District Hokimligi (*Toyloq tumani hokimligi*)** and **organizations cooperating with Toyloq District Hokimligi**.
> - **Current Geographic Configuration in Code:** Initial seeded district presets and quick-selectors (`src/constants/districts.ts`, `src/constants/locations.ts`, `src/constants/yandexServices.ts`) are currently configured for Samarkand Region (including Toyloq District) as the initial operational footprint, while the core coordinate engine, map canvas, and spatial geo-bucket index are region-agnostic across all of Uzbekistan.

---

## 2. Mission and Vision

### Mission
To replace unsafe, opaque, informal street hiring (*mardikor bozori*) with a dignified, transparent, and safety-first digital employment infrastructure that empowers women across Uzbekistan—including job seekers registered in *Ayollar daftari*—to earn fair, verifiable income close to their homes and families.

### Vision
To build Uzbekistan’s trusted national digital labor coordination ecosystem for women’s employment—uniting community *mahalla* outreach, vocational certification, verified household and enterprise demand, institutional cooperation, and privacy-respecting AI matching across every region, district, city, and *mahalla* of the country.

---

## 3. Problem & Solution

### The Problem
- **Informal & Unsafe Street Hiring:** Thousands of capable women across urban and rural communities rely on informal day-labor markets (*mardikor bozori*) with no identity verification of employers, unpredictable wages, zero documented work history, and no personal safety protections.
- **Trust & Discovery Gap for Employers:** Households, hotels, clinics, restaurants, and local enterprises struggle to quickly locate vetted, certified specialists or organized multi-worker brigades nearby.
- **Disconnected Training-to-Employment Pipeline:** Women completing vocational training or seeking flexible work through local *mahalla* programs often lack a direct digital bridge to ongoing, local paid opportunities.

### The Mehrli Qo‘llar Solution
Mehrli Qo‘llar unifies **community onboarding, KYC & certificate verification, 3–4 tap map-first matching, brigade dispatch, and personal safety** across six core service categories:

| Category Code | Service Category | Typical Use Cases |
| --- | --- | --- |
| `childcare` | **Childcare** | Verified babysitting, after-school supervision, infant & toddler care |
| `house_cleaning` | **House Cleaning** | Deep cleaning, regular residential housekeeping, post-renovation cleanup |
| `hotel_cleaning` | **Hotel & Hospitality Cleaning** | Room turnover, guest-house & restaurant housekeeping, event prep |
| `postpartum_care` | **Postpartum Care** | Postnatal mother & newborn home assistance |
| `elder_care` | **Elder Care** | Daily companion care, non-medical assistance for senior family members |
| `other` | **Other Home & Field Services** | Tailoring, cooking, seasonal/custom work — **requires a mandatory manual short work description (`note`)** so workers always know the exact task before accepting |

Key operational safeguards built into the solution:
- **Accessible Authentication:** Simple `+998` phone number & password sign-in with persistent multi-device sessions, Telegram OIDC login, and optional bank-style 4-digit PIN protection.
- **KYC & Certificate Verification:** ID document and live selfie verification reviewed in the Super Admin Verification Center, accelerated by real **Tesseract OCR** field extraction and cross-checking.
- **Individual & Brigade Hiring:** Supports both single-specialist matching and organized **work brigades** (typically **15–20+ workers**, configurable from 2 up to 100 workers) led by a verified brigade leader.
- **Privacy-First Hyper-Local Matching:** Geo-bucketed radius expansion (`5 → 10 → 15+ km`) with **~250m pre-accept coordinate obfuscation**, non-expiring job offers by default, penalty-free rejection, mutual 5-star reviews, and one-tap **SOS** alerts linked to trusted contacts and the Operations Command Center.

---

## 4. National Geographic Scope

Mehrli Qo‘llar is architected and positioned as a **nationwide platform for the Republic of Uzbekistan**, not a single-region tool.

### Intended Nationwide Coverage
- **Republic of Karakalpakstan**
- **All 12 Regions (*Viloyatlar*) of Uzbekistan:** Andijan, Bukhara, Fergana, Jizzakh, Kashkadarya, Khorezm, Namangan, Navoi, Samarkand, Sirdaryo, Surkhandarya, and Tashkent Region
- **Tashkent City**
- **All districts (*tumanlar*), cities (*shaharlar*), and *mahallas*** across the country

### Scope vs. Current Repository Implementation Status

| Dimension | Accurate Status |
| --- | --- |
| **Platform Product Scope** | **Entire Republic of Uzbekistan** — nationwide women’s employment & safe labor ecosystem. |
| **Named Institutional Partnership** | **Toyloq District Hokimligi (*Toyloq tumani hokimligi*)** and **organizations cooperating with Toyloq District Hokimligi** (located in Samarkand Region). |
| **Spatial & Map Architecture** | **Nationwide-ready** — OpenStreetMap/Leaflet tiles, Haversine distance calculations, and SQLite spatial grid buckets (`Math.floor(lat * 100)`, `Math.floor(lng * 100)`) work with any valid coordinates across Uzbekistan without regional code locks. |
| **Configured Preset Lists in Code** | **Initial Operational Configuration (Samarkand Region & Toyloq District):** `src/constants/districts.ts` (4 cities + 14 districts including Toyloq District with centroids), `src/constants/locations.ts` (`REGIONS`), and `src/constants/yandexServices.ts` (default map center `[39.6542, 66.9597]` & quick-select districts) currently seed Samarkand Region as the starting operational region. Expanding presets to additional regions requires adding their region/district centroids to those constant tables. |

> Samarkand Region is referenced in code presets and pilot context because **Toyloq District** is located there; it is **not** a geographic limitation of the platform’s mission or architecture.

---

## 5. Institutional Partners & Cooperation

### Official Institutional Partners
- **Toyloq District Hokimligi (*Toyloq tumani hokimligi*)**
- **Organizations cooperating with Toyloq District Hokimligi**

### Areas of Institutional Cooperation
Mehrli Qo‘llar cooperates with **Toyloq District Hokimligi** and its participating local organizations to strengthen local women’s employment outcomes through structured digital coordination:

1. **Women’s Employment Development:** Expanding formal, flexible, and dignified income-earning pathways for women at the district and *mahalla* level.
2. **Identifying Women Seeking Employment:** Coordinating outreach to identify unemployed or underemployed women ready for household, hospitality, or brigade-based work.
3. **Supporting Women Registered in *Ayollar daftari*:** Prioritizing onboarding and verified job-matching pathways for women listed in the *Ayollar daftari* social registry.
4. **Community and *Mahalla*-Level Engagement:** Bridging grassroots *mahalla* networks with digital registration, onboarding assistance, and trusted local dispatch.
5. **Connecting Qualified Women with Verified Opportunities:** Matching vetted workers and brigades with verified households, hospitality venues, and partner enterprises.
6. **Vocational Training & Professional Development:** Recognizing vocational certificates and linking women who need upskilling with available training pathways before or alongside platform participation.
7. **Digital Employment Coordination:** Providing operational visibility, transparent order lifecycles, Excel worker reporting, and AI-assisted demand analytics to support structured employment coordination.
8. **Safe and Transparent Labor Relationships:** Enforcing identity verification, clear service descriptions and tariff guidance, mutual ratings, and real-time **SOS** safety response.

*Note on accuracy: This README names only confirmed institutional cooperation (**Toyloq District Hokimligi** and **organizations cooperating with Toyloq District Hokimligi**). It does not claim formal partnership agreements with other regional hokimiyats across Uzbekistan unless and until formally established.*

---

## 6. Employment Ecosystem

Beyond our confirmed institutional partnership with **Toyloq District Hokimligi** and its cooperating organizations, Mehrli Qo‘llar is designed to interoperate with the broader national women’s employment ecosystem across Uzbekistan as the platform expands regionally:

| Ecosystem Participant Category | Role in the Target Employment Ecosystem | Partnership Status |
| --- | --- | --- |
| **Toyloq District Hokimligi & Cooperating Organizations** | District-level institutional coordination, *Ayollar daftari* outreach, *mahalla* engagement, and verified employment facilitation | **Confirmed Institutional Partner** |
| **Women Job Seekers & Certified Specialists** | Core service providers across 6 service categories earning transparent, flexible income | **Active Platform Users** |
| **Organized Women’s Work Brigades (15–20+ workers)** | Team-based service delivery for large residential, hospitality, or seasonal/custom orders | **Active Platform Feature** |
| **Households & Individual Employers** | Verified families ordering childcare, cleaning, elder care, postpartum care, or custom help | **Active Platform Users** |
| **B2B Enterprises (Hotels, Guest Houses, Clinics, Restaurants, Offices)** | Recurring institutional employers subscribed to annual staffing plans | **Target / Active B2B Model** |
| **Local Executive Governance & *Mahalla* Institutions** (*Mahalladagi xotin-qizlar faollari*, *Mahalladagi hokim yordamchilari*) | Grassroots candidate identification, *Ayollar daftari* support, and micro-entrepreneurship transition | **Target Nationwide Ecosystem Alignment** |
| **Employment & Poverty Reduction Divisions** (*Aholi bandligiga ko‘maklashish markazlari*) | Aligning local labor demand, official employment coordination, and structured job placement | **Target Nationwide Ecosystem Alignment** |
| **Vocational Training Centers & “Ishga Marhamat” Monocenters** | Skills training (childcare, caregiving, hospitality, tailoring, culinary) whose certificates strengthen worker profiles | **Target Nationwide Ecosystem Alignment** |
| **Family, Women & Entrepreneurship Support Centers** | Alignment with national women’s employment initiatives, entrepreneurship literacy, and service-team formation | **Target Nationwide Ecosystem Alignment** |

---

## 7. Key Platform Features

### Map-First Discovery & Ordering (`src/pages/YandexHomePage.tsx`)
- Fullscreen interactive **Leaflet + OpenStreetMap** map with adaptive mobile/desktop bottom sheet.
- 3–4 tap order creation across all 6 service categories, duration selection (`hourly`, `half_day`, `full_day`), tariff guidance, and district quick-selection fallback when GPS is unavailable.
- **Mandatory Work Description for `other` Services (`server/orderValidation.ts`):** Whenever an employer selects `other` (*Other Home Services*), entering a short manual description (minimum 3 characters) of the exact task is strictly enforced on both frontend and backend and displayed prominently on worker offers.

### Individual Specialists & Multi-Worker Brigades (`server/brigadeUtils.ts`, `src/pages/super-admin/BrigadesPage.tsx`)
- Employers can switch seamlessly between **Individual Specialist** (`single`) and **Brigade / Team** (`brigade`) ordering (default 15 workers, customizable from 2 to 100 workers, supporting typical 15–20+ worker teams).
- Verified brigade directory with leader contact, district, specialty, member count, rating, automatic per-worker tariff estimation, and dedicated Super Admin brigade CRUD & dispatch.

### Identity Verification (KYC) & Tesseract OCR (`src/pages/VerificationPage.tsx`, `ai_service/models/tesseract_ocr.py`)
- Private, magic-byte validated upload pipeline for ID documents, live selfies, and vocational certificates.
- Integrated **Tesseract OCR** (`uzb+rus+eng`) extracts names, passport/ID numbers, PINFL, dates, and raw text, cross-checks them against submitted form fields, and persists review recommendations in SQLite (`ai_kyc_ocr_results`).

### Real-Time Dispatch, Non-Expiring Offers & Spatial Indexing (`server/matching.ts`, `server/orderStateMachine.ts`, `server/realtime.ts`)
- Geo-bucket spatial indexing (`lat_bucket`, `lng_bucket`) benchmarked at **5,200+ online workers** in milliseconds (p50 ~8ms, p95 ~13ms).
- Progressive radius search (`5 → 10 → 15+ km`) with configurable ranking weights (distance, rating, acceptance rate, service match) plus **XGBoost** ML ranking.
- Server-Sent Events (`/api/realtime/stream`) push live offers and order state updates.
- Atomic single-winner offer acceptance (`200` vs `409`), penalty-free rejection, **non-expiring offers by default**, and strict state-machine transitions:
  `qidirilmoqda` → `taklif_yuborildi` → `qabul_qilindi` → `yolda` → `yetib_keldi` → `jarayonda` → `yakunlandi`.

### Personal Safety, SOS & Privacy Protection (`server/privacyAndCoords.ts`, `src/pages/drawer/`)
- **Pre-Accept Privacy:** Worker coordinates are obfuscated by ~250m before order acceptance with zero PII exposed; coordinates are stripped from logs; ephemeral `live_order_locations` expire via TTL and are purged immediately upon completion or cancellation.
- **One-Tap SOS:** Instant emergency alerts recorded in `sos_hodisalari`, broadcast to the Super Admin SOS monitor, and linked to user-configured **Trusted Contacts** (`/trusted-contacts`).
- **24/7 Local LLaMA Assistant (`src/components/ChatAssistant.tsx`):** Always-accessible floating chat widget powered by a local quantized LLaMA model (`uz` / `ru` / `en`) grounded in live database tariffs, services, and platform safety workflows.

### Web-Only 16-Module Super Admin Operations Portal (`/super-admin-login`)
Strictly blocked on native mobile Capacitor builds (web browsers only), providing:
1. **Dashboard & KPIs** (`Dashboard.tsx`)
2. **Live Operations Map** (real-time worker/order markers with audited exact-coordinate access)
3. **Orders & Manual Dispatch** (`OrdersPage.tsx`)
4. **Workers Directory, KYC Verification & Excel `.xlsx` Export** (`WorkersPage.tsx`, `server/workersExcelExport.ts` — formula-injection-sanitized ExcelJS workbook export with live filters)
5. **Employers Management** (`EmployersPage.tsx`)
6. **Brigades Management** (`BrigadesPage.tsx`)
7. **AI/ML Control Hub** (`AiHubPage.tsx` — live health, XGBoost training/prediction, Prophet + LSTM demand forecast, Tesseract OCR history, IsolationForest + XGBoost safety audit, Local LLaMA logs)
8. **SOS Incident Monitor** (`SosPage.tsx`)
9. **Matching Weights & Radii** (`MatchingPage.tsx`)
10. **Tariff Matrix & Price Audit History** (`TariffsPage.tsx`)
11. **B2B Organization Subscriptions** (`OrganizationsPage.tsx`)
12. **Contracts** (`ContractsPage.tsx`)
13. **Analytics & Demand Forecasting Charts** (`Analytics.tsx`)
14. **Admin Users & RBAC** (`AdminUsers.tsx`)
15. **Audit & Activity Logs** (`LogsPage.tsx`)
16. **Global Settings & System Health** (`SettingsPage.tsx`, `System.tsx`)

### Localization & Cross-Platform Delivery
- Full trilingual UI (**Uzbek** default, **Russian**, **English**) via `i18next` / `react-i18next`.
- Responsive Web App + **Capacitor 8** native Android (`uz.mexrliqollar.app`) and iOS projects with geolocation, haptics, network awareness, preferences, status bar, and splash screen plugins.

---

## 8. User Roles and Workflows

### Roles
- **Worker (`worker`):** Registers via `+998` phone/password or Telegram, completes KYC & certificate upload, toggles online status and service radius, receives non-expiring job/brigade offers, navigates lifecycle statuses, tracks earnings (`/worker/earnings`), rates employers, and has 1-tap SOS access.
- **Household / Individual Employer (`employer`):** Places single-worker or brigade orders on the map, specifies duration and mandatory notes for `other` services, tracks live arrival once accepted, confirms completion, and leaves mutual 5-star reviews.
- **B2B Organization (`employer` with B2B subscription):** Manages recurring hospitality/enterprise staffing needs and annual subscription status via `/organization/subscription`.
- **Super Admin (`super_admin`):** Web-only operations authority managing KYC approvals, manual order/brigade dispatch, worker Excel exports, tariff matrices, matching weights, B2B subscriptions, SOS response, AI/ML models, and audit logs.

### End-to-End Platform Workflow

```mermaid
flowchart TD
    A[Community / Mahalla / Digital Onboarding] --> B[Phone +998 or Telegram Auth]
    B --> C[KYC & Certificate Upload]
    C --> D[Tesseract OCR Extraction + Super Admin Verification]
    D --> E[Verified Worker / Brigade Goes Online]

    F[Household or B2B Employer Selects Service / Brigade on Map] --> G{Service = 'other'?}
    G -- Yes --> H[Mandatory Short Work Description Required]
    G -- No --> I[Geo-Bucket + XGBoost Ranking 5 -> 10 -> 15+ km]
    H --> I

    I --> J[Privacy-Obfuscated ~250m Pre-Accept Discovery]
    J --> K[Non-Expiring Offer via Real-Time SSE]
    K --> L[Atomic Offer Acceptance 200 vs 409]
    L --> M[Active Work: yolda -> yetib_keldi -> jarayonda]
    M --> N[One-Tap SOS & Trusted Contact Protection Active]
    M --> O[Completion -> Live Coords Purged -> Mutual 5-Star Review]
```

---

## 9. Business Model

Mehrli Qo‘llar uses a socially inclusive **free-for-workers / free-for-households** model funded by recurring B2B enterprise subscriptions:

| Segment | Pricing Model | Notes |
| --- | --- | --- |
| **Women Workers & Brigades** | **Free to join and work** | Transparent tariff guidance (`tarif_stavkalari`); workers retain fair earnings without prohibitive upfront fees. |
| **Households & Families** | **Free platform access** | Direct tariff-guided settlement (cash currently supported; Click & Payme digital integrations on roadmap). |
| **B2B Organizations** *(Hotels, guest houses, clinics, restaurants, offices)* | **15–20M UZS / year** | Managed via `/organization/subscription` and `/super-admin/organizations` (`tashkilot_obunalari`). |

### Regional Historical Pilot Projections *(Samarkand Pilot Assumptions — Not National Statistics)*

> **Important Disclaimer:** The figures below are preserved from the project’s original **Samarkand Region initial pilot projections/assumptions**. They are **NOT** national Republic of Uzbekistan statistics and **NOT** audited historical financial results.

- **Samarkand Region Pilot Addressable Pool Assumption:** ~80,000 unemployed residents (~60,000 women), with a Year 1 onboarding goal of 5–10% (**3,000–6,000 women**).
- **Samarkand Region Pilot Year 1 B2B Target Projection:** ~270 partner organizations, ~4.7B UZS projected annual subscription run rate, and ~$50,000 projected Year 1 net profit.

As Mehrli Qo‘llar scales nationwide across additional regions of Uzbekistan, each regional rollout will establish region-specific B2B and employment benchmarks grounded in verified local data.

---

## 10. Technology Stack

| Layer | Technologies & Libraries (Verified from `package.json` & `ai_service/requirements.txt`) |
| --- | --- |
| **Frontend** | React 19, TypeScript (~5.8), Vite 6, React Router 7, Tailwind CSS v4 (`@tailwindcss/vite`), **Leaflet 1.9** (OpenStreetMap), `i18next` & `react-i18next`, Recharts 3, Lucide React, Motion, jsPDF + `jspdf-autotable`, `date-fns`, `react-markdown` |
| **Backend API** | Node.js 22+, Express 4 (`server.ts`, `server/`), TypeScript via `tsx`, built-in `node:sqlite` (`DatabaseSync`, WAL mode), Server-Sent Events (`server/realtime.ts`), `node:crypto`, `bcryptjs`, **ExcelJS** (`.xlsx` worker exports), `dotenv` |
| **Mobile Apps** | **Capacitor 8** (`uz.mexrliqollar.app`) for Android & iOS (`@capacitor/app`, `geolocation`, `haptics`, `network`, `preferences`, `splash-screen`, `status-bar`) |
| **AI/ML Microservice** | Python 3.11+, FastAPI, Uvicorn, **XGBoost**, **Meta Prophet**, **PyTorch (LSTM)**, **Tesseract OCR** (`pytesseract` + Pillow + `tesseract-ocr`), **scikit-learn** (`IsolationForest`), **local LLaMA** (`llama-cpp-python` + local GGUF model), NumPy, Pandas |
| **Testing & CI** | Node built-in test runner (`node:test`) via `tsx --test`, TypeScript `tsc --noEmit`, GitHub Actions (`.github/workflows/ci.yml`) |
| **Infrastructure & Ops** | Docker (`Dockerfile.web`, `docker-compose.yml`), Nginx (`nginx-config.conf`), PM2 (`ecosystem.config.json`), Bash automation scripts (`deploy.sh`, `run.sh`, `scripts/`) |

---

## 11. System Architecture

```mermaid
graph TB
    subgraph Clients["Client Layer"]
        WEB["Web App (React 19 + Vite + Leaflet OSM)"]
        MOB["Capacitor 8 Mobile App (Android & iOS)"]
        ADMIN["Web-Only Super Admin Portal (/super-admin-login)"]
    end

    subgraph NodeBackend["Node.js 22 + Express 4 API Server (Port 3000)"]
        AUTH["Auth & Security (JWT HttpOnly, bcryptjs, Telegram OIDC, 4-digit PIN, RBAC)"]
        CORE["Marketplace Core (Orders, Brigades, Geo-Bucket Matching, State Machine, Privacy)"]
        SSE["Real-Time Engine (Server-Sent Events /api/realtime/stream)"]
        EXPORT["ExcelJS Worker Export & Private KYC Uploads"]
        BRIDGE["AI Bridge (server/aiBridge.ts + Internal Boot Token)"]
    end

    subgraph DataLayer["Persistence Layer"]
        SQLITE[("SQLite (node:sqlite WAL)\ndata/mehrli_qollar.db\nCore + Migrations 001–004")]
    end

    subgraph PythonAI["Local Python FastAPI AI/ML Service (127.0.0.1:8001)"]
        XGB["XGBoost\nWorker/Order Matching"]
        PROPHET["Meta Prophet + PyTorch LSTM\nDemand Forecasting"]
        OCR["Tesseract OCR\nKYC Document Extraction"]
        SAFETY["IsolationForest + XGBoost\nSafety & SOS Risk Analysis"]
        LLAMA["Local LLaMA (llama-cpp-python)\n24/7 Multilingual Assistant"]
    end

    WEB & MOB & ADMIN -->|HTTPS / JSON & SSE| NodeBackend
    NodeBackend <--> SQLITE
    BRIDGE <-->|Loopback HTTP + X-AI-Internal-Token| PythonAI
    PythonAI -->|Read-Only SQLite Queries| SQLITE
```

---

## 12. Repository Structure

```text
.
├── server.ts                       # Main Express 4 server, auth, KYC uploads, chats, Vite/static serving (port 3000)
├── server/
│   ├── db.ts                       # SQLite (node:sqlite) core schema, WAL setup & data access
│   ├── migrations.ts               # Versioned migrations 001–004 (orders, non-expiring offers, brigades, AI/ML tables)
│   ├── yandexRoutes.ts             # Map orders, offers, brigades, SOS, trusted contacts, tariffs & Super Admin routes
│   ├── matching.ts                 # Spatial geo-bucket search (5->10->15+ km), scoring & atomic acceptance
│   ├── orderStateMachine.ts        # Strict order lifecycle transition guards
│   ├── orderValidation.ts          # Order input validation including mandatory 'other' service description
│   ├── brigadeUtils.ts             # Multi-worker brigade (15–20+ workers) bounds, pricing & formatting helpers
│   ├── privacyAndCoords.ts         # ~250m pre-accept coordinate obfuscation & log redaction
│   ├── realtime.ts                 # Server-Sent Events (SSE) live push hub
│   ├── telegramAuth.ts             # Passwordless Telegram OIDC (RS256 + single-use nonce)
│   ├── workersExcelExport.ts       # Super Admin ExcelJS (.xlsx) worker export with formula sanitization
│   ├── aiBridge.ts                 # Node -> Python AI microservice launcher & loopback HTTP client
│   └── aiRoutes.ts                 # /api/ai/* routes with RBAC, rate limiting & SQLite audit logging
├── ai_service/
│   ├── main.py                     # FastAPI AI/ML service bound to 127.0.0.1:8001
│   ├── db_reader.py                # Direct read-only SQLite data loader for all ML models
│   ├── requirements.txt            # Python AI/ML dependencies
│   └── models/
│       ├── xgboost_matching.py     # Real XGBoost worker-order match training & inference
│       ├── prophet_lstm_forecast.py# Real Meta Prophet + PyTorch LSTM time-series demand forecasting
│       ├── tesseract_ocr.py        # Real Tesseract OCR (uzb/rus/eng) KYC & certificate parser
│       ├── safety_detector.py      # Real IsolationForest + XGBoost SOS & safety anomaly detector
│       └── local_llama.py          # Real local LLaMA (llama-cpp-python) 24/7 DB-grounded assistant
├── src/
│   ├── pages/                      # YandexHomePage, OnboardingFlow, VerificationPage, ChatPage, profiles
│   │   ├── drawer/                 # OrdersHistory, WorkerEarnings, Safety, TrustedContacts, OrgSubscription, Payments
│   │   └── super-admin/            # 16 web-only Super Admin modules (AiHubPage, BrigadesPage, WorkersPage, etc.)
│   ├── components/                 # ChatAssistant (Local LLaMA widget), map, verification, profile, admin components
│   ├── constants/                  # districts.ts, locations.ts, yandexServices.ts (initial geographic presets)
│   └── lib/                        # Pure client utilities & statsCounts.spec.ts
├── tests/                          # Automated Node test suites (auth, security, brigades, Excel, matching, AI/ML, load)
├── android/ & ios/                 # Capacitor 8 native mobile projects (uz.mexrliqollar.app)
├── play-store-assets/              # Verified store graphics & app screenshots
├── public/assets/brand/            # Brand assets including logo.png
├── .github/workflows/ci.yml        # GitHub Actions CI workflow (lint, build, tests)
├── Dockerfile.web                  # Container build file
├── docker-compose.yml              # Docker Compose configuration
├── ecosystem.config.json           # PM2 process manager configuration
├── nginx-config.conf               # Nginx reverse-proxy configuration
└── .env.example                    # Environment variable template (no secrets)
```

---

## 13. Database Architecture

Mehrli Qo‘llar uses **SQLite via Node.js 22+ built-in `node:sqlite` (`DatabaseSync`)** in **WAL (Write-Ahead Logging)** mode (`data/mehrli_qollar.db`, gitignored by default) with transactional versioned migrations in `server/migrations.ts`:

### Core Tables (`server/db.ts`)
- `users`, `auth_nonces`, `jobs`, `service_posts`, `applications`, `contracts`, `reviews`, `saved_jobs`, `notifications`, `chat_messages`, `disputes`, `verification_requests`, `payments`, `uploads`, `activity_logs`, `system_logs`, `kv_settings`

### Marketplace, Safety, Brigade & AI/ML Migrations (`server/migrations.ts`)
- **Migration `001_yandex_style_core`:**
  - `ishchi_holati` — Worker online status, KYC flag, service skills, radius, coordinates, spatial `lat_bucket`/`lng_bucket` index, active order lock, acceptance metrics.
  - `ish_buyurtmasi` — Order lifecycle, service/duration/payment type, tariff & agreed rates, location, notes, status history, timestamps.
  - `buyurtma_takliflari` — Sequential offer queue with match score, Haversine distance, ETA, and status.
  - `sos_hodisalari` & `ishonchli_shaxslar` — Emergency SOS incident logs and user trusted contacts.
  - `tarif_stavkalari` & `tarif_stavkalari_tarixi` — Recommended pricing matrix across all 6 categories × 3 durations plus full price-change audit history.
  - `matching_sozlamalari` — Super Admin configurable ranking weights, search radii, offer timeout, and live location TTL.
  - `tashkilot_obunalari` — Annual B2B organization subscriptions.
  - `admin_audit_jurnali` — Strict Super Admin audit trail including `viewed_exact_coords` flag.
  - `push_tokens` & `live_order_locations` — Push notification tokens and TTL-expiring active order tracking coordinates.
- **Migration `002_no_auto_offer_expiry`:** Sets default `offer_timeout_sec = 0` so job offers remain open without forced auto-expiry until accepted or declined.
- **Migration `003_brigade_groups`:** Creates `ishchi_brigadalar` (multi-worker teams with leader details, district, specialty, member counts) and extends `ish_buyurtmasi` with `order_mode`, `worker_count`, `brigade_id`, and `brigade_name`.
- **Migration `004_ai_ml_tables`:** Creates `ai_kyc_ocr_results`, `ai_assistant_logs`, and `ai_model_runs` for full persistence and auditability of Tesseract OCR scans, Local LLaMA conversations, and ML training/inference runs.

---

## 14. Installation Guide

### Prerequisites
- **Node.js 22+** (required for built-in `node:sqlite`) and **npm 10+**
- *(Optional — required to run the real Python AI/ML microservice locally)*:
  - **Python 3.11+** with `pip` / virtual environment
  - System **Tesseract OCR** (`tesseract-ocr` + `tesseract-ocr-uzb`, `tesseract-ocr-rus`, `tesseract-ocr-eng`)
  - A local quantized LLaMA GGUF model (e.g., `Llama-3.2-1B-Instruct-Q4_K_M.gguf`) pointed to via `LLAMA_MODEL_PATH`
- *(Optional — for mobile builds)*: Android Studio + Android SDK + JDK 17+ (Android), or macOS + Xcode + CocoaPods (iOS)

### 1. Clone & Install Node.js Dependencies
```bash
git clone <repository-url>
cd <repository-folder>
npm install
```

### 2. *(Optional)* Install Python AI/ML Microservice Dependencies
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r ai_service/requirements.txt
```
On Ubuntu/Debian, install Tesseract OCR and language packs:
```bash
sudo apt-get update && sudo apt-get install -y tesseract-ocr tesseract-ocr-uzb tesseract-ocr-rus tesseract-ocr-eng
```

---

## 15. Environment Configuration

Copy the template file and fill in your local values (`.env` and `data/` are gitignored so secrets and local databases are never committed):

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `JWT_SECRET` | Yes | Secret key used to sign HS256 session JWTs (`HttpOnly` cookies) |
| `JWT_EXPIRES_IN` | Optional | Session token expiry duration |
| `SUPER_ADMIN_EMAIL` | Yes | Web-only Super Admin login email (`/super-admin-login`) |
| `SUPER_ADMIN_PASSWORD` | Yes | Web-only Super Admin password |
| `SUPER_ADMIN_PHONE` | Optional | Super Admin contact phone (`+998...`) |
| `SQLITE_DB_PATH` | Optional | Custom SQLite database path (default: `data/mehrli_qollar.db`) |
| `CORS_ORIGIN` | Optional | Allowed CORS origin(s) for browser/mobile clients |
| `PUBLIC_API_URL` | Optional | Public API base URL (used for mobile/OAuth callbacks) |
| `API_PORT` / `WEB_PORT` | Optional | Custom port overrides (default unified server runs on `3000`) |
| `TELEGRAM_BOT_USERNAME` | Optional | Telegram Bot username for Telegram Web Login |
| `TELEGRAM_CLIENT_ID` | Optional | Telegram OIDC Client ID |
| `TELEGRAM_CLIENT_SECRET` | Optional | Telegram OIDC Client Secret |
| `AI_PYTHON_BIN` | Optional | Path to Python binary with `ai_service/requirements.txt` installed |
| `AI_SERVICE_PORT` | Optional | Loopback port for FastAPI AI microservice (default: `8001`) |
| `LLAMA_MODEL_PATH` | Optional | Local filesystem path to the `.gguf` LLaMA model weights |
| `SUBSCRIPTION_PRICE` | Optional | Default B2B subscription pricing configuration |
| `PAYMENT_CARD_NUMBER` | Optional | Optional card reference for manual subscription confirmation |
| `FCM_SERVER_KEY` | Optional | Firebase Cloud Messaging server key for push notifications |
| `DATABASE_URL` / `POSTGRES_*` | Optional | Optional PostgreSQL variables for legacy/external `api/` module |
| `DISABLE_HMR` | Optional | Set to `true` to disable Vite HMR WebSockets in hosted previews |

---

## 16. Running the Project

### Development Mode
Starts Express API + Vite frontend together on `http://localhost:3000` (Super Admin portal at `http://localhost:3000/super-admin-login`):
```bash
npm run dev
```

### Type Check, Production Build & Production Start
```bash
npm run lint
npm run build
npm start
```

### Capacitor Mobile Builds (Android & iOS)
```bash
# Android web bundle sync & debug APK
npm run build:apk
npm run apk:debug

# Android release APK / Play Store AAB (requires signing key.properties)
npm run apk:release
npm run aab:release

# Open native Android project in Android Studio
npm run cap:open

# iOS sync & Xcode open (macOS)
npm run build:ios
npm run cap:open:ios
```

---

## 17. API Documentation

All API endpoints are mounted under `/api` by `server.ts`, `server/yandexRoutes.ts`, and `server/aiRoutes.ts`.

### Authentication & Accounts
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register worker or employer with `+998` phone & password |
| `POST` | `/api/auth/login` | Public | Sign in and set `HttpOnly` JWT session cookie |
| `GET` | `/api/auth/me` | Auth | Fetch current authenticated profile |
| `POST` | `/api/auth/logout` | Auth | Clear session cookie |
| `POST` | `/api/auth/pin/setup` · `/verify` | Auth | Set up / verify bank-style 4-digit PIN |
| `POST` | `/api/auth/telegram/start` · `/telegram` | Public | Passwordless Telegram OIDC sign-in & phone linking |
| `POST` | `/api/auth/super-admin/login` | Public (Web) | Web-only Super Admin authentication |

### Marketplace, Orders, Brigades & Real-Time
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/tariffs` | Public | Recommended tariffs for all 6 service categories × 3 durations |
| `GET` | `/api/brigades` | Public | List active verified work brigades (15–20+ workers) |
| `GET` | `/api/map/nearby-workers` | Auth | Privacy-obfuscated (~250m) nearby worker markers |
| `POST` | `/api/orders` | Employer | Create single-worker or brigade order (enforces `note` for `other`) |
| `GET` | `/api/orders/active` · `/orders/:id` | Auth | Fetch active or specific order details |
| `POST` | `/api/orders/:id/transition` | Auth | Advance order state (`yolda`, `yetib_keldi`, `jarayonda`, `yakunlandi`, cancel) |
| `PUT` | `/api/orders/:id/location` | Worker | Ephemeral live location updates during active order |
| `POST` | `/api/orders/:id/rate` | Auth | Submit mutual 5-star review |
| `GET` | `/api/worker/offers/active` | Worker | Retrieve pending non-expiring job/brigade offers |
| `POST` | `/api/worker/offers/:offerId/accept` · `/reject` | Worker | Atomic single-winner accept (`200`/`409`) or penalty-free reject |
| `GET` | `/api/realtime/stream` | Auth | Server-Sent Events (SSE) live stream |

### KYC Verification, Safety & B2B
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/verification-requests` | Auth | Submit KYC ID photo, selfie, and certificate |
| `GET` | `/api/uploads/private/:userId/:filename` | Owner / Super Admin | Serve magic-byte validated private KYC uploads |
| `POST` | `/api/sos` | Auth | Trigger emergency SOS alert & notify trusted contacts + Ops Center |
| `GET` / `POST` / `DELETE` | `/api/trusted-contacts` | Auth | Manage personal trusted emergency contacts |
| `GET` / `POST` | `/api/organization/subscription` | Employer | View or request annual B2B organization plan |

### Super Admin Operations (`/api/admin/*`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/admin/dashboard/kpi` · `/live-map` · `/analytics` | Super Admin | Real-time KPIs, audited live map, and analytics |
| `GET` | `/api/admin/workers` | Super Admin | Filtered worker management table |
| `GET` | `/api/admin/workers/export` | Super Admin | Download filtered workers directory as Excel (`.xlsx`) |
| `GET` / `POST` | `/api/admin/orders` · `/orders/:id/assign` | Super Admin | Monitor orders and manually dispatch to workers or brigades |
| `GET` / `POST` / `PATCH` / `DELETE` | `/api/admin/brigades` | Super Admin | Full CRUD management of work brigades |
| `GET` / `PATCH` | `/api/admin/sos` · `/sos/:id` | Super Admin | Monitor and resolve SOS safety incidents |
| `GET` / `PUT` | `/api/admin/tariffs` · `/matching-settings` | Super Admin | Update tariff matrix and geo-matching weights |
| `GET` | `/api/admin/audit-logs` | Super Admin | Inspect security & exact-coordinate access audit journal |

### AI/ML Endpoints (`/api/ai/*`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/ai/status` | Super Admin | Live health & versions of all 5 Python AI/ML engines + DB metrics |
| `POST` | `/api/ai/matching/train` | Super Admin | Train real **XGBoost** worker-order match model from SQLite data |
| `POST` | `/api/ai/matching/predict` | Employer / Admin | Score & rank top candidate workers using trained **XGBoost** |
| `GET` | `/api/ai/forecast/demand` | Super Admin | Generate **Meta Prophet + PyTorch LSTM** multi-day demand forecast |
| `POST` / `GET` | `/api/ai/kyc/ocr` | Owner / Super Admin | Run **Tesseract OCR** on KYC documents and inspect persisted scan history |
| `POST` | `/api/ai/assistant/chat` | Public / Auth | Query **local LLaMA** 24/7 multilingual (`uz`/`ru`/`en`) DB-grounded assistant |
| `GET` | `/api/ai/assistant/logs` | Super Admin | View Local LLaMA usage statistics & conversation logs |
| `POST` | `/api/ai/safety/analyze` | Super Admin | Run **IsolationForest + XGBoost** SOS & behavioral risk analysis |

---

## 18. AI/ML Documentation

Mehrli Qo‘llar implements a **self-hosted, database-connected Python AI/ML microservice** (`ai_service/`) communicating with Node.js (`server/aiBridge.ts`) strictly over loopback `127.0.0.1:8001` with a per-boot random `X-AI-Internal-Token` header. All models read real records directly from SQLite (`ai_service/db_reader.py`) — zero cloud LLM substitutions or static mock forecasts:

| Capability | Mandatory Technology | Implementation Module | Function |
| --- | --- | --- | --- |
| **Smart Worker-Order Matching** | **XGBoost** (`XGBRegressor`) | `ai_service/models/xgboost_matching.py` | Extracts Haversine distance, service match, verification status, rating, completed jobs, acceptance rate, and online status from SQLite; trains & evaluates (RMSE, R²) and predicts ranked candidates. |
| **Demand Forecasting (Time-Series)** | **Meta Prophet** + **PyTorch LSTM** | `ai_service/models/prophet_lstm_forecast.py` | Trains both Prophet (trend + weekly seasonality) and a PyTorch `nn.LSTM` sequence network on historical order volume by date, service category, and district; renders combined charts in Super Admin Analytics & AI Hub. |
| **KYC Document & Certificate OCR** | **Tesseract OCR** (`pytesseract`) | `ai_service/models/tesseract_ocr.py` | Runs multi-language Tesseract (`uzb+rus+eng`) on uploaded ID/certificate images to extract full name, passport series/number, PINFL, birth/issue dates, and cross-check mismatches for Super Admin review. |
| **24/7 Multilingual AI Assistant** | **Local LLaMA** (`llama-cpp-python`) | `ai_service/models/local_llama.py` | Runs a local quantized GGUF LLaMA model (`Llama-3.2-1B-Instruct-Q4_K_M.gguf`) grounded in live SQLite tariffs, services, brigades, and safety instructions across `uz`, `ru`, and `en`. |
| **Safety & SOS Risk Analysis** | **IsolationForest** + **XGBoost** | `ai_service/models/safety_detector.py` | Analyzes real SOS incidents, cancellation patterns, disputes, and text alerts to score risk levels and flag anomalies for the Operations Center. |

---

## 19. Security Architecture

- **Authentication & Session Hardening:** Passwords hashed with `bcryptjs`; sessions stored in signed HS256 JWT `HttpOnly` cookies; passwordless Telegram OIDC verified via RS256 JWKS with single-use `auth_nonces`; optional 4-digit PIN with brute-force lockout.
- **Role-Based Access Control (RBAC) & Web-Only Admin Guard:** Strict server-side ownership checks on orders, chats, profiles, and private uploads (preventing IDOR and mass assignment); `/super-admin-login` and all `/api/admin/*` routes are enforced server-side and restricted to web browsers.
- **Location Privacy & Data Minimization (`server/privacyAndCoords.ts`):**
  - Pre-accept worker locations are shifted ~250m and stripped of PII.
  - Raw coordinates are redacted from application logs.
  - Ephemeral `live_order_locations` are auto-expired via TTL and deleted immediately when orders finish or cancel.
  - Every Super Admin view of exact coordinates is logged in `admin_audit_jurnali` (`viewed_exact_coords = 1`).
- **Upload & Export Safety:** Private KYC documents undergo magic-byte file-type verification and path-traversal protection; Excel `.xlsx` exports sanitize cell prefixes (`=`, `+`, `-`, `@`) to prevent CSV/Excel formula injection.
- **AI Service Isolation:** FastAPI AI service binds exclusively to `127.0.0.1` and rejects requests missing the per-boot internal shared token; chat and OCR endpoints enforce per-user rate limiting (`429`).

---

## 20. Testing

The repository includes automated unit, security, workflow, brigade, Excel export, AI/ML, and 5,200-worker spatial load benchmark suites executed via Node’s built-in test runner (`node:test`) and `tsx`:

```bash
# Run the full CI test suite
npx --yes tsx --test tests/*.test.ts src/lib/statsCounts.spec.ts
```

### Test Coverage Map
| Suite | What It Verifies |
| --- | --- |
| `tests/api-security-and-auth.test.ts` | Mass assignment protection, chat IDOR, private upload RBAC, path traversal, Telegram OIDC RS256 + nonce, Super Admin env login |
| `tests/phone-password-auth.test.ts` | `+998` phone/password registration, multi-device login, persistent sessions |
| `tests/matching-and-workflow.test.ts` | Pure matching scoring, trilingual status badges, end-to-end invite → work → mutual rating → live map, 4-digit PIN lockout |
| `tests/yandex-flow.test.ts` | Order state machine, ~250m privacy obfuscation, full lifecycle, concurrency lock (`200`/`409`), SOS, rate limiting, **5,200+ online worker geo-search benchmark** |
| `tests/admin-dispatch-and-users.test.ts` | Manual Super Admin order routing, full user edit/delete, non-expiring offers |
| `tests/brigade.test.ts` | Brigade pure utils, public listing, 15–20+ worker brigade ordering, leader acceptance, Super Admin CRUD & dispatch |
| `tests/other-service-note.test.ts` | Mandatory short work description validation for `serviceType === 'other'` |
| `tests/workers-excel-export.test.ts` | Formula sanitization, workbook structure, Super Admin RBAC & streamed `.xlsx` download |
| `tests/ai-ml-stack.test.ts` | AI/ML RBAC, input validation, SQLite persistence endpoints (always run in Node CI) + full 5-engine real Python E2E test (automatically runs when Python AI runtime & GGUF weights are installed, cleanly skipped on Node-only CI runners) |
| `src/lib/statsCounts.spec.ts` | Dashboard snapshot count integrity |

---

## 21. Deployment

### Standard Node.js Production Deployment
```bash
npm ci
npm run lint
npm run build
npm start
```
The production server serves both the compiled Vite SPA (`dist/`) and Express API (`/api/*`) on port `3000`.

### Container, Reverse Proxy & Process Manager Assets
The repository includes ready-to-adapt deployment configurations:
- **Docker:** `Dockerfile.web` and `docker-compose.yml`
- **Nginx:** `nginx-config.conf` (reverse proxy + SSE streaming headers)
- **PM2:** `ecosystem.config.json`
- **Automation Scripts:** `deploy.sh`, `run.sh`, and `scripts/`
- **Continuous Integration:** `.github/workflows/ci.yml` runs `npm install`, `npm run lint`, `npm run build`, and `npx --yes tsx --test tests/*.test.ts src/lib/statsCounts.spec.ts` on every push and pull request.

### Mobile Release Packaging
- Copy `key.properties.example` to `android/key.properties` with your release keystore details before running `npm run apk:release` or `npm run aab:release`.

---

## 22. Screenshots and Demonstration

<p align="center">
  <img src="play-store-assets/feature-graphic-1024x500.png" alt="Mehrli Qo‘llar Feature Graphic" width="760" />
</p>

| Map-First Home | Navigation & Services | Registration & Role Selection | Privacy & Safety Controls |
| :---: | :---: | :---: | :---: |
| <img src="play-store-assets/screenshot-1-home-1080x1920.png" alt="Home Screen" width="210" /> | <img src="play-store-assets/screenshot-2-menu-1080x1920.png" alt="Navigation Menu" width="210" /> | <img src="play-store-assets/screenshot-3-register-1080x1920.png" alt="Registration" width="210" /> | <img src="play-store-assets/screenshot-4-privacy-1080x1920.png" alt="Privacy Policy" width="210" /> |

| Tablet / Desktop Home View | Tablet / Desktop Registration View |
| :---: | :---: |
| <img src="play-store-assets/tablet-1-home-1920x1080.png" alt="Tablet Home View" width="420" /> | <img src="play-store-assets/tablet-2-register-1920x1080.png" alt="Tablet Registration View" width="420" /> |

---

## 23. Team

| Name | Role |
| --- | --- |
| **Kamolbek Omonov** | CEO & Cybersecurity Lead |
| **Abdulboriy Sharobidinov** | CTO |
| **Asilbek Panjiyev** | UI/UX Designer |
| **Durdona Ostanova** | Sales & Regional Partnerships |

*Three of the four founders are National AI Hackathon prize winners.*

---

## 24. Roadmap

- **Deepen Institutional Cooperation in Toyloq District:** Expand verified onboarding, *Ayollar daftari* coordination, brigade hiring, and digital employment reporting alongside **Toyloq District Hokimligi** and its cooperating organizations.
- **Nationwide Geographic Preset Rollout Across Uzbekistan:** Expand pre-configured district/city centroids and *mahalla* onboarding workflows across the Republic of Karakalpakstan, Tashkent city, and all 12 regions of Uzbekistan.
- **National Digital Payments:** Integrate **Click** and **Payme** for seamless cashless worker payouts and B2B subscription billing.
- **Mobile Store Publishing:** Publish and maintain the Android app on **Google Play** and expand iOS distribution.
- **B2B Sector Scaling:** Grow enterprise subscriptions across hospitality, healthcare, catering, and corporate services nationwide, followed by broader Central Asian expansion.

---

## 25. Contributing

Contributions that strengthen platform security, accessibility, localization (`uz`/`ru`/`en`), nationwide regional data presets, and test coverage are welcome:

1. Fork the repository and create a descriptive feature branch (`git checkout -b feat/your-feature`).
2. Keep changes modular, strictly typed in TypeScript, and covered by tests under `tests/`.
3. Verify locally before opening a Pull Request:
   ```bash
   npm run lint
   npm run build
   npx --yes tsx --test tests/*.test.ts src/lib/statsCounts.spec.ts
   ```
4. Never commit `.env` files, API secrets, keystore passwords, or local SQLite databases (`data/`).

---

## 26. License

No open-source license file (`LICENSE`) is currently published in this repository. All rights remain reserved by the **Mehrli Qo‘llar** project team unless and until a license file is explicitly added.

---

## 27. Contact and Project Links

- **Live Web Platform:** [https://mehrli-qo-llar.ai.studio](https://mehrli-qo-llar.ai.studio)
- **Mobile Package ID:** `uz.mexrliqollar.app` (Capacitor Android & iOS)
- **Project Inquiries & Institutional Cooperation:** Please reach out through the repository’s issue tracker or directly via the project leadership team listed in [Section 23 (Team)](#23-team).
