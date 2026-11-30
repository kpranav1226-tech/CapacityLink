# CapacityLink

**Live Demo:** [https://capacitylink-ten.vercel.app/](https://capacitylink-ten.vercel.app/)  
**Smarter Logistics for a Greener India.**

CapacityLink is a freight-capacity marketplace prototype that connects shippers who need to transport part-load goods with transporters who have unused cargo space on vehicles already travelling compatible routes—alongside reverse-load matching for return journeys, 7-language localization, and a multilingual Voice AI assistant.

> **Demo Data Disclaimer:** All transporters, vehicles, routes, bookings, tracking timelines, and QR/OTP handovers in this repository use illustrative demo data stored in your browser session. CapacityLink is a hackathon prototype and not an active commercial logistics operator.

---

## 1. Project Overview

Across regional freight corridors in India, trucks, mini-trucks, vans, and cargo-hold buses frequently travel partially loaded—or return empty after completing an outbound delivery. CapacityLink demonstrates a digital marketplace where unused space on existing trips can be discovered, matched deterministically, booked in demo mode, and tracked through pickup and delivery handover.

The proposed initial pilot corridor is **Chittoor ↔ Bengaluru**, with illustrative demo routes also spanning **Tirupati, Chennai, Hyderabad, Vijayawada, Mumbai, Pune, Delhi, and Ahmedabad**.

---

## 2. CapacityLink Concept

- **Part-Load Matching:** A shipper with 200 kg of cargo does not need to hire an entire truck; CapacityLink matches their shipment with a vehicle already heading along that corridor.
- **Reverse-Load Matching:** After an outbound delivery (e.g., `Chittoor → Bengaluru`), transporters can discover return-leg cargo (`Bengaluru → Chittoor`) instead of driving back empty.
- **Digital Booking & Handover Concept:** Includes demo booking references (`CL-BK-...`), status milestones, and a simulated QR/OTP pickup and delivery confirmation workflow.

---

## 3. Problem Statement

1. **Underutilized Capacity:** Many regional commercial vehicles operate with unused weight/volume space on scheduled trips.
2. **Empty Return Trips:** Vehicles often travel empty on the return leg after delivering outbound cargo.
3. **Fragmented Discovery for SMEs:** Small businesses, wholesalers, manufacturers, and D2C brands struggle to find reliable part-load space without full-truckload costs.

---

## 4. Features

- **Landing Page (`/`):** Hero with `"Turn Empty Cargo Space Into Opportunity."`, quick deterministic search widget, benefits, 4-step workflow, reverse-load visual, and live demo marketplace preview.
- **Find Cargo Capacity (`/find-capacity`):** Search form (pickup, destination, date, cargo type, weight, volume, special requirements) with deterministic matching, score breakdown, illustrative cost estimate, and **Book Capacity** modal.
- **List Vehicle Capacity (`/list-capacity`):** Validated transporter form to publish an outbound or return trip (vehicle type, demo ID, total & available weight/volume, restrictions, rate/kg, demo contact).
- **Post a Shipment (`/ship-a-parcel`):** Shipper form (pickup, destination, date, category, weight, volume, budget, handling notes) that saves the shipment and immediately runs compatible vehicle matching.
- **Operations Dashboard (`/dashboard`):**
  - Derived demo KPIs (active shipments, available capacity, active bookings, completed deliveries).
  - Corridor capacity chart (`recharts`).
  - **Reverse-Load Matching** explorer (e.g., outbound `Chittoor → Bengaluru` → return `Bengaluru → Chittoor`).
  - **Booking Management & Cancellation** (server-validated booking state machine; demo cancellation restores reserved vehicle capacity).
  - **Tracking Timeline (Demo)** (`Booking requested` → `Booking confirmed` → `Pickup scheduled` → `Picked up` → `In transit` → `Delivered`).
  - **QR/OTP Handover Demonstration** (server-generated 6-digit pickup/delivery OTPs with expiry & attempt limits).
- **7-Language Localization (`/settings`):** Instant client-side switching across **English, Telugu, Hindi, Tamil, Kannada, Malayalam, and Marathi** without page reload.
- **Multilingual Voice AI Assistant:** Floating voice & text assistant across all routes supporting 7 languages, Priority-1 cross-language voice switching (e.g. switching between Telugu and English mid-conversation), natural spoken-form text processing (`src/lib/voice/speech-processor.ts`), and server-side Neural TTS (`/api/tts` for Azure Speech / Google Cloud TTS) with automatic browser Web Speech fallback.
- **For Businesses (`/for-businesses`), How It Works (`/how-it-works`), Pricing (`/pricing`), About (`/about`), Profile (`/profile`), Voice Eval (`/voice-eval`):** Dedicated shareable routes and a 1,000-question multilingual voice evaluation dashboard.

---

## 5. How Matching Works

CapacityLink uses a **deterministic matching engine** (`src/lib/matching.ts`) that runs with **zero external API keys**:

1. **Hard Weight & Volume Exclusion:** Vehicles with `capacityKg < shipment.weightKg` or `volumeM3 < shipment.volumeM3` are never returned.
2. **Cargo Restriction Filtering:** Excludes vehicles whose restrictions conflict with the cargo category or handling requirements (e.g., `"No Perishables"`, `"No Fragile Glassware"`).
3. **Route & Corridor Compatibility:** Matches exact origin/destination pairs (40 pts) or nearby corridor cities such as Chittoor ↔ Tirupati and Mumbai ↔ Pune (28 pts).
4. **Schedule Compatibility:** Checks departure date proximity within a 5-day window (up to 20 pts).
5. **Capacity Utilization & Reliability:** Scores efficient space fit (up to 20 pts), transporter demo reliability (up to 15 pts), and competitive rate (up to 5 pts).

Every match includes a `0–100%` score and human-readable explanation bullets.

---

## 6. Reverse-Load Matching

In the **Operations Dashboard** (`/dashboard`) and **How It Works** (`/how-it-works`), users can enter an outbound route (e.g., `Chittoor → Bengaluru`) to automatically query `findReverseLoadOpportunities()` for:
- Return-leg vehicles travelling `Bengaluru → Chittoor`
- Return-leg shipment requests needing transport from `Bengaluru → Chittoor`

---

## 7. Technologies Used

- **Framework:** TanStack Start & TanStack Router (React 19, TypeScript)
- **Build & Server:** Vite 8 + Nitro (`node-server` for Docker, `vercel` for Vercel)
- **Styling & UI:** Tailwind CSS v4, Radix UI, Lucide Icons, Recharts
- **Validation:** Zod & HTML5/React form validation

---

## 8. Project Structure

```text
CapacityLink/
├── Dockerfile               # Multi-stage production Node/Nitro container
├── docker-compose.yml       # One-command container startup
├── .dockerignore
├── .env.example             # Optional environment variables
├── package.json
├── vite.config.ts
├── public/                  # Static assets (favicon, robots.txt)
└── src/
    ├── assets/              # Brand logo and hero imagery
    ├── components/
    │   ├── capacity-explorer.tsx
    │   ├── dashboard-view.tsx
    │   ├── inner-pages.tsx
    │   ├── list-capacity-form.tsx
    │   ├── marketplace.tsx
    │   ├── shipment-poster.tsx
    │   ├── site-shell.tsx
    │   ├── voice-assistant.tsx
    │   └── ui/
    ├── lib/
    │   ├── demo-store.tsx   # Shared React Context + localStorage demo state
    │   ├── i18n/            # 7-language localization provider & locale files
    │   ├── listings.ts      # 30 seeded Indian corridor demo vehicles & types
    │   ├── matching.ts      # Deterministic matching & reverse-load engine
    │   ├── server/          # Server-side in-memory marketplace & OTP store
    │   ├── voice/           # NLU, action router, speech processor, TTS provider
    │   └── recommend.server.ts
    └── routes/
        ├── api/             # Server routes (/api/marketplace, /api/tts)
        └── ...              # TanStack Start file-based routes
tests/                       # Regression, corpus, 1000-question CSV & E2E suites
```

---

## 9. Installation

### Prerequisites
- Node.js 20+ and npm (or Docker Desktop for containerized startup)

```sh
git clone https://github.com/kpranav1226-tech/CapacityLink.git
cd CapacityLink
npm install
```

---

## 10. Local Development

```sh
# Start development server
npm run dev

# Type-check TypeScript
npx tsc --noEmit

# Build production bundle
npm run build

# Run automated test suites
node --experimental-strip-types tests/run-regression.mjs
node --experimental-strip-types tests/run-route-corpus.mjs
node --experimental-strip-types tests/run-1000-csv.mjs
node --experimental-strip-types tests/run-marketplace-e2e.mjs
node --experimental-strip-types tests/run-multilingual-audit.mjs
```

---

## 11. Docker Setup

Start the full production application in one command (no API keys required):

```sh
docker compose up --build
```

Once running, access the application locally at:
- **Local URL:** `http://localhost:3000`

---

## 12. Environment Variables

Copy `.env.example` to `.env` if you want to customize runtime settings. **No secrets are required for demo mode.**

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | Server port for Node/Docker runtime |
| `HOST` | `0.0.0.0` | Bind host inside container |
| `NITRO_PRESET` | `node-server` | Nitro build preset (`node-server` for Docker, `vercel` for Vercel) |
| `LOVABLE_API_KEY` | *(empty)* | Optional AI gateway key; deterministic matching runs automatically without it |
| `AZURE_SPEECH_KEY` | *(empty)* | Optional Azure Neural TTS key (falls back to browser Web Speech when unset) |
| `AZURE_SPEECH_REGION` | *(empty)* | Optional Azure Speech region (e.g. `centralindia`) |
| `GOOGLE_TTS_API_KEY` | *(empty)* | Optional Google Cloud TTS API key (used if Azure is unset) |

---

## 13. Demo Mode

- All bookings, newly listed vehicle trips, posted shipments, tracking milestones, and OTP verifications persist in browser `localStorage` (`capacitylink-demo-state-v1`).
- Use **Reset Demo Data** on `/dashboard` at any time to restore the initial dataset.

---

## 14. Vercel Deployment

```sh
# Build with Nitro Vercel preset and deploy
NITRO_PRESET=vercel npm run build
npx vercel --prod
```

Or connect `https://github.com/kpranav1226-tech/CapacityLink` directly in the Vercel dashboard.

---

## 15. Known Limitations

- Persistence is local to the browser session (`localStorage`); there is no shared multi-user database backend in this hackathon prototype.
- Transporter profiles and reliability scores are demo data; real transporter verification, live GPS tracking, payments, insurance, and SMS/WhatsApp notifications are planned.
- QR/OTP verification and shipment tracking milestones are simulated in demo mode and do not integrate with live GPS telematics or SMS gateways.
- Pricing estimates (`₹/kg`) are illustrative only; no payment gateway is integrated.

---

## 16. Demo Data Disclaimer

All transporter names, vehicle registration numbers (`(Demo)`), contact numbers, route schedules, and shipment records are fictional/illustrative examples created for hackathon demonstration purposes.
