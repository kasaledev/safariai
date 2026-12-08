# SafariAI — Software Development Plan

## 1. Project Overview
- **Project Name:** SafariAI
- **Folder:** `Eng Kasale/Projects/safariai`
- **Status:** In Development
- **Owner:** Eng Kasale
- **Created:** Planning phase

## 2. Vision & Goal
**Goal:** Build an offline-first application that helps users discover and book safaris / tourism experiences in Tanzania, and sends booking confirmations and updates via SMS using the Africa's Talking SMS API (free tier for testing).

**Core Value Proposition:** Tourists and travelers can browse Tanzanian safari packages, make bookings, and receive SMS confirmations — even with limited or no internet connectivity (offline-first), with SMS as the reliable communication fallback.

## 3. Requirements

### Functional Requirements (FR)
- **FR-01:** Browse safari packages (Serengeti, Ngorongoro, Kilimanjaro, Zanzibar, Tarangire, Lake Manyara, etc.)
- **FR-02:** View package details (itinerary, price, duration, inclusions)
- **FR-03:** Book a safari (name, phone, dates, participants)
- **FR-04:** Send SMS confirmation to user via Africa's Talking API on booking
- **FR-05:** Send SMS reminders / status updates
- **FR-06:** Work offline (cached content, queued actions sync when online)
- **FR-07:** Admin/agent view to manage bookings (basic)
- **FR-08:** Clear onboarding explaining service & goal

### Non-Functional Requirements (NFR)
- **NFR-01:** Offline-first (PWA with service worker + IndexedDB)
- **NFR-02:** Mobile-responsive (primary usage on phones)
- **NFR-03:** Low bandwidth friendly (compressed assets, lazy loading)
- **NFR-04:** Secure handling of API credentials (server-side proxy, never expose keys in client)
- **NFR-05:** Accessible (WCAG AA basics)

### Constraints
- Africa's Talking free tier (sandbox) for SMS testing
- Tanzania-focused tourism content
- Single developer (Eng Kasale)

## 4. Tech Stack
| Layer        | Choice | Notes |
|--------------|--------|-------|
| Frontend     | HTML/CSS/JS (PWA) | Offline-first, no build step needed initially |
| Backend      | Python (Flask) | SMS proxy to Africa's Talking, booking API |
| Database     | SQLite (offline) + IndexedDB (client) | Lightweight, file-based |
| SMS Gateway  | Africa's Talking (sandbox) | Free tier for testing |
| Hosting/Infra| Local dev → deploy later | |
| PWA          | Service Worker + Manifest | Offline caching |

## 5. Architecture
```
[Browser/PWA (offline)]  <--sync-->  [Flask API]  <--->  [Africa's Talking SMS]
        |                                  |
   IndexedDB (local)                  SQLite (bookings)
```
- Client caches safari data & bookings in IndexedDB
- Service worker caches static assets for offline use
- Flask backend proxies SMS requests (keeps API key secret)
- Bookings queued offline, synced when online

## 6. Repository Structure
```
safariai/
├── PLAN.md
├── README.md
├── frontend/
│   ├── index.html
│   ├── manifest.json
│   ├── service-worker.js
│   ├── css/styles.css
│   ├── js/app.js
│   └── data/safaris.json
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   ├── config.py
│   └── sms.py
├── database/
│   └── schema.sql
└── docs/
```

## 7. Phases
- **Phase 0 (Done):** Requirements captured
- **Phase 1 (Current):** Architecture & scaffolding
- **Phase 2:** Core development (listings, booking, SMS)
- **Phase 3:** Offline support (PWA, IndexedDB, sync)
- **Phase 4:** QA & testing
- **Phase 5:** Deployment

## 8. Next Steps
1. Scaffold project structure
2. Build frontend (safari listings, booking form, onboarding)
3. Build Flask backend with Africa's Talking SMS integration
4. Add PWA offline support
5. Test end-to-end including SMS delivery