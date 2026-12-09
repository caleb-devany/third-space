# Third Space

Live music, movies, plays, stand-up and social events within 50 miles of Boston, on one
calendar. Next.js web app, Expo (React Native) mobile app and a Django API with event scrapers.

> Proof of concept for local demos. Product brief: [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md) ·
> Agent rules: [`CLAUDE.md`](CLAUDE.md) · Venues: [`docs/VENUES.md`](docs/VENUES.md) ·
> Service area: [`docs/TOWNS_WITHIN_50_MILES.md`](docs/TOWNS_WITHIN_50_MILES.md)

## Screenshots

Real events scraped from Boston venues, December 9, 2026. More screenshots, including the
mobile app, are in [`demo/`](demo/).

<img src="demo/screenshots/web-1-calendar-live.png" width="720" alt="December 2026 calendar with real events from Brattle Theatre, Laugh Boston and The Boston Calendar">

| Phone-width calendar | Day view (Fri, Dec 11) | Mobile app (Expo Go) |
|---|---|---|
| <img src="demo/screenshots/web-phone-1-calendar-live.png" width="220" alt="Month calendar with category dots and event counts"> | <img src="demo/screenshots/web-phone-2-day-live.png" width="220" alt="Six real events on December 11"> | <img src="demo/screenshots/mobile-2-day-view.jpg" width="220" alt="Mobile day view (demo data)"> |

<sub>The mobile screenshot shows generated demo data; the others show live data.</sub>

**Examples of live data** (one or two per category, from the API):

| Category | Event | Venue | When | Price |
|---|---|---|---|---|
| Live music | Under the Covers | Club Passim, Cambridge | Fri Dec 11, 7:00 PM | |
| Movies | Diner | Brattle Theatre, Cambridge | Fri Dec 11, 3:30 PM | $13.50 |
| Movies | Uncut Gems | Brattle Theatre, Cambridge | Fri Dec 11, 9:30 PM | $13.50–$15.50 |
| Plays | SuperSize: Little Bear Ridge Road Script Discussion | Calderwood Pavilion (SpeakEasy Stage), Boston | Tue Dec 15, 6:30 PM | |
| Stand-up | Peter Liu | Laugh Boston, Boston | Thu Dec 10, 7:00 PM | $33 |
| Stand-up | Jeff Dye | Laugh Boston, Boston | Fri Dec 11, 9:30 PM | $35 |
| Social | #ShopAAPI 2026 Holiday Night Market | 75 Arlington St. Atrium, Boston | Wed Dec 9, 5:00 PM | |
| Social | Wednesday Night Wine Flights | Tilde Cafe & Wine Bar, Cambridge | Wed Dec 9, 5:00 PM | |

The same events in raw API format: [`demo/live-events-sample.json`](demo/live-events-sample.json).

## 1. Install these (once)

| Tool | Why | Get it |
|---|---|---|
| **Node.js LTS** (22 or newer) | Web + mobile tooling (npm included) | nodejs.org |
| **Python 3.12+** | Django API and scrapers | python.org (Windows: tick "Add to PATH") |
| **Git** | Version control | git-scm.com |
| **VS Code** + **Claude Code** extension | Editor + agent | code.visualstudio.com, then Extensions → "Claude Code" |
| **Expo Go** on your phone | Run the mobile app on a real device | App Store / Google Play |
| *Optional:* Xcode (Mac) or Android Studio | iOS Simulator / Android emulator instead of a phone | |

No Docker, Postgres or Redis is needed: the PoC uses SQLite and an in-process scheduler.

## 2. First-time setup

```bash
# from the project folder
npm install                                   # all JS workspaces

cd backend
python3 -m venv .venv                         # Windows: py -m venv .venv
.venv/bin/pip install -r requirements.txt     # Windows: .venv\Scripts\pip install -r requirements.txt
cd ..

cp .env.example .env                          # Windows: copy .env.example .env
npm run api:setup                             # database + 117 venues + sources
npm run api:scrape                            # load real events from the enabled sources
```

The database holds only scraped events. To fill it with generated events instead (e.g. for
offline UI work), run `npm run api:demo-events`; remove them again with
`cd backend && .venv/bin/python manage.py seed_demo_events --clear`.

Optional but recommended:
- Get a free **Ticketmaster API key** at developer.ticketmaster.com, put it in `.env` as
  `TICKETMASTER_API_KEY`, then run `npm run api:scrape` again for hundreds more concerts and shows.
- Set `SCRAPER_CONTACT` in `.env` to your email (it goes in the scraper's User-Agent).
- For **Google Maps** on the web map, put a Maps JavaScript API key in `.env` as
  `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` and restart `npm run dev`. Without it the web map uses
  Leaflet with CARTO's dark tiles. (Mobile uses the platform map: Google on Android, Apple on iOS.)
- Create an admin login to review scraped data: `cd backend && .venv/bin/python manage.py createsuperuser`.

## 3. Run it

```bash
npm run dev          # API on :8000 + web on :3000 → open http://localhost:3000
```
- Admin (review venues, sources, scraped events): http://localhost:8000/admin
- API, browsable: http://localhost:8000/api/v1/events/

**Mobile:**
1. Create `apps/mobile/.env` with your computer's local IP address:
   `EXPO_PUBLIC_API_URL=http://192.168.x.x:8000` (find it with `ipconfig` on Windows or
   `ipconfig getifaddr en0` on Mac).
2. `npm run dev:mobile`, then scan the QR code with Expo Go (phone and computer on the same Wi-Fi).
   Press `i` / `a` in the terminal for the iOS simulator or Android emulator.

**No backend?** Both apps fall back to built-in demo data and show a "Demo data" badge, so the
UI always works for a quick demo.

## 4. Getting real events in

1. `npm run api:scrape` runs every *enabled* source once. Enabled at first: Ticketmaster (needs
   its key), The Boston Calendar, Brattle Theatre, Laugh Boston, Club Passim and SpeakEasy Stage,
   so every category has live events.
2. In the admin → **Sources**, each tier-1 venue already has a disabled entry. Open the venue's
   website, find its events/calendar page, paste that URL into the Source, tick **enabled**,
   then use the action **"Scrape selected sources now"**. The generic JSON-LD adapter handles
   most venue sites with no code.
3. Check **Scrape runs** for errors and skipped events, and **Events** to fix categories.
4. `npm run api:scheduler` (in its own terminal) keeps things fresh every 6 hours.
5. Optional: `.venv/bin/python manage.py geocode_venues` swaps approximate ZIP-code coordinates
   for exact addresses (about 2 minutes; run it once, not on a schedule).

## 5. Fonts
Nexa is a commercial font and isn't included. For demos, add the free Light and Bold weights;
see [`apps/web/public/fonts/README.md`](apps/web/public/fonts/README.md). Without them the
app uses a close fallback.

## 6. Tests and checks
```bash
npm test          # shared logic (node:test) + Django tests
npm run typecheck # shared, web, mobile
npm run lint      # web
```

## 7. Working on it with Claude Code
Open this folder in VS Code and start Claude Code: it reads `CLAUDE.md` automatically, which
points it to `PROJECT_CONTEXT.md`, the commands and the house rules. Good first prompts:
- "Read CLAUDE.md and PROJECT_CONTEXT.md, run the tests, then summarize the architecture."
- "Find the events page for the Brattle Theatre, set it on its Source and get the JSON-LD scraper working."
- "Add an 'Add to calendar (.ics)' button on saved events, in web and mobile."

Tip: run `git init && git add . && git commit -m "Scaffold"` first, so every change Claude makes is easy to review or undo.
