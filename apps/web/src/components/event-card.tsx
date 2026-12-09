"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CATEGORY_META,
  formatMiles,
  formatPrice,
  sourceDomain,
  timeLabel,
  type EventItem,
} from "@third-space/shared";
import { CategoryIcon } from "./category-icon";
import { Icon } from "./icon";

type Props = {
  event: EventItem;
  selected: boolean;
  saved: boolean;
  onSelect: () => void;
  onToggleSave: () => void;
  /** Smaller variant for the My events drawer. */
  compact?: boolean;
};

export function EventCard({ event: e, selected, saved, onSelect, onToggleSave, compact }: Props) {
  const meta = CATEGORY_META[e.category];
  const price = formatPrice(e);
  const miles = formatMiles(e.distanceMi);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <motion.li
      layout
      data-event-id={e.id}
      variants={{ hidden: { opacity: 0, x: 28 }, show: { opacity: 1, x: 0 } }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      className={`relative overflow-hidden rounded-2xl transition-colors ${
        selected ? "bg-yale/70 ring-1 ring-cerulean" : "bg-paper/[0.04] hover:bg-paper/[0.07]"
      }`}
    >
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: meta.color }} aria-hidden="true" />

      <div className="flex gap-3 p-3 pl-4">
        <button onClick={onSelect} className="flex min-w-0 flex-1 gap-3 text-left" aria-expanded={selected}>
          {!compact && (
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-prussian sm:size-20">
              {e.imageUrl && !imgFailed ? (
                // Plain <img>: scraped images come from many hosts; no next/image allowlist needed.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={e.imageUrl} alt="" className="size-full object-cover" loading="lazy" onError={() => setImgFailed(true)} />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <CategoryIcon category={e.category} size={30} />
                </div>
              )}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="mb-0.5 flex items-center gap-1.5 text-[11px] tracking-[0.1em] uppercase" style={{ color: meta.color }}>
              <CategoryIcon category={e.category} size={16} />
              {meta.label}
            </div>
            <h3 className="truncate font-bold leading-snug">{e.title}</h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-paper/65">
              <span className="flex items-center gap-1">
                <Icon name="schedule" size={16} />
                {timeLabel(e.startsAt)}
              </span>
              <span className="truncate">{e.venue.name}</span>
              {miles && <span className="text-paper/45">· {miles}</span>}
            </p>
          </div>
        </button>

        <div className="flex shrink-0 flex-col items-end justify-between gap-2">
          <motion.button
            whileTap={{ scale: 0.8 }}
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={saved ? "Remove from My events" : "Save to My events"}
            className="rounded-full p-1.5 hover:bg-paper/10"
          >
            <Icon name="favorite" size={22} filled={saved} className={saved ? "text-cerulean" : "text-paper/50"} />
          </motion.button>
          {price && (
            <span className={`rounded-full px-2 py-0.5 text-xs ${e.isFree ? "bg-emerald-400/15 text-emerald-300" : "bg-paper/10"}`}>
              {price}
            </span>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {selected && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-3 px-4 pb-4">
              {e.shortDescription && <p className="text-sm leading-relaxed text-paper/75">{e.shortDescription}</p>}
              <p className="flex items-start gap-1.5 text-sm text-paper/60">
                <Icon name="location_on" size={18} className="mt-0.5 shrink-0" />
                {[e.venue.address, e.venue.city].filter(Boolean).join(", ")}
              </p>
              <div className="flex flex-wrap gap-2">
                {/* The source link: where this listing was found. Opens in a new tab. */}
                <a
                  href={e.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-full bg-cerulean px-4 py-2 text-sm font-semibold transition hover:brightness-110"
                >
                  Tickets & info on {sourceDomain(e.sourceUrl)}
                  <Icon name="open_in_new" size={18} />
                </a>
                {e.venue.website && sourceDomain(e.venue.website) !== sourceDomain(e.sourceUrl) && (
                  <a
                    href={e.venue.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-full bg-paper/10 px-4 py-2 text-sm transition hover:bg-paper/15"
                  >
                    Venue website
                    <Icon name="open_in_new" size={18} />
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
