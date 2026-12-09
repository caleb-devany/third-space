import type { Category, EventItem, VenueSummary } from "./types.ts";
import { addDays, fromISODate } from "./calendar.ts";

/**
 * Deterministic demo data so the apps work with no backend running (handy for interviews).
 * Venues are real (tier-1 rows from backend/data/venues.json) with ZIP-centroid coordinates;
 * the events themselves are invented and labelled "Demo data" in the UI.
 */

type DemoVenue = VenueSummary & { categories: Category[] };

export const DEMO_VENUES: DemoVenue[] = [
  { id: "demo-v1", name: "The Sinclair", address: "52 Church St", city: "Cambridge", lat: 42.377, lng: -71.1256, website: "https://www.sinclaircambridge.com", categories: ["live_music"] },
  { id: "demo-v2", name: "Paradise Rock Club", address: "967 Commonwealth Ave", city: "Boston", lat: 42.3471, lng: -71.1027, website: "https://www.crossroadspresents.com/pages/paradise-rock-club", categories: ["live_music"] },
  { id: "demo-v3", name: "Brighton Music Hall", address: "158 Brighton Ave", city: "Allston", lat: 42.3535, lng: -71.1329, website: "https://www.crossroadspresents.com/pages/brighton-music-hall", categories: ["live_music"] },
  { id: "demo-v4", name: "Roadrunner", address: "89 Guest St", city: "Brighton", lat: 42.3478, lng: -71.1566, website: "https://www.roadrunnerboston.com", categories: ["live_music", "social"] },
  { id: "demo-v5", name: "House of Blues Boston", address: "15 Lansdowne St", city: "Boston", lat: 42.3471, lng: -71.1027, website: "https://www.houseofblues.com/boston", categories: ["live_music"] },
  { id: "demo-v6", name: "MGM Music Hall at Fenway", address: "2 Lansdowne St", city: "Boston", lat: 42.3471, lng: -71.1027, website: "https://www.mgmmusichall.com", categories: ["live_music", "standup"] },
  { id: "demo-v7", name: "The Middle East (Upstairs / Downstairs / ZuZu)", address: "472 Massachusetts Ave", city: "Cambridge", lat: 42.3647, lng: -71.1042, website: "https://www.mideastoffers.com", categories: ["live_music"] },
  { id: "demo-v8", name: "Club Passim", address: "47 Palmer St", city: "Cambridge", lat: 42.377, lng: -71.1256, website: "https://www.passim.org", categories: ["live_music"] },
  { id: "demo-v9", name: "Laugh Boston", address: "425 Summer St", city: "Boston", lat: 42.3489, lng: -71.0465, website: "https://www.laughboston.com", categories: ["standup"] },
  { id: "demo-v10", name: "The Wilbur", address: "246 Tremont St", city: "Boston", lat: 42.3492, lng: -71.0768, website: "https://www.thewilbur.com", categories: ["standup", "live_music"] },
  { id: "demo-v11", name: "Improv Asylum", address: "216 Hanover St", city: "Boston", lat: 42.3657, lng: -71.056, website: "https://www.improvasylum.com", categories: ["standup"] },
  { id: "demo-v12", name: "The Comedy Studio", address: "1 Bow Market Way", city: "Somerville", lat: 42.3829, lng: -71.1028, website: "https://www.thecomedystudio.com", categories: ["standup"] },
  { id: "demo-v13", name: "Coolidge Corner Theatre", address: "290 Harvard St", city: "Brookline", lat: 42.3431, lng: -71.123, website: "https://coolidge.org", categories: ["movie"] },
  { id: "demo-v14", name: "Brattle Theatre", address: "40 Brattle St", city: "Cambridge", lat: 42.377, lng: -71.1256, website: "https://www.brattlefilm.org", categories: ["movie"] },
  { id: "demo-v15", name: "Somerville Theatre", address: "55 Davis Sq", city: "Somerville", lat: 42.4003, lng: -71.1221, website: "https://www.somervilletheatre.com", categories: ["movie", "live_music"] },
  { id: "demo-v16", name: "Citizens Bank Opera House", address: "539 Washington St", city: "Boston", lat: 42.3503, lng: -71.0629, website: "https://boston.broadway.com", categories: ["play"] },
  { id: "demo-v17", name: "Emerson Colonial Theatre", address: "106 Boylston St", city: "Boston", lat: 42.3492, lng: -71.0768, website: "https://www.emersoncolonialtheatre.com", categories: ["play"] },
  { id: "demo-v18", name: "Boch Center Wang Theatre", address: "270 Tremont St", city: "Boston", lat: 42.3492, lng: -71.0768, website: "https://www.bochcenter.org", categories: ["play", "live_music", "standup"] },
  { id: "demo-v19", name: "Huntington Theatre", address: "264 Huntington Ave", city: "Boston", lat: 42.3427, lng: -71.0922, website: "https://www.huntingtontheatre.org", categories: ["play"] },
  { id: "demo-v20", name: "Lyric Stage Boston", address: "140 Clarendon St", city: "Boston", lat: 42.3492, lng: -71.0768, website: "https://www.lyricstage.com", categories: ["play"] },
  { id: "demo-v21", name: "American Repertory Theater (Loeb Drama Center)", address: "64 Brattle St", city: "Cambridge", lat: 42.377, lng: -71.1256, website: "https://americanrepertorytheater.org", categories: ["play"] },
  { id: "demo-v22", name: "The Brighton Bazaar @ Brighton Elks Lodge", address: "326 Washington St", city: "Brighton", lat: 42.3478, lng: -71.1566, website: "https://www.thebostoncalendar.com/events?q=brighton+bazaar", categories: ["social"] },
  { id: "demo-v23", name: "The Charles River Speedway", address: "525 Western Ave", city: "Brighton", lat: 42.3478, lng: -71.1566, website: "https://www.charlesriverspeedway.com", categories: ["social", "live_music"] },
  { id: "demo-v24", name: "Bow Market", address: "1 Bow Market Way", city: "Somerville", lat: 42.3829, lng: -71.1028, website: "https://www.bowmarketsomerville.com", categories: ["social"] },
  { id: "demo-v25", name: "Aeronaut Brewing Co.", address: "14 Tyler St", city: "Somerville", lat: 42.3829, lng: -71.1028, website: "https://www.aeronautbrewing.com", categories: ["social", "live_music"] },
  { id: "demo-v26", name: "SoWa Open Market", address: "460 Harrison Ave", city: "Boston", lat: 42.3362, lng: -71.0729, website: "https://www.sowaboston.com", categories: ["social"] },
];

