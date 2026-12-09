import type { GeoPoint } from "./types.ts";

/** Downtown Boston (Government Center). The service area is 50 miles around this point. */
export const BOSTON_CENTER: GeoPoint = { lat: 42.3601, lng: -71.0589 };
export const SERVICE_RADIUS_MI = 50;

export function haversineMi(a: GeoPoint, b: GeoPoint): number {
  const R = 3958.8;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function isInServiceArea(p: GeoPoint): boolean {
  return haversineMi(BOSTON_CENTER, p) <= SERVICE_RADIUS_MI;
}

export function formatMiles(mi: number | null): string | null {
  if (mi == null) return null;
  return mi < 10 ? `${mi.toFixed(1)} mi` : `${Math.round(mi)} mi`;
}

export function sourceDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function formatPrice(e: { isFree: boolean; priceMin: number | null; priceMax: number | null }): string | null {
  if (e.isFree) return "Free";
  if (e.priceMin == null) return null;
  const a = `$${Math.round(e.priceMin)}`;
  if (e.priceMax == null || e.priceMax === e.priceMin) return a;
  return `${a}–$${Math.round(e.priceMax)}`;
}
