import type {
  DaySummary,
  EventFilters,
  EventItem,
  EventListResponse,
  GeocodeResult,
  GeoPoint,
  ISODate,
  PriceFilter,
  Profile,
  TimeOfDay,
  SavedEventsResponse,
  SummaryResponse,
} from "./types.ts";
import { demoEventsForRange } from "./mock.ts";
import { haversineMi } from "./geo.ts";
import { TIME_OPTIONS } from "./types.ts";

/**
 * One interface, two implementations:
 *  - createHttpClient: talks to the Django REST API (backend/).
 *  - createDemoClient: generates the same shapes locally so the UI works with no backend.
 * createClient() tries HTTP first and falls back to demo data when the API is unreachable.
 */
export interface ThirdSpaceClient {
  readonly mode: "api" | "demo";
  listEvents(f: EventFilters): Promise<EventListResponse>;
  summary(f: EventFilters): Promise<SummaryResponse>;
  geocodeSearch(q: string): Promise<GeocodeResult[]>;
  reverseGeocode(p: GeoPoint): Promise<GeocodeResult | null>;
  /** Create (or reopen) a name-only demo profile. */
  signIn(name: string): Promise<Profile>;
  listSaved(token: string): Promise<SavedEventsResponse>;
  /** Saving needs the full event so the demo client can store it without a database. */
  saveEvent(token: string, event: EventItem): Promise<void>;
  unsaveEvent(token: string, eventId: EventItem["id"]): Promise<void>;
}

export function filtersToParams(f: EventFilters): URLSearchParams {
  const p = new URLSearchParams({ start: f.start, end: f.end });
  if (f.categories.length) p.set("categories", f.categories.join(","));
  if (f.price && f.price !== "any") p.set("price", f.price);
  if (f.times?.length) p.set("times", f.times.join(","));
  if (f.origin) {
    p.set("lat", f.origin.lat.toFixed(5));
    p.set("lng", f.origin.lng.toFixed(5));
    p.set("radius", String(f.radiusMi));
  }
  return p;
}

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function createHttpClient(baseUrl: string): ThirdSpaceClient {
  const root = baseUrl.replace(/\/$/, "");
  async function call<T>(
    method: string,
    path: string,
    opts: { params?: URLSearchParams; token?: string; body?: unknown } = {},
  ): Promise<T> {
    const url = `${root}${path}${opts.params ? `?${opts.params}` : ""}`;
    const headers: Record<string, string> = { Accept: "application/json" };
    if (opts.token) headers.Authorization = `Token ${opts.token}`;
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    const res = await fetch(url, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new ApiError(res.status, err.code ?? "http_error", err.detail ?? `API ${res.status} for ${path}`);
    }
    return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
  }
  return {
    mode: "api",
    listEvents: (f) => call("GET", "/api/v1/events/", { params: filtersToParams(f) }),
    summary: (f) => call("GET", "/api/v1/events/summary/", { params: filtersToParams(f) }),
    geocodeSearch: (q) => call("GET", "/api/v1/geocode/search/", { params: new URLSearchParams({ q }) }),
    reverseGeocode: (pt) =>
      call("GET", "/api/v1/geocode/reverse/", {
        params: new URLSearchParams({ lat: String(pt.lat), lng: String(pt.lng) }),
      }),
    signIn: (name) => call("POST", "/api/v1/auth/demo/", { body: { name } }),
    listSaved: (token) => call("GET", "/api/v1/me/saved/", { token }),
    saveEvent: (token, e) => call("PUT", `/api/v1/me/saved/${e.id}/`, { token }),
    unsaveEvent: (token, id) => call("DELETE", `/api/v1/me/saved/${id}/`, { token }),
  };
}

export function matchesPrice(e: Pick<EventItem, "isFree" | "priceMin">, price: PriceFilter | undefined): boolean {
  switch (price ?? "any") {
    case "any":
      return true;
    case "free":
      return e.isFree;
    case "under25":
      return e.isFree || (e.priceMin != null && e.priceMin <= 25);
    case "under50":
      return e.isFree || (e.priceMin != null && e.priceMin <= 50);
  }
}

/** Hour of the event in Boston, from its ISO timestamp (which carries the Boston offset). */
function bostonHour(iso: string): number {
  return Number(
    new Date(iso).toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/New_York" }),
  ) % 24;
}

export function matchesTimes(e: Pick<EventItem, "startsAt">, times: TimeOfDay[] | undefined): boolean {
  if (!times?.length) return true;
  const h = bostonHour(e.startsAt);
  return TIME_OPTIONS.some((o) => times.includes(o.key) && h >= o.hours[0] && h < o.hours[1]);
}

function applyFilters(events: EventItem[], f: EventFilters): EventItem[] {
  return events
    .filter((e) => f.categories.length === 0 || f.categories.includes(e.category))
    .filter((e) => matchesTimes(e, f.times))
    .filter((e) => matchesPrice(e, f.price))
    .map((e) => (f.origin ? { ...e, distanceMi: haversineMi(f.origin, e.venue) } : e))
    .filter((e) => !f.origin || (e.distanceMi ?? 0) <= f.radiusMi);
}