const TITLES: Record<Category, string[]> = {
  live_music: ["The Midnight Hours", "Harbor Lights (album release)", "Jazz Night: Quartet Sessions", "Indie Showcase: 4 Local Bands", "Folk in the Round", "Synthwave Sundays", "Brass & Soul Revue", "Singer-Songwriter Open Stage"],
  movie: ["70mm Classics: Lawrence of Arabia", "Midnight Cult Movie", "New Release: Opening Night", "Director Q&A Screening", "Animated Shorts Program", "Noir Double Feature", "Documentary Spotlight"],
  play: ["A Doll's House", "New Works Reading Series", "Into the Woods", "Our Town", "World Premiere: The Harbor", "Improvised Shakespeare", "Twelfth Night"],
  standup: ["Headliner Friday", "Best of Boston Stand-up", "New Talent Showcase", "Late Show: Comics' Choice", "Improv Battle", "Stand-up Open Mic"],
  social: ["Trivia Night", "Board Game Social", "Weekend Makers Bazaar", "Vintage & Vinyl Market", "Drag Bingo", "Karaoke Night", "Food Truck Friday", "Speed Friending"],
};

const IMAGES: Record<Category, string> = {
  live_music: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=640&q=70",
  movie: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=640&q=70",
  play: "https://images.unsplash.com/photo-1503095396549-807759245b35?w=640&q=70",
  standup: "https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=640&q=70",
  social: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=640&q=70",
};

/** Mulberry32: tiny seeded PRNG so a given day always yields the same events. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Boston is UTC-5 in winter, UTC-4 in summer; close enough for demo timestamps. */
function bostonOffset(date: string): string {
  const m = fromISODate(date).getMonth();
  return m >= 2 && m <= 9 ? "-04:00" : "-05:00";
}

export function demoEventsForDay(date: string): EventItem[] {
  const r = rng(hash(date));
  const weekday = fromISODate(date).getDay();
  const count = 4 + Math.floor(r() * 6) + (weekday === 5 || weekday === 6 ? 4 : 0);
  const out: EventItem[] = [];
  for (let i = 0; i < count; i++) {
    const venue = DEMO_VENUES[Math.floor(r() * DEMO_VENUES.length)];
    const category = venue.categories[Math.floor(r() * venue.categories.length)];
    const titles = TITLES[category];
    const title = titles[Math.floor(r() * titles.length)];
    const hour = category === "social" ? 11 + Math.floor(r() * 10) : 17 + Math.floor(r() * 5);
    const minute = r() < 0.5 ? "00" : "30";
    const free = category === "social" && r() < 0.6;
    const min = free ? null : 10 + Math.floor(r() * 9) * 5;
    out.push({
      id: `demo-${date}-${i}`,
      title,
      category,
      venue: { id: venue.id, name: venue.name, address: venue.address, city: venue.city, lat: venue.lat, lng: venue.lng, website: venue.website },
      startsAt: `${date}T${String(hour).padStart(2, "0")}:${minute}:00${bostonOffset(date)}`,
      endsAt: null,
      priceMin: min,
      priceMax: min == null ? null : r() < 0.5 ? min + 20 : min,
      isFree: free,
      currency: "USD",
      imageUrl: r() < 0.8 ? IMAGES[category] : null,
      shortDescription: "Demo event generated locally. Start the backend and run a scrape to see real listings.",
      sourceUrl: venue.website ?? "https://www.boston.gov",
      sourceName: venue.name,
      distanceMi: null,
    });
  }
  return out.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export function demoEventsForRange(start: string, end: string): EventItem[] {
  const out: EventItem[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(...demoEventsForDay(d));
  return out;
}
