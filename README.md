# Mehrli Qo‘llar — Nationwide Uzbekistan Women’s Employment & Safe Labor Platform

[![Status](https://img.shields.io/badge/status-active-success.svg)]()
[![Build](https://img.shields.io/badge/build-passing-brightgreen.svg)]()
[![License](https://img.shields.io/badge/license-MIT-blue.svg)]()

**Mehrli Qo‘llar** is an official digital platform designed for nationwide women’s employment, safe labor marketplace coordination, and secure family/institutional service dispatch across all **14 administrative regions** of the Republic of Uzbekistan (12 regions, Republic of Karakalpakstan, and Tashkent City).

---

## 🌟 Key Features & Capabilities

1. **Nationwide Coverage (14 Regions)**:
   - Interactive Leaflet map with exact administrative boundaries of Uzbekistan and 14 regional nodes (Tashkent City/Capital, Samarkand, Fergana, Andijan, Namangan, Bukhara, Kashkadarya, Surkhandarya, Navoi, Jizzakh, Syrdarya, Khorezm, Karakalpakstan, and Tashkent Region).
   - Real-time cartography with OpenStreetMap tiles and Google Maps-style pin markers.

2. **Strict Trilingual Interface (Uzbek, Russian, English)**:
   - Complete localization across all public portal sections, navigation headers, service cards, interactive maps, and footer disclosures.
   - Dynamic language switching with persistent storage (`localStorage` & `i18next`).

3. **Secure Visitor Scenario & Authentication Gate**:
   - Unauthenticated visitors exploring the public homepage or clicking action buttons are safely routed through the authentication gate (`/auth`), ensuring a structured user journey: **Homepage -> Login / Register -> Live Workspace**.

4. **Yandex Go-Style Marketplace & Service Tiers**:
   - Real-time geosearch for 6 core service categories: Childcare (Bola parvarishi), House Cleaning (Uy tozalash), Hospitality/Hotel Care (Mehmonxona tozalash), Postpartum Care (Chilla parvarishi), Elder Care (Keksalar parvarishi), and Other Home Services (Boshqa uy xizmatlari).
   - Transparent tariff rates adhering to Uzbekistan Labor Code formula (Average Monthly Salary ÷ 25.3 workdays) and market benchmarks (150,000 – 200,000 UZS/day).

5. **Privacy & Safety First**:
   - Pre-acceptance coordinate obfuscation (~250m) to protect worker and client privacy.
   - One-tap SOS emergency alerts to trusted contacts and municipal dispatch.
   - Bank-style 4-digit PIN setup and secure session authentication.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React icons, Leaflet & React Router v7.
- **Backend**: Node.js, Express, TypeScript (`server.ts`), Node.js native `sqlite` database (`node:sqlite`).
- **AI Integration**: Google Gen AI SDK (`@google/genai`) with fallback local assistant architecture.
- **Testing**: Node.js test runner (`node:test`) with robust unit and end-to-end marketplace flow coverage.

---

## 🚀 Getting Started & Local Development

### Prerequisites
- Node.js (v18+)
- npm

### Installation & Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server (Express + Vite middleware on port 3000):
   ```bash
   npm run dev
   ```

3. Run the test suite:
   ```bash
   npx tsx --test tests/*.test.ts
   ```

4. Build for production:
   ```bash
   npm run build
   ```

---

## 👥 Multi-Account Developer Workflow (Google AI Studio & GitHub)

When collaborating across multiple Google AI Studio accounts and pushing changes to GitHub for the same repository:
1. **Branch Hygiene**: Always pull the latest changes before starting work in a new AI Studio session.
2. **Environment Configuration**: Keep local secrets in `.env` (never commit API keys).
3. **Automated Verification**: Run `npm run lint` and unit tests prior to publishing or tagging releases.

---

## 📄 License & Compliance

Built for public service and dignified employment support in Uzbekistan. All rights reserved © 2026 Mehrli Qo‘llar.
