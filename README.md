# EXPLORE — AI-Powered Travel Planner Platform

**Tagline:** *Your AI-Powered Personal Travel Companion*

Explore is a full-stack travel discovery and AI itinerary planning platform built with React (Vite + Tailwind CSS), Node.js, Express, MongoDB/Mongoose, Open-Meteo, OpenStreetMap/Leaflet, modular hotel & places providers, and the official Google Gen AI SDK (`@google/genai`).

---

## Architecture Overview

```text
c:\exploreAI\
├── client/                     # React + Vite + Tailwind CSS + Leaflet frontend
│   ├── .env.example
│   └── src/
│       ├── api/                # Axios client + REST service wrappers
│       ├── components/         # Navbar, Footer, DestinationCard, InteractiveMap, BudgetCalculator, ChatAssistantDrawer, Skeletons
│       ├── context/            # AuthContext, ToastContext
│       ├── hooks/              # useDebounce
│       ├── pages/              # LandingPage, LoginPage, RegisterPage, DashboardPage, DestinationDetailsPage, TripPlannerPage, MyTripsPage, ProfilePage
│       └── utils/              # Constants, currency & weather formatters
└── server/                     # Node.js + Express + Mongoose REST API
    ├── .env.example
    ├── tests/                  # Node built-in test suite (node --test)
    └── src/
        ├── config/             # Environment & MongoDB connection
        ├── controllers/        # Auth, User, Destination, Hotel, Restaurant, Attraction, Weather, Trip, AI, Chat
        ├── middleware/         # JWT protect/optionalAuth, Zod validate, express-rate-limit, centralized errorHandler
        ├── models/             # User, Trip, SavedDestination, ChatHistory
        ├── routes/             # Modular /api/* routers
        ├── services/           # Gemini AI, Open-Meteo Weather, Nominatim/Wikipedia, Modular Places & Hotel providers, MemoryCache
        └── utils/              # ApiError, ApiResponse, asyncHandler, Zod schemas
```

---

## External API Provider Research & Design Decisions

1. **Hotel Recommendations (`server/src/services/hotels/hotelService.js`)**
   - **Amadeus Self-Service Portal:** Decommissioned on July 17, 2026 (Amadeus transitioned to Enterprise contracts).
   - **Modular Provider Architecture:**
     - **LiteAPI (Nuitée Connect)** (`LITEAPI_API_KEY`): Supplies real hotel metadata and live/sandbox room rates when check-in/check-out dates are supplied.
     - **Google Places API (New)** (`GOOGLE_PLACES_API_KEY`): Discovery listings (name, address, rating, review count) with Google attribution and strict non-storage/short-cache compliance. Clearly labelled as discovery-only (not confirmed booking inventory).
     - **Geoapify Places API** (`GEOAPIFY_API_KEY`): 3,000 free credits/day with Geoapify + OpenStreetMap attribution; discovery-only.
     - **OpenStreetMap Overpass API** (default zero-key live fallback): Real mapped accommodations without fabricated prices.
     - **Demo Mode (`DemoHotelProvider`)**: Used only when explicitly selected or when all live providers fail (`ENABLE_DEMO_FALLBACK=true`), clearly labelled `Demo Sample` and never mixed with live results.

2. **Destination, Attractions & Restaurants**
   - **Geocoding & Overview:** OpenStreetMap Nominatim + Wikipedia REST API.
   - **Attractions & Dining:** Modular discovery supporting Google Places API (New), Geoapify Places API, and OpenStreetMap Overpass API.
   - **Regional Food:** Verified local restaurant listings are kept strictly separate from **Gemini AI** regional dish explanations (`AI-Generated Culinary Guide`).

3. **Weather (`server/src/services/weatherService.js`)**
   - **Open-Meteo** (`api.open-meteo.com`): Real-time weather, 7-to-16-day forecasts aligned with trip dates when within horizon, and clothing/packing suggestions. Displays required `Open-Meteo (CC BY 4.0)` attribution. (Note: Open-Meteo's free tier is non-commercial; commercial deployments require an Open-Meteo commercial license.)

4. **AI Trip Planner & Travel Assistant (`server/src/services/geminiService.js`)**
   - Uses `@google/genai` (`gemini-2.5-flash` default) strictly on the backend.
   - Enforces structured JSON schemas (`responseMimeType: 'application/json'` + `responseJsonSchema`) and validates AI payloads with **Zod** before returning to the client.
   - Protects quota with `express-rate-limit` on `/api/ai` and `/api/chat`.

---

## Setup & Local Development

### Prerequisites
- **Node.js** >= 20 LTS
- **MongoDB** (local MongoDB Community Server or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/) (required for AI Trip Planner, AI Culinary Guide, and AI Assistant Chat)

### 1. Configure Backend (`server/.env`)
```bash
cd server
cp .env.example .env
```
Edit `server/.env` and set at minimum:
- `MONGO_URI` (e.g., `mongodb://127.0.0.1:27017/explore_travel` or your MongoDB Atlas URI)
- `JWT_SECRET` (a strong random string)
- `GEMINI_API_KEY` (your Google AI Studio key)
- Optional hotel/places keys: `LITEAPI_API_KEY`, `GOOGLE_PLACES_API_KEY`, `GEOAPIFY_API_KEY`

Install and run backend:
```bash
npm install
npm run dev
```

### 2. Configure Frontend (`client/.env`)
```bash
cd client
cp .env.example .env
```
Install and run frontend:
```bash
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Testing & Verification

Run backend test suite:
```bash
cd server
npm test
```

Build frontend for production:
```bash
cd client
npm run build
```

---

## REST API Endpoints

| Prefix | Purpose |
| :--- | :--- |
| `GET /api/health` | Service health & active provider status |
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` | JWT authentication |
| `GET/PUT /api/users/profile`, `GET/POST/DELETE /api/users/saved-destinations` | Traveler profile, preferences & bookmarks |
| `GET /api/destinations/search`, `GET /api/destinations/popular`, `GET /api/destinations/overview` | Destination search & overview |
| `GET /api/attractions` | Attractions & hidden gems with category filters |
| `GET /api/restaurants` | Local restaurant & street food discovery |
| `GET /api/hotels` | Modular hotel search with inventory provenance |
| `GET /api/weather` | Live Open-Meteo weather & trip forecast |
| `POST /api/ai/itinerary`, `GET /api/ai/food-guide` | Gemini structured itinerary & culinary guide |
| `POST/GET/DELETE /api/chat` | Context-aware AI assistant & MongoDB chat history |
| `GET/POST/PUT/DELETE /api/trips` | Saved trips CRUD |

---

## Deployment Notes

- **Backend (Render / Railway / Fly.io):** Deploy `server/` with `npm start`, configure all secrets (`MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `CLIENT_URL`) in platform environment variables, and set `NODE_ENV=production`.
- **Frontend (Vercel / Netlify):** Deploy `client/` with build command `npm run build`, output directory `dist`, and `VITE_API_BASE_URL=https://your-api-domain.com/api`.
- **Note on Rollup WASM override:** `client/package.json` includes an override mapping `rollup` to `@rollup/wasm-node` for compatibility on Windows environments with strict Application Control policies.