export function summarize(events: EventItem[], previewSize = 3): Record<ISODate, DaySummary> {
  const days: Record<ISODate, DaySummary> = {};
  for (const e of events) {
    const day = e.startsAt.slice(0, 10);
    const s = (days[day] ??= { total: 0, byCategory: {}, preview: [] });
    s.total += 1;
    s.byCategory[e.category] = (s.byCategory[e.category] ?? 0) + 1;
    if (s.preview.length < previewSize) {
      s.preview.push({ id: e.id, title: e.title, venueName: e.venue.name, category: e.category });
    }
  }
  return days;
}

const DEMO_PLACES: GeocodeResult[] = [
  { label: "Downtown Boston, MA", lat: 42.3601, lng: -71.0589 },
  { label: "Harvard Square, Cambridge, MA", lat: 42.3736, lng: -71.119 },
  { label: "Davis Square, Somerville, MA", lat: 42.3967, lng: -71.1226 },
  { label: "Brighton Center, Boston, MA", lat: 42.3489, lng: -71.1526 },
  { label: "Coolidge Corner, Brookline, MA", lat: 42.342, lng: -71.1213 },
  { label: "Jamaica Plain, Boston, MA", lat: 42.3097, lng: -71.1151 },
  { label: "Seaport, Boston, MA", lat: 42.3519, lng: -71.044 },
  { label: "Salem, MA", lat: 42.5195, lng: -70.8967 },
  { label: "Worcester, MA", lat: 42.2626, lng: -71.8023 },
];

/** In demo mode saved events live in memory (and localStorage on web, when available). */
const DEMO_SAVED_KEY = "third-space:demo-saved";
function loadDemoSaved(): Record<string, EventItem[]> {
  try {
    const raw = globalThis.localStorage?.getItem(DEMO_SAVED_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
const demoSaved: Record<string, EventItem[]> = loadDemoSaved();
function persistDemoSaved() {
  try {
    globalThis.localStorage?.setItem(DEMO_SAVED_KEY, JSON.stringify(demoSaved));
  } catch {
    /* storage unavailable (private mode, native): keep in memory only */
  }
}

export function createDemoClient(): ThirdSpaceClient {
  return {
    mode: "demo",
    async listEvents(f) {
      const results = applyFilters(demoEventsForRange(f.start, f.end), f);
      return { count: results.length, results, lastUpdated: null };
    },
    async summary(f) {
      return { days: summarize(applyFilters(demoEventsForRange(f.start, f.end), f)), lastUpdated: null };
    },
    async geocodeSearch(q) {
      const needle = q.trim().toLowerCase();
      if (needle.length < 2) return [];
      return DEMO_PLACES.filter((p) => p.label.toLowerCase().includes(needle));
    },
    async reverseGeocode(p) {
      return { label: "Your location", ...p };
    },
    async signIn(name) {
      const token = `demo:${name.trim().toLowerCase()}`;
      demoSaved[token] ??= [];
      return { name: name.trim(), token };
    },
    async listSaved(token) {
      const list = [...(demoSaved[token] ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      return { results: list };
    },
    async saveEvent(token, e) {
      const list = (demoSaved[token] ??= []);
      if (!list.some((x) => x.id === e.id)) list.push({ ...e, distanceMi: null });
      persistDemoSaved();
    },
    async unsaveEvent(token, id) {
      demoSaved[token] = (demoSaved[token] ?? []).filter((x) => x.id !== id);
      persistDemoSaved();
    },
  };
}

/**
 * Prefer the real API; if it can't be reached, switch to demo data for the rest of the
 * session and report it through onModeChange so the UI can show a "Demo data" badge.
 */
export function createClient(opts: {
  baseUrl?: string | null;
  onModeChange?: (mode: "api" | "demo") => void;
}): ThirdSpaceClient {
  const demo = createDemoClient();
  if (!opts.baseUrl) {
    opts.onModeChange?.("demo");
    return demo;
  }
  const http = createHttpClient(opts.baseUrl);
  let useDemo = false;
  const wrap =
    <A extends unknown[], R>(fn: (c: ThirdSpaceClient) => (...a: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      if (useDemo) return fn(demo)(...args);
      try {
        const r = await fn(http)(...args);
        opts.onModeChange?.("api");
        return r;
      } catch (err) {
        if (err instanceof TypeError) {
          // Network error (API not running): fall back for the rest of the session.
          useDemo = true;
          opts.onModeChange?.("demo");
          return fn(demo)(...args);
        }
        throw err;
      }
    };
  return {
    get mode() {
      return useDemo ? "demo" : "api";
    },
    listEvents: wrap((c) => c.listEvents),
    summary: wrap((c) => c.summary),
    geocodeSearch: wrap((c) => c.geocodeSearch),
    reverseGeocode: wrap((c) => c.reverseGeocode),
    signIn: wrap((c) => c.signIn),
    listSaved: wrap((c) => c.listSaved),
    saveEvent: wrap((c) => c.saveEvent),
    unsaveEvent: wrap((c) => c.unsaveEvent),
  };
}
