/** The five event categories the app filters on. Keys match the backend exactly. */
export type Category = "live_music" | "movie" | "play" | "standup" | "social";

export const CATEGORIES: readonly Category[] = [
  "live_music",
  "movie",
  "play",
  "standup",
  "social",
] as const;

/** Radius steps (miles) offered in the UI. */
export type RadiusMi = 3 | 5 | 10 | 25 | 50;
export const RADIUS_OPTIONS: readonly RadiusMi[] = [3, 5, 10, 25, 50] as const;

/** Price filter. "under25" / "under50" include free events. */
export type PriceFilter = "any" | "free" | "under25" | "under50";
export const PRICE_OPTIONS: readonly { key: PriceFilter; label: string }[] = [
  { key: "any", label: "Any price" },
  { key: "free", label: "Free" },
  { key: "under25", label: "Under $25" },
  { key: "under50", label: "Under $50" },
] as const;

/** Time-of-day buckets (Boston time). */
export type TimeOfDay = "morning" | "afternoon" | "evening" | "night";
export const TIME_OPTIONS: readonly {
  key: TimeOfDay;
  label: string;
  hint: string;
  hours: [number, number];
  icon: "wb_twilight" | "light_mode" | "partly_cloudy_night" | "dark_mode";
}[] = [
  { key: "morning", label: "Morning", hint: "Before 12 PM", hours: [0, 12], icon: "wb_twilight" },
  { key: "afternoon", label: "Afternoon", hint: "12 – 5 PM", hours: [12, 17], icon: "light_mode" },
  { key: "evening", label: "Evening", hint: "5 – 9 PM", hours: [17, 21], icon: "partly_cloudy_night" },
  { key: "night", label: "Night", hint: "After 9 PM", hours: [21, 24], icon: "dark_mode" },
] as const;

/** A calendar date in America/New_York, formatted YYYY-MM-DD. */
export type ISODate = string;

export interface GeoPoint {
  lat: number;
  lng: number;
}

/** Where distances are measured from (typed address or "use my location"). */
export interface Origin extends GeoPoint {
  label: string;
}

export interface VenueSummary {
  id: number | string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  website: string | null;
}

export interface EventItem {
  id: number | string;
  title: string;
  category: Category;
  venue: VenueSummary;
  /** ISO 8601 with offset. */
  startsAt: string;
  endsAt: string | null;
  priceMin: number | null;
  priceMax: number | null;
  isFree: boolean;
  currency: string;
  imageUrl: string | null;
  shortDescription: string | null;
  /** The page the event was scraped from. Always shown so users can go to the source. */
  sourceUrl: string;
  sourceName: string;
  /** Miles from the origin, when an origin was given. */
  distanceMi: number | null;
}

export interface EventFilters {
  /** Inclusive date window to fetch (usually the visible month grid or a single day). */
  start: ISODate;
  end: ISODate;
  categories: Category[];
  origin: Origin | null;
  radiusMi: RadiusMi;
  price: PriceFilter;
  /** Empty = any time. */
  times: TimeOfDay[];
}

export interface DayPreviewItem {
  id: number | string;
  title: string;
  venueName: string;
  category: Category;
}

export interface DaySummary {
  total: number;
  byCategory: Partial<Record<Category, number>>;
  /** First few events of the day, for the calendar cell preview. */
  preview: DayPreviewItem[];
}

export interface SummaryResponse {
  days: Record<ISODate, DaySummary>;
  lastUpdated: string | null;
}

export interface EventListResponse {
  count: number;
  results: EventItem[];
  lastUpdated: string | null;
}

export interface GeocodeResult extends Origin {}

export interface DateRange {
  start: ISODate;
  end: ISODate;
}

/**
 * PoC profile: a name-only "demo profile" so saved events persist across sessions.
 * Not real authentication; see PROJECT_CONTEXT.md > Roadmap for proper accounts.
 */
export interface Profile {
  name: string;
  token: string;
}

export interface SavedEventsResponse {
  results: EventItem[];
}
