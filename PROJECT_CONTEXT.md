# Project Context: Third Space

> A calendar of live music, movies, plays, stand-up and social events within 50 miles of
> Boston, on web and mobile.
> Status: **proof of concept**, run locally for demos and job interviews.
> Long-term goal: a cleaner, calmer competitor to AllEvents.
> Last updated: 2026-12-09

This is the product and architecture brief. `CLAUDE.md` holds the working rules for coding
agents; `README.md` covers setup. Where this file and the code disagree, the code wins:
update this file.

---

## 1. Product

### 1.1 What it is
Users enter an address (or use their location), choose categories, distance, dates, time of
day and price, and see matching events on a month calendar. Tapping a day zooms into that
day: a list of events plus a map. Every event links to the page it was scraped from, so
people can get tickets and details at the source. A simple profile keeps saved events.

### 1.2 PoC scope (built)
- **Calendar landing page.** Month grid; each day shows a preview of event titles and venues
  (desktop), or category dots and a count (phones). Previous/next month and Today buttons.
- **Address field.** Placeholder text only, with rotating examples ("Try 'Harvard Square'").
  Autocomplete is limited to the service area. **Use my location** is next to it.
- **Filters**, styled after the AllEvents filter sheet but calmer:
  - *What*: Live music, Movies, Plays, Stand-up, Social.
  - *When*: Today, Tomorrow, This weekend, Next 7 days, This month, or a range picked on the calendar.
  - *Time*: Morning, Afternoon, Evening, Night.
  - *Distance*: 3, 5, 10, 25 or 50 miles (needs an address).
  - *Price*: Any, Free, Under $25, Under $50.
  - Quick chips on the toolbar: Today, This weekend, Free. Active filters show as removable chips.
- **Date range.** Selected dates are highlighted on the calendar and days outside are dimmed.
  Tapping a day inside the range still opens it.
- **Day view.** Opens from the tapped cell (shared-element zoom). Shows the event list and a map.
  Selecting an event expands its card and flies the map to it. **Back to calendar** is the
  largest control on screen; Esc also works. The date range and filters are kept on return.
- **Source link.** "Tickets & info on {domain}". Web opens a new tab; mobile opens an in-app
  browser sheet, so users come straight back.
- **My events.** A name-only demo profile with a heart toggle on every event and a saved list
  grouped by date. It survives refresh (the token is in localStorage on web). It isn't real
  authentication; see the roadmap.
- **Refresh resets** filters, dates and address, as specified. Only the profile persists.
- **Demo mode.** With no API running, both apps fall back to generated demo events at real
  venues and show a "Demo data" badge, so the UI always demos.

### 1.3 Not in the PoC
Real accounts, ticket purchase or affiliate links, push notifications, social features
("Interested", comments, friends), recommendations, venue/organizer pages, app-store builds.

### 1.4 Decisions log (from the planning Q&A)
| Topic | Decision |
|---|---|
| Name / logo | **Third Space**; magnifying-glass placeholder mark |
| Service area | 50-mile radius from downtown Boston (`docs/TOWNS_WITHIN_50_MILES.md`) |
| Venues | Seed directory of 117 from "best of" lists (`docs/VENUES.md`); scrape a subset first |
| "Social" | Trivia, meetups, markets, festivals (e.g. Brighton Bazaar), bar events, board-game nights, karaoke, bingo |
| Event fields | Title, time, venue, link + **price** and **image** when found |
| Audience | Personal demo / interviews now; public app later |
| Calendar cells | Preview list of titles + venue |
| Map | Yes: in the day view, drilling down to the selected event |
| Persistence | None for filters (refresh resets); profile/saved events persist |
| Web | **Next.js 16 + Tailwind CSS 4** |
| Mobile | **Expo (SDK 58) + Expo Router**, run on devices/simulators via Expo Go |
| Backend | **Django 6 + Django REST Framework** (the admin is used to review scraped data) |
| Hosting | Local only, $0 budget |
| Geocoding | **Photon** (OpenStreetMap data, free, supports search-as-you-type), proxied through the API |
| Font | **Nexa** (free Light/Bold for demos; buy a license before launch) |
| Theme | Dark-first, with category accent colors |
| Motion | Fly-in/fly-out like streaming-app genre pickers; nothing else from them |

---

## 2. Design system

**Principles:** simple; obvious at first glance; easy to use. One primary action per screen.
Labels live in placeholders, not above fields. Short, springy motion (150–320 ms) that
respects reduce-motion. Touch-first (no hover-only behavior).

**Reference:** the AllEvents Android app (screen recording reviewed 2026-12-09).
- *Adopted:* bottom filter sheet with a vertical tab rail (Date/Time/Distance/Price) and
  "Clear all"; date quick picks; the four time-of-day tiles; removable active-filter chips;
  rotating example text in the search placeholder; an in-app browser for event pages.
