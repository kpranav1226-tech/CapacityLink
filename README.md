# CapacityLink Marketplace

**Smarter shared transport capacity.** CapacityLink is an illustrative logistics marketplace web application that connects shipments and parcels with unused cargo space on existing vehicle routes—helping transporters monetize empty capacity and shippers move goods faster at lower cost.

## Overview

Empty miles and underutilized cargo space are major inefficiencies in regional freight and parcel delivery. CapacityLink demonstrates how a shared-capacity marketplace can match shippers with verified vehicle routes (trucks, mini-trucks, vans, and cargo-hold buses) using interactive route filtering, an AI-assisted vehicle matcher, and a zero-API floating voice assistant.

> **Note:** The route listings and tracking examples in this repository use illustrative mock data (`src/lib/listings.ts`) for demonstration purposes.

## Features

- **Interactive Route & Capacity Marketplace:** Browse and filter available transport capacity by origin, destination, vehicle type, weight (`kg`), volume (`m³`), departure time, and rate per kg.
- **AI Vehicle Matcher:** Server-side recommendation function (`recommendVehicles` in `src/lib/recommend.functions.ts`) that scores and ranks matching routes for a given shipment's origin, destination, weight, volume, and date.
- **Floating Voice Assistant:** Zero-API browser-based voice assistant (`src/components/voice-assistant.tsx`) mounted across all pages for hands-free navigation, device-only profile/capacity notes, and illustrative tracking.
- **Multi-Page Shareable Routes:** Dedicated pages for capacity discovery, parcel shipping, business solutions, pricing, and platform overview.
- **SEO & Sitemap:** Route-level metadata (`head()` tags with Open Graph and Twitter cards) and a dynamic `/sitemap.xml` endpoint.

## Pages & Routes

| Route | File | Description |
| --- | --- | --- |
| `/` | `src/routes/index.tsx` | Landing page with hero, benefits, how it works, reverse matching, and marketplace preview |
| `/find-capacity` | `src/routes/find-capacity.tsx` | Search and filter available transport capacity across routes |
| `/ship-a-parcel` | `src/routes/ship-a-parcel.tsx` | Parcel shipping flow and shipment matching |
| `/how-it-works` | `src/routes/how-it-works.tsx` | Step-by-step overview for shippers and transporters |
| `/for-businesses` | `src/routes/for-businesses.tsx` | Fleet and business logistics solutions |
| `/pricing` | `src/routes/pricing.tsx` | Transparent pricing and rate structure |
| `/about` | `src/routes/about.tsx` | Mission and platform background |
| `/sitemap.xml` | `src/routes/sitemap[.]xml.ts` | Dynamic XML sitemap |

## Tech Stack

- **Framework:** [TanStack Start](https://tanstack.com/start) & [TanStack Router](https://tanstack.com/router) (React 19, TypeScript)
- **Build & Server:** [Vite 8](https://vite.dev/) + [Nitro](https://nitro.build/)
- **Styling & UI:** [Tailwind CSS v4](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), [Lucide Icons](https://lucide.dev/), [Recharts](https://recharts.org/)
- **Forms & Validation:** React Hook Form + Zod
- **AI Integration:** Vercel AI SDK (`ai`, `@ai-sdk/openai`)

## Project Structure

```text
CapacityLink/
├── public/                 # Static public assets
├── src/
│   ├── assets/             # Images and brand assets
│   ├── components/         # UI components (marketplace, ai-matcher, voice-assistant, site-shell, ui/)
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # Listings data, recommendation server functions, sitemap, utilities
│   ├── routes/             # TanStack Start file-based routes
│   ├── router.tsx          # Router configuration
│   ├── server.ts           # SSR server entry
│   ├── start.ts            # TanStack Start entry
│   └── styles.css          # Global Tailwind CSS styles
├── package.json
├── roadmap.md              # Feature roadmap
├── tsconfig.json
└── vite.config.ts
```

## Local Development

### Prerequisites

- Node.js 20+ (or Bun)
- npm / bun

### Setup & Run

```sh
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Build for production
npm run build

# 4. Preview the production build locally
npm run preview
```

### Other Scripts

- `npm run lint` — Run ESLint across the repository
- `npm run format` — Format files with Prettier

## Deployment (Vercel)

This project builds with Vite + Nitro and is ready to deploy on [Vercel](https://vercel.com):

```sh
npx vercel --prod
```

If using the AI matcher with an external provider key, configure `OPENAI_API_KEY` in your Vercel project environment variables.
