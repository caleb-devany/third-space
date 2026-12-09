import type { Category } from "./types.ts";
import { categoryColors } from "./tokens.ts";
import type { IconName } from "./icons.ts";

export interface CategoryMeta {
  key: Category;
  label: string;
  shortLabel: string;
  color: string;
  /** Material Symbols name, shared by web and mobile. */
  icon: IconName;
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  live_music: {
    key: "live_music",
    label: "Live music",
    shortLabel: "Music",
    color: categoryColors.live_music,
    icon: "music_note",
  },
  movie: {
    key: "movie",
    label: "Movies",
    shortLabel: "Movies",
    color: categoryColors.movie,
    icon: "movie",
  },
  play: {
    key: "play",
    label: "Plays",
    shortLabel: "Plays",
    color: categoryColors.play,
    icon: "theater_comedy",
  },
  standup: {
    key: "standup",
    label: "Stand-up",
    shortLabel: "Comedy",
    color: categoryColors.standup,
    icon: "mic",
  },
  social: {
    key: "social",
    label: "Social",
    shortLabel: "Social",
    color: categoryColors.social,
    icon: "celebration",
  },
};