- *Rejected:* busy hero imagery and photo category tiles, multiple stacked carousels, social
  noise (reactions, comment boxes) and the low-quality category icons.

### 2.1 Colors
| Token | Hex | Use |
|---|---|---|
| prussianBlue | `#0A1128` | App background |
| deepNavy | `#001F54` | Sheets, cards, header |
| yaleBlue | `#034078` | Selected states, date-range fill |
| cerulean | `#1282A2` | Primary actions, links, focus |
| paper (white) | `#FEFCFB` | Text |

Category accents (on dark, always paired with an icon and a label):
Live music `#F6C453` · Movies `#EF6F8E` · Plays `#A78BFA` · Stand-up `#4ADE9B` · Social `#FF8C5A`.

White on cerulean is about 4.3:1, slightly under WCAG AA for small text, so cerulean is used
for buttons and large text only.

**Source of truth:** `packages/shared/src/tokens.ts`, mirrored in `apps/web/src/app/globals.css` (`@theme`).

### 2.2 Type
Nexa (Light 300/400, Bold 600–800) with fallbacks: Avenir Next, Century Gothic, then the
system sans-serif. Nexa is commercial, so the font files are git-ignored; see
`apps/web/public/fonts/README.md`. The mobile app uses the system font until Nexa is added
with `expo-font`.

### 2.3 Icons
**Google Material Symbols (Outlined)** on both platforms, so they match. Outlined by default;
the **filled** style marks "on" states (saved heart, selected tab, chosen time of day).
- The shared list of icon names and codepoints is in `packages/shared/src/icons.ts`, and the
  category → icon mapping is in `categories.ts` (music_note, movie, theater_comedy, mic, celebration).
- **Web:** the `material-symbols` npm font package, bundled locally, rendered by name.
  Component: `apps/web/src/components/icon.tsx`.
- **Mobile:** the same font from `@expo-google-fonts/material-symbols`, loaded in
  `app/_layout.tsx` before the splash screen hides, rendered by codepoint so iOS shows Material
  icons rather than Apple's SF Symbols. Component: `Icon` in `apps/mobile/src/components/ui.tsx`.
- The logo is a placeholder: the Material `search` symbol.
- **Before launch:** the web font file is about 4 MB because it holds every icon. Swap it for a
  subset with just the icons in `icons.ts` (Google Fonts can serve a subset by icon name).

---

## 3. Architecture

```
apps/web  (Next.js 16, Tailwind 4, motion, react-leaflet)  ┐
apps/mobile (Expo 58, Expo Router, Reanimated, react-native-maps) ┤── packages/shared
                                                             │   types · tokens · API client ·
                                                             │   calendar/filter logic · hooks · demo data
                         REST/JSON (camelCase) ──────────────┘
backend (Django 6 + DRF) ── SQLite (default) / Postgres (DATABASE_URL)
   └─ scrapers/ (httpx + BeautifulSoup; adapters: ticketmaster, jsonld, ical)
   └─ run_scheduler (APScheduler, every 6 h) · admin for data review
```

- **Shared package** (`@third-space/shared`) is plain TypeScript consumed from source by both
  apps. Its `types.ts` is the API contract. Filter state is one reducer (`exploreReducer`)
  used by both apps, so behavior matches across platforms.
- **Why a separate web UI and native UI** (rather than React Native Web): you chose Next.js +
  Tailwind for the web. Sharing logic, types and tokens gives most of the reuse with fewer
  compromises on either platform.
- **Local-first infrastructure:** SQLite plus an in-process scheduler means no Docker, Redis
  or Postgres to install. Upgrade path: Postgres + PostGIS (spatial radius queries), then
  Celery + Redis (distributed scraping), when it's deployed.

### 3.1 Data freshness
True real-time isn't realistic: venues don't push updates, and frequent scraping gets you
blocked. Each source is re-scraped every **6 hours** (`SCRAPE_INTERVAL_HOURS`, overridable per
source). The API reports `lastUpdated` so the UI can show freshness. Ticketmaster's quota
(5,000 calls/day) supports hourly refreshes if wanted.

### 3.2 Collecting events
Ranked by robustness:
1. **Official APIs.** Ticketmaster Discovery (one radius query covers the Live Nation and
   Ticketmaster rooms).
2. **schema.org JSON-LD.** Most venue and ticketing pages embed `Event` data for search
   engines. The generic `jsonld` adapter reads it, so most venues need only a URL, not code.
3. **iCal feeds** where venues publish them.
4. **Custom HTML parsing or Playwright,** only for venues that matter and offer none of the above.

