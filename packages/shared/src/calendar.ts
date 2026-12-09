import type { DateRange, ISODate } from "./types.ts";

/**
 * Small, dependency-free date helpers. All dates are plain calendar days (YYYY-MM-DD)
 * interpreted in the user's local zone, which for this app is America/New_York.
 */

const pad = (n: number) => String(n).padStart(2, "0");

export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISODate(s: ISODate): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): ISODate {
  return toISODate(new Date());
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = fromISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/** 6 rows x 7 columns, Sunday first, including leading/trailing days of adjacent months. */
export function buildMonthGrid(year: number, month: number): ISODate[][] {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  const weeks: ISODate[][] = [];
  for (let w = 0; w < 6; w++) {
    const week: ISODate[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + w * 7 + i);
      week.push(toISODate(d));
    }
    weeks.push(week);
  }
  return weeks;
}

export function gridBounds(year: number, month: number): DateRange {
  const g = buildMonthGrid(year, month);
  return { start: g[0][0], end: g[5][6] };
}

export function isSameMonth(s: ISODate, year: number, month: number): boolean {
  const d = fromISODate(s);
  return d.getFullYear() === year && d.getMonth() === month;
}

/** ISO date strings compare correctly as strings. */
export function isInRange(s: ISODate, r: DateRange | null): boolean {
  return !!r && s >= r.start && s <= r.end;
}

export function normalizeRange(a: ISODate, b: ISODate): DateRange {
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

/** Intersect two ranges; null when they don't overlap. */
export function intersectRange(a: DateRange, b: DateRange | null): DateRange | null {
  if (!b) return a;
  const start = a.start > b.start ? a.start : b.start;
  const end = a.end < b.end ? a.end : b.end;
  return start <= end ? { start, end } : null;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];
export const WEEKDAY_SHORT = WEEKDAYS.map((d) => d.slice(0, 3));

export function monthLabel(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`;
}

/** "Saturday, December 12" */
export function longDayLabel(s: ISODate): string {
  const d = fromISODate(s);
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Dec 12 – Dec 20" */
export function rangeLabel(r: DateRange): string {
  const a = fromISODate(r.start);
  const b = fromISODate(r.end);
  const fa = `${MONTHS_SHORT[a.getMonth()]} ${a.getDate()}`;
  const fb = `${MONTHS_SHORT[b.getMonth()]} ${b.getDate()}`;
  return r.start === r.end ? fa : `${fa} – ${fb}`;
}

/** "8:00 PM" from an ISO datetime, shown in Boston time. */
export function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });
}

/** Quick date picks for the "When" filter. */
export type DatePreset = "today" | "tomorrow" | "weekend" | "next7" | "month";
export const DATE_PRESETS: readonly { key: DatePreset; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "tomorrow", label: "Tomorrow" },
  { key: "weekend", label: "This weekend" },
  { key: "next7", label: "Next 7 days" },
  { key: "month", label: "This month" },
] as const;

export function presetRange(p: DatePreset, today: ISODate = todayISO()): DateRange {
  const d = fromISODate(today);
  switch (p) {
    case "today":
      return { start: today, end: today };
    case "tomorrow": {
      const t = addDays(today, 1);
      return { start: t, end: t };
    }
    case "weekend": {
      // Friday through Sunday; if it's already the weekend, from today.
      const dow = d.getDay();
      if (dow === 0) return { start: today, end: today };
      const fri = addDays(today, dow >= 5 ? 0 : 5 - dow);
      return { start: dow === 6 ? today : fri, end: addDays(today, 7 - dow) };
    }
    case "next7":
      return { start: today, end: addDays(today, 6) };
    case "month":
      return { start: today, end: toISODate(new Date(d.getFullYear(), d.getMonth() + 1, 0)) };
  }
}
