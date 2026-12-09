# CLAUDE.md

Working rules for Claude Code in this repo. Read `PROJECT_CONTEXT.md` for the product brief,
decisions and roadmap before making product-level changes.

## What this is
Third Space is a proof of concept: a calendar of Boston-area events (live music, movies, plays,
stand-up, social) within 50 miles of downtown. It's a monorepo with npm workspaces:

- `apps/web`: Next.js 16 (App Router) + Tailwind CSS 4 + `motion` + react-leaflet (or Google
  Maps when `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set) + Material Symbols. The whole
  UI is client-only (`src/components/client-app.tsx` loads it with `ssr: false`).
- `apps/mobile`: Expo SDK 58 + Expo Router + Reanimated + react-native-maps + Material Symbols (font).
- `packages/shared`: TypeScript shared by both apps: **types (the API contract)**, design
  tokens, API client with demo fallback, calendar/filter reducer, React Query hooks, demo data.
- `backend`: Django 6 + DRF, SQLite by default. Scrapers live in `backend/scrapers/`.

## Commands (run from the repo root)
```bash
npm run dev            # API (:8000) + web (:3000) together
npm run dev:mobile     # Expo dev server (scan the QR code with Expo Go)
npm run api:setup      # migrate + load venues/sources (no demo events)
npm run api:demo-events # optional: fill the DB with generated events (only on purpose)
npm run api:scrape     # run all enabled scrapers once
npm run api:scheduler  # keep scraping every SCRAPE_INTERVAL_HOURS
npm test               # shared unit tests + Django tests
npm run typecheck      # shared + web + mobile
npm run lint           # web ESLint
```
The backend runs inside `backend/.venv`. `scripts/run-python.mjs` finds it on any OS, so the
npm scripts work without activating the venv. Direct Django commands:
`cd backend && .venv/bin/python manage.py <cmd>` (Windows: `.venv\Scripts\python`).

## Rules
- **Change the contract in one place:** when an API response shape changes, update
  `packages/shared/src/types.ts`, `backend/events/views.py` (`serialize_event` etc.), the
  demo client in `packages/shared/src/api.ts`, and the tests, all together.
- **Shared logic lives in `packages/shared`.** New filters go into `ExploreState` and
  `exploreReducer` (hooks.ts), `filtersToParams` and `applyFilters` (api.ts), and
  `parse_filters` / `query_events` (views.py). Then add UI in both apps.
- **Design tokens:** `packages/shared/src/tokens.ts` is the source of truth. Mirror any change
  in `apps/web/src/app/globals.css` (`@theme`). Dark-first; category colors always come with
  an icon and a label.
- **Icons are Google Material Symbols (Outlined) only.** Use `<Icon name="…" />` (web:
  `components/icon.tsx`, mobile: `components/ui.tsx`); `filled` marks "on" states. To add an
  icon, add its name and codepoint to `packages/shared/src/icons.ts` first (names from
  fonts.google.com/icons). Don't add other icon libraries.
- **The UI must stay calm.** Placeholder-only labels, one primary action per view, short
  spring animations (respect reduce-motion), and an obvious **Back to calendar**.
- **Refresh resets state.** Don't persist filters, dates or address. Only the demo profile
  token persists.
- **Demo mode must keep working.** Both apps fall back to `createDemoClient()` when the API is
  down. Don't break that path; it's what makes interview demos reliable.
- **Scraping etiquette is non-negotiable:** always fetch through `scrapers/http.py` (robots.txt,
  User-Agent with contact, per-domain delay, cache). Prefer official APIs and JSON-LD over
  HTML parsing. Every adapter gets a fixture-based test in `backend/events/tests/`.
- **Next.js 16 and Expo 58 are newer than most training data.** Read `apps/web/AGENTS.md` (written by `next dev` on first run)
  (Next's bundled docs are in `node_modules/next/dist/docs/`) and `apps/mobile/AGENTS.md`
  before using framework APIs you're not sure of. In the mobile app, install native packages
  at the versions in `node_modules/expo/bundledNativeModules.json`.
- Shared TS imports use explicit `.ts` extensions (so `node --test` can run them). Keep that
  style inside `packages/shared`.
- Never commit `.env`, font files (Nexa is licensed) or `backend/db.sqlite3`.

## Before saying a task is done
Run `npm test` and `npm run typecheck`, and `npm run lint` for web changes. For UI changes,
look at the page (web: `npm run dev`; mobile: Expo Go).

## Where things are
- Web screens: `apps/web/src/components/` (app, header, control-bar, calendar-view, day-view, event-card, event-map, my-events)
- Mobile screens: `apps/mobile/src/app/` (index, day/[date], my-events) + `src/components/`
- API views/urls: `backend/events/views.py`, `backend/events/urls.py`
- Scrapers: `backend/scrapers/` (adapters/, pipeline.py, categorize.py, http.py)
- Seed data: `backend/data/` (venues.json, sources.json, towns_within_50mi.json, zip_centroids.json)
- Management commands: `backend/events/management/commands/`
