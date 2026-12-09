import { useEffect, useMemo, useReducer, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ThirdSpaceClient } from "./api.ts";
import type { Category, DateRange, EventFilters, EventItem, ISODate, Origin, PriceFilter, Profile, RadiusMi, TimeOfDay } from "./types.ts";
import { gridBounds, intersectRange, normalizeRange, presetRange, todayISO, fromISODate, type DatePreset } from "./calendar.ts";

/* ------------------------------------------------------------------ */
/* Filter state. Plain React state on purpose: the product spec says   */
/* a refresh resets everything, so nothing is persisted.               */
/* ------------------------------------------------------------------ */

export interface ExploreState {
  year: number;
  month: number; // 0-11
  categories: Category[]; // empty = all
  origin: Origin | null;
  radiusMi: RadiusMi;
  price: PriceFilter;
  times: TimeOfDay[];
  range: DateRange | null;
  /** Which quick pick set the range, if any (for highlighting the chip). */
  rangePreset: DatePreset | null;
  /** First tap of a range selection, waiting for the second. */
  rangeAnchor: ISODate | null;
  rangeMode: boolean;
  selectedDay: ISODate | null;
  selectedEventId: string | number | null;
}

export type ExploreAction =
  | { type: "shiftMonth"; delta: number }
  | { type: "goToToday" }
  | { type: "toggleCategory"; category: Category }
  | { type: "clearCategories" }
  | { type: "setOrigin"; origin: Origin | null }
  | { type: "setRadius"; radiusMi: RadiusMi }
  | { type: "setPrice"; price: PriceFilter }
  | { type: "toggleTime"; time: TimeOfDay }
  | { type: "applyPreset"; preset: DatePreset }
  | { type: "clearFilters" }
  | { type: "toggleRangeMode" }
  | { type: "clearRange" }
  | { type: "tapDay"; day: ISODate }
  | { type: "openDay"; day: ISODate }
  | { type: "closeDay" }
  | { type: "selectEvent"; id: string | number | null };

export function initialExploreState(): ExploreState {
  const t = fromISODate(todayISO());
  return {
    year: t.getFullYear(),
    month: t.getMonth(),
    categories: [],
    origin: null,
    radiusMi: 10,
    price: "any",
    times: [],
    range: null,
    rangePreset: null,
    rangeAnchor: null,
    rangeMode: false,
    selectedDay: null,
    selectedEventId: null,
  };
}

export function exploreReducer(s: ExploreState, a: ExploreAction): ExploreState {
  switch (a.type) {
    case "shiftMonth": {
      const d = new Date(s.year, s.month + a.delta, 1);
      return { ...s, year: d.getFullYear(), month: d.getMonth() };
    }
    case "goToToday": {
      const t = new Date();
      return { ...s, year: t.getFullYear(), month: t.getMonth() };
    }
    case "toggleCategory": {
      const has = s.categories.includes(a.category);
      return { ...s, categories: has ? s.categories.filter((c) => c !== a.category) : [...s.categories, a.category] };
    }
    case "clearCategories":
      return { ...s, categories: [] };
    case "setOrigin":
      return { ...s, origin: a.origin };
    case "setRadius":
      return { ...s, radiusMi: a.radiusMi };
    case "setPrice":
      return { ...s, price: a.price };
    case "toggleTime": {
      const has = s.times.includes(a.time);
      return { ...s, times: has ? s.times.filter((t) => t !== a.time) : [...s.times, a.time] };
    }
    case "applyPreset": {
      if (s.rangePreset === a.preset) return { ...s, range: null, rangePreset: null };
      const range = presetRange(a.preset);
      const d = fromISODate(range.start);
      // Jump the calendar to the month the range starts in.
      return { ...s, range, rangePreset: a.preset, rangeMode: false, rangeAnchor: null, year: d.getFullYear(), month: d.getMonth() };
    }
    case "clearFilters":
      return { ...s, categories: [], price: "any", times: [], range: null, rangePreset: null, rangeMode: false, rangeAnchor: null };
    case "toggleRangeMode":
      return { ...s, rangeMode: !s.rangeMode, rangeAnchor: null };
    case "clearRange":
      return { ...s, range: null, rangePreset: null, rangeAnchor: null, rangeMode: false };
    case "tapDay": {
      // In range mode, taps pick the start then the end. Otherwise a tap opens the day.
      if (!s.rangeMode) return { ...s, selectedDay: a.day, selectedEventId: null };
      if (!s.rangeAnchor) return { ...s, rangeAnchor: a.day, range: { start: a.day, end: a.day }, rangePreset: null };
      return { ...s, range: normalizeRange(s.rangeAnchor, a.day), rangeAnchor: null, rangeMode: false };
    }
    case "openDay":
      return { ...s, selectedDay: a.day, selectedEventId: null };
    case "closeDay":
      // Range, filters and month are intentionally kept so users land back where they were.
      return { ...s, selectedDay: null, selectedEventId: null };
    case "selectEvent":
      return { ...s, selectedEventId: a.id };
  }
}

