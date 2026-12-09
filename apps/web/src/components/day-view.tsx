"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import {
  addDays,
  longDayLabel,
  rangeLabel,
  useDayEvents,
  type EventItem,
  type ExploreAction,
  type ExploreState,
} from "@third-space/shared";
import { useApp } from "@/lib/context";
import { EventCard } from "./event-card";
import { Icon } from "./icon";

// Google Maps when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is set, otherwise Leaflet + CARTO tiles.
// Both touch `window` on import, so load the map only in the browser.
const mapLoading = () => <div className="h-full w-full animate-pulse rounded-3xl bg-paper/5" />;
const EventMap = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
  ? dynamic(() => import("./google-event-map").then((m) => m.GoogleEventMap), { ssr: false, loading: mapLoading })
  : dynamic(() => import("./event-map").then((m) => m.EventMap), { ssr: false, loading: mapLoading });

type Props = {
  state: ExploreState;
  dispatch: React.Dispatch<ExploreAction>;
  isSaved: (id: EventItem["id"]) => boolean;
  onToggleSave: (e: EventItem) => void;
  /** False while another dialog (My events) sits on top, so Esc closes that one instead. */
  keyboardEnabled?: boolean;
};

export function DayView({ state, dispatch, isSaved, onToggleSave, keyboardEnabled = true }: Props) {
  const { client } = useApp();
  const day = state.selectedDay!;
  const { events, isLoading } = useDayEvents(client, state, day);
  const [mobileTab, setMobileTab] = useState<"list" | "map">("list");
  const listRef = useRef<HTMLDivElement>(null);

  const close = () => dispatch({ type: "closeDay" });
  const go = (delta: number) => dispatch({ type: "openDay", day: addDays(day, delta) });

  // Esc closes, arrow keys move between days.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!keyboardEnabled || e.target instanceof HTMLInputElement) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Keep the selected card in view when it's picked from the map.
  useEffect(() => {
    if (state.selectedEventId == null) return;
    listRef.current
      ?.querySelector(`[data-event-id="${state.selectedEventId}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [state.selectedEventId]);

  return (
    <motion.div
      className="fixed inset-0 z-40 flex items-stretch justify-center bg-prussian/70 backdrop-blur-sm sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={close}
    >
      <motion.div
        layoutId={`day-${day}`}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-6xl flex-col overflow-hidden bg-navy sm:rounded-3xl"
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
        role="dialog"
        aria-modal="true"
        aria-label={longDayLabel(day)}
      >
        {/* Header: the way back is the biggest, first thing on screen. */}
        <div className="flex flex-wrap items-center gap-3 border-b border-paper/10 px-3 py-3 sm:px-5">
          <button
            onClick={close}
            className="flex items-center gap-2 rounded-full bg-cerulean px-4 py-2.5 text-sm font-semibold shadow-lg shadow-cerulean/20 transition hover:brightness-110"
            autoFocus
          >
            <Icon name="arrow_back" size={18} />
            Back to calendar
          </button>

          <div className="flex min-w-0 flex-1 items-center justify-center gap-1 sm:justify-start">
            <button onClick={() => go(-1)} className="rounded-full p-2 hover:bg-paper/10" aria-label="Previous day">
              <Icon name="chevron_left" size={22} />
            </button>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.h2
                key={day}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="truncate text-lg font-bold sm:text-xl"
              >
                {longDayLabel(day)}
              </motion.h2>
            </AnimatePresence>
            <button onClick={() => go(1)} className="rounded-full p-2 hover:bg-paper/10" aria-label="Next day">
              <Icon name="chevron_right" size={22} />
            </button>
          </div>

          {state.range && (
            <span className="hidden items-center gap-1.5 rounded-full bg-yale px-3 py-1.5 text-xs sm:flex">
              <Icon name="calendar_month" size={16} />
              {rangeLabel(state.range)}
            </span>
          )}

          <div className="flex rounded-full bg-prussian/60 p-1 md:hidden">
            {(["list", "map"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setMobileTab(t)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ${mobileTab === t ? "bg-yale" : ""}`}
              >
                {t === "list" ? <Icon name="list" size={18} /> : <Icon name="map" size={18} />}
                {t === "list" ? "List" : "Map"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div
            ref={listRef}
            className={`min-h-0 overflow-y-auto p-3 sm:p-5 ${mobileTab === "map" ? "hidden md:block" : ""}`}
          >
            <p className="mb-3 text-sm text-paper/55">
              {isLoading ? "Loading…" : `${events.length} event${events.length === 1 ? "" : "s"}`}
              {state.origin && ` within ${state.radiusMi} mi of ${state.origin.label.split(",")[0]}`}
            </p>
            {isLoading ? (
              <div className="flex justify-center py-16">
                <Icon name="progress_activity" size={26} className="animate-spin text-paper/40" />
              </div>
            ) : events.length === 0 ? (
              <EmptyDay />
            ) : (
              <motion.ul
                key={day}
                className="flex flex-col gap-2.5"
                initial="hidden"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.035, delayChildren: 0.08 } } }}
              >
                {events.map((e) => (
                  <EventCard
                    key={e.id}
                    event={e}
                    selected={String(state.selectedEventId) === String(e.id)}
                    saved={isSaved(e.id)}
                    onSelect={() =>
                      dispatch({ type: "selectEvent", id: String(state.selectedEventId) === String(e.id) ? null : e.id })
                    }
                    onToggleSave={() => onToggleSave(e)}
                  />
                ))}
              </motion.ul>
            )}
          </div>

          <div className={`min-h-[50dvh] p-3 sm:p-5 md:min-h-0 md:pl-0 ${mobileTab === "list" ? "hidden md:block" : ""}`}>
            <EventMap
              events={events}
              origin={state.origin}
              radiusMi={state.radiusMi}
              selectedId={state.selectedEventId}
              onSelect={(id) => {
                dispatch({ type: "selectEvent", id });
                setMobileTab("list");
              }}
            />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function EmptyDay() {
  return (
    <div className="rounded-3xl border border-dashed border-paper/15 px-6 py-14 text-center">
      <p className="text-lg font-bold">Nothing matches on this day</p>
      <p className="mt-1 text-sm text-paper/60">Try another day, a wider distance, or fewer filters.</p>
    </div>
  );
}
