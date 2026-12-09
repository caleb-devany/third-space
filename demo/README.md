# Third Space: demo screenshots and live data

Screenshots and a sample of the live event data, captured December 9, 2026.

## Live scraped data (web app)

The web app connected to the API, showing real events. The "Live data" badge in the header
means the app is reading the API, not its built-in demo data.

| Desktop calendar |
|---|
| <img src="screenshots/web-1-calendar-live.png" width="860" alt="December 2026 calendar with real events from Brattle Theatre, Laugh Boston and The Boston Calendar"> |

| Phone-width calendar | Phone-width day view (Fri, Dec 11) |
|---|---|
| <img src="screenshots/web-phone-1-calendar-live.png" width="300" alt="Month calendar with category dots and event counts per day"> | <img src="screenshots/web-phone-2-day-live.png" width="300" alt="Six real events on December 11: films at Brattle Theatre, Jeff Dye at Laugh Boston, Under the Covers at Club Passim"> |

## Mobile app (Expo Go on Android)

<sub>These were taken before the database was switched to live data, so most events shown are
generated demo events (for example "Karaoke Night" and "70mm Classics"). The 4th screenshot
also includes real events, such as "Under the Covers" at Club Passim. The gear button is Expo
Go's developer menu, not part of the app.</sub>

| Calendar | Day view | My events | Weekend range |
|---|---|---|---|
| <img src="screenshots/mobile-1-calendar.jpg" width="200" alt="Month calendar with category dots and event counts per day"> | <img src="screenshots/mobile-2-day-view.jpg" width="200" alt="Event list for Wednesday, December 9"> | <img src="screenshots/mobile-3-my-events.jpg" width="200" alt="Saved events grouped by date"> | <img src="screenshots/mobile-4-weekend-range.jpg" width="200" alt="Calendar with Dec 11 to Dec 13 selected and a Coming up preview"> |

## Where the live data comes from

190 upcoming events from five sources, collected by the scrapers in `backend/scrapers/`.
None of these sources needs an API key.

| Category | Source | How it's read |
|---|---|---|
| Movies | Brattle Theatre | schema.org JSON-LD on its "Coming Soon" page |
| Stand-up | Laugh Boston | schema.org JSON-LD on its calendar page |
| Live music | Club Passim | JSON-LD on each show's page |
| Plays | SpeakEasy Stage | iCal feed |
| Social | The Boston Calendar | schema.org microdata on its listings and event pages |

[`live-events-sample.json`](live-events-sample.json) shows eight of these events exactly as the
API returns them (`GET /api/v1/events/`).
