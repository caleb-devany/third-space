/**
 * Design tokens: the single source of truth for both apps.
 * The web app mirrors these in apps/web/src/app/globals.css (@theme) for Tailwind.
 * If you change a value here, change it there too.
 */
export const colors = {
  prussianBlue: "#0A1128", // app background (dark-first)
  deepNavy: "#001F54", // raised surfaces, cards, header
  yaleBlue: "#034078", // selected states, date-range fill
  cerulean: "#1282A2", // primary accent, links, focus rings
  paper: "#FEFCFB", // primary text on dark
  paperMuted: "rgba(254, 252, 251, 0.64)",
  paperFaint: "rgba(254, 252, 251, 0.12)",
} as const;

/**
 * Category accents. Chosen to read clearly on prussianBlue and stay distinct from each
 * other and from the blues. Always pair with an icon + label (never color alone).
 */
export const categoryColors = {
  live_music: "#F6C453", // gold
  movie: "#EF6F8E", // rose
  play: "#A78BFA", // violet
  standup: "#4ADE9B", // mint
  social: "#FF8C5A", // tangerine
} as const;

export const gradients = {
  /** Top-to-bottom wash used behind the header band. */
  header: `linear-gradient(180deg, ${colors.deepNavy} 0%, ${colors.prussianBlue} 100%)`,
  /** The full palette sweep from the brand palette; use sparingly. */
  brand: `linear-gradient(90deg, ${colors.prussianBlue}, ${colors.deepNavy}, ${colors.yaleBlue}, ${colors.cerulean}, ${colors.paper})`,
} as const;

/** Durations in ms; easing as cubic-bezier control points. */
export const motion = {
  fast: 150,
  base: 220,
  slow: 320,
  easeOut: [0.22, 1, 0.36, 1] as [number, number, number, number],
  spring: { type: "spring", stiffness: 380, damping: 34, mass: 0.9 } as const,
} as const;

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/**
 * Font family names. "Nexa" only renders if the font files are installed
 * (see README > Fonts); otherwise the fallbacks are used.
 */
export const fonts = {
  light: "Nexa-Light",
  bold: "Nexa-Bold",
  webStack: '"Nexa", "Avenir Next", "Century Gothic", ui-sans-serif, system-ui, sans-serif',
} as const;
