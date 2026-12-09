/**
 * Google Material Symbols (Outlined) used by both apps. https://fonts.google.com/icons
 *
 * - Web renders the icon by name (ligature) with the `material-symbols` font package.
 * - Mobile renders the codepoint with the same font from `@expo-google-fonts/material-symbols`.
 *
 * To add an icon: find its name at fonts.google.com/icons, then add `name: 0xCODEPOINT` below.
 * The codepoint is listed in the icon's side panel there, or in
 * node_modules/expo-symbols/build/android/symbols.json (decimal).
 */
export const MATERIAL_SYMBOLS = {
  // Categories
  music_note: 0xe405,
  movie: 0xe02c,
  theater_comedy: 0xea66,
  mic: 0xe029,
  celebration: 0xea65,
  // Brand & navigation
  search: 0xe8b6,
  arrow_back: 0xe5c4,
  chevron_left: 0xe5cb,
  chevron_right: 0xe5cc,
  close: 0xe5cd,
  cancel: 0xe5c9,
  list: 0xe896,
  map: 0xe55b,
  open_in_new: 0xe89e,
  logout: 0xe9ba,
  // Location
  my_location: 0xe55c,
  location_on: 0xe0c8,
  near_me: 0xe569,
  progress_activity: 0xe9d0,
  // Filters
  tune: 0xe429,
  calendar_month: 0xebcc,
  schedule: 0xe8b5,
  auto_awesome: 0xe65f,
  sell: 0xf05b,
  // Time of day
  wb_twilight: 0xe1c6,
  light_mode: 0xe518,
  partly_cloudy_night: 0xf174,
  dark_mode: 0xe51c,
  // Saving
  favorite: 0xe87d,
} as const;

export type IconName = keyof typeof MATERIAL_SYMBOLS;

/** The character to render for an icon (mobile). */
export function iconGlyph(name: IconName): string {
  return String.fromCodePoint(MATERIAL_SYMBOLS[name]);
}