**Pipeline:** adapter → `RawEvent` → venue match/create → categorize (rules in
`scrapers/categorize.py`) → dedupe (fingerprint = normalized title + venue + start time
rounded to 30 min) → upsert. Every run is logged as a `ScrapeRun`; skipped events list why.

**Etiquette:** a User-Agent with a contact email, robots.txt checked for every domain, at
least 3 s between requests to the same domain, 1 h page cache. Store event facts and a link
back to the source, not copied descriptions. Read each site's terms before enabling it.

**Suggested PoC sources:** Ticketmaster + The Boston Calendar (social) + 5–10 tier-1 venue sites.

---

## 4. REST API (v1)

Base: `http://localhost:8000/api/v1/`. Responses are camelCase and match `packages/shared/src/types.ts`.

| Method | Path | Notes |
|---|---|---|
| GET | `events/` | `start`, `end` (YYYY-MM-DD, ≤ 62 days), `categories`, `times`, `price` (any/free/under25/under50), `lat`, `lng`, `radius` (3/5/10/25/50), `ordering=distance` |
| GET | `events/summary/` | Same filters; per-day `total`, `byCategory`, `preview` (first 3) |
| GET | `events/{id}/` | Detail |
| GET | `categories/`, `venues/`, `meta/` | Reference data and source freshness |
| GET | `geocode/search/?q=` | Photon proxy, limited to the service area, cached 24 h |
| GET | `geocode/reverse/?lat=&lng=` | For "Use my location" |
| POST | `auth/demo/` `{name}` | Returns `{name, token}` (name-only demo profile) |
| GET | `me/saved/` | Saved events (header `Authorization: Token …`) |
| PUT/DELETE | `me/saved/{eventId}/` | Save / unsave |

Errors: `400 {code, detail}`, e.g. `outside_service_area`, `bad_category`, `range_too_long`.
Day boundaries are Boston local time; timestamps are stored in UTC.

## 5. Data model
`Venue` (slug, name, categories[], address, lat/lng + precision, website, tier, verified, external_ids) ·
`Source` (key, kind, url, venue?, default_category, config, enabled, interval) ·
`Event` (title, category, venue, starts/ends, price min/max, is_free, image, description, source, source_url, fingerprint, is_demo, is_cancelled) ·
`ScrapeRun` (status, counts, error log) · `SavedEvent` (user, event).

## 6. Repository layout
```
third-space/
├── apps/web/            Next.js app (src/components/*, src/lib/context.tsx)
├── apps/mobile/         Expo app (src/app/* routes, src/components/*)
├── packages/shared/     Shared TS: types, tokens, api, calendar, hooks, mock data, tests
├── backend/             Django project (config/, events/, scrapers/, data/)
├── docs/                VENUES.md, TOWNS_WITHIN_50_MILES.md
├── scripts/             run-python.mjs (cross-platform venv runner)
├── CLAUDE.md            Working rules for Claude Code
└── PROJECT_CONTEXT.md   This file
```

---

## 7. Roadmap to the full product

**Phase 1: make the PoC real (next)**
- Verify the tier-1 venues; set real calendar URLs on their Sources; enable and tune scrapers.
- Run `geocode_venues`. (Done: demo events are no longer seeded by `api:setup`; the DB holds
  scraped events only, and `npm run api:demo-events` seeds them on purpose.)
- Add Nexa; record a 60-second demo video for interviews.

**Phase 2: accounts and calendar**
- Real auth (email magic link + Google/Apple sign-in; e.g. django-allauth + JWT), replacing demo profiles.
- Saved events as a real calendar: export to ICS and add to Google/Apple Calendar; reminders.
- Persist the profile on mobile (expo-secure-store).

**Phase 3: monetization and growth**
- Ticket referral links: Ticketmaster's affiliate program (via Impact), plus other ticketing
  platforms with partner programs. Add a `ticket_url` / `affiliate_url` to `Event` and a
  "Find tickets" CTA, with click tracking.
- Venue and organizer pages; "featured" placements.
- Recommendations ("For you") from saved events and categories.
- Push notifications for saved events and new events at favorite venues.

**Phase 4: scale**
- Postgres + PostGIS, Celery + Redis, more sources (Eventbrite partner access, venue feeds,
  community submissions), moderation tools.
- Deploy: Vercel (web), Render/Fly/Railway (API + workers), EAS Build for the App Store and Play Store.
- Licensing: a Nexa web + app license; paid map tiles (MapTiler/Stadia/Mapbox); geocoding at scale.
- Expand beyond Boston (the service area is a setting, not hard-coded logic).

## 8. Open questions
- Which 5–10 venues matter most to you for the first real scrape?
- Should "Social" split later (e.g. Markets & festivals vs Bar nights)?
- Is a light theme ever needed, or is dark-only the brand?
- For the interview demo: real scraped data only, or real + demo data mixed?