export function useExploreState() {
  return useReducer(exploreReducer, undefined, initialExploreState);
}

/** Filters for the visible month grid, clipped to the selected date range. */
export function monthFilters(s: ExploreState): EventFilters | null {
  const window = intersectRange(gridBounds(s.year, s.month), s.range);
  if (!window) return null;
  return { ...window, categories: s.categories, origin: s.origin, radiusMi: s.radiusMi, price: s.price, times: s.times };
}

export function dayFilters(s: ExploreState, day: ISODate): EventFilters {
  return { start: day, end: day, categories: s.categories, origin: s.origin, radiusMi: s.radiusMi, price: s.price, times: s.times };
}

/* ------------------------------------------------------------------ */
/* Data hooks                                                          */
/* ------------------------------------------------------------------ */

const STALE_MS = 5 * 60 * 1000; // data only changes when scrapers run (every few hours)

export function useMonthSummary(client: ThirdSpaceClient, s: ExploreState) {
  const f = monthFilters(s);
  return useQuery({
    queryKey: ["summary", client.mode, f],
    queryFn: () => client.summary(f!),
    enabled: !!f,
    staleTime: STALE_MS,
    placeholderData: keepPreviousData,
  });
}

export function useDayEvents(client: ThirdSpaceClient, s: ExploreState, day: ISODate | null) {
  const f = day ? dayFilters(s, day) : null;
  const q = useQuery({
    queryKey: ["events", client.mode, f],
    queryFn: () => client.listEvents(f!),
    enabled: !!f,
    staleTime: STALE_MS,
  });
  const sorted = useMemo(() => q.data?.results ?? [], [q.data]);
  return { ...q, events: sorted };
}

export function useDebounced<T>(value: T, ms = 250): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function useGeocodeSearch(client: ThirdSpaceClient, text: string) {
  const q = useDebounced(text.trim(), 300);
  return useQuery({
    queryKey: ["geocode", client.mode, q],
    queryFn: () => client.geocodeSearch(q),
    enabled: q.length >= 3,
    staleTime: Infinity,
  });
}

/* ------------------------------------------------------------------ */
/* Saved events ("My events")                                          */
/* ------------------------------------------------------------------ */

export function useSavedEvents(client: ThirdSpaceClient, profile: Profile | null) {
  const qc = useQueryClient();
  const key = ["saved", client.mode, profile?.token ?? null];
  const query = useQuery({
    queryKey: key,
    queryFn: () => client.listSaved(profile!.token),
    enabled: !!profile,
  });
  const saved = query.data?.results ?? [];
  const savedIds = useMemo(() => new Set(saved.map((e) => String(e.id))), [saved]);

  const toggle = useMutation({
    mutationFn: async (event: EventItem) => {
      if (!profile) throw new Error("Sign in to save events");
      if (savedIds.has(String(event.id))) await client.unsaveEvent(profile.token, event.id);
      else await client.saveEvent(profile.token, event);
    },
    // Optimistic update so the heart fills instantly.
    onMutate: async (event) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<{ results: EventItem[] }>(key);
      const list = prev?.results ?? [];
      const next = list.some((e) => String(e.id) === String(event.id))
        ? list.filter((e) => String(e.id) !== String(event.id))
        : [...list, event].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      qc.setQueryData(key, { results: next });
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(key, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });

  return {
    saved,
    isSaved: (id: EventItem["id"]) => savedIds.has(String(id)),
    toggleSaved: (e: EventItem) => toggle.mutate(e),
    isLoading: query.isLoading,
  };
}
